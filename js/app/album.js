/* «Mi bitácora», the tab that was «Mi avance» (docs/ux-bitacora.md, phase 2). It opens on this week's page: one place
   per class, each stamp beside the line it left and the special stamps of its day, and a dotted frame for a class not
   done yet (never for a day). «Mi álbum» beside it: a cover, the weeks lived and the next one by its name only
   (decision 7: «Semana 3», never «3 de 12»), and the special days. A day's page opens from either. What «Mi avance»
   said stays: the moments named in advance with «Me pasó», «Lo que ya sabes», every class played again with «Repetir»
   or opened whole, the tutor's notes and the recordings. ui.bv: 'semana' | 'album' | 'dia'; ui.bweek, ui.bday.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
// Every stamp of the learner: one per class, and the special ones (the first talk with the tutor, each moment lived).
const bitaAll = () => bitaStamps().concat(bitaSpecials());
const byDay = (a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : (a.ci == null ? 99 : a.ci) - (b.ci == null ? 99 : b.ci));
const weeksLived = () => [...new Set(bitaStamps().map(s => s.u))].sort((a, b) => a - b);
// The week of the next class (the week the learner is in), else the last class's.
function weekAhead() {
  const last = user.classes[user.classes.length - 1], plan = L.planNext(user, C.cat, C.index);
  return plan.u && plan.u <= L.LAST_UNIT ? plan.u : last ? L.whereOf(last.lesson).u || 1 : 1;
}
/* The week the tab opens on: the week of today's class; else the week the learner is in, once it has a class; else
   the last week lived, which ends naming the next one («La próxima semana: …»). */
function weekNow() {
  const last = user.classes[user.classes.length - 1], lastU = last ? L.whereOf(last.lesson).u || 1 : 1, ahead = weekAhead();
  if (!last || last.date === today()) return last ? lastU : ahead;
  return bitaStamps().some(s => s.u === ahead) ? ahead : lastU;
}
// «Clase 4», «Tu repaso»: a class by its place in its week, as home names it under «Semana N» (tester round 3, m2).
const placeName = st => (st.b ? L.BUILT_NAMES[st.b] : `Clase ${st.k}`);
const weekDone = w => bitaStamps().some(s => s.kind === 'week' && s.u === w);
/* The first day a learner opens this version with classes from before it, one gentle line says where they are now
   (kept on this device: the profile stores nothing for the stamps). */
function bitaMoved() {
  if (SAMPLE_WEEK || !user) return false;
  let seen = readLocal('ye-bitacora');
  if (!seen) { seen = today(); writeLocal('ye-bitacora', seen); }
  return seen === today() && user.classes.some(c => c && c.date && c.date < seen);
}
const movedLine = () => (bitaMoved() ? '<p class="notice small" id="bitaMoved">Tus clases ya están aquí, cada una con su estampilla.</p>' : '');

/* ---------- The week: a page of six places ---------- */
function weekPage(wk) {
  const all = bitaAll(), mine = all.filter(s => s.ci != null && s.u === wk).sort(byDay), days = new Set(mine.map(s => s.d));
  // A special stamp sits beside the class of its day; on a day without a class it has a row of its own.
  const lone = all.filter(s => s.sp && B.weekOfDay(user, s.d) === wk && !days.has(s.d));
  const besides = new Set();
  const plan = L.planNext(user, C.cat, C.index), next = !plan.finished && plan.u === wk ? plan.k : 0;
  // «Otra vuelta» (home.js) is a class played again with another topic: a second stamp at its place, named as the extra it
  // is (tester army, A-9: the week had two «Clase 1»).
  const placed = new Set();
  const rows = mine.concat(lone).sort(byDay).map(s => {
    const at = all.filter(x => x.sp && x.d === s.d && x !== s && !besides.has(x) && s.ci != null);
    at.forEach(x => besides.add(x));
    // One gesture, one result (tester round 4, p2): a stamp with an English word says it; one without (the week's,
    // «De vuelta», a special stamp) is no button; the row's title opens its day.
    if (s.ci == null) return `<li class="wrow"><span class="stb">${stampEl(s, { small: true })}</span>
      <div class="txt"><p class="when">${esc(B.cap(B.shortDay(s.d)))}</p><h3><button class="tbtn" data-a="bday" data-v="${s.d}">${esc(B.cap(s.what))}</button></h3>
        ${s.w ? `<p class="small soft">«${esc(s.w)}»</p>` : ''}</div></li>`;
    const c = user.classes[s.ci], ln = sayOf(s.ci), w = L.whereOf(c.lesson), again = !!s.k && placed.has(s.k);
    if (s.k) placed.add(s.k);
    // A stamp with an English caption says it, with its Spanish under it (bitacora.js, wordBtn); its title opens the day.
    const tap = s.word ? ` data-a="play" data-t="${esc(s.word.en)}" data-m="normal"` : '';
    return `<li class="wrow"><span class="stb"${tap}>${stampEl(s, { small: true })}${wordBtn(s)}</span>
      <div class="txt"><p class="when">${esc(placeName(w))}${again ? ', otra vuelta' : ''} · ${esc(B.shortDay(s.d))}</p>
        <h3><button class="tbtn" data-a="bday" data-v="${s.d}">${esc(c.t || L.BUILT_NAMES[w.b] || '')}</button></h3>
        ${ln.text ? `<p class="said-only sm">${esc(ln.text)}</p>` : ln.en ? `<p class="en" lang="en">${esc(ln.en)}</p><p class="es">${esc(ln.es)}</p>` : ''}
        ${at.map(x => `<p class="att">${stampEl(x, { small: true, cls: 'xs' })}<span>${esc(B.cap(x.what))}</span></p>`).join('')}</div></li>`;
  });
  // The places not done yet: dotted frames, the next one says so. Never a mark for a day.
  const have = new Set(mine.filter(s => s.k).map(s => s.k));
  for (const st of L.unitSteps(wk)) if (!have.has(st.k)) rows.push(`<li class="wrow future"><span class="frame sm" aria-hidden="true"></span><div class="txt"><p class="when">${esc(placeName(st))}</p>
    ${next === st.k ? '<p class="soft">Tu próxima clase</p>' : ''}</div></li>`);
  const lived = weeksLived(), done = weekDone(wk);
  const prev = lived.filter(w => w < wk).pop(), after = lived.find(w => w > wk) || (weekAhead() > wk ? weekAhead() : 0);
  return `<section class="page week" aria-labelledby="wkH"><header class="wk-head"><h2 id="wkH">Semana ${wk}</h2><p class="unit">«${esc(L.UNIT_NAMES[wk - 1])}»</p>
      ${done ? `<p class="done-line">Tu semana ${wk} está completa.</p>` : ''}</header>
      <ol class="rows">${rows.join('')}</ol>
      ${done && wk < L.LAST_UNIT ? `<p class="next-week">La próxima semana: «${esc(L.UNIT_NAMES[wk])}».</p>` : ''}
      ${done && wk === L.LAST_UNIT ? '<p class="next-week">Terminaste las doce semanas.</p>' : ''}</section>
    ${mine.length ? shareBtn('week:' + wk, 'Compartir esta semana', 'weekShare') : ''}
    ${prev || after ? `<nav class="pager" aria-label="Otras semanas">${prev ? `<button class="btn btn-ghost" data-a="bweek" data-v="${prev}">${icon('arrow-left')}Semana ${prev}</button>` : '<span></span>'}
      ${after ? `<button class="btn btn-ghost" data-a="bweek" data-v="${after}">Semana ${after}${icon('arrow-right')}</button>` : ''}</nav>` : ''}`;
}

/* ---------- The album: a cover, the weeks lived and the next one by its name, the special days ---------- */
function albumPage() {
  const all = bitaAll(), classes = all.filter(s => s.ci != null), lived = weeksLived(), a = myAnimal();
  const first = user.classes.length ? user.classes[0].date : today(), last = lived[lived.length - 1] || weekNow();
  // Each place shows the stamp of its class; one played again later («Otra vuelta») took its place (tester army, A-9).
  const minis = w => { const by = {}; classes.filter(s => s.u === w && s.k).forEach(s => { by[s.k] = by[s.k] || s; });
    return `<span class="minis" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map(k => (by[k] ? stampEl(by[k], { small: true, hidden: true, cls: 'mini' }) : '<span class="frame mini"></span>')).join('')}</span>`; };
  // «De vuelta» is a class whose stamp is a special one: it has no «what» of its own, and was listed as «Undefined»
  // (tester army, A-7); it is named as its week names it.
  const specials = all.filter(s => s.kind === 'special').sort(byDay).map(s => (s.what ? s : Object.assign({}, s, { what: placeName(L.whereOf(s.lesson)) })));
  const weeks = lived.map(w => `<li><button class="weekcard" data-a="bweek" data-v="${w}">${minis(w)}<span class="wt"><b>Semana ${w}</b> «${esc(L.UNIT_NAMES[w - 1])}»${weekDone(w) ? '<small>Completa</small>' : ''}</span></button></li>`);
  // The next page by its name alone, never the twelve (decision 7): it is where the learner goes on.
  if (!lived.length) weeks.push(`<li class="weekcard blank"><span class="wt"><b>Semana ${last}</b> «${esc(L.UNIT_NAMES[last - 1])}»<small>Tu próxima página</small></span></li>`);
  else if (last < L.LAST_UNIT) weeks.push(`<li class="weekcard blank"><span class="wt"><b>Semana ${last + 1}</b> «${esc(L.UNIT_NAMES[last])}»<small>Tu próxima página</small></span></li>`);
  return `<div class="cover">${a ? avatarPic(a.id, 'md') : ''}<p class="kicker">Mi bitácora de inglés</p><h2>${esc(user.name)}</h2><p>Desde el ${esc(B.longDay(first))}</p>
      <span class="cover-st" aria-hidden="true">${classes.slice(-3).map(s => stampEl(s, { small: true, hidden: true })).join('')}</span></div>
    <h2 class="sec">Tus semanas</h2><ul class="weeks">${weeks.join('')}</ul>
    ${specials.length ? `<h2 class="sec">Días especiales</h2><ul class="specials">${specials.map(s => `<li><button class="spc" data-a="bday" data-v="${s.d}">${stampEl(s, { small: true, hidden: true })}
      <span><b>${esc(B.cap(s.what))}</b><small>${esc(B.cap(B.longDay(s.d)))}</small></span></button></li>`).join('')}</ul>` : ''}
    ${editionsEl(classes)}`;
}
/* «Ediciones especiales» (docs/ux-bitacora.md, «Sorpresas»): the six kinds, named. One lived shows its latest stamp
   and its day; one not lived yet is the shape of a stamp in dots, its name and what brings it. No count, no lock.
   «Una clase de corrido» (cl), which no new class gets (tester round 3, m4), stays here for a learner who has one. */
function editionsEl(classes) {
  const kinds = B.ED_ORDER.concat(classes.some(s => s.ed === 'cl') ? ['cl'] : []);
  return `<h2 class="sec">Ediciones especiales</h2><p class="small soft">Aparecen de vez en cuando, después de algo que hiciste con tu inglés.</p>
    <ul class="editions">${kinds.map(k => { const got = classes.filter(s => s.ed === k).pop();
      return got ? `<li><button class="spc" data-a="bday" data-v="${got.d}">${stampEl(got, { small: true, hidden: true })}<span><b>${esc(B.ED[k].name)}</b><small>${esc(B.cap(B.longDay(got.d)))}</small></span></button></li>`
        : `<li><div class="spc ghosted"><span class="ghost" aria-hidden="true">${ST.ghost()}</span><span><b>${esc(B.ED[k].name)}</b><small>${esc(B.ED[k].hint)}</small></span></div></li>`; }).join('')}</ul>`;
}

/* ---------- A day's page: its stamps, every phrase with its sound, what the tutor said, the day's marks ---------- */
function dayPage(day) {
  const all = bitaAll(), cs = all.filter(s => s.ci != null && s.d === day).sort(byDay), sp = all.filter(s => s.sp && s.d === day);
  const wk = cs.length ? cs[0].u : B.weekOfDay(user, day);
  const one = s => {
    const c = user.classes[s.ci], info = classInfo(s.ci), w = L.whereOf(c.lesson), talk = c.note || c.self;
    return `${frameEl(stampEl(s, { say: true }))}${wordEl(s)}<h3 class="day-t">${esc(c.t || L.BUILT_NAMES[w.b] || '')}</h3>
      <div class="entry">${sayLine(s.ci)}${edNote(c, 'sm')}</div>${surpriseEl(s.ci)}
      ${info.phrases.length ? `<div class="also-said">${info.phrases.map(p => line(p)).join('')}</div>` : ''}
      ${talk ? `<div class="pcq">${postcardEl(s.ci)}</div>` : ''}
      <p class="day-acts">${w.b === 'vuelta' ? '' : `<button class="btn btn-ghost btn-sm" data-a="start" data-v="${esc(c.lesson)}">Repetir esta clase</button>`}
        <button class="link small" data-a="openClass" data-v="${s.ci}">Ver la clase completa</button></p>`;
  };
  return `<p class="back-row"><button class="link" data-a="bweek" data-v="${wk}">${icon('arrow-left')}Semana ${wk}</button></p>
    <section class="page" aria-labelledby="pageH">${pageHead(day, cs.length ? B.placeOf(cs[cs.length - 1].lesson) : '', 'h2')}
      ${cs.map(one).join('<hr class="cut">')}
      ${sp.length ? `<div class="also"><p class="small soft">${cs.length ? 'También ese día, en tu bitácora:' : 'Ese día, en tu bitácora:'}</p>${sp.map(s => `<div class="also-row">${stampEl(s, { small: true })}
        <div><p><b>${esc(B.cap(s.what))}</b></p>${s.w ? `<p class="small soft">«${esc(s.w)}»</p>` : ''}</div></div>`).join('')}</div>` : ''}
      ${marksEl(day)}${cs.length || sp.length ? shareBtn('day:' + day, 'Compartir esta página') : ''}</section>`;
}

/* ---------- What «Mi avance» said, kept ---------- */
// The moments, named in advance with «Me pasó» (plan, section 8): a moment lived has its special stamp beside it.
function momentsList() {
  const sp = bitaSpecials();
  return `<div class="card" id="moments"><h3>Tus momentos</h3><p class="small soft">La meta es el día en que entiendas inglés sin proponértelo. Estos son los pasos que llevan ahí.</p>
    ${L.MILESTONES.map((m, i) => { const got = user.ms[m.id], s = got && sp.find(x => x.ms === m.id); return `<div class="rung ${got ? 'got' : ''}"><div class="n">${got ? '✓' : i + 1}</div><div class="grow"><b>${esc(m.name)}</b>
      ${got ? `<div class="small soft">${L.niceDay(got.d)}${got.w ? ' · ' + esc(got.w) : ''}${ui.msAsk === m.id ? '' : ` <button class="link small" data-a="msAsk" data-v="${m.id}">Quitar</button>`}</div>`
        : `${m.hint ? `<div class="small soft">${esc(m.hint)}</div>` : ''}<div><button class="btn btn-ghost btn-sm" style="margin-top:.4rem" data-a="ms" data-v="${m.id}">Me pasó</button></div>`}</div>
      ${s ? stampEl(s, { small: true, cls: 'xs' }) : ''}</div>${got ? msAskEl(m.id) : ''}`; }).join('')}</div>`;
}
/* «Quitar» asks first, drawn in the page under the moment (tester army, A-12: one tap deleted a moment kept for weeks,
   with its day, the learner's words and its stamp, and nothing brought it back). Not window.confirm, which may never
   show inside WhatsApp's browser. The safe answer first, and the focus on it. */
const msAskEl = id => (ui.msAsk !== id ? '' : `<div class="ms-ask notice small" role="group" aria-labelledby="msAskH"><p id="msAskH"><b>¿Lo quitamos de tu bitácora?</b> Se borra con su día${user.ms[id] && user.ms[id].w ? ', lo que escribiste' : ''} y su estampilla.</p>
    <div class="stack"><button class="btn btn-ghost full" id="msNo" data-a="msNo" data-v="${id}">No, dejarlo</button><button class="btn btn-ghost full" data-a="msUndo" data-v="${id}">Sí, quitarlo</button></div></div>`);
const msFocus = sel => { const b = document.querySelector(sel); if (b) try { b.focus({ preventScroll: true }); } catch (e) {} };
// Under the moment, the whole width of the card, and in sight above the tabs (its top first, if it is taller).
A.msAsk = el => {
  ui.msAsk = el.dataset.v; render(true);
  const q = document.querySelector('.ms-ask'), nav = $('nav'), r = q && q.getBoundingClientRect();
  const floor = nav && !nav.classList.contains('hidden') && nav.getBoundingClientRect().top > innerHeight / 2 ? nav.getBoundingClientRect().top : innerHeight;
  if (r) { const by = Math.min(r.bottom - floor + 8, r.top - barUnder() - 8); if (by > 0) window.scrollBy(0, by); }   // barUnder: handoff.js
  msFocus('#msNo');
};
A.msNo = el => { ui.msAsk = null; render(true); msFocus(`#view [data-a=msAsk][data-v="${el.dataset.v}"]`); };
// «Lo que ya sabes»: what is the learner's now, never a count; the week reviews in words.
function knownCard() {
  const cps = Object.keys(user.cp).sort((a, b) => (L.whereOf(+a || a).u - L.whereOf(+b || b).u) || (L.whereOf(+a || a).k - L.whereOf(+b || b).k));
  const cpName = k => (L.builtOf(k) ? `${L.BUILT_NAMES[L.builtOf(k).b]} de la semana ${L.builtOf(k).u}` : `Repaso de la semana ${L.whereOf(+k).u}`);
  return `<div class="card" id="progress"><h3>Lo que ya sabes</h3>
    ${L.recalled7(user) ? '<p>Ya recuerdas frases tuyas después de una semana o más.</p>' : ''}
    ${user.hid.length ? '<p>Ya entiendes frases tuyas sin ver el español.</p>' : ''}
    ${!L.recalled7(user) && !user.hid.length ? '<p class="soft">Aquí va a aparecer lo que vayas recordando con los días. No hay notas: solo lo que ya es tuyo.</p>' : ''}
    ${cps.map(n => `<p>${cpName(n)}: <b>${cpLine(user.cp[n])}</b></p>`).join('')}</div>`;
}

/* ---------- The tab ---------- */
views.avance = () => {
  const v = ui.bv || 'semana', a = myAnimal(), wk = ui.bweek || weekNow();
  const seg = `<div class="seg" role="group" aria-label="Mi bitácora">${[['semana', 'Mi semana'], ['album', 'Mi álbum']].map(([k, t]) => { const on = v === k || (v === 'dia' && k === 'semana');
    return `<button class="seg-b${on ? ' on' : ''}" data-a="bview" data-v="${k}" aria-pressed="${on}"><span>${t}</span></button>`; }).join('')}</div>`;
  const head = `<div class="hello">${a ? `<button class="av-btn" data-a="mem" aria-label="Tu animal: ${esc(L.avatarLabel(user, a.id))}. Ver tu álbum.">${avatarPic(a.id, 'md')}</button>` : ''}<h2 class="q">Mi bitácora</h2></div>`;
  if (v === 'album') return head + movedLine() + seg + albumPage();
  if (v === 'dia') return head + seg + dayPage(ui.bday);
  return `${head}${movedLine()}${seg}${weekPage(wk)}${ui.msJust && user.ms[ui.msJust] ? msCard(ui.msJust) : ''}${momentsList()}${knownCard()}<div id="takes"></div>`;
};
const bitaGo = o => { go('avance', Object.assign({ bv: 'semana', bweek: 0, bday: '', msAsk: null }, o)); };
A.bview = el => bitaGo({ bv: el.dataset.v });
A.bweek = el => bitaGo({ bweek: +el.dataset.v });
A.bday = el => bitaGo({ bv: 'dia', bday: el.dataset.v });
// The animal is a companion: its picture opens the album, where its keepsakes are the special stamps.
A.mem = () => bitaGo({ bv: 'album' });
A.toBita = () => bitaGo({});   // not data-a=tab: the tabs are found by that
// The tab always opens on this week's page.
const tabBefore = A.tab;
A.tab = el => { if (el.dataset.v === 'avance') Object.assign(ui, { bv: 'semana', bweek: 0, bday: '', msAsk: null }); tabBefore(el); };
// The phone's back button inside the tab: the day goes back to its week, the album to the week; else home.
function bitaBack() {
  if (ui.view !== 'avance' || !ui.bv || ui.bv === 'semana') return false;
  bitaGo(ui.bv === 'dia' ? { bweek: B.weekOfDay(user, ui.bday) } : {});
  return true;
}
