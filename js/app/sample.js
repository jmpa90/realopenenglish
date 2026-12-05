/* The owner's sample week (?semana=3&tema=soccer, see state.js).
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- The owner's sample week (SAMPLE_WEEK above) ----------
   A sample learner who walked weeks 1 and 2 in the topic asked for (and family as their life topic when the topic
   is soccer, as in the plan's worked week), with answers from the lessons' own options and a grandson, Mateo. */
const SAMPLES = {
  soccer: { name: 'Hernán', g: 'he', topics: ['soccer', 'family'] }, family: { name: 'Rosa', g: 'she', topics: ['family'] },
  cooking: { name: 'Marta', g: 'she', topics: ['cooking'] }, 'daily-life': { name: 'Luis', g: 'he', topics: ['daily-life'] }
};
const SAMPLE_PICK = ['Colo-Colo', 'with my family', 'on Sundays', 'my grandkids', 'with my grandkids', 'a grandpa', 'a grandma', 'retired', 'cazuela', 'grandson', 'at home', 'on TV', 'at the market'];
const SAMPLE_NAME = { person: 'Mateo', pet: 'Luna', team: 'Colo-Colo', place: 'Valparaíso', title: 'Coco', brand: 'Python' };
function sampleAnswers(lesson, tv) {
  for (const sl of lesson.slots || []) {
    if (tv[sl.id] != null) continue;
    if (sl.type === 'name') tv[sl.id] = sl.id === 'player' ? 'Alexis' : SAMPLE_NAME[sl.name_of] || 'Mateo';
    else { const o = SAMPLE_PICK.map(v => sl.options.find(x => L.optKey(x) === v)).find(Boolean) || sl.options[0]; tv[sl.id] = L.optKey(o); }
  }
  if (L.usesPerson(lesson) && !tv[L.genderKey(lesson)]) tv[L.genderKey(lesson)] = 'he';
}
async function sampleProfile(pv) {
  const sample = SAMPLES[pv.tema] || { name: 'Ana', g: 'she', topics: [pv.tema] };
  const p = L.newProfile();
  Object.assign(p, { name: sample.name, door: 'cero', topics: sample.topics.filter(id => L.topicById(C.cat, id)), avatar: { b: '', w: {} } });
  p.set = Object.assign(L.doorDefaults('cero'), { pace: 5, try: false, g: sample.g, snd: 1 });
  user = p; C.lessons = {}; C.raw = {};
  const ids = [], total = L.SESSIONS + 6 * (pv.u - 3) + pv.clase - 1 + (sample.topics.length > 1 ? 3 : 0);   // one class a day, the last one yesterday
  for (let guard = 0; guard < 80; guard++) {
    const plan = L.planNext(p, C.cat, C.index);
    if (plan.finished || (plan.u === pv.u && plan.k >= pv.clase) || plan.u > pv.u) break;
    const day = L.addDays(today(), guard - total), id = plan.b ? plan.id : (plan.main || plan.skins[0] || plan.fallback || plan.others[0]) + '-' + plan.n;
    const lesson = plan.b ? await builtLesson(id, true) : await getLesson(id);
    if (!lesson) break;
    ids.push(id);
    const c = { lesson: id, date: day, t: lesson.title_es, n: 5, values: {} };
    if (lesson.kind === 'lesson') {
      const tv = p.vals[lesson.topic] = p.vals[lesson.topic] || {};
      sampleAnswers(lesson, tv);
      lesson.slots.forEach(sl => { c.values[sl.id] = tv[sl.id]; });
      // Phrases of the weeks before are due now and then; this week's are due today (Tu repaso reads them).
      // Each phrase is due its gap after the day it was learned: older weeks every eight days, this week's daily.
      lesson.phrases.forEach(x => { const gap = plan.u >= pv.u ? 1 : 8, due = L.addDays(day, gap); p.ph[L.phraseKey(id, x.id)] = [day, gap, due, 0]; });
      p.hunt = { l: id, items: lesson.hunt.map(h => ({ en: h.en, es: h.es, say: h.say })) };
    } else {
      const items = uniqueRefs(lesson.review, 'phrases');
      p.cp[plan.b ? id : plan.n] = { d: day, heard: items.length, of: items.length, recall: items.length };
      if (plan.b) Object.assign(c, { refs: lesson.review, qs: lesson.dialogue, ask: lesson.ask });
    }
    p.classes.push(c); C.lessons[id] = lesson;
    // A second topic in weeks 1 and 2 (the plan's learner: soccer, then family) was taken as "otra vuelta".
    const again = !plan.b && plan.n <= 3 && sample.topics[1] && L.hasLesson(C.index, sample.topics[1], plan.n) ? sample.topics[1] + '-' + plan.n : '';
    const al = again && await getLesson(again);
    if (al) {
      const tv = p.vals[al.topic] = p.vals[al.topic] || {};
      sampleAnswers(al, tv);
      p.classes.push({ lesson: again, date: day, t: al.title_es, n: 5, values: Object.fromEntries(al.slots.map(sl => [sl.id, tv[sl.id]])) });
      al.phrases.forEach(x => { p.ph[L.phraseKey(again, x.id)] = [day, 8, L.addDays(day, 8), 0]; });
      C.lessons[again] = al; guard++;
    }
  }
  // A week asked for past the ones written stops early: the last class is still yesterday, not weeks ago.
  const late = p.classes.length ? L.daysBetween(p.classes[p.classes.length - 1].date, L.addDays(today(), -1)) : 0;
  if (late > 0) {
    p.classes.forEach(c => { c.date = L.addDays(c.date, late); });
    Object.values(p.ph).forEach(e => { e[0] = L.addDays(e[0], late); e[2] = L.addDays(e[2], late); });
    Object.values(p.cp).forEach(e => { e.d = L.addDays(e.d, late); });
  }
  p.log = p.classes.slice(-5).map(c => ({ d: c.date, w: 'lesson' }));
  p.days = p.log.length;
  return p;
}
async function startSample() {
  const pv = SAMPLE_WEEK, key = [pv.tema, pv.u, pv.clase].join('|'), kept = readLocal(GKEY + '-key');
  if (pv.nuevo || kept !== key || !L.migrate(readLocal(GKEY)).profile) {
    writeLocal(LKEY, null);
    let p = null;
    try { p = await sampleProfile(pv); } catch (e) { p = null; }
    if (!p) return go('error');
    writeLocal(GKEY, p); writeLocal(GKEY + '-key', key);
    C.lessons = {}; C.raw = {};
  }
  if (pv.nuevo) { const q = new URLSearchParams(location.search); q.delete('nuevo'); history.replaceState(null, '', location.pathname + '?' + q); }
  enter(readLocal(GKEY));
}
