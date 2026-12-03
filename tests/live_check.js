/* The browser test: a walk through the page at phone size (375×812), against the local server before a push
   and against the published site after a deploy:
     python3 tests/local_server.py --no-google &   node tests/live_check.js http://localhost:8765
     node tests/live_check.js https://d1r7cqnu0knji5.cloudfront.net
   The landing with the intro animation, first runs, sessions in sequence with the hand-off text and pasted
   notes, a checkpoint, the pets gate with each of its three answers, the learner's own gender (first run, a
   profile that was never asked, the switch under "Sobre mí"), the generic topic, the two-tap log, the moments,
   the animal and its keepsakes (first run, an older profile, 320 px with the largest text), a version-1
   profile and the design preview. Account mode is not covered: sign-in is off on the published site. Fails on any console
   error or failed request, on a slash form ("cansado/a"), a "pronto"/"adelantar" or an unfilled slot on a screen,
   and on a screen wider than the phone. Speech is a stand-in. Needs Playwright (NODE_PATH may have to point
   at it). SHOTS=dir saves pictures. ONLY=3,5 runs only those sections. */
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
const snap = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${String(++shots).padStart(2, '0')}-${name}.png` }); };
const view = page => page.locator('#view').innerText();
const btn = (page, name, exact) => page.getByRole('button', { name, exact: !!exact }).first().click();
async function clean(page, where) {
  const t = await view(page);
  const bad = t.match(/[a-zñáéíóú]+\/[ao]s?(?![a-zñáéíóú])|\[[a-zñáéíóú]+|\bpronto\b|[Aa]delantar|undefined|\{[a-z]+\}/g);
  assert.ok(!bad || bad.every(x => x === 'y/o'), `${where}: ${bad} in «${t.slice(0, 300)}»`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(wide <= 0, `${where}: the screen is ${wide}px wider than the phone`);
  return t;
}
async function open(browser) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-CL' });
  await ctx.addInitScript(stubs);
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push('page error: ' + e));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  return page;
}
/* o: {name, door, g, pick: [topic ids] | about: text, expectTopics: text the topics screen must show} */
async function firstRun(page, o) {
  await page.goto(BASE + '/');
  await page.getByRole('button', { name: 'Empezar ahora' }).waitFor();
  await btn(page, 'Empezar ahora');
  await page.fill('#obName', o.name); await btn(page, 'Continuar');
  await btn(page, o.door || 'Parto de cero'); await btn(page, 'Continuar');
  await btn(page, 'Escuchar'); await btn(page, 'Se entiende bien');
  await btn(page, 'Así está bien');
  await btn(page, 'Prefiero no usar el micrófono');
  assert.ok((await view(page)).includes('¿Cómo prefieres que te hablemos?'), 'the learner is asked how to be addressed');
  await snap(page, 'how-to-address');
  await btn(page, o.g || 'Como a ella'); await btn(page, 'Continuar');
  if (o.about) { await page.fill('#obAbout', o.about); await btn(page, 'Continuar'); }
  else await btn(page, 'Prefiero elegir de una lista');
  if (o.expectTopics) assert.ok((await view(page)).includes(o.expectTopics), 'topics screen: ' + (await view(page)).slice(0, 200));
  await snap(page, 'topics-' + o.name);
  for (const id of o.pick || []) await page.locator(`[data-a=obToggle][data-v="${id}"]`).click();
  await clean(page, 'topics');
  await btn(page, 'Continuar');
  // the animal: asked once, cats first, skippable, and never a word about what it may get
  const ask = await clean(page, 'animal');
  has(ask, 'Elige un animal que te acompañe');
  assert.strictEqual(await page.locator('[data-a=obAnimal]').first().getAttribute('data-v'), 'cat-orange', 'a cat comes first');
  assert.strictEqual(await page.locator('[data-a=obAnimal]').count(), 9);
  if (o.animal) {
    await page.locator(`[data-a=obAnimal][data-v="${o.animal}"]`).click();
    assert.strictEqual(await page.locator(`[data-a=obAnimal][data-v="${o.animal}"]`).getAttribute('aria-pressed'), 'true');
    has(await page.locator(`[data-a=obAnimal][data-v="${o.animal}"]`).innerText(), '✓', 'the choice is marked with more than colour');
    await pictures(page, 'choosing an animal');
    await snap(page, 'animal-' + o.name);
    await btn(page, 'Continuar');
  } else await btn(page, 'Prefiero no elegir ahora');
  await btn(page, 'Empezar', true);
  await page.locator('#classCard').waitFor();
  assert.strictEqual((await stored(page)).avatar.b, o.animal || '');
  assert.strictEqual(await page.locator('.hello .av').count(), o.animal ? 1 : 0, 'the animal is on the home screen only when one was chosen');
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
  const seen = [], es = [], slots = [], talk = [], intro = [], prefer = (o && o.prefer) || [];
  for (let guard = 0; guard < 300; guard++) {
    await page.waitForSelector('#screen, #mine, #cpResult');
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
    else if (t === 'listen') { await btn(page, 'La entendí', true); await btn(page, 'Continuar'); }
    else if (t === 'minute') await btn(page, 'Listo, las dije');
    else throw new Error('unknown screen ' + t);
  }
  const end = await clean(page, id + ' end');
  return { seen, es: es.join(' | '), slots: slots.join(' | '), talk: talk.join(' | '), intro: intro.join(' | '), end };
}
/* Starts the class the home screen offers and plays it. o.gate: the answer to give when the topic asks its
   question first ({id, row} : row is the interest chosen when the answer leads to the generic topic). */
async function startClass(page, id, o) {
  o = o || {};
  await page.goto(BASE + '/');
  const card = await page.locator('#classCard').innerText();
  await clean(page, 'home before ' + id);
  await page.locator(`#classCard [data-a=start][data-v="${id}"]`).click();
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
async function note(page, text, expect) {
  await page.$eval('#gptOpen', el => { el.addEventListener('click', e => e.preventDefault()); el.click(); });
  await page.locator('#noteIn').waitFor();
  await page.fill('#noteIn', text); await btn(page, 'Guardar mi nota');
  const done = await page.locator('#handoffDone').innerText();
  assert.ok(done.includes(expect) && !done.includes('0 de 0'), done);
  return done;
}

(async () => {
  const browser = await chromium.launch();
  let page, r;
  const section = async (k, title, fn) => {
    if (ONLY.length && !ONLY.includes(k)) return;
    page = await open(browser);
    await fn();
    await page.context().close();
    console.log(`[${k}] ${title}: ok`);
  };

  await section(1, 'the landing: the animation takes its place without moving the button, and plays', async () => {
    await page.goto(BASE + '/');
    await page.getByRole('button', { name: 'Empezar ahora' }).waitFor();
    const top0 = await page.evaluate(() => document.querySelector('[data-a=login]').getBoundingClientRect().top);
    await page.locator('.yei-pic').waitFor();
    await page.waitForTimeout(1500);
    const land = await page.evaluate(() => ({ top: document.querySelector('[data-a=login]').getBoundingClientRect().top,
      running: document.getAnimations().filter(a => a.playState === 'running').length, wide: document.documentElement.scrollWidth - innerWidth,
      small: Math.min(...[...document.querySelectorAll('.yei-in *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
        .map(e => parseFloat(getComputedStyle(e).fontSize) * document.querySelector('.yei-in').getBoundingClientRect().width / document.querySelector('.yei-in').offsetWidth)) }));
    assert.ok(Math.abs(land.top - top0) < 2, 'no layout jump: ' + top0 + ' -> ' + land.top);
    assert.ok(land.running > 0 && land.wide <= 0 && land.small >= 10.9, JSON.stringify(land));
    await snap(page, 'landing');
  });

  await section(2, 'a first run, Fórmula 1 sessions 1 to 3 with the hand-off and notes', async () => {
    await firstRun(page, { name: 'Camila', pick: ['formula1'], g: 'Como a ella', animal: 'cat-orange' });
    assert.ok(!(await page.locator('.intro-slot, .yei').count()), 'no animation above the lessons');
    r = await startClass(page, 'formula1-1');
    has(r.card, 'Tu primera clase');
    const hand = await page.locator('#handoffText').evaluate(e => e.textContent);
    for (const t of ['Camila', '1. I like Formula 1.', 'NOTA DE CLASE', 'ninguna, es mi primera clase']) has(hand, t);
    lived();
    assert.ok(!(await page.locator('.av').count()), 'no animal on the last screen of a class before anything was lived');
    await pictures(page, 'end of class 1');
    const done1 = await note(page, 'NOTA DE CLASE\nFrases bien: 1, 2\nFrases por repasar: 3\nNo alcanzamos: -\nComentario: Muy buen comienzo.\nFIN DE NOTA', 'te entendió 2 de 3 frases');
    lived('Audífonos');
    has(done1, 'Audífonos'); has(done1, 'De tu primera clase con tu profe');
    await pictures(page, 'first class with the tutor'); await snap(page, 'keepsake-tutor');
    assert.strictEqual((await stored(page)).avatar.w.head, 'head-headphones', 'the animal puts it on');
    r = await startClass(page, 'formula1-2');
    assert.ok(r.card.includes('Tu clase 2') && r.seen.includes('recall'), r.card);
    const hand2 = await page.locator('#handoffText').evaluate(e => e.textContent);
    has(hand2, 'Nota: 2 de 3 frases bien.'); has(hand2, 'R1. ');
    hasNot(await note(page, 'NOTA DE CLASE\nFrases bien: -\nFrases por repasar: -\nNo alcanzamos: 1, 2, 3\nFIN DE NOTA', 'No alcanzaron a ver las frases'), 'Audífonos', 'only the first class with the tutor leaves a keepsake');
    r = await startClass(page, 'formula1-3');
    has(r.card, 'Tu clase 3');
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
    for (const t of ['¿Tienes mascota?', 'Sí', 'No, pero hay un animal que quiero mucho (de un familiar, de un vecino o de antes)']) has(r.gate, t, 'the gate shows');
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
      if (k === 1) { has(r.intro, 'Un animal que quiero mucho'); has(r.es, 'Quiero mucho a una perra.'); has(r.es, 'I love a dog a lot.'); has(r.es, 'My favorite animal is Luna.'); }
      if (k === 2) has(r.es, 'No tengo mascota.');
      if (k === 3) { has(r.es, 'No quiero adoptar una mascota.'); has(r.es, 'No puedo tener mascotas en casa.'); }
    }
    for (const t of ['Tengo un', 'Tengo dos', 'Mi mascota se llama', 'tu mascota y tú', '¿Qué mascota tienes?', 'I have a cat', "My pet's name is"]) hasNot(all, t, 'a learner without a pet never reads');
  });

  await section(5, 'pets, "No": the learner goes to the generic topic with the animals they like, sessions 1 to 3', async () => {
    await firstRun(page, { name: 'Tito', pick: ['pets'], g: 'Como a él', door: 'Me defiendo' });
    r = await startClass(page, 'pets-1', { gate: { id: 'no', row: 'cats' }, plays: 'my-interest-1' });
    has(r.gate, '¿Qué animales te gustan más?'); has(r.intro, 'Entonces tus clases van a hablar de lo que te gusta: los gatos.');
    has(r.es, 'I like cats.'); has(r.es, 'Me gusta ver gatos.');
    const p = await stored(page);
    assert.deepStrictEqual([p.topics, p.interests, p.classes.map(c => c.lesson)], [[], ['cats'], ['my-interest-1']]);
    for (const k of [2, 3]) {
      r = await startClass(page, 'my-interest-' + k);
      hasNot(r.card, 'Gatos y mascotas'); has(r.card, 'los gatos');
    }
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

  await section(8, 'a profile that was never asked: the card on the home screen, once', async () => {
    const set = Object.assign({}, SET); delete set.g;
    await seed(page, { v: 2, name: 'Marta', door: 'me-defiendo', topics: ['formula1'], interests: [], set, vals: {}, classes: [] });
    has(await page.locator('#askG').innerText(), '¿Cómo prefieres que te hablemos?');
    await snap(page, 'ask-once');
    r = await startClass(page, 'formula1-1');
    has(r.slots, 'solo o sola', 'until she answers, both words in full');
    await page.goto(BASE + '/');
    assert.ok(await page.locator('#askG').count(), 'still asked: it was not answered');
    await page.locator('#askG [data-a=setG][data-v=she]').click();
    assert.ok(!(await page.locator('#askG').count()), 'the card leaves when answered');
    assert.strictEqual((await stored(page)).set.g, 'she');
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    assert.ok(!(await page.locator('#askG').count()), 'and is not shown again');
    await tab(page, 'yo');
    assert.ok(await page.locator('#settings [data-a=setG][data-v=she].sel').count(), '"Sobre mí" shows the answer');
    r = await startClass(page, 'formula1-2');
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
      if (k === 1) { has(r.es, 'Soy jubilada.'); has(r.slots, 'trabajo en una oficina'); }
      if (k === 4) { has(r.es, 'Mi barrio es ruidoso.'); has(r.es, 'My neighborhood is noisy.'); has(r.talk, '¿Cómo es tu barrio?'); has(r.talk, '¿Eres una persona de mañanas?'); }
    }
    hasNot(all, 'Me gusta donde vivo'); hasNot(all, 'I like where I live');
    assert.ok(/Entendiste \d+ de \d+ sin ver el español\./.test(r.end), r.end.slice(0, 300));
    // the checkpoint leaves a keepsake, said in one quiet line under the result
    lived('Libro');
    const kp = await page.locator('#cpResult .keepsake').innerText();
    has(kp, 'Libro'); has(kp, 'Del repaso en que contaste quién eres en un minuto');
    await pictures(page, 'checkpoint 6'); await snap(page, 'keepsake-checkpoint');
    assert.strictEqual((await stored(page)).avatar.w.held, 'held-book');
    await page.locator('#cpResult .kp').click();
    has(await clean(page, 'the memory of the checkpoint'), 'Sus recuerdos');
    has(await page.locator('.av.big').getAttribute('aria-label'), 'Quiltro con libro');
    await pictures(page, 'memories after the checkpoint');
  });

  await section(10, 'one reviewed lesson of trades, health, family and music', async () => {
    for (const [topic, g, slots, es] of [['trades', 'Como a él', ['mecánico', 'maestro'], ''], ['health', 'Como a ella', ['TENS', 'enfermera', 'en atención primaria'], 'Soy enfermera.'],
      ['family', 'Prefiero no decir', ['tía', 'tío'], ''], ['music', 'Como a ella', [], 'Mi artista número uno es Luna.']]) {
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
    has(r.es, 'I like fishing.'); has(r.es, 'I love fishing very much.');
    has(await page.locator('#handoffText').evaluate(e => e.textContent), '1. I like fishing.');
    await page.context().close(); page = await open(browser);
    await firstRun(page, { name: 'Rosa', about: 'xyzzy qwerty plugh', pick: ['cooking'], expectTopics: 'Todavía no tengo clases sobre eso' });
  });

  await section(12, 'the day: the two-tap log, a moment in one tap, its keepsake and its memory, kept after a reload', async () => {
    await firstRun(page, { name: 'Carmen', pick: ['cooking'], g: 'Como a ella', animal: 'cat-orange' });
    lived();
    await pictures(page, 'home, first day');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato naranjo');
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
    await btn(page, 'Otra cosa');
    assert.strictEqual(await page.locator('#momentsCard [data-a=ms]').count(), 8);
    await page.locator('#momentsCard [data-a=ms][data-v=caught_word]').click();
    lived('Disco de vinilo');
    let card = await page.locator('#msCard').innerText();
    has(card, 'Anotado en tu bitácora'); has(card, 'Reconocí una palabra mía en una canción o un video');
    has(card, 'Tu animal guarda un recuerdo de este día'); has(card, 'Disco de vinilo'); has(card, 'Del día que reconociste una palabra tuya en una canción o un video');
    await page.fill('#msWhere', 'En una canción en la radio'); await btn(page, 'Guardar', true);
    has(await page.locator('#msCard').innerText(), 'En una canción en la radio');
    await clean(page, 'home after a moment'); await pictures(page, 'home after a moment'); await snap(page, 'moment-keepsake');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato naranjo con disco de vinilo', 'the animal on the home screen has it on');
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
    assert.strictEqual(await page.locator('.av.big').getAttribute('aria-label'), 'Gato naranjo');
    await btn(page, 'Ponérselo');
    assert.strictEqual(await page.locator('.av.big').getAttribute('aria-label'), 'Gato naranjo con disco de vinilo');
    // after a reload everything is still there: the log, the moment, the animal with its keepsake
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    has(await page.locator('#logDone').innerText(), '🎵');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato naranjo con disco de vinilo');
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
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato naranjo con disco de vinilo, sobre un fondo de noche estrellada');
    await pictures(page, 'Mi avance, two moments'); await snap(page, 'avance');
    // small phone and the largest text: nothing spills, on the views with the animal
    await tab(page, 'yo');
    await page.locator('#settings [data-a=setBig][data-v="2"]').click();
    await page.setViewportSize({ width: 320, height: 640 });
    has(await page.locator('#animalMine').innerText(), 'Gato naranjo');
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
    has(await page.locator('#animalCard').innerText(), '¿Quieres un animal que te acompañe?');
    await clean(page, 'home with the question'); await pictures(page, 'home with the question'); await snap(page, 'animal-card');
    assert.ok((await stored(page)).avatar == null, 'looking answers nothing');
    await btn(page, 'Elegir un animal');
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
    await seed(page, { v: 2, name: 'Luis', door: 'cero', topics: ['formula1'], interests: [], set: SET, vals: {}, classes: [] });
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
    assert.ok(await page.locator('[data-a=obDoor][data-v=otra-vez].sel').count(), 'the old level chose the door'); await btn(page, 'Continuar');
    await btn(page, 'Escuchar'); await btn(page, 'Se entiende bien'); await btn(page, 'Así está bien'); await btn(page, 'Prefiero no usar el micrófono');
    await btn(page, 'Como a él'); await btn(page, 'Continuar');
    assert.strictEqual(await page.inputValue('#obAbout'), 'Soy mecánico y me gusta el fútbol'); await btn(page, 'Continuar');
    has(await view(page), 'Tus clases van a tratar de:');
    await btn(page, 'Continuar'); await page.locator('[data-a=obAnimal][data-v=dog-beagle]').click(); await btn(page, 'Continuar'); await btn(page, 'Empezar', true);
    await page.locator('#classCard').waitFor();
    const p = await stored(page);
    assert.deepStrictEqual([p.v, p.name, p.about, p.door, p.classes, p.avatar], [2, 'Jorge', 'Soy mecánico y me gusta el fútbol', 'otra-vez', [], { b: 'dog-beagle', w: {} }]);
    assert.ok(p.topics.length > 0 && !('points' in p) && !('lessons' in p), JSON.stringify(p.topics));
    has(await page.locator('#classCard').innerText(), 'Tu primera clase');
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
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
    for (const f of ['/', '/js/app.js', '/js/player.js', '/js/logic.js', '/intro/intro.js']) hasNot(await (await page.request.get(BASE + f)).text(), 'preview', f + ' does not mention the preview');
  });

  await browser.close();
  assert.deepStrictEqual(errors, [], 'console or network errors');
  console.log('\nLIVE CHECK OK: no console errors, no failed requests');
})().catch(e => { console.error(errors.join('\n')); console.error(e); process.exit(1); });
