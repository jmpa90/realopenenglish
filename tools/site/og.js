#!/usr/bin/env node
/* The sharing pictures of the public pages (Open Graph and X cards, 1200×630) and the logo (512×512), drawn from
   our own type, colours and Open Peeps people (CC0, assets/THIRD-PARTY.md) with Playwright's Chromium, and kept in
   assets/og/ (committed: the deploy job has no browser). Run it after adding a topic or an article; the build's
   --check lists any page without its picture.

     node tools/site/og.js [name-part]      (needs "npm ci" in tests/ and "npx playwright install chromium") */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const { chromium } = require(path.join(ROOT, 'tests', 'node_modules', 'playwright'));
const site = require('./build');
const { esc } = require('./layout');

const font = f => 'data:font/woff2;base64,' + fs.readFileSync(path.join(ROOT, 'assets/fonts', f)).toString('base64');
const PEOPLE = ['rosa', 'cafe', 'explica'].map(n => fs.readFileSync(path.join(ROOT, 'assets/people', n + '.svg'), 'utf8'));
const VOLUME = '<svg viewBox="0 0 24 24" fill="none" stroke="#1f2d5c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/></svg>';
const STYLE = `
@font-face { font-family: B; src: url(${font('bricolage-grotesque-wght.woff2')}); font-weight: 600 800; }
@font-face { font-family: X; src: url(${font('lexend-wght.woff2')}); font-weight: 400 600; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; background: #fffcf8; font-family: X; color: #1f2d5c; overflow: hidden; }
.card { position: absolute; inset: 36px; background: #fff; border: 3px solid #e6e0d8; border-radius: 48px; padding: 48px 56px; }
.logo { font-family: B; font-weight: 800; font-size: 44px; letter-spacing: -.02em; }
.logo i { font-style: normal; color: #3e63dd; position: relative; }
.logo i::after { content: ""; position: absolute; left: 0; right: 0; bottom: -2px; height: 7px; border-radius: 9px; background: #ffc53d; }
.kick { margin-top: 26px; font-weight: 600; font-size: 28px; color: #c2290c; }
h1 { font-family: B; font-weight: 800; font-size: 60px; line-height: 1.06; letter-spacing: -.025em; margin-top: 8px; max-width: 730px; text-wrap: balance; }
.ph { position: absolute; left: 56px; bottom: 44px; display: flex; gap: 22px; align-items: center; max-width: 780px; }
.play { flex: none; width: 76px; height: 76px; border-radius: 24px; background: #ffc53d; box-shadow: 0 5px 0 #e2a336; display: grid; place-items: center; }
.play svg { width: 40px; height: 40px; }
.en { font-family: B; font-weight: 700; font-size: 38px; line-height: 1.1; }
.say { margin-top: 6px; display: inline-block; background: #eef3ff; color: #3a5bc7; font-weight: 600; font-size: 24px; border-radius: 14px; padding: 3px 14px; }
.peep { position: absolute; right: 30px; bottom: 0; width: 300px; }
.peep svg { width: 100%; height: auto; display: block; }
.sq { width: 512px; height: 512px; }
`;
function html(c, i) {
  if (c.logo) return `<style>${STYLE} body { width: 512px; height: 512px; } .card { inset: 24px; display: grid; place-items: center; border-radius: 96px; }
    .logo { font-size: 96px; text-align: center; line-height: 1.05; } .logo i::after { height: 14px; bottom: -6px; }</style>
    <div class="card"><div class="logo">Ya<br><i>entendí</i></div></div>`;
  const big = c.title.length > 46;
  return `<style>${STYLE}${big ? 'h1 { font-size: 52px; }' : ''}</style><div class="card">
    <div class="logo">Ya <i>entendí</i></div>
    <div class="kick">${esc(c.kicker)}</div>
    <h1>${esc(c.title)}</h1>
    ${c.phrase ? `<div class="ph"><div class="play">${VOLUME}</div><div><div class="en">${esc(c.phrase.en)}</div><div class="say">${esc(c.phrase.say)}</div></div></div>` : ''}
    <div class="peep">${PEOPLE[i % PEOPLE.length]}</div></div>`;
}

(async () => {
  const res = site.build();
  const home = { file: 'inicio.png', kicker: 'Clases de inglés gratis, desde cero', title: 'Clases de inglés que tratan de ti', phrase: site.phrase('soccer-1/p2 team=Colo-Colo') };
  const only = process.argv[2] || '';
  const list = [home].concat(site.cards(res.list, res.arts)).filter(c => c.file.includes(only));
  const dir = path.join(ROOT, 'assets/og');
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [i, c] of list.entries()) {
    await page.setViewportSize(c.logo ? { width: 512, height: 512 } : { width: 1200, height: 630 });
    await page.setContent(`<!doctype html><html lang="es"><meta charset="utf-8"><body>${html(c, i)}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(dir, c.file), type: 'png' });
  }
  await browser.close();
  console.log(`${list.length} pictures in assets/og/`);
})().catch(e => { console.error(e); process.exit(1); });
