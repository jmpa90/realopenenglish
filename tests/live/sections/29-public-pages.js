/* Live check, section 29 (run by tests/live_check.js): the public pages of tools/site/build.js. */
'use strict';
const { a11y, assert, BASE, btn, clean, snap, view } = require('../helpers');

module.exports = {
  k: 29,
  title: 'the public pages (topics, blog, sitemap): they fit the screen, pass the accessibility rules, play a phrase, and a topic\'s button starts the first run with that topic',
  async run(T) {
    const page = T.page;
    const blog = await (await page.request.get(BASE + '/sitemap.xml')).text();
    const article = (/<loc>[^<]*(\/blog\/[a-z0-9-]+\/)<\/loc>/.exec(blog) || [])[1];
    assert.ok(article && blog.includes('/temas/futbol/'), 'the sitemap lists the topic pages and the articles');
    const robots = await (await page.request.get(BASE + '/robots.txt')).text();
    assert.ok(/Sitemap: https?:\/\/\S+\/sitemap\.xml/.test(robots) && robots.includes('Disallow: /*?semana='), 'robots.txt names the sitemap and keeps the owner\'s links out');
    for (const path of ['/temas/', '/temas/futbol/', '/blog/', article]) {
      await page.goto(BASE + path);
      assert.strictEqual(await page.locator('h1').count(), 1, path + ' has one h1');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ' fits the screen');
      const head = await page.evaluate(() => ({
        canonical: (document.querySelector('link[rel=canonical]') || {}).href || '',
        image: (document.querySelector('meta[property="og:image"]') || {}).content || '',
        ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)['@type'])
      }));
      assert.ok(head.canonical.endsWith(path) && /\/assets\/og\/[a-z0-9-]+\.png$/.test(head.image), path + ': canonical address and sharing picture');
      assert.ok(head.ld.includes('BreadcrumbList'), path + ': structured data ' + head.ld);
      await a11y(page, path);
      await snap(page, 'public' + path.replace(/\//g, '-'));
    }
    // A topic page: three real phrases, each with a listen button that plays (the phone's voice is the walk's stand-in).
    await page.goto(BASE + '/temas/futbol/');
    const play = page.locator('button.play');
    assert.strictEqual(await play.count(), 3, 'three phrases with a listen button');
    await play.first().waitFor({ state: 'visible' });
    await play.first().click();
    assert.ok(await page.evaluate(() => /"@type":"Course"/.test(document.head.innerHTML)), 'the topic page describes its course');
    // Its one main button opens the app in a first run with soccer chosen; "cuéntame de ti" may stay empty.
    assert.strictEqual(await page.locator('a.btn-primary').count(), 1, 'one main button');
    await page.locator('a.btn-primary').click();
    await page.locator('#obName').waitFor();
    assert.strictEqual(new URL(page.url()).search, '', 'the address is back to the page itself');
    await page.fill('#obName', 'Rosa'); await btn(page, 'Continuar');
    assert.ok((await view(page)).includes('Fútbol'), 'the topic is named on "cuéntame de ti"');
    await clean(page, 'about, from a topic page');
    await btn(page, 'Continuar');
    const t = await clean(page, 'topics, from a topic page');
    assert.ok(t.includes('Tus clases van a tratar de') && t.includes('Fútbol'), 'soccer is chosen: ' + t.slice(0, 200));
  }
};
