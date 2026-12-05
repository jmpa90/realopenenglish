/* Live check, section 13 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, btn, clean, has, lived, more, open, pictures, seed, SET, snap, stored, tab, view } = require('../helpers');

module.exports = {
  k: 13,
  title: 'a profile from before the animals: chooses under "Sobre mí", and what was lived is already kept',
  async run(T) {
    const { browser } = T;
    let page = T.page;
    await seed(page, { v: 2, name: 'Marta', door: 'me-defiendo', topics: ['formula1'], interests: [], set: SET, vals: {},
      ms: { read_it: { d: '2026-11-20', w: 'En el metro' }, laughed: { d: '2026-11-28' } }, cp: {},
      classes: [{ lesson: 'formula1-1', date: '2026-11-18', values: {}, t: 'Yo y mi tema', n: 3, self: { how: 'ok' } }] });
    lived();
    assert.strictEqual(await page.locator('.av').count(), 0, 'no animal until one is chosen');
    await more(page);
    assert.ok(!(await page.locator('#animalCard').count()), 'never offered on home: the offer is at the end of week 1 and of week 3 (section 41)');
    await tab(page, 'yo');
    await page.locator('#animalMine [data-a=animalEdit]').click();
    assert.strictEqual(await page.locator('[data-a=animalSet]').first().getAttribute('data-v'), 'cat-orange', 'a cat comes first');
    await clean(page, 'choosing'); await pictures(page, 'choosing'); await snap(page, 'animal-choose');
    assert.ok((await stored(page)).avatar == null, 'looking answers nothing');
    await page.locator('[data-a=animalSet][data-v=cat-tuxedo]').click();
    await tab(page, 'hoy'); await page.locator('#classCard').waitFor();
    lived('Lentes de lectura', 'Lentes de estrella', 'Audífonos');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato de esmoquin con lentes de estrella y audífonos', 'it has on the newest keepsake of each kind');
    assert.deepStrictEqual((await stored(page)).avatar, { b: 'cat-tuxedo', w: {} });
    await page.locator('.hello [data-a=mem]').click();
    const mem = await clean(page, 'memories of an older profile');
    for (const t of ['Lentes de estrella', 'Lentes de lectura', 'Audífonos', 'De tu primera clase con tu profe']) has(mem, t);
    await pictures(page, 'memories of an older profile');
    await page.locator('[data-a=memOpen][data-v="ms:read_it"]').click();
    has(await view(page), 'Fue el 20 nov. Anotaste: «En el metro»'); has(await view(page), 'Tu animal no lleva puesto este recuerdo.');
    await btn(page, 'Ponérselo');
    has(await page.locator('.av.big').getAttribute('aria-label'), 'con lentes de lectura y audífonos');
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato de esmoquin con lentes de lectura y audífonos', 'kept after a reload');
    // a learner in the middle of week 1 is not asked on home; the animals are always under "Sobre mí"
    await page.context().close(); page = T.page = await open(browser);
    await seed(page, { v: 2, name: 'Luis', door: 'cero', topics: ['formula1'], interests: [], set: SET, vals: {},
      classes: [{ lesson: 'formula1-1', date: '2026-11-18', values: {}, t: 'Yo y mi tema', n: 3, solo: 1 }] });
    await more(page);
    assert.ok(!(await page.locator('#animalCard, .av').count()), 'nothing about animals on home');
    await tab(page, 'yo');
    has(await page.locator('#animalMine').innerText(), 'Elegir un animal');
  }
};
