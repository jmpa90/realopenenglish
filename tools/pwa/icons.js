/* Renders tools/pwa/icon.svg to the PNG icons of assets/icons/ with Playwright's Chromium (tests/node_modules):
     NODE_PATH=tests/node_modules node tools/pwa/icons.js
   any: a rounded square on a clear background (192, 512, and 32 for the browser tab); maskable: the full square,
   the drawing inside the central 80 % circle every launcher may cut to (192, 512); apple-touch-icon: the full
   square without transparency, iOS rounds it itself (180 for iPhone, 167 and 152 for iPad, 120 for older iPhones).
   The font is the page's own Bricolage Grotesque (OFL 1.1, assets/fonts/). Run it again after changing the SVG. */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'assets', 'icons');
const font = fs.readFileSync(path.join(ROOT, 'assets/fonts/bricolage-grotesque-wght.woff2')).toString('base64');
const svg = fs.readFileSync(path.join(__dirname, 'icon.svg'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
// [file, size, shape]: 'round' leaves the corners clear; 'full' is the whole square; 'mask' shrinks the drawing
// into the safe circle (the blue still fills the square).
const ICONS = [
  ['icon-32.png', 32, 'round'], ['icon-192.png', 192, 'round'], ['icon-512.png', 512, 'round'],
  ['maskable-192.png', 192, 'mask'], ['maskable-512.png', 512, 'mask'],
  ['apple-touch-icon.png', 180, 'full'], ['apple-touch-icon-167.png', 167, 'full'], ['apple-touch-icon-152.png', 152, 'full'],
  ['apple-touch-icon-120.png', 120, 'full']
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  fs.mkdirSync(OUT, { recursive: true });
  for (const [file, size, shape] of ICONS) {
    const inner = shape === 'mask' ? svg.replace('<path', '<g transform="translate(256 256) scale(.84) translate(-256 -256)"><path').replace('</svg>', '</g></svg>') : svg;
    const radius = shape === 'round' ? size * 0.22 : 0;
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<!doctype html><style>@font-face{font-family:"Bricolage Grotesque";src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:600 800}
      html,body{margin:0;background:transparent}div{width:${size}px;height:${size}px;border-radius:${radius}px;overflow:hidden}svg{display:block;width:100%;height:100%}</style><div>${inner}</div>`);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('div').screenshot({ path: path.join(OUT, file), omitBackground: shape === 'round' });
    console.log(file, size);
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
