/* Classes done: references to earlier phrases, what was said, what the tutor said (review and checkpoints read them).
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* How long a class takes, in one word, the same on home and on the class's first screen (tester B-13, A-19: home said
   ten minutes, or six, where the class said five): a class of three phrases about six, of five about ten; a review (Tu
   repaso, Tu minuto, the week's review of weeks 1 and 2) about five, the lighter «De vuelta» of weeks 1 to 3 about three.
   lesson: the class, or {kind: 'checkpoint'} for one built from the learner's phrases. */
function classMinutes(lesson, set, n) {
  if (lesson && lesson.light) return 'tres';
  if ((lesson && lesson.kind === 'checkpoint') || (!lesson && L.CHECKPOINTS[n])) return 'cinco';   // n: a class not read yet
  return set && set.pace === 3 ? 'seis' : 'diez';
}
/* ---------- Classes done: what was said, what the tutor said ---------- */
// A reference {lesson, phrase} or {lesson, question}, as the learner has it: from the class they did for that
// session, whatever its topic (spec 4.2, "Review entry"). null when they have nothing for it.
function resolveRef(ref, part) {
  const want = L.lessonParts(ref.lesson);
  const c = user.classes.find(x => x.lesson === ref.lesson) || user.classes.find(x => L.lessonParts(x.lesson).n === want.n);
  const src = c && C.lessons[c.lesson];
  if (!src || src.kind !== 'lesson') return null;
  const id = part === 'dialogue' ? ref.question : ref.phrase;
  const item = (src[part] || []).find(x => x.id === id);
  if (!item) return null;
  const answer = part === 'dialogue' ? src.phrases.find(p => p.id === item.answer) : item;
  if (!answer || +answer.id.slice(1) > (c.n || 5)) return null;   // only phrases the learner was taught
  const V = Vfor(src), f = L.fillItem(item, V, src);
  if (!f.ok) return null;
  f.key = L.phraseKey(src.id, answer.id); f.src = src; f.item = item;
  if (part === 'dialogue') { f.answer = L.fillItem(answer, V, src); f.keywords = (item.keywords || []).concat(L.phraseKeywords(answer, V)); if (!f.answer.ok) return null; }
  return f;
}
const phraseByKey = key => { const i = key.lastIndexOf('.'); return resolveRef({ lesson: key.slice(0, i), phrase: key.slice(i + 1) }, 'phrases'); };
function uniqueRefs(refs, part) {
  const seen = new Set(), out = [];
  for (const r of refs) { const f = resolveRef(r, part); if (f && !seen.has(f.key + f.id)) { seen.add(f.key + f.id); out.push(f); } }
  return out;
}
// Resolved phrases or questions, the recordings first, each group in its order: one with words the learner typed (a
// name) only the phone's voice says, and inside WhatsApp often nothing does (audio tester, U-4).
const heardFirst = fs => { const typed = f => L.typedIn(f.item, f.src, user.vals[f.src.topic]); return fs.filter(f => !typed(f)).concat(fs.filter(typed)); };
// The phrases of a class, in the order they are numbered in the hand-off and in the tutor's note.
function classInfo(ci) {
  const c = user.classes[ci], lesson = C.lessons[c.lesson] || null, parts = L.lessonParts(c.lesson), built = L.builtOf(c.lesson);
  let phrases = [], answers = [];
  if (lesson && lesson.kind === 'checkpoint') {
    phrases = uniqueRefs(c.refs || lesson.review, 'phrases').slice(0, C.handoff.limits.checkpoint_phrases);   // the ones it played (js/player.js)
    const ask = lesson.ask && resolveRef(lesson.ask, 'phrases');
    if (ask && ask.item.reply) answers = [`${ask.en} → ${ask.item.reply.en}`];
  } else if (lesson) {
    const V = Vfor(lesson);
    phrases = lesson.phrases.slice(0, c.n || 5).map(p => Object.assign(L.fillItem(p, V, lesson), { key: L.phraseKey(lesson.id, p.id), reply: p.reply })).filter(p => p.ok);
    answers = phrases.filter(p => p.reply).map(p => `${p.en} → ${p.reply.en}`);   // from unit 3: what the tutor may answer
  }
  const where = L.classWhere(c.lesson), title = c.t || (lesson ? lesson.title_es : '');
  // From week 4 the tutor also reads the week's name, when the line has room for it (handoff.json limits.class_label);
  // a line with no room for where the class sits keeps the topic and the whole title.
  const w = L.whereOf(c.lesson), named = `${topicName(parts.topic)}, semana ${w.u} «${L.UNIT_NAMES[w.u - 1]}», clase ${w.k}: ${title}`;
  const fits = x => x.length <= C.handoff.limits.class_label, plain = `${topicName(parts.topic)}, ${where}: ${title}`;
  const label = built ? where[0].toUpperCase() + where.slice(1) : w.u >= 4 && fits(named) ? named : fits(plain) ? plain : `${topicName(parts.topic)}: ${title}`;
  return { c, lesson, topic: parts.topic, n: parts.n, built, phrases, answers, label };
}
// Numbers the note or the two taps marked for review, as phrases of that class.
function markedForReview(ci) {
  const c = user.classes[ci], sent = classInfo(ci).phrases;
  const nums = c.note ? c.note.review : c.self && c.self.hard ? [c.self.hard] : [];
  return { sent, marked: nums.map(k => sent[k - 1]).filter(Boolean) };
}
// What the tutor is told about the learner besides their own words: how to address them, who is "ella".
function tutorFacts() {
  const out = [];
  // Only what the learner said: their own answer to «solo» or «sola», never a guess from the name.
  if (user.set.g === 'she') out.push('Háblame en femenino.');
  if (user.set.g === 'he') out.push('Háblame en masculino.');
  // Only what the learner chose: nothing is preselected (tester round 2).
  if (user.set.usted === 1) out.push('Trátame de usted.');
  if (user.set.usted === 0) out.push('Trátame de tú.');
  for (const tid of Object.keys(user.vals)) for (const key of Object.keys(user.vals[tid])) {
    const who = key.startsWith('pron:') ? user.vals[tid][key.slice(5)] : '';
    if (who) out.push(`Cuando hables de ${who}, di «${user.vals[tid][key] === 'she' ? 'ella' : 'él'}».`);
  }
  return out;
}
const pairOf = p => `${p.en} = ${p.es}`;   // a phrase as the hand-off carries it: with its meaning
function buildFor(ci) {
  const info = classInfo(ci), opt = { week: L.weekLine(user, today()), about: user.about, facts: tutorFacts(), answers: info.answers };
  if (ci > 0) {
    const prev = user.classes[ci - 1], m = markedForReview(ci - 1);
    opt.last = { title: prev.t || '' };
    if (prev.note && prev.note.ok.length + prev.note.review.length > 0) {
      opt.last.ok = prev.note.ok.length; opt.last.total = prev.note.ok.length + prev.note.review.length; opt.last.comment = prev.note.comment;
    } else if (prev.self) { opt.last.how = prev.self.how; opt.last.hard = m.marked[0] ? m.marked[0].en : null; }
    else {
      /* The thread goes on from the last talk, whatever came between: its tutor's note travels, as its postcard
         promised («Se lo recuerdo la próxima vez que conversen»; tester round 3, M7). Not after two taps: that talk
         had no note, and an older one has been carried already. */
      const talk = user.classes.slice(0, ci).reverse().find(c => c.note || c.self);
      if (talk && talk.note && talk.note.comment) opt.last.thread = talk.note.comment;
    }
    opt.review = m.marked.concat(m.sent.filter(p => !m.marked.includes(p))).map(pairOf);
  }
  const st = stageOf(ci);
  opt.scene = L.handoffScene(C.handoff, st.unit, st.checkpoint);
  opt.sceneMore = L.handoffScene(C.handoff, st.unit, st.checkpoint, true);
  opt.back = backText();   // how to come back here, said at the end of the talk (js/app/handoff.js)
  return L.buildHandoff(C.handoff, st.stage, info.phrases.map(pairOf), user.name, info.label, opt);
}
// "¿Quieres seguir conversando?": the message that picks the conversation up again (docs/chatgpt-class.md).
function continueFor(ci) {
  const info = classInfo(ci), st = stageOf(ci);
  return L.buildContinue(C.handoff, st.stage, info.phrases.map(pairOf), user.name,
    { about: user.about, facts: tutorFacts(), answers: info.answers, sceneMore: L.handoffScene(C.handoff, st.unit, st.checkpoint, true), back: backText() }).text;
}
// The conversation a class gets with the tutor: by its week and the learner's door (docs/chatgpt-class.md).
function stageOf(ci) {
  const c = user.classes[ci], lesson = C.lessons[c.lesson], w = L.whereOf(c.lesson), unit = w.u || 1;
  const stage = L.handoffStage(C.handoff, unit, user.door);
  return { unit, stage, checkpoint: w.b === 'minuto' || !!(lesson && lesson.kind === 'checkpoint' && !w.b), minutes: C.handoff.stages.minutes[stage], sell: C.handoff.stages.sell[stage] };
}
// One line about a class with the tutor, for the logbook. Never a count: nobody grades the learner.
const HOW_YOU = { bien: 'Te fue bien.', 'mas-o-menos': 'Te fue más o menos.', dificil: 'Te costó, y es normal.' };
function noteLine(c) {
  if (c.note) return c.note.review.length ? 'Algunas frases vuelven en tu próximo repaso.' : c.note.ok.length ? 'Tu profe te entendió las frases que vieron.' : 'No alcanzaron a ver las frases esta vez.';
  if (c.self) return HOW_YOU[c.self.how] || '';
  return '';
}
