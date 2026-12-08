/* Ya Entendí, the page: sign-in and storage, first run, home, "Mis frases", progress, settings and the spoken
   class with ChatGPT, in the files of js/app/ (docs/architecture.md). The lesson player is js/player.js; everything
   without the DOM is js/logic.js. Behaviour comes from docs/content-plan.md and docs/content-spec.md; choices of
   ours are in docs/page-v2-notes.md.
   The files of js/app/ are classic scripts that index.html loads in order, before js/player.js. They share one
   scope: the top-level let, const and function names of each file are seen by the files after it. This one comes
   first: the shared state of the page: the owner's sample-week link, the storage keys, the small helpers ($, esc,
   readLocal, writeLocal, today, hourNow) and the learner (user, account, GUEST), the content (C), the screen state (ui) and
   the action, input and view tables (A, I, views, afterRender) every other file adds to. */
'use strict';
const L = window.YE;
/* The owner's way into a week without walking there (docs/course-plan.md, "Reading a week before it is written
   at scale"): ?semana=3&tema=soccer opens week 3 for a sample learner, in guest mode, kept apart from any real
   profile on this device (its own storage keys). &clase=4 starts at the fourth class of the week; &nuevo=1
   starts the sample again. Nothing changes for learners: without the parameters the page is as before. */
const SAMPLE_WEEK = (() => {
  try {
    const q = new URLSearchParams(location.search), u = +q.get('semana'), tema = q.get('tema') || '';
    if (!(u >= 3 && u <= L.LAST_UNIT) || !/^[a-z][a-z-]{1,30}$/.test(tema)) return null;
    return { u, tema, clase: Math.max(1, Math.min(6, Math.floor(+q.get('clase')) || 1)), nuevo: q.has('nuevo') };
  } catch (e) { return null; }
})();
const GKEY = SAMPLE_WEEK ? 'ye-sample-' + SAMPLE_WEEK.tema : 'roe-guest-v1';   // the guest profile; version 1 used the same key, so its profiles are converted
const LKEY = SAMPLE_WEEK ? 'ye-sample-lesson-' + SAMPLE_WEEK.tema : 'ye-lesson';      // where a lesson in progress stopped, on this device only
const SKEY = 'ye-setup';       // the answers of a first run that is not finished, on this device only
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const readLocal = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const writeLocal = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const today = () => window.YE_NOW || L.dayStr(new Date());   // YE_NOW: a fixed day, for tests
const hourNow = () => (window.YE_HOUR == null ? new Date().getHours() : +window.YE_HOUR);   // YE_HOUR: a fixed hour (0-23), for tests
// Site storage this browser refuses (cookies and site data blocked): nothing would be kept (tester army, L-10; pwa.js says so).
const STORE_OK = (() => { try { localStorage.setItem('ye-probe', '1'); localStorage.removeItem('ye-probe'); return true; } catch (e) { return false; } })();

let user = null, account = null, GUEST = false, moveLocal = false;
const C = { cat: null, interests: null, handoff: null, index: null, stamps: null, cards: null, lessons: {}, raw: {} };
const ui = { view: 'boot', google: false };
const A = {}, I = {}, views = {}, afterRender = [];
