/* Storage: the browser for a guest, the server for an account (save, pushProfile, api).
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Storage: the browser for a guest, the server for an account ---------- */
const api = (path, method, body) => fetch(path, { method: method || 'GET', credentials: 'same-origin', keepalive: method === 'PUT',
  headers: body === undefined ? { 'x-roe': '1' } : { 'x-roe': '1', 'content-type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body) });
let saveTimer = null;
async function pushProfile() {
  saveTimer = null;
  let ok = false, busy = false;
  try { const r = await api('/api/profile', 'PUT', user); ok = r.ok; busy = r.status === 429; } catch (e) {}
  // Too many saves of this account in a minute (backend/app.py, PROFILE_PER_MINUTE): sent again a minute later.
  if (busy && !saveTimer) saveTimer = setTimeout(pushProfile, 60000);
  if (ok && moveLocal) { writeLocal(GKEY, null); moveLocal = false; }
  const b = $('saveWarn'); if (b) b.classList.toggle('hidden', ok);
}
function save() {
  if (!user) return;
  window.YER.fit(user);   // js/review.js: L.fitProfile, then what twelve weeks add
  if (GUEST) { writeLocal(GKEY, user); return; }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(pushProfile, 400);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && saveTimer) { clearTimeout(saveTimer); pushProfile(); } });
