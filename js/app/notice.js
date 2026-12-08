/* Ya Entendí, "Fíjate": how a class shows its one point about a pattern (the lesson's tip) and its one sound
   (docs/content-spec.md 4.2, "Tip" and "Sound"). The point is seen, not read: it arrives through the learner's own
   phrase, the words it is about are marked inside the English (tip.focus), and one of three small pictures shows it:
     missing  the phrase with a hole where the focus goes, and two or three words to tap ("a" or "an"?)
     place    the phrase without the focus, and two or three places to tap (where does "always" go?)
     match    the phrase piece by piece, each piece over its Spanish
   Under it one or two lines of text, and the longer reason behind "¿Por qué?". A tip without these fields (a
   lesson written before them) gets its first sentence and the rest behind "¿Por qué?".
   One top-level name (Notice): the model is plain data, so tests/notice.test.js reads this file with Node. */
'use strict';
const Notice = (() => {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LETTER = /[A-Za-z0-9']/;
  const cap = s => s.slice(0, 1).toUpperCase() + s.slice(1);
  const fillIn = (text, values) => String(text).replace(/\{([a-z]+)\}/g, (m, k) => (values[k] != null ? values[k] : m));

  /* Where a focus is inside an English sentence: {a, b} to mark, inside the whole word {wa, wb}; null when it is
     not there. A focus is a word or words ("going to"), a slot ("{pron}": what the learner chose for it), or a
     word with the part to mark between < and > ("plant<s>", "watch<ed>"). Whole words only, any case. */
  function find(en, token, vals) {
    let word = token, pa = 0, pl = null;
    const slot = /^\{([a-z]+)\}$/.exec(token), part = /^(.*)<(.+)>(.*)$/.exec(token);
    if (slot) word = vals && vals[slot[1]];
    else if (part) { word = part[1] + part[2] + part[3]; pa = part[1].length; pl = part[2].length; }
    if (!word) return null;
    const low = en.toLowerCase(), w = String(word).toLowerCase();
    for (let i = low.indexOf(w); i >= 0; i = low.indexOf(w, i + 1)) {
      if ((i && LETTER.test(en[i - 1])) || (i + w.length < en.length && LETTER.test(en[i + w.length]))) continue;
      return { a: i + pa, b: i + pa + (pl == null ? w.length : pl), wa: i, wb: i + w.length };
    }
    return null;
  }
  // Every focus found, left to right; .first is the one named first in the list (the hole, the piece to place).
  function spans(en, focus, vals) {
    const out = [];
    let first = null;
    for (const t of focus || []) {
      const f = find(en, t, vals);
      if (!f || out.some(x => f.a < x.b && x.a < f.b)) continue;
      out.push(f); first = first || f;
    }
    out.sort((x, y) => x.a - y.a);
    out.first = first;
    return out;
  }
  // The sentence with its focus marked. Screen readers do not say a mark, so the words are named after it.
  function marked(en, sp, quiet) {
    let html = '', at = 0;
    for (const s of sp) { html += E(en.slice(at, s.a)) + `<mark class="hl${s.a > s.wa || s.b < s.wb ? ' in' : ''}">` + E(en.slice(s.a, s.b)) + '</mark>'; at = s.b; }
    html += E(en.slice(at));
    return html + (sp.length && !quiet ? `<span class="vh"> Fíjate en: ${sp.map(s => E(en.slice(s.a, s.b))).join(', ')}.</span>` : '');
  }
  // The pieces of a sentence: one per word, and what the learner chose for a slot is one piece.
  function pieces(item, V) {
    return item.en.split(' ').map((tok, i) => { const t = fillIn(tok, V.en); return i ? t : cap(t); }).filter(Boolean);
  }

  /* What the screen of a tip shows. lesson: the learner's copy; V: their values (logic.js valuesFor); L: logic.js;
     taught: the ids of the phrases taught so far (an example is never a phrase not yet seen). */
  function tip(t, lesson, V, L, taught) {
    const ids = (t.phrases || []).filter(id => !taught || taught.includes(id));
    const raw = ids.map(id => lesson.phrases.find(x => x.id === id)).filter(Boolean);
    const shown = raw.map(x => ({ item: L.effective(x, V), plain: L.isSkipped(x, V), f: L.fillItem(x, V, lesson) })).filter(x => x.f.ok);
    const m = { title: t.title_es, scene: t.scene_es || '', text: t.text_es || '', why: t.why_es || '', kind: 'plain', more: [] };
    if (!t.focus) {   // written before the focus: the first sentence, and the rest behind "¿Por qué?"
      const cut = /^(.{20,170}?[.:])\s+(\S.*)$/.exec(m.text);
      if (m.text.length > 170 && cut) { m.text = cut[1].replace(/:$/, '.'); m.why = cut[2]; }
      m.more = shown.map(x => ({ en: x.f.en, es: x.f.es, say: x.f.say, html: E(x.f.en) }));
      return m;
    }
    const mark = x => { const sp = spans(x.f.en, t.focus, V.en); return { en: x.f.en, es: x.f.es, say: x.f.say, html: marked(x.f.en, sp), sp }; };
    if (!shown.length) return m;
    const d = shown[0], demo = mark(d), show = t.show || {}, hit = demo.sp.first;
    Object.assign(m, { en: demo.en, es: demo.es, say: demo.say, html: demo.html, more: shown.slice(1).map(mark).filter(x => x.sp.length) });
    if (show.kind === 'missing' && hit) {
      const want = demo.en.slice(hit.a, hit.b).toLowerCase(), right = (show.options || []).findIndex(o => o.toLowerCase() === want);
      if (right >= 0) {
        const part = hit.a > hit.wa || hit.b < hit.wb;   // the end of a word: the hole is glued to it
        Object.assign(m, { kind: 'missing', options: show.options.map(o => (part ? '-' + o : o)), right, answer: demo.en.slice(hit.a, hit.b),
          before: demo.en.slice(0, hit.a), after: demo.en.slice(hit.b), part });
      }
    } else if (show.kind === 'place' && hit) {
      const ps = pieces(d.item, V), at = [];
      let pos = 0;
      ps.forEach((p, i) => { const a = pos, b = pos + p.replace(/[.,?!]+$/, '').length; pos += p.length + 1; if (a >= hit.wa && b <= hit.wb) at.push(i); });
      const whole = at.length && ps.slice(at[0], at[at.length - 1] + 1).join(' ').replace(/[.,?!]+$/, '').length === hit.wb - hit.wa;
      if (whole && ps.length - at.length >= 2) {
        const tail = (/[.,?!]+$/.exec(ps[at[at.length - 1]]) || [''])[0];
        const rest = ps.filter((_, i) => !at.includes(i)), right = at[0];
        const last = at[at.length - 1] === ps.length - 1;   // the piece ends the phrase: its mark is the end ("bread, please?")
        // the piece keeps its own mark when no word before it can carry it: it opens the phrase ("First, we...", "I
        // don't think so. It was...") or follows a mark of its own ("Really? I don't think so. It's...")
        const keep = !!tail && !last && (right === 0 || /[.,?!]$/.test(rest[right - 1]));
        if (tail && !last && !keep) rest[right - 1] += tail;
        const spots = [right - 1, right, right + 1, right + 2, right - 2].filter(k => k >= 0 && k <= rest.length).slice(0, 3).sort((x, y) => x - y);
        const end = last ? tail : (/[.,?!]+$/.exec(rest[rest.length - 1]) || [''])[0];   // the full stop goes after the last place
        if (!last) rest[rest.length - 1] = rest[rest.length - 1].slice(0, rest[rest.length - 1].length - end.length);
        Object.assign(m, { kind: 'place', piece: demo.en.slice(hit.wa, hit.wb) + (keep ? tail : ''), rest, end, spots, right: spots.indexOf(right) });
      }
    } else if (show.kind === 'match' && !d.plain) {
      const cols = (show.chunks || []).map(c => ({ es: fillIn(c.es, V.es), en: fillIn(c.en, V.en) }));
      const k = cols.findIndex(c => c.en);
      if (k >= 0) cols[k].en = cap(cols[k].en);
      const j = cols.findIndex(c => c.es);
      if (j >= 0) cols[j].es = cap(cols[j].es);
      if (cols.length && !cols.some(c => /\{[a-z]+\}/.test(c.es + c.en)))
        Object.assign(m, { kind: 'match', cols: cols.map(c => ({ es: V.g ? L.genderize(c.es, V.g) : c.es, en: c.en, html: marked(c.en, spans(c.en, t.focus, V.en), true) })) });
    }
    return m;
  }

  /* The screen. st: the screen's own state (st.pick, what was tapped); h: {play(text, mode), next(label, off, feedback)}
     from the player: next draws the step's action bar, with what the tap did over its button. */
  const VOID = '<span class="nvoid" aria-hidden="true">—</span><span class="vh">nada</span>';
  const row = (lab, cls, html, id, side) => `<div class="nrow"><div class="nlab">${lab}${side || ''}</div><div class="${cls}"${id ? ` id="${id}"` : ''}>${html}</div></div>`;
  const why = text => (text ? `<details class="nwhy"><summary>¿Por qué?</summary><p>${E(text)}</p></details>` : '');
  /* The step in one box (.nmain), so that with large text or on a short screen index.html can put the question and its
     answers right under the phrase, the scene after them (tester B-4: at 320×449 with «Muy grande» the question was 70 px
     under the screen's end, the answers 169 and 244 px); in the same order for a screen reader. */
  const tipHtml = (m, st, h) => `<div class="nmain">${tipBody(m, st, h)}</div>`;
  function tipBody(m, st, h) {
    const done = st.pick != null, ok = st.pick === m.right;
    // the scene says what the phrase is about, for the question; once answered, the room goes to the answer
    const head = `<div class="step">Fíjate</div><h2 class="q">${E(m.title)}</h2>${m.scene && !done ? `<p class="nscene">${E(m.scene)}</p>` : ''}`;
    const es = m.es ? row('En español', 'nes', E(m.es)) : '';
    const full = () => row('En inglés', 'nen', m.html, 'nEn', h.play(m.en, 'both'));
    const text = m.text ? `<div class="card warm ntext" id="nText"><p>${E(m.text)}</p></div>` : '';
    const more = m.more.length ? `<div class="card nmore"><p class="small soft"><b>${m.en ? 'También en tu otra frase' : 'En tus frases'}</b></p>${m.more.map(x =>
      `<div class="line">${h.play(x.en, 'both')}<div><div class="es">${E(x.es)}</div><div class="en">${x.html}</div></div></div>`).join('')}</div>` : '';
    const end = (fb, pre) => text + why(m.why) + more + h.next('', false, fb ? `<div class="fb ${pre}">${fb}</div>` : '');
    if (m.kind === 'missing') {
      const hole = `${E(m.before)}<span class="ngap${m.part ? ' part' : ''}" aria-hidden="true">?</span><span class="vh"> (falta algo) </span>${E(m.after)}`;
      if (!done) return `${head}<div class="card nbox">${es}${row('En inglés', 'nen', hole, 'nEn')}</div>
        <p class="nask" id="nAsk">¿Qué falta en inglés? Toca una.</p><div class="opts2">${m.options.map((o, i) => `<button class="opt nopt" data-a="tipPick" data-v="${i}">${E(o)}</button>`).join('')}</div>`;
      return `${head}<div class="card nbox">${es}${full()}</div>${end(ok ? '✓ Eso es.' : `Aquí va «${E(m.answer)}».`, ok ? 'ok' : 'soft')}`;
    }
    if (m.kind === 'place') {
      if (!done) {
        const spot = k => `<button class="nspot" data-a="tipPick" data-v="${m.spots.indexOf(k)}" aria-label="${k < m.rest.length ? `Aquí, antes de ${E(m.rest[k])}` : 'Aquí, al final'}"><span aria-hidden="true">+</span></button>`;
        const line = m.rest.map((p, k) => (m.spots.includes(k) ? spot(k) : '') + `<span>${E(p + (k === m.rest.length - 1 && !m.spots.includes(m.rest.length) ? m.end : ''))}</span>`).join(' ') + (m.spots.includes(m.rest.length) ? ' ' + spot(m.rest.length) : '');
        return `${head}<div class="card nbox">${es}${row('En inglés', 'nen nplace', line, 'nEn')}</div>
          <p class="nask" id="nAsk">¿Dónde va <b class="npiece">${E(m.piece)}</b>? Toca el lugar.</p>`;
      }
      return `${head}<div class="card nbox">${es}${full()}</div>${end(ok ? '✓ Eso es.' : `«${E(m.piece)}» va aquí.`, ok ? 'ok' : 'soft')}`;
    }
    if (m.kind === 'match') {
      return `${head}<div class="card nbox">${es}<div class="nrow"><div class="nlab">En inglés, pieza por pieza</div>
        <div class="ncols" id="nEn">${m.cols.map(c => `<div class="ncol"><div class="nen">${c.en ? c.html : VOID}</div><div class="nes">${c.es ? E(c.es) : VOID}</div></div>`).join('')}</div>
        <div class="nall"><span class="vh">${E(m.en)} </span>${h.play(m.en, 'both')}</div></div></div>${end()}`;
    }
    return `${head}${m.en ? `<div class="card nbox">${es}${full()}</div>` : ''}${end()}`;
  }

  /* A sound: each example word with the letters that make the sound marked, over how it is read. */
  function soundHtml(s, h) {
    let text = s.text_es || '', more = s.why_es || '';
    if (!more && text.length > 170) { const cut = /^(.{20,170}?[.:])\s+(\S.*)$/.exec(text); if (cut) { text = cut[1].replace(/:$/, '.'); more = cut[2]; } }
    // The letters to mark in a word: the letters themselves (their first place), or the word with them between < and >.
    const part = (word, mark) => {
      const br = /^(.*)<(.+)>(.*)$/.exec(mark || ''), low = word.toLowerCase();
      const i = br ? (low === (br[1] + br[2] + br[3]).toLowerCase() ? br[1].length : -1) : mark ? low.indexOf(mark.toLowerCase()) : -1, n = br ? br[2].length : (mark || '').length;
      return i < 0 ? E(word) : E(word.slice(0, i)) + '<mark class="hl in">' + E(word.slice(i, i + n)) + '</mark>' + E(word.slice(i + n));
    };
    return `<div class="step">Fíjate en este sonido</div><h2 class="q">${E(s.title_es)}</h2>
      <div class="card nbox nsound">${s.words.map(w => `<div class="nword">${h.play(w.en, 'both')}<div><div class="nen">${part(w.en, w.mark)}</div>
        <div class="nsay"><span class="vh">Se lee: </span>${part(w.say, w.mark_say)}</div></div></div>`).join('')}</div>
      ${text ? `<div class="card warm ntext" id="nText"><p>${E(text)}</p></div>` : ''}${why(more)}${h.next()}`;
  }
  return { find, spans, marked, pieces, tip, tipHtml, soundHtml };
})();
if (typeof module === 'object' && module.exports) module.exports = Notice;
