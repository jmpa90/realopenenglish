# Roadmap: from the proof of concept to a first real release

Status: proposal for the owner, 3 Dec 2026. Phases are closed by exit criteria, not by dates. With agents doing
the building, the slow parts will be the owner's decisions at each gate and the learners' time, so the gates
are kept few and the questions at each are listed in advance (D-numbers refer to `open-decisions.md`).

No dates are given. Sizes are in lines of work (one branch, one pull request each) and are rough.

## Shape

```
Phase 0  Close the proof of concept and agree the plan
   │
Phase 1  Foundation: pipeline, structure, an empty shell that deploys and rolls back
   │
   ├── Phase 2  The lesson, end to end, as a guest ──────┐
   ├── Phase 3  Accounts and durable progress ───────────┤   (2 and 3 overlap: different files)
   │                                                      │
   └── Phase 4  Lessons at breadth (starts when the       │
                content spec is accepted, runs alongside) │
                                                          ▼
                                       Phase 5  Habit and progress
                                                          │
                                       Phase 6  First real release
                                                          
Separate track, not in the first release: the ChatGPT plugin; AI on the server; recordings on the server.
```

The proof of concept stays live at the current address, with fixes only, until the cutover at the end of
phase 2 (D18).

## Phase 0. Close the proof of concept and agree the plan

**Purpose:** stop exploring, decide, and freeze what the build will stand on.

Work:
- Finish the explorations in flight: the design system (`design/system`), the name (`docs/naming`; a working
  name, "Ya Entendí", was chosen tonight), the plugin study (`spike/chatgpt-plugin`), the avatars
  (`assets/avatars`), and the lessons being written from the content plan.
- The content plan (`docs/content-plan.md`) settles the debate papers. The owner accepts or amends it and
  answers the four decisions it leaves to him (its section 15).
- Learn which phones and browsers the two learners use, and whether each has the ChatGPT app.
- Put the first batch of decisions to the owner.

Exit criteria:
1. The owner has answered the gate decisions below, and each answer is in the decisions log.
2. The design system is delivered in the form `architecture-options.md` section 14 asks for, and accepted.
3. The content plan and spec are accepted as the basis for the lessons, with the plan's open points either
   decided or explicitly parked.
4. The learners' phones and browsers are written down.
5. `docs/plan/` is on `main`, amended by the decisions.
6. The proof of concept is frozen: fixes only.

Owner's decisions at this gate: **D1** stack, **D2** backend language, **D3** branch protection, **D4** staging
and previews, **D5** how production deploys are released, **D13** how issue replies are signed, **D14**
supported phones (a fact to supply), **D17** the default delay for unanswered questions, **D18** what happens
to the proof of concept meanwhile. Also the design's acceptance and the content spec's.

## Phase 1. Foundation

**Purpose:** the methodology becomes machinery. Nothing a learner sees changes except one new page.

Work (about 12 to 15 lines; the pipeline steps are in `cicd.md`, section 12):
- Repository structure, pinned toolchain, the import rule between packages.
- The shared logic package, starting with what the content spec already defines and tests: slot filling, topic
  matching, the hand-off text, the note parser. It must pass the content's test vectors and agree with the
  Python validator on every content file.
- If D2 says so: the account service rewritten under black-box tests that the current one also passes.
- Staging, previews, build-once deploys, version reporting, rollback, the merge tool, pull-request checks.
- The design tokens and fonts wired into an empty shell with the site's layout.
- **The diagnostic page**, as the first real view. It is useful at once: it tells us what the learners'
  phones can do before a single lesson screen is designed around an assumption.

Exit criteria:
1. A trivial change goes from issue to production through every step of the methodology's section 5 in under
   30 minutes, and nobody pushed to `main`.
2. A rollback was rehearsed on staging and took minutes.
3. A preview address opened on the owner's phone.
4. The diagnostic page was opened on both learners' phones and the results are stored.
5. The TypeScript logic passes all content vectors; it and the Python validator agree on all content.
6. The account service passes its black-box tests on staging. No real account exists yet.
7. The proof of concept still works at its address.

Owner's decisions at this gate: **D6** how learners sign in, **D9** which events are measured, **D10** the data
model and who may see a learner's records, **D11** browser voices or generated audio (now informed by the
diagnostics), **D12** whether to pay for device testing.

## Phase 2. The lesson, end to end, as a guest

**Purpose:** the product's core, on real phones, with the lessons that exist. This is where the product is
proven or not; everything else serves it.

Work (about 15 to 20 lines): first steps and topic matching; the lesson's eight steps; the learner's phrases;
what the site knows about the learner; the hand-off to ChatGPT and the note coming back; voice and microphone
adapters with their fallbacks; working without signal; the accessibility floor; all text in Spanish.

Exit criteria:
1. **Each of the two learners completes lesson 1 of their own topic on their own phone, without help, with
   the owner watching.** What they stumbled on is written down.
2. No open issue of the class "blocks learning".
3. All pull-request checks are green, including the run without a connection.
4. The five-minute real-phone check passes on both phones.
5. The first seven of the content plan's real tests (its section 14) have been run with the owner and the
   learners: the tutor's obedience and patience in ChatGPT's voice, the note coming back, recognition on their
   phones, the respellings read cold, the link's length, the avatars. Each takes him under 20 minutes and has
   a stated consequence if it fails. The eighth (the past tense, a week after session 8) waits until a
   learner gets there, in phase 4.
6. The new site replaces the proof of concept at the root address (cutover), and the previous version can be
   restored by a rollback.

Owner's decisions at this gate: the cutover itself; what the real tests and two watched learners change in
the content plan (**D15**); whether the lesson is good enough to keep writing on the same assumptions.

Risk to watch: on iPhones a guest's progress can vanish after a week away (`architecture-options.md`, section
2). Until phase 3 lands, testers should know this, and nothing important should depend on it.

## Phase 3. Accounts and durable progress

**Purpose:** what a learner does is never lost and is theirs. Runs alongside phase 2; it touches the API,
storage and infrastructure, not the lesson views.

Work (about 10 to 12 lines, most of them tier T3): the new table and record shapes; sending and fetching
records; Google sign-in switched on; invitation links if D6 says so; moving a guest's progress into an account;
deleting an account; the privacy page; the measured events; export for the owner.

Exit criteria:
1. Progress survives a new phone and a cleared browser, shown by a person doing it.
2. Deleting an account removes every item of that account, shown by a count before and after on staging.
3. The owner and one learner have each signed in on a real phone.
4. The privacy page is live, lists everything stored and measured, and the owner has accepted its words.
5. A restore from point-in-time recovery was rehearsed on staging.
6. The owner has opened an export of his own records in a notebook.

Owner's decisions at this gate: switching sign-in on and inviting the first learner (methodology, section 13);
**D7** registering the domain, best done before sign-in goes live so that the sign-in address does not change
under real accounts; **D16** the privacy text, adults only, and whether to consult a lawyer before any
recording leaves a phone.

## Phase 4. Lessons at breadth

**Purpose:** enough good lessons that "it is about me" is true for the people invited. It runs beside
everything else: content lines touch only content files.

The first round is already being written: the content plan assigns 114 lessons to six authors tonight. Written
is not reviewed, and reviewed is not proven. So this phase is mostly about what happens to those files:

1. The four twelve-session topics are reviewed first (the plan's own order), then the learners' other topics,
   then the rest. A topic that has not passed review shows as "pronto" and cannot be started.
2. Both language reviews of the methodology's section 9 for every lesson that goes live.
3. The owner's sample reading for the first topics.
4. New topics afterwards by evidence: what learners typed that matched nothing, before anyone's guess.

Exit criteria:
1. The topics agreed for the first release (**D20**) are live: every lesson in them passed the validator and
   both language reviews. Everything else is marked "pronto".
2. The owner's sample reading was done for each of the first topics, and he has said when it can stop.
3. Both learners reached the first checkpoint (session 6) of their own topic; what was odd was fixed.
4. No open content issue.
5. The "Algo de la clase está raro" issue template exists and has been used at least once.

Owner's decisions at this gate: **D15** how much human reading continues; which topics get twelve sessions
next.

## Phase 5. Habit and progress

**Purpose:** a reason to come back tomorrow, and an honest picture of progress, as the north star and the
habits paper describe.

Work (about 12 lines): the home view with today's class; the two-tap daily contact log; recall of earlier
phrases spread over days; the checkpoint; recording and keeping "moments" in the learner's own words; a weekly
summary without guilt; the learner's own before-and-after recording, kept on the phone only.

Exit criteria:
1. Both learners used the site on at least four days in each of two consecutive weeks without being asked to,
   **or** the owner has decided what that absence means and what changes. This criterion is about the product,
   not the code; it is here so that a finished feature list is not mistaken for success.
2. Each learner has recorded at least one moment in their own words.
3. Nothing shown to a learner is a score of their voice, a level or a ranking.
4. The recall schedule's logic is covered by tests on fixed dates.

Owner's decisions at this gate: which numbers a learner sees (the habits paper recommends three counts and
their own recording); how milestones tie to the avatars; whether to start the plugin track (**D19**).

## Phase 6. First real release

**Purpose:** safe to invite people beyond the first two.

Work (about 10 lines): the final public name and address in place everywhere (**D7**); install-to-home-screen with
proper icons; a manual accessibility pass with a screen reader and enlarged text; the lesson page measured on
the slowest phone among the testers; alarms and a cost alert (**D21**); branch protection (**D3**); the invitation
flow; a help page; a "what is new" note in Spanish.

Release checklist (all true):
1. Every exit criterion of phases 1 to 5 still holds.
2. A rollback and a data restore were each rehearsed within the last month.
3. The last five merges each reached production without a manual step or a failed check.
4. No open "blocks learning" or content issue; no incident without its line.
5. The privacy page matches what the code stores (a reviewer compared them).
6. The real monthly AWS bill was read and is what was expected.
7. The address, the name and the sign-in screen show the product's name, not placeholders.

Owner's decision: **go or no-go**, and who is invited first (**D20**).

## Not in the first release

Kept out on purpose, each with the reason and what would bring it in:

| Left out | Why | Reopened by |
|---|---|---|
| The ChatGPT plugin | The documentation does not yet show it reaching voice mode or free plans; the study is still running | The study's verdict, then D19 |
| AI on the site's server | Costs per use and sends learner text to a third party | The owner |
| Recordings stored on the server; automatic pronunciation scores | Legal questions about the voice as sensitive data; scores too noisy to show honestly (habits paper) | A lawyer's answer and D16 |
| Twelve sessions for every topic | The content plan gives twelve to four topics and three to the rest | What learners ask for |
| A second interface language, dark mode | No user needs them yet | A real request |
| Native apps | The browser does everything needed | A limit that only an app removes |

## What could change this plan

- **The diagnostics show the phones' English voices are poor or missing.** Then generated audio (D11) moves
  from "later" into phase 2, with its cost.
- **A learner cannot get through lesson 1 unaided.** Then phase 2 does not close, and the lesson design goes
  back to the content spec before more lessons are written.
- **The plugin study shows voice works inside ChatGPT for the learners' plans.** Then the plugin may deserve to
  come before phase 5, because speaking is the centre of the product. That is the owner's call at that point.
- **Agents collide or `main` breaks repeatedly in phase 1.** Then the parallel limit drops to one code line at
  a time, as in the game project, until the cause is understood.
