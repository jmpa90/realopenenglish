/* Ya Entendí's service worker (docs/pwa.md). Hand-written, no library, no build step.

   - The app shell (index.html, every script it loads, the fonts, the intro, the icons, the legal pages) is kept in
     one cache per version and served from it first, so the page opens on a bus with no signal. VERSION is the hash
     of those files, written here by tools/pwa/stamp.py at deploy: a new hash is a new worker, which installs in the
     background and waits. The page (js/app/pwa.js) lets it take over only at a quiet moment, never in a class.
   - The content indexes (catalogue, index, interests, hand-off, the audio manifest): from the network, from the
     cache when the network is slow or gone.
   - Lessons and audio indexes: from the cache at once, refreshed in the background. The page names the lessons the
     learner is on and the next ones ("keep"); they are fetched ahead with the audio of the current and next class.
   - Audio files (audio/k8/f/...): cache first; a range request is answered from the cached file.
   - The stamps of «Mi bitácora» (img/stamps/, listed in content/stamps.json): kept at install with the assets, so a
     class ended offline still gets its picture.
   - Never touched: /api/*, /auth/*, other origins, anything but GET.
   Every runtime cache has a size limit; the oldest entries leave first. */
'use strict';
const VERSION = 'dev';   // tools/pwa/stamp.py
const SHELL = 'ye-shell-' + VERSION;
const STORE = { content: 'ye-content-1', lessons: 'ye-lessons-1', audio: 'ye-audio-1', assets: 'ye-assets-1' };
const LIMIT = { content: 40, lessons: 220, audio: 900, assets: 250 };
const PER_LESSON = 240;          // audio files fetched ahead for one class, at most (both speeds count)
const SLOW = 3500;               // ms before a network-first request answers from the cache
// Always in the shell, besides what index.html itself loads (read at install: shellFrom).
const SHELL_FIXED = ['/', '/manifest.webmanifest', '/intro/intro.js', '/intro/intro.css', '/privacidad.html', '/terminos.html',
  '/404.html', '/assets/icons/icon-192.png', '/assets/icons/apple-touch-icon.png', '/assets/people/cafe.svg',
  '/assets/people/rosa.svg', '/assets/people/amigo.svg', '/assets/emoji/bullseye.svg', '/assets/emoji/headphone.svg',
  '/assets/emoji/speaking-head.svg', '/assets/sounds/stamp.webm', '/assets/sounds/stamp.mp3'];   // «Timbrar» (docs/ux-bitacora.md): the strike sounds offline too
const CONTENT_FIXED = ['/content/catalogue.json', '/content/interests.json', '/content/handoff.json', '/content/index.json',
  '/content/generated/catalogue.json', '/audio/k8/manifest.json', '/content/stamps.json', '/content/postcards.json'];

// The files index.html loads from this site: its scripts, preloaded fonts, icons and manifest.
function shellFrom(html) {
  const out = new Set(SHELL_FIXED);
  const re = /<(?:script|link)\b[^>]*?\s(?:src|href)="([^"#?]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    const p = m[1];
    if (/^(https?:)?\/\//.test(p) || /^(data|mailto):/.test(p)) continue;
    if (/^\/?(js|assets|intro)\/|^\/?manifest\.webmanifest$/.test(p)) out.add('/' + p.replace(/^\//, ''));
  }
  return [...out];
}
// The stamps' files that content/stamps.json lists (docs/ux-bitacora.md, «Las estampillas»): every 'file' and the
// edition's, under /img/stamps/ only.
function stampFilesOf(list) {
  const out = new Set();
  const walk = v => {
    if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) {
      if (typeof x === 'string' && (k === 'file' || k === 'class' || k === 'special') && /^img\/stamps\/[a-z0-9_-]+\.svg$/.test(x)) out.add('/' + x);
      else if (x && typeof x === 'object') walk(x);
    }
  };
  walk(list);
  return [...out];
}
// Where a request goes: 'skip' (the browser fetches it as if there were no worker), or the strategy's name.
function route(method, url, mode, origin) {
  const u = new URL(url);
  if (method !== 'GET' || u.origin !== origin) return 'skip';
  const p = u.pathname;
  if (/^\/(api|auth)(\/|$)/.test(p) || p === '/sw.js') return 'skip';
  if (mode === 'navigate') return p === '/' || p === '/index.html' ? 'app' : 'page';
  if (/^\/audio\/[^/]+\/f\//.test(p)) return 'audio';
  if (/^\/content\/lessons\/[^/]+\.json$/.test(p) || /^\/content\/generated\/[^/]+\/[^/]+\.json$/.test(p) || /^\/audio\/[^/]+\/idx\/[^/]+\.json$/.test(p)) return 'lesson';
  if (/^\/content\/[^/]+\.json$/.test(p) || p === '/content/generated/catalogue.json' || /^\/audio\/[^/]+\/manifest\.json$/.test(p)) return 'content';
  if (/^\/(js|intro)\/|^\/manifest\.webmanifest$/.test(p)) return 'shell';
  if (/^\/(assets|img)\//.test(p)) return 'assets';
  return 'skip';
}
// The audio files of a lesson's index (audio/k8/idx/<lesson>.json maps a sentence key to its word times).
function audioFilesOf(idx, dir, fmt, max) {
  const out = [];
  if (!idx || typeof idx !== 'object' || !/^[a-z0-9]+$/.test(fmt || '')) return out;
  for (const k of Object.keys(idx)) {
    if (!/^[A-Za-z0-9_-]+$/.test(k)) continue;
    const own = Array.isArray(idx[k]) && idx[k][2] === 'mp3' ? 'mp3' : fmt;   // a key made as MP3 only (tools/audio/render.py)
    for (const s of ['n', 's']) if (out.length < max) out.push(`${dir}f/${k}-${s}.${own}`);
  }
  return out;
}
// "bytes=10-" and "bytes=10-99" of a file of `size` bytes: [start, end] inclusive, or null when it cannot be met.
function parseRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header || '').trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let start, end;
  if (m[1] === '') { start = Math.max(0, size - +m[2]); end = size - 1; }
  else { start = +m[1]; end = m[2] === '' ? size - 1 : Math.min(+m[2], size - 1); }
  return start <= end && start < size ? [start, end] : null;
}
// The gentle words of the daily reminder (the push carries no text: backend/push.py).
const REMINDERS = [
  'Cuando puedas, cinco minutos de inglés. Tus frases te esperan.',
  'Un poquito de inglés hoy: tu clase está lista, sin apuro.',
  '¿Un momento para tus frases? Con cinco minutos basta.',
  'Hoy también cuenta un ratito. Tu próxima clase te espera.'
];
const reminderText = day => REMINDERS[Math.abs(day) % REMINDERS.length];
const OFFLINE_PAGE = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sin conexión — Ya Entendí</title><style>body{font:1.125rem/1.6 system-ui,sans-serif;background:#fffcf8;color:#1f2d5c;margin:0;padding:2rem 1.25rem;max-width:34rem;margin:auto}
h1{font-size:1.6rem;line-height:1.2}button{font:inherit;font-weight:600;min-height:3.25rem;padding:.6rem 1.4rem;border-radius:1.1rem;border:2px solid #3e63dd;background:#3e63dd;color:#fff}</style></head>
<body><h1>Estás sin conexión</h1><p>Esta página todavía no está guardada en tu teléfono. Cuando vuelvas a tener internet, se abre sola.</p>
<p><button onclick="location.reload()">Reintentar</button></p><script>addEventListener('online',()=>location.reload())</script></body></html>`;

if (typeof module !== 'undefined') module.exports = { shellFrom, route, stampFilesOf, audioFilesOf, parseRange, reminderText, REMINDERS, SHELL_FIXED, CONTENT_FIXED, LIMIT, PER_LESSON, VERSION };

if (typeof self !== 'undefined' && typeof self.addEventListener === 'function' && typeof caches !== 'undefined') {
  const ok = r => r && r.ok && r.status === 200 && (r.type === 'basic' || r.type === 'default') && !r.redirected;
  const fresh = u => new Request(u, { cache: 'no-cache', credentials: 'omit' });
  async function trim(name, max) {
    const c = await caches.open(name), keys = await c.keys();
    for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
  }
  async function put(name, req, res) {
    const c = await caches.open(name);
    await c.put(req, res);
    await trim(name, LIMIT[Object.keys(STORE).find(k => STORE[k] === name)] || 100);
  }
  const fetchInto = async (name, url) => {
    const res = await fetch(fresh(url));
    if (ok(res)) await put(name, url, res.clone());
    return res;
  };

  self.addEventListener('install', e => e.waitUntil((async () => {
    const home = await fetch(fresh('/'));
    if (!ok(home)) throw new Error('the page did not load');
    const list = shellFrom(await home.clone().text()).filter(p => p !== '/');
    const c = await caches.open(SHELL);
    await c.addAll(list.map(fresh));
    await c.put('/', home);
    // The content indexes, so a page that is opened offline the next time has them (best effort).
    await Promise.all(CONTENT_FIXED.map(u => fetchInto(STORE.content, u).catch(() => null)));
    // The stamps' pictures, a kilobyte each, the ones not kept yet (best effort).
    try {
      const list = await (await caches.match('/content/stamps.json', { cacheName: STORE.content })).clone().json(), ac = await caches.open(STORE.assets);
      for (const u of stampFilesOf(list)) if (!(await ac.match(u))) await fetchInto(STORE.assets, u).catch(() => null);
    } catch (x) {}
    // The very first worker takes over at once: there is no older page code it could disagree with.
    if (!self.registration.active) await self.skipWaiting();
  })()));

  self.addEventListener('activate', e => e.waitUntil((async () => {
    const keep = new Set([SHELL, ...Object.values(STORE)]);
    for (const k of await caches.keys()) if (k.startsWith('ye-') && !keep.has(k)) await caches.delete(k);
    await self.clients.claim();
  })()));

  // From the page (js/app/pwa.js): 'skipWaiting' at a quiet moment, 'keep' the learner's lessons, 'version'.
  self.addEventListener('message', e => {
    const d = e.data || {};
    if (d.type === 'skipWaiting') self.skipWaiting();
    else if (d.type === 'version') { const to = (e.ports && e.ports[0]) || e.source; if (to) to.postMessage({ type: 'version', version: VERSION }); }
    else if (d.type === 'keep') e.waitUntil(keep(d).then(r => { const to = e.ports && e.ports[0]; if (to) to.postMessage(Object.assign({ type: 'kept' }, r)); }).catch(() => {}));
  });

  async function keep(d) {
    const lessons = (Array.isArray(d.lessons) ? d.lessons : []).filter(u => route('GET', new URL(u, self.location.origin).href, 'cors', self.location.origin) === 'lesson').slice(0, 120);
    const lc = await caches.open(STORE.lessons), out = { lessons: 0, audio: 0 };
    for (const u of lessons) {
      if (await lc.match(u)) { out.lessons++; continue; }
      try { if (ok(await fetchInto(STORE.lessons, u))) out.lessons++; } catch (e) {}
    }
    const a = d.audio || {};
    if (!a.idx || !Array.isArray(a.idx) || !/^\/audio\/[a-z0-9]+\/$/.test(a.dir || '') || d.saveData) return out;
    const ac = await caches.open(STORE.audio);
    for (const name of a.idx.slice(0, 4)) {
      if (!/^[A-Za-z0-9_-]+$/.test(name)) continue;
      let idx = null;
      try {
        const url = `${a.dir}idx/${name}.json`, hit = await lc.match(url);
        idx = await (hit || await fetchInto(STORE.lessons, url)).clone().json();
      } catch (e) { continue; }
      const files = audioFilesOf(idx, a.dir, a.fmt, PER_LESSON);
      for (let i = 0; i < files.length; i += 4) {
        await Promise.all(files.slice(i, i + 4).map(async u => {
          if (await ac.match(u)) return void out.audio++;
          try { const r = await fetch(fresh(u)); if (ok(r)) { await ac.put(u, r); out.audio++; } } catch (e) {}
        }));
      }
    }
    await trim(STORE.audio, LIMIT.audio);
    return out;
  }

  const timeout = ms => new Promise(ok => setTimeout(() => ok(null), ms));
  async function fromShell(req) {
    const c = await caches.open(SHELL);
    return (await c.match(req, { ignoreSearch: true })) || (await caches.match(req));
  }
  // The page is told whether the network answers: a phone on a signal that carries nothing still says it is online.
  let netUp = null;
  const tell = up => {
    if (up === netUp) return;
    netUp = up;
    self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => c.postMessage({ type: 'net', up }))).catch(() => {});
  };
  async function networkFirst(e, name) {
    const net = fetch(e.request).then(async r => { tell(true); if (ok(r)) await put(name, e.request, r.clone()); return r; }, x => { tell(false); throw x; });
    e.waitUntil(net.catch(() => null));
    const first = await Promise.race([net.catch(() => null), timeout(SLOW)]);
    if (first) return first;
    const hit = await caches.match(e.request, { cacheName: name });
    return hit || net;
  }
  async function staleWhileRevalidate(e, name) {
    const hit = await caches.match(e.request, { cacheName: name });
    const net = fetch(e.request).then(async r => { if (ok(r)) await put(name, e.request, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => null)); return hit; }
    return net;
  }
  async function audio(e) {
    const req = e.request, range = req.headers.get('range');
    const hit = await caches.match(req.url, { cacheName: STORE.audio });
    if (hit && range) {
      const buf = await hit.arrayBuffer(), r = parseRange(range, buf.byteLength);
      if (!r) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${buf.byteLength}` } });
      return new Response(buf.slice(r[0], r[1] + 1), { status: 206, headers: { 'content-type': hit.headers.get('content-type') || 'audio/mpeg',
        'content-range': `bytes ${r[0]}-${r[1]}/${buf.byteLength}`, 'content-length': String(r[1] - r[0] + 1), 'accept-ranges': 'bytes' } });
    }
    if (hit) return hit;
    if (range) {   // the player asked for a piece: the whole file is fetched for the cache meanwhile
      e.waitUntil(fetchInto(STORE.audio, req.url).catch(() => null));
      return fetch(req);
    }
    const res = await fetch(req);
    if (ok(res)) e.waitUntil(put(STORE.audio, req.url, res.clone()));
    return res;
  }
  async function app(e) {
    const hit = await fromShell('/');
    if (hit) return hit;
    try { return await fetch(e.request); } catch (x) { return offline(); }
  }
  async function page(e) {
    try {
      const res = await fetch(e.request);
      return res;
    } catch (x) {
      return (await fromShell(e.request)) || offline();
    }
  }
  const offline = () => new Response(OFFLINE_PAGE, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });

  self.addEventListener('fetch', e => {
    const kind = route(e.request.method, e.request.url, e.request.mode, self.location.origin);
    if (kind === 'skip') return;
    if (kind === 'app') return e.respondWith(app(e));
    if (kind === 'page') return e.respondWith(page(e));
    if (kind === 'audio') return e.respondWith(audio(e));
    if (kind === 'lesson') return e.respondWith(staleWhileRevalidate(e, STORE.lessons));
    if (kind === 'content') return e.respondWith(networkFirst(e, STORE.content));
    if (kind === 'assets') return e.respondWith(fromShell(e.request).then(hit => hit || staleWhileRevalidate(e, STORE.assets)));
    if (kind === 'shell') return e.respondWith(fromShell(e.request).then(hit => hit || fetch(e.request)));
  });

  // The daily reminder: an empty push from our API (backend/push.py); the words are ours and gentle.
  self.addEventListener('push', e => {
    const day = Math.floor(Date.now() / 86400000);
    e.waitUntil(self.registration.showNotification('Ya Entendí', {
      body: reminderText(day), icon: '/assets/icons/icon-192.png', badge: '/assets/icons/icon-192.png', tag: 'ye-daily', lang: 'es', data: { url: '/' }
    }));
  });
  self.addEventListener('notificationclick', e => {
    e.notification.close();
    e.waitUntil((async () => {
      const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const mine = open.find(c => new URL(c.url).origin === self.location.origin);
      // An open page comes to the front, and is told so: it draws again a home left open since another day (A-4).
      if (mine) { const c = await mine.focus(); try { (c || mine).postMessage({ type: 'shown' }); } catch (x) {} return c; }
      return self.clients.openWindow('/');
    })());
  });
}
