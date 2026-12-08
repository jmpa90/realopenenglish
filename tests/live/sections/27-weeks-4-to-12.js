/* Live check, section 27 (run by tests/live_check.js): what weeks 4 to 12 add to the page, played with the two
   example lessons of docs/examples/ (served in place of daily-life-17 and daily-life-21, so the section does not
   wait for those weeks to be written, and reads the same after they are). */
'use strict';
const fs = require('fs');
const path = require('path');
const { assert, BASE, btn, clean, has, hasNot, open, play, tab, toTutor } = require('../helpers');

const example = id => JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '..', 'docs', 'examples', id + '.json'), 'utf8'));
const EX = { 'daily-life-17': example('daily-life-17'), 'daily-life-21': example('daily-life-21') };
// The page under test, with the two example lessons published.
async function withExamples(browser) {
  const page = await open(browser);
  await page.route('**/content/index.json*', async route => {
    const r = await route.fetch(), index = await r.json(), have = index.lessons['daily-life'];
    for (const n of [17, 21]) if (!have.includes(n)) have.push(n);
    have.sort((a, b) => a - b);
    await route.fulfill({ response: r, json: index });
  });
  for (const id of Object.keys(EX)) await page.route(`**/content/lessons/${id}.json*`, route => route.fulfill({ json: EX[id] }));
  return page;
}
const SKEY = 'ye-sample-daily-life';
// Changes the sample learner kept on this device: fn(profile, today, addDays) runs in the page.
const change = (page, fn) => page.evaluate(([key, src]) => {
  const p = JSON.parse(localStorage.getItem(key)), L = window.YE;
  new Function('p', 'today', 'L', 'return (' + src + ')(p, today, L)')(p, window.YEApp.today(), L);   // the page's own day (the walk's, helpers.js)
  localStorage.setItem(key, JSON.stringify(p));
}, [SKEY, fn.toString()]);

module.exports = {
  k: 27,
  title: 'weeks 4 to 12: the owner\'s link to a week, due phrases in "Recuerda", "Pregúntame tú", no sound before week 5, He / She, "Escucha a alguien", coming back after a gap',
  async run(T) {
    const page = await withExamples(T.browser);
    const W4 = BASE + '/?semana=4&tema=daily-life';
    try {
      // 1. Week 4 from the owner's link: a class of week 4, with the learner's own due phrases first.
      await page.goto(W4 + '&nuevo=1'); await page.locator('#classCard').waitFor();
      let card = await page.locator('#classCard').innerText();
      has(card, 'Semana 4'); has(card, 'Tu clase 1: ¿A qué hora?'); assert.ok(!/\d+ de \d+/.test(card), 'never a total: ' + card);
      await page.locator('#classCard [data-a=start][data-v="daily-life-17"]').click();
      await page.locator('#screen').waitFor();
      if (await page.locator('#screen[data-t=hunt]').count()) await btn(page, 'Todavía no');
      await page.locator('#screen[data-t=intro]').waitFor();
      const intro17 = await clean(page, 'daily-life-17 intro');
      has(intro17, 'Empieza tu semana 4: «Números y horas».'); has(intro17, 'decir y entender números, edades, horas, días y precios');
      // a class picked up again shows the phrases "Recuerda" started with, though a recall answered moved the queue
      await btn(page, 'Empezar', true);
      await page.locator('#screen[data-t=recall]').waitFor();
      await page.locator('[data-a=reveal]').click(); await btn(page, 'Me acordé');
      await page.locator('#screen[data-t=recall]').waitFor();
      const second = await clean(page, 'the second recall');
      await page.goto(W4); await btn(page, 'Continuar mi clase');
      await page.locator('#screen[data-t=recall]').waitFor();
      assert.strictEqual(await clean(page, 'the second recall, after a reload'), second, 'the same phrase after a reload');
      const c17 = await play(page, 'daily-life-17', { g: 'he' });
      const recalls = 1 + c17.seen.filter(t => t === 'recall').length;
      assert.ok(recalls >= 2 && recalls <= 4, 'Recuerda: ' + c17.seen.join(','));
      assert.ok(!c17.seen.includes('sound'), 'pronunciation is not a goal in weeks 1 to 4: ' + c17.seen.join(','));
      assert.ok(c17.seen.includes('askBack'), '"Pregúntame tú" in a lesson: ' + c17.seen.join(','));
      has(c17.asked, 'Ahora pregúntame tú'); has(c17.asked, '¿A qué hora te levantas?'); has(c17.asked, 'At six thirty.');
      has(c17.es, 'I usually get up at');
      await toTutor(page);
      const hand = await page.locator('#handoffText').evaluate(e => e.textContent);
      has(hand, 'CLASE DE HOY: Mi día a día, semana 4 «Números y horas», clase 1: ¿A qué hora?'); has(hand, 'What time do you get up? → At six thirty.');
      has(hand, 'conversa en inglés lento'); has(hand, 'Escena: estamos en una feria');   // week 4: its stage and its scene (docs/chatgpt-class.md)
      assert.ok(hand.length <= 5900, 'the text fits the link (max_chars of content/handoff.json): ' + hand.length);
      // the day's six: what was recalled in the class counts
      const rd = await page.evaluate(k => JSON.parse(localStorage.getItem(k)).rd, SKEY);
      assert.ok(Array.isArray(rd) && rd[1] === recalls, 'the phrases that came back today are counted: ' + JSON.stringify(rd));

      // 2. Week 5: He / She about the person the learner named, a sound of the short list, and two people talking.
      await page.goto(W4); await page.locator('#classCard, #backCard').first().waitFor();
      await change(page, (p, today) => {
        for (const id of ['daily-life-18', 'repaso-u4', 'daily-life-19', 'daily-life-20', 'minuto-u4'])
          if (!p.classes.some(c => c.lesson === id)) p.classes.push({ lesson: id, date: today, t: 'x', n: 3 });
      });
      await page.goto(W4); await page.locator('#classCard').waitFor();
      card = await page.locator('#classCard').innerText();
      has(card, 'Semana 5'); has(card, 'Te cuento de alguien');
      await page.locator('#classCard [data-a=start][data-v="daily-life-21"]').click();
      let heardBefore = '';
      const c21 = await play(page, 'daily-life-21', { g: 'he', onHear: async p => {
        heardBefore = await clean(p, 'hear, before the tap');
        has(heardBefore, 'Dos personas hablan del barrio'); has(heardBefore, '¿De qué hablaron?');
        hasNot(heardBefore, 'Do you like your neighborhood?', 'the conversation is heard, not read'); hasNot(heardBefore, '¿Te gusta tu barrio?');
        assert.strictEqual(await p.locator('#screen [data-a=hearPick]').count(), 3);
        await p.locator('#screen [data-a=hearPlay]').first().click();
      } });
      has(c21.intro, 'Empieza tu semana 5: «Mi gente hace cosas».');
      assert.ok(c21.seen.includes('hear') && c21.seen.includes('sound') && c21.seen.includes('askBack'), c21.seen.join(','));
      assert.ok(/(He|She) likes /.test(c21.es) && /(He|She) doesn't like /.test(c21.es), 'He or She, from the learner\'s answer: ' + c21.es);
      hasNot(c21.es, '{he}'); has(c21.es, ' lives ');
      has(c21.hear, 'Do you like your neighborhood?'); has(c21.hear, '¿Te gusta tu barrio?'); has(c21.hear, 'De su barrio');

      // 3. Back after three weeks: a review of their own phrases first, and not a word about the days away.
      await change(page, (p, today, L) => {
        const back = d => L.addDays(d, -21);
        p.classes.forEach(c => { c.date = back(c.date); });
        Object.values(p.ph).forEach(e => { e[0] = back(e[0]); e[2] = back(e[2]); });
        p.log = []; p.rd = [];
      });
      await page.evaluate(() => localStorage.removeItem('ye-sample-lesson-daily-life'));
      await page.goto(W4); await page.locator('#backCard').waitFor();
      const home = await clean(page, 'home after a gap');
      has(home, 'Qué bueno verte de nuevo'); has(home, 'Prefiero seguir con mi clase');
      for (const w of ['días sin', 'semanas sin', 'hace tiempo', 'atrasad', 'perdiste', 'racha', 'faltaste', 'volver a empezar'])
        hasNot(home.toLowerCase(), w, 'nothing about the days away');
      await page.locator('#backCard [data-a=start]').click();
      const bk = await play(page, 'vuelta-u5', { g: 'he' });
      has(bk.intro, 'De vuelta'); has(bk.intro, 'Nada nuevo');
      assert.deepStrictEqual([bk.seen.filter(t => t === 'recall').length, bk.seen.filter(t => t === 'listen').length, bk.seen.includes('phrase'), bk.seen.includes('minute')],
        [6, 4, false, false], 'De vuelta: ' + bk.seen.join(','));
      await page.goto(W4); await page.locator('#classCard').waitFor();
      assert.strictEqual(await page.locator('#backCard').count(), 0, 'after it, the class they were at');
      has(await page.locator('#classCard').innerText(), 'Semana 5');
      await tab(page, 'avance');
      has(await clean(page, 'avance after a gap'), 'De vuelta');
      // "Prefiero seguir con mi clase" never blocks
      await change(page, (p, today, L) => { p.classes.forEach(c => { c.date = L.addDays(c.date, -30); }); p.log = []; });
      await page.goto(W4); await page.locator('#backCard').waitFor();
      await page.locator('[data-a=skipBack]').click(); await page.locator('#classCard').waitFor();
      has(await page.locator('#classCard').innerText(), 'Semana 5');

      // 4. The owner's link opens every week: the week asked for, or the first one still being written.
      for (let n = 5; n <= 12; n++) {
        await page.goto(`${BASE}/?semana=${n}&tema=cooking&nuevo=1`); await page.locator('#classCard').waitFor();
        const c = await clean(page, 'week ' + n + ' from the link');
        const m = /Semana (\d+)/.exec(c);
        assert.ok(m && +m[1] <= n && (+m[1] === n || c.includes('se está escribiendo')), 'week ' + n + ': ' + c);
      }
    } finally { await page.context().close(); }
  }
};
