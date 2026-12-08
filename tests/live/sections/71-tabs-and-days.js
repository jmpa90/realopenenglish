/* Live check, section 71 (run by tests/live_check.js against the local server): the same learner in two tabs, and the
   day changing under an open page (tester army, L-1, B-5, A-4, L-4 and L-12).
   Two tabs: a class finished in one is on the other's home as soon as it is shown again, and the other's next save
   keeps it (the profile is numbered at each save, js/pwa-logic.js). Home left open overnight is drawn again for the new
   day when it is shown again or focused, and when the worker brings it to the front for the daily reminder. A class
   left half-way resumes on the same step after midnight, also when a tutor's mark came meanwhile, and a class saved by
   the page before the steps were kept (no 'hu') resumes too. A stamp struck just after midnight is new, not «ya tiene
   su estampilla». */
'use strict';
const { assert, BASE, has, hasNot, open, SET } = require('../helpers');

const DAY = '2026-12-08', NOW = '2026-12-09', NEXT = '2026-12-10';
// B the day after his first class (section 61's), with the words of class 1 to listen for.
const B = () => ({ v: 2, name: 'Raúl', door: 'cero', about: 'guerra', topics: ['reading'], interests: [], ownV: 2,
  set: Object.assign({}, SET, { pace: 3, g: 'he', snd: 1 }), vals: { reading: { title: 'Fundación', kind: 'science fiction' } }, avatar: { b: '', w: {} },
  classes: [{ lesson: 'reading-1', date: DAY, t: 'Los libros y yo', n: 3, values: { title: 'Fundación', kind: 'science fiction' } }],
  hunt: { l: 'reading-1', items: [{ en: 'book', es: 'libro', say: 'buk' }], seen: 1 },   // seen on home: the next class asks (tester B-9)
  ph: { 'reading-1.p1': [DAY, 1, NOW, 0], 'reading-1.p2': [DAY, 1, NOW, 0], 'reading-1.p3': [DAY, 1, NOW, 0] }, log: [{ d: DAY, w: 'lesson' }], days: 1 });
// The day the page believes: kept in this tab's sessionStorage, so a reload keeps it.
const dayScript = d => { try { window.YE_NOW = sessionStorage.getItem('walk-now') || d; } catch (e) { window.YE_NOW = d; } };
const setDay = (page, d) => page.evaluate(x => { sessionStorage.setItem('walk-now', x); window.YE_NOW = x; }, d);
const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('roe-guest-v1')));
const lessonAt = page => page.evaluate(() => JSON.parse(localStorage.getItem('ye-lesson') || 'null'));
const shown = page => page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
const dayShown = async page => (await page.locator('#pageH').innerText()).replace(/\s+/g, ' ');
// One tap on, as B would (the first answer of a question), for n steps or to the end of the class.
async function steps(page, n) {
  for (let k = 0; k < n && (await page.locator('#screen').count()); k++) {
    const t = await page.locator('#screen').getAttribute('data-t'), tap = s => page.locator(s).first().click();
    if (t === 'recall') { await tap('[data-a=reveal]'); await page.getByRole('button', { name: 'Me acordé' }).first().click(); }
    else if (t === 'slot') { if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Fundación'); else await tap('#screen [data-a=slotPick]'); await tap('#next'); }
    else if (t === 'phrase' || t === 'talk') await tap('#said');
    else if (t === 'hunt') await page.getByRole('button', { name: 'Todavía no' }).first().click();
    else if (t === 'tip') { if (await page.locator('#screen [data-a=tipPick]').count()) await tap('#screen [data-a=tipPick]'); await tap('#next'); }
    else if (t === 'ex') { for (let j = 0; j < 40 && !(await page.locator('#next').count()); j++) { const c = page.locator('#screen .opt:not([disabled]), #screen .piece:not(.used)'); await c.nth(j % Math.max(1, await c.count())).click(); } await tap('#next'); }
    else if (t === 'ext') await page.locator('[data-a=ext][data-v="0"]').click();
    else await tap('#screen .fwd .btn-primary:not([disabled])');
    await page.waitForTimeout(40);
  }
}
async function seedB(page, o) {
  await page.goto(BASE + '/');
  await page.evaluate(([p, l]) => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); if (l) localStorage.setItem('ye-lesson', JSON.stringify(l)); }, [(o && o.profile) || B(), (o && o.lesson) || null]);
  await page.goto(BASE + '/'); await page.locator('#view [data-a=start]').first().waitFor();
}

module.exports = {
  k: 71,
  title: 'Two tabs keep each other\'s classes; a page open overnight shows the new day; a class half-way resumes after midnight; a stamp struck after midnight is new',
  async run(T) {
    // ---- Two tabs of the same learner (the link tapped twice) ----
    const page = T.page = await open(T.browser);
    await page.context().addInitScript(dayScript, NOW);
    await seedB(page);
    const tab2 = await page.context().newPage();
    await tab2.goto(BASE + '/'); await tab2.locator('#classCard [data-a=start]').waitFor();
    await tab2.locator('#classCard [data-a=start]').click(); await tab2.waitForSelector('#screen');
    await steps(tab2, 60);
    await tab2.locator('#strike').click(); await tab2.locator('#cnext').waitFor();
    assert.deepStrictEqual((await stored(tab2)).classes.map(c => c.lesson), ['reading-1', 'reading-2'], 'tab 2 finished class 2');
    // tab 1, on home since before: told by the other tab, and shown again
    await page.bringToFront(); await shown(page); await page.waitForTimeout(300);
    has(await page.locator('#view').innerText(), 'Ya puedo decir', 'tab 1 shows the class done in tab 2');
    hasNot(await page.locator('#classCard').innerText().catch(() => ''), 'Tu clase 2', 'tab 1 no longer offers class 2');
    // tab 1 saves something (a moment noted on home): tab 2's class stays
    await page.evaluate(() => { YEApp.user.when = '2026-12-10|en la tarde'; YEApp.save(); });
    const both = await stored(page);
    assert.deepStrictEqual(both.classes.map(c => c.lesson), ['reading-1', 'reading-2'], 'the other tab\'s class is kept');
    assert.strictEqual(both.when, '2026-12-10|en la tarde', 'and this tab\'s change too');
    assert.ok(both.sv > 0, 'each save is numbered');
    // two saves in the same instant, each tab through its own page (no time for the other's word): once both have heard
    // of each other, the class is kept, whichever write the phone kept first
    await Promise.all([
      tab2.evaluate(() => { YEApp.user.classes.push({ lesson: 'pets-1', date: '2026-12-09', t: 'x', n: 3, values: {} }); YEApp.save(); }),
      page.evaluate(() => { YEApp.user.ms.said_it = { d: '2026-12-09' }; YEApp.save(); })]);
    await page.waitForTimeout(800); await shown(page); await shown(tab2); await page.waitForTimeout(400);
    const joined = await stored(page);
    assert.deepStrictEqual(joined.classes.map(c => c.lesson), ['reading-1', 'reading-2', 'pets-1'], 'a class saved in the same instant elsewhere is kept');
    await tab2.close();

    // ---- Home left open overnight (B-5), and brought to the front by the daily reminder (A-4) ----
    await seedB(page);
    await page.locator('#nav [data-a=tab][data-v=hoy]').waitFor();
    has(await dayShown(page), 'Miércoles 9 de diciembre');
    await setDay(page, NEXT);
    await shown(page); await page.waitForTimeout(300);
    has(await dayShown(page), 'Jueves 10 de diciembre', 'shown again on the next day: drawn again');
    await setDay(page, '2026-12-11');
    await page.evaluate(() => window.dispatchEvent(new Event('focus'))); await page.waitForTimeout(300);
    has(await dayShown(page), 'Viernes 11 de diciembre', 'focused on the next day: drawn again');
    await setDay(page, '2026-12-12');
    await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'shown' } }))); await page.waitForTimeout(300);
    const worker = await page.evaluate(() => !!navigator.serviceWorker);
    if (worker) has(await dayShown(page), 'Sábado 12 de diciembre', 'brought to the front by the reminder: drawn again');

    // ---- A class half-way, resumed after midnight (L-4) ----
    await setDay(page, NOW);
    await seedB(page);
    await page.locator('#classCard [data-a=start]').click(); await page.waitForSelector('#screen');
    assert.strictEqual(await page.locator('#screen').getAttribute('data-t'), 'hunt', 'class 2 opens with the words of class 1');
    await steps(page, 6);
    const at = await lessonAt(page), t0 = await page.locator('#screen').getAttribute('data-t');
    assert.strictEqual(at.hu, 1, 'the hunt kept with the class');
    // midnight passes, and a phrase of class 1 is marked meanwhile (the two taps after a talk)
    await setDay(page, NEXT);
    await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('roe-guest-v1')); p.classes[0].self = { how: 'dificil', hard: 2 }; localStorage.setItem('roe-guest-v1', JSON.stringify(p)); });
    await page.goto(BASE + '/');
    await page.getByRole('button', { name: 'Continuar mi clase' }).click(); await page.waitForSelector('#screen');
    const back = await lessonAt(page);
    assert.deepStrictEqual([back.i, back.len, await page.locator('#screen').getAttribute('data-t')], [at.i, at.len, t0], 'the same step of the same class');
    // a class saved by the page before (nothing under 'hu', 'mk', 'tr', 'cf'), picked up after midnight
    await setDay(page, NOW);
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('ye-lesson')); for (const k of ['hu', 'mk', 'tr', 'cf']) delete s[k]; localStorage.setItem('ye-lesson', JSON.stringify(s));
      const p = JSON.parse(localStorage.getItem('roe-guest-v1')); delete p.classes[0].self; localStorage.setItem('roe-guest-v1', JSON.stringify(p)); });
    await setDay(page, NEXT);
    await page.goto(BASE + '/');
    await page.getByRole('button', { name: 'Continuar mi clase' }).click(); await page.waitForSelector('#screen');
    const old = await lessonAt(page);
    assert.deepStrictEqual([old.i, old.len], [at.i, at.len], 'a class saved by the page before resumes on its step');

    // ---- The stamp struck just after midnight (L-12) ----
    await steps(page, 80);
    await page.locator('#strike').waitFor();
    await setDay(page, '2026-12-11');
    await page.locator('#strike').click(); await page.locator('#cnext').waitFor();
    assert.strictEqual(await page.locator('#hadStamp').count(), 0, 'a stamp struck now is new');
    hasNot(await page.locator('#view').innerText(), 'ya tiene su estampilla');
  }
};
