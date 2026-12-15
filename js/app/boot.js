/* Boot: entering with a profile, the first screen, and window.YEApp for js/player.js. Loaded last of js/app/.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Boot ---------- */
/* Home waits only for what it shows at once (tester army, U-1: it waited for every lesson ever done and the next class
   in every topic, 40 to 85 requests in its first second): the next class, the last one, today's and the phrase to say
   to someone, 2.5 s at most. The rest is read as soon as home is drawn, two lessons at a time, and a screen that
   lists them is drawn again once they are in (lessonsIn: the day's review is made from them). A class reads what it
   needs as it starts (js/player.js); in the icon, the worker keeps every lesson of the learner's for offline use
   (js/pwa-logic.js, keepList). */
let lessonsIn = false;
function homeNeeds(plan) {
  const ids = [], last = user.classes[user.classes.length - 1];
  if (plan.n) ids.push((plan.skins.length ? mainOf(plan) : plan.fallback || '') + '-' + plan.n);
  if (last) ids.push(last.lesson);
  // a week's review just done: the lessons its phrases come from (its line and the spoken class name them)
  if (last && L.builtOf(last.lesson)) for (const r of (last.refs || []).concat(last.qs || [])) if (r && r.lesson) ids.push(r.lesson);
  if (user.say) ids.push(user.say.slice(0, user.say.lastIndexOf('.')));
  for (const c of user.classes) if (c.date === today()) ids.push(c.lesson);
  ids.push(...user.classes.map(c => c.lesson).filter(id => !L.builtOf(id)).slice(-3));   // «Lo que ya dices» (home.js, saidBlock)
  return ids.filter(id => id && id[0] !== '-' && !L.builtOf(id));
}
async function readRest(plan) {
  const want = user.classes.map(c => c.lesson).concat(plan.n ? plan.skins.concat(plan.fallback || []).map(id => id + '-' + plan.n) : []);
  const ids = [...new Set(want)].filter(id => !(id in C.lessons)), order = ids.filter(id => !L.builtOf(id)).concat(ids.filter(id => L.builtOf(id)));
  let k = 0;
  const one = async () => { while (k < order.length) { const id = order[k++]; try { await getLesson(id); } catch (e) {} } };
  // Right after home is drawn (startApp), not later: «Mi bitácora» is one tap away, and a day's page lists the phrases
  // of its class (the walk's section 51 opened one half a second after home, before a later start had read it).
  await new Promise(ok => setTimeout(ok, 0));
  await Promise.all([one(), one()]);
  lessonsIn = true;
  // Drawn again only where they show: «Mis frases», «Mi bitácora», home with «Más opciones» open (the day's review, the
  // other topics); the rest of home was read before it was drawn. A redraw replaces what the learner was on (tester army,
  // the walk's sections 28 and 53: the focus, the button that opened the share sheet), and never comes while typing.
  if (user && !typing() && (['frases', 'avance'].includes(ui.view) || (ui.view === 'hoy' && ui.more))) render(true);
  else if (user && ui.view === 'hoy') homeInvite();   // «Repaso de hoy» under the class, home left as it is (home.js)
}
const typing = () => !!document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
async function startApp(flash) {
  genRefresh();   // the learner's interest without a topic of its own: asked for, and home says what became of it
  const plan = L.planNext(user, C.cat, C.index);   // the next class too, for its title on the home screen
  let late = false;
  const needs = preload(homeNeeds(plan)).catch(() => {});
  await Promise.race([needs, new Promise(ok => setTimeout(() => { late = true; ok(); }, 2500))]);
  if (late) needs.then(() => { if (user && ui.view === 'hoy' && !typing()) render(true); });   // a slow network: home drawn whole once they are in
  readRest(plan);
  // A first class that was interrupted (a reload, the phone's back button) goes on where it stopped.
  const cur = readLocal(LKEY);
  if (!user.classes.length && cur && cur.id && !ui.resumed) { ui.resumed = true; ui.firstRun = !!cur.ni; return A.start({ dataset: { v: cur.id } }); }
  go('hoy', { flash: flash || '' });
}
// synced: for an account, the number of the profile the server has (storage.js).
function enter(stored, synced) {
  const m = L.migrate(stored);
  if (!m.profile) return startOnboarding(null, readLocal(SKEY));
  if (m.from === 'v1') return startOnboarding(m.profile, readLocal(SKEY));   // version 1: name and "about" kept, set-up to finish
  user = m.profile;
  if (!GUEST && account) writeAcct(user, synced != null ? synced : svOf(user));   // an account's profile is kept on this phone too
  else seenRaw = rawLocal(GKEY);   // the profile as this tab read it (storage.js)
  // A profile from before the learner's own words were kept: they are read again from what was written then.
  if (!user.ownV) { try { if (!user.own.length) user.own = L.ownFromAbout(user, C.cat, C.interests); } catch (e) {} user.ownV = 1; save(); }
  // One from before the topics left for later were kept: read again too (tester round 4, p5).
  if (user.ownV < 2) { try { if (!user.later.length) user.later = L.laterFromAbout(user, C.cat, C.interests, OB_TOPICS); } catch (e) {} user.ownV = 2; save(); }
  relearn();
  startApp();
}
/* ---------- An account, and what this phone has of the same learner (tester army, L-2 and L-9) ----------
   js/pwa-logic.js (pickProfile) says which profile it starts with: the account's; this phone's copy of it, which the
   account has not got yet (a save that failed, then a reload); a guest's, on the first sign-in. When the account and
   this phone each have a class the other lacks, the learner chooses: nothing is hidden without a word, nothing joined. */
function startAccount(me, guest) {
  account = me.account;
  const server = L.migrate(me.profile).profile ? me.profile : null, local = readAcct();
  const pick = window.YEPWA.pickProfile({ server, local, guest });
  if (pick.ask) return go('keep', { keep: { ask: pick.ask, server, local, guest } });
  if (pick.use === 'guest') { moveLocal = true; enter(guest, 0); if (user) save(); return; }   // it goes from this phone once the account has it
  if (pick.dropGuest) writeLocal(GKEY, null);   // its classes are all in the account's: nothing comes back after a sign-out
  if (pick.use === 'local') { enter(local.p, local.synced); if (pick.push && user) pushProfile(); return; }
  if (pick.use === 'server') return enter(server, svOf(server));
  return startOnboarding(null, readLocal(SKEY));
}
const classesLine = p => { const n = p.classes.length, last = n ? p.classes[n - 1].date : ''; return n ? `${n === 1 ? 'Una clase' : n + ' clases'}; la última, el ${esc(B.longDay(last))}.` : 'Ninguna clase todavía.'; };
views.keep = () => {
  const k = ui.keep, acct = k.ask.acct === 'local' ? k.local.p : k.server, phone = k.ask.phone === 'local' ? k.local.p : k.guest;
  return `<div class="card" id="keepCard"><h1>¿Con qué avance sigues?</h1>
    <p>${k.ask.phone === 'guest' ? 'Tu cuenta de Google ya tiene clases guardadas, y en este teléfono hiciste otras sin entrar a tu cuenta.'
      : 'Tu cuenta tiene clases que hiciste en otro teléfono, y este teléfono tiene otras que todavía no se subían a tu cuenta.'} No se pueden juntar: elige con cuáles sigues.</p>
    <div class="stack"><button class="opt" data-a="keepPick" data-v="acct"><span><b>Las de mi cuenta</b><small>${classesLine(acct)}</small></span></button>
      <button class="opt" data-a="keepPick" data-v="phone"><span><b>Las de este teléfono</b><small>${classesLine(phone)}</small></span></button></div></div>`;
};
A.keepPick = async el => {
  const k = ui.keep, phone = el.dataset.v === 'phone';
  if (!k || !(await askHere(phone ? { title: '¿Sigues con las de este teléfono?', text: 'Las clases que tiene tu cuenta se borran, y quedan las de este teléfono. No se puede deshacer.', yes: 'Sí, seguir con las de este teléfono', no: 'No, volver' }
    : { title: '¿Sigues con las de tu cuenta?', text: 'Las clases de este teléfono se borran. No se puede deshacer.', yes: 'Sí, seguir con las de mi cuenta', no: 'No, volver' }))) return;
  ui.keep = null;
  if (!phone) {   // the account's: this phone's other profile goes
    if (k.ask.phone === 'guest') writeLocal(GKEY, null);
    if (k.ask.acct === 'local') { enter(k.local.p, k.local.synced); if (user) pushProfile(); return; }
    return enter(k.server, svOf(k.server));   // a copy not sent yet goes too: the server's takes its place
  }
  const p = k.ask.phone === 'local' ? k.local.p : k.guest;
  p.sv = Math.max(svOf(k.server), k.local ? svOf(k.local.p) : 0, svOf(p));   // over the account's number: it is the account's now
  if (k.ask.phone === 'guest') moveLocal = true;   // the guest's profile goes once the account has it
  enter(p, svOf(k.server));
  if (user) save();
};
views.boot = () => '<p class="soft">Cargando…</p>';
views.error = () => (isOffline() ? offlineScreen() : `<div class="card"><h3>No pude cargar las clases</h3><p class="soft">Revisa tu conexión a internet y vuelve a intentarlo.</p><button class="btn btn-primary full" data-a="reload">Reintentar</button></div>`);   // offline: js/app/pwa.js
A.reload = () => location.reload();
async function boot() {
  if (location.protocol === 'file:') {
    $('view').innerHTML = '<div class="card"><h3>Abre la página desde el servidor</h3><p class="soft">Las clases se leen de la carpeta content/, y eso no funciona abriendo el archivo directamente. Usa python3 tests/local_server.py y entra a http://localhost:8765.</p></div>';
    return;
  }
  ui.loginError = new URLSearchParams(location.search).get('login') === 'error';
  if (location.search && !SAMPLE_WEEK) history.replaceState(null, '', location.pathname);
  // Asked with the lessons, not after them: the landing waits for it (below), so «Continuar con Google» is drawn once.
  const providers = api('/auth/providers').then(r => r.json()).then(j => { ui.google = (j.providers || []).includes('google'); }).catch(() => {});
  try { await loadContent(); } catch (e) { return go('error'); }
  if (SAMPLE_WEEK) { GUEST = true; return startSample(); }
  const local = readLocal(GKEY), hasLocal = !!L.migrate(local).profile;
  providers.then(() => { if (ui.view === 'landing' || ui.view === 'yo') render(true); });
  if (document.cookie.includes('roe_logged_in=1')) {
    let me = null, down = false;
    try { const r = await api('/api/me'); if (r.ok) me = await r.json(); else down = r.status >= 500; } catch (e) { down = true; }
    if (me && me.account) return startAccount(me, hasLocal ? local : null);
    // No connection: the account's copy on this phone, as it was left; it goes to the account when the connection comes back.
    const id = down ? readLocal(ALAST) : null, c = id ? readAcct(id) : null;
    if (c && c.a && c.a.id === id && L.migrate(c.p).profile) { account = c.a; return enter(c.p, c.synced); }
  }
  if (hasLocal) { GUEST = true; return enter(local); }
  const setup = readLocal(SKEY);
  if (setup && typeof setup.name === 'string' && setup.name.trim()) { GUEST = true; return startOnboarding(null, setup); }   // a first run left half-way
  if (preTopic()) return A.guest();   // from a topic page's start button: straight into the first run, that topic chosen
  // The landing is already on the screen as index.html's first paint (js/shell.js): its button may have been tapped
  // (A.guest, A.login), and it is drawn over in place, where the learner may have scrolled or put the focus.
  await Promise.race([providers, new Promise(ok => setTimeout(ok, 2000))]);
  if (ui.view !== 'boot') return;   // its button, tapped once the lessons were in: the first run has begun
  if (ui.loginSoon && ui.google) { location.href = '/auth/google/start'; return; }
  if (ui.startSoon || ui.loginSoon) return A.guest();
  if ($('bootMsg') && ui.view === 'boot') {
    ui.view = 'landing';
    // The first paint is this very landing (tests/shell.test.js), drawn with «Continuar con Google»: its nodes are kept,
    // so nothing is painted again (the largest paint stays the first one); where Google is not offered, its button and
    // line go (js/shell.js already hid them in the browsers that never offer it). Otherwise it is drawn over, in place.
    if (!ui.loginError && !/\bapp\b/.test(document.documentElement.getAttribute('data-boot') || '')) {
      const g = $('view').querySelector('[data-a=login]'), p = g && g.parentElement;
      if (p && (!ui.google || NO_GOOGLE)) { if (p.nextElementSibling) p.nextElementSibling.remove(); p.remove(); }
      ui.adopt = views.landing();
    }
    return render(true);
  }
  go('landing');
}

window.YEApp = { L, C, ui, A, I, views, $, esc, readLocal, writeLocal, LKEY, today, save, render, go, getLesson, preload, topic, topicLabel, topicName,
  exists, builtLesson, classTag, BUILT_TEXT, SAMPLE_WEEK,
  afterRender, askHere, Vfor, needsGate, sayEn, say, canSay, audioHas, audioPreload, audioUnlock, mayPlay, IN_APP, IOS, listen, stopListening, synth, SR, playBtn, icon, line, resolveRef, uniqueRefs, phraseByKey, classInfo, markedForReview,
  goHome, liveLine, handoffCard, tutorFlow, ritual, sayOf, sfxArm, motionOff, recordMilestone, msCard, gained, avatarPic, animalGrid, animalOffer, setAnimal, searchLinks, interestRow, relearn, gateOf, askOf, petOption, cpLine, copyText, notice: Notice,
  get user() { return user; }, boot };
