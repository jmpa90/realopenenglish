/* Live check, section 28 (run by tests/live_check.js): the installable app (docs/pwa.md).
   Every engine: the install card comes on the second day with a class and never before, with the steps of this
   phone (Share → «Agregar a inicio» on an iPhone, Chrome's own prompt or its menu on Android), inside WhatsApp's
   browser the steps that carry the progress to the icon (no «Continuar con Google», which Google refuses there),
   copied there and pasted in the icon with the same week, class and topics, and once dismissed it stays away; the daily reminder in «Sobre mí» is
   hidden until our API answers that it is set up, then opt-in at a chosen time and easy to turn off (the browser's
   push service is a stand-in here); the screen of what still works offline.
   Chromium only (Playwright drives service workers there): what Lighthouse would check for installability (Chrome's
   own list of installability errors, the manifest, the icons), the worker keeping the next lessons and their audio,
   the page and a class with the connection cut (context.setOffline), a range request answered from the cache, and
   a new version that waits while a class is open and takes over at a quiet moment.
   PWA_SHOTS=dir saves the install card's picture. */
'use strict';
const fs = require('fs');
const path = require('path');
const { assert, BASE, clean, DEVICE, ENGINE, errors, has, hasNot, open, seed, SET, targets } = require('../helpers');
const PW = require('../../../js/pwa-logic.js');

const SHOTS = process.env.PWA_SHOTS || '';
const profile = (classes, extra, dates) => Object.assign({ v: 2, name: 'Rosa', door: 'me-defiendo', topics: ['formula1'], interests: [], set: Object.assign({}, SET), vals: {},
  classes: classes.map((lesson, i) => ({ lesson, date: (dates || [])[i] || '2026-12-04', t: 'Una clase', n: 5, values: {} })), avatar: { b: '', w: {} } }, extra || {});
const TWO_DAYS = ['2026-12-03', '2026-12-04'];   // she came back: the card's moment
const card = page => page.locator('#installCard');
// The card is compact until «Ver cómo» opens its steps (tester round 4, p3); returns its text with the steps.
async function steps(page) {
  if (await page.locator('#installCard [data-a=installSteps]').count()) {
    await page.locator('#installCard [data-a=installSteps]').click();
    await page.locator('#installSteps').waitFor();
    assert.ok(await page.evaluate(() => document.activeElement && document.activeElement.id === 'installSteps'), 'the focus goes to the steps');
  }
  return card(page).innerText();
}
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await card(page).scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(SHOTS, name) }); } };
const IOS = ['iphone', 'ipad'].includes(DEVICE);
// The browser's push service, a stand-in: permission granted, a subscription with a push address.
const fakePush = () => {
  const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/walk-test-123', unsubscribe: () => Promise.resolve(true) };
  let have = null;
  const reg = { pushManager: { getSubscription: () => Promise.resolve(have), subscribe: () => { have = sub; return Promise.resolve(sub); } } };
  window.Notification = function () {};
  window.Notification.permission = 'default';
  window.Notification.requestPermission = () => { window.Notification.permission = 'granted'; return Promise.resolve('granted'); };
  window.PushManager = window.PushManager || function () {};
  const sw = navigator.serviceWorker || {};
  Object.defineProperty(sw, 'ready', { configurable: true, get: () => Promise.resolve(reg) });
  if (!navigator.serviceWorker) Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: Object.assign(sw, { register: () => Promise.reject(new Error('off')), addEventListener() {} }) });
};

async function installCardChecks(T) {
  let page = T.page;
  // Before the first class, and on the day of the first class (two classes that day): nothing about installing.
  await seed(page, profile([]));
  assert.strictEqual(await card(page).count(), 0, 'the install card waits for a class');
  await seed(page, profile(['formula1-1', 'formula1-2']));
  await page.waitForTimeout(300);
  assert.strictEqual(await card(page).count(), 0, 'the first day asks enough of a beginner');
  // On the second day with a class: once, with the steps of this phone.
  await seed(page, profile(['formula1-1', 'formula1-2'], null, TWO_DAYS));
  await page.waitForTimeout(300);
  const want = IOS ? 'ios' : DEVICE === 'pixel' ? 'android' : 'none';
  if (want === 'none' && !(await card(page).count())) return page;   // a computer without Chrome's prompt: no card
  await card(page).waitFor();
  let t = await card(page).innerText();
  // It names the device it is on, and compares the icon with WhatsApp's only on a phone (tester army, X-10).
  const kind = PW.deviceKind(...await page.evaluate(() => [navigator.userAgent, navigator.maxTouchPoints]));
  has(t, 'Instálala en tu ' + { phone: 'teléfono', ipad: 'iPad', tablet: 'tablet', computer: 'computador' }[kind]); has(t, 'Ahora no');
  if (kind === 'phone') has(t, 'como el de WhatsApp'); else hasNot(t, 'WhatsApp');
  // After today's page, under the frame of the stamp, never between the class and the frame (tester round 4, p3).
  assert.ok(await page.evaluate(() => document.querySelector('#todayPage').compareDocumentPosition(document.querySelector('#installCard')) & Node.DOCUMENT_POSITION_FOLLOWING
    && !document.querySelector('#todayPage').contains(document.querySelector('#installCard'))), 'the install card comes after today\'s page');
  if (want !== 'none' && !(await page.locator('[data-a=installGo]').count())) {
    hasNot(t, 'Agregar a inicio', 'compact: the steps wait for «Ver cómo»');
    t = await steps(page);
  }
  if (want === 'ios') {
    has(t, 'Compartir'); has(t, '«Agregar a inicio»'); has(t, 'Copiar mi avance');
    assert.strictEqual(await page.locator('#installCard .ios-pic').count(), 1, 'the small picture of the Share button');
    await clean(page, 'install card, iPhone'); await targets(page, 'install card, iPhone');
    await shot(page, `install-card-${DEVICE}-${ENGINE}.png`);
    await page.getByRole('button', { name: 'Copiar mi avance' }).click();
    await page.getByRole('button', { name: 'Avance copiado ✓' }).waitFor();
  } else {
    // Chrome's own prompt, when the browser offers it (a stand-in event: headless Chrome may not).
    if (!(await page.locator('[data-a=installGo]').count())) {
      has(t, '«Instalar aplicación»');
      await page.evaluate(() => {
        const e = new Event('beforeinstallprompt', { cancelable: true });
        e.prompt = () => { window.__prompted = (window.__prompted || 0) + 1; return Promise.resolve(); };
        e.userChoice = Promise.resolve({ outcome: 'dismissed' });
        window.dispatchEvent(e);
      });
    }
    await page.locator('[data-a=installGo]').waitFor();
    await clean(page, 'install card, Android'); await targets(page, 'install card, Android');
    await shot(page, `install-card-${DEVICE}-${ENGINE}.png`);
    await page.locator('[data-a=installGo]').click();
    if (await page.evaluate(() => window.__prompted !== undefined)) assert.strictEqual(await page.evaluate(() => window.__prompted), 1, 'the native prompt opened');
  }
  // «Ahora no»: gone, also after a reload.
  await page.getByRole('button', { name: 'Ahora no' }).click();
  assert.strictEqual(await card(page).count(), 0);
  await page.reload(); await page.locator('#classCard').waitFor(); await page.waitForTimeout(200);
  assert.strictEqual(await card(page).count(), 0, 'dismissed once, never again');
  return page;
}

/* A generated topic of her own (as A's «Marketing digital» may be), served here from a hand-made topic's lessons, so
   the carry can be seen to bring it along. */
const GEN = 'gen-test-carry';
async function generatedTopic(ctx) {
  await ctx.route('**/content/generated/catalogue.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ format: 2,
    topics: [{ id: GEN, kind: 'job', name_es: 'Marketing digital', emoji: '📣', sessions: 3, search_en: ['digital marketing'], keywords: ['zz avance de prueba'],
      generated: true, path: `content/generated/${GEN}/`, lessons: [1, 2, 3], added: '2026-12-05' }] }) }));
  await ctx.route(`**/content/generated/${GEN}/*.json`, async r => {
    const n = /-(\d)\.json/.exec(r.request().url())[1];
    const body = (await (await ctx.request.get(`${BASE}/content/lessons/soccer-${n}.json`)).text()).split('"soccer-').join(`"${GEN}-`).replace('"topic": "soccer"', `"topic": "${GEN}"`);
    return r.fulfill({ status: 200, contentType: 'application/json', body });
  });
}
// The clipboard, a stand-in: what the page copies is kept, and what it reads is what the test gives it.
const clipboard = given => {
  window.__clip = given || '';
  const c = { writeText: t => { window.__clip = String(t); return Promise.resolve(); }, readText: () => Promise.resolve(window.__clip) };
  Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => c });
};
// The class card's title once its lesson has been read (it names the class by its lesson when that file is in). An h2
// since tester round 3, p4: it follows the day's h1.
const settled = async page => {
  let last = '', same = 0;
  for (let k = 0; k < 50 && same < 3; k++) { const t = await page.locator('#classCard h2').innerText(); same = t === last ? same + 1 : 0; last = t; await page.waitForTimeout(200); }
  return last;
};
// The app opened from the icon on the home screen.
const standaloneApp = () => {
  Object.defineProperty(navigator, 'standalone', { configurable: true, get: () => true });
  const mm = window.matchMedia.bind(window);
  window.matchMedia = q => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} } : mm(q));
};

async function inAppChecks(T) {
  /* Inside WhatsApp's browser nothing installs, Google refuses to sign in, and what was done stays there. The card
     (from the second day) gives the steps in an order that carries the progress, because one clipboard holds one
     thing: the link to Safari or Chrome, where the icon is added; back here, «Copiar mi avance»; in the icon,
     «Pegar mi avance» (the two learners, 5 Dec 2026). «Sobre mí» offers the same copy. Then, in the app opened from
     the icon, the paste brings the same week, class and topics, a generated one included. */
  const ua = (IOS ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/2.24'
    : 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36 WhatsApp/2.24');
  let page = await open(T.browser, { userAgent: ua });
  await generatedTopic(page.context());
  await page.context().addInitScript(clipboard);
  await page.route('**/auth/providers', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"providers": ["google"]}' }));
  await page.goto(BASE + '/');
  await page.locator('[data-a=guest]').first().waitFor(); await page.waitForTimeout(300);
  assert.strictEqual(await page.locator('[data-a=login]').count(), 0, 'no «Continuar con Google» where Google refuses to sign in');
  const hers = profile(['formula1-1', 'formula1-2'], { topics: ['formula1', GEN], gen: { on: true, state: 'ready', src: 'w:marketing digital', w: 'Marketing digital', near: 'office', topic: GEN, use: GEN } }, TWO_DAYS);
  await seed(page, hers);
  await card(page).waitFor();
  hasNot(await card(page).innerText(), 'Copiar el enlace', 'compact until «Ver cómo»');
  let t = await steps(page);
  for (const x of ['Copiar el enlace', 'No abras el ícono todavía', 'Vuelve aquí, a este mismo enlace', 'Copiar mi avance', '«Pegar mi avance»']) has(t, x);
  // Where the address goes in: Safari's bar is at the bottom of an iPhone, Chrome's at the top (tester round 3, m5).
  has(t, IOS ? 'Toca la barra de la dirección (abajo, o arriba en algunos iPhone), pega el enlace' : 'Toca la barra de la dirección (arriba), pega el enlace');
  hasNot(t, 'pega el enlace arriba');
  assert.ok(t.indexOf('Copiar el enlace') < t.indexOf('Copiar mi avance') && t.indexOf('Copiar mi avance') < t.indexOf('«Pegar mi avance»'), 'the link first, the progress after, the paste last');
  await clean(page, 'install card, WhatsApp'); await targets(page, 'install card, WhatsApp');
  // one clipboard: each copy undoes the other's "copied"
  await page.getByRole('button', { name: 'Copiar el enlace' }).click();
  await page.getByRole('button', { name: 'Enlace copiado ✓' }).waitFor();
  assert.strictEqual(await page.evaluate(() => window.__clip), BASE + '/');
  await page.getByRole('button', { name: 'Copiar mi avance' }).click();
  await page.getByRole('button', { name: 'Avance copiado ✓' }).waitFor();
  assert.strictEqual(await page.getByRole('button', { name: 'Copiar el enlace' }).count(), 1, 'the link is no longer what is copied');
  const packed = await page.evaluate(() => window.__clip);
  assert.ok(packed.startsWith('YAENTENDI1:'), 'the format the icon pastes: ' + packed.slice(0, 20));
  const before = await settled(page);
  // «Sobre mí»: the same copy, next to the line that says the progress lives only in this browser
  await page.locator('[data-a=tab][data-v=yo]').click(); await page.locator('#carryBox').waitFor();
  has(await page.locator('#carryBox').innerText(), 'Copiar mi avance');
  assert.strictEqual(await page.locator('[data-a=toGoogle]').count(), 0, 'no Google in «Sobre mí» either');
  hasNot(await page.locator('#guestNote').innerText(), 'Con una cuenta', 'no promise of an account that cannot be made here');
  await clean(page, 'Sobre mí, WhatsApp');
  await page.context().close();

  // The icon: a new app with nothing in it shows «Pegar mi avance» on its first screen; the paste brings her back.
  page = await open(T.browser);
  await generatedTopic(page.context());
  await page.context().addInitScript(standaloneApp);
  await page.context().addInitScript(clipboard, packed);
  await page.goto(BASE + '/');
  await page.locator('#pasteBox').waitFor();
  has(await page.locator('#pasteBox').innerText(), '¿Ya hiciste clases?');
  await clean(page, 'the icon\'s first screen');
  await page.getByRole('button', { name: 'Pegar mi avance' }).click();
  await page.locator('#classCard').waitFor();
  assert.strictEqual(await settled(page), before, 'the same week and class as in WhatsApp');
  const got = await page.evaluate(() => JSON.parse(localStorage.getItem('roe-guest-v1')));
  assert.deepStrictEqual([got.name, got.topics, got.classes.map(c => c.lesson), got.gen.use], [hers.name, hers.topics, hers.classes.map(c => c.lesson), GEN], 'her name, topics, classes and her own topic');
  assert.strictEqual(await page.locator('#installCard').count(), 0, 'in the icon: nothing more to install');
  // «Mi bitácora» was hers in WhatsApp already: no line for learners from before it (tester round 3, m6).
  assert.strictEqual(await page.locator('#bitaMoved').count(), 0, 'no «Tus clases ya están en tu bitácora» after a paste');
  await page.locator('#moreBtn').click();
  has(await page.locator('#moreOpts').innerText(), 'Marketing digital', 'her own topic is there, under «Más opciones»');
  await clean(page, 'the icon after the paste');
  // «Sobre mí» in the icon offers «Pegar mi avance» too, and asks before the progress the icon has is replaced (tester
  // round 3, m7: an icon used before the paste had no way to bring the progress in but «Borrar mi perfil»).
  await page.locator('[data-a=tab][data-v=yo]').click();
  await page.locator('#pasteBox [data-a=pastePull]').waitFor();
  assert.strictEqual(await page.locator('#carryBox').count(), 0, 'in the icon: nothing to copy, only to paste');
  await page.evaluate(t => { window.__clip = t; }, PW.packProfile(Object.assign({}, hers, { name: 'Rosa María' })));
  await page.locator('#pasteBox [data-a=pastePull]').click();
  await page.locator('#pasteAsk').waitFor();
  has(await page.locator('#pasteAsk').innerText(), 'las clases que hiciste aquí se borran. ¿Lo usamos?');
  await clean(page, 'Sobre mí in the icon, the paste asks first'); await targets(page, 'Sobre mí in the icon, the paste asks first');
  await page.getByRole('button', { name: 'No, dejar el de este ícono' }).click();
  await page.getByText('Listo: tu avance de este ícono sigue igual.').waitFor();
  const name = () => page.evaluate(() => JSON.parse(localStorage.getItem('roe-guest-v1')).name);
  assert.strictEqual(await name(), hers.name, 'nothing replaced without a yes');
  // A class the icon's own profile left half-way goes with it (tester round 4, m4: «Continuar mi clase» resumed it in the
  // pasted profile, and added it to her record).
  await page.evaluate(() => localStorage.setItem('ye-lesson', JSON.stringify({ id: 'formula1-1', at: 2 })));
  await page.locator('#pasteBox [data-a=pastePull]').click();
  await page.getByRole('button', { name: 'Sí, usar el avance copiado' }).click();
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('roe-guest-v1')) || {}).name === 'Rosa María');
  await page.locator('#classCard').waitFor();
  has(await page.locator('#view').innerText(), 'Rosa María');
  assert.strictEqual(await page.evaluate(() => localStorage.getItem('ye-lesson')), null, 'the class left half-way here went with the profile it was');
  hasNot(await page.locator('#view').innerText(), 'Tienes una clase a medias');
  await page.context().close();
}

/* The app opened from its icon on an iPhone sends the user agent of a home-screen app: no "Safari/", the shape of an
   app's own browser (tester round 3, M5). It is not one: «Sobre mí» offers the daily reminder (the icon is the only
   place it works on an iPhone, iOS 16.4 and later, where PushManager and Notification exist), the sound effects play
   after a tap, and «Timbrar» carries the haptic's switch and its thunk. Google's sign-in stays out of the icon on an
   iPhone (not verified there). */
const ICON_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
async function iconChecks(T) {
  const page = await open(T.browser, { userAgent: ICON_UA });
  const ctx = page.context();
  await ctx.addInitScript(standaloneApp);
  await ctx.addInitScript(fakePush);
  await ctx.route('**/api/push/key', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"on": true, "key": "BAEC_-8"}' }));
  await ctx.route('**/api/push/*subscribe', r => r.fulfill({ status: 204 }));
  await page.route('**/auth/providers', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"providers": ["google"]}' }));
  await page.goto(BASE + '/');
  await page.locator('#pasteBox').waitFor(); await page.waitForTimeout(300);
  assert.deepStrictEqual(await page.evaluate(() => [window.YEApp.IN_APP, window.YEApp.IOS]), [false, true], 'the icon is an iPhone, not an app\'s own browser');
  assert.strictEqual(await page.locator('[data-a=login]').count(), 0, 'no «Continuar con Google» in the icon on an iPhone');
  await seed(page, profile(['formula1-1', 'formula1-2'], null, TWO_DAYS));
  await page.locator('[data-a=tab][data-v=yo]').click();
  await page.locator('#pushBox').waitFor();
  const box = await page.locator('#pushBox').innerText();
  for (const x of ['Un aviso en tu teléfono', 'Avisarme cada día']) has(box, x);
  hasNot(box, 'funciona solo con Ya Entendí instalada', 'the icon is the installed app');
  assert.strictEqual(await page.locator('[data-a=toGoogle]').count() + await page.locator('#carryBox').count(), 0, 'no Google and nothing to carry in the icon');
  await clean(page, 'Sobre mí in the icon, with the reminder'); await targets(page, 'Sobre mí in the icon, with the reminder');
  // The sound effects: a choice gives its tap, then the files are in and a cue plays (inside WhatsApp: 'in-app').
  await page.locator('[data-a=setBig][data-v="1"]').click();
  const tap = await page.evaluate(() => window.YESfx.played.filter(x => x.name === 'tap').map(x => x.why));
  assert.ok(tap.length && !tap.includes('in-app'), 'a choice asks for its tap, and the icon may play it: ' + tap);
  await page.waitForFunction(() => !!window.YESfx.state.ctx && Object.keys(window.YESfx.state.buf).length === 8, null, { timeout: 10000 });
  // Firefox without a screen keeps Web Audio suspended (its own autoplay rule, on any page): there a cue waits.
  const ready = await page.evaluate(() => window.YESfx.whyNot('stamp'));
  assert.ok(ready === '' || (ENGINE === 'firefox' && ready === 'no-gesture'), 'the cues are ready in the icon: ' + ready);
  // «Timbrar»: the hidden switch of the iPhone's haptic, then the thunk under the tap.
  await page.evaluate(() => YEApp.go('class', { ci: YEApp.user.classes.length - 1, fresh: true, csteps: ['done'], cs: 0, tstep: '', ritual: 'new', struckAt: 0 }));
  await page.locator('#strike > label.hx > input[switch]').waitFor({ state: 'attached' });
  await page.locator('#strike').click(); await page.locator('#cnext').waitFor();
  const stamp = await page.evaluate(() => window.YESfx.played.filter(x => x.name === 'stamp').map(x => x.why));
  assert.deepStrictEqual(stamp, [ready], 'the thunk of «Timbrar» plays in the icon');
  await clean(page, 'the ritual in the icon');
  await ctx.close();
}

async function reminderChecks(T) {
  // Until our API answers that the reminder is set up (the local server: {"on": false}), «Sobre mí» is as before.
  let page = await open(T.browser);
  await seed(page, profile(['formula1-1']));
  await page.locator('[data-a=tab][data-v=yo]').click();
  await page.locator('#reminder').waitFor(); await page.waitForTimeout(300);
  assert.strictEqual(await page.locator('#pushBox').count(), 0, 'no reminder option while the API is not set up');
  await page.context().close();

  page = await open(T.browser);
  const posted = [];
  await page.context().route('**/api/push/key', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"on": true, "key": "BAEC_-8"}' }));
  await page.context().route('**/api/push/*subscribe', r => { posted.push([r.request().url().split('/').pop(), r.request().postDataJSON()]); r.fulfill({ status: 204 }); });
  if (IOS) await page.context().addInitScript(() => { delete window.PushManager; });   // Safari on an iPhone, not installed
  else await page.context().addInitScript(fakePush);
  await seed(page, profile(['formula1-1']));
  await page.locator('[data-a=tab][data-v=yo]').click();
  await page.locator('#pushBox').waitFor();
  if (IOS) {
    has(await page.locator('#pushBox').innerText(), 'funciona solo con Ya Entendí instalada');
    await clean(page, 'reminder, iPhone not installed');
    await page.context().close();
    return;
  }
  has(await page.locator('#pushBox').innerText(), 'a la hora que elijas');
  await clean(page, 'reminder, off'); await targets(page, 'reminder, off');
  await page.fill('#pushAt', '08:40');
  await page.getByRole('button', { name: 'Avisarme cada día' }).click();
  await page.getByText('Te aviso cada día a las 08:30').waitFor();
  const sub = posted.find(p => p[0] === 'subscribe');
  assert.ok(sub, 'the subscription reached our API');
  assert.strictEqual(sub[1].endpoint, 'https://fcm.googleapis.com/fcm/send/walk-test-123');
  assert.strictEqual(sub[1].at, '08:30', 'rounded to the quarter hour');
  assert.ok(typeof sub[1].offset === 'number' && typeof sub[1].tz === 'string');
  await clean(page, 'reminder, on');
  await page.getByRole('button', { name: 'Dejar de avisarme' }).click();
  await page.getByText('Listo, ya no te aviso.').waitFor();
  assert.ok(posted.some(p => p[0] === 'unsubscribe' && p[1].endpoint === sub[1].endpoint), 'turned off on the server too');
  assert.strictEqual(await page.evaluate(() => localStorage.getItem('ye-push')), null);
  await page.context().close();
}

async function offlineScreenChecks(T) {
  // The content cannot be read and the phone says it is offline: the offline screen, not a generic error.
  const page = await open(T.browser);
  const before = errors.length;
  await page.context().addInitScript(() => { Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false }); });
  await page.context().route('**/content/catalogue.json', r => r.abort('internetdisconnected'));
  await page.goto(BASE + '/');
  await page.locator('#offlineView').waitFor();
  const t = await clean(page, 'offline, nothing saved yet');
  has(t, 'Estás sin conexión'); has(t, 'Cuando entres una vez con internet');
  assert.strictEqual(await page.locator('#offlineBar').count(), 1, 'the line that says there is no connection');
  errors.splice(before);   // the request cut on purpose is reported by the browser as a failed load
  await page.context().close();
}

// ---------- Chromium: the service worker ----------
const swVersion = page => page.evaluate(() => new Promise(ok => {
  const ch = new MessageChannel();
  ch.port1.onmessage = e => ok(e.data.version);
  navigator.serviceWorker.controller.postMessage({ type: 'version' }, [ch.port2]);
}));
const controlled = page => page.waitForFunction(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller), null, { timeout: 15000 });
// Waits until fn(arg), run in the page (it may return a promise), is true.
async function until(page, fn, arg, what) {
  for (let i = 0; i < 150; i++) { if (await page.evaluate(fn, arg)) return; await page.waitForTimeout(100); }
  throw new Error('timed out: ' + what);
}
const inCache = (page, url, name) => until(page, ([u, n]) => caches.open(n).then(c => c.match(u)).then(r => !!r), [url, name], url + ' in ' + name);
const LESSONS = fs.readdirSync(path.join(__dirname, '..', '..', '..', 'content', 'lessons')).map(f => f.replace(/\.json$/, ''));
const wav = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4000, 7)]);

async function serviceWorkerChecks(T) {
  const page = await open(T.browser, { sw: true });
  const ctx = page.context();
  // Audio for every lesson (a stand-in: the local server has none): two sentences each, as WAV.
  const audioAsked = [];
  await ctx.route('**/audio/k8/manifest.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ version: 'k8', formats: ['wav'], idx: LESSONS }) }));
  await ctx.route('**/audio/k8/idx/*.json', r => { const id = r.request().url().split('/').pop().replace('.json', ''); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ [id.replace(/[^a-z0-9]/g, '') + 'a']: [[0], [0]], [id.replace(/[^a-z0-9]/g, '') + 'b']: [[0], [0]] }) }); });
  await ctx.route('**/audio/k8/f/*', r => { audioAsked.push(r.request().url()); r.fulfill({ status: 200, contentType: 'audio/wav', body: wav }); });
  await seed(page, profile(['formula1-1']));
  await controlled(page);
  const v1 = await swVersion(page);
  assert.ok(/^[0-9a-f]{12}(-[0-9]+)?$/.test(v1), 'the worker is stamped with the shell\'s hash: ' + v1);

  // What Lighthouse checks for an installable app, with Chrome's own rules.
  const cdp = await ctx.newCDPSession(page);
  const inst = await cdp.send('Page.getInstallabilityErrors');
  assert.deepStrictEqual(inst.installabilityErrors, [], 'Chrome finds the page installable');
  const man = await cdp.send('Page.getAppManifest');
  assert.deepStrictEqual(man.errors, [], 'the manifest has no errors');
  const m = JSON.parse(man.data);
  for (const ic of m.icons) assert.strictEqual((await page.request.get(BASE + ic.src)).status(), 200, ic.src);
  const head = await page.evaluate(() => ({ viewport: !!document.querySelector('meta[name=viewport][content*="width=device-width"]'),
    theme: (document.querySelector('meta[name=theme-color]') || {}).content, apple: (document.querySelector('link[rel=apple-touch-icon]') || {}).href,
    lang: document.documentElement.lang, title: document.title }));
  assert.ok(head.viewport && head.theme === m.theme_color && head.lang === 'es' && head.title, JSON.stringify(head));
  assert.strictEqual((await page.request.get(head.apple)).status(), 200, 'the iPhone icon');

  // The next lessons and their sound are kept: formula1-2 is the next class (formula1 has one topic here).
  await inCache(page, '/content/lessons/formula1-2.json', 'ye-lessons-1');
  await inCache(page, '/content/lessons/formula1-1.json', 'ye-lessons-1');   // a class done stays for "Mis frases"
  await inCache(page, '/audio/k8/f/formula12a-n.wav', 'ye-audio-1');
  await inCache(page, '/audio/k8/f/formula12b-s.wav', 'ye-audio-1');
  // A range request (how an <audio> element asks) answered from the cached file.
  const part = await page.evaluate(() => fetch('/audio/k8/f/formula12a-n.wav', { headers: { range: 'bytes=4-13' } }).then(async r => [r.status, (await r.arrayBuffer()).byteLength, r.headers.get('content-range')]));
  assert.deepStrictEqual(part, [206, 10, `bytes 4-13/${wav.length}`]);
  // /api is never answered by the worker.
  assert.ok(!(await page.evaluate(() => caches.keys().then(ks => Promise.all(ks.map(k => caches.open(k).then(c => c.keys())))).then(all => all.flat().some(r => /\/(api|auth)\//.test(r.url))))), 'nothing of /api or /auth is cached');

  // Offline: the page opens, says so, and the next class plays.
  const before = errors.length;
  await ctx.setOffline(true);
  await page.reload();
  await page.locator('#classCard').waitFor();
  await page.locator('#offlineBar').waitFor();
  has(await page.locator('#offlineBar').innerText(), 'Estás sin conexión');
  // Nothing covers it, on any screen width (the tabs sit in the top bar from 768 px).
  assert.ok(await page.evaluate(() => { const b = document.querySelector('#offlineBar [data-a=offlineWhat]'), r = b.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b; }), 'the offline line is not covered');
  await clean(page, 'home, offline');
  await page.getByRole('button', { name: 'Qué puedo hacer' }).click();
  await page.locator('#offlineView').waitFor();
  await page.waitForFunction(() => /lista sin internet/.test(document.querySelector('#view').innerText), null, { timeout: 5000 });
  const what = await clean(page, 'what works offline');
  has(what, 'Sin internet puedes'); has(what, 'Necesita conexión');
  await page.getByRole('button', { name: 'Volver' }).click();
  await page.locator('#classCard [data-a=start]').first().click();
  await page.waitForSelector('#screen, [data-a=gateAns]');
  assert.ok(await page.locator('#screen').count(), 'the next class starts without a connection');
  // A class that is not on the phone says so plainly.
  await page.evaluate(() => localStorage.removeItem('ye-lesson'));
  await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
  await page.evaluate(() => window.YEApp.A.start({ dataset: { v: 'formula1-9' } }));
  await page.locator('.notice', { hasText: 'necesita conexión' }).waitFor();
  await ctx.setOffline(false);
  errors.splice(before, errors.length - before, ...errors.slice(before).filter(e => !/ERR_INTERNET_DISCONNECTED|Failed to fetch|net::ERR_FAILED/.test(e)));

  // A new version waits while a class is open, then takes over at a quiet moment (here: the page goes to the
  // background on the home screen) and the page reloads with it.
  await page.evaluate(() => localStorage.removeItem('ye-lesson'));
  await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
  await controlled(page);
  await page.locator('#classCard [data-a=start]').first().click();
  await page.waitForSelector('#screen');
  await page.request.get(BASE + '/__test/sw-bump');
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
  await until(page, () => navigator.serviceWorker.getRegistration().then(r => !!r.waiting), null, 'the new version installed');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(800);
  assert.strictEqual(await swVersion(page), v1, 'never in the middle of a class');
  assert.ok(await page.locator('#screen').count(), 'the class is still on the screen');
  await page.evaluate(() => { delete document.hidden; });
  await page.evaluate(() => window.YEApp.go('hoy'));
  const reloaded = page.waitForEvent('load', { timeout: 15000 });
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await reloaded;
  await controlled(page);
  const v2 = await swVersion(page);
  assert.ok(v2 !== v1 && v2.split('-')[0] === v1.split('-')[0], `the new version took over: ${v1} → ${v2}`);
  assert.ok(!(await page.evaluate(v => caches.keys().then(k => k.includes('ye-shell-' + v)), v1)), 'the old shell was removed');

  // A takeover that comes after the learner touched the page (tester round 4, p8: it came 301 s after the page asked,
  // in the middle of her review, and the page jumped to its top): no reload then; it waits for the next quiet moment,
  // the page in the background. Here the touch comes as the page asks the new version to take over.
  await page.locator('#todayPage').waitFor();   // home, with the class left half-way before
  await page.evaluate(() => {
    const post = ServiceWorker.prototype.postMessage;
    ServiceWorker.prototype.postMessage = function (m, t) { if (m && m.type === 'skipWaiting') document.dispatchEvent(new Event('pointerdown')); return post.call(this, m, t); };
    window.__same = 1;
  });
  await page.request.get(BASE + '/__test/sw-bump');
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
  // (the new worker caches the whole shell as it installs: given up to 45 s)
  for (let k = 0; k < 3; k++) {
    try { await until(page, v => new Promise(ok => { const ch = new MessageChannel(); ch.port1.onmessage = e => ok(e.data.version !== v); navigator.serviceWorker.controller.postMessage({ type: 'version' }, [ch.port2]); setTimeout(() => ok(false), 1000); }), v2, 'the newer version has the page'); break; }
    catch (e) { if (k === 2) throw e; }
  }
  await page.waitForTimeout(800);
  assert.strictEqual(await page.evaluate(() => window.__same), 1, 'touched since it asked: no reload in front of the learner');
  const again = page.waitForEvent('load', { timeout: 15000 });
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await again;
  assert.strictEqual(await page.evaluate(() => window.__same), undefined, 'the page in the background: it reloads then');
  await ctx.close();
}

module.exports = {
  k: 28,
  title: 'the installable app: the install card on the second day, from WhatsApp the progress carried into the icon, the icon is never an app\'s browser, the daily reminder, offline, and (Chromium) the service worker',
  async run(T) {
    await installCardChecks(T);
    await inAppChecks(T);
    await iconChecks(T);
    await reminderChecks(T);
    await offlineScreenChecks(T);
    if (ENGINE === 'chromium') await serviceWorkerChecks(T);
  }
};
