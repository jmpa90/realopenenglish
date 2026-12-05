/* The companion animal and its keepsakes (docs/avatars.md).
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- The companion animal and its keepsakes (plan, section 10; docs/avatars.md) ----------
   An item is a keepsake of something the learner lived, shown with what it remembers. Nothing is announced
   before it happens, nothing is locked or counted, and no animal appears inside a lesson. */
const AV = 'assets/avatars/';
const myAnimal = () => (user && user.avatar && L.animalById(user.avatar.b)) || null;
// The picture: same-size layers, with one label for all of them. only: the animal with a single keepsake.
function avatarPic(base, cls, only, forUser) {
  const u = forUser === null ? null : user;
  return `<span class="av ${cls || ''}" role="img" aria-label="${esc(L.avatarLabel(u, base, only))}">${L.avatarLayers(u, base, only).map(f => `<img src="${AV}${f}" alt="" width="240" height="240" decoding="async">`).join('')}</span>`;
}
const animalGrid = (act, cur) => `<div class="animals">${L.animalsFor(user).map(a => `<button class="animal ${cur === a.id ? 'sel' : ''}" data-a="${act}" data-v="${a.id}" aria-pressed="${cur === a.id}">
    ${avatarPic(a.id, '', null, null)}<span>${cur === a.id ? '✓ ' : ''}${esc(a.name)}</span></button>`).join('')}</div>`;
const evOf = (kind, value) => (kind === 'milestone' ? 'ms:' + value : kind === 'checkpoint' ? 'cp:' + value : kind === 'chatgpt_note' ? 'tutor' : '');
// Something a keepsake remembers has just happened: the animal puts it on. Nothing is said here.
function gained(kind, value) {
  const k = L.KEEPSAKES.find(x => x.ev === evOf(kind, value));
  if (k && myAnimal()) user.avatar.w[k.slot] = k.item;
}
// The keepsake of something lived, as a quiet line the learner can tap to see the memory. '' when there is none.
function keepsake(kind, value, lead) {
  const a = myAnimal(), ev = evOf(kind, value), k = a && L.KEEPSAKES.find(x => x.ev === ev);
  if (!k || !L.livedAt(user, ev)) return '';
  return `${lead ? `<p class="small soft kp-lead">${esc(lead)}</p>` : ''}<button class="kp" data-a="mem" data-v="${ev}">${avatarPic(a.id, 'sm', k)}<span><b>${esc(k.name)}</b><small>${esc(k.mem)}</small></span></button>`;
}
A.mem = el => go('recuerdos', { mem: el.dataset.v || '', memBack: NAV.some(n => n[0] === ui.view) ? ui.view : ui.memBack || 'hoy' });
A.memOpen = el => { ui.mem = ui.mem === el.dataset.v ? '' : el.dataset.v; render(true); };
A.memWear = el => {
  const k = L.KEEPSAKES.find(x => x.ev === el.dataset.v);
  if (!k || !myAnimal()) return;
  user.avatar.w[k.slot] = L.wornItems(user)[k.slot] === k.item ? '' : k.item;
  save(); render(true);
};
views.recuerdos = () => {
  const a = myAnimal(), back = `<p style="margin-top:1rem"><button class="btn btn-ghost full" data-a="tab" data-v="${ui.memBack || 'hoy'}">Volver</button></p>`;
  if (!a) return `<h2 class="q">Mi animal</h2><div class="card"><p class="soft">No tienes un animal elegido.</p><button class="btn btn-ghost full" data-a="animalEdit">Elegir un animal</button></div>${back}`;
  const has = L.keepsakesOf(user).reverse(), worn = L.wornItems(user);
  return `<h2 class="q">Mi animal</h2>
      <div class="card center">${avatarPic(a.id, 'big')}<p><b>${esc(a.name)}</b></p>
        ${has.length ? '<p class="small soft">Lo que lleva son recuerdos de cosas que ya viviste con tu inglés.</p>' : ''}</div>
      ${has.length ? `<div class="card" id="memories"><h3>Sus recuerdos</h3><p class="small soft">Toca uno para ver de qué es.</p>
        ${has.map(k => { const open = ui.mem === k.ev, on = worn[k.slot] === k.item; return `<div class="mem ${open ? 'open' : ''}">
          <button class="kp" data-a="memOpen" data-v="${k.ev}" aria-expanded="${open}">${avatarPic(a.id, 'sm', k)}<span><b>${esc(k.name)}</b><small>${esc(k.mem)}</small></span></button>
          ${open ? `<div class="mem-more"><p>Fue el ${L.niceDay(k.d)}.${k.w ? ` Anotaste: «${esc(k.w)}»` : ''}</p>
            <p class="small soft">${on ? 'Tu animal lleva puesto este recuerdo.' : 'Tu animal no lleva puesto este recuerdo.'}</p>
            <button class="btn btn-ghost btn-sm" data-a="memWear" data-v="${k.ev}">${on ? 'Quitárselo' : 'Ponérselo'}</button></div>` : ''}</div>`; }).join('')}</div>` : ''}
      <p><button class="btn btn-ghost full" data-a="animalEdit">Cambiar de animal</button></p>${back}`;
};
/* Choosing the animal: offered at the end of week 1 (and once more at the end of week 3), and under "Sobre mí"
   whenever the learner wants. Always skippable. */
const ANIMAL_ASK = '<p class="soft">Va contigo en esta página. Con el tiempo guarda recuerdos de lo que vas viviendo en inglés.</p>';
function setAnimal(id) {
  user.avatar = { b: L.animalById(id) ? id : '', w: (user.avatar && user.avatar.w) || {} };
  save();
}
views.animal = () => `<h2 class="q">Elige un animal que te acompañe</h2>${ANIMAL_ASK}${animalGrid('animalSet', user.avatar ? user.avatar.b : '')}
    <div class="stack" id="noAnimal" style="margin-top:1rem"><p class="small soft">Es opcional. Si prefieres no elegir:</p>
      <button class="opt" data-a="animalNo" data-v="none">No tengo mascota</button><button class="opt" data-a="animalNo" data-v="gone">Mi mascota ya no está</button></div>
    <div class="nav-row"><button class="btn btn-ghost" data-a="tab" data-v="${ui.memBack || 'yo'}">Volver</button>
    ${myAnimal() ? '<button class="link" data-a="animalSet" data-v="">Prefiero no tener animal</button>' : ''}</div>`;
A.animalEdit = () => go('animal', { memBack: NAV.some(n => n[0] === ui.view) ? ui.view : ui.memBack || 'yo' });
A.animalSet = el => { setAnimal(el.dataset.v); go(ui.memBack || 'yo'); };
// No companion; a pet that is gone is never a topic, a class or a suggestion again (tester round 2).
A.animalNo = el => { if (el.dataset.v === 'gone') user.lost = 1; setAnimal(''); go(ui.memBack || 'yo'); };
/* Offered at the end of week 1, after "Yo en un minuto", as one calm question; after "Ahora no", once more at the
   end of week 3 (L.animalOfferDue), then only under "Sobre mí". The animals appear only if the learner says yes. */
function animalLater() {
  const again = !(user.avatar && user.avatar.n === 1);
  user.avatar = Object.assign({ b: '', w: (user.avatar && user.avatar.w) || {} }, again ? { n: 1 } : {});
  save();
}
const animalOffer = () => `<div id="canimal"><div class="step">Antes de irte</div>${ui.animalPick
  ? `<h2 class="q">Elige el que quieras</h2>${animalGrid('cAnimal', '')}<p><button class="btn btn-ghost full" data-a="cAnimalNo">Ahora no</button></p>`
  : `<div class="card quiet" id="animalOffer"><h2 class="q">¿Quieres un animal que te acompañe?</h2>
      <p class="soft">Va contigo en esta página y, con el tiempo, guarda recuerdos de lo que vas viviendo en inglés. Es opcional.</p>
      <div class="opts2"><button class="btn btn-ghost" data-a="cAnimalNo">Ahora no</button><button class="btn btn-primary" data-a="cAnimalSee">Ver los animales</button></div></div>`}</div>`;
A.cAnimalSee = () => { ui.animalPick = true; render(); };
A.cAnimal = el => { ui.animalPick = false; setAnimal(el.dataset.v); A.cnext(); };
A.cAnimalNo = () => { ui.animalPick = false; animalLater(); A.cnext('Si algún día quieres un animal, está en «Sobre mí».'); };
