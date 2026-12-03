# Roadmap: from the proof of concept to a first real release

Status: proposal for the owner, 3 Dec 2026, revised after the independent review (`review.md`). The first
version put a whole phase of pipeline ahead of the tests that could still change the product. This one starts
by finding out, on the page that already exists, whether the voice, the microphone and ChatGPT work for the
two learners, and builds nothing until that is known.

Phases are closed by exit criteria, not by dates. Sizes are in lines of work (one branch, one pull request
each) and are rough. D-numbers refer to `open-decisions.md`.

## Shape

```
Phase 0  Find out, on the proof of concept: real phones, real voices, real ChatGPT
   │        (nothing below is committed to before these results)
Phase 1  Smallest foundation: structure, checks, staging, a merge script
   │
   ├── Phase 2  The lesson, end to end, as a guest ──────┐
   ├── Phase 3  Accounts and durable progress ───────────┤   (2 and 3 overlap: different files)
   │                                                      │
   └── Phase 4  Lessons reviewed and proven               │
                (runs alongside from phase 0)             ▼
                                       Phase 5  Habit and progress
                                                          │
                                       Phase 6  First real release

Separate track, not in the first release: the ChatGPT plugin; AI on the server; recordings on the server.
```

## Phase 0. Find out

**Purpose:** answer, with the two learners and their own phones, the questions that could change what is
built. Everything here runs on the proof of concept and its current pipeline. About five small lines of work
and about two hours of the owner's time.

Work:

1. **A phone check page**: one plain file served beside the current page, no server changes. It shows what
   the phone offers (browser, whether it is an app's built-in browser, English voices, microphone
   recognition, storage), plays one phrase slowly and normally, and runs five lesson phrases through the
   microphone, counting what was heard. On iPhones it is opened twice: in Safari and from a home-screen icon,
   because recognition was reported unavailable there. Nothing is sent by itself; the learner shares the
   result from the phone's share menu.
2. **A voice comparison**: the same five phrases in the phone's own voice and in two generated voices (Amazon
   Polly, neural and generative), slow and normal, unlabelled. Each learner says which they understand best.
   Needs the owner's yes: it costs cents and uses a new AWS service (D11).
3. **The content plan's real tests** (its section 14), which need no new code:
   - ChatGPT's voice follows the script, speaks Spanish, says only the listed English, and waits through a
     five-second pause (three runs on the owner's phone).
   - The hand-off link opens with its full text on each phone, in the browser and in the ChatGPT app; if
     not, pasting does.
   - A learner gets the note back to the site, with someone beside them the first time.
   - Each learner reads ten respellings cold.
   - The avatars are shown to the older learner.
4. **Before the learners do any of it**, the owner tells them in his own words where their voice and their
   text go (`privacy.md`, section 3).
5. **A results page**, `docs/plan/phase0-results.md`: what was measured, on which phone, and what it decides.

Meanwhile, without committing to anything: the owner picks a design direction; lessons keep being written
and reviewed; the plugin study finishes; the decisions that block phase 1 are put to him.

What each result decides:

| Result | Consequence |
|---|---|
| Recognition hears fewer than half the phrases on a phone | "Lo dije en voz alta" is the default there; the microphone step is built last, and small |
| The phone's English voice is missing, poor, or loses to the generated one | Generated audio enters phase 1 as part of the build, and the lesson format gains audio files (D11) |
| The page opened inside another app is silent | The check for it, and a way out, are built into the first view |
| Recognition fails from the iPhone home-screen icon | No "add to home screen" prompt on iPhones; guest data is treated as short-lived there |
| ChatGPT's voice breaks the script or interrupts pauses more than once | The spoken class is labelled "en prueba" or held back (content plan, decision 4); the plugin gains weight |
| The link does not carry the text | Copy and paste is the main path; the link is dropped |
| A learner cannot return the note alone | Two taps ("¿Cómo te fue?") become the default |
| Respellings are misread | That rule of the content spec is fixed before more lessons are reviewed |
| A learner cannot get through the current lesson with help | Stop. The lesson design is the problem, not the software |

Exit criteria:
1. The results page exists, with every row above answered for both learners or marked "could not test" with
   the reason.
2. The owner has read it and said go, change, or stop.
3. The decisions that block phase 1 are answered.

Owner's decisions at this gate: **D11** voice source, on evidence; **D16** and **D24** what learners are told
and what the hand-off may contain; **D23** what AI agents may read; **D22** a separate AWS account; **D1**
stack; **D4** staging; **D5** how releases are approved; the design direction; the content plan's defaults.

## Phase 1. Smallest foundation

**Purpose:** the least machinery that lets several agents change the product safely. About eight lines.

Work:
- Repository structure, pinned toolchain, the import rule between packages.
- The shared logic package, starting with what the content already defines and tests: slot filling, topic
  matching, the hand-off text, the note parser. One lesson-format definition that the validator, the build
  and the logic all read (`architecture-options.md`, section 9).
- Checks on pull requests: types and lint, unit tests, the content validator, the API's tests, the build, one
  browser walk-through as an Android phone and as an iPhone, the accessibility scan.
- One staging copy of the site (in the new AWS account if D22 says so), applied by hand with the owner as the
  stacks are today.
- One workflow on merge: build once, deploy to staging, check, deploy the same files to production, check
  that both report the merged commit. Versioning switched on for the site's bucket.
- A small merge script: the only way onto `main`.
- An empty shell with the chosen design's tokens and fonts.
- Generated audio in the build, only if phase 0 says so.

Left out on purpose, and when each would come back:

| Left out | Instead | Comes back when |
|---|---|---|
| Rewriting the account service in TypeScript | It stays in Python | The plugin is decided (D19), if at all |
| A preview address for every pull request, and a second role for GitHub | The owner looks at staging | Two visible changes need his look separately, or a second person reviews |
| A store of releases, function aliases, automatic rollback | Reverting the commit redeploys the previous state; bucket versioning as a safety net | Before anyone beyond the first testers is invited, or after a revert that took too long |
| Infrastructure changed by the pipeline, and a third role | Applied by hand with the owner | The stacks change more often than about monthly |
| Screenshot comparisons at four widths | Screenshots at 360 px attached to the pull request; a weekly look by the owner | The design has settled and a visual break has actually reached learners |
| A size and speed budget | The build prints the lesson page's size | A slow phone shows a problem |
| A rehearsed rollback for each sensitive change | One revert drill on staging | A new kind of change (the first data migration) |

Exit criteria:
1. A trivial change goes from issue to production through the methodology's path, and nobody pushed to `main`.
2. A revert was practised once on staging.
3. The owner opened staging on his phone.
4. The TypeScript logic passes all the content's test vectors and agrees with the Python validator on every
   content file; there is one lesson-format definition.
5. The proof of concept still works at its address.

Owner's decisions at this gate: **D6** how learners sign in, **D9** what is measured and for how long,
**D10** who may see a learner's records, **D25** the in-site report button.

## Phase 2. The lesson, end to end, as a guest

**Purpose:** the product's core, on real phones. This is where the product is proven or not.

**Starts only when D16 is settled**: the first lesson view already uses the microphone and the hand-off.

Work (about 15 to 20 lines): first steps and topic matching; the lesson's steps; the learner's phrases; what
the site knows about the learner; the hand-off and the note coming back; voice and microphone behind their
fallbacks, shaped by phase 0; working without signal; the accessibility floor; the sentences of the privacy
notice at the moments they apply; "Avisar un problema" if D25 says so.

Exit criteria:
1. **Each of the two learners completes session 1 of their own topic on their own phone, without help, with
   the owner watching.** What they stumbled on is written down.
2. No open issue of the class "blocks learning".
3. All pull-request checks are green, including one walk-through without a connection.
4. The five-minute real-phone check passes on both phones, and the phase 0 tests were repeated on the new
   views.
5. The new site replaces the proof of concept at the root address, and reverting restores the old one.

Owner's decisions at this gate: the cutover; what the watched lessons change in the content plan (**D15**).

During this phase the owner sees progress once a week on staging, not per change (methodology, section 5).

Risk to watch: on iPhones a guest's progress can vanish after a week away. Testers should know.

## Phase 3. Accounts and durable progress

**Purpose:** what a learner does is never lost and is theirs. Runs alongside phase 2; it touches the server
and storage, not the lesson views.

Work (about 8 lines, most of them tier T3): a new table; append-only records and two small documents
(`architecture-options.md`, section 8); Google sign-in switched on; invitation links if D6 says so; moving a
guest's progress into an account, with one sentence of notice; deleting an account; the privacy page; events;
log retention.

Exit criteria:
1. Progress survives a new phone and a cleared browser, shown by a person doing it.
2. Deleting an account removes every item of that account, shown by a count before and after on staging.
3. The owner and one learner have each signed in on a real phone.
4. The privacy page is live, matches `privacy.md`'s inventory, and the owner has accepted its words.
5. A restore from point-in-time recovery was tried once on staging.

Owner's decisions at this gate: switching sign-in on and inviting the first learner; **D7** registering the
domain, best done before sign-in goes live; whether the lawyer's answers are needed first (**D16**).

## Phase 4. Lessons reviewed and proven

**Purpose:** enough good lessons that "it is about me" is true for the people invited. It runs beside
everything else from phase 0: content lines touch only content files.

The first round is being written now: the content plan assigns 114 lessons to six authors. Written is not
reviewed, and reviewed is not proven.

1. The four twelve-session topics are reviewed first, then the learners' other topics, then the rest. A topic
   that has not passed review shows as "pronto" and cannot be started.
2. Both language reviews of the methodology's section 9 for every lesson that goes live.
3. A person's reading of the English: the owner's sample, and a paid native reader if he chooses (**D15**).
4. New topics afterwards by evidence: what learners typed that matched nothing.

Exit criteria:
1. The topics agreed for the first release (**D20**) are live, each lesson having passed the validator and
   both language reviews. Everything else is marked "pronto".
2. The person's sample was done for each of the first topics.
3. Both learners reached the first checkpoint (session 6) of their own topic; what was odd was fixed.
4. The content plan's last real test (the past tense, a week after session 8) was run when a learner got
   there.
5. No open content issue.

## Phase 5. Habit and progress

**Purpose:** a reason to come back tomorrow, and an honest picture of progress, as the north star and the
content plan describe.

Work (about 12 lines): the home view with today's class; the two-tap daily contact log; recall of earlier
phrases spread over days; the checkpoints; "moments" in the learner's own words; the week's strip; the
learner's own before-and-after recording, kept on the phone only and behind its own yes.

Exit criteria:
1. Both learners used the site on at least four days in each of two consecutive weeks without being asked to,
   **or** the owner has decided what that absence means and what changes. This is about the product, not the
   code; it is here so that a finished feature list is not mistaken for success.
2. Each learner has recorded at least one moment in their own words.
3. Nothing shown to a learner is a score of their voice, a level or a ranking.
4. The recall schedule's logic is covered by tests on fixed dates.

Owner's decisions at this gate: whether to start the plugin (**D19**), and with it the server's language
(**D2**).

## Phase 6. First real release

**Purpose:** safe to invite people beyond the first two.

Work (about 10 lines): the final name and address everywhere (**D7**); icons, and "add to home screen" only
where phase 0 showed it does no harm; a manual accessibility pass with a screen reader and enlarged text;
alarms and a cost alert (**D21**); branch protection (**D3**); whichever pipeline pieces left out of phase 1
have earned their place; the invitation flow; a help page; a "what is new" note in Spanish.

Release checklist (all true):
1. Every exit criterion of phases 0 to 5 still holds.
2. A revert and a data restore were each tried within the last month.
3. The last five merges each reached production without a manual step or a failed check.
4. No open "blocks learning" or content issue; no incident without its line.
5. The privacy page matches what the code stores (a reviewer compared them with `privacy.md`).
6. The real monthly AWS bill was read and is what was expected.
7. The address, the name and the sign-in screen show the product's name, not placeholders.

Owner's decision: **go or no-go**, and who is invited first (**D20**).

## Not in the first release

| Left out | Why | Reopened by |
|---|---|---|
| The ChatGPT plugin | Its study is still running; it needs an authorization server, the largest sensitive piece in sight | The study's verdict and phase 0's ChatGPT results, then D19 |
| AI on the site's server | Costs per use and sends learner text to a third party | The owner |
| Recordings stored on the server; pronunciation scores | The voice as sensitive data; scores too noisy to show honestly | A lawyer's answer and D16 |
| Twelve sessions for every topic | The content plan gives twelve to four topics and three to the rest | What learners ask for |
| A second interface language, dark mode, native apps | No user needs them yet | A real request |

## What could change this plan

- **Phase 0 shows speech on the site is not usable on a learner's phone.** Then the site teaches by reading,
  listening and self-report, and the spoken part rests on ChatGPT; the plugin moves up.
- **A learner cannot get through session 1 unaided in phase 2.** Then phase 2 does not close, and the lesson
  design goes back to the content plan before more lessons are reviewed.
- **Agents collide or `main` breaks repeatedly in phase 1.** Then one code line at a time, as in the game
  project, until the cause is understood.
