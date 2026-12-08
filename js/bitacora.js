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
  /* A stamp's English caption in Spanish, shown under the stamp where it has room, and the word to say when the stamp
     is tapped (tester round 3, p10). The owner kept the captions in English, the word being part of what is learnt
     (decision 6); B, with no English, could not read his stamp's only word. A caption already in Spanish (SEMANA 1,
     MI PROFE, ME PASÓ, DE VUELTA, TU MINUTO) has none. An interest row and a topic written for the learner bring
     their own Spanish. */
  const GLOSS = { SOCCER: 'fútbol', RACES: 'carreras', EXERCISE: 'ejercicio', COOKING: 'cocina', MUSIC: 'música', MOVIES: 'películas',
    'VIDEO GAMES': 'videojuegos', TRAVEL: 'viajes', BOOKS: 'libros', PETS: 'mascotas', PLANTS: 'plantas', CARS: 'autos', CRAFTS: 'manualidades',
    FAMILY: 'familia', 'MY DAY': 'mi día', DATA: 'datos', TECH: 'tecnología', WORK: 'trabajo', SALES: 'ventas', HEALTH: 'salud',
    TEACHING: 'enseñanza', 'MY TRADE': 'mi oficio', DRIVING: 'manejo', TOURISM: 'turismo', BUSINESS: 'negocios', 'I LOVE IT': 'me encanta',
    HISTORY: 'historia', SCIENCE: 'ciencia', ARTS: 'artes', ANIMALS: 'animales', FOOD: 'comida', SPORT: 'deporte', NATURE: 'naturaleza',
    HOME: 'hogar', REVIEW: 'repaso' };
  // {en: 'Books' (as it is said), cap: 'BOOKS' (as the stamp says it), es: 'libros'}, or null.
  function wordOf(caption, es) {
    const c = String(caption || '').trim().toUpperCase(), sp = es ? String(es).trim().replace(/^(el|la|los|las) /i, '') : GLOSS[c];
    return c && sp ? { en: cap(c.toLowerCase()), cap: c, es: sp } : null;
  }
  const fileOf = (x, type, es) => ({ file: x.file, shape: x.shape, alt: altOf(x, type && type.name), type: type || null, word: wordOf(type ? type.label : x.label_en, es) });
  const typed = (text, icon, caption, es) => ({ motif: 'type', text: cap(text), icon, caption: String(caption || 'ENGLISH').toUpperCase(), word: caption ? wordOf(caption, es) : null });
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
      return typed(text, ICON_OF[(t && t.kind) || 'hobby'] || 'star', t && t.generated ? t.name_en || enOfId(topic) : row ? row.thing.en : TOPIC_EN[topic],
        t && t.generated ? t.name_es : row ? row.thing.es : '');
    }
    // A pet that is not a cat (her words, the class's answers): the animals' stamp with her words for it.
    const pet = topic === 'pets' ? norm(`${own ? own.w : ''} ${JSON.stringify(c.values || {})}`) : '';
    if (pet && /\b(perr|dog|pez|peces|fish|tortug|turtle|conej|rabbit|hamster|pajar|bird|loro|parrot|caball|horse)/.test(pet) && !/\b(gat|cat|michi)/.test(pet))
      return fileOf(S.categories.animals, { name: short(own && own.w) || (t ? t.name_es : 'Mascotas'), label: TOPIC_EN.pets });
    if (row) return fileOf(S.categories[S.rows[row.id] || 'general'], { name: short(own && own.w) || rowName, label: row.thing.en.toUpperCase() }, row.thing.es);
    if (S.topics[topic]) return fileOf(S.topics[topic]);
    // A topic written for the learner, or one the list does not know: its category's stamp with its name.
    const k = t ? categoryOf(S, t) : 'general';
    return fileOf(S.categories[k], { name: t ? t.name_es : cap(topic.replace(/^gen-/, '').replace(/-/g, ' ')), label: t && t.generated ? t.name_en || enOfId(topic) : S.categories[k].label_en },
      t && t.generated ? t.name_es : '');
  }

  /* ---------- The stamps of a profile ----------
     One per class (user.classes[i]: lesson, date, t), in the order they were done. kind: 'class', 'week' or 'special'
     («De vuelta»); u and k: the week and the place in it; seed: its slight, steady tilt. */
  function stampsOf(user, ctx) {
    const out = [];
    (user.classes || []).forEach((c, ci) => {
      if (!c || !c.lesson || !c.date) return;
      const w = L.whereOf(c.lesson);
      out.push(Object.assign({ ci, lesson: c.lesson, d: c.date, u: w.u || 1, k: w.k || 0, b: w.b || '', kind: kindOf(c.lesson), t: c.t || '', seed: ci * 3 + 1,
        ed: (editionOf(c) || {}).kind || '' }, artOf(user, ci, ctx)));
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

  /* ---------- Sorpresas (docs/ux-bitacora.md): a fixed base and a variable layer that rewards real learning only ----------
     Every class gets its stamp, always. A «Edición especial» of a class's stamp comes only after one of six learning
     behaviours since the last class ended, on a seeded schedule; else a short postcard from its topic: the learner's
     first from class 3 on, then about one class in five. Never both in one ending, never on the first class, never
     for opening the app, never a timer, a count or a draw the learner makes. Decided once, when a new class ends, and
     kept on it (c.ed): a class from before has none, so no old day changes. */
  const ED = {
    r7: { name: 'Una frase de hace más de una semana', hint: 'Aparece cuando recuerdas una frase que aprendiste hace más de una semana.',
      line: e => (e.p ? `Te acordaste de «${e.p}», que aprendiste hace ${e.n} días.` : 'Te acordaste de una frase que aprendiste hace más de una semana.') },
    /* rm: every phrase of a class's «Recuerda» said from memory. It replaced cl («Una clase de corrido»: every phrase said
       without hearing it again), which rewarded not listening again, while the class asks a beginner to tap «Lento»
       (tester round 3, m4). A class that got cl keeps its stamp; its line no longer says how it was heard. */
    rm: { name: 'Todo de memoria', hint: 'Aparece cuando, al empezar una clase, dices de memoria todas las frases de «Recuerda».',
      line: () => 'Dijiste de memoria todas las frases de «Recuerda».' },
    cl: { name: 'Una clase de corrido', hint: '', line: () => 'Dijiste todas las frases de esta clase.' },
    fr: { name: 'Me acordé', hint: 'Aparece cuando recuerdas por primera vez una frase de otro día.',
      line: e => (e.p ? `Te acordaste de «${e.p}», ${e.n === 1 ? 'de ayer' : `de hace ${e.n} días`}.` : 'Te acordaste de una frase de otro día.') },
    mo: { name: 'Inglés de verdad', hint: 'Aparece cuando anotas un momento en que usaste inglés de verdad.', line: () => 'Anotaste un momento con inglés de verdad.' },
    // named as the class's offer names it: «tu profe» meant nothing to a learner who never met one (tester B-17)
    tu: { name: 'Conversaste con el profesor automático', hint: 'Aparece después de conversar por voz con el profesor automático, si quieres probarlo al final de una clase.', line: () => 'Conversaste por voz con el profesor automático.' },
    bk: { name: 'De vuelta a tus frases', hint: 'Aparece cuando vuelves a tus clases después de unos días.', line: () => 'Volviste a tus frases.' } };
  // When several happened: first one the learner has no edition of yet (tester round 4, m3: the first kinds came nearly
  // every class, and the last three never), then the one that says most about learning (cl: old classes only).
  const ED_ORDER = ['r7', 'rm', 'fr', 'mo', 'tu', 'bk'];
  /* A number in [0, 1) from the learner and the class (FNV-1a and a final mix): the same every time, so a reload never
     draws again. The learner is their name and their first class. */
  function roll(tag, user, lesson) {
    const first = (user.classes || []).find(c => c && c.lesson) || {};
    let h = 0x811c9dc5;
    for (const ch of `bitacora|${tag}|${user.name || ''}|${first.lesson || ''}|${lesson}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193); }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  /* The behaviours since the last class ended that the profile tells: a moment or the English of a day logged, a talk
     with the tutor after the last class, a return after three days or more without one. The class adds what only it
     knows (r7, rm, fr). ci: the class just ended; day: today. A moment or a song noted on the last class's own day
     counts when it came after that class ended: both carry the time (at, ms) since 8 Dec 2026; older ones only from the
     next day on (logic tester, L-5: one noted after a class, the same day, never counted for any class). */
  function behavioursOf(user, ci, day) {
    const prev = ci > 0 ? user.classes[ci - 1] : null, since = prev ? prev.date : '', out = {};
    const after = e => e.d <= day && (e.d > since || (e.d === since && !!prev && prev.at > 0 && e.at > prev.at));
    if (Object.values(user.ms || {}).some(m => m && after(m)) || (user.log || []).some(e => e && e.u != null && after(e))) out.mo = {};
    if (prev && (prev.note || prev.self)) out.tu = {};
    if (prev && L.daysBetween(prev.date, day) >= 3) out.bk = {};
    return out;
  }
  // A class's edition, read: {kind, k} or null ('pc' is a postcard, not an edition).
  const editionOf = c => { const m = /^(r7|rm|cl|fr|mo|tu|bk)(?::([\w.-]+))?$/.exec((c && c.ed) || ''); return m ? { kind: m[1], k: m[2] || '' } : null; };
  // The topic whose postcards a class takes: its own; a «Lo mío» class, its interest row's (row: the learner's).
  const cardTopic = (c, row) => { const t = L.lessonParts(c.lesson).topic; return t === 'my-interest' ? (row ? 'row:' + row.id : '') : t; };
  /* The category whose cards a catalogue topic goes on with once its own were all given (tester army, A-10: a topic has
     two, and the third came again as new): the nearest in meaning, chosen by hand. categoryOf matches words, and a
     topic's words can mislead it (Educación's «jardín» is a kindergarten, not a garden). */
  const CARDS_AFTER = { soccer: 'sport', formula1: 'sport', fitness: 'health', cooking: 'food', music: 'music', 'movies-series': 'arts',
    'video-games': 'tech', travel: 'travel', reading: 'general', pets: 'animals', gardening: 'nature', cars: 'general', crafts: 'arts', family: 'family',
    'daily-life': 'home', 'data-science': 'tech', programming: 'tech', office: 'work', sales: 'work', health: 'health', teaching: 'general',
    trades: 'home', driving: 'travel', hospitality: 'travel', business: 'work' };
  /* The cards a topic takes (content/postcards.json), {key, list} or null: its own ('topics'); else, for a topic
     written for the learner (gen-*) or an interest row that has none, its category's ('categories'): the category of
     its stamp («Las estampillas»: a row's in stamps.json's rows, a topic's by categoryOf). key: the cards that go in
     turn, the topic's ('pets', 'row:history') or the category's ('cat:history'), so two topics of one category share
     them. cards: the file, or its topics alone; ctx: {cat: the catalogue, art: content/stamps.json}, without which a
     topic has only its own cards. */
  function cardsOf(t, cards, ctx) {
    if (!t || !cards) return null;
    const own = (cards.topics || cards)[t];
    if (Array.isArray(own) && own.length) return { key: t, list: own };
    const S = ctx && ctx.art, row = /^row:/.test(t), e = S && !row && ctx.cat ? L.topicById(ctx.cat, t) : null;
    const k = !S ? '' : row ? S.rows[t.slice(4)] || 'general' : e ? categoryOf(S, e) : '';
    const list = k && cards.categories ? cards.categories[k] : null;
    return Array.isArray(list) && list.length ? { key: 'cat:' + k, list } : null;
  }
  /* Every card a topic may bring, in the order they come: its own, then its category's (CARDS_AFTER for a catalogue
     topic, as cardsOf for the rest), each once: [{id, card}], id being the card's words. */
  function cardSeq(t, cards, ctx) {
    const got = cardsOf(t, cards, ctx), out = [], ids = new Set();
    if (!got) return out;
    const add = list => (Array.isArray(list) ? list : []).forEach(card => { const id = JSON.stringify(card && card.l); if (card && !ids.has(id)) { ids.add(id); out.push({ id, card }); } });
    add(got.list);
    const after = got.key === t && cards.categories ? CARDS_AFTER[t] || (/^row:/.test(t) && ctx && ctx.art ? ctx.art.rows[t.slice(4)] || 'general' : '') : '';
    if (after) add(cards.categories[after]);
    return out;
  }
  /* The card each class that kept 'pc' shows, from the first class on: the first card of its topic's (cardSeq) that no
     class before it showed, or none once every one was shown: a card is never given twice (tester army, A-10). out:
     the cards by class; shown: the ids given. upTo: the classes read, the first ones. */
  function cardsGiven(user, upTo, cards, row, ctx) {
    const out = [], shown = new Set();
    (user.classes || []).slice(0, upTo).forEach((c, ci) => {
      if (!c || c.ed !== 'pc') return;
      const t = cardTopic(c, row), next = cardSeq(t, cards, ctx).find(x => !shown.has(x.id));
      if (next) { shown.add(next.id); out[ci] = { topic: t, card: next.card }; }
    });
    return { out, shown };
  }
  /* What a new class ends with, decided once and kept on it (c.ed): an edition, its kind and, for a recall, the key of
     the phrase ('r7:pets-1.p1'); 'pc', a postcard; or '' (nothing is kept). Editions: weeks 1 and 2, three classes in
     four that follow a behaviour; from week 3, one in four; the week's last class gets one whenever a behaviour
     happened and none came that week. Postcards, in a class of a topic that has cards, its own or its category's (not
     Tu repaso, «De vuelta» or a week's review), that brought no edition: the learner's first comes in the first such
     class from class 3 on (tester round 4, m6: an engaged learner had an edition in three classes in four, and 63 % of
     them saw no postcard in two weeks), then one in five. All of it read from the classes kept before this one. did:
     what the class saw, {r7: {k}, rm: {}, fr: {k}}; cards: content/postcards.json (or its topics alone); row: the
     learner's interest row; ctx: {cat, art}, as for cardsOf. */
  function surpriseFor(user, ci, did, day, cards, row, ctx) {
    const c = user.classes[ci];
    if (!c || !c.lesson || ci === 0) return '';
    const before = user.classes.slice(0, ci), had = new Set(before.map(x => (editionOf(x) || {}).kind));
    const all = Object.assign({}, behavioursOf(user, ci, day), did || {}), w = L.whereOf(c.lesson);
    const kind = ED_ORDER.find(k => all[k] && !had.has(k)) || ED_ORDER.find(k => all[k]);
    if (kind) {
      const weekHas = user.classes.some((x, i) => i !== ci && editionOf(x) && L.whereOf(x.lesson).u === w.u);
      if (roll('ed', user, c.lesson) < ((w.u || 1) <= 2 ? 0.75 : 0.25) || (w.k === 6 && !weekHas)) return kind + (all[kind].k ? ':' + all[kind].k : '');
    }
    if (kindOf(c.lesson) !== 'class' || L.builtOf(c.lesson)) return '';
    // A postcard only while its topic has one the learner has not had: never one given before, as new.
    const shown = cardsGiven(user, ci, cards, row, ctx).shown;
    if (!cardSeq(cardTopic(c, row), cards, ctx).some(x => !shown.has(x.id))) return '';
    const first = ci >= 2 && !before.some(x => x && x.ed === 'pc');
    return first || roll('pc', user, c.lesson) < 0.2 ? 'pc' : '';
  }
  /* The line under a special edition: what the learner did, never a count of anything. phrase(key): the phrase's
     English, as the page writes it; the days run from the day it was learned to the day of the class. */
  function editionLine(user, c, phrase) {
    const e = editionOf(c);
    if (!e) return '';
    const ph = e.k && user.ph && user.ph[e.k], p = e.k && phrase ? phrase(e.k) : '';
    return ED[e.kind].line({ p, n: ph ? L.daysBetween(ph[0], c.date) : 0 });
  }
  /* A class's postcard: {topic, card}, its topic's next card that no class before it showed (cardsGiven), or null. Only a
     class that kept 'pc' has one, so no old day gains one; one kept when every card had been given shows none, rather
     than one given before. cards, row, ctx: as for surpriseFor. */
  function postcardFor(user, ci, cards, row, ctx) {
    const c = user.classes[ci];
    if (!c || c.ed !== 'pc') return null;
    return cardsGiven(user, ci + 1, cards, row, ctx).out[ci] || null;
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
    labelOf, pictureOf, lineOf, marksOf, TOPIC_EN, GLOSS, wordOf, WEEK_CAN, ED, ED_ORDER, roll, behavioursOf, surpriseFor, editionOf, editionLine, cardsOf, postcardFor,
    CARDS_AFTER, cardSeq };
});
