/* Live check, section 24 (run by tests/live_check.js): nobody gets stuck on a listen or say step, and a listen
   button always answers (a first learner on an iPhone, inside WhatsApp's browser, got stuck on both). */
'use strict';
const { assert, clean, firstRun, forwardInView, has, open } = require('../helpers');

// A phone's speech synthesis, replaced by one that behaves as `kind` says.
const fakeSynth = kind => {
  window.__spoken = [];
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  const voices = kind === 'noVoices' ? [] : kind === 'spanishOnly' ? [{ lang: 'es-MX', name: 'Paulina' }]
    : kind === 'novelty' ? [{ lang: 'en-US', name: 'Albert' }, { lang: 'en-US', name: 'Bad News' }, { lang: 'en-US', name: 'Samantha' }, { lang: 'es-MX', name: 'Paulina' }]
    : [{ lang: 'en-US', name: 'en' }, { lang: 'es-MX', name: 'es' }];
  let speaking = false, cancelledAt = 0;
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
    getVoices: () => voices, get speaking() { return speaking; }, pending: false, paused: false, resume() {}, addEventListener() {},
    cancel() { speaking = false; cancelledAt = Date.now(); },
    speak(u) {
      // Chrome for Android: a phrase spoken right after a cancel is swallowed.
      if (kind === 'android' && Date.now() - cancelledAt < 100) { window.__spoken.push('DROPPED ' + u.rate); return; }
      window.__spoken.push((u.voice ? u.voice.name : '-') + ' ' + u.rate);
      if (kind === 'silent') return;                                     // an in-app browser: accepts the call, says nothing
      if (kind === 'error') return void setTimeout(() => u.onerror && u.onerror({ error: 'synthesis-failed' }), 20);
      if (kind === 'blocked') return void setTimeout(() => u.onerror && u.onerror({ error: 'not-allowed' }), 20);
      speaking = true;
      setTimeout(() => u.onstart && u.onstart(), 10);
      // a voice that reports each word as it reaches it (the words are far apart, so an estimate would be wrong)
      if (kind === 'boundary') { let at = 0; u.text.split(' ').forEach((w, k) => { const c = at; at += w.length + 1; setTimeout(() => speaking && u.onboundary && u.onboundary({ name: 'word', charIndex: c }), 30 + k * 450); }); }
      setTimeout(() => { if (speaking) { speaking = false; u.onend && u.onend(); } }, kind === 'android' || kind === 'long' || kind === 'boundary' ? 1500 : 40);
    } } });
};
async function firstPhrase(browser, kind, o) {
  const page = await open(browser, o);
  if (kind) await page.context().addInitScript(fakeSynth, kind);
  if (o && o.before) await o.before(page);
  await firstRun(page, { name: 'Ana', pick: ['pets'], stay: true });
  for (let k = 0; k < 60 && !(await page.locator('#screen[data-t=phrase]').count()); k++) {
    if (await page.locator('[data-a=gateAns]').count()) await page.locator('[data-a=gateAns]').first().click().catch(() => {});
    else if (await page.locator('#slotIn').count()) { await page.fill('#slotIn', 'Luna'); await page.locator('#next').click(); }
    else if (await page.locator('[data-a=slotPick]').count() && !(await page.locator('.opt.sel').count())) await page.locator('[data-a=slotPick]').first().click();
    else if (await page.locator('#next:not([disabled]), [data-a=learnerG], #confirmYes, [data-a=gateRow]').count()) await page.locator('#next:not([disabled]), [data-a=learnerG], #confirmYes, [data-a=gateRow]').first().click().catch(() => {});
    await page.waitForTimeout(100);
  }
  await page.locator('#screen[data-t=phrase]').waitFor();
  return page;
}
const note = page => page.locator('#audioNote:not([hidden])');
const WHATSAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';

module.exports = {
  k: 24,
  title: 'the way forward is always on the screen, and a listen button always answers',
  firstPhrase, fakeSynth,
  async run(T) {
    // 1. A first class on a short phone: the say step shows its forward button without scrolling, before and after listening.
    let page = await firstPhrase(T.browser, 'long', { width: 375, height: 600 });
    await forwardInView(page, '#said', 'first phrase');
    has(await page.locator('#said').innerText(), 'Ya la dije');
    has(await page.locator('#sayInvite').innerText(), 'como te salga', 'the learner is invited to say it, never to get it right');
    // a phrase that opened from a tap plays by itself; the first of all waits for «Lento»
    if (!(await page.locator('#sndAsk').count())) await page.locator('.btn[data-a=play][data-m=slow]').click();
    await page.locator('#sndAsk').waitFor();
    await forwardInView(page, '#said', 'first phrase, after listening');
    // the button that plays shows it, and stops showing it when the phrase ends
    await page.locator('.btn[data-a=play][data-m=slow]').click();
    await page.locator('.btn[data-a=play][data-m=slow].playing').waitFor();
    assert.strictEqual(await page.locator('.playing').count(), 1, 'only the button that plays is marked');
    await page.locator('.btn[data-a=play][data-m=slow]:not(.playing)').waitFor();
    assert.ok(!(await note(page).count()), 'no warning when the phrase played');
    await clean(page, 'phrase after playing');
    // every step that waits on the learner's voice or ears, to the end of the class
    const seen = [];
    for (let guard = 0; guard < 80 && await page.locator('#screen').count(); guard++) {
      const t = await page.locator('#screen').getAttribute('data-t'); seen.push(t);
      if (t === 'phrase' || t === 'talk' || t === 'askBack') { await forwardInView(page, '#said', t); await page.locator('#said').click(); if (t === 'askBack') { await forwardInView(page, '#next', 'askBack answered'); await page.locator('#next').click(); } }
      else if (t === 'listen') { await forwardInView(page, '[data-a=listenAns][data-v="1"]', t); await page.locator('[data-a=listenAns][data-v="1"]').click(); await forwardInView(page, '#next', 'listen answered'); await page.locator('#next').click(); }
      else if (t === 'tip' || t === 'sound') { if (await page.locator('#screen [data-a=tipPick]').count()) await page.locator('#screen [data-a=tipPick]').first().click(); await forwardInView(page, '#next', t); await page.locator('#next').click(); }
      else if (t === 'minute' || t === 'listenIntro' || t === 'words0' || t === 'intro') { await forwardInView(page, '#next', t); await page.locator('#next').click(); }
      else if (t === 'ex') {
        for (let k = 0; k < 60 && !(await page.locator('#next').count()); k++) { const c = page.locator('#screen .opt:not([disabled]), .piece:not(.used)'); await c.nth(k % Math.max(1, await c.count())).click(); }
        await forwardInView(page, '#next', 'exercise done'); await page.locator('#next').click();
      } else if (t === 'ext') await page.locator('[data-a=ext][data-v="1"]').click();
      else if (t === 'hunt') await page.getByRole('button', { name: 'Todavía no' }).click();
      else if (t === 'slot') { if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Luna'); else await page.locator('[data-a=slotPick]').first().click(); await page.locator('#next').click(); }
      else if (t === 'gender') await page.getByRole('button', { name: 'Ella', exact: true }).click();
      else if (t === 'learnerG') await page.locator('[data-a=learnerG]').first().click();
      else throw new Error('unknown screen ' + t);
    }
    for (const t of ['phrase', 'talk']) assert.ok(seen.includes(t), 'the class has a ' + t + ' step: ' + seen.join(' '));
    await page.context().close();

    // 2. Chrome for Android: "Lento" tapped while "Normal" still speaks is heard (it used to be swallowed).
    page = await firstPhrase(T.browser, 'android');
    await page.evaluate(() => { window.__spoken.length = 0; });
    await page.locator('.btn[data-a=play][data-m=normal]').click();
    await page.waitForTimeout(300);
    await page.locator('.btn[data-a=play][data-m=slow]').click();
    await page.locator('.btn[data-a=play][data-m=slow].playing').waitFor();
    await page.waitForFunction(() => window.__spoken.length >= 2);
    const spoken = await page.evaluate(() => window.__spoken);
    assert.ok(!spoken.some(x => x.startsWith('DROPPED')), 'nothing is spoken right after a cancel: ' + spoken);
    assert.deepStrictEqual(spoken.slice(-2).map(x => x.split(' ').pop()), ['1', '0.7'], 'normal, then slow while it spoke: ' + spoken);
    const n = spoken.length;
    await page.locator('.btn[data-a=play][data-m=normal]').click();
    await page.waitForFunction(k => window.__spoken.length > k, n);
    assert.strictEqual((await page.evaluate(() => window.__spoken)).pop().split(' ').pop(), '1', '"Normal" is said at the normal speed');
    await page.context().close();

    // 3. Safari's joke voices come first in its list: the model is never one of them.
    page = await firstPhrase(T.browser, 'novelty');
    await page.evaluate(() => { window.__spoken.length = 0; });
    await page.locator('.btn[data-a=play][data-m=normal]').click();
    await page.waitForFunction(() => window.__spoken.some(x => / 1$/.test(x)));
    assert.deepStrictEqual((await page.evaluate(() => window.__spoken)).filter(x => / 1$/.test(x)), ['Samantha 1']);
    await page.context().close();

    // 4. When the phone cannot play: one line, and the class goes on.
    for (const [kind, text] of [['silent', 'Si no suena'], ['error', 'No se pudo reproducir'], ['blocked', 'Toca el botón de escuchar'], ['spanishOnly', 'no tiene una voz en inglés']]) {
      page = await firstPhrase(T.browser, kind);
      await page.locator('.btn[data-a=play][data-m=slow]').click();
      await note(page).waitFor({ timeout: 8000 });
      has(await note(page).innerText(), text, kind);
      assert.ok(!(await note(page).innerText()).includes('\n'), 'one line');
      await clean(page, 'phrase, sound ' + kind);
      await forwardInView(page, '#said', 'sound ' + kind);
      await page.locator('#said').click();
      await page.locator('#screen').waitFor();
      await page.context().close();
    }

    // 5. Inside WhatsApp on an iPhone: the browser has the recogniser's name and cannot listen. No microphone is
    //    offered and nothing sends the learner to another browser (a guest's progress would stay behind): the
    //    forward button is the main button, and saying it aloud needs nothing else.
    page = await firstPhrase(T.browser, 'long', { userAgent: WHATSAPP, sr: true });
    assert.ok(!(await page.locator('[data-a=micOn], [data-a=mic], [data-a=copyLink], #inApp').count()), 'no microphone and no way out inside an in-app browser');
    for (const t of ['Safari', 'micrófono', 'enlace']) assert.ok(!(await page.locator('#view').innerText()).includes(t), 'nothing about ' + t);
    await forwardInView(page, '#said', 'in-app phrase');
    await clean(page, 'in-app phrase');
    await page.locator('#said').click();
    await page.locator('#screen').waitFor();
    for (let k = 0; k < 30 && !(await page.locator('#said').count()); k++) {
      if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Luna');
      else if (await page.locator('[data-a=slotPick]').count() && !(await page.locator('.opt.sel').count())) await page.locator('[data-a=slotPick]').first().click();
      await page.locator('#next:not([disabled])').click();
    }
    await page.locator('#said').waitFor();
    assert.ok(!(await page.locator('[data-a=micOn], [data-a=mic], #inApp').count()), 'not later either');
    await page.context().close();
  }
};
