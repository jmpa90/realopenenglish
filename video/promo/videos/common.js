/* What the vertical videos share: the end card and the 15 s spot (hook, the real class, end card). */
'use strict';
PROMO.endCard = function endCard(S, t, o) {
  o = o || {};
  const W = S.W, k = o.quick ? 0.45 : 1;   // quick: everything is in within a second
  const card = S.add('', { w: W, h: S.H, style: 'background:radial-gradient(90% 50% at 50% 100%, #fff3c4 0%, rgba(255,243,196,0) 70%), var(--page)' });
  S.key(card, 'o', [[t, 0], [t + 0.5, 1]]);
  const brand = S.add(`<div style="text-align:center">${S.brand(150)}</div>`, { w: W, y: 330 });
  S.enter(brand, t + 0.3 * k, { dy: 30 });
  const head = S.add('<div class="h1" style="font-size:92px;text-align:center">Clases de inglés que tratan <span class="mark">de ti</span>.</div>', { x: 80, y: 600, w: 920 });
  S.enter(head, t + 0.7 * k, { dy: 30 });
  const tags = S.add('<div class="p" style="font-size:44px;text-align:center;color:var(--ink)">Gratis · sin anuncios · desde cero</div>', { w: W, y: 880 });
  S.enter(tags, t + 1.1 * k, { dy: 20 });
  const btn = S.add(`<div style="text-align:center"><span class="btn primary" style="font-size:52px">Empieza hoy, sin cuenta ${S.icon('arrow-right')}</span></div>`, { w: W, y: 1030 });
  S.enter(btn, t + 1.5 * k, { dy: 20, pop: true });
  const url = S.add(`<div style="text-align:center"><span class="p" style="font-size:46px;color:var(--ink);font-weight:600;border-bottom:5px solid var(--sun);padding-bottom:6px">${S.url}</span></div>`, { w: W, y: 1210 });
  S.enter(url, t + 1.9 * k, { dy: 20 });
  const p = S.add(S.peep(o.peep || 'explica'), { x: 300, y: 1390, w: 480 });
  S.enter(p, t + 0.9 * k, { dy: 80, d: 0.8 });
}

/* A 15 s spot for one persona: the hook with the person (voice line 'hook'), the phone with the first screen
   (line o.lines[0]), the class phrases with their karaoke, line o.lines[1], the end card (line 'end').
   o: {run, peep, hook (html), label, first (screen), phrases: [English text], after (screen), lines: [id, id]} */
PROMO.spot = async function spot(S, o) {
  await S.loadApp(o.run);
  await S.loadIcons(['arrow-right', 'volume-2']);
  const W = S.W;
  S.add('', { w: W, h: S.H, style: 'background:radial-gradient(120% 60% at 50% 0%, #fff3c4 0%, rgba(255,243,196,0) 60%), var(--page)' });
  const mark = S.add(S.brand(64), { x: 80, y: 170 });
  S.key(mark, 'o', [[0, 1], [2.3, 1], [2.6, 0]]);
  const hook = S.add(`<div class="h1" style="font-size:${o.hookSize || 112}px">${o.hook}</div>`, { x: 80, y: 300, w: 920 });
  let v = S.vo('hook', 0.15, { cap: false });
  const hookOut = Math.max(v.end + 0.5, 2.6);
  S.key(hook, 'o', [[0, 1], [hookOut, 1], [hookOut + 0.4, 0]]);
  S.key(hook, 'y', [[0, 318], [0.6, 300, 'out'], [hookOut, 300], [hookOut + 0.4, 220, 'in']]);
  const peep = S.add(S.peep(o.peep) + (o.prop ? `<span style="position:absolute;left:-6%;top:66%;font-size:170px">${o.prop}</span>` : ''), { x: o.peepX == null ? 330 : o.peepX, y: 960, w: o.peepW || 780 });
  S.key(peep, 'o', [[0, 1], [hookOut, 1], [hookOut + 0.4, 0]]);
  S.key(peep, 'y', [[0, 1010], [0.8, 940, 'out'], [hookOut, 940], [hookOut + 0.4, 1060, 'in']]);
  // the phone
  const ph = S.phone({ x: 250, y: 2000, w: 580, origin: '50% 6%' });
  const pin = hookOut - 0.1;
  let t = pin;
  ph.show(t, o.run, o.first, 0);
  v = S.vo(o.lines[0], t + 0.4);
  t = v.end + 0.15;
  let e = t;
  for (const p of o.phrases) e = ph.karaoke(e + 0.2, o.run, p, 'normal');
  S.key(ph.el, 's', [[t - 0.3, 1], [t + 0.3, 1.22], [e + 0.1, 1.22], [e + 0.6, 1]]);
  v = S.vo(o.lines[1], e + 0.3);
  if (o.after) ph.show(e + 0.6, o.run, o.after);
  // the end card as soon as the last line is said, and never later than 3.2 s before the end
  const endAt = Math.min(S.D - 3.2, Math.max(S.D - 4.6, v.end + 0.1));
  S.key(ph.el, 'y', [[pin, 2000], [pin + 0.8, 330, 'out'], [endAt - 0.4, 330], [endAt + 0.4, 2000, 'in']]);
  S.key(ph.el, 'o', [[pin - 0.01, 0], [pin, 1], [endAt + 0.4, 1], [endAt + 0.41, 0]]);
  const top = S.add(`<div class="h2" style="font-size:64px;text-align:center">${o.label}</div>`, { w: W, y: 170 });
  S.enter(top, pin + 0.3, { out: endAt - 0.4, dy: 20, od: 0.3 });
  PROMO.endCard(S, endAt, { peep: o.peep });
  S.vo('end', endAt + 0.4, { cap: false });
  return ph;
};
