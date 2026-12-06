/* Live check, section 48 (run by tests/live_check.js): the lesson player as the two real learners met it
   (docs/ux-lesson-player.md). Hernán, older, no English, opens the link inside WhatsApp; Camila, younger, a
   little English, in Safari. On an iPhone 13's screen (390×664 once Safari's bars are drawn): every step shows its
   one way on without scrolling, in the action bar (or, while an answer is still to be chosen, the answers); a phrase plays by itself, slow and then normal, and the button of
   the speed that plays is the one that lights up; nothing listens unless asked, and inside WhatsApp nothing sends
   the learner to another browser; what a tap did is said in the bar and to a screen reader; weeks 1 to 4 have no
   notes on how a word is said; every control a finger taps is at least 48 px. */
'use strict';
const { assert, BASE, clean, firstRun, has, hasNot, more, open, seed, SET, snap, stored } = require('../helpers');
const { fakeSynth } = require('./24-audio-and-forward');

const WHATSAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
const PHONE = { width: 390, height: 664 };

// The step's way on: the bar is on the screen as the step is drawn, and so is each of its buttons (or, after a
// wrong answer, what the bar says about it).
async function barInView(page, where) {
  const r = await page.evaluate(() => {
    const bar = document.querySelector('#screen .fwd, #cdone .fwd');
    if (!bar) return null;
    const parts = [...bar.querySelectorAll('button')].filter(b => b.offsetParent);
    const out = (parts.length ? parts : [...bar.querySelectorAll('.fb')]).map(b => { const x = b.getBoundingClientRect(); const hit = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2);
      return { t: b.innerText.trim(), top: Math.round(x.top), bottom: Math.round(x.bottom), hit: !!hit && (hit === b || b.contains(hit)) }; });
    return { h: innerHeight, out };
  });
  assert.ok(r && r.out.length, where + ': no action bar');
  for (const b of r.out) assert.ok(b.top >= 0 && b.bottom <= r.h + 1 && b.hit, `${where}: «${b.t}» is not on the screen (${b.top}–${b.bottom} of ${r.h})`);
}
// While an answer is still to be chosen the bar's button is off, and the bar waits after the answers instead of
// covering them (a long list, as the other teams of class 4, would hide «Otro» under it): the way on is then the
// answers, and the first of them is on the screen as the step is drawn.
async function answersInView(page, where) {
  const r = await page.evaluate(() => { const a = document.querySelector('#screen .opt, #slotIn'); if (!a) return null; const x = a.getBoundingClientRect(); return { top: Math.round(x.top), bottom: Math.round(x.bottom), h: innerHeight }; });
  assert.ok(r && r.top >= 0 && r.bottom <= r.h, where + ': the first answer is not on the screen: ' + JSON.stringify(r));
}
// Every control a finger taps in the step is at least 48 px both ways (a word to place may be narrower than tall: 48 px wide too).
async function fingers(page, where) {
  const small = await page.evaluate(() => [...document.querySelectorAll('#screen button, #screen summary, .lhead button, #cdone button')]
    .filter(e => e.offsetParent && !e.disabled && getComputedStyle(e).visibility !== 'hidden')
    .map(e => { const x = e.getBoundingClientRect(); return [Math.round(x.width), Math.round(x.height), (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30)]; })
    .filter(([w, h]) => w < 47.5 || h < 47.5));
  assert.deepStrictEqual(small, [], where + ': controls under 48 px');
}
const said = page => page.evaluate(() => (document.getElementById('lessonLive') || {}).textContent || '');
// What a step needs is never under its bar when the step opens: the phrase and its two speeds, the sound question, the
// answer to give and its help, the cue to recall, what was told (a list that goes on, as the new words, may go under).
async function uncovered(page, where) {
  const hidden = await page.evaluate(() => {
    const fwd = document.querySelector('#screen .fwd, #cdone .fwd');
    if (!fwd || getComputedStyle(fwd).position !== 'sticky') return [];
    const top = fwd.getBoundingClientRect().top, H = innerHeight;
    return [...document.querySelectorAll('#screen .pmain .phrase .en, #screen .speeds .btn, #sndAsk, #screen .cue, #screen [data-a=help], #screen .qcard, #screen [data-a=reveal], #confirmList, #slotIn')]
      .filter(e => e.offsetParent && !fwd.contains(e))
      .filter(e => { const r = e.getBoundingClientRect(); return r.top < H - 1 && r.bottom > top + 2; })
      .map(e => (e.innerText || e.id || e.className).replace(/\s+/g, ' ').trim().slice(0, 30));
  });
  assert.deepStrictEqual(hidden, [], where + ': under the bar');
}
// What the two buttons of a phrase light up, in order, while it plays by itself.
const watchSpeeds = page => page.evaluate(() => {
  window.__lit = [];
  const look = () => { const on = document.querySelector('#screen .speeds .playing'); const m = on ? on.dataset.m : ''; if (m && window.__lit[window.__lit.length - 1] !== m) window.__lit.push(m); };
  if (window.__litObs) window.__litObs.disconnect();
  window.__litObs = new MutationObserver(look); window.__litObs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true }); look();
});

// Plays the class on the screen to its end as a learner who knows the phrases: checks every step on the way.
async function walk(page, who, o) {
  const known = {}, seen = [];
  let wrongShown = false;
  for (let guard = 0; guard < 120; guard++) {
    await page.waitForSelector('#screen, #cdone');
    if (!(await page.locator('#screen').count())) break;
    const t = await page.locator('#screen').getAttribute('data-t'), where = `${who} ${t} ${seen.length + 1}`;
    seen.push(t);
    const text = await clean(page, where);
    hasNot(text, 'Safari', where + ': nothing sends the learner to another browser');
    await fingers(page, where);
    if (!['gender', 'learnerG', 'ex', 'tip'].includes(t)) await (await page.locator('#screen .fwd > #next:disabled').count() ? answersInView : barInView)(page, where);
    if (o.uncovered) await uncovered(page, where);
    if (t === 'phrase') {
      const ph = await page.evaluate(() => { const c = document.querySelector('#screen .phrase'); return { en: c.querySelector('.en').innerText.trim(), es: (c.querySelector('.es') || {}).innerText || '' }; });
      known[ph.es.trim()] = ph.en; known[ph.en] = ph.es.trim();
      assert.strictEqual(await page.locator('#screen .speeds [data-m=slow]').innerText(), 'Lento');
      assert.strictEqual(await page.locator('#screen .speeds [data-m=normal]').innerText(), 'Normal');
      assert.strictEqual(await page.locator('#screen [data-m=both], #screen [data-m=read]').count(), 0, 'two listen buttons, one a speed; no third in weeks 1 to 4');
      assert.strictEqual(await page.locator('#jHelp, #zHelp').count(), 0, where + ': no note on how a sound is said in weeks 1 to 4');
      if (o.onPhrase) await o.onPhrase(page, seen.filter(x => x === 'phrase').length);
      await page.locator('#said').click();
    } else if (t === 'ex') {
      // A wrong answer first where one is known: the bar says so, and so does the screen reader's line.
      const cue = (await page.locator('#screen .cue').count()) ? (await page.locator('#screen .cue').innerText()).trim() : '';
      const shown = (await page.locator('#screen .phrase .en').count()) ? (await page.locator('#screen .phrase .en').innerText()).trim() : '';
      const opts = page.locator('#screen .opt'), n = await opts.count(), texts = n ? await opts.allInnerTexts() : [];
      const right = cue ? known[cue] : shown ? known[shown] : null;
      const wrong = right && !(await page.locator('.gapline').count()) ? texts.findIndex(x => x.trim() !== right) : -1;
      if (wrong >= 0) {
        await opts.nth(wrong).click();
        await page.locator('#screen .fwd .fb.soft').waitFor();
        await barInView(page, where + ', after a wrong tap');
        has(await page.locator('#screen .fwd .fb').innerText(), 'Prueba con otra');
        await page.waitForFunction(() => /Prueba con otra/.test(document.getElementById('lessonLive').textContent));
        wrongShown = true;
      }
      for (let k = 0; k < 40 && !(await page.locator('#next').count()); k++) {
        const c = page.locator('#screen .opt:not([disabled]), #screen .piece:not(.used)'), m = await c.count();
        await c.nth(k % Math.max(1, m)).click();
      }
      await barInView(page, where + ', answered');
      has(await page.locator('#screen .fwd .fb.ok').innerText(), '✓ Eso es.');
      await page.locator('#next').click();
    } else if (t === 'tip') {
      if (await page.locator('#screen [data-a=tipPick]').count()) await page.locator('#screen [data-a=tipPick]').first().click();
      await barInView(page, where + ', after the tap');
      await page.locator('#next').click();
    } else if (t === 'talk') {
      // the answer to give is on the first screen, and its English one tap away, said as it appears
      for (const s of ['#screen .cue', '#screen [data-a=help]']) assert.ok(await page.locator(s).evaluate(e => e.getBoundingClientRect().bottom <= document.querySelector('#screen .fwd').getBoundingClientRect().top + 1), where + ': ' + s + ' is above the bar');
      await page.locator('#screen [data-a=help]').click();
      await page.locator('#helpEn').waitFor();
      await page.locator('#said').click();
    } else if (t === 'confirm') await page.locator('#confirmYes').click();
    else if (t === 'slot') { if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Rosa'); else await page.locator('#screen [data-a=slotPick]').first().click(); await barInView(page, where + ', answered'); await page.locator('#next').click(); }
    else if (t === 'gender') await page.locator('[data-a=gender][data-v=she]').click();
    else if (t === 'learnerG') await page.locator(`[data-a=learnerG][data-v=${o.g}]`).click();
    else if (t === 'ext') await page.locator(`[data-a=ext][data-v="${o.ext}"]`).click();
    else if (t === 'hunt') await page.locator('#screen .fwd [data-a=next]').click();
    else if (t === 'intro') await page.locator('#next').click();
    else if (t === 'recall' || t === 'try') { await page.locator('[data-a=reveal]').click(); await barInView(page, where + ', shown'); await page.locator(`[data-a=${t}Ans][data-v="1"]`).click(); }
    else throw new Error('unknown screen ' + t);
  }
  await page.locator('#cdone').waitFor();
  await barInView(page, who + ' end of the class');
  await fingers(page, who + ' end of the class');
  // The class ends on today's page with its stamp (docs/ux-bitacora.md): «Timbrar» strikes the postmark, then the
  // way on is in the bar the same way.
  if (await page.locator('#strike').count()) {
    await page.locator('#strike').click(); await page.locator('#cnext').waitFor();
    await barInView(page, who + ' end of the class, struck'); await fingers(page, who + ' end of the class, struck');
  }
  return { seen, wrongShown };
}

module.exports = {
  k: 48,
  title: 'the lesson player for Hernán in WhatsApp and Camila in Safari: the way on in the bar, the two speeds told apart, nothing listens unless asked, feedback where the eye is',
  async run(T) {
    // Hernán: inside WhatsApp, no English.
    let page = T.page;
    await page.context().close(); page = T.page = await open(T.browser, Object.assign({ userAgent: WHATSAPP, sr: true }, PHONE));
    await page.context().addInitScript(fakeSynth, 'long');
    await firstRun(page, { name: 'Hernán', about: 'me gusta el fútbol, soy del Colo, y mis nietos', stay: true });
    await page.locator('#screen[data-t=phrase]').waitFor();
    await watchSpeeds(page);
    // His first phrase of all opens from his tap on «Empezar mi primera clase», so it plays by itself, slow and then
    // normal, as every later phrase does. (It used to wait for «Lento», and with large text «Lento» was under the bar:
    // tester round 3, M2. The wait is checked below, after a reload, where there is no tap.) Nothing about a microphone
    // or another browser.
    let first = await clean(page, 'hernan first phrase');
    await barInView(page, 'hernan first phrase'); await fingers(page, 'hernan first phrase');
    has(await page.locator('#sayInvite').innerText(), 'Dila en voz alta, como te salga, y toca «Ya la dije».');
    for (const t of ['micrófono', 'Safari', 'Chrome', 'enlace']) hasNot(first, t, 'inside WhatsApp nothing is said about a microphone or another browser');
    assert.strictEqual(await page.locator('[data-a=micOn], [data-a=mic], [data-a=copyLink], #inApp').count(), 0);
    await page.waitForFunction(() => window.__lit.includes('normal'), null, { timeout: 15000 });
    assert.deepStrictEqual(await page.evaluate(() => window.__lit), ['slow', 'normal'], 'his first phrase plays by itself: slow first, then normal');
    await snap(page, 'player-first-phrase');
    // Picked up again after a reload, with no tap on the page since, the phrase waits: nothing plays, and the bar says
    // which button plays it and what to do after.
    await page.reload(); await page.locator('#screen[data-t=phrase]').waitFor();
    first = await clean(page, 'hernan first phrase, after a reload');
    has(await page.locator('#sayInvite').innerText(), 'Toca «Lento» para escucharla. Después dila en voz alta, como te salga, y toca «Ya la dije».');
    await page.waitForTimeout(600);
    assert.strictEqual(await page.locator('#screen .playing').count(), 0, 'nothing plays by itself before a tap on this page');
    // "Lento" plays the slow speed, lit while it plays; then the sound is asked about once, right under the buttons
    await page.locator('#screen .speeds [data-m=slow]').click();
    await page.locator('#screen .speeds [data-m=slow].playing').waitFor();
    assert.strictEqual(await page.locator('#screen .playing').count(), 1, 'only the button that plays is lit');
    await page.locator('#sndAsk').waitFor();
    assert.ok(await page.locator('#sndAsk').evaluate(e => e.getBoundingClientRect().bottom <= document.querySelector('#screen .fwd').getBoundingClientRect().top + 1), 'the sound question is above the bar');
    has(await page.locator('#sndAsk').innerText(), '¿Se oye bien?');
    await page.locator('[data-a=sndOk]').click();
    assert.strictEqual(await page.locator('#sndAsk').count(), 0, 'asked once');
    await page.waitForFunction(() => /Listo/.test(document.getElementById('lessonLive').textContent));
    await page.locator('#screen [data-a=sndHelp]').click();
    has(await page.locator('#noSound').innerText(), 'Sube el volumen');
    assert.strictEqual(await page.locator('#screen [data-a=sndHelp]').getAttribute('aria-expanded'), 'true');
    // The next phrase opens from his tap and plays by itself: the slow button lights, then the normal one.
    await page.evaluate(() => { window.__spoken.length = 0; });
    await page.locator('#said').click();
    await page.locator('#screen[data-t=confirm]').waitFor();
    await page.locator('#confirmYes').click();
    await page.locator('#screen[data-t=phrase]').waitFor();
    await watchSpeeds(page);
    await page.waitForFunction(() => window.__lit.includes('normal'), null, { timeout: 15000 });
    assert.deepStrictEqual(await page.evaluate(() => window.__lit), ['slow', 'normal'], 'slow first, then normal, each on its own button');
    await page.waitForFunction(() => window.__spoken.length >= 2);
    const rates = (await page.evaluate(() => window.__spoken)).map(x => +x.split(' ').pop());
    assert.ok(rates.length === 2 && rates[0] < rates[1], 'the slow speed, then the normal one: ' + rates);
    has(await page.locator('#sayInvite').innerText(), 'Dila en voz alta, como te salga.');
    // A tap on a speed while it plays by itself: only that speed, nothing after it.
    await page.locator('#said').click();
    await page.locator('#screen').waitFor();
    for (let k = 0; k < 8 && (await page.locator('#screen').getAttribute('data-t')) !== 'phrase'; k++) {
      if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Rosa'); else if (await page.locator('#screen [data-a=slotPick]').count()) await page.locator('#screen [data-a=slotPick]').first().click();
      await page.locator('#screen .fwd .btn-primary:not([disabled])').first().click();
      await page.waitForTimeout(150);
    }
    if ((await page.locator('#screen').getAttribute('data-t')) === 'phrase') {
      await page.evaluate(() => { window.__spoken.length = 0; });
      await page.locator('#screen .speeds [data-m=normal]').click();
      await page.waitForTimeout(3000);
      const after = (await page.evaluate(() => window.__spoken)).map(x => +x.split(' ').pop());
      assert.strictEqual(after.length, 1, 'the tap stopped the slow-then-normal: ' + after);
    }
    // The rest of his class, every step checked.
    const b = await walk(page, 'hernan', { g: 'he', ext: '0' });
    assert.ok(b.seen.includes('talk') && b.seen.includes('ex'), b.seen.join(' '));
    await snap(page, 'player-end-hernan');
    await page.context().close();

    // Camila: Safari, a little English, a cat called Luna. Her first phrase comes after a tap (the confirmation), so
    // it plays by itself; the microphone is offered as a small link, never as the way on; "Escucha y repite" has no
    // note on the "j" of "jav" in week 1.
    page = T.page = await open(T.browser, Object.assign({ sr: true, reducedMotion: 'reduce' }, PHONE));
    await page.context().addInitScript(fakeSynth, 'long');
    await firstRun(page, { name: 'Camila', about: 'me encantan los gatos, tengo una gata que se llama Luna', stay: true });
    await page.locator('#screen[data-t=confirm]').waitFor();
    await barInView(page, 'camila confirm');
    await page.locator('#confirmYes').click();
    await page.locator('#screen[data-t=phrase]').waitFor();
    await page.waitForFunction(() => window.__spoken.length >= 1);
    has(await page.locator('#sayInvite').innerText(), 'Dila en voz alta, como te salga, y toca «Ya la dije».');
    await page.locator('#sndAsk').waitFor();
    assert.ok(await page.locator('[data-a=micOn]').count(), 'Safari: the microphone may be tried');
    assert.strictEqual(await page.locator('#screen .fwd [data-a=micOn]').count(), 0, 'the microphone is never in the bar');
    // with "reduce motion" the button that plays is outlined, still: nothing pulses
    assert.ok(await page.locator('#screen .speeds .playing').evaluate(e => parseFloat(getComputedStyle(e).animationDuration) < 0.01), 'nothing pulses');
    await page.locator('[data-a=sndOk]').click();
    const c = await walk(page, 'camila', { g: 'she', ext: '1', onPhrase: async (p, k) => { if (k === 2) has(await p.locator('#screen .phrase .say').innerText(), 'jav'); } });
    assert.ok(c.seen.filter(x => x === 'phrase').length >= 3, c.seen.join(' '));
    assert.ok(b.wrongShown || c.wrongShown, 'a wrong answer was tried at least once');
    await page.context().close();

    // The smallest iPhone (SE, 375×667): Hernán's whole first class again, nothing a step needs under its bar.
    page = T.page = await open(T.browser, { userAgent: WHATSAPP, sr: true, width: 375, height: 667 });
    await page.context().addInitScript(fakeSynth, 'long');
    await firstRun(page, { name: 'Hernán', about: 'me gusta el fútbol, soy del Colo, y mis nietos', stay: true });
    await page.locator('#screen[data-t=phrase]').waitFor();
    const se = await walk(page, 'hernan SE', { g: 'he', ext: '0', uncovered: true });
    assert.ok(se.seen.includes('talk'), se.seen.join(' '));
    await snap(page, 'player-end-se');
    await page.context().close();

    // Large text (149 %, as Hernán's phone) on a small phone: the way on is still on the first screen of each step.
    page = T.page = await open(T.browser, { width: 360, height: 640, font: 149 });
    await firstRun(page, { name: 'Hernán', about: 'me gusta el fútbol, soy del Colo', stay: true });
    await page.locator('#screen[data-t=phrase]').waitFor();
    await barInView(page, 'large text, first phrase');
    // with large text the bar keeps only its buttons (its words go back into the page): never over a quarter of the screen
    assert.ok(await page.evaluate(() => document.querySelector('#screen .fwd').offsetHeight <= innerHeight * 0.25 + 1), 'a small bar with large text');
    // (the first phrase played by itself, from the tap that started the class: tester round 3, M2; it said «Toca «Lento»» before)
    has(await page.locator('#sayInvite').innerText(), 'Dila en voz alta, como te salga');
    await page.locator('#said').click();
    await page.locator('#screen[data-t=confirm]').waitFor();
    await barInView(page, 'large text, confirmation');
    await page.context().close();

    // The spoken class waits on home once his last two answers to it were «Hoy prefiero seguir solo aquí»: answers,
    // not classes. Class 3 ended without the offer (it was waiting on home already); class 4 does not bring it back.
    // And «Recuerda» in week 1 (decision 13): class 3's phrases, learned yesterday, are due; class 1's and 2's,
    // answered «Me acordé» yesterday, wait for their gap, though class 4's own list names class 1's.
    page = T.page = await open(T.browser, Object.assign({ userAgent: WHATSAPP }, PHONE));
    await page.goto(BASE + '/');
    const [d3, d2, d1, d0, n1, n2] = await page.evaluate(() => [-3, -2, -1, 0, 1, 2].map(k => YE.addDays(YEApp.today(), k)));
    const ph = {};
    for (let p = 1; p <= 3; p++) Object.assign(ph, { ['soccer-1.p' + p]: [d3, 2, n1, 0], ['soccer-2.p' + p]: [d2, 2, n1, 0], ['soccer-3.p' + p]: [d1, 1, d0, 0] });
    await seed(page, { v: 2, name: 'Hernán', door: 'cero', about: 'me gusta el fútbol', topics: ['soccer'], interests: [], set: Object.assign({}, SET, { pace: 3 }), avatar: { b: '', w: {} }, ph,
      vals: { soccer: { team: 'Colo-Colo', player: 'Alexis', big: "my team's games", quality: 'exciting', play: 'play on weekends', able: 'can' } },
      classes: [1, 2, 3].map(k => Object.assign({ lesson: 'soccer-' + k, date: [d3, d2, d1][k - 1], values: {}, t: 'Una clase', n: 3 }, k < 3 ? { solo: 1 } : {})) });
    await page.locator('#classCard [data-a=start][data-v="soccer-4"]').click();
    const c4 = await walk(page, 'hernan class 4', { g: 'he', ext: '0' });
    assert.strictEqual(c4.seen.filter(t => t === 'recall').length, 3, 'Recuerda: ' + c4.seen.join(' '));
    const after = (await stored(page)).ph;
    assert.deepStrictEqual([1, 2, 3].map(k => after['soccer-' + k + '.p1'].slice(1, 3)), [[2, n1], [2, n1], [2, n2]], 'Recuerda brought back class 3, not class 1 or 2');
    assert.deepStrictEqual((await stored(page)).rd, [d0, 3], 'three of the day\'s six');
    has(await page.locator('#cnext').innerText(), 'Listo, volver al inicio', 'class 4 ends without the spoken class');
    await page.locator('#cnext').click();
    await more(page);
    assert.strictEqual(await page.locator('#tutorOffer').count(), 1, 'it waits on home, under «Más opciones»');
  }
};
