/* Live check, section 73 (run by tests/live_check.js against the local server): reading the lessons, a lesson that
   cannot be read, and a browser that keeps nothing (tester army, U-1, L-7 and L-10).
   Opening the page asks for each lesson file once (it was asked for up to three times, and every built class read
   every past lesson again), home does not wait for the past lessons, and once they are read the day's review, «Mis
   frases» and a built class («Tu repaso») have every one. A lesson the page cannot read says it is the connection and
   offers to try again, and the card never shows a stand-in title first. With site storage blocked, one line says
   progress is not kept and what to change; it stays out of a class. */
'use strict';
const { assert, BASE, clean, errors, has, hasNot, open, play, SET } = require('../helpers');

const DAY = '2026-12-08', NOW = '2026-12-09';
const B = () => ({ v: 2, name: 'Raúl', door: 'cero', about: 'guerra', topics: ['reading'], interests: [], ownV: 2,
  set: Object.assign({}, SET, { pace: 3, g: 'he', snd: 1 }), vals: { reading: { title: 'Fundación', kind: 'science fiction' } }, avatar: { b: '', w: {} },
  classes: [{ lesson: 'reading-1', date: DAY, t: 'Los libros y yo', n: 3, values: { title: 'Fundación', kind: 'science fiction' } }],
  ph: { 'reading-1.p1': [DAY, 1, NOW, 0], 'reading-1.p2': [DAY, 1, NOW, 0], 'reading-1.p3': [DAY, 1, NOW, 0] }, log: [{ d: DAY, w: 'lesson' }], days: 1 });

module.exports = {
  k: 73,
  title: 'Each lesson read once and home not waiting for the past ones; a lesson that cannot be read says so and tries again; blocked storage is said',
  async run(T) {
    // ---- U-1: week 4 of the owner's sample, at its third class («Tu repaso») ----
    let page = T.page;
    const W4 = BASE + '/?semana=4&tema=soccer&clase=3';
    await page.goto(W4 + '&nuevo=1'); await page.locator('#classCard').waitFor();
    await page.goto('about:blank');
    const asked = [];
    page.on('request', q => { if (/\/content\/lessons\//.test(q.url())) asked.push(q.url().split('/').pop()); });
    await page.goto(W4); await page.locator('#classCard').waitFor();
    const atCard = asked.length;
    await page.waitForFunction(() => typeof lessonsIn !== 'undefined' && lessonsIn, null, { timeout: 15000 });
    const twice = asked.filter((u, i) => asked.indexOf(u) !== i);
    assert.deepStrictEqual(twice, [], 'each lesson file once');
    const st = await page.evaluate(() => ({ classes: YEApp.user.classes.map(c => c.lesson), missing: YEApp.user.classes.map(c => c.lesson).filter(id => !(id in YEApp.C.lessons)) }));
    assert.ok(st.classes.length >= 14 && st.classes.some(id => /^repaso-u\d$/.test(id)), 'weeks of classes, built ones among them: ' + st.classes.join(','));
    assert.deepStrictEqual(st.missing, [], 'every class has its lesson once the rest is read');
    assert.ok(atCard < asked.length, `home was drawn before the past lessons were read (${atCard} of ${asked.length} asked for then)`);
    has(await page.locator('#classCard').innerText(), 'Tu repaso');
    await page.locator('#classCard [data-a=start]').click();
    const rv = await play(page, 'repaso-u4', { g: 'he' });
    assert.ok(rv.seen.filter(t => t === 'recall').length >= 4, 'Tu repaso finds its phrases: ' + rv.seen.join(','));

    // ---- L-7: the next lesson cannot be read ----
    await page.context().close();
    page = T.page = await open(T.browser);
    const before = errors.length;
    let down = true;
    await page.context().addInitScript(d => { window.YE_NOW = d; }, NOW);
    await page.context().route('**/content/lessons/reading-2.json', r => (down ? r.abort('connectionreset') : r.fallback()));
    await page.goto(BASE + '/');
    await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, B());
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor(); await page.waitForTimeout(400);
    const card = (await page.locator('#classCard h2').innerText()).trim();
    assert.strictEqual(card, 'Tu clase 2', 'no stand-in title while its lesson cannot be read');
    await page.locator('#classCard [data-a=start]').click();
    await page.locator('#view .notice').waitFor();
    const said = await clean(page, 'a lesson that cannot be read');
    has(said, 'No pude bajar esta clase. Revisa tu conexión y vuelve a intentarlo.'); hasNot(said, 'todavía no está lista');
    down = false;
    await page.locator('#view .notice [data-a=start]').click();
    await page.waitForSelector('#screen');
    errors.splice(before, errors.length - before, ...errors.slice(before).filter(e => !/Failed to load resource|ERR_CONNECTION_RESET|net::ERR_FAILED|Failed to fetch|NetworkError|connection was reset|Load failed/.test(e)));
    await page.locator('[data-a=quit]').click(); await page.locator('#classCard, .card.warm').first().waitFor();

    // ---- L-10: site storage blocked ----
    await page.context().close();
    page = T.page = await open(T.browser);
    await page.context().addInitScript(() => { Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } }); });
    await page.goto(BASE + '/');
    await page.locator('#storeBar').waitFor();
    has(await page.locator('#storeBar').innerText(), 'Este navegador no está guardando tu avance: si cierras la página, se pierde. Para que se guarde, permite las cookies en los ajustes del navegador.');
    await clean(page, 'landing, storage blocked');
    await page.getByRole('button', { name: 'Empezar ahora' }).first().click();
    await page.locator('#obName').waitFor();
    assert.strictEqual(await page.locator('#storeBar').count(), 1, 'said in the first run too');
  }
};
