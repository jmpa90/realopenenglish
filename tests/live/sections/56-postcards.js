/* Live check, section 56 (run by tests/live_check.js): the surprise postcards of a topic with no cards of its own
   (docs/ux-bitacora.md, «Sorpresas»; content/postcards.json, categories; cardsOf in js/bitacora.js). A «Lo mío» class
   about cats, a row with no cards, brings its category's (the animals'), from its row, on the animals' stamp with the
   row's name in type over the picture. A topic written for the learner (gen-*, docs/lesson-generator.md; its
   catalogue and lessons are served here by routes) brings its stamp's category's (history) on its class's stamp. Each
   class kept the postcard as 'pc', as js/player.js keeps it, so the card is the category's first. */
'use strict';
const fs = require('fs');
const path = require('path');
const { assert, clean, has, seed, SET, targets } = require('../helpers');
const L = require('../../../js/logic.js');
const CARDS = require('../../../content/postcards.json');

const LESSONS = path.join(__dirname, '..', '..', '..', 'content', 'lessons');
const title = id => JSON.parse(fs.readFileSync(path.join(LESSONS, id + '.json'), 'utf8')).title_es;
/* A (docs/ux-two-learners.md, a neutral persona): her first class yesterday, and today's, which kept a postcard. */
function profile(t0, topics, interests, today) {
  return { v: 2, name: 'Ana', door: 'otra-vez', about: 'tengo una gata que se llama Mishi', topics, interests, own: [{ t: 'pets', w: 'gatos' }], ownV: 1,
    set: Object.assign({}, SET, { g: 'she', pace: 3, snd: 1 }), gates: { pets: 'yes' }, avatar: { b: '', w: {} },
    vals: { pets: { animal: 'cats', pet: 'a female cat', petname: 'Mishi', 'pron:petname': 'she', dont: 'buy', life: 'fun' } },
    classes: [{ lesson: 'pets-1', date: L.addDays(t0, -1), t: title('pets-1'), n: 3, values: {}, solo: 1 },
      Object.assign({ date: t0, n: 3, values: {}, solo: 1, ed: 'pc' }, today)], ph: {}, ms: {}, log: [] };
}
// Today's class at its ritual, struck: the postcard it kept comes in.
async function struck(page) {
  await page.evaluate(() => YEApp.go('class', { ci: YEApp.user.classes.length - 1, fresh: true, csteps: ['done'], cs: 0, tstep: '', ritual: 'new', struckAt: 0 }));
  await page.locator('#strike').click();
  const pc = page.locator('#cdone .postcard.surprise');
  await pc.waitFor();
  return pc;
}
// The postcard's stamp: one picture, and the name in type laid over it (not under it).
async function typedStamp(pc, where) {
  assert.strictEqual(await pc.locator('.pc-plain img').count(), 1, where + ': one picture');
  const box = await pc.locator('.pc-plain').evaluate(e => { const r = x => x.getBoundingClientRect(), i = r(e.querySelector('img')), t = r(e.querySelector('svg.type'));
    return { inside: t.top >= i.top - 1 && t.bottom <= i.bottom + 1 && t.left >= i.left - 1 && t.right <= i.right + 1 }; });
  assert.ok(box.inside, where + ': the name in type lies over the picture');
}
// A topic written for war history (the generator's catalogue entry) and its lessons, served as the site would.
const GEN = { id: 'gen-war-history', name_es: 'Historia de la guerra', name_en: 'War history', emoji: '📜', kind: 'hobby', keywords: ['guerra', 'segunda guerra mundial'],
  path: 'content/generated/gen-war-history/', lessons: [1, 2, 3] };
async function serveGenerated(page) {
  await page.context().route('**/content/generated/catalogue.json', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ format: 2, topics: [GEN] }) }));
  // Its lessons: a written lesson of the same session under its id (what the class plays does not matter here).
  await page.context().route('**/content/generated/gen-war-history/*.json', r => {
    const n = /gen-war-history-(\d+)\.json/.exec(r.request().url())[1];
    const l = JSON.parse(fs.readFileSync(path.join(LESSONS, `gardening-${n}.json`), 'utf8'));
    r.fulfill({ contentType: 'application/json', body: JSON.stringify(Object.assign(l, { id: GEN.id + '-' + n, topic: GEN.id })) });
  });
}

module.exports = {
  k: 56,
  title: 'surprise postcards of a topic with no cards of its own: a «Lo mío» row\'s and a generated topic\'s come from their category, on their own stamp',
  async run(T) {
    const { page } = T;
    const t0 = L.dayStr(new Date());
    // 1. «Lo mío» about cats: the row has no cards of its own, so the animals' first card, «De: Gatos».
    await seed(page, profile(t0, ['pets', 'my-interest'], ['cats'], { lesson: 'my-interest-2', t: title('my-interest-2') }));
    let pc = await struck(page), text = await pc.innerText();
    for (const x of CARDS.categories.animals[0].l.flat()) has(text, x);
    has(text, 'De: Gatos'); has(text, 'Para: Ana');
    assert.strictEqual(await pc.locator('[data-a=play]').count(), 2, 'each line with its sound');
    await typedStamp(pc, 'a «Lo mío» postcard');
    await page.waitForFunction(() => /Te llegó una postal\./.test((document.getElementById('bitaLive') || {}).textContent || ''));
    await clean(page, 'a «Lo mío» postcard from its category'); await targets(page, 'a «Lo mío» postcard from its category');
    // it stays on today's page, the same card
    await page.locator('#cnext').click();
    await page.locator('#todayPage .postcard.surprise').waitFor();
    has(await page.locator('#todayPage .postcard.surprise').innerText(), CARDS.categories.animals[0].l[0][0]);
    // 2. A topic written for the learner, war history: the history cards, on its class's stamp with its name in type.
    await serveGenerated(page);
    await seed(page, profile(t0, ['pets', GEN.id], [], { lesson: GEN.id + '-2', t: 'Mi historia favorita' }));
    pc = await struck(page); text = await pc.innerText();
    for (const x of CARDS.categories.history[0].l.flat()) has(text, x);
    has(text, 'De: Historia de la guerra');
    await typedStamp(pc, 'a generated topic\'s postcard');
    await clean(page, 'a generated topic\'s postcard from its category'); await targets(page, 'a generated topic\'s postcard from its category');
  }
};
