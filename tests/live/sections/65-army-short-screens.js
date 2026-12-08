/* Live check, section 65 (run by tests/live_check.js): the tester army's layout findings for learner B (docs/ux-two-
   learners.md: older, no English, «Muy grande»), on his class 8 inside WhatsApp, each step drawn afresh at his sizes: home's
   class title over «Empezar mi clase» (B-14) at each hour's greeting, with a name of twelve letters and with an animal, on
   the day with the longest name; «Fíjate»'s question and its answers on the first screen (B-4); the quiz's
   answers as it opens (B-11), and after a wrong tap the answers left and what the tap did, nothing under a bar (B-3);
   every order of the words to put in order with no word under the screen's end (B-6), and after two wrong taps the word
   the page marks in sight; what to do over «Ya la dije» (B-11); «Ver mi frase en inglés» over the bar (B-11); a phone on
   its side (B-12). At A's 390×664 the message of a wrong tap stays in its bar, as before. What the page moves after
   drawing keeps the keyboard's focus («¿No se oye?» at 213×379). */
'use strict';
const { assert, BASE, open, SET, WALK_HOUR } = require('../helpers');

const WHATSAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
// [width, height, text size]: «Muy grande» is 2, the phone's own size 0, «Grande» 1
const S = { zwMg: [320, 449, 2], swMg: [375, 548, 2], zmMg: [320, 568, 2], seMg: [375, 667, 2], pzMg: [250, 445, 2], pzN: [250, 445, 0], zpzN: [213, 379, 0],
  zwN: [320, 449, 0], a664: [390, 664, 0], a664G: [390, 664, 1], landMg: [667, 290, 2], landN: [750, 300, 0] };
const name = s => `${s[0]}×${s[1]}${['', ' «Grande»', ' «Muy grande»'][s[2]]}`;
/* Home's greeting goes with the hour (js/app/home.js): «Buenos días» before 12:00, «Buenas tardes» until 21:00, then
   «Buenas noches», the widest. The walk's own hour is the evening's (helpers.js); here every one is drawn, on the day
   with the longest name, «Miércoles 30 de septiembre». CI's runners are on UTC: from 12:00 UTC «Buenas tardes» had put
   the title 7 px under the bar at 213×379. */
const LONG_DAY = '2026-09-30', HELLO = { 9: 'Buenos días', 15: 'Buenas tardes', 22: 'Buenas noches' };
// B as he is; with a name of twelve letters; and with an animal beside the greeting (he said «Ahora no» at the end of
// week 1, and the page asks once more at the end of week 3)
const PEOPLE = [['Raúl', ''], ['Hermenegildo', ''], ['Raúl', 'owl']];
// The step drawn afresh at a size, as it would open there.
async function at(page, s) {
  await page.setViewportSize({ width: s[0], height: s[1] });
  await page.evaluate(b => { YEApp.user.set.big = b; YEApp.user.set.bigPick = 1; YEApp.render(); }, s[2]);
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}
// Every element of each selector that shows is whole: inside the screen, above the tabs and any bar it is not part of,
// and what a tap at its centre reaches.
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
const dayAt = (day, n) => { const d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) + n)); return d.toISOString().slice(0, 10); };
// B the morning of his class 8 (week 2, class 1: «Hay: There are», a quiz, seven words to put in order, «Conversa»).
const week1 = today => {
  const d = n => dayAt(today, n);
  return { v: 2, name: 'Raúl', door: '', about: 'guerra, conspiraciones, el ruso que escribe ciencia ficción', topics: ['reading'], interests: ['history'],
    own: [{ t: 'reading', w: 'Ciencia ficción', b: 0 }, { t: 'row:history', w: 'Guerra', b: 0 }], ownV: 2, avatar: { b: '', w: {} },
    set: Object.assign({}, SET, { pace: 3, g: 'he', snd: 1, big: 2, bigPick: 1 }),
    vals: { reading: { title: 'Fundación', kind: 'science fiction', often: 'every night', nokind: 'romance novels', feel: 'interesting', why: 'interesting', buddy: 'Pedro', 'pron:buddy': 'he', relation: 'friend', btrait: 'smart' },
      'my-interest': { long: 'for hours', cantwhen: 'at work' } },
    classes: [['reading-1', -7], ['reading-2', -6], ['my-interest-3', -5], ['reading-4', -4], ['reading-5', -3]].map(([lesson, k]) => ({ lesson, date: d(k), t: 'Clase', n: 3, values: {}, solo: 1 }))
      .concat({ lesson: 'reading-6', date: d(-1), t: 'Yo y los libros', n: 6, values: {} }),
    ph: {}, cp: { 6: { d: d(-1), heard: 3, of: 3, recall: 3, rof: 3 } }, log: [], days: 6, whyAt: d(-7) };
};
// Every order of the words to put in order (the page shuffles them): the lowest word's bottom against the screen's end.
const everyOrder = page => page.evaluate(() => {
  const box = document.querySelector('#screen .chips'), ps = [...box.children], n = ps.length, a = ps.map((_, i) => i), c = new Array(n).fill(0);
  let worst = -1e9, order = '';
  const look = () => { a.forEach(i => box.appendChild(ps[i])); const b = Math.max(...ps.map(p => p.getBoundingClientRect().bottom)) - innerHeight; if (b > worst) { worst = b; order = a.map(i => ps[i].innerText).join(' '); } };
  look();
  for (let i = 1; i < n;) { if (c[i] < i) { const k = i % 2 ? c[i] : 0; [a[k], a[i]] = [a[i], a[k]]; look(); c[i]++; i = 1; } else { c[i] = 0; i++; } }   // Heap's algorithm
  ps.forEach(p => box.appendChild(p));
  return { n, worst: Math.round(worst), order };
});

module.exports = {
  k: 65,
  title: 'tester army, learner B: on his short screens home\'s title at every hour, «Fíjate»\'s question, the quiz\'s answers, every order of the words, what a wrong tap leaves and what to do stay on the first screen; a phone on its side',
  async run(T) {
    await T.page.context().close();
    const page = T.page = await open(T.browser, { userAgent: WHATSAPP, width: 320, height: 449 });
    await page.context().addInitScript(d => { window.YE_NOW = d; }, LONG_DAY);
    await page.goto(BASE + '/');
    await page.locator('#view [data-a=guest]').first().waitFor();
    const today = await page.evaluate(() => YEApp.today());
    await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, week1(today));
    await page.goto(BASE + '/');
    await page.locator('#classCard [data-a=start]').waitFor();
    assert.strictEqual(today, LONG_DAY, 'the page\'s day is the one the section asked for');
    // B-14: the class's title over its button, at every hour, whoever he is
    const as = (who, animal, h) => page.evaluate(([n, a, hr]) => { YEApp.user.name = n; YEApp.user.avatar = { b: a, w: {} }; window.YE_HOUR = hr; }, [who, animal, h]);
    for (const [who, animal] of PEOPLE) for (const h of Object.keys(HELLO).map(Number)) {
      await as(who, animal, h);
      for (const s of [S.zwMg, S.swMg, S.zmMg, S.seMg, S.zwN, S.pzN, S.zpzN]) {
        await at(page, s);
        const where = `home at ${name(s)}, «${HELLO[h]}, ${who}»${animal ? ' with an animal' : ''}`;
        assert.strictEqual((await page.locator('.hello .hi').innerText()).trim(), `${HELLO[h]}, ${who}`, `${where}: the hour's greeting`);
        assert.strictEqual(await page.locator('.hello .av').count(), animal ? 1 : 0, `${where}: the animal is there only when he has one`);
        await inSight(page, ['#classCard h2', '#classCard [data-a=start]'], where);
      }
    }
    await as('Raúl', '', WALK_HOUR);
    await at(page, S.zwMg);
    await page.locator('#classCard [data-a=start]').first().click();
    const known = {}, seen = new Set(), types = new Set();
    for (let guard = 0; guard < 80; guard++) {
      await page.waitForSelector('#screen, #cdone');
      if (!(await page.locator('#screen').count())) break;
      let t = await page.locator('#screen').getAttribute('data-t');
      if (t === 'ex') t = (await page.locator('#build').count()) ? 'order' : 'quiz';
      const where = `class 8, «${t}»`, tap = sel => page.evaluate(s => document.querySelector(s).click(), sel);
      types.add(t);
      if (t === 'phrase') {
        const ph = await page.evaluate(() => { const c = document.querySelector('#screen .phrase'); return { en: c.querySelector('.en').innerText.trim(), es: (c.querySelector('.es') || {}).innerText || '' }; });
        known[ph.es.trim()] = ph.en; known[ph.en] = ph.es.trim();
        for (const s of [S.zwMg, S.swMg, S.zwN]) { await at(page, s); await inSight(page, ['#screen .phrase .en', '#screen .speeds .btn', '#sayInvite', '#said'], `${where} at ${name(s)}`); }
        if (!seen.has('land')) {   // B-12: on its side
          seen.add('land');
          for (const s of [S.landN, S.landMg]) { await at(page, s); await inSight(page, ['#screen .phrase .en', '#screen .speeds .btn', '#sayInvite', '#said'], `${where}, the phone on its side at ${name(s)}`); }
        }
        if (!seen.has('keys')) {
          // «¿No se oye?» by keyboard where the page moves it under the speeds after drawing (213×379): the focus stays on it
          seen.add('keys');
          await at(page, S.zpzN);
          for (const shown of [true, false]) {
            await page.locator('#screen [data-a=sndHelp]').focus(); await page.keyboard.press('Enter');
            await page.locator('#noSound').waitFor({ state: shown ? 'visible' : 'detached' });
            assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.dataset.a), 'sndHelp', `${where}: «¿No se oye?» by keyboard at ${name(S.zpzN)} keeps the focus`);
          }
        }
        await at(page, S.zwMg); await tap('#said');
      } else if (t === 'tip') {
        for (const s of [S.zwMg, S.swMg, S.zmMg, S.seMg, S.zwN, S.pzN, S.zpzN, S.a664G]) { await at(page, s); await inSight(page, ['#nAsk', '#screen [data-a=tipPick]'], `${where} at ${name(s)}`); }
        await at(page, S.zwMg); await tap('#screen [data-a=tipPick]'); await tap('#next');
      } else if (t === 'quiz') {
        const first = !seen.has('quiz'); seen.add('quiz');
        if (first) for (const s of [S.zwMg, S.swMg, S.zmMg, S.seMg, S.zwN]) { await at(page, s); await inSight(page, ['#screen .stack > .opt'], `${where}, as it opens at ${name(s)}`); }
        const cue = (await page.locator('#screen .cue').count()) ? (await page.locator('#screen .cue').innerText()).trim() : '';
        const shown = (await page.locator('#screen .phrase .en').count()) ? (await page.locator('#screen .phrase .en').innerText()).trim() : '';
        const right = cue ? known[cue] : shown ? known[shown] : null;
        const wrong = right && first && !(await page.locator('.gapline').count()) ? (await page.locator('#screen .stack > .opt').allInnerTexts()).findIndex(x => x.trim() !== right) : -1;
        if (wrong >= 0) {
          // at A's size the message stays in its bar, as before
          await at(page, S.a664);
          await page.evaluate(i => document.querySelectorAll('#screen .stack > .opt')[i].click(), wrong);
          assert.match(await page.locator('#screen .fwd .fb.soft').innerText(), /Esa no es\. Prueba con otra\./, `${where}: at 390×664 the message of a wrong tap is in the bar`);
          for (const s of [S.zwMg, S.swMg, S.zmMg, S.seMg]) {
            await at(page, s);
            await inSight(page, ['#screen .stack > .opt:not([disabled])', '#screen .fb.soft'], `${where}, after a wrong tap at ${name(s)}`);
          }
          assert.strictEqual(await page.locator('#screen > .lead').isVisible(), false, `${where}: what the tap did takes the place of what to do`);
        }
        await at(page, S.zwMg);
        for (let k = 0; k < 6 && !(await page.locator('#next').count()); k++) await page.evaluate(() => document.querySelector('#screen .stack > .opt:not([disabled])').click());
        await inSight(page, ['#screen .fb.ok', '#next'], `${where}, answered at ${name(S.zwMg)}`);
        await tap('#next');
      } else if (t === 'order') {
        for (const s of [S.zwMg, S.pzMg, S.swMg, S.zmMg, S.seMg, S.pzN, S.zwN]) {
          await at(page, s);
          const r = await everyOrder(page);
          assert.ok(r.worst <= 1, `${where} at ${name(s)}: in one of the ${r.n} words' orders a word ends ${r.worst} px under the screen's end («${r.order}»)`);
        }
        // two wrong taps: the word the page marks, the words left and «Esa va después.» in sight
        await at(page, S.zwMg);
        const target = (known[(await page.locator('#screen .cue').innerText()).trim()] || '').toLowerCase().replace(/[.,!?]/g, '');
        for (let k = 0; k < 2; k++) await page.evaluate(tg => { const ps = [...document.querySelectorAll('#screen .piece:not(.used)')]; const w = ps.find(p => !tg.startsWith(p.innerText.toLowerCase() + ' ') && tg !== p.innerText.toLowerCase()); if (w) w.click(); }, target);
        assert.strictEqual(await page.locator('#screen .piece.hint').count(), 1, `${where}: the page marks the next word after two wrong taps`);
        for (const s of [S.zwMg, S.swMg, S.zmMg, S.seMg]) { await at(page, s); await inSight(page, ['#screen .piece:not(.used)', '#screen .piece.hint', '#screen .fb.soft'], `${where}, after two wrong taps at ${name(s)}`); }
        await at(page, S.zwMg);
        for (let k = 0; k < 40 && !(await page.locator('#next').count()); k++) await page.evaluate(() => (document.querySelector('#screen .piece.hint') || document.querySelector('#screen .piece:not(.used)')).click());
        await inSight(page, ['#screen .fb.ok', '#next'], `${where}, answered at ${name(S.zwMg)}`);
        await tap('#next');
      } else if (t === 'talk') {
        for (const s of [S.zwN, S.zwMg, S.swMg]) { await at(page, s); await inSight(page, ['#screen .tmain .cue', '#screen .help button', '#said'], `${where} at ${name(s)}`); }
        await at(page, S.zwMg); await tap('#said');
      } else if (t === 'slot') { if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Pedro'); else await tap('#screen [data-a=slotPick]'); await tap('#next'); }
      else if (t === 'recall') { await tap('#screen [data-a=reveal]'); await page.locator('#screen [data-a=recallAns][data-v="1"]').click(); }
      else if (t === 'chat') {
        for (let k = 0; k < 200 && !(await page.locator('#chatAll').count()); k++) { if (await page.locator('#screen [data-a=chatPick]:not([disabled])').count()) await page.locator('#screen [data-a=chatPick]:not([disabled])').first().click(); await page.waitForTimeout(150); }
        await tap('#next');
      } else if (t === 'ext') await tap('[data-a=ext][data-v="0"]');
      else if (t === 'gender') await tap('[data-a=gender][data-v=he]');
      else await tap('#screen .fwd .btn-primary:not([disabled])');
      await page.waitForTimeout(60);
    }
    for (const k of ['phrase', 'tip', 'quiz', 'order', 'talk']) assert.ok(types.has(k), `class 8 had a «${k}» step: ${[...types].join(' ')}`);
  }
};
