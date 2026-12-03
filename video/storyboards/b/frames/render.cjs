// Renders the sketch frames and the contact sheets of storyboard B.
//   node frames/render.cjs        (from video/storyboards/b)
// Portrait frames: 390x844 (phone viewport, video stage in the page). Landscape frames: 1280x720 (stage only).
const { chromium } = require('playwright');
const path = require('path');

const dir = __dirname;
const out = path.join(dir, '..');
const url = f => 'file://' + path.join(dir, f);
const SHOTS = ['0', '1', '2a', '2b', '3a', '3b', '3c', '3d', '4', '5', '6'];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  for (const [i, s] of SHOTS.entries()) {
    const n = String(i).padStart(2, '0');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(url(`sketch.html?shot=${s}&layout=portrait`));
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: path.join(dir, `portrait-${n}-shot${s}.png`) });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(url(`sketch.html?shot=${s}&layout=landscape`));
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: path.join(dir, `landscape-${n}-shot${s}.png`) });
  }
  for (const [html, png, width] of [['contact-sheet.html', 'contact-sheet.png', 1720], ['contact-sheet-landscape.html', 'contact-sheet-landscape.png', 1720]]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(url(html));
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: path.join(out, png), fullPage: true });
  }
  await browser.close();
})();
