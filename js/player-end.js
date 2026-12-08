/* Ya Entendí, the last screens of a class (js/player.js plays the class and opens them): today's page with the class's
   stamp, struck by the learner, and what they can say now (js/app/bitacora.js), then at most one optional thing (the
   spoken class, or the animal at the end of a week), then home; a class opened again from the logbook; and the
   recordings, kept on this device only.
   Its own closure, loaded after js/player.js, which it shares nothing with but window.YEApp (docs/architecture.md). */
(() => {
  'use strict';
  const App = window.YEApp, { L, C, ui, A, views, $, esc } = App;
  const U = () => App.user, rerender = () => App.render(true);
  // The action bar of a step (as in js/player.js): the way on stays at the bottom of the screen.
  const bar = inner => `<div class="fwd">${inner}</div>`;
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
      // rof: how many were said from memory (Tu minuto says half of its phrases and hears the other half)
      const r = user.cp[info.built ? c.lesson : info.n] || { heard: 0, of: 0, recall: 0 }, rof = r.rof || r.of, weak = r.of && (r.heard < r.of * 2 / 3 || r.recall < rof * 2 / 3);
      // Otra vuelta after a weak checkpoint: a session it reviewed, in another of the learner's topics. Never a gate.
      const have = new Set(user.classes.map(x => x.lesson)), again = [];
      const reviewed = info.built ? L.unitSteps(info.built.u).filter(x => x.n).map(x => x.n) : L.CHECKPOINTS[info.n] || [];
      // The end of a week names the next one (plan 3.5).
      const nextU = info.built && info.built.b === 'minuto' ? info.built.u + 1 : info.n === L.SESSIONS ? 3 : 0;
      const nextWeek = nextU && nextU <= L.LAST_UNIT ? `<p id="nextWeek">La próxima semana: «${esc(L.UNIT_NAMES[nextU - 1])}».</p>` : '';
      for (const k of reviewed) for (const id of L.ownTopics(user)) if (L.hasLesson(C.index, id, k) && !have.has(id + '-' + k) && again.length < 3) again.push({ topic: id, n: k });
      return `<div class="step">${esc(l.title_es)}</div>
        <div class="card" id="cpResult"><h3>${esc(App.cpLine(r) || 'Repaso terminado.')}</h3>
        <p>${r.of && r.recall >= rof ? 'Y las dijiste todas de memoria.' : 'Las que no salieron de memoria o de oído vuelven en tu repaso de cada día.'}</p>${nextWeek}</div>
        ${weak && ui.fresh && !(info.built && info.built.b === 'vuelta') ? `<div class="card warm"><h3>Si quieres, otra vuelta</h3><p>Antes de seguir puedes repetir una clase anterior${again.length ? ' con otro de tus temas' : ''} para reforzar. No es obligación: tu próxima clase está disponible igual.</p>
          ${again.length ? '<div class="stack">' + again.map(x => `<button class="btn btn-ghost full" data-a="start" data-v="${x.topic}-${x.n}"><span>${App.classTag(x.topic + '-' + x.n)}</span></button>`).join('') + '</div>' : '<p class="small soft">Las encuentras en «Mi bitácora»: abre el día de la clase y toca «Repetir esta clase».</p>'}</div>` : ''}
        ${info.n === 6 && user.set.es === 'show' && ui.fresh ? `<div class="card" id="esOffer"><h3>¿Probamos con el español escondido?</h3><p class="soft">Desde ahora puedes ver primero la frase en inglés y mirar el español solo si lo necesitas, con un toque.</p>
          <div class="opts2"><button class="btn btn-ghost" data-a="esOffer" data-v="show">No, déjalo visible</button><button class="btn btn-ghost" data-a="esOffer" data-v="tap">Sí, probemos</button></div></div>` : ''}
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
      const onward = label => bar(`<button class="btn btn-primary full" id="cnext" data-a="cnext">${label || (lastStep ? 'Listo, volver al inicio' : 'Continuar')}</button>`);
      const said = ui.flash ? `<div class="notice">${esc(ui.flash)}</div>` : '';
      /* The class ends on today's page (docs/ux-bitacora.md, js/app/bitacora.js): its stamp settles into the frame and
         the learner strikes the postmark («Timbrar»). Then what it leaves: the line in their own voice, the other
         phrases of the class with their sound («¡Clase terminada!» and «Ya puedes decir» said all of them), or the
         result of a review; and the way on. */
      if (step === 'done') {
        const said = App.sayOf(ci), rest = cpc ? [] : info.phrases.filter(p => p.key !== said.key);
        return App.ritual(ci, { onward: lastStep ? 'Listo, volver al inicio' : 'Continuar',
          after: cpc ? cpResult() : rest.length ? `<div class="also-said" id="mine"><p class="said">Y también:</p>${rest.map(p => App.line(p)).join('')}</div>` : '' });
      }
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
  // The words to listen for this week, shown on the class's own page: the next class may ask about them (tester B-9).
  App.afterRender.push(() => {
    const user = U(), c = ui.view === 'class' && user && user.classes[ui.ci];
    if (c && $('huntCard') && user.hunt && user.hunt.l === c.lesson && !user.hunt.seen) { user.hunt.seen = 1; App.save(); }
  });

  App.boot();
})();
