/* Live check, section 10 (run by tests/live_check.js). */
'use strict';
const { firstRun, has, hasNot, open, startClass } = require('../helpers');

module.exports = {
  k: 10,
  title: 'one reviewed lesson of trades, health, family and music',
  async run(T) {
    const { browser } = T;
    let page = T.page, r;
    for (const [topic, g, slots, es] of [['trades', 'Como a él', ['mecánico', 'maestro'], ''], ['health', 'Como a ella', ['TENS', 'enfermera', 'en atención primaria'], 'Soy enfermera.'],
      ['family', 'Prefiero no decir', ['tía', 'tío'], ''], ['music', 'Como a ella', [], 'De los artistas, me gusta más Luna.']]) {
      if (topic !== 'trades') { await page.context().close(); page = T.page = await open(browser); }
      await firstRun(page, { name: 'Ale', pick: [topic], g, door: 'Me defiendo' });
      r = await startClass(page, topic + '-1');
      for (const t of slots) has(r.slots, t, topic);
      if (es) has(r.es, es, topic);
      hasNot(r.slots, '(', topic + ': nothing in parentheses is said aloud');
    }
  }
};
