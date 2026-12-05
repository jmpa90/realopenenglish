/* Explainer for the site and YouTube, 60 s, 1920 × 1080, calm and warm: who it is for, how a class works (the
   real first class), the optional conversation in the learner's own ChatGPT, and the twelve-week path. */
'use strict';
PROMO.define('explainer', async S => {
  await S.loadApp('soccer');
  await S.loadIcons(['volume-2', 'check', 'arrow-right', 'mic', 'eye', 'repeat', 'message-circle', 'calendar-days']);
  const W = S.W, H = S.H;
  S.add('', { w: W, h: H, style: 'background:radial-gradient(70% 90% at 100% 0%, #fff3c4 0%, rgba(255,243,196,0) 55%), var(--page)' });
  const LX = 130, LW = 860;
  // a scene title: small step label and a heading, in and out
  const title = (eyebrow, text, t0, t1, y) => {
    const e = S.add(`<div class="eyebrow" style="font-size:34px;margin-bottom:14px">${eyebrow}</div><div class="h1" style="font-size:76px">${text}</div>`, { x: LX, y: y || 150, w: LW });
    S.enter(e, t0, { out: t1, dy: 30, d: 0.6, od: 0.45 });
    return e;
  };
  const line = (html, t0, t1, y, size) => {
    const e = S.add(`<div class="p" style="font-size:${size || 40}px;color:var(--ink);display:flex;gap:22px;align-items:center">${html}</div>`, { x: LX, y, w: LW });
    S.enter(e, t0, { out: t1, dy: 20, d: 0.5, od: 0.4 });
    return e;
  };
  const bullet = (ic, text) => `<span style="flex:none;width:76px;height:76px;border-radius:22px;background:var(--soft);color:var(--primary);display:grid;place-items:center;font-size:40px">${S.icon(ic)}</span><span>${text}</span>`;

  /* A: who it is for */
  let v = S.vo('who', 0.8);
  const a = S.add('<div class="eyebrow" style="font-size:36px;margin-bottom:18px">Gratis · en español · desde cero</div><div class="h1" style="font-size:104px">Inglés para adultos que empiezan <span class="mark">desde cero</span>.</div>', { x: LX, y: 250, w: 1000 });
  S.enter(a, 0.1, { out: v.end + 0.6, d: 0.8, od: 0.5 });
  const cafe = S.add(S.peep('cafe'), { x: 1260, y: 170, w: 640 });
  S.enter(cafe, 0.3, { out: v.end + 0.6, dy: 60, d: 1 });

  /* the phone, on the right */
  const ph = S.phone({ x: 1330, y: 1200, w: 384, origin: '50% 6%' });
  let t = v.end + 0.9;
  const phoneIn = t;

  /* B: what you like */
  ph.show(phoneIn, 'soccer', 'topics', 0);
  v = S.vo('like', t + 0.3);
  const bOut = v.end + S.lines.built.dur + 1.1;
  title('Paso 1', 'Nos cuentas qué te gusta', t, bOut);
  ['⚽ Fútbol', '👪 Familia', '🍳 Cocina', '💼 Oficina', '✈️ Viajes', '🎵 Música', '🐱 Mascotas'].forEach((c, i) => {
    const e = S.add(`<span class="chip${i === 0 ? ' on' : ''}" style="font-size:38px">${c}</span>`, { x: LX + [0, 260, 540, 0, 290, 560, 300][i], y: 420 + Math.floor(i / 3) * 110 + (i === 6 ? 0 : 0) });
    if (i === 6) e._tr.y[0][1] = 640;
    S.enter(e, t + 0.6 + i * 0.25, { out: bOut, dy: 24, pop: true, od: 0.35 });
  });
  v = S.vo('built', v.end + 0.3);

  /* C: a class */
  t = bOut + 0.4;
  ph.show(t, 'soccer', 's-phrase');
  const cOut0 = t;
  v = S.vo('class', t + 0.3);
  let e = ph.karaoke(v.end + 0.2, 'soccer', 'I like soccer.', 'slow');
  const r1 = v.at;
  v = S.vo('read', e + 0.4);
  const ring = S.add('', { parent: ph.scr, style: 'width:84%;height:10.6%;left:8%;top:31%;border:5px solid var(--coral);border-radius:20px;z-index:5' });
  S.key(ring, 'o', [[v.at, 0], [v.at + 0.3, 1], [v.end + 0.4, 1], [v.end + 0.7, 0]]);
  const r2 = v.at;
  v = S.vo('say', v.end + 0.2);
  const r3 = v.at;
  e = ph.karaoke(v.end + 0.2, 'soccer', 'I like soccer.', 'normal');
  // zoom on the card for the listening part
  S.key(ph.el, 's', [[cOut0 + 0.2, 1], [cOut0 + 1, 1.18], [e + 0.2, 1.18], [e + 0.9, 1]]);
  ph.show(e + 0.6, 'soccer', 'ex-done');
  v = S.vo('practice', e + 0.7);
  const r4 = v.at;
  const cOut = v.end + 0.8;
  title('Paso 2', 'Una clase de unos minutos', cOut0, cOut);
  line(bullet('volume-2', 'Escuchas tu frase, lento y normal'), r1, cOut, 430);
  line(bullet('eye', 'Lees cómo suena, escrito como en español'), r2, cOut, 540);
  line(bullet('mic', 'La dices en voz alta, como te salga'), r3, cOut, 650);
  line(bullet('repeat', 'La practicas, sin notas ni apuro'), r4, cOut, 760);

  /* D: the conversation in your own ChatGPT (optional) */
  t = cOut + 0.4;
  ph.show(t, 'soccer', 'handoff');
  ph.show(t + 4.5, 'soccer', 'handoff-button');
  v = S.vo('gpt', t + 0.3);
  const g2 = S.vo('gpt2', v.end + 0.35);
  const dOut = g2.end + 0.9;
  title('Paso 3 · opcional', 'Si quieres, conversas por voz', t, dOut);
  const chat = [
    ['them', 'Hi, Rosa! Do you like soccer?'],
    ['me', 'Yes! I like soccer.'],
    ['them', 'Me too! What’s your favorite team?'],
    ['me', 'My favorite team is Colo-Colo.']
  ];
  chat.forEach(([who, text], i) => {
    const b = S.add(`<div class="bubble ${who}" style="font-size:32px;display:inline-block">${text}</div>`, { x: who === 'me' ? LX + 260 : LX, y: 388 + i * 100 });
    S.enter(b, t + 1.2 + i * 1.6, { out: dOut, dy: 20, od: 0.35 });
  });
  const note = S.add('<div class="p" style="font-size:28px">Ejemplo de conversación. ChatGPT es una aplicación de otra empresa; se usa con tu propia cuenta.</div>', { x: LX, y: 880, w: LW });
  void note;
  S.key(note, 'o', [[t + 1.2, 0], [t + 1.7, 1], [dOut, 1], [dOut + 0.35, 0]]);
  // the caption band sits at 940: the note moves up while captions show
  note._tr.y = [[0, 790]];

  /* E: twelve weeks */
  t = dOut + 0.4;
  ph.show(t, 'soccer', 'home');
  v = S.vo('path', t + 0.3);
  const goal = S.vo('goal', v.end + 0.4);
  const eOut = Math.max(goal.end + 0.8, 51);
  const phoneOut = eOut - 0.6;
  S.key(ph.el, 'y', [[phoneIn, 1200], [phoneIn + 0.9, 80, 'out'], [phoneOut, 80], [phoneOut + 0.8, 1200, 'in']]);
  S.key(ph.el, 'o', [[phoneIn - 0.01, 0], [phoneIn, 1], [phoneOut + 0.8, 1], [phoneOut + 0.81, 0]]);
  title('El camino', 'Doce semanas, una clase al día', t, eOut);
  for (let i = 0; i < 12; i++) {
    const col = i % 6, row = Math.floor(i / 6);
    const box = S.add(`<div style="width:124px;height:124px;border-radius:26px;border:4px solid ${i < 1 ? 'var(--primary)' : 'var(--ink)'};background:${i < 1 ? 'var(--soft)' : '#fff'};display:grid;place-items:center;font-family:var(--read);font-weight:800;font-size:50px;color:var(--ink)">${i + 1}</div>`, { x: LX + col * 146, y: 440 + row * 150 });
    S.enter(box, t + 0.8 + i * 0.12, { out: eOut, dy: 20, pop: true, od: 0.35 });
    const tick = S.add(`<div style="width:46px;height:46px;border-radius:50%;background:var(--sun);display:grid;place-items:center;font-size:30px;color:var(--ink)">${S.icon('check')}</div>`, { x: LX + col * 146 + 92, y: 440 + row * 150 - 14 });
    S.key(tick, 'o', [[goal.at + 0.2 + i * 0.22, 0], [goal.at + 0.4 + i * 0.22, 1], [eOut, 1], [eOut + 0.35, 0]]);
    S.key(tick, 's', [[goal.at + 0.2 + i * 0.22, 0.4], [goal.at + 0.5 + i * 0.22, 1, 'back']]);
  }
  const wk = S.add('<div class="p" style="font-size:34px;color:var(--ink)">Semana a semana: sobre tu vida y lo que te gusta.</div>', { x: LX, y: 760, w: LW });
  S.enter(wk, t + 2.4, { out: eOut, dy: 16 });

  /* F: the end card */
  t = Math.max(eOut + 0.3, 51.5);
  const card = S.add('', { w: W, h: H, style: 'background:radial-gradient(60% 80% at 80% 100%, #fff3c4 0%, rgba(255,243,196,0) 70%), var(--page)' });
  S.key(card, 'o', [[t, 0], [t + 0.6, 1]]);
  const br = S.add(S.brand(120), { x: LX, y: 170 });
  S.enter(br, t + 0.3);
  const hd = S.add('<div class="h1" style="font-size:88px">Clases de inglés que tratan <span class="mark">de ti</span>.</div>', { x: LX, y: 360, w: 1050 });
  S.enter(hd, t + 0.7);
  const tg = S.add('<div class="p" style="font-size:42px;color:var(--ink)">Gratis · sin anuncios · a tu ritmo</div>', { x: LX, y: 600 });
  S.enter(tg, t + 1.1, { dy: 20 });
  const url = S.add(`<div><span class="btn primary" style="font-size:46px">${S.url} ${S.icon('arrow-right')}</span></div>`, { x: LX, y: 720 });
  S.enter(url, t + 1.5, { dy: 20, pop: true });
  const pp = S.add(S.peep('rosa'), { x: 1330, y: 260, w: 560 });
  S.enter(pp, t + 0.6, { dy: 80, d: 1 });
  S.vo('end', t + 0.6, { cap: false });
});
