/* Ya Entendí, «Mi bitácora» without the DOM (docs/ux-bitacora.md): the stamps read from the profile, the picture and
   the caption of each, what VoiceOver says of it, and the line a class leaves in the learner's own voice. Nothing
   here is stored: a class that is done is a stamp. In the browser it is window.YEB (after js/logic.js); in Node,
   require('./bitacora.js') (tests/bitacora.test.js). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./logic.js'));
  else root.YEB = factory(root.YE);
})(typeof self !== 'undefined' ? self : this, function (L) {
  'use strict';

  /* ---------- Days in words ---------- */
  const WD = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const cap = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
  const weekday = s => WD[L.parseDay(s).getDay()];                                                   // 'lunes'
  const dayMonth = s => { const d = L.parseDay(s); return `${d.getDate()} de ${MO[d.getMonth()]}`; };  // '30 de noviembre'
  const longDay = s => `${weekday(s)} ${dayMonth(s)}`;                                                 // 'lunes 30 de noviembre'
  const shortDay = s => { const d = L.parseDay(s); return `${weekday(s)} ${d.getDate()} ${MO[d.getMonth()].slice(0, 3)}`; };   // 'lunes 30 nov'
  const pmDay = s => { const d = L.parseDay(s); return `${d.getDate()} ${MO[d.getMonth()].slice(0, 3).toUpperCase()}`; };      // '30 NOV', on the postmark
  const pmYear = s => String(L.parseDay(s).getFullYear());

  /* ---------- Where a class sits, as the page says it ---------- */
  // «Semana 1 · clase 6», «Semana 3 · Tu repaso», «Semana 2 · De vuelta».
  function placeOf(id) {
    const w = L.whereOf(id);
    return w.b ? `Semana ${w.u} · ${L.BUILT_NAMES[w.b]}` : `Semana ${w.u} · clase ${w.k}`;
  }
  // What a stamp is: 'week' at the sixth place of a week (its review: checkpoint 6 or 12, Tu minuto), 'special' for
  // «De vuelta», 'class' for every other class (Tu repaso included).
  const kindOf = id => { const w = L.whereOf(id); return w.b === 'vuelta' ? 'special' : w.k === 6 ? 'week' : 'class'; };

  /* ---------- Pictures ----------
     The learner's own words for a topic choose its picture («gatos», «música clásica», «ciencia ficción», «historia de
     la guerra»); else the class's answers (a cat); else the topic's own picture. A topic without one (a topic written
     for the learner, an interest row, most of the catalogue until every topic has its picture) is its name set in
     type with a small icon of its kind. The caption is the topic in English, a word the learner meets in class. A
     topic's second class takes its second picture. */
  const OWN_ART = [[/\bgat|michi/, ['cat', 'catSleep'], 'CATS'], [/clasic|orquesta|violin|piano/, ['violin'], 'MUSIC'],
    [/ciencia ficcion|asimov|sci.?fi|robot/, ['rocket', 'robot'], 'SCI-FI'], [/historia|guerra/, ['map'], 'HISTORY']];
  const TOPIC_ART = { pets: [['cat', 'catSleep'], 'PETS'], music: [['violin'], 'MUSIC'], office: [['laptop'], 'WORK'], reading: [['book'], 'BOOKS'],
    'data-science': [['laptop'], 'DATA'] };
  // The English of each catalogue topic, as its first class says it ("I like soccer.", "I like to cook.").
  const TOPIC_EN = { soccer: 'SOCCER', formula1: 'FORMULA 1', fitness: 'EXERCISE', cooking: 'COOKING', music: 'MUSIC', 'movies-series': 'MOVIES',
    'video-games': 'VIDEO GAMES', travel: 'TRAVEL', reading: 'BOOKS', pets: 'PETS', gardening: 'PLANTS', cars: 'CARS', crafts: 'CRAFTS', family: 'FAMILY',
    'daily-life': 'MY DAY', 'data-science': 'DATA', programming: 'TECH', office: 'WORK', sales: 'SALES', health: 'HEALTH', teaching: 'TEACHING',
    trades: 'MY TRADE', driving: 'DRIVING', hospitality: 'TOURISM', business: 'BUSINESS' };
  const ICON_OF = { hobby: 'star', job: 'briefcase', life: 'home', generic: 'star' };
  const norm = s => L.stripAccents(String(s || '').toLowerCase());
  // A class's own words: the learner's words for its topic ({t, w} of user.own; an interest row for my-interest).
  const ownOf = (user, topic) => (user.own || []).find(o => o && (o.t === topic || (topic === 'my-interest' && /^row:/.test(o.t)))) || null;
  /* ctx: {cat: the catalogue, row: the learner's interest row (for my-interest), art: content/stamps.json when there
     is one}. Returns {motif, caption} or, set in type, {motif: 'type', text, icon, caption}. */
  function artOf(user, ci, ctx) {
    ctx = ctx || {};
    const c = user.classes[ci], w = L.whereOf(c.lesson), kind = kindOf(c.lesson);
    if (kind === 'special') return { motif: 'door', caption: 'DE VUELTA' };
    if (kind === 'week') return { motif: 'week', caption: 'SEMANA ' + w.u };
    if (w.b) return { motif: 'type', text: L.BUILT_NAMES[w.b], icon: 'repeat', caption: 'REVIEW' };   // Tu repaso
    const topic = L.lessonParts(c.lesson).topic, t = ctx.cat ? L.topicById(ctx.cat, topic) : null;
    const own = ownOf(user, topic), words = norm(own && own.w), vals = norm(JSON.stringify(c.values || {}));
    const hit = OWN_ART.find(x => x[0].test(words)) || (topic === 'pets' && /cat/.test(vals) ? OWN_ART[0] : null);
    const base = hit ? [hit[1], hit[2]] : TOPIC_ART[topic] && !(topic === 'pets' && /dog|perr/.test(words + ' ' + vals)) ? TOPIC_ART[topic] : null;
    const nth = user.classes.slice(0, ci).filter(x => L.lessonParts(x.lesson).topic === topic).length;
    if (base) return { motif: base[0][nth % base[0].length], caption: base[1] };
    // In type: the learner's own words when they named it, else the topic's name; its English as the caption.
    const row = topic === 'my-interest' ? ctx.row : null;
    const text = (own && own.w) || (t && t.generated ? t.name_es : row ? row.name_es.replace(/^(el|la|los|las) /, '') : t ? t.name_es : topic);
    const en = t && t.generated ? t.name_en || (t.search_en || [])[0] || '' : row ? row.thing.en : TOPIC_EN[topic] || '';
    return { motif: 'type', text: cap(text), icon: ICON_OF[(t && t.kind) || 'hobby'] || 'star', caption: String(en || 'ENGLISH').toUpperCase() };
  }

  /* ---------- The stamps of a profile ----------
     One per class (user.classes[i]: lesson, date, t), in the order they were done. kind: 'class', 'week' or 'special'
     («De vuelta»); u and k: the week and the place in it; seed: its slight, steady tilt. */
  function stampsOf(user, ctx) {
    const out = [];
    (user.classes || []).forEach((c, ci) => {
      if (!c || !c.lesson || !c.date) return;
      const w = L.whereOf(c.lesson);
      out.push(Object.assign({ ci, lesson: c.lesson, d: c.date, u: w.u || 1, k: w.k || 0, b: w.b || '', kind: kindOf(c.lesson), t: c.t || '', seed: ci * 3 + 1 },
        artOf(user, ci, ctx)));
    });
    return out;
  }
  // A stamp's slight tilt, in degrees (-4 to 4), the same every time.
  const tiltOf = s => ((s.seed * 37) % 9) - 4;
  // The week a day belongs to: the week of the last class on or before it (the first class's week before any).
  function weekOfDay(user, day) {
    const cs = (user.classes || []).filter(c => c && c.lesson && c.date);
    const c = cs.filter(x => x.date <= day).pop() || cs[0];
    return c ? L.whereOf(c.lesson).u || 1 : 1;
  }
  /* ---------- The special stamps ----------
     The animal's keepsakes became stamps (the owner, 6 Dec 2026): the first talk with the tutor («MI PROFE», two
     speech balloons) and each moment lived («ME PASÓ», with the keepsake's own picture); «De vuelta» is a class. They
     have no tiers and no count (content plan §8: a keepsake measures nothing). The checkpoints' keepsakes are the week
     stamps themselves. */
  const MOMENT_ART = { said_it: 'hello', caught_word: 'vinyl', read_it: 'glasses', got_question: 'bulb', whole_sentence: 'clapper', real_exchange: 'mug',
    by_accident: 'night', laughed: 'starGlasses' };
  const lower = s => String(s).charAt(0).toLowerCase() + String(s).slice(1);
  function specialsOf(user) {
    const out = [], cs = user.classes || [];
    const t = cs.findIndex(c => c && c.date && (c.note || c.self));
    if (t >= 0) out.push({ kind: 'special', sp: 'tutor', tutor: t, d: cs[t].date, u: L.whereOf(cs[t].lesson).u || 1, motif: 'talk', caption: 'MI PROFE',
      what: 'tu primera conversación con tu profe', seed: 40 });
    L.MILESTONES.forEach((m, i) => {
      const got = user.ms && user.ms[m.id];
      if (got && got.d) out.push({ kind: 'special', sp: 'ms', ms: m.id, d: got.d, w: got.w || '', u: weekOfDay(user, got.d), motif: MOMENT_ART[m.id], caption: 'ME PASÓ',
        what: lower(m.name), seed: 50 + i });
    });
    return out;
  }

  /* ---------- What VoiceOver says ----------
     One picture, one label: «Estampilla de la clase 3, Hablemos de música, 3 de diciembre, con un violín.» Before
     the strike it has no date yet. A special edition (docs/ux-bitacora.md, «Sorpresas») says so. */
  const PICTURES = { cat: 'un gato', catSleep: 'un gato que duerme', violin: 'un violín', laptop: 'un computador con un gráfico que sube',
    rocket: 'un cohete entre estrellas', map: 'un mapa antiguo con una brújula', book: 'un libro abierto', talk: 'dos globos de conversación',
    vinyl: 'un disco de vinilo', hello: 'un letrero que dice Hi', glasses: 'unos lentes frente a un letrero que dice Open', door: 'una puerta abierta con luz',
    robot: 'un robot amable', week: 'un camino que llega a una bandera', bulb: 'una ampolleta encendida', clapper: 'una claqueta de cine',
    mug: 'dos tazas de café', night: 'una noche estrellada', starGlasses: 'unos lentes de estrella' };
  const pictureOf = s => (s.motif === 'type' ? `las palabras «${s.text}»` : PICTURES[s.motif] || 'un dibujo');
  function labelOf(s, o) {
    o = o || {};
    const ed = s.ed ? ', edición especial' : '', when = o.undated ? '' : ', ' + dayMonth(s.d), pic = ', con ' + pictureOf(s);
    let who;
    if (s.kind === 'special') who = `Estampilla especial, ${s.what || 'de vuelta'}`;
    else if (s.kind === 'week') who = `Estampilla de tu semana ${s.u}, «${L.UNIT_NAMES[s.u - 1]}»`;
    else who = `Estampilla de la ${L.classWhere(s.lesson)}${s.t && !s.b ? ', ' + s.t : ''}`;
    return `${who}${ed}${when}${pic}.${o.undated ? ' Todavía sin fecha.' : ''}`;
  }

  /* ---------- The line a class leaves, in the learner's own voice ----------
     A lesson: «Ya puedo decir:» and its phrase (the page picks it: the one the learner was asked to say to someone).
     A week's review: what the week was for, said as theirs. «De vuelta» and Tu repaso: what they did. */
  const WEEK_CAN = { 1: 'hablar un minuto de mí, en inglés', 2: 'contar mi semana en inglés', 3: 'preguntar de vuelta y pedir que me hablen más lento',
    4: 'decir y entender números, edades, horas, días y precios', 5: 'contar qué hace la gente de mi vida', 6: 'contar cómo es un día mío y mi semana',
    7: 'decir qué estoy haciendo ahora, como en una llamada', 8: 'pedir algo en una tienda o un café, y preguntar dónde queda y cuánto cuesta',
    9: 'contar algo que pasó, en orden', 10: 'decir cómo me siento, qué me duele y qué pienso', 11: 'hacer planes, invitar, ofrecer y comparar',
    12: 'contar mi historia durante dos minutos' };
  // '' for a lesson (its line is a phrase), else the sentence the stamp leaves.
  function lineOf(id) {
    const w = L.whereOf(id);
    if (w.b === 'vuelta') return 'Volví, y mis frases siguen aquí.';
    if (w.b === 'repaso') return 'Repasé mis frases de la semana.';
    if (w.k === 6) return `Ya puedo ${WEEK_CAN[w.u] || 'hablar de mí en inglés'}.`;
    return '';
  }

  /* ---------- The English of a day besides its classes: small ink marks in the margin ----------
     The two-tap log (user.log entries with u: a song, a video…), never a mark for a day without one. */
  const GOT = ['no entendí nada', 'entendí algo', 'entendí mucho'];
  const marksOf = (user, day) => (user.log || []).filter(e => e && e.d === day && e.u != null && L.LOG_KINDS.some(k => k.id === e.w))
    .map(e => { const k = L.LOG_KINDS.find(x => x.id === e.w); return { w: e.w, icon: k.icon, text: `${k.label.charAt(0).toLowerCase() + k.label.slice(1)} (${GOT[e.u] || GOT[1]})` }; });

  return { WD, MO, cap, weekday, dayMonth, longDay, shortDay, pmDay, pmYear, placeOf, kindOf, artOf, stampsOf, tiltOf, weekOfDay, specialsOf, labelOf, pictureOf,
    lineOf, marksOf, TOPIC_EN, WEEK_CAN, MOMENT_ART };
});
