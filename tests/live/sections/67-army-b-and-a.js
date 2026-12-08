/* Live check, section 67 (run by tests/live_check.js): the tester army's other findings for learners B and A
   (docs/ux-two-learners.md). The first phrase of all with «¿Se oye bien?», asked once and both answers in sight (B-8,
   A-17); the favourite book's box with its example whole (B-16); after «Timbrar» a postcard over «Continuar» at 390×664
   (A-8); «Palabras de este tema» with a few words this class says (B-7, A-15); «¿Escuchaste alguna?» only once the words
   were shown (B-9); one duration on home and on the class (B-13, A-19); a «Recuerda» answered once (B-19); «Escucha a
   alguien»'s question in sight once it has played (A-6); «Una conversación» inside its button (A-18). */
'use strict';
const { assert, BASE, open, SET } = require('../helpers');

const WHATSAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
const B_ABOUT = 'guerra, conspiraciones, el ruso que escribe ciencia ficción';
const A_ABOUT = 'Trabajo en marketing digital, me gusta la música clásica y mis gatos. Estoy estudiando para la certificación de AWS, análisis de datos, SQL y Python. Me gusta cocinar, viajar y ver series';
async function inSight(page, sels, where) {
  const off = await page.evaluate(ss => {
    const out = [], nav = document.getElementById('nav'), n = nav && !nav.classList.contains('hidden') ? nav.getBoundingClientRect() : null;
    for (const s of ss) {
      const all = [...document.querySelectorAll(s)].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
      if (!all.length) out.push(s + ' is not there');
      for (const e of all) {
        const bar = [...document.querySelectorAll('#view .fwd')].find(f => getComputedStyle(f).position === 'sticky' && f.getClientRects().length && !f.contains(e));
        const floor = Math.min(n && n.height && n.top > innerHeight / 2 ? n.top : innerHeight, bar ? bar.getBoundingClientRect().top : innerHeight);
        const x = e.getBoundingClientRect(), hit = document.elementFromPoint(x.left + x.width / 2, Math.max(0, Math.min(innerHeight - 1, x.top + Math.min(x.height / 2, 20))));
        if (!(x.top >= -1 && x.bottom <= floor + 1 && hit && (hit === e || e.contains(hit) || hit.contains(e))))
          out.push(`${s} «${(e.innerText || '').trim().slice(0, 24)}» at ${Math.round(x.top)}–${Math.round(x.bottom)}, the screen ending at ${Math.round(floor)}`);
      }
    }
    return out;
  }, sels);
  assert.deepStrictEqual(off, [], where);
}
async function firstRun(page, name, about) {
  await page.goto(BASE + '/');
  await page.locator('#view [data-a=guest]').first().click();
  await page.fill('#obName', name); await page.locator('#obNext').click();
  await page.fill('#obAbout', about); await page.locator('#obNext').click();
  await page.locator('#obNext', { hasText: 'Empezar mi primera clase' }).click();
  await page.locator('#screen').waitFor();
}
const tap = (page, sel) => page.evaluate(s => document.querySelector(s).click(), sel);
// One step on, as the learner answers.
async function step(page, t) {
  if (t === 'ex') { for (let k = 0; k < 40 && !(await page.locator('#next').count()); k++) await page.evaluate(i => { const c = [...document.querySelectorAll('#screen .opt:not([disabled]), #screen .piece:not(.used)')]; c[i % c.length].click(); }, k); await tap(page, '#next'); }
  else if (t === 'phrase' || t === 'talk') await tap(page, '#said');
  else if (t === 'slot') { if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Fundación'); else await tap(page, '#screen [data-a=slotPick]'); await tap(page, '#next'); }
  else if (t === 'tip' || t === 'sound') { if (await page.locator('#screen [data-a=tipPick]').count()) await tap(page, '#screen [data-a=tipPick]'); await tap(page, '#next'); }
  else if (t === 'recall' || t === 'try') { await tap(page, '#screen [data-a=reveal]'); await tap(page, `#screen [data-a=${t}Ans][data-v="1"]`); }
  else if (t === 'confirm') await tap(page, '#confirmYes');
  else if (t === 'gender') await tap(page, '[data-a=gender][data-v=he]');
  else if (t === 'learnerG') await tap(page, '[data-a=learnerG][data-v=he]');
  else if (t === 'ext') await tap(page, '[data-a=ext][data-v="0"]');
  else if (t === 'hunt') await page.locator('#screen .fwd [data-a=next]').click();
  else if (t === 'hear') { await tap(page, '#screen [data-a=hearPick]'); await tap(page, '#next'); }
  else if (t === 'chat') {
    for (let k = 0; k < 200 && !(await page.locator('#chatAll').count()); k++) { if (await page.locator('#screen [data-a=chatPick]:not([disabled])').count()) await page.locator('#screen [data-a=chatPick]:not([disabled])').first().click(); await page.waitForTimeout(120); }
    await tap(page, '#next');
  } else await tap(page, '#screen .fwd .btn-primary:not([disabled])');
  await page.waitForTimeout(50);
}
// On to the first step stop(t) takes (returns its type), or to the end of the class (null).
async function playTo(page, stop) {
  for (let guard = 0; guard < 90; guard++) {
    await page.waitForSelector('#screen, #cdone');
    if (!(await page.locator('#screen').count())) return null;
    const t = await page.locator('#screen').getAttribute('data-t');
    if (await stop(t)) return t;
    await step(page, t);
  }
  throw new Error('the class did not end');
}
const dayAt = (day, n) => { const d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) + n)); return d.toISOString().slice(0, 10); };
// B with the classes given, one a day, the last one yesterday
const learnerB = (today, ids, more) => Object.assign({ v: 2, name: 'Raúl', door: '', about: B_ABOUT, topics: ['reading'], interests: ['history'],
  own: [{ t: 'reading', w: 'Ciencia ficción', b: 0 }, { t: 'row:history', w: 'Guerra', b: 0 }], ownV: 2, avatar: { b: '', w: {} }, set: Object.assign({}, SET, { pace: 3, g: 'he', snd: 1 }),
  vals: { reading: { title: 'Fundación', kind: 'science fiction', often: 'every night', nokind: 'romance novels', feel: 'interesting', why: 'interesting', buddy: 'Pedro', 'pron:buddy': 'he', relation: 'friend', btrait: 'smart' } },
  classes: ids.map((lesson, i) => ({ lesson, date: dayAt(today, i - ids.length), t: 'Clase', n: 3, values: {}, solo: 1 })), ph: {}, log: [], days: ids.length }, more || {});
async function seeded(page, make) {
  await page.goto(BASE + '/');
  await page.locator('#view [data-a=guest], #classCard, #screen, #view .card.warm').first().waitFor();
  const today = await page.evaluate(() => YEApp.today());
  await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, make(today));
  await page.goto(BASE + '/');
  await page.locator('#classCard [data-a=start]').first().waitFor();
  return today;
}
const READING = ['reading-1', 'reading-2', 'my-interest-3', 'reading-4', 'reading-5'];

module.exports = {
  k: 67,
  title: 'tester army, learners B and A: «¿Se oye bien?» in sight and asked once, the book\'s example whole, a postcard after «Timbrar», a few words before a topic, the hunt only once shown, one duration, a «Recuerda» recorded once, «Escucha a alguien» in sight, the log\'s buttons',
  async run(T) {
    // B-8, B-16: B's first class inside WhatsApp at 320×449, the phone's own size
    await T.page.context().close();
    let page = T.page = await open(T.browser, { userAgent: WHATSAPP, width: 320, height: 449 });
    await firstRun(page, 'Raúl', B_ABOUT);
    await playTo(page, t => t === 'phrase');
    await page.locator('#sndAsk').waitFor({ timeout: 3000 }).catch(() => {});
    if (!(await page.locator('#sndAsk').count())) await tap(page, '#screen .speeds [data-m=slow]');
    await page.locator('#sndAsk').waitFor();
    await inSight(page, ['#screen .phrase .en', '#screen .speeds .btn', '#sayInvite', '#said', '#sndAsk button'], 'B\'s first phrase at 320×449');
    await tap(page, '#said');   // on without an answer: heard, never asked again
    assert.strictEqual((await page.evaluate(() => YEApp.user.set.snd)), 1, 'going on counts as heard');
    await playTo(page, async t => { if (t === 'phrase') assert.strictEqual(await page.locator('#sndAsk').count(), 0, 'the sound question is asked once'); return !!(await page.locator('#slotIn').count()); });
    for (const [w, big] of [[320, 2], [320, 0], [390, 0]]) {
      await page.setViewportSize({ width: w, height: w === 390 ? 664 : 449 });
      await page.evaluate(b => { YEApp.user.set.big = b; YEApp.user.set.bigPick = 1; YEApp.render(); }, big);
      const r = await page.evaluate(() => { const f = document.getElementById('slotIn'), cs = getComputedStyle(f), c = document.createElement('canvas').getContext('2d'); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        return { ph: f.placeholder, label: f.getAttribute('aria-label'), fits: c.measureText(f.placeholder).width <= f.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) }; });
      // the example whole («Por ejemplo: Fundación», «Ej.: Fundación» or «Fundación», as the box's width allows)
      assert.ok(/(^|: )Fundación$/.test(r.ph) && r.fits && r.label === 'El título, por ejemplo: Fundación', `the favourite book's box at ${w} px: ${JSON.stringify(r)}`);
    }
    // A-8: the end of the class at 390×664, a postcard after the line: its heading comes over «Continuar»
    await page.evaluate(() => { YEApp.user.set.big = 0; YEApp.render(); });
    await page.fill('#slotIn', 'Fundación'); await tap(page, '#next');
    await playTo(page, () => false);
    await page.locator('#strike').waitFor();
    await page.evaluate(() => { YEApp.user.classes[YEApp.ui.ci].ed = 'pc'; YEApp.save(); YEApp.render(); });
    await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => {}))).then(() => 0));
    await page.locator('#strike').click();
    await page.locator('#cnext').waitFor();
    await page.waitForFunction(() => { const e = document.querySelector('#cdone .postcard.surprise h2'), b = document.querySelector('#cdone .fwd');
      return e && b && e.getBoundingClientRect().bottom <= b.getBoundingClientRect().top + 1; }, null, { timeout: 8000 }).catch(() => {});   // the page has brought it up
    await page.waitForTimeout(400);
    await inSight(page, ['#cdone .postcard.surprise h2', '#cnext'], 'A-8: after «Timbrar» at 390×664 with a postcard');

    // A-17: A's very first phrase at 390×664: «¿Se oye bien?» with both answers over the bar
    await page.context().close();
    page = T.page = await open(T.browser, { userAgent: WHATSAPP, width: 390, height: 664 });
    await firstRun(page, 'Ana', A_ABOUT);
    await playTo(page, t => t === 'phrase');
    await page.locator('#sndAsk').waitFor({ timeout: 3000 }).catch(() => {});
    if (!(await page.locator('#sndAsk').count())) await tap(page, '#screen .speeds [data-m=slow]');   // a phrase that waits for «Lento» (section 24)
    await page.locator('#sndAsk').waitFor();
    await inSight(page, ['#screen .phrase .en', '#screen .speeds .btn', '#sayInvite', '#said', '#sndAsk button'], 'A\'s first phrase at 390×664');

    // B-13, A-19: the review of week 1 (class 6): home and its first screen say the same minutes
    await page.setViewportSize({ width: 375, height: 667 });
    await seeded(page, today => learnerB(today, READING));
    const home = await page.locator('#classCard').innerText();
    assert.match(home, /unos cinco minutos/, 'home: the review of week 1 takes about five minutes');
    await page.locator('#classCard [data-a=start]').first().click();
    await page.locator('#screen[data-t=intro]').waitFor();
    assert.match(await page.locator('#goal').innerText(), /Unos cinco minutos\./, 'the review\'s first screen says the same');

    // B-9: the words to listen for, never shown: no «¿Escuchaste alguna?»; once opened on home, asked
    const hunt = { l: 'reading-5', items: [{ en: 'talk about', es: 'hablar de', say: 'tok a-BAUT' }, { en: 'a big fan', es: 'muy fanático, muy fanática', say: 'a big fan' }] };
    // (two phrases of class 1 due today, for B-19 below)
    await seeded(page, today => learnerB(today, READING.concat('reading-6'), { hunt, ph: { 'reading-1.p1': [dayAt(today, -6), 1, today, 0], 'reading-1.p2': [dayAt(today, -6), 1, today, 0] } }));
    await page.locator('#classCard [data-a=start]').first().click();
    await page.locator('#screen').waitFor();
    assert.notStrictEqual(await page.locator('#screen').getAttribute('data-t'), 'hunt', 'no «¿Escuchaste alguna?» about words never shown');
    await page.locator('.lhead [data-a=quit]').click();
    await page.locator('#moreBtn').click();
    await page.locator('#huntHome summary').click();
    assert.strictEqual(await page.evaluate(() => YEApp.user.hunt.seen), 1, 'opened, the words were shown');
    await page.evaluate(() => { localStorage.removeItem('ye-lesson'); });
    await page.goto(BASE + '/');
    await page.locator('#classCard [data-a=start]').first().click();
    await page.locator('#screen[data-t=hunt]').waitFor();

    // B-19: a «Recuerda» answered, seen again with the class's arrow and answered again: recorded once
    await page.locator('#screen .fwd [data-a=next]').click();
    const t0 = await playTo(page, t => t === 'recall');
    assert.strictEqual(t0, 'recall', 'the class has a «Recuerda»');
    await tap(page, '#screen [data-a=reveal]'); await tap(page, '#screen [data-a=recallAns][data-v="1"]');
    const once = await page.evaluate(() => JSON.stringify(YEApp.user.ph));
    await page.locator('.lhead [data-a=back]').click();
    await page.locator('#screen[data-t=recall]').waitFor();
    await tap(page, '#screen [data-a=reveal]'); await tap(page, '#screen [data-a=recallAns][data-v="1"]');
    assert.strictEqual(await page.evaluate(() => JSON.stringify(YEApp.user.ph)), once, 'the second answer records nothing');

    // B-7, A-15: his first class of «Mi día a día», in week 3: a few words this class says, not 69
    await seeded(page, today => learnerB(today, READING.concat(['reading-6', 'reading-7', 'reading-8', 'reading-9', 'reading-10', 'reading-11', 'reading-12', 'reading-13'])));
    assert.strictEqual(await page.locator('#classCard [data-a=start]').first().getAttribute('data-v'), 'daily-life-14', 'week 3, class 2: «Mi día a día»');
    await page.locator('#classCard [data-a=start]').first().click();
    assert.strictEqual(await playTo(page, t => t === 'words0' || t === 'phrase'), 'words0', 'the earlier words come first');
    const n = await page.locator('#screen .card .line').count();
    assert.ok(n >= 1 && n <= 6, `«Palabras de este tema» lists ${n} words`);
    assert.match(await page.locator('#screen .lead').innerText(), /Hoy vas a oír/, 'they are the words this class says');

    // A-6: «Escucha a alguien» at 390×664: the speeds in sight; once it has played, the question and its answers too
    await page.setViewportSize({ width: 390, height: 664 });
    await page.locator('.lhead [data-a=quit]').click();
    await page.locator('#todayPage').waitFor();
    await page.evaluate(() => { localStorage.removeItem('ye-lesson'); YEApp.A.start({ dataset: { v: 'daily-life-23' } }); });
    assert.strictEqual(await playTo(page, t => t === 'hear'), 'hear', 'daily-life-23 has «Escucha a alguien»');
    await inSight(page, ['#screen [data-a=hearPlay]'], '«Escucha a alguien» as it opens');
    await page.evaluate(() => document.querySelector('#screen [data-a=hearPlay][data-v=normal]').click());
    await page.locator('#screen .speeds .heard').waitFor();
    for (let y = -1, k = 0; k < 12; k++) { const now = await page.evaluate(() => scrollY); if (now === y) break; y = now; await page.waitForTimeout(200); }
    await inSight(page, ['#hearAsk', '#screen [data-a=hearPick]'], '«Escucha a alguien» once it has played');
    assert.match(await page.locator('#hearIntro').innerText(), /Ya la escuchaste/);

    // A-18: «¿Tuviste inglés hoy?»: every kind's words inside its button at 390 and 375 px
    await page.locator('.lhead [data-a=quit]').click();
    await page.evaluate(() => { YEApp.ui.more = true; YEApp.render(); });
    await page.locator('#logCard').waitFor();
    for (const w of [390, 375]) {
      await page.setViewportSize({ width: w, height: 664 });
      const room = await page.evaluate(() => [...document.querySelectorAll('#logCard .logkinds .btn')].map(b => { const r = document.createRange(); r.selectNodeContents(b.querySelector('span:last-child'));
        return Math.round(b.getBoundingClientRect().right - 2 - Math.max(...[...r.getClientRects()].map(x => x.right))); }));
      assert.ok(Math.min(...room) >= 3, `the log's buttons at ${w} px: ${room.join(', ')} px between the words and the border`);
    }
  }
};
