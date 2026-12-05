/* Live check, section 49 (run by tests/live_check.js): the two learners (docs/ux-two-learners.md), outside the
   lesson. B (older, zero English, from WhatsApp) writes his three interests in one sentence: each is said in his words
   where it goes; the war goes to the general classes of history and is asked for; the conspiracies, which match
   nothing, are said, kept and asked for after it, on a later day; a refusal offers another topic right in the note.
   A (younger) writes eleven interests: every topic she named stays hers, «Música clásica» in her words, and nothing she
   did not mean («estudiando» is not her day). The lesson generator is never reached: open() aborts /api/interest
   first, and the answers below are written here. */
'use strict';
const { assert, BASE, btn, clean, forwardInView, has, hasNot, open, stored, targets } = require('../helpers');

const WA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/2.24.17.78';
const B_SAYS = 'me gusta la historia de la guerra, las conspiraciones y el ruso que escribe ciencia ficción';
const A_SAYS = 'Trabajo en marketing digital, me gusta la música clásica y mis gatos. Estoy estudiando para la certificación de AWS, análisis de datos, SQL y Python. Me gusta cocinar, viajar y ver series';

async function topicsScreen(page, name, about) {
  await page.goto(BASE + '/');
  await page.locator('[data-a=guest]').first().click();
  await page.fill('#obName', name); await btn(page, 'Continuar');
  await page.fill('#obAbout', about); await btn(page, 'Continuar');
  await page.locator('#firstClass').waitFor();
  return clean(page, 'topics of ' + name);
}
// Home with the first run done and no class in the way (as section 25 does).
async function home(page) {
  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('roe-guest-v1'));
    p.door = 'cero'; p.gates = {}; p.avatar = { b: '', w: {} }; Object.assign(p.set, { pace: 3, try: false, g: 'he', snd: 1 });
    localStorage.setItem('roe-guest-v1', JSON.stringify(p)); localStorage.removeItem('ye-lesson');
  });
  await page.goto(BASE + '/');
  await page.locator('#classCard').waitFor();
}

module.exports = {
  k: 49,
  title: 'the two learners: every interest said in their own words; the war asked for, the conspiracies kept and asked for next; a refusal offers another topic',
  async run(T) {
    const { browser } = T;
    // B, inside WhatsApp's browser, with a generator that answers from here.
    let page = T.page = await open(browser, { userAgent: WA });
    const posts = [];
    let state = 'queued';
    await page.context().route('**/api/interest**', r => {
      if (r.request().method() === 'POST') posts.push(JSON.parse(r.request().postData()));
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ on: true, state, key: 'row:history', label: 'la historia' }) });
    });
    let t = await topicsScreen(page, 'Raúl', B_SAYS);
    for (const s of ['«Ciencia ficción» → lo vemos en', 'Libros y lectura', '«Historia de la guerra» → lo vemos en', 'la historia, con tres clases generales',
      '«Conspiraciones» → todavía no tengo clases sobre eso', 'Lo anotamos']) has(t, s);
    hasNot(t, 'la ciencia', 'science fiction is not the row of science'); hasNot(t, 'hechas a mano', 'said once, in the line');
    assert.strictEqual(await page.locator('#obFinds p').count(), 3, 'one line for each thing he wrote');
    await targets(page, 'topics of B');
    await forwardInView(page, '#obNext', 'topics of B: the way on stays on the screen');
    await btn(page, 'Empezar mi primera clase');
    await page.waitForSelector('#screen, [data-a=gateAns]');
    let p = await stored(page);
    assert.deepStrictEqual([p.topics, p.interests], [['reading'], ['history']]);
    assert.deepStrictEqual(p.own.map(o => [o.t, o.w]), [['reading', 'Ciencia ficción'], ['row:history', 'Historia de la guerra'], ['', 'Conspiraciones']]);
    await page.waitForFunction(() => !!((JSON.parse(localStorage.getItem('roe-guest-v1')) || {}).gen || {}).src);
    assert.deepStrictEqual(posts.map(x => x.row || x.text), ['history'], 'the war first, one request at a time');
    // While it is written, home says it in his words.
    await home(page);
    has(await page.locator('#genNote').innerText(), 'Estamos preparando tus clases de «Historia de la guerra»');
    await clean(page, 'home of B, history being written');
    // Not written: said kindly, with another topic one tap away.
    state = 'declined';
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    await page.waitForFunction(() => /no vamos a poder/.test((document.querySelector('#genNote') || {}).textContent || ''));
    t = await page.locator('#genNote').innerText();
    has(t, 'Esta vez no vamos a poder preparar clases propias de «Historia de la guerra».'); hasNot(t, 'Sobre mí →', 'no way to find by himself');
    await clean(page, 'home of B, history refused'); await targets(page, 'home of B, history refused');
    await btn(page, 'Elegir otro tema');
    await page.locator('#topicAddCard').waitFor();
    await clean(page, 'Mis temas from the note');
    // A later day: the conspiracies are asked for, in his words.
    state = 'queued';
    await page.evaluate(() => { const q = JSON.parse(localStorage.getItem('roe-guest-v1')); q.gen.tried = '2000-01-01'; localStorage.setItem('roe-guest-v1', JSON.stringify(q)); });
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    await page.waitForFunction(() => (((JSON.parse(localStorage.getItem('roe-guest-v1')) || {}).gen || {}).src || '') === 'w:conspiraciones');
    assert.deepStrictEqual(posts.map(x => x.row || x.text), ['history', 'Conspiraciones']);
    has(await page.locator('#genNote').innerText(), 'Estamos preparando tus clases de «Conspiraciones»');
    await page.context().close();

    // A: everything she named that has a topic stays hers, in her words.
    page = T.page = await open(browser);
    t = await topicsScreen(page, 'Sofía', A_SAYS);
    assert.strictEqual(await page.locator('[data-a=obDrop]').count(), 8, 'eight topics, none dropped without a word');
    for (const s of ['«Música clásica» → lo vemos en', '«Marketing digital» → lo vemos en', '«AWS» → lo vemos en', '«Cocinar» → lo vemos en', '«Viajar» → lo vemos en', '«Series» → lo vemos en']) has(t, s);
    hasNot(t, 'Estudiando'); hasNot(t, 'Mi día a día');
    await forwardInView(page, '#obNext', 'topics of A, more than two screens tall: the way on stays on the screen');
    await btn(page, 'Empezar mi primera clase');
    await page.waitForSelector('#screen, [data-a=gateAns]');
    p = await stored(page);
    assert.deepStrictEqual(p.topics, ['data-science', 'music', 'office', 'pets', 'programming', 'cooking', 'travel', 'movies-series']);
  }
};
