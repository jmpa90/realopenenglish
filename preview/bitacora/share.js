/* Sharing a page of «Mi bitácora» as a picture (docs/ux-bitacora.md): drawn on a canvas from the very stamps of the page,
   made a PNG, sent with the phone's own share sheet (Web Share with files: Safari and the in-app browsers on an iPhone,
   Chrome on Android) or, where that is missing, kept with «Guardar la imagen». The picture is made when the sheet opens,
   so the tap on «Enviar la imagen» shares it at once: the share sheet only opens inside the tap itself. Nothing is
   uploaded; the learner sees the picture before sending it. */
'use strict';
window.SH = (() => {
  const $ = K.$, W = 1080, H = 1350, INK = '#1f2d5c', INK2 = '#555a63', BLUE = '#3e63dd', SUN = '#ffc53d';
  const dlg = $('#shareDlg'), img = $('#shareImg'), go = $('#shareGo'), keep = $('#shareSave'), hint = $('#shareHint'), wait = $('#shareWait');
  let file = null, text = '', url = '', opener = null, n = 0;
  const pic = svg => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  function lines(g, s, max) {
    const out = [];
    let l = '';
    for (const w of String(s).split(' ')) { const t = l ? l + ' ' + w : w; if (l && g.measureText(t).width > max) { out.push(l); l = w; } else l = t; }
    if (l) out.push(l);
    return out;
  }
  const font = (g, f) => { g.font = f; };
  function pill(g, x, y, t, bg, fg) {
    font(g, '600 32px Lexend, system-ui, sans-serif');
    const w = g.measureText(t).width + 44;
    g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, 56, 18) : g.rect(x, y, w, 56); g.fill();
    g.fillStyle = fg; g.fillText(t, x + 22, y + 39);
    return w;
  }
  function dotted(g, x, y, w, h) {
    g.save(); g.strokeStyle = '#9d9385'; g.lineWidth = 5; g.setLineDash([0.1, 13]); g.lineCap = 'round';
    g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 16) : g.rect(x, y, w, h); g.stroke(); g.restore();
  }
  // A stamp as the page draws it: the picture, and over a postage stamp its postmark.
  async function stamp(g, B, s, x, y, w, small) {
    const skin = B.st.skin, d = Object.assign({}, s, { date: B.pmFull(s.d), tilt: (((s.seed * 37) % 9) - 4) * 1.6 });
    const svg = ST.draw(skin, d), im = await pic(svg), h = w * im.height / im.width;
    g.drawImage(im, x, y, w, h);
    if (skin === 'post') {
      const pm = await pic(ST.postmark({ day: B.pmFull(s.d).split(' ').slice(0, 2).join(' '), year: B.pmFull(s.d).split(' ')[2], bottom: 'SEMANA ' + s.u, seed: s.seed, waves: !small }));
      const at = small ? (s.kind === 'special' ? [0.62, -0.06, 0.44] : [0.5, -0.05, 0.58]) : s.kind === 'special' ? [0.46, 0.22, 1.18] : [0.36, 0.26, 1.46];
      const pw = w * at[2];
      g.drawImage(pm, x + w * at[0], y + h * at[1], pw, pw * pm.height / pm.width);
    }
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
    font(g, '800 54px "Bricolage Grotesque", system-ui, sans-serif');
    g.fillStyle = INK; g.fillText('Ya', 70, H - 68);
    const ya = g.measureText('Ya ').width;
    g.fillStyle = BLUE; g.fillText('entendí', 70 + ya, H - 68);
    const en = g.measureText('entendí').width;
    g.fillStyle = SUN; g.fillRect(70 + ya, H - 54, en, 9);
    font(g, '500 32px Lexend, system-ui, sans-serif'); g.fillStyle = INK2; g.textAlign = 'right'; g.fillText('clases cortas de inglés', W - 70, H - 72); g.textAlign = 'left';
  }
  async function draw(spec) {
    const B = window.BT, u = B.user(), all = B.stampsOf(u);
    if (document.fonts) await Promise.all(['800 64px "Bricolage Grotesque"', '500 32px Lexend', '600 32px Lexend'].map(f => document.fonts.load(f).catch(() => {})));
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    paper(g);
    font(g, '600 34px Lexend, system-ui, sans-serif'); g.fillStyle = INK2; g.fillText(`Mi bitácora de inglés · ${u.name}`, 70, 110);
    let out;
    if (spec.kind === 'week') {
      const wk = +spec.v, ss = all.filter(s => s.ci != null && s.u === wk), by = {}, done = ss.some(s => s.kind === 'week');
      ss.forEach(s => { if (s.k) by[s.k] = s; });
      font(g, '800 84px "Bricolage Grotesque", system-ui, sans-serif'); g.fillStyle = INK; g.fillText(`Semana ${wk}`, 70, 205);
      font(g, '600 40px Lexend, system-ui, sans-serif'); g.fillText(`«${B.UNIT_NAMES[wk - 1]}»`, 70, 262);
      if (done) pill(g, 70, 292, 'Completa', '#e9f6e9', '#18794e');
      // Six places in two rows; a class not done yet is a dotted frame, as on the page.
      const cw = 300, gap = 30, x0 = (W - 3 * cw - 2 * gap) / 2, sw = 228, ink = B.st.skin === 'ink', sh = ink ? sw : sw * 252 / 212;
      for (let k = 1; k <= 6; k++) {
        const col = (k - 1) % 3, row = Math.floor((k - 1) / 3), x = x0 + col * (cw + gap) + (cw - sw) / 2, y = 380 + row * (sh + 92);
        if (by[k]) await stamp(g, B, by[k], x, y, sw, true);
        else dotted(g, x + 8, y + 8, sw - 16, sh - 16);
        font(g, '600 27px Lexend, system-ui, sans-serif'); g.fillStyle = INK2; g.textAlign = 'center';
        g.fillText(by[k] ? `Clase ${k} · ${B.pmFull(by[k].d).split(' ').slice(0, 2).join(' ').toLowerCase()}` : `Clase ${k}`, x + sw / 2, y + sh + 44); g.textAlign = 'left';
      }
      const ln = done ? B.lineOf(u.classes[ss.find(s => s.kind === 'week').ci].lesson) : null;
      if (ln && ln.text) { font(g, '800 42px "Bricolage Grotesque", system-ui, sans-serif'); g.fillStyle = INK; lines(g, ln.text, W - 140).forEach((l, i) => g.fillText(l, 70, 380 + 2 * (sh + 92) + 40 + i * 50)); }
      out = { name: `mi-bitacora-semana-${wk}.png`, text: `Mira mi bitácora: semana ${wk}${done ? ' completa' : ''}.`, alt: `Vista previa: la semana ${wk} de tu bitácora con sus estampillas.` };
    } else {
      const day = spec.v, ss = all.filter(s => s.ci != null && s.d === day), s = ss[ss.length - 1], cl = u.classes[s.ci];
      const date = B.longDay(day);
      font(g, '800 70px "Bricolage Grotesque", system-ui, sans-serif'); g.fillStyle = INK; g.fillText(B.cap(date), 70, 200);
      const w = B.whereOf(cl.lesson);
      pill(g, 70, 232, w.b ? `Semana ${w.u} · De vuelta` : `Semana ${w.u} · clase ${w.k}`, SUN, INK);
      const sw = s.kind === 'special' ? 520 : B.st.skin === 'ink' ? 440 : 420;
      const h = await stamp(g, B, s, 110, 340, sw, false);
      let y = 340 + h + 90;
      const ln = B.lineOf(cl.lesson);
      if (ln.text) { font(g, '800 54px "Bricolage Grotesque", system-ui, sans-serif'); g.fillStyle = INK; lines(g, ln.text, W - 140).forEach(l => { g.fillText(l, 70, y); y += 64; }); }
      else {
        font(g, '600 38px Lexend, system-ui, sans-serif'); g.fillStyle = INK2; g.fillText('Ya puedo decir:', 70, y); y += 84;
        font(g, '800 68px "Bricolage Grotesque", system-ui, sans-serif'); g.fillStyle = INK;
        lines(g, ln.en, W - 140).forEach(l => { g.fillText(l, 70, y); y += 78; });
        font(g, '500 38px Lexend, system-ui, sans-serif'); g.fillStyle = INK2; lines(g, ln.es, W - 140).forEach(l => { g.fillText(l, 70, y); y += 48; });
      }
      out = { name: `mi-bitacora-${day}.png`, text: ln.en ? `Mira mi bitácora: hoy aprendí a decir "${ln.en.replace(/\.$/, '')}".` : `Mira mi bitácora: ${ln.text}`,
        alt: `Vista previa: la página del ${date} con su estampilla${ln.en ? ' y la frase «' + ln.en + '»' : ''}.` };
    }
    foot(g);
    const blob = await new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('toBlob'))), 'image/png'));
    return Object.assign(out, { blob });
  }

  async function open(spec) {
    const me = ++n;
    opener = document.activeElement;
    file = null; img.removeAttribute('src'); img.alt = ''; wait.hidden = false; wait.textContent = 'Preparando la imagen…'; go.hidden = true; keep.hidden = true; hint.textContent = '';
    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
    try {
      const r = await draw(spec);
      if (me !== n) return;
      file = new File([r.blob], r.name, { type: 'image/png' });
      text = r.text;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(r.blob);
      img.src = url; img.alt = r.alt; wait.hidden = true;
      const can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      go.hidden = !can;
      keep.hidden = false; keep.href = url; keep.download = r.name; keep.className = `btn full ${can ? 'btn-ghost' : 'btn-main'}`;
      if (!can) hint.textContent = K.IN_APP ? 'Si no se guarda, mantén el dedo sobre la imagen y elige «Guardar en Fotos». Después la mandas desde WhatsApp.' : 'Guárdala y después mándala desde WhatsApp.';
      api.last = { size: r.blob.size, name: r.name, text: r.text, can };
    } catch (e) {
      wait.textContent = 'No pude preparar la imagen en este teléfono.';
      api.last = { error: String(e) };
    }
  }
  go.addEventListener('click', () => {
    if (!file) return;
    navigator.share({ files: [file], text }).then(() => { hint.textContent = 'Listo.'; })
      .catch(e => { if (e && e.name === 'AbortError') return; hint.textContent = 'No se pudo enviar. Usa «Guardar la imagen» y después mándala desde WhatsApp.'; });
  });
  $('#shareClose').addEventListener('click', () => { if (dlg.close) dlg.close(); else { dlg.removeAttribute('open'); if (opener) opener.focus(); } });
  dlg.addEventListener('close', () => { if (opener && opener.focus) opener.focus(); });
  const api = { open, draw, last: null };
  return api;
})();
