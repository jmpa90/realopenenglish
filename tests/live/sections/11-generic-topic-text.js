/* Live check, section 11 (run by tests/live_check.js). */
'use strict';
const { firstRun, has, hasNot, open, startClass, toTutor } = require('../helpers');

module.exports = {
  k: 11,
  title: 'the generic topic from the text, and a text that matches nothing',
  async run(T) {
    const { browser } = T;
    let page = T.page, r;
    await firstRun(page, { name: 'Pedro', about: 'Me gusta la pesca', g: 'Como a él', expectTopics: '«Pesca» → lo vemos en ⭐ la pesca, con tres clases generales' });
    r = await startClass(page, 'my-interest-1');
    has(r.es, 'I like fishing.'); has(r.es, 'I love fishing very much.'); has(r.es, 'I watch videos about fishing.'); has(r.es, 'Veo videos sobre la pesca.');
    for (const t of ['I go fishing', 'Voy de pesca']) hasNot(r.es + r.talk, t, 'liking fishing is not going fishing');
    await toTutor(page);
    const fish = await page.locator('#handoffText').evaluate(e => e.textContent);
    has(fish, '1. I like fishing. = '); has(fish, 'Lo que conté de mí: "Me gusta la pesca"');
    await page.context().close(); page = T.page = await open(browser);
    await firstRun(page, { name: 'Rosa', about: 'xyzzy qwerty plugh', pick: ['cooking'], expectTopics: 'Todavía no tengo clases sobre «Xyzzy qwerty plugh»' });
  }
};
