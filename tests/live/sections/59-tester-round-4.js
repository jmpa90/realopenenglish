/* Live check, section 59 (run by tests/live_check.js): tester round 4's logic and wording findings
   (docs/reviews/round-4.md). A (younger, eight topics) and B (older, «guerra» and books) as the neutral personas of
   docs/ux-two-learners.md, each seeded as the walk left them. The lesson generator is never reached: open() aborts
   /api/interest first, and the answers below are written here. */
'use strict';
const { assert, BASE, clean, has, hasNot, open, SET } = require('../helpers');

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
  const today = await page.evaluate(() => YEApp.today());
  await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, make(today));
  await page.goto(BASE + '/');
  await page.locator('#classCard [data-a=start]').waitFor();
  return today;
}
const card = page => page.locator('#classCard').innerText();

module.exports = {
  k: 59,
  title: 'tester round 4: home says a topic ends only when it does (week 3, «Lo mío» in his words and what becomes of his own classes)',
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
  }
};
