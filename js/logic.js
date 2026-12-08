/* Ya Entendí, page logic without the DOM: matching, slot filling, the ChatGPT hand-off, the tutor's note,
   the learner's path and the profile. Ports of the reference algorithms in tools/validate_content.py
   (match_topics, match_interests, fill, build_handoff, parse_note); tests/logic.test.js checks both agree.
   Loaded by index.html as window.YE and by Node in the tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YE = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- Text ---------- */
  const stripAccents = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
  const normText = text => ' ' + stripAccents(String(text).toLowerCase()).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  const codePoints = s => Array.from(String(s)).length;
  const SLOT_RE = /\{([a-z]+)\}/g;
  // A value that ends with its own stop (a title the learner typed: «E.T.», «¿Qué pasó ayer?») takes the place of the
  // full stop after it.
  const fill = (text, values) => String(text).replace(/\{([a-z]+)\}(\.?)/g, (m, k, dot) => (values[k] != null ? values[k] + (dot && /[.!?]$/.test(values[k]) ? '' : dot) : m));
  const sentence = (text, values) => { const s = fill(text, values); return s.slice(0, 1).toUpperCase() + s.slice(1); };
  const clip = (text, limit) => {
    text = String(text).replace(/\s+/g, ' ').trim();
    return text.length <= limit ? text : text.slice(0, limit - 1).replace(/\s+$/, '') + '…';
  };

  /* ---------- Topics and interests (spec 7.1) ---------- */
  function keywordHits(t, keywords) {
    let hits = 0, first = t.length;
    for (const kw of keywords) {
      const pos = t.indexOf(kw.endsWith('*') ? ' ' + kw.slice(0, -1) : ' ' + kw + ' ');
      if (pos >= 0) { hits++; first = Math.min(first, pos); }
    }
    return [hits, first];
  }
  function matchRows(text, rows) {
    const t = normText(text), found = [];
    for (const row of rows) {
      const [hits, first] = keywordHits(t, row.keywords || []);
      if (hits) found.push([-hits, first, row.id]);
    }
    found.sort((a, b) => a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0));
    return found.map(f => f[2]);
  }
  const matchTopics = (text, catalogue) => matchRows(text, catalogue.topics);
  const matchInterests = (text, interests) => matchRows(text, interests.rows);

  /* ---------- Slots (spec 4.2) ---------- */
  const RESERVED = {
    pron: { he: { en: "he's", es: 'él', say: 'jiis' }, she: { en: "she's", es: 'ella', say: 'shiis' } },
    poss: { he: { en: 'his', es: 'su', say: 'jis' }, she: { en: 'her', es: 'su', say: 'jer' } },
    he: { he: { en: 'he', es: 'él', say: 'ji' }, she: { en: 'she', es: 'ella', say: 'shi' } } };   // {he}: from week 5
  const RESERVED_WORDS = { "he's": 'he', "she's": 'she', his: 'he', her: 'she', he: 'he', she: 'she' };
  const usesPerson = lesson => /\{(pron|poss|he)\}/.test(JSON.stringify([lesson.phrases || [], lesson.dialogue || []]));
  // The answer to "¿Él o ella?" is kept with the slot that names the person, so later lessons reuse it.
  const genderKey = lesson => { const s = (lesson.slots || []).find(x => x.type === 'name'); return s ? 'pron:' + s.id : 'pron'; };
  const cleanValue = (v, max) => String(v).replace(/[{}\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 24);
  /* Spanish written with both genders (spec 4.2). A bare form, "divertido/a", is about the person the learner
     names in a lesson with {pron} or {poss}, or about the thing chosen in the slot the lesson names in 'agree'.
     A form in square brackets, "[cansado/a]", is about the learner. The learner never reads a slash. */
  const feminine = w => (/[oe]$/i.test(w) ? w.slice(0, -1) + 'a' : /ón$/i.test(w) ? w.slice(0, -2) + 'ona' : /és$/i.test(w) ? w.slice(0, -2) + 'esa' : w + 'a');
  const genderize = (es, g) => String(es).replace(/(?<!\[)([a-zñáéíóú]+)\/a(?![a-zñáéíóú\]])/gi, (m, w) => (g === 'she' ? feminine(w) : w));
  // g: 'she', 'he', or anything else ("Prefiero no decir", or not asked yet), which writes both words in full:
  // "cansado o cansada"; forms side by side stay together, "profesor universitario o profesora universitaria".
  const forLearner = (text, g) => String(text).replace(/\[[a-zñáéíóú]+\/a\](?: \[[a-zñáéíóú]+\/a\])*/gi, run => {
    const words = run.split(' ').map(x => x.slice(1, -3)), he = words.join(' '), she = words.map(feminine).join(' ');
    return g === 'he' ? he : g === 'she' ? she : he + ' o ' + she;
  });
  /* A lesson as one gate answer gets it (spec 4.6; apply_variant in the validator): 'phrases' and 'dialogue' are
     replaced item by item, by id; any other field of the variant replaces the lesson's. */
  function applyVariant(lesson, vid) {
    const out = Object.assign({}, lesson), body = (lesson.variants || {})[vid];
    delete out.variants;
    for (const k of Object.keys(body || {})) {
      if ((k === 'phrases' || k === 'dialogue') && Array.isArray(out[k])) out[k] = out[k].map(x => body[k].find(y => y.id === x.id) || x);
      else out[k] = body[k];
    }
    return out;
  }
  // A copy of a lesson for this learner: their variant of it, and every "[x/a]" written out, in all its texts. lg: the
  // learner's own answer ('he', 'she' or 'x'), which fillItem needs where a word is about them and the person together.
  function lessonFor(lesson, g, vid) {
    const walk = v => (typeof v === 'string' ? forLearner(v, g) : Array.isArray(v) ? v.map(walk)
      : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v);
    return lesson ? Object.assign(walk(applyVariant(lesson, vid)), { lg: g || '' }) : lesson;
  }
  // The stored answer of a choice slot: the option's English text, or its key where two options share the English.
  const optKey = o => o.k || o.en;
  const optionOf = (slot, v) => (slot.options || []).find(o => optKey(o) === v);
  const LEARNER_G = [['he', 'En masculino: «cansado»'], ['she', 'En femenino: «cansada»'], ['x', 'Prefiero no decir']];
  // The first word of a lesson that is written differently for a man and a woman: ['solo', 'sola'], or null.
  const learnerWord = lesson => { const m = /\[([a-zñáéíóú]+)\/a\]/i.exec(JSON.stringify(lesson || '')); return m ? [m[1], feminine(m[1])] : null; };

  /* ---------- What the learner already said (the free text of the first run) ----------
     Nothing here is certain, so the page shows what it understood and asks once ("Tu gata se llama Luna, ¿cierto?")
     in place of the questions. Only plain statements are read: an animal the learner says they have, its name,
     a proper name among a slot's options (a team), and what they say they like. */
  const PET_WORDS = 'gat[oa]s?|gatit[oa]s?|perr[oa]s?|perrit[oa]s?|cachorr[oa]s?|conej[oa]s?|pajar(?:o|ito)s?|loros?|hamsters?|caballos?|yeguas?|mascotas?';
  const NOT_A_NAME = new Set(['mi', 'el', 'la', 'un', 'una', 'y', 'se', 'como', 'igual', 'asi', 'que', 'de', 'tu', 'su', 'los', 'las']);
  function aboutFacts(about) {
    const raw = String(about || ''), t = normText(raw), out = { pet: null, petname: '', past: false };
    const tp = notPeople(t);
    out.past = PET_PAST.some(re => re.test(tp));
    // "tengo un gato" says it of today, unless a "no" comes right before it; "mi gato" alone does when nothing speaks of the past.
    let m = new RegExp(' (?:tengo|tenemos|adopte|vivo con|cuido) (?:a )?(un|una|dos|tres|mi|mis) (' + PET_WORDS + ') ').exec(t);
    const has = !!m && !/ (?:no|nunca|tampoco)(?: (?:lo|la|los|las))? $/.test(t.slice(0, m.index + 1));
    if (!has) m = out.past ? null : new RegExp(' (mi|mis) (' + PET_WORDS + ') ').exec(t.replace(/ (?:no|nunca|tampoco) (?:tengo|tenemos) (?:a )?(?:mi|mis) /g, ' '));
    if (m) {
      const word = m[2], fem = /as?$/.test(word) && !/mascotas?$/.test(word);
      const num = m[1] === 'mi' ? (fem ? 'una' : 'un') : m[1] === 'mis' ? '' : m[1];
      out.pet = { word, num, es: num ? num + ' ' + word : '' };
      const n = /\bse\s+llaman?\s+([A-Za-zÑñÁÉÍÓÚáéíóúü]+)/.exec(raw)
        || !out.past && new RegExp('\\bmi\\s+(?:' + PET_WORDS.replace(/a\(\?:o\|ito\)/, '[aá](?:o|ito)') + ')\\s+([A-ZÑÁÉÍÓÚ][A-Za-zÑñÁÉÍÓÚáéíóúü]+)', 'i').exec(raw);
      const name = n && !NOT_A_NAME.has(stripAccents(n[1].toLowerCase())) && (n[0].startsWith('mi') ? /^[A-ZÑÁÉÍÓÚ]/.test(n[1]) : true) ? n[1] : '';
      if (name && (num === 'un' || num === 'una')) out.petname = name.slice(0, 1).toUpperCase() + name.slice(1);   // one animal, one name
    }
    return out;
  }
  /* An animal the learner speaks of in the past ("mi gato se murió", "tenía un perro", "mi gata se llamaba Luna").
     It is never read back as one they have: they are asked, gently, and nothing they say is about having it today. */
  const GONE = '(?:se )?(?:me |nos )?(?:murio|murieron|fallecio|fallecieron|partio|partieron)|se (?:me |nos )?(?:fue|fueron|perdio|perdieron|escapo|escaparon)|ya no (?:esta|estan|vive|viven|lo tengo|la tengo|los tengo|las tengo)';
  const PEOPLE = 'abuel[oa]s?|mama|papa|madre|padre|espos[oa]|marido|senora|herman[oa]s?|hij[oa]s?|ti[oa]s?|suegr[oa]s?|novi[oa]|pareja|amig[oa]s?|vecin[oa]s?';
  const PET_PAST = [
    new RegExp(' (?:' + PET_WORDS + ')(?: [a-z0-9]+){0,3}? (?:' + GONE + ') '),
    new RegExp(' (?:' + PET_WORDS + ')(?: [a-z0-9]+)? (?:era|eran|se llamaba|se llamaban) '),
    new RegExp(' (?<! (?:no|nunca|jamas) )(?:tenia|teniamos|tuve|tuvimos|perdi|perdimos|extrano|extranamos|echo de menos) (?:a )?(?:mucho a )?(?:un|una|dos|tres|mi|mis|el|la|los|las|nuestro|nuestra|varios|varias|muchos|muchas)? ?(?:' + PET_WORDS + ') '),
    new RegExp(' (?:murio|murieron|fallecio|fallecieron) (?:[a-z0-9]+ ){0,4}?(?:' + PET_WORDS + ') '),
    new RegExp(' ya no tengo(?: (?:a|un|una|mi|mis|ni|mas))* (?:' + PET_WORDS + ') '),
    new RegExp(' (?:' + PET_WORDS + ') (?:[a-z0-9]+ ){0,8}?(?:murio|murieron|fallecio|fallecieron|ya no esta conmigo|ya no estan conmigo|ya no esta con nosotros) ')
  ];
  // A person who died is not the animal: "mi abuelo murió y me gustan los gatos" says nothing of a pet.
  const notPeople = t => t.replace(new RegExp(' (?:' + PEOPLE + ')(?: [a-z0-9]+){0,2}? (?:' + GONE + ') ', 'g'), ' . ')
    .replace(new RegExp(' (?:murio|murieron|fallecio|fallecieron) (?:mi|mis|el|la|un|una|nuestro|nuestra) (?:' + PEOPLE + ') ', 'g'), ' . ');
  const LIKES = / (?:me gusta|me gustan|me encanta|me encantan|amo|adoro|soy fan|fanatic[oa]) /;
  const TEAM_ALIASES = { 'colo-colo': ['colo colo', 'colocolo', 'del colo', 'el colo', 'albo', 'albos', 'cacique'], 'universidad de chile': ['de la u', 'la u', 'los azules', 'bulla'],
    chile: ['la roja', 'la seleccion'], barcelona: ['barca', 'barsa'], 'manchester city': ['el city'] };
  const bare = es => normText(es).trim().replace(/^(los|las|el|la|un|una|mi|mis) /, '');
  /* Answers the learner already gave in their own words, for the slots of this lesson that have no answer yet:
     {slot id: the value to store}. */
  /* A slot whose phrases ask what the learner's own words answer: what they use, like or do, said of themselves, today
     («I use {tool}.», «My favorite team is {team}.»). A slot of what they want to learn, do not know, a second or a
     first one, another person's, a past day's or an opinion is never filled from their words: «…SQL, Python…» gave
     «No conozco Python.» and «Quiero aprender Python.» (learner A's tester, A-2). */
  const OWN_SAY = /^(?:(?:yes, i do\. |yes, |today, |now )?i(?: (?:really |usually |always )?(?:use|like|love|play|work with|watch|listen to|follow|support)\b|'m a fan of\b|'m \{x\})|my favou?rite [a-z ]+ is \{x\})/i;
  const ownSlot = (lesson, id) => { const ps = ((lesson && lesson.phrases) || []).filter(p => slotsIn(p.en).includes(id));
    return ps.length > 0 && ps.every(p => { const t = p.en.replace('{' + id + '}', '{x}'); return OWN_SAY.test(t) && !NOT_RE.test(t) && !/\b(?:too|first)\b/i.test(t); }); };
  function prefillSlots(lesson, about, known) {
    const t = normText(about || ''), facts = aboutFacts(about), out = {};
    if (!t.trim() || !lesson) return out;
    known = known || {};
    const likeSlots = new Set();   // slots of a phrase that says what the learner likes
    for (const p of lesson.phrases || []) if (/^(me gustan?|me encantan?|amo|adoro) /i.test(p.es)) slotsIn(p.es).forEach(k => likeSlots.add(k));
    for (const s of lesson.slots || []) {
      if (known[s.id] != null && known[s.id] !== '') continue;
      if (s.type === 'name') { if (s.id === 'petname' && facts.petname) out[s.id] = facts.petname; continue; }
      const opts = s.options || [];
      if (s.id === 'pet') {
        const o = facts.pet && facts.pet.es && opts.find(x => normText(x.es).trim() === facts.pet.es);
        if (o) out[s.id] = optKey(o);
        continue;
      }
      let best = null;
      for (const o of opts) {
        const proper = /^[A-ZÑÁÉÍÓÚ]/.test(o.es), full = normText(o.es), b = bare(o.es);
        let at = -1;
        if (proper) {
          if (!ownSlot(lesson, s.id)) continue;
          at = t.indexOf(full);
          for (const a of TEAM_ALIASES[o.es.toLowerCase()] || []) if (at < 0) at = t.indexOf(' ' + a + ' ');
        } else if (likeSlots.has(s.id)) at = b.includes(' ') ? t.indexOf(' ' + b + ' ') : LIKES.test(t) ? t.indexOf(full) : -1;   // two words are enough on their own
        if (at >= 0 && (!best || full.length > best.len)) best = { o, len: full.length };
      }
      // "tengo un gato" already says which animals a phrase about liking them is about: never asked again.
      if (!best && likeSlots.has(s.id) && facts.pet && !facts.past && /^una?$/.test(facts.pet.num) && !/ (?:y|tambien) (?:un|una|dos|tres|mi|mis) /.test(t)) {
        const kind = /^gat/.test(facts.pet.word) ? 'los gatos' : /^perr/.test(facts.pet.word) ? 'los perros' : '';
        const o = kind && opts.find(x => normText(x.es).trim() === kind);
        if (o) best = { o, len: 0 };
      }
      if (best) out[s.id] = optKey(best.o);
    }
    // never one answer in two slots of a lesson («Uso Python.» and «También uso Python.»): the first keeps it
    const seen = new Set();
    for (const k of Object.keys(out)) { if (seen.has(out[k])) delete out[k]; else seen.add(out[k]); }
    return out;
  }
  // The answer to a topic's gate, when the learner already said it: they have a pet.
  // An animal they only speak of in the past: 'gone', the answer that takes them to classes about the animals they like.
  const gateFromAbout = (topicId, about) => { const f = topicId === 'pets' ? aboutFacts(about) : null; return !f ? '' : f.pet ? 'yes' : f.past ? 'gone' : ''; };
  /* The learner told us an animal of theirs died or is gone: the companion is never a cat or a dog first. */
  const lostAnimal = (user) => !!(user && (user.lost || aboutFacts(user.about).past));
  const NEUTRAL_FIRST = ['fox', 'penguin', 'owl'];
  const animalsFor = user => (lostAnimal(user) ? ANIMALS.filter(a => NEUTRAL_FIRST.includes(a.id)).concat(ANIMALS.filter(a => !NEUTRAL_FIRST.includes(a.id))) : ANIMALS);
  /* What a typed name names (the slot's name_of): a title ('title': a book, a show, a game) and the name of an
     artist, a band or a writer ('artist': the slots that ask for one) are written as on a cover, with their own
     punctuation and up to eight words («Yo, robot», «2001: Una odisea del espacio», «J. S. Bach», «La Sonora de Tommy
     Rey»); a person the learner knows, a pet, a place, a team or a brand keep the rules of a name (content tester, C-1). */
  const ARTIST_SLOTS = new Set(['artist', 'liveact', 'author']);
  const nameKind = slot => (!slot ? '' : slot.name_of === 'person' && ARTIST_SLOTS.has(slot.id) ? 'artist' : slot.name_of || '');
  const WORK = new Set(['title', 'artist']);
  // The longest answer a typed slot keeps: 40 for a title or an artist («Crónica de una muerte anunciada»), 30 for a
  // person, whose Chilean name can be long («María de los Ángeles»: learner B's tester, B-2), else its max.
  const nameMax = slot => { const k = nameKind(slot); return WORK.has(k) ? 40 : k === 'person' ? 30 : (slot && slot.max) || 24; };
  // A sentence about the work, not its name: «me gusta Dune», «mi libro favorito es Fundación», «no sé».
  const SAYS = /^(?:me (?:gusta|gustan|encanta|encantan)|mis? (?:\S+ )?(?:favorit|preferid)[oa]s? (?:es|son)|no (?:s[eé]|tengo|leo|veo|juego|escucho))(?=[\s.,!?]|$)/i;
  // A word no name has and a sentence about a person does: «se llama Juan Carlos», «es mi amigo Pedro», «él es Juan».
  const NOT_IN_NAME = /(?:^|\s)(?:mi|mis|tu|tus|tú|es|era|fue|soy|eres|est[aá]n?|estaba|se|me|llama|llamo|llamaba|llaman|tengo|tiene|ten[ií]a|vive|conozco|quiero|que|porque|pero|él)(?=\s|$)/i;
  /* Typed text goes into an English sentence only as a proper name: a sentence, a list or "mi abuela" is not one.
     kind: the slot's kind (nameKind), or its name_of. */
  function notAName(value, kind) {
    const v = String(value || '').trim();
    if (!v) return false;
    // A title or an artist: more than eight words, a list («Fundación, Dune y 1984») or a sentence about it; an
    // artist is never «mi abuela» either («Mi villano favorito» is a title).
    if (WORK.has(kind)) return v.split(/\s+/).length > 8 || /;/.test(v) || /,[^,]*\s(?:y|e|o)\s/i.test(v) || SAYS.test(v) || (kind === 'artist' && /^(mi|mis|tu|tus|su|sus)\s/i.test(v));
    // A person's name has up to six words, as a Chilean one can («Juan Carlos de la Fuente»; the coordinator, 8 Dec
    // 2026), and is never a sentence about the person («se llama Juan», «no sé»); other names up to four.
    if (/[,;:.!?¿¡]/.test(v) || v.split(/\s+/).length > (kind === 'person' ? 6 : 4)) return true;
    if ((kind === 'person' || kind === 'pet') && /^(mi|mis|tu|tus|su|sus)\s/i.test(v)) return true;
    if (kind === 'person' && (SAYS.test(v) || NOT_IN_NAME.test(v))) return true;
    // "la abuela", "un amigo" are not names; "Los Ángeles Azules", "Los Prisioneros" are (tester round 2).
    return (kind === 'person' || kind === 'pet') && /^(el|la|los|las|un|una|unos|unas)\s+(abuel|mam[aá]|pap[aá]|madre|padre|herman|hij[oa]|t[ií][oa]s?\b|prim[oa]|amig|espos|marido|novi[oa]|pareja|vecin|jef[ea]|señor|compañer|profe|niet|suegr|cuñad|perr|gat|mascota|cachorr)/i.test(v);
  }
  /* A typed name as it is written: «maría josé» is «María José», «juan carlos de la fuente» «Juan Carlos de la Fuente».
     Only a word typed all in small letters changes («iPhone», «McDonald» stay); after the first word a particle (de,
     la, y, van…) stays small, and so does a first word that is a preposition («de la Fuente», «van Gogh»). A title
     takes a capital on its first word only, as Spanish writes titles («El fin de la eternidad»); a brand is left as
     typed («pandas», «jQuery»). kind: as nameKind (content tester, C-9). */
  const PARTICLES = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'van', 'von', 'der', 'den', 'di', 'da', 'du', 'des', 'do', 'dos', 'das', 'of', 'the', 'and']);
  const PREPS = new Set(['de', 'del', 'van', 'von', 'der', 'den', 'di', 'da', 'du', 'des', 'do', 'dos', 'das']);
  const upFirst = w => w.replace(/^([^\p{L}\p{N}]*)(\p{Ll})/u, (m, p, c) => p + c.toUpperCase());
  function nameCase(value, kind) {
    const v = String(value == null ? '' : value), words = v.split(' '), low = w => w === w.toLowerCase();
    if (!v || kind === 'brand') return v;
    if (kind === 'title') return low(words[0]) ? [upFirst(words[0])].concat(words.slice(1)).join(' ') : v;
    return words.map((w, i) => (!low(w) || (i ? PARTICLES : PREPS).has(w) ? w : w.split('-').map(upFirst).join('-'))).join(' ');
  }
  // "una gata" is "ella", "un gato" is "él": the animal's sex when the learner's own word says it. '' otherwise.
  const sexOfEs = es => (/^una (gata|perra|gatita|perrita|yegua)$/i.test(es || '') ? 'she' : /^un (gato|perro)$/i.test(es || '') ? 'he' : '');
  // "tu gata" from "una gata"; '' for anything that is not one animal.
  const yourOf = es => { const m = /^(un|una) (.+)$/i.exec(es || ''); return m ? 'tu ' + m[2] : ''; };

  /* The values of every slot a lesson can use, in the three renderings. tv: the learner's saved answers for the
     topic (slot id -> the option's English text, or the name given). ctx: {name, row} with the interest row. */
  function valuesFor(lesson, tv, ctx) {
    const V = { en: {}, es: {}, say: {}, g: null, skip: {} };
    const put = (k, en, es, say) => { V.en[k] = en; V.es[k] = es; V.say[k] = say; };
    tv = tv || {};
    if (ctx && ctx.name) put('name', ctx.name, ctx.name, ctx.name);
    const g = tv[genderKey(lesson)];
    if ((g === 'he' || g === 'she') && usesPerson(lesson)) {   // only a lesson about that person resolves "o/a"
      V.g = g;
      for (const k of Object.keys(RESERVED)) put(k, RESERVED[k][g].en, RESERVED[k][g].es, RESERVED[k][g].say);
    } else if (usesPerson(lesson)) {   // gender not known: {he} is the person's name, never a guessed He or She
      const s = (lesson.slots || []).find(x => x.type === 'name'), v = s && tv[s.id] && tv[s.id] !== SKIPPED ? nameCase(cleanValue(tv[s.id], nameMax(s)), nameKind(s)) : '';
      if (v) put('he', v, v, v);
    } else if (lesson.agree) {   // "o/a" follows the thing the learner chose ("mi moto": "rápida")
      const s = (lesson.slots || []).find(x => x.id === lesson.agree);
      const o = s && optionOf(s, tv[s.id]);
      if (o && o.g) V.g = o.g === 'f' ? 'she' : 'he';
    }
    if (ctx && ctx.row) {
      put('thing', ctx.row.thing.en, ctx.row.thing.es, ctx.row.thing.say);
      put('do', ctx.row.do.en, ctx.row.do.es, ctx.row.do.say);
      V.es.doinf = ctx.row.do.es_inf;
    }
    for (const s of lesson.slots || []) {
      const v = tv[s.id];
      if (v === SKIPPED && s.type === 'name') { V.skip[s.id] = true; continue; }   // «Prefiero saltar esta»
      if (v == null || v === '') continue;
      // A name the learner typed reads as a name, also one saved before names were written so («pedro»).
      const typed = () => { const n = nameCase(v, nameKind(s)); put(s.id, n, n, n); };
      if (s.type === 'choice') {
        const o = optionOf(s, v);
        if (o) put(s.id, o.en, V.g ? genderize(o.es, V.g) : o.es, o.say);
        else if (s.other) typed();
      } else typed();
    }
    return V;
  }
  /* A name the learner preferred not to give: an item that uses it (or the person it names, through {pron} and
     {poss}) is said in its neutral words, item.skip (tester round 2). Nothing is ever said in the learner's place. */
  const SKIPPED = '-';
  const isSkipped = (item, V) => !!(item && item.skip && V && V.skip && slotsIn(item.en + ' ' + item.es).some(k => V.skip[k]
    || ((k === 'pron' || k === 'poss' || k === 'he') && Object.keys(V.skip).length)));
  const effective = (item, V) => (isSkipped(item, V) ? Object.assign({}, item, { en: item.skip.en, es: item.skip.es, say: item.skip.say }) : item);
  function fillItem(item, V, lesson) {
    item = effective(item, V);
    const en = sentence(item.en, V.en);
    let es = sentence(item.es, V.es);
    if (V.g && lesson && (usesPerson(lesson) || lesson.agree)) es = genderize(es, V.g);
    es = es.replace(/\b(gusta|encanta)((?: (?:mucho|muchísimo|tanto|un poco))?) (?=(?:los|las) )/gi, '$1n$2 ');   // "Me gustan los gatos"
    if (V.g === 'she' && lesson && lesson.lg === 'she' && usesPerson(lesson)) es = es.replace(/\b([Jj])untos\b/g, '$1untas');   // she and the woman she names: "Almorzamos juntas"
    const say = fill(item.say, V.say);
    return { id: item.id, en, es, say, ok: !/\{[a-z]+\}/.test(en + es + say) };
  }
  // Which slots a text uses, in order.
  const slotsIn = text => { const out = []; String(text).replace(SLOT_RE, (m, k) => { out.push(k); return m; }); return out; };
  // Whether a phrase says one of the learner's choices (a slot of options).
  const choiceIn = (item, lesson) => slotsIn((item && item.en) || '').some(id => ((lesson && lesson.slots) || []).some(x => x.id === id && x.type === 'choice'));
  /* The phrases of a week's review heard without the Spanish (the rest are said from memory first): n of them, those
     that are a recording first, so a silent phone never decides «No la entendí» (audio tester, U-4); Tu minuto hears
     its last ones (last), a review its first. typed: per phrase, true when it has words the learner typed. Indexes. */
  const heardOf = (typed, n, last) => typed.map((t, k) => k).sort((a, b) => typed[a] - typed[b] || (last ? b - a : a - b)).slice(0, n);
  /* The options of a choice that would have the learner say the opposite of what they said in the topic: «I don't read
     {nokind}.» does not offer «science fiction» to one whose «I read {kind}.» is «science fiction» (learner B's tester,
     B-18). Two phrases are the same statement when, with their slot and their "not" taken out, the words are the same.
     slot: the choice asked; lesson: the one asking; lessons: those of the topic the page has; tv: the topic's answers.
     Returns the option keys to leave out. */
  const NOT_RE = /\b(?:don't|doesn't|didn't|can't|won't|never|not)\b/i;
  function contradicted(slot, lesson, lessons, tv) {
    const out = new Set(), said = (en, id) => en.toLowerCase().replace('{' + id + '}', '{}').replace(new RegExp(NOT_RE.source, 'gi'), '').replace(/[^a-z{}' ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const asks = ((lesson && lesson.phrases) || []).filter(p => slotsIn(p.en).includes(slot.id));
    for (const l of lessons || []) for (const q of (l && l.phrases) || []) for (const id of slotsIn(q.en)) {
      const t = id !== slot.id && (l.slots || []).find(x => x.id === id), o = t && t.type === 'choice' && optionOf(t, (tv || {})[id]);
      if (o && asks.some(p => NOT_RE.test(p.en) !== NOT_RE.test(q.en) && said(p.en, slot.id) === said(q.en, id))) (slot.options || []).forEach(x => { if (x.en === o.en) out.add(optKey(x)); });
    }
    return out;
  }
  /* Whether a phrase or a question, as the learner has it, says words they typed: a name, a word of their own in a
     choice («Otro»), their own name. No recording has those words, so only the phone's voice says it (and inside
     WhatsApp often nothing does). A name skipped is said in neutral words, which are recorded. tv: the topic's answers. */
  function typedIn(item, lesson, tv) {
    tv = tv || {};
    const slots = (lesson && lesson.slots) || [], skip = {};
    slots.forEach(s => { if (s.type === 'name' && tv[s.id] === SKIPPED) skip[s.id] = true; });
    if (!item || isSkipped(item, { skip })) return false;
    return slotsIn(item.en).some(k => {
      const s = slots.find(x => x.id === k), v = tv[k];
      if (k === 'name') return true;
      return !!s && v != null && v !== '' && v !== SKIPPED && (s.type === 'name' || !optionOf(s, v));
    });
  }

  /* Pieces for "order_words": one per word, a slot value is one piece (spec 4.2). */
  function orderPieces(item, V) {
    item = effective(item, V);
    return item.en.split(' ').map((tok, i) => {
      let piece = fill(tok, V.en).replace(/[.,?]+$/, '');
      if (i === 0) piece = piece.slice(0, 1).toUpperCase() + piece.slice(1);
      return piece;
    }).filter(Boolean);
  }
  /* "fill_gap": the English sentence with one fixed word replaced by a blank. */
  function gapSentence(item, gap, V) {
    item = effective(item, V);
    let done = false;
    const toks = item.en.split(' ').map(tok => {
      const m = /^([A-Za-z0-9'-]+)([.,?]*)$/.exec(tok);
      if (!done && m && m[1].toLowerCase() === gap.toLowerCase()) { done = true; return '_____' + m[2]; }
      return tok;
    });
    return sentence(toks.join(' '), V.en);
  }
  /* The lesson's new words that belong to a phrase: each word is listed once, under the first phrase that has it. A
     word is looked for as the phrase is, without its commas and stops: «Yes, I do» in «Yes, I do. I love to read.». */
  function wordsByPhrase(lesson, g) {
    const out = {}, taken = new Set(), hasHe = lesson.phrases.some(p => slotsIn(p.en).includes('he'));
    const flatOf = s => ' ' + s.toLowerCase().replace(/\{[a-z]+\}/g, ' ').replace(/[.,?!]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
    for (const p of lesson.phrases) {
      const flat = flatOf(p.en);
      const used = slotsIn(p.en);
      out[p.id] = [];
      lesson.words.forEach((w, i) => {
        if (taken.has(i)) return;
        const low = w.en.toLowerCase(), slot = low === 'he' || low === 'she' ? 'he' : low === "he's" || low === "she's" ? 'pron' : 'poss';
        const person = (slot !== 'he' || hasHe) && RESERVED_WORDS[low];   // "he", "she": plain words without {he}
        if (person) {
          if (!used.includes(slot)) return;
          taken.add(i);
          if (!g || person === g) out[p.id].push(w);   // a lesson teaches "He" once: for "ella" it is shown as "She"
          else if (slot === 'he') out[p.id].push(Object.assign({}, w, { en: g === 'she' ? 'She' : 'He', es: RESERVED.he[g].es, say: RESERVED.he[g].say }));
        } else if (flatOf(low).trim() && flat.includes(flatOf(low))) { taken.add(i); out[p.id].push(w); }
      });
    }
    return out;
  }

  /* ---------- Speech ---------- */
  // What recognition heard counts when it holds one of the keywords (spec 2.5). Never a grade.
  function heardOk(heard, keywords) {
    const toks = new Set(stripAccents(String(heard).toLowerCase()).replace(/[’`]/g, "'").replace(/[^a-z0-9']+/g, ' ').trim().split(' '));
    return keywords.some(k => toks.has(stripAccents(String(k).toLowerCase())));
  }
  const valueWords = v => stripAccents(String(v || '').toLowerCase()).replace(/[^a-z0-9']+/g, ' ').trim().split(' ').filter(w => w.length > 1);
  function phraseKeywords(item, V) {
    item = effective(item, V);
    const fixed = item.en.replace(/\{[a-z]+\}/g, ' ').toLowerCase().replace(/[^a-z0-9']+/g, ' ').trim().split(' ').filter(w => w.length > 2);
    let extra = [];
    for (const k of slotsIn(item.en)) extra = extra.concat(valueWords(V.en[k]));
    return fixed.concat(extra);
  }
  /* The respelling prepared for a Spanish voice (spec 3.4): lower case, no hyphens, "ii" as "i", and a written
     accent on the vowel of the stressed syllable. A name the learner gave is left as it is. */
  function sayForSpanishVoice(say) {
    const ACC = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };
    return String(say).split(' ').map(tok => {
      if (!/^[A-Za-z]+(-[A-Za-z]+)*$/.test(tok)) return tok;
      const syl = tok.split('-');
      if (syl.length === 1) return tok === tok.toLowerCase() ? tok.replace(/ii/g, 'i') : tok;
      if (!syl.every(s => s === s.toLowerCase() || s === s.toUpperCase())) return tok;
      return syl.map(s => {
        let low = s.toLowerCase().replace(/ii/g, 'i');
        if (s !== s.toUpperCase() || s === s.toLowerCase()) return low;
        let at = -1;
        for (let i = 0; i < low.length; i++) if ('aeo'.includes(low[i])) { at = i; break; }
        if (at < 0) for (let i = low.length - 1; i >= 0; i--) if ('iu'.includes(low[i])) { at = i; break; }
        return at < 0 ? low : low.slice(0, at) + ACC[low[at]] + low.slice(at + 1);
      }).join('');
    }).join(' ');
  }

  /* ---------- The ChatGPT hand-off: a conversation, by stage (docs/chatgpt-class.md) ---------- */
  // Which conversation a class gets: by its week, one stage further for the doors in stages.ahead.
  function handoffStage(handoff, unit, door) {
    const st = handoff.stages, u = Math.min(Math.max(unit || 1, 1), st.by_unit.length);
    return st.order[Math.min(st.order.indexOf(st.by_unit[u - 1]) + (st.ahead[door] || 0), st.order.length - 1)];
  }
  // The role-play of the week; a checkpoint has its own. scenes_more: the second one, with a twist (PARA SEGUIR).
  const handoffScene = (handoff, unit, checkpoint, more) => {
    const s = more ? handoff.scenes_more : handoff.scenes;
    return (checkpoint ? s.minuto : s[String(unit)]) || handoff.empty[more ? 'scene_more' : 'scene'];
  };
  /* How to come back to the page from ChatGPT, by where the page is open (the owner, 5 Dec 2026: after the talk
     "everything dies there"). o: {ua, ios, inApp, standalone}. On an iPhone the way back is the «◀ App» at the top
     left that iOS shows in the app opened from another; never a link, which would open Safari with an empty page. */
  function returnWay(o) {
    const ua = (o && o.ua) || '';
    if (o && o.ios) {
      if (o.standalone) return { k: 'icon' };
      const app = /WhatsApp/.test(ua) ? 'WhatsApp' : /Instagram/.test(ua) ? 'Instagram' : /FBAN|FBAV|FBIOS|FB_IAB/.test(ua) ? 'Facebook'
        : /CriOS\//.test(ua) ? 'Chrome' : /FxiOS\//.test(ua) ? 'Firefox' : /EdgiOS\//.test(ua) ? 'Edge' : o.inApp ? '' : 'Safari';
      return app ? { k: 'named', app } : { k: 'in_app' };
    }
    return { k: /Android/.test(ua) ? 'android' : 'computer' };
  }
  const returnText = (handoff, way) => (handoff.returns[way && way.k] || handoff.empty.return).replace('{app}', (way && way.app) || '');
  // A template is a list of parts; a line "{>part}" inside a part brings another part in. set: 'templates' (the
  // text the link carries) or 'continue_templates' (the continuation the page copies).
  function handoffLines(handoff, template, set) {
    const out = [];
    const add = part => handoff.parts[part].forEach(l => { const m = /^\{>(\w+)\}$/.exec(l); if (m) add(m[1]); else out.push(l); });
    handoff[set || 'templates'][template].forEach(add);
    return out;
  }
  function buildHandoff(handoff, template, phrases, name, classLabel, opt) {
    opt = opt || {};
    const last = opt.last || null, week = opt.week || '';
    const lim = handoff.limits, empty = handoff.empty, selfr = handoff.self_report;
    name = clip(name, lim.name);
    const review = (opt.review || []).slice(0, lim.review_phrases);
    const state = { comment: true, review: review.length, week: true, lastTitleOnly: false, about: true, answers: true };
    // From unit 3: "question → reply" for the questions the learner asks today; the tutor may say those replies.
    const answers = (opt.answers || []).slice(0, lim.answers || 3);
    const about = clip(opt.about || '', lim.about).replace(/"/g, "'");
    const facts = (opt.facts || []).slice(0, lim.facts).filter(f => String(f).trim()).map(f => clip(f, lim.fact));
    const lines = handoffLines(handoff, template).join('\n');
    const render = () => {
      let lastLine;
      if (!last) lastLine = empty.last;
      else {
        lastLine = clip(last.title, lim.last_title);
        if (!/[.!?…]$/.test(lastLine)) lastLine += '.';   // «¿Tienes mascota?» keeps its own mark (tester round 4, p9)
        if (!state.lastTitleOnly) {
          let detail = '';
          if (last.ok != null && last.total) {   // nothing reached: the title alone
            lastLine += ' ' + handoff.last_note[last.ok >= last.total ? 'all' : 'some'];   // never a count
            // What the tutor wrote down last time, as the tutor's words: the thread of the next conversation.
            detail = last.comment ? handoff.last_comment.replace('{comment}', clip(last.comment, lim.last_comment).replace(/"/g, "'")) : '';
          } else if (last.how) {
            const how = selfr.how.find(h => h.id === last.how);
            if (how) lastLine += ' ' + how.last;
            detail = last.hard ? clip(selfr.last_hard.replace('{phrase}', last.hard), lim.last_comment) : '';
          } else if (last.thread) {
            // No talk after the last class (or nothing reached in it): the last talk's note still travels, as its
            // postcard promised («Se lo recuerdo la próxima vez que conversen»; tester round 3, M7).
            detail = handoff.last_comment.replace('{comment}', clip(last.thread, lim.last_comment).replace(/"/g, "'"));
          }
          if (state.comment && detail) lastLine += ' ' + detail;
        }
      }
      const aboutLine = state.about && about ? [handoff.about_line.replace('{about}', about)] : [];
      const parts = {
        name,
        facts: aboutLine.concat(facts).join('\n'),
        recap: last ? handoff.recap : empty.recap,
        class_label: clip(classLabel, lim.class_label),
        last: lastLine,
        week: state.week && week ? clip(week, lim.week) : empty.week,
        review: review.slice(0, state.review).map((s, i) => `R${i + 1}. ${s}`).join('\n') || empty.review,
        phrases: phrases.map((s, i) => `${i + 1}. ${s}`).join('\n'),
        answers: answers.length && state.answers ? handoff.answers_line.replace('{answers}', answers.join('; ')) : '',
        minutes: handoff.stages.minutes[template],
        scene: clip(opt.scene || empty.scene, lim.scene),
        scene_more: clip(opt.sceneMore || empty.scene_more, lim.scene),
        return: clip(opt.back || empty.return, lim.back)
      };
      return lines.replace(/\{(\w+)\}/g, (m, k) => (parts[k] != null ? parts[k] : m))
        .replace(/\n{3,}/g, '\n\n');   // no facts: no empty paragraph
    };
    const cuts = [];
    let text = render();
    for (const cut of handoff.cut_order[template]) {
      if (codePoints(text) <= handoff.max_chars) break;
      if (cut === 'week') state.week = false;
      else if (cut === 'last_comment') state.comment = false;
      else if (cut === 'review_to_1') state.review = Math.min(state.review, 1);
      else if (cut === 'review_to_0') state.review = 0;
      else if (cut === 'last_to_title') state.lastTitleOnly = true;
      else if (cut === 'about') state.about = false;
      else if (cut === 'answers') state.answers = false;
      cuts.push(cut);
      text = render();
    }
    return { text, cuts, chars: codePoints(text), fits: codePoints(text) <= handoff.max_chars };
  }
  /* "¿Quieres seguir conversando?": the message the page copies when the tutor closed too soon or the chat was
     closed. It stands alone (a new chat understands it too): who, today's phrases, the stage's language, the
     material to go on with and the summary. Copied, never in a link, so it is never cut. */
  function buildContinue(handoff, stage, phrases, name, opt) {
    opt = opt || {};
    const lim = handoff.limits, empty = handoff.empty;
    const about = clip(opt.about || '', lim.about).replace(/"/g, "'");
    const facts = (opt.facts || []).slice(0, lim.facts).filter(f => String(f).trim()).map(f => clip(f, lim.fact));
    const answers = (opt.answers || []).slice(0, lim.answers || 3);
    const parts = {
      name: clip(name, lim.name),
      facts: (about ? [handoff.about_line.replace('{about}', about)] : []).concat(facts).join('\n'),
      phrases: phrases.map((s, i) => `${i + 1}. ${s}`).join('\n'),
      answers: answers.length ? handoff.answers_line.replace('{answers}', answers.join('; ')) : '',
      scene_more: clip(opt.sceneMore || empty.scene_more, lim.scene),
      return: clip(opt.back || empty.return, lim.back)
    };
    const text = handoffLines(handoff, stage, 'continue_templates').join('\n').replace(/\{(\w+)\}/g, (m, k) => (parts[k] != null ? parts[k] : m))
      .replace(/\n{3,}/g, '\n\n');
    return { text, chars: codePoints(text) };
  }

  /* ---------- The tutor's note (spec 6.3) ---------- */
  const NUMBER_WORDS = { uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 };
  const NOTE_LABELS = [['ok', 'frases bien'], ['review', 'frases por repasar'], ['skipped', 'no alcanzamos'],
    ['comment', 'comentario'], ['end', 'fin de nota'], ['end', 'fin del resumen']];
  const NOTE_STARTS = ['nota de clase', 'resumen de clase'];   // the tutor's summary, under its old and its new name
  function parseNote(pasted, phrases, rawLimit) {
    phrases = phrases || 5; rawLimit = rawLimit || 300;
    let text = String(pasted == null ? '' : pasted).normalize('NFC').trim().slice(-3000);
    const out = { parsed: false, ok: [], review: [], skipped: [], comment: '', raw: text.slice(0, rawLimit) };
    text = text.replace(/[*_`#>]/g, ' ');
    let flat = '';
    for (let i = 0; i < text.length; i++) {   // same length as text, so positions carry over
      const c = stripAccents(text[i].toLowerCase());
      flat += c.length === 1 ? c : ' ';
    }
    const start = Math.max(...NOTE_STARTS.map(x => flat.lastIndexOf(x)));
    if (start < 0) return out;
    const squash = s => s.split(/\s+/).filter(Boolean).join(' ');
    out.raw = squash(text.slice(start)).slice(0, rawLimit);
    const marks = [];
    for (const [key, label] of NOTE_LABELS) {
      const m = new RegExp(label.replace(/ /g, ' ') + (key !== 'end' ? '\\s*:' : '')).exec(flat.slice(start));
      if (m) marks.push([start + m.index, start + m.index + m[0].length, key]);
    }
    marks.sort((a, b) => a[0] - b[0]);
    const numbers = value => {
      const found = new Set();
      for (let i = 0; i < value.length; i++) {
        const c = value[i], before = i ? value[i - 1] : ' ', after = i + 1 < value.length ? value[i + 1] : ' ';
        if (c >= '1' && c <= '9' && !/[a-z0-9]/.test(before) && !/[0-9]/.test(after)) found.add(+c);
      }
      for (const w of value.match(/[a-z]+/g) || []) if (NUMBER_WORDS[w]) found.add(NUMBER_WORDS[w]);
      return [...found].filter(n => n >= 1 && n <= phrases).sort((a, b) => a - b);
    };
    marks.forEach(([, from, key], i) => {
      const to = i + 1 < marks.length ? marks[i + 1][0] : flat.length;
      const value = flat.slice(from, to), original = squash(text.slice(from, to));
      if (key === 'ok' || key === 'review' || key === 'skipped') out[key] = numbers(value);
      else if (key === 'comment' && !original.startsWith('(')) out.comment = original.replace(/^[ -]+|[ -]+$/g, '').slice(0, 200);
    });
    out.review = out.review.filter(n => !out.ok.includes(n));
    out.skipped = out.skipped.filter(n => !out.ok.includes(n) && !out.review.includes(n));
    out.parsed = !!(out.ok.length || out.review.length || out.skipped.length);
    if (!out.parsed) out.comment = '';
    return out;
  }

  /* ---------- Dates ---------- */
  const pad = n => String(n).padStart(2, '0');
  const dayStr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDay = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return dayStr(d); };
  const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);
  const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const niceDay = s => { const d = parseDay(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };

  /* ---------- The learner ---------- */
  const DOORS = [
    { id: 'cero', icon: 'sprout', label: 'Parto de cero' },
    { id: 'otra-vez', icon: 'repeat', label: 'He empezado varias veces y siempre quedo en lo mismo' },
    { id: 'me-defiendo', icon: 'footprints', label: 'Me defiendo', hint: 'Entiendo y digo frases simples' }
  ];
  // Plan, section 8. The hints are ours and only the first four have one.
  const MILESTONES = [
    { id: 'said_it', name: 'Le dije una frase mía a alguien', hint: 'Puede pasar hoy mismo.' },
    { id: 'caught_word', name: 'Reconocí una palabra mía en una canción o un video', hint: 'Suele pasar en la primera semana.' },
    { id: 'read_it', name: 'Entendí un letrero o un botón sin traducir', hint: 'Suele pasar en las primeras semanas.' },
    { id: 'got_question', name: 'Entendí la pregunta sin mirar el español', hint: 'Puede pasar en tus primeras clases.' },
    { id: 'whole_sentence', name: 'Entendí una frase entera de mi tema' },
    { id: 'real_exchange', name: 'Crucé unas frases en inglés con alguien' },
    { id: 'by_accident', name: 'Entendí algo sin querer' },
    { id: 'laughed', name: 'Me reí de un chiste sin intentarlo' }
  ];
  const LOG_KINDS = [
    { id: 'song', icon: 'music', label: 'Una canción' }, { id: 'video', icon: 'tv', label: 'Un video o una serie' },
    { id: 'audio', icon: 'headphones', label: 'Un audio o la radio' }, { id: 'game', icon: 'gamepad-2', label: 'Un juego' },
    { id: 'talk', icon: 'message-circle', label: 'Una conversación' }
  ];
  const UNDERSTOOD = ['Nada', 'Algo', 'Mucho'];
  const SPINE = ['Yo y mi tema', 'Lo que hago', 'Conversemos', 'Por qué', 'Mi gente', 'Repaso: yo en un minuto',
    'Cuándo y dónde', 'Cómo estuvo', 'Qué hice', 'Preguntas del pasado', 'Lo que viene', 'Repaso: mi semana'];
  const CHECKPOINTS = { 6: [1, 2, 3, 4, 5], 12: [7, 8, 9, 10, 11] };
  const SESSIONS = 12;

  /* ---------- Units: the twelve weeks (docs/course-plan.md) ----------
     Units 1 and 2 are sessions 1 to 12. From unit 3 a unit has six classes: a lesson in the learner's interest (the
     topic strand), one about their life (the life strand), "Tu repaso" (built by the page), topic, life, and
     "Tu minuto" (the unit's checkpoint, built by the page). The learner sees "Semana N", never a total. */
  const UNIT_FROM = 13, LAST_UNIT = 12, UNIT_NAMES = ['Yo en un minuto', 'Mi semana', 'Conversemos de verdad', 'Números y horas', 'Mi gente hace cosas', 'Mi día',
    'Ahora mismo', 'Pedir y conseguir', 'Lo que pasó', 'Cómo me siento y qué pienso', 'Planes', 'Mi historia'];
  // What a learner can say at the end of each unit from 3 on, said when the unit starts (plan, sections 1 and 3.5).
  const UNIT_GOALS = { 3: 'preguntar de vuelta y pedir que te hablen más lento', 4: 'decir y entender números, edades, horas, días y precios',
    5: 'contar qué hace la gente de tu vida', 6: 'contar cómo es un día tuyo y tu semana', 7: 'decir qué estás haciendo ahora, como en una llamada',
    8: 'pedir algo en una tienda o un café, y preguntar dónde queda y cuánto cuesta', 9: 'contar algo que pasó, en orden',
    10: 'decir cómo te sientes, qué te duele y qué piensas', 11: 'hacer planes, invitar, ofrecer y comparar', 12: 'contar tu historia durante dos minutos' };
  const UNIT_MOMENTS = { 3: 'real_exchange', 4: 'got_question', 5: 'said_it', 6: 'caught_word', 7: 'whole_sentence', 8: 'read_it', 9: 'real_exchange',
    10: 'whole_sentence', 11: 'by_accident', 12: 'by_accident' };
  const unitOf = n => (n <= 6 ? 1 : n <= SESSIONS ? 2 : 3 + Math.floor((n - UNIT_FROM) / 4));
  // Pronunciation by level (plan, decision 11): nothing on how a word is said before week 5, whatever the lesson file
  // carries: no sound notice, and on the page no note on a letter of the blue line and no Spanish voice reading it.
  const pronAids = n => unitOf(n) >= 5;
  const soundShown = (lesson, n) => !!(lesson && lesson.sound) && pronAids(n);
  const strandOf = n => (n < UNIT_FROM ? '' : (n - UNIT_FROM) % 2 === 0 ? 'topic' : 'life');
  const builtId = (b, u) => b + '-u' + u;
  const BUILT_NAMES = { repaso: 'Tu repaso', minuto: 'Tu minuto', vuelta: 'De vuelta' };   // vuelta: js/review.js, not a step
  const builtOf = id => { const m = /^(repaso|minuto|vuelta)-u(\d+)$/.exec(String(id)); return m ? { b: m[1], u: +m[2] } : null; };
  // The classes of a unit in order: {n} for a lesson, {b, id} for a built class; k is its place in the week (1 to 6).
  function unitSteps(u) {
    if (u <= 2) return Array.from({ length: 6 }, (_, i) => ({ n: (u - 1) * 6 + i + 1, u, k: i + 1 }));
    const s = UNIT_FROM + 4 * (u - 3);
    return [{ n: s }, { n: s + 1 }, { b: 'repaso' }, { n: s + 2 }, { n: s + 3 }, { b: 'minuto' }]
      .map((x, i) => Object.assign(x, { u, k: i + 1 }, x.b ? { id: builtId(x.b, u) } : {}));
  }
  // Where a class sits in the weeks: {u, k, n} for a lesson id or a session number, {u, k, b} for a built class.
  function whereOf(id) {
    const b = builtOf(id);
    if (b) return { u: b.u, k: b.b === 'repaso' ? 3 : b.b === 'minuto' ? 6 : 0, b: b.b };
    const n = typeof id === 'number' ? id : lessonParts(id).n, u = unitOf(n), st = unitSteps(u).find(x => x.n === n);
    return { u, k: st ? st.k : 0, n };
  }
  /* How the page and the tutor name a class: by its week, "semana 2, clase 2", "semana 3, Tu repaso", from the first
     week on (decision 7 of docs/course-plan.md: "Semana N", never a count; tester round 3, m2: one class was «Tu
     clase 8» on home and «Semana 2 · clase 2» on its page). */
  function classWhere(id) {
    const w = whereOf(id);
    return w.b ? `semana ${w.u}, ${BUILT_NAMES[w.b]}` : `semana ${w.u}, clase ${w.k}`;
  }
  // A unit is on the path when any topic has one of its lessons; units 1 and 2 always are.
  const unitWritten = (index, u) => u <= 2 || unitSteps(u).some(x => x.n && Object.values((index && index.lessons) || {}).some(ls => ls.includes(x.n)));

  // g: how the learner wants to be addressed ('she', 'he', 'x' for "Prefiero no decir"; '' until asked).
  // An empty door is a learner who has not been asked yet: they get the gentlest start, the same as 'cero'.
  const doorDefaults = door => ({ pace: door === 'cero' || !door ? 3 : 5, slow: 0.7, norm: 1, big: 0, bigPick: 0, es: 'show', mode: 'said',
    try: door !== 'cero' && !!door, first: '', g: '' });
  /* The text size (big: 0 Normal, 1 Grande, 2 Muy grande). Until the learner picks one in «Sobre mí» (bigPick), it follows
     the phone's own text size: px is the size of the iPhone's body text (17 at iOS's default, 0 when it is not known), and
     up to 18 is Normal, 19 to 22 Grande, 23 or more Muy grande, never past it. A profile from before bigPick kept its
     Grande or Muy grande as a choice; its Normal follows the phone. */
  const phoneBig = px => { const n = Math.round(+px || 0); return n >= 23 ? 2 : n >= 19 ? 1 : 0; };
  const bigFollows = set => !(set && (set.bigPick || +set.big > 0));
  const bigNow = (set, px) => (bigFollows(set) ? phoneBig(px) : Math.max(0, Math.min(2, Math.round(+set.big) || 0)));
  function newProfile() {
    return { v: 2, name: '', door: '', about: '', unmatched: false, topics: [], interests: [], wanted: [], own: [], ownV: 0, asked: [], later: [], carried: null,
      set: doorDefaults(''), vals: {}, classes: [], ph: {}, hid: [], cp: {}, log: [], days: 0, ms: {},
      hunt: null, say: '', when: '', whyAt: '', extRun: 0, avatar: null, gates: {}, rc: '', rcNo: '', gen: {}, gu: {}, lost: 0, petPick: 0, rd: [],
      sv: 0 };   // sv: the number of its last save, on this phone or in the account (js/pwa-logic.js, svOf)
  }
  /* Reads whatever was stored. Returns {profile, from}: from is 'v2', or 'v1' when a version-1 profile was
     converted (name and "about" kept, lesson progress reset, set-up to be finished), or null for nothing usable. */
  function migrate(stored) {
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return { profile: null, from: null };
    const name = typeof stored.name === 'string' ? stored.name.trim().slice(0, 30) : '';
    if (!name) return { profile: null, from: null };
    const p = newProfile();
    if (stored.v === 2) {
      for (const k of Object.keys(p)) if (stored[k] != null && typeof stored[k] === typeof p[k] && Array.isArray(stored[k]) === Array.isArray(p[k])) p[k] = stored[k];
      if (stored.hunt && typeof stored.hunt === 'object') p.hunt = stored.hunt;
      p.avatar = cleanAvatar(stored.avatar);   // null: never asked (every profile from before the animals)
      p.set = Object.assign(doorDefaults(p.door), stored.set && typeof stored.set === 'object' ? stored.set : {});
      p.name = name;
      return { profile: p, from: 'v2' };
    }
    p.name = name;
    p.about = typeof stored.about === 'string' ? stored.about.slice(0, 600) : '';
    p.door = ({ cero: 'cero', basico: 'otra-vez', intermedio: 'me-defiendo', avanzado: 'me-defiendo' })[stored.level] || '';
    p.set = doorDefaults(p.door);
    return { profile: p, from: 'v1' };
  }

  // A built class ("repaso-u3") has no topic and no session number.
  const lessonParts = id => { if (builtOf(id)) return { topic: '', n: 0 }; const i = String(id).lastIndexOf('-'); return { topic: id.slice(0, i), n: +id.slice(i + 1) }; };
  const doneSessions = user => new Set(user.classes.map(c => lessonParts(c.lesson).n).filter(n => n > 0));
  const hasLesson = (index, topic, n) => !!(index && index.lessons && (index.lessons[topic] || []).includes(n));
  const topicById = (cat, id) => cat.topics.find(t => t.id === id);
  /* A pet the learner says died or is no longer theirs never becomes a topic, a class or an offer (tester round 2):
     pets stays only when they say they have one today, or picked the topic themselves from the list. */
  const petGone = user => !!user && !user.petPick && !['yes', 'loved'].includes((user.gates || {}).pets)
    && (!!user.lost || (() => { const f = aboutFacts(user.about); return f.past && !f.pet; })());
  // What a learner whose pet is gone says they like: the generic topic's row for those animals, or ''.
  const likedAnimals = about => {
    const t = normText(about), m = new RegExp(LIKES.source.replace(/ $/, '') + ' (?:(?:mucho|los|las|a los|a las) )*(gat|michi|perr|animal|mascota)').exec(t);
    return !m ? '' : /^(gat|michi)/.test(m[1]) ? 'cats' : m[1] === 'perr' ? 'dogs' : 'animals';
  };
  const myTopics = user => user.topics.filter(id => id !== 'pets' || !petGone(user));
  const ownTopics = user => myTopics(user).concat(user.interests.length && !user.topics.includes('my-interest') ? ['my-interest'] : []);
  /* A topic written for this learner's interest (docs/lesson-generator.md) takes the place of the generic one
     for the sessions it has; my-interest comes back after them. A topic written for words that went to a broad topic
     (gen.near) replaces nothing. */
  const genFirst = (user, ids) => (user.gen && user.gen.use && ids.includes(user.gen.use) && (!user.gen.near || user.gen.near === 'my-interest') ? ids.filter(id => id !== 'my-interest') : ids);
  /* The generated catalogue (content/generated/catalogue.json) joined to the shipped one: each topic once, never
     over a hand-made one, its lessons in the index: its sessions (1 to 3) and, from week 3, the topic-strand
     lessons of the weeks written so far (docs/lesson-generator.md, "Past session 3"). Read again, it adds what was
     published since. Returns the ids added. Anything malformed is skipped. */
  const LAST_SESSION = UNIT_FROM + 4 * (LAST_UNIT - 2) - 1;
  /* A generated topic's name and emoji come from a model fed by a stranger's words (tester sec, S-1): a name with <, >
     or &, or an emoji field that is not one emoji, is not one the worker publishes (the validator refuses both), and
     its topic is skipped. One emoji: pictographs with their joiners and modifiers, the ranges of is_emoji in
     tools/content_check/spanish.py. */
  const PLAIN_NAME = /^[^<>&]{1,60}$/;
  const EMOJI_RE = /^(?:[\u00A9\u00AE\u203C\u2049\u2122\u2139\u2190-\u21FF\u2300-\u23FF\u24C2\u25A0-\u25FF\u2600-\u27BF\u2900-\u297F\u2B00-\u2BFF\u3030\u303D\u3297\u3299\u200D\uFE0E\uFE0F\u20E3]|[\u{1F000}-\u{1FAFF}]|[\u{E0020}-\u{E007F}]){1,10}$/u;
  const EMOJI_PART = /[\u200D\uFE0E\uFE0F\u20E3\u{E0020}-\u{E007F}]/gu;
  const isEmoji = e => typeof e === 'string' && EMOJI_RE.test(e) && e.replace(EMOJI_PART, '').length > 0;
  function mergeGenerated(cat, index, gen) {
    const added = [];
    if (!cat || !index || !gen || !Array.isArray(gen.topics)) return added;
    index.lessons = index.lessons || {};
    for (const t of gen.topics) {
      if (!t || typeof t.id !== 'string' || !/^gen-[a-z0-9]+(-[a-z0-9]+)*$/.test(t.id)) continue;
      const had = cat.topics.find(x => x.id === t.id);
      if (had && !had.generated) continue;
      if (typeof t.path !== 'string' || t.path !== 'content/generated/' + t.id + '/' || !Array.isArray(t.lessons)) continue;
      const lessons = t.lessons.filter(n => Number.isInteger(n) && n >= 1 && (n <= SESSIONS || (n <= LAST_SESSION && strandOf(n) === 'topic')));
      const first = lessons.filter(n => n <= SESSIONS);
      if (!first.length || typeof t.name_es !== 'string' || !PLAIN_NAME.test(t.name_es) || !isEmoji(t.emoji)) continue;
      const topic = Object.assign({}, t, { kind: t.kind === 'job' ? 'job' : 'hobby', sessions: Math.max(...first),
        keywords: Array.isArray(t.keywords) ? t.keywords : [], search_en: Array.isArray(t.search_en) ? t.search_en : [], generated: true });
      index.lessons[t.id] = lessons.sort((a, b) => a - b);
      if (had) { Object.assign(had, topic); continue; }
      cat.topics.push(topic);
      added.push(t.id);
    }
    return added;
  }
  /* Generated topics past session 3 (docs/course-plan.md, decision 5): the generator writes only their topic strand,
     a week at a time, one week ahead of the furthest learner. From week 2, for each of the learner's generated
     topics that lacks a week up to the one after theirs: {topic, unit: the week after theirs, missing: the first
     week it lacks}. The page asks for it (js/app/generated.js); the server writes the week missing first. */
  const strandSessions = u => [UNIT_FROM + 4 * (u - 3), UNIT_FROM + 4 * (u - 3) + 2];
  function genUnitsWanted(user, cat, index) {
    const plan = planNext(user, cat, index);
    if (!plan.u || plan.u < 2 || plan.u > LAST_UNIT) return [];
    const unit = Math.min(plan.u + 1, LAST_UNIT), out = [];
    for (const id of myTopics(user)) {
      const t = topicById(cat, id);
      if (!t || !t.generated) continue;
      for (let v = 3; v <= unit; v++) {
        if (!strandSessions(v).every(n => hasLesson(index, id, n))) { out.push({ topic: id, unit, missing: v }); break; }
      }
    }
    return out;
  }
  /* What the home screen offers next (spec 8, "The path"). The position is the lowest session not done yet.
     It never skips: a later session is not offered while this one is open.
     skins: the learner's topics that have it. Otherwise daily-life (why: 'ends' when their topics stop before it,
     'unwritten' when the file is not there yet). Otherwise others: any topic that has this same session. */
  function planNext(user, cat, index) {
    const done = doneSessions(user), own = ownTopics(user), had = new Set(user.classes.map(c => c.lesson));
    let step = null, u = 1;
    for (; u <= LAST_UNIT && !step; u++) {
      if (!unitWritten(index, u)) return { n: null, finished: true, u, skins: [], others: [] };   // u: the week still being written
      step = unitSteps(u).find(x => (x.b ? !had.has(x.id) : !done.has(x.n))) || null;
    }
    if (!step) return { n: null, finished: true, u: LAST_UNIT + 1, skins: [], others: [] };
    // Tu repaso and Tu minuto: the page builds them from the learner's own phrases.
    if (step.b) return { n: null, finished: false, u: step.u, k: step.k, b: step.b, id: step.id, skins: [], fallback: null, why: null, others: [] };
    const n = step.n;
    const sessionsOf = id => { const t = topicById(cat, id); return t ? t.sessions : 0; };
    const fb = (cat.topics.find(t => t.fallback) || { id: 'daily-life' }).id;
    const isLife = id => { const t = topicById(cat, id); return !!t && t.kind === 'life' && !t.fallback; };
    /* From unit 3 each session belongs to a strand (plan 3.2): topic sessions in the learner's interests, life
       sessions in family when they have it; daily-life otherwise. */
    const strand = strandOf(n);
    const fits = id => !strand || (strand === 'life' ? isLife(id) || id === fb : !isLife(id));
    const skinsAt = k => genFirst(user, own.filter(id => (k > SESSIONS || sessionsOf(id) >= k) && fits(id) && hasLesson(index, id, k)));
    const out = { n, u: step.u, k: step.k, strand, finished: false, skins: skinsAt(n), fallback: null, why: null, others: [] };
    if (strand && out.skins.length) {   // the topic of their latest class among these (tester round 2 #4)
      const last = user.classes.slice().reverse().find(c => out.skins.includes(lessonParts(c.lesson).topic));
      out.main = last ? lessonParts(last.lesson).topic : out.skins[0];
    }
    if (out.skins.length) return out;
    out.why = strand ? (strand === 'life' || !own.some(id => !isLife(id) && id !== fb) ? 'life' : 'unwritten')
      : own.length && own.every(id => sessionsOf(id) < n) ? 'ends' : 'unwritten';
    if (hasLesson(index, fb, n)) { out.fallback = fb; return out; }
    out.others = cat.topics.filter(t => !own.includes(t.id) && t.kind !== 'generic' && hasLesson(index, t.id, n)).map(t => t.id);
    return out;
  }
  /* "Otra vuelta": the session just done, in another of the learner's topics. An extra, never the way forward. */
  function otraVuelta(user, cat, index) {
    if (!user.classes.length) return [];
    const last = lessonParts(user.classes[user.classes.length - 1].lesson);
    const have = new Set(user.classes.map(c => c.lesson));
    return genFirst(user, ownTopics(user)).filter(id => hasLesson(index, id, last.n) && !have.has(id + '-' + last.n)).map(id => ({ topic: id, n: last.n }));
  }

  /* Days with English in the seven days that end today, and the line the hand-off carries (spec 6.2). */
  function weekDays(user, today) {
    const days = [];
    for (let i = 6; i >= 0; i--) { const d = addDays(today, -i); days.push({ d, on: user.log.some(e => e.d === d) }); }
    return days;
  }
  function newestMilestone(user) {
    let best = null;
    MILESTONES.forEach((m, i) => {
      const got = user.ms[m.id];
      if (got && (!best || got.d > best.d || (got.d === best.d && i > best.i))) best = { d: got.d, i, m };
    });
    return best && best.m;
  }
  function weekLine(user, today) {
    const n = weekDays(user, today).filter(x => x.on).length, m = newestMilestone(user);
    if (!n && !m) return '';
    return (n ? `Tuve inglés ${n === 1 ? '1 día' : n + ' días'}.` : '') + (m ? `${n ? ' ' : ''}${m.name}.` : '');
  }
  // One entry per day for what logs itself (a lesson, "Mis frases"); the two-tap log keeps every entry. at: when (ms),
  // for an entry of the two-tap log, so a song noted after a class on its day counts for the next (js/bitacora.js).
  function addLog(user, today, what, understood, at) {
    if (understood == null && user.log.some(e => e.d === today && e.w === what)) return false;
    if (!user.log.some(e => e.d === today)) user.days = (user.days || 0) + 1;
    const e = { d: today, w: what };
    if (understood != null) e.u = understood;
    if (understood != null && at) e.at = at;
    user.log.push(e);
    if (user.log.length > 120) user.log = user.log.slice(-120);
    return true;
  }

  /* "Mis frases": ph[key] = [day learned, gap in days, day due, recalled after 7+ days (0/1)]. */
  const phraseKey = (lessonId, pid) => lessonId + '.' + pid;
  function learn(user, key, today) { if (!user.ph[key]) user.ph[key] = [today, 1, addDays(today, 1), 0]; }
  function recallResult(user, key, hit, today) {
    const e = user.ph[key];
    if (!e) return;
    if (hit) {
      if (daysBetween(e[0], today) >= 7) e[3] = 1;
      e[1] = Math.min(e[1] * 2, 64); e[2] = addDays(today, e[1]);   // a hit doubles its gap
    } else { e[1] = 1; e[2] = today; }                              // a miss returns next time
  }
  /* Tu repaso (plan 3.1, day 3), «Repasé mis frases de la semana»: two due phrases of the week's own classes, then one
     older, and again (four and two in its six). The week's: its classes in order, taking turns, each in the order of
     duePhrases; one learned today and not asked yet counts as due (class 2 and Tu repaso on one day). The older: the
     ones furthest past their day for their gap first (lateOf), so the one that waited longest for its first time back,
     or a phrase of the first weeks well known and long unasked, comes back here while «Recuerda» takes the newest
     (tester A-5, 8 Dec 2026: it held none of the week's own and the oldest weeks only). Then the rest, the newest
     learned first. u: the week (else the one of the learner's latest lesson). Keys "lesson.p1"; the page keeps the
     first six it can show. */
  function repasoKeys(user, today, u) {
    const ph = user.ph, cls = k => k.slice(0, k.lastIndexOf('.')), last = user.classes.slice().reverse().find(c => lessonParts(c.lesson).n > 0);
    const week = u || (last ? unitOf(lessonParts(last.lesson).n) : 0);
    const ofWeek = k => { const n = lessonParts(cls(k)).n; return n > 0 && !CHECKPOINTS[n] && unitOf(n) === week; };
    const due0 = duePhrases(user, today), by = new Map();
    inOrder(ph, today, Object.keys(ph).filter(k => ofWeek(k) && (ph[k][2] <= today || (ph[k][0] === today && !askedYet(ph[k])))))
      .sort((a, b) => placeOf(a)[0] - placeOf(b)[0]).forEach(k => { if (!by.has(cls(k))) by.set(cls(k), []); by.get(cls(k)).push(k); });
    const mine = [];
    for (let r = 0; [...by.values()].some(l => l.length > r); r++) for (const l of by.values()) if (l[r]) mine.push(l[r]);
    const older = due0.filter(k => !ofWeek(k)).sort(furthest(ph, today)), due = [];
    while (mine.length || older.length) for (const want of [mine, mine, older]) { const from = want.length ? want : want === mine ? older : mine; if (from.length) due.push(from.shift()); }
    const rest = Object.keys(ph).filter(k => !due.includes(k));
    rest.sort((a, b) => (ph[a][0] < ph[b][0] ? 1 : ph[a][0] > ph[b][0] ? -1 : 0));
    return due.concat(rest);
  }
  // The learner's lesson classes of a unit, in the order of the week.
  const unitClasses = (user, u) => user.classes.filter(c => { const n = lessonParts(c.lesson).n; return n >= 1 && unitOf(n) === u && !CHECKPOINTS[n]; })
    .sort((a, b) => lessonParts(a.lesson).n - lessonParts(b.lesson).n);
  /* Tu minuto (plan 3.1, day 6): the core phrases of the week's classes in order, then older ones, newest first,
     one per class. Within a class, one not asked since its class first (minuteSet keeps the order), so the week's
     minute brings back what nothing else did yet (tester A-5). The page keeps the first twelve it can show. */
  function minutoRefs(user, u) {
    const refs = [], core = c => ['p1', 'p2', 'p3'].slice(0, Math.min(3, c.n || 3));
    const asked = (c, p) => { const e = user.ph[c.lesson + '.' + p]; return !e || askedYet(e) ? 1 : 0; };
    for (const c of unitClasses(user, u)) for (const p of core(c).sort((a, b) => asked(c, a) - asked(c, b))) refs.push({ lesson: c.lesson, phrase: p });
    for (const c of user.classes.slice().reverse()) {
      const n = lessonParts(c.lesson).n;
      if (n >= 1 && unitOf(n) < u && !CHECKPOINTS[n]) refs.push({ lesson: c.lesson, phrase: 'p1' });
    }
    return refs;
  }
  /* Tu minuto, the week's own review, for an older learner (the coordinator's decision of 5 Dec 2026, the owner's
     to delegate: under 25 taps and about five minutes). At most `n` of the week's phrases, spaced across its classes:
     one a class in the week's order, then a second round. Within a class, a phrase that is a recording first (one
     with a name the learner typed only the phone's voice says: audio tester, U-4), the learner's own answer (a choice)
     before the rest. items: [{key: 'soccer-1.p2', own: true, rec: true}] in the order the lesson lists them (rec:
     false for a phrase with words the learner typed; absent is true); returns their keys in the week's order. The
     questions: those that are a recording first (typed: true for one that is not), then those answered by a phrase
     kept, at most `m`, as indexes in their order. */
  function minuteSet(items, n) {
    const by = new Map(), rec = it => (it.rec === false ? 0 : 1);
    items.forEach((it, i) => { const c = it.key.slice(0, it.key.lastIndexOf('.')); if (!by.has(c)) by.set(c, []); by.get(c).push(Object.assign({ i }, it)); });
    const classes = [...by.keys()].sort((a, b) => lessonParts(a).n - lessonParts(b).n);
    classes.forEach(c => by.get(c).sort((x, y) => rec(y) - rec(x) || (y.own ? 1 : 0) - (x.own ? 1 : 0) || x.i - y.i));
    const out = [];
    for (let r = 0; out.length < n && classes.some(c => by.get(c).length > r); r++) for (const c of classes) if (out.length < n && by.get(c)[r]) out.push(by.get(c)[r]);
    const at = it => [lessonParts(it.key.slice(0, it.key.lastIndexOf('.'))).n, +it.key.slice(it.key.lastIndexOf('.') + 2) || 0];
    return out.sort((x, y) => at(x)[0] - at(y)[0] || at(x)[1] - at(y)[1]).map(it => it.key);
  }
  function minuteQuestions(answerKeys, kept, m, typed) {
    const rank = i => (typed && typed[i] ? 2 : 0) + (kept.includes(answerKeys[i]) ? 0 : 1);
    return answerKeys.map((k, i) => i).sort((a, b) => rank(a) - rank(b) || a - b).slice(0, m).sort((a, b) => a - b);
  }
  /* The spoken class (ChatGPT) waits on home, under «Más opciones», once the learner's last two answers to its offer
     were "Hoy prefiero seguir solo aquí" (c.solo). Answers, not classes: a class it was not offered after (a week's
     review that offered the animal, a class after which it already waited) does not break the two in a row; opening
     it (c.w), its note or the two taps of how it went (c.note, c.self) are a yes. classes: the learner's, in order. */
  function tutorAlone(classes) {
    const said = classes.filter(c => c && (c.solo || c.w || c.note || c.self)).slice(-2);
    return said.length === 2 && said.every(c => !!c.solo);
  }
  // The questions the week's classes asked, first q1 of each, then q2, then q3.
  function unitQuestions(user, u) {
    const cs = unitClasses(user, u), out = [];
    for (const q of ['q1', 'q2', 'q3']) for (const c of cs) out.push({ lesson: c.lesson, question: q });
    return out;
  }
  /* The order phrases come back in (tester A-5, 8 Dec 2026). Before, the one due longest ago came first: a
     beginner's first two weeks stayed at the head of the queue for weeks while the phrases of weeks 4 to 6 never came
     back. A phrase was asked once it was answered (a gap of 2 or more, or misses; a miss from before misses were kept
     left its due day off the day after it was learned). */
  const askedYet = e => e[1] > 1 || !!e[4] || e[2] !== addDays(e[0], 1);
  // How late it is, in its own gaps: since its last answer over its gap (the day due less the gap, by the doubling
  // rule); a phrase never asked, the days since it was learned. Two gaps late is as late for a phrase of week 1 known
  // well (a gap of 16) as for a phrase of last week answered once (a gap of 2).
  const lateOf = (e, today) => (daysBetween(e[2], today) + e[1]) / e[1];
  const placeOf = k => { const i = k.lastIndexOf('.'); return [lessonParts(k.slice(0, i)).n, +k.slice(i + 2) || 0]; };
  // The furthest past its day first; then the smaller gap (fewer times back), the oldest, the week's order.
  const furthest = (ph, today) => (a, b) => lateOf(ph[b], today) - lateOf(ph[a], today) || ph[a][1] - ph[b][1]
    || (ph[a][0] < ph[b][0] ? -1 : ph[a][0] > ph[b][0] ? 1 : 0) || placeOf(a)[0] - placeOf(b)[0] || placeOf(a)[1] - placeOf(b)[1];
  /* Phrases in the order «Recuerda» (js/review.js) takes the older ones: first those not asked yet since their class,
     the newest first, and of one class its last phrases first (the first three come back in Tu minuto too); then those
     asked before, the furthest past their day for their gap first. So the queue moves on with the weeks and the first
     ones wait their gap like any other; Tu repaso takes the ones that waited longest. duePhrases: the due ones so. */
  function inOrder(ph, today, keys) {
    const newest = (a, b) => (ph[a][0] < ph[b][0] ? 1 : ph[a][0] > ph[b][0] ? -1 : 0) || placeOf(b)[0] - placeOf(a)[0] || placeOf(b)[1] - placeOf(a)[1];
    return keys.filter(k => !askedYet(ph[k])).sort(newest).concat(keys.filter(k => askedYet(ph[k])).sort(furthest(ph, today)));
  }
  const duePhrases = (user, today) => inOrder(user.ph, today, Object.keys(user.ph).filter(k => user.ph[k][2] <= today));
  const recalled7 = user => Object.keys(user.ph).filter(k => user.ph[k][3]).length;

  /* ---------- The companion animal and its keepsakes (plan, section 10; docs/avatars.md) ----------
     An item is a keepsake of something the learner lived: a moment they recorded, a checkpoint they finished, their
     first class with the tutor. Which keepsakes exist is read from the profile, so nothing is stored for them;
     profile.avatar is {b: animal id ('' = asked, none wanted), w: {slot: item id, or '' for nothing}}. */
  const ANIMALS = [
    { id: 'cat-orange', name: 'Gato naranja' }, { id: 'cat-tuxedo', name: 'Gato de esmoquin' }, { id: 'cat-calico', name: 'Gata calicó' },
    { id: 'cat-siamese', name: 'Gato siamés' }, { id: 'dog-beagle', name: 'Beagle' }, { id: 'dog-quiltro', name: 'Perro mestizo' },
    { id: 'fox', name: 'Zorro' }, { id: 'penguin', name: 'Pingüino' }, { id: 'owl', name: 'Búho' }
  ];
  const AVATAR_SLOTS = ['background', 'neck', 'face', 'head', 'held'];   // drawn in this order; the paw goes over a held object
  const KEEPSAKES = [
    { ev: 'ms:said_it', item: 'held-hello', slot: 'held', name: 'Cartel de saludo', mem: 'Del día que le dijiste una frase tuya a alguien' },
    { ev: 'ms:caught_word', item: 'held-vinyl', slot: 'held', name: 'Disco de vinilo', mem: 'Del día que reconociste una palabra tuya en una canción o un video' },
    { ev: 'ms:read_it', item: 'face-reading', slot: 'face', name: 'Lentes de lectura', mem: 'Del día que entendiste un letrero o un botón sin traducir' },
    { ev: 'ms:got_question', item: 'head-idea', slot: 'head', name: 'Ampolleta', mem: 'Del día que entendiste la pregunta sin mirar el español' },
    { ev: 'ms:whole_sentence', item: 'held-clapperboard', slot: 'held', name: 'Claqueta', mem: 'Del día que entendiste una frase entera de tu tema' },
    { ev: 'ms:real_exchange', item: 'held-mug', slot: 'held', name: 'Taza de café', mem: 'Del día que cruzaste unas frases en inglés con alguien' },
    { ev: 'ms:by_accident', item: 'bg-night', slot: 'background', name: 'Noche estrellada', mem: 'Del día que entendiste algo sin querer' },
    { ev: 'ms:laughed', item: 'face-star', slot: 'face', name: 'Lentes de estrella', mem: 'Del día que te reíste de un chiste en inglés' },
    { ev: 'tutor', item: 'head-headphones', slot: 'head', name: 'Audífonos', mem: 'De tu primera clase con tu profe' },
    { ev: 'cp:6', item: 'held-book', slot: 'held', name: 'Libro', mem: 'Del repaso en que contaste quién eres en un minuto' },
    { ev: 'cp:12', item: 'bg-library', slot: 'background', name: 'Biblioteca', mem: 'Del repaso en que contaste tu semana' }
  ];
  const animalById = id => ANIMALS.find(a => a.id === id) || null;
  /* The animal is offered at the end of week 1 (its checkpoint, "Yo en un minuto") and, after one "Ahora no"
     (avatar.n = 1), once more at the end of week 3 (Tu minuto); then never, only under "Sobre mí". */
  function animalOfferDue(user, lessonId) {
    const w = whereOf(lessonId), a = user && user.avatar;
    if (!user || w.k !== 6 || (w.u !== 1 && w.u !== 3)) return false;
    return !a || (w.u === 3 && a.b === '' && a.n === 1);
  }
  const avatarFile = id => (animalById(id) || id.endsWith('.paw') ? 'bases/' : 'items/' + ({ bg: 'background' }[id.split('-')[0]] || id.split('-')[0]) + '/') + id + '.svg';
  // When the thing a keepsake remembers happened, or null: {d: day, w: where the learner said it was}.
  function livedAt(user, ev) {
    const [kind, v] = ev.split(':');
    if (kind === 'ms') return user.ms[v] && user.ms[v].d ? { d: user.ms[v].d, w: user.ms[v].w || '' } : null;
    if (kind === 'cp') return user.cp[v] && user.cp[v].d ? { d: user.cp[v].d, w: '' } : null;
    if (kind === 'tutor') { const c = user.classes.find(x => x.note || x.self); return c ? { d: c.date, w: '' } : null; }
    return null;
  }
  // The keepsakes the learner has, oldest first (same day: in the order of the list above).
  function keepsakesOf(user) {
    const out = [];
    KEEPSAKES.forEach((k, i) => { const at = livedAt(user, k.ev); if (at) out.push(Object.assign({ i }, k, at)); });
    return out.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.i - b.i));
  }
  // What the animal has on: per slot the learner's choice, or the newest keepsake of that slot when they never chose.
  function wornItems(user) {
    const has = keepsakesOf(user), w = (user.avatar && user.avatar.w) || {}, out = {};
    for (const slot of AVATAR_SLOTS) {
      const mine = has.filter(k => k.slot === slot);
      if (typeof w[slot] === 'string') { if (mine.some(k => k.item === w[slot])) out[slot] = w[slot]; }
      else if (mine.length) out[slot] = mine[mine.length - 1].item;
    }
    return out;
  }
  // The files of the picture, lowest first. only: draw the animal with this one item (a keepsake on its own).
  function avatarLayers(user, base, only) {
    const worn = only ? { [only.slot]: only.item } : user ? wornItems(user) : {};
    const ids = [worn.background || 'bg-cream', base].concat(['neck', 'face', 'head', 'held'].map(s => worn[s]).filter(Boolean));
    if (worn.held) ids.push(base + '.paw');
    return ids.map(avatarFile);
  }
  // "Gato naranja con audífonos y disco de vinilo": the one label of the picture.
  function avatarLabel(user, base, only) {
    const a = animalById(base), worn = only ? { [only.slot]: only.item } : user ? wornItems(user) : {};
    const names = AVATAR_SLOTS.map(s => worn[s]).filter(Boolean).map(id => KEEPSAKES.find(k => k.item === id).name.toLowerCase());
    const bg = names.length && worn.background ? names.shift() : '';
    const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' y ' + names[names.length - 1] : names[0] || '';
    return (a ? a.name : '') + (list ? ' con ' + list : '') + (bg ? (list ? ', ' : ' ') + 'sobre un fondo de ' + bg : '');
  }
  function cleanAvatar(a) {
    if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
    const out = { b: animalById(a.b) ? a.b : '', w: {} };
    if (!out.b && a.n === 1) out.n = 1;   // "Ahora no" once: asked again at the end of week 3
    if (a.w && typeof a.w === 'object') for (const s of AVATAR_SLOTS) {
      if (a.w[s] === '' || KEEPSAKES.some(k => k.slot === s && k.item === a.w[s])) out.w[s] = a.w[s];
    }
    return out;
  }

  /* The profile must fit the server's 32 KiB. Drops, in order: old raw notes, old log entries, old comments. */
  const bytes = o => new TextEncoder().encode(JSON.stringify(o)).length;
  function fitProfile(user, max) {
    max = max || 30000;
    if (bytes(user) <= max) return user;
    user.classes.slice(0, -1).forEach(c => { if (c.note) delete c.note.raw; });
    if (bytes(user) <= max) return user;
    user.log = user.log.slice(-30);
    if (bytes(user) <= max) return user;
    user.about = user.about.slice(0, 200);
    user.classes.slice(0, -1).forEach(c => { if (c.note) c.note.comment = ''; });
    if (bytes(user) <= max) return user;
    user.log = user.log.slice(-10);
    // The moments and their notes are the most valuable entries of all (docs/north-star.md): never trimmed.
    return user;
  }

  return { stripAccents, normText, fill, sentence, clip, codePoints, matchTopics, matchInterests, RESERVED, usesPerson, genderKey,
    cleanValue, genderize, feminine, forLearner, applyVariant, lessonFor, optKey, optionOf, LEARNER_G, learnerWord,
    aboutFacts, notAName, nameKind, nameMax, nameCase, typedIn, choiceIn, heardOf, contradicted, SKIPPED, isSkipped, effective, prefillSlots, gateFromAbout, sexOfEs, yourOf, valuesFor, fillItem, slotsIn, orderPieces, gapSentence, wordsByPhrase, heardOk, valueWords,
    phraseKeywords, sayForSpanishVoice, buildHandoff, buildContinue, handoffStage, handoffScene, returnWay, returnText, parseNote, dayStr, parseDay, addDays, daysBetween, niceDay,
    DOORS, MILESTONES, LOG_KINDS, UNDERSTOOD, SPINE, CHECKPOINTS, SESSIONS, doorDefaults, phoneBig, bigFollows, bigNow, newProfile, migrate,
    UNIT_FROM, LAST_UNIT, UNIT_NAMES, UNIT_GOALS, UNIT_MOMENTS, unitOf, pronAids, soundShown, strandOf, builtId, builtOf, BUILT_NAMES, unitSteps, whereOf, classWhere, unitWritten,
    repasoKeys, unitClasses, minutoRefs, minuteSet, minuteQuestions, tutorAlone, unitQuestions,
    lessonParts, doneSessions, hasLesson, topicById, ownTopics, myTopics, petGone, likedAnimals, planNext, genFirst, mergeGenerated, isEmoji, genUnitsWanted, otraVuelta, weekDays, newestMilestone,
    weekLine, addLog, phraseKey, learn, recallResult, duePhrases, recalled7, bytes, fitProfile,
    ANIMALS, AVATAR_SLOTS, KEEPSAKES, lostAnimal, animalsFor, animalById, animalOfferDue, avatarFile, livedAt, keepsakesOf, wornItems, avatarLayers, avatarLabel, cleanAvatar };
});
