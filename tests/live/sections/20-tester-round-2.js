/* Live check, section 20 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, btn, clean, firstRun, has, hasNot, more, note, open, play, stored, tab, toTutor, view } = require('../helpers');

module.exports = {
  k: 20,
  title: 'tester round 2: a dog that died is no topic, one next step on home, a name can be skipped or have several words, the tutor\'s note stays, keyboard and large text',
  async run(T) {
    const { browser } = T;
    let page = T.page, r;
    // r2b, Paola (412 px): her dog died; nothing about a pet of hers, anywhere
    await page.context().close(); page = T.page = await open(browser, { width: 412, height: 839 });
    await page.goto(BASE + '/'); await page.locator('[data-a=guest]').first().click();
    await page.fill('#obName', 'Paola'); await page.locator('#obNext').click();
    hasNot(await page.locator('#obAbout').getAttribute('placeholder'), 'perra', 'the example does not suggest a pet');
    await page.fill('#obAbout', 'Me gusta la cumbia y cocinar. Soy enfermera en Concepción. Tuve una perra que se llamaba Kira, murió el año pasado.');
    await page.locator('#obNext').click();
    let t = await clean(page, 'paola topics');
    has(t, 'Música y baile'); hasNot(t, 'Gatos y mascotas', 'a pet that died is never a topic');
    await btn(page, 'Empezar mi primera clase');
    // a band's name of several words goes on; while «Continuar» is off, one line says why
    await page.waitForSelector('#screen');
    for (let g = 0; g < 40 && !(await page.locator('#slotIn').count()); g++) {
      const k = await page.locator('#screen').getAttribute('data-t');
      if (k === 'slot') { has(await page.locator('#offWhy').innerText(), 'Para seguir, toca una respuesta.'); await page.locator('#screen [data-a=slotPick]').first().click(); await page.locator('#next').click(); }
      else if (k === 'confirm') await page.locator('#confirmYes').click();
      else if (k === 'learnerG') await page.locator('[data-a=learnerG][data-v=she]').click();
      else await page.locator('#said, #next').first().click();
    }
    has(await page.locator('#offWhy').innerText(), 'o toca «Prefiero saltar esta»');
    await page.fill('#slotIn', 'Los Ángeles Azules');
    assert.ok(!(await page.locator('#next').isDisabled()), 'a band of three words is a name');
    assert.ok(await page.locator('#offWhy').isHidden(), 'no reason shown when it can go on');
    await page.locator('#next').click();
    r = await play(page, 'music-1 as Paola', { g: 'she' });
    has(r.es, 'My favorite artist is Los Ángeles Azules.'); has(r.es, 'De los artistas, me gusta más Los Ángeles Azules.'); hasNot(r.es, 'número uno');
    await toTutor(page);
    hasNot(await page.locator('#handoffText').evaluate(e => e.textContent), 'Trátame de', 'tú or usted only when she chose it');
    await note(page, 'RESUMEN DE CLASE\nFrases bien: 1, 2\nFrases por repasar: 3\nComentario: Muy buen comienzo, Paola.\nFIN DEL RESUMEN', 'Estas vuelven en tu próximo repaso');
    // the tutor's summary is still on home after a reload
    await page.reload(); await page.locator('#classCard').waitFor();
    has(await page.locator('#handoffDone').innerText(), 'Muy buen comienzo, Paola.', 'the saved summary survives a reload');
    has(await page.locator('#handoffDone').innerText(), 'Estas ya te salen');
    await more(page);
    t = await clean(page, 'paola home, more');
    hasNot(t, 'Gatos y mascotas', 'no pet class, no "repeat with" the pets topic');
    await tab(page, 'yo');
    for (const d of ['#knownFacts', '#moreSettings']) await page.locator(d + ' summary').click();   // read all of it: they wait closed (tester round 3, m10)
    t = await clean(page, 'paola sobre mi');
    hasNot(t, 'Gatos y mascotas'); assert.strictEqual(await page.locator('[data-a=setUsted][aria-pressed=true]').count(), 0, 'no preselected tú or usted');
    await page.locator('#animalMine [data-a=animalEdit]').click();
    assert.strictEqual(await page.locator('[data-a=animalSet]').first().getAttribute('data-v'), 'fox');
    await page.locator('[data-a=animalNo][data-v=gone]').click();
    const pp = await stored(page);
    assert.deepStrictEqual([pp.lost, pp.avatar && pp.avatar.b], [1, '']);
    assert.ok(!(await page.locator('.av').count()));
    // r2a, Hernán (iPhone 13, 390×664): the footballer can be skipped; home shows one next step
    await page.context().close(); page = T.page = await open(browser, { width: 390, height: 664 });
    await firstRun(page, { name: 'Hernán', pick: ['soccer', 'family', 'driving'], g: 'Como a él', stay: true });
    for (let g = 0; g < 40 && !(await page.locator('#slotSkip').count()); g++) {
      const k = await page.locator('#screen').getAttribute('data-t');
      if (k === 'slot') { await page.locator('#screen [data-a=slotPick]').first().click(); await page.locator('#next').click(); }
      else if (k === 'learnerG') await page.locator('[data-a=learnerG][data-v=he]').click();
      else await page.locator('#said, #next').first().click();
    }
    has(await page.locator('#screen').innerText(), '¿Qué futbolista te gusta más?');
    await page.locator('#slotSkip').click();
    r = await play(page, 'soccer-1, footballer skipped', { g: 'he' });
    has(r.es, 'I like the players.'); has(r.es, 'Me gustan los futbolistas.');
    hasNot(r.es + r.talk + r.end, 'número uno'); hasNot(r.talk, 'favorite player', 'the question it answers is not asked');
    await page.locator('#cnext').click(); await page.locator('#tutorSolo').click();
    await page.locator('#classCard').waitFor();
    const home = async where => {
      const x = await page.evaluate(() => ({ primary: [...document.querySelectorAll('#view .btn-primary')].filter(b => b.offsetParent).map(b => b.innerText.trim()),
        // (the class's title is a button too, since tester round 3, M1: it starts the same class as the main button, so it
        // is not one more thing to choose between; and so is the line under the day's stamp, since round 3, p10: it says
        // the stamp's English word, as the stamp itself does, and goes nowhere)
        buttons: [...document.querySelectorAll('#view button, #view a')].filter(b => b.offsetParent && b.dataset.a !== 'titleStart' && !b.classList.contains('st-word')).length,
        more: document.querySelector('#moreBtn').getAttribute('aria-expanded') }));
      assert.deepStrictEqual([x.primary.length, x.more], [1, 'false'], where + ': one primary next step, the rest closed: ' + JSON.stringify(x));
      assert.ok(x.buttons <= 4, where + ': few things to tap: ' + x.buttons);
      return x;
    };
    // The class's number is in the card's title under «Semana 1»; the button no longer repeats a number, from the first
    // week as from week 3 (tester round 3, m2: one class had two numbers).
    assert.strictEqual((await home('day 1')).primary[0], 'Empezar mi clase');
    has(await page.locator('#classCard').innerText(), 'Tu clase 2');
    hasNot(await view(page), '¿Con qué tema la quieres hoy?', 'the topic is not asked again');
    await more(page);
    for (const id of ['#otherTopics', '#logCard', '#momentsCard']) assert.ok(await page.locator(id).count(), id + ' under «Más opciones»');
    // r2c: keyboard: Enter in the name goes on; a chip keeps the focus and says it is on; the microphone has a name
    await page.context().close(); page = T.page = await open(browser, { width: 1366, height: 768 });
    await page.addInitScript(() => { window.webkitSpeechRecognition = function () {}; });
    await page.goto(BASE + '/'); await page.locator('[data-a=guest]').first().click();
    await page.locator('#obNext').waitFor(); has(await page.locator('#offWhy').innerText(), 'escribe tu nombre');
    await page.fill('#obName', 'Ana'); await page.keyboard.press('Enter');
    await page.locator('#obAbout').waitFor();
    await btn(page, 'Prefiero elegir de una lista');
    await page.locator('[data-a=obToggle][data-v=music]').focus(); await page.keyboard.press('Enter');
    assert.deepStrictEqual(await page.evaluate(() => [document.activeElement.dataset.v, document.activeElement.getAttribute('aria-pressed')]), ['music', 'true'], 'focus stays on the chip, which says it is on');
    assert.strictEqual(await page.locator('[data-a=obDrop][data-v=music]').getAttribute('aria-label'), 'Quitar Música y baile');
    await btn(page, 'Empezar mi primera clase');
    for (let g = 0; g < 40 && !(await page.locator('#slotIn').count()); g++) {
      const k = await page.locator('#screen').getAttribute('data-t');
      if (k === 'slot') { await page.locator('#screen [data-a=slotPick]').first().click(); await page.locator('#next').click(); }
      else if (k === 'learnerG') await page.locator('[data-a=learnerG][data-v=x]').click();
      else await page.locator('#said, #next').first().click();
    }
    assert.strictEqual(await page.locator('[data-a=slotDictate]').getAttribute('aria-label'), 'Dictar con el micrófono');
    await page.fill('#slotIn', 'Gilda'); await page.locator('#slotIn').press('Enter');
    await page.waitForSelector('#screen[data-t=phrase]');
    // r2c: the legal pages and the lesson header at 320 px with 200% text
    await page.context().close(); page = T.page = await open(browser, { width: 320, height: 640, font: 200 });
    for (const lp of ['privacidad', 'terminos']) {
      await page.goto(`${BASE}/${lp}.html`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), lp + ' wraps at 320 px with 200% text');
    }
    await firstRun(page, { name: 'Ana', pick: ['cooking'], stay: true });
    assert.ok(await page.locator('.lbar').evaluate(e => e.getBoundingClientRect().width) >= 200, 'the progress bar has its own row');
    // r2d: «Mi plato favorito es la empanada», never «es las empanadas»
    r = await play(page, 'cooking-1', { prefer: ['empanadas'], g: 'she' });
    has(r.es, 'Mi plato favorito es la empanada.'); hasNot(r.es, 'es las empanadas'); hasNot(r.es, 'la receta');
  }
};
