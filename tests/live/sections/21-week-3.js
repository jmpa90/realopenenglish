/* Live check, section 21 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, clean, has, hasNot, play, tab, toTutor, view } = require('../helpers');

module.exports = {
  k: 21,
  title: 'week 3 from the owner\'s link: "Semana 3", the two strands, Tu repaso asks back, Tu minuto, a real profile untouched',
  async run(T) {
    let page = T.page;
    const W3 = BASE + '/?semana=3&tema=soccer';
    await page.goto(BASE + '/privacidad.html');   // a page that never reads the profile, so nothing rewrites it meanwhile
    await page.evaluate(() => localStorage.setItem('roe-guest-v1', '{"v":2,"name":"Real"}'));
    await page.goto(W3 + '&nuevo=1'); await page.locator('#classCard').waitFor();
    let card = await page.locator('#classCard').innerText();
    has(card, 'Semana 3'); has(card, 'Tu clase 1: ¿Y a ti te gusta?'); assert.ok(!/de 1?\d\b|\d+ de \d+/.test(card), 'a week, never a total: ' + card);
    assert.ok(!page.url().includes('nuevo'), 'a fresh start is not repeated on a reload: ' + page.url());
    const week = ['soccer-13', 'family-14', 'repaso-u3', 'soccer-15', 'family-16', 'minuto-u3'], seen = {};
    for (const id of week) {
      await page.goto(W3); await page.locator('#classCard').waitFor(); card = await clean(page, 'home before ' + id); has(card, 'Semana 3');
      await page.locator(`#classCard [data-a=start][data-v="${id}"]`).click();
      seen[id] = await play(page, id, { g: 'he' });
      if (id === 'soccer-13') {
        has(seen[id].intro, 'Empieza tu semana 3: «Conversemos de verdad».'); has(seen[id].intro, 'Fútbol · semana 3, clase 1');
        has(seen[id].es, 'And you? Do you like soccer?'); has(seen[id].es, 'Yes, I do. I love soccer.');
        await toTutor(page);
        const hand = await page.locator('#handoffText').evaluate(e => e.textContent);
        has(hand, 'CLASE DE HOY: Fútbol, semana 3, clase 1: ¿Y a ti te gusta?');
        has(hand, 'respuesta que va al lado: And you? Do you like soccer? → Yes, I do. Me too.');
        has(hand, 'conversa en inglés lento'); has(hand, 'Escena: tú eres Sam, un vecino nuevo'); hasNot(hand, 'Háblame en español.', 'from week 3 the conversation itself is in slow English');
        assert.ok(hand.length <= 5900, 'the text fits the link: ' + hand.length);
      }
    }
    has(seen['family-14'].intro, 'Familia · semana 3, clase 2'); hasNot(seen['family-14'].intro, 'Empieza tu semana', 'said once a week');
    const rv = seen['repaso-u3'];
    assert.deepStrictEqual([rv.seen.filter(t => t === 'recall').length, rv.seen.filter(t => t === 'listen').length, rv.seen.filter(t => t === 'talk').length,
      rv.seen.includes('askBack'), rv.seen.includes('minute'), rv.seen.includes('phrase')], [6, 4, 3, true, false, false], 'Tu repaso: ' + rv.seen.join(','));
    has(rv.asked, 'Ahora pregúntame tú'); has(rv.asked, 'Yes, I do.');
    const mn = seen['minuto-u3'];
    // Tu minuto for an older learner: six of the week's phrases, three from memory and three heard, two questions, all
    // six in a row (the coordinator's decision of 5 Dec 2026), one from each class of the week first
    assert.deepStrictEqual([mn.seen.filter(t => t === 'recall').length, mn.seen.filter(t => t === 'listen').length, mn.seen.filter(t => t === 'talk').length, mn.seen.includes('minute')], [3, 3, 2, true]);
    has(mn.intro, 'Unos cinco minutos.');
    const kept = JSON.parse(await page.evaluate(() => localStorage.getItem('ye-sample-soccer'))).classes.find(c => c.lesson === 'minuto-u3');
    assert.deepStrictEqual([...new Set(kept.refs.map(r => r.lesson))].sort(), ['family-14', 'family-16', 'soccer-13', 'soccer-15'], 'every class of the week: ' + JSON.stringify(kept.refs));
    assert.strictEqual(kept.refs.length, 6);
    has(mn.end, 'La próxima semana: «Números y horas».');
    await page.goto(W3); await page.locator('#classCard').waitFor();
    card = await page.locator('#classCard').innerText();
    has(card, 'Semana 4');   // the next week: being written, or its first class once its lessons are published
    assert.ok(card.includes('se está escribiendo') || card.includes('Tu clase 1'), card);
    await tab(page, 'avance');
    const av = await clean(page, 'avance');
    // «Mi bitácora» (was «Mi avance», whose path named «Semana 3: Conversemos de verdad») opens on the week's page.
    has(av, 'Semana 3'); has(av, '«Conversemos de verdad»'); has(av, 'Tu semana 3 está completa.'); has(av, 'Tu minuto de la semana 3');
    await page.locator('[data-a=tab][data-v=frases]').click();
    has(await clean(page, 'frases'), 'Semana 3');
    assert.strictEqual(await page.evaluate(() => localStorage.getItem('roe-guest-v1')), '{"v":2,"name":"Real"}', 'a real profile on the phone is untouched');
    // Without the link the page is the learner's own, as before: here, the real profile on this phone.
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    has(await view(page), 'Real'); has(await page.locator('#classCard').innerText(), 'Semana 1');
  }
};
