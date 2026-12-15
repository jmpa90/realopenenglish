/* The live check's shared helpers (tests/live_check.js runs the sections of tests/live/sections/): the browser
   context of a phone, the first run, playing a class, the screen checks and the console-error collector. */
'use strict';
const assert = require('assert');
const playwright = require('playwright');
// ENGINE: chromium (default), webkit or firefox. DEVICE: phone (default, 375×812), iphone, pixel, ipad or desktop
// (1440×900). A section that opens its own size (320 px with 200% text, 1366 px for the keyboard) keeps it.
const ENGINE = process.env.ENGINE || 'chromium';
const DEVICE = process.env.DEVICE || 'phone';
const DEVICES = {
  phone: { viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  iphone: playwright.devices['iPhone 13'],
  pixel: playwright.devices['Pixel 7'],
  ipad: playwright.devices['iPad (gen 7)'],
  desktop: { viewport: { width: 1440, height: 900 } }
};
assert.ok(playwright[ENGINE] && typeof playwright[ENGINE].launch === 'function', 'ENGINE is chromium, webkit or firefox: ' + ENGINE);
assert.ok(DEVICES[DEVICE], 'DEVICE is one of ' + Object.keys(DEVICES).join(', ') + ': ' + DEVICE);
const engine = playwright[ENGINE];
// The context of the device: its size, pixel ratio, touch and user agent, in the engine asked for (Firefox has no
// phone emulation, so there the size and touch are kept and the rest dropped).
function contextOptions(o) {
  const d = Object.assign({}, DEVICES[DEVICE]);
  delete d.defaultBrowserType;
  if (o.width) d.viewport = { width: o.width, height: o.height };
  if (o.userAgent) d.userAgent = o.userAgent;
  if (o.reducedMotion) d.reducedMotion = o.reducedMotion;
  if (ENGINE === 'firefox') delete d.isMobile;
  // The service worker (sw.js) only where a section asks for it (o.sw): elsewhere the walk sees the network as before,
  // and its routes (test audio, the lesson generator off) reach every request in every engine.
  return Object.assign(d, { locale: 'es-CL', serviceWorkers: o.sw ? 'allow' : 'block' });
}
const BASE = (process.argv[2] || 'http://localhost:8765').replace(/\/$/, '');
const SHOTS = process.env.SHOTS || '';
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean).map(Number);
/* The page's day and hour are the walk's, never the runner's: CI's runners are on UTC, and from 12:00 UTC home's «Buenos
   días» became the longer «Buenas tardes», which put the class's title under its bar at 213×379 (section 65 failed in the
   afternoon only). Every page believes it is WALK_DAY (YE_NOW, js/app/state.js) at WALK_HOUR (YE_HOUR, the greeting of
   js/app/home.js), the same before and after midnight and in any time zone: by default 8 December 2026 in the evening,
   whose «Buenas noches» is the widest greeting. A section that needs another day sets YE_NOW after this. */
const WALK_DAY = process.env.WALK_DAY || '2026-12-08';
const WALK_HOUR = process.env.WALK_HOUR ? +process.env.WALK_HOUR : 22;
assert.ok(/^\d{4}-\d\d-\d\d$/.test(WALK_DAY) && WALK_HOUR >= 0 && WALK_HOUR <= 23, 'WALK_DAY is YYYY-MM-DD and WALK_HOUR 0 to 23');
const walkClock = ctx => ctx.addInitScript(([d, h]) => { window.YE_NOW = d; window.YE_HOUR = h; }, [WALK_DAY, WALK_HOUR]);
const stubs = () => {
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
    getVoices: () => [{ lang: 'en-US', name: 'en' }, { lang: 'es-MX', name: 'es' }], cancel() {},
    speak(u) { setTimeout(() => u.onend && u.onend(), 5); } } });
};
const errors = [];
/* Accessibility: axe-core (test-only, pinned in tests/package.json, MPL-2.0; never served) runs on every screen the
   walk checks, once per different screen (same elements and classes at the same width, whatever the words). A
   violation axe calls serious or critical fails the walk at its end, listed with the screen it was found on.
   AXE=0 turns it off. */
let AXE = '';
if (process.env.AXE !== '0') {
  try { AXE = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); }
  catch (e) { throw new Error('axe-core is not installed: run "npm ci" in tests/ (or AXE=0 to walk without the accessibility rules)'); }
}
const a11yFound = [], a11ySeen = new Set(), a11yKeys = new Set();
async function a11y(page, where) {
  if (!AXE) return;
  const sig = await page.evaluate(() => {
    const parts = [innerWidth, document.documentElement.className, document.body.className];
    for (const e of document.body.querySelectorAll('*')) if (e.tagName !== 'SCRIPT' && e.tagName !== 'STYLE') parts.push(e.tagName + '.' + (e.getAttribute('class') || '') + (e.hidden ? '!' : ''));
    return parts.join('|');
  });
  if (a11ySeen.has(sig)) return;
  a11ySeen.add(sig);
  if (!(await page.evaluate(() => !!window.axe))) await page.evaluate(AXE);
  // Movement that is still running (a card fading in) would be read as a colour between two colours.
  await page.evaluate(() => Promise.all(document.getAnimations().filter(a => !(a.effect && a.effect.getComputedTiming().iterations === Infinity) && a.playState === 'running').map(a => a.finished.catch(() => {}))).then(() => 0)).catch(() => {});
  /* axe cannot measure text whose background is painted by the element's own ::before or ::after when that
     pseudo-element is small beside the element (the dark tile behind "hoy"): it compares with the page behind and
     reports a failure. For those nodes only, the contrast is measured here against the pseudo-element's colour
     and the node is dropped when it reaches 4.5:1. */
  const found = await page.evaluate(() => {
    const rgb = c => (c.match(/[\d.]+/g) || []).map(Number);
    const lum = c => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const onOwnTile = sel => {
      const e = document.querySelector(sel);
      if (!e) return false;
      return ['::before', '::after'].some(ps => {
        const st = getComputedStyle(e, ps), c = rgb(st.backgroundColor);
        return st.content !== 'none' && st.position === 'absolute' && c.length >= 3 && (c.length < 4 || c[3] === 1) && ratio(getComputedStyle(e).color, st.backgroundColor) >= 4.5;
      });
    };
    return window.axe.run(document, { resultTypes: ['violations'] }).then(r => r.violations
      .filter(v => v.impact === 'serious' || v.impact === 'critical')
      .map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.filter(n => !(v.id === 'color-contrast' && n.target.length === 1 && onOwnTile(n.target[0])))
        .map(n => ({ target: n.target.join(' '), html: n.html.slice(0, 160), why: (n.any.concat(n.all, n.none)[0] || {}).message || '' })) })));
  });
  for (const v of found) for (const n of v.nodes) {
    const key = v.id + ' ' + n.target.replace(/\[[^\]]*\]/g, '[]').replace(/:nth-child\(\d+\)/g, '');   // one line per kind of element
    if (a11yKeys.has(key)) continue;
    a11yKeys.add(key);
    a11yFound.push(`${v.impact} ${v.id} (${v.help}) on «${where}»: ${n.target} ${n.html} :: ${n.why}`);
  }
}
let shots = 0;
const snap = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${String(++shots).padStart(2, '0')}-${name}.png`, fullPage: !!process.env.FULL }); };
const view = page => page.locator('#view').innerText();
const btn = (page, name, exact) => page.getByRole('button', { name, exact: !!exact }).first().click();
/* A screen fails on a slash form, an unfilled slot, a score, "adelantar", or the «pronto» tag of a topic not written
   yet (js/app/setup.js) and its notice; "pronto" as Spanish in a lesson ("nos vemos pronto") is content. */
async function clean(page, where) {
  const t = await view(page);
  const bad = t.match(/[a-zñáéíóú]+\/[ao]s?(?![a-zñáéíóú])|\[[a-zñáéíóú]+|marcados «pronto»|[Aa]delantar|undefined|\{[a-z]+\}|\d+ de \d+ (frases|sin)|[Ee]ntendiste \d|te entendió \d/g);
  assert.ok(!bad || bad.every(x => x === 'y/o'), `${where}: ${bad} in «${t.slice(0, 300)}»`);
  assert.strictEqual(await page.locator('.tag', { hasText: /^\s*pronto\s*$/i }).count(), 0, `${where}: a topic tagged «pronto»`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(wide <= 0, `${where}: the screen is ${wide}px wider than the phone`);
  await a11y(page, where);
  return t;
}
/* o: {width, height, font: root font size in percent, as a phone set to large text gives; phonePx: the size of an
   iPhone's body text, as its own Text Size setting makes it (17 at iOS's default): the page's probe of it (#textProbe,
   js/app/render.js) is forced to it, since these engines do not know font: -apple-system-body and leave the probe at
   1px; the page reads it only with an iPhone's user agent; tapGuard: the page's moment after a new screen, when a tap
   on it does nothing (js/app/render.js), left on: the walk taps as fast as a script can, so elsewhere it is off} */
async function open(browser, o) {
  o = o || {};
  const ctx = await browser.newContext(contextOptions(o));
  await walkClock(ctx);   // first, so that a section's own YE_NOW comes after it
  // Never reaches the lesson generator (it costs money): the request is aborted first, and the route registered
  // after it (which Playwright tries first) answers every interest report "off".
  await ctx.route('**/api/interest**', r => r.abort());
  await ctx.route('**/api/interest**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"on": false}' }));
  await ctx.addInitScript(stubs);
  // A Content-Security-Policy violation is an error of the walk: tests/local_server.py sends the policy the site gets
  // (infra/site.yaml, docs/security-headers.md), so a page that needs something it does not allow fails here first.
  await ctx.addInitScript(() => addEventListener('securitypolicyviolation', e => console.error(`CSP violation: ${e.effectiveDirective} `
    + `blocked ${e.blockedURI || '(inline)'} at ${(e.sourceFile || location.href).replace(location.origin, '')}:${e.lineNumber}`), true));
  if (!o.tapGuard) await ctx.addInitScript(() => { window.YE_TAPGUARD = 0; });
  // A section's route may still be answering when the section closes its context: a lesson read just after home
  // (js/app/boot.js, readRest), through a route that reads another file first (section 28's generated topic). Its
  // handler then fails on the closed context and stops the whole walk (WebKit: "Request context disposed"). Closing
  // lets go of the handlers first, as Playwright advises; the lesson generator stays out of reach to the end.
  const close = ctx.close.bind(ctx);
  ctx.close = async (...a) => {
    await Promise.all([ctx, ...ctx.pages()].map(x => x.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {})));
    await ctx.route('**/api/interest**', r => r.abort()).catch(() => {});
    return close(...a);
  };
  if (o.sr) await ctx.addInitScript(() => { window.webkitSpeechRecognition = function () { this.start = () => setTimeout(() => { this.onerror && this.onerror({ error: 'service-not-allowed' }); this.onend && this.onend(); }, 10); this.abort = this.stop = () => {}; }; });   // a browser that has the recogniser's name and refuses to listen
  if (o.novoice) await ctx.addInitScript(() => { window.speechSynthesis.getVoices = () => []; });   // a phone that cannot read aloud
  if (o.font) await ctx.addInitScript(f => { const add = () => { const st = document.createElement('style'); st.textContent = `html, html.big0 { font-size: ${f}% !important; }`; document.head.appendChild(st); };
    if (document.head) add(); else document.addEventListener('DOMContentLoaded', add); }, o.font);
  if (o.phonePx) await ctx.addInitScript(px => { const add = () => { const st = document.createElement('style'); st.id = 'phonePx'; st.textContent = `#textProbe { font-size: ${px}px !important; }`; document.head.appendChild(st); };
    if (document.head) add(); else document.addEventListener('DOMContentLoaded', add); }, o.phonePx);
  const page = await ctx.newPage();
  // WebKit writes a console error when the page leaves while a file is still being fetched ("Fetch API cannot
  // load <address> due to access control checks", on the site's own address, where no access control applies), and
  // Playwright reports it as a page error although the page caught it (getLesson: "try again later"). Only that
  // sentence about this site's own files is let through.
  const HOST = new URL(BASE).host;
  const left = e => ENGINE === 'webkit' && new RegExp('^Fetch API cannot load https?: ?//?' + HOST.replace(/[.]/g, '\\.') + '/\\S* due to access control checks\\.$').test(String(e.stack || e).split('\n')[0]);
  page.on('pageerror', e => { if (!left(e)) errors.push('page error: ' + e); });
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  return page;
}
/* The first run as far as the first class, then, unless o.stay, back to the home screen with the answers the
   first class would collect on its way (starting point, "cansado o cansada", the animal) already given, so the
   sections below can take the classes one by one from there.
   o: {name, door, g, animal, pick: [topic ids] | about: text, expectTopics: text the topics screen must show} */
const DOOR_ID = { 'Parto de cero': 'cero', 'Me defiendo': 'me-defiendo' };
const G_ID = { 'Como a ella': 'she', 'Como a él': 'he', 'Prefiero no decir': 'x' };
async function firstRun(page, o) {
  await page.goto(BASE + '/');
  await page.getByRole('button', { name: 'Empezar ahora' }).first().waitFor();
  await btn(page, 'Empezar ahora');
  await page.fill('#obName', o.name); await btn(page, 'Continuar');
  if (o.about) { await page.fill('#obAbout', o.about); await btn(page, 'Continuar'); }
  else await btn(page, 'Prefiero elegir de una lista');
  if (o.expectTopics) assert.ok((await view(page)).includes(o.expectTopics), 'topics screen: ' + (await view(page)).slice(0, 200));
  await snap(page, 'topics-' + o.name);
  for (const id of o.pick || []) await page.locator(`[data-a=obToggle][data-v="${id}"]`).click();
  await clean(page, 'topics');
  await btn(page, 'Empezar mi primera clase');
  await page.waitForSelector('#screen, [data-a=gateAns], [data-a=gateRow], #classCard');
  if (o.stay) return;
  await page.evaluate(([door, g, animal]) => {
    const p = JSON.parse(localStorage.getItem('roe-guest-v1'));
    p.door = door; p.gates = {}; p.avatar = { b: animal, w: {} };
    Object.assign(p.set, { pace: door === 'cero' ? 3 : 5, try: door !== 'cero', g, snd: 1 });
    localStorage.setItem('roe-guest-v1', JSON.stringify(p)); localStorage.removeItem('ye-lesson');
  }, [DOOR_ID[o.door || 'Parto de cero'], G_ID[o.g || 'Como a ella'], o.animal || '']);
  await page.goto(BASE + '/');
  await page.locator('#classCard').waitFor();
  assert.strictEqual(await page.locator('.hello .av').count(), o.animal ? 1 : 0, 'the animal is on the home screen only when one was chosen');
}
// The smallest thing a finger can tap on this screen is at least 44 px high (links inside a paragraph apart).
async function targets(page, where) {
  const small = await page.evaluate(() => [...document.querySelectorAll('#view button, #view a.btn, #view a.chip, #view summary, #nav button')]
    .filter(e => e.offsetParent && !e.disabled && e.getAttribute('aria-hidden') !== 'true').map(e => [Math.round(e.getBoundingClientRect().height), (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30)]).filter(x => x[0] < 44));
  assert.deepStrictEqual(small, [], where + ': tap targets under 44 px');
}
// Every picture is drawn (all its layers loaded) and carries one label; nothing about items not lived is on the screen.
async function pictures(page, where) {
  await page.waitForFunction(() => [...document.querySelectorAll('.av img')].every(i => i.complete), null, { timeout: 10000 });
  const bad = await page.evaluate(() => [...document.querySelectorAll('.av')].filter(a => !a.getAttribute('aria-label') || a.getAttribute('role') !== 'img'
    || [...a.querySelectorAll('img')].some(i => !i.complete || !i.naturalWidth || i.getAttribute('alt') !== '')).length);
  assert.strictEqual(bad, 0, where + ': a picture without its label or with a layer that did not load');
  const t = await view(page);
  for (const w of ['desbloque', 'bloquead', 'premio', 'gana ', 'ganar', 'ganaste', 'faltan', 'te falta', 'racha', 'puntos', 'colección', ' de 11', 'próximo recuerdo'])
    hasNot(t.toLowerCase(), w, where + ': keepsakes are never prizes, counted or announced');
  for (const k of NOT_LIVED) hasNot(t, k, where + ': an item is never shown before it is lived');
}
// The forward button of a step is on the screen as it is drawn, without scrolling, and is its main button
// (a first learner got stuck looking for it under the fold). Checked on every say and listen step the walk plays.
async function forwardInView(page, sel, where) {
  const r = await page.evaluate(s => { const b = document.querySelector(s); if (!b) return null; const x = b.getBoundingClientRect();
    return { top: x.top, bottom: x.bottom, h: innerHeight, primary: b.classList.contains('btn-primary'), off: b.disabled, hit: document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2) === b || b.contains(document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2)) }; }, sel);
  assert.ok(r, where + ': no forward button ' + sel);
  assert.ok(r.top >= 0 && r.bottom <= r.h + 1 && r.hit, `${where}: the forward button is not on the screen (${Math.round(r.top)}–${Math.round(r.bottom)} of ${r.h})`);
  assert.ok(r.primary && !r.off, where + ': the forward button is the main button');
}
let NOT_LIVED = [];
/* Plays the class on screen to its last screen; returns what it showed.
   o.prefer: answers to tap where a question offers one of them (the stored value of the option); o.strike: see below. */
async function play(page, id, o) {
  const seen = [], es = [], slots = [], talk = [], intro = [], asked = [], heard = [], hear = [], prefer = (o && o.prefer) || [];
  for (let guard = 0; guard < 300; guard++) {
    await page.waitForSelector('#screen, #cdone');
    if (!(await page.locator('#screen').count())) break;
    const t = await page.locator('#screen').getAttribute('data-t');
    seen.push(t);
    const text = await clean(page, id + ' ' + t);
    if (t === 'hunt') await btn(page, 'Todavía no');
    else if (t === 'intro' || t === 'listenIntro') { intro.push(text); await btn(page, 'Empezar', true); }
    else if (t === 'words0') await btn(page, 'Continuar');
    else if (t === 'tip' || t === 'sound') {   // "Fíjate": a tip may ask for one tap first (o.onTip, o.onSound: what a section checks there)
      const hook = o && (t === 'tip' ? o.onTip : o.onSound);
      if (hook) await hook(page);
      if (await page.locator('#screen [data-a=tipPick]').count()) await page.locator('#screen [data-a=tipPick]').first().click();
      await btn(page, 'Continuar');
    }
    else if (t === 'slot') {
      slots.push(text);
      if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Luna');
      else {
        const values = await page.locator('#screen [data-a=slotPick]').evaluateAll(els => els.map(e => e.dataset.v));
        const want = prefer.find(v => values.includes(v));
        await page.locator('#screen [data-a=slotPick]').nth(want ? values.indexOf(want) : 0).click();
      }
      await btn(page, 'Continuar');
    } else if (t === 'gender') await btn(page, 'Ella', true);
    else if (t === 'confirm') { asked.push(text); await page.locator('#confirmYes').click(); }
    else if (t === 'learnerG') { asked.push(text); await page.locator(`[data-a=learnerG][data-v=${(o && o.g) || 'she'}]`).click(); }
    else if (t === 'recall') { await page.locator('[data-a=reveal]').click(); await btn(page, 'Me acordé'); }
    else if (t === 'try') { await page.locator('[data-a=reveal]').click(); await btn(page, 'Todavía no'); }
    else if (t === 'phrase') { es.push(text); await forwardInView(page, '#said', id + ' phrase'); await page.locator('#said').click(); }
    else if (t === 'ex') {
      if (await page.locator('#build').count()) {
        for (let k = 0; k < 40 && !(await page.getByText('✓ Eso es').count()); k++) {
          const pieces = page.locator('.piece:not(.used)'), n = await pieces.count();
          for (let j = 0, done = false; j < n && !done; j++) { const b = await page.locator('#build span').count(); await pieces.nth(j).click(); done = (await page.locator('#build span').count()) > b; }
        }
      } else for (let k = 0; k < 3 && !(await page.getByText('✓ Eso es').count()); k++) await page.locator('#screen .opt:not([disabled])').first().click();
      await page.getByText('✓ Eso es').waitFor(); await btn(page, 'Continuar');
    } else if (t === 'talk') { talk.push(text); await forwardInView(page, '#said', id + ' talk'); await page.locator('#said').click(); }
    else if (t === 'ext') await btn(page, 'Sí, dos frases más');
    else if (t === 'chat') {   // «Arma la conversación» (section 61): each question's first answer that is still there, then «Continuar»
      for (let k = 0; k < 60 && !(await page.locator('#chatAll').count()); k++) { if (await page.locator('#screen .chatopt:not([disabled])').count()) await page.locator('#screen .chatopt:not([disabled])').first().click(); await page.waitForTimeout(200); }
      await btn(page, 'Continuar');
    }
    else if (t === 'listen') { heard.push(text); await forwardInView(page, '[data-a=listenAns][data-v="1"]', id + ' listen'); await btn(page, 'La entendí', true); await btn(page, 'Continuar'); }
    else if (t === 'minute') { await forwardInView(page, '#next', id + ' minute'); await btn(page, 'Listo, las dije'); }
    else if (t === 'askBack') { asked.push(text); await forwardInView(page, '#said', id + ' askBack'); await page.locator('#said').click(); asked.push(await page.locator('#reply').innerText()); await btn(page, 'Continuar'); }
    else if (t === 'hear') {   // "Escucha a alguien": two voices, then one tap (o.onHear: what a section checks there)
      hear.push(text);
      if (o && o.onHear) await o.onHear(page);
      await page.locator('#screen [data-a=hearPick]').first().click(); hear.push(await clean(page, id + ' hear, after the tap')); await btn(page, 'Continuar');
    }
    else throw new Error('unknown screen ' + t);
  }
  /* The class's last tap brings today's page with the class's stamp (docs/ux-bitacora.md): its one way on is «Timbrar»,
     in the bar, on the screen as it is drawn; the learner's tap strikes the postmark, and the class ends on the line it
     left and the way on (#cnext). A class played again keeps the stamp of its first day, struck already. o.strike
     false: stops before the strike, for a section that looks at the stamp waiting for its date. */
  let ritual = '';
  if (await page.locator('#strike').count() && !(o && o.strike === false)) {
    ritual = await clean(page, id + ' ritual');
    await forwardInView(page, '#strike', id + ' ritual');
    await page.locator('#strike').click();
    await page.locator('#cnext').waitFor();
  }
  const end = await clean(page, id + ' end');
  return { seen, es: es.join(' | '), slots: slots.join(' | '), talk: talk.join(' | '), intro: intro.join(' | '), asked: asked.join(' | '), heard: heard.join(' | '), hear: hear.join(' | '), ritual, end };
}
// From the first of the last screens of a class to the steps of the spoken class, where its text can be read.
async function toTutor(page) {
  await page.locator('#cnext').click();
  await page.waitForSelector('#tutorYes, #handoff');
  if (await page.locator('#tutorYes').count()) await page.locator('#tutorYes').click();
  await page.locator('#gptOpen').waitFor();
}
/* Starts the class the home screen offers and plays it. o.gate: the answer to give when the topic asks its
   question first ({id, row} : row is the interest chosen when the answer leads to the generic topic). */
async function startClass(page, id, o) {
  o = o || {};
  await page.goto(BASE + '/');
  const card = await page.locator('#classCard').innerText();
  await clean(page, 'home before ' + id);
  if (!(await page.locator(`#classCard [data-a=start][data-v="${id}"]`).count())) await more(page);   // another of the learner's topics
  await page.locator(`#view [data-a=start][data-v="${id}"]`).first().click();
  await page.waitForSelector('#screen, [data-a=gateAns]');
  let gate = '';
  if (await page.locator('[data-a=gateAns]').count()) {
    assert.ok(o.gate, id + ' asks a question first and the test has no answer for it');
    gate = await clean(page, 'gate of ' + id);
    await snap(page, 'gate-' + id);
    await page.locator(`[data-a=gateAns][data-v="${o.gate.id}"]`).click();
    if (o.gate.row) { gate += ' | ' + await clean(page, 'gate route of ' + id); await snap(page, 'gate-route-' + id); await page.locator(`[data-a=gateRow][data-v="${o.gate.row}"]`).click(); }
  } else assert.ok(!o.gate, id + ' did not ask its question');
  const r = await play(page, o.plays || id, o);
  r.card = card; r.gate = gate;
  await snap(page, 'done-' + (o.plays || id));
  return r;
}
// Home shows one next step; the rest waits under «Más opciones» (tester round 2). Opens it when it is closed.
async function more(page) {
  await page.locator('#moreBtn').waitFor();
  if ((await page.locator('#moreBtn').getAttribute('aria-expanded')) !== 'true') await page.locator('#moreBtn').click();
  await page.locator('#moreOpts').waitFor();
}
// A learner who already has a profile on this phone.
async function seed(page, profile) {
  await page.goto(BASE + '/');
  await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, profile);
  await page.goto(BASE + '/');
  await page.locator('#classCard').waitFor();
}
const tab = async (page, v) => {   // the tabs are only on the main screens
  if (!(await page.locator(`#nav:not(.hidden) [data-a=tab][data-v=${v}]`).count())) { await page.goto(BASE + '/'); await page.locator('#classCard').waitFor(); }
  await page.locator(`[data-a=tab][data-v=${v}]`).click();
};
const ITEMS = ['Cartel de saludo', 'Disco de vinilo', 'Lentes de lectura', 'Ampolleta', 'Claqueta', 'Taza de café', 'Noche estrellada', 'Lentes de estrella', 'Audífonos', 'Libro', 'Biblioteca'];
const lived = (...names) => { NOT_LIVED = ITEMS.filter(n => !names.includes(n)); };
const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('roe-guest-v1')));
const has = (text, part, why) => assert.ok(text.includes(part), `${why || 'expected'} «${part}» in: ${text.slice(0, 700)}`);
const hasNot = (text, part, why) => assert.ok(!text.includes(part), `${why || 'not expected'} «${part}» in: ${text.slice(0, 700)}`);
const SET = { pace: 5, slow: 0.7, norm: 1, big: 0, es: 'show', mode: 'said', try: false, first: 'alone', g: 'he' };
// The spoken class is opened (the link is not followed) and the learner comes back with the tutor's summary.
async function note(page, text, expect) {
  await page.$eval('#gptOpen', el => { el.addEventListener('click', e => e.preventDefault()); el.click(); });
  await page.locator('#handoffWait').waitFor();
  has(await page.locator('#handoffWait').innerText(), '¿Cómo te fue con tu profe?', 'the two taps come first');
  await page.locator('#noteBox summary').click();
  await page.fill('#noteIn', text); await btn(page, 'Guardar el resumen');
  const done = await page.locator('#handoffDone').innerText();
  assert.ok(done.includes(expect) && !/\d de \d/.test(done), done);
  return done;
}
// onSite and check for the page a section is on now (the section may open a new one).
const pageChecks = current => ({
  onSite: async where => assert.ok((await current().url()).startsWith(BASE) && await current().locator('#view').count(), where + ': the back button stays on the site'),
  check: async where => { const page = current(); const t = await clean(page, where); await targets(page, where); await snap(page, where.replace(/[^a-z0-9]+/gi, '-')); return t; }
});

/* The landing on the screen and the app's own: since the landing is index.html's first paint (docs/landing-first-paint.md),
   its button is there before any script has run, so a check of what the app sets (the text size's class, the view)
   waits for the app to have adopted it, not for the button. */
async function landed(page) {
  await page.locator('#view .hero [data-a=guest]').waitFor();
  await page.waitForFunction(() => window.YEApp && YEApp.ui.view === 'landing' && !document.getElementById('bootMsg'), null, { timeout: 15000 });
}

module.exports = { a11y, a11yFound, a11ySeen, assert, BASE, btn, clean, DEVICE, DOOR_ID, ENGINE, engine, errors, firstRun, forwardInView, G_ID, has, hasNot, ITEMS, landed, lived, more, note, ONLY, open, pictures, play, seed, SET, SHOTS, snap, startClass, stored, stubs, tab, targets, toTutor, view, pageChecks, WALK_DAY, WALK_HOUR, walkClock };
