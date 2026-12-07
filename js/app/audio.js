/* The lesson audio as files (tools/audio/README.md), and the words that light up while a phrase plays.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope.

   A phrase without anything the learner typed was rendered once with Kokoro (voice af_heart), slow and normal, and
   is in the site bucket under AUDIO_DIR. The page plays that file through one <audio> element (which sounds with
   an iPhone's silent switch on, and inside WhatsApp's or Instagram's browser, where the phone's own voice often
   does not), and falls back to the phone's voice (js/app/speech.js) when there is no file or it cannot play. */
'use strict';
const AUDIO_DIR = 'audio/k8/';   // the version of tools/audio/pins.json
const AUDIO_TYPES = { webm: 'audio/webm; codecs="opus"', mp3: 'audio/mpeg', wav: 'audio/wav' };
const audioFiles = { man: null, fmt: '', idx: new Map(), asked: new Map(), el: null, blobs: new Map(), cancel: null };
const audioKeyOf = window.YEAudioKey || (() => '');
/* The manifest says which lessons have an index and in which formats the files exist; the first one this browser
   plays is used (WebM/Opus; MP3 on iPhones before iOS 17.4). Without a manifest everything is as before. */
// Sound from this page plays like music, not like a ring: also with the silent switch on (Safari 16.4 and later).
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
const audioReady = fetch(AUDIO_DIR + 'manifest.json', { credentials: 'omit' }).then(r => (r.ok ? r.json() : null)).then(man => {
  if (!man || !Array.isArray(man.idx) || !Array.isArray(man.formats)) return;
  const probe = document.createElement('audio'), ua = navigator.userAgent || '';
  // Apple's WebKit gets MP3 first: WebM arrived only in iOS 17.4 and still fails there from a blob (WebKit bug 245428).
  const apple = IOS || (/Safari\//.test(ua) && !/Chrom(e|ium)|Android/.test(ua));
  const order = apple ? man.formats.slice().sort((a, b) => (b === 'mp3') - (a === 'mp3')) : man.formats;
  const fmt = probe.canPlayType ? order.find(f => AUDIO_TYPES[f] && probe.canPlayType(AUDIO_TYPES[f])) : '';
  if (!fmt) return;
  audioFiles.man = man; audioFiles.fmt = fmt;
}).catch(() => {});
audioReady.then(() => audioIndex('_shared'));   // words of the interest table and the sample phrase
// The index of a lesson: which of its sentences have files, and when each word starts. Asked for once.
function audioIndex(name) {
  if (audioFiles.asked.has(name)) return audioFiles.asked.get(name);
  const p = audioReady.then(() => {
    if (!audioFiles.man || !audioFiles.man.idx.includes(name)) return;
    return fetch(`${AUDIO_DIR}idx/${name}.json`, { credentials: 'omit' }).then(r => (r.ok ? r.json() : null)).then(idx => {
      if (idx && typeof idx === 'object') for (const k of Object.keys(idx)) audioFiles.idx.set(k, idx[k]);
    });
  }).catch(() => {});
  audioFiles.asked.set(name, p);
  return p;
}
// Waits for a lesson's index, but never long: a slow network leaves the class on the phone's voice.
const audioFor = id => Promise.race([audioIndex(id), new Promise(ok => setTimeout(ok, 1500))]);
// voice: 'b' for the second person of a conversation (js/app/hear.js), a file of its own in another voice.
const audioHas = (text, voice) => !!text && !!audioFiles.fmt && audioFiles.idx.has(audioKeyOf(text, voice));
// A key the encoders could not make as Opus within the loudness limits has only MP3 files (its index entry says
// 'mp3' as a third item; tools/audio/render.py): every browser here plays MP3.
const audioFmtOf = key => { const t = audioFiles.idx.get(key); return Array.isArray(t) && t[2] === 'mp3' ? 'mp3' : audioFiles.fmt; };
const audioUrl = (text, speed, voice) => (audioHas(text, voice) ? `${AUDIO_DIR}f/${audioKeyOf(text, voice)}-${speed === 'slow' ? 's' : 'n'}.${audioFmtOf(audioKeyOf(text, voice))}` : null);
function audioTimings(text, speed, voice) {
  const t = audioFiles.idx.get(audioKeyOf(text, voice)), w = Array.isArray(t) ? t[speed === 'slow' ? 0 : 1] : null;
  return Array.isArray(w) ? w.map(x => x / 100) : null;
}
/* The next phrases are fetched ahead and kept as blobs (at most 40), so a tap plays at once and a class already
   opened keeps sounding through a tunnel. */
function audioPreload(texts, voice, speeds) {
  for (const text of texts) for (const speed of speeds || ['slow', 'normal']) {
    const url = audioUrl(text, speed, voice);
    if (!url || audioFiles.blobs.has(url)) continue;
    audioFiles.blobs.set(url, '');
    fetch(url, { credentials: 'omit' }).then(r => (r.ok ? r.blob() : null)).then(b => {
      if (!b) return void audioFiles.blobs.delete(url);
      audioFiles.blobs.set(url, URL.createObjectURL(b));
      for (const [k, v] of audioFiles.blobs) { if (audioFiles.blobs.size <= 40) break; if (v && v !== (audioFiles.el || {}).src) { URL.revokeObjectURL(v); audioFiles.blobs.delete(k); } }
    }).catch(() => audioFiles.blobs.delete(url));
  }
}
afterRender.push(() => {
  const bs = [...document.querySelectorAll('#view [data-a="play"][data-t]')].slice(0, 6);
  audioPreload(bs.filter(b => b.dataset.voice !== 'b').map(b => b.dataset.t));
  audioPreload(bs.filter(b => b.dataset.voice === 'b').map(b => b.dataset.t), 'b');   // a line of the second person (js/app/chat.js)
});
/* A class's first phrase plays by itself when it opens, as every later one does, when the browser allows it: when the
   class was started by the learner's tap (tester round 3, M2). An iPhone lets a media element play without a tap only
   once a tap has started it, and the first phrase comes after the class's file is fetched: so that tap starts the one
   <audio> element on a moment of silence (js/player.js, A.start). A class picked up again after a reload, with no tap,
   waits for «Lento» as before. */
const SILENT = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
let tappedAt = -1e9, unlocked = false;
document.addEventListener('click', () => { tappedAt = Date.now(); }, true);
function audioUnlock() {
  unlocked = Date.now() - tappedAt < 1000;   // under a tap, or a moment after it (the first run's last «Continuar»)
  const el = audioFiles.el || (audioFiles.el = new Audio());
  if (!unlocked || (el.src && !el.paused)) return;   // no tap, or a phrase is playing (it was started by a tap)
  try { delete el.dataset.url; el.src = SILENT; const p = el.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
}
const mayPlay = () => unlocked;
function audioStop() {
  if (audioFiles.cancel) audioFiles.cancel();
  karaokeStop();
}
/* One part of what is said (js/app/speech.js, say): its file when there is one, else the phone's voice. The same
   <audio> element plays everything: once a tap has started it, an iPhone lets it play the next part by itself. */
function playPart(p, cb) {
  const url = p.lang !== 'es' && p.speed ? audioUrl(p.text, p.speed, p.voice) : null;
  if (!url) return speakPart(p, cb);
  const el = audioFiles.el || (audioFiles.el = new Audio());
  let over = false;
  const finish = then => {
    if (over) return;
    over = true; clearTimeout(dead); el.onplaying = el.onended = el.onerror = null; audioFiles.cancel = null;
    if (then) then();
  };
  const voice = () => { try { el.pause(); } catch (e) {} karaokeStop(); speakPart(p, cb); };   // the file did not play: the phone's voice says it
  // Nothing after eight seconds: the voice says it, unless the file is in fact playing (a busy phone, a late event).
  const dead = setTimeout(() => { if (!el.paused && el.currentTime > 0 && el.onplaying) el.onplaying(); else finish(voice); }, 8000);
  audioFiles.cancel = () => { finish(); try { el.pause(); } catch (e) {} };
  el.onplaying = () => { clearTimeout(dead); cb.start(); karaokeStart(p.text, { el, starts: audioTimings(p.text, p.speed, p.voice) }); };
  el.onended = () => finish(() => { karaokeStop(); cb.end(); });
  el.preload = 'auto';
  el.dataset.url = url;   // which file this is, whatever copy of it plays
  // The learner's own speed ("Más lento, por favor", the setting under "Sobre mí") slows the file, at the same pitch.
  const rate = Math.min(1.25, Math.max(0.6, (p.rate || 1) / (p.speed === 'slow' ? 0.7 : 1)));
  // A copy fetched ahead that will not play is tried once more from its address before the voice takes over.
  const start = (src, last) => {
    const failed = () => { if (over || el.dataset.url !== url) return; if (last) finish(voice); else { audioFiles.blobs.delete(url); start(url, true); } };
    el.onerror = failed;
    el.src = src;
    try { el.preservesPitch = true; el.defaultPlaybackRate = rate; el.playbackRate = rate; } catch (e) {}
    let started;
    try { started = el.play(); } catch (e) { return failed(); }
    if (started && started.catch) started.catch(e => {
      if (over || el.src !== new URL(src, document.baseURI).href || (e && e.name === 'AbortError')) return;
      if (e && e.name === 'NotAllowedError') finish(() => cb.fail('tap')); else failed();
    });
  };
  const copy = audioFiles.blobs.get(url);
  start(copy || url, !copy);
}

/* ---------- The words light up as they are said ----------
   The English word being said and its piece of the blue line are marked, at both speeds. When each word starts
   comes from the render (the model's own durations); for the phone's voice, from its word events; and when there
   are neither, from an estimate by syllables. Only the look changes: the text a screen reader reads is the same. */
const kara = { text: '', starts: null, el: null, t0: 0, dur: 0, i: -1, raf: 0, timer: 0, heard: false };
const karaWords = text => String(text).trim().split(/\s+/);
const syllables = w => Math.max(1, (w.toLowerCase().replace(/[^a-z]/g, '').replace(/e$/, '').match(/[aeiouy]+/g) || []).length) + (/[.,?!;:]$/.test(w) ? 0.6 : 0);
// When each word would start in a phrase that lasts `dur` seconds, by its share of the syllables.
function karaEstimate(text, dur) {
  const ws = karaWords(text).map(syllables), total = ws.reduce((a, b) => a + b, 0), lead = Math.min(0.15, dur * 0.08), span = Math.max(0.1, dur - lead - 0.15);
  let at = 0;
  return ws.map(w => { const s = lead + span * at / total; at += w; return s; });
}
// info: {el, starts} for a file; {rate} for the phone's voice (its word events then move the mark: karaokeAt).
function karaokeStart(text, info) {
  karaokeStop();
  Object.assign(kara, { text, el: info.el || null, starts: info.starts || null, t0: performance.now(), i: -1, heard: false });
  kara.dur = info.el ? 0 : (karaWords(text).map(syllables).reduce((a, b) => a + b, 0) * 0.24 + 0.3) / (info.rate || 1);
  const tick = () => {
    if (kara.text !== text) return;
    let starts = kara.starts, t;
    if (kara.el) {
      t = kara.el.currentTime;
      if (!starts && isFinite(kara.el.duration) && kara.el.duration > 0) starts = kara.starts = karaEstimate(text, kara.el.duration);
    } else if (!kara.heard) {
      t = (performance.now() - kara.t0) / 1000;
      starts = starts || (kara.starts = karaEstimate(text, kara.dur));
    }
    if (starts && t != null) { let i = -1; while (i + 1 < starts.length && starts[i + 1] <= t + 0.03) i++; if (i !== kara.i) { kara.i = i; karaokePaint(); } }
    // A timer, not only animation frames: a page in the background still moves the mark.
    kara.timer = setTimeout(tick, 60);
  };
  tick();
}
// The phone's voice reached the word that starts at this character.
function karaokeAt(text, charIndex) {
  if (kara.text !== text || kara.el) return;
  kara.heard = true;
  const i = Math.max(0, String(text).slice(0, charIndex + 1).trim().split(/\s+/).length - 1);
  if (i !== kara.i) { kara.i = i; karaokePaint(); }
}
function karaokeStop() {
  clearTimeout(kara.timer);
  if (!kara.text) return;
  kara.text = ''; kara.i = -1; kara.el = null;
  document.querySelectorAll('.kw.on').forEach(e => e.classList.remove('on'));
}
const karaNorm = s => { s = String(s).replace(/\s+/g, ' ').trim(); return s.slice(0, 1).toUpperCase() + s.slice(1); };
// Each word of an element in its own <span class="kw">; the text itself does not change.
function karaWrap(el) {
  if (el.dataset.kw) return [...el.querySelectorAll('.kw')];
  if (el.children.length) return [];   // already has marks of its own (a word of "Fíjate"): left alone
  const words = karaWords(el.textContent);
  el.textContent = '';
  words.forEach((w, k) => { if (k) el.appendChild(document.createTextNode(' ')); const s = document.createElement('span'); s.className = 'kw'; s.textContent = w; el.appendChild(s); });
  el.dataset.kw = '1';
  return [...el.children];
}
function karaokePaint() {
  if (!kara.text) return;
  const want = karaNorm(kara.text);
  document.querySelectorAll('#view .en').forEach(en => {
    if (karaNorm(en.textContent) !== want) return;
    const words = karaWrap(en);
    words.forEach((s, k) => s.classList.toggle('on', k === kara.i));
    // Its blue line, piece by piece when it has as many pieces as the phrase has words; else by proportion.
    const say = en.parentElement && en.parentElement.querySelector(':scope > .say');
    if (!say || !words.length) return;
    const parts = karaWrap(say), j = kara.i < 0 ? -1 : parts.length === words.length ? kara.i : Math.min(parts.length - 1, Math.floor(kara.i * parts.length / words.length));
    parts.forEach((s, k) => s.classList.toggle('on', k === j));
  });
}
afterRender.push(karaokePaint);
