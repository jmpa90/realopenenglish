/* Ya Entendí, "Escucha a alguien" (docs/course-plan.md E7; docs/content-authoring.md 14.3): two other people talk,
   in words the learner has, with the Spanish hidden; then one tap, «¿De qué hablaron?». Nothing is graded: any tap
   shows what they said, line by line, with its Spanish. A lesson has it in "listen" (from week 5).
   Part of js/app/ (docs/architecture.md); the lesson player (js/player.js) shows it through window.YEHear.
   st is the screen's state: {opts, pick, see, slow}. h: {noVoice, canPlay}. */
'use strict';
window.YEHear = (() => {
  const WHO = { a: 'Persona 1', b: 'Persona 2' };
  // The parts to say, one line after the other; "voice" names the speaker for a player that has two voices.
  const parts = (lis, rate, speed) => lis.lines.map(x => ({ text: x.en, lang: 'en', rate, speed, voice: x.who, pause: 600 }));
  const shuffled = list => { const a = list.map((text, i) => ({ text, right: i === 0 })); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function html(lis, st, h) {
    if (!st.opts) st.opts = shuffled(lis.about_es);   // the lesson writes the right answer first
    const done = st.pick != null, right = st.opts.find(o => o.right), written = h.noVoice || st.see;
    const gloss = (lis.gloss || []).length && !done ? `<div class="card" id="hearGloss"><p class="small soft"><b>Antes de escuchar, ${lis.gloss.length === 1 ? 'una palabra' : 'dos palabras'}:</b></p>
      ${lis.gloss.map(g => `<div class="line">${h.canPlay ? h.play(g.en, 'slow') : ''}<div><div class="en">${esc(g.en)}</div><div class="say">${esc(g.say)}</div><div class="es">${esc(g.es)}</div></div></div>`).join('')}</div>` : '';
    const line = (x, es) => `<div class="line hline"><div><div class="small soft">${WHO[x.who] || ''}</div><div class="en">${esc(x.en)}</div>${es ? `<div class="es">${esc(x.es)}</div>` : ''}</div></div>`;
    const play = h.canPlay ? `<div class="row"><button class="btn btn-dark grow" data-a="hearPlay" data-v="normal">${icon('volume-2')}${done ? 'Otra vez' : 'Escuchar'}</button>
      <button class="btn btn-ghost grow slow" data-a="hearPlay" data-v="slow">${icon('turtle')}Más lento</button></div>` : '';
    const text = done ? `<div class="card" id="hearLines">${lis.lines.map(x => line(x, true)).join('')}</div>`
      : written ? `<div class="card" id="hearLines">${lis.lines.map(x => line(x, false)).join('')}<p class="small soft">${h.noVoice ? 'Tu teléfono no puede leerla en voz alta ahora: léela tú.' : 'Aquí está escrita, sin el español.'}</p></div>`
      : '<p><button class="link small" data-a="hearSee">¿No suena? Ver la conversación escrita</button></p>';
    const ask = done ? `<div class="fb ${st.opts[st.pick].right ? 'ok' : 'soft'}" role="status">${st.opts[st.pick].right ? '✓ Eso es.' : 'Hablaron de otra cosa.'} <b>${esc(right.text)}.</b></div>`
      : `<p style="margin-top:1.2rem"><b>¿De qué hablaron?</b></p><div class="stack">${st.opts.map((o, i) => `<button class="opt" data-a="hearPick" data-v="${i}">${esc(o.text)}</button>`).join('')}</div>`;
    return `<div class="step">Escucha a alguien</div><h2 class="q">${esc(lis.title_es)}</h2>
      <p class="soft">${done ? 'Esto dijeron. Puedes escucharla de nuevo, ahora viendo el español.' : h.noVoice ? 'Lee la conversación. No hace falta entender cada palabra.' : 'Escucha la conversación, sin ver el español. No hace falta entender cada palabra.'}</p>
      ${gloss}${play}${text}${ask}${done ? h.next() : ''}`;
  }
  return { html, parts, WHO };
})();
