/* Live check, section 59 (run by tests/live_check.js): tester round 4's logic and wording findings
   (docs/reviews/round-4.md). A (younger, eight topics) and B (older, «guerra» and books) as the neutral personas of
   docs/ux-two-learners.md, each seeded as the walk left them. The lesson generator is never reached: open() aborts
   /api/interest first, and the answers below are written here. */
'use strict';
const fs = require('fs');
const path = require('path');
const { assert, BASE, clean, firstRun, has, hasNot, more, open, SET, stored, tab, targets } = require('../helpers');

const WHATSAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const ICON_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
// The app opened from its icon on the home screen (as section 28).
const standaloneApp = () => {
  Object.defineProperty(navigator, 'standalone', { configurable: true, get: () => true });
  const mm = window.matchMedia.bind(window);
  window.matchMedia = q => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} } : mm(q));
};
// The browser's push service, a stand-in, whose permission the learner refuses.
const refusedPush = () => {
  const reg = { pushManager: { getSubscription: () => Promise.resolve(null), subscribe: () => Promise.reject(new Error('no')) } };
  window.Notification = function () {};
  window.Notification.permission = 'default';
  window.Notification.requestPermission = () => { window.Notification.permission = 'denied'; return Promise.resolve('denied'); };
  window.PushManager = window.PushManager || function () {};
  const sw = navigator.serviceWorker || {};
  Object.defineProperty(sw, 'ready', { configurable: true, get: () => Promise.resolve(reg) });
  if (!navigator.serviceWorker) Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: Object.assign(sw, { register: () => Promise.reject(new Error('off')), addEventListener() {} }) });
};
const clipboard = given => { const c = { writeText: () => Promise.resolve(), readText: () => Promise.resolve(given || '') }; Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => c }); };
// The site's generated topics as served on 6 Dec 2026 (tests/fixtures), and a topic written for A, served from a
// hand-made topic's lessons under its name (as sections 25 and 28).
const LIVE_GEN = fs.readFileSync(path.join(__dirname, '..', '..', 'fixtures', 'live-generated-catalogue.json'), 'utf8');
const GEN = 'gen-test-marketing';
async function generated(ctx, body) {
  await ctx.route('**/content/generated/catalogue.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: body || JSON.stringify({ format: 2,
    topics: [{ id: GEN, kind: 'job', name_es: 'Marketing digital', emoji: '📣', sessions: 3, search_en: ['digital marketing'], keywords: ['zz marketing de prueba'],
      generated: true, path: `content/generated/${GEN}/`, lessons: [1, 2, 3], added: '2026-12-05' }] }) }));
  await ctx.route('**/content/generated/gen-*/*.json', async r => {
    const [, id, n] = /\/(gen-[a-z0-9-]+)-(\d+)\.json$/.exec(r.request().url());
    const text = (await (await ctx.request.get(`${BASE}/content/lessons/soccer-${n}.json`)).text()).split('"soccer-').join(`"${id}-`).replace('"topic": "soccer"', `"topic": "${id}"`);
    return r.fulfill({ status: 200, contentType: 'application/json', body: text });
  });
}
// A's list as she typed it in round 4: with the site's generated topics, nine topics, «Series» the ninth.
const A_LIST = 'marketing digital, música clásica, gatos, certificación de AWS, análisis de datos, SQL, Python, cocinar, oficina, viajar, series';
// The headings of the screen go down one level at a time, from its one h1 (as section 55).
async function headingOrder(page, where) {
  const hs = await page.evaluate(() => [...document.querySelectorAll('#view h1, #view h2, #view h3, #view h4')].filter(h => h.getClientRects().length)
    .map(h => h.tagName[1] + ' ' + h.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)));
  assert.ok(hs.length && hs[0][0] === '1' && hs.filter(h => h[0] === '1').length === 1, `${where}: one h1, first (${hs.join(' / ')})`);
  for (let i = 1; i < hs.length; i++) assert.ok(parseInt(hs[i], 10) <= parseInt(hs[i - 1], 10) + 1, `${where}: «${hs[i]}» skips a level after «${hs[i - 1]}»`);
  return hs;
}
const onScreen = (page, sel) => page.evaluate(s => { const e = document.querySelector(s), r = e && e.getBoundingClientRect(); return !!r && r.top >= 0 && r.bottom <= innerHeight + 1; }, sel);

// A date n days from day ('2026-12-06'), as the page writes it.
const dayAt = (day, n) => { const d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) + n)); return d.toISOString().slice(0, 10); };
// The classes of a path, one a day, the last one yesterday.
const classes = (today, ids) => ids.map((lesson, i) => ({ lesson, date: dayAt(today, i - ids.length), t: 'Clase', n: 3, values: {}, solo: 1 }));
// A: eight topics, classes in seven of them (pets among them, which has no class in week 3).
const A_TOPICS = ['data-science', 'music', 'office', 'pets', 'programming', 'cooking', 'travel', 'movies-series'];
const A_WEEKS_1_2 = ['data-science-1', 'programming-2', 'office-3', 'music-4', 'pets-5', 'data-science-6', 'programming-7', 'cooking-8', 'travel-9', 'pets-10', 'office-11', 'programming-12'];
const learnerA = (today, ids) => ({ v: 2, name: 'Ana', door: 'otra-vez', about: 'marketing digital, música clásica, gatos, análisis de datos, cocinar, oficina, viajar, series',
  topics: A_TOPICS, interests: [], own: [], ownV: 1, set: Object.assign({}, SET, { pace: 3, g: 'she' }), vals: {}, gates: { pets: 'yes' }, avatar: { b: '', w: {} },
  classes: classes(today, ids), ph: {}, log: [], days: ids.length });
// B: books and his interest row (history, from «guerra»), in his own words.
const learnerB = (today, ids, gen) => ({ v: 2, name: 'Raúl', door: '', about: 'guerra, conspiraciones, el ruso que escribe ciencia ficción', topics: ['reading'], interests: ['history'],
  own: [{ t: 'reading', w: 'Ciencia ficción', b: 0 }, { t: 'row:history', w: 'Guerra', b: 0 }], ownV: 1, set: Object.assign({}, SET, { pace: 3, g: 'he' }),
  vals: { reading: { title: 'Fundación', kind: 'science fiction' } }, avatar: { b: '', w: {} }, classes: classes(today, ids), ph: {}, log: [], days: ids.length, gen: gen || {} });
async function seeded(page, make) {
  await page.goto(BASE + '/');
  // the page has read the empty storage and drawn the landing: it does not read the profile below as its own
  await page.locator('#view [data-a=guest], #classCard').first().waitFor();
  const today = await page.evaluate(() => YEApp.today());
  await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, make(today));
  await page.goto(BASE + '/');
  await page.locator('#classCard [data-a=start]').waitFor();
  return today;
}
const card = page => page.locator('#classCard').innerText();

module.exports = {
  k: 59,
  title: 'tester round 4: a topic ends only when it does, «Lo mío» in his words; the next week names the card\'s topic; the talk by week and class; no «Sonidos» in WhatsApp; «Mi semana» one gesture; the install card after the frame; «Series» waits in «Sobre mí»; the icon\'s words',
  async run(T) {
    let page = T.page;

    // M1. The first morning of week 3 said «… llega hasta aquí por ahora» for every topic with a class, the card's own
    // topic too. Week 3 goes on in all of them (pets after a week without): home says nothing of an end.
    await seeded(page, today => learnerA(today, A_WEEKS_1_2));
    let t = await card(page);
    has(t, 'Semana 3'); has(t, 'Tu clase 1:');
    hasNot(t, 'llega hasta aquí', 'A, the first morning of week 3');
    hasNot(await clean(page, 'A, the first morning of week 3'), 'llega hasta aquí');
    assert.strictEqual(await page.locator('#classCard [data-a=start]').getAttribute('data-v'), 'programming-13', 'the card goes on with her last topic');
    await seeded(page, today => learnerB(today, ['reading-1', 'my-interest-2'].concat(Array.from({ length: 10 }, (x, i) => 'reading-' + (i + 3)))));
    t = await card(page);
    has(t, 'Semana 3'); hasNot(t, 'llega hasta aquí', 'B, the first morning of week 3'); hasNot(t, 'llegan hasta aquí');

    // p4. After his three general classes of history: «Lo mío llega hasta aquí por ahora. Seguimos con Libros y lectura.»
    // named nothing he knew. Now the line names them as their button did, and says what becomes of his own classes.
    const B3 = ['reading-1', 'my-interest-2', 'reading-3'];
    // a) The generator answered: his classes are being written.
    await page.context().route('**/api/interest**', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ on: true, state: 'running', key: 'row:history' }) }));
    const today = await seeded(page, d => learnerB(d, B3, { src: 'row:history', near: 'my-interest', w: 'Guerra', on: true, state: 'queued', key: 'row:history', tried: d, sent: d }));
    await page.waitForTimeout(500);
    t = await card(page);
    has(t, 'Las tres clases generales de ⭐ la historia llegan hasta aquí. Estamos preparando tus clases de «Guerra». Te avisamos aquí cuando estén. Seguimos con Libros y lectura.');
    hasNot(t, 'Lo mío'); hasNot(t, 'por ahora');
    assert.strictEqual(await page.locator('#genNote').count(), 0, 'the note below does not say it again');
    await clean(page, 'B after three classes, his own classes being written');
    // b) Its request did not get through (an answer that is not one): nothing is said to be prepared; it is asked
    // again on another day.
    await page.context().close(); page = T.page = await open(T.browser);
    await page.context().route('**/api/interest**', r => r.fulfill({ status: 200, contentType: 'application/json', body: 'not an answer' }));
    await seeded(page, d => learnerB(d, B3, { src: 'row:history', near: 'my-interest', w: 'Guerra', err: 1, tried: dayAt(d, -1) }));
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('roe-guest-v1')).gen.tried === YEApp.today());
    await page.goto(BASE + '/'); await page.locator('#classCard [data-a=start]').waitFor();
    t = await card(page);
    has(t, 'Las tres clases generales de ⭐ la historia llegan hasta aquí. Todavía no pudimos pedir tus clases de «Guerra». Lo intentamos de nuevo otro día, sin que hagas nada. Seguimos con Libros y lectura.');
    hasNot(t, 'preparando'); hasNot(t, 'Lo mío');
    assert.strictEqual(await page.locator('#genNote').count(), 0, 'the note below does not say it again');
    // The day after, the line is gone with the class; the note no longer says the general classes are where he sees it.
    await page.evaluate(([d]) => { const p = JSON.parse(localStorage.getItem('roe-guest-v1')); p.classes.push({ lesson: 'reading-4', date: d, t: 'Clase', n: 3, values: {}, solo: 1 }); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, [today]);
    await page.goto(BASE + '/'); await page.locator('#classCard [data-a=start]').waitFor();
    hasNot(await card(page), 'llegan hasta aquí');
    t = await page.locator('#genNote').innerText();
    has(t, 'Todavía no pudimos pedir tus clases de «Guerra».'); has(t, 'Mientras tanto, tus clases siguen con tus otros temas.'); hasNot(t, 'tres clases generales');
    // c) No generator (open() answers «off»): the general classes end, and nothing is promised.
    await page.context().close(); page = T.page = await open(T.browser);
    await seeded(page, d => learnerB(d, B3, { on: false }));
    t = await card(page);
    has(t, 'Las tres clases generales de ⭐ la historia llegan hasta aquí. Seguimos con Libros y lectura.');
    hasNot(t, 'Te avisamos'); hasNot(t, 'Lo intentamos');

    // p9. Her generated topic's next week not ready: home named «tu día a día» beside a card in «Programación». It
    // names the topic the card offers.
    await page.context().close(); page = T.page = await open(T.browser);
    await generated(page.context());
    await page.context().route('**/api/interest**', r => r.fulfill({ status: 200, contentType: 'application/json', body: 'not an answer' }));
    await seeded(page, d => Object.assign(learnerA(d, A_WEEKS_1_2), { topics: A_TOPICS.concat(GEN), gen: { on: true, state: 'ready', src: 'w:marketing digital', w: 'Marketing digital', near: 'office', topic: GEN, use: GEN } }));
    await page.locator('#unitNote').waitFor();
    t = await page.locator('#unitNote').innerText();
    has(t, 'Tu próxima semana de «Marketing digital» todavía no está lista. Mientras tanto, sigues con Programación y tecnología.'); hasNot(t, 'día a día');
    assert.strictEqual(await page.locator('#classCard [data-a=start]').getAttribute('data-v'), 'programming-13');

    // m5. Home's way into the talk said «Practicar tu clase 8 conversando» beside the pill «Semana 2 · clase 2».
    await page.context().close(); page = T.page = await open(T.browser);
    await seeded(page, d => { const a = learnerA(d, A_WEEKS_1_2.slice(0, 8)); delete a.classes[7].solo; a.vals.cooking = { wtime: 'for ten minutes', lunchq: 'delicious', feel: 'happy' }; return a; });
    await more(page);
    t = await page.locator('#tutorOffer h2').innerText();
    has(t, 'Practicar conversando: Semana 2 · clase 2'); hasNot(t, 'clase 8');

    // p1. Inside WhatsApp no cue plays: «Sobre mí» no longer offers «Sonidos» there, as it offers no reminder. In Safari
    // it stays.
    for (const [ua, want] of [[WHATSAPP, 0], [SAFARI, 2]]) {
      await page.context().close(); page = T.page = await open(T.browser, { userAgent: ua });
      await seeded(page, d => learnerB(d, ['reading-1']));
      await tab(page, 'yo'); await page.locator('#settings').waitFor();
      assert.strictEqual(await page.locator('#settings [data-a=setSfx]').count(), want, `«Sonidos» ${want ? 'in Safari' : 'not inside WhatsApp'}`);
      (want ? has : hasNot)(await page.locator('#settings').innerText(), 'Sonidos');
    }

    // p2. «Mi semana»: a stamp with an English word says it; one without (the week's, a special stamp) is no button
    // and does nothing; every row's title opens its day. One gesture, one result.
    await page.context().close(); page = T.page = await open(T.browser);
    await seeded(page, d => Object.assign(learnerB(d, ['reading-1', 'my-interest-2', 'reading-3', 'reading-4', 'reading-5', 'reading-6']), { ms: { said_it: { d: dayAt(d, -9), w: 'en la feria' } } }));
    await tab(page, 'avance'); await page.locator('#wkH').waitFor();
    const rows = await page.evaluate(() => [...document.querySelectorAll('#view .wrow:not(.future)')].map(r => ({ word: !!r.querySelector('.st-word'), act: (r.querySelector('.stb') || {}).dataset.a || '',
      week: !!r.querySelector('.st.week'), title: !!r.querySelector('h3 .tbtn[data-a=bday]') })));
    assert.ok(rows.length === 7 && rows.some(r => r.week) && rows.some(r => !r.word && !r.week) && rows.some(r => r.word), JSON.stringify(rows));
    for (const r of rows) { assert.strictEqual(r.act, r.word ? 'play' : '', 'a stamp says its word or is no button: ' + JSON.stringify(r)); assert.ok(r.title, 'its title opens its day'); }
    await page.locator('#view .wrow .st.week').first().click();
    await page.waitForTimeout(300);
    assert.ok(await page.locator('#wkH').count() && !(await page.locator('#view .back-row').count()), 'the week\'s stamp does nothing');
    await page.locator('#view .wrow h3 .tbtn').first().click();
    await page.locator('#view .back-row').waitFor();

    // p3. From the second day with a class, the install card sat between today's class and the frame of its stamp, over
    // three screens at B's size (Display Zoom with «Muy grande», inside WhatsApp's bars). It comes after the frame, short.
    await page.context().close(); page = T.page = await open(T.browser, { userAgent: WHATSAPP, width: 320, height: 568 });
    await seeded(page, d => { const b = learnerB(d, ['reading-1', 'my-interest-2']); Object.assign(b.set, { big: 2, bigPick: 1 }); return b; });
    await page.locator('#installCard').waitFor();
    const at = await page.evaluate(() => { const c = document.querySelector('#installCard'), tp = document.querySelector('#todayPage');
      return { after: !!(tp.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) && !tp.contains(c), frame: !!tp.querySelector('.frame'), h: c.getBoundingClientRect().height, screen: innerHeight,
        screens: document.documentElement.scrollHeight / innerHeight }; });
    assert.ok(at.after && at.frame, 'after today\'s page and the frame of its stamp: ' + JSON.stringify(at));
    assert.ok(at.h < at.screen * 0.85, `compact at B's size: ${Math.round(at.h)} px of a ${at.screen} px screen`);
    t = await page.locator('#installCard').innerText();
    has(t, 'Instálala en tu teléfono'); has(t, 'Ver cómo'); has(t, 'Ahora no'); hasNot(t, 'Copiar el enlace');
    console.log(`      home at B's size with the install card: ${at.screens.toFixed(1)} screens, the card ${Math.round(at.h)} px`);
    await clean(page, 'home at B\'s size with the install card'); await targets(page, 'home at B\'s size with the install card');

    // p5. The first run left «Series» for later and said «Lo sumas cuando quieras en «Sobre mí»»; «Mis temas» listed
    // only her eight. Now the profile keeps it, and «Sobre mí» names it, with «Sumarlo ahora».
    await page.context().close(); page = T.page = await open(T.browser);
    await generated(page.context(), LIVE_GEN);
    await firstRun(page, { name: 'Ana', about: A_LIST, stay: true, expectTopics: 'lo dejamos para más adelante' });
    let p = await stored(page);
    assert.deepStrictEqual(p.later, [{ t: 'movies-series', w: 'Series', b: 0 }], 'what was left for later is kept');
    assert.ok(!p.topics.includes('movies-series') && p.topics.length === 8);
    await page.evaluate(() => localStorage.removeItem('ye-lesson'));
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    await tab(page, 'yo'); await page.locator('#laterList').waitFor();
    t = await page.locator('#laterList').innerText();
    has(t, '«Series» → '); has(t, 'Series y películas: lo dejamos para más adelante.'); has(t, 'Sumarlo ahora');
    await clean(page, 'Sobre mí with a topic left for later'); await targets(page, 'Sobre mí with a topic left for later');
    await page.locator('#laterList [data-a=laterAdd]').click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('roe-guest-v1')).topics.includes('movies-series'));
    assert.strictEqual(await page.locator('#laterList').count(), 0, 'added: nothing waits');
    p = await stored(page);
    assert.deepStrictEqual([p.later, p.own.filter(o => o.t === 'movies-series').map(o => o.w)], [[], ['Series']], 'her words go with it');
    // A profile from before (its first run did not keep it): read again from what she wrote.
    await seeded(page, d => Object.assign(learnerA(d, ['data-science-1']), { about: A_LIST, ownV: 1, later: undefined,
      topics: ['data-science', 'office', 'music', 'gen-digital-marketing', 'pets', 'programming', 'cooking', 'travel'] }));
    await tab(page, 'yo'); await page.locator('#laterList').waitFor();
    has(await page.locator('#laterList').innerText(), '«Series» → ');

    // p6. The icon: its first screen's «¿Ya hiciste clases?» was an h3 before the page's h1; a failed paste left its
    // message in «Sobre mí» later; the account note said «este navegador», and a refused reminder sent her to «los
    // ajustes del navegador»: there is no browser there.
    await page.context().close(); page = T.page = await open(T.browser, { userAgent: ICON_UA, width: 375, height: 667 });
    const ictx = page.context();
    await ictx.addInitScript(standaloneApp); await ictx.addInitScript(refusedPush); await ictx.addInitScript(clipboard, 'esto no es un avance');
    await ictx.route('**/api/push/key', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"on": true, "key": "BAEC_-8"}' }));
    await page.goto(BASE + '/');
    await page.locator('#pasteBox').waitFor();
    const hs = await headingOrder(page, 'the icon\'s first screen');
    assert.ok(hs[1].startsWith('2 ¿Ya hiciste clases?'), hs.join(' / '));
    for (const sel of ['#pasteBox [data-a=pastePull]', '#view .hero [data-a=guest]']) assert.ok(await onScreen(page, sel), 'on the first screen of an SE: ' + sel);
    await clean(page, 'the icon\'s first screen');
    await page.locator('#pasteBox [data-a=pastePull]').click();
    await page.getByText('Eso no parece tu avance').waitFor();
    // She starts a first run instead, in the same page: class 1, then home and «Sobre mí».
    await page.locator('#view .hero [data-a=guest]').click();
    await page.fill('#obName', 'Ana'); await page.locator('#obNext').click();
    await page.fill('#obAbout', 'me gusta cocinar'); await page.locator('#obNext').click();
    await page.locator('#obNext', { hasText: 'Empezar mi primera clase' }).click();
    await page.locator('#screen').waitFor();
    await page.evaluate(() => YEApp.go('hoy'));
    await tab(page, 'yo'); await page.locator('#guestNote').waitFor();
    t = await page.locator('#view').innerText();
    hasNot(t, 'Eso no parece tu avance', 'the failed paste stays on the screen it was said on');
    has(await page.locator('#guestNote').innerText(), 'este ícono'); hasNot(t, 'navegador');
    await page.locator('#pushBox [data-a=pushSave]').click();
    await page.locator('#pushBox', { hasText: 'Configuración' }).waitFor();
    t = await page.locator('#pushBox').innerText();
    has(t, 'abre Configuración, toca Notificaciones y luego Ya Entendí, y activa «Permitir notificaciones»'); hasNot(t, 'navegador');
    await clean(page, 'Sobre mí in the icon, the reminder refused');
  }
};
