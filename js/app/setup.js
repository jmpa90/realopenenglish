/* The first run (setup): the name, "cuéntame de ti", the topics, then straight into the first class.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- First run: the name, "cuéntame de ti", the topics; then straight into the first class ----------
   Everything else is asked when it is first needed: the sound when the first phrase is about to play, the
   microphone when the learner first chooses it, "cansado o cansada" before the first phrase that needs it, the
   animal, the starting point and the hour for tomorrow when the first class is done. The answers are kept on
   the phone as they are given (SKEY), so a reload or the back button never loses them. */
let ob = null;
/* A topic page of the public site (/temas/<slug>/, tools/site/build.js) opens the page with ?empezar=<topic id>:
   a first run then starts with that topic already chosen, and "cuéntame de ti" may be left empty. Read here,
   before boot() takes the address back to "/". */
const PRE_TOPIC = (() => { try { const v = new URLSearchParams(location.search).get('empezar') || ''; return /^[a-z][a-z0-9-]{1,30}$/.test(v) ? v : ''; } catch (e) { return ''; } })();
const preTopic = () => (PRE_TOPIC && C.cat && C.cat.topics.some(t => t.id === PRE_TOPIC && t.kind !== 'generic') ? PRE_TOPIC : '');
const obSteps = () => (ob.v1 ? ['v1'] : []).concat(['name', 'about', 'topics']);
const obSave = () => { if (ob) writeLocal(SKEY, { step: ob.step, v1: ob.v1, name: ob.name, door: ob.door, about: ob.about, topics: ob.topics, later: ob.later, interests: ob.interests, finds: ob.finds, pre: ob.pre,
  unmatched: ob.unmatched, picker: ob.picker, matchedFor: ob.matchedFor, petPick: ob.petPick }); };
function startOnboarding(from, saved) {
  ob = { step: 0, v1: !!from, name: from ? from.name : (account && account.display_name) || '', door: from ? from.door : '',
    about: from ? from.about : '', topics: [], later: [], interests: [], finds: [], unmatched: false, picker: false, matchedFor: null, pre: from ? '' : preTopic() };
  if (saved && typeof saved === 'object' && typeof saved.name === 'string') {   // a first run that was left half-way
    for (const k of ['name', 'about', 'door']) if (typeof saved[k] === 'string') ob[k] = saved[k];
    for (const k of ['topics', 'later', 'interests']) if (Array.isArray(saved[k])) ob[k] = saved[k].filter(x => typeof x === 'string');
    if (Array.isArray(saved.finds)) ob.finds = saved.finds.filter(o => o && typeof o.w === 'string' && typeof o.t === 'string').map(o => ({ t: o.t, w: o.w.slice(0, 40), b: o.b ? 1 : 0 }));
    if (typeof saved.pre === 'string' && !ob.pre) ob.pre = saved.pre;
    ob.v1 = ob.v1 || !!saved.v1; ob.unmatched = !!saved.unmatched; ob.picker = !!saved.picker; ob.petPick = !!saved.petPick; ob.matchedFor = typeof saved.matchedFor === 'string' ? saved.matchedFor : null;
    ob.step = Math.max(0, Math.min(obSteps().length - 1, saved.step | 0));
    while (ob.step > 0 && !obOkAt(ob.step - 1)) ob.step--;
  }
  go('onb');
}
const obOkAt = i => ({ name: ob.name.trim().length > 0, about: ob.about.trim().length >= 3 || ob.picker || !!ob.pre,
  topics: ob.topics.length + ob.interests.length > 0 })[obSteps()[i]] !== false;
const obOk = () => obOkAt(ob.step);
// Why «Continuar» is off, in one line next to it (tester round 2).
const OB_WHY = { name: 'Para seguir, escribe tu nombre.', about: 'Para seguir, escribe algo de ti o toca «Prefiero elegir de una lista».', topics: 'Para empezar, toca al menos un tema.' };
const obWhy = () => (obOk() ? '' : OB_WHY[obSteps()[ob.step]] || '');
const showWhy = (b, why) => { if (b) b.disabled = !!why; const w = $('offWhy'); if (w) { w.textContent = why; w.hidden = !why; } };
const SAMPLE = { en: 'Hello. This is your English class.', es: 'Hola. Esta es tu clase de inglés.', say: 'je-LOU dis is ior IN-glish klas' };
// keep: topics written for a learner that stay among the chips when not chosen (profile.js, genMine).
const topicChips = (sel, act, keep) => ['hobby', 'life', 'job'].map(kind => `
    <p class="small soft" style="margin:.8rem 0 .3rem"><b>${{ hobby: 'Lo que te gusta', life: 'Tu vida', job: 'Tu trabajo' }[kind]}</b></p>
    <div class="chips">${C.cat.topics.filter(t => t.kind === kind && (!t.generated || sel.includes(t.id) || (keep || []).includes(t.id))).map(t => `<button class="chip ${sel.includes(t.id) ? 'sel' : ''}" data-a="${act}" data-v="${t.id}"><span>${sel.includes(t.id) ? '<span aria-hidden="true">✓</span> ' : emo(t.emoji)}${esc(t.name_es)}${hasAny(t.id) ? '' : ' <span class="tag">pronto</span>'}</span></button>`).join('')}</div>`).join('');
// The class a first run goes into: the first of the learner's topics that has its first lesson.
const firstTopic = () => ob.topics.find(id => L.hasLesson(C.index, id, 1)) || (ob.interests.length && L.hasLesson(C.index, 'my-interest', 1) ? 'my-interest' : '');
const OB = {
  v1: () => `<h2 class="q">Actualizamos Ya Entendí</h2>
      <div class="notice">Las clases cambiaron por completo: ahora son más simples, tratan de tus temas y empiezan desde la clase 1. Por eso tu avance anterior no se pudo conservar. Guardamos tu nombre y lo que nos contaste de ti.</div>
      <p class="soft">Son dos preguntas y empiezas tu primera clase.</p>`,
  name: () => `<h2 class="q">¿Cómo te llamas?</h2><p class="soft">Así te vamos a saludar.</p>
      <input class="field" id="obName" data-i="obName" aria-label="Tu nombre" placeholder="Tu nombre" maxlength="30" value="${esc(ob.name)}" autocomplete="given-name">`,
  about: () => `<h2 class="q">Cuéntame qué te gusta, ${esc(ob.name.trim())}</h2><p class="soft">En español, como le contarías a un amigo: qué te gusta, a qué te dedicas, qué ves o escuchas. De aquí salen tus clases.</p>
      ${ob.pre ? `<p class="notice small">Tus clases van a empezar con ${topicLabelPlain(ob.pre)}. Si quieres, cuéntanos algo más y sumamos otros temas; si no, toca «Continuar».</p>` : ''}
      <textarea class="field" id="obAbout" data-i="obAbout" aria-label="Lo que te gusta, en español" maxlength="600" placeholder="Por ejemplo: Me gusta el fútbol, soy del Colo y trabajo en una panadería.">${esc(ob.about)}</textarea>
      <p class="small soft">Con unas pocas palabras basta. Si te gustan varias cosas, sepáralas con comas.</p>
      ${SR ? `<p><button class="btn btn-ghost btn-sm ${ob.dict ? 'live' : ''}" data-a="obDictate">${icon('mic')}${ob.dict ? 'Escuchando…' : 'Mejor lo cuento hablando'}</button></p>` : ''}
      <p><button class="link" data-a="obPick">Prefiero elegir de una lista</button></p>`,
  topics: () => {
    const rows = ob.interests.map(id => C.interests.rows.find(r => r.id === id)).filter(Boolean);
    const chosen = ob.topics.map(id => `<button class="chip on" data-a="obDrop" data-v="${id}" aria-label="Quitar ${esc(topic(id).name_es)}"><span>${topicLabelPlain(id)}${hasAny(id) ? '' : ' <span class="tag">pronto</span>'} <span aria-hidden="true">✕</span></span></button>`)
      .concat(rows.map(r => `<button class="chip on" data-a="obDropRow" data-v="${r.id}" aria-label="Quitar ${esc(r.name_es)}"><span><span aria-hidden="true">⭐</span> ${esc(upFirst(r.name_es))}${hasAny('my-interest') ? '' : ' <span class="tag">pronto</span>'} <span aria-hidden="true">✕</span></span></button>`)).join('');
    /* One line for each thing the learner wrote (the two learners, 5 Dec 2026): where it goes and, for words that
       went to a broad topic, to the general classes or nowhere, that a topic of their own may be prepared. */
    const only = !ob.topics.length;   // the general classes are all there is: after them, the learner's day (spec 7.5)
    const said = obFinds().map(o => { const l = findLine(o); return !l ? '' : !o.t ? `${l}. <span class="soft">Lo anotamos y, si podemos, te las preparamos.</span>`
      : /^row:/.test(o.t) ? `${l}. <span class="soft">${only ? 'Después seguimos con tu día a día. ' : ''}Si podemos, además te preparamos clases propias y te avisamos.</span>`
      : o.b ? `${l}. <span class="soft">Si podemos, además te preparamos clases propias y te avisamos.</span>` : l + '.'; }).filter(Boolean)
      // a row with no words of the learner's to quote (the animals liked after a pet died): said all the same
      .concat(rows.filter(r => !obFinds().some(o => o.t === 'row:' + r.id)).map(r => `Lo vemos en <span><span aria-hidden="true">⭐</span> ${esc(r.name_es)}</span>, con tres clases generales. <span class="soft">${only ? 'Después seguimos con tu día a día. ' : ''}Si podemos, además te preparamos clases propias y te avisamos.</span>`));
    /* Past the first eight topics, nothing goes without a word (tester round 3, M6): each is said in the learner's
       words, left for later, with «Sumarlo ahora» right there. */
    const later = (ob.later || []).filter(id => !ob.topics.includes(id) && topic(id)).map(id => { const o = (ob.finds || []).find(x => x.t === id);
      return `${o ? `«${esc(o.w)}» → ` : ''}${topicLabelPlain(id)}: lo dejamos para más adelante, para no empezar con tantos temas. <span class="soft">Lo sumas cuando quieras en «Sobre mí».</span> <button class="link small" data-a="obLater" data-v="${id}">Sumarlo ahora</button>`; });
    said.push(...later);
    const stray = obFinds().filter(o => !o.t).map(o => `«${esc(o.w)}»`), list = stray.length > 1 ? stray.slice(0, -1).join(', ') + ' y ' + stray[stray.length - 1] : stray[0];
    const pronto = ob.topics.some(id => !hasAny(id)) || (rows.length && !hasAny('my-interest'));
    const first = firstTopic(), several = ob.topics.length + rows.length > 1;
    return `${ob.unmatched ? `<h2 class="q">${list ? 'Elige un tema para empezar' : 'Elige tus temas'}</h2><p>Todavía no tengo clases sobre ${list || 'eso'}. Lo anotamos y, si podemos, te las preparamos.</p><p class="soft">Mientras tanto, elige lo que más se parezca a ti:</p>`
      : chosen ? '<h2 class="q">Tus clases van a tratar de:</h2>' : '<h2 class="q">Elige tus temas</h2><p class="soft">Toca los que más se parezcan a ti. Puedes elegir varios.</p>'}
        ${chosen ? `<div class="chips">${chosen}</div><p class="small soft">Toca un tema para quitarlo.</p>` : ''}
        ${said.length && !ob.unmatched ? `<div id="obFinds">${said.map(x => `<p class="small">${x}</p>`).join('')}</div>` : ''}
        ${pronto ? '<div class="notice small">Los temas marcados «pronto» todavía se están escribiendo. Mientras llegan, tus clases usan otro de tus temas.</div>' : ''}
        ${chosen ? `<div class="card warm" id="firstClass"><p><b>Tu primera clase dura unos seis minutos.</b> Todo se dice en voz alta, a tu ritmo, y nadie te pone nota.</p>
          ${several && first ? `<p class="small soft">Empezamos con ${first === 'my-interest' ? '<span aria-hidden="true">⭐</span> ' + esc(upFirst(rows[0].name_es)) : topicLabelPlain(first)}.</p>` : ''}</div>` : ''}
        ${ob.picker ? topicChips(ob.topics, 'obToggle') : '<p><button class="btn btn-ghost btn-sm" data-a="obPicker">Elegir otros temas</button></p>'}`;
  }
};
const upFirst = s => String(s).slice(0, 1).toUpperCase() + String(s).slice(1);
// What the learner wrote and where it went, for the topics still chosen (docs/lesson-generator.md, "Where an interest goes").
// Words that matched nothing (o.t '') stay: they are said, kept and asked for (js/own.js, strays).
const obFinds = () => (ob.finds || []).filter(o => !o.t || (/^row:/.test(o.t) ? ob.interests.includes(o.t.slice(4)) : ob.topics.includes(o.t)));
const topicLabelPlain = id => `<span>${emo(topic(id).emoji)}${esc(topic(id).name_es)}</span>`;
views.onb = () => {
  if (!ob) return '';
  const steps = obSteps(), s = steps[ob.step], last = ob.step === steps.length - 1;
  // The way on stays at the bottom of the screen however long the step is, as in a lesson (the topics of a learner
  // who wrote eleven interests are more than two screens tall).
  return `<div class="dots">${steps.map((_, i) => `<i class="${i <= ob.step ? 'on' : ''}"></i>`).join('')}</div>${OB[s]()}
      <div class="fwd"><div class="nav-row"><button class="btn btn-ghost" data-a="obBack">Atrás</button>
      <button class="btn btn-primary grow" id="obNext" data-a="obNext" ${obOk() ? '' : 'disabled'}>${last ? 'Empezar mi primera clase' : 'Continuar'}</button></div>
      <p class="small soft why" id="offWhy" ${obWhy() ? '' : 'hidden'}>${esc(obWhy())}</p></div>`;
};
// Up to eight topics: everything the learner wrote that has a topic stays theirs (the two learners, 5 Dec 2026). Past
// eight, the rest is said and offered on the topics screen (ob.later; tester round 3, M6).
const OB_TOPICS = 8;
function obMatch() {
  if (ob.matchedFor === ob.about) return;
  // A pet the learner speaks of in the past ("tuve una perra… murió") is never a topic; liking those animals
  // ("me gustan los gatos") leads to the generic topic about them, as the pets gate's "Tuve uno" does (tester round 2).
  // Words a longer keyword of a row or a topic covers count for that one only (js/own.js, placeText).
  const gone = L.petGone({ about: ob.about, gates: {} }), place = L.placeText(ob.about, C.cat, C.interests), all = place.topics;
  const t = all.filter(id => id !== 'pets' || !gone), liked = gone && all.includes('pets') ? L.likedAnimals(ob.about) : '';
  const r = (liked ? [liked] : []).concat(place.rows.filter(row => !t.some(id => topic(id).row === row) && row !== liked));   // a topic written for the row wins
  const first = L.firstRunTopics(t, ob.pre, OB_TOPICS);   // ob.pre: the topic page the learner came from, first
  ob.topics = first.topics; ob.later = first.later; ob.interests = r.slice(0, 1);
  // The learner's own words for each match, and the items that matched nothing: said on the next screen, kept with the profile.
  const found = L.finds(ob.about, C.cat, place.rowSpans).filter(o => o.t !== 'pets' || !gone);
  ob.finds = found.filter(o => ob.topics.includes(o.t))
    .concat(L.findRows(ob.about, C.interests).filter(o => ob.interests.includes(o.t.slice(4))))
    .concat(L.strays(ob.about, C.cat, C.interests)).slice(0, 12)
    .concat(found.filter(o => ob.later.includes(o.t)));   // the topics past the first eight: their lines say where they wait
  ob.unmatched = ob.about.trim().length > 0 && !t.length && !r.length;   // spec 7.2: kept for the owner
  ob.picker = !ob.topics.length && !r.length; ob.matchedFor = ob.about;
}
I.obName = el => { ob.name = el.value; showWhy($('obNext'), obWhy()); obSave(); };
I.obAbout = el => { ob.about = el.value; showWhy($('obNext'), obWhy()); obSave(); };
A.obBack = () => {
  if (!ob) return;
  if (ob.step === 0) { if (account || ob.v1) return; obSave(); GUEST = false; ob = null; go('landing'); } else { ob.step--; go('onb'); }
};
let finishing = false;
A.obNext = () => {
  if (!ob || !obOk() || finishing) return;
  const steps = obSteps();
  if (ob.step === steps.length - 1) return obFinish();
  ob.step++;
  if (steps[ob.step] === 'topics') obMatch();
  go('onb');
};
A.obDictate = () => {
  ob.dict = true; render(true);
  listen('es-CL', t => { if (!ob) return; ob.dict = false; ob.about = (ob.about.trim() ? ob.about.trim() + ' ' : '') + t; render(true); }, () => { if (ob) { ob.dict = false; render(true); } });
};
A.obPick = () => { ob.about = ob.about.trim(); ob.step++; obMatch(); ob.unmatched = false; ob.picker = true; go('onb'); };
A.obPicker = () => { ob.picker = true; render(true); };
A.obDrop = el => { ob.topics = ob.topics.filter(x => x !== el.dataset.v); if (!ob.topics.length && !ob.interests.length) ob.picker = true; render(true); };
A.obDropRow = el => { ob.interests = ob.interests.filter(x => x !== el.dataset.v); if (!ob.topics.length && !ob.interests.length) ob.picker = true; render(true); };
A.obLater = el => { const id = el.dataset.v; if (!ob.topics.includes(id)) ob.topics = ob.topics.concat(id); render(true); };
A.obToggle = el => { const id = el.dataset.v; ob.topics = ob.topics.includes(id) ? ob.topics.filter(x => x !== id) : ob.topics.concat(id); if (id === 'pets') ob.petPick = ob.topics.includes(id); render(true); };
async function obFinish() {
  finishing = true;
  const p = L.newProfile(), first = firstTopic();
  p.name = L.cleanValue(ob.name, 30); p.door = ob.door; p.about = ob.about.trim().slice(0, 600); p.unmatched = ob.unmatched;
  p.topics = ob.topics.slice(); p.interests = ob.interests.slice(); p.petPick = ob.petPick && p.topics.includes('pets') ? 1 : 0;
  p.set = L.doorDefaults(ob.door); p.own = obFinds(); p.ownV = 2;
  // What was left for later is kept, so «Sobre mí» can offer it as the topics screen said (tester round 4, p5).
  p.later = (ob.later || []).filter(id => !p.topics.includes(id) && L.topicById(C.cat, id)).map(id => { const o = (ob.finds || []).find(x => x.t === id);
    return { t: id, w: o ? o.w : '', b: o && o.b ? 1 : 0 }; });
  user = p; ob = null; writeLocal(SKEY, null); relearn(); save();
  genReport(true).catch(() => {});   // asked for now, while the learner takes the first class
  try {
    if (first) { ui.firstRun = true; await A.start({ dataset: { v: first + '-1' } }); }   // straight into the first class
    else await startApp();
  } finally { finishing = false; }
}
