# Independent review of the plan

Reviewer: a different model from the plan's author, 3 Dec 2026. Read: every file in `docs/plan/`, the README, the
main checkout's `north-star.md`, `decisions.md`, `content-plan.md`, `index.html`, `backend/app.py`, `infra/`
and `ci.yml`. Versions were checked against the npm and PyPI registries and the official pages linked below.

**Verdict: sound in direction, oversized in phase 1.** The facts are accurate and carefully hedged. The stack
choice is defensible. The process, the pipeline and the data model carry a larger project's ceremony into a
two-learner product, and they put most of a phase of infrastructure ahead of the tests that could still change
the product: voice, recognition and ChatGPT on the learners' phones.

## 1. Fit and proportion

**F1 (high). The plan builds the machine before it tests the product.** Phase 1 has 12 to 15 lines of
pipeline, staging, previews, artefacts, rollback and a merge tool before any lesson view exists. The content
plan's real tests (section 14: ChatGPT voice obedience, recognition on their phones, cold respellings) can run
today on the proof of concept and `validate_content.py --prompt`. *Change:* run those tests and the diagnostic
page in phase 0, on the proof of concept. Gate phase 1 on their results.

**F2 (medium). Pipeline ceremony.** The plan adds three GitHub roles, a release store, an automatic rollback, a
plan-and-apply job for infrastructure and screenshot comparisons at four widths. Its own section 6 makes the
case against this, then sets it aside. For a static site, a rollback can be a revert with S3 versioning
turned on. The site and CI stacks change a few times a year, so applying them by hand with the owner (today's
practice) is safer than a third, more powerful role. Agents will simply re-approve the screenshots. *Change:*
the minimum for phase 1 is the checks on pull requests, one staging stack that also serves previews, a version
check, a small merge script and S3 versioning. Defer the release store, the infrastructure pipeline and the
screenshot comparison until there is a reason for them.

**F3 (medium). The sync model is too general.** Section 8 proposes records with versions, deletion flags,
last-writer-wins sync, an IndexedDB queue and upgrade-on-read migrations, for "one learner, mostly one phone".
Logs, milestones, tutor notes and checkpoint results are append-only by nature. Only the settings and the
profile can conflict. *Change:* use append-only items for events, plus a conditional write on a version number
for the few mutable documents. No general sync engine.

**What the simplest version loses:** previews per pull request and automatic rollback. Both are cheap to add
later, and neither helps two learners in the first months.

## 2. Factual accuracy

Confirmed: Astro 7.4.14, which needs Node 22.23.4 or later, with 5.0, 6.0 and 7.0 released on 3 Dec 2024,
10 Mar 2026 and 22 Jun 2026; Svelte 5.60.0; SvelteKit 3.4.1; Vite 8.4.1; Vitest 5.1.2; Playwright 1.65.2;
TypeScript 7.0.2 is the latest, and `@astrojs/check`, `svelte-check` and `@astrojs/svelte` declare support only
up to TypeScript 6 ([npm](https://www.npmjs.com/package/@astrojs/svelte)). Also confirmed: the MCP SDKs at
1.32.2 and 2.3.0; the Lambda deprecation dates
([runtimes](https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html)); Web Functions on Node 24 and
26 with `python3.15` in preview
([page](https://docs.aws.amazon.com/lambda/latest/dg/web-functions-runtimes.html)); the limits of CloudFront's
Free plan (5 cache behaviours, no access logs, no custom header policies, 3 plans per account)
([flat-rate](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html));
US$12 of Actions compute
([billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)); protected branches
for private repositories only on Pro ([plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans));
Ley 21.855 moving the start to 15 Oct 2027
([Carey](https://www.carey.cl/se-publica-ley-que-posterga-la-entrada-en-vigencia-de-la-ley-de-proteccion-de-datos-personales-al-15-de-octubre-de-2027-y-amplia-el-consejo-directivo-de-la-agencia));
custom GPTs retiring on 11 Dec 2026
([FAQ](https://help.openai.com/en/articles/20001519-custom-gpt-retirement-and-migration-faq)); stateless
streamable HTTP in MCP 2026-07-28
([transports](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports.md)); and Polly at
US$16 and US$30 per million characters ([pricing](https://aws.amazon.com/polly/pricing/)). The speech claims
match MDN's compatibility data 8.1.11.

Corrections (low):
- "Ohio not confirmed" for Web Functions is out of date: the
  [announcement](https://aws.amazon.com/about-aws/whats-new/2026/10/aws-lambda-web-functions/) lists US East
  (Ohio).
- "Node runtimes are retired sooner" is a matter of two months: `nodejs26.x` is deprecated on 30 Apr 2029 and
  `python3.13` on 30 Jun 2029. It weighs nothing either way.
- Polly gives 1 million neural characters a month free for the first 12 months. That is probably not available
  on the game's older account.

## 3. Server language (D2)

**The case for TypeScript:** record shapes are shared and checked by the compiler; there is one toolchain and
one test runner; the plugin later imports `core`; Node is first-class for streaming and Web Functions.

**The case for Python, which the plan understates:** in the first release the server needs no lesson logic. It
signs learners in and stores records. Slot filling and next-class choice run only on the phone. The
duplication the plan fears exists only once the plugin arrives, and D19 defers the plugin with no date and
open doubts about voice mode. Moving later costs no more than moving now. The session token is a hand-rolled
HS256 JWT (`app.py`), which TypeScript can verify unchanged, and the data model is being rewritten in either
language. `app.py` uses only the standard library: no npm supply chain and no major upgrades. The owner can read
it, and he is the only human who ever will. The duplication the plan does carry in phase 1 is the Python
validator against the TypeScript `core`, and changing the server's language does not remove it.

**My choice: (b) for now.** Keep the Python service, and make it a thin store that validates records against a
JSON Schema both languages read. Decide again together with D19, when a server-side consumer of lesson logic
actually exists. *Severity:* medium. Neither choice is fatal, but the recommendation rests on a future the plan
itself defers.

## 4. Underrated risks

**R1 (high). Voice leaves the phone today.** On Chrome and iOS, recognition sends the audio to Google or Apple
([MDN guide](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)). On-device
mode is not available on any phone browser. D16's "recordings stay on the phone" is therefore true of saved
takes but not of the microphone step. The voice is sensitive data under the new law. *Change:* the privacy
page and the consent text name recognition's processor, and D16 is settled before phase 2, not phase 3.

**R2 (high). The hand-off sends learner data to OpenAI.** It sends the name, facts and week in a URL, which
section 13.8 forbids without the owner's yes. The link is also fragile: `chatgpt.com/?q=` is undocumented.
OpenAI has not documented it, and it has been reported as a prompt-injection vector
([Tenable](https://www.tenable.com/security/research/tra-2025-22)). *Change:* make copy and paste the main path
and the `?q=` link a convenience. Get the owner's explicit decision on what goes into the hand-off.

**R3 (high). The plan contradicts itself on the AI provider.** Rule 6 bars learner data from "outside
services", but the triager reads her screenshots and the agents read exports. *Change:* name the AI provider as
a processor, decide what agents may see, and say so on the privacy page.

**R4 (medium). iOS.** Every iOS browser is WebKit, so "open it in Chrome" helps only on Android. WebKit has
tracked that recognition is unavailable in home-screen web apps
([bug 225298](https://bugs.webkit.org/show_bug.cgi?id=225298); current status not confirmed). That collides
with phase 6's install-to-home-screen, the plan's own answer to the seven-day storage purge. *Change:* add both
to the diagnostic page and the five-minute device check.

**R5 (medium). Voice quality decides the product.** Pre-generating Polly audio for the fixed text costs a few
dollars at most. It removes late-loading or missing voices and Android's silent WebView, and it caches for
offline use. Names stay on the phone's voice. *Change:* in phase 0, play both to the learners. D11 becomes an
informed decision instead of a default.

**R6 (medium). The lesson schema lives in three places:** the Python validator, Astro's collection schema and
the types in `core`, and the format is already at version 2. *Change:* one JSON Schema in `content/`, from
which the others are generated or which they read.

**R7 (low). Log retention.** CloudWatch keeps logs forever by default, and the plan sets no retention.
*Change:* set 30 days.

**R8 (medium). A separate AWS account is missing.** An Organization exists (README), and a member account is
free. It would remove most of section 13.4 and the shared-account blast radius. *Change:* add it as a
decision.

## 5. Process rules

**Will hold:** a worktree and a branch per line; a verdict tied to the commit's sha; never weakening a test;
the merge script as the only path to `main`; parallel lines only on separate paths; incidents as one line.

**Will be skipped in practice:**
- A separate test-writer for view work. *Fix:* keep it for `core` and the API; for views, the author writes the
  acceptance tests and the reviewer judges them.
- The reviewer's red-on-main check for UI changes.
- Reading "every slot combination" across 114 lessons.
- The two-week counter on the parallel limit.
- "Rollback rehearsed" for every T3 line.
- Owner looks for every visible change. In phase 2, almost every line is marked needs-owner. *Fix:* one
  weekly preview demo per phase, with per-line approval only for section 13.

**Missing:**
- **Content review has no human English check.** LLM reviewers and the owner are the only judges, and a
  beginner cannot report wrong English. That makes "the learner's word above all" false for correctness.
  *Fix:* the owner reads a sample of English per topic, or pays an occasional native reviewer (spending, so
  his call).
- **The partner's channel.** Filing GitHub issues needs an account with access to the whole private
  repository. *Fix:* an in-site "Avisar un problema" button that creates the issue on the server and attaches
  the diagnostic data.
- **A stop rule for agent loops**, and an Actions budget alarm.

## 6. Open decisions

- **Not really the owner's:** D13, D17 and D8 are defaults the coordinator can just apply. D14 is a fact.
- **Mis-ordered:** D16 must come before phase 2 (R1, R2). D2 should follow D19. D11 should be made in phase 0
  with evidence.
- **Missing:** a separate AWS account; whether the AI provider may see learner data; what goes into the ChatGPT
  hand-off; retention periods for events and logs; how the learner reports problems.

## Five changes before the owner sees it

1. Move the content plan's real tests, the diagnostic page and a Polly voice comparison into phase 0, on the
   proof of concept, before any foundation work.
2. Cut phase 1 to the minimum pipeline (F2), and replace generic sync with append-only records (F3).
3. Rewrite D16 and the privacy section: recognition sends audio to Google or Apple, the hand-off sends data to
   OpenAI, agents see issues. Settle them before phase 2.
4. Recommend (b) for D2 and tie the language question to D19.
5. Add the missing decisions (separate AWS account, AI processors, the learner's reporting channel) and a
   single lesson schema.

## Where I disagree with the recommended default

- **D2:** (b), not (a).
- **D11:** test generated audio now; do not default to the phone's voices.
- **D10 storage:** append-only plus versioned documents, not a general sync engine.
- **D5:** agree, but narrow needs-owner to section 13, plus a weekly demo.
- **D16:** keep the substance, but move it earlier and correct "no recordings off the phone".
- **D4:** agree on staging; previews can wait until more than one visible line runs at a time.

## Not verified

DynamoDB and Device Farm prices; whether WebKit's seven-day purge and bug 225298 still apply on current iOS;
the need for a tap on each page before speech plays; the model lineup in the methodology; whether
`chatgpt.com/?q=` works today; the free-plan request quota of CloudFront Free.
