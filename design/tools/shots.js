// Render every mock-up on every device and audit it.
//   node design/tools/shots.js [direction ...] [--only=slug] [--no-shots] [--variants]
// Screens go to design/screens/<direction>/<view>--<device>.png, findings to design/screens/audit.json.
// Only Chromium is used. Device entries are Playwright's emulation descriptors (viewport, user agent,
// touch); they are not the real browsers. See design/README.md for what this does not verify.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DEVICES = [
  // key, descriptor, deviceScaleFactor used for the saved picture
  ['iphone-small', devices['iPhone SE (3rd gen)'], 2],
  ['iphone-large', devices['iPhone 16 Pro Max'], 2],
  ['android-mid', devices['Galaxy A55'], 2],
  ['ipad-portrait', devices['iPad (gen 7)'], 1],
  ['ipad-landscape', devices['iPad (gen 7) landscape'], 1],
  ['desktop-1280', { viewport: { width: 1280, height: 800 } }, 1],
  ['desktop-1920', { viewport: { width: 1920, height: 1080 } }, 1],
];
// Extra renders that exercise the reader settings and reflow.
const VARIANTS = [
  ['iphone-small--letra-muy-grande', devices['iPhone SE (3rd gen)'], 2, '?texto=muy-grande'],
  ['iphone-small--contraste-alto', devices['iPhone SE (3rd gen)'], 2, '?contraste=alto'],
  ['iphone-small--texto-200', devices['iPhone SE (3rd gen)'], 2, '?texto=200'],
  ['ipad-mini-landscape', devices['iPad Mini landscape'], 1, ''],
  ['iphone-landscape', devices['iPhone 13 landscape'], 2, ''],
  ['reflow-320', { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true }, 2, ''],
  ['desktop-1280-zoom-200', { viewport: { width: 640, height: 400 } }, 2, ''],
];
const VARIANT_VIEWS = ['04-home', '05-lesson-listen', '06-lesson-speak', '09-log', '12-avatar'];
const R_KEY = ['06-home-next', '13-lesson-repeat', '14-lesson-repeat-heard', '17-lesson-practice-order', '18-lesson-talk', '20-lesson-end', '25-moments', '30-avatar', '48-state-long', '49-state-long'];

const args = process.argv.slice(2);
const flags = args.filter(a => a.startsWith('--'));
const dirs = args.filter(a => !a.startsWith('--'));
const DIRECTIONS = dirs.length ? dirs : ['a', 'b', 'c', 'r'].filter(d => fs.existsSync(path.join(ROOT, d, 'styles.css')));
const only = (flags.find(f => f.startsWith('--only=')) || '').slice(7);
const noShots = flags.includes('--no-shots');
const doVariants = flags.includes('--variants');

// Runs inside the page. Returns a list of findings.
function audit([vw, vh]) {
  // vw is the device width: with mobile emulation window.innerWidth grows to fit overflowing content.
  const out = [];
  const visible = el => {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('.vh, .skip, [hidden]');
  };
  const name = el => (el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '') +
    ' "' + (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) + '"');
  const inScroller = el => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return true; } return false; };

  if (document.documentElement.scrollWidth > vw + 1) out.push({ type: 'overflow-page', detail: `page is ${document.documentElement.scrollWidth}px wide in a ${vw}px viewport` });
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el) || inScroller(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > vw + 1 || r.left < -1) out.push({ type: 'overflow-element', detail: `${name(el)} spans ${Math.round(r.left)}..${Math.round(r.right)}` });
  }
  // tap targets
  for (const el of document.querySelectorAll('a, button, input, textarea, select, [role="button"], [role="radio"], [role="switch"], [role="tab"]')) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'inline') continue;               // links inside a sentence are exempt (WCAG 2.5.8)
    const r = el.getBoundingClientRect();
    if (r.width < 47.5 || r.height < 47.5) out.push({ type: 'target-small', detail: `${name(el)} is ${Math.round(r.width)}x${Math.round(r.height)}` });
  }
  // text size and contrast
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const parse = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const bgOf = el => {
    let layers = [];
    for (let p = el; p; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return null;   // gradient or picture: checked by eye
      const c = parse(cs.backgroundColor);
      if (c && c[3] > 0) { layers.push(c); if (c[3] === 1) break; }
    }
    if (!layers.length || layers[layers.length - 1][3] < 1) layers.push([255, 255, 255, 1]);
    let base = layers.pop();
    while (layers.length) { const t = layers.pop(); base = [0, 1, 2].map(i => t[i] * t[3] + base[i] * (1 - t[3])).concat(1); }
    return base;
  };
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || seen.has(el) || !visible(el) || el.closest('svg, script, style')) continue;
    seen.add(el);
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize);
    if (size < 15.99) out.push({ type: 'text-small', detail: `${name(el)} is ${size}px` });
    const fg = parse(cs.color), bg = bgOf(el);
    if (!fg || !bg) continue;
    const mix = [0, 1, 2].map(i => fg[i] * fg[3] + bg[i] * (1 - fg[3]));
    const a = lum(mix), b = lum(bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const large = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
    const opacity = (() => { let o = 1; for (let p = el; p; p = p.parentElement) o *= parseFloat(getComputedStyle(p).opacity); return o; })();
    if (ratio < (large ? 3 : 4.5) || opacity < 0.99) out.push({ type: 'contrast', detail: `${name(el)} ${ratio.toFixed(2)}:1${opacity < 0.99 ? ' opacity ' + opacity.toFixed(2) : ''}` });
  }
  // anything marked data-must-see is the screen's one primary action: it has to be on the first screen, uncovered
  for (const el of document.querySelectorAll('[data-must-see]')) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const top = document.elementFromPoint(cx, cy);
    if (r.top < 0 || r.bottom > vh + 1 || !top || !(el === top || el.contains(top))) out.push({ type: 'primary-hidden', detail: `${name(el)} at ${Math.round(r.top)}..${Math.round(r.bottom)} of ${vh}` });
  }
  for (const img of document.images) if (img.complete && !img.naturalWidth) out.push({ type: 'image-broken', detail: img.getAttribute('src') });
  return out;
}

(async () => {
  const browser = await chromium.launch();
  const jobs = [];
  for (const d of DIRECTIONS) {
    const views = fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.html')).map(f => f.replace('.html', '')).sort();
    for (const v of views) {
      if (only && v !== only) continue;
      for (const [key, desc, dsf] of DEVICES) jobs.push({ d, v, key, desc, dsf, q: '' });
      if (!doVariants) continue;
      if (d === 'r') {
        // the proposal: every view at the two reader settings, key views at every stress case
        const all = R_KEY.some(k => v.startsWith(k));
        for (const [key, desc, dsf, q] of VARIANTS) if (all || /letra-muy-grande|contraste-alto/.test(key)) jobs.push({ d, v, key, desc, dsf, q });
      } else if (VARIANT_VIEWS.includes(v)) for (const [key, desc, dsf, q] of VARIANTS) jobs.push({ d, v, key, desc, dsf, q });
    }
  }
  const findings = {};
  let i = 0;
  const worker = async () => {
    while (i < jobs.length) {
      const j = jobs[i++];
      const ctx = await browser.newContext({ ...j.desc, deviceScaleFactor: j.dsf });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('requestfailed', r => errors.push('failed: ' + r.url()));
      await page.goto('file://' + path.join(ROOT, j.d, j.v + '.html') + j.q);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => { document.querySelectorAll('img[loading="lazy"]').forEach(im => im.loading = 'eager'); });
      await page.waitForLoadState('networkidle');
      const res = await page.evaluate(audit, [page.viewportSize().width, page.viewportSize().height]);
      errors.forEach(e => res.push({ type: 'page-error', detail: e }));
      const id = `${j.d}/${j.v}--${j.key}`;
      if (res.length) findings[id] = res;
      if (!noShots) {
        const vp = page.viewportSize();
        const h = await page.evaluate(() => document.documentElement.scrollHeight);
        if (h > vp.height) { await page.setViewportSize({ width: vp.width, height: Math.min(h, 12000) }); await page.waitForTimeout(60); }
        const dir = path.join(ROOT, 'screens', j.d);
        fs.mkdirSync(dir, { recursive: true });
        await page.screenshot({ path: path.join(dir, `${j.v}--${j.key}.png`), animations: 'disabled' });
      }
      await ctx.close();
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  await browser.close();

  const file = path.join(ROOT, 'screens', 'audit.json');
  let all = {};
  if (fs.existsSync(file) && (dirs.length || only)) all = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const k of Object.keys(all)) if (DIRECTIONS.includes(k[0]) && (!only || k.includes('/' + only + '--'))) delete all[k];
  Object.assign(all, findings);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(all, null, 1));
  const counts = {};
  for (const [id, list] of Object.entries(findings)) for (const f of list) counts[f.type] = (counts[f.type] || 0) + 1;
  console.log(`${jobs.length} renders, findings:`, JSON.stringify(counts));
  // print a de-duplicated digest
  const digest = {};
  for (const [id, list] of Object.entries(findings)) for (const f of list) { const k = `${id.split('--')[0]} | ${f.type} | ${f.detail}`; (digest[k] = digest[k] || []).push(id.split('--').slice(1).join('--')); }
  for (const [k, v] of Object.entries(digest).slice(0, 80)) console.log(' -', k, '[' + v.join(',') + ']');
  if (Object.keys(digest).length > 80) console.log(` ... and ${Object.keys(digest).length - 80} more`);
})();
