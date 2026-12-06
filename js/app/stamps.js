/* The stamps of «Mi bitácora» (docs/ux-bitacora.md; the prototype's postage-stamp skin, which the owner chose on
   6 Dec 2026). The pictures are phase 5's files (img/stamps/, content/stamps.json, «Las estampillas»): a stamp is
   its file as an image (art), with the topic's name laid over a category's stamp in the site's own type
   (typeLayer) and «Edición especial» laid over it as one more file. Drawn here: the round postmark struck over a
   stamp with the date, the dotted shape of an edition not lived yet, and, when the list did not load, a plain
   stamp with the name in type. Line icons inside a typeset stamp: Lucide (ISC, assets/licences/ISC-Lucide.txt).
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
const ST = (() => {
  const INK = '#1f2d5c', SUN = '#ffc53d', SUN2 = '#e2a336', HOT = '#f47b5d';
  const FONT = '\'Bricolage Grotesque\', \'Arial Black\', system-ui, sans-serif';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let uid = 0;
  const sparkle = (x, y, r, c) => `<path d="M${x} ${y - r}C${x + r * 0.15} ${y - r * 0.15} ${x + r * 0.15} ${y - r * 0.15} ${x + r} ${y}C${x + r * 0.15} ${y + r * 0.15} ${x + r * 0.15} ${y + r * 0.15} ${x} ${y + r}C${x - r * 0.15} ${y + r * 0.15} ${x - r * 0.15} ${y + r * 0.15} ${x - r} ${y}C${x - r * 0.15} ${y - r * 0.15} ${x - r * 0.15} ${y - r * 0.15} ${x} ${y - r}Z" fill="${c || SUN}"/>`;

  /* ---------- A topic's name over its category's stamp (content/stamps.json, type; the sheet's typeLayer) ----------
     The Spanish name in capitals at the panel's foot, as large as fits on up to three lines; the English caption
     centred under the panel, on two lines when one would be too small. T: the list's type; widths are its letters'
     em advances. The same lines serve the share canvas (lines). */
  const chars = t => Array.from(t);
  const VOWEL = /[AEIOUÁÉÍÓÚÜ]/;
  function typeLines(T, name, label) {
    const N = T.name, C = T.caption, width = (t, size, sp) => chars(t).reduce((w, ch) => w + (T.em[ch] != null ? T.em[ch] : 0.6), 0) * size + sp * Math.max(chars(t).length - 1, 0);
    const split = w => {   // a word too long for a line breaks where Spanish would: after a vowel, before a consonant, near its middle
      let best = -1;
      for (let i = 3; i < w.length - 2; i++) if (VOWEL.test(w[i - 1]) && !VOWEL.test(w[i]) && (best < 0 || Math.abs(i - w.length / 2) < Math.abs(best - w.length / 2))) best = i;
      return best < 0 ? [w] : [w.slice(0, best) + '-', w.slice(best)];
    };
    const words = String(name).toLocaleUpperCase('es-CL').split(/\s+/).filter(Boolean);
    let size, lines, n = null;
    const fit = l => width(l, size, N.spacing) <= N.width;
    for (size = N.size[1]; size >= N.size[0] && !n; size--) {
      lines = [];
      for (const w of words) if (lines.length && fit(lines[lines.length - 1] + ' ' + w)) lines[lines.length - 1] += ' ' + w; else lines.push(w);
      if (lines.length <= N.lines && lines.every(fit) && (lines.length < 3 || size <= N.size3)) n = { size, lines };
    }
    if (!n) {
      size = N.size[0]; lines = [];
      for (const w of [].concat(...words.map(w => (fit(w) ? [w] : split(w))))) {
        const l = lines[lines.length - 1];
        if (l && !l.endsWith('-') && fit(l + ' ' + w)) lines[lines.length - 1] += ' ' + w; else lines.push(w);
      }
      n = { size, lines: lines.slice(0, N.lines) };
    }
    const t = String(label).toLocaleUpperCase('es-CL'), fitC = x => (C.width - C.spacing * (chars(x).length - 1)) / width(x, 1, 0);
    let c;
    const one = Math.min(C.size[1], fitC(t));
    if (one >= 13 || !t.includes(' ')) c = { size: Math.max(one, C.size[0]), rows: [[t, C.base]] };
    else {
      const ws = t.split(' '), gap = i => Math.abs(ws.slice(0, i).join(' ').length - ws.slice(i).join(' ').length);
      let cut = 1;
      for (let i = 1; i < ws.length; i++) if (gap(i) < gap(cut)) cut = i;
      const a = ws.slice(0, cut).join(' '), b = ws.slice(cut).join(' ');
      c = { size: Math.max(Math.min(C.size2, fitC(a), fitC(b)), C.size[0]), rows: [[a, C.two[0]], [b, C.two[1]]] };
    }
    // Each line: [text, x, baseline y, size, letter spacing, centred]
    return n.lines.map((l, i) => [l, N.x, N.base - (n.lines.length - 1 - i) * N.step * n.size, n.size, N.spacing, false])
      .concat(c.rows.map(([l, y]) => [l, C.x, y, c.size, C.spacing, true]));
  }
  // The layer the page lays over a category's stamp: the same viewBox, the site's font.
  const typeLayer = (T, name, label) => `<svg class="type" viewBox="${T.viewBox}" aria-hidden="true" focusable="false"><g fill="${T.fill}" font-family="'${T.font}', system-ui, sans-serif" font-weight="${T.weight}">`
    + typeLines(T, name, label).map(([l, x, y, size, sp, mid]) => `<text x="${x}" y="${y.toFixed(1)}" font-size="${size.toFixed(1)}" letter-spacing="${sp}"${mid ? ' text-anchor="middle"' : ''}>${esc(l)}</text>`).join('')
    + '</g></svg>';
  /* A stamp from its file (js/bitacora.js, artOf: {file, shape, type}): the picture, the name in type over a
     category's, and the edition's file over it all (S: content/stamps.json). Sized by its box, so the page keeps its
     place before the picture arrives. */
  const BOX = { class: [212, 252], special: [252, 212] };
  function art(d, S, o) {
    const [w, h] = BOX[d.shape] || BOX.class, lazy = o && o.lazy ? ' loading="lazy"' : '', ed = d.ed && S ? S.edition[d.shape === 'special' ? 'special' : 'class'] : '';
    const img = (src, cls) => `<img class="${cls}" src="${esc(src)}" alt="" width="${w}" height="${h}" decoding="async"${lazy}>`;
    return img(d.file, 'stamp-img') + (d.type && S ? typeLayer(S.type, d.type.name, d.type.label) : '') + (ed ? img(ed, 'stamp-img over ed') : '');
  }

  // When the list did not load: the stamp's name in type, with a small line icon of its kind.
  const ICON = {
    star: '<path d="M11.5 2.3a.6.6 0 0 1 1 0l2.6 5.3a2 2 0 0 0 1.5 1.1l5.8.9a.6.6 0 0 1 .3 1l-4.2 4.1a2 2 0 0 0-.6 1.8l1 5.8a.6.6 0 0 1-.9.6l-5.2-2.7a2 2 0 0 0-1.9 0l-5.2 2.7a.6.6 0 0 1-.9-.6l1-5.8a2 2 0 0 0-.6-1.8L1.9 10.6a.6.6 0 0 1 .3-1l5.8-.9a2 2 0 0 0 1.5-1.1z"/>',
    briefcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>'
  };
  function typeMotif(text, icon) {
    const split = w => {   // a word over ten letters breaks where Spanish would: after a vowel, before a consonant
      if (w.length <= 10) return [w];
      let best = -1;
      for (let i = 3; i < w.length - 3; i++) if (/[AEIOUÁÉÍÓÚ]/.test(w[i - 1]) && !/[AEIOUÁÉÍÓÚ]/.test(w[i]) && (best < 0 || Math.abs(i - w.length / 2) <= Math.abs(best - w.length / 2))) best = i;
      return best < 0 ? [w] : [w.slice(0, best) + '-', w.slice(best)];
    };
    const words = [].concat(...String(text).toUpperCase().split(/\s+/).filter(Boolean).map(split)), lines = [];
    for (const w of words) { const l = lines[lines.length - 1]; if (l && !l.endsWith('-') && (l + ' ' + w).length <= 10) lines[lines.length - 1] = l + ' ' + w; else lines.push(w); }
    const longest = Math.max(1, ...lines.map(l => l.length)), size = Math.min(28, Math.floor(100 / (longest * 0.8)));
    const top = 66 - (lines.length - 1) * size * 0.55;
    return `<g transform="translate(10 6) scale(1.35)" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON[icon] || ICON.star}</g>
      ${lines.map((l, i) => `<text x="10" y="${(top + i * size * 1.05 + size * 0.35).toFixed(1)}" font-family="${FONT}" font-weight="800" font-size="${size}" fill="${INK}" letter-spacing=".5">${esc(l)}</text>`).join('')}
      <path d="M10 ${(top + lines.length * size * 1.05 + 4).toFixed(1)}h64" stroke="${HOT}" stroke-width="5" stroke-linecap="round"/>`;
  }

  /* ---------- The postage stamp ---------- */
  // The perforation: half-circles cut out of the paper along every edge.
  function holes(W, H, r, step) {
    let h = '';
    const nx = Math.round(W / step), ny = Math.round(H / step), sx = W / nx, sy = H / ny;
    for (let i = 0; i <= nx; i++) h += `<circle cx="${(i * sx).toFixed(1)}" cy="0" r="${r}"/><circle cx="${(i * sx).toFixed(1)}" cy="${H}" r="${r}"/>`;
    for (let j = 1; j < ny; j++) h += `<circle cx="0" cy="${(j * sy).toFixed(1)}" r="${r}"/><circle cx="${W}" cy="${(j * sy).toFixed(1)}" r="${r}"/>`;
    return h;
  }
  /* d: {kind: 'class'|'week'|'special', text, icon, caption, ed}. A class stamp is portrait (5:6); the week's has warm
     paper and a double gold frame; a special one (a moment, the first talk with the tutor, «De vuelta») is wider. A
     special edition («Sorpresas») adds a ribbon, a dotted gold frame and two sparkles, drawn last. */
  function stamp(d) {
    const id = 'st' + (++uid), wide = d.kind === 'special';
    const W = wide ? 240 : 200, H = wide ? 200 : 240, P = 16, pw = W - 2 * P, ph = H - 2 * P - 40;
    const paper = d.ed ? '#fff7e8' : d.kind === 'week' ? '#fff3c4' : '#fff', sc = Math.min(pw, ph) / 120 * 1.04;
    const ed = d.ed ? `<g class="ed"><g mask="url(#${id}m)"><path d="M0 42L42 0h24L0 66z" fill="${HOT}"/>
      <text transform="translate(27 27) rotate(-45)" text-anchor="middle" dy="3.6" font-family="${FONT}" font-weight="800" font-size="10.5" letter-spacing="1.2" fill="#fff">ESPECIAL</text></g>
      <rect x="${P - 7}" y="${P - 7}" width="${pw + 14}" height="${H - 2 * P + 14}" rx="5" fill="none" stroke="${SUN2}" stroke-width="2.6" stroke-dasharray="0.5 5.5" stroke-linecap="round"/>
      ${sparkle(W - P - 2, P + 6, 9, SUN)}${sparkle(P + 10, H - P - 30, 6, SUN)}</g>` : '';
    const mx = P + (pw - 120 * sc) / 2, my = P + (ph - 120 * sc) / 2;
    const cap = String(d.caption || '').toUpperCase(), fs = cap.length > 13 ? 15 : cap.length > 10 ? 18 : 21;
    // A margin of 6 around the paper keeps its shadow, which follows the perforation, inside the picture.
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 ${W + 12} ${H + 12}" width="${W + 12}" height="${H + 12}" class="stamp-svg" aria-hidden="true" focusable="false">
      <defs><mask id="${id}m"><rect width="${W}" height="${H}" fill="#fff"/><g fill="#000">${holes(W, H, 5.4, 15)}</g></mask>
      <filter id="${id}s" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.3" flood-color="${INK}" flood-opacity=".32"/></filter>
      <clipPath id="${id}c"><rect x="${P}" y="${P}" width="${pw}" height="${ph}" rx="3"/></clipPath></defs>
      <g filter="url(#${id}s)"><rect width="${W}" height="${H}" fill="${paper}" mask="url(#${id}m)"/></g>
      ${d.kind === 'week' ? `<rect x="${P - 7}" y="${P - 7}" width="${pw + 14}" height="${H - 2 * P + 14}" rx="5" fill="none" stroke="${SUN2}" stroke-width="2.5"/>` : ''}
      <rect x="${P}" y="${P}" width="${pw}" height="${ph}" rx="3" fill="#fff3c4"/>
      <g clip-path="url(#${id}c)"><g transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) scale(${sc.toFixed(3)})">${typeMotif(d.text, d.icon)}</g></g>
      <rect x="${P}" y="${P}" width="${pw}" height="${ph}" rx="3" fill="none" stroke="${INK}" stroke-width="2.5"/>
      <text x="${W / 2}" y="${H - P - 12}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="${fs}" letter-spacing="1.5" fill="${INK}">${esc(cap)}</text>${ed}</svg>`;
  }
  // A special edition not lived yet, in the album: the shape of a stamp in dots and a star, nothing of its picture.
  const ghost = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 212 252" class="ghost-svg" aria-hidden="true" focusable="false">
    <rect x="2" y="2" width="196" height="236" rx="8" fill="#fffdf8" stroke="#a69c8e" stroke-width="4.5" stroke-dasharray="0.5 11" stroke-linecap="round"/>
    <path d="M100 82l9 22 23 2-17 15 5 23-20-12-20 12 5-23-17-15 23-2z" fill="none" stroke="#a69c8e" stroke-width="4" stroke-linejoin="round"/></svg>`;

  /* ---------- The postmark (matasellos): a worn round strike with the date, and five wavy bars over the page ---------- */
  const speckle = (id, seed) => `<filter id="${id}" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${seed}" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5.5 0 0 0 4.1" result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/></filter>`;
  // d: {day: '30 NOV', year: '2026', bottom: 'SEMANA 1', seed, waves}
  function postmark(d) {
    const id = 'pm' + (++uid), waves = d.waves !== false;
    const bars = waves ? [34, 50, 66, 82, 98].map(y => `<path d="M124 ${y}${' q8 -6 16 0 t16 0'.repeat(5)}"/>`).join('') : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${waves ? 300 : 132} 132" class="pm-svg" aria-hidden="true" focusable="false">
      <defs>${speckle(id + 'f', (d.seed || 3) % 97)}<path id="${id}t" d="M22 66a44 44 0 0 1 88 0"/><path id="${id}b" d="M15 66a51 51 0 0 0 102 0"/></defs>
      <g filter="url(#${id}f)" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" opacity=".82">
        <circle cx="66" cy="66" r="56"/><circle cx="66" cy="66" r="35" stroke-width="2"/>${bars}
        <g fill="${INK}" stroke="none" font-family="${FONT}" font-weight="800" text-anchor="middle">
          <text font-size="12.5" letter-spacing="2.2"><textPath href="#${id}t" xlink:href="#${id}t" startOffset="50%">MI BITÁCORA</textPath></text>
          <text font-size="12.5" letter-spacing="2.2"><textPath href="#${id}b" xlink:href="#${id}b" startOffset="50%">${esc(d.bottom || '')}</textPath></text>
          <text x="66" y="67" font-size="16">${esc(d.day)}</text><text x="66" y="84" font-size="12" letter-spacing="1">${esc(d.year)}</text></g></g></svg>`;
  }
  return { stamp, art, typeLines, typeLayer, postmark, ghost, BOX, INK };
})();
