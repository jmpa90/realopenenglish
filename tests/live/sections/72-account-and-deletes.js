/* Live check, section 72 (run by tests/live_check.js against the local server, whose sign-in is off: the account's API
   is answered here, as the server answers it): an account on this phone, and the two deletes (tester army, L-2, L-9 and
   L-11).
   Signing in to an account that has classes, on a phone where the learner had others as a guest: the page asks which to
   keep, says how many and from when, and nothing is joined or hidden without a word; the guest's copy goes once the
   account has the choice. A save that does not reach the account is kept on the phone, said so in its words, found
   after a reload and sent when the connection comes back. «Borrar mi cuenta y todos mis datos» and «Borrar mi perfil de
   este teléfono» ask in the page, turn the daily reminder off on the server and on the phone first, leave nothing of
   the learner here, and say so when they cannot. */
'use strict';
const { assert, BASE, clean, errors, has, open, SET } = require('../helpers');

const DAY = '2026-12-08', NOW = '2026-12-09';
const B = (classes, extra) => Object.assign({ v: 2, name: 'Raúl', door: 'cero', about: 'guerra', topics: ['reading', 'pets'], interests: [], ownV: 2, petPick: 1,
  set: Object.assign({}, SET, { pace: 3, g: 'he', snd: 1 }), vals: { reading: { title: 'Fundación', kind: 'science fiction' } }, avatar: { b: '', w: {} }, gates: { pets: 'yes' },
  classes: classes.map(([lesson, date]) => ({ lesson, date, t: 'Una clase', n: 3, values: {} })), ph: {}, log: [], days: 1 }, extra || {});
const json = body => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/walk-army-1';
// The browser's push service, a stand-in (section 28's, with getRegistration): a subscription is on. fail: the phone
// cannot unsubscribe (no connection).
const fakePush = fail => {
  const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/walk-army-1', unsubscribe: () => (fail ? Promise.reject(new Error('offline')) : Promise.resolve(window.__unsubscribed = true)) };
  const reg = { pushManager: { getSubscription: () => Promise.resolve(window.__unsubscribed ? null : sub), subscribe: () => Promise.resolve(sub) } };
  window.Notification = function () {};
  window.Notification.permission = 'granted';
  window.Notification.requestPermission = () => Promise.resolve('granted');
  window.PushManager = window.PushManager || function () {};
  const sw = navigator.serviceWorker || {};
  Object.defineProperty(sw, 'ready', { configurable: true, get: () => Promise.resolve(reg) });
  sw.getRegistration = () => Promise.resolve(reg);
  if (!navigator.serviceWorker) Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: Object.assign(sw, { register: () => Promise.reject(new Error('off')), addEventListener() {} }) });
};
// The account's side, as backend/app.py answers it: the profile kept, each PUT, the delete, the reminder off.
async function server(ctx, profile) {
  const srv = { profile, puts: [], deleted: 0, unsubs: [], failPut: false, failDelete: false, failUnsub: false, gone: false };
  await ctx.addCookies([{ name: 'roe_logged_in', value: '1', url: BASE }]);
  await ctx.route('**/auth/providers', r => r.fulfill(json({ providers: ['google'] })));
  await ctx.route('**/api/me', r => (srv.gone ? r.fulfill({ status: 401, contentType: 'application/json', body: '{"error": "unauthenticated"}' })
    : r.fulfill(json({ account: { id: 'walk-1', display_name: 'Raúl', email: 'raul@example.com' }, profile: srv.profile }))));
  await ctx.route('**/api/profile', r => {
    if (r.request().method() !== 'PUT') return r.fallback();
    if (srv.failPut) return r.abort('internetdisconnected');
    srv.profile = r.request().postDataJSON(); srv.puts.push(srv.profile);
    return r.fulfill({ status: 204 });
  });
  await ctx.route('**/api/me/delete', r => { if (srv.failDelete) return r.abort('internetdisconnected'); srv.deleted++; srv.gone = true; return r.fulfill({ status: 204 }); });
  await ctx.route('**/auth/logout', r => r.fulfill({ status: 204 }));
  await ctx.route('**/api/mail', r => r.fulfill(json({ on: false })));   // email is off until a sending domain exists
  await ctx.route('**/api/push/key', r => r.fulfill(json({ on: true, key: 'BAEC_-8' })));
  await ctx.route('**/api/push/unsubscribe', r => { if (srv.failUnsub) return r.abort('internetdisconnected'); srv.unsubs.push(r.request().postDataJSON()); return r.fulfill({ status: 204 }); });
  return srv;
}
async function page0(T, o) {
  const page = T.page = await open(T.browser);
  const ctx = page.context();
  await ctx.addInitScript(d => { window.YE_NOW = d; }, NOW);
  page.on('dialog', d => { page.__dialogs = (page.__dialogs || 0) + 1; d.dismiss().catch(() => {}); });
  if (o.push) await ctx.addInitScript(fakePush, o.push === 'fail');
  const srv = o.account ? await server(ctx, o.account.profile) : null;
  await page.goto(BASE + '/');
  await page.evaluate(([g, push]) => { localStorage.clear(); if (g) localStorage.setItem('roe-guest-v1', JSON.stringify(g)); if (push) localStorage.setItem('ye-push', JSON.stringify({ at: '19:00', offset: -180, key: 'BAEC_-8' })); }, [o.guest || null, !!o.push]);
  await page.goto(BASE + '/');
  return { page, srv };
}
const keys = page => page.evaluate(() => Object.keys(localStorage).filter(k => /^roe-|^ye-(lesson|setup|push|gid|bitacora)$/.test(k)).sort());
const answer = async (page, yes) => { await page.locator('#askDlg').waitFor(); const t = await page.locator('#askH').innerText(); await page.locator(yes ? '#askYes' : '#askNo').click(); return t; };
const toYo = async page => { await page.locator('#nav [data-a=tab][data-v=yo]').click(); await page.locator('#settings').waitFor(); };

module.exports = {
  k: 72,
  title: 'An account: the choice when the phone has other classes, a save kept on the phone until it reaches the account; the deletes ask in the page and turn the reminder off',
  async run(T) {
    const before = errors.length;
    // ---- Signing in where the phone has other classes (L-9) ----
    let { page, srv } = await page0(T, { guest: B([['reading-1', DAY]]), account: { profile: B([['pets-1', '2026-12-01'], ['pets-2', '2026-12-02']], { sv: 4 }) } });
    await page.locator('#keepCard').waitFor();
    const keep = await clean(page, 'the choice after signing in');
    has(keep, '¿Con qué avance sigues?'); has(keep, 'No se pueden juntar');
    has(keep, '2 clases; la última, el miércoles 2 de diciembre.'); has(keep, 'Una clase; la última, el martes 8 de diciembre.');
    await page.locator('[data-a=keepPick][data-v=phone]').click();
    has(await answer(page, false), '¿Sigues con las de este teléfono?');
    assert.strictEqual(await page.locator('#keepCard').count(), 1, '«No, volver» keeps the choice on the screen');
    await page.locator('[data-a=keepPick][data-v=phone]').click(); await answer(page, true);
    await page.locator('#classCard, #todayPage').first().waitFor();
    await page.waitForTimeout(600);
    assert.deepStrictEqual(srv.profile.classes.map(c => c.lesson), ['reading-1'], 'the account now has the phone\'s classes');
    assert.ok(srv.profile.sv > 4, 'over the account\'s number');
    assert.deepStrictEqual((await keys(page)).filter(k => k.startsWith('roe-')), ['roe-acct-last', 'roe-acct-v1-walk-1'], 'the guest\'s copy went once the account had it');

    // ---- A save that does not reach the account (L-2) ----
    srv.failPut = true;
    await toYo(page);
    await page.locator('[data-a=setWhen][data-v="en la tarde"]').click(); await page.waitForTimeout(800);
    assert.ok(!(srv.profile.when || '').includes('en la tarde'), 'the account did not get it');
    const warn = await page.evaluate(() => { const b = document.querySelector('#saveWarn'); return b && !b.classList.contains('hidden') ? b.innerText : ''; });
    assert.strictEqual(warn, 'Guardado en este teléfono. Falta subirlo a tu cuenta.', 'said in its words');
    /* The page opened again: a second tab stands in for a reload, which in Chromium sends the save that leaves with the
       page past the test's stand-in for the server (to the local server, with no session: it answers 401 and the sign-in
       cookie goes). */
    const again = await page.context().newPage();
    await again.goto(BASE + '/'); await again.locator('#todayPage, #classCard').first().waitFor();
    assert.ok((await again.evaluate(() => YEApp.user.when)).endsWith('|en la tarde'), 'opened again, the phone\'s copy, not the account\'s older one');
    srv.failPut = false;
    await again.evaluate(() => window.dispatchEvent(new Event('online'))); await again.waitForTimeout(800);
    assert.ok((srv.profile.when || '').endsWith('|en la tarde'), 'sent when the connection comes back');
    assert.strictEqual(await again.evaluate(() => document.querySelector('#saveWarn').classList.contains('hidden')), true, 'and the line goes');
    await page.context().close();

    // ---- «Borrar mi cuenta y todos mis datos», with the reminder on (L-11, L-9) ----
    ({ page, srv } = await page0(T, { push: 'ok', account: { profile: B([['reading-1', DAY]], { sv: 2 }) } }));
    await page.locator('#todayPage, #classCard').first().waitFor();
    await toYo(page);
    srv.failDelete = true;
    await page.getByRole('button', { name: 'Borrar mi cuenta y todos mis datos' }).click();
    has(await answer(page, true), '¿Borrar tu cuenta?');
    await page.locator('#acctMsg').waitFor();
    has(await page.locator('#acctMsg').innerText(), 'No pude borrar tu cuenta. Revisa tu conexión y vuelve a intentarlo.');
    assert.ok((await keys(page)).includes('roe-acct-v1-walk-1'), 'nothing deleted on the phone when the account could not be deleted');
    srv.failDelete = false;
    await page.getByRole('button', { name: 'Borrar mi cuenta y todos mis datos' }).click();
    await answer(page, true);
    await page.locator('[data-a=guest]').first().waitFor();
    assert.strictEqual(srv.deleted, 1, 'the account deleted');
    assert.ok(srv.unsubs.some(u => u.endpoint === ENDPOINT), 'the reminder off on the server');
    assert.deepStrictEqual(await keys(page), [], 'nothing of the learner left on the phone, the reminder included');
    assert.ok(!page.__dialogs, 'no window dialog');
    await page.context().close();

    // ---- «Borrar mi perfil de este teléfono», a guest with the reminder on (L-11) ----
    ({ page, srv } = await page0(T, { push: 'fail', guest: B([['reading-1', DAY]]), account: null }));
    await page.context().route('**/api/push/unsubscribe', r => r.abort('internetdisconnected'));
    await page.locator('#todayPage, #classCard').first().waitFor();
    await toYo(page);
    await page.getByRole('button', { name: 'Borrar mi perfil de este teléfono' }).click();
    const t = await page.locator('#askT').innerText();
    has(t, 'y se apaga tu aviso diario');
    await answer(page, true);
    await page.locator('#acctMsg').waitFor();
    has(await page.locator('#acctMsg').innerText(), 'No pude apagar tu aviso diario, así que no borré nada.');
    assert.ok((await keys(page)).includes('roe-guest-v1'), 'nothing deleted while the reminder could not be turned off');
    await page.context().close();
    ({ page, srv } = await page0(T, { push: 'ok', guest: B([['reading-1', DAY]]), account: null }));
    const unsubs = [];
    await page.context().route('**/api/push/unsubscribe', r => { unsubs.push(r.request().postDataJSON()); return r.fulfill({ status: 204 }); });
    await page.locator('#todayPage, #classCard').first().waitFor();
    await toYo(page);
    await page.getByRole('button', { name: 'Borrar mi perfil de este teléfono' }).click();
    await answer(page, true);
    await page.locator('[data-a=guest]').first().waitFor();
    assert.ok(unsubs.some(u => u.endpoint === ENDPOINT), 'the reminder off on the server');
    assert.deepStrictEqual(await keys(page), [], 'nothing of the learner left on the phone');
    // the requests cut on purpose are reported by the browser as failed loads, and the account deleted answers 401
    errors.splice(before, errors.length - before, ...errors.slice(before).filter(e => !/Failed to load resource|ERR_INTERNET_DISCONNECTED|net::ERR_FAILED|Failed to fetch|NetworkError|appears to be offline|Load failed|^401 \S+\/api\/me$/.test(e)));
  }
};
