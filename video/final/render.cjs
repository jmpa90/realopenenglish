// Renders the final storyboard's sketch frames and the contact sheet.
//   node video/final/content.cjs && node video/final/render.cjs     (from the repository root)
// Output: video/final/png/{p,l}-<shot>.png, video/final/png/page.png, video/storyboard-final.png
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const dir = __dirname;
const url = f => 'file://' + path.join(dir, f);
const src = fs.readFileSync(path.join(dir, 'shots.js'), 'utf8');
const SHOTS = new Function('window', src + '; return window.SHOTS;')({});

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  const shoot = async (q, w, h, out) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(url('sketch.html?' + q));
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: path.join(dir, 'png', out), clip: { x: 0, y: 0, width: w, height: h } });
  };
  for (const s of SHOTS) {
    await shoot(`shot=${s.id}&layout=p`, 390, 488, `p-${s.id}.png`);
    await shoot(`shot=${s.id}&layout=l`, 800, 450, `l-${s.id}.png`);
  }
  await shoot('shot=1&layout=page', 390, 844, 'page.png');

  await page.setViewportSize({ width: 1800, height: 1000 });
  await page.goto(url('contact-sheet.html'));
  await page.waitForLoadState('networkidle');
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  if (height > 6000) throw new Error('contact sheet too tall: ' + height);
  const sheet = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1800, height } });
  await sheet.goto(url('contact-sheet.html'));
  await sheet.waitForLoadState('networkidle');
  await sheet.screenshot({ path: path.join(dir, '..', 'storyboard-final.png'), fullPage: true });
  console.log('contact sheet height', height);
  await browser.close();
})();
