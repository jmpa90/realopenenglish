/* index.html's first paint (docs/landing-first-paint.md): the landing as plain HTML, word for word what
   js/app/landing.js draws over it, and js/shell.js, which says who must not see it. Run: node tests/shell.test.js
   (--write puts the landing of js/app/landing.js into index.html, between its two markers). */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const PW = require('../js/pwa-logic.js');
const OPEN = '<!-- first paint: js/app/landing.js, views.landing (node tests/shell.test.js --write) -->';
const CLOSE = '<!-- /first paint -->';
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok ' + name); };

// The landing as js/app/landing.js draws it for a new visitor where «Continuar con Google» is offered.
function landing() {
  const ctx = { views: {}, ui: { google: true, loginError: false }, NO_GOOGLE: false, afterRender: [], A: {}, C: {}, $: () => null,
    document: {}, setTimeout, Promise };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/app/landing.js'), 'utf8'), ctx);
  return ctx.views.landing();
}
const page = () => fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const between = html => { const a = html.indexOf(OPEN), b = html.indexOf(CLOSE); return a < 0 || b < a ? null : html.slice(a + OPEN.length, b); };

if (process.argv.includes('--write')) {
  const html = page(), now = between(html);
  assert.ok(now !== null, 'index.html has no markers');
  fs.writeFileSync(path.join(root, 'index.html'), html.replace(OPEN + now + CLOSE, OPEN + landing() + CLOSE));
  console.log('index.html: first paint written');
  process.exit(0);
}

test('the first paint is the landing of js/app/landing.js, word for word', () => {
  const pre = between(page());
  assert.ok(pre !== null, 'index.html has no first-paint markers');
  assert.strictEqual(pre, landing(), 'index.html is behind js/app/landing.js: node tests/shell.test.js --write');
});

test('the first paint sits in #view, after «Cargando…», with the landing\'s name, and nothing of it runs', () => {
  const html = page();
  assert.ok(/<main id="view" data-v="landing"><p class="soft" id="bootMsg"[^>]*>Cargando…<\/p>\s*<!-- first paint/.test(html), 'main#view');
  const pre = between(html);
  assert.ok(!/<script|\son[a-z]+=/i.test(pre), 'no script in the first paint');
  for (const h of pre.match(/href="[^"]+"/g)) assert.ok(/^href="\/(temas|blog)\//.test(h), 'a link of the first paint: ' + h);
});

test('every topic the landing links to has its public page (tools/site/topics.json)', () => {
  const slugs = new Set(JSON.parse(fs.readFileSync(path.join(root, 'tools/site/topics.json'), 'utf8')).topics.map(t => t.slug));
  const links = [...landing().matchAll(/href="\/temas\/([a-z0-9-]+)\/"/g)].map(m => m[1]);
  assert.ok(links.length >= 6, 'topics linked: ' + links.length);
  for (const s of links) assert.ok(slugs.has(s), 'no public page for /temas/' + s + '/');
});

test('js/shell.js is loaded in the head, before the page is read, and the app scripts are deferred', () => {
  const html = page(), head = html.slice(0, html.indexOf('</head>'));
  assert.ok(head.includes('<script src="js/shell.js"></script>'), 'js/shell.js in the head');
  const body = html.slice(html.indexOf('<body'));
  const scripts = [...body.matchAll(/<script\b[^>]*>/g)].map(m => m[0]);
  assert.ok(scripts.length > 30, 'scripts: ' + scripts.length);
  for (const s of scripts) assert.ok(/\sdefer\b/.test(s) && /\ssrc="js\//.test(s), 'not deferred: ' + s);
});

// js/shell.js run as the browser would, on a given phone.
function shell({ ua = '', store = {}, cookie = '', search = '', standalone = false, protocol = 'https:' } = {}) {
  const attrs = {};
  const ctx = {
    document: { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } }, cookie },
    localStorage: { getItem: k => (k in store ? store[k] : null) },
    navigator: { userAgent: ua, platform: '', maxTouchPoints: 0, standalone: standalone || undefined },
    matchMedia: () => ({ matches: standalone }),
    location: { search, protocol }
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/shell.js'), 'utf8'), ctx);
  return (attrs['data-boot'] || '').split(' ').filter(Boolean);
}
const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
  iphoneWA: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.6.77',
  iphoneIcon: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
  androidFB: 'Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/AP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/460.0]',
  instagram: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36 Instagram 330.0',
  pixel: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36',
  desktop: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'
};

test('a new visitor sees the landing; anyone the app greets otherwise sees «Cargando…»', () => {
  assert.deepStrictEqual(shell({ ua: UA.pixel }), []);
  assert.deepStrictEqual(shell({ ua: UA.desktop, store: { 'ye-install': 'no' } }), []);   // the install card dismissed is no profile
  for (const k of ['roe-guest-v1', 'ye-setup', 'ye-lesson', 'roe-acct-last'])
    assert.deepStrictEqual(shell({ ua: UA.pixel, store: { [k]: '{"v":2}' } }), ['app'], k);
  assert.deepStrictEqual(shell({ ua: UA.pixel, store: { 'roe-guest-v1': 'null' } }), [], 'a profile erased');
  assert.deepStrictEqual(shell({ ua: UA.pixel, cookie: 'a=b; roe_logged_in=1' }), ['app']);
  for (const q of ['?semana=futbol', '?empezar=soccer', '?login=error', '?x=1&semana=a'])
    assert.deepStrictEqual(shell({ ua: UA.pixel, search: q }), ['app'], q);
  assert.deepStrictEqual(shell({ ua: UA.pixel, search: '?utm_source=x' }), []);
  assert.deepStrictEqual(shell({ ua: UA.pixel, standalone: true }), ['app']);
  assert.deepStrictEqual(shell({ ua: UA.pixel, protocol: 'file:' }), ['app']);
});

test('no «Continuar con Google» where the app never offers it: the same browsers as js/pwa-logic.js, inAppBrowser', () => {
  for (const [k, ua] of Object.entries(UA)) {
    const nog = shell({ ua }).includes('nog');
    assert.strictEqual(nog, PW.inAppBrowser(ua, false), k);
  }
  assert.ok(shell({ ua: UA.iphoneIcon, standalone: true }).includes('nog'), 'the icon on an iPhone');
  assert.ok(!shell({ ua: UA.pixel, standalone: true }).includes('nog'), 'the icon on Android');
});

test('the fallback faces of the two fonts are declared, and first in line after each font', () => {
  const html = page();
  for (const f of ['Lexend', 'Bricolage Grotesque']) {
    const face = new RegExp(`@font-face \\{ font-family: "${f} fallback"; src: local\\("Arial[^}]*size-adjust: [0-9.]+%; ascent-override: [0-9.]+%; descent-override: [0-9.]+%; line-gap-override: 0%; \\}`);
    assert.ok(face.test(html), f + ' fallback face');
    assert.ok(html.includes(`"${f}", "${f} fallback", system-ui`), f + ' fallback in the stack');
  }
});

console.log(n + ' tests passed');
