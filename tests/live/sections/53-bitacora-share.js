/* Live check, section 53 (run by tests/live_check.js): sharing a page of «Mi bitácora» as a picture (docs/ux-bitacora.md,
   phase 4). The picture is drawn in the phone, a 1080 × 1350 PNG with the learner's name, the stamp and the line, and
   made when the sheet opens, so «Enviar la imagen» calls the share sheet inside the tap. Where a phone can share files
   (Web Share), «Enviar la imagen» sends it; where it cannot, «Guardar la imagen» keeps it, and inside an app's browser
   a line says how to keep it. Nothing is uploaded. Every engine of the walk draws it. */
'use strict';
const { assert, clean, has, open, seed, SET, snap, tab, targets } = require('../helpers');
const L = require('../../../js/logic.js');

const WA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/24.20.79';
const title = n => require(`../../../content/lessons/pets-${n}.json`).title_es;
// A (docs/ux-two-learners.md, a neutral persona): two classes, the second today.
function profileA(t0) {
  const d = n => L.addDays(t0, n), ph = {};
  [[1, -1], [2, 0]].forEach(([k, n]) => { for (const p of ['p1', 'p2', 'p3']) ph[`pets-${k}.${p}`] = [d(n), 1, d(n + 1), 0]; });
  return { v: 2, name: 'Ana', door: 'otra-vez', about: 'tengo una gata que se llama Mishi', topics: ['pets'], interests: [], own: [{ t: 'pets', w: 'gatos' }], ownV: 1,
    set: Object.assign({}, SET, { g: 'she', pace: 3, snd: 1 }), gates: { pets: 'yes' }, avatar: { b: '', w: {} },
    vals: { pets: { animal: 'cats', pet: 'a female cat', petname: 'Mishi', 'pron:petname': 'she', dont: 'buy', life: 'fun' } },
    classes: [{ lesson: 'pets-1', date: d(-1), t: title(1), n: 3, values: {}, solo: 1 }, { lesson: 'pets-2', date: t0, t: title(2), n: 3, values: {}, solo: 1 }],
    ph, ms: {}, log: [{ d: t0, w: 'lesson' }] };
}
// The PNG the sheet shows: its size and kind, read from the picture itself.
const picture = page => page.evaluate(async () => {
  const img = document.getElementById('shareImg');
  if (img.decode) await img.decode().catch(() => {});
  const b = await (await fetch(img.src)).blob(), head = new Uint8Array(await b.slice(0, 8).arrayBuffer());
  return { w: img.naturalWidth, h: img.naturalHeight, bytes: b.size, type: b.type, png: head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47, alt: img.alt };
});
// The sheet on the screen: inside it, nothing wider, every control at least 44 px high.
async function fits(page, where) {
  const r = await page.evaluate(() => {
    const d = document.getElementById('shareDlg'), x = d.getBoundingClientRect();
    return { left: x.left, right: x.right, vw: innerWidth, wide: d.scrollWidth - d.clientWidth,
      small: [...d.querySelectorAll('button, a.btn')].filter(e => e.offsetParent).map(e => [Math.round(e.getBoundingClientRect().height), e.innerText.trim()]).filter(e => e[0] < 44) };
  });
  assert.ok(r.left >= 0 && r.right <= r.vw + 0.5 && r.wide <= 0, `${where}: the sheet is off the screen ${JSON.stringify(r)}`);
  assert.deepStrictEqual(r.small, [], `${where}: tap targets under 44 px`);
}

module.exports = {
  k: 53,
  title: '«Mi bitácora»: a page shared as a picture, drawn in the phone, sent with the share sheet or kept, never uploaded',
  async run(T) {
    const { browser } = T;
    let page = T.page;
    const t0 = L.dayStr(new Date());
    // 1. Today's page after a class: «Compartir esta página» opens the sheet with the picture.
    await page.context().addInitScript(() => {   // a phone that can share files: what it is asked to share is kept
      window.__shared = [];
      navigator.canShare = d => !!(d && d.files && d.files.length);
      navigator.share = d => { window.__shared.push({ n: d.files.length, type: d.files[0].type, name: d.files[0].name, size: d.files[0].size, text: d.text }); return Promise.resolve(); };
    });
    const uploads = [];
    page.on('request', r => { const b = r.postDataBuffer(); if (b && (b.length > 8000 || /image\//.test(r.headers()['content-type'] || ''))) uploads.push(r.method() + ' ' + r.url() + ' ' + b.length); });
    await seed(page, profileA(t0));
    const btnTxt = await page.locator('#todayPage [data-a=share]').innerText();
    has(btnTxt, 'Compartir esta página');
    await page.locator('#todayPage [data-a=share]').click();
    await page.locator('#shareImg[src]').waitFor();
    const p1 = await picture(page);
    assert.deepStrictEqual([p1.w, p1.h, p1.type, p1.png], [1080, 1350, 'image/png', true], JSON.stringify(p1));
    assert.ok(p1.bytes > 20000, 'a real picture: ' + p1.bytes);
    has(p1.alt, 'La página del '); has(p1.alt, 'con su estampilla');
    const sheet = await page.locator('#shareDlg').innerText();
    has(sheet, 'Compartir esta página'); has(sheet, 'La imagen lleva tu nombre y tus frases.'); has(sheet, 'La imagen está lista.');
    assert.ok(await page.locator('#shareGo').isVisible(), '«Enviar la imagen» where files can be shared');
    await clean(page, 'the share sheet'); await targets(page, 'the page under the share sheet'); await fits(page, 'the share sheet');
    await snap(page, 'bitacora-share');
    await page.locator('#shareGo').click();
    await page.waitForFunction(() => window.__shared.length === 1);
    const sent = await page.evaluate(() => window.__shared[0]);
    assert.deepStrictEqual([sent.n, sent.type, /^mi-bitacora-\d{4}-\d\d-\d\d\.png$/.test(sent.name), sent.size === p1.bytes], [1, 'image/png', true, true], JSON.stringify(sent));
    has(sent.text, 'Mira mi bitácora de inglés: ya puedo decir "');
    has(await page.locator('#shareHint').innerText(), 'Listo.');
    // closing gives the focus back to the button that opened it
    await page.locator('#shareClose').click();
    assert.ok(!(await page.locator('#shareDlg').isVisible()), 'the sheet closes');
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.dataset.a), 'share');
    // 2. The week: «Compartir esta semana», with its stamps; Escape closes it.
    await tab(page, 'avance');
    await page.locator('#weekShare').click();
    await page.locator('#shareImg[src]').waitFor();
    const p2 = await picture(page);
    assert.deepStrictEqual([p2.w, p2.h, p2.png], [1080, 1350, true]); has(p2.alt, 'La semana 1 de tu bitácora');
    has(await page.locator('#shareH').innerText(), 'Compartir esta semana');
    await page.keyboard.press('Escape');
    assert.ok(!(await page.locator('#shareDlg').isVisible()), 'Escape closes the sheet');
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'weekShare');
    // 3. A day's page shares its own day.
    await page.locator('.wrow .tbtn').first().click();
    await page.locator('#view .page [data-a=share]').click();
    await page.locator('#shareImg[src]').waitFor();
    has((await picture(page)).alt, `La página del ${require('../../../js/bitacora.js').longDay(L.addDays(t0, -1))}`);
    await page.keyboard.press('Escape');
    assert.deepStrictEqual(uploads, [], 'nothing is uploaded');
    // 4. Inside WhatsApp's browser, where files cannot be shared: «Guardar la imagen» keeps the PNG, and a line says how.
    await page.context().close(); page = T.page = await open(browser, { userAgent: WA });
    await page.context().addInitScript(() => { try { delete Navigator.prototype.canShare; delete Navigator.prototype.share; } catch (e) {} navigator.canShare = undefined; navigator.share = undefined; });
    await seed(page, profileA(t0));
    await page.locator('#todayPage [data-a=share]').click();
    await page.locator('#shareImg[src]').waitFor();
    assert.ok(await page.locator('#shareGo').isHidden(), 'no «Enviar» where files cannot be shared');
    const save = page.locator('#shareSave');
    assert.ok(await save.isVisible(), '«Guardar la imagen»');
    assert.ok(/^mi-bitacora-\d{4}-\d\d-\d\d\.png$/.test(await save.getAttribute('download')) && /^blob:/.test(await save.getAttribute('href')), 'a download of the PNG made in the phone');
    has(await page.locator('#shareHint').innerText(), 'mantén el dedo sobre la imagen y elige «Guardar en Fotos»');
    await clean(page, 'the share sheet inside WhatsApp'); await fits(page, 'the share sheet inside WhatsApp');
    // 5. The smallest iPhone with the largest text: the sheet fits.
    await page.context().close(); page = T.page = await open(browser, { width: 375, height: 667, font: 200 });
    await seed(page, profileA(t0));
    await page.locator('#todayPage [data-a=share]').click();
    await page.locator('#shareImg[src]').waitFor();
    await clean(page, 'the share sheet at 375×667, 200 %'); await fits(page, 'the share sheet at 375×667, 200 %');
  }
};
