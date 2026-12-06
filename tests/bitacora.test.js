/* «Mi bitácora» without the DOM (js/bitacora.js, docs/ux-bitacora.md): the stamps read from a profile, their pictures,
   captions and labels, the line a class leaves, the marks of a day. Run: node tests/bitacora.test.js */
'use strict';
const assert = require('assert');
const B = require('../js/bitacora.js');
const L = require('../js/logic.js');
const cat = require('../content/catalogue.json');
const interests = require('../content/interests.json');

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
const ctxB = { cat, row: interests.rows.find(r => r.id === 'history') };

test('one stamp a class, in the order they were done; the sixth place of a week is the week\'s', () => {
  const s = B.stampsOf(A(), { cat });
  assert.deepStrictEqual(s.map(x => [x.ci, x.kind, x.u, x.k]), [[0, 'class', 1, 1], [1, 'class', 1, 2], [2, 'class', 1, 3], [3, 'class', 1, 4], [4, 'class', 1, 5], [5, 'week', 1, 6]]);
  assert.deepStrictEqual(s.map(x => x.d), A().classes.map(c => c.date), 'the day of each class, nothing stored');
  assert.deepStrictEqual(s[5].motif + ' ' + s[5].caption, 'week SEMANA 1');
});
test('the learner\'s own words choose the picture; a topic\'s second class takes its second picture', () => {
  const s = B.stampsOf(A(), { cat });
  assert.deepStrictEqual([s[0].motif, s[0].caption], ['cat', 'CATS'], 'her «gatos»');
  assert.deepStrictEqual([s[4].motif, s[4].caption], ['catSleep', 'CATS'], 'the second class of pets');
  assert.deepStrictEqual([s[2].motif, s[2].caption], ['violin', 'MUSIC'], 'her «música clásica»');
  assert.deepStrictEqual([s[1].motif, s[1].caption], ['laptop', 'WORK'], 'the office topic');
  const b = B.stampsOf(Bee(), ctxB);
  assert.deepStrictEqual([b[0].motif, b[0].caption], ['rocket', 'SCI-FI'], 'his «ciencia ficción», though the topic is books');
  assert.deepStrictEqual([b[1].motif, b[1].caption], ['map', 'HISTORY'], 'the war of his history is a map, never a war');
});
test('a topic without its picture yet is its name in type, with its English as the caption', () => {
  const u = { name: 'Pía', own: [], classes: [{ lesson: 'formula1-1', date: D, t: 'La Fórmula 1 y yo' }, { lesson: 'soccer-2', date: D, t: 'x' }] };
  const s = B.stampsOf(u, { cat });
  assert.deepStrictEqual([s[0].motif, s[0].text, s[0].caption, s[0].icon], ['type', 'Fórmula 1', 'FORMULA 1', 'star']);
  assert.deepStrictEqual([s[1].text, s[1].caption], ['Fútbol', 'SOCCER']);
  // a dog is never drawn as a cat
  const dog = B.stampsOf({ own: [{ t: 'pets', w: 'mi perro' }], classes: [{ lesson: 'pets-1', date: D, values: { pet: 'a dog' } }] }, { cat })[0];
  assert.deepStrictEqual([dog.motif, dog.text], ['type', 'Mi perro']);
  // an interest row in its own words; a topic written for the learner by its name and its English
  const row = B.stampsOf({ own: [], interests: ['fishing'], classes: [{ lesson: 'my-interest-1', date: D }] }, { cat, row: interests.rows.find(r => r.id === 'fishing') })[0];
  assert.deepStrictEqual([row.text, row.caption], ['Pesca', 'FISHING']);
  const gcat = { topics: cat.topics.concat({ id: 'gen-digital-marketing', kind: 'job', name_es: 'Marketing digital', generated: true, search_en: ['digital marketing'] }) };
  const g = B.stampsOf({ own: [], classes: [{ lesson: 'gen-digital-marketing-2', date: D }] }, { cat: gcat })[0];
  assert.deepStrictEqual([g.motif, g.text, g.caption, g.icon], ['type', 'Marketing digital', 'DIGITAL MARKETING', 'briefcase']);
  // every catalogue topic has its English caption
  for (const t of cat.topics) if (t.id !== 'my-interest') assert.ok(B.TOPIC_EN[t.id], 'English caption for ' + t.id);
});
test('«De vuelta» is a special stamp, Tu repaso a class stamp in type, Tu minuto the week\'s', () => {
  const u = { own: [], classes: [{ lesson: 'vuelta-u2', date: D, t: 'De vuelta' }, { lesson: 'repaso-u3', date: D, t: 'Tu repaso' }, { lesson: 'minuto-u3', date: D, t: 'Tu minuto' }] };
  const s = B.stampsOf(u, { cat });
  assert.deepStrictEqual(s.map(x => [x.kind, x.motif, x.caption, x.u, x.k]), [['special', 'door', 'DE VUELTA', 2, 0], ['class', 'type', 'REVIEW', 3, 3], ['week', 'week', 'SEMANA 3', 3, 6]]);
  assert.deepStrictEqual(s.map(x => B.placeOf(x.lesson)), ['Semana 2 · De vuelta', 'Semana 3 · Tu repaso', 'Semana 3 · Tu minuto']);
});
test('a label names the class, its title, its day and its picture; before the strike it has no date', () => {
  const s = B.stampsOf(A(), { cat });
  assert.strictEqual(B.labelOf(s[2]), 'Estampilla de la clase 3, Hablemos de música, 3 de diciembre, con un violín.');
  assert.strictEqual(B.labelOf(s[0], { undated: true }), 'Estampilla de la clase 1, Mi mascota y yo, con un gato. Todavía sin fecha.');
  assert.strictEqual(B.labelOf(s[5]), 'Estampilla de tu semana 1, «Yo en un minuto», 6 de diciembre, con un camino que llega a una bandera.');
  assert.strictEqual(B.labelOf(Object.assign({}, s[2], { ed: 'r7' })), 'Estampilla de la clase 3, Hablemos de música, edición especial, 3 de diciembre, con un violín.');
  const later = B.stampsOf({ own: [], classes: [{ lesson: 'soccer-15', date: D, t: '¿Y a ti?' }, { lesson: 'vuelta-u4', date: D }] }, { cat });
  assert.strictEqual(B.labelOf(later[0]), 'Estampilla de la semana 3, clase 4, ¿Y a ti?, 30 de noviembre, con las palabras «Fútbol».');
  assert.strictEqual(B.labelOf(later[1]), 'Estampilla especial, de vuelta, 30 de noviembre, con una puerta abierta con luz.');
  for (const m of ['cat', 'violin', 'week', 'door', 'talk', 'vinyl', 'hello', 'glasses', 'bulb', 'clapper', 'mug', 'night', 'starGlasses']) assert.notStrictEqual(B.pictureOf({ motif: m }), 'un dibujo', m);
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
  const a = A(), s = B.specialsOf(a);
  assert.deepStrictEqual(s.map(x => [x.sp, x.ms || '', x.motif, x.caption, x.d, x.u]),
    [['tutor', '', 'talk', 'MI PROFE', day(D, 1), 1], ['ms', 'caught_word', 'vinyl', 'ME PASÓ', day(D, 4), 1]]);
  assert.strictEqual(B.labelOf(s[0]), 'Estampilla especial, tu primera conversación con tu profe, 1 de diciembre, con dos globos de conversación.');
  assert.strictEqual(B.labelOf(s[1]), 'Estampilla especial, reconocí una palabra mía en una canción o un video, 4 de diciembre, con un disco de vinilo.');
  assert.strictEqual(s[1].w, 'en una serie dijeron «cats»', 'the learner\'s own words stay with it');
  // every moment has its picture: the animal's keepsake of it, drawn as a stamp
  for (const m of L.MILESTONES) assert.ok(B.MOMENT_ART[m.id] && B.pictureOf({ motif: B.MOMENT_ART[m.id] }) !== 'un dibujo', m.id);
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

(async () => {
  for (const [name, f] of tests) { await f(); console.log('ok - ' + name); }
  console.log(`\nbitacora: ${tests.length} tests passed`);
})().catch(e => { console.error(e); process.exit(1); });
