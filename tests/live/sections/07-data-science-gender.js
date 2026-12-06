/* Live check, section 7 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, clean, firstRun, has, hasNot, open, snap, startClass, stored, tab } = require('../helpers');

module.exports = {
  k: 7,
  title: 'data-science-1 as "ella", "él" and "prefiero no decir", and the switch under "Sobre mí"',
  async run(T) {
    const { browser } = T;
    let page = T.page, r;
    for (const [g, word, other] of [['Como a ella', 'Soy científica de datos.', 'científico'], ['Como a él', 'Soy científico de datos.', 'científica'],
      ['Prefiero no decir', 'Soy científico o científica de datos.', '/']]) {
      if (g !== 'Como a ella') { await page.context().close(); page = T.page = await open(browser); }
      await firstRun(page, { name: 'Ale', pick: ['data-science'], g, door: 'Me defiendo' });
      r = await startClass(page, 'data-science-1');
      has(r.es, word); has(r.slots, word.slice(4, -1)); hasNot(r.es, other === '/' ? 'científico/a' : other + ' de datos.');
      has(r.end, word, 'the last screen of the class');
      if (g !== 'Prefiero no decir') continue;
      // "Sobre mí": the phrases already learned are rewritten at once, each way
      const mine = async () => { await tab(page, 'frases'); return clean(page, 'Mis frases'); };
      // (it is under «Más ajustes», closed until opened: tester round 3, m10; it stays open while it is changed)
      const sw = async v => { await tab(page, 'yo'); if (!(await page.locator('#moreSettings[open]').count())) await page.locator('#moreSettings summary').click();
        await page.locator(`#moreSettings [data-a=setG][data-v="${v}"]`).click();
        assert.ok(await page.locator(`#moreSettings[open] [data-a=setG][data-v="${v}"].sel`).count(), 'the choice is marked'); };
      has(await mine(), 'Soy científico o científica de datos.');
      await sw('she'); has(await mine(), 'Soy científica de datos.'); assert.strictEqual((await stored(page)).set.g, 'she');
      await sw('he'); has(await mine(), 'Soy científico de datos.');
      await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
      assert.strictEqual((await stored(page)).set.g, 'he', 'kept after a reload');
      has(await mine(), 'Soy científico de datos.');
      await snap(page, 'sobre-mi-switch');
    }
  }
};
