/* Live check, section 58 (run by tests/live_check.js): the phone's own text size reaches the page (docs/page-v2-notes.md).
   B (docs/ux-two-learners.md) reads with large text on his iPhone. The page reads the size of the phone's body text (a
   hidden probe in font: -apple-system-body, js/app/render.js) and, until the learner picks a size in «Sobre mí», takes
   Normal, Grande or Muy grande from it: from the landing on, «Sobre mí» marks the size in use and says «Igual que en tu
   teléfono», and a size changed while the page was away is taken when it shows again. A pick wins from then on; a
   profile from before kept its Grande or Muy grande as a pick. These engines do not know the keyword: open's phonePx
   stands in for the phone, and without it the probe keeps its 1px and nothing changes. */
'use strict';
const { assert, BASE, open, SET, stored, targets } = require('../helpers');

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const SE = { width: 375, height: 667 };
// A learner with a class done yesterday, and these settings.
const profile = (day, set) => ({ v: 2, name: 'Raúl', door: 'cero', about: 'el ruso que escribe ciencia ficción', topics: ['reading'], interests: [], own: [], ownV: 1,
  set: Object.assign({}, SET, { pace: 3, g: 'he' }, set), vals: { reading: { title: 'Fundación', kind: 'science fiction' } }, avatar: { b: '', w: {} },
  classes: [{ lesson: 'reading-1', date: day, t: 'Los libros y yo', n: 3, values: { title: 'Fundación', kind: 'science fiction' }, solo: 1 }],
  ph: {}, log: [{ d: day, w: 'lesson' }], days: 1 });
async function seedAs(page, set) {
  await page.goto(BASE + '/');
  const day = await page.evaluate(() => YE.addDays(YEApp.today(), -1));
  await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, profile(day, set));
  await page.goto(BASE + '/');
  await page.locator('#classCard').waitFor();
}
const size = page => page.evaluate(() => [document.documentElement.className, getComputedStyle(document.documentElement).fontSize]);
const big = async page => (await size(page))[0];
// «Sobre mí»: the size marked, and the line under the sizes.
async function marks(page) {
  if (!(await page.locator('#settings').count())) { await page.locator('#nav [data-a=tab][data-v=yo]').click(); await page.locator('#settings').waitFor(); }
  return [await page.locator('#settings [data-a=setBig].sel').innerText(), (await page.locator('#bigPhone').count()) ? await page.locator('#bigPhone').innerText() : ''];
}
// The learner changes the phone's Text Size (in its Settings, away from the page) and comes back.
async function phoneAt(page, px) {
  await page.evaluate(px => {
    document.getElementById('phonePx').textContent = `#textProbe { font-size: ${px}px !important; }`;
    for (const v of ['hidden', 'visible']) {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => v === 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    }
  }, px);
}

module.exports = {
  k: 58,
  title: 'the phone\'s own text size reaches the page until the learner picks one in «Sobre mí»; without it nothing changes',
  async run(T) {
    // 1. Without the phone's size (these engines, Android, a computer) nothing changes: Normal, «Sobre mí» as before.
    await T.page.context().close();
    let page = T.page = await open(T.browser, Object.assign({ userAgent: IPHONE }, SE));
    await page.goto(BASE + '/');
    await page.locator('#view .hero [data-a=guest]').waitFor();
    assert.strictEqual(await page.locator('#textProbe').evaluate(e => getComputedStyle(e).fontSize), '1px', 'this engine does not know font: -apple-system-body');
    assert.deepStrictEqual(await size(page), ['big0', '16px'], 'the landing at the size it always had');
    await seedAs(page, { big: 0 });
    assert.strictEqual(await big(page), 'big0');
    assert.deepStrictEqual(await marks(page), ['Normal', ''], '«Sobre mí» as before');

    // 2. The phone at one of its largest sizes (23 px and up): the site's «Muy grande» from the landing on.
    await page.context().close();
    page = T.page = await open(T.browser, Object.assign({ userAgent: IPHONE, phonePx: 23 }, SE));
    await page.goto(BASE + '/');
    await page.locator('#view .hero [data-a=guest]').waitFor();
    assert.deepStrictEqual(await size(page), ['big2', '22px'], 'the landing at «Muy grande»');
    await seedAs(page, { big: 0 });   // a profile that never picked a size
    assert.strictEqual(await big(page), 'big2', 'home at «Muy grande»');
    assert.deepStrictEqual(await marks(page), ['Muy grande', 'Igual que en tu teléfono.'], '«Sobre mí» marks the phone\'s size');
    await targets(page, '«Sobre mí» at the phone\'s size');
    // Set smaller on the phone while away: «Grande» when the page shows again, on «Sobre mí» too.
    await phoneAt(page, 21);
    assert.strictEqual(await big(page), 'big1', 'the phone\'s new size, read when the page shows again');
    assert.deepStrictEqual(await marks(page), ['Grande', 'Igual que en tu teléfono.']);

    // 3. A size tapped in «Sobre mí» wins from then on, «Normal» too, and is stored.
    await page.locator('#settings [data-a=setBig][data-v="0"]').click();
    assert.strictEqual(await big(page), 'big0');
    assert.deepStrictEqual(await marks(page), ['Normal', ''], 'the line goes with the pick');
    const s = (await stored(page)).set;
    assert.deepStrictEqual([s.big, s.bigPick], [0, 1], 'the pick is stored');
    await phoneAt(page, 28);
    assert.strictEqual(await big(page), 'big0', 'the pick wins over the phone changed later');
    await page.reload();
    await page.locator('#classCard').waitFor();
    assert.strictEqual(await big(page), 'big0', 'and after a reload');

    // 4. A profile from before: its «Grande» was a pick and stays, whatever the phone says.
    await seedAs(page, { big: 1 });
    assert.strictEqual(await big(page), 'big1');
    assert.deepStrictEqual(await marks(page), ['Grande', '']);
  }
};
