/* «Mi bitácora», the prototype (preview/bitacora/; docs/ux-bitacora.md): the app as one notebook that fills up over the
   twelve weeks. Today's page is home; every class ends with its stamp landing on the page and the learner striking the
   postmark («Timbrar»): one thunk, one haptic, one line. The week is a page of six classes, the album holds the weeks.
   Everything here is read from a profile of the page's own shape (user.classes, ms, own, log, note/self of a class):
   nothing is stored for the stamps. Two learners (docs/ux-two-learners.md, neutral personas) are seeded with days
   counted back from today. Uses the interaction prototypes' kit (../interactions/kit.js): sound cues, haptics, audio. */
'use strict';
window.BT = (() => {
  const $ = K.$, esc = K.esc;
  /* ---------- days ---------- */
  const WD = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const pad = n => String(n).padStart(2, '0');
  const dayStr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDay = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return dayStr(d); };
  const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);
  const TODAY = dayStr(new Date());
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const longDay = s => { const d = parseDay(s); return `${WD[d.getDay()]} ${d.getDate()} de ${MO[d.getMonth()]}`; };
  const shortDay = s => { const d = parseDay(s); return `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()].slice(0, 3)}`; };
  const pmDay = s => { const d = parseDay(s); return `${d.getDate()} ${MO[d.getMonth()].slice(0, 3).toUpperCase()}`; };
  const pmFull = s => `${pmDay(s)} ${parseDay(s).getFullYear()}`;

  /* ---------- what the page already has (js/logic.js): the weeks' names, the moments ---------- */
  const UNIT_NAMES = ['Yo en un minuto', 'Mi semana', 'Conversemos de verdad', 'Números y horas', 'Mi gente hace cosas', 'Mi día', 'Ahora mismo',
    'Pedir y conseguir', 'Lo que pasó', 'Cómo me siento y qué pienso', 'Planes', 'Mi historia'];
  const MOMENTS = [
    { id: 'said_it', name: 'Le dije una frase mía a alguien', hint: 'Puede pasar hoy mismo.', art: 'hello' },
    { id: 'caught_word', name: 'Reconocí una palabra mía en una canción o un video', hint: 'Suele pasar en la primera semana.', art: 'vinyl' },
    { id: 'read_it', name: 'Entendí un letrero o un botón sin traducir', hint: 'Suele pasar en las primeras semanas.', art: 'glasses' },
    { id: 'got_question', name: 'Entendí la pregunta sin mirar el español', hint: 'Puede pasar en tus primeras clases.', art: 'talk' }];
  const HOW = { bien: 'Me fue bien.', 'mas-o-menos': 'Me fue más o menos.', dificil: 'Me costó, y es normal.' };
  const LOG = { song: ['b-music', 'una canción'], video: ['b-tv', 'un video o una serie'] }, GOT = ['no entendí nada', 'entendí algo', 'entendí mucho'];
  // Where a class sits in the weeks (L.whereOf): weeks 1 and 2 are sessions 1 to 12; «De vuelta» has no place of its own.
  function whereOf(id) {
    const b = /^vuelta-u(\d+)$/.exec(id);
    if (b) return { u: +b[1], k: 0, b: 'vuelta' };
    const n = +id.slice(id.lastIndexOf('-') + 1);
    return { u: n <= 6 ? 1 : 2, k: (n - 1) % 6 + 1, n };
  }
  const topicOf = id => id.slice(0, id.lastIndexOf('-'));

  /* ---------- the lessons of the two learners, filled with their answers (on the page: the lesson files and classInfo) ---------- */
  const LESSONS = {
    'pets-1': { t: 'Mi mascota y yo', topic: 'Gatos y mascotas', say: 0, ph: [['I love cats.', 'Me encantan los gatos.'], ['I have a cat.', 'Tengo una gata.'], ["My pet's name is Mishi.", 'Mi mascota se llama Mishi.']] },
    'gen-digital-marketing-2': { t: 'Lo que hago en marketing', topic: 'Marketing digital', say: 2, ph: [['I work in digital marketing.', 'Trabajo en marketing digital.'], ['I always check the numbers.', 'Siempre reviso los números.'], ["It's creative.", 'Es creativo.']] },
    'music-3': { t: 'Hablemos de música', topic: 'Música y baile', say: 0, ph: [['I can play the piano.', 'Sé tocar piano.'], ["I can't read music.", 'No sé leer partituras.'], ['What music do you like?', '¿Qué música te gusta?']] },
    'office-4': { t: 'Por qué quiero hablar inglés', topic: 'Oficina y administración', say: 2, ph: [['I want to speak English because I need it.', 'Quiero hablar inglés porque lo necesito.'], ['I really like my team.', 'Me gusta mucho mi equipo.'], ['My job is really interesting.', 'Mi trabajo es muy interesante.']] },
    'pets-5': { t: 'Así es mi mascota', topic: 'Gatos y mascotas', say: 1, ph: [['Mishi is part of my family.', 'Mishi es parte de mi familia.'], ["She's funny.", 'Es divertida.'], ['Mishi can sleep all day.', 'Mishi puede dormir todo el día.']] },
    'pets-6': { t: 'Mi mascota y yo, en un minuto', topic: 'Tu minuto', mins: 'diez', line: 'Ya puedo hablar un minuto de mí, en inglés.', ph: [['I love cats.', 'Me encantan los gatos.'], ['I work in digital marketing.', 'Trabajo en marketing digital.'], ['I can play the piano.', 'Sé tocar piano.'], ['My job is really interesting.', 'Mi trabajo es muy interesante.'], ["She's funny.", 'Es divertida.'], ["It's creative.", 'Es creativo.']] },
    'pets-7': { t: 'Cuántos somos en casa', topic: 'Gatos y mascotas', say: 0, ph: [['There are two of us at home.', 'En casa somos dos.'], ["She's two now.", 'Ya tiene dos años.'], ["She's on my bed at night.", 'Está en mi cama en la noche.']] },
    'vuelta-u1': { t: 'De vuelta', topic: 'Tus frases', mins: 'tres', line: 'Volví, y mis frases siguen aquí.', ph: [['I love cats.', 'Me encantan los gatos.'], ["She's funny.", 'Es divertida.'], ['I can play the piano.', 'Sé tocar piano.']] },
    'reading-1': { t: 'Los libros y yo', topic: 'Libros y lectura', say: 2, ph: [['I like to read.', 'Me gusta leer.'], ['My favorite book is Fundación.', 'Mi libro favorito es Fundación.'], ['I read science fiction.', 'Leo ciencia ficción.']] },
    'my-interest-2': { t: 'Cómo vivo lo mío', topic: 'Historia de la guerra', say: 0, ph: [['I think about history every day.', 'Pienso en la historia todos los días.'], ["I don't get bored with history.", 'No me aburro con la historia.'], ["It's interesting.", 'Es interesante.']] },
    'reading-3': { t: 'Leer en inglés', topic: 'Libros y lectura', say: 0, ph: [['I want to read science fiction in English.', 'Quiero leer ciencia ficción en inglés.'], ['I can read signs in English.', 'Puedo leer letreros en inglés.'], ["I can't read fast in English.", 'No puedo leer rápido en inglés.']] },
  };
  const NOTES = {   // what a tutor's summary could say, for "Traer el resumen de ejemplo"
    a: { ok: [1, 2], review: [3], comment: 'Me contaste cuántos son en tu casa. «There are two of us at home» te salió muy claro.' },
    b: { ok: [1, 3], review: [2], comment: 'Hablamos de la historia que te gusta. «It\'s interesting» te salió muy claro.' } };

  /* ---------- the two learners (neutral personas, docs/ux-two-learners.md), their days counted back from today ---------- */
  function seedA(away) {
    const d = n => addDays(TODAY, -(n + away));
    return { name: 'Ana', seed: away ? 'A2' : 'A', door: 'otra-vez', own: [{ t: 'pets', w: 'gatos' }, { t: 'music', w: 'música clásica' }, { t: 'office', w: 'marketing digital', b: 1 }],
      gen: { topic: 'gen-digital-marketing', name: 'Marketing digital', en: 'Digital marketing' },
      classes: [
        { lesson: 'pets-1', date: d(6), t: 'Mi mascota y yo', n: 3, pc: 0 },   // pc: a surprise postcard; ed: a special edition
        { lesson: 'gen-digital-marketing-2', date: d(5), t: 'Lo que hago en marketing', n: 3, self: { how: 'bien' },
          note: { ok: [1, 3], review: [2], comment: 'Me contaste de tu trabajo en marketing digital. «It\'s creative» te salió muy natural.' } },
        { lesson: 'music-3', date: d(3), t: 'Hablemos de música', n: 3, ed: 'tu' },   // the day before had no class: it leaves nothing
        { lesson: 'office-4', date: d(2), t: 'Por qué quiero hablar inglés', n: 3, ed: 'mo' },
        { lesson: 'pets-5', date: d(1), t: 'Así es mi mascota', n: 3, ed: 'fr', ede: { p: 'I have a cat.', n: 5 } }],
      ms: { caught_word: { d: d(2), w: 'en una serie dijeron «cats» y lo entendí' } },
      log: [{ d: d(3), w: 'video', u: 1 }, { d: d(1), w: 'song', u: 2 }] };
  }
  const SEED = {
    a: () => seedA(0),
    gap: () => seedA(15),
    b: () => ({ name: 'Hernán', seed: 'B', door: 'cero', own: [{ t: 'row:history', w: 'historia de la guerra' }, { t: 'reading', w: 'ciencia ficción' }], interests: ['history'],
      classes: [{ lesson: 'reading-1', date: addDays(TODAY, -1), t: 'Los libros y yo', n: 3 }], ms: {}, log: [] }) };
  const NEXT = { a: ['pets-6', 'pets-7'], gap: ['pets-6', 'pets-7'], b: ['my-interest-2', 'reading-3'] };
  const PERSONAS = [['a', 'A · al final de la semana 1'], ['b', 'B · día 2 de la semana 1'], ['gap', 'A · de vuelta tras 15 días']];

  /* ---------- Sorpresas (docs/ux-bitacora.md): a fixed base, every class its stamp, and a variable layer that rewards real
     learning only. A special edition of the class's stamp comes after one of six behaviours, on a seeded schedule; else,
     about one class in five ends with a short postcard about the learner's interests. Never both in one ending. ---------- */
  const ED = {
    r7: { name: 'Una frase de hace más de una semana', hint: 'Aparece cuando recuerdas una frase que aprendiste hace más de una semana.', line: e => `Te acordaste de «${e.p}», que aprendiste hace ${e.n} días.` },
    cl: { name: 'Una clase de corrido', hint: 'Aparece cuando dices todas las frases de una clase sin volver a escucharlas.', line: () => 'Dijiste todas las frases de esta clase sin volver a escucharlas.' },
    fr: { name: 'Me acordé', hint: 'Aparece la primera vez que recuerdas una frase de otro día.', line: e => `Te acordaste de «${e.p}», ${e.n === 1 ? 'de ayer' : `de hace ${e.n} días`}.` },
    mo: { name: 'Inglés de verdad', hint: 'Aparece cuando anotas un momento en que usaste inglés de verdad.', line: () => 'Anotaste un momento con inglés de verdad.' },
    tu: { name: 'Conversaste con tu profe', hint: 'Aparece después de conversar con tu profe.', line: () => 'Conversaste con tu profe por voz.' },
    bk: { name: 'De vuelta a tus frases', hint: 'Aparece cuando vuelves a tus clases después de unos días.', line: () => 'Volviste a tus frases.' } };
  const ED_ORDER = ['r7', 'cl', 'fr', 'mo', 'tu', 'bk'];   // when several happened, the one that says most about learning
  // Postcards: two lines in English with their Spanish, original, about what the learner likes. Nothing blames or praises a
  // country or a group; the robots are in the spirit of the science fiction B reads, with none of its characters or text.
  const POSTCARDS = {
    a: [{ from: 'Gatos y mascotas', motif: 'catSleep', l: [['Cats sleep twelve to sixteen hours a day.', 'Los gatos duermen de doce a dieciséis horas al día.'], ['Maybe Mishi is right.', 'A lo mejor Mishi tiene razón.']] },
      { from: 'Música y baile', motif: 'violin', l: [['People say Beethoven could not hear the applause.', 'Dicen que Beethoven no podía oír los aplausos.'], ['Someone turned him around to see the people clapping.', 'Alguien lo dio vuelta para que viera a la gente aplaudiendo.']] },
      { from: 'Marketing digital', motif: 'laptop', l: [['In marketing, a CTA is a call to action.', 'En marketing, un CTA es un llamado a la acción.'], ["It's the button that says: Try it now!", 'Es el botón que dice: ¡Pruébalo ahora!']] },
      { from: 'Gatos y mascotas', motif: 'cat', l: [['A group of cats is called a clowder.', 'En inglés, un grupo de gatos se llama «clowder».'], ['Now you know a rare word.', 'Ahora sabes una palabra poco común.']] }],
    b: [{ from: 'Historia de la guerra', motif: 'map', l: [['In 1872, sailors found a ship with nobody on board.', 'En 1872, unos marineros encontraron un barco sin nadie a bordo.'], ['People still tell the story. Nobody knows what happened.', 'La gente todavía cuenta la historia. Nadie sabe qué pasó.']] },
      { from: 'Libros y lectura', motif: 'robot', l: [['The word "robot" comes from a play written in 1920.', 'La palabra «robot» viene de una obra de teatro escrita en 1920.'], ['Now robots are in many stories.', 'Hoy los robots están en muchas historias.']] },
      { from: 'Historia de la guerra', motif: 'book', l: [['There is a book, about 600 years old, that nobody can read.', 'Hay un libro de unos 600 años que nadie puede leer.'], ['People still try.', 'La gente todavía lo intenta.']] },
      { from: 'Libros y lectura', motif: 'robot', l: [['The old robot read every book in the library.', 'El viejo robot leyó todos los libros de la biblioteca.'], ['Then it asked: what is a friend?', 'Después preguntó: ¿qué es un amigo?']] }] };
  // What happened inside a (simulated) class: the page's player knows it when the class ends (a recall, no replay).
  const DID = {
    'b:my-interest-2': { fr: { p: 'I read science fiction.', n: 1 } },
    'a:pets-6': { fr: { p: 'I love cats.', n: 6 }, cl: {} },
    'gap:pets-6': { r7: { p: 'I love cats.', n: 21 } } };
  /* A number in [0, 1) from the learner and the class (FNV-1a and a final mix): the same every time, so a reload never draws again. The
     page would use a value of the learner that never changes (their first class's day and their name); the prototype
     uses the persona and a salt chosen so that its three live classes show one of each: B's special edition, A's
     postcard, and the special edition of A's return. */
  const SALT = 'bitacora-44';
  function roll(tag, u, lesson) {
    let h = 0x811c9dc5;
    for (const ch of `${SALT}|${tag}|${u.seed || u.name}|${lesson}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193); }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;   // so "pets-6" and "pets-7" draw apart
    return (h >>> 0) / 4294967296;
  }
  /* Decided once, when the class ends, and kept on the class (c.ed): the behaviours since the last class ended (a talk with
     the tutor, a moment or the English of a day logged, a return after days without a class) and inside it (a recall, a
     class without replays). Weeks 1–2: most classes; from week 3, about one in four; at least one a week; one a class. */
  function surpriseFor(u, lesson) {
    const prev = u.classes.filter(c => c.lesson !== lesson).pop(), since = prev ? prev.date : '';
    const did = Object.assign({}, DID[st.persona + ':' + lesson] || {});
    if (prev && (prev.note || prev.self)) did.tu = {};
    // a moment, or the English of a day, logged after the last class's day (or today): counted once
    if (Object.values(u.ms || {}).some(m => m.d > since || m.d === TODAY) || (u.log || []).some(e => e.u != null && (e.d > since || e.d === TODAY))) did.mo = {};
    if (prev && daysBetween(prev.date, TODAY) >= 3) did.bk = {};
    const kind = ED_ORDER.find(k => did[k]), w = whereOf(lesson);
    const weekHas = u.classes.some(c => c.lesson !== lesson && c.ed && whereOf(c.lesson).u === w.u);
    if (kind && (roll('ed', u, lesson) < (w.u <= 2 ? 0.75 : 0.25) || (w.k === 6 && !weekHas))) return { ed: kind, ede: did[kind] };
    if (roll('pc', u, lesson) < 0.2) return { pc: u.classes.filter(c => c.pc != null).length };
    return {};
  }
  const postcardsOf = () => POSTCARDS[st.persona === 'b' ? 'b' : 'a'];

  /* ---------- the prototype's settings and learners, kept in this browser only ---------- */
  const KEY = 'ye-bitacora-proto';
  const st = (() => { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 2) return s; } catch (e) {} return { v: 2, persona: 'a', skin: 'post', album: 'next', rm: 0, on: '', p: {} }; })();
  if (st.on !== TODAY) { st.p = {}; st.on = TODAY; }   // a learner kept from another day starts again: their days count back from today
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const user = () => st.p[st.persona] || (st.p[st.persona] = SEED[st.persona]());
  const ui = { view: 'hoy', phase: '', week: 0, day: '', step: 0, msJust: '', skipBack: false, fresh: 0 };
  const reduced = () => !!st.rm || K.motion.matches;

  /* ---------- the stamps, read from the profile (in the page this would be L.stampsOf) ---------- */
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  // The learner's own words for a topic choose its pictures (the first, second… class of that topic take turns).
  const OWN_ART = [[/gat/, ['cat', 'catSleep'], 'CATS'], [/clasic|orquesta|violin|piano/, ['violin'], 'MUSIC'], [/ciencia ficcion|asimov|sci.?fi/, ['rocket', 'robot'], 'SCI-FI'],
    [/historia|guerra/, ['map'], 'HISTORY']];
  const TOPIC_ART = { pets: [['cat', 'catSleep'], 'PETS'], music: [['violin'], 'MUSIC'], office: [['laptop'], 'WORK'], reading: [['book'], 'BOOKS'] };
  function artOf(u, ci) {
    const c = u.classes[ci], w = whereOf(c.lesson), topic = topicOf(c.lesson);
    if (w.b === 'vuelta') return { kind: 'special', motif: 'door', caption: 'DE VUELTA', what: 'de vuelta' };
    if (w.k === 6) return { kind: 'week', motif: 'week', caption: 'SEMANA ' + w.u, big: 'SEMANA ' + w.u, sub: 'COMPLETA', what: `la semana ${w.u}, «${UNIT_NAMES[w.u - 1]}»` };
    if (/^gen-/.test(topic)) return { kind: 'class', motif: 'type', text: u.gen.name, icon: 'megaphone', caption: u.gen.en };
    const own = (u.own || []).find(o => o.t === topic || (topic === 'my-interest' && /^row:/.test(o.t))), words = norm(own && own.w);
    const hit = OWN_ART.find(x => x[0].test(words)), base = hit ? [hit[1], hit[2]] : TOPIC_ART[topic] || [['book'], 'ENGLISH'];
    const nth = u.classes.slice(0, ci).filter(x => topicOf(x.lesson) === topic).length;
    return { kind: 'class', motif: base[0][nth % base[0].length], caption: base[1] };
  }
  function stampsOf(u) {
    const out = u.classes.map((c, ci) => Object.assign({ ci, d: c.date, u: whereOf(c.lesson).u, k: whereOf(c.lesson).k, seed: ci * 3 + 1, ed: c.ed || '', ede: c.ede }, artOf(u, ci)));
    const t = u.classes.findIndex(c => c.note || c.self);   // the first talk with the tutor (L.livedAt 'tutor')
    if (t >= 0) out.push({ kind: 'special', motif: 'talk', caption: 'MI PROFE', d: u.classes[t].date, u: whereOf(u.classes[t].lesson).u, tutor: t, seed: 40, what: 'tu primera conversación con tu profe' });
    for (const m of MOMENTS) if (u.ms[m.id]) out.push({ kind: 'special', motif: m.art, caption: 'ME PASÓ', d: u.ms[m.id].d, u: weekOfDay(u, u.ms[m.id].d), ms: m.id, seed: 50 + MOMENTS.indexOf(m), what: m.name.charAt(0).toLowerCase() + m.name.slice(1) });
    return out;
  }
  // The week a day belongs to: the week of the last class on or before it.
  function weekOfDay(u, day) { const c = u.classes.filter(x => x.date <= day).pop() || u.classes[0]; return c ? whereOf(c.lesson).u : 1; }
  const artName = s => (s.motif === 'type' ? `las palabras «${s.text}»` : ST.M[s.motif].name);
  function labelOf(s, dated) {
    const when = dated ? ` ${s.kind === 'special' ? cap(longDay(s.d)) : 'Timbrada el ' + longDay(s.d)}.` : ' Todavía sin fecha.';
    const ed = s.ed ? ', edición especial' : '';
    if (s.kind === 'class') return `Estampilla de tu clase ${s.k}${ed}: ${artName(s)}.${when}`;
    if (s.kind === 'week') return `Estampilla de ${s.what}${ed}: ${artName(s)}.${when}`;
    return `Estampilla especial, ${s.what}${ed}: ${artName(s)}.${when}`;
  }
  // The line under a special edition: what the learner did, never a count of anything.
  const edText = s => (s.ed ? ED[s.ed].line(s.ede || {}) : '');
  const edNote = (s, cls) => (s.ed ? `<p class="ed-note ${cls || ''}">${ic('sparkles')}<span><b>Edición especial.</b> ${esc(edText(s))}</span></p>` : '');
  // A surprise postcard: from the learner's topic, two lines in English with their Spanish.
  function surprisePc(u, ci, arriving) {
    const c = u.classes[ci], p = c.pc != null ? postcardsOf()[c.pc % postcardsOf().length] : null;
    if (!p) return '';
    return `<article class="postcard surprise${arriving ? ' arriving' : ''}" aria-labelledby="sp${ci}"><span class="tape" aria-hidden="true"></span>
      <div class="pc-msg"><h2 id="sp${ci}">Una postal para ti</h2>${p.l.map(x => `<p class="en" lang="en">${esc(x[0])}</p><p class="es">${esc(x[1])}</p>`).join('')}</div>
      <div class="pc-side"><div class="pc-box"><span class="pc-plain" aria-hidden="true">${ST.draw(st.skin, { kind: 'class', motif: p.motif, caption: 'POSTAL', date: pmFull(c.date), seed: 7 + ci })}</span></div>
      <p class="pc-to">De: ${esc(p.from)}<br>Para: ${esc(u.name)}</p></div></article>`;
  }
  const tiltOf = s => ((s.seed * 37) % 9) - 4;
  /* A stamp on the page. 'post': the picture, and the postmark once it has its date (compact on a small stamp).
     'ink': the impression is the date; before it is struck there is nothing in the slot. */
  function stampEl(s, o) {
    o = o || {};
    const skin = st.skin, dated = !o.undated;
    if (skin === 'ink' && !dated) return '';
    const svg = ST.draw(skin, Object.assign({}, s, { date: dated ? pmFull(s.d) : '', tilt: tiltOf(s) * 1.6 }));
    const pm = skin === 'post' && dated ? `<span class="pm${o.small ? ' compact' : ''}${o.strike ? ' strike' : ''}">${ST.postmark({ day: pmDay(s.d), year: String(parseDay(s.d).getFullYear()), bottom: 'SEMANA ' + s.u, seed: s.seed, waves: !o.small })}</span>` : '';
    const label = o.inButton ? ' aria-hidden="true"' : ` role="img" aria-label="${esc(labelOf(s, dated))}"`;
    return `<span class="st ${skin} ${s.kind}${o.small ? ' sm' : ''}${o.cls ? ' ' + o.cls : ''}" style="--tilt:${(tiltOf(s) * 0.35).toFixed(2)}deg"${label}>${svg}${pm}</span>`;
  }
  const ic = (id, label) => `<svg class="ic" aria-hidden="true" focusable="false"><use href="#b-${id}"/></svg>${label ? esc(label) : ''}`;
  const playBtn = (en, label) => (K.audio.idx.size && K.audio.idx.has(K.keyOf(en)) ? `<button class="play" data-a="play" data-t="${esc(en)}" aria-label="${esc(label || 'Escuchar: ' + en)}"><svg class="ic" aria-hidden="true"><use href="#i-volume-2"/></svg></button>` : '');

  /* ---------- the plan: the next class, «De vuelta» after two weeks away (R.comeback, AWAY_DAYS 14) ---------- */
  const nextLesson = u => NEXT[st.persona].find(id => !u.classes.some(c => c.lesson === id)) || '';
  const lastDay = u => u.classes.reduce((d, c) => (c.date > d ? c.date : d), '');
  const comeback = u => (!ui.skipBack && u.classes.length && daysBetween(lastDay(u), TODAY) >= 14 ? 'vuelta-u' + whereOf(nextLesson(u) || u.classes[u.classes.length - 1].lesson).u : '');
  const placeText = id => { const w = whereOf(id); return w.b ? `Semana ${w.u} · De vuelta` : `Semana ${w.u} · clase ${w.k}`; };
  const lineOf = id => { const l = LESSONS[id]; if (l.line) return { text: l.line }; const p = l.ph[l.say || 0]; return { en: p[0], es: p[1] }; };
  function sayLine(id) {
    const ln = lineOf(id);
    if (ln.text) return `<p class="said-only">${esc(ln.text)}</p>`;
    return `<p class="said">Ya puedo decir:</p><div class="said-row"><div><p class="en" lang="en">${esc(ln.en)}</p><p class="es">${esc(ln.es)}</p></div>${playBtn(ln.en)}</div>`;
  }

  /* ---------- sound and touch: the thunk of the postmark, then the page's own cue (js/app/sounds.js rules) ---------- */
  K.BUZZ.stamp = [20];
  K.BUZZ.edition = [10, 70, 10, 70, 26];   // Android: the reveal of a special edition has its own pattern
  const extra = { asked: false };
  // The cues of a week, a special stamp and a special edition, fetched after the first tap like the kit's own.
  document.addEventListener('pointerup', loadExtra, true); document.addEventListener('click', loadExtra, true);
  function loadExtra() {
    if (extra.asked || !K.fx.ctx) return;
    extra.asked = true;
    const ext = !K.APPLE && document.createElement('audio').canPlayType('audio/webm; codecs="opus"') ? 'webm' : 'mp3';
    for (const n of ['week', 'keepsake', 'ready']) fetch(`../../assets/sounds/${n}.${ext}`, { credentials: 'omit' }).then(r => (r.ok ? r.arrayBuffer() : null))
      .then(b => b && new Promise((ok, no) => { const p = K.fx.ctx.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); })).then(buf => { if (buf) K.fx.buf[n] = buf; }).catch(() => {});
  }
  /* A muted knock a phone's speaker can carry: a low body falling from 190 to 105 Hz and a short band of noise (the rubber
     and the paper), about as loud as the page's other cues. Never inside WhatsApp's browser, never over the voice. */
  function thunk() {
    const fx = K.fx;
    if (!K.sfxOn() || K.IN_APP || !fx.ctx || K.busy()) return false;
    try {
      const ctx = fx.ctx, t = ctx.currentTime + 0.004, out = ctx.createGain();
      out.gain.value = 0.9; out.connect(fx.gain);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(105, t + 0.09);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2);
      const len = Math.floor(ctx.sampleRate * 0.05), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let s = 11;
      for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647 * 2 - 1) * Math.pow(1 - i / len, 3); }
      const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
      n.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.8; ng.gain.value = 0.16;
      n.connect(bp); bp.connect(ng); ng.connect(out); n.start(t);
      return true;
    } catch (e) { return false; }
  }
  // An element whose tap gives the iPhone's haptic (kit.js arm: a hidden switch under the finger); not with reduced motion.
  const arm = (sel, kind) => { const el = $(sel); if (el && !st.rm) K.arm(el, kind); };

  /* ---------- the screens ---------- */
  const main = $('#main'), VIEWS = {};
  const head = (day, place) => `<header class="date"><h1 id="pageH"><span class="wd">${cap(WD[parseDay(day).getDay()])}</span> <span class="dm">${parseDay(day).getDate()} de ${MO[parseDay(day).getMonth()]}</span></h1>
    ${place ? `<p class="pill">${esc(place)}</p>` : ''}</header>`;
  // The place of a stamp; the ritual's own (one on the screen) is the one the strike presses.
  const slot = (inner, ritual) => `<div class="framewrap"${ritual ? ' id="framewrap"' : ''}><div class="frame${inner ? ' full' : ''}">${inner || '<span class="frame-txt">Aquí va la estampilla de tu clase de hoy</span>'}</div></div>`;

  VIEWS.hoy = () => {
    const u = user(), all = stampsOf(u), todays = all.filter(s => s.ci != null && s.d === TODAY), next = nextLesson(u), back = comeback(u);
    const last = todays[todays.length - 1];
    /* The class just finished, before and after the strike: the last screen of a class, so its one way on stays in a bar
       at the bottom of the screen, as in a class (docs/ux-lesson-player.md), however large the text. */
    if ((ui.phase === 'ritual' || ui.phase === 'struck') && last) {
      const c = u.classes[last.ci], struck = ui.phase === 'struck';
      const cls = [st.skin === 'ink' ? 'strike' : '', last.ed ? 'reveal' : ''].join(' ').trim();
      const art = struck ? stampEl(last, { strike: true, cls }) : stampEl(Object.assign({}, last, { ed: '' }), { undated: true, cls: 'land' });
      return `<section class="page today ritual-page" aria-labelledby="pageH"><span class="ribbon" aria-hidden="true"></span>${head(TODAY, placeText(c.lesson))}
        ${slot(art, true)}${struck ? `${edNote(last, 'rise late')}<div class="entry rise" id="said">${sayLine(c.lesson)}</div>${surprisePc(u, last.ci, true)}` : ''}</section>
        <div class="bar">${struck ? '<button class="btn btn-main full" id="goOn" data-a="goOn">Continuar</button>'
          : `<p class="lead">${last.kind === 'week' ? `La estampilla de tu semana ${last.u}` : last.kind === 'special' ? 'Tu estampilla de hoy: de vuelta' : 'Tu estampilla de hoy'}</p>
            <button class="btn btn-main full" id="strike" data-a="strike">Timbrar con la fecha de hoy</button>`}</div>`;
    }
    let page = '';
    if (todays.length) {   // today's classes, struck, each with its line
      page = todays.map((s, i) => `${i ? '<hr class="cut">' : ''}${slot(stampEl(s))}${edNote(s)}<div class="entry">${sayLine(u.classes[s.ci].lesson)}</div>${surprisePc(u, s.ci)}`).join('');
    } else page = slot('');
    const tutorToday = u.classes.map((c, ci) => ({ c, ci })).filter(x => x.c.date === TODAY && (x.c.note || x.c.self)).pop();
    const alsoToday = all.filter(s => s.kind === 'special' && s.ci == null && s.tutor == null && s.d === TODAY), quiet = ui.phase === 'postcard' || ui.phase === 'pinned';
    page += alsoToday.length ? `<div class="also"><p class="small soft">También hoy, en tu bitácora:</p>${alsoToday.map(s => `<div class="also-row">${stampEl(s, { small: true, cls: ui.msJust === s.ms ? 'land' : '' })}
      <div><p><b>${esc(cap(s.what))}</b></p><p class="small soft">${ui.msJust === s.ms ? 'Anotado en tu bitácora · ' : ''}${esc(cap(longDay(s.d)))}${u.ms[s.ms] && u.ms[s.ms].w ? ' · «' + esc(u.ms[s.ms].w) + '»' : ''}</p>
      ${ui.msJust === s.ms ? `<button class="link small" data-a="msUndo" data-v="${s.ms}">Lo toqué sin querer: deshacer</button>` : ''}</div></div>`).join('')}</div>` : '';
    if (tutorToday) page += postcard(u, tutorToday.ci, ui.phase);
    // What comes next on today's page: the class, or «De vuelta» first after two weeks away.
    let call = '';
    if (back && !todays.length) {
      call = `<div class="cta" id="backCard"><h2>Qué bueno verte de nuevo</h2><p>Tus frases siguen aquí. Empecemos con algunas que ya son tuyas: unos tres minutos, nada nuevo.</p>
        <button class="btn btn-main full" data-a="start" data-v="${back}">Empezar con mis frases</button><p><button class="link" data-a="skipBack">Prefiero seguir con mi clase</button></p></div>`;
    } else if (next && !quiet) {
      const l = LESSONS[next], w = whereOf(next);
      call = `<div class="cta${todays.length ? ' later' : ''}" id="classCard">${todays.length ? '<p class="small soft">Ya hiciste una clase hoy. Puedes seguir ahora o dejar esta para mañana: las dos cosas están bien.</p>' : ''}
        <h2>Tu clase ${w.n}: ${esc(l.t)}</h2><p class="soft">${esc(l.topic)} · unos ${l.mins || 'seis'} minutos, hablando.</p>
        <button class="btn ${todays.length ? 'btn-ghost' : 'btn-main'} full" data-a="start" data-v="${next}">Empezar la clase</button></div>`;
    } else if (!next && todays.length && !quiet) call = '<p class="soft center later">Por hoy, listo. Tu bitácora sigue mañana.</p>';
    const share = todays.length && !quiet ? `<p class="share-row"><button class="btn btn-ghost full" data-a="share" data-v="day:${TODAY}">${ic('share', 'Compartir esta página')}</button></p>` : '';
    const place = todays.length ? placeText(u.classes[todays[todays.length - 1].ci].lesson) : back ? `Semana ${back.slice(8)}` : next ? placeText(next) : '';
    const open = MOMENTS.filter(m => !u.ms[m.id]).slice(0, 2);
    const tutorOffer = todays.length && !tutorToday && !quiet && !whereOf(u.classes[todays[todays.length - 1].ci].lesson).b
      ? `<div class="card" id="tutorOffer"><h2>${ic('messages-square')} ¿Quieres conversar un rato, por voz, con un profesor automático?</h2>
        <p class="soft">Es opcional: tu clase ya está completa. Es ChatGPT, una aplicación de otra empresa.</p><button class="btn btn-ghost full" data-a="tutor">Ver cómo es</button></div>` : '';
    const moments = open.length && !quiet ? `<div class="card" id="momentsCard"><h2>¿Te pasó alguna de estas?</h2><p class="small soft">Son los momentos que valen. Anótalos con un toque cuando te pasen.</p>
      <div class="stack">${open.map(m => `<button class="opt" data-a="ms" data-v="${m.id}">${ic('sparkles')}<span>${esc(m.name)}<small>${esc(m.hint)}</small></span></button>`).join('')}</div></div>` : '';
    const pcBar = ui.phase === 'postcard' && tutorToday ? `<div class="bar"><button class="btn btn-main full" id="pin" data-a="pin" data-v="${tutorToday.ci}">Guardar la postal en mi bitácora</button></div>`
      : ui.phase === 'pinned' ? '<div class="bar"><button class="btn btn-main full" id="goOn" data-a="pinDone">Continuar</button></div>' : '';
    return `<section class="page today" aria-labelledby="pageH"><span class="ribbon" aria-hidden="true"></span>${head(TODAY, place)}${page}${share}${call}</section>${tutorOffer}${moments}${pcBar}`;
  };
  /* The tutor's postcard, pinned to the day of the talk: their summary when it was brought, else the learner's two taps.
     The first talk carries its special stamp in the stamp box. */
  function postcard(u, ci, phase) {
    const c = u.classes[ci], l = LESSONS[c.lesson], first = u.classes.findIndex(x => x.note || x.self) === ci;
    const s = stampsOf(u).find(x => x.tutor === ci), arriving = phase === 'postcard', pinned = phase === 'pinned';
    const ph = k => (c.note ? c.note[k] : []).map(i => l.ph[i - 1]).filter(Boolean).map(p => `<span lang="en">${esc(p[0].replace(/[.]$/, ''))}</span>`).join(' · ');
    const msg = c.note ? `<p>Tu profe anotó: «${esc(c.note.comment)}»</p>${ph('ok') ? `<p class="small">Te salieron: ${ph('ok')}</p>` : ''}${ph('review') ? `<p class="small">Vuelven en tu repaso: ${ph('review')}</p>` : ''}`
      : `<p>Conversé con mi profe por voz. ${esc(HOW[c.self.how] || '')}</p>`;
    const box = s ? (arriving ? '<span class="frame pc-empty" aria-hidden="true"></span>' : stampEl(s, { small: true, cls: pinned ? 'land' : '' }))
      : `<span class="pc-plain" aria-hidden="true">${ST.draw(st.skin, { kind: 'class', motif: 'talk', caption: 'POSTAL', date: pmFull(c.date), seed: 9 })}</span>`;
    return `<article class="postcard${arriving ? ' arriving' : ''}${pinned ? ' pinned' : ''}" aria-labelledby="pc${ci}"><span class="tape" aria-hidden="true"></span>
      <div class="pc-msg"><h2 id="pc${ci}">${c.note ? 'Postal de tu profe' : 'Mi conversación con mi profe'}</h2>${msg}</div>
      <div class="pc-side"><div class="pc-box">${box}</div><p class="pc-to">Para: ${esc(u.name)}<br>Mi bitácora</p></div></article>
      ${pinned ? '<p class="entry rise" id="said"><b>Hoy hiciste tu clase y además conversaste con tu profe.</b></p>' : ''}`;
  }

  VIEWS.clase = () => {
    const id = ui.lesson, l = LESSONS[id], w = whereOf(id);
    return `<header class="top"><button class="x" data-a="tab" data-v="hoy" aria-label="Salir de la clase">${'<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg>'}</button><div class="dots" aria-hidden="true"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></div></header>
      <p class="step">${w.b ? 'De vuelta' : `Semana ${w.u} · clase ${w.k}`} · prototipo</p><h1 id="pageH" class="lead-h">${esc(l.t)}</h1>
      <p>Aquí va la clase de siempre. En este prototipo no se juega: lo que importa es lo que pasa al terminar.</p>
      ${Object.keys(DID[st.persona + ':' + id] || {}).length ? `<div class="card did"><p class="small soft"><b>En esta clase (simulado)</b></p>${Object.entries(DID[st.persona + ':' + id]).map(([k, e]) =>
        `<p>${k === 'cl' ? 'Dijiste todas las frases sin volver a escucharlas.' : `En «Recuerda» te acordaste de <span lang="en">«${esc(e.p)}»</span>, ${e.n === 1 ? 'de ayer' : `de hace ${e.n} días`}.`}</p>`).join('')}</div>` : ''}
      <div class="card said-list"><p class="small soft"><b>${w.k === 6 ? 'Las seis frases de tu minuto' : 'Tus frases de esta clase'}</b></p>${l.ph.map(p => `<div class="said-row"><div><p class="en" lang="en">${esc(p[0])}</p><p class="es">${esc(p[1])}</p></div>${playBtn(p[0])}</div>`).join('')}</div>
      <div class="bar"><button class="btn btn-main full" id="finish" data-a="finish">Terminar la clase</button></div>`;
  };
  VIEWS.profe = () => {
    const s = ui.step;
    if (s === 0) return `<p class="step">Conversar con tu profe · prototipo</p><h1 id="pageH" class="lead-h">Así sería</h1>
      <p>En la clase de verdad, aquí se copia tu mensaje, se abre ChatGPT y conversas por voz con un profesor automático. Cuando terminan, vuelves aquí a cerrar tu clase.</p>
      <div class="bar"><button class="btn btn-main full" data-a="tutorBack">Ya volví de conversar</button><p><button class="link" data-a="tab" data-v="hoy">Ahora no</button></p></div>`;
    if (s === 1) return `<p class="step">¡Volviste!</p><h1 id="pageH" class="lead-h">¿Cómo te fue con tu profe?</h1>
      <div class="stack">${[['bien', 'Me fue bien'], ['mas-o-menos', 'Más o menos'], ['dificil', 'Me costó']].map(([v, t]) => `<button class="opt" data-a="how" data-v="${v}"><span>${t}</span></button>`).join('')}</div>`;
    return `<p class="step">Opcional</p><h1 id="pageH" class="lead-h">¿Tu profe te escribió un resumen?</h1>
      <p>Puedes traerlo, si quieres. En este prototipo hay uno de ejemplo.</p>
      <div class="bar"><button class="btn btn-main full" data-a="note" data-v="1">Traer el resumen de ejemplo</button><button class="btn btn-ghost full" data-a="note" data-v="0">No, sigamos</button></div>`;
  };

  /* The week: a page of six classes, each stamp beside what the learner can say now; the special stamps of a day go
     with that day. Classes not done yet are dotted frames; nothing marks a day without a class. */
  function weekNow(u) {
    const latest = u.classes[u.classes.length - 1], next = nextLesson(u);
    return latest && (latest.date === TODAY || !next) ? whereOf(latest.lesson).u : next ? whereOf(next).u : 1;
  }
  VIEWS.semana = () => {
    const u = user(), wk = ui.week || weekNow(u), all = stampsOf(u), done = all.filter(s => s.ci != null && s.u === wk);
    const complete = done.some(s => s.kind === 'week'), next = nextLesson(u);
    const rows = done.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.ci - b.ci)).map(s => {
      const c = u.classes[s.ci], ln = lineOf(c.lesson), w = whereOf(c.lesson);
      const att = all.filter(x => x.kind === 'special' && x.ci == null && x.d === s.d && (x.tutor == null || x.tutor === s.ci));
      // The title opens the day (its name is what it says); the stamp, a labelled picture, opens it too for a finger.
      return `<li class="row"><span class="stb" data-a="day" data-v="${s.d}">${stampEl(s, { small: true })}</span>
        <div class="txt"><p class="when">${w.b ? 'De vuelta' : 'Clase ' + w.k} · ${esc(shortDay(s.d))}</p><h2><button class="tbtn" data-a="day" data-v="${s.d}">${esc(c.t)}</button></h2>
          ${ln.text ? `<p class="said-only sm">${esc(ln.text)}</p>` : `<p class="en" lang="en">${esc(ln.en)}</p><p class="es">${esc(ln.es)}</p>`}${edNote(s, 'sm')}
          ${c.pc != null ? `<p class="att">${ic('mail')}<span>Una postal para ti</span></p>` : ''}
          ${att.map(x => `<p class="att">${stampEl(x, { small: true, cls: 'xs' })}<span>${esc(cap(x.what))}</span></p>`).join('')}</div></li>`;
    });
    const have = new Set(done.map(s => s.k)), nextW = next && whereOf(next);
    for (let k = 1; k <= 6; k++) if (!have.has(k)) rows.push(`<li class="row future"><span class="frame sm" aria-hidden="true"></span><div class="txt"><p class="when">Clase ${k}</p>
      ${nextW && nextW.u === wk && nextW.k === k ? '<p class="soft">Tu próxima clase</p>' : ''}</div></li>`);
    const lived = weeksLived(u);
    return `<header class="sp-head"><p class="step">Mi bitácora</p><h1 id="pageH">Semana ${wk}</h1><p class="unit">«${esc(UNIT_NAMES[wk - 1])}»</p>
      ${complete ? `<p class="done-line${ui.fresh ? ' rise' : ''}">Tu semana ${wk} está completa.</p>` : ''}</header>
      <ol class="rows page">${rows.join('')}</ol>
      ${complete && wk < 12 ? `<p class="next-week">La próxima semana: «${esc(UNIT_NAMES[wk])}».</p>` : ''}
      ${done.length ? `<p class="share-row"><button class="btn ${complete ? 'btn-main' : 'btn-ghost'} full" data-a="share" data-v="week:${wk}">${ic('share', complete ? 'Compartir mi semana' : 'Compartir esta semana')}</button></p>` : ''}
      <nav class="pager" aria-label="Otras semanas">${wk > 1 ? `<button class="btn btn-ghost" data-a="week" data-v="${wk - 1}">${ic('chevron-left')}Semana ${wk - 1}</button>` : '<span></span>'}
        ${lived.includes(wk + 1) ? `<button class="btn btn-ghost" data-a="week" data-v="${wk + 1}">Semana ${wk + 1}${ic('chevron-right')}</button>` : ''}</nav>`;
  };
  const weeksLived = u => [...new Set(u.classes.map(c => whereOf(c.lesson).u))].sort((a, b) => a - b);

  /* The album: the cover, the weeks lived, and the next page with only its name (decision 7: "Semana 3", never "3 de
     12"; docs/avatars.md: nothing shown before it is lived). The days that do not repeat, when there are any. */
  VIEWS.album = () => {
    const u = user(), all = stampsOf(u), lived = weeksLived(u), first = u.classes.length ? u.classes[0].date : TODAY;
    const doneWeek = w => all.some(s => s.kind === 'week' && s.u === w), lastW = lived[lived.length - 1] || 1;
    let pages = lived.slice();
    const upto = st.album === 'all' ? 12 : doneWeek(lastW) && lastW < 12 ? lastW + 1 : lastW;
    for (let w = lastW + 1; w <= upto; w++) pages.push(w);
    const minis = w => { const ss = all.filter(s => s.ci != null && s.u === w && s.k), by = {}; ss.forEach(s => { by[s.k] = s; });
      return `<span class="minis" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map(k => (by[k] ? stampEl(by[k], { small: true, inButton: true, cls: 'mini' }) : '<span class="frame mini"></span>')).join('')}</span>`; };
    const specials = all.filter(s => s.kind === 'special').sort((a, b) => (a.d < b.d ? -1 : 1));
    const cover = all.filter(s => s.ci != null).slice(-3);
    return `<div class="cover ${st.skin}"><p class="kicker">Mi bitácora de inglés</p><h1 id="pageH">${esc(u.name)}</h1><p>Desde el ${esc(longDay(first))}</p>
        <span class="cover-st" aria-hidden="true">${cover.map(s => stampEl(s, { small: true, inButton: true })).join('')}</span></div>
      <h2 class="sec">Tus semanas</h2>
      <ul class="weeks">${pages.map(w => (lived.includes(w) ? `<li><button class="weekcard" data-a="week" data-v="${w}">${minis(w)}<span class="wt"><b>Semana ${w}</b> «${esc(UNIT_NAMES[w - 1])}»${doneWeek(w) ? '<small>Completa</small>' : ''}</span></button></li>`
        : `<li class="weekcard blank">${st.album === 'all' ? minis(w) : ''}<span class="wt"><b>Semana ${w}</b> «${esc(UNIT_NAMES[w - 1])}»<small>${w === lastW + 1 ? 'Tu próxima página' : 'Más adelante'}</small></span></li>`)).join('')}</ul>
      <h2 class="sec">Ediciones especiales</h2><p class="small soft">Aparecen de vez en cuando, después de algo que hiciste con tu inglés.</p>
      <ul class="editions">${ED_ORDER.map(k => { const e = all.filter(x => x.ed === k).pop();
        return e ? `<li><button class="spc" data-a="day" data-v="${e.d}">${stampEl(e, { small: true, inButton: true })}<span><b>${esc(ED[k].name)}</b><small>${esc(cap(longDay(e.d)))}</small></span></button></li>`
          : `<li class="spc ghosted"><span class="ghost" aria-hidden="true">${ST.ghost()}</span><span><b>${esc(ED[k].name)}</b><small>${esc(ED[k].hint)}</small></span></li>`; }).join('')}</ul>
      ${specials.length ? `<h2 class="sec">Días especiales</h2><ul class="specials">${specials.map(s => `<li><button class="spc" data-a="day" data-v="${s.d}">${stampEl(s, { small: true, inButton: true })}
        <span><b>${esc(cap(s.what))}</b><small>${esc(cap(longDay(s.d)))}</small></span></button></li>`).join('')}</ul>` : ''}`;
  };

  /* A day's page: its stamps, all its phrases, the postcard and the moments of that day, the English of the day. */
  VIEWS.dia = () => {
    const u = user(), day = ui.day, all = stampsOf(u), cs = all.filter(s => s.ci != null && s.d === day);
    const sp = all.filter(s => s.kind === 'special' && s.ci == null && s.d === day && s.tutor == null), wk = cs.length ? cs[0].u : weekOfDay(u, day);
    const tutor = u.classes.map((c, ci) => ({ c, ci })).filter(x => x.c.date === day && (x.c.note || x.c.self)).pop();
    const logs = (u.log || []).filter(e => e.d === day && LOG[e.w]);
    return `<p class="step"><button class="link" data-a="week" data-v="${wk}">${ic('chevron-left')}Semana ${wk}</button></p>
      <section class="page" aria-labelledby="pageH">${head(day, cs.length ? placeText(u.classes[cs[0].ci].lesson) : '')}
      ${cs.map(s => { const c = u.classes[s.ci], l = LESSONS[c.lesson]; return `${slot(stampEl(s))}${edNote(s)}<h2 class="day-t">${esc(c.t)}</h2>
        <div class="said-list">${l.ph.map(p => `<div class="said-row"><div><p class="en" lang="en">${esc(p[0])}</p><p class="es">${esc(p[1])}</p></div>${playBtn(p[0])}</div>`).join('')}</div>${surprisePc(u, s.ci)}`; }).join('<hr class="cut">')}
      ${sp.map(s => `<div class="also-row">${stampEl(s, { small: true })}<div><p><b>${esc(cap(s.what))}</b></p>${u.ms[s.ms] && u.ms[s.ms].w ? `<p class="small soft">«${esc(u.ms[s.ms].w)}»</p>` : ''}</div></div>`).join('')}
      ${tutor ? postcard(u, tutor.ci, '') : ''}
      ${logs.length ? `<div class="marks">${logs.map(e => `<p class="mark">${ic(LOG[e.w][0])}<span>También: ${LOG[e.w][1]} (${GOT[e.u]})</span></p>`).join('')}</div>` : ''}
      ${cs.length ? `<p class="share-row"><button class="btn btn-ghost full" data-a="share" data-v="day:${day}">${ic('share', 'Compartir esta página')}</button></p>` : ''}</section>`;
  };

  /* ---------- the prototype's own settings (for the owner, not part of the design) ---------- */
  function protoPanel() {
    const grp = (label, act, opts, cur) => `<div class="pgrp"><p><b>${label}</b></p><div class="pbtns">${opts.map(([v, t]) => `<button class="tog" data-a="${act}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${esc(t)}</button>`).join('')}</div></div>`;
    $('#protoBody').innerHTML = grp('Quién', 'persona', PERSONAS, st.persona)
      + grp('Estilo', 'skin', [['post', 'Estampillas y matasellos'], ['ink', 'Timbres de tinta']], st.skin)
      + grp('Álbum', 'album', [['next', 'Hasta la próxima página'], ['all', 'Las doce semanas (para comparar)']], st.album)
      + grp('Movimiento', 'rm', [[0, 'Normal'], [1, 'Reducido (vista previa)']], st.rm)
      + grp('Sonidos y vibración', 'sfx', [[1, 'Sí'], [0, 'No']], K.sfxOn() ? 1 : 0)
      + `<p><button class="btn btn-ghost full" data-a="reset">Empezar de nuevo con esta persona</button></p>
      <p class="small soft">Recomendado: estampillas y matasellos. La clase está simulada: lo que se prueba es el cierre, la semana, el álbum y compartir. Pruébalo también abriendo el enlace desde WhatsApp.</p>`;
  }

  /* ---------- what a tap does ---------- */
  const A = {};
  function go(view, o, replace) {
    Object.assign(ui, { view, phase: '', fresh: 0 }, o || {});
    const state = { view: ui.view, week: ui.week, day: ui.day, lesson: ui.lesson, step: ui.step };
    try { if (replace) history.replaceState(state, ''); else history.pushState(state, ''); } catch (e) {}
    render(true);
    window.scrollTo(0, 0);
  }
  addEventListener('popstate', e => { const s = e.state || { view: 'hoy' }; Object.assign(ui, { phase: '', fresh: 0, msJust: '' }, s); render(true); });
  A.tab = el => go(el.dataset.v, { week: 0, msJust: '' });
  A.week = el => go('semana', { week: +el.dataset.v });
  A.day = el => go('dia', { day: el.dataset.v });
  A.start = el => { K.unlock(); go('clase', { lesson: el.dataset.v }); };
  A.skipBack = () => { ui.skipBack = true; render(true); };
  // The class's last tap: the class is recorded (as js/player.js does) and today's page opens with the stamp on it.
  A.finish = () => {
    const u = user(), id = ui.lesson;
    if (!u.classes.some(c => c.lesson === id)) u.classes.push(Object.assign({ lesson: id, date: TODAY, t: LESSONS[id].t, n: LESSONS[id].ph.length }, surpriseFor(u, id)));
    save();
    K.later(() => { go('hoy', { phase: 'ritual' }, true); }, 30);   // the tap ends before the screen changes (its haptic)
  };
  // «Timbrar»: the learner's own tap strikes the postmark: the thunk and the haptic at the finger, then the line.
  A.strike = () => {
    const u = user(), s = stampsOf(u).filter(x => x.ci != null && x.d === TODAY).pop();
    thunk();
    ui.phase = 'struck';
    K.later(() => {
      render();
      const w = $('#framewrap'); if (w) w.classList.add('thud');
      const ln = lineOf(u.classes[s.ci].lesson);
      K.live(`Timbrada con la fecha de hoy. ${s.ed ? 'Edición especial: ' + edText(s) + ' ' : ''}${ln.text || 'Ya puedes decir: ' + ln.en}`);
      const b = $('#goOn'); if (b) b.focus({ preventScroll: true });
      if (s.ed) K.later(() => { K.cue('ready'); K.buzz('edition'); }, 520);
      else K.later(() => K.cue(s.kind === 'week' ? 'week' : s.kind === 'special' ? 'keepsake' : 'done'), 380);
    }, 30);
  };
  A.goOn = () => {
    const u = user(), s = stampsOf(u).filter(x => x.ci != null && x.d === TODAY).pop();
    if (s && s.kind === 'week') return go('semana', { week: s.u, fresh: 1 });
    ui.phase = ''; render(true);
  };
  A.tutor = () => go('profe', { step: 0 });
  A.tutorBack = () => go('profe', { step: 1 }, true);
  A.how = el => { ui.how = el.dataset.v; go('profe', { step: 2 }, true); };
  A.note = el => {
    const u = user(), ci = u.classes.map(c => c.date).lastIndexOf(TODAY);
    if (ci < 0) return go('hoy');
    u.classes[ci].self = { how: ui.how || 'bien' };
    if (el.dataset.v === '1') u.classes[ci].note = Object.assign({}, NOTES[st.persona === 'b' ? 'b' : 'a']);
    save();
    go('hoy', { phase: 'postcard' }, true);
  };
  A.pin = () => {
    const u = user(), first = u.classes.findIndex(x => x.note || x.self) === u.classes.map(c => c.date).lastIndexOf(TODAY);
    if (first) thunk();
    ui.phase = 'pinned';
    K.later(() => { render(); const b = $('#goOn'); if (b) b.focus({ preventScroll: true }); K.live('Tu postal quedó en tu bitácora.'); K.later(() => K.cue(first ? 'keepsake' : 'done'), 380); }, 30);
  };
  A.pinDone = () => { ui.phase = ''; render(true); };
  A.ms = el => {
    const u = user();
    u.ms[el.dataset.v] = { d: TODAY }; save();
    ui.msJust = el.dataset.v;
    K.later(() => { render(); K.later(() => K.cue('keepsake'), 120); K.live('Anotado en tu bitácora.'); }, 30);
  };
  A.msUndo = el => { delete user().ms[el.dataset.v]; ui.msJust = ''; save(); render(); };
  A.play = el => { K.unlock(); K.say({ en: el.dataset.t }, { btn: el }); };
  A.share = el => { const [kind, v] = el.dataset.v.split(':'); window.SH && window.SH.open({ kind, v }); };
  // The settings of the prototype.
  A.persona = el => { st.persona = el.dataset.v; ui.skipBack = false; save(); protoPanel(); go('hoy', { week: 0, msJust: '' }, true); };
  A.skin = el => { st.skin = el.dataset.v; save(); protoPanel(); render(); };
  A.album = el => { st.album = el.dataset.v; save(); protoPanel(); render(); };
  A.rm = el => { st.rm = +el.dataset.v; save(); document.documentElement.classList.toggle('rm', !!st.rm); protoPanel(); render(); };
  A.sfx = el => { K.setSfx(el.dataset.v === '1'); protoPanel(); if (K.sfxOn()) K.later(() => K.cue('tap'), 120); };
  A.reset = () => { delete st.p[st.persona]; ui.skipBack = false; save(); go('hoy', { week: 0, msJust: '' }, true); };
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-a]');
    if (!el || el.disabled || !A[el.dataset.a]) return;
    A[el.dataset.a](el, e);
  });

  /* ---------- drawing ---------- */
  function render(focus) {
    main.innerHTML = (VIEWS[ui.view] || VIEWS.hoy)();
    const tab = ui.view === 'album' ? 'album' : ui.view === 'semana' || ui.view === 'dia' ? 'semana' : 'hoy';
    document.querySelectorAll('#tabs button').forEach(b => { const on = b.dataset.v === tab; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    const closing = ui.view === 'hoy' && ['ritual', 'struck', 'postcard', 'pinned'].includes(ui.phase);
    document.body.classList.toggle('in-class', ui.view === 'clase' || ui.view === 'profe' || closing);
    document.body.classList.toggle('wide', ui.view === 'semana');
    document.documentElement.classList.toggle('skin-ink', st.skin === 'ink');
    arm('#strike', 'stamp'); arm('#pin', 'done'); arm('#finish', 'step');
    document.querySelectorAll('#momentsCard [data-a=ms]').forEach(b => { if (!st.rm) K.arm(b, 'ok'); });
    if (focus) K.focusHead($('#pageH') || main);
    const into = ui.phase === 'postcard' ? $('.postcard') : ui.phase === 'struck' || ui.phase === 'pinned' ? $('.postcard.surprise') || $('#said') : null;
    if (into) into.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  }
  document.documentElement.classList.toggle('rm', !!st.rm);
  protoPanel();
  try { history.replaceState({ view: 'hoy' }, ''); } catch (e) {}
  // The lessons' audio indexes, so a phrase with its recording gets a listen button (the kit reads them from the site).
  K.lessons(Object.keys(LESSONS).filter(id => !/^(gen-|vuelta)/.test(id))).then(() => render());
  render();
  return { user, stampsOf, stampEl, lineOf, LESSONS, UNIT_NAMES, whereOf, longDay, cap, pmFull, parseDay, TODAY, st, ui, labelOf, artName };
})();
