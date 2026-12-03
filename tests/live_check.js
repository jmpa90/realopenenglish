/* A short walk through the published page at phone size (375×812), for after a deploy:
     node tests/live_check.js https://d1r7cqnu0knji5.cloudfront.net        (or a local server address)
   The landing with the intro animation, first runs, sessions in sequence, the generic topic, the hand-off text
   and pasted notes. Fails on any console error, on a slash form ("cansado/a") or a "pronto"/"adelantar" on a
   screen. Speech is a stand-in. Needs Playwright (NODE_PATH may have to point at it). SHOTS=dir saves pictures. */
'use strict';
const assert = require('assert');
const { chromium } = require('playwright');
const BASE = (process.argv[2] || 'http://localhost:8765').replace(/\/$/, '');
const SHOTS = process.env.SHOTS || '';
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
  await btn(page, 'Continuar'); await btn(page, 'Empezar', true);
  await page.locator('#classCard').waitFor();
}
/* Plays the class on screen to its last screen; returns what it showed. */
async function play(page, id) {
  const seen = [], es = [];
  for (let guard = 0; guard < 300; guard++) {
    await page.waitForSelector('#screen, #mine, #cpResult');
    if (!(await page.locator('#screen').count())) break;
    const t = await page.locator('#screen').getAttribute('data-t');
    seen.push(t);
    const text = await clean(page, id + ' ' + t);
    if (t === 'hunt') await btn(page, 'Todavía no');
    else if (t === 'intro' || t === 'listenIntro') await btn(page, 'Empezar', true);
    else if (t === 'words0' || t === 'tip' || t === 'sound') await btn(page, 'Continuar');
    else if (t === 'slot') {
      if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Luna'); else await page.locator('#screen .opt').first().click();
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
    } else if (t === 'talk') await page.locator('#said').click();
    else if (t === 'ext') await btn(page, 'Sí, dos frases más');
    else if (t === 'listen') { await btn(page, 'La entendí', true); await btn(page, 'Continuar'); }
    else if (t === 'minute') await btn(page, 'Listo, las dije');
    else throw new Error('unknown screen ' + t);
  }
  await clean(page, id + ' end');
  return { seen, es };
}
async function startClass(page, id) {
  await page.goto(BASE + '/');
  const card = await page.locator('#classCard').innerText();
  await clean(page, 'home before ' + id);
  await page.locator(`#classCard [data-a=start][data-v="${id}"]`).click();
  const r = await play(page, id);
  r.card = card;
  await snap(page, 'done-' + id);
  return r;
}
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
  let page = await open(browser);

  // 1. The landing: the animation takes its place without moving the button, and plays.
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
  console.log('landing: animation mounted and running, button did not move, smallest text', land.small.toFixed(1), 'px');

  // 2. A first run choosing Fórmula 1, then sessions 1, 2 and 3 in sequence, with the hand-off and notes.
  await firstRun(page, { name: 'Camila', pick: ['formula1'], g: 'Como a ella' });
  assert.ok(!(await page.locator('.intro-slot, .yei').count()), 'no animation above the lessons');
  let r = await startClass(page, 'formula1-1');
  assert.ok(r.card.includes('Tu primera clase'), r.card);
  const hand = await page.locator('#handoffText').evaluate(e => e.textContent);
  assert.ok(hand.includes('Camila') && hand.includes('1. I like Formula 1.') && hand.includes('NOTA DE CLASE') && hand.includes('ninguna, es mi primera clase'), hand);
  console.log('formula1-1 done (' + r.seen.length + ' screens); hand-off text built,', hand.length, 'characters');
  console.log('  ', await note(page, 'NOTA DE CLASE\nFrases bien: 1, 2\nFrases por repasar: 3\nNo alcanzamos: -\nComentario: Muy buen comienzo.\nFIN DE NOTA', 'te entendió 2 de 3 frases'));
  r = await startClass(page, 'formula1-2');
  assert.ok(r.card.includes('Tu clase 2') && r.seen.includes('recall'), r.card);
  const hand2 = await page.locator('#handoffText').evaluate(e => e.textContent);
  assert.ok(hand2.includes('Nota: 2 de 3 frases bien.') && hand2.includes('R1. '), hand2);
  console.log('formula1-2 done; its hand-off carries the last note and the review');
  console.log('  ', await note(page, 'NOTA DE CLASE\nFrases bien: -\nFrases por repasar: -\nNo alcanzamos: 1, 2, 3\nFIN DE NOTA', 'No alcanzaron a ver las frases'));
  r = await startClass(page, 'formula1-3');
  assert.ok(r.card.includes('Tu clase 3'), r.card);
  const hand3 = await page.locator('#handoffText').evaluate(e => e.textContent);
  assert.ok(!hand3.includes('0 de 0'), hand3);
  await page.goto(BASE + '/');
  assert.ok((await page.locator('#classCard').innerText()).includes('Tu clase 4'), 'the position is session 4');
  console.log('formula1-3 done; home offers session 4; no "0 de 0", no "adelantar", no "pronto"');

  // 3. Other topics: session 1 of each, pets also session 2; the learner's own gender in a phrase.
  for (const [topic, n, g, word] of [['pets', 2, 'Como a él', ''], ['data-science', 1, 'Como a ella', 'científica de datos'], ['daily-life', 1, 'Prefiero no decir', ''],
    ['music', 1, 'Como a ella', ''], ['health', 1, 'Como a él', 'enfermero']]) {
    page = await open(browser);
    await firstRun(page, { name: 'Ale', pick: [topic], g, door: 'Me defiendo' });
    for (let k = 1; k <= n; k++) {
      r = await startClass(page, topic + '-' + k);
      if (k === 1 && word) assert.ok(r.es.some(t => t.includes(word)), topic + ': ' + word + ' not in ' + r.es.join(' | ').slice(0, 400));
      console.log(`${topic}-${k} done (${r.seen.length} screens)` + (k === 1 && word ? `, shows «${word}»` : ''));
    }
    await page.context().close();
  }

  // 4. The generic topic: an interest outside the hand-made topics, and a text that matches nothing.
  page = await open(browser);
  await firstRun(page, { name: 'Pedro', about: 'Me gusta la pesca', g: 'Como a él', expectTopics: 'Todavía no tengo clases hechas a mano sobre la pesca' });
  r = await startClass(page, 'my-interest-1');
  assert.ok(r.es.some(t => t.includes('I like fishing.')), r.es.join(' | ').slice(0, 300));
  const handG = await page.locator('#handoffText').evaluate(e => e.textContent);
  assert.ok(handG.includes('1. I like fishing.'), handG);
  console.log('my-interest-1 done with «la pesca»: I like fishing.');
  page = await open(browser);
  await firstRun(page, { name: 'Rosa', about: 'xyzzy qwerty plugh', pick: ['cooking'], expectTopics: 'Todavía no tengo clases sobre eso' });
  console.log('an unmatched text leads to the topic list');

  await browser.close();
  assert.deepStrictEqual(errors, [], 'console or network errors');
  console.log('\nLIVE CHECK OK: no console errors, no failed requests');
})().catch(e => { console.error(errors.join('\n')); console.error(e); process.exit(1); });
