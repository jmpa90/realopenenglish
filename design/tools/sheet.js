// Contact sheet for looking at many screens at once: node sheet.js <out.png> <cellWidth> <file.png ...>
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [out, w, ...files] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 100, height: 100 } });
  const html = `<body style="margin:0;background:#888;display:flex;gap:10px;padding:10px;align-items:flex-start;width:max-content">` +
    files.map(f => `<figure style="margin:0"><img src="file://${path.resolve(f)}" style="width:${w}px;display:block"><figcaption style="font:12px sans-serif;color:#fff">${path.basename(f)}</figcaption></figure>`).join('') + `</body>`;
  const tmp = require('os').tmpdir() + '/sheet-' + process.pid + '.html';
  require('fs').writeFileSync(tmp, html);
  await p.goto('file://' + tmp);
  await p.waitForFunction(() => [...document.images].every(i => i.complete));
  console.log(await p.evaluate(() => [...document.images].map(i => i.naturalWidth + 'x' + i.naturalHeight).join(' ')));
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
})();
