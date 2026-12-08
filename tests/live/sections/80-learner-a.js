/* Live check, section 80 (run by tests/live_check.js): the tester army's learner A (younger, an iPhone, WhatsApp's browser and
   the icon), as the neutral persona of docs/ux-two-learners.md. The talk opened from home ends on home with the next
   class in view, named as home names it, and the postcard arrives in sight (A-1, A-13, A-14); the copy left behind in
   WhatsApp after «Copiar mi avance» says where her classes are now, and the icon's steps are in «Sobre mí» there (A-3,
   A-24); «Días especiales» names «De vuelta», «Otra vuelta» keeps the first class's stamp, the week's picture keeps its
   sentence clear of its foot (A-7, A-9, A-11); «Quitar» asks first (A-12); «Cambiar mis temas» keeps «Listo» in sight and
   her own topic's chip, and her words (A-16, A-23); «Mis frases» by week (A-22). ChatGPT is never opened: the link's
   tap is stopped. The lesson generator is never reached (open() answers «off»). */
'use strict';
const { assert, BASE, clean, has, hasNot, more, open, SET, stored, targets } = require('../helpers');
const PW = require('../../../js/pwa-logic.js');

const WHATSAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
const dayAt = (day, n) => { const d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) + n)); return d.toISOString().slice(0, 10); };
// A, one class a day, the last one today; every talk with the tutor declined but o.pending's.
const learnerA = (today, ids, extra) => Object.assign({ v: 2, name: 'Ana', door: 'otra-vez',
  about: 'marketing digital, música clásica, gatos, certificación de AWS, análisis de datos, cocinar, oficina, viajar',
  topics: ['data-science', 'music', 'office', 'pets', 'programming', 'cooking', 'soccer'], interests: [], own: [], ownV: 1, set: Object.assign({}, SET, { pace: 3, g: 'she' }),
  vals: { soccer: { team: 'Colo-Colo', player: 'Alexis', big: "my team's games", quality: 'exciting', play: 'play on weekends', able: 'can' } },
  gates: { pets: 'yes' }, avatar: { b: '', w: {} }, ph: {}, log: [], days: ids.length,
  classes: ids.map((lesson, i) => ({ lesson, date: dayAt(today, i - ids.length + 1), t: 'Clase', n: 3, values: {}, solo: 1 })) }, extra || {});
async function seeded(page, make, wait) {
  await page.goto(BASE + '/');
  // the page has read the empty storage and drawn the landing: it does not read the profile below as its own
  await page.locator('#view [data-a=guest], #classCard').first().waitFor();
  const today = await page.evaluate(() => YEApp.today());
  await page.evaluate(p => { localStorage.clear(); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, make(today));
  await page.goto(BASE + '/');
  await page.locator(wait || '#classCard').waitFor();
  return today;
}
// Leaving the page for another app, and coming back to it (WhatsApp keeps it open).
const awayAndBack = page => page.evaluate(() => {
  const set = hidden => { Object.defineProperty(document, 'hidden', { value: hidden, configurable: true }); Object.defineProperty(document, 'visibilityState', { value: hidden ? 'hidden' : 'visible', configurable: true });
    document.dispatchEvent(new Event('visibilitychange')); };
  set(true); set(false);
});
// Where an element is on the screen: its top and bottom, and the screen's height.
const where = (page, sel) => page.evaluate(s => { const e = document.querySelector(s), r = e && e.getBoundingClientRect(); return r ? { top: Math.round(r.top), bottom: Math.round(r.bottom), h: innerHeight } : null; }, sel);
const inSight = async (page, sel, why) => { const r = await where(page, sel); assert.ok(r && r.top >= 0 && r.top < r.h - 40, `${why}: ${sel} at ${JSON.stringify(r)}`); };
const focusIn = (page, sel) => page.evaluate(s => { const a = document.activeElement, e = document.querySelector(s); return !!a && !!e && (a === e || e.contains(a)); }, sel);
const clipboard = () => {
  window.__clip = '';
  const c = { writeText: t => { window.__clip = String(t); return Promise.resolve(); }, readText: () => Promise.resolve(window.__clip) };
  Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => c });
};
const SUMMARY = 'RESUMEN DE CLASE\nFrases bien: 1, 2\nFrases por repasar: 3\nNo alcanzamos: -\nComentario: Me contaste de tu gata Mishi.\nFIN DEL RESUMEN';
// The site's generated topic for her words, «Marketing digital», served from a hand-made topic's lessons (as section 28).
const GEN = 'gen-test-marketing';
async function generated(ctx) {
  await ctx.route('**/content/generated/catalogue.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ format: 2,
    topics: [{ id: GEN, kind: 'job', name_es: 'Marketing digital', emoji: '📣', sessions: 3, search_en: ['digital marketing'], keywords: ['zz marketing de prueba'],
      generated: true, path: `content/generated/${GEN}/`, lessons: [1, 2, 3], added: '2026-12-05' }] }) }));
  await ctx.route(`**/content/generated/${GEN}/*.json`, async r => {
    const n = /-(\d)\.json/.exec(r.request().url())[1];
    const body = (await (await ctx.request.get(`${BASE}/content/lessons/soccer-${n}.json`)).text()).split('"soccer-').join(`"${GEN}-`).replace('"topic": "soccer"', `"topic": "${GEN}"`);
    return r.fulfill({ status: 200, contentType: 'application/json', body });
  });
}
const W1 = ['soccer-1', 'soccer-2', 'soccer-3', 'soccer-4', 'soccer-5', 'soccer-6'], W2 = ['soccer-7', 'soccer-8', 'soccer-9', 'soccer-10', 'soccer-11', 'soccer-12'];

/* Each finding's check is a part of its own, on a fresh page: one that fails does not hide the others. */
const PARTS = [
  ['A-1, A-13', async T => {
    let page = T.page, t = '';
    // A-1, A-13. The talk opened from home («Más opciones», «Ver cómo es»), back without a reload, one tap, the postcard
    // pinned: «Continuar» drew the talk's own screen again, with no ending and no way on. It ends on home, the next
    // class's card in view and the focus on its button, and the ending names that class as the card does.
    await seeded(page, d => { const a = learnerA(d, ['soccer-1', 'soccer-2']); delete a.classes[1].solo; return a; });
    await more(page);
    await page.locator('#tutorOffer [data-a=openTutor]').click();
    if (await page.locator('#tutorYes').count()) await page.locator('#tutorYes').click();
    await page.$eval('#gptOpen', el => { el.addEventListener('click', e => e.preventDefault()); el.click(); });
    await page.locator('#handoffWait').waitFor();
    await awayAndBack(page);
    await page.locator('#handoffWait [data-a=twoHow][data-v=bien]').click();
    await page.locator('#pin').waitFor();
    await inSight(page, '#handoffDone', 'the postcard arrives in sight');
    assert.ok(await focusIn(page, '#handoffDone .postcard'), 'the focus on the postcard');
    await page.locator('#pin').click();
    await page.locator('#doneNext').waitFor();
    await page.waitForFunction(() => /Lo que sigue: tu clase \d, «.+»\./.test(document.getElementById('doneEnd').innerText), null, { timeout: 10000 });
    const next = /Lo que sigue: tu clase (\d), «(.+)»\./.exec(await page.locator('#doneEnd').innerText());
    await clean(page, 'the ending of a talk opened from home'); await targets(page, 'the ending of a talk opened from home');
    await page.locator('#doneNext').click();
    await page.locator('#view[data-v=hoy] #classCard').waitFor();
    await page.waitForTimeout(400);   // the screen's own history step comes back meanwhile: it must not move it
    await inSight(page, '#classCard [data-a=start]', '«Continuar» ends on home with the next class in view');
    assert.ok(await focusIn(page, '#classCard [data-a=start]'), 'the focus on its button');
    has(await page.locator('#classCard h2').innerText(), `Tu clase ${next[1]}: ${next[2]}`, 'the ending named the class as home does');
    assert.strictEqual(await page.locator('#nav:not(.hidden) [data-a=tab]').count(), 4, 'home, with its tabs');

  }],
  ['A-14', async T => {
    let page = T.page, t = '';
    // A-14. Bringing the tutor's summary, far down the screen: the postcard arrives in sight, the focus on its heading.
    await seeded(page, d => { const a = learnerA(d, ['soccer-1', 'soccer-2', 'soccer-3']); delete a.classes[2].solo; a.set.gpt = 1; return a; });
    await more(page);
    await page.locator('#tutorOffer [data-a=openTutor]').click();
    await page.$eval('#gptOpen', el => { el.addEventListener('click', e => e.preventDefault()); el.click(); });
    await page.locator('#handoffWait').waitFor();
    await page.locator('#noteBox > summary').click();
    await page.fill('#noteIn', SUMMARY);
    await page.locator('#noteBox [data-a=noteSave]').scrollIntoViewIfNeeded();
    await page.locator('#noteBox [data-a=noteSave]').click();
    await page.locator('#pin').waitFor();
    await inSight(page, '#handoffDone', 'after «Guardar el resumen» the postcard arrives in sight');
    assert.ok(await focusIn(page, '#handoffDone .postcard'), 'the focus on the postcard');
    has(await page.locator('#handoffDone .postcard').innerText(), 'Postal de tu profe');

  }],
  ['A-3', async T => {
    let page = T.page, t = '';
    // A-3. «Copiar mi avance» in WhatsApp's browser: the copy left behind keeps the day it was carried, and the next time
    // it opens, home says where her classes are now; she goes on there, or here anyway. The copy that goes never says so.
    await page.context().close();
    page = T.page = await open(T.browser, { userAgent: WHATSAPP });
    await page.context().addInitScript(clipboard);
    const today = await seeded(page, d => learnerA(d, W1.slice(0, 4)));
    await page.locator('#nav [data-a=tab][data-v=yo]').click();
    await page.locator('#carryBox [data-a=installCopy]').click();
    await page.getByRole('button', { name: 'Avance copiado ✓' }).waitFor();
    const packed = await page.evaluate(() => window.__clip), went = PW.unpackProfile(packed);
    assert.ok(went && went.classes.length === 4 && !went.carried, 'the copy that goes to the icon carries no mark: ' + JSON.stringify(went && went.carried));
    assert.deepStrictEqual((await stored(page)).carried, { d: today, n: 4 }, 'the copy left here keeps the day and its classes');
    has(await page.locator('#carriedLine').innerText(), 'Hoy copiaste tu avance para el ícono «Ya Entendí».', '«Sobre mí» says it, beyond «Avance copiado ✓»');
    await page.locator('#nav [data-a=tab][data-v=hoy]').click();
    await page.locator('#classCard').waitFor();
    assert.strictEqual(await page.locator('#carriedCard').count(), 0, 'not while she is still on the page she copied on');
    assert.strictEqual(await page.locator('#installCard').count(), 1, 'the install card and its steps are still there for step 3');
    await awayAndBack(page);
    await page.locator('#carriedCard').waitFor();
    t = await clean(page, 'WhatsApp, the copy left behind, shown again'); await targets(page, 'WhatsApp, the copy left behind');
    for (const s of ['Tus clases siguen en el ícono', 'Hoy copiaste tu avance para el ícono «Ya Entendí»', 'Lo que hagas aquí, en WhatsApp, no llega al ícono.']) has(t, s);
    await page.evaluate(([d]) => { const p = JSON.parse(localStorage.getItem('roe-guest-v1')); p.classes.push({ lesson: 'soccer-5', date: d, t: 'Clase', n: 3, values: {}, solo: 1 }); localStorage.setItem('roe-guest-v1', JSON.stringify(p)); }, [today]);
    await page.goto(BASE + '/');   // the WhatsApp link again: a new page, a class done here since
    await page.locator('#carriedCard').waitFor();
    t = await page.locator('#carriedCard').innerText();
    has(t, 'Después hiciste una clase aquí, que no está en el ícono.', 'a class done here after the copy is said');
    assert.strictEqual(await page.locator('#installCard').count() + await page.locator('#classCard').count(), 0, 'no class to start here before she chooses, no install card');
    await inSight(page, '[data-a=carryThere]', 'its two ways'); await inSight(page, '[data-a=carryHere]', 'its two ways');
    await page.locator('[data-a=carryThere]').click();
    has(await page.locator('#carriedCard').innerText(), 'Sal de WhatsApp, ve a la pantalla de inicio de tu teléfono y toca este ícono, «Ya Entendí».');
    assert.ok(await page.locator('#carriedCard img.carry-icon').isVisible(), 'with the icon\'s picture');
    await clean(page, 'WhatsApp, how to open the icon');
    await page.goto(BASE + '/');
    await page.locator('[data-a=carryHere]').click();
    await page.locator('#classCard').waitFor();
    has(await page.locator('#view').innerText(), 'Listo, sigues aquí. Lo que hagas aquí no llega al ícono.');
    assert.strictEqual((await stored(page)).carried.here, today);
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    assert.strictEqual(await page.locator('#carriedCard').count() + await page.locator('#installCard').count(), 0, 'once she stays, home is home again; the icon is not offered again');
    await page.locator('#nav [data-a=tab][data-v=yo]').click();
    has(await page.locator('#carriedLine').innerText(), 'Después elegiste seguir aquí también: lo que haces aquí no llega al ícono.');
    // The icon: the paste never carries the mark.
    await page.context().close();
    page = T.page = await open(T.browser);
    await page.context().addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { configurable: true, get: () => true });
      const mm = window.matchMedia.bind(window);
      window.matchMedia = q => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} } : mm(q));
    });
    await page.context().addInitScript(clipboard);
    await page.goto(BASE + '/');
    await page.locator('#pasteBox [data-a=pastePull]').waitFor();
    await page.evaluate(t => { window.__clip = t; }, PW.packProfile(Object.assign({}, went, { carried: { d: today, n: 4 } })));
    await page.locator('#pasteBox [data-a=pastePull]').click();
    await page.locator('#classCard').waitFor();
    assert.ok(!(await stored(page)).carried, 'in the icon the classes are not somewhere else');
    assert.strictEqual(await page.locator('#carriedCard').count(), 0);

  }],
  ['A-3, A-12 at B\'s size', async T => {
    // B (older, «Muy grande», 250×445 with Safari's page zoom): the copy left behind keeps its heading and words clear of
    // its two ways, which follow them; «Quitar»'s question has its two answers in sight.
    await T.page.context().close();
    const page = T.page = await open(T.browser, { userAgent: WHATSAPP, width: 250, height: 445 });
    await seeded(page, d => Object.assign(learnerA(d, W1.slice(0, 3)), { name: 'Raúl', set: Object.assign({}, SET, { pace: 3, big: 2, bigPick: 1 }),
      carried: { d: dayAt(d, -1), n: 3 }, ms: { caught_word: { d: dayAt(d, -2), w: 'en una película' } } }), '#carriedCard');
    const h = await where(page, '#carriedCard h1'), nav = await where(page, '#nav');
    assert.ok(h.top >= 0 && h.bottom <= nav.top, 'the heading clear of anything over it: ' + JSON.stringify([h, nav]));
    const bar = await where(page, '#carriedCard .fwd'), words = await where(page, '#carriedCard > p');
    assert.ok(bar.top >= words.bottom - 1, 'its two ways follow its words: ' + JSON.stringify([words, bar]));
    await clean(page, 'the copy left behind, «Muy grande» at 250×445'); await targets(page, 'the copy left behind, «Muy grande» at 250×445');
    await page.locator('[data-a=carryHere]').click();
    await page.locator('#classCard').waitFor();
    await page.locator('#nav [data-a=tab][data-v=avance]').click();
    await page.locator('#moments [data-a=msAsk]').click();
    await page.locator('#askDlg').waitFor();
    for (const b of ['#askNo', '#askYes']) { const r = await where(page, b); assert.ok(r.top >= 0 && r.bottom <= r.h + 1, `«Quitar»'s answers in sight at 250×445: ${b} ${JSON.stringify(r)}`); }
  }],
  ['A-24', async T => {
    let page = T.page, t = '';
    // A-24. Inside WhatsApp, «Ahora no» put the install card away, and its steps were nowhere: «Sobre mí» has them.
    await page.context().close();
    page = T.page = await open(T.browser, { userAgent: WHATSAPP });
    await seeded(page, d => Object.assign(learnerA(d, W1.slice(0, 3)), { classes: W1.slice(0, 3).map((lesson, i) => ({ lesson, date: dayAt(d, i - 2), t: 'Clase', n: 3, values: {}, solo: 1 })) }));
    await page.context().addInitScript(clipboard);
    // «Copiar mi avance» and then «Ahora no», without leaving the page: she is not carrying it now, and the next time
    // the page opens it is home, not «Tus clases siguen en el ícono».
    await page.locator('#installCard [data-a=installSteps]').click();
    await page.locator('#installCard [data-a=installCopy]').click();
    await page.getByRole('button', { name: 'Avance copiado ✓' }).waitFor();
    await page.locator('#installCard [data-a=installNo]').click();
    assert.strictEqual(await page.locator('#installCard').count(), 0);
    assert.ok(!(await stored(page)).carried, '«Ahora no» right after the copy: not carried');
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    assert.strictEqual(await page.locator('#carriedCard').count() + await page.locator('#installCard').count(), 0);
    await page.locator('#nav [data-a=tab][data-v=yo]').click();
    has(await page.locator('#carryBox').innerText(), 'Cómo tener el ícono');
    await clean(page, '«Sobre mí» in WhatsApp, after «Ahora no»');
    await page.locator('#carryBox [data-a=iconHow]').click();
    await page.locator('#installSteps').waitFor();
    await inSight(page, '#installCard', 'the install card, in sight');
    has(await page.locator('#installSteps').innerText(), 'Copiar el enlace');
    assert.ok(await focusIn(page, '#installSteps'), 'the focus on its steps');

  }],
  ['A-7, A-9', async T => {
    let page = T.page, t = '';
    // A-7, A-9. «Días especiales» named the «De vuelta» day «Undefined». «Otra vuelta» (class 1 again, with another
    // topic) left two «Clase 1» in the week, and the album's small stamps and the week's picture lost the first's.
    await page.context().close();
    page = T.page = await open(T.browser);
    await seeded(page, d => { const a = learnerA(d, ['soccer-1', 'office-1', 'soccer-2', 'vuelta-u1']); a.classes[3].date = dayAt(d, 0); return a; });
    await page.locator('#nav [data-a=tab][data-v=avance]').click();
    await page.locator('.page.week').waitFor();
    const whens = await page.evaluate(() => [...document.querySelectorAll('.page.week .wrow:not(.future) .when')].map(e => e.innerText.split(' · ')[0]));
    assert.deepStrictEqual(whens.slice(0, 3), ['Clase 1', 'Clase 1, otra vuelta', 'Clase 2'], 'the week: ' + JSON.stringify(whens));
    await clean(page, '«Mi semana» with «Otra vuelta»');
    await page.locator('.seg-b[data-v=album]').click();
    await page.locator('.seg-b.on[data-v=album]').waitFor();
    t = await clean(page, '«Mi álbum» with «De vuelta»');
    hasNot(t, 'Undefined'); has(await page.locator('.specials').innerText(), 'De vuelta');
    const mini = await page.evaluate(() => { const m = document.querySelector('.weekcard .minis .st'); return m ? m.innerHTML : ''; });
    assert.ok(/stamps\/soccer\.svg/.test(mini) && !/office\.svg/.test(mini), 'the album\'s first place keeps the first class\'s stamp: ' + mini.slice(0, 160));
    const drawn = await page.evaluate(async () => {
      const srcs = [], draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (img) { if (img && img.src && /img\/stamps\//.test(img.src)) srcs.push(img.src.replace(/^.*img\/stamps\//, '')); return draw.apply(this, arguments); };
      try { await SHARE.draw({ kind: 'week', v: '1' }); } finally { CanvasRenderingContext2D.prototype.drawImage = draw; }
      return srcs;
    });
    assert.ok(drawn[0] === 'soccer.svg' && !drawn.includes('office.svg'), 'the week\'s picture keeps the first class\'s stamp: ' + JSON.stringify(drawn));

  }],
  ['A-11', async T => {
    let page = T.page, t = '';
    // A-11. The week's picture: a sentence of two lines had its second line on the foot's rule, its tails cut.
    await seeded(page, d => learnerA(d, W1.concat(W2, ['soccer-13', 'daily-life-14', 'repaso-u3', 'soccer-15', 'daily-life-16', 'minuto-u3'])));
    const lines = await page.evaluate(async () => {
      const seen = [], fill = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (s, x, y) { seen.push({ s: String(s), y, px: +(/(\d+(?:\.\d+)?)px/.exec(this.font) || [0, 0])[1] }); return fill.apply(this, arguments); };
      try { await SHARE.draw({ kind: 'week', v: '3' }); } finally { CanvasRenderingContext2D.prototype.fillText = fill; }
      return seen;
    });
    const said = lines.filter(x => 'Ya puedo preguntar de vuelta y pedir que me hablen más lento.'.includes(x.s) && x.s.includes(' ') && x.y > 1000);   // not the foot's «Ya»
    assert.ok(said.length === 2, 'the sentence in two lines: ' + JSON.stringify(said));
    for (const x of said) assert.ok(x.y + x.px * 0.3 < 1200 - 8, `«${x.s}» clear of the foot's rule (1200): ${x.y} at ${x.px}px`);

  }],
  ['A-12', async T => {
    let page = T.page, t = '';
    // A-12. «Quitar» deleted a moment kept for days at one tap. It asks first, in the page (render.js, askHere), the
    // safe answer first and the focus on it; never the browser's own dialog.
    page.on('dialog', d => { assert.fail('a dialog of the browser: ' + d.message()); });
    await seeded(page, d => learnerA(d, ['soccer-1', 'soccer-2'], { ms: { caught_word: { d: dayAt(d, -1), w: 'en una serie dijeron «cats»' } } }));
    await page.locator('#nav [data-a=tab][data-v=avance]').click();
    await page.locator('#moments [data-a=msAsk][data-v=caught_word]').click();
    await page.locator('#askDlg').waitFor();
    t = await page.locator('#askDlg').innerText();
    has(t, '¿Quitas este momento de tu bitácora?'); has(t, 'Se borra con su día, lo que escribiste y su estampilla.');
    assert.ok(await focusIn(page, '#askNo'), 'the focus on «No, dejarlo»');
    assert.ok((await stored(page)).ms.caught_word, 'nothing is deleted by «Quitar» alone');
    await page.locator('#askNo').click();
    assert.ok((await stored(page)).ms.caught_word && !(await page.locator('#askDlg').count()), '«No, dejarlo» keeps it');
    await page.locator('#moments [data-a=msAsk][data-v=caught_word]').click();
    await page.locator('#askDlg').waitFor();
    await page.locator('#askYes').click();
    await page.waitForFunction(() => !JSON.parse(localStorage.getItem('roe-guest-v1')).ms.caught_word);
    await clean(page, '«Tus momentos» after «Sí, quitarlo»');
  }],
  ['A-16, A-23', async T => {
    let page = T.page, t = '';
    // A-16, A-23. «Cambiar mis temas»: «Listo» was 3.9 screens down, and a tap on her own topic made its chip vanish.
    // A topic typed again kept no casing of hers («aws» replaced «AWS»), and her first day's words went after eight.
    await page.context().close();
    page = T.page = await open(T.browser);
    await generated(page.context());
    const own = [['data-science', 'Análisis de datos'], ['office', 'Oficina'], ['music', 'Música clásica'], [GEN, 'Marketing digital'], ['pets', 'Gatos'], ['programming', 'AWS'],
      ['cooking', 'Cocinar'], ['travel', 'Viajar'], ['movies-series', 'Series']].map(([t, w]) => ({ t, w, b: 0 }));
    await seeded(page, d => learnerA(d, ['soccer-1', GEN + '-2'], { topics: ['data-science', 'office', 'music', GEN, 'pets', 'programming', 'cooking', 'travel', 'movies-series'], own }));
    await page.locator('#nav [data-a=tab][data-v=yo]').click();
    await page.getByRole('button', { name: 'Cambiar mis temas' }).click();
    await page.locator('#topicsDone').waitFor();
    const done = await where(page, '#topicsDone');
    assert.ok(done.top >= 0 && done.bottom <= done.h + 1, '«Listo» in sight as the screen opens: ' + JSON.stringify(done));
    await clean(page, '«Cambiar mis temas»'); await targets(page, '«Cambiar mis temas»');
    await page.locator(`[data-a=topicToggle][data-v="${GEN}"]`).click();
    assert.ok(!(await stored(page)).topics.includes(GEN), 'taken off');
    assert.strictEqual(await page.locator(`[data-a=topicToggle][data-v="${GEN}"]`).count(), 1, 'her own topic\'s chip stays');
    await page.locator(`[data-a=topicToggle][data-v="${GEN}"]`).click();
    assert.ok((await stored(page)).topics.includes(GEN), 'and is put back with a tap');
    for (const w of ['aws', 'yoga', 'me gusta el fútbol']) { await page.fill('#topicAdd', w); await page.locator('[data-a=topicAdd]').click(); await page.locator('#topicAddMsg').waitFor(); if (w === 'aws') has(await page.locator('#topicAddMsg').innerText(), '«AWS»', 'her words as she wrote them'); }
    const kept = (await stored(page)).own;
    assert.deepStrictEqual(kept.slice(0, own.length).map(o => o.w), own.map(o => o.w), 'her first day\'s words stay: ' + JSON.stringify(kept.map(o => o.w)));
    assert.ok(!kept.some(o => o.w === 'Aws'), 'no «Aws» in place of her «AWS»');
    await page.locator('#topicsDone').click();
    await page.locator('#settings').waitFor();

  }],
  ['A-22', async T => {
    let page = T.page, t = '';
    // A-22. «Mis frases» was one list (110 phrases in 25.8 screens at week 5): by week, the last week open.
    await seeded(page, d => learnerA(d, W1.concat(W2, ['soccer-13'])));
    await page.locator('#nav [data-a=tab][data-v=frases]').click();
    await page.waitForFunction(() => document.querySelectorAll('details.frweek').length === 3, null, { timeout: 15000 });   // its lessons read after home (boot.js)
    const weeks = await page.evaluate(() => [...document.querySelectorAll('details.frweek')].map(d => d.dataset.w + (d.open ? ' open' : '')));
    assert.deepStrictEqual(weeks, ['1', '2', '3 open'], 'by week, the week of the last class open');
    t = await clean(page, '«Mis frases» by week'); await targets(page, '«Mis frases» by week');
    for (const s of ['Semana 1', '«Yo en un minuto»', 'Semana 2', 'Semana 3']) has(t, s);
    await page.locator('details.frweek[data-w="1"] > summary').click();
    assert.ok(await page.locator('details.frweek[data-w="1"][open] .line').first().isVisible(), 'a week opens with a tap');
    await page.locator('#nav [data-a=tab][data-v=hoy]').click(); await page.locator('#classCard').waitFor();
    await page.locator('#nav [data-a=tab][data-v=frases]').click();
    assert.strictEqual(await page.locator('details.frweek[data-w="1"][open]').count(), 1, 'as she left it');
  }],
];

module.exports = {
  k: 80,
  title: 'tester army, learner A: the talk from home ends on home; the copy left behind after a carry; «De vuelta», «Otra vuelta», the week\'s picture; «Quitar» asks; «Cambiar mis temas»; «Mis frases» by week',
  async run(T) {
    const failed = [];
    for (const [id, part] of PARTS) {
      try { await part(T); } catch (e) { failed.push(id); console.error(`[80] ${id}: ${String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')}`); }
      await T.page.context().close().catch(() => {});
      T.page = await open(T.browser);
    }
    assert.deepStrictEqual(failed, [], 'learner A\'s findings that came back');
  }
};
