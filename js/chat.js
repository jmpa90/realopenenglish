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
       "can"); nor a line that fits any question («Sorry? Slowly, please.»), nor one that answers it in the same
       words or frame («I like to cook for my family.» to «Do you like to cook?», «I cleaned the data.» to «What did
       you do last week?», «I didn't have time.» to «Did you finish the report?», «I was busy last week.» to «How was
       your week?»: the content tester, C-3). As the step opens it is checked again with the answers the learner gave
       in the class (check): the step's «Practica» comes back when no option is left (C-2);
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
  /* q: the question ({en, keywords}); right: its answer, which the lines below need (none: the first two rules only). */
  function answers(q, line, right) {
    const w = words(line).map(base), has = new Set(w), yn = yesNo(q.en), qw = words(q.en).map(base), asked = new Set(qw);
    if (yn && (w[0] === 'yes' || w[0] === 'no')) return true;
    const need = (q.keywords || []).map(k => base(String(k).toLowerCase())).filter(k => yn || (!AUX.has(k) && !asked.has(k)));
    if (need.length > 0 && need.every(k => has.has(k))) return true;
    if (right == null) return false;
    const lw = words(line), rw = words(right), said = x => forms(x).some(f => has.has(f));
    // «Do you like to cook?»: a line with every word it asks about is a yes («I like to cook for my family.»)
    const about = qw.filter(x => !SMALL.has(x) && !/^\{/.test(x));
    if (yn && /^(do|does|did)$/.test(qw[0]) && about.length && about.every(said)) return true;
    // «Did you finish?» answered «I didn't…»: another «I didn't…» is a no as well («I didn't have time.»)
    if (yn && /n't$/.test(rw[1] || '') && rw[0] === lw[0] && rw[1] === lw[1]) return true;
    // «What did you do last week?»: any line on what the learner did, in the frame of the answer («I cleaned the
    // data.»); «What do you do?» alone asks for a job
    const you = qw.indexOf('you'), rest = you < 0 ? [] : qw.slice(you + 1);
    if (qw[0] === 'what' && rest.includes('do') && !(rest.length === 1 && qw[1] !== 'did') && frame(right) && frame(line) === frame(right)) return true;
    // «How was your week?»: a line on how the week was («I was busy last week.»)
    const m = /^how (?:was|is|were|are) (?:your|the|my) ([a-z]+)/.exec(qw.join(' '));
    return !!m && said(m[1]) && w.some(x => /^(was|is|were|are|it's|i'm)$/.test(x));
  }
  // A line that asks to repeat or to slow down fits any question: never the wrong option.
  const REPAIR = /^(?:sorry|pardon)\?|\bslowly,? please\b|\b(?:say|repeat) that\b|^i (?:don't|didn't) understand(?:[.!]|$)/i;
  // The words a question asks about: not who asks, its helpers, articles or prepositions.
  const SMALL = new Set([...AUX, 'you', 'your', 'i', 'me', 'my', 'it', "it's", 'we', 'our', 'they', 'their', 'them', 'he', 'she', 'his', 'her', 'what', "what's", 'when',
    'where', 'who', "who's", 'why', 'how', 'which', 'a', 'an', 'the', 'this', 'that', 'to', 'for', 'of', 'in', 'on', 'at', 'with', 'about', 'from', 'by', 'and',
    'or', 'there', "there's", 'any', 'some']);
  // A word and its regular forms: "cook", "cooks", "cooked", "cooking".
  const forms = w => [w, w + 's', w + 'es', w + 'd', w + 'ed', w + 'ing', w.replace(/e$/, 'ing'), w.replace(/y$/, 'ied')];
  const PAST = new Set(['made', 'went', 'had', 'was', 'were', 'ate', 'saw', 'took', 'got', 'did', 'wrote', 'bought', 'sat', 'slept', 'came', 'met', 'gave',
    'found', 'left', 'felt', 'kept', 'spent', 'told', 'thought', 'lost', 'ran', 'drank', 'drove', 'sent', 'won', 'heard', 'paid', 'sang', 'swam', 'taught',
    'brought', 'built', 'fell', 'forgot', 'knew', 'rode', 'said', 'sold', 'spoke', 'stood', 'understood', 'woke', 'wore', 'began', 'broke', 'caught', 'chose',
    'drew', 'flew', 'grew', 'meant', 'became']);
  const ADV = new Set(['usually', 'always', 'often', 'never', 'sometimes', 'really', 'also', 'still', 'just', 'almost', 'only', 'even', 'already']);
  /* How a line about the learner is said: 'going' («I'm going to…»), 'past' («I made…»), its helper when it says how
     («can», "don't", 'want'…), else 'now' («I cook…», «I like to go to the park.»); '' when it is not about I or we. */
  function frame(line) {
    const w = words(line);
    if (!/^(i|we|i'm|we're)$/.test(w[0] || '')) return '';
    if (/\bgoing to\b/.test(w.join(' '))) return 'going';
    let k = 1;
    while (ADV.has(w[k]) && k < w.length - 1) k++;
    const v = w[k] || '';
    if (/^(can|can't|will|won't|would|should|must|want|wants|need|needs|have|has|don't|didn't|am|was|were)$/.test(v)) return v;
    return /ed$/.test(v) || PAST.has(v) ? 'past' : 'now';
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
  // keep: the one planned, kept while it still fits (check).
  function wrongFor(qs, t, phrase, V, keep) {
    const q = qs[t];
    if (keep && fits(q, keep, phrase, V)) return keep;
    for (let k = 1; k < qs.length; k++) { const other = qs[(t + k) % qs.length]; if (fits(q, other.answer, phrase, V)) return other.answer; }
    return null;
  }
  // A line with the values known so far (a slot not answered yet stays {slot}).
  const en = (item, V) => L.sentence(L.effective(item, V).en, V.en);
  // Whether the answer `w` may be the wrong option of question q.
  function fits(q, w, phrase, V) {
    if (!w || w === q.answer || !phrase(w) || !phrase(q.answer)) return false;
    const right = en(phrase(q.answer), V), line = en(phrase(w), V), rw = words(right), cw = words(line);
    return !REPAIR.test(line) && !inside(rw, cw) && !inside(cw, rw) && !answers({ en: en(q, V), keywords: q.keywords }, line, right);
  }
  /* The plan as its step opens, with the answers the learner gave in the class since it was made (content tester, C-2):
     each wrong option checked again, kept while it still fits, else the next that does («I'm going to read tomorrow.»
     answers «What are you reading this weekend?» once "read" is what they chose for tomorrow). null when a turn has no
     option left, or the lesson changed: the player shows the «Practica» the step took the place of. */
  function check(p, lesson, V) {
    if (!p || !Array.isArray(p.turns) || !lesson) return null;
    const phrase = id => (lesson.phrases || []).find(x => x.id === id), qs = p.turns.map(t => (lesson.dialogue || []).find(x => x && x.id === t.q));
    if (qs.some((q, t) => !q || q.answer !== p.turns[t].a)) return null;
    const turns = [];
    for (let t = 0; t < qs.length; t++) {
      const w = wrongFor(qs, t, phrase, V, p.turns[t].w);
      if (!w) return null;
      turns.push(Object.assign({}, p.turns[t], { w }));
    }
    return Object.assign({}, p, { turns });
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

  return { plan, check, lines, recorded, sayings, wrongFor, answers, frame, REPAIR, exerciseFor, words, inside, base, MIN, MAX, CHOICE };
});
