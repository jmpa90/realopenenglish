/* Live check, section 2 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, btn, DEVICE, firstRun, has, hasNot, lived, note, pictures, snap, startClass, stored, toTutor } = require('../helpers');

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
      'Ninguna otra palabra en inglés', 'Nunca me apures', 'si me quedo en silencio, dame tiempo', 'salúdame por mi nombre y dime el plan', 'Hoy no quiero otra clase: quiero conversar contigo sin apuro', 'Yo decido cuándo terminamos',
      '«¿Seguimos un ratito más?»', 'PARA SEGUIR', 'nunca por tu cuenta',
      'De mí solo sabes lo que dice esta página', 'Escena: tú eres Sam']) has(hand, t);
    hasNot(hand, 'recuérdame en una oración', 'a first class has no class to recap');
    hasNot(hand, 'Trátame de', 'tú or usted only when she chose it (tester round 2)');
    assert.ok(hand.length <= 5900 && !/\d de \d/.test(hand), 'the text fits the link and carries no score: ' + hand.length);
    lived();
    assert.ok(!(await page.locator('.av').count()), 'no animal on the last screen of a class before anything was lived');
    await pictures(page, 'end of class 1');
    const done1 = await note(page, 'RESUMEN DE CLASE\nFrases bien: 1, 2\nFrases por repasar: 3\nNo alcanzamos: -\nComentario: Muy buen comienzo.\nFIN DEL RESUMEN', 'Estas vuelven en tu próximo repaso');
    has(done1, 'Estas ya te salen: I like Formula 1');
    lived('Audífonos');
    /* The animal's keepsake of the first talk became a special stamp (the owner, 6 Dec 2026; docs/ux-bitacora.md): the
       line that named «Audífonos» is the stamp «MI PROFE». The talk arrives as a postcard (phase 3); she pins it, and
       the stamp lands in its stamp box. The animal still has them on. */
    has(await page.locator('#handoffDone .postcard').innerText(), 'Postal de tu profe');
    await page.locator('#pin').click();
    has(await page.locator('#tutorStamp').innerText(), 'Tu primera conversación con tu profe tiene su estampilla en tu bitácora.');
    has(await page.locator('#handoffDone .pc-box .st').getAttribute('aria-label'), 'Estampilla especial, tu primera conversación con tu profe, ');
    await pictures(page, 'first class with the tutor'); await snap(page, 'keepsake-tutor');
    assert.strictEqual((await stored(page)).avatar.w.head, 'head-headphones', 'the animal puts it on');
    r = await startClass(page, 'formula1-2');
    assert.ok(r.card.includes('Tu clase 2') && r.seen.includes('recall'), r.card);
    await toTutor(page);
    const hand2 = await page.locator('#handoffText').evaluate(e => e.textContent);
    has(hand2, 'algunas quedaron para repasar'); has(hand2, 'Mi profe anotó: "Muy buen comienzo."', 'what the tutor wrote down is the thread of the next conversation'); has(hand2, 'R1. '); has(hand2, 'recuérdame en una oración algo bueno de la clase pasada');
    assert.ok(!/\d de \d/.test(hand2), 'the last class is never sent as a count');
    hasNot(await note(page, 'NOTA DE CLASE\nFrases bien: -\nFrases por repasar: -\nNo alcanzamos: 1, 2, 3\nFIN DE NOTA', 'No alcanzaron a ver las frases'), 'tiene su estampilla', 'only the first class with the tutor leaves a special stamp');
    r = await startClass(page, 'formula1-3');
    has(r.card, 'Tu clase 3');
    await toTutor(page);
    hasNot(await page.locator('#handoffText').evaluate(e => e.textContent), '0 de 0');
    // The way back (the owner, 5 Dec 2026: after the talk "everything dies there"): said on the page before leaving,
    // in the same words the tutor says at the end and as the last line after the summary; never a link.
    const way = DEVICE === 'iphone' || DEVICE === 'ipad' ? 'toca «◀ Safari», arriba a la izquierda de la pantalla'
      : DEVICE === 'pixel' ? 'toca el botón de atrás de tu teléfono' : 'vuelve a la pestaña de Ya Entendí';
    has(await page.locator('#backLine').innerText(), `Cuando terminen, vuelve aquí: ${way}. Te espera el cierre de tu clase.`);
    const hand3 = await page.locator('#handoffText').evaluate(e => e.textContent);
    has(hand3, `FIN DEL RESUMEN\nAhora vuelve a Ya Entendí para cerrar tu clase: ${way}.`); has(hand3, 'y vuelvo a Ya Entendí a cerrar mi clase');
    assert.ok(!/https?:|www\./.test(hand3), 'no link in the text: on an iPhone it would open an empty Safari');
    has(await page.locator('#handoff .steps').innerText(), `Para volver aquí: ${way}.`);
    await page.$eval('#gptOpen', el => { el.addEventListener('click', e => e.preventDefault()); el.click(); });
    await page.locator('#handoffWait').waitFor();
    // She leaves for ChatGPT and comes back: the page is shown again, and the card welcomes her from the top.
    const shown = v => page.evaluate(v => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => v === 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await shown('hidden'); await shown('visible');
    await page.locator('#handoffWait h1').getByText('¡Volviste! ¿Cómo te fue con tu profe?').waitFor();   // the screen's heading: focus starts there
    const onTop = async where => {
      const box = await page.locator('#handoffWait').boundingBox(), vh = page.viewportSize().height;
      assert.ok(box && box.y >= 0 && box.y < vh / 3 && await page.evaluate(() => window.scrollY) === 0, where + ': the welcome is on top: ' + JSON.stringify(box));
    };
    await onTop('back to the page');
    // A reload (WhatsApp's browser may do it) lands on home, where the waiting card comes first, before the greeting.
    await page.reload(); await page.locator('#handoffWait').waitFor();
    assert.ok(await page.evaluate(() => document.getElementById('view').firstElementChild.id === 'handoffWait'), 'the card is the first thing on home');
    has(await page.locator('#handoffWait').innerText(), '¡Volviste! ¿Cómo te fue con tu profe?');
    await onTop('after a reload');
    // At 375×667 with the largest letters, the welcome and the first answer are on the first screen.
    const size = page.viewportSize();
    await page.setViewportSize({ width: 375, height: 667 });
    await page.evaluate(() => { YEApp.user.set.big = 2; YEApp.render(); });
    const first = await page.locator('[data-a=twoHow]').first().boundingBox(), head = await page.locator('#handoffWait h1').boundingBox();
    assert.ok(head && first && head.y >= 0 && first.y + first.height <= 667, 'welcome and first answer on the first screen: ' + JSON.stringify([head, first]));
    await page.evaluate(() => { YEApp.user.set.big = 0; YEApp.render(); });
    await page.setViewportSize(size);
    // She opens the summary box, goes to ChatGPT to copy the summary and comes back: the box is still open.
    await page.locator('#noteBox > summary').click();
    await shown('hidden'); await shown('visible');
    assert.ok(await page.locator('#noteBox').evaluate(e => e.open), 'the box she opened to bring the summary stays open when she comes back with it');
    await page.locator('#noteBox > summary').click();
    // "¿Quieres seguir conversando?" (a real learner: the tutor closed too soon): optional, a message to paste in
    // ChatGPT that stands alone; the two taps and the summary of the longer talk work as before.
    const wait3 = await page.locator('#handoffWait').innerText();
    assert.ok(wait3.indexOf('¿Cómo te fue con tu profe?') < wait3.indexOf('¿Quieres seguir conversando? (opcional)'), 'the two taps come first');
    await page.locator('#moreBox > summary').click(); await page.locator('#gptMore').click();
    has(await page.locator('#moreBox [role=status]').innerText(), 'opia');   // «Copiado.» or, where the browser refuses, how to copy by hand
    const goOn = await page.locator('#moreText').evaluate(e => e.textContent);
    for (const t of ['Sigamos: soy Camila', 'Háblame en femenino.', '1. ', 'Toca el botón de voz y di: sigamos', '«¿Seguimos un ratito más?»', 'PARA SEGUIR', 'Otra escena: tú eres Sam',
      'nunca por tu cuenta', 'RESUMEN DE CLASE', `FIN DEL RESUMEN\nAhora vuelve a Ya Entendí para cerrar tu clase: ${way}.`]) has(goOn, t);
    assert.ok(!/\{\w+\}|https?:/.test(goOn), 'nothing left unfilled, no link');
    // The two taps, then a real ending: what she did today, what comes next, «Continuar». The talk arrives as a postcard
    // first, and she pins it to her page with «Guardar la postal en mi bitácora» (docs/ux-bitacora.md, phase 3).
    await page.locator('[data-a=twoHow][data-v=bien]').click();
    await page.locator('#handoffDone').waitFor();
    assert.ok(await page.evaluate(() => document.getElementById('view').firstElementChild.id === 'handoffDone'), 'the ending stays on top');
    has(await page.locator('#handoffDone .postcard').innerText(), 'Tu conversación con tu profe');
    await page.locator('#pin').click();
    const end3 = await page.locator('#doneEnd').innerText();
    has(end3, 'Hoy hiciste tu clase y además conversaste con tu profe.'); has(end3, 'Lo que sigue: tu clase 4');   // as home names it (tester army, A-13)
    assert.ok(await page.locator('#doneNext').isVisible(), '«Continuar» after the ending');
    await page.locator('#moreBox > summary').click();   // after a longer talk, the new summary comes in here
    await page.fill('#noteIn', 'Seguimos un buen rato.\n\nRESUMEN DE CLASE\nFrases bien: 1, 2, 3\nFrases por repasar: -\nNo alcanzamos: -\nComentario: Me contaste de tu piloto favorito.\nFIN DEL RESUMEN\nAhora vuelve a Ya Entendí para cerrar tu clase: ' + way + '.');
    await btn(page, 'Guardar el resumen');
    const done3 = await page.locator('#handoffDone').innerText();
    has(done3, 'Guardé el resumen de tu profe'); has(done3, 'Estas ya te salen'); has(done3, 'Tu profe anotó: «Me contaste de tu piloto favorito.»');
    const c3 = (await stored(page)).classes.find(c => c.lesson === 'formula1-3');
    assert.ok(c3.note && c3.note.ok.length === 3 && c3.self && c3.self.how === 'bien', JSON.stringify(c3));
    await page.locator('#doneNext').click();
    await page.locator('#classCard').waitFor();
    assert.ok(!(await page.locator('#doneEnd').count()), 'after «Continuar» the next class is in view, the ending said once');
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
