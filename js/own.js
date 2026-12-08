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
  const ARTICLE = new Set(['el', 'la', 'los', 'las']);
  /* The learner's own words for a hit: the keyword's words as written and, for a broad match or an interest row
     (more), one more word when it names the thing ("marketing digital", "historia militar"), and "de …" once, with
     its article ("abogada de familia", "historia de la guerra"). Never past punctuation. */
  function ownWords(W, hit, more) {
    let end = hit.i + hit.k;
    const free = j => j < W.length && !W[j - 1].brk && !NOT_NAME.has(W[j].f) && !/^\d/.test(W[j].f);
    const de = j => j < W.length && !W[j - 1].brk && (W[j].f === 'de' || W[j].f === 'del');
    if (more && free(end) && !de(end)) end++;
    if (more && de(end)) {
      const a = W[end].f === 'de' && end + 1 < W.length && !W[end].brk && ARTICLE.has(W[end + 1].f) ? 1 : 0;
      if (free(end + 1 + a) && !de(end + 1 + a)) end += 2 + a;
    }
    const w = W.slice(hit.i, end).map(x => x.o).join(' ').slice(0, 40).trim();
    return w.slice(0, 1).toUpperCase() + w.slice(1);
  }
  /* What a text matched, in the learner's words: [{t: topic id, w: their words, b: 1 for a broad match}], topics
     in the order of matchTopics. A topic gives one entry for what is the topic itself and one for each broad
     keyword (two at most). A broad keyword inside words another topic has as its own (a topic written since for
     "marketing digital") is not broad any more. drop: spans of words that belong to a longer keyword elsewhere
     (placeText: «mundial» inside «la segunda guerra mundial», the row of history), whose hits are left out. */
  function finds(text, catalogue, drop) {
    const W = textWords(text), per = {}, own = [];
    const dropped = h => (drop || []).some(x => x.k > h.k && x.i <= h.i && h.i + h.k <= x.i + x.k);
    for (const t of catalogue.topics) {
      const hits = wordHits(W, t.keywords || []).filter(h => !dropped(h)), broad = new Set(t.broad || []);
      if (!hits.length) continue;
      per[t.id] = hits.map(h => Object.assign(h, { b: broad.has(h.kw) }));
      for (const h of per[t.id]) if (!h.b) own.push(Object.assign({ t: t.id }, h));
    }
    const out = [];
    for (const id of matchTopics(text, catalogue)) {
      const hits = per[id] || [], first = hits.find(h => !h.b), seen = new Set();
      if (!hits.length) continue;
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
  // The same for the interest rows of the generic topic: [{t: 'row:<id>', w, b: 0}], in their words ("Historia de la guerra").
  function findRows(text, interests) {
    const W = textWords(text);
    return matchInterests(text, interests).map(id => ({ t: 'row:' + id, w: ownWords(W, wordHits(W, interests.rows.find(r => r.id === id).keywords)[0], true), b: 0 }));
  }
  /* Where a whole text goes: its topics and interest rows, in the order of matchTopics and matchInterests, where words
     that a longer keyword of the other list covers count for that one only: «ciencia ficción» is the reading topic,
     not the row of science; «la segunda guerra mundial» is the row of history, not soccer's «mundial». So between two
     topics: one interest takes one topic. «Marketing digital», a topic written for those words, takes them from the
     office topic's broad «marketing», and words two topics match alike go to the first (tester round 3, M6). */
  function placeText(text, catalogue, interests) {
    const W = textWords(text);
    const of = (ids, list) => ids.map(id => ({ id, hits: wordHits(W, (list.find(x => x.id === id) || {}).keywords || []) }));
    const th = of(matchTopics(text, catalogue), catalogue.topics), rh = of(matchInterests(text, interests), interests.rows);
    const covered = (h, others) => others.some(o => o.hits.some(x => x.k > h.k && x.i <= h.i && h.i + h.k <= x.i + x.k));
    const keep = (mine, others) => mine.filter(m => !m.hits.length || !m.hits.every(h => covered(h, others))).map(m => m.id);
    const rows = keep(rh, th), topics = [];
    for (const m of th) {
      const taken = h => covered(h, rh.concat(th.filter(o => o !== m))) || th.some(o => topics.includes(o.id) && o.hits.some(x => x.i === h.i && x.k === h.k));
      if (!m.hits.length || !m.hits.every(taken)) topics.push(m.id);
    }
    return { topics, rows, rowSpans: rh.filter(r => rows.includes(r.id)).flatMap(r => r.hits.map(h => ({ i: h.i, k: h.k }))) };
  }
  /* The topics a first run starts with (js/app/setup.js): the topic page the learner came from first (pre), then the
     order of placeText, up to max. The rest (later) is never dropped without a word: the topics screen says it in the
     learner's words and offers it there (tester round 3, M6). */
  function firstRunTopics(ids, pre, max) {
    const order = pre ? [pre].concat(ids.filter(id => id !== pre)) : ids.slice();
    return { topics: order.slice(0, max), later: order.slice(max) };
  }

  /* ---------- Words that went nowhere ---------- */
  // Words that open a list item and never name an interest: greetings, the learner's life ("vivo en…"), people.
  const NOT_INTEREST = new Set(('hola buenas buenos gracias saludos chao bueno ok okay nombre llamo soy estoy tengo tenia tuve vivo vivi '
    + 'trabajo trabaje estudio estudie quiero queria quisiera necesito busco aprendo hablo uso hago hice voy fui era juego veo leo escucho '
    + 'salgo puedo podria esto eso esa ese algo nada cosa cosas gente persona personas ingles senor senora marido esposa esposo '
    + 'amigo amiga vecino vecina jefe jefa ano anos edad '
    // a word of a pair that is not a thing ("en blanco y negro", "tranquilo y feliz", "más o menos")
    + 'blanco blanca negro negra rojo roja azul verde amarillo gris feliz tranquilo tranquila contento contenta solo sola '
    + 'cansado cansada bueno buena malo mala nuevo nueva viejo vieja grande chico chica mejor peor bien mal menos '
    // a verb that says nothing yet ("me gusta estar tranquilo")
    + 'estar ser hacer tener ir salir pasar quedarme quedarse').split(' '));
  const LIKE_VERB = new Set('gusta gustan gustaba gustaban gustaria encanta encantan encantaba interesa interesan apasiona apasionan fascina fascinan'.split(' '));
  const LEAD = new Set('me tambien ademas y e mucho muchisimo harto bastante amo adoro disfruto el la los las'.split(' '));
  const FAN = new Set(['fan', 'fanatico', 'fanatica']);
  const likes = W => W.some((x, j) => (LIKE_VERB.has(x.f) && j > 0 && W[j - 1].f === 'me') || ['amo', 'adoro', 'disfruto'].includes(x.f) || FAN.has(x.f));
  const PREP = new Set(['de', 'del', 'a', 'al', 'en', 'con', 'por', 'para', 'sobre', 'entre', 'sin', 'como', 'que']);
  /* The items of a list that matched no topic and no interest row: «las conspiraciones» in "me gusta la historia de
     la guerra, las conspiraciones y el ruso que escribe ciencia ficción". [{t: '', w, b: 1}] in the order written,
     three at most: said where they were typed, kept, and asked for as a topic of their own, as «Mis temas» does
     with words that match nothing. A list item is cut at commas, "y", "o", "también" and at an article that does not
     follow a preposition ("la guerra las conspiraciones" is two; "la historia de la guerra" is one). It counts when
     it opens with an article or a liking ("me gusta…", "soy fan de…"), or when what matched nothing in its sentence
     is short items ("guerra y conspiraciones", "historia de la guerra, conspiraciones y el ruso que escribe…");
     never when it opens with a greeting, a possessive, a verb of the learner's life or a word of a pair that is not
     a thing ("hola", "mi señora", "vivo en Viña", "en blanco y negro"). Its words: up to four, as written, until an empty word
     ("conspiraciones que veo" is «Conspiraciones»). */
  function strays(text, catalogue, interests) {
    const out = [];
    for (const sentence of String(text).split(/[.;!?¡¿\n]+/)) {
      const items = sentence.split(/[,:()]|\s+(?:y|e|o|u|ni|pero|aunque|tambi[eé]n|adem[aá]s)\s+/i).map(s => s.trim()).filter(Boolean);
      // a bare list: what matched nothing in it is short ("historia de la guerra, conspiraciones y el ruso que…")
      const bare = items.every(s => textWords(s).length <= 4 || matchTopics(s, catalogue).length || matchInterests(s, interests).length);
      for (const item of items) {
        const all = textWords(item), parts = [];
        all.forEach((x, j) => { if (!parts.length || (ARTICLE.has(x.f) && j > 0 && !PREP.has(all[j - 1].f))) parts.push([]); parts[parts.length - 1].push(x); });
        for (const W of parts) {
          if (out.length >= 3 || !(bare || ARTICLE.has(W[0].f) || likes(W))) continue;
          const words = W.map(x => x.o).join(' ');
          if (matchTopics(words, catalogue).length || matchInterests(words, interests).length) continue;
          // after "soy fan de", "soy fanática de las": what follows
          const fan = W.findIndex((x, j) => FAN.has(x.f) && j + 1 < W.length && (W[j + 1].f === 'de' || W[j + 1].f === 'del'));
          let i = fan >= 0 ? fan + 2 : 0;
          while (i < W.length && (LEAD.has(W[i].f) || LIKE_VERB.has(W[i].f))) i++;
          if (i >= W.length || NOT_INTEREST.has(W[i].f) || NOT_NAME.has(W[i].f) || /^\d/.test(W[i].f) || W[i].f.length < 4) continue;
          let end = i;
          while (end < W.length && end - i < 4 && (end === i || !W[end - 1].brk)) {
            const f = W[end].f;
            if (end > i && (f === 'de' || f === 'del')) {
              const n = end + 1 + (f === 'de' && end + 1 < W.length && ARTICLE.has(W[end + 1].f) ? 1 : 0);
              if (n < W.length && !NOT_NAME.has(W[n].f) && !/^\d/.test(W[n].f) && n - i < 5) { end = n + 1; continue; }
              break;
            }
            if (NOT_NAME.has(f) || /^\d/.test(f)) break;
            end++;
          }
          const w0 = W.slice(i, end).map(x => x.o).join(' ').slice(0, 40).trim(), w = w0.slice(0, 1).toUpperCase() + w0.slice(1);
          if (w && !out.some(o => normText(o.w) === normText(w))) out.push({ t: '', w, b: 1 });
        }
      }
    }
    return out;
  }
  /* The learner's own words for the topics and the row they have, read again from what they wrote in the first
     run: for a profile from before the words were kept (ownV 0), so that an interest that went silently to a broad
     topic is said, and asked for, the next time they come. */
  function ownFromAbout(user, catalogue, interests) {
    const t = finds(user.about || '', catalogue).filter(o => user.topics.includes(o.t) && (o.t !== 'pets' || !petGone(user)));
    return t.concat(findRows(user.about || '', interests).filter(o => user.interests[0] === o.t.slice(4))).slice(0, 8);
  }

  /* The topics a first run left for later, past its first eight ({t, w, b}: the topic, the learner's words for it and
     whether it is broad, as finds gives them), read again from what the learner wrote: for a profile from before they
     were kept (ownV under 2), so that «Lo sumas cuando quieras en «Sobre mí»» is true for it too (tester round 4, p5).
     Only what the first run would have left: none when the text named eight topics or fewer, nor one already theirs. */
  function laterFromAbout(user, catalogue, interests, max) {
    const gone = petGone({ about: user.about || '', gates: {} }), place = placeText(user.about || '', catalogue, interests);
    const ids = place.topics.filter(id => id !== 'pets' || !gone);
    const later = firstRunTopics(ids, '', max || 8).later.filter(id => !(user.topics || []).includes(id));
    const found = finds(user.about || '', catalogue, place.rowSpans);
    return later.map(id => { const o = found.find(x => x.t === id); return { t: id, w: o ? o.w : '', b: o && o.b ? 1 : 0 }; });
  }

  /* ---------- What is asked of the lesson generator ---------- */
  /* Everything this learner wants a topic of their own for, in the order it is asked: their words that went to a
     broad topic, the interest row their classes use (in their words, when they wrote it), words that matched nothing
     (a list item of the first run, «Mis temas»), and the whole text when nothing at all matched and no item of it
     was kept. */
  function genWants(user) {
    const out = [], free = [];
    for (const o of user.own || []) {   // a broad match, or words that matched nothing: a topic of their own, in their words
      if (!o || !o.b || o.n || typeof o.w !== 'string' || !o.w.trim() || (o.t && !user.topics.includes(o.t))) continue;
      const id = 'w:' + normText(o.w).trim();
      if (!out.concat(free).some(x => x.id === id)) (o.t ? out : free).push({ id, w: o.w, near: o.t || '', body: o.t ? { text: o.w, near: o.t } : { text: o.w } });
    }
    if (user.interests.length) {
      const mine = (user.own || []).find(o => o && o.t === 'row:' + user.interests[0] && typeof o.w === 'string' && o.w.trim());
      out.push(Object.assign({ id: 'row:' + user.interests[0], near: 'my-interest', body: { row: user.interests[0] } }, mine ? { w: mine.w } : {}));
    }
    out.push(...free);
    const about = normText(user.about || '');
    if (user.unmatched && user.about.trim() && !free.some(x => about.includes(normText(x.w)))) out.push({ id: 'about', near: '', w: clip(user.about, 40), body: { text: user.about.trim().slice(0, 200) } });
    return out;
  }
  // The next one to ask for: the first not asked yet (user.asked). One request at a time per learner.
  const genNext = user => genWants(user).find(w => !(user.asked || []).includes(w.id)) || null;
  const genReport = user => { const w = genNext(user); return w ? w.body : null; };

  /* The states of a request as the page keeps them (user.gen, js/app/generated.js). GEN_AGAIN: it may still change,
     so it is asked again on a later day, without the learner. */
  const GEN_WAIT = ['queued', 'running'], GEN_AGAIN = ['failed', 'capped', 'busy', 'unknown'];
  const GEN_BAD = ['declined', 'rejected', 'failed-review', 'withdrawn'].concat(GEN_AGAIN);
  const GEN_QUIET_TRIES = 2;
  // A request the learner has not had the last word about: being written, ready and not yet taken or left, or
  // ended badly and not yet read. g.err: the request itself did not get through.
  const genOpen = g => !!g && (!!g.err || (g.on === true && (GEN_WAIT.includes(g.state)
    || (g.state === 'ready' && !!g.topic && g.topic !== g.use && g.topic !== g.no) || (GEN_BAD.includes(g.state) && !g.ok))));
  /* What the page reports today, or null: {want, quiet}. A request that did not get through, or ended in a way that
     may change, is asked again on a later day. So is one whose note the learner read («Entendido», g.ok): the note
     promised it ("Lo intentamos de nuevo otro día, sin que hagas nada"). That retry is quiet (home says nothing while
     it is written, nor if it fails again; a published topic is still announced), at most GEN_QUIET_TRIES times
     (g.retry); one held at the month's cap (capped) every day until it starts, as every new interest waits alike until
     the month has room (backend/app.py, NEW_TOPIC_RESERVE_USD). Meanwhile the next interest waits. Otherwise the next
     interest not asked yet. now: the learner's own action, so today's try does not count. */
  function genAsk(user, day, now) {
    const g = user.gen || {};
    const want = g.src ? genWants(user).find(w => w.id === g.src) : null;
    const quiet = !!want && !!g.ok && (!!g.err || (g.on === true && GEN_AGAIN.includes(g.state))) && ((g.retry || 0) < GEN_QUIET_TRIES || g.state === 'capped');
    if (genOpen(g) || quiet) {
      if (!want || g.tried === day || (g.ok && !quiet) || !(g.err || GEN_AGAIN.includes(g.state))) return null;
      return { want, quiet };
    }
    const next = genNext(user);
    return next && (now || g.tried !== day) ? { want: next, quiet: false } : null;
  }

  return Object.assign(YE, { textWords, finds, findRows, placeText, firstRunTopics, strays, ownFromAbout, laterFromAbout, genWants, genNext, genReport,
    GEN_WAIT, GEN_AGAIN, GEN_BAD, genOpen, genAsk });
});
