/* Live check, section 18 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, btn, clean, firstRun, has, hasNot, open, play, seed, startClass, stored, tab, view } = require('../helpers');

module.exports = {
  k: 18,
  title: 'the last check: an animal that died, liking without doing, a three-phrase class says what it teaches, a phone with no voice',
  async run(T) {
    const { browser } = T;
    let page = T.page, r;
    // an animal spoken of in the past is never read back as one the learner has, and never becomes a topic (tester
    // round 2): liking those animals leads to the generic topic about them
    await page.context().close(); page = T.page = await open(browser);
    await firstRun(page, { name: 'Jorge', about: 'me gustan los gatos, mi gato se murió el año pasado', expectTopics: 'los gatos', stay: true });
    let t = await clean(page, 'jorge first class');
    for (const x of ['Tengo un gato', '¿Tienes mascota?', 'Michi', 'Gatos y mascotas']) hasNot(t, x, 'nothing says he has a cat');
    r = await play(page, 'my-interest-1');
    has(r.es, 'I like cats.'); has(r.es, 'Me gustan los gatos.');
    let p = await stored(page);
    assert.deepStrictEqual([p.topics, p.interests, p.gates], [[], ['cats'], {}]);
    for (const k of [2, 3]) { const x = await startClass(page, 'my-interest-' + k); r.es += x.es; r.talk += x.talk; r.slots += x.slots; r.intro += x.intro; }
    for (const x of ['Tengo', 'I have', 'Michi', 'conozco', 'mi gato', 'my cat', 'Veo gatos', 'feliz porque']) hasNot(r.es + r.talk + r.slots, x, 'every line is true for someone whose cat died');
    // he was never asked his starting point: three phrases, and the opening screen of class 2 promises those three
    has(r.intro, 'Hoy vas a aprender a decir en inglés:'); has(r.intro, '«No me aburro con los gatos.»'); has(r.intro, 'Al final puedes sumar dos frases más');
    hasNot(r.intro, 'dónde hablas de eso', 'the goal of the five-phrase class is not promised to a three-phrase learner');
    // when he picks the topic himself, the page says gently what it understood, and his own answer leads
    await page.context().close(); page = T.page = await open(browser);
    await firstRun(page, { name: 'Jorge', about: 'mi gato se murió el año pasado', pick: ['pets'], stay: true });
    t = await clean(page, 'jorge read');
    for (const x of ['entendí que tu animal ya no está contigo. Lo siento mucho.', '¿De qué animales quieres que hablen tus clases?', 'No es así']) has(t, x);
    for (const x of ['Tengo un gato', '¿Tienes mascota?', 'Michi']) hasNot(t, x, 'nothing says he has a cat');
    await btn(page, 'No es así');
    t = await clean(page, 'jorge gate');
    for (const x of ['¿Tienes mascota?', 'No es mío, pero hay un animal que quiero mucho', 'Tuve uno, y ya no está conmigo']) has(t, x);
    await page.locator('[data-a=gateAns][data-v=gone]').click();
    has(await clean(page, 'jorge route'), '¿De qué animales quieres que hablen tus clases?');
    await page.locator('[data-a=gateRow][data-v=cats]').click();
    r = await play(page, 'my-interest-1');
    has(r.es, 'I like cats.');
    p = await stored(page);
    assert.deepStrictEqual([p.topics, p.interests], [[], ['cats']]);
    // other past wordings go the same way (no pets topic); having one today does not
    for (const [about, sees] of [['tenía un perro', 'Elige tus temas'], ['mi gata falleció', 'Elige tus temas'], ['tenía un perro, ahora tengo una gata que se llama Luna', 'Gatos y mascotas']]) {
      await page.context().close(); page = T.page = await open(browser);
      await page.goto(BASE + '/'); await page.locator('[data-a=guest]').first().click();
      await page.fill('#obName', 'Ana'); await page.locator('#obNext').click();
      await page.fill('#obAbout', about); await page.locator('#obNext').click();
      const topics = await view(page);
      has(topics, sees, about);
      if (sees !== 'Gatos y mascotas') hasNot(topics.split('Lo que te gusta')[0], 'Gatos y mascotas', about + ': never a topic');
    }
    // an interest outside the hand-made topics: liking it is not doing it. The site's lesson generator may already
    // have published a topic for an interest (beekeeping, live since 3 Dec): that interest then opens its published
    // topic, and the generic topic is checked with the first interest that still has none (tester round 2).
    const genCat = await page.request.get(BASE + '/content/generated/catalogue.json').then(x => (x.ok() ? x.json() : { topics: [] })).catch(() => ({ topics: [] }));
    const taken = new Set((genCat.topics || []).map(t => t.row));
    const allRows = (await (await page.request.get(BASE + '/content/interests.json')).json()).rows;
    if (taken.has('beekeeping')) {
      const t = genCat.topics.find(x => x.row === 'beekeeping');
      await page.context().close(); page = T.page = await open(browser);
      await firstRun(page, { name: 'Sara', about: 'la apicultura', expectTopics: t.name_es, stay: true });
      assert.ok((await stored(page)).topics.includes(t.id), 'the published topic is hers');
    }
    const row = ['beekeeping', 'astronomy', 'chess', 'birdwatching'].map(id => allRows.find(x => x.id === id)).find(x => x && !taken.has(x.id) && /^(la|el) /.test(x.thing.es));
    assert.ok(row, 'an interest that still goes to the generic topic');
    await page.context().close(); page = T.page = await open(browser);
    await firstRun(page, { name: 'Sara', about: row.name_es, expectTopics: 'Todavía no tengo clases hechas a mano sobre ' + row.name_es });
    let bees = '';
    for (const k of [1, 2, 3]) { r = await startClass(page, 'my-interest-' + k); bees += r.es + ' | ' + r.talk + ' | ' + r.slots + ' | ' + r.intro + ' | '; }
    const cap = x => x[0].toUpperCase() + x.slice(1);
    for (const x of [cap(row.do.es), row.do.en, 'lo haces', 'hacerlo', row.do.es_inf]) hasNot(bees, x, 'nobody is made to say they ' + row.do.en);
    const th = row.thing.en;
    for (const x of [`I like ${th}.`, `Me gusta ${row.thing.es}.`, `I think about ${th} every`, `I don't get bored with ${th}.`, `I can talk about ${th}`]) has(bees, x);
    // Formula 1, three phrases: class 2 does not promise the fourth phrase
    await page.context().close(); page = T.page = await open(browser);
    await firstRun(page, { name: 'Juan', pick: ['formula1'], g: 'Como a él' });
    await startClass(page, 'formula1-1');
    r = await startClass(page, 'formula1-2');
    has(r.intro, 'Hoy vas a aprender tres frases nuevas en inglés sobre este tema.'); has(r.intro, 'Al final puedes sumar dos frases más'); hasNot(r.intro, 'dónde la ves'); hasNot(r.intro, 'Vas a poder decir');
    // a phone that cannot read aloud: the listening part of a checkpoint is read, and "Mi avance" has no count
    if (T.beforeCp) {
      await page.context().close(); page = T.page = await open(browser, { novoice: true });
      await seed(page, T.beforeCp);
      r = await startClass(page, 'daily-life-6');
      has(r.intro, 'no puede leer en voz alta'); hasNot(r.intro, 'Vas a oír');
      has(r.heard, 'Lee la frase'); has(r.heard, 'Si tu teléfono no la lee en voz alta, léela tú.'); hasNot(r.heard, 'Ver la frase escrita');
      assert.ok(/I'm|I /.test(r.heard), 'the phrase is written where it cannot be heard');
      await page.goto(BASE + '/'); await tab(page, 'avance');
      const prog = await page.locator('#progress').innerText();
      has(prog, 'Ya entiendes frases tuyas sin ver el español.');
      assert.ok(!/español: ?\d|más: ?\d|\b12\b/.test(prog), '"Mi avance" shows no count: ' + prog);
    } else console.log('   (the no-voice checkpoint needs section 9)');
  }
};
