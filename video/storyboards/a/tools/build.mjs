// Builds the sketch frames of storyboard A and renders them.
//   node tools/build.mjs            (run from video/storyboards/a)
// Output: frames/*.html, frames/*.png (390x844), frames/land-*.png (800x450),
//         poster.png, contact-sheet.html, contact-sheet.png, animatic.mp4
// Avatar art is read from the assets/avatars worktree and inlined; nothing is copied as files.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const HERE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const AV = process.env.AVATARS || '/home/user/roe-assets/assets/avatars';
const OUT = path.join(HERE, 'frames');
fs.mkdirSync(OUT, { recursive: true });

// ---------- avatar ----------
const manifest = JSON.parse(fs.readFileSync(path.join(AV, 'manifest.json'), 'utf8'));
const fileOf = Object.fromEntries([...manifest.bases, ...manifest.items].map(x => [x.id, x]));
const svg = rel => fs.readFileSync(path.join(AV, rel), 'utf8')
  .replace(/width="240" height="240"/, 'width="100%" height="100%" style="position:absolute;inset:0"');
function avatar(base, items = [], { bg = null } = {}) {
  const layers = [];
  if (bg) layers.push(fileOf[bg]);
  layers.push(fileOf[base]);
  for (const id of items) layers.push(fileOf[id]);
  layers.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  let html = layers.map(l => svg(l.file)).join('');
  if (items.some(id => fileOf[id].slot === 'held')) html += svg(fileOf[base].paw_file);
  return html;
}
const BASE = 'dog-quiltro';
const badge = (items, isNew) =>
  `<div class="badge${isNew ? ' new' : ''}"><div class="clip">${avatar(BASE, items, { bg: 'bg-cream' })}</div></div>`;

// ---------- small drawing helpers ----------
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function squig(w, h = 20, color = '#8790a6') {
  let d = `M3 ${h / 2}`;
  for (let x = 3; x < w - 6; x += 7) {
    const up = rnd() > 0.5 ? 1 : -1;
    d += ` q3.5 ${up * (4 + rnd() * 5)} 7 0`;
  }
  return `<svg class="sq" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/></svg>`;
}
const word = (t, pop) => `<span class="word${pop ? ' pop' : ''}">${t}</span>`;
function noise(tokens, h) {
  seed = 7;
  return tokens.map(t => (typeof t === 'number' ? squig(t, h) : word(t.t, t.pop))).join('');
}
const bars = (n = 5, c = 'currentColor') => {
  const hs = [8, 16, 11, 19, 9, 14, 7];
  return `<span class="bars">${Array.from({ length: n }, (_, i) => `<i style="height:${hs[i % 7]}px;background:${c}"></i>`).join('')}</span>`;
};
const ico = {
  play: `<svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 1.5v11l9-5.5z" fill="currentColor"/></svg>`,
  mic: `<svg width="16" height="18" viewBox="0 0 16 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="1" width="6" height="10" rx="3" fill="currentColor"/><path d="M2 9a6 6 0 0 0 12 0M8 15v2"/></svg>`,
  check: `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7.5l3.5 3.5L12 3.5"/></svg>`,
  heart: `<svg width="34" height="30" viewBox="0 0 34 30"><path d="M17 28C4 19 1 13 1 8.5A7.5 7.5 0 0 1 17 6a7.5 7.5 0 0 1 16 2.5C33 13 30 19 17 28Z" fill="#ff6b4a" stroke="#17203a" stroke-width="2.5" stroke-linejoin="round"/></svg>`,
  flag: `<svg width="26" height="26" viewBox="0 0 26 26"><path d="M5 2v22" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><rect x="6" y="3" width="17" height="12" fill="#fffaf2" stroke="currentColor" stroke-width="2"/><path d="M6 3h4.25v4H6zM14.5 3h4.25v4H14.5zM10.25 7h4.25v4h-4.25zM18.75 7H23v4h-4.25zM6 11h4.25v4H6zM14.5 11h4.25v4H14.5z" fill="currentColor"/></svg>`,
  paw: `<svg width="26" height="26" viewBox="0 0 26 26" fill="currentColor"><ellipse cx="13" cy="17.5" rx="6.5" ry="5.5"/><circle cx="5" cy="11" r="2.8"/><circle cx="10" cy="6" r="2.8"/><circle cx="16" cy="6" r="2.8"/><circle cx="21" cy="11" r="2.8"/></svg>`,
  work: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="3" y="8" width="20" height="14" rx="3"/><path d="M9 8V5h8v3M3 14h20"/></svg>`,
  voice: `<svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="14" fill="#2f3d6e"/><path d="M9 12v6M13 9v12M17 11v8M21 13v4" stroke="#fffaf2" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  down: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#17203a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3v19M5 15l8 8 8-8"/></svg>`,
  up: `<svg width="30" height="44" viewBox="0 0 30 44" fill="none" stroke="#17203a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 42V5M5 14l10-10 10 10"/></svg>`,
  spk: `<svg width="22" height="20" viewBox="0 0 22 20" fill="none" stroke="#55607a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7h4l5-4v14l-5-4H2z" fill="#55607a"/><path d="M15 6q3 4 0 8M18 3q5 7 0 14"/></svg>`,
};

// ---------- the kitchen scene (shots 1, 2, 7) ----------
function kitchen({ tokens, items, thought, chip }) {
  return `
<svg class="scene" viewBox="0 0 390 384" width="390" height="384">
  <defs><pattern id="tiles" y="272" width="56" height="56" patternUnits="userSpaceOnUse">
    <rect width="56" height="56" fill="#fffaf2"/><path d="M0 0h28v28H0zM28 28h28v28H28z" fill="#ffe2b8"/></pattern></defs>
  <rect width="390" height="384" fill="#cdebdb"/>
  <rect y="132" width="300" height="7" fill="#c07a42"/>
  <path d="M14 139h6v34h-6z" fill="#c07a42"/><circle cx="17" cy="182" r="12" fill="#c07a42"/>
  <path d="M40 139h6v30h-6zM33 167h20v26q0 6-6 6h-8q-6 0-6-6z" fill="#e8826a"/>
  <!-- doorway to the next room, a small TV glowing inside -->
  <rect x="306" y="96" width="84" height="176" rx="6" fill="#2b3766"/>
  <path d="M390 150L320 196v40l70 30z" fill="#3d4a85"/>
  <rect x="340" y="196" width="44" height="32" rx="5" fill="#fff1dc" stroke="#17203a" stroke-width="3"/>
  <rect x="345" y="201" width="34" height="22" rx="2" fill="#ffc94d"/>
  <path d="M352 228v8M372 228v8" stroke="#17203a" stroke-width="3" stroke-linecap="round"/>
  <path d="M330 204q-6 8 0 16M322 198q-10 14 0 28" fill="none" stroke="#ffc94d" stroke-width="3" stroke-linecap="round"/>
  <rect y="272" width="390" height="112" fill="url(#tiles)"/>
  <rect y="264" width="390" height="10" fill="#c07a42"/>
  <!-- speech from the TV: bubble tail -->
  <path d="M250 96L318 190 282 96Z" fill="#fffaf2" stroke="#17203a" stroke-width="3" stroke-linejoin="round"/>
</svg>
<div class="bubble">${noise(tokens, 22)}</div>
<div class="bubblepatch"></div>
<div class="who"><div class="inner">${avatar(BASE, items)}</div></div>
${thought ? `<div class="th t1"></div><div class="th t2"></div><div class="th t3">${thought}</div>` : ''}
${chip ? `<div class="hito">${ico.check}<span>${chip}</span></div>` : ''}`;
}
const strip = tokens => `<div class="strip">${ico.spk}<div class="row">${noise(tokens, 18)}</div></div>`;

// ---------- frames ----------
const CAP1 = 'Un día entiendes inglés sin darte cuenta.';
const N_ALL = [52, 30, 44, 66, 38, 58, 26, 48, 62, 34];
const N_ONE = [52, 30, { t: 'I like' }, 66, 38, 58, 26, 48, 62, 34];
const S_ALL = [34, 22, 40, 28, 46, 24, 36, 30];
const S_ONE = [34, 22, { t: 'I like' }, 28, 46, 24, 36, 30];
const S_MORE = [34, { t: 'my' }, { t: 'I like' }, 28, 46, { t: 'Sundays' }, 30];

const frames = [
  {
    id: '01-poster', n: '1', t0: 0, t1: 3, title: 'The moment (poster frame)',
    cap: CAP1, sub: 'Ya Entendí · clases gratis de inglés',
    moves: 'Almost still: the TV arcs pulse, the squiggles drift left, the bulb glows. This exact frame is the poster and the reduced-motion image.',
    trans: 'To 2: "rewind". The clear word blurs back into a squiggle, the bulb and the bandana pop off (0.5 s).',
    vis: kitchen({ tokens: N_ONE, items: ['neck-bandana', 'held-mug', 'head-idea'] }),
  },
  {
    id: '02-today', n: '2', t0: 3, t1: 6.5, title: 'Today: English is noise',
    cap: 'Hoy el inglés te suena así.',
    moves: 'Squiggles keep streaming out of the TV and across the bubble; a "?" rises from the head.',
    trans: 'To 3: the bubble shrinks into the thin strip at the top; a phone card slides up over the kitchen (0.5 s).',
    vis: kitchen({ tokens: N_ALL, items: ['held-mug'], thought: '<b class="q">?</b>' }),
  },
  {
    id: '03-about-you', n: '3', t0: 6.5, t1: 10.5, title: 'Tell the site about yourself, in Spanish',
    cap: 'Empiezas en español: cuéntanos qué te gusta.',
    moves: 'Three options appear one by one; a tap ring lands on the first and it fills coral. The strip on top stays all noise.',
    trans: 'To 4: the chosen option grows into the class card (0.4 s).',
    vis: `${strip(S_ALL)}<div class="card">
      <div class="chead"><div><div class="ctitle">Cuéntame de ti</div><div class="csub">¿Qué te gusta?</div></div>${badge([])}</div>
      <div class="opt on">${ico.flag}<span>Fórmula 1</span><i class="tap"></i></div>
      <div class="opt">${ico.paw}<span>Mascotas</span></div>
      <div class="opt">${ico.work}<span>Mi trabajo</span></div></div>`,
  },
  {
    id: '04-class', n: '4', t0: 10.5, t1: 15.5, title: 'A short class about your thing: hear, read, say',
    cap: 'Clases cortas sobre lo tuyo. Escuchas, lees y hablas.',
    moves: '"Lento" pulses with sound bars, the guide line lights up syllable by syllable, then the microphone pulses. "I like" and "Me gusta" share one colour. The avatar gets its first item; one squiggle in the strip turns into "I like".',
    trans: 'To 5a: the card shrinks to a small site chip at the top; the tutor panel opens below it (0.5 s).',
    vis: `${strip(S_ONE)}<div class="card">
      <div class="chead"><div><div class="csub2">TU CLASE</div><div class="ctitle sm">La Fórmula 1 y yo</div></div>${badge(['head-racing-cap'], true)}</div>
      <div class="es"><u>Me gusta</u> la Fórmula 1.</div>
      <div class="en"><mark>I like</mark> Formula 1.</div>
      <div class="say">ai laik FOR-miu-la uan</div>
      <div class="btns"><span class="btn act">${ico.play}Lento${bars(4)}</span><span class="btn">${ico.play}Normal</span><span class="btn">${ico.mic}Dilo tú</span></div></div>`,
  },
  {
    id: '05a-tutor', n: '5a', t0: 15.5, t1: 19.5, title: 'The class continues by voice with your tutor',
    cap: 'Sigues hablando con tu profe, en tu propio ChatGPT.',
    moves: 'The button is pressed, the arrow draws downwards, the panel opens. Bubbles appear in turn, each with moving sound bars (it is a spoken conversation).',
    trans: 'To 5b: the bubbles fold into a note card (0.4 s).',
    vis: `${strip(S_ONE)}<div class="site"><b class="wm s">Ya Entendí</b><span class="go">Seguir con mi profe</span></div>
      <div class="arrow">${ico.down}</div>
      <div class="tutor"><div class="thead">${ico.voice}<b>Tu profe</b><span class="own">en tu ChatGPT</span></div>
        <div class="bub l">${bars(4, '#3557e0')}Hola. Esta es tu clase 1.</div>
        <div class="bub r">${ico.mic}I like Formula 1.${bars(4, '#e2512f')}</div>
        <div class="bub l">${bars(4, '#3557e0')}¡Muy bien!</div></div>`,
  },
  {
    id: '05b-note', n: '5b', t0: 19.5, t1: 22.5, title: 'The tutor writes a note; you bring it back',
    cap: 'Al final te deja una nota para tu próxima clase.',
    moves: 'The note card travels up from the tutor panel into the site card, which answers with a green tick. The avatar gets a microphone.',
    trans: 'To 6: the site card widens into the log (0.4 s).',
    vis: `${strip(S_ONE)}<div class="card short">
        <div class="chead">${badge(['head-racing-cap', 'held-microphone'], true)}<div class="saved"><div class="ok">${ico.check}Nota guardada</div><div class="csub">Tu próxima clase empieza con un repaso.</div></div></div></div>
      <div class="note"><b>NOTA DE CLASE</b><span>Frases bien: 4 de 5</span><span>Por repasar: 1</span></div><div class="uparrow">${ico.up}</div>
      <div class="tutor mini"><div class="thead">${ico.voice}<b>Tu profe</b><span class="own">en tu ChatGPT</span></div></div>`,
  },
  {
    id: '06-every-day', n: '6', t0: 22.5, t1: 27, title: 'A little English every day (time passes)',
    cap: 'Y un poco de inglés cada día. Eso es lo que más ayuda.',
    moves: 'Day dots fill in one after another while the counter runs from "Día 1" to "Día 24"; a few stay empty. A first small milestone gets its tick. More squiggles in the strip turn into words.',
    trans: 'To 7a: the card drops away and the strip grows back into the kitchen speech bubble (0.5 s).',
    vis: `${strip(S_MORE)}<div class="card">
      <div class="chead"><div><div class="ctitle">Tu registro</div><div class="day">Día 24</div></div>${badge(['head-racing-cap', 'neck-bandana', 'held-microphone'])}</div>
      <div class="log"><div class="grid">${[1,1,2,1,0,3,1, 1,2,1,1,3,0,1, 2,1,1,0,1,3,1, 1,1,2,4,4,4,4].map(k => `<i class="d${k}"></i>`).join('')}</div>
        <div class="leg"><span><i class="d1"></i>clase</span><span><i class="d2"></i>canción</span><span><i class="d3"></i>video</span></div></div>
      <div class="ms done">${ico.check}Una palabra en una canción</div>
      <div class="ms todo">Entender algo sin traducir</div></div>`,
  },
  {
    id: '07a-click', n: '7a', t0: 27, t1: 29.5, title: 'The click',
    cap: 'Y un día, sin buscarlo…',
    moves: 'Same kitchen as shot 2, same noise. One squiggle snaps into "I like" (the words the viewer learned in shot 4). The avatar looks up; a heart appears as the meaning, with no Spanish word.',
    trans: 'To 7b: the bulb drops onto the head with a small bounce (0.3 s).',
    vis: kitchen({ tokens: [52, 30, { t: 'I like', pop: true }, 66, 38, 58, 26, 48, 62, 34], items: ['neck-bandana', 'held-mug'], thought: ico.heart }),
  },
  {
    id: '07b-name', n: '7b', t0: 29.5, t1: 32, title: 'The thought is the name of the site',
    cap: '¡Ya entendí!', capClass: 'big', sub: '✓ Hito guardado en tu registro',
    moves: 'The bulb is the keepsake of this milestone; a small line under the caption shows it was saved in the log. In the last second the caption cross-fades to the poster caption, so the final frame is frame 1.',
    trans: 'Loop: the last frame equals the first. No cut is visible.',
    vis: kitchen({ tokens: N_ONE, items: ['neck-bandana', 'held-mug', 'head-idea'], thought: ico.heart }),
  },
];

const CSS = `
:root{--ink:#17203a;--soft:#55607a;--bg:#f7f4ee;--line:#e7e1d6;--accent:#ff6b4a;--accent-dark:#e2512f;--green:#1f9d6b;--green-soft:#e3f5ec;--blue:#3557e0;--blue-soft:#e8edff;--yellow:#ffc94d}
*{box-sizing:border-box;margin:0;padding:0}
body{width:390px;height:844px;background:var(--bg);font-family:Inter,system-ui,sans-serif;color:var(--ink);overflow:hidden;position:relative}
.hdr{height:56px;display:flex;align-items:center;justify-content:space-between;padding:0 16px}
.wm{font-weight:800;font-size:21px;letter-spacing:-.3px}.wm:after{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--accent);margin-left:3px}
.wm.s{font-size:15px}.wm.s:after{width:6px;height:6px}
.tag{font-size:11px;color:var(--soft);border:1px dashed #b9bfd0;border-radius:6px;padding:2px 6px}
.stage{width:390px;height:488px;position:relative;overflow:hidden;background:#fff;outline:2px solid var(--ink)}
.vis{position:absolute;left:0;top:0;width:390px;height:384px;overflow:hidden;background:var(--bg)}
.cap{position:absolute;left:0;top:384px;width:390px;height:104px;background:#fffaf2;border-top:2px solid var(--ink);padding:8px 18px;display:flex;flex-direction:column;justify-content:center;gap:5px}
.cap b{font-size:24px;line-height:1.17;font-weight:800;letter-spacing:-.2px}
.cap.big b{font-size:44px;color:var(--accent-dark);text-align:center}.cap.big small{text-align:center;color:var(--green);font-size:15px;font-weight:800}.land .cap.big small{text-align:left}
.cap small{font-size:13.5px;font-weight:600;color:var(--soft)}
/* kitchen */
.scene{position:absolute;inset:0}
.bubble{position:absolute;left:12px;top:12px;width:300px;height:86px;background:#fffaf2;border:3px solid var(--ink);border-radius:22px;padding:11px 14px;display:flex;flex-wrap:wrap;align-content:center;gap:7px 9px;align-items:center}
.bubblepatch{position:absolute;left:255px;top:92px;width:26px;height:6px;background:#fffaf2}
.sq{flex:none}
.word{font-weight:800;font-size:19px;line-height:1;background:var(--accent);color:#fff;border-radius:9px;padding:5px 9px;white-space:nowrap}
.word.pop{position:relative;outline:3px solid var(--yellow);outline-offset:2px}.word.pop:after{content:"";position:absolute;inset:-13px -18px;border-radius:50%;border:3px dashed var(--yellow)}
.who{position:absolute;left:-2px;top:104px;width:290px;height:290px}.who .inner{position:absolute;inset:0}
.th{position:absolute;background:#fffaf2;border:3px solid var(--ink);border-radius:50%}
.th.t1{left:232px;top:212px;width:12px;height:12px}.th.t2{left:246px;top:192px;width:18px;height:18px}
.th.t3{left:238px;top:118px;width:66px;height:66px;display:flex;align-items:center;justify-content:center}
.q{font-size:38px;font-weight:800;color:var(--soft)}
.hito{position:absolute;right:10px;bottom:10px;background:var(--green);color:#fff;font-weight:700;font-size:15px;border-radius:999px;padding:7px 13px;display:flex;gap:6px;align-items:center;border:2px solid var(--ink)}
/* strip of "what English sounds like" */
.strip{position:absolute;left:0;top:0;width:390px;height:46px;background:#eef1f8;border-bottom:2px solid var(--ink);display:flex;align-items:center;gap:8px;padding:0 12px}
.strip .row{display:flex;gap:6px;align-items:center;overflow:hidden;white-space:nowrap}
.strip .word{font-size:14px;padding:4px 7px;border-radius:7px}
/* cards */
.card{position:absolute;left:16px;right:16px;top:58px;bottom:12px;background:#fff;border:2px solid var(--ink);border-radius:20px;padding:13px 14px;display:flex;flex-direction:column;gap:8px}
.card.short{bottom:auto;height:104px;justify-content:center}
.chead{display:flex;justify-content:space-between;align-items:center;gap:12px}
.ctitle{font-size:22px;font-weight:800}.ctitle.sm{font-size:18px}
.csub{font-size:15px;color:var(--soft);font-weight:600;margin-top:2px}.csub2{font-size:12px;font-weight:800;color:var(--accent-dark);letter-spacing:.6px}
.badge{flex:none;width:64px;height:64px;position:relative;border-radius:21.67%}.badge .clip{position:absolute;inset:0;border-radius:21.67%;overflow:hidden;border:2px solid var(--ink)}
.badge.new{box-shadow:0 0 0 4px var(--yellow)}
.opt{height:52px;border:2px solid var(--ink);border-radius:14px;display:flex;align-items:center;gap:12px;padding:0 14px;font-size:20px;font-weight:700;position:relative}
.opt.on{background:var(--accent);color:#fff}
.tap{position:absolute;right:22px;top:9px;width:34px;height:34px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 3px var(--ink)}
.es{font-size:19px;font-weight:600;color:var(--soft);margin-top:4px}.es u{text-decoration:none;border-bottom:4px solid var(--accent)}
.en{font-size:35px;font-weight:800;letter-spacing:-.6px;line-height:1.1}.en mark{background:var(--accent);color:#fff;border-radius:9px;padding:0 7px}
.say{align-self:flex-start;background:var(--blue-soft);color:var(--blue);font-weight:700;font-size:19px;border-radius:10px;padding:6px 11px}
.btns{display:flex;gap:7px;margin-top:auto}.btn{flex:1;height:46px;border:2px solid var(--ink);border-radius:13px;display:flex;align-items:center;justify-content:center;gap:5px;font-weight:700;font-size:14.5px;white-space:nowrap}
.btn.act{background:var(--ink);color:#fff}
.bars{display:inline-flex;align-items:center;gap:2px;height:20px}.bars i{width:3px;border-radius:2px}
/* hand-off */
.site{position:absolute;left:16px;right:16px;top:56px;height:46px;background:#fff;border:2px solid var(--ink);border-radius:14px;display:flex;align-items:center;justify-content:space-between;padding:0 6px 0 12px}
.go{background:var(--accent);color:#fff;font-weight:800;font-size:15px;border-radius:10px;padding:8px 12px;box-shadow:0 0 0 3px var(--yellow)}
.arrow{position:absolute;left:255px;top:103px}
.tutor{position:absolute;left:16px;right:16px;top:132px;bottom:10px;background:#fffaf2;border:2px solid var(--ink);border-radius:20px;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
.tutor.mini{top:auto;bottom:10px;height:54px;opacity:.75}
.thead{display:flex;align-items:center;gap:8px;font-size:18px}.thead b{font-weight:800}
.own{margin-left:auto;font-size:14px;font-weight:700;color:var(--soft);border:1.5px dashed var(--soft);border-radius:8px;padding:3px 8px}
.bub{font-size:17px;font-weight:700;border-radius:16px;padding:9px 12px;display:flex;align-items:center;gap:8px;max-width:88%;border:2px solid var(--ink)}
.bub.l{align-self:flex-start;background:var(--blue-soft);border-bottom-left-radius:4px}
.bub.r{align-self:flex-end;background:#ffe3db;border-bottom-right-radius:4px;color:var(--accent-dark)}
.saved .ok{display:flex;align-items:center;gap:6px;color:var(--green);font-weight:800;font-size:20px}
.saved{flex:1}
.note{position:absolute;left:92px;top:184px;width:206px;background:#fff1dc;border:2px solid var(--ink);border-radius:10px;padding:10px 14px;display:flex;flex-direction:column;gap:3px;transform:rotate(-4deg);box-shadow:5px 6px 0 rgba(23,32,58,.18)}
.note b{font-size:13px;letter-spacing:.8px}.note span{font-size:17px;font-weight:700}
.uparrow{position:absolute;left:320px;top:196px}
/* log */
.day{display:inline-block;margin-top:4px;background:var(--yellow);border:2px solid var(--ink);border-radius:999px;font-weight:800;font-size:15px;padding:2px 10px}
.log{display:flex;gap:16px;align-items:center}
.grid{display:grid;grid-template-columns:repeat(7,22px);gap:6px}
.grid i,.leg i{width:22px;height:22px;border-radius:50%;display:block;border:2px solid var(--ink)}
.d0{background:#fff;border-style:dashed!important;border-color:#b9bfd0!important}.d1{background:var(--accent)}.d2{background:var(--yellow)}.d3{background:var(--blue)}.d4{background:#fff;border-color:var(--line)!important}
.leg{display:flex;flex-direction:column;gap:7px;font-size:14px;font-weight:700}.leg span{display:flex;align-items:center;gap:7px}.leg i{width:16px;height:16px}
.ms{font-size:15px;font-weight:700;border-radius:999px;padding:6px 12px;display:flex;align-items:center;gap:6px;align-self:flex-start}
.ms.done{background:var(--green-soft);color:var(--green);border:2px solid var(--green)}.ms.todo{color:var(--soft);border:2px dashed var(--soft)}
/* below the video: the page, then sketch notes */
.page{height:74px;margin:10px 16px 0;border:1.5px dashed #b9bfd0;border-radius:12px;display:flex;align-items:center;gap:12px;padding:0 12px}
.cta{background:var(--accent);color:#fff;font-weight:800;font-size:16px;border-radius:12px;padding:11px 16px;white-space:nowrap}
.page span{font-size:11.5px;color:var(--soft);line-height:1.3}
.notes{margin:10px 16px 0;font-size:12.5px;line-height:1.36;color:var(--ink)}
.notes h1{font-size:14px;font-weight:800;margin-bottom:4px}.notes h1 em{font-style:normal;color:var(--accent-dark)}
.notes p{margin-top:4px}.notes b{font-weight:800}
/* landscape (desktop hero, tablet) */
body.land{width:800px;height:450px}
.land .stage{width:800px;height:450px;outline:0}
.land .vis{zoom:1.172}
.land .cap{left:457px;top:0;width:343px;height:450px;border-top:0;border-left:2px solid var(--ink);padding:28px 30px;gap:14px;justify-content:center}
.land .cap b{font-size:33px;line-height:1.14}.land .cap.big b{font-size:52px;text-align:left}
.land .cap small{font-size:16px}
.land .cap .wm{position:absolute;left:30px;top:24px}
.land .cap .meta{position:absolute;left:30px;bottom:18px;font-size:11.5px;color:var(--soft);font-weight:500}
`;

const fmt = x => x.toFixed(1);
function page(f, land) {
  const cap = `<div class="cap ${f.capClass || ''}">${land ? '<span class="wm">Ya Entendí</span>' : ''}<b>${f.cap}</b>${f.sub ? `<small>${f.sub}</small>` : ''}${land ? `<span class="meta">Sketch · shot ${f.n} · ${fmt(f.t0)}–${fmt(f.t1)} s · landscape 16:9</span>` : ''}</div>`;
  const stage = `<div class="stage"><div class="vis">${f.vis}</div>${cap}</div>`;
  if (land) return `<!doctype html><meta charset="utf-8"><style>${CSS}</style><body class="land">${stage}`;
  return `<!doctype html><meta charset="utf-8"><style>${CSS}</style><body>
<div class="hdr"><span class="wm">Ya Entendí</span><span class="tag">page header (not video)</span></div>
${stage}
<div class="page"><span class="cta">Empezar gratis</span><span>The page continues here (not video). The video is 4:5 so this button stays on the first screen.</span></div>
<div class="notes"><h1>Shot ${f.n} · <em>${fmt(f.t0)}–${fmt(f.t1)} s</em> · ${f.title}</h1><p><b>Moves:</b> ${f.moves}</p><p><b>Transition:</b> ${f.trans}</p></div>`;
}

const LAND = ['01-poster', '04-class', '05a-tutor'];
for (const f of frames) {
  fs.writeFileSync(path.join(OUT, `${f.id}.html`), page(f, false));
  if (LAND.includes(f.id)) fs.writeFileSync(path.join(OUT, `land-${f.id}.html`), page(f, true));
}

// ---------- contact sheet ----------
const S = 0.8, W = Math.round(390 * S), H = Math.round(844 * S);
const cell = (f, loop) => `<figure><div class="fr" style="width:${W}px;height:${H}px"><iframe src="frames/${f.id}.html" width="390" height="844" style="transform:scale(${S})"></iframe></div>
<figcaption><div class="t">${loop ? '↻ Loop' : `Shot ${f.n}`} · ${loop ? '32.0 s = 0.0 s' : `${fmt(f.t0)}–${fmt(f.t1)} s`}</div><div class="c">“${f.cap}”</div><div class="x">${loop ? 'The last frame is the first frame: the video ends on its own poster and restarts without a visible cut.' : f.trans}</div></figcaption></figure>`;
const LS = 0.66;
const sheet = `<!doctype html><meta charset="utf-8"><title>Storyboard A · contact sheet</title><style>
body{margin:0;padding:28px 30px 34px;background:#fff;font-family:Inter,system-ui,sans-serif;color:#17203a;width:1700px;box-sizing:border-box}
h1{font-size:30px;font-weight:800;margin:0 0 6px}h1 em{font-style:normal;color:#e2512f}
.lead{font-size:17px;line-height:1.4;max-width:1500px;color:#17203a;margin:0 0 20px}
h2{font-size:19px;margin:26px 0 10px}
.g{display:grid;grid-template-columns:repeat(5,${W}px);gap:22px 20px}
figure{margin:0}.fr{overflow:hidden;border:1px solid #c5cde3;border-radius:6px}
iframe{border:0;transform-origin:0 0;display:block}
.t{font-size:17px;font-weight:800;margin-top:8px}.c{font-size:17px;font-weight:700;color:#e2512f;margin-top:3px;line-height:1.25}.x{font-size:13px;color:#55607a;margin-top:4px;line-height:1.35}
.l{display:flex;gap:20px}
</style>
<h1>Storyboard A · <em>“¡Ya entendí!”</em> · 32 s, silent, loops · portrait 4:5 inside a 390×844 phone page</h1>
<p class="lead">English starts as noise (grey squiggles). The video teaches the viewer two words through the real product steps, then lets the viewer catch them inside the noise: a small version of the moment the site exists for. It opens and ends on that moment, so the last frame is the poster frame.</p>
<div class="g">${frames.map(f => cell(f)).join('')}${cell(frames[0], true)}</div>
<h2>Landscape 16:9 (desktop hero, tablet): same picture on the left, caption on the right. Three key shots.</h2>
<div class="l">${LAND.map(id => { const f = frames.find(x => x.id === id); return `<figure><div class="fr" style="width:${Math.round(800 * LS)}px;height:${Math.round(450 * LS)}px"><iframe src="frames/land-${id}.html" width="800" height="450" style="transform:scale(${LS})"></iframe></div><figcaption><div class="t">Shot ${f.n} · landscape</div></figcaption></figure>`; }).join('')}</div>`;
fs.writeFileSync(path.join(HERE, 'contact-sheet.html'), sheet);

// ---------- render ----------
const browser = await chromium.launch();
const shot = async (file, w, h, out, opts = {}) => {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: opts.dsf || 1 });
  await p.goto('file://' + file, { waitUntil: 'networkidle' });
  await p.waitForTimeout(opts.wait || 150);
  await p.screenshot({ path: out, fullPage: !!opts.full, clip: opts.clip });
  await p.close();
};
for (const f of frames) {
  await shot(path.join(OUT, `${f.id}.html`), 390, 844, path.join(OUT, `${f.id}.png`));
  if (LAND.includes(f.id)) await shot(path.join(OUT, `land-${f.id}.html`), 800, 450, path.join(OUT, `land-${f.id}.png`));
}
fs.mkdirSync(path.join(HERE, 'animatic-src'), { recursive: true });
for (const f of frames) await shot(path.join(OUT, `${f.id}.html`), 390, 844, path.join(HERE, 'animatic-src', `${f.id}.png`), { dsf: 2, clip: { x: 0, y: 56, width: 390, height: 488 } });
fs.writeFileSync(path.join(HERE, 'animatic-src', 'list.txt'), [...frames, { ...frames[0], t0: 32, t1: 33 }].map(f => `file '${f.id}.png'\nduration ${f.t1 - f.t0}`).join('\n') + `\nfile '01-poster.png'\n`);
await shot(path.join(OUT, '01-poster.html'), 390, 844, path.join(HERE, 'poster.png'), { dsf: 2, clip: { x: 0, y: 56, width: 390, height: 488 } });
// tall viewport: frames below the fold are iframes and must be inside the viewport to paint
await shot(path.join(HERE, 'contact-sheet.html'), 1700, 2200, path.join(HERE, 'contact-sheet.png'), { full: true, wait: 800 });
await browser.close();
// animatic: the stage of each shot held for its real duration, hard cuts, no audio track
const { execSync } = await import('node:child_process');
execSync(`ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -vf fps=30,format=yuv420p -c:v libx264 -crf 26 -preset slow -movflags +faststart -an ../animatic.mp4`, { cwd: path.join(HERE, 'animatic-src') });
fs.rmSync(path.join(HERE, 'animatic-src'), { recursive: true });
console.log('ok', frames.length, 'frames');
