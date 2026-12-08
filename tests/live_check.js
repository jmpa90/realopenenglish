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
   and on a screen wider than the phone. Speech is a stand-in. axe-core checks every different screen and
   a serious or critical violation fails the walk (AXE=0 turns it off). Needs Playwright and axe-core: "npm ci"
   in tests/ (or NODE_PATH pointing at them). ENGINE=chromium|webkit|firefox and DEVICE=phone|iphone|pixel|ipad|desktop choose the browser and the
   device it stands for (CI runs six pairs, see .github/workflows/ci.yml). SHOTS=dir saves pictures. ONLY=3,5 runs only those sections. EDGE404=0 skips the CloudFront 404 check.
   The page's day and hour are the walk's, not the runner's clock: WALK_DAY=2026-12-08 and WALK_HOUR=22 by default (helpers.js).
   This file is the runner: the helpers are tests/live/helpers.js and each section is one file of
   tests/live/sections/ (NN-name.js, exporting {k, title, run}), run in the order of k. A new section is a new file. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { a11yFound, a11ySeen, DEVICE, ENGINE, engine, errors, ONLY, open } = require('./live/helpers');

const DIR = path.join(__dirname, 'live', 'sections');
const SECTIONS = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).map(f => require(path.join(DIR, f))).sort((a, b) => a.k - b.k);
// What the sections share: the browser, the page open now, and a profile kept from section 9 for section 18.
const T = { browser: null, page: null, beforeCp: null };

(async () => {
  T.browser = await engine.launch();
  console.log(`${ENGINE} ${T.browser.version()}, ${DEVICE}`);
  // A section that fails does not stop the walk: every engine's failures are read from one run.
  const failed = [];
  for (const s of SECTIONS) {
    if (ONLY.length && !ONLY.includes(s.k)) continue;
    T.page = await open(T.browser);
    try {
      await s.run(T);
      console.log(`[${s.k}] ${s.title}: ok`);
    } catch (e) {
      failed.push(s.k);
      console.log(`[${s.k}] ${s.title}: FAILED`);
      try { console.error('VIEW: ' + (await T.page.locator('#view').innerText({ timeout: 2000 })).slice(0, 600)); } catch (x) {}
      console.error(e);
    }
    await T.page.context().close().catch(() => {});
  }

  await T.browser.close();
  assert.deepStrictEqual(failed, [], 'sections that failed');
  assert.deepStrictEqual(errors, [], 'console or network errors');
  console.log(`axe-core: ${a11ySeen.size} different screens checked`);
  if (a11yFound.length) console.error(a11yFound.join('\n'));
  assert.strictEqual(a11yFound.length, 0, 'serious or critical accessibility violations (axe-core)');
  console.log('\nLIVE CHECK OK: no console errors, no failed requests, no serious accessibility violation');
})().catch(e => { console.error(errors.join('\n')); console.error(e); process.exit(1); });
