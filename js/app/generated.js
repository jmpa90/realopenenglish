/* Topics written for an interest (docs/lesson-generator.md).
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Topics written for an interest (docs/lesson-generator.md) ----------
   What a learner wrote is never left without an answer. Their words and the topic they went to are kept
   (user.own) and shown where they were typed, on home and under «Mis temas». An interest with no topic of its own
   (a broad match, a row of the generic topic, words that matched nothing) is asked for, one at a time
   (user.gen, user.asked): while it is written home says so, when it is published home shows it as new with a
   start button, and when it cannot be written home says that too and names the topic the learner goes on with.
   Nothing waits for the generator: when it is off, every answer is {on: false} and nothing is promised. */
const { GEN_WAIT, GEN_AGAIN, GEN_BAD, genOpen } = L;   // js/own.js: the states, and what is asked again and when
let genPolls = 0;
function guestId() {
  let g = readLocal('ye-gid');
  if (typeof g !== 'string' || !/^[0-9a-f]{24}$/.test(g)) {
    g = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
    writeLocal('ye-gid', g);
  }
  return g;
}
function genTake(j) {
  if (!user || !j || typeof j !== 'object') return;
  const g = user.gen, before = JSON.stringify(g);
  if (j.on !== true) { g.on = false; } else {
    g.on = true; g.state = String(j.state || '');
    for (const [k, v] of [['key', j.key], ['label', j.label], ['name', j.name_es], ['topic', j.topic]]) if (typeof v === 'string' && v) g[k] = v.slice(0, 80);
    if (typeof j.id === 'string' && j.id && j.id.length <= 160) g.id = j.id;   // what its state is asked by (genCheck)
  }
  if (JSON.stringify(g) !== before) save();
}
/* Asks for the learner's next interest without a topic of its own, or asks again, on a later day, for one whose
   request did not get through or ended in a way that may change (GEN_AGAIN), also once its note was read, quietly
   (L.genAsk). now: asked by the learner's own action (a first run just finished, a topic just written under «Mis
   temas»), so today's try does not count. */
async function genReport(now) {
  if (!user) return;
  let g = user.gen;
  const wants = L.genWants(user);
  // A profile from before user.asked: what it reported then was its row or its free text.
  if (g.key && !g.src && !user.asked.length) for (const w of wants) if (w.id[0] !== 'w') user.asked.push(w.id);
  const ask = L.genAsk(user, today(), now);
  if (!ask) return;
  const want = ask.want;
  g.tried = today();
  if (ask.quiet) g.retry = (g.retry || 0) + 1;
  let j = null;
  try { const r = await api('/api/interest', 'POST', Object.assign({ gid: guestId() }, want.body)); if (r.ok) j = await r.json(); else if (r.status === 429) j = { on: true, state: 'busy' }; } catch (e) {}
  if (!user) return;
  if (j && j.on !== true) { if (g.src === want.id && g.err) { g.err = 0; } g.on = false; save(); return; }   // the generator is off: nothing is promised
  if (g.src !== want.id) g = user.gen = Object.assign({ src: want.id, near: want.near, tried: today() }, want.w ? { w: want.w } : {}, g.use ? { use: g.use } : {});
  if (!j) { g.err = 1; save(); return; }
  g.err = 0; g.sent = today();
  if (!ask.quiet) { delete g.ok; delete g.retry; }   // read before, it stays quiet: a new failure is not told again
  if (!user.asked.includes(want.id)) user.asked = user.asked.concat(want.id).slice(-12);
  genTake(j); save();
}
/* The state is asked by the request's id, which only its report answers: words anyone could guess tell nothing
   (tester sec, S-10). A request reported before ids existed is reported again, once a page load: the same key, so
   that answers its state and its id and starts nothing new. */
const genAgain = new Set();
async function genCheck() {
  const g = user && user.gen;
  if (!g || !g.on || !g.key) return;
  const waiting = GEN_WAIT.includes(g.state), missing = g.state === 'ready' && g.topic && !L.topicById(C.cat, g.topic);
  if (!waiting && !missing) return;
  const again = !g.id && !genAgain.has(g.key) && !/^unit:/.test(g.key);
  if (!g.id && !again) return;
  if (again) genAgain.add(g.key);
  const body = again ? Object.assign({ gid: guestId() }, /^row:/.test(g.key) ? { row: g.key.slice(4) } : { text: g.key }) : undefined;
  try {
    const r = again ? await api('/api/interest', 'POST', body) : await api('/api/interest?id=' + encodeURIComponent(g.id));
    if (r.ok) genTake(await r.json());
  } catch (e) {}
  if (g.state === 'ready' && g.topic && !L.topicById(C.cat, g.topic)) L.mergeGenerated(C.cat, C.index, await genCatalogue());
}
/* ---------- The next week of a generated topic (docs/lesson-generator.md, "Past session 3") ----------
   From week 2 the page asks for the week after the learner's in each of their generated topics (L.genUnitsWanted),
   so the generator writes it one week ahead; until it is published, that week's topic classes are in «Día a día»
   and home says the next week is being prepared. user.gu[topic] = {u: the week asked for, s: its state, k: the key
   to ask about it, t: the day it was last asked for}. Asked once a day, and at once when a later week is wanted;
   while it is written, home asks how it goes; once it is ready, the generated catalogue is read again. */
async function genUnits() {
  if (!user) return;
  if (!user.gu || typeof user.gu !== 'object' || Array.isArray(user.gu)) user.gu = {};
  for (const w of L.genUnitsWanted(user, C.cat, C.index)) {
    const g = user.gu[w.topic] = user.gu[w.topic] || {}, before = JSON.stringify(g);
    let j = null;
    if (g.k && g.u === w.missing && GEN_WAIT.includes(g.s)) {
      try { const r = await api('/api/interest?key=' + encodeURIComponent(g.k)); if (r.ok) j = await r.json(); } catch (e) {}
    } else if (g.t !== today() || !(g.u >= w.missing)) {
      g.t = today(); g.u = w.missing;
      try {
        const r = await api('/api/interest', 'POST', { gid: guestId(), topic: w.topic, unit: w.unit });
        if (r.ok) j = await r.json(); else if (r.status === 429) j = { on: true, state: 'busy' };
      } catch (e) {}
      if (!j) g.s = 'err';
    }
    if (j && j.on !== true) g.s = 'off';
    else if (j) {
      g.s = String(j.state || '').slice(0, 20);
      if (Number.isInteger(j.unit) && j.unit >= 3 && j.unit <= L.LAST_UNIT) g.u = j.unit;
      if (typeof j.key === 'string' && j.key) g.k = j.key.slice(0, 80);
    }
    // Published, or the server has a later week than this page: the catalogue this page read is older.
    if (g.s === 'ready' || g.u > w.missing) { const gen = await genCatalogue(); if (gen) L.mergeGenerated(C.cat, C.index, gen); }
    if (JSON.stringify(g) !== before) save();
  }
}
// What home says about it: while the learner's generated topic waits for its next week, they go on with the topic the
// class card offers, by its name (tester round 4, p9: «sigues con tu día a día» beside a card in «Programación»).
function unitHome() {
  const plan = L.planNext(user, C.cat, C.index), out = [], on = plan.n ? goesOn(plan) : '';
  const meanwhile = id => (on === id ? '' : ` Mientras tanto, sigues con ${!on ? 'tus otros temas' : on === (C.cat.topics.find(x => x.fallback) || {}).id ? 'tu día a día' : topicSaid(on)}.`);
  for (const w of L.genUnitsWanted(user, C.cat, C.index)) {
    const g = (user.gu || {})[w.topic], t = L.topicById(C.cat, w.topic);
    if (!g || !t || g.s === 'off' || ['rejected', 'unknown', 'ready'].includes(g.s)) continue;
    if (GEN_WAIT.includes(g.s)) out.push(`Estamos preparando tu próxima semana de «${esc(t.name_es)}».${meanwhile(w.topic)}`);
    // Not ready on the day the learner needs it, and not being written (asked again tomorrow): said without a promise.
    else if (plan.strand === 'topic' && plan.u >= w.missing) out.push(`Tu próxima semana de «${esc(t.name_es)}» todavía no está lista.${meanwhile(w.topic)}`);
  }
  return out.length ? `<div class="notice small" id="unitNote">${out.join('<br>')}</div>` : '';
}
// Home is drawn again only when what it says about the request changed and nothing is being typed.
async function genRefresh(now) {
  const shown = user ? genHome() + unitHome() : '';
  try { await genReport(now); await genCheck(); await genUnits(); } catch (e) {}
  const typing = document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
  if (user && ui.view === 'hoy' && !typing && genHome() + unitHome() !== shown) render(true);
}
setInterval(() => { if (user && ui.view === 'hoy' && !document.hidden && genPolls < 15) { genPolls++; genRefresh(); } }, 60000);

/* ---------- What home and «Mis temas» say ---------- */
// The interest in the learner's words; else the topic's name, the server's label or the row's Spanish name.
function genName(g) {
  const row = /^row:/.test(g.src || g.key || '') && C.interests ? C.interests.rows.find(r => 'row:' + r.id === (g.src || g.key)) : null;
  return g.w || g.name || g.label || (row ? row.name_es : '');
}
// Where the learner's classes go on meanwhile: the broad topic by its name, the generic one, or their other topics.
function genNear(g) {
  const near = g.near || (/^row:/.test(g.key || '') ? 'my-interest' : '');
  // After its three general classes the interest is no longer seen there (tester round 4, p4): where the classes go on.
  const n = L.planNext(user, C.cat, C.index).n, general = !!n && n <= topic('my-interest').sessions;
  if (near === 'my-interest' && !general) return `Mientras tanto, tus clases siguen con ${L.myTopics(user).length ? 'tus otros temas' : 'tu día a día'}.`;
  if (near === 'my-interest') { const r = interestRow(); return r ? `Mientras tanto, lo vemos en <span><span aria-hidden="true">⭐</span> ${esc(r.name_es)}</span>, con tres clases generales.` : ''; }
  if (near && user.topics.includes(near) && L.topicById(C.cat, near)) return `Mientras tanto, lo vemos en ${topicLabelPlain(near)}.`;
  return 'Mientras tanto, tus clases siguen con tus otros temas.';
}
const GEN_SAID = {
  // Plain words, nothing that sounds broken (the two learners, 5 Dec 2026): what happens next, and that it needs nothing.
  err: n => `Todavía no pudimos pedir tus clases de «${n}». Lo intentamos de nuevo otro día, sin que hagas nada.`,
  busy: n => `Todavía no pudimos pedir tus clases de «${n}». Lo intentamos de nuevo otro día, sin que hagas nada.`,
  failed: n => `Tus clases de «${n}» todavía no quedaron listas. Lo intentamos de nuevo otro día, sin que hagas nada.`,
  unknown: n => `Tus clases de «${n}» todavía no quedaron listas. Lo intentamos de nuevo otro día, sin que hagas nada.`,
  capped: n => `Este mes ya escribimos todas las clases nuevas que podíamos, y las de «${n}» quedaron en espera. Lo intentamos de nuevo más adelante, sin que hagas nada.`,
  'failed-review': n => `Escribimos clases de «${n}», pero no quedaron lo bastante bien para dártelas. Preferimos no publicarlas.`,
  withdrawn: n => `Retiramos las clases de «${n}» para corregirlas.`,
  // Never a refusal left alone: «Elegir otro tema» is right under it (the owner's rule, 5 Dec 2026).
  declined: n => `Esta vez no vamos a poder preparar clases propias de «${n}».`,
  rejected: n => `Esta vez no vamos a poder preparar clases propias de «${n}».`
};
// The class the «new» card starts: the learner's next class when the new topic has it, else its first, as an extra.
function genFirstClass(t) {
  const plan = L.planNext(user, C.cat, C.index);
  const n = plan.n && plan.n <= t.sessions && L.hasLesson(C.index, t.id, plan.n) ? plan.n : 1;
  return L.hasLesson(C.index, t.id, n) ? { n, extra: n !== plan.n } : null;
}
// kind: 'new' (published: a card with a start button), 'wait', 'bad' or ''. Home shows it next to the next class.
function genSays() {
  const g = user.gen;
  if (!genOpen(g)) return { kind: '', html: '' };
  const name = genName(g), t = g.state === 'ready' && g.topic ? L.topicById(C.cat, g.topic) : null;
  if (t && !g.err) {
    const first = genFirstClass(t), busy = !!readLocal(LKEY);
    if (!first) return { kind: '', html: '' };
    return { kind: 'new', html: `<div class="card warm" id="genCard"><div class="step">Nuevo</div><h3>Tus clases de ${esc(t.name_es)} están listas</h3>
        <p class="soft">Las escribimos a partir de lo que nos contaste${g.w && L.normText(g.w) !== L.normText(t.name_es) ? ': «' + esc(g.w) + '»' : ''}. ${first.extra ? 'Son un extra: tu camino sigue igual.' : 'Tu próxima clase puede ser con este tema.'}</p>
        <div class="stack">${busy ? '<p class="small soft">Termina primero la clase que tienes a medias.</p>' : `<button class="btn btn-primary full" data-a="genStart"><span>Empezar con ${topicLabelPlain(t.id)}</span></button>`}
        <button class="btn btn-ghost full" data-a="genNo">Seguir como antes</button></div></div>` };
  }
  if (!name) return { kind: '', html: '' };
  if (!g.err && GEN_WAIT.includes(g.state) && g.ok) return { kind: '', html: '' };   // a quiet retry (L.genAsk)
  if (!g.err && GEN_WAIT.includes(g.state)) return { kind: 'wait', html: `<div class="notice small" id="genNote">Estamos preparando tus clases de «${esc(name)}». Te avisamos aquí cuando estén. <span class="soft">${genNear(g)}</span></div>` };
  const said = g.err ? GEN_SAID.err : GEN_SAID[g.state];
  if (!said) return { kind: '', html: '' };   // ready, and its files are not on the site yet: the next check brings them
  // What will not come is never left alone: another topic is one tap away, right here.
  const other = !g.err && ['declined', 'rejected', 'failed-review', 'withdrawn'].includes(g.state);
  return { kind: 'bad', html: `<div class="notice small" id="genNote">${esc(said(name))} <span class="soft">${genNear(g)}</span>
      <span class="row">${other ? '<button class="btn btn-ghost btn-sm" data-a="genOther">Elegir otro tema</button>' : ''}<button class="link" data-a="genOk">Entendido</button></span></div>` };
}
// The learner's own words that went to a broader topic, when no note above already says where.
function ownHome() {
  const g = user.gen, told = genOpen(g) && g.w ? L.normText(g.w) : '';
  return (user.own || []).filter(o => o && o.b && o.t && !ownHas(o) && user.topics.includes(o.t) && L.topicById(C.cat, o.t) && L.normText(o.w) !== told).slice(0, 2)
    .map(o => `<p class="small soft own-line">«${esc(o.w)}» → lo vemos en ${topicLabelPlain(o.t)}</p>`).join('');
}
const genHome = () => { const s = genSays(); return s.html + (s.kind === 'new' ? '' : ownHome()); };
/* One line for what the learner wrote and where it went («Marketing digital» → lo vemos en «Oficina y
   administración»), as the first run, home and «Mis temas» say it. */
// Words that have a topic of their own now: the learner started the one written for them (A.genStart, o.n).
const ownHas = o => !!(o && o.n && user.topics.includes(o.n) && L.topicById(C.cat, o.n));
function findLine(o) {
  if (ownHas(o)) return `«${esc(o.w)}» → tus clases propias de ${topicLabelPlain(o.n)}`;
  // The general classes are three (spec 7.5: the screen is honest about the limit).
  if (/^row:/.test(o.t)) { const r = C.interests.rows.find(x => 'row:' + x.id === o.t); return r ? `«${esc(o.w)}» → lo vemos en <span><span aria-hidden="true">⭐</span> ${esc(r.name_es)}</span>, con tres clases generales` : ''; }
  if (!o.t) return `«${esc(o.w)}» → todavía no hay clases sobre eso`;   // one voice with «Lo anotamos» (tester B-17)
  return L.topicById(C.cat, o.t) ? `«${esc(o.w)}» → lo vemos en ${topicLabelPlain(o.t)}` : '';
}
/* What home says (GEN_SAID), in a few words under «Mis temas»: a request that is tried again says so there too (tester
   round 3, m3: home said «Lo intentamos de nuevo otro día» and «Sobre mí» «no pudimos», which read as final). */
const GEN_SHORT = {
  err: ' · todavía no pudimos pedir tus clases propias: lo intentamos de nuevo otro día, sin que hagas nada',
  busy: ' · todavía no pudimos pedir tus clases propias: lo intentamos de nuevo otro día, sin que hagas nada',
  failed: ' · tus clases propias todavía no quedaron listas: lo intentamos de nuevo otro día, sin que hagas nada',
  unknown: ' · tus clases propias todavía no quedaron listas: lo intentamos de nuevo otro día, sin que hagas nada',
  capped: ' · tus clases propias quedaron en espera: lo intentamos de nuevo más adelante, sin que hagas nada',
  'failed-review': ' · las clases propias que escribimos no quedaron lo bastante bien para dártelas',
  withdrawn: ' · retiramos tus clases propias para corregirlas',
  declined: ' · esta vez no vamos a poder preparar clases propias',
  rejected: ' · esta vez no vamos a poder preparar clases propias'
};
// The learner's words under «Mis temas», each with what is happening to it.
function ownList() {
  const g = user.gen, says = genSays().kind;
  const state = o => (g.src && (g.src === 'w:' + L.normText(o.w).trim() || g.src === o.t) ? { wait: ' · estamos preparando clases propias', new: ' · tus clases propias están listas', bad: GEN_SHORT[g.err ? 'err' : g.state] }[says] || '' : '');
  const rows = (user.own || []).filter(o => o && typeof o.w === 'string' && (!o.t || (/^row:/.test(o.t) ? user.interests.includes(o.t.slice(4)) : user.topics.includes(o.t))));
  const lines = rows.map(o => [findLine(o), state(o)]).filter(x => x[0]);
  return lines.length ? `<div id="ownList"><p class="small soft" style="margin:.8rem 0 .2rem"><b>Lo que escribiste</b></p>${lines.map(x => `<p class="small">${x[0]}<span class="soft">${x[1]}</span></p>`).join('')}</div>` : '';
}
// The new topic joins the learner's topics and its class starts at once.
A.genStart = () => {
  const g = user.gen, t = g.topic && L.topicById(C.cat, g.topic), first = t && genFirstClass(t);
  if (!first) return render(true);
  if (!user.topics.includes(t.id)) user.topics = user.topics.concat(t.id);
  // The words it was written for now point at it: home stops saying they are seen in the broad topic or the general classes.
  if (g.w) user.own = user.own.map(o => (o && (o.b || o.t === g.src) && L.normText(o.w) === L.normText(g.w) ? Object.assign({}, o, { n: t.id }) : o));
  g.use = t.id; save();
  return A.start({ dataset: { v: t.id + '-' + first.n } });
};
A.genUse = () => { const id = user.gen.topic; if (!user.topics.includes(id)) user.topics = user.topics.concat(id); user.gen.use = id; save(); render(true); };
A.genNo = () => { user.gen.no = user.gen.topic; save(); render(true); };
// Read: the note goes. What may still change is asked again on a later day; the next interest waits until then too.
A.genOk = () => { user.gen.ok = 1; user.gen.err = 0; save(); render(true); };
// «Elegir otro tema»: read, and «Mis temas» opens at once, where a topic is chosen from the list or written.
A.genOther = () => { user.gen.ok = 1; user.gen.err = 0; save(); go('topics', { addMsg: '' }); };
