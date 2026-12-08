# Real Open English

Free, AI-assisted, highly personalised English learning site.

Current state: proof of concept, version 2. One page in plain JavaScript with no build step, working name
"Ya Entendí" (`docs/decisions.md`). It runs the format 2 lessons in `content/`: a three-screen first run that goes
straight into the first class, the lesson player, the optional spoken class with ChatGPT (explained first, two
taps to come back), the daily log, milestones and the learner's own progress.

## Layout

`docs/architecture.md` maps the modules and says which files each kind of agent owns.

- `index.html`, `js/`: the page. `js/logic.js` is everything without the DOM (also run by Node in the tests),
  `js/app/` the screens (one file per screen or feature, `docs/architecture.md`), `js/player.js` the lesson player. `docs/page-v2-notes.md` lists the choices made where
  the plan and the spec were open, the divergences, and what is not verified.
- `tests/`: `node tests/logic.test.js` (in CI); `python3 tests/local_server.py` serves the page, the content and
  the API locally with a simulated Google; `node tests/live_check.js <address>` walks the learner's path in Chromium at phone size (CI: Chromium, WebKit and Firefox as phones, a tablet and a desktop, with axe-core's accessibility rules on every screen, `docs/architecture.md`; `npm ci` in `tests/` installs both), against that
  server or the published site (one file per section in `tests/live/sections/`).
- `tools/validate_content.py`, `tools/content_check/`: the content validator. It reads third-party data kept in
  `tools/content_check/data/` (CMUdict, Copyright (C) 1993-2015 Carnegie Mellon University, BSD-style; and The
  CEFR-J Wordlist Version 1.5, compiled by Yukio Tono, Tokyo University of Foreign Studies, retrieved from
  http://www.cefr-j.org/download.html; licences, terms and sources there).
- `backend/app.py`: login (Google) and profile API, a single Lambda. Tests: `cd backend && python3 -m unittest test_app`.
- `infra/site.yaml`, `infra/deploy.sh`: S3 + CloudFront + Lambda + DynamoDB, deployed with one command.
- `docs/google-login.md`: how to turn on Google sign-in.
- `backend/generator/`, `docs/lesson-generator.md`: the lesson generator, which writes sessions 1–3 of a topic for an
  interest that has none (Claude, validated and reviewed, published under `content/generated/`). Off until the owner
  stores an API key; the doc says how to turn it on and off and what it costs.
- `content/`: version 2 lesson content as static files: lessons, the interest catalogue and table, the ChatGPT
  hand-off templates. `docs/content-plan.md` is the binding plan, `docs/content-spec.md` the design and
  `docs/content-authoring.md` the brief for authors. `python3 tools/validate_content.py` (rules in
  `tools/content_check/`) checks it and runs in
  CI with its tests. The deploy job uploads `content/` and writes `content/index.json`, which tells the page
  which lessons exist; a lesson merged to `main` is live a few minutes later.

## Status (3 Dec 2026)

Two simulated learners walked the site and their 52 findings were worked through (`docs/learner-walk-fixes.md`:
43 fixed, 4 partly, 5 not). This is the version for the first real testers. Not verified by anything but a
real phone and a real ChatGPT account: the voices, the microphone, and whether ChatGPT's page and app take the
hand-off text from the link.

Live at https://d1r7cqnu0knji5.cloudfront.net (stack `realopenenglish-site`, `us-east-2`). Page, API, table and secrets are deployed and answer. Google sign-in is
still off: the two Google parameters in SSM do not exist yet. Until then the site runs in guest mode: the main
button starts without an account and the profile stays in that browser (`localStorage`); the first Google
sign-in moves a guest profile to the account.

Next steps, in order:

1. Turn on Google sign-in (`docs/google-login.md`). Redirect URI:
   `https://d1r7cqnu0knji5.cloudfront.net/auth/google/callback`.
2. Register the domain of the working name "Ya Entendí" (`docs/decisions.md`; the repo name is not the brand).
   Then update `/realopenenglish/public-base-url` and the redirect URI.
3. Later: a ChatGPT plugin so the spoken class runs inside ChatGPT without copy and paste
   (`reports/Competencia para aprender inglés.md` has the background).

Deploying: the stack's ids are repository variables (`vars.*`), not in the repository. The deploy role is read from
the repository secret `DEPLOY_ROLE` when it exists, else from the variable of that name: its ARN carries the AWS
account number, and the logs mask a secret but not a variable (`tools/ci_mask.py` masks the number before each AWS
sign-in). Every push to `main` runs the tests and then deploys the API code, the lesson content and the page
(`.github/workflows/ci.yml`). GitHub authenticates through OIDC as the role `realopenenglish-github-deploy`
(stack `realopenenglish-ci`, `infra/ci.yaml`): no keys are stored anywhere, and the role can only update this
function, write to this bucket and invalidate this distribution. Infrastructure changes (`infra/site.yaml`,
`infra/ci.yaml`) are not applied by CI; they go through the AWS connector (AWS sign-in from claude.ai, valid
12 hours), where binary uploads go to S3 with a presigned URL.

The owner is often on a phone: do the work, keep instructions to him minimal, and talk to him in Spanish.

## How the owner wants this run

- **Coordinator delegates.** The main session plans, briefs and reviews; implementation, research and long reads
  go to subagents, with the model and effort chosen per task. Budget is not a constraint; the coordinator's
  context is. (Owner, 3 Dec 2026.)
- **This is a proof of concept.** Messy, non-modular code and rough edges are accepted for now.
- **Before real development starts, stop and plan**: language and architecture, modules, the CI/CD pipeline,
  the views, behaviour across screen sizes, typography, colours, images and other assets. Nothing of the real
  build starts before that plan is agreed with the owner.
- **Deploys go through CI/CD.** Done with GitHub OIDC.
- **Issues**: testers file issues with the Spanish templates; the coordinator reads and resolves them.

## License

- **Code** (everything not listed below: `js/`, `intro/`, `backend/`, `tools/`, `tests/`, `infra/`, the pages, the
  workflows): MIT, `LICENSE`.
- **Content and documentation** (`content/`, including the lesson text, and `docs/`): CC BY-SA 4.0,
  `LICENSE-CONTENT`.
- **Third-party material keeps its own licence**, with its notice beside it:
  - fonts (Atkinson Hyperlegible Next, Bricolage Grotesque, Lexend, Literata, Fraunces, Instrument Sans,
    Newsreader): SIL OFL 1.1, `assets/fonts/OFL-*.txt` and the preview font folders;
  - icons and design tokens: Lucide (ISC), Fluent Emoji Flat, Phosphor, Tabler, Radix Colors, Open Props (MIT),
    `assets/licences/` and `preview/v3/licences/`;
  - Open Peeps illustrations: CC0, `assets/licences/CC0-Open-Peeps.txt`;
  - CMU Pronouncing Dictionary subset: BSD-style, `tools/content_check/data/LICENSE-cmudict.txt`;
  - CEFR-J Wordlist 1.5 (Tono Lab, TUFS): used under its terms with the required citation,
    `tools/content_check/data/TERMS-cefrj.txt`;
  - Kokoro-82M (lesson audio, not committed): Apache-2.0, `tools/audio/LICENSE-Kokoro-82M.txt`.
