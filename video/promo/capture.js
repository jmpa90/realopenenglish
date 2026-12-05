/* Records the real app for the promo videos: walks a first class on the live site (or any address) in Chromium at
   phone size and keeps a screenshot of each screen, the karaoke of each phrase that has a Kokoro file (one picture
   per lit word, drawn by the page's own karaokePaint, and when each word starts), and the audio file itself.
   Nothing is staged: the pictures are the page as a learner sees it.
   Usage: node capture.js <site> <outDir>   (Playwright from tests/package.json or a global install) */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const SITE = (process.argv[2] || 'https://d1r7cqnu0knji5.cloudfront.net').replace(/\/$/, '');
const OUT = process.argv[3] || 'work/app';
const W = 390, H = 844, DPR = 3;   // a common phone; 1170 × 2532 pixels
// One walk per learner of the videos: the name typed, the topics picked, the choices preferred on slot screens.
const RUNS = [
  { id: 'soccer', name: 'Rosa', topics: ['soccer'], prefer: ['Colo-Colo', 'los fines de semana', 'con mi familia'], extra: true },
  { id: 'family', name: 'Rosa', topics: ['family'], prefer: ['nietos', 'nieta', 'con mi', 'abuel'] },
  { id: 'office', name: 'Rosa', topics: ['office'], prefer: ['marketing', 'Marketing', 'en una oficina', 'computador', 'Excel'] }
];

async function walk(browser, run) {
  const dir = path.join(OUT, run.id);
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, locale: 'es-CL', isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const shots = [];
  let n = 0;
  const settle = () => page.waitForTimeout(450);
  const shot = async (name, extra) => {
    await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
    const file = String(++n).padStart(2, '0') + '-' + name + '.png';
    await page.screenshot({ path: path.join(dir, file) });
    shots.push(Object.assign({ file, name }, extra || {}));
    return file;
  };
  const btn = name => page.getByRole('button', { name }).first().click();
  const screenType = () => page.locator('#screen').getAttribute('data-t');

  // A phrase that has a file: play it at a speed, then show each lit word with the audio paused at its start.
  async function karaoke(speed) {
    const label = speed === 'slow' ? 'Lento' : 'Normal';
    const b = page.locator('#screen button', { hasText: new RegExp('^\\s*' + label + '\\s*$') }).first();
    if (!(await b.count())) return null;
    await b.click();
    const ok = await page.waitForFunction(() => kara.el && kara.starts && kara.el.currentTime > 0, null, { timeout: 9000 }).then(() => true, () => false);
    if (!ok) { await page.evaluate(() => audioStop()); return null; }
    const info = await page.evaluate(() => { kara.el.pause(); return { text: kara.text, starts: kara.starts, url: kara.el.dataset.url, rate: kara.el.playbackRate }; });
    const frames = [];
    await page.evaluate(() => { kara.el.currentTime = 0; });
    await page.waitForTimeout(250);
    frames.push(await shot('k-' + speed + '-none'));
    for (let i = 0; i < info.starts.length; i++) {
      await page.evaluate(t => { kara.el.currentTime = t; }, info.starts[i] + 0.02);
      await page.waitForFunction(i => kara.i === i, i, { timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(120);
      frames.push(await shot('k-' + speed + '-' + i));
    }
    await page.evaluate(() => audioStop());
    const audio = 'a-' + speed + '-' + n + path.extname(info.url);
    const r = await fetch(SITE + '/' + info.url);
    fs.writeFileSync(path.join(dir, audio), Buffer.from(await r.arrayBuffer()));
    await settle();
    return { text: info.text, speed, starts: info.starts, rate: info.rate, frames, audio };
  }
  async function pick(sel) {
    const opts = page.locator(sel);
    const texts = await opts.allInnerTexts();
    let k = texts.findIndex(t => run.prefer.some(p => t.includes(p)));
    await opts.nth(k < 0 ? 0 : k).click();
  }

  await page.goto(SITE + '/');
  await page.getByRole('button', { name: 'Empezar ahora' }).first().waitFor();
  await page.waitForTimeout(1200);
  await shot('landing');
  await btn('Empezar ahora'); await settle();
  await page.fill('#obName', run.name); await shot('name');
  await btn('Continuar'); await settle();
  await btn('Prefiero elegir de una lista'); await settle();
  for (const t of run.topics) await page.locator(`[data-a=obToggle][data-v="${t}"]`).click();
  await page.locator(`[data-a=obToggle][data-v="${run.topics[0]}"]`).scrollIntoViewIfNeeded();
  await settle(); await shot('topics');
  await btn('Empezar mi primera clase');
  const phrases = [];
  for (let guard = 0; guard < 80; guard++) {
    await page.waitForSelector('#screen, #cdone');
    if (!(await page.locator('#screen').count())) break;
    const t = await screenType();
    await settle();
    await shot('s-' + t);
    if (t === 'hunt') await btn('Todavía no');
    else if (t === 'intro' || t === 'listenIntro') await btn('Empezar');
    else if (t === 'words0') await btn('Continuar');
    else if (t === 'tip' || t === 'sound') {
      if (await page.locator('#screen [data-a=tipPick]').count()) await page.locator('#screen [data-a=tipPick]').first().click();
      await btn('Continuar');
    } else if (t === 'slot') {
      if (await page.locator('#slotIn').count()) await btn('Prefiero saltar esta');
      else { await pick('#screen [data-a=slotPick]'); await settle(); await shot('slot-picked'); await btn('Continuar'); }
    } else if (t === 'gender') await btn('Ella');
    else if (t === 'confirm') await page.locator('#confirmYes').click();
    else if (t === 'learnerG') await page.locator('[data-a=learnerG][data-v=she]').click();
    else if (t === 'phrase' || t === 'talk') {
      const k = { screen: t, normal: await karaoke('normal') };
      if (t === 'phrase') k.slow = await karaoke('slow');
      phrases.push(k);
      await page.locator('#said').click();
    } else if (t === 'ex') {
      if (await page.locator('#build').count()) {
        for (let k = 0; k < 40 && !(await page.getByText('✓ Eso es').count()); k++) {
          const p = page.locator('.piece:not(.used)'), c = await p.count();
          for (let j = 0; j < c; j++) { const before = await page.locator('#build span').count(); await p.nth(j).click(); if ((await page.locator('#build span').count()) > before) break; }
        }
      } else for (let k = 0; k < 3 && !(await page.getByText('✓ Eso es').count()); k++) await page.locator('#screen .opt:not([disabled])').first().click();
      await settle(); await shot('ex-done'); await btn('Continuar');
    } else if (t === 'ext') { if (run.extra) await btn('Sí, dos frases más'); else await btn('Terminar aquí'); }
    else throw new Error('unknown screen ' + t);
  }
  await settle(); await shot('cdone');
  await page.locator('#cnext').click();
  await page.waitForSelector('#tutorYes, #handoff'); await settle(); await shot('tutor-q');
  if (await page.locator('#tutorYes').count()) await page.locator('#tutorYes').click();
  await page.locator('#gptOpen').waitFor(); await settle(); await shot('handoff');
  await page.locator('#gptOpen').scrollIntoViewIfNeeded(); await settle(); await shot('handoff-button');
  await page.goto(SITE + '/'); await page.locator('#classCard').waitFor(); await settle(); await shot('home');
  const tabs = await page.locator('#nav button').count();
  for (let i = 1; i < tabs; i++) { await page.locator('#nav button').nth(i).click(); await settle(); await shot('tab' + i); }
  fs.writeFileSync(path.join(dir, 'capture.json'), JSON.stringify({ site: SITE, at: new Date().toISOString(), size: [W * DPR, H * DPR], shots, phrases }, null, 1));
  await ctx.close();
  console.log(run.id, shots.length, 'screens,', phrases.filter(p => p.normal).length, 'phrases with a file');
}

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  for (const run of RUNS.filter(r => !process.env.ONLY || process.env.ONLY.split(',').includes(r.id))) await walk(browser, run);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
