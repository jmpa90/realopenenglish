/* Home ("Hoy"): today's page with the next class (js/app/bitacora.js), the day, the log.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Home ---------- */
const skinButton = (id, n, label, cls) => `<button class="btn ${cls || 'btn-primary'} full" data-a="start" data-v="${id}-${n}"><span>${label || topicLabel(id)}</span></button>`;
/* The way into the class is on the first screen at any text size (tester round 3, M1): its bar stays at the bottom,
   over the tabs, until the card scrolls up to it (index.html, #view[data-v=hoy] .fwd); and the class's title starts
   it too, for a learner who taps what he reads. */
const goBar = btn => `<div class="fwd">${btn}</div>`;
const titleGo = (id, text) => (id ? `<button class="tbtn" data-a="titleStart" data-v="${esc(id)}">${text}</button>` : text);
A.titleStart = el => A.start(el);
A.skipBack = () => { ui.noBack = true; render(true); };
function classCard() {
  const cur = readLocal(LKEY), plan = L.planNext(user, C.cat, C.index), first = !user.classes.length;
  let h = '';
  if (cur && cur.id && exists(cur.id)) {
    h += `<div class="card warm"><h2>Tienes una clase a medias</h2>${goBar(`<button class="btn btn-primary full" data-a="start" data-v="${esc(cur.id)}">Continuar mi clase</button>`)}
        <p><button class="link small" data-a="dropLesson">Dejarla y empezar otra</button></p></div>`;
    return h;
  }
  /* Back after two weeks or more (plan E10): first a review of phrases they knew best, then the class they were
     at, which stays one tap away. Nothing is said about the days away. */
  const back = !ui.noBack && R.comeback(user, today(), plan.u);   // also while the next week is being written
  if (back) return `<div class="card warm" id="backCard"><h2>Qué bueno verte de nuevo</h2>
      <p>Tus frases siguen aquí. Empecemos con algunas que ya son tuyas: unos ${back.light ? 'tres' : 'cinco'} minutos, nada nuevo.</p>
      ${goBar(`<button class="btn btn-primary full" data-a="start" data-v="${back.id}"><span>Empezar con mis frases</span></button>`)}
      <p><button class="link small" data-a="skipBack">Prefiero seguir con mi clase</button></p></div>`;
  // "Semana N": where the learner is, never a total or a countdown (the owner's answer of 3 Dec 2026).
  const weekNo = plan.u && plan.u <= L.LAST_UNIT ? `<p class="small soft" id="weekNo">Semana ${plan.u}</p>` : '';
  if (plan.finished) return plan.u > L.LAST_UNIT ? `<div class="card" id="classCard"><h2>Terminaste las doce semanas</h2><p class="soft">Puedes repetir cualquier clase desde «Mi bitácora» y seguir con tu inglés de cada día.</p></div>`
    : `<div class="card" id="classCard">${weekNo}<h2>Tu próxima semana se está escribiendo</h2><p class="soft">La semana ${plan.u}, «${esc(L.UNIT_NAMES[plan.u - 1])}», va a aparecer aquí cuando esté lista. Mientras tanto, puedes repetir cualquier clase desde «Mi bitácora» y seguir con tu inglés de cada día.</p></div>`;
  if (plan.b) {   // Tu repaso or Tu minuto: built from the learner's own phrases
    const [name, what] = BUILT_TEXT[plan.b];
    return `<div class="card" id="classCard">${weekNo}<h2>${titleGo(plan.id, `Tu clase ${plan.k}: ${name}`)}</h2>
        ${user.classes.some(c => c.date === today()) ? '<p class="small soft">Ya hiciste una clase hoy. Puedes seguir ahora o dejar esta para mañana: las dos cosas están bien.</p>' : ''}
        <p class="soft">${esc(what)}</p><p class="small soft">Unos ${plan.b === 'repaso' ? 'cinco' : 'diez'} minutos, hablando.</p>
        ${goBar(`<button class="btn btn-primary full" data-a="start" data-v="${plan.id}"><span>${plan.b === 'repaso' ? 'Empezar mi repaso' : 'Empezar mi minuto'}</span></button>`)}</div>`;
  }
  // The card names the class by its place in the week, under «Semana N», from the first week on (decision 7 of
  // docs/course-plan.md; tester round 3, m2: «Tu clase 8» was «Semana 2 · clase 2» everywhere else).
  // The class's own title when there is one way to do it ("Mi mascota y yo"); the general one otherwise.
  const one = plan.skins.length === 1 ? C.lessons[plan.skins[0] + '-' + plan.n] : plan.fallback ? C.lessons[plan.fallback + '-' + plan.n] : null;
  const oneId = plan.skins.length === 1 ? plan.skins[0] + '-' + plan.n : plan.fallback ? plan.fallback + '-' + plan.n : '';
  for (const k of plan.skins.map(id => id + '-' + plan.n).concat(oneId || [])) if (!(k in C.lessons)) getLesson(k).then(l => { if (l && ui.view === 'hoy') render(true); });
  /* One clearly primary next step (tester round 2): the next class, in the topic of the last class when it has
     one, else the first. The other topics wait under «Más opciones» (otherSkins). */
  const lastTopic = user.classes.length ? L.lessonParts(user.classes[user.classes.length - 1].lesson).topic : '';
  const main = plan.main || (plan.skins.includes(lastTopic) ? lastTopic : plan.skins[0]);
  const mainLesson = main ? C.lessons[main + '-' + plan.n] : one;
  const goId = plan.skins.length ? main + '-' + plan.n : plan.fallback ? plan.fallback + '-' + plan.n : '';
  const title = weekNo + `<h2>${titleGo(goId, `${first ? 'Tu primera clase' : 'Tu clase ' + plan.k}: ${esc(mainLesson ? mainLesson.title_es : L.SPINE[plan.n - 1] || L.UNIT_NAMES[plan.u - 1])}`)}</h2>`
    + (user.classes.some(c => c.date === today()) ? '<p class="small soft">Ya hiciste una clase hoy. Puedes seguir ahora o dejar esta para mañana: las dos cosas están bien.</p>' : '')
    + L.ownTopics(user).filter(id => topic(id).sessions === plan.n - 1 && user.classes.some(c => L.lessonParts(c.lesson).topic === id) && (plan.skins.length || plan.fallback))
      .map(id => `<p class="small soft">${esc(topicName(id))} llega hasta aquí por ahora. Seguimos con ${esc(plan.skins.length ? topicName(main) : 'tu día a día')}.</p>`).join('');
  if (plan.skins.length) {
    h += `<div class="card" id="classCard">${title}<p class="soft">${topicLabel(main)} · unos ${user.set.pace === 3 ? 'seis' : 'diez'} minutos, hablando.</p>
        ${goBar(skinButton(main, plan.n, first ? 'Empezar mi primera clase' : 'Empezar mi clase'))}</div>`;
  } else if (plan.fallback) {
    h += `<div class="card" id="classCard">${title}<p>${plan.why === 'ends' ? 'Tus temas llegan hasta aquí por ahora. Seguimos con tu día a día.'
      : plan.why === 'life' ? 'Hoy, una clase sobre tu vida de todos los días.'
      : 'La clase de hoy de tus temas todavía se está escribiendo. Hoy puedes hacerla con «' + esc(topic(plan.fallback).name_es) + '».'}</p>
        <p class="soft">${topicLabel(plan.fallback)} · unos ${user.set.pace === 3 ? 'seis' : 'diez'} minutos, hablando.</p>
        ${goBar(skinButton(plan.fallback, plan.n, 'Empezar mi clase'))}</div>`;
  } else {
    h += `<div class="card" id="classCard">${title}<p>Esta clase todavía se está escribiendo. Va a aparecer aquí cuando esté lista.</p>
        ${plan.others.length ? `<p class="soft" style="margin-top:1rem">Mientras tanto, puedes hacer esta clase con otro tema:</p>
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
  // «⭐ Lo mío: la historia» alone: the general classes' titles say nothing of the learner's interest, and a second
  // colon read oddly («Lo mío: la historia: Cómo vivo lo mío»; tester round 3, p6).
  if (rest.length) h += `<div class="card" id="otherTopics"><h2>Esta clase con otro tema</h2><div class="stack">${rest.map(id => { const l = id !== 'my-interest' && C.lessons[id + '-' + plan.n];
    return skinButton(id, plan.n, topicLabel(id) + (l ? ': ' + esc(l.title_es) : ''), 'btn-ghost'); }).join('')}</div></div>`;
  const again = L.otraVuelta(user, C.cat, C.index);
  if (again.length) {
    h += `<div class="card" id="againCard"><h2>Otra vuelta</h2><p class="soft">Tu última clase, con otro de tus temas. Es un extra para reforzar; tu camino sigue igual.</p>
        <div class="stack">${again.map(x => skinButton(x.topic, x.n, 'Repetirla con ' + topicLabel(x.topic), 'btn-ghost')).join('')}</div></div>`;
  }
  return h;
}
function recallCard() {
  if (user.log.some(e => e.d === today() && e.w === 'lesson')) return '';
  if (user.rc === today() && !(ui.rc && ui.rc.day === today() && ui.rc.i < ui.rc.items.length)) return '<div class="card quiet" id="recallCard"><b>Repaso de hoy: listo.</b> <span class="soft">Cuenta como tu inglés de hoy.</span></div>';
  if (!ui.rc || ui.rc.day !== today()) {
    const u = L.planNext(user, C.cat, C.index).u;   // within the six of a day, from week 1 (js/review.js)
    const items = R.recuerdaKeys(user, today(), u).map(phraseByKey).filter(Boolean).slice(0, 3);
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
  R.recall(user, rc.items[rc.i].key, el.dataset.v === '1', today());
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
  return out.slice(0, 3).map(q => `<a class="chip" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}">${icon('play')}Videos en inglés: «${esc(q)}»</a>`).join('');
}
function logCard() {
  const mine = user.log.filter(e => e.d === today());
  const whyDue = !user.whyAt || L.daysBetween(user.whyAt, today()) >= 7 || user.whyAt === today();
  if (whyDue && user.whyAt !== today()) { user.whyAt = today(); save(); }   // said on the first day and once a week
  const kind = ui.logKind && L.LOG_KINDS.find(k => k.id === ui.logKind);
  const taps = mine.filter(e => e.u != null), done = taps.map(e => { const k = L.LOG_KINDS.find(x => x.id === e.w); return k ? k.label.toLowerCase() : ''; });
  const said = (mine.some(e => e.w === 'lesson') ? ['tu clase'] : []).concat(mine.some(e => e.w === 'phrases') ? ['tus frases'] : [], done).filter(Boolean);
  const links = searchLinks();
  return `<div class="card" id="logCard"><h2>¿Tuviste inglés hoy?</h2>
      ${whyDue ? '<p class="small soft">Lo que más ayuda es oír un poco de inglés cada día: una canción, un video de tu tema, un juego. Cinco minutos bastan.</p>' : '<p class="small soft">Cinco minutos bastan. Anótalo con dos toques.</p>'}
      ${kind ? `<p><b>${icon(kind.icon)} ${kind.label}. ¿Cuánto entendiste?</b></p><div class="row">${L.UNDERSTOOD.map((u, i) => `<button class="btn btn-ghost grow" data-a="logHow" data-v="${i}">${u}</button>`).join('')}</div>`
    : `<div class="logkinds">${L.LOG_KINDS.map(k => `<button class="btn btn-ghost" data-a="logWhat" data-v="${k.id}"><span class="e">${icon(k.icon)}</span><span>${k.label}</span></button>`).join('')}</div>`}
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
  const mine = lived.length ? `<div class="card quiet" id="myMoments"><h2>Tus momentos</h2>${lived.slice(0, 3).map(m => `<p><b>${esc(m.name)}</b><br><span class="small soft">${L.niceDay(user.ms[m.id].d)}${user.ms[m.id].w ? ' · «' + esc(user.ms[m.id].w) + '»' : ''}</span></p>`).join('')}
      ${lived.length > 3 ? '<p><button class="link small" data-a="tab" data-v="avance">Ver todos en «Mi bitácora»</button></p>' : ''}</div>` : '';
  if (!open.length) return just + mine;
  const shown = ui.msMore ? open : open.slice(0, 2);
  return `${just}${mine}<div class="card" id="momentsCard"><h2>¿Te pasó alguna de estas?</h2><p class="small soft">Son los momentos que valen. Anótalos con un toque cuando te pasen.</p>
      <div class="stack">${shown.map(m => `<button class="opt" data-a="ms" data-v="${m.id}"><span class="e">${icon('sparkles')}</span><span>${esc(m.name)}${m.hint ? `<small>${esc(m.hint)}</small>` : ''}</span></button>`).join('')}</div>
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
  return `<div class="card warm" id="sayCard"><h2>Dile esta frase a alguien hoy</h2>${line(p)}
      <button class="btn btn-ghost full" data-a="ms" data-v="said_it">Ya se la dije a alguien</button></div>`;
}
/* "Lo que ya dices" (design D): the learner's own newest phrases with their sound, beside the next class on a
   computer. A phone keeps one next step and «Más opciones»: there the block is not shown (index.html, 1024 px). */
function saidBlock() {
  const out = [];
  for (let ci = user.classes.length - 1; ci >= 0 && out.length < 3; ci--) {
    const id = user.classes[ci].lesson;
    if (L.builtOf(id)) continue;
    if (!(id in C.lessons)) { getLesson(id).then(l => { if (l && ui.view === 'hoy') render(true); }); continue; }
    const info = classInfo(ci);
    if (info.lesson && info.lesson.kind === 'lesson') for (const p of info.phrases) if (out.length < 3 && !out.some(x => x.en === p.en)) out.push(p);
  }
  return out.length ? `<section class="said-home" id="saidBlock" aria-labelledby="saidH"><h2 id="saidH">Lo que ya dices</h2>
      ${out.map(p => `<div class="line"><button class="play" data-a="playMine" data-t="${esc(p.en)}" aria-label="Escuchar: ${esc(p.en)}">${icon('volume-2')}</button><div><div class="es">${esc(p.es)}</div><div class="en" lang="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div></div></div>`).join('')}
      <p><button class="link small" data-a="saidAll">Ver todas mis frases</button></p></section>` : '';
}
A.saidAll = () => go('frases');   // not data-a=tab: the tabs are found by that
views.hoy = () => {
  const h = new Date().getHours(), last = user.classes.length - 1, c = last >= 0 ? user.classes[last] : null;
  const pending = c && !c.note && !c.self;
  const a = myAnimal();
  /* One clearly primary next step, the next class; everything else waits, closed, under «Más opciones»
     (tester round 2). What the tutor's summary said about the last class stays on home, also after a reload. */
  const tutorOffer = pending && !c.w && !c.solo && classInfo(last).phrases.length ? `<div class="card" id="tutorOffer"><h2>${icon('messages-square')} Practicar ${L.lessonParts(c.lesson).n && L.lessonParts(c.lesson).n <= L.SESSIONS ? 'tu clase ' + L.lessonParts(c.lesson).n : L.builtOf(c.lesson) ? 'tu ' + (L.builtOf(c.lesson).b === 'repaso' ? 'repaso' : 'minuto') : 'esta clase'} conversando</h2><p class="soft">Con un profesor automático, por voz, en otra aplicación (ChatGPT). Es opcional: tu clase ya está completa.</p>
        <button class="btn btn-ghost full" data-a="openTutor" data-v="${last}">Ver cómo es</button></div>` : '';
  const gen = genSays(), own = gen.kind === 'new' ? '' : ownHome();
  const more = `${otherClasses()}${recallCard()}${tutorOffer}${sayCard()}${logCard()}${momentsCard()}${huntHome()}`;
  // Back from ChatGPT with the class waiting for the two taps: that comes first, before the greeting, and so does
  // its ending right after the taps (the owner, 5 Dec 2026: after the talk "everything dies there"; a reload of
  // WhatsApp's browser lands here).
  const first = !!(pending && c.w) || (ui.noted === last && !!c && !!(c.note || c.self));
  /* Today's page is home (docs/ux-bitacora.md, js/app/bitacora.js): the day, today's stamps or the frame where the next
     one goes, and inside the page the class to take. The heading is the day; the greeting stays beside the animal. The
     week strip of days is gone (the owner, 6 Dec 2026): it showed an empty box for a day without English. */
  const plan = L.planNext(user, C.cat, C.index), offer = !!readLocal(LKEY) || !plan.finished;
  return `${first ? tutorFlow(last) : ''}<div class="hello">${a ? `<button class="av-btn" data-a="mem" aria-label="Tu animal: ${esc(L.avatarLabel(user, a.id))}. Ver tu álbum.">${avatarPic(a.id, 'md')}</button>` : ''}
      <p class="hi">${h < 12 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'}, ${esc(user.name)}</p></div>
      ${ui.flash ? `<div class="notice">${ui.flash}</div>` : ''}
      ${gen.kind === 'new' ? gen.html : ''}${todayPage({ first, offer, card: classCard(), postcard: !first && c && (c.note || c.self) && c.date === today() ? tutorFlow(last) : '' })}
      <div class="side">${saidBlock()}</div>
      ${!first && c && (c.note || c.self) && c.date !== today() ? tutorFlow(last) : ''}
      ${unitHome()}${gen.kind === 'new' ? '' : gen.html}${own}
      ${more.trim() ? `<p class="more-row"><button class="btn btn-quiet full" id="moreBtn" data-a="more" aria-expanded="${!!ui.more}" aria-controls="moreOpts">${ui.more ? 'Menos opciones' : 'Más opciones'}</button></p>
        ${ui.more ? `<div id="moreOpts">${more}</div>` : ''}` : ''}`;
};
// Open or closed stays as the learner left it in this tab; a finished class closes it again (js/player.js).
A.more = () => { ui.more = !ui.more; try { sessionStorage.setItem('ye-more', ui.more ? '1' : ''); } catch (e) {} render(true); };
try { ui.more = sessionStorage.getItem('ye-more') === '1'; } catch (e) {}
A.openClass = el => go('class', { ci: +el.dataset.v, fresh: false });
A.dropLesson = () => { if (confirm('Vas a dejar la clase que tienes a medias. Lo que ya respondiste de ti queda guardado. ¿Seguir?')) { writeLocal(LKEY, null); render(true); } };
