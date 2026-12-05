/* Live check, section 22 (run by tests/live_check.js). */
'use strict';
const { a11y, assert, BASE } = require('../helpers');

module.exports = {
  k: 22,
  title: 'the pages beside the app (privacy, terms, the 404 page): they fit the screen and pass the accessibility rules',
  async run(T) {
    const page = T.page;
    for (const path of ['/privacidad.html', '/terminos.html', '/404.html']) {
      await page.goto(BASE + path);
      assert.strictEqual(await page.locator('h1').count(), 1, path + ' has one h1');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ' fits the screen');
      await a11y(page, path);
    }
  }
};
