/* Live check, section 47 (run by tests/live_check.js): the sound effects (js/app/sounds.js). Nothing is set up
   before the first tap, nothing plays over the voice, nothing at all inside WhatsApp's browser, and "Sonidos"
   under "Sobre mí" turns sounds and vibration off and on. What the page decided is read from window.YESfx. */
'use strict';
const { assert, BASE, clean, firstRun, open, startClass, stored, tab } = require('../helpers');

const WHATSAPP = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 WhatsApp/2.24.20';
const buzzStub = () => { window.__buzz = []; try { Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => { window.__buzz.push(p); return true; } }); } catch (e) {} };
const played = page => page.evaluate(() => window.YESfx.played.map(x => x.name + ':' + (x.why || 'ok')));

module.exports = {
  k: 47,
  title: 'sound effects: after a tap only, never over the voice, never in WhatsApp, and "Sonidos" turns them off',
  async run(T) {
    let page = T.page;
    await page.context().addInitScript(buzzStub);
    await firstRun(page, { name: 'Sol', pick: ['pets'] });
    // 1. A page just opened has made no sound and holds no audio: Web Audio waits for a tap.
    let s = await page.evaluate(() => ({ ctx: !!window.YESfx.state.ctx, why: window.YESfx.whyNot('step'), names: window.YESfx.names }));
    assert.strictEqual(s.ctx, false, 'no audio before the first tap');
    assert.ok(['no-gesture', 'no-audio'].includes(s.why), 'before a tap a cue is skipped: ' + s.why);
    // 'stamp' joined the seven with «Mi bitácora» (docs/ux-bitacora.md): the thunk of the postmark struck at «Timbrar».
    assert.deepStrictEqual(s.names, ['tap', 'step', 'said', 'done', 'week', 'keepsake', 'ready', 'stamp']);
    for (const n of s.names) for (const ext of ['webm', 'mp3']) {
      const r = await page.request.get(`${BASE}/assets/sounds/${n}.${ext}`);
      assert.strictEqual(r.status(), 200, `${n}.${ext} is served`);
      assert.ok((await r.body()).length < 20000, `${n}.${ext} is small`);
    }
    // 2. "Sobre mí": the toggle is there, on by default, and a choice there gives a tap.
    await tab(page, 'yo');
    await page.locator('[data-a=setSfx][data-v="1"][aria-pressed=true]').waitFor();
    await clean(page, 'Sobre mí with Sonidos');
    await page.locator('[data-a=setBig][data-v="1"]').click();
    assert.ok((await played(page)).some(x => x.startsWith('tap:')), 'a choice asks for a tap: ' + await played(page));
    // 3. Never over the voice: while a phrase is said, every cue is skipped.
    s = await page.evaluate(() => { audio.now = { text: 'I have a cat.', mode: 'both' }; const why = window.YESfx.whyNot('done'); audio.now = null; return why; });
    assert.strictEqual(s, 'voice', 'a cue while the voice plays is skipped');
    // 4. Off: no sound and no vibration; the choice is kept in the profile.
    await page.locator('[data-a=setSfx][data-v="0"]').click();
    await page.locator('[data-a=setSfx][data-v="0"][aria-pressed=true]').waitFor();
    assert.strictEqual((await stored(page)).set.sfx, 0, 'the choice is saved');
    const buzzed = await page.evaluate(() => window.__buzz.length);
    await page.locator('[data-a=setBig][data-v="0"]').click();
    assert.deepStrictEqual((await played(page)).slice(-1), ['tap:off'], 'off: the tap is not played');
    assert.strictEqual(await page.evaluate(() => window.__buzz.length), buzzed, 'off: no vibration either');
    await page.locator('[data-a=setSfx][data-v="1"]').click();
    assert.strictEqual((await stored(page)).set.sfx, 1, 'on again');
    // 5. A class: a phrase said, steps forward and the class finished each ask for their cue, and nothing else does.
    await page.evaluate(() => window.YESfx.played.splice(0));
    await startClass(page, 'pets-1', { gate: { id: 'yes' } });
    const names = (await played(page)).map(x => x.split(':')[0]);
    // A class ends with its stamp (docs/ux-bitacora.md): «Timbrar» asks for the thunk, and the class's «done» follows it.
    for (const n of ['said', 'step', 'stamp', 'done']) assert.ok(names.includes(n), `the class asks for «${n}»: ${names}`);
    assert.ok(names.every(n => ['tap', 'said', 'step', 'stamp', 'done'].includes(n)), 'only those cues in a first class: ' + names);
    assert.ok(names.indexOf('stamp') < names.lastIndexOf('done') && names.filter(n => n === 'done').length === 1, 'the thunk, then the class\'s cue, once: ' + names);
    // 6. WhatsApp's browser: taps make no audio at all.
    const wa = await open(T.browser, { userAgent: WHATSAPP });
    await wa.goto(BASE + '/');
    await wa.getByRole('button', { name: 'Empezar ahora' }).first().click();
    await wa.locator('#obName').waitFor();
    assert.strictEqual(await wa.evaluate(() => !!window.YESfx.state.ctx), false, 'no Web Audio inside WhatsApp');
    await wa.context().close();
  }
};
