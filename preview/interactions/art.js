/* The pictures of the interaction prototypes: the neighbours (people.svg, Open Peeps CC0) in small scenes drawn
   here as plain SVG in the page's colours. picture(), panel() and photo() return a whole <svg>; face() a portrait.
   Every person is a bust: "<id>-b", a face, "<id>-f" (src/people.js). A face can change while a person speaks
   (setFace). Nothing here moves by itself. */
'use strict';
window.ART = (() => {
  const INK = '#1f2d5c', SUN = '#ffc53d', SUN2 = '#e2a336', BLUE = '#3e63dd', SOFT2 = '#d2deff', GRASS = '#46a758', GRASS2 = '#3d9a50', CREAM = '#fff8f0',
    CORAL = '#ffcab8', NIGHT = '#2c3b75', WOOD = '#e8b98a', S = 'stroke="#1f2d5c" stroke-linecap="round" stroke-linejoin="round"';
  // The people's file, put into the page once (the <use> of every scene points into it).
  const ready = fetch('people.svg', { credentials: 'omit' }).then(r => (r.ok ? r.text() : '')).then(t => {
    const put = () => document.body.insertAdjacentHTML('afterbegin', t);
    if (document.body) put(); else document.addEventListener('DOMContentLoaded', put);
  }).catch(() => {});
  const BW = 940, BH = 1131;
  // A person, h units tall, the bust's top left at (x, y); flip: looking the other way.
  function bust(id, x, y, h, o) {
    o = o || {};
    const inner = `<use href="#${id}-b"/><use class="fc" data-f="${o.face || 'smile'}" href="#face-${o.face || 'smile'}" transform="translate(531 366)"/><use href="#${id}-f"/>`;
    return `<svg class="who" data-who="${o.who || id}" x="${x}" y="${y}" width="${(h * BW / BH).toFixed(1)}" height="${h}" viewBox="184 211 940 1131" overflow="visible">${o.flip ? `<g transform="translate(1308 0) scale(-1 1)">${inner}</g>` : inner}</svg>`;
  }
  // A person's face for a moment (face: 'talk' while they speak); with no face, the one they were drawn with.
  function setFace(root, who, face) {
    root.querySelectorAll(`.who[data-who="${who}"] .fc`).forEach(u => u.setAttribute('href', `#face-${face || u.dataset.f || 'smile'}`));
  }

  /* ---------- things ---------- */
  // A television on its stand, w wide; on the screen a pitch, or a score.
  function tv(x, y, w, o) {
    o = o || {};
    const h = w * 0.64, p = w * 0.07, sw = Math.max(2.5, w * 0.03);
    const sx = p, sy = p, swd = w - 2 * p, sh = h - 2 * p;
    const pitch = `<rect x="${sx}" y="${sy}" width="${swd}" height="${sh}" rx="${w * 0.03}" fill="${GRASS}"/>
      <path d="M${w / 2} ${sy}v${sh}" stroke="#fff" stroke-width="${sw * 0.6}" opacity=".9"/><circle cx="${w / 2}" cy="${h / 2}" r="${sh * 0.2}" fill="none" stroke="#fff" stroke-width="${sw * 0.6}" opacity=".9"/>
      <path d="M${sx} ${h / 2 - sh * 0.22}h${swd * 0.09}v${sh * 0.44}h-${swd * 0.09}M${sx + swd} ${h / 2 - sh * 0.22}h-${swd * 0.09}v${sh * 0.44}h${swd * 0.09}" fill="none" stroke="#fff" stroke-width="${sw * 0.6}" opacity=".9"/>
      <circle cx="${w * 0.66}" cy="${h * 0.4}" r="${w * 0.035}" fill="#fff" stroke="${INK}" stroke-width="${sw * 0.5}"/>`;
    const score = o.score ? `<rect x="${sx}" y="${sy}" width="${swd}" height="${sh}" rx="${w * 0.03}" fill="${NIGHT}"/>
      <text x="${w / 2}" y="${h / 2 + w * 0.07}" text-anchor="middle" font-family="Bricolage Grotesque, system-ui, sans-serif" font-weight="800" font-size="${w * 0.2}" fill="#fff">${o.score}</text>` : '';
    return `<g transform="translate(${x} ${y})">
      <path d="M${w * 0.4} ${h}l-${w * 0.08} ${w * 0.13}M${w * 0.6} ${h}l${w * 0.08} ${w * 0.13}M${w * 0.26} ${h + w * 0.13}h${w * 0.48}" fill="none" stroke-width="${sw}" ${S}/>
      <rect width="${w}" height="${h}" rx="${w * 0.07}" fill="#fff" stroke-width="${sw}" ${S}/>${score || pitch}</g>`;
  }
  // The back of a sofa (drawn before the people) and its seat and arms (after them).
  const sofaBack = (x, y, w, c) => `<rect x="${x + 6}" y="${y}" width="${w - 12}" height="120" rx="18" fill="${c}" stroke-width="3" ${S}/>`;
  const sofaFront = (x, y, w, c) => `<g stroke-width="3" ${S}><rect x="${x}" y="${y}" width="${w}" height="80" rx="16" fill="${c}"/>
    <rect x="${x - 6}" y="${y - 22}" width="34" height="100" rx="14" fill="${c}"/><rect x="${x + w - 28}" y="${y - 22}" width="34" height="100" rx="14" fill="${c}"/>
    <path d="M${x + 34} ${y + 16}H${x + w - 34}" stroke-opacity=".3" fill="none"/></g>`;
  // A table seen from the front, its top at y: a cloth, plates, a pot that steams.
  function table(x, y, w, o) {
    o = o || {};
    const plates = (o.plates || [0.2, 0.5, 0.8]).map(f => `<ellipse cx="${x + w * f}" cy="${y + 8}" rx="22" ry="7" fill="#fff" stroke-width="2.5" ${S}/><ellipse cx="${x + w * f}" cy="${y + 7}" rx="11" ry="3.5" fill="${o.food || '#f1a77a'}"/>`).join('');
    const pot = o.pot === false ? '' : `<g transform="translate(${x + w * (o.potAt || 0.5)} ${y - 6})"><path d="M-22 0h44l-4 22a6 6 0 0 1-6 5h-24a6 6 0 0 1-6-5z" fill="${SUN}" stroke-width="2.5" ${S}/><path d="M-26 0h52" stroke-width="3" ${S}/>
      <path d="M-8-8c-5-6 5-10 0-17M6-8c-5-6 5-10 0-17" fill="none" stroke-width="2.5" ${S} opacity=".55"/></g>`;
    const bread = o.bread ? `<g transform="translate(${x + w * o.bread} ${y + 2})"><path d="M-18 4c0-10 8-14 18-14s18 4 18 14z" fill="${SUN2}" stroke-width="2.5" ${S}/><path d="M-8-4l3 5M2-6l3 5" stroke-width="2" ${S}/></g>` : '';
    return `<rect x="${x}" y="${y + 12}" width="${w}" height="90" rx="6" fill="#fff" stroke-width="3" ${S}/>
      <path d="M${x} ${y + 30}h${w}" stroke="${BLUE}" stroke-width="5" opacity=".35"/><path d="M${x} ${y + 40}h${w}" stroke="${BLUE}" stroke-width="2" opacity=".35"/>
      <rect x="${x - 8}" y="${y}" width="${w + 16}" height="16" rx="6" fill="${WOOD}" stroke-width="3" ${S}/>${plates}${pot}${bread}`;
  }
  function ball(x, y, r) {
    const pent = a => { const pts = []; for (let i = 0; i < 5; i++) { const t = a + i * Math.PI * 2 / 5; pts.push(`${(x + Math.cos(t) * r * 0.36).toFixed(1)} ${(y + Math.sin(t) * r * 0.36).toFixed(1)}`); } return pts.join(' '); };
    let spokes = '';
    for (let i = 0; i < 5; i++) { const t = -Math.PI / 2 + i * Math.PI * 2 / 5; spokes += `M${(x + Math.cos(t) * r * 0.36).toFixed(1)} ${(y + Math.sin(t) * r * 0.36).toFixed(1)}L${(x + Math.cos(t) * r).toFixed(1)} ${(y + Math.sin(t) * r).toFixed(1)}`; }
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke-width="3" ${S}/><path d="${spokes}" stroke-width="2.5" ${S}/><polygon points="${pent(-Math.PI / 2)}" fill="${INK}"/>`;
  }
  const sparkle = (x, y, r, c) => `<path d="M${x} ${y - r}C${x + r * 0.15} ${y - r * 0.15} ${x + r * 0.15} ${y - r * 0.15} ${x + r} ${y}C${x + r * 0.15} ${y + r * 0.15} ${x + r * 0.15} ${y + r * 0.15} ${x} ${y + r}C${x - r * 0.15} ${y + r * 0.15} ${x - r * 0.15} ${y + r * 0.15} ${x - r} ${y}C${x - r * 0.15} ${y - r * 0.15} ${x - r * 0.15} ${y - r * 0.15} ${x} ${y - r}Z" fill="${c || SUN}" stroke-width="2" ${S}/>`;
  // ")))": a voice that carries, beside a head; dir 1 to the right, -1 to the left.
  const loud = (x, y, s, dir) => `<g fill="none" stroke-width="3" ${S} opacity=".8" transform="translate(${x} ${y}) scale(${dir || 1} 1)"><path d="M0-${s * 0.35}q${s * 0.25} ${s * 0.35} 0 ${s * 0.7}"/><path d="M${s * 0.3}-${s * 0.6}q${s * 0.42} ${s * 0.6} 0 ${s * 1.2}"/><path d="M${s * 0.62}-${s * 0.85}q${s * 0.6} ${s * 0.85} 0 ${s * 1.7}"/></g>`;
  const heart = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s / 24})" d="M12 21s-7.5-4.7-9.6-9.2C.8 8.4 2.6 4.5 6.4 4.1c2.3-.3 4.3 1 5.6 2.9 1.3-1.9 3.3-3.2 5.6-2.9 3.8.4 5.6 4.3 4 7.7C19.5 16.3 12 21 12 21z" fill="${c || '#f47b5d'}" stroke-width="${48 / s}" ${S}/>`;
  function moonWindow(x, y, w, h) {
    return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${NIGHT}" stroke-width="3" ${S}/>
      <path d="M${x + w * 0.62} ${y + h * 0.22}a${w * 0.17} ${w * 0.17} 0 1 0 ${w * 0.12} ${w * 0.3}a${w * 0.13} ${w * 0.13} 0 1 1 -${w * 0.12} -${w * 0.3}z" fill="${SUN}"/>
      ${sparkle(x + w * 0.25, y + h * 0.3, 5, '#fff')}${sparkle(x + w * 0.35, y + h * 0.68, 3.5, '#fff')}${sparkle(x + w * 0.8, y + h * 0.75, 3, '#fff')}
      <path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="${CREAM}" stroke-width="4"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="none" stroke-width="3" ${S}/></g>`;
  }
  function house(x, y, w) {
    const h = w * 0.78;
    return `<g stroke-width="3" ${S}><rect x="${x + w * 0.08}" y="${y + h * 0.42}" width="${w * 0.84}" height="${h * 0.9}" rx="6" fill="${CREAM}"/>
      <path d="M${x - w * 0.04} ${y + h * 0.46}L${x + w / 2} ${y}L${x + w * 1.04} ${y + h * 0.46}z" fill="${CORAL}"/>
      <rect x="${x + w * 0.66}" y="${y + h * 0.6}" width="${w * 0.17}" height="${w * 0.17}" rx="3" fill="${SOFT2}"/></g>`;
  }
  function stadium() {
    let crowd = '';
    const colors = [BLUE, SUN, '#f47b5d', '#fff', INK, '#8ec8f6'];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 26; i++) {
      const t = i / 25, x = 30 + t * 340, y = 64 + row * 13 - Math.sin(t * Math.PI) * 26 + (i % 2) * 2;
      crowd += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="${colors[(i * 7 + row * 3) % colors.length]}"/>`;
    }
    const light = x => `<path d="M${x} 112V22" stroke-width="3.5" ${S}/><rect x="${x - 15}" y="10" width="30" height="16" rx="4" fill="${SUN}" stroke-width="3" ${S}/><path d="M${x - 7} 14v8M${x} 14v8M${x + 7} 14v8" stroke="${CREAM}" stroke-width="2"/>`;
    return `${light(28)}${light(372)}
      <path d="M18 112C40 40 360 40 382 112Z" fill="${SOFT2}" stroke-width="3" ${S}/>
      <path d="M40 98C80 50 320 50 360 98" fill="none" stroke="${INK}" stroke-width="2" opacity=".25"/>${crowd}
      <path d="M0 108H400V160H0Z" fill="${GRASS}"/><path d="M0 108H400" stroke-width="3" ${S}/>
      <path d="M200 108V160M120 160L150 108M280 160L250 108" stroke="#fff" stroke-width="2.5" opacity=".7"/><ellipse cx="200" cy="134" rx="34" ry="12" fill="none" stroke="#fff" stroke-width="2.5" opacity=".7"/>`;
  }
  function goal(x, y, w, h) {
    let net = '';
    for (let i = 1; i < 6; i++) net += `M${x + w * i / 6} ${y}v${h}`;
    for (let i = 1; i < 4; i++) net += `M${x} ${y + h * i / 4}h${w}`;
    return `<path d="${net}" stroke="${INK}" stroke-width="1.5" opacity=".3"/><path d="M${x} ${y + h}V${y}H${x + w}V${y + h}" fill="none" stroke-width="5" stroke="#fff"/><path d="M${x} ${y + h}V${y}H${x + w}V${y + h}" fill="none" stroke-width="1.5" ${S} opacity=".5"/>`;
  }
  // A pennant on a stick, in the stripes of the learner's team (no badge, no name).
  const pennant = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V120" stroke-width="5" ${S}/>
    <path d="M2 4L92 26L2 50Z" fill="#fff" stroke-width="4" ${S}/><path d="M2 20L50 25M2 34L50 30" stroke="${INK}" stroke-width="7"/><path d="M2 4L92 26L2 50Z" fill="none" stroke-width="4" ${S}/></g>`;
  function door(x, y, w, h) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fbe7c4" stroke-width="3" ${S}/>
      <path d="M${x + w} ${y}L${x + w + w * 0.32} ${y + 14}V${y + h}L${x + w} ${y + h}Z" fill="${WOOD}" stroke-width="3" ${S}/><circle cx="${x + w + w * 0.22}" cy="${y + h * 0.55}" r="3" fill="${INK}"/>`;
  }
  const frame = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fff" stroke-width="3" ${S}/><rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="2" fill="${SOFT2}"/><path d="M${x + 6} ${y + h - 6}l${w * 0.3} -${h * 0.35} ${w * 0.2} ${h * 0.2} ${w * 0.15} -${h * 0.12} ${w * 0.23} ${h * 0.27}z" fill="${GRASS}" opacity=".8"/>`;
  const floor = (y, c) => `<rect x="-10" y="${y}" width="420" height="200" fill="${c || '#f6ead8'}"/><path d="M-10 ${y}H410" stroke="${INK}" stroke-width="2" opacity=".2"/>`;

  /* ---------- the pictures of «Escucha y toca el dibujo» (400 × 160) ---------- */
  const P = {
    stadium: () => stadium(),
    nightTv: () => `${moonWindow(24, 14, 92, 74)}${floor(118)}${sofaBack(128, 62, 118, CORAL)}${bust('abuelo', 140, 22, 140, { face: 'calm' })}${sofaFront(130, 118, 114, CORAL)}${tv(274, 34, 104)}`,
    playBall: () => `<path d="M0 104H400V160H0Z" fill="${GRASS}"/><path d="M0 104H400" stroke-width="3" ${S}/>${goal(258, 30, 122, 74)}${bust('pablo', 40, 6, 150, { face: 'smile' })}<path d="M-10 134C80 118 220 116 410 128V170H-10Z" fill="${GRASS2}" stroke-width="3" ${S}/>${ball(212, 122, 22)}`,
    friendsTv: () => `${floor(118)}${sofaBack(26, 62, 214, '#c8d6ff')}${bust('tu', 40, 22, 140, { face: 'awe' })}${bust('pablo', 118, 18, 144, { face: 'smile' })}${sofaFront(28, 118, 210, '#c8d6ff')}${tv(274, 34, 104)}`,
    familyTv: () => `${floor(118)}${sofaBack(14, 62, 236, CORAL)}${bust('abuela', 22, 26, 136, { face: 'calm' })}${bust('hijo', 86, 20, 142)}${bust('abuelo', 152, 26, 136)}${sofaFront(16, 118, 232, CORAL)}${tv(274, 34, 104)}`,
    aloneTv: () => `${floor(118)}${sofaBack(96, 62, 132, SOFT2)}${bust('abuelo', 106, 24, 140)}${sofaFront(98, 118, 128, SOFT2)}${tv(274, 34, 104)}`,
    bigFamily: () => `<circle cx="200" cy="96" r="96" fill="#fff" opacity=".55"/>${bust('hijo', 40, 16, 142)}${bust('pablo', 226, 14, 144, { flip: true })}${bust('tu', 134, 8, 146)}${bust('abuelo', 2, 56, 118)}${bust('abuela', 290, 58, 116, { flip: true, face: 'calm' })}`,
    smallFamily: () => `<circle cx="200" cy="96" r="80" fill="#fff" opacity=".55"/>${bust('abuela', 108, 30, 132, { face: 'calm' })}${bust('abuelo', 178, 26, 136, { flip: true })}${heart(186, 6, 26)}`,
    liveAlone: () => `${house(120, 8, 170)}${bust('abuelo', 120, 34, 130)}<path d="M0 150H400" stroke-width="3" ${S} opacity=".25"/>`,
    familyTable: () => `${bust('abuela', 30, 26, 128, { face: 'calm' })}${bust('hijo', 128, 20, 134)}${bust('tu', 230, 24, 130, { flip: true })}${table(24, 110, 352, { plates: [0.16, 0.5, 0.84], potAt: 0.33 })}`,
    loudFamily: () => `${bust('hijo', 40, 24, 136, { face: 'talk' })}${bust('tu', 140, 20, 140, { face: 'laugh' })}${bust('abuelo', 244, 26, 134, { flip: true, face: 'talk' })}${loud(30, 58, 30, -1)}${loud(372, 60, 30, 1)}${loud(206, 20, 22, 1)}`,
  };
  /* ---------- the panels of «Mini historieta» (360 × 230: the people; the bubbles are text above them) ---------- */
  const PANEL = {
    s1: () => `${floor(178, '#e9dcc8')}${frame(150, 22, 64, 48)}${sofaBack(8, 120, 344, '#c8d6ff')}${bust('tu', 20, 52, 190, { who: 'a' })}${bust('pablo', 168, 46, 196, { flip: true, who: 'b' })}${sofaFront(10, 182, 340, '#c8d6ff')}`,
    s2: () => `${floor(178, '#e9dcc8')}${pennant(30, 40, 0.9)}${bust('tu', 62, 40, 200, { who: 'a' })}${bust('pablo', 204, 62, 176, { flip: true, who: 'b' })}${sofaFront(150, 192, 210, '#c8d6ff')}`,
    s3: () => `${floor(178, '#e9dcc8')}${sparkle(40, 40, 14)}${sparkle(320, 34, 12)}${sparkle(180, 18, 9)}${sofaBack(8, 120, 344, '#c8d6ff')}${bust('tu', 20, 52, 190, { who: 'a', face: 'awe' })}${bust('pablo', 168, 46, 196, { flip: true, who: 'b', face: 'calm' })}${sofaFront(10, 182, 340, '#c8d6ff')}`,
    s4: () => `${floor(196, '#e9dcc8')}${door(214, 30, 96, 170)}${bust('tu', 16, 46, 190, { who: 'a' })}${bust('pablo', 186, 60, 178, { flip: true, who: 'b' })}`,
    f1: () => `${floor(178, '#f3e3cf')}${moonWindowDay(232, 26, 96, 80)}${bust('abuela', 40, 40, 190, { who: 'a' })}<path d="M0 196H360" stroke-width="3" ${S} opacity=".2"/>${table(0, 196, 360, { plates: [0.75], potAt: 0.38 })}`,
    f2: () => `${floor(178, '#f3e3cf')}${frame(150, 20, 60, 46)}${bust('abuela', 14, 50, 180, { who: 'a' })}${bust('tu', 118, 66, 160, { face: 'calm' })}${bust('hijo', 196, 44, 186, { flip: true, who: 'b' })}${table(0, 196, 360, { plates: [0.2, 0.52, 0.84], potAt: 0.36, bread: 0.68 })}`,
    f3: () => `${floor(178, '#f3e3cf')}${frame(150, 20, 60, 46)}${bust('abuela', 14, 50, 180, { who: 'a', face: 'laugh' })}${bust('tu', 118, 66, 160, { face: 'laugh' })}${bust('hijo', 196, 44, 186, { flip: true, who: 'b', face: 'laugh' })}${loud(42, 74, 24, -1)}${loud(320, 70, 24, 1)}${table(0, 196, 360, { plates: [0.2, 0.52, 0.84], potAt: 0.36 })}`,
    f4: () => `${floor(178, '#f3e3cf')}${heart(166, 24, 30)}${bust('abuela', 30, 50, 184, { who: 'a', face: 'calm' })}${bust('hijo', 166, 44, 190, { flip: true, who: 'b', face: 'calm' })}`,
  };
  function moonWindowDay(x, y, w, h) {
    return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#bfe8f8" stroke-width="3" ${S}/><circle cx="${x + w * 0.7}" cy="${y + h * 0.32}" r="${w * 0.12}" fill="${SUN}"/>
      <path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="${CREAM}" stroke-width="4"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="none" stroke-width="3" ${S}/></g>`;
  }
  // A photo in the conversation (the friend sends it): the game's score, or the family's lunch.
  const PHOTO = {
    score: () => `${floor(118)}${tv(118, 14, 164, { score: '1 – 2' })}`,
    lunch: P.familyTable,
  };
  function svg(body, vb, label) {
    // slice: on a short phone a picture may be drawn a little flatter (kit.css), losing a sliver above and below
    return `<svg class="pic" viewBox="${vb}" preserveAspectRatio="xMidYMid slice" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} focusable="false" overflow="hidden">${body}</svg>`;
  }
  const picture = (name, label) => svg(P[name](), '0 0 400 160', label);
  const panel = (name, label) => svg(PANEL[name](), '0 0 360 230', label);
  const photo = (name, label) => svg(PHOTO[name](), '0 0 400 160', label);
  // A round portrait of a person (the conversation's header and its friend's messages).
  const face = (id, label) => `<svg class="face" viewBox="330 190 640 640" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} focusable="false"><circle cx="650" cy="510" r="320" fill="#fff3c4"/>${bust(id, 184, 211, 1131)}</svg>`;
  return { ready, setFace, picture, panel, photo, face };
})();
