// One overview picture per direction: the first screen of every view on a phone, side by side.
//   node design/tools/overview.js <outDir>      (writes design-a.png, design-b.png, design-c.png)
const { chromium, devices } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const out = path.resolve(process.argv[2] || path.join(ROOT, 'screens'));
const INFO = {
  a: ['A · Cuaderno', 'El sitio es tu cuaderno de inglés: papel, tinta y fechas. Calmado y adulto.', ['#F7F1E5', '#17203A', '#A8371F', '#17694A', '#FFE28A']],
  b: ['B · Conversa', 'El sitio es una conversación, como las del celular: un botón grande a la vez.', ['#EEF1F8', '#1B2247', '#2F45C5', '#FFE9A6', '#C2331A']],
  c: ['C · Álbum', 'El sitio es un álbum de láminas, dibujado como los avatares: cada momento es una lámina.', ['#FFFAF2', '#17203A', '#FF6B4A', '#FFC94D', '#8CC7A6']],
};
const VIEWS = [
  ['01-landing', 'Portada'], ['02-calibration', 'Primeros ajustes'], ['03-about-you', 'Cuéntame de ti'], ['04-home', 'Hoy'],
  ['05-lesson-listen', 'Clase: escuchar'], ['06-lesson-speak', 'Clase: hablar'], ['07-lesson-end', 'Fin de clase y ChatGPT'],
  ['08-tutor-note', 'Nota del tutor'], ['09-log', 'Diario y momentos'], ['10-milestone', 'Un momento vivido'],
  ['11-progress', 'Avance'], ['12-avatar', 'Avatar y desbloqueos'], ['13-profile', 'Lo que sé de ti'],
];

(async () => {
  const browser = await chromium.launch();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'overview-'));
  for (const d of Object.keys(INFO)) {
    const ctx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
    for (const [v] of VIEWS) {
      const p = await ctx.newPage();
      await p.goto('file://' + path.join(ROOT, d, v + '.html'));
      await p.evaluate(() => document.fonts.ready);
      await p.waitForLoadState('networkidle');
      await p.screenshot({ path: path.join(tmp, `${d}-${v}.png`), animations: 'disabled' });
      await p.close();
    }
    await ctx.close();
    const [name, idea, colors] = INFO[d];
    const cells = VIEWS.map(([v, label], i) => `<figure><img src="file://${path.join(tmp, `${d}-${v}.png`)}"><figcaption>${i + 1}. ${label}</figcaption></figure>`).join('');
    const html = `<!doctype html><meta charset="utf-8"><style>
      body{margin:0;background:#20242f;color:#fff;font:16px/1.4 system-ui,sans-serif;width:1930px}
      header{display:flex;align-items:center;gap:24px;padding:22px 24px 6px}
      h1{font-size:34px;margin:0;white-space:nowrap} p{margin:0;font-size:19px;color:#d8dbe6;flex:1}
      .sw{display:flex;gap:6px}.sw i{width:34px;height:34px;border-radius:8px;border:2px solid #fff}
      main{display:grid;grid-template-columns:repeat(7,250px);gap:14px 20px;padding:16px 24px 22px}
      figure{margin:0} img{width:250px;height:500px;display:block;border-radius:14px;border:1px solid #555a6b}
      figcaption{font-size:15px;padding-top:6px;color:#e6e8f0;font-weight:600}
      .note{align-self:end;font-size:15px;color:#c3c7d6;line-height:1.5}
    </style><header><h1>${name}</h1><p>${idea}</p><div class="sw">${colors.map(c => `<i style="background:${c}"></i>`).join('')}</div></header>
    <main>${cells}<div class="note">Primera pantalla de cada vista en un celular de 390 px (emulación en Chromium). Las vistas completas y los demás tamaños están en design/index.html.</div></main>`;
    const file = path.join(tmp, `${d}.html`);
    fs.writeFileSync(file, html);
    const page = await browser.newPage({ viewport: { width: 1930, height: 800 }, deviceScaleFactor: 2 });
    await page.goto('file://' + file);
    await page.waitForFunction(() => [...document.images].every(i => i.complete));
    fs.mkdirSync(out, { recursive: true });
    await page.screenshot({ path: path.join(out, `design-${d}.png`), fullPage: true });
    const size = await page.evaluate(() => [document.documentElement.scrollWidth * 2, document.documentElement.scrollHeight * 2]);
    console.log(`design-${d}.png`, size.join(' x '));
    await page.close();
  }
  await browser.close();
})();
