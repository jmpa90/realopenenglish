/* Sound effects and haptics: a few quiet cues for the moments of a class (tools/sounds/README.md).
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope.

   Eight short sounds of our own (tools/sounds/render.py), played 10 to 14 dB under the voice (SFX_GAIN). Rules:
   - never over the lesson voice: a cue asked for while a phrase plays is skipped, and a phrase that starts cuts the
     cue short (say() in js/app/speech.js calls sfxHush);
   - never before the learner has touched the page (Web Audio starts only inside a tap), never in the in-app
     browsers of WhatsApp, Instagram or Facebook (their web views handle a second sound source badly);
   - nothing for a wrong answer: there is no grading, so there is no sound for it;
   - "Sonidos" under "Sobre mí" turns sounds and vibration off together (user.set.sfx === 0; on by default).
   On Android the same moments give a short vibration (navigator.vibrate). An iPhone has no vibration for the web; it
   gives its own haptic only for a real tap on a switch, so a few taps carry a hidden one (sfxArm). */
'use strict';
const SFX_NAMES = ['tap', 'step', 'said', 'done', 'week', 'keepsake', 'ready', 'stamp'];
const SFX_BUZZ = { tap: 6, step: 8, said: [10, 60, 14], done: [14, 70, 14], week: [14, 60, 14, 60, 24], keepsake: [8, 50, 8], ready: [18, 80, 18], stamp: [20],
  edition: [10, 70, 10, 70, 26] };   // «Edición especial»: the ready chime with a vibration of its own (no sound of its own)
// src: the newest cue playing; on: every cue still playing (a newer one does not cut an older one short: audio tester, U-5)
const sfx = { ctx: null, gain: null, buf: {}, fmt: '', asked: false, src: null, on: new Set(), touched: false, last: '', lastAt: 0, played: [] };
const sfxOn = () => !!user && !(user.set && user.set.sfx === 0);
/* The cues are played 4.6 dB above their files: the lesson voice went to -16 LUFS in audio/k8 (tools/audio/pins.json),
   about -15 dB in the measure of tools/sounds/render.py (MP3 -15.2, Opus -14.9), and the files sit at -30.5 to -33.6
   there. With this gain they are about 10.5 to 14 dB under the voice. A gain here reaches every learner at once (the
   files may be cached). */
const SFX_GAIN = 1.7;
// The lesson voice is playing (a file or the phone's voice), or about to.
const voiceBusy = () => !!audio.now || !!(audioFiles.el && !audioFiles.el.paused && !audioFiles.el.ended) || !!(synth && (synth.speaking || synth.pending));
/* The files: WebM/Opus where it decodes, MP3 on Apple's WebKit (as the lesson audio, js/app/audio.js). Fetched once,
   after the first tap, a few kilobytes each. */
function sfxLoad() {
  if (sfx.asked || !sfx.ctx) return;
  sfx.asked = true;
  const probe = document.createElement('audio'), ua = navigator.userAgent || '';
  const apple = IOS || (/Safari\//.test(ua) && !/Chrom(e|ium)|Android/.test(ua));
  sfx.fmt = !apple && probe.canPlayType && probe.canPlayType('audio/webm; codecs="opus"') ? 'webm' : 'mp3';
  for (const n of SFX_NAMES) {
    fetch(`assets/sounds/${n}.${sfx.fmt}`, { credentials: 'omit' }).then(r => (r.ok ? r.arrayBuffer() : null))
      .then(b => b && new Promise((ok, no) => { const p = sfx.ctx.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }))
      .then(buf => { if (buf) sfx.buf[n] = buf; }).catch(() => {});
  }
}
// The first tap of a visit: Web Audio may start only now (every browser's rule for sound before a gesture).
function sfxWake() {
  sfx.touched = true;
  if (IN_APP || !sfxOn()) return;
  try {
    if (!sfx.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { sfx.none = true; return; }
      sfx.ctx = new AC();
      sfx.gain = sfx.ctx.createGain();
      sfx.gain.gain.value = SFX_GAIN;
      sfx.gain.connect(sfx.ctx.destination);
    }
    if (sfx.ctx.state !== 'running') sfx.ctx.resume().catch(() => {});
    sfxLoad();
  } catch (e) { sfx.ctx = null; }
}
// Created at the first touch and resumed at the end of it as well: iPhones count only the end of a tap as the gesture.
['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'].forEach(t => document.addEventListener(t, sfxWake, { capture: true, passive: true }));
// A phrase is about to be said: every cue still sounding fades out in a few hundredths of a second.
function sfxHush() {
  const all = [...sfx.on];
  sfx.src = null; sfx.on.clear();
  if (!sfx.ctx) return;
  for (const s of all) try { const t = sfx.ctx.currentTime; s.g.gain.cancelScheduledValues(t); s.g.gain.setValueAtTime(s.g.gain.value, t); s.g.gain.linearRampToValueAtTime(0, t + 0.06); s.node.stop(t + 0.07); } catch (e) {}
}
/* Plays a cue now, or decides not to. Returns why it did not ('' when it played), for the tests (window.YESfx). */
function sfxPlay(name, opts) {
  const why = sfxWhyNot(name, opts);
  sfx.played.push({ name, why });
  if (sfx.played.length > 30) sfx.played.shift();
  if (why && why !== 'in-app' && why !== 'no-audio') return why;
  sfx.last = name; sfx.lastAt = Date.now();
  sfxBuzz((opts && opts.buzz) || name);   // the vibration goes with the sound, or stands in for it where this browser plays none
  if (why) return why;
  try {
    const node = sfx.ctx.createBufferSource(), g = sfx.ctx.createGain();
    node.buffer = sfx.buf[name];
    node.connect(g); g.connect(sfx.gain);
    const at = sfx.ctx.currentTime + ((opts && opts.delay) || 0);
    node.start(at);
    const me = sfx.src = { node, g };
    sfx.on.add(me);
    node.onended = () => { sfx.on.delete(me); if (sfx.src === me) sfx.src = null; };
  } catch (e) { return 'error'; }
  return '';
}
function sfxWhyNot(name) {
  if (!sfxOn()) return 'off';
  if (voiceBusy()) return 'voice';
  if (sfx.last === name && Date.now() - sfx.lastAt < 250) return 'repeat';   // a double tap is one sound
  if (IN_APP) return 'in-app';
  if (sfx.none) return 'no-audio';
  if (!sfx.touched || !sfx.ctx || sfx.ctx.state !== 'running') return 'no-gesture';
  if (!sfx.buf[name]) return 'not-loaded';
  return '';
}
// A short vibration on Android, only after a tap (Chrome refuses it before one and says so in the console).
function sfxBuzz(name) {
  try {
    const act = navigator.userActivation;
    if (!navigator.vibrate || IOS || !sfx.touched || (act && !act.hasBeenActive)) return;
    navigator.vibrate(SFX_BUZZ[name] || 0);
  } catch (e) {}
}
/* The iPhone's haptic (the owner's haptics test page, docs/ux-bitacora.md, "Sound and haptics"): since iOS 18 a switch
   (<input type=checkbox switch>) plays the system haptic when it is toggled, and since iOS 26.5 only by a real tap (a
   script's click no longer does). So a tap that should be felt («Timbrar», the class's last tap, «Me pasó») carries,
   over its whole area, an invisible label holding a hidden switch: the learner's own tap toggles it. The page leaves
   that element in place until the tap is over. Nothing is added on other phones (Android has navigator.vibrate, above),
   with «Sonidos» off, or with "reduce motion". Untried inside WhatsApp: a real iPhone is the test. */
function sfxArm(el, kind) {
  let still = false;
  try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (!el || !IOS || !sfxOn() || still || el.querySelector(':scope > .hx')) return el;
  el.dataset.hx = kind || '';
  const label = document.createElement('label'), sw = document.createElement('input');
  label.className = 'hx'; label.setAttribute('aria-hidden', 'true');
  sw.type = 'checkbox'; sw.setAttribute('switch', ''); sw.tabIndex = -1;
  sw.addEventListener('click', e => e.stopPropagation());   // the label passes the tap on: the page sees it once
  label.appendChild(sw); el.appendChild(label);
  return el;
}
/* ---------- When ----------
   Taps: a choice that stays chosen (the toggles of render.js), a step forward, a phrase said ("Ya la dije").
   Answers to a practice question make no sound: right or wrong, the page never grades. */
const SFX_STEP = new Set(['next', 'cnext', 'obNext', 'askDone']);
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-a]');
  if (!el || el.disabled || !$('view') || !$('view').contains(el)) return;
  const a = el.dataset.a;
  if (el.id === 'said' && a === 'next') sfxPlay('said');
  else if (SFX_STEP.has(a)) sfxPlay('step');
  else if (a === 'setSfx') return;   // the toggle itself plays its own (A.setSfx)
  else if (TOGGLES.has(a) && !el.classList.contains('sel')) sfxPlay('tap');
  else if (a === 'cAnimal' || a === 'animalSet') sfxPlay('keepsake');
  else if (a === 'ms' && !(user.ms || {})[el.dataset.v]) sfxPlay('keepsake');   // a moment lived: its special stamp (docs/ux-bitacora.md)
}, true);
/* Screens that arrive: a class just finished (a week, when it is a review with its result), a phrase the
   microphone heard, the classes of the learner's own topic ready. Each once, when it appears. A class ends on today's
   page with its stamp (js/app/bitacora.js): its cue (the ritual's data-cue: done, week, or keepsake for a special
   stamp) waits for the postmark, and comes 0.4 s after the thunk of «Timbrar»; a class played again, whose stamp is
   struck already, has it at once. */
const sfxSeen = { done: false, heard: false };
afterRender.push(() => {
  const v = $('view'), end = ui.view === 'class' && ui.fresh ? v.querySelector('#cdone') : null;
  const done = !!end && !v.querySelector('#strike'), heard = ui.view === 'lesson' && !!v.querySelector('#heardBox');
  if (done && !sfxSeen.done) {
    const week = !!v.querySelector('#cpResult'), cue = (end.dataset || {}).cue || (week ? 'week' : 'done');
    const after = ui.struckAt && Date.now() - ui.struckAt < 1500 ? 0.4 : 0, buzz = (end.dataset || {}).buzz;
    sfxPlay(cue, after || buzz ? Object.assign({}, after ? { delay: after } : {}, buzz ? { buzz } : {}) : undefined);
  }
  if (heard && !sfxSeen.heard) sfxPlay('said');
  sfxSeen.done = done; sfxSeen.heard = heard;
  const gen = v.querySelector('#genCard'), key = 'ye-sfx-ready';
  if (gen && user && user.gen && user.gen.topic && readLocal(key) !== user.gen.topic && /Nuevo/.test(gen.textContent)) {
    const why = sfxPlay('ready');
    if (!why || why === 'in-app' || why === 'no-audio' || why === 'off') writeLocal(key, user.gen.topic);   // else (no tap yet, voice playing) a later screen tries again
  }
});
// "Sonidos" under "Sobre mí": on plays a tap at once, so the learner hears what they turned on.
A.setSfx = el => {
  user.set.sfx = el.dataset.v === '1' ? 1 : 0; save(); render(true);
  if (user.set.sfx) { sfxWake(); setTimeout(() => sfxPlay('tap'), 120); } else sfxHush();
};
// Not offered where no cue plays (WhatsApp's, Instagram's or Facebook's browser, IN_APP: tester round 4, p1), as the
// reminder is not; in Safari and in the icon it stays.
const sfxRow = () => (IN_APP ? '' : `<p><b>Sonidos</b> <span class="small soft">(efectos suaves y vibración, nunca encima de la voz)</span></p>${pick('setSfx', [[1, 'Sí'], [0, 'No']], user.set.sfx === 0 ? 0 : 1)}`);
window.YESfx = { play: sfxPlay, whyNot: sfxWhyNot, played: sfx.played, names: SFX_NAMES, state: sfx };
