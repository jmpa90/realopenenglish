/* Live check, section 55 (run by tests/live_check.js): tester round 3's layout findings (docs/reviews/round-3.md). B, older,
   no English, opens the link inside WhatsApp on the smallest iPhone (an SE, 375×667) and reads at 200 %: on every key
   screen the way on is on its first screen, inside the screen, above the tabs and above a step's bar, and it is what a
   tap there reaches. The same at the phone's own text size. */
'use strict';
const { assert, BASE, clean, has, open, SET, targets } = require('../helpers');
const { fakeSynth } = require('./24-audio-and-forward');

const WHATSAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
const SE = { width: 375, height: 667 };
const B_ABOUT = 'guerra, conspiraciones, el ruso que escribe ciencia ficción';

/* Plays the class on the screen, as B would, until a step of type `t` (or the end of the class) is on the screen. */
async function playTo(page, t) {
  for (let guard = 0; guard < 80; guard++) {
    await page.waitForSelector('#screen, #cdone');
    if (!(await page.locator('#screen').count())) return null;
    const k = await page.locator('#screen').getAttribute('data-t');
    if (k === t) return k;
    if (k === 'phrase' || k === 'talk') await page.locator('#said').click();
    else if (k === 'confirm') await page.locator('#confirmYes').click();
    else if (k === 'gender') await page.locator('[data-a=gender][data-v=he]').click();
    else if (k === 'learnerG') await page.locator('[data-a=learnerG][data-v=he]').click();
    else if (k === 'slot') {
      if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Fundación');
      else await page.locator('#screen [data-a=slotPick]').first().click();
      await page.locator('#next').click();
    } else if (k === 'ex') {
      for (let n = 0; n < 40 && !(await page.locator('#next').count()); n++) {
        const c = page.locator('#screen .opt:not([disabled]), #screen .piece:not(.used)');
        await c.nth(n % Math.max(1, await c.count())).click();
      }
      await page.locator('#next').click();
    } else if (k === 'tip' || k === 'sound') {
      if (await page.locator('#screen [data-a=tipPick]').count()) await page.locator('#screen [data-a=tipPick]').first().click();
      await page.locator('#next').click();
    } else if (k === 'ext') await page.locator('[data-a=ext][data-v="0"]').click();
    else await page.locator('#screen .fwd .btn-primary:not([disabled])').first().click();
    await page.waitForTimeout(100);
  }
  throw new Error('no step ' + t);
}
/* The element (the first of the selector that shows) is on the first screen: inside it, above the tab bar when the
   tabs show, above a sticky bar it is not part of, and the element a tap at its centre reaches. */
async function onFirstScreen(page, sel, where) {
  const r = await page.evaluate(s => {
    const e = [...document.querySelectorAll(s)].find(x => x.getClientRects().length);
    if (!e) return null;
    const nav = document.getElementById('nav'), n = nav && !nav.classList.contains('hidden') ? nav.getBoundingClientRect() : null;
    const bar = [...document.querySelectorAll('.fwd')].find(f => getComputedStyle(f).position === 'sticky' && f.getClientRects().length && !f.contains(e));
    const floor = Math.min(n && n.height && n.top > innerHeight / 2 ? n.top : innerHeight, bar ? bar.getBoundingClientRect().top : innerHeight);
    const x = e.getBoundingClientRect(), at = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2);
    return { top: Math.round(x.top), bottom: Math.round(x.bottom), floor: Math.round(floor), scrolled: Math.round(scrollY), hit: !!at && (at === e || e.contains(at)) };
  }, sel);
  assert.ok(r, `${where}: no ${sel}`);
  assert.ok(r.top >= 0 && r.bottom <= r.floor + 1 && r.hit, `${where}: ${sel} is not on the first screen (${r.top}–${r.bottom}, the screen ends at ${r.floor}${r.hit ? '' : ', covered'})`);
  return r;
}
/* The headings of the screen go down one level at a time (axe-core's heading-order, a moderate rule the walk does not
   fail on; tester round 3, p4: home's h1 then its class's h3, «Sobre mí»'s h1 then «Mi nombre»'s h3). */
async function headingOrder(page, where) {
  const hs = await page.evaluate(() => [...document.querySelectorAll('#view h1, #view h2, #view h3, #view h4')].filter(h => h.getClientRects().length)
    .map(h => h.tagName[1] + ' ' + h.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)));
  for (let i = 1; i < hs.length; i++) assert.ok(parseInt(hs[i], 10) <= parseInt(hs[i - 1], 10) + 1, `${where}: «${hs[i]}» skips a level after «${hs[i - 1]}» (${hs.join(' / ')})`);
}
// B's profile the morning after his first class: what his first run and class 1 stored (docs/reviews/round-3.md).
const afterClass1 = day => ({ v: 2, name: 'Raúl', door: '', about: 'guerra, conspiraciones, el ruso que escribe ciencia ficción', topics: ['reading'], interests: ['history'],
  own: [{ t: 'reading', w: 'Ciencia ficción', b: 0 }, { t: 'row:history', w: 'Guerra', b: 0 }], ownV: 1, set: Object.assign({}, SET, { pace: 3, g: 'he' }),
  vals: { reading: { title: 'Fundación', kind: 'science fiction' } }, avatar: { b: '', w: {} },
  classes: [{ lesson: 'reading-1', date: day, t: 'Los libros y yo', n: 3, values: { title: 'Fundación', kind: 'science fiction' }, solo: 1 }],
  ph: { 'reading-1.p1': [day, 1, day, 0], 'reading-1.p2': [day, 1, day, 0], 'reading-1.p3': [day, 1, day, 0] }, log: [{ d: day, w: 'lesson' }], days: 1, say: 'reading-1.p2' });

module.exports = {
  k: 55,
  title: 'tester round 3: with large text the way on of every key screen is on the first screen of the smallest iPhone; a stamp\'s English has its Spanish and its sound; headings go down one level at a time',
  async run(T) {
    let page = T.page;
    // M1. Every morning home's way into the class was under the tabs, at any text size: now the class comes before the
    // frame its stamp goes in, its button stays over the tabs until the card scrolls up to it, and its title starts it too.
    for (const font of [200, 0]) {
      await page.context().close(); page = T.page = await open(T.browser, Object.assign({ userAgent: WHATSAPP, font }, SE));
      await page.goto(BASE + '/');
      const yesterday = await page.evaluate(() => YE.addDays(YEApp.today(), -1));
      await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, afterClass1(yesterday));
      await page.goto(BASE + '/');
      await page.locator('#classCard [data-a=start]').waitFor();
      const where = `home the next morning at ${font || 100} %`;
      has(await clean(page, where), 'Tu clase 2');
      await targets(page, where);
      await onFirstScreen(page, '#classCard [data-a=start]', where);
      assert.ok(await page.evaluate(() => document.querySelector('#classCard').compareDocumentPosition(document.querySelector('#todayPage .frame')) & Node.DOCUMENT_POSITION_FOLLOWING),
        where + ': the class comes before the empty frame of its stamp');
      if (!font) await onFirstScreen(page, '#classCard h2 [data-a=titleStart]', where + ', the class title');
    }
    await page.locator('#classCard h2 [data-a=titleStart]').click();
    await page.locator('#screen').waitFor();
    assert.strictEqual((await page.evaluate(() => JSON.parse(localStorage.getItem('ye-lesson')))).id, 'reading-2', 'the class title starts the class');

    // M4. B's first run at 200 %: the landing's button started 191 px under the first screen, and on «Cuéntame qué te
    // gusta» the box to write in was 246 px under the bar. Now the landing's button follows its heading, the box follows
    // the question, and «Atrás» keeps its whole word.
    await page.context().close(); page = T.page = await open(T.browser, Object.assign({ userAgent: WHATSAPP, font: 200 }, SE));
    await page.context().addInitScript(fakeSynth, 'long');
    await page.context().addInitScript(() => { const s = window.speechSynthesis, sp = s.speak.bind(s); window.__said = []; s.speak = u => { window.__said.push(u.text); return sp(u); }; });   // what is said
    await page.goto(BASE + '/');
    await page.locator('#view .hero [data-a=guest]').waitFor();
    let where = 'the landing at 200 %';
    await clean(page, where); await targets(page, where);
    await onFirstScreen(page, '#view [data-a=guest]', where);
    await page.locator('#view [data-a=guest]').first().click();
    await page.locator('#obName').waitFor();
    where = '«¿Cómo te llamas?» at 200 %';
    await clean(page, where);
    for (const s of ['#obName', '#obNext']) await onFirstScreen(page, s, where);
    await page.fill('#obName', 'Raúl'); await page.locator('#obNext').click();
    await page.locator('#obAbout').waitFor();
    where = '«Cuéntame qué te gusta» at 200 %';
    await clean(page, where);
    for (const s of ['#obAbout', '#obNext', '[data-a=obBack]']) await onFirstScreen(page, s, where);
    await page.fill('#obAbout', B_ABOUT); await page.locator('#obNext').click();
    await page.locator('#obNext', { hasText: 'Empezar mi primera clase' }).waitFor();
    where = 'the topics at 200 %';
    await clean(page, where); await targets(page, where);
    await onFirstScreen(page, '#obNext', where);
    assert.deepStrictEqual(await page.locator('.fwd button').evaluateAll(els => els.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.innerText)), [], where + ': a word wider than its button (p1)');
    await page.locator('#obNext').click();

    // M2. Class 1's first phrase at 200 %: «Lento», «Normal» and what to do sat under the bar, and nothing played. Now the
    // phrase plays by itself (the tap that started the class allows sound), the English plays it too, and the two speeds
    // and the line that says what to do are on the first screen, over «Ya la dije».
    await page.locator('#screen[data-t=phrase]').waitFor();
    where = 'class 1, the first phrase, at 200 %';
    await clean(page, where);
    for (const s of ['#said', '#screen .speeds [data-m=slow]', '#screen .speeds [data-m=normal]', '#sayInvite', '#screen .phrase .en']) await onFirstScreen(page, s, where);
    await page.waitForFunction(() => window.__spoken.length >= 2, null, { timeout: 15000 });
    const rates = (await page.evaluate(() => window.__spoken)).map(x => +x.split(' ').pop());
    assert.ok(rates[0] < rates[1], where + ': it played by itself, slow and then normal: ' + rates);
    await page.waitForFunction(() => !document.querySelector('#screen .playing'));
    await page.evaluate(() => { window.__spoken.length = 0; });
    await page.locator('#screen .phrase button.en').click();
    await page.locator('#screen .speeds [data-m=slow].playing').waitFor();
    await page.waitForFunction(() => window.__spoken.length >= 1);
    assert.strictEqual((await page.evaluate(() => window.__spoken))[0].split(' ').pop(), '0.7', where + ': the English, tapped, plays it slowly, as «Lento»');

    // M3. «Conversa» at 200 %: the question took the screen and the answer to give was 491 px under the bar. Now the
    // question's blue line waits under the answer, so the question, its Spanish and the answer are over «Ya la dije».
    assert.strictEqual(await playTo(page, 'talk'), 'talk');
    where = '«Conversa» at 200 %';
    await clean(page, where); await targets(page, where);
    for (const s of ['#said', '#screen .qcard .en', '#screen .qcard .es', '#screen .cue']) await onFirstScreen(page, s, where);

    // m1. The end of class 1 at 200 %: the stamp was half under «Timbrar», and after the tap the page scrolled it away.
    // Now the day, what the stamp is, the stamp and «Timbrar» share the first screen, and the stamp stays in sight
    // when its postmark strikes.
    assert.strictEqual(await playTo(page, 'none'), null);
    await page.locator('#strike').waitFor();
    where = 'the end of class 1 at 200 %';
    await page.waitForTimeout(900);   // the stamp settles into its frame
    await clean(page, where); await targets(page, where);
    for (const s of ['#strike', '#cdone .frame .st', '#cdone .lead']) await onFirstScreen(page, s, where);
    await page.locator('#strike').click();
    await page.locator('#cnext').waitFor();
    await page.waitForTimeout(600);   // the postmark strikes, the line rises and the page has scrolled as far as the stamp allows
    for (const s of ['#cnext', '#cdone .frame .st']) await onFirstScreen(page, s, where + ', struck');
    // B-15 (tester army): once the postmark has landed, the line in his voice comes over «Continuar» with its Spanish,
    // the stamp going up if it must
    await page.waitForFunction(() => { const e = document.querySelector('#sayLine .said-row .es'), b = document.querySelector('#cdone .fwd');
      return e && b && e.getBoundingClientRect().bottom <= b.getBoundingClientRect().top + 1; }, null, { timeout: 8000 }).catch(() => {});   // the page has brought it up
    await page.waitForTimeout(400);   // and stopped there
    for (const s of ['#cnext', '#sayLine .said', '#sayLine .said-row .en', '#sayLine .said-row .es']) await onFirstScreen(page, s, where + ', the line once struck');

    // p10. His stamp's only word was BOOKS, which B cannot read. Its Spanish is now under the stamp, and a tap on the
    // stamp says the English (the phone's voice here: the walk has no recordings). VoiceOver still hears the picture.
    assert.match(await page.locator('#cdone .st-cap .st-word').textContent(), /Books · libros/, where + ': the stamp\'s English with its Spanish');
    assert.match(await page.locator('#cdone .frame .st').getAttribute('aria-label'), /^Estampilla de la semana 1, clase 1, .* con un libro abierto\.$/, where + ': the stamp keeps its label');
    await page.evaluate(() => { window.__said.length = 0; });
    await page.locator('#cdone .frame .st').click();
    await page.waitForFunction(() => window.__said.includes('Books'), null, { timeout: 5000 });

    // m9. After a first talk with the tutor, every class ended on the talk's steps with both ways on three screens down.
    // Now they wait in the page's bar. (B has talked once, as A had.)
    await page.evaluate(() => { YEApp.user.set.gpt = 1; });
    await page.locator('#cnext').click();
    await page.locator('#handoff').waitFor();
    where = 'the talk\'s steps at 200 %';
    await clean(page, where); await targets(page, where);
    for (const s of ['#gptOpen', '#tutorSolo']) await onFirstScreen(page, s, where);
    await page.locator('#tutorSolo').click();
    await page.locator('#classCard').waitFor();
    // p4 and p10 on home after the class: the day's h1, then the cards' h2; the stamp's Spanish under it.
    await headingOrder(page, 'home after class 1 at 200 %');
    assert.match(await page.locator('#todayPage .st-cap .st-word').textContent(), /Books · libros/, 'home after class 1: the stamp\'s English with its Spanish');

    // m10. «Sobre mí» was 11.8 screens for B at 150 %, «Tamaño de la letra» on the eighth. Now the text size comes first,
    // and what is rarely changed waits closed under «Lo que sé de ti» and «Más ajustes».
    await page.locator('#nav [data-a=tab][data-v=yo]').click();
    await page.locator('#settings').waitFor();
    where = '«Sobre mí» at 200 %';
    await clean(page, where); await targets(page, where);
    await onFirstScreen(page, '#settings [data-a=setBig][data-v="0"]', where);
    assert.deepStrictEqual(await page.locator('#knownFacts[open], #moreSettings[open]').count(), 0, where + ': the rare things wait closed');
    await page.locator('#moreSettings summary').click();
    await page.locator('#moreSettings [data-a=setPace][data-v="5"]').click();
    assert.strictEqual(await page.locator('#moreSettings[open] [data-a=setPace][data-v="5"].sel').count(), 1, where + ': «Más ajustes» stays open while a setting in it changes');
    await headingOrder(page, where);

    // p10 in «Mi semana» and on the day's page: the Spanish under the stamp; the small stamp says its word (its title
    // opens the day).
    await page.locator('#nav [data-a=tab][data-v=avance]').click();
    await page.locator('.page.week .wrow .st-word').first().waitFor();
    where = '«Mi semana» at 200 %';
    await clean(page, where); await targets(page, where);
    assert.match(await page.locator('.wrow .st-word').first().textContent(), /Books · libros/, where + ': the stamp\'s English with its Spanish');
    await page.evaluate(() => { window.__said.length = 0; });
    await page.locator('.wrow .stb .st').first().click();
    await page.waitForFunction(() => window.__said.includes('Books'), null, { timeout: 5000 });
    assert.strictEqual(await page.locator('.page.week').count(), 1, where + ': a tap on the stamp says its word and stays on the week');
    await page.locator('.wrow h3 [data-a=bday]').first().click();
    await page.locator('#pageH').waitFor();
    where = 'the day\'s page at 200 %';
    await clean(page, where); await targets(page, where);
    assert.match(await page.locator('#view .st-cap .st-word').first().textContent(), /Books · libros/, where + ': the stamp\'s English with its Spanish');
  }
};
