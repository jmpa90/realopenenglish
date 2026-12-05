/* The promo videos' stage: every picture is a function of one clock, so seek(t) draws frame t exactly and
   render.js can record any frame in any order. A video (videos/<id>.js) calls PROMO.define(id, build), where
   build(S) places things and gives each one keyframes; nothing animates by itself (no CSS transitions).
   Query: ?video=<id>[&t=<seconds>] (with t, that frame is drawn and kept: for looking at a single frame). */
'use strict';
(function () {
  const q = new URLSearchParams(location.search);
  const EASE = {
    lin: x => x,
    io: x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    out: x => 1 - Math.pow(1 - x, 3),
    in: x => x * x * x,
    back: x => { const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
  };
  const defs = {};
  const PROMO = window.PROMO = { define(id, build) { defs[id] = build; } };

  function value(keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, e] = keys[i];
      if (t < t1) {
        const [t0, v0] = keys[i - 1];
        const x = (EASE[e || 'io'])((t - t0) / (t1 - t0));
        return v0 + (v1 - v0) * x;
      }
    }
    return keys[keys.length - 1][1];
  }
  async function text(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return r.text(); }
  async function json(url) { return JSON.parse(await text(url)); }

  /* The Spanish lines of script.json. With voice-over (config "voiceover": true) each lasts as long as its
     rendered voice; without it (the default since the owner's review), as long as it takes to read: 14 characters
     a second, never under 1.4 s. */
  async function lines(id, cfg) {
    const script = await json('script.json');
    const out = {};
    const heard = cfg.voiceover ? await json('/work/voice/' + id + '/lines.json') : {};
    for (const [k, l] of Object.entries(script.videos[id].lines)) {
      out[k] = { text: l.text, dur: cfg.voiceover ? heard[k].dur : Math.max(1.4, l.text.length / 14), file: k + '.wav' };
    }
    return out;
  }

  async function start() {
    const id = q.get('video');
    const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    await load('videos/common.js');
    await load('videos/' + id + '.js');
    const cfg = await json('/work/config.json');
    const V = cfg.videos[id];
    const root = document.getElementById('stage');
    root.style.width = V.w + 'px'; root.style.height = V.h + 'px';
    const tracks = [], seqs = [], caps = [], audio = [], pending = [], phones = [];
    const icons = {};
    const S = {
      W: V.w, H: V.h, D: V.dur, fps: cfg.fps, url: cfg.url, root, cfg,
      vertical: V.h > V.w,
      lines: await lines(id, cfg),
      durations: await json('/work/app/durations.json'),
      app: {},
      /* An element: html, absolute at x, y (px) inside parent (default the stage). */
      add(html, o) {
        o = o || {};
        const d = document.createElement('div');
        d.className = (o.inline ? '' : 'abs ') + (o.cls || '');
        d.innerHTML = html;
        if (o.w) d.style.width = o.w + 'px';
        if (o.h) d.style.height = o.h + 'px';
        if (o.size) d.style.fontSize = o.size + 'px';
        if (o.style) d.style.cssText += o.style;
        (o.parent || root).appendChild(d);
        const tr = { node: d, x: [[0, o.x || 0]], y: [[0, o.y || 0]], s: [[0, o.s == null ? 1 : o.s]], o: [[0, o.o == null ? 1 : o.o]], r: [[0, 0]], origin: o.origin || '50% 50%' };
        d.style.transformOrigin = tr.origin;
        tracks.push(tr);
        d._tr = tr;
        return d;
      },
      /* Keyframes: key(el, 'o', [[t, v, ease], ...]); props x, y, s (scale), o (opacity), r (degrees). */
      key(el, prop, keys) { el._tr[prop] = keys.slice().sort((a, b) => a[0] - b[0]); return el; },
      /* Fade and lift in at t (d seconds), and out at t2. */
      enter(el, t, o) {
        o = o || {};
        const d = o.d || 0.5, dy = o.dy == null ? 40 : o.dy, y0 = el._tr.y[0][1];
        const ok = [[t, 0], [t + d, 1, 'out']], yk = [[t, y0 + dy], [t + d, y0, 'out']];
        if (o.out != null) { ok.push([o.out, 1], [o.out + (o.od || 0.4), 0, 'io']); if (o.lift) yk.push([o.out, y0], [o.out + (o.od || 0.4), y0 - o.lift, 'in']); }
        S.key(el, 'o', ok); S.key(el, 'y', yk);
        if (o.pop) S.key(el, 's', [[t, 0.85], [t + d * 1.2, 1, 'back']]);
        return el;
      },
      /* A picture that changes: a stack of <img>, each shown from its time on, cross-faded over fade seconds. */
      seq(parent, items, o) {
        o = o || {};
        const fade = o.fade == null ? 0.18 : o.fade;
        const list = items.slice().sort((a, b) => a[0] - b[0]).map(([t, src, f]) => {
          const img = new Image();
          img.decoding = 'sync';
          img.src = src;
          img.style.opacity = 0;
          parent.appendChild(img);
          pending.push(img.decode().catch(() => { throw new Error('no picture ' + src); }));
          return { t, img, fade: f == null ? fade : f };
        });
        seqs.push(list);
        return list;
      },
      /* A line at time at: its caption (unless cap is false; then the screen shows it in big type), and its voice
         when the video has voice-over. Returns {at, end}. */
      vo(lid, at, o) {
        o = o || {};
        const L = S.lines[lid];
        if (!L) throw new Error('no line ' + lid);
        if (S.cfg.voiceover) audio.push({ file: '/work/voice/' + id + '/' + L.file, at, gain: 1, kind: 'voice', dur: L.dur });
        if (o.cap !== false) S.captions(L.text, at, at + L.dur + (o.hold == null ? 0.35 : o.hold));
        return { at, end: at + L.dur };
      },
      sound(file, at, gain, kind) { audio.push({ file, at, gain: gain == null ? 1 : gain, kind: kind || 'phrase', dur: S.durations[file] || 0 }); return at + (S.durations[file] || 0); },
      /* Splits a line into caption chunks of at most max characters (two lines on screen), as even as the
         words allow and preferring a break after punctuation; each chunk is shown for its share of the time. */
      captions(textAll, t0, t1, max) {
        max = max || (S.vertical ? 56 : 80);
        const words = textAll.split(' ');
        const n = Math.ceil(textAll.length / max), target = textAll.length / n, chunks = [];
        let cur = '';
        words.forEach((w, i) => {
          cur = cur ? cur + ' ' + w : w;
          const left = words.length - i - 1;
          const punct = /[.,:;…?!]$/.test(w);
          if (left && chunks.length < n - 1 && (cur.length >= target || (punct && cur.length >= target * 0.6))) { chunks.push(cur); cur = ''; }
        });
        if (cur) chunks.push(cur);
        const total = chunks.reduce((a, c) => a + c.length, 0);
        let t = t0;
        for (const c of chunks) { const d = (t1 - t0) * c.length / total; caps.push([t, t + d, c]); t += d; }
      },
      icon(name) { return '<span class="ic">' + (icons[name] || '') + '</span>'; },
      async loadIcons(names) { for (const n of names) icons[n] = (await text('/node_modules/lucide-static/icons/' + n + '.svg')).replace(/<!--[\s\S]*?-->/g, ''); },
      peep(name) { return '<img src="/work/peeps/' + name + '.svg" style="width:100%;display:block" alt="">'; },
      brand(size) { return '<span class="brand" style="font-size:' + size + 'px">Ya <i>entendí</i></span>'; },
      async loadApp(run) { S.app[run] = await json('/work/app/' + run + '/capture.json'); return S.app[run]; },
      shot(run, name) {
        const s = S.app[run].shots.find(x => x.name === name || x.file === name);
        if (!s) throw new Error('no screen ' + run + '/' + name);
        return '/work/app/' + run + '/' + s.file;
      },
      phrase(run, text) {
        const p = S.app[run].phrases.find(x => x.normal && x.normal.text === text);
        if (!p) throw new Error('no phrase ' + run + ': ' + text);
        return p;
      },
      /* A phone with the real screens. Returns {el, scr, show(t, run, name), karaoke(t, run, text, speed)}. */
      phone(o) {
        const w = o.w, pad = Math.round(w * 0.032), h = Math.round((w - 2 * pad) * 2532 / 1170 + 2 * pad);
        const el = S.add('<div class="scr"></div><div class="notch"></div>', Object.assign({ cls: 'phone', h, style: `padding:${pad}px;border-radius:${Math.round(w * 0.14)}px` }, o));
        el.querySelector('.scr').style.borderRadius = Math.round(w * 0.11) + 'px';
        const scr = el.querySelector('.scr'), items = [];
        const P = {
          el, scr, items,
          show(t, run, name, f) { items.push([t, S.shot(run, name), f]); return P; },
          /* The phrase plays: its sound at t, each lit word at its own start (the page's own pictures). */
          karaoke(t, run, textEn, speed, gain) {
            const p = S.phrase(run, textEn)[speed || 'normal'];
            const dir = '/work/app/' + run + '/';
            items.push([t - 0.25, dir + p.frames[0]]);
            p.starts.forEach((s, i) => items.push([t + s / (p.rate || 1), dir + p.frames[i + 1], 0.06]));
            const end = S.sound(dir + p.audio, t, gain == null ? 1 : gain);
            items.push([end, dir + p.frames[0], 0.1]);
            return end;
          },
        };
        phones.push(P);
        return P;
      },
      ease: EASE
    };
    const capEl = S.add('<span></span>', { cls: 'cap', w: V.w, style: 'font-size:' + (V.cap.size) + 'px', x: 0, y: V.cap.y });
    const capSpan = capEl.firstChild;
    await defs[id](S);
    for (const P of phones) S.seq(P.scr, P.items);
    root.appendChild(capEl);   // captions over everything
    for (const s of seqs) s.forEach(x => (x.img.style.opacity = 0));
    await Promise.all(pending);
    await document.fonts.ready;
    caps.sort((a, b) => a[0] - b[0]);

    function seek(t) {
      for (const tr of tracks) {
        const o = value(tr.o, t);
        tr.node.style.opacity = o;
        tr.node.style.visibility = o <= 0.001 ? 'hidden' : 'visible';
        if (o > 0.001) tr.node.style.transform = `translate(${value(tr.x, t)}px, ${value(tr.y, t)}px) scale(${value(tr.s, t)}) rotate(${value(tr.r, t)}deg)`;
      }
      for (const list of seqs) {
        let cur = -1;
        for (let i = 0; i < list.length; i++) if (list[i].t <= t) cur = i;
        list.forEach((x, i) => {
          let o = 0;
          if (i === cur) o = 1;
          else if (i === cur - 1 && cur >= 0) o = 1;   // the one before stays under the fade
          x.img.style.opacity = o;
          x.img.style.zIndex = i === cur ? 2 : 1;
        });
        if (cur >= 0) { const x = list[cur]; x.img.style.opacity = x.fade > 0 ? Math.min(1, (t - x.t) / x.fade) : 1; }
      }
      const c = caps.find(c => t >= c[0] && t < c[1]);
      capSpan.textContent = c ? c[2] : '';
      capSpan.style.visibility = c ? 'visible' : 'hidden';
    }
    window.seek = seek;
    window.AUDIO = audio;
    window.CAPTIONS = caps;
    window.INFO = { id, w: V.w, h: V.h, dur: V.dur, fps: cfg.fps };
    seek(q.has('t') ? parseFloat(q.get('t')) : 0);
  }
  window.READY = start().then(() => true, e => { console.error(e); return 'error: ' + (e && e.message); });
})();
