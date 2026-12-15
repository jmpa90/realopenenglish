# Architecture: the map, and who owns which file

One page so that several agents can work at once without editing the same file. No file is over about 500 lines
except `js/logic.js` and `js/player.js` (under 800; see the end).

## The page (no build step)

`index.html` carries the landing as plain HTML for its first paint, and `js/shell.js` in its head says who must not see it (`docs/landing-first-paint.md`; the landing is changed in `js/app/landing.js`, then `node tests/shell.test.js --write`). It then loads, deferred and in this order: `js/logic.js` (everything without the DOM, `window.YE`, also `require`d by
Node in `tests/logic.test.js`), `js/review.js` (the review of the learner's own phrases over twelve weeks and the
size of the profile, `window.YER`, `tests/review.test.js`), `js/own.js` (where a learner's own words go: it adds its
functions to `window.YE`, and Node `require`s it in place of `js/logic.js`), `js/audiokey.js` (the name of a phrase's
audio file, shared with `tools/audio/`), `js/pwa-logic.js` (the installable app without the DOM, `window.YEPWA`,
`tests/pwa.test.js`), `js/metrics.js` (the anonymous usage beacon, `window.YEM`,
`tests/metrics.test.js`, `docs/metrics.md`), `js/bitacora.js` («Mi bitácora» without the DOM: the stamps read from
the profile, `window.YEB`, `tests/bitacora.test.js`, `docs/ux-bitacora.md`), `js/chat.js` («Arma la conversación» without the DOM: the conversation a class builds from its own lesson, `window.YEChat`, `tests/chat.test.js`), the 29 files of `js/app/` (the screens), `js/player.js` (the lesson
player) and `js/player-end.js` (the last screens of a class and the recordings; it boots the page). `intro/` is fetched by the landing only. CI uploads `js/` recursively with `no-cache`, as before. `sw.js` (the service worker) and `manifest.webmanifest` sit at the root,
the icons in `assets/icons/` (`docs/pwa.md`).

The files of `js/app/` are **classic scripts that share one scope**: a top-level `const`, `let` or `function`
of one file is seen by the files after it (that is how the old single closure was cut without changing a line).
Rules: a top-level name is declared once across all of `js/app/` (CI reads the folder as one module and fails on
a second declaration, which in the browser would stop a file or silently replace a function); top-level code may only use names of earlier files (functions are called later, so they may
use any); `boot.js` is last and publishes `window.YEApp` for `js/player.js`.

| File | What | File | What |
|---|---|---|---|
| `state.js` | sample-week link, keys, helpers, learner, `C`, `ui`, `A`, `I`, `views` | `gate.js` | a topic's question before its first lesson |
| `storage.js` | guest storage, profile API, `save`; an account's copy on the phone and its sends; the same learner in two tabs; a screen drawn on another day | `milestones.js` | moments |
| `content.js` | content files, lessons for this learner, Tu repaso / Tu minuto | `home.js` | "Hoy" |
| `speech.js` | voices, listening, copy | `progress.js` | "Mis frases" |
| `render.js` | `render`, `go`, focus, click dispatch and the second tap that does nothing, questions asked in the page, back button | `profile.js` | "Sobre mí" |
| `landing.js` | landing and intro | `generated.js` | topics written for an interest; where the learner's own words went |
| `setup.js` | first run | `sample.js` | the owner's sample week |
| `classes.js` | classes done, references, what the tutor said | `boot.js` | entering, boot, `window.YEApp` |
| `animal.js` | the animal and its keepsakes | `handoff.js` | the conversation with ChatGPT (`docs/chatgpt-class.md`) |
| `notice.js` | "Fíjate": a tip and a sound shown in the learner's phrase (plain data and markup; `tests/notice.test.js`) | `audio.js` | the lesson audio as files (Kokoro, `tools/audio/README.md`), fetched ahead; the words that light up while a phrase plays |
| `hear.js` | "Escucha a alguien": two voices, then one tap (`window.YEHear`, shown by the player); `chat.js`: «Arma la conversación», a chat with Tomás in two voices (`window.YEConv`, shown by the player; `docs/ux-lesson-player.md`) | `mail.js` | "Correos" in «Sobre mí» and the weekly email's phrases (`docs/email.md`; shown only while email is on) |
| `pwa.js` | the installable app: service worker, install card, daily reminder, offline (`docs/pwa.md`) | `sounds.js` | the sound effects and haptics, never over the voice (`tools/sounds/README.md`; `tests/sounds.test.js`) |
| `stamps.js` | a stamp from its file in `img/stamps/` (`content/stamps.json`), the name in type over a category's, the postmark (`docs/ux-bitacora.md`) | `bitacora.js` | today's page (home's top) and the stamp ritual at the end of a class |
| `album.js` | «Mi bitácora», the tab that was «Mi avance»: the week, the album, a day's page | | |
| `share.js` | a page of «Mi bitácora» shared as a picture: drawn on a canvas in the phone, the share sheet or a download | | |

A new screen is a new file of `js/app/` plus one `<script>` line in `index.html` before `boot.js` (and its name in
`window.YEApp` if the player needs it). A new top-level folder (not under `js/`, `content/`, `assets/`) also needs
the upload step of `.github/workflows/ci.yml` and the allow-list of `tests/local_server.py`.

## Backend modules

`backend/app.py` routes; `interest.py` (shared with the worker), `metrics.py` (the beacon `/api/e` and the daily
counters) and `dashboard.py` (the owner's page `/api/admin/metrics`) are small modules beside it; CI and
`infra/deploy.sh` zip each one by name. Usage metrics: `docs/metrics.md`.

## The public pages (search and sharing)

`tools/site/build.js` (Node, no dependencies) writes static pages into `site/` (not committed): one landing page
per catalogue topic (`/temas/<slug>/`), `/temas/`, the blog (`/blog/`, `/blog/<slug>/`), `sitemap.xml` and
`robots.txt`. Words live in `tools/site/topics.json` and `tools/site/articles/NN-slug.html` (a JSON head, then the
body; a line `[[lesson/phrase slot=value]]` becomes a real lesson phrase filled by `js/logic.js`, with its audio key).
`tools/site/layout.js` is the frame (inline CSS, search and sharing tags, JSON-LD); `js/pages.js` plays a phrase
from the lesson audio or the phone's voice. The site's address is one value, `base` in `tools/site/config.json`
(`--rebase` rewrites the canonical addresses of `index.html`, `privacidad.html`, `terminos.html`). Sharing pictures
are drawn by `tools/site/og.js` (Playwright) into `assets/og/` and committed. CI checks the pages (`--check`), the
local server builds them on start, the walk's section 29 covers them, and the deploy job stores each page under its
own address. A topic page's button opens `/?empezar=<topic>`: the first run starts with that topic chosen
(`js/app/setup.js`).

## Content

`content/lessons/<topic>-<session>.json`, one file per lesson; `content/lexicon/<name>.json`, one per author;
`catalogue.json`, `interests.json`, `handoff.json`, `say-lexicon.json` are shared. `content/index.json` is
generated (deploy job and local server), never committed. `content/generated/` belongs to the lesson generator.
How to add a unit or a topic without touching shared files: `docs/content-authoring.md`, section 13.

## The validator

`tools/validate_content.py` is the command line and the public module (`import validate_content` keeps every
name; `ROOT`/`CONTENT` repoint it). The rules are the package `tools/content_check/`: `limits` (limits, base
grammar tables), `registry` (the lists below), `say`, `spanish`, `english`, `catalogue`, `handoff` (reference
algorithms), `context`, `checkpoint`, `generated`, `topic`, `output`, `cli`, and two folders that grow by files:

- `units/unitNN.py`: one per unit of the course, `registry.unit(...)` for its grammar rows and `@needs` for what
  its sessions must contain. Adding unit N is adding `unitNN.py`; `WRITTEN_UNTIL` follows.
- `lesson/<family>.py`: one per rule family of a lesson file (`gender`, `slots`, `phrases`, `sessions`, `words`,
  `tip_sound`, `hunt`, `exercises`, `notice`, `dialogue`, `review`, `generated_topic`, `level`, `third_s`, `listen`, `sense`), each a `@lesson_rule(order)`
  function on the shared `LessonState` (`lesson/state.py`), run in order by `check_lesson`.

**Rules that read vendored data** (most only warn: `Report.warn`, printed as `WARNING`, never a failure) use
`tools/content_check/data/` (sources, pinned commits and licences in its `README.md`; `build.py` rebuilds it;
the worker packs the data files with their licences, about 160 kB; without a file its rule is silent):

- `pronounce.py`: every respelling of the lexicons, the lessons and `interests.json` against a subset of
  [CMUdict](https://github.com/cmusphinx/cmudict) (BSD-style, Carnegie Mellon University; 131 kB): the stressed
  syllable, the class of each vowel by the table of spec 3.3, the number of syllables. A respelling kept against
  the dictionary is a pair in its `ACCEPTED` list, with the reason.
- `lesson/level.py` (a `@lesson_rule`): each new word of a lesson (`words`) against the
  [CEFR-J Wordlist](https://github.com/openlanguageprofiles/olp-en-cefrj) 1.5 (compiled by Yukio Tono, Tokyo
  University of Foreign Studies; free to use with citation; 78 kB as word and level). Ceiling: A2 in units 1 to 8,
  B1 in units 9 to 12 (one level above the plan's target). Above it: a warning in units 1 to 3, an **error from
  unit 4**, unless the author's `content/lexicon/` file records the word under `above_level` with a reason. Words
  not in the list are counted, not judged. `forms.py` maps a regular form to its headword.

Its tests: `tools/test_validate_content.py`, `tools/test_units.py` (units 4 to 12, with the two example lessons of `docs/examples/`) and, for the rules that read data, `tools/test_content_data.py`. The lesson generator (`backend/generator/checks.py`) runs it on a
scratch copy, and `tools/build_worker.py` packs the package and its data into the worker (`PackedWorker` in
`tools/test_content_data.py` unpacks it and runs both data rules from the copy). A warning about a
generated topic rides on a repair round its errors caused, never one of its own, and what remains is published
and listed in the owner's email (`checks.validate_all`, `docs/lesson-generator.md`).

## Tests

`node tests/logic.test.js` (logic against the Python reference); `node tests/pwa.test.js` (the installable app,
`docs/pwa.md`); `node tests/review.test.js` (the scheduler, coming
back after a gap, a twelve-week profile under 30 kB); `python3 -m unittest
tools/test_validate_content.py`; `backend/test_app.py`, `backend/test_push.py`, `backend/generator/test_*.py`, `backend/mail/test_*.py`
(email: `python3 -m unittest discover -s backend/mail -t backend`, and `python3 backend/mail/preview.py --check`); the browser walk
`node tests/live_check.js <address>`: a runner over `tests/live/helpers.js` and one file per section in
`tests/live/sections/NN-name.js` (`{k, title, run}`); a new section is a new file.

**The walk runs in CI in three engines** (job `browsers` of `.github/workflows/ci.yml`, six parallel jobs against
`tests/local_server.py`, all required before a deploy): iPhone 13 and iPad in WebKit, Pixel 7 in Chromium, and a
1440×900 desktop window in Chromium, WebKit and Firefox. The same locally: `ENGINE=webkit DEVICE=iphone node
tests/live_check.js http://localhost:8765` (`ENGINE` chromium, webkit, firefox; `DEVICE` phone, iphone, pixel, ipad,
desktop; no variables is the old Chromium at 375×812). A section that opens its own size keeps it on every device.
A failing section no longer stops the walk: the run lists every section that failed. Playwright is pinned in
`tests/package.json` and its lock file (test-only, Apache-2.0; `npm ci` in `tests/`, never served). Limits: Linux
WebKit is Safari's engine and not iOS Safari, Firefox has no phone emulation, and speech is a stand-in in every
engine. One message is let through, in WebKit only: its console error for a fetch cut off by leaving the page.

**Accessibility rules run in the same walk:** [axe-core](https://github.com/dequelabs/axe-core) 4.14.1 (MPL-2.0,
pinned in `tests/package.json`, installed by `npm ci` in `tests/` and in CI only, never served or copied into the
repository) is run by `clean()` of `tests/live/helpers.js` on every screen the walk checks, once per different
screen (about 270 in a run), plus the privacy, terms and 404 pages (section 22). A violation axe rates serious or
critical fails the walk, listed with its screen; moderate and minor ones are not reported. A new screen is covered
as soon as a section calls `clean()` or `check()` on it; a page outside the app calls `a11y(page, where)`. One
correction to axe: text on a tile painted by its own `::before`/`::after` ("hoy" in the week) is measured
against that tile's colour, which axe cannot see.

## Who owns what

| Agent | Owns (edits freely) | Never edits |
|---|---|---|
| Content (one per topic and unit) | its `content/lessons/<topic>-<session>.json`; its `content/lexicon/u<NN>-<topic>.json` | everything else; asks the coordinator for catalogue or lexicon changes |
| Engine (page) | `js/app/<its screen>.js`, `js/player.js`, `js/player-end.js`, `js/logic.js`, `tests/logic.test.js`, its `tests/live/sections/NN-*.js`; `UNIT_GOALS`/`UNIT_MOMENTS` lines of a unit | `content/`, `tools/` |
| Validator | `tools/content_check/` (one `units/unitNN.py` per unit before its lessons; a new rule family as a new `lesson/` file), `tools/test_validate_content.py` | `content/`, `js/` |
| Coordinator only | `index.html` script list, `content/catalogue.json`, `interests.json`, `handoff.json`, `say-lexicon.json`, `.github/workflows/ci.yml`, `tests/live/helpers.js`, `js/app/state.js`, `docs/` plans and spec | |

Two agents that must change the same shared file (a `<script>` line, `state.js`, `helpers.js`) say so in their
report and the coordinator merges the one-line changes.

## Not split

`js/logic.js` is one UMD module that Node `require`s in the tests; cutting it means a loader for both the page
and Node. `js/player.js` is one closure whose names (`L`, `C`, `ui`, `start`...) would collide with `js/app/` in
a shared scope; it was cut once (5 Dec 2026, `docs/ux-lesson-player.md`): the last screens of a class went to
`js/player-end.js`, a second closure that shares nothing with it but `window.YEApp`. Both stay as they are until a
change needs more.
