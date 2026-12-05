/* Speech: synthesis for the model, recognition that never grades, and copying text.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Speech: synthesis for the model, recognition that never grades ---------- */
const synth = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window ? window.speechSynthesis : null;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
if (synth) { try { synth.getVoices(); } catch (e) {} }
function voiceFor(prefixes) {
  let voices = [];
  try { voices = synth.getVoices() || []; } catch (e) {}
  for (const p of prefixes) {
    const v = voices.find(x => String(x.lang).replace('_', '-').toLowerCase().startsWith(p));
    if (v) return v;
  }
  return null;
}
let sayToken = 0;
// parts: [{text, lang: 'en' | 'es', rate, pause}] said one after another.
function say(parts) {
  if (!synth) return;
  const token = ++sayToken;
  try { if (synth.speaking || synth.pending) synth.cancel(); } catch (e) {}   // a cancel right before speak drops it on some phones
  let i = 0;
  const next = () => {
    if (token !== sayToken || i >= parts.length) return;
    const p = parts[i++], u = new SpeechSynthesisUtterance(p.text);
    const v = p.lang === 'es' ? voiceFor(['es-cl', 'es-mx', 'es-us', 'es-419', 'es']) : voiceFor(['en-us', 'en']);
    if (v) u.voice = v;
    u.lang = v ? v.lang : p.lang === 'es' ? 'es-MX' : 'en-US';
    u.rate = p.rate || 1;
    let ended = false;
    const end = () => { if (ended) return; ended = true; clearTimeout(guard); setTimeout(next, p.pause || 0); };
    const guard = setTimeout(end, 6000 + p.text.length * 200);   // some browsers never report the end
    u.onend = end; u.onerror = end;
    try { synth.speak(u); } catch (e) { end(); }
  };
  next();
}
// mode: 'both' (slow, a second and a half, normal: spec 2.5), 'slow', 'normal', 'read' (a Spanish voice reads the respelling: spec 3.4)
function sayEn(text, mode) {
  const s = user ? user.set : L.doorDefaults('');
  if (mode === 'read') return say([{ text: L.sayForSpanishVoice(text), lang: 'es', rate: 0.85 }]);
  if (mode === 'slow') return say([{ text, lang: 'en', rate: s.slow }]);
  if (mode === 'normal') return say([{ text, lang: 'en', rate: s.norm }]);
  say([{ text, lang: 'en', rate: s.slow, pause: 1500 }, { text, lang: 'en', rate: s.norm }]);
}
let rec = null;
function stopListening() { if (rec) { try { rec.abort(); } catch (e) {} rec = null; } }
function listen(lang, onText, onFail) {
  if (!SR) { onFail('unsupported'); return; }
  stopListening();
  sayToken++; if (synth) { try { synth.cancel(); } catch (e) {} }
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
