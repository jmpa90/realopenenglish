/* Live check, section 62 (run by tests/live_check.js): a topic's name and emoji are text wherever the page shows them
   (tester sec, S-1). A generated topic's come from a model fed by a stranger's words: one whose name or emoji is not
   plain text is not taken from the generated catalogue at all. And every label escapes what it shows: checked here
   with markup put into the shipped catalogue and interest table as this section serves them (no file is changed). */
'use strict';
const { assert, BASE, btn, clean, firstRun, has, startClass, tab, view } = require('../helpers');

const MARK = n => `<img src=x onerror=X(${n})>`;
const GEN = (id, name_es, emoji) => ({ id, kind: 'hobby', name_es, emoji, sessions: 3, search_en: ['x'], keywords: ['zz ' + id],
  generated: true, path: `content/generated/${id}/`, lessons: [1, 2, 3], added: '2026-12-08' });

module.exports = {
  k: 62,
  title: 'names and emoji are text: a generated topic with markup is skipped; every label escapes what it shows',
  async run(T) {
    const page = T.page, ctx = page.context();
    await ctx.addInitScript(() => { window.__hits = []; window.X = n => window.__hits.push(n); });
    await ctx.route('**/content/generated/catalogue.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ format: 2,
      topics: [GEN('gen-zz-name', 'Apicultura' + MARK(1), '🐝'), GEN('gen-zz-emoji', 'Ajedrez', '♟️' + MARK(2)), GEN('gen-zz-ok', 'Cetrería', '🦅')] }) }));
    const served = async (r, change) => { const res = await r.fetch(); const j = await res.json(); change(j); return r.fulfill({ response: res, body: JSON.stringify(j) }); };
    // The emoji's markup only after the first run: its chips name the topic in an aria-label, and axe reads text put
    // into the emoji's hidden span as a name mismatch (an emoji field is never text: the validator refuses it).
    let emoji = '';
    await ctx.route('**/content/catalogue.json', r => served(r, j => { const f = j.topics.find(t => t.id === 'formula1'); f.name_es += MARK(3); f.emoji += emoji; }));
    await ctx.route('**/content/interests.json', r => served(r, j => { j.rows.find(x => x.id === 'cats').name_es += MARK(5); }));
    const none = async where => {
      const got = await page.evaluate(() => ({ hits: window.__hits.slice(), imgs: document.querySelectorAll('img[src="x"]').length }));
      assert.deepStrictEqual(got, { hits: [], imgs: 0 }, where + ': markup ran');
    };

    await firstRun(page, { name: 'Ana', pick: ['formula1', 'pets'], g: 'Como a ella' });
    const gen = await page.evaluate(() => YEApp.C.cat.topics.filter(t => t.generated).map(t => t.id));
    assert.deepStrictEqual(gen, ['gen-zz-ok'], 'a generated topic whose name or emoji is not plain text is not taken');
    emoji = MARK(4);
    await page.goto(BASE + '/');
    await page.locator('#classCard').waitFor();
    const home = await page.locator('#view').innerText();
    has(home, 'Fórmula 1' + MARK(3)); has(home, MARK(4));
    await clean(page, 'home with markup in a name and an emoji');
    await none('home, the class card');
    await tab(page, 'yo');
    has(await view(page), 'Fórmula 1' + MARK(3));
    await none('Sobre mí');
    await btn(page, 'Cambiar mis temas');
    const chips = await page.locator('#view').innerText();
    has(chips, 'Fórmula 1' + MARK(3));
    await clean(page, 'Mis temas with markup in a name');
    await none('Mis temas');
    // The pets question sends her to the animals she likes, by the row's name: said as text.
    const r = await startClass(page, 'pets-1', { gate: { id: 'no', row: 'cats' }, plays: 'my-interest-1' });
    has(r.intro, 'Entonces tus clases van a hablar de lo que te gusta: los gatos' + MARK(5) + '.');
    await none('the class after the pets question');
  }
};
