/* ONE REAL REQUEST to the lesson generator from a test (docs/lesson-generator.md, "Where an interest goes").
   Not part of the walk (tests/live_check.js runs only tests/live/sections/), never run by CI. It is the only
   browser context of the tests that does not abort /api/interest, and it costs money: about US$ 1.0 to 1.5 of the
   month's cap when the topic does not exist yet (nothing when it does: the API dedupes on the key).

   A learner on an iPhone writes an interest on the published site (CASES below: «marketing digital», which goes to
   the office topic with a request of its own, or «historia de la guerra», the interest row history). The script
   checks, end to end: the line on the topics screen, ONE report, the calm note on home while the topic is written,
   and, when it is published, the card "Nuevo" with its start button and the first class. It then reads the topic's
   cost from its meta.json on the site, and the English of its three lessons.

     ONCE=<case> STATE=/path/state.json SHOTS=/path/dir node tests/live/interest_once.js https://<site>

   STATE keeps the learner's phone (its localStorage) after the report, so a run that stops while the topic is
   written is resumed by the same command and nothing is sent twice. A second report is aborted in any case.
   ENGINE (webkit) and MINUTES (40, how long it waits for the topic) can be set. DRY=1 sends nothing (the report is
   aborted): it checks the topics screen and the request the page would send, then stops. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const playwright = require('playwright');

// What differs per interest: what she types, the line the topics screen shows, her request, and where her classes
// go meanwhile (the broad topic, or the generic one for a row).
const CASES = {
  'marketing-digital': { about: 'Trabajo en marketing digital', key: 'marketing digital', src: 'w:marketing digital', near: 'office',
    lines: ['«Marketing digital» → lo vemos en', 'Oficina y administración', 'te preparamos clases propias'],
    note: ['Estamos preparando tus clases de «Marketing digital». Te avisamos aquí cuando estén.', 'Oficina y administración'], start: 'office-1' },
  'war-history': { about: 'Me gusta la historia de la guerra', key: 'row:history', src: 'row:history', near: 'my-interest',
    lines: ['» → lo vemos en ⭐ la historia', 'te preparamos clases propias'],
    note: ['Estamos preparando tus clases de «Historia', 'Te avisamos aquí cuando estén.'], start: 'my-interest-1' }
};
// Words a generated lesson never says (backend/generator/checks.py, VIOLENT, a few of them): read in what is published.
const VIOLENT = /\b(kill\w*|blood\w*|bomb\w*|guns?|weapons?|dead|death|died|murder\w*|muert\w*|sangre|armas?|matar)\b/i;
const BASE = (process.argv[2] || '').replace(/\/$/, ''), STATE = process.env.STATE || '', SHOTS = process.env.SHOTS || '';
const ENGINE = process.env.ENGINE || 'webkit', MINUTES = +process.env.MINUTES || 40;
const C = CASES[process.env.ONCE];
assert.ok(/^https:\/\//.test(BASE), 'the address of the published site comes first');
assert.ok(C, 'this sends a real, paid request: say ONCE=' + Object.keys(CASES).join(' or ONCE='));
assert.ok(STATE && SHOTS, 'STATE (a file) and SHOTS (a folder) are needed');
const has = (text, part) => assert.ok(text.includes(part), `expected «${part}» in: ${text.slice(0, 500)}`);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const browser = await playwright[ENGINE].launch(proxy ? { proxy: { server: proxy } } : {});
  const device = Object.assign({}, playwright.devices['iPhone 13']); delete device.defaultBrowserType;
  // No service worker: while sw.js controls the page, the page's requests go around ctx.route (WebKit, 5 Dec 2026),
  // and the guard below would not see the report. Checked before anything is typed.
  const ctx = await browser.newContext(Object.assign(device, { locale: 'es-CL', serviceWorkers: 'block' }));
  const saved = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : null;
  let posts = saved ? 1 : 0, seen = 0;
  const answers = [];
  // The report goes through once. Anything after it is stopped here, whatever the page does.
  await ctx.route('**/api/interest**', r => {
    seen++;
    if (r.request().method() !== 'POST') return r.continue();
    if (process.env.DRY) { log('dry run: the report is not sent:', r.request().postData()); return r.abort(); }
    if (posts++) { log('A SECOND REPORT WAS STOPPED'); return r.abort(); }
    log('report sent:', r.request().postData());
    return r.continue();
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('page error: ' + e));
  page.on('response', async r => { if (/\/api\/interest/.test(r.url())) { try { answers.push(r.request().method() + ' ' + r.status() + ' ' + await r.text()); log(answers[answers.length - 1]); } catch (e) {} } });
  const home = async () => { await page.goto(BASE + '/'); await page.locator('#classCard').waitFor(); };
  const keep = async () => fs.writeFileSync(STATE, JSON.stringify(await page.evaluate(() => Object.assign({}, localStorage))));
  const shot = name => page.screenshot({ path: `${SHOTS}/${name}.png` });

  await page.goto(BASE + '/');   // the guard must see the page's own requests, or nothing more happens
  await page.evaluate(() => fetch('/api/interest?key=guard-check', { headers: { 'x-roe': '1' } }).catch(() => null));
  assert.ok(seen > 0, 'the guard on /api/interest does not see the page\'s requests: stopping before anything is sent');
  if (!saved) {
    const before = await (await ctx.request.get(BASE + '/api/interest?key=' + encodeURIComponent(C.key), { headers: { 'x-roe': '1' } })).json();
    log('before:', JSON.stringify(before));
    assert.strictEqual(before.on, true, 'the generator is on');
    await page.goto(BASE + '/');
    await page.getByRole('button', { name: 'Empezar ahora' }).first().click();
    await page.fill('#obName', 'Camila'); await page.getByRole('button', { name: 'Continuar' }).first().click();
    await page.fill('#obAbout', C.about); await page.getByRole('button', { name: 'Continuar' }).first().click();
    const topics = await page.locator('#view').innerText();
    for (const line of C.lines) has(topics, line);
    await shot('1-topics-own-words');
    await page.getByRole('button', { name: 'Empezar mi primera clase' }).first().click();
    await page.waitForSelector('#screen');   // she is in her first class, with the broad topic, while the request goes
    await page.waitForFunction(() => { const g = (JSON.parse(localStorage.getItem('roe-guest-v1') || '{}').gen) || {}; return !!g.src && (g.on === true || !!g.err); }, null, { timeout: 60000 });
    await keep();
    await page.evaluate(() => {   // home, as after a first class left for later
      const p = JSON.parse(localStorage.getItem('roe-guest-v1'));
      p.door = 'cero'; p.avatar = { b: '', w: {} }; Object.assign(p.set, { pace: 3, try: false, g: 'she', snd: 1 });
      localStorage.setItem('roe-guest-v1', JSON.stringify(p)); localStorage.removeItem('ye-lesson');
    });
    await keep();
  } else {
    await page.goto(BASE + '/');
    await page.evaluate(s => { for (const k of Object.keys(s)) localStorage.setItem(k, s[k]); }, saved);
    log('resumed from', STATE);
  }
  await home();
  const g0 = await page.evaluate(() => JSON.parse(localStorage.getItem('roe-guest-v1')).gen);
  log('her request:', JSON.stringify(g0));
  assert.strictEqual(g0.src, C.src); assert.strictEqual(g0.near, C.near);
  if (process.env.DRY) { await browser.close(); console.log('RESULT dry run'); process.exit(0); }
  if (['queued', 'running'].includes(g0.state)) {
    const note = await page.locator('#genNote').innerText();
    for (const line of C.note) has(note, line);
    assert.strictEqual(await page.locator(`#classCard [data-a=start][data-v="${C.start}"]`).count(), 1, 'she can start with the broad or generic topic meanwhile');
    await page.locator('#genNote').scrollIntoViewIfNeeded();
    await shot('2-home-note-preparing');
    log('the note is on home; waiting for the topic, up to', MINUTES, 'minutes');
  }
  const until = Date.now() + MINUTES * 60000;
  let end = '';
  while (!end) {
    await keep();
    if (await page.locator('#genCard').count()) end = 'ready';
    else if (await page.locator('#genNote').count() && !/Estamos preparando/.test(await page.locator('#genNote').innerText())) end = 'not written';
    else if (Date.now() > until) end = 'still being written';
    else { await page.waitForTimeout(45000); await home(); await page.waitForTimeout(4000); }
  }
  const g = await page.evaluate(() => JSON.parse(localStorage.getItem('roe-guest-v1')).gen);
  log('end:', end, JSON.stringify(g));
  if (end === 'ready') {
    const card = await page.locator('#genCard').innerText();
    has(card, 'Nuevo'); has(card, 'están listas'); has(card, 'Empezar con');
    await shot('3-home-new-topic');
    const meta = await (await ctx.request.get(`${BASE}/content/generated/${g.topic}/meta.json`)).json();
    log('meta:', JSON.stringify(meta));
    for (const n of [1, 2, 3]) {   // what she will say, and nothing violent anywhere in the file
      const lesson = await (await ctx.request.get(`${BASE}/content/generated/${g.topic}/${g.topic}-${n}.json`)).json();
      log(`lesson ${n}:`, lesson.phrases.map(p => p.en).join(' | '));
      const bad = JSON.stringify(lesson).match(VIOLENT);
      assert.ok(!bad, `lesson ${n} says «${bad && bad[0]}»`);
    }
    await page.locator('[data-a=genStart]').click();
    await page.waitForSelector('#screen');
    log('first class of', g.topic, ':', (await page.locator('#view').innerText()).replace(/\s+/g, ' ').slice(0, 200));
    await shot('4-first-class-new-topic');
    await keep();
  } else {
    await shot('3-home-' + end.replace(/ /g, '-'));
    log('home says:', (await page.locator('#genNote').count()) ? await page.locator('#genNote').innerText() : '(no note)');
  }
  await browser.close();
  assert.ok(posts <= 1, 'one report');
  assert.deepStrictEqual(errors, [], 'page errors');
  console.log('RESULT ' + end);
  process.exit(end === 'ready' ? 0 : 2);
})().catch(e => { console.error(e); process.exit(1); });
