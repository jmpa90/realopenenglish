/* Live check, section 5 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, firstRun, has, hasNot, startClass, stored } = require('../helpers');

module.exports = {
  k: 5,
  title: 'pets, "No": the learner goes to the generic topic with the animals they like, sessions 1 to 3',
  async run(T) {
    let page = T.page, r;
    await firstRun(page, { name: 'Tito', pick: ['pets'], g: 'Como a él', door: 'Me defiendo' });
    r = await startClass(page, 'pets-1', { gate: { id: 'no', row: 'cats' }, plays: 'my-interest-1' });
    has(r.gate, '¿Qué animales te gustan más?'); has(r.intro, 'Entonces tus clases van a hablar de lo que te gusta: los gatos.');
    has(r.es, 'I like cats.'); has(r.es, 'Me gustan los gatos.'); has(r.es, 'Me gustan mucho los gatos.'); hasNot(r.es + r.talk, 'ver gatos');
    let cats = r.es + r.talk + r.slots;
    const p = await stored(page);
    assert.deepStrictEqual([p.topics, p.interests, p.classes.map(c => c.lesson)], [[], ['cats'], ['my-interest-1']]);
    for (const k of [2, 3]) {
      r = await startClass(page, 'my-interest-' + k);
      hasNot(r.card, 'Gatos y mascotas'); has(r.card, 'los gatos');
      cats += r.es + r.talk + r.slots;
    }
    for (const t of ['Veo gatos', 'see cats', 'lo haces', 'hacerlo']) hasNot(cats, t, 'someone who likes cats is never made to say they do something with them');
    has(cats, '¿Te gustan los gatos?');
    has(r.es, 'cats');
    await page.goto(BASE + '/');
    has(await page.locator('#classCard').innerText(), 'Mi día a día', 'after the three generic classes the path goes on');
  }
};
