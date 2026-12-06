/* Live check, section 16 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, btn, has, hasNot, open, pageChecks, play, startClass, stored, tab, view } = require('../helpers');

module.exports = {
  k: 16,
  title: 'Camila, 390×844: four screens to her first phrase, Luna read from her own words, back and reload, the spoken class, the animal after',
  async run(T) {
    const { browser } = T;
    let page = T.page, r;
    const { onSite, check } = pageChecks(() => page);
    await page.context().close(); page = T.page = await open(browser, { width: 390, height: 844 });
    await page.goto(BASE + '/');
    await page.getByRole('button', { name: 'Empezar ahora' }).first().waitFor();
    await btn(page, 'Empezar ahora');
    let screens = 1;   // 1: the name
    await page.fill('#obName', 'Camila'); await check('camila name'); await btn(page, 'Continuar');
    screens++;         // 2: what she likes
    await page.fill('#obAbout', 'me encantan los gatos, tengo una gata que se llama Luna'); await check('camila about');
    // a reload in the middle of the first run goes on where she was, with what she wrote
    await page.reload(); await page.locator('#obAbout').waitFor();
    assert.strictEqual(await page.inputValue('#obAbout'), 'me encantan los gatos, tengo una gata que se llama Luna', 'her text is kept through a reload');
    // back, first point: the first run. The screen before, her answers still there, the site still open.
    await page.goBack(); await page.locator('#obName').waitFor(); await onSite('first run');
    assert.strictEqual(await page.inputValue('#obName'), 'Camila');
    await btn(page, 'Continuar');
    assert.strictEqual(await page.inputValue('#obAbout'), 'me encantan los gatos, tengo una gata que se llama Luna');
    await btn(page, 'Continuar');
    screens++;         // 3: her topic and what the first class is
    const topics = await check('camila topics');
    has(topics, '🐱 Gatos y mascotas'); has(topics, 'Tu primera clase dura unos seis minutos'); has(topics, 'nadie te pone nota');
    await btn(page, 'Empezar mi primera clase');
    await page.locator('#screen[data-t=confirm]').waitFor();
    screens++;         // 4: what she already said, to confirm in one tap
    const conf = await check('camila confirm');
    for (const t of ['Tu gata se llama Luna, ¿cierto?', 'Me encantan los gatos.', 'Tengo una gata.', 'Mi mascota se llama Luna.']) has(conf, t);
    for (const t of ['¿Tienes mascota?', '¿Qué mascota tienes?', 'tu gato', '¿Cómo se llama']) hasNot(conf, t, 'what she said is not asked again');
    await page.locator('#confirmYes').click();
    await page.locator('#screen[data-t=phrase]').waitFor();
    assert.strictEqual(screens, 4, 'screens between the landing and the first English phrase');
    let first = await check('camila first phrase');
    for (const t of ['I love cats.', 'Me encantan los gatos.', 'Así suena:', 'La línea azul se lee como si fuera español', 'Dila en voz alta, como te salga, y toca «Ya la dije».']) has(first, t);
    assert.deepStrictEqual((await stored(page)).vals.pets, { animal: 'cats', pet: 'a female cat', petname: 'Luna' });
    // the sound is checked here, as her first phrase plays by itself (it opened from her tap on «Sí, así es»)
    await page.locator('#sndAsk').waitFor();
    has(await page.locator('#sndAsk').innerText(), '¿Se oye bien?');
    await page.locator('[data-a=sndNo]').click();
    has(await page.locator('#noSound').innerText(), 'revisa que el teléfono no esté en silencio');
    assert.strictEqual((await stored(page)).set.snd, 1, 'asked once');
    // the microphone is tried when she first chooses it; here it hears nothing, says so, and she goes on without it
    if (await page.locator('[data-a=micOn]').count()) {
      await page.locator('[data-a=micOn]').click();
      await page.getByText('no alcanzó a captar').waitFor({ timeout: 15000 });
      await page.locator('[data-a=micOff]').click();
      assert.ok(!(await page.locator('[data-a=micOn], [data-a=mic]').count()), 'the microphone is not offered again after "Seguir sin micrófono"');
    }
    await page.locator('#said').click();
    await page.getByText('I have a cat.').first().waitFor();
    has(await view(page), 'Tengo una gata.');
    // back, second point: inside the class. The phrase before.
    await page.goBack(); await page.getByText('I love cats.').first().waitFor(); await onSite('class');
    // a reload inside the first class goes on at the same phrase
    await page.reload(); await page.locator('#screen[data-t=phrase]').waitFor();
    has(await view(page), 'I love cats.');
    hasNot(await view(page), '¿Se oye bien?');
    r = await play(page, 'pets-1 as Camila');
    assert.ok(!r.seen.includes('gender') && !r.seen.includes('intro') && r.seen.filter(x => x === 'slot').length === 1, 'only the one thing she had not said is asked: ' + r.seen.join(' '));
    has(r.es, "My pet's name is Luna."); has(r.slots, '¿Cuál te describe mejor?');
    await check('camila class finished');
    // «¡Clase terminada!» became today's page with the class's stamp, struck by her (docs/ux-bitacora.md, the owner's
    // OK of 6 Dec 2026): the class ends on what she can say now, in her own voice, and all its phrases are still there.
    has(r.ritual, 'Timbrar con la fecha de hoy');
    for (const t of ['Ya puedo decir:', "My pet's name is Luna.", 'I love cats.']) has(r.end, t);
    for (const t of ['ChatGPT', 'Mañana', 'animal que te acompañe', 'YouTube']) hasNot(r.end, t, 'one thing at a time');
    // the spoken class: what it is, before any button
    await page.locator('#cnext').click();
    const ex = await check('camila tutor explained');
    for (const t of ['Es opcional', 'ChatGPT, una aplicación de otra empresa que te contesta con voz', 'Sí, muéstrame cómo', 'Hoy prefiero seguir solo aquí',
      'No es otra clase: son unos 10 minutos de conversación', 'Conversan en español sobre lo tuyo']) has(ex, t);   // what she will do and how long, said honestly
    assert.ok(!/pegar|portapapeles|prompt|\blink\b|copiar/i.test(ex), 'no technical words before she chooses');
    assert.ok(!(await page.locator('#gptOpen').count()), 'no button to another app on this screen');
    await page.locator('#tutorYes').click();
    const steps = await check('camila tutor steps');
    for (const t of ['Se abre otra ventana', 'alguien de tu casa', 'saltarte este paso', 'flecha que apunta hacia arriba, a la derecha', 'para enviar', 'redondo', '«hola profe»', '«quiero terminar»', 'son dos toques',
      'Tu clase ya está completa', 'una aplicación de otra empresa', 'está bien saltarlo', 'puede limitar el tiempo de voz', 'Hoy prefiero seguir solo aquí',
      'Unos 10 minutos, o más si quieres: tú decides cuándo terminar.', 'Si te pierdes, di: «en español»', 'Tu profe sigue mientras tú quieras']) has(steps, t);
    for (const t of ['pantallas pueden estar en inglés', 'se crea con un correo', ' ,']) hasNot(steps, t, 'no English sign-up pushed on a learner with no English (tester round 2)');
    assert.ok(!/portapapeles|prompt|\blink\b/i.test(steps));
    const hand = await page.locator('#handoffText').evaluate(e => e.textContent), href = await page.locator('#gptOpen').getAttribute('href');
    for (const t of ['Soy Camila', 'Lo que conté de mí: "me encantan los gatos, tengo una gata que se llama Luna"', '2. I have a cat. = Tengo una gata.', "3. My pet's name is Luna. = Mi mascota se llama Luna.",
      'Soy Camila y estoy aprendiendo inglés.', 'Ninguna otra palabra en inglés', 'No inventes ni supongas nada de mi vida', 'RESUMEN DE CLASE']) has(hand, t);
    for (const t of ['Chile', 'Soy mujer', 'Soy hombre']) hasNot(hand, t, 'never a fact she did not give');
    assert.ok(href.startsWith('https://chatgpt.com/?q=') && decodeURIComponent(href.split('?q=')[1]) === hand, 'the link carries the whole text');
    console.log(`    hand-off of her first class: ${hand.length} characters, link ${href.length} bytes`);
    // back, third point: the steps of the spoken class. The explanation again.
    await page.goBack(); await page.locator('#tutorExplain').waitFor(); await onSite('spoken class');
    await page.locator('#tutorYes').click();
    await page.$eval('#gptOpen', el => { el.addEventListener('click', e => e.preventDefault()); el.click(); });
    await page.locator('#handoffWait').waitFor();
    const wait = await check('camila back from the tutor');
    assert.ok(wait.indexOf('¿Cómo te fue con tu profe?') >= 0 && wait.indexOf('¿Cómo te fue con tu profe?') < wait.indexOf('resumen'), 'the two taps come first, the summary is the second way');
    has(wait, 'Puedes traerlo (opcional)'); has(wait, '¿Quieres seguir conversando? (opcional)');
    await page.locator('[data-a=twoHow][data-v=mas-o-menos]').click();
    has(await view(page), '¿Cuál frase te costó más?');
    await page.locator('[data-a=twoHard][data-v="2"]').click();
    const done = await check('camila tutor recorded');
    has(done, 'Te fue más o menos.'); has(done, 'La que más te costó: I have a cat. Vuelve en tu próximo repaso.');
    assert.ok(!/\d de \d|\.\./.test(done), done);
    // the talk arrives as a postcard, pinned to her page with one tap (docs/ux-bitacora.md, phase 3); then «Continuar»
    await page.locator('#pin').click();
    // after the spoken class, home: no animal, no starting point, no hour (tester round 1, decision 3)
    await page.locator('#cnext').click();
    await page.locator('#classCard').getByText('Lo que hago por mi mascota').waitFor();
    const home = await check('camila home');
    has(home, 'Lo que hago por mi mascota', 'the next class by its own title'); hasNot(home, 'Yo y mi tema');
    assert.strictEqual(await page.locator('.hello .av, #animalCard').count(), 0, 'no animal offered on the day of the first class');
    let p = await stored(page);
    assert.deepStrictEqual([p.avatar, p.door, p.classes[0].self, p.gates.pets], [null, '', { how: 'mas-o-menos', hard: 2 }, 'yes']);
    // another day: nothing she answered is asked again
    await page.reload(); await page.locator('#classCard').waitFor();
    r = await startClass(page, 'pets-2');
    assert.ok(!r.gate && !r.seen.includes('gender') && !r.seen.includes('confirm'), r.seen.join(' '));
    hasNot(r.slots, '¿Cómo se llama'); has(r.es, 'Luna');
    await page.goto(BASE + '/'); await tab(page, 'yo');
    for (const d of ['#knownFacts', '#moreSettings']) await page.locator(d + ' summary').click();   // they wait closed (tester round 3, m10)
    const yo = await check('camila sobre mi');
    has(yo, '¿Cómo se llama tu gata?'); hasNot(yo, 'tu gato o tu mascota');
  }
};
