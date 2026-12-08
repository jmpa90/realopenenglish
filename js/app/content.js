/* Content: the static files under content/, the lessons written for this learner, the classes the page builds
   (Tu repaso, Tu minuto) and the topic labels.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Content: static files under content/ ---------- */
async function getJSON(path) {
  const r = await fetch(path, { credentials: 'omit' });
  if (!r.ok) throw new Error(path + ': ' + r.status);
  return r.json();
}
// content/generated/catalogue.json: topics written for a learner's interest (docs/lesson-generator.md). Optional:
// without it the page is the same as before.
const genCatalogue = () => fetch('content/generated/catalogue.json', { credentials: 'omit', cache: 'no-cache' })
  .then(r => (r.ok ? r.json() : null)).catch(() => null);
// content/stamps.json: the pictures of «Mi bitácora» (docs/ux-bitacora.md, «Las estampillas»). Optional: without it a
// stamp is its name in type.
// content/postcards.json: the surprise postcards (docs/ux-bitacora.md, «Sorpresas»). Optional as well.
const optJSON = f => fetch(f, { credentials: 'omit' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
async function loadContent() {
  let gen;
  [C.cat, C.interests, C.handoff, C.index, gen, C.stamps, C.cards] = await Promise.all(
    ['catalogue', 'interests', 'handoff', 'index'].map(f => getJSON('content/' + f + '.json')).concat(genCatalogue(), optJSON('content/stamps.json'), optJSON('content/postcards.json')));
  try { L.mergeGenerated(C.cat, C.index, gen); } catch (e) {}
}
// A lesson, or null when it is not written yet or cannot be read. The page never fails on a missing lesson.
// C.raw holds the files; C.lessons holds them written for this learner ("[cansado/a]" as "cansada").
const learnerG = () => (user ? user.set.g : '');
const variantOf = lesson => (user && lesson ? (user.gates || {})[lesson.topic] : null);   // the learner's answer to the topic's gate
const forMe = lesson => L.lessonFor(lesson, learnerG(), variantOf(lesson));
const relearn = () => { for (const id of Object.keys(C.raw)) C.lessons[id] = forMe(C.raw[id]); };
// One request per lesson at a time (tester army, U-1: the same file was asked for up to three times at once).
const lessonReads = {};
function getLesson(id) {
  if (id in C.lessons) return Promise.resolve(C.lessons[id]);
  return lessonReads[id] || (lessonReads[id] = readLesson(id).finally(() => { delete lessonReads[id]; }));
}
async function readLesson(id) {
  if (L.builtOf(id)) return (C.lessons[id] = await builtLesson(id));
  const { topic, n } = L.lessonParts(id);
  let lesson = null;
  if (L.hasLesson(C.index, topic, n)) {
    const t = L.topicById(C.cat, topic), dir = t && t.generated ? t.path : 'content/lessons/';
    try { lesson = await getJSON(dir + id + '.json'); } catch (e) { return null; }   // maybe offline: try again later
    if (!lesson || lesson.format !== 2 || lesson.id !== id) lesson = null;
  }
  if (lesson) await audioFor(id);   // which of its phrases have audio files (js/app/audio.js); never waits long
  C.raw[id] = lesson;
  return (C.lessons[id] = forMe(lesson));
}
const preload = ids => Promise.all([...new Set(ids)].map(getLesson));
// The lessons of the classes done, read once for every class built from them (U-1: each built class read them all
// again); again only when a class was added or a file could not be read.
let pastRead = null, pastIds = '';
function pastLessons() {
  const ids = [...new Set(user.classes.map(x => x.lesson).filter(x => !L.builtOf(x)))], key = ids.join();
  if (key !== pastIds || !pastRead) {
    pastIds = key;
    pastRead = preload(ids).then(r => { if (ids.some(id => !(id in C.lessons))) pastIds = ''; return r; });
  }
  return pastRead;
}
// A class that can be started: a written lesson, or a class the page builds (Tu repaso, Tu minuto).
const exists = id => !!L.builtOf(id) || L.hasLesson(C.index, L.lessonParts(id).topic, L.lessonParts(id).n);
/* ---------- Tu repaso and Tu minuto (docs/course-plan.md, 3.1 and 5: E3, E4) ----------
   Built by the page from the learner's own phrases, as a checkpoint: review lists {lesson, phrase}, dialogue
   {lesson, question}; a review also has 'ask', one question of the week the learner asks, with its reply. What a
   finished one used is kept in its class entry (refs, qs, ask), so it reads the same later. */
const R = window.YER;   // js/review.js: the review of the learner's own phrases over twelve weeks
const BUILT_TEXT = {
  vuelta: ['De vuelta', 'Qué bueno verte. Empezamos con frases que ya son tuyas: seis de memoria, cuatro escuchadas y tres preguntas. Nada nuevo; después sigues donde quedaste.'],
  // weeks 1 to 3 (R.VUELTA_LIGHT)
  vueltaLight: ['De vuelta', 'Qué bueno verte. Empezamos con frases que ya son tuyas: cuatro de memoria, tres escuchadas y dos preguntas. Nada nuevo; después sigues donde quedaste.'],
  repaso: ['Tu repaso', 'Seis frases tuyas de memoria, cuatro escuchadas sin el español, tres preguntas para responder y una para hacer tú. Nada nuevo.'],
  minuto: ['Tu minuto', 'Tu semana en un minuto: seis frases tuyas, tres de memoria y tres de oído, dos preguntas y todas seguidas, como si te presentaras.']
};
const refOf = (f, part) => (part === 'dialogue' ? { lesson: f.src.id, question: f.item.id } : { lesson: f.src.id, phrase: f.item.id });
async function builtLesson(id, fresh) {
  // "De vuelta" is built afresh each time a learner comes back; the others read the same later.
  const b = L.builtOf(id), c = !fresh && b.b !== 'vuelta' && user.classes.find(x => x.lesson === id);
  if (!(c && Array.isArray(c.refs))) await pastLessons();   // one already played is made of what it kept (below)
  // "De vuelta" (after two weeks away) is played as a review: the phrases they knew best, and nothing new.
  const light = b.b === 'vuelta' && b.u < R.FROM_UNIT, text = BUILT_TEXT[light ? 'vueltaLight' : b.b];   // weeks 1 to 3: a lighter one
  const out = { format: 2, id, topic: '', lesson: 0, kind: 'checkpoint', level: 'a0', built: b.b === 'vuelta' ? 'repaso' : b.b, back: b.b === 'vuelta', unit: b.u,
    light, title_es: text[0], goal_es: text[1], review: [], dialogue: [], ask: null };
  if (c && Array.isArray(c.refs)) return Object.assign(out, { review: c.refs, dialogue: c.qs || [], ask: c.ask || null });
  const later = b.u >= R.FROM_UNIT;   // weeks 1 to 3: Tu repaso and Tu minuto as built for them (js/review.js)
  if (b.b !== 'minuto') {
    const seen = new Set();
    for (const key of b.b === 'vuelta' ? R.vueltaKeys(user) : later ? R.repasoKeys(user, today(), b.u) : L.repasoKeys(user, today(), b.u)) {
      const f = phraseByKey(key);
      if (f && !seen.has(f.key) && out.review.length < (light ? R.VUELTA_LIGHT.recall : 6)) { seen.add(f.key); out.review.push(refOf(f, 'phrases')); }
    }
    let qu = b.u;
    while (b.b === 'vuelta' && qu > 1 && !L.unitClasses(user, qu).length) qu--;   // back at the start of a week: the questions of the one before
    out.dialogue = heardFirst(uniqueRefs(L.unitQuestions(user, qu), 'dialogue')).slice(0, light ? R.VUELTA_LIGHT.questions : 3).map(f => refOf(f, 'dialogue'));
    // One question of the week the learner asks, the newest that has a reply.
    for (const k of b.b === 'vuelta' ? [] : L.unitClasses(user, b.u).reverse()) {
      const l = C.lessons[k.lesson], p = l && l.phrases.slice(0, k.n || 5).filter(x => x.reply && /\?$/.test(x.en)).pop();
      if (p) { out.ask = { lesson: l.id, phrase: p.id }; break; }
    }
  } else {
    out.review = uniqueRefs(later ? R.minutoRefs(user, b.u) : L.minutoRefs(user, b.u), 'phrases').slice(0, 12).map(f => refOf(f, 'phrases'));
    out.dialogue = heardFirst(uniqueRefs(L.unitQuestions(user, b.u), 'dialogue')).slice(0, 5).map(f => refOf(f, 'dialogue'));
  }
  return out;
}
// "Fútbol · semana 3, clase 1", "Semana 3 · Tu repaso", "Fútbol · semana 1, clase 2": where a class sits, for the screens.
function classTag(id) {
  const w = L.whereOf(id), p = L.lessonParts(id);
  if (w.b) return `<span>Semana ${w.u} · ${L.BUILT_NAMES[w.b]}</span>`;
  return `${topicLabel(p.topic)} · ${L.classWhere(id)}`;
}
const topic = id => L.topicById(C.cat, id) || { id, name_es: id, emoji: '', sessions: 0, search_en: [] };
const interestRow = () => (C.interests.rows.find(r => r.id === user.interests[0]) || null);
// An emoji is decoration: a screen reader reads only the name (tester round 2). Both are text, escaped: a generated
// topic's name and emoji come from a model fed by a stranger's words (tester sec, S-1).
const emo = e => (e ? `<span aria-hidden="true">${esc(e)}</span> ` : '');
const topicName = id => (id === 'my-interest' ? 'Lo mío' : topic(id).name_es);
function topicLabel(id) {
  const t = topic(id), row = id === 'my-interest' && user ? interestRow() : null;
  return `<span>${emo(t.emoji)}${esc(t.name_es)}${row ? ': ' + esc(row.name_es) : ''}</span>`;
}
const hasAny = id => ((C.index.lessons || {})[id] || []).length > 0;
const Vfor = lesson => L.valuesFor(lesson, user.vals[lesson.topic], { name: user.name, row: lesson.topic === 'my-interest' ? interestRow() : null });
