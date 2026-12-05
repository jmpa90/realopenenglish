/* A topic's gate (spec 4.6): one question before its first lesson.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- A topic's gate (spec 4.6): one question before its first lesson ---------- */
/* An answer keeps the topic as it is, selects a variant wording of its lessons (kept in user.gates), or sends
   the learner to the generic topic with an interest row they choose, in place of this topic. */
const gateOf = id => topic(id).gate || null;
const needsGate = id => !!gateOf(id) && !user.gates[id] && !user.classes.some(c => L.lessonParts(c.lesson).topic === id);
views.gate = () => {
  const x = ui.gate, g = gateOf(x.topic);
  // x.read: the page understood it from the learner's own words (an animal that is no longer with them), so it says so first.
  if (x.route) return `<div class="step">${x.read ? 'Lo que me contaste' : 'Cuéntame de ti'}</div>
      ${x.read ? '<p id="gateRead">Por lo que escribiste, entendí que tu animal ya no está contigo. Lo siento mucho.</p><p class="soft">Tus clases pueden hablar de los animales que te gustan, sin decir que hoy tienes uno.</p>' : ''}<h2 class="q">${esc(x.route.ask_es)}</h2>
      <div class="stack">${x.route.rows.map(r => `<button class="opt" data-a="gateRow" data-v="${esc(r.row)}"><span>${esc(r.es)}</span></button>`).join('')}</div>
      <div class="nav-row"><button class="btn btn-ghost" data-a="gateBack">${x.read ? 'No es así' : 'Atrás'}</button><span></span></div>`;
  return `<div class="step">Cuéntame de ti</div><p class="small soft">${topicLabel(x.topic)}</p><h2 class="q">${esc(g.ask_es)}</h2>
      <p class="soft">Es para que cada frase de tus clases sea verdad para ti.</p>
      <div class="stack">${g.options.map(o => `<button class="opt ${user.gates[x.topic] === o.id ? 'sel' : ''}" data-a="gateAns" data-v="${o.id}"><span>${esc(o.es)}</span></button>`).join('')}</div>
      <div class="nav-row"><button class="btn btn-ghost" data-a="tab" data-v="${x.id ? 'hoy' : 'yo'}">Volver</button><span></span></div>`;
};
A.gateEdit = el => go('gate', { gate: { topic: el.dataset.v, id: null, route: null } });
A.gateBack = () => { ui.gate.route = null; ui.gate.read = false; render(); };
A.gateAns = el => {
  const x = ui.gate, o = gateOf(x.topic).options.find(y => y.id === el.dataset.v);
  if (!o) return;
  if (o.id === 'gone') { user.lost = 1; save(); }
  if (o.route) { if (o.route.rows.length > 1) { x.route = o.route; return render(); } return gateRoute(o.route.rows[0].row); }
  user.gates[x.topic] = o.id; relearn(); save();
  if (x.id) A.start({ dataset: { v: x.id } }); else go('yo');
};
A.gateRow = el => gateRoute(el.dataset.v);
function gateRoute(rowId) {
  const x = ui.gate, n = x.id ? L.lessonParts(x.id).n : 0, row = C.interests.rows.find(r => r.id === rowId);
  if (!row) return;
  user.topics = user.topics.filter(t => t !== x.topic);
  delete user.gates[x.topic];
  // The chosen row leads, unless the learner already did generic classes with another interest.
  const rest = user.interests.filter(r => r !== rowId), did = user.classes.some(c => L.lessonParts(c.lesson).topic === 'my-interest');
  user.interests = did && rest.length ? rest.concat(rowId) : [rowId].concat(rest);
  save();
  const note = `Entonces tus clases van a hablar de lo que te gusta: ${row.name_es}. Así cada frase es verdad para ti.`;
  if (n && L.hasLesson(C.index, 'my-interest', n)) { ui.startNote = note; return A.start({ dataset: { v: 'my-interest-' + n } }); }
  go('hoy', { flash: esc(note) });
}

// "¿Cómo se llama tu gata?": the question about the animal's name uses the word the learner chose for it.
function petOption(topicId) {
  const tv = user.vals[topicId] || {};
  for (const l of Object.values(C.lessons)) {
    const ps = l && l.topic === topicId && l.kind === 'lesson' && l.slots.find(x => x.id === 'pet');
    const o = ps && L.optionOf(ps, tv.pet);
    if (o) return o;
  }
  return null;
}
function askOf(slot, topicId) {
  if (slot.id === 'petname' && /tu gato o tu mascota/.test(slot.ask_es)) { const o = petOption(topicId), y = o && L.yourOf(o.es); if (y) return `¿Cómo se llama ${y}?`; }
  return slot.ask_es;
}
