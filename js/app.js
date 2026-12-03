/* Ya Entendí, the page: sign-in and storage, first run, home, "Mis frases", progress, settings and the spoken
   class with ChatGPT. The lesson player is js/player.js; everything without the DOM is js/logic.js.
   Behaviour comes from docs/content-plan.md and docs/content-spec.md; choices of ours are in docs/page-v2-notes.md. */
(() => {
  'use strict';
  const L = window.YE;
  /* The owner's way into a week without walking there (docs/course-plan.md, "Reading a week before it is written
     at scale"): ?semana=3&tema=soccer opens week 3 for a sample learner, in guest mode, kept apart from any real
     profile on this device (its own storage keys). &clase=4 starts at the fourth class of the week; &nuevo=1
     starts the sample again. Nothing changes for learners: without the parameters the page is as before. */
  const SAMPLE_WEEK = (() => {
    try {
      const q = new URLSearchParams(location.search), u = +q.get('semana'), tema = q.get('tema') || '';
      if (!(u >= 3 && u <= L.LAST_UNIT) || !/^[a-z][a-z-]{1,30}$/.test(tema)) return null;
      return { u, tema, clase: Math.max(1, Math.min(6, Math.floor(+q.get('clase')) || 1)), nuevo: q.has('nuevo') };
    } catch (e) { return null; }
  })();
  const GKEY = SAMPLE_WEEK ? 'ye-sample-' + SAMPLE_WEEK.tema : 'roe-guest-v1';   // the guest profile; version 1 used the same key, so its profiles are converted
  const LKEY = SAMPLE_WEEK ? 'ye-sample-lesson-' + SAMPLE_WEEK.tema : 'ye-lesson';      // where a lesson in progress stopped, on this device only
  const SKEY = 'ye-setup';       // the answers of a first run that is not finished, on this device only
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const readLocal = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const writeLocal = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const today = () => window.YE_NOW || L.dayStr(new Date());   // YE_NOW: a fixed day, for tests

  let user = null, account = null, GUEST = false, moveLocal = false;
  const C = { cat: null, interests: null, handoff: null, index: null, lessons: {}, raw: {} };
  const ui = { view: 'boot', google: false };
  const A = {}, I = {}, views = {}, afterRender = [];

  /* ---------- Storage: the browser for a guest, the server for an account ---------- */
  const api = (path, method, body) => fetch(path, { method: method || 'GET', credentials: 'same-origin', keepalive: method === 'PUT',
    headers: body === undefined ? { 'x-roe': '1' } : { 'x-roe': '1', 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body) });
  let saveTimer = null;
  async function pushProfile() {
    saveTimer = null;
    let ok = false;
    try { ok = (await api('/api/profile', 'PUT', user)).ok; } catch (e) {}
    if (ok && moveLocal) { writeLocal(GKEY, null); moveLocal = false; }
    const b = $('saveWarn'); if (b) b.classList.toggle('hidden', ok);
  }
  function save() {
    if (!user) return;
    L.fitProfile(user);
    if (GUEST) { writeLocal(GKEY, user); return; }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(pushProfile, 400);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && saveTimer) { clearTimeout(saveTimer); pushProfile(); } });

  /* ---------- Content: static files under content/ ---------- */
  async function getJSON(path) {
    const r = await fetch(path, { credentials: 'omit' });
    if (!r.ok) throw new Error(path + ': ' + r.status);
    return r.json();
  }
  // content/generated/catalogue.json: topics written for a learner's interest (docs/lesson-generator.md). Optional:
  // without it the page is the same as before.
  const genCatalogue = () => fetch('content/generated/catalogue.json', { credentials: 'omit', cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : null)).catch(() => null);
  async function loadContent() {
    let gen;
    [C.cat, C.interests, C.handoff, C.index, gen] = await Promise.all(
      ['catalogue', 'interests', 'handoff', 'index'].map(f => getJSON('content/' + f + '.json')).concat(genCatalogue()));
    try { L.mergeGenerated(C.cat, C.index, gen); } catch (e) {}
  }
  // A lesson, or null when it is not written yet or cannot be read. The page never fails on a missing lesson.
  // C.raw holds the files; C.lessons holds them written for this learner ("[cansado/a]" as "cansada").
  const learnerG = () => (user ? user.set.g : '');
  const variantOf = lesson => (user && lesson ? (user.gates || {})[lesson.topic] : null);   // the learner's answer to the topic's gate
  const forMe = lesson => L.lessonFor(lesson, learnerG(), variantOf(lesson));
  const relearn = () => { for (const id of Object.keys(C.raw)) C.lessons[id] = forMe(C.raw[id]); };
  async function getLesson(id) {
    if (id in C.lessons) return C.lessons[id];
    if (L.builtOf(id)) return (C.lessons[id] = await builtLesson(id));
    const { topic, n } = L.lessonParts(id);
    let lesson = null;
    if (L.hasLesson(C.index, topic, n)) {
      const t = L.topicById(C.cat, topic), dir = t && t.generated ? t.path : 'content/lessons/';
      try { lesson = await getJSON(dir + id + '.json'); } catch (e) { return null; }   // maybe offline: try again later
      if (!lesson || lesson.format !== 2 || lesson.id !== id) lesson = null;
    }
    C.raw[id] = lesson;
    return (C.lessons[id] = forMe(lesson));
  }
  const preload = ids => Promise.all([...new Set(ids)].map(getLesson));
  // A class that can be started: a written lesson, or a class the page builds (Tu repaso, Tu minuto).
  const exists = id => !!L.builtOf(id) || L.hasLesson(C.index, L.lessonParts(id).topic, L.lessonParts(id).n);
  /* ---------- Tu repaso and Tu minuto (docs/course-plan.md, 3.1 and 5: E3, E4) ----------
     Built by the page from the learner's own phrases, as a checkpoint: review lists {lesson, phrase}, dialogue
     {lesson, question}; a review also has 'ask', one question of the week the learner asks, with its reply. What a
     finished one used is kept in its class entry (refs, qs, ask), so it reads the same later. */
  const BUILT_TEXT = {
    repaso: ['Tu repaso', 'Seis frases tuyas de memoria, cuatro escuchadas sin el español, tres preguntas para responder y una para hacer tú. Nada nuevo.'],
    minuto: ['Tu minuto', 'Tu semana en un minuto: doce frases tuyas de memoria, escucharlas sin el español, cinco preguntas y todas seguidas, como si te presentaras.']
  };
  const refOf = (f, part) => (part === 'dialogue' ? { lesson: f.src.id, question: f.item.id } : { lesson: f.src.id, phrase: f.item.id });
  async function builtLesson(id, fresh) {
    const b = L.builtOf(id), c = !fresh && user.classes.find(x => x.lesson === id);
    await preload(user.classes.map(x => x.lesson).filter(x => !L.builtOf(x)));
    const out = { format: 2, id, topic: '', lesson: 0, kind: 'checkpoint', level: 'a0', built: b.b, unit: b.u,
      title_es: BUILT_TEXT[b.b][0], goal_es: BUILT_TEXT[b.b][1], review: [], dialogue: [], ask: null };
    if (c && Array.isArray(c.refs)) return Object.assign(out, { review: c.refs, dialogue: c.qs || [], ask: c.ask || null });
    if (b.b === 'repaso') {
      const seen = new Set();
      for (const key of L.repasoKeys(user, today())) {
        const f = phraseByKey(key);
        if (f && !seen.has(f.key) && out.review.length < 6) { seen.add(f.key); out.review.push(refOf(f, 'phrases')); }
      }
      out.dialogue = uniqueRefs(L.unitQuestions(user, b.u), 'dialogue').slice(0, 3).map(f => refOf(f, 'dialogue'));
      // One question of the week the learner asks, the newest that has a reply.
      for (const k of L.unitClasses(user, b.u).reverse()) {
        const l = C.lessons[k.lesson], p = l && l.phrases.slice(0, k.n || 5).filter(x => x.reply && /\?$/.test(x.en)).pop();
        if (p) { out.ask = { lesson: l.id, phrase: p.id }; break; }
      }
    } else {
      out.review = uniqueRefs(L.minutoRefs(user, b.u), 'phrases').slice(0, 12).map(f => refOf(f, 'phrases'));
      out.dialogue = uniqueRefs(L.unitQuestions(user, b.u), 'dialogue').slice(0, 5).map(f => refOf(f, 'dialogue'));
    }
    return out;
  }
  // "Fútbol · semana 3, clase 1", "Semana 3 · Tu repaso", "Fútbol · clase 2": where a class sits, for the screens.
  function classTag(id) {
    const w = L.whereOf(id), p = L.lessonParts(id);
    if (w.b) return `<span>Semana ${w.u} · ${w.b === 'repaso' ? 'Tu repaso' : 'Tu minuto'}</span>`;
    return `${topicLabel(p.topic)} · ${L.classWhere(id)}`;
  }
  const topic = id => L.topicById(C.cat, id) || { id, name_es: id, emoji: '', sessions: 0, search_en: [] };
  const interestRow = () => (C.interests.rows.find(r => r.id === user.interests[0]) || null);
  // An emoji is decoration: a screen reader reads only the name (tester round 2).
  const emo = e => (e ? `<span aria-hidden="true">${e}</span> ` : '');
  const topicName = id => (id === 'my-interest' ? 'Lo mío' : topic(id).name_es);
  function topicLabel(id) {
    const t = topic(id), row = id === 'my-interest' && user ? interestRow() : null;
    return `<span>${emo(t.emoji)}${t.name_es}${row ? ': ' + row.name_es : ''}</span>`;
  }
  const hasAny = id => ((C.index.lessons || {})[id] || []).length > 0;
  const Vfor = lesson => L.valuesFor(lesson, user.vals[lesson.topic], { name: user.name, row: lesson.topic === 'my-interest' ? interestRow() : null });

  /* ---------- Speech: synthesis for the model, recognition that never grades ---------- */
  const synth = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window ? window.speechSynthesis : null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  if (synth) { try { synth.getVoices(); } catch (e) {} }
  function voiceFor(prefixes) {
    let voices = [];
    try { voices = synth.getVoices() || []; } catch (e) {}
    for (const p of prefixes) {
      const v = voices.find(x => String(x.lang).replace('_', '-').toLowerCase().startsWith(p));
      if (v) return v;
    }
    return null;
  }
  let sayToken = 0;
  // parts: [{text, lang: 'en' | 'es', rate, pause}] said one after another.
  function say(parts) {
    if (!synth) return;
    const token = ++sayToken;
    try { if (synth.speaking || synth.pending) synth.cancel(); } catch (e) {}   // a cancel right before speak drops it on some phones
    let i = 0;
    const next = () => {
      if (token !== sayToken || i >= parts.length) return;
      const p = parts[i++], u = new SpeechSynthesisUtterance(p.text);
      const v = p.lang === 'es' ? voiceFor(['es-cl', 'es-mx', 'es-us', 'es-419', 'es']) : voiceFor(['en-us', 'en']);
      if (v) u.voice = v;
      u.lang = v ? v.lang : p.lang === 'es' ? 'es-MX' : 'en-US';
      u.rate = p.rate || 1;
      let ended = false;
      const end = () => { if (ended) return; ended = true; clearTimeout(guard); setTimeout(next, p.pause || 0); };
      const guard = setTimeout(end, 6000 + p.text.length * 200);   // some browsers never report the end
      u.onend = end; u.onerror = end;
      try { synth.speak(u); } catch (e) { end(); }
    };
    next();
  }
  // mode: 'both' (slow, a second and a half, normal: spec 2.5), 'slow', 'normal', 'read' (a Spanish voice reads the respelling: spec 3.4)
  function sayEn(text, mode) {
    const s = user ? user.set : L.doorDefaults('');
    if (mode === 'read') return say([{ text: L.sayForSpanishVoice(text), lang: 'es', rate: 0.85 }]);
    if (mode === 'slow') return say([{ text, lang: 'en', rate: s.slow }]);
    if (mode === 'normal') return say([{ text, lang: 'en', rate: s.norm }]);
    say([{ text, lang: 'en', rate: s.slow, pause: 1500 }, { text, lang: 'en', rate: s.norm }]);
  }
  let rec = null;
  function stopListening() { if (rec) { try { rec.abort(); } catch (e) {} rec = null; } }
  function listen(lang, onText, onFail) {
    if (!SR) { onFail('unsupported'); return; }
    stopListening();
    sayToken++; if (synth) { try { synth.cancel(); } catch (e) {} }
    let settled = false;
    const r = rec = new SR();
    r.lang = lang; r.interimResults = false; r.maxAlternatives = 1;
    let why = '';   // 'unsupported' when this browser or phone cannot listen here at all
    const fail = () => { if (settled) return; settled = true; if (rec === r) rec = null; onFail(why); };
    r.onresult = e => { if (settled) return; settled = true; if (rec === r) rec = null; onText(String(e.results[0][0].transcript || '')); };
    r.onerror = e => { if (e && /not-allowed|service-not-allowed|audio-capture|network|language-not-supported/.test(e.error || '')) why = 'unsupported'; };
    r.onend = fail;
    setTimeout(() => { if (!settled) { try { r.stop(); } catch (e) {} setTimeout(fail, 1500); } }, 9000);
    try { r.start(); } catch (e) { why = 'unsupported'; fail(); }
  }
  function copyText(text) {
    let ok = false;
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      ok = document.execCommand('copy'); ta.remove();
    } catch (e) {}
    try { if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {}); } catch (e) {}
    return ok;
  }

  /* ---------- Rendering ---------- */
  const NAV = [['hoy', '☀️', 'Hoy'], ['frases', '💬', 'Mis frases'], ['avance', '🌱', 'Mi avance'], ['yo', '🙂', 'Sobre mí']];
  function render(keepScroll) {
    const y = window.scrollY, act = document.activeElement, v0 = $('view');
    // A tap that only changes this screen keeps the keyboard where it was (tester round 2): on the same control, on
    // «Continuar» when it has just appeared, on the control's first sibling when it left, else on the heading.
    const was = keepScroll && act && act !== document.body && v0.contains(act) ? { a: act.dataset.a || '', v: act.dataset.v || '', id: act.id || '' } : null;
    const nextOn = !!v0.querySelector('#next:not([disabled]), #cnext');
    $('view').innerHTML = (views[ui.view] || (() => ''))();
    const tabs = user && NAV.some(n => n[0] === ui.view);
    $('nav').classList.toggle('hidden', !tabs);
    if (tabs) $('nav').innerHTML = NAV.map(([k, e, n]) => `<button data-a="tab" data-v="${k}" class="${k === ui.view ? 'on' : ''}"><span>${e}</span>${n}</button>`).join('');
    $('topRight').innerHTML = user && !GUEST ? '<span class="badge demo hidden" id="saveWarn">No se pudo guardar. Revisa tu conexión.</span>' : '';
    document.documentElement.className = 'big' + ((user ? user.set.big : 0) || 0);
    document.body.classList.toggle('flow', ['onb', 'lesson', 'class', 'gate'].includes(ui.view));   // less on the screen while something is being done
    window.scrollTo(0, keepScroll ? y : 0);
    screenA11y(!keepScroll);
    if (was) keepFocus(was, nextOn);
    if (ui.view === 'onb') obSave();
    afterRender.forEach(f => f());
    arm();
  }
  /* Every screen has one h1 (its question, its step or its greeting), English is marked as English, and on a new
     screen the focus goes to that heading, so a keyboard or a screen reader starts at the top of what changed. */
  function screenA11y(moveFocus) {
    const v = $('view');
    let h = v.querySelector('h1');
    if (!h) {
      const old = v.querySelector('h2.q') || v.querySelector('.step') || v.querySelector('h2, h3');
      if (old) {
        h = document.createElement('h1');
        for (const a of old.attributes) h.setAttribute(a.name, a.value);
        h.innerHTML = old.innerHTML;
        old.replaceWith(h);
      }
    }
    v.querySelectorAll('.en, .gapline, .piece, .build, [data-en]').forEach(e => { if (!e.lang) e.lang = 'en'; });
    v.querySelectorAll('button[data-a]').forEach(b => { if (TOGGLES.has(b.dataset.a)) b.setAttribute('aria-pressed', b.classList.contains('sel') ? 'true' : 'false'); });
    if (moveFocus && h && ui.view !== 'boot') { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) {} }
  }
  const TOGGLES = new Set(['obToggle', 'topicToggle', 'slotPick', 'slotOther', 'huntPick', 'setDoor', 'setWhen', 'when', 'sayPick', 'gateAns',
    'setPace', 'setSpeed', 'setBig', 'setMode', 'setTry', 'setEs', 'setG', 'setUsted']);
  function keepFocus(was, nextOn) {
    const v = $('view'), on = e => e && !e.disabled && e.offsetParent !== null;
    const same = [...v.querySelectorAll('[data-a]')].filter(e => e.dataset.a === was.a);
    const next = $('next') || $('cnext');
    const el = (!nextOn && on(next) && next) || (was.id && on($(was.id)) && $(was.id)) || same.find(e => (e.dataset.v || '') === was.v && on(e)) || same.find(on) || v.querySelector('h1');
    if (el) { if (el.tagName === 'H1') el.setAttribute('tabindex', '-1'); try { el.focus({ preventScroll: true }); } catch (e) {} }
  }
  function go(view, extra) { stopListening(); sayToken++; if (synth) { try { synth.cancel(); } catch (e) {} } Object.assign(ui, { flash: '', noted: null }, extra || {}, { view }); render(); }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]');
    if (!el || el.disabled) return;
    const f = A[el.dataset.a];
    if (f) f(el, e);
  });
  // Enter in a one-line field does what its «Continuar» does (tester round 2).
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing || !e.target.matches || !e.target.matches('#view input.field')) return;
    const b = e.target.id === 'obName' ? $('obNext') : e.target.id === 'slotIn' ? $('next') : null;
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
  });
  document.addEventListener('input', e => { const el = e.target.closest('[data-i]'); if (el && I[el.dataset.i]) I[el.dataset.i](el); });
  A.tab = el => go(el.dataset.v);
  A.play = el => sayEn(el.dataset.t, el.dataset.m || 'both');
  // Home, with the next class already read, so its card shows the class's own title at once.
  async function goHome(extra) {
    const plan = L.planNext(user, C.cat, C.index);
    try { await Promise.race([preload(plan.n ? plan.skins.concat(plan.fallback || []).map(id => id + '-' + plan.n) : []), new Promise(ok => setTimeout(ok, 2500))]); } catch (e) {}
    go('hoy', extra);
  }
  A.home = () => goHome();
  const playBtn = (text, mode, label) => `<button class="play" data-a="play" data-t="${esc(text)}" data-m="${mode || 'both'}" aria-label="Escuchar">${label || '🔊'}</button>`;
  // A phrase in the order the spec asks for: Spanish, English, respelling.
  const line = (p, mode) => `<div class="line">${playBtn(p.en, mode)}<div><div class="es">${esc(p.es)}</div><div class="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div></div></div>`;
  const DAY2 = ['do', 'lu', 'ma', 'mi', 'ju', 'vi', 'sá'], DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const weekStrip = () => `<div class="week" aria-label="Tus días con inglés">${L.weekDays(user, today()).map(x =>
    `<span class="${x.on ? 'on' : ''} ${x.d === today() ? 'today' : ''}" title="${x.d === today() ? 'hoy' : DAYS[L.parseDay(x.d).getDay()]}${x.on ? ': con inglés' : ''}">${x.d === today() ? 'hoy' : DAY2[L.parseDay(x.d).getDay()]}</span>`).join('')}</div>`;

  /* ---------- The phone's back button ----------
     It never leaves the site in the middle of something: it means "the screen before". One extra history entry is
     kept while the learner is anywhere but the first screen (the landing or "Hoy"); taking it back runs goBack and
     the entry is put again. On the first screen there is no extra entry, so back leaves as on any site. */
  const isRoot = () => ['landing', 'hoy', 'boot', 'error'].includes(ui.view);
  let armed = false, ignorePop = 0;
  function arm() {
    if (isRoot()) { if (armed) { armed = false; ignorePop++; try { history.back(); } catch (e) { ignorePop--; } } return; }
    if (!armed && !ignorePop) { try { history.pushState({ ye: 1 }, ''); armed = true; } catch (e) {} }
  }
  function goBack() {
    const v = ui.view;
    if (v === 'onb') return A.obBack();
    if (v === 'lesson') return A.lessonBack();
    if (v === 'class') return A.classBack();
    if (v === 'gate') return ui.gate.route ? A.gateBack() : go(ui.gate.id ? 'hoy' : 'yo');
    if (v === 'recuerdos' || v === 'animal') return go(ui.memBack || 'yo');
    if (v === 'topics' || v === 'editslot') return go('yo');
    if (!isRoot()) return go(user ? 'hoy' : 'landing');
  }
  window.addEventListener('popstate', () => {
    if (ignorePop) { ignorePop--; arm(); return; }
    armed = false;
    goBack();
    arm();
  });

  /* ---------- Landing ---------- */
  views.landing = () => `
    <section class="hero">
      <span class="badge">Gratis · sin anuncios · hablas desde el primer día</span>
      <h1>Clases de inglés que tratan <em>de ti</em>.</h1>
      <p class="lead">Nos cuentas qué te gusta y tus clases se arman con eso: frases cortas y verdaderas sobre ti.</p>
      <button class="btn btn-primary full" data-a="guest">Empezar ahora, sin cuenta</button>
      <p class="small soft">${ui.loginError ? 'No pudimos iniciar tu sesión. Inténtalo de nuevo.' : 'Es gratis. No pide tarjeta. Tu avance queda guardado en este teléfono o computador.'}</p>
      ${ui.google ? '<p><button class="btn btn-ghost full" data-a="login">Continuar con Google</button></p><p class="small soft">Con una cuenta, tu avance te sigue en cualquier teléfono o computador.</p>' : ''}
      <p class="small soft" style="margin-top:1.2rem"><b>Así funciona</b>, en medio minuto:</p>
      <div class="intro-slot" id="introSlot"></div>
    </section>
    <div class="card stack">
      <div class="feat"><div class="ico" aria-hidden="true">🎯</div><div><b>Se trata de ti</b><div class="soft">Cada frase habla de ti: tu equipo, tu trabajo, tu gente.</div></div></div>
      <div class="feat"><div class="ico" aria-hidden="true">🎤</div><div><b>Hablas en cada clase</b><div class="soft">Escuchas cada frase lento y normal, y la repites en voz alta. Nadie te pone nota.</div></div></div>
      <div class="feat"><div class="ico" aria-hidden="true">🗣️</div><div><b>Si quieres, practicas conversando</b><div class="soft">Al terminar puedes repetir tus frases por voz con un profesor automático, en una aplicación de otra empresa (ChatGPT). Es opcional: aquí te explicamos cómo.</div></div></div>
    </div>
    <p><button class="btn btn-primary full" data-a="guest">Empezar ahora, sin cuenta</button></p>`;
  /* The intro animation (intro/intro.js and intro.css, from the video/intro branch): only on this screen, and
     fetched after the page is up, so it never delays it. Its place is kept free meanwhile; if anything fails,
     the sample phrase takes it. */
  const INTRO_FALLBACK = '<div class="card phrase" aria-hidden="true"><div class="es">Mi equipo favorito es Ferrari.</div><div class="en">My favorite team is Ferrari.</div><div class="say">mai FEI-vrit tiim is fe-RA-ri</div></div>';
  let introFiles = null, intro = null;
  const loadIntro = () => introFiles || (introFiles = new Promise((ok, no) => {
    const css = document.createElement('link'), js = document.createElement('script');
    let n = 0;
    css.rel = 'stylesheet'; css.href = 'intro/intro.css'; js.src = 'intro/intro.js'; js.async = true;
    css.onload = js.onload = () => { if (++n === 2) ok(); };
    css.onerror = js.onerror = no;
    document.head.append(css, js);
    setTimeout(no, 15000);
  }));
  afterRender.push(() => {
    if (intro) { try { intro.destroy(); } catch (e) {} intro = null; }
    if (!$('introSlot')) return;
    const fallback = () => { const s = $('introSlot'); if (s && !intro) { s.classList.add('plain'); s.innerHTML = INTRO_FALLBACK; } };
    loadIntro().then(() => {
      const s = $('introSlot');
      if (!s || intro) return;
      try { intro = window.YaEntendiIntro.mount(s); } catch (e) { intro = null; fallback(); }
    }, fallback);
  });
  A.login = () => { if (ui.google) location.href = '/auth/google/start'; else A.guest(); };
  A.guest = () => { GUEST = true; startOnboarding(null, readLocal(SKEY)); };

  /* ---------- First run: the name, "cuéntame de ti", the topics; then straight into the first class ----------
     Everything else is asked when it is first needed: the sound when the first phrase is about to play, the
     microphone when the learner first chooses it, "cansado o cansada" before the first phrase that needs it, the
     animal, the starting point and the hour for tomorrow when the first class is done. The answers are kept on
     the phone as they are given (SKEY), so a reload or the back button never loses them. */
  let ob = null;
  const obSteps = () => (ob.v1 ? ['v1'] : []).concat(['name', 'about', 'topics']);
  const obSave = () => { if (ob) writeLocal(SKEY, { step: ob.step, v1: ob.v1, name: ob.name, door: ob.door, about: ob.about, topics: ob.topics, interests: ob.interests,
    unmatched: ob.unmatched, picker: ob.picker, matchedFor: ob.matchedFor, petPick: ob.petPick }); };
  function startOnboarding(from, saved) {
    ob = { step: 0, v1: !!from, name: from ? from.name : (account && account.display_name) || '', door: from ? from.door : '',
      about: from ? from.about : '', topics: [], interests: [], unmatched: false, picker: false, matchedFor: null };
    if (saved && typeof saved === 'object' && typeof saved.name === 'string') {   // a first run that was left half-way
      for (const k of ['name', 'about', 'door']) if (typeof saved[k] === 'string') ob[k] = saved[k];
      for (const k of ['topics', 'interests']) if (Array.isArray(saved[k])) ob[k] = saved[k].filter(x => typeof x === 'string');
      ob.v1 = ob.v1 || !!saved.v1; ob.unmatched = !!saved.unmatched; ob.picker = !!saved.picker; ob.petPick = !!saved.petPick; ob.matchedFor = typeof saved.matchedFor === 'string' ? saved.matchedFor : null;
      ob.step = Math.max(0, Math.min(obSteps().length - 1, saved.step | 0));
      while (ob.step > 0 && !obOkAt(ob.step - 1)) ob.step--;
    }
    go('onb');
  }
  const obOkAt = i => ({ name: ob.name.trim().length > 0, about: ob.about.trim().length >= 3 || ob.picker,
    topics: ob.topics.length + ob.interests.length > 0 })[obSteps()[i]] !== false;
  const obOk = () => obOkAt(ob.step);
  // Why «Continuar» is off, in one line next to it (tester round 2).
  const OB_WHY = { name: 'Para seguir, escribe tu nombre.', about: 'Para seguir, escribe algo de ti o toca «Prefiero elegir de una lista».', topics: 'Para empezar, toca al menos un tema.' };
  const obWhy = () => (obOk() ? '' : OB_WHY[obSteps()[ob.step]] || '');
  const showWhy = (b, why) => { if (b) b.disabled = !!why; const w = $('offWhy'); if (w) { w.textContent = why; w.hidden = !why; } };
  const SAMPLE = { en: 'Hello. This is your English class.', es: 'Hola. Esta es tu clase de inglés.', say: 'je-LOU dis is ior IN-glish klas' };
  const topicChips = (sel, act) => ['hobby', 'life', 'job'].map(kind => `
    <p class="small soft" style="margin:.8rem 0 .3rem"><b>${{ hobby: 'Lo que te gusta', life: 'Tu vida', job: 'Tu trabajo' }[kind]}</b></p>
    <div class="chips">${C.cat.topics.filter(t => t.kind === kind && (!t.generated || sel.includes(t.id))).map(t => `<button class="chip ${sel.includes(t.id) ? 'sel' : ''}" data-a="${act}" data-v="${t.id}"><span>${sel.includes(t.id) ? '<span aria-hidden="true">✓</span> ' : emo(t.emoji)}${esc(t.name_es)}${hasAny(t.id) ? '' : ' <span class="tag">pronto</span>'}</span></button>`).join('')}</div>`).join('');
  // The class a first run goes into: the first of the learner's topics that has its first lesson.
  const firstTopic = () => ob.topics.find(id => L.hasLesson(C.index, id, 1)) || (ob.interests.length && L.hasLesson(C.index, 'my-interest', 1) ? 'my-interest' : '');
  const OB = {
    v1: () => `<h2 class="q">Actualizamos Ya Entendí</h2>
      <div class="notice">Las clases cambiaron por completo: ahora son más simples, tratan de tus temas y empiezan desde la clase 1. Por eso tu avance anterior no se pudo conservar. Guardamos tu nombre y lo que nos contaste de ti.</div>
      <p class="soft">Son dos preguntas y empiezas tu primera clase.</p>`,
    name: () => `<h2 class="q">¿Cómo te llamas?</h2><p class="soft">Así te vamos a saludar.</p>
      <input class="field" id="obName" data-i="obName" aria-label="Tu nombre" placeholder="Tu nombre" maxlength="30" value="${esc(ob.name)}" autocomplete="given-name">`,
    about: () => `<h2 class="q">Cuéntame qué te gusta, ${esc(ob.name.trim())}</h2><p class="soft">En español, como le contarías a un amigo: qué te gusta, a qué te dedicas, qué ves o escuchas. De aquí salen tus clases.</p>
      <textarea class="field" id="obAbout" data-i="obAbout" aria-label="Lo que te gusta, en español" maxlength="600" placeholder="Por ejemplo: Me gusta el fútbol, soy del Colo y trabajo en una panadería.">${esc(ob.about)}</textarea>
      <p class="small soft">Con unas pocas palabras basta: «Continuar» se activa cuando escribes algo.</p>
      ${SR ? `<p><button class="btn btn-ghost btn-sm ${ob.dict ? 'live' : ''}" data-a="obDictate">${ob.dict ? '🎤 Escuchando…' : '🎤 Mejor lo cuento hablando'}</button></p>` : ''}
      <p><button class="link" data-a="obPick">Prefiero elegir de una lista</button></p>`,
    topics: () => {
      const rows = ob.interests.map(id => C.interests.rows.find(r => r.id === id)).filter(Boolean);
      const chosen = ob.topics.map(id => `<button class="chip on" data-a="obDrop" data-v="${id}" aria-label="Quitar ${esc(topic(id).name_es)}"><span>${topicLabelPlain(id)}${hasAny(id) ? '' : ' <span class="tag">pronto</span>'} <span aria-hidden="true">✕</span></span></button>`)
        .concat(rows.map(r => `<button class="chip on" data-a="obDropRow" data-v="${r.id}" aria-label="Quitar ${esc(r.name_es)}"><span><span aria-hidden="true">⭐</span> ${esc(r.name_es)}${hasAny('my-interest') ? '' : ' <span class="tag">pronto</span>'} <span aria-hidden="true">✕</span></span></button>`)).join('');
      const pronto = ob.topics.some(id => !hasAny(id)) || (rows.length && !hasAny('my-interest'));
      const first = firstTopic(), several = ob.topics.length + rows.length > 1;
      return `${ob.unmatched ? '<h2 class="q">Elige tus temas</h2><p>Todavía no tengo clases sobre eso. Elige lo que más se parezca a ti:</p>'
        : chosen ? '<h2 class="q">Tus clases van a tratar de:</h2>' : '<h2 class="q">Elige tus temas</h2><p class="soft">Toca los que más se parezcan a ti. Puedes elegir varios.</p>'}
        ${chosen ? `<div class="chips">${chosen}</div><p class="small soft">Toca un tema para quitarlo.</p>` : ''}
        ${rows.map(r => `<div class="notice small">Todavía no tengo clases hechas a mano sobre ${esc(r.name_es)}. Tengo tres clases generales que hablan de eso, y después seguimos con tu día a día.</div>`).join('')}
        ${pronto ? '<div class="notice small">Los temas marcados «pronto» todavía se están escribiendo. Mientras llegan, tus clases usan otro de tus temas.</div>' : ''}
        ${chosen ? `<div class="card warm" id="firstClass"><p><b>Tu primera clase dura unos seis minutos.</b> Todo se dice en voz alta, a tu ritmo, y nadie te pone nota.</p>
          ${several && first ? `<p class="small soft">Empezamos con ${first === 'my-interest' ? '⭐ ' + esc(rows[0].name_es) : topicLabelPlain(first)}. Los otros temas vienen después.</p>` : ''}</div>` : ''}
        ${ob.picker ? topicChips(ob.topics, 'obToggle') : '<p><button class="btn btn-ghost btn-sm" data-a="obPicker">Elegir otros temas</button></p>'}`;
    }
  };
  const topicLabelPlain = id => `<span>${emo(topic(id).emoji)}${esc(topic(id).name_es)}</span>`;
  views.onb = () => {
    if (!ob) return '';
    const steps = obSteps(), s = steps[ob.step], last = ob.step === steps.length - 1;
    return `<div class="dots">${steps.map((_, i) => `<i class="${i <= ob.step ? 'on' : ''}"></i>`).join('')}</div>${OB[s]()}
      <div class="nav-row"><button class="btn btn-ghost" data-a="obBack">Atrás</button>
      <button class="btn btn-primary grow" id="obNext" data-a="obNext" ${obOk() ? '' : 'disabled'}>${last ? 'Empezar mi primera clase' : 'Continuar'}</button></div>
      <p class="small soft why" id="offWhy" ${obWhy() ? '' : 'hidden'}>${esc(obWhy())}</p>`;
  };
  function obMatch() {
    if (ob.matchedFor === ob.about) return;
    // A pet the learner speaks of in the past ("tuve una perra… murió") is never a topic (tester round 2).
    // A pet the learner speaks of in the past ("tuve una perra… murió") is never a topic; liking those animals
    // ("me gustan los gatos") leads to the generic topic about them, as the pets gate's "Tuve uno" does.
    const gone = L.petGone({ about: ob.about, gates: {} }), all = L.matchTopics(ob.about, C.cat);
    const t = all.filter(id => id !== 'pets' || !gone), liked = gone && all.includes('pets') ? L.likedAnimals(ob.about) : '';
    const r = (liked ? [liked] : []).concat(L.matchInterests(ob.about, C.interests).filter(row => !t.some(id => topic(id).row === row) && row !== liked));   // a topic written for the row wins
    ob.topics = t.slice(0, 5); ob.interests = r.slice(0, 1);
    ob.unmatched = ob.about.trim().length > 0 && !t.length && !r.length;   // spec 7.2: kept for the owner
    ob.picker = !t.length && !r.length; ob.matchedFor = ob.about;
  }
  I.obName = el => { ob.name = el.value; showWhy($('obNext'), obWhy()); obSave(); };
  I.obAbout = el => { ob.about = el.value; showWhy($('obNext'), obWhy()); obSave(); };
  A.obBack = () => {
    if (!ob) return;
    if (ob.step === 0) { if (account || ob.v1) return; obSave(); GUEST = false; ob = null; go('landing'); } else { ob.step--; go('onb'); }
  };
  let finishing = false;
  A.obNext = () => {
    if (!ob || !obOk() || finishing) return;
    const steps = obSteps();
    if (ob.step === steps.length - 1) return obFinish();
    ob.step++;
    if (steps[ob.step] === 'topics') obMatch();
    go('onb');
  };
  A.obDictate = () => {
    ob.dict = true; render(true);
    listen('es-CL', t => { if (!ob) return; ob.dict = false; ob.about = (ob.about.trim() ? ob.about.trim() + ' ' : '') + t; render(true); }, () => { if (ob) { ob.dict = false; render(true); } });
  };
  A.obPick = () => { ob.about = ob.about.trim(); ob.step++; obMatch(); ob.unmatched = false; ob.picker = true; go('onb'); };
  A.obPicker = () => { ob.picker = true; render(true); };
  A.obDrop = el => { ob.topics = ob.topics.filter(x => x !== el.dataset.v); if (!ob.topics.length && !ob.interests.length) ob.picker = true; render(true); };
  A.obDropRow = el => { ob.interests = ob.interests.filter(x => x !== el.dataset.v); if (!ob.topics.length && !ob.interests.length) ob.picker = true; render(true); };
  A.obToggle = el => { const id = el.dataset.v; ob.topics = ob.topics.includes(id) ? ob.topics.filter(x => x !== id) : ob.topics.concat(id); if (id === 'pets') ob.petPick = ob.topics.includes(id); render(true); };
  async function obFinish() {
    finishing = true;
    const p = L.newProfile(), first = firstTopic();
    p.name = L.cleanValue(ob.name, 30); p.door = ob.door; p.about = ob.about.trim().slice(0, 600); p.unmatched = ob.unmatched;
    p.topics = ob.topics.slice(); p.interests = ob.interests.slice(); p.petPick = ob.petPick && p.topics.includes('pets') ? 1 : 0;
    p.set = L.doorDefaults(ob.door);
    user = p; ob = null; writeLocal(SKEY, null); relearn(); save();
    try {
      if (first) { ui.firstRun = true; await A.start({ dataset: { v: first + '-1' } }); }   // straight into the first class
      else await startApp();
    } finally { finishing = false; }
  }

  /* ---------- Classes done: what was said, what the tutor said ---------- */
  // A reference {lesson, phrase} or {lesson, question}, as the learner has it: from the class they did for that
  // session, whatever its topic (spec 4.2, "Review entry"). null when they have nothing for it.
  function resolveRef(ref, part) {
    const want = L.lessonParts(ref.lesson);
    const c = user.classes.find(x => x.lesson === ref.lesson) || user.classes.find(x => L.lessonParts(x.lesson).n === want.n);
    const src = c && C.lessons[c.lesson];
    if (!src || src.kind !== 'lesson') return null;
    const id = part === 'dialogue' ? ref.question : ref.phrase;
    const item = (src[part] || []).find(x => x.id === id);
    if (!item) return null;
    const answer = part === 'dialogue' ? src.phrases.find(p => p.id === item.answer) : item;
    if (!answer || +answer.id.slice(1) > (c.n || 5)) return null;   // only phrases the learner was taught
    const V = Vfor(src), f = L.fillItem(item, V, src);
    if (!f.ok) return null;
    f.key = L.phraseKey(src.id, answer.id); f.src = src; f.item = item;
    if (part === 'dialogue') { f.answer = L.fillItem(answer, V, src); f.keywords = (item.keywords || []).concat(L.phraseKeywords(answer, V)); if (!f.answer.ok) return null; }
    return f;
  }
  const phraseByKey = key => { const i = key.lastIndexOf('.'); return resolveRef({ lesson: key.slice(0, i), phrase: key.slice(i + 1) }, 'phrases'); };
  function uniqueRefs(refs, part) {
    const seen = new Set(), out = [];
    for (const r of refs) { const f = resolveRef(r, part); if (f && !seen.has(f.key + f.id)) { seen.add(f.key + f.id); out.push(f); } }
    return out;
  }
  // The phrases of a class, in the order they are numbered in the hand-off and in the tutor's note.
  function classInfo(ci) {
    const c = user.classes[ci], lesson = C.lessons[c.lesson] || null, parts = L.lessonParts(c.lesson), built = L.builtOf(c.lesson);
    let phrases = [], answers = [];
    if (lesson && lesson.kind === 'checkpoint') {
      phrases = uniqueRefs(lesson.review, 'phrases').slice(0, C.handoff.limits.checkpoint_phrases);
      const ask = lesson.ask && resolveRef(lesson.ask, 'phrases');
      if (ask && ask.item.reply) answers = [`${ask.en} → ${ask.item.reply.en}`];
    } else if (lesson) {
      const V = Vfor(lesson);
      phrases = lesson.phrases.slice(0, c.n || 5).map(p => Object.assign(L.fillItem(p, V, lesson), { key: L.phraseKey(lesson.id, p.id), reply: p.reply })).filter(p => p.ok);
      answers = phrases.filter(p => p.reply).map(p => `${p.en} → ${p.reply.en}`);   // from unit 3: what the tutor may answer
    }
    const where = L.classWhere(c.lesson), title = c.t || (lesson ? lesson.title_es : '');
    const label = built ? where[0].toUpperCase() + where.slice(1) : `${topicName(parts.topic)}, ${where}: ${title}`;
    return { c, lesson, topic: parts.topic, n: parts.n, built, phrases, answers, label };
  }
  // Numbers the note or the two taps marked for review, as phrases of that class.
  function markedForReview(ci) {
    const c = user.classes[ci], sent = classInfo(ci).phrases;
    const nums = c.note ? c.note.review : c.self && c.self.hard ? [c.self.hard] : [];
    return { sent, marked: nums.map(k => sent[k - 1]).filter(Boolean) };
  }
  // What the tutor is told about the learner besides their own words: how to address them, who is "ella".
  function tutorFacts() {
    const out = [];
    // Only what the learner said: their own answer to «solo» or «sola», never a guess from the name.
    if (user.set.g === 'she') out.push('Háblame en femenino.');
    if (user.set.g === 'he') out.push('Háblame en masculino.');
    // Only what the learner chose: nothing is preselected (tester round 2).
    if (user.set.usted === 1) out.push('Trátame de usted.');
    if (user.set.usted === 0) out.push('Trátame de tú.');
    for (const tid of Object.keys(user.vals)) for (const key of Object.keys(user.vals[tid])) {
      const who = key.startsWith('pron:') ? user.vals[tid][key.slice(5)] : '';
      if (who) out.push(`Cuando hables de ${who}, di «${user.vals[tid][key] === 'she' ? 'ella' : 'él'}».`);
    }
    return out;
  }
  const pairOf = p => `${p.en} = ${p.es}`;   // a phrase as the hand-off carries it: with its meaning
  function buildFor(ci) {
    const info = classInfo(ci), opt = { week: L.weekLine(user, today()), about: user.about, facts: tutorFacts(), answers: info.answers };
    if (ci > 0) {
      const prev = user.classes[ci - 1], m = markedForReview(ci - 1);
      opt.last = { title: prev.t || '' };
      if (prev.note && prev.note.ok.length + prev.note.review.length > 0) {
        opt.last.ok = prev.note.ok.length; opt.last.total = prev.note.ok.length + prev.note.review.length; opt.last.comment = prev.note.comment;
      } else if (prev.self) { opt.last.how = prev.self.how; opt.last.hard = m.marked[0] ? m.marked[0].en : null; }
      opt.review = m.marked.concat(m.sent.filter(p => !m.marked.includes(p))).map(pairOf);
    }
    const template = info.lesson && info.lesson.kind === 'checkpoint' ? 'checkpoint' : C.handoff.levels[user.door] || 'beginner';
    return L.buildHandoff(C.handoff, template, info.phrases.map(pairOf), user.name, info.label, opt);
  }
  // One line about a class with the tutor, for the logbook. Never a count: nobody grades the learner.
  const HOW_YOU = { bien: 'Te fue bien.', 'mas-o-menos': 'Te fue más o menos.', dificil: 'Te costó, y es normal.' };
  function noteLine(c) {
    if (c.note) return c.note.review.length ? 'Algunas frases vuelven en tu próximo repaso.' : c.note.ok.length ? 'Tu profe te entendió las frases que vieron.' : 'No alcanzaron a ver las frases esta vez.';
    if (c.self) return HOW_YOU[c.self.how] || '';
    return '';
  }
  /* ---------- The companion animal and its keepsakes (plan, section 10; docs/avatars.md) ----------
     An item is a keepsake of something the learner lived, shown with what it remembers. Nothing is announced
     before it happens, nothing is locked or counted, and no animal appears inside a lesson. */
  const AV = 'assets/avatars/';
  const myAnimal = () => (user && user.avatar && L.animalById(user.avatar.b)) || null;
  // The picture: same-size layers, with one label for all of them. only: the animal with a single keepsake.
  function avatarPic(base, cls, only, forUser) {
    const u = forUser === null ? null : user;
    return `<span class="av ${cls || ''}" role="img" aria-label="${esc(L.avatarLabel(u, base, only))}">${L.avatarLayers(u, base, only).map(f => `<img src="${AV}${f}" alt="" width="240" height="240" decoding="async">`).join('')}</span>`;
  }
  const animalGrid = (act, cur) => `<div class="animals">${L.animalsFor(user).map(a => `<button class="animal ${cur === a.id ? 'sel' : ''}" data-a="${act}" data-v="${a.id}" aria-pressed="${cur === a.id}">
    ${avatarPic(a.id, '', null, null)}<span>${cur === a.id ? '✓ ' : ''}${esc(a.name)}</span></button>`).join('')}</div>`;
  const evOf = (kind, value) => (kind === 'milestone' ? 'ms:' + value : kind === 'checkpoint' ? 'cp:' + value : kind === 'chatgpt_note' ? 'tutor' : '');
  // Something a keepsake remembers has just happened: the animal puts it on. Nothing is said here.
  function gained(kind, value) {
    const k = L.KEEPSAKES.find(x => x.ev === evOf(kind, value));
    if (k && myAnimal()) user.avatar.w[k.slot] = k.item;
  }
  // The keepsake of something lived, as a quiet line the learner can tap to see the memory. '' when there is none.
  function keepsake(kind, value, lead) {
    const a = myAnimal(), ev = evOf(kind, value), k = a && L.KEEPSAKES.find(x => x.ev === ev);
    if (!k || !L.livedAt(user, ev)) return '';
    return `${lead ? `<p class="small soft kp-lead">${esc(lead)}</p>` : ''}<button class="kp" data-a="mem" data-v="${ev}">${avatarPic(a.id, 'sm', k)}<span><b>${esc(k.name)}</b><small>${esc(k.mem)}</small></span></button>`;
  }
  A.mem = el => go('recuerdos', { mem: el.dataset.v || '', memBack: NAV.some(n => n[0] === ui.view) ? ui.view : ui.memBack || 'hoy' });
  A.memOpen = el => { ui.mem = ui.mem === el.dataset.v ? '' : el.dataset.v; render(true); };
  A.memWear = el => {
    const k = L.KEEPSAKES.find(x => x.ev === el.dataset.v);
    if (!k || !myAnimal()) return;
    user.avatar.w[k.slot] = L.wornItems(user)[k.slot] === k.item ? '' : k.item;
    save(); render(true);
  };
  views.recuerdos = () => {
    const a = myAnimal(), back = `<p style="margin-top:1rem"><button class="btn btn-ghost full" data-a="tab" data-v="${ui.memBack || 'hoy'}">Volver</button></p>`;
    if (!a) return `<h2 class="q">Mi animal</h2><div class="card"><p class="soft">No tienes un animal elegido.</p><button class="btn btn-ghost full" data-a="animalEdit">Elegir un animal</button></div>${back}`;
    const has = L.keepsakesOf(user).reverse(), worn = L.wornItems(user);
    return `<h2 class="q">Mi animal</h2>
      <div class="card center">${avatarPic(a.id, 'big')}<p><b>${esc(a.name)}</b></p>
        ${has.length ? '<p class="small soft">Lo que lleva son recuerdos de cosas que ya viviste con tu inglés.</p>' : ''}</div>
      ${has.length ? `<div class="card" id="memories"><h3>Sus recuerdos</h3><p class="small soft">Toca uno para ver de qué es.</p>
        ${has.map(k => { const open = ui.mem === k.ev, on = worn[k.slot] === k.item; return `<div class="mem ${open ? 'open' : ''}">
          <button class="kp" data-a="memOpen" data-v="${k.ev}" aria-expanded="${open}">${avatarPic(a.id, 'sm', k)}<span><b>${esc(k.name)}</b><small>${esc(k.mem)}</small></span></button>
          ${open ? `<div class="mem-more"><p>Fue el ${L.niceDay(k.d)}.${k.w ? ` Anotaste: «${esc(k.w)}»` : ''}</p>
            <p class="small soft">${on ? 'Tu animal lleva puesto este recuerdo.' : 'Tu animal no lleva puesto este recuerdo.'}</p>
            <button class="btn btn-ghost btn-sm" data-a="memWear" data-v="${k.ev}">${on ? 'Quitárselo' : 'Ponérselo'}</button></div>` : ''}</div>`; }).join('')}</div>` : ''}
      <p><button class="btn btn-ghost full" data-a="animalEdit">Cambiar de animal</button></p>${back}`;
  };
  /* Choosing the animal: once in the first run, once on the home screen for a profile from before the animals,
     and under "Sobre mí" whenever the learner wants. Always skippable. */
  const ANIMAL_ASK = '<p class="soft">Va contigo en esta página. Con el tiempo guarda recuerdos de lo que vas viviendo en inglés.</p>';
  function setAnimal(id) {
    user.avatar = { b: L.animalById(id) ? id : '', w: (user.avatar && user.avatar.w) || {} };
    save();
  }
  views.animal = () => `<h2 class="q">Elige un animal que te acompañe</h2>${ANIMAL_ASK}${animalGrid('animalSet', user.avatar ? user.avatar.b : '')}
    <div class="stack" id="noAnimal" style="margin-top:1rem"><p class="small soft">Es opcional. Si prefieres no elegir:</p>
      <button class="opt" data-a="animalNo" data-v="none">No tengo mascota</button><button class="opt" data-a="animalNo" data-v="gone">Mi mascota ya no está</button></div>
    <div class="nav-row"><button class="btn btn-ghost" data-a="tab" data-v="${ui.memBack || 'yo'}">Volver</button>
    ${myAnimal() ? '<button class="link" data-a="animalSet" data-v="">Prefiero no tener animal</button>' : ''}</div>`;
  A.animalEdit = () => go('animal', { memBack: NAV.some(n => n[0] === ui.view) ? ui.view : ui.memBack || 'yo' });
  A.animalSet = el => { setAnimal(el.dataset.v); go(ui.memBack || 'yo'); };
  A.animalHome = el => { setAnimal(el.dataset.v); render(true); };
  // No companion; a pet that is gone is never a topic, a class or a suggestion again (tester round 2).
  A.animalNo = el => { if (el.dataset.v === 'gone') user.lost = 1; setAnimal(''); go(ui.memBack || 'yo'); };
  /* Offered once, quietly, on home on a day after the first class (never inside a class's last screens).
     "Ahora no" ends it; it stays under "Sobre mí". */
  function animalCard() {
    if (user.avatar || L.lostAnimal(user) || !user.classes.some(c => c.date < today())) return '';
    return `<div class="card quiet" id="animalCard"><p class="small"><b>Si quieres, un animal puede acompañarte en esta página.</b> Guarda recuerdos de lo que vas viviendo en inglés.</p>
      <div class="opts2"><button class="btn btn-ghost btn-sm" data-a="animalHome" data-v="">Ahora no</button><button class="btn btn-ghost btn-sm" data-a="animalEdit">Ver los animales</button></div></div>`;
  }

  /* ---------- The spoken class with ChatGPT: always optional, explained before anything is opened ----------
     tutorFlow is the whole of it, one state at a time: what ChatGPT is and what it needs; the steps and the
     button; after the button, "¿Cómo te fue?" in two taps (bringing the tutor's summary is the second, optional
     way); and what was recorded. "Hoy prefiero seguir solo aquí" ends it with the class complete. */
  const ICON_SEND = '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#17203a"/><path d="M12 17V8M8 11.5 12 7.5l4 4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_VOICE = '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#17203a"/><path d="M7.5 10.5v3M10.5 8v8M13.5 9.5v5M16.5 11v2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
  const tutorSteps = (ci, h) => `<ol class="steps">
      <li>Toca el botón «Abrir mi clase en ChatGPT», abajo. Se abre <b>otra ventana</b> con ChatGPT. ${h.fits ? 'Tu clase ya va escrita en el cuadro donde se escriben los mensajes.' : 'Tu clase queda copiada en tu teléfono: mantén el dedo apretado sobre el cuadro donde se escriben los mensajes hasta que aparezca la palabra «Pegar», y tócala.'}</li>
      <li>Si ChatGPT te pide una cuenta, puedes pedirle ayuda a alguien de tu casa, o saltarte este paso. Con la cuenta lista, vuelve aquí y toca el botón otra vez.</li>
      <li>Toca la flecha que apunta hacia arriba${ICON_SEND}, a la derecha del cuadro, para <b>enviar</b> el texto. ChatGPT contesta por escrito: «Listo, ${esc(user.name)}…».</li>
      <li>Toca el botón de <b>voz</b>${ICON_VOICE}, al lado del cuadro: es redondo y tiene unas rayitas, como ondas de sonido. Di: <b>«hola profe»</b>. Tu profe te contesta hablando, en español.</li>
      <li>Cuando quieras terminar, di: <b>«quiero terminar»</b>.</li>
      <li>Para volver, toca el botón de atrás de tu teléfono o abre de nuevo esta página. Aquí te preguntamos cómo te fue: son dos toques.</li></ol>
    <p class="small soft">Los botones de ChatGPT pueden verse un poco distintos en tu teléfono.</p>`;
  const phraseList = ps => ps.map(p => `<b>${esc(p.en.replace(/[.]$/, ''))}</b>`).join(', ');
  function handoffCard(ci) { return tutorFlow(ci); }
  function tutorFlow(ci) {
    const c = user.classes[ci], info = classInfo(ci);
    if (!c || !info.phrases.length) return '';
    const closing = ui.view === 'class' && ui.fresh;   // inside the last screens of a class: "Continuar" goes on
    if (c.note || c.self) {
      const hard = c.self && c.self.hard && info.phrases[c.self.hard - 1];
      const at = k => c.note[k].map(n => info.phrases[n - 1]).filter(Boolean);
      return `<div class="card quiet" id="handoffDone"><h3>Tu clase con tu profe</h3>
        ${c.note ? `<p>Guardé el resumen de tu profe.</p>
          ${at('ok').length ? `<p>Estas ya te salen: ${phraseList(at('ok'))}.</p>` : ''}
          ${at('review').length ? `<p>Estas vuelven en tu próximo repaso: ${phraseList(at('review'))}.</p>` : ''}
          ${!at('ok').length && !at('review').length ? '<p>No alcanzaron a ver las frases esta vez.</p>' : ''}
          ${c.note.comment ? `<p>«${esc(c.note.comment)}»</p>` : ''}`
        : `<p>Anotado. ${esc(noteLine(c))}</p>${hard ? `<p class="small">La que más te costó: <b>${esc(hard.en.replace(/[.]$/, ''))}</b>. Vuelve en tu próximo repaso.</p>` : ''}`}
        ${user.classes.findIndex(x => x.note || x.self) === ci ? `<div class="keepsake">${keepsake('chatgpt_note', null, 'Tu animal guarda un recuerdo de esta clase:')}</div>` : ''}</div>
        ${closing ? '<p><button class="btn btn-primary full" id="cnext" data-a="cnext">Continuar</button></p>' : ''}`;
    }
    const h = buildFor(ci), url = h.fits ? C.handoff.url + encodeURIComponent(h.text) : C.handoff.url.split('?')[0];
    const solo = `<button class="btn btn-ghost full" id="tutorSolo" data-a="tutorSolo" data-ci="${ci}">Hoy prefiero seguir solo aquí</button>`;
    if (c.w) {
      const two = ui.two && ui.two.ci === ci ? ui.two : null, sr = C.handoff.self_report;
      return `<div class="card" id="handoffWait"><h3>🗣️ Tu clase con tu profe</h3>
        ${two && two.how ? `<p><b>${esc(sr.ask_hard)}</b></p><div class="stack">${info.phrases.map((p, i) => `<button class="opt" data-a="twoHard" data-v="${i + 1}">${esc(p.en)}</button>`).join('')}
            <button class="opt" data-a="twoHard" data-v="0">${esc(sr.hard_none)}</button></div>`
        : `<p><b>${esc(sr.ask_how)}</b></p><p class="small soft">Cuando termines de hablar con tu profe, cuéntame aquí. No es una nota: es para saber qué repasar.</p>
          <div class="stack">${sr.how.map(x => `<button class="opt" data-a="twoHow" data-ci="${ci}" data-v="${x.id}">${esc(x.label)}</button>`).join('')}</div>
          <p><a class="btn btn-ghost full" href="${esc(url)}" target="_blank" rel="noopener" data-a="gptOpen" data-ci="${ci}">Abrir mi clase en ChatGPT otra vez</a></p>
          <details><summary>Ver los pasos otra vez</summary>${tutorSteps(ci, h)}</details>
          <details id="noteBox" ${ui.noteMsg ? 'open' : ''}><summary>¿Tu profe te escribió un resumen? Puedes traerlo (opcional)</summary>
            <p class="small soft">Al terminar, tu profe escribe un mensaje que empieza con RESUMEN DE CLASE. Para traerlo: mantén el dedo apretado sobre ese mensaje hasta que aparezca «Copiar», y tócalo. Vuelve aquí, mantén el dedo apretado en el cuadro de abajo hasta que aparezca «Pegar», y tócalo. Si no te resulta, no importa: con los botones de arriba basta.</p>
            <textarea class="field" id="noteIn" data-i="noteIn" aria-label="El resumen de tu profe" placeholder="Aquí va el resumen de tu profe">${esc(ui.noteDraft || '')}</textarea>
            ${ui.noteMsg ? `<div class="fb soft">${ui.noteMsg}</div>` : ''}
            <p><button class="btn btn-dark full" data-a="noteSave" data-ci="${ci}">Guardar el resumen</button></p></details>
          <p><button class="link small" data-a="gptLater" data-ci="${ci}">Todavía no hago la clase con mi profe</button></p>
          ${solo.replace('Hoy prefiero seguir solo aquí', 'Al final no la hice: sigo solo aquí')}`}</div>
        ${closing && !(two && two.how) ? '<p><button class="btn btn-ghost full" data-a="cnext">Seguir: te lo cuento después</button></p>' : ''}`;
    }
    if (!user.set.gpt && ui.tstep !== 'steps') {
      // Short on purpose: both answers fit on the first screen at 320 px and with large text (tester round 1).
      return `<div id="tutorExplain"><h2 class="q">¿Practicar conversando?</h2>
        <div class="stack" style="margin:.6rem 0"><button class="opt" id="tutorYes" data-a="tutorYes"><span>Sí, muéstrame cómo</span></button>
          <button class="opt" id="tutorSolo" data-a="tutorSolo" data-ci="${ci}"><span>Hoy prefiero seguir solo aquí</span></button></div>
        <p class="soft">Es opcional. Puedes repetir tus frases hablando con ChatGPT, una aplicación de otra empresa que te contesta con voz.</p></div>`;
    }
    return `<div id="handoff"><div class="step">Opcional</div><h2 class="q">Tu clase hablada, paso a paso</h2>
      <p class="soft">Tu clase ya está completa. Esto es un extra, en ChatGPT, una aplicación de otra empresa. Si nunca lo has usado, está bien saltarlo, o hacerlo con alguien de tu casa al lado.</p>
      <p class="small soft">La versión gratis puede limitar el tiempo de voz; si te pide pagar, no hace falta.</p>
      <div class="card">${tutorSteps(ci, h)}
        <a class="btn btn-primary full" id="gptOpen" href="${esc(url)}" target="_blank" rel="noopener" data-a="gptOpen" data-ci="${ci}">Abrir mi clase en ChatGPT</a>
        ${h.fits ? '<details><summary>¿El cuadro de ChatGPT aparece vacío?</summary><p class="small soft">Tu clase quedó copiada en tu teléfono. Mantén el dedo apretado sobre el cuadro vacío hasta que aparezca la palabra «Pegar», y tócala.</p></details>' : ''}
        <details><summary>Ver lo que le enviamos al profe</summary><pre class="handoff" id="handoffText">${esc(h.text)}</pre>
        <button class="btn btn-ghost btn-sm" data-a="gptCopy" data-ci="${ci}">Copiar el texto</button></details></div>
      ${solo}</div>`;
  }
  A.tutorYes = () => { ui.tstep = 'steps'; render(); };
  A.tutorSolo = el => {   // the class is complete without the tutor; nothing more is asked about it
    const c = user.classes[+el.dataset.ci];
    delete c.w; c.solo = 1; ui.two = null; ui.tstep = ''; save();
    if (ui.view === 'class' && ui.fresh) return A.cnext('Perfecto. Tu clase de hoy está completa.');
    go('hoy', { flash: 'Perfecto. Tu clase está completa.' });
  };
  A.openTutor = el => go('class', { ci: +el.dataset.v, fresh: false, only: 'tutor', tstep: '' });
  A.gptOpen = el => {   // a real link, so no browser blocks it; the text is also copied for pasting
    const ci = +el.dataset.ci;
    copyText(buildFor(ci).text);
    user.classes[ci].w = 1; delete user.classes[ci].solo; user.set.gpt = 1; save();
    setTimeout(() => render(true), 600);
  };
  A.gptCopy = el => { el.textContent = copyText(buildFor(+el.dataset.ci).text) ? 'Copiado ✓' : 'No se pudo copiar: mantén el dedo apretado sobre el texto y elige Copiar'; };
  A.gptLater = el => { delete user.classes[+el.dataset.ci].w; ui.two = null; ui.noteMsg = ''; ui.tstep = 'steps'; save(); render(true); };
  I.noteIn = el => { ui.noteDraft = el.value; };
  A.noteSave = el => {
    const ci = +el.dataset.ci, c = user.classes[ci], text = $('noteIn').value;
    ui.noteDraft = text;   // what was brought stays in the box if it cannot be read
    if (!text.trim()) { ui.noteMsg = 'El cuadro está vacío. Si no tienes el resumen, no importa: usa los botones de arriba.'; return render(true); }
    const note = L.parseNote(text, classInfo(ci).phrases.length, C.handoff.limits.raw_note);
    if (!note.parsed) { ui.noteMsg = 'No encontré el resumen en ese texto. Es el mensaje que empieza con RESUMEN DE CLASE. Si no lo encuentras, usa los botones de arriba.'; return render(true); }
    c.note = { ok: note.ok, review: note.review, skipped: note.skipped, comment: note.comment, raw: note.raw };
    spokenClassRecorded(ci);
  };
  A.twoHow = el => {
    const ci = +el.dataset.ci;
    if (el.dataset.v === 'bien') { user.classes[ci].self = { how: 'bien' }; return spokenClassRecorded(ci); }   // one tap is enough
    ui.two = { ci, how: el.dataset.v }; render(true);
  };
  A.twoHard = el => {
    const ci = ui.two.ci, hard = +el.dataset.v;
    user.classes[ci].self = hard ? { how: ui.two.how, hard } : { how: ui.two.how };
    spokenClassRecorded(ci);
  };
  function spokenClassRecorded(ci) {
    const c = user.classes[ci];
    delete c.w; delete c.solo; ui.two = null; ui.noteMsg = ''; ui.noteDraft = ''; ui.noted = ci;
    // What the tutor did not understand, or the learner found hard, is due again at once.
    markedForReview(ci).marked.forEach(p => L.recallResult(user, p.key, false, today()));
    if (user.classes.findIndex(x => x.note || x.self) === ci) gained('chatgpt_note');
    save(); render(true);
  }

  /* ---------- A topic's gate (spec 4.6): one question before its first lesson ---------- */
  /* An answer keeps the topic as it is, selects a variant wording of its lessons (kept in user.gates), or sends
     the learner to the generic topic with an interest row they choose, in place of this topic. */
  const gateOf = id => topic(id).gate || null;
  const needsGate = id => !!gateOf(id) && !user.gates[id] && !user.classes.some(c => L.lessonParts(c.lesson).topic === id);
  views.gate = () => {
    const x = ui.gate, g = gateOf(x.topic);
    // x.read: the page understood it from the learner's own words (an animal that is no longer with them), so it says so first.
    if (x.route) return `<div class="step">${x.read ? 'Lo que me contaste' : 'Cuéntame de ti'}</div>
      ${x.read ? '<p id="gateRead">Por lo que escribiste, entendí que tu animal ya no está contigo. Lo siento mucho.</p><p class="soft">Tus clases pueden hablar de los animales que te gustan, sin decir que hoy tienes uno.</p>' : ''}<h2 class="q">${esc(x.route.ask_es)}</h2>
      <div class="stack">${x.route.rows.map(r => `<button class="opt" data-a="gateRow" data-v="${esc(r.row)}"><span>${esc(r.es)}</span></button>`).join('')}</div>
      <div class="nav-row"><button class="btn btn-ghost" data-a="gateBack">${x.read ? 'No es así' : 'Atrás'}</button><span></span></div>`;
    return `<div class="step">Cuéntame de ti</div><p class="small soft">${topicLabel(x.topic)}</p><h2 class="q">${esc(g.ask_es)}</h2>
      <p class="soft">Es para que cada frase de tus clases sea verdad para ti.</p>
      <div class="stack">${g.options.map(o => `<button class="opt ${user.gates[x.topic] === o.id ? 'sel' : ''}" data-a="gateAns" data-v="${o.id}"><span>${esc(o.es)}</span></button>`).join('')}</div>
      <div class="nav-row"><button class="btn btn-ghost" data-a="tab" data-v="${x.id ? 'hoy' : 'yo'}">Volver</button><span></span></div>`;
  };
  A.gateEdit = el => go('gate', { gate: { topic: el.dataset.v, id: null, route: null } });
  A.gateBack = () => { ui.gate.route = null; ui.gate.read = false; render(); };
  A.gateAns = el => {
    const x = ui.gate, o = gateOf(x.topic).options.find(y => y.id === el.dataset.v);
    if (!o) return;
    if (o.id === 'gone') { user.lost = 1; save(); }
    if (o.route) { if (o.route.rows.length > 1) { x.route = o.route; return render(); } return gateRoute(o.route.rows[0].row); }
    user.gates[x.topic] = o.id; relearn(); save();
    if (x.id) A.start({ dataset: { v: x.id } }); else go('yo');
  };
  A.gateRow = el => gateRoute(el.dataset.v);
  function gateRoute(rowId) {
    const x = ui.gate, n = x.id ? L.lessonParts(x.id).n : 0, row = C.interests.rows.find(r => r.id === rowId);
    if (!row) return;
    user.topics = user.topics.filter(t => t !== x.topic);
    delete user.gates[x.topic];
    // The chosen row leads, unless the learner already did generic classes with another interest.
    const rest = user.interests.filter(r => r !== rowId), did = user.classes.some(c => L.lessonParts(c.lesson).topic === 'my-interest');
    user.interests = did && rest.length ? rest.concat(rowId) : [rowId].concat(rest);
    save();
    const note = `Entonces tus clases van a hablar de lo que te gusta: ${row.name_es}. Así cada frase es verdad para ti.`;
    if (n && L.hasLesson(C.index, 'my-interest', n)) { ui.startNote = note; return A.start({ dataset: { v: 'my-interest-' + n } }); }
    go('hoy', { flash: esc(note) });
  }

  // "¿Cómo se llama tu gata?": the question about the animal's name uses the word the learner chose for it.
  function petOption(topicId) {
    const tv = user.vals[topicId] || {};
    for (const l of Object.values(C.lessons)) {
      const ps = l && l.topic === topicId && l.kind === 'lesson' && l.slots.find(x => x.id === 'pet');
      const o = ps && L.optionOf(ps, tv.pet);
      if (o) return o;
    }
    return null;
  }
  function askOf(slot, topicId) {
    if (slot.id === 'petname' && /tu gato o tu mascota/.test(slot.ask_es)) { const o = petOption(topicId), y = o && L.yourOf(o.es); if (y) return `¿Cómo se llama ${y}?`; }
    return slot.ask_es;
  }

  /* ---------- Milestones (plan, section 8) ---------- */
  function recordMilestone(id, where) {
    if (user.ms[id]) return false;
    user.ms[id] = { d: today() };
    if (where) user.ms[id].w = L.cleanValue(where, 80);
    gained('milestone', id);
    save();
    return true;
  }
  // A moment just recorded: its note can be written now and is kept as it is typed, so nothing is lost on a reload.
  const msCard = id => {
    const m = L.MILESTONES.find(x => x.id === id), got = user.ms[id], editing = !got.w || ui.msEdit === id;
    return `<div class="card quiet" id="msCard"><p class="small soft">Anotado en tu bitácora · ${L.niceDay(got.d)}</p><p><b>${esc(m.name)}</b></p>
      ${editing ? `<p class="small">¿Dónde fue? Si quieres, cuéntalo para acordarte después.</p>
        <input class="field" id="msWhere" data-i="msWhere" data-v="${id}" aria-label="Dónde fue (opcional)" maxlength="80" placeholder="Por ejemplo: en una canción en la radio" value="${esc(got.w || '')}">
        <div class="row" style="margin-top:.5rem">${SR ? '<button class="btn btn-ghost btn-sm" data-a="msDictate" aria-label="Dictar">🎤</button>' : ''}<button class="btn btn-ghost btn-sm grow" data-a="msWhere" data-v="${id}">Guardar</button></div>`
        : `<p>${esc(got.w)}</p><p class="small" id="msSaved">Guardado ✓</p>`}
      <div class="keepsake">${keepsake('milestone', id, 'Tu animal guarda un recuerdo de este día:')}</div>
      <p><button class="link small" data-a="msUndo" data-v="${id}">Lo toqué sin querer: deshacer</button></p></div>`;
  };
  A.ms = el => { recordMilestone(el.dataset.v); ui.msJust = el.dataset.v; ui.msEdit = el.dataset.v; ui.msMore = false; render(true); };
  A.msMore = () => { ui.msMore = !ui.msMore; render(true); };
  A.msUndo = el => { delete user.ms[el.dataset.v]; if (ui.msJust === el.dataset.v) ui.msJust = null; save(); render(true); };
  function msNote(id, value) {
    const m = user.ms[id];
    if (!m) return;
    const v = L.cleanValue(value || '', 80);
    if (v) m.w = v; else delete m.w;
    save();
  }
  I.msWhere = el => { msNote(el.dataset.v, el.value); ui.msEdit = el.dataset.v; };
  A.msWhere = el => { const f = $('msWhere'); if (f) msNote(el.dataset.v, f.value); ui.msEdit = null; render(true); };
  A.msDictate = () => listen('es-CL', t => { const f = $('msWhere'); if (f) { f.value = t; msNote(f.dataset.v, t); ui.msEdit = f.dataset.v; } }, () => {});

  /* ---------- Home ---------- */
  const skinButton = (id, n, label, cls) => `<button class="btn ${cls || 'btn-primary'} full" data-a="start" data-v="${id}-${n}"><span>${label || topicLabel(id)}</span></button>`;
  function classCard() {
    const cur = readLocal(LKEY), plan = L.planNext(user, C.cat, C.index), first = !user.classes.length;
    let h = '';
    if (cur && cur.id && exists(cur.id)) {
      h += `<div class="card warm"><h3>Tienes una clase a medias</h3><button class="btn btn-primary full" data-a="start" data-v="${esc(cur.id)}">Continuar mi clase</button>
        <p><button class="link small" data-a="dropLesson">Dejarla y empezar otra</button></p></div>`;
      return h;
    }
    // "Semana N": where the learner is, never a total or a countdown (the owner's answer of 3 Dec 2026).
    const weekNo = plan.u && plan.u <= L.LAST_UNIT ? `<p class="small soft" id="weekNo">Semana ${plan.u}</p>` : '';
    if (plan.finished) return plan.u > L.LAST_UNIT ? `<div class="card" id="classCard"><h3>Terminaste las doce semanas</h3><p class="soft">Puedes repetir cualquier clase desde «Mi avance» y seguir con tu inglés de cada día.</p></div>`
      : `<div class="card" id="classCard">${weekNo}<h3>Tu próxima semana se está escribiendo</h3><p class="soft">La semana ${plan.u}, «${esc(L.UNIT_NAMES[plan.u - 1])}», va a aparecer aquí cuando esté lista. Mientras tanto, puedes repetir cualquier clase desde «Mi avance» y seguir con tu inglés de cada día.</p></div>`;
    if (plan.b) {   // Tu repaso or Tu minuto: built from the learner's own phrases
      const [name, what] = BUILT_TEXT[plan.b];
      return `<div class="card" id="classCard">${weekNo}<h3>Tu clase ${plan.k}: ${name}</h3>
        ${user.classes.some(c => c.date === today()) ? '<p class="small soft">Ya hiciste una clase hoy. Puedes seguir ahora o dejar esta para mañana: las dos cosas están bien.</p>' : ''}
        <p class="soft">${esc(what)}</p><p class="small soft">Unos ${plan.b === 'repaso' ? 'cinco' : 'diez'} minutos, hablando.</p>
        <button class="btn btn-primary full" data-a="start" data-v="${plan.id}"><span>${plan.b === 'repaso' ? 'Empezar mi repaso' : 'Empezar mi minuto'}</span></button></div>`;
    }
    const later = plan.n > L.SESSIONS;   // from week 3 the card names the class by its place in the week
    // The class's own title when there is one way to do it ("Mi mascota y yo"); the general one otherwise.
    const one = plan.skins.length === 1 ? C.lessons[plan.skins[0] + '-' + plan.n] : plan.fallback ? C.lessons[plan.fallback + '-' + plan.n] : null;
    const oneId = plan.skins.length === 1 ? plan.skins[0] + '-' + plan.n : plan.fallback ? plan.fallback + '-' + plan.n : '';
    for (const k of plan.skins.map(id => id + '-' + plan.n).concat(oneId || [])) if (!(k in C.lessons)) getLesson(k).then(l => { if (l && ui.view === 'hoy') render(true); });
    /* One clearly primary next step (tester round 2): the next class, in the topic of the last class when it has
       one, else the first. The other topics wait under «Más opciones» (otherSkins). */
    const lastTopic = user.classes.length ? L.lessonParts(user.classes[user.classes.length - 1].lesson).topic : '';
    const main = plan.main || (plan.skins.includes(lastTopic) ? lastTopic : plan.skins[0]);
    const mainLesson = main ? C.lessons[main + '-' + plan.n] : one;
    const title = weekNo + `<h3>${first ? 'Tu primera clase' : 'Tu clase ' + (later ? plan.k : plan.n)}: ${esc(mainLesson ? mainLesson.title_es : L.SPINE[plan.n - 1] || L.UNIT_NAMES[plan.u - 1])}</h3>`
      + (user.classes.some(c => c.date === today()) ? '<p class="small soft">Ya hiciste una clase hoy. Puedes seguir ahora o dejar esta para mañana: las dos cosas están bien.</p>' : '')
      + L.ownTopics(user).filter(id => topic(id).sessions === plan.n - 1 && user.classes.some(c => L.lessonParts(c.lesson).topic === id) && (plan.skins.length || plan.fallback))
        .map(id => `<p class="small soft">${esc(topicName(id))} llega hasta la clase ${plan.n - 1} por ahora. Seguimos con ${esc(plan.skins.length ? topicName(main) : 'tu día a día')}.</p>`).join('');
    if (plan.skins.length) {
      h += `<div class="card" id="classCard">${title}<p class="soft">${topicLabel(main)} · unos ${user.set.pace === 3 ? 'seis' : 'diez'} minutos, hablando.</p>
        ${skinButton(main, plan.n, first ? 'Empezar mi primera clase' : later ? 'Empezar mi clase' : 'Empezar mi clase ' + plan.n)}</div>`;
    } else if (plan.fallback) {
      h += `<div class="card" id="classCard">${title}<p>${plan.why === 'ends' ? 'Tus temas llegan hasta aquí por ahora. Seguimos con tu día a día.'
        : plan.why === 'life' ? 'Hoy, una clase sobre tu vida de todos los días.'
        : later ? 'La clase de hoy de tus temas todavía se está escribiendo. Hoy puedes hacerla con «' + esc(topic(plan.fallback).name_es) + '».'
        : 'La clase ' + plan.n + ' de tus temas todavía se está escribiendo. Hoy puedes hacerla con «' + esc(topic(plan.fallback).name_es) + '».'}</p>
        <p class="soft">${topicLabel(plan.fallback)} · unos ${user.set.pace === 3 ? 'seis' : 'diez'} minutos, hablando.</p>
        ${skinButton(plan.fallback, plan.n, later ? 'Empezar mi clase' : 'Empezar mi clase ' + plan.n)}</div>`;
    } else {
      h += `<div class="card" id="classCard">${title}<p>Esta clase todavía se está escribiendo. Va a aparecer aquí cuando esté lista.</p>
        ${plan.others.length ? `<p class="soft" style="margin-top:1rem">Mientras tanto, puedes hacer ${later ? 'esta clase' : 'la clase ' + plan.n} con otro tema:</p>
          <div class="stack">${plan.others.slice(0, 6).map(id => skinButton(id, plan.n, topicLabel(id), 'btn-ghost')).join('')}</div>` : ''}</div>`;
    }
    return h;
  }
  // What waits under «Más opciones»: the next class with another topic, and «Otra vuelta».
  function otherClasses() {
    if (readLocal(LKEY)) return '';
    const plan = L.planNext(user, C.cat, C.index), lastTopic = user.classes.length ? L.lessonParts(user.classes[user.classes.length - 1].lesson).topic : '';
    const main = plan.main || (plan.skins.includes(lastTopic) ? lastTopic : plan.skins[0]);
    const rest = plan.skins.filter(id => id !== main);
    let h = '';
    if (rest.length) h += `<div class="card" id="otherTopics"><h3>${plan.n > L.SESSIONS ? 'Esta clase' : 'Tu clase ' + plan.n} con otro tema</h3><div class="stack">${rest.map(id => { const l = C.lessons[id + '-' + plan.n];
      return skinButton(id, plan.n, topicLabel(id) + (l ? ': ' + esc(l.title_es) : ''), 'btn-ghost'); }).join('')}</div></div>`;
    const again = L.otraVuelta(user, C.cat, C.index);
    if (again.length) {
      const which = again[0].n > L.SESSIONS ? 'La clase' : 'La clase ' + again[0].n;
      h += `<div class="card" id="againCard"><h3>Otra vuelta</h3><p class="soft">${which} que ya hiciste, con otro de tus temas. Es un extra para reforzar; tu camino sigue igual.</p>
        <div class="stack">${again.map(x => skinButton(x.topic, x.n, (x.n > L.SESSIONS ? 'Repetirla' : 'Repetir la clase ' + x.n) + ' con ' + topicLabel(x.topic), 'btn-ghost')).join('')}</div></div>`;
    }
    return h;
  }
  function recallCard() {
    if (user.log.some(e => e.d === today() && e.w === 'lesson')) return '';
    if (user.rc === today() && !(ui.rc && ui.rc.day === today() && ui.rc.i < ui.rc.items.length)) return '<div class="card quiet" id="recallCard"><b>Repaso de hoy: listo.</b> <span class="soft">Cuenta como tu inglés de hoy.</span></div>';
    if (!ui.rc || ui.rc.day !== today()) {
      const items = L.duePhrases(user, today()).map(phraseByKey).filter(Boolean).slice(0, 3);
      ui.rc = { day: today(), items, i: 0, shown: false };
    }
    const rc = ui.rc;
    if (!rc.items.length) return '';
    if (rc.i >= rc.items.length) return `<div class="card quiet" id="recallCard"><b>Repaso de hoy: listo.</b> <span class="soft">Repasaste ${rc.items.length === 1 ? 'una frase' : rc.items.length + ' frases'}. Cuenta como tu inglés de hoy.</span></div>`;
    const p = rc.items[rc.i];
    return `<div class="card" id="recallCard"><div class="step">Repaso de hoy · ${rc.i + 1} de ${rc.items.length}</div>
      <p class="soft">¿Cómo dices esto en inglés? Dilo en voz alta y después mira.</p><div class="cue">${esc(p.es)}</div>
      ${rc.shown ? `<div class="phrase"><div class="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div></div>
        <div class="opts2"><button class="btn btn-ghost" data-a="rcAns" data-v="0">Todavía no</button><button class="btn btn-primary" data-a="rcAns" data-v="1">Me acordé</button></div>`
      : '<button class="btn btn-dark full" data-a="rcShow">Ver y escuchar</button>'}</div>`;
  }
  A.rcShow = () => { ui.rc.shown = true; sayEn(ui.rc.items[ui.rc.i].en, 'normal'); render(true); };
  A.rcAns = el => {
    const rc = ui.rc;
    L.recallResult(user, rc.items[rc.i].key, el.dataset.v === '1', today());
    L.addLog(user, today(), 'phrases');
    rc.i++; rc.shown = false;
    if (rc.i >= rc.items.length) user.rc = today();   // done for today, also after a reload
    save(); render(true);
  };
  function searchLinks() {
    const own = L.ownTopics(user), row = interestRow(), out = [];
    for (const id of own) for (const q of (topic(id).search_en || []).slice(0, own.length > 1 ? 1 : 2)) {
      if (q.includes('{thing}') && !row) continue;
      out.push(q.replace('{thing}', row ? row.thing.en : ''));
    }
    // The words searched are English the learner has not been taught, so the label says what they will find.
    return out.slice(0, 3).map(q => `<a class="chip" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}">▶ Videos en inglés: «${esc(q)}»</a>`).join('');
  }
  function logCard() {
    const mine = user.log.filter(e => e.d === today());
    const whyDue = !user.whyAt || L.daysBetween(user.whyAt, today()) >= 7 || user.whyAt === today();
    if (whyDue && user.whyAt !== today()) { user.whyAt = today(); save(); }   // said on the first day and once a week
    const kind = ui.logKind && L.LOG_KINDS.find(k => k.id === ui.logKind);
    const taps = mine.filter(e => e.u != null), done = taps.map(e => { const k = L.LOG_KINDS.find(x => x.id === e.w); return k ? k.icon + ' ' + k.label.toLowerCase() : ''; });
    const said = (mine.some(e => e.w === 'lesson') ? ['tu clase'] : []).concat(mine.some(e => e.w === 'phrases') ? ['tus frases'] : [], done).filter(Boolean);
    const links = searchLinks();
    return `<div class="card" id="logCard"><h3>¿Tuviste inglés hoy?</h3>
      ${whyDue ? '<p class="small soft">Lo que más ayuda es oír un poco de inglés cada día: una canción, un video de tu tema, un juego. Cinco minutos bastan.</p>' : '<p class="small soft">Cinco minutos bastan. Anótalo con dos toques.</p>'}
      ${kind ? `<p><b>${kind.icon} ${kind.label}. ¿Cuánto entendiste?</b></p><div class="row">${L.UNDERSTOOD.map((u, i) => `<button class="btn btn-ghost grow" data-a="logHow" data-v="${i}">${u}</button>`).join('')}</div>`
      : `<div class="logkinds">${L.LOG_KINDS.map(k => `<button class="btn btn-ghost" data-a="logWhat" data-v="${k.id}"><span class="e">${k.icon}</span><span>${k.label}</span></button>`).join('')}</div>`}
      ${said.length ? `<div class="fb ok" id="logDone">Anotado hoy: ${said.join(' · ')}${taps.length ? ' <button class="link small" data-a="logUndo">Deshacer lo último</button>' : ''}</div>` : ''}
      ${links ? `<p class="small soft" style="margin-top:.8rem">¿No sabes qué escuchar? Estos enlaces abren YouTube:</p><div class="chips">${links}</div>` : ''}</div>`;
  }
  A.logUndo = () => {
    for (let i = user.log.length - 1; i >= 0; i--) if (user.log[i].d === today() && user.log[i].u != null) { user.log.splice(i, 1); break; }
    if (!user.log.some(e => e.d === today())) user.days = Math.max(0, (user.days || 0) - 1);
    save(); render(true);
  };
  A.logWhat = el => { ui.logKind = el.dataset.v; render(true); };
  A.logHow = el => { L.addLog(user, today(), ui.logKind, +el.dataset.v); ui.logKind = null; save(); render(true); };
  function momentsCard() {
    const open = L.MILESTONES.filter(m => !user.ms[m.id]);
    const just = ui.msJust && user.ms[ui.msJust] ? msCard(ui.msJust) : '';
    // What was lived stays on home: the latest moments with the learner's own words.
    const lived = L.MILESTONES.filter(m => user.ms[m.id] && m.id !== (just ? ui.msJust : '')).sort((x, y) => (user.ms[y.id].d > user.ms[x.id].d ? 1 : -1));
    const mine = lived.length ? `<div class="card quiet" id="myMoments"><h3>Tus momentos</h3>${lived.slice(0, 3).map(m => `<p><b>${esc(m.name)}</b><br><span class="small soft">${L.niceDay(user.ms[m.id].d)}${user.ms[m.id].w ? ' · «' + esc(user.ms[m.id].w) + '»' : ''}</span></p>`).join('')}
      ${lived.length > 3 ? '<p><button class="link small" data-a="tab" data-v="avance">Ver todos en «Mi avance»</button></p>' : ''}</div>` : '';
    if (!open.length) return just + mine;
    const shown = ui.msMore ? open : open.slice(0, 2);
    return `${just}${mine}<div class="card" id="momentsCard"><h3>¿Te pasó alguna de estas?</h3><p class="small soft">Son los momentos que valen. Anótalos con un toque cuando te pasen.</p>
      <div class="stack">${shown.map(m => `<button class="opt" data-a="ms" data-v="${m.id}"><span class="e">✨</span><span>${esc(m.name)}${m.hint ? `<small>${esc(m.hint)}</small>` : ''}</span></button>`).join('')}</div>
      ${open.length > 2 ? `<p><button class="link" data-a="msMore">${ui.msMore ? 'Ver menos' : 'Ver más momentos'}</button></p>` : ''}</div>`;
  }
  // The words of the last class to listen for this week: a quiet list, closed until the learner opens it.
  function huntHome() {
    const h = user.hunt;
    if (!h || !Array.isArray(h.items) || !h.items.length) return '';
    return `<details class="card" id="huntHome"><summary>Esta semana, pon atención a estas palabras</summary>
      ${h.items.map(x => `<div class="line">${playBtn(x.en, 'both')}<div><div class="en">${esc(x.en)}</div><div class="say">${esc(x.say)}</div><div class="es">${esc(x.es)}</div></div></div>`).join('')}
      <p class="small soft">Aparecen en canciones, videos o series en inglés.</p></details>`;
  }
  function sayCard() {
    if (!user.say || user.ms.said_it) return '';
    const p = phraseByKey(user.say);
    if (!p) return '';
    return `<div class="card warm" id="sayCard"><h3>Dile esta frase a alguien hoy</h3>${line(p)}
      <button class="btn btn-ghost full" data-a="ms" data-v="said_it">Ya se la dije a alguien</button></div>`;
  }
  views.hoy = () => {
    const h = new Date().getHours(), last = user.classes.length - 1, c = last >= 0 ? user.classes[last] : null;
    const pending = c && !c.note && !c.self;
    const when = user.when && user.when.split('|')[0] >= today() ? user.when.split('|') : null;
    const a = myAnimal();
    /* One clearly primary next step, the next class; everything else waits, closed, under «Más opciones»
       (tester round 2). What the tutor's summary said about the last class stays on home, also after a reload. */
    const tutorOffer = pending && !c.w && !c.solo && classInfo(last).phrases.length ? `<div class="card" id="tutorOffer"><h3>🗣️ Practicar ${L.lessonParts(c.lesson).n && L.lessonParts(c.lesson).n <= L.SESSIONS ? 'tu clase ' + L.lessonParts(c.lesson).n : L.builtOf(c.lesson) ? 'tu ' + (L.builtOf(c.lesson).b === 'repaso' ? 'repaso' : 'minuto') : 'esta clase'} conversando</h3><p class="soft">Con un profesor automático, por voz, en otra aplicación (ChatGPT). Es opcional: tu clase ya está completa.</p>
        <button class="btn btn-ghost full" data-a="openTutor" data-v="${last}">Ver cómo es</button></div>` : '';
    const more = `${otherClasses()}${recallCard()}${tutorOffer}${genCard()}${sayCard()}${logCard()}${momentsCard()}${huntHome()}${animalCard()}`;
    return `<div class="hello">${a ? `<button class="av-btn" data-a="mem" aria-label="Tu animal: ${esc(L.avatarLabel(user, a.id))}. Ver sus recuerdos.">${avatarPic(a.id, 'md')}</button>` : ''}
      <h2 class="q">${h < 12 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'}, ${esc(user.name)}</h2></div>
      ${ui.flash ? `<div class="notice">${ui.flash}</div>` : ''}
      <p class="small soft" style="margin-bottom:.2rem">Tus días con inglés esta semana${when ? ' · Quedamos ' + (when[0] === today() ? 'hoy ' : 'mañana ') + esc(when[1]) : ''}</p>${weekStrip()}
      ${(pending && c.w) || (c && (c.note || c.self)) ? tutorFlow(last) : ''}
      ${classCard()}
      ${more.trim() ? `<p class="more-row"><button class="btn btn-quiet full" id="moreBtn" data-a="more" aria-expanded="${!!ui.more}" aria-controls="moreOpts">${ui.more ? 'Menos opciones' : 'Más opciones'}</button></p>
        ${ui.more ? `<div id="moreOpts">${more}</div>` : ''}` : ''}`;
  };
  // Open or closed stays as the learner left it in this tab; a finished class closes it again (js/player.js).
  A.more = () => { ui.more = !ui.more; try { sessionStorage.setItem('ye-more', ui.more ? '1' : ''); } catch (e) {} render(true); };
  try { ui.more = sessionStorage.getItem('ye-more') === '1'; } catch (e) {}
  A.openClass = el => go('class', { ci: +el.dataset.v, fresh: false });
  A.dropLesson = () => { if (confirm('Vas a dejar la clase que tienes a medias. Lo que ya respondiste de ti queda guardado. ¿Seguir?')) { writeLocal(LKEY, null); render(true); } };

  /* ---------- Mis frases ---------- */
  views.frases = () => {
    const blocks = user.classes.map((c, ci) => ({ c, info: classInfo(ci) })).filter(x => x.info.lesson && x.info.lesson.kind === 'lesson' && x.info.phrases.length);
    return `<h2 class="q">Mis frases</h2><p class="soft">Todo lo que ya sabes decir de ti. Escucharlas y repetirlas cuenta como tu inglés de hoy.</p>
      ${blocks.length ? blocks.map((b, i) => `${i === 0 || L.unitOf(blocks[i - 1].info.n) !== L.unitOf(b.info.n) ? `<p class="chapter"><b>Semana ${L.unitOf(b.info.n)}</b></p>` : ''}<div class="card"><p class="small soft">${classTag(b.c.lesson)}</p>
        ${b.info.phrases.map(p => `<div class="line"><button class="play" data-a="playMine" data-t="${esc(p.en)}" aria-label="Escuchar">🔊</button><div><div class="es">${esc(p.es)}</div><div class="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div></div></div>`).join('')}</div>`).join('')
      : '<div class="card"><p class="soft">Aquí van a aparecer tus frases después de tu primera clase.</p></div>'}`;
  };
  A.playMine = el => { sayEn(el.dataset.t, 'both'); if (L.addLog(user, today(), 'phrases')) save(); };

  // A checkpoint in words. Never a count: what was not understood by ear comes back in the daily review.
  const cpLine = r => (!r || !r.of ? '' : r.heard >= r.of ? 'Entendiste todas tus frases sin ver el español.' : r.heard > 0 ? 'Ya entiendes varias de tus frases sin ver el español.' : 'Esta vez necesitaste ver el español, y está bien.');

  /* ---------- Mi avance: moments, what the learner knows, the path, the logbook ---------- */
  views.avance = () => {
    const done = L.doneSessions(user), plan = L.planNext(user, C.cat, C.index);
    // Checkpoints by session (6, 12), then the weeks' built ones ("minuto-u3"), in order.
    const cps = Object.keys(user.cp).sort((a, b) => (L.whereOf(+a || a).u - L.whereOf(+b || b).u) || (L.whereOf(+a || a).k - L.whereOf(+b || b).k));
    const cpName = k => (L.builtOf(k) ? `${L.builtOf(k).b === 'repaso' ? 'Tu repaso' : 'Tu minuto'} de la semana ${L.builtOf(k).u}` : `Repaso de la clase ${k}`);
    // From week 3 the path goes on in weeks of six classes (docs/course-plan.md, 3.1).
    const STEP_NAME = { topic: 'Una clase de tu tema', life: 'Una clase de tu vida', repaso: 'Tu repaso', minuto: 'Tu minuto' };
    const weeks = [];
    for (let u = 3; u <= L.LAST_UNIT && L.unitWritten(C.index, u) && (plan.finished ? plan.u > u : plan.u >= u); u++) weeks.push(u);
    const a = myAnimal();
    return `<div class="hello">${a ? `<button class="av-btn" data-a="mem" aria-label="Tu animal: ${esc(L.avatarLabel(user, a.id))}. Ver sus recuerdos.">${avatarPic(a.id, 'md')}</button>` : ''}<h2 class="q">Mi avance</h2></div>
      <div class="card" id="moments"><h3>Tus momentos</h3><p class="small soft">La meta es el día en que entiendas inglés sin proponértelo. Estos son los pasos que llevan ahí.</p>
        ${L.MILESTONES.map((m, i) => { const got = user.ms[m.id]; return `<div class="rung ${got ? 'got' : ''}"><div class="n">${got ? '✓' : i + 1}</div><div class="grow"><b>${esc(m.name)}</b>
          ${got ? `<div class="small soft">${L.niceDay(got.d)}${got.w ? ' · ' + esc(got.w) : ''} <button class="link small" data-a="msUndo" data-v="${m.id}">Quitar</button></div><div class="keepsake">${keepsake('milestone', m.id)}</div>`
          : `${m.hint ? `<div class="small soft">${esc(m.hint)}</div>` : ''}<div><button class="btn btn-ghost btn-sm" style="margin-top:.4rem" data-a="ms" data-v="${m.id}">Me pasó</button></div>`}</div></div>`; }).join('')}</div>
      ${ui.msJust && user.ms[ui.msJust] ? msCard(ui.msJust) : ''}
      <div class="card" id="progress"><h3>Lo que ya sabes</h3><p class="small soft">Tus días con inglés esta semana</p>${weekStrip()}
        ${L.recalled7(user) ? '<p>Ya recuerdas frases tuyas después de una semana o más.</p>' : ''}
        ${user.hid.length ? '<p>Ya entiendes frases tuyas sin ver el español.</p>' : ''}
        ${!L.recalled7(user) && !user.hid.length ? '<p class="soft">Aquí va a aparecer lo que vayas recordando con los días. No hay notas: solo lo que ya es tuyo.</p>' : ''}
        ${cps.map(n => `<p>${cpName(n)}: <b>${cpLine(user.cp[n])}</b></p>`).join('')}</div>
      <div class="card"><h3>Tu camino</h3>${L.SPINE.map((name, i) => {
        const n = i + 1, cs = user.classes.map((c, ci) => ({ c, ci })).filter(x => L.lessonParts(x.c.lesson).n === n);
        return `${n === 1 || n === 7 ? `<p class="chapter small soft"><b>Semana ${L.unitOf(n)}</b></p>` : ''}<div class="rung ${done.has(n) ? 'got' : ''}"><div class="n">${done.has(n) ? '✓' : n}</div><div class="grow"><b>${esc(cs.length && cs[0].c.t ? cs[0].c.t : name)}</b>
          ${cs.map(x => `<div class="small soft">${topicLabel(L.lessonParts(x.c.lesson).topic)} · ${L.niceDay(x.c.date)} <button class="link small" data-a="start" data-v="${esc(x.c.lesson)}">Repetir</button></div>`).join('')}
          ${!done.has(n) && plan.n === n ? '<div class="small"><span class="badge">tu próxima clase</span></div>' : ''}</div></div>`; }).join('')}
        ${weeks.map(u => `<p class="chapter small soft"><b>Semana ${u}: ${esc(L.UNIT_NAMES[u - 1])}</b></p>` + L.unitSteps(u).map(st => {
          const cs = user.classes.map((c, ci) => ({ c, ci })).filter(x => (st.b ? x.c.lesson === st.id : L.lessonParts(x.c.lesson).n === st.n));
          const got = cs.length > 0, next = st.b ? plan.id === st.id : plan.n === st.n;
          return `<div class="rung ${got ? 'got' : ''}"><div class="n">${got ? '✓' : st.k}</div><div class="grow"><b>${esc(cs.length && cs[0].c.t ? cs[0].c.t : STEP_NAME[st.b || L.strandOf(st.n)])}</b>
            ${cs.map(x => `<div class="small soft">${st.b ? '' : topicLabel(L.lessonParts(x.c.lesson).topic) + ' · '}${L.niceDay(x.c.date)} <button class="link small" data-a="start" data-v="${esc(x.c.lesson)}">Repetir</button></div>`).join('')}
            ${!got && next ? '<div class="small"><span class="badge">tu próxima clase</span></div>' : ''}</div></div>`; }).join('')).join('')}</div>
      <div class="card"><h3>Tu bitácora</h3>${user.classes.length ? user.classes.map((c, ci) => ({ c, ci })).reverse().map(({ c, ci }) => { const p = L.lessonParts(c.lesson); return `<div class="rung"><div class="grow">
          <div class="small soft">${L.niceDay(c.date)} · ${classTag(c.lesson)}</div><b>${esc(c.t || '')}</b>
          ${c.note || c.self ? ` <span class="badge ok">con profe</span><div>${esc(noteLine(c))}</div>${c.note && c.note.comment ? `<div class="soft">«${esc(c.note.comment)}»</div>` : ''}` : ''}
          <div><button class="link small" data-a="openClass" data-v="${ci}">Ver esta clase</button></div>
          <div class="keepsake">${L.CHECKPOINTS[p.n] ? keepsake('checkpoint', p.n) : user.classes.findIndex(x => x.note || x.self) === ci ? keepsake('chatgpt_note') : ''}</div></div></div>`; }).join('')
        : '<p class="soft">Aquí queda cada clase que hagas.</p>'}</div>
      <div id="takes"></div>`;
  };

  /* ---------- Sobre mí: name, door, topics, "Lo que sé de ti", settings, account ---------- */
  const SPEEDS = [['Normal', 0.7, 1], ['Lento', 0.58, 0.88], ['Muy lento', 0.46, 0.76]];
  const pick = (act, items, cur) => `<div class="row">${items.map(([v, label]) => `<button class="chip ${String(v) === String(cur) ? 'sel' : ''}" data-a="${act}" data-v="${v}">${label}</button>`).join('')}</div>`;
  function knownFacts() {
    const out = [];
    for (const tid of L.myTopics(user)) {   // the answer to a topic's gate ("¿Tienes mascota?")
      const g = gateOf(tid), o = g && g.options.find(x => x.id === user.gates[tid]);
      if (o) out.push(`<p class="small soft" style="margin:.8rem 0 0"><b>${topicLabel(tid)}</b></p><div class="line"><div class="grow"><div class="es">${esc(g.ask_es)}</div><b>${esc(o.es)}</b></div><button class="btn btn-ghost btn-sm" data-a="gateEdit" data-v="${tid}">Cambiar</button></div>`);
    }
    for (const tid of Object.keys(user.vals)) {
      const tv = user.vals[tid], lessons = Object.values(C.lessons).filter(l => l && l.topic === tid && l.kind === 'lesson');
      const rows = [];
      for (const key of Object.keys(tv)) {
        if (key.startsWith('pron')) {
          const who = key.includes(':') ? tv[key.split(':')[1]] : '';
          rows.push(`<div class="line"><div class="grow"><div class="es">¿Él o ella?${who ? ' (' + esc(who) + ')' : ''}</div><b>${tv[key] === 'she' ? 'Ella' : 'Él'}</b></div><button class="btn btn-ghost btn-sm" data-a="factGender" data-t="${tid}" data-v="${esc(key)}">Cambiar</button></div>`);
          continue;
        }
        const lesson = lessons.find(l => l.slots.some(s => s.id === key));
        if (!lesson) continue;
        const slot = lesson.slots.find(s => s.id === key), V = Vfor(lesson);
        rows.push(`<div class="line"><div class="grow"><div class="es">${esc(askOf(slot, tid))}</div><b>${esc(V.es[key] != null ? V.es[key] : tv[key] === L.SKIPPED ? 'Prefiero no decir' : tv[key])}</b></div><button class="btn btn-ghost btn-sm" data-a="factEdit" data-t="${tid}" data-v="${key}">Cambiar</button></div>`);
      }
      if (rows.length) out.push(`<p class="small soft" style="margin:.8rem 0 0"><b>${topicLabel(tid)}</b></p>${rows.join('')}`);
    }
    return out.join('');
  }
  views.yo = () => {
    const s = user.set, speed = SPEEDS.findIndex(x => Math.abs(x[1] - s.slow) < 0.07);
    const rows = user.interests.map(id => C.interests.rows.find(r => r.id === id)).filter(Boolean);
    return `<h2 class="q">Sobre mí</h2>
      <div class="card"><h3>Mi nombre</h3><input class="field" id="nameEdit" aria-label="Mi nombre" maxlength="30" value="${esc(user.name)}"><p><button class="btn btn-ghost btn-sm" data-a="nameSave">Guardar</button></p></div>
      <div class="card" id="animalMine"><h3>Mi animal</h3>${myAnimal() ? `<div class="row">${avatarPic(myAnimal().id, 'md')}<div class="grow"><b>${esc(myAnimal().name)}</b>
          ${L.keepsakesOf(user).length ? '<div><button class="link small" data-a="mem">Ver sus recuerdos</button></div>' : ''}</div></div>
          <p><button class="btn btn-ghost btn-sm" data-a="animalEdit">Cambiar de animal</button></p>`
        : `<p class="small soft">Un animal que va contigo en esta página. Es opcional.</p><p><button class="btn btn-ghost btn-sm" data-a="animalEdit">Elegir un animal</button></p>`}</div>
      <div class="card"><h3>Mis temas</h3><div class="chips">${L.myTopics(user).map(id => `<span class="chip on">${topicLabelPlain(id)}</span>`).join('')}${rows.map(r => `<span class="chip on">⭐ ${esc(r.name_es)}</span>`).join('')}</div>
        ${user.about ? `<p class="small soft">Lo que me contaste: «${esc(user.about)}»</p>` : ''}
        <p><button class="btn btn-ghost btn-sm" data-a="topicsEdit">Cambiar mis temas</button></p></div>
      <div class="card"><h3>Lo que sé de ti</h3><p class="small soft">Tus frases se arman con esto. Puedes cambiarlo cuando quieras.</p>${knownFacts() || '<p class="soft">Todavía nada. Aparece aquí cuando respondas las preguntas de tu primera clase.</p>'}</div>
      <div class="card"><h3>Mi punto de partida</h3><p class="small soft">No es una prueba y no hay respuesta mala.</p><div class="stack">${L.DOORS.map(d => `<button class="opt ${user.door === d.id ? 'sel' : ''}" data-a="setDoor" data-v="${d.id}"><span class="e" aria-hidden="true">${d.icon}</span><span>${d.label}${d.hint ? `<small>${d.hint}</small>` : ''}</span></button>`).join('')}</div></div>
      <div class="card" id="reminder"><h3>Recordatorio</h3><p class="small soft">Si quieres, dime cuándo te viene bien mañana y te lo recuerdo aquí al entrar.</p>
        <div class="chips">${WHEN.map(w => `<button class="chip ${remindAt() === w ? 'sel' : ''}" data-a="setWhen" data-v="${w}">${w[0].toUpperCase() + w.slice(1)}</button>`).join('')}</div></div>
      <div class="card" id="settings"><h3>Mis clases</h3>
        <p><b>Frases por clase</b></p>${pick('setPace', [[3, 'Tres (unos 6 minutos)'], [5, 'Cinco (unos 10 minutos)']], s.pace)}
        <p><b>Velocidad del audio</b></p>${pick('setSpeed', SPEEDS.map((x, i) => [i, x[0]]), speed < 0 ? 0 : speed)}
        <p><b>Tamaño de la letra</b></p>${pick('setBig', [[0, 'Normal'], [1, 'Grande'], [2, 'Muy grande']], s.big)}
        <p><b>Para decir las frases</b></p>${pick('setMode', (SR ? [['mic', '🎤 Con micrófono']] : []).concat([['said', 'Toco «Lo dije en voz alta»']]), s.mode)}
        <p><b>Intentar cada frase antes de verla</b></p>${pick('setTry', [[1, 'Sí'], [0, 'No']], s.try ? 1 : 0)}
        ${user.cp[6] || s.es === 'tap' ? `<p><b>El español de cada frase</b></p>${pick('setEs', [['show', 'Siempre visible'], ['tap', 'Lo veo con un toque']], s.es)}` : ''}
        <p><b>Mis frases en español se escriben</b></p>${pick('setG', L.LEARNER_G, s.g)}
        <p><b>El profesor de ChatGPT me trata de</b></p>${pick('setUsted', [[0, 'Tú'], [1, 'Usted']], s.usted === 1 || s.usted === 0 ? s.usted : '')}</div>
      <div class="card"><h3>Mi cuenta</h3>${GUEST ? `<p class="small soft" id="guestNote">Tu avance se guarda solo en este navegador: si borras sus datos o cambias de teléfono, se pierde. Con una cuenta, queda guardado y te sigue a cualquier teléfono o computador.</p>
        ${ui.google ? '<p><button class="btn btn-ghost full" data-a="toGoogle">Guardar mi avance con mi cuenta de Google</button></p>' : ''}
        <p><button class="link" data-a="wipe">Borrar mi perfil de este teléfono</button></p>`
        : `<p class="small soft">${esc((account && account.email) || '')}</p><p><button class="btn btn-ghost full" data-a="logout">Cerrar sesión</button></p>
        <p><button class="link" data-a="delAcct">Borrar mi cuenta y todos mis datos</button></p>`}</div>`;
  };
  const WHEN = ['en la mañana', 'a mediodía', 'en la tarde', 'en la noche'];
  const remindAt = () => (user.when && user.when.split('|')[0] >= today() ? user.when.split('|')[1] : '');
  A.setWhen = el => { user.when = L.addDays(today(), 1) + '|' + el.dataset.v; save(); render(true); };
  A.nameSave = () => { const v = L.cleanValue($('nameEdit').value, 30); if (v) { user.name = v; save(); } render(true); };
  A.setDoor = el => { user.door = el.dataset.v; const d = L.doorDefaults(user.door); user.set.try = d.try; user.set.pace = d.pace; save(); render(true); };
  A.setG = el => { user.set.g = el.dataset.v; relearn(); save(); render(true); };
  A.setUsted = el => { user.set.usted = el.dataset.v === '1' ? 1 : 0; save(); render(true); };
  A.setPace = el => { user.set.pace = +el.dataset.v; user.extRun = 0; save(); render(true); };
  A.setSpeed = el => { const x = SPEEDS[+el.dataset.v]; user.set.slow = x[1]; user.set.norm = x[2]; save(); render(true); sayEn(SAMPLE.en, 'both'); };
  A.setBig = el => { user.set.big = +el.dataset.v; save(); render(true); };
  A.setMode = el => { user.set.mode = el.dataset.v; save(); render(true); };
  A.setTry = el => { user.set.try = el.dataset.v === '1'; save(); render(true); };
  A.setEs = el => { user.set.es = el.dataset.v; save(); render(true); };
  A.factGender = el => { const tv = user.vals[el.dataset.t]; tv[el.dataset.v] = tv[el.dataset.v] === 'she' ? 'he' : 'she'; save(); render(true); };
  A.toGoogle = () => { location.href = '/auth/google/start'; };
  A.wipe = () => { if (confirm('Esto borra tu perfil y tus clases de este teléfono. No se puede deshacer. ¿Seguir?')) { writeLocal(GKEY, null); writeLocal(LKEY, null); location.href = '/'; } };
  A.logout = async () => { try { await api('/auth/logout', 'POST'); } catch (e) {} writeLocal(LKEY, null); location.href = '/'; };
  A.delAcct = async () => {
    if (!confirm('Esto borra tu cuenta y todo lo que sé de ti. No se puede deshacer. ¿Seguir?')) return;
    try { if ((await api('/api/me/delete', 'POST', { confirm: 'ELIMINAR' })).ok) { writeLocal(LKEY, null); location.href = '/'; } } catch (e) {}
  };
  views.topics = () => `<h2 class="q">Mis temas</h2><p class="soft">Toca los que más se parezcan a ti. Puedes elegir varios; en cada clase eliges con cuál la haces.</p>
    ${topicChips(L.myTopics(user), 'topicToggle')}<div class="nav-row"><span></span><button class="btn btn-primary" data-a="tab" data-v="yo" ${L.myTopics(user).length + user.interests.length ? '' : 'disabled'}>Listo</button></div>
    ${L.myTopics(user).length + user.interests.length ? '' : '<p class="small soft why" id="offWhy">Para seguir, toca al menos un tema.</p>'}`;
  A.topicsEdit = () => go('topics');
  A.topicToggle = el => {
    const id = el.dataset.v, on = !L.myTopics(user).includes(id);
    user.topics = on ? user.topics.filter(x => x !== id).concat(id) : user.topics.filter(x => x !== id);
    if (id === 'pets') user.petPick = on ? 1 : 0;
    save(); render(true);
  };

  /* ---------- Topics written for an interest (docs/lesson-generator.md) ----------
     The learner's interest is reported once; while a topic is being written home says so quietly, and when it is
     ready home offers it for the next class. Nothing waits for the generator: when it is off, every answer is
     {on: false} and the page is as before. */
  const GEN_WAIT = ['queued', 'running'];
  let genPolls = 0;
  function guestId() {
    let g = readLocal('ye-gid');
    if (typeof g !== 'string' || !/^[0-9a-f]{24}$/.test(g)) {
      g = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
      writeLocal('ye-gid', g);
    }
    return g;
  }
  function genTake(j) {
    if (!user || !j || typeof j !== 'object') return;
    const g = user.gen, before = JSON.stringify(g);
    if (j.on !== true) { g.on = false; } else {
      g.on = true; g.state = String(j.state || '');
      for (const [k, v] of [['key', j.key], ['label', j.label], ['name', j.name_es], ['topic', j.topic]]) if (typeof v === 'string' && v) g[k] = v.slice(0, 80);
    }
    if (JSON.stringify(g) !== before) save();
  }
  async function genReport() {
    const body = user && !user.gen.sent && user.gen.tried !== today() ? L.genReport(user) : null;
    if (!body) return;
    user.gen.tried = today();
    try {
      const r = await api('/api/interest', 'POST', Object.assign({ gid: guestId() }, body));
      if (!r.ok) return;
      const j = await r.json();
      if (j.on === true) user.gen.sent = today();
      genTake(j);
    } catch (e) {}
  }
  async function genCheck() {
    const g = user && user.gen;
    if (!g || !g.on || !g.key) return;
    const waiting = GEN_WAIT.includes(g.state), missing = g.state === 'ready' && g.topic && !L.topicById(C.cat, g.topic);
    if (!waiting && !missing) return;
    const shown = genCard();
    try { const r = await api('/api/interest?key=' + encodeURIComponent(g.key)); if (r.ok) genTake(await r.json()); } catch (e) {}
    if (g.state === 'ready' && g.topic && !L.topicById(C.cat, g.topic)) L.mergeGenerated(C.cat, C.index, await genCatalogue());
    // Home is drawn again only when what it says changed and nothing is being typed.
    const typing = document.activeElement && document.activeElement !== document.body;
    if (ui.view === 'hoy' && !typing && genCard() !== shown) render(true);
  }
  setInterval(() => { if (user && ui.view === 'hoy' && !document.hidden && genPolls < 15) { genPolls++; genCheck(); } }, 60000);
  function genCard() {
    const g = user.gen;
    if (!g || !g.on) return '';
    const t = g.topic && L.topicById(C.cat, g.topic), plan = L.planNext(user, C.cat, C.index);
    if (g.state === 'ready' && t && g.topic !== g.use && g.topic !== g.no && plan.n && plan.n <= t.sessions) {
      return `<div class="card warm" id="genCard"><h3>Tu clase de ${esc(t.name_es)} está lista</h3>
        <p class="soft">La escribimos a partir de lo que nos contaste. Empieza en tu próxima clase.</p>
        <div class="stack"><button class="btn btn-primary full" data-a="genUse"><span>Usar ${topicLabelPlain(t.id)}</span></button>
        <button class="btn btn-ghost full" data-a="genNo">Seguir como antes</button></div></div>`;
    }
    const row = /^row:/.test(g.key || '') && C.interests ? C.interests.rows.find(r => 'row:' + r.id === g.key) : null;
    const name = g.name || g.label || (row ? row.name_es : '');   // a row's own Spanish name until the worker names the topic
    return GEN_WAIT.includes(g.state) && name ? `<p class="small soft" id="genNote">Estamos preparando clases sobre ${esc(name)}.</p>` : '';
  }
  A.genUse = () => { const id = user.gen.topic; if (!user.topics.includes(id)) user.topics = user.topics.concat(id); user.gen.use = id; save(); render(true); };
  A.genNo = () => { user.gen.no = user.gen.topic; save(); render(true); };

  /* ---------- Boot ---------- */
  async function startApp(flash) {
    const genBefore = user.gen.state;
    genReport().then(genCheck).then(() => { if (ui.view === 'hoy' && user.gen.state !== genBefore && !$('genCard') && !$('genNote')) render(true); }).catch(() => {});
    const plan = L.planNext(user, C.cat, C.index);   // the next class too, for its title on the home screen
    await preload(user.classes.map(c => c.lesson).concat(plan.n ? plan.skins.concat(plan.fallback || []).map(id => id + '-' + plan.n) : []));
    // A first class that was interrupted (a reload, the phone's back button) goes on where it stopped.
    const cur = readLocal(LKEY);
    if (!user.classes.length && cur && cur.id && !ui.resumed) { ui.resumed = true; ui.firstRun = !!cur.ni; return A.start({ dataset: { v: cur.id } }); }
    go('hoy', { flash: flash || '' });
  }
  function enter(stored) {
    const m = L.migrate(stored);
    if (!m.profile) return startOnboarding(null, readLocal(SKEY));
    if (m.from === 'v1') return startOnboarding(m.profile, readLocal(SKEY));   // version 1: name and "about" kept, set-up to finish
    user = m.profile;
    relearn();
    startApp();
  }
  /* ---------- The owner's sample week (SAMPLE_WEEK above) ----------
     A sample learner who walked weeks 1 and 2 in the topic asked for (and family as their life topic when the topic
     is soccer, as in the plan's worked week), with answers from the lessons' own options and a grandson, Mateo. */
  const SAMPLES = {
    soccer: { name: 'Hernán', g: 'he', topics: ['soccer', 'family'] }, family: { name: 'Rosa', g: 'she', topics: ['family'] },
    cooking: { name: 'Marta', g: 'she', topics: ['cooking'] }, 'daily-life': { name: 'Luis', g: 'he', topics: ['daily-life'] }
  };
  const SAMPLE_PICK = ['Colo-Colo', 'with my family', 'on Sundays', 'my grandkids', 'with my grandkids', 'a grandpa', 'a grandma', 'retired', 'cazuela', 'grandson', 'at home', 'on TV', 'at the market'];
  const SAMPLE_NAME = { person: 'Mateo', pet: 'Luna', team: 'Colo-Colo', place: 'Valparaíso', title: 'Coco', brand: 'Python' };
  function sampleAnswers(lesson, tv) {
    for (const sl of lesson.slots || []) {
      if (tv[sl.id] != null) continue;
      if (sl.type === 'name') tv[sl.id] = sl.id === 'player' ? 'Alexis' : SAMPLE_NAME[sl.name_of] || 'Mateo';
      else { const o = SAMPLE_PICK.map(v => sl.options.find(x => L.optKey(x) === v)).find(Boolean) || sl.options[0]; tv[sl.id] = L.optKey(o); }
    }
    if (L.usesPerson(lesson) && !tv[L.genderKey(lesson)]) tv[L.genderKey(lesson)] = 'he';
  }
  async function sampleProfile(pv) {
    const sample = SAMPLES[pv.tema] || { name: 'Ana', g: 'she', topics: [pv.tema] };
    const p = L.newProfile();
    Object.assign(p, { name: sample.name, door: 'cero', topics: sample.topics.filter(id => L.topicById(C.cat, id)), avatar: { b: '', w: {} } });
    p.set = Object.assign(L.doorDefaults('cero'), { pace: 5, try: false, g: sample.g, snd: 1 });
    user = p; C.lessons = {}; C.raw = {};
    const ids = [], total = L.SESSIONS + 6 * (pv.u - 3) + pv.clase - 1 + (sample.topics.length > 1 ? 3 : 0);   // one class a day, the last one yesterday
    for (let guard = 0; guard < 80; guard++) {
      const plan = L.planNext(p, C.cat, C.index);
      if (plan.finished || (plan.u === pv.u && plan.k >= pv.clase) || plan.u > pv.u) break;
      const day = L.addDays(today(), guard - total), id = plan.b ? plan.id : (plan.main || plan.skins[0] || plan.fallback || plan.others[0]) + '-' + plan.n;
      const lesson = plan.b ? await builtLesson(id, true) : await getLesson(id);
      if (!lesson) break;
      ids.push(id);
      const c = { lesson: id, date: day, t: lesson.title_es, n: 5, values: {} };
      if (lesson.kind === 'lesson') {
        const tv = p.vals[lesson.topic] = p.vals[lesson.topic] || {};
        sampleAnswers(lesson, tv);
        lesson.slots.forEach(sl => { c.values[sl.id] = tv[sl.id]; });
        // Phrases of the weeks before are due now and then; this week's are due today (Tu repaso reads them).
        // Each phrase is due its gap after the day it was learned: older weeks every eight days, this week's daily.
        lesson.phrases.forEach(x => { const gap = plan.u >= pv.u ? 1 : 8, due = L.addDays(day, gap); p.ph[L.phraseKey(id, x.id)] = [day, gap, due, 0]; });
        p.hunt = { l: id, items: lesson.hunt.map(h => ({ en: h.en, es: h.es, say: h.say })) };
      } else {
        const items = uniqueRefs(lesson.review, 'phrases');
        p.cp[plan.b ? id : plan.n] = { d: day, heard: items.length, of: items.length, recall: items.length };
        if (plan.b) Object.assign(c, { refs: lesson.review, qs: lesson.dialogue, ask: lesson.ask });
      }
      p.classes.push(c); C.lessons[id] = lesson;
      // A second topic in weeks 1 and 2 (the plan's learner: soccer, then family) was taken as "otra vuelta".
      const again = !plan.b && plan.n <= 3 && sample.topics[1] && L.hasLesson(C.index, sample.topics[1], plan.n) ? sample.topics[1] + '-' + plan.n : '';
      const al = again && await getLesson(again);
      if (al) {
        const tv = p.vals[al.topic] = p.vals[al.topic] || {};
        sampleAnswers(al, tv);
        p.classes.push({ lesson: again, date: day, t: al.title_es, n: 5, values: Object.fromEntries(al.slots.map(sl => [sl.id, tv[sl.id]])) });
        al.phrases.forEach(x => { p.ph[L.phraseKey(again, x.id)] = [day, 8, L.addDays(day, 8), 0]; });
        C.lessons[again] = al; guard++;
      }
    }
    p.log = p.classes.slice(-5).map(c => ({ d: c.date, w: 'lesson' }));
    p.days = p.log.length;
    return p;
  }
  async function startSample() {
    const pv = SAMPLE_WEEK, key = [pv.tema, pv.u, pv.clase].join('|'), kept = readLocal(GKEY + '-key');
    if (pv.nuevo || kept !== key || !L.migrate(readLocal(GKEY)).profile) {
      writeLocal(LKEY, null);
      let p = null;
      try { p = await sampleProfile(pv); } catch (e) { p = null; }
      if (!p) return go('error');
      writeLocal(GKEY, p); writeLocal(GKEY + '-key', key);
      C.lessons = {}; C.raw = {};
    }
    if (pv.nuevo) { const q = new URLSearchParams(location.search); q.delete('nuevo'); history.replaceState(null, '', location.pathname + '?' + q); }
    enter(readLocal(GKEY));
  }
  views.boot = () => '<p class="soft">Cargando…</p>';
  views.error = () => `<div class="card"><h3>No pude cargar las clases</h3><p class="soft">Revisa tu conexión a internet y vuelve a intentarlo.</p><button class="btn btn-primary full" data-a="reload">Reintentar</button></div>`;
  A.reload = () => location.reload();
  async function boot() {
    if (location.protocol === 'file:') {
      $('view').innerHTML = '<div class="card"><h3>Abre la página desde el servidor</h3><p class="soft">Las clases se leen de la carpeta content/, y eso no funciona abriendo el archivo directamente. Usa python3 tests/local_server.py y entra a http://localhost:8765.</p></div>';
      return;
    }
    ui.loginError = new URLSearchParams(location.search).get('login') === 'error';
    if (location.search && !SAMPLE_WEEK) history.replaceState(null, '', location.pathname);
    try { await loadContent(); } catch (e) { return go('error'); }
    if (SAMPLE_WEEK) { GUEST = true; return startSample(); }
    const local = readLocal(GKEY), hasLocal = !!L.migrate(local).profile;
    api('/auth/providers').then(r => r.json()).then(j => { ui.google = (j.providers || []).includes('google'); if (ui.view === 'landing' || ui.view === 'yo') render(true); }).catch(() => {});
    if (document.cookie.includes('roe_logged_in=1')) {
      try {
        const r = await api('/api/me');
        if (r.ok) {
          const me = await r.json();
          account = me.account;
          if (L.migrate(me.profile).profile) return enter(me.profile);
          if (hasLocal) {   // first sign-in after using the site as a guest: keep what the learner already did
            moveLocal = true;
            enter(local);
            if (user) save();
            return;
          }
          return startOnboarding(null, readLocal(SKEY));
        }
      } catch (e) {}
    }
    if (hasLocal) { GUEST = true; return enter(local); }
    const setup = readLocal(SKEY);
    if (setup && typeof setup.name === 'string' && setup.name.trim()) { GUEST = true; return startOnboarding(null, setup); }   // a first run left half-way
    go('landing');
  }

  window.YEApp = { L, C, ui, A, I, views, $, esc, readLocal, writeLocal, LKEY, today, save, render, go, getLesson, preload, topic, topicLabel, topicName,
    exists, builtLesson, classTag, BUILT_TEXT, SAMPLE_WEEK,
    afterRender, Vfor, needsGate, sayEn, say, listen, stopListening, synth, SR, playBtn, line, resolveRef, uniqueRefs, phraseByKey, classInfo, markedForReview,
    goHome, handoffCard, tutorFlow, recordMilestone, msCard, keepsake, gained, avatarPic, animalGrid, ANIMAL_ASK, setAnimal, searchLinks, interestRow, relearn, gateOf, askOf, petOption, cpLine, copyText,
    get user() { return user; }, boot };
})();
