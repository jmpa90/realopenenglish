/* Milestones (plan, section 8).
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Milestones (plan, section 8) ---------- */
function recordMilestone(id, where) {
  if (user.ms[id]) return false;
  user.ms[id] = { d: today(), at: Date.now() };   // at: so one noted after a class, its day, counts for the next (js/bitacora.js)
  if (where) user.ms[id].w = L.cleanValue(where, 80);
  gained('milestone', id);
  save();
  return true;
}
// A moment just recorded: its note can be written now and is kept as it is typed, so nothing is lost on a reload.
const msCard = id => {
  const m = L.MILESTONES.find(x => x.id === id), got = user.ms[id], editing = !got.w || ui.msEdit === id;
  return `<div class="card quiet" id="msCard"><p class="small soft">Anotado en tu bitácora · ${L.niceDay(got.d)}</p><p><b>${esc(m.name)}</b></p>
      ${editing ? `<p class="small">¿Dónde fue? Si quieres, cuéntalo para acordarte después.</p>
        <input class="field" id="msWhere" data-i="msWhere" data-v="${id}" aria-label="Dónde fue (opcional)" maxlength="80" placeholder="Por ejemplo: en una canción en la radio" value="${esc(got.w || '')}">
        <div class="row" style="margin-top:.5rem">${SR ? `<button class="btn btn-ghost btn-sm" data-a="msDictate" aria-label="Dictar">${icon('mic')}</button>` : ''}<button class="btn btn-ghost btn-sm grow" data-a="msWhere" data-v="${id}">Guardar</button></div>`
      : `<p>${esc(got.w)}</p><p class="small" id="msSaved">Guardado ✓</p>`}
      <div class="ms-stamp">${specialEl(x => x.ms === id, { land: ui.msJust === id })}</div>
      <p><button class="link small" data-a="msUndo" data-v="${id}">Lo toqué sin querer: deshacer</button></p></div>`;
};
A.ms = el => { recordMilestone(el.dataset.v); ui.msJust = el.dataset.v; ui.msEdit = el.dataset.v; ui.msMore = false; render(true); };
A.msMore = () => { ui.msMore = !ui.msMore; render(true); };
// A moment taken back: «Lo toqué sin querer: deshacer» right after it was noted, or «Sí, quitarlo» after «Quitar» asked.
A.msUndo = el => { delete user.ms[el.dataset.v]; if (ui.msJust === el.dataset.v) ui.msJust = null; save(); render(true); };
function msNote(id, value) {
  const m = user.ms[id];
  if (!m) return;
  const v = L.cleanValue(value || '', 80);
  if (v) m.w = v; else delete m.w;
  save();
}
I.msWhere = el => { msNote(el.dataset.v, el.value); ui.msEdit = el.dataset.v; };
A.msWhere = el => { const f = $('msWhere'); if (f) msNote(el.dataset.v, f.value); ui.msEdit = null; render(true); };
A.msDictate = () => listen('es-CL', t => { const f = $('msWhere'); if (f) { f.value = t; msNote(f.dataset.v, t); ui.msEdit = f.dataset.v; } }, () => {});
