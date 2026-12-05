/* Live check, section 6 (run by tests/live_check.js). */
'use strict';
const { has, hasNot, seed, SET, startClass } = require('../helpers');

module.exports = {
  k: 6,
  title: 'pets-8, a man with a female cat: his feeling is his, her health is hers',
  async run(T) {
    let page = T.page, r;
    await seed(page, { v: 2, name: 'Juan', door: 'me-defiendo', topics: ['pets'], interests: [], set: SET, gates: { pets: 'yes' },
      vals: { pets: { petname: 'Luna', 'pron:petname': 'she', pet: 'a female cat' } },
      classes: [1, 2, 3, 4, 5, 6, 7].map(k => ({ lesson: 'pets-' + k, date: '2026-12-01', values: {}, t: 'x', n: 5, self: { how: 'ok' } })) });
    r = await startClass(page, 'pets-8', { prefer: ['worried', 'healthy'] });
    has(r.es, 'Estaba preocupado.'); has(r.es, 'Ella está sana.'); has(r.es, "She's healthy.");
    has(r.talk, '¿Estabas nervioso?'); hasNot(r.es + r.talk + r.slots, 'preocupada'); hasNot(r.es + r.talk, 'nerviosa');
  }
};
