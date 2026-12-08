/* «Mi bitácora» without the DOM (js/bitacora.js, docs/ux-bitacora.md): the stamps read from a profile, their pictures,
   captions and labels, the line a class leaves, the marks of a day. Run: node tests/bitacora.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const B = require('../js/bitacora.js');
const L = require('../js/logic.js');
const cat = require('../content/catalogue.json');
const interests = require('../content/interests.json');
const art = require('../content/stamps.json');   // phase 5's pictures (docs/ux-bitacora.md, «Las estampillas»)

const tests = [];
const test = (name, f) => tests.push([name, f]);
const day = (base, n) => L.addDays(base, n);
const D = '2026-11-30';   // a Monday

// Two learners of the neutral personas (docs/ux-two-learners.md): A at the end of week 1, B on day 2.
const A = () => ({ name: 'Ana', own: [{ t: 'pets', w: 'gatos' }, { t: 'music', w: 'música clásica' }, { t: 'office', w: 'marketing digital', b: 1 }],
  classes: [
    { lesson: 'pets-1', date: D, t: 'Mi mascota y yo', n: 3, values: { animal: 'cats', pet: 'a female cat', petname: 'Mishi' } },
    { lesson: 'office-2', date: day(D, 1), t: 'Lo que hago', n: 3, self: { how: 'bien' } },
    { lesson: 'music-3', date: day(D, 3), t: 'Hablemos de música', n: 3 },
    { lesson: 'office-4', date: day(D, 4), t: 'Por qué quiero hablar inglés', n: 3 },
    { lesson: 'pets-5', date: day(D, 5), t: 'Así es mi mascota', n: 3 },
    { lesson: 'pets-6', date: day(D, 6), t: 'Repaso: yo en un minuto', n: 6 }],
  ms: { caught_word: { d: day(D, 4), w: 'en una serie dijeron «cats»' } },
  log: [{ d: day(D, 3), w: 'video', u: 1 }, { d: day(D, 3), w: 'lesson' }, { d: day(D, 5), w: 'song', u: 2 }] });
const Bee = () => ({ name: 'Hernán', own: [{ t: 'row:history', w: 'historia de la guerra' }, { t: 'reading', w: 'ciencia ficción' }], interests: ['history'],
  classes: [{ lesson: 'reading-1', date: D, t: 'Los libros y yo', n: 3 }, { lesson: 'my-interest-2', date: day(D, 1), t: 'Cómo vivo lo mío', n: 3 }], ms: {}, log: [] });
const ctxB = { cat, row: interests.rows.find(r => r.id === 'history'), art };

test('one stamp a class, in the order they were done; the sixth place of a week is the week\'s', () => {
  const s = B.stampsOf(A(), { cat, art });
  assert.deepStrictEqual(s.map(x => [x.ci, x.kind, x.u, x.k]), [[0, 'class', 1, 1], [1, 'class', 1, 2], [2, 'class', 1, 3], [3, 'class', 1, 4], [4, 'class', 1, 5], [5, 'week', 1, 6]]);
  assert.deepStrictEqual(s.map(x => x.d), A().classes.map(c => c.date), 'the day of each class, nothing stored');
  // Phase 5's pictures replaced the motifs drawn until then (docs/ux-bitacora.md, «Las estampillas»): the week's file.
  assert.deepStrictEqual([s[5].file, s[5].shape, s[5].alt], ['img/stamps/week-1.svg', 'class', 'un camino que llega a una bandera']);
});
/* Phase 5's rule replaced the learner's words choosing among a few drawn motifs (docs/ux-bitacora.md, «Las
   estampillas»): a catalogue topic has its own picture; a topic written for the learner and an interest row take
   their category's, with the name in type. A dog is still never drawn as a cat. */
test('every catalogue topic has its own picture; an interest row and a topic written for the learner, their category\'s with the name in type', () => {
  const s = B.stampsOf(A(), { cat, art });
  assert.deepStrictEqual([s[0].file, s[0].alt, s[0].type], ['img/stamps/pets.svg', 'un gato', null], 'her cat');
  assert.deepStrictEqual([s[4].file, s[2].file, s[2].alt, s[1].file], ['img/stamps/pets.svg', 'img/stamps/music.svg', 'un violín', 'img/stamps/office.svg']);
  const b = B.stampsOf(Bee(), ctxB);
  assert.deepStrictEqual([b[0].file, b[0].alt], ['img/stamps/reading.svg', 'un libro abierto'], 'his books');
  assert.deepStrictEqual([b[1].file, b[1].type], ['img/stamps/cat-history.svg', { name: 'Historia de la guerra', label: 'HISTORY' }], 'his history, in his own words');
  assert.strictEqual(b[1].alt, 'un reloj de arena y las palabras «Historia de la guerra»');
  // a dog is never drawn as a cat: the animals' stamp with her words
  const dog = B.stampsOf({ own: [{ t: 'pets', w: 'mi perro' }], classes: [{ lesson: 'pets-1', date: D, values: { pet: 'a dog' } }] }, { cat, art })[0];
  assert.deepStrictEqual([dog.file, dog.type], ['img/stamps/cat-animals.svg', { name: 'Mi perro', label: 'PETS' }]);
  const both = B.stampsOf({ own: [{ t: 'pets', w: 'un gato y un perro' }], classes: [{ lesson: 'pets-1', date: D }] }, { cat, art })[0];
  assert.strictEqual(both.file, 'img/stamps/pets.svg', 'a cat and a dog: the cat\'s stamp');
  // an interest row by its row's category; long words give way to the row's name
  const row = B.stampsOf({ own: [], interests: ['fishing'], classes: [{ lesson: 'my-interest-1', date: D }] }, { cat, art, row: interests.rows.find(r => r.id === 'fishing') })[0];
  assert.deepStrictEqual([row.file, row.type], ['img/stamps/cat-nature.svg', { name: 'Pesca', label: 'FISHING' }]);
  const long = B.stampsOf({ own: [{ t: 'row:history', w: 'me encanta todo lo de la segunda guerra mundial' }], classes: [{ lesson: 'my-interest-1', date: D }] }, ctxB)[0];
  assert.deepStrictEqual(long.type, { name: 'Historia', label: 'HISTORY' });
  const none = B.stampsOf({ own: [], classes: [{ lesson: 'my-interest-1', date: D }] }, { cat, art })[0];
  assert.strictEqual(none.file, 'img/stamps/my-interest.svg', 'no row: «Lo mío»\'s own stamp');
  // a topic written for the learner: its category by the sheet's rule, its name, its English from its id
  const gcat = { topics: cat.topics.concat({ id: 'gen-digital-marketing', kind: 'job', name_es: 'Marketing digital', emoji: '📣', generated: true, search_en: ['digital marketing'] }) };
  const g = B.stampsOf({ own: [], classes: [{ lesson: 'gen-digital-marketing-2', date: D }] }, { cat: gcat, art })[0];
  assert.deepStrictEqual([g.file, g.type], ['img/stamps/cat-work.svg', { name: 'Marketing digital', label: 'DIGITAL MARKETING' }]);
  // the sheet's examples (preview/bitacora/stamps.html)
  const asked = [['gen-war-history', 'Historia de la guerra', '📜', '', 'history'], ['gen-science-fiction', 'Ciencia ficción', '🚀', '', 'science'],
    ['gen-k-pop', 'K-pop', '🎤', '', 'music'], ['gen-yoga', 'Yoga', '🧘', '', 'health'], ['gen-nursing', 'Enfermería', '🩺', 'job', 'health'],
    ['gen-plumbing', 'Gasfitería', '🔧', 'job', 'home'], ['gen-news', 'Noticias', '📰', '', 'general'], ['gen-mining', 'Minería', '⛏️', 'job', 'work']];
  for (const [id, name_es, emoji, kind, k] of asked) assert.strictEqual(B.categoryOf(art, { id, name_es, emoji, kind }), k, id);
  // every catalogue topic has its picture, and its English caption for a stamp in type
  for (const t of cat.topics) assert.ok(art.topics[t.id], 'a picture for ' + t.id);
  for (const t of cat.topics) if (t.id !== 'my-interest') assert.ok(B.TOPIC_EN[t.id], 'English caption for ' + t.id);
});
/* Tester round 3, p10: the captions stay in English (the owner's decision 6, a word to learn), and the page shows the
   word's Spanish under the stamp and says the English when it is tapped: B, with no English, could not read his
   stamp's only word. A caption already in Spanish has none. */
test('a stamp\'s English caption has its Spanish and the word to say; a caption in Spanish has none', () => {
  const b = B.stampsOf(Object.assign(Bee(), { classes: Bee().classes.concat({ lesson: 'repaso-u3', date: D }, { lesson: 'minuto-u3', date: D }, { lesson: 'vuelta-u2', date: D }) }), ctxB);
  assert.deepStrictEqual(b.map(s => s.word), [{ en: 'Books', cap: 'BOOKS', es: 'libros' }, { en: 'History', cap: 'HISTORY', es: 'historia' },
    { en: 'Review', cap: 'REVIEW', es: 'repaso' }, null, null], 'his books, his history, Tu repaso; Tu minuto and «De vuelta» say theirs in Spanish');
  const row = B.stampsOf({ own: [], interests: ['fishing'], classes: [{ lesson: 'my-interest-1', date: D }] }, { cat, art, row: interests.rows.find(r => r.id === 'fishing') })[0];
  assert.deepStrictEqual(row.word, { en: 'Fishing', cap: 'FISHING', es: 'pesca' }, 'an interest row: its own Spanish, without the article');
  const gcat = { topics: cat.topics.concat({ id: 'gen-digital-marketing', kind: 'job', name_es: 'Marketing digital', generated: true }) };
  assert.deepStrictEqual(B.stampsOf({ own: [], classes: [{ lesson: 'gen-digital-marketing-2', date: D }] }, { cat: gcat, art })[0].word,
    { en: 'Digital marketing', cap: 'DIGITAL MARKETING', es: 'Marketing digital' }, 'a topic written for the learner: its name');
  const dog = B.stampsOf({ own: [{ t: 'pets', w: 'mi perro' }], classes: [{ lesson: 'pets-1', date: D, values: { pet: 'a dog' } }] }, { cat, art })[0];
  assert.deepStrictEqual(dog.word, { en: 'Pets', cap: 'PETS', es: 'mascotas' });
  assert.strictEqual(B.specialsOf(A(), { cat, art })[0].word, null, 'ME PASÓ');
  assert.deepStrictEqual(B.stampsOf({ own: [], classes: [{ lesson: 'formula1-1', date: D }] }, { cat })[0].word, { en: 'Races', cap: 'RACES', es: 'carreras' }, 'without the list too');
  // every English caption a stamp can carry has its Spanish
  const caps = Object.values(B.TOPIC_EN).concat(Object.values(art.topics).map(t => t.label_en), Object.values(art.categories).map(c => c.label_en), [art.built.repaso.label_en]);
  assert.deepStrictEqual(caps.filter(c => c && !B.GLOSS[c]), [], 'a caption without its Spanish');
});
test('without the list (it did not load), a stamp is its name in type with its English as the caption', () => {
  const u = { name: 'Pía', own: [], classes: [{ lesson: 'formula1-1', date: D, t: 'La Fórmula 1 y yo' }, { lesson: 'soccer-2', date: D, t: 'x' }, { lesson: 'pets-6', date: D }] };
  const s = B.stampsOf(u, { cat });
  // RACES, as phase 5's picture says it: a stamp carries no trademark
  assert.deepStrictEqual([s[0].motif, s[0].text, s[0].caption, s[0].icon], ['type', 'Fórmula 1', 'RACES', 'star']);
  assert.deepStrictEqual([s[1].text, s[1].caption], ['Fútbol', 'SOCCER']);
  assert.deepStrictEqual([s[2].text, s[2].caption], ['Semana 1', 'SEMANA 1']);
  for (const t of cat.topics) if (art.topics[t.id] && art.topics[t.id].label_en && t.id !== 'my-interest') assert.strictEqual(B.TOPIC_EN[t.id], art.topics[t.id].label_en, 'the caption in type is the picture\'s: ' + t.id);
  // A class is named by its week, as its pill names it (tester round 3, m2).
  assert.strictEqual(B.labelOf(s[0]), 'Estampilla de la semana 1, clase 1, La Fórmula 1 y yo, 30 de noviembre, con las palabras «Fórmula 1».');
  const g = B.stampsOf({ own: [], classes: [{ lesson: 'gen-digital-marketing-2', date: D }] }, { cat: { topics: cat.topics.concat({ id: 'gen-digital-marketing', kind: 'job', name_es: 'Marketing digital', generated: true }) } })[0];
  assert.deepStrictEqual([g.motif, g.text, g.caption, g.icon], ['type', 'Marketing digital', 'DIGITAL MARKETING', 'briefcase']);
});
test('«De vuelta» is a special stamp, Tu repaso a class stamp, Tu minuto the week\'s', () => {
  const u = { own: [], classes: [{ lesson: 'vuelta-u2', date: D, t: 'De vuelta' }, { lesson: 'repaso-u3', date: D, t: 'Tu repaso' }, { lesson: 'minuto-u3', date: D, t: 'Tu minuto' }] };
  const s = B.stampsOf(u, { cat, art });
  assert.deepStrictEqual(s.map(x => [x.kind, x.file, x.shape, x.u, x.k]),
    [['special', 'img/stamps/vuelta.svg', 'special', 2, 0], ['class', 'img/stamps/repaso.svg', 'class', 3, 3], ['week', 'img/stamps/week-3.svg', 'class', 3, 6]]);
  assert.deepStrictEqual(s.map(x => B.placeOf(x.lesson)), ['Semana 2 · De vuelta', 'Semana 3 · Tu repaso', 'Semana 3 · Tu minuto']);
});
test('a label names the class, its title, its day and its picture; before the strike it has no date', () => {
  const s = B.stampsOf(A(), { cat, art });
  // The class by its week from the first week on, as the pill and home say it (tester round 3, m2).
  assert.strictEqual(B.labelOf(s[2]), 'Estampilla de la semana 1, clase 3, Hablemos de música, 3 de diciembre, con un violín.');
  assert.strictEqual(B.labelOf(s[0], { undated: true }), 'Estampilla de la semana 1, clase 1, Mi mascota y yo, con un gato. Todavía sin fecha.');
  assert.strictEqual(B.labelOf(s[5]), 'Estampilla de tu semana 1, «Yo en un minuto», 6 de diciembre, con un camino que llega a una bandera.');
  assert.strictEqual(B.labelOf(Object.assign({}, s[2], { ed: 'r7' })), 'Estampilla de la semana 1, clase 3, Hablemos de música, edición especial, 3 de diciembre, con un violín.');
  const later = B.stampsOf({ own: [], classes: [{ lesson: 'soccer-15', date: D, t: '¿Y a ti?' }, { lesson: 'vuelta-u4', date: D }] }, { cat, art });
  // soccer has its own picture now (phase 5), no longer its name in type
  assert.strictEqual(B.labelOf(later[0]), 'Estampilla de la semana 3, clase 4, ¿Y a ti?, 30 de noviembre, con una pelota de fútbol frente a un arco.');
  assert.strictEqual(B.labelOf(later[1]), 'Estampilla especial, de vuelta, 30 de noviembre, con una puerta abierta con luz.');
  assert.strictEqual(B.labelOf(B.stampsOf(Bee(), ctxB)[1]), 'Estampilla de la semana 1, clase 2, Cómo vivo lo mío, 1 de diciembre, con un reloj de arena y las palabras «Historia de la guerra».');
  // every picture of the list has its words, after «Estampilla: »
  const all = [].concat(Object.values(art.topics), Object.values(art.built), [art.tutor], Object.values(art.moments), Object.values(art.weeks), Object.values(art.categories));
  for (const x of all) assert.ok(/^Estampilla: \S/.test(x.alt_es) && !B.pictureOf({ alt: x.alt_es.slice(12) }).startsWith('Estampilla'), x.file);
});
test('the line a class leaves: a lesson\'s is its phrase (the page picks it); a week, «De vuelta» and Tu repaso say theirs', () => {
  assert.strictEqual(B.lineOf('pets-1'), '');
  assert.strictEqual(B.lineOf('pets-6'), 'Ya puedo hablar un minuto de mí, en inglés.');
  assert.strictEqual(B.lineOf('cooking-12'), 'Ya puedo contar mi semana en inglés.');
  assert.strictEqual(B.lineOf('minuto-u10'), 'Ya puedo decir cómo me siento, qué me duele y qué pienso.');
  assert.strictEqual(B.lineOf('vuelta-u1'), 'Volví, y mis frases siguen aquí.');
  assert.strictEqual(B.lineOf('repaso-u5'), 'Repasé mis frases de la semana.');
  for (let u = 1; u <= L.LAST_UNIT; u++) assert.ok(B.WEEK_CAN[u] && !/\b(tu|te|tus)\b/.test(B.WEEK_CAN[u]), 'week ' + u + ' in the learner\'s own voice');
});
test('a day\'s marks: the English of the day besides its classes, never a mark for a day without', () => {
  const a = A();
  assert.deepStrictEqual(B.marksOf(a, day(D, 3)).map(m => m.text), ['un video o una serie (entendí algo)']);
  assert.deepStrictEqual(B.marksOf(a, day(D, 5)).map(m => [m.icon, m.text]), [['music', 'una canción (entendí mucho)']]);
  assert.deepStrictEqual(B.marksOf(a, day(D, 2)), [], 'a day without English leaves nothing');
});
test('the days in words', () => {
  assert.deepStrictEqual([B.longDay(D), B.dayMonth(D), B.shortDay(D), B.pmDay(D), B.pmYear(D), B.weekday('2026-12-06')], ['lunes 30 de noviembre', '30 de noviembre', 'lunes 30 nov', '30 NOV', '2026', 'domingo']);
  assert.strictEqual(B.tiltOf({ seed: 1 }), B.tiltOf({ seed: 1 }), 'a steady tilt');
  for (let s = 0; s < 40; s++) assert.ok(Math.abs(B.tiltOf({ seed: s })) <= 4);
});
test('the special stamps: the first talk with the tutor and each moment lived, on their days; no tiers, no count', () => {
  const a = A(), s = B.specialsOf(a, { art });
  // phase 5's pictures: the tutor's and each moment's own file (docs/ux-bitacora.md, «Las estampillas»)
  assert.deepStrictEqual(s.map(x => [x.sp, x.ms || '', x.file, x.shape, x.d, x.u]),
    [['tutor', '', 'img/stamps/tutor.svg', 'special', day(D, 1), 1], ['ms', 'caught_word', 'img/stamps/ms-caught_word.svg', 'special', day(D, 4), 1]]);
  assert.strictEqual(B.labelOf(s[0]), 'Estampilla especial, tu primera conversación con tu profe, 1 de diciembre, con dos globos de conversación.');
  assert.strictEqual(B.labelOf(s[1]), 'Estampilla especial, reconocí una palabra mía en una canción o un video, 4 de diciembre, con un disco de vinilo.');
  assert.strictEqual(s[1].w, 'en una serie dijeron «cats»', 'the learner\'s own words stay with it');
  // every moment has its picture: the animal's keepsake of it, drawn as a stamp
  for (const m of L.MILESTONES) assert.ok(art.moments[m.id] && art.moments[m.id].file, m.id);
  // without the list, its name in type
  assert.deepStrictEqual(B.specialsOf(a).map(x => [x.motif, x.text, x.caption]), [['type', 'Mi profe', 'MI PROFE'], ['type', 'Me pasó', 'ME PASÓ']]);
  // the old keepsakes of a profile from before: every moment and the tutor, nothing dropped
  const old = { classes: [{ lesson: 'formula1-1', date: '2026-11-18', self: { how: 'ok' } }], ms: { read_it: { d: '2026-11-20', w: 'En el metro' }, laughed: { d: '2026-11-28' } } };
  assert.deepStrictEqual(B.specialsOf(old).map(x => x.what), ['tu primera conversación con tu profe', 'entendí un letrero o un botón sin traducir', 'me reí de un chiste sin intentarlo']);
  assert.deepStrictEqual(B.specialsOf({ classes: [], ms: {} }), []);
});
test('a day belongs to the week of its last class: a moment between two weeks goes with the week before', () => {
  const u = { classes: [{ lesson: 'pets-5', date: D }, { lesson: 'pets-6', date: day(D, 2) }, { lesson: 'pets-7', date: day(D, 5) }] };
  assert.deepStrictEqual([day(D, -3), D, day(D, 3), day(D, 5), day(D, 9)].map(x => B.weekOfDay(u, x)), [1, 1, 1, 2, 2]);
  assert.strictEqual(B.weekOfDay({ classes: [] }, D), 1);
});
test('a profile without classes, or with a broken entry, has no stamps and breaks nothing', () => {
  assert.deepStrictEqual(B.stampsOf({ classes: [] }, { cat }), []);
  assert.deepStrictEqual(B.stampsOf({ classes: [null, { lesson: 'pets-1' }, { date: D }] }, { cat }), []);
});

/* ---------- Sorpresas ---------- */
const T0 = '2026-12-10';
// A learner whose classes run one a day from `start` (as the class would tell, every one after a behaviour of its own).
function learner(start, n, name) {
  const ids = ['pets-1', 'pets-2', 'pets-3', 'pets-4', 'pets-5', 'pets-6', 'pets-7', 'pets-8', 'pets-9', 'pets-10', 'pets-11', 'pets-12',
    'soccer-13', 'soccer-14', 'repaso-u3', 'soccer-15', 'soccer-16', 'minuto-u3', 'soccer-17', 'soccer-18', 'repaso-u4', 'soccer-19', 'soccer-20', 'minuto-u4'];
  return { name: name || 'X', classes: ids.slice(0, n).map((lesson, i) => ({ lesson, date: day(start, i) })), ms: {}, log: [], ph: {} };
}
const CARDS = { pets: [{ l: [['a', 'b'], ['c', 'd']] }, { l: [['e', 'f'], ['g', 'h']] }], soccer: [{ l: [['i', 'j'], ['k', 'l']] }], 'row:history': [{ l: [['m', 'n'], ['o', 'p']] }] };
// Every class of a learner decided as it ended, in order (what js/player.js keeps as c.ed). The behaviour the tests
// give a class is rm, «Recuerda» said from memory (it was cl, every phrase said without hearing it again, until tester
// round 3, m4: that rewarded not listening).
function decideAll(u, did, cards) { u.classes.forEach((c, ci) => { delete c.ed; const e = B.surpriseFor(u, ci, did, c.date, cards, null); if (e) c.ed = e; }); return u; }
test('an edition comes only after a learning behaviour, one at most, never on the first class; the same every time', () => {
  const u = learner(T0, 3);
  assert.strictEqual(B.surpriseFor(u, 2, {}, u.classes[2].date, null, null), '', 'no behaviour, no edition (and no postcards to give)');
  const did = { r7: { k: 'pets-1.p1' }, fr: { k: 'pets-2.p2' } };
  const a = B.surpriseFor(u, 2, did, u.classes[2].date, null, null);
  assert.strictEqual(a, B.surpriseFor(u, 2, did, u.classes[2].date, null, null), 'seeded: a reload never draws again');
  assert.ok(a === '' || a === 'r7:pets-1.p1', 'one kind, the one that says most about learning: ' + a);
  for (let s = 0; s < 50; s++) assert.strictEqual(B.surpriseFor(learner(T0, 1, 'L' + s), 0, did, T0, CARDS, null), '', 'the first stamp is the plain one');
  // the seed is the learner and the class, never the day: the same path on another day decides the same
  for (let s = 0; s < 30; s++) { const x = learner(T0, 8, 'N' + s), y = learner(day(T0, 40), 8, 'N' + s);
    assert.deepStrictEqual(decideAll(x, { rm: {} }, CARDS).classes.map(c => c.ed || ''), decideAll(y, { rm: {} }, CARDS).classes.map(c => c.ed || '')); }
});
test('weeks 1 and 2: three classes in four that follow a behaviour; from week 3, about one in four', () => {
  const early = [0, 0], later = [0, 0];
  for (let s = 0; s < 400; s++) {
    const u = learner(T0, 24, 'S' + s);
    u.classes.forEach((c, ci) => {
      const w = L.whereOf(c.lesson);
      if (!ci || w.k === 6 || w.b) return;   // the first class has none; the week's last class has its own rule
      const got = !!B.editionOf({ ed: B.surpriseFor(u, ci, { rm: {} }, c.date, null, null) });
      if (w.u <= 2) { early[0]++; if (got) early[1]++; } else { later[0]++; if (got) later[1]++; }
    });
  }
  const r1 = early[1] / early[0], r2 = later[1] / later[0];
  assert.ok(r1 > 0.7 && r1 < 0.8, 'weeks 1-2: ' + r1.toFixed(3));
  assert.ok(r2 > 0.2 && r2 < 0.3, 'from week 3: ' + r2.toFixed(3));
});
test('at least one a week: the week\'s last class gets one whenever a behaviour happened and none came that week', () => {
  for (let s = 0; s < 60; s++) {
    const u = learner(T0, 18, 'W' + s);
    for (const ci of [5, 11, 17]) {   // pets-6, pets-12, minuto-u3
      u.classes.forEach(c => { delete c.ed; });
      assert.ok(B.surpriseFor(u, ci, { fr: { k: 'pets-1.p1' } }, u.classes[ci].date, null, null).startsWith('fr'), 'the week ends with one: ' + u.classes[ci].lesson);
    }
    // one that came earlier in the week: the last class follows the schedule like the others
    const v = decideAll(learner(T0, 6, 'W' + s), { rm: {} }, null);
    assert.ok(v.classes.some(c => B.editionOf(c)), 'week 1 had its edition');
  }
});
test('the behaviours the profile tells: a moment or the English of a day, a talk with the tutor, a return after days away', () => {
  const u = learner(T0, 3);
  u.classes[1].self = { how: 'bien' };
  assert.deepStrictEqual(Object.keys(B.behavioursOf(u, 2, u.classes[2].date)), ['tu']);
  u.ms.said_it = { d: u.classes[1].date };
  assert.deepStrictEqual(Object.keys(B.behavioursOf(u, 2, u.classes[2].date)), ['tu'], 'a moment on the day of the class before is that class\'s');
  u.ms.said_it = { d: u.classes[2].date };
  assert.deepStrictEqual(Object.keys(B.behavioursOf(u, 2, u.classes[2].date)).sort(), ['mo', 'tu']);
  u.classes[2].date = day(u.classes[1].date, 4);
  assert.ok('bk' in B.behavioursOf(u, 2, u.classes[2].date), 'back after three days or more');
  u.log.push({ d: u.classes[0].date, w: 'song', u: 1 });
  assert.ok(!('mo' in B.behavioursOf(u, 1, u.classes[1].date)), 'the English of a day before the last class is not counted again');
  assert.deepStrictEqual(B.behavioursOf(learner(T0, 2), 1, day(T0, 1)), {}, 'opening the app is no behaviour');
});
test('a moment or a song noted after a class, on its day, is the next class\'s (logic tester, L-5)', () => {
  const u = learner(T0, 3), prev = u.classes[1], d = prev.date;
  prev.at = Date.UTC(2026, 11, 8, 15, 0);   // the class before ended at 12:00 in Santiago
  u.ms.said_it = { d, at: prev.at + 3600e3 };   // noted an hour later, the same day
  assert.ok('mo' in B.behavioursOf(u, 2, u.classes[2].date), 'after that class ended: since then');
  u.ms.said_it = { d, at: prev.at - 3600e3 };
  assert.ok(!('mo' in B.behavioursOf(u, 2, u.classes[2].date)), 'before it ended: that class\'s');
  u.ms.said_it = { d };
  assert.ok(!('mo' in B.behavioursOf(u, 2, u.classes[2].date)), 'one kept before the time was: as before');
  delete u.ms.said_it;
  u.log.push({ d, w: 'song', u: 1, at: prev.at + 60e3 });
  assert.ok('mo' in B.behavioursOf(u, 2, u.classes[2].date), 'a song heard after it, the same day');
  delete prev.at;
  assert.ok(!('mo' in B.behavioursOf(u, 2, u.classes[2].date)), 'a class kept before the time was: as before');
  // the logic: the two-tap log keeps the time it is given
  const L = require('../js/logic.js'), v = L.newProfile();
  L.addLog(v, d, 'song', 1, 1765206000000); L.addLog(v, d, 'lesson');
  assert.deepStrictEqual(v.log, [{ d, w: 'song', u: 1, at: 1765206000000 }, { d, w: 'lesson' }]);
});
test('the edition is kept as two letters and the recalled phrase, and read back with its line', () => {
  const u = learner(T0, 2);
  u.ph['pets-1.p1'] = [day(T0, -20), 4, T0, 1];
  u.classes[1].ed = 'r7:pets-1.p1';
  assert.deepStrictEqual(B.editionOf(u.classes[1]), { kind: 'r7', k: 'pets-1.p1' });
  assert.strictEqual(B.editionLine(u, u.classes[1], k => (k === 'pets-1.p1' ? 'I love cats.' : '')), 'Te acordaste de «I love cats.», que aprendiste hace 21 días.');
  u.ph['pets-1.p1'][0] = day(T0, 0);
  assert.strictEqual(B.editionLine(Object.assign({}, u, { classes: [u.classes[0], Object.assign({}, u.classes[1], { ed: 'fr:pets-1.p1' })] }), { lesson: 'pets-2', date: day(T0, 1), ed: 'fr:pets-1.p1' }, () => 'I love cats.'),
    'Te acordaste de «I love cats.», de ayer.');
  u.classes[1].ed = 'rm';
  assert.strictEqual(B.editionLine(u, u.classes[1]), 'Dijiste de memoria todas las frases de «Recuerda».');
  // «Una clase de corrido» (cl) rewarded not hearing a phrase again; no new class gets it (tester round 3, m4). A class
  // that got it keeps its stamp, and its line says nothing of listening.
  u.classes[1].ed = 'cl';
  assert.deepStrictEqual(B.editionOf(u.classes[1]), { kind: 'cl', k: '' });
  assert.strictEqual(B.editionLine(u, u.classes[1]), 'Dijiste todas las frases de esta clase.');
  assert.ok(!B.ED_ORDER.includes('cl') && B.ED_ORDER.includes('rm') && B.ED_ORDER.length === 6);
  assert.strictEqual(B.surpriseFor(learner(T0, 3, 'C'), 2, { cl: {} }, day(T0, 2), null, null), '', 'not listening again is no behaviour');
  for (const k of Object.keys(B.ED)) assert.ok(!/escuch/.test(B.ED[k].name + B.ED[k].hint + B.ED[k].line({})), k + ': nothing says to listen less');
  assert.strictEqual(B.editionOf({}), null);
  assert.strictEqual(B.editionOf({ ed: 'pc' }), null, 'a postcard is no edition');
  const s = B.stampsOf(u, { cat });
  assert.deepStrictEqual([s[0].ed, s[1].ed], ['', 'cl'], 'the stamp is drawn as its edition');
  u.classes[1].ed = 'pc';
  assert.strictEqual(B.stampsOf(u, { cat })[1].ed, '');
  for (const k of B.ED_ORDER) { const t = (B.ED[k].name + ' ' + B.ED[k].hint).toLowerCase(); for (const w of ['gana', 'premio', 'colección', 'puntos', 'desbloque']) assert.ok(!t.includes(w), k + ': ' + w); assert.ok(B.ED[k].hint.startsWith('Aparece')); }
});
test('postcards: about one class in five of a topic that has some, never with an edition, its topic\'s cards in turn', () => {
  let all = 0, with_ = 0;
  for (let s = 0; s < 300; s++) {
    const u = decideAll(learner(T0, 24, 'P' + s), {}, CARDS);   // no behaviour: no edition, only postcards
    u.classes.forEach((c, ci) => {
      const w = L.whereOf(c.lesson), pc = B.postcardFor(u, ci, CARDS, null);
      if (!ci || w.k === 6 || w.b) { assert.strictEqual(pc, null, 'none on the first class, a week\'s review, Tu repaso: ' + c.lesson); return; }
      assert.strictEqual(!!pc, c.ed === 'pc');
      // once given, a card never comes again: a topic whose cards were all given brings none (tester army, A-10). The
      // rate is the draw's: the classes after the learner's first postcard (the next test) whose topic had one left.
      const t = L.lessonParts(c.lesson).topic, given = u.classes.slice(0, ci).filter(x => x.ed === 'pc' && L.lessonParts(x.lesson).topic === t).length;
      if (given >= (CARDS[t] || []).length) { assert.strictEqual(pc, null, 'every card of ' + t + ' given: none'); return; }
      if (ci <= u.classes.findIndex(x => x.ed === 'pc')) return;
      all++; if (pc) with_++;
    });
    // in turn, each once: the pets ones are its two cards, soccer's its one; then none (no categories in these cards)
    const got = u.classes.map((c, ci) => [c.lesson, B.postcardFor(u, ci, CARDS, null)]).filter(x => x[1]);
    got.filter(x => /^pets-/.test(x[0])).forEach((x, i) => assert.ok(x[1].topic === 'pets' && x[1].card === CARDS.pets[i], JSON.stringify(x)));
    got.filter(x => /^soccer-/.test(x[0])).forEach((x, i) => assert.ok(x[1].topic === 'soccer' && x[1].card === CARDS.soccer[i], JSON.stringify(x)));
    assert.strictEqual(new Set(got.map(x => x[1].card)).size, got.length, 'never a card twice');
  }
  assert.ok(with_ / all > 0.15 && with_ / all < 0.25, 'about one in five: ' + (with_ / all).toFixed(3));
  // with behaviours, a class has an edition or a postcard, never both
  for (let s = 0; s < 100; s++) decideAll(learner(T0, 24, 'Q' + s), { rm: {} }, CARDS).classes.forEach((c, ci, cs) => assert.ok(!(B.editionOf(c) && B.postcardFor({ classes: cs }, ci, CARDS, null))));
  // a «Lo mío» class takes its interest row's cards; without a row, or a topic without cards, none
  const m = { name: 'M', classes: [{ lesson: 'pets-1', date: T0 }].concat(Array.from({ length: 30 }, (x, i) => ({ lesson: 'my-interest-' + (i + 2), date: day(T0, i + 1) }))) };
  m.classes.forEach((c, ci) => { const e = B.surpriseFor(m, ci, {}, c.date, CARDS, { id: 'history' }); if (e) c.ed = e; });
  const mine = m.classes.map((c, ci) => B.postcardFor(m, ci, CARDS, { id: 'history' })).filter(Boolean);
  assert.ok(mine.length && mine.every(x => x.topic === 'row:history'), JSON.stringify(mine));
  assert.ok(m.classes.every((c, ci) => !B.surpriseFor(m, ci, {}, c.date, CARDS, null)), 'no row, no card');
  assert.ok(learner(T0, 12).classes.every((c, ci, cs) => B.surpriseFor({ name: 'X', classes: cs }, ci, {}, c.date, {}, null) === ''), 'no postcards for the topic, no postcard');
});
/* The learner's first postcard comes early (tester round 4, m6, the owner's decision): the first class from class 3 on
   that brings no edition, of a topic that has cards, brings one if none came yet; then one class in five, as before.
   Never on the first class, Tu repaso, «De vuelta» or a week's review, never with an edition; read from the classes kept. */
test('a first postcard by the first class from class 3 on that brings no edition; then one in five', () => {
  let early = 0, later = [0, 0];
  for (let s = 0; s < 300; s++) {
    const u = decideAll(learner(T0, 24, 'F' + s), { rm: {} }, CARDS);   // an engaged learner: a behaviour in every class
    const open = u.classes.findIndex((c, ci) => ci >= 2 && !B.editionOf(c) && B.kindOf(c.lesson) === 'class' && !L.builtOf(c.lesson));
    const first = u.classes.findIndex(c => c.ed === 'pc');
    if (open >= 0) assert.ok(first >= 0 && first <= open, `S${s}: the first class without an edition from class 3 on brings one (${open}, ${first})`);
    if (first >= 0 && first < 12) early++;
    u.classes.forEach((c, ci) => { if (ci <= first || B.editionOf(c) || B.kindOf(c.lesson) !== 'class' || L.builtOf(c.lesson)) return; later[0]++; if (c.ed === 'pc') later[1]++; });
    assert.ok(!B.editionOf(u.classes[0]) && u.classes[0].ed !== 'pc', 'nothing on the first class');
    assert.deepStrictEqual(decideAll(learner(T0, 24, 'F' + s), { rm: {} }, CARDS).classes.map(c => c.ed || ''), u.classes.map(c => c.ed || ''), 'the same every time');
  }
  assert.ok(early / 300 > 0.85, 'most engaged learners see a postcard in their first two weeks: ' + early);
  assert.ok(later[1] / later[0] > 0.12 && later[1] / later[0] < 0.28, 'after the first, about one in five: ' + (later[1] / later[0]).toFixed(3));
  // a learner who already had one gets no other for being early; a class 2 never gets one but by the draw
  const u = learner(T0, 4, 'G');
  u.classes[1].ed = 'pc';
  const v = learner(T0, 4, 'G');
  for (const ci of [2, 3]) assert.strictEqual(B.surpriseFor(u, ci, {}, u.classes[ci].date, CARDS, null), B.roll('pc', u, u.classes[ci].lesson) < 0.2 ? 'pc' : '', 'after the first: the draw');
  assert.strictEqual(B.surpriseFor(v, 2, {}, v.classes[2].date, CARDS, null), 'pc', 'class 3, none yet: its postcard');
  assert.strictEqual(B.surpriseFor(v, 2, {}, v.classes[2].date, {}, null), '', 'a topic without cards waits for one that has them');
  const r = { name: 'R', classes: [{ lesson: 'pets-1', date: T0 }, { lesson: 'pets-2', date: day(T0, 1) }, { lesson: 'repaso-u3', date: day(T0, 2) }, { lesson: 'vuelta-u3', date: day(T0, 3) }, { lesson: 'pets-6', date: day(T0, 4) }] };
  for (const ci of [2, 3, 4]) assert.strictEqual(B.surpriseFor(r, ci, {}, r.classes[ci].date, CARDS, null), '', 'never on Tu repaso, «De vuelta» or a week\'s review: ' + r.classes[ci].lesson);
});
/* Among the behaviours of a class, one whose edition the learner has not had yet comes first (tester round 4, m3: a
   learner who remembers anything had r7, rm or fr nearly every class, so «Inglés de verdad», «Conversaste con tu profe»
   and «De vuelta a tus frases» never came). */
test('the edition names first a behaviour the learner has no edition of yet', () => {
  const u = learner(T0, 12, 'M');
  u.classes[1].ed = 'fr:pets-1.p1';
  u.ms.said_it = { d: u.classes[11].date };   // a moment on the day of the week's last class, before it ended
  const did = { fr: { k: 'pets-2.p1' } };
  assert.ok('mo' in B.behavioursOf(u, 11, u.classes[11].date));
  assert.strictEqual(B.surpriseFor(u, 11, did, u.classes[11].date, null, null), 'mo', 'the week\'s last class: «Inglés de verdad», not a second «Me acordé»');
  u.classes[5].ed = 'mo';
  assert.strictEqual(B.surpriseFor(u, 11, did, u.classes[11].date, null, null), 'fr:pets-2.p1', 'both had: the order');
  // week 3: a talk with the tutor after the class before, and a recall of a kind had already
  const v = learner(T0, 13, 'M');
  v.classes[1].ed = 'r7:pets-1.p1'; v.classes[11].self = { how: 'bien' };
  assert.strictEqual(B.surpriseFor(v, 12, { r7: { k: 'pets-3.p1' } }, v.classes[12].date, null, null), B.roll('ed', v, 'soccer-13') < 0.25 ? 'tu' : '', '«Conversaste con tu profe» first');
  // over many learners who remember every class and talk now and then, every kind they lived comes
  const seen = new Set();
  for (let s = 0; s < 200; s++) {
    const w = learner(T0, 24, 'K' + s);
    w.classes.forEach((c, ci) => { if (ci % 4 === 1) c.self = { how: 'bien' }; if (ci % 5 === 2) w.ms['m' + ci] = { d: c.date }; });
    w.classes.forEach((c, ci) => { delete c.ed; const e = B.surpriseFor(w, ci, { fr: { k: 'pets-1.p1' } }, c.date, null, null); if (e) c.ed = e; });
    w.classes.forEach(c => { const e = B.editionOf(c); if (e) seen.add(e.kind); });
  }
  assert.deepStrictEqual([...seen].sort(), ['fr', 'mo', 'tu'], 'a moment and a talk come too, not only «Me acordé»');
});
test('a class from before the surprises has none: its page stays as it was', () => {
  const u = learner('2026-11-20', 6);   // classes kept with no decision on them
  assert.ok(u.classes.every((c, ci) => !B.editionOf(c) && B.postcardFor(u, ci, CARDS, null) === null));
  assert.ok(B.stampsOf(u, { cat }).every(s => !s.ed));
});

/* A topic with no postcards of its own takes its category's (content/postcards.json, categories): a topic written
   for the learner (gen-*, docs/lesson-generator.md) by its stamp's category (categoryOf), a «Lo mío» class by its
   interest row's (stamps.json, rows). The category's cards go in turn across all its topics. */
const PC = require('../content/postcards.json');
const GEN = { id: 'gen-war-history', name_es: 'Historia de la guerra', name_en: 'War history', keywords: ['guerra', 'segunda guerra mundial'], emoji: '📜',
  kind: 'hobby', path: 'content/generated/gen-war-history/', sessions: 3, generated: true };
const ctxGen = { cat: { topics: cat.topics.concat([GEN]) }, art };
// B (a neutral persona) after his first class: n classes of his generated topic, one a day, each decided as it ended.
function genLearner(n, name, topic) {
  const u = { name: name || 'Hernán', interests: ['history'], classes: [{ lesson: 'reading-1', date: T0 }]
    .concat(Array.from({ length: n }, (x, i) => ({ lesson: (topic || GEN.id) + '-' + (i + 1), date: day(T0, i + 1) }))), ms: {}, log: [], ph: {} };
  u.classes.forEach((c, ci) => { const e = B.surpriseFor(u, ci, {}, c.date, PC, null, ctxGen); if (e) c.ed = e; });
  return u;
}
test('a generated history topic gets the history cards, in turn; without the stamps\' list it keeps to its own (none)', () => {
  assert.strictEqual(B.categoryOf(art, GEN), 'history', 'the stamp of his war history is a history stamp');
  assert.deepStrictEqual(B.cardsOf(GEN.id, PC, ctxGen), { key: 'cat:history', list: PC.categories.history });
  let seen = 0;
  for (let s = 0; s < 40; s++) {
    const u = genLearner(24, 'G' + s), got = u.classes.map((c, ci) => B.postcardFor(u, ci, PC, null, ctxGen)).filter(Boolean);
    assert.ok(u.classes.every((c, ci) => !!B.postcardFor(u, ci, PC, null, ctxGen) === (c.ed === 'pc')), 'a postcard exactly where one was kept');
    got.forEach((x, i) => assert.ok(x.topic === GEN.id && x.card === PC.categories.history[i % PC.categories.history.length], JSON.stringify(x)));
    seen += got.length;
  }
  assert.ok(seen > 40, 'about one class in five brings one: ' + seen);
  // without the catalogue entry or the stamps' list nothing is decided, and nothing is shown
  assert.strictEqual(B.cardsOf(GEN.id, PC, { cat, art }), null, 'a generated topic the catalogue does not know');
  assert.strictEqual(B.cardsOf(GEN.id, PC, { cat: ctxGen.cat }), null, 'no stamps, no category');
  assert.strictEqual(B.cardsOf(GEN.id, PC.topics, ctxGen), null, 'the topics alone have no categories');
  assert.ok(genLearner(24, 'H').classes.some(c => c.ed === 'pc') && genLearner(24, 'H').classes.every((c, ci, cs) => B.postcardFor({ classes: cs }, ci, PC, null, { cat, art }) === null));
});
test('a «Lo mío» class takes its row\'s cards, else its row\'s category\'s; two topics of one category share its turn', () => {
  const lomio = id => ({ name: 'M', interests: [id], classes: [{ lesson: 'pets-1', date: T0 }].concat(Array.from({ length: 30 }, (x, i) => ({ lesson: 'my-interest-' + (i + 2), date: day(T0, i + 1) }))) });
  // history has its own cards; archaeology (a history row) and cats (an animals row) take their category's
  // history's own come first, then its category's (tester army, A-10: the third card was the first again); each once
  for (const [id, want] of [['history', PC.topics['row:history'].concat(PC.categories.history)], ['archaeology', PC.categories.history], ['cats', PC.categories.animals], ['chess', PC.categories.general]]) {
    const m = lomio(id), row = interests.rows.find(r => r.id === id);
    m.classes.forEach((c, ci) => { const e = B.surpriseFor(m, ci, {}, c.date, PC, row, { cat, art }); if (e) c.ed = e; });
    const got = m.classes.map((c, ci) => B.postcardFor(m, ci, PC, row, { cat, art })).filter(Boolean);
    assert.ok(got.length && got.length <= want.length, id + ': ' + got.length);
    got.forEach((x, i) => assert.ok(x.topic === 'row:' + id && x.card === want[i], id + ': ' + JSON.stringify(x)));
  }
  // a generated history topic and a «Lo mío» archaeology class: the history cards go on in turn across both
  const u = { name: 'B', interests: ['archaeology'], classes: [{ lesson: 'reading-1', date: T0, ed: '' }, { lesson: GEN.id + '-1', date: day(T0, 1), ed: 'pc' },
    { lesson: 'my-interest-2', date: day(T0, 2), ed: 'pc' }, { lesson: GEN.id + '-3', date: day(T0, 3), ed: 'pc' }, { lesson: 'reading-4', date: day(T0, 4), ed: 'pc' }] };
  const row = interests.rows.find(r => r.id === 'archaeology'), H = PC.categories.history;
  assert.deepStrictEqual(u.classes.map((c, ci) => (B.postcardFor(u, ci, PC, row, ctxGen) || {}).card), [undefined, H[0], H[1], H[2], PC.topics.reading[0]]);
});
test('the kept decision stays: a catalogue topic\'s cards come as before, and a class that kept none gets none', () => {
  // the same profile read with the topics alone (before the categories) and with the whole file shows the same cards
  for (let s = 0; s < 60; s++) {
    const u = decideAll(learner(T0, 24, 'K' + s), {}, PC.topics), ctx = { cat, art };
    assert.deepStrictEqual(u.classes.map((c, ci) => B.postcardFor(u, ci, PC.topics, null)), u.classes.map((c, ci) => B.postcardFor(u, ci, PC, null, ctx)));
    // and decides the same while a topic's own cards last; once they were all given, the topics alone have none to
    // give, and the whole file goes on with its category's (tester army, A-10)
    u.classes.forEach((c, ci) => {
      const a = B.surpriseFor(u, ci, {}, c.date, PC.topics, null), b = B.surpriseFor(u, ci, {}, c.date, PC, null, ctx);
      if (a === b) return;
      const t = L.lessonParts(c.lesson).topic, given = u.classes.slice(0, ci).filter(x => x.ed === 'pc' && L.lessonParts(x.lesson).topic === t).length;
      assert.ok(a === '' && b === 'pc' && given >= PC.topics[t].length, `${c.lesson}: ${a} / ${b} after ${given} of its own`);
    });
  }
  // a generated topic's class that ended before its category had cards kept nothing: it stays without one
  const u = genLearner(12, 'Z');
  u.classes.forEach(c => { if (c.ed === 'pc') c.ed = ''; });
  assert.ok(u.classes.every((c, ci) => B.postcardFor(u, ci, PC, null, ctxGen) === null));
});
/* A card is never given twice (tester army, A-10): every topic has two of its own, and the third came again as new
   (500 learners on one topic: 48 % had a repeat within six weeks, 93 % within twelve). The topic's own come first,
   then its category's, then none; a profile that kept a postcard when every card had been given shows none. */
test('a postcard is never one given before: the topic\'s own, then its category\'s, then none', () => {
  const TOPICS = ['data-science', 'programming', 'office', 'music', 'pets', 'cooking', 'travel', 'reading'], ctx = { cat, art };
  let given = 0, after = 0;
  for (let i = 0; i < 200; i++) {
    const topic = TOPICS[i % TOPICS.length], u = { name: 'R' + i, classes: [], ms: {}, log: [], interests: [], ph: {} };
    let d = T0;
    for (let w = 1; w <= 12; w++) for (const st of L.unitSteps(w)) {
      const id = st.b ? st.id : (st.n > 12 && L.strandOf(st.n) === 'life' ? 'daily-life' : topic) + '-' + st.n;
      u.classes.push({ lesson: id, date: d });
      const ed = B.surpriseFor(u, u.classes.length - 1, st.b ? {} : { fr: { k: 'x.p1' } }, d, PC, null, ctx);
      if (ed) u.classes[u.classes.length - 1].ed = ed;
      d = day(d, 1);
    }
    const got = u.classes.map((c, ci) => B.postcardFor(u, ci, PC, null, ctx));
    assert.ok(u.classes.every((c, ci) => !!got[ci] === (c.ed === 'pc')), 'a postcard exactly where one was kept');
    const words = got.filter(Boolean).map(x => JSON.stringify(x.card.l));
    assert.strictEqual(new Set(words).size, words.length, `${u.name} (${topic}): a card twice`);
    const mine = got.filter(x => x && x.topic === topic).map(x => x.card), own = PC.topics[topic], cat2 = PC.categories[B.CARDS_AFTER[topic]];
    mine.forEach((card, k) => assert.strictEqual(card, k < own.length ? own[k] : cat2[k - own.length], `${topic}: its own first, then its category's`));
    given += words.length; after += Math.max(0, mine.length - own.length);
  }
  assert.ok(given / 200 > 4, 'postcards still come over twelve weeks: ' + (given / 200).toFixed(1) + ' a learner');
  assert.ok(after > 0, 'a topic goes on with its category\'s cards');
  for (const t of Object.keys(B.CARDS_AFTER)) assert.ok(PC.topics[t] && (PC.categories[B.CARDS_AFTER[t]] || []).length, t + ': its own cards and its category\'s');
  assert.deepStrictEqual(Object.keys(B.CARDS_AFTER).sort(), cat.topics.map(t => t.id).filter(id => id !== 'my-interest').sort(), 'every catalogue topic has its category');
  // a profile from before the rule: a third pets postcard was kept; it shows none, never the first card again
  const old = { name: 'V', classes: ['pets-1', 'pets-2', 'pets-3', 'pets-4', 'pets-5'].map((lesson, k) => ({ lesson, date: day(T0, k), ed: k ? 'pc' : '' })) };
  const shown = old.classes.map((c, ci) => (B.postcardFor(old, ci, PC.topics, null) || {}).card);
  assert.deepStrictEqual(shown, [undefined, PC.topics.pets[0], PC.topics.pets[1], undefined, undefined]);
  assert.deepStrictEqual(old.classes.map((c, ci) => (B.postcardFor(old, ci, PC, null, { cat, art }) || {}).card),
    [undefined, PC.topics.pets[0], PC.topics.pets[1], PC.categories.animals[0], PC.categories.animals[1]], 'with the categories: the animals\' cards');
});
// The copy rules a postcard follows: the page's banned words (keepsakes are never prizes, tests/live/helpers.js), the
// validator's Spanish (tools/content_check/limits.py, ES_BANNED), the audio's limits (tools/audio/sentences.js).
const COPY_BANNED = ['desbloque', 'bloquead', 'premio', 'gana', 'faltan', 'te falta', 'racha', 'puntos', 'colección', ' de 11', 'de 6', '1/6', 'próximo recuerdo'];
const ES_BANNED = ['vosotros', 'vosotras', 'vuestro', 'vuestra', 'vuestros', 'vuestras', 'ordenador', 'coche', 'movil', 'zumo', 'patata', 'aparcar', 'vale',
  'habeis', 'teneis', 'sois', 'podeis', 'quereis', 'usted', 'espana'];
test('the postcards of content/postcards.json: two lines each, English with its Spanish, for every catalogue topic and category', () => {
  for (const t of cat.topics) if (t.id !== 'my-interest') assert.ok((PC.topics[t.id] || []).length >= 2, 'postcards for ' + t.id);
  // every stamp category has some, and more for the categories of the two learners' interests (docs/ux-two-learners.md)
  assert.deepStrictEqual(Object.keys(PC.categories), art.order, 'one list per stamp category, in their order');
  for (const k of art.order) assert.ok(PC.categories[k].length >= (['history', 'science', 'animals', 'music', 'work', 'tech'].includes(k) ? 4 : 3), 'postcards for ' + k);
  const seen = new Set(), plain = s => L.stripAccents(s.toLowerCase());
  for (const [group, lists] of [['topics', PC.topics], ['categories', PC.categories]]) for (const [t, list] of Object.entries(lists)) for (const c of list) {
    assert.ok(Array.isArray(c.l) && c.l.length === 2 && c.l.every(x => x.length === 2 && x[0].trim() && x[1].trim()), t + ': ' + JSON.stringify(c));
    for (const [en, es] of c.l) {
      assert.ok(!seen.has(en), 'the same line twice: ' + en); seen.add(en);
      assert.ok(en.length <= 90 && !/[{}[\]_]/.test(en + es), 'short, and voiced as it is: ' + en);
      assert.ok(/[.!?»]$/.test(en) && /[.!?»]$/.test(es), 'a whole sentence: ' + en + ' / ' + es);
      const outside = es.replace(/«[^«»]*»/g, '');
      assert.ok(outside.split('?').length === outside.split('¿').length && outside.split('!').length === outside.split('¡').length, 'Spanish opens its questions: ' + es);
      for (const w of COPY_BANNED) assert.ok(!(en + ' ' + es).toLowerCase().includes(w), `«${w}»: ${en} / ${es}`);
      for (const w of ES_BANNED) assert.ok(!new RegExp(`(^|[^a-zñ])${w}([^a-zñ]|$)`).test(plain(es)), `«${w}» is not Chilean: ${es}`);
    }
    if (group === 'topics') assert.ok(/^row:[a-z-]+$/.test(t) ? interests.rows.some(r => 'row:' + r.id === t) : cat.topics.some(x => x.id === t), 'a real topic: ' + t);
  }
});

/* A tap on a stamp or on its caption says its English word from a recording (tester round 3, p10). The page finds a
   recording through the shared index it always loads, so every word a stamp can show is in that list
   (tools/audio/sentences.js; tester round 4, m2: 32 of the 35 captions were only in some lesson's index), with the key
   the page asks for: the word as the page says it («BOOKS» is "Books"). */
test('every stamp caption a learner can tap is in the shared list of the audio render', () => {
  const run = require('child_process').execFileSync(process.execPath, [path.join(__dirname, '../tools/audio/sentences.js')], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  const all = JSON.parse(run.toString()), shared = new Set(all.groups._shared), key = require('../js/audiokey.js');
  const words = Object.keys(B.GLOSS).map(c => B.wordOf(c).en).concat(interests.rows.map(r => B.wordOf(r.thing.en.toUpperCase(), r.thing.es).en));
  // and the stamps of a learner who had a class in every topic, «Lo mío» by an interest row, Tu repaso and a week's review
  const every = { name: 'X', interests: ['history'], classes: cat.topics.map((t, i) => ({ lesson: t.id + '-' + (i % 5 + 1), date: day(D, i) }))
    .concat({ lesson: 'repaso-u3', date: day(D, 40) }, { lesson: 'pets-6', date: day(D, 41) }) };
  const stamps = B.stampsOf(every, ctxB).filter(s => s.word);
  assert.ok(stamps.length >= cat.topics.length, 'every topic\'s stamp has a word to say');
  for (const w of words.concat(stamps.map(s => s.word.en))) assert.ok(shared.has(key(w)), `«${w}» is in the shared list`);
  // A's and B's words (docs/reviews/round-4.md); a topic the generator published («Digital marketing») is read from the
  // site by the render, with --site.
  for (const w of ['Pets', 'Music', 'Cooking', 'Work', 'Travel', 'Tech', 'My day', 'Review', 'Data', 'Books', 'History']) assert.ok(shared.has(key(w)), w);
});

/* The name laid in type over a category's stamp (js/app/stamps.js, typeLines: the sheet's typeLayer, phase 5), run in a
   Node vm: up to three lines inside the panel, the English caption inside the stamp, a long word broken where Spanish
   would break it. */
test('a topic\'s name in type fits its stamp: three lines at most, inside the panel, the caption under it', () => {
  const sb = { console };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/app/stamps.js'), 'utf8') + '\nthis.ST = ST;', sb);
  const T = art.type, w = (t, size, sp) => Array.from(t).reduce((a, ch) => a + (T.em[ch] != null ? T.em[ch] : 0.6), 0) * size + sp * (Array.from(t).length - 1);
  for (const [name, label] of [['Historia de la guerra', 'History'], ['Pesca', 'Fishing'], ['Teorías conspirativas', 'conspiracy theories'], ['Otorrinolaringología', 'ENT'],
    ['Me encanta la música clásica de cámara', 'classical music'], ['K-pop', 'K-pop'], ['Ñandúes', 'rheas']]) {
    const lines = sb.ST.typeLines(T, name, label), names = lines.filter(l => !l[5]), caps = lines.filter(l => l[5]);
    assert.ok(names.length >= 1 && names.length <= T.name.lines, name + ': ' + JSON.stringify(names));
    for (const [t, x, y, size, sp] of names) assert.ok(x + w(t, size, sp) <= T.name.x + T.name.width + 0.5 && size >= T.name.size[0] && y <= T.name.base, `${name}: «${t}» at ${size}`);
    assert.ok(caps.length >= 1 && caps.length <= 2, label);
    for (const [t, , , size] of caps) assert.ok(size >= T.caption.size[0] && size <= T.caption.size[1], `${label}: ${size}`);
    assert.strictEqual(names.map(l => l[0]).join(' ').replace(/- /g, ''), name.toLocaleUpperCase('es-CL').split(/\s+/).join(' ').slice(0, names.map(l => l[0]).join(' ').replace(/- /g, '').length), 'the words in order: ' + name);
  }
  const svg = sb.ST.typeLayer(T, 'Historia de la <guerra>', 'History');
  assert.ok(svg.includes('&lt;GUERRA&gt;') && svg.includes('aria-hidden="true"') && svg.includes(`viewBox="${T.viewBox}"`), 'escaped, hidden, the stamp\'s own box');
  // a stamp from its file: the picture, the name over it, the edition over all; sized by its box
  const html = sb.ST.art({ file: 'img/stamps/cat-history.svg', shape: 'class', type: { name: 'Historia', label: 'HISTORY' }, ed: 'r7' }, art, { lazy: true });
  assert.ok(/^<img class="stamp-img" src="img\/stamps\/cat-history.svg" alt="" width="212" height="252" decoding="async" loading="lazy">/.test(html), html.slice(0, 160));
  assert.ok(html.includes('<svg class="type"') && html.endsWith('<img class="stamp-img over ed" src="img/stamps/edition.svg" alt="" width="212" height="252" decoding="async" loading="lazy">'), html.slice(-200));
  assert.ok(sb.ST.art({ file: 'img/stamps/vuelta.svg', shape: 'special' }, art).includes('width="252" height="212"'), 'a special stamp is wide');
});

(async () => {
  for (const [name, f] of tests) { await f(); console.log('ok - ' + name); }
  console.log(`\nbitacora: ${tests.length} tests passed`);
})().catch(e => { console.error(e); process.exit(1); });
