/* Ya Entendí, «Arma la conversación»: the plan of the step, from the lesson's own data. No DOM. In the browser it is
   window.YEChat (after js/logic.js); in Node, require('./chat.js'). js/app/chat.js draws the step; js/player.js puts
   it in a class (docs/ux-lesson-player.md, «Arma la conversación»).

   A friend asks the core's «Conversa» questions as voice notes, in the lessons' second voice, and the learner answers
   each by tapping the right one of two of their own phrases, which then plays. Nothing is written for it: the
   questions, the answers and the wrong options are the lesson's, with the learner's own answers to its questions, and
   every line is a recording the audio render already made (tools/audio/sentences.js). The plan, made when a class
   starts and kept with it:
     - the questions: those of the core whose answer the core teaches (the talk steps of js/player.js), two or three,
       in the lesson's order; one whose answer is said in neutral words (a name skipped) is left out, as its «Conversa»
       is;
     - every line has a recording in its voice: each question in voice b, each answer in voice a. A question of the
       lesson the class has still to ask counts as each of its options (every option is recorded); a name still to be
       typed has no recording, so it stops the plan;
     - the wrong option of a question is the answer of another question of the conversation, the next one first, that
       does not also answer it: not inside the right answer and the right answer not inside it, no yes or no to a
       question answered yes or no, and not every word the question's answer needs (its keywords; "can't" counts as
       "can");
     - it takes the place of one «Practica» of the core where the learner taps one of the options (choose_phrase
       first, then choose_meaning, then fill_gap) on a phrase that answers one of its questions, so a class keeps its
       number of steps.
   null when any of it is missing: the class stays as it was. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./logic.js'));
  else root.YEChat = factory(root.YE);
})(typeof self !== 'undefined' ? self : this, function (L) {
  'use strict';
  const MIN = 2, MAX = 3;                                  // questions in a conversation
  const CHOICE = ['choose_phrase', 'choose_meaning', 'fill_gap'];   // the «Practica» it may take the place of, in this order
  const COMBOS = 400;                                      // ways a line can be said, at most, for the check of its recording

  // The words of an English line, to compare two lines: lower case, no punctuation; a slot is a word of its own.
  const words = s => String(s).toLowerCase().replace(/\{([a-z]+)\}/g, ' {$1} ').replace(/[^a-z0-9'{}\s-]/g, ' ').split(/[\s-]+/).filter(Boolean);
  // "Can you…?" is answered by "I can" and by "I can't": a question's word and its negative are one word here.
  const base = w => (w === "can't" ? 'can' : w === "won't" ? 'will' : w.replace(/n't$/, ''));
  // a, a run of words found in b as it is (the right answer inside a longer one, or the other way round)
  const inside = (a, b) => a.length > 0 && a.length <= b.length && b.some((_, i) => i + a.length <= b.length && a.every((w, k) => b[i + k] === w));
  // A question that is answered yes or no starts with one of these; in a question with "what", "how"… they are only the
  // verb («How was the story?» is not answered by every line with "was").
  const AUX = new Set(['am', 'is', 'are', 'was', 'were', 'be', 'been', 'do', 'does', 'did', 'have', 'has', 'had', 'can', 'could', 'will', 'would', 'should', 'may', 'might', 'must']);
  const yesNo = q => AUX.has(base(words(q)[0] || ''));
  /* A line that answers the question too, so it cannot be the wrong option: it says yes or no to a question answered
     yes or no («Yes, I do. I love to read.» to «Do you read everything?»), or it has every word the question's answer
     needs (its keywords, which js/player.js gives the microphone). In a question with "what", "when", "how"… a keyword
     that only repeats the question («When do you read?»: "read") or is its verb («How was the story?»: "was") says
     nothing about the answer, so it is left out. */
  function answers(q, line) {
    const w = words(line).map(base), has = new Set(w), yn = yesNo(q.en), asked = new Set(words(q.en).map(base));
    if (yn && (w[0] === 'yes' || w[0] === 'no')) return true;
    const need = (q.keywords || []).map(k => base(String(k).toLowerCase())).filter(k => yn || (!AUX.has(k) && !asked.has(k)));
    return need.length > 0 && need.every(k => has.has(k));
  }

  /* Every way a line can be said once the class has asked what it still asks: the values known, and each option of a
     question of the lesson not answered yet. null when a name is still to be typed: no recording has it. */
  function sayings(item, lesson, V) {
    const it = L.effective(item, V);
    let all = [Object.assign({}, V.en)];
    for (const id of [...new Set(L.slotsIn(it.en))]) {
      if (V.en[id] != null) continue;
      const s = (lesson.slots || []).find(x => x.id === id);
      if (L.RESERVED[id]) all = all.flatMap(v => ['he', 'she'].map(g => Object.assign({}, v, { [id]: L.RESERVED[id][g].en })));
      else if (s && s.type === 'choice' && (s.options || []).length) all = all.flatMap(v => s.options.map(o => Object.assign({}, v, { [id]: o.en })));
      else return null;
      if (all.length > COMBOS) return null;
    }
    return [...new Set(all.map(v => L.sentence(it.en, v)))];
  }

  // The wrong option of question t: the answer of another question, the next one first, that does not answer t too.
  function wrongFor(qs, t, phrase, V) {
    const q = qs[t], right = words(L.effective(phrase(q.answer), V).en);
    for (let k = 1; k < qs.length; k++) {
      const other = qs[(t + k) % qs.length];
      if (other.answer === q.answer) continue;
      const line = L.effective(phrase(other.answer), V).en, cand = words(line);
      if (inside(right, cand) || inside(cand, right) || answers(q, line)) continue;
      return other.answer;
    }
    return null;
  }

  // The «Practica» of the core it takes the place of: a choice on a phrase that answers one of its questions; -1 when none.
  function exerciseFor(lesson, ids) {
    for (const type of CHOICE) {
      const k = (lesson.exercises || []).findIndex(e => e && e.type === type && ids.includes(e.phrase));
      if (k >= 0) return k;
    }
    return -1;
  }

  /* The plan: {turns: [{q: question id, a: its answer's phrase id, w: the wrong option's phrase id}], ex: the index of
     the «Practica» it replaces}, or null. lesson: as the learner has it (js/logic.js, lessonFor); V: their values now
     (valuesFor); o.taught: the phrase ids of the core; o.has(text, voice): a recording exists. */
  function plan(lesson, V, o) {
    if (!lesson || lesson.kind !== 'lesson' || !o || typeof o.has !== 'function') return null;
    const taught = o.taught || [], phrase = id => (lesson.phrases || []).find(p => p.id === id);
    const qs = (lesson.dialogue || []).filter(q => q && taught.includes(q.answer) && phrase(q.answer) && !L.isSkipped(phrase(q.answer), V)).slice(0, MAX);
    if (qs.length < MIN || new Set(qs.map(q => q.answer)).size < qs.length) return null;
    const heard = (item, voice) => { const all = sayings(item, lesson, V); return !!all && all.length > 0 && all.every(t => o.has(t, voice)); };
    if (!qs.every(q => heard(q, 'b') && heard(phrase(q.answer), 'a'))) return null;
    const turns = [];
    for (let t = 0; t < qs.length; t++) {
      const w = wrongFor(qs, t, phrase, V);
      if (!w) return null;
      turns.push({ q: qs[t].id, a: qs[t].answer, w });
    }
    const ex = exerciseFor(lesson, qs.map(q => q.answer).filter(id => taught.includes(id)));
    return ex < 0 ? null : { turns, ex };
  }

  /* The lines of a plan as the learner has them now: {q, a, w}, each filled with their values (js/logic.js, fillItem).
     null when a plan's id is not in the lesson (a lesson file changed since the class started). */
  function lines(p, lesson, V) {
    if (!p || !Array.isArray(p.turns) || !lesson) return null;
    const item = (part, id) => (lesson[part] || []).find(x => x.id === id);
    const out = [];
    for (const t of p.turns) {
      const q = item('dialogue', t.q), a = item('phrases', t.a), w = item('phrases', t.w);
      if (!q || !a || !w) return null;
      out.push({ q: L.fillItem(q, V, lesson), a: L.fillItem(a, V, lesson), w: L.fillItem(w, V, lesson) });
    }
    return out;
  }
  // Every line heard is a recording in its voice, with the answers the learner gave in the class ("Otro" with a word
  // of their own has none): else the step is not shown, and the «Practica» it replaced is.
  const recorded = (ls, has) => !!ls && ls.length >= MIN && ls.every(t => t.q.ok && t.a.ok && t.w.ok && has(t.q.en, 'b') && has(t.a.en, 'a'));

  return { plan, lines, recorded, sayings, wrongFor, exerciseFor, words, inside, base, MIN, MAX, CHOICE };
});
