/* Live check, section 1 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, clean, has, hasNot, snap, targets } = require('../helpers');

module.exports = {
  k: 1,
  title: 'the landing: the animation takes its place without moving the button, and plays',
  async run(T) {
    let page = T.page;
    await page.goto(BASE + '/');
    await page.getByRole('button', { name: 'Empezar ahora' }).first().waitFor();
    const top0 = await page.evaluate(() => document.querySelector('[data-a=guest]').getBoundingClientRect().top);
    await page.locator('.yei-pic').waitFor();
    await page.waitForTimeout(1500);
    const top1 = await page.evaluate(() => document.querySelector('[data-a=guest]').getBoundingClientRect().top);
    assert.ok(Math.abs(top1 - top0) < 2, 'no layout jump: ' + top0 + ' -> ' + top1);
    // The animation plays only while half of it is on the screen: on a short screen the learner scrolls to it.
    await page.locator('.yei-pic').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.getAnimations().some(a => a.playState === 'running'), null, { timeout: 5000 }).catch(() => {});
    const land = await page.evaluate(() => ({ top: document.querySelector('[data-a=guest]').getBoundingClientRect().top,
      running: document.getAnimations().filter(a => a.playState === 'running').length, wide: document.documentElement.scrollWidth - innerWidth,
      small: Math.min(...[...document.querySelectorAll('.yei-in *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
        .map(e => parseFloat(getComputedStyle(e).fontSize) * document.querySelector('.yei-in').getBoundingClientRect().width / document.querySelector('.yei-in').offsetWidth)) }));
    assert.ok(land.running > 0 && land.wide <= 0 && land.small >= 10.9, JSON.stringify(land));
    assert.ok(top0 < 560, 'the button is on the first screen, above the animation: ' + top0);
    const land2 = await clean(page, 'landing');
    has(land2, 'Es gratis. No pide tarjeta.'); hasNot(land2, 'tu propio ChatGPT'); hasNot(land2, 'profe de IA'); hasNot(land2, 'te entendió');
    // The intro shows what every class has: «Así suena» and «Ya la dije», no microphone, which a class uses only when
    // asked and never inside WhatsApp (tester round 3, p7).
    const intro = await page.locator('#introSlot').innerText();
    has(intro, 'Así suena: '); has(intro, 'Ya la dije'); hasNot(intro, 'Dilo tú'); hasNot(intro, 'Así se lee');
    await targets(page, 'landing');
    await snap(page, 'landing');
  }
};
