/* Boot: entering with a profile, the first screen, and window.YEApp for js/player.js. Loaded last of js/app/.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Boot ---------- */
/* Home waits only for what it shows at once (tester army, U-1: it waited for every lesson ever done and the next class
   in every topic, 40 to 85 requests in its first second): the next class, the last one, today's and the phrase to say
   to someone, 2.5 s at most. The rest is read a moment after home is drawn, two lessons at a time, and a screen that
   lists them is drawn again once they are in (lessonsIn: the day's review is made from them). A class reads what it
   needs as it starts (js/player.js); in the icon, the worker keeps every lesson of the learner's for offline use
   (js/pwa-logic.js, keepList). */
let lessonsIn = false;
function homeNeeds(plan) {
  const ids = [], last = user.classes[user.classes.length - 1];
  if (plan.n) ids.push((plan.skins.length ? mainOf(plan) : plan.fallback || '') + '-' + plan.n);
  if (last) ids.push(last.lesson);
  if (user.say) ids.push(user.say.slice(0, user.say.lastIndexOf('.')));
  for (const c of user.classes) if (c.date === today()) ids.push(c.lesson);
  return ids.filter(id => id && id[0] !== '-' && !L.builtOf(id));
}
async function readRest(plan) {
  const want = user.classes.map(c => c.lesson).concat(plan.n ? plan.skins.concat(plan.fallback || []).map(id => id + '-' + plan.n) : []);
  const ids = [...new Set(want)].filter(id => !(id in C.lessons)), order = ids.filter(id => !L.builtOf(id)).concat(ids.filter(id => L.builtOf(id)));
  let k = 0;
  const one = async () => { while (k < order.length) { const id = order[k++]; try { await getLesson(id); } catch (e) {} } };
  await new Promise(ok => setTimeout(ok, 800));
  await Promise.all([one(), one()]);
  lessonsIn = true;
  const typing = document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
  if (user && !typing && ['hoy', 'frases', 'avance'].includes(ui.view)) render(true);
}
async function startApp(flash) {
  genRefresh();   // the learner's interest without a topic of its own: asked for, and home says what became of it
  const plan = L.planNext(user, C.cat, C.index);   // the next class too, for its title on the home screen
  try { await Promise.race([preload(homeNeeds(plan)), new Promise(ok => setTimeout(ok, 2500))]); } catch (e) {}
  readRest(plan);
  // A first class that was interrupted (a reload, the phone's back button) goes on where it stopped.
  const cur = readLocal(LKEY);
  if (!user.classes.length && cur && cur.id && !ui.resumed) { ui.resumed = true; ui.firstRun = !!cur.ni; return A.start({ dataset: { v: cur.id } }); }
  go('hoy', { flash: flash || '' });
}
function enter(stored) {
  const m = L.migrate(stored);
  if (!m.profile) return startOnboarding(null, readLocal(SKEY));
  if (m.from === 'v1') return startOnboarding(m.profile, readLocal(SKEY));   // version 1: name and "about" kept, set-up to finish
  user = m.profile;
  // A profile from before the learner's own words were kept: they are read again from what was written then.
  if (!user.ownV) { try { if (!user.own.length) user.own = L.ownFromAbout(user, C.cat, C.interests); } catch (e) {} user.ownV = 1; save(); }
  // One from before the topics left for later were kept: read again too (tester round 4, p5).
  if (user.ownV < 2) { try { if (!user.later.length) user.later = L.laterFromAbout(user, C.cat, C.interests, OB_TOPICS); } catch (e) {} user.ownV = 2; save(); }
  relearn();
  startApp();
}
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
  try { await loadContent(); } catch (e) { return go('error'); }
  if (SAMPLE_WEEK) { GUEST = true; return startSample(); }
  const local = readLocal(GKEY), hasLocal = !!L.migrate(local).profile;
  api('/auth/providers').then(r => r.json()).then(j => { ui.google = (j.providers || []).includes('google'); if (ui.view === 'landing' || ui.view === 'yo') render(true); }).catch(() => {});
  if (document.cookie.includes('roe_logged_in=1')) {
    try {
      const r = await api('/api/me');
      if (r.ok) {
        const me = await r.json();
        account = me.account;
        if (L.migrate(me.profile).profile) return enter(me.profile);
        if (hasLocal) {   // first sign-in after using the site as a guest: keep what the learner already did
          moveLocal = true;
          enter(local);
          if (user) save();
          return;
        }
        return startOnboarding(null, readLocal(SKEY));
      }
    } catch (e) {}
  }
  if (hasLocal) { GUEST = true; return enter(local); }
  const setup = readLocal(SKEY);
  if (setup && typeof setup.name === 'string' && setup.name.trim()) { GUEST = true; return startOnboarding(null, setup); }   // a first run left half-way
  if (preTopic()) return A.guest();   // from a topic page's start button: straight into the first run, that topic chosen
  go('landing');
}

window.YEApp = { L, C, ui, A, I, views, $, esc, readLocal, writeLocal, LKEY, today, save, render, go, getLesson, preload, topic, topicLabel, topicName,
  exists, builtLesson, classTag, BUILT_TEXT, SAMPLE_WEEK,
  afterRender, askHere, Vfor, needsGate, sayEn, say, canSay, audioHas, audioPreload, audioUnlock, mayPlay, IN_APP, IOS, listen, stopListening, synth, SR, playBtn, icon, line, resolveRef, uniqueRefs, phraseByKey, classInfo, markedForReview,
  goHome, handoffCard, tutorFlow, ritual, sayOf, sfxArm, motionOff, recordMilestone, msCard, gained, avatarPic, animalGrid, animalOffer, setAnimal, searchLinks, interestRow, relearn, gateOf, askOf, petOption, cpLine, copyText, notice: Notice,
  get user() { return user; }, boot };
