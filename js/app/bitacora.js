/* «Mi bitácora» on the page (docs/ux-bitacora.md): today's page, which is home, and the ritual that closes every class
   (the stamp settles into today's page by itself; the learner taps «Timbrar» and the postmark strikes under their
   finger: one thunk, one haptic, one line in their own voice). The stamps are read from the profile by js/bitacora.js
   (window.YEB) and drawn by stamps.js; nothing is stored for them.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
const B = window.YEB;
const bitaCtx = () => ({ cat: C.cat, row: user && user.interests.length ? interestRow() : null, art: C.stamps });
const bitaStamps = () => B.stampsOf(user, bitaCtx());
const bitaSpecials = () => B.specialsOf(user, bitaCtx());
const motionOff = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
/* A stamp on the page: the picture and, once it has its date, the postmark over it (compact on a small stamp). One
   labelled picture (role img): its caption and postmark are inside it, so nothing is read twice. The picture is
   phase 5's file (stamps.js, art); a small stamp waits until it is near the screen.
   o: {undated, small, cls, strike: the postmark strikes now, hidden: inside a control that has its own name, say: a tap
   says its English caption (tester round 3, p10)} */
function stampEl(s, o) {
  o = o || {};
  const say = o.say && s.word ? ` data-a="play" data-t="${esc(s.word.en)}" data-m="normal"` : '';
  const tilt = B.tiltOf(s), svg = s.file ? ST.art(s, C.stamps, { lazy: o.small }) : ST.stamp(s);
  const pm = o.undated ? '' : `<span class="pm${o.small ? ' compact' : ''}${o.strike ? ' strike' : ''}">${ST.postmark({ day: B.pmDay(s.d), year: B.pmYear(s.d), bottom: 'SEMANA ' + s.u, seed: s.seed, waves: !o.small })}</span>`;
  const label = o.hidden ? ' aria-hidden="true"' : ` role="img" aria-label="${esc(B.labelOf(s, { undated: o.undated }))}"`;
  return `<span class="st ${s.kind}${s.type ? ' typed' : ''}${o.small ? ' sm' : ''}${o.cls ? ' ' + o.cls : ''}" style="--tilt:${(tilt * 0.35).toFixed(2)}deg"${label}${say}>${svg}${pm}</span>`;
}
/* A stamp's English caption with its Spanish, under the stamp where it has room (today's page, the ritual, a day's page,
   «Mi semana»): «BOOKS · libros». It and the stamp say the English, from its recording when there is one, else with
   the phone's voice (tester round 3, p10: the owner kept the captions in English, a word to learn, and B, with no
   English, could not read his stamp's only word). The stamp keeps its own label for VoiceOver; the album's small
   stamps and the shared picture stay as they were. */
const wordBtn = s => (s.word ? `<button class="st-word" data-a="play" data-t="${esc(s.word.en)}" data-m="normal"><span class="vh">Escuchar: </span>${icon('volume-2')}<span class="st-en" lang="en">${esc(s.word.en)}</span><span class="st-sep" aria-hidden="true"> · </span><span class="st-es">${esc(s.word.es)}</span></button>` : '');
const wordEl = s => (s.word ? `<p class="st-cap">${wordBtn(s)}</p>` : '');
// The place of a stamp on a page: a frame drawn in dots until the stamp is in it.
const frameEl = (inner, id) => `<div class="framewrap"${id ? ` id="${id}"` : ''}><div class="frame${inner ? ' full' : ''}">${inner || '<span class="frame-txt">Aquí va la estampilla de tu clase de hoy</span>'}</div></div>`;
// A page's header: the day, and where the class of that day sits. The heading is the screen's h1, or an h2 when
// something else comes first on the screen (the welcome back from the tutor).
function pageHead(day, place, tag) {
  const h = tag || 'h1';
  return `<header class="date"><${h} id="pageH"><span class="wd">${esc(B.cap(B.weekday(day)))}</span> <span class="dm">${esc(B.dayMonth(day))}</span></${h}>
    ${place ? `<p class="pill">${esc(place)}</p>` : ''}</header>`;
}
/* The line a class leaves: «Ya puedo decir:» and its phrase, the one the learner is asked to say to someone, with its
   listen button; a week's review, «De vuelta» and Tu repaso leave a sentence of their own. {en, es, say, key, own}
   or {text}. The phrase is one the learner can hear as it was recorded, the most theirs first (a choice of theirs in
   it). Words they typed (a name, «otra cosa» in a choice) have no recording, and only the phone's voice reads them,
   which inside WhatsApp often does not sound: such a phrase comes only when every phrase has some (own), and its line
   says how it sounds (tester round 3, m8). The learner's own pick («Elegir otra frase», user.say) stays theirs. */
function sayOf(ci) {
  const c = user.classes[ci], text = B.lineOf(c.lesson);
  if (text) return { text };
  const info = classInfo(ci);
  if (!info.phrases.length) return { text: '' };
  const l = info.lesson, tv = (l && user.vals[l.topic]) || {};
  const slotsOf = p => { const t = l && l.phrases.find(x => L.phraseKey(l.id, x.id) === p.key); return t ? L.slotsIn(t.en).map(k => (l.slots || []).find(x => x.id === k)).filter(Boolean) : []; };
  const typed = p => slotsOf(p).some(s => (s.type === 'name' ? tv[s.id] != null && tv[s.id] !== L.SKIPPED : tv[s.id] != null && !L.optionOf(s, tv[s.id])));
  const heard = info.phrases.filter(p => !typed(p));
  const p = info.phrases.find(x => x.key === user.say) || heard.find(x => slotsOf(x).length) || heard[0] || info.phrases[0];
  return { en: p.en, es: p.es, say: p.say, key: p.key, own: typed(p) };
}
function sayLine(ci) {
  const ln = sayOf(ci);
  if (ln.text != null) return ln.text ? `<p class="said-only">${esc(ln.text)}</p>` : '';
  // A phrase with the learner's own words: the phone's voice reads it, and, should it not sound, how it sounds is here.
  return `<p class="said">Ya puedo decir:</p><div class="said-row"><div><p class="en" lang="en">${esc(ln.en)}</p><p class="es">${esc(ln.es)}</p>${ln.own && ln.say ? `<p class="say">${esc(ln.say)}</p>` : ''}</div>
    <button class="play" data-a="play" data-t="${esc(ln.en)}" data-m="both" aria-label="Escuchar: ${esc(ln.en)}">${icon('volume-2')}</button></div>`;
}
// A special stamp (js/bitacora.js, specialsOf): a moment lived or the first talk with the tutor, small. o.land: it lands now.
function specialEl(pred, o) {
  const s = bitaSpecials().find(pred);
  return s ? stampEl(s, { small: true, cls: o && o.land ? 'land' : '' }) : '';
}
// The special stamps of a day, with what each was and the learner's words for it.
const alsoEl = (day, lead) => { const sp = bitaSpecials().filter(s => s.d === day);
  return sp.length ? `<div class="also"><p class="small soft">${lead}</p>${sp.map(s => `<div class="also-row">${stampEl(s, { small: true })}
    <div><p><b>${esc(B.cap(s.what))}</b></p>${s.w ? `<p class="small soft">«${esc(s.w)}»</p>` : ''}</div></div>`).join('')}</div>` : ''; };
// The English of the day besides its classes, in the margin: «También: una canción (entendí algo)».
const marksEl = day => { const m = B.marksOf(user, day); return m.length ? `<div class="marks">${m.map(x => `<p class="mark">${icon(x.icon)}<span>También: ${esc(x.text)}</span></p>`).join('')}</div>` : ''; };

/* ---------- Sorpresas (docs/ux-bitacora.md): a class's «Edición especial», and now and then a postcard ----------
   Both are decided by js/bitacora.js when a class ends (surpriseFor) and kept on it as c.ed. The line under an
   edition says what the learner did, never a count. */
const edLine = c => B.editionLine(user, c, k => { const p = phraseByKey(k); return p ? p.en : ''; });
const edNote = (c, cls) => (B.editionOf(c) ? `<p class="ed-note${cls ? ' ' + cls : ''}">${icon('sparkles')}<span><b>Edición especial.</b> ${esc(edLine(c))}</span></p>` : '');
// The postcard a class brought: two lines in English with their Spanish, from its topic, or from its category when
// the topic has none of its own (a topic written for the learner, an interest row; content/postcards.json).
const cardOf = ci => (C.cards ? B.postcardFor(user, ci, C.cards, user.interests.length ? interestRow() : null, bitaCtx()) : null);
/* «Te llegó una postal», over the postcard at the end of a class: shown with large text or on a short screen, where the
   card comes before «Ya puedo decir» (index.html; tester round 4, m1). A screen reader hears it with the strike. */
const pcNote = (ci, now) => (cardOf(ci) ? `<p class="pc-note${now ? ' rise' : ''}">${icon('sparkles')}<span><b>Te llegó una postal.</b></span></p>` : '');
function surpriseEl(ci, arriving) {
  const got = cardOf(ci);
  if (!got) return '';
  const row = /^row:/.test(got.topic) ? C.interests.rows.find(r => 'row:' + r.id === got.topic) : null, S = C.stamps;
  const from = row ? B.cap(row.name_es.replace(/^(el|la|los|las) /, '')) : topicName(got.topic);
  // A topic written for the learner wears its class's stamp: its category's picture with its name in type (artOf).
  const st = S && !row && !S.topics[got.topic] ? bitaStamps().find(x => x.ci === ci) : null;
  const pic = S && row ? ST.art({ file: S.categories[S.rows[row.id] || 'general'].file, shape: 'class', type: { name: from, label: row.thing.en } }, S)
    : S && S.topics[got.topic] ? ST.art(S.topics[got.topic], S)
    : st && st.file ? ST.art({ file: st.file, shape: st.shape, type: st.type }, S) : ST.stamp({ kind: 'class', text: from, icon: 'star', caption: 'POSTAL' });
  return `<div class="pcq"><article class="postcard surprise${arriving ? ' rise-in' : ''}" id="surprise${ci}" aria-labelledby="spH${ci}"><span class="tape" aria-hidden="true"></span>
    <div class="pc-msg"><h2 id="spH${ci}">Una postal para ti</h2>${got.card.l.map(x => `<div class="said-row"><div><p class="en" lang="en">${esc(x[0])}</p><p class="es">${esc(x[1])}</p></div>
      <button class="play" data-a="play" data-t="${esc(x[0])}" data-m="both" aria-label="Escuchar: ${esc(x[0])}">${icon('volume-2')}</button></div>`).join('')}</div>
    <div class="pc-side"><div class="pc-box"><span class="pc-plain" aria-hidden="true">${pic}</span></div><p class="pc-to">De: ${esc(from)}<br>Para: ${esc(user.name)}</p></div></article></div>`;
}

/* ---------- Today's page, the top of «Hoy» ----------
   The day and where it is; the stamps of today's classes, each with its line (two classes are cut by a dashed line);
   the marks of the day; and what comes next (o.card: the class to take, from home.js). Before a class, the class comes
   right under the day, and the frame where its stamp will go and the day's notes wait under it: under the empty frame,
   the class's button was below the tabs every morning on every phone (tester round 3, M1), and its bar can only stay
   on the screen while the card has begun on it. There is no calendar: a day without English leaves nothing anywhere. */
function todayPage(o) {
  o = o || {};
  // The first day a learner opens this version with classes from before, one line says where they are (album.js).
  const moved = bitaMoved() ? `<p class="small" id="bitaMoved">Tus clases ya están en tu bitácora, cada una con su estampilla. <button class="link small" data-a="toBita">Ver mi bitácora</button></p>` : '';
  const day = today(), mine = bitaStamps().filter(s => s.d === day);
  const place = mine.length ? B.placeOf(mine[mine.length - 1].lesson) : '';
  const when = user.when && user.when.split('|')[0] >= day ? user.when.split('|') : null;
  const stamps = mine.map((s, i) => `${i ? '<hr class="cut">' : ''}${frameEl(stampEl(s, { say: true }))}${wordEl(s)}<div class="entry">${sayLine(s.ci)}${edNote(user.classes[s.ci], 'sm')}</div>${surpriseEl(s.ci)}`).join('');
  const card = o.card ? `<div class="${mine.length ? 'later' : 'next'}">${o.card}</div>` : '';
  const notes = `${when ? `<p class="small soft" id="whenLine">Quedamos ${when[0] === day ? 'hoy' : 'mañana'} ${esc(when[1])}</p>` : ''}${moved}`;
  return `<section class="page today" id="todayPage" aria-labelledby="pageH"><span class="ribbon" aria-hidden="true"></span>${pageHead(day, place, o.first ? 'h2' : 'h1')}
    ${stamps ? notes + stamps : card + (o.offer ? frameEl('') : '') + notes}${o.postcard || ''}${alsoEl(day, 'También hoy, en tu bitácora:')}${marksEl(day)}
    ${mine.length || bitaSpecials().some(s => s.d === day) ? shareBtn('day:' + day, 'Compartir esta página') : ''}
    ${stamps ? card : ''}</section>`;
}

/* ---------- The ritual: the last screen of a class (js/player-end.js, step 'done') ----------
   Still the class's last screen (no tabs), on today's page. ui.ritual: 'new' while the stamp waits for its date (it
   settled into the frame by itself), 'struck' once the learner tapped «Timbrar». A class played again keeps the stamp
   of its first day, already struck. o: {after: what the class leaves besides its line (the result of a review, its
   phrases), onward: the label of the button that goes on}. */
function ritual(ci, o) {
  o = o || {};
  const c = user.classes[ci], s = bitaStamps().find(x => x.ci === ci);
  if (!c || !s) return '';
  const fresh = ui.ritual === 'new', struck = !fresh, now = struck && ui.struckAt && Date.now() - ui.struckAt < 1500;
  // Only a class played again had its stamp already: one struck now, after midnight, is new (tester army, L-12).
  const old = !ui.ritual && c.date !== today() ? `<p class="small soft" id="hadStamp">Esta clase ya tiene su estampilla, del ${esc(B.longDay(c.date))}.</p>` : '';
  // The edition is a surprise: it shows only once the postmark is struck, and comes in a moment after it.
  const art = fresh ? stampEl(Object.assign({}, s, { ed: '' }), { undated: true, cls: 'land', say: true }) : stampEl(s, { strike: now, cls: now && s.ed ? 'reveal' : '', say: true });
  // Its cue once struck (sounds.js): an edition's own chime; a review with its result (Tu repaso, a week's); a special
  // stamp; a class.
  const cue = s.ed ? 'ready' : s.kind === 'special' ? 'keepsake' : L.builtOf(c.lesson) || (C.lessons[c.lesson] || {}).kind === 'checkpoint' ? 'week' : 'done';
  return `<div id="cdone" class="ritual" data-cue="${cue}"${s.ed ? ' data-buzz="edition"' : ''}><section class="page today" aria-labelledby="pageH"><span class="ribbon" aria-hidden="true"></span>
      ${pageHead(c.date, B.placeOf(c.lesson))}${frameEl(art, 'framewrap')}${wordEl(s)}
      ${struck ? `${old}<div class="ends"><div class="entry${now ? ' rise' : ''}" id="sayLine">${sayLine(ci)}${edNote(c, now ? 'rise' : '')}</div>${pcNote(ci, now)}${surpriseEl(ci, now)}</div>${o.after || ''}` : ''}</section>
    <div class="fwd">${fresh ? `<p class="lead">${s.kind === 'week' ? `La estampilla de tu semana ${s.u}` : s.kind === 'special' ? 'Tu estampilla de hoy: de vuelta' : 'Tu estampilla de hoy'}</p>
      <button class="btn btn-primary full" id="strike" data-a="strike">Timbrar con la fecha de hoy</button>`
      : `<button class="btn btn-primary full" id="cnext" data-a="cnext">${esc(o.onward || 'Continuar')}</button>`}</div></div>`;
}
// What a screen reader hears when the postmark strikes (the screen is drawn again, so the words go to one live line,
// js/app/render.js: emptied on a new screen, its English marked as English).
const bitaLive = liveLine('bitaLive');
/* «Timbrar»: the learner's own tap strikes the postmark. The thunk and the haptic happen under the finger (the hidden
   switch of sounds.js on an iPhone, a 20 ms pulse on Android); the screen changes a moment after, once the tap is
   over (else the switch would leave before it was toggled). The page's own cue follows (sounds.js, afterRender). */
A.strike = () => {
  if (ui.view !== 'class' || ui.ritual !== 'new') return;
  const ci = ui.ci;
  sfxPlay('stamp');
  ui.ritual = 'struck'; ui.struckAt = Date.now();
  setTimeout(() => {
    if (ui.view !== 'class' || ui.ci !== ci) return;
    render(true);
    const w = $('framewrap'); if (w && !motionOff()) w.classList.add('thud');
    const ln = sayOf(ci), b = $('cnext'), at = $('sayLine'), c = user.classes[ci];
    bitaLive('Timbrada con la fecha de hoy.', ln.text || (ln.en ? 'Ya puedes decir:' : ''), !ln.text && ln.en ? { en: ln.en } : '',
      B.editionOf(c) ? `Edición especial. ${edLine(c)}` : cardOf(ci) ? 'Te llegó una postal.' : '');
    if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
    // The line comes into sight, but never pushes the stamp off the screen: the postmark lands where the learner is
    // looking (tester round 3, m1: with large text the page scrolled the stamp away). With large text or on a short
    // screen a special edition's line, or «Te llegó una postal» with the top of its card, comes first (index.html): once
    // the stamp has shown its edition it comes into sight over «Continuar», the stamp going up if it must, unless the
    // learner has touched the page meanwhile (tester round 4, m1).
    // Once the postmark has landed (and an edition shown), the line in the learner's voice with its Spanish, or the
    // surprise, is brought over «Continuar» too, its top kept in sight: at B's sizes the Spanish of «Ya puedo decir»
    // stayed 50 px under «Continuar» (tester B-15), and at the phone's own size a postcard after the line was wholly
    // under the bar at 390×664 (A-8).
    if (at && w) {
      const bar = document.querySelector('#cdone .fwd'), low = () => (bar ? bar.getBoundingClientRect().top : innerHeight) - 8;
      const said = at.querySelector('.said-row, .said-only') || at, ed = at.querySelector(':scope > .ed-note');
      const sur = [ed, $('cdone').querySelector('.ends > .pc-note')].find(e => e && e.getClientRects().length && e.getBoundingClientRect().top < said.getBoundingClientRect().top);
      const after = !sur && $('cdone').querySelector('.ends .postcard.surprise h2');   // a postcard after the line (the phone's own size)
      const goal = () => (!sur ? after || ed || said : sur === ed ? ed : $('cdone').querySelector('.ends .postcard h2') || sur);
      const by = Math.min(goal().getBoundingClientRect().bottom - low(), w.getBoundingClientRect().top - 8);
      if (by > 0) window.scrollBy({ top: by, behavior: motionOff() ? 'auto' : 'smooth' });
      let touched = false;
      const mark = () => { touched = true; }, evs = ['touchstart', 'wheel', 'keydown', 'pointerdown'];
      evs.forEach(e => window.addEventListener(e, mark, { once: true, passive: true }));
      setTimeout(() => {
        evs.forEach(e => window.removeEventListener(e, mark));
        if (touched || ui.view !== 'class' || ui.ci !== ci || !goal().isConnected) return;
        // the line with its Spanish under the surprise that came first, as far as the surprise's top allows
        const g = (sur ? said : goal()).getBoundingClientRect(), more = Math.min(g.bottom - low(), (sur || at).getBoundingClientRect().top - 8);
        if (more > 0) window.scrollBy({ top: more, behavior: motionOff() ? 'auto' : 'smooth' });
      }, motionOff() ? 0 : 1100);
    }
  }, 30);
};
// The haptic of «Timbrar» and of «Me pasó» sits under the finger before the tap (an iPhone gives one only for a real
// tap on a switch: sounds.js, sfxArm).
afterRender.push(() => {
  const b = $('strike'); if (b) sfxArm(b, 'stamp');
  const pin = $('pin'); if (pin) sfxArm(pin, 'done');
  document.querySelectorAll('#view [data-a=ms]').forEach(m => sfxArm(m, 'keepsake'));
});
