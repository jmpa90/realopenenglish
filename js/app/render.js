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
  // «Continuar» when it has just appeared, on the control's first sibling when it left, else on the heading.
  const was = keepScroll && act && act !== document.body && v0.contains(act) ? { a: act.dataset.a || '', v: act.dataset.v || '', id: act.id || '' } : null;
  const nextOn = !!v0.querySelector('#next:not([disabled]), #cnext');
  $('view').dataset.v = ui.view;   // the screen's name, for its layout
  $('view').innerHTML = (views[ui.view] || (() => ''))();
  // A postcard waiting to be pinned, and then its «Continuar», are the end of a class (docs/ux-bitacora.md): its way on
  // is in the bar, as in a class (tester round 4, p7).
  const tabs = user && NAV.some(n => n[0] === ui.view) && !$('view').querySelector('#pin, #doneNext');
  $('nav').classList.toggle('hidden', !tabs);
  if (tabs) $('nav').innerHTML = NAV.map(([k, e, n]) => `<button data-a="tab" data-v="${k}" class="${k === ui.view ? 'on' : ''}"><span>${icon(e)}</span>${n}</button>`).join('');
  $('topRight').innerHTML = user && !GUEST ? '<span class="badge demo hidden" id="saveWarn">No se pudo guardar. Revisa tu conexión.</span>' : '';
  document.documentElement.className = 'big' + bigNow();
  document.body.classList.toggle('flow', ['onb', 'lesson', 'class', 'gate'].includes(ui.view));   // less on the screen while something is being done
  navRoom();
  window.scrollTo(0, keepScroll ? y : 0);
  screenA11y(!keepScroll);
  if (was) keepFocus(was, nextOn);
  if (ui.view === 'onb') obSave();
  afterRender.forEach(f => f());
  arm();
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
function keepFocus(was, nextOn) {
  const v = $('view'), on = e => e && !e.disabled && e.offsetParent !== null;
  const same = [...v.querySelectorAll('[data-a]')].filter(e => e.dataset.a === was.a);
  const next = $('next') || $('cnext');
  const el = (!nextOn && on(next) && next) || (was.id && on($(was.id)) && $(was.id)) || same.find(e => (e.dataset.v || '') === was.v && on(e)) || same.find(on) || v.querySelector('h1');
  if (el) { if (el.tagName === 'H1') el.setAttribute('tabindex', '-1'); try { el.focus({ preventScroll: true }); } catch (e) {} }
}
function go(view, extra) { stopListening(); stopSaying(); audioNote(''); Object.assign(ui, { flash: '', noted: null }, extra || {}, { view }); render(); }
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
const playBtn = (text, mode, label) => `<button class="play" data-a="play" data-t="${esc(text)}" data-m="${mode || 'both'}" aria-label="Escuchar">${label || icon('volume-2')}</button>`;
// A phrase in the order the spec asks for: Spanish, English, respelling.
const line = (p, mode) => `<div class="line">${playBtn(p.en, mode)}<div><div class="es">${esc(p.es)}</div><div class="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div></div></div>`;

/* ---------- The phone's back button ----------
   It never leaves the site in the middle of something: it means "the screen before". One extra history entry is
   kept while the learner is anywhere but the first screen (the landing or "Hoy"); taking it back runs goBack and
   the entry is put again. On the first screen there is no extra entry, so back leaves as on any site. */
const isRoot = () => ['landing', 'hoy', 'boot', 'error'].includes(ui.view);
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
