/* The stamps of «Mi bitácora» (preview/bitacora/; docs/ux-bitacora.md). Original SVG art in the site's illustration
   style (design D: flat colours of the palette, an ink outline #1f2d5c with round joins; preview/interactions/art.js),
   drawn in two skins of one flow:
   - 'post': a postage stamp with perforated edges, and a round postmark (matasellos) struck over it with the date;
   - 'ink': a rubber-stamp impression in one ink colour, in the manner of a travel journal, the date inside it.
   Each picture is one self-contained <svg> (its own ids, no outside references), so the same string is drawn on the
   page and, as an image, on the canvas of a shared page (share.js). No real country, brand or app is drawn. */
'use strict';
window.ST = (() => {
  const INK = '#1f2d5c', SUN = '#ffc53d', SUN2 = '#e2a336', BLUE = '#3e63dd', SOFT = '#eef3ff', SOFT2 = '#d2deff', GRASS = '#46a758',
    CREAM = '#fff8f0', CORAL = '#ffcab8', HOT = '#f47b5d', NIGHT = '#2c3b75', WOOD = '#e8b98a', PAPER = '#f6e7c8';
  const S = `stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"`;
  const FONT = '\'Bricolage Grotesque\', \'Arial Black\', system-ui, sans-serif';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let uid = 0;
  const sparkle = (x, y, r, c) => `<path class="solid" d="M${x} ${y - r}C${x + r * 0.15} ${y - r * 0.15} ${x + r * 0.15} ${y - r * 0.15} ${x + r} ${y}C${x + r * 0.15} ${y + r * 0.15} ${x + r * 0.15} ${y + r * 0.15} ${x} ${y + r}C${x - r * 0.15} ${y + r * 0.15} ${x - r * 0.15} ${y + r * 0.15} ${x - r} ${y}C${x - r * 0.15} ${y - r * 0.15} ${x - r * 0.15} ${y - r * 0.15} ${x} ${y - r}Z" fill="${c || SUN}"/>`;

  /* ---------- the motifs: a 120 × 120 box each; .bg is a background that only the postage stamp draws, .solid a
     shape that stays filled when the motif is inked as line art ---------- */
  const M = {
    cat: { name: 'un gato', tint: '#ffe9e2', draw: () => `<g stroke-width="3" ${S}>
      <path d="M81 99c16 2 24-10 19-21-1-3-5-3-5 0 2 8-4 14-14 13z" fill="${SUN2}"/>
      <path d="M38 106c-4-22 2-40 22-40s26 18 22 40z" fill="${SUN2}"/>
      <path d="M52 77c4 7 12 7 16 0" fill="${CREAM}"/>
      <path d="M38 54c-1-8 0-18 3-25l12 10c4-1 10-1 14 0l12-10c3 7 4 17 3 25 0 13-10 20-22 20s-22-7-22-20z" fill="${SUN2}"/></g>
      <path d="M43 35l1 6 5-2zM77 35l-1 6-5-2z" fill="${HOT}" class="solid"/>
      <g fill="none" stroke-width="2.6" ${S}><path d="M47 52q4.5-4 9 0M64 52q4.5-4 9 0M56 42l1 5M60 41v6M64 42l-1 5"/>
      <path d="M60 61.5v2M60 63.5q-3 3-6 1M60 63.5q3 3 6 1" stroke-width="2"/><path d="M46 59h-11M46 63l-10 3M74 59h11M74 63l10 3" stroke-width="1.8"/>
      <path d="M52 106v-9M68 106v-9"/></g><path d="M57 57.5h6l-3 3.5z" fill="${HOT}" class="solid"/>` },
    catSleep: { name: 'un gato que duerme', tint: '#ffe9e2', draw: () => `<g stroke-width="3" ${S}>
      <ellipse cx="60" cy="98" rx="48" ry="12" fill="${SOFT2}"/>
      <path d="M22 90c-2-18 16-30 40-28 24 2 38 12 36 26-1 5-7 6-14 6H34c-7 0-11-1-12-4z" fill="${SUN2}"/>
      <path d="M96 86c6 12-20 16-44 11-3-1-2-4 1-4 20 3 38 0 38-8z" fill="${SUN2}"/>
      <path d="M24 78c-2-6 0-13 3-17l8 6c3-1 6-1 9 0l7-7c2 5 3 11 1 17-2 8-8 12-15 12s-12-4-13-11z" fill="${SUN2}"/></g>
      <g fill="none" stroke-width="2.4" ${S}><path d="M29 77q3 2.5 6 0M40 77q3 2.5 6 0"/><path d="M66 40h9l-9 10h9M84 24h7l-7 8h7"/></g>` },
    violin: { name: 'un violín', tint: '#fff3c4', draw: () => `<g stroke-width="3" ${S}><g transform="rotate(-30 60 62)">
      <path d="M60 30c-10 0-14 6-12 13 2 6-7 6-7 15 0 6 6 8 6 13-2 9 2 16 13 16s15-7 13-16c0-5 6-7 6-13 0-9-9-9-7-15 2-7-2-13-12-13z" fill="#c98a4b"/>
      <rect x="56.5" y="6" width="7" height="34" rx="2" fill="${INK}" class="solid"/><circle cx="60" cy="7" r="4.5" fill="#c98a4b"/>
      <path d="M52 60c-2 4 2 7 0 11M68 60c2 4-2 7 0 11M54 77h12" fill="none" stroke-width="2.4"/>
      <path d="M57 82l3 10 3-10z" fill="${INK}" class="solid"/><path d="M58.5 12v66M61.5 12v66" stroke-width="1.1" fill="none"/></g>
      <path d="M20 100L100 24" fill="none" stroke-width="3.4"/><path d="M24 96L100 24" stroke="${WOOD}" stroke-width="1.2" fill="none"/></g>` },
    laptop: { name: 'un computador con un gráfico que sube', tint: '#e1f6fd', draw: () => `<g stroke-width="3" ${S}>
      <rect x="20" y="24" width="80" height="56" rx="6" fill="#fff"/><rect x="27" y="31" width="66" height="42" rx="2" fill="${SOFT}" stroke-width="2"/>
      <path d="M10 84h100l-7 10H17z" fill="${SOFT2}"/></g>
      <g ${S} stroke-width="2"><rect x="35" y="56" width="9" height="13" fill="${BLUE}"/><rect x="49" y="49" width="9" height="20" fill="${SUN}"/>
      <rect x="63" y="44" width="9" height="25" fill="${GRASS}"/><rect x="77" y="37" width="9" height="32" fill="${HOT}"/></g>
      <path d="M35 49l14-7 13 2 20-12M76 32h7v7" fill="none" stroke-width="2.6" ${S}/>` },
    rocket: { name: 'un cohete entre estrellas', tint: NIGHT, draw: () => `<rect class="bg" x="-20" y="-20" width="160" height="160" fill="${NIGHT}"/>
      ${sparkle(20, 22, 5, '#fff')}${sparkle(100, 18, 3.5, '#fff')}${sparkle(16, 86, 3.5, '#fff')}${sparkle(44, 108, 2.5, '#fff')}${sparkle(108, 60, 2.5, '#fff')}
      <g stroke-width="3" ${S}><circle cx="94" cy="92" r="10" fill="${SUN}"/><ellipse cx="94" cy="92" rx="19" ry="6" fill="none" transform="rotate(-18 94 92)"/>
      <g transform="rotate(38 58 60)"><path d="M50 80c0 12 8 20 8 20s8-8 8-20z" fill="${SUN}"/>
      <path d="M58 14c12 12 16 32 14 58H44c-2-26 2-46 14-58z" fill="#fff"/><path d="M45 56L33 76l12-2zM71 56l12 20-12-2z" fill="${HOT}"/>
      <circle cx="58" cy="42" r="8" fill="${SOFT2}"/><path d="M47 72h22" fill="none"/></g></g>` },
    map: { name: 'un mapa antiguo con una brújula', tint: '#e9f6e9', draw: () => `<g stroke-width="3" ${S}>
      <path d="M12 24l15-4 15 3 15-3 15 3 15-3 21 4v70l-15 4-15-3-15 3-15-3-15 3-21-4z" fill="${PAPER}"/>
      <path d="M42 22v74M78 22v74" stroke-opacity=".3" fill="none" stroke-width="2"/></g>
      <path d="M14 64c8-6 13 4 22-2 8-5 6-15 16-18 6-2 10 2 15-2" fill="none" stroke="${BLUE}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M26 82c14-4 22-14 34-16 12-2 18-12 26-18" fill="none" stroke="#c2290c" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.5 6.5"/>
      <path d="M86 38l9 9M95 38l-9 9" fill="none" stroke="#c2290c" stroke-width="3.6" stroke-linecap="round"/>
      <g stroke-width="2" ${S}><path d="M32 26l3 10 10 3-10 3-3 10-3-10-10-3 10-3z" fill="${SUN}"/></g><circle cx="32" cy="39" r="2" fill="${INK}" class="solid"/>` },
    book: { name: 'un libro abierto', tint: '#eef3ff', draw: () => `<g stroke-width="3" ${S}>
      <path d="M12 38v58c16-4 34-3 48 4 14-7 32-8 48-4V38" fill="${BLUE}"/>
      <path d="M60 34c-12-8-30-9-44-5v58c14-4 32-3 44 5zM60 34c12-8 30-9 44-5v58c-14-4-32-3-44 5z" fill="#fff"/></g>
      <path d="M24 44h26M24 52h26M24 60h20M70 44h26M70 52h26M70 60h22" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".45"/>` },
    talk: { name: 'dos globos de conversación', tint: '#eef3ff', draw: () => `<g stroke-width="3" ${S}>
      <path d="M18 22h54a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8H40l-14 12v-12h-8a8 8 0 0 1-8-8V30a8 8 0 0 1 8-8z" fill="#fff"/>
      <path d="M102 52H56a8 8 0 0 0-8 8v22a8 8 0 0 0 8 8h22l14 12V90h10a8 8 0 0 0 8-8V60a8 8 0 0 0-8-8z" fill="${BLUE}"/></g>
      <text x="45" y="50" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="22" fill="${INK}" class="solid">Hi!</text>
      <circle cx="68" cy="71" r="3.6" fill="#fff" class="solid dots"/><circle cx="80" cy="71" r="3.6" fill="#fff" class="solid dots"/><circle cx="92" cy="71" r="3.6" fill="#fff" class="solid dots"/>` },
    vinyl: { name: 'un disco de vinilo', tint: '#fff3c4', draw: () => `<g stroke-width="3" ${S}><circle cx="56" cy="64" r="42" fill="#26314f"/></g>
      <g fill="none" stroke="#6d7bab" stroke-width="1.6"><circle cx="56" cy="64" r="35"/><circle cx="56" cy="64" r="28"/><circle cx="56" cy="64" r="21"/></g>
      <path d="M30 44a35 35 0 0 1 16-12" fill="none" stroke="#aab6e0" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="56" cy="64" r="12" fill="${SUN}" stroke="${INK}" stroke-width="2.4"/><circle cx="56" cy="64" r="2.6" fill="${INK}" class="solid"/>
      <g ${S} stroke-width="3"><path d="M100 14v26" fill="none"/><ellipse cx="94" cy="41" rx="6.5" ry="5" fill="${INK}" class="solid" transform="rotate(-20 94 41)"/><path d="M100 14q9 3 10 12" fill="none"/></g>` },
    hello: { name: 'un letrero que dice Hi', tint: '#e9f6e9', draw: () => `<g stroke-width="3" ${S}><rect x="55" y="60" width="10" height="50" rx="2" fill="${WOOD}"/>
      <rect x="18" y="20" width="84" height="48" rx="9" fill="${SUN}"/></g>
      <text x="60" y="56" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="30" fill="${INK}" class="solid">HI!</text>` },
    glasses: { name: 'unos lentes frente a un letrero que dice Open', tint: '#e1f6fd', draw: () => `<g stroke-width="3" ${S}>
      <path d="M40 22l20-12 20 12" fill="none" stroke-width="2.4"/><rect x="18" y="22" width="84" height="40" rx="6" fill="#fff"/></g>
      <text x="60" y="51" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="22" fill="${INK}" class="solid" letter-spacing="1">OPEN</text>
      <g stroke-width="3" ${S}><circle cx="42" cy="88" r="15" fill="${SOFT}" fill-opacity=".8"/><circle cx="78" cy="88" r="15" fill="${SOFT}" fill-opacity=".8"/>
      <path d="M57 86q3-5 6 0M27 85l-10-6M93 85l10-6" fill="none"/></g>` },
    door: { name: 'una puerta abierta con luz', tint: '#ffe9e2', draw: () => `<path class="solid" d="M30 104h60l18 12H12z" fill="${SUN}" opacity=".55"/>
      <g stroke-width="3" ${S}><rect x="30" y="16" width="60" height="88" rx="3" fill="${SUN}"/><path d="M30 16L14 24v88l16-8z" fill="${WOOD}"/>
      <rect x="36" y="104" width="48" height="8" rx="3" fill="${HOT}"/></g><circle cx="21" cy="64" r="2.6" fill="${INK}" class="solid"/>
      <path d="M60 30v18M50 40h20" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` },
    robot: { name: 'un robot amable', tint: '#e1f6fd', draw: () => `<g stroke-width="3" ${S}><path d="M60 14v12" fill="none"/><circle cx="60" cy="12" r="5" fill="${HOT}"/>
      <rect x="22" y="40" width="9" height="17" rx="3" fill="${SOFT2}"/><rect x="89" y="40" width="9" height="17" rx="3" fill="${SOFT2}"/>
      <rect x="30" y="26" width="60" height="44" rx="12" fill="#fff"/><circle cx="47" cy="46" r="8" fill="${SUN}"/><circle cx="73" cy="46" r="8" fill="${SUN}"/>
      <path d="M50 60q10 6 20 0M54 70v7M66 70v7" fill="none"/><rect x="34" y="77" width="52" height="33" rx="9" fill="${BLUE}"/><circle cx="60" cy="93" r="6" fill="${SUN}"/></g>
      <circle cx="47" cy="46" r="2.8" fill="${INK}" class="solid"/><circle cx="73" cy="46" r="2.8" fill="${INK}" class="solid"/>` },
    week: { name: 'un camino que llega a una bandera', tint: '#e1f6fd', draw: () => `<rect class="bg" x="-20" y="-20" width="160" height="160" fill="#e1f6fd"/>
      <g stroke-width="3" ${S}><circle cx="90" cy="32" r="13" fill="${SUN}"/>
      <path d="M-10 78c22-16 44-10 62-4 18-10 40-14 78-6v60H-10z" fill="#8fd19e"/><path d="M-10 96c30-12 64-4 140-12v40H-10z" fill="${GRASS}"/></g>
      <path d="M52 130c-2-14 14-20 10-32-2-7 6-11 14-16" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
      <path d="M52 130c-2-14 14-20 10-32-2-7 6-11 14-16" fill="none" stroke="${CREAM}" stroke-width="5" stroke-linecap="round"/>
      <g stroke-width="3" ${S}><path d="M76 82V58" fill="none"/><path d="M76 58l15 5-15 5z" fill="${HOT}"/></g>` },
  };
  // A topic of the learner's own (a generated one, an interest row with no picture): its name in their words, set in
  // type, with a small line icon of its kind (Lucide, ISC).
  const ICON = {
    megaphone: '<path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 6v8"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    star: '<path d="M11.5 2.3a.6.6 0 0 1 1 0l2.6 5.3a2 2 0 0 0 1.5 1.1l5.8.9a.6.6 0 0 1 .3 1l-4.2 4.1a2 2 0 0 0-.6 1.8l1 5.8a.6.6 0 0 1-.9.6l-5.2-2.7a2 2 0 0 0-1.9 0l-5.2 2.7a.6.6 0 0 1-.9-.6l1-5.8a2 2 0 0 0-.6-1.8L1.9 10.6a.6.6 0 0 1 .3-1l5.8-.9a2 2 0 0 0 1.5-1.1z"/>',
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
    const longest = Math.max(...lines.map(l => l.length)), size = Math.min(28, Math.floor(100 / (longest * 0.8)));
    const top = 66 - (lines.length - 1) * size * 0.55;
    return `<g transform="translate(10 6) scale(1.35)" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="icon">${ICON[icon] || ICON.star}</g>
      ${lines.map((l, i) => `<text x="10" y="${(top + i * size * 1.05 + size * 0.35).toFixed(1)}" font-family="${FONT}" font-weight="800" font-size="${size}" fill="${INK}" class="solid" letter-spacing=".5">${esc(l)}</text>`).join('')}
      <path d="M10 ${(top + lines.length * size * 1.05 + 4).toFixed(1)}h64" stroke="${HOT}" stroke-width="5" stroke-linecap="round"/>`;
  }
  const motifOf = d => (d.motif === 'type' ? { name: `las palabras «${d.text}»`, tint: d.tint || '#fff3c4', draw: () => typeMotif(d.text, d.icon) } : M[d.motif] || M.book);

  /* ---------- skin 'post': the postage stamp ---------- */
  // The perforation: half-circles cut out of the paper along every edge.
  function holes(W, H, r, step) {
    let h = '';
    const nx = Math.round(W / step), ny = Math.round(H / step), sx = W / nx, sy = H / ny;
    for (let i = 0; i <= nx; i++) h += `<circle cx="${(i * sx).toFixed(1)}" cy="0" r="${r}"/><circle cx="${(i * sx).toFixed(1)}" cy="${H}" r="${r}"/>`;
    for (let j = 1; j < ny; j++) h += `<circle cx="0" cy="${(j * sy).toFixed(1)}" r="${r}"/><circle cx="${W}" cy="${(j * sy).toFixed(1)}" r="${r}"/>`;
    return h;
  }
  /* d: {kind: 'class'|'week'|'special', motif, text, icon, caption}. The week's stamp has a warm paper and a double
     frame; a special one (a moment, the first talk with the tutor, «De vuelta») is wider. */
  function post(d) {
    const id = 'st' + (++uid), m = motifOf(d), wide = d.kind === 'special';
    const W = wide ? 240 : 200, H = wide ? 200 : 240, P = 16, pw = W - 2 * P, ph = H - 2 * P - 40;
    const paper = d.ed ? '#fff7e8' : d.kind === 'week' ? '#fff3c4' : '#fff', sc = Math.min(pw, ph) / 120 * 1.04;
    // «Edición especial»: a ribbon across the upper corner, a dotted gold frame and two sparkles, drawn last (the page
    // reveals this group a moment after the strike).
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
      <rect x="${P}" y="${P}" width="${pw}" height="${ph}" rx="3" fill="${m.tint}"/>
      <g clip-path="url(#${id}c)"><g transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) scale(${sc.toFixed(3)})">${m.draw()}</g></g>
      <rect x="${P}" y="${P}" width="${pw}" height="${ph}" rx="3" fill="none" stroke="${INK}" stroke-width="2.5"/>
      <text x="${W / 2}" y="${H - P - 12}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="${fs}" letter-spacing="1.5" fill="${INK}">${esc(cap)}</text>${ed}</svg>`;
  }
  // A special edition not lived yet, in the album: the shape of a stamp in dots and a star, nothing of its picture.
  const ghost = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 212 252" class="ghost-svg" aria-hidden="true" focusable="false">
    <rect x="2" y="2" width="196" height="236" rx="8" fill="#fffdf8" stroke="#a69c8e" stroke-width="4.5" stroke-dasharray="0.5 11" stroke-linecap="round"/>
    <path d="M100 82l9 22 23 2-17 15 5 23-20-12-20 12 5-23-17-15 23-2z" fill="none" stroke="#a69c8e" stroke-width="4" stroke-linejoin="round"/></svg>`;

  /* ---------- the ink: a worn rubber impression (speckles where the ink did not take) ---------- */
  const speckle = (id, seed) => `<filter id="${id}" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${seed}" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5.5 0 0 0 4.1" result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/></filter>`;
  // The round postmark struck over a postage stamp: the date in the middle, five wavy bars that run on over the page.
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

  /* ---------- skin 'ink': the impression itself carries the date ---------- */
  const INKS = ['#2f4cb3', '#18794e', '#c2290c', '#6e56cf', '#0b6b78'];
  function ink(d) {
    const id = 'ik' + (++uid), m = motifOf(d), col = d.kind === 'week' ? '#c2290c' : d.kind === 'special' ? '#6e56cf' : INKS[(d.seed || 0) % INKS.length];
    const shape = d.kind === 'week' ? 'week' : d.kind === 'special' ? 'rosette' : ['round', 'box', 'hex'][(d.seed || 0) % 3];
    const capRaw = String(d.caption || '').toUpperCase(), cap = esc(capRaw), date = esc(d.date || '');
    const cs = Math.min(17, Math.floor(150 / (Math.max(capRaw.length, 1) * 0.74)));   // a long caption still fits a box or a hexagon
    // Where the picture goes: the middle of a round impression; between the caption and the date in a box or a hexagon.
    const at = shape === 'round' || shape === 'rosette' ? [46, 46, 0.9] : [57, 63, 0.72];
    const art = `<g transform="translate(${at[0]} ${at[1]}) scale(${at[2]})" class="inked">${m.draw()}</g>`;
    let body = '';
    if (shape === 'round' || shape === 'rosette') {
      const edge = shape === 'rosette' ? `<path d="${Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, b = (i + 0.5) / 24 * Math.PI * 2; return `${i ? 'L' : 'M'}${(100 + 94 * Math.cos(a)).toFixed(1)} ${(100 + 94 * Math.sin(a)).toFixed(1)}L${(100 + 86 * Math.cos(b)).toFixed(1)} ${(100 + 86 * Math.sin(b)).toFixed(1)}`; }).join('')}Z" stroke-width="3.4"/>` : '<circle cx="100" cy="100" r="92" stroke-width="5"/>';
      body = `${edge}<circle cx="100" cy="100" r="${shape === 'rosette' ? 76 : 80}" stroke-width="2"/>
        <defs><path id="${id}t" d="M36 100a64 64 0 0 1 128 0"/><path id="${id}b" d="M27 100a73 73 0 0 0 146 0"/></defs>
        <g fill="${col}" stroke="none" font-family="${FONT}" font-weight="800" text-anchor="middle" font-size="15" letter-spacing="2">
          <text><textPath href="#${id}t" xlink:href="#${id}t" startOffset="50%">${cap}</textPath></text>
          <text><textPath href="#${id}b" xlink:href="#${id}b" startOffset="50%">${date}</textPath></text></g>${art}`;
    } else if (shape === 'box') {
      body = `<rect x="10" y="22" width="180" height="156" rx="14" stroke-width="5"/><rect x="20" y="32" width="160" height="136" rx="8" stroke-width="2" stroke-dasharray="7 5"/>
        <g fill="${col}" stroke="none" font-family="${FONT}" font-weight="800" text-anchor="middle"><text x="100" y="56" font-size="${cs}" letter-spacing="1.5">${cap}</text>
        <text x="100" y="160" font-size="14" letter-spacing="1.5">${date}</text></g>${art}`;
    } else if (shape === 'hex') {
      body = `<path d="M100 6l86 48v92l-86 48-86-48V54z" stroke-width="5"/><path d="M100 20l73 41v78l-73 41-73-41V61z" stroke-width="2"/>
        <g fill="${col}" stroke="none" font-family="${FONT}" font-weight="800" text-anchor="middle"><text x="100" y="56" font-size="${Math.min(15, cs)}" letter-spacing="1.5">${cap}</text>
        <text x="100" y="158" font-size="13" letter-spacing="1.5">${date}</text></g>${art}`;
    } else {   // the week: a wide frame with the week in large type
      body = `<rect x="8" y="30" width="184" height="140" rx="10" stroke-width="5"/><rect x="18" y="40" width="164" height="120" rx="5" stroke-width="2"/>
        <g fill="${col}" stroke="none" font-family="${FONT}" font-weight="800" text-anchor="middle"><text x="100" y="76" font-size="15" letter-spacing="3">★ ${esc(d.sub || cap)} ★</text>
        <text x="100" y="116" font-size="29" letter-spacing="1">${esc(d.big || '')}</text><text x="100" y="146" font-size="14" letter-spacing="1.5">${date}</text></g>`;
    }
    // «Edición especial» in ink: a second ring of gold dots that follows the stamp's shape, and four small stars.
    const ring = shape === 'box' ? ['<rect x="2" y="14" width="196" height="172" rx="20"/>', [[6, 18], [194, 18], [6, 182], [194, 182]]]
      : shape === 'hex' ? ['<path d="M100 -2l95 53v98l-95 53-95-53V51z"/>', [[100, 6], [100, 194], [8, 100], [192, 100]]]
      : shape === 'week' ? ['<rect x="1" y="22" width="198" height="156" rx="16"/>', [[6, 28], [194, 28], [6, 172], [194, 172]]]
      : ['<circle cx="100" cy="100" r="97"/>', [[18, 22], [182, 22], [18, 178], [182, 178]]];
    const ed = d.ed ? `<g class="ed" fill="none" stroke="#b7791f" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.5 7">${ring[0]}
      ${ring[1].map(([x, y]) => `<path d="M${x} ${y - 8}l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4z" fill="#b7791f" stroke="none"/>`).join('')}</g>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 200 200" width="200" height="200" class="stamp-svg ink-svg" aria-hidden="true" focusable="false">
      <defs>${speckle(id + 'f', ((d.seed || 0) * 7 + 5) % 97)}<style>#${id} .inked *{fill:none;stroke:${col};stroke-width:3px}#${id} .inked .solid{fill:${col};stroke:none}#${id} .inked .bg,#${id} .inked .dots{display:none}</style></defs>
      <g id="${id}" filter="url(#${id}f)" fill="none" stroke="${col}" opacity=".9" transform="rotate(${d.tilt || 0} 100 100)">${body}</g>${ed}</svg>`;
  }

  const SKINS = { post, ink };
  return { post, ink, postmark, ghost, draw: (skin, d) => (SKINS[skin] || post)(d), motifOf, M, INK };
})();
