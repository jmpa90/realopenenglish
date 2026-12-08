/* Live check, section 70 (run by tests/live_check.js against the local server): a tap that lands twice, and the
   questions asked in the page (tester army, L-3, B-1, L-8 and B). B taps twice, 0.1 to 0.5 s apart here (the testers'
   scripts go to 0.6 s). On every main button of his class 2 (reading-2) the second tap does nothing on the screen that
   follows: no other step, no answer he did not choose; nor on «Ver y escuchar», whose answers come in its place, nor
   on «Timbrar», whose «Continuar» comes in its place. A tap after a person's moment on a new screen works at once. The
   first run's «Continuar» never skips the topics. «Dejarla y empezar otra» and «Repetir esta clase» with a class
   half-way ask in the page (no window.confirm, which may never show inside WhatsApp's browser), both answers in sight
   at 320×449 with «Muy grande». With a finger where the device has touch, the mouse elsewhere. The walk's other
   sections tap with the guard off (helpers.js, open): here it is on. */
'use strict';
const { assert, BASE, clean, DEVICE, ENGINE, has, open, SET } = require('../helpers');

const WHATSAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
const DAY = '2026-12-08', NOW = '2026-12-09';
const TOUCH = ENGINE !== 'firefox' && DEVICE !== 'desktop';
// B the day after his first class (section 61's).
const B = () => ({ v: 2, name: 'Raúl', door: 'cero', about: 'guerra, conspiraciones', topics: ['reading'], interests: ['history'], ownV: 2,
  set: Object.assign({}, SET, { pace: 3, g: 'he', snd: 1 }), vals: { reading: { title: 'Fundación', kind: 'science fiction' } }, avatar: { b: '', w: {} },
  classes: [{ lesson: 'reading-1', date: DAY, t: 'Los libros y yo', n: 3, values: { title: 'Fundación', kind: 'science fiction' } }],
  ph: { 'reading-1.p1': [DAY, 1, NOW, 0], 'reading-1.p2': [DAY, 1, NOW, 0], 'reading-1.p3': [DAY, 1, NOW, 0] }, log: [{ d: DAY, w: 'lesson' }], days: 1 });

/* What a second tap could change (the screen, the step, an answer chosen, the class's end), taken in the page at each
   finger down: nothing travels between the two taps, so a busy test machine does not stretch them apart. */
const recorder = () => {
  window.__snap = () => ({ v: ui.view, t: (document.querySelector('#screen') || { dataset: {} }).dataset.t || '', i: (JSON.parse(localStorage.getItem('ye-lesson') || 'null') || {}).i,
    sel: document.querySelectorAll('#view .sel, #view [aria-pressed=true]').length, cs: ui.cs, rit: ui.ritual || '', onb: typeof ob !== 'undefined' && ob ? ob.step : -1 });
  window.__downs = [];
  addEventListener('pointerdown', () => { try { window.__downs.push({ at: performance.now(), s: window.__snap() }); } catch (e) {} }, true);
};
async function page0(T, o) {
  o = o || {};
  const page = T.page = await open(T.browser, Object.assign({ tapGuard: true }, o.size || {}, o.ua ? { userAgent: o.ua } : {}, o.mg ? { phonePx: 23 } : {}));
  await page.context().addInitScript(d => { window.YE_NOW = d; }, NOW);
  await page.context().addInitScript(recorder);
  page.on('dialog', d => { page.__dialogs = (page.__dialogs || 0) + 1; d.dismiss().catch(() => {}); });
  await page.goto(BASE + '/');
  await page.evaluate(([p, l]) => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); if (l) localStorage.setItem('ye-lesson', JSON.stringify(l)); }, [o.profile || B(), o.lesson || null]);
  await page.goto(BASE + '/');
  await page.locator('#view [data-a=start]').first().waitFor();
  return page;
}
const state = page => page.evaluate(() => window.__snap());
const tapAt = (page, x, y) => (TOUCH ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
/* A person's moment on the screen (0.75 s), then two taps `gap` ms apart on the centre of sel. Returns the state before,
   at the second finger down (mid) and after it, and how far apart the two taps came (ms). */
async function twice(page, sel, gap) {
  await page.waitForTimeout(750);
  const el = page.locator(sel).first();
  await el.scrollIntoViewIfNeeded();
  const b = await el.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  const before = await state(page);
  await page.evaluate(() => { window.__downs = []; });
  await tapAt(page, x, y); await page.waitForTimeout(gap); await tapAt(page, x, y);
  await page.waitForTimeout(400);
  const downs = await page.evaluate(() => window.__downs);
  assert.ok(downs.length >= 2, sel + ': two fingers down, ' + downs.length + ' seen');
  const second = downs[downs.length - 1];
  return { before, mid: second.s, ms: Math.round(second.at - downs[0].at), after: await state(page) };
}
// Judged when the two taps came under the page's 0.7 s, with room (a very busy machine may part them more).
let judged = 0;
const same = (r, where) => { if (r.ms >= 650) return; judged++; assert.deepStrictEqual(r.after, r.mid, `${where}: the second tap, ${r.ms} ms after the first, changed the screen that followed`); };
const moved = (r, where) => assert.notDeepStrictEqual(r.mid, r.before, `${where}: the first tap, after a moment on the screen, did nothing`);
const GAPS = [100, 300, 500];   // to 0.5 s here, with room under the page's 0.7 s on a busy test machine (the testers' scripts go to 0.6 s)

module.exports = {
  k: 70,
  title: 'A tap that lands twice changes nothing on the next screen (0.1 to 0.5 s); a question that drops a class half-way is asked in the page',
  async run(T) {
    judged = 0;
    // ---- B's class 2, every main button tapped twice ----
    let page = await page0(T, { ua: WHATSAPP });
    let r = await twice(page, '#classCard [data-a=start]', 150);
    await page.waitForSelector('#screen');
    const first = await state(page);
    assert.deepStrictEqual([first.t, first.i, first.sel], ['intro', 0, 0], 'the class opens on its first step, nothing chosen');
    let n = 0;
    for (let guard = 0; guard < 60 && (await page.locator('#screen').count()); guard++) {
      const t = await page.locator('#screen').getAttribute('data-t'), gap = GAPS[n++ % GAPS.length], where = `${t} (${gap} ms)`;
      if (t === 'recall') {
        r = await twice(page, '[data-a=reveal]', gap);   // «Ver y escuchar», then its two answers in the same bar
        assert.strictEqual(await page.locator('[data-a=recallAns]').count(), 2, where + ': the answers wait for the learner');
        same(r, where + ' «Ver y escuchar»');
        r = await twice(page, '[data-a=recallAns][data-v="1"]', gap);
      } else if (t === 'slot') {
        await page.waitForTimeout(750);
        if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Fundación'); else await page.locator('#screen [data-a=slotPick]').first().click();
        r = await twice(page, '#next', gap);
      } else if (t === 'ex') {
        await page.waitForTimeout(750);
        for (let k = 0; k < 40 && !(await page.locator('#next').count()); k++) {
          const c = page.locator('#screen .opt:not([disabled]), #screen .piece:not(.used)');
          await c.nth(k % Math.max(1, await c.count())).click(); await page.waitForTimeout(750);   // a person reads what the tap said
        }
        r = await twice(page, '#next', gap);
      } else if (t === 'tip') {
        await page.waitForTimeout(750);
        if (await page.locator('#screen [data-a=tipPick]').count()) { await page.locator('#screen [data-a=tipPick]').first().click(); await page.waitForTimeout(750); }
        r = await twice(page, '#next', gap);
      } else if (t === 'phrase' || t === 'talk') r = await twice(page, '#said', gap);
      else if (t === 'intro') r = await twice(page, '#next', gap);
      else if (t === 'ext') r = await twice(page, '[data-a=ext][data-v="0"]', gap);
      else r = await twice(page, '#screen .fwd .btn-primary:not([disabled])', gap);
      moved(r, where); same(r, where);
    }
    // The class's end: «Timbrar», then its «Continuar» in the same place, 30 ms later
    await page.locator('#strike').waitFor();
    r = await twice(page, '#strike', 300);
    moved(r, 'Timbrar'); same(r, 'Timbrar');
    assert.strictEqual(await page.locator('#cnext').count(), 1, 'the struck stamp and «Ya puedo decir» are on the screen');
    r = await twice(page, '#cnext', 500);
    moved(r, '«Continuar» after the stamp'); same(r, '«Continuar» after the stamp');
    assert.ok(judged >= 8, `most double taps came within the page's moment (${judged} judged)`);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('roe-guest-v1')));
    assert.deepStrictEqual(saved.classes.map(c => c.lesson), ['reading-1', 'reading-2'], 'one class recorded');
    assert.ok(!page.__dialogs, 'no window dialog');
    await page.context().close();

    // ---- The first run: «Continuar» tapped twice never skips the topics ----
    page = await open(T.browser, { tapGuard: true, userAgent: WHATSAPP });
    T.page = page;
    await page.context().addInitScript(recorder);
    await page.goto(BASE + '/');
    await page.getByRole('button', { name: 'Empezar ahora' }).first().waitFor();
    await page.waitForTimeout(750); await page.getByRole('button', { name: 'Empezar ahora' }).first().click();
    await page.locator('#obName').waitFor(); await page.waitForTimeout(750); await page.fill('#obName', 'Raúl');
    r = await twice(page, '#obNext', 300); moved(r, 'first run, name'); same(r, 'first run, name');
    await page.locator('#obAbout').waitFor(); await page.fill('#obAbout', 'la historia de la guerra y la ciencia ficción');
    r = await twice(page, '#obNext', 150); moved(r, 'first run, what he likes'); same(r, 'first run, what he likes');
    assert.strictEqual(await page.evaluate(() => ui.view), 'onb', 'the topics found are on the screen, not the class');
    await page.context().close();

    // ---- A class half-way: the questions in the page, at B's smallest size with «Muy grande» ----
    const half = { id: 'reading-2', i: 4, len: 24, known: {}, ext: null, cp: { recall: 0, heard: 0 }, ask: [0, 1, 2, 3], needG: false, pre: {}, conf: [], gq: false, ni: false,
      rv: ['reading-1.p1', 'reading-1.p2', 'reading-1.p3'], did: {}, rc: {}, chat: 0, hu: 0, mk: [], tr: 0, cf: 1 };
    page = await page0(T, { ua: WHATSAPP, size: { width: 320, height: 449 }, mg: true, lesson: half });
    has(await page.locator('#view').innerText(), 'Tienes una clase a medias');
    await page.waitForTimeout(750);
    await page.getByRole('button', { name: 'Dejarla y empezar otra' }).click();
    await page.locator('#askDlg').waitFor();
    const ask = await page.evaluate(() => [...document.querySelectorAll('#askDlg button')].map(b => { const x = b.getBoundingClientRect(); return { t: b.innerText.trim(), in: x.top >= 0 && x.bottom <= innerHeight }; }));
    assert.deepStrictEqual(ask, [{ t: 'No, mantenerla', in: true }, { t: 'Sí, dejarla', in: true }], 'both answers in sight');
    has(await page.locator('#askDlg').innerText(), '¿Dejas la clase que tienes a medias?');
    await clean(page, 'the question in the page, 320×449, «Muy grande»');
    await page.waitForTimeout(750); await page.locator('#askNo').click();
    assert.strictEqual(await page.locator('#askDlg').count(), 0, 'the question goes');
    assert.strictEqual((await page.evaluate(() => JSON.parse(localStorage.getItem('ye-lesson')))).id, 'reading-2', '«No» keeps the class half-way');
    // «Repetir esta clase» in «Mi bitácora» with a class half-way: asked too (L-8)
    await page.waitForTimeout(750); await page.locator('#nav [data-a=tab][data-v=avance]').click();
    await page.waitForTimeout(750); await page.locator('[data-a=bday]').first().click();
    await page.waitForTimeout(750); await page.getByRole('button', { name: 'Repetir esta clase' }).first().click();
    await page.locator('#askDlg').waitFor();
    has(await page.locator('#askDlg').innerText(), 'Tienes una clase a medias');
    await page.waitForTimeout(750); await page.locator('#askNo').click();
    assert.strictEqual(await page.evaluate(() => ui.view), 'avance', '«No» stays on the page of the day');
    assert.strictEqual((await page.evaluate(() => JSON.parse(localStorage.getItem('ye-lesson')))).id, 'reading-2', 'the class half-way is kept');
    await page.waitForTimeout(750); await page.getByRole('button', { name: 'Repetir esta clase' }).first().click();
    await page.locator('#askDlg').waitFor(); await page.waitForTimeout(750); await page.locator('#askYes').click();
    await page.waitForSelector('#screen');
    assert.strictEqual((await page.evaluate(() => JSON.parse(localStorage.getItem('ye-lesson')))).id, 'reading-1', '«Sí» starts the class asked for');
    assert.ok(!page.__dialogs, 'no window dialog');
  }
};
