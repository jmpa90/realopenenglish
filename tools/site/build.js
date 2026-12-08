#!/usr/bin/env node
/* The public pages: one landing page per topic of the catalogue (/temas/<slug>/), the topic index (/temas/), the
   blog (/blog/ and /blog/<slug>/), sitemap.xml and robots.txt. Static HTML, no build step at runtime: CI runs this
   before the browser walk and before the upload (.github/workflows/ci.yml); tests/local_server.py runs it on start.

     node tools/site/build.js [--out site]     write the pages (site/ is not in the repository)
     node tools/site/build.js --check          also fail on a missing sharing image, a broken link, a long title
     node tools/site/build.js --rebase         after a change of base in config.json: rewrite the hand-written pages

   Every English example is a real phrase of a lesson, filled by the page's own js/logic.js; its audio file is the
   one the lesson plays (js/audiokey.js, tools/audio/), and js/pages.js plays it, or the phone's voice until the
   file exists. The words of the pages are in tools/site/topics.json and tools/site/articles/. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const L = require(path.join(ROOT, 'js', 'logic.js'));
const audioKey = require(path.join(ROOT, 'js', 'audiokey.js'));
const { esc, page, phraseCard } = require('./layout');

const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const cfg = read('tools/site/config.json');
const cat = read('content/catalogue.json');
const rows = read('content/interests.json').rows || [];
const T = read('tools/site/topics.json');
const AUDIO_DIR = '/' + /const AUDIO_DIR = '([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'js/app/audio.js'), 'utf8'))[1];
const HAND_WRITTEN = ['index.html', 'privacidad.html', 'terminos.html'];
const problems = [];
const problem = m => problems.push(m);

/* ---------- Real phrases ---------- */
const lessonCache = {};
const lessonOf = id => lessonCache[id] || (lessonCache[id] = read(`content/lessons/${id}.json`));
/* "soccer-1/p2 team=Colo-Colo": the phrase p2 of soccer-1 with its slots filled (a choice by its English, the
   first option when not given; thing and do by a row of interests.json). */
function phrase(spec) {
  const [ref, ...pairs] = spec.trim().split(/\s+(?=[a-z]+=)/);
  const [lid, pid] = ref.split('/');
  const raw = lessonOf(lid), les = L.lessonFor(raw, '', null);
  const item = (les.phrases || []).find(p => p.id === pid);
  if (!item) throw new Error(`${spec}: no phrase ${pid} in ${lid}`);
  const want = Object.fromEntries(pairs.map(p => [p.slice(0, p.indexOf('=')), p.slice(p.indexOf('=') + 1)]));
  const tv = {}, used = L.slotsIn(item.en + ' ' + item.es);
  let ctx = null;
  for (const id of used) {
    if (id === 'thing' || id === 'do') { ctx = { row: rows.find(r => r.id === (want.thing || want.do)) || rows[0] }; continue; }
    const s = (les.slots || []).find(x => x.id === id);
    if (!s || s.type !== 'choice') throw new Error(`${spec}: the slot ${id} is typed by the learner, not a phrase for a page`);
    const o = want[id] ? s.options.find(x => x.en === want[id]) : s.options[0];
    if (!o) throw new Error(`${spec}: ${id} has no option «${want[id]}»`);
    tv[id] = o.k || o.en;
  }
  const r = L.fillItem(item, L.valuesFor(les, tv, ctx), les);
  if (!r.ok || /[[\]{}]/.test(r.en + r.es + r.say)) throw new Error(`${spec}: not fully filled: ${r.en} | ${r.es} | ${r.say}`);
  const en = r.en.replace(/\s+/g, ' ').trim();
  return { en, es: r.es, say: r.say, lesson: lid, key: audioKey(en) };
}

/* ---------- Articles ---------- */
// An article: tools/site/articles/NN-slug.html, a JSON head in a comment, then the body. A line that is only
// [[lesson/phrase slot=value]] becomes a phrase card; cards on consecutive lines share one group.
function articles() {
  const dir = path.join(ROOT, 'tools/site/articles');
  return fs.readdirSync(dir).filter(f => f.endsWith('.html')).sort().map(f => {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = /^<!--([\s\S]*?)-->\s*/.exec(src);
    if (!m) throw new Error(f + ': no head');
    const a = JSON.parse(m[1]);
    a.slug = f.replace(/^\d+-/, '').replace(/\.html$/, '');
    let body = src.slice(m[0].length), used = [];
    body = body.replace(/(?:^[ \t]*\[\[[^\]]+\]\][ \t]*\n?)+/gm, block => {
      const cards = block.trim().split('\n').map(l => { const p = phrase(l.trim().slice(2, -2)); used.push(p); return phraseCard(p); });
      return `<div class="phrases">\n${cards.join('\n')}\n</div>\n`;
    });
    a.body = body; a.phrases = used;
    a.words = body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    return a;
  });
}

/* ---------- Pages ---------- */
const out = [];   // {path, html, image, lastmod}
const topicById = id => cat.topics.find(t => t.id === id);
const lessonsOf = id => fs.readdirSync(path.join(ROOT, 'content/lessons')).filter(f => new RegExp(`^${id}-\\d+\\.json$`).test(f)).length;
const ORG = { '@type': 'Organization', '@id': cfg.base + '/#org', name: cfg.name, url: cfg.base + '/', logo: cfg.base + '/assets/og/logo.png' };
const START = id => (topicById(id).kind === 'generic' ? '/' : `/?empezar=${id}`);
const KIND = { hobby: 'Lo que te gusta', life: 'Tu vida', job: 'Tu trabajo', generic: 'Otra cosa' };
const goal = s => s.replace(/^Vas a poder (decir en inglés |decir |contar |)/, '').replace(/^./, c => c.toUpperCase());
const date = s => new Date(s + 'T12:00:00Z').toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function topicPage(t, arts) {
  const c = topicById(t.id), n = lessonsOf(t.id), firsts = [1, 2, 3].map(k => lessonOf(`${t.id}-${k}`));
  const ps = t.phrases.map(phrase), related = arts.filter(a => (a.topics || []).includes(t.id));
  const p = `/temas/${t.slug}/`;
  const body = `<p><span class="badge"><span aria-hidden="true">${c.emoji}</span> ${esc(c.name_es)}</span></p>
<h1>${esc(t.h1)}</h1>
<p class="lead">${esc(t.lead)}</p>
<h2>Tres frases de las clases</h2>
<p class="soft small">Son frases de las primeras clases, tal como aparecen. Toca el botón amarillo para escucharlas; debajo va cómo se leen, con letras del castellano.</p>
<div class="phrases">${ps.map(x => phraseCard(Object.assign({ from: `De la clase «${lessonOf(x.lesson).title_es}»` }, x))).join('\n')}</div>
<h2>Lo que vas a poder decir</h2>
<ul>${firsts.map(l => `<li><b>${esc(l.title_es)}.</b> ${esc(goal(l.goal_es))}</li>`).join('')}</ul>
<p>${c.kind === 'generic' ? 'Estas tres clases se arman con lo que tú nos cuentes que te gusta, y después siguen con tu día a día.' : `Hay ${n} clases escritas a mano sobre ${esc(t.about)}. Las demás clases hablan de tu día a día o de tu familia, con la misma gramática de esa semana.`}</p>
<h2>Cómo es una clase</h2>
<p>Dura unos seis minutos. Escuchas cada frase lento y a velocidad normal, la dices en voz alta y la armas con tus propias respuestas: ${esc(t.yours)}. Nadie te pone nota.</p>
<p class="cta"><a class="btn btn-primary" href="${START(t.id)}">${esc(t.cta)}</a></p>
<p class="small soft">Es gratis, sin anuncios y sin crear cuenta: tu avance queda guardado en tu teléfono o computador.</p>
${related.length ? `<h2>Para leer</h2><ul>${related.map(a => `<li><a href="/blog/${a.slug}/">${esc(a.title)}</a></li>`).join('')}</ul>` : ''}
<p><a href="/temas/">Ver todos los temas</a></p>`;
  out.push({ path: p, image: `/assets/og/tema-${t.slug}.png`, html: page({ cfg, path: p, title: t.title, description: t.description, image: `/assets/og/tema-${t.slug}.png`,
    imageAlt: `${t.h1}. Ejemplo: ${ps[0].en}`, section: '/temas/', audioDir: AUDIO_DIR, crumbs: [['/', 'Inicio'], ['/temas/', 'Temas'], [p, c.name_es]], body,
    schema: [{ '@context': 'https://schema.org', '@type': 'Course', name: t.h1, description: t.description, url: cfg.base + p, inLanguage: cfg.lang,
      about: 'Inglés para principiantes', educationalLevel: 'Principiante', isAccessibleForFree: true, provider: ORG,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'CLP', category: 'Free' },
      hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online', courseWorkload: 'PT6M', courseSchedule: { '@type': 'Schedule', repeatFrequency: 'Daily', duration: 'PT6M' } } }] }) });
  return { t, c, ps };
}

function topicsIndex(list) {
  const p = '/temas/';
  const groups = ['hobby', 'life', 'job', 'generic'].map(k => [k, list.filter(x => x.c.kind === k)]).filter(g => g[1].length);
  const body = `<h1>${esc(T.index.h1)}</h1>
<p class="lead">${esc(T.index.lead)}</p>
${groups.map(([k, xs]) => `<h2>${KIND[k]}</h2>
<ul class="grid three">${xs.map(x => `<li><a class="tile" href="/temas/${x.t.slug}/"><span class="emo" aria-hidden="true">${x.c.emoji}</span><b>${esc(x.c.name_es)}</b><span lang="en">${esc(x.ps[0].en)}</span></a></li>`).join('')}</ul>`).join('\n')}
<h2>Preguntas frecuentes</h2>
${T.faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('\n')}
<p class="cta"><a class="btn btn-primary" href="/">Empezar ahora, sin cuenta</a></p>`;
  out.push({ path: p, image: '/assets/og/temas.png', html: page({ cfg, path: p, title: T.index.title, description: T.index.description, image: '/assets/og/temas.png',
    section: p, audioDir: AUDIO_DIR, wide: true, crumbs: [['/', 'Inicio'], [p, 'Temas']], body,
    schema: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: T.index.h1, url: cfg.base + p, inLanguage: cfg.lang, isPartOf: { '@type': 'WebSite', name: cfg.name, url: cfg.base + '/' },
      mainEntity: { '@type': 'ItemList', itemListElement: list.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: `${cfg.base}/temas/${x.t.slug}/`, name: x.t.h1 })) } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: T.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }] }) });
}

function articlePage(a, all) {
  const p = `/blog/${a.slug}/`, img = `/assets/og/blog-${a.slug}.png`, mins = Math.max(2, Math.round(a.words / 200));
  const more = all.filter(x => x !== a).filter(x => (x.topics || []).some(t => (a.topics || []).includes(t))).concat(all.filter(x => x !== a)).filter((x, i, xs) => xs.indexOf(x) === i).slice(0, 3);
  const topicLinks = (a.topics || []).map(id => T.topics.find(t => t.id === id)).filter(Boolean);
  const body = `<article>
<h1>${esc(a.title)}</h1>
<p class="meta"><time datetime="${a.date}">${date(a.date)}</time> · ${mins} minutos de lectura</p>
${a.body}
<p class="cta"><a class="btn btn-primary" href="${topicLinks.length ? START(topicLinks[0].id) : '/'}">${esc(a.cta || 'Probar una clase gratis')}</a></p>
<p class="small soft">Una clase dura unos seis minutos. Es gratis y no necesitas crear cuenta.</p>
</article>
${topicLinks.length ? `<h2>Temas de este artículo</h2><ul>${topicLinks.map(t => `<li><a href="/temas/${t.slug}/">${esc(t.h1)}</a></li>`).join('')}</ul>` : ''}
<h2>Sigue leyendo</h2>
<ul>${more.map(x => `<li><a href="/blog/${x.slug}/">${esc(x.title)}</a></li>`).join('')}</ul>`;
  out.push({ path: p, image: img, lastmod: a.updated || a.date, html: page({ cfg, path: p, title: (a.title + ' · ' + cfg.name).length <= 70 ? `${a.title} · ${cfg.name}` : a.title, description: a.description, image: img, type: 'article',
    published: a.date, modified: a.updated || a.date, section: '/blog/', audioDir: AUDIO_DIR, crumbs: [['/', 'Inicio'], ['/blog/', 'Blog'], [p, a.short || a.title]], body,
    schema: [{ '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.description, image: [cfg.base + img], datePublished: a.date,
      dateModified: a.updated || a.date, inLanguage: cfg.lang, author: ORG, publisher: ORG, mainEntityOfPage: cfg.base + p, wordCount: a.words }] }) });
}

function blogIndex(all) {
  const p = '/blog/';
  const body = `<h1>${esc(T.blog.h1)}</h1>
<p class="lead">${esc(T.blog.lead)}</p>
<ul class="grid">${all.map(a => `<li><a class="tile" href="/blog/${a.slug}/"><b>${esc(a.title)}</b><span>${esc(a.description)}</span></a></li>`).join('')}</ul>`;
  out.push({ path: p, image: '/assets/og/blog.png', lastmod: all.map(a => a.updated || a.date).sort().pop(), html: page({ cfg, path: p, title: T.blog.title, description: T.blog.description,
    image: '/assets/og/blog.png', section: p, audioDir: AUDIO_DIR, wide: true, crumbs: [['/', 'Inicio'], [p, 'Blog']], body,
    schema: [{ '@context': 'https://schema.org', '@type': 'Blog', name: T.blog.h1, url: cfg.base + p, inLanguage: cfg.lang, publisher: ORG,
      blogPost: all.map(a => ({ '@type': 'BlogPosting', headline: a.title, url: `${cfg.base}/blog/${a.slug}/`, datePublished: a.date })) }] }) });
}

function sitemap() {
  const extra = [['/', null], ['/privacidad.html', null], ['/terminos.html', null]];
  const urls = extra.concat(out.map(o => [o.path, o.lastmod]));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([p, d]) =>
    `  <url><loc>${cfg.base}${p}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;
}
// The owner's sample-week links (?semana=) and the API are never crawled; preview/ carries its own noindex.
const robots = () => `User-agent: *\nDisallow: /api/\nDisallow: /auth/\nDisallow: /*?semana=\nDisallow: /*&semana=\n\nSitemap: ${cfg.base}/sitemap.xml\n`;

/* What tools/site/og.js draws: one 1200×630 picture per page, and the logo. */
function cards(list, arts) {
  return [{ file: 'logo.png', logo: true }, { file: 'temas.png', kicker: 'Temas', title: T.index.h1, phrase: phrase('soccer-1/p1') },
    { file: 'blog.png', kicker: 'Blog', title: T.blog.h1 }]
    .concat(list.map(x => ({ file: `tema-${x.t.slug}.png`, kicker: x.c.name_es, title: x.t.h1, phrase: x.ps[0] })))
    .concat(arts.map(a => ({ file: `blog-${a.slug}.png`, kicker: 'Blog', title: a.title, phrase: a.phrases[0] })));
}

function build() {
  const arts = articles().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug < b.slug ? -1 : 1));
  const seen = new Set();
  for (const t of T.topics) { if (!topicById(t.id)) problem(`topics.json: ${t.id} is not in the catalogue`); if (seen.has(t.slug)) problem('two topics with slug ' + t.slug); seen.add(t.slug); }
  for (const c of cat.topics) if (!c.generated && !T.topics.some(t => t.id === c.id)) problem(`topics.json: the catalogue topic ${c.id} has no landing page`);
  const list = T.topics.map(t => topicPage(t, arts));
  topicsIndex(list);
  for (const a of arts) articlePage(a, arts);
  blogIndex(arts);
  return { list, arts };
}

/* ---------- Checks ---------- */
function check(res) {
  const paths = new Set(out.map(o => o.path).concat(['/', '/privacidad.html', '/terminos.html']));
  for (const o of out) {
    if (!fs.existsSync(path.join(ROOT, o.image))) problem(`${o.path}: no sharing picture ${o.image} (run: node tools/site/og.js)`);
    const title = /<title>([^<]*)<\/title>/.exec(o.html)[1], desc = /name="description" content="([^"]*)"/.exec(o.html)[1];
    const plain = s => s.replace(/&[a-z#0-9]+;/g, 'x');
    if (plain(title).length > 70) problem(`${o.path}: title over 70 characters (${plain(title).length})`);
    if (plain(desc).length < 70 || plain(desc).length > 160) problem(`${o.path}: description of ${plain(desc).length} characters (70 to 160)`);
    if ((o.html.match(/<h1[ >]/g) || []).length !== 1) problem(`${o.path}: not exactly one h1`);
    if ((o.html.match(/class="btn btn-primary"/g) || []).length > 1) problem(`${o.path}: more than one main button`);
    for (const m of o.html.matchAll(/href="(\/[^"#?]*)/g)) {
      const h = m[1];
      if (!paths.has(h) && !fs.existsSync(path.join(ROOT, h))) problem(`${o.path}: broken link ${h}`);
    }
  }
  for (const a of res.arts) {
    for (const k of ['title', 'description', 'date']) if (!a[k]) problem(`article ${a.slug}: no ${k}`);
    if (!a.phrases.length) problem(`article ${a.slug}: no example from the lessons`);
  }
  for (const f of HAND_WRITTEN) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8'), m = /<link rel="canonical" href="([^"]+)"/.exec(src);
    if (!m) problem(`${f}: no canonical address`);
    else if (!m[1].startsWith(cfg.base + '/')) problem(`${f}: its canonical address is not under ${cfg.base} (run: node tools/site/build.js --rebase)`);
    // Its sharing tags, as a built page has them: a link sent by WhatsApp shows a picture and words (tester army, X-11).
    const meta = k => (new RegExp(`<meta (?:property|name)="${k}" content="([^"]+)"`).exec(src) || [])[1];
    for (const k of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'twitter:card', 'twitter:image']) if (!meta(k)) problem(`${f}: no ${k}`);
    if (m && meta('og:url') && meta('og:url') !== m[1]) problem(`${f}: og:url is not its canonical address`);
    if (meta('og:image') && !fs.existsSync(path.join(ROOT, meta('og:image').replace(cfg.base, '')))) problem(`${f}: no sharing picture ${meta('og:image')}`);
  }
}
// The hand-written pages carry absolute addresses (canonical, Open Graph): the origin of each is set to base.
function rebase() {
  for (const f of HAND_WRITTEN) {
    const file = path.join(ROOT, f), src = fs.readFileSync(file, 'utf8');
    const m = /<link rel="canonical" href="(https?:\/\/[^/"]+)/.exec(src);
    if (m && m[1] !== cfg.base) { fs.writeFileSync(file, src.split(m[1] + '/').join(cfg.base + '/')); console.log(`${f}: ${m[1]} -> ${cfg.base}`); }
  }
}

function write(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  for (const o of out) { const f = path.join(dir, o.path, 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, o.html); }
  fs.writeFileSync(path.join(dir, 'sitemap.xml'), sitemap());
  fs.writeFileSync(path.join(dir, 'robots.txt'), robots());
}

module.exports = { build, cards, phrase, out, cfg };

if (require.main === module) {
  const argv = process.argv.slice(2);
  if (argv.includes('--rebase')) rebase();
  const res = build();
  if (argv.includes('--check')) check(res);
  const dir = path.resolve(ROOT, argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : 'site');
  write(dir);
  console.log(`${out.length} pages (${res.list.length} topics, ${res.arts.length} articles) in ${path.relative(ROOT, dir) || dir}`);
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
}
