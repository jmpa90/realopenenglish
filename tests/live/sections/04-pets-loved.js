/* Live check, section 4 (run by tests/live_check.js). */
'use strict';
const { firstRun, has, hasNot, startClass } = require('../helpers');

module.exports = {
  k: 4,
  title: 'pets, "No, pero hay un animal que quiero mucho": the same topic, nothing said about owning',
  async run(T) {
    let page = T.page, r;
    await firstRun(page, { name: 'Rosa', pick: ['pets'], g: 'Como a ella', door: 'Me defiendo' });
    let all = '';
    for (let k = 1; k <= 3; k++) {
      r = await startClass(page, 'pets-' + k, k === 1 ? { gate: { id: 'loved' }, prefer: ['a female dog', "can't"] } : { prefer: ["can't", "don't want"] });
      all += r.es + ' | ' + r.talk + ' | ' + r.slots + ' | ' + r.end + ' | ';
      if (k === 1) { has(r.intro, 'Un animal que quiero mucho'); has(r.es, 'Mi animal favorito es una perra.'); has(r.es, 'My favorite animal is a dog.'); has(r.es, 'I love Luna a lot.'); has(r.es, 'Quiero mucho a Luna.'); hasNot(r.es, 'I love a dog a lot'); }
      if (k === 2) has(r.es, 'No tengo mascota.');
      if (k === 3) { has(r.es, 'No quiero adoptar una mascota.'); has(r.es, 'No puedo tener mascotas en casa.'); }
    }
    for (const t of ['Tengo un', 'Tengo dos', 'Mi mascota se llama', 'tu mascota y tú', '¿Qué mascota tienes?', 'I have a cat', "My pet's name is"]) hasNot(all, t, 'a learner without a pet never reads');
  }
};
