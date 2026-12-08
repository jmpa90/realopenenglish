"""Local stand-in for CloudFront + Lambda + Google, to drive the real page and the real handler in a browser.

    python3 tests/local_server.py [port]        then open http://localhost:8765

Serves index.html, js/, content/, assets/, img/ and preview/ as the site bucket does, and the public pages (/temas/, /blog/,
sitemap.xml, robots.txt) that tools/site/build.js writes into site/ when this server starts (a missing file answers the Spanish 404 page, like S3 behind
CloudFront), builds content/index.json on the fly as the deploy job does, and runs backend/app.py in memory
with a fake Google that signs everybody in as the same person. --no-google leaves sign-in off, as in production.
--mail turns email on (docs/email.md) with a mailer that only prints each email's subject and links: nothing is sent.
Every answer carries the security headers CloudFront adds (infra/site.yaml's response headers policies, read by
tests/edge_headers.py, which needs PyYAML), so the walk runs under the site's Content-Security-Policy; --no-headers
leaves them out.
"""
import json, mimetypes, re, sys, threading, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'backend'))
import app
sys.path.insert(0, str(ROOT / 'tools' / 'pwa'))
import stamp
from test_app import FakeStore
sys.path.insert(0, str(ROOT / 'tests'))
from mail.test_support import FakeMailer
from test_metrics import FakeMetrics

args = [a for a in sys.argv[1:] if not a.startswith('--')]
PORT = int(args[0]) if args else 8765
GPORT = PORT + 1
GOOGLE = '--no-google' not in sys.argv
if '--no-headers' in sys.argv:
    EDGE = None
else:
    try:
        import edge_headers
        EDGE = edge_headers.Edge()   # not the request handler below, which is also called Edge
    except ImportError as e:
        sys.exit(f'tests/local_server.py: reading the security headers of infra/site.yaml needs PyYAML ({e}); pass --no-headers to run without them')
store = FakeStore()
MAIL = {'mail-from': 'Ya Entendí <hola@example.cl>', 'owner-email': 'owner@example.cl'} if '--mail' in sys.argv else {}
SW_SALT = ['']   # added to the worker's version by /__test/sw-bump
cfg = app.Config(f'http://localhost:{PORT}', 'k' * 40, 'cid' if GOOGLE else '', 'shh' if GOOGLE else '', 'edge',
                 auth_url=f'http://localhost:{GPORT}/auth', token_url=f'http://localhost:{GPORT}/token',
                 userinfo_url=f'http://localhost:{GPORT}/userinfo', mail=MAIL, owners='c@example.com')


class PrintMailer(FakeMailer):
    def send(self, msg, to, bcc=()):
        print(f'[mail] to {to}: {msg.subject}', *[u for u in msg.text.split() if u.startswith('http')], sep='\n  ', flush=True)
        return super().send(msg, to, bcc)


mailer = PrintMailer()
mstore = FakeMetrics()   # the beacon's counters in memory; the fake Google person is the owner of /api/admin/metrics
WHO = {'sub': 'g-1', 'given_name': 'Cata', 'email': 'c@example.com', 'email_verified': True}
TYPES = {'.xml': 'application/xml; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.md': 'text/plain; charset=utf-8', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webm': 'audio/webm', '.mp3': 'audio/mpeg'}


def index_json():
    lessons = {}
    for p in sorted((ROOT / 'content' / 'lessons').glob('*.json')):
        topic, _, n = p.stem.rpartition('-')
        lessons.setdefault(topic, []).append(int(n))
    return json.dumps({'format': 2, 'lessons': {t: sorted(ns) for t, ns in lessons.items()}}).encode()


class Google(BaseHTTPRequestHandler):
    def do_GET(self):
        u = urllib.parse.urlsplit(self.path); q = dict(urllib.parse.parse_qsl(u.query))
        if u.path == '/auth':
            self.send_response(302); self.send_header('location', q['redirect_uri'] + '?' + urllib.parse.urlencode({'code': 'c-' + WHO['sub'], 'state': q['state']})); self.end_headers(); return
        self.send_response(200); self.send_header('content-type', 'application/json'); self.end_headers(); self.wfile.write(json.dumps(WHO).encode())
    def do_POST(self):
        self.rfile.read(int(self.headers['content-length']))
        self.send_response(200); self.send_header('content-type', 'application/json'); self.end_headers(); self.wfile.write(b'{"access_token":"at"}')
    def log_message(self, *a): pass


class Edge(BaseHTTPRequestHandler):
    def _static(self, path):
        rel = 'index.html' if path == '/' else path.lstrip('/')
        body = None
        if rel == 'content/index.json':
            body = index_json()
        elif re.fullmatch(r'audio/k[0-9]+/manifest.json', rel):   # no audio files here: the page uses the browser's voice (the walk's stand-in)
            body = json.dumps({'version': rel.split('/')[1], 'formats': [], 'idx': []}).encode()
        elif rel == 'sw.js':   # stamped with the shell's hash, as the deploy job does (tools/pwa/stamp.py)
            body = stamp.stamped(ROOT).replace("';   // tools/pwa/stamp.py", SW_SALT[0] + "';   // tools/pwa/stamp.py", 1).encode()
        elif rel.startswith(('temas/', 'blog/')) or rel in ('sitemap.xml', 'robots.txt'):   # the public pages, as the deploy job stores them
            f = (ROOT / 'site' / (rel + 'index.html' if rel.endswith('/') else rel)).resolve()
            if (ROOT / 'site') in f.parents and f.is_file():
                body = f.read_bytes()
        elif rel == 'preview/design/':   # the deploy job stores the preview's index under this key too
            body = (ROOT / 'preview/design/index.html').read_bytes()
        elif rel in ('index.html', 'privacidad.html', 'terminos.html', '404.html', 'manifest.webmanifest') or rel.startswith(('js/', 'content/', 'intro/', 'assets/', 'img/', 'preview/')):
            f = (ROOT / rel).resolve()
            if ROOT in f.parents and f.is_file():
                body = f.read_bytes()
        if body is None:
            # S3 answers 403 and CloudFront turns it into the Spanish page with a 404 (infra/site.yaml).
            page = (ROOT / '404.html').read_bytes()
            self.send_response(404); self._headers('/404.html', {'content-type': 'text/html; charset=utf-8'}); self.end_headers(); self.wfile.write(page); return
        self.send_response(200)
        self._headers(path, {'content-type': TYPES.get(Path(rel).suffix or '.html', 'application/octet-stream'), 'cache-control': 'no-cache',
                             'content-length': str(len(body))})
        self.end_headers(); self.wfile.write(body)

    def _headers(self, path, headers):
        """The answer's headers, with the security headers CloudFront adds for that path (tests/edge_headers.py)."""
        for k, v in (EDGE.apply(path, headers) if EDGE else headers).items():
            self.send_header(k, v)

    def _go(self):
        u = urllib.parse.urlsplit(self.path)
        if u.path == '/__test/sw-bump':   # the walk's stand-in for a deploy that changes the page (section 28)
            SW_SALT[0] = '-' + str(int(SW_SALT[0][1:] or 0) + 1)
            self.send_response(200); self.send_header('content-length', '2'); self.end_headers(); self.wfile.write(b'ok'); return
        if not (u.path.startswith('/auth/') or u.path.startswith('/api/')):
            return self._static(u.path)
        n = int(self.headers.get('content-length') or 0)
        h = {k: v for k, v in self.headers.items()}; h['x-origin-verify'] = 'edge'
        ev = {'rawPath': u.path, 'requestContext': {'http': {'method': self.command}}, 'headers': h,
              'queryStringParameters': dict(urllib.parse.parse_qsl(u.query)) or None,
              'cookies': [c.strip() for c in self.headers.get('cookie', '').split(';') if c.strip()],
              'body': self.rfile.read(n).decode() if n else None}
        r = app.handler(ev, store=store, cfg=cfg, mailer=mailer, mstore=mstore)
        self.send_response(r['statusCode'])
        self._headers(u.path, r['headers'])
        for c in r.get('cookies', []): self.send_header('set-cookie', c)
        body = (r.get('body') or '').encode(); self.send_header('content-length', str(len(body))); self.end_headers(); self.wfile.write(body)
    do_GET = do_POST = do_PUT = _go
    def log_message(self, *a): pass


if __name__ == '__main__':
    import subprocess
    try:   # the public pages, built as the deploy job builds them
        subprocess.run(['node', str(ROOT / 'tools/site/build.js')], check=True, stdout=subprocess.DEVNULL)
    except Exception as e:
        print('public pages not built:', e, flush=True)
    threading.Thread(target=ThreadingHTTPServer(('127.0.0.1', GPORT), Google).serve_forever, daemon=True).start()
    print(f'http://localhost:{PORT}  (Google sign-in {"on, simulated" if GOOGLE else "off"}; security headers {"on" if EDGE else "off"})', flush=True)
    ThreadingHTTPServer(('127.0.0.1', PORT), Edge).serve_forever()
