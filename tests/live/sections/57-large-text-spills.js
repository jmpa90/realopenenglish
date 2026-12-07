/* Live check, section 57 (run by tests/live_check.js): no text spills out of its box at the sizes B reaches on his
   iPhone (docs/ux-two-learners.md; tester round 3): «Muy grande», here from the phone's own text size (section 58), on
   an SE (375×667), with Display Zoom (320×568), with Display Zoom inside a browser's bars (320×449, tester round 4) and
   with Safari's page zoom at 150 % (the 250×445 page it makes). B's
   first days in WhatsApp's browser, from the landing to the next morning's class, each screen measured at the three
   sizes: no element whose own text is wider than its box (scrollWidth > clientWidth + 2 with its overflow visible; the
   check mark and «semana» of «Mi semana» did), no page wider than the phone and no target under 44 px. One step of
   each type of a class is measured (class 1, then what class 2 adds). */
'use strict';
const { assert, BASE, open } = require('../helpers');

const WHATSAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
const SIZES = [['an SE', 375, 667], ['Display Zoom', 320, 568], ['Display Zoom in the bars', 320, 449], ['page zoom 150 %', 250, 445]];
const B_ABOUT = 'guerra, conspiraciones, el ruso que escribe ciencia ficción';

/* In the page: what spills on the screen as it is now. The landing's animated picture (.yei-pic, intro/intro.js) is a
   drawing in a fixed 390×372 space, scaled as one and hidden from screen readers: its tap rings and flying words leave
   their boxes by design, at any text size. Targets are measured on the SE only: Display Zoom and page zoom draw a CSS
   pixel larger than a point, so there a target is larger on the glass than its size in the page. */
function spills(withTargets) {
  const out = [], name = e => `«${(e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30)}» (${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.classList.length ? '.' + e.classList[0] : ''})`;
  for (const e of document.body.querySelectorAll('*')) {
    if (e.closest('svg, script, style, #textProbe, .yei-pic') || !e.getClientRects().length || e.clientWidth <= 0 || getComputedStyle(e).overflowX !== 'visible') continue;
    const own = [...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim());
    if ((own || e.matches('button, a, summary, label')) && e.scrollWidth > e.clientWidth + 2) out.push(`${name(e)} ${e.scrollWidth} > ${e.clientWidth}`);
  }
  const wide = document.documentElement.scrollWidth - innerWidth;
  if (wide > 0) out.push(`the page is ${wide}px wider than the phone`);
  for (const e of withTargets ? document.querySelectorAll('#view button, #view a.btn, #view a.chip, #view summary, #nav button') : []) {
    const h = e.getBoundingClientRect().height;
    if (e.offsetParent && !e.disabled && e.getAttribute('aria-hidden') !== 'true' && h < 44) out.push(`${name(e)} is ${Math.round(h)}px high`);
  }
  return out;
}
async function check(page, where) {
  assert.strictEqual(await page.evaluate(() => document.documentElement.className), 'big2', where + ': at «Muy grande»');
  // what is still moving in (a stamp settling into its frame) would be measured on its way
  await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity)
    .map(a => a.finished.catch(() => {}))).then(() => 0));
  const found = [];
  for (const [what, width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const s of await page.evaluate(spills, width === SIZES[0][1])) found.push(`${what} (${width}×${height}): ${s}`);
  }
  await page.setViewportSize({ width: SIZES[0][1], height: SIZES[0][2] });
  assert.deepStrictEqual(found, [], where + ' at «Muy grande»');
}
// One tap on, as B would answer (he is «él»).
async function next(page, t) {
  const tap = s => page.locator(s).first().click(), named = (name, exact) => page.getByRole('button', { name, exact: !!exact }).first().click();
  if (t === 'phrase' || t === 'talk') await tap('#said');
  else if (t === 'slot') {
    if (await page.locator('#slotIn').count()) await page.fill('#slotIn', 'Fundación'); else await tap('#screen [data-a=slotPick]');
    await tap('#next');
  } else if (t === 'ex') {
    for (let n = 0; n < 40 && !(await page.locator('#next').count()); n++) {
      const c = page.locator('#screen .opt:not([disabled]), #screen .piece:not(.used)');
      await c.nth(n % Math.max(1, await c.count())).click();
    }
    await tap('#next');
  } else if (t === 'tip' || t === 'sound') {
    if (await page.locator('#screen [data-a=tipPick]').count()) await tap('#screen [data-a=tipPick]');
    await tap('#next');
  } else if (t === 'confirm') await tap('#confirmYes');
  else if (t === 'gender') await tap('[data-a=gender][data-v=he]');
  else if (t === 'learnerG') await tap('[data-a=learnerG][data-v=he]');
  else if (t === 'ext') await tap('[data-a=ext][data-v="0"]');
  else if (t === 'hunt') await named('Todavía no');
  else if (t === 'intro' || t === 'listenIntro') await named('Empezar', true);
  else if (t === 'recall') { await tap('[data-a=reveal]'); await named('Me acordé'); }
  else if (t === 'try') { await tap('[data-a=reveal]'); await named('Todavía no'); }
  else if (t === 'listen') { await tap('[data-a=listenAns][data-v="1"]'); await tap('#next'); }
  else if (t === 'hear') { await tap('#screen [data-a=hearPick]'); await tap('#next'); }
  else if (t === 'askBack') { await tap('#said'); await tap('#next'); }
  else await tap('#screen .fwd .btn-primary:not([disabled])');
}
/* Plays the class on the screen, measuring the first step of each type (an exercise to build and one to choose count as
   two), to its end or to the first step of type `stop`. */
async function play(page, where, seen, stop) {
  for (let guard = 0; guard < 80; guard++) {
    await page.waitForSelector('#screen, #cdone');
    if (!(await page.locator('#screen').count())) return;
    const t = await page.locator('#screen').getAttribute('data-t');
    if (t === stop) return;
    const kind = t === 'ex' ? (await page.locator('#build').count() ? 'ex, to build' : 'ex, to choose') : t;
    if (!seen.has(kind)) { seen.add(kind); await check(page, `${where}, a step «${kind}»`); }
    await next(page, t);
    await page.waitForTimeout(60);
  }
  throw new Error(where + ': the class did not end');
}

module.exports = {
  k: 57,
  title: 'with «Muy grande» on an SE, with Display Zoom (the whole screen, and inside a browser\'s bars) and with page zoom at 150 %, no text spills out of its box on any screen of B\'s first days',
  async run(T) {
    await T.page.context().close();
    const page = T.page = await open(T.browser, { userAgent: WHATSAPP, phonePx: 23, width: SIZES[0][1], height: SIZES[0][2] });
    // The landing and the first run.
    await page.goto(BASE + '/');
    await page.locator('#view .hero [data-a=guest]').waitFor();
    await check(page, 'the landing');
    await page.locator('#view [data-a=guest]').first().click();
    await page.locator('#obName').waitFor();
    await check(page, '«¿Cómo te llamas?»');
    await page.fill('#obName', 'Raúl'); await page.locator('#obNext').click();
    await page.locator('#obAbout').waitFor();
    await page.fill('#obAbout', B_ABOUT);
    await check(page, '«Cuéntame qué te gusta»');
    await page.locator('#obNext').click();
    await page.locator('#obNext', { hasText: 'Empezar mi primera clase' }).waitFor();
    await check(page, 'the topics');
    await page.locator('#obNext').click();
    // Class 1, its end and the spoken class's offer.
    const seen = new Set();
    await play(page, 'class 1', seen);
    await page.locator('#strike').waitFor();
    await check(page, 'the end of class 1');
    await page.locator('#strike').click();
    await page.locator('#cnext').waitFor();
    await check(page, 'the end of class 1, struck');
    await page.locator('#cnext').click();
    await page.locator('#tutorSolo').waitFor();
    await check(page, 'the spoken class, offered');
    await page.locator('#tutorSolo').click();
    // Home after the class, «Mi bitácora» (the week, the album, a day), «Mis frases», «Sobre mí» with its groups open.
    await page.locator('#classCard').waitFor();
    await check(page, 'home after class 1');
    await page.locator('#nav [data-a=tab][data-v=avance]').click();
    await page.locator('.page.week').waitFor();
    await check(page, '«Mi semana»');
    await page.locator('.seg-b[data-v=album]').click();
    await page.locator('.seg-b.on[data-v=album]').waitFor();
    await check(page, '«Mi álbum»');
    await page.locator('.seg-b[data-v=semana]').click();
    await page.locator('.wrow h3 [data-a=bday]').first().click();
    await page.locator('#pageH').waitFor();
    await check(page, 'a day\'s page');
    await page.locator('#nav [data-a=tab][data-v=frases]').click();
    await page.locator('#view[data-v=frases]').waitFor();
    await check(page, '«Mis frases»');
    await page.locator('#nav [data-a=tab][data-v=yo]').click();
    await page.locator('#settings').waitFor();
    for (const id of ['knownFacts', 'moreSettings']) await page.locator(`#${id} > summary`).click();
    assert.strictEqual(await page.locator('#knownFacts[open], #moreSettings[open]').count(), 2, 'both groups open');
    await check(page, '«Sobre mí»');
    // The next morning: home before class 2, and the steps class 2 adds (the hunt, its start, «Recuerda»).
    const tomorrow = await page.evaluate(() => YE.addDays(YEApp.today(), 1));
    await page.context().addInitScript(d => { window.YE_NOW = d; }, tomorrow);
    await page.goto(BASE + '/');
    await page.locator('#classCard [data-a=start]').waitFor();
    await check(page, 'home the next morning');
    await page.locator('#classCard [data-a=start]').first().click();
    await play(page, 'class 2', seen, 'phrase');
    assert.ok(['phrase', 'slot', 'talk', 'recall'].every(k => seen.has(k)) && [...seen].some(k => k.startsWith('ex')), 'the steps measured: ' + [...seen].join(', '));
  }
};
