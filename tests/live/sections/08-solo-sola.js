/* Live check, section 8 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, has, hasNot, seed, SET, snap, startClass, stored, tab, view } = require('../helpers');

module.exports = {
  k: 8,
  title: '"¿solo o sola?" is asked once, right before the first screen that needs it',
  async run(T) {
    let page = T.page, r;
    const set = Object.assign({}, SET); delete set.g;
    await seed(page, { v: 2, name: 'Marta', door: 'me-defiendo', topics: ['formula1'], interests: [], set, vals: {}, classes: [], avatar: { b: '', w: {} } });
    assert.ok(!(await page.locator('#askG').count()), 'nothing is asked on the home screen');
    r = await startClass(page, 'formula1-1', { g: 'she' });
    has(r.asked, '¿Escribimos «solo» o «sola»?');
    assert.ok(r.seen.indexOf('learnerG') > r.seen.indexOf('phrase') && r.seen.indexOf('learnerG') < r.seen.lastIndexOf('slot'), 'asked in its place, not at the start: ' + r.seen.join(' '));
    has(r.slots, 'sola'); hasNot(r.slots, 'solo o sola');
    assert.strictEqual((await stored(page)).set.g, 'she');
    await snap(page, 'ask-once');
    await tab(page, 'yo');
    assert.ok(await page.locator('#moreSettings [data-a=setG][data-v=she].sel').count(), '"Sobre mí" shows the answer (under «Más ajustes»: tester round 3, m10)');
    r = await startClass(page, 'formula1-2');
    assert.ok(!r.seen.includes('learnerG'), 'and is not asked again');
    await page.goto(BASE + '/');
    await tab(page, 'yo');
    await page.locator('#knownFacts summary').click();   // «Lo que sé de ti» waits closed (tester round 3, m10)
    await page.locator('[data-a=factEdit][data-v=who]').click();
    has(await view(page), 'sola'); hasNot(await view(page), 'solo o sola');
  }
};
