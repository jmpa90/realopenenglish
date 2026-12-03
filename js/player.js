/* Ya Entendí, the lesson player for format 2 (docs/content-spec.md, sections 2.3, 2.5, 4 and 8): a lesson or a
   checkpoint as a row of small screens, then the last screen of the class with the spoken class and the recording. */
(() => {
  'use strict';
  const App = window.YEApp, { L, C, ui, A, I, views, $, esc } = App;
  const U = () => App.user;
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
  async function start(id) {
    const note = ui.startNote || '';
    ui.startNote = '';
    // A topic may ask one question before its first lesson ("¿Tienes mascota?"); the answer comes back here.
    if (App.needsGate(L.lessonParts(id).topic)) return App.go('gate', { gate: { topic: L.lessonParts(id).topic, id, route: null } });
    const lesson = await App.getLesson(id);
    if (!lesson) return App.go('hoy', { flash: 'Esa clase todavía no está lista. Va a aparecer aquí cuando lo esté.' });
    const user = U(), { topic, n } = L.lessonParts(id), set = user.set;
    P = { id, lesson, topic, n, i: 0, known: {}, ext: null, st: {}, missed: 0, cp: { recall: 0, heard: 0 }, review: [], words0: [], items: [], qs: [], ask: [], needG: false, note };
    await App.preload(user.classes.map(c => c.lesson));
    const plan = L.planNext(user, C.cat, C.index);
    if (plan.n === n && plan.fallback === topic) P.why = plan.why;
    const S = [], saved = App.readLocal(App.LKEY), cur = saved && saved.id === id ? saved : null;
    if (lesson.kind === 'checkpoint') {
      P.items = App.uniqueRefs(lesson.review, 'phrases');
      P.qs = App.uniqueRefs(lesson.dialogue, 'dialogue');
      if (!P.items.length) return App.go('hoy', { flash: 'Ese repaso usa tus frases de las clases anteriores, y todavía no tienes ninguna guardada.' });
      S.push({ t: 'intro' });
      P.items.forEach((_, k) => S.push({ t: 'recall', r: k, cp: true }));
      S.push({ t: 'listenIntro' });
      P.items.forEach((_, k) => S.push({ t: 'listen', r: k }));
      P.qs.forEach((_, k) => S.push({ t: 'talk', cq: k }));
      S.push({ t: 'minute' });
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
      P.review = marked.concat(App.uniqueRefs(lesson.review || [], 'phrases').filter(p => !seenKeys.has(p.key))).slice(0, 4);
      if (user.hunt && user.classes.length && !done) S.push({ t: 'hunt' });
      S.push({ t: 'intro' });
      if (P.words0.length) S.push({ t: 'words0' });
      const person = L.usesPerson(lesson), gk = L.genderKey(lesson), tv = user.vals[topic] || {};
      const V0 = App.Vfor(lesson);
      // Saved answers are reused (spec 2.4): only what is still unknown is asked. A class picked up again
      // keeps the questions it started with, so its screens stay the same.
      P.ask = cur && cur.ask ? cur.ask : lesson.slots.map((s, k) => k).filter(k => V0.en[lesson.slots[k].id] == null);
      P.needG = cur && cur.ask ? !!cur.needG : person && !tv[gk];
      lesson.slots.forEach((s, k) => {
        if (P.ask.includes(k)) S.push({ t: 'slot', s: k });
        if (P.needG && s.type === 'name') S.push({ t: 'gender' });
      });
      if (P.needG && !lesson.slots.some(s => s.type === 'name')) S.push({ t: 'gender' });
      P.review.forEach((_, k) => S.push({ t: 'recall', r: k }));
      const all = lesson.phrases.map(p => p.id);
      P.coreFirst = set.pace === 3 || (n >= 8 && n <= 11);                // spec 8: in 8 to 11 everyone gets the core first
      P.core = P.coreFirst ? all.slice(0, 3) : all;
      const cycle = (ids, ext) => {
        if (set.try) ids.forEach(p => S.push({ t: 'try', p, ext }));
        ids.forEach(p => S.push({ t: 'phrase', p, ext }));
        if (!ext) { S.push({ t: 'tip' }); S.push({ t: 'sound' }); }
        lesson.exercises.forEach((e, k) => { if (ids.includes(e.phrase)) S.push({ t: 'ex', e: k, ext }); });
        // A question is asked in the part that teaches its answer: q3 is in the core when a core phrase answers it.
        lesson.dialogue.forEach((q, k) => { if (ids.includes(q.answer)) S.push({ t: 'talk', q: k, ext }); });
      };
      cycle(P.core, false);
      if (P.coreFirst) { S.push({ t: 'ext' }); cycle(all.slice(3), true); }
    }
    P.screens = S;
    // Back from a reload or from another app: continue where it stopped.
    if (cur && cur.len === S.length && cur.i < S.length) { P.i = cur.i; P.known = cur.known || {}; P.ext = cur.ext == null ? null : cur.ext; P.cp = cur.cp || P.cp; }
    else if (cur) App.writeLocal(App.LKEY, null);
    App.go('lesson');
  }
  const skip = s => (s.ext && P.ext !== true) || (s.t === 'phrase' && P.known[s.p]);
  function advance(d) {
    let i = P.i + d;
    while (i >= 0 && i < P.screens.length && skip(P.screens[i])) i += d;
    if (i < 0) return;
    if (i >= P.screens.length) return finish();
    P.i = i; P.st = {};
    App.writeLocal(App.LKEY, { id: P.id, i: P.i, len: P.screens.length, known: P.known, ext: P.ext, cp: P.cp, ask: P.ask, needG: P.needG });
    App.go('lesson');
  }
  A.back = () => advance(-1);
  A.quit = () => App.go('hoy');
  const rerender = () => App.render(true);
  const slotState = () => (P && ui.view === 'lesson' ? P.st : ui.edit);

  /* ---------- Shared pieces ---------- */
  const V = () => App.Vfor(P.lesson);
  const phrase = id => { const p = P.lesson.phrases.find(x => x.id === id); return L.fillItem(p, V(), P.lesson); };
  const nextBtn = (label, off) => `<p style="margin-top:1rem"><button class="btn btn-primary full" id="next" data-a="next" ${off ? 'disabled' : ''}>${label || 'Continuar'}</button></p>`;
  const audioRow = (text, sayText) => `<button class="btn btn-dark full" data-a="play" data-t="${esc(text)}" data-m="both">🔊 Escuchar: lento y después normal</button>
    <div class="row" style="margin-top:.6rem"><button class="btn btn-ghost btn-sm grow" data-a="play" data-t="${esc(text)}" data-m="slow">🐢 Lento</button>
    <button class="btn btn-ghost btn-sm grow" data-a="play" data-t="${esc(text)}" data-m="normal">▶ Normal</button>
    ${READ_ALOUD && sayText && App.synth ? `<button class="btn btn-ghost btn-sm grow" data-a="play" data-t="${esc(sayText)}" data-m="read">Así se lee</button>` : ''}</div>`;
  const esLine = (es, st) => (U().set.es === 'tap' && !st.es ? '<button class="link" data-a="showEs">Ver en español</button>' : `<div class="es">${esc(es)}</div>`);
  A.showEs = () => { P.st.es = true; rerender(); };
  /* Saying it aloud. Recognition, where there is one, shows what it heard and never grades or blocks:
     "Lo dije en voz alta" is always there, and becomes the main button after two misses (spec 2.5). */
  function sayArea(keywords) {
    const st = P.st, mic = App.SR && U().set.mode === 'mic';
    if (st.ok) return `<div class="fb ok">✓ Escuché: «${esc(st.heard)}»</div>${nextBtn()}`;
    const micMain = mic && (st.misses || 0) < 2;
    P.keywords = keywords;
    return `${st.misses ? `<div class="fb soft">${st.heard ? 'Escuché: «' + esc(st.heard) + '». ' : ''}El micrófono no captó bien. Sigamos.</div>` : ''}
      <div class="stack" style="margin-top:1rem">
      ${mic ? `<button class="btn ${micMain ? 'btn-primary' : 'btn-ghost'} full ${st.listening ? 'live' : ''}" data-a="mic">${st.listening ? '🎤 Escuchando…' : '🎤 Decirla al micrófono'}</button>` : ''}
      <button class="btn ${micMain ? 'btn-ghost' : 'btn-primary'} full" id="said" data-a="next">Lo dije en voz alta ✓</button></div>
      ${!mic && App.SR ? '<p><button class="link small" data-a="micOn">Probar con el micrófono</button></p>' : ''}`;
  }
  A.micOn = () => { U().set.mode = 'mic'; App.save(); rerender(); };
  A.mic = () => {
    const st = P.st;
    st.listening = true; rerender();
    const miss = heard => {
      st.listening = false; st.heard = heard || ''; st.misses = (st.misses || 0) + 1;
      if (st.misses === 2 && ++P.missed >= 3) { U().set.mode = 'said'; App.save(); }   // the microphone is not helping this learner
      if (P.st === st) rerender();
    };
    App.listen('en-US', t => { if (L.heardOk(t, P.keywords || [])) { st.listening = false; st.heard = t; st.ok = true; if (P.st === st) rerender(); } else miss(t); }, () => miss(''));
  };
  const head = (title, k, of) => `<div class="step">${title}${of > 1 ? ` · ${k} de ${of}` : ''}</div>`;
  const count = (t, s, ext) => { const same = P.screens.filter(x => x.t === t && !!x.ext === !!ext && !skip(x)); return [same.indexOf(s) + 1, same.length]; };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* A question the learner answers by tapping or by giving a name. Used in lessons and in "Lo que sé de ti". */
  function slotForm(slot, cur, g) {
    const st = slotState();
    if (st.val === undefined) {
      st.val = cur == null ? '' : cur;
      st.other = slot.type === 'choice' && !!cur && !L.optionOf(slot, cur);
    }
    const input = (ph, max) => `<div class="row"><input class="field grow" id="slotIn" data-i="slotIn" maxlength="${max}" placeholder="${esc(ph)}" value="${esc(st.other || slot.type === 'name' ? st.val : '')}" autocomplete="off">
      ${App.SR ? `<button class="btn btn-ghost btn-sm ${st.dict ? 'live' : ''}" data-a="slotDictate" aria-label="Dictar">🎤</button>` : ''}</div>`;
    if (slot.type === 'name') return `<h2 class="q">${esc(slot.ask_es)}</h2>${input(slot.placeholder_es || 'Escribe el nombre', slot.max || 24)}
      <p class="small soft">Es lo único que se escribe${App.SR ? '; también puedes dictarlo con el micrófono' : ''}.</p>`;
    return `<h2 class="q">${esc(slot.ask_es)}</h2><div class="stack">
      ${slot.options.map(o => `<button class="opt ${!st.other && st.val === L.optKey(o) ? 'sel' : ''}" data-a="slotPick" data-v="${esc(L.optKey(o))}">${esc(g ? L.genderize(o.es, g) : o.es)}</button>`).join('')}
      ${slot.other ? `<button class="opt ${st.other ? 'sel' : ''}" data-a="slotOther">Otro</button>${st.other ? input('Escribe el nombre', 24) : ''}` : ''}</div>`;
  }
  const slotOk = () => { const b = $('next'); if (b) b.disabled = !L.cleanValue(slotState().val || ''); };
  A.slotPick = el => { const st = slotState(); st.val = el.dataset.v; st.other = false; rerender(); };
  A.slotOther = () => { const st = slotState(); st.other = true; st.val = ''; rerender(); const f = $('slotIn'); if (f) f.focus(); };
  I.slotIn = el => { slotState().val = el.value; slotOk(); };
  A.slotDictate = () => {
    const st = slotState(); st.dict = true; rerender();
    App.listen('es-CL', t => { st.dict = false; st.val = L.cleanValue(t.replace(/[.]$/, ''), 24); rerender(); }, () => { st.dict = false; rerender(); });
  };
  function saveSlot(topicId, slot, st) {
    const user = U(), v = L.cleanValue(st.val, slot.max || 24);
    if (!v) return false;
    (user.vals[topicId] = user.vals[topicId] || {})[slot.id] = v;
    App.save();
    return true;
  }
  A.slotSave = () => { if (saveSlot(P.topic, P.lesson.slots[P.screens[P.i].s], P.st)) advance(1); };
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
      <div class="nav-row"><button class="btn btn-ghost" data-a="tab" data-v="yo">Cancelar</button><button class="btn btn-primary grow" id="next" data-a="factSave" ${L.cleanValue(e.val || '') ? '' : 'disabled'}>Guardar</button></div>`;
  };
  A.factSave = () => { if (saveSlot(ui.edit.topic, ui.edit.slot, ui.edit)) App.go('yo'); };

  /* ---------- The screens ---------- */
  const SCREEN = {
    hunt: () => {
      const user = U(), st = P.st;
      if (st.done) return `<div class="step">¿Te pasó?</div>${st.new ? App.msCard('caught_word') : '<div class="fb ok">Anotado. Cada palabra que reconoces afuera vale más que una clase.</div>'}${nextBtn()}`;
      st.sel = st.sel || [];
      return `<div class="step">¿Te pasó?</div><h2 class="q">¿Escuchaste alguna?</h2>
        <p class="soft">La clase pasada te pedí poner atención a estas palabras en inglés de verdad: una canción, un video, una serie. Toca las que escuchaste.</p>
        <div class="stack">${user.hunt.items.map((h, k) => `<button class="opt ${st.sel.includes(k) ? 'sel' : ''}" data-a="huntPick" data-v="${k}"><span><b>${esc(h.en)}</b><small>${esc(h.es)}</small></span></button>`).join('')}</div>
        <div class="stack" style="margin-top:1rem"><button class="btn btn-primary full" data-a="huntYes" ${st.sel.length ? '' : 'disabled'}>Sí, la escuché</button>
        <button class="btn btn-ghost full" data-a="next">Todavía no</button></div>`;
    },
    intro: () => {
      const l = P.lesson, cp = l.kind === 'checkpoint', mins = cp ? 'Unos diez minutos.' : U().set.pace === 3 ? 'Unos seis minutos.' : 'Unos diez minutos.';
      return `<div class="step">Tu clase de hoy</div><p class="small soft">${App.topicLabel(P.topic)} · clase ${P.n}</p><h2 class="q">${esc(l.title_es)}</h2>
        <div class="card" style="margin-top:1rem"><p>${esc(l.goal_es)}</p><p class="small soft">${mins} Todo se dice en voz alta, y nadie te pone nota.</p></div>
        ${P.note ? `<div class="notice small">${esc(P.note)}</div>` : ''}${P.why === 'ends' ? '<div class="notice small">Tu tema llega hasta aquí por ahora. Seguimos con tu día a día.</div>' : ''}${nextBtn('Empezar')}`;
    },
    words0: () => `<div class="step">Antes de empezar</div><h2 class="q">Palabras de este tema</h2>
      <p class="soft">Este tema es nuevo para ti. Estas son sus palabras de las clases anteriores: tócalas para escucharlas.</p>
      <div class="card">${P.words0.map(w => `<div class="line">${App.playBtn(w.en, 'both')}<div><div class="en">${esc(w.en)}</div><div class="say">${esc(w.say)}</div><div class="es">${esc(w.es)}</div></div></div>`).join('')}</div>${nextBtn()}`,
    slot: s => {
      const slot = P.lesson.slots[s.s], tv = U().vals[P.topic] || {};
      return `<div class="step">Cuéntame de ti</div>${slotForm(slot, tv[slot.id], V().g)}
        <p style="margin-top:1rem"><button class="btn btn-primary full" id="next" data-a="slotSave" ${L.cleanValue(P.st.val || '') ? '' : 'disabled'}>Continuar</button></p>`;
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
      return `${head('Escucha y repite', k, of)}
        <div class="card phrase">${esLine(p.es, P.st)}<div class="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div></div>
        ${App.synth ? audioRow(p.en, p.say) : '<div class="fb soft">Este navegador no puede leer en voz alta. Lee la línea azul: así suena.</div>'}
        <p class="soft" style="margin-top:1rem">Ahora dila tú en voz alta, las veces que quieras.</p>
        ${sayArea(L.phraseKeywords(item, vals))}
        ${words.length ? `<div class="card" style="margin-top:1rem"><p class="small soft"><b>Palabras nuevas</b></p>${words.map(w => `<div class="line">${App.playBtn(w.en, 'slow')}<div><div class="en">${esc(w.en)}</div><div class="say">${esc(w.say)}</div><div class="es">${esc(w.es)}</div>${w.note_es ? `<div class="small soft">${esc(w.note_es)}</div>` : ''}</div></div>`).join('')}</div>` : ''}`;
    },
    tip: () => {
      const t = P.lesson.tip;
      return `<div class="step">Fíjate</div><h2 class="q">${esc(t.title_es)}</h2><div class="card warm" style="margin-top:1rem"><p>${esc(t.text_es)}</p></div>
        <div class="card">${t.phrases.map(id => App.line(phrase(id))).join('')}</div>${nextBtn()}`;
    },
    sound: () => {
      const t = P.lesson.sound;
      return `<div class="step">Fíjate en este sonido</div><h2 class="q">${esc(t.title_es)}</h2><div class="card warm" style="margin-top:1rem"><p>${esc(t.text_es)}</p></div>
        <div class="card">${t.words.map(w => `<div class="line">${App.playBtn(w.en, 'both')}<div><div class="en">${esc(w.en)}</div><div class="say">${esc(w.say)}</div></div></div>`).join('')}</div>${nextBtn()}`;
    },
    ex: s => {
      const e = P.lesson.exercises[s.e], item = P.lesson.phrases.find(x => x.id === e.phrase), vals = V(), p = L.fillItem(item, vals, P.lesson), st = P.st, [k, of] = count('ex', s, s.ext);
      const pool = () => { const taught = P.ext === true ? P.lesson.phrases : P.lesson.phrases.filter(x => P.core.includes(x.id)); return shuffle(taught.filter(x => x.id !== e.phrase)).slice(0, 2).map(x => L.fillItem(x, vals, P.lesson)); };
      const done = st.ok ? `<div class="fb ok">✓ Eso es. <b>${esc(p.en)}</b></div>${nextBtn()}` : st.miss ? '<div class="fb soft">Casi. Prueba con otra.</div>' : '';
      const opts = (list, big) => `<div class="stack">${list.map((o, i) => `<button class="opt ${st.ok && o.right ? 'ok' : ''} ${st.tried && st.tried.includes(i) ? 'no' : ''}" data-a="exPick" data-v="${i}" ${st.ok || (st.tried && st.tried.includes(i)) ? 'disabled' : ''} ${big ? 'style="font-size:1.1rem"' : ''}>${esc(o.text)}</button>`).join('')}</div>`;
      if (e.type === 'choose_meaning') {
        if (!st.opts) { st.opts = shuffle([{ text: p.es, right: true }].concat(pool().map(x => ({ text: x.es })))); st.auto = p.en; }
        return `${head('Practica', k, of)}<p class="soft">¿Qué significa?</p><div class="card phrase"><div class="en">${esc(p.en)}</div>${App.playBtn(p.en, 'normal')}</div>${opts(st.opts)}${done}`;
      }
      if (e.type === 'choose_phrase') {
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
      return `${head('Conversa', k, of)}<p class="soft">Te hago una pregunta en inglés. Respóndela en voz alta con tu frase.</p>
        <div class="card phrase"><div class="en">${esc(q.en)}</div><div class="say">${esc(q.say)}</div>${esLine(q.es, st)}
        <p>${App.synth ? `<button class="btn btn-ghost btn-sm" data-a="play" data-t="${esc(q.en)}" data-m="both">🔊 Escuchar la pregunta</button>` : ''}</p></div>
        <p class="small soft" style="margin-bottom:0">Tu respuesta:</p><div class="cue" style="padding:.4rem">${esc(ans.es)}</div>
        ${st.help ? `<div class="card phrase"><div class="en">${esc(ans.en)}</div><div class="say">${esc(ans.say)}</div>${App.playBtn(ans.en, 'both')}</div>` : '<p class="center"><button class="link" data-a="help">Ver mi frase en inglés</button></p>'}
        ${sayArea(keywords)}`;
    },
    ext: () => {
      const five = U().set.pace === 5;
      return `<div class="step">Ya tienes lo principal</div><h2 class="q">¿Seguimos con dos frases más?</h2>
        <p class="soft">Lo que hiciste ya es una clase completa. Hay dos frases más sobre lo mismo: son unos cuatro minutos.</p>
        <div class="stack"><button class="btn ${five ? 'btn-primary' : 'btn-ghost'} full" data-a="ext" data-v="1">Sí, dos frases más</button>
        <button class="btn ${five ? 'btn-ghost' : 'btn-primary'} full" data-a="ext" data-v="0">Terminar aquí</button></div>`;
    },
    listenIntro: () => `<div class="step">Escucha</div><h2 class="q">Ahora, sin el español</h2>
      <p>Vas a oír tus frases en inglés, una por una, sin verlas escritas. Después de cada una me dices si la entendiste.</p>
      <p class="soft">No es una prueba: sirve para que tú veas cuánto entiendes ya de oído.</p>${nextBtn('Empezar')}`,
    listen: s => {
      const p = P.items[s.r], st = P.st, [k, of] = count('listen', s);
      if (st.auto === undefined) st.auto = p.en;
      return `${head('Escucha', k, of)}<p class="soft">Escucha la frase. ¿La entendiste?</p>
        ${App.synth ? `<div class="row"><button class="btn btn-dark grow" data-a="play" data-t="${esc(p.en)}" data-m="normal">🔊 Otra vez</button><button class="btn btn-ghost grow" data-a="play" data-t="${esc(p.en)}" data-m="slow">🐢 Más lento</button></div>`
        : `<div class="card phrase"><div class="en">${esc(p.en)}</div><div class="small soft">Este navegador no puede leer en voz alta: léela tú.</div></div>`}
        ${st.ans == null ? `<div class="opts2" style="margin-top:1.2rem"><button class="btn btn-ghost" data-a="listenAns" data-v="0">No la entendí</button><button class="btn btn-primary" data-a="listenAns" data-v="1">La entendí</button></div>`
        : `<div class="card phrase" style="margin-top:1rem"><div class="en">${esc(p.en)}</div><div class="es">${esc(p.es)}</div></div>
          <div class="fb ${st.ans ? 'ok' : 'soft'}">${st.ans ? '✓ Entendida sin ver el español.' : 'Va a volver en tu repaso de cada día.'}</div>${nextBtn()}`}`;
    },
    minute: () => `<div class="step">${P.n === 12 ? 'Mi semana' : 'Yo en un minuto'}</div><h2 class="q">Ahora, todas seguidas</h2>
      <p class="soft">Di tus frases una tras otra, en voz alta, como si te presentaras a alguien. Sin apuro; puedes mirarlas.</p>
      <div class="card">${P.items.map(p => `<div class="line"><div><div class="en">${esc(p.en)}</div><div class="es">${esc(p.es)}</div></div></div>`).join('')}</div>${nextBtn('Listo, las dije')}`
  };
  A.huntPick = el => { const st = P.st, k = +el.dataset.v; st.sel = st.sel.includes(k) ? st.sel.filter(x => x !== k) : st.sel.concat(k); rerender(); };
  A.huntYes = () => {
    const st = P.st, words = st.sel.map(k => U().hunt.items[k].en).join(', ');
    st.new = App.recordMilestone('caught_word', 'Escuché: ' + words); st.done = true; rerender();
  };
  A.reveal = () => { const s = P.screens[P.i]; P.st.shown = true; App.sayEn((s.t === 'try' ? phrase(s.p) : s.cp ? P.items[s.r] : P.review[s.r]).en, 'normal'); rerender(); };
  A.recallAns = el => {
    const s = P.screens[P.i], p = s.cp ? P.items[s.r] : P.review[s.r], hit = el.dataset.v === '1';
    L.recallResult(U(), p.key, hit, App.today());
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
  A.ext = el => { P.ext = el.dataset.v === '1'; advance(1); };
  A.listenAns = el => {
    const s = P.screens[P.i], p = P.items[s.r], user = U();
    P.st.ans = el.dataset.v === '1';
    if (P.st.ans) { P.cp.heard++; if (!user.hid.includes(p.key)) user.hid.push(p.key); }
    else L.recallResult(user, p.key, false, App.today());
    App.save(); rerender();
  };

  views.lesson = () => {
    const s = P.screens[P.i], html = SCREEN[s.t](s), pct = Math.round(100 * P.i / P.screens.length);
    return `<div class="lhead"><button class="btn btn-ghost btn-sm" data-a="back" ${P.i ? '' : 'disabled'} aria-label="Atrás">‹</button>
      <div class="lbar"><i style="width:${pct}%"></i></div><button class="btn btn-ghost btn-sm" data-a="quit">Salir</button></div><div id="screen" data-t="${s.t}">${html}</div>`;
  };
  // A question, or a phrase to recognise, is said once when its screen arrives.
  App.afterRender.push(() => {
    if (ui.view !== 'lesson' || !P || !P.st.auto) return;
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
    const user = U(), l = P.lesson, day = App.today(), cp = l.kind === 'checkpoint';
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
    const firstCp = cp && !user.cp[P.n];
    if (cp) user.cp[P.n] = { d: user.cp[P.n] ? user.cp[P.n].d : day, heard: P.cp.heard, of: P.items.length, recall: P.cp.recall };
    else {
      l.phrases.slice(0, taught).forEach(p => L.learn(user, L.phraseKey(l.id, p.id), day));
      if (isNew) {
        user.hunt = { l: l.id, items: l.hunt.map(h => ({ en: h.en, es: h.es, say: h.say })) };
        user.say = L.phraseKey(l.id, 'p1');
      }
      // A learner on three phrases who keeps asking for the other two is moved to five (plan, section 4: "behaviour").
      if (user.set.pace === 3) { user.extRun = P.ext === true ? (user.extRun || 0) + 1 : 0; if (user.extRun >= 2) { user.set.pace = 5; user.extRun = 0; } }
      // Their topics stop before this session: the owner learns where depth is missing (spec 7.3).
      const own = L.ownTopics(user);
      if (!own.includes(P.topic)) own.filter(id => App.topic(id).sessions < P.n && !user.wanted.includes(id)).forEach(id => user.wanted.push(id));
    }
    L.addLog(user, day, 'lesson');
    if (firstCp) App.gained('checkpoint', P.n);   // the animal keeps something of a checkpoint; a lesson leaves nothing
    App.writeLocal(App.LKEY, null);
    C.lessons[l.id] = l;
    App.save();
    const ci = user.classes.indexOf(c);
    P = null;
    App.go('class', { ci, fresh: true, pickSay: false });
  }

  /* ---------- The last screen of a class: "Ya puedes decir", the hunt, the spoken class, the recording ---------- */
  const WHEN = ['en la mañana', 'a mediodía', 'en la tarde', 'en la noche'];
  views.class = () => {
    const user = U(), ci = ui.ci, c = user.classes[ci], info = App.classInfo(ci), l = info.lesson, latest = ci === user.classes.length - 1;
    const back = '<p style="margin-top:1rem"><button class="btn btn-ghost full" data-a="home">Volver al inicio</button></p>';
    if (!l) return `<div class="card"><p class="soft">No pude abrir esta clase ahora. Revisa tu conexión.</p></div>${back}`;
    const hello = ui.fresh ? `<div class="card quiet center"><div style="font-size:2rem">🎉</div><h3>¡Clase terminada, ${esc(user.name)}!</h3></div>` : `<p class="small soft">${App.topicLabel(info.topic)} · clase ${info.n} · ${L.niceDay(c.date)}</p>`;
    const rec = (info.n === 1 || l.kind === 'checkpoint') ? '<div id="recorder"></div>' : '';
    if (l.kind === 'checkpoint') {
      const r = user.cp[info.n] || { heard: 0, of: 0, recall: 0 }, weak = r.of && (r.heard < r.of * 2 / 3 || r.recall < r.of * 2 / 3);
      // Otra vuelta after a weak checkpoint: a session it reviewed, in another of the learner's topics. Never a gate.
      const have = new Set(user.classes.map(x => x.lesson)), again = [];
      for (const k of L.CHECKPOINTS[info.n] || []) for (const id of L.ownTopics(user)) if (L.hasLesson(C.index, id, k) && !have.has(id + '-' + k) && again.length < 3) again.push({ topic: id, n: k });
      return `${hello}<div class="step">${esc(l.title_es)}</div>
        <div class="card" id="cpResult"><h3>Entendiste ${r.heard} de ${r.of} sin ver el español.</h3><p>De memoria dijiste ${r.recall} de ${r.of} frases.</p>
        <p class="small soft">Las que faltaron vuelven en tu repaso de cada día.</p>
        <div class="keepsake">${App.keepsake('checkpoint', info.n, 'Tu animal guarda un recuerdo de este repaso:')}</div></div>
        ${weak && ui.fresh ? `<div class="card warm"><h3>Si quieres, otra vuelta</h3><p>Antes de seguir puedes repetir una clase anterior${again.length ? ' con otro de tus temas' : ''} para reforzar. No es obligación: tu próxima clase está disponible igual.</p>
          ${again.length ? '<div class="stack">' + again.map(x => `<button class="btn btn-ghost full" data-a="start" data-v="${x.topic}-${x.n}">Clase ${x.n} · ${App.topicLabel(x.topic)}</button>`).join('') + '</div>' : '<p class="small soft">Las encuentras en «Mi avance», con el botón Repetir.</p>'}</div>` : ''}
        ${info.n === 6 && user.set.es === 'show' && ui.fresh ? `<div class="card" id="esOffer"><h3>¿Probamos con el español escondido?</h3><p class="soft">Desde ahora puedes ver primero la frase en inglés y mirar el español solo si lo necesitas, con un toque.</p>
          <div class="opts2"><button class="btn btn-ghost" data-a="esOffer" data-v="show">No, déjalo visible</button><button class="btn btn-primary" data-a="esOffer" data-v="tap">Sí, probemos</button></div></div>` : ''}
        <div class="card"><p class="small soft"><b>Tus frases</b></p>${info.phrases.map(p => App.line(p)).join('')}</div>
        ${latest ? App.handoffCard(ci) : ''}${rec}${back}`;
    }
    const sayKey = user.say && user.say.startsWith(l.id + '.') ? user.say : L.phraseKey(l.id, 'p1');
    const sayP = info.phrases.find(p => p.key === sayKey) || info.phrases[0];
    const tomorrow = L.addDays(App.today(), 1), chosen = user.when.startsWith(tomorrow + '|') ? user.when.split('|')[1] : '';
    const links = App.searchLinks();
    return `${hello}<div class="step">Ya puedes decir</div>
      <div class="card" id="mine">${info.phrases.map(p => App.line(p)).join('')}</div>
      ${latest && sayP ? `<div class="card warm" id="sayToday"><h3>Dile una frase a alguien hoy</h3><p class="small soft">A alguien de tu casa, en un mensaje de voz, a quien quieras. Es el primer paso para que el inglés sea tuyo.</p>
        ${ui.pickSay ? `<div class="stack">${info.phrases.map(p => `<button class="opt ${p.key === sayKey ? 'sel' : ''}" data-a="sayPick" data-v="${esc(p.key)}">${esc(p.en)}</button>`).join('')}</div>`
        : `${App.line(sayP)}<p><button class="link small" data-a="sayOther">Elegir otra frase</button></p>`}</div>` : ''}
      ${l.hunt ? `<div class="card" id="huntCard"><h3>Esta semana, escucha:</h3>
        ${l.hunt.map(h => `<div class="line">${App.playBtn(h.en, 'both')}<div><div class="en">${esc(h.en)}</div><div class="say">${esc(h.say)}</div><div class="es">${esc(h.es)}${h.heard ? ' · solo para reconocerla, no tienes que decirla' : ''}</div></div></div>`).join('')}
        <p class="small soft">En canciones, videos o series. En tu próxima clase te voy a preguntar si escuchaste alguna.</p>
        ${links ? `<p class="small soft">Para buscar en YouTube:</p><div class="chips">${links}</div>` : ''}</div>` : ''}
      ${latest ? `<div class="card" id="whenCard"><h3>¿Mañana en qué momento?</h3><p class="small soft">Cinco minutos de inglés: tu repaso, una canción o un video.</p>
        <div class="chips">${WHEN.map(w => `<button class="chip ${chosen === w ? 'sel' : ''}" data-a="when" data-v="${w}">${w[0].toUpperCase() + w.slice(1)}</button>`).join('')}</div>
        ${chosen ? `<p class="small">Listo: mañana ${esc(chosen)}.</p>` : ''}</div>` : ''}
      ${latest ? App.handoffCard(ci) : ''}${rec}${back}`;
  };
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
      <p><button class="btn ${recorder ? 'btn-primary live' : 'btn-dark'} full" data-a="rec">${recorder ? '⏹ Detener y guardar' : '⏺ Grabar'}</button></p>
      ${ui.recMsg ? `<div class="fb soft">${ui.recMsg}</div>` : ''}${list}</div>`;
  }
  A.rec = async () => {
    if (recorder) { recorder.stop(); return; }
    ui.recMsg = '';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), chunks = [];
      const r = recorder = new MediaRecorder(stream);
      const label = 'Clase ' + L.lessonParts(U().classes[ui.ci].lesson).n;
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
