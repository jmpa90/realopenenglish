/* Topics written for an interest (docs/lesson-generator.md).
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Topics written for an interest (docs/lesson-generator.md) ----------
   The learner's interest is reported once; while a topic is being written home says so quietly, and when it is
   ready home offers it for the next class. Nothing waits for the generator: when it is off, every answer is
   {on: false} and the page is as before. */
const GEN_WAIT = ['queued', 'running'];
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
  }
  if (JSON.stringify(g) !== before) save();
}
async function genReport() {
  const body = user && !user.gen.sent && user.gen.tried !== today() ? L.genReport(user) : null;
  if (!body) return;
  user.gen.tried = today();
  try {
    const r = await api('/api/interest', 'POST', Object.assign({ gid: guestId() }, body));
    if (!r.ok) return;
    const j = await r.json();
    if (j.on === true) user.gen.sent = today();
    genTake(j);
  } catch (e) {}
}
async function genCheck() {
  const g = user && user.gen;
  if (!g || !g.on || !g.key) return;
  const waiting = GEN_WAIT.includes(g.state), missing = g.state === 'ready' && g.topic && !L.topicById(C.cat, g.topic);
  if (!waiting && !missing) return;
  const shown = genCard();
  try { const r = await api('/api/interest?key=' + encodeURIComponent(g.key)); if (r.ok) genTake(await r.json()); } catch (e) {}
  if (g.state === 'ready' && g.topic && !L.topicById(C.cat, g.topic)) L.mergeGenerated(C.cat, C.index, await genCatalogue());
  // Home is drawn again only when what it says changed and nothing is being typed.
  const typing = document.activeElement && document.activeElement !== document.body;
  if (ui.view === 'hoy' && !typing && genCard() !== shown) render(true);
}
setInterval(() => { if (user && ui.view === 'hoy' && !document.hidden && genPolls < 15) { genPolls++; genCheck(); } }, 60000);
function genCard() {
  const g = user.gen;
  if (!g || !g.on) return '';
  const t = g.topic && L.topicById(C.cat, g.topic), plan = L.planNext(user, C.cat, C.index);
  if (g.state === 'ready' && t && g.topic !== g.use && g.topic !== g.no && plan.n && plan.n <= t.sessions) {
    return `<div class="card warm" id="genCard"><h3>Tu clase de ${esc(t.name_es)} está lista</h3>
        <p class="soft">La escribimos a partir de lo que nos contaste. Empieza en tu próxima clase.</p>
        <div class="stack"><button class="btn btn-primary full" data-a="genUse"><span>Usar ${topicLabelPlain(t.id)}</span></button>
        <button class="btn btn-ghost full" data-a="genNo">Seguir como antes</button></div></div>`;
  }
  const row = /^row:/.test(g.key || '') && C.interests ? C.interests.rows.find(r => 'row:' + r.id === g.key) : null;
  const name = g.name || g.label || (row ? row.name_es : '');   // a row's own Spanish name until the worker names the topic
  return GEN_WAIT.includes(g.state) && name ? `<p class="small soft" id="genNote">Estamos preparando clases sobre ${esc(name)}.</p>` : '';
}
A.genUse = () => { const id = user.gen.topic; if (!user.topics.includes(id)) user.topics = user.topics.concat(id); user.gen.use = id; save(); render(true); };
A.genNo = () => { user.gen.no = user.gen.topic; save(); render(true); };
