/* Live check, section 26 (run by tests/live_check.js): the lesson audio as files. A phrase that has a file plays
   it (and not the phone's voice), slow and normal are two files, the next phrase is fetched ahead, the word being
   said lights up with its piece of the blue line, and a phrase without a file, or whose file does not play, is
   said by the phone's voice. The files here are tones made by the test: no audio is in the repository. */
'use strict';
const { assert, clean, has, snap } = require('../helpers');
const { firstPhrase } = require('./24-audio-and-forward');
const audioKey = require('../../../js/audiokey.js');

// A tone of `seconds` as a WAV file.
function wav(seconds) {
  const rate = 8000, n = Math.round(rate * seconds), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(2000 * Math.sin(i * 2 * Math.PI * 330 / rate)), 44 + i * 2);
  return b;
}
const PHRASE = 'I love cats.', BROKEN = 'I love', UNTIMED = 'I have a cat.';
const IDX = { [audioKey(PHRASE)]: [[10, 70, 130], [5, 45, 85]], [audioKey(PHRASE, 'b')]: [[10, 70, 130], [5, 45, 85]], [audioKey(BROKEN)]: [0, 0], [audioKey(UNTIMED)]: [0, 0] };
// The site with audio for the first class: the manifest, the index of pets-1, and a tone for every file asked.
async function withAudio(page, asked) {
  const ctx = page.context(), json = body => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await ctx.route('**/audio/k2/manifest.json', r => r.fulfill(json({ version: 'k2', formats: ['webm-none', 'wav'], idx: ['_shared', 'pets-1'] })));
  await ctx.route('**/audio/k2/idx/*.json', r => r.fulfill(json(r.request().url().includes('pets-1') ? IDX : {})));
  await ctx.route('**/audio/k2/f/*', r => {
    const name = r.request().url().split('/').pop();
    asked.push(name);
    if (name.startsWith(audioKey(BROKEN))) return r.fulfill({ status: 200, contentType: 'audio/wav', body: 'this is not sound' });
    return r.fulfill({ status: 200, contentType: 'audio/wav', body: wav(name.includes('-s.') ? 1.9 : 1.3) });
  });
  // Which files the page really played, in order.
  await ctx.addInitScript(() => { window.__played = []; const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__played.push(this.dataset.url || this.src); return play.call(this); }; });
}
// The files the page played, in order (a copy fetched ahead that the engine refuses is played again from its address).
const played = page => page.evaluate(() => window.__played.map(s => s.split('/').pop().slice(-6)).filter((x, i, a) => x !== a[i - 1]));
// The words lit while a phrase plays, in order, each once: [[English word, piece of the blue line]]. Recorded in
// the page as the marks change (watch, before the tap), so a slow test machine cannot miss a short word.
const watch = page => page.evaluate(() => {
  window.__lit = [];
  if (window.__litObs) window.__litObs.disconnect();
  const look = () => {
    const c = document.querySelector('#view .card.phrase'), e = c && c.querySelector('.en .kw.on'), s = c && c.querySelector('.say .kw.on');
    const now = e ? [e.textContent, s ? s.textContent : ''] : null, last = window.__lit[window.__lit.length - 1];
    if (now && (!last || last[0] !== now[0])) window.__lit.push(now);
  };
  window.__litObs = new MutationObserver(look);
  window.__litObs.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
});
async function lit(page, until) {
  for (let k = 0; k < 200 && !(await until()); k++) await page.waitForTimeout(50);
  return page.evaluate(() => window.__lit.slice());
}

module.exports = {
  k: 26,
  title: 'the lesson audio as files: played instead of the phone\'s voice, fetched ahead, the words light up, and the voice is the fallback',
  async run(T) {
    const asked = [], key = audioKey(PHRASE);
    let page = await firstPhrase(T.browser, 'long', { before: p => withAudio(p, asked) });
    // Whether this browser can play sound to its end here (a test machine has no sound card: Firefox starts a file,
    // then fails it when there is no device to play to).
    const can = await page.evaluate(() => new Promise(ok => { const a = new Audio(document.baseURI + 'audio/k2/f/probe-n.wav'); a.onended = () => ok(true); a.onerror = () => ok(false); setTimeout(() => ok(false), 6000); const p = a.play(); if (p) p.catch(() => ok(false)); }));
    await page.evaluate(() => { window.__played.length = 0; });
    // the phrase on the screen was fetched ahead, at both speeds
    for (let k = 0; k < 100 && !(asked.includes(key + '-s.wav') && asked.includes(key + '-n.wav')); k++) await page.waitForTimeout(50);
    assert.ok(asked.includes(key + '-s.wav') && asked.includes(key + '-n.wav'), 'both speeds of the phrase are fetched ahead: ' + asked);
    has(await page.locator('#view .card.phrase .saylab').innerText(), 'Así suena');
    // The second person of a conversation ("Escucha a alguien") has a file of its own, in the other voice.
    await page.evaluate(t => window.YEApp.say([{ text: t, lang: 'en', rate: 1, speed: 'normal', voice: 'b' }]), PHRASE);
    for (let k = 0; k < 100 && !asked.includes(audioKey(PHRASE, 'b') + '-n.wav'); k++) await page.waitForTimeout(50);
    assert.ok(asked.includes(audioKey(PHRASE, 'b') + '-n.wav'), 'voice b plays its own file: ' + asked);
    await page.evaluate(() => { window.YEApp.say([]); window.__played.length = 0; });
    if (!can) {
      // No sound here: the file cannot start, and the phone's voice says the phrase instead. The class goes on.
      await page.locator('.btn[data-a=play][data-m=normal]').click();
      await page.waitForFunction(() => window.__spoken.length >= 1, null, { timeout: 15000 });
      console.log('    (this browser plays no media here: only the fallback to the voice was checked)');
      await page.locator('#said').click();
      await page.context().close();
    } else {
      // "Lento" plays the slow file, not the voice; its button shows it; the words light up in order with their pieces
      await watch(page);
      await page.locator('.btn[data-a=play][data-m=slow]').click();
      await page.locator('.btn[data-a=play][data-m=slow].playing').waitFor();
      await page.locator('#view .card.phrase .en .kw.on').waitFor();
      await snap(page, 'audio-mid-playback');
      let words = await lit(page, async () => !(await page.locator('.playing').count()));
      assert.deepStrictEqual(words, [['I', 'ai'], ['love', 'lav'], ['cats.', 'kats']], 'each word lights up with its piece of the blue line');
      assert.deepStrictEqual(await played(page), ['-s.wav'], 'the slow file was played');
      assert.deepStrictEqual(await page.evaluate(() => window.__spoken), [], 'the phone\'s voice was not used');
      assert.ok(!(await page.locator('.kw.on').count()), 'nothing stays lit after the phrase');
      // only the look changed: the text is the same for a screen reader and for the rest of the page
      assert.strictEqual(await page.locator('#view .card.phrase .en').innerText(), PHRASE);
      assert.strictEqual(await page.locator('#view .card.phrase .en').evaluate(e => e.textContent), PHRASE);
      assert.strictEqual(await page.locator('#view .kw[aria-hidden], #view .kw[role], #view [aria-live] .kw').count(), 0);
      await clean(page, 'phrase with its words marked');
      // a file that is not sound: the phone's voice says it, with no warning
      await page.locator(`[data-a=play][data-t="${BROKEN}"]`).click();
      await page.waitForFunction(() => window.__spoken.length === 1, null, { timeout: 15000 });
      assert.ok(!(await page.locator('#audioNote:not([hidden])').count()), 'falling back to the voice needs no warning');
      // a word without a file (the learner's choice alone): the voice
      await page.locator('[data-a=play][data-t="cats"]').click();
      await page.waitForFunction(() => window.__spoken.length === 2);
      // the next phrase opens from a tap and plays by itself: the slow file, then the normal one, and the words
      // light up both times
      await page.evaluate(() => { window.YEApp.say([]); window.__played.length = 0; window.__spoken.length = 0; });
      await page.locator('#said').click();
      for (let k = 0; k < 10 && (await page.locator('#screen').getAttribute('data-t')) !== 'phrase'; k++) {
        if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Luna');
        else if (await page.locator('#screen [data-a=slotPick]').count() && !(await page.locator('.opt.sel').count())) await page.locator('#screen [data-a=slotPick]').first().click();
        await page.locator('#screen .fwd .btn-primary:not([disabled]), [data-a=learnerG], [data-a=gender]').first().click();
        await page.waitForTimeout(150);
      }
      has(await page.locator('#screen .phrase .en').innerText(), UNTIMED);
      await watch(page);
      await page.waitForFunction(() => window.__played.some(s => s.includes('-n.')), null, { timeout: 15000 });
      words = await lit(page, async () => !(await page.locator('.playing').count()));
      assert.deepStrictEqual(await played(page), ['-s.wav', '-n.wav']);
      has(words.map(w => w[0]).join(' '), 'cat.', 'lit at the normal speed too');
      assert.deepStrictEqual(await page.evaluate(() => window.__spoken), []);
      await page.context().close();

      // With "reduce motion": the word is underlined, not painted, and nothing moves.
      page = await firstPhrase(T.browser, 'long', { before: p => withAudio(p, asked), reducedMotion: 'reduce' });
      await page.locator('.btn[data-a=play][data-m=slow]').click();
      await page.locator('#view .card.phrase .en .kw.on').waitFor();
      const look = await page.locator('#view .card.phrase .en .kw.on').evaluate(e => { const s = getComputedStyle(e); return [s.textDecorationLine, s.backgroundColor, s.transitionDuration]; });
      assert.ok(look[0].includes('underline') && /rgba\(0, 0, 0, 0\)|transparent/.test(look[1]), 'underlined, not painted: ' + look);
      await page.context().close();
    }

    // Without files, the phone's voice says the second person in another English voice (a man's when it can
    // tell); with only one English voice, the same voice lower.
    page = await firstPhrase(T.browser, 'long');
    const voices = async list => page.evaluate(async list => {
      window.speechSynthesis.getVoices = () => list.map(([lang, name]) => ({ lang, name }));
      const heard = [], speak = window.speechSynthesis.speak;
      window.speechSynthesis.speak = function (u) { heard.push((u.voice ? u.voice.name : '-') + (u.pitch && u.pitch !== 1 ? ' low' : '')); u.onstart && u.onstart(); setTimeout(() => u.onend && u.onend(), 5); };
      window.YEApp.say([{ text: 'What did you do?', lang: 'en', rate: 1, voice: 'a' }, { text: 'I saw my family.', lang: 'en', rate: 1, voice: 'b' }]);
      for (let k = 0; k < 100 && heard.length < 2; k++) await new Promise(r => setTimeout(r, 30));
      window.speechSynthesis.speak = speak;
      return heard;
    }, list);
    assert.deepStrictEqual(await voices([['en-US', 'Samantha'], ['en-US', 'Karen'], ['en-GB', 'Daniel'], ['es-MX', 'Paulina']]), ['Samantha', 'Daniel']);
    assert.deepStrictEqual(await voices([['en-US', 'Samantha'], ['en-US', 'Karen']]), ['Samantha', 'Karen']);
    assert.deepStrictEqual(await voices([['en-US', 'Samantha'], ['es-MX', 'Paulina']]), ['Samantha', 'Samantha low']);
    await page.context().close();

    // The phone's voice (a phrase with a typed name, or no file): the words still light up, by its word events
    // when it has them and by an estimate when it has not.
    for (const kind of ['boundary', 'long']) {
      page = await firstPhrase(T.browser, kind);
      await page.evaluate(() => { window.YEApp.say([]); window.__spoken.length = 0; });   // what played by itself on arriving stops
      await watch(page);
      await page.locator('.btn[data-a=play][data-m=normal]').click();
      const words = await lit(page, async () => (await page.evaluate(() => window.__spoken.length)) >= 1 && !(await page.locator('.playing').count()));
      assert.deepStrictEqual(words.map(w => w[0]), ['I', 'love', 'cats.'], 'the voice, ' + kind + ': ' + JSON.stringify(words));
      await page.context().close();
    }
  }
};
