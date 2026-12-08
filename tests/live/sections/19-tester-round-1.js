/* Live check, section 19 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, btn, clean, has, hasNot, more, open, play, seed, SET, tab, view } = require('../helpers');

module.exports = {
  k: 19,
  title: 'tester round 1: one h1 and focus on it, English marked, only names typed into English, class 2 is class 2, moments survive a reload, the animal on a later day',
  async run(T) {
    const { browser } = T;
    let page = T.page, r;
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
    // Every class is named by its week, as its page and its stamp name it (tester round 3, m2).
    has(intro, 'Fútbol · semana 1, clase 2'); hasNot(intro, 'Clase terminada');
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
    has(await page.locator('#reminder').innerText(), 'Recordatorio'); has(await page.locator('#guestNote').innerText(), 'solo aquí, en este teléfono');
    // another day, a learner whose dog died: no animal is suggested to her (tester round 2); under "Sobre mí" the
    // choice has neutral animals first and a way to say she has none
    await page.context().close(); page = T.page = await open(browser);
    await seed(page, { v: 2, name: 'Gladys', door: '', about: 'me gustan los perros, tuve uno que se murió', topics: ['gardening'], interests: [], set: SET, vals: {},
      classes: [{ lesson: 'gardening-1', date: '2026-11-18', values: {}, t: 'Yo y mis plantas', n: 3, solo: 1 }] });
    await more(page);
    assert.strictEqual(await page.locator('#animalCard').count(), 0, 'no animal suggested after a loss');
    await tab(page, 'yo'); await page.locator('#animalMine [data-a=animalEdit]').click();
    assert.strictEqual(await page.locator('[data-a=animalSet]').first().getAttribute('data-v'), 'fox', 'no dog or cat first after a loss');
    for (const t of ['No tengo mascota', 'Mi mascota ya no está']) has(await page.locator('#noAnimal').innerText(), t);
    // 200% text at 320 px: no screen scrolls sideways (clean() fails on any)
    await page.context().close(); page = T.page = await open(browser, { width: 320, height: 640, font: 200 });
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
  }
};
