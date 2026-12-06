/* Live check, section 42 (run by tests/live_check.js): "Lo que ya dices" on a computer's home (preview D), and a
   phone's home that keeps one next step and «Más opciones». */
'use strict';
const { assert, BASE, clean, firstRun, has, open, snap, startClass, stored } = require('../helpers');

async function home(page) { await page.goto(BASE + '/'); await page.locator('#classCard').waitFor(); }

module.exports = {
  k: 42,
  title: '"Lo que ya dices": the learner\'s own phrases with their sound at the right of a computer\'s home; a phone keeps one next step',
  async run(T) {
    const { browser } = T;
    let page = T.page;
    await firstRun(page, { name: 'Inés', pick: ['formula1'], g: 'Como a ella', animal: 'penguin' });
    await home(page);
    assert.strictEqual(await page.locator('#saidBlock').count(), 0, 'nothing said yet, no block');
    await startClass(page, 'formula1-1');
    await startClass(page, 'formula1-2');
    const profile = await stored(page);
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      await page.context().close(); page = T.page = await open(browser, { width: w, height: h });
      await page.goto(BASE + '/');
      await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, profile);
      await home(page);
      if (w >= 1024) {
        await page.locator('#saidBlock .line').first().waitFor();
        const said = await clean(page, 'home with "Lo que ya dices"');
        has(said, 'Lo que ya dices');
        const block = await page.locator('#saidBlock').innerText();
        assert.strictEqual(await page.locator('#saidBlock .line').count(), 3, 'three of their phrases');
        assert.ok(!/\{|\[|\//.test(block), 'their phrases, filled in: ' + block);
        /* the newest class first, at the right of the next class. It sat under the week strip of days, which left home
           (the owner, 6 Dec 2026, docs/ux-bitacora.md): the next class is on today's page now, and the block is at the
           right of that page, from its top down. */
        const [cc, sb, tp] = await Promise.all(['#classCard', '#saidBlock', '#todayPage'].map(s => page.locator(s).boundingBox()));
        assert.ok(sb.x >= cc.x + cc.width && sb.x >= tp.x + tp.width && sb.y >= tp.y - 1, 'at the right of today\'s page: ' + JSON.stringify([cc, sb, tp]));
        assert.strictEqual(await page.locator('#saidBlock .play').first().getAttribute('aria-label').then(a => a.startsWith('Escuchar: ')), true);
        await page.locator('#saidBlock .play').first().click();
        assert.ok((await stored(page)).log.some(e => e.w === 'phrases'), 'listening to them counts as English today');
        assert.strictEqual(await page.locator('#view .btn-primary').count(), 1, 'one main button on home');
        await snap(page, 'home-said-desktop');
      } else {
        assert.strictEqual(await page.locator('#saidBlock').isVisible().catch(() => false), false, 'a phone does not show it');
        hasNotSaid(await clean(page, 'phone home after two classes'));
        assert.strictEqual(await page.locator('#view .btn-primary').count(), 1, 'one main button on home');
        assert.strictEqual(await page.locator('#moreBtn').count(), 1, 'everything else under «Más opciones»');
        await snap(page, 'home-said-phone');
      }
    }
  }
};
function hasNotSaid(t) { assert.ok(!t.includes('Lo que ya dices'), 'not on a phone'); }
