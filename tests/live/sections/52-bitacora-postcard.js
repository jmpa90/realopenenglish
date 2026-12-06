/* Live check, section 52 (run by tests/live_check.js): the tutor's postcard (docs/ux-bitacora.md, phase 3). Back from
   ChatGPT, «¡Volviste!» still sits on top of home; after the two taps the talk arrives as a postcard, and «Guardar la
   postal en mi bitácora» pins it with tape (the first talk's special stamp lands in its stamp box, with the thunk);
   then «Hoy hiciste tu clase y además conversaste con tu profe.» and «Continuar». It stays pinned to the day of its
   class: on today's page, and on that day's page of «Mi bitácora». A reload before the pin loses nothing; with reduced
   motion it is simply there; the smallest iPhone with the largest text stacks it. */
'use strict';
const { assert, BASE, clean, forwardInView, has, hasNot, open, seed, SET, snap, stored, tab, targets } = require('../helpers');
const L = require('../../../js/logic.js');

const title = n => require(`../../../content/lessons/pets-${n}.json`).title_es;
// A (a neutral persona): two classes, the second today, and she went to talk with her tutor after it (c.w).
function profileA(t0) {
  const d = n => L.addDays(t0, n), ph = {};
  [[1, -1], [2, 0]].forEach(([k, n]) => { for (const p of ['p1', 'p2', 'p3']) ph[`pets-${k}.${p}`] = [d(n), 1, d(n + 1), 0]; });
  return { v: 2, name: 'Ana', door: 'otra-vez', about: 'tengo una gata que se llama Mishi', topics: ['pets'], interests: [], own: [{ t: 'pets', w: 'gatos' }], ownV: 1,
    set: Object.assign({}, SET, { g: 'she', pace: 3, snd: 1, gpt: 1 }), gates: { pets: 'yes' }, avatar: { b: '', w: {} },
    vals: { pets: { animal: 'cats', pet: 'a female cat', petname: 'Mishi', 'pron:petname': 'she', dont: 'buy', life: 'fun' } },
    classes: [{ lesson: 'pets-1', date: d(-1), t: title(1), n: 3, values: {}, solo: 1 }, { lesson: 'pets-2', date: t0, t: title(2), n: 3, values: {}, w: 1 }],
    ph, ms: {}, log: [{ d: t0, w: 'lesson' }] };
}
const played = page => page.evaluate(() => window.YESfx.played.map(x => x.name));

module.exports = {
  k: 52,
  title: '«Mi bitácora»: the tutor\'s postcard arrives after the two taps, is pinned with one tap, and stays on the day of its class',
  async run(T) {
    const { browser } = T;
    let page = T.page;
    const t0 = L.dayStr(new Date());
    // 1. Back from ChatGPT: the welcome is on top of home, before today's page.
    await seed(page, profileA(t0));
    await page.locator('#handoffWait').waitFor();
    assert.ok(await page.evaluate(() => document.getElementById('view').firstElementChild.id === 'handoffWait'), '«¡Volviste!» on top of home');
    has(await page.locator('#handoffWait h1').innerText(), '¡Volviste!');
    // 2. The two taps: the postcard arrives on top, not pinned yet, its stamp box waiting.
    await page.locator('[data-a=twoHow][data-v=bien]').click();
    await page.locator('#handoffDone .postcard.arriving').waitFor();
    assert.ok(await page.evaluate(() => document.getElementById('view').firstElementChild.id === 'handoffDone'), 'the postcard on top');
    const pc = await page.locator('#handoffDone .postcard').innerText();
    has(pc, 'Tu conversación con tu profe'); has(pc, 'Te fue bien.'); has(pc, 'Para: Ana');
    assert.strictEqual(await page.locator('#handoffDone .postcard').getAttribute('aria-labelledby') !== null, true, 'a postcard is an article with a heading');
    assert.strictEqual(await page.locator('#handoffDone .pc-box .st').count(), 0, 'its stamp lands only when she pins it');
    assert.strictEqual(await page.locator('#doneEnd').count(), 0);
    await forwardInView(page, '#pin', 'the postcard arriving');
    await clean(page, 'the postcard arriving'); await targets(page, 'the postcard arriving'); await snap(page, 'bitacora-postcard-arriving');
    // 3. «Guardar la postal en mi bitácora»: the tape, the first talk's special stamp in the box, the thunk, the ending.
    await page.evaluate(() => window.YESfx.played.splice(0));
    await page.locator('#pin').click();
    await page.locator('#doneEnd').waitFor();
    has(await page.locator('#handoffDone .pc-box .st').getAttribute('aria-label'), 'Estampilla especial, tu primera conversación con tu profe, ');
    has(await page.locator('#tutorStamp').innerText(), 'Tu primera conversación con tu profe tiene su estampilla en tu bitácora.');
    has(await page.locator('#doneEnd').innerText(), 'Hoy hiciste tu clase y además conversaste con tu profe.');
    await page.waitForFunction(() => /Tu postal quedó en tu bitácora/.test((document.getElementById('bitaLive') || {}).textContent || ''));
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'doneNext', 'the focus on the way on');
    await page.waitForTimeout(500);
    assert.deepStrictEqual((await played(page)).slice(0, 2), ['stamp', 'keepsake'], 'the thunk, then the special stamp\'s cue');
    await clean(page, 'the postcard pinned'); await targets(page, 'the postcard pinned'); await snap(page, 'bitacora-postcard-pinned');
    // 4. «Continuar»: the postcard stays pinned under today's stamp, on today's page.
    await page.locator('#doneNext').click();
    await page.locator('#todayPage .postcard').waitFor();
    has(await page.locator('#todayPage .postcard').innerText(), 'Tu conversación con tu profe');
    assert.strictEqual(await page.locator('#todayPage .postcard.arriving, #pin').count(), 0, 'pinned, nothing more to do');
    await clean(page, 'today\'s page with its postcard');
    // 5. The day of the class in «Mi bitácora» keeps it.
    await tab(page, 'avance');
    await page.locator(`.wrow [data-a=bday][data-v="${t0}"]`).first().click();
    has(await page.locator('#view .page .postcard').innerText(), 'Tu conversación con tu profe');
    await clean(page, 'the day with its postcard'); await targets(page, 'the day with its postcard');
    const p = await stored(page);
    assert.deepStrictEqual(p.classes[1].self, { how: 'bien' }, 'what was recorded is the two taps; nothing for the postcard');
    // 6. A reload before the pin loses nothing; a summary brought makes it «Postal de tu profe» with what the tutor wrote.
    await page.context().close(); page = T.page = await open(browser, { reducedMotion: 'reduce' });
    await seed(page, profileA(t0));
    await page.locator('#handoffWait').waitFor();
    await page.locator('#noteBox > summary').click();
    await page.fill('#noteIn', 'RESUMEN DE CLASE\nFrases bien: 1, 2\nFrases por repasar: 3\nNo alcanzamos: -\nComentario: Me contaste de Mishi.\nFIN DEL RESUMEN');
    await page.getByRole('button', { name: 'Guardar el resumen' }).click();
    await page.locator('#handoffDone .postcard').waitFor();
    has(await page.locator('#handoffDone .postcard').innerText(), 'Postal de tu profe'); has(await page.locator('#handoffDone .postcard').innerText(), 'Tu profe anotó: «Me contaste de Mishi.»');
    assert.ok(await page.locator('#handoffDone .postcard').evaluate(e => e.getAnimations().every(a => (a.effect.getComputedTiming().duration || 0) < 1)), 'with reduced motion it does not slide in');
    await page.reload(); await page.locator('#todayPage .postcard').waitFor();
    assert.strictEqual(await page.locator('#pin').count(), 0, 'after a reload it is pinned already');
    has(await page.locator('#todayPage .postcard').innerText(), 'Me contaste de Mishi.');
    hasNot(await page.locator('#view').innerText(), 'Guardar la postal', 'nothing left to do');
    // 7. The smallest iPhone with the largest text: the postcard stacks, nothing is wider than the screen.
    await page.context().close(); page = T.page = await open(browser, { width: 375, height: 667, font: 200 });
    await seed(page, profileA(t0));
    await page.locator('#handoffWait').waitFor();
    await page.locator('[data-a=twoHow][data-v=bien]').click();
    await page.locator('#pin').waitFor();
    await forwardInView(page, '#pin', 'the postcard at 375×667, 200 %');
    await clean(page, 'the postcard at 375×667, 200 %'); await targets(page, 'the postcard at 375×667, 200 %');
    await page.locator('#pin').click(); await page.locator('#doneNext').waitFor();
    await clean(page, 'the postcard pinned at 375×667, 200 %'); await snap(page, 'bitacora-postcard-se-200');
    await page.goto(BASE + '/');
  }
};
