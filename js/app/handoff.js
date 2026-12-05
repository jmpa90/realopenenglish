/* The conversation with ChatGPT (the hand-off; docs/chatgpt-class.md): explained first, two taps to come back, the tutor's note.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- The spoken class with ChatGPT: always optional, explained before anything is opened ----------
   tutorFlow is the whole of it, one state at a time: what ChatGPT is and what it needs; the steps and the
   button; after the button, "¿Cómo te fue?" in two taps (bringing the tutor's summary is the second, optional
   way); and what was recorded. "Hoy prefiero seguir solo aquí" ends it with the class complete. */
const ICON_SEND = '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#17203a"/><path d="M12 17V8M8 11.5 12 7.5l4 4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_VOICE = '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#17203a"/><path d="M7.5 10.5v3M10.5 8v8M13.5 9.5v5M16.5 11v2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
const tutorSteps = (ci, h) => `<ol class="steps">
      <li>Toca el botón «Abrir la conversación en ChatGPT», abajo. Se abre <b>otra ventana</b> con ChatGPT. ${h.fits ? 'El mensaje para tu profe ya va escrito en el cuadro donde se escriben los mensajes.' : 'El mensaje para tu profe queda copiado en tu teléfono: mantén el dedo apretado sobre el cuadro donde se escriben los mensajes hasta que aparezca la palabra «Pegar», y tócala.'}</li>
      <li>Si ChatGPT te pide una cuenta, puedes pedirle ayuda a alguien de tu casa, o saltarte este paso. Con la cuenta lista, vuelve aquí y toca el botón otra vez.</li>
      <li>Toca la flecha que apunta hacia arriba${ICON_SEND}, a la derecha del cuadro, para <b>enviar</b> el texto. ChatGPT contesta por escrito: «Listo, ${esc(user.name)}…».</li>
      <li>Toca el botón de <b>voz</b>${ICON_VOICE}, al lado del cuadro: es redondo y tiene unas rayitas, como ondas de sonido. Di: <b>«hola profe»</b>. Tu profe te contesta hablando${stageOf(ci).stage === 'historia' ? '' : ', en español'}, y conversan.</li>
      <li>Si te pierdes, di: <b>«en español»</b>. Cuando quieras terminar, di: <b>«quiero terminar»</b>.</li>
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
    return `<div class="card quiet" id="handoffDone"><h3>Tu conversación con tu profe</h3>
        ${c.note ? `<p>Guardé el resumen de tu profe.</p>
          ${at('ok').length ? `<p>Estas ya te salen: ${phraseList(at('ok'))}.</p>` : ''}
          ${at('review').length ? `<p>Estas vuelven en tu próximo repaso: ${phraseList(at('review'))}.</p>` : ''}
          ${!at('ok').length && !at('review').length ? '<p>No alcanzaron a ver las frases esta vez.</p>' : ''}
          ${c.note.comment ? `<p>Tu profe anotó: «${esc(c.note.comment)}» Se lo recuerdo la próxima vez que conversen.</p>` : ''}`
      : `<p>Anotado. ${esc(noteLine(c))}</p>${hard ? `<p class="small">La que más te costó: <b>${esc(hard.en.replace(/[.]$/, ''))}</b>. Vuelve en tu próximo repaso.</p>` : ''}`}
        ${user.classes.findIndex(x => x.note || x.self) === ci ? `<div class="keepsake">${keepsake('chatgpt_note', null, 'Tu animal guarda un recuerdo de esta clase:')}</div>` : ''}</div>
        ${closing ? '<p><button class="btn btn-primary full" id="cnext" data-a="cnext">Continuar</button></p>' : ''}`;
  }
  const h = buildFor(ci), url = h.fits ? C.handoff.url + encodeURIComponent(h.text) : C.handoff.url.split('?')[0];
  const solo = `<button class="btn btn-ghost full" id="tutorSolo" data-a="tutorSolo" data-ci="${ci}">Hoy prefiero seguir solo aquí</button>`;
  if (c.w) {
    const two = ui.two && ui.two.ci === ci ? ui.two : null, sr = C.handoff.self_report;
    return `<div class="card" id="handoffWait"><h3>${icon('messages-square')} Tu conversación con tu profe</h3>
        ${two && two.how ? `<p><b>${esc(sr.ask_hard)}</b></p><div class="stack">${info.phrases.map((p, i) => `<button class="opt" data-a="twoHard" data-v="${i + 1}">${esc(p.en)}</button>`).join('')}
            <button class="opt" data-a="twoHard" data-v="0">${esc(sr.hard_none)}</button></div>`
      : `<p><b>${esc(sr.ask_how)}</b></p><p class="small soft">Cuando termines de hablar con tu profe, cuéntame aquí. No es una nota: es para saber qué repasar.</p>
          <div class="stack">${sr.how.map(x => `<button class="opt" data-a="twoHow" data-ci="${ci}" data-v="${x.id}">${esc(x.label)}</button>`).join('')}</div>
          <p><a class="btn btn-ghost full" href="${esc(url)}" target="_blank" rel="noopener" data-a="gptOpen" data-ci="${ci}">Abrir la conversación en ChatGPT otra vez</a></p>
          <details><summary>Ver los pasos otra vez</summary>${tutorSteps(ci, h)}</details>
          <details id="noteBox" ${ui.noteMsg ? 'open' : ''}><summary>¿Tu profe te escribió un resumen? Puedes traerlo (opcional)</summary>
            <p class="small soft">Si lo traes, la próxima vez tu profe sabe de qué conversaron y sigue desde ahí. Al terminar, tu profe escribe un mensaje que empieza con RESUMEN DE CLASE. Para traerlo: mantén el dedo apretado sobre ese mensaje hasta que aparezca «Copiar», y tócalo. Vuelve aquí, mantén el dedo apretado en el cuadro de abajo hasta que aparezca «Pegar», y tócalo. Si no te resulta, no importa: con los botones de arriba basta.</p>
            <textarea class="field" id="noteIn" data-i="noteIn" aria-label="El resumen de tu profe" placeholder="Aquí va el resumen de tu profe">${esc(ui.noteDraft || '')}</textarea>
            ${ui.noteMsg ? `<div class="fb soft">${ui.noteMsg}</div>` : ''}
            <p><button class="btn btn-dark full" data-a="noteSave" data-ci="${ci}">Guardar el resumen</button></p></details>
          <p><button class="link small" data-a="gptLater" data-ci="${ci}">Todavía no hago la clase con mi profe</button></p>
          ${solo.replace('Hoy prefiero seguir solo aquí', 'Al final no la hice: sigo solo aquí')}`}</div>
        ${closing && !(two && two.how) ? '<p><button class="btn btn-ghost full" data-a="cnext">Seguir: te lo cuento después</button></p>' : ''}`;
  }
  if (!user.set.gpt && ui.tstep !== 'steps') {
    // Short on purpose: both answers fit on the first screen at 320 px and with large text (tester round 1).
    const st = stageOf(ci);
    // The question says what it is: nobody has to know yet who "tu profe" is (the two learners, 5 Dec 2026).
    return `<div id="tutorExplain"><h2 class="q">¿Quieres conversar un rato, por voz, con un profesor automático?</h2>
        <div class="stack" style="margin:.6rem 0"><button class="opt" id="tutorYes" data-a="tutorYes"><span>Sí, muéstrame cómo</span></button>
          <button class="opt" id="tutorSolo" data-a="tutorSolo" data-ci="${ci}"><span>Hoy prefiero seguir solo aquí</span></button></div>
        <p class="soft">Es opcional. No es otra clase: son unos ${st.minutes} minutos de conversación con ChatGPT, una aplicación de otra empresa que te contesta con voz.</p>
        <p class="soft" id="tutorSell">${esc(st.sell)}</p></div>`;
  }
  const st = stageOf(ci);
  return `<div id="handoff"><div class="step">Opcional</div><h2 class="q">Tu conversación con tu profe, paso a paso</h2>
      <p id="handoffSell"><b>Unos ${st.minutes} minutos.</b> ${esc(st.sell)}</p>
      <p class="soft">Tu clase ya está completa. Esto es un extra, en ChatGPT, una aplicación de otra empresa. Si nunca lo has usado, está bien saltarlo, o hacerlo con alguien de tu casa al lado.</p>
      <p class="small soft">La versión gratis puede limitar el tiempo de voz; si te pide pagar, no hace falta.</p>
      <div class="card">${tutorSteps(ci, h)}
        <a class="btn btn-primary full" id="gptOpen" href="${esc(url)}" target="_blank" rel="noopener" data-a="gptOpen" data-ci="${ci}">Abrir la conversación en ChatGPT</a>
        ${h.fits ? '<details><summary>¿El cuadro de ChatGPT aparece vacío?</summary><p class="small soft">El mensaje para tu profe quedó copiado en tu teléfono. Mantén el dedo apretado sobre el cuadro vacío hasta que aparezca la palabra «Pegar», y tócala.</p></details>' : ''}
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
  if (window.YEM) YEM.handoff();   // an anonymous count (js/metrics.js)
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
