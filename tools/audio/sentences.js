#!/usr/bin/env node
/* Every English text the page can say that does not depend on what a learner types: each phrase, question, reply,
   word and example of every lesson, in every combination of its choice slots, the lines of the surprise postcards and
   the English captions of the stamps (and "he's"/"she's", "his"/"her",
   and every interest of the generic topic). A text with a typed name ({petname}, {name}) is left to the phone's
   own voice.

     node tools/audio/sentences.js [--site https://…] > all.json

   Reads content/ of the repository; with --site also the topics the lesson generator published there
   (content/generated/catalogue.json and their lessons). Prints {count, sentences: [{id, text}], groups: {lesson
   id or "_shared": [ids]}}, sorted by id. The page's own code fills the slots (js/logic.js) and names the files
   (js/audiokey.js). */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const L = require(path.join(ROOT, 'js', 'logic.js'));
const B = require(path.join(ROOT, 'js', 'bitacora.js'));
const audioKey = require(path.join(ROOT, 'js', 'audiokey.js'));
const MAX_PER_TEMPLATE = 2000;   // a phrase with more combinations than this is reported, never silently cut
/* SAMPLE of js/app/setup.js, played by the speed setting; "He" and "She", the word of «Palabras nuevas» a lesson with
   {he} shows as the person is (js/logic.js, wordsByPhrase: a lesson lists "He", and for «ella» it is "She", which no
   lesson writes: content tester C-7, audio tester U-2). */
const EXTRA = ['Hello. This is your English class.', 'He', 'She'];

const out = new Map(), groups = {}, skipped = { typed: 0, tooMany: [] };
let group = '_shared';   // the index file a text is listed in: its lesson's, or the shared one
// voice 'b': the second person of a conversation ("Escucha a alguien"), rendered with another voice.
const add = (text, voice) => {
  text = String(text).replace(/\s+/g, ' ').trim();
  if (!text || /[{}\[\]_]/.test(text) || text.length > 300 || !/[A-Za-z0-9]/.test(text)) return;
  text = text.slice(0, 1).toUpperCase() + text.slice(1);
  voice = voice === 'b' ? 'b' : 'a';
  const id = audioKey(text, voice), was = out.get(id);
  if (was && (was.text !== text || was.voice !== voice)) throw new Error(`two texts share the key ${id}: «${was.text}» and «${text}»`);
  out.set(id, { text, voice });
  (groups[group] = groups[group] || new Set()).add(id);
};
// Every string under a key "en", anywhere in a JSON value.
const templates = (v, found) => {
  if (Array.isArray(v)) v.forEach(x => templates(x, found));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'en' && typeof x === 'string') found.add(x); else templates(x, found); }
  return found;
};
function lesson(raw, rows) {
  if (!raw || typeof raw.id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(raw.id)) return;
  group = raw.id;
  const variants = [null].concat(Object.keys(raw.variants || {}));
  for (const vid of variants) for (const g of ['she', 'he', '']) {
    const les = L.lessonFor(raw, g, vid), slots = les.slots || [];
    // What each slot can be in English: the options of a choice, both persons, every interest row. null: typed.
    const values = id => {
      if (L.RESERVED[id]) return [L.RESERVED[id].he.en, L.RESERVED[id].she.en];
      if (id === 'thing' || id === 'do') return rows.map(r => r[id].en);
      const s = slots.find(x => x.id === id);
      return s && s.type === 'choice' ? [...new Set(s.options.map(o => o.en))] : null;
    };
    const expand = (tpl, voice) => {
      const ids = [...new Set(L.slotsIn(tpl))], lists = ids.map(values);
      if (lists.some(x => !x)) { skipped.typed++; return; }
      const n = lists.reduce((a, x) => a * x.length, 1);
      if (n > MAX_PER_TEMPLATE) { skipped.tooMany.push(`${les.id}: ${tpl} (${n})`); return; }
      const walk = (k, V) => { if (k === ids.length) return add(L.fill(tpl, V), voice); for (const x of lists[k]) walk(k + 1, Object.assign({}, V, { [ids[k]]: x })); };
      walk(0, {});
    };
    for (const tpl of templates(les, new Set())) expand(tpl, 'a');
    // The lines the second person says in "Escucha a alguien" are also rendered in voice b (js/app/hear.js).
    for (const x of ((les.listen || {}).lines || [])) if (x && x.who === 'b' && typeof x.en === 'string') expand(x.en, 'b');
    // So are the questions of «Conversa»: the friend's voice notes of «Arma la conversación» (js/chat.js).
    for (const q of les.dialogue || []) if (q && typeof q.en === 'string') expand(q.en, 'b');
  }
}
const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8'));
/* The surprise postcards (content/postcards.json, played by js/app/bitacora.js on «Hoy» and in «Mi bitácora», outside
   any class, so their texts go to the shared index the page loads at start): every card under any key of the file
   ("topics" today, "categories" or another tomorrow) is {"l": [[English, Spanish], ...]}. Returns the English lines. */
function postcardLines(v, found) {
  if (Array.isArray(v)) v.forEach(x => postcardLines(x, found));
  else if (v && typeof v === 'object') {
    if (Array.isArray(v.l)) for (const pair of v.l) { if (Array.isArray(pair) && typeof pair[0] === 'string') found.push(pair[0]); }
    for (const [k, x] of Object.entries(v)) if (k !== 'l') postcardLines(x, found);
  }
  return found;
}
/* The English captions of the stamps of «Mi bitácora» (js/bitacora.js, wordOf): a tap on a stamp or on its caption says
   the word (tester round 3, p10). Like the postcards they are said outside any class, so they go to the shared index
   the page loads at start: the page found a word only while a lesson whose index held it was loaded, and most had none
   (tester round 4, m2). Each is said as the page says it («BOOKS» is "Books"): every caption with a Spanish gloss, the
   stamps' own (content/stamps.json), each interest row's thing, and (generated) each topic the generator published,
   by its English name or its id («gen-digital-marketing»: "Digital marketing"). */
const said = caption => (B.wordOf(caption, '-') || {}).en || '';
function captionWords(stamps, rows, generated) {
  const out = new Set(Object.keys(B.GLOSS).map(said));
  const walk = v => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (typeof v.label_en === 'string') out.add(said(v.label_en)); Object.values(v).forEach(walk); } };
  walk(stamps);
  for (const r of rows) if (r && r.thing && typeof r.thing.en === 'string') out.add(said(r.thing.en));
  for (const t of generated || []) if (t && typeof t.id === 'string') out.add(said(t.name_en || t.id.replace(/^gen-/, '').replace(/-/g, ' ')));   // as js/bitacora.js, enOfId
  out.delete('');
  return [...out];
}
async function main() {
  const site = (process.argv.includes('--site') ? process.argv[process.argv.indexOf('--site') + 1] : '').replace(/\/$/, '');
  const interests = readJSON(path.join(ROOT, 'content', 'interests.json'));
  const rows = interests.rows || [];
  for (const t of templates(interests, new Set())) add(t);
  for (const t of templates(readJSON(path.join(ROOT, 'content', 'catalogue.json')), new Set())) add(t);
  EXTRA.forEach(t => add(t));
  const cards = path.join(ROOT, 'content', 'postcards.json');
  let postcards = 0;
  if (fs.existsSync(cards)) for (const t of postcardLines(readJSON(cards), [])) { add(t); postcards++; }
  const stampsFile = path.join(ROOT, 'content', 'stamps.json');
  const captions = captionWords(fs.existsSync(stampsFile) ? readJSON(stampsFile) : {}, rows);
  captions.forEach(t => add(t));
  const dir = path.join(ROOT, 'content', 'lessons');
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json')).sort()) lesson(readJSON(path.join(dir, f)), rows);
  let generated = 0;
  if (site) {
    // Topics the generator published: read from the site, as the page does. A failure here never stops the render
    // of the repository's own lessons.
    try {
      const get = async p => { const r = await fetch(site + '/' + p, { cache: 'no-store' }); if (!r.ok) throw new Error(p + ': ' + r.status); return r.json(); };
      const cat = await get('content/generated/catalogue.json');
      group = '_shared';   // their stamps' captions, said outside any class
      for (const w of captionWords({}, [], (cat.topics || []).filter(t => /^gen-[a-z0-9]+(-[a-z0-9]+)*$/.test((t && t.id) || '')))) if (!captions.includes(w)) { add(w); captions.push(w); }
      for (const t of cat.topics || []) {
        if (!/^gen-[a-z0-9]+(-[a-z0-9]+)*$/.test(t.id || '') || !Array.isArray(t.lessons)) continue;
        for (const n of t.lessons) { try { lesson(await get(`content/generated/${t.id}/${t.id}-${n}.json`), rows); generated++; } catch (e) { process.stderr.write(`generated lesson skipped: ${e.message}\n`); } }
      }
    } catch (e) { process.stderr.write(`generated topics not read: ${e.message}\n`); }
  }
  const sentences = [...out].map(([id, v]) => (v.voice === 'b' ? { id, text: v.text, voice: 'b' } : { id, text: v.text })).sort((a, b) => (a.id < b.id ? -1 : 1));
  process.stderr.write(`${sentences.length} sentences; ${skipped.typed} templates with a typed name left to the phone's voice; ${generated} generated lessons read; ${postcards} postcard lines; ${captions.length} stamp captions\n`);
  if (skipped.tooMany.length) { process.stderr.write('too many combinations:\n' + [...new Set(skipped.tooMany)].join('\n') + '\n'); process.exit(1); }
  process.stdout.write(JSON.stringify({ count: sentences.length, sentences, groups: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, [...v].sort()])) }) + '\n');
}
main().catch(e => { console.error(e); process.exit(1); });
