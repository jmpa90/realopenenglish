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

  return { installMode, inAppBrowser, offerInstall, QUIET, quiet, reloadNow, keepList, roundTime, keyBytes, packProfile, unpackProfile, PACK };
}));
