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
  // None asked yet: «Recuerda» takes the newest class first, its last phrases first (its first three come back in Tu
  // minuto too); Tu repaso takes the ones that waited longest (tester A-5).
  assert.deepStrictEqual(R.recuerdaKeys(u, today, 5), ['family-1.p3', 'family-1.p2', 'family-1.p1'], 'the newest not asked yet');
  assert.deepStrictEqual(R.recuerdaKeys(u, today, 5, ['family-1.p3']), ['family-1.p2', 'family-1.p1', 'soccer-3.p3'], 'never one already on the list');
  assert.deepStrictEqual(R.repasoKeys(u, today, 5).slice(0, 3), ['soccer-1.p1', 'soccer-1.p2', 'soccer-1.p3'], 'Tu repaso: the ones that waited longest');
  for (const k of ['soccer-1.p1', 'soccer-1.p2', 'soccer-1.p3', 'soccer-2.p1']) R.recall(u, k, true, today);
  assert.strictEqual(R.budget(u, today), 2);
  assert.strictEqual(R.recuerdaKeys(u, today, 5).length, 2);
  R.recall(u, 'soccer-2.p2', true, today); R.recall(u, 'soccer-2.p3', false, today);
  assert.strictEqual(R.budget(u, today), 0, 'six came back today');
  // Six came back today: no new one. The one just answered «todavía no» may come back in the next class (it is one of
  // the six; the coordinator's decision of 5 Dec 2026: a missed phrase returns in the next class, even the same day).
  assert.deepStrictEqual(R.recuerdaKeys(u, today, 5), ['soccer-2.p3'], 'six came back today: no more, only the one missed');
  R.recall(u, 'soccer-2.p3', true, today);
  assert.deepStrictEqual(u.rd, [today, 6], 'asked twice, it counts once');
  assert.deepStrictEqual(R.recuerdaKeys(u, today, 5), [], 'and then nothing more today');
  assert.strictEqual(R.budget(u, day(31)), 6, 'tomorrow is a new day; nothing was added for the days away');
  assert.ok(R.recuerdaKeys(u, day(31), 5).length === 3);
});
/* «Recuerda» from week 1 (the owner's feedback of 5 Dec 2026: "we're at class 6 and it keeps reviewing things from
   class one"). Learner A's week 1 in her topic, five phrases a class, as the page plays it: what is due, then the
   lesson's own list (content/lessons) only to fill in. Six classes over six days, over three days and in one day,
   «Me acordé» but for a couple of «Todavía no». Class 6 is «Repaso», a review by design: it is not simulated. */
const listedOf = (topic, k) => (JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'content', 'lessons', topic + '-' + k + '.json'), 'utf8')).review || [])
  .map(r => r.lesson + '.' + r.phrase);
function weekOne(topic, dayOfClass, misses) {
  const u = YE.newProfile(), shown = [], seen = {};
  for (let k = 1; k <= 5; k++) {
    const d = dayOfClass(k), keys = R.recuerda(u, d, 1, [], listedOf(topic, k));
    const row = keys.map((key, i) => {
      const e = u.ph[key], fresh = e[0] === d && !R.answeredOn(u, key);
      (seen[key] = seen[key] || []).push({ d, due: e[2] <= d, fresh, gap: e[1] });
      const hit = !misses.includes(k + ':' + i);
      R.recall(u, key, hit, d);
      return { key, hit };
    });
    shown.push({ k, d, row, due: keys.filter(x => u.ph[x] && !R.answeredOn(u, x)).length });
    u.classes.push({ lesson: topic + '-' + k, date: d, t: 'x', n: 5, values: {} });
    for (let p = 1; p <= 5; p++) YE.learn(u, topic + '-' + k + '.p' + p, d);
  }
  return { u, shown, seen };
}
test('«Recuerda» from week 1: what is due, the latest classes first; class 1 does not come back in every class', () => {
  const of = key => YE.lessonParts(key.slice(0, key.lastIndexOf('.'))).n;
  const schedules = { 'six days': k => day(k - 1), 'three days, two a day': k => day(Math.floor((k - 1) / 2)), 'one day': () => day(0) };
  for (const topic of ['pets', 'soccer', 'cooking']) for (const [when, dayOfClass] of Object.entries(schedules)) {
    const { shown, seen } = weekOne(topic, dayOfClass, ['3:0', '4:1']), at = `${topic}, ${when}: `;
    const list = c => shown[c - 1].row;
    assert.ok(shown.slice(1).some(c => c.row.length), at + 'something comes back');
    for (let c = 1; c < 5; c++) for (const x of list(c)) {
      const back = list(c + 1).some(y => y.key === x.key);
      // (a) a phrase answered «Me acordé» never returns in the next class; (c) one answered «Todavía no» does
      if (x.hit) assert.ok(!back, `${at}${x.key}, «Me acordé» in class ${c}, back in class ${c + 1}`);
      else assert.ok(back, `${at}${x.key}, «Todavía no» in class ${c}, not back in class ${c + 1}`);
    }
    for (const [key, s] of Object.entries(seen)) {
      // (b) never before its gap: due, or learned that day and not asked yet (once); for a class-1 phrase the days
      // between its returns grow after each «Me acordé»
      s.forEach((x, i) => assert.ok(x.due || (x.fresh && !s.slice(0, i).some(y => y.d === x.d)), `${at}${key} came back before its gap: ${JSON.stringify(s)}`));
      if (of(key) === 1) for (let i = 2; i < s.length; i++) assert.ok(YE.daysBetween(s[i - 1].d, s[i].d) >= YE.daysBetween(s[i - 2].d, s[i - 1].d), `${at}${key}: ${s.map(x => x.d).join(' ')}`);
    }
    // (d) at least as many from the latest class or two as from class 1, not counting a phrase missed in the class
    // before (it comes back whatever its class: (c))
    for (let c = 3; c <= 5; c++) {
      const missed = new Set(list(c - 1).filter(x => !x.hit).map(x => x.key));
      const one = list(c).filter(x => of(x.key) === 1 && !missed.has(x.key)).length, latest = list(c).filter(x => of(x.key) >= Math.max(2, c - 2) && of(x.key) < c).length;
      assert.ok(latest >= one, `${at}class ${c}: ${one} from class 1, ${latest} from the latest classes`);
    }
    // the day's six and three due a class hold from week 1
    const perDay = {};
    for (const c of shown) { for (const x of c.row) (perDay[c.d] = perDay[c.d] || new Set()).add(x.key); assert.ok(c.row.length <= R.RECUERDA, at + 'class ' + c.k); }
    for (const [d, keys] of Object.entries(perDay)) assert.ok(keys.size <= R.DAY_CAP, `${at}${keys.size} phrases on ${d}`);
  }
  // before 5 Dec: class 1's phrases came back in classes 2, 3, 4 and 5 of pets; then one of them a class at most, after
  // its gap ([4, 1, 4] in class 5); since tester A-5 the older half takes the newest not asked yet, class 2's last one
  const { shown } = weekOne('pets', k => day(k - 1), []);
  assert.deepStrictEqual(shown.map(c => c.row.map(x => of(x.key))), [[], [1, 1, 1], [2, 2, 2], [3, 1, 3], [4, 2, 4]]);
});
test('«Recuerda» fills in from the lesson\'s list: only what is due or new today, the newest first, never twice a day', () => {
  const u = learner(['pets-1']), d1 = day(0);
  // the day of class 1, a second class: its phrases were learned today, so they may come back, once
  const listed = ['pets-1.p1', 'pets-1.p2', 'pets-1.p3'];
  assert.deepStrictEqual(R.recuerda(u, d1, 1, [], listed), ['pets-1.p1', 'pets-1.p2'], 'two at most when nothing is due');
  R.recall(u, 'pets-1.p1', true, d1); R.recall(u, 'pets-1.p2', true, d1);
  assert.deepStrictEqual(R.recuerda(u, d1, 1, [], listed), ['pets-1.p3'], 'not the ones asked today');
  // the newest class first, a phrase that sleeps never, nor one the learner does not have
  u.classes.push({ lesson: 'pets-2', date: d1, t: 'x', n: 3 }); ['p1', 'p2', 'p3'].forEach(p => YE.learn(u, 'pets-2.' + p, d1));
  assert.deepStrictEqual(R.recuerda(u, d1, 1, [], ['pets-1.p3', 'pets-2.p2', 'pets-9.p1']), ['pets-2.p2', 'pets-1.p3']);
  // the next day: what is due comes first and the list only fills up to two
  const d2 = day(1);
  assert.deepStrictEqual(R.recuerda(u, d2, 1, [], ['pets-1.p1']), ['pets-2.p1', 'pets-2.p2', 'pets-2.p3'], 'three due: the list waits (pets-1.p1 was answered «Me acordé»)');
  assert.deepStrictEqual(R.recuerda(u, d2, 1, ['pets-2.p1', 'pets-2.p2'], []), ['pets-2.p3', 'pets-1.p3'], 'what was marked is not asked twice');
  assert.deepStrictEqual(R.recuerda(u, d2, 1, [], ['pets-2.p3'], true), ['pets-2.p3'], 'a class played again takes no due phrase, only its own list');
  u.ph['pets-2.p3'][1] = 32;
  assert.ok(!R.recuerda(u, d2, 1, [], ['pets-2.p3'], true).length, 'a phrase that sleeps does not fill in');
});
/* Tester A-5 (8 Dec 2026), the owner's question of 5 Dec ("class 6 and it keeps reviewing class one: is that
   right?"): the older half of «Recuerda» stayed on weeks 1 and 2 from week 3 to week 7, half the phrases of later
   weeks never came back, and Tu repaso («Repasé mis frases de la semana») held none of its week's own. */
test('«Recuerda»: the older half moves on with the weeks, and a phrase known well waits its gap (tester A-5)', () => {
  const u = YE.newProfile(), today = day(24);
  const take = (id, learned) => u.classes.push({ lesson: id, date: learned, t: 'x', n: 5 });
  const add = (id, learned, e) => { take(id, learned); for (let p = 1; p <= 5; p++) u.ph[id + '.p' + p] = (e || [learned, 1, YE.addDays(learned, 1), 0]).slice(); };
  add('soccer-1', day(0), [day(0), 16, day(30), 1]);   // week 1, back four times: its gap has not passed
  add('soccer-2', day(1), [day(1), 8, day(20), 1]);    // week 1, back three times, due four days ago: 1.5 gaps late
  add('soccer-8', day(8), [day(8), 2, day(19), 1]);    // week 2, back once, due five days ago: 3.5 gaps late
  add('soccer-13', day(18)); add('family-14', day(19)); // week 3, not asked since their classes
  add('soccer-17', day(23));                           // week 4, yesterday
  take('soccer-9', day(9)); take('soccer-10', day(10));
  u.ph['soccer-9.p1'] = [day(9), 1, day(21), 0];      // saved before misses were kept: «Todavía no» three days ago
  u.ph['soccer-10.p2'] = [day(10), 1, day(23), 0, 1]; // «Todavía no» yesterday
  u.ph['pets-30.p1'] = [day(20), 1, day(21), 0];      // a phrase whose class the learner no longer has
  const due = YE.duePhrases(u, today), at = id => due.findIndex(k => k.startsWith(id + '.'));
  assert.ok(at('pets-30') > 0 && !R.due(u, today, 4).includes('pets-30.p1'), 'a phrase the page cannot show never takes a place in «Recuerda»');
  assert.ok(at('soccer-1') < 0, 'a phrase known well waits its gap');
  assert.deepStrictEqual(due.slice(0, 3), ['soccer-17.p5', 'soccer-17.p4', 'soccer-17.p3'], 'not asked yet: the newest first, its last phrases first');
  // a phrase of a recent week before one of week 1 remembered several times; among those asked, the furthest past its gap
  assert.ok(at('family-14') < at('soccer-13') && at('soccer-13') < at('soccer-9') && at('soccer-9') < at('soccer-8') && at('soccer-8') < at('soccer-2'), due.join(' '));
  assert.deepStrictEqual(R.recuerdaKeys(u, today, 4), ['soccer-10.p2', 'soccer-17.p1', 'family-14.p5'], '«Todavía no» first, then yesterday\'s and an older one in turns');
  assert.deepStrictEqual(R.recuerdaKeys(u, today, 4, ['soccer-10.p2']), ['soccer-17.p1', 'family-14.p5', 'soccer-17.p2']);
  // one the page cannot show (its lesson not read, its words not filled) is passed over, taking nothing of the day's six
  assert.deepStrictEqual(R.recuerdaKeys(u, today, 4, [], k => k !== 'soccer-17.p1'), ['soccer-10.p2', 'family-14.p5', 'soccer-17.p2']);
  u.rd = [today, 4];
  assert.deepStrictEqual(R.recuerda(u, today, 4, [], [], false, k => !k.startsWith('soccer-17.')), ['soccer-10.p2', 'family-14.p5'], 'two left of the six, both shown');
  u.rd = [];
  // a phrase answered «Me acordé» waits its new gap; one answered «Todavía no» is back in the next class
  R.recall(u, 'family-14.p5', true, today); R.recall(u, 'soccer-17.p1', false, today);
  assert.ok(!R.recuerdaKeys(u, today, 4).includes('family-14.p5') && R.recuerdaKeys(u, today, 4)[0] === 'soccer-10.p2' && R.recuerdaKeys(u, today, 4).includes('soccer-17.p1'));
});
test('Tu repaso: four of the week\'s own phrases, its classes in turns, and two older ones that waited longest (tester A-5)', () => {
  const u = YE.newProfile(), today = day(30), B = require('../js/bitacora.js');
  const take = (id, d) => { u.classes.push({ lesson: id, date: d, t: 'x', n: 5 }); for (let p = 1; p <= 5; p++) YE.learn(u, id + '.p' + p, d); };
  take('soccer-1', day(0)); take('soccer-19', day(25)); take('soccer-21', day(28)); take('daily-life-22', day(29));
  ['p1', 'p2', 'p3'].forEach(p => { R.recall(u, 'soccer-1.' + p, true, day(1)); R.recall(u, 'soccer-1.' + p, true, day(4)); R.recall(u, 'soccer-1.' + p, true, day(12)); });
  ['p1', 'p2'].forEach(p => R.recall(u, 'soccer-21.' + p, true, day(29)));   // class 1's first two came back in class 2
  const six = R.repasoKeys(u, today, 5).slice(0, 6), week5 = k => /-2[12]\./.test(k);
  assert.deepStrictEqual(six.map(week5), [true, true, false, true, true, false], six.join(' '));
  assert.deepStrictEqual(six.filter(week5), ['soccer-21.p5', 'daily-life-22.p5', 'soccer-21.p4', 'daily-life-22.p4'], 'the week\'s, its two classes in turns');
  // the older ones: never asked since week 1 (30 days), before week 4's not asked yet (5 days) or week 1's known well
  assert.deepStrictEqual(six.filter(k => !week5(k)), ['soccer-1.p4', 'soccer-1.p5']);
  assert.strictEqual(B.lineOf('repaso-u5'), 'Repasé mis frases de la semana.', 'what its stamp says, now true');
  // class 2 and Tu repaso on one day: what was learned today and not asked yet is of the week too
  const v = JSON.parse(JSON.stringify(u));
  for (let p = 1; p <= 5; p++) v.ph['daily-life-22.p' + p] = [today, 1, YE.addDays(today, 1), 0];
  assert.deepStrictEqual(R.repasoKeys(v, today, 5).slice(0, 6).filter(week5), ['soccer-21.p5', 'daily-life-22.p5', 'soccer-21.p4', 'daily-life-22.p4']);
  // weeks 1 to 3 (L.repasoKeys, as the page calls it there): the same, the week given or not
  assert.deepStrictEqual(YE.repasoKeys(u, today, 5).slice(0, 6), six);
  assert.deepStrictEqual(YE.repasoKeys(u, today).slice(0, 6), six);
});
/* Twelve weeks of a learner who takes one class a day (Sundays off) and always says «Me acordé», as the page plays
   them: «Recuerda» in every lesson, Tu repaso (six from memory), Tu minuto and the reviews of weeks 1 and 2 (six of the
   week, three from memory). What came back, by the week it was learned in. */
function twelveWeeks(per) {
  const u = YE.newProfile(), back = {}, older = {}, repasoOwn = [], weekOf = k => YE.unitOf(YE.lessonParts(k.slice(0, k.lastIndexOf('.'))).n);
  let d = '2026-11-23';   // a Monday
  const came = (keys, w) => keys.forEach(k => (back[k] = back[k] || []).push({ w, d }));
  for (let w = 1; w <= 12; w++) for (const st of YE.unitSteps(w)) {
    if (st.b || YE.CHECKPOINTS[st.n]) {
      let keys;
      if (st.b === 'repaso') { keys = (w >= R.FROM_UNIT ? R.repasoKeys(u, d, w) : YE.repasoKeys(u, d, w)).slice(0, 6); repasoOwn.push(keys.filter(k => weekOf(k) === w).length); }
      else keys = YE.minuteSet((w >= R.FROM_UNIT ? R.minutoRefs(u, w) : YE.minutoRefs(u, w)).map(r => r.lesson + '.' + r.phrase).filter((k, i, a) => u.ph[k] && a.indexOf(k) === i).slice(0, 12).map(key => ({ key, own: false })), 6);
      (st.b === 'repaso' ? keys : keys.slice(0, Math.ceil(keys.length / 2))).forEach(k => R.recall(u, k, true, d));
      came(keys, w);
      u.classes.push({ lesson: st.id || 'soccer-' + st.n, date: d, t: 'x', n: 6 });
    } else {
      const id = (w <= 2 || YE.strandOf(st.n) === 'topic' ? 'soccer-' : 'daily-life-') + st.n, keys = R.recuerda(u, d, w, [], [], false);
      assert.ok(keys.length <= R.RECUERDA, d + ': ' + keys);
      keys.forEach(k => { R.recall(u, k, true, d); if (YE.daysBetween(u.ph[k][0], d) > R.FRESH_DAYS) (older[w] = older[w] || []).push(weekOf(k)); });
      came(keys, w);
      u.classes.push({ lesson: id, date: d, t: 'x', n: per });
      for (let p = 1; p <= per; p++) YE.learn(u, id + '.p' + p, d);
    }
    d = YE.addDays(d, YE.parseDay(d).getDay() === 6 ? 2 : 1);
  }
  return { u, back, older, repasoOwn, weekOf };
}
test('twelve weeks at three and five phrases a class: nearly all come back, each week alike, weeks 1 and 2 still and less (tester A-5)', () => {
  for (const per of [3, 5]) {
    const { u, back, older, repasoOwn, weekOf } = twelveWeeks(per), keys = Object.keys(u.ph), at = `${per} a class: `;
    // before: 16 of 138 (three a class) and 74 of 230 (five) learned before week 12 never came back
    const never = keys.filter(k => weekOf(k) < 12 && !back[k]);
    assert.ok(never.length <= (per === 3 ? 0 : 23), at + never.length + ' never came back: ' + never.slice(0, 8));
    // each week's phrases come back about as often (before: weeks 1 and 2 1.4 to 1.6 times as often as the most of
    // weeks 3 to 8, and weeks 5 to 11 0.75 a phrase at five a class)
    const rate = w => { const ks = keys.filter(k => weekOf(k) === w); return ks.reduce((s, k) => s + (back[k] || []).length, 0) / ks.length; };
    for (let w = 1; w <= 11; w++) assert.ok(rate(w) >= (per === 3 ? 1.4 : 1), `${at}week ${w}: ${rate(w)}`);
    assert.ok(Math.max(rate(1), rate(2)) <= 1.25 * Math.max(...[3, 4, 5, 6, 7, 8].map(rate)), at + 'weeks 1 and 2 do not take the place of the others');
    // weeks 1 and 2 still come back from week 5 on, but «Recuerda»'s older half is mostly the weeks just before
    const late = keys.filter(k => weekOf(k) <= 2).reduce((s, k) => s + back[k].filter(x => x.w >= 5).length, 0);
    const old = [5, 6, 7, 8, 9, 10, 11, 12].reduce((a, w) => a.concat(older[w] || []), []);
    assert.ok(late >= 8 && old.filter(w => w <= 2).length * 4 <= old.length, `${at}${late} back from week 5; «Recuerda» older: ${old}`);
    assert.ok(repasoOwn.every(n => n === 4), at + 'Tu repaso, the week\'s own of six: ' + repasoOwn);
    // at three a class, back after a few days, then a week or two, then longer (medians in days)
    if (per === 3) {
      const gaps = [0, 1, 2].map(i => keys.filter(k => back[k] && back[k].length > i).map(k => YE.daysBetween(i ? back[k][i - 1].d : u.ph[k][0], back[k][i].d)).sort((a, b) => a - b));
      const mid = gaps.map(g => g[Math.floor(g.length / 2)]);
      assert.ok(mid[0] <= 3 && mid[1] >= 4 && mid[1] <= 14 && mid[2] >= 14, 'spacing: ' + mid);
    }
  }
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
test('home invites to «Repaso de hoy» after the day\'s class or on a day without one, once a day (the owner, 8 Dec 2026)', () => {
  const u = learner(['soccer-1', 'soccer-2', 'soccer-3', 'soccer-4', 'soccer-5']), today = day(5);
  assert.ok(!R.invites(u, today, true), 'a class waits: the class comes first');
  assert.ok(R.invites(u, today, false), 'no class to take today (the next week being written)');
  // the day's class: its «Recuerda» takes three due phrases of the day's six; home asks three more, none of them
  const inClass = R.recuerdaKeys(u, today, 1);
  inClass.forEach(k => R.recall(u, k, true, today));
  u.classes.push({ lesson: 'soccer-6', date: today, t: 'x', n: 3, values: {} });
  ['p1', 'p2', 'p3'].forEach(p => YE.learn(u, 'soccer-6.' + p, today));
  assert.ok(R.invites(u, today, true), 'after the day\'s class, while the next one waits');
  const home = R.recuerdaKeys(u, today, 1).slice(0, 3);
  assert.strictEqual(home.length, 3, 'three phrases, «3 frases, 1 minuto»');
  assert.ok(home.every(k => !inClass.includes(k) && !k.startsWith('soccer-6.')), 'none the class asked, none it taught: ' + home.join(' '));
  home.forEach(k => R.recall(u, k, true, today));
  assert.deepStrictEqual([R.recalledToday(u, today), R.recuerdaKeys(u, today, 1)], [6, []], 'within the day\'s six: nothing more today');
  u.rc = today;
  assert.ok(!R.invites(u, today, true) && !R.invites(u, today, false), 'done: gone for the day');
  u.rc = ''; u.rcNo = today;
  assert.ok(!R.invites(u, today, true), '«Ahora no»: gone for the day');
  u.classes.push({ lesson: 'soccer-7', date: day(6), t: 'x', n: 3, values: {} });
  assert.ok(R.invites(u, day(6), true), 'the next day\'s class brings it back');
  assert.ok(!R.invites(null, today, false));
  // a profile saved before the invitation keeps loading, and so does the day put off
  const before = JSON.parse(JSON.stringify(u)); delete before.rcNo;
  assert.strictEqual(YE.migrate(before).profile.rcNo, '');
  assert.strictEqual(YE.migrate(JSON.parse(JSON.stringify(u))).profile.rcNo, today);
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
