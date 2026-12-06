/* Live check, section 54 (run by tests/live_check.js): «Mi bitácora»'s surprises (docs/ux-bitacora.md, «Sorpresas»).
   Every class keeps its stamp; a «Edición especial» of it comes only after something the learner did with their
   English (here: phrases of more than a week remembered in the week's review, which closes the week, so it always
   brings one when none came that week). It shows only once the postmark is struck, with its own chime and a line that
   says what it was for, never a number; with "reduce motion" it is simply there. A postcard now and then (the class
   keeps that it brought one) stays on its day. The album names the six kinds, with how each one comes, and no count.
   The decisions are kept on the class: a reload changes nothing. */
'use strict';
const { assert, clean, ENGINE, has, hasNot, open, play, seed, SET, snap, stored, tab, targets } = require('../helpers');
const L = require('../../../js/logic.js');
const B = require('../../../js/bitacora.js');
const CARDS = require('../../../content/postcards.json');

const buzzStub = () => { window.__buzz = []; try { Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => { window.__buzz.push(p); return true; } }); } catch (e) {} };
const title = n => require(`../../../content/lessons/pets-${n}.json`).title_es;
const played = page => page.evaluate(() => window.YESfx.played.map(x => x.name));
/* A (docs/ux-two-learners.md, a neutral persona): five classes of week 1, the last eight days ago; `ed`: what each
   class kept ({4: 'pc'}). Her phrases were learned more than a week ago. */
function profileA(t0, ed, today) {
  const d = n => L.addDays(t0, n), ph = {}, days = [-12, -11, -10, -9, -8].concat(today ? [0] : []);
  days.forEach((n, i) => { for (const p of ['p1', 'p2', 'p3']) ph[`pets-${i + 1}.${p}`] = [d(n), 1, d(n + 1), 0]; });
  return { v: 2, name: 'Ana', door: 'otra-vez', about: 'tengo una gata que se llama Mishi', topics: ['pets'], interests: [], own: [{ t: 'pets', w: 'gatos' }], ownV: 1,
    set: Object.assign({}, SET, { g: 'she', pace: 3, snd: 1 }), gates: { pets: 'yes' }, avatar: { b: '', w: {} },
    vals: { pets: { animal: 'cats', pet: 'a female cat', petname: 'Mishi', 'pron:petname': 'she', dont: 'buy', life: 'fun' } },
    classes: days.map((n, i) => Object.assign({ lesson: 'pets-' + (i + 1), date: d(n), t: title(i + 1), n: 3, values: {}, solo: 1 }, (ed || {})[i] ? { ed: ed[i] } : {})),
    ph, ms: {}, log: [{ d: d(-8), w: 'lesson' }] };
}
/* The same A whose second class, today, is «Lo mío» about cats, kept as a postcard: the cats row has no cards of its
   own, so it brings its category's (the animals', the category of its stamp: content/postcards.json, categories). */
function profileLoMio(t0) {
  const p = profileA(t0, {}, false), ph = {};
  for (const k of Object.keys(p.ph).filter(x => x.startsWith('pets-1.'))) ph[k] = p.ph[k];
  return Object.assign(p, { topics: ['pets', 'my-interest'], interests: ['cats'], ph, classes: [p.classes[0], { lesson: 'my-interest-2', date: t0,
    t: require('../../../content/lessons/my-interest-2.json').title_es, n: 3, values: {}, solo: 1, ed: 'pc' }] });
}
const NAMES = B.ED_ORDER.map(k => B.ED[k].name);

module.exports = {
  k: 54,
  title: '«Mi bitácora»: a special edition after real learning, revealed at the strike; a postcard now and then; the six kinds named, never counted',
  async run(T) {
    const { browser } = T;
    let page = T.page;
    const t0 = L.dayStr(new Date());
    await page.context().addInitScript(buzzStub);
    // 1. The week's review, eight days after her class 5: she remembers phrases of more than a week. The stamp settles
    //    plain; the strike brings the edition, its chime and its line.
    await seed(page, profileA(t0));
    await page.locator('#todayPage [data-a=start][data-v="pets-6"]').click();
    await page.waitForSelector('#screen');
    const r = await play(page, 'pets-6', { strike: false });
    has(r.end, 'La estampilla de tu semana 1');
    const before = await page.locator('#cdone .st').getAttribute('aria-label');
    assert.ok(!before.includes('edición especial') && before.endsWith('Todavía sin fecha.'), 'nothing before the strike: ' + before);
    assert.strictEqual(await page.locator('#cdone .st .ed').count(), 0, 'the edition waits for the postmark');
    const kept = (await stored(page)).classes.find(c => c.lesson === 'pets-6').ed;
    assert.ok(/^r7:pets-[1-5]\.p[1-3]$/.test(kept), 'kept on the class, with the phrase remembered: ' + kept);
    await page.evaluate(() => window.YESfx.played.splice(0));
    await page.locator('#strike').click();
    await page.locator('#cnext').waitFor();
    await page.locator('#cdone .st.reveal .ed').waitFor();
    const after = await page.locator('#cdone .st').getAttribute('aria-label');
    assert.ok(after.startsWith('Estampilla de tu semana 1, «Yo en un minuto», edición especial, '), after);
    const note = await page.locator('#cdone .ed-note').innerText();
    const k = kept.split(':')[1], days = L.daysBetween((await stored(page)).ph[k][0], t0);
    assert.ok(new RegExp(`^Edición especial\\. Te acordaste de «[^»]+», que aprendiste hace ${days} días\\.$`).test(note.replace(/\s+/g, ' ').trim()), note);
    for (const w of ['puntos', 'de 6', 'racha', 'premio', 'gana']) hasNot(note.toLowerCase(), w, 'a line, never a number or a prize');
    await page.waitForFunction(() => /Edición especial\. Te acordaste de/.test((document.getElementById('bitaLive') || {}).textContent || ''));
    assert.deepStrictEqual((await played(page)).slice(0, 2), ['stamp', 'ready'], 'the thunk, then the edition\'s own chime');
    if (ENGINE === 'chromium') assert.ok(await page.evaluate(() => window.__buzz.some(p => JSON.stringify(p) === '[10,70,10,70,26]')), 'its own vibration on Android');
    await clean(page, 'the special edition'); await targets(page, 'the special edition'); await snap(page, 'bitacora-edition');
    // 2. Home keeps it, and so does a reload: the stamp is its edition, with its line.
    await page.locator('#cnext').click();
    await page.reload();
    await page.locator('#todayPage .st .ed').waitFor();
    has(await page.locator('#todayPage .ed-note').innerText(), 'Te acordaste de');
    // 3. The album: the six kinds named, the one lived with its stamp and day, the others with how they come; no count.
    await tab(page, 'avance');
    await page.locator('[data-a=bview][data-v=album]').click();
    const eds = await page.locator('.editions').innerText();
    for (const n of NAMES) has(eds, n);
    assert.strictEqual(await page.locator('.editions .spc.ghosted').count(), 5, 'five kinds not lived yet');
    assert.strictEqual(await page.locator('.editions button.spc').count(), 1, 'one lived, which opens its day');
    has(await page.locator('#view').innerText(), 'Aparecen de vez en cuando, después de algo que hiciste con tu inglés.');
    for (const w of ['de 6', '1/6', 'colección', 'premio', 'gana', 'desbloque', 'bloquead', 'faltan', 'te falta']) hasNot((await page.locator('#view').innerText()).toLowerCase(), w, 'never counted, never a prize');
    assert.ok((await page.locator('.editions .spc.ghosted').allInnerTexts()).every(t => /Aparece (cuando|después)/.test(t)), 'each says how it comes');
    await clean(page, 'the album with its editions'); await targets(page, 'the album with its editions');
    await page.locator('.editions button.spc').click();
    has(await page.locator('#view .page .ed-note').innerText(), 'Edición especial.');
    // 4. A class that brought a postcard: it comes in after the strike and stays on its day, two lines with their sound.
    await page.context().close(); page = T.page = await open(browser);
    await seed(page, profileA(t0, { 5: 'pc' }, true));
    await page.evaluate(() => YEApp.go('class', { ci: YEApp.user.classes.length - 1, fresh: true, csteps: ['done'], cs: 0, tstep: '', ritual: 'new', struckAt: 0 }));
    await page.locator('#strike').click();
    await page.locator('#cdone .postcard.surprise').waitFor();
    const card = CARDS.topics.pets[0], pc = await page.locator('#cdone .postcard.surprise').innerText();
    has(pc, 'Una postal para ti'); has(pc, card.l[0][0]); has(pc, card.l[0][1]); has(pc, card.l[1][0]); has(pc, 'Para: Ana');
    assert.strictEqual(await page.locator('#cdone .postcard.surprise [data-a=play]').count(), 2, 'each line with its sound');
    assert.strictEqual(await page.locator('#cdone .ed-note').count(), 0, 'a postcard or an edition, never both');
    await page.waitForFunction(() => /Te llegó una postal\./.test((document.getElementById('bitaLive') || {}).textContent || ''));
    await clean(page, 'the postcard at the strike'); await targets(page, 'the postcard at the strike');
    await page.locator('#cnext').click();
    await page.locator('#todayPage .postcard.surprise').waitFor();
    has(await page.locator('#todayPage .postcard.surprise').innerText(), card.l[0][0]);
    // A «Lo mío» class whose interest row has no postcards of its own brings its category's, from that row.
    await seed(page, profileLoMio(t0));
    await page.evaluate(() => YEApp.go('class', { ci: YEApp.user.classes.length - 1, fresh: true, csteps: ['done'], cs: 0, tstep: '', ritual: 'new', struckAt: 0 }));
    await page.locator('#strike').click();
    await page.locator('#cdone .postcard.surprise').waitFor();
    const fromCat = await page.locator('#cdone .postcard.surprise').innerText();
    has(fromCat, CARDS.categories.animals[0].l[0][0]); has(fromCat, CARDS.categories.animals[0].l[1][1]); has(fromCat, 'De: Gatos');
    assert.strictEqual(await page.locator('#cdone .postcard.surprise .pc-box img').count(), 1, 'the animals\' stamp, with the row\'s name in type');
    await clean(page, 'a «Lo mío» postcard from its category'); await targets(page, 'a «Lo mío» postcard from its category');
    // 5. "Reduce motion": the edition is simply there.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await seed(page, profileA(t0, { 5: 'cl' }, true));
    await page.evaluate(() => YEApp.go('class', { ci: YEApp.user.classes.length - 1, fresh: true, csteps: ['done'], cs: 0, tstep: '', ritual: 'new', struckAt: 0 }));
    await page.locator('#strike').click();
    await page.locator('#cdone .st .ed').waitFor();
    assert.ok(await page.locator('#cdone .st').evaluate(e => e.getAnimations({ subtree: true }).every(a => (a.effect.getComputedTiming().duration || 0) < 1)), 'nothing moves');
    has(await page.locator('#cdone .ed-note').innerText(), 'Dijiste todas las frases de esta clase sin volver a escucharlas.');
    // 6. The smallest iPhone with the largest text: the edition's line and the album's kinds fit.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 375, height: 667 });
    await page.context().addInitScript(() => { const add = () => { const st = document.createElement('style'); st.textContent = 'html, html.big0 { font-size: 200% !important; }'; document.head.appendChild(st); };
      if (document.head) add(); else document.addEventListener('DOMContentLoaded', add); });
    await seed(page, profileA(t0, { 4: 'pc', 5: 'mo' }, true));
    await page.locator('#todayPage .ed-note').waitFor();
    await clean(page, 'an edition at 375×667, 200 %'); await targets(page, 'an edition at 375×667, 200 %');
    await tab(page, 'avance');
    await page.locator('[data-a=bview][data-v=album]').click();
    await clean(page, 'the album\'s editions at 375×667, 200 %'); await targets(page, 'the album\'s editions at 375×667, 200 %');
  }
};
