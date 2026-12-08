/* Sharing a page of «Mi bitácora» as a picture (docs/ux-bitacora.md, phase 4). The picture is drawn on a canvas in the
   phone from the very stamps of the page (their files, the name in type, the postmark), made a PNG, and sent with the
   phone's own share sheet (Web Share with files: Safari and the in-app browsers of an iPhone that have it, Chrome on
   Android) or, where that is missing, kept with «Guardar la imagen». It is made when the sheet opens, so the tap on
   «Enviar la imagen» shares it at once (a share sheet opens only inside the tap itself). Nothing is uploaded; the
   learner sees the picture, with their name and phrases, before sending it. bitacora.js and album.js put «Compartir
   esta página» on today's page and on a day's, and «Compartir esta semana» on a week's.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
const SHARE = (() => {
  const W = 1080, H = 1350, INK = '#1f2d5c', INK2 = '#555a63', BLUE = '#3e63dd', SUN = '#ffc53d';
  const HEAD = '"Bricolage Grotesque", system-ui, sans-serif', BODY = 'Lexend, system-ui, sans-serif';
  let dlg = null, file = null, text = '', url = '', opener = null, n = 0;
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture')); i.src = src; });
  const svgPic = svg => load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  function lines(g, s, max) {
    const out = [];
    let l = '';
    for (const w of String(s).split(' ')) { const t = l ? l + ' ' + w : w; if (l && g.measureText(t).width > max) { out.push(l); l = w; } else l = t; }
    if (l) out.push(l);
    return out;
  }
  const round = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  function pill(g, x, y, t, bg, fg) {
    g.font = `600 32px ${BODY}`;
    const w = g.measureText(t).width + 44;
    g.fillStyle = bg; round(g, x, y, w, 56, 18); g.fill();
    g.fillStyle = fg; g.fillText(t, x + 22, y + 39);
  }
  function dotted(g, x, y, w, h) {
    g.save(); g.strokeStyle = '#9d9385'; g.lineWidth = 5; g.setLineDash([0.1, 13]); g.lineCap = 'round';
    round(g, x, y, w, h, 16); g.stroke(); g.restore();
  }
  // The topic's name over a category's stamp, as the page sets it (stamps.js, typeLines), in the page's own font.
  function typeOn(g, T, t, x, y, w) {
    const vb = T.viewBox.split(' ').map(Number), k = w / vb[2];
    g.save(); g.fillStyle = T.fill;
    for (const [s, tx, ty, size, sp, mid] of ST.typeLines(T, t.name, t.label)) {
      g.font = `${T.weight} ${(size * k).toFixed(1)}px "${T.font}", system-ui, sans-serif`;
      if ('letterSpacing' in g) g.letterSpacing = (sp * k).toFixed(1) + 'px';
      g.textAlign = mid ? 'center' : 'left';
      g.fillText(s, x + (tx - vb[0]) * k, y + (ty - vb[1]) * k);
    }
    g.restore();
  }
  // A stamp as the page draws it: its picture and its postmark. Returns its height.
  async function stamp(g, s, x, y, w, small) {
    const S = C.stamps, box = ST.BOX[s.shape] || ST.BOX.class;
    let h = w * box[1] / box[0];
    if (s.file) {
      g.drawImage(await load(s.file), x, y, w, h);
      if (s.type && S) typeOn(g, S.type, s.type, x, y, w);
      if (s.ed && S) g.drawImage(await load(S.edition[s.shape === 'special' ? 'special' : 'class']), x, y, w, h);
    } else {
      const im = await svgPic(ST.stamp(s));
      h = w * im.height / im.width;
      g.drawImage(im, x, y, w, h);
    }
    const pm = await svgPic(ST.postmark({ day: B.pmDay(s.d), year: B.pmYear(s.d), bottom: 'SEMANA ' + s.u, seed: s.seed, waves: !small }));
    const wide = s.kind === 'special' || s.shape === 'special';
    const at = small ? (wide ? [0.62, -0.06, 0.44] : [0.5, -0.05, 0.58]) : wide ? [0.56, 0.26, 1.18] : s.type ? [0.6, -0.1, 1.2] : [0.5, 0.3, 1.46];   // as the page's CSS
    g.drawImage(pm, x + w * at[0], y + h * at[1], w * at[2], w * at[2] * pm.height / pm.width);
    return h;
  }
  function paper(g) {
    g.fillStyle = '#fffcf8'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e6ddcf';
    for (let y = 30; y < H; y += 40) for (let x = 30; x < W; x += 40) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
  }
  // The foot of every picture: the wordmark, as the page writes it, and what it is.
  function foot(g) {
    g.fillStyle = '#fffcf8'; g.fillRect(0, H - 150, W, 150);
    g.strokeStyle = '#e6e0d8'; g.lineWidth = 3; g.beginPath(); g.moveTo(70, H - 150); g.lineTo(W - 70, H - 150); g.stroke();
    g.font = `800 54px ${HEAD}`;
    g.fillStyle = INK; g.fillText('Ya', 70, H - 68);
    const ya = g.measureText('Ya ').width, en = g.measureText('entendí').width;
    g.fillStyle = BLUE; g.fillText('entendí', 70 + ya, H - 68);
    g.fillStyle = SUN; g.fillRect(70 + ya, H - 54, en, 9);
    g.font = `500 32px ${BODY}`; g.fillStyle = INK2; g.textAlign = 'right'; g.fillText('clases cortas de inglés', W - 70, H - 72); g.textAlign = 'left';
  }
  const said = en => String(en).replace(/[.!]$/, '');
  /* spec: {kind: 'day' | 'week', v: the day or the week}. Returns {blob, name, text, alt}. */
  async function draw(spec) {
    if (document.fonts) await Promise.all([`800 64px ${HEAD}`, `500 32px ${BODY}`, `600 32px ${BODY}`].map(f => document.fonts.load(f).catch(() => {})));
    const all = bitaStamps(), c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    paper(g);
    g.font = `600 34px ${BODY}`; g.fillStyle = INK2; g.fillText(`Mi bitácora de inglés${user.name ? ' · ' + user.name : ''}`, 70, 110);
    let out;
    if (spec.kind === 'week') {
      const wk = +spec.v, by = {}, done = all.some(s => s.kind === 'week' && s.u === wk);
      all.filter(s => s.u === wk && s.k).forEach(s => { by[s.k] = by[s.k] || s; });   // the class of each place, not one played again later (tester army, A-9)
      g.font = `800 84px ${HEAD}`; g.fillStyle = INK; g.fillText(`Semana ${wk}`, 70, 205);
      g.font = `600 40px ${BODY}`; g.fillText(`«${L.UNIT_NAMES[wk - 1]}»`, 70, 262);
      if (done) pill(g, 70, 292, 'Completa', '#e9f6e9', '#18794e');
      const cw = 300, gap = 30, x0 = (W - 3 * cw - 2 * gap) / 2, sw = 228, sh = sw * 252 / 212;
      const steps = L.unitSteps(wk);
      for (let k = 1; k <= 6; k++) {
        const col = (k - 1) % 3, row = Math.floor((k - 1) / 3), x = x0 + col * (cw + gap) + (cw - sw) / 2, y = 380 + row * (sh + 92);
        if (by[k]) await stamp(g, by[k], x, y, sw, true); else dotted(g, x + 8, y + 8, sw - 16, sh - 16);
        g.font = `600 27px ${BODY}`; g.fillStyle = INK2; g.textAlign = 'center';
        g.fillText(placeName(steps[k - 1] || { k }), x + sw / 2, y + sh + 44); g.textAlign = 'left';
      }
      const last = done ? all.find(s => s.kind === 'week' && s.u === wk) : null, ln = last ? B.lineOf(last.lesson) : '';
      /* The week's sentence under its stamps, clear of the foot (its rule at H - 150): a sentence of two lines had its
         second line on the rule, its tails cut (tester army, A-11). It starts higher when it needs the room, and past
         two lines its type is smaller. */
      if (ln) {
        let size = 42, ls = [];
        for (size of [42, 38, 34]) { g.font = `800 ${size}px ${HEAD}`; ls = lines(g, ln, W - 140); if (ls.length <= 2) break; }
        const lh = Math.round(size * 1.2), y0 = Math.min(380 + 2 * (sh + 92) + 40, H - 150 - 30 - (ls.length - 1) * lh);
        g.fillStyle = INK; ls.forEach((l, i) => g.fillText(l, 70, y0 + i * lh));
      }
      out = { name: `mi-bitacora-semana-${wk}.png`, text: `Mira mi bitácora de inglés: mi semana ${wk}${done ? ', completa' : ''}.`,
        alt: `La semana ${wk} de tu bitácora, «${L.UNIT_NAMES[wk - 1]}», con las estampillas de sus clases.` };
    } else {
      const day = spec.v, ss = all.filter(s => s.d === day), sp = bitaSpecials().filter(s => s.d === day), s = ss[ss.length - 1] || sp[sp.length - 1];
      if (!s) throw new Error('no stamp on ' + day);
      g.font = `800 70px ${HEAD}`; g.fillStyle = INK; g.fillText(B.cap(B.longDay(day)), 70, 200);
      pill(g, 70, 232, s.ci != null ? B.placeOf(s.lesson) : `Semana ${s.u} · un día especial`, SUN, INK);
      const h = await stamp(g, s, 110, 340, s.kind === 'special' ? 520 : 420, false);
      let y = 340 + h + 90;
      const ln = s.ci != null ? sayOf(s.ci) : { text: B.cap(s.what) + '.' };
      if (ln.text) { g.font = `800 54px ${HEAD}`; g.fillStyle = INK; lines(g, ln.text, W - 140).slice(0, 4).forEach(l => { g.fillText(l, 70, y); y += 64; }); }
      else if (ln.en) {
        g.font = `600 38px ${BODY}`; g.fillStyle = INK2; g.fillText('Ya puedo decir:', 70, y); y += 84;
        g.font = `800 68px ${HEAD}`; g.fillStyle = INK; lines(g, ln.en, W - 140).slice(0, 3).forEach(l => { g.fillText(l, 70, y); y += 78; });
        g.font = `500 38px ${BODY}`; g.fillStyle = INK2; lines(g, ln.es, W - 140).slice(0, 3).forEach(l => { g.fillText(l, 70, y); y += 48; });
      }
      out = { name: `mi-bitacora-${day}.png`, text: ln.en ? `Mira mi bitácora de inglés: ya puedo decir "${said(ln.en)}".` : `Mira mi bitácora de inglés: ${ln.text}`,
        alt: `La página del ${B.longDay(day)} de tu bitácora, con su estampilla${ln.en ? ' y la frase «' + ln.en + '»' : ''}.` };
    }
    foot(g);
    const blob = await new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('toBlob'))), 'image/png'));
    return Object.assign(out, { blob });
  }
  const closeIt = () => { if (dlg.close) dlg.close(); else { dlg.removeAttribute('open'); back(); } };
  const back = () => { if (opener && opener.isConnected && opener.focus) try { opener.focus({ preventScroll: true }); } catch (e) {} };
  function sheet() {
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.className = 'share'; dlg.id = 'shareDlg'; dlg.setAttribute('aria-labelledby', 'shareH');
    /* The title, then what scrolls (the picture, as large as the screen leaves it, and what it carries), then the
       sheet's action («Enviar la imagen», else «Guardar la imagen») and «Cerrar» in a bar that never leaves its bottom,
       as in a class (index.html; tester round 4, M3: with «Muy grande» the sheet opened with no button in sight). Where
       «Enviar» is the action, «Guardar la imagen» waits under the picture. A button's sign sits in its words, so a long
       label wraps under it rather than beside it. What scrolls takes the keyboard, to be scrolled with it, and says what it
       is (tester army, X-13). */
    dlg.innerHTML = `<h2 id="shareH">Compartir</h2>
      <div class="share-body" tabindex="0" role="region" aria-label="La imagen"><img class="share-pic" id="shareImg" alt="">
        <p class="small soft">La imagen lleva tu nombre y tus frases. Tú eliges a quién se la mandas.</p>
        <p class="small soft" id="shareHint" role="status"></p></div>
      <div class="share-acts stack"><button class="btn btn-primary full" id="shareGo" hidden><span>${icon('share')} Enviar la imagen</span></button>
        <a class="btn btn-ghost full" id="shareSave" hidden><span>${icon('download')} Guardar la imagen</span></a>
        <button class="btn btn-ghost full" id="shareClose">Cerrar</button></div>`;
    document.body.appendChild(dlg);
    dlg.querySelector('#shareGo').addEventListener('click', () => {
      if (!file) return;
      navigator.share({ files: [file], text }).then(() => { $('shareHint').textContent = 'Listo.'; })
        .catch(e => { if (e && e.name === 'AbortError') return; $('shareHint').textContent = 'No se pudo enviar. Usa «Guardar la imagen» y después mándala desde WhatsApp.'; });
    });
    dlg.querySelector('#shareClose').addEventListener('click', closeIt);
    dlg.addEventListener('close', back);
    return dlg;
  }
  async function open(spec, from) {
    const me = ++n, d = sheet(), img = $('shareImg'), go = $('shareGo'), keep = $('shareSave'), hint = $('shareHint');
    opener = from || document.activeElement; file = null;
    $('shareH').textContent = spec.kind === 'week' ? 'Compartir esta semana' : 'Compartir esta página';
    img.removeAttribute('src'); img.alt = ''; go.hidden = true; keep.hidden = true; hint.textContent = 'Preparando la imagen…';
    if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
    // The focus on an action in sight: «Cerrar», in the bar (the picture's own buttons come when it is ready).
    try { $('shareClose').focus({ preventScroll: true }); } catch (e) {}
    d.querySelector('.share-body').scrollTop = 0;
    try {
      const r = await draw(spec);
      if (me !== n) return;
      file = new File([r.blob], r.name, { type: 'image/png' }); text = r.text;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(r.blob);
      img.src = url; img.alt = r.alt;
      const can = !!(navigator.canShare && navigator.share && navigator.canShare({ files: [file] }));
      go.hidden = !can;
      keep.hidden = false; keep.href = url; keep.download = r.name; keep.className = `btn full ${can ? 'btn-ghost' : 'btn-primary'}`;
      if (can) hint.after(keep); else go.after(keep);
      hint.textContent = can ? 'La imagen está lista.' : IN_APP ? 'La imagen está lista. Si no se guarda, mantén el dedo sobre la imagen y elige «Guardar en Fotos». Después la mandas desde WhatsApp.'
        : 'La imagen está lista. Guárdala y después mándala desde WhatsApp.';
      api.last = { size: r.blob.size, name: r.name, text: r.text, can };
    } catch (e) {
      if (me !== n) return;
      hint.textContent = 'No pude preparar la imagen en este teléfono.';
      api.last = { error: String(e) };
    }
  }
  const api = { open, draw, last: null };
  return api;
})();
// «Compartir esta página» (data-v 'day:2026-12-06') and «Compartir esta semana» ('week:2').
const shareBtn = (v, t, id) => `<p class="share-row"><button class="btn btn-ghost" data-a="share" data-v="${v}"${id ? ` id="${id}"` : ''}>${icon('share')}${t}</button></p>`;
A.share = el => { const [kind, v] = String(el.dataset.v || '').split(':'); if (kind === 'day' || kind === 'week') SHARE.open({ kind, v }, el); };
