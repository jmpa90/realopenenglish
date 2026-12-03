# The plan for the real build

Proposal of 3 Dec 2026, written for the owner to decide on and revised once after an independent review by a
different model. Nothing here is in force until he agrees, and nothing has been built.

| Read | For | Time |
|---|---|---|
| [`open-decisions.md`](open-decisions.md) | What the owner has to decide, in the order it is needed. Start here | 5 min |
| [`roadmap.md`](roadmap.md) | Phases from the proof of concept to a first release. Phase 0 is tests, not building | 5 min |
| [`privacy.md`](privacy.md) | Every place a learner's data goes, a draft notice in Spanish, questions for a lawyer | 10 min |
| [`methodology.md`](methodology.md) | How the work is run: roles, delegation, review, learners' reports, lessons, what never happens without the owner | 15 min |
| [`architecture-options.md`](architecture-options.md) | Four options for the build, one recommendation, the best case against it | 15 min |
| [`cicd.md`](cicd.md) | The pipeline: what runs today, the smallest that is enough, what was left out | 5 min |
| [`review.md`](review.md) | The independent review this revision answers | 10 min |

In four lines:

- **First, find out.** Before anything is built, the two learners try the voice, the microphone and ChatGPT
  on their own phones, on the page that exists. The results decide what is built.
- **Build:** a static site (Astro 7 with Svelte 5 for the interactive parts), lesson logic in one
  framework-free TypeScript package, the existing Python account service kept, on the AWS setup that exists.
- **Work:** one change is one branch and one pull request; a different model reviews; a merge script is the
  only way onto `main`; the same build goes to staging and then production.
- **Privacy:** the learner's voice and the hand-off text already leave the phone. They are named, and the
  learner is told before each.

## Response to review

Every finding in `review.md`, and what was done with it. "Changed" means the plan now says what the reviewer
asked; "held" means it does not, with the reason.

| Finding | Response |
|---|---|
| F1. The plan builds the machine before it tests the product | **Changed.** Phase 0 is now the real-device tests, a phone check page and a voice comparison, on the proof of concept. Nothing later is committed to before its results (`roadmap.md`) |
| F2. The pipeline has more ceremony than the site needs | **Changed.** Phase 1 keeps checks on pull requests, one staging copy, build once and deploy twice, a version check, a merge script, bucket versioning. Per-change previews, the release store, automatic rollback, pipeline-applied infrastructure, two extra roles, screenshot baselines and the size budget are out, each with the event that brings it back (`cicd.md`, section 6) |
| F3. The sync engine is more general than the data needs | **Changed.** Append-only items for what happened, two small documents written under a version number, one query to read. A short send-later list on the phone stays, because a lesson finished without signal must not be lost (`architecture-options.md`, section 8) |
| Correction: Lambda Web Functions in Ohio | **Corrected**; the announcement lists Ohio |
| Correction: Node runtimes retire sooner | **Removed**; the difference is two months |
| D2. Keep Python and decide with the plugin | **Changed.** The reviewer is right: the first release's server holds no lesson logic, so nothing is duplicated until the plugin, which this plan defers. A tripwire reopens the question before any lesson logic is written on the server. **Held, a detail:** the service checks the envelope of what it stores, not a JSON Schema, so that it keeps having no dependencies |
| R1. Voice already leaves the phone | **Changed.** `privacy.md` says so first; the learner is told before the first microphone use; D16 is settled before phase 2 |
| R2. The hand-off sends name and facts to OpenAI in an address; make copy and paste the main path | **Changed:** what it carries is the owner's decision (D24), free text is dropped from it, and the learner sees it before the first send. **Held:** the link stays first, with copy beside it, until phase 0 shows whether it works on their phones. Both paths send the same text to the same company; the link is one tap fewer, and for the older learner each extra step is where a class is lost. The reported injection risk is about links made by strangers; here the site makes the link for its own user. If the link proves unreliable, copy becomes the main path |
| R3. The rules contradict themselves about the AI provider | **Changed.** Agents' rule 6 and section 13.8 are reworded; what agents may read is section 8 and D23 |
| R4. iOS: no way out to another browser; recognition from the home screen | **Changed.** Both are in the phone check and in the architecture notes; "add to home screen" now depends on the result |
| R5. Voice quality decides the product; test generated audio | **Changed.** Phase 0 plays both to the learners; D11 is decided on that |
| R6. The lesson format lives in three places | **Changed.** One JSON Schema under `content/schema/`, read by the validator, the build and the logic (`architecture-options.md`, section 9) |
| R7. A separate AWS account | **Added** as D22, recommended yes, and cheapest now because nothing needs migrating |
| R8. No log retention | **Changed.** 30 days for logs, 12 months for events (D9) |
| Will be skipped: a test-writer and red-on-main for views | **Changed.** Kept for shared logic, the server and sensitive lines only |
| Will be skipped: reading every slot combination | **Held, and made precise.** It was never every combination: it is every option inside every phrase that uses it, one line each, which the validator already prints. It is the only check that catches an option that breaks a sentence, reviewers are agents, and budget is not the constraint. The reviewer now quotes the number of lines read |
| Will be skipped: the two-week counter on parallel work | **Changed.** Three lines at most; one at a time after a collision |
| Will be skipped: a rehearsed rollback for every sensitive line | **Changed.** Written every time; tried on staging the first time a kind of change is made |
| Will be skipped: the owner's look at each visible change | **Changed.** A weekly look at staging; only section 13 waits for him |
| Missing: a human check of the English | **Added.** The owner's sample per topic, and a paid native reader at his choice (D15) |
| Missing: the partner's channel | **Added** as D25: "Avisar un problema" inside the site |
| Missing: a stop rule for agent loops | **Added** (methodology, standing rule 10 and the coordinator's matching rule) |
| D8, D13, D17 are not the owner's; D14 is a fact | **Changed.** They are now coordinator defaults he can overrule, with D12 and D18; D14 is asked as a fact |
| Mis-ordered: D16, D2, D11 | **Changed.** D16 before phase 2, D11 in phase 0, D2 with D19 |
| Missing decisions: AWS account, AI provider, hand-off contents, retention, reporting channel | **Added:** D22, D23, D24, D25. Retention is inside D9 rather than a decision of its own |
| D4: staging yes, previews can wait | **Changed** |
| D5: narrow needs-owner to section 13 | **Changed** |
| D10 storage: append-only plus versioned documents | **Changed** (F3) |
| The reviewer's own "not verified" list | Kept in the plan's lists. Phase 0 tests three of them: the iPhone home-screen case, speech after a tap, and whether the hand-off address works |

What was not reviewed and still has not been: the Spanish of the draft notice in `privacy.md`, and the legal
questions, which no model should settle.

These files live on the branch `docs/methodology`; `main` was not touched.
