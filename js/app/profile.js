/* "Sobre mí": name, door, topics, "Lo que sé de ti", settings, account.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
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
  /* In groups, for a learner who comes here for one thing (tester round 3, m10: 11.8 screens at 150 %, «Tamaño de la
     letra» on the eighth): how the classes read and sound first, then the reminder, then what the classes know of the
     learner; what is rarely changed waits closed, under «Lo que sé de ti» and «Más ajustes» (each stays open while the
     learner changes something in it). */
  const open = id => ((ui.yoOpen || {})[id] ? 'open' : '');
  // The size in use is marked; while it follows the phone's own size (js/app/render.js, phonePx), one line says so.
  const phone = L.bigFollows(s) && phonePx() ? '<p class="small soft" id="bigPhone">Igual que en tu teléfono.</p>' : '';
  return `<div class="hello"><h2 class="q">Sobre mí</h2><span class="person" aria-hidden="true"><img src="assets/people/cafe.svg" alt="" width="76" height="92"></span></div>
      <div class="card" id="settings"><h2>Mis clases</h2>
        <p><b>Tamaño de la letra</b></p>${pick('setBig', [[0, 'Normal'], [1, 'Grande'], [2, 'Muy grande']], bigNow())}${phone}
        <p><b>Velocidad del audio</b></p>${pick('setSpeed', SPEEDS.map((x, i) => [i, x[0]]), speed < 0 ? 0 : speed)}
        ${sfxRow()}</div>
      <div class="card" id="reminder"><h2>Recordatorio</h2><p class="small soft">Si quieres, dime cuándo te viene bien mañana y te lo recuerdo aquí al entrar.</p>
        <div class="chips">${WHEN.map(w => `<button class="chip ${remindAt() === w ? 'sel' : ''}" data-a="setWhen" data-v="${w}">${w[0].toUpperCase() + w.slice(1)}</button>`).join('')}</div></div>
      <div class="card"><h2>Mi nombre</h2><input class="field" id="nameEdit" aria-label="Mi nombre" maxlength="30" value="${esc(user.name)}"><p><button class="btn btn-ghost btn-sm" data-a="nameSave">Guardar</button></p></div>
      <div class="card" id="animalMine"><h2>Mi animal</h2>${myAnimal() ? `<div class="row">${avatarPic(myAnimal().id, 'md')}<div class="grow"><b>${esc(myAnimal().name)}</b>
          <div class="small soft">Va contigo en tu bitácora.</div></div></div>
          <p><button class="btn btn-ghost btn-sm" data-a="animalEdit">Cambiar de animal</button></p>`
      : `<p class="small soft">Un animal que va contigo en esta página. Es opcional.</p><p><button class="btn btn-ghost btn-sm" data-a="animalEdit">Elegir un animal</button></p>`}</div>
      <div class="card"><h2>Mis temas</h2><div class="chips">${L.myTopics(user).map(id => `<span class="chip on">${topicLabelPlain(id)}</span>`).join('')}${rows.map(r => `<span class="chip on"><span aria-hidden="true">⭐</span> ${esc(r.name_es)}</span>`).join('')}</div>
        ${ownList()}${laterList()}
        ${user.about ? `<p class="small soft">Lo que me contaste: «${esc(user.about)}»</p>` : ''}
        <p><button class="btn btn-ghost btn-sm" data-a="topicsEdit">Cambiar mis temas</button></p></div>
      <details class="card" id="knownFacts" ${open('knownFacts')}><summary>Lo que sé de ti</summary><p class="small soft">Tus frases se arman con esto. Puedes cambiarlo cuando quieras.</p>${knownFacts() || '<p class="soft">Todavía nada. Aparece aquí cuando respondas las preguntas de tu primera clase.</p>'}</details>
      <details class="card" id="moreSettings" ${open('moreSettings')}><summary>Más ajustes</summary>
        <p><b>Frases por clase</b></p>${pick('setPace', [[3, 'Tres (unos 6 minutos)'], [5, 'Cinco (unos 10 minutos)']], s.pace)}
        <p><b>Para decir las frases</b></p>${pick('setMode', (SR && !IN_APP ? [['mic', icon('mic') + 'Con micrófono']] : []).concat([['said', 'Toco «Ya la dije»']]), s.mode)}
        <p><b>Intentar cada frase antes de verla</b></p>${pick('setTry', [[1, 'Sí'], [0, 'No']], s.try ? 1 : 0)}
        ${user.cp[6] || s.es === 'tap' ? `<p><b>El español de cada frase</b></p>${pick('setEs', [['show', 'Siempre visible'], ['tap', 'Lo veo con un toque']], s.es)}` : ''}
        <p><b>Mi punto de partida</b> <span class="small soft">(no es una prueba y no hay respuesta mala)</span></p><div class="stack">${L.DOORS.map(d => `<button class="opt ${user.door === d.id ? 'sel' : ''}" data-a="setDoor" data-v="${d.id}"><span class="e">${icon(d.icon)}</span><span>${d.label}${d.hint ? `<small>${d.hint}</small>` : ''}</span></button>`).join('')}</div>
        <p><b>Mis frases en español se escriben</b></p>${pick('setG', L.LEARNER_G, s.g)}
        <p><b>El profesor de ChatGPT me trata de</b></p>${pick('setUsted', [[0, 'Tú'], [1, 'Usted']], s.usted === 1 || s.usted === 0 ? s.usted : '')}</details>
      ${mailCard()}
      <div class="card"><h2>Mi cuenta</h2>${GUEST ? `<p class="small soft" id="guestNote">${standalone() ? 'Tu avance se guarda solo en este ícono, en este teléfono: si cambias de teléfono, se pierde.' : 'Tu avance se guarda solo aquí, en este teléfono: si cambias de teléfono o borras el historial, se pierde.'}${ui.google && !NO_GOOGLE ? ' Con una cuenta, queda guardado y te sigue a cualquier teléfono o computador.' : ''}</p>
        ${ui.google && !NO_GOOGLE ? '<p><button class="btn btn-ghost full" data-a="toGoogle">Guardar mi avance con mi cuenta de Google</button></p>' : ''}
        <p><button class="link" data-a="wipe">Borrar mi perfil de este teléfono</button></p>`
      : `<p class="small soft">${esc((account && account.email) || '')}</p><p><button class="btn btn-ghost full" data-a="logout">Cerrar sesión</button></p>
        <p><button class="link" data-a="delAcct">Borrar mi cuenta y todos mis datos</button></p>`}
      ${ui.acctMsg ? `<div class="notice small" role="alert" id="acctMsg">${esc(ui.acctMsg)}</div>` : ''}</div>`;
};
/* The topics the first run left for later, past its first eight (tester round 4, p5: it said «Lo sumas cuando quieras en
   «Sobre mí»», and nothing here named them): each in the learner's words, with «Sumarlo ahora». */
const laterOf = () => (user.later || []).filter(o => o && typeof o.t === 'string' && !user.topics.includes(o.t) && L.topicById(C.cat, o.t));
const laterList = () => (laterOf().length ? `<div id="laterList">${laterOf().map(o => `<p class="small">${o.w ? `«${esc(o.w)}» → ` : ''}${topicLabelPlain(o.t)}: lo dejamos para más adelante.
    <button class="link small" data-a="laterAdd" data-v="${esc(o.t)}">Sumarlo ahora</button></p>`).join('')}</div>` : '');
A.laterAdd = el => {
  const o = laterOf().find(x => x.t === el.dataset.v);
  if (!o) return render(true);
  user.topics = user.topics.concat(o.t);
  if (o.t === 'pets') user.petPick = 1;
  // Its words now go with it, as when it is added on the topics screen: said where it went, and asked for when broad.
  if (o.w && !user.own.some(x => x && x.t === o.t && L.normText(x.w) === L.normText(o.w))) user.own = user.own.concat({ t: o.t, w: o.w, b: o.b ? 1 : 0 });
  user.later = user.later.filter(x => x && x.t !== o.t);
  save(); render(true);
};
document.addEventListener('toggle', e => { if (e.target.id === 'knownFacts' || e.target.id === 'moreSettings') (ui.yoOpen = ui.yoOpen || {})[e.target.id] = e.target.open; }, true);
const WHEN = ['en la mañana', 'a mediodía', 'en la tarde', 'en la noche'];
const remindAt = () => (user.when && user.when.split('|')[0] >= today() ? user.when.split('|')[1] : '');
A.setWhen = el => { user.when = L.addDays(today(), 1) + '|' + el.dataset.v; save(); render(true); };
A.nameSave = () => { const v = L.cleanValue($('nameEdit').value, 30); if (v) { user.name = v; save(); } render(true); };
A.setDoor = el => { user.door = el.dataset.v; const d = L.doorDefaults(user.door); user.set.try = d.try; user.set.pace = d.pace; save(); render(true); };
A.setG = el => { user.set.g = el.dataset.v; relearn(); save(); render(true); };
A.setUsted = el => { user.set.usted = el.dataset.v === '1' ? 1 : 0; save(); render(true); };
A.setPace = el => { user.set.pace = +el.dataset.v; user.extRun = 0; save(); render(true); };
A.setSpeed = el => { const x = SPEEDS[+el.dataset.v]; user.set.slow = x[1]; user.set.norm = x[2]; save(); render(true); sayEn(SAMPLE.en, 'both'); };
A.setBig = el => { user.set.big = +el.dataset.v; user.set.bigPick = 1; save(); render(true); };   // from now on the learner's pick wins over the phone
A.setMode = el => { user.set.mode = el.dataset.v; save(); render(true); };
A.setTry = el => { user.set.try = el.dataset.v === '1'; save(); render(true); };
A.setEs = el => { user.set.es = el.dataset.v; save(); render(true); };
A.factGender = el => { const tv = user.vals[el.dataset.t]; tv[el.dataset.v] = tv[el.dataset.v] === 'she' ? 'he' : 'she'; save(); render(true); };
A.toGoogle = () => { location.href = '/auth/google/start'; };
/* The two deletes ask in the page (window.confirm may never show inside WhatsApp's browser), turn the daily reminder off
   first, on the server and on this phone (pwa.js, pushOffAll), and leave nothing of the learner here (storage.js,
   forgetHere): no guest copy comes back after «Borrar mi cuenta» (tester army, L-9 and L-11). What fails is said, and
   nothing is deleted then. */
const deleteSaid = msg => { ui.acctMsg = msg; render(true); const m = $('acctMsg'); if (m) m.scrollIntoView({ block: 'nearest' }); };
A.wipe = async () => {
  if (!(await askHere({ title: '¿Borrar tu perfil de este teléfono?', text: `Se borran tus clases y todo lo que hiciste aquí${pushOn() ? ', y se apaga tu aviso diario' : ''}. No se puede deshacer.`, yes: 'Sí, borrar', no: 'No, dejarlo' }))) return;
  if (!(await pushOffAll())) return deleteSaid('No pude apagar tu aviso diario, así que no borré nada. Revisa tu conexión y vuelve a intentarlo.');
  forgetHere();
  location.href = '/';
};
// What the account has not got yet goes first; a copy it still lacks waits on this phone for the next sign-in.
A.logout = async () => { if (pending()) await pushProfile(); try { await api('/auth/logout', 'POST'); } catch (e) {} if (!pending()) writeLocal(acctKey(), null); writeLocal(ALAST, null); writeLocal(LKEY, null); location.href = '/'; };
A.delAcct = async () => {
  if (!(await askHere({ title: '¿Borrar tu cuenta?', text: 'Se borran tu cuenta y todo lo que sé de ti, también en este teléfono, y se apaga tu aviso diario. No se puede deshacer.', yes: 'Sí, borrar mi cuenta', no: 'No, dejarla' }))) return;
  if (!(await pushOffAll())) return deleteSaid('No pude apagar tu aviso diario, así que no borré tu cuenta. Revisa tu conexión y vuelve a intentarlo.');
  let ok = false;
  try { ok = (await api('/api/me/delete', 'POST', { confirm: 'ELIMINAR' })).ok; } catch (e) {}
  if (!ok) return deleteSaid('No pude borrar tu cuenta. Revisa tu conexión y vuelve a intentarlo.');
  forgetHere();
  location.href = '/';
};
views.topics = () => `<h2 class="q">Mis temas</h2><p class="soft">Toca los que más se parezcan a ti. Puedes elegir varios; en cada clase eliges con cuál la haces.</p>
    <div class="card" id="topicAddCard"><h2>¿No está tu tema?</h2><p class="small soft">Escríbelo con tus palabras, en español, y te digo dónde lo vemos.</p>
      <input class="field" id="topicAdd" aria-label="Tu tema, con tus palabras" maxlength="40" placeholder="Por ejemplo: marketing digital" autocomplete="off">
      <p><button class="btn btn-ghost btn-sm" data-a="topicAdd">Agregar</button></p>
      ${ui.addMsg ? `<div class="notice small" id="topicAddMsg">${ui.addMsg}</div>` : ''}${ownList()}</div>
    ${topicChips(L.myTopics(user), 'topicToggle', genMine())}
    <div class="fwd"><button class="btn btn-primary full" id="topicsDone" data-a="tab" data-v="yo" ${L.myTopics(user).length + user.interests.length ? '' : 'disabled'}>Listo</button>
    ${L.myTopics(user).length + user.interests.length ? '' : '<p class="small soft why" id="offWhy">Para seguir, toca al menos un tema.</p>'}</div>`;
/* «Listo» waits in the bar at the bottom of the screen (tester army, A-16: it was the last line, 3.9 screens down, and
   the screen has no tabs). A topic written for the learner stays among the chips once it is theirs, chosen or not: a
   tap took «Marketing digital» off, and its chip went with it; only typing it again brought it back. */
const genMine = () => C.cat.topics.filter(t => t.generated && (user.topics.includes(t.id) || (user.gen && (user.gen.use === t.id || user.gen.topic === t.id))
  || (user.own || []).some(o => o && (o.n === t.id || o.t === t.id)) || user.classes.some(c => L.lessonParts(c.lesson).topic === t.id))).map(t => t.id);
A.topicsEdit = () => go('topics', { addMsg: '' });
/* A topic in the learner's own words: it goes to the topics it matches, said in one line each; a broad match and
   words that match nothing are also asked for as a topic of their own (js/app/generated.js). */
A.topicAdd = () => {
  const text = ($('topicAdd').value || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (text.length < 3) { ui.addMsg = 'Escribe tu tema con una o dos palabras.'; return render(true); }
  /* Her words as she first wrote them stay, and are what is said back (tester army, A-23: «aws» typed later became
     «Aws» and replaced her «AWS»); new words join the list, which no longer drops her first day's after eight. */
  const keep = o => {
    const had = user.own.find(x => x && x.t === o.t && L.normText(x.w) === L.normText(o.w));
    if (had) return had;
    user.own = ownTrim(user.own.concat(o));
    return o;
  };
  const place = L.placeText(text, C.cat, C.interests);   // «segunda guerra mundial» is history, not soccer's «mundial»
  const found = L.finds(text, C.cat, place.rowSpans).filter(o => o.t !== 'my-interest' && place.topics.includes(o.t)), said = [];
  const rows = found.length ? [] : L.findRows(text, C.interests).filter(o => place.rows.includes(o.t.slice(4)));
  const more = ' Si podemos, además te preparamos clases propias y te avisamos en «Hoy».';
  for (const o of found) {
    if (!user.topics.includes(o.t)) user.topics = user.topics.concat(o.t);
    if (o.t === 'pets') user.petPick = 1;
    said.push(findLine(keep(o)) + '.' + (o.b ? more : ''));
  }
  if (!found.length && rows.length && (!user.interests.length || user.interests[0] === rows[0].t.slice(4))) {
    user.interests = [rows[0].t.slice(4)]; said.push(findLine(keep(rows[0])) + '.' + more);
  } else if (!found.length) {
    const o = L.strays(text, C.cat, C.interests)[0] || { t: '', w: text.slice(0, 1).toUpperCase() + text.slice(1), b: 1 };   // «las conspiraciones» is «Conspiraciones»
    said.push(findLine(keep(o)) + '. Lo anotamos: si podemos prepararlas, te avisamos en «Hoy».');
  }
  ui.addMsg = said.map(x => `<span>${x}</span>`).join('<br>');
  save(); genReport(true).catch(() => {}); render(true);
};
// Past thirty, the oldest words written here go first; her first day's («Lo que me contaste») stay.
function ownTrim(list) {
  const about = L.normText(user.about || '');
  while (list.length > 30) { const i = list.findIndex(x => !(x && about.includes(L.normText(x.w)))); list.splice(i >= 0 ? i : 0, 1); }
  return list;
}
A.topicToggle = el => {
  const id = el.dataset.v, on = !L.myTopics(user).includes(id);
  user.topics = on ? user.topics.filter(x => x !== id).concat(id) : user.topics.filter(x => x !== id);
  if (id === 'pets') user.petPick = on ? 1 : 0;
  save(); render(true);
};
