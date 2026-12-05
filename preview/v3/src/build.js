/* Builds the three visual directions of preview/v3 (static pages for the owner to compare; nothing links here).
   Run: DEPS=<dir with node_modules of the packages named in ../LICENCES.md> FONTS=<dir with the subset woff2> node build.js
   The same five screens and the same words in every direction; only the icon set, the pictures and the CSS change. */
'use strict';
const fs = require('fs'), path = require('path');
const DEPS = process.env.DEPS, FONTS = process.env.FONTS, OUT = path.join(__dirname, '..'), REPO = path.join(OUT, '..', '..');
const NM = path.join(DEPS, 'node_modules');
const read = f => fs.readFileSync(f, 'utf8');
const write = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };

// ---- icons: one open set per direction, inlined -------------------------------------------------------------
const ICONS = {
  a: { dir: '@phosphor-icons/core/assets/duotone', suf: '-duotone', map: { today: 'sun', phrases: 'chat-circle', progress: 'plant', me: 'user-circle', listen: 'speaker-high', play: 'play', slow: 'hourglass', check: 'check', mic: 'microphone', back: 'arrow-left', down: 'caret-down', next: 'arrow-right', edit: 'pencil-simple', heart: 'heart', pot: 'cooking-pot', ear: 'ear', chat: 'chats-circle', leaf: 'leaf' } },
  b: { dir: 'lucide-static/icons', suf: '', map: { today: 'sun', phrases: 'message-circle', progress: 'sprout', me: 'user', listen: 'volume-2', play: 'play', slow: 'hourglass', check: 'check', mic: 'mic', back: 'arrow-left', down: 'chevron-down', next: 'arrow-right', edit: 'pencil', heart: 'heart', pot: 'cooking-pot', ear: 'ear', chat: 'messages-square', leaf: 'sprout' } },
  c: { dir: '@tabler/icons/icons/outline', suf: '', map: { today: 'sun', phrases: 'message-circle', progress: 'plant-2', me: 'user', listen: 'volume', play: 'player-play', slow: 'hourglass-empty', check: 'check', mic: 'microphone', back: 'arrow-left', down: 'chevron-down', next: 'arrow-right', edit: 'pencil', heart: 'heart', pot: 'tools-kitchen-2', ear: 'ear', chat: 'messages', leaf: 'plant-2' } },
};
ICONS.d = ICONS.b; ICONS.e = ICONS.c;
const BASE_OF = { d: 'b', e: 'c' };   // D is B warmed with C's people; E is C brightened with B's clarity
function icon(d, name) {
  const s = ICONS[d], f = path.join(NM, s.dir, s.map[name] + s.suf + '.svg');
  let svg = read(name === 'check' && d === 'a' ? path.join(NM, '@phosphor-icons/core/assets/bold/check-bold.svg') : f).replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim();
  svg = svg.replace(/<svg[^>]*>/, m => { const vb = (m.match(/viewBox="[^"]*"/) || ['viewBox="0 0 24 24"'])[0];
    const stroke = /stroke="currentColor"/.test(m) ? ' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' : ' fill="currentColor"';
    return `<svg class="ic" ${vb}${stroke} aria-hidden="true" focusable="false">`; });
  return svg.replace(/> </g, '><');
}

// ---- pictures ------------------------------------------------------------------------------------------------
function pictures() {
  // A: the site's own orange cat (re-inked in the direction's green) and two drawings made for this preview.
  write(path.join(OUT, 'a/img/gato.svg'), read(path.join(REPO, 'assets/avatars/bases/cat-orange.svg')).replace(/#17203a/gi, '#1d3b31'));
  const leaf = (x, y, r, s, c) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 0C10-16 34-18 46 0 34 18 10 16 0 0Z" fill="${c}"/>`;
  write(path.join(OUT, 'a/img/rama.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240"><path d="M100 236C96 170 104 96 100 22" fill="none" stroke="#1d3b31" stroke-width="5" stroke-linecap="round"/>${leaf(100, 196, -28, 1.5, '#29a383')}${leaf(100, 170, 208, 1.4, '#56ba9f')}${leaf(101, 132, -34, 1.3, '#8bceb6')}${leaf(101, 104, 214, 1.2, '#29a383')}${leaf(100, 68, -40, 1.05, '#56ba9f')}${leaf(100, 46, 220, .95, '#8bceb6')}${leaf(100, 24, -90, .9, '#29a383')}</svg>`);
  write(path.join(OUT, 'a/img/brote.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200"><circle cx="120" cy="96" r="80" fill="#ffc53d"/><circle cx="120" cy="96" r="94" fill="none" stroke="#ffe7a3" stroke-width="10" stroke-dasharray="1 23.6" stroke-linecap="round"/><path d="M120 190C118 150 122 120 120 92" fill="none" stroke="#1d3b31" stroke-width="6" stroke-linecap="round"/>${leaf(120, 150, -30, 1.5, '#208368')}${leaf(120, 128, 210, 1.4, '#29a383')}${leaf(120, 96, -90, 1.1, '#208368')}<path d="M40 192h160" stroke="#1d3b31" stroke-width="6" stroke-linecap="round"/></svg>`);
  // B: Fluent Emoji Flat (MIT), as files.
  const fe = JSON.parse(read(path.join(NM, '@iconify-json/fluent-emoji-flat/icons.json')));
  for (const k of ['cooking', 'sun', 'waving-hand', 'speech-balloon', 'glowing-star', 'speaking-head', 'bullseye', 'headphone'])
    for (const d of ['b', 'd']) write(path.join(OUT, d + '/img/' + k + '.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${fe.icons[k].body}</svg>`);
  // C: Open Peeps (CC0 drawings by Pablo Stanley, packaged by opeeps.fun under MIT), composed here.
  const { Effigy } = require(path.join(DEPS, 'peeps/Effigy.js'));
  const peeps = (ink, c1, c2, light) => ({
    rosa: { body: { type: 'PoloSweater', options: { topColor: c1, skinColor: '#d9a07a', outlineColor: ink } }, head: { type: 'GrayShort', options: { hairColor: light, skinColor: '#d9a07a', outlineColor: ink } }, face: { type: 'Smile', options: { outlineColor: ink } }, accessory: { type: 'Glasses', options: { outlineColor: ink } } },
    cafe: { body: { type: 'Coffee', options: { topColor: c2, cupColor: c1, skinColor: '#b97a56', outlineColor: ink } }, head: { type: 'Bun', options: { hairColor: ink, skinColor: '#b97a56', outlineColor: ink } }, face: { type: 'Calm', options: { outlineColor: ink } } },
    explica: { body: { type: 'Explaining', options: { topColor: c2, skinColor: '#e0b08f', outlineColor: ink } }, head: { type: 'ShortOne', options: { hairColor: ink, skinColor: '#e0b08f', outlineColor: ink } }, face: { type: 'Smile', options: { outlineColor: ink } } },
    abuelo: { body: { type: 'ButtonShirt', options: { topColor: '#fff8f0', skinColor: '#c98f68', outlineColor: ink } }, head: { type: 'NoHairTwo', options: { hairColor: light, skinColor: '#c98f68', outlineColor: ink } }, face: { type: 'Smile', options: { outlineColor: ink } }, accessory: { type: 'GlassesTwo', options: { outlineColor: ink } } },
    apunta: { body: { type: 'PointingUp', options: { topColor: c1, skinColor: '#d9a07a', outlineColor: ink } }, head: { type: 'MediumBangs', options: { hairColor: ink, skinColor: '#d9a07a', outlineColor: ink } }, face: { type: 'SmileTeeth', options: { outlineColor: ink } } },
  });
  const draw = (d, set, names) => { for (const k of names) write(path.join(OUT, d + '/img/' + k + '.svg'), Effigy(set[k]).replace(/ width="[^"]*px" height="[^"]*px"/, '').replace(/(\d+\.\d)\d+/g, '$1')); };
  draw('c', peeps('#2a1740', '#e54d2e', '#ffc53d', '#ece6ee'), ['rosa', 'cafe', 'explica', 'abuelo', 'apunta']);
  draw('d', peeps('#1f2d5c', '#3e63dd', '#ffc53d', '#e8e8ec'), ['rosa', 'cafe', 'explica']);
  draw('e', peeps('#2a1740', '#e54d2e', '#ffc53d', '#ece6ee'), ['rosa', 'cafe', 'explica', 'apunta']);
}

// ---- fonts ---------------------------------------------------------------------------------------------------
const FONT = {
  a: [['Fraunces', 'fraunces.woff2', '500 700', 'normal', FONTS], ['Atkinson Hyperlegible Next', 'atkinson-hyperlegible-next-wght.woff2', '400 700', 'normal', path.join(REPO, 'assets/fonts')]],
  b: [['Bricolage Grotesque', 'bricolage.woff2', '600 800', 'normal', FONTS], ['Lexend', 'lexend.woff2', '400 600', 'normal', FONTS]],
  c: [['Newsreader', 'newsreader.woff2', '500 700', 'normal', FONTS], ['Newsreader', 'newsreader-italic.woff2', '500', 'italic', FONTS], ['Instrument Sans', 'instrument-sans.woff2', '400 700', 'normal', FONTS]],
  e: [['Newsreader', 'newsreader.woff2', '500 700', 'normal', FONTS], ['Instrument Sans', 'instrument-sans.woff2', '400 700', 'normal', FONTS]],
};
FONT.d = FONT.b;
const fontCss = d => FONT[d].map(([fam, file, w, st]) => `@font-face{font-family:"${fam}";src:url(fonts/${file}) format("woff2");font-weight:${w};font-style:${st};font-display:swap}`).join('\n');

// ---- the screens ---------------------------------------------------------------------------------------------
const NAMES = { a: 'A · Jardín', b: 'B · Día claro', c: 'C · Vecinos', d: 'D · Día claro con vecinos', e: 'E · Vecinos a plena luz' };
const brand = '<a class="brand" href="index.html" aria-label="Ya Entendí, inicio"><span>Ya</span> <em>entendí</em></a>';
const foot = '<footer class="foot"><p><a href="#">Privacidad</a> · <a href="#">Términos de uso</a></p><p>Versión de prueba · <a href="../index.html">vista previa de diseño</a></p></footer>';
function page(d, id, title, body, cls) {
  const pre = FONT[d].filter(f => f[3] === 'normal').map(f => `<link rel="preload" href="fonts/${f[1]}" as="font" type="font/woff2" crossorigin>`).join('');
  return `<!DOCTYPE html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>${title} · Ya Entendí (vista previa ${NAMES[d]})</title>
${pre}<link rel="stylesheet" href="styles.css">
</head>
<body class="d-${d} s-${id} ${cls || ''}">
<a class="skip" href="#main">Saltar al contenido</a>
${body}
</body>
</html>
`;
}
const tabs = (d, cur) => `<nav class="tabs" aria-label="Secciones">${[['today', 'Hoy', 'inicio.html'], ['phrases', 'Mis frases', '#'], ['progress', 'Mi avance', '#'], ['me', 'Sobre mí', 'sobre-mi.html']]
  .map(([k, t, h]) => `<a href="${h}"${k === cur ? ' aria-current="page"' : ''}>${icon(d, k)}<span>${t}</span></a>`).join('')}</nav>`;
const ART = {   // the pictures of each direction, by place
  a: { hero: '<span class="blob"></span><img class="art-main" src="img/gato.svg" alt="" width="240" height="240"><img class="art-extra" src="img/rama.svg" alt="" width="200" height="240">', done: '<img src="img/brote.svg" alt="" width="240" height="200">', side: '<img src="img/rama.svg" alt="" width="200" height="240">', home: '', how: ['', '', ''] },
  b: { hero: '<span class="tile t1"><img src="img/cooking.svg" alt="" width="96" height="96"></span><span class="tile t2"><img src="img/speech-balloon.svg" alt="" width="64" height="64"></span><span class="tile t3"><img src="img/sun.svg" alt="" width="64" height="64"></span>', done: '<img src="img/glowing-star.svg" alt="" width="120" height="120">', side: '', home: '<img src="img/waving-hand.svg" alt="" width="56" height="56">', how: ['<img src="img/bullseye.svg" alt="" width="48" height="48">', '<img src="img/speaking-head.svg" alt="" width="48" height="48">', '<img src="img/headphone.svg" alt="" width="48" height="48">'] },
  c: { hero: '<img class="p1" src="img/abuelo.svg" alt="" width="300" height="360"><img class="p2" src="img/rosa.svg" alt="" width="300" height="360"><img class="p3" src="img/apunta.svg" alt="" width="300" height="360">', done: '<img src="img/explica.svg" alt="" width="300" height="360">', side: '<img src="img/cafe.svg" alt="" width="300" height="360">', home: '', how: ['', '', ''] },
};
ART.d = { ...ART.b, hero: '<span class="tile t1"><img src="img/rosa.svg" alt="" width="300" height="360"></span><span class="tile t2"><img src="img/speech-balloon.svg" alt="" width="64" height="64"></span><span class="tile t3"><img src="img/cooking.svg" alt="" width="64" height="64"></span>', done: '<img src="img/explica.svg" alt="" width="300" height="360">', me: '<img src="img/cafe.svg" alt="" width="300" height="360">' };
ART.e = { ...ART.c, hero: '<img class="p1" src="img/rosa.svg" alt="" width="300" height="360"><img class="p3" src="img/apunta.svg" alt="" width="300" height="360">', me: '<img src="img/cafe.svg" alt="" width="300" height="360">' };
const PHRASES = [['Me gusta cocinar.', 'I like to cook.', 'ai laik tu kuk'], ['Mi plato favorito es la pasta.', 'My favorite dish is pasta.', 'mai FEI-vrit dish is PAS-ta'], ['Cocino para mi familia.', 'I cook for my family.', 'ai kuk for mai FA-mi-li']];
const phraseList = d => `<ul class="phrases">${PHRASES.map(([es, en, say]) => `<li><button class="play" type="button" aria-label="Escuchar: ${en}">${icon(d, 'listen')}</button><div><span class="es">${es}</span><b class="en" lang="en">${en}</b><span class="say">${say}</span></div></li>`).join('')}</ul>`;

function landing(d) {
  const feats = [['heart', 'Se trata de ti', 'Cada frase habla de ti: tu equipo, tu trabajo, tu gente.'], ['mic', 'Hablas en cada clase', 'Escuchas cada frase lento y normal, y la repites en voz alta. Nadie te pone nota.'],
    ['chat', 'Si quieres, practicas conversando', 'Al terminar puedes repetir tus frases por voz con un profesor automático, en una aplicación de otra empresa (ChatGPT). Es opcional: aquí te explicamos cómo.']];
  return page(d, 'landing', 'Clases de inglés que tratan de ti', `<header class="lp-top">${brand}</header>
<main id="main" class="lp">
<section class="hero">
<div class="hero-copy">
<p class="eyebrow">Gratis · sin anuncios · hablas desde el primer día</p>
<h1>Clases de inglés que tratan <mark>de&nbsp;ti</mark>.</h1>
<p class="lede">Nos cuentas qué te gusta y tus clases se arman con eso: frases cortas y verdaderas sobre ti.</p>
<div class="cta">
<a class="btn primary big" href="leccion.html">Empezar ahora, sin cuenta</a>
<p class="note">Es gratis. No pide tarjeta. Tu avance queda guardado en este teléfono o computador.</p>
<a class="btn secondary" href="#">Continuar con Google</a>
<p class="note">Con una cuenta, tu avance te sigue en cualquier teléfono o computador.</p>
</div>
</div>
<figure class="sample" aria-label="Un ejemplo: tú dices en español «Me gusta cocinar» y tu clase te enseña «I like to cook»">
<div class="art" aria-hidden="true">${ART[d].hero}</div>
<div class="bubble"><span class="k">Tú, en español</span><span class="es">Me gusta cocinar.</span></div>
<div class="phrase-card"><span class="k">Tu clase 1 · La cocina y yo</span><p class="en" lang="en">I like to cook.</p><p class="say"><span class="k2">Así se lee:</span> ai laik tu kuk</p>
<p class="pills" aria-hidden="true"><span>${icon(d, 'slow')}Lento</span><span>${icon(d, 'play')}Normal</span><span>${icon(d, 'mic')}Dilo tú</span></p></div>
</figure>
</section>
<section class="how" aria-labelledby="how-h">
<h2 id="how-h">Así funciona</h2>
<ol class="feats">${feats.map(([ic, t, p], i) => `<li><span class="feat-ic" aria-hidden="true">${ART[d].how[i] || icon(d, ic)}</span><div><h3>${t}</h3><p>${p}</p></div></li>`).join('')}</ol>
</section>
<section class="again">
<h2>Tu primera clase dura unos seis minutos.</h2>
<a class="btn primary big" href="leccion.html">Empezar ahora, sin cuenta</a>
<p class="note">Es gratis. No pide tarjeta.</p>
</section>
</main>
${foot}`);
}
function lesson(d) {
  const words = [['I like to', 'ai laik tu', 'me gusta (hacer algo)'], ['cook', 'kuk', 'cocinar']];
  return page(d, 'lesson', 'Tu clase 1', `<header class="lesson-top">${brand}
<a class="iconbtn" href="index.html" aria-label="Volver">${icon(d, 'back')}</a>
<div class="progress" role="progressbar" aria-label="Avance de la clase" aria-valuemin="0" aria-valuemax="100" aria-valuenow="15"><i style="width:15%"></i></div>
<a class="btn quiet" href="inicio.html">Salir</a></header>
<main id="main" class="lesson">
<section class="phrase" aria-labelledby="step-h">
<h1 id="step-h" class="step">Escucha y repite · 1 de 3</h1>
<p class="es">Me gusta cocinar.</p>
<p class="en" lang="en">I like to cook.</p>
<p class="say"><span class="k2">Así se lee:</span> <b>ai laik tu kuk</b></p>
<p class="hint">La línea de color se lee como si fuera español. La parte en MAYÚSCULAS suena más fuerte.</p>
<div class="listen">
<button class="btn listen-main" type="button">${icon(d, 'listen')}<span>Escuchar: lento y después normal</span></button>
<div class="speeds"><button class="btn mini" type="button">${icon(d, 'slow')}Lento</button><button class="btn mini" type="button">${icon(d, 'play')}Normal</button><button class="btn mini" type="button">${icon(d, 'ear')}Así se lee</button></div>
</div>
</section>
<section class="say-it">
<p>Ahora dila tú en voz alta, las veces que quieras.</p>
<a class="btn primary big" href="fin.html"><span>Lo dije en voz alta</span>${icon(d, 'check')}</a>
<a class="link" href="#">${icon(d, 'mic')}Probar con el micrófono</a>
</section>
<aside class="words" aria-labelledby="words-h">
<h2 id="words-h">Palabras nuevas</h2>
<ul>${words.map(([en, say, es]) => `<li><button class="play" type="button" aria-label="Escuchar: ${en}">${icon(d, 'listen')}</button><div><b class="en" lang="en">${en}</b><span class="say">${say}</span><span class="gloss">${es}</span></div></li>`).join('')}</ul>
</aside>
</main>
${foot}`, 'focus');
}
function home(d) {
  const days = [['do', 'domingo'], ['lu', 'lunes'], ['ma', 'martes'], ['mi', 'miércoles'], ['ju', 'jueves'], ['vi', 'viernes'], ['hoy', 'hoy, sábado']];
  return page(d, 'home', 'Hoy', `<div class="shell">
<header class="side">${brand}${tabs(d, 'today')}<div class="side-art" aria-hidden="true">${ART[d].side}</div></header>
<main id="main" class="home">
<header class="hello">${ART[d].home ? `<span class="hello-art" aria-hidden="true">${ART[d].home}</span>` : ''}<h1>Buenos días, Rosa</h1></header>
<section class="next" aria-labelledby="next-h">
<p class="week">Semana 1</p>
<h2 id="next-h"><span class="n">Tu clase 2<span class="sr">: </span></span>Lo que cocino</h2>
<p class="why">Ya hiciste una clase hoy. Puedes seguir ahora o dejar esta para mañana: las dos cosas están bien.</p>
<p class="meta">${icon(d, 'pot')}<span>Cocina · unos seis minutos, hablando.</span></p>
<a class="btn primary big" href="leccion.html">Empezar mi clase 2</a>
</section>
<section class="days" aria-labelledby="days-h">
<h2 id="days-h">Tus días con inglés esta semana</h2>
<ol class="strip">${days.map(([s, full], i) => `<li${i === 6 ? ' class="on today"' : ''}><span class="dot" aria-hidden="true">${i === 6 ? icon(d, 'check') : ''}</span><abbr title="${full}${i === 6 ? ': con inglés' : ''}">${s}</abbr></li>`).join('')}</ol>
</section>
<section class="said" aria-labelledby="said-h">
<h2 id="said-h">Lo que ya dices</h2>
${phraseList(d)}
</section>
<button class="btn more" type="button" aria-expanded="false"><span>Más opciones</span>${icon(d, 'down')}</button>
</main>
${foot}
</div>`, 'has-tabs');
}
function done(d) {
  return page(d, 'done', 'Clase terminada', `<header class="lesson-top">${brand}</header>
<main id="main" class="done">
<section class="cheer">
<div class="cheer-art" aria-hidden="true">${ART[d].done}</div>
<h1>¡Clase terminada, Rosa!</h1>
</section>
<section class="can" aria-labelledby="can-h">
<h2 id="can-h">Ya puedes decir</h2>
${phraseList(d)}
</section>
<div class="go"><a class="btn primary big" href="inicio.html">Continuar</a></div>
</main>
${foot}`, 'focus');
}
function me(d) {
  const chip = (t, on) => `<button class="chip" type="button" aria-pressed="${on ? 'true' : 'false'}">${on ? icon(d, 'check') : ''}<span>${t}</span></button>`;
  const group = (t, items, on) => `<div class="group" role="group" aria-label="${t}"><h3>${t}</h3><div class="chips">${items.map((x, i) => chip(x, i === on)).join('')}</div></div>`;
  const opt = (t, sub, on) => `<button class="opt" type="button" aria-pressed="${on ? 'true' : 'false'}"><span class="mark" aria-hidden="true">${on ? icon(d, 'check') : ''}</span><span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`;
  return page(d, 'me', 'Sobre mí', `<div class="shell">
<header class="side">${brand}${tabs(d, 'me')}<div class="side-art" aria-hidden="true">${ART[d].side}</div></header>
<main id="main" class="me">
${ART[d].me ? `<header class="me-head"><h1>Sobre mí</h1><span class="me-art" aria-hidden="true">${ART[d].me}</span></header>` : '<h1>Sobre mí</h1>'}
<div class="cards">
<section class="card"><h2><label for="nm">Mi nombre</label></h2><div class="field"><input id="nm" type="text" value="Rosa" autocomplete="given-name"><button class="btn secondary" type="button">Guardar</button></div></section>
<section class="card"><h2>Lo que sé de ti</h2><p class="sub">Tus frases se arman con esto. Puedes cambiarlo cuando quieras.</p>
<p class="topic">${icon(d, 'pot')}<b>Cocina</b></p>
<dl class="facts"><div><dt>¿Cuál es tu plato favorito para cocinar?</dt><dd>la pasta</dd><button class="btn mini" type="button" aria-label="Cambiar mi plato favorito">${icon(d, 'edit')}Cambiar</button></div>
<div><dt>¿Para quién cocinas?</dt><dd>mi familia</dd><button class="btn mini" type="button" aria-label="Cambiar para quién cocino">${icon(d, 'edit')}Cambiar</button></div></dl></section>
<section class="card"><h2>Mis temas</h2><div class="chips static"><span class="tag">${icon(d, 'pot')}Cocina</span></div><button class="btn secondary" type="button">Cambiar mis temas</button></section>
<section class="card"><h2>Mi animal</h2><p class="sub">Un animal que va contigo en esta página. Es opcional.</p><button class="btn secondary" type="button">Elegir un animal</button></section>
<section class="card"><h2>Mi punto de partida</h2><p class="sub">No es una prueba y no hay respuesta mala.</p>
<div class="opts">${opt('Parto de cero', '', 1)}${opt('He empezado varias veces y siempre quedo en lo mismo', '', 0)}${opt('Me defiendo', 'Entiendo y digo frases simples', 0)}</div></section>
<section class="card"><h2>Recordatorio</h2><p class="sub">Si quieres, dime cuándo te viene bien mañana y te lo recuerdo aquí al entrar.</p>
<div class="chips">${['En la mañana', 'A mediodía', 'En la tarde', 'En la noche'].map(x => chip(x, 0)).join('')}</div></section>
<section class="card wide"><h2>Mis clases</h2><div class="groups">
${group('Frases por clase', ['Tres (unos 6 minutos)', 'Cinco (unos 10 minutos)'], 0)}
${group('Velocidad del audio', ['Normal', 'Lento', 'Muy lento'], 0)}
${group('Tamaño de la letra', ['Normal', 'Grande', 'Muy grande'], 0)}
${group('Para decir las frases', ['Con micrófono', 'Toco «Lo dije en voz alta»'], 1)}
${group('Intentar cada frase antes de verla', ['Sí', 'No'], 1)}
${group('Mis frases en español se escriben', ['En masculino: «cansado»', 'En femenino: «cansada»', 'Prefiero no decir'], 1)}
${group('El profesor de ChatGPT me trata de', ['Tú', 'Usted'], -1)}
</div></section>
<section class="card wide account"><h2>Mi cuenta</h2><p class="sub">Tu avance se guarda solo en este navegador: si borras sus datos o cambias de teléfono, se pierde. Con una cuenta, queda guardado y te sigue a cualquier teléfono o computador.</p>
<button class="btn secondary" type="button">Guardar mi avance con mi cuenta de Google</button>
<a class="link danger" href="#">Borrar mi perfil de este teléfono</a></section>
</div>
</main>
${foot}
</div>`, 'has-tabs');
}

pictures();
for (const d of ['a', 'b', 'c', 'd', 'e']) {
  for (const [fam, file, , , dir] of FONT[d]) fs.mkdirSync(path.join(OUT, d, 'fonts'), { recursive: true }), fs.copyFileSync(path.join(dir, file), path.join(OUT, d, 'fonts', file));
  write(path.join(OUT, d, 'styles.css'), `/* Built by ../src/build.js from src/base.css${BASE_OF[d] ? ', src/' + BASE_OF[d] + '.css' : ''} and src/${d}.css. */\n${fontCss(d)}\n${read(path.join(__dirname, 'base.css'))}\n${BASE_OF[d] ? read(path.join(__dirname, BASE_OF[d] + '.css')) + '\n' : ''}${read(path.join(__dirname, d + '.css'))}`);
  write(path.join(OUT, d, 'index.html'), landing(d));
  write(path.join(OUT, d, 'leccion.html'), lesson(d));
  write(path.join(OUT, d, 'inicio.html'), home(d));
  write(path.join(OUT, d, 'fin.html'), done(d));
  write(path.join(OUT, d, 'sobre-mi.html'), me(d));
}
console.log('built');
