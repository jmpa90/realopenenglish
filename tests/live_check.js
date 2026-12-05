/* The browser test: a walk through the page at phone size (375×812), against the local server before a push
   and against the published site after a deploy:
     python3 tests/local_server.py --no-google &   node tests/live_check.js http://localhost:8765
     node tests/live_check.js https://d1r7cqnu0knji5.cloudfront.net
   The landing with the intro animation; the real first run of two learners (four screens at most before the first
   English phrase, what they wrote read back in one tap, the sound checked where the first phrase plays, the
   phone's back button and a reload at several points, the spoken class explained, "seguir solo aquí", the two-tap
   return, the animal after the class); sessions in sequence with the hand-off text and the tutor's summary, a
   checkpoint, the pets gate with each of its four answers, the learner's own gender, the generic topic, the
   two-tap log, the moments, the animal and its keepsakes, a version-1 profile and the design preview. Account
   mode is not covered: sign-in is off on the published site. Fails on any console error or failed request, on a
   slash form ("cansado/a"), a "pronto"/"adelantar", an unfilled slot or a score ("2 de 3 frases") on a screen,
   and on a screen wider than the phone. Speech is a stand-in. Needs Playwright (NODE_PATH may have to point at
   it). SHOTS=dir saves pictures. ONLY=3,5 runs only those sections. EDGE404=0 skips the CloudFront 404 check.
   This file is the runner: the helpers are tests/live/helpers.js and each section is one file of
   tests/live/sections/ (NN-name.js, exporting {k, title, run}), run in the order of k. A new section is a new file. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium, errors, ONLY, open } = require('./live/helpers');

const DIR = path.join(__dirname, 'live', 'sections');
const SECTIONS = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).map(f => require(path.join(DIR, f))).sort((a, b) => a.k - b.k);
// What the sections share: the browser, the page open now, and a profile kept from section 9 for section 18.
const T = { browser: null, page: null, beforeCp: null };

(async () => {
  T.browser = await chromium.launch();
  for (const s of SECTIONS) {
    if (ONLY.length && !ONLY.includes(s.k)) continue;
    T.page = await open(T.browser);
    await s.run(T);
    await T.page.context().close();
    console.log(`[${s.k}] ${s.title}: ok`);
  }

  await T.browser.close();
  assert.deepStrictEqual(errors, [], 'console or network errors');
  console.log('\nLIVE CHECK OK: no console errors, no failed requests');
})().catch(async e => { console.error(errors.join('\n')); try { console.error('VIEW: ' + (await T.page.locator('#view').innerText()).slice(0, 600)); } catch (x) {} console.error(e); process.exit(1); });
