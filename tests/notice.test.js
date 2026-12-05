/* Checks js/app/notice.js ("Fíjate": the point of a class shown in the learner's own phrase) on small cases and on
   every lesson of content/lessons. Run: node tests/notice.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const YE = require('../js/logic.js');
const N = require('../js/app/notice.js');

const root = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, 'content', f), 'utf8'));
const lesson = id => read('lessons/' + id + '.json');
const interests = read('interests.json');
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok ' + name); };
const h = { play: t => `<button data-t="${t}"></button>`, next: (label, off, fb) => `${fb || ''}<button id="next">Continuar</button>` };
const text = html => html.replace(/<span class="vh">[^<]*<\/span>/g, '').replace(/<[^>]+>/g, '').replace(/&#39;/g, "'");
const marks = html => (html.match(/<mark class="hl[^"]*">[^<]*<\/mark>/g) || []).map(x => x.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'"));
// A lesson as a learner has it: slot answers by option number (the last one when the slot has fewer).
function learner(id, pick, vid, g) {
  const L = YE.lessonFor(lesson(id), g || 'she', vid), tv = {};
  for (const s of L.slots || []) tv[s.id] = s.type === 'name' ? 'Luna' : YE.optKey(s.options[Math.min(pick || 0, s.options.length - 1)]);
  tv[YE.genderKey(L)] = 'she';
  return { L, V: YE.valuesFor(L, tv, { name: 'Camila', row: interests.rows[0] }), tv };
}
const model = (id, pick, taught) => { const { L, V } = learner(id, pick); return N.tip(L.tip, L, V, YE, taught); };

test('a focus is found as whole words, in any case, and never inside another word', () => {
  assert.deepStrictEqual(N.find("I'm a data analyst.", 'a', {}), { a: 4, b: 5, wa: 4, wb: 5 });
  assert.strictEqual(N.find("I'm from Santiago.", 'I', {}), null, "the I of I'm is not the word I");
  assert.strictEqual(N.find('I want more.', 'an', {}), null);
  assert.deepStrictEqual(N.find('It was fun.', 'it', {}), { a: 0, b: 2, wa: 0, wb: 2 });
  assert.deepStrictEqual(N.find("I'm going to rest.", 'going to', {}), { a: 4, b: 12, wa: 4, wb: 12 });
});
test('a focus may be what the learner chose for a slot, or the end of a word', () => {
  assert.deepStrictEqual(N.find("She's my mom.", '{pron}', { pron: "she's" }), { a: 0, b: 5, wa: 0, wb: 5 });
  assert.strictEqual(N.find("She's my mom.", '{pron}', {}), null);
  assert.deepStrictEqual(N.find('My plants are big.', 'plant<s>', {}), { a: 8, b: 9, wa: 3, wb: 9 });
  assert.strictEqual(N.find('My plant is big.', 'plant<s>', {}), null);
});
test('the marked sentence names its focus for a screen reader', () => {
  const en = "I'm an ML engineer.", html = N.marked(en, N.spans(en, ['a', 'an'], {}));
  assert.ok(html.includes('I&#39;m <mark class="hl">an</mark> ML engineer.'), html);
  assert.ok(html.includes('<span class="vh"> Fíjate en: an.</span>'), html);
  assert.ok(!N.marked('I work.', N.spans('I work.', ['an'], {})).includes('vh'), 'nothing to name when nothing is marked');
});

test('the owner\'s case: «a» or «an» is a hole in the learner\'s own job, and the right one depends on the job', () => {
  const a = model('data-science-1', 1), an = model('data-science-1', 3);
  assert.strictEqual(a.kind, 'missing');
  assert.strictEqual(a.es, 'Soy analista de datos.');
  assert.strictEqual(a.before + '_' + a.after, "I'm _ data analyst.");
  assert.strictEqual(a.options[a.right], 'a');
  assert.strictEqual(an.before + '_' + an.after, "I'm _ ML engineer.");
  assert.strictEqual(an.options[an.right], 'an');
  // «ML engineer» is on the screen only for the learner who chose it
  assert.ok(a.why.includes('ML engineer') && !JSON.stringify(Object.assign({}, a, { why: '' })).includes('ML engineer'), 'only behind «¿Por qué?»');
  // before the tap: the Spanish, the hole and the two words; after it: the phrase with its mark, and the short text
  const before = N.tipHtml(an, {}, h), after = N.tipHtml(an, { pick: an.right }, h), wrong = N.tipHtml(an, { pick: 1 - an.right }, h);
  assert.ok(before.includes('class="ngap"') && before.includes('data-a="tipPick"') && !before.includes('id="next"'), before);
  assert.ok(!before.includes('class="hl"') && !before.includes('ntext'), 'nothing is given away before the tap');
  assert.deepStrictEqual(marks(after), ['an']);
  assert.ok(after.includes('✓ Eso es.') && after.includes('id="next"') && after.includes('<details class="nwhy">'), after);
  assert.ok(wrong.includes('Aquí va «an».') && wrong.includes('id="next"'), 'a wrong tap shows the answer and never blocks');
});
test('a place: the phrase without the word, three places to tap, and the right one', () => {
  const m = model('formula1-1', 0);
  assert.strictEqual(m.kind, 'place');
  assert.strictEqual(m.piece, 'favorite');
  assert.deepStrictEqual(m.rest, ['My', 'team', 'is', 'Ferrari']);
  assert.strictEqual(m.end, '.');
  assert.deepStrictEqual(m.spots, [0, 1, 2]);
  assert.strictEqual(m.spots[m.right], 1);
  const before = N.tipHtml(m, {}, h);
  assert.strictEqual((before.match(/class="nspot"/g) || []).length, 3);
  assert.ok(before.includes('aria-label="Aquí, antes de team"'), before);
  assert.deepStrictEqual(marks(N.tipHtml(m, { pick: 0 }, h)), ['favorite', 'favorite'], 'the phrase, and the learner\'s other phrase');
  // what the learner chose is one piece, and the word that follows the action may go last
  const them = model('cooking-15', 0);
  assert.deepStrictEqual([them.rest, them.spots, them.spots[them.right]], [['I', 'buy', 'at the market'], [1, 2, 3], 2]);
  assert.ok(N.tipHtml(them, {}, h).includes('aria-label="Aquí, al final"'));
  const where = model('soccer-15', 0);
  assert.deepStrictEqual([where.rest[0], where.spots, where.right], ['do', [0, 1, 2], 0]);
});
test('a place: a piece that is the first sentence of the phrase keeps its full stop', () => {
  // a lesson made here, so that the case stays tested whatever the content says
  const own = { id: 'x-43', topic: 'x', lesson: 43, kind: 'lesson', slots: [],
    phrases: [{ id: 'p1', en: "I don't think so. It was a bit slow.", es: 'Creo que no. Era un poco lento.', say: 'ai dount zink sou it uas a bit slou' }],
    tip: { id: 't', title_es: 'Creo que no', text_es: 'Primero «creo que no», después por qué.', phrases: ['p1'], focus: ["I don't think so"], show: { kind: 'place' } } };
  const L = YE.lessonFor(own, 'she'), V = YE.valuesFor(L, {}, { name: 'Camila', row: interests.rows[0] }), m = N.tip(L.tip, L, V, YE, null);
  assert.deepStrictEqual([m.kind, m.piece, m.rest, m.end, m.spots[m.right]], ['place', "I don't think so.", ['It', 'was', 'a', 'bit', 'slow'], '.', 0]);
  assert.ok(N.tipHtml(m, {}, h).includes('¿Dónde va <b class="npiece">I don&#39;t think so.</b>?'));
  // and after a mark of the word before it: «Really?» keeps its question mark, the piece its full stop
  own.phrases[0].en = "Really? I don't think so. It's only a game.";
  const L2 = YE.lessonFor(own, 'she'), m2 = N.tip(L2.tip, L2, YE.valuesFor(L2, {}, { name: 'Camila', row: interests.rows[0] }), YE, null);
  assert.deepStrictEqual([m2.piece, m2.rest, m2.spots[m2.right]], ["I don't think so.", ['Really?', "It's", 'only', 'a', 'game'], 1]);
});
test('a match: piece by piece over its Spanish, the focus marked in its piece', () => {
  const m = model('daily-life-11', 0);
  assert.strictEqual(m.kind, 'match');
  assert.deepStrictEqual(m.cols.map(c => [c.en, c.es]), [["I'm going to", 'Voy a'], ['work', 'trabajar'], ['tomorrow', 'mañana']]);
  assert.ok(m.cols[0].html.includes('<mark class="hl">I&#39;m going to</mark>') && !m.cols[1].html.includes('hl'));
  const html = N.tipHtml(m, {}, h);
  assert.ok(html.includes('id="next"') && (html.match(/class="ncol"/g) || []).length === 3, 'no tap is asked of a match');
  // the end of a word, and a piece one language does not say
  assert.ok(model('gardening-2', 0).cols[1].html.includes('plant<mark class="hl in">s</mark>'));
  const v = N.tipHtml(Object.assign({}, m, { cols: [{ en: '', es: 'años', html: '' }] }), {}, h);
  assert.ok(v.includes('nvoid') && v.includes('<span class="vh">nada</span>'), v);
});
test('the example is never a phrase the learner has not been taught', () => {
  const short = model('crafts-3', 0, ['p1', 'p2', 'p3']);   // its point is in p4, of the two extra phrases
  assert.strictEqual(short.kind, 'plain');
  assert.ok(!short.en && !short.more.length);
  assert.ok(!N.tipHtml(short, {}, h).includes('nbox'), 'no phrase of p4 or p5 is shown');
  assert.strictEqual(model('crafts-3', 0, null).kind, 'missing');
  const one = model('business-1', 0, ['p1', 'p2', 'p3']);
  assert.strictEqual(one.kind, 'missing');
  assert.deepStrictEqual(one.more, [], 'p5 is not taught yet');
});
test('a tip written before the focus still fits a phone: its first sentence, the rest behind «¿Por qué?»', () => {
  const old = { id: 'a-with-jobs', title_es: 'La profesión lleva una «a» adelante', phrases: ['p2'],
    text_es: 'En español decimos «Soy analista», sin nada antes. En inglés, la profesión u ocupación lleva «a» adelante: «I\'m a data analyst», «I\'m a student». Sin esa «a» la frase suena incompleta. Si lo que sigue empieza con sonido de vocal, se usa «an»: «an ML engineer».' };
  const { L, V } = learner('data-science-1', 3), m = N.tip(old, L, V, YE, null);
  assert.strictEqual(m.text, 'En español decimos «Soy analista», sin nada antes.');
  assert.ok(m.why.startsWith('En inglés, la profesión') && m.why.endsWith('«an ML engineer».'));
  assert.strictEqual(m.more[0].en, "I'm an ML engineer.");
  assert.ok(N.tipHtml(m, {}, h).includes('id="next"'));
});
test('a sound: the letters that carry it are marked in the word and in how it is read', () => {
  const html = N.soundHtml({ title_es: 'Work', text_es: 'Suena «er».', words: [{ en: 'work', say: 'uerk', mark: 'or', mark_say: 'er' }, { en: 'exercise', say: 'EK-ser-sais', mark: 'exercis<e>' }] }, h);
  assert.ok(html.includes('w<mark class="hl in">or</mark>k') && html.includes('u<mark class="hl in">er</mark>k'), html);
  assert.ok(html.includes('exercis<mark class="hl in">e</mark>') && html.includes('EK-ser-sais'), html);
  assert.ok(N.soundHtml({ title_es: 'x', text_es: 'y', words: [{ en: 'work', say: 'uerk' }] }, h).includes('work'), 'a sound written before the marks');
});

// Every lesson, with the first, second and last option of each of its slots, in each of its variants.
test('every lesson shows its point: the picture its tip names, its focus marked, no slot left open', () => {
  const kinds = {};
  let seen = 0;
  for (const f of fs.readdirSync(path.join(root, 'content', 'lessons')).sort()) {
    const raw = read('lessons/' + f);
    if (raw.kind !== 'lesson') continue;
    for (const vid of [null].concat(Object.keys(raw.variants || {}))) for (const pick of [0, 1, 99]) {
      const { L, V } = learner(raw.id, pick, vid), m = N.tip(L.tip, L, V, YE, null), where = `${raw.id}${vid ? '/' + vid : ''} (option ${pick})`;
      assert.strictEqual(m.kind, L.tip.show.kind, where + ': the picture');
      const first = N.tipHtml(m, {}, h), done = N.tipHtml(m, { pick: m.right }, h);
      assert.ok(marks(done).length, where + ': nothing is marked');
      assert.ok(!/\{[a-z]+\}|\[[a-zñáéíóú]+\/a\]|undefined/.test(text(first) + text(done)), where + ': ' + text(first) + text(done));
      if (m.kind !== 'match') {
        assert.ok(!first.includes('id="next"') && first.includes('data-a="tipPick"'), where + ': one tap first');
        assert.ok(text(done).includes(m.en), where + ': the whole phrase after the tap');
      }
      if (m.kind === 'missing') assert.strictEqual((m.before + m.answer + m.after), m.en, where);
      if (m.kind === 'place') { const k = m.spots[m.right], back = m.rest.slice(0, k).concat(m.piece, m.rest.slice(k)).join(' ') + m.end; assert.strictEqual(back.toLowerCase(), m.en.toLowerCase(), where); }
      if (m.kind === 'match') assert.strictEqual(m.cols.map(c => c.en).filter(Boolean).join(' ').replace(/[.,?!]/g, '').toLowerCase(), m.en.replace(/[.,?!]/g, '').toLowerCase(), where);
      if (L.sound) assert.ok(marks(N.soundHtml(L.sound, h)).length >= L.sound.words.length, where + ': each word of the sound has its letters marked');
      kinds[m.kind] = (kinds[m.kind] || 0) + 1; seen++;
    }
  }
  assert.ok(seen > 300 && kinds.missing && kinds.place && kinds.match, JSON.stringify(kinds));
  console.log('   ' + JSON.stringify(kinds));
});

console.log(`\n${n} tests passed`);
