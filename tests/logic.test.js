/* Checks js/logic.js against the content files and against the reference algorithms in
   tools/validate_content.py. Run: node tests/logic.test.js (needs python3 for the reference). */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const YE = require('../js/own.js');   // js/logic.js with the functions of js/own.js added

const root = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, 'content', f), 'utf8'));
const cat = read('catalogue.json'), interests = read('interests.json'), handoff = read('handoff.json');
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok ' + name); };

test('topic matching agrees with the tests in catalogue.json', () => {
  for (const t of cat.tests) assert.deepStrictEqual(YE.matchTopics(t.text, cat), t.expect, t.text);
});
test('interest matching agrees with the tests in interests.json', () => {
  for (const t of interests.tests) assert.deepStrictEqual(YE.matchInterests(t.text, interests), t.expect, t.text);
});
test("the owner's sentence lands on formula1 and data-science", () => {
  assert.deepStrictEqual(YE.matchTopics('Me gusta la Fórmula 1 y soy data scientist', cat), ['formula1', 'data-science']);
});
test('the note parser agrees with note_tests in handoff.json', () => {
  for (const t of handoff.note_tests) {
    const got = YE.parseNote(t.text, t.phrases);
    for (const k of Object.keys(t.expect)) assert.deepStrictEqual(got[k], t.expect[k], t.about + ': ' + k);
    assert.ok(got.raw.length <= handoff.limits.raw_note);
  }
  assert.strictEqual(YE.parseNote('', 5).parsed, false);
  assert.strictEqual(YE.parseNote(null, 5).parsed, false);
});

// The same cases through the Python reference: the texts must be identical, cut by cut.
const lesson = id => JSON.parse(fs.readFileSync(path.join(root, 'content', 'lessons', id + '.json'), 'utf8'));
const f1 = lesson('formula1-1');
const V = YE.valuesFor(f1, { team: 'Aston Martin', driver: 'W'.repeat(24), when: 'on weekends', who: 'with my partner' }, { name: 'Camila' });
const five = f1.phrases.map(p => YE.fillItem(p, V, f1).en);
const long = 'x'.repeat(140);
const scene3 = handoff.scenes['3'];
const cases = [
  { template: 'primeras', phrases: five, name: 'Camila', label: 'Fórmula 1, clase 1: La Fórmula 1 y yo', opt: { scene: handoff.scenes['1'], sceneMore: handoff.scenes_more['1'], back: 'toca «◀ WhatsApp», arriba a la izquierda de la pantalla' } },
  { template: 'primeras', phrases: five.slice(0, 3), name: 'José Miguel', label: 'Fórmula 1, clase 5: Con quién veo las carreras',
    opt: { last: { title: 'La Fórmula 1 y yo', ok: 3, total: 4, comment: 'Me contaste que ves las carreras con tu "compadre".' },
      review: ['My favorite driver is Alex.', 'I like Formula 1.', 'A third one.'], week: 'Tuve inglés 4 días. Reconocí una palabra mía en una canción o un video.',
      about: 'Tengo una gata que se llama "Luna" y me gusta la Fórmula 1', facts: ['Háblame en femenino.', 'Trátame de tú.', 'Cuando hables de Luna, di «ella».'] } },
  { template: 'primeras', phrases: five, name: 'Camila', label: 'Fórmula 1, clase 5: Con quién veo las carreras',
    opt: { last: { title: 'La Fórmula 1 y yo', how: 'mas-o-menos', hard: 'My favorite driver is Alex.' }, review: ['My favorite driver is Alex.'], week: 'Tuve inglés 1 día.' } },
  { template: 'primeras', phrases: five, name: 'Camila', label: 'Fórmula 1, clase 5: Con quién veo las carreras',
    opt: { last: { title: 'La Fórmula 1 y yo', how: 'bien', hard: null } } },
  { template: 'primeras', phrases: five, name: 'Camila', label: 'Fórmula 1, clase 5: Con quién veo las carreras',
    opt: { last: { title: 'La Fórmula 1 y yo' }, review: ['I like Formula 1.'] } },
  // Everything long, so the cuts are applied in order until the text fits.
  { template: 'primeras', phrases: five.map(() => 'W'.repeat(200)), name: 'W'.repeat(40), label: 'L'.repeat(90),
    opt: { last: { title: 'T'.repeat(50), ok: 4, total: 5, comment: long }, review: ['R'.repeat(120), 'S'.repeat(120)], week: long, about: long + long, facts: ['F'.repeat(90)] } },
  { template: 'primeras', phrases: five.concat(['I watch the races with Alex.']), name: 'Camila', label: 'Fórmula 1, clase 6: Yo y la Fórmula 1',
    opt: { last: { title: 'Con quién veo las carreras', ok: 5, total: 5, comment: 'Muy bien.' }, week: 'Tuve inglés 5 días.', about: 'x'.repeat(300), facts: ['a', 'b', 'c', 'd', 'e', 'f'], scene: handoff.scenes.minuto } },
  { template: 'situaciones', phrases: Array(6).fill('W'.repeat(240)), name: 'W'.repeat(30), label: 'L'.repeat(80),
    opt: { last: { title: 'T'.repeat(40), ok: 4, total: 5, comment: long }, week: long, about: long } },
  // From week 3: the replies the tutor may say in English, and a text so long that they are cut.
  { template: 'conversemos', phrases: five, name: 'Hernán', label: 'Fútbol, semana 3, clase 1: ¿Y a ti te gusta?',
    opt: { answers: ['And you? Do you like soccer? → Yes, I do. Me too.'], scene: scene3 } },
  { template: 'conversemos', phrases: Array(6).fill('W'.repeat(235)), name: 'W'.repeat(30), label: 'Semana 3, Tu repaso',
    opt: { last: { title: 'T'.repeat(40), ok: 4, total: 5, comment: long }, week: long, about: long, answers: ['Q'.repeat(48) + ' → ' + 'A'.repeat(48)] } },
  { template: 'historia', phrases: five, name: 'Paola', label: 'Vida diaria, semana 10, clase 2: Cómo me siento',
    opt: { last: { title: 'Lo que pienso', how: 'dificil', hard: 'I think so.' }, about: 'Soy enfermera', scene: handoff.scenes['10'], week: 'Tuve inglés 6 días.' } },
  // Tester round 3, M7: classes without a talk came after the last one; its tutor's note still travels (thread), and
  // is cut like any note when the text is long.
  { template: 'primeras', phrases: five, name: 'Ana', label: 'Ciencia de datos, semana 2, clase 2: Cómo estuvo mi semana',
    opt: { last: { title: 'Reuniones, equipo y lugar de trabajo', thread: 'Me contaste que tu gata "Mishi" duerme sobre tu teclado.' }, review: ['I have a meeting every day.'], week: 'Tuve inglés 6 días.' } },
  { template: 'primeras', phrases: five.map(() => 'W'.repeat(200)), name: 'W'.repeat(40), label: 'L'.repeat(90),
    opt: { last: { title: 'T'.repeat(50), thread: long }, review: ['R'.repeat(120), 'S'.repeat(120)], week: long, about: long + long, facts: ['F'.repeat(90)] } }
];
const py = `
import json, sys
sys.path.insert(0, ${JSON.stringify(path.join(root, 'tools'))})
import validate_content as v
h = json.load(open(${JSON.stringify(path.join(root, 'content', 'handoff.json'))}, encoding='utf-8'))
out = []
for c in json.load(sys.stdin):
    o = c['opt']
    text, cuts = v.build_handoff(h, c['template'], c['phrases'], c['name'], c['label'], last=o.get('last'), review=o.get('review', ()), week=o.get('week', ''), about=o.get('about', ''), facts=o.get('facts', ()), answers=o.get('answers', ()), scene=o.get('scene', ''), scene_more=o.get('sceneMore', ''), back=o.get('back', ''))
    out.append({'text': text, 'cuts': cuts})
print(json.dumps(out))
`;
const ref = JSON.parse(execFileSync('python3', ['-c', py], { input: JSON.stringify(cases), encoding: 'utf8' }));
test('the hand-off text is identical to the reference builder, cut by cut', () => {
  cases.forEach((c, i) => {
    const got = YE.buildHandoff(handoff, c.template, c.phrases, c.name, c.label, c.opt);
    assert.strictEqual(got.text, ref[i].text, 'case ' + i);
    assert.deepStrictEqual(got.cuts, ref[i].cuts, 'cuts of case ' + i);
    assert.ok(got.chars <= handoff.max_chars, 'case ' + i + ' fits');
  });
  const first = YE.buildHandoff(handoff, 'primeras', five, 'Camila', cases[0].label, {});
  assert.ok(first.text.includes('CLASE PASADA: ninguna, es mi primera clase') && first.text.includes('con su significado):\ntodavía no hay'));
  // Never a fact the learner did not give (tester round 1, t5 F1): no country, no gender beyond their own answer.
  for (const t of [first.text, ref[1].text]) assert.ok(!/Chile|Soy (hombre|mujer)|persona adulta y/.test(t), t.slice(0, 200));
  assert.ok(!/\d+ de \d+/.test(ref[1].text) && ref[1].text.includes('algunas quedaron para repasar') && ref[6].text.includes('Me salieron todas las frases.'), 'the last class is never sent as a count');
  assert.ok(ref[1].text.includes("Lo que conté de mí: \"Tengo una gata que se llama 'Luna' y me gusta la Fórmula 1\"\nHáblame en femenino.") && !first.text.includes('\n\n\n'));
  assert.ok(!first.text.includes('recuérdame en una oración') && ref[1].text.includes('salúdame por mi nombre, recuérdame en una oración algo bueno de la clase pasada, y dime el plan'), 'no recap of a class that did not happen');
  // What the tutor wrote down comes back as the tutor's words, so the next conversation picks up the thread.
  assert.ok(ref[1].text.includes("algunas quedaron para repasar. Mi profe anotó: \"Me contaste que ves las carreras con tu 'compadre'.\"\n"), ref[1].text.slice(0, 600));
  assert.ok(ref[2].text.includes('Me fue más o menos. La que más me costó: My favorite driver is Alex.\n'));
  assert.ok(ref[11].text.includes("CLASE PASADA: Reuniones, equipo y lugar de trabajo. Mi profe anotó: \"Me contaste que tu gata 'Mishi' duerme sobre tu teclado.\"\n"), ref[11].text.slice(0, 700));
  assert.ok(ref[12].cuts.includes('last_comment') && !ref[12].text.includes('Mi profe anotó'), 'the thread is cut like a note: ' + JSON.stringify(ref[12].cuts));
  assert.ok(ref[5].cuts.length >= 3 && ref[7].cuts.length >= 1, 'the long cases are cut: ' + JSON.stringify([ref[5].cuts, ref[7].cuts]));
  // Units 1 and 2 send no answers line; week 3 lets the tutor say the lesson's own replies, and nothing else.
  for (const t of ref.slice(0, 8)) assert.ok(!t.text.includes('contéstame corto'), 'no answers line before week 3');
  assert.ok(ref[8].text.includes('respuesta que va al lado: And you? Do you like soccer? → Yes, I do. Me too.\n\nLA CONVERSACIÓN'), ref[8].text);
  assert.ok(ref[9].cuts.includes('answers') && !ref[9].text.includes('contéstame corto'), 'the answers line is cut before the class is');
});

test('the conversation with the tutor: a stage by week and door, a scene by week, and what every stage promises', () => {
  const stage = (u, door) => YE.handoffStage(handoff, u, door);
  assert.deepStrictEqual([1, 2, 3, 4, 5, 8, 9, 12].map(u => stage(u, 'cero')), ['primeras', 'primeras', 'conversemos', 'conversemos', 'situaciones', 'situaciones', 'historia', 'historia']);
  assert.deepStrictEqual([1, 3, 5, 9, 12].map(u => stage(u, 'me-defiendo')), ['conversemos', 'situaciones', 'historia', 'historia', 'historia'], 'one stage ahead, never past the last');
  assert.deepStrictEqual([stage(0, 'otra-vez'), stage(99, ''), stage(undefined, undefined)], ['primeras', 'historia', 'primeras']);
  assert.strictEqual(YE.handoffScene(handoff, 8, false), handoff.scenes['8']);
  assert.strictEqual(YE.handoffScene(handoff, 8, true), handoff.scenes.minuto);
  assert.strictEqual(YE.handoffScene(handoff, 40, false), handoff.empty.scene);
  assert.deepStrictEqual([YE.handoffScene(handoff, 8, false, true), YE.handoffScene(handoff, 8, true, true), YE.handoffScene(handoff, 40, false, true)],
    [handoff.scenes_more['8'], handoff.scenes_more.minuto, handoff.empty.scene_more], 'the second scene of the week, with a twist');
  for (const st of handoff.stages.order) {
    const t = YE.buildHandoff(handoff, st, five, 'Ana', 'x', { scene: handoff.scenes['8'], sceneMore: handoff.scenes_more['8'] }).text;
    // Not a second class: a conversation, with nothing invented about the learner, no drill and no verdict.
    for (const must of ['Hoy no quiero otra clase: quiero conversar contigo sin apuro', 'De mí solo sabes lo que dice esta página',
      'No inventes ni supongas nada de mi vida', 'No saques tú temas tristes', 'ni me hagas repetir frases en fila', 'Nunca digas que está mal', 'di tú mi parte y sigue',
      'personaje inventado (di que es inventado)', 'Escena: ' + handoff.scenes['8'], 'RESUMEN DE CLASE', 'FIN DEL RESUMEN',
      // The learner ends it, never the tutor; when the plan is done it asks, and there is more ready (a real learner, 5 Dec 2026).
      'Yo decido cuándo terminamos', 'no cierres ni resumas', '«¿Seguimos un ratito más?»', 'Si se acaba, inventa más del mismo tipo', 'nunca por tu cuenta',
      'sin insistir', 'PARA SEGUIR', 'Otra escena: ' + handoff.scenes_more['8'], 'seis a ocho preguntas nuevas']) assert.ok(t.includes(must), st + ': ' + must);
    assert.ok(t.indexOf('PARA SEGUIR') < t.indexOf('PARA CERRAR') && t.indexOf('PARA CERRAR') < t.indexOf('RESUMEN DE CLASE'), st + ': the material comes before the close');
    // After the talk she comes back to close her class (the owner, 5 Dec 2026): in the plan, in the goodbye, and the
    // last line on the screen, after the summary; never a link (on an iPhone it would open an empty Safari).
    assert.ok(t.includes('y vuelvo a Ya Entendí a cerrar mi clase') && t.includes('Termina con la línea «Ahora vuelve a Ya Entendí…» de abajo')
      && t.includes('FIN DEL RESUMEN\nAhora vuelve a Ya Entendí para cerrar tu clase: ' + handoff.empty.return + '.') && !/https?:|www\./.test(t), st + ': the way back');
    assert.ok(t.includes('o me despida (chao, gracias por hoy)'), st + ': a goodbye closes too');
    assert.ok(!/minutos/.test(t), st + ': no clock in the text: the tutor does not wind down at minute ten');
    assert.ok(!/\{\w+\}|\{>/.test(t), st + ': nothing left unfilled');
    assert.strictEqual(YE.parseNote(t, 5).parsed, false, 'the unfilled summary in the text is not read as a summary');
  }
  const zero = YE.buildHandoff(handoff, 'primeras', five, 'Ana', 'x', {}).text, later = YE.buildHandoff(handoff, 'historia', five, 'Ana', 'x', {}).text;
  assert.ok(zero.includes('Háblame en español.') && zero.includes('Ninguna otra palabra en inglés') && !later.includes('Háblame en español.'));
  assert.ok(later.includes('Háblame en inglés claro y tranquilo') && later.includes('Español solo si lo pido o si me pierdo'), 'Spanish stays within reach in every stage');
});

test('the way back from ChatGPT, by where the page is open, in the same words on the page and in the text', () => {
  const ua = {
    whatsapp: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79',
    safari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    chrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0 Mobile/15E148 Safari/604.1',
    webview: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
    android: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36 WhatsApp/2.24',
    desktop: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'
  };
  const said = (u, o) => YE.returnText(handoff, YE.returnWay(Object.assign({ ua: ua[u], ios: /iPhone/.test(ua[u]), inApp: /WhatsApp|^((?!Safari).)*Mobile\/15E148$/.test(ua[u]) }, o)));
  assert.strictEqual(said('whatsapp'), 'toca «◀ WhatsApp», arriba a la izquierda de la pantalla');
  assert.strictEqual(said('safari'), 'toca «◀ Safari», arriba a la izquierda de la pantalla');
  assert.strictEqual(said('chrome'), 'toca «◀ Chrome», arriba a la izquierda de la pantalla');
  assert.strictEqual(said('webview'), 'toca la flecha «◀», arriba a la izquierda de la pantalla');
  assert.strictEqual(said('safari', { standalone: true }), 'abre el ícono de Ya Entendí en tu pantalla de inicio');
  assert.strictEqual(said('android', { inApp: true }), 'toca el botón de atrás de tu teléfono');
  assert.strictEqual(said('desktop'), 'vuelve a la pestaña de Ya Entendí');
  assert.strictEqual(YE.returnText(handoff, null), handoff.empty.return);
  const t = YE.buildHandoff(handoff, 'conversemos', five, 'Ana', 'x', { back: said('whatsapp') }).text;
  assert.ok(t.endsWith('FIN DEL RESUMEN\nAhora vuelve a Ya Entendí para cerrar tu clase: toca «◀ WhatsApp», arriba a la izquierda de la pantalla.\n' + handoff.parts.close_first.slice(-1)[0]), t.slice(-400));
  assert.ok(YE.buildContinue(handoff, 'historia', five, 'Ana', { back: said('android') }).text.includes('FIN DEL RESUMEN\nAhora vuelve a Ya Entendí para cerrar tu clase: toca el botón de atrás de tu teléfono.'));
  assert.ok(Object.keys(handoff.returns).filter(k => k !== 'about').every(k => !/https?:|www\./.test(handoff.returns[k])), 'never a link');
});

test('"¿Quieres seguir conversando?": the continuation stands alone, by stage, identical to the reference builder', () => {
  const ccases = handoff.stages.order.map((st, i) => ({ stage: st, phrases: i % 2 ? five : five.slice(0, 3), name: i ? 'Hernán' : 'W'.repeat(40),
    opt: { about: i === 1 ? 'Soy jubilado y me gusta "el fútbol"' : '', facts: i === 2 ? ['Háblame en masculino.', 'Trátame de usted.'] : [],
      answers: i === 1 ? ['And you? Do you like soccer? → Yes, I do. Me too.'] : [], sceneMore: i === 3 ? '' : handoff.scenes_more[String(i * 3 + 1)],
      back: i === 2 ? 'toca el botón de atrás de tu teléfono' : '' } }));
  const pyc = `
import json, sys
sys.path.insert(0, ${JSON.stringify(path.join(root, 'tools'))})
import validate_content as v
h = json.load(open(${JSON.stringify(path.join(root, 'content', 'handoff.json'))}, encoding='utf-8'))
print(json.dumps([v.build_continue(h, c['stage'], c['phrases'], c['name'], about=c['opt']['about'], facts=c['opt']['facts'], answers=c['opt']['answers'], scene_more=c['opt']['sceneMore'], back=c['opt'].get('back', '')) for c in json.load(sys.stdin)]))
`;
  const refc = JSON.parse(execFileSync('python3', ['-c', pyc], { input: JSON.stringify(ccases), encoding: 'utf8' }));
  ccases.forEach((c, i) => {
    const t = YE.buildContinue(handoff, c.stage, c.phrases, c.name, c.opt).text;
    assert.strictEqual(t, refc[i], 'continuation ' + c.stage);
    for (const must of ['Sigamos: soy ', 'Yo decido cuándo terminamos', 'MIS FRASES DE HOY (con su significado):\n1. ', 'De mí solo sabes lo que dice esta página', 'Nunca digas que está mal',
      'Toca el botón de voz y di: sigamos', '«¿Seguimos un ratito más?»', 'PARA SEGUIR', 'Otra escena: ' + (c.opt.sceneMore || handoff.empty.scene_more), 'nunca por tu cuenta',
      'RESUMEN DE CLASE', 'FIN DEL RESUMEN', 'FIN DEL RESUMEN\nAhora vuelve a Ya Entendí para cerrar tu clase: ' + (c.opt.back || handoff.empty.return) + '.']) assert.ok(t.includes(must), c.stage + ': ' + must);
    assert.ok(t.includes(handoff.parts['lang_' + c.stage][0].replace('{answers}', '').slice(0, 60)), c.stage + ': the language of its stage');
    assert.ok(!/\{\w+\}|\{>/.test(t) && !t.includes('\n\n\n'), c.stage + ': nothing left unfilled');
    assert.strictEqual(YE.parseNote(t, 5).parsed, false, 'the unfilled summary in the continuation is not read as a summary');
  });
  assert.ok(refc[0].startsWith('Sigamos: soy ' + 'W'.repeat(29) + '…'), 'the name is clipped as in the hand-off');
  assert.ok(refc[1].includes('Lo que conté de mí: "Soy jubilado y me gusta \'el fútbol\'"') && refc[1].includes('respuesta que va al lado: And you? Do you like soccer?'));
  assert.ok(refc[2].includes('Háblame en masculino.\nTrátame de usted.') && !refc[0].includes('Lo que conté de mí'), 'only what the learner gave');
});

test('what the learner already wrote is read: the pet, its name, its sex, the team; never a guess', () => {
  const lesson = n => JSON.parse(fs.readFileSync(path.join(root, 'content', 'lessons', n + '.json'), 'utf8'));
  const camila = 'me encantan los gatos, tengo una gata que se llama Luna', hernan = 'me gusta el fútbol, soy del Colo, y los gatos';
  assert.deepStrictEqual(YE.prefillSlots(lesson('pets-1'), camila, {}), { animal: 'cats', pet: 'a female cat', petname: 'Luna' });
  assert.strictEqual(YE.gateFromAbout('pets', camila), 'yes');
  assert.deepStrictEqual(YE.prefillSlots(lesson('pets-1'), camila, { pet: 'a dog' }), { animal: 'cats', petname: 'Luna' }, 'a saved answer is never replaced');
  assert.deepStrictEqual(YE.prefillSlots(lesson('soccer-1'), hernan, {}), { team: 'Colo-Colo' });
  assert.deepStrictEqual(YE.prefillSlots(lesson('pets-1'), hernan, {}), { animal: 'cats' });
  assert.strictEqual(YE.gateFromAbout('pets', hernan), '', 'liking cats is not having one: the question is asked');
  assert.deepStrictEqual(YE.prefillSlots(lesson('soccer-1'), 'trabajo en la noche y los domingos cocino, me gusta el fútbol', {}), {}, 'a time of day said about something else fills nothing');
  assert.deepStrictEqual(YE.prefillSlots(lesson('pets-1'), 'Tengo dos perros y mi gata Mimi duerme conmigo', {}), { pet: 'two dogs' }, 'two animals: no name is guessed');
  assert.deepStrictEqual(YE.prefillSlots(lesson('pets-1'), 'tengo un gato que se llama Tomás y me encanta la música', {}), { animal: 'cats', pet: 'a cat', petname: 'Tomás' }, 'her cat says which animals she loves: never asked again (tester round 1, t2 F3)');
  assert.deepStrictEqual(YE.prefillSlots(lesson('pets-1'), 'me gustan los perros, tuve uno que se murió', {}), { animal: 'dogs' });
  assert.deepStrictEqual([YE.sexOfEs('una gata'), YE.sexOfEs('un perro'), YE.sexOfEs('un gatito'), YE.sexOfEs('dos gatos')], ['she', 'he', '', '']);
  assert.deepStrictEqual([YE.yourOf('una gata'), YE.yourOf('dos gatos')], ['tu gata', '']);
  assert.deepStrictEqual(YE.learnerWord(lesson('soccer-1')), ['solo', 'sola']);
  assert.strictEqual(YE.doorDefaults('').pace, 3, 'a learner who was not asked gets the gentlest start');
});
test('her words fill only what they answer: what she uses, likes or does, never its opposite or someone else\'s (A\'s tester, A-2)', () => {
  const lesson = n => YE.lessonFor(JSON.parse(fs.readFileSync(path.join(root, 'content', 'lessons', n + '.json'), 'utf8')), 'she');
  const words = 'marketing digital, música clásica, gatos, certificación de AWS, análisis de datos, SQL, Python, cocinar, oficina, viajar, series';
  const pre = n => YE.prefillSlots(lesson(n), words, {});
  assert.deepStrictEqual(pre('data-science-1'), { tool: 'Python' }, '«Uso Python.»');
  assert.deepStrictEqual(pre('programming-13'), { tech: 'Python' }, '«Sí. Uso Python.», never «No conozco Python.»');
  for (const n of ['data-science-3', 'data-science-4', 'data-science-11', 'data-science-21', 'data-science-47', 'programming-3', 'programming-11', 'programming-21', 'programming-49'])
    assert.deepStrictEqual(pre(n), {}, n + ': what she wants to learn, a second one, a first one, someone else\'s, an opinion');
  assert.deepStrictEqual(pre('data-science-51'), { tool: 'Python' }, '«Hoy uso mucho Python.» only');
  // never one answer in two slots of a lesson
  const two = { slots: [{ id: 'a', type: 'choice', options: [{ en: 'Python', es: 'Python' }] }, { id: 'b', type: 'choice', options: [{ en: 'Python', es: 'Python' }] }],
    phrases: [{ en: 'I use {a}.', es: 'Uso {a}.' }, { en: 'I work with {b} every day.', es: 'Trabajo con {b} todos los días.' }] };
  assert.deepStrictEqual(YE.prefillSlots(two, words, {}), { a: 'Python' });
});
test('slots: reserved slots, él o ella, o/a endings', () => {
  const f5 = lesson('formula1-5');
  const she = YE.valuesFor(f5, { buddy: 'Ana', 'pron:buddy': 'she', relation: 'friend', trait: 'funny', buddyteam: 'Audi' }, { name: 'Camila' });
  const p = id => YE.fillItem(f5.phrases.find(x => x.id === id), she, f5);
  assert.deepStrictEqual([p('p2').en, p('p2').es, p('p2').say], ["She's my friend.", 'Ella es mi amiga.', 'shiis mai frend']);
  assert.strictEqual(p('p3').es, 'Ella es muy fanática.');
  assert.strictEqual(p('p4').es, 'Ella es divertida.');
  assert.deepStrictEqual([p('p5').en, p('p5').say], ['Her favorite team is Audi.', 'jer FEI-vrit tiim is AU-di']);
  const he = YE.valuesFor(f5, { buddy: 'Pedro', 'pron:buddy': 'he', relation: 'dad', trait: 'nervous', buddyteam: 'Colo Team' }, { name: 'Camila' });
  assert.strictEqual(YE.fillItem(f5.phrases[3], he, f5).es, 'Él es nervioso.');
  assert.strictEqual(YE.fillItem(f5.phrases[4], he, f5).en, 'His favorite team is Colo Team.');
  assert.strictEqual(YE.fillItem(f5.phrases[1], YE.valuesFor(f5, { buddy: 'Ana' }, {}), f5).ok, false, 'no answer yet: not usable');
  assert.strictEqual(YE.fillItem(f1.phrases[4], YE.valuesFor(f1, { who: 'alone' }, {}), f1).es, 'Las veo [solo/a].', 'the file as written');
  const f8 = lesson('formula1-8'), v8 = YE.valuesFor(f8, { buddy: 'Ana', 'pron:buddy': 'she', feel: 'nervous' }, {});
  assert.strictEqual(v8.g, null, 'a person named in an earlier lesson decides nothing here');
  // "[x/a]" is the learner: written from their own answer when the lesson is loaded, never from anyone else's
  const as = (l, g, tv, i) => { const w = YE.lessonFor(l, g); return YE.fillItem(w.phrases[i], YE.valuesFor(w, tv, {}), w).es; };
  assert.strictEqual(as(f8, 'she', { feel: 'nervous' }, 2), 'Estaba nerviosa.');
  assert.strictEqual(as(f8, 'he', { feel: 'nervous' }, 2), 'Estaba nervioso.');
  assert.strictEqual(as(f8, 'x', { feel: 'nervous' }, 2), 'Estaba nervioso o nerviosa.');
  assert.strictEqual(as(f8, '', { feel: 'tired' }, 2), 'Estaba cansado o cansada.', 'not asked yet: both words, never the slash');
  assert.strictEqual(as(f1, 'she', { who: 'alone' }, 4), 'Las veo sola.');
  assert.deepStrictEqual(['[profesor/a] [universitario/a]', '[jefe/a] de tienda', '[matrón/a]'].map(t => YE.forLearner(t, 'she')), ['profesora universitaria', 'jefa de tienda', 'matrona']);
  assert.strictEqual(YE.forLearner('Soy [científico/a] de datos.', 'x'), 'Soy científico o científica de datos.');
  // a man with a female cat: his feeling is his, her health is hers
  const p8 = lesson('pets-8'), man = YE.lessonFor(p8, 'he'), nameSlot = man.slots.find(s => s.type === 'name');
  const feel = man.slots.find(s => s.id === 'feel'), now = man.slots.find(s => s.id === 'now');
  const tv8 = { [YE.genderKey(man)]: 'she', feel: feel.options[0].en, now: now.options[2].en };
  if (nameSlot) tv8[nameSlot.id] = 'Luna';
  const V8 = YE.valuesFor(man, tv8, {});
  assert.strictEqual(V8.es.feel, 'preocupado'); assert.strictEqual(V8.es.now, 'está sana');
  // "Prefiero no decir": both words in full, and forms side by side stay together
  assert.strictEqual(YE.forLearner('Soy [profesor/a] [universitario/a].', 'x'), 'Soy profesor universitario o profesora universitaria.');
  const d1 = lesson('data-science-1'), roles = g => YE.lessonFor(d1, g).slots.find(s => s.id === 'role').options.map(o => o.es);
  assert.strictEqual(roles('x')[0], 'científico o científica de datos'); assert.strictEqual(roles('she')[0], 'científica de datos'); assert.strictEqual(roles('he')[0], 'científico de datos');
  // no lesson leaves a slash for any learner, in any wording of it (the variants of a topic's gate too)
  for (const f of fs.readdirSync(path.join(root, 'content', 'lessons'))) for (const g of ['she', 'he', 'x', '']) {
    const raw = lesson(f.replace('.json', ''));
    for (const vid of [null].concat(Object.keys(raw.variants || {}))) {
      const l = YE.lessonFor(raw, g, vid), person = YE.usesPerson(l) || l.agree;
      assert.strictEqual(l.variants, undefined);
      const left = JSON.stringify(person ? Object.assign({}, l, { slots: 0, phrases: 0, dialogue: 0 }) : l).match(/[a-zñáéíóú]+\/[ao]\b|[\[\]]{2}|\[[a-zñ]/gi);
      assert.ok(!left || left.every(x => x === 'y/o'), f + ' ' + g + ' ' + vid + ': ' + left);
      // a slot answer of every option fills every phrase that uses it, and a person's forms are resolved
      if (l.kind === 'lesson') for (const s of l.slots) for (const o of s.options || []) {
        const tv = { [s.id]: YE.optKey(o), [YE.genderKey(l)]: 'she' }, Vx = YE.valuesFor(l, tv, {});
        assert.strictEqual(Vx.en[s.id], o.en, f + ' ' + s.id);
        if (person && !l.agree) assert.ok(!/\/a\b/.test(Vx.es[s.id]), f + ' ' + s.id + ': ' + Vx.es[s.id]);
      }
    }
  }
  // 'agree': the thing the learner chose decides the endings
  const c2 = lesson('cars-2');
  const moto = YE.valuesFor(c2, { ride: 'my motorcycle', quality: 'fast', flaw: 'loud' }, {});
  assert.strictEqual(YE.fillItem(c2.phrases[1], moto, c2).es, 'Es rápida.');
  assert.strictEqual(YE.fillItem(c2.phrases[4], moto, c2).es, 'Es ruidosa, pero me encanta.');
  assert.strictEqual(YE.fillItem(c2.phrases[1], YE.valuesFor(c2, { ride: 'my car', quality: 'new' }, {}), c2).es, 'Es nuevo.');
  const words = YE.wordsByPhrase(f5, 'she');
  assert.deepStrictEqual(words.p2.map(w => w.en), ["She's"]);
  assert.deepStrictEqual(words.p5.map(w => w.en), ['Her']);
});
test('an animal spoken of in the past is never read as one the learner has', () => {
  const gone = ['me gustan los gatos, mi gato se murió el año pasado', 'tenía un perro', 'mi gatita falleció', 'Mi gata se llamaba Luna', 'se murió mi perrito hace poco',
    'ya no tengo a mi gato', 'tuve una gata muchos años', 'mi perro ya no está', 'perdí a mi perro en marzo', 'los gatos son lo mejor, el mío falleció', 'mi gato era muy lindo'];
  for (const t of gone) {
    assert.strictEqual(YE.gateFromAbout('pets', t), 'gone', t);
    const f = YE.aboutFacts(t), pre = YE.prefillSlots(lesson('pets-1'), t, {});
    assert.deepStrictEqual([f.pet, f.petname, pre.pet, pre.petname], [null, '', undefined, undefined], t);
  }
  // an animal they have today is still read, also next to one from before or to a person who died
  for (const [t, es, name] of [['tenía un perro, ahora tengo una gata que se llama Luna', 'una gata', 'Luna'], ['mi perro Toby murió, ahora tengo una gata', 'una gata', ''],
    ['mi abuelo murió y tengo un gato', 'un gato', ''], ['mi perra se llama Kira', 'una perra', 'Kira']]) {
    const f = YE.aboutFacts(t);
    assert.deepStrictEqual([YE.gateFromAbout('pets', t), f.pet.es, f.petname], ['yes', es, name], t);
  }
  // nothing about an animal of theirs: the question is asked
  for (const t of ['me gustan los gatos. mi abuelo murió hace poco', 'nunca tuve mascota', 'no tengo un gato pero me gustan', 'me gustan los gatos aunque no tengo ninguno', 'amo a los animales'])
    assert.strictEqual(YE.gateFromAbout('pets', t), '', t);
  assert.strictEqual(YE.gateFromAbout('formula1', 'mi gato se murió'), '');
});
test('the generic topic speaks of liking and following, never of doing; Spanish and English say the same', () => {
  const rows = interests.rows, said = [];
  for (const k of [1, 2, 3]) {
    const l = YE.lessonFor(lesson('my-interest-' + k), 'she');
    assert.ok(!/\{do\}|\{doinf\}/.test(JSON.stringify(l)), 'my-interest-' + k + ' does not use {do}');
    assert.ok(!/lo haces|hacerlo/.test(JSON.stringify(l)), 'my-interest-' + k + ' does not ask when they do it');
    for (const id of ['cats', 'dogs', 'animals', 'beekeeping', 'fishing']) {
      const tv = {}; for (const s of l.slots) tv[s.id] = YE.optKey(s.options[0]);
      const V = YE.valuesFor(l, tv, { name: 'Ana', row: rows.find(r => r.id === id) });
      for (const p of l.phrases.concat(l.dialogue)) { const f = YE.fillItem(p, V, l); assert.ok(f.ok, f.en); said.push(f.en + ' = ' + f.es); }
    }
  }
  const all = said.join(' | ');
  for (const t of ['I like cats. = Me gustan los gatos.', 'I like cats a lot. = Me gustan mucho los gatos.', 'Do you like dogs? = ¿Te gustan los perros?', 'I love animals very much. = Me encantan los animales.',
    'I like beekeeping. = Me gusta la apicultura.', 'I watch videos about beekeeping. = Veo videos sobre la apicultura.', "I don't get bored with cats. = No me aburro con los gatos.",
    'I think about fishing every day. = Pienso en la pesca todos los días.', 'I can talk about cats all day. = Puedo hablar sobre los gatos todo el día.']) assert.ok(all.includes(t), t + ' in ' + all.slice(0, 1500));
  for (const t of ['gusta los', 'gusta las', 'encanta los', 'ver gatos', 'Crío abejas', 'keep bees', 'Voy de pesca', 'see cats']) assert.ok(!all.includes(t), t);
  // the pets variant for an animal that is not the learner's: natural English
  const loved = YE.lessonFor(lesson('pets-1'), 'she', 'loved');
  assert.ok(!/love \{pet\} a lot/.test(JSON.stringify(loved)));
});
test('a topic gate: variant wordings and options that share their English', () => {
  const p1 = lesson('pets-1'), own = YE.lessonFor(p1, 'he'), loved = YE.lessonFor(p1, 'he', 'loved');
  assert.strictEqual(own.phrases[1].en, 'I have {pet}.'); assert.strictEqual(loved.phrases[1].en, 'My favorite animal is {pet}.');
  assert.strictEqual(loved.phrases[0].en, own.phrases[0].en, 'a phrase the variant does not name stays');
  assert.strictEqual(loved.phrases.length, 5); assert.strictEqual(loved.dialogue.length, 3);
  assert.ok(p1.variants && p1.phrases[1].en === 'I have {pet}.', 'the file is not changed');
  assert.strictEqual(YE.lessonFor(p1, 'he', 'nothing').phrases[1].en, 'I have {pet}.', 'an unknown answer is the topic as it is');
  for (const [l, k, es] of [[own, 'a cat', 'Tengo un gato.'], [own, 'a female cat', 'Tengo una gata.'], [loved, 'a female dog', 'Mi animal favorito es una perra.']]) {
    const f = YE.fillItem(l.phrases[1], YE.valuesFor(l, { pet: k }, {}), l);
    assert.strictEqual(f.es, es); assert.ok(/ a (cat|dog)/.test(f.en) && f.ok, f.en);
  }
  const gate = cat.topics.find(t => t.id === 'pets').gate, rows = JSON.parse(fs.readFileSync(path.join(root, 'content', 'interests.json'), 'utf8')).rows;
  assert.deepStrictEqual(gate.options.map(o => o.id), ['yes', 'loved', 'gone', 'no']);
  for (const o of gate.options.slice(2)) for (const r of o.route.rows) assert.ok(rows.some(x => x.id === r.row), r.row);
  // nobody without a pet is made to say they have one, or that they will adopt
  for (let k = 1; k <= 11; k++) if (k !== 6) {
    const l = YE.lessonFor(lesson('pets-' + k), 'she', 'loved'), said = l.phrases.filter(p => !p.en.endsWith('?')).map(p => p.en).join(' | ');
    assert.ok(!/I have \{pet|my pet|my cat|because I have|at the vet with|I feed|I fed \{petname\} this/i.test(said), 'pets-' + k + ': ' + said);
    for (const p of l.phrases) if (/adopt/.test(p.en)) assert.ok(/\{want\}/.test(p.en), 'adopting is a choice: ' + p.en);
  }
  for (const k of [3, 11]) for (const p of lesson('pets-' + k).phrases) if (/adopt/.test(p.en)) assert.ok(/\{want\}/.test(p.en), p.en);
  const d4 = lesson('daily-life-4');
  assert.ok(!/I like where I live/.test(JSON.stringify(d4.phrases)) && d4.slots.find(s => s.id === 'placeq').options.some(o => o.en === 'noisy'));
});
test('exercise pieces and gaps', () => {
  assert.deepStrictEqual(YE.orderPieces(f1.phrases[1], V), ['My', 'favorite', 'team', 'is', 'Aston Martin']);
  assert.strictEqual(YE.gapSentence(f1.phrases[1], 'favorite', V), 'My _____ team is Aston Martin.');
});
test('the respelling for a Spanish voice', () => {
  assert.strictEqual(YE.sayForSpanishVoice('ai laik FOR-miu-la uan'), 'ai laik fórmiula uan');
  assert.strictEqual(YE.sayForSpanishVoice('mai FEI-vrit tiim is Verstappen'), 'mai féivrit tim is Verstappen');
  assert.strictEqual(YE.sayForSpanishVoice('DRAI-ver UIIK-ends'), 'dráiver uíkends');
});
test('recognition never needs more than one keyword', () => {
  assert.ok(YE.heardOk("I’m a data scientist", ["i'm"]));
  assert.ok(YE.heardOk('my favorite team is Ferrari', YE.phraseKeywords(f1.phrases[1], V)));
  assert.ok(!YE.heardOk('hola', ['like']));
});

const index = { lessons: { formula1: [1, 5, 6, 8], 'data-science': [1] } };
// The catalogue with soccer and music as topics of three sessions, so these tests hold however far they are written.
const short = JSON.parse(JSON.stringify(cat));
short.topics.filter(t => t.id === 'soccer' || t.id === 'music').forEach(t => { t.sessions = 3; });
test('the path: skins, fallbacks and one position that never skips', () => {
  const u = YE.newProfile(); u.name = 'Ana'; u.topics = ['formula1', 'data-science'];
  assert.deepStrictEqual(YE.planNext(u, cat, index).skins, ['formula1', 'data-science']);
  u.classes.push({ lesson: 'formula1-1', date: '2026-12-03', values: {} });
  let p = YE.planNext(u, cat, index);
  assert.strictEqual(p.n, 2); assert.deepStrictEqual(p.skins, []); assert.strictEqual(p.fallback, null);
  assert.strictEqual(p.ahead, undefined, 'a later session is never offered while this one is open');
  assert.deepStrictEqual(YE.otraVuelta(u, cat, index), [{ topic: 'data-science', n: 1 }]);
  u.classes.push({ lesson: 'formula1-5', date: '2026-12-03', values: {} });
  assert.strictEqual(YE.planNext(u, cat, index).n, 2, 'the position stays on the missing session');
  const withDaily = { lessons: Object.assign({ 'daily-life': [2, 4] }, index.lessons) };
  p = YE.planNext(u, cat, withDaily);
  assert.strictEqual(p.fallback, 'daily-life'); assert.strictEqual(p.why, 'unwritten');
  const s = YE.newProfile(); s.topics = ['soccer'];
  s.classes = [1, 2, 3].map(k => ({ lesson: 'soccer-' + k, date: '2026-12-03', values: {} }));
  p = YE.planNext(s, short, withDaily);
  assert.strictEqual(p.n, 4); assert.strictEqual(p.fallback, 'daily-life'); assert.strictEqual(p.why, 'ends');
  const none = YE.newProfile(); none.topics = ['health'];
  p = YE.planNext(none, cat, index);
  assert.deepStrictEqual(p.others, ['formula1', 'data-science']);
});
test('whole topics: every session in order, and a short topic says where it ends', () => {
  const whole = { lessons: { formula1: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], music: [1, 2, 3] } };
  const u = YE.newProfile(); u.topics = ['formula1'];
  for (let k = 1; k <= 12; k++) {
    const p = YE.planNext(u, cat, whole);
    assert.strictEqual(p.n, k); assert.deepStrictEqual(p.skins, ['formula1']); assert.deepStrictEqual(p.others, []);
    u.classes.push({ lesson: 'formula1-' + k, date: '2026-12-03', values: {} });
  }
  assert.strictEqual(YE.planNext(u, cat, whole).finished, true);
  const m = YE.newProfile(); m.topics = ['music'];
  m.classes = [1, 2, 3].map(k => ({ lesson: 'music-' + k, date: '2026-12-03', values: {} }));
  const p = YE.planNext(m, short, whole);
  assert.deepStrictEqual([p.n, p.why, p.fallback, p.others], [4, 'ends', null, ['formula1']]);
});
test('tester round 3, p8: what the learner told of themselves reaches the tutor whole, up to 300 characters', () => {
  const said = 'Trabajo en marketing digital, me gusta la música clásica y mis gatos. Estoy estudiando para la certificación de AWS, análisis de datos, SQL y Python. Me gusta cocinar, viajar y ver series';
  assert.ok(handoff.limits.about >= 300, 'a first-run sentence of a few interests fits: ' + handoff.limits.about);
  const t = YE.buildHandoff(handoff, 'primeras', five, 'Ana', 'Ciencia de datos, semana 1, clase 2: x', { about: said }).text;
  assert.ok(t.includes(`Lo que conté de mí: "${said}"`), 'her cooking, travel and series reach the tutor: ' + t.slice(0, 500));
  assert.ok(YE.buildHandoff(handoff, 'primeras', five, 'Ana', 'x', { about: said + ' '.repeat(2) + 'y'.repeat(400) }).text.includes('…"'), 'a longer one is still cut, with «…»');
});
test('a note where nothing was reached never reads "0 de 0"', () => {
  const t = YE.buildHandoff(handoff, 'primeras', five, 'Camila', 'Fórmula 1, clase 2', { last: { title: 'Yo y mi tema', ok: 0, total: 0, comment: 'x' } }).text;
  assert.ok(t.includes('CLASE PASADA: Yo y mi tema.\n') && !t.includes('0 de 0'), t);
});
/* The page's own buildFor (js/app/classes.js, run in a vm with the few page names it reads): the thread between
   sessions (docs/chatgpt-class.md). Tester round 3, M7: A talked after class 1 only, and class 8's text forgot it,
   although the postcard had promised «Se lo recuerdo la próxima vez que conversen». */
test('tester round 3, M7: the last talk\'s note reaches the next talk, whatever classes came between', () => {
  const vm = require('vm');
  const COMMENT = 'Me contaste que tu gata Mishi duerme sobre tu teclado mientras trabajas en marketing.';
  const vals = { 'data-science': { role: 'a data scientist', tool: 'Python', task: 'make charts', like: 'my job', likework: 'in a team', dislike: 'long meetings', field: 'interesting',
    skill: 'Python', what: 'a chart', reason: 'I like it', second: 'Python', mate: 'Mishi', 'pron:mate': 'she', rel: 'boss', trait: 'smart', group: 'my team', meetday: 'every day',
    teamsize: 'two', time: 'at nine', place: 'at the office', feel: 'busy', week: 'busy', meet: 'long', wherey: 'at the office' } };
  const textFor = (classes, ci) => {
    const user = Object.assign(YE.newProfile(), { name: 'Ana', door: 'otra-vez', topics: ['data-science'], vals, classes });
    user.set.g = 'she';
    const lessons = {};
    for (const c of classes) lessons[c.lesson] = lesson(c.lesson);
    const sb = { L: YE, C: { lessons, handoff }, user, today: () => '2026-12-06', topicName: id => cat.topics.find(t => t.id === id).name_es,
      Vfor: l => YE.valuesFor(l, user.vals[l.topic], { name: user.name, row: null }), backText: () => 'toca «◀ WhatsApp», arriba a la izquierda de la pantalla' };
    vm.createContext(sb);
    vm.runInContext(fs.readFileSync(path.join(root, 'js', 'app', 'classes.js'), 'utf8') + '\nthis.buildFor = buildFor;', sb);
    return sb.buildFor(ci).text;
  };
  const days = ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-02', '2026-12-04', '2026-12-05', '2026-12-06'];
  const A = () => days.map((date, i) => ({ lesson: 'data-science-' + (i + 1), date, t: lesson('data-science-' + (i + 1)).title_es, n: 3, values: {} }));
  const note = { ok: [1, 2], review: [3], skipped: [], comment: COMMENT };
  // Class 1 with a talk and its note; classes 2 to 7 alone; class 8's text carries the note.
  let cs = A(); cs[0].note = note;
  let t = textFor(cs, 7);
  assert.ok(t.includes(`CLASE PASADA: ${cs[6].t}. Mi profe anotó: "${COMMENT}"\n`), t.slice(0, 900));
  assert.ok(!/Me salieron/.test(t.split('CLASE PASADA')[1].split('\n')[0]), 'nothing is said of how a class without a talk went');
  // The class right before had the talk: as before, how it went and the note.
  cs = A(); cs[6].note = note;
  assert.ok(textFor(cs, 7).includes(`CLASE PASADA: ${cs[6].t}. Me salieron varias frases; algunas quedaron para repasar. Mi profe anotó: "${COMMENT}"\n`));
  // A later talk with the two taps is the last talk: its own line, and the older note is not carried again.
  cs = A(); cs[0].note = note; cs[4].self = { how: 'bien' };
  t = textFor(cs, 7);
  assert.ok(t.includes(`CLASE PASADA: ${cs[6].t}.\n`) && !t.includes('Mi profe anotó'), t.slice(0, 900));
  // A talk where nothing was reached: its note still travels (the postcard promised it too), never as a count.
  cs = A(); cs[6].note = { ok: [], review: [], skipped: [1, 2, 3], comment: COMMENT };
  t = textFor(cs, 7);
  assert.ok(t.includes(`CLASE PASADA: ${cs[6].t}. Mi profe anotó: "${COMMENT}"\n`) && !t.includes('0 de 0'), t.slice(0, 900));
  // No talk yet: the title alone, as before.
  assert.ok(textFor(A(), 7).includes(`CLASE PASADA: ${A()[6].t}.\n`));
  // A title that is a question keeps its own mark, with no full stop after it (tester round 4, p9: «¿Tienes mascota?.»).
  cs = A(); cs[0].note = note; cs[6].t = '¿Tienes mascota?';
  t = textFor(cs, 7);
  assert.ok(t.includes(`CLASE PASADA: ¿Tienes mascota? Mi profe anotó: "${COMMENT}"\n`) && !t.includes('?.'), t.slice(0, 900));
  cs = A(); cs[6].t = 'Me encanta cocinar!';
  assert.ok(textFor(cs, 7).includes('CLASE PASADA: Me encanta cocinar!\n'));
});
test('the week line, the log and seven-day recall', () => {
  const u = YE.newProfile();
  assert.strictEqual(YE.weekLine(u, '2026-12-10'), '');
  YE.addLog(u, '2026-12-03', 'lesson'); YE.addLog(u, '2026-12-03', 'lesson'); YE.addLog(u, '2026-12-08', 'song', 1); YE.addLog(u, '2026-12-10', 'song', 2);
  assert.strictEqual(u.log.length, 3); assert.strictEqual(u.days, 3);
  u.ms.caught_word = { d: '2026-12-08' }; u.ms.said_it = { d: '2026-12-08' };
  assert.strictEqual(YE.weekLine(u, '2026-12-10'), 'Tuve inglés 2 días. Reconocí una palabra mía en una canción o un video.');
  YE.learn(u, 'formula1-1.p1', '2026-12-03');
  assert.deepStrictEqual(YE.duePhrases(u, '2026-12-03'), []);
  assert.deepStrictEqual(YE.duePhrases(u, '2026-12-04'), ['formula1-1.p1']);
  YE.recallResult(u, 'formula1-1.p1', true, '2026-12-04');
  assert.deepStrictEqual(u.ph['formula1-1.p1'], ['2026-12-03', 2, '2026-12-06', 0]);
  YE.recallResult(u, 'formula1-1.p1', false, '2026-12-06');
  assert.deepStrictEqual(u.ph['formula1-1.p1'].slice(1, 3), [1, '2026-12-06']);
  YE.recallResult(u, 'formula1-1.p1', true, '2026-12-11');
  assert.strictEqual(YE.recalled7(u), 1);
});
test('a version-1 profile is converted and a full profile fits the server limit', () => {
  const m = YE.migrate({ name: 'Camila', level: 'basico', about: 'Me gusta la Fórmula 1 y soy data scientist', xp: 40, lessons: 2, facts: [{ when: '3-12-2026', topic: 'futbol', es: 'x' }] });
  assert.strictEqual(m.from, 'v1'); assert.strictEqual(m.profile.door, 'otra-vez'); assert.strictEqual(m.profile.classes.length, 0);
  assert.strictEqual(m.profile.about, 'Me gusta la Fórmula 1 y soy data scientist');
  for (const bad of [null, 3, 'x', [], {}, { name: '' }, { name: 5 }]) assert.strictEqual(YE.migrate(bad).profile, null);
  const again = YE.migrate(JSON.parse(JSON.stringify(Object.assign(YE.newProfile(), { name: 'Ana', door: 'cero', classes: 'broken', set: { pace: 5 } }))));
  assert.strictEqual(again.from, 'v2'); assert.deepStrictEqual(again.profile.classes, []); assert.strictEqual(again.profile.set.pace, 5);
  // The heaviest plausible learner: every session done twice over, long names, a long note on every class.
  const u = YE.newProfile(); u.name = 'W'.repeat(30); u.about = 'á'.repeat(600); u.topics = cat.topics.map(t => t.id);
  for (let k = 1; k <= 24; k++) {
    const id = (k <= 12 ? 'formula1-' : 'data-science-') + (k <= 12 ? k : k - 12);
    u.classes.push({ lesson: id, date: '2026-12-03', t: 'T'.repeat(40), n: 5, values: { a: 'W'.repeat(24), b: 'W'.repeat(24), c: 'W'.repeat(24), d: 'W'.repeat(24) },
      note: { ok: [1, 2, 3], review: [4], skipped: [5], comment: 'ñ'.repeat(200), raw: 'ñ'.repeat(300) } });
    for (let j = 1; j <= 5; j++) YE.learn(u, id + '.p' + j, '2026-12-03');
    u.vals[id] = { a: 'W'.repeat(24), b: 'W'.repeat(24), c: 'W'.repeat(24), d: 'W'.repeat(24) };
  }
  for (let d = 0; d < 200; d++) YE.addLog(u, YE.addDays('2026-12-03', d), 'song', 1);
  YE.MILESTONES.forEach(m2 => { u.ms[m2.id] = { d: '2026-12-03', w: 'ñ'.repeat(80) }; });
  assert.ok(YE.bytes(u) > 32768, 'the test profile starts too big');
  YE.fitProfile(u);
  assert.ok(YE.bytes(u) <= 32768, 'after trimming it fits: ' + YE.bytes(u));
  assert.strictEqual(u.classes.length, 24); assert.ok(u.classes[23].note.raw);
  assert.ok(YE.MILESTONES.every(m2 => u.ms[m2.id].w === 'ñ'.repeat(80)), 'a moment and its note are never trimmed (tester round 1, t2 F1)');
});
test('the text size follows the phone\'s own until the learner picks one; a Grande or Muy grande from before stays a choice', () => {
  // The iPhone's body text at each step of Text Size and then Larger Text, in px (17 is iOS's default).
  const ios = [[14, 0], [15, 0], [16, 0], [17, 0], [19, 1], [21, 1], [23, 2], [28, 2], [33, 2], [40, 2], [47, 2], [53, 2]];
  for (const [px, big] of ios) assert.strictEqual(YE.phoneBig(px), big, px + ' px');
  // Up to 18 px Normal, 19 to 22 Grande, 23 or more Muy grande and never past it; a size not known is Normal.
  const edges = [[18, 0], [18.4, 0], [18.5, 1], [22, 1], [22.4, 1], [22.5, 2], [200, 2], [0, 0], [1, 0], [NaN, 0], [undefined, 0], [null, 0]];
  for (const [px, big] of edges) assert.strictEqual(YE.phoneBig(px), big, String(px));
  // No profile yet (the landing, the first run), and a profile that never picked: the phone's size.
  assert.strictEqual(YE.bigNow(null, 23), 2);
  assert.strictEqual(YE.bigNow(YE.newProfile().set, 21), 1);
  assert.strictEqual(YE.bigNow(YE.newProfile().set, 0), 0, 'the phone\'s size not known: Normal, as before');
  assert.strictEqual(YE.newProfile().set.bigPick, 0);
  // A pick in «Sobre mí» wins from then on, Normal included.
  assert.strictEqual(YE.bigNow({ big: 0, bigPick: 1 }, 28), 0);
  assert.strictEqual(YE.bigNow({ big: 1, bigPick: 1 }, 14), 1);
  assert.strictEqual(YE.bigNow({ big: 2, bigPick: 1 }, 0), 2);
  assert.strictEqual(YE.bigNow({ big: 7, bigPick: 1 }, 0), 2, 'never past Muy grande');
  // Profiles from before bigPick: their Grande and Muy grande were picked and stay; their Normal follows the phone.
  const before = big => YE.migrate(JSON.parse(JSON.stringify({ v: 2, name: 'Raúl', set: { pace: 3, big } }))).profile.set;
  assert.deepStrictEqual([0, 1, 2].map(big => [YE.bigFollows(before(big)), YE.bigNow(before(big), 23), YE.bigNow(before(big), 17)]),
    [[true, 2, 0], [false, 1, 1], [false, 2, 2]]);
  const picked = YE.migrate(JSON.parse(JSON.stringify({ v: 2, name: 'Raúl', set: { big: 0, bigPick: 1 } }))).profile.set;
  assert.deepStrictEqual([picked.bigPick, YE.bigNow(picked, 23)], [1, 0], 'the pick is kept with the profile');
});
test('the animal and its keepsakes: read from what was lived, files exist, older profiles migrate, the profile stays small', () => {
  const avatars = path.join(root, 'assets', 'avatars');
  // every animal and every keepsake has its file; the ids agree with the moments and the checkpoints
  for (const a of YE.ANIMALS) for (const id of [a.id, a.id + '.paw']) assert.ok(fs.existsSync(path.join(avatars, YE.avatarFile(id))), id);
  assert.strictEqual(YE.ANIMALS[0].id, 'cat-orange', 'a cat comes first');
  for (const k of YE.KEEPSAKES) {
    assert.ok(fs.existsSync(path.join(avatars, YE.avatarFile(k.item))), k.item);
    assert.ok(YE.AVATAR_SLOTS.includes(k.slot) && YE.avatarFile(k.item).startsWith('items/' + k.slot + '/'), k.item + ' is in its slot');
    assert.ok(/^(De|Del) /.test(k.mem) && !/[.!]$/.test(k.mem), k.mem);
  }
  assert.ok(fs.existsSync(path.join(avatars, YE.avatarFile('bg-cream'))));
  assert.deepStrictEqual(YE.KEEPSAKES.filter(k => k.ev.startsWith('ms:')).map(k => k.ev.slice(3)), YE.MILESTONES.map(m => m.id), 'one keepsake per moment');
  assert.deepStrictEqual(YE.KEEPSAKES.filter(k => k.ev.startsWith('cp:')).map(k => k.ev.slice(3)), Object.keys(YE.CHECKPOINTS), 'one per checkpoint');
  assert.strictEqual(new Set(YE.KEEPSAKES.map(k => k.item)).size, YE.KEEPSAKES.length);
  // no file of the folder is unused: the site stays light
  const used = new Set(YE.ANIMALS.flatMap(a => [a.id, a.id + '.paw']).concat(YE.KEEPSAKES.map(k => k.item), 'bg-cream').map(YE.avatarFile));
  const onDisk = fs.readdirSync(avatars, { recursive: true }).map(f => String(f).replace(/\\/g, '/')).filter(f => f.endsWith('.svg'));
  assert.deepStrictEqual(onDisk.filter(f => !used.has(f)), []);
  assert.ok(onDisk.reduce((sum, f) => sum + fs.statSync(path.join(avatars, f)).size, 0) < 80000, 'under 80 kB of pictures');

  // nothing lived, nothing kept
  const u = YE.newProfile(); u.name = 'Ana';
  assert.strictEqual(u.avatar, null);
  assert.deepStrictEqual(YE.keepsakesOf(u), []);
  assert.deepStrictEqual(YE.avatarLayers(u, 'cat-orange'), ['items/background/bg-cream.svg', 'bases/cat-orange.svg']);
  assert.strictEqual(YE.avatarLabel(u, 'cat-orange'), 'Gato naranja');
  // a profile from before the animals: its moments, checkpoint and tutor class are already keepsakes
  u.ms.caught_word = { d: '2026-12-02', w: 'En la radio' }; u.ms.said_it = { d: '2026-12-01' }; u.ms.by_accident = { d: '2026-12-05' };
  u.cp[6] = { d: '2026-12-04', heard: 5, of: 6, recall: 4 };
  u.classes.push({ lesson: 'formula1-1', date: '2026-11-30', t: 'x', n: 3, values: {} }, { lesson: 'formula1-2', date: '2026-12-01', t: 'x', n: 3, values: {}, self: { how: 'ok' } });
  const m = YE.migrate(JSON.parse(JSON.stringify(u))).profile;
  assert.strictEqual(m.avatar, null, 'not asked yet');
  assert.deepStrictEqual(YE.keepsakesOf(m).map(k => [k.ev, k.d]), [['ms:said_it', '2026-12-01'], ['tutor', '2026-12-01'], ['ms:caught_word', '2026-12-02'], ['cp:6', '2026-12-04'], ['ms:by_accident', '2026-12-05']]);
  assert.strictEqual(YE.keepsakesOf(m).find(k => k.ev === 'ms:caught_word').w, 'En la radio');
  // it wears the newest of each slot until the learner chooses
  m.avatar = { b: 'dog-quiltro', w: {} };
  assert.deepStrictEqual(YE.wornItems(m), { background: 'bg-night', head: 'head-headphones', held: 'held-book' });
  assert.deepStrictEqual(YE.avatarLayers(m, 'dog-quiltro'), ['items/background/bg-night.svg', 'bases/dog-quiltro.svg', 'items/head/head-headphones.svg', 'items/held/held-book.svg', 'bases/dog-quiltro.paw.svg']);
  assert.strictEqual(YE.avatarLabel(m, 'dog-quiltro'), 'Perro mestizo con audífonos y libro, sobre un fondo de noche estrellada');
  m.avatar.w = { held: 'held-vinyl', head: '', background: 'bg-library' };   // a choice, nothing, and an item not lived
  assert.deepStrictEqual(YE.wornItems(m), { held: 'held-vinyl' });
  assert.strictEqual(YE.avatarLabel(m, 'dog-quiltro'), 'Perro mestizo con disco de vinilo');
  assert.deepStrictEqual(YE.avatarLayers(m, 'dog-quiltro', YE.KEEPSAKES[0]), ['items/background/bg-cream.svg', 'bases/dog-quiltro.svg', 'items/held/held-hello.svg', 'bases/dog-quiltro.paw.svg']);
  // what is stored is cleaned on the way in, and survives a round trip
  const back = YE.migrate(JSON.parse(JSON.stringify(m))).profile;
  assert.deepStrictEqual(back.avatar, { b: 'dog-quiltro', w: { held: 'held-vinyl', head: '', background: 'bg-library' } });
  for (const [stored, want] of [[{ b: 'dragon', w: { held: 'held-trophy', hat: 'x' }, extra: 'y'.repeat(999) }, { b: '', w: {} }], [{ b: '' }, { b: '', w: {} }], ['cat', null], [[1], null], [undefined, null]])
    assert.deepStrictEqual(YE.migrate(Object.assign(JSON.parse(JSON.stringify(u)), { avatar: stored })).profile.avatar, want);
  assert.ok(YE.bytes(back.avatar) < 120, 'the animal takes ' + YE.bytes(back.avatar) + ' bytes of the profile');
});
test('the animal is offered at the end of week 1, once more at the end of week 3 after "Ahora no", then never', () => {
  const u = YE.newProfile(); u.name = 'Ana';
  for (const id of ['formula1-1', 'formula1-5', 'repaso-u3', 'minuto-u2', 'formula1-12', 'minuto-u4', 'vuelta-u1']) assert.strictEqual(YE.animalOfferDue(u, id), false, id);
  assert.ok(YE.animalOfferDue(u, 'formula1-6'), 'the end of week 1, in any topic');
  assert.ok(YE.animalOfferDue(u, 'minuto-u3'), 'a profile never asked is asked at the end of week 3');
  u.avatar = { b: '', w: {}, n: 1 };   // "Ahora no" at the end of week 1
  assert.strictEqual(YE.animalOfferDue(u, 'cooking-6'), false, 'once in week 1');
  assert.ok(YE.animalOfferDue(u, 'minuto-u3'), 'once more at the end of week 3');
  assert.deepStrictEqual(YE.migrate(JSON.parse(JSON.stringify(u))).profile.avatar, { b: '', w: {}, n: 1 }, 'kept after a reload');
  u.avatar = { b: '', w: {} };   // "Ahora no" twice, or "No tengo mascota"
  assert.strictEqual(YE.animalOfferDue(u, 'minuto-u3'), false, 'then never');
  u.avatar = { b: 'owl', w: {}, n: 1 };
  assert.strictEqual(YE.animalOfferDue(u, 'minuto-u3'), false, 'an animal chosen is never offered again');
  assert.deepStrictEqual(YE.migrate(JSON.parse(JSON.stringify(u))).profile.avatar, { b: 'owl', w: {} });
  // after a pet that died, the first animals offered are never a dog or a cat
  u.lost = 1;
  assert.ok(YE.animalsFor(u).slice(0, 3).every(a => !/^(cat|dog)-/.test(a.id)), YE.animalsFor(u).map(a => a.id).join());
  const v = YE.newProfile(); v.about = 'Tuve una perra, la Kira, que se murió el año pasado.';
  assert.ok(!/^(cat|dog)-/.test(YE.animalsFor(v)[0].id), 'also when the learner only told it');
});
test('a generated topic joins the catalogue, takes the generic topic\'s place, and leaves when withdrawn', () => {
  const gcat = JSON.parse(JSON.stringify(cat)), index = { lessons: { 'my-interest': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 'daily-life': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] } };
  const fx = JSON.parse(fs.readFileSync(path.join(root, 'backend/generator/example_set.json'), 'utf8')).topic;
  const entry = Object.assign({}, fx, { id: 'gen-vegetable-garden', sessions: 3, path: 'content/generated/gen-vegetable-garden/', lessons: [1, 2, 3], generated: true, row: 'chess' });
  const bad = [{ id: 'formula1', path: 'content/generated/formula1/', lessons: [1], name_es: 'x' }, { id: 'gen-x', path: '../../evil/', lessons: [1], name_es: 'x' },
    { id: 'gen-y', path: 'content/generated/gen-y/', lessons: [], name_es: 'y' }, null, 'gen-z'];
  assert.deepStrictEqual(YE.mergeGenerated(gcat, index, { topics: bad.concat(entry, entry) }), ['gen-vegetable-garden']);
  assert.deepStrictEqual(YE.mergeGenerated(gcat, index, null), []);
  assert.strictEqual(gcat.topics.filter(t => t.id === 'formula1').length, 1, 'a hand-made topic is never replaced');
  assert.deepStrictEqual(index.lessons['gen-vegetable-garden'], [1, 2, 3]);
  assert.deepStrictEqual(YE.matchTopics('me encanta la horticultura', gcat), ['gen-vegetable-garden']);
  const u = YE.newProfile(); u.name = 'Ana'; u.interests = ['chess'];
  assert.deepStrictEqual(YE.genReport(u), { row: 'chess' });
  assert.deepStrictEqual(YE.planNext(u, gcat, index).skins, ['my-interest']);
  u.topics = ['gen-vegetable-garden']; u.gen = { use: 'gen-vegetable-garden' };
  assert.deepStrictEqual(YE.planNext(u, gcat, index).skins, ['gen-vegetable-garden']);
  for (const n of [1, 2, 3]) u.classes.push({ lesson: 'gen-vegetable-garden-' + n, date: '2026-12-0' + n, t: 'x', n: 3, values: {} });
  assert.deepStrictEqual([YE.planNext(u, gcat, index).skins, YE.planNext(u, gcat, index).fallback], [[], 'daily-life'], 'session 4: on as before');
  const gone = YE.newProfile(); gone.name = 'Bo'; gone.interests = ['chess']; gone.topics = ['gen-withdrawn']; gone.gen = { use: 'gen-withdrawn' };
  assert.deepStrictEqual(YE.planNext(gone, gcat, index).skins, ['my-interest'], 'a withdrawn topic leaves the generic one');
  const free = YE.newProfile(); free.name = 'Cy'; free.unmatched = true; free.about = '  me gusta la cetrería  ';
  assert.deepStrictEqual(YE.genReport(free), { text: 'me gusta la cetrería' });
  free.unmatched = false; assert.strictEqual(YE.genReport(free), null);
  assert.deepStrictEqual(YE.migrate(JSON.parse(JSON.stringify(u))).profile.gen, { use: 'gen-vegetable-garden' });
});
test('a generated topic whose name or emoji is not plain text is skipped (tester sec, S-1)', () => {
  // The name and the emoji come from a model fed by a stranger's words; the page also escapes both wherever it shows them.
  const gcat = JSON.parse(JSON.stringify(cat)), index = { lessons: {} };
  const t = (id, name_es, emoji) => ({ id, name_es, emoji, kind: 'hobby', path: `content/generated/${id}/`, lessons: [1, 2, 3], generated: true });
  const got = YE.mergeGenerated(gcat, index, { topics: [
    t('gen-a', 'Apicultura<img src=x onerror=X(1)>', '🐝'), t('gen-b', 'Marketing & ventas', '📈'), t('gen-c', 'Ajedrez', '♟️<img src=x onerror=X(2)>'),
    t('gen-d', 'Ajedrez', 'ajedrez'), t('gen-e', 'Ajedrez', ''), t('gen-f', 'Ajedrez', undefined), t('gen-g', 'x'.repeat(61), '🐝'),
    t('gen-h', 'Apicultura', '🐝'), t('gen-i', 'Mi familia', '👨‍👩‍👧‍👦'), t('gen-j', 'Chile', '🇨🇱'), t('gen-k', 'Viajes', '✈️')] });
  assert.deepStrictEqual(got, ['gen-h', 'gen-i', 'gen-j', 'gen-k']);
  for (const e of ['⚽', '🏎️', '☀️', '🗂️', '⭐', '👍🏽', '🏴󠁧󠁢󠁳󠁣󠁴󠁿']) assert.ok(YE.isEmoji(e), e);
  for (const e of ['a', '<b>', '\u200d', '\ufe0f', ' 🐝', '1️⃣', '🐝'.repeat(11), 7, null]) assert.ok(!YE.isEmoji(e), JSON.stringify(e));
  // every topic of the shipped catalogue has one, and so do the generated topics published so far
  for (const x of cat.topics) assert.ok(YE.isEmoji(x.emoji), x.id);
  const live = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'live-generated-catalogue.json'), 'utf8'));
  assert.deepStrictEqual(YE.mergeGenerated(JSON.parse(JSON.stringify(cat)), { lessons: {} }, live), live.topics.map(x => x.id));
});
test('a failed interest is asked again on a later day, also after «Entendido», quietly and twice at most (one held at the cap, every day)', () => {
  const u = YE.newProfile(); u.name = 'Ana'; u.interests = ['news']; u.asked = ['row:news'];
  u.own = [{ w: 'Marketing digital', t: 'office', b: 1 }]; u.topics = ['office'];
  u.gen = { src: 'row:news', near: 'my-interest', tried: '2026-12-05', on: true, state: 'failed', key: 'row:news' };
  const ask = (day, now) => { const a = YE.genAsk(u, day, now); return a && [a.want.id, a.quiet]; };
  assert.deepStrictEqual(ask('2026-12-05'), null, 'never twice the same day');
  assert.deepStrictEqual(ask('2026-12-06'), ['row:news', false], 'unread: asked again the next day, as before');
  u.gen.ok = 1;   // «Entendido»: the note said "Lo intentamos de nuevo otro día, sin que hagas nada"
  assert.deepStrictEqual(ask('2026-12-06'), ['row:news', true], 'read: asked again all the same, quietly');
  assert.ok(!YE.genOpen(u.gen), 'and home has nothing to say about it');
  u.gen.retry = 1; u.gen.err = 1; u.gen.tried = '2026-12-06';   // that report did not get through
  assert.deepStrictEqual(ask('2026-12-06', true), null, 'not again the same day, even after the learner acts');
  assert.deepStrictEqual(ask('2026-12-07'), ['row:news', true], 'the next day, still quietly');
  u.gen = Object.assign(u.gen, { err: 0, retry: 2, state: 'failed', tried: '2026-12-07' });
  assert.deepStrictEqual(ask('2026-12-08'), ['w:marketing digital', false], 'after two quiet tries, the next interest');
  for (const state of ['declined', 'rejected', 'failed-review', 'withdrawn']) {   // final: never asked again
    u.gen = { src: 'row:news', tried: '2026-12-05', on: true, state, key: 'row:news', ok: 1 };
    assert.deepStrictEqual(ask('2026-12-06'), ['w:marketing digital', false], state);
  }
  u.gen = { src: 'row:news', tried: '2026-12-05', on: true, state: 'capped', key: 'row:news', ok: 1 };
  assert.deepStrictEqual(ask('2026-12-06'), ['row:news', true], 'capped may change too');
  u.gen = Object.assign(u.gen, { retry: 5, tried: '2026-12-09' });   // new topics wait alike until the month has room
  assert.deepStrictEqual(ask('2026-12-10'), ['row:news', true], 'held at the month\'s cap: asked quietly every day until it starts');
  assert.deepStrictEqual(ask('2026-12-09'), null, 'once a day');
  u.gen = { src: 'row:news', tried: '2026-12-05', on: true, state: 'running', key: 'row:news' };
  assert.deepStrictEqual(ask('2026-12-06'), null, 'being written: nothing to ask');
});
test('a generated topic goes on past session 3, one week ahead of its learner (course plan, decision 5)', () => {
  const gcat = JSON.parse(JSON.stringify(cat)), upto = k => Array.from({ length: k }, (_, i) => i + 1);
  const index = { lessons: { 'daily-life': upto(52), 'my-interest': upto(12) } };
  const entry = { id: 'gen-history', name_es: 'Historia', emoji: '📜', kind: 'hobby', path: 'content/generated/gen-history/', lessons: [1, 2, 3], generated: true };
  assert.deepStrictEqual(YE.mergeGenerated(gcat, index, { topics: [entry] }), ['gen-history']);
  const u = YE.newProfile(); u.name = 'Ana'; u.topics = ['gen-history']; u.gen = { use: 'gen-history' };
  assert.deepStrictEqual(YE.genUnitsWanted(u, gcat, index), [], 'week 1: nothing to ask yet');
  const did = (topic, n) => u.classes.push({ lesson: topic + '-' + n, date: '2026-12-01', t: 'x', n: 3, values: {} });
  for (const n of [1, 2, 3]) did('gen-history', n);
  for (const n of [4, 5, 6]) did('daily-life', n);
  assert.deepStrictEqual(YE.genUnitsWanted(u, gcat, index), [{ topic: 'gen-history', unit: 3, missing: 3 }], 'week 2 asks for week 3');
  for (const n of [7, 8, 9, 10, 11, 12]) did('daily-life', n);
  let plan = YE.planNext(u, gcat, index);
  assert.deepStrictEqual([plan.n, plan.strand, plan.skins, plan.fallback], [13, 'topic', [], 'daily-life'], 'not written yet: daily-life meanwhile');
  assert.deepStrictEqual(YE.genUnitsWanted(u, gcat, index), [{ topic: 'gen-history', unit: 4, missing: 3 }], 'week 3 asks for week 4; week 3 first');
  // Published: read again, the catalogue adds weeks 3 and 4 (topic strand only, never past week 12), and nothing twice.
  const later = Object.assign({}, entry, { lessons: [1, 2, 3, 13, 15, 14, 17, 19, 53, 0] });
  assert.deepStrictEqual(YE.mergeGenerated(gcat, index, { topics: [later] }), []);
  assert.deepStrictEqual(index.lessons['gen-history'], [1, 2, 3, 13, 15, 17, 19]);
  assert.strictEqual(gcat.topics.filter(t => t.id === 'gen-history').length, 1);
  assert.strictEqual(YE.topicById(gcat, 'gen-history').sessions, 3, 'its own sessions are still 1 to 3');
  plan = YE.planNext(u, gcat, index);
  assert.deepStrictEqual([plan.n, plan.skins], [13, ['gen-history']]);
  assert.deepStrictEqual(YE.genUnitsWanted(u, gcat, index), [], 'weeks 3 and 4 are there');
  did('gen-history', 13); did('daily-life', 14);
  assert.deepStrictEqual(YE.planNext(u, gcat, index).skins, [], 'Tu repaso next');
  // A hand-made topic is never touched, and a topic the learner did not take is not asked for.
  assert.deepStrictEqual(YE.mergeGenerated(gcat, index, { topics: [{ id: 'gen-x', path: 'content/generated/gen-x/', lessons: [13, 15], name_es: 'x' }] }), [], 'no sessions 1 to 3');
  const other = YE.newProfile(); other.name = 'Bo'; other.topics = ['soccer'];
  for (const n of upto(12)) other.classes.push({ lesson: 'soccer-' + n, date: '2026-12-01', t: 'x', n: 3, values: {} });
  assert.deepStrictEqual(YE.genUnitsWanted(other, gcat, index), []);
  // What the page keeps about the week it asked for comes back after a reload.
  u.gu = { 'gen-history': { u: 5, s: 'running', k: 'unit:gen-history:5', t: '2026-12-05' } };
  assert.deepStrictEqual(YE.migrate(JSON.parse(JSON.stringify(u))).profile.gu, u.gu);
  assert.deepStrictEqual(YE.newProfile().gu, {});
});
/* Where an interest goes (docs/lesson-generator.md lists these fifteen): the topic, and whether a topic of its
   own is asked for. want: the words sent to the generator; near: the broad topic the learner starts with. */
const WHERE = [
  ['marketing digital', { topics: ['office'], want: 'Marketing digital', near: 'office' }],
  ['contabilidad', { topics: ['office'], want: 'Contabilidad', near: 'office' }],
  ['fotografía', { topics: [], row: 'photography' }],
  ['yoga', { topics: ['fitness'], want: 'Yoga', near: 'fitness' }],
  ['mecánica', { topics: ['cars'], want: 'Mecánica', near: 'cars' }],
  ['enfermería', { topics: ['health'] }],
  ['minería', { topics: ['trades'], want: 'Minería', near: 'trades' }],
  ['gasfitería', { topics: ['trades'] }],
  ['repostería', { topics: ['cooking'] }],
  ['psicología', { topics: ['health'], want: 'Psicología', near: 'health' }],
  ['natación', { topics: ['fitness'], want: 'Natación', near: 'fitness' }],
  ['peluquería', { topics: [], row: 'hair' }],
  ['corretaje de propiedades', { topics: [] }],
  ['turismo', { topics: ['hospitality'] }],
  ['fútbol', { topics: ['soccer'] }]
];
test('where an interest goes: the topic itself, a broad topic plus a request, a row, or nothing', () => {
  for (const [text, x] of WHERE) {
    const f = YE.finds(text, cat), rows = YE.findRows(text, interests);
    assert.deepStrictEqual([...new Set(f.map(o => o.t))], x.topics, text);
    assert.deepStrictEqual(YE.matchTopics(text, cat), x.topics, text);
    const broad = f.filter(o => o.b);
    assert.deepStrictEqual(broad.map(o => [o.w, o.t]), x.want ? [[x.want, x.near]] : [], text + ': broad');
    assert.deepStrictEqual(rows.map(o => o.t), x.row ? ['row:' + x.row] : [], text + ': row');
    // What the page sends: her words and the broad topic; the row; or, when nothing matched, the text itself.
    const u = YE.newProfile(); u.name = 'Ana'; u.about = text; u.topics = x.topics.slice(); u.own = f; u.interests = rows.map(o => o.t.slice(4));
    u.unmatched = !f.length && !rows.length;
    assert.deepStrictEqual(YE.genReport(u), x.want ? { text: x.want, near: x.near } : x.row ? { row: x.row } : u.unmatched ? { text } : null, text + ': request');
  }
  // In a sentence: her own words, never past a word that is not part of the name, never past punctuation.
  const own = t => YE.finds(t, cat).map(o => [o.t, o.w, o.b]);
  assert.deepStrictEqual(own('Trabajo en marketing digital para una empresa'), [['office', 'Marketing digital', 1]]);
  assert.deepStrictEqual(own('Trabajo en una oficina, en el área de marketing digital'), [['office', 'Oficina', 0], ['office', 'Marketing digital', 1]]);
  assert.deepStrictEqual(own('Soy contadora en una empresa de retail'), [['office', 'Contadora', 1], ['sales', 'Retail', 0]]);
  assert.deepStrictEqual(own('me gusta el yoga los martes, y hago natación 3 veces'), [['fitness', 'Yoga', 1], ['fitness', 'Natación', 1]]);
  assert.deepStrictEqual(own('soy guardia de seguridad'), [['trades', 'Guardia de seguridad', 1]]);
  assert.deepStrictEqual(own('soy abogada de familia'), [['office', 'Abogada de familia', 1], ['family', 'Familia', 0]]);
  // The words the matcher reads are the ones kept, one for one.
  for (const t of cat.tests) {
    assert.strictEqual(' ' + YE.textWords(t.text).map(w => w.f).join(' ') + ' ', YE.normText(t.text), t.text);
    assert.deepStrictEqual([...new Set(YE.finds(t.text, cat).map(o => o.t))], YE.matchTopics(t.text, cat), t.text);
  }
  // Every broad keyword is one of its topic's keywords, and no topic is broad all over.
  for (const t of cat.topics) { for (const b of t.broad || []) assert.ok(t.keywords.includes(b), t.id + ': ' + b); assert.ok((t.broad || []).length < Math.max(1, t.keywords.length), t.id); }
  // A topic written since for those words is the topic itself: nothing more is asked for.
  const later = JSON.parse(JSON.stringify(cat));
  later.topics.push({ id: 'gen-digital-marketing', kind: 'job', name_es: 'Marketing digital', emoji: '📣', sessions: 3, keywords: ['marketing digital', 'redes sociales'], generated: true });
  assert.deepStrictEqual(YE.finds('marketing digital', later).map(o => [o.t, o.b]), [['gen-digital-marketing', 0], ['office', 0]]);
  // One request at a time, in the order written; what was asked is not asked again; a dropped topic takes its words along.
  const u = YE.newProfile(); u.name = 'Ana'; u.topics = ['office', 'fitness']; u.interests = ['chess'];
  u.own = YE.finds('marketing digital y yoga', cat);
  assert.deepStrictEqual(YE.genWants(u).map(w => w.id), ['w:marketing digital', 'w:yoga', 'row:chess']);
  u.asked = ['w:marketing digital'];
  assert.deepStrictEqual(YE.genReport(u), { text: 'Yoga', near: 'fitness' });
  u.topics = ['office'];
  assert.deepStrictEqual(YE.genReport(u), { row: 'chess' });
  // Words whose own topic the learner started (o.n) are not asked for again.
  const done = YE.newProfile(); done.name = 'Ana'; done.topics = ['office', 'gen-digital-marketing'];
  done.own = [{ t: 'office', w: 'Marketing digital', b: 1, n: 'gen-digital-marketing' }];
  assert.deepStrictEqual(YE.genWants(done), []);
  // Words written under «Mis temas» that matched nothing are asked for as they are.
  u.asked = []; u.interests = []; u.own = [{ t: '', w: 'Corretaje de propiedades', b: 1 }];
  assert.deepStrictEqual(YE.genReport(u), { text: 'Corretaje de propiedades' });
  // A topic written for words that went to a broad topic replaces nothing: the generic topic stays.
  const g = YE.newProfile(); g.name = 'Eva'; g.interests = ['chess']; g.topics = ['office', 'gen-x']; g.gen = { use: 'gen-x', near: 'office' };
  assert.ok(YE.ownTopics(g).includes('my-interest') && YE.genFirst(g, YE.ownTopics(g)).includes('my-interest'));
  assert.deepStrictEqual(YE.migrate(JSON.parse(JSON.stringify(u))).profile.own, u.own);
  // A profile from before the words were kept: read again from what she wrote, for the topics she still has.
  const old = YE.migrate({ v: 2, name: 'Ana', about: 'Trabajo en marketing digital, me gusta el fútbol y la pesca', topics: ['office'], interests: ['fishing'] }).profile;
  assert.strictEqual(old.ownV, 0);
  assert.deepStrictEqual(YE.ownFromAbout(old, cat, interests), [{ t: 'office', w: 'Marketing digital', b: 1 }, { t: 'row:fishing', w: 'Pesca', b: 0 }]);
  old.own = YE.ownFromAbout(old, cat, interests);
  assert.deepStrictEqual(YE.genReport(old), { text: 'Marketing digital', near: 'office' });
});
/* The two learners (docs/ux-two-learners.md): what each will type, in their own words, and where the first run puts
   it (js/app/setup.js, obMatch, mirrored here): the topics, the interest row, the lines the topics screen says
   ([topic or 'row:<id>' or '' for nothing, their words, 1 when something is asked for]) and what is asked of the
   lesson generator, in order. */
function firstRunOf(text, c) {
  c = c || cat;
  const place = YE.placeText(text, c, interests), { topics, later } = YE.firstRunTopics(place.topics, '', 8), rows = place.rows.slice(0, 1);
  const found = YE.finds(text, c, place.rowSpans);
  const own = found.filter(o => topics.includes(o.t)).concat(YE.findRows(text, interests).filter(o => rows.includes(o.t.slice(4))))
    .concat(YE.strays(text, c, interests)).slice(0, 12);
  const u = YE.newProfile(); u.name = 'Ana'; u.about = text; u.topics = topics; u.interests = rows; u.own = own; u.unmatched = !topics.length && !rows.length;
  return { topics, later, laterLines: found.filter(o => later.includes(o.t)).map(o => [o.t, o.w, o.b]), rows, lines: own.map(o => [o.t, o.w, o.b]), asked: YE.genWants(u).map(w => w.body), u };
}
/* The catalogue the page reads on the live site: the shipped one with the generated topics merged in (L.mergeGenerated).
   tests/fixtures/live-generated-catalogue.json is the site's content/generated/catalogue.json as served on 6 Dec 2026
   (Apicultura and Marketing digital); tester round 3 found M6 only with it (the shipped list alone hides it). */
const liveCat = () => {
  const c = JSON.parse(JSON.stringify(cat));
  YE.mergeGenerated(c, { lessons: {} }, JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'live-generated-catalogue.json'), 'utf8')));
  return c;
};
const TWO = [
  // A: a little English, digital marketing, classical music, cats, an AWS certification, data, cooking, travel, series
  ['marketing digital', { topics: ['office'], lines: [['office', 'Marketing digital', 1]], asked: [{ text: 'Marketing digital', near: 'office' }] }],
  ['marketin digital', { topics: ['office'], lines: [['office', 'Marketin digital', 1]], asked: [{ text: 'Marketin digital', near: 'office' }] }],
  ['me gusta la música clásica', { topics: ['music'], lines: [['music', 'Música clásica', 0]] }],
  ['mis gatos', { topics: ['pets'], lines: [['pets', 'Gatos', 0]] }],
  ['estoy estudiando para la certificación de AWS', { topics: ['programming'], lines: [['programming', 'AWS', 0]] }],
  ['análisis de datos, SQL y Python', { topics: ['data-science'], lines: [['data-science', 'Análisis de datos', 0]] }],
  ['me gusta cocinar', { topics: ['cooking'], lines: [['cooking', 'Cocinar', 0]] }],
  ['trabajo en una oficina', { topics: ['office'], lines: [['office', 'Oficina', 0]] }],
  ['viajar y ver series', { topics: ['travel', 'movies-series'], lines: [['travel', 'Viajar', 0], ['movies-series', 'Series', 0]] }],
  // B: zero English, war history, conspiracies, «el ruso que escribe ciencia ficción»
  ['guerra', { rows: ['history'], lines: [['row:history', 'Guerra', 0]], asked: [{ row: 'history' }] }],
  ['historia de la guerra', { rows: ['history'], lines: [['row:history', 'Historia de la guerra', 0]], asked: [{ row: 'history' }] }],
  ['la segunda guerra mundial', { rows: ['history'], lines: [['row:history', 'Segunda guerra mundial', 0]], asked: [{ row: 'history' }] }],
  ['conspiraciones', { lines: [['', 'Conspiraciones', 1]], asked: [{ text: 'Conspiraciones' }] }],
  ['soy fan de las teorías conspirativas', { lines: [['', 'Teorías conspirativas', 1]], asked: [{ text: 'Teorías conspirativas' }] }],
  ['el ruso que escribe ciencia ficción', { topics: ['reading'], lines: [['reading', 'Ciencia ficción', 0]] }],
  ['Isaac Asimov', { topics: ['reading'], lines: [['reading', 'Asimov', 0]] }],
  ['la guerra de las galaxias', { topics: ['movies-series'], lines: [['movies-series', 'Guerra de las galaxias', 0]] }]
];
test('the two learners: every interest in their own words has a place, and what has none is asked for', () => {
  for (const [text, x] of TWO) {
    const r = firstRunOf(text);
    assert.deepStrictEqual(r.topics, x.topics || [], text + ': topics');
    assert.deepStrictEqual(r.rows, x.rows || [], text + ': row');
    assert.deepStrictEqual(r.lines, x.lines, text + ': lines');
    assert.deepStrictEqual(r.asked, x.asked || [], text + ': asked');
  }
  // A's whole sentence: eight topics, none left out without a word, and her words for each; «estudiando» is not her day.
  let r = firstRunOf('Trabajo en marketing digital, me gusta la música clásica y mis gatos. Estoy estudiando para la certificación de AWS, análisis de datos, SQL y Python. Me gusta cocinar, viajar y ver series');
  assert.deepStrictEqual(r.topics, ['data-science', 'music', 'office', 'pets', 'programming', 'cooking', 'travel', 'movies-series']);
  assert.deepStrictEqual(r.lines.map(l => l[1]), ['Análisis de datos', 'Música clásica', 'Marketing digital', 'Gatos', 'AWS', 'Cocinar', 'Viajar', 'Series']);
  assert.deepStrictEqual(r.asked, [{ text: 'Marketing digital', near: 'office' }]);
  // B's sentence, with and without commas: reading for the science fiction (not the row of science), the general
  // classes of history for the war in his words, and the conspiracies said and asked for after it.
  for (const text of ['Me gusta la historia de la guerra, las conspiraciones y el ruso que escribe ciencia ficción', 'me gusta la guerra las conspiraciones y el ruso que escribe ciencia ficcion',
    'historia de la guerra, conspiraciones y el ruso que escribe ciencia ficción']) {
    r = firstRunOf(text);
    assert.deepStrictEqual([r.topics, r.rows], [['reading'], ['history']], text);
    assert.deepStrictEqual(r.lines.filter(l => !l[0]), [['', 'Conspiraciones', 1]], text);
    assert.deepStrictEqual(r.asked, [{ row: 'history' }, { text: 'Conspiraciones' }], text);
    assert.strictEqual(YE.genWants(r.u)[0].w, r.lines.find(l => l[0] === 'row:history')[1], 'the request for the row carries his words');
  }
  // What is not an interest is never asked for: a greeting, a place, a person, the colours of a film, a sentence.
  for (const text of ['Hola, soy Raúl, tengo 50 años y vivo en Viña', 'me gustan las películas en blanco y negro', 'mi señora y mis nietos', 'vivo solo y tranquilo',
    'me gusta estar tranquilo y feliz', 'leo más o menos',
    'esto es para ti y para mí', 'quiero aprender inglés para mi trabajo', 'me llamo Rosa y me gusta leer', 'Me gusta el fútbol, soy del Colo y trabajo en una panadería.']) {
    assert.deepStrictEqual(YE.strays(text, cat, interests), [], text);
  }
  assert.deepStrictEqual(YE.placeText('vivo en Viña del Mar', cat, interests).rows, [], 'a city is not wine');
  // Words that matched nothing, kept from the first run, are asked for after the row, and the whole text is not sent again.
  r = firstRunOf('guerra y conspiraciones');
  assert.deepStrictEqual(r.asked, [{ row: 'history' }, { text: 'Conspiraciones' }]);
  r = firstRunOf('conspiraciones y ovnis');
  assert.ok(r.u.unmatched);
  assert.deepStrictEqual(r.asked, [{ text: 'Conspiraciones' }, { text: 'Ovnis' }], 'each in his words, never the sentence too');
});
test('tester round 3, M6: with the live catalogue one interest takes one topic, and no topic past eight goes without a word', () => {
  const live = liveCat();
  assert.ok(live.topics.some(t => t.id === 'gen-digital-marketing' && t.keywords.includes('marketing digital')), 'the live shape: a topic written for «marketing digital»');
  // A's whole sentence: «marketing digital» is her own topic now, not also the office topic's broad «marketing»; so
  // «series» keeps its place among the eight, and nothing is asked for (her topic exists).
  const A_SAYS = 'Trabajo en marketing digital, me gusta la música clásica y mis gatos. Estoy estudiando para la certificación de AWS, análisis de datos, SQL y Python. Me gusta cocinar, viajar y ver series';
  let r = firstRunOf(A_SAYS, live);
  assert.deepStrictEqual(r.topics, ['data-science', 'music', 'gen-digital-marketing', 'pets', 'programming', 'cooking', 'travel', 'movies-series']);
  assert.deepStrictEqual(r.later, []);
  assert.deepStrictEqual(r.lines, [['data-science', 'Análisis de datos', 0], ['music', 'Música clásica', 0], ['gen-digital-marketing', 'Marketing digital', 0], ['pets', 'Gatos', 0],
    ['programming', 'AWS', 0], ['cooking', 'Cocinar', 0], ['travel', 'Viajar', 0], ['movies-series', 'Series', 0]]);
  assert.deepStrictEqual(r.asked, []);
  for (const text of ['trabajo en marketing digital', 'marketing digital']) assert.deepStrictEqual(firstRunOf(text, live).topics, ['gen-digital-marketing'], text);
  // The office topic still takes what is its own beside it (two words of hers, so it comes first), and «marketing»
  // alone is still its broad match.
  r = firstRunOf('trabajo en una oficina de marketing digital', live);
  assert.deepStrictEqual(r.topics, ['office', 'gen-digital-marketing']);
  assert.deepStrictEqual(r.lines, [['office', 'Oficina', 0], ['gen-digital-marketing', 'Marketing digital', 0]]);
  assert.deepStrictEqual(firstRunOf('trabajo en marketing', live).lines, [['office', 'Marketing', 1]]);
  // A ninth topic: kept for later, with her words for it, never dropped without a word (js/app/setup.js says it).
  r = firstRunOf(A_SAYS + '. También me gusta el fútbol', live);
  assert.strictEqual(r.topics.length, 8);
  assert.deepStrictEqual(r.later, ['soccer']);
  assert.deepStrictEqual(r.laterLines, [['soccer', 'Fútbol', 0]]);
  assert.deepStrictEqual(YE.firstRunTopics(['a', 'b', 'c'], 'c', 2), { topics: ['c', 'a'], later: ['b'] }, 'the topic page the learner came from goes first');
  // Tester round 4, p5: A's list as she typed it in round 4 leaves «Series» for later, and the profile keeps it (setup.js)
  // so «Sobre mí» offers it; a profile from before is read again from her words (laterFromAbout), unless it is hers already.
  const A_LIST = 'marketing digital, música clásica, gatos, certificación de AWS, análisis de datos, SQL, Python, cocinar, oficina, viajar, series';
  r = firstRunOf(A_LIST, live);
  assert.deepStrictEqual([r.topics.length, r.later, r.laterLines], [8, ['movies-series'], [['movies-series', 'Series', 0]]]);
  assert.deepStrictEqual(YE.laterFromAbout(r.u, live, interests, 8), [{ t: 'movies-series', w: 'Series', b: 0 }]);
  assert.deepStrictEqual(YE.laterFromAbout(Object.assign({}, r.u, { topics: r.u.topics.concat('movies-series') }), live, interests, 8), [], 'one already hers is not waiting');
  assert.deepStrictEqual(YE.laterFromAbout(firstRunOf(A_SAYS, live).u, live, interests, 8), [], 'eight topics or fewer: nothing waits');
  assert.deepStrictEqual(YE.newProfile().later, [], 'a new profile keeps what waits');
  // Words two topics match alike (the same words, keywords of the same length) go to the first of them only.
  const twin = JSON.parse(JSON.stringify(live));
  YE.mergeGenerated(twin, { lessons: {} }, { topics: [{ id: 'gen-tv-series', kind: 'hobby', name_es: 'Series de TV', emoji: '📺', path: 'content/generated/gen-tv-series/', lessons: [1, 2, 3], keywords: ['serie*'] }] });
  const both = YE.matchTopics('me gusta ver series', twin);
  assert.strictEqual(both.length, 2, 'both topics match the word: ' + both);
  assert.deepStrictEqual(firstRunOf('me gusta ver series', twin).topics, [both[0]]);
});
test('tester round 2: a pet that died is never a topic; names of several words; a skipped name says neutral words', () => {
  // r2b: "Tuve una perra que se llamaba Kira, murió el año pasado." matches pets, but pets is never her topic or class.
  const about = 'Me gusta la cumbia y cocinar. Soy enfermera en Concepción. Tuve una perra que se llamaba Kira, murió el año pasado.';
  assert.ok(YE.matchTopics(about, cat).includes('pets'), 'the words match');
  const u = YE.newProfile(); u.name = 'Paola'; u.about = about; u.topics = ['music', 'cooking', 'health', 'pets'];
  const index = { lessons: { music: [1, 2, 3], cooking: [1, 2, 3], health: [1, 2, 3], pets: [1, 2, 3] } };
  assert.ok(YE.petGone(u));
  assert.deepStrictEqual(YE.myTopics(u), ['music', 'cooking', 'health']);
  u.classes.push({ lesson: 'music-1', date: '2026-12-03', t: 'x', n: 3, values: {} });
  assert.ok(!YE.planNext(u, cat, index).skins.includes('pets'), 'no pets class');
  assert.ok(!YE.otraVuelta(u, cat, index).some(x => x.topic === 'pets'), 'no "repeat with" pets');
  for (const w of ['mi perro murió', 'ya no está mi gata, se murió', 'tuve un gato', 'mi gato ya no está conmigo']) assert.ok(YE.petGone({ about: w }), w);
  for (const w of ['tengo una perra', 'tuve un perro y ahora tengo una gata', 'me gustan los gatos']) assert.ok(!YE.petGone({ about: w }), w);
  assert.ok(YE.petGone({ about: '', lost: 1 }), '«Mi mascota ya no está» in the animal picker');
  assert.ok(!YE.petGone({ about: about, petPick: 1 }), 'picked from the list by the learner');
  assert.ok(!YE.petGone({ about: about, gates: { pets: 'yes' } }), 'she says she has one today');
  // r2b, r2d: a band's name has several words
  for (const v of ['Los Ángeles Azules', 'Los Prisioneros', 'La Ley', 'Christiane Endler']) assert.ok(!YE.notAName(v, 'person'), v);
  for (const v of ['mi abuela', 'la abuela', 'un amigo', 'mi abuelo, que vive lejos']) assert.ok(YE.notAName(v, 'person'), v);
  // r2a: «Prefiero saltar esta»: the phrase says neutral words, never a guess
  const l = JSON.parse(fs.readFileSync(path.join(root, 'content/lessons/soccer-1.json'), 'utf8'));
  const V = YE.valuesFor(l, { team: 'Colo-Colo', player: YE.SKIPPED }, { name: 'Hernán' });
  const p3 = YE.fillItem(l.phrases[2], V, l);
  assert.deepStrictEqual([p3.en, p3.es, p3.ok], ['I like the players.', 'Me gustan los futbolistas.', true]);
  assert.ok(!/número uno/.test(l.phrases[2].es));
  const named = YE.fillItem(l.phrases[2], YE.valuesFor(l, { player: 'Vidal' }, {}), l);
  assert.strictEqual(named.es, 'De los futbolistas, me gusta más Vidal.');
});

// ---------- The twelve weeks (docs/course-plan.md): units, strands, Tu repaso, Tu minuto ----------
const realIndex = { lessons: {} };
for (const f of fs.readdirSync(path.join(root, 'content', 'lessons'))) {
  const m = /^(.+)-(\d+)\.json$/.exec(f);
  (realIndex.lessons[m[1]] = realIndex.lessons[m[1]] || []).push(+m[2]);
}
/* The lessons published up to week 3 (the real index cut at session 16), with music and Formula 1 as topics that
   have no week 3, so these tests hold however far the writers have gone. */
const upTo = (index, last) => ({ lessons: Object.fromEntries(Object.entries(index.lessons).map(([k, ns]) => [k, ns.filter(n => n <= last)])) });
const week3 = upTo(realIndex, 16);
week3.lessons.music = [1, 2, 3]; week3.lessons.formula1 = Array.from({ length: 12 }, (_, k) => k + 1);
const walk = (u, ids) => ids.forEach(id => u.classes.push({ lesson: id, date: '2026-12-01', t: 'x', n: 3, values: {} }));
const doneWithUnits12 = topics => { const u = YE.newProfile(); u.name = 'Hernán'; u.topics = topics; for (let k = 1; k <= 12; k++) walk(u, [(k <= 3 && topics[0] ? topics[0] : 'daily-life') + '-' + k]); return u; };
test('weeks: a unit\'s six classes, its strands, and how a class is named', () => {
  assert.deepStrictEqual(YE.unitSteps(3).map(x => x.n || x.id), [13, 14, 'repaso-u3', 15, 16, 'minuto-u3']);
  assert.deepStrictEqual(YE.unitSteps(4).map(x => x.n || x.id), [17, 18, 'repaso-u4', 19, 20, 'minuto-u4']);
  assert.deepStrictEqual([1, 6, 7, 12, 13, 16, 17, 52].map(YE.unitOf), [1, 1, 2, 2, 3, 3, 4, 12]);
  assert.deepStrictEqual([12, 13, 14, 15, 16, 17].map(YE.strandOf), ['', 'topic', 'life', 'topic', 'life', 'topic']);
  // By its week from the first week on (decision 7 of docs/course-plan.md; tester round 3, m2: «clase 8» was
  // «Semana 2 · clase 2» on its own page).
  assert.deepStrictEqual(['soccer-5', 'soccer-8', 'soccer-13', 'family-14', 'repaso-u3', 'daily-life-16', 'minuto-u3'].map(YE.classWhere),
    ['semana 1, clase 5', 'semana 2, clase 2', 'semana 3, clase 1', 'semana 3, clase 2', 'semana 3, Tu repaso', 'semana 3, clase 5', 'semana 3, Tu minuto']);
  assert.deepStrictEqual(YE.lessonParts('repaso-u3'), { topic: '', n: 0 }, 'a built class has no topic and no session');
  assert.ok(!YE.doneSessions({ classes: [{ lesson: 'minuto-u3' }] }).has(0));
});
test('weeks: soccer and family take their strands; daily-life fills the rest; nobody runs out', () => {
  // the walk reads week3 (below); the real index goes on from week 4 or says the week is being written
  const u = doneWithUnits12(['soccer', 'family']);
  const order = [];
  for (let g = 0; g < 7; g++) {
    const p = YE.planNext(u, cat, week3);
    if (p.finished) { order.push('end ' + p.u); break; }
    assert.strictEqual(p.u, 3);
    const id = p.b ? p.id : (p.main || p.skins[0] || p.fallback) + '-' + p.n;
    order.push(id); walk(u, [id]);
  }
  assert.deepStrictEqual(order, ['soccer-13', 'family-14', 'repaso-u3', 'soccer-15', 'family-16', 'minuto-u3', 'end 4']);
  const on = YE.planNext(u, cat, realIndex);
  if (YE.unitWritten(realIndex, 4)) {
    assert.deepStrictEqual([on.finished, on.u, on.n], [false, 4, 17], 'week 4 published: it comes next');
    assert.ok(on.main === 'soccer' || on.skins.includes('soccer') || on.fallback === 'daily-life', 'nobody runs out: ' + JSON.stringify(on));
  } else assert.deepStrictEqual([on.finished, on.u], [true, 4]);
  const c = doneWithUnits12(['cooking']);
  assert.deepStrictEqual([YE.planNext(c, cat, week3).skins, YE.planNext(c, cat, week3).n], [['cooking'], 13]);
  walk(c, ['cooking-13']);
  let p = YE.planNext(c, cat, week3);
  assert.deepStrictEqual([p.n, p.strand, p.skins, p.fallback, p.why], [14, 'life', [], 'daily-life', 'life'], 'no family: the life strand is daily-life');
  const f = doneWithUnits12(['family']);
  p = YE.planNext(f, cat, week3);
  assert.deepStrictEqual([p.n, p.skins, p.fallback, p.why], [13, [], 'daily-life', 'life'], 'family has no topic strand: daily-life, never "being written"');
  walk(f, ['daily-life-13']);
  assert.deepStrictEqual(YE.planNext(f, cat, week3).skins, ['family']);
  const music = doneWithUnits12(['music']);
  p = YE.planNext(music, cat, week3);
  assert.deepStrictEqual([p.fallback, p.why], ['daily-life', 'unwritten'], 'music has no week 3 yet: daily-life, said honestly');
  // The main topic of the topic strand is the one of the latest class among those that have it.
  const two = doneWithUnits12(['soccer', 'cooking']);
  walk(two, ['cooking-13', 'daily-life-14', 'repaso-u3']);
  assert.deepStrictEqual([YE.planNext(two, cat, week3).n, YE.planNext(two, cat, week3).main], [15, 'cooking']);
  // Without any written lesson of week 3, the path ends at week 2 as before.
  const old = { lessons: { formula1: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] } }, f1 = YE.newProfile(); f1.topics = ['formula1'];
  for (let k = 1; k <= 12; k++) walk(f1, ['formula1-' + k]);
  assert.deepStrictEqual([YE.planNext(f1, cat, old).finished, YE.planNext(f1, cat, old).u], [true, 3]);
  assert.strictEqual(YE.planNext(f1, cat, week3).fallback, 'daily-life', 'Formula 1 goes on in daily-life');
});
test('weeks: Tu repaso holds the week\'s own phrases, older ones in turns; Tu minuto takes the week in order', () => {
  const u = doneWithUnits12(['soccer', 'family']);
  walk(u, ['soccer-13', 'family-14']);
  for (const c of u.classes) for (const p of ['p1', 'p2', 'p3']) YE.learn(u, YE.phraseKey(c.lesson, p), c.lesson.endsWith('-13') || c.lesson.endsWith('-14') ? '2026-12-02' : '2026-11-01');
  const keys = YE.repasoKeys(u, '2026-12-03', 3), ofWeek = k => /-1[34]\./.test(k);
  assert.strictEqual(keys.length, Object.keys(u.ph).length);
  // «Repasé mis frases de la semana» (tester A-5: it held none of them): two of the week, one older, and again; the
  // week's classes take turns
  assert.deepStrictEqual(keys.slice(0, 6).map(ofWeek), [true, true, false, true, true, false], 'the week and older ones in turns: ' + keys.slice(0, 6));
  assert.deepStrictEqual(keys.slice(0, 6).filter(ofWeek).map(k => k.split('.')[0]), ['soccer-13', 'family-14', 'soccer-13', 'family-14']);
  assert.deepStrictEqual(YE.repasoKeys(u, '2026-12-03'), keys, 'without the week given: the week of the latest lesson');
  assert.deepStrictEqual(YE.unitQuestions(u, 3).slice(0, 3), [{ lesson: 'soccer-13', question: 'q1' }, { lesson: 'family-14', question: 'q1' }, { lesson: 'soccer-13', question: 'q2' }]);
  walk(u, ['repaso-u3', 'soccer-15', 'family-16']);
  const refs = YE.minutoRefs(u, 3);
  assert.deepStrictEqual(refs.slice(0, 4).map(r => r.lesson + '.' + r.phrase), ['soccer-13.p1', 'soccer-13.p2', 'soccer-13.p3', 'family-14.p1']);
  assert.ok(refs.length >= 12 && refs.slice(12).every(r => r.phrase === 'p1'), 'then older classes, one phrase each');
  assert.ok(!refs.some(r => r.lesson === 'repaso-u3' || /-(6|12)$/.test(r.lesson)), 'never a built class or a checkpoint');
  // within a class, a phrase not asked since its class first (tester A-5): the minute brings back what nothing else did
  YE.recallResult(u, 'soccer-13.p1', true, '2026-12-03');
  assert.deepStrictEqual(YE.minutoRefs(u, 3).slice(0, 4).map(r => r.lesson + '.' + r.phrase), ['soccer-13.p2', 'soccer-13.p3', 'soccer-13.p1', 'family-14.p1']);
});
test('pronunciation by level (decision 11): no aid on how a word is said before week 5, then always', () => {
  assert.deepStrictEqual([1, 6, 7, 12, 13, 20].map(YE.pronAids), [false, false, false, false, false, false], 'weeks 1 to 4');
  assert.deepStrictEqual([21, 24, 25, 52].map(YE.pronAids), [true, true, true, true], 'from week 5');
  for (let s = 1; s <= 52; s++) assert.strictEqual(YE.soundShown({ sound: { words: [] } }, s), YE.pronAids(s), 'a sound notice follows the same rule, session ' + s);
  assert.strictEqual(YE.soundShown({}, 30), false, 'and needs a sound in the file');
});
test('Tu minuto for an older learner: six of the week\'s phrases, spaced across its classes, the learner\'s own first; two questions', () => {
  // soccer-6 lists twelve; "own" marks a phrase with the learner's words in it (a slot)
  const listed = [['soccer-1.p1', 0], ['soccer-1.p2', 1], ['soccer-2.p1', 0], ['soccer-4.p1', 0], ['soccer-3.p1', 0], ['soccer-5.p1', 0], ['soccer-1.p3', 0],
    ['soccer-2.p3', 1], ['soccer-3.p2', 1], ['soccer-5.p2', 0], ['soccer-5.p3', 1], ['soccer-4.p2', 1]].map(([key, own]) => ({ key, own: !!own }));
  const keep = YE.minuteSet(listed, 6);
  assert.deepStrictEqual(keep, ['soccer-1.p1', 'soccer-1.p2', 'soccer-2.p3', 'soccer-3.p2', 'soccer-4.p2', 'soccer-5.p3'], 'one a class first, own words first, in the week\'s order');
  assert.deepStrictEqual(YE.minuteSet(keep.map(key => ({ key, own: false })), 6), keep, 'the six it kept give the same six (a review opened again)');
  assert.deepStrictEqual(YE.minuteSet(listed.slice(0, 2), 6), ['soccer-1.p1', 'soccer-1.p2'], 'fewer than six: all of them');
  assert.deepStrictEqual(YE.minuteSet([{ key: 'family-14.p1', own: false }, { key: 'soccer-13.p2', own: true }, { key: 'family-14.p3', own: true }], 2), ['soccer-13.p2', 'family-14.p3'], 'week 3: two topics, by session');
  // questions answered by a phrase it kept come first, in their order; at most two
  assert.deepStrictEqual(YE.minuteQuestions(['soccer-1.p1', 'soccer-1.p2', 'soccer-4.p1', 'soccer-3.p2', 'soccer-5.p1'], keep, 2), [0, 1]);
  assert.deepStrictEqual(YE.minuteQuestions(['soccer-2.p1', 'soccer-4.p1', 'soccer-3.p2', 'soccer-5.p3'], keep, 2), [2, 3]);
  assert.deepStrictEqual(YE.minuteQuestions(['soccer-2.p1'], keep, 2), [0], 'one question when the week has one');
});
test('the spoken class waits on home after two «Hoy prefiero seguir solo aquí» in a row: answers, not classes', () => {
  const solo = { solo: 1 }, open = { w: 1 }, none = {}, A = YE.tutorAlone;
  assert.strictEqual(A([]), false);
  assert.strictEqual(A([solo]), false, 'one answer');
  assert.strictEqual(A([solo, solo]), true);
  assert.strictEqual(A([solo, solo, none]), true, 'a class it was not offered after keeps it on home (it used to come back)');
  assert.strictEqual(A([solo, solo, none, none, none]), true, 'and so on, class after class');
  assert.strictEqual(A([solo, none, solo]), true, 'a week\'s review that offered the animal instead does not break the two');
  assert.strictEqual(A([solo, open, solo]), false, 'the last two answers: opened, then alone');
  assert.strictEqual(A([open, solo, solo]), true);
  assert.strictEqual(A([solo, solo, { note: 'Frases bien: 1, 2' }]), false, 'a note from the tutor is a yes');
  assert.strictEqual(A([solo, solo, { self: { how: 'bien' } }]), false, 'so are the two taps of how it went');
});
test('a title or an artist is written as on its cover: punctuation, up to eight words, 40 characters (content tester, C-1)', () => {
  const slot = id => JSON.parse(fs.readFileSync(path.join(root, 'content/lessons', id + '.json'), 'utf8')).slots;
  const title = slot('reading-1').find(s => s.id === 'title'), artist = slot('music-1').find(s => s.id === 'artist'), author = slot('reading-43').find(s => s.id === 'author');
  const game = slot('video-games-1').find(s => s.id === 'game'), buddy = slot('reading-5').find(s => s.id === 'buddy');
  assert.deepStrictEqual([title, artist, author, game, buddy].map(YE.nameKind), ['title', 'artist', 'artist', 'title', 'person']);
  assert.deepStrictEqual([title, artist, game, buddy].map(YE.nameMax), [40, 40, 40, 30], 'and a person\'s Chilean name, thirty: «María de los Ángeles» (B-2)');
  for (const v of ['Yo, robot', 'El fin de la eternidad', 'La guerra de los mundos', 'Sin novedad en el frente', 'El señor de los anillos', 'Don Quijote de la Mancha',
    '2001: Una odisea del espacio', 'Dr. House', 'Mr. Robot', 'How I Met Your Mother', 'E.T.', '¿Qué pasó ayer?', 'Mi villano favorito', 'Crónica de una muerte anunciada'])
    assert.ok(!YE.notAName(v, 'title'), v);
  for (const v of ['La Sonora de Tommy Rey', 'J. S. Bach', 'Earth, Wind & Fire', 'Juan Luis Guerra y 4.40', 'Arthur C. Clarke', 'Orquesta Sinfónica de Chile']) assert.ok(!YE.notAName(v, 'artist'), v);
  // still not a title: a sentence about it, a list, more than eight words; an artist is never «mi abuela»
  for (const v of ['Mi libro favorito es Fundación', 'me gusta Dune', 'Fundación, Dune y 1984', 'No sé', 'uno de esos que leí hace muchos años en el colegio']) assert.ok(YE.notAName(v, 'title'), v);
  for (const v of ['mi abuela', 'me gusta Bach']) assert.ok(YE.notAName(v, 'artist'), v);
  // a person's name has up to six words, as a Chilean one can (the coordinator, 8 Dec 2026); never a sentence about the
  // person, a list, «mi», a relative or sentence punctuation; a pet, a team or a place keeps four words
  for (const v of ['Juan Carlos de la Fuente', 'juan carlos de la fuente', 'José Miguel Carrera Verdugo', 'María de los Ángeles', 'Ella', 'Son Heung-min'])
    assert.ok(!YE.notAName(v, 'person'), v);
  for (const v of ['J. S. Bach', 'mi señora', 'Inés mi amiga', 'la abuela', 'se llama Juan Carlos Pérez', 'Juan Pérez es mi amigo', 'él es Juan', 'no sé',
    'me gusta Juan', 'tengo una amiga Inés', 'Juan Carlos de la Fuente Pérez Soto']) assert.ok(YE.notAName(v, 'person'), v);
  for (const k of ['pet', 'team', 'place']) assert.ok(YE.notAName('Luna Sol de la Mañana', k), k);
  // the title goes into the phrase whole, and a stop of its own takes the place of the phrase's
  const l = YE.lessonFor(JSON.parse(fs.readFileSync(path.join(root, 'content/lessons/reading-1.json'), 'utf8')), 'he');
  const p2 = v => YE.fillItem(l.phrases[1], YE.valuesFor(l, { title: v }, {}), l);
  assert.deepStrictEqual([p2('Crónica de una muerte anunciada').en, p2('E.T.').en, p2('¿Qué pasó ayer?').es], ['My favorite book is Crónica de una muerte anunciada.', 'My favorite book is E.T.', 'Mi libro favorito es ¿Qué pasó ayer?']);
});

test('a typed name is written with its capitals, as in «de la Fuente»; a title on its first word; a brand as typed (content tester, C-9)', () => {
  const c = YE.nameCase;
  assert.deepStrictEqual(['maría josé', 'pedro', 'juan carlos de la fuente', 'de la Fuente', 'María josé', 'McDonald', 'colo-colo', 'viña del mar', 'la serena', 'j. s. bach'].map(v => c(v, 'person')),
    ['María José', 'Pedro', 'Juan Carlos de la Fuente', 'de la Fuente', 'María José', 'McDonald', 'Colo-Colo', 'Viña del Mar', 'La Serena', 'J. S. Bach']);
  assert.deepStrictEqual(['el fin de la eternidad', '¿qué pasó ayer?', 'eFootball', '1984'].map(v => c(v, 'title')), ['El fin de la eternidad', '¿Qué pasó ayer?', 'eFootball', '1984']);
  assert.deepStrictEqual(['pandas', 'jQuery'].map(v => c(v, 'brand')), ['pandas', 'jQuery']);
  // a name saved before, as it was typed, reads as a name in every phrase (the hand-off takes the same values)
  const l = YE.lessonFor(JSON.parse(fs.readFileSync(path.join(root, 'content/lessons/reading-5.json'), 'utf8')), 'he');
  const V = YE.valuesFor(l, { buddy: 'maría josé', 'pron:buddy': 'she', relation: 'friend' }, {});
  const lines = l.phrases.concat(l.dialogue).filter(p => /\{buddy\}/.test(p.en)).map(p => YE.fillItem(p, V, l).en);
  assert.ok(lines.length && lines.every(t => t.includes('María José') && !t.includes('josé')), lines.join(' | '));
});

test('«Palabras nuevas» finds a word with a comma in it: «Yes, I do», «No, I don\'t», «Slowly, please» (content tester, C-4)', () => {
  const words = (id, g) => { const l = YE.lessonFor(JSON.parse(fs.readFileSync(path.join(root, 'content/lessons', id + '.json'), 'utf8')), g || 'he'); return [].concat(...Object.values(YE.wordsByPhrase(l, g))).map(w => w.en); };
  assert.ok(words('reading-13').includes('Yes, I do'));
  assert.ok(words('daily-life-13').includes("No, I don't"));
  assert.ok(words('reading-15').includes('Slowly, please'));
  // every new word of every lesson is shown under one of its phrases (a word of {he} only for its person)
  for (const f of fs.readdirSync(path.join(root, 'content/lessons'))) {
    const raw = JSON.parse(fs.readFileSync(path.join(root, 'content/lessons', f), 'utf8'));
    if (raw.kind !== 'lesson') continue;
    const shown = words(raw.id.replace(/\.json$/, ''), 'he'), she = words(raw.id, 'she');
    for (const w of raw.words || []) if (!/^(he|she|he's|she's|his|her)$/i.test(w.en)) assert.ok(shown.includes(w.en) || she.includes(w.en), `${raw.id}: «${w.en}» is never shown`);
  }
});

test('a choice never offers the opposite of what the learner said in the topic: «¿Qué no lees?» without what they read (B\'s tester, B-18)', () => {
  const les = id => YE.lessonFor(JSON.parse(fs.readFileSync(path.join(root, 'content/lessons', id + '.json'), 'utf8')), 'he');
  const r1 = les('reading-1'), r2 = les('reading-2'), nokind = r2.slots.find(s => s.id === 'nokind'), kind = r1.slots.find(s => s.id === 'kind');
  assert.deepStrictEqual([...YE.contradicted(nokind, r2, [r1, r2], { kind: 'science fiction' })], ['science fiction']);
  assert.deepStrictEqual([...YE.contradicted(kind, r1, [r1, r2], { nokind: 'poetry' })], ['poetry'], 'and the other way round');
  assert.deepStrictEqual([...YE.contradicted(nokind, r2, [r1, r2], {})], [], 'nothing said: every option');
  assert.deepStrictEqual([...YE.contradicted(r2.slots.find(s => s.id === 'feel'), r2, [r1, r2], { kind: 'science fiction' })], [], 'another statement keeps its options');
});
test('«juntas» when the learner and the woman she names are both «ella» (content tester, C-6)', () => {
  const raw = JSON.parse(fs.readFileSync(path.join(root, 'content/lessons/daily-life-16.json'), 'utf8'));
  const es = (lg, g) => { const l = YE.lessonFor(raw, lg), V = YE.valuesFor(l, { person: 'Rosa', 'pron:person': g }, {}); return l.phrases.concat(l.dialogue).map(p => YE.fillItem(p, V, l).es).filter(t => /junt/.test(t)); };
  assert.ok(es('she', 'she').length >= 2 && es('she', 'she').every(t => /juntas/.test(t) && !/juntos/.test(t)), es('she', 'she').join(' | '));
  for (const [lg, g] of [['she', 'he'], ['he', 'she'], ['he', 'he'], ['x', 'she']]) assert.ok(es(lg, g).every(t => /juntos/.test(t)), `${lg}/${g}: ${es(lg, g).join(' | ')}`);
});

test('Tu minuto and Tu repaso: a phrase with a name the learner typed is not «own», and recordings come first (audio tester, U-4)', () => {
  const raw = JSON.parse(fs.readFileSync(path.join(root, 'content/lessons/daily-life-22.json'), 'utf8')), l = YE.lessonFor(raw, 'she');
  const tv = { person: 'Sofía', 'pron:person': 'she' }, typed = l.phrases.filter(p => YE.typedIn(p, l, tv)).map(p => p.id);
  assert.ok(typed.length > 0 && typed.length < l.phrases.length, 'some phrases name her: ' + typed);
  assert.ok(!l.phrases.filter(p => !typed.includes(p.id)).some(p => /\{person\}/.test(p.en)), 'the others do not');
  assert.ok(!YE.typedIn(l.phrases.find(p => p.skip && /\{person\}/.test(p.en)) || { en: '' }, l, { person: YE.SKIPPED }), 'a name skipped: neutral words, recorded');
  assert.ok(YE.typedIn({ en: 'I use {tool}.' }, { slots: [{ id: 'tool', type: 'choice', other: true, options: [{ en: 'Python' }] }] }, { tool: 'Kotlin' }), '«Otro» with a word of their own');
  assert.ok(!YE.typedIn({ en: 'I use {tool}.' }, { slots: [{ id: 'tool', type: 'choice', other: true, options: [{ en: 'Python' }] }] }, { tool: 'Python' }));
  // within a class a recording first; spaced across the week as before
  const items = [{ key: 'daily-life-22.p1', own: false, rec: false }, { key: 'daily-life-22.p2', own: false, rec: true }, { key: 'daily-life-22.p3', own: true, rec: true },
    { key: 'programming-21.p1', own: false, rec: false }, { key: 'programming-21.p2', own: false, rec: false }, { key: 'programming-21.p3', own: true, rec: true }];
  assert.deepStrictEqual(YE.minuteSet(items, 4), ['programming-21.p1', 'programming-21.p3', 'daily-life-22.p2', 'daily-life-22.p3'], 'in the week\'s order; daily-life-22.p1 left out');
  // questions: recordings first, then those answered by a phrase kept
  assert.deepStrictEqual(YE.minuteQuestions(['a.p1', 'a.p2', 'b.p1', 'b.p3'], ['a.p1', 'b.p1'], 2, [true, false, true, false]), [1, 3]);
  assert.deepStrictEqual(YE.minuteQuestions(['a.p1', 'a.p2', 'b.p1', 'b.p3'], ['a.p1', 'b.p1'], 2), [0, 2], 'no names typed: as before');
  // heard without the Spanish: Tu minuto its second half, a review its first four, as before; a phrase with a typed name last
  const F = [false, false, false, false, false, false];
  assert.deepStrictEqual([YE.heardOf(F, 3, true).sort(), YE.heardOf(F, 4, false)], [[3, 4, 5], [0, 1, 2, 3]]);
  assert.deepStrictEqual([YE.heardOf([false, false, false, true, true, false], 3, true).sort(), YE.heardOf([true, true, false, false, false, false], 4, false).sort()], [[1, 2, 5], [2, 3, 4, 5]], 'the last three that are recordings; the first four');
  assert.ok(YE.choiceIn({ en: 'I read {kind}.' }, { slots: [{ id: 'kind', type: 'choice' }] }) && !YE.choiceIn({ en: 'I talk with {buddy}.' }, { slots: [{ id: 'buddy', type: 'name' }] }));
});
console.log(`\n${n} tests passed`);
