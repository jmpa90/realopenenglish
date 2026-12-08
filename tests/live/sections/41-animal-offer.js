/* Live check, section 41 (run by tests/live_check.js): the companion animal is offered once at the end of week 1,
   as one calm question; after "Ahora no", once more at the end of week 3; then only under "Sobre mí". */
'use strict';
const { assert, BASE, btn, clean, firstRun, has, hasNot, lived, pictures, play, snap, startClass, stored, tab, targets } = require('../helpers');

// Changes the learner kept on this phone: fn(profile, today, L) runs in the page.
const change = (page, fn) => page.evaluate(src => {
  const p = JSON.parse(localStorage.getItem('roe-guest-v1')), L = window.YE;
  new Function('p', 'today', 'L', 'return (' + src + ')(p, today, L)')(p, window.YEApp.today(), L);   // the page's own day (the walk's, helpers.js)
  localStorage.setItem('roe-guest-v1', JSON.stringify(p));
}, fn.toString());

module.exports = {
  k: 41,
  title: 'the animal: one calm question at the end of week 1, once more at the end of week 3 after "Ahora no", then never; never a dog or cat first after a pet that died',
  async run(T) {
    const page = T.page;
    await firstRun(page, { name: 'Rosa', pick: ['formula1'], g: 'Como a ella' });
    // never asked yet, and she told us her dog died
    await change(page, p => { p.avatar = null; p.about = 'Me gusta la Fórmula 1. Tuve un perro, el Toby, que se murió el año pasado.'; });
    lived();
    for (let k = 1; k <= 6; k++) {
      await startClass(page, 'formula1-' + k);
      if (k < 6) {
        assert.ok(!(await page.locator('#canimal, #animalCard').count()), 'not offered inside week 1');
        await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
        assert.ok(!(await page.locator('#animalCard, .av').count()), 'nothing about animals on home during week 1');
      }
    }
    // the end of week 1: the result first, then one calm question, with no animals on it yet
    await page.locator('#cnext').click();
    await page.locator('#canimal').waitFor();
    const ask = await clean(page, 'the animal offered at the end of week 1');
    has(ask, '¿Quieres un animal que te acompañe?'); has(ask, 'Ahora no'); has(ask, 'Es opcional');
    for (const w of ['premio', 'gana', 'desbloque', 'recompensa', 'logro']) hasNot(ask.toLowerCase(), w, 'a companion, never a prize');
    assert.strictEqual(await page.locator('#canimal .animal').count(), 0, 'one question, not nine animals at once');
    assert.strictEqual(await page.locator('#canimal button').count(), 2, 'two answers');
    await targets(page, 'the animal question'); await snap(page, 'animal-offer-week-1');
    await btn(page, 'Ver los animales');
    const first = await page.locator('#canimal [data-a=cAnimal]').first().getAttribute('data-v');
    assert.ok(!/^(cat|dog)-/.test(first), 'after a pet that died, never a dog or a cat first: ' + first);
    await clean(page, 'the animals at the end of week 1'); await pictures(page, 'the animals at the end of week 1'); await snap(page, 'animal-offer-pick');
    await btn(page, 'Ahora no');
    await page.locator('#classCard').waitFor();
    has(await page.locator('.notice').innerText(), 'está en «Sobre mí»');
    assert.deepStrictEqual((await stored(page)).avatar, { b: '', w: {}, n: 1 }, '"Ahora no" once');
    assert.ok(!(await page.locator('.av').count()), 'no animal on home');
    await tab(page, 'yo');
    has(await page.locator('#animalMine').innerText(), 'Elegir un animal', 'always there under "Sobre mí"');

    // weeks 2 and 3 pass (taken as done here); the end of week 3 asks once more
    await change(page, (p, today, L) => {
      const ids = ['formula1-7', 'formula1-8', 'formula1-9', 'formula1-10', 'formula1-11', 'formula1-12', 'daily-life-13', 'daily-life-14', 'repaso-u3', 'daily-life-15', 'daily-life-16'];
      for (const id of ids) if (!p.classes.some(c => c.lesson === id)) {
        p.classes.push({ lesson: id, date: today, t: 'x', n: 3, values: {}, solo: 1 });
        if (!L.builtOf(id) && !/-12$/.test(id)) for (const k of [1, 2, 3]) L.learn(p, L.phraseKey(id, 'p' + k), today);
      }
      p.cp[12] = { d: today, heard: 3, of: 3, recall: 3 }; p.cp['repaso-u3'] = { d: today, heard: 3, of: 3, recall: 3 };
    });
    await page.goto(BASE + '/'); await page.locator('#classCard [data-a=start][data-v="minuto-u3"]').waitFor();
    await page.locator('#classCard [data-a=start][data-v="minuto-u3"]').click();
    await play(page, 'minuto-u3');
    await page.locator('#cnext').click();
    await page.locator('#canimal').waitFor();
    has(await clean(page, 'the animal offered again at the end of week 3'), '¿Quieres un animal que te acompañe?');
    await btn(page, 'Ver los animales');
    await page.locator('#canimal [data-a=cAnimal][data-v=owl]').click();
    await page.locator('#classCard').waitFor();
    assert.deepStrictEqual((await stored(page)).avatar, { b: 'owl', w: {} });
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Búho', 'the animal chosen is in the home greeting');
    await pictures(page, 'home with the animal'); await snap(page, 'animal-home-greeting');

    // a learner who says "Ahora no" twice is not asked again
    await change(page, (p, today) => { p.avatar = { b: '', w: {} }; p.classes = p.classes.filter(c => c.lesson !== 'minuto-u3'); delete p.cp['minuto-u3']; });
    await page.goto(BASE + '/'); await page.locator('#classCard [data-a=start][data-v="minuto-u3"]').click();
    await play(page, 'minuto-u3');
    await page.locator('#cnext').click();
    await page.waitForSelector('#tutorYes, #handoff, #classCard');
    assert.ok(!(await page.locator('#canimal').count()), 'then never');
  }
};
