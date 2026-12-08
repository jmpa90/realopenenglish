/* The frame of every public page (tools/site/build.js): the head with its search and sharing tags, the header and
   footer, the phrase card and the one stylesheet, inlined so that a page is one request plus its two fonts.
   Direction D (docs/design-applied.md): warm white page, white cards, blue for the one main action, yellow for
   everything that makes sound, Bricolage Grotesque for headings and English, Lexend for everything else. */
'use strict';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// JSON inside <script type="application/ld+json">: "<" escaped so no text can close the element.
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const CSS = `
@font-face { font-family: "Bricolage Grotesque"; src: url("/assets/fonts/bricolage-grotesque-wght.woff2") format("woff2"); font-weight: 600 800; font-style: normal; font-display: swap; }
@font-face { font-family: "Lexend"; src: url("/assets/fonts/lexend-wght.woff2") format("woff2"); font-weight: 400 600; font-style: normal; font-display: swap; }
:root { --page: #fffcf8; --sheet: #fff; --ink: #1f2d5c; --ink-2: #555a63; --primary: #3e63dd; --primary-2: #2f4cb3; --accent: #2f4cb3; --soft: #eef3ff;
  --sun: #ffc53d; --sun-2: #e2a336; --sun-soft: #fff3c4; --coral: #c2290c; --blue: #3a5bc7; --rule: #e6e0d8; --edge: #80838d; --focus: #1f2d5c; --line: 2px;
  --font-read: "Bricolage Grotesque", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-ui: "Lexend", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
@media (prefers-contrast: more) { :root { --page: #fff; --ink: #000; --ink-2: #1f2433; --primary: #1c3bb0; --primary-2: #0f2580; --accent: #0f2580; --blue: #0000c8; --edge: #000; --rule: #000; --focus: #000; } }
* { box-sizing: border-box; margin: 0; }
html { font-size: 100%; -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
body { font-family: var(--font-ui); font-size: 1.125rem; background: var(--page); color: var(--ink); line-height: 1.6; -webkit-font-smoothing: antialiased; }
.wrap { max-width: 46rem; margin: 0 auto; padding: 0 1.25rem 2rem; }
.wide { max-width: 64rem; }
.skip { position: absolute; left: -999px; top: .5rem; background: var(--ink); color: #fff; padding: .6rem 1rem; border-radius: .8rem; z-index: 9; }
.skip:focus { left: .5rem; }
.top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .25rem 1rem; padding: .6rem 0; min-height: 4rem; }
.logo { display: inline-flex; align-items: center; gap: .25em; min-height: 3rem; font-family: var(--font-read); font-weight: 800; font-size: 1.6rem; letter-spacing: -.02em; color: var(--ink); text-decoration: none; }
.logo i { font-style: normal; color: var(--primary); position: relative; }
.logo i::after { content: ""; position: absolute; left: 0; right: 0; bottom: -.06em; height: .14em; border-radius: 1em; background: var(--sun); }
.menu { display: flex; flex-wrap: wrap; gap: 0 .25rem; list-style: none; padding: 0; margin: 0; }
.menu a { display: inline-flex; align-items: center; min-height: 3rem; padding: 0 .7rem; border-radius: .9rem; color: var(--ink); font-weight: 600; text-decoration: none; }
.menu a[aria-current="page"] { background: var(--soft); box-shadow: inset 0 -3px 0 var(--primary); }
h1, h2, h3 { font-family: var(--font-read); font-weight: 800; line-height: 1.15; letter-spacing: -.02em; text-wrap: balance; }
h1 { font-size: 2rem; margin: .5rem 0 .75rem; }
h2 { font-size: 1.5rem; margin: 2rem 0 .6rem; }
h3 { font-size: 1.25rem; margin: 1.5rem 0 .4rem; }
p, ul, ol { margin-bottom: .9rem; }
ul, ol { padding-left: 1.3rem; }
li { margin-bottom: .45rem; }
.lead { font-size: 1.25rem; }
.soft { color: var(--ink-2); }
.small { font-size: 1rem; }
a { color: var(--accent); font-weight: 600; text-underline-offset: .2em; text-decoration-thickness: 2px; }
a:focus-visible, button:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
.crumbs ol { list-style: none; padding: 0; margin: .25rem 0 0; display: flex; flex-wrap: wrap; font-size: 1rem; color: var(--ink-2); }
.crumbs li { margin: 0; }
.crumbs li + li::before { content: "›"; padding: 0 .45rem; }
.crumbs a, .crumbs span { color: var(--ink-2); font-weight: 400; display: inline-block; padding: .55rem 0; }
.card { background: var(--sheet); border: var(--line) solid var(--rule); border-radius: 1.6rem; padding: 1.5rem 1.25rem; margin-bottom: 1rem; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: .5rem; min-height: 3.5rem; padding: .6rem 1.4rem; border-radius: 1.1rem; font-weight: 600; font-size: 1.125rem; line-height: 1.25;
  text-align: center; text-decoration: none; border: 2px solid transparent; }
.btn-primary { background: var(--primary); border-color: var(--primary); color: #fff; box-shadow: 0 5px 0 var(--primary-2); margin-bottom: 5px; }
.btn-primary:active { transform: translateY(4px); box-shadow: 0 1px 0 var(--primary-2); }
.btn-ghost { background: var(--sheet); border-color: var(--edge); color: var(--ink); box-shadow: 0 3px 0 var(--edge); margin-bottom: 3px; }
.cta { margin: 1.5rem 0 .5rem; }
.cta .btn { width: 100%; }
.badge { display: inline-block; font-size: 1rem; font-weight: 600; padding: .25rem .8rem; border-radius: 1rem; background: var(--sun-soft); }
.phrases { display: grid; gap: .9rem; margin: 1rem 0 1.25rem; }
.phrase { display: flex; gap: 1rem; align-items: flex-start; background: var(--sheet); border: var(--line) solid var(--rule); border-radius: 1.4rem; padding: 1rem 1.1rem; }
.phrase .en { font-family: var(--font-read); font-weight: 700; font-size: 1.5rem; line-height: 1.2; letter-spacing: -.01em; margin: 0 0 .35rem; }
.phrase .say { display: inline-block; color: var(--blue); font-weight: 600; background: var(--soft); border-radius: .8rem; padding: .2rem .7rem; margin: 0 0 .35rem; }
.phrase .es { color: var(--ink-2); margin: 0; }
.phrase .from { font-size: 1rem; color: var(--ink-2); margin: .3rem 0 0; }
.phrase > div { min-width: 0; }
@media (max-width: 15.5em) { .phrase { flex-direction: column; } }
.play { display: inline-grid; place-items: center; flex: none; width: 3.25rem; height: 3.25rem; border-radius: 1.1rem; border: 2px solid var(--sun-2); background: var(--sun); color: var(--ink);
  box-shadow: 0 3px 0 var(--sun-2); margin-bottom: 3px; cursor: pointer; padding: 0; }
.play:active { transform: translateY(2px); box-shadow: 0 1px 0 var(--sun-2); }
.play.on { outline: 3px solid var(--primary); outline-offset: 2px; }
.ic { width: 1.5rem; height: 1.5rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.grid { display: grid; gap: .9rem; list-style: none; padding: 0; }
.grid li { margin: 0; }
.tile { display: block; height: 100%; background: var(--sheet); border: var(--line) solid var(--rule); border-radius: 1.4rem; padding: 1rem 1.1rem; color: var(--ink); text-decoration: none; }
.tile b { display: block; font-family: var(--font-read); font-size: 1.25rem; line-height: 1.2; margin-bottom: .25rem; }
.tile span { display: block; color: var(--ink-2); font-weight: 400; font-size: 1rem; }
.tile .emo { font-size: 1.6rem; line-height: 1; margin-bottom: .4rem; }
article h2 { margin-top: 2.2rem; }
article .meta { font-size: 1rem; color: var(--ink-2); }
.note { background: var(--sun-soft); border-radius: 1.2rem; padding: 1rem 1.1rem; margin: 1.25rem 0; }
.sources { font-size: 1rem; color: var(--ink-2); }
.sources li { overflow-wrap: anywhere; }
details { border-top: 1px solid var(--rule); padding: .4rem 0; }
summary { cursor: pointer; font-weight: 600; min-height: 3rem; display: flex; align-items: center; }
.foot { margin-top: 2.5rem; padding-top: 1.25rem; border-top: 1px solid var(--rule); text-align: center; }
.foot ul { list-style: none; padding: 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 0 .2rem; margin-bottom: .4rem; }
.foot li { margin: 0; }
.foot a { color: var(--ink-2); font-weight: 400; display: inline-block; padding: .55rem .5rem; }
h1, h2, h3, p, li, a { overflow-wrap: break-word; }
@media (max-width: 420px) { .wrap { padding: 0 .9rem 2rem; } .card { padding: 1.25rem 1rem; } h1 { font-size: 1.75rem; } .phrase { gap: .75rem; padding: .9rem; } .phrase .en { font-size: 1.3rem; } }
@media (min-width: 40em) { .wrap { padding-inline: 2rem; } h1 { font-size: 2.5rem; } .grid { grid-template-columns: 1fr 1fr; } .cta .btn { width: auto; min-width: 20rem; } }
@media (min-width: 64em) { .grid.three { grid-template-columns: 1fr 1fr 1fr; } }
@media (forced-colors: active) { .btn, .play, .card, .tile, .phrase { border: 2px solid CanvasText; } }
`.replace(/\n\s*/g, '\n').trim();

const VOLUME = '<svg class="ic" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/></svg>';

/* A real phrase of a lesson: the English with its listen button (yellow: it makes sound), the respelling and the
   Spanish. p: {en, es, say, lesson, key, from}. The button stays hidden until js/pages.js can play something. The words
   never push the card past the screen (CSS, .phrase): at 213 px, Display Zoom with Safari's page zoom at 150 %, a long
   word («salesperson.») made the page scroll sideways by up to 22 px (tester army, X-4); there the button goes over
   the words, which get the card's whole width, and anywhere a word wider than that wraps rather than spill. */
const phraseCard = p => `<div class="phrase">
<button class="play" type="button" hidden data-say="${esc(p.en)}" data-l="${esc(p.lesson)}" data-k="${esc(p.key)}" aria-label="Escuchar: ${esc(p.en)}">${VOLUME}</button>
<div><p class="en" lang="en">${esc(p.en)}</p><p class="say"><span class="soft small">Así suena: </span>${esc(p.say)}</p><p class="es">${esc(p.es)}</p>${p.from ? `<p class="from">${esc(p.from)}</p>` : ''}</div>
</div>`;

const MENU = [['/temas/', 'Temas'], ['/blog/', 'Blog'], ['/', 'Clases']];
const FOOT = [['/', 'Clases'], ['/temas/', 'Temas'], ['/blog/', 'Blog'], ['/privacidad.html', 'Privacidad'], ['/terminos.html', 'Términos de uso']];

/* The whole page. o: {cfg, path, title, description, image, imageAlt, type, section (the menu entry that is
   current), crumbs: [[path, name]], body, schema: [objects], wide, audioDir, published, modified} */
function page(o) {
  const cfg = o.cfg, url = cfg.base + o.path, img = cfg.base + o.image;
  const crumbs = o.crumbs && o.crumbs.length > 1 ? `<nav class="crumbs" aria-label="Estás en"><ol>${o.crumbs.map(([p, n], i) => i === o.crumbs.length - 1
    ? `<li><span aria-current="page">${esc(n)}</span></li>` : `<li><a href="${p}">${esc(n)}</a></li>`).join('')}</ol></nav>` : '';
  const schema = (o.schema || []).concat(o.crumbs && o.crumbs.length > 1 ? [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: o.crumbs.map(([p, n], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: cfg.base + p })) }] : []);
  return `<!doctype html>
<html lang="${cfg.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.description)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="${cfg.lang}" href="${url}">
<link rel="alternate" hreflang="x-default" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#fffcf8">
<meta property="og:site_name" content="${esc(cfg.name)}">
<meta property="og:locale" content="${cfg.locale}">
<meta property="og:type" content="${o.type || 'website'}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(o.imageAlt || o.title)}">
${o.published ? `<meta property="article:published_time" content="${o.published}">\n<meta property="article:modified_time" content="${o.modified || o.published}">\n` : ''}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.title)}">
<meta name="twitter:description" content="${esc(o.description)}">
<meta name="twitter:image" content="${img}">
<link rel="preload" href="/assets/fonts/lexend-wght.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/bricolage-grotesque-wght.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
${schema.map(ld).join('\n')}
</head>
<body data-audio="${esc(o.audioDir)}">
<a class="skip" href="#main">Saltar al contenido</a>
<div class="wrap${o.wide ? ' wide' : ''}">
<header class="top"><a class="logo" href="/" aria-label="${esc(cfg.name)}, clases"><span aria-hidden="true">Ya</span> <i aria-hidden="true">entendí</i></a>
<nav aria-label="Principal"><ul class="menu">${MENU.map(([p, n]) => `<li><a href="${p}"${o.section === p ? ' aria-current="page"' : ''}>${n}</a></li>`).join('')}</ul></nav></header>
${crumbs}
<main id="main">
${o.body}
</main>
<footer class="foot small soft"><nav aria-label="Pie de página"><ul>${FOOT.map(([p, n]) => `<li><a href="${p}">${n}</a></li>`).join('')}</ul></nav>
<p>${esc(cfg.name)}: clases de inglés gratis, sin anuncios.</p></footer>
</div>
<script src="/js/pages.js" defer></script>
</body>
</html>
`;
}

module.exports = { esc, ld, page, phraseCard, CSS };
