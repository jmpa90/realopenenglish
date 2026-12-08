/* Live check, section 81 (run by tests/live_check.js): home invites to «Repaso de hoy» (the owner's decision of 8 Dec
   2026: «En el inicio la invito a hacer el repaso del día: 3 frases, un minuto. Las clases no cambian.»). Before the day's
   class there is no invitation: the class comes first, and «Repaso de hoy» waits under «Más opciones» as before. After
   it, under the class: «Repaso de hoy: 3 frases, 1 minuto», one button and «Ahora no», never over the class and whole on
   the screen once scrolled to, at A's 390×664 in WhatsApp and 390×844 in the icon and at B's sizes, at the phone's own
   text size and with «Muy grande». Begun, three due phrases one by one, none of the day's class, within the day's six;
   then done for the day, also after a reload. «Ahora no» puts it off for the day; the next day's class brings it back.
   A day with no class to take (the next week still being written) invites too. */
'use strict';
const { assert, BASE, clean, more, open, SET, stored, targets, WALK_DAY } = require('../helpers');

const WHATSAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
const dayAt = (day, n) => { const d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) + n)); return d.toISOString().slice(0, 10); };
const W12 = Array.from({ length: 12 }, (_, i) => 'soccer-' + (i + 1));
/* A learner of three phrases a class, one class a day (docs/ux-two-learners.md): ids, the last one `last` days from today
   (0: today). The phrases of every class before today are due; a class today took three of the day's six in its
   «Recuerda» (rd), so «Repaso de hoy» has three more. o: what else differs (B: his name, no animal, «Muy grande»). */
function learner(today, ids, last, o) {
  const first = last - ids.length + 1, ph = {};
  const classes = ids.map((lesson, i) => ({ lesson, date: dayAt(today, first + i), t: 'Clase', n: 3, values: {}, solo: 1 }));
  for (const c of classes) for (const p of ['p1', 'p2', 'p3']) ph[c.lesson + '.' + p] = [c.date, 1, dayAt(c.date, 1), 0];
  return Object.assign({ v: 2, name: 'Ana', door: 'otra-vez', about: 'el fútbol', topics: ['soccer'], interests: [], own: [], ownV: 1,
    set: Object.assign({}, SET, { pace: 3, g: 'she', bigPick: 1 }), gates: {}, avatar: { b: 'cat-orange', w: {} },
    vals: { soccer: { team: 'Colo-Colo', player: 'Alexis', big: "my team's games", quality: 'exciting', play: 'play on weekends', able: 'can' } },
    ph, classes, log: classes.map(c => ({ d: c.date, w: 'lesson' })), days: classes.length, whyAt: today, rd: last === 0 ? [today, 3] : [] }, o || {});
}
const B = { name: 'Raúl', avatar: { b: '', w: {} }, set: Object.assign({}, SET, { pace: 3, g: 'he', big: 2, bigPick: 1 }) };
// [width, height, text size]: A's, then B's (walk section 65's: «Muy grande» 2, the phone's own size 0)
const A_SIZES = [[390, 664, 0], [390, 664, 2]], ICON_SIZES = [[390, 844, 0], [390, 844, 2]];
const B_SIZES = [[320, 449, 2], [375, 548, 2], [320, 568, 2], [375, 667, 2], [320, 449, 0], [250, 445, 0], [213, 379, 0]];
const name = s => `${s[0]}×${s[1]}${['', ' «Grande»', ' «Muy grande»'][s[2]]}`;
// The learner on this phone, home drawn and the lessons read (the day's review is made from them: js/app/boot.js).
async function seeded(page, profile, wait) {
  await page.goto(BASE + '/');
  await page.locator('#view [data-a=guest], #classCard').first().waitFor();
  await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, profile);
  await page.goto(BASE + '/');
  await page.locator('#classCard').waitFor();
  if (wait !== false) await page.waitForFunction(() => !!document.querySelector('#rcInvite'), null, { timeout: 15000 });
}
// Home drawn afresh at a size and text size, as it would open there.
async function at(page, s) {
  await page.setViewportSize({ width: s[0], height: s[1] });
  await page.evaluate(b => { YEApp.user.set.big = b; YEApp.user.set.bigPick = 1; YEApp.render(true); }, s[2]);
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}
/* Under the class: after its card in the page and below it on the screen, and the class where it was without it. Scrolled
   to the top of the screen, its heading, its button and «Ahora no» are whole together, above the tabs, and what a tap at
   their centre reaches. */
async function underTheClass(page, where) {
  const r = await page.evaluate(() => {
    const card = document.querySelector('#classCard'), inv = document.querySelector('#rcInvite'), h2 = () => card.querySelector('h2').getBoundingClientRect().top;
    if (!card || !inv) return { card: !!card, invite: !!inv };
    const with_ = h2(); inv.style.display = 'none'; const without = h2(); inv.style.display = '';
    return { card: true, invite: true, after: !!(card.compareDocumentPosition(inv) & Node.DOCUMENT_POSITION_FOLLOWING),
      below: inv.getBoundingClientRect().top >= card.getBoundingClientRect().bottom - 1, moved: Math.round(without - with_) };
  });
  assert.deepStrictEqual(r, { card: true, invite: true, after: true, below: true, moved: 0 }, `${where}: «Repaso de hoy» under the class, never moving it`);
  await page.evaluate(() => window.scrollBy(0, document.querySelector('#rcInvite').getBoundingClientRect().top - 8));
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const off = await page.evaluate(() => {
    const nav = document.getElementById('nav'), n = nav && !nav.classList.contains('hidden') ? nav.getBoundingClientRect() : null;
    const floor = n && n.height && n.top > innerHeight / 2 ? n.top : innerHeight, out = [];
    for (const s of ['#rcInvite h2', '#rcInvite [data-a=rcGo]', '#rcInvite [data-a=rcNo]']) {
      const e = document.querySelector(s), x = e.getBoundingClientRect(), hit = document.elementFromPoint(x.left + x.width / 2, x.top + Math.min(x.height / 2, 20));
      if (!(x.top >= -1 && x.bottom <= floor + 1 && hit && (hit === e || e.contains(hit)))) out.push(`${s} at ${Math.round(x.top)}–${Math.round(x.bottom)}, the screen ending at ${Math.round(floor)}`);
    }
    return out;
  });
  assert.deepStrictEqual(off, [], `${where}: the invitation whole on the screen`);
}
const ICON = () => {
  Object.defineProperty(navigator, 'standalone', { configurable: true, get: () => true });
  const mm = window.matchMedia.bind(window);
  window.matchMedia = q => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} } : mm(q));
};

module.exports = {
  k: 81,
  title: '«Repaso de hoy» on home: after the day\'s class or on a day without one, under the class at A\'s and B\'s sizes; three due phrases, once a day; «Ahora no» until the next day',
  async run(T) {
    const today = WALK_DAY;
    // Before the day's class: the class first, nothing under it; «Repaso de hoy» under «Más opciones» as before.
    await T.page.context().close();
    let page = T.page = await open(T.browser, { userAgent: WHATSAPP, width: 390, height: 664 });
    await seeded(page, learner(today, W12.slice(0, 6), -1), false);
    await page.waitForTimeout(800);   // the lessons read: nothing comes in under the class
    assert.strictEqual(await page.locator('#rcInvite').count(), 0, 'a class waits: no invitation');
    await more(page);
    await page.locator('#moreOpts #recallCard').waitFor();
    assert.match(await page.locator('#moreOpts #recallCard').innerText(), /Repaso de hoy · 1 de 3/);

    // After the day's class, at A's size in WhatsApp: under the class, with the words the owner chose.
    await seeded(page, learner(today, W12.slice(0, 7), 0));
    const inv = (await page.locator('#rcInvite').innerText()).replace(/\s+/g, ' ').trim();
    assert.strictEqual(inv, 'Repaso de hoy: 3 frases, 1 minuto Empezar el repaso Ahora no');
    assert.strictEqual(await page.locator('#rcInvite button').count(), 2, 'one button and «Ahora no»');
    await clean(page, 'home with «Repaso de hoy»'); await targets(page, 'home with «Repaso de hoy»');
    await more(page);
    assert.strictEqual(await page.locator('#recallCard').count(), 0, 'not under «Más opciones» too');
    await page.locator('#moreBtn').click();
    for (const s of A_SIZES) { await at(page, s); await underTheClass(page, `A at ${name(s)}`); }
    // B's sizes, his own text size and «Muy grande», without an animal
    await seeded(page, learner(today, W12.slice(0, 7), 0, B));
    for (const s of B_SIZES) { await at(page, s); await underTheClass(page, `B at ${name(s)}`); }
    await at(page, B_SIZES[0]); await clean(page, 'home with «Repaso de hoy», B'); await targets(page, 'home with «Repaso de hoy», B');

    // Begun: three of her due phrases, none of the day's class, one by one; done for the day, also after a reload.
    await seeded(page, learner(today, W12.slice(0, 7), 0));
    await at(page, A_SIZES[0]);
    await page.locator('#rcInvite [data-a=rcGo]').click();
    await page.locator('#recallCard .step').waitFor();
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.matches('#recallCard .step')), true, 'the focus on the first step');
    const asked = [];
    for (let i = 1; i <= 3; i++) {
      assert.strictEqual((await page.locator('#recallCard .step').innerText()).trim(), `Repaso de hoy · ${i} de 3`);
      asked.push((await page.locator('#recallCard .cue').innerText()).trim());
      await page.locator('#recallCard [data-a=rcShow]').click();
      await page.locator('#recallCard [data-a=rcAns][data-v="1"]').click();
    }
    assert.match((await page.locator('#recallCard').innerText()).replace(/\s+/g, ' '), /Repaso de hoy: listo\. Repasaste 3 frases\. Cuenta como tu inglés de hoy\./);
    let p = await stored(page);
    const answered = Object.keys(p.ph).filter(k => p.ph[k][1] === 2);
    assert.strictEqual(answered.length, 3, 'three phrases answered: ' + answered.join(' '));
    assert.ok(answered.every(k => !k.startsWith('soccer-7.')), 'none of the day\'s class: ' + answered.join(' '));
    assert.deepStrictEqual([p.rc, p.rd], [today, [today, 6]], 'done today, within the day\'s six');
    assert.strictEqual(new Set(asked).size, 3, 'three different phrases: ' + asked.join(' | '));
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor(); await page.waitForTimeout(800);
    assert.strictEqual(await page.locator('#rcInvite, #recallCard').count(), 0, 'done: gone for the day');

    // «Ahora no»: gone for the day, also after a reload; the next day's class brings it back.
    await seeded(page, learner(today, W12.slice(0, 7), 0));
    await page.locator('#rcInvite [data-a=rcNo]').click();
    assert.strictEqual(await page.locator('#rcInvite').count(), 0);
    assert.strictEqual((await stored(page)).rcNo, today);
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor(); await page.waitForTimeout(800);
    assert.strictEqual(await page.locator('#rcInvite').count(), 0, '«Ahora no»: not again today');
    const next = dayAt(today, 1);
    p = await stored(page);
    p.classes.push({ lesson: 'soccer-8', date: next, t: 'Clase', n: 3, values: {}, solo: 1 }); p.log.push({ d: next, w: 'lesson' }); p.rd = [next, 3];
    await page.evaluate(x => localStorage.setItem('roe-guest-v1', JSON.stringify(x)), p);
    await page.context().addInitScript(d => { window.YE_NOW = d; }, next);
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    await page.locator('#rcInvite').waitFor();
    await page.context().close();

    // In the icon, at A's 390×844.
    page = T.page = await open(T.browser, { width: 390, height: 844 });
    await page.context().addInitScript(ICON);
    await seeded(page, learner(today, W12.slice(0, 7), 0));
    for (const s of ICON_SIZES) { await at(page, s); await underTheClass(page, `A in the icon at ${name(s)}`); }
    await page.context().close();

    // A day with no class to take: week 3 is still being written, and her two weeks are done.
    page = T.page = await open(T.browser, { userAgent: WHATSAPP, width: 390, height: 664 });
    await page.context().route('**/content/index.json*', async route => {
      const r = await route.fetch(), index = await r.json();
      for (const t of Object.keys(index.lessons)) index.lessons[t] = index.lessons[t].filter(n => n < 13 || n > 16);
      await route.fulfill({ response: r, json: index });
    });
    await seeded(page, learner(today, W12, -1));
    assert.match(await page.locator('#classCard h2').innerText(), /Tu próxima semana se está escribiendo/);
    await underTheClass(page, 'no class to take');
    await more(page);
    assert.strictEqual(await page.locator('#recallCard').count(), 0, 'not under «Más opciones» too');
  }
};
