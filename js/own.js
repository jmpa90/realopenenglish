/* Ya Entendí, where what a learner wrote goes (docs/lesson-generator.md, "Where an interest goes"): their own
   words for each topic they matched, which matches are broad, and what is asked of the lesson generator. No DOM.
   Adds its functions to window.YE (js/logic.js, loaded before it) and, in Node, to the module of js/logic.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./logic.js'));
  else factory(root.YE);
})(typeof self !== 'undefined' ? self : this, function (YE) {
  'use strict';
  const { stripAccents, normText, clip, matchTopics, matchInterests, petGone } = YE;

  /* The same matching as matchTopics, keeping the learner's own words. A keyword listed in its topic's 'broad' names a
     field of its own that the topic only shelters ("marketing" in the office topic): the learner gets the topic
     and, in their words, a topic of their own is asked for. Every other keyword is the topic itself. */
  // The words of a text: o as written, f as the matcher reads it, brk when punctuation follows.
  function textWords(text) {
    const out = [];
    for (const chunk of String(text).split(/\s+/)) {
      const fs = stripAccents(chunk.toLowerCase()).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
      const o = chunk.replace(/^[^0-9A-Za-zÀ-ÿ]+|[^0-9A-Za-zÀ-ÿ]+$/g, '');
      fs.forEach((f, i) => out.push({ o: fs.length === 1 ? o : f, f, brk: i === fs.length - 1 ? /[.,;:!?)]$/.test(chunk) : true }));
    }
    return out;
  }
  // Where each keyword sits among the words: [{i: first word, k: words, kw}], as keywordHits finds them.
  function wordHits(W, keywords) {
    const out = [];
    for (const kw of keywords) {
      const star = kw.endsWith('*'), ks = (star ? kw.slice(0, -1) : kw).split(' ');
      for (let i = 0; i + ks.length <= W.length; i++) {
        if (ks.every((k, j) => (star && j === ks.length - 1 ? W[i + j].f.startsWith(k) : W[i + j].f === k))) { out.push({ i, k: ks.length, kw }); break; }
      }
    }
    return out.sort((a, b) => a.i - b.i || b.k - a.k);
  }
  // Words that never belong to the name of an interest: an own-words phrase stops before them.
  const NOT_NAME = new Set(('el la los las un una unos unas mi mis tu tus su sus me te se le lo que porque pero y e o u ni con sin para por en a al como '
    + 'cuando donde mas muy hoy ayer manana todo toda todos todas no si ya solo sobre entre hasta desde hace es son era fue soy estoy esta estan tengo trabajo '
    + 'estudio hago voy veo juego mucho harto bastante tambien ahora siempre nunca cada veces vez dia dias semana semanas fin fines lunes martes miercoles '
    + 'jueves viernes sabado sabados domingo domingos uno dos tres cuatro cinco seis siete ocho nueve diez anos ano tiempo aqui alla alli casi poco').split(' '));
  /* The learner's own words for a hit: the keyword's words as written and, for a broad match (more), one more word when it names the thing
     ("marketing digital"), and "de …" once ("abogada de familia"). Never past punctuation. */
  function ownWords(W, hit, more) {
    let end = hit.i + hit.k;
    const free = j => j < W.length && !W[j - 1].brk && !NOT_NAME.has(W[j].f) && !/^\d/.test(W[j].f);
    const de = j => j < W.length && !W[j - 1].brk && (W[j].f === 'de' || W[j].f === 'del');
    if (more && free(end) && !de(end)) end++;
    if (more && de(end) && free(end + 1) && !de(end + 1)) end += 2;
    const w = W.slice(hit.i, end).map(x => x.o).join(' ').slice(0, 40).trim();
    return w.slice(0, 1).toUpperCase() + w.slice(1);
  }
  /* What a text matched, in the learner's words: [{t: topic id, w: their words, b: 1 for a broad match}], topics
     in the order of matchTopics. A topic gives one entry for what is the topic itself and one for each broad
     keyword (two at most). A broad keyword inside words another topic has as its own (a topic written since for
     "marketing digital") is not broad any more. */
  function finds(text, catalogue) {
    const W = textWords(text), per = {}, own = [];
    for (const t of catalogue.topics) {
      const hits = wordHits(W, t.keywords || []), broad = new Set(t.broad || []);
      if (!hits.length) continue;
      per[t.id] = hits.map(h => Object.assign(h, { b: broad.has(h.kw) }));
      for (const h of per[t.id]) if (!h.b) own.push(Object.assign({ t: t.id }, h));
    }
    const out = [];
    for (const id of matchTopics(text, catalogue)) {
      const hits = per[id] || [], first = hits.find(h => !h.b), seen = new Set();
      const wide = hits.filter(h => h.b && !own.some(s => s.i < h.i + h.k && h.i < s.i + s.k && (s.t !== id || s.k > h.k)));
      if (first || !wide.length) out.push({ t: id, w: ownWords(W, first || hits[0]), b: 0 });
      let end = 0;   // a keyword inside the words already taken ("guardia de seguridad") is the same interest
      for (const h of wide) {
        const w = ownWords(W, h, true);
        if (h.i >= end && seen.size < 2 && !seen.has(normText(w))) { seen.add(normText(w)); out.push({ t: id, w, b: 1 }); end = h.i + w.split(' ').length; }
      }
    }
    return out;
  }
  // The same for the interest rows of the generic topic: [{t: 'row:<id>', w, b: 0}].
  function findRows(text, interests) {
    const W = textWords(text);
    return matchInterests(text, interests).map(id => ({ t: 'row:' + id, w: ownWords(W, wordHits(W, interests.rows.find(r => r.id === id).keywords)[0]), b: 0 }));
  }

  /* What the page reports to the generator for this learner: the interest row they matched (their classes use the
     generic topic), or the free text when nothing matched. null when there is nothing to report. */
  /* The learner's own words for the topics and the row they have, read again from what they wrote in the first
     run: for a profile from before the words were kept (ownV 0), so that an interest that went silently to a broad
     topic is said, and asked for, the next time they come. */
  function ownFromAbout(user, catalogue, interests) {
    const t = finds(user.about || '', catalogue).filter(o => user.topics.includes(o.t) && (o.t !== 'pets' || !petGone(user)));
    return t.concat(findRows(user.about || '', interests).filter(o => user.interests[0] === o.t.slice(4))).slice(0, 8);
  }
  function genWants(user) {
    const out = [];
    for (const o of user.own || []) {   // a broad match, or words that matched nothing: a topic of their own, in their words
      if (!o || !o.b || o.n || typeof o.w !== 'string' || !o.w.trim() || (o.t && !user.topics.includes(o.t))) continue;
      const id = 'w:' + normText(o.w).trim();
      if (!out.some(x => x.id === id)) out.push({ id, w: o.w, near: o.t || '', body: o.t ? { text: o.w, near: o.t } : { text: o.w } });
    }
    if (user.interests.length) out.push({ id: 'row:' + user.interests[0], near: 'my-interest', body: { row: user.interests[0] } });
    if (user.unmatched && user.about.trim()) out.push({ id: 'about', near: '', w: clip(user.about, 40), body: { text: user.about.trim().slice(0, 200) } });
    return out;
  }
  // The next one to ask for: the first not asked yet (user.asked). One request at a time per learner.
  const genNext = user => genWants(user).find(w => !(user.asked || []).includes(w.id)) || null;
  const genReport = user => { const w = genNext(user); return w ? w.body : null; };

  return Object.assign(YE, { textWords, finds, findRows, ownFromAbout, genWants, genNext, genReport });
});
