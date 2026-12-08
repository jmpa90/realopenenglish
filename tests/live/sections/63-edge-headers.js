/* Live check, section 63 (run by tests/live_check.js): the security headers CloudFront adds (infra/site.yaml, read by
   tests/local_server.py; docs/security-headers.md) are on every kind of answer, and what the page does that a
   Content-Security-Policy could stop still works under them: the head's own script (js/noindex.js), a link to ChatGPT
   or YouTube in a new tab and a navigation away, and the Google sign-in's redirects (when the server has sign-in on).
   Every other section runs under the same policy, and any violation anywhere fails the walk (helpers.js, open). Strict
   against a local server; against another address it says what is missing (the stack update applies the headers). */
'use strict';
const { assert, BASE, btn, has, open } = require('../helpers');

const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE);

module.exports = {
  k: 63,
  title: 'the edge\'s security headers on every kind of answer, and the head\'s script, links and sign-in under its policy',
  async run(T) {
    let page = T.page;
    const ctx = page.context();
    // 1. The headers, by the behaviour each path falls in.
    const missing = [];
    for (const [path, want] of [
      ['/', { csp: ["default-src 'self'", "script-src 'self';", "frame-ancestors 'none'", "object-src 'none'"] }],
      ['/privacidad.html', { csp: ["frame-ancestors 'none'"] }], ['/temas/futbol/', { csp: ["script-src 'self';"] }],
      ['/js/app/state.js', {}], ['/sw.js', {}], ['/manifest.webmanifest', {}], ['/no-existe', {}],
      ['/preview/design/', { csp: ["script-src 'self' 'unsafe-inline'"] }],
      ['/api/push/key', { csp: ["default-src 'none'"] }], ['/auth/providers', { csp: ["default-src 'none'"] }]]) {
      const r = await page.request.get(BASE + path, { maxRedirects: 0 });
      const h = r.headers(), csp = h['content-security-policy'] || '';
      const lacks = [];
      if (h['x-content-type-options'] !== 'nosniff') lacks.push('nosniff');
      if (h['x-frame-options'] !== 'DENY') lacks.push('x-frame-options DENY');
      if (!/^max-age=\d{7,}/.test(h['strict-transport-security'] || '')) lacks.push('HSTS');
      if (!h['referrer-policy']) lacks.push('referrer-policy');
      if (!csp) lacks.push('content-security-policy');
      for (const part of want.csp || []) if (csp && !csp.includes(part)) lacks.push(`CSP «${part}»`);
      if (/script-src[^;]*'unsafe-eval'/.test(csp)) lacks.push("no 'unsafe-eval'");
      if (path !== '/preview/design/' && /script-src[^;]*'unsafe-inline'/.test(csp)) lacks.push("no 'unsafe-inline' scripts");
      if (lacks.length) missing.push(`${path}: ${lacks.join(', ')}`);
    }
    if (!LOCAL) { console.log(`    ${BASE} has not the stack update's headers yet: ${missing.join(' | ') || 'none missing'}`); return; }
    assert.deepStrictEqual(missing, [], 'security headers');
    // The owner's dashboard keeps its own, stricter policy (the API's has Override false).
    const dash = await page.request.get(BASE + '/api/admin/metrics', { maxRedirects: 0 });
    if (dash.status() === 200) has(dash.headers()['content-security-policy'], "form-action 'none'");

    // 2. The head's script (js/noindex.js, an inline script until 8 Dec 2026): the owner's sample-week link is kept
    // out of search engines, and a page without it is not.
    await page.goto(BASE + '/?semana=3&tema=soccer');
    assert.strictEqual(await page.locator('meta[name=robots][content=noindex]').count(), 1, 'js/noindex.js ran');
    await page.goto(BASE + '/');
    assert.strictEqual(await page.locator('meta[name=robots]').count(), 0, 'the page itself is indexed');

    // 3. Links to other sites, as the page makes them (target=_blank, rel=noopener), and a navigation away: CSP does not
    // limit navigations. The other sites are answered here; nothing leaves the machine.
    for (const host of ['https://chatgpt.com/**', 'https://www.youtube.com/**', 'https://accounts.google.com/**'])
      await ctx.route(host, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>away</title><p>away</p>' }));
    await page.goto(BASE + '/');
    // The landing drawn first, and the link pinned where the click goes: a link added to the end of the page while the
    // landing was still being drawn moved under the click, which landed on the page itself (Firefox on CI, run
    // 47986470983; it happens on 1c99a7f too when the landing comes 0.3 s late).
    await page.locator('#view [data-a=guest]').first().waitFor();
    for (const href of ['https://chatgpt.com/?q=' + encodeURIComponent('Hola, soy Ana. Practiquemos inglés.'), 'https://www.youtube.com/results?search_query=formula%201']) {
      await page.evaluate(h => { const a = document.createElement('a'); a.href = h; a.target = '_blank'; a.rel = 'noopener'; a.id = 'away'; a.textContent = 'away';
        a.style.cssText = 'position: fixed; top: 0; left: 0; z-index: 2147483647; padding: 1rem; background: #fff'; document.body.append(a); }, href);
      const [tab] = await Promise.all([ctx.waitForEvent('page'), page.locator('#away').click()]);
      await tab.waitForLoadState();
      assert.strictEqual(tab.url(), href, 'the link opened');
      await tab.close();
      await page.evaluate(() => document.getElementById('away').remove());
    }
    await page.evaluate(() => { location.href = 'https://accounts.google.com/o/oauth2/v2/auth?x=1'; });
    await page.waitForURL(/accounts\.google\.com/);

    // 4. Google sign-in, when this server has it on (tests/local_server.py without --no-google): its redirects land
    // back on the page, signed in.
    page = T.page = await open(T.browser);
    const providers = await (await page.request.get(BASE + '/auth/providers')).json();
    if (!(providers.providers || []).includes('google')) { console.log('    sign-in is off on this server: its redirects were not walked'); return; }
    await page.goto(BASE + '/');
    await btn(page, 'Continuar con Google');
    await page.waitForURL(u => new URL(u).pathname === '/');
    await page.waitForFunction(() => document.cookie.includes('roe_logged_in=1'));
    const me = await page.request.get(BASE + '/api/me');
    assert.strictEqual(me.status(), 200, 'signed in after the redirects');
  }
};
