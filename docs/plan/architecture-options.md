# Architecture options for the real build

Status: proposal for the owner, 3 Dec 2026. Versions and facts were checked today against the npm and PyPI
registries and official documentation; each has a link. What could not be checked is listed at the end.
Decisions that are the owner's are marked D1, D2, … and collected in `open-decisions.md`.

Short version: four options were assessed. The recommendation is **Astro 7 building a static site, with Svelte 5
for the interactive parts, all logic in framework-free TypeScript, on the AWS setup that already exists**
(section 5). The strongest argument against it is in section 6.

## 1. What this product actually needs

Taken from the README, `docs/north-star.md`, `docs/content-spec.md`, the three debate papers and the content
plan that settles them (`docs/content-plan.md`, in the main checkout tonight, not yet committed).

| Need | What it means for the architecture |
|---|---|
| Phone first, one older learner | Small pages that work on a mid-range phone and a poor connection; one action per screen; the browser's back button must do the obvious thing |
| Spanish interface, English only in the phrases | One interface language, but two languages on every lesson screen, each marked so that screen readers, the browser's voices and Chrome's translate offer treat them correctly |
| Lessons written ahead of time, in bulk | Content is data: 2 lesson files on `main` today; the content plan sets 114 for the first round (twelve sessions for four topics, three for 21 more and a generic one) plus a table of interests. It must be validated at build time and loaded on demand, never bundled into one page |
| Speaking and listening | The browser's speech synthesis and recognition, which differ by phone and browser and can be absent. They must sit behind an interface with a fallback, and never block a lesson |
| Tolerates a bad connection | A lesson that was opened once can be finished without signal, and nothing the learner did is lost |
| No AI on the site | The lesson is personalised in the browser from fixed options. The logic for that must run on the phone |
| The learner's own ChatGPT | A hand-off link today; later a plugin (an MCP server) that needs the same lesson logic on a server |
| Two to ten users, near-zero cost | Static files on S3 and CloudFront, one small function, a pay-per-request table. No servers |
| Built and maintained by AI agents | Strong conventions, compiler-checked contracts, fast deterministic tests, few moving parts, parts that agents can work on in parallel without touching the same files |
| A data-scientist owner | Learner records stored so that they can be exported and analysed, not locked in a blob |

Two things follow before any framework is chosen, and hold for every option:

- **The logic is the asset, the views are replaceable.** Slot filling, topic matching, the hand-off text, the
  note parser, review scheduling and the profile's data shapes go in one package with no dependency on the
  browser or on any framework. Views, the API and later the plugin all import it.
- **The site stays static.** No option below needs a server to render pages, and the product has no reason to
  want one: it is by invitation, personal, and not looking for search traffic.

## 2. Facts checked today

| Thing | Current | Note | Source |
|---|---|---|---|
| Astro | 7.4.14 (1 Dec 2026) | 7.0 on 22 Jun 2026, 6.0 on 10 Mar 2026, 5.0 on 3 Dec 2024: three major versions in 18 months. Needs Node 22.23.4 or later. Static output is the default | [npm](https://www.npmjs.com/package/astro), [upgrade guide](https://docs.astro.build/en/guides/upgrade-to/v7/), [AWS guide](https://docs.astro.build/en/guides/deploy/aws/) |
| SvelteKit | 3.4.1 (25 Nov 2026) | 3.0 on 1 Oct 2026, two months old. Configuration moved into `vite.config` | [npm](https://www.npmjs.com/package/@sveltejs/kit), [adapter-static](https://svelte.dev/docs/kit/adapter-static) |
| Svelte | 5.60.0 | Version 5 has been stable for two years | [npm](https://www.npmjs.com/package/svelte) |
| Next.js / React | 16.5.0 / 19.3.1 | 16.0 on 22 Oct 2025 | [npm](https://www.npmjs.com/package/next), [static exports](https://nextjs.org/docs/app/guides/static-exports) |
| Lit | 3.3.3 (14 May 2026) | Slow-moving | [npm](https://www.npmjs.com/package/lit) |
| Vite | 8.4.1 | Used by Astro 7 and SvelteKit 3 | [npm](https://www.npmjs.com/package/vite) |
| TypeScript | 7.0.2 is `latest`; 6.0.3 is the last 6.x | Astro's checker, `svelte-check`, `@astrojs/svelte` and SvelteKit 3 declare support only up to TypeScript 6. **Pin 6.0.x**: installing 7 puts the checkers outside their supported range (npm warns) | registry `peerDependencies` of [@astrojs/check](https://www.npmjs.com/package/@astrojs/check), [svelte-check](https://www.npmjs.com/package/svelte-check), [@sveltejs/kit](https://www.npmjs.com/package/@sveltejs/kit) |
| Playwright, Vitest | 1.65.2, 5.1.2 | Vitest has a browser mode with an official Svelte package | [Playwright](https://playwright.dev/docs/emulation), [Vitest browser mode](https://vitest.dev/guide/browser/) |
| Lambda runtimes | `python3.13` (in use) supported to 30 Jun 2029; `nodejs24.x` to 30 Apr 2028; `nodejs26.x` to 30 Apr 2029 | Native response streaming is Node only; Python needs an adapter | [runtimes](https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html), [streaming](https://docs.aws.amazon.com/lambda/latest/dg/configuration-response-streaming.html) |
| Lambda Web Functions | New in October 2026: an HTTP server on Lambda, several requests per instance, native streaming | Node 24 and 26 supported; Python 3.15 in preview; "select regions", Ohio not confirmed | [announcement](https://aws.amazon.com/about-aws/whats-new/2026/10/aws-lambda-web-functions/), [runtimes](https://docs.aws.amazon.com/lambda/latest/dg/web-functions-runtimes.html) |
| Speech recognition in browsers | "Limited availability". On phones: Chrome for Android (since 33, with a prefix until 139), Safari on iOS (since 14.5, with a prefix), Samsung Internet 30. Not in Firefox for Android | Some browsers send the audio to a server. The newer on-device mode and phrase hints exist only on desktop Chrome, Edge and Firefox, **not on any phone browser**, so on phones recognition should be assumed to need a connection. MDN's data and caniuse disagree about desktop Firefox and Edge; that does not matter here | [MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition), [MDN guide](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API), [MDN compatibility data 8.1.11, 26 Nov 2026](https://www.npmjs.com/package/@mdn/browser-compat-data), [caniuse](https://caniuse.com/speech-recognition) |
| Speech synthesis in browsers | Widely available since 2018, on every phone browser. **Not available in Android's embedded WebView**, which is what some apps use to open links | The voices installed differ per device and load late on some browsers. A link opened inside another app may be silent | [MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis), same compatibility data |
| MCP specification | Revision 2026-07-28 | Requests are stateless and self-contained; over HTTP each message is a POST to one endpoint and the reply is plain JSON or a stream. That fits a Lambda function | [specification](https://modelcontextprotocol.io/specification/latest), [transports](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports.md) |
| MCP SDKs | TypeScript 1.32.2, Python `mcp` 2.3.0 | Both official. The plugin study notes that OpenAI's Python examples pin the older 1.30.0 | [npm](https://www.npmjs.com/package/@modelcontextprotocol/sdk), [PyPI](https://pypi.org/project/mcp/) |
| ChatGPT plugins | Custom GPTs retire 11 Dec 2026; plugins bundle skills and MCP servers | A public HTTPS endpoint with streamable HTTP is required for submission. Whether plugins work in voice mode and on free plans was **not** found in the documentation | [connect](https://developers.openai.com/plugins/deploy/connect-chatgpt), [help](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt), [retirement](https://help.openai.com/en/articles/20001519-custom-gpt-retirement-and-migration-faq) |
| Safari's storage rule | Storage written by scripts (localStorage, IndexedDB, service worker registrations and caches) is deleted "after seven days of Safari use without user interaction on the site"; sites added to the home screen have their own counter | This threatens guest mode and any recording kept on the phone. The post is from March 2020; current behaviour was not re-tested | [WebKit, 24 Mar 2020](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/) |
| CloudFront | Pay-as-you-go includes 1 TB and 10 million requests a month free. A separate "Free" flat-rate plan (US$0) exists with 1 million requests, 100 GB, at most 5 cache behaviours, no access logs, no custom response-header policies, and at most 3 such plans per account | The stack is on pay-as-you-go today | [flat-rate plans](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html), [FAQ](https://aws.amazon.com/cloudfront/faqs/) |
| DynamoDB on demand | US$0.625 per million writes, US$0.125 per million reads; 25 GB stored free | At this scale, cents | [pricing](https://aws.amazon.com/dynamodb/pricing/) |
| Chilean data law | Ley 21.719 now enters into force on 15 Oct 2027 (Ley 21.855, published 23 Nov 2026) | Design for it now; the voice is treated as sensitive data | [Garrigues](https://www.garrigues.com/es_ES/noticia/chile-aplaza-octubre-2027-entrada-vigencia-nueva-ley-proteccion-datos-personales-modifica), [Cuatrecasas](https://www.cuatrecasas.com/es/latam/propiedad-intelectual/art/ley-posterga-proteccion-datos-personales) |

One thing was run, as a throwaway in a scratch directory and then deleted: Astro 7.4.14, Svelte 5.60.0,
`@astrojs/svelte` 9.1.6 and TypeScript 6.0.3 on Node 22.23.5, reading the two real lesson files through a
content collection with a schema, one page per lesson and one small Svelte island. Results:

- The versions install together and the type check passes. A full build took under two seconds.
- A page without an island contains no script at all. A page with one loads about 14 kB of compressed
  JavaScript, of which 12.7 kB is Svelte's runtime, shared by every island.
- A lesson file that breaks the schema (a title over 40 characters) fails the build with an error naming the
  file and the field.
- Building under a path prefix (`/_pr/12/`) rewrites links and script addresses, so previews under a prefix
  work.

This confirms the toolchain fits together. It says nothing about speech, phones or the real views.

## 3. The four options

All four deploy as static files to the existing bucket and distribution, call the same small API, use the same
shared logic package and the same content files. They differ in how views are written and what the build does.
The speech APIs are the browser's in every case, behind our own interface, so no option is better at them.

### A. No framework: static pages, TypeScript modules, web components

Hand-written HTML pages, TypeScript compiled and bundled by Vite, interactive parts as custom elements,
optionally with Lit 3 for templating.

- **For:** the smallest pages; almost nothing to upgrade (the web platform does not have breaking releases);
  agents know the browser's own APIs thoroughly; closest to the proof of concept.
- **Against:** no conventions, so every agent invents structure and reviewers must police it; a shared layout
  across a dozen pages needs templating, which means writing a small site generator; routing, focus handling
  and state are hand-made; building markup from strings (as the proof of concept does) is one missed escape
  away from a script injection, and one lesson slot takes typed text; no compiler help for accessibility.
- **Fit:** best on weight and stability, worst on consistency across many agents.

### B. Astro 7, static output, with Svelte 5 islands

Astro builds one real HTML page per view. Pages are static by default; an interactive part is a Svelte
component marked to load in the browser ("island"). Content files are read through Astro's content collections,
which validate each file against a schema at build time.

- **For:** each view is its own page, so back, reload, deep links and focus behave as the web does without
  code; pages with no interaction ship no JavaScript ([islands](https://docs.astro.build/en/concepts/islands/));
  one page per file and one island per component keeps parallel agents out of each other's way; the content
  collections API reads directories of JSON and checks them against a schema
  ([content collections](https://docs.astro.build/en/guides/content-collections/)); every lesson can also be
  rendered as a plain page for reviewers; Svelte's compiler warns about common accessibility mistakes and
  escapes text by default.
- **Against:** two template languages (`.astro` and `.svelte`); Astro's pace of major versions (three in 18
  months; version 7 changed the compiler, the Markdown engine and whitespace handling); personalised views need
  care not to flash unfilled content before the island loads; a lesson must be a single page with internal
  steps, because iPhones are reported to play synthesised speech only from a tap on the same page (WebKit bug
  reports; to be confirmed on the learners' phones).
- **Fit:** strongest overall for a static, content-heavy, phone-first product built by many agents.

### C. SvelteKit 3 with the static adapter

One Svelte application, every route prerendered to HTML, then running as a client-side app.

- **For:** one framework instead of two; an app-like flow is its natural shape; audio and microphone state
  survive navigation because the page never reloads; built-in service worker support
  ([service workers](https://svelte.dev/docs/kit/service-workers)); it announces page changes and resets focus
  for screen readers on client-side navigation ([accessibility](https://svelte.dev/docs/kit/accessibility)).
- **Against:** the whole app depends on JavaScript starting correctly, and one error can blank it; code runs
  both at build time and in the browser, a boundary agents regularly get wrong ("window is not defined");
  version 3 is two months old; views share one runtime, layouts and stores, so parallel lines couple more.
- **Fit:** a close second. If the owner prefers one framework over two, this is the one.

### D. Next.js 16 with React 19

Either as a static export, or running on Lambda through OpenNext.

- **For:** React is what AI agents have seen most, and its component ecosystem is the largest.
- **Against:** the static export gives up most of what Next.js is for: the documentation lists cookies,
  redirects, rewrites, headers, server actions, incremental regeneration and default image optimisation as
  unsupported in that mode ([static exports](https://nextjs.org/docs/app/guides/static-exports)). Running it on
  AWS with its server features needs the community adapter OpenNext ([opennext.js.org](https://opennext.js.org/aws))
  and several more AWS resources, for server rendering this product does not need. It ships the largest
  runtime to the phone of the four.
- **Fit:** the wrong shape for this product on this infrastructure. If React is wanted for its familiarity to
  agents, the honest form is React islands inside option B, or a plain Vite single-page app, not Next.js.

### Side by side

| Need | A. No framework | B. Astro + Svelte | C. SvelteKit static | D. Next.js |
|---|---|---|---|---|
| Phone first (weight, start-up) | Best | Very good: static pages carry no script | Good | Weakest |
| Spanish interface, two languages per screen | By hand | Good | Good | Good |
| Bulk static lessons, validated at build | Write the pipeline | Built in (collections), plus our validator | Write a small loader | Possible, awkward when exported |
| Speech APIs | Same | Same | Same; keeps audio state across views | Same |
| Tolerating a bad connection | Service worker by hand | Service worker through the Vite PWA plugin | Service worker built in | Third-party plugin |
| Accessibility for older users | No help from tools | Real page loads; compiler warnings | Compiler warnings; built-in focus and announcements | Lint plugins; client-side routing to manage |
| Cost on the existing AWS setup | Zero change | Zero change | Zero change | Zero change exported; more resources with OpenNext |
| Maintainable by agents | Stable, but no conventions | Strong conventions and isolation; frequent majors | One convention; boundary pitfalls; new major | Most familiar; heaviest; version-specific idioms |
| Testability | Good, all hand-wired | Good: logic in plain tests, islands in browser tests | Good | Good |
| Plugin and server-side AI later | Independent: a separate function on the shared logic | Independent | Independent | Tempting to put inside Next.js, which this AWS setup would make costly |

## 4. What is the same whichever option is chosen

### Modules

```
content/             lessons, catalogue, hand-off templates, lexicon: data only (exists on main)
design/              tokens, fonts, icons, illustrations: delivered by design/system
packages/core/       plain TypeScript, no browser, no network: lesson model, slot filling, topic matcher,
                     hand-off builder, note parser, review scheduling, record shapes and their migrations
packages/platform/   browser adapters behind interfaces: voice out, voice in, storage, sync, clock
apps/site/           pages and interactive views
packages/api/        the function behind /api: sign-in, sessions, records
packages/mcp/        later: the plugin server, on top of core
infra/               CloudFormation
tools/               content checks, merge tool, scripts
tests/e2e/           browser tests
```

- Imports go one way: `core` imports nothing of ours; `platform` and `api` import `core`; `site` imports
  `core` and `platform`; nothing imports `site`. A lint rule enforces it, so a reviewer checks it in seconds.
- npm workspaces, no extra monorepo tool. No file over about 400 lines; the proof of concept's single
  678-line page is what this replaces.
- Interface text lives in one Spanish strings module per view, not scattered in markup, so a wording change
  is a one-file change and a second language is possible later.

### Views

Spanish addresses, one page each. The visual design is the design branch's; this is only the map. It covers
the thirteen screens that branch is mocking up (landing, calibration, about you, home, the lesson's listen,
speak and end screens, the tutor's note, the log, a milestone, progress, the avatar, the profile).

| Address | View | Needs the browser's script |
|---|---|---|
| `/` | Landing: what it is, start, sign in | Barely |
| `/empezar/` | First steps: name, interests, topic chips, sound and text-size check, microphone test | Yes |
| `/hoy/` | Home: today's class, daily contact log, what you can already say | Yes |
| `/clase/<lesson>/` | The lesson, eight steps inside one page | Yes |
| `/mis-frases/` | The learner's own phrases, playable | Yes |
| `/sobre-mi/` | What the site knows about the learner, editable and deletable | Yes |
| `/avance/` | Progress, the contact log and recorded moments (the north star) | Yes |
| `/avatar/` | The learner's avatar and what they have unlocked | Yes |
| `/ajustes/` | Text size, voice speed, account, delete account | Yes |
| `/ayuda/`, `/privacidad/`, `/terminos/` | Help, privacy, terms. A plugin listing requires all three addresses | No |
| `/diagnostico/` | What this phone can do; one button to send the result (section 11) | Yes |

### Speech

- Two interfaces in `platform`: "say this" and "listen for this". Each has the browser implementation and a
  fake for tests. A lesson asks the interface, never the browser, so the source of the voice can change
  without touching a lesson (the competition report's closing advice).
- Every use checks availability first and has a path that needs neither: text is always on screen, and "Lo
  dije en voz alta" always works. Recognition encourages and never grades or blocks (content spec, 2.5).
- English phrases are marked as English and as not to be translated, the page as Spanish. This matters three
  ways: screen readers pronounce correctly, voices are chosen correctly, and Chrome does not offer to translate
  the lesson's English into Spanish.
- A learner who opens the site's link inside another app on Android may get a browser with no voice at all
  (section 2). The site detects this and asks, in one sentence, to open the page in Chrome.
- Whether the learners' phones have a usable American English voice, and how recognition copes with a Chilean
  beginner, is unknown (content spec, section 9). The diagnostic page measures the first; only a person
  speaking measures the second. If voices prove poor, generated audio files are the alternative (D11).

### Bad connections and storage

- Aim: tolerant, not offline-first. The app shell and any lesson opened once are cached by a service worker;
  the next lesson is fetched ahead. A lesson can be finished with no signal. The ChatGPT hand-off and
  recognition that depends on a server cannot.
- What the learner does is written first to the phone (IndexedDB) and queued; it is sent when there is a
  connection. Nothing waits on the network to be saved.
- On iPhones, storage written by scripts can be cleared after a week away (section 2). So guest mode is a
  trial, said plainly on screen, and anything worth keeping lives in an account. The session cookie is set by
  the server and is not affected by that rule.

### Accessibility floor

For every view, checked automatically where possible:

- Body text 18 px in relative units, the English line 22 px, nothing under 16 px; touch targets at least 48 px
  with space between them (the debate paper's figures; WCAG 2.2 asks for 24 px at level AA and 44 px at AAA,
  [WCAG 2.2](https://www.w3.org/TR/WCAG22/)).
- Contrast at least 4.5:1, aiming at 7:1 for body text; nothing conveyed by colour alone; no red marks.
- Works at 320 px wide without sideways scrolling and with text enlarged to 200%.
- No time limits. Every sound has its text. Motion respects the system's reduced-motion setting.
- One primary action per screen; the same order every day; errors are worded as the site's fault.
- Sign-in asks for nothing to be remembered or transcribed.

### Cost

Expected under US$1 a month before a domain, at up to ten learners: CloudFront and Lambda inside their
permanent free allowances, DynamoDB and S3 in cents. This is an estimate from published prices; the real bill
was not read. A domain adds its yearly fee and US$0.50 a month for DNS on pay-as-you-go. Staying on CloudFront
pay-as-you-go or moving to the free flat-rate plan is D8.

## 5. Recommendation

**Option B: Astro 7 (static), Svelte 5 islands, TypeScript 6 in strict mode, logic in `packages/core`,
Vitest and Playwright for tests, on the existing S3, CloudFront, Lambda and DynamoDB.** (D1)

Why, in order of weight:

1. **It matches the product's shape.** Mostly fixed content, personalised in the browser, on phones. Real pages
   with small scripts are the most robust thing an older beginner's phone can be given, and the behaviours older
   users rely on (back, reload, the same address tomorrow) come for free.
2. **It suits how the work is done.** One page per file, one island per component and a framework-free core
   give parallel agents separate files and give reviewers contracts the compiler checks. The content pipeline
   the lessons need is a built-in feature rather than something to write.
3. **It is reversible where it matters.** The core, the platform adapters, the content and the API do not know
   Astro exists. If Astro disappoints, the views move to SvelteKit; Svelte components move almost unchanged.

Conditions that go with it:

- Pin exact versions; TypeScript stays on 6.0.x until the tools declare support for 7.
- Stay one step behind: adopt a new major version of Astro, Svelte or Vite only when it is three months old,
  as its own line, never mixed with feature work.
- Agents check the current documentation for the pinned version before using a framework API; reviewers
  reject idioms from older versions.
- Personalised views load in the browser only, over a static skeleton; a lesson is one page.

## 6. The strongest case against the recommendation

**This is a two-user product whose hard problems are the lessons and the microphone, not the interface, and the
recommendation adds a fast-moving toolchain to solve a problem the proof of concept does not have.** The one-file
page works today. Astro has had three major versions in eighteen months; each one is work that teaches no one
any English. Two template languages, a bundler, a compiler and a component framework are a lot of machinery
for ten views, and agents trained before June 2026 will write Astro 6 idioms into an Astro 7 project. Option A
(plain pages and TypeScript modules) would have nothing to upgrade for years, the smallest pages, and no
framework knowledge for any agent to get wrong. Every hour spent on the toolchain is an hour not spent writing
the next topic's lessons or sitting beside a learner.

Why the recommendation stands anyway: the product will be written by many agents over many sessions, and their
characteristic failure is structural drift, not slow typing. Conventions, a compiler that rejects broken
contracts and unescaped text, and a built-in content check are cheap guards against exactly that; without
them the coordinator and reviewers pay for the missing structure in attention, which is the scarce resource
here. And the framework is a build-time tool: what is served is plain files. If the owner weighs it the other
way, option A with Lit is a sound choice and the modules in section 4 are unchanged; the cost is a written
conventions document that reviewers enforce by hand.

## 7. Backend language and runtime

Today there are three pieces of Python: the account service (one Python 3.13 function of 280 lines, standard
library only, with an end-to-end test against a fake Google; deployed, but sign-in has never been switched on,
so no account should exist yet); the content validator with its reference algorithms (976 lines, on `main`);
and the plugin prototype on `spike/chatgpt-plugin` (about 600 lines on the Python MCP SDK, in-memory, local
only, following the Python examples in OpenAI's plugin documentation).

The question is not which language is nicer. It is where the lesson logic lives. The phone must fill slots,
choose the next class, schedule reviews and read and write the learner's records, with no server and no
signal, so that logic exists in TypeScript whatever is decided. The plugin's tools (`get_next_class`,
`save_class_note`, and so on) need the very same logic and records on the server. With a Python server it
exists twice and is kept equal by tests; with a TypeScript server it exists once.

| Choice | For | Against |
|---|---|---|
| **1. TypeScript for everything that ships; port the account service now** (recommended, D2) | One copy of the logic that must run on the phone and, later, in the plugin; one toolchain, one test runner, one set of review rules; record shapes shared by client and server and checked by the compiler; Node is Lambda's first-class runtime for streaming and for the new Web Functions; no accounts exist, so now is the cheapest moment there will ever be | Rewrites working, security-sensitive code for no visible benefit; Node runtimes are retired sooner than Python ones; the owner reads Python |
| 2. Keep the Python account service; TypeScript everywhere else, including the plugin | No rewrite of sign-in; the service stays dependency-free | Two languages in CI and in every agent's head; session tokens are checked in two languages; the plugin prototype is rewritten anyway |
| 3. Python on the server throughout, including the plugin | Nothing that exists is rewritten; the prototype and OpenAI's examples are Python; the owner reads it | Slot filling, next-class choice, review scheduling and record shapes exist twice, in two languages, for as long as the product lives. When they drift, the site and the tutor in ChatGPT tell a learner different things, and no compiler notices |

This recommendation goes against the grain of the server-side work done so far, which is all Python, and the
owner should weigh it with the plugin study's findings in hand. If he chooses 3, the price is a standing rule: every
behaviour shared by phone and server has a test vector in a neutral file, and both implementations run it in
CI. That is workable; it is a tax on every change.

How the port stays safe: the existing end-to-end tests become black-box HTTP tests that run against either
implementation; the new one replaces the old only when both pass the same tests, before sign-in is turned on.
The plugin prototype is in-memory and local by its own description, so it is rebuilt on real storage and
sign-in under any of the three choices.

The handler is written against the web-standard request and response objects, so the same code runs behind a
function URL today and as a Web Function later. Runtime: Node 24 or 26, whichever every tool builds on cleanly
in the foundation phase, preferring 26 for its longer support.

The content validator (`tools/validate_content.py`, Python, 976 lines) stays as the content gate for now. The
content spec calls its matcher, hand-off builder and note parser the reference the page must match, so the
TypeScript versions in `core` must pass the same test vectors (the catalogue and hand-off files already carry
them) and both run in CI. When they have agreed on every content file for a month, the checks move to
TypeScript and the Python tool is retired. Python remains what the owner uses for analysis, outside the product.

## 8. Data model

**Stay on DynamoDB** (D10 covers the details). It costs nothing idle, is already deployed with point-in-time
recovery and a template that keeps the table if the stack is deleted, and needs no connection management from
a function. Considered and set aside: a relational database (friendlier to analysis, but another service,
migrations and connections for ten users), and one JSON file per learner in S3 (simple, but no partial
updates).

What changes is the shape. Today each account holds the whole profile as one JSON string of at most 32 KiB,
overwritten on every save. That loses data when two devices save, hides history from analysis, and has a
ceiling. Proposed:

- One table with a partition key and a sort key (the current table has only a partition key, so this is a new
  table; the old one is kept until the owner says otherwise).
- One item per record: `ACCT#<id>` with `META`, and `REC#<kind>#<id>` for each record. Kinds: settings, slot
  answers, lesson progress, saved phrase with its review state, daily contact entry, recorded moment, tutor
  note, checkpoint result. Sign-in links (`IDP#google#<subject>`) and invitations are their own items.
- Each record carries a version, a last-changed time and a deleted flag. The phone sends changed records and
  asks for records changed since its last visit; the newer change of a record wins. This is deliberately
  simple: one learner, mostly one phone, records that rarely conflict.
- Record shapes are defined once, in `core`, with a schema and a version number; older versions are upgraded
  when read. A code rollback therefore never needs a data rollback.
- Deleting an account deletes every item under it. Export for the owner's analysis is DynamoDB's export to S3,
  read with Python; whose data he may read is a privacy decision, not a technical one (D10).

## 9. Content pipeline and validation

The content design is settled elsewhere (`docs/content-spec.md` and the content plan); this is only how it
flows.

1. Authors write JSON files under `content/` on a branch (methodology, section 9).
2. On every pull request: the validator must print `OK`; the shared logic's own tests run against the
   content's test vectors; the build reads every lesson through a schema and fails on any mismatch.
3. The build writes the lesson index, copies lesson files to the site with content-hashed names, and renders a
   plain review page per lesson with sample answers filled in, available on the preview address.
4. The phone loads the catalogue and index at start, one lesson file when a class starts, and keeps it for
   use without a connection.
5. Lesson, phrase and slot identifiers never change once live.

## 10. Authentication

- **Keep the sign-in that exists**: Google, with the session in a cookie only the server can read. It is
  written, tested, and asks the learner to remember nothing. It moves under `/api/` so that the site needs
  fewer routing rules at the CDN (the free CloudFront plan allows five, and the plugin will want two).
- **Add personal invitation links** for learners who do not use Google (D6): the owner sends a link, one tap
  signs that phone in. For a product that grows by invitation among family and friends this is the lowest
  friction there is. A link is as good as a password, so links are single-use and revocable.
- **Sessions last long** and renew on use. Being signed out is the worst thing that can happen to the older
  learner.
- **Guest mode stays as a trial**, with an honest note and a gentle push to an account (section 4).
- Not recommended now: Amazon Cognito (a second system to learn and style for a flow that is already built);
  passkeys (good, but recovery is confusing for the learners in mind; revisit later); codes by e-mail (needs a
  domain and a mail service first).
- For the plugin, ChatGPT will need to act for a learner. The plugin study's prototype expects OAuth, with
  ChatGPT registering itself as a client, so the account service would later have to act as an authorization
  server (section 13). Until then it keeps account ids stable and tokens scoped by audience, which is what
  that step needs.

## 11. Analytics that respect privacy

Today nothing is measured: the template turns on no access logs and the page loads no third-party script.
Keep it that way, and add only what answers the owner's real questions (D9):

- **No third-party analytics, no advertising or tracking cookies, no fingerprinting.** Ever.
- **A short, written list of first-party events** sent to the site's own API and stored with the account:
  class started and finished, step reached, voice unavailable, microphone unavailable or not understood,
  hand-off opened, note pasted, an error in the page. No free text, no audio, no address of the device.
  Events expire after a fixed time. A guest sends none.
- **The learner's own records** (what was completed, what was recalled) are product data, not analytics.
  Whether the owner may look at one learner's records needs that learner's yes (D10).
- The privacy page lists every event in plain Spanish. A new event is a change to that page, hence the owner's.

## 12. Testing strategy, including real devices

| Layer | Tool | What it proves | Runs |
|---|---|---|---|
| Logic | Vitest on `core` | Slot filling, matching, hand-off, note parsing, review dates, record upgrades. Includes the content's own test vectors | Every pull request, seconds |
| Content | The validator, plus schema checks in the build | Every lesson obeys the spec's machine-checkable rules | Every pull request |
| Components | Vitest browser mode | An island renders and reacts, with fake voice and microphone | Every pull request |
| API | Black-box HTTP tests with a fake Google and an in-memory store | Sign-in, sessions, records, deletion, refusal of forged requests | Every pull request |
| Whole flows | Playwright against the built site and a local API, as a small Android phone (Chromium) and an iPhone (WebKit), Spanish locale, also offline | A guest can start, finish lesson 1, see their phrases, reopen it without signal | Every pull request |
| Accessibility | axe through Playwright on every view; assertions for text and target sizes; 200% text | The automatic part of the floor in section 4 | Every pull request |
| Appearance | Playwright screenshots at 360, 390, 768 and 1280 px against approved images | A change did not move things it should not | Every pull request |
| Weight | A size and speed budget on the lesson page | The page stays light on a slow phone | Every pull request |
| Production | A short guest walk-through and version check | The deploy is the commit that was merged, and it works | After every deploy |

What the automatic layers cannot do, said plainly:

- **Emulation is not a phone.** Playwright imitates the screen and touch of a device with a desktop engine. Its
  WebKit is not Safari on an iPhone.
- **Speech cannot be tested without a voice and an ear.** In tests the voice and microphone are fakes. Whether
  a real phone speaks clear English and understands a beginner is not something CI can know.
- **Automatic accessibility checks find a minority of problems**; Playwright's own documentation says manual
  testing is needed ([accessibility testing](https://playwright.dev/docs/accessibility-testing)).

So real devices are part of the plan, cheaply:

1. **The learners' own phones are the reference devices.** Which models and browsers they are is the first
   fact to collect (D14).
2. **A diagnostic page** on the site reports what the phone offers (voices and their languages, recognition,
   microphone permission, storage, installed-to-home-screen) and sends it with one tap. It turns "no escucho
   nada" into data without a technical question.
3. **A five-minute check by a person on a real phone at each roadmap gate**, from a short list: hear a phrase,
   say a phrase, finish a lesson, turn on airplane mode and reopen it, enlarge the text.
4. **A first-lesson observation**: the owner watches each learner do lesson 1 once. No test replaces it.
5. Optional and paid (D12): a cloud of real phones (AWS Device Farm at US$0.17 per device minute after a free
   trial, [pricing](https://aws.amazon.com/device-farm/pricing/), or a third-party service). It would cover
   layout on real Safari; it cannot speak or listen like a learner.

## 13. Later: the ChatGPT plugin and AI on the server

Neither is in the first release. The architecture keeps both doors open without building them.

- **Plugin (an MCP server).** A second small function at `/mcp` on the same address, importing `core`, reading
  and writing the same records. The protocol's current revision is stateless and may answer in plain JSON, so
  an ordinary Lambda function behind CloudFront is enough; streaming is not required. The study on
  `spike/chatgpt-plugin` already has a prototype with five tools, and shows the expensive part: ChatGPT signs
  the learner in through OAuth with dynamic client registration, so the site must grow an authorization
  server in front of its Google sign-in. That is sensitive code (tier T3) and the largest single cost of the
  plugin. Still open there: whether voice mode can use a plugin, which ChatGPT plans can install one, and the
  review requirements.
- **AI on the server**, if the owner ever wants it: its own function, with streaming (native on Node), its key
  in the parameter store, behind the same session. It costs money per use and sends learner text to a third
  party, so it is twice the owner's decision (methodology, section 13).
- Lambda Web Functions would suit both. They are two months old and their availability in Ohio is not
  confirmed; do not design around them yet.

## 14. What is needed from the design branch

The design agent owns how it looks. The branch already has, for a first direction: thirteen screens as HTML
with one stylesheet, sizes in relative units with a text-size setting, self-hosted fonts with their licences,
screenshots at seven device sizes, and contrast and screenshot tools. That is the right form. To build from
it, what is still needed is:

0. **One direction chosen by the owner**, and the others archived.

Then, as files rather than pictures:

1. **Tokens** as CSS custom properties: colours (with contrast pairs stated), type scale in relative units from
   an 18 px base, spacing, radii, shadows, motion durations, and the reduced-motion variants.
2. **Fonts** as self-hosted WOFF2 with their licences, a fallback stack, and coverage of Spanish and the
   respelling's capitals. No font loaded from a third party.
3. **Components with every state**, as plain HTML and CSS on a gallery page that tests can photograph: button,
   chip, card, form field, tabs or navigation, step header with progress, phrase card (Spanish, English,
   respelling), play button (idle, playing, unavailable), microphone button (idle, listening, heard, not
   understood), banner (offline, saved, guest), dialog, empty state, loading state.
4. **Each view of section 4 at 360 px**, and its behaviour at 390, 768 and 1280 px.
5. **Icons** as SVG with licences; app icons, including maskable ones; the avatar format and naming agreed
   with `assets/avatars`.
6. **A decision on dark mode** (recommended: not in the first release) and on text-size settings.
7. **A tone note for interface Spanish**: "tú", Chilean-neutral, how errors and praise are worded.
8. No dependence on a CSS framework or a component library; nothing that assumes option B rather than A or C.

## 15. Not verified

- Only the throwaway build in section 2 was run. Options A, C and D were not built, no real view exists, and
  no page was opened on a phone.
- The learners' phones and browsers are unknown; every statement about speech on their devices is a guess.
- Safari's storage rule comes from WebKit's 2020 post; whether current iPhones behave the same, and whether
  speech needs a tap on every page or only the first, was not tested.
- Whether ChatGPT plugins work in voice mode, on free plans and on phones is not in the pages read.
- Lambda Web Functions in Ohio; the region of AWS Device Farm; whether Lambda's Node runtimes bundle the AWS
  SDK (the build should bundle it regardless).
- The live AWS account was not inspected: the cost figure is an estimate, and "no accounts exist yet" is
  inferred from the README.
- Package versions change weekly; the ones above are from 3 Dec 2026.
