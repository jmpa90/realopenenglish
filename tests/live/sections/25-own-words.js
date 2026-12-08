/* Live check, section 25 (run by tests/live_check.js): what a learner writes is always visibly handled
   (docs/lesson-generator.md, "Where an interest goes"). The lesson generator is never reached: every context
   comes from open(), which aborts /api/interest first, and the answers below are written here. */
'use strict';
const { assert, BASE, btn, clean, DOOR_ID, firstRun, G_ID, has, hasNot, open, pageChecks, snap, stored, tab, view } = require('../helpers');

const TOPIC = 'gen-test-marketing';
/* A generator that answers from this file. o.post: the answer to the report; o.get(): the answer to each check;
   o.published(): whether the new topic is on the site. Returns what the page sent. */
async function generator(page, o) {
  const sent = { posts: [], gets: 0, urls: [] };
  const ctx = page.context();
  await ctx.route('**/api/interest**', async r => {
    const req = r.request();
    if (req.method() === 'POST') { sent.posts.push(JSON.parse(req.postData())); return r.fulfill({ status: 200, contentType: 'application/json', body: typeof o.post === 'string' ? o.post : JSON.stringify(o.post) }); }
    sent.gets++; sent.urls.push(new URL(req.url()).search);
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o.get ? o.get() : o.post) });
  });
  // The site's own generated topics are kept out, so the walk reads the same before and after one is published.
  await ctx.route('**/content/generated/catalogue.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ format: 2,
    topics: o.published && o.published() ? [{ id: TOPIC, kind: 'job', name_es: 'Marketing digital', emoji: '📣', sessions: 3, search_en: ['digital marketing'],
      keywords: ['zz marketing de prueba'], generated: true, path: `content/generated/${TOPIC}/`, lessons: [1, 2, 3], added: '2026-12-05' }] : [] }) }));
  await ctx.route(`**/content/generated/${TOPIC}/*.json`, async r => {   // its lessons: a hand-made topic's, under its name
    const n = /-(\d)\.json/.exec(r.request().url())[1];
    const body = (await (await ctx.request.get(`${BASE}/content/lessons/soccer-${n}.json`)).text()).split('"soccer-').join(`"${TOPIC}-`).replace('"topic": "soccer"', `"topic": "${TOPIC}"`);
    return r.fulfill({ status: 200, contentType: 'application/json', body });
  });
  return sent;
}
// From the first class of a first run to home, once the report has its answer (as firstRun does without o.stay).
async function home(page, answered) {
  if (answered) await page.waitForFunction(() => { const g = (JSON.parse(localStorage.getItem('roe-guest-v1') || '{}').gen) || {}; return !!g.src || g.on === false; });
  await page.evaluate(([door, g]) => {
    const p = JSON.parse(localStorage.getItem('roe-guest-v1'));
    p.door = door; p.gates = {}; p.avatar = { b: '', w: {} };
    Object.assign(p.set, { pace: 3, try: false, g, snd: 1 });
    localStorage.setItem('roe-guest-v1', JSON.stringify(p)); localStorage.removeItem('ye-lesson');
  }, [DOOR_ID['Parto de cero'], G_ID['Como a ella']]);
  await page.goto(BASE + '/');
  await page.locator('#classCard').waitFor();
}
const reload = async page => { await page.goto(BASE + '/'); await page.locator('#classCard').waitFor(); };

module.exports = {
  k: 25,
  title: 'her own words: «marketing digital» goes to a broad topic, is asked for, prepared, published as new; a refusal and a lost request are said too',
  async run(T) {
    const { browser } = T;
    let page = T.page;
    const { check } = pageChecks(() => page);

    // 1. The generator writes the topic: said where she typed it, on home while it is written, new when published.
    const MD = { key: 'marketing digital', id: 'f00d.marketing digital', label: 'marketing digital' };
    let state = 'running', sent = await generator(page, { post: Object.assign({ on: true, state: 'queued' }, MD),
      get: () => (state === 'ready' ? Object.assign({ on: true, state: 'ready', name_es: 'Marketing digital', topic: TOPIC }, MD)
        : Object.assign({ on: true, state, name_es: 'Marketing digital' }, MD)), published: () => state === 'ready' });
    await firstRun(page, { name: 'Camila', about: 'Trabajo en marketing digital', stay: true, expectTopics: '«Marketing digital» → lo vemos en' });
    await home(page, true);
    assert.deepStrictEqual(sent.posts.map(p => [p.text, p.near, typeof p.gid]), [['Marketing digital', 'office', 'string']], 'her words and the broad topic, once');
    let t = await page.locator('#genNote').innerText();
    has(t, 'Estamos preparando tus clases de «Marketing digital». Te avisamos aquí cuando estén.'); has(t, 'Mientras tanto, lo vemos en'); has(t, 'Oficina y administración');
    assert.ok(!(await page.locator('#moreOpts').count()), 'the note is on home as it opens, not under «Más opciones»');
    assert.strictEqual(await page.locator('#classCard [data-a=start][data-v="office-1"]').count(), 1, 'she starts right away with the broad topic');
    await check('home while her topic is prepared');
    await tab(page, 'yo');
    t = await page.locator('#ownList').innerText();
    has(t, '«Marketing digital» → lo vemos en'); has(t, 'Oficina y administración'); has(t, 'estamos preparando clases propias');
    await check('Sobre mi with her own words');
    state = 'ready';
    await reload(page);
    await page.locator('#genCard').waitFor();
    t = await page.locator('#genCard').innerText();
    has(t, 'Nuevo'); has(t, 'Tus clases de Marketing digital están listas'); has(t, 'Empezar con'); has(t, 'Seguir como antes');
    assert.ok(!(await page.locator('#genNote').count()), 'the note gives way to the new topic');
    assert.ok(await page.evaluate(() => document.querySelector('#genCard').compareDocumentPosition(document.querySelector('#classCard')) & Node.DOCUMENT_POSITION_FOLLOWING), 'the new topic comes first on home');
    await check('home with the new topic');
    await page.locator('[data-a=genStart]').click();
    await page.waitForSelector('#screen');
    await clean(page, 'the first class of the new topic');
    let p = await stored(page);
    assert.ok(p.topics.includes(TOPIC) && p.topics.includes('office') && p.gen.use === TOPIC, 'the new topic joins hers; the broad one stays');
    assert.strictEqual(JSON.parse(await page.evaluate(() => localStorage.getItem('ye-lesson'))).id, TOPIC + '-1');
    await page.evaluate(() => localStorage.removeItem('ye-lesson'));
    await reload(page);
    assert.ok(!(await page.locator('#genCard, #genNote').count()), 'said once');
    hasNot(await view(page), '«Marketing digital» → lo vemos en', 'her words have a topic of their own now: home no longer sends them to the office topic');
    assert.strictEqual(p.own.find(o => o.w === 'Marketing digital').n, TOPIC, 'her words point at the topic written for them');
    await tab(page, 'yo');
    has(await page.locator('#ownList').innerText(), '«Marketing digital» → tus clases propias de');
    await tab(page, 'hoy');
    assert.strictEqual(sent.posts.length, 1, 'never asked twice');
    // Its state is asked by the id its report answered, never by her words (tester sec, S-10).
    assert.ok(sent.urls.length && sent.urls.every(u => u === '?id=' + encodeURIComponent(MD.id)), 'asked by its id: ' + sent.urls.join(' '));
    await page.context().close();

    // 2. Declined: said kindly, with the broad topic, until she has read it.
    page = T.page = await open(browser);
    sent = await generator(page, { post: { on: true, state: 'queued', key: 'yoga', id: 'beef.yoga', label: 'yoga' }, get: () => ({ on: true, state: 'declined', key: 'yoga', id: 'beef.yoga', label: 'yoga' }) });
    await firstRun(page, { name: 'Paula', about: 'Me gusta el yoga', stay: true, expectTopics: '«Yoga» → lo vemos en' });
    await home(page, true);
    await page.waitForFunction(() => /no vamos a poder/.test((document.querySelector('#genNote') || {}).textContent || ''));
    t = await page.locator('#genNote').innerText();
    has(t, 'Esta vez no vamos a poder preparar clases propias de «Yoga».'); has(t, 'Mientras tanto, lo vemos en'); has(t, 'Deporte y ejercicio');
    assert.strictEqual(await page.locator('#classCard [data-a=start][data-v="fitness-1"]').count(), 1, 'the broad topic is offered');
    assert.strictEqual(await page.locator('#genNote [data-a=genOther]').count(), 1, 'another topic is one tap away, right in the note');
    await check('home after a refusal');
    await btn(page, 'Entendido');
    assert.ok(!(await page.locator('#genNote').count()), 'read: the note goes');
    has(await view(page), '«Yoga» → lo vemos en', 'her words stay on home');
    await reload(page);
    assert.ok(!(await page.locator('#genNote').count()) && sent.posts.length === 1, 'a refusal is not asked again');
    // A topic that failed while it was written, and a month at its cap: said, and asked again another day.
    for (const [st, said] of [['failed', 'Tus clases de «Yoga» todavía no quedaron listas'], ['capped', 'las de «Yoga» quedaron en espera'], ['failed-review', 'no quedaron lo bastante bien']]) {
      await page.evaluate(s => { const q = JSON.parse(localStorage.getItem('roe-guest-v1')); q.gen.state = s; delete q.gen.ok; localStorage.setItem('roe-guest-v1', JSON.stringify(q)); }, st);
      await reload(page);
      has(await page.locator('#genNote').innerText(), said); has(await page.locator('#genNote').innerText(), 'Deporte y ejercicio');
      await clean(page, 'home after ' + st);
      // «Sobre mí» says it in a few words, the same news (tester round 3, m3)
      await tab(page, 'yo'); await page.locator('#ownList').waitFor();
      has(await page.locator('#ownList').innerText(), { failed: 'todavía no quedaron listas: lo intentamos de nuevo otro día', capped: 'quedaron en espera: lo intentamos de nuevo más adelante',
        'failed-review': 'no quedaron lo bastante bien para dártelas' }[st]);
    }
    await page.context().close();

    // A request reported before ids (a profile that kept only its key): reported again once, which answers its id;
    // its words alone are never asked about (tester sec, S-10).
    page = T.page = await open(browser);
    sent = await generator(page, { post: { on: true, state: 'running', key: 'yoga', id: 'beef.yoga', label: 'yoga' }, get: () => ({ on: true, state: 'running', key: 'yoga', id: 'beef.yoga', label: 'yoga' }) });
    await firstRun(page, { name: 'Paula', about: 'Me gusta el yoga', stay: true, expectTopics: '«Yoga» → lo vemos en' });
    await home(page, true);
    await page.evaluate(() => { const q = JSON.parse(localStorage.getItem('roe-guest-v1')); q.gen.state = 'queued'; delete q.gen.id; localStorage.setItem('roe-guest-v1', JSON.stringify(q)); });
    sent.posts.length = 0; sent.urls.length = 0;
    await reload(page);
    await page.waitForFunction(() => !!(JSON.parse(localStorage.getItem('roe-guest-v1')).gen || {}).id);
    assert.deepStrictEqual(sent.posts.map(x => [x.text, x.row, typeof x.gid]), [['yoga', undefined, 'string']], 'its key, reported once more');
    assert.ok(sent.urls.every(u => /^\?id=/.test(u)), 'never asked by its words: ' + sent.urls.join(' '));
    has(await page.locator('#genNote').innerText(), 'Estamos preparando tus clases de «Yoga»');
    await page.context().close();

    // 3. The request did not get through: said, with the broad topic; nothing is promised.
    page = T.page = await open(browser);
    sent = await generator(page, { post: 'not an answer' });
    await firstRun(page, { name: 'Marcos', about: 'Me gusta la mecánica', stay: true, expectTopics: '«Mecánica» → lo vemos en' });
    await home(page, true);
    t = await page.locator('#genNote').innerText();
    has(t, 'Todavía no pudimos pedir tus clases de «Mecánica»'); has(t, 'Lo intentamos de nuevo otro día'); has(t, 'Autos y motos');
    hasNot(t, 'falló', 'nothing that sounds broken'); assert.strictEqual(await page.locator('#genNote [data-a=genOther]').count(), 0, 'it may still come: no other topic offered');
    hasNot(t, 'Estamos preparando');
    await check('home when the request was lost');
    // «Sobre mí» says the same true thing: it is asked again another day, without her (tester round 3, m3: it said
    // «no pudimos preparar clases propias», which read as final).
    await tab(page, 'yo'); await page.locator('#ownList').waitFor();
    t = await page.locator('#ownList').innerText();
    has(t, '«Mecánica» → lo vemos en'); has(t, 'todavía no pudimos pedir tus clases propias: lo intentamos de nuevo otro día, sin que hagas nada');
    hasNot(t, 'no pudimos preparar');
    await check('Sobre mí when the request was lost');
    await reload(page);
    assert.strictEqual(sent.posts.length, 1, 'not sent again the same day');
    await page.context().close();

    // 4. The generator is off (as everywhere else in this walk): her words and their topic, and no promise.
    page = T.page = await open(browser);
    await firstRun(page, { name: 'Elisa', about: 'Me interesa la psicología', stay: true, expectTopics: '«Psicología» → lo vemos en' });
    await home(page, true);
    assert.ok(!(await page.locator('#genNote, #genCard').count()), 'nothing is promised while the generator is off');
    has(await view(page), '«Psicología» → lo vemos en'); has(await view(page), 'Salud');
    await check('home with her words, generator off');
    // «Mis temas»: a topic in her own words. It is said where it goes, right there.
    await tab(page, 'yo'); await btn(page, 'Cambiar mis temas');
    const add = async (text, ...said) => {
      await page.fill('#topicAdd', text); await btn(page, 'Agregar', true);
      const msg = await page.locator('#topicAddMsg').innerText();
      for (const s of said) has(msg, s, text);
      return msg;
    };
    await add('ab', 'Escribe tu tema');
    await add('marketing digital', '«Marketing digital» → lo vemos en', 'Oficina y administración', 'Si podemos, además te preparamos clases propias');
    assert.strictEqual(await page.locator('[data-a=topicToggle][data-v=office].sel').count(), 1, 'the topic it went to is hers now');
    await check('Mis temas after her own words');
    hasNot(await add('fútbol', '«Fútbol» → lo vemos en'), 'clases propias', 'the topic itself: nothing more is asked for');
    await add('fotografía', '«Fotografía» → lo vemos en', 'la fotografía', 'clases generales');
    await add('corretaje de propiedades', '«Corretaje de propiedades» → todavía no tengo clases sobre eso', 'Lo anotamos');
    await check('Mis temas with words that matched nothing');
    p = await stored(page);
    assert.deepStrictEqual([p.topics, p.interests], [['health', 'office', 'soccer'], ['photography']]);
    assert.deepStrictEqual(p.own.map(o => [o.w, o.t, o.b]), [['Psicología', 'health', 1], ['Marketing digital', 'office', 1], ['Fútbol', 'soccer', 0], ['Fotografía', 'row:photography', 0], ['Corretaje de propiedades', '', 1]]);
    await btn(page, 'Listo', true);
    t = await page.locator('#ownList').innerText();
    for (const s of ['«Psicología» → lo vemos en', '«Marketing digital» → lo vemos en', '«Corretaje de propiedades» → todavía no tengo clases sobre eso']) has(t, s);
    await check('Sobre mi with everything she wrote');
  }
};
