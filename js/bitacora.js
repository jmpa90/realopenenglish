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
     Every stamp is one of phase 5's pictures (content/stamps.json, docs/ux-bitacora.md, «Las estampillas»; ctx.art):
     a catalogue topic has its own; a topic written for the learner and a «Lo mío» class take their category's, with
     the topic's name laid over it in type; a week's review, Tu repaso, «De vuelta», the first talk with the tutor and
     each moment have theirs. A pet that is not a cat takes the animals' stamp with the learner's own words: a dog is
     never drawn as a cat. Without the list (it did not load) a stamp is its name in type with a small icon. */
  // The English of each catalogue topic, as its first class says it ("I like soccer.", "I like to cook."): the caption
  // of a stamp in type. RACES for formula1, as on its picture: a stamp carries no trademark.
  const TOPIC_EN = { soccer: 'SOCCER', formula1: 'RACES', fitness: 'EXERCISE', cooking: 'COOKING', music: 'MUSIC', 'movies-series': 'MOVIES',
    'video-games': 'VIDEO GAMES', travel: 'TRAVEL', reading: 'BOOKS', pets: 'PETS', gardening: 'PLANTS', cars: 'CARS', crafts: 'CRAFTS', family: 'FAMILY',
    'daily-life': 'MY DAY', 'data-science': 'DATA', programming: 'TECH', office: 'WORK', sales: 'SALES', health: 'HEALTH', teaching: 'TEACHING',
    trades: 'MY TRADE', driving: 'DRIVING', hospitality: 'TOURISM', business: 'BUSINESS' };
  const ICON_OF = { hobby: 'star', job: 'briefcase', life: 'home', generic: 'star' };
  const norm = s => L.stripAccents(String(s || '').toLowerCase());
  // A class's own words: the learner's words for its topic ({t, w} of user.own; an interest row for my-interest).
  const ownOf = (user, topic) => (user.own || []).find(o => o && (o.t === topic || (topic === 'my-interest' && /^row:/.test(o.t)))) || null;
  // The learner's words as a stamp's name, when they fit on it (else the topic's own name is used).
  const short = s => (s && String(s).trim().length <= 24 ? cap(String(s).trim()) : '');
  // What a picture shows, after «Estampilla: », with a topic's name where it goes («un reloj de arena y las palabras «Historia»»).
  const altOf = (x, name) => String(x.alt_es || '').replace(/^Estampilla: /, '').replace('{name}', name || '');
  const fileOf = (x, type) => ({ file: x.file, shape: x.shape, alt: altOf(x, type && type.name), type: type || null });
  const typed = (text, icon, caption) => ({ motif: 'type', text: cap(text), icon, caption: String(caption || 'ENGLISH').toUpperCase() });
  const enOfId = id => String(id).replace(/^gen-/, '').replace(/-/g, ' ').toUpperCase();   // gen-war-history: WAR HISTORY
  function keywordHits(t, kws) {   // as js/logic.js
    let hits = 0, first = t.length;
    for (const kw of kws) { const pos = t.indexOf(kw.endsWith('*') ? ' ' + kw.slice(0, -1) : ' ' + kw + ' '); if (pos >= 0) { hits++; first = Math.min(first, pos); } }
    return [hits, first];
  }
  /* The category of a topic with no stamp of its own («Las estampillas»): its interest row's; else the one with the
     most keyword hits in its id, Spanish name and keywords, its emoji one more, ties to the earliest hit and then to
     the list's order; else work for a job and general for the rest. S: content/stamps.json; t: a catalogue entry. */
  function categoryOf(S, t) {
    if (t.row && S.rows[t.row]) return S.rows[t.row];
    const text = L.normText([String(t.id || '').replace(/^gen-/, '').replace(/-/g, ' '), t.name_es || ''].concat(t.keywords || []).join(' '));
    const em = String(t.emoji || '').replace(/️/g, '');
    let best = null;
    for (const k of S.order) {
      let [n, first] = keywordHits(text, S.categories[k].keywords);
      if (em && S.categories[k].emoji.includes(em)) n++;
      if (n && (!best || n > best.n || (n === best.n && first < best.first))) best = { k, n, first };
    }
    return best ? best.k : t.kind === 'job' ? 'work' : 'general';
  }
  /* ctx: {cat: the catalogue, row: the learner's interest row (for my-interest), art: content/stamps.json}. Returns
     {file, shape, alt, type: the name laid over a category's stamp {name, label} or null} or, without the list,
     {motif: 'type', text, icon, caption}. */
  function artOf(user, ci, ctx) {
    ctx = ctx || {};
    const S = ctx.art, c = user.classes[ci], w = L.whereOf(c.lesson), kind = kindOf(c.lesson);
    if (kind === 'special') return S ? fileOf(S.built.vuelta) : typed('De vuelta', 'home', 'DE VUELTA');
    if (kind === 'week') return S && S.weeks[w.u] ? fileOf(S.weeks[w.u]) : typed('Semana ' + w.u, 'star', 'SEMANA ' + w.u);   // Tu minuto and the checkpoints
    if (w.b) return S ? fileOf(S.built.repaso) : typed(L.BUILT_NAMES[w.b], 'repeat', 'REVIEW');   // Tu repaso
    const topic = L.lessonParts(c.lesson).topic, t = ctx.cat ? L.topicById(ctx.cat, topic) : null, own = ownOf(user, topic);
    const row = topic === 'my-interest' ? ctx.row : null, rowName = row ? cap(row.name_es.replace(/^(el|la|los|las) /, '')) : '';
    if (!S) {
      const text = (own && own.w) || (t && t.generated ? t.name_es : row ? rowName : t ? t.name_es : topic);
      return typed(text, ICON_OF[(t && t.kind) || 'hobby'] || 'star', t && t.generated ? t.name_en || enOfId(topic) : row ? row.thing.en : TOPIC_EN[topic]);
    }
    // A pet that is not a cat (her words, the class's answers): the animals' stamp with her words for it.
    const pet = topic === 'pets' ? norm(`${own ? own.w : ''} ${JSON.stringify(c.values || {})}`) : '';
    if (pet && /\b(perr|dog|pez|peces|fish|tortug|turtle|conej|rabbit|hamster|pajar|bird|loro|parrot|caball|horse)/.test(pet) && !/\b(gat|cat|michi)/.test(pet))
      return fileOf(S.categories.animals, { name: short(own && own.w) || (t ? t.name_es : 'Mascotas'), label: TOPIC_EN.pets });
    if (row) return fileOf(S.categories[S.rows[row.id] || 'general'], { name: short(own && own.w) || rowName, label: row.thing.en.toUpperCase() });
    if (S.topics[topic]) return fileOf(S.topics[topic]);
    // A topic written for the learner, or one the list does not know: its category's stamp with its name.
    const k = t ? categoryOf(S, t) : 'general';
    return fileOf(S.categories[k], { name: t ? t.name_es : cap(topic.replace(/^gen-/, '').replace(/-/g, ' ')), label: t && t.generated ? t.name_en || enOfId(topic) : S.categories[k].label_en });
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
     stamps themselves. ctx.art: content/stamps.json, as for stampsOf. */
  const lower = s => String(s).charAt(0).toLowerCase() + String(s).slice(1);
  function specialsOf(user, ctx) {
    const S = ctx && ctx.art, out = [], cs = user.classes || [];
    const t = cs.findIndex(c => c && c.date && (c.note || c.self));
    if (t >= 0) out.push(Object.assign({ kind: 'special', sp: 'tutor', tutor: t, d: cs[t].date, u: L.whereOf(cs[t].lesson).u || 1,
      what: 'tu primera conversación con tu profe', seed: 40 }, S ? fileOf(S.tutor) : typed('Mi profe', 'star', 'MI PROFE')));
    L.MILESTONES.forEach((m, i) => {
      const got = user.ms && user.ms[m.id];
      if (got && got.d) out.push(Object.assign({ kind: 'special', sp: 'ms', ms: m.id, d: got.d, w: got.w || '', u: weekOfDay(user, got.d),
        what: lower(m.name), seed: 50 + i }, S && S.moments[m.id] ? fileOf(S.moments[m.id]) : typed('Me pasó', 'star', 'ME PASÓ')));
    });
    return out;
  }

  /* ---------- What VoiceOver says ----------
     One picture, one label: «Estampilla de la clase 3, Hablemos de música, 3 de diciembre, con un violín.» Before
     the strike it has no date yet. A special edition (docs/ux-bitacora.md, «Sorpresas») says so. The picture's words
     are its list's (content/stamps.json, alt_es). */
  const pictureOf = s => s.alt || (s.motif === 'type' ? `las palabras «${s.text}»` : 'un dibujo');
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

  return { WD, MO, cap, weekday, dayMonth, longDay, shortDay, pmDay, pmYear, placeOf, kindOf, artOf, categoryOf, stampsOf, tiltOf, weekOfDay, specialsOf,
    labelOf, pictureOf, lineOf, marksOf, TOPIC_EN, WEEK_CAN };
});
