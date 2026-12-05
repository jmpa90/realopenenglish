/* Live check, section 44 (run by tests/live_check.js): "De vuelta" in weeks 1 to 3, lighter than from week 4,
   for the learners who leave early; nothing about the days away, and the lessons of the week as they were. */
'use strict';
const { assert, BASE, clean, firstRun, has, hasNot, play, snap, startClass, stored } = require('../helpers');

// Moves everything the learner did back by `days` days.
const away = (page, days) => page.evaluate(n => {
  const p = JSON.parse(localStorage.getItem('roe-guest-v1')), L = window.YE, back = d => L.addDays(d, -n);
  p.classes.forEach(c => { c.date = back(c.date); });
  Object.values(p.ph).forEach(e => { e[0] = back(e[0]); e[2] = back(e[2]); });
  p.log = []; p.rd = []; p.rc = ''; p.whyAt = '';
  localStorage.setItem('roe-guest-v1', JSON.stringify(p));
}, days);

module.exports = {
  k: 44,
  title: '"De vuelta" in week 1: after two weeks away a short review of their own phrases, nothing new, no guilt, then class 3 as it was',
  async run(T) {
    const page = T.page;
    await firstRun(page, { name: 'Pía', pick: ['formula1'], g: 'Como a ella', door: 'Parto de cero' });
    await startClass(page, 'formula1-1');
    await startClass(page, 'formula1-2');
    // ten days is not a gap
    await away(page, 10);
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    assert.strictEqual(await page.locator('#backCard').count(), 0, 'ten days away: the next class, as always');
    // fifteen days away
    await away(page, 5);
    await page.goto(BASE + '/'); await page.locator('#backCard').waitFor();
    const home = await clean(page, 'home after two weeks away, week 1');
    has(home, 'Qué bueno verte de nuevo'); has(home, 'unos tres minutos, nada nuevo'); has(home, 'Prefiero seguir con mi clase');
    for (const w of ['días sin', 'semanas sin', 'hace tiempo', 'atrasad', 'perdiste', 'racha', 'faltaste', 'volver a empezar', 'abandon'])
      hasNot(home.toLowerCase(), w, 'nothing about the days away');
    assert.strictEqual(await page.locator('#view .btn-primary').count(), 1, 'one main button');
    await snap(page, 'back-week-1');
    await page.locator('#backCard [data-a=start]').click();
    const bk = await play(page, 'vuelta-u1');
    has(bk.intro, 'De vuelta'); has(bk.intro, 'Nada nuevo'); has(bk.intro, 'Unos tres minutos');
    const n = t => bk.seen.filter(x => x === t).length;
    assert.deepStrictEqual([n('recall'), n('listen'), n('talk') <= 2, n('phrase'), n('minute'), n('askBack')], [4, 3, true, 0, 0, 0], 'a light "De vuelta": ' + bk.seen.join(','));
    // then the class they were at, the same lesson as before
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    assert.strictEqual(await page.locator('#backCard').count(), 0, 'once');
    const card = await page.locator('#classCard').innerText();
    has(card, 'Tu clase 3'); has(card, 'Semana 1');
    assert.ok(await page.locator('#classCard [data-a=start][data-v="formula1-3"]').count(), 'class 3, unchanged');
    assert.ok((await stored(page)).classes.some(c => c.lesson === 'vuelta-u1'), 'kept as a class');
  }
};
