/* Live check, section 15 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, hasNot } = require('../helpers');

module.exports = {
  k: 15,
  title: 'the design preview: reachable, not indexed, and nothing on the page links to it',
  async run(T) {
    let page = T.page;
    for (const path of ['/preview/design/', '/preview/design/index.html', '/preview/design/r/30-avatar.html', '/preview/design/r/13-lesson-repeat.html']) {
      await page.goto(BASE + path);
      assert.strictEqual(await page.locator('meta[name=robots]').getAttribute('content'), 'noindex', path);
      // the mock-ups load their pictures lazily, so each file is asked for
      for (const src of await page.evaluate(() => [...new Set([...document.images].map(i => i.src))])) assert.strictEqual((await page.request.get(src)).status(), 200, src);
      assert.ok(await page.evaluate(() => document.fonts.ready.then(() => document.documentElement.scrollWidth <= innerWidth)), path + ' fits the phone');
    }
    await page.goto(BASE + '/preview/design/');
    await page.getByRole('link', { name: 'Mi animal y sus recuerdos' }).click();
    await page.waitForURL('**/preview/design/r/30-avatar.html');
    // Every script the page loads (js/logic.js, the files of js/app/, js/player.js), read from the page itself.
    const scripts = [...(await (await page.request.get(BASE + '/')).text()).matchAll(/<script src="([^"]+)"/g)].map(m => '/' + m[1]);
    assert.ok(scripts.includes('/js/app/boot.js') && scripts.includes('/js/player.js'), 'the page loads its scripts: ' + scripts);
    for (const f of ['/', ...scripts, '/intro/intro.js']) {
      const res = await page.request.get(BASE + f);
      assert.strictEqual(res.status(), 200, f);
      hasNot(await res.text(), 'preview', f + ' does not mention the preview');
    }
  }
};
