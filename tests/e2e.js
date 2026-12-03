/* Drives the real page in Chromium at phone size, through the whole learner path with the example lessons.
     python3 tests/local_server.py 8765 --no-google &      (guest mode, as in production today)
     python3 tests/local_server.py 8775 &                  (accounts on, with a simulated Google)
     node tests/e2e.js [http://localhost:8765] [http://localhost:8775]
   Against the live site pass its address as the first argument and nothing else; the lessons a run may reach
   depend on what is published. Speech is replaced by stand-ins that record what the page asked for: real
   synthesis and recognition cannot be checked here. SHOTS=dir saves screenshots. */
'use strict';
const assert = require('assert');
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8765';
const ACCOUNTS = process.argv[3] || '';
const SHOTS = process.env.SHOTS || '';
const OWNER = 'Me gusta la Fórmula 1 y soy data scientist';

const speechStubs = () => {
  window.__spoken = []; window.__heard = [];
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
    getVoices: () => [{ lang: 'en-US', name: 'en' }, { lang: 'es-MX', name: 'es' }], cancel() {},
    speak(u) { window.__spoken.push({ text: u.text, rate: u.rate, lang: u.lang }); setTimeout(() => u.onend && u.onend(), 5); } } });
  window.SpeechRecognition = class {
    start() { const t = window.__heard.shift(); setTimeout(() => { if (t != null && this.onresult) this.onresult({ results: [[{ transcript: t }]] }); if (this.onend) this.onend(); }, 15); }
    abort() {} stop() {}
  };
};
let shot = 0;
const snap = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${String(++shot).padStart(2, '0')}-${name}.png`, fullPage: true }); };
const text = (page, sel) => page.locator(sel).innerText();
const click = (page, label, exact) => page.getByRole('button', { name: label, exact: !!exact }).first().click();
const has = async (page, t) => (await page.locator('#view').innerText()).includes(t);
const log = (...a) => console.log(...a);

async function newPage(browser, opts) {
  opts = opts || {};
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-CL',
    permissions: ['clipboard-read', 'clipboard-write', 'microphone'] });
  if (opts.speech !== false) await ctx.addInitScript(speechStubs);
  if (opts.now) await ctx.addInitScript(d => { window.YE_NOW = d; }, opts.now);
  if (opts.seed) await ctx.addInitScript(s => { if (!localStorage.getItem('roe-guest-v1')) localStorage.setItem('roe-guest-v1', s); }, JSON.stringify(opts.seed));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/403|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.errors = errors;
  return page;
}

async function firstRun(page, o) {
  await page.goto(BASE + '/');
  await page.getByRole('button', { name: 'Empezar ahora' }).waitFor();
  const all = await page.locator('body').innerText();
  assert.ok(all.includes('Ya Entendí') && !all.includes('Tu Inglés'), 'the working name is everywhere');
  assert.ok((await page.title()).startsWith('Ya Entendí'));
  await snap(page, 'landing');
  await click(page, 'Empezar ahora');
  await page.fill('#obName', o.name); await click(page, 'Continuar');
  assert.ok(await has(page, '¿Cuál es tu punto de partida?'));
  for (const d of ['Parto de cero', 'He empezado varias veces y siempre quedo en lo mismo', 'Me defiendo']) assert.ok(await has(page, d), 'door: ' + d);
  await snap(page, 'doors');
  await click(page, o.door); await click(page, 'Continuar');
  if (o.speech !== false) {
    await click(page, 'Escuchar');
    await page.waitForFunction(() => window.__spoken.length >= 2);
    let said = await page.evaluate(() => window.__spoken.splice(0));
    assert.deepStrictEqual(said.map(s => s.rate), [0.7, 1], 'slow then normal');
    if (o.slower) { await click(page, 'Más lento, por favor'); await page.waitForFunction(() => window.__spoken.length >= 2); said = await page.evaluate(() => window.__spoken.splice(0)); assert.ok(said[0].rate < 0.7); await click(page, 'Así está mejor'); }
    else await click(page, 'Se entiende bien');
  } else await click(page, 'Continuar');
  if (o.bigger) { await click(page, 'Más grande'); assert.strictEqual(await page.evaluate(() => document.documentElement.className), 'big1'); }
  await snap(page, 'text-size');
  await click(page, 'Así está bien');
  if (o.speech !== false && o.mic !== false) {
    await page.evaluate(() => window.__heard.push('hola'));
    await click(page, 'Probar el micrófono');
    await page.getByText('Escuché: «hola»').waitFor();
    await snap(page, 'mic');
    await click(page, 'Continuar');
  } else if (o.speech !== false) await click(page, 'Prefiero no usar el micrófono');
  else await click(page, 'Continuar');
  await page.fill('#obAbout', o.about);
  await snap(page, 'about');
  await click(page, 'Continuar');
}

/* Plays whatever class is on screen to its end. o: {slots: {ask text fragment: answer}, she, hunt, mic, ext, known, hideEs} */
async function playClass(page, o) {
  o = o || {};
  const seen = [], info = { phrases: [], es: [], recalls: [], questions: [], spokenRates: new Set() };
  for (let guard = 0; guard < 200; guard++) {
    await page.waitForSelector('#screen, #mine, #cpResult');
    if (!(await page.locator('#screen').count())) break;
    const t = await page.locator('#screen').getAttribute('data-t');
    seen.push(t);
    const body = await text(page, '#screen');
    if (t === 'hunt') {
      if (o.hunt) { await page.locator('#screen .opt').first().click(); await click(page, 'Sí, la escuché'); await page.locator('#msCard').waitFor(); info.huntCard = await text(page, '#msCard'); await click(page, 'Continuar'); }
      else await click(page, 'Todavía no');
    } else if (t === 'intro') { info.intro = body; await snap(page, 'intro'); await click(page, 'Empezar', true); }
    else if (t === 'words0') { info.words0 = body; await click(page, 'Continuar'); }
    else if (t === 'slot') {
      const q = await text(page, '#screen h2');
      const key = Object.keys(o.slots || {}).find(k => q.includes(k));
      if (await page.locator('#slotIn').count()) { await page.fill('#slotIn', key ? o.slots[key] : 'Alex'); }
      else if (key && o.slots[key].startsWith('otro:')) { await click(page, 'Otro', true); await page.fill('#slotIn', o.slots[key].slice(5)); }
      else if (key) await page.locator('#screen .opt', { hasText: o.slots[key] }).first().click();
      else await page.locator('#screen .opt').first().click();
      if (seen.filter(x => x === 'slot').length === 1) await snap(page, 'slot');
      await click(page, 'Continuar');
    } else if (t === 'gender') { await click(page, o.she ? 'Ella' : 'Él', true); }
    else if (t === 'recall') {
      const cue = await text(page, '#screen .cue');
      await page.locator('[data-a=reveal]').click();
      info.recalls.push({ cue, en: await text(page, '#screen .phrase .en') });
      await click(page, (o.forget || []).includes(info.recalls.length) ? 'Todavía no' : 'Me acordé');
    } else if (t === 'try') {
      await page.locator('[data-a=reveal]').click();
      const en = await text(page, '#screen .phrase .en');
      await click(page, (o.known || []).includes(en) ? 'Lo sabía' : 'Todavía no');
    } else if (t === 'phrase') {
      const en = await text(page, '#screen .phrase .en'), say = await text(page, '#screen .phrase .say');
      if (o.hideEs) {
        assert.ok(await page.getByRole('button', { name: 'Ver en español' }).count(), 'Spanish is one tap away');
        if (info.phrases.length === 0) { await click(page, 'Ver en español'); }
      }
      const es = (await page.locator('#screen .phrase .es').count()) ? await text(page, '#screen .phrase .es') : '';
      info.phrases.push(en); info.es.push(es); info.say = (info.say || []).concat(say);
      if (info.phrases.length === 1) {
        if (o.speech === false) assert.ok(await has(page, 'Este navegador no puede leer en voz alta'), 'said plainly when the browser has no voice');
        else {
          await page.evaluate(() => window.__spoken.splice(0));
          await click(page, 'Escuchar: lento y después normal');
          await page.waitForFunction(() => window.__spoken.length >= 2, null, { timeout: 5000 });
          const said = await page.evaluate(() => window.__spoken.splice(0));
          assert.deepStrictEqual(said.map(s => s.text), [en, en]); assert.ok(said[0].rate < said[1].rate, 'slow, then normal');
          await click(page, 'Así se lee');
          await page.waitForFunction(() => window.__spoken.length >= 1);
          info.readAloud = (await page.evaluate(() => window.__spoken.splice(0)))[0];
        }
        await snap(page, 'phrase');
        assert.ok(await page.locator('#said').count(), 'there is always a "lo dije" path');
        assert.strictEqual(await page.locator('#screen input, #screen textarea').count(), 0, 'no typing on a phrase');
      }
      if (o.mic === 'ok' && info.phrases.length === 1) {
        await page.evaluate(e => window.__heard.push(e.toLowerCase().replace('.', '')), en);
        await click(page, 'Decirla al micrófono');
        await page.getByText('✓ Escuché').waitFor();
        info.heardOk = await text(page, '#screen .fb.ok');
        await click(page, 'Continuar');
      } else if (o.mic === 'ok' && info.phrases.length === 2) {
        // Two misses: worded as the microphone's fault, and "Lo dije en voz alta" becomes the main button.
        for (let k = 0; k < 2; k++) { await page.evaluate(() => window.__heard.push('banana')); await click(page, 'Decirla al micrófono'); await page.getByText('El micrófono no captó bien. Sigamos.').waitFor(); await page.waitForFunction(() => !document.querySelector('.btn.live')); }
        info.miss = await text(page, '#screen .fb.soft');
        assert.ok(await page.locator('#said.btn-primary').count(), 'after two misses "Lo dije" is the main button');
        await snap(page, 'mic-miss');
        await page.locator('#said').click();
      } else await page.locator('#said').click();
    } else if (t === 'tip' || t === 'sound') { info[t] = body; if (t === 'tip') await snap(page, 'tip'); await click(page, 'Continuar'); }
    else if (t === 'ex') {
      if (await page.locator('#build').count()) {
        // order_words: a wrong tap is refused, the right ones build the sentence
            for (let k = 0; k < 40 && !(await page.getByText('✓ Eso es').count()); k++) {
          const pieces = page.locator('.piece:not(.used)');
          const n = await pieces.count();
          let done = false;
          for (let j = 0; j < n && !done; j++) {
            const before = await page.locator('#build span').count();
            await pieces.nth(j).click();
            done = (await page.locator('#build span').count()) > before;
          }
        }
        info.order = await text(page, '#screen .fb.ok');
        if (!info.orderShot) { info.orderShot = 1; await snap(page, 'order'); }
      } else {
        // try every option until the page says it is right: a wrong one never blocks
        for (let k = 0; k < 3 && !(await page.getByText('✓ Eso es').count()); k++) await page.locator('#screen .opt:not([disabled])').first().click();
        if (!info.pickShot) { info.pickShot = 1; await snap(page, 'exercise'); }
      }
      await page.getByText('✓ Eso es').waitFor();
      await click(page, 'Continuar');
    } else if (t === 'talk') {
      const q = await text(page, '#screen .phrase .en');
      info.questions.push(q);
      if (info.questions.length === 1) {
        if (o.speech !== false) { await page.waitForFunction(q2 => window.__spoken.some(s => s.text === q2), q); }
        assert.ok(!(await page.locator('#screen .card.phrase').nth(1).count()), 'the answer is hidden until asked for');
        await click(page, 'Ver mi frase en inglés');
        info.answer = await text(page, '#screen .card.phrase >> nth=1');
        await snap(page, 'talk');
        assert.strictEqual(await page.locator('#screen input, #screen textarea').count(), 0, 'no typing in the dialogue');
      }
      await page.locator('#said').click();
    } else if (t === 'ext') { info.extOffered = true; await snap(page, 'ext'); await click(page, o.ext === false ? 'Terminar aquí' : 'Sí, dos frases más'); }
    else if (t === 'listenIntro') await click(page, 'Empezar', true);
    else if (t === 'listen') {
      info.listens = (info.listens || 0) + 1;
      assert.ok(!(await page.locator('#screen .es').count()), 'the Spanish is hidden while listening');
      await click(page, (o.missListen || []).includes(info.listens) ? 'No la entendí' : 'La entendí', true);
      if (info.listens === 1) await snap(page, 'listen');
      await click(page, 'Continuar');
    } else if (t === 'minute') { info.minute = body; await snap(page, 'minute'); await click(page, 'Listo, las dije'); }
    else throw new Error('unknown screen ' + t);
  }
  info.seen = seen;
  return info;
}
const handoffText = page => page.locator('#handoffText').evaluate(e => e.textContent);
const profile = page => page.evaluate(() => JSON.parse(localStorage.getItem('roe-guest-v1')));

async function ownerPath(browser, limits) {
  log('\n== The owner: first run, session 1, the hand-off, the note, the log, a milestone, reload ==');
  const page = await newPage(browser, { now: '2026-12-03' });
  await firstRun(page, { name: 'Camila', door: 'He empezado varias veces', about: OWNER, slower: true, bigger: true });
  await page.getByText('Tus clases van a tratar de:').waitFor();
  const chips = await page.locator('.chip.on').allInnerTexts();
  log('topics found:', chips.join(' | '));
  assert.strictEqual(chips.length, 2); assert.ok(chips[0].includes('Fórmula 1') && chips[1].includes('Ciencia de datos'));
  await snap(page, 'topics');
  await click(page, 'Continuar');
  assert.ok(await has(page, 'Esta página y tu profe ayudan, pero no bastan. Lo que más cambia es oír un poco de inglés cada día.'));
  await snap(page, 'why');
  await click(page, 'Empezar', true);
  await page.locator('#classCard').waitFor();
  const card = await text(page, '#classCard');
  assert.ok(card.includes('Tu primera clase') && card.includes('Fórmula 1') && card.includes('Ciencia de datos'), card);
  await snap(page, 'home-first');

  // Session 1 of Formula 1, end to end. Door 2: "Inténtalo primero" is on and the pace is five phrases.
  await page.locator('[data-a=start][data-v=formula1-1]').click();
  const one = await playClass(page, { slots: { equipo: 'otro:Colo Racing', piloto: 'Franco Colapinto', 'Cuándo': 'los domingos', 'quién las ves': 'con mi familia' },
    known: ['I like Formula 1.'], mic: 'ok' });
  log('screens:', one.seen.join(' '));
  log('phrases taught:', one.phrases.join(' | '));
  log('Spanish voice was given:', one.readAloud.text, '(' + one.readAloud.lang + ')');
  assert.ok(one.seen.indexOf('try') < one.seen.indexOf('phrase') && one.seen.indexOf('phrase') < one.seen.indexOf('tip') && one.seen.indexOf('sound') < one.seen.indexOf('ex') && one.seen.indexOf('ex') < one.seen.indexOf('talk'));
  assert.ok(!one.seen.includes('hunt') && !one.seen.includes('recall'), 'no "¿Te pasó?" and no review in a first class');
  assert.strictEqual(one.seen.filter(x => x === 'slot').length, 4); assert.strictEqual(one.seen.filter(x => x === 'try').length, 5);
  assert.deepStrictEqual(one.phrases, ['My favorite team is Colo Racing.', 'My favorite driver is Franco Colapinto.', 'I watch the races on Sundays.', 'I watch with my family.'], 'the phrase the learner knew is skipped');
  assert.strictEqual(one.es[0], 'Mi equipo favorito es Colo Racing.'); assert.strictEqual(one.say[0], 'mai FEI-vrit tiim is Colo Racing');
  assert.strictEqual(one.readAloud.lang, 'es-MX'); assert.strictEqual(one.readAloud.text, 'mai féivrit tim is Colo Racing');
  assert.ok(one.heardOk.includes('Escuché') && one.miss.includes('El micrófono no captó bien. Sigamos.'));
  assert.strictEqual(one.seen.filter(x => x === 'ex').length, 6); assert.deepStrictEqual(one.questions, ['Do you like Formula 1?', "What's your favorite team?", 'When do you watch the races?']);
  assert.ok(one.answer.includes('I like Formula 1.'));
  assert.ok(!one.extOffered, 'five phrases in one go at this pace');

  // The last screen: the phrases, a sentence to say to someone, the hunt, the spoken class.
  const end = await text(page, '#view');
  for (const t of ['YA PUEDES DECIR', 'I like Formula 1.', 'Dile una frase a alguien hoy', 'Esta semana, escucha:', 'race', 'driver', '¿Mañana en qué momento?', 'Practícala hablando con tu profe', 'Grábate, si quieres']) assert.ok(end.includes(t), 'last screen: ' + t);
  await page.getByRole('button', { name: 'En la tarde' }).click();
  // The optional recording stays on the device (Chromium's fake microphone here).
  await click(page, 'Grabar'); await page.getByRole('button', { name: 'Detener y guardar' }).waitFor(); await page.waitForTimeout(400);
  await click(page, 'Detener y guardar'); await page.locator('#recCard audio').waitFor();
  await snap(page, 'last-screen');
  const h1 = await handoffText(page);
  log('\n--- hand-off, first class: ' + Array.from(h1).length + ' characters ---\n' + h1 + '\n---');
  assert.ok(Array.from(h1).length <= limits.max_chars);
  for (const t of ['Soy Camila, de Chile.', 'CLASE DE HOY: Fórmula 1, clase 1: La Fórmula 1 y yo', 'CLASE PASADA: ninguna, es mi primera clase', 'ESTA SEMANA: 1 de 7 días con inglés.', 'REPASO:\nhoy no hay',
    'FRASES NUEVAS:\n1. I like Formula 1.\n2. My favorite team is Colo Racing.\n3. My favorite driver is Franco Colapinto.\n4. I watch the races on Sundays.\n5. I watch with my family.\n',
    '"Listo, Camila. Toca el botón de voz y di: hola profe"', 'NOTA DE CLASE\nFrases bien: (números)', 'No evalúes mi acento.']) assert.ok(h1.includes(t), 'hand-off has: ' + t);
  assert.ok(!h1.includes('Do you like'), 'the dialogue questions are not sent');
  const href = await page.locator('#gptOpen').getAttribute('href');
  assert.ok(href.startsWith('https://chatgpt.com/?q='), href.slice(0, 40)); assert.strictEqual(decodeURIComponent(href.slice('https://chatgpt.com/?q='.length)), h1);
  log('link: ' + href.length + ' bytes');
  // The button opens ChatGPT in a new tab with the text in the address, and copies it.
  await page.context().route('https://chatgpt.com/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>stand-in</title>' }));
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.locator('#gptOpen').click()]);
  assert.ok(popup.url().startsWith('https://chatgpt.com/?q=Soy%20Camila'), popup.url().slice(0, 60));
  await popup.close(); await page.bringToFront();
  assert.strictEqual(await page.evaluate(() => navigator.clipboard.readText()), h1, 'the text was copied');
  await page.locator('#handoffWait').waitFor();
  assert.ok(await has(page, 'Cuando termines, di «quiero terminar». Tu profe te va a dar tu nota. Cópiala y pégala aquí.'));
  assert.ok(await has(page, '¿No ves la nota escrita? Escribe en ChatGPT: dame mi nota.'));
  await snap(page, 'waiting-note');
  // A text without the note, then the unfilled template, then a real note in a voice transcript.
  await page.fill('#noteIn', 'Me fue bien, gracias.'); await click(page, 'Guardar mi nota');
  assert.ok(await has(page, 'No encontré la nota en ese texto. Busca el mensaje que empieza con NOTA DE CLASE.'));
  await page.fill('#noteIn', h1); await click(page, 'Guardar mi nota');
  assert.ok(await has(page, 'No encontré la nota en ese texto.'), 'the template pasted by mistake is not a note');
  await page.fill('#noteIn', '¡Muy bien, Camila! Nos vemos.\n\n**NOTA DE CLASE**\n- **Frases bien:** 1, 2 y 4\n- **Frases por repasar:** tres\n- **No alcanzamos:** 5\n- **Comentario:** Dijiste muy claro tu equipo favorito.\n**FIN DE NOTA**\n\n¿Seguimos otro día?');
  await click(page, 'Guardar mi nota');
  await page.locator('#handoffDone').waitFor();
  const done = await text(page, '#handoffDone');
  assert.ok(done.includes('Guardé tu nota: tu profe te entendió 3 de 4 frases.') && done.includes('Dijiste muy claro tu equipo favorito.'), done);
  await snap(page, 'note-saved');
  let p = await profile(page);
  assert.deepStrictEqual(p.classes[0].note, { ok: [1, 2, 4], review: [3], skipped: [5], comment: 'Dijiste muy claro tu equipo favorito.', raw: p.classes[0].note.raw });
  assert.ok(p.classes[0].note.raw.startsWith('NOTA DE CLASE') && p.classes[0].note.raw.length <= 300);
  assert.deepStrictEqual([p.classes[0].lesson, p.classes[0].date, p.classes[0].values], ['formula1-1', '2026-12-03', { team: 'Colo Racing', driver: 'Franco Colapinto', when: 'on Sundays', who: 'with my family' }]);
  log('stored class:', JSON.stringify(p.classes[0]));

  // Home: the log in two taps, a milestone in one.
  await click(page, 'Volver al inicio');
  await page.locator('#logCard').waitFor();
  assert.ok((await text(page, '#view')).includes('Quedamos mañana en la tarde'));
  await page.locator('[data-a=logWhat][data-v=song]').click();
  await page.locator('[data-a=logHow][data-v="1"]').click();
  assert.ok((await text(page, '#logDone')).includes('🎵'));
  assert.ok(await page.locator('#sayCard').count(), 'the sentence to say to someone waits on the home screen');
  assert.deepStrictEqual(await page.locator('#momentsCard [data-a=ms]').evaluateAll(els => els.map(e => e.dataset.v)), ['said_it', 'caught_word'], 'the next two moments');
  await click(page, 'Otra cosa');
  await page.locator('#momentsCard [data-a=ms][data-v=read_it]').click();
  await page.locator('#msCard').waitFor();
  await page.fill('#msWhere', 'El botón Play de Netflix'); await click(page, 'Guardar', true);
  await snap(page, 'home-after');
  await page.locator('#nav button', { hasText: 'Mi avance' }).click();
  let av = await text(page, '#view');
  assert.ok(av.includes('El botón Play de Netflix') && av.includes('con profe') && av.includes('Tu profe te entendió 3 de 4 frases.') && av.includes('Frases que recordaste después de siete días o más: 0'));
  for (const bad of ['%', 'Puntos', 'racha', 'Nivel', 'nivel']) assert.ok(!av.includes(bad), 'progress shows no ' + bad);
  await snap(page, 'avance');
  await page.locator('#nav button', { hasText: 'Mis frases' }).click();
  assert.strictEqual(await page.locator('#view .line').count(), 5);
  await snap(page, 'mis-frases');

  // Reload: everything is still there.
  const before = await profile(page);
  await page.reload();
  await page.locator('#classCard').waitFor();
  assert.deepStrictEqual(await profile(page), before);
  assert.strictEqual(await page.evaluate(() => document.documentElement.className), 'big1', 'text size kept');
  const home = await text(page, '#view');
  assert.ok(home.includes('Tu clase 2: Lo que hago') && home.includes('Esta clase todavía se está escribiendo') && home.includes('adelantar la clase 5'), 'an unwritten session is said plainly, and a later one is offered');
  assert.ok(home.includes('Otra vuelta (opcional)') && home.includes('Ciencia de datos'));
  assert.ok(home.includes('Anotado hoy') && home.includes('🎵'));
  await page.locator('#nav button', { hasText: 'Mi avance' }).click();
  assert.ok((await text(page, '#view')).includes('El botón Play de Netflix'));
  await page.locator('#nav button', { hasText: 'Sobre mí' }).click();
  const yo = await text(page, '#view');
  assert.ok(yo.includes('Colo Racing') && yo.includes('Franco Colapinto') && yo.includes(OWNER));
  await snap(page, 'sobre-mi');
  await page.locator('#nav button', { hasText: 'Hoy' }).click();
  await snap(page, 'home-reload');
  log('reload restored the profile: ' + JSON.stringify(before).length + ' bytes');

  log('\n== A week later: session 5 ==');
  await page.evaluate(() => { window.YE_NOW = '2026-12-10'; });
  await page.context().addInitScript(() => { window.YE_NOW = '2026-12-10'; });
  await page.reload(); await page.locator('#classCard').waitFor();
  // Daily recall: the phrase the tutor marked comes first; a hit after seven days is counted.
  const rc = await text(page, '#recallCard');
  assert.ok(rc.includes('Mi piloto favorito es Franco Colapinto.'), 'the phrase marked by the tutor is due first: ' + rc);
  for (let k = 0; k < 3; k++) { await click(page, 'Ver y escuchar'); await click(page, 'Me acordé'); }
  assert.ok((await text(page, '#recallCard')).includes('Repaso de hoy: listo.'));
  await page.locator('[data-a=start][data-v=formula1-5]').click();
  const five = await playClass(page, { hunt: true, she: true, slots: { 'Con quién': 'Ana María', 'Quién es': 'amiga', 'Cómo es': 'divertida', 'equipo': 'Haas' }, known: [] });
  log('screens:', five.seen.join(' '));
  log('review asked:', five.recalls.map(r => r.en).join(' | '));
  log('phrases:', five.phrases.join(' | '), '/', five.es.join(' | '));
  assert.strictEqual(five.seen[0], 'hunt'); assert.ok(five.huntCard.includes('Reconocí una palabra mía') && five.huntCard.includes('race'));
  assert.deepStrictEqual(five.seen.slice(2, 7), ['slot', 'gender', 'slot', 'slot', 'slot'], '"¿Él o ella?" comes right after the name');
  assert.strictEqual(five.recalls[0].en, 'My favorite driver is Franco Colapinto.', 'Recuerda starts with the phrase the tutor marked');
  assert.deepStrictEqual(five.recalls.slice(1).map(r => r.en), ['My favorite team is Colo Racing.', 'I watch the races on Sundays.']);
  assert.deepStrictEqual(five.phrases, ['I watch the races with Ana María.', "She's my friend.", "She's a big fan.", "She's funny.", 'Her favorite team is Haas.']);
  assert.deepStrictEqual(five.es, ['Veo las carreras con Ana María.', 'Ella es mi amiga.', 'Ella es muy fanática.', 'Ella es divertida.', 'Su equipo favorito es Haas.']);
  assert.ok(five.questions.includes('Who is Ana María?'));
  const h5 = await handoffText(page);
  log('\n--- hand-off, class 5: ' + Array.from(h5).length + ' characters ---\n' + h5.split('\nREGLAS')[0] + '\n[rules as above]\n---');
  assert.ok(Array.from(h5).length <= limits.max_chars);
  for (const t of ['CLASE DE HOY: Fórmula 1, clase 5: Con quién veo las carreras', 'CLASE PASADA: La Fórmula 1 y yo. Nota: 3 de 4 frases bien. Dijiste muy claro tu equipo favorito.',
    'ESTA SEMANA: 1 de 7 días con inglés. Reconocí una palabra mía en una canción o un video.', 'REPASO:\nR1. My favorite driver is Franco Colapinto.\nR2. I like Formula 1.\nFRASES NUEVAS:\n1. I watch the races with Ana María.\n2. She\'s my friend.']) assert.ok(h5.includes(t), 'hand-off 5 has: ' + t);
  // No note this time: the two taps.
  const [pop2] = await Promise.all([page.waitForEvent('popup'), page.locator('#gptOpen').click()]); await pop2.close(); await page.bringToFront();
  await click(page, 'Volver al inicio');
  await page.locator('#handoffWait').waitFor();   // a class that waits for its note is on the home screen too
  await click(page, '¿No tienes la nota?');
  assert.ok(await has(page, '¿Cómo te fue con tu profe?')); await snap(page, 'two-taps');
  await click(page, 'Más o menos');
  assert.ok(await has(page, '¿Cuál frase te costó más?'));
  await page.locator('[data-a=twoHard]', { hasText: "She's a big fan." }).click();
  await page.locator('#handoffDone').waitFor();
  p = await profile(page);
  assert.deepStrictEqual(p.classes[1].self, { how: 'mas-o-menos', hard: 3 });
  assert.strictEqual(p.classes[1].values.pron, 'she');
  assert.strictEqual(Object.values(p.ph).filter(e => e[3]).length, 4, 'phrases recalled after seven days: three in the daily card, one more in Recuerda');
  assert.ok(p.ms.caught_word && p.ms.read_it);

  log('\n== The checkpoint (session 6) ==');
  assert.ok((await text(page, '#classCard')).includes('adelantar la clase 6'));
  await page.locator('[data-a=start][data-v=formula1-6]').click();
  const six = await playClass(page, { forget: [2], missListen: [3] });
  log('screens:', six.seen.join(' '));
  assert.deepStrictEqual(six.seen, ['intro'].concat(Array(6).fill('recall'), ['listenIntro'], Array(6).fill('listen'), Array(4).fill('talk'), ['minute']));
  assert.deepStrictEqual(six.recalls.map(r => r.en).slice(0, 4), ['I like Formula 1.', 'My favorite team is Colo Racing.', 'I watch the races with Ana María.', "She's my friend."]);
  const res = await text(page, '#cpResult');
  log('result:', res.replace(/\n/g, ' '));
  assert.ok(res.includes('Entendiste 5 de 6 sin ver el español.') && res.includes('De memoria dijiste 5 de 6 frases.'));
  await snap(page, 'checkpoint-result');
  const h6 = await handoffText(page);
  log('\n--- hand-off, checkpoint: ' + Array.from(h6).length + ' characters ---\n' + h6.split('\nREGLAS')[0] + '\n[rules of the checkpoint template]\n---');
  assert.ok(Array.from(h6).length <= limits.max_chars);
  for (const t of ['clase hablada de repaso', 'CLASE DE HOY: Fórmula 1, clase 6: Yo y la Fórmula 1', 'CLASE PASADA: Con quién veo las carreras. Me fue más o menos. La que más me costó: She\'s a big fan.',
    'MIS FRASES:\n1. I like Formula 1.\n2. My favorite team is Colo Racing.\n3. I watch the races with Ana María.\n4. She\'s my friend.\n5. My favorite driver is Franco Colapinto.\n6. She\'s a big fan.\n', 'que hoy es repaso sin nada nuevo']) assert.ok(h6.includes(t), 'checkpoint hand-off has: ' + t);
  assert.ok(!h6.includes('REPASO:'));
  await click(page, 'Sí, probemos');   // Spanish tap-to-show is offered after checkpoint 1
  p = await profile(page);
  assert.strictEqual(p.set.es, 'tap'); assert.deepStrictEqual([p.cp['6'].heard, p.cp['6'].of, p.cp['6'].recall], [5, 6, 5]);

  log('\n== Session 8: the core first, then the two extra phrases ==');
  await click(page, 'Volver al inicio');
  await page.locator('[data-a=start][data-v=formula1-8]').click();
  const eight = await playClass(page, { hideEs: true, slots: { 'Dónde': 'en casa', 'estuvo': 'reñida', 'estabas tú': 'nervioso' } });
  log('screens:', eight.seen.join(' '));
  log('phrases:', eight.phrases.join(' | '));
  assert.strictEqual(eight.seen.filter(x => x === 'slot').length, 3, 'the person named in session 5 is not asked again');
  assert.ok(eight.extOffered && eight.seen.indexOf('ext') > eight.seen.indexOf('talk'), 'the core is a whole lesson before the extension');
  assert.deepStrictEqual(eight.phrases, ['I was at home for the last race.', 'It was close.', 'I was nervous.', 'My favorite part was the start.', 'I was with Ana María.']);
  assert.strictEqual(eight.es[0], 'Para la última carrera estaba en casa.');
  p = await profile(page);
  assert.ok(p.hid.includes('formula1-8.p2') && !p.hid.includes('formula1-8.p1'), 'a phrase left with its Spanish hidden is counted');
  assert.deepStrictEqual(p.classes.map(c => c.lesson), ['formula1-1', 'formula1-5', 'formula1-6', 'formula1-8']);
  await click(page, 'Volver al inicio');
  await page.locator('#nav button', { hasText: 'Mi avance' }).click();
  av = await text(page, '#view');
  assert.ok(av.includes('Frases que recordaste después de siete días o más: 4') && av.includes('Entendiste 5 de 6 sin ver el español.'), 'the progress view');
  log('progress view:', av.split('Lo que ya sabes')[1].split('Tu camino')[0].replace(/\s+/g, ' ').trim());
  await snap(page, 'avance-end');
  const size = JSON.stringify(p).length;
  log('profile after four classes: ' + size + ' bytes of 32768');
  assert.deepStrictEqual(page.errors, [], 'no page errors');
  await page.context().close();
}

async function others(browser) {
  log('\n== An interest that matches nothing ==');
  let page = await newPage(browser);
  await firstRun(page, { name: 'Rosa', door: 'Parto de cero', about: 'Quiero aprender inglés para mi trabajo', mic: false });
  assert.ok(await has(page, 'Todavía no tengo clases sobre eso. Elige lo que más se parezca a ti:'));
  const list = await page.locator('.chip').allInnerTexts();
  assert.strictEqual(list.length, 25, 'the whole list, without the generic topic'); assert.ok(list[0].includes('Fútbol') && list.some(x => x.includes('Mi día a día')));
  assert.ok(await page.locator('#obNext').isDisabled());
  await snap(page, 'unmatched');
  await page.locator('.chip', { hasText: 'Mi día a día' }).click();
  await click(page, 'Continuar'); await click(page, 'Empezar', true);
  await page.locator('#classCard').waitFor();
  let p = await profile(page);
  assert.deepStrictEqual([p.unmatched, p.about, p.topics, p.set.pace, p.set.try, p.set.mode], [true, 'Quiero aprender inglés para mi trabajo', ['daily-life'], 3, false, 'said']);
  log('home says:', (await text(page, '#classCard')).replace(/\n+/g, ' / '));
  await snap(page, 'unmatched-home');
  assert.deepStrictEqual(page.errors, []);
  await page.context().close();

  log('\n== A hobby outside the catalogue (the generic topic) ==');
  page = await newPage(browser);
  await firstRun(page, { name: 'Luis', door: 'Parto de cero', about: 'me gusta la pesca', mic: false });
  assert.ok(await has(page, 'Todavía no tengo clases hechas a mano sobre la pesca.'));
  await snap(page, 'generic');
  await page.context().close();

  log('\n== Door 1 at three phrases, without speech in the browser ==');
  page = await newPage(browser, { speech: false });
  await page.addInitScript(() => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); delete window.speechSynthesis; });
  await firstRun(page, { name: 'Marta', door: 'Parto de cero', about: 'soy analista de datos', speech: false });
  await click(page, 'Continuar'); await click(page, 'Empezar', true);
  await page.locator('[data-a=start][data-v=data-science-1]').click();
  const ds = await playClass(page, { speech: false, ext: false });
  log('screens:', ds.seen.join(' '));
  assert.ok(!ds.seen.includes('try') && ds.seen.filter(x => x === 'phrase').length === 3 && ds.seen.filter(x => x === 'talk').length === 2 && ds.extOffered);
  assert.deepStrictEqual(ds.phrases, ['I work with data.', "I'm a data scientist.", 'I use Python.']);
  const h = await handoffText(page);
  assert.ok(h.includes('FRASES NUEVAS:\n1. I work with data.\n2. I\'m a data scientist.\n3. I use Python.\n\nREGLAS'), 'three phrases are sent at this pace');
  // Leaving in the middle of a class and coming back continues where it stopped.
  await click(page, 'Volver al inicio');
  assert.deepStrictEqual(page.errors, []);
  await page.context().close();

  log('\n== A class left half way is picked up after a reload ==');
  page = await newPage(browser);
  await firstRun(page, { name: 'Ana', door: 'Me defiendo', about: 'veo F1 los domingos', mic: false });
  await click(page, 'Continuar'); await click(page, 'Empezar', true);
  await page.locator('[data-a=start][data-v=formula1-1]').click();
  await page.locator('#screen').waitFor();
  await click(page, 'Empezar', true); await page.locator('#screen .opt').first().click(); await click(page, 'Continuar');
  await page.fill('#slotIn', 'Alex'); await click(page, 'Continuar');
  await page.reload();
  await click(page, 'Continuar mi clase');
  assert.ok((await text(page, '#screen h2')).includes('¿Cuándo ves las carreras?'), 'back on the third question');
  await page.context().close();

  log('\n== A version-1 profile ==');
  page = await newPage(browser, { seed: { name: 'Camila', level: 'basico', about: OWNER, xp: 40, lessons: 2, facts: [{ when: '03-12-2026', topic: 'futbol', es: 'Real Madrid jugó contra Liverpool esta semana.' }] } });
  await page.goto(BASE + '/');
  await page.getByText('Actualizamos Ya Entendí').waitFor();
  assert.ok(await has(page, 'tu avance anterior no se pudo conservar'));
  await snap(page, 'v1');
  await click(page, 'Continuar');
  assert.strictEqual(await page.inputValue('#obName'), 'Camila'); await click(page, 'Continuar');
  assert.ok(await page.locator('.opt.sel', { hasText: 'He empezado varias veces' }).count(), 'basic became door 2'); await click(page, 'Continuar');
  await click(page, 'Continuar'); await click(page, 'Así está bien'); await click(page, 'Prefiero no usar el micrófono');
  assert.strictEqual(await page.inputValue('#obAbout'), OWNER); await click(page, 'Continuar');
  assert.strictEqual(await page.locator('.chip.on').count(), 2); await click(page, 'Continuar'); await click(page, 'Empezar', true);
  await page.locator('#classCard').waitFor();
  p = await profile(page);
  assert.deepStrictEqual([p.v, p.name, p.door, p.topics, p.classes.length, p.xp], [2, 'Camila', 'otra-vez', ['formula1', 'data-science'], 0, undefined]);
  assert.deepStrictEqual(page.errors, []);
  await page.context().close();
}

async function accounts(browser) {
  log('\n== Account mode: Google sign-in (simulated), the profile on the server ==');
  const page = await newPage(browser);
  const saved = [];
  page.on('response', r => { if (r.url().endsWith('/api/profile')) saved.push(r.status()); });
  await page.goto(ACCOUNTS + '/');
  await click(page, 'Continuar con Google');
  await page.locator('#obName, .notice').first().waitFor();
  // The stand-in server keeps its accounts between runs: start from a new one.
  await page.evaluate(() => fetch('/api/me/delete', { method: 'POST', headers: { 'x-roe': '1', 'content-type': 'application/json' }, body: '{"confirm":"ELIMINAR"}' }));
  await page.goto(ACCOUNTS + '/');
  await click(page, 'Continuar con Google');
  await page.locator('#obName').waitFor();
  assert.strictEqual(await page.inputValue('#obName'), 'Cata', 'the name comes from the account');
  await click(page, 'Continuar'); await click(page, 'Parto de cero'); await click(page, 'Continuar');
  await click(page, 'Continuar'); await click(page, 'Así está bien'); await click(page, 'Prefiero no usar el micrófono');
  await page.fill('#obAbout', OWNER); await click(page, 'Continuar'); await click(page, 'Continuar'); await click(page, 'Empezar', true);
  await page.locator('[data-a=start][data-v=formula1-1]').click();
  await playClass(page, { ext: false });
  await click(page, 'Volver al inicio');
  await page.waitForFunction(() => true); await page.waitForTimeout(700);
  assert.ok(saved.length && saved.every(s => s === 204), 'the server accepted the profile: ' + saved);
  assert.strictEqual(await page.evaluate(() => localStorage.getItem('roe-guest-v1')), null, 'nothing is kept in the browser for an account');
  const me = await page.evaluate(() => fetch('/api/me', { headers: { 'x-roe': '1' } }).then(r => r.json()));
  assert.deepStrictEqual([me.profile.v, me.profile.name, me.profile.classes[0].lesson, me.profile.classes[0].n], [2, 'Cata', 'formula1-1', 3]);
  log('profile on the server: ' + JSON.stringify(me.profile).length + ' bytes');
  await page.reload(); await page.locator('#classCard').waitFor();
  assert.ok((await text(page, '#classCard')).includes('Tu clase 2'), 'restored from the server after a reload');
  // A version-1 profile on the server is converted too.
  await page.evaluate(() => fetch('/api/profile', { method: 'PUT', headers: { 'x-roe': '1', 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Cata', level: 'cero', about: 'fútbol', xp: 0, lessons: 0, facts: [] }) }));
  await page.reload(); await page.getByText('Actualizamos Ya Entendí').waitFor();
  assert.deepStrictEqual(page.errors, []);
  await page.context().close();
}

(async () => {
  const limits = await (await fetch(BASE + '/content/handoff.json')).json();
  const lesson = await fetch(BASE + '/content/lessons/formula1-1.json');
  assert.ok(lesson.ok && /json/.test(lesson.headers.get('content-type')), 'a lesson file is served as JSON');
  log('lesson file served: ' + lesson.status + ' ' + lesson.headers.get('content-type') + ' ' + (lesson.headers.get('cache-control') || ''));
  const local = /\/\/(localhost|127\.0\.0\.1)/.test(BASE);
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
    proxy: !local && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
  try {
    await ownerPath(browser, limits);
    await others(browser);
    if (ACCOUNTS) await accounts(browser);
    log('\nALL OK');
  } finally { await browser.close(); }
})().catch(e => { console.error('\nFAILED: ' + (e && e.stack || e)); process.exit(1); });
