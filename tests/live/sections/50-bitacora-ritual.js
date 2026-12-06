/* Live check, section 50 (run by tests/live_check.js): «Mi bitácora», today's page and the stamp ritual
   (docs/ux-bitacora.md, phase 1). Today's page is home: the day is its heading, the week strip of days is gone (it
   showed an empty box for a day without English), the frame waits for today's stamp and the class to take is on the
   page. A class ends on today's page: its stamp settles into the frame by itself, and the learner's tap on «Timbrar»
   strikes the postmark (the thunk and the haptic under the finger, then the class's own cue), with one line in their
   own voice. A learner who already had classes keeps them; a reload loses nothing. Also: an iPhone's hidden switch
   under «Timbrar», "reduce motion", WhatsApp's browser (no audio at all), and the smallest iPhone with large text. */
'use strict';
const { assert, BASE, clean, ENGINE, forwardInView, has, hasNot, more, open, play, seed, SET, snap, stored, targets } = require('../helpers');
const L = require('../../../js/logic.js');
const B = require('../../../js/bitacora.js');

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const WA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
const buzzStub = () => { window.__buzz = []; try { Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => { window.__buzz.push(p); return true; } }); } catch (e) {} };
const title = n => require(`../../../content/lessons/pets-${n}.json`).title_es;
const played = page => page.evaluate(() => window.YESfx.played.map(x => x.name));

/* A (docs/ux-two-learners.md, a neutral persona): week 1 begun days ago, a talk with her tutor, a moment, the English
   of a day. todayToo: her class 4 was today. */
function profileA(t0, todayToo) {
  const d = n => L.addDays(t0, n), ph = {};
  const days = todayToo ? [-4, -3, -1, 0] : [-4, -3, -1];
  days.forEach((n, i) => { for (const p of ['p1', 'p2', 'p3']) ph[`pets-${i + 1}.${p}`] = [d(n), 1, d(n + 1), 0]; });
  return { v: 2, name: 'Ana', door: 'otra-vez', about: 'me encantan los gatos, tengo una gata que se llama Mishi', topics: ['pets'], interests: [], own: [{ t: 'pets', w: 'gatos' }], ownV: 1,
    set: Object.assign({}, SET, { g: 'she', pace: 3, snd: 1 }), gates: { pets: 'yes' }, avatar: { b: '', w: {} },
    vals: { pets: { animal: 'cats', pet: 'a female cat', petname: 'Mishi', 'pron:petname': 'she', dont: 'buy', life: 'fun', other: 'dogs' } },
    classes: days.map((n, i) => Object.assign({ lesson: 'pets-' + (i + 1), date: d(n), t: title(i + 1), n: 3, values: {} },
      i === 1 ? { self: { how: 'bien' }, note: { ok: [1, 2], review: [3], skipped: [], comment: 'Me contaste de Mishi.' } } : { solo: 1 })),
    ph, ms: { caught_word: { d: d(-3), w: 'en una serie dijeron «cats»' } }, log: [{ d: d(-3), w: 'song', u: 1 }, { d: d(-3), w: 'lesson' }] };
}
// The moment right after a class: the learner's class of today ends on its ritual (as js/player.js opens it).
const toRitual = page => page.evaluate(() => YEApp.go('class', { ci: YEApp.user.classes.length - 1, fresh: true, csteps: ['done'], cs: 0, tstep: '', ritual: 'new', struckAt: 0 }));
// The stamp of the ritual takes at most about 30 % of the screen's height, and the strike's way on is on the screen.
async function ritualFits(page, where) {
  await page.locator('#cdone .st').waitFor();
  await page.locator('#cdone .st').evaluate(e => Promise.all(e.getAnimations().map(a => a.finished.catch(() => {}))));   // settled in its frame
  const r = await page.evaluate(() => ({ h: document.querySelector('#cdone .st').getBoundingClientRect().height, vh: innerHeight }));
  assert.ok(r.h <= r.vh * 0.31 + 2, `${where}: the stamp takes ${Math.round(r.h)} of ${r.vh} px`);
  await clean(page, where); await targets(page, where);
}

module.exports = {
  k: 50,
  title: '«Mi bitácora»: today\'s page is home, and every class ends with its stamp and the learner striking the postmark',
  async run(T) {
    const { browser } = T;
    let page = T.page;
    const t0 = L.dayStr(new Date()), head = `${B.cap(B.weekday(t0))} ${B.dayMonth(t0)}`;
    await page.context().addInitScript(buzzStub);
    // 1. Home with classes from before: today's page, the frame for today's stamp, the class on the page.
    await seed(page, profileA(t0));
    const home = await clean(page, 'today\'s page before the class');
    assert.strictEqual(await page.locator('#view h1').count(), 1, 'one h1');
    assert.strictEqual((await page.locator('#view h1').innerText()).replace(/\s+/g, ' ').trim(), head, 'the day is the heading');
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'pageH', 'and the focus starts there');
    hasNot(home, 'Tus días con inglés', 'the week strip of days is gone (the owner, 6 Dec 2026)');
    assert.strictEqual(await page.locator('.week').count(), 0, 'no box for a day without English');
    has(await page.locator('#todayPage .frame').innerText(), 'Aquí va la estampilla de tu clase de hoy');
    assert.strictEqual(await page.locator('#todayPage #classCard [data-a=start][data-v="pets-4"]').count(), 1, 'the class to take is on today\'s page');
    assert.strictEqual(await page.locator('#todayPage .st').count(), 0, 'yesterday\'s stamps are not on today\'s page');
    assert.strictEqual(await page.locator('#view .btn-primary').count(), 1, 'one main button');
    for (const w of ['racha', 'seguidos', 'te falta', 'faltan', 'perdiste']) hasNot(home.toLowerCase(), w, 'no streak, nothing missed');
    await targets(page, 'today\'s page'); await snap(page, 'bitacora-today-before');
    // The English of a day is a small ink mark on its page (the two-tap log, under «Más opciones»).
    await more(page);
    await page.locator('[data-a=logWhat][data-v=song]').click(); await page.locator('[data-a=logHow][data-v="1"]').click();
    has(await page.locator('#todayPage .marks').innerText(), 'También: una canción (entendí algo)');
    // 2. The class, to its last tap: today's page again, the stamp in its frame, «Timbrar» in the bar.
    await page.locator('#todayPage [data-a=start][data-v="pets-4"]').click();
    await page.waitForSelector('#screen');
    const r = await play(page, 'pets-4', { strike: false });
    assert.ok(await page.locator('#nav').evaluate(n => n.classList.contains('hidden')), 'still the class\'s last screen: no tabs');
    assert.strictEqual((await page.locator('#cdone h1').innerText()).replace(/\s+/g, ' ').trim(), head);
    has(r.end, 'Tu estampilla de hoy'); has(r.end, 'Semana 1 · clase 4');
    const undated = await page.locator('#cdone .st').getAttribute('aria-label');
    // The stamp's label names the class by its week, as its pill does (tester round 3, m2).
    assert.ok(undated.startsWith(`Estampilla de la semana 1, clase 4, ${title(4)}, con `) && undated.endsWith('Todavía sin fecha.'), undated);
    assert.strictEqual(await page.locator('#cdone .st').getAttribute('role'), 'img');
    assert.strictEqual(await page.locator('#cdone .pm').count(), 0, 'no postmark before the strike');
    assert.ok(!(await played(page)).includes('done'), 'the stamp settles in silence: the class\'s cue waits for the strike');
    await forwardInView(page, '#strike', 'the ritual');
    await ritualFits(page, 'the ritual'); await snap(page, 'bitacora-ritual');
    // 3. «Timbrar»: the postmark with today's date, one live line, the focus on the way on, the thunk and then the cue.
    await page.evaluate(() => window.YESfx.played.splice(0));
    await page.locator('#strike').click();
    await page.locator('#cnext').waitFor();
    await page.locator('#cdone .pm').waitFor();
    const dated = await page.locator('#cdone .st').getAttribute('aria-label');
    assert.ok(dated.includes(`, ${B.dayMonth(t0)}, con `) && !dated.includes('Todavía'), dated);
    await page.waitForFunction(() => /^Timbrada con la fecha de hoy\. Ya puedes decir: /.test((document.getElementById('bitaLive') || {}).textContent || ''));
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'cnext', 'the focus on the way on');
    const line = await page.locator('#sayLine').innerText();
    has(line, 'Ya puedo decir:');
    const en = await page.locator('#sayLine .en').innerText();
    // A phrase she can hear as it was recorded, never the one with the name she typed, which only the phone's voice
    // reads (tester round 3, m8); «Dile esta frase a alguien» is the same one.
    hasNot(en, 'Mishi', 'the line is a recorded phrase');
    assert.strictEqual(await page.locator('#sayLine .say').count(), 0, 'a recorded phrase needs no reading under it');
    const sayKey = (await stored(page)).say;
    assert.ok(/^pets-4\.p[23]$/.test(sayKey), 'the phrase to say to someone is the line\'s: ' + sayKey);
    assert.strictEqual(await page.locator('#sayLine .en').getAttribute('lang'), 'en');
    assert.strictEqual(await page.locator('#sayLine .play').getAttribute('aria-label'), 'Escuchar: ' + en);
    assert.deepStrictEqual((await played(page)).slice(0, 2), ['stamp', 'done'], 'the thunk, then the class\'s cue');
    if (ENGINE === 'chromium' && !/iPhone/.test(await page.evaluate(() => navigator.userAgent))) assert.ok(await page.evaluate(() => window.__buzz.some(p => JSON.stringify(p) === '[20]')), 'one 20 ms pulse at the strike');
    const end = await clean(page, 'the ritual, struck'); await targets(page, 'the ritual, struck');
    for (const w of ['¡Felicitaciones', 'racha', 'puntos', 'nivel']) hasNot(end, w, 'no fanfare, no score');
    await forwardInView(page, '#cnext', 'the ritual, struck'); await snap(page, 'bitacora-struck');
    // 4. Home: today's stamp with its postmark and its line; the next class waits on the page.
    await page.locator('#cnext').click();
    await page.waitForSelector('#tutorExplain, #handoff, #classCard');
    if (await page.locator('#tutorSolo').count()) await page.locator('#tutorSolo').first().click();
    await page.locator('#todayPage .st').waitFor();
    const after = await clean(page, 'today\'s page after the class');
    assert.strictEqual(await page.locator('#todayPage .st .pm').count(), 1, 'struck');
    has(await page.locator('#todayPage .entry').innerText(), en); has(await page.locator('#todayPage .pill').innerText(), 'Semana 1 · clase 4');
    has(await page.locator('#todayPage .later #classCard').innerText(), 'Ya hiciste una clase hoy');
    assert.strictEqual(await page.locator('#todayPage .frame:not(.full)').count(), 0, 'the frame holds the stamp now');
    has(after, 'También: una canción (entendí algo)');
    await targets(page, 'today\'s page after the class'); await snap(page, 'bitacora-today-after');
    // 5. A reload in the middle of the ritual loses nothing: a class that is done is a stamp.
    await page.locator('#todayPage [data-a=start][data-v="pets-5"]').click();
    await page.waitForSelector('#screen');
    await play(page, 'pets-5', { strike: false });
    await page.reload(); await page.locator('#todayPage').waitFor();
    assert.strictEqual(await page.locator('#todayPage .st .pm').count(), 2, 'two classes today, two stamps, both dated');
    assert.strictEqual(await page.locator('#todayPage hr.cut').count(), 1, 'cut by a dashed line');
    assert.ok((await stored(page)).classes.some(c => c.lesson === 'pets-5' && c.date === t0), 'kept');
    await clean(page, 'today\'s page with two classes');

    // 6. An iPhone (Safari): a hidden switch under «Timbrar» gives the haptic to the learner's own tap; the tap works.
    await page.context().close(); page = T.page = await open(browser, { userAgent: IPHONE });
    await seed(page, profileA(t0, true)); await toRitual(page);
    await page.locator('#strike > label.hx > input[switch]').waitFor({ state: 'attached' });
    assert.strictEqual(await page.locator('#strike > label.hx').getAttribute('aria-hidden'), 'true');
    await clean(page, 'the ritual on an iPhone, with its switch');
    await forwardInView(page, '#strike', 'the ritual on an iPhone');
    await page.locator('#strike').click(); await page.locator('#cdone .pm').waitFor();
    // 7. "Reduce motion": the stamp is already in its frame, the postmark simply appears, and no switch (no haptic).
    await page.context().close(); page = T.page = await open(browser, { userAgent: IPHONE, reducedMotion: 'reduce' });
    await seed(page, profileA(t0, true)); await toRitual(page);
    await page.locator('#strike').waitFor();
    assert.strictEqual(await page.locator('#strike .hx').count(), 0, 'no haptic with reduced motion');
    assert.ok(await page.locator('#cdone .st').evaluate(e => e.getAnimations().every(a => (a.effect.getComputedTiming().duration || 0) < 1)), 'the stamp does not land: it is there');
    await page.locator('#strike').click(); await page.locator('#cdone .pm').waitFor();
    assert.ok(await page.locator('#cdone .pm').evaluate(e => e.getAnimations().every(a => (a.effect.getComputedTiming().duration || 0) < 1)), 'the postmark simply appears');
    await clean(page, 'the ritual with reduced motion');
    // 8. WhatsApp's browser: the ritual is the same, and no audio is made at all.
    await page.context().close(); page = T.page = await open(browser, { userAgent: WA });
    await seed(page, profileA(t0, true)); await toRitual(page);
    await page.locator('#strike').click(); await page.locator('#cdone .pm').waitFor();
    assert.strictEqual(await page.evaluate(() => !!window.YESfx.state.ctx), false, 'no Web Audio inside WhatsApp');
    assert.ok((await page.evaluate(() => window.YESfx.played.map(x => x.name + ':' + x.why))).includes('stamp:in-app'), 'the thunk is not played there');
    // 9. The smallest iPhone with large text (149 % as an older learner's phone, and 200 %): the way on stays on the
    //    screen, nothing is wider than it, the stamp stays small.
    for (const font of [149, 200]) {
      await page.context().close(); page = T.page = await open(browser, { width: 375, height: 667, font });
      await seed(page, profileA(t0, true));
      await clean(page, `today's page at 375×667, ${font} %`); await targets(page, `today's page at 375×667, ${font} %`);
      await toRitual(page);
      await forwardInView(page, '#strike', `the ritual at 375×667, ${font} %`);
      await ritualFits(page, `the ritual at 375×667, ${font} %`);
      await page.locator('#strike').click(); await page.locator('#cnext').waitFor();
      await forwardInView(page, '#cnext', `the ritual struck at 375×667, ${font} %`);
      await clean(page, `the ritual struck at 375×667, ${font} %`);
      await snap(page, `bitacora-ritual-se-${font}`);
    }
    // 10. Every phrase of the class with words she typed («otra cosa» for both choices, and Mishi): the line keeps one,
    //     whose button the phone's voice reads, and says how it sounds, should that voice not sound (tester round 3, m8).
    await page.context().close(); page = T.page = await open(browser, { userAgent: WA });
    const typed = profileA(t0, true);
    Object.assign(typed.vals.pets, { animal: 'axolotls', other: 'capybaras' });
    await seed(page, typed); await toRitual(page);
    await page.locator('#strike').click(); await page.locator('#cnext').waitFor();
    const said = await page.locator('#sayLine .en').innerText();
    has(said, 'Mishi');
    assert.strictEqual(await page.locator('#sayLine .say').count(), 1, 'how it sounds, under it');
    assert.ok((await page.locator('#sayLine .say').innerText()).trim().length > 5, 'its reading');
    assert.strictEqual(await page.locator('#sayLine .play').getAttribute('data-t'), said, 'the button reads it');
    await clean(page, 'the ritual of a class all in her own words, in WhatsApp'); await targets(page, 'the ritual of a class all in her own words, in WhatsApp');
  }
};
