# Independent review of the plan

Reviewer: a different model from the plan's author, 3 Dec 2026. I read all of `docs/plan/`, the README, and from
the main checkout `north-star.md`, `decisions.md`, `content-plan.md`, `index.html`, `backend/app.py`, `infra/`
and `ci.yml`. I checked the facts against the npm and PyPI registries and the official pages linked below.

**Verdict: sound in direction, oversized in phase 1.** The facts are accurate and honestly hedged, and the stack
is defensible. But the pipeline, the process and the data model carry a larger project's ceremony into a
two-learner product. They also put a whole phase of infrastructure ahead of the tests that could still change
the product: voice, recognition and ChatGPT on the learners' phones.

## 1. Fit and proportion

**F1 (high). The plan builds the machine before it tests the product.**
- *Evidence:* phase 1 is 12 to 15 lines of pipeline before any lesson view exists. Yet the content plan's real
  tests (section 14: ChatGPT voice, recognition, cold respellings) can run today on the proof of concept with
  `validate_content.py --prompt`.
- *Change:* run them, with the diagnostic page, in phase 0, and gate phase 1 on their results.

**F2 (medium). The pipeline has more ceremony than the site needs.**
- *Evidence:* three GitHub roles, a release store, automatic rollback, a plan-and-apply infrastructure job and
  screenshot baselines at four widths. The plan's own section 6 argues against this.
- For a static site, a revert plus S3 versioning is a rollback. The stacks change a few times a year, so
  applying them by hand with the owner, as today, is safer than a third and more powerful role. Agents will
  rubber-stamp the screenshot baselines.
- *Change:* phase 1 keeps only the checks on pull requests, one staging stack that also serves previews, a
  version check, a small merge script and S3 versioning. The rest is deferred until needed.

**F3 (medium). The sync engine is more general than the data needs.**
- *Evidence:* section 8 proposes versioned records with tombstones, last-writer-wins sync, an IndexedDB queue
  and migrations, for "one learner, mostly one phone". Logs, milestones, notes and checkpoints are append-only;
  only settings and the profile can conflict.
- *Change:* append-only items, plus one conditional write on a version number for the mutable documents.

**What the simplest version loses:** previews per pull request and one-click rollback. Both are cheap to add
later.

## 2. Factual accuracy

**Confirmed:**
- Package versions and ranges: Astro 7.4.14 (Node 22.23.4 or later; majors on 3 Dec 2024, 10 Mar 2026 and
  22 Jun 2026); Svelte 5.60.0; SvelteKit 3.4.1; Vite 8.4.1; Vitest 5.1.2; Playwright 1.65.2. TypeScript's latest
  is 7.0.2, while the Astro and Svelte checkers declare support only up to 6
  ([npm](https://www.npmjs.com/package/@astrojs/svelte)). MCP SDKs 1.32.2 and 2.3.0.
- AWS: the Lambda deprecation dates ([runtimes](https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html)).
  Web Functions run Node 24 and 26, with `python3.15` in preview
  ([page](https://docs.aws.amazon.com/lambda/latest/dg/web-functions-runtimes.html)). The CloudFront Free plan
  allows 5 behaviours and 3 plans per account, with no access logs and no header policies
  ([flat-rate](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html)).
  Polly costs US$16 and US$30 per million characters ([pricing](https://aws.amazon.com/polly/pricing/)).
- GitHub: US$12 of Actions compute
  ([billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)); protected branches
  in private repositories only on Pro ([plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)).
- Elsewhere: the Chilean law starts on 15 Oct 2027
  ([Carey](https://www.carey.cl/se-publica-ley-que-posterga-la-entrada-en-vigencia-de-la-ley-de-proteccion-de-datos-personales-al-15-de-octubre-de-2027-y-amplia-el-consejo-directivo-de-la-agencia)).
  Custom GPTs retire on 11 Dec 2026
  ([FAQ](https://help.openai.com/en/articles/20001519-custom-gpt-retirement-and-migration-faq)). MCP 2026-07-28
  uses stateless HTTP POST
  ([transports](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports.md)). The speech
  claims match MDN's compatibility data 8.1.11.

**Corrections (low):**
- "Ohio not confirmed" is stale: the
  [announcement](https://aws.amazon.com/about-aws/whats-new/2026/10/aws-lambda-web-functions/) lists Ohio.
- "Node runtimes retire sooner" means two months (Node 26 on 30 Apr 2029, Python 3.13 on 30 Jun 2029), which
  is irrelevant.

## 3. Server language (D2)

**For TypeScript:** record shapes the compiler checks on both sides, one toolchain, a plugin that later imports
`core`, and first-class streaming.

**For Python, which the plan understates:**
- The first release's server holds no lesson logic. It only signs learners in and stores records.
- The duplication the plan fears starts only with the plugin, and D19 defers the plugin indefinitely.
- Porting later costs no more than now. The session token is a hand-rolled HS256 JWT that TypeScript verifies
  unchanged, and the data model is rewritten in either language.
- `app.py` uses only the standard library: there is no npm supply chain and no major upgrades.
- The owner, the only human reader, reads Python.
- The real phase 1 duplication, the Python validator against TypeScript `core`, is not touched by this
  choice.

**My choice: (b).** Keep the Python service as a thin store that validates records against one JSON Schema.
Revisit together with D19. *Severity:* medium. The recommendation rests on a future the plan itself defers.

## 4. Underrated risks

**R1 (high). Voice already leaves the phone.**
- *Evidence:* on Chrome and iOS, recognition sends the audio to Google or Apple
  ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)), and no
  phone browser offers on-device mode. So D16's "recordings stay on the phone" is false for the microphone
  step, and the voice is sensitive data under the new law.
- *Change:* the privacy text names the processor, and D16 moves before phase 2.

**R2 (high). The hand-off sends name, facts and week to OpenAI in a URL.**
- *Evidence:* section 13.8 forbids this without the owner. `chatgpt.com/?q=` is also undocumented and has been
  reported as a prompt-injection vector ([Tenable](https://www.tenable.com/security/research/tra-2025-22)).
- *Change:* make copy and paste the main path and the link a convenience. The owner decides what the hand-off
  contains.

**R3 (high). The rules contradict themselves about the AI provider.**
- *Evidence:* rule 6 bars learner data from outside services, yet the triager reads her screenshots.
- *Change:* name the AI provider as a processor and state what agents may see.

**R4 (medium). iOS.**
- *Evidence:* every iOS browser is WebKit, so "open in Chrome" helps only on Android. WebKit tracked
  recognition as unavailable in home-screen web apps ([bug 225298](https://bugs.webkit.org/show_bug.cgi?id=225298);
  current status unknown). That collides with phase 6's install-to-home-screen, the plan's own answer to
  Safari's seven-day purge.
- *Change:* add both to the diagnostic page and to the device check.

**R5 (medium). Voice quality decides the product.**
- *Evidence:* Polly audio for all the fixed text costs a few dollars. It removes missing or late voices and
  silent WebViews, and it caches for offline use.
- *Change:* play both to the learners in phase 0, so D11 is decided on evidence.

**R6 (medium). The lesson schema lives in three places** (Python, the Astro collection, `core`), and its
format is already at version 2.
- *Change:* one JSON Schema in `content/`.

**R7 (medium). Missing: a separate AWS account.** An Organization exists, and a member account is free. It
removes most of section 13.4.

**R8 (low). No log retention is set.** CloudWatch keeps logs forever by default. Set 30 days.

## 5. Process rules

**Will hold:**
- a worktree per line;
- a verdict bound to the commit's sha;
- never weakening a test;
- a merge script as the only way to `main`;
- parallel work on separate paths only;
- one-line incidents.

**Will be skipped:**
- A separate test-writer and the red-on-main check for view work. *Fix:* keep them for `core` and the API.
- Reading every slot combination of 114 lessons.
- The two-week counter on the parallel limit.
- A rehearsed rollback for every T3 line.
- The owner's look at each visible change: in phase 2 almost every line would wait for him. *Fix:* a weekly
  preview demo, with per-line approval only for section 13.

**Missing:**
- **A human check of the English.** Only LLMs and the owner judge it, and a beginner cannot report wrong
  English, so "the learner's word above all" does not cover correctness. *Fix:* the owner reads a sample per
  topic, or an occasional paid native reviewer (his call).
- **The partner's channel.** GitHub issues need an account that sees the whole repository. *Fix:* an in-site
  "Avisar un problema" button that files the issue on the server with the diagnostic data attached.
- **A stop rule for agent loops**, and an Actions budget alarm.

## 6. Open decisions

- **Not really the owner's:** D8, D13 and D17 can be the coordinator's defaults, and D14 is a fact.
- **Mis-ordered:** D16 must come before phase 2, D2 should follow D19, and D11 belongs in phase 0.
- **Missing:** a separate AWS account; whether the AI provider may see learner data; the contents of the
  hand-off; retention of events and logs; the learner's reporting channel.

## The five changes before the owner sees it

1. Move the real tests, the diagnostic page and a Polly comparison into phase 0, on the proof of concept.
2. Cut phase 1 to the minimum pipeline (F2), and replace generic sync with append-only records (F3).
3. Rewrite D16 and the privacy section to cover the recognition processors, the hand-off to OpenAI and what
   agents see. Settle them before phase 2.
4. Recommend (b) for D2, tied to D19.
5. Add the missing decisions and a single lesson schema.

## Where I disagree with the recommended default

- **D2:** (b).
- **D11:** test generated audio now.
- **D10 storage:** append-only plus versioned documents.
- **D5:** agree, with needs-owner narrowed to section 13.
- **D16:** move it earlier and correct its claim about recordings.
- **D4:** staging yes; previews can wait.

## Not verified

- the DynamoDB and Device Farm prices;
- whether the seven-day purge and bug 225298 still hold on current iOS;
- whether speech plays only after a tap on the same page;
- the methodology's model lineup;
- whether `?q=` works today;
- whether the game's account still gets Polly's free tier.
