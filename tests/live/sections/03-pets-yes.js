/* Live check, section 3 (run by tests/live_check.js). */
'use strict';
const { firstRun, has, hasNot, startClass, tab, view } = require('../helpers');

module.exports = {
  k: 3,
  title: 'pets, "Sí": the topic as it is, sessions 1 to 3, with a female cat and no forced adoption',
  async run(T) {
    let page = T.page, r;
    await firstRun(page, { name: 'Ale', pick: ['pets'], g: 'Como a él', door: 'Me defiendo' });
    r = await startClass(page, 'pets-1', { gate: { id: 'yes' }, prefer: ['a female cat'] });
    for (const t of ['¿Tienes mascota?', 'Sí', 'No es mío, pero hay un animal que quiero mucho', 'Tuve uno, y ya no está conmigo']) has(r.gate, t, 'the gate shows');
    has(r.slots, 'una gata'); has(r.es, 'Tengo una gata.'); has(r.es, 'I have a cat.');
    r = await startClass(page, 'pets-2');
    hasNot(r.gate + r.slots, '¿Tienes mascota?', 'the question is asked once');
    r = await startClass(page, 'pets-3', { prefer: ["don't want"] });
    has(r.es, 'No quiero adoptar otra mascota.'); has(r.es, "I don't want to adopt another pet.");
    await tab(page, 'yo');
    await page.locator('#knownFacts summary').click();   // «Lo que sé de ti» waits closed (tester round 3, m10)
    has(await view(page), '¿Tienes mascota?', '"Sobre mí" shows the answer');
  }
};
