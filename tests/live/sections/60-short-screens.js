/* Live check, section 60 (run by tests/live_check.js): tester round 4's layout findings (docs/reviews/round-4.md, M2,
   M3, m1, p7) on the short screens B reaches on his iPhone: Display Zoom inside a browser's bars (320×449) at the phone's
   own text size and with «Muy grande», and Safari's page zoom at 150 % with «Muy grande» (the 250×445 page it makes).
   B (docs/ux-two-learners.md) opens the link inside WhatsApp. In his class 1 and class 2, on the first screen and above
   the step's bar: in «Escucha y repite» the English (it plays when tapped), «Lento», «Normal», what to do and «Ya la
   dije»; in «Conversa» the English question with its listen button, what to answer, «Ver mi frase en inglés» and «Ya la
   dije». At the end of a class «Timbrar» covers none of the stamp, and once it is struck a special edition's line, or
   «Te llegó una postal» with the top of its card, comes before «Ya puedo decir» and in sight over «Continuar». The
   share sheet keeps its picture and its actions on the screen, the focus on one of them. After «Guardar la postal en mi
   bitácora», «Continuar» is in sight. «Muy grande» is the phone's own text size (section 58); the page zoom is the
   same page made narrower. After round 4 (its follow-ups): the same at both text sizes on an SE inside WhatsApp's bars
   (375×548) and at 250×445, each step drawn afresh at each size; the quiz's last answer on the first screen; and in
   «Recuerda», once «Ver y escuchar» is tapped, the English in sight over the bar, the page still when it already was. */
'use strict';
const { assert, BASE, open, SET } = require('../helpers');

const WHATSAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
const B_ABOUT = 'guerra, conspiraciones, el ruso que escribe ciencia ficción';
const BARS = { width: 320, height: 449 }, SE_BARS = { width: 375, height: 548 }, PAGE_ZOOM = { width: 250, height: 445 };
const STEP = {
  phrase: ['#screen .phrase .en', '#screen .speeds [data-m=slow]', '#screen .speeds [data-m=normal]', '#sayInvite', '#said'],
  talk: ['#screen .qcard .en', '#screen .qrow .play', '#screen .tmain .cue', '#screen .help button', '#said'],
  quiz: ['#screen .stack > .opt:last-child'],   // the last answer; the others are over it
};

/* Each selector's first element that shows is whole on the first screen: inside it, above the tabs when they show,
   above a sticky bar it is not part of, and what a tap at its centre reaches. */
async function inSight(page, sels, where) {
  const off = await page.evaluate(ss => ss.map(s => {
    const e = [...document.querySelectorAll(s)].find(x => x.getClientRects().length);
    if (!e) return s + ' is not there';
    const nav = document.getElementById('nav'), n = nav && !nav.classList.contains('hidden') ? nav.getBoundingClientRect() : null;
    const bar = [...document.querySelectorAll('.fwd')].find(f => getComputedStyle(f).position === 'sticky' && f.getClientRects().length && !f.contains(e));
    const floor = Math.min(n && n.height && n.top > innerHeight / 2 ? n.top : innerHeight, bar ? bar.getBoundingClientRect().top : innerHeight);
    const x = e.getBoundingClientRect(), at = document.elementFromPoint(x.left + x.width / 2, x.top + Math.min(x.height / 2, 20));
    return x.top >= -1 && x.bottom <= floor + 1 && !!at && (at === e || e.contains(at)) ? '' : `${s} at ${Math.round(x.top)}–${Math.round(x.bottom)}, the screen ending at ${Math.round(floor)}`;
  }).filter(Boolean), sels);
  assert.deepStrictEqual(off, [], where + ': off the first screen');
}
// What every size checks on a step, the step on the screen drawn afresh at each of them, as it opens there.
async function step(page, sizes, where) {
  let t = await page.locator('#screen').getAttribute('data-t');
  if (t === 'ex') t = (await page.locator('#build').count()) ? 'build' : 'quiz';
  if (!STEP[t]) return;
  for (const [what, size] of sizes) {
    await page.setViewportSize(size);
    await page.evaluate(() => YEApp.render());
    await inSight(page, STEP[t], `${where}, «${t}» ${what}`);
  }
}
/* «Ver y escuchar» (tester round 4, a follow-up): the English it shows ends in sight over the bar, the page moving only
   when it was not in sight (measured at the tap, before the page's next frame). */
async function reveal(page, where) {
  const was = await page.evaluate(() => {
    const y = scrollY;
    document.querySelector('#screen [data-a=reveal]').click();
    const en = document.querySelector('#screen .card.phrase .en'), bar = document.querySelector('#screen .fwd');
    return { y, under: en.getBoundingClientRect().bottom > bar.getBoundingClientRect().top + 1, at: `${innerWidth}×${innerHeight}` };
  });
  for (let y = -1, n = 0; n < 12; n++) { const now = await page.evaluate(() => scrollY); if (now === y) break; y = now; await page.waitForTimeout(150); }
  await inSight(page, ['#screen .card.phrase .en'], `${where}, «Recuerda» shown at ${was.at}`);
  if (!was.under) assert.strictEqual(await page.evaluate(() => scrollY), was.y, `${where}, «Recuerda» shown at ${was.at}: the page moved with the English in sight`);
}
// One tap on, as B would answer (he is «él»).
async function next(page, t, where) {
  const tap = s => page.locator(s).first().click();
  if (t === 'phrase' || t === 'talk') return tap('#said');
  if (t === 'slot') { if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Fundación'); else await tap('#screen [data-a=slotPick]'); return tap('#next'); }
  if (t === 'ex') {
    for (let n = 0; n < 40 && !(await page.locator('#next').count()); n++) { const c = page.locator('#screen .opt:not([disabled]), #screen .piece:not(.used)'); await c.nth(n % Math.max(1, await c.count())).click(); }
    return tap('#next');
  }
  if (t === 'tip' || t === 'sound') { if (await page.locator('#screen [data-a=tipPick]').count()) await tap('#screen [data-a=tipPick]'); return tap('#next'); }
  if (t === 'confirm') return tap('#confirmYes');
  if (t === 'gender') return tap('[data-a=gender][data-v=he]');
  if (t === 'learnerG') return tap('[data-a=learnerG][data-v=he]');
  if (t === 'ext') return tap('[data-a=ext][data-v="0"]');
  if (t === 'hunt') return page.getByRole('button', { name: 'Todavía no' }).first().click();
  if (t === 'intro') return page.getByRole('button', { name: 'Empezar', exact: true }).first().click();
  if (t === 'recall' || t === 'try') { await reveal(page, where); return page.getByRole('button', { name: t === 'try' ? 'Todavía no' : 'Me acordé' }).first().click(); }
  return tap('#screen .fwd .btn-primary:not([disabled])');
}
// Plays the class on the screen to its end, checking every phrase, question and quiz at each size.
async function play(page, sizes, where) {
  for (let guard = 0; guard < 80; guard++) {
    await page.waitForSelector('#screen, #cdone');
    if (!(await page.locator('#screen').count())) return;
    await step(page, sizes, where);
    await next(page, await page.locator('#screen').getAttribute('data-t'), where);
    await page.waitForTimeout(60);
  }
  throw new Error(where + ': the class did not end');
}
/* The end of the class, at each size before the tap; then, at the first size, the stamp struck with an edition or a
   postcard (ed, given to the class as it ends): its line, or «Te llegó una postal» and the card's heading, come before
   «Ya puedo decir», in sight over «Continuar». */
async function ritual(page, sizes, ed, where) {
  await page.locator('#strike').waitFor();
  await page.evaluate(ed => { YEApp.user.classes[YEApp.ui.ci].ed = ed; YEApp.save(); }, ed);
  await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => {}))).then(() => 0));   // the stamp settles
  for (const [what, size] of sizes.slice().reverse()) {
    await page.setViewportSize(size);
    await page.evaluate(() => YEApp.render());   // drawn at this size, as it would open there
    await inSight(page, ['#cdone .frame', '#strike'], `${where}, before «Timbrar» ${what}`);
  }
  await page.locator('#strike').click();
  await page.locator('#cnext').waitFor();
  // the edition shows on the stamp, then its line comes into sight: the page still once it has scrolled there
  await page.waitForTimeout(1300);
  for (let y = -1, n = 0; n < 12; n++) { const now = await page.evaluate(() => scrollY); if (now === y) break; y = now; await page.waitForTimeout(250); }
  const first = ed === 'pc' ? '#cdone .pc-note' : '#cdone .ed-note', said = '#sayLine .said';
  assert.ok(await page.evaluate(([a, b]) => document.querySelector(a).getBoundingClientRect().bottom <= document.querySelector(b).getBoundingClientRect().top, [first, said]),
    `${where}: ${first} before «Ya puedo decir»`);
  await inSight(page, ed === 'pc' ? [first, '#cdone .postcard.surprise h2', '#cnext'] : [first, '#cnext'], `${where}, struck ${sizes[0][0]}`);
}
// Home after the class: «Compartir esta página» opens the sheet with its picture and its actions on the screen.
async function share(page, sizes, where) {
  for (let i = 0; i < 6 && !(await page.locator('#todayPage').count()); i++) {
    if (await page.locator('#tutorSolo').count()) await page.locator('#tutorSolo').first().click(); else await page.locator('#cnext').first().click();
    await page.waitForTimeout(400);
  }
  await page.locator('#todayPage [data-a=share]').click();
  await page.locator('#shareImg[src]').waitFor();
  for (const [what, size] of sizes) {
    await page.setViewportSize(size);
    const r = await page.evaluate(() => {
      const d = document.getElementById('shareDlg'), act = [...d.querySelectorAll('#shareGo, #shareSave')].find(b => !b.hidden && b.closest('.share-acts'));
      const box = e => { const x = e.getBoundingClientRect(); return x.top >= 0 && x.bottom <= innerHeight + 1 && x.height > 0; }, a = document.activeElement;
      return { action: !!act && box(act), close: box(document.getElementById('shareClose')), picture: Math.round(document.getElementById('shareImg').getBoundingClientRect().height),
        pictureIn: box(document.getElementById('shareImg')), focus: !!a && d.contains(a) && a.matches('button, a') && box(a) };
    });
    assert.deepStrictEqual(r, Object.assign({}, r, { action: true, close: true, pictureIn: true, focus: true }), `${where}, the share sheet ${what}: ${JSON.stringify(r)}`);
    assert.ok(r.picture >= 80, `${where}, the share sheet ${what}: the picture is ${r.picture} px high`);
  }
  await page.locator('#shareClose').click();
}
// B the morning after his first class, back from a first talk with the tutor: the postcard, pinned.
const afterTalk = day => ({ v: 2, name: 'Raúl', door: 'cero', about: B_ABOUT, topics: ['reading'], interests: ['history'], own: [{ t: 'reading', w: 'Ciencia ficción', b: 0 }, { t: 'row:history', w: 'Guerra', b: 0 }], ownV: 1,
  set: Object.assign({}, SET, { pace: 3, g: 'he', gpt: 1, snd: 1 }), vals: { reading: { title: 'Fundación', kind: 'science fiction' } }, avatar: { b: '', w: {} },
  classes: [{ lesson: 'reading-1', date: day, t: 'Los libros y yo', n: 3, values: { title: 'Fundación', kind: 'science fiction' }, w: 1 }],
  ph: { 'reading-1.p1': [day, 1, day, 0], 'reading-1.p2': [day, 1, day, 0], 'reading-1.p3': [day, 1, day, 0] }, log: [{ d: day, w: 'lesson' }], days: 1 });

module.exports = {
  k: 60,
  title: 'tester round 4: on B\'s short screens (Display Zoom in a browser\'s bars, an SE in WhatsApp\'s, page zoom) his class, its end, the share sheet and the postcard keep their way on in sight',
  async run(T) {
    // At the phone's own text size, each step at 320×449, 375×548 and 250×445: class 1 ending with an edition, class 2
    // the next day ending with a postcard. With «Muy grande» (the phone's text size), the same sizes: class 1 ending with
    // a postcard, class 2 with an edition. «Ver y escuchar» is tapped at 250×445, the last size.
    for (const [mg, ed1, ed2] of [[false, 'r7:reading-1.p2', 'pc'], [true, 'pc', 'r7:reading-1.p2']]) {
      const with_ = mg ? ' with «Muy grande»' : '';
      const sizes = [['at 320×449' + with_, BARS], ['at 375×548' + with_, SE_BARS], ['at 250×445' + with_, PAGE_ZOOM]];
      await T.page.context().close();
      const page = T.page = await open(T.browser, Object.assign({ userAgent: WHATSAPP }, BARS, mg ? { phonePx: 23 } : {}));
      await page.goto(BASE + '/');
      await page.locator('#view .hero [data-a=guest]').waitFor();
      assert.strictEqual(await page.evaluate(() => document.documentElement.className), mg ? 'big2' : 'big0', 'the text size');
      await page.locator('#view [data-a=guest]').first().click();
      await page.fill('#obName', 'Raúl'); await page.locator('#obNext').click();
      await page.fill('#obAbout', B_ABOUT); await page.locator('#obNext').click();
      await page.locator('#obNext', { hasText: 'Empezar mi primera clase' }).click();
      await play(page, sizes, 'class 1');
      await ritual(page, sizes, ed1, 'the end of class 1');
      await page.setViewportSize(BARS);
      await share(page, sizes, 'home after class 1');
      const tomorrow = await page.evaluate(() => YE.addDays(YEApp.today(), 1));
      await page.context().addInitScript(d => { window.YE_NOW = d; }, tomorrow);
      await page.goto(BASE + '/');
      await page.locator('#classCard [data-a=start]').first().click();
      await play(page, sizes, 'class 2');
      await ritual(page, sizes, ed2, 'the end of class 2');
    }
    // p7: after «Guardar la postal en mi bitácora» on home, «Continuar» was under the tabs (34 px on an iPhone 13).
    const page = T.page;
    await page.setViewportSize(BARS);
    await page.goto(BASE + '/');
    const day = await page.evaluate(() => YEApp.today());
    await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, afterTalk(day));
    await page.goto(BASE + '/');
    await page.locator('#handoffWait [data-a=twoHow]').nth(1).click();
    await page.locator('#handoffWait [data-a=twoHard]').nth(1).click();
    await inSight(page, ['#pin'], 'the postcard on home');
    await page.locator('#pin').click();
    await page.locator('#doneNext').waitFor();
    for (const size of [BARS, { width: 390, height: 664 }]) {
      await page.setViewportSize(size);
      await inSight(page, ['#doneNext'], `the postcard pinned on home at ${size.width}×${size.height}`);
    }
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'doneNext', 'the focus on «Continuar»');
  }
};
