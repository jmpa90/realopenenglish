/* Ya Entendí, «Arma la conversación» (docs/ux-lesson-player.md): Tomás, a friend, writes with voice notes, the core's
   «Conversa» questions in the lessons' second voice, and the learner answers each by tapping the right one of two of
   their own phrases, which then plays. The conversation grows line by line, as in a chat, and at the end it can be
   heard whole, in two voices. A wrong pick only steps back: it is struck out, the line over the answers says so, and
   nothing sounds. The plan and its lines come from js/chat.js; the lesson player (js/player.js) shows the step
   through window.YEConv, only when every line is a recording.
   Part of js/app/ (docs/architecture.md). st is the screen's state (P.st): {phase: 'typing' | 'say' | 'pick' | 'mine'
   | 'done', t: the turn, shown: lines in the chat, no: wrong answers tapped in this turn, flip: the order of each
   turn's two answers}. */
'use strict';
window.YEConv = (() => {
  // One friend in every class: the second voice is a man's (am_michael); a plain name, no one real.
  const FRIEND = { name: 'Tomás', face: 'assets/people/amigo.svg' };
  const TYPING = 800, BREATH = 300, ALL_PAUSE = 450;   // ms: writing before a voice note; after a line; between lines when it is heard whole
  const WRONG = 'Esa no le responde. Prueba la otra.', DONE = 'Armaste una conversación en inglés.';
  let live = null, lines = null, h = null;   // the screen's state, its lines and the player's helpers, as last drawn
  const mine = st => !!st && live === st && ui.view === 'lesson' && !!document.querySelector('#screen[data-t="chat"]');
  const later = (st, ms, fn) => setTimeout(() => { if (mine(st)) fn(); }, ms);
  const draw = (st, bring) => { st.bring = bring || ''; render(true); };
  const rate = () => (user && user.set && user.set.norm) || 1;
  // The line of chat i: the friend's question of turn i / 2, or the learner's answer to it.
  const lineAt = i => (i % 2 ? lines[i >> 1].a : lines[i >> 1].q);
  /* Says a line in its voice and calls back once it has ended, could not play, or another sound took its place. A voice
     note is fetched ahead and starts at once: one that has not begun after START ms, or has not ended after its own
     length (about 0.6 s a word, at the learner's speed), is stopped, and the chat goes on in writing, the top line
     saying so (logic tester, L-6: with the recordings stalled and the phone's voice silent, as inside WhatsApp, the chat
     stood still 48 to 104 s with nothing to tap, under «Puedes seguir igual»). */
  const START = 2500, END = 2500, PER_WORD = 600;
  const silent = () => [AUDIO_NOTES.fail, AUDIO_NOTES.none, AUDIO_NOTES.quiet].includes(audio.note);
  function sayLine(st, line, voice, then) {
    const key = { text: line.en, mode: 'normal' }, t0 = Date.now(), long = END + PER_WORD * line.en.split(/\s+/).length / Math.min(1, rate());
    window.YEApp.say([{ text: line.en, lang: 'en', rate: rate(), speed: 'normal', voice }], key);
    let began = false;
    const wait = () => {
      if (!mine(st)) return;
      began = began || kara.text === line.en;   // its words light up once the sound has begun (js/app/audio.js)
      const on = audio.now === key;
      if (on && Date.now() - t0 < (began ? long : START)) return void setTimeout(wait, 100);
      if (on) stopSaying();
      if (on || (!began && silent())) { st.mute = true; audioNote('chat'); }
      then();
    };
    setTimeout(wait, 100);
  }
  // The friend's turn: a moment of writing, then the voice note, which plays; then the two answers.
  function friend(st) {
    st.shown = st.t * 2 + 1; st.phase = 'say'; st.anim = st.shown - 1;
    draw(st, 'line');
    sayLine(st, lines[st.t].q, 'b', () => later(st, BREATH, () => { st.phase = 'pick'; st.no = []; draw(st, 'pick'); }));
  }
  /* The right answer goes into the chat and plays; then the friend writes again, or the conversation is whole. The
     focus goes to that line, where a screen reader hears it, not back to the step's name (tester army, X-5), and stays
     on it (js/app/render.js, by its id) until the next question asks for it. */
  function answered(st) {
    st.shown = st.t * 2 + 2; st.phase = 'mine'; st.anim = st.shown - 1;
    ui.land = '#chatL' + (st.shown - 1);
    draw(st, 'line');
    sayLine(st, lines[st.t].a, 'a', () => later(st, BREATH, () => {
      if (st.t + 1 < lines.length) { st.t++; st.phase = 'typing'; draw(st, 'line'); later(st, TYPING, () => friend(st)); }
      else { st.phase = 'done'; draw(st, 'done'); if (h) h.tell(DONE); }
    }));
  }
  A.chatPick = el => {
    const st = live;
    if (!mine(st) || st.phase !== 'pick') return;
    const k = +el.dataset.v;
    if (k !== (st.flip[st.t] ? 1 : 0)) {   // only steps back: struck out, said over the answers, and no sound
      if (!st.no.includes(k)) st.no.push(k);
      draw(st, 'again');   // the line over the answers grows: the other answer stays in sight
      if (h) h.tell(WRONG);
      return;
    }
    answered(st);
  };
  // «Escuchar la conversación»: every line in order, each in its voice; the line being said is marked and kept in sight.
  A.chatAll = () => {
    const st = live;
    if (!mine(st) || !lines) return;
    const key = { text: 'chat-all', mode: 'all' }, parts = [];
    for (let i = 0; i < st.shown; i++) parts.push({ text: lineAt(i).en, lang: 'en', rate: rate(), speed: 'normal', voice: i % 2 ? 'a' : 'b', pause: ALL_PAUSE });
    window.YEApp.say(parts, key);
    let said = '';
    const tick = () => {
      if (!mine(st)) return;
      const on = audio.now === key && kara.text ? karaNorm(kara.text) : said;
      document.querySelectorAll('#screen .chat > li.msg').forEach(li => {
        const now = audio.now === key && !!on && karaNorm((li.querySelector('.en') || {}).textContent || '') === on;
        li.classList.toggle('now', now);
        if (now && on !== said) keepOver(li);
      });
      said = on;
      if (audio.now === key) setTimeout(tick, 150);
    };
    setTimeout(tick, 60);
  };
  // The next lines are fetched ahead, each in its voice, so a voice note plays at once.
  function preload(ls) {
    if (!ls) return;
    audioPreload(ls.map(t => t.q.en), 'b', ['normal']);
    audioPreload(ls.map(t => t.a.en), 'a', ['normal']);
  }
  // A line of the chat: who says it (for VoiceOver), the English (its words light up as it plays), its Spanish (es: the
  // learner's setting lets it show), and the button that plays it again in its voice.
  const bubble = (line, me, cls, i, es) => `<li class="msg ${me ? 'me' : 'f'}${cls}" id="chatL${i}"><div class="bub"><span class="vh">${me ? 'Tú:' : FRIEND.name + ':'}</span><p class="en">${esc(line.en)}</p>${es ? `<p class="es">${esc(line.es)}</p>` : ''}
    <button class="play" data-a="play" data-t="${esc(line.en)}" data-m="normal" data-voice="${me ? 'a' : 'b'}" aria-label="${me ? 'Escuchar tu respuesta' : `Escuchar a ${FRIEND.name}`}">${icon('volume-2')}</button></div></li>`;
  /* The step. ls: the lines (js/chat.js, lines); st: the screen's state; helpers of the player: head (the step's name),
     next (the bar with «Continuar»), tell (the live line for VoiceOver). */
  function html(ls, st, helpers) {
    live = st; lines = ls; h = helpers;
    if (!st.phase) {
      Object.assign(st, { phase: 'typing', t: 0, shown: 0, no: [], flip: ls.map(() => Math.random() < 0.5) });
      preload(ls);
      later(st, TYPING, () => friend(st));
    }
    // «El español de cada frase: lo veo con un toque»: the Spanish waits for «Ver en español», as in every step (A-21)
    const es = !(user && user.set && user.set.es === 'tap') || !!st.es, msgs = [];
    for (let i = 0; i < st.shown; i++) {
      const playing = i === st.shown - 1 && (st.phase === 'say' || st.phase === 'mine');
      msgs.push(bubble(lineAt(i), i % 2 === 1, (i === st.anim ? ' rise' : '') + (playing ? ' now' : ''), i, es));
    }
    if (st.phase === 'typing') msgs.push(`<li class="msg f typing" aria-hidden="true"><div class="bub"><i></i><i></i><i></i></div></li>`);
    /* The two answers, under what to do: to tap one (it is not said aloud, as in «Conversa»: learner B's tester, B-10).
       The question it answers is in the chat right above; on a very short screen, where the chat has gone up by the
       time the answers are there, its Spanish takes the place of «¿Qué le contestas?» (index.html, .chatq), and «Toca
       la que le responde.» stays, smaller. VoiceOver hears all of it. */
    let ask = '';
    if (st.phase === 'pick') {
      const t = lines[st.t], two = st.flip[st.t] ? [t.w, t.a] : [t.a, t.w];
      ask = `<div class="chatask"><p class="lead${st.no.length ? ' no' : ''}" id="chatAsk" tabindex="-1"><span class="chatq"><span class="vh">${FRIEND.name} te pregunta: </span>«${esc(es ? t.q.es : t.q.en)}» </span><span class="chatdo">${st.no.length ? esc(WRONG) : '¿Qué le contestas?'}</span>${st.no.length ? '' : ' <span class="chattap">Toca la que le responde.</span>'}</p>
        <div class="stack chatopts" role="group" aria-labelledby="chatAsk">${two.map((l, k) => `<button class="opt chatopt${st.no.includes(k) ? ' no' : ''}" data-a="chatPick" data-v="${k}"${st.no.includes(k) ? ' disabled' : ''}>
          <span class="en">${esc(l.en)}</span>${es ? `<span class="es">${esc(l.es)}</span>` : ''}</button>`).join('')}</div></div>`;
    }
    // The end: what was done and «Escuchar la conversación» in the page, «Continuar» alone in the bar (the one way on).
    const end = st.phase !== 'done' ? '' : `<div class="fb ok" id="chatDone">✓ ${DONE}</div>
      <p class="chatall"><button class="btn btn-dark" id="chatAll" data-a="chatAll" data-t="chat-all" data-m="all">${icon('volume-2')}<span>Escuchar la conversación</span></button></p>${helpers.next()}`;
    return `${helpers.head('Arma la conversación')}<div class="chathead"><img src="${FRIEND.face}" alt="" width="48" height="48"><p class="lead">${FRIEND.name}, tu amigo, te manda audios. Contéstale: toca una de tus frases.</p></div>
      <ol class="chat">${msgs.join('')}</ol>${es ? '' : '<p class="center"><button class="link" data-a="showEs">Ver en español</button></p>'}${ask}${end}`;
  }
  /* What just arrived comes into sight, over the bar when there is one: the newest line, and with it the two answers
     (they come first when both do not fit: they are what to tap). At once with reduced motion. */
  function floor() {
    const bar = document.querySelector('#screen .fwd');
    return bar && getComputedStyle(bar).position === 'sticky' ? bar.getBoundingClientRect().top : innerHeight;
  }
  function bring() {
    const last = document.querySelector('#screen .chat > li:last-child'), ask = document.querySelector('#screen .chatask');
    const done = $('chatDone'), all = document.querySelector('#screen .chatall');
    // at the end, «Armaste…» and «Escuchar la conversación» (the last line may go up); else the newest line
    const first = done || last, top = first ? first.getBoundingClientRect().top : 0;
    const bottom = Math.max(...[all || last, ask].filter(Boolean).map(e => e.getBoundingClientRect().bottom), 0);
    let by = bottom - (floor() - 8);
    if (!ask) by = Math.min(by, top - 8);   // a line alone, or the end: its top stays in sight
    if (by > 1) window.scrollBy({ top: by, behavior: motionOff() ? 'auto' : 'smooth' });
  }
  function keepOver(li) {
    const r = li.getBoundingClientRect(), f = floor();
    let by = r.bottom > f - 8 ? r.bottom - (f - 8) : r.top < 8 ? r.top - 8 : 0;
    if (by > 0 && r.top - by < 8) by = r.top - 8;
    if (Math.abs(by) > 1) window.scrollBy({ top: by, behavior: motionOff() ? 'auto' : 'smooth' });
  }
  afterRender.push(() => {
    const st = live;
    if (!mine(st)) return;
    st.anim = null;   // a line rises once, when it arrives
    const what = st.bring;
    st.bring = '';
    if (!what) return;
    // measured on the second frame, as «Ver y escuchar» does (js/player.js, A.reveal): the step's own rules first
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!mine(st)) return;
      bring();
      // the two answers: the focus goes to what to do, and the question is said with it (for VoiceOver)
      const a = document.activeElement, ask = $('chatAsk');
      if (what === 'pick' && ask && (!a || a === document.body || $('view').contains(a))) { try { ask.focus({ preventScroll: true }); } catch (e) {} }   // 'again': it stays on the other answer
    }));
  });
  return { html, preload, FRIEND };
})();
