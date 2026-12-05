/* "Mis frases" and "Mi avance".
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Mis frases ---------- */
views.frases = () => {
  const blocks = user.classes.map((c, ci) => ({ c, info: classInfo(ci) })).filter(x => x.info.lesson && x.info.lesson.kind === 'lesson' && x.info.phrases.length);
  return `<h2 class="q">Mis frases</h2><p class="soft">Todo lo que ya sabes decir de ti. Escucharlas y repetirlas cuenta como tu inglés de hoy.</p>
      ${blocks.length ? blocks.map((b, i) => `${i === 0 || L.unitOf(blocks[i - 1].info.n) !== L.unitOf(b.info.n) ? `<p class="chapter"><b>Semana ${L.unitOf(b.info.n)}</b></p>` : ''}<div class="card"><p class="small soft">${classTag(b.c.lesson)}</p>
        ${b.info.phrases.map(p => `<div class="line"><button class="play" data-a="playMine" data-t="${esc(p.en)}" aria-label="Escuchar">${icon('volume-2')}</button><div><div class="es">${esc(p.es)}</div><div class="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div></div></div>`).join('')}</div>`).join('')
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
