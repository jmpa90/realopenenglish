/* Live check, section 23 (run by tests/live_check.js). */
'use strict';
const { assert, clean, firstRun, has, hasNot, open, snap, startClass, targets } = require('../helpers');

// "Fíjate" never is a wall of text: what is read under the picture is short, and the longer reason is closed.
async function short(page, where) {
  const t = await page.locator('#nText').innerText();
  assert.ok(t.length <= 140, where + ': the text under the picture is ' + t.length + ' characters');
  const box = await page.locator('#nText').boundingBox(), vp = page.viewportSize();
  assert.ok(box.height <= vp.height * 0.3, where + ': the yellow box is ' + Math.round(box.height) + ' px tall on a screen of ' + vp.height);
  assert.strictEqual(await page.locator('#screen details.nwhy[open]').count(), 0, where + ': «¿Por qué?» starts closed');
  assert.strictEqual(await page.locator('#screen details.nwhy summary').innerText(), '¿Por qué?');
  await targets(page, where);
}
const marks = (page, sel) => page.locator(sel + ' mark.hl').allInnerTexts();

module.exports = {
  k: 23,
  title: '"Fíjate": the point is shown in the learner\'s own phrase (a word to tap, a place to tap, piece by piece), and a sound marks its letters',
  async run(T) {
    const { browser } = T;
    let page = T.page, saw = 0;
    // 1. «a» or «an»: the learner who chose "an ML engineer" (the owner's phone, 5 Dec 2026)
    await firstRun(page, { name: 'Ale', pick: ['data-science'], door: 'Me defiendo' });
    await startClass(page, 'data-science-1', { prefer: ['an ML engineer'],
      onTip: async p => {
        saw++;
        let t = await clean(p, 'tip, before the tap');
        has(t, 'Alguien te pregunta a qué te dedicas.'); has(t, 'Soy ingeniera de machine learning.'); has(t, '¿Qué falta en inglés?');
        assert.ok(/I'm \?\s*\(falta algo\)\s*ML engineer\./.test((await p.locator('#nEn').innerText()).replace(/\s+/g, ' ')), await p.locator('#nEn').innerText());
        assert.deepStrictEqual(await p.locator('#screen [data-a=tipPick]').allInnerTexts(), ['a', 'an']);
        assert.strictEqual(await p.locator('#screen #next, #screen mark.hl, #nText').count(), 0, 'nothing is given away, and one tap is asked');
        hasNot(t, 'data analyst', 'only the learner\'s own job'); hasNot(t, 'student');
        await targets(p, 'tip, before the tap'); await snap(p, 'notice-missing-before');
        await p.locator('#screen [data-a=tipPick]').first().click();   // the wrong one: it shows the answer, it never blocks
        t = await clean(p, 'tip, after the tap');
        has(t, 'Aquí va «an».'); has(t, "I'm an ML engineer."); has(t, 'Fíjate en: an.', 'the mark is named for a screen reader');
        assert.deepStrictEqual(await marks(p, '#nEn'), ['an']);
        assert.strictEqual(await p.locator('#screen [role=status]').count(), 1);
        await short(p, 'a or an'); await snap(p, 'notice-missing-after');
        await p.locator('#screen details.nwhy summary').click();
        has(await p.locator('#screen details.nwhy').innerText(), 'sonido de vocal');
      },
      onSound: async p => {
        saw++;
        assert.deepStrictEqual([await marks(p, '.nword .nen'), await marks(p, '.nword .nsay')], [['or'], ['er']], 'work, uerk');
        has(await p.locator('#screen .nsay').first().innerText(), 'Se lee:');
        await short(p, 'the sound of work'); await snap(p, 'notice-sound');
      } });
    assert.strictEqual(saw, 2, 'the tip and the sound were on the way');
    // 2. a place: «favorite» goes before the thing
    await page.context().close(); page = T.page = await open(browser);
    await firstRun(page, { name: 'Beto', pick: ['formula1'], door: 'Me defiendo', g: 'Como a él' });
    await startClass(page, 'formula1-1', { onTip: async p => {
      saw++;
      const t = await clean(p, 'tip with a place');
      has(t, '¿Dónde va favorite? Toca el lugar.'); has(t, 'Mi equipo favorito es');
      assert.strictEqual(await p.locator('#screen .nspot').count(), 3);
      assert.strictEqual(await p.locator('#screen #next').count(), 0);
      await targets(p, 'tip with a place'); await snap(p, 'notice-place-before');
      await p.getByRole('button', { name: 'Aquí, antes de team' }).click();
      has(await clean(p, 'tip with a place, after'), '✓ Eso es.');
      assert.strictEqual((await marks(p, '#nEn'))[0], 'favorite');
      await short(p, 'favorite team'); await snap(p, 'notice-place-after');
    } });
    // 3. piece by piece over the Spanish: no tap is asked
    await page.context().close(); page = T.page = await open(browser);
    await firstRun(page, { name: 'Caro', pick: ['family'], door: 'Me defiendo' });
    await startClass(page, 'family-1', { onTip: async p => {
      saw++;
      const t = await clean(p, 'tip piece by piece');
      has(t, 'En inglés, pieza por pieza'); has(t, 'Soy, estoy');
      assert.ok(await p.locator('#screen .ncol').count() >= 2 && !(await p.locator('#screen [data-a=tipPick]').count()) && await p.locator('#screen #next').count() === 1);
      assert.deepStrictEqual(await marks(p, '.ncols'), ["I'm"]);
      await short(p, "I'm"); await snap(p, 'notice-match');
    } });
    assert.strictEqual(saw, 4);
  }
};
