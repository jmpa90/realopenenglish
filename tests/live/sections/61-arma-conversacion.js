/* Live check, section 61 (run by tests/live_check.js against the local server): «Arma la conversación»
   (docs/ux-lesson-player.md). B (docs/ux-two-learners.md: older, inside WhatsApp, «Muy grande») takes his class 2
   (reading-2): the step comes right after the core's «Conversa», in the place of one «Practica» (three instead of
   four), and Tomás asks the class's two questions as voice notes in the second voice. At 390×664, 375×548 and
   320×449, at the phone's own size and with «Muy grande»: each answer and what to do (or, on a very short screen, the
   question's Spanish) in sight with no bar over them, the last pick too; a wrong answer only steps back (struck out,
   said in the live line, no sound, the other answer in sight and focused); the right one plays in the first voice;
   at the end «Armaste…» and «Escuchar la conversación» in sight over the bar and the focus on «Continuar»; the whole
   conversation plays, each line in its voice, never the phone's voice. A class saved mid-way by the page before the
   step existed (d4bc07f) resumes where it was, with its four «Practica»; one saved at the step resumes on it. With
   reduced motion nothing moves; no sound effect or haptic is added. The audio is stood in by the site's own list of
   recordings (tools/audio/sentences.js) and a media element that plays at once. */
'use strict';
const path = require('path');
const { assert, BASE, clean, has, open, SET, targets } = require('../helpers');
const L = require('../../../js/logic.js');
const CH = require('../../../js/chat.js');
const audioKey = require('../../../js/audiokey.js');

const WHATSAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const B_ABOUT = 'guerra, conspiraciones, el ruso que escribe ciencia ficción';
const SIZES = [{ width: 390, height: 664 }, { width: 375, height: 548 }, { width: 320, height: 449 }];
const DAY = '2026-12-08', NOW = '2026-12-09';
// B the day after his first class (as section 60's, without the talk with the tutor).
const B = () => ({ v: 2, name: 'Raúl', door: 'cero', about: B_ABOUT, topics: ['reading'], interests: ['history'], own: [{ t: 'reading', w: 'Ciencia ficción', b: 0 }, { t: 'row:history', w: 'Guerra', b: 0 }], ownV: 1,
  set: Object.assign({}, SET, { pace: 3, g: 'he', snd: 1 }), vals: { reading: { title: 'Fundación', kind: 'science fiction' } }, avatar: { b: '', w: {} },
  classes: [{ lesson: 'reading-1', date: DAY, t: 'Los libros y yo', n: 3, values: { title: 'Fundación', kind: 'science fiction' } }],
  ph: { 'reading-1.p1': [DAY, 1, NOW, 0], 'reading-1.p2': [DAY, 1, NOW, 0], 'reading-1.p3': [DAY, 1, NOW, 0] }, log: [{ d: DAY, w: 'lesson' }], days: 1 });
/* Saved by the page as it was before the step (d4bc07f, B's profile above, the first answer of each question): his
   class 2 at «Practica · 2 de 4». Nothing under 'chat'. */
const OLD = { id: 'reading-2', i: 11, len: 24, known: {}, ext: null, cp: { recall: 0, heard: 0 }, ask: [0, 1, 2, 3], needG: false, pre: {}, conf: [], gq: false, ni: false,
  rv: ['reading-1.p1', 'reading-1.p2', 'reading-1.p3'], did: { fr: { k: 'reading-1.p1' } }, rc: { 0: 1, 1: 1, 2: 1 } };
const OLD_VALS = { title: 'Fundación', kind: 'science fiction', often: 'every day', nokind: 'poetry', feel: 'interesting' };

// The site's recordings: every sentence the render makes, by lesson (the voice-b questions with them).
const run = require('child_process').execFileSync(process.execPath, [path.join(__dirname, '../../../tools/audio/sentences.js')], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
const ALL = JSON.parse(run.toString()), RECORDED = new Set(ALL.sentences.map(s => s.id));
function wav() {   // a short tone: what is played is checked by its address
  const rate = 8000, n = 800, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(1500 * Math.sin(i * 2 * Math.PI * 330 / rate)), 44 + i * 2);
  return b;
}
async function withAudio(ctx) {
  const json = body => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }), tone = wav();
  await ctx.route('**/audio/k8/manifest.json', r => r.fulfill(json({ version: 'k8', formats: ['wav'], idx: Object.keys(ALL.groups) })));
  await ctx.route('**/audio/k8/idx/*.json', r => { const g = decodeURIComponent(r.request().url().split('/').pop().replace(/\.json$/, '')), o = {}; for (const k of ALL.groups[g] || []) o[k] = [0, 0]; return r.fulfill(json(o)); });
  await ctx.route('**/audio/k8/f/*', r => r.fulfill({ status: 200, contentType: 'audio/wav', body: tone }));
  // A media element that plays at once, in every engine (a test machine may have no sound device): the address of
  // each file played is kept, and what the phone's voice is asked to say.
  await ctx.addInitScript(() => {
    window.__played = []; window.__spoken = [];
    HTMLMediaElement.prototype.play = function () {
      const el = this;
      window.__played.push(el.dataset.url || String(el.src));
      setTimeout(() => { if (el.onplaying) el.onplaying(); setTimeout(() => { if (el.onended) el.onended(); }, 120); }, 20);
      return Promise.resolve();
    };
    const speak = window.speechSynthesis.speak.bind(window.speechSynthesis);
    window.speechSynthesis.speak = u => { window.__spoken.push(u.text); return speak(u); };
  });
}
async function page0(T, size, o) {
  o = o || {};
  const page = T.page = await open(T.browser, Object.assign({ userAgent: o.ua || WHATSAPP }, size, o.mg ? { phonePx: 23 } : {}, o.reduced ? { reducedMotion: 'reduce' } : {}));
  await withAudio(page.context());
  await page.context().addInitScript(d => { window.YE_NOW = d; }, NOW);
  await page.goto(BASE + '/');
  await page.evaluate(([p, l]) => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); if (l) localStorage.setItem('ye-lesson', JSON.stringify(l)); }, [o.profile || B(), o.lesson || null]);
  await page.goto(BASE + '/');
  await page.locator('#view [data-a=start]').first().waitFor();
  assert.strictEqual(await page.evaluate(() => document.documentElement.className), o.mg ? 'big2' : 'big0', 'the text size');
  return page;
}
/* Each selector's first element that shows is whole on the screen, above a sticky bar it is not part of, and what a
   tap at its centre reaches (section 60's measure). */
async function inSight(page, sels, where) {
  const off = await page.evaluate(ss => ss.map(s => {
    const e = [...document.querySelectorAll(s)].find(x => x.getClientRects().length);
    if (!e) return s + ' is not there';
    const bar = [...document.querySelectorAll('.fwd')].find(f => getComputedStyle(f).position === 'sticky' && f.getClientRects().length && !f.contains(e));
    const floor = bar ? bar.getBoundingClientRect().top : innerHeight;
    const x = e.getBoundingClientRect(), at = document.elementFromPoint(x.left + x.width / 2, x.top + Math.min(x.height / 2, 20));
    return x.top >= -1 && x.bottom <= floor + 1 && !!at && (at === e || e.contains(at)) ? '' : `${s} at ${Math.round(x.top)}–${Math.round(x.bottom)}, the screen ending at ${Math.round(floor)}`;
  }).filter(Boolean), sels);
  assert.deepStrictEqual(off, [], where + ': off the screen');
}
const settle = async page => { for (let y = -1, n = 0; n < 20; n++) { const now = await page.evaluate(() => scrollY); if (now === y) break; y = now; await page.waitForTimeout(120); } };
// One tap on, as B would answer (the first option of a question), to the step given.
async function playTo(page, stop, seen) {
  for (let guard = 0; guard < 60; guard++) {
    await page.waitForSelector('#screen');
    const t = await page.locator('#screen').getAttribute('data-t');
    seen.push(t);
    if (t === stop) return;
    const tap = s => page.locator(s).first().click();
    if (t === 'intro') await page.getByRole('button', { name: 'Empezar', exact: true }).first().click();
    else if (t === 'recall') { await tap('[data-a=reveal]'); await page.getByRole('button', { name: 'Me acordé' }).first().click(); }
    else if (t === 'slot') { await tap('#screen [data-a=slotPick]'); await tap('#next'); }
    else if (t === 'phrase' || t === 'talk') await tap('#said');
    else if (t === 'tip') { if (await page.locator('#screen [data-a=tipPick]').count()) await tap('#screen [data-a=tipPick]'); await tap('#next'); }
    else if (t === 'ex') {
      for (let k = 0; k < 40 && !(await page.locator('#next').count()); k++) { const c = page.locator('#screen .opt:not([disabled]), #screen .piece:not(.used)'); await c.nth(k % Math.max(1, await c.count())).click(); }
      await tap('#next');
    } else await tap('#screen .fwd .btn-primary:not([disabled])');
    await page.waitForTimeout(60);
  }
  throw new Error('no step ' + stop + ': ' + seen.join(','));
}
// The conversation B is in, as js/chat.js plans it with his answers now (what the page planned when the class started).
async function linesNow(page) {
  const p = await page.evaluate(() => JSON.parse(localStorage.getItem('roe-guest-v1')));
  const lesson = L.lessonFor(require('../../../content/lessons/reading-2.json'), 'he'), V = L.valuesFor(lesson, p.vals.reading, { name: p.name });
  const plan = await page.evaluate(() => JSON.parse(localStorage.getItem('ye-lesson')).chat);
  return { plan, lines: CH.lines(plan, lesson, V) };
}
const fileOf = (text, voice) => audioKey(text, voice) + '-n.wav';
const played = page => page.evaluate(() => window.__played.map(u => u.split('/').pop()));

/* The step at one size: each turn (the wrong answer first, then the right one), the end, the whole conversation. */
async function chat(page, where, o) {
  o = o || {};
  const { plan, lines } = await linesNow(page);
  assert.ok(plan && lines && lines.length === 2, where + ': the class kept its conversation: ' + JSON.stringify(plan));
  has(await clean(page, where + ', the step'), 'Arma la conversación');
  const spoken0 = await page.evaluate(() => window.__spoken.length);   // a name typed earlier in the class is said by the phone (not here)
  assert.strictEqual(await page.locator('#screen .chathead img[alt=""]').count(), 1, 'Tomás\'s face is a picture with nothing to say');
  for (let t = 0; t < lines.length; t++) {
    const w = `${where}, question ${t + 1}`;
    await page.locator('#screen .chatopt:not([disabled])').nth(1).waitFor({ timeout: 15000 });
    await settle(page);
    // Tomás's voice note: his question in the second voice, written with its Spanish, a button to hear it again
    has(await page.locator('#screen .chat > li.msg.f').last().innerText(), lines[t].q.en);
    has(await page.locator('#screen .chat > li.msg.f').last().innerText(), lines[t].q.es);
    assert.ok((await played(page)).includes(fileOf(lines[t].q.en, 'b')), w + ': his question plays in voice b');
    assert.strictEqual(await page.locator('#screen .chat > li.msg.f .vh').last().innerText(), 'Tomás:', 'who says it, for VoiceOver');
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'chatAsk', w + ': the focus on what to do');
    assert.ok(!(await page.evaluate(() => window.__focusTo || [])).includes('H1'), w + ': from the last answer to this question, never on the step\'s name');
    assert.strictEqual(await page.locator('#screen .chatopts').getAttribute('aria-labelledby'), 'chatAsk');
    // the two answers and what to do, in sight (the last pick too); the question as well, or its Spanish over them
    await inSight(page, ['#screen .chatopts > .chatopt:nth-child(1)', '#screen .chatopts > .chatopt:nth-child(2)', '#chatAsk'], w);
    const qIn = await page.evaluate(() => { const e = [...document.querySelectorAll('#screen .chat > li.msg.f')].pop().getBoundingClientRect(); return e.top >= -1 && e.bottom <= innerHeight + 1; });
    if (!qIn) has(await page.locator('#chatAsk').innerText(), lines[t].q.es, w + ': the question\'s Spanish over the answers when the chat has gone up');
    has(await page.locator('#chatAsk').innerText(), 'Toca la frase que le responde.', w + ': what to do is to tap (B\'s tester, B-10), on a very short screen too');
    await targets(page, w);
    await clean(page, w);
    if (o.shot) await o.shot(`q${t + 1}`);
    // a wrong answer only steps back: struck out, said in the live line and over the answers, no sound
    const before = { played: (await played(page)).length, spoken: await page.evaluate(() => window.__spoken.length), sfx: await page.evaluate(() => window.YESfx.played.length) };
    await page.locator('#screen .chatopt', { hasText: lines[t].w.en }).click();
    await page.locator('#screen .chatopt.no[disabled]').waitFor();
    await page.waitForTimeout(500);
    assert.deepStrictEqual({ played: (await played(page)).length, spoken: await page.evaluate(() => window.__spoken.length), sfx: await page.evaluate(() => window.YESfx.played.length) }, before, w + ': nothing sounds for a wrong answer');
    has(await page.locator('#chatAsk').innerText(), 'Esa no le responde. Prueba la otra.');
    await page.waitForFunction(() => document.getElementById('lessonLive').textContent === 'Esa no le responde. Prueba la otra.');
    await settle(page);
    await inSight(page, ['#screen .chatopt:not([disabled])', '#chatAsk'], w + ', after a wrong answer');
    has(await page.evaluate(() => (document.activeElement && document.activeElement.innerText) || ''), lines[t].a.en, w + ': the focus on the other answer');
    assert.strictEqual(await page.locator('#screen .chatopt .hx, #screen .chat .hx').count(), 0, 'no haptic on an answer');
    if (o.shot) await o.shot(`q${t + 1}-wrong`);
    // the right one goes into the chat and plays, in the first voice; the focus goes to it, where a screen reader hears
    // it, and never back to the step's name before the next question (tester army, X-5)
    await page.evaluate(() => { window.__focusTo = []; if (!window.__focusLog) { window.__focusLog = 1; document.addEventListener('focusin', e => window.__focusTo.push(e.target.tagName), true); } });
    await page.locator('#screen .chatopt:not([disabled])', { hasText: lines[t].a.en }).click();
    await page.waitForFunction(en => [...document.querySelectorAll('#screen .chat > li.msg.me .en')].some(e => e.textContent === en), lines[t].a.en);
    has(await page.evaluate(() => ([...document.querySelectorAll('#screen .chat > li.msg.me')].pop() === document.activeElement ? document.activeElement.innerText : '')), lines[t].a.en, w + ': the focus on the answer put in the chat');
    await page.waitForFunction(f => window.__played.some(u => u.endsWith(f)), fileOf(lines[t].a.en, 'a'));
    assert.strictEqual(await page.locator('#screen .chat > li.msg.me .vh').last().innerText(), 'Tú:');
  }
  // The end: «Armaste…» and «Escuchar la conversación» over the bar, «Continuar» in it with the focus
  await page.locator('#chatAll').waitFor({ timeout: 15000 });
  await settle(page);
  await inSight(page, ['#chatDone', '#chatAll', '#next'], where + ', the end');
  assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'next', where + ': the focus on «Continuar»');
  assert.ok(!(await page.evaluate(() => window.__focusTo)).includes('H1'), where + ': from the last answer to «Continuar», never on the step\'s name');
  assert.strictEqual(await page.locator('#screen .fwd #chatAll').count(), 0, 'the bar keeps the one way on');
  await page.waitForFunction(() => document.getElementById('lessonLive').textContent === 'Armaste una conversación en inglés.');
  await targets(page, where + ', the end');
  await clean(page, where + ', the end');
  if (o.shot) await o.shot('end');
  // the whole conversation, each line in its voice, in order; never the phone's voice
  const n0 = (await played(page)).length;
  await page.locator('#chatAll').click();
  await page.waitForFunction(n => window.__played.length >= n + 4, n0, { timeout: 15000 });
  await page.waitForFunction(() => !document.querySelector('#chatAll.playing'), null, { timeout: 15000 });
  const all = (await played(page)).slice(n0);
  assert.deepStrictEqual(all, [fileOf(lines[0].q.en, 'b'), fileOf(lines[0].a.en, 'a'), fileOf(lines[1].q.en, 'b'), fileOf(lines[1].a.en, 'a')], where + ': the conversation in two voices');
  assert.deepStrictEqual(await page.evaluate(n => window.__spoken.slice(n), spoken0), [], where + ': never the phone\'s voice');
  for (const t of lines) for (const [text, v] of [[t.q.en, 'b'], [t.a.en, 'a']]) assert.ok(RECORDED.has(audioKey(text, v)), `«${text}» is a recording of the site in voice ${v}`);
}

module.exports = {
  k: 61,
  title: '«Arma la conversación»: B\'s class 2 at 390×664, 375×548 and 320×449, at the phone\'s own size and «Muy grande»: in sight, a wrong answer only steps back, two voices, an old saved class resumes',
  async run(T) {
    let kept = null;
    for (const mg of [false, true]) {
      for (const size of SIZES) {
        const where = `${size.width}×${size.height}${mg ? ' «Muy grande»' : ''}`;
        await T.page.context().close();
        // the first size plays the class to the step; the others pick it up there, as a learner whose phone reloaded
        const page = await page0(T, size, { mg, profile: kept && kept.profile, lesson: kept && kept.lesson });
        await page.locator('#view [data-a=start]').first().click();
        if (!kept) {
          const seen = [];
          await playTo(page, 'chat', seen);
          // one «Practica» less (four in this class until now), and the step right after the core's two «Conversa»
          assert.deepStrictEqual(seen.filter(t => t === 'ex').length, 3, 'three «Practica»: ' + seen.join(','));
          assert.deepStrictEqual(seen.slice(-3), ['talk', 'talk', 'chat'], seen.join(','));
          kept = await page.evaluate(() => ({ profile: JSON.parse(localStorage.getItem('roe-guest-v1')), lesson: JSON.parse(localStorage.getItem('ye-lesson')) }));
          assert.ok(kept.lesson.chat && kept.lesson.chat.turns, 'the class keeps its conversation where it is saved');
        } else await page.locator('#screen[data-t=chat]').waitFor();
        await chat(page, where, { shot: process.env.SHOTS ? n => page.screenshot({ path: `${process.env.SHOTS}/61-${size.width}x${size.height}${mg ? '-mg' : ''}-${n}.png` }) : null });
        await page.locator('#next').click();
        await page.locator('#screen[data-t=ext]').waitFor();
      }
    }
    // A class saved mid-way before the step existed resumes where it was: «Practica 2 de 4», then its other two and the
    // two «Conversa», with no conversation in it.
    await T.page.context().close();
    const old = Object.assign(B(), { vals: { reading: OLD_VALS } });
    let page = await page0(T, SIZES[2], { mg: true, profile: old, lesson: OLD });
    await page.locator('#view [data-a=start]').first().click();
    await page.locator('#screen[data-t=ex]').waitFor();
    has(await page.locator('#screen .step').first().innerText(), '2 de 4', 'the step it was on');
    has(await page.locator('#screen .gapline').innerText(), 'I _____ read poetry.');
    const seen = [];
    await playTo(page, 'ext', seen);
    assert.deepStrictEqual(seen, ['ex', 'ex', 'ex', 'talk', 'talk', 'ext'], 'its old steps: ' + seen.join(','));
    assert.ok(!(await page.evaluate(() => JSON.parse(localStorage.getItem('ye-lesson')).chat)), 'kept without a conversation');
    // Reduced motion, in Safari (sound effects there): nothing moves in the step, and a pick plays no effect
    await T.page.context().close();
    page = await page0(T, SIZES[2], { ua: SAFARI, reduced: true, profile: kept.profile, lesson: kept.lesson });
    await page.locator('#view [data-a=start]').first().click();
    await page.locator('#screen .chatopt').nth(1).waitFor({ timeout: 15000 });
    const moving = await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().duration > 1).length);
    assert.strictEqual(moving, 0, 'nothing moves with reduced motion');
    const sfx0 = await page.evaluate(() => window.YESfx.played.length);
    const { lines } = await linesNow(page);
    await page.locator('#screen .chatopt', { hasText: lines[0].w.en }).click();
    await page.locator('#screen .chatopt', { hasText: lines[0].a.en }).click();
    await page.locator('#screen .chat > li.msg.me').first().waitFor();
    assert.strictEqual(await page.evaluate(() => window.YESfx.played.length), sfx0, 'no sound effect for an answer, right or wrong');
  }
};
