/* Live check, section 74: index.html's first paint (docs/landing-first-paint.md). The landing is on the screen before
   the lessons are read, the app keeps its very nodes (nothing is painted twice), a tap on «Empezar ahora» that comes
   early starts the first run once they are in, someone with a profile never sees the landing for a moment, and
   without JavaScript the landing reads whole with links to the topics and the blog. */
'use strict';
const { assert, BASE, has, open, SET } = require('../helpers');

// The lessons held back for a while: the window in which only the first paint is there.
const slow = (page, ms) => page.route('**/content/catalogue.json', async r => { await new Promise(ok => setTimeout(ok, ms)); r.continue(); });

module.exports = {
  k: 74,
  title: 'the first paint: the landing before the lessons, kept as it is by the app, an early tap kept, no landing for a returning learner, readable without JavaScript',
  async run(T) {
    // 1. A new visitor, the lessons slow: the landing is there, and the app keeps its nodes.
    let page = T.page;
    await slow(page, 1500);
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    const early = await page.evaluate(() => {
      window.__h1 = document.querySelector('#view h1');
      const shown = e => !!e && e.getClientRects().length > 0;
      return { h1: shown(window.__h1) && window.__h1.textContent, boot: shown(document.getElementById('bootMsg')), view: window.YEApp ? YEApp.ui.view : '',
        topics: [...document.querySelectorAll('#view a[href^="/temas/"]')].length, blog: !!document.querySelector('#view a[href="/blog/"]') };
    });
    assert.ok(early.h1 && /tratan de ti/.test(early.h1), 'the heading before the lessons: ' + JSON.stringify(early));
    assert.ok(!early.boot && early.view === 'boot' && early.topics >= 6 && early.blog, JSON.stringify(early));
    await page.waitForFunction(() => YEApp.ui.view === 'landing', null, { timeout: 10000 });
    const kept = await page.evaluate(() => ({ same: document.querySelector('#view h1') === window.__h1, boot: !!document.getElementById('bootMsg'),
      google: !!document.querySelector('#view [data-a=login]'), on: YEApp.ui.google }));
    assert.ok(kept.same && !kept.boot, 'the app keeps the first paint: ' + JSON.stringify(kept));
    assert.strictEqual(kept.google, kept.on, '«Continuar con Google» only where it is offered: ' + JSON.stringify(kept));

    // 2. «Empezar ahora» tapped before the lessons are in: the first run starts once they are.
    const p2 = await open(T.browser);
    await slow(p2, 2500);
    await p2.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await p2.waitForFunction(() => window.YEApp && YEApp.ui.view === 'boot');
    await p2.locator('#view [data-a=guest]').first().click();
    await p2.locator('#obName').waitFor({ timeout: 10000 });
    await p2.context().close().catch(() => {});

    // 3. Someone with a profile on this phone: «Cargando…», never the landing, then their home.
    const p3 = await open(T.browser);
    await p3.context().addInitScript(s => {
      if (!localStorage.getItem('roe-guest-v1')) localStorage.setItem('roe-guest-v1', JSON.stringify({ v: 2, name: 'Rosa', door: 'cero', about: '', topics: ['soccer'],
        interests: [], ownV: 2, set: s, vals: {}, classes: [], ph: {}, log: [], days: 0 }));
    }, Object.assign({}, SET, { pace: 3, g: 'she', snd: 1 }));
    await slow(p3, 1500);
    await p3.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    const ret = await p3.evaluate(() => ({ boot: document.documentElement.getAttribute('data-boot'), hero: document.querySelector('#view .hero').getClientRects().length,
      msg: document.getElementById('bootMsg').getClientRects().length }));
    assert.ok(/\bapp\b/.test(ret.boot) && ret.hero === 0 && ret.msg > 0, 'a returning learner sees «Cargando…»: ' + JSON.stringify(ret));
    await p3.waitForFunction(() => window.YEApp && YEApp.ui.view !== 'boot' && YEApp.ui.view !== 'landing', null, { timeout: 10000 });
    await p3.context().close().catch(() => {});

    // 4. Without JavaScript: the landing reads whole, no button that does nothing, the note and the links.
    const ctx4 = await T.browser.newContext({ javaScriptEnabled: false });
    const p4 = await ctx4.newPage();
    await p4.goto(BASE + '/');
    const nojs = await p4.evaluate(() => ({ text: document.body.innerText, buttons: [...document.querySelectorAll('#view button')].filter(b => b.getClientRects().length).length }));
    has(nojs.text, 'Clases de inglés que tratan'); has(nojs.text, 'Temas para empezar'); has(nojs.text, 'necesitan JavaScript');
    assert.strictEqual(nojs.buttons, 0, 'no button without JavaScript');
    await ctx4.close();
  }
};
