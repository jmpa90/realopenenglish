/* The installable app (docs/pwa.md): the service worker and its quiet updates, the lessons kept for offline use,
   the one-time install card, the progress carried into the iPhone app, the daily reminder and the offline states.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope.
   The logic without the DOM is js/pwa-logic.js (window.YEPWA, tests/pwa.test.js). Everything here is added to the
   screens of other files after they are drawn (afterRender), so those files do not change. */
'use strict';
const PW = window.YEPWA;
const PWA_KEY = 'ye-install';   // 'no' once the install card was dismissed, 'done' once installed (this device)
const PUSH_KEY = 'ye-push';     // {at, offset}: this device has the daily reminder on
const pwa = { reg: null, waiting: false, prompt: null, push: null, busy: false, msg: '', at: '', change: false, kept: '', touched: false,
  controlled: !!(navigator.serviceWorker && navigator.serviceWorker.controller), focus: '', paste: false, offline: null };
const pwaMode = () => PW.installMode({ standalone: standalone(), inApp: IN_APP, ios: IOS, prompt: !!pwa.prompt, ua: navigator.userAgent || '' });
const isOffline = () => navigator.onLine === false || pwa.netDown === true;

/* ---------- The look of what this file adds (the page's tokens, direction D) ---------- */
(() => {
  const st = document.createElement('style');
  st.textContent = `
  .offline-bar { display: flex; flex-wrap: wrap; align-items: center; gap: .25rem .75rem; margin: .5rem 0 0; padding: .55rem 1rem; border-radius: 1rem;
    background: var(--sun-soft); border: 2px solid var(--sun-line); font-size: var(--t-min); }
  .offline-bar .link { min-height: var(--tap); }
  #installCard ol, #offlineView ul { padding-left: 1.4rem; margin: .5rem 0 1rem; }
  #installCard li, #offlineView li { margin: .35rem 0; }
  #installCard .ios-pic { display: block; width: 100%; max-width: 20rem; height: auto; margin: .25rem 0 .75rem; }
  #installCard .row, #pushBox .row { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
  #pushBox { margin-top: 1rem; padding-top: 1rem; border-top: 2px solid var(--rule); }
  #pushBox input[type=time] { min-height: var(--tap); padding: .3rem .6rem; border: 2px solid var(--edge); border-radius: .8rem; background: var(--sheet); font-size: var(--t-body); }
  #pasteBox textarea { width: 100%; min-height: 6rem; border: 2px solid var(--edge); border-radius: .8rem; padding: .5rem; }
  .ok-line { color: var(--green); font-weight: 600; }
  #carriedCard .carry-icon { display: block; width: 4rem; height: 4rem; border-radius: 1rem; margin: .2rem 0 .8rem; }
  /* the copy left behind on a very short screen (under 24rem: B's sizes with «Muy grande»): its two ways follow its words
     instead of staying over them, which they would cover (as the end of a class, index.html) */
  @container (max-width: calc((24rem - 100svh) * 1000)) { #carriedCard .fwd { position: static; } }`;
  document.head.appendChild(st);
})();

/* ---------- The service worker: registration, quiet updates, lessons kept ---------- */
// A new version waits until nothing is going on: never in a class or its end. Before the first tap it takes over at
// once (the page reloads as it opens); later only while the page is in the background, on a quiet screen.
// Half-done on a quiet screen: the day's review on «Hoy» once begun, a postcard waiting to be pinned.
const pwaBusy = () => ui.view === 'hoy' && (!!$('pin') || !!(ui.rc && ui.rc.day === today() && (ui.rc.i > 0 || ui.rc.shown) && ui.rc.i < ui.rc.items.length));
function pwaApply() {
  const w = pwa.reg && pwa.reg.waiting;
  if (!w || !pwa.controlled || !PW.quiet(ui.view) || pwaBusy()) return;
  if (pwa.touched && !document.hidden) return;
  pwa.reloading = true; pwa.since = false;   // since: a tap or a key after the update was asked for
  w.postMessage({ type: 'skipWaiting' });
}
// The new version has the page: it reloads now if the moment is still quiet, else at the next one (PW.reloadNow).
function pwaReload() {
  if (pwa.due && PW.reloadNow({ view: ui.view, busy: pwaBusy(), hidden: document.hidden, touched: pwa.since })) location.reload();
}
function pwaWatch(reg) {
  pwa.reg = reg;
  const found = () => { if (reg.waiting) { pwa.waiting = true; pwaApply(); } };
  // A new version installing when the page begins to watch (found as the page loaded) is followed too: its
  // 'updatefound' came before this listener, and the page would wait for the next one.
  const track = w => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') found(); }); };
  found();
  track(reg.installing);
  reg.addEventListener('updatefound', () => track(reg.installing));
  navigator.serviceWorker.ready.then(() => pwaKeep()).catch(() => {});
}
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // The first worker of this phone takes the page without a reload; a new version reloads only a quiet page, and
    // looks again at whether it still is (tester round 4, p8).
    if (pwa.controlled && pwa.reloading) { pwa.due = true; pwaReload(); }
    pwa.controlled = true;
  });
  const reg = () => navigator.serviceWorker.register('/sw.js').then(pwaWatch).catch(() => {});
  if (document.readyState === 'complete') reg(); else window.addEventListener('load', reg);
}
['pointerdown', 'keydown'].forEach(t => document.addEventListener(t, () => { pwa.touched = true; pwa.since = true; }, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (pwa.due) pwaReload(); else pwaApply(); } });

// The lesson's file, as js/app/content.js reads it.
const lessonPath = id => { const t = L.topicById(C.cat, L.lessonParts(id).topic); return '/' + (t && t.generated ? t.path : 'content/lessons/') + id + '.json'; };
// The worker keeps the lessons the learner is on and the next ones, with the sound of the current and next class.
function pwaKeep() {
  const sw = pwa.reg && pwa.reg.active;
  if (!sw || !user || !C.cat || !C.index || SAMPLE_WEEK) return;
  let list;
  try { const cur = readLocal(LKEY); list = PW.keepList(L, user, C.cat, C.index, cur && cur.id, lessonPath); } catch (e) { return; }
  audioReady.then(() => {
    const man = audioFiles.man, idx = man ? list.audio.filter(id => man.idx.includes(id)) : [];
    const msg = { type: 'keep', lessons: list.lessons, audio: { dir: '/' + AUDIO_DIR, fmt: audioFiles.fmt, idx },
      saveData: !!(navigator.connection && navigator.connection.saveData) };
    const sig = JSON.stringify(msg);
    if (sig === pwa.kept) return;
    pwa.kept = sig;
    try { sw.postMessage(msg); } catch (e) {}
  });
}
afterRender.push(() => { if (['hoy', 'lesson', 'class'].includes(ui.view)) pwaKeep(); });

/* ---------- Offline: a line while there is no connection, and a screen of what still works ---------- */
function pwaOfflineBar() {
  let bar = $('offlineBar');
  if (!isOffline()) { if (bar) bar.remove(); return; }
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'offlineBar'; bar.className = 'offline-bar'; bar.setAttribute('role', 'status');
    $('view').before(bar);   // under the header: from 768 px the tabs sit fixed in the top bar
  }
  const more = user && !['offline', 'lesson', 'onb'].includes(ui.view) ? ' <button class="link small" data-a="offlineWhat">Qué puedo hacer</button>' : '';
  bar.innerHTML = `<span>Estás sin conexión. ${user ? 'Lo que hagas se guarda en este teléfono.' : 'Lo que ya está guardado sigue funcionando.'}</span>${more}`;
}
window.addEventListener('offline', () => { pwaOfflineBar(); if (ui.view === 'offline') pwaOfflineCheck(); });
// The worker says when the network stopped or started answering (sw.js, "net").
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type !== 'net' || pwa.netDown === !d.up) return;
  pwa.netDown = !d.up;
  pwaOfflineBar();
  if (d.up && ui.view === 'offline') render(true);
});
window.addEventListener('online', () => {
  pwaOfflineBar();
  if (ui.view === 'error' || (ui.view === 'offline' && !user)) location.reload();
  else if (ui.view === 'offline') render(true);
});
afterRender.push(pwaOfflineBar);
/* A browser that refuses this site's storage keeps nothing: after a reload everything was gone, without a word (tester
   army, L-10). One line says so, and what to change, on every screen but a class and its end. */
afterRender.push(() => {
  let bar = $('storeBar');
  if (STORE_OK || ['lesson', 'class'].includes(ui.view)) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('p'); bar.id = 'storeBar'; bar.className = 'offline-bar'; $('view').before(bar); }
  bar.textContent = 'Este navegador no está guardando tu avance: si cierras la página, se pierde. Para que se guarde, permite las cookies en los ajustes del navegador.';
});
A.offlineWhat = () => { pwa.back = ui.view; go('offline'); pwaOfflineCheck(); };
A.offlineBack = () => (user ? go(PW.quiet(pwa.back) && pwa.back !== 'offline' ? pwa.back || 'hoy' : 'hoy') : location.reload());
// Which of the next classes are on the phone: asked to the worker's caches, then the screen is drawn again.
async function pwaOfflineCheck() {
  if (!user || !C.cat || !C.index || !window.caches) return;
  const plan = L.planNext(user, C.cat, C.index), cur = readLocal(LKEY);
  const ids = [];
  if (cur && cur.id) ids.push(cur.id);
  if (plan.n) ids.push((plan.main || plan.skins[0] || plan.fallback) + '-' + plan.n);
  const out = [];
  for (const id of [...new Set(ids)]) {
    if (L.builtOf(id)) { out.push({ id, ok: true }); continue; }
    let ok = !!C.lessons[id];
    try { ok = ok || !!(await caches.match(lessonPath(id))); } catch (e) {}
    out.push({ id, ok });
  }
  if (plan.b) out.push({ id: plan.id, ok: true });   // Tu repaso and Tu minuto are built from phrases already here
  pwa.offline = out;
  if (ui.view === 'offline') render(true);
}
// What still works without a connection (and, with no profile yet, why nothing does).
function offlineScreen() {
  if (!user) return `<div class="card" id="offlineView"><h1>Estás sin conexión</h1>
      <p>No pude abrir las clases porque no hay internet en este momento.</p>
      <p class="soft">Cuando entres una vez con internet, Ya Entendí queda guardada en tu teléfono: tu clase de hoy, la siguiente y tus frases funcionan también sin conexión.</p>
      <p class="small soft">La página se abre sola cuando vuelva la conexión.</p>
      <button class="btn btn-primary full" data-a="reload">Reintentar</button></div>`;
  const classes = (pwa.offline || []).map(x => {
    const l = C.lessons[x.id], b = L.builtOf(x.id), name = b ? BUILT_TEXT[b.b][0] : l ? l.title_es : '';
    return name ? `<li>${esc(name)}: ${x.ok ? '<span class="ok-line">lista sin internet</span>' : 'necesita conexión'}</li>` : '';
  }).join('');
  return `<h1>Estás sin conexión</h1>
    <div class="card" id="offlineView"><h3>Sin internet puedes</h3>
      <ul><li>Seguir tu clase y hacer la próxima, si ya está guardada en este teléfono.</li>
        <li>Repasar y escuchar «Mis frases».</li>
        <li>Anotar tu inglés de hoy: queda guardado aquí.</li></ul>
      ${classes ? `<p class="small soft"><b>Tus próximas clases</b></p><ul>${classes}</ul>` : ''}</div>
    <div class="card"><h3>Necesita conexión</h3>
      <ul><li>Las clases que todavía no se han guardado en el teléfono.</li>
        <li>${GUEST ? 'Los videos de YouTube y el profesor de ChatGPT.' : 'Guardar tu avance en tu cuenta, los videos de YouTube y el profesor de ChatGPT.'}</li></ul>
      <p class="small soft">Cuando vuelva la conexión, todo sigue igual, sin hacer nada.</p></div>
    <button class="btn btn-primary full" data-a="offlineBack">Volver</button>`;
}
views.offline = offlineScreen;

/* ---------- The install card: once, after the first finished class ---------- */
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pwa.prompt = e; if (ui.view === 'hoy') render(true); });
window.addEventListener('appinstalled', () => { writeLocal(PWA_KEY, 'done'); pwa.prompt = null; pwa.justInstalled = true; if (ui.view === 'hoy') render(true); });
// The iPhone's Share button and the line «Agregar a inicio» of its menu (Lucide's share and square-plus, ISC).
const IOS_PIC = `<svg class="ios-pic" viewBox="0 0 320 132" aria-hidden="true" focusable="false">
  <rect x="1" y="1" width="318" height="130" rx="18" fill="#fff" stroke="#e6e0d8" stroke-width="2"/>
  <rect x="14" y="14" width="292" height="48" rx="12" fill="#eef3ff"/>
  <g transform="translate(26 26)" fill="none" stroke="#1f2d5c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12h8"/><path d="M12 8v8"/></g>
  <text x="60" y="44" font-family="Lexend, system-ui, sans-serif" font-size="17" font-weight="600" fill="#1f2d5c">Agregar a inicio</text>
  <path d="M250 38h30m-8-7 8 7-8 7" fill="none" stroke="#3e63dd" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" transform="rotate(180 265 38)"/>
  <rect x="14" y="76" width="292" height="42" rx="12" fill="#fbfaf8"/>
  <g fill="none" stroke="#80838d" stroke-width="2" stroke-linecap="round"><path d="m40 97-6-6 6-6"/><path d="m64 85 6 6-6 6"/><path d="M230 90h14v14h-14z"/><path d="M262 90h14v14h-14z"/></g>
  <circle cx="160" cy="97" r="17" fill="#ffc53d"/>
  <g transform="translate(148 84)" fill="none" stroke="#1f2d5c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v13"/><path d="m16 6-4-4-4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/></g>
</svg>`;
const SHARE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2v13"/><path d="m16 6-4-4-4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/></svg>';
/* The card names the device it is on, and compares the icon with WhatsApp's only on a phone (tester army, X-10: a
   computer and an iPad were told «tu teléfono… como el de WhatsApp»): where, what it gives, where to open it. */
const INSTALL_ON = {
  phone: ['tu teléfono', 'Te queda un ícono en la pantalla, como el de WhatsApp: lo tocas y llegas directo a tu clase.', 'Ábrela desde tu pantalla de inicio.'],
  ipad: ['tu iPad', 'Te queda un ícono en la pantalla: lo tocas y llegas directo a tu clase.', 'Ábrela desde tu pantalla de inicio.'],
  tablet: ['tu tablet', 'Te queda un ícono en la pantalla: lo tocas y llegas directo a tu clase.', 'Ábrela desde tu pantalla de inicio.'],
  computer: ['tu computador', 'Te queda un ícono en el computador: lo abres y llegas directo a tu clase.', 'Ábrela desde su ícono.']
};
function installCard() {
  const [where, gives, openIt] = INSTALL_ON[PW.deviceKind(navigator.userAgent, navigator.maxTouchPoints)];
  if (pwa.justInstalled) return `<div class="card quiet" id="installCard"><h2>Lista</h2><p>Ya Entendí está en ${where}. ${openIt}</p></div>`;
  const mode = pwaMode();
  const days = new Set(user.classes.map(c => c.date)).size;
  if (!pwa.ask && !PW.offerInstall({ days, dismissed: !!readLocal(PWA_KEY), mode })) return '';
  if (mode === 'installed' || mode === 'none') return '';
  const app = IOS ? 'Safari' : 'Chrome';
  const later = '<p><button class="link" data-a="installNo">Ahora no</button></p>';
  // Plain words: what it gives, compared with something the learner already has on the phone.
  const head = `<h2>Instálala en ${where}</h2><p class="soft">${gives}</p>`;
  /* Compact until the learner asks for the steps (tester round 4, p3: open, it was over three screens at B's size, every
     morning until «Ahora no»): what it gives, «Ver cómo» and «Ahora no». first: where «Ver cómo» puts the focus. */
  const steps = (html, first) => (pwa.how ? html : `<p><button class="btn btn-ghost btn-sm" data-a="installSteps" data-v="${first}">Ver cómo</button></p>`);
  /* Inside WhatsApp's, Instagram's or Facebook's browser nothing installs, and what was done here stays here. In an
     order that works, because one clipboard holds one thing: the link to Safari (or Chrome), where the icon is
     added; then, back here, the progress; then the icon, which pastes it (the two learners, 5 Dec 2026). */
  if (mode === 'in-app') {
    const carry = GUEST && user.classes.length;
    const add = IOS ? `toca Compartir ${SHARE_ICON} (si no lo ves, toca primero «···») y elige «Agregar a inicio»` : 'toca el menú ⋮ y elige «Instalar aplicación»';
    /* Where the address goes in: Safari has its bar at the bottom on an iPhone since iOS 15 (at the top on an iPad, and
       for whoever moved it), Chrome on Android at the top (tester round 3, m5: «pega el enlace arriba» sent an iPhone
       learner to the wrong end of the screen). */
    const bar = !IOS || /iPad/.test(navigator.userAgent) || !/iPhone|iPod/.test(navigator.userAgent) ? 'arriba' : 'abajo, o arriba en algunos iPhone';
    return `<div class="card" id="installCard">${head}${steps(`
      <ol id="installSteps" tabindex="-1"><li>Toca «Copiar el enlace» y abre ${app}. Toca la barra de la dirección (${bar}), pega el enlace y ábrelo. Ahí, ${add}. No abras el ícono todavía.
          <p><button class="btn btn-ghost btn-sm" data-a="installLink">${pwa.copied ? 'Enlace copiado ✓' : 'Copiar el enlace'}</button></p></li>
        ${carry ? `<li>Vuelve aquí, a este mismo enlace, y toca «Copiar mi avance».
          <p><button class="btn btn-ghost btn-sm" data-a="installCopy">${pwa.packed ? 'Avance copiado ✓' : 'Copiar mi avance'}</button></p></li>
        <li>Abre el ícono nuevo, «Ya Entendí», y toca «Pegar mi avance»: tus clases siguen ahí, donde quedaron.</li>` : '<li>Abre el ícono nuevo, «Ya Entendí».</li>'}</ol>`, '#installSteps')}${later}</div>`;
  }
  if (mode === 'ios' || mode === 'iosOther') {
    const where = mode === 'iosOther' ? 'arriba, junto a la dirección' : /iPad/.test(navigator.userAgent) || !/iPhone|iPod/.test(navigator.userAgent) ? 'arriba' : 'abajo, en la barra de Safari';
    const carry = GUEST && user.classes.length ? `<p class="small soft">El ícono empieza aparte de ${mode === 'iosOther' ? 'este navegador' : 'Safari'}: copia tu avance antes, y al abrirlo lo pegas. Así tus clases siguen donde quedaron.</p>
      <p><button class="btn btn-ghost btn-sm" data-a="installCopy">${pwa.packed ? 'Avance copiado ✓' : 'Copiar mi avance'}</button></p>` : '';
    return `<div class="card" id="installCard">${head}${steps(`${IOS_PIC}
      <ol id="installSteps" tabindex="-1">${carry ? '<li>Toca «Copiar mi avance» (abajo).</li>' : ''}
        <li>Toca el botón Compartir ${SHARE_ICON} (${where}). Si no lo ves, toca primero «···».</li>
        <li>Elige «Agregar a inicio». Si no lo ves, desliza la lista hacia arriba.</li>
        <li>Toca «Agregar».${carry ? ' Después toca el ícono nuevo, «Ya Entendí», y ahí toca «Pegar mi avance».' : ''}</li></ol>${carry}`, '#installSteps')}${later}</div>`;
  }
  if (mode === 'prompt') return `<div class="card" id="installCard">${head}
      <p><button class="btn btn-ghost full" data-a="installGo">Instalar Ya Entendí</button></p>${later}</div>`;
  return `<div class="card" id="installCard">${head}${steps(`
      <ol id="installSteps" tabindex="-1"><li>Toca el menú ⋮ de tu navegador (arriba a la derecha).</li><li>Elige «Instalar aplicación» o «Agregar a la pantalla principal».</li></ol>`, '#installSteps')}${later}</div>`;
}
// After today's page, under the frame its class's stamp goes in, never between the class and the frame (tester round 4, p3).
afterRender.push(() => {
  if (ui.view !== 'hoy' || !user || $('installCard') || carriedAway()) return;   // carriedAway: below, the icon is there already
  const html = installCard();
  if (!html) return;
  const after = $('todayPage') || $('classCard');
  if (after) after.insertAdjacentHTML('afterend', html); else $('view').insertAdjacentHTML('beforeend', html);
  pwaRefocus();
});
A.installSteps = el => { pwa.how = true; pwa.focus = el.dataset.v; render(true); };
// pwa.focus: the action of the control to focus, or '#id' of an element.
function pwaRefocus() {
  if (!pwa.focus) return;
  const el = pwa.focus[0] === '#' ? document.querySelector('#view ' + pwa.focus) : document.querySelector(`#view [data-a="${pwa.focus}"]`);
  pwa.focus = '';
  if (el) try { el.focus({ preventScroll: true }); } catch (e) {}
}
/* «Ahora no» right after «Copiar mi avance» on this page, never left since: she is not carrying it now, and this copy is
   not told it was carried (the copy left behind, below). */
A.installNo = () => {
  writeLocal(PWA_KEY, 'no'); pwa.ask = false;
  if (pwa.carriedNow && user && user.carried) { user.carried = null; pwa.carriedNow = false; save(); }
  render(true);
};
// One clipboard holds one thing: copying the link undoes the progress copied before, and the other way round.
A.installLink = () => { copyText(location.origin + '/'); pwa.copied = true; pwa.packed = false; pwa.focus = 'installLink'; render(true); };
/* The progress copied for the icon. The copy that stays here keeps the day it was carried (user.carried; js/logic.js,
   newProfile), and the one that goes never does: the next time this page opens, home says where the classes are now
   (carriedPage, below). */
A.installCopy = () => {
  copyText(PW.packProfile(Object.assign({}, user, { carried: null })));
  pwa.packed = true; pwa.copied = false; pwa.focus = 'installCopy';
  if (GUEST && !standalone()) { user.carried = { d: today(), n: user.classes.length }; pwa.carriedNow = true; save(); }
  render(true);
};
/* «Sobre mí»: a guest's progress lives only in this browser («Mi cuenta» says so). Where an icon on the home screen
   would start apart (WhatsApp's, Instagram's or Facebook's browser; Safari on an iPhone), the progress is one tap
   from being carried: copied here, pasted in the icon («Pegar mi avance» on its first screen). */
afterRender.push(() => {
  if (ui.view !== 'yo' || !user || !GUEST || standalone() || !(IN_APP || IOS) || $('carryBox')) return;
  const note = $('guestNote');
  if (!note) return;
  // Once carried, it says so here for good, with the day: «Avance copiado ✓» lasted only while the page was open.
  const c = carriedAt();
  const said = c ? `<p class="small" id="carriedLine">${esc(B.cap(dayWords(c.d)))} copiaste tu avance para el ícono «Ya Entendí».${c.here
    ? ' Después elegiste seguir aquí también: lo que haces aquí no llega al ícono. Para llevarlo, copia tu avance de nuevo y pégalo en el ícono.'
    : ` Tus clases siguen en el ícono: ábrelo desde la pantalla de inicio de ${devWord()}.`}</p>` : '';
  const carry = user.classes.length ? `<p class="small soft">Para seguir tus clases en el ícono de tu pantalla: toca «Copiar mi avance» aquí y, al abrir el ícono, «Pegar mi avance».</p>
      <p><button class="btn btn-ghost btn-sm" data-a="installCopy">${pwa.packed ? 'Avance copiado ✓' : 'Copiar mi avance'}</button></p>` : '';
  // Inside WhatsApp's browser, once the install card was put away («Ahora no»), its steps were nowhere (tester army, A-24).
  const how = IN_APP && !c ? `<p class="small soft">¿Quieres Ya Entendí como un ícono en la pantalla de inicio de ${devWord()}?</p>
      <p><button class="btn btn-ghost btn-sm" data-a="iconHow">Cómo tener el ícono</button></p>` : '';
  if (!said && !carry && !how) return;
  note.insertAdjacentHTML('afterend', `<div id="carryBox">${said}${carry}${how}</div>`);
  pwaRefocus();
});
// The install card's steps on home, in sight and open, from «Sobre mí» (its «Ahora no» is undone: the card was asked for).
A.iconHow = () => {
  pwa.ask = true; pwa.how = true; writeLocal(PWA_KEY, null); go('hoy');
  const card = $('installCard'), ol = $('installSteps');
  if (card) toSight(card);   // handoff.js
  if (ol) try { ol.focus({ preventScroll: true }); } catch (e) {}
};

/* ---------- The copy left behind (tester army, A-3) ----------
   After «Copiar mi avance» the classes go on in the icon, and this copy (WhatsApp's browser, Safari) stayed as it was:
   the next day it offered a class already done, as if nothing had happened, and the two went on apart without a word.
   It keeps the day it was carried (user.carried: {d, n: its classes then, here: the day the learner chose to go on
   here}), and the next time it opens (a new page, or this one shown again) home says plainly where the classes are
   now, and offers to go on there or here anyway. «Sobre mí» says it too, for good. Nothing is joined and nothing is
   dropped; a new copy asks again. pwa.carriedNow: copied on this page, and not left since. */
const carriedAt = () => (GUEST && user && !standalone() && user.carried && typeof user.carried.d === 'string' ? user.carried : null);
const carriedAway = () => !!carriedAt() && !pwa.ask && !pwa.carriedNow;   // the install card is not offered again
const carryAsk = () => carriedAway() && !carriedAt().here;
const dayWords = d => (d === today() ? 'hoy' : d === L.addDays(today(), -1) ? 'ayer' : 'el ' + B.longDay(d));
const appNow = () => { const w = backWay(); return w.k === 'named' ? w.app : ''; };   // backWay: handoff.js
const devWord = () => INSTALL_ON[PW.deviceKind(navigator.userAgent, navigator.maxTouchPoints)][0];   // «tu teléfono», «tu iPad»
function carriedPage() {
  const c = carriedAt(), app = appNow(), after = Math.max(0, user.classes.length - (+c.n || 0));
  const pic = '<img class="carry-icon" src="assets/icons/icon-192.png" alt="" width="64" height="64">';
  if (pwa.there) return `<div class="card" id="carriedCard"><h2 class="q">Abre el ícono «Ya Entendí»</h2>
      <p>${app ? `Sal de ${esc(app)}` : 'Cierra esta ventana'}, ve a la pantalla de inicio de ${devWord()} y toca este ícono, «Ya Entendí». Ahí siguen tus clases.</p>${pic}
      <div class="fwd"><button class="btn btn-ghost full" data-a="carryHere">Seguir aquí de todos modos</button></div></div>`;
  const one = after === 1;
  // The words that decide first, then its two ways, then the rest; the icon's picture goes with how to open it.
  return `<div class="card" id="carriedCard"><h2 class="q">Tus clases siguen en el ícono</h2>
      <p>${esc(B.cap(dayWords(c.d)))} copiaste tu avance para el ícono «Ya Entendí», en la pantalla de inicio de ${devWord()}: ahí sigues donde quedaste. Lo que hagas aquí${app ? `, en ${esc(app)},` : ''} no llega al ícono.</p>
      ${after ? `<p>Después hiciste ${one ? 'una clase' : after + ' clases'} aquí, que no ${one ? 'está' : 'están'} en el ícono. Para ${one ? 'llevarla' : 'llevarlas'}, en «Sobre mí» toca «Copiar mi avance» y pégalo en el ícono.</p>` : ''}
      <div class="fwd"><div class="stack"><button class="btn btn-primary full" data-a="carryThere">Seguir en el ícono</button>
        <button class="btn btn-ghost full" data-a="carryHere">Seguir aquí de todos modos</button></div></div>
      <p class="small soft">¿No alcanzaste a pegarlo en el ícono? Toca «Seguir aquí de todos modos»: aquí está todo lo que hiciste.</p></div>`;
}
const homeAll = views.hoy;   // js/app/home.js
views.hoy = () => (carryAsk() ? carriedPage() : homeAll());
A.carryThere = () => { pwa.there = true; render(); };
A.carryHere = () => {
  const c = carriedAt();
  if (c) { c.here = today(); save(); }
  pwa.there = false;
  go('hoy', { flash: 'Listo, sigues aquí. Lo que hagas aquí no llega al ícono.' });
};
// Left and opened again: the classes may be in the icon now.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pwa.carriedNow = false; return; }
  if (ui.view === 'hoy' && carryAsk() && !$('carriedCard')) render();
});
A.installGo = async () => {
  const p = pwa.prompt;
  if (!p) return;
  pwa.prompt = null;
  try { await p.prompt(); const c = await p.userChoice; if (c && c.outcome === 'accepted') { writeLocal(PWA_KEY, 'done'); pwa.justInstalled = true; } } catch (e) {}
  render(true);
};

/* ---------- In the app installed on the phone: the progress from Safari or from WhatsApp's browser ----------
   On the icon's first screen, and in «Sobre mí» there for a guest (tester round 3, m7: an icon opened, and used,
   before the progress was copied has a first run of its own, and its first screen is gone). In «Sobre mí» the icon
   has a progress of its own, so it is replaced only after the learner says so. */
// The fallback when the clipboard cannot be read (the phone asks, or refuses), and what went wrong.
const pasteMore = () => `${pwa.paste ? `<label class="small soft" for="pasteIn">Si no funcionó, mantén el dedo aquí, elige «Pegar» y toca «Usar este avance».</label>
        <textarea id="pasteIn" autocomplete="off" spellcheck="false"></textarea><p><button class="btn btn-ghost btn-sm" data-a="pasteUse">Usar este avance</button></p>` : ''}
      ${pwa.pasteMsg ? `<div class="notice small" role="alert">${esc(pwa.pasteMsg)}</div>` : ''}`;
// A message of the paste belongs to the screen it was said on: a failed paste on the icon's first screen is not still
// there in «Sobre mí» later (tester round 4, p6).
afterRender.push(() => { if (pwa.pasteAt && pwa.pasteAt !== ui.view) Object.assign(pwa, { pasteMsg: '', paste: false, pending: '', pasteAt: '' }); });
const pasteSaid = (msg, open) => Object.assign(pwa, { pasteMsg: msg, paste: !!open, pasteAt: ui.view });
afterRender.push(() => {
  if (ui.view !== 'landing' || !standalone() || $('pasteBox')) return;
  // Right after the screen's h1, as its h2 (tester round 4, p6: an h3 before the h1); the layout keeps it before the
  // start for someone new (index.html).
  const h1 = document.querySelector('#view .hero > h1');
  const html = `<div class="card warm" id="pasteBox"><h2>¿Ya hiciste clases?</h2>
      <p class="soft">Si copiaste tu avance en Safari o en WhatsApp, tráelo aquí con un toque.</p>
      <p><button class="btn btn-ghost full" data-a="pastePull">Pegar mi avance</button></p>
      ${pasteMore()}</div>`;
  if (h1) h1.insertAdjacentHTML('afterend', html); else $('view').insertAdjacentHTML('afterbegin', html);
  pwaRefocus();
});
afterRender.push(() => {
  if (ui.view !== 'yo' || !user || !GUEST || !standalone() || $('pasteBox')) return;
  const note = $('guestNote');
  if (!note) return;
  note.insertAdjacentHTML('afterend', `<div id="pasteBox"><p class="small soft">¿Hiciste clases en WhatsApp o en Safari? Si copiaste tu avance ahí, tráelo a este ícono.</p>
      ${pwa.pending ? `<div class="notice small" role="alert" id="pasteAsk">El avance que copiaste va a reemplazar el de este ícono: las clases que hiciste aquí se borran. ¿Lo usamos?</div>
        <p><button class="btn btn-ghost btn-sm" data-a="pasteYes">Sí, usar el avance copiado</button></p>
        <p><button class="link" data-a="pasteNo">No, dejar el de este ícono</button></p>`
      : `<p><button class="btn btn-ghost btn-sm" data-a="pastePull">Pegar mi avance</button></p>${pasteMore()}`}</div>`);
  pwaRefocus();
});
/* sure: the learner said yes to replacing the progress this icon has. */
function pwaTake(text, sure) {
  const p = PW.unpackProfile(text);
  if (!p || !L.migrate(p).profile) { pasteSaid('Eso no parece tu avance. Vuelve a donde hiciste tus clases, toca «Copiar mi avance» y prueba otra vez.', true); return render(true); }
  if (user && !sure) { pwa.pending = text; pasteSaid(''); pwa.focus = 'pasteYes'; return render(true); }
  delete p.carried;   // carried away from the copy it came from, not from here
  writeLocal(GKEY, p);
  /* A class left half-way here, or a first run, was the replaced profile's: it goes with it (tester round 4, m4:
     «Continuar mi clase» resumed the other profile's class 1 and added it to the pasted record). */
  writeLocal(LKEY, null); writeLocal(SKEY, null);
  /* Carried from WhatsApp or Safari, where «Mi bitácora» was already theirs: the line for learners from before it
     (album.js, bitaMoved) is not for them, although this device sees their classes for the first time (tester round 3,
     m6). */
  writeLocal('ye-bitacora', L.addDays(today(), -1));
  location.reload();
}
A.pastePull = async () => {
  let text = '';
  try { text = await navigator.clipboard.readText(); } catch (e) {}
  if (text) return pwaTake(text);
  pasteSaid(pwa.pasteMsg, true); pwa.focus = 'pasteUse'; render(true);
};
A.pasteUse = () => pwaTake(($('pasteIn') || {}).value || '');
A.pasteYes = () => { const t = pwa.pending; pwa.pending = ''; if (t) pwaTake(t, true); };
A.pasteNo = () => { pwa.pending = ''; pasteSaid('Listo: tu avance de este ícono sigue igual.'); pwa.focus = 'pastePull'; render(true); };

/* ---------- The daily reminder, in «Sobre mí» (backend/push.py) ----------
   Shown only once our API answers that it is set up; until then the card is as before. */
const pushable = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
if ((pushable() || IOS) && !SAMPLE_WEEK && location.protocol !== 'file:') {
  api('/api/push/key').then(r => (r.ok ? r.json() : null)).then(j => {
    if (!j || !j.on || typeof j.key !== 'string') return;
    pwa.push = j;
    if (ui.view === 'yo') render(true);
    pwaPushResync();
  }).catch(() => {});
}
const pushOn = () => readLocal(PUSH_KEY);
const tzNow = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } };
const offsetNow = () => -new Date().getTimezoneOffset();
async function pushSend(at) {
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: PW.keyBytes(pwa.push.key) });
  const r = await api('/api/push/subscribe', 'POST', { endpoint: sub.endpoint, at, tz: tzNow(), offset: offsetNow() });
  if (!r.ok) throw new Error('subscribe ' + r.status);
  writeLocal(PUSH_KEY, { at, offset: offsetNow(), key: pwa.push.key });
}
// A phone whose clock moved (summer time, a trip) tells the server again; a subscription the phone lost is off.
async function pwaPushResync() {
  const on = pushOn();
  if (!on || !pushable()) return;
  try {
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (!sub || Notification.permission !== 'granted') { writeLocal(PUSH_KEY, null); return; }
    // A new server key (docs/pwa.md: never rotated lightly) needs a new subscription from this phone.
    if (on.key && on.key !== pwa.push.key) { await sub.unsubscribe().catch(() => {}); return void await pushSend(on.at); }
    if (on.offset !== offsetNow()) await pushSend(on.at);
  } catch (e) {}
}
/* Where a refused permission is given again. In the icon on an iPhone there is no browser: its own settings, as Apple
   gives them (Configuración › Notificaciones › the app › «Permitir notificaciones»; WebKit: a Home Screen web app's
   notifications are managed per app in Notifications, like any app's). Elsewhere, the browser's (tester round 4, p6). */
const iconSettings = 'abre Configuración, toca Notificaciones y luego Ya Entendí, y activa «Permitir notificaciones»';
function pushBox() {
  const on = pushOn();
  const intro = '<p><b>Un aviso en tu teléfono</b></p>';
  // Inside WhatsApp's, Instagram's or Facebook's browser no aviso can be set up: nothing is said that leads nowhere.
  if (IN_APP) return '';
  if (!pushable()) {
    if (IOS && !standalone()) return `${intro}<p class="small soft">En iPhone, el aviso funciona solo con Ya Entendí instalada, con su ícono en tu pantalla. Instálala y actívalo aquí, desde el ícono.</p>
      <p><button class="btn btn-ghost btn-sm" data-a="installHow">Cómo instalarla</button></p>`;
    return '';
  }
  if (Notification.permission === 'denied') return `${intro}<p class="small soft">${IOS && standalone() ? `Los avisos de Ya Entendí están desactivados en tu teléfono. Si quieres recibirlos, ${iconSettings}.`
    : 'Los avisos de esta página están bloqueados en tu teléfono. Si quieres recibirlos, actívalos en los ajustes del navegador.'}</p>`;
  const msg = pwa.msg ? `<div class="notice small" role="status">${esc(pwa.msg)}</div>` : '';
  const at = pwa.at || (on && on.at) || '19:00';
  const picker = label => `<div class="row"><label for="pushAt">Hora</label><input type="time" id="pushAt" data-i="pushAt" step="900" value="${esc(at)}">
      <button class="btn btn-ghost btn-sm" data-a="pushSave" ${pwa.busy ? 'disabled' : ''}>${label}</button></div>`;
  if (on) return `${intro}<p>Te aviso cada día a las <b>${esc(on.at)}</b>. Un mensaje corto, sin insistir.</p>${msg}
      ${pwa.change ? picker('Guardar') : '<p><button class="btn btn-ghost btn-sm" data-a="pushChange">Cambiar la hora</button></p>'}
      <p><button class="link" data-a="pushOff" ${pwa.busy ? 'disabled' : ''}>Dejar de avisarme</button></p>`;
  return `${intro}<p class="small soft">Si quieres, una vez al día, a la hora que elijas, un mensaje corto y amable para tus cinco minutos de inglés. Lo apagas aquí cuando quieras.</p>
    ${IOS ? '<p class="small soft">En iPhone funciona con la aplicación instalada, como ahora.</p>' : ''}${picker('Avisarme cada día')}${msg}`;
}
afterRender.push(() => {
  if (ui.view !== 'yo' || !user || !pwa.push || $('pushBox')) return;
  const html = pushBox(), card = $('reminder');
  if (!html || !card) return;
  card.insertAdjacentHTML('beforeend', `<div id="pushBox">${html}</div>`);
  pwaRefocus();
});
I.pushAt = el => { pwa.at = el.value; };
A.installHow = () => { pwa.ask = true; pwa.how = true; writeLocal(PWA_KEY, null); go('hoy'); };   // writeLocal: site storage may be blocked (L-10)
A.pushChange = () => { pwa.change = true; pwa.focus = 'pushSave'; render(true); };
A.pushSave = async () => {
  const at = PW.roundTime(pwa.at || (pushOn() || {}).at || '19:00');
  if (!at) { pwa.msg = 'Elige una hora, por ejemplo 19:00.'; return render(true); }
  pwa.busy = true; pwa.msg = '';
  // Asked first, in the tap itself: an iPhone only asks for permission from a tap.
  const perm = Notification.permission === 'granted' ? 'granted' : await Promise.resolve(Notification.requestPermission()).catch(() => 'default');
  if (perm !== 'granted') {
    pwa.busy = false;
    pwa.msg = perm !== 'denied' ? 'Cuando quieras, vuelve a tocar el botón y acepta los avisos.'
      : IOS && standalone() ? `Sin permiso no puedo avisarte. Si cambias de idea, ${iconSettings}.` : 'Sin permiso no puedo avisarte. Puedes cambiarlo en los ajustes del navegador.';
    return render(true);
  }
  render(true);
  try { await pushSend(at); pwa.change = false; pwa.msg = ''; }
  catch (e) { pwa.msg = 'No pude activar el aviso. Revisa tu conexión y vuelve a intentarlo.'; }
  pwa.busy = false; pwa.focus = 'pushChange'; render(true);
};
/* The daily reminder off, on the server and on this phone, before a profile or an account is deleted (tester army, L-11:
   both left it on, and «Tus frases te esperan» kept arriving). False when neither could be done (no connection): the
   delete waits, and the learner is told. */
async function pushOffAll() {
  let sub = null;
  try {
    const reg = pushable() ? await navigator.serviceWorker.getRegistration() : null;   // none: nothing to turn off
    if (reg && reg.pushManager) sub = await reg.pushManager.getSubscription();
  } catch (e) {}
  if (!sub) { writeLocal(PUSH_KEY, null); return true; }
  let told = false, gone = false;
  try { told = (await api('/api/push/unsubscribe', 'POST', { endpoint: sub.endpoint })).ok; } catch (e) {}
  try { gone = await sub.unsubscribe(); } catch (e) {}   // a push service that no longer knows it answers the server 410, which forgets it
  if (told || gone) writeLocal(PUSH_KEY, null);
  return told || gone;
}
A.pushOff = async () => {
  pwa.busy = true; render(true);
  try {
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (sub) { await api('/api/push/unsubscribe', 'POST', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe().catch(() => {}); }
  } catch (e) {}
  writeLocal(PUSH_KEY, null);
  pwa.busy = false; pwa.change = false; pwa.msg = 'Listo, ya no te aviso.'; pwa.focus = 'pushSave'; render(true);
};
