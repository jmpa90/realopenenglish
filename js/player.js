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
    starting = true;
    try { await start(el.dataset.v); } finally { starting = false; }
  };
  const HAS_G = /\[[a-zñáéíóú]+\/a\]/i;   // a word written differently for a man and a woman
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
    if (!lesson) return App.go('hoy', { flash: (typeof isOffline === 'function' ? isOffline() : navigator.onLine === false) ? 'Esta clase necesita conexión: todavía no está guardada en tu teléfono. Va a estar aquí cuando vuelva internet.' : 'Esa clase todavía no está lista. Va a aparecer aquí cuando lo esté.' });
    P = { id, lesson, topic, n, i: 0, known: {}, ext: null, st: {}, missed: 0, cp: { recall: 0, heard: 0 }, review: [], words0: [], items: [], qs: [], ask: [], needG: false, note, pre: {}, conf: [] };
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
      S.push({ t: 'intro' });
      P.items.forEach((_, k) => S.push({ t: 'recall', r: k, cp: true }));
      S.push({ t: 'listenIntro' });
      P.items.forEach((_, k) => { if (lesson.built !== 'repaso' || k < (lesson.light ? YER.VUELTA_LIGHT.listen : 4)) S.push({ t: 'listen', r: k }); });   // a review hears four
      P.qs.forEach((_, k) => S.push({ t: 'talk', cq: k }));
      if (P.back) S.push({ t: 'askBack' });
      if (lesson.built !== 'repaso') S.push({ t: 'minute' });
    } else {
      const done = user.classes.some(c => c.lesson === id);
      // A topic that is new to the learner: its earlier words first (spec 7.3).
      if (n > 1 && !user.classes.some(c => L.lessonParts(c.lesson).topic === topic)) {
        const earlier = await App.preload(Array.from({ length: n - 1 }, (_, k) => topic + '-' + (k + 1)));
        const seen = new Set();
        earlier.forEach(l => (l && l.words || []).forEach(w => { if (!seen.has(w.en.toLowerCase())) { seen.add(w.en.toLowerCase()); P.words0.push(w); } }));
      }
      // Recuerda: first what the tutor or the learner marked in the last class, then the lesson's own review.
      const marked = user.classes.length && !done ? App.markedForReview(user.classes.length - 1).marked.slice(0, 2) : [];
      const seenKeys = new Set(marked.map(p => p.key));
      // From week 4 the learner's own due phrases come next, from any topic, within the six of a day (js/review.js);
      // the lesson's list fills in when little is due.
      // A class picked up again keeps the ones it started with (P.rv), as a recall answered moves the queue.
      const later = n >= L.unitSteps(YER.FROM_UNIT)[0].n;
      P.rv = cur && cur.rv ? cur.rv : later && !done ? YER.recuerdaKeys(user, App.today(), L.unitOf(n), [...seenKeys]) : [];
      const dueNow = P.rv.map(App.phraseByKey).filter(Boolean);
      dueNow.forEach(p => seenKeys.add(p.key));
      const own = App.uniqueRefs(lesson.review || [], 'phrases').filter(p => !seenKeys.has(p.key));
      P.review = later ? marked.concat(dueNow, own.slice(0, Math.max(0, 2 - dueNow.length))).slice(0, 4) : marked.concat(own).slice(0, 4);
      // "¿Escuchaste alguna?" is for another day: minutes after the class that asked, nobody has heard anything yet.
      if (user.hunt && user.classes.length && !done && user.classes[user.classes.length - 1].date !== App.today()) S.push({ t: 'hunt' });
      if (!P.ni) S.push({ t: 'intro' });
      if (P.words0.length) S.push({ t: 'words0' });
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
      P.coreFirst = set.pace === 3 || (n >= 8 && n <= 11);                // spec 8: in 8 to 11 everyone gets the core first
      P.core = P.coreFirst ? all.slice(0, 3) : all;
      const cycle = (ids, ext) => {
        if (set.try) ids.forEach(p => { need(ph(p), 'phrases', ext); S.push({ t: 'try', p, ext }); });
        ids.forEach(p => { need(ph(p), 'phrases', ext); S.push({ t: 'phrase', p, ext }); });
        // "Fíjate" comes in the part that teaches the phrase its point is shown in (the sound, in the first part).
        const tipHere = ids.includes((lesson.tip.phrases || [])[0]) || (!ext && !all.includes((lesson.tip.phrases || [])[0]));
        if (tipHere) { askG(raw.tip, ext); S.push({ t: 'tip', ext }); }
        if (!ext && L.soundShown(lesson, n)) { askG(raw.sound, false); S.push({ t: 'sound' }); }
        lesson.exercises.forEach((e, k) => { if (ids.includes(e.phrase)) S.push({ t: 'ex', e: k, ext }); });
        // A question is asked in the part that teaches its answer: q3 is in the core when a core phrase answers it.
        lesson.dialogue.forEach((q, k) => { if (ids.includes(q.answer)) { need(q, 'dialogue', ext); S.push({ t: 'talk', q: k, ext }); } });
        // From week 4, "Pregúntame tú": the learner asks a question of this part and the page answers with its reply.
        const asks = later ? ids.map(ph).find(p => p.reply && /\?$/.test(p.en)) : null;
        if (asks) { need(asks, 'phrases', ext); S.push({ t: 'askBack', p: asks.id, ext }); }
        // "Escucha a alguien": two other people talk, in the learner's words, with the Spanish hidden (from week 5).
        if (!ext && lesson.listen && L.unitOf(n) >= 5) S.push({ t: 'hear' });
      };
      cycle(P.core, false);
      if (P.coreFirst) { S.push({ t: 'ext' }); cycle(all.slice(3), true); }
    }
    P.screens = S;
    // Back from a reload or from another app: continue where it stopped.
    if (cur && cur.len === S.length && cur.i < S.length) { P.i = cur.i; P.known = cur.known || {}; P.ext = cur.ext == null ? null : cur.ext; P.cp = cur.cp || P.cp; }
    else if (cur) { App.writeLocal(App.LKEY, null); P.conf = []; }
    while (P.i < S.length - 1 && skip(S[P.i])) P.i++;
    if (!cur && window.YEM) YEM.classStart(mTopic(), mWeek(), !user.classes.length); stash();   // counts: js/metrics.js
    App.go('lesson');
  }
  const mTopic = () => (L.builtOf(P.id) ? L.builtOf(P.id).b : P.topic), mWeek = () => (L.builtOf(P.id) ? L.builtOf(P.id).u : L.unitOf(P.n));   // js/metrics.js
  // Where the class is, kept on the phone at every step, so a reload or the back button loses nothing.
  const stash = () => (window.YEM && YEM.step(P.screens[P.i].t, mTopic(), mWeek()), App.writeLocal(App.LKEY, { id: P.id, i: P.i, len: P.screens.length, known: P.known, ext: P.ext, cp: P.cp, ask: P.ask, needG: P.needG, pre: P.pre, conf: P.conf, gq: P.gq, ni: P.ni,
    bl: P.lesson.built ? P.lesson : undefined, rv: P.rv && P.rv.length ? P.rv : undefined }));
  // A question whose answer is said in neutral words (a name the learner skipped) is not asked: «¿Quién es tu
  // artista favorito?» answered with «Me gusta mi música» would put words in their mouth.
  const skippedTalk = s => s.t === 'talk' && s.q != null && L.isSkipped(P.lesson.phrases.find(x => x.id === P.lesson.dialogue[s.q].answer), V());
  const skip = s => (s.ext && P.ext !== true) || (s.t === 'gender' && Object.keys(V().skip).length > 0) || skippedTalk(s) || (s.t === 'phrase' && P.known[s.p]) || (s.t === 'slot' && P.conf.includes(s.s))
    || (s.t === 'confirm' && P.noConf) || (s.t === 'learnerG' && !!U().set.g && s !== P.screens[P.i]);
  function advance(d) {
    let i = P.i + d;
    while (i >= 0 && i < P.screens.length && skip(P.screens[i])) i += d;
    if (i < 0) return false;
    if (i >= P.screens.length) return finish();
    P.i = i; P.st = {};
    stash();
    App.go('lesson');
    return true;
  }
  A.back = () => advance(-1);
  A.lessonBack = () => { if (!P || advance(-1) === false) { if (window.YEM) YEM.classLeft(); App.go('hoy'); } };   // the phone's back button: the screen before, or home from the first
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
  const nextBtn = (label, off) => `<p class="fwd" style="margin-top:1rem"><button class="btn btn-primary full" id="next" data-a="next" ${off ? 'disabled' : ''}>${label || 'Continuar'}</button></p>`;
  const saidBtn = (label, action) => `<p class="fwd said"><button class="btn btn-primary full" id="said" data-a="${action}"><span>${label}</span>${App.icon('arrow-right')}</button></p>`;
  const NO_SOUND = '<div class="fb soft" id="noSound">Revisa que tu teléfono no esté en silencio y sube el volumen. Si igual no suena, puedes seguir: cada frase está escrita, y la línea azul dice cómo se lee.</div>';
  /* The sound is checked where the first phrase plays, not before: after the first tap on a listen button the
     page asks once whether it was heard. Afterwards "¿No suena?" stays under the buttons. */
  function soundCheck() {
    const set = U().set, st = P.st;
    if (set.snd) return `<p><button class="link small" data-a="sndHelp">¿No suena?</button></p>${st.mute ? NO_SOUND : ''}`;
    if (!st.played) return '<p class="small soft center" id="sndHint">Toca el botón amarillo para escuchar tu frase.</p>';
    return `<div class="card warm" id="sndAsk"><p><b>¿Se escuchó bien?</b></p><div class="stack">
      <button class="opt" data-a="sndOk"><span class="e">${App.icon('thumbs-up')}</span><span>${st.slower ? 'Así está mejor' : 'Sí, se entiende'}</span></button>
      <button class="opt" data-a="sndSlow"><span class="e">${App.icon('snail')}</span><span>Más lento, por favor</span></button>
      <button class="opt" data-a="sndNo"><span class="e">${App.icon('volume-x')}</span><span>No escucho nada</span></button></div></div>`;
  }
  const play0 = A.play;
  A.play = el => { play0(el); if (P && ui.view === 'lesson' && !U().set.snd && !P.st.played) { P.st.played = true; rerender(); } };
  A.sndOk = () => { U().set.snd = 1; App.save(); rerender(); };
  A.sndSlow = () => { const set = U().set; set.slow = Math.max(0.4, +(set.slow - 0.12).toFixed(2)); set.norm = Math.max(0.7, +(set.norm - 0.12).toFixed(2)); P.st.slower = true; App.save(); rerender(); const s = P.screens[P.i]; if (s.t === 'phrase') App.sayEn(phrase(s.p).en, 'both'); };
  A.sndNo = () => { U().set.snd = 1; P.st.mute = true; App.save(); rerender(); };
  A.sndHelp = () => { P.st.mute = !P.st.mute; rerender(); };
  const audioRow = (text, sayText) => `<button class="btn btn-dark full" data-a="play" data-t="${esc(text)}" data-m="both">${App.icon('volume-2')}<span>Escuchar: lento y después normal</span></button>
    <div class="row" style="margin-top:.6rem"><button class="btn btn-ghost btn-sm grow slow" data-a="play" data-t="${esc(text)}" data-m="slow">${App.icon('turtle')}Lento</button>
    <button class="btn btn-ghost btn-sm grow" data-a="play" data-t="${esc(text)}" data-m="normal">${App.icon('play')}Normal</button>
    ${READ_ALOUD && sayText && App.synth && App.canSay() ? `<button class="btn btn-ghost btn-sm grow" data-a="play" data-t="${esc(sayText)}" data-m="read" aria-label="Así se lee: escucharlo con voz en español" style="flex:1 0 auto"><span class="nw">${App.icon('ear')} Así se lee</span></button>` : ''}</div>${soundCheck()}`;
  const esLine = (es, st) => (U().set.es === 'tap' && !st.es ? '<button class="link" data-a="showEs">Ver en español</button>' : `<div class="es">${esc(es)}</div>`);
  A.showEs = () => { P.st.es = true; rerender(); };
  /* Saying it aloud. Recognition, where there is one, shows what it heard and never grades or blocks:
     "Ya la dije" is always there, always the main button and always on the screen (a first learner got stuck
     looking for it under the fold). */
  function sayArea(keywords) {
    const st = P.st, set = U().set, can = App.SR && !App.IN_APP, mic = can && set.mode === 'mic';
    // What the microphone caught is a curiosity, never a verdict: it is shown only when the learner asks for it.
    if (st.ok) return `<div class="fb ok" id="heardBox">¡La dijiste! Lo importante es atreverse.${st.heardShown ? `<div class="small">El micrófono captó: «${esc(st.heard)}». No siempre capta bien, y no importa.</div>` : ' <button class="link small" data-a="heardShow">Ver qué captó el micrófono</button>'}</div>${nextBtn()}`;
    const micMain = mic && (st.misses || 0) < 2;
    P.keywords = keywords;
    // Inside WhatsApp, Instagram or Facebook there is no microphone: said once, with the way out, and never in the way.
    if (App.IN_APP && !set.iab && st.iab === undefined) { st.iab = true; set.iab = 1; App.save(); }
    const inApp = st.iab ? `<div class="fb soft" id="inApp"><span>Para usar el micrófono, abre esta página en ${App.IOS ? 'Safari' : 'Chrome'}. Aquí puedes seguir sin él.</span> <button class="btn btn-ghost btn-sm" data-a="copyLink">${st.copied ? 'Enlace copiado ✓' : 'Copiar el enlace'}</button></div>` : '';
    return `${st.nosup ? '<div class="fb soft" id="noMic">Aquí no se puede usar el micrófono. Di la frase en voz alta y toca «Ya la dije».</div>' : ''}${st.misses ? '<div class="fb soft">El micrófono no alcanzó a captar nada, y no importa: si la dijiste, vale. Toca «Ya la dije».</div>' : ''}
      ${st.listening && !set.micOk ? '<p class="small soft">Si tu teléfono pregunta si permites el micrófono, di que sí. Después di la frase.</p>' : ''}
      ${mic ? `<p style="margin-top:1rem"><button class="btn ${micMain ? 'btn-dark' : 'btn-ghost'} full ${st.listening ? 'live' : ''}" data-a="mic">${App.icon('mic')}${st.listening ? 'Escuchando…' : 'Decirla al micrófono'}</button></p>` : ''}
      ${saidBtn('Ya la dije', 'next')}
      ${mic ? '<p><button class="link small" data-a="micOff">Seguir sin micrófono</button></p>' : can && !set.nomic ? '<p><button class="link small" data-a="micOn">Probar con el micrófono</button></p>' : ''}${inApp}`;
  }
  A.heardShow = () => { P.st.heardShown = true; rerender(); };
  A.copyLink = () => { App.copyText(location.origin + '/'); P.st.copied = true; rerender(); };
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
  const count = (t, s, ext) => { const same = P.screens.filter(x => x.t === t && !!x.ext === !!ext && !skip(x)); return [same.indexOf(s) + 1, same.length]; };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* A question the learner answers by tapping or by giving a name. Used in lessons and in "Lo que sé de ti". */
  function slotForm(slot, cur, g) {
    const st = slotState();
    if (st.val === undefined) {
      st.val = cur == null ? '' : cur;
      st.other = slot.type === 'choice' && !!cur && !L.optionOf(slot, cur);
    }
    const input = (ph, max) => `<div class="row"><input class="field grow" id="slotIn" data-i="slotIn" aria-label="${esc(ph)}" maxlength="${max}" placeholder="${esc(ph)}" value="${esc(st.other || slot.type === 'name' ? (st.val === L.SKIPPED ? '' : st.val) : '')}" autocomplete="off">
      ${App.SR ? `<button class="btn btn-ghost btn-sm ${st.dict ? 'live' : ''}" data-a="slotDictate" aria-label="Dictar con el micrófono">${App.icon('mic')}</button>` : ''}</div>`;
    const ask = App.askOf(slot, P && ui.view === 'lesson' ? P.topic : ui.edit.topic);
    // A question about a favourite or a place can always be skipped (tester round 2): the class then says neutral words.
    if (slot.type === 'name') return `<h2 class="q">${esc(ask)}</h2>${input(slot.placeholder_es || 'Escribe el nombre', slot.max || 24)}
      <p class="small soft" id="nameHint">${nameHint(slot, st.val)}</p>
      ${slot.optional ? '<p><button class="btn btn-ghost full" id="slotSkip" data-a="slotSkip">Prefiero saltar esta</button></p>' : ''}`;
    return `<h2 class="q">${esc(ask)}</h2><div class="stack">
      ${slot.options.map(o => `<button class="opt ${!st.other && st.val === L.optKey(o) ? 'sel' : ''}" data-a="slotPick" data-v="${esc(L.optKey(o))}">${esc(g ? L.genderize(o.es, g) : o.es)}</button>`).join('')}
      ${slot.other ? `<button class="opt ${st.other ? 'sel' : ''}" data-a="slotOther">Otro</button>${st.other ? input('Escribe el nombre', 24) : ''}` : ''}</div>`;
  }
  // A name is all that is typed: it goes into the English phrase as it is.
  const NAME_EG = { person: 'Rosa', pet: 'Luna', team: 'Colo-Colo', place: 'Valparaíso', title: 'el título tal como se llama', brand: 'Python' };
  function nameHint(slot, val) {
    if (L.notAName(val, slot.name_of)) return `<b>Escribe solo el nombre</b>, sin «mi» ni frases. Por ejemplo: ${esc(NAME_EG[slot.name_of] || 'Rosa')}.`;
    return `Escribe solo el nombre, de una o varias palabras${App.SR ? '; también puedes dictarlo con el micrófono' : ''}. Va tal cual en tu frase en inglés.`;
  }
  const curSlot = () => (P && ui.view === 'lesson' ? P.lesson.slots[P.screens[P.i].s] : ui.edit && ui.edit.slot);
  // Why «Continuar» cannot be tapped yet, in one line next to it (tester round 2); '' when it can.
  const slotWhy = (slot, st) => {
    const v = st.val === L.SKIPPED ? '' : st.val || '';
    if (!slot) return '';
    if ((slot.type === 'name' || st.other) && v && L.notAName(v, slot.name_of)) return 'Para seguir, escribe solo el nombre.';
    if (L.cleanValue(v)) return '';
    return slot.type === 'name' || st.other ? `Para seguir, escribe el nombre${slot.optional ? ' o toca «Prefiero saltar esta»' : ''}.` : 'Para seguir, toca una respuesta.';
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
  A.slotPick = el => { const st = slotState(); st.val = el.dataset.v; st.other = false; rerender(); };
  A.slotOther = () => { const st = slotState(); st.other = true; st.val = ''; rerender(); const f = $('slotIn'); if (f) f.focus(); };
  I.slotIn = el => { slotState().val = el.value; slotOk(); };
  A.slotDictate = () => {
    const st = slotState(); st.dict = true; rerender();
    App.listen('es-CL', t => { st.dict = false; st.val = L.cleanValue(t.replace(/[.]$/, ''), 24); rerender(); }, () => { st.dict = false; rerender(); });
  };
  function saveSlot(topicId, slot, st) {
    const user = U(), v = L.cleanValue(st.val === L.SKIPPED ? '' : st.val, slot.max || 24);
    if (!v || ((slot.type === 'name' || st.other) && L.notAName(v, slot.name_of))) return false;
    (user.vals[topicId] = user.vals[topicId] || {})[slot.id] = v;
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
        <p class="soft">Lo saqué de lo que escribiste. Con eso, tus frases van a decir:</p>
        <div class="card" id="confirmList">${lines.map(t => `<div class="line"><div class="grow"><b>${esc(t)}</b></div></div>`).join('')}</div>
        <div class="stack"><button class="btn btn-primary full" id="confirmYes" data-a="confirmYes">Sí, así es</button>
        <button class="btn btn-ghost full" data-a="confirmNo">No, quiero cambiarlo</button></div>`;
    },
    learnerG: () => {
      const w = L.learnerWord(L.applyVariant(C.raw[P.id] || {}, (U().gates || {})[P.topic])) || ['cansado', 'cansada'];
      return `<div class="step">Cuéntame de ti</div><h2 class="q">¿Escribimos «${esc(w[0])}» o «${esc(w[1])}»?</h2>
        <p class="soft">En español esta palabra cambia según quién habla. Es solo para escribir bien tus frases; puedes cambiarlo después en «Sobre mí».</p>
        <div class="stack"><button class="opt" data-a="learnerG" data-v="he">«${esc(w[0])}»</button><button class="opt" data-a="learnerG" data-v="she">«${esc(w[1])}»</button>
        <button class="opt" data-a="learnerG" data-v="x">Prefiero no decir: escribe las dos</button></div>`;
    },
    hunt: () => {
      const user = U(), st = P.st;
      if (st.done) return `<div class="step">¿Te pasó?</div>${st.new ? App.msCard('caught_word') : '<div class="fb ok">Anotado. Cada palabra que reconoces afuera vale más que una clase.</div>'}${nextBtn()}`;
      st.sel = st.sel || [];
      return `<div class="step">¿Te pasó?</div><h2 class="q">¿Escuchaste alguna?</h2>
        <p class="soft">La clase pasada te pedí poner atención a estas palabras en inglés real: en una canción, un video, una serie. Toca las que escuchaste.</p>
        <div class="stack">${user.hunt.items.map((h, k) => `<button class="opt ${st.sel.includes(k) ? 'sel' : ''}" data-a="huntPick" data-v="${k}"><span><b>${esc(h.en)}</b><small>${esc(h.es)}</small></span></button>`).join('')}</div>
        <div class="stack" style="margin-top:1rem"><button class="btn btn-primary full" data-a="huntYes" ${st.sel.length ? '' : 'disabled'}>Sí, la escuché</button>${whyLine(st.sel.length ? '' : 'Para tocar «Sí, la escuché», primero toca las palabras que escuchaste.')}
        <button class="btn btn-ghost full" data-a="next">Todavía no</button></div>`;
    },
    intro: () => {
      const l = P.lesson, cp = l.kind === 'checkpoint', mins = l.light ? 'Unos tres minutos.' : l.built === 'repaso' ? 'Unos cinco minutos.' : cp ? 'Unos diez minutos.' : U().set.pace === 3 ? 'Unos seis minutos.' : 'Unos diez minutos.';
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
      <p class="soft">Empiezas este tema en la clase ${P.n}. Estas son las palabras de sus clases anteriores: tócalas para escucharlas.</p>
      <div class="card">${P.words0.map(w => `<div class="line">${App.playBtn(w.en, 'both')}<div><div class="en">${esc(w.en)}</div><div class="say">${esc(w.say)}</div><div class="es">${esc(w.es)}</div></div></div>`).join('')}</div>${nextBtn()}`,
    slot: s => {
      const slot = P.lesson.slots[s.s], tv = U().vals[P.topic] || {};
      const form = slotForm(slot, tv[slot.id], V().g), why = slotWhy(slot, P.st);
      return `<div class="step">Cuéntame de ti</div>${form}
        <p style="margin-top:1rem"><button class="btn btn-primary full" id="next" data-a="slotSave" ${why ? 'disabled' : ''}>Continuar</button></p>${whyLine(why)}`;
    },
    gender: () => {
      const name = (P.lesson.slots.find(x => x.type === 'name') || {}).id, who = name && (U().vals[P.topic] || {})[name];
      return `<div class="step">Cuéntame de ti</div><h2 class="q">¿Él o ella?</h2>${who ? `<p class="soft">Para hablar de ${esc(who)} en inglés necesito saberlo.</p>` : ''}
        <div class="opts2"><button class="opt" data-a="gender" data-v="he">Él</button><button class="opt" data-a="gender" data-v="she">Ella</button></div>`;
    },
    recall: s => {
      const p = s.cp ? P.items[s.r] : P.review[s.r], st = P.st, [k, of] = count('recall', s);
      return `${head('Recuerda', k, of)}<p class="soft">¿Cómo dices esto en inglés? Dilo en voz alta y después mira.</p><div class="cue">${esc(p.es)}</div>
        ${st.shown ? `<div class="card phrase"><div class="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div></div>
          <div class="opts2"><button class="btn btn-ghost" data-a="recallAns" data-v="0">Todavía no</button><button class="btn btn-primary" data-a="recallAns" data-v="1">Me acordé</button></div>`
        : '<button class="btn btn-dark full" data-a="reveal">Ver y escuchar</button>'}`;
    },
    try: s => {
      const p = phrase(s.p), st = P.st, [k, of] = count('try', s, s.ext);
      return `${head('Inténtalo primero', k, of)}<p class="soft">Antes de enseñártela: ¿sabes decir esto en inglés? Dilo en voz alta y después mira.</p><div class="cue">${esc(p.es)}</div>
        ${st.shown ? `<div class="card phrase"><div class="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div></div>
          <div class="opts2"><button class="btn btn-ghost" data-a="tryAns" data-v="0">Todavía no</button><button class="btn btn-primary" data-a="tryAns" data-v="1">Lo sabía</button></div>`
        : '<button class="btn btn-dark full" data-a="reveal">Ver la frase</button>'}`;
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
      // The first "j" (the English h) and the first "z" (the th of think) of the blue line are explained once.
      const sayOwn = L.slotsIn(item.en).reduce((t, id) => ((P.lesson.slots.find(x => x.id === id) || {}).type === 'name' ? t.split(vals.say[id] || '\u0000').join(' ') : t), p.say);
      const set = U().set;
      if (P.st.jn === undefined) { P.st.jn = !set.sj && /j/.test(sayOwn); P.st.zn = !set.sz && /z/.test(sayOwn); if (P.st.jn) set.sj = 1; if (P.st.zn) set.sz = 1; if (P.st.jn || P.st.zn) App.save(); }
      const notes = (P.st.jn ? '<p class="small soft" id="jHelp">La «j» de la línea azul es suave: como un soplo, sin raspar.</p>' : '')
        + (P.st.zn ? '<p class="small soft" id="zHelp">La «z» de la línea azul es la lengua entre los dientes, con aire, como una s con la punta de la lengua afuera.</p>' : '');
      return `${head('Escucha y repite', k, of)}
        <div class="pgrid${words.length ? '' : ' solo'}"><div class="pmain"><div class="card phrase">${esLine(p.es, P.st)}<div class="en">${esc(p.en)}</div><div class="saylab">Así suena:</div><div class="say">${esc(p.say)}</div>
        ${firstEver ? '<p class="small soft" id="sayHelp">La línea azul se lee como si fuera español. La parte en MAYÚSCULAS suena más fuerte.</p>' : ''}${notes}</div>
        ${noVoice(p.en) && !App.synth ? '<div class="fb soft" id="noSynth">Este navegador no puede leer en voz alta. Lee la línea azul: así suena.</div>' : audioRow(p.en, p.say)}
        <p class="soft" style="margin-top:1rem" id="sayInvite">Ahora dila tú en voz alta, como te salga. Lo importante es atreverse.</p>
        ${sayArea(L.phraseKeywords(item, vals))}</div>
        ${words.length ? `<div class="pwords"><div class="card" style="margin-top:1rem"><p class="small soft"><b>Palabras nuevas</b></p>${words.map(w => `<div class="line">${App.playBtn(w.en, 'slow')}<div><div class="en">${esc(w.en)}</div><div class="say">${esc(w.say)}</div><div class="es">${esc(w.es)}</div>${w.note_es ? `<div class="small soft">${esc(w.note_es)}</div>` : ''}</div></div>`).join('')}</div></div>` : ''}</div>`;
    },
    // "Fíjate" (js/app/notice.js): the point is shown in the learner's own phrase, never one of the two extra ones
    // before they are taught.
    tip: () => App.notice.tipHtml(tipModel(), P.st, { play: App.playBtn, next: nextBtn }),
    sound: () => App.notice.soundHtml(P.lesson.sound, { play: App.playBtn, next: nextBtn }),
    ex: s => {
      const e = P.lesson.exercises[s.e], item = P.lesson.phrases.find(x => x.id === e.phrase), vals = V(), p = L.fillItem(item, vals, P.lesson), st = P.st, [k, of] = count('ex', s, s.ext);
      const pool = () => { const taught = P.ext === true ? P.lesson.phrases : P.lesson.phrases.filter(x => P.core.includes(x.id)); return shuffle(taught.filter(x => x.id !== e.phrase)).slice(0, 2).map(x => L.fillItem(x, vals, P.lesson)); };
      const done = st.ok ? `<div class="fb ok">✓ Eso es. <b>${esc(p.en)}</b></div>${nextBtn()}` : st.miss ? '<div class="fb soft">Esa no es. Prueba con otra.</div>' : '';
      const opts = (list, big) => `<div class="stack">${list.map((o, i) => `<button class="opt ${st.ok && o.right ? 'ok' : ''} ${st.tried && st.tried.includes(i) ? 'no' : ''}" data-a="exPick" data-v="${i}" ${st.ok || (st.tried && st.tried.includes(i)) ? 'disabled' : ''} ${big ? 'style="font-size:1.1rem"' : ''}>${esc(o.text)}</button>`).join('')}</div>`;
      if (e.type === 'choose_meaning') {
        if (!st.opts) { st.opts = shuffle([{ text: p.es, right: true }].concat(pool().map(x => ({ text: x.es })))); st.auto = p.en; }
        return `${head('Practica', k, of)}<p class="soft">¿Qué significa?</p><div class="card phrase"><div class="en">${esc(p.en)}</div>${App.playBtn(p.en, 'normal')}</div>${opts(st.opts)}${done}`;
      }
      if (e.type === 'choose_phrase') {
        if (!st.opts) st.opts = shuffle([{ text: p.en, right: true }].concat(pool().map(x => ({ text: x.en }))));
        return `${head('Practica', k, of)}<p class="soft">¿Cómo se dice en inglés?</p><div class="cue">${esc(p.es)}</div>${opts(st.opts, true)}${done}`;
      }
      // A phrase said in its neutral words may not have the missing word: it is practised as «¿Cómo se dice?».
      if (e.type === 'fill_gap' && !L.gapSentence(item, e.gap, vals).includes('_____')) {
        if (!st.opts) st.opts = shuffle([{ text: p.en, right: true }].concat(pool().map(x => ({ text: x.en }))));
        return `${head('Practica', k, of)}<p class="soft">¿Cómo se dice en inglés?</p><div class="cue">${esc(p.es)}</div>${opts(st.opts, true)}${done}`;
      }
      if (e.type === 'fill_gap') {
        if (!st.opts) st.opts = shuffle(e.options.map(w => ({ text: w, right: w === e.gap })));
        return `${head('Practica', k, of)}<p class="soft">¿Qué palabra falta?</p><p class="center soft">${esc(p.es)}</p><div class="gapline">${esc(st.ok ? p.en : L.gapSentence(item, e.gap, vals))}</div>${opts(st.opts, true)}${done}`;
      }
      if (!st.pieces) {
        st.target = L.orderPieces(item, vals); st.built = [];
        let mix = shuffle(st.target.map((text, i) => ({ text, i })));
        if (st.target.length > 1 && mix.every((x, i) => x.i === i)) mix = mix.slice(1).concat(mix[0]);
        st.pieces = mix; st.used = [];
      }
      const full = st.built.length === st.target.length;
      return `${head('Practica', k, of)}<p class="soft">Toca las palabras en orden para armar la frase.</p><div class="cue" style="padding:.6rem">${esc(p.es)}</div>
        <div class="build" id="build">${st.built.map(t => `<span>${esc(t)}</span>`).join(' ')}</div>
        <div class="chips">${st.pieces.map((x, i) => `<button class="piece ${st.used.includes(i) ? 'used' : ''} ${st.hint && !st.used.includes(i) && x.text === st.target[st.built.length] ? 'hint' : ''}" data-a="exPiece" data-v="${i}">${esc(x.text)}</button>`).join('')}</div>
        ${full ? `<div class="fb ok">✓ Eso es. <b>${esc(p.en)}</b></div>${nextBtn()}` : st.miss ? '<div class="fb soft">Esa va después. Prueba con otra.</div>' : ''}`;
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
      st.auto = st.auto === undefined ? q.en : st.auto;
      return `${head('Conversa', k, of)}<p class="soft">Te hago una pregunta en inglés. Respóndela en voz alta con tu frase, como te salga.</p>
        <div class="card phrase"><div class="en">${esc(q.en)}</div><div class="say">${esc(q.say)}</div>${esLine(q.es, st)}
        <p>${App.synth || !noVoice(q.en) ? `<button class="btn btn-ghost btn-sm" data-a="play" data-t="${esc(q.en)}" data-m="both">${App.icon('volume-2')}Escuchar la pregunta</button>` : ''}</p></div>
        <p class="small soft" style="margin-bottom:0">Tu respuesta:</p><div class="cue" style="padding:.4rem">${esc(ans.es)}</div>
        ${st.help ? `<div class="card phrase"><div class="en">${esc(ans.en)}</div><div class="say">${esc(ans.say)}</div>${App.playBtn(ans.en, 'both')}</div>` : '<p class="center"><button class="link" data-a="help">Ver mi frase en inglés</button></p>'}
        ${sayArea(keywords)}`;
    },
    hear: () => window.YEHear.html(P.lesson.listen, P.st, { noVoice: noVoice(), canPlay: !!App.synth || !noVoice(), play: App.playBtn, next: nextBtn }),
    askBack: s => {
      const q = askOf(s), r = q.item.reply, st = P.st;
      return `<div class="step">Pregunta tú</div><h2 class="q">Ahora pregúntame tú</h2>
        <p class="soft">Hazme esta pregunta en inglés, en voz alta, como te salga. Después te respondo.</p><div class="cue">${esc(q.es)}</div>
        ${st.help || st.done ? `<div class="card phrase"><div class="en">${esc(q.en)}</div><div class="say">${esc(q.say)}</div>${App.playBtn(q.en, 'both')}</div>` : '<p class="center"><button class="link" data-a="help">Ver mi pregunta en inglés</button></p>'}
        ${st.done ? `<p class="small soft" style="margin-bottom:0">Te respondo:</p><div class="card phrase" id="reply"><div class="en">${esc(r.en)}</div><div class="say">${esc(r.say)}</div>${esLine(r.es, st)}${App.playBtn(r.en, 'both')}</div>${nextBtn()}`
        : saidBtn('Ya te lo pregunté', 'askDone')}`;
    },
    ext: () => {
      const five = U().set.pace === 5 || (U().extRun || 0) >= 2;   // someone who keeps asking for them gets "Sí" first; the exit stays
      return `<div class="step">Ya tienes lo principal</div><h2 class="q">¿Seguimos con dos frases más?</h2>
        <p class="soft">Tus tres frases de hoy ya están. Si quieres, hay dos más sobre lo mismo, unos cuatro minutos; si no, terminas aquí.</p>
        <div class="stack"><button class="btn ${five ? 'btn-primary' : 'btn-ghost'} full" data-a="ext" data-v="1">Sí, dos frases más</button>
        <button class="btn ${five ? 'btn-ghost' : 'btn-primary'} full" data-a="ext" data-v="0">Terminar aquí</button></div>`;
    },
    listenIntro: () => `<div class="step">Escucha</div><h2 class="q">Ahora, sin el español</h2>
      ${noVoice((P.items[0] || {}).en) ? '<p id="noVoice">Parece que tu teléfono no puede leer en voz alta ahora, así que vas a ver tus frases en inglés, una por una, sin el español. Después de cada una me dices si la entendiste.</p>'
      : '<p>Vas a oír tus frases en inglés, una por una, sin verlas escritas. Después de cada una me dices si la entendiste.</p>'}
      <p class="soft">No es una prueba: sirve para que tú veas cuánto entiendes ya de oído.</p>${nextBtn('Empezar')}`,
    listen: s => {
      const p = P.items[s.r], st = P.st, [k, of] = count('listen', s), nv = noVoice(p.en), written = nv || st.see;
      if (st.auto === undefined) st.auto = p.en;
      return `${head('Escucha', k, of)}<p class="soft">${nv ? 'Lee la frase. ¿La entendiste?' : 'Escucha la frase. ¿La entendiste?'}</p>
        ${App.synth || !nv ? `<div class="row"><button class="btn btn-dark grow" data-a="play" data-t="${esc(p.en)}" data-m="normal">${App.icon('volume-2')}Otra vez</button><button class="btn btn-ghost grow slow" data-a="play" data-t="${esc(p.en)}" data-m="slow">${App.icon('turtle')}Más lento</button></div>` : ''}
        ${st.ans == null && P.lesson.built === 'minuto' && P.lesson.unit >= YER.FROM_UNIT && YER.missedTwice(U(), p.key) ? `<div class="cue" id="listenEs" style="padding:.4rem">${esc(p.es)}</div>` : ''}
        ${st.ans != null ? '' : written ? `<div class="card phrase" id="listenText"><div class="en">${esc(p.en)}</div><div class="small soft">${nv ? 'Si tu teléfono no la lee en voz alta, léela tú.' : 'Aquí está escrita, sin el español.'}</div></div>`
        : '<p><button class="link small" data-a="listenSee">¿No suena? Ver la frase escrita</button></p>'}
        ${st.ans == null ? `<div class="opts2" style="margin-top:1.2rem"><button class="btn btn-ghost" data-a="listenAns" data-v="0">No la entendí</button><button class="btn btn-primary" data-a="listenAns" data-v="1">La entendí</button></div>`
        : `<div class="card phrase" style="margin-top:1rem"><div class="en">${esc(p.en)}</div><div class="es">${esc(p.es)}</div></div>
          <div class="fb ${st.ans ? 'ok' : 'soft'}">${st.ans ? '✓ Entendida sin ver el español.' : 'Va a volver en tu repaso de cada día.'}</div>${nextBtn()}`}`;
    },
    minute: () => `<div class="step">${P.lesson.built ? 'Tu minuto' : P.n === 12 ? 'Mi semana' : 'Yo en un minuto'}</div><h2 class="q">Ahora, todas seguidas</h2>
      <p class="soft">Di tus frases una tras otra, en voz alta, como si te presentaras a alguien. Sin apuro; puedes mirarlas.</p>
      <div class="card">${P.items.map(p => `<div class="line"><div><div class="en">${esc(p.en)}</div><div class="es">${esc(p.es)}</div></div></div>`).join('')}</div>${nextBtn('Listo, las dije')}`
  };
  A.huntPick = el => { const st = P.st, k = +el.dataset.v; st.sel = st.sel.includes(k) ? st.sel.filter(x => x !== k) : st.sel.concat(k); rerender(); };
  A.huntYes = () => {
    const st = P.st, words = st.sel.map(k => U().hunt.items[k].en).join(', ');
    st.new = App.recordMilestone('caught_word', 'Escuché: ' + words); st.done = true; rerender();
  };
  const tipModel = () => App.notice.tip(P.lesson.tip, P.lesson, V(), L, P.ext === true ? null : P.core);
  A.tipPick = el => { P.st.pick = +el.dataset.v; App.sayEn(tipModel().en, 'normal'); rerender(); const f = $('next'); if (f) f.focus({ preventScroll: true }); };
  A.reveal = () => { const s = P.screens[P.i]; P.st.shown = true; App.sayEn((s.t === 'try' ? phrase(s.p) : s.cp ? P.items[s.r] : P.review[s.r]).en, 'normal'); rerender(); };
  A.recallAns = el => {
    const s = P.screens[P.i], p = s.cp ? P.items[s.r] : P.review[s.r], hit = el.dataset.v === '1';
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
  };
  A.exPiece = el => {
    const st = P.st, i = +el.dataset.v;
    if (st.used.includes(i)) return;
    if (st.pieces[i].text === st.target[st.built.length]) {
      st.used.push(i); st.built.push(st.pieces[i].text); st.miss = false; st.wrong = 0; st.hint = false;
      if (st.built.length === st.target.length) App.sayEn(phrase(P.lesson.exercises[P.screens[P.i].e].phrase).en, 'normal');
    } else { st.miss = true; st.wrong = (st.wrong || 0) + 1; if (st.wrong >= 2) st.hint = true; }
    rerender();
  };
  A.help = () => { P.st.help = true; rerender(); };
  // The question the learner asks: the one of Tu repaso (P.back), or a phrase of this lesson that has a reply.
  const askOf = s => (s && s.p ? Object.assign(phrase(s.p), { item: P.lesson.phrases.find(x => x.id === s.p) }) : P.back);
  A.askDone = () => { P.st.done = true; App.sayEn(askOf(P.screens[P.i]).item.reply.en, 'normal'); rerender(); };
  A.hearPlay = el => { const set = U().set; const v = el.dataset.v === 'slow' ? 'slow' : 'normal'; App.say(window.YEHear.parts(P.lesson.listen, v === 'slow' ? set.slow : set.norm, v), { text: P.lesson.listen.title_es, mode: v }); };
  A.hearSee = () => { P.st.see = true; rerender(); };
  A.hearPick = el => { P.st.pick = +el.dataset.v; rerender(); };
  A.ext = el => { P.ext = el.dataset.v === '1'; advance(1); };
  A.listenSee = () => { P.st.see = true; rerender(); };
  A.listenAns = el => {
    const s = P.screens[P.i], p = P.items[s.r], user = U();
    P.st.ans = el.dataset.v === '1';
    if (P.st.ans) { P.cp.heard++; if (!user.hid.includes(p.key)) user.hid.push(p.key); }
    else YER.recall(user, p.key, false, App.today());
    App.save(); rerender();
  };

  views.lesson = () => {
    const s = P.screens[P.i], html = SCREEN[s.t](s), pct = Math.round(100 * P.i / P.screens.length);
    return `<div class="lcq"><div class="lhead"><button class="btn btn-ghost btn-sm" data-a="back" ${P.i ? '' : 'disabled'} aria-label="Atrás">${App.icon('arrow-left')}</button>
      <div class="lbar" role="progressbar" aria-label="Avance de la clase" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div><button class="btn btn-ghost btn-sm" data-a="quit">Salir</button></div></div><div id="screen" data-t="${s.t}">${html}</div>`;
  };
  // A question, or a phrase to recognise, is said once when its screen arrives. The next phrase's audio is fetched ahead.
  App.afterRender.push(() => {
    if (ui.view !== 'lesson' || !P) return;
    try { const n = P.screens[P.i + 1], t = !n ? '' : n.t === 'phrase' ? phrase(n.p).en : n.t === 'listen' ? P.items[n.r].en : ''; if (t) App.audioPreload([t]); } catch (e) {}
    if (!P.st.auto) return;
    const t = P.st.auto; P.st.auto = null; App.sayEn(t, 'normal');
  });
  // Leaving a phrase with its Spanish still hidden counts as understood without it (plan, section 9).
  A.next = () => {
    const s = P.screens[P.i], user = U();
    if (s.t === 'phrase' && user.set.es === 'tap' && !P.st.es) { const key = L.phraseKey(P.id, s.p); if (!user.hid.includes(key)) user.hid.push(key); }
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
    if (!c) { c = { lesson: l.id, date: day, t: l.title_es, n: taught, values }; user.classes.push(c); }
    else { c.values = values; c.n = Math.max(c.n || 0, taught); }
    if (built) Object.assign(c, { refs: l.review, qs: l.dialogue, ask: l.ask || null });   // it reads the same later
    const cpKey = built ? l.id : P.n, firstCp = cp && !user.cp[cpKey];
    if (cp) user.cp[cpKey] = { d: user.cp[cpKey] ? user.cp[cpKey].d : day, heard: P.cp.heard, of: P.cp.of || P.screens.filter(x => x.t === 'listen').length, recall: P.cp.recall };
    else {
      l.phrases.slice(0, taught).forEach(p => L.learn(user, L.phraseKey(l.id, p.id), day));
      if (isNew) {
        user.hunt = { l: l.id, items: l.hunt.map(h => ({ en: h.en, es: h.es, say: h.say })) };
        // The phrase to say to someone today: one with a name the learner gave ("Luna"), else the first.
        const named = l.phrases.slice(0, taught).find(p => L.slotsIn(p.en).some(k => (l.slots.find(x => x.id === k) || {}).type === 'name'));
        user.say = L.phraseKey(l.id, named ? named.id : 'p1');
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
    const steps = ['done'];
    if (cp && L.animalOfferDue(user, l.id)) steps.push('animal');
    else if (App.classInfo(ci).phrases.length && !c.note && !c.self) steps.push('tutor');
    App.go('class', { ci, fresh: true, pickSay: false, only: '', csteps: steps, cs: 0, tstep: '', animalPick: false });
  }

  /* ---------- The last screen of a class: "Ya puedes decir", the hunt, the spoken class, the recording ---------- */
  const WHEN = ['en la mañana', 'a mediodía', 'en la tarde', 'en la noche'];
  views.class = () => {
    const user = U(), ci = ui.ci, c = user.classes[ci], info = App.classInfo(ci), l = info.lesson, latest = ci === user.classes.length - 1;
    const back = '<p style="margin-top:1rem"><button class="btn btn-ghost full" data-a="home">Volver al inicio</button></p>';
    if (!l) return `<div class="card"><p class="soft">No pude abrir esta clase ahora. Revisa tu conexión.</p></div>${back}`;
    const cpc = l.kind === 'checkpoint';
    const sayKey = user.say && user.say.startsWith(l.id + '.') ? user.say : L.phraseKey(l.id, 'p1');
    const sayP = info.phrases.find(p => p.key === sayKey) || info.phrases[0];
    const tomorrow = L.addDays(App.today(), 1), chosen = user.when.startsWith(tomorrow + '|') ? user.when.split('|')[1] : '';
    const links = App.searchLinks();
    const cpResult = () => {
      const r = user.cp[info.built ? c.lesson : info.n] || { heard: 0, of: 0, recall: 0 }, weak = r.of && (r.heard < r.of * 2 / 3 || r.recall < r.of * 2 / 3);
      // Otra vuelta after a weak checkpoint: a session it reviewed, in another of the learner's topics. Never a gate.
      const have = new Set(user.classes.map(x => x.lesson)), again = [];
      const reviewed = info.built ? L.unitSteps(info.built.u).filter(x => x.n).map(x => x.n) : L.CHECKPOINTS[info.n] || [];
      // The end of a week names the next one (plan 3.5).
      const nextU = info.built && info.built.b === 'minuto' ? info.built.u + 1 : info.n === L.SESSIONS ? 3 : 0;
      const nextWeek = nextU && nextU <= L.LAST_UNIT ? `<p id="nextWeek">La próxima semana: «${esc(L.UNIT_NAMES[nextU - 1])}».</p>` : '';
      for (const k of reviewed) for (const id of L.ownTopics(user)) if (L.hasLesson(C.index, id, k) && !have.has(id + '-' + k) && again.length < 3) again.push({ topic: id, n: k });
      return `<div class="step">${esc(l.title_es)}</div>
        <div class="card" id="cpResult"><h3>${esc(App.cpLine(r) || 'Repaso terminado.')}</h3>
        <p>${r.of && r.recall >= r.of ? 'Y las dijiste todas de memoria.' : 'Las que no salieron de memoria o de oído vuelven en tu repaso de cada día.'}</p>${nextWeek}
        <div class="keepsake">${App.keepsake('checkpoint', info.n, 'Tu animal guarda un recuerdo de este repaso:')}</div></div>
        ${weak && ui.fresh && !(info.built && info.built.b === 'vuelta') ? `<div class="card warm"><h3>Si quieres, otra vuelta</h3><p>Antes de seguir puedes repetir una clase anterior${again.length ? ' con otro de tus temas' : ''} para reforzar. No es obligación: tu próxima clase está disponible igual.</p>
          ${again.length ? '<div class="stack">' + again.map(x => `<button class="btn btn-ghost full" data-a="start" data-v="${x.topic}-${x.n}"><span>${x.n <= L.SESSIONS ? `Clase ${x.n} · ${App.topicLabel(x.topic)}` : App.classTag(x.topic + '-' + x.n)}</span></button>`).join('') + '</div>' : '<p class="small soft">Las encuentras en «Mi avance», con el botón Repetir.</p>'}</div>` : ''}
        ${info.n === 6 && user.set.es === 'show' && ui.fresh ? `<div class="card" id="esOffer"><h3>¿Probamos con el español escondido?</h3><p class="soft">Desde ahora puedes ver primero la frase en inglés y mirar el español solo si lo necesitas, con un toque.</p>
          <div class="opts2"><button class="btn btn-ghost" data-a="esOffer" data-v="show">No, déjalo visible</button><button class="btn btn-primary" data-a="esOffer" data-v="tap">Sí, probemos</button></div></div>` : ''}
        <div class="card"><p class="small soft"><b>Tus frases</b></p>${info.phrases.map(p => App.line(p)).join('')}</div>`;
    };
    const sayCard = () => (latest && sayP && !cpc ? `<div class="card warm" id="sayToday"><h3>Dile una frase a alguien hoy</h3><p class="small soft">A alguien de tu casa, en un mensaje de voz, a quien quieras. Es el primer paso para que el inglés sea tuyo.</p>
        ${ui.pickSay ? `<div class="stack">${info.phrases.map(p => `<button class="opt ${p.key === sayKey ? 'sel' : ''}" data-a="sayPick" data-v="${esc(p.key)}">${esc(p.en)}</button>`).join('')}</div>`
        : `${App.line(sayP)}<p><button class="link small" data-a="sayOther">Elegir otra frase</button></p>`}</div>` : '');
    const huntCard = () => (l.hunt ? `<div class="card" id="huntCard"><h3>Esta semana, pon atención a estas palabras</h3>
        ${l.hunt.map(h => `<div class="line">${App.playBtn(h.en, 'both')}<div><div class="en">${esc(h.en)}</div><div class="say">${esc(h.say)}</div><div class="es">${esc(h.es)}${h.heard ? ' · solo para reconocerla, no tienes que decirla' : ''}</div></div></div>`).join('')}
        <p class="small soft">Aparecen en canciones, videos o series en inglés. Otro día te pregunto si escuchaste alguna.</p>
        ${links ? `<p class="small soft">Si quieres buscar, estos enlaces abren YouTube:</p><div class="chips">${links}</div>` : ''}</div>` : '');
    const whenCard = () => (latest && !cpc ? `<div class="card" id="whenCard"><h3>¿Mañana en qué momento?</h3><p class="small soft">Cinco minutos de inglés: tu repaso, una canción o un video. Si quieres, dime cuándo y te lo recuerdo aquí al entrar.</p>
        <div class="chips">${WHEN.map(w => `<button class="chip ${chosen === w ? 'sel' : ''}" data-a="when" data-v="${w}">${w[0].toUpperCase() + w.slice(1)}</button>`).join('')}</div>
        ${chosen ? `<p class="small">Listo: mañana ${esc(chosen)}.</p>` : ''}</div>` : '');
    const rec = (info.n === 1 || cpc) ? '<div id="recorder"></div>' : '';

    /* Just finished: one thing per screen, each with a way to go on. */
    if (ui.fresh && ui.csteps) {
      const step = ui.csteps[ui.cs] || 'done', lastStep = ui.cs >= ui.csteps.length - 1;
      const onward = label => `<p style="margin-top:1rem"><button class="btn btn-primary full" id="cnext" data-a="cnext">${label || (lastStep ? 'Listo, volver al inicio' : 'Continuar')}</button></p>`;
      const said = ui.flash ? `<div class="notice">${esc(ui.flash)}</div>` : '';
      if (step === 'done') return `<div id="cdone"><div class="card quiet center"><div class="person big" aria-hidden="true"><img src="assets/people/explica.svg" alt="" width="160" height="192"></div><h2 class="q">¡Clase terminada, ${esc(user.name)}!</h2></div>
        ${cpc ? cpResult() : `<div class="step">Ya puedes decir</div><div class="card" id="mine">${info.phrases.map(p => App.line(p)).join('')}</div>`}${onward()}</div>`;
      if (step === 'tutor') return said + App.tutorFlow(ci) + (lastStep && (c.note || c.self) ? '' : '');
      if (step === 'animal') return said + App.animalOffer();
      if (step === 'door') return `${said}<div id="cdoor"><div class="step">Para tus próximas clases</div><h2 class="q">¿Cuál es tu punto de partida?</h2>
        <p class="soft">No es una prueba y no hay respuesta mala. Sirve para ajustar el ritmo; puedes cambiarlo cuando quieras en «Sobre mí».</p>
        <div class="stack">${L.DOORS.map(d => `<button class="opt" data-a="cDoor" data-v="${d.id}"><span class="e">${App.icon(d.icon)}</span><span>${d.label}</span></button>`).join('')}</div>
        <p><button class="link" data-a="cnext">Prefiero no decir ahora</button></p></div>`;
      return `${said}<div id="cnextStep"><div class="step">Hasta mañana</div><h2 class="q">Lo que más ayuda es un poco cada día</h2>
        ${whenCard()}${sayCard()}${huntCard()}${onward('Listo, volver al inicio')}</div>`;
    }
    /* Opened from the home screen to see how the spoken class goes: only that. */
    if (ui.only === 'tutor' && latest) return `${App.tutorFlow(ci)}${back}`;
    /* Opened later from the logbook: the whole class on one page. */
    const hello = `<p class="small soft">${App.classTag(c.lesson)} · ${L.niceDay(c.date)}</p>`;
    const tutor = !latest || !info.phrases.length ? '' : c.note || c.self || c.w ? App.tutorFlow(ci)
      : `<div class="card dark"><h3>${App.icon('messages-square')} Si quieres, practícala conversando</h3><p class="soft">Con un profesor automático, por voz, en otra aplicación (ChatGPT). Es opcional.</p><button class="btn btn-primary full" data-a="openTutor" data-v="${ci}">Ver cómo es</button></div>`;
    if (cpc) return `${hello}${cpResult()}${tutor}${rec}${back}`;
    return `${hello}<div class="step">Ya puedes decir</div>
      <div class="card" id="mine">${info.phrases.map(p => App.line(p)).join('')}</div>
      ${sayCard()}${huntCard()}${whenCard()}${tutor}${rec}${back}`;
  };
  // The last screens of a class: forward, and back with the phone's button.
  A.cnext = msg => {
    ui.flash = typeof msg === 'string' ? msg : ''; ui.tstep = '';
    if (!ui.csteps || ui.cs >= ui.csteps.length - 1) return App.goHome(ui.flash ? { flash: esc(ui.flash) } : undefined);
    ui.cs++; App.render();
  };
  A.classBack = () => {
    if (ui.fresh && ui.csteps && ui.csteps[ui.cs] === 'tutor' && ui.tstep === 'steps' && !U().set.gpt) { ui.tstep = ''; return App.render(); }
    if (ui.fresh && ui.csteps && ui.cs > 0) { ui.cs--; ui.flash = ''; ui.tstep = ''; return App.render(); }
    if (!ui.fresh && ui.only === 'tutor' && ui.tstep === 'steps' && !U().set.gpt) { ui.tstep = ''; return App.render(); }
    App.go('hoy');
  };
  A.cDoor = el => { const user = U(), d = L.doorDefaults(el.dataset.v); user.door = el.dataset.v; user.set.try = d.try; user.set.pace = d.pace; App.save(); A.cnext(); };
  A.sayOther = () => { ui.pickSay = true; rerender(); };
  A.sayPick = el => { U().say = el.dataset.v; ui.pickSay = false; App.save(); rerender(); };
  A.when = el => { U().when = L.addDays(App.today(), 1) + '|' + el.dataset.v; App.save(); rerender(); };
  A.esOffer = el => { U().set.es = el.dataset.v; App.save(); $('esOffer').outerHTML = `<div class="fb ok">${el.dataset.v === 'tap' ? 'Listo. Si quieres volver atrás, está en «Sobre mí».' : 'Listo, queda visible.'}</div>`; };

  /* ---------- Recordings: on this device only, never uploaded, never scored (plan, section 9) ---------- */
  const canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder && window.indexedDB);
  const db = () => new Promise((res, rej) => {
    const r = indexedDB.open('ye-recordings', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('takes', { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  const store = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction('takes', mode), q = fn(tx.objectStore('takes')); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }); };
  let recorder = null, takeUrls = [];
  async function takesHtml() {
    let takes = [];
    try { takes = (await store('readonly', s => s.getAll())) || []; } catch (e) {}
    takeUrls.forEach(u => URL.revokeObjectURL(u)); takeUrls = [];
    return takes.map(t => { const u = URL.createObjectURL(t.blob); takeUrls.push(u); return `<div class="line"><div class="grow"><div class="small soft">${esc(t.label)} · ${esc(t.when)}</div><audio controls preload="none" src="${u}"></audio></div></div>`; }).join('');
  }
  async function drawRecorder() {
    const box = $('recorder') || $('takes');
    if (!box || !canRecord) return;
    const user = U(), first = user.classes.findIndex(c => L.lessonParts(c.lesson).n === 1);
    const three = first >= 0 ? App.classInfo(first).phrases.slice(0, 3) : [];
    const list = await takesHtml();
    if (box.id === 'takes') { box.innerHTML = list ? `<div class="card"><h3>Tus grabaciones</h3><p class="small soft">Están solo en este teléfono.</p>${list}</div>` : ''; return; }
    if (!three.length) return;
    box.innerHTML = `<div class="card" id="recCard"><h3>Grábate, si quieres</h3>
      <p class="small soft">Di estas tres frases y guarda la grabación. Queda solo en este teléfono: nadie más la escucha y nadie le pone nota. En unas semanas vas a poder oír la diferencia.</p>
      ${three.map(p => `<div class="line"><div><div class="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div></div></div>`).join('')}
      <p><button class="btn ${recorder ? 'btn-primary live' : 'btn-dark'} full" data-a="rec">${recorder ? App.icon('square') + 'Detener y guardar' : App.icon('circle') + 'Grabar'}</button></p>
      ${ui.recMsg ? `<div class="fb soft">${ui.recMsg}</div>` : ''}${list}</div>`;
  }
  A.rec = async () => {
    if (recorder) { recorder.stop(); return; }
    ui.recMsg = '';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), chunks = [];
      const r = recorder = new MediaRecorder(stream);
      const where = L.classWhere(U().classes[ui.ci].lesson), label = where[0].toUpperCase() + where.slice(1);
      r.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      r.onstop = async () => {
        stream.getTracks().forEach(t => t.stop()); recorder = null;
        const d = new Date();
        try { await store('readwrite', s => s.add({ label, when: L.niceDay(L.dayStr(d)) + ', ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), blob: new Blob(chunks, { type: r.mimeType || 'audio/webm' }) })); }
        catch (e) { ui.recMsg = 'No pude guardar la grabación en este teléfono.'; }
        drawRecorder();
      };
      r.start();
    } catch (e) { recorder = null; ui.recMsg = 'No pude usar el micrófono. Revisa el permiso en tu teléfono.'; }
    drawRecorder();
  };
  App.afterRender.push(() => { if (ui.view === 'class' || ui.view === 'avance') drawRecorder(); });

  App.boot();
})();
