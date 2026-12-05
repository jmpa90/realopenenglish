/* Live check, section 2 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, btn, firstRun, has, hasNot, lived, note, pictures, snap, startClass, stored, toTutor } = require('../helpers');

module.exports = {
  k: 2,
  title: 'a first run, Fórmula 1 sessions 1 to 3 with the hand-off and notes',
  async run(T) {
    let page = T.page, r;
    await firstRun(page, { name: 'Camila', pick: ['formula1'], g: 'Como a ella', animal: 'cat-orange' });
    assert.ok(!(await page.locator('.intro-slot, .yei').count()), 'no animation above the lessons');
    r = await startClass(page, 'formula1-1');
    has(r.card, 'Tu primera clase'); has(r.card, 'La Fórmula 1 y yo', 'the card carries the class\'s own title');
    await toTutor(page);
    const hand = await page.locator('#handoffText').evaluate(e => e.textContent);
    for (const t of ['Camila', '1. I like Formula 1. = Me gusta la Fórmula 1.', 'RESUMEN DE CLASE', 'ninguna, es mi primera clase', 'Háblame en femenino.',
      'Ninguna otra palabra en inglés', 'Nunca me apures', 'si me quedo en silencio, dame tiempo', 'salúdame por mi nombre y dime el plan', 'Hoy no quiero otra clase: quiero conversar contigo unos 10 minutos',
      'De mí solo sabes lo que dice esta página', 'Escena: tú eres Sam']) has(hand, t);
    hasNot(hand, 'recuérdame en una oración la clase pasada', 'a first class has no class to recap');
    hasNot(hand, 'Trátame de', 'tú or usted only when she chose it (tester round 2)');
    assert.ok(hand.length <= 4600 && !/\d de \d/.test(hand), 'the text fits the link and carries no score: ' + hand.length);
    lived();
    assert.ok(!(await page.locator('.av').count()), 'no animal on the last screen of a class before anything was lived');
    await pictures(page, 'end of class 1');
    const done1 = await note(page, 'RESUMEN DE CLASE\nFrases bien: 1, 2\nFrases por repasar: 3\nNo alcanzamos: -\nComentario: Muy buen comienzo.\nFIN DEL RESUMEN', 'Estas vuelven en tu próximo repaso');
    has(done1, 'Estas ya te salen: I like Formula 1');
    lived('Audífonos');
    has(done1, 'Audífonos'); has(done1, 'De tu primera clase con tu profe');
    await pictures(page, 'first class with the tutor'); await snap(page, 'keepsake-tutor');
    assert.strictEqual((await stored(page)).avatar.w.head, 'head-headphones', 'the animal puts it on');
    r = await startClass(page, 'formula1-2');
    assert.ok(r.card.includes('Tu clase 2') && r.seen.includes('recall'), r.card);
    await toTutor(page);
    const hand2 = await page.locator('#handoffText').evaluate(e => e.textContent);
    has(hand2, 'algunas quedaron para repasar'); has(hand2, 'Mi profe anotó: "Muy buen comienzo."', 'what the tutor wrote down is the thread of the next conversation'); has(hand2, 'R1. '); has(hand2, 'recuérdame en una oración la clase pasada');
    assert.ok(!/\d de \d/.test(hand2), 'the last class is never sent as a count');
    hasNot(await note(page, 'NOTA DE CLASE\nFrases bien: -\nFrases por repasar: -\nNo alcanzamos: 1, 2, 3\nFIN DE NOTA', 'No alcanzaron a ver las frases'), 'Audífonos', 'only the first class with the tutor leaves a keepsake');
    r = await startClass(page, 'formula1-3');
    has(r.card, 'Tu clase 3');
    await toTutor(page);
    hasNot(await page.locator('#handoffText').evaluate(e => e.textContent), '0 de 0');
    await page.goto(BASE + '/');
    has(await page.locator('#classCard').innerText(), 'Tu clase 4');
    // a class left half way continues at the same screen after a reload
    await page.locator('#classCard [data-a=start]').first().click();
    await page.locator('#screen').waitFor();
    if (await page.locator('#screen[data-t=hunt]').count()) await btn(page, 'Todavía no');
    await page.locator('#screen[data-t=intro]').waitFor(); await btn(page, 'Empezar', true);
    await page.locator('#screen:not([data-t=intro])').waitFor();
    const at = await page.locator('#screen').getAttribute('data-t');
    await page.goto(BASE + '/');
    await btn(page, 'Continuar mi clase');
    assert.strictEqual(await page.locator('#screen').getAttribute('data-t'), at, 'the class continues where it stopped');
  }
};
