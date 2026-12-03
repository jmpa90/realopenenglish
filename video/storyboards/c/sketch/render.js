// Renders every sketch frame to PNG, then the contact sheet.
// Usage: node render.js      (needs Playwright; here it lives in /opt/node-tools)
const path = require('path');
const fs = require('fs');
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }

const here = __dirname;
const url = f => 'file://' + path.join(here, f);
const N = 8;

(async () => {
  fs.mkdirSync(path.join(here, 'png'), { recursive: true });
  const browser = await pw.chromium.launch();

  // Portrait frames at exactly 390 x 844, landscape at 832 x 468 (16:9).
  for (const [layout, w, h, name] of [['p', 390, 844, 'portrait'], ['l', 832, 468, 'landscape']]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    for (let n = 1; n <= N; n++) {
      await page.goto(`${url('frames.html')}?shot=${n}&layout=${layout}`);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(() => {
        const f = document.getElementById('frame');
        const bad = [];
        for (const el of f.querySelectorAll('.prop, .av, .cap')) {
          if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)
            bad.push(`${el.className}: ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`);
        }
        return bad;
      });
      if (overflow.length) console.log(`overflow ${name} shot ${n}:`, overflow.join(' | '));
      await page.locator('#frame').screenshot({ path: path.join(here, 'png', `${name}-${String(n).padStart(2, '0')}.png`) });
    }
    await page.close();
  }

  const sheet = await browser.newPage({ viewport: { width: 1690, height: 1000 }, deviceScaleFactor: 1 });
  await sheet.goto(url('contact-sheet.html'));
  await sheet.waitForLoadState('networkidle');
  await sheet.screenshot({ path: path.join(here, '..', 'contact-sheet.png'), fullPage: true });
  await browser.close();
  console.log('done');
})();
