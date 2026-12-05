/* The browser test: a walk through the page at phone size (375×812), against the local server before a push
   and against the published site after a deploy:
     python3 tests/local_server.py --no-google &   node tests/live_check.js http://localhost:8765
     node tests/live_check.js https://d1r7cqnu0knji5.cloudfront.net
   The landing with the intro animation; the real first run of two learners (four screens at most before the first
   English phrase, what they wrote read back in one tap, the sound checked where the first phrase plays, the
   phone's back button and a reload at several points, the spoken class explained, "seguir solo aquí", the two-tap
   return, the animal after the class); sessions in sequence with the hand-off text and the tutor's summary, a
   checkpoint, the pets gate with each of its four answers, the learner's own gender, the generic topic, the
   two-tap log, the moments, the animal and its keepsakes, a version-1 profile and the design preview. Account
   mode is not covered: sign-in is off on the published site. Fails on any console error or failed request, on a
   slash form ("cansado/a"), a "pronto"/"adelantar", an unfilled slot or a score ("2 de 3 frases") on a screen,
   and on a screen wider than the phone. Speech is a stand-in. Needs Playwright (NODE_PATH may have to point at
   it). SHOTS=dir saves pictures. ONLY=3,5 runs only those sections. */
'use strict';
const assert = require('assert');
const { chromium } = require('playwright');
const BASE = (process.argv[2] || 'http://localhost:8765').replace(/\/$/, '');
const SHOTS = process.env.SHOTS || '';
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean).map(Number);
const stubs = () => {
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
    getVoices: () => [{ lang: 'en-US', name: 'en' }, { lang: 'es-MX', name: 'es' }], cancel() {},
    speak(u) { setTimeout(() => u.onend && u.onend(), 5); } } });
};
const errors = [];
let shots = 0;
const snap = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${String(++shots).padStart(2, '0')}-${name}.png`, fullPage: !!process.env.FULL }); };
const view = page => page.locator('#view').innerText();
const btn = (page, name, exact) => page.getByRole('button', { name, exact: !!exact }).first().click();
async function clean(page, where) {
  const t = await view(page);
  const bad = t.match(/[a-zñáéíóú]+\/[ao]s?(?![a-zñáéíóú])|\[[a-zñáéíóú]+|\bpronto\b|[Aa]delantar|undefined|\{[a-z]+\}|\d+ de \d+ (frases|sin)|[Ee]ntendiste \d|te entendió \d/g);
  assert.ok(!bad || bad.every(x => x === 'y/o'), `${where}: ${bad} in «${t.slice(0, 300)}»`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(wide <= 0, `${where}: the screen is ${wide}px wider than the phone`);
  return t;
}
// o: {width, height, font: root font size in percent, as a phone set to large text gives}
async function open(browser, o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: { width: o.width || 375, height: o.height || 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-CL' });
  // Never reaches the lesson generator (it costs money): the request is aborted first, and the route registered
  // after it (which Playwright tries first) answers every interest report "off".
  await ctx.route('**/api/interest**', r => r.abort());
  await ctx.route('**/api/interest**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"on": false}' }));
  await ctx.addInitScript(stubs);
  if (o.novoice) await ctx.addInitScript(() => { window.speechSynthesis.getVoices = () => []; });   // a phone that cannot read aloud
  if (o.font) await ctx.addInitScript(f => { const add = () => { const st = document.createElement('style'); st.textContent = `html, html.big0 { font-size: ${f}% !important; }`; document.head.appendChild(st); };
    if (document.head) add(); else document.addEventListener('DOMContentLoaded', add); }, o.font);
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push('page error: ' + e));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  return page;
}
/* The first run as far as the first class, then, unless o.stay, back to the home screen with the answers the
   first class would collect on its way (starting point, "cansado o cansada", the animal) already given, so the
   sections below can take the classes one by one from there.
   o: {name, door, g, animal, pick: [topic ids] | about: text, expectTopics: text the topics screen must show} */
const DOOR_ID = { 'Parto de cero': 'cero', 'Me defiendo': 'me-defiendo' };
const G_ID = { 'Como a ella': 'she', 'Como a él': 'he', 'Prefiero no decir': 'x' };
async function firstRun(page, o) {
  await page.goto(BASE + '/');
  await page.getByRole('button', { name: 'Empezar ahora' }).first().waitFor();
  await btn(page, 'Empezar ahora');
  await page.fill('#obName', o.name); await btn(page, 'Continuar');
  if (o.about) { await page.fill('#obAbout', o.about); await btn(page, 'Continuar'); }
  else await btn(page, 'Prefiero elegir de una lista');
  if (o.expectTopics) assert.ok((await view(page)).includes(o.expectTopics), 'topics screen: ' + (await view(page)).slice(0, 200));
  await snap(page, 'topics-' + o.name);
  for (const id of o.pick || []) await page.locator(`[data-a=obToggle][data-v="${id}"]`).click();
  await clean(page, 'topics');
  await btn(page, 'Empezar mi primera clase');
  await page.waitForSelector('#screen, [data-a=gateAns], [data-a=gateRow], #classCard');
  if (o.stay) return;
  await page.evaluate(([door, g, animal]) => {
    const p = JSON.parse(localStorage.getItem('roe-guest-v1'));
    p.door = door; p.gates = {}; p.avatar = { b: animal, w: {} };
    Object.assign(p.set, { pace: door === 'cero' ? 3 : 5, try: door !== 'cero', g, snd: 1 });
    localStorage.setItem('roe-guest-v1', JSON.stringify(p)); localStorage.removeItem('ye-lesson');
  }, [DOOR_ID[o.door || 'Parto de cero'], G_ID[o.g || 'Como a ella'], o.animal || '']);
  await page.goto(BASE + '/');
  await page.locator('#classCard').waitFor();
  assert.strictEqual(await page.locator('.hello .av').count(), o.animal ? 1 : 0, 'the animal is on the home screen only when one was chosen');
}
// The smallest thing a finger can tap on this screen is at least 44 px high (links inside a paragraph apart).
async function targets(page, where) {
  const small = await page.evaluate(() => [...document.querySelectorAll('#view button, #view a.btn, #view a.chip, #view summary, #nav button')]
    .filter(e => e.offsetParent && !e.disabled && e.getAttribute('aria-hidden') !== 'true').map(e => [Math.round(e.getBoundingClientRect().height), (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30)]).filter(x => x[0] < 44));
  assert.deepStrictEqual(small, [], where + ': tap targets under 44 px');
}
// Every picture is drawn (all its layers loaded) and carries one label; nothing about items not lived is on the screen.
async function pictures(page, where) {
  await page.waitForFunction(() => [...document.querySelectorAll('.av img')].every(i => i.complete), null, { timeout: 10000 });
  const bad = await page.evaluate(() => [...document.querySelectorAll('.av')].filter(a => !a.getAttribute('aria-label') || a.getAttribute('role') !== 'img'
    || [...a.querySelectorAll('img')].some(i => !i.complete || !i.naturalWidth || i.getAttribute('alt') !== '')).length);
  assert.strictEqual(bad, 0, where + ': a picture without its label or with a layer that did not load');
  const t = await view(page);
  for (const w of ['desbloque', 'bloquead', 'premio', 'gana ', 'ganar', 'ganaste', 'faltan', 'te falta', 'racha', 'puntos', 'colección', ' de 11', 'próximo recuerdo'])
    hasNot(t.toLowerCase(), w, where + ': keepsakes are never prizes, counted or announced');
  for (const k of NOT_LIVED) hasNot(t, k, where + ': an item is never shown before it is lived');
}
let NOT_LIVED = [];
/* Plays the class on screen to its last screen; returns what it showed.
   o.prefer: answers to tap where a question offers one of them (the stored value of the option). */
async function play(page, id, o) {
  const seen = [], es = [], slots = [], talk = [], intro = [], asked = [], heard = [], prefer = (o && o.prefer) || [];
  for (let guard = 0; guard < 300; guard++) {
    await page.waitForSelector('#screen, #cdone');
    if (!(await page.locator('#screen').count())) break;
    const t = await page.locator('#screen').getAttribute('data-t');
    seen.push(t);
    const text = await clean(page, id + ' ' + t);
    if (t === 'hunt') await btn(page, 'Todavía no');
    else if (t === 'intro' || t === 'listenIntro') { intro.push(text); await btn(page, 'Empezar', true); }
    else if (t === 'words0' || t === 'tip' || t === 'sound') await btn(page, 'Continuar');
    else if (t === 'slot') {
      slots.push(text);
      if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Luna');
      else {
        const values = await page.locator('#screen [data-a=slotPick]').evaluateAll(els => els.map(e => e.dataset.v));
        const want = prefer.find(v => values.includes(v));
        await page.locator('#screen [data-a=slotPick]').nth(want ? values.indexOf(want) : 0).click();
      }
      await btn(page, 'Continuar');
    } else if (t === 'gender') await btn(page, 'Ella', true);
    else if (t === 'confirm') { asked.push(text); await page.locator('#confirmYes').click(); }
    else if (t === 'learnerG') { asked.push(text); await page.locator(`[data-a=learnerG][data-v=${(o && o.g) || 'she'}]`).click(); }
    else if (t === 'recall') { await page.locator('[data-a=reveal]').click(); await btn(page, 'Me acordé'); }
    else if (t === 'try') { await page.locator('[data-a=reveal]').click(); await btn(page, 'Todavía no'); }
    else if (t === 'phrase') { es.push(text); await page.locator('#said').click(); }
    else if (t === 'ex') {
      if (await page.locator('#build').count()) {
        for (let k = 0; k < 40 && !(await page.getByText('✓ Eso es').count()); k++) {
          const pieces = page.locator('.piece:not(.used)'), n = await pieces.count();
          for (let j = 0, done = false; j < n && !done; j++) { const b = await page.locator('#build span').count(); await pieces.nth(j).click(); done = (await page.locator('#build span').count()) > b; }
        }
      } else for (let k = 0; k < 3 && !(await page.getByText('✓ Eso es').count()); k++) await page.locator('#screen .opt:not([disabled])').first().click();
      await page.getByText('✓ Eso es').waitFor(); await btn(page, 'Continuar');
    } else if (t === 'talk') { talk.push(text); await page.locator('#said').click(); }
    else if (t === 'ext') await btn(page, 'Sí, dos frases más');
    else if (t === 'listen') { heard.push(text); await btn(page, 'La entendí', true); await btn(page, 'Continuar'); }
    else if (t === 'minute') await btn(page, 'Listo, las dije');
    else if (t === 'askBack') { asked.push(text); await page.locator('#said').click(); asked.push(await page.locator('#reply').innerText()); await btn(page, 'Continuar'); }
    else throw new Error('unknown screen ' + t);
  }
  const end = await clean(page, id + ' end');
  return { seen, es: es.join(' | '), slots: slots.join(' | '), talk: talk.join(' | '), intro: intro.join(' | '), asked: asked.join(' | '), heard: heard.join(' | '), end };
}
// From the first of the last screens of a class to the steps of the spoken class, where its text can be read.
async function toTutor(page) {
  await page.locator('#cnext').click();
  await page.waitForSelector('#tutorYes, #handoff');
  if (await page.locator('#tutorYes').count()) await page.locator('#tutorYes').click();
  await page.locator('#gptOpen').waitFor();
}
/* Starts the class the home screen offers and plays it. o.gate: the answer to give when the topic asks its
   question first ({id, row} : row is the interest chosen when the answer leads to the generic topic). */
async function startClass(page, id, o) {
  o = o || {};
  await page.goto(BASE + '/');
  const card = await page.locator('#classCard').innerText();
  await clean(page, 'home before ' + id);
  if (!(await page.locator(`#classCard [data-a=start][data-v="${id}"]`).count())) await more(page);   // another of the learner's topics
  await page.locator(`#view [data-a=start][data-v="${id}"]`).first().click();
  await page.waitForSelector('#screen, [data-a=gateAns]');
  let gate = '';
  if (await page.locator('[data-a=gateAns]').count()) {
    assert.ok(o.gate, id + ' asks a question first and the test has no answer for it');
    gate = await clean(page, 'gate of ' + id);
    await snap(page, 'gate-' + id);
    await page.locator(`[data-a=gateAns][data-v="${o.gate.id}"]`).click();
    if (o.gate.row) { gate += ' | ' + await clean(page, 'gate route of ' + id); await snap(page, 'gate-route-' + id); await page.locator(`[data-a=gateRow][data-v="${o.gate.row}"]`).click(); }
  } else assert.ok(!o.gate, id + ' did not ask its question');
  const r = await play(page, o.plays || id, o);
  r.card = card; r.gate = gate;
  await snap(page, 'done-' + (o.plays || id));
  return r;
}
// Home shows one next step; the rest waits under «Más opciones» (tester round 2). Opens it when it is closed.
async function more(page) {
  await page.locator('#moreBtn').waitFor();
  if ((await page.locator('#moreBtn').getAttribute('aria-expanded')) !== 'true') await page.locator('#moreBtn').click();
  await page.locator('#moreOpts').waitFor();
}
// A learner who already has a profile on this phone.
async function seed(page, profile) {
  await page.goto(BASE + '/');
  await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, profile);
  await page.goto(BASE + '/');
  await page.locator('#classCard').waitFor();
}
const tab = async (page, v) => {   // the tabs are only on the main screens
  if (!(await page.locator(`#nav:not(.hidden) [data-a=tab][data-v=${v}]`).count())) { await page.goto(BASE + '/'); await page.locator('#classCard').waitFor(); }
  await page.locator(`[data-a=tab][data-v=${v}]`).click();
};
const ITEMS = ['Cartel de saludo', 'Disco de vinilo', 'Lentes de lectura', 'Ampolleta', 'Claqueta', 'Taza de café', 'Noche estrellada', 'Lentes de estrella', 'Audífonos', 'Libro', 'Biblioteca'];
const lived = (...names) => { NOT_LIVED = ITEMS.filter(n => !names.includes(n)); };
const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('roe-guest-v1')));
const has = (text, part, why) => assert.ok(text.includes(part), `${why || 'expected'} «${part}» in: ${text.slice(0, 700)}`);
const hasNot = (text, part, why) => assert.ok(!text.includes(part), `${why || 'not expected'} «${part}» in: ${text.slice(0, 700)}`);
const SET = { pace: 5, slow: 0.7, norm: 1, big: 0, es: 'show', mode: 'said', try: false, first: 'alone', g: 'he' };
// The spoken class is opened (the link is not followed) and the learner comes back with the tutor's summary.
async function note(page, text, expect) {
  await page.$eval('#gptOpen', el => { el.addEventListener('click', e => e.preventDefault()); el.click(); });
  await page.locator('#handoffWait').waitFor();
  has(await page.locator('#handoffWait').innerText(), '¿Cómo te fue con tu profe?', 'the two taps come first');
  await page.locator('#noteBox summary').click();
  await page.fill('#noteIn', text); await btn(page, 'Guardar el resumen');
  const done = await page.locator('#handoffDone').innerText();
  assert.ok(done.includes(expect) && !/\d de \d/.test(done), done);
  return done;
}

(async () => {
  const browser = await chromium.launch();
  let page, r, beforeCp = null;
  const section = async (k, title, fn) => {
    if (ONLY.length && !ONLY.includes(k)) return;
    page = await open(browser);
    await fn();
    await page.context().close();
    console.log(`[${k}] ${title}: ok`);
  };

  await section(1, 'the landing: the animation takes its place without moving the button, and plays', async () => {
    await page.goto(BASE + '/');
    await page.getByRole('button', { name: 'Empezar ahora' }).first().waitFor();
    const top0 = await page.evaluate(() => document.querySelector('[data-a=guest]').getBoundingClientRect().top);
    await page.locator('.yei-pic').waitFor();
    await page.waitForTimeout(1500);
    const land = await page.evaluate(() => ({ top: document.querySelector('[data-a=guest]').getBoundingClientRect().top,
      running: document.getAnimations().filter(a => a.playState === 'running').length, wide: document.documentElement.scrollWidth - innerWidth,
      small: Math.min(...[...document.querySelectorAll('.yei-in *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
        .map(e => parseFloat(getComputedStyle(e).fontSize) * document.querySelector('.yei-in').getBoundingClientRect().width / document.querySelector('.yei-in').offsetWidth)) }));
    assert.ok(Math.abs(land.top - top0) < 2, 'no layout jump: ' + top0 + ' -> ' + land.top);
    assert.ok(land.running > 0 && land.wide <= 0 && land.small >= 10.9, JSON.stringify(land));
    assert.ok(top0 < 560, 'the button is on the first screen, above the animation: ' + top0);
    const land2 = await clean(page, 'landing');
    has(land2, 'Es gratis. No pide tarjeta.'); hasNot(land2, 'tu propio ChatGPT'); hasNot(land2, 'profe de IA'); hasNot(land2, 'te entendió');
    await targets(page, 'landing');
    await snap(page, 'landing');
  });

  await section(2, 'a first run, Fórmula 1 sessions 1 to 3 with the hand-off and notes', async () => {
    await firstRun(page, { name: 'Camila', pick: ['formula1'], g: 'Como a ella', animal: 'cat-orange' });
    assert.ok(!(await page.locator('.intro-slot, .yei').count()), 'no animation above the lessons');
    r = await startClass(page, 'formula1-1');
    has(r.card, 'Tu primera clase'); has(r.card, 'La Fórmula 1 y yo', 'the card carries the class\'s own title');
    await toTutor(page);
    const hand = await page.locator('#handoffText').evaluate(e => e.textContent);
    for (const t of ['Camila', '1. I like Formula 1. = Me gusta la Fórmula 1.', 'RESUMEN DE CLASE', 'ninguna, es mi primera clase', 'Háblame en femenino.',
      'Ninguna otra palabra en inglés', 'Nunca me apures', 'si me quedo en silencio, dame tiempo', 'salúdame por mi nombre y di qué clase es', 'solo la bienvenida puede ser más larga']) has(hand, t);
    hasNot(hand, 'recuérdame en una oración la clase pasada', 'a first class has no class to recap');
    hasNot(hand, 'Trátame de', 'tú or usted only when she chose it (tester round 2)');
    assert.ok(hand.length <= 2900 && !/\d de \d/.test(hand), 'the text fits the link and carries no score: ' + hand.length);
    lived();
    assert.ok(!(await page.locator('.av').count()), 'no animal on the last screen of a class before anything was lived');
    await pictures(page, 'end of class 1');
    const done1 = await note(page, 'RESUMEN DE CLASE\nFrases bien: 1, 2\nFrases por repasar: 3\nNo alcanzamos: -\nComentario: Muy buen comienzo.\nFIN DEL RESUMEN', 'Estas vuelven en tu próximo repaso');
    has(done1, 'Estas ya te salen: I like Formula 1');
    lived('Audífonos');
    has(done1, 'Audífonos'); has(done1, 'De tu primera clase con tu profe');
    await pictures(page, 'first class with the tutor'); await snap(page, 'keepsake-tutor');
    assert.strictEqual((await stored(page)).avatar.w.head, 'head-headphones', 'the animal puts it on');
    r = await startClass(page, 'formula1-2');
    assert.ok(r.card.includes('Tu clase 2') && r.seen.includes('recall'), r.card);
    await toTutor(page);
    const hand2 = await page.locator('#handoffText').evaluate(e => e.textContent);
    has(hand2, 'algunas quedaron para repasar'); has(hand2, 'R1. '); has(hand2, 'recuérdame en una oración la clase pasada');
    assert.ok(!/\d de \d/.test(hand2), 'the last class is never sent as a count');
    hasNot(await note(page, 'NOTA DE CLASE\nFrases bien: -\nFrases por repasar: -\nNo alcanzamos: 1, 2, 3\nFIN DE NOTA', 'No alcanzaron a ver las frases'), 'Audífonos', 'only the first class with the tutor leaves a keepsake');
    r = await startClass(page, 'formula1-3');
    has(r.card, 'Tu clase 3');
    await toTutor(page);
    hasNot(await page.locator('#handoffText').evaluate(e => e.textContent), '0 de 0');
    await page.goto(BASE + '/');
    has(await page.locator('#classCard').innerText(), 'Tu clase 4');
    // a class left half way continues at the same screen after a reload
    await page.locator('#classCard [data-a=start]').first().click();
    await page.locator('#screen').waitFor();
    if (await page.locator('#screen[data-t=hunt]').count()) await btn(page, 'Todavía no');
    await page.locator('#screen[data-t=intro]').waitFor(); await btn(page, 'Empezar', true);
    await page.locator('#screen:not([data-t=intro])').waitFor();
    const at = await page.locator('#screen').getAttribute('data-t');
    await page.goto(BASE + '/');
    await btn(page, 'Continuar mi clase');
    assert.strictEqual(await page.locator('#screen').getAttribute('data-t'), at, 'the class continues where it stopped');
  });

  await section(3, 'pets, "Sí": the topic as it is, sessions 1 to 3, with a female cat and no forced adoption', async () => {
    await firstRun(page, { name: 'Ale', pick: ['pets'], g: 'Como a él', door: 'Me defiendo' });
    r = await startClass(page, 'pets-1', { gate: { id: 'yes' }, prefer: ['a female cat'] });
    for (const t of ['¿Tienes mascota?', 'Sí', 'No es mío, pero hay un animal que quiero mucho', 'Tuve uno, y ya no está conmigo']) has(r.gate, t, 'the gate shows');
    has(r.slots, 'una gata'); has(r.es, 'Tengo una gata.'); has(r.es, 'I have a cat.');
    r = await startClass(page, 'pets-2');
    hasNot(r.gate + r.slots, '¿Tienes mascota?', 'the question is asked once');
    r = await startClass(page, 'pets-3', { prefer: ["don't want"] });
    has(r.es, 'No quiero adoptar otra mascota.'); has(r.es, "I don't want to adopt another pet.");
    await tab(page, 'yo');
    has(await view(page), '¿Tienes mascota?', '"Sobre mí" shows the answer');
  });

  await section(4, 'pets, "No, pero hay un animal que quiero mucho": the same topic, nothing said about owning', async () => {
    await firstRun(page, { name: 'Rosa', pick: ['pets'], g: 'Como a ella', door: 'Me defiendo' });
    let all = '';
    for (let k = 1; k <= 3; k++) {
      r = await startClass(page, 'pets-' + k, k === 1 ? { gate: { id: 'loved' }, prefer: ['a female dog', "can't"] } : { prefer: ["can't", "don't want"] });
      all += r.es + ' | ' + r.talk + ' | ' + r.slots + ' | ' + r.end + ' | ';
      if (k === 1) { has(r.intro, 'Un animal que quiero mucho'); has(r.es, 'Mi animal favorito es una perra.'); has(r.es, 'My favorite animal is a dog.'); has(r.es, 'I love Luna a lot.'); has(r.es, 'Quiero mucho a Luna.'); hasNot(r.es, 'I love a dog a lot'); }
      if (k === 2) has(r.es, 'No tengo mascota.');
      if (k === 3) { has(r.es, 'No quiero adoptar una mascota.'); has(r.es, 'No puedo tener mascotas en casa.'); }
    }
    for (const t of ['Tengo un', 'Tengo dos', 'Mi mascota se llama', 'tu mascota y tú', '¿Qué mascota tienes?', 'I have a cat', "My pet's name is"]) hasNot(all, t, 'a learner without a pet never reads');
  });

  await section(5, 'pets, "No": the learner goes to the generic topic with the animals they like, sessions 1 to 3', async () => {
    await firstRun(page, { name: 'Tito', pick: ['pets'], g: 'Como a él', door: 'Me defiendo' });
    r = await startClass(page, 'pets-1', { gate: { id: 'no', row: 'cats' }, plays: 'my-interest-1' });
    has(r.gate, '¿Qué animales te gustan más?'); has(r.intro, 'Entonces tus clases van a hablar de lo que te gusta: los gatos.');
    has(r.es, 'I like cats.'); has(r.es, 'Me gustan los gatos.'); has(r.es, 'Me gustan mucho los gatos.'); hasNot(r.es + r.talk, 'ver gatos');
    let cats = r.es + r.talk + r.slots;
    const p = await stored(page);
    assert.deepStrictEqual([p.topics, p.interests, p.classes.map(c => c.lesson)], [[], ['cats'], ['my-interest-1']]);
    for (const k of [2, 3]) {
      r = await startClass(page, 'my-interest-' + k);
      hasNot(r.card, 'Gatos y mascotas'); has(r.card, 'los gatos');
      cats += r.es + r.talk + r.slots;
    }
    for (const t of ['Veo gatos', 'see cats', 'lo haces', 'hacerlo']) hasNot(cats, t, 'someone who likes cats is never made to say they do something with them');
    has(cats, '¿Te gustan los gatos?');
    has(r.es, 'cats');
    await page.goto(BASE + '/');
    has(await page.locator('#classCard').innerText(), 'Mi día a día', 'after the three generic classes the path goes on');
  });

  await section(6, 'pets-8, a man with a female cat: his feeling is his, her health is hers', async () => {
    await seed(page, { v: 2, name: 'Juan', door: 'me-defiendo', topics: ['pets'], interests: [], set: SET, gates: { pets: 'yes' },
      vals: { pets: { petname: 'Luna', 'pron:petname': 'she', pet: 'a female cat' } },
      classes: [1, 2, 3, 4, 5, 6, 7].map(k => ({ lesson: 'pets-' + k, date: '2026-12-01', values: {}, t: 'x', n: 5, self: { how: 'ok' } })) });
    r = await startClass(page, 'pets-8', { prefer: ['worried', 'healthy'] });
    has(r.es, 'Estaba preocupado.'); has(r.es, 'Ella está sana.'); has(r.es, "She's healthy.");
    has(r.talk, '¿Estabas nervioso?'); hasNot(r.es + r.talk + r.slots, 'preocupada'); hasNot(r.es + r.talk, 'nerviosa');
  });

  await section(7, 'data-science-1 as "ella", "él" and "prefiero no decir", and the switch under "Sobre mí"', async () => {
    for (const [g, word, other] of [['Como a ella', 'Soy científica de datos.', 'científico'], ['Como a él', 'Soy científico de datos.', 'científica'],
      ['Prefiero no decir', 'Soy científico o científica de datos.', '/']]) {
      if (g !== 'Como a ella') { await page.context().close(); page = await open(browser); }
      await firstRun(page, { name: 'Ale', pick: ['data-science'], g, door: 'Me defiendo' });
      r = await startClass(page, 'data-science-1');
      has(r.es, word); has(r.slots, word.slice(4, -1)); hasNot(r.es, other === '/' ? 'científico/a' : other + ' de datos.');
      has(r.end, word, 'the last screen of the class');
      if (g !== 'Prefiero no decir') continue;
      // "Sobre mí": the phrases already learned are rewritten at once, each way
      const mine = async () => { await tab(page, 'frases'); return clean(page, 'Mis frases'); };
      const sw = async v => { await tab(page, 'yo'); await page.locator(`#settings [data-a=setG][data-v="${v}"]`).click();
        assert.ok(await page.locator(`#settings [data-a=setG][data-v="${v}"].sel`).count(), 'the choice is marked'); };
      has(await mine(), 'Soy científico o científica de datos.');
      await sw('she'); has(await mine(), 'Soy científica de datos.'); assert.strictEqual((await stored(page)).set.g, 'she');
      await sw('he'); has(await mine(), 'Soy científico de datos.');
      await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
      assert.strictEqual((await stored(page)).set.g, 'he', 'kept after a reload');
      has(await mine(), 'Soy científico de datos.');
      await snap(page, 'sobre-mi-switch');
    }
  });

  await section(8, '"¿solo o sola?" is asked once, right before the first screen that needs it', async () => {
    const set = Object.assign({}, SET); delete set.g;
    await seed(page, { v: 2, name: 'Marta', door: 'me-defiendo', topics: ['formula1'], interests: [], set, vals: {}, classes: [], avatar: { b: '', w: {} } });
    assert.ok(!(await page.locator('#askG').count()), 'nothing is asked on the home screen');
    r = await startClass(page, 'formula1-1', { g: 'she' });
    has(r.asked, '¿Escribimos «solo» o «sola»?');
    assert.ok(r.seen.indexOf('learnerG') > r.seen.indexOf('phrase') && r.seen.indexOf('learnerG') < r.seen.lastIndexOf('slot'), 'asked in its place, not at the start: ' + r.seen.join(' '));
    has(r.slots, 'sola'); hasNot(r.slots, 'solo o sola');
    assert.strictEqual((await stored(page)).set.g, 'she');
    await snap(page, 'ask-once');
    await tab(page, 'yo');
    assert.ok(await page.locator('#settings [data-a=setG][data-v=she].sel').count(), '"Sobre mí" shows the answer');
    r = await startClass(page, 'formula1-2');
    assert.ok(!r.seen.includes('learnerG'), 'and is not asked again');
    await page.goto(BASE + '/');
    await tab(page, 'yo');
    await page.locator('[data-a=factEdit][data-v=who]').click();
    has(await view(page), 'sola'); hasNot(await view(page), 'solo o sola');
  });

  await section(9, 'daily-life 1 to 6: nobody says they like where they live, and the checkpoint counts', async () => {
    await firstRun(page, { name: 'Elena', pick: ['daily-life'], g: 'Como a ella', door: 'Me defiendo', animal: 'dog-quiltro' });
    lived();
    let all = '';
    for (let k = 1; k <= 6; k++) {
      r = await startClass(page, 'daily-life-' + k, { prefer: ['noisy', 'retired'] });
      all += r.es + ' | ' + r.talk + ' | ';
      if (k < 6) { assert.ok(!(await page.locator('.av').count()), 'a lesson leaves no keepsake and shows no animal'); await pictures(page, 'end of daily-life-' + k); }
      if (k === 5) beforeCp = await stored(page);
      if (k === 6) { has(r.intro, 'Vas a oír tus frases en inglés'); has(r.heard, '¿No suena? Ver la frase escrita'); }
      if (k === 1) { has(r.es, 'Soy jubilada.'); has(r.slots, 'trabajo en una oficina'); }
      if (k === 4) { has(r.es, 'Mi barrio es ruidoso.'); has(r.es, 'My neighborhood is noisy.'); has(r.talk, '¿Cómo es tu barrio?'); has(r.talk, '¿Eres una persona de mañanas?'); }
    }
    hasNot(all, 'Me gusta donde vivo'); hasNot(all, 'I like where I live');
    assert.ok(/sin ver el español/.test(r.end) && !/\d+ de \d+/.test(r.end), 'the checkpoint is told in words, never as a count: ' + r.end.slice(0, 300));
    // the checkpoint leaves a keepsake, said in one quiet line under the result
    lived('Libro');
    const kp = await page.locator('#cpResult .keepsake').innerText();
    has(kp, 'Libro'); has(kp, 'Del repaso en que contaste quién eres en un minuto');
    await pictures(page, 'checkpoint 6'); await snap(page, 'keepsake-checkpoint');
    assert.strictEqual((await stored(page)).avatar.w.held, 'held-book');
    await page.locator('#cpResult .kp').click();
    has(await clean(page, 'the memory of the checkpoint'), 'Sus recuerdos');
    has(await page.locator('.av.big').getAttribute('aria-label'), 'Perro mestizo con libro');
    await pictures(page, 'memories after the checkpoint');
  });

  await section(10, 'one reviewed lesson of trades, health, family and music', async () => {
    for (const [topic, g, slots, es] of [['trades', 'Como a él', ['mecánico', 'maestro'], ''], ['health', 'Como a ella', ['TENS', 'enfermera', 'en atención primaria'], 'Soy enfermera.'],
      ['family', 'Prefiero no decir', ['tía', 'tío'], ''], ['music', 'Como a ella', [], 'De los artistas, me gusta más Luna.']]) {
      if (topic !== 'trades') { await page.context().close(); page = await open(browser); }
      await firstRun(page, { name: 'Ale', pick: [topic], g, door: 'Me defiendo' });
      r = await startClass(page, topic + '-1');
      for (const t of slots) has(r.slots, t, topic);
      if (es) has(r.es, es, topic);
      hasNot(r.slots, '(', topic + ': nothing in parentheses is said aloud');
    }
  });

  await section(11, 'the generic topic from the text, and a text that matches nothing', async () => {
    await firstRun(page, { name: 'Pedro', about: 'Me gusta la pesca', g: 'Como a él', expectTopics: 'Todavía no tengo clases hechas a mano sobre la pesca' });
    r = await startClass(page, 'my-interest-1');
    has(r.es, 'I like fishing.'); has(r.es, 'I love fishing very much.'); has(r.es, 'I watch videos about fishing.'); has(r.es, 'Veo videos sobre la pesca.');
    for (const t of ['I go fishing', 'Voy de pesca']) hasNot(r.es + r.talk, t, 'liking fishing is not going fishing');
    await toTutor(page);
    const fish = await page.locator('#handoffText').evaluate(e => e.textContent);
    has(fish, '1. I like fishing. = '); has(fish, 'Lo que conté de mí: "Me gusta la pesca"');
    await page.context().close(); page = await open(browser);
    await firstRun(page, { name: 'Rosa', about: 'xyzzy qwerty plugh', pick: ['cooking'], expectTopics: 'Todavía no tengo clases sobre eso' });
  });

  await section(12, 'the day: the two-tap log, a moment in one tap, its keepsake and its memory, kept after a reload', async () => {
    await firstRun(page, { name: 'Carmen', pick: ['cooking'], g: 'Como a ella', animal: 'cat-orange' });
    lived();
    await pictures(page, 'home, first day');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato naranja');
    await more(page);
    // the log: what, then how much
    has(await page.locator('#logCard').innerText(), '¿Tuviste inglés hoy?');
    assert.ok(!(await page.locator('#logDone').count()));
    assert.strictEqual(await page.locator('.week span.on').count(), 0);
    await page.locator('[data-a=logWhat][data-v=song]').click();
    has(await page.locator('#logCard').innerText(), '¿Cuánto entendiste?');
    await page.locator('[data-a=logHow][data-v="1"]').click();
    has(await page.locator('#logDone').innerText(), '🎵');
    assert.strictEqual(await page.locator('.week span.on').count(), 1, 'today is marked in the week');
    let p = await stored(page);
    assert.deepStrictEqual(p.log.map(e => [e.w, e.u]), [['song', 1]]); assert.strictEqual(p.days, 1);
    // the moments: the next two, the rest behind "Otra cosa", one tap to record
    assert.deepStrictEqual(await page.locator('#momentsCard [data-a=ms]').evaluateAll(els => els.map(e => e.dataset.v)), ['said_it', 'caught_word'], 'the next two moments');
    await btn(page, 'Ver más momentos');
    assert.strictEqual(await page.locator('#momentsCard [data-a=ms]').count(), 8);
    await page.locator('#momentsCard [data-a=ms][data-v=caught_word]').click();
    lived('Disco de vinilo');
    let card = await page.locator('#msCard').innerText();
    has(card, 'Anotado en tu bitácora'); has(card, 'Reconocí una palabra mía en una canción o un video');
    has(card, 'Tu animal guarda un recuerdo de este día'); has(card, 'Disco de vinilo'); has(card, 'Del día que reconociste una palabra tuya en una canción o un video');
    await page.fill('#msWhere', 'En una canción en la radio'); await btn(page, 'Guardar', true);
    has(await page.locator('#msCard').innerText(), 'En una canción en la radio');
    await clean(page, 'home after a moment'); await pictures(page, 'home after a moment'); await snap(page, 'moment-keepsake');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato naranja con disco de vinilo', 'the animal on the home screen has it on');
    p = await stored(page);
    assert.ok(p.ms.caught_word.d && p.ms.caught_word.w === 'En una canción en la radio');
    assert.deepStrictEqual(p.avatar, { b: 'cat-orange', w: { held: 'held-vinyl' } }, 'the profile keeps the animal and what it has on, nothing else');
    // tap the keepsake: the memory
    await page.locator('#msCard .kp').click();
    let mem = await clean(page, 'memories');
    has(mem, 'Sus recuerdos'); has(mem, 'Disco de vinilo'); has(mem, 'Anotaste: «En una canción en la radio»'); has(mem, 'Tu animal lleva puesto este recuerdo.');
    await pictures(page, 'memories'); await snap(page, 'memories');
    await btn(page, 'Quitárselo');
    has(await view(page), 'Tu animal no lleva puesto este recuerdo.');
    assert.strictEqual(await page.locator('.av.big').getAttribute('aria-label'), 'Gato naranja');
    await btn(page, 'Ponérselo');
    assert.strictEqual(await page.locator('.av.big').getAttribute('aria-label'), 'Gato naranja con disco de vinilo');
    // after a reload everything is still there: the log, the moment, the animal with its keepsake
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    has(await page.locator('#logDone').innerText(), '🎵');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato naranja con disco de vinilo');
    assert.deepStrictEqual(await page.locator('#momentsCard [data-a=ms]').evaluateAll(els => els.map(e => e.dataset.v)), ['said_it', 'read_it'], 'a recorded moment is not offered again');
    await page.locator('.hello [data-a=mem]').click();
    has(await view(page), 'Sus recuerdos'); await btn(page, 'Volver');
    // "Mi avance": the moment with its date, its place and its keepsake; a second moment from there
    await tab(page, 'avance');
    let av = await clean(page, 'Mi avance');
    has(av, 'En una canción en la radio'); has(av, 'Disco de vinilo');
    assert.strictEqual(await page.locator('#moments .rung.got').count(), 1);
    assert.strictEqual(await page.locator('.hello .av').count(), 1, 'the animal is on the moments view');
    await pictures(page, 'Mi avance');
    await page.locator('#moments [data-a=ms][data-v=by_accident]').click();
    lived('Disco de vinilo', 'Noche estrellada');
    has(await page.locator('#msCard').innerText(), 'Noche estrellada');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato naranja con disco de vinilo, sobre un fondo de noche estrellada');
    await pictures(page, 'Mi avance, two moments'); await snap(page, 'avance');
    // small phone and the largest text: nothing spills, on the views with the animal
    await tab(page, 'yo');
    await page.locator('#settings [data-a=setBig][data-v="2"]').click();
    await page.setViewportSize({ width: 320, height: 640 });
    has(await page.locator('#animalMine').innerText(), 'Gato naranja');
    await clean(page, 'Sobre mí at 320 px, largest text');
    await page.locator('#animalMine [data-a=mem]').click();
    await clean(page, 'memories at 320 px, largest text'); await snap(page, 'memories-320-big');
    await btn(page, 'Cambiar de animal');
    await clean(page, 'choosing at 320 px, largest text'); await snap(page, 'animals-320-big');
    await page.locator('[data-a=animalSet][data-v=owl]').click();
    has(await page.locator('#animalMine').innerText(), 'Búho');
    await tab(page, 'hoy');
    await clean(page, 'home at 320 px, largest text');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Búho con disco de vinilo', 'another animal keeps the same keepsakes');
    await tab(page, 'avance'); await clean(page, 'Mi avance at 320 px, largest text');
    // "Prefiero no tener animal": the animal leaves every screen, the moments stay
    await tab(page, 'yo'); await page.locator('#animalMine [data-a=animalEdit]').click();
    await btn(page, 'Prefiero no tener animal');
    assert.strictEqual(await page.locator('.av').count(), 0);
    await tab(page, 'avance');
    assert.strictEqual(await page.locator('.av, .kp').count(), 0, 'no animal, no keepsake lines');
    assert.strictEqual(await page.locator('#moments .rung.got').count(), 2);
    await tab(page, 'hoy');
    assert.ok(!(await page.locator('#animalCard').count()), 'and the question is not asked again');
  });

  await section(13, 'a profile from before the animals: asked once on the home screen, and what was lived is already kept', async () => {
    await seed(page, { v: 2, name: 'Marta', door: 'me-defiendo', topics: ['formula1'], interests: [], set: SET, vals: {},
      ms: { read_it: { d: '2026-11-20', w: 'En el metro' }, laughed: { d: '2026-11-28' } }, cp: {},
      classes: [{ lesson: 'formula1-1', date: '2026-11-18', values: {}, t: 'Yo y mi tema', n: 3, self: { how: 'ok' } }] });
    lived();
    assert.strictEqual(await page.locator('.av').count(), 0, 'no animal until one is chosen');
    await more(page);
    has(await page.locator('#animalCard').innerText(), 'un animal puede acompañarte', 'offered quietly on home, on a day after the first class');
    await clean(page, 'home with the question'); await pictures(page, 'home with the question'); await snap(page, 'animal-card');
    assert.ok((await stored(page)).avatar == null, 'looking answers nothing');
    await btn(page, 'Ver los animales');
    assert.strictEqual(await page.locator('[data-a=animalSet]').first().getAttribute('data-v'), 'cat-orange', 'a cat comes first');
    await clean(page, 'choosing'); await pictures(page, 'choosing');
    await page.locator('[data-a=animalSet][data-v=cat-tuxedo]').click();
    await page.locator('#classCard').waitFor();
    lived('Lentes de lectura', 'Lentes de estrella', 'Audífonos');
    assert.ok(!(await page.locator('#animalCard').count()), 'the card leaves when answered');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato de esmoquin con lentes de estrella y audífonos', 'it has on the newest keepsake of each kind');
    assert.deepStrictEqual((await stored(page)).avatar, { b: 'cat-tuxedo', w: {} });
    await page.locator('.hello [data-a=mem]').click();
    const mem = await clean(page, 'memories of an older profile');
    for (const t of ['Lentes de estrella', 'Lentes de lectura', 'Audífonos', 'De tu primera clase con tu profe']) has(mem, t);
    await pictures(page, 'memories of an older profile');
    await page.locator('[data-a=memOpen][data-v="ms:read_it"]').click();
    has(await view(page), 'Fue el 20 nov. Anotaste: «En el metro»'); has(await view(page), 'Tu animal no lleva puesto este recuerdo.');
    await btn(page, 'Ponérselo');
    has(await page.locator('.av.big').getAttribute('aria-label'), 'con lentes de lectura y audífonos');
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato de esmoquin con lentes de lectura y audífonos', 'kept after a reload');
    assert.ok(!(await page.locator('#animalCard').count()), 'asked once');
    // "Prefiero no elegir ahora" also answers it
    await page.context().close(); page = await open(browser);
    await seed(page, { v: 2, name: 'Luis', door: 'cero', topics: ['formula1'], interests: [], set: SET, vals: {},
      classes: [{ lesson: 'formula1-1', date: '2026-11-18', values: {}, t: 'Yo y mi tema', n: 3, solo: 1 }] });
    await more(page);
    await btn(page, 'Ahora no');
    assert.ok(!(await page.locator('#animalCard, .av').count()));
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    assert.ok(!(await page.locator('#animalCard, .av').count()), 'not asked again');
    await tab(page, 'yo');
    has(await page.locator('#animalMine').innerText(), 'Elegir un animal');
  });

  await section(14, 'a version-1 profile: name and "about" kept, told plainly, set up again', async () => {
    await page.goto(BASE + '/');
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify({ name: 'Jorge', level: 'basico', about: 'Soy mecánico y me gusta el fútbol', lessons: [1, 2, 3], points: 120, facts: [] })); });
    await page.goto(BASE + '/');
    await page.getByText('Actualizamos Ya Entendí').waitFor();
    const v1 = await clean(page, 'version 1');
    has(v1, 'tu avance anterior no se pudo conservar'); has(v1, 'Guardamos tu nombre y lo que nos contaste de ti');
    await snap(page, 'v1');
    await btn(page, 'Continuar');
    assert.strictEqual(await page.inputValue('#obName'), 'Jorge'); await btn(page, 'Continuar');
    assert.strictEqual(await page.inputValue('#obAbout'), 'Soy mecánico y me gusta el fútbol'); await btn(page, 'Continuar');
    has(await view(page), 'Tus clases van a tratar de:');
    await btn(page, 'Empezar mi primera clase');
    await page.locator('#screen').waitFor();
    const p = await stored(page);
    assert.deepStrictEqual([p.v, p.name, p.about, p.door, p.classes], [2, 'Jorge', 'Soy mecánico y me gusta el fútbol', 'otra-vez', []]);
    assert.ok(p.topics.length > 0 && !('points' in p) && !('lessons' in p), JSON.stringify(p.topics));
    await page.goto(BASE + '/'); await page.locator('#screen').waitFor();
    hasNot(await view(page), 'Actualizamos Ya Entendí', 'said once');
  });

  await section(15, 'the design preview: reachable, not indexed, and nothing on the page links to it', async () => {
    for (const path of ['/preview/design/', '/preview/design/index.html', '/preview/design/r/30-avatar.html', '/preview/design/r/13-lesson-repeat.html']) {
      await page.goto(BASE + path);
      assert.strictEqual(await page.locator('meta[name=robots]').getAttribute('content'), 'noindex', path);
      // the mock-ups load their pictures lazily, so each file is asked for
      for (const src of await page.evaluate(() => [...new Set([...document.images].map(i => i.src))])) assert.strictEqual((await page.request.get(src)).status(), 200, src);
      assert.ok(await page.evaluate(() => document.fonts.ready.then(() => document.documentElement.scrollWidth <= innerWidth)), path + ' fits the phone');
    }
    await page.goto(BASE + '/preview/design/');
    await page.getByRole('link', { name: 'Mi animal y sus recuerdos' }).click();
    await page.waitForURL('**/preview/design/r/30-avatar.html');
    // Every script the page loads (js/logic.js, the files of js/app/, js/player.js), read from the page itself.
    const scripts = [...(await (await page.request.get(BASE + '/')).text()).matchAll(/<script src="([^"]+)"/g)].map(m => '/' + m[1]);
    assert.ok(scripts.includes('/js/app/boot.js') && scripts.includes('/js/player.js'), 'the page loads its scripts: ' + scripts);
    for (const f of ['/', ...scripts, '/intro/intro.js']) {
      const res = await page.request.get(BASE + f);
      assert.strictEqual(res.status(), 200, f);
      hasNot(await res.text(), 'preview', f + ' does not mention the preview');
    }
  });

  const onSite = async where => assert.ok((await page.url()).startsWith(BASE) && await page.locator('#view').count(), where + ': the back button stays on the site');
  const check = async where => { const t = await clean(page, where); await targets(page, where); await snap(page, where.replace(/[^a-z0-9]+/gi, '-')); return t; };

  await section(16, 'Camila, 390×844: four screens to her first phrase, Luna read from her own words, back and reload, the spoken class, the animal after', async () => {
    await page.context().close(); page = await open(browser, { width: 390, height: 844 });
    await page.goto(BASE + '/');
    await page.getByRole('button', { name: 'Empezar ahora' }).first().waitFor();
    await btn(page, 'Empezar ahora');
    let screens = 1;   // 1: the name
    await page.fill('#obName', 'Camila'); await check('camila name'); await btn(page, 'Continuar');
    screens++;         // 2: what she likes
    await page.fill('#obAbout', 'me encantan los gatos, tengo una gata que se llama Luna'); await check('camila about');
    // a reload in the middle of the first run goes on where she was, with what she wrote
    await page.reload(); await page.locator('#obAbout').waitFor();
    assert.strictEqual(await page.inputValue('#obAbout'), 'me encantan los gatos, tengo una gata que se llama Luna', 'her text is kept through a reload');
    // back, first point: the first run. The screen before, her answers still there, the site still open.
    await page.goBack(); await page.locator('#obName').waitFor(); await onSite('first run');
    assert.strictEqual(await page.inputValue('#obName'), 'Camila');
    await btn(page, 'Continuar');
    assert.strictEqual(await page.inputValue('#obAbout'), 'me encantan los gatos, tengo una gata que se llama Luna');
    await btn(page, 'Continuar');
    screens++;         // 3: her topic and what the first class is
    const topics = await check('camila topics');
    has(topics, '🐱 Gatos y mascotas'); has(topics, 'Tu primera clase dura unos seis minutos'); has(topics, 'nadie te pone nota');
    await btn(page, 'Empezar mi primera clase');
    await page.locator('#screen[data-t=confirm]').waitFor();
    screens++;         // 4: what she already said, to confirm in one tap
    const conf = await check('camila confirm');
    for (const t of ['Tu gata se llama Luna, ¿cierto?', 'Me encantan los gatos.', 'Tengo una gata.', 'Mi mascota se llama Luna.']) has(conf, t);
    for (const t of ['¿Tienes mascota?', '¿Qué mascota tienes?', 'tu gato', '¿Cómo se llama']) hasNot(conf, t, 'what she said is not asked again');
    await page.locator('#confirmYes').click();
    await page.locator('#screen[data-t=phrase]').waitFor();
    assert.strictEqual(screens, 4, 'screens between the landing and the first English phrase');
    let first = await check('camila first phrase');
    for (const t of ['I love cats.', 'Me encantan los gatos.', 'Así se lee:', 'La línea azul se lee como si fuera español', 'Toca el botón oscuro para escuchar tu frase.']) has(first, t);
    assert.deepStrictEqual((await stored(page)).vals.pets, { animal: 'cats', pet: 'a female cat', petname: 'Luna' });
    // the sound is checked here, when the first phrase plays
    assert.ok(!(await page.locator('#sndAsk').count()));
    await page.locator('#screen [data-a=play]').first().click();
    has(await page.locator('#sndAsk').innerText(), '¿Se escuchó bien?');
    await page.locator('[data-a=sndNo]').click();
    has(await page.locator('#noSound').innerText(), 'Revisa que tu teléfono no esté en silencio');
    assert.strictEqual((await stored(page)).set.snd, 1, 'asked once');
    // the microphone is tried when she first chooses it; here it hears nothing, says so, and she goes on without it
    if (await page.locator('[data-a=micOn]').count()) {
      await page.locator('[data-a=micOn]').click();
      await page.getByText('No alcancé a escuchar').waitFor({ timeout: 15000 });
      await page.locator('[data-a=micOff]').click();
      assert.ok(!(await page.locator('[data-a=micOn], [data-a=mic]').count()), 'the microphone is not offered again after "Seguir sin micrófono"');
    }
    await page.locator('#said').click();
    await page.getByText('I have a cat.').first().waitFor();
    has(await view(page), 'Tengo una gata.');
    // back, second point: inside the class. The phrase before.
    await page.goBack(); await page.getByText('I love cats.').first().waitFor(); await onSite('class');
    // a reload inside the first class goes on at the same phrase
    await page.reload(); await page.locator('#screen[data-t=phrase]').waitFor();
    has(await view(page), 'I love cats.');
    hasNot(await view(page), '¿Se escuchó bien?');
    r = await play(page, 'pets-1 as Camila');
    assert.ok(!r.seen.includes('gender') && !r.seen.includes('intro') && r.seen.filter(x => x === 'slot').length === 1, 'only the one thing she had not said is asked: ' + r.seen.join(' '));
    has(r.es, "My pet's name is Luna."); has(r.slots, '¿Cuál te describe mejor?');
    await check('camila class finished');
    for (const t of ['¡Clase terminada, Camila!', 'I love cats.']) has(r.end, t);
    for (const t of ['ChatGPT', 'Mañana', 'animal que te acompañe', 'YouTube']) hasNot(r.end, t, 'one thing at a time');
    // the spoken class: what it is, before any button
    await page.locator('#cnext').click();
    const ex = await check('camila tutor explained');
    for (const t of ['Es opcional', 'ChatGPT, una aplicación de otra empresa que te contesta con voz', 'Sí, muéstrame cómo', 'Hoy prefiero seguir solo aquí']) has(ex, t);
    assert.ok(!/pegar|portapapeles|prompt|\blink\b|copiar/i.test(ex), 'no technical words before she chooses');
    assert.ok(!(await page.locator('#gptOpen').count()), 'no button to another app on this screen');
    await page.locator('#tutorYes').click();
    const steps = await check('camila tutor steps');
    for (const t of ['Se abre otra ventana', 'alguien de tu casa', 'saltarte este paso', 'flecha que apunta hacia arriba, a la derecha', 'para enviar', 'redondo', '«hola profe»', '«quiero terminar»', 'son dos toques',
      'Tu clase ya está completa', 'una aplicación de otra empresa', 'está bien saltarlo', 'puede limitar el tiempo de voz', 'Hoy prefiero seguir solo aquí']) has(steps, t);
    for (const t of ['pantallas pueden estar en inglés', 'se crea con un correo', ' ,']) hasNot(steps, t, 'no English sign-up pushed on a learner with no English (tester round 2)');
    assert.ok(!/portapapeles|prompt|\blink\b/i.test(steps));
    const hand = await page.locator('#handoffText').evaluate(e => e.textContent), href = await page.locator('#gptOpen').getAttribute('href');
    for (const t of ['Soy Camila', 'Lo que conté de mí: "me encantan los gatos, tengo una gata que se llama Luna"', '2. I have a cat. = Tengo una gata.', "3. My pet's name is Luna. = Mi mascota se llama Luna.",
      'Soy Camila y estoy aprendiendo inglés.', 'Ninguna otra palabra en inglés', 'RESUMEN DE CLASE']) has(hand, t);
    for (const t of ['Chile', 'Soy mujer', 'Soy hombre']) hasNot(hand, t, 'never a fact she did not give');
    assert.ok(href.startsWith('https://chatgpt.com/?q=') && decodeURIComponent(href.split('?q=')[1]) === hand, 'the link carries the whole text');
    console.log(`    hand-off of her first class: ${hand.length} characters, link ${href.length} bytes`);
    // back, third point: the steps of the spoken class. The explanation again.
    await page.goBack(); await page.locator('#tutorExplain').waitFor(); await onSite('spoken class');
    await page.locator('#tutorYes').click();
    await page.$eval('#gptOpen', el => { el.addEventListener('click', e => e.preventDefault()); el.click(); });
    await page.locator('#handoffWait').waitFor();
    const wait = await check('camila back from the tutor');
    assert.ok(wait.indexOf('¿Cómo te fue con tu profe?') >= 0 && wait.indexOf('¿Cómo te fue con tu profe?') < wait.indexOf('resumen'), 'the two taps come first, the summary is the second way');
    has(wait, 'Puedes traerlo (opcional)');
    await page.locator('[data-a=twoHow][data-v=mas-o-menos]').click();
    has(await view(page), '¿Cuál frase te costó más?');
    await page.locator('[data-a=twoHard][data-v="2"]').click();
    const done = await check('camila tutor recorded');
    has(done, 'Te fue más o menos.'); has(done, 'La que más te costó: I have a cat. Vuelve en tu próximo repaso.');
    assert.ok(!/\d de \d|\.\./.test(done), done);
    // after the spoken class, home: no animal, no starting point, no hour (tester round 1, decision 3)
    await page.locator('#cnext').click();
    await page.locator('#classCard').getByText('Lo que hago por mi mascota').waitFor();
    const home = await check('camila home');
    has(home, 'Lo que hago por mi mascota', 'the next class by its own title'); hasNot(home, 'Yo y mi tema');
    assert.strictEqual(await page.locator('.hello .av, #animalCard').count(), 0, 'no animal offered on the day of the first class');
    let p = await stored(page);
    assert.deepStrictEqual([p.avatar, p.door, p.classes[0].self, p.gates.pets], [null, '', { how: 'mas-o-menos', hard: 2 }, 'yes']);
    // another day: nothing she answered is asked again
    await page.reload(); await page.locator('#classCard').waitFor();
    r = await startClass(page, 'pets-2');
    assert.ok(!r.gate && !r.seen.includes('gender') && !r.seen.includes('confirm'), r.seen.join(' '));
    hasNot(r.slots, '¿Cómo se llama'); has(r.es, 'Luna');
    await page.goto(BASE + '/'); await tab(page, 'yo');
    const yo = await check('camila sobre mi');
    has(yo, '¿Cómo se llama tu gata?'); hasNot(yo, 'tu gato o tu mascota');
  });

  await section(17, 'Hernán, 360×780 with large text: football first, the Colo read from his words, "seguir solo aquí", the back button', async () => {
    await page.context().close(); page = await open(browser, { width: 360, height: 780, font: 149 });
    await page.goto(BASE + '/');
    await page.getByRole('button', { name: 'Empezar ahora' }).first().waitFor();
    assert.ok(Math.abs(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize)) - 23.84) < 0.5, 'the large text is on');
    await page.locator('.yei-pic').waitFor();
    const land = await check('hernan landing');
    assert.ok(await page.evaluate(() => document.querySelector('[data-a=guest]').getBoundingClientRect().bottom) < 780, 'the button is on his first screen');
    await btn(page, 'Empezar ahora');
    await page.fill('#obName', 'Hernán'); await check('hernan name'); await btn(page, 'Continuar');
    await page.fill('#obAbout', 'me gusta el fútbol, soy del Colo, y los gatos'); await check('hernan about'); await btn(page, 'Continuar');
    const topics = await check('hernan topics');
    for (const t of ['⚽ Fútbol', '🐱 Gatos y mascotas', 'Empezamos con ⚽ Fútbol']) has(topics, t);
    await btn(page, 'Empezar mi primera clase');
    await page.locator('#screen').waitFor();
    assert.strictEqual(await page.locator('#screen').getAttribute('data-t'), 'phrase', 'three screens, and then his first phrase');
    has(await check('hernan first phrase'), 'I like soccer.');
    await page.locator('#said').click();
    const conf = await check('hernan confirm');
    for (const t of ['¿Te entendí bien?', 'Mi equipo favorito es Colo-Colo.']) has(conf, t);
    // back inside the class: the phrase before, on the site
    await page.goBack(); await page.getByText('I like soccer.').first().waitFor(); await onSite('class');
    r = await play(page, 'soccer-1 as Hernán', { g: 'he' });
    has(r.es, 'My favorite team is Colo-Colo.'); hasNot(r.slots, '¿Cuál es tu equipo favorito?', 'his team is not asked again');
    assert.ok(r.seen.indexOf('learnerG') > r.seen.indexOf('ext'), '«solo o sola» only when a phrase needs it: ' + r.seen.join(' '));
    has(r.asked, '¿Escribimos «solo» o «sola»?');
    await check('hernan class finished');
    await page.locator('#cnext').click();
    const ex = await check('hernan tutor explained');
    has(ex, 'una aplicación de otra empresa');
    // large text at 360 px: "seguir solo aquí" is on the first screen, without scrolling (decision 3)
    assert.ok(await page.evaluate(() => document.querySelector('#tutorSolo').getBoundingClientRect().bottom <= innerHeight), 'the skip is visible without scrolling');
    const sizes = await page.evaluate(() => ['#tutorYes', '#tutorSolo'].map(q => { const b = document.querySelector(q).getBoundingClientRect(); return [Math.round(b.width), getComputedStyle(document.querySelector(q)).fontWeight]; }));
    assert.deepStrictEqual(sizes[0], sizes[1], 'the two answers weigh the same');
    await page.locator('#tutorSolo').click();
    // straight home: one optional thing at most after the class (decision 3)
    await page.locator('#classCard').waitFor();
    const home = await check('hernan home');
    for (const t of ['ChatGPT', 'profe']) hasNot(home.split('¿Tuviste inglés hoy?')[0], t, 'nothing nags him about the tutor after he chose to go on alone');
    has(home, 'Perfecto. Tu clase de hoy está completa.'); hasNot(home, 'animal', 'no animal offered on the day of the first class');
    const p = await stored(page);
    assert.deepStrictEqual([p.classes[0].solo, p.vals.soccer.team, p.set.g, p.avatar, p.door], [1, 'Colo-Colo', 'he', null, '']);
    for (const v of ['frases', 'avance', 'yo']) { await tab(page, v); await check('hernan ' + v); }
    // back from a tab: home, on the site
    await page.goBack(); await page.locator('#classCard').waitFor(); await onSite('tabs');
    // the day and its undo
    await more(page);
    await page.locator('[data-a=logWhat][data-v=song]').click(); await page.locator('[data-a=logHow][data-v="1"]').click();
    has(await page.locator('#logDone').innerText(), 'una canción');
    await btn(page, 'Deshacer lo último');
    assert.deepStrictEqual((await stored(page)).log.map(e => e.w), ['lesson']);
    await page.locator('#momentsCard [data-a=ms]').first().click();
    await check('hernan moment');
    await page.locator('#msCard [data-a=msUndo]').click();
    assert.deepStrictEqual((await stored(page)).ms, {}, 'a moment tapped by mistake can be undone');
  });

  await section(18, 'the last check: an animal that died, liking without doing, a three-phrase class says what it teaches, a phone with no voice', async () => {
    // an animal spoken of in the past is never read back as one the learner has, and never becomes a topic (tester
    // round 2): liking those animals leads to the generic topic about them
    await page.context().close(); page = await open(browser);
    await firstRun(page, { name: 'Jorge', about: 'me gustan los gatos, mi gato se murió el año pasado', expectTopics: 'los gatos', stay: true });
    let t = await clean(page, 'jorge first class');
    for (const x of ['Tengo un gato', '¿Tienes mascota?', 'Michi', 'Gatos y mascotas']) hasNot(t, x, 'nothing says he has a cat');
    r = await play(page, 'my-interest-1');
    has(r.es, 'I like cats.'); has(r.es, 'Me gustan los gatos.');
    let p = await stored(page);
    assert.deepStrictEqual([p.topics, p.interests, p.gates], [[], ['cats'], {}]);
    for (const k of [2, 3]) { const x = await startClass(page, 'my-interest-' + k); r.es += x.es; r.talk += x.talk; r.slots += x.slots; r.intro += x.intro; }
    for (const x of ['Tengo', 'I have', 'Michi', 'conozco', 'mi gato', 'my cat', 'Veo gatos', 'feliz porque']) hasNot(r.es + r.talk + r.slots, x, 'every line is true for someone whose cat died');
    // he was never asked his starting point: three phrases, and the opening screen of class 2 promises those three
    has(r.intro, 'Hoy vas a aprender a decir en inglés:'); has(r.intro, '«No me aburro con los gatos.»'); has(r.intro, 'Al final puedes sumar dos frases más');
    hasNot(r.intro, 'dónde hablas de eso', 'the goal of the five-phrase class is not promised to a three-phrase learner');
    // when he picks the topic himself, the page says gently what it understood, and his own answer leads
    await page.context().close(); page = await open(browser);
    await firstRun(page, { name: 'Jorge', about: 'mi gato se murió el año pasado', pick: ['pets'], stay: true });
    t = await clean(page, 'jorge read');
    for (const x of ['entendí que tu animal ya no está contigo. Lo siento mucho.', '¿De qué animales quieres que hablen tus clases?', 'No es así']) has(t, x);
    for (const x of ['Tengo un gato', '¿Tienes mascota?', 'Michi']) hasNot(t, x, 'nothing says he has a cat');
    await btn(page, 'No es así');
    t = await clean(page, 'jorge gate');
    for (const x of ['¿Tienes mascota?', 'No es mío, pero hay un animal que quiero mucho', 'Tuve uno, y ya no está conmigo']) has(t, x);
    await page.locator('[data-a=gateAns][data-v=gone]').click();
    has(await clean(page, 'jorge route'), '¿De qué animales quieres que hablen tus clases?');
    await page.locator('[data-a=gateRow][data-v=cats]').click();
    r = await play(page, 'my-interest-1');
    has(r.es, 'I like cats.');
    p = await stored(page);
    assert.deepStrictEqual([p.topics, p.interests], [[], ['cats']]);
    // other past wordings go the same way (no pets topic); having one today does not
    for (const [about, sees] of [['tenía un perro', 'Elige tus temas'], ['mi gata falleció', 'Elige tus temas'], ['tenía un perro, ahora tengo una gata que se llama Luna', 'Gatos y mascotas']]) {
      await page.context().close(); page = await open(browser);
      await page.goto(BASE + '/'); await page.locator('[data-a=guest]').first().click();
      await page.fill('#obName', 'Ana'); await page.locator('#obNext').click();
      await page.fill('#obAbout', about); await page.locator('#obNext').click();
      const topics = await view(page);
      has(topics, sees, about);
      if (sees !== 'Gatos y mascotas') hasNot(topics.split('Lo que te gusta')[0], 'Gatos y mascotas', about + ': never a topic');
    }
    // an interest outside the hand-made topics: liking it is not doing it. The site's lesson generator may already
    // have published a topic for an interest (beekeeping, live since 3 Dec): that interest then opens its published
    // topic, and the generic topic is checked with the first interest that still has none (tester round 2).
    const genCat = await page.request.get(BASE + '/content/generated/catalogue.json').then(x => (x.ok() ? x.json() : { topics: [] })).catch(() => ({ topics: [] }));
    const taken = new Set((genCat.topics || []).map(t => t.row));
    const allRows = (await (await page.request.get(BASE + '/content/interests.json')).json()).rows;
    if (taken.has('beekeeping')) {
      const t = genCat.topics.find(x => x.row === 'beekeeping');
      await page.context().close(); page = await open(browser);
      await firstRun(page, { name: 'Sara', about: 'la apicultura', expectTopics: t.name_es, stay: true });
      assert.ok((await stored(page)).topics.includes(t.id), 'the published topic is hers');
    }
    const row = ['beekeeping', 'astronomy', 'chess', 'birdwatching'].map(id => allRows.find(x => x.id === id)).find(x => x && !taken.has(x.id) && /^(la|el) /.test(x.thing.es));
    assert.ok(row, 'an interest that still goes to the generic topic');
    await page.context().close(); page = await open(browser);
    await firstRun(page, { name: 'Sara', about: row.name_es, expectTopics: 'Todavía no tengo clases hechas a mano sobre ' + row.name_es });
    let bees = '';
    for (const k of [1, 2, 3]) { r = await startClass(page, 'my-interest-' + k); bees += r.es + ' | ' + r.talk + ' | ' + r.slots + ' | ' + r.intro + ' | '; }
    const cap = x => x[0].toUpperCase() + x.slice(1);
    for (const x of [cap(row.do.es), row.do.en, 'lo haces', 'hacerlo', row.do.es_inf]) hasNot(bees, x, 'nobody is made to say they ' + row.do.en);
    const th = row.thing.en;
    for (const x of [`I like ${th}.`, `Me gusta ${row.thing.es}.`, `I think about ${th} every`, `I don't get bored with ${th}.`, `I can talk about ${th}`]) has(bees, x);
    // Formula 1, three phrases: class 2 does not promise the fourth phrase
    await page.context().close(); page = await open(browser);
    await firstRun(page, { name: 'Juan', pick: ['formula1'], g: 'Como a él' });
    await startClass(page, 'formula1-1');
    r = await startClass(page, 'formula1-2');
    has(r.intro, 'Hoy vas a aprender tres frases nuevas en inglés sobre este tema.'); has(r.intro, 'Al final puedes sumar dos frases más'); hasNot(r.intro, 'dónde la ves'); hasNot(r.intro, 'Vas a poder decir');
    // a phone that cannot read aloud: the listening part of a checkpoint is read, and "Mi avance" has no count
    if (beforeCp) {
      await page.context().close(); page = await open(browser, { novoice: true });
      await seed(page, beforeCp);
      r = await startClass(page, 'daily-life-6');
      has(r.intro, 'no puede leer en voz alta'); hasNot(r.intro, 'Vas a oír');
      has(r.heard, 'Lee la frase'); has(r.heard, 'Si tu teléfono no la lee en voz alta, léela tú.'); hasNot(r.heard, 'Ver la frase escrita');
      assert.ok(/I'm|I /.test(r.heard), 'the phrase is written where it cannot be heard');
      await page.goto(BASE + '/'); await tab(page, 'avance');
      const prog = await page.locator('#progress').innerText();
      has(prog, 'Ya entiendes frases tuyas sin ver el español.');
      assert.ok(!/español: ?\d|más: ?\d|\b12\b/.test(prog), '"Mi avance" shows no count: ' + prog);
    } else console.log('   (the no-voice checkpoint needs section 9)');
  });

  await section(19, 'tester round 1: one h1 and focus on it, English marked, only names typed into English, class 2 is class 2, moments survive a reload, the animal on a later day', async () => {
    const a11y = async where => {
      const x = await page.evaluate(() => ({ h1: document.querySelectorAll('#view h1').length, focus: document.activeElement && document.activeElement.tagName,
        unlabeled: [...document.querySelectorAll('#view input, #view textarea')].filter(i => !(i.labels && i.labels.length) && !i.getAttribute('aria-label')).length }));
      assert.deepStrictEqual(x, { h1: 1, focus: 'H1', unlabeled: 0 }, where + ': one h1, focus on it, every field labelled');
    };
    // the landing: guest first, Google second, nothing "en construcción"
    await page.goto(BASE + '/');
    await page.locator('[data-a=guest]').first().waitFor();
    const land = await view(page);
    has(land, 'Empezar ahora, sin cuenta'); hasNot(await page.locator('header').innerText(), 'construcción');
    assert.strictEqual(await page.locator('#view button').first().getAttribute('data-a'), 'guest', 'the guest start is the first button');
    await page.locator('[data-a=guest]').first().click();
    await page.locator('#obName').waitFor(); await a11y('name');
    await page.fill('#obName', 'Gladys'); await page.locator('#obNext').click();
    await page.locator('#obAbout').waitFor(); await a11y('about');
    await page.fill('#obAbout', 'me gusta el fútbol y la cocina'); await page.locator('#obNext').click();
    await page.locator('#firstClass').waitFor(); await a11y('topics');
    await btn(page, 'Empezar mi primera clase');
    await page.locator('#screen').waitFor(); await a11y('first phrase');
    assert.ok(await page.locator('#screen .en[lang=en]').count() > 0, 'English is marked as English');
    // a free-text answer that is not a name never reaches the English phrase
    for (let g = 0; g < 60 && !(await page.locator('#slotIn').count()); g++) {
      const t = await page.locator('#screen').getAttribute('data-t');
      if (t === 'slot') { await page.locator('#screen [data-a=slotPick]').first().click(); await btn(page, 'Continuar'); }
      else if (t === 'confirm') await page.locator('#confirmYes').click();
      else if (t === 'learnerG') await page.locator('[data-a=learnerG][data-v=x]').click();
      else if (t === 'phrase') await page.locator('#said').click();
      else await page.locator('#screen button.btn-primary, #screen #next').first().click();
      await page.waitForTimeout(50);
    }
    await page.fill('#slotIn', 'mi abuelo, que vive lejos');
    assert.ok(await page.locator('#next').isDisabled(), 'a sentence is not a name');
    has(await page.locator('#nameHint').innerText(), 'Escribe solo el nombre');
    await page.fill('#slotIn', 'Alexis Sánchez');
    assert.ok(!(await page.locator('#next').isDisabled()), 'a name goes on');
    await page.locator('#next').click();
    r = await play(page, 'soccer-1 as Gladys', { g: 'she' });
    hasNot(r.es + r.end, 'abuelo', 'no free text in English');
    // one optional thing after the class, then home
    await page.locator('#cnext').click();
    await page.locator('#tutorExplain').waitFor(); await a11y('tutor offer');
    await page.locator('#tutorSolo').click();
    await page.locator('#classCard').waitFor(); await a11y('home');
    // class 2 the same day: the card carries its class's own title, and its one button opens class 2
    const card = await page.locator('#classCard').innerText();
    has(card, 'Tu clase 2');
    const label = card;
    await page.locator('#classCard [data-a=start][data-v="soccer-2"]').click();
    await page.locator('#screen[data-t=intro]').waitFor();
    const intro = await view(page);
    has(intro, 'Fútbol · clase 2'); hasNot(intro, 'Clase terminada');
    const title = await page.locator('#view h1').innerText();
    has(label, title, 'the home button and the class header say the same title');
    await page.goto(BASE + '/'); await more(page); await page.locator('#momentsCard').waitFor();
    // a moment and its note survive a reload, typed without pressing "Guardar" too
    await page.locator('#momentsCard [data-a=ms]').first().click();
    await page.locator('#msWhere').fill('en el trabajo, a una clienta');
    await page.reload(); await page.locator('#myMoments').waitFor();
    has(await page.locator('#myMoments').innerText(), 'en el trabajo, a una clienta', 'the moment and its note are on home after a reload');
    await tab(page, 'avance'); has(await view(page), 'en el trabajo, a una clienta');
    // reminder and storage note live in "Sobre mí"
    await tab(page, 'yo'); await a11y('sobre mi');
    has(await page.locator('#reminder').innerText(), 'Recordatorio'); has(await page.locator('#guestNote').innerText(), 'solo en este navegador');
    // another day, a learner whose dog died: no animal is suggested to her (tester round 2); under "Sobre mí" the
    // choice has neutral animals first and a way to say she has none
    await page.context().close(); page = await open(browser);
    await seed(page, { v: 2, name: 'Gladys', door: '', about: 'me gustan los perros, tuve uno que se murió', topics: ['gardening'], interests: [], set: SET, vals: {},
      classes: [{ lesson: 'gardening-1', date: '2026-11-18', values: {}, t: 'Yo y mis plantas', n: 3, solo: 1 }] });
    await more(page);
    assert.strictEqual(await page.locator('#animalCard').count(), 0, 'no animal suggested after a loss');
    await tab(page, 'yo'); await page.locator('#animalMine [data-a=animalEdit]').click();
    assert.strictEqual(await page.locator('[data-a=animalSet]').first().getAttribute('data-v'), 'fox', 'no dog or cat first after a loss');
    for (const t of ['No tengo mascota', 'Mi mascota ya no está']) has(await page.locator('#noAnimal').innerText(), t);
    // 200% text at 320 px: no screen scrolls sideways (clean() fails on any)
    await page.context().close(); page = await open(browser, { width: 320, height: 640, font: 200 });
    await page.goto(BASE + '/'); await page.locator('[data-a=guest]').first().waitFor(); await clean(page, 'landing at 200%');
    await seed(page, { v: 2, name: 'Gladys', door: '', about: '', topics: ['gardening'], interests: [], set: SET, vals: {},
      classes: [{ lesson: 'gardening-1', date: '2026-11-18', values: {}, t: 'Yo y mis plantas', n: 3, solo: 1 }] });
    await clean(page, 'home at 200%');
    for (const v of ['frases', 'avance', 'yo']) { await page.evaluate(x => document.querySelector(`[data-a=tab][data-v=${x}]`).click(), v); await clean(page, v + ' at 200%'); }
    // the friendly page for an unknown address
    const nf = await page.request.get(BASE + '/404.html');
    assert.ok(nf.ok() && (await nf.text()).includes('Volver al inicio'), 'the 404 page exists');
    if (process.env.EDGE404 !== '0') {   // EDGE404=0 while the CloudFront error response (infra/site.yaml) is not applied yet
      const miss = await page.request.get(BASE + '/clase/999');
      assert.ok(miss.status() === 404 && (await miss.text()).includes('Volver al inicio'), 'an unknown address shows the Spanish page: ' + miss.status());
    }
  });

  await section(20, 'tester round 2: a dog that died is no topic, one next step on home, a name can be skipped or have several words, the tutor\'s note stays, keyboard and large text', async () => {
    // r2b, Paola (412 px): her dog died; nothing about a pet of hers, anywhere
    await page.context().close(); page = await open(browser, { width: 412, height: 839 });
    await page.goto(BASE + '/'); await page.locator('[data-a=guest]').first().click();
    await page.fill('#obName', 'Paola'); await page.locator('#obNext').click();
    hasNot(await page.locator('#obAbout').getAttribute('placeholder'), 'perra', 'the example does not suggest a pet');
    await page.fill('#obAbout', 'Me gusta la cumbia y cocinar. Soy enfermera en Concepción. Tuve una perra que se llamaba Kira, murió el año pasado.');
    await page.locator('#obNext').click();
    let t = await clean(page, 'paola topics');
    has(t, 'Música y baile'); hasNot(t, 'Gatos y mascotas', 'a pet that died is never a topic');
    await btn(page, 'Empezar mi primera clase');
    // a band's name of several words goes on; while «Continuar» is off, one line says why
    await page.waitForSelector('#screen');
    for (let g = 0; g < 40 && !(await page.locator('#slotIn').count()); g++) {
      const k = await page.locator('#screen').getAttribute('data-t');
      if (k === 'slot') { has(await page.locator('#offWhy').innerText(), 'Para seguir, toca una respuesta.'); await page.locator('#screen [data-a=slotPick]').first().click(); await page.locator('#next').click(); }
      else if (k === 'confirm') await page.locator('#confirmYes').click();
      else if (k === 'learnerG') await page.locator('[data-a=learnerG][data-v=she]').click();
      else await page.locator('#said, #next').first().click();
    }
    has(await page.locator('#offWhy').innerText(), 'o toca «Prefiero saltar esta»');
    await page.fill('#slotIn', 'Los Ángeles Azules');
    assert.ok(!(await page.locator('#next').isDisabled()), 'a band of three words is a name');
    assert.ok(await page.locator('#offWhy').isHidden(), 'no reason shown when it can go on');
    await page.locator('#next').click();
    r = await play(page, 'music-1 as Paola', { g: 'she' });
    has(r.es, 'My favorite artist is Los Ángeles Azules.'); has(r.es, 'De los artistas, me gusta más Los Ángeles Azules.'); hasNot(r.es, 'número uno');
    await toTutor(page);
    hasNot(await page.locator('#handoffText').evaluate(e => e.textContent), 'Trátame de', 'tú or usted only when she chose it');
    await note(page, 'RESUMEN DE CLASE\nFrases bien: 1, 2\nFrases por repasar: 3\nComentario: Muy buen comienzo, Paola.\nFIN DEL RESUMEN', 'Estas vuelven en tu próximo repaso');
    // the tutor's summary is still on home after a reload
    await page.reload(); await page.locator('#classCard').waitFor();
    has(await page.locator('#handoffDone').innerText(), 'Muy buen comienzo, Paola.', 'the saved summary survives a reload');
    has(await page.locator('#handoffDone').innerText(), 'Estas ya te salen');
    await more(page);
    t = await clean(page, 'paola home, more');
    hasNot(t, 'Gatos y mascotas', 'no pet class, no "repeat with" the pets topic');
    await tab(page, 'yo');
    t = await clean(page, 'paola sobre mi');
    hasNot(t, 'Gatos y mascotas'); assert.strictEqual(await page.locator('[data-a=setUsted][aria-pressed=true]').count(), 0, 'no preselected tú or usted');
    await page.locator('#animalMine [data-a=animalEdit]').click();
    assert.strictEqual(await page.locator('[data-a=animalSet]').first().getAttribute('data-v'), 'fox');
    await page.locator('[data-a=animalNo][data-v=gone]').click();
    const pp = await stored(page);
    assert.deepStrictEqual([pp.lost, pp.avatar && pp.avatar.b], [1, '']);
    assert.ok(!(await page.locator('.av').count()));
    // r2a, Hernán (iPhone 13, 390×664): the footballer can be skipped; home shows one next step
    await page.context().close(); page = await open(browser, { width: 390, height: 664 });
    await firstRun(page, { name: 'Hernán', pick: ['soccer', 'family', 'driving'], g: 'Como a él', stay: true });
    for (let g = 0; g < 40 && !(await page.locator('#slotSkip').count()); g++) {
      const k = await page.locator('#screen').getAttribute('data-t');
      if (k === 'slot') { await page.locator('#screen [data-a=slotPick]').first().click(); await page.locator('#next').click(); }
      else if (k === 'learnerG') await page.locator('[data-a=learnerG][data-v=he]').click();
      else await page.locator('#said, #next').first().click();
    }
    has(await page.locator('#screen').innerText(), '¿Qué futbolista te gusta más?');
    await page.locator('#slotSkip').click();
    r = await play(page, 'soccer-1, footballer skipped', { g: 'he' });
    has(r.es, 'I like the players.'); has(r.es, 'Me gustan los futbolistas.');
    hasNot(r.es + r.talk + r.end, 'número uno'); hasNot(r.talk, 'favorite player', 'the question it answers is not asked');
    await page.locator('#cnext').click(); await page.locator('#tutorSolo').click();
    await page.locator('#classCard').waitFor();
    const home = async where => {
      const x = await page.evaluate(() => ({ primary: [...document.querySelectorAll('#view .btn-primary')].filter(b => b.offsetParent).map(b => b.innerText.trim()),
        buttons: [...document.querySelectorAll('#view button, #view a')].filter(b => b.offsetParent).length, more: document.querySelector('#moreBtn').getAttribute('aria-expanded') }));
      assert.deepStrictEqual([x.primary.length, x.more], [1, 'false'], where + ': one primary next step, the rest closed: ' + JSON.stringify(x));
      assert.ok(x.buttons <= 4, where + ': few things to tap: ' + x.buttons);
      return x;
    };
    has((await home('day 1')).primary[0], 'Empezar mi clase 2');
    hasNot(await view(page), '¿Con qué tema la quieres hoy?', 'the topic is not asked again');
    await more(page);
    for (const id of ['#otherTopics', '#logCard', '#momentsCard']) assert.ok(await page.locator(id).count(), id + ' under «Más opciones»');
    // r2c: keyboard: Enter in the name goes on; a chip keeps the focus and says it is on; the microphone has a name
    await page.context().close(); page = await open(browser, { width: 1366, height: 768 });
    await page.addInitScript(() => { window.webkitSpeechRecognition = function () {}; });
    await page.goto(BASE + '/'); await page.locator('[data-a=guest]').first().click();
    await page.locator('#obNext').waitFor(); has(await page.locator('#offWhy').innerText(), 'escribe tu nombre');
    await page.fill('#obName', 'Ana'); await page.keyboard.press('Enter');
    await page.locator('#obAbout').waitFor();
    await btn(page, 'Prefiero elegir de una lista');
    await page.locator('[data-a=obToggle][data-v=music]').focus(); await page.keyboard.press('Enter');
    assert.deepStrictEqual(await page.evaluate(() => [document.activeElement.dataset.v, document.activeElement.getAttribute('aria-pressed')]), ['music', 'true'], 'focus stays on the chip, which says it is on');
    assert.strictEqual(await page.locator('[data-a=obDrop][data-v=music]').getAttribute('aria-label'), 'Quitar Música y baile');
    await btn(page, 'Empezar mi primera clase');
    for (let g = 0; g < 40 && !(await page.locator('#slotIn').count()); g++) {
      const k = await page.locator('#screen').getAttribute('data-t');
      if (k === 'slot') { await page.locator('#screen [data-a=slotPick]').first().click(); await page.locator('#next').click(); }
      else if (k === 'learnerG') await page.locator('[data-a=learnerG][data-v=x]').click();
      else await page.locator('#said, #next').first().click();
    }
    assert.strictEqual(await page.locator('[data-a=slotDictate]').getAttribute('aria-label'), 'Dictar con el micrófono');
    await page.fill('#slotIn', 'Gilda'); await page.locator('#slotIn').press('Enter');
    await page.waitForSelector('#screen[data-t=phrase]');
    // r2c: the legal pages and the lesson header at 320 px with 200% text
    await page.context().close(); page = await open(browser, { width: 320, height: 640, font: 200 });
    for (const lp of ['privacidad', 'terminos']) {
      await page.goto(`${BASE}/${lp}.html`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), lp + ' wraps at 320 px with 200% text');
    }
    await firstRun(page, { name: 'Ana', pick: ['cooking'], stay: true });
    assert.ok(await page.locator('.lbar').evaluate(e => e.getBoundingClientRect().width) >= 200, 'the progress bar has its own row');
    // r2d: «Mi plato favorito es la empanada», never «es las empanadas»
    r = await play(page, 'cooking-1', { prefer: ['empanadas'], g: 'she' });
    has(r.es, 'Mi plato favorito es la empanada.'); hasNot(r.es, 'es las empanadas'); hasNot(r.es, 'la receta');
  });

  await section(21, 'week 3 from the owner\'s link: "Semana 3", the two strands, Tu repaso asks back, Tu minuto, a real profile untouched', async () => {
    const W3 = BASE + '/?semana=3&tema=soccer';
    await page.goto(BASE + '/privacidad.html');   // a page that never reads the profile, so nothing rewrites it meanwhile
    await page.evaluate(() => localStorage.setItem('roe-guest-v1', '{"v":2,"name":"Real"}'));
    await page.goto(W3 + '&nuevo=1'); await page.locator('#classCard').waitFor();
    let card = await page.locator('#classCard').innerText();
    has(card, 'Semana 3'); has(card, 'Tu clase 1: ¿Y a ti te gusta?'); assert.ok(!/de 1?\d\b|\d+ de \d+/.test(card), 'a week, never a total: ' + card);
    assert.ok(!page.url().includes('nuevo'), 'a fresh start is not repeated on a reload: ' + page.url());
    const week = ['soccer-13', 'family-14', 'repaso-u3', 'soccer-15', 'family-16', 'minuto-u3'], seen = {};
    for (const id of week) {
      await page.goto(W3); await page.locator('#classCard').waitFor(); card = await clean(page, 'home before ' + id); has(card, 'Semana 3');
      await page.locator(`#classCard [data-a=start][data-v="${id}"]`).click();
      seen[id] = await play(page, id, { g: 'he' });
      if (id === 'soccer-13') {
        has(seen[id].intro, 'Empieza tu semana 3: «Conversemos de verdad».'); has(seen[id].intro, 'Fútbol · semana 3, clase 1');
        has(seen[id].es, 'And you? Do you like soccer?'); has(seen[id].es, 'Yes, I do. I love soccer.');
        await toTutor(page);
        const hand = await page.locator('#handoffText').evaluate(e => e.textContent);
        has(hand, 'CLASE DE HOY: Fútbol, semana 3, clase 1: ¿Y a ti te gusta?');
        has(hand, 'respuesta que va al lado: And you? Do you like soccer? → Yes, I do. Me too.');
        assert.ok(hand.length <= 2900, 'the text fits the link: ' + hand.length);
      }
    }
    has(seen['family-14'].intro, 'Familia · semana 3, clase 2'); hasNot(seen['family-14'].intro, 'Empieza tu semana', 'said once a week');
    const rv = seen['repaso-u3'];
    assert.deepStrictEqual([rv.seen.filter(t => t === 'recall').length, rv.seen.filter(t => t === 'listen').length, rv.seen.filter(t => t === 'talk').length,
      rv.seen.includes('askBack'), rv.seen.includes('minute'), rv.seen.includes('phrase')], [6, 4, 3, true, false, false], 'Tu repaso: ' + rv.seen.join(','));
    has(rv.asked, 'Ahora pregúntame tú'); has(rv.asked, 'Yes, I do.');
    const mn = seen['minuto-u3'];
    assert.deepStrictEqual([mn.seen.filter(t => t === 'recall').length, mn.seen.filter(t => t === 'talk').length, mn.seen.includes('minute')], [12, 5, true]);
    has(mn.end, 'La próxima semana: «Números y horas».');
    await page.goto(W3); await page.locator('#classCard').waitFor();
    card = await page.locator('#classCard').innerText();
    has(card, 'Semana 4'); has(card, 'se está escribiendo');
    await tab(page, 'avance');
    const av = await clean(page, 'avance');
    has(av, 'Semana 3: Conversemos de verdad'); has(av, 'Tu minuto de la semana 3');
    await page.locator('[data-a=tab][data-v=frases]').click();
    has(await clean(page, 'frases'), 'Semana 3');
    assert.strictEqual(await page.evaluate(() => localStorage.getItem('roe-guest-v1')), '{"v":2,"name":"Real"}', 'a real profile on the phone is untouched');
    // Without the link the page is the learner's own, as before: here, the real profile on this phone.
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    has(await view(page), 'Real'); has(await page.locator('#classCard').innerText(), 'Semana 1');
  });

  await browser.close();
  assert.deepStrictEqual(errors, [], 'console or network errors');
  console.log('\nLIVE CHECK OK: no console errors, no failed requests');
})().catch(async e => { console.error(errors.join('\n')); try { console.error('VIEW: ' + (await page.locator('#view').innerText()).slice(0, 600)); } catch (x) {} console.error(e); process.exit(1); });
