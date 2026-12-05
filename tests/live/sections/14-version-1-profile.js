/* Live check, section 14 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, btn, clean, has, hasNot, snap, stored, view } = require('../helpers');

module.exports = {
  k: 14,
  title: 'a version-1 profile: name and "about" kept, told plainly, set up again',
  async run(T) {
    let page = T.page;
    await page.goto(BASE + '/');
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify({ name: 'Jorge', level: 'basico', about: 'Soy mecánico y me gusta el fútbol', lessons: [1, 2, 3], points: 120, facts: [] })); });
    await page.goto(BASE + '/');
    await page.getByText('Actualizamos Ya Entendí').waitFor();
    const v1 = await clean(page, 'version 1');
    has(v1, 'tu avance anterior no se pudo conservar'); has(v1, 'Guardamos tu nombre y lo que nos contaste de ti');
    await snap(page, 'v1');
    await btn(page, 'Continuar');
    assert.strictEqual(await page.inputValue('#obName'), 'Jorge'); await btn(page, 'Continuar');
    assert.strictEqual(await page.inputValue('#obAbout'), 'Soy mecánico y me gusta el fútbol'); await btn(page, 'Continuar');
    has(await view(page), 'Tus clases van a tratar de:');
    await btn(page, 'Empezar mi primera clase');
    await page.locator('#screen').waitFor();
    const p = await stored(page);
    assert.deepStrictEqual([p.v, p.name, p.about, p.door, p.classes], [2, 'Jorge', 'Soy mecánico y me gusta el fútbol', 'otra-vez', []]);
    assert.ok(p.topics.length > 0 && !('points' in p) && !('lessons' in p), JSON.stringify(p.topics));
    await page.goto(BASE + '/'); await page.locator('#screen').waitFor();
    hasNot(await view(page), 'Actualizamos Ya Entendí', 'said once');
  }
};
