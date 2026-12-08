/* Checks js/chat.js: «Arma la conversación» built from a lesson's own data (docs/ux-lesson-player.md): its questions,
   the learner's own phrases with their answers, the wrong options, the «Practica» it replaces, and that every line it
   plays is a recording the audio render makes (tools/audio/sentences.js). Run: node tests/chat.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const L = require('../js/logic.js');
const CH = require('../js/chat.js');
const audioKey = require('../js/audiokey.js');
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok ' + name); };
const lessonOf = id => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'lessons', id + '.json'), 'utf8'));
const interests = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'interests.json'), 'utf8'));

// The sentences the audio render makes, each in its voice: what a learner can hear from a file.
const run = require('child_process').execFileSync(process.execPath, [path.join(__dirname, '../tools/audio/sentences.js')], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
const rendered = new Set(JSON.parse(run.toString()).sentences.map(s => s.id));
const has = (text, voice) => rendered.has(audioKey(text, voice));

/* A lesson as a learner has it, with their answers so far (vals: the topic's), and the plan for a class whose core is
   its first three phrases (pace 3, as A and B) or all five. */
function setup(id, vals, o) {
  o = o || {};
  const raw = lessonOf(id), lesson = L.lessonFor(raw, o.g || 'he', o.variant);
  const row = raw.topic === 'my-interest' ? interests.rows.find(r => r.id === (o.row || 'history')) : null;
  const V = L.valuesFor(lesson, vals || {}, { name: o.name || 'Raúl', row });
  const taught = lesson.phrases.map(p => p.id).slice(0, o.five ? 5 : 3);
  return { lesson, V, taught, plan: CH.plan(lesson, V, { taught, has: o.has || has }) };
}

test('every question of «Conversa» is rendered in the second voice, and every phrase in the first', () => {
  let questions = 0;
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'content', 'lessons'))) {
    const raw = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'lessons', f), 'utf8'));
    if (raw.kind !== 'lesson') continue;   // a week's review lists questions of its lessons
    for (const q of raw.dialogue || []) {
      if (/\{/.test(q.en)) continue;   // a question with a slot: its options are checked with the plans below
      questions++;
      assert.ok(has(q.en, 'b'), `${raw.id} ${q.id} «${q.en}» in voice b`);
      assert.ok(has(q.en, 'a'), `${raw.id} ${q.id} «${q.en}» in voice a`);
    }
  }
  assert.ok(questions > 1500, 'the questions of every lesson: ' + questions);
});

test('B\'s class 9: three questions, three of his phrases with the answers he gives in the class, one «Practica» less', () => {
  const { lesson, V, plan } = setup('reading-9', { title: 'Fundación', kind: 'science fiction' });
  assert.ok(plan, 'a plan');
  assert.deepStrictEqual(plan.turns.map(t => [t.q, t.a]), [['q1', 'p1'], ['q2', 'p2'], ['q3', 'p3']], 'the core\'s questions, in order, each with its answer');
  // the wrong option: another question's answer, the next one first
  assert.deepStrictEqual(plan.turns.map(t => t.w), ['p2', 'p3', 'p1']);
  // it replaces the choose_phrase on p3 (a phrase that answers q3), and nothing else
  assert.deepStrictEqual(lesson.exercises[plan.ex], { type: 'choose_phrase', phrase: 'p3' });
  // the answers are asked in the class (when, where…): every option of each is a recording, so the plan holds whichever he taps
  const ls = CH.lines(plan, lesson, L.valuesFor(lesson, { lastwhen: 'last night', sat: 'in bed', bedwhen: 'early' }, { name: 'Raúl' }));
  assert.deepStrictEqual(ls.map(t => t.a.en), ['I had a little time to read last night.', 'I sat in bed.', 'I went to bed early.']);
  assert.deepStrictEqual(ls.map(t => t.q.en), ['When did you have time to read?', 'Where did you sit?', 'Did you go to bed late?']);
  assert.ok(CH.recorded(ls, has), 'every line he hears is a recording');
  assert.ok(ls.every(t => t.a.es && t.q.es && t.w.es), 'each line has its Spanish');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(plan)), plan, 'kept with the class as it is (localStorage)');
  assert.deepStrictEqual(setup('reading-9', { title: 'Fundación' }).plan, plan, 'the same plan every time');
  void V;
});

test('a name the learner types has no recording: the step is not planned, and a class with it keeps its «Practica»', () => {
  // reading-5: «I talk about books with {buddy}», a name he writes
  assert.strictEqual(setup('reading-5', {}).plan, null, 'a name still to be typed');
  assert.strictEqual(setup('reading-5', { buddy: 'Pedro', 'pron:buddy': 'he', relation: 'friend' }).plan, null, 'a name typed');
  // the learner's own name in an answer («My name is Raúl»)
  const office = setup('office-15', {});
  assert.strictEqual(office.plan, null);
});

test('a question whose answer is said in neutral words is left out, as its «Conversa» is', () => {
  // reading-1: «My favorite book is {title}» with the title skipped is «I like my books»; its question is not asked
  const three = setup('reading-1', { title: L.SKIPPED, kind: 'science fiction' });
  assert.strictEqual(three.plan, null, 'one question left in the core: no conversation');
  const five = setup('reading-1', { title: L.SKIPPED, kind: 'science fiction', when: 'at night' }, { five: true });
  assert.ok(five.plan, 'five phrases taught: two questions');
  assert.deepStrictEqual(five.plan.turns.map(t => t.q), ['q1', 'q3']);
});

test('every line must be a recording in its voice: one missing, and there is no plan', () => {
  const base = setup('reading-9', {});
  assert.ok(base.plan);
  // a question without its second-voice file
  assert.strictEqual(setup('reading-9', {}, { has: (t, v) => !(v === 'b' && t === 'Where did you sit?') && has(t, v) }).plan, null);
  // one option of an answer the class has still to ask, without its file: whichever he taps must play
  assert.strictEqual(setup('reading-9', {}, { has: (t, v) => t !== 'I sat on the couch.' && has(t, v) }).plan, null);
  // an answer written with «Otro» in the class (a word of the learner's own): the lines are not all recordings
  const ls = CH.lines(base.plan, base.lesson, L.valuesFor(base.lesson, { lastwhen: 'last night', sat: 'en mi sillón', bedwhen: 'early' }, {}));
  assert.ok(!CH.recorded(ls, has), 'the player shows the «Practica» instead');
});

test('the wrong option never answers the question too', () => {
  // «I like history» and «I like history a lot»: one inside the other, and both say yes to «Do you like history?»
  const mi = setup('my-interest-1', {});
  assert.strictEqual(mi.plan, null);
  const phrase = id => mi.lesson.phrases.find(p => p.id === id), qs = mi.lesson.dialogue.slice(0, 2);
  assert.strictEqual(CH.wrongFor(qs, 0, phrase, mi.V), null);
  // «Yes, I do. I love to read.» says yes to «Do you read everything?»
  const r13 = setup('reading-13', {}), p13 = id => r13.lesson.phrases.find(p => p.id === id);
  assert.strictEqual(CH.wrongFor(r13.lesson.dialogue.slice(0, 2), 1, p13, r13.V), null);
  assert.strictEqual(r13.plan, null);
  // «I can't read fast in English» answers «Can you read in English?» ("can't" is "can"): the next answer is taken
  const r3 = setup('reading-3', {}), p3 = id => r3.lesson.phrases.find(p => p.id === id);
  assert.strictEqual(CH.wrongFor(r3.lesson.dialogue, 1, p3, r3.V), 'p1');
  assert.deepStrictEqual(r3.plan.turns.map(t => t.w), ['p2', 'p1', 'p1']);
  // «How was the story?»: "was" is only its verb, so «My favorite part was…» may be the wrong option
  const r8 = setup('reading-8', {}), p8 = id => r8.lesson.phrases.find(p => p.id === id);
  assert.strictEqual(CH.wrongFor(r8.lesson.dialogue.filter(q => ['p1', 'p3'].includes(q.answer)), 0, p8, r8.V), 'p3');
  // and in general: across the lessons of A's and B's topics, no wrong option is the right one, inside it, or a yes/no to a yes/no question
  for (const topic of ['reading', 'daily-life', 'programming', 'data-science', 'music', 'office', 'cooking', 'travel', 'pets', 'family']) {
    for (const f of fs.readdirSync(path.join(__dirname, '..', 'content', 'lessons')).filter(x => x.startsWith(topic + '-'))) {
      const raw = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'lessons', f), 'utf8'));
      if (raw.kind !== 'lesson') continue;
      const lesson = L.lessonFor(raw, 'she'), V = L.valuesFor(lesson, {}, { name: 'Ana' });
      const p = CH.plan(lesson, V, { taught: lesson.phrases.map(x => x.id).slice(0, 3), has });
      if (!p) continue;
      for (const t of p.turns) {
        const right = CH.words(lesson.phrases.find(x => x.id === t.a).en), wrong = lesson.phrases.find(x => x.id === t.w).en, q = lesson.dialogue.find(x => x.id === t.q).en;
        assert.notStrictEqual(t.w, t.a, raw.id);
        assert.ok(!CH.inside(right, CH.words(wrong)) && !CH.inside(CH.words(wrong), right), `${raw.id}: «${wrong}» and its right answer`);
        assert.ok(!(/^(do|does|did|is|are|was|were|can|will|have|has)\b/i.test(q) && /^(yes|no)\b/i.test(wrong)), `${raw.id}: «${wrong}» to «${q}»`);
        assert.ok(p.turns.some(x => x.a === t.w), `${raw.id}: the wrong option is another question's answer`);
      }
    }
  }
});

test('it takes the place of one «Practica» where the learner taps an option, on a phrase that answers one of its questions', () => {
  // choose_phrase first, then choose_meaning, then fill_gap; never the words in order
  assert.deepStrictEqual(CH.CHOICE, ['choose_phrase', 'choose_meaning', 'fill_gap']);
  const r10 = setup('reading-10', {});
  assert.ok(r10.plan);
  assert.deepStrictEqual(r10.lesson.exercises[r10.plan.ex], { type: 'fill_gap', phrase: 'p2', gap: r10.lesson.exercises[r10.plan.ex].gap, options: r10.lesson.exercises[r10.plan.ex].options });
  assert.ok(r10.plan.turns.some(t => t.a === 'p2'));
  const fake = { exercises: [{ type: 'order_words', phrase: 'p1' }, { type: 'choose_meaning', phrase: 'p9' }, { type: 'fill_gap', phrase: 'p1' }, { type: 'choose_meaning', phrase: 'p2' }] };
  assert.strictEqual(CH.exerciseFor(fake, ['p1', 'p2']), 3, 'choose_meaning before fill_gap, only on an answer');
  assert.strictEqual(CH.exerciseFor({ exercises: [{ type: 'order_words', phrase: 'p1' }] }, ['p1']), -1, 'none: no conversation');
});

test('two questions at least, three at most, from the core only', () => {
  const r9 = setup('reading-9', {}, { five: true });
  assert.strictEqual(r9.plan.turns.length, 3);
  // a lesson without questions, a checkpoint, a missing lesson
  assert.strictEqual(CH.plan(Object.assign({}, r9.lesson, { dialogue: [] }), r9.V, { taught: r9.taught, has }), null);
  assert.strictEqual(CH.plan({ kind: 'checkpoint' }, r9.V, { taught: [], has }), null);
  assert.strictEqual(CH.plan(null, r9.V, { taught: [], has }), null);
  // a question whose answer the class does not teach yet (the two extra phrases) is not in it
  const two = setup('reading-11', {});
  assert.ok(two.plan.turns.every(t => two.taught.includes(t.a) && two.taught.includes(t.w)));
  // lines() of a plan whose lesson changed under it: none, so the player shows the «Practica»
  assert.strictEqual(CH.lines({ turns: [{ q: 'q9', a: 'p1', w: 'p2' }] }, r9.lesson, r9.V), null);
  assert.ok(!CH.recorded(null, has));
});

test('a line that fits any question («Sorry? Slowly, please.») is never the wrong option (content tester, C-3)', () => {
  for (const r of ['Sorry? Slowly, please.', 'Can you speak slowly, please?', 'Can you say that again, please?', 'Can you repeat that, please?', "I didn't understand.", "I don't understand. I speak Spanish."]) assert.ok(CH.REPAIR.test(r), r);
  for (const r of ["I don't understand this chart.", 'Sorry, I can\'t talk now.', 'I read slowly.']) assert.ok(!CH.REPAIR.test(r), r);
  // B's reading 15 and daily life 15: two questions, and the other answer is the repair line the class teaches
  for (const id of ['reading-15', 'daily-life-15', 'cooking-15', 'programming-15']) assert.strictEqual(setup(id, {}).plan, null, id);
  // with three questions another answer takes its place: «I like old songs.» for «Where do you listen to them?»
  const m15 = setup('music-15', {}, { five: true, g: 'she' });
  assert.ok(m15.plan, 'music 15 with five phrases');
  assert.ok(m15.plan.turns.every(t => !CH.REPAIR.test(m15.lesson.phrases.find(x => x.id === t.w).en)), 'no repair line offered as wrong');
});

test('two answers about the same thing that answer either question: no step, or another wrong option (content tester, C-3)', () => {
  // A's path: data science 8 to 10, programming 10, cooking 13 (core of three phrases)
  for (const id of ['data-science-8', 'data-science-9', 'data-science-10', 'programming-10', 'cooking-13']) assert.strictEqual(setup(id, {}, { g: 'she' }).plan, null, id);
  const q = (en, keywords) => ({ en, keywords: keywords || [] });
  assert.ok(CH.answers(q('Do you like to cook?', ['yes', 'love']), 'I like to cook for my family.', 'Yes, I do. I love to cook.'), 'a yes in the same words');
  assert.ok(CH.answers(q('What did you do last week?', ['made']), 'I cleaned the data.', 'I made a chart last week.'), 'what I did');
  assert.ok(CH.answers(q('Did you finish the report?', ["didn't", 'finish']), "I didn't have time.", "I didn't finish the report."), 'a no');
  assert.ok(CH.answers(q('How was your week?', ['was', 'week']), 'I was busy last week.', 'It was a busy week.'), 'how the week was');
  // what still may be the wrong option: «What do you do?» asks for a job; a past line to a present question; another verb
  assert.ok(!CH.answers(q('What do you do?'), 'I use Python.', "I'm a data analyst."));
  assert.ok(!CH.answers(q('What did you do last week?'), 'I have a meeting this week.', 'I made a chart last week.'));
  assert.ok(!CH.answers(q('Who do you cook for?', ['cook']), 'I like to cook.', 'I cook for my family.'));
  assert.ok(!CH.answers(q('Can you read in English?', ['can', 'read']), 'I want to read a book in English.', 'I can read a little in English.'));
  assert.ok(!CH.answers(q('How was the story?', ['was']), 'My favorite part was the end.', 'It was a great story.'));
  // A with all five phrases: cooking 13 asks three questions, and «Do you like to cook?» gets «I can teach you…»
  const c13 = setup('cooking-13', {}, { five: true, g: 'she' });
  assert.deepStrictEqual(c13.plan.turns.map(t => [t.q, t.w]), [['q1', 'p5'], ['q2', 'p5'], ['q3', 'p2']]);
});

test('as the step opens, the wrong options are checked again with the answers given in the class (content tester, C-2)', () => {
  // B's reading 11: planned before he says what he does tomorrow; «I'm going to read tomorrow.» then answers «What are
  // you reading this weekend?» too, and the next answer takes its place
  const r11 = setup('reading-11', {});
  assert.deepStrictEqual(r11.plan.turns.map(t => t.w), ['p2', 'p3', 'p1']);
  const V = L.valuesFor(r11.lesson, { nextread: 'my book', tplan: 'read', nextkind: 'a novel' }, { name: 'Mateo' });
  const now = CH.check(r11.plan, r11.lesson, V);
  assert.deepStrictEqual(now.turns.map(t => t.w), ['p3', 'p3', 'p1'], 'p2 no longer fits the first question');
  assert.deepStrictEqual(CH.lines(now, r11.lesson, V)[0].w.en, 'My next book is a novel.');
  const other = L.valuesFor(r11.lesson, { nextread: 'my book', tplan: 'rest', nextkind: 'a novel' }, { name: 'Mateo' });
  assert.deepStrictEqual(CH.check(r11.plan, r11.lesson, other), r11.plan, 'kept as planned while it fits');
  // music 8: «It was great.» inside «It was great music.»
  const m8 = setup('music-8', {}, { g: 'she' }), V8 = L.valuesFor(m8.lesson, { wasat: 'at a concert', itwas: 'great', muswas: 'great' }, { name: 'Mateo' });
  assert.strictEqual(CH.lines(CH.check(m8.plan, m8.lesson, V8), m8.lesson, V8)[1].w.en, 'I was at a concert last week.');
  // B's reading 2 (two questions): «It's easy to read.» answers «Do you read every day?»: nothing is left, the «Practica»
  const r2 = setup('reading-2', {});
  assert.ok(r2.plan);
  assert.strictEqual(CH.check(r2.plan, r2.lesson, L.valuesFor(r2.lesson, { often: 'every day', feel: 'easy to read' }, { name: 'Mateo' })), null);
  assert.ok(CH.check(r2.plan, r2.lesson, L.valuesFor(r2.lesson, { often: 'every day', feel: 'interesting' }, { name: 'Mateo' })));
  // a plan whose lesson changed under it
  assert.strictEqual(CH.check({ turns: [{ q: 'q1', a: 'p9', w: 'p2' }, { q: 'q2', a: 'p2', w: 'p1' }] }, r2.lesson, r2.V), null);
  assert.strictEqual(CH.check(null, r2.lesson, r2.V), null);
});

console.log(`\nchat: ${n} tests passed`);
