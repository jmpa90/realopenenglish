/* The conversation with ChatGPT (the hand-off; docs/chatgpt-class.md): explained first, two taps to come back, the tutor's note.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- The spoken class with ChatGPT: always optional, explained before anything is opened ----------
   tutorFlow is the whole of it, one state at a time: what ChatGPT is and what it needs; the steps and the
   button; after the button, "¿Cómo te fue?" in two taps (bringing the tutor's summary is the second, optional
   way); and what was recorded. "Hoy prefiero seguir solo aquí" ends it with the class complete. */
const ICON_SEND = '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#17203a"/><path d="M12 17V8M8 11.5 12 7.5l4 4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_VOICE = '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#17203a"/><path d="M7.5 10.5v3M10.5 8v8M13.5 9.5v5M16.5 11v2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
/* How to come back here from ChatGPT, where this page is open now: the same words the tutor says at the end of the
   talk and the page says before it (the owner, 5 Dec 2026: "after the talk everything dies there"). Never a link:
   on an iPhone it would open Safari, whose storage is not WhatsApp's nor the home-screen icon's. */
const backWay = () => L.returnWay({ ua: navigator.userAgent || '', ios: IOS, inApp: IN_APP, standalone: standalone() });
const backText = () => L.returnText(C.handoff, backWay());
// When ChatGPT does not open as an app (not installed), it opens in a tab or inside the app the page is in.
const backElse = () => {
  const w = backWay();
  if (w.k === 'named' && /^(Safari|Chrome|Firefox|Edge)$/.test(w.app)) return `Si ChatGPT se abrió en otra pestaña de ${w.app}, vuelve a la pestaña de Ya Entendí.`;
  if (w.k === 'named' || w.k === 'in_app') return `Si ChatGPT se abrió dentro de ${w.app || 'esta misma ventana'}, toca su flecha para volver atrás.`;
  return '';
};
const tutorSteps = (ci, h) => `<ol class="steps">
      <li>Toca el botón «Abrir la conversación en ChatGPT», abajo. Se abre <b>otra ventana</b> con ChatGPT. ${h.fits ? 'El mensaje para tu profe ya va escrito en el cuadro donde se escriben los mensajes.' : 'El mensaje para tu profe queda copiado en tu teléfono: mantén el dedo apretado sobre el cuadro donde se escriben los mensajes hasta que aparezca la palabra «Pegar», y tócala.'}</li>
      <li>Si ChatGPT te pide una cuenta, puedes pedirle ayuda a alguien de tu casa, o saltarte este paso. Con la cuenta lista, vuelve aquí y toca el botón otra vez.</li>
      <li>Toca la flecha que apunta hacia arriba${ICON_SEND}, a la derecha del cuadro, para <b>enviar</b> el texto. ChatGPT contesta por escrito: «Listo, ${esc(user.name)}…».</li>
      <li>Toca el botón de <b>voz</b>${ICON_VOICE}, al lado del cuadro: es redondo y tiene unas rayitas, como ondas de sonido. Di: <b>«hola profe»</b>. Tu profe te contesta hablando${stageOf(ci).stage === 'historia' ? '' : ', en español'}, y conversan.</li>
      <li>Si te pierdes, di: <b>«en español»</b>. Tu profe sigue mientras tú quieras; cuando quieras terminar, di: <b>«quiero terminar»</b>.</li>
      <li><b>Para volver aquí: ${esc(backText())}.</b> ${esc(backElse())} Aquí te espera el cierre de tu clase: son dos toques.</li></ol>
    <p class="small soft">Los botones de ChatGPT pueden verse un poco distintos en tu teléfono.</p>`;
const phraseList = ps => ps.map(p => `<b>${esc(p.en.replace(/[.]$/, ''))}</b>`).join(', ');
/* The tutor's postcard (docs/ux-bitacora.md, phase 3): what the talk left, pinned with tape to the day of its class, on
   today's page and on that day's page of «Mi bitácora». Its words are the ones this card always said; its stamp box
   holds the first talk's special stamp («MI PROFE»), else a plain «POSTAL» stamp. o: {arriving: before it is pinned,
   pinned: the tape goes on now} */
function postcardEl(ci, o) {
  o = o || {};
  const c = user.classes[ci], info = classInfo(ci), hard = c.self && c.self.hard && info.phrases[c.self.hard - 1];
  const at = k => (c.note[k] || []).map(n => info.phrases[n - 1]).filter(Boolean);
  const msg = c.note ? `<p>Guardé el resumen de tu profe.</p>
      ${at('ok').length ? `<p>Estas ya te salen: ${phraseList(at('ok'))}.</p>` : ''}
      ${at('review').length ? `<p>Estas vuelven en tu próximo repaso: ${phraseList(at('review'))}.</p>` : ''}
      ${!at('ok').length && !at('review').length ? '<p>No alcanzaron a ver las frases esta vez.</p>' : ''}
      ${c.note.comment ? `<p>Tu profe anotó: «${esc(c.note.comment)}» Se lo recuerdo la próxima vez que conversen.</p>` : ''}`
    : `<p>Anotado. ${esc(noteLine(c))}</p>${hard ? `<p class="small">La que más te costó: <b>${esc(hard.en.replace(/[.]$/, ''))}</b>. Vuelve en tu próximo repaso.</p>` : ''}`;
  const s = user.classes.findIndex(x => x.note || x.self) === ci ? bitaSpecials().find(x => x.sp === 'tutor') : null;
  // A later talk's postcard carries the tutor's stamp as a plain one, with no date: the special stamp is the first talk's.
  const plain = C.stamps ? ST.art({ file: C.stamps.tutor.file, shape: 'special' }, C.stamps) : ST.stamp({ kind: 'special', text: 'Postal', icon: 'star', caption: 'POSTAL' });
  const box = s ? (o.arriving ? '<span class="frame pc-empty" aria-hidden="true"></span>' : stampEl(s, { small: true, cls: o.pinned ? 'land' : '' }))
    : `<span class="pc-plain" aria-hidden="true">${plain}</span>`;
  return `<article class="postcard${o.arriving ? ' arriving' : ''}${o.pinned ? ' pinned' : ''}" aria-labelledby="pcH${ci}"><span class="tape" aria-hidden="true"></span>
    <div class="pc-msg"><h2 id="pcH${ci}">${c.note ? 'Postal de tu profe' : 'Tu conversación con tu profe'}</h2>${msg}</div>
    <div class="pc-side"><div class="pc-box">${box}</div><p class="pc-to">Para: ${esc(user.name)}<br>Mi bitácora</p></div></article>`;
}
/* «Guardar la postal en mi bitácora»: the tape goes on, and the first talk's special stamp lands with the thunk under the
   finger; the page's cue follows (keepsake for that stamp, done otherwise). */
A.pin = el => {
  const ci = +el.dataset.ci, first = user.classes.findIndex(x => x.note || x.self) === ci;
  if (first) sfxPlay('stamp');
  ui.pinned = ci;
  setTimeout(() => {
    render(true);
    bitaLive('Tu postal quedó en tu bitácora.');
    const b = $('cnext') || $('doneNext'); if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
    setTimeout(() => sfxPlay(first ? 'keepsake' : 'done'), 380);
  }, 30);
};
// Bringing the tutor's summary: the box and its button (the wait screen; after a longer talk, also the done screen).
const noteFields = ci => `<textarea class="field" id="noteIn" data-i="noteIn" aria-label="El resumen de tu profe" placeholder="Aquí va el resumen de tu profe">${esc(ui.noteDraft || '')}</textarea>
            ${ui.noteMsg ? `<div class="fb soft">${ui.noteMsg}</div>` : ''}
            <p><button class="btn btn-dark full" data-a="noteSave" data-ci="${ci}">Guardar el resumen</button></p>`;
/* "¿Quieres seguir conversando?": optional, for when the tutor closed too soon or the chat was closed (a real
   learner, 5 Dec 2026: "it's like the teacher doesn't want to keep going"). A message to paste in ChatGPT that picks
   the conversation up again with more to talk about (continueFor); nothing is recorded by copying it. On the done
   screen it also takes the new summary of the longer talk. */
const moreBox = (ci, withNote) => {
  const msg = ui.goOn && ui.goOn.ci === ci ? ui.goOn.msg : '';
  return `<details id="moreBox" ${msg || (withNote && ui.noteMsg) ? 'open' : ''}><summary>¿Quieres seguir conversando? (opcional)</summary>
            <p class="small soft">Si tu profe terminó antes de lo que querías, o se cerró la conversación: copia este mensaje, vuelve a ChatGPT, mantén el dedo apretado en el cuadro donde se escriben los mensajes hasta que aparezca «Pegar», tócalo y envíalo. Después toca el botón de voz y di: <b>«sigamos»</b>. Tu profe trae más preguntas, otra escena, otra historia y un juego.</p>
            <p><button class="btn btn-dark full" id="gptMore" data-a="gptMore" data-ci="${ci}">Copiar el mensaje para seguir</button></p>
            ${msg ? `<div class="fb soft" role="status">${esc(msg)}</div>` : ''}
            <details><summary>Ver el mensaje</summary><pre class="handoff" id="moreText">${esc(continueFor(ci))}</pre></details>
            ${withNote ? `<p class="small soft">Al terminar, si tu profe te escribe un resumen nuevo, puedes traerlo aquí: mantén el dedo apretado en el cuadro hasta que aparezca «Pegar».</p>${noteFields(ci)}` : ''}</details>`;
};
function handoffCard(ci) { return tutorFlow(ci); }
function tutorFlow(ci) {
  const c = user.classes[ci], info = classInfo(ci);
  if (!c || !info.phrases.length) return '';
  const closing = ui.view === 'class' && ui.fresh;   // inside the last screens of a class: "Continuar" goes on
  if (c.note || c.self) {
    /* Right after the two taps (or the summary): the talk arrives as a postcard (docs/ux-bitacora.md, phase 3), and
       «Guardar la postal en mi bitácora» pins it to the page; then what she did today, what comes next, «Continuar». */
    const justNow = ui.noted === ci && ci === user.classes.length - 1, pinned = !justNow || ui.pinned === ci, next = justNow && pinned ? nextClassName() : '';
    const ending = justNow && pinned ? `<div id="doneEnd"><p><b>Hoy hiciste tu clase y además conversaste con tu profe.</b>${next ? ` Lo que sigue: ${esc(next)}.` : ''}</p></div>` : '';
    const first = user.classes.findIndex(x => x.note || x.self) === ci;
    // Its way on stays in the bar once the postcard is pinned too: «Continuar» came under the tabs (tester round 4, p7).
    const way = justNow && !pinned ? `<div class="fwd"><button class="btn btn-primary full" id="pin" data-a="pin" data-ci="${ci}">Guardar la postal en mi bitácora</button></div>`
      : closing ? '<div class="fwd"><button class="btn btn-primary full" id="cnext" data-a="cnext">Continuar</button></div>'
      : justNow ? '<div class="fwd"><button class="btn btn-primary full" id="doneNext" data-a="doneNext">Continuar</button></div>' : '';
    return `<div class="pcq" id="handoffDone">${postcardEl(ci, { arriving: !pinned, pinned: justNow && pinned })}
        ${first && pinned ? '<p class="small soft" id="tutorStamp">Tu primera conversación con tu profe tiene su estampilla en tu bitácora.</p>' : ''}
        ${ending}${moreBox(ci, true)}</div>${way}`;
  }
  const h = buildFor(ci), url = h.fits ? C.handoff.url + encodeURIComponent(h.text) : C.handoff.url.split('?')[0];
  const solo = `<button class="btn btn-ghost full" id="tutorSolo" data-a="tutorSolo" data-ci="${ci}">Hoy prefiero seguir solo aquí</button>`;
  if (c.w) {
    const two = ui.two && ui.two.ci === ci ? ui.two : null, sr = C.handoff.self_report;
    // Back from ChatGPT (shown again, or a reload, which lands on home): a welcome first (the owner, 5 Dec 2026).
    const back = !(two && two.how) && (ui.back || ui.view === 'hoy');
    // The welcome is the screen's heading (h2.q, made the h1 by screenA11y), so focus and a screen reader start there.
    return `<div class="card" id="handoffWait">${back ? `<h2 class="q">¡Volviste! ${esc(sr.ask_how)}</h2>` : `<h2>${icon('messages-square')} Tu conversación con tu profe</h2>`}
        ${two && two.how ? `<p><b>${esc(sr.ask_hard)}</b></p><div class="stack">${info.phrases.map((p, i) => `<button class="opt" data-a="twoHard" data-v="${i + 1}">${esc(p.en)}</button>`).join('')}
            <button class="opt" data-a="twoHard" data-v="0">${esc(sr.hard_none)}</button></div>`
      : `${back ? '' : `<p><b>${esc(sr.ask_how)}</b></p>`}<p class="small soft">${back ? 'Dos toques y tu clase queda cerrada.' : 'Cuando termines de hablar con tu profe, cuéntame aquí.'} No es una nota: es para saber qué repasar.</p>
          <div class="stack">${sr.how.map(x => `<button class="opt" data-a="twoHow" data-ci="${ci}" data-v="${x.id}">${esc(x.label)}</button>`).join('')}</div>
          <p><a class="btn btn-ghost full" href="${esc(url)}" target="_blank" rel="noopener" data-a="gptOpen" data-ci="${ci}">Abrir la conversación en ChatGPT otra vez</a></p>
          ${moreBox(ci, false)}
          <details><summary>Ver los pasos otra vez</summary>${tutorSteps(ci, h)}</details>
          <details id="noteBox" ${ui.noteMsg ? 'open' : ''}><summary>¿Tu profe te escribió un resumen? Puedes traerlo (opcional)</summary>
            <p class="small soft">Si lo traes, la próxima vez tu profe sabe de qué conversaron y sigue desde ahí. Al terminar, tu profe escribe un mensaje que empieza con RESUMEN DE CLASE. Para traerlo: mantén el dedo apretado sobre ese mensaje hasta que aparezca «Copiar», y tócalo. Vuelve aquí, mantén el dedo apretado en el cuadro de abajo hasta que aparezca «Pegar», y tócalo. Si no te resulta, no importa: con los botones de arriba basta.</p>
            ${noteFields(ci)}</details>
          <p><button class="link small" data-a="gptLater" data-ci="${ci}">Todavía no converso con mi profe</button></p>
          ${solo.replace('Hoy prefiero seguir solo aquí', 'Al final no conversé: sigo solo aquí')}`}</div>
        ${closing && !(two && two.how) ? '<p><button class="btn btn-ghost full" data-a="cnext">Seguir: te lo cuento después</button></p>' : ''}`;
  }
  if (!user.set.gpt && ui.tstep !== 'steps') {
    // Short on purpose: both answers fit on the first screen at 320 px and with large text (tester round 1).
    const st = stageOf(ci);
    // The question says what it is: nobody has to know yet who "tu profe" is (the two learners, 5 Dec 2026).
    return `<div id="tutorExplain"><h2 class="q">¿Quieres conversar un rato, por voz, con un profesor automático?</h2>
        <div class="stack" style="margin:.6rem 0"><button class="opt" id="tutorYes" data-a="tutorYes"><span>Sí, muéstrame cómo</span></button>
          <button class="opt" id="tutorSolo" data-a="tutorSolo" data-ci="${ci}"><span>Hoy prefiero seguir solo aquí</span></button></div>
        <p class="soft">Es opcional. No es otra clase: son unos ${st.minutes} minutos de conversación, o más si quieres seguir, con ChatGPT, una aplicación de otra empresa que te contesta con voz.</p>
        <p class="soft" id="tutorSell">${esc(st.sell)}</p></div>`;
  }
  const st = stageOf(ci);
  // Its two ways on wait in a bar at the bottom of the screen, however long the steps are: after a first talk this page
  // ends every class, and both were three screens down (tester round 3, m9).
  return `<div id="handoff"><div class="step">Opcional</div><h2 class="q">Tu conversación con tu profe, paso a paso</h2>
      <p id="handoffSell"><b>Unos ${st.minutes} minutos, o más si quieres: tú decides cuándo terminar.</b> ${esc(st.sell)}</p>
      <p class="soft">Tu clase ya está completa. Esto es un extra, en ChatGPT, una aplicación de otra empresa. Si nunca lo has usado, está bien saltarlo, o hacerlo con alguien de tu casa al lado.</p>
      <p class="small soft">La versión gratis puede limitar el tiempo de voz; si te pide pagar, no hace falta.</p>
      <div class="card">${tutorSteps(ci, h)}
        <p id="backLine"><b>Cuando terminen, vuelve aquí: ${esc(backText())}. Te espera el cierre de tu clase.</b></p>
        ${h.fits ? '<details><summary>¿El cuadro de ChatGPT aparece vacío?</summary><p class="small soft">El mensaje para tu profe quedó copiado en tu teléfono. Mantén el dedo apretado sobre el cuadro vacío hasta que aparezca la palabra «Pegar», y tócala.</p></details>' : ''}
        <details><summary>Ver lo que le enviamos al profe</summary><pre class="handoff" id="handoffText">${esc(h.text)}</pre>
        <button class="btn btn-ghost btn-sm" data-a="gptCopy" data-ci="${ci}">Copiar el texto</button></details></div>
      <div class="fwd"><div class="stack"><a class="btn btn-primary full" id="gptOpen" href="${esc(url)}" target="_blank" rel="noopener" data-a="gptOpen" data-ci="${ci}">Abrir la conversación en ChatGPT</a>
        ${solo}</div></div></div>`;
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
  if (window.YEM) YEM.handoff();   // an anonymous count (js/metrics.js)
  setTimeout(() => render(true), 600);
};
/* «Continuar» after the ending: home, with the next class in view and the focus on its button, whichever way the talk
   was opened. Back from ChatGPT after a reload, the talk was on home already; opened from home's «Más opciones» or from
   a day of «Mi bitácora», it had a screen of its own, which «Continuar» drew again without its ending and without a way
   on (tester army, A-1). */
A.doneNext = async () => {
  ui.noted = null;
  if (ui.view === 'hoy') render(); else await goHome({ only: '' });   // only: the talk's own screen is left behind
  if (ui.view !== 'hoy') return;
  const start = document.querySelector('#view [data-a=start]'), card = $('classCard') || (start && start.closest('.card'));
  if (!card) return;
  toSight(card);
  const b = card.querySelector('[data-a=start]') || card.querySelector('button');
  if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
};
// An element brought to the top of the screen, under the bar that stays at the top on a tablet or a computer.
const barUnder = () => { const bar = document.querySelector('.top'); return bar && getComputedStyle(bar).position === 'sticky' ? bar.getBoundingClientRect().bottom : 0; };
const toSight = (el, gap) => window.scrollTo(0, Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - barUnder() - (gap || 8))));
/* The next class as home's card names it, for the ending: «Lo que sigue: tu clase 3, «Lo que hice en mi viaje».» Its
   lesson is read first, and the ending is drawn again once it is in: a lesson not read yet was named by the general
   name of its place («Lo que hago»), while home named the same class by its own title («Cómo me gusta trabajar»;
   tester army, A-13). Until it is in, only its number. */
function nextClassName() {
  const plan = L.planNext(user, C.cat, C.index);
  if (!plan || plan.finished || !plan.k) return '';
  if (plan.b) return `tu clase ${plan.k}, «${BUILT_TEXT[plan.b][0]}»`;
  const id = plan.skins.length ? mainOf(plan) + '-' + plan.n : plan.fallback ? plan.fallback + '-' + plan.n : '';
  const l = id ? C.lessons[id] : null;
  if (id && !(id in C.lessons)) getLesson(id).then(x => { if (x && ui.noted != null && $('doneEnd')) render(true); }).catch(() => {});
  const name = l ? l.title_es : id ? '' : L.SPINE[plan.n - 1] || L.UNIT_NAMES[plan.u - 1] || '';
  return `tu clase ${plan.k}${name ? `, «${name}»` : ''}`;
}
/* Back from ChatGPT: the page shown again (another app or tab, then back) or restored by the browser, while the
   last class waits for the two taps on this screen: drawn again from the top, with the welcome. A reload lands on
   home, where that card comes first (js/app/home.js). */
function backFromTutor() {
  if (typeof user === 'undefined' || !user || !user.classes) return;
  const ci = user.classes.length - 1, c = user.classes[ci];
  if (!c || !c.w || c.note || c.self || !(ui.view === 'hoy' || (ui.view === 'class' && ui.ci === ci))) return;
  // Welcomed once is enough; and a box she opened (bringing the summary, copying the message to go on) stays open.
  const card = $('handoffWait');
  if (ui.back || (card && card.querySelector('details[open]'))) return;
  ui.back = true; render();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') backFromTutor(); });
window.addEventListener('pageshow', e => { if (e.persisted) backFromTutor(); });
A.gptMore = el => {   // copies the continuation; the two taps and the summary work as before
  const ci = +el.dataset.ci;
  ui.goOn = { ci, msg: copyText(continueFor(ci)) ? 'Copiado. Vuelve a ChatGPT y pégalo en el cuadro donde se escriben los mensajes.'
    : 'No se pudo copiar: abre «Ver el mensaje», mantén el dedo apretado sobre el texto y elige Copiar.' };
  render(true);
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
  delete c.w; delete c.solo; ui.two = null; ui.noteMsg = ''; ui.noteDraft = ''; ui.goOn = null; ui.back = false; ui.noted = ci;
  // What the tutor did not understand, or the learner found hard, is due again at once.
  markedForReview(ci).marked.forEach(p => L.recallResult(user, p.key, false, today()));
  if (user.classes.findIndex(x => x.note || x.self) === ci) gained('chatgpt_note');
  save(); render(true);
  /* The postcard arrives in sight, and the focus on its heading: after «Guardar el resumen», far down the screen, the
     page kept its place and the card began above the screen, with the focus nowhere (tester army, A-14). */
  // Measured by its box: the card itself comes up from a little below, tilted, and its tape sits over its top edge.
  const box = $('handoffDone'), h = box && box.querySelector('.postcard h1, .postcard h2');
  if (!box) return;
  const r = box.getBoundingClientRect();
  if (r.top < barUnder() + 24 || r.top > innerHeight / 2) toSight(box, 24);
  if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) {} }
}
