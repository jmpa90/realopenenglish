/* Live check, section 12 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, btn, clean, firstRun, has, hasNot, lived, more, pictures, snap, stored, tab, view } = require('../helpers');

module.exports = {
  k: 12,
  title: 'the day: the two-tap log, a moment in one tap, its special stamp and its day, kept after a reload',
  async run(T) {
    let page = T.page;
    await firstRun(page, { name: 'Carmen', pick: ['cooking'], g: 'Como a ella', animal: 'cat-orange' });
    lived();
    await pictures(page, 'home, first day');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato naranja');
    await more(page);
    // the log: what, then how much
    has(await page.locator('#logCard').innerText(), '¿Tuviste inglés hoy?');
    assert.ok(!(await page.locator('#logDone').count()));
    /* The week strip of days left home (the owner, 6 Dec 2026, docs/ux-bitacora.md: it showed an empty box for a day
       without English). The English of a day is a small ink mark on today's page instead, so that is what is read. */
    assert.strictEqual(await page.locator('#todayPage .mark').count(), 0);
    await page.locator('[data-a=logWhat][data-v=song]').click();
    has(await page.locator('#logCard').innerText(), '¿Cuánto entendiste?');
    await page.locator('[data-a=logHow][data-v="1"]').click();
    has(await page.locator('#logDone').innerText(), 'una canción');
    has(await page.locator('#todayPage .marks').innerText(), 'También: una canción (entendí algo)', 'today\'s page keeps the English of the day');
    let p = await stored(page);
    assert.deepStrictEqual(p.log.map(e => [e.w, e.u]), [['song', 1]]); assert.strictEqual(p.days, 1);
    // the moments: the next two, the rest behind "Otra cosa", one tap to record
    assert.deepStrictEqual(await page.locator('#momentsCard [data-a=ms]').evaluateAll(els => els.map(e => e.dataset.v)), ['said_it', 'caught_word'], 'the next two moments');
    await btn(page, 'Ver más momentos');
    assert.strictEqual(await page.locator('#momentsCard [data-a=ms]').count(), 8);
    await page.locator('#momentsCard [data-a=ms][data-v=caught_word]').click();
    lived('Disco de vinilo');
    let card = await page.locator('#msCard').innerText();
    has(card, 'Anotado en tu bitácora'); has(card, 'Reconocí una palabra mía en una canción o un video');
    /* The animal's keepsake of a moment became the moment's special stamp (the owner, 6 Dec 2026; docs/ux-bitacora.md):
       the line «Tu animal guarda un recuerdo…» is the stamp landing on the card, and today's page keeps it. */
    const msLabel = 'Estampilla especial, reconocí una palabra mía en una canción o un video, ';
    has(await page.locator('#msCard .st.special').getAttribute('aria-label'), msLabel);
    has(await page.locator('#todayPage .also .st.special').getAttribute('aria-label'), msLabel);
    has(await page.locator('#todayPage .also').innerText(), 'También hoy, en tu bitácora:');
    await page.fill('#msWhere', 'En una canción en la radio'); await btn(page, 'Guardar', true);
    has(await page.locator('#msCard').innerText(), 'En una canción en la radio');
    await clean(page, 'home after a moment'); await pictures(page, 'home after a moment'); await snap(page, 'moment-keepsake');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato naranja con disco de vinilo', 'the animal on the home screen has it on');
    p = await stored(page);
    assert.ok(p.ms.caught_word.d && p.ms.caught_word.w === 'En una canción en la radio');
    assert.deepStrictEqual(p.avatar, { b: 'cat-orange', w: { held: 'held-vinyl' } }, 'the profile keeps the animal and what it has on, nothing else');
    /* Tap the animal: its keepsakes are the album's «Días especiales» now, each with its day and the learner's words
       on its day's page. The memories list and «Ponérselo / Quitárselo» are retired (the owner, 6 Dec 2026). */
    await page.locator('.hello [data-a=mem]').click();
    let mem = await clean(page, 'the album after a moment');
    has(mem, 'Días especiales'); has(mem, 'Reconocí una palabra mía en una canción o un video');
    for (const w of ['Ponérselo', 'Quitárselo', 'Sus recuerdos']) hasNot(mem, w, 'retired');
    await pictures(page, 'the album after a moment'); await snap(page, 'memories');
    await page.locator('.specials [data-a=bday]').first().click();
    has(await clean(page, 'the day of the moment'), '«En una canción en la radio»');
    // after a reload everything is still there: the log, the moment, the animal with its keepsake
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    has(await page.locator('#logDone').innerText(), 'una canción');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato naranja con disco de vinilo');
    assert.deepStrictEqual(await page.locator('#momentsCard [data-a=ms]').evaluateAll(els => els.map(e => e.dataset.v)), ['said_it', 'read_it'], 'a recorded moment is not offered again');
    await page.locator('.hello [data-a=mem]').click();
    has(await view(page), 'Días especiales');
    // «Mi bitácora» (was «Mi avance»): the moment with its date, its place and its special stamp; a second moment from there
    await tab(page, 'avance');
    let av = await clean(page, 'Mi avance');
    has(av, 'En una canción en la radio'); has(await page.locator('#moments .rung.got .st.special').getAttribute('aria-label'), msLabel);
    assert.strictEqual(await page.locator('#moments .rung.got').count(), 1);
    assert.strictEqual(await page.locator('.hello .av').count(), 1, 'the animal is on the moments view');
    await pictures(page, 'Mi avance');
    await page.locator('#moments [data-a=ms][data-v=by_accident]').click();
    lived('Disco de vinilo', 'Noche estrellada');
    has(await page.locator('#msCard .st.special').getAttribute('aria-label'), 'Estampilla especial, entendí algo sin querer, ');   // was the keepsake «Noche estrellada»
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Gato naranja con disco de vinilo, sobre un fondo de noche estrellada');
    await pictures(page, 'Mi avance, two moments'); await snap(page, 'avance');
    // small phone and the largest text: nothing spills, on the views with the animal
    await tab(page, 'yo');
    await page.locator('#settings [data-a=setBig][data-v="2"]').click();
    await page.setViewportSize({ width: 320, height: 640 });
    has(await page.locator('#animalMine').innerText(), 'Gato naranja');
    for (const d of ['#knownFacts', '#moreSettings']) await page.locator(d + ' summary').click();   // all of it: they wait closed (tester round 3, m10)
    await clean(page, 'Sobre mí at 320 px, largest text');
    await tab(page, 'avance'); await page.locator('[data-a=bview][data-v=album]').click();   // the album took the memories' place
    await clean(page, 'the album at 320 px, largest text'); await snap(page, 'memories-320-big');
    await tab(page, 'yo'); await page.locator('#animalMine [data-a=animalEdit]').click();
    await clean(page, 'choosing at 320 px, largest text'); await snap(page, 'animals-320-big');
    await page.locator('[data-a=animalSet][data-v=owl]').click();
    has(await page.locator('#animalMine').innerText(), 'Búho');
    await tab(page, 'hoy');
    await clean(page, 'home at 320 px, largest text');
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Búho con disco de vinilo', 'another animal keeps the same keepsakes');
    await tab(page, 'avance'); await clean(page, 'Mi avance at 320 px, largest text');
    // "Prefiero no tener animal": the animal leaves every screen, the moments stay
    await tab(page, 'yo'); await page.locator('#animalMine [data-a=animalEdit]').click();
    await btn(page, 'Prefiero no tener animal');
    assert.strictEqual(await page.locator('.av').count(), 0);
    await tab(page, 'avance');
    assert.strictEqual(await page.locator('.av, .kp').count(), 0, 'no animal, no keepsake lines');
    assert.strictEqual(await page.locator('#moments .rung.got').count(), 2);
    await tab(page, 'hoy');
    assert.ok(!(await page.locator('#animalCard').count()), 'and the question is not asked again');
  }
};
