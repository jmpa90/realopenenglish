/* Live check, section 51 (run by tests/live_check.js): «Mi bitácora», the tab that was «Mi avance» (docs/ux-bitacora.md,
   phase 2). A learner with a week behind her opens the new version: one gentle line on home says her classes are in
   her bitácora, each with its stamp, and nothing she had is lost: every class has its stamp, her old keepsakes (a
   moment, her first talk with her tutor) are special stamps, her tutor's note and her own words stay. The week is a page
   of six places; the album holds the weeks lived and names the next one only (decision 7); a day's page has every
   phrase with its sound; the phone's back button goes from a day to its week. No count, no lock, no silhouette of the
   weeks to come; the smallest iPhone with the largest text. */
'use strict';
const { assert, BASE, clean, has, hasNot, open, pictures, seed, SET, snap, stored, tab, targets, view } = require('../helpers');
const L = require('../../../js/logic.js');

const title = id => require(`../../../content/lessons/${id}.json`).title_es;
// A (docs/ux-two-learners.md, a neutral persona): her week 1 done, the last class two days ago, before the stamps existed.
function profileA(t0) {
  const d = n => L.addDays(t0, n), ph = {};
  const plan = [['pets-1', -10], ['music-2', -9], ['pets-3', -7], ['pets-4', -6], ['pets-5', -4], ['pets-6', -2]];
  for (const [id, n] of plan) if (!/-6$/.test(id)) for (const p of ['p1', 'p2', 'p3']) ph[`${id}.${p}`] = [d(n), 2, d(n + 2), 0];
  return { v: 2, name: 'Ana', door: 'otra-vez', about: 'me encantan los gatos, tengo una gata que se llama Mishi; me gusta la música clásica', topics: ['pets', 'music'], interests: [],
    own: [{ t: 'pets', w: 'gatos' }, { t: 'music', w: 'música clásica' }], ownV: 1, set: Object.assign({}, SET, { g: 'she', pace: 3, snd: 1 }), gates: { pets: 'yes' },
    avatar: { b: 'cat-orange', w: { held: 'held-vinyl', head: 'head-headphones' } },
    vals: { pets: { animal: 'cats', pet: 'a female cat', petname: 'Mishi', 'pron:petname': 'she', want: 'want', limit: 'a big dog', other: 'dogs', trait: 'funny', spot: 'the couch' },
      music: { where: 'at home', dontwhen: 'at work', feel: 'calm', artist: 'Bach' } },
    classes: plan.map(([id, n], i) => Object.assign({ lesson: id, date: d(n), t: title(id), n: /-6$/.test(id) ? 5 : 3, values: {} },
      i === 1 ? { self: { how: 'bien' }, note: { ok: [1, 2], review: [3], skipped: [], comment: 'Me contaste de la música que te gusta.' } } : { solo: 1 },
      /-6$/.test(id) ? { refs: [], qs: [] } : {})),
    ph, hid: ['pets-1.p1'], cp: { 6: { d: d(-2), heard: 3, of: 3, recall: 3, rof: 3 } },
    ms: { said_it: { d: d(-9) }, caught_word: { d: d(-6), w: 'en una serie dijeron «cats»' } }, log: [{ d: d(-6), w: 'song', u: 1 }, { d: d(-6), w: 'lesson' }] };
}
const FORBIDDEN = ['de 12', '1 de 6', 'faltan', 'te falta', 'racha', 'puntos', 'nivel', 'premio', 'gana', 'colección', 'desbloque', 'bloquead'];

module.exports = {
  k: 51,
  title: '«Mi bitácora»: her classes are there the first day, each with its stamp; the week, the album and a day\'s page; nothing lost',
  async run(T) {
    const { browser } = T;
    let page = T.page;
    const t0 = L.dayStr(new Date()), A = profileA(t0);
    // 1. The first day of the new version: one gentle line on home, and the way to her bitácora.
    await seed(page, A);
    has(await page.locator('#bitaMoved').innerText(), 'Tus clases ya están en tu bitácora, cada una con su estampilla.');
    assert.strictEqual(await page.locator('#nav [data-a=tab][data-v=avance]').innerText(), 'Mi bitácora', 'the tab that was «Mi avance»');
    await clean(page, 'home, the first day of the stamps');
    await page.locator('#bitaMoved [data-a=toBita]').click();
    // 2. The week: her week 1, whole, each class with its stamp, the line it left and the special stamps of its day.
    const week = await clean(page, 'her week 1');
    has(await page.locator('#bitaMoved').innerText(), 'Tus clases ya están aquí, cada una con su estampilla.');
    has(week, 'Semana 1'); has(week, '«Yo en un minuto»'); has(week, 'Tu semana 1 está completa.'); has(week, 'La próxima semana: «Mi semana».');
    const labels = await page.locator('.wrow .stb .st').evaluateAll(els => els.map(e => e.getAttribute('aria-label')));
    assert.strictEqual(labels.length, A.classes.length, 'one stamp a class, nothing lost: ' + labels.join(' | '));
    for (const c of A.classes) {
      const [y, m, dd] = c.date.split('-').map(Number), when = `${dd} de ${['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][m - 1]}`;
      assert.ok(labels.some(l => l.includes(when)), `the stamp of ${c.lesson} carries its day (${when}): ${labels.join(' | ')}`);
      if (!/-6$/.test(c.lesson)) has(week, c.t, 'every class by its title');
    }
    // A class by its week, as its pill names it (tester round 3, m2).
    assert.ok(labels.every(l => /^Estampilla de (la semana 1, clase \d|tu semana 1)/.test(l)), labels.join(' | '));
    const atts = await page.locator('.wrow .att .st').evaluateAll(els => els.map(e => e.getAttribute('aria-label')));
    for (const w of ['tu primera conversación con tu profe', 'le dije una frase mía a alguien', 'reconocí una palabra mía en una canción o un video'])
      assert.ok(atts.some(l => l.startsWith('Estampilla especial, ' + w)), `«${w}» beside the class of its day: ${atts.join(' | ')}`);
    assert.strictEqual(await page.locator('.wrow.future').count(), 0, 'a week done has no frame left');
    has(await page.locator('#moments').innerText(), 'en una serie dijeron «cats»', 'her moments and her words stay');
    // The week's review is named by its week, never by a running class number (tester round 3, m2).
    has(await page.locator('#progress').innerText(), 'Repaso de la semana 1: Entendiste de oído las tres frases que escuchaste, sin ver el español.');   // what was asked (tester A-20)
    for (const w of FORBIDDEN) hasNot(week.toLowerCase(), w, 'no count, no prize');
    await targets(page, 'her week 1'); await pictures(page, 'her week 1'); await snap(page, 'bitacora-week');
    // the week she is in, ahead: its places, the next one named, never a day
    await page.locator('.pager [data-a=bweek][data-v="2"]').click();
    const w2 = await clean(page, 'her week 2, not begun');
    has(w2, 'Semana 2'); has(w2, '«Mi semana»'); has(w2, 'Tu próxima clase');
    assert.strictEqual(await page.locator('.wrow.future').count(), 6, 'six places, one a class');
    for (const w of ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']) hasNot(w2.toLowerCase(), w, 'no calendar: a day without a class leaves nothing');
    // 3. The album: a cover, the week lived, the next one by its name only, the special days.
    await page.locator('[data-a=bview][data-v=album]').click();
    const album = await clean(page, 'her album');
    has(album, 'Mi bitácora de inglés'); has(album, 'Ana'); has(album, 'Desde el ');
    assert.strictEqual(await page.locator('.cover .av').count(), 1, 'the animal goes on the cover, a companion');
    assert.deepStrictEqual(await page.locator('.weeks .wt').evaluateAll(els => els.map(e => e.innerText.replace(/\s+/g, ' ').trim())),
      ['Semana 1 «Yo en un minuto» Completa', 'Semana 2 «Mi semana» Tu próxima página'], 'the weeks lived, then the next one by its name');
    assert.strictEqual(await page.locator('.weekcard.blank .minis, .weekcard.blank .st').count(), 0, 'nothing of the next week shown before it is lived');
    assert.ok(!/Semana [3-9]|Semana 1[0-2]/.test(album), 'never the twelve weeks');
    const days = await page.locator('.specials .spc').evaluateAll(els => els.map(e => e.innerText.replace(/\s+/g, ' ').trim()));
    assert.strictEqual(days.length, 3, 'her first talk with her tutor and her two moments: ' + days.join(' | '));
    for (const w of FORBIDDEN) hasNot(album.toLowerCase(), w, 'no count, no prize');
    await targets(page, 'her album'); await pictures(page, 'her album'); await snap(page, 'bitacora-album');
    // 4. A day's page, from the album: its class with every phrase and its sound, the tutor's note, her words.
    await page.locator('.specials [data-a=bday]').nth(1).click();
    const day = await clean(page, 'a day of her week');
    // what the tutor said is the postcard pinned to the day of its class (phase 3), as the logbook said it before
    has(day, title('music-2')); has(day, 'Postal de tu profe'); has(day, '«Me contaste de la música que te gusta.»'); has(day, 'Tu primera conversación con tu profe');
    assert.ok(await page.locator('.also-said .line .play').count() >= 1, 'every phrase with its listen button');
    assert.strictEqual(await page.locator('[data-a=start][data-v="music-2"]').count(), 1, '«Repetir esta clase», as «Mi avance» had it');
    assert.strictEqual(await page.locator('[data-a=openClass]').count(), 1, 'and the whole class, as the logbook had it');
    await targets(page, 'a day of her week'); await snap(page, 'bitacora-day');
    // the phone's back button: from the day to its week, then home
    await page.goBack(); await page.locator('#wkH').waitFor();
    has(await page.locator('#wkH').innerText(), 'Semana 1');
    // 5. Nothing was stored for the stamps: the profile is as it was.
    const p = await stored(page);
    assert.deepStrictEqual([p.classes.length, Object.keys(p.ms).sort(), p.classes[1].note.comment], [6, ['caught_word', 'said_it'], 'Me contaste de la música que te gusta.']);
    assert.ok(p.classes.every(c => !('ed' in c) && !('stamp' in c)), 'no new value on a class');
    // 6. The next day the line is gone: it is said once.
    await page.evaluate(d => localStorage.setItem('ye-bitacora', JSON.stringify(d)), L.addDays(t0, -1));
    await page.goto(BASE + '/'); await page.locator('#classCard').waitFor();
    assert.strictEqual(await page.locator('#bitaMoved').count(), 0, 'said on the first day only');
    // 7. The smallest iPhone with the largest text: the week and the album fit.
    await page.context().close(); page = T.page = await open(browser, { width: 375, height: 667, font: 200 });
    await seed(page, A);
    await tab(page, 'avance'); await clean(page, 'her week at 375×667, 200 %'); await targets(page, 'her week at 375×667, 200 %');
    await page.locator('[data-a=bview][data-v=album]').click(); await clean(page, 'her album at 375×667, 200 %'); await targets(page, 'her album at 375×667, 200 %');
    await snap(page, 'bitacora-album-se-200');
    has(await view(page), 'Días especiales');
  }
};
