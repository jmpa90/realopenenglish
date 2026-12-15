/* Rendering: render, go, focus and headings, the click/input dispatch to A and I, and the phone's back button.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Rendering ---------- */
// An icon of the page's own set (the <symbol>s at the top of index.html); decoration only, the words say what it is.
const icon = n => `<svg class="ic" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;
// «Mi bitácora» is the tab that was «Mi avance» (docs/ux-bitacora.md): its view keeps the name 'avance'.
const NAV = [['hoy', 'sun', 'Hoy'], ['frases', 'message-circle', 'Mis frases'], ['avance', 'book-open', 'Mi bitácora'], ['yo', 'user', 'Sobre mí']];
function render(keepScroll) {
  const y = window.scrollY, act = document.activeElement, v0 = $('view');
  // A tap that only changes this screen keeps the keyboard where it was (tester round 2): on the same control, on
  // «Continuar» when it has just appeared, on the control's first sibling when it left, on what the tap brought when
  // the control left with its siblings (ui.land), else on the heading.
  const was = keepScroll && act && act !== document.body && v0.contains(act) ? { a: act.dataset.a || '', v: act.dataset.v || '', t: act.dataset.t || '', m: act.dataset.m || '', id: act.id || '' } : null;
  /* ui.land: what a tap brings into this screen in the place of the control tapped (the English of «Ver mi frase en
     inglés», the tip of «¿Se oye bien?» «No», the learner's line in «Arma la conversación»). The focus goes there, also
     from a page with no focus (a finger on an iPhone, where VoiceOver follows it), and a screen reader reads what came,
     not the step's name again (tester army, X-5). */
  const land = keepScroll && ui.land && (was || !act || act === document.body) ? ui.land : '';
  ui.land = '';
  if (!keepScroll) liveLines.forEach(s => s.hush());   // a new screen: what the live lines said was about the last one
  const nextOn = !!v0.querySelector('#next:not([disabled]), #cnext');
  ui.drawnOn = today();   // a screen drawn on another day is drawn again when the page shows again (storage.js, dayCheck)
  $('view').dataset.v = ui.view;   // the screen's name, for its layout
  // ui.adopt: the very markup already on the screen (index.html's first paint, js/app/boot.js) is kept, not drawn again.
  const html = (views[ui.view] || (() => ''))();
  if (ui.adopt && ui.adopt === html && $('bootMsg')) $('bootMsg').remove(); else $('view').innerHTML = html;
  ui.adopt = '';
  // A postcard waiting to be pinned, and then its «Continuar», are the end of a class (docs/ux-bitacora.md): its way on
  // is in the bar, as in a class (tester round 4, p7).
  const tabs = user && NAV.some(n => n[0] === ui.view) && !$('view').querySelector('#pin, #doneNext');
  $('nav').classList.toggle('hidden', !tabs);
  // The open tab is said, not only shown (tester army, X-7).
  if (tabs) $('nav').innerHTML = NAV.map(([k, e, n]) => `<button data-a="tab" data-v="${k}" class="${k === ui.view ? 'on' : ''}"${k === ui.view ? ' aria-current="page"' : ''}><span>${icon(e)}</span>${n}</button>`).join('');
  document.title = TITLES[ui.view] ? TITLES[ui.view] + ' — Ya Entendí' : TITLE0;
  // An account's save that has not reached it yet: kept on this phone, and sent when the connection comes back (storage.js).
  $('topRight').innerHTML = user && !GUEST ? `<span class="badge demo${saveWarnOn() ? '' : ' hidden'}" id="saveWarn">Guardado en este teléfono. Falta subirlo a tu cuenta.</span>` : '';
  document.documentElement.className = 'big' + bigNow();
  document.body.classList.toggle('flow', ['onb', 'lesson', 'class', 'gate'].includes(ui.view));   // less on the screen while something is being done
  navRoom();
  window.scrollTo(0, keepScroll ? y : 0);
  screenA11y(!keepScroll);
  if (was) keepFocus(was, nextOn, land);
  else if (land) focusFirst([$('view').querySelector(land)]);
  if (ui.view === 'onb') obSave();
  afterRender.forEach(f => f());
  arm();
  tapGuard[keepScroll ? 'redrawn' : 'drawn'] = performance.now();   // a new screen, or the same one drawn again (below)
}
/* The room the tab bar takes at the bottom of the screen, for what stays on the screen above it (home's way into the
   class, index.html): measured, as the bar grows with large text; 0 while the tabs are hidden or sit at the top. */
function navRoom() {
  const n = $('nav'), r = n && !n.classList.contains('hidden') ? n.getBoundingClientRect() : null;
  document.documentElement.style.setProperty('--navh', (r && r.height && r.top > innerHeight / 2 ? Math.ceil(r.height) : 0) + 'px');
}
window.addEventListener('resize', navRoom);
try { new ResizeObserver(navRoom).observe($('nav')); } catch (e) {}   // the fonts arriving change its height
/* The text size in use (js/logic.js, bigNow): the learner's pick in «Sobre mí», else the phone's own text size. On an
   iPhone or iPad that is the size of its body text, which #textProbe (index.html) takes with font: -apple-system-body:
   WebKit sizes it by Settings › Display & Brightness › Text Size and Accessibility › Larger Text, in Safari, in the icon
   and in an app's own browser, and changes it while the page is open (docs/page-v2-notes.md). Where the keyword is
   unknown the probe keeps its 1px: 0, the phone's size is not known and nothing follows it. */
function phonePx() {
  const p = IOS && $('textProbe'), px = p ? parseFloat(getComputedStyle(p).fontSize) : 0;
  return px > 1 ? px : 0;
}
const bigNow = () => L.bigNow(user && user.set, phonePx());
// The learner may change the phone's size while away: read again when the page shows again and when the probe changes.
function bigAgain() {
  const c = 'big' + bigNow();
  if (ui.view === 'boot' || document.documentElement.className === c) return;
  document.documentElement.className = c;
  if (ui.view === 'yo') render(true);   // «Sobre mí» marks the size in use
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) bigAgain(); });
window.addEventListener('pageshow', bigAgain);
try { new ResizeObserver(bigAgain).observe($('textProbe')); } catch (e) {}
/* Every screen has one h1 (its question, its step or its greeting), English is marked as English, and on a new
   screen the focus goes to that heading, so a keyboard or a screen reader starts at the top of what changed. */
function screenA11y(moveFocus) {
  const v = $('view');
  let h = v.querySelector('h1');
  if (!h) {
    const old = v.querySelector('h2.q') || v.querySelector('.step') || v.querySelector('h2, h3');
    if (old) {
      h = document.createElement('h1');
      for (const a of old.attributes) h.setAttribute(a.name, a.value);
      h.innerHTML = old.innerHTML;
      old.replaceWith(h);
    }
  }
  v.querySelectorAll('.en, .gapline, .piece, .build, [data-en]').forEach(e => { if (!e.lang) e.lang = 'en'; });
  v.querySelectorAll('button[data-a]').forEach(b => { if (TOGGLES.has(b.dataset.a)) b.setAttribute('aria-pressed', b.classList.contains('sel') ? 'true' : 'false'); });
  if (moveFocus && h && ui.view !== 'boot') { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) {} }
}
const TOGGLES = new Set(['obToggle', 'topicToggle', 'slotPick', 'slotOther', 'huntPick', 'setDoor', 'setWhen', 'when', 'sayPick', 'gateAns',
  'setPace', 'setSpeed', 'setBig', 'setMode', 'setTry', 'setEs', 'setG', 'setUsted', 'setSfx']);
/* Where the keyboard goes after a tap that only changed this screen: «Continuar» when it has just appeared, the control
   itself (by its id, else by what it does and on what: a listen button keeps its own phrase), else a sibling, else what
   the tap brought (land), else the heading. Only an element that can hold the focus counts: a word of «Toca las
   palabras en orden» already placed keeps its room with visibility: hidden and refuses it, which left the keyboard on
   the page itself, back at «Atrás» (tester army, X-1). */
function keepFocus(was, nextOn, land) {
  const v = $('view');
  const same = [...v.querySelectorAll('[data-a]')].filter(e => e.dataset.a === was.a);
  const at = (k, e) => (e.dataset[k] || '') === was[k];
  const next = $('next') || $('cnext');
  focusFirst([!nextOn && next, was.id && $(was.id), ...same.filter(e => at('v', e) && at('t', e) && at('m', e)), ...same.filter(e => at('v', e)), ...same,
    land && v.querySelector(land), v.querySelector('h1')]);
}
// The first of these elements that takes the focus; one that is not a control takes it from the script only.
function focusFirst(list) {
  for (const el of list) {
    if (!el || el.disabled || el.offsetParent === null || getComputedStyle(el).visibility === 'hidden') continue;
    if (!el.matches('a[href], button, input, select, textarea, summary, [tabindex]')) el.setAttribute('tabindex', '-1');
    try { el.focus({ preventScroll: true }); } catch (e) {}
    if (document.activeElement === el) return el;
  }
  return null;
}
/* A control the keyboard reaches is never left under a bar (tester army, X-2): the top bar of a computer or an iPad, the
   tabs at the bottom of a phone, a step's bar. The page's scroll-padding (index.html) brings most of them out; Firefox
   leaves one a bar covers only in part where it is. Only after a key: a tap is never followed by a scroll. */
let keyNav = false;
window.addEventListener('keydown', () => { keyNav = true; }, true);
['pointerdown', 'touchstart'].forEach(t => window.addEventListener(t, () => { keyNav = false; }, { capture: true, passive: true }));
document.addEventListener('focusin', e => {
  const el = e.target;
  if (!keyNav || !el.getBoundingClientRect || !$('view').contains(el) || el.closest('.fwd')) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (document.activeElement !== el) return;
    const pad = getComputedStyle(document.documentElement), r = el.getBoundingClientRect();
    const top = parseFloat(pad.scrollPaddingTop) || 0, bottom = innerHeight - (parseFloat(pad.scrollPaddingBottom) || 0);
    const by = r.top < top ? r.top - top : r.bottom > bottom ? Math.min(r.bottom - bottom, r.top - top) : 0;
    if (Math.abs(by) >= 1) window.scrollBy(0, by);
  }));
});
// The page's title names the screen (tester army, X-9); the landing and the screens before it keep the site's own.
const TITLE0 = document.title;
const TITLES = { onb: 'Empezar', lesson: 'Tu clase', class: 'Tu clase', gate: 'Tu clase', hoy: 'Hoy', frases: 'Mis frases', avance: 'Mi bitácora', yo: 'Sobre mí',
  topics: 'Mis temas', editslot: 'Sobre mí', animal: 'Tu animal' };
/* The live lines where a screen reader hears what a tap did (the screen is drawn again, so the words go to a line
   outside it): #lessonLive (js/player.js) and #bitaLive (js/app/bitacora.js). say(...parts): Spanish as text, English
   as {en}, which is marked as English; empty parts are left out. A line speaks of its own screen only: a new screen
   (render) empties every line and drops words still on their way (tester army, X-6: «Eso es.» was read again at the
   end of «Hoy», and «I read novels.» in a Spanish voice). */
const liveLines = [];
function liveLine(id) {
  const el = document.createElement('div');
  el.className = 'vh'; el.id = id; el.setAttribute('role', 'status');
  document.body.appendChild(el);
  let t = 0;
  const say = (...parts) => {
    clearTimeout(t); el.textContent = '';
    t = setTimeout(() => parts.filter(p => p && (typeof p === 'string' || p.en)).forEach((p, i) => {
      if (i) el.append(' ');
      if (typeof p === 'string') { el.append(p); return; }
      const s = document.createElement('span'); s.lang = 'en'; s.textContent = p.en; el.append(s);
    }), 80);
  };
  say.hush = () => { clearTimeout(t); el.textContent = ''; };
  liveLines.push(say);
  return say;
}
function go(view, extra) { stopListening(); stopSaying(); audioNote(''); Object.assign(ui, { flash: '', noted: null, acctMsg: '' }, extra || {}, { view }); render(); }   // acctMsg: profile.js
/* A second tap that lands on the next screen (tester army, L-3 and B-1): a learner who taps twice, 0.1 to 0.6 s apart,
   had the second tap fall on the next screen's button in the same bar, and it skipped a phrase, a «Conversa» question,
   the topics of the first run or the struck stamp, or picked an answer he never chose. For a moment after a new screen
   is drawn a tap on it does nothing, nor does a tap that began on the screen before; on a screen drawn again in place,
   a tap on the very spot of the last one whose button was just replaced («Ver y escuchar», then «Me acordé»;
   «Timbrar», then «Continuar») waits as long. After that moment every tap works at once. Keys and the page's own clicks
   are never held back. window.YE_TAPGUARD: the moment in ms, for tests (0: off). */
const tapGuard = { drawn: -1e9, redrawn: -1e9, down: -1e9, last: null };
const tapQuiet = () => (window.YE_TAPGUARD == null ? 700 : Math.max(0, +window.YE_TAPGUARD || 0));
['pointerdown', 'touchstart', 'mousedown'].forEach(t => window.addEventListener(t, () => { tapGuard.down = performance.now(); }, { capture: true, passive: true }));
const tapSig = el => (el ? [el.dataset.a || el.tagName, el.dataset.v || '', el.dataset.m || '', el.id || ''].join('|') : '');
window.addEventListener('click', e => {
  if (!e.isTrusted || !e.detail) return;   // detail 0: a key (Enter, Space), never a finger
  const quiet = tapQuiet(), g = tapGuard, last = g.last, now = performance.now();
  const el = e.target.closest ? e.target.closest('[data-a], a, button, summary, label, input') : null, sig = tapSig(el);
  const same = last && Math.abs(e.clientX - last.x) < 24 && Math.abs(e.clientY - last.y) < 24;   // the very spot of the last tap
  if (quiet && (now - g.drawn < quiet || g.down < g.drawn || (same && g.redrawn > last.t && now - last.t < quiet && sig !== last.sig))) {
    e.preventDefault(); e.stopImmediatePropagation(); return;
  }
  g.last = { t: now, x: e.clientX, y: e.clientY, sig };
}, true);
/* A question with two answers, drawn in the page: window.confirm may never show inside WhatsApp's browser, and then
   «Dejarla y empezar otra» and «Borrar mi perfil de este teléfono» did nothing (tester army, B). The same sheet as
   «Compartir» (index.html, dialog.share): its two answers in a bar at its bottom, in sight at any text size; the safe
   one first, and the focus on it. o: {title, text, yes, no}; resolves true for «yes». It is a new screen for the tap
   guard above: the second tap of the tap that opened it does nothing. */
(() => {
  const st = document.createElement('style');
  st.textContent = `dialog.ask .share-body p { margin: .2rem 0 .6rem; }
  dialog.share.ask.flat { position: fixed; inset: 0; margin: auto; z-index: 60; height: fit-content; box-shadow: 0 0 0 100vmax rgba(31, 45, 92, .5); }`;   // without showModal
  document.head.appendChild(st);
})();
function askHere(o) {
  const old = $('askDlg');
  if (old) old.remove();
  const from = document.activeElement, d = document.createElement('dialog');
  d.className = 'share ask'; d.id = 'askDlg'; d.setAttribute('aria-labelledby', 'askH'); d.setAttribute('aria-describedby', 'askT');
  d.innerHTML = `<h2 id="askH">${esc(o.title)}</h2><div class="share-body"><p id="askT">${esc(o.text)}</p></div>
    <div class="share-acts stack"><button class="btn btn-primary full" id="askNo">${esc(o.no)}</button><button class="btn btn-ghost full" id="askYes">${esc(o.yes)}</button></div>`;
  document.body.appendChild(d);
  return new Promise(done => {
    let said = false;
    const end = yes => {
      if (said) return;
      said = true;
      try { if (d.open && d.close) d.close(); } catch (e) {}
      d.remove();
      if (!yes && from && from.isConnected && from.focus) try { from.focus({ preventScroll: true }); } catch (e) {}
      done(yes);
    };
    d.querySelector('#askNo').addEventListener('click', () => end(false));
    d.querySelector('#askYes').addEventListener('click', () => end(true));
    d.addEventListener('cancel', e => { e.preventDefault(); end(false); });   // Esc, or the phone's own way back
    if (d.showModal) d.showModal(); else { d.setAttribute('open', ''); d.classList.add('flat'); }
    tapGuard.drawn = performance.now();
    try { d.querySelector('#askNo').focus({ preventScroll: true }); } catch (e) {}
  });
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const f = A[el.dataset.a];
  if (f) f(el, e);
});
// Enter in a one-line field does what its «Continuar» does (tester round 2).
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || !e.target.matches || !e.target.matches('#view input.field')) return;
  const b = e.target.id === 'obName' ? $('obNext') : e.target.id === 'slotIn' ? $('next') : null;
  if (b && !b.disabled) { e.preventDefault(); b.click(); }
});
document.addEventListener('input', e => { const el = e.target.closest('[data-i]'); if (el && I[el.dataset.i]) I[el.dataset.i](el); });
A.tab = el => go(el.dataset.v);
A.play = el => sayEn(el.dataset.t, el.dataset.m || 'both', el.dataset.voice);   // data-voice="b": a line of the second person
// Home, with the next class already read, so its card shows the class's own title at once.
async function goHome(extra) {
  const plan = L.planNext(user, C.cat, C.index);
  try { await Promise.race([preload(plan.n ? plan.skins.concat(plan.fallback || []).map(id => id + '-' + plan.n) : []), new Promise(ok => setTimeout(ok, 2500))]); } catch (e) {}
  go('hoy', extra);
}
A.home = () => goHome();
// Each listen button says which phrase it plays, as home's do (tester army, X-8): a list of «Escuchar» says nothing.
const playBtn = (text, mode, label) => `<button class="play" data-a="play" data-t="${esc(text)}" data-m="${mode || 'both'}" aria-label="Escuchar: ${esc(text)}">${label || icon('volume-2')}</button>`;
// A phrase in the order the spec asks for: Spanish, English, respelling.
const line = (p, mode) => `<div class="line">${playBtn(p.en, mode)}<div><div class="es">${esc(p.es)}</div><div class="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div></div></div>`;

/* ---------- The phone's back button ----------
   It never leaves the site in the middle of something: it means "the screen before". One extra history entry is
   kept while the learner is anywhere but the first screen (the landing or "Hoy"); taking it back runs goBack and
   the entry is put again. On the first screen there is no extra entry, so back leaves as on any site. */
const isRoot = () => ['landing', 'hoy', 'boot', 'error', 'keep'].includes(ui.view);   // keep: boot.js, the choice after a sign-in
let armed = false, ignorePop = 0;
function arm() {
  if (isRoot()) { if (armed) { armed = false; ignorePop++; try { history.back(); } catch (e) { ignorePop--; } } return; }
  if (!armed && !ignorePop) { try { history.pushState({ ye: 1 }, ''); armed = true; } catch (e) {} }
}
function goBack() {
  const v = ui.view;
  if (v === 'onb') return A.obBack();
  if (v === 'lesson') return A.lessonBack();
  if (v === 'class') return A.classBack();
  if (v === 'gate') return ui.gate.route ? A.gateBack() : go(ui.gate.id ? 'hoy' : 'yo');
  if (v === 'animal') return go(ui.memBack || 'yo');
  if (v === 'avance' && bitaBack()) return;   // a day's page goes back to its week, the album to the week (js/app/album.js)
  if (v === 'topics' || v === 'editslot') return go('yo');
  if (!isRoot()) return go(user ? 'hoy' : 'landing');
}
window.addEventListener('popstate', () => {
  if (ignorePop) { ignorePop--; arm(); return; }
  armed = false;
  goBack();
  arm();
});
/* The page puts every screen at its own place (render: the top, or where it was): the browser never puts back a place
   it kept for an entry of its history. Home came back at its top after «Continuar» had brought the next class into
   sight: going home from another screen takes back the entry that screen had added (arm), and with it the place the
   browser had kept (tester army, A-1). */
try { history.scrollRestoration = 'manual'; } catch (e) {}
