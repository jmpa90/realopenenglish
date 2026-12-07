/* Ya Entendí: anonymous usage counts (docs/metrics.md; "Lo que contamos" in privacidad.html).
   A fixed list of events, each with a few properties from fixed lists, sent in small batches with
   navigator.sendBeacon to /api/e. No cookie, no id: whether something is new ("the first class on this phone") is
   decided here, on the phone, and only the event leaves it. Nothing is sent when the browser asks not to be tracked
   (Global Privacy Control or Do Not Track). If /api/e does not exist or fails, nothing happens: no retry loop, no
   error on the page. `window.YEM` in the page; `require`d by tests/metrics.test.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YEM = factory().boot(root);
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const KEY = 'ye-m', URL = '/api/e', BATCH = 10, LEFT_AFTER = 30 * 60 * 1000;
  const STEPS = ['hunt', 'intro', 'words0', 'recall', 'confirm', 'learnerG', 'slot', 'gender', 'try', 'phrase', 'tip', 'sound',
    'ex', 'talk', 'chat', 'askBack', 'hear', 'ext', 'listenIntro', 'listen', 'minute', 'end'];
  const WEEKS = [2, 4, 8, 12];

  /* ---------- pure helpers ---------- */
  const pad = n => (n < 10 ? '0' : '') + n;
  const dayOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());   // the phone's own day
  const utc = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 86400000);
  const addDays = (s, n) => new Date(utc(s) + n * 86400000).toISOString().slice(0, 10);
  function isoWeek(s) {   // "2026-W49": the week a group of learners started in, shared by everyone who started then
    const d = new Date(utc(s)), wd = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - wd + 3);
    const y = d.getUTCFullYear(), w = Math.ceil(((d - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);   // its Thursday's year
    return y + '-W' + pad(w);
  }
  function device(ua, touch) {
    ua = String(ua || '');
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1)) return 'ipad';   // iPadOS says "Macintosh"
    if (/iPhone|iPod/.test(ua)) return 'iphone';
    if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'android_phone' : 'android_tablet';
    if (/Windows NT|Macintosh|CrOS|Linux x86_64|X11/.test(ua)) return 'desktop';
    return 'other';
  }
  const retBucket = d => (d <= 0 ? 'new' : d === 1 ? 'd1' : d < 7 ? 'd2_6' : d < 30 ? 'd7_29' : 'd30');

  /* ---------- the counter: env = { storage, send(body) -> bool, now() -> Date, ua, touch, app, off } ---------- */
  function create(env) {
    const off = !!env.off;
    let s = {};
    try { s = JSON.parse(env.storage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    s.q = Array.isArray(s.q) ? s.q.slice(-50) : [];
    s.ms = s.ms || {};
    const dev = device(env.ua, env.touch);
    const save = () => { try { env.storage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage full or blocked */ } };
    const today = () => dayOf(env.now());
    const flush = () => {
      if (off || !s.q.length) return;
      let ok = false;
      try { ok = env.send(JSON.stringify({ v: 1, e: s.q.slice(0, 25) })); } catch (e) { ok = false; }
      if (ok) { s.q = s.q.slice(25); save(); }
    };
    const emit = (name, props) => {
      if (off) return;
      s.q.push([name, Object.assign({ dev }, props || {})]);
      save();
      if (s.q.length >= BATCH) flush();
    };
    const milestone = m => {
      if (s.ms[m]) return;
      s.ms[m] = 1;
      emit('milestone', { m, cohort: s.co || isoWeek(today()) });
    };
    const backNextDay = () => { if (s.fc && today() === addDays(s.fc, 1)) milestone('back_next_day'); };
    const leftNow = () => {
      if (!s.cur) return;
      emit('left', { topic: s.cur.topic, step: STEPS.includes(s.cur.step) ? s.cur.step : 'other' });
      s.cur = null; save();
    };
    const api = {
      /* the page opened: once a day per phone, how long since this phone's first visit, and whether as the app */
      open() {
        if (off) return;
        const t = today();
        if (s.cur && env.now().getTime() - (s.cur.t || 0) > LEFT_AFTER) leftNow();   // a class left on another visit
        if (!s.f) s.f = t;
        if (s.d !== t) { s.d = t; emit('open', { ret: retBucket(daysBetween(s.f, t)), app: env.app ? '1' : '0' }); }
        if (env.app) api.installed();
        backNextDay();
        save(); flush();
      },
      classStart(topic, wk, firstEver) {
        if (off) return;
        if (firstEver && !s.ms.first_start) { s.co = isoWeek(today()); milestone('first_start'); }
        emit('class_start', { topic, wk: String(wk) });
        s.cur = { topic, wk: String(wk), step: 'intro', t: env.now().getTime() }; save();
      },
      step(type, topic, wk) {
        if (off) return;
        s.cur = Object.assign(s.cur || { topic, wk: String(wk) }, { step: type, t: env.now().getTime() });
        save();
      },
      classDone(topic, wk, nth) {
        if (off) return;
        s.cur = null;
        emit('class_done', { topic, wk: String(wk) });
        if (nth === 1 && !s.ms.first_class) { s.fc = today(); milestone('first_class'); }
        WEEKS.forEach(w => { if (+wk >= w) milestone('week' + w); });
        backNextDay();
        save();
      },
      classLeft() { if (!off) leftNow(); },
      handoff() { emit('handoff'); },
      installed() { if (!off && !s.inst) { s.inst = 1; emit('pwa_install'); } },
      flush,
      state: () => s,
    };
    return api;
  }

  /* ---------- in the page ---------- */
  function boot(w) {
    const noop = () => {};
    const quiet = { open: noop, classStart: noop, step: noop, classDone: noop, classLeft: noop, handoff: noop, installed: noop, flush: noop };
    try {
      const nav = w.navigator || {};
      const off = nav.globalPrivacyControl === true || nav.doNotTrack === '1' || w.doNotTrack === '1';
      const app = !!((w.matchMedia && w.matchMedia('(display-mode: standalone)').matches) || nav.standalone === true);
      const send = body => {
        if (nav.sendBeacon) return nav.sendBeacon(URL, new w.Blob([body], { type: 'text/plain' }));
        if (w.fetch) { w.fetch(URL, { method: 'POST', body, keepalive: true }).catch(noop); return true; }
        return false;
      };
      const m = create({ storage: w.localStorage, send, now: () => new Date(), ua: nav.userAgent, touch: nav.maxTouchPoints || 0, app, off });
      // Every call is guarded: a counting slip never stops a class.
      const safe = {};
      Object.keys(quiet).forEach(k => { safe[k] = function () { try { return m[k].apply(null, arguments); } catch (e) { return undefined; } }; });
      if (!off) {
        w.addEventListener('pagehide', safe.flush);
        w.document && w.document.addEventListener('visibilitychange', () => { if (w.document.visibilityState === 'hidden') safe.flush(); });
        w.addEventListener('appinstalled', safe.installed);
        safe.open();
      }
      return safe;
    } catch (e) {
      return quiet;
    }
  }

  return { create, device, isoWeek, retBucket, dayOf, addDays, daysBetween, STEPS, boot };
}));
