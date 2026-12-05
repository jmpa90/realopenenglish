/* Live check, section 17 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, btn, has, hasNot, more, open, pageChecks, play, stored, tab } = require('../helpers');

module.exports = {
  k: 17,
  title: 'Hernán, 360×780 with large text: football first, the Colo read from his words, "seguir solo aquí", the back button',
  async run(T) {
    const { browser } = T;
    let page = T.page, r;
    const { onSite, check } = pageChecks(() => page);
    await page.context().close(); page = T.page = await open(browser, { width: 360, height: 780, font: 149 });
    await page.goto(BASE + '/');
    await page.getByRole('button', { name: 'Empezar ahora' }).first().waitFor();
    assert.ok(Math.abs(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize)) - 23.84) < 0.5, 'the large text is on');
    await page.locator('.yei-pic').waitFor();
    const land = await check('hernan landing');
    assert.ok(await page.evaluate(() => document.querySelector('[data-a=guest]').getBoundingClientRect().bottom) < 780, 'the button is on his first screen');
    await btn(page, 'Empezar ahora');
    await page.fill('#obName', 'Hernán'); await check('hernan name'); await btn(page, 'Continuar');
    await page.fill('#obAbout', 'me gusta el fútbol, soy del Colo, y los gatos'); await check('hernan about'); await btn(page, 'Continuar');
    const topics = await check('hernan topics');
    for (const t of ['⚽ Fútbol', '🐱 Gatos y mascotas', 'Empezamos con ⚽ Fútbol']) has(topics, t);
    await btn(page, 'Empezar mi primera clase');
    await page.locator('#screen').waitFor();
    assert.strictEqual(await page.locator('#screen').getAttribute('data-t'), 'phrase', 'three screens, and then his first phrase');
    has(await check('hernan first phrase'), 'I like soccer.');
    await page.locator('#said').click();
    const conf = await check('hernan confirm');
    for (const t of ['¿Te entendí bien?', 'Mi equipo favorito es Colo-Colo.']) has(conf, t);
    // back inside the class: the phrase before, on the site
    await page.goBack(); await page.getByText('I like soccer.').first().waitFor(); await onSite('class');
    r = await play(page, 'soccer-1 as Hernán', { g: 'he' });
    has(r.es, 'My favorite team is Colo-Colo.'); hasNot(r.slots, '¿Cuál es tu equipo favorito?', 'his team is not asked again');
    assert.ok(r.seen.indexOf('learnerG') > r.seen.indexOf('ext'), '«solo o sola» only when a phrase needs it: ' + r.seen.join(' '));
    has(r.asked, '¿Escribimos «solo» o «sola»?');
    await check('hernan class finished');
    await page.locator('#cnext').click();
    const ex = await check('hernan tutor explained');
    has(ex, 'una aplicación de otra empresa');
    // large text at 360 px: "seguir solo aquí" is on the first screen, without scrolling (decision 3)
    assert.ok(await page.evaluate(() => document.querySelector('#tutorSolo').getBoundingClientRect().bottom <= innerHeight), 'the skip is visible without scrolling');
    const sizes = await page.evaluate(() => ['#tutorYes', '#tutorSolo'].map(q => { const b = document.querySelector(q).getBoundingClientRect(); return [Math.round(b.width), getComputedStyle(document.querySelector(q)).fontWeight]; }));
    assert.deepStrictEqual(sizes[0], sizes[1], 'the two answers weigh the same');
    await page.locator('#tutorSolo').click();
    // straight home: one optional thing at most after the class (decision 3)
    await page.locator('#classCard').waitFor();
    const home = await check('hernan home');
    for (const t of ['ChatGPT', 'profe']) hasNot(home.split('¿Tuviste inglés hoy?')[0], t, 'nothing nags him about the tutor after he chose to go on alone');
    has(home, 'Perfecto. Tu clase de hoy está completa.'); hasNot(home, 'animal', 'no animal offered on the day of the first class');
    const p = await stored(page);
    assert.deepStrictEqual([p.classes[0].solo, p.vals.soccer.team, p.set.g, p.avatar, p.door], [1, 'Colo-Colo', 'he', null, '']);
    for (const v of ['frases', 'avance', 'yo']) { await tab(page, v); await check('hernan ' + v); }
    // back from a tab: home, on the site
    await page.goBack(); await page.locator('#classCard').waitFor(); await onSite('tabs');
    // the day and its undo
    await more(page);
    await page.locator('[data-a=logWhat][data-v=song]').click(); await page.locator('[data-a=logHow][data-v="1"]').click();
    has(await page.locator('#logDone').innerText(), 'una canción');
    await btn(page, 'Deshacer lo último');
    assert.deepStrictEqual((await stored(page)).log.map(e => e.w), ['lesson']);
    await page.locator('#momentsCard [data-a=ms]').first().click();
    await check('hernan moment');
    await page.locator('#msCard [data-a=msUndo]').click();
    assert.deepStrictEqual((await stored(page)).ms, {}, 'a moment tapped by mistake can be undone');
  }
};
