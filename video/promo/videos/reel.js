/* Reel / TikTok / WhatsApp status, 30 s, 1080 × 1920. A hook in the first two seconds, the real first class
   (soccer) with its karaoke and its own Kokoro voice, "gratis, sin anuncios, a tu ritmo", and the end card. */
'use strict';
PROMO.define('reel', async S => {
  await S.loadApp('soccer');
  await S.loadIcons(['volume-2', 'check', 'arrow-right', 'gift', 'ban', 'clock']);
  const W = S.W;
  const END = 27;   // the end card: the last 3 s
  const bg = S.add('', { w: W, h: S.H, style: 'background:radial-gradient(120% 60% at 50% 0%, #fff3c4 0%, rgba(255,243,196,0) 60%), var(--page)' });
  void bg;

  /* 0 – 2.4: the hook, readable in the very first frame */
  const hook = S.add('<div class="h1" style="font-size:118px">¿Te da <span class="mark">vergüenza</span> hablar inglés?</div>', { x: 80, y: 300, w: 920 });
  S.key(hook, 'o', [[0, 1], [2.3, 1], [2.75, 0]]);
  S.key(hook, 'y', [[0, 318], [0.6, 300, 'out'], [2.3, 300], [2.75, 220, 'in']]);
  const sub = S.add('<div class="p" style="font-size:60px;color:var(--ink)">Aquí empiezas desde cero.<br>Nadie te apura.</div>', { x: 80, y: 860, w: 760 });
  S.enter(sub, 0.7, { out: 2.3 });
  const peep = S.add(S.peep('rosa'), { x: 520, y: 1080, w: 620 });
  S.key(peep, 'o', [[0, 1], [2.3, 1], [2.7, 0]]);
  S.key(peep, 'y', [[0, 1140], [0.8, 1080, 'out'], [2.3, 1080], [2.7, 1200, 'in']]);
  let v = S.vo('hook', 0.15, { cap: false });
  const mark = S.add(S.brand(64), { x: 80, y: 170 });
  S.key(mark, 'o', [[0, 1], [2.3, 1], [2.6, 0]]);

  /* the phone, with the real screens */
  const ph = S.phone({ x: 250, y: 2000, w: 580, origin: '50% 6%' });
  S.key(ph.el, 'y', [[2.4, 2000], [3.2, 400, 'out'], [END - 0.4, 400], [END + 0.4, 2000, 'in']]);
  S.key(ph.el, 'o', [[2.39, 0], [2.4, 1], [END + 0.4, 1], [END + 0.41, 0]]);

  // step labels above the phone
  const step = (n, text, t0, t1) => {
    const e = S.add(`<div class="h2" style="font-size:66px;display:flex;gap:22px;align-items:center"><span style="flex:none;width:84px;height:84px;border-radius:50%;background:var(--primary);color:#fff;display:grid;place-items:center;font-size:50px">${n}</span><span>${text}</span></div>`, { x: 70, y: 175, w: 940 });
    S.enter(e, t0, { out: t1, dy: 24, lift: 24, d: 0.45, od: 0.3 });
    return e;
  };

  let t = 2.5;
  ph.show(2.3, 'soccer', 'topics', 0);
  v = S.vo('zero', 2.75);

  t = Math.max(v.end + 0.3, 5.6);
  step(1, 'Eliges lo que te gusta', 2.9, t - 0.1);
  // class 1, phrase 1: listen (slow, then normal), read how it sounds, say it
  ph.show(t, 'soccer', 's-phrase');
  const step2At = t + 0.3;
  v = S.vo('listen', t + 0.2);
  let e = ph.karaoke(v.end + 0.15, 'soccer', 'I like soccer.', 'slow');
  e = ph.karaoke(e + 0.25, 'soccer', 'I like soccer.', 'normal');
  // zoom on the card while it plays
  const z0 = t + 0.2;
  S.key(ph.el, 's', [[z0, 1], [z0 + 0.7, 1.3, 'io'], [e + 1.4, 1.3], [e + 2.0, 1, 'io']]);
  S.key(ph.el, 'x', [[z0, 250], [z0 + 0.7, 250, 'io']]);
  v = S.vo('read', e + 0.2);
  // a yellow ring around "Así suena" (the phone is zoomed: the ring is drawn inside the screen)
  const ring = S.add('', { parent: ph.scr, style: 'width:84%;height:10.6%;left:8%;top:31%;border:6px solid var(--coral);border-radius:24px;z-index:5' });
  S.key(ring, 'o', [[v.at, 0], [v.at + 0.3, 1], [v.end + 0.5, 1], [v.end + 0.8, 0]]);
  v = S.vo('say', v.end + 0.15);
  const saidAt = v.at;
  // then the practice that follows
  ph.show(v.end + 0.7, 'soccer', 'ex-done');
  step(2, 'Escuchas y lees', step2At, saidAt - 0.1);

  // more of the same class: true phrases about what they like
  t = v.end + 0.9;
  ph.show(t, 'soccer', 'slot-picked');
  v = S.vo('true', t + 0.1);
  e = ph.karaoke(v.end + 0.2, 'soccer', 'My favorite team is Colo-Colo.', 'normal');
  e = ph.karaoke(e + 0.35, 'soccer', 'I watch the games on weekends.', 'normal');
  ph.show(e + 0.3, 'soccer', 'cdone');

  // free, no ads, your pace
  t = Math.max(e + 0.6, 20.6);
  ph.show(t + 1.2, 'soccer', 'home');
  step(3, 'La dices en voz alta', saidAt + 0.2, t - 0.35);
  v = S.vo('free', t);
  const chips = [['gift', 'Gratis'], ['ban', 'Sin anuncios'], ['clock', 'A tu ritmo']];
  const row = S.add('', { w: W, y: 185, style: 'display:flex;justify-content:center;gap:16px' });
  chips.forEach(([ic, label], i) => {
    const c = S.add(`<span class="chip on" style="font-size:40px;background:#fff">${S.icon(ic)} ${label}</span>`, { parent: row, inline: true });
    S.enter(c, t + i * 0.45, { out: END - 0.4, dy: 30, pop: true, od: 0.3 });
  });

  /* the end card */
  PROMO.endCard(S, END, { quick: true });
  S.vo('end', END + 0.3, { cap: false });   // the card says it on screen
});
