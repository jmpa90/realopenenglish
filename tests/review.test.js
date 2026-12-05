/* Checks js/review.js: the review of the learner's own phrases over twelve weeks (docs/course-plan.md 3.3, E2,
   E10) and the size of a twelve-week profile. Run: node tests/review.test.js */
'use strict';
const assert = require('assert');
const YE = require('../js/logic.js');
const R = require('../js/review.js');
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok ' + name); };
const D0 = '2026-12-01', day = k => YE.addDays(D0, k);
// A learner with phrases of some lessons, learned one lesson a day from D0.
function learner(lessons) {
  const u = YE.newProfile();
  u.name = 'Hernán';
  lessons.forEach((id, i) => {
    u.classes.push({ lesson: id, date: day(i), t: 'x', n: 3, values: {} });
    ['p1', 'p2', 'p3'].forEach(p => YE.learn(u, id + '.' + p, day(i)));
  });
  return u;
}

test('a hit doubles the gap and a miss returns it, as in weeks 1 to 3; the misses in a row are kept apart', () => {
  const u = learner(['soccer-1']);
  R.recall(u, 'soccer-1.p1', true, day(1));
  assert.deepStrictEqual(u.ph['soccer-1.p1'], [D0, 2, day(3), 0], 'the same four numbers as before');
  R.recall(u, 'soccer-1.p1', false, day(3));
  assert.deepStrictEqual(u.ph['soccer-1.p1'], [D0, 1, day(3), 0, 1]);
  assert.ok(!R.missedTwice(u, 'soccer-1.p1'));
  R.recall(u, 'soccer-1.p1', false, day(4));
  assert.ok(R.missedTwice(u, 'soccer-1.p1'));
  R.recall(u, 'soccer-1.p1', true, day(5));
  assert.deepStrictEqual(u.ph['soccer-1.p1'], [D0, 2, day(7), 0], 'a hit clears the misses');
  R.recall(u, 'nothing.p1', true, day(5));   // a phrase the learner does not have: nothing happens
  assert.deepStrictEqual(u.rd, [day(5), 1]);
});
test('at most six phrases come back in a day, whatever is due', () => {
  const u = learner(['soccer-1', 'soccer-2', 'soccer-3', 'family-1']);
  const today = day(30);
  assert.strictEqual(R.due(u, today, 5).length, 12, 'everything is due after a month');
  assert.strictEqual(R.budget(u, today), 6);
  assert.strictEqual(R.recuerdaKeys(u, today, 5).length, 3, 'three at the start of a class');
  assert.deepStrictEqual(R.recuerdaKeys(u, today, 5), ['soccer-1.p1', 'soccer-1.p2', 'soccer-1.p3'], 'the ones due longest ago');
  assert.deepStrictEqual(R.recuerdaKeys(u, today, 5, ['soccer-1.p1']), ['soccer-1.p2', 'soccer-1.p3', 'soccer-2.p1'], 'never one already on the list');
  for (const k of ['soccer-1.p1', 'soccer-1.p2', 'soccer-1.p3', 'soccer-2.p1']) R.recall(u, k, true, today);
  assert.strictEqual(R.budget(u, today), 2);
  assert.strictEqual(R.recuerdaKeys(u, today, 5).length, 2);
  R.recall(u, 'soccer-2.p2', true, today); R.recall(u, 'soccer-2.p3', false, today);
  assert.deepStrictEqual(R.recuerdaKeys(u, today, 5), [], 'six came back today: no more');
  assert.strictEqual(R.budget(u, day(31)), 6, 'tomorrow is a new day; nothing was added for the days away');
  assert.ok(R.recuerdaKeys(u, day(31), 5).length === 3);
});
test('a phrase known well sleeps until week 12, and one missed twice comes first', () => {
  const u = learner(['soccer-1', 'soccer-2']);
  u.ph['soccer-1.p1'] = [D0, 32, day(40), 1]; u.ph['soccer-1.p2'] = [D0, 64, day(40), 1];
  const today = day(60);
  assert.ok(R.asleep(u, 'soccer-1.p1', 8) && !R.asleep(u, 'soccer-1.p3', 8));
  assert.ok(!R.due(u, today, 8).includes('soccer-1.p1') && !R.due(u, today, 8).includes('soccer-1.p2'));
  assert.ok(R.due(u, today, 12).includes('soccer-1.p1'), 'week 12 wakes them');
  assert.ok(!R.repasoKeys(u, today, 8).slice(0, 4).includes('soccer-1.p1'), 'Tu repaso leaves them for last');
  assert.strictEqual(R.repasoKeys(u, today, 8).length, 6);
  R.recall(u, 'soccer-2.p3', false, day(58)); R.recall(u, 'soccer-2.p3', false, day(59));
  assert.strictEqual(R.due(u, today, 8)[0], 'soccer-2.p3');
  assert.deepStrictEqual(R.minutoRefs(u, 8)[0], { lesson: 'soccer-2', phrase: 'p3' }, 'Tu minuto offers it first');
  // week 12: the week's own, then the phrases that slept, oldest first
  u.classes.push({ lesson: 'soccer-49', date: day(59), t: 'x', n: 3 });
  const refs = R.minutoRefs(u, 12).map(r => r.lesson + '.' + r.phrase);
  assert.deepStrictEqual(refs.slice(0, 6), ['soccer-2.p3', 'soccer-49.p1', 'soccer-49.p2', 'soccer-49.p3', 'soccer-1.p1', 'soccer-1.p2']);
});
test('coming back after two weeks: a review of what they knew best, and nothing about the days away', () => {
  const u = learner(['soccer-1', 'soccer-2', 'soccer-3']);   // the last class on day 2
  assert.strictEqual(R.comeback(u, day(10), 4), null, 'eight days is not a gap');
  assert.deepStrictEqual(R.comeback(u, day(16), 4), { id: 'vuelta-u4', u: 4, days: 14, light: false });
  // weeks 1 to 3: a lighter one, where early dropouts are (the coordinator's decision of 5 Dec 2026)
  for (const w of [1, 2, 3]) assert.deepStrictEqual(R.comeback(u, day(16), w), { id: 'vuelta-u' + w, u: w, days: 14, light: true }, 'week ' + w);
  assert.ok(R.VUELTA_LIGHT.recall < 6 && R.VUELTA_LIGHT.listen < 4 && R.VUELTA_LIGHT.questions < 3, 'lighter than from week 4');
  assert.strictEqual(R.comeback(u, day(10), 1), null, 'eight days is not a gap in week 1 either');
  assert.strictEqual(R.comeback(u, day(16), 13), null, 'after the twelve weeks there is no week to go back to');
  assert.strictEqual(R.comeback(YE.newProfile(), day(16), 4), null, 'a new learner is not welcomed back');
  u.ph['soccer-2.p2'][1] = 16; u.ph['soccer-1.p1'][1] = 8;
  assert.deepStrictEqual(R.vueltaKeys(u).slice(0, 3), ['soccer-2.p2', 'soccer-1.p1', 'soccer-3.p1'], 'best known first, then the newest');
  // a class played again today (only the log has the day) ends it, as a new one does
  const again = JSON.parse(JSON.stringify(u));
  YE.addLog(again, day(16), 'lesson');
  assert.strictEqual(R.comeback(again, day(16), 4), null);
  YE.addLog(u, day(16), 'phrases');
  assert.ok(R.comeback(u, day(16), 4), 'the recall card alone is not a class');
  u.classes.push({ lesson: 'vuelta-u4', date: day(16), t: 'De vuelta', n: 6 });
  assert.strictEqual(R.comeback(u, day(16), 4), null);
  assert.strictEqual(R.comeback(u, day(17), 4), null);
  assert.deepStrictEqual(YE.builtOf('vuelta-u4'), { b: 'vuelta', u: 4 });
  assert.strictEqual(YE.classWhere('vuelta-u4'), 'semana 4, De vuelta');
  assert.strictEqual(YE.classWhere('repaso-u4'), 'semana 4, Tu repaso');
  // it is not a step of the week: the path goes on where it was
  assert.ok(!YE.unitSteps(4).some(s => s.id === 'vuelta-u4'));
});
test('a twelve-week profile fits, with every phrase, every class and every moment', () => {
  const u = YE.newProfile();
  Object.assign(u, { name: 'María de los Ángeles Fernández', door: 'cero', about: 'x'.repeat(400), topics: ['movies-series', 'family', 'daily-life'] });
  const long = 'W'.repeat(24);
  let d = 0;
  for (let unit = 1; unit <= 12; unit++) for (const st of YE.unitSteps(unit)) {
    const id = st.b ? st.id : (st.n % 2 ? 'movies-series-' : 'daily-life-') + st.n, c = { lesson: id, date: day(d++), t: 'T'.repeat(40), n: 5 };
    if (st.b) Object.assign(c, { refs: Array.from({ length: 12 }, (_, i) => ({ lesson: 'movies-series-' + (i + 1), phrase: 'p1' })), qs: Array.from({ length: 5 }, (_, i) => ({ lesson: 'daily-life-' + (i + 1), question: 'q1' })), ask: { lesson: 'daily-life-13', phrase: 'p3' } });
    else {
      c.values = { one: long, two: long, three: long, four: long, pron: 'she' };
      c.note = { title: 'T'.repeat(80), ok: 5, total: 5, comment: 'C'.repeat(200), raw: 'R'.repeat(600) };
      if (!YE.CHECKPOINTS[st.n]) for (let p = 1; p <= 5; p++) { const k = id + '.p' + p; YE.learn(u, k, c.date); R.recall(u, k, false, c.date); R.recall(u, k, false, c.date); u.hid.push(k); }
      (u.vals[st.n % 2 ? 'movies-series' : 'daily-life'] = u.vals[st.n % 2 ? 'movies-series' : 'daily-life'] || {})['slot' + st.n] = long;
    }
    u.classes.push(c);
  }
  for (let i = 0; i < 120; i++) YE.addLog(u, day(i), 'song', 2);
  for (const m of YE.MILESTONES) u.ms[m.id] = { d: day(80), note: 'N'.repeat(120) };
  const phrases = Object.keys(u.ph).length, classes = u.classes.length, moments = JSON.stringify(u.ms);
  assert.ok(phrases >= 250 && classes === 72, phrases + ' phrases, ' + classes + ' classes');
  assert.ok(YE.bytes(u) > 30000, 'the worst case does not fit as it is');
  R.fit(u);
  assert.ok(YE.bytes(u) <= 30000, YE.bytes(u) + ' bytes after fitting');
  assert.strictEqual(Object.keys(u.ph).length, phrases, 'no phrase is lost');
  assert.strictEqual(u.classes.length, classes, 'no class is lost');
  assert.strictEqual(JSON.stringify(u.ms), moments, 'the moments are never trimmed');
  assert.ok(u.classes.slice(-8).every(c => c.note || c.refs), 'the last classes keep their notes');
  // and what was stored reads back whole
  const back = YE.migrate(JSON.parse(JSON.stringify(u))).profile;
  assert.deepStrictEqual(back.ph, u.ph); assert.deepStrictEqual(back.rd, u.rd);
  // a usual profile is not touched
  const small = learner(['soccer-1']); const before = JSON.stringify(small);
  assert.strictEqual(JSON.stringify(R.fit(small)), before);
});
test('pronunciation by level: no sound notice before week 5', () => {
  const lesson = { sound: { id: 'final' } };
  assert.deepStrictEqual([1, 12, 16, 20, 21, 37].map(k => YE.soundShown(lesson, k)), [false, false, false, false, true, true]);
  assert.strictEqual(YE.soundShown({}, 40), false);
});
test('{he}: He or She as a subject, from the same answer as {pron}', () => {
  const lesson = { topic: 'daily-life', slots: [{ id: 'person', type: 'name' }], phrases: [{ id: 'p1', en: '{he} likes music.', es: 'Le gusta la música.', say: '{he} laiks MIU-sik' },
    { id: 'p2', en: 'Does {he} live near you?', es: '¿Vive cerca de ti?', say: 'das {he} liv nir iu' }, { id: 'p3', en: '{person} is [cansado/a].', es: '{person} es divertido/a.', say: '{person} is' }] };
  assert.ok(YE.usesPerson(lesson));
  const V = YE.valuesFor(lesson, { person: 'Rosa', 'pron:person': 'she' }, { name: 'Ana' });
  assert.deepStrictEqual([YE.fillItem(lesson.phrases[0], V, lesson).en, YE.fillItem(lesson.phrases[0], V, lesson).say], ['She likes music.', 'shi laiks MIU-sik']);
  assert.strictEqual(YE.fillItem(lesson.phrases[1], V, lesson).en, 'Does she live near you?');
  assert.strictEqual(YE.fillItem(lesson.phrases[2], V, lesson).es, 'Rosa es divertida.');
  const he = YE.valuesFor(lesson, { person: 'Mateo', 'pron:person': 'he' }, { name: 'Ana' });
  assert.strictEqual(YE.fillItem(lesson.phrases[0], he, lesson).en, 'He likes music.');
  // gender not known (a review, the hand-off, a learner from before): the person's name, never a guessed pronoun
  const none = YE.valuesFor(lesson, { person: 'Rosa' }, { name: 'Ana' });
  assert.deepStrictEqual([YE.fillItem(lesson.phrases[0], none, lesson).en, YE.fillItem(lesson.phrases[0], none, lesson).say], ['Rosa likes music.', 'Rosa laiks MIU-sik']);
  assert.strictEqual(YE.fillItem(lesson.phrases[1], none, lesson).en, 'Does Rosa live near you?');
  // the lesson as published: daily-life-21 reads He or She, never {he}
  const real = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'content', 'lessons', 'daily-life-21.json'), 'utf8'));
  const tv = {}; real.slots.forEach(s => { tv[s.id] = s.type === 'name' ? 'Mateo' : YE.optKey(s.options[0]); });
  for (const g of ['he', 'she', null]) {
    if (g) tv[YE.genderKey(real)] = g; else delete tv[YE.genderKey(real)];
    const V = YE.valuesFor(real, tv, { name: 'Ana' });
    for (const p of real.phrases) { const f = YE.fillItem(p, V, real); assert.ok(!/\{[a-z]+\}/.test(f.en + f.es + f.say), g + ': ' + JSON.stringify(f)); }
    assert.ok(YE.fillItem(real.phrases[1], V, real).en.startsWith(g === 'he' ? 'He ' : g === 'she' ? 'She ' : 'Mateo '));
  }
  // the word list: "He" of a {he} lesson is shown as the learner's person is; elsewhere "he" stays a plain word
  const words = Object.assign({}, lesson, { words: [{ en: 'He', es: 'él', say: 'ji' }] });
  assert.deepStrictEqual(YE.wordsByPhrase(words, 'she').p1.map(w => w.en), ['She']);
  const plain = { phrases: [{ id: 'p1', en: 'I think he is nice.' }], words: [{ en: 'he', es: 'él', say: 'ji' }] };
  assert.deepStrictEqual(YE.wordsByPhrase(plain, 'she').p1.map(w => w.en), ['he']);
});
test('every week from 3 to 12 says what it is for and the moment it may bring', () => {
  for (let u = 3; u <= YE.LAST_UNIT; u++) {
    assert.ok(YE.UNIT_GOALS[u] && YE.UNIT_GOALS[u].length <= 90, 'week ' + u);
    assert.ok(YE.MILESTONES.some(m => m.id === YE.UNIT_MOMENTS[u]), 'week ' + u + ': ' + YE.UNIT_MOMENTS[u]);
    assert.ok(YE.UNIT_NAMES[u - 1]);
  }
});
console.log(`\n${n} tests passed`);
