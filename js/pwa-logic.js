/* The installable app without the DOM (docs/pwa.md): which install steps a phone gets, when the install card is
   offered, when a new version may take over, which lessons are kept for offline use, the time of the daily
   reminder, and the learner's progress carried from Safari into the app installed on an iPhone. window.YEPWA in
   the page (js/app/pwa.js uses it); require()d by tests/pwa.test.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YEPWA = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* How this browser installs the page:
     installed: already opened from the home screen; in-app: WhatsApp's, Instagram's or Facebook's own browser,
     which cannot install (point to Safari or Chrome); ios: Safari's Share → «Agregar a inicio» (iosOther: the same
     in Chrome or Firefox on an iPhone, whose Share button is at the top); prompt: Chrome's own install prompt was
     offered; android: an Android browser without the prompt (its menu); none: a computer without the prompt. */
  function installMode(o) {
    if (o.standalone) return 'installed';
    if (o.inApp) return 'in-app';
    if (o.ios) return /\b(CriOS|FxiOS|EdgiOS|OPiOS)\//.test(o.ua || '') ? 'iosOther' : 'ios';
    if (o.prompt) return 'prompt';
    if (/Android/.test(o.ua || '')) return 'android';
    return 'none';
  }
  /* WhatsApp's, Instagram's or Facebook's own browser (IN_APP of js/app/speech.js), told by the user agent,
     conservatively: the apps' own marks, or an iPhone/iPad page that is WebKit without the word Safari (every
     WKWebView). The app opened from its icon on the home screen is never one, although an iPhone's icon sends no
     "Safari/" either: there the reminder, the sounds and the haptic work as in Safari (tester round 3, M5).
     standalone: display-mode standalone, or navigator.standalone on an iPhone. */
  function inAppBrowser(ua, standalone) {
    if (standalone) return false;
    ua = String(ua || '');
    return /\b(WhatsApp|Instagram|FBAN|FBAV|FBIOS|FB_IAB|FB4A|MicroMessenger|Line\/)/.test(ua)
      || (/\b(iPhone|iPad|iPod)\b/.test(ua) && /AppleWebKit/.test(ua) && !/Safari\//.test(ua));
  }
  /* What the page runs on, for the install card's words (tester army, X-10: «en tu teléfono…, como el de WhatsApp» on a
     computer and on an iPad): an iPad (also Safari on an iPad, which calls itself a Mac with a touch screen), another
     tablet (Android without "Mobile"), a phone, else a computer. touch: navigator.maxTouchPoints. */
  function deviceKind(ua, touch) {
    ua = String(ua || '');
    if (/\biPad\b/.test(ua) || (/\bMacintosh\b/.test(ua) && (touch || 0) > 1)) return 'ipad';
    if (/\b(iPhone|iPod)\b/.test(ua) || /\bMobi/.test(ua)) return 'phone';
    if (/\bAndroid\b/.test(ua)) return 'tablet';
    return 'computer';
  }
  /* The card comes once the learner came back: a class on a second day (the first day already asks a lot of a
     beginner), and once dismissed it never comes back. Inside WhatsApp's, Instagram's or Facebook's browser it gives
     the steps in an order that carries the progress to the icon (js/app/pwa.js). o.days: the days with a class
     (the two learners, 5 Dec 2026). */
  function offerInstall(o) {
    return (o.days || 0) >= 2 && !o.dismissed && !['installed', 'none'].includes(o.mode);
  }
  /* A new version takes over only on a screen where nothing is going on: never in a class, at its end, in the
     first run or in a topic's question. */
  const QUIET = ['landing', 'hoy', 'frases', 'avance', 'yo', 'boot', 'error', 'offline'];
  const quiet = view => QUIET.includes(view);
  /* Once the new version has taken the page (controllerchange), the page reloads only if the moment is still quiet: a
     quiet screen with nothing half-done on it (the day's review on «Hoy», a postcard waiting to be pinned), hidden or
     not touched since the update was asked for. Otherwise it waits for the next quiet moment, the page in the
     background: a reload never comes in the middle of a step (tester round 4, p8: the takeover came 301 s after the
     page asked, in the middle of her review, which began again). o: {view, busy, hidden, touched}. */
  const reloadNow = o => quiet(o.view) && !o.busy && (!!o.hidden || !o.touched);

  /* The lessons kept on the phone: the one in progress, the next class in every topic it can be taken in, the
     class after it, and every class already done (their phrases make "Mis frases" and the reviews). audio: the
     lessons whose sound is fetched ahead, the current class and the next one. path(id): the lesson's file. */
  function keepList(L, user, cat, index, cur, path) {
    const lessons = [], audio = [];
    const add = (id, sound) => {
      if (!id || L.builtOf(id)) return;
      const { topic, n } = L.lessonParts(id);
      if (!L.hasLesson(index, topic, n)) return;
      const p = path(id);
      if (p && !lessons.includes(p)) lessons.push(p);
      if (sound && !audio.includes(id) && audio.length < 2) audio.push(id);
    };
    const plan = L.planNext(user, cat, index);
    const main = s => (s.n ? s.main || s.skins[0] || s.fallback : null);
    if (cur) add(cur, true);
    if (plan.n) {
      add(main(plan) + '-' + plan.n, true);
      plan.skins.concat(plan.fallback || []).forEach(t => add(t + '-' + plan.n, false));
    }
    // The class after the next: as if the next one were done (a built review in between needs no file).
    let ahead = user, step = plan;
    for (let k = 0; k < 3 && step && !step.finished; k++) {
      const id = step.b ? step.id : step.n ? main(step) + '-' + step.n : null;
      if (!id) break;
      ahead = Object.assign({}, ahead, { classes: ahead.classes.concat({ lesson: id, date: '2000-01-01', n: 5, values: {} }) });
      step = L.planNext(ahead, cat, index);
      if (step && step.n) { add(main(step) + '-' + step.n, true); break; }
    }
    user.classes.forEach(c => add(c.lesson, false));
    return { lessons, audio };
  }

  // "19:07" → "19:00": the reminder is sent per quarter hour (backend/push.py). null for anything else.
  function roundTime(s) {
    const m = /^([01]?\d|2[0-3]):([0-5]\d)(:\d\d)?$/.exec(String(s || '').trim());
    if (!m) return null;
    return String(+m[1]).padStart(2, '0') + ':' + String(+m[2] - (+m[2] % 15)).padStart(2, '0');
  }
  // The server's VAPID public key (base64url) as the bytes PushManager.subscribe wants.
  function keyBytes(b64) {
    const s = String(b64).replace(/-/g, '+').replace(/_/g, '/');
    const bin = (typeof atob === 'function' ? atob : x => Buffer.from(x, 'base64').toString('binary'))(s + '='.repeat((4 - (s.length % 4)) % 4));
    return Uint8Array.from(bin, c => c.charCodeAt(0));
  }

  /* On an iPhone the app installed on the home screen keeps its own storage, apart from Safari's: a guest's
     progress is carried over as one line of text through the clipboard ("Copiar mi avance" in Safari, "Pegar mi
     avance" in the app). The text is the profile itself, nothing is sent anywhere. */
  const PACK = 'YAENTENDI1:';
  function toB64(str) {
    if (typeof Buffer !== 'undefined' && typeof btoa !== 'function') return Buffer.from(str, 'utf8').toString('base64');
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function fromB64(b64) {
    if (typeof Buffer !== 'undefined' && typeof atob !== 'function') return Buffer.from(b64, 'base64').toString('utf8');
    const bin = atob(b64);
    return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
  }
  const packProfile = p => PACK + toB64(JSON.stringify(p)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  function unpackProfile(text) {
    const m = new RegExp(PACK + '([A-Za-z0-9_-]+)').exec(String(text || '').replace(/\s+/g, ''));
    if (!m || m[1].length > 200000) return null;
    try {
      const b = m[1].replace(/-/g, '+').replace(/_/g, '/');
      const p = JSON.parse(fromB64(b + '='.repeat((4 - (b.length % 4)) % 4)));
      return p && typeof p === 'object' && !Array.isArray(p) ? p : null;
    } catch (e) { return null; }
  }

  /* ---------- The same learner in two places (tester army, L-1, L-2 and L-9) ----------
     Each save numbers the profile (sv). A tab that finds on the phone a higher number than the one it read or wrote
     last is behind another tab: it reads the newer profile again, and never writes over it. */
  const svOf = p => (p && Number.isInteger(p.sv) && p.sv > 0 ? p.sv : 0);
  const lessonsOf = p => new Set(((p && Array.isArray(p.classes)) ? p.classes : []).map(c => c && c.lesson));
  // a has a class that b has not
  const hasMore = (a, b) => { const have = lessonsOf(b); return ((a && Array.isArray(a.classes)) ? a.classes : []).some(c => c && c.lesson && !have.has(c.lesson)); };
  /* Which profile an account starts with. server: the account's profile (null: none yet); local: the account's copy on
     this phone, {p, synced: the number the server had when it was last read or sent}; guest: the profile of a guest on
     this phone. Returns {use: 'server' | 'local' | 'guest' | '' (a first run), push: send it to the account now,
     dropGuest: the guest's profile goes (its classes are in the account's, or it becomes the account's), ask: null, or
     {acct: 'server' | 'local', phone: 'local' | 'guest'} when each has a class the other lacks: the learner chooses,
     nothing is joined and nothing is dropped without a word}. */
  function pickProfile(o) {
    const local = o.local && o.local.p && svOf(o.local.p) > (o.local.synced || 0) ? o.local : null;   // a copy not sent yet
    let acct = o.server ? 'server' : '', push = false;
    if (local) {
      // The server's is as this phone last saw it: the copy goes up as it is (a save that failed, then a reload).
      if (!o.server || svOf(o.server) === (local.synced || 0)) { acct = 'local'; push = true; }
      // Another phone saved meanwhile, and this one has a class the server's lacks.
      else if (hasMore(local.p, o.server)) return { use: '', push: false, dropGuest: false, ask: { acct: 'server', phone: 'local' } };
    }
    const base = acct === 'local' ? local.p : o.server;
    if (o.guest) {
      if (!base) return { use: 'guest', push: true, dropGuest: true, ask: null };   // the first sign-in after classes as a guest
      if (hasMore(o.guest, base)) return { use: '', push: false, dropGuest: false, ask: { acct: acct || 'server', phone: 'guest' } };
    }
    return { use: acct, push, dropGuest: !!o.guest && !!base, ask: null };
  }
  /* The classes of `from` that `into` lacks, put into it (changed in place) with their phrases and checkpoints, in the
     order of their days. True when one was added. A class is never taken away anywhere, so a class one tab has and the
     other lacks can only be a class that other tab has not seen. */
  function addClasses(into, from) {
    if (!into || !from || !Array.isArray(from.classes) || !Array.isArray(into.classes)) return false;
    const have = lessonsOf(into), added = [];
    for (const c of from.classes) if (c && c.lesson && !have.has(c.lesson)) { into.classes.push(c); have.add(c.lesson); added.push(c.lesson); }
    if (!added.length) return false;
    into.classes = into.classes.map((c, i) => [c, i]).sort((x, y) => (String(x[0].date) < String(y[0].date) ? -1 : String(x[0].date) > String(y[0].date) ? 1 : x[1] - y[1])).map(x => x[0]);
    for (const f of ['ph', 'cp']) if (into[f] && from[f] && typeof from[f] === 'object') for (const k of Object.keys(from[f])) if (!(k in into[f]) && added.some(l => k === l || k.startsWith(l + '.'))) into[f][k] = from[f][k];
    return true;
  }
  /* What another tab saved in the same instant as this one, joined into this tab's profile (mine, changed in place),
     so the save that follows loses neither: classes, phrases, checkpoints, moments, answers, the log. Rare: a tab reads
     the other's profile again as soon as it is told (the storage event) or shown. */
  function mergeProfile(mine, theirs) {
    if (!mine || !theirs || typeof theirs !== 'object') return mine;
    addClasses(mine, theirs);
    const keys = (into, from) => { if (from && typeof from === 'object' && !Array.isArray(from)) for (const k of Object.keys(from)) if (!(k in into)) into[k] = from[k]; };
    for (const f of ['ph', 'cp', 'ms', 'gates', 'gu']) if (mine[f] && typeof mine[f] === 'object') keys(mine[f], theirs[f]);
    if (mine.vals && theirs.vals && typeof theirs.vals === 'object') for (const t of Object.keys(theirs.vals)) { if (!mine.vals[t]) mine.vals[t] = theirs.vals[t]; else keys(mine.vals[t], theirs.vals[t]); }
    const union = (a, b) => { const seen = new Set(a.map(x => JSON.stringify(x))); return a.concat((Array.isArray(b) ? b : []).filter(x => !seen.has(JSON.stringify(x)))); };
    for (const f of ['hid', 'wanted', 'asked', 'rd', 'own', 'later']) if (Array.isArray(mine[f])) mine[f] = union(mine[f], theirs[f]);
    if (Array.isArray(mine.log)) mine.log = union(mine.log, theirs.log).sort((x, y) => (String(x.d) < String(y.d) ? -1 : String(x.d) > String(y.d) ? 1 : 0)).slice(-120);
    mine.days = Math.max(mine.days || 0, theirs.days || 0);
    mine.sv = Math.max(svOf(mine), svOf(theirs));
    return mine;
  }

  return { installMode, inAppBrowser, deviceKind, offerInstall, QUIET, quiet, reloadNow, keepList, roundTime, keyBytes, packProfile, unpackProfile, PACK, svOf, pickProfile, addClasses, mergeProfile };
}));
