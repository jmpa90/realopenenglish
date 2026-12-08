/* Speech: synthesis for the model, recognition that never grades, and copying text.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Speech: synthesis for the model, recognition that never grades ---------- */
const synth = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window ? window.speechSynthesis : null;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
// The app opened from its icon on the home screen (js/app/pwa.js, docs/pwa.md).
const standalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
/* A link opened inside WhatsApp, Instagram or Facebook runs in the app's own browser: no speech recognition there,
   often no microphone, no reminder and no sound effects. Told by the user agent, conservatively: the apps' own marks,
   or an iPhone/iPad browser that is WebKit without the word Safari (every WKWebView). The icon on the home screen is
   never one, although an iPhone's icon sends no "Safari/" either (YEPWA.inAppBrowser; tester round 3, M5). */
const IN_APP = window.YEPWA.inAppBrowser(navigator.userAgent || '', standalone());
const IOS = /\b(iPhone|iPad|iPod)\b/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/* «Continuar con Google» is offered neither where Google refuses to sign in (the apps' own browsers) nor in the app
   opened from its icon on an iPhone: Google's page opens over the app there, and whether the sign-in comes back into
   the icon is not verified on a real iPhone (it was never offered there). */
const NO_GOOGLE = IN_APP || (IOS && standalone());
if (synth) {
  try { synth.getVoices(); } catch (e) {}
  // Chrome on Android (and Samsung Internet) has no voices until this event: a screen that said "no voice" is drawn again.
  try { synth.addEventListener('voiceschanged', () => { if (ui.view === 'lesson' && document.querySelector('#noVoice, #listenText, #noSynth')) render(true); }); } catch (e) {}
}
const voiceList = () => { try { return (synth && synth.getVoices()) || []; } catch (e) { return []; } };
// Voices that are a joke or a robot (Safari lists them first, by alphabet, since iOS 16) are never the model.
const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|fred|grandma|grandpa|junior|kathy|ralph|reed|rocko|sandy|shelley|deranged|hysterical|pipe organ|princess|bruce|agnes|vicki|victoria)\b/i;
const GOOD = /samantha|google us english|ava|allison|susan|zoe|nicky|aria|jenny|zira|united states|estados unidos/i;
function voiceFor(prefixes) {
  const voices = voiceList();
  for (const p of prefixes) {
    const of = voices.filter(x => String(x.lang).replace('_', '-').toLowerCase().startsWith(p));
    const v = of.find(x => GOOD.test(x.name || '') && !NOVELTY.test(x.name || '')) || of.find(x => x.default && !NOVELTY.test(x.name || '')) || of.find(x => !NOVELTY.test(x.name || '')) || of[0];
    if (v) return v;
  }
  return null;
}
/* The second person of a conversation (voice 'b', js/app/hear.js) gets another English voice when the phone has one,
   a man's by name if it can tell; with only one voice, the same one a little lower, so two people still sound two. */
const MALE = /\b(daniel|alex|aaron|arthur|david|mark|guy|tom|fred|rishi|gordon|reed|evan|nathan|oliver|james|eric|ryan|christopher|andrew|brian|male)\b/i;
function voiceForB(a) {
  const en = voiceList().filter(x => /^en/i.test(String(x.lang).replace('_', '-')) && !NOVELTY.test(x.name || '') && x !== a && (!a || x.name !== a.name));
  const us = x => /^en-us/i.test(String(x.lang).replace('_', '-'));
  return en.find(x => MALE.test(x.name || '') && us(x)) || en.find(x => MALE.test(x.name || '')) || en.find(us) || en[0] || null;
}
/* ---------- What the learner sees of the sound: the button that is playing, and one line when it cannot ---------- */
const AUDIO_NOTES = {
  none: 'Este navegador no puede leer en voz alta. Lee la línea azul: así suena. Puedes seguir.',
  fail: 'No se pudo reproducir el sonido. Lee la línea azul: así suena. Puedes seguir.',
  quiet: 'Si no suena, sube el volumen y quita el modo silencio. Puedes seguir igual.',
  tap: 'Toca el botón de escuchar para oírla.',
  es: 'Tu teléfono no tiene una voz en inglés: puede sonar con acento. Puedes seguir igual.',
  // «Arma la conversación» when a voice note does not sound: the chat goes on by itself (js/app/chat.js, sayLine).
  chat: 'Los audios no se escuchan, pero la conversación sigue: lee cada mensaje y elige tu respuesta.'
};
const audio = { now: null, note: '', noteT: 0, live: null, cancelAt: 0 };
/* Stops the phone's voice, only when it is speaking, and remembers when: a phrase spoken right after a cancel is
   swallowed on Chrome for Android and Samsung Internet (a tap on "Lento" while the long button spoke; a phrase
   said by itself on arriving at a screen), so the next one waits a moment (speakPart). */
function cancelSpeech() {
  try { if (synth && (synth.speaking || synth.pending)) { synth.cancel(); audio.cancelAt = Date.now(); } } catch (e) {}
}
function audioPaint() {
  const n = audio.now;
  document.querySelectorAll('[data-a="play"], [data-a="playMine"], [data-a="chatAll"]').forEach(b => {
    const on = !!n && b.dataset.t === n.text && (b.dataset.m || 'both') === n.mode;
    b.classList.toggle('playing', on);
    if (on) b.setAttribute('aria-busy', 'true'); else b.removeAttribute('aria-busy');
  });
  let box = $('audioNote');
  if (!box) {
    box = document.createElement('div'); box.id = 'audioNote'; box.className = 'audio-note'; box.setAttribute('role', 'status'); box.hidden = true;
    document.body.appendChild(box);
  }
  if (box.textContent !== audio.note) box.textContent = audio.note;
  box.hidden = !audio.note;
}
function audioNote(kind) {
  clearTimeout(audio.noteT);
  audio.note = AUDIO_NOTES[kind] || '';
  if (audio.note) audio.noteT = setTimeout(() => { audio.note = ''; audioPaint(); }, 9000);
  audioPaint();
}
function stopSaying() {
  sayToken++; audio.now = null; audioStop();
  cancelSpeech();
  audioPaint();
}
afterRender.push(audioPaint);
let sayToken = 0;
/* One part through the phone's own voice. cb.start when sound began, cb.end when it finished, cb.fail(kind) when it
   could not: no synthesis, an error, or nothing at all after four seconds (in-app browsers on Android accept the
   call and stay silent). */
function speakPart(p, cb) {
  if (!synth) return cb.fail('none');
  const u = new SpeechSynthesisUtterance(p.text);
  let v = p.lang === 'es' ? voiceFor(['es-cl', 'es-mx', 'es-us', 'es-419', 'es']) : voiceFor(['en-us', 'en']);
  if (p.voice === 'b' && p.lang !== 'es') { const b = voiceForB(v); if (b) v = b; else u.pitch = 0.75; }
  if (v) u.voice = v;
  u.lang = v ? v.lang : p.lang === 'es' ? 'es-MX' : 'en-US';
  u.rate = p.rate || 1;
  if (p.lang !== 'es' && !v && voiceList().length) cb.note('es');
  let over = false, began = false;
  const words = p.lang !== 'es';   // the words light up as they are said (js/app/audio.js)
  const finish = kind => { if (over) return; over = true; clearTimeout(guard); clearTimeout(dead); if (audio.live === u) audio.live = null; if (words) karaokeStop(); if (kind) cb.fail(kind); else cb.end(); };
  const guard = setTimeout(finish, 6000 + p.text.length * 200);   // some browsers never report the end
  const dead = setTimeout(() => { if (!began && !over) cb.note('quiet'); }, 4000);
  u.onstart = () => { began = true; cb.start(); if (words) karaokeStart(p.text, { rate: u.rate }); };
  u.onboundary = e => { if (words && e && (!e.name || e.name === 'word') && e.charIndex >= 0) karaokeAt(p.text, e.charIndex); };
  u.onend = () => { began = true; finish(); };
  u.onerror = e => {
    const why = (e && e.error) || '';
    if (why === 'interrupted' || why === 'canceled') return finish();
    finish(why === 'not-allowed' ? 'tap' : 'fail');
  };
  audio.live = u;   // kept: Chrome drops the events of an utterance nobody holds
  const go = () => { if (over) return; try { if (synth.paused) synth.resume(); synth.speak(u); } catch (e) { finish('fail'); } };
  const wait = 150 - (Date.now() - audio.cancelAt);
  if (wait > 0) setTimeout(go, wait); else go();
}
// parts: [{text, lang: 'en' | 'es', rate, pause}] said one after another. key: {text, mode} of the button that asked.
function say(parts, key) {
  const token = ++sayToken;
  sfxHush();   // a sound effect never plays over the voice (js/app/sounds.js)
  audioStop();
  cancelSpeech();
  audio.now = key || null;
  audioNote('');
  let i = 0;
  const mine = () => token === sayToken;
  const done = () => { if (mine()) { audio.now = null; audioPaint(); } };
  const next = () => {
    if (!mine()) return;
    if (i >= parts.length) return done();
    const p = parts[i++];
    playPart(p, {
      start: () => {},
      note: kind => { if (mine()) audioNote(kind); },
      end: () => { if (mine()) setTimeout(next, i < parts.length ? p.pause || 0 : 0); },
      fail: kind => { if (mine()) { audioNote(kind); done(); } }
    });
  };
  next();
}
// Whether this phrase can be heard here at all (else a listening step shows it written): it has a file
// (js/app/audio.js, playPart), or the phone has a voice.
const canSay = text => audioHas(text) || (!!synth && voiceList().length > 0);
// mode: 'both' (slow, a second and a half, normal: spec 2.5), 'slow', 'normal', 'read' (a Spanish voice reads the respelling: spec 3.4)
// voice: 'b' for a line of the second person (js/app/chat.js), its own file; else the lesson voice.
function sayEn(text, mode, voice) {
  const s = user ? user.set : L.doorDefaults(''), key = { text, mode: mode || 'both' }, v = voice === 'b' ? { voice: 'b' } : {};
  if (mode === 'read') return say([{ text: L.sayForSpanishVoice(text), lang: 'es', rate: 0.85 }], key);
  if (mode === 'slow') return say([Object.assign({ text, lang: 'en', rate: s.slow, speed: 'slow' }, v)], key);
  if (mode === 'normal') return say([Object.assign({ text, lang: 'en', rate: s.norm, speed: 'normal' }, v)], key);
  say([Object.assign({ text, lang: 'en', rate: s.slow, speed: 'slow', pause: 1500 }, v), Object.assign({ text, lang: 'en', rate: s.norm, speed: 'normal' }, v)], key);
}
let rec = null;
function stopListening() { if (rec) { try { rec.abort(); } catch (e) {} rec = null; } }
function listen(lang, onText, onFail) {
  if (!SR) { onFail('unsupported'); return; }
  stopListening();
  stopSaying();
  let settled = false;
  const r = rec = new SR();
  r.lang = lang; r.interimResults = false; r.maxAlternatives = 1;
  let why = '';   // 'unsupported' when this browser or phone cannot listen here at all
  const fail = () => { if (settled) return; settled = true; if (rec === r) rec = null; onFail(why); };
  r.onresult = e => { if (settled) return; settled = true; if (rec === r) rec = null; onText(String(e.results[0][0].transcript || '')); };
  r.onerror = e => { if (e && /not-allowed|service-not-allowed|audio-capture|network|language-not-supported/.test(e.error || '')) why = 'unsupported'; };
  r.onend = fail;
  setTimeout(() => { if (!settled) { try { r.stop(); } catch (e) {} setTimeout(fail, 1500); } }, 9000);
  try { r.start(); } catch (e) { why = 'unsupported'; fail(); }
}
function copyText(text) {
  let ok = false;
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    ok = document.execCommand('copy'); ta.remove();
  } catch (e) {}
  try { if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {}); } catch (e) {}
  return ok;
}
