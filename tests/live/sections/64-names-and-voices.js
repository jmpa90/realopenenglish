/* Live check, section 64 (run by tests/live_check.js against the local server): what the testers of 8 Dec 2026 found
   in a class, as B lives it (docs/ux-two-learners.md: inside WhatsApp, «Muy grande» at
   320×449):
   - his favourite book is a real title: «Yo, robot», «2001: Una odisea del espacio», forty letters; what is not a
     title is refused in words about a title, in sight under the box (content tester C-1, accessibility tester X-12,
     B's tester B-2); the title he types in small letters gets its capital;
   - his friend's long name, «maría de los ángeles», is kept whole and written as a name (C-9, B-2);
   - «¿Qué no lees?» does not offer what he said he reads (B-18);
   - «Conversa» asks in the friend's voice, the second one, as Tomás does after it (audio tester U-3);
   - «Arma la conversación» says to tap (B-10), and goes on when its recordings never arrive and the phone's voice is
     silent, as inside WhatsApp, saying so in words that are true (logic tester L-6).
   The audio is stood in as in section 61: the site's own list of recordings and a media element that plays at once. */
'use strict';
const path = require('path');
const { assert, BASE, clean, has, open, SET } = require('../helpers');
const L = require('../../../js/logic.js');
const CH = require('../../../js/chat.js');
const audioKey = require('../../../js/audiokey.js');

const WHATSAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
const B_ABOUT = 'guerra, conspiraciones, el ruso que escribe ciencia ficción';
const DAY = '2026-12-08', NOW = '2026-12-09';
const B = o => Object.assign({ v: 2, name: 'Mateo', door: 'cero', about: B_ABOUT, topics: ['reading'], interests: ['history'], own: [{ t: 'reading', w: 'Ciencia ficción', b: 0 }, { t: 'row:history', w: 'Guerra', b: 0 }], ownV: 1,
  set: Object.assign({}, SET, { pace: 3, g: 'he', snd: 1 }), vals: {}, avatar: { b: '', w: {} }, classes: [], ph: {}, log: [], days: 0 }, o || {});
// After his first class (as section 61's B): «science fiction» is what he reads. set: settings of his to change.
const B2 = set => B({ set: Object.assign({}, SET, { pace: 3, g: 'he', snd: 1 }, set || {}), vals: { reading: { title: 'Fundación', kind: 'science fiction' } }, classes: [{ lesson: 'reading-1', date: DAY, t: 'Los libros y yo', n: 3, values: { title: 'Fundación', kind: 'science fiction' } }],
  ph: { 'reading-1.p1': [DAY, 1, NOW, 0], 'reading-1.p2': [DAY, 1, NOW, 0], 'reading-1.p3': [DAY, 1, NOW, 0] }, log: [{ d: DAY, w: 'lesson' }], days: 1 });
// After four classes: class 5 asks for the friend he talks about books with.
const B5 = () => {
  const days = ['2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07'], vals = { title: 'Fundación', kind: 'science fiction', often: 'every day', nokind: 'poetry', feel: 'interesting', why: 'relaxing' };
  const p = B({ vals: { reading: vals }, log: days.map(d => ({ d, w: 'lesson' })), days: 4 });
  days.forEach((d, k) => { p.classes.push({ lesson: 'reading-' + (k + 1), date: d, t: 'x', n: 3, values: {} }); for (const q of ['p1', 'p2', 'p3']) p.ph[`reading-${k + 1}.${q}`] = [d, 8, '2026-12-20', 0]; });
  return p;
};

const run = require('child_process').execFileSync(process.execPath, [path.join(__dirname, '../../../tools/audio/sentences.js')], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
const ALL = JSON.parse(run.toString());
function wav() {
  const rate = 8000, n = 800, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  return b;
}
/* o.stall: the files never come; o.mute: the phone's voice takes everything and says nothing, as inside WhatsApp. */
async function withAudio(ctx, o) {
  const json = body => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }), tone = wav();
  await ctx.route('**/audio/k8/manifest.json', r => r.fulfill(json({ version: 'k8', formats: ['wav'], idx: Object.keys(ALL.groups) })));
  await ctx.route('**/audio/k8/idx/*.json', r => { const g = decodeURIComponent(r.request().url().split('/').pop().replace(/\.json$/, '')), x = {}; for (const k of ALL.groups[g] || []) x[k] = [0, 0]; return r.fulfill(json(x)); });
  await ctx.route('**/audio/k8/f/*', r => (o.stall ? undefined : r.fulfill({ status: 200, contentType: 'audio/wav', body: tone })));
  await ctx.addInitScript(([stall, mute]) => {
    window.__played = []; window.__spoken = []; window.__notes = [];
    if (!stall) HTMLMediaElement.prototype.play = function () {
      const el = this;
      window.__played.push(el.dataset.url || String(el.src));
      setTimeout(() => { if (el.onplaying) el.onplaying(); setTimeout(() => { if (el.onended) el.onended(); }, 120); }, 20);
      return Promise.resolve();
    };
    else HTMLMediaElement.prototype.play = function () { window.__played.push(this.dataset.url || String(this.src)); return Promise.resolve(); };   // never plays, never fails
    const speak = window.speechSynthesis.speak.bind(window.speechSynthesis);
    window.speechSynthesis.speak = u => { window.__spoken.push(u.text); if (!mute) return speak(u); };
    // every line the top note says in «Arma la conversación», with whether an answer could be tapped at that moment
    new MutationObserver(() => {
      const n = document.getElementById('audioNote'), last = window.__notes[window.__notes.length - 1];
      if (n && !n.hidden && n.textContent && document.querySelector('#screen[data-t=chat]') && (!last || last.text !== n.textContent)) window.__notes.push({ text: n.textContent, tap: !!document.querySelector('#screen .chatopt:not([disabled]), #screen .fwd #next') });
    })
      .observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
  }, [!!o.stall, !!o.mute]);
}
// Off the page before its context closes: the walk lets go of a context's routes first (helpers.js, open), and a voice
// note the page asked for then would reach the local server, which has none (a 404 fails the walk).
const leave = page => page.goto('about:blank').catch(() => {});
async function page0(T, o) {
  const page = T.page = await open(T.browser, Object.assign({ userAgent: WHATSAPP, width: 390, height: 664 }, o.size || {}, o.mg ? { phonePx: 23 } : {}));
  await withAudio(page.context(), o);
  await page.context().addInitScript(d => { window.YE_NOW = d; }, NOW);
  await page.goto(BASE + '/');
  await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, o.profile);
  await page.goto(BASE + '/');
  await page.locator('#view [data-a=start]').first().click();
  return page;
}
// One tap on, as B answers (the first option of a question), to the step `stop`; a typed name is `name`.
async function playTo(page, stop, o) {
  o = o || {};
  const seen = [];
  for (let guard = 0; guard < 60; guard++) {
    await page.waitForSelector('#screen');
    const t = await page.locator('#screen').getAttribute('data-t'), typed = t === 'slot' && await page.locator('#slotIn').count();
    seen.push(t);
    if (t === stop && (!o.typed || typed) && (!o.ask || (await page.locator('#screen .q').first().innerText()) === o.ask)) return;
    const tap = s => page.locator(s).first().click();
    if (t === 'intro') await page.getByRole('button', { name: 'Empezar', exact: true }).first().click();
    else if (t === 'hunt') await page.getByRole('button', { name: 'Todavía no' }).first().click();
    else if (t === 'recall') { await tap('[data-a=reveal]'); await page.getByRole('button', { name: 'Me acordé' }).first().click(); }
    else if (t === 'slot') { if (typed) await page.fill('#slotIn', o.name || 'Rosa'); else await tap('#screen [data-a=slotPick]'); await tap('#next'); }
    else if (t === 'gender') await page.getByRole('button', { name: 'Ella', exact: true }).click();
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
// What sits whole on the screen (no sticky bar over it).
const inSight = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= -1 && r.bottom <= innerHeight + 1 && r.height > 0; }, sel);
const vals = page => page.evaluate(() => JSON.parse(localStorage.getItem('roe-guest-v1')).vals.reading || {});

module.exports = {
  k: 64,
  title: 'B\'s titles and names whole, «¿Qué no lees?» without what he reads, «Conversa» in the friend\'s voice, «Arma la conversación» says to tap and goes on without its sound',
  async run(T) {
    // His favourite book at 320×449 with «Muy grande»: a real title passes, a sentence is refused in words about a title
    let page = await page0(T, { profile: B(), size: { width: 320, height: 449 }, mg: true });
    await playTo(page, 'slot', { typed: true });
    assert.strictEqual(await page.locator('#slotIn').getAttribute('maxlength'), '40', 'a title of forty letters');
    assert.strictEqual(await page.locator('#slotIn').getAttribute('autocapitalize'), 'sentences');
    const off = () => page.locator('#next').isDisabled(), why = () => page.locator('#offWhy').innerText(), hint = () => page.locator('#nameHint').innerText();
    for (const t of ['Yo, robot', '2001: Una odisea del espacio', 'El hombre en el castillo', 'La casa de los espíritus', 'Crónica de una muerte anunciada']) {
      await page.fill('#slotIn', t);
      assert.ok(!(await off()), `«${t}» is a title`);
    }
    await page.fill('#slotIn', 'Mi libro favorito es Fundación');
    assert.ok(await off(), 'a sentence is not a title');
    has(await hint(), 'Escribe solo el título');
    assert.strictEqual(await why(), 'Para seguir, escribe solo el título.');
    assert.ok(await inSight(page, '#nameHint'), 'what to write is in sight under the box');
    assert.ok(!/nombre/.test(await hint()), 'nothing about a name');
    await page.fill('#slotIn', '');
    assert.strictEqual(await why(), 'Para seguir, escribe el título o toca «Prefiero saltar esta».');
    await page.fill('#slotIn', 'el fin de la eternidad');
    await clean(page, '320×449 «Muy grande», his favourite book');
    await page.locator('#next').click();
    await page.waitForFunction(() => document.querySelector('#screen[data-t=phrase]'));
    assert.strictEqual((await vals(page)).title, 'El fin de la eternidad', 'kept whole, with its capital');
    has(await page.locator('#screen .card.phrase').innerText(), 'My favorite book is El fin de la eternidad.');

    // Class 5: his friend's long name, typed in small letters
    await leave(T.page); await T.page.context().close();
    page = await page0(T, { profile: B5(), size: { width: 320, height: 449 }, mg: true });
    await playTo(page, 'slot', { typed: true });
    assert.strictEqual(await page.locator('#slotIn').getAttribute('maxlength'), '30', 'a Chilean name of thirty letters');
    assert.strictEqual(await page.locator('#slotIn').getAttribute('autocapitalize'), 'words');
    await page.fill('#slotIn', 'maría de los ángeles');
    await page.locator('#next').click();
    await page.waitForSelector('#screen[data-t=gender]');
    has(await page.locator('#screen').innerText(), 'Para hablar de María de los Ángeles');
    assert.strictEqual((await vals(page)).buddy, 'María de los Ángeles');
    await page.getByRole('button', { name: 'Él', exact: true }).click();
    await page.waitForSelector('#screen[data-t=phrase]');
    has(await page.locator('#screen .card.phrase').innerText(), 'I talk about books with María de los Ángeles.');
    await clean(page, '320×449 «Muy grande», his friend');

    // Class 2: «¿Qué no lees?» without «ciencia ficción»; «Conversa» in the second voice; the chat says to tap, and with
    // «El español de cada frase: lo veo con un toque» its Spanish waits for «Ver en español» (A's tester, A-21)
    await leave(T.page); await T.page.context().close();
    page = await page0(T, { profile: B2({ es: 'tap' }) });
    await playTo(page, 'slot', { ask: '¿Qué no lees?' });
    const opts = await page.locator('#screen [data-a=slotPick]').allInnerTexts();
    assert.ok(opts.length >= 5 && !opts.some(x => /ciencia ficción/i.test(x)), 'what he reads is not offered: ' + opts.join(', '));
    await playTo(page, 'talk');
    const q = await page.locator('#screen .qcard .en').first().innerText();
    assert.strictEqual(await page.locator('#screen .qcard [data-a=play]').getAttribute('data-voice'), 'b', 'the question\'s button plays the friend\'s voice');
    await page.waitForFunction(f => window.__played.some(u => u.endsWith(f)), audioKey(q, 'b') + '-n.wav');
    assert.ok(!(await page.evaluate(f => window.__played.some(u => u.endsWith(f)), audioKey(q, 'a') + '-n.wav')), 'and not the learner\'s');
    await playTo(page, 'chat');
    await page.locator('#screen .chatopt').first().waitFor({ timeout: 15000 });
    has(await page.locator('#chatAsk').innerText(), 'Toca la que le responde.');
    has(await page.locator('#screen .chathead').innerText(), 'toca una de tus frases');
    assert.strictEqual(await page.locator('#screen .chat .bub .es, #screen .chatopt .es').count(), 0, 'no Spanish until a tap');
    await page.getByRole('button', { name: 'Ver en español' }).click();
    await page.locator('#screen .chatopt .es').nth(1).waitFor();
    assert.ok(await page.locator('#screen .chat .bub .es').count() >= 1, 'then every line has its Spanish');

    // The same chat when its recordings never come and the phone says nothing: it goes on, one line at a time
    for (const size of [{ width: 390, height: 664 }, { width: 320, height: 449, mg: true }]) {
      const where = `${size.width}×${size.height}${size.mg ? ' «Muy grande»' : ''}, no sound`;
      await leave(T.page); await T.page.context().close();
      page = await page0(T, { profile: B2(), size, mg: size.mg, stall: true, mute: true });
      await playTo(page, 'chat');
      const t0 = Date.now();
      for (let turn = 0; turn < 2; turn++) {
        await page.locator('#screen .chatopt:not([disabled])').nth(1).waitFor({ timeout: 10000 });   // was 48 to 104 s for the whole chat
        assert.ok(await page.evaluate(() => { const e = document.querySelector('#screen .chattap'), r = e && e.getBoundingClientRect(); return !!r && r.width > 20 && r.height > 10; }), where + ': «Toca la que le responde.» is shown');
        const p = JSON.parse(await page.evaluate(() => localStorage.getItem('ye-lesson'))), prof = await page.evaluate(() => JSON.parse(localStorage.getItem('roe-guest-v1')));
        const lesson = L.lessonFor(require('../../../content/lessons/reading-2.json'), 'he'), V = L.valuesFor(lesson, prof.vals.reading, { name: prof.name });
        const ls = CH.lines(CH.check(p.chat, lesson, V), lesson, V);
        await page.locator('#screen .chatopt:not([disabled])', { hasText: ls[turn].a.en }).click();
      }
      await page.locator('#chatDone').waitFor({ timeout: 8000 });
      assert.ok(Date.now() - t0 < 20000, `${where}: the chat took ${Date.now() - t0} ms`);
      const notes = await page.evaluate(() => window.__notes);
      assert.ok(notes.some(n => /Los audios no se escuchan/.test(n.text)), where + ': the top line says the sound is not coming: ' + JSON.stringify(notes));
      assert.ok(!notes.some(n => /seguir igual/.test(n.text) && !n.tap), where + ': never «Puedes seguir igual» with nothing to tap: ' + JSON.stringify(notes));
      await clean(page, where + ', the end');
    }
    await leave(page);
  }
};
