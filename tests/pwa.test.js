/* The installable app without a browser (docs/pwa.md): js/pwa-logic.js (install steps, when the card is offered,
   quiet updates, the lessons kept, the reminder's time, the progress carried into the iPhone app), the helpers of
   sw.js (the shell read from index.html, where each request goes, the audio of a lesson, range requests, the
   reminder's words) and the manifest with its icons. Run: node tests/pwa.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const YE = require('../js/own.js');
const PW = require('../js/pwa-logic.js');
const SW = require('../sw.js');

const root = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok ' + name); };

const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0 Mobile/15E148 Safari/604.1',
  pixel: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36',
  desktop: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'
};

test('install steps by browser: iPhone Safari, iPhone Chrome, the native prompt, the Android menu, in-app, installed', () => {
  assert.strictEqual(PW.installMode({ ios: true, ua: UA.iphone }), 'ios');
  assert.strictEqual(PW.installMode({ ios: true, ua: UA.iphoneChrome }), 'iosOther');
  assert.strictEqual(PW.installMode({ ua: UA.pixel, prompt: true }), 'prompt');
  assert.strictEqual(PW.installMode({ ua: UA.pixel }), 'android');
  assert.strictEqual(PW.installMode({ ua: UA.desktop }), 'none');
  assert.strictEqual(PW.installMode({ ua: UA.desktop, prompt: true }), 'prompt');
  // WhatsApp's browser never installs, whatever else is true: it points to Safari or Chrome.
  assert.strictEqual(PW.installMode({ inApp: true, ios: true, ua: UA.iphone, prompt: true }), 'in-app');
  assert.strictEqual(PW.installMode({ standalone: true, inApp: true, ios: true }), 'installed');
});

/* The app opened from its icon on an iPhone sends a user agent without "Safari/", the same shape as every app's own
   browser (WKWebView); the page took it for WhatsApp's browser, with no reminder, no sound and the in-app hints
   (tester round 3, M5). Standalone wins. */
const ICON_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const WA_UA = ICON_UA + ' WhatsApp/24.20.79';
test("an app's own browser (WhatsApp, Instagram, Facebook, any WKWebView), never the icon on the home screen", () => {
  assert.strictEqual(PW.inAppBrowser(ICON_UA, true), false, 'the icon: standalone, although its user agent has no Safari/');
  assert.strictEqual(PW.inAppBrowser(ICON_UA, false), true, 'the same user agent outside the icon is a WKWebView');
  assert.strictEqual(PW.inAppBrowser(WA_UA, false), true, 'WhatsApp on an iPhone');
  assert.strictEqual(PW.inAppBrowser(UA.pixel + ' WhatsApp/2.24.20', false), true, 'WhatsApp on Android');
  assert.strictEqual(PW.inAppBrowser(ICON_UA + ' [FBAN/FBIOS;FBAV/450.0]', false), true, 'Facebook');
  assert.strictEqual(PW.inAppBrowser(ICON_UA + ' Instagram 300.0', false), true, 'Instagram');
  for (const k of ['iphone', 'iphoneChrome', 'pixel', 'desktop']) assert.strictEqual(PW.inAppBrowser(UA[k], false), false, k);
  assert.strictEqual(PW.inAppBrowser('', false), false);
  assert.strictEqual(PW.installMode({ standalone: true, inApp: PW.inAppBrowser(ICON_UA, true), ios: true, ua: ICON_UA }), 'installed');
});

/* The install card names the device it is on; only a phone hears of WhatsApp's icon (tester army, X-10: a computer
   and an iPad were told «Instálala en tu teléfono… como el de WhatsApp»). */
test('the device the install card speaks of: a phone, an iPad (also as Safari on an iPad, a Mac with touch), a tablet, a computer', () => {
  for (const ua of [UA.iphone, UA.iphoneChrome, UA.pixel, ICON_UA, WA_UA, UA.pixel + ' WhatsApp/2.24.20', 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0'])
    assert.strictEqual(PW.deviceKind(ua, 5), 'phone', ua);
  assert.strictEqual(PW.deviceKind('Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', 5), 'ipad');
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
  assert.strictEqual(PW.deviceKind(mac, 5), 'ipad', 'Safari on an iPad asks for the computer page: a Mac with a touch screen');
  assert.strictEqual(PW.deviceKind(mac, 0), 'computer');
  assert.strictEqual(PW.deviceKind('Mozilla/5.0 (Linux; Android 13; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36', 10), 'tablet');
  assert.strictEqual(PW.deviceKind(UA.desktop, 0), 'computer');
  assert.strictEqual(PW.deviceKind('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0', 10), 'computer', 'a laptop with a touch screen');
  assert.strictEqual(PW.deviceKind('', 0), 'computer');
});
// The page's own names (js/app/speech.js run in a vm, as the browser loads it after js/pwa-logic.js).
function pageNames(ua, standalone) {
  const vm = require('vm');
  const sb = { window: { YEPWA: PW }, navigator: { userAgent: ua, platform: 'iPhone', maxTouchPoints: 5, standalone },
    matchMedia: q => ({ matches: !!standalone && /display-mode:\s*standalone/.test(q) }), afterRender: [], console };
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/app/speech.js'), 'utf8') + '\nthis.T = { IN_APP, IOS, NO_GOOGLE, standalone: standalone() };', sb);
  return Object.assign({}, sb.T);   // an object of this realm
}
test('the page in the icon is not in an app\'s browser: the reminder, the sounds and the haptic as in Safari; Google stays out', () => {
  assert.deepStrictEqual(pageNames(ICON_UA, true), { IN_APP: false, IOS: true, NO_GOOGLE: true, standalone: true });
  assert.deepStrictEqual(pageNames(WA_UA, false), { IN_APP: true, IOS: true, NO_GOOGLE: true, standalone: false });
  assert.deepStrictEqual(pageNames(UA.iphone, false), { IN_APP: false, IOS: true, NO_GOOGLE: false, standalone: false });
});

test('the install card: from the second day with a class (inside WhatsApp too, with the steps that carry the progress), never again once dismissed or installed', () => {
  assert.strictEqual(PW.offerInstall({ days: 0, mode: 'ios' }), false);
  assert.strictEqual(PW.offerInstall({ days: 1, mode: 'ios' }), false, 'the first day already asks a lot');
  assert.strictEqual(PW.offerInstall({ days: 2, mode: 'ios' }), true, 'she came back: now it helps');
  assert.strictEqual(PW.offerInstall({ days: 7, mode: 'prompt' }), true);
  assert.strictEqual(PW.offerInstall({ days: 2, mode: 'android' }), true);
  assert.strictEqual(PW.offerInstall({ days: 1, mode: 'in-app' }), false);
  assert.strictEqual(PW.offerInstall({ days: 2, mode: 'in-app' }), true, 'inside WhatsApp: the link, the icon, then the progress, in that order');
  assert.strictEqual(PW.offerInstall({ days: 3, mode: 'ios', dismissed: true }), false);
  assert.strictEqual(PW.offerInstall({ days: 3, mode: 'installed' }), false);
  assert.strictEqual(PW.offerInstall({ days: 3, mode: 'none' }), false);
  assert.strictEqual(PW.offerInstall({ classes: 5, mode: 'ios' }), false, 'classes on one day are one day');
});

test('a new version takes over only on a quiet screen, never in a class', () => {
  for (const v of ['landing', 'hoy', 'frases', 'avance', 'yo', 'boot']) assert.ok(PW.quiet(v), v);
  for (const v of ['lesson', 'class', 'onb', 'gate', 'animal', 'topics']) assert.ok(!PW.quiet(v), v);
});

// Tester round 4, p8: the takeover came 301 s after the page asked, in the middle of her review, and the page reloaded.
test('once the new version has the page, it reloads only if the moment is still quiet, else at the next one', () => {
  assert.strictEqual(PW.reloadNow({ view: 'hoy', busy: false, hidden: false, touched: false }), true, 'home, untouched since it asked');
  assert.strictEqual(PW.reloadNow({ view: 'hoy', busy: false, hidden: false, touched: true }), false, 'touched since: it waits');
  assert.strictEqual(PW.reloadNow({ view: 'hoy', busy: false, hidden: true, touched: true }), true, 'the next quiet moment: the page in the background');
  assert.strictEqual(PW.reloadNow({ view: 'hoy', busy: true, hidden: true, touched: false }), false, 'the day\'s review begun, or a postcard to pin: never');
  for (const view of ['lesson', 'class', 'onb', 'gate', 'topics']) assert.strictEqual(PW.reloadNow({ view, busy: false, hidden: true, touched: false }), false, view + ': never mid-step');
});

test('the reminder time: rounded down to the quarter hour, anything else refused', () => {
  assert.strictEqual(PW.roundTime('19:07'), '19:00');
  assert.strictEqual(PW.roundTime('7:59'), '07:45');
  assert.strictEqual(PW.roundTime('23:59:00'), '23:45');
  for (const bad of ['', '24:00', '19', '7pm', null, '19:60']) assert.strictEqual(PW.roundTime(bad), null, String(bad));
  assert.deepStrictEqual([...PW.keyBytes('BAEC_-8')], [4, 1, 2, 255, 239]);
});

test('the progress carried from Safari into the iPhone app: the same profile, accents included', () => {
  const p = YE.newProfile();
  p.name = 'Ñuñoa José'; p.topics = ['soccer']; p.classes.push({ lesson: 'soccer-1', date: '2026-12-05', t: 'Mi equipo y yo', n: 5, values: {} });
  const text = PW.packProfile(p);
  assert.ok(text.startsWith(PW.PACK) && /^[A-Za-z0-9_:-]+$/.test(text));
  assert.deepStrictEqual(PW.unpackProfile(text), p);
  assert.deepStrictEqual(PW.unpackProfile('  copied:\n' + text.slice(0, 40) + '\n' + text.slice(40) + ' '), p, 'line breaks of a paste are ignored');
  for (const bad of ['', 'hola', PW.PACK, PW.PACK + '!!!', PW.PACK + Buffer.from('[1,2]').toString('base64')]) assert.strictEqual(PW.unpackProfile(bad), null, bad);
  assert.ok(YE.migrate(PW.unpackProfile(text)).profile, 'the page accepts it as a profile');
});

test('lessons kept on the phone: the one in progress, the next in every topic, the one after, and those done', () => {
  const cat = read('content/catalogue.json');
  const index = { format: 2, lessons: { formula1: [1, 2, 3, 4, 5, 6], 'daily-life': [1, 2, 3, 4, 5, 6], 'data-science': [1, 2] } };
  const p = s => '/content/lessons/' + s + '.json';
  const u = YE.newProfile(); u.name = 'Ana'; u.topics = ['formula1', 'data-science'];
  let k = PW.keepList(YE, u, cat, index, null, p);
  assert.deepStrictEqual(k.lessons, [p('formula1-1'), p('data-science-1'), p('formula1-2')]);
  assert.deepStrictEqual(k.audio, ['formula1-1', 'formula1-2'], 'the sound of the current and the next class');
  u.classes.push({ lesson: 'formula1-1', date: '2026-12-03', n: 5, values: {} });
  k = PW.keepList(YE, u, cat, index, 'formula1-2', p);
  assert.strictEqual(k.lessons[0], p('formula1-2'), 'the class in progress first');
  assert.ok(k.lessons.includes(p('formula1-1')), 'a class done stays: its phrases are reviewed');
  assert.ok(k.lessons.includes(p('formula1-3')) || k.lessons.includes(p('daily-life-3')), 'and the one after: ' + k.lessons);
  assert.strictEqual(k.audio.length, 2);
  assert.ok(k.lessons.every(x => !/repaso|minuto/.test(x)), 'built reviews have no file');
  const gen = PW.keepList(YE, u, cat, { lessons: {} }, null, p);
  assert.deepStrictEqual(gen.lessons, [], 'nothing that is not in the index');
});

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
test("the worker's shell is everything index.html loads, and every file of it exists", () => {
  const shell = SW.shellFrom(html);
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => '/' + m[1]);
  assert.ok(scripts.length > 20);
  for (const s of scripts) assert.ok(shell.includes(s), 'missing from the shell: ' + s);
  for (const f of ['/manifest.webmanifest', '/assets/icons/apple-touch-icon.png', '/assets/fonts/lexend-wght.woff2', '/intro/intro.js']) assert.ok(shell.includes(f), f);
  for (const f of shell.filter(x => x !== '/')) assert.ok(fs.existsSync(path.join(root, f)), 'the shell names a file that does not exist: ' + f);
  for (const f of SW.CONTENT_FIXED.filter(x => !/generated|audio|index\.json/.test(x))) assert.ok(fs.existsSync(path.join(root, f)), f);
});

test('where each request goes: never /api or /auth, never another site, never anything but GET', () => {
  const O = 'https://site.test', r = (p, mode, m) => SW.route(m || 'GET', O + p, mode || 'cors', O);
  assert.strictEqual(r('/api/push/key'), 'skip');
  assert.strictEqual(r('/api/interest?key=1'), 'skip');
  assert.strictEqual(r('/auth/google/start', 'navigate'), 'skip');
  assert.strictEqual(r('/auth/providers'), 'skip');
  assert.strictEqual(r('/content/lessons/pets-1.json', 'cors', 'POST'), 'skip');
  assert.strictEqual(SW.route('GET', 'https://www.youtube.com/results', 'navigate', O), 'skip');
  assert.strictEqual(r('/sw.js'), 'skip');
  assert.strictEqual(r('/', 'navigate'), 'app');
  assert.strictEqual(r('/?login=error', 'navigate'), 'app');
  assert.strictEqual(r('/privacidad.html', 'navigate'), 'page');
  assert.strictEqual(r('/blog/aprender-ingles', 'navigate'), 'page', 'other pages of the site stay the network\'s');
  assert.strictEqual(r('/content/lessons/pets-1.json'), 'lesson');
  assert.strictEqual(r('/content/generated/gen-cocina/gen-cocina-1.json'), 'lesson');
  assert.strictEqual(r('/audio/k1/idx/pets-1.json'), 'lesson');
  assert.strictEqual(r('/audio/k1/f/abc123-s.webm'), 'audio');
  assert.strictEqual(r('/content/index.json'), 'content');
  assert.strictEqual(r('/content/generated/catalogue.json'), 'content');
  assert.strictEqual(r('/audio/k1/manifest.json'), 'content');
  assert.strictEqual(r('/js/app/home.js'), 'shell');
  assert.strictEqual(r('/assets/avatars/bases/fox.svg'), 'assets');
  assert.strictEqual(r('/img/stamps/pets.svg'), 'assets', 'the stamps of «Mi bitácora», kept like the other pictures');
  assert.strictEqual(r('/preview/design/index.html'), 'skip');
});

test('the stamps of «Mi bitácora» kept at install: every file content/stamps.json lists, and nothing outside img/stamps/', () => {
  const list = require('../content/stamps.json'), files = SW.stampFilesOf(list);
  assert.ok(SW.CONTENT_FIXED.includes('/content/stamps.json'));
  assert.ok(files.includes('/img/stamps/pets.svg') && files.includes('/img/stamps/edition.svg') && files.includes('/img/stamps/edition-wide.svg'), files.join(' '));
  for (const f of files) assert.ok(fs.existsSync(path.join(root, f)), 'the list names a file that does not exist: ' + f);
  assert.strictEqual(files.length, fs.readdirSync(path.join(root, 'img/stamps')).filter(f => f.endsWith('.svg')).length, 'every stamp, once');
  assert.deepStrictEqual(SW.stampFilesOf({ topics: { a: { file: '../sw.js' }, b: { file: 'https://x.test/a.svg' }, c: { file: 'img/stamps/a b.svg' } } }), []);
  assert.deepStrictEqual(SW.stampFilesOf(null), []);
});
test('the audio of a lesson: both speeds in the format this browser plays, capped', () => {
  const idx = { abc: [[1], [2]], 'd_e-f': [0, 0], 'bad/key': [0, 0] };
  assert.deepStrictEqual(SW.audioFilesOf(idx, '/audio/k1/', 'webm', 100),
    ['/audio/k1/f/abc-n.webm', '/audio/k1/f/abc-s.webm', '/audio/k1/f/d_e-f-n.webm', '/audio/k1/f/d_e-f-s.webm']);
  assert.strictEqual(SW.audioFilesOf(idx, '/audio/k1/', 'mp3', 3).length, 3);
  assert.deepStrictEqual(SW.audioFilesOf(idx, '/audio/k1/', '../x', 9), []);
  assert.deepStrictEqual(SW.audioFilesOf(null, '/audio/k1/', 'webm', 9), []);
  // a key made as MP3 only (tools/audio/render.py: the index entry's third item) is fetched as MP3 whatever the format
  assert.deepStrictEqual(SW.audioFilesOf({ abc: [[0], [0], 'mp3'] }, '/audio/k1/', 'webm', 9), ['/audio/k1/f/abc-n.mp3', '/audio/k1/f/abc-s.mp3']);
});

test('range requests answered from a cached file', () => {
  assert.deepStrictEqual(SW.parseRange('bytes=0-', 100), [0, 99]);
  assert.deepStrictEqual(SW.parseRange('bytes=10-19', 100), [10, 19]);
  assert.deepStrictEqual(SW.parseRange('bytes=90-500', 100), [90, 99]);
  assert.deepStrictEqual(SW.parseRange('bytes=-10', 100), [90, 99]);
  assert.strictEqual(SW.parseRange('bytes=100-', 100), null);
  assert.strictEqual(SW.parseRange('bytes=5-2', 100), null);
  assert.strictEqual(SW.parseRange('items=0-1', 100), null);
});

test('the reminder is gentle: short, no guilt, no streaks, no numbers', () => {
  assert.ok(SW.REMINDERS.length >= 3);
  for (const t of SW.REMINDERS) {
    assert.ok(t.length <= 80, t);
    assert.ok(!/racha|perd|olvid|falta|debes|tienes que|!|\d/i.test(t), 'not gentle: ' + t);
  }
  assert.strictEqual(SW.reminderText(1), SW.REMINDERS[1]);
  assert.ok(SW.REMINDERS.includes(SW.reminderText(-5)));
});

// The width and height of a PNG file (its IHDR), and whether it has transparency (colour type 6, RGBA).
function png(file) {
  const b = fs.readFileSync(file);
  assert.strictEqual(b.toString('hex', 0, 8), '89504e470d0a1a0a', file + ' is not a PNG');
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alpha: b[25] === 6 || b[25] === 4, b };
}
// Whether any pixel of an RGBA PNG is not fully opaque (the iPhone fills such pixels with black).
function anyClear(b) {
  const chunks = [];
  for (let i = 8; i < b.length;) { const len = b.readUInt32BE(i), type = b.toString('ascii', i + 4, i + 8); if (type === 'IDAT') chunks.push(b.subarray(i + 8, i + 8 + len)); i += 12 + len; }
  const raw = zlib.inflateSync(Buffer.concat(chunks)), w = b.readUInt32BE(16), bpp = 4, stride = w * bpp + 1;
  // Filters do not change whether alpha is 255 on the first pixel of each row after unfiltering; read it properly.
  const h = b.readUInt32BE(20), out = Buffer.alloc(w * h * bpp);
  for (let y = 0; y < h; y++) {
    const f = raw[y * stride];
    for (let x = 0; x < w * bpp; x++) {
      const a = raw[y * stride + 1 + x], left = x >= bpp ? out[y * w * bpp + x - bpp] : 0, up = y ? out[(y - 1) * w * bpp + x] : 0, ul = y && x >= bpp ? out[(y - 1) * w * bpp + x - bpp] : 0;
      const pa = Math.abs(up - ul), pb = Math.abs(left - ul), pc = Math.abs(left + up - 2 * ul);
      const pred = [0, left, up, (left + up) >> 1, pa <= pb && pa <= pc ? left : pb <= pc ? up : ul][f];
      out[y * w * bpp + x] = (a + pred) & 255;
    }
  }
  for (let i = 3; i < out.length; i += 4) if (out[i] !== 255) return true;
  return false;
}

test('the manifest: Spanish, standalone, its colours, and icons of the sizes they say (192, 512, maskable)', () => {
  const m = read('manifest.webmanifest');
  assert.strictEqual(m.lang, 'es');
  assert.strictEqual(m.display, 'standalone');
  assert.strictEqual(m.start_url, '/');
  assert.strictEqual(m.scope, '/');
  assert.strictEqual(m.short_name, 'Ya Entendí');
  assert.ok(m.short_name.length <= 12, 'the short name fits under an icon');
  assert.ok(/^#[0-9a-f]{6}$/i.test(m.theme_color) && /^#[0-9a-f]{6}$/i.test(m.background_color));
  assert.ok(html.includes(`<meta name="theme-color" content="${m.theme_color}">`), 'the page says the same theme colour');
  const sizes = new Set();
  for (const ic of m.icons) {
    const f = png(path.join(root, ic.src));
    assert.strictEqual(`${f.w}x${f.h}`, ic.sizes, ic.src);
    assert.strictEqual(ic.type, 'image/png');
    sizes.add(ic.sizes + ' ' + ic.purpose);
    if (ic.purpose === 'maskable') assert.ok(!f.alpha || !anyClear(f.b), ic.src + ': a maskable icon fills its whole square');
  }
  for (const s of ['192x192 any', '512x512 any', '192x192 maskable', '512x512 maskable']) assert.ok(sizes.has(s), s);
});

test("the iPhone's icons: 180 linked from the page, 167, 152 and 120 beside it, none with transparency", () => {
  assert.ok(html.includes('<link rel="apple-touch-icon" href="assets/icons/apple-touch-icon.png">'));
  assert.ok(html.includes('<link rel="manifest" href="manifest.webmanifest">'));
  for (const [f, s] of [['apple-touch-icon.png', 180], ['apple-touch-icon-167.png', 167], ['apple-touch-icon-152.png', 152], ['apple-touch-icon-120.png', 120]]) {
    const p = png(path.join(root, 'assets/icons', f));
    assert.deepStrictEqual([p.w, p.h], [s, s], f);
    assert.ok(!p.alpha || !anyClear(p.b), f + ' must be opaque');
  }
  assert.deepStrictEqual((({ w, h }) => [w, h])(png(path.join(root, 'assets/icons/icon-32.png'))), [32, 32]);
});

test("the worker's version: 'dev' in the repository, the shell's hash once stamped (tools/pwa/stamp.py)", () => {
  assert.strictEqual(SW.VERSION, 'dev', 'sw.js is committed unstamped; the deploy job stamps it');
  const v = require('child_process').execFileSync('python3', [path.join(root, 'tools/pwa/stamp.py'), '--print'], { encoding: 'utf8' }).trim();
  assert.ok(/^[0-9a-f]{12}$/.test(v), v);
});

/* The same learner in two places (tester army, L-1, L-2 and L-9): which profile an account starts with, and what two
   tabs saved in the same instant, joined. */
const prof = (classes, sv, extra) => Object.assign({ v: 2, name: 'Rosa', sv, classes: classes.map(([lesson, date]) => ({ lesson, date: date || '2026-12-07' })),
  ph: {}, cp: {}, ms: {}, vals: {}, gates: {}, gu: {}, hid: [], wanted: [], asked: [], rd: [], own: [], later: [], log: [], days: 0 }, extra || {});

test('an account starts with the server\'s profile, or this phone\'s copy the server has not got yet (L-2)', () => {
  const server = prof([['reading-1'], ['reading-2']], 5);
  assert.deepStrictEqual(PW.pickProfile({ server, local: null, guest: null }), { use: 'server', push: false, dropGuest: false, ask: null });
  // a copy as the server has it: the server's
  assert.strictEqual(PW.pickProfile({ server, local: { p: prof([['reading-1'], ['reading-2']], 5), synced: 5 } }).use, 'server');
  // a class whose save failed, then a reload: the server is as this phone last saw it, so the copy goes up
  const local = { p: prof([['reading-1'], ['reading-2'], ['reading-3']], 8), synced: 5 };
  assert.deepStrictEqual(PW.pickProfile({ server, local, guest: null }), { use: 'local', push: true, dropGuest: false, ask: null });
  // the same before any server profile (the first sign-in's save failed)
  assert.strictEqual(PW.pickProfile({ server: null, local: { p: prof([['reading-1']], 2), synced: 0 } }).use, 'local');
  // a profile from before the numbers (no sv) on the server, and a copy made from it
  assert.strictEqual(PW.pickProfile({ server: prof([['reading-1']]), local: { p: prof([['reading-1'], ['reading-2']], 1), synced: 0 } }).use, 'local');
  // another phone saved meanwhile: the copy's class the server lacks is never dropped without a word
  assert.deepStrictEqual(PW.pickProfile({ server: prof([['reading-1'], ['reading-2'], ['pets-3']], 7), local }).ask, { acct: 'server', phone: 'local' });
  // another phone saved meanwhile, and this copy has nothing the server lacks: the server's
  assert.strictEqual(PW.pickProfile({ server: prof([['reading-1'], ['reading-2'], ['reading-3']], 7), local }).use, 'server');
});

test('a guest\'s classes at sign-in: carried to a new account, asked about when the account has others, dropped when the account has them all (L-9)', () => {
  const guest = prof([['reading-1'], ['reading-2']], 3);
  assert.deepStrictEqual(PW.pickProfile({ server: null, local: null, guest }), { use: 'guest', push: true, dropGuest: true, ask: null });
  assert.deepStrictEqual(PW.pickProfile({ server: prof([['pets-1']], 4), local: null, guest }).ask, { acct: 'server', phone: 'guest' });
  assert.deepStrictEqual(PW.pickProfile({ server: prof([['reading-1'], ['reading-2'], ['reading-3']], 4), local: null, guest }), { use: 'server', push: false, dropGuest: true, ask: null });
  // the account's side is this phone's copy not sent yet
  const local = { p: prof([['pets-1'], ['pets-2']], 6), synced: 4 };
  assert.deepStrictEqual(PW.pickProfile({ server: prof([['pets-1']], 4), local, guest }).ask, { acct: 'local', phone: 'guest' });
  // nothing anywhere: the first run
  assert.deepStrictEqual(PW.pickProfile({ server: null, local: null, guest: null }), { use: '', push: false, dropGuest: false, ask: null });
});

test('two tabs that saved in the same instant: neither class nor phrase nor moment is lost (L-1)', () => {
  const mine = prof([['reading-1', '2026-12-07'], ['reading-2', '2026-12-08'], ['reading-4', '2026-12-10']], 9,
    { ph: { 'reading-1.p1': [1], 'reading-4.p1': [4] }, ms: { said_it: { d: '2026-12-08' } }, log: [{ d: '2026-12-10', w: 'lesson' }], days: 3, hid: ['a'] });
  const theirs = prof([['reading-1', '2026-12-07'], ['reading-2', '2026-12-08'], ['reading-3', '2026-12-09']], 10,
    { ph: { 'reading-1.p1': [9], 'reading-3.p1': [3] }, ms: { caught_word: { d: '2026-12-09' } }, log: [{ d: '2026-12-09', w: 'lesson' }], days: 4, hid: ['b'], vals: { reading: { title: 'Fundación' } } });
  const out = PW.mergeProfile(mine, theirs);
  assert.strictEqual(out, mine, 'joined into this tab\'s own profile');
  assert.deepStrictEqual(mine.classes.map(c => c.lesson), ['reading-1', 'reading-2', 'reading-3', 'reading-4'], 'by date');
  assert.deepStrictEqual(Object.keys(mine.ph).sort(), ['reading-1.p1', 'reading-3.p1', 'reading-4.p1']);
  assert.deepStrictEqual(mine.ph['reading-1.p1'], [1], 'what this tab has stays');
  assert.deepStrictEqual(Object.keys(mine.ms).sort(), ['caught_word', 'said_it']);
  assert.deepStrictEqual(mine.log.map(e => e.d), ['2026-12-09', '2026-12-10']);
  assert.deepStrictEqual(mine.hid, ['a', 'b']);
  assert.strictEqual(mine.vals.reading.title, 'Fundación');
  assert.deepStrictEqual([mine.days, mine.sv], [4, 10]);
  assert.strictEqual(PW.svOf({ sv: 3 }), 3); assert.strictEqual(PW.svOf({}), 0); assert.strictEqual(PW.svOf(null), 0);
});

console.log(`\n${n} PWA tests passed`);
