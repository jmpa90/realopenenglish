/* The interaction prototypes' shared kit (preview/interactions/; nothing on the live page loads it).
   - The lesson audio as the page plays it (js/app/audio.js): Kokoro files under its AUDIO_DIR, named by js/audiokey.js,
     MP3 on Apple's WebKit and WebM/Opus elsewhere, one <audio> element for everything, and the words lit as they are
     said from the render's own timings (idx/<lesson>.json beside the files), else an estimate by syllables.
   - Sound cues as the page plays them (js/app/sounds.js): after a tap, never over the voice, never inside the
     in-app browsers of WhatsApp, Instagram or Facebook, nothing for a wrong answer.
   - Haptics, subtle and only for a right choice, a step done and the end: navigator.vibrate on Android; on an
     iPhone, which has no vibration API, the tap lands on a hidden <label> wired to an <input type=checkbox switch>
     and iOS plays the switch's own haptic (haptics.html explains it and lets the owner feel each way).
   - "Sonidos y vibración" (index.html) turns cues and haptics off together, as «Sonidos» under «Sobre mí» does; its
     first value is the learner's own setting on this phone. With "reduce motion" nothing moves and nothing vibrates. */
'use strict';
window.K = (() => {
  const UA = navigator.userAgent || '';
  const IOS = /\b(iPhone|iPad|iPod)\b/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const STANDALONE = (() => { try { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; } })();
  // The same test as js/app/speech.js (YEPWA.inAppBrowser): the apps' own marks, or an iPhone browser that is WebKit
  // without "Safari"; never the icon on the home screen, whose user agent has no "Safari" either.
  const IN_APP = !STANDALONE && (/\b(WhatsApp|Instagram|FBAN|FBAV|FBIOS|FB_IAB|FB4A|MicroMessenger|Line\/)/.test(UA)
    || (/\b(iPhone|iPad|iPod)\b/.test(UA) && /AppleWebKit/.test(UA) && !/Safari\//.test(UA)));
  const APPLE = IOS || (/Safari\//.test(UA) && !/Chrom(e|ium)|Android/.test(UA));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const later = (fn, ms) => setTimeout(fn, ms || 0);

  /* ---------- the setting ---------- */
  const SET = 'ye-proto-sfx';
  function sfxOn() {
    try {
      const v = localStorage.getItem(SET);
      if (v === '0' || v === '1') return v === '1';
      const p = JSON.parse(localStorage.getItem('roe-guest-v1') || 'null');   // the learner's own «Sonidos» on this phone
      return !(p && p.set && p.set.sfx === 0);
    } catch (e) { return true; }
  }
  const setSfx = on => { try { localStorage.setItem(SET, on ? '1' : '0'); } catch (e) {} };
  const hapticsOn = () => sfxOn() && !motion.matches;

  /* ---------- the lesson audio ---------- */
  // The version the live page plays (AUDIO_DIR in js/app/audio.js), read from the page's own script, so a new render
  // reaches the prototypes the day the page moves to it; audio/k2/ if it cannot be read.
  const TYPES = { webm: 'audio/webm; codecs="opus"', mp3: 'audio/mpeg' };
  const au = { dir: '../../audio/k2/', man: null, fmt: '', alt: '', idx: new Map(), asked: new Map(), el: null, stop: null, n: 0 };
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // sounds with the silent switch on
  const plain = en => String(en).replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim();
  const keyOf = (en, voice) => (window.YEAudioKey ? window.YEAudioKey(plain(en), voice === 'b' ? 'b' : 'a') : '');
  const ready = fetch('../../js/app/audio.js', { credentials: 'omit' }).then(r => (r.ok ? r.text() : '')).catch(() => '').then(t => {
    const m = /AUDIO_DIR\s*=\s*'(audio\/k\d+\/)'/.exec(t);
    if (m) au.dir = '../../' + m[1];
    return fetch(au.dir + 'manifest.json', { credentials: 'omit' });
  }).then(r => (r.ok ? r.json() : null)).then(man => {
    if (!man || !Array.isArray(man.formats)) return;
    const probe = document.createElement('audio');
    const order = APPLE ? man.formats.slice().sort((a, b) => (b === 'mp3') - (a === 'mp3')) : man.formats;
    const ok = order.filter(f => TYPES[f] && probe.canPlayType && probe.canPlayType(TYPES[f]));
    au.man = man; au.fmt = ok[0] || ''; au.alt = ok[1] || '';
  }).catch(() => {});
  // The indexes of the lessons a page uses: which sentences have files and when each word starts.
  function lessons(names) {
    return ready.then(() => Promise.all(names.map(n => {
      if (au.asked.has(n)) return au.asked.get(n);
      const p = (au.man && au.man.idx.includes(n) ? fetch(`${au.dir}idx/${n}.json`, { credentials: 'omit' }).then(r => (r.ok ? r.json() : null)) : Promise.resolve(null))
        .then(idx => { if (idx) for (const k of Object.keys(idx)) au.idx.set(k, idx[k]); }).catch(() => {});
      au.asked.set(n, p);
      return p;
    })));
  }
  const urlOf = (line, speed, fmt) => `${au.dir}f/${keyOf(line.en, line.voice)}-${speed === 'slow' ? 's' : 'n'}.${fmt || au.fmt}`;
  function timings(line, speed) {
    const t = au.idx.get(keyOf(line.en, line.voice)), w = Array.isArray(t) ? t[speed === 'slow' ? 0 : 1] : null;
    return Array.isArray(w) && w.length ? w.map(x => x / 100) : null;
  }
  // The next lines, fetched ahead into the browser's cache (the files are immutable), so a tap plays at once.
  const warmed = new Set();
  function preload(lines, speeds) {
    ready.then(() => {
      if (!au.fmt) return;
      for (const line of lines) for (const sp of speeds || ['normal']) {
        const u = urlOf(line, sp);
        if (warmed.has(u)) continue;
        warmed.add(u);
        fetch(u, { credentials: 'omit' }).catch(() => warmed.delete(u));
      }
    });
  }
  /* Says a line: {en, voice} ("[...]" marks the learner's own answer; voice 'b' is the second person, am_michael).
     o.box: the element whose .kw words light up; o.btn: the button outlined while it plays. Resolves true when the
     line was heard to its end, false when it was stopped or could not play. A line that starts stops the last one. */
  function say(line, o) {
    o = o || {};
    stop();
    sfxHush();
    const n = ++au.n, speed = o.speed === 'slow' ? 'slow' : 'normal';
    const el = au.el || (au.el = new Audio());
    return new Promise(done => {
      let over = false, tick = 0;
      const box = () => (typeof o.box === 'function' ? o.box() : o.box);
      const finish = ok => {
        if (over) return;
        over = true; clearTimeout(tick); clearTimeout(dead);
        el.onplaying = el.onended = el.onerror = null;
        if (au.stop === halt) au.stop = null;
        paint(box(), -1);
        if (o.btn) o.btn.classList.remove('playing');
        if (o.end) o.end(ok);
        done(ok);
      };
      const halt = () => { try { el.pause(); } catch (e) {} finish(false); };
      au.stop = halt;
      if (o.btn) o.btn.classList.add('playing');
      const dead = setTimeout(() => { if (el.paused || !(el.currentTime > 0)) { note('El audio no llegó. Revisa la conexión y toca de nuevo.'); halt(); } }, 9000);
      let starts = timings(line, speed);
      const loop = () => {
        if (over || n !== au.n) return;
        if (!starts && isFinite(el.duration) && el.duration > 0) starts = estimate(line.en, el.duration);
        if (starts) { const t = el.currentTime; let i = -1; while (i + 1 < starts.length && starts[i + 1] <= t + 0.03) i++; paint(box(), i); }
        tick = setTimeout(loop, 50);
      };
      el.onplaying = () => { clearTimeout(dead); if (o.start) o.start(); loop(); };
      el.onended = () => finish(true);
      const go = (fmt, last) => {
        el.onerror = () => { if (over || n !== au.n) return; if (!last && au.alt) go(au.alt, true); else { note('No se pudo reproducir el audio en este teléfono.'); finish(false); } };
        el.src = urlOf(line, speed, fmt);
        try { el.preservesPitch = true; el.playbackRate = 1; } catch (e) {}
        let p;
        try { p = el.play(); } catch (e) { return el.onerror(); }
        if (p && p.catch) p.catch(e => {
          if (over || n !== au.n || (e && e.name === 'AbortError')) return;
          if (e && e.name === 'NotAllowedError') { note('Toca otra vez para escuchar.'); finish(false); } else el.onerror();
        });
      };
      ready.then(() => { if (over || n !== au.n) return; if (!au.fmt) { note('Este navegador no puede reproducir el audio de la clase.'); finish(false); } else go(au.fmt, !au.alt); });
    });
  }
  function stop() { if (au.stop) au.stop(); }
  /* Inside the first tap: the one <audio> element is started once (an empty clip), so an iPhone lets it play every
     later line by itself, also after a pause or a timer (WebKit lifts its restriction at a play() inside a tap). */
  function unlock() {
    if (au.unlocked) return;
    au.unlocked = true;
    const el = au.el || (au.el = new Audio());
    try { el.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; const p = el.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  }
  const busy = () => !!(au.el && !au.el.paused && !au.el.ended);
  const syll = w => Math.max(1, (w.toLowerCase().replace(/[^a-z]/g, '').replace(/e$/, '').match(/[aeiouy]+/g) || []).length) + (/[.,?!;:]$/.test(w) ? 0.6 : 0);
  function estimate(en, dur) {
    const ws = plain(en).split(' ').map(syll), total = ws.reduce((a, b) => a + b, 0), lead = Math.min(0.15, dur * 0.08), span = Math.max(0.1, dur - lead - 0.15);
    let at = 0;
    return ws.map(w => { const s = lead + span * at / total; at += w; return s; });
  }
  function paint(box, i) {
    if (!box) return;
    box.querySelectorAll('.kw').forEach((s, k) => s.classList.toggle('on', k === i));
  }
  // A line as words that can light up; the learner's own answer marked as a slot.
  function words(en) {
    let inSlot = false;
    return String(en).trim().split(/\s+/).map(tok => {
      const open = tok.startsWith('['), close = tok.includes(']');
      let html;
      if (open || inSlot) {
        const m = /^\[?([^\]]*)(\]?)(.*)$/.exec(tok);
        html = `<span class="slot">${esc(m[1])}</span>${esc(m[3] || '')}`;
      } else html = esc(tok);
      if (open) inSlot = true;
      if (close) inSlot = false;
      return `<span class="kw">${html}</span>`;
    }).join(' ');
  }
  let noteTimer = 0;
  function note(text) {
    let n = $('#audioNote');
    if (!n) { n = document.createElement('p'); n.id = 'audioNote'; n.className = 'audio-note'; n.setAttribute('role', 'status'); document.body.appendChild(n); }
    n.textContent = text; n.hidden = false;
    clearTimeout(noteTimer); noteTimer = setTimeout(() => { n.hidden = true; }, 4500);
  }

  /* ---------- sound cues (assets/sounds, js/app/sounds.js) ---------- */
  const fx = { ctx: null, gain: null, buf: {}, asked: false, touched: false, src: null };
  function sfxWake(e) {
    if (e && e.target && e.target.closest && e.target.closest('.hx input')) return;
    fx.touched = true;
    if (IN_APP || !sfxOn()) return;
    try {
      if (!fx.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        fx.ctx = new AC(); fx.gain = fx.ctx.createGain(); fx.gain.connect(fx.ctx.destination);
      }
      if (fx.ctx.state !== 'running') fx.ctx.resume().catch(() => {});
      if (!fx.asked) {
        fx.asked = true;
        const ext = !APPLE && document.createElement('audio').canPlayType('audio/webm; codecs="opus"') ? 'webm' : 'mp3';
        for (const name of ['tap', 'step', 'said', 'done']) fetch(`../../assets/sounds/${name}.${ext}`, { credentials: 'omit' }).then(r => (r.ok ? r.arrayBuffer() : null))
          .then(b => b && new Promise((ok, no) => { const p = fx.ctx.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); })).then(buf => { if (buf) fx.buf[name] = buf; }).catch(() => {});
      }
    } catch (err) { fx.ctx = null; }
  }
  ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'].forEach(t => document.addEventListener(t, sfxWake, { capture: true, passive: true }));
  function cue(name) {
    if (!sfxOn() || IN_APP || busy() || !fx.ctx || fx.ctx.state !== 'running' || !fx.buf[name]) return false;
    try {
      const node = fx.ctx.createBufferSource(), g = fx.ctx.createGain();
      node.buffer = fx.buf[name]; node.connect(g); g.connect(fx.gain); node.start();
      const me = fx.src = { node, g };
      node.onended = () => { if (fx.src === me) fx.src = null; };
      return true;
    } catch (e) { return false; }
  }
  function sfxHush() {
    const s = fx.src;
    if (!s || !fx.ctx) return;
    fx.src = null;
    try { const t = fx.ctx.currentTime; s.g.gain.setValueAtTime(s.g.gain.value, t); s.g.gain.linearRampToValueAtTime(0, t + 0.06); s.node.stop(t + 0.07); } catch (e) {}
  }

  /* ---------- haptics ----------
     iPhone: Safari has no navigator.vibrate. Since iOS 18 a switch (<input type=checkbox switch>, Safari 17.4) plays the
     system haptic when the person toggles it. Up to iOS 26.4 a script could toggle it through label.click() inside a
     tap; iOS 26.5 stopped that, and only a real tap that reaches the switch, or a <label> wired to it, still does. So
     an element that should give a haptic carries, over its whole area, an invisible label holding a hidden switch:
     the learner's own tap toggles it. The page must leave that element in place until the tap is over (screens
     change with later()). Nothing is added on other phones, with the setting off, or with "reduce motion".
     Android: navigator.vibrate, the site's own short patterns (js/app/sounds.js). */
  const BUZZ = { ok: [10, 60, 14], step: 8, done: [14, 70, 14] };
  function arm(el, kind, force) {
    if (!el) return el;
    el.dataset.hx = kind;
    if (!IOS || !(force || hapticsOn()) || el.querySelector(':scope > .hx')) return el;
    const label = document.createElement('label'), sw = document.createElement('input');
    label.className = 'hx'; label.setAttribute('aria-hidden', 'true');
    sw.type = 'checkbox'; sw.setAttribute('switch', ''); sw.tabIndex = -1;
    sw.addEventListener('click', e => e.stopPropagation());   // the label passes the tap on: the element sees it once
    label.appendChild(sw); el.appendChild(label);
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    return el;
  }
  function buzz(kind) {
    if (IOS || !navigator.vibrate || !hapticsOn()) return;
    const act = navigator.userActivation;
    if (act && !act.hasBeenActive) return;
    try { navigator.vibrate(BUZZ[kind] || 8); } catch (e) {}
  }
  // Each moment gives one haptic: once its tap is over, the element's switch goes (a second tap on it is silent).
  document.addEventListener('click', e => {
    const t = e.target;
    if (!t || !t.closest || t.closest('.hx input')) return;
    const el = t.closest('[data-hx]');
    if (!el || el.disabled || el.dataset.hxDone) return;
    buzz(el.dataset.hx);
    if (el.dataset.hxKeep) return;   // haptics.html: a test button can be felt again and again
    el.dataset.hxDone = '1';
    later(() => { const l = el.querySelector(':scope > .hx'); if (l) l.remove(); }, 150);
  }, true);

  /* ---------- small helpers ---------- */
  const icon = (name, label) => `<svg class="ic" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>${label ? esc(label) : ''}`;
  const ICONS = `<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>
<symbol id="i-volume-2" viewBox="0 0 24 24"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/></symbol>
<symbol id="i-snail" viewBox="0 0 24 24"><path d="M2 13a6 6 0 1 0 12 0 4 4 0 1 0-8 0 2 2 0 0 0 4 0"/><circle cx="10" cy="13" r="8"/><path d="M2 21h12c4.4 0 8-3.6 8-8V7a2 2 0 1 0-4 0v6"/><path d="m18 3 1.1 2.2"/><path d="m22 3-1.1 2.2"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></symbol>
<symbol id="i-x" viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></symbol>
<symbol id="i-arrow-right" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></symbol>
<symbol id="i-repeat" viewBox="0 0 24 24"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></symbol>
</defs></svg>`;
  if (document.body) document.body.insertAdjacentHTML('afterbegin', ICONS); else document.addEventListener('DOMContentLoaded', () => document.body.insertAdjacentHTML('afterbegin', ICONS));
  // A heading that takes the focus when a new screen arrives (as the live page does), without a ring.
  function focusHead(el) { if (!el) return; el.setAttribute('tabindex', '-1'); try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
  function live(text) { const l = $('#live'); if (l) { l.textContent = ''; later(() => { l.textContent = text; }, 30); } }

  return { IOS, IN_APP, APPLE, STANDALONE, motion, $, esc, later, sfxOn, setSfx, hapticsOn, lessons, say, stop, unlock, busy, preload, words, note,
    cue, arm, buzz, icon, focusHead, live, keyOf, urlOf, ready, audio: au, fx, BUZZ };
})();
