/* Ya Entendí, the lesson player for format 2 (docs/content-spec.md, sections 2.3, 2.5, 4 and 8): a lesson or a
   checkpoint as a row of small screens, then the last screen of the class with the spoken class and the recording. */
(() => {
  'use strict';
  const App = window.YEApp, { L, C, ui, A, I, views, $, esc } = App;
  const U = () => App.user, YER = window.YER;   // js/review.js
  let P = null;   // the class being played
  // "Así se lee": a Spanish voice reads the respelling (spec 3.4). Untested by ear; set to false to remove the button.
  const READ_ALOUD = true;

  /* ---------- Starting ---------- */
  let starting = false;
  A.start = async el => {
    if (starting) return;   // a second tap while the lesson file is on its way
    App.audioUnlock();   // under this tap, so the class's first phrase may play by itself (js/app/audio.js)
    starting = true;
    try {
      // Another class left half-way is never dropped without a word (tester army, L-8: «Repetir esta clase» in «Mi
      // bitácora» did): asked first, in the page, as «Dejarla y empezar otra» asks on home.
      const half = App.readLocal(App.LKEY);
      if (half && half.id && half.id !== el.dataset.v && App.exists(half.id)) {
        if (!(await App.askHere({ title: 'Tienes una clase a medias', text: 'Si empiezas esta, dejas la otra. Lo que ya respondiste de ti queda guardado.', yes: 'Sí, empezar esta', no: 'No, mantener la otra' }))) return;
        App.writeLocal(App.LKEY, null);
      }
      await start(el.dataset.v);
    } finally { starting = false; }
  };
  const HAS_G = /\[[a-zñáéíóú]+\/a\]/i;   // a word written differently for a man and a woman
  const MINUTE = { phrases: 6, questions: 2 };   // Tu minuto: the week's phrases and questions it takes
  async function start(id) {
    const note = ui.startNote || '';
    ui.startNote = '';
    const user = U(), { topic, n } = L.lessonParts(id), set = user.set, built = L.builtOf(id);
    // A topic may ask one question before its first lesson ("¿Tienes mascota?"); the answer comes back here.
    // What the learner already wrote answers it ("tengo una gata"): the class then shows what it understood.
    if (!built && App.needsGate(topic)) {
      const said = !(ui.noPre || {})[topic] && L.gateFromAbout(topic, user.about);
      const opt = said ? (App.gateOf(topic).options || []).find(o => o.id === said) : null;
      // An animal they speak of in the past ("mi gato se murió") is never read back as theirs: the page says what
      // it understood and offers classes about the animals they like; "No es así" brings the topic's question.
      if (!opt || opt.route) return App.go('gate', { gate: { topic, id, route: opt ? opt.route : null, read: !!opt } });
      user.gates[topic] = said; App.relearn();
    }
    // Tu repaso and Tu minuto are built from the learner's phrases; one picked up again keeps the phrases it started with.
    const saved0 = built ? App.readLocal(App.LKEY) : null;
    const lesson = built ? (saved0 && saved0.id === id && saved0.bl) || await App.builtLesson(id) : await App.getLesson(id);
    if (built) C.lessons[id] = lesson;
    // A lesson the index has and the page could not read is the connection, never «not ready» (tester army, L-7): said
    // so, with the way to try again.
    if (!lesson) return App.go('hoy', { flash: (typeof isOffline === 'function' ? isOffline() : navigator.onLine === false) ? 'Esta clase necesita conexión: todavía no está guardada en tu teléfono. Va a estar aquí cuando vuelva internet.'
      : !built && App.exists(id) ? `No pude bajar esta clase. Revisa tu conexión y vuelve a intentarlo. <button class="link" data-a="start" data-v="${esc(id)}">Intentar de nuevo</button>`
      : 'Esa clase todavía no está lista. Va a aparecer aquí cuando lo esté.' });
    P = { id, lesson, topic, n, i: 0, known: {}, ext: null, st: {}, missed: 0, cp: { recall: 0, heard: 0 }, review: [], words0: [], items: [], qs: [], ask: [], needG: false, note, pre: {}, conf: [],
      did: {}, rc: {}, ra: {} };   // did, rc (each «Recuerda» answered, 1 from memory): what only the class knows for the surprises (js/bitacora.js, surpriseFor); ra: the «Recuerda» screens answered
    await App.preload(user.classes.map(c => c.lesson));
    const plan = L.planNext(user, C.cat, C.index);
    if (plan.n === n && plan.fallback === topic) P.why = plan.why;
    const S = [], saved = App.readLocal(App.LKEY), cur = saved && saved.id === id ? saved : null;
    // The first class of a first run starts at once: what its opening screen says was said on the screen before.
    P.ni = cur ? !!cur.ni : !!ui.firstRun && !user.classes.length;
    ui.firstRun = false;
    if (lesson.kind === 'checkpoint') {
      P.items = App.uniqueRefs(lesson.review, 'phrases');
      P.qs = App.uniqueRefs(lesson.dialogue, 'dialogue');
      // Tu repaso ends with one question the learner asks, and the page answers it (plan 3.1, day 3).
      P.back = lesson.ask ? App.resolveRef(lesson.ask, 'phrases') : null;
      if (P.back && !P.back.item.reply) P.back = null;
      if (!P.items.length) return App.go('hoy', { flash: 'Ese repaso usa tus frases de las clases anteriores, y todavía no tienes ninguna guardada.' });
      // Tu minuto (the week's own, not Tu repaso): six of the week's phrases at most, spaced across its classes and the
      // learner's own words first, half said from memory and half heard; two questions; then all of them in a row
      // (the coordinator's decision of 5 Dec 2026: under 25 taps and about five minutes for an older learner).
      const minute = lesson.built !== 'repaso';
      const typed = f => L.typedIn(f.item, f.src, U().vals[f.src.topic]);   // a name typed is only the phone's voice: never «own», a recording first (U-4)
      if (minute) {
        const keep = L.minuteSet(P.items.map(f => ({ key: f.key, own: !typed(f) && L.choiceIn(f.item, f.src), rec: !typed(f) })), MINUTE.phrases);
        P.items = keep.map(k => P.items.find(f => f.key === k));
        P.qs = L.minuteQuestions(P.qs.map(q => q.key), keep, MINUTE.questions, P.qs.map(typed)).map(i => P.qs[i]);
      }
      const half = Math.ceil(P.items.length / 2), heard = new Set(L.heardOf(P.items.map(typed), minute ? P.items.length - half : lesson.light ? YER.VUELTA_LIGHT.listen : 4, minute));
      S.push({ t: 'intro' });
      P.items.forEach((_, k) => { if (!minute || !heard.has(k)) S.push({ t: 'recall', r: k, cp: true }); });
      S.push({ t: 'listenIntro' });
      P.items.forEach((_, k) => { if (heard.has(k)) S.push({ t: 'listen', r: k }); });
      P.qs.forEach((_, k) => S.push({ t: 'talk', cq: k }));
      if (P.back) S.push({ t: 'askBack' });
      if (lesson.built !== 'repaso') S.push({ t: 'minute' });
    } else {
      const done = user.classes.some(c => c.lesson === id);
      // A topic that is new to the learner: its earlier words first (spec 7.3), only those this class says that the
      // learner has not met in a class of theirs, six at most (tester B-7, A-15: 69 words in 23 screens, some already
      // theirs, of classes they never took). The step stays in the class when none is left, and is passed (skip), so a
      // class picked up again keeps its steps.
      let w0 = false;
      if (n > 1 && !user.classes.some(c => L.lessonParts(c.lesson).topic === topic)) {
        const earlier = await App.preload(Array.from({ length: n - 1 }, (_, k) => topic + '-' + (k + 1)));
        const flat = t => ' ' + String(t).toLowerCase().replace(/\{[a-z]+\}/g, ' ').replace(/[.,?!¿¡]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
        const says = lesson.phrases.concat(lesson.dialogue || []).map(x => flat(x.en)).join(' ');
        const seen = new Set(user.classes.flatMap(c => ((C.lessons[c.lesson] || {}).words || []).map(w => w.en.toLowerCase())));
        earlier.forEach(l => (l && l.words || []).forEach(w => {
          const low = w.en.toLowerCase();
          if (l.words.length) w0 = true;
          if (!seen.has(low) && says.includes(flat(low))) { seen.add(low); P.words0.push(w); }
        }));
        P.words0 = P.words0.slice(0, 6);
      }
      // Recuerda, the same from week 1 (js/review.js, YER.recuerda): first what the tutor or the learner marked in the
      // last class, then the learner's own due phrases from any topic, within the six of a day; the lesson's own list
      // only fills in when little is due, never with a phrase answered «Me acordé» whose gap has not passed.
      // A class picked up again keeps the ones it started with (P.rv), as a recall answered moves the queue; so does
      // what was marked (P.mk), which a tutor's note pasted meanwhile would change (tester army, L-4).
      const marked = cur && Array.isArray(cur.mk) ? cur.mk.map(App.phraseByKey).filter(Boolean)
        : user.classes.length && !done ? App.markedForReview(user.classes.length - 1).marked.slice(0, 2) : [];
      P.mk = marked.map(p => p.key);
      const listed = App.uniqueRefs(lesson.review || [], 'phrases');
      P.rv = cur && cur.rv ? cur.rv : YER.recuerda(user, App.today(), L.unitOf(n), marked.map(p => p.key), listed.map(p => p.key), done, k => !!App.phraseByKey(k));
      P.review = marked.concat(P.rv.map(k => listed.find(p => p.key === k) || App.phraseByKey(k)).filter(Boolean)).slice(0, 4);
      // "¿Escuchaste alguna?" is for another day: minutes after the class that asked, nobody has heard anything yet.
      // Decided as the class starts and kept with it (P.hu): a class picked up after midnight has the same steps. And only
      // about words the learner was shown (home's «Esta semana, pon atención a estas palabras», opened, or the class's own
      // page): they lived only behind «Más opciones» (tester B-9); the step stays and is passed (skip), as «Palabras».
      P.hu = !!user.hunt && (cur && cur.hu != null ? !!cur.hu : user.classes.length > 0 && !done && user.classes[user.classes.length - 1].date !== App.today());
      if (P.hu) S.push({ t: 'hunt' });
      if (!P.ni) S.push({ t: 'intro' });
      if (w0) S.push({ t: 'words0' });
      const person = L.usesPerson(lesson), gk = L.genderKey(lesson), tv = user.vals[topic] = user.vals[topic] || {};
      const V0 = App.Vfor(lesson);
      // Saved answers are reused (spec 2.4): only what is still unknown is asked. A class picked up again
      // keeps the questions it started with, so its screens stay the same.
      P.ask = cur && cur.ask ? cur.ask : lesson.slots.map((s, k) => k).filter(k => V0.en[lesson.slots[k].id] == null && !V0.skip[lesson.slots[k].id]);
      // "una gata" already says "ella": the animal's sex is not asked when the learner's own word gives it.
      if (person && !tv[gk] && gk === 'pron:petname') { const o = App.petOption(topic), sex = o && L.sexOfEs(o.es); if (sex) { tv[gk] = sex; App.save(); } }
      P.needG = cur && cur.ask ? !!cur.needG : person && !tv[gk];
      // What the learner already said in their own words: shown once to confirm, in place of the questions.
      P.pre = cur && cur.pre ? cur.pre : (ui.noPre || {})[topic] ? {} : L.prefillSlots({ slots: P.ask.map(k => lesson.slots[k]), phrases: lesson.phrases }, user.about, {});
      P.conf = cur && cur.conf ? cur.conf : [];
      // "¿cansado o cansada?" is asked right before the first screen that needs it, and only if one does.
      const raw = L.applyVariant(C.raw[id] || {}, (user.gates || {})[topic]);
      P.gq = cur ? !!cur.gq : !set.g && HAS_G.test(JSON.stringify(raw));
      let gDone = !P.gq, confirmed = false, genderDone = !P.needG;
      const askG = (x, ext) => { if (!gDone && x && HAS_G.test(JSON.stringify(x))) { S.push({ t: 'learnerG', ext }); gDone = true; } };
      const asked = new Set(), rawOf = (part, pid) => ((raw[part] || []).find(x => x.id === pid) || null);
      // A question is asked right before the first phrase that uses its answer, never all at the start.
      const need = (item, part, ext) => {
        for (const sid of new Set(L.slotsIn(item.en + ' ' + item.es))) {
          const k = lesson.slots.findIndex(x => x.id === sid);
          if (k < 0 || asked.has(k) || !P.ask.includes(k)) continue;
          asked.add(k);
          if (P.pre[sid] != null && !confirmed) { S.push({ t: 'confirm', ext }); confirmed = true; }
          askG((raw.slots || [])[k], ext);
          S.push({ t: 'slot', s: k, ext });
          if (!genderDone && lesson.slots[k].type === 'name') { S.push({ t: 'gender', ext }); genderDone = true; }
        }
        if (!genderDone && /\{(pron|poss|he)\}/.test(item.en + item.es)) { S.push({ t: 'gender', ext }); genderDone = true; }
        askG(rawOf(part, item.id), ext);
      };
      const ph = pid => lesson.phrases.find(x => x.id === pid);
      P.review.forEach((_, k) => S.push({ t: 'recall', r: k }));
      const all = lesson.phrases.map(p => p.id);
      // The pace and «Intentar cada frase antes de verla» as the class started: changed in «Sobre mí» meanwhile, they
      // apply from the next class (a class picked up again keeps its steps).
      P.coreFirst = cur && cur.cf != null ? !!cur.cf : set.pace === 3 || (n >= 8 && n <= 11);   // spec 8: in 8 to 11 everyone gets the core first
      P.tr = cur && cur.tr != null ? !!cur.tr : !!set.try;
      P.core = P.coreFirst ? all.slice(0, 3) : all;
      /* «Arma la conversación» (js/chat.js, js/app/chat.js): the core's questions as a chat with a friend, when every line
         is a recording. Decided once, as the class starts, and kept with it: a class picked up again keeps the steps it
         had, and one kept before the step existed (nothing under 'chat') keeps the steps it had then. */
      P.chat = cur ? cur.chat || 0 : (window.YEChat && YEChat.plan(lesson, V(), { taught: P.core, has: App.audioHas })) || 0;
      const cycle = (ids, ext) => {
        if (P.tr) ids.forEach(p => { need(ph(p), 'phrases', ext); S.push({ t: 'try', p, ext }); });
        ids.forEach(p => { need(ph(p), 'phrases', ext); S.push({ t: 'phrase', p, ext }); });
        // "Fíjate" comes in the part that teaches the phrase its point is shown in (the sound, in the first part).
        const tipHere = ids.includes((lesson.tip.phrases || [])[0]) || (!ext && !all.includes((lesson.tip.phrases || [])[0]));
        if (tipHere) { askG(raw.tip, ext); S.push({ t: 'tip', ext }); }
        if (!ext && L.soundShown(lesson, n)) { askG(raw.sound, false); S.push({ t: 'sound' }); }
        // (the «Practica» «Arma la conversación» takes the place of is not here: the step comes after «Conversa»)
        lesson.exercises.forEach((e, k) => { if (ids.includes(e.phrase) && !(P.chat && !ext && k === P.chat.ex)) S.push({ t: 'ex', e: k, ext }); });
        // A question is asked in the part that teaches its answer: q3 is in the core when a core phrase answers it.
        lesson.dialogue.forEach((q, k) => { if (ids.includes(q.answer)) { need(q, 'dialogue', ext); S.push({ t: 'talk', q: k, ext }); } });
        // «Arma la conversación»: right after the core's «Conversa», one step for the «Practica» it replaced (e)
        if (P.chat && !ext) S.push({ t: 'chat', e: P.chat.ex });
        // From week 4, "Pregúntame tú": the learner asks a question of this part and the page answers with its reply.
        const asks = n >= L.unitSteps(YER.FROM_UNIT)[0].n ? ids.map(ph).find(p => p.reply && /\?$/.test(p.en)) : null;
        if (asks) { need(asks, 'phrases', ext); S.push({ t: 'askBack', p: asks.id, ext }); }
        // "Escucha a alguien": two other people talk, in the learner's words, with the Spanish hidden (from week 5).
        if (!ext && lesson.listen && L.unitOf(n) >= 5) S.push({ t: 'hear' });
      };
      cycle(P.core, false);
      if (P.coreFirst) { S.push({ t: 'ext' }); cycle(all.slice(3), true); }
    }
    // A class kept before its hunt decision was (nothing under 'hu'), picked up on another day: the decision it had then
    // is the one its length gives.
    if (cur && cur.hu == null && lesson.kind !== 'checkpoint' && U().hunt && cur.len !== S.length) {
      if (S[0] && S[0].t === 'hunt' && cur.len === S.length - 1) { S.shift(); P.hu = false; }
      else if (!(S[0] && S[0].t === 'hunt') && cur.len === S.length + 1) { S.unshift({ t: 'hunt' }); P.hu = true; }
    }
    P.screens = S;
    // Back from a reload or from another app: continue where it stopped.
    if (cur && cur.len === S.length && cur.i < S.length) { P.i = cur.i; P.known = cur.known || {}; P.ext = cur.ext == null ? null : cur.ext; P.cp = cur.cp || P.cp; P.did = cur.did || {}; P.rc = cur.rc || {}; P.ra = cur.ra || {}; }
    else if (cur) { App.writeLocal(App.LKEY, null); P.conf = []; }
    while (P.i < S.length - 1 && skip(S[P.i])) P.i++;
    // A class that opens on a phrase plays it by itself, as every later phrase does, once the page has had a tap: the
    // first phrase of all no longer waits for «Lento» (tester round 3, M2).
    if (S[P.i].t === 'phrase' && App.mayPlay()) { const t = phrase(S[P.i].p).en; if (App.synth || !noVoice(t)) { P.st.both = t; P.st.played = true; } }
    if (!cur && window.YEM) YEM.classStart(mTopic(), mWeek(), !user.classes.length); stash();   // counts: js/metrics.js
    App.go('lesson');
  }
  const mTopic = () => (L.builtOf(P.id) ? L.builtOf(P.id).b : P.topic), mWeek = () => (L.builtOf(P.id) ? L.builtOf(P.id).u : L.unitOf(P.n));   // js/metrics.js
  // Where the class is, kept on the phone at every step, so a reload or the back button loses nothing.
  const stash = () => (window.YEM && YEM.step(P.screens[P.i].t, mTopic(), mWeek()), App.writeLocal(App.LKEY, { id: P.id, i: P.i, len: P.screens.length, known: P.known, ext: P.ext, cp: P.cp, ask: P.ask, needG: P.needG, pre: P.pre, conf: P.conf, gq: P.gq, ni: P.ni,
    bl: P.lesson.built ? P.lesson : undefined, rv: P.rv, did: P.did, rc: P.rc, ra: P.ra, chat: P.chat || 0,
    hu: P.hu == null ? undefined : P.hu ? 1 : 0, mk: P.mk, tr: P.tr == null ? undefined : P.tr ? 1 : 0, cf: P.coreFirst == null ? undefined : P.coreFirst ? 1 : 0 }));
  // A question whose answer is said in neutral words (a name the learner skipped) is not asked: «¿Quién es tu
  // artista favorito?» answered with «Me gusta mi música» would put words in their mouth.
  const skippedTalk = s => s.t === 'talk' && s.q != null && L.isSkipped(P.lesson.phrases.find(x => x.id === P.lesson.dialogue[s.q].answer), V());
  const skip = s => (s.ext && P.ext !== true) || (s.t === 'gender' && Object.keys(V().skip).length > 0) || skippedTalk(s) || (s.t === 'phrase' && P.known[s.p]) || (s.t === 'slot' && P.conf.includes(s.s))
    || (s.t === 'confirm' && P.noConf) || (s.t === 'learnerG' && !!U().set.g && s !== P.screens[P.i]) || (s.t === 'words0' && !P.words0.length)
    || (s.t === 'hunt' && !(U().hunt && U().hunt.seen));
  // tap: the screen opens from a tap, so a phrase may play by itself (a phone plays sound only after a tap).
  function advance(d, tap) {
    let i = P.i + d;
    while (i >= 0 && i < P.screens.length && skip(P.screens[i])) i += d;
    if (i < 0) return false;
    if (i >= P.screens.length) return finish();
    P.i = i; P.st = {}; seq++;
    const n = P.screens[i];
    if (tap !== false && n.t === 'phrase') { const t = phrase(n.p).en; if (App.synth || !noVoice(t)) { P.st.both = t; P.st.played = true; } }
    stash();
    App.go('lesson');
    return true;
  }
  A.back = () => advance(-1);
  A.lessonBack = () => { if (!P || advance(-1, false) === false) { if (window.YEM) YEM.classLeft(); App.go('hoy'); } };   // the phone's back button: the screen before, or home from the first
  A.quit = () => { if (window.YEM) YEM.classLeft(); App.go('hoy'); };
  const rerender = () => App.render(true);
  const slotState = () => (P && ui.view === 'lesson' ? P.st : ui.edit);

  /* ---------- Shared pieces ---------- */
  const V = () => App.Vfor(P.lesson);
  const phrase = id => { const p = P.lesson.phrases.find(x => x.id === id); return L.fillItem(p, V(), P.lesson); };
  /* The Spanish of the three phrases of a short class, for its opening screen; an answer not given yet is "…".
     Empty when a line would not read well that way (a word still written for both genders, or mostly blanks). */
  function coreLines() {
    const lines = P.lesson.phrases.slice(0, 3).map(p => L.fillItem(p, V(), P.lesson).es.replace(/\{[a-z]+\}/g, '…').replace(/…(?: …)+/g, '…').replace(/…\./g, '…'));
    const ok = t => !/[\/\[\]{}]/.test(t) && !/^…/.test(t) && t.replace(/…/g, ' ').split(/\s+/).filter(w => /[a-zñáéíóúü]/i.test(w)).length >= (t.includes('…') ? 2 : 1);   // «No …» says nothing
    if (lines.some(t => /[\/\[\]{}]/.test(t))) return [];
    // A line that is mostly blanks («No …», «Es …») is not shown: the others are, and the rest is said in words.
    const shown = lines.filter(ok);
    return shown.length >= 2 ? shown.concat(shown.length < lines.length ? [{ more: lines.length - shown.length }] : []) : [];
  }
  // The phone has no voice to read with: what would be heard is written instead (the learner can also ask to see it).
  const noVoice = text => !App.canSay(text);
  /* The step's action bar (docs/ux-lesson-player.md): the one thing to do now, and what the last tap did, stay at
     the bottom of the screen however long the step is (a first learner got stuck looking for them under the fold). */
  const bar = (inner, fb) => `<div class="fwd">${fb || ''}${inner}</div>`;
  const SAY_IT = 'Dila en voz alta, como te salga.';   // one line over «Ya la dije», even on the smallest iPhone
  const fbBox = (kind, html, id) => `<div class="fb ${kind}"${id ? ` id="${id}"` : ''}>${html}</div>`;
  const nextBtn = (label, off, fb) => bar(`<button class="btn btn-primary full" id="next" data-a="next" ${off ? 'disabled' : ''}>${label || 'Continuar'}</button>`, fb);
  const saidBtn = (label, action, lead) => bar(`${lead ? `<p class="lead" id="sayInvite">${lead}</p>` : ''}<button class="btn btn-primary full" id="said" data-a="${action}"><span>${label}</span>${App.icon('arrow-right')}</button>`);
  // What a tap did, said to a screen reader as well (the screen is drawn again, so the words go to one live line,
  // js/app/render.js: emptied on a new screen; tell(...parts), English as {en}).
  const tell = App.liveLine('lessonLive');
  const NO_SOUND = '<div class="fb soft" id="noSound">Sube el volumen con los botones del costado y revisa que el teléfono no esté en silencio. Si igual no suena, sigue: la línea azul dice cómo se lee.</div>';
  /* The sound is checked where the first phrase plays, never before: asked once, two answers, at the top beside the
     step's name, where "¿No se oye?" stays afterwards (soundHelp) and takes no room from the phrase. Under the listen
     buttons the two answers were under «Ya la dije» on the smallest screens (tester B-8, A-17). Going on without an
     answer counts as heard (A.next): it is not asked on every phrase after. The tip opens under the buttons. */
  function soundHelp() {
    const set = U().set, st = P.st;
    if (set.snd) return `<button class="link" data-a="sndHelp" aria-expanded="${st.mute ? 'true' : 'false'}">¿No se oye?</button>`;
    if (!st.played) return '';   // nothing played yet: the bar says to tap «Lento»
    return `<div class="sndq" id="sndAsk"><b>¿Se oye bien?</b><span class="sndbtns"><button class="btn btn-ghost btn-sm" data-a="sndOk">${App.icon('thumbs-up')}Sí</button><button class="btn btn-ghost btn-sm" data-a="sndNo" aria-label="No, no se oye">${App.icon('volume-x')}No</button></span></div>`;
  }
  const soundCheck = () => (U().set.snd && P.st.mute ? NO_SOUND : '');
  /* A phrase plays by itself when its screen opens from a tap: slow, a pause, then normal (spec 2.5), each lighting
     its own button, so the two speeds are told apart by sight as well as by ear (a learner could not tell them
     apart). Any other sound stops it: a tap on a listen button, a new screen. */
  let seq = 0;
  function bothSpeeds(text) {
    const tok = ++seq, mine = () => tok === seq && ui.view === 'lesson';
    App.sayEn(text, 'slow');
    const wait = () => {
      if (!mine()) return;
      if (document.querySelector('#screen [data-a=play][data-m=slow].playing')) return void setTimeout(wait, 150);
      if (document.querySelector('#audioNote:not([hidden])')) return;   // it did not play: that line says why, and the learner taps
      setTimeout(() => { if (mine()) App.sayEn(text, 'normal'); }, 1200);
    };
    setTimeout(wait, 150);
  }
  const play0 = A.play, say0 = App.say;
  App.say = (...a) => { seq++; return say0(...a); };
  A.play = el => {
    seq++; play0(el); if (P && ui.view === 'lesson' && !U().set.snd && !P.st.played) { P.st.played = true; rerender(); }
  };
  A.phrasePlay = () => { const b = document.querySelector('#screen .speeds [data-m=slow]'); if (b) A.play(b); };   // the phrase's English: as «Lento»
  // What to do when nothing is heard comes into sight over the bar (on a short screen it opens under what to do).
  const tipInSight = () => { const n = $('noSound'); if (n) n.scrollIntoView({ block: 'nearest', behavior: App.motionOff() ? 'auto' : 'smooth' }); };
  A.sndOk = () => { U().set.snd = 1; App.save(); rerender(); tell('Listo.'); };
  /* What the rules below move once the page is drawn keeps the keyboard's focus: js/app/render.js places it before they
     run, and an element taken out of its place loses it (a keyboard or VoiceOver user on «¿No se oye?» at 213×379 was
     sent back to the start of the page). put(): where it goes. */
  const move = (e, put) => {
    const a = document.activeElement, had = !!a && a !== document.body && e.contains(a);
    put();
    if (had && document.activeElement !== a) try { a.focus({ preventScroll: true }); } catch (x) {}
  };
  A.sndNo = () => { U().set.snd = 1; P.st.mute = true; App.save(); ui.land = '#noSound'; rerender(); tipInSight(); };   // the focus on the tip (tester army, X-5)
  A.sndHelp = () => { P.st.mute = !P.st.mute; rerender(); tipInSight(); };
  /* «¿Se oye bien?» waits at the top, beside the step's name; on a very short screen, where the step's name is for
     VoiceOver only, right over «Ya la dije». Wherever the phrase, its two speeds or what to do would leave the screen for
     it, it goes under the speeds (with large text, after what to do): those come first. «¿No se oye?», once it is
     answered, stays at the top where there is room for it (tester B-8, B-11, A-17). After the bar's own rule, below. */
  const soundPlace = () => {
    const b = document.querySelector('#screen .fwd'), row = [...document.querySelectorAll('#screen .pmain > .speeds, #screen .pmain > .speeds + p.center')].pop();
    const ask = $('sndAsk'), help = document.querySelector('#screen .stephead > [data-a=sndHelp]'), name = document.querySelector('#screen .stephead > .step');
    if (!b || !row || (!ask && !help)) return;
    const tiny = !!name && name.getBoundingClientRect().height <= 1;
    const covered = () => [...document.querySelectorAll('#screen .pmain > .speeds .btn, #screen .pmain > .lead')].some(e => e.getBoundingClientRect().bottom > b.getBoundingClientRect().top + 1);
    if (ask) { if (tiny) move(ask, () => b.prepend(ask)); if (covered()) move(ask, () => row.after(ask)); }
    if (help && (tiny || covered())) move(help, () => row.after(help));
  };
  // One button a speed, each saying what it plays. "Así se lee" (a Spanish voice reads the blue line) is a
  // pronunciation aid: from week 5 only (course plan, decision 11).
  const audioRow = (text, sayText) => `<div class="speeds"><button class="btn btn-dark slow" data-a="play" data-t="${esc(text)}" data-m="slow">${App.icon('snail')}<span>Lento</span></button>
    <button class="btn btn-dark" data-a="play" data-t="${esc(text)}" data-m="normal">${App.icon('volume-2')}<span>Normal</span></button></div>
    ${READ_ALOUD && sayText && P.n && L.pronAids(P.n) && App.synth && App.canSay() ? `<p class="center"><button class="btn btn-ghost btn-sm" data-a="play" data-t="${esc(sayText)}" data-m="read" aria-label="Así se lee: escucharlo con voz en español"><span class="nw">${App.icon('ear')} Así se lee</span></button></p>` : ''}${soundCheck()}`;
  const esLine = (es, st) => (U().set.es === 'tap' && !st.es ? '<button class="link" data-a="showEs">Ver en español</button>' : `<div class="es"${st.es ? ' id="esShown"' : ''}>${esc(es)}</div>`);
  A.showEs = () => { P.st.es = true; ui.land = '#esShown'; rerender(); };
  /* Saying it aloud. Nothing listens unless the learner turns the microphone on (Safari and Chrome only, never inside
     WhatsApp, where it cannot work and the way out would lose a guest's progress): the bar says what to do, and
     "Ya la dije" is always the main button, always on the screen. Recognition shows what it heard and never grades. */
  function micBits() {
    const st = P.st, set = U().set, can = App.SR && !App.IN_APP, mic = can && set.mode === 'mic';
    if (st.ok) return '';
    return `${st.nosup ? fbBox('soft', 'Aquí no se puede usar el micrófono. Dila en voz alta y toca «Ya la dije».', 'noMic') : ''}${st.misses ? fbBox('soft', 'El micrófono no alcanzó a captar nada, y no importa: si la dijiste, vale. Toca «Ya la dije».') : ''}
      ${st.listening && !set.micOk ? '<p class="small soft">Si tu teléfono pregunta si permites el micrófono, di que sí. Después di la frase.</p>' : ''}
      ${mic ? `<p><button class="btn btn-ghost full ${st.listening ? 'live' : ''}" data-a="mic">${App.icon('mic')}${st.listening ? 'Escuchando…' : 'Decirla al micrófono'}</button></p><p class="center"><button class="link" data-a="micOff">Seguir sin micrófono</button></p>`
      : can && !set.nomic ? '<p class="center"><button class="link" data-a="micOn">Probar con el micrófono</button></p>' : ''}`;
  }
  // lead: what to do, in one line over the button (the first time, it names the button too).
  function sayArea(keywords, lead) {
    const st = P.st;
    P.keywords = keywords;
    // What the microphone caught is a curiosity, never a verdict: it is shown only when the learner asks for it.
    if (st.ok) return nextBtn('', false, fbBox('ok', `¡La dijiste! Lo importante es atreverse.${st.heardShown ? `<div class="small">El micrófono captó: «${esc(st.heard)}». No siempre capta bien, y no importa.</div>` : ' <button class="link small" data-a="heardShow">Ver qué captó el micrófono</button>'}`, 'heardBox'));
    return `${micBits()}${saidBtn('Ya la dije', 'next', lead)}`;
  }
  A.heardShow = () => { P.st.heardShown = true; ui.land = '#heardBox'; rerender(); };
  // The microphone is tried the moment the learner chooses it: no test before the class.
  A.micOn = () => { U().set.mode = 'mic'; App.save(); A.mic(); };
  A.micOff = () => { const set = U().set; set.mode = 'said'; set.nomic = 1; App.stopListening(); P.st.listening = false; App.save(); rerender(); };
  A.mic = () => {
    const st = P.st;
    st.listening = true; rerender();
    const miss = (heard, why) => {
      if (why === 'unsupported') {   // nothing to try again: say so once and point at the button that always works
        const set = U().set; set.mode = 'said'; set.nomic = 1; st.listening = false; st.nosup = true; App.save();
        if (P.st === st) rerender();
        return;
      }
      st.listening = false; st.heard = heard || ''; st.misses = (st.misses || 0) + 1;
      if (st.misses === 2 && ++P.missed >= 2) { U().set.mode = 'said'; App.save(); }   // the microphone is not helping this learner
      if (P.st === st) rerender();
    };
    App.listen('en-US', t => { U().set.micOk = 1; if (String(t).trim()) { st.listening = false; st.heard = t; st.ok = true; if (P.st === st) rerender(); } else miss(''); }, why => miss('', why));
  };
  const head = (title, k, of) => `<div class="step">${title}${of > 1 ? ` <span class="nw">· ${k} de ${of}</span>` : ''}</div>`;
  // Recuerda and Inténtalo primero: say it from the Spanish, then see and hear it, then say how it went. Two taps.
  // The whole instruction on the first of a row; after it the question alone (a week's review asks several in a row).
  const recallBody = (p, act, yes, show, k) => `<p class="lead">${act === 'tryAns' ? '¿Sabes decirlo en inglés?' : '¿Cómo se dice en inglés?'}${k > 1 ? '' : ' Dilo en voz alta y después mira.'}</p><div class="cue">${esc(p.es)}</div>
    ${P.st.shown ? `<div class="card phrase" id="shownEn"><div class="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div>${App.playBtn(p.en, 'normal')}</div>`
      + bar(`<div class="opts2"><button class="btn btn-ghost" data-a="${act}" data-v="0">Todavía no</button><button class="btn btn-primary" data-a="${act}" data-v="1">${yes}</button></div>`)
    : bar(`<button class="btn btn-dark full" data-a="reveal">${App.icon('volume-2')}${show}</button>`)}`;
  const count = (t, s, ext) => { const same = P.screens.filter(x => x.t === t && !!x.ext === !!ext && !skip(x)); return [same.indexOf(s) + 1, same.length]; };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* A question the learner answers by tapping or by giving a name. Used in lessons and in "Lo que sé de ti". */
  function slotForm(slot, cur, g) {
    const st = slotState();
    if (st.val === undefined) {
      st.val = cur == null ? '' : cur;
      st.other = slot.type === 'choice' && !!cur && !L.optionOf(slot, cur);
    }
    const kind = L.nameKind(slot), caps = kind === 'brand' ? '' : ` autocapitalize="${kind === 'title' ? 'sentences' : 'words'}"`;   // as L.nameCase
    const input = ph => `<div class="row"><input class="field grow" id="slotIn" data-i="slotIn" aria-label="${esc(ph)}" maxlength="${L.nameMax(slot)}" placeholder="${esc(ph)}" value="${esc(st.other || slot.type === 'name' ? (st.val === L.SKIPPED ? '' : st.val) : '')}" autocomplete="off"${caps}>
      ${App.SR ? `<button class="btn btn-ghost btn-sm ${st.dict ? 'live' : ''}" data-a="slotDictate" aria-label="Dictar con el micrófono">${App.icon('mic')}</button>` : ''}</div>`;
    const topic = P && ui.view === 'lesson' ? P.topic : ui.edit.topic, ask = App.askOf(slot, topic);
    // A question about a favourite or a place can always be skipped (tester round 2): the class then says neutral words.
    if (slot.type === 'name') return `<h2 class="q">${esc(ask)}</h2>${input(slot.placeholder_es || 'Escribe el nombre')}
      <p class="small soft" id="nameHint">${nameHint(slot, st.val)}</p>
      ${slot.optional ? '<p><button class="btn btn-ghost full" id="slotSkip" data-a="slotSkip">Prefiero saltar esta</button></p>' : ''}`;
    const no = L.contradicted(slot, P && ui.view === 'lesson' ? P.lesson : ui.edit.lesson, Object.values(C.lessons).filter(l => l && l.topic === topic && l.kind === 'lesson'), U().vals[topic]);   // never the opposite of an answer given (B-18)
    return `<h2 class="q">${esc(ask)}</h2><div class="stack">
      ${slot.options.filter(o => !no.has(L.optKey(o)) || L.optKey(o) === cur).map(o => `<button class="opt ${!st.other && st.val === L.optKey(o) ? 'sel' : ''}" data-a="slotPick" data-v="${esc(L.optKey(o))}">${esc(g ? L.genderize(o.es, g) : o.es)}</button>`).join('')}
      ${slot.other ? `<button class="opt ${st.other ? 'sel' : ''}" data-a="slotOther">Otro</button>${st.other ? input('Escribe el nombre') : ''}` : ''}</div>`;
  }
  // A name is all that is typed, as it goes in the phrase; a title is the work's; what to write says which (C-1, X-12).
  const NAME_EG = { person: 'Rosa', pet: 'Luna', team: 'Colo-Colo', place: 'Valparaíso', brand: 'Python' };
  const NOT_WHO = { reading: ' (no el autor)', 'movies-series': ' (no un actor)' };
  const nounOf = slot => ({ title: 'el título', place: 'el lugar' })[L.nameKind(slot)] || 'el nombre';
  function nameHint(slot, val, kind = L.nameKind(slot)) {
    if (L.notAName(val, kind)) return kind === 'title' ? '<b>Escribe solo el título</b>, tal como se llama, sin frases.' : `<b>Escribe solo ${nounOf(slot)}</b>, sin «mi» ni frases.${NAME_EG[kind] ? ` Por ejemplo: ${esc(NAME_EG[kind])}.` : ''}`;
    if (kind === 'title') return `Escribe solo el título, tal como se llama${NOT_WHO[P && ui.view === 'lesson' ? P.topic : (ui.edit || {}).topic] || ''}. Va tal cual en tu frase en inglés.`;
    return `Escribe solo el nombre${kind === 'place' ? ' del lugar' : ''}, de una o varias palabras${App.SR ? '; también puedes dictarlo con el micrófono' : ''}. Va tal cual en tu frase en inglés.`;
  }
  const curSlot = () => (P && ui.view === 'lesson' ? P.lesson.slots[P.screens[P.i].s] : ui.edit && ui.edit.slot);
  // Why «Continuar» cannot be tapped yet, in one line next to it (tester round 2); '' when it can.
  const slotWhy = (slot, st) => {
    const v = st.val === L.SKIPPED ? '' : st.val || '';
    if (!slot) return '';
    if ((slot.type === 'name' || st.other) && v && L.notAName(v, L.nameKind(slot))) return `Para seguir, escribe solo ${nounOf(slot)}.`;
    if (L.cleanValue(v)) return '';
    return slot.type === 'name' || st.other ? `Para seguir, escribe ${nounOf(slot)}${slot.optional ? ' o toca «Prefiero saltar esta»' : ''}.` : 'Para seguir, toca una respuesta.';
  };
  const whyLine = why => `<p class="small soft why" id="offWhy" ${why ? '' : 'hidden'}>${esc(why)}</p>`;
  const slotOk = () => {
    const st = slotState(), slot = curSlot(), v = st.val || '', why = slotWhy(slot, st);
    const b = $('next'); if (b) b.disabled = !!why;
    const w = $('offWhy'); if (w) { w.textContent = why; w.hidden = !why; }
    const h = $('nameHint'); if (h && slot && slot.type === 'name') h.innerHTML = nameHint(slot, v);
  };
  A.slotSkip = () => {
    const user = U(), edit = !(P && ui.view === 'lesson'), slot = curSlot(), tid = edit ? ui.edit.topic : P.topic;
    (user.vals[tid] = user.vals[tid] || {})[slot.id] = L.SKIPPED;
    App.save();
    if (edit) App.go('yo'); else advance(1);
  };
  // The answer just chosen stays in sight: once «Continuar» can be tapped the bar stays at the bottom, over the list.
  const keepInSight = sel => { const e = document.querySelector(sel); if (e) e.scrollIntoView({ block: 'nearest' }); };
  A.slotPick = el => { const st = slotState(); st.val = el.dataset.v; st.other = false; rerender(); keepInSight('#view .opt.sel'); };
  A.slotOther = () => { const st = slotState(); st.other = true; st.val = ''; rerender(); const f = $('slotIn'); if (f) f.focus(); };
  I.slotIn = el => { slotState().val = el.value; slotOk(); };
  A.slotDictate = () => {
    const st = slotState(); st.dict = true; rerender();
    App.listen('es-CL', t => { st.dict = false; st.val = L.cleanValue(t.replace(/[.]$/, ''), L.nameMax(curSlot())); rerender(); }, () => { st.dict = false; rerender(); });
  };
  function saveSlot(topicId, slot, st) {
    const user = U(), typed = slot.type === 'name' || st.other, v = L.cleanValue(st.val === L.SKIPPED ? '' : st.val, L.nameMax(slot));
    if (!v || (typed && L.notAName(v, L.nameKind(slot)))) return false;
    (user.vals[topicId] = user.vals[topicId] || {})[slot.id] = typed ? L.nameCase(v, L.nameKind(slot)) : v;
    App.save();
    return true;
  }
  A.slotSave = () => { if (saveSlot(P.topic, P.lesson.slots[P.screens[P.i].s], P.st)) advance(1); };
  /* What the learner already told us, in place of the questions: one screen, one tap. */
  A.confirmYes = () => {
    const user = U(), tv = user.vals[P.topic] = user.vals[P.topic] || {};
    P.conf = [];
    P.lesson.slots.forEach((s, k) => { if (P.pre[s.id] != null && P.ask.includes(k)) { tv[s.id] = P.pre[s.id]; P.conf.push(k); } });
    App.save(); advance(1);
  };
  A.confirmNo = () => {
    const user = U(), first = !user.classes.some(c => L.lessonParts(c.lesson).topic === P.topic);
    (ui.noPre = ui.noPre || {})[P.topic] = true;
    if (App.gateOf(P.topic) && first) {   // the topic's own question comes back, and the class starts again
      const id = P.id;
      delete user.gates[P.topic]; App.relearn(); App.writeLocal(App.LKEY, null); App.save(); P = null;
      return App.go('gate', { gate: { topic: L.lessonParts(id).topic, id, route: null } });
    }
    P.conf = []; P.noConf = true; advance(1);
  };
  A.learnerG = el => { U().set.g = el.dataset.v; App.relearn(); P.lesson = C.lessons[P.id]; App.save(); advance(1); };
  A.gender = el => { const user = U(); (user.vals[P.topic] = user.vals[P.topic] || {})[L.genderKey(P.lesson)] = el.dataset.v; App.save(); advance(1); };
  // "Lo que sé de ti": change an answer outside a lesson.
  A.factEdit = el => {
    const lesson = Object.values(C.lessons).find(l => l && l.topic === el.dataset.t && l.kind === 'lesson' && l.slots.some(s => s.id === el.dataset.v));
    if (!lesson) return;
    P = null;
    App.go('editslot', { edit: { topic: el.dataset.t, slot: lesson.slots.find(s => s.id === el.dataset.v), lesson } });
  };
  views.editslot = () => {
    const e = ui.edit, tv = U().vals[e.topic] || {};
    return `<div class="step">Lo que sé de ti</div>${slotForm(e.slot, tv[e.slot.id], App.Vfor(e.lesson).g)}
      <div class="nav-row"><button class="btn btn-ghost" data-a="tab" data-v="yo">Cancelar</button><button class="btn btn-primary grow" id="next" data-a="factSave" ${slotWhy(e.slot, e) ? 'disabled' : ''}>Guardar</button></div>${whyLine(slotWhy(e.slot, e))}`;
  };
  A.factSave = () => { if (saveSlot(ui.edit.topic, ui.edit.slot, ui.edit)) App.go('yo'); };

  /* ---------- The screens ---------- */
  const SCREEN = {
    confirm: () => {
      const user = U(), l = P.lesson, merged = Object.assign({}, user.vals[P.topic] || {}, P.pre);
      const Vp = L.valuesFor(l, merged, { name: user.name, row: l.topic === 'my-interest' ? App.interestRow() : null });
      const lines = [];
      for (const s of l.slots) {
        if (P.pre[s.id] == null) continue;
        const p = l.phrases.find(x => L.slotsIn(x.es).includes(s.id) && L.fillItem(x, Vp, l).ok);
        const text = p ? L.fillItem(p, Vp, l).es : `${s.ask_es} ${Vp.es[s.id]}`;
        if (!lines.includes(text)) lines.push(text);
      }
      const pet = l.slots.find(x => x.id === 'pet'), o = pet && L.optionOf(pet, merged.pet), yours = o && L.yourOf(o.es);
      const title = P.pre.petname && yours ? `${yours[0].toUpperCase() + yours.slice(1)} se llama ${P.pre.petname}, ¿cierto?` : '¿Te entendí bien?';
      return `<div class="step">Lo que me contaste</div><h2 class="q">${esc(title)}</h2>
        <p class="lead">Tus frases van a decir:</p>
        <div class="card" id="confirmList">${lines.map(t => `<div class="line"><div class="grow"><b>${esc(t)}</b></div></div>`).join('')}</div>
        ${bar(`<div class="stack"><button class="btn btn-primary full" id="confirmYes" data-a="confirmYes">Sí, así es</button>
        <button class="btn btn-ghost full" data-a="confirmNo">No, quiero cambiarlo</button></div>`)}`;
    },
    learnerG: () => {
      const w = L.learnerWord(L.applyVariant(C.raw[P.id] || {}, (U().gates || {})[P.topic])) || ['cansado', 'cansada'];
      return `<div class="step">Cuéntame de ti</div><h2 class="q">¿Escribimos «${esc(w[0])}» o «${esc(w[1])}»?</h2>
        <p class="lead">En español esta palabra cambia según quién habla. Puedes cambiarlo después en «Sobre mí».</p>
        <div class="stack"><button class="opt" data-a="learnerG" data-v="he">«${esc(w[0])}»</button><button class="opt" data-a="learnerG" data-v="she">«${esc(w[1])}»</button>
        <button class="opt" data-a="learnerG" data-v="x">Prefiero no decir: escribe las dos</button></div>`;
    },
    hunt: () => {
      const user = U(), st = P.st;
      if (st.done) return `<div class="step">¿Te pasó?</div>${st.new ? App.msCard('caught_word') : '<div class="fb ok">Anotado. Cada palabra que reconoces afuera vale más que una clase.</div>'}${nextBtn()}`;
      st.sel = st.sel || [];
      // "Todavía no" is the common answer: it is in the bar beside "Sí", never under the fold.
      return `<div class="step">¿Te pasó?</div><h2 class="q">¿Escuchaste alguna?</h2>
        <p class="lead">¿Oíste alguna de estas palabras en una canción, un video o una serie? Tócala.</p>
        <div class="stack">${user.hunt.items.map((h, k) => `<button class="opt ${st.sel.includes(k) ? 'sel' : ''}" data-a="huntPick" data-v="${k}"><span><b>${esc(h.en)}</b><small>${esc(h.es)}</small></span></button>`).join('')}</div>
        ${bar(`<div class="opts2"><button class="btn btn-ghost" data-a="next">Todavía no</button><button class="btn btn-primary" data-a="huntYes" ${st.sel.length ? '' : 'disabled'}>Sí, la escuché</button></div>${whyLine(st.sel.length ? '' : 'Para «Sí», primero toca la palabra que oíste.')}`)}`;
    },
    intro: () => {
      const l = P.lesson, cp = l.kind === 'checkpoint', mins = `Unos ${classMinutes(l, U().set)} minutos.`;   // as home says it (js/app/classes.js)
      // The first class of a week says what the week is for, the moment it may bring, and the honest limit (plan 1).
      const w = L.whereOf(P.id), m = w.k === 1 && w.u >= 3 && !l.built ? L.MILESTONES.find(x => x.id === L.UNIT_MOMENTS[w.u]) : null;
      const weekStart = w.k === 1 && w.u >= 3 && !l.built ? `<div class="card warm" id="weekStart"><p><b>Empieza tu semana ${w.u}: «${esc(L.UNIT_NAMES[w.u - 1])}».</b>
        ${L.UNIT_GOALS[w.u] ? `Vas a aprender a ${esc(L.UNIT_GOALS[w.u])}.` : ''}</p>${m ? `<p class="small">Puede pasarte: «${esc(m.name)}».</p>` : ''}
        <p class="small soft">Entender inglés rápido viene de oír un poco cada día.</p></div>` : '';
      // A class of three phrases promises those three: the lesson's goal speaks of all five.
      const three = !cp && U().set.pace === 3 ? coreLines() : null;
      const goal = !three ? `<p>${esc(l.goal_es)}</p>` : three.length ? `<p>Hoy vas a aprender a decir en inglés:</p>${three.map(t => (typeof t === 'string' ? `<p><b>«${esc(t)}»</b></p>` : `<p>Y ${t.more === 1 ? 'una frase más' : 'dos frases más'} con lo que me cuentes.</p>`)).join('')}`
        : '<p>Hoy vas a aprender tres frases nuevas en inglés sobre este tema.</p>';
      return `<div class="step">Tu clase de hoy</div><p class="small soft">${App.classTag(P.id)}</p><h2 class="q">${esc(l.title_es)}</h2>${weekStart}
        <div class="card" style="margin-top:1rem" id="goal">${goal}<p class="small soft">${mins} Todo se dice en voz alta, y nadie te pone nota.${three ? ' Al final puedes sumar dos frases más, si quieres.' : ''}</p></div>
        ${P.note ? `<div class="notice small">${esc(P.note)}</div>` : ''}${P.why === 'ends' ? '<div class="notice small">Tu tema llega hasta aquí por ahora. Seguimos con tu día a día.</div>' : ''}${nextBtn('Empezar')}`;
    },
    words0: () => `<div class="step">Antes de empezar</div><h2 class="q">Palabras de este tema</h2>
      <p class="lead">Empiezas este tema en la ${esc(L.classWhere(P.id))}. Hoy vas a oír ${P.words0.length === 1 ? 'esta palabra' : 'estas palabras'} de sus clases anteriores: ${P.words0.length === 1 ? 'tócala para escucharla' : 'tócalas para escucharlas'}.</p>
      <div class="card">${P.words0.map(w => `<div class="line">${App.playBtn(w.en, 'both')}<div><div class="en">${esc(w.en)}</div><div class="say">${esc(w.say)}</div><div class="es">${esc(w.es)}</div></div></div>`).join('')}</div>${nextBtn()}`,
    slot: s => {
      const slot = P.lesson.slots[s.s], tv = U().vals[P.topic] || {};
      const form = slotForm(slot, tv[slot.id], V().g), why = slotWhy(slot, P.st);
      return `<div class="step">Cuéntame de ti</div>${form}
        ${bar(`<button class="btn btn-primary full" id="next" data-a="slotSave" ${why ? 'disabled' : ''}>Continuar</button>${whyLine(why)}`)}`;
    },
    gender: () => {
      const name = (P.lesson.slots.find(x => x.type === 'name') || {}).id, who = name && (U().vals[P.topic] || {})[name];
      return `<div class="step">Cuéntame de ti</div><h2 class="q">¿Él o ella?</h2>${who ? `<p class="soft">Para hablar de ${esc(who)} en inglés necesito saberlo.</p>` : ''}
        <div class="opts2"><button class="opt" data-a="gender" data-v="he">Él</button><button class="opt" data-a="gender" data-v="she">Ella</button></div>`;
    },
    recall: s => {
      const p = s.cp ? P.items[s.r] : P.review[s.r], st = P.st, [k, of] = count('recall', s);
      return `${head('Recuerda', k, of)}${recallBody(p, 'recallAns', 'Me acordé', 'Ver y escuchar', k)}`;
    },
    try: s => {
      const p = phrase(s.p), [k, of] = count('try', s, s.ext);
      return `${head('Inténtalo primero', k, of)}${recallBody(p, 'tryAns', 'Lo sabía', 'Ver la frase', k)}`;
    },
    phrase: s => {
      const item = P.lesson.phrases.find(x => x.id === s.p), vals = V(), p = L.fillItem(item, vals, P.lesson), [k, of] = count('phrase', s, s.ext);
      const words = (L.wordsByPhrase(P.lesson, vals.g)[s.p] || []).slice();
      // The learner's own choices join the word list (spec 8).
      for (const id of L.slotsIn(item.en)) {
        const slot = P.lesson.slots.find(x => x.id === id);
        if (slot && slot.type === 'choice' && vals.en[id] !== vals.es[id]) words.push({ en: vals.en[id], es: vals.es[id], say: vals.say[id] });
      }
      const firstEver = !U().classes.length && k === 1 && !s.ext;
      // From week 5 (decision 11: weeks 1 to 4 have no notes on how a word is said), the first "j" (the English h) and
      // the first "z" (the th of think) of the blue line are explained once.
      const sayOwn = L.slotsIn(item.en).reduce((t, id) => ((P.lesson.slots.find(x => x.id === id) || {}).type === 'name' ? t.split(vals.say[id] || '\u0000').join(' ') : t), p.say);
      const set = U().set, sounds = L.pronAids(P.n);
      if (P.st.jn === undefined) { P.st.jn = sounds && !set.sj && /j/.test(sayOwn); P.st.zn = sounds && !set.sz && /z/.test(sayOwn); if (P.st.jn) set.sj = 1; if (P.st.zn) set.sz = 1; if (P.st.jn || P.st.zn) App.save(); }
      const notes = (P.st.jn ? '<p class="small soft" id="jHelp">La «j» de la línea azul es suave: como un soplo, sin raspar.</p>' : '')
        + (P.st.zn ? '<p class="small soft" id="zHelp">La «z» de la línea azul es la lengua entre los dientes, con aire, como una s con la punta de la lengua afuera.</p>' : '');
      // What to do, over the button: the first time it names the buttons, as nothing listens unless asked. A phrase that
      // did not play by itself (a class opened with no tap since the page loaded) asks for the tap that plays it.
      const lead = !P.st.played ? '<span id="sndHint">Toca «Lento» para escucharla.</span> Después dila en voz alta, como te salga, y toca «Ya la dije».'
        : firstEver ? 'Dila en voz alta, como te salga, y toca «Ya la dije».' : SAY_IT;
      // The English is a button too, the same as «Lento» (tester round 3, M2). With large text the card's lines are put
      // in another order (index.html): the two speeds and what to do come right under the English.
      const silent = noVoice(p.en) && !App.synth;
      return `<div class="stephead">${head('Escucha y repite', k, of)}${soundHelp()}</div>
        <div class="pgrid${words.length ? '' : ' solo'}"><div class="pmain"><div class="card phrase">${esLine(p.es, P.st)}${silent ? `<div class="en">${esc(p.en)}</div>` : `<button class="en" data-a="phrasePlay">${esc(p.en)}</button>`}<div class="saylab">Así suena:</div><div class="say">${esc(p.say)}</div>
        ${firstEver ? '<p class="small soft" id="sayHelp">La línea azul se lee como si fuera español.</p>' : ''}${notes}</div>
        ${silent ? '<div class="fb soft" id="noSynth">Este navegador no puede leer en voz alta. Lee la línea azul: así suena.</div>' : audioRow(p.en, p.say)}
        ${sayArea(L.phraseKeywords(item, vals), lead)}</div>
        ${words.length ? `<div class="pwords"><div class="card" style="margin-top:1rem"><p class="small soft"><b>Palabras nuevas</b></p>${words.map(w => `<div class="line">${App.playBtn(w.en, 'slow')}<div><div class="en">${esc(w.en)}</div><div class="say">${esc(w.say)}</div><div class="es">${esc(w.es)}</div>${w.note_es ? `<div class="small soft">${esc(w.note_es)}</div>` : ''}</div></div>`).join('')}</div></div>` : ''}</div>`;
    },
    // "Fíjate" (js/app/notice.js): the point is shown in the learner's own phrase, never one of the two extra ones
    // before they are taught.
    tip: () => App.notice.tipHtml(tipModel(), P.st, { play: App.playBtn, next: nextBtn }),
    sound: () => App.notice.soundHtml(P.lesson.sound, { play: App.playBtn, next: nextBtn }),
    ex: s => {
      const e = P.lesson.exercises[s.e], item = P.lesson.phrases.find(x => x.id === e.phrase), vals = V(), p = L.fillItem(item, vals, P.lesson), st = P.st, [k, of] = count('ex', s, s.ext);
      const pool = () => { const taught = P.ext === true ? P.lesson.phrases : P.lesson.phrases.filter(x => P.core.includes(x.id)); return shuffle(taught.filter(x => x.id !== e.phrase)).slice(0, 2).map(x => L.fillItem(x, vals, P.lesson)); };
      // What the tap did is said in the bar, where the eye goes next: the right answer with its English, or one more try.
      const done = st.ok ? nextBtn('', false, fbBox('ok', `✓ Eso es. <b lang="en">${esc(p.en)}</b>`)) : st.miss ? bar('', fbBox('soft', 'Esa no es. Prueba con otra.')) : '';
      const opts = (list, big) => `<div class="stack exans">${list.map((o, i) => `<button class="opt ${st.ok && o.right ? 'ok' : ''} ${st.tried && st.tried.includes(i) ? 'no' : ''}" data-a="exPick" data-v="${i}" ${st.ok || (st.tried && st.tried.includes(i)) ? 'disabled' : ''} ${big ? 'style="font-size:1.1rem"' : ''}>${esc(o.text)}</button>`).join('')}</div>`;
      if (e.type === 'choose_meaning') {
        if (!st.opts) { st.opts = shuffle([{ text: p.es, right: true }].concat(pool().map(x => ({ text: x.es })))); st.auto = p.en; }
        return `${head('Practica', k, of)}<p class="lead">¿Qué significa?</p><div class="card phrase qcard"><div class="qrow">${App.playBtn(p.en, 'normal')}<div class="grow"><div class="en">${esc(p.en)}</div></div></div></div>${opts(st.opts)}${done}`;
      }
      if (e.type === 'choose_phrase') {
        if (!st.opts) st.opts = shuffle([{ text: p.en, right: true }].concat(pool().map(x => ({ text: x.en }))));
        return `${head('Practica', k, of)}<p class="lead">¿Cómo se dice en inglés?</p><div class="cue">${esc(p.es)}</div>${opts(st.opts, true)}${done}`;
      }
      // A phrase said in its neutral words may not have the missing word: it is practised as «¿Cómo se dice?».
      if (e.type === 'fill_gap' && !L.gapSentence(item, e.gap, vals).includes('_____')) {
        if (!st.opts) st.opts = shuffle([{ text: p.en, right: true }].concat(pool().map(x => ({ text: x.en }))));
        return `${head('Practica', k, of)}<p class="lead">¿Cómo se dice en inglés?</p><div class="cue">${esc(p.es)}</div>${opts(st.opts, true)}${done}`;
      }
      if (e.type === 'fill_gap') {
        if (!st.opts) st.opts = shuffle(e.options.map(w => ({ text: w, right: w === e.gap })));
        return `${head('Practica', k, of)}<p class="lead">¿Qué palabra falta?</p><p class="center soft">${esc(p.es)}</p><div class="gapline">${esc(st.ok ? p.en : L.gapSentence(item, e.gap, vals))}</div>${opts(st.opts, true)}${done}`;
      }
      if (!st.pieces) {
        st.target = L.orderPieces(item, vals); st.built = [];
        let mix = shuffle(st.target.map((text, i) => ({ text, i })));
        if (st.target.length > 1 && mix.every((x, i) => x.i === i)) mix = mix.slice(1).concat(mix[0]);
        st.pieces = mix; st.used = [];
      }
      const full = st.built.length === st.target.length;
      return `${head('Practica', k, of)}<p class="lead">Toca las palabras en orden.</p><div class="cue cue-build">${esc(p.es)}</div>
        <div class="build" id="build">${st.built.map(t => `<span>${esc(t)}</span>`).join(' ')}</div>
        <div class="chips exans">${st.pieces.map((x, i) => `<button class="piece ${st.used.includes(i) ? 'used' : ''} ${st.hint && !st.used.includes(i) && x.text === st.target[st.built.length] ? 'hint' : ''}" data-a="exPiece" data-v="${i}">${esc(x.text)}</button>`).join('')}</div>
        ${full ? nextBtn('', false, fbBox('ok', `✓ Eso es. <b lang="en">${esc(p.en)}</b>`)) : st.miss ? bar('', fbBox('soft', 'Esa va después.')) : ''}`;
    },
    talk: s => {
      const st = P.st, cp = s.cq != null;
      let q, ans, keywords;
      if (cp) { const f = P.qs[s.cq]; q = f; ans = f.answer; keywords = f.keywords; }
      else {
        const item = P.lesson.dialogue[s.q], vals = V(), a = P.lesson.phrases.find(x => x.id === item.answer);
        q = L.fillItem(item, vals, P.lesson); ans = L.fillItem(a, vals, P.lesson); keywords = (item.keywords || []).concat(L.phraseKeywords(a, vals));
      }
      const [k, of] = count('talk', s, s.ext);
      const qv = App.audioHas(q.en, 'b') ? 'b' : ''; if (st.auto === undefined) { st.auto = q.en; st.autoV = qv; }   // the other person's: the second voice, as Tomás's (U-3)
      st.helpEn = ans.en;
      // The question (it says itself on arriving), then what to answer, all on the first screen; the English of the
      // answer one tap away, said as it appears. With large text the question's blue line waits under the answer
      // (index.html, .tmain; tester round 3, M3).
      return `${head('Conversa', k, of)}<div class="tmain"><p class="lead tq">Te preguntan en inglés:</p>
        <div class="card phrase qcard"><div class="qrow">${App.synth || !noVoice(q.en) ? `<button class="play" data-a="play" data-t="${esc(q.en)}" data-m="both"${qv ? ' data-voice="b"' : ''} aria-label="Escuchar la pregunta">${App.icon('volume-2')}</button>` : ''}
        <div class="grow"><div class="en">${esc(q.en)}</div><div class="say">${esc(q.say)}</div></div></div>${esLine(q.es, st)}</div>
        <p class="lead ta">Respóndela con tu frase:</p><div class="cue">${esc(ans.es)}</div>
        ${st.help ? `<div class="card phrase" id="helpEn"><div class="en">${esc(ans.en)}</div><div class="say">${esc(ans.say)}</div>${App.playBtn(ans.en, 'both')}</div>` : '<p class="center help"><button class="btn btn-ghost btn-sm" data-a="help">Ver mi frase en inglés</button></p>'}
        ${sayArea(keywords, SAY_IT)}</div>`;
    },
    hear: () => window.YEHear.html(P.lesson.listen, P.st, { noVoice: noVoice(), canPlay: !!App.synth || !noVoice(), play: App.playBtn, next: nextBtn }),
    // «Arma la conversación» (js/app/chat.js). A line that is not a recording after all (an answer written with «Otro»), or
    // no wrong option left with the class's answers (YEChat.check): the «Practica» it took the place of comes here instead.
    chat: s => {
      const ls = window.YEChat && window.YEConv ? YEChat.lines(YEChat.check(P.chat, P.lesson, V()), P.lesson, V()) : null;
      if (!ls || !YEChat.recorded(ls, App.audioHas)) { s.t = 'ex'; s.ext = false; return SCREEN.ex(s); }
      return window.YEConv.html(ls, P.st, { head, next: nextBtn, tell });
    },
    askBack: s => {
      const q = askOf(s), r = q.item.reply, st = P.st;
      st.helpEn = q.en;
      return `<div class="step">Pregunta tú</div><h2 class="q">Ahora pregúntame tú</h2>
        <p class="lead">Hazme esta pregunta en inglés. Después te respondo.</p><div class="cue">${esc(q.es)}</div>
        ${st.help || st.done ? `<div class="card phrase" id="helpEn"><div class="en">${esc(q.en)}</div><div class="say">${esc(q.say)}</div>${App.playBtn(q.en, 'both')}</div>` : '<p class="center help"><button class="btn btn-ghost btn-sm" data-a="help">Ver mi pregunta en inglés</button></p>'}
        ${st.done ? `<p class="lead">Te respondo:</p><div class="card phrase" id="reply"><div class="en">${esc(r.en)}</div><div class="say">${esc(r.say)}</div>${esLine(r.es, st)}${App.playBtn(r.en, 'both')}</div>${nextBtn()}`
        : saidBtn('Ya te lo pregunté', 'askDone', 'Pregúntala en voz alta, como te salga.')}`;
    },
    ext: () => {
      const five = U().set.pace === 5 || (U().extRun || 0) >= 2;   // someone who keeps asking for them gets "Sí" first; the exit stays
      return `<div class="step">Ya tienes lo principal</div><h2 class="q">¿Seguimos con dos frases más?</h2>
        <p class="lead">Tus tres frases de hoy ya están. Las otras dos son unos cuatro minutos más, si quieres.</p>
        ${bar(`<div class="stack"><button class="btn ${five ? 'btn-primary' : 'btn-ghost'} full" data-a="ext" data-v="1">Sí, dos frases más</button>
        <button class="btn ${five ? 'btn-ghost' : 'btn-primary'} full" data-a="ext" data-v="0">Terminar aquí</button></div>`)}`;
    },
    listenIntro: () => `<div class="step">Escucha</div><h2 class="q">Ahora, sin el español</h2>
      ${noVoice((P.items[0] || {}).en) ? '<p id="noVoice">Parece que tu teléfono no puede leer en voz alta ahora, así que vas a ver tus frases en inglés, una por una, sin el español. Después de cada una me dices si la entendiste.</p>'
      : '<p>Vas a oír tus frases en inglés, una por una, sin verlas escritas. Después de cada una me dices si la entendiste.</p>'}
      <p class="lead">No es una prueba: sirve para que veas cuánto entiendes ya de oído.</p>${nextBtn('Empezar')}`,
    listen: s => {
      const p = P.items[s.r], st = P.st, [k, of] = count('listen', s), nv = noVoice(p.en), written = nv || st.see;
      if (st.auto === undefined) st.auto = p.en;
      // The same two buttons as a phrase (it says itself once at the normal speed on arriving), and the answer in the bar.
      return `${head('Escucha', k, of)}<p class="lead">${k > 1 ? '¿La entendiste?' : nv ? 'Lee la frase. ¿La entendiste?' : 'Escucha la frase. ¿La entendiste?'}</p>
        ${App.synth || !nv ? `<div class="speeds"><button class="btn btn-dark slow" data-a="play" data-t="${esc(p.en)}" data-m="slow">${App.icon('snail')}<span>Lento</span></button><button class="btn btn-dark" data-a="play" data-t="${esc(p.en)}" data-m="normal">${App.icon('volume-2')}<span>Normal</span></button></div>` : ''}
        ${st.ans == null && P.lesson.built === 'minuto' && P.lesson.unit >= YER.FROM_UNIT && YER.missedTwice(U(), p.key) ? `<div class="cue" id="listenEs" style="padding:.4rem">${esc(p.es)}</div>` : ''}
        ${st.ans != null ? '' : written ? `<div class="card phrase" id="listenText"><div class="en">${esc(p.en)}</div><div class="small soft">${nv ? 'Si tu teléfono no la lee en voz alta, léela tú.' : 'Aquí está escrita, sin el español.'}</div></div>`
        : '<p class="center"><button class="link" data-a="listenSee">¿No suena? Ver la frase escrita</button></p>'}
        ${st.ans == null ? bar(`<div class="opts2"><button class="btn btn-ghost" data-a="listenAns" data-v="0">No la entendí</button><button class="btn btn-primary" data-a="listenAns" data-v="1">La entendí</button></div>`)
        : `<div class="card phrase"><div class="en">${esc(p.en)}</div><div class="es">${esc(p.es)}</div></div>
          ${nextBtn('', false, fbBox(st.ans ? 'ok' : 'soft', st.ans ? '✓ Entendida sin ver el español.' : 'Va a volver en tu repaso de cada día.'))}`}`;
    },
    minute: () => `<div class="step">${P.lesson.built ? 'Tu minuto' : P.n === 12 ? 'Mi semana' : 'Yo en un minuto'}</div><h2 class="q">Ahora, todas seguidas</h2>
      <p class="lead">Dilas una tras otra, en voz alta.</p>
      <div class="card">${P.items.map(p => `<div class="line"><div><div class="en">${esc(p.en)}</div><div class="es">${esc(p.es)}</div></div></div>`).join('')}</div>${nextBtn('Listo, las dije')}`
  };
  A.huntPick = el => { const st = P.st, k = +el.dataset.v; st.sel = st.sel.includes(k) ? st.sel.filter(x => x !== k) : st.sel.concat(k); rerender(); keepInSight(`#screen [data-a=huntPick][data-v="${k}"]`); };
  A.huntYes = () => {
    const st = P.st, words = st.sel.map(k => U().hunt.items[k].en).join(', ');
    st.new = App.recordMilestone('caught_word', 'Escuché: ' + words); st.done = true; rerender();
  };
  const tipModel = () => App.notice.tip(P.lesson.tip, P.lesson, V(), L, P.ext === true ? null : P.core);
  A.tipPick = el => { const m = tipModel(); P.st.pick = +el.dataset.v; App.sayEn(m.en, 'normal'); rerender(); const f = $('next'); if (f) f.focus({ preventScroll: true }); tell(P.st.pick === m.right ? 'Eso es.' : 'Mira cómo va.'); };
  /* «Ver y escuchar»: the English it shows comes into sight over the bar when it is not, as the end of a class brings its
     line (js/app/bitacora.js, A.strike). The page does not move when the English is in sight, moves at once with reduced
     motion, and stays as it is when the learner is scrolling it or has touched it since the tap (tester round 4, a
     follow-up: at B's sizes the English sat 16 to 43 px under the bar, both answers in sight). It is measured on the
     second frame after the tap: in Firefox with reduced motion the first one still draws the step without its short
     screen's rules (their changes go through the near-zero transitions of reduced motion), about 150 px lower. */
  A.reveal = () => {
    const s = P.screens[P.i], st = P.st, y = window.scrollY;
    st.shown = true; App.sayEn((s.t === 'try' ? phrase(s.p) : s.cp ? P.items[s.r] : P.review[s.r]).en, 'normal'); ui.land = '#shownEn'; rerender();
    let touched = false;
    const mark = () => { touched = true; }, evs = ['touchstart', 'wheel', 'keydown', 'pointerdown'];
    evs.forEach(e => window.addEventListener(e, mark, { once: true, passive: true }));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      evs.forEach(e => window.removeEventListener(e, mark));
      const en = document.querySelector('#screen .card.phrase .en'), bar = document.querySelector('#screen .fwd');
      if (touched || !P || P.st !== st || !en || !bar || Math.abs(window.scrollY - y) > 1) return;
      const r = en.getBoundingClientRect(), top = bar.getBoundingClientRect().top, by = Math.min(r.bottom - (top - 8), r.top - 8);
      if (r.bottom > top + 1 && by > 0) window.scrollBy({ top: by, behavior: App.motionOff() ? 'auto' : 'smooth' });
    }));
  };
  A.recallAns = el => {
    // A «Recuerda» answered once and opened again with the class's arrow: its first answer stands, nothing is recorded
    // twice (tester B-19: a second «Me acordé» doubled the phrase's gap again)
    if (P.ra[P.i]) return advance(1);
    P.ra[P.i] = 1;
    const s = P.screens[P.i], p = s.cp ? P.items[s.r] : P.review[s.r], hit = el.dataset.v === '1', e = U().ph[p.key], day = App.today();
    // For the surprises: a phrase learned more than a week ago, or one from another day remembered for the first time.
    if (hit && e && e[0] < day) { if (L.daysBetween(e[0], day) >= 7) P.did.r7 = P.did.r7 || { k: p.key }; else if (e[1] === 1) P.did.fr = P.did.fr || { k: p.key }; }
    if (!s.cp) P.rc[s.r] = hit ? 1 : 0;   // a class's «Recuerda»: all of it from memory is «Todo de memoria» (rm)
    YER.recall(U(), p.key, hit, App.today());
    if (s.cp && hit) P.cp.recall++;
    App.save(); advance(1);
  };
  A.tryAns = el => { if (el.dataset.v === '1') P.known[P.screens[P.i].p] = 1; advance(1); };
  A.exPick = el => {
    const st = P.st, i = +el.dataset.v;
    if (st.opts[i].right) { st.ok = true; st.miss = false; const e = P.lesson.exercises[P.screens[P.i].e]; App.sayEn(phrase(e.phrase).en, 'normal'); }
    else { st.miss = true; st.tried = (st.tried || []).concat(i); }
    rerender();
    tell(st.ok ? 'Eso es.' : 'Esa no es. Prueba con otra.');
  };
  A.exPiece = el => {
    const st = P.st, i = +el.dataset.v, en = () => phrase(P.lesson.exercises[P.screens[P.i].e].phrase).en;
    if (st.used.includes(i)) return;
    if (st.pieces[i].text === st.target[st.built.length]) {
      st.used.push(i); st.built.push(st.pieces[i].text); st.miss = false; st.wrong = 0; st.hint = false;
      if (st.built.length === st.target.length) App.sayEn(en(), 'normal');
    } else { st.miss = true; st.wrong = (st.wrong || 0) + 1; if (st.wrong >= 2) st.hint = true; }
    rerender();
    // A word put in its place is said too, with the line so far, in English (tester army, X-1: only a miss and the end
    // were), and the end with the whole phrase, as the bar shows it.
    const done = st.built.length === st.target.length;
    if (st.miss) tell('Esa va después.');
    else tell(done ? 'Eso es.' : '', { en: done ? en() : st.built.join(' ') });
  };
  // The English the learner asked to see is said as it appears, slowly, to be repeated; the focus goes to it (X-5).
  A.help = () => { P.st.help = true; ui.land = '#helpEn'; rerender(); if (P.st.helpEn) App.sayEn(P.st.helpEn, 'slow'); };
  // «Conversa» on a short screen: where the bar would cover «Ver mi frase en inglés», the question's Spanish waits under
  // it, as under 24rem high (index.html; tester B-11: 24 px under the bar at 320×449 in class 8). After the bar's rule.
  const talkPlace = () => {
    const b = document.querySelector('#screen .fwd'), help = document.querySelector('#screen .tmain > .help');
    if (b && help && help.getBoundingClientRect().bottom > b.getBoundingClientRect().top + 1) $('screen').dataset.qes = 'after';
  };
  // The question the learner asks: the one of Tu repaso (P.back), or a phrase of this lesson that has a reply.
  const askOf = s => (s && s.p ? Object.assign(phrase(s.p), { item: P.lesson.phrases.find(x => x.id === s.p) }) : P.back);
  A.askDone = () => { P.st.done = true; App.sayEn(askOf(P.screens[P.i]).item.reply.en, 'normal'); rerender(); };
  /* «Escucha a alguien»: the speed that plays is lit while the conversation lasts; once it has played, the line over the
     speeds says so and «¿De qué hablaron?» with its answers comes into sight over the screen's end, unless the learner
     moved the page meanwhile (tester A-6: they were under the screen, and nothing changed when it ended). */
  let hearTok = 0;
  A.hearPlay = el => {
    const set = U().set, v = el.dataset.v === 'slow' ? 'slow' : 'normal', st = P.st, key = { text: P.lesson.listen.title_es, mode: v }, tok = ++hearTok;
    App.say(window.YEHear.parts(P.lesson.listen, v === 'slow' ? set.slow : set.norm, v), key);
    document.querySelectorAll('#screen [data-a=hearPlay]').forEach(b => b.classList.toggle('playing', b === el));
    let touched = false;
    const mark = () => { touched = true; }, evs = ['touchstart', 'wheel', 'keydown'];
    evs.forEach(e => window.addEventListener(e, mark, { passive: true }));
    const playing = () => typeof audio === 'object' && !!audio.now && audio.now.text === key.text && audio.now.mode === v;
    const end = () => {
      if (tok !== hearTok) return void evs.forEach(e => window.removeEventListener(e, mark));   // another tap plays it now
      if (P && P.st === st && playing()) return void setTimeout(end, 250);
      evs.forEach(e => window.removeEventListener(e, mark));
      if (!P || P.st !== st || ui.view !== 'lesson') return;
      if (typeof audio === 'object' && audio.note) return void rerender();   // it did not play: that line says why
      st.heard = v; rerender();
      const ask = $('hearAsk'), last = [...document.querySelectorAll('#screen .hopts .opt')].pop();
      if (!ask || !last || touched) return;
      const by = Math.min(last.getBoundingClientRect().bottom - innerHeight + 12, ask.getBoundingClientRect().top - 12);
      if (by > 0) window.scrollBy({ top: by, behavior: App.motionOff() ? 'auto' : 'smooth' });
    };
    setTimeout(end, 400);
  };
  A.hearSee = () => { P.st.see = true; ui.land = '#hearLines'; rerender(); };
  A.hearPick = el => { P.st.pick = +el.dataset.v; rerender(); tell(P.st.opts[P.st.pick].right ? 'Eso es.' : 'Hablaron de otra cosa.'); };
  A.ext = el => { P.ext = el.dataset.v === '1'; advance(1); };
  A.listenSee = () => { P.st.see = true; ui.land = '#listenText'; rerender(); };
  A.listenAns = el => {
    const s = P.screens[P.i], p = P.items[s.r], user = U();
    P.st.ans = el.dataset.v === '1';
    if (P.st.ans) { P.cp.heard++; if (!user.hid.includes(p.key)) user.hid.push(p.key); }
    else YER.recall(user, p.key, false, App.today());
    App.save(); rerender();
    tell(P.st.ans ? 'Entendida sin ver el español.' : 'Va a volver en tu repaso de cada día.');
  };

  // Large text: a bar over a quarter of the screen would hide the step, so its words go back into the page, above
  // it, and only its buttons stay at the bottom; what the last tap did stays with them unless the bar is still big.
  // On a phrase they go right under its two speeds, which they are about, and the phrase's notes go under them (on a
  // short screen, inside WhatsApp's bars, the words were otherwise under the bar); at the end of a class «Tu estampilla
  // de hoy» goes right over the stamp (tester round 3, M2 and m1).
  App.afterRender.push(() => {
    const b = document.querySelector('#view .fwd'), over = k => b.offsetHeight > innerHeight * k;
    if (!b) return;
    const row = [...document.querySelectorAll('#screen .pmain > .speeds, #screen .pmain > .speeds + p.center')].pop(), frame = $('framewrap');
    for (const e of [...b.querySelectorAll(':scope > .lead, :scope > .why')]) if (over(0.25)) {
      if (!e.classList.contains('lead')) b.before(e);
      else if (row) { row.after(e); e.after(...document.querySelectorAll('#screen .pmain > .card.phrase > p')); }
      else if (frame) frame.before(e);
      else b.before(e);
    }
    /* «Practica»: what the tap did goes right over the answers, in place of what to do, where the bar would cover an
       answer left or the word the page marks, or would take over 40 % of the screen; the bar keeps «Continuar» (tester
       B-3: at B's sizes «Esa no es. Prueba con otra.» covered the answers left; B-15: «✓ Eso es.» went under «Continuar»).
       Elsewhere, past 40 % it goes back into the page, above the bar. */
    const ans = document.querySelector('#screen .exans'), top = b.getBoundingClientRect().top, fbs = [...b.querySelectorAll(':scope > .fb')];
    const covers = () => !!ans && [...ans.querySelectorAll('.opt:not([disabled]), .piece:not(.used)')].some(x => x.getBoundingClientRect().bottom > top + 1);
    const only = fbs.length && fbs.length === b.children.length;
    const card = document.querySelector('#screen .nmain > .nbox');   // «Fíjate», answered: what the tap did under its phrase
    for (const e of fbs) {
      if (ans && (over(0.4) || covers())) { move(e, () => ans.before(e)); $('screen').dataset.fb = 'in'; }
      else if (over(0.4) && card) move(e, () => card.after(e));
      else if (over(0.4)) move(e, () => b.before(e));   // «Ver qué captó el micrófono» brings the focus to its box (X-5)
    }
    if (only && !b.children.length) b.remove();   // a bar that only said what the tap did
    // «Timbrar» covers none of the stamp waiting for its date: where the day, what the stamp is and the stamp do not all
    // fit over the bar, the page opens as far down as the stamp needs (tester round 4, m1).
    const box = $('strike') && frame && frame.querySelector('.frame');
    if (box) { const by = Math.min(box.getBoundingClientRect().bottom - b.getBoundingClientRect().top + 4, frame.getBoundingClientRect().top - 4); if (by > 0) window.scrollBy(0, by); }
  });
  App.afterRender.push(() => { if (ui.view === 'lesson' && P) soundPlace(); });
  views.lesson = () => {
    const s = P.screens[P.i], html = SCREEN[s.t](s), pct = Math.round(100 * P.i / P.screens.length);
    return `<div class="lcq"><div class="lhead"><button class="btn btn-ghost btn-sm" data-a="back" ${P.i ? '' : 'disabled'} aria-label="Atrás">${App.icon('arrow-left')}</button>
      <div class="lbar" role="progressbar" aria-label="Avance de la clase" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div><button class="btn btn-ghost btn-sm" data-a="quit">Salir</button></div></div><div id="screen" data-t="${s.t}">${html}</div>`;
  };
  App.afterRender.push(() => { if (ui.view === 'lesson' && P) talkPlace(); });
  /* A name's box keeps its example whole (tester B-16: «El título, por ejemp» at 320×449 with «Muy grande», and at the
     phone's own size): where its line does not fit the box, the box shows what follows «por ejemplo:», as «Por ejemplo:
     Fundación» or «Ej.: Fundación»; the whole line stays the box's name for VoiceOver (aria-label). */
  let fitCtx = null;
  App.afterRender.push(() => {
    const f = $('slotIn'), m = f && /por ejemplo:\s*(.+)$/i.exec(f.placeholder || '');
    if (!m) return;
    const cs = getComputedStyle(f), c = fitCtx = fitCtx || document.createElement('canvas').getContext('2d');
    c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const room = f.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), fits = t => c.measureText(t).width <= room;
    if (!fits(f.placeholder)) f.placeholder = [`Por ejemplo: ${m[1]}`, `Ej.: ${m[1]}`].find(fits) || m[1];
  });
  // A phrase plays by itself at both speeds when its screen opens from a tap; a question, or a phrase to recognise,
  // is said once. The next phrase's audio is fetched ahead.
  App.afterRender.push(() => {
    if (ui.view !== 'lesson' || !P) return;
    // The class's last tap is felt on an iPhone (js/app/sounds.js, sfxArm): it brings today's page with the stamp.
    if (!P.screens.slice(P.i + 1).some(s => !skip(s))) { const b = document.querySelector('#screen .fwd #next, #screen .fwd #said'); if (b) App.sfxArm(b, 'step'); }
    try { const n = P.screens[P.i + 1], t = !n ? '' : n.t === 'phrase' ? phrase(n.p).en : n.t === 'listen' ? P.items[n.r].en : ''; if (t) App.audioPreload([t]); if (n && n.t === 'chat') YEConv.preload(YEChat.lines(YEChat.check(P.chat, P.lesson, V()) || P.chat, P.lesson, V())); } catch (e) {}
    if (P.st.both) { const t = P.st.both; P.st.both = null; return bothSpeeds(t); }
    if (!P.st.auto) return;
    const t = P.st.auto; P.st.auto = null; App.sayEn(t, 'normal', P.st.autoV);
  });
  // Leaving a phrase with its Spanish still hidden counts as understood without it (plan, section 9).
  A.next = () => {
    const s = P.screens[P.i], user = U();
    if (s.t === 'phrase' && user.set.es === 'tap' && !P.st.es) { const key = L.phraseKey(P.id, s.p); if (!user.hid.includes(key)) user.hid.push(key); }
    if (s.t === 'phrase' && P.st.played && !user.set.snd) { user.set.snd = 1; App.save(); }   // the sound question, asked once: going on says it was heard
    advance(1);
  };

  /* ---------- Finishing a class ---------- */
  function finish() {
    const user = U(), l = P.lesson, day = App.today(), cp = l.kind === 'checkpoint', built = L.builtOf(l.id);
    let c = user.classes.find(x => x.lesson === l.id);
    const taught = cp ? Math.min(P.items.length, C.handoff.limits.checkpoint_phrases) : P.ext === true ? l.phrases.length : P.core.length;
    const values = {};
    if (!cp) {
      const tv = user.vals[P.topic] || {}, gk = L.genderKey(l);
      l.slots.forEach(s => { if (tv[s.id] != null) values[s.id] = tv[s.id]; });
      if (L.usesPerson(l) && tv[gk]) values.pron = tv[gk];
    }
    const isNew = !c;
    if (!c) { c = { lesson: l.id, date: day, at: Date.now(), t: l.title_es, n: taught, values }; user.classes.push(c); }   // at: a moment noted later that day counts for the next class (js/bitacora.js)
    // «Edición especial» or a postcard (js/bitacora.js, surpriseFor): decided once, when a new class ends, and kept on
    // it. A class whose «Recuerda» was all said from memory (two phrases or more) is «Todo de memoria». Hearing a phrase
    // again never counts against anything (tester round 3, m4).
    if (isNew) { const did = Object.assign({}, P.did); if (!cp && !built && P.review.length >= 2 && P.review.every((_, k) => P.rc[k] === 1)) did.rm = {};
      const row = user.interests.length && C.interests ? C.interests.rows.find(r => r.id === user.interests[0]) : null;
      // A topic with no postcards of its own (one written for the learner, an interest row) takes its category's.
      const ed = window.YEB.surpriseFor(user, user.classes.length - 1, did, day, C.cards, row, { cat: C.cat, art: C.stamps }); if (ed) c.ed = ed; }
    else { c.values = values; c.n = Math.max(c.n || 0, taught); }
    // A week's review reads the same later: the phrases and questions it played (Tu minuto keeps six of the week's).
    if (cp) Object.assign(c, { refs: P.items.map(f => ({ lesson: f.src.id, phrase: f.item.id })), qs: P.qs.map(f => ({ lesson: f.src.id, question: f.item.id })) }, built ? { ask: l.ask || null } : {});
    const cpKey = built ? l.id : P.n, firstCp = cp && !user.cp[cpKey];
    if (cp) user.cp[cpKey] = { d: user.cp[cpKey] ? user.cp[cpKey].d : day, heard: P.cp.heard, of: P.cp.of || P.screens.filter(x => x.t === 'listen').length, recall: P.cp.recall, rof: P.screens.filter(x => x.t === 'recall').length };
    else {
      l.phrases.slice(0, taught).forEach(p => L.learn(user, L.phraseKey(l.id, p.id), day));
      if (isNew) {
        user.hunt = { l: l.id, items: l.hunt.map(h => ({ en: h.en, es: h.es, say: h.say })) };
        // The phrase to say to someone today: the one the class's line puts forward (js/app/bitacora.js, sayOf), which
        // the learner can hear as it was recorded; a name they typed only the phone's voice reads (tester round 3, m8).
        user.say = App.sayOf(user.classes.length - 1).key || L.phraseKey(l.id, 'p1');
      }
      // A learner on three phrases who keeps asking for the other two is offered them first; the class stays the
      // one they chose, with "Terminar aquí" always there (the pace changes only under "Sobre mí").
      if (user.set.pace === 3) user.extRun = P.ext === true ? (user.extRun || 0) + 1 : 0;
      // Their topics stop before this session: the owner learns where depth is missing (spec 7.3).
      const own = L.ownTopics(user);
      // From week 3, only a topic class taken in another topic says so (the life strand is daily-life by design).
      const short = id => (P.n <= L.SESSIONS ? App.topic(id).sessions < P.n : L.strandOf(P.n) === 'topic' && App.topic(id).kind !== 'life' && !L.hasLesson(C.index, id, P.n));
      if (!own.includes(P.topic)) own.filter(id => short(id) && !user.wanted.includes(id)).forEach(id => user.wanted.push(id));
    }
    L.addLog(user, day, 'lesson'); if (window.YEM) YEM.classDone(mTopic(), mWeek(), isNew ? user.classes.length : 0);
    if (firstCp && !built) App.gained('checkpoint', P.n);   // the animal keeps something of a checkpoint; a lesson leaves nothing
    App.writeLocal(App.LKEY, null);
    C.lessons[l.id] = l;
    App.save();
    const ci = user.classes.indexOf(c);
    P = null;
    ui.more = false; try { sessionStorage.removeItem('ye-more'); } catch (e) {}   // home after a class: one next step
    // The last screens of a class: the phrases, then at most one optional thing (the spoken class), then home.
    // At the end of week 1 (and of week 3 after one "Ahora no") the animal is offered, and nothing else.
    // The spoken class is offered after a class until the learner's last two answers to it were "Hoy prefiero seguir
    // solo aquí"; then it waits on home, under «Más opciones» (docs/ux-two-learners.md; L.tutorAlone).
    const steps = ['done'], alone = L.tutorAlone(user.classes.filter(x => x !== c));
    if (cp && L.animalOfferDue(user, l.id)) steps.push('animal');
    else if (App.classInfo(ci).phrases.length && !c.note && !c.self && !alone) steps.push('tutor');
    // ritual: a new class's stamp waits for the learner to strike its postmark (js/app/bitacora.js); a class played
    // again keeps the stamp of its first day.
    App.go('class', { ci, fresh: true, pickSay: false, only: '', csteps: steps, cs: 0, tstep: '', animalPick: false, ritual: isNew ? 'new' : '', struckAt: 0 });
  }

})();
