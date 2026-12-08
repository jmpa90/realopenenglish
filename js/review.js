/* Ya Entendí: the review of the learner's own phrases over twelve weeks (docs/course-plan.md 3.3, E2 and E10).
   No DOM. In the browser it is window.YER (after js/logic.js); in Node, require('./review.js').

   The scheduler is ours, on purpose (docs/dont-reinvent.md 2.1, decided again on 5 Dec 2026): the learner taps
   "me acordé" or "todavía no" and is never graded, so a phrase carries a gap that doubles on a hit and returns to
   one day on a miss (recallResult in js/logic.js). What twelve weeks need on top of that is policy, and it is
   all here:
     - at most six of their phrases come back in a day, whatever is due: nothing piles up;
     - a phrase known well (a gap of 32 days or more) sleeps until week 12, where the story wakes it;
     - "Recuerda", at the start of a class, from week 1: what was marked, then due phrases from any topic, a phrase
       answered "todavía no" first and the latest classes' taking turns with older ones; the lesson's own list only
       fills in, and never with a phrase whose gap has not passed (the coordinator's decision of 5 Dec 2026, on the
       owner's "we're at class 6 and it keeps reviewing things from class one"). The older ones: those not asked yet
       since their class, the newest first, then the ones furthest past their day for their gap (L.duePhrases);
       Tu repaso takes the week's own and the ones that waited longest (tester A-5, 8 Dec 2026: the older half had
       stayed on weeks 1 and 2, and half the phrases of later weeks never came back);
     - a phrase missed twice in a row comes back in Tu minuto with its Spanish in sight;
     - after two weeks away the first class is "De vuelta": phrases they knew best, nothing new, no word about
       the days missed; then the class they were at. In weeks 1 to 3 it is lighter (VUELTA_LIGHT), because the
       learners who leave early need it most (the coordinator's decision of 5 Dec 2026).
   A phrase is user.ph[key] = [day learned, gap, day due, recalled after 7+ days]; a fifth number, the misses in a
   row, is there only while it is not zero. user.rd = [day, phrases recalled that day] (a phrase asked twice in a day
   counts once). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./logic.js'));
  else root.YER = factory(root.YE);
})(typeof self !== 'undefined' ? self : this, function (L) {
  'use strict';
  const DAY_CAP = 6;        // phrases that come back in one day, at most
  const SLEEP_GAP = 32;     // days: from here a phrase sleeps until the last week
  const AWAY_DAYS = 14;     // days without a class after which the learner is welcomed back with a review
  const RECUERDA = 3;       // due phrases at the start of a class, at most
  const FRESH_DAYS = 2;     // a phrase learned in the last two days is one of the latest class or two
  // Weeks 1 to 3 keep a lighter "De vuelta", Tu repaso and Tu minuto as they were built for them (no phrase sleeps that
  // early) and no "Pregúntame tú" in a lesson. "Recuerda" and the day's six are the same from week 1.
  const FROM_UNIT = 4;
  // "De vuelta" in weeks 1 to 3: phrases said from memory, heard without the Spanish, questions answered.
  const VUELTA_LIGHT = { recall: 4, listen: 3, questions: 2 };

  /* The day of the learner's last answer about a phrase, '' before the first: a hit counts its new gap from that day,
     a miss makes the phrase due that very day. Read from ph alone, so nothing more is stored. */
  function answeredOn(user, key) {
    const e = user.ph[key];
    if (!e) return '';
    if (e[4]) return e[2];
    return e[1] >= 2 ? L.addDays(e[2], -e[1]) : '';
  }
  /* One answer to "¿te acordaste?": the gap moves as before, the misses in a row are kept, the day's count grows
     (once a phrase: one missed and asked again the same day is still one of the day's six). */
  function recall(user, key, hit, today) {
    const e = user.ph[key];
    if (!e) return;
    const again = answeredOn(user, key) === today;
    L.recallResult(user, key, hit, today);
    if (hit) e.length = Math.min(e.length, 4);
    else e[4] = (e[4] || 0) + 1;
    if (!again) user.rd = Array.isArray(user.rd) && user.rd[0] === today ? [today, (user.rd[1] || 0) + 1] : [today, 1];
  }
  const recalledToday = (user, today) => (Array.isArray(user.rd) && user.rd[0] === today ? user.rd[1] || 0 : 0);
  // How many more phrases may come back today.
  const budget = (user, today) => Math.max(0, DAY_CAP - recalledToday(user, today));
  const missedTwice = (user, key) => ((user.ph[key] || [])[4] || 0) >= 2;
  // Week 12 tells the whole story, so nothing sleeps there.
  const asleep = (user, key, u) => (u || 0) < L.LAST_UNIT && ((user.ph[key] || [])[1] || 0) >= SLEEP_GAP;
  /* The due phrases that are awake, in the order of L.duePhrases; phrases missed twice in a row before the rest. Only
     phrases of a class the learner has: one whose class is gone cannot be shown, and at the head of the queue it would
     leave «Recuerda» empty. */
  function due(user, today, u) {
    const has = new Set(user.classes.map(c => c.lesson));
    const keys = L.duePhrases(user, today).filter(k => has.has(k.slice(0, k.lastIndexOf('.'))) && !asleep(user, k, u));
    return keys.filter(k => missedTwice(user, k)).concat(keys.filter(k => !missedTwice(user, k)));
  }
  // The newest first: the day it was learned, then its class, then its place in the class.
  const newest = user => (a, b) => {
    const pa = user.ph[a][0], pb = user.ph[b][0], ca = L.lessonParts(a.slice(0, a.lastIndexOf('.'))).n, cb = L.lessonParts(b.slice(0, b.lastIndexOf('.'))).n;
    return (pa < pb ? 1 : pa > pb ? -1 : 0) || cb - ca || (+a.slice(a.lastIndexOf('.') + 2) || 0) - (+b.slice(b.lastIndexOf('.') + 2) || 0);
  };
  /* "Recuerda": up to three due phrases from any topic, within what is left of the day's six. First the ones answered
     "todavía no" (back in the next class, even the same day: they are among the day's six already); then the latest
     classes' (learned in the last two days, the newest first) and older ones take turns, so a beginner's first
     classes do not come back in every class while the last one waits. The older ones in the order of L.duePhrases:
     not asked yet, the newest first, then the furthest past their day for their gap. skip: keys already on the list
     (what the tutor or the learner marked). can: the page's own test that it can show a phrase (its lesson read, its
     words filled); one it cannot is passed over and takes nothing of the day's six. */
  function recuerdaKeys(user, today, u, skip, can) {
    const not = new Set(skip || []), ph = user.ph;
    const keys = due(user, today, u).filter(k => !not.has(k));
    const missed = keys.filter(k => ph[k][4]), rest = keys.filter(k => !ph[k][4]);
    const fresh = rest.filter(k => L.daysBetween(ph[k][0], today) <= FRESH_DAYS).sort(newest(user)), old = rest.filter(k => !fresh.includes(k));
    const turns = [];
    for (let i = 0; i < Math.max(fresh.length, old.length); i++) { if (fresh[i]) turns.push(fresh[i]); if (old[i]) turns.push(old[i]); }
    let left = budget(user, today);
    const out = [];
    for (const k of missed.concat(turns)) {
      if (out.length >= RECUERDA) break;
      if (can && !can(k)) continue;
      if (answeredOn(user, k) === today) out.push(k);
      else if (left > 0) { out.push(k); left--; }
    }
    return out;
  }
  /* The whole of "Recuerda" after what was marked (marked: their keys, two at most): the due phrases above, then,
     when fewer than two are due, the lesson's own list (listed: the learner's keys for it) fills in, within the day's
     six. It fills only with a phrase that is due, or was learned today and not asked yet (it may come back once the
     same day, not in every class of that day), never with one answered "me acordé" whose gap has not passed, nor one
     that sleeps; the newest first. again: a class played again, which takes no due phrases. can: as in recuerdaKeys. */
  function recuerda(user, today, u, marked, listed, again, can) {
    const ph = user.ph, dueNow = again ? [] : recuerdaKeys(user, today, u, marked, can);
    const on = new Set((marked || []).concat(dueNow));
    const fill = (listed || []).filter(k => ph[k] && !on.has(k) && !asleep(user, k, u) && (ph[k][2] <= today || (ph[k][0] === today && !answeredOn(user, k))))
      .filter((k, i, a) => a.indexOf(k) === i).sort(newest(user));
    const room = Math.min(2 - dueNow.length, budget(user, today) - dueNow.filter(k => answeredOn(user, k) !== today).length);
    return dueNow.concat(fill.slice(0, Math.max(0, room)));
  }
  /* Tu repaso from week 4: as L.repasoKeys (the week's own and the older ones that waited longest, two and one in
     turns, then the newest learned), without the phrases that sleep. */
  function repasoKeys(user, today, u) {
    const keys = L.repasoKeys(user, today, u), awake = keys.filter(k => !asleep(user, k, u));
    return awake.concat(keys.filter(k => asleep(user, k, u)));   // sleeping ones only if nothing else is left
  }
  /* Tu minuto from week 4: the phrases missed twice in a row come first (three at most; the page shows their
     Spanish), then the week's as before. In week 12 the phrases that slept come back after the week's own. */
  function minutoRefs(user, u) {
    const ref = k => { const i = k.lastIndexOf('.'); return { lesson: k.slice(0, i), phrase: k.slice(i + 1) }; };
    const hard = Object.keys(user.ph).filter(k => missedTwice(user, k)).slice(0, 3).map(ref);
    const refs = L.minutoRefs(user, u);
    if (u < L.LAST_UNIT) return hard.concat(refs);
    const week = refs.filter(r => L.unitOf(L.lessonParts(r.lesson).n) === u);
    const slept = Object.keys(user.ph).filter(k => (user.ph[k][1] || 0) >= SLEEP_GAP)
      .sort((a, b) => (user.ph[a][0] < user.ph[b][0] ? -1 : user.ph[a][0] > user.ph[b][0] ? 1 : 0)).map(ref);
    return hard.concat(week, slept, refs.filter(r => !week.includes(r)));
  }

  /* Home's «Repaso de hoy» as an invitation (the owner's decision of 8 Dec 2026: «En el inicio la invito a hacer el repaso
     del día: 3 frases, un minuto. Las clases no cambian.»): on a day the learner took a class, or has none to take
     (classWaits: home offers one to start, one half done or «De vuelta», and that comes first), once a day, until it
     is done (user.rc) or put off with «Ahora no» (user.rcNo). What it asks is «Recuerda»'s, within the day's six: the
     page invites only while some phrase is due. */
  const invites = (user, today, classWaits) => !!user && user.rc !== today && user.rcNo !== today
    && ((user.classes || []).some(c => c.date === today) || !classWaits);

  /* ---------- Coming back after a long gap (E10) ---------- */
  // The last day with a class: a new one (its date) or one played again (the log), so "De vuelta" ends it too.
  const lastClassDay = user => user.classes.concat((user.log || []).filter(e => e.w === 'lesson').map(e => ({ date: e.d })))
    .reduce((d, c) => (c.date && c.date > d ? c.date : d), '');
  /* Null, or the class that welcomes the learner back: {id, u, days, light}. u: the week they are in (planNext);
     light: weeks 1 to 3, the shorter one. Asked for once a learner has phrases to review; a class taken today ends it. */
  function comeback(user, today, u) {
    const last = lastClassDay(user);
    if (!last || (u || 0) < 1 || (u || 0) > L.LAST_UNIT || Object.keys(user.ph).length < 3) return null;
    const days = L.daysBetween(last, today);
    return days >= AWAY_DAYS ? { id: 'vuelta-u' + u, u, days, light: u < FROM_UNIT } : null;
  }
  /* What "De vuelta" reviews: the phrases they knew best (the longest gap, then the newest), so the first minutes
     back are ones they can do. The page keeps the first six it can show. */
  function vueltaKeys(user) {
    const ph = user.ph;
    return Object.keys(ph).sort((a, b) => (ph[b][1] - ph[a][1]) || (ph[a][0] < ph[b][0] ? 1 : ph[a][0] > ph[b][0] ? -1 : 0));
  }

  /* ---------- The profile over twelve weeks ----------
     About 260 phrases and 72 classes must fit the server's 32 KiB with the moments and the tutor's notes. After
     L.fitProfile (old raw notes, old log entries, old comments), in order: the answers copied into old classes
     (the topic's own answers are in user.vals), what an old built class reviewed (it is built again when opened),
     all but the last twenty phrases heard without the Spanish, and the tutor's notes of all but the last eight classes. Never
     the phrases, the classes themselves or the moments. */
  function fit(user, max) {
    max = max || 30000;
    L.fitProfile(user, max);
    if (L.bytes(user) <= max) return user;
    const old = user.classes.slice(0, -8);
    old.forEach(c => { delete c.values; });
    if (L.bytes(user) <= max) return user;
    old.forEach(c => { delete c.refs; delete c.qs; delete c.ask; });
    if (L.bytes(user) <= max) return user;
    user.hid = user.hid.slice(-20);
    if (L.bytes(user) <= max) return user;
    old.forEach(c => { delete c.note; });
    return user;
  }

  return { DAY_CAP, SLEEP_GAP, AWAY_DAYS, RECUERDA, FRESH_DAYS, FROM_UNIT, VUELTA_LIGHT, recall, answeredOn, recalledToday, budget, missedTwice, asleep, due,
    recuerdaKeys, recuerda, repasoKeys, minutoRefs, invites, lastClassDay, comeback, vueltaKeys, fit };
});
