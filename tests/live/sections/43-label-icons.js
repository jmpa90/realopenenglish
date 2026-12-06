/* Live check, section 43 (run by tests/live_check.js): labels carry the site's icons, never an emoji. A topic's
   emoji stays only as decoration, hidden from screen readers (docs/design-applied.md, "Icons"). */
'use strict';
const { assert, BASE, btn, firstRun, more, open, snap, startClass, tab } = require('../helpers');

// Text of every button, heading, link and label on the screen, without what is aria-hidden: no emoji in it.
async function noEmoji(page, where) {
  const bad = await page.evaluate(() => {
    const EMO = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{23E9}-\u{23FA}\u{25B6}\u{2B50}]/u;
    const own = el => [...el.childNodes].map(n => (n.nodeType === 3 ? n.textContent : n.nodeType === 1 && n.getAttribute('aria-hidden') !== 'true' ? own(n) : '')).join('');
    return [...document.querySelectorAll('#view button, #view a, #view h2, #view h3, #view label, #view summary, #view .opt')]
      .filter(e => e.offsetParent).map(e => own(e).trim()).filter(t => EMO.test(t.replace(/[✓✕]/g, '')));
  });
  assert.deepStrictEqual(bad, [], where + ': an emoji inside a label');
}

module.exports = {
  k: 43,
  title: 'labels carry the icon set, never an emoji: dictation, the spoken class, the starting point, the log, the moments, the sound check and the two speeds',
  async run(T) {
    const { browser } = T;
    let page = T.page;
    await page.context().close(); page = T.page = await open(browser, { sr: true });
    // the first run: "Mejor lo cuento hablando" has the microphone icon
    await page.goto(BASE + '/'); await btn(page, 'Empezar ahora');
    await page.fill('#obName', 'Teo'); await btn(page, 'Continuar');
    await page.locator('[data-a=obDictate] svg.ic').waitFor();
    await noEmoji(page, 'about');
    await btn(page, 'Prefiero elegir de una lista');
    await page.locator('[data-a=obToggle][data-v="formula1"]').click();
    await noEmoji(page, 'topics');
    // the first phrase: the sound check after the first tap on the yellow button
    await btn(page, 'Empezar mi primera clase');
    for (let i = 0; i < 20; i++) {   // the screens before the first phrase, as play() answers them
      await page.waitForSelector('#screen');
      const t = await page.locator('#screen').getAttribute('data-t');
      if (t === 'phrase') break;
      if (t === 'intro') await btn(page, 'Empezar', true);
      else if (t === 'slot') {
        if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Luna'); else await page.locator('#screen [data-a=slotPick]').first().click();
        await btn(page, 'Continuar');
      } else if (t === 'learnerG') await page.locator('[data-a=learnerG][data-v=he]').click();
      else if (t === 'gender') await btn(page, 'Ella', true);
      else if (t === 'confirm') await page.locator('#confirmYes').click();
      else if (t === 'try') { await page.locator('[data-a=reveal]').click(); await btn(page, 'Todavía no'); }
      else await btn(page, 'Continuar');
      await page.waitForFunction(old => !document.querySelector('#screen') || document.querySelector('#screen').dataset.t !== old || old === 'slot', t).catch(() => {});
    }
    if (!(await page.locator('#sndAsk').count())) await page.locator('#screen[data-t=phrase] [data-a=play]').first().click();
    await page.locator('#sndAsk').waitFor();
    assert.strictEqual(await page.locator('#sndAsk .btn svg.ic').count(), 2, 'the two answers carry icons');
    assert.strictEqual(await page.locator('#screen .speeds .btn svg.ic').count(), 2, 'so do the two speeds');
    await noEmoji(page, 'sound check'); await snap(page, 'icons-sound-check');
    // home: the log, the moments, the spoken class
    await page.context().close(); page = T.page = await open(browser);
    await firstRun(page, { name: 'Teo', pick: ['formula1'], g: 'Como a él' });
    await startClass(page, 'formula1-1');
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    await more(page);
    assert.ok(await page.locator('#tutorOffer h2 svg.ic').count(), 'the spoken class has the conversation icon');   // an h2 since tester round 3, p4
    assert.strictEqual(await page.locator('#logCard .logkinds .e svg.ic').count(), 5, 'the log kinds carry icons');
    assert.ok(await page.locator('#momentsCard .opt .e svg.ic').count() >= 2, 'the moments carry icons');
    await noEmoji(page, 'home, more options'); await snap(page, 'icons-home-more');
    await page.locator('[data-a=logWhat][data-v=song]').click();
    await noEmoji(page, 'the log, how much');
    await page.locator('[data-a=logHow][data-v="1"]').click();
    // Sobre mí: the starting point and the microphone setting
    await tab(page, 'yo');
    for (const d of ['#knownFacts', '#moreSettings']) await page.locator(d + ' summary').click();   // they wait closed (tester round 3, m10)
    assert.strictEqual(await page.locator('[data-a=setDoor] .e svg.ic').count(), 3, 'the starting points carry icons');
    await noEmoji(page, 'about me'); await snap(page, 'icons-about-me');
  }
};
