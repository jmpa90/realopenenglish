// Overview pictures: many screens side by side, so a direction can be judged from one image.
//   node design/tools/overview.js [outDir] [set ...]
// Sets: a b c (first screen of the 13 views of each original direction), r (every view of the proposal),
// r-lesson (the lesson flow alone), r-wide (tablet and desktop), r-settings (large text and high contrast).
// Files are written as design-<set>.png. Only Chromium emulation; see design/README.md.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const out = path.resolve(args[0] || path.join(ROOT, 'screens'));
const want = args.slice(1);
const PHONE = { ...devices['iPhone 13'], viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 };
const SMALL = { ...devices['iPhone SE (3rd gen)'], deviceScaleFactor: 2 };
const ABC = [
  ['01-landing', 'Portada'], ['02-calibration', 'Primeros ajustes'], ['03-about-you', 'Cuéntame de ti'], ['04-home', 'Hoy'],
  ['05-lesson-listen', 'Clase: escuchar'], ['06-lesson-speak', 'Clase: hablar'], ['07-lesson-end', 'Fin de clase y ChatGPT'],
  ['08-tutor-note', 'Nota del tutor'], ['09-log', 'Diario y momentos'], ['10-milestone', 'Un momento vivido'],
  ['11-progress', 'Avance'], ['12-avatar', 'Avatar y desbloqueos'], ['13-profile', 'Lo que sé de ti'],
];
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'r', 'views.json'), 'utf8'));
const pick = (...slugs) => slugs.map(s => R.find(v => v[0] === s));
const PAL_R = ['#F7F1E5', '#17203A', '#A8371F', '#17694A', '#FFE28A'];
const phone = (dir, views, extra = {}) => views.map(([v, label]) => ({ dir, v, label, ctx: PHONE, ...extra }));

const SETS = {
  a: { title: 'A · Cuaderno', idea: 'El sitio es tu cuaderno de inglés: papel, tinta y fechas. Calmado y adulto.', pal: PAL_R, cols: 7, w: 250, items: phone('a', ABC) },
  b: { title: 'B · Conversa', idea: 'El sitio es una conversación, como las del celular: un botón grande a la vez.', pal: ['#EEF1F8', '#1B2247', '#2F45C5', '#FFE9A6', '#C2331A'], cols: 7, w: 250, items: phone('b', ABC) },
  c: { title: 'C · Álbum', idea: 'El sitio es un álbum de láminas, dibujado como los avatares: cada momento es una lámina.', pal: ['#FFFAF2', '#17203A', '#FF6B4A', '#FFC94D', '#8CC7A6'], cols: 7, w: 250, items: phone('c', ABC) },
  r: { title: 'La propuesta · todas las vistas', idea: 'Cuaderno como base, con el micrófono fijo, la nota de voz y los momentos con nombre. Clase 1 real de Fórmula 1.', pal: PAL_R, cols: 8, w: 236, items: phone('r', R) },
  'r-lesson': {
    title: 'La propuesta · la clase, paso a paso', idea: 'Clase 1 de Fórmula 1, con el texto real de la lección: preguntas en español, frase con español, inglés y «así se lee», audio lento y normal, decirla en voz alta, practicar, conversar, ¿otra?, la búsqueda de palabras y el «¿te pasó?» del día siguiente.',
    pal: PAL_R, cols: 7, w: 270,
    items: phone('r', pick('10-lesson-intro', '11-lesson-slots', '12-lesson-slot-name', '13-lesson-repeat', '14-lesson-repeat-heard', '15-lesson-notice', '16-lesson-practice-gap',
      '17-lesson-practice-order', '18-lesson-talk', '19-lesson-more', '20-lesson-end', '22-handoff', '06-home-next', '21-lesson-recall')),
  },
  'r-wide': {
    title: 'La propuesta · tablet y computador', idea: 'iPad horizontal (1080 px) y computador (1280 px): índice al costado, clase en dos columnas, atajos de teclado.', pal: PAL_R, cols: 3, w: 620, ratio: 0.66,
    items: [
      ...pick('06-home-next', '13-lesson-repeat', '20-lesson-end').map(([v, label]) => ({ dir: 'r', v, label: label + ' · iPad horizontal', ctx: { ...devices['iPad (gen 7) landscape'], deviceScaleFactor: 1.5 } })),
      ...pick('14-lesson-repeat-heard', '25-moments', '31-profile').map(([v, label]) => ({ dir: 'r', v, label: label + ' · computador', ctx: { viewport: { width: 1280, height: 845 }, deviceScaleFactor: 1.5 } })),
    ],
  },
  'r-settings': {
    title: 'La propuesta · letra muy grande y más contraste', idea: 'iPhone chico (375 px). La acción principal queda siempre en la primera pantalla: el micrófono no se pierde con la letra más grande.', pal: PAL_R, cols: 8, w: 236, ratio: 667 / 375,
    items: [
      ...pick('06-home-next', '13-lesson-repeat', '18-lesson-talk', '20-lesson-end').map(([v, label]) => ({ dir: 'r', v, label: label + ' · letra muy grande', ctx: SMALL, q: '?texto=muy-grande' })),
      ...pick('06-home-next', '13-lesson-repeat', '46-state-self-report', '25-moments').map(([v, label]) => ({ dir: 'r', v, label: label + ' · más contraste', ctx: SMALL, q: '?contraste=alto' })),
    ],
  },
};

(async () => {
  const browser = await chromium.launch();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'overview-'));
  for (const [name, set] of Object.entries(SETS)) {
    if (want.length && !want.includes(name)) continue;
    const cells = [];
    for (const [i, it] of set.items.entries()) {
      const ctx = await browser.newContext(it.ctx);
      const p = await ctx.newPage();
      await p.goto('file://' + path.join(ROOT, it.dir, it.v + '.html') + (it.q || ''));
      await p.evaluate(() => document.fonts.ready);
      await p.waitForLoadState('networkidle');
      const file = path.join(tmp, `${name}-${i}.png`);
      await p.screenshot({ path: file, animations: 'disabled' });
      await ctx.close();
      cells.push(`<figure><img src="file://${file}"><figcaption>${i + 1}. ${it.label}</figcaption></figure>`);
    }
    const ratio = set.ratio || 2;
    const width = set.cols * set.w + (set.cols - 1) * 18 + 48;
    const html = `<!doctype html><meta charset="utf-8"><style>
      body{margin:0;background:#20242f;color:#fff;font:16px/1.4 system-ui,sans-serif;width:${width}px}
      header{display:flex;align-items:center;gap:24px;padding:22px 24px 6px}
      h1{font-size:32px;margin:0;white-space:nowrap} p{margin:0;font-size:18px;color:#d8dbe6;flex:1}
      .sw{display:flex;gap:6px}.sw i{width:32px;height:32px;border-radius:8px;border:2px solid #fff}
      main{display:grid;grid-template-columns:repeat(${set.cols},${set.w}px);gap:14px 18px;padding:16px 24px 22px}
      figure{margin:0} img{width:${set.w}px;height:${Math.round(set.w * ratio)}px;object-fit:cover;object-position:top;display:block;border-radius:12px;border:1px solid #555a6b}
      figcaption{font-size:14px;padding-top:6px;color:#e6e8f0;font-weight:600;line-height:1.3}
      footer{padding:0 24px 20px;font-size:14px;color:#c3c7d6}
    </style><header><h1>${set.title}</h1><p>${set.idea}</p><div class="sw">${set.pal.map(c => `<i style="background:${c}"></i>`).join('')}</div></header>
    <main>${cells.join('')}</main><footer>Primera pantalla de cada vista. Emulación en Chromium: no son los navegadores reales. Las maquetas completas están en design/index.html.</footer>`;
    const file = path.join(tmp, `${name}.html`);
    fs.writeFileSync(file, html);
    const page = await browser.newPage({ viewport: { width, height: 800 }, deviceScaleFactor: 2 });
    await page.goto('file://' + file);
    await page.waitForFunction(() => [...document.images].every(i => i.complete));
    fs.mkdirSync(out, { recursive: true });
    await page.screenshot({ path: path.join(out, `design-${name}.png`), fullPage: true });
    const size = await page.evaluate(() => [document.documentElement.scrollWidth * 2, document.documentElement.scrollHeight * 2]);
    console.log(`design-${name}.png`, size.join(' x '));
    await page.close();
  }
  await browser.close();
})();
