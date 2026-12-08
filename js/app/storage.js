/* Storage: the browser for a guest, the server for an account (save, pushProfile, api).
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Storage: the browser for a guest, the server for an account ---------- */
const api = (path, method, body) => fetch(path, { method: method || 'GET', credentials: 'same-origin', keepalive: method === 'PUT',
  headers: body === undefined ? { 'x-roe': '1' } : { 'x-roe': '1', 'content-type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body) });
/* Two tabs may hold the same learner (tester army, L-1: the older tab's next save erased a class finished in the other).
   A tab keeps the profile exactly as it last read or wrote it on the phone (seenRaw). Anything else there was written
   by another tab: it is read again when that tab writes (storage) and when this one is shown again (visibilitychange,
   pageshow, focus), and a save never writes over it, it joins it (js/pwa-logic.js). The number of each save (sv) is
   what the server and this phone compare for an account. */
let seenRaw = null;
const svOf = p => window.YEPWA.svOf(p);
const rawLocal = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const writeRaw = (k, v) => { const raw = JSON.stringify(v); try { localStorage.setItem(k, raw); } catch (e) {} return raw; };
/* An account keeps its profile on this phone too (tester army, L-2: a class whose save failed was gone after a reload,
   while the offline bar said «Lo que hagas se guarda en este teléfono»): {a: the account, p: the profile, synced: the
   number the server has}, one copy per account; the last account signed in starts from it with no connection. What
   the server has not got yet is sent again when the connection comes back, when the page is shown again, and every
   little while. */
const AKEY = 'roe-acct-v1-', ALAST = 'roe-acct-last';
const acctKey = id => AKEY + (id || (account && account.id) || '');
const readAcct = id => { const c = readLocal(acctKey(id)); return c && c.p && typeof c.p === 'object' && !Array.isArray(c.p) ? c : null; };
function writeAcct(p, synced) {
  if (!account || !account.id) return;
  const had = readAcct();
  seenRaw = writeRaw(acctKey(), { a: account, p, synced: synced != null ? synced : (had && had.synced) || 0 });
  writeLocal(ALAST, account.id);
}
const pending = () => { const c = !GUEST && account ? readAcct() : null; return !!c && svOf(c.p) > (c.synced || 0); };
// Where this tab's learner is kept on the phone: the guest's profile, or the account's copy.
const mineKey = () => (GUEST ? GKEY : account ? acctKey() : '');
// What another tab wrote there since this one last read or wrote it: {raw, p}, or null.
function otherTab() {
  const k = mineKey(), raw = k ? rawLocal(k) : null;
  if (raw == null || raw === seenRaw) return null;
  let v = null;
  try { v = JSON.parse(raw); } catch (e) { return null; }
  const p = GUEST ? v : v && v.p;
  return p && typeof p === 'object' && !Array.isArray(p) ? { raw, p } : null;
}
let saveTimer = null, pushing = false, pushAgain = false, retryTimer = null, retryIn = 15000, saveFailed = false;
// «No se pudo guardar», said only while the account has not got what this phone keeps (render.js draws it).
const saveWarnOn = () => saveFailed && pending();
function saveSaid() { const b = $('saveWarn'); if (b) b.classList.toggle('hidden', !saveWarnOn()); }
async function pushProfile() {
  clearTimeout(saveTimer); saveTimer = null;
  if (GUEST || !user || !account) return;
  if (pushing) { pushAgain = true; return; }   // one at a time: an older profile never arrives after a newer one
  pushing = true;
  const sent = svOf(user);
  let r = null;
  try { r = await api('/api/profile', 'PUT', user); } catch (e) {}
  pushing = false;
  const ok = !!(r && r.ok);
  if (ok) {
    const c = readAcct();
    if (c && (c.synced || 0) < sent) { c.synced = sent; const raw = writeRaw(acctKey(), c); if (svOf(c.p) === svOf(user)) seenRaw = raw; }
    if (moveLocal) { writeLocal(GKEY, null); moveLocal = false; }
    retryIn = 15000;
  }
  saveFailed = !ok;
  saveSaid();
  if (pushAgain || (ok && pending())) { pushAgain = false; return pushProfile(); }
  // No connection, or the server could not answer: again in a while (15 s, then up to 5 min), and as soon as the
  // connection comes back or the page is shown again; too many saves of this account in a minute (backend/app.py,
  // PROFILE_PER_MINUTE): a minute later. Refused (signed out elsewhere, too large): the copy waits here.
  clearTimeout(retryTimer);
  if (!ok && r && r.status === 429) retryTimer = setTimeout(pushProfile, Math.max(retryIn, 60000));
  else if (!ok && (!r || r.status >= 500)) { retryTimer = setTimeout(pushProfile, retryIn); retryIn = Math.min(retryIn * 2, 300000); }
}
function save() {
  if (!user) return;
  window.YER.fit(user);   // js/review.js: L.fitProfile, then what twelve weeks add
  const there = otherTab();
  if (there) window.YEPWA.mergeProfile(user, there.p);   // another tab saved in the same instant: both are kept
  user.sv = Math.max(svOf(user), there ? svOf(there.p) : 0) + 1;
  if (GUEST) { seenRaw = writeRaw(GKEY, user); return; }
  writeAcct(user);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(pushProfile, 400);
}
/* The profile another tab saved, read again, and the screen drawn again from it; a class and its end go on with their
   own steps (they save into it). A class this tab has and that one lacks (both wrote at the same moment, and the phone
   kept the other's) is put back and written again: a class is never lost. */
function takeNewer(there) {
  const m = L.migrate(there.p);
  if (!m.profile || m.from !== 'v2') return;
  const mine = user;
  user = m.profile; seenRaw = there.raw;
  if (mine && window.YEPWA.addClasses(user, mine)) save();
  relearn();
  if (['lesson', 'class', 'onb', 'boot', 'gate', 'keep'].includes(ui.view)) return;
  if (!dayCheck()) render(true);
}
/* Home drawn on another day said yesterday's date, its stamp and «Ya hiciste una clase hoy» the next morning (tester
   army, B-5): a screen drawn on another day is drawn again, home from its top. */
function dayCheck() {
  if (!user || !ui.drawnOn || ui.drawnOn === today()) return false;
  if (ui.view === 'hoy') { go('hoy'); return true; }
  if (['frases', 'avance', 'yo'].includes(ui.view)) { render(true); return true; }
  return false;
}
function pageBack() {
  if (!user || ui.view === 'keep') return;
  const there = otherTab();
  if (there) takeNewer(there);
  else dayCheck();
  if (!GUEST && pending() && !pushing) pushProfile();
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return pageBack();
  if (saveTimer || (pending() && !pushing)) pushProfile();   // leaving: what is not sent goes now (keepalive)
});
window.addEventListener('pageshow', pageBack);
// The icon brought to the front by a tap on the daily reminder (sw.js, notificationclick) may fire neither pageshow nor
// visibilitychange: focus, and the worker's own word (tester army, A-4).
window.addEventListener('focus', pageBack);
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'shown') pageBack(); });
window.addEventListener('storage', e => { if (!e.key || e.key === GKEY || (account && e.key === acctKey())) pageBack(); });
window.addEventListener('online', () => { if (pending() && !pushing) pushProfile(); });
setInterval(() => { if (!document.hidden) dayCheck(); }, 60000);
/* Everything of the learner on this phone (the profile, an account's copy, a class half-way, a first run left half-way),
   for «Borrar mi perfil de este teléfono» and «Borrar mi cuenta y todos mis datos»: nothing comes back after it
   (tester army, L-9). */
function forgetHere() {
  for (const k of [GKEY, LKEY, SKEY, ALAST, 'ye-gid', 'ye-bitacora']) writeLocal(k, null);   // ye-gid: generated.js, ye-bitacora: album.js
  if (account) writeLocal(acctKey(), null);
}
