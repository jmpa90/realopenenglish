/* Live check, section 9 (run by tests/live_check.js). */
'use strict';
const { assert, BASE, clean, firstRun, has, hasNot, lived, pictures, snap, startClass, stored } = require('../helpers');

module.exports = {
  k: 9,
  title: 'daily-life 1 to 6: nobody says they like where they live, and the checkpoint counts',
  async run(T) {
    let page = T.page, r;
    await firstRun(page, { name: 'Elena', pick: ['daily-life'], g: 'Como a ella', door: 'Me defiendo', animal: 'dog-quiltro' });
    lived();
    let all = '';
    for (let k = 1; k <= 6; k++) {
      r = await startClass(page, 'daily-life-' + k, { prefer: ['noisy', 'retired'] });
      all += r.es + ' | ' + r.talk + ' | ';
      if (k < 6) { assert.ok(!(await page.locator('.av').count()), 'a lesson leaves no keepsake and shows no animal'); await pictures(page, 'end of daily-life-' + k); }
      if (k === 5) T.beforeCp = await stored(page);
      if (k === 6) { has(r.intro, 'Vas a oír tus frases en inglés'); has(r.heard, '¿No suena? Ver la frase escrita'); }
      if (k === 1) { has(r.es, 'Soy jubilada.'); has(r.slots, 'trabajo en una oficina'); }
      if (k === 4) { has(r.es, 'Mi barrio es ruidoso.'); has(r.es, 'My neighborhood is noisy.'); has(r.talk, '¿Cómo es tu barrio?'); has(r.talk, '¿Eres una persona de mañanas?'); }
    }
    hasNot(all, 'Me gusta donde vivo'); hasNot(all, 'I like where I live');
    assert.ok(/sin ver el español/.test(r.end) && !/\d+ de \d+/.test(r.end), 'the checkpoint is told in words, never as a count: ' + r.end.slice(0, 300));
    /* The checkpoint's keepsake is its week's stamp now (the owner, 6 Dec 2026; docs/ux-bitacora.md): the quiet line
       under the result and the animal's memories list are retired. The week ends on its stamp, struck, with what the
       week was for in the learner's voice; the animal still has the book on, and the album says the week is done. */
    lived('Libro');
    has(await page.locator('#cdone .st.week').getAttribute('aria-label'), 'Estampilla de tu semana 1, «Yo en un minuto», ');
    has(r.end, 'Ya puedo hablar un minuto de mí, en inglés.');
    await pictures(page, 'checkpoint 6'); await snap(page, 'keepsake-checkpoint');
    assert.strictEqual((await stored(page)).avatar.w.held, 'held-book');
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    has(await page.locator('.hello .av').getAttribute('aria-label'), 'Perro mestizo con libro');
    await page.locator('.hello [data-a=mem]').click();
    has(await page.locator('.weekcard[data-v="1"]').innerText(), 'Completa');
    await clean(page, 'the album after the checkpoint'); await pictures(page, 'the album after the checkpoint');
  }
};
