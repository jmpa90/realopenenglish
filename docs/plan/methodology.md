# Working methodology

Status: proposal for the owner, 3 Dec 2026, revised after the independent review (`review.md`), which found
several rules that would be skipped in practice; those were cut or narrowed rather than kept as decoration.
Nothing here is in force until he agrees. Where a point depends on a
decision of his, it names the decision in `open-decisions.md` (D1, D2, …).

It borrows from the way the owner already runs his game project (a coordinator, single-purpose agents, an
independent reviewer, a merge tool that nobody bypasses, one-line incident notes) and drops what was specific to
that project. The differences are deliberate: this is a small web product on GitHub Actions, so the pull request
is the pipeline, and several changes can be in flight at once as long as they do not share files.

## In short

1. The owner decides what the product is, anything that costs money, touches data or opens access, and the
   plan itself. The coordinator decides technical matters inside the plan. Agents decide how to do one task.
2. The coordinator delegates everything and believes nothing it has not seen checked: green checks on the
   exact commit, a verdict from a reviewer on a different model, and a passing check on production.
3. One change is one branch, one worktree and one pull request. For logic and the server, tests are written
   first by someone other than the author. No test is ever weakened.
4. Changes may run in parallel only when they touch different files. They land one at a time, through a merge
   tool that is the only way onto `main`.
5. The same build goes to staging, is checked there, then goes to production; if a check fails the pipeline
   stops and the coordinator reverts.
6. Lessons have their own path: a machine check, two language reviews, a person's sample, and the learner's
   word above all of them.
7. The learner's issues are answered the same day, in plain Spanish, with at most one question, and are never
   closed silently.
8. The owner is asked in batches, each question with a recommended answer; some answers may default after 48
   hours, and the ones that matter never do.
9. An incident gets one line, not a new rule. A rule is added only if a reviewer can check it in a minute.

## 1. Roles and who decides what

| Role | Who | Decides | Never does |
|---|---|---|---|
| Owner | The owner | Product direction and scope; everything in section 13; the stack and plan in `docs/plan/`; go or no-go at each roadmap gate; pedagogy points the content spec marks "unsure"; what becomes a standing rule | Read diffs, run commands, test scripts |
| Learner | The owner's partner (and later other invited learners) | Nothing technical. She reports what she sees and says whether a fix worked for her | Receive technical questions or English |
| Coordinator | The main AI session | Technical matters inside the agreed plan: task breakdown, order, which agent, model and effort, when a change is ready to merge, when to roll back | Implement, research at length or review in its own session; touch anything in section 13 without the owner |
| Agents | Sessions the coordinator starts | How to do the one task in their brief | Widen their scope; merge; talk to the owner or the learner |

Agent kinds, each with one job:

- **Researcher**: answers a question with sources. Output is a document, not code.
- **Test-writer**: turns a brief's acceptance criteria into failing tests, before the author starts.
- **Author**: makes the failing tests pass. Never weakens a test.
- **Reviewer**: a different model from the author. Checks the work independently, one round.
- **Content author** and **content reviewers**: lessons, not code (section 9).
- **Designer**: the design system and view designs (today on `design/system`).
- **Verifier**: checks production after a deploy and reads long logs so the coordinator does not have to.
- **Triager**: reads new issues, classifies them and drafts the Spanish reply.

Languages: code, documentation, commits, briefs and reports are in English. The site, the lessons'
explanations, issue replies and everything said to the owner are in Spanish.

## 2. Delegation rules

The coordinator's context is the scarce resource; money is not. So:

1. **Delegate by default.** The coordinator delegates anything that needs reading more than about five files or
   200 lines, writing any code or lesson, running anything that takes over a minute, or reading a log.
2. **What the coordinator does itself:** read handoffs, verdict lines and check results; write briefs; land
   reviewed work with the merge tool; write the owner's summaries and question batches; keep the status issue.
3. **One task per agent, one agent per task.** An agent that finds a second problem reports it; it does not fix it.
4. **Research before building when a fact is in doubt.** A researcher answers it first, with links. Authors do
   not look up library behaviour from memory: frameworks here have had major releases within the last year.
5. **Background, not foreground.** Long work runs in background sessions; the coordinator checks within a
   minute that each actually started.

### Model and effort

Budget is not a constraint, so choose up, not down: a weak result costs the coordinator a rework loop, which is
the expensive thing. The rule is by tier; the names are those available in December 2026 and will go stale.

| Work | Tier | Today | Effort |
|---|---|---|---|
| Coordination; architecture and research synthesis | Most capable | Fable 5.2 | high |
| Sensitive code (section 4, tier T3): author and reviewer | Most capable, two different models | Fable 5.2 and Opus 5.5 | high; xhigh for the review |
| Normal code with failing tests already written | Strong | Opus 5.5 | high |
| Reviews of normal code | Strong, different model from the author | Fable 5.2 or Opus 5.5 | high |
| Lessons and their language review; Spanish replies to the learner | Most capable (language quality is the product) | Fable 5.2, reviewed by Opus 5.5 | high |
| Hard debugging (a failure nobody can explain) | Most capable | Fable 5.2 | xhigh |
| Mechanical sweeps: renames, formatting, link checks, screenshots, summarising logs | Fast | Sonnet 5.5 or Haiku 5.5 | medium |

- Set effort explicitly: defaults differ by model (Opus 5.5 and Haiku 5.5 default to medium).
- `max` only when the owner asks for it.
- "A different model" means a different model id in a different session, never the author's session reviewing itself.
- If a strong model fails a task twice, do not retry a third time with the same brief: the brief is the problem.

Source for the lineup and effort levels: Anthropic's model documentation as packaged with the coordinator's
tooling (cached 3 Nov 2026). Not re-checked against the live site tonight.

### How a brief is written

A brief is short, testable and self-contained. A brief longer than its acceptance list is a warning sign. The
coordinator writes it into the line's GitHub issue and pastes it whole into the agent's first message, so the
agent needs nothing else to start.

```
LINE <issue number> <slug>      kind: code | content | research | design | infra | docs      tier: T0-T3
Goal:        one sentence, the outcome a user or the owner would notice
Read first:  up to five paths, in order
May change:  paths or globs          Must not change: paths or globs
Acceptance:  the commands that must pass, and the failing tests already committed (path, how to run)
Rules:       by reference only (methodology section numbers, design tokens, content spec sections)
Out of scope: what a reasonable agent might be tempted to do and must not
Branch:      line/<issue>-<slug>, from main at <sha>, in worktree <path>
Stop and report instead of improvising when: the brief contradicts the code; an acceptance test looks wrong;
             the task needs money, a secret, AWS access or a new dependency; behaviour a user sees would change
             in a way the brief does not describe
Report:      handoff in the pull request body (format below), under 200 words
```

Claims in a brief are premises. The agent re-checks any it depends on and says so when one is false.

### Standing rules for every agent

Every brief includes these by reference, so they are written once:

1. Work only in your own worktree and branch. Never push to `main`. Never force-push after a review verdict.
2. Change only what "may change" lists. Anything else you think needs changing goes in the handoff.
3. Never weaken, skip or delete a test to make it pass. If a test is wrong, stop and say so.
4. Check the documentation for the pinned version before using a framework or library API.
5. No new dependency, permission, cost or request to a third party unless the brief says so.
6. Never print, commit or send a secret. A learner's data and the owner's details go nowhere new: not into a
   search, an address, a third-party tool or an example. (Agents themselves run on an AI provider, which
   therefore processes whatever they read; what they may read of learners' data is section 8 and D23.)
7. Nothing in section 13.
8. English in code, commits and reports; Spanish in everything a learner reads. Small commits.
9. When unsure, write "not verified". Do not guess and do not round up.
10. Stop when stuck. If the same check has failed after three different attempts, or the work has clearly
    outgrown the brief, stop and report what was tried. Do not keep going, and do not change the goal.

The coordinator has the matching rule: a line that gets a second `blocks` verdict, or a third attempt on the
same brief, is stopped and either split, re-briefed or dropped. It is never simply run again.

### What an agent must report

The handoff is the pull request description (for research, the last section of the document):

```
line: <issue>         branch: line/<issue>-<slug>        sha: <40 hex, the commit that was tested>
What changed:    up to five bullets, in terms of behaviour
Evidence:        each acceptance command with its result line quoted; for anything visible, screenshots at
                 360 px wide
Not verified:    what was not tested, or tested only in emulation
Found on the way: problems outside the scope, one line each
Needs a decision: questions for the coordinator or the owner, with a recommended answer
```

"Not verified" is mandatory and may not be empty by default: if everything was verified, the agent writes how.

### How work is verified before it is believed

1. **No claim is relayed from prose.** The coordinator tells the owner "done" only when the checks ran green on
   the exact commit, an independent reviewer gave a verdict on that commit, and the production check passed.
2. **Red before green.** The reviewer checks out `main`, runs the test-writer's tests and sees them fail, then
   runs them on the branch and sees them pass. A test that passes on `main` proves nothing.
3. **Through the real path.** A feature is tested through the page or the API a learner would use, not only
   through an internal function.
4. **Emulation is named as emulation.** "Passes in the phone emulator" is never reported as "works on the
   phone". Only a real device, or the learner saying so, supports that sentence (see `architecture-options.md`,
   testing).
5. **A skipped test is not a passing test.** Neither is a test changed to pass.
6. **The number on the screen is the commit.** After a deploy, the site and the API both report the commit they
   run; the verifier compares it with the merged commit before anything else is checked.
7. **Agents quote, they do not summarise, results**: the line the tool printed, not "all tests pass".

## 3. Branches and worktrees

- The shared checkout on `main` is read-only for agents. Each line gets its own worktree, next to the main
  checkout, on its own branch: `git worktree add --no-track <path> -b line/<issue>-<slug> <main sha>`. The
  `--no-track` matters: a branch that tracks `main` invites an accidental rebase or push to it.
- Branch names: `line/<issue>-<slug>` for work that will merge; `spike/<slug>` and `design/<slug>` for
  explorations that may never merge. One branch has one owner agent at a time.
- Nobody pushes to `main`, and nobody force-pushes a branch that has a review verdict. Work reaches `main` only
  through the merge tool in section 5. On the current GitHub plan this is a rule, not a lock: GitHub refuses
  branch protection for this private repository (checked today; see D3).
- Push early: a branch that exists only on one machine does not exist. Push at least at every handoff.
- **Parallel work is allowed when the paths do not overlap.** Each brief declares "may change". The coordinator
  keeps the list of active lines and their paths in the status issue (section 7) and does not start a line
  whose paths overlap an active one.
- **Shared files have one writer at a time.** Dependency manifests and lockfiles, CI workflows, `infra/`, the
  design tokens, the public interface of the shared logic package, the content spec and the content validator:
  a line that touches any of these runs alone on those files.
- **Landing is always serial.** One merge at a time; the next branch is brought up to date with `main` and
  re-checked before it lands.
- At most three code lines in flight. After a merge conflict or a broken `main`, one at a time until the
  cause is understood. Content lines for different topics and research lines do not count toward the limit.
- When a line lands or is abandoned, its worktree is removed and its branch deleted in the same session. An
  abandoned branch gets one line in the status issue saying why.

## 4. Risk tiers

The tier decides how much process a line gets. The coordinator assigns it in the brief.

| Tier | What | Process |
|---|---|---|
| T0 | Documentation, research, plans | Author, automatic checks. Review only if the document will drive decisions |
| T1 | Lesson content | Section 9 |
| T2 | Normal code: views, components, shared logic, tests, build | Author and reviewer. For shared logic and the server, a test-writer first. For views, the author writes the browser test with the view |
| T3 | Sign-in and sessions, stored learner data and its migrations, deletion, `infra/`, CI workflows, permissions, anything about privacy or consent | T2 with a test-writer, the most capable models on both sides, the security checklist in the review, the way back written in the pull request, and the owner told before it lands. Items in section 13 also need his yes |

The security checklist for T3 reviews, each answerable in about a minute:

1. Every route that reads or writes a learner's data takes the account from the session, never from the request.
2. Requests that change anything are refused when they come from another site; session cookies cannot be read
   by scripts and travel only over HTTPS.
3. Input is limited in size and checked against the record's schema. No text from a user or a lesson is ever
   placed in a page as markup.
4. Secrets come from the parameter store. None appears in code, logs, error messages or what the browser gets.
5. Each permission added is listed in the pull request and is the narrowest that works; no wildcards.
6. A data change is reversible or made in two compatible steps; deletion removes everything and was tested.
7. Nothing new is collected, logged with personal content, or sent outside this stack.
8. The way back is written down. It is tried on staging the first time a kind of change is made (the first
   deploy, the first change to stored data), not every time.

## 5. The path of a change, from idea or issue to production

1. **Intake.** An issue from the learner or the owner, or the coordinator's own next roadmap item. The triager
   classifies learner issues (section 8). Ideas that change what the product does go to the owner in the next
   question batch; they are not built on the coordinator's own judgement.
2. **Brief.** The coordinator opens a line issue with the brief, tier and paths, and creates the branch and
   worktree.
3. **Failing tests**, for shared logic, the server and every T3 line. The test-writer commits tests that fail
   for the right reason and pushes. Views skip this step: a separate test-writer for a screen that does not
   exist yet is ceremony, and would be skipped.
4. **Authoring.** The author makes them pass, runs the fast checks locally while working, pushes, and opens a
   pull request whose body is the handoff. The author then stops.
5. **Checks on the pull request.** GitHub Actions runs what `cicd.md` lists: types, lint, unit tests, content
   validation, the server's tests, the build, a browser walk-through in phone emulation, the accessibility
   scan.
6. **Independent review.** A reviewer on a different model checks out the commit and answers, in this order:
   where a test-writer was used, do the new tests fail on `main` and pass here; does the change do what the
   brief's goal says, through the real path; did it change anything outside "may change"; for anything visible,
   does it meet the design
   system and the accessibility floor; for T3, the security checklist. One round. The reviewer fixes small
   things itself with new commits, and writes a comment whose first line is
   `verdict: ok sha:<40 hex>` or `verdict: blocks sha:<40 hex>`, followed by at most ten lines of reasons.
7. **The owner's look is weekly, not per change.** Once a week the coordinator sends him the staging address
   and three or four sentences on what is new to look at. What he dislikes becomes new lines. Only lines that
   touch section 13 are marked `needs-owner` and wait for his yes before landing. (What the product does is
   settled earlier, at intake; how it looks follows the design he accepted.)
8. **Landing.** The coordinator runs the merge tool on the pull request. The tool refuses unless the verdict is
   `ok` for the pull request's current commit, all checks are green on that commit, the branch contains the
   current `main`, and a `needs-owner` line has the owner's approval recorded. It squash-merges. This tool is
   the only way onto `main`.
9. **Deploy.** The merge triggers the pipeline: build once, deploy to staging, check, deploy the same files to
   production (D4, D5).
10. **Production check.** Automatic: both the site and the API report the merged commit; a short browser test
    walks the main path as a guest. Then the verifier runs the line's own acceptance check against production.
11. **The way back.** If a check fails the pipeline stops; the coordinator reverts the merge, which redeploys
    the previous state, records an incident and tells the owner in the next summary (at once if learners were
    affected). Reverting code never needs reverting data, because data changes are made in two compatible
    steps (`cicd.md`, section 4).
12. **Close.** The coordinator closes the line issue, answers any linked learner issue in Spanish (section 8),
    updates the status issue and removes the worktree. A change a learner would notice carries its own line
    for the "what is new" note, in Spanish and in her words, inside the same pull request.

The merge script and staging do not exist yet; building them is phase 1 of the roadmap. Until then, and
through phase 0, the proof of concept keeps its current path (tests, then deploy on push to `main`).

## 6. Definition of done

A line is done when all of its column is true, not when its author says so.

| Kind | Done means |
|---|---|
| Code (T2, T3) | Where tests were written first, they were seen failing on `main` and pass on the branch. All pull request checks green on the landed commit. Reviewer verdict `ok` on that commit. Deployed, and production reports that commit. The acceptance check passes on production. Anything a learner sees was looked at in phone emulation at 360 px and its real-device status is stated honestly. No new dependency, permission or cost without a recorded decision. Status issue updated; a "what is new" line included if a learner would notice |
| Content (T1) | Section 9: validator `OK`, both language reviews `ok`, every option of every slot read inside every phrase that uses it, a person's reading of a sample, live on the site, and the lesson opens and completes on production |
| Infrastructure (T3) | The template change was reviewed; it was applied with the owner present, from the merged commit; the stack matches the repository; the way back and the cost effect were stated first |
| Research | The question is answered with sources and dates; what could not be verified is listed; a recommendation and the best argument against it are given |
| Design | Delivered as files the build can use (tokens, components gallery, assets with licences), checked at the agreed widths and against the accessibility floor, and accepted by the owner |
| Learner issue | Section 8: fixed on production, answered in Spanish, and she confirmed or seven days passed |

## 7. Status notes and continuity

Coordinator sessions end and new ones start without memory. Three places carry the state, and no others:

- **One pinned GitHub issue, "Status"**, for what changes daily: the lines in flight with the paths each may
  change, what is blocked on the owner, what the next session should do first. The coordinator edits it
  directly; it needs no commit, and the owner can read it on his phone.
- **GitHub issues and pull requests**: the backlog and the work in flight.
- **`README.md`** for what changes rarely: what is live, how the repository is laid out, and the owner's
  standing instructions, each dated and attributed. It changes through a normal line, like any file on `main`.

A new coordinator session starts by reading the status issue, the README, the open pull requests and issues,
and the list of worktrees, before doing anything. It ends by updating the status issue.

## 8. The learner's issues

Today she files issues in Spanish from two GitHub templates ("Algo no funciona", "Tengo una idea"). She is not
technical and is doing the project a favour each time.

**The channel should change** (D25). GitHub issues need an account that can see the whole private repository,
which holds plans and papers about the learners themselves. The plan is a button inside the site, "Avisar un
problema": she writes or dictates a message, and the server files the issue with the phone's capabilities
attached. Until it exists the templates stay, and she is told that an AI assistant reads what she sends.

**Triage**, at the start of every coordinator session and at least daily while work is active:

| Class | Meaning | What happens |
|---|---|---|
| Blocks learning | She cannot do today's class, lost her progress, cannot get in | A fix line starts at once, ahead of everything else |
| Wrong content | A lesson teaches something wrong or odd | A content fix line the same day; wrong teaching is the worst defect this product can have |
| Annoyance | It works but something is confusing, slow or ugly | A fix line in the normal queue |
| Idea | Something the site could do | Logged and thanked; goes to the owner in the next question batch. Not built without him |
| Question | She is asking how something works | Answered directly; if the site should have made it obvious, also an annoyance |

Problems are fixed without waiting for the owner, unless the fix would change what the product does or touches
section 13. This follows the README ("the coordinator reads and resolves them"). What the owner himself notices
while trying the site is logged as an issue the same way; when it is a matter of taste or direction rather
than a defect, the coordinator confirms what he wants before starting work.

**Answering**, always in Spanish, in plain words, informal "tú", short:

- First reply in the same session the issue is read: thank her, say back in one sentence what was understood,
  say what happens next.
- At most one question, and only if the fix depends on it. Prefer something she can tap over something she
  must describe. Never ask for anything technical (no "consola", no "caché", no version numbers). A screenshot
  is the most that may be asked. The planned diagnostic page (`architecture-options.md`, testing) exists so
  that the question can be "abre esta página y toca Enviar".
- Never blame her, never explain the cause in technical terms, never promise a date.
- Replies are signed as the project's assistant, so she knows it is not her partner typing. With the in-site
  button, the answer reaches her inside the site.

Examples of the tone:

```
¡Gracias por avisar! Entiendo que al tocar el micrófono no pasó nada y no pudiste seguir con la clase.
Lo estamos revisando hoy. Te escribo aquí mismo cuando esté arreglado.

Ya está arreglado. Si abres la página de nuevo, el botón del micrófono debería funcionar; y si el
micrófono falla otra vez, ahora puedes seguir igual con "Lo dije en voz alta". ¿Nos cuentas si te funcionó?

¡Buena idea! La anoté. Estas ideas las conversamos antes de construirlas, así que te cuento aquí qué decidimos.
```

**Closing.** An issue is closed only with a comment, never silently. A problem: when the fix is live and
verified on production, comment what changed in her words and how to see it, label it `listo-para-probar`, and
close it when she confirms or after seven days without a reply, saying she can answer to reopen it. An idea:
when it ships, or when the owner declines it, with a kind sentence saying why. Labels in use: `problema`,
`idea`, `contenido`, `en-curso`, `listo-para-probar`, `esperando-respuesta`.

**What agents may read** (D23). A report a learner sends, with its screenshots, is read by the triager and
whoever fixes it; that means the AI provider processes it, and learners are told so (`privacy.md`). It goes
no further: not into searches, public pages, examples or other tools. Agents do not read learners' records in
the database. If a fix seems to need one learner's data, the coordinator asks the owner, who asks the
learner.

Proposed addition: a third template, "Algo de la clase está raro", for lesson errors, so that content problems
arrive labelled.

## 9. Lessons are not code

Lessons are written ahead of time as files, because no AI runs on the site. Their quality is the product, a
compiler cannot judge them, and a wrong sentence taught as right is worse than a crash. They get their own path.
The design is in `docs/content-spec.md` and the author's brief in `docs/content-authoring.md` (both on `main`).
`docs/content-plan.md`, which settles the debate papers (a twelve-session spine, 114 lessons in six authors'
batches), was in the main checkout but not yet committed when this was written. This section only sets the
process around them and does not repeat them.

1. **Unit of work:** whole topics. An author owns every lesson of the topics in its batch, so no file has two
   authors, on its own branch (`line/<issue>-content-<batch>`). Content lines for different topics run in
   parallel freely: they touch different files.
2. **Authoring:** a content author on the most capable model, working only from the spec, the brief, the two
   example lessons and the pronunciation lexicon. It may not edit the catalogue, the validator, the hand-off
   templates or the page; if one of them blocks it, it reports.
3. **Machine check:** `tools/validate_content.py` must print `OK`. It checks format, limits, banned grammar
   by lesson number and consistency. It cannot hear, and it cannot tell natural from stilted.
4. **Two independent language reviews**, different model from the author, in parallel, one round each, both
   reading the lessons as rendered by the validator: every option of every slot inside every phrase that
   uses it. That is one line per option, not every combination, and it is the only check that catches an
   option that breaks a sentence ("Me gusta los números"). The reviewer quotes the count of lines read.
   - *English*: is each sentence something an American would say; is anything untrue for some learners; did a
     past tense or third-person verb slip in; do the exercises have exactly one right answer.
   - *Chilean Spanish and pronunciation*: does the Spanish read as a Chilean would say it; do the respellings
     follow the spec's sound rules and the lexicon; are the remarks free of grammar jargon.
   Each ends with the same verdict line as a code review. Reviewers fix small things themselves.
5. **A person reads the English.** Models and the owner are the only judges of correctness, and a beginner
   cannot report English that is wrong: "the learner's word" covers what is confusing, not what is incorrect.
   So for the first topics the owner reads one lesson of each on staging (about two minutes) before it goes
   live, and he may add an occasional paid native reader for a sample (D15).
6. **Landing and release** work as for code: the merge tool, then the pipeline. A lesson is live when it is in
   the lesson index on `main`. There is no separate publishing step.
7. **Identifiers are permanent.** Once a lesson is live, its id, its phrase ids and its slot ids never change,
   because learners' saved progress points at them. Wording can be corrected. A learner's own saved phrases
   are stored filled in, so a later correction does not rewrite their history.
8. **Changes to the rules are code.** The spec, the validator, the lexicon and the hand-off templates affect
   every lesson; a change to them is a T2 line, runs alone, and re-validates all content.
9. **Reality outranks review.** A learner's report that something is odd beats any reviewer's `ok`. Such a
   report becomes a content fix the same day and, if it reveals a pattern, a proposed change to the spec.
10. **Pedagogy is the owner's.** Agents may argue it and one may write up the outcome (as `docs/debate/` and
    the content plan do), but what a lesson teaches, in what order and at what size stands only until the
    owner or a real learner says otherwise. The content plan lists the eight assumptions that only a real
    test can settle and the decisions it leaves to him; those tests come before more lessons are written on
    the same assumptions.

## 10. How decisions are recorded

- **One log, `docs/decisions.md`**, newest last: the date, who decided, the decision in a sentence or two, in
  the owner's words where possible, and what it replaces. This file was started tonight in the main checkout
  with the working name; this plan adopts it rather than adding a second place.
- An entry is never rewritten. A change of mind is a new entry that names the one it replaces.
- A decision that needs more than a few lines (the options that lost and why, what would reopen it) gets a
  page under `docs/decisions/`, linked from its line in the log. Most will not need one.
- The coordinator records its own technical decisions in the same log, marked as its own, only when they bind
  later work (a library choice, a naming scheme, a data format).
- `docs/plan/open-decisions.md` lists what is still open. When one is answered, its entry goes into the log
  and it leaves the open list, in the same line of work.
- Standing instructions about how the owner wants the project run stay in the README, dated and attributed,
  as today.

## 11. How the owner is asked

The owner is often on a phone. He gets short summaries and batched questions, never a stream.

- **Batched.** Questions accumulate and are asked together, at most five at a time, at a natural pause (a gate,
  the end of a working session). Work that does not depend on the answers continues.
- **Each question** is one sentence in Spanish, two to four options, the recommended one first and marked, one
  line on what it blocks, and nothing else. Background goes in a linked document, not in the question.
- **Through the question widget** where the session has one, so that he answers with a tap.
- **Defaults.** If he does not answer within 48 hours, the recommended option is taken and recorded as
  "default applied". This never applies to section 13, nor to the plan he asked to agree before anything
  is built (stack, language, pipeline): those wait for him however long it takes. The question says which
  kind it is.
- **Not asked:** anything the coordinator can decide technically; anything already decided; the same question
  twice. If a decision turns out wrong, the coordinator says so and proposes the change, rather than quietly
  working around it.
- **Summaries** to the owner: what is live now that was not before, what is waiting for him, what went wrong.
  No test output, no file names unless he asks.

Example:

```
¿Qué hacemos con la página de prueba mientras construimos la nueva?
1. Dejarla funcionando, solo con arreglos, hasta que la nueva la reemplace (recomendado)
2. Cambiarla por un aviso de "pronto"
3. Seguir mejorándola en paralelo
Bloquea: nada. Si no respondes en 48 h aplico la 1.

¿Cómo entran los alumnos que no usan Google?
1. Enlace personal de invitación que tú les mandas (recomendado)
2. Solo Google
3. Código por correo
Bloquea: la fase de cuentas. Esta espera tu respuesta: no aplico nada por defecto.
```

## 12. Incidents

- An incident is anything that reached learners or `main` and should not have: a broken deploy, lost progress,
  a wrong lesson that went live, a rule in this document that was skipped, an agent that touched what it should
  not have.
- **First restore, then understand.** Roll back or switch off before diagnosing.
- **One line** in `docs/incidents.md`: date, what happened, what was done. Longer analysis only when the owner
  asks for it.
- **An incident does not create a rule.** The owner decides what becomes a rule, and a new rule is accepted
  only if a reviewer can check it in under a minute. Otherwise it stays an incident line. Rules that cannot be
  checked are not followed, and a growing rulebook is itself a cost on every agent's context.
- **The owner hears at once**, not in a batch, when learner data was exposed or lost, when money was spent
  unexpectedly, or when something outside this project's AWS stack was touched.

## 13. Never without the owner

No agent and no default timeout may do any of these. The coordinator asks, waits, and records the answer.

1. **Spending.** Any new paid service, plan or upgrade (a GitHub plan, a domain, a device-testing service,
   generated audio, a paid AI API), and any change expected to raise the AWS bill.
2. **Names and addresses.** Buying or pointing a domain, DNS, the public name, anything that presents the
   product to the outside.
3. **Deleting data.** Learner accounts or records, database tables, buckets or their history, backups, the
   point-in-time recovery setting. Also any migration that cannot be undone.
4. **Anything outside this project's AWS stack.** The AWS account is shared with the game. Nothing that is not
   this project's own stacks and parameters is read for curiosity, changed or deleted; no account-wide or
   organisation-wide setting is touched; no other region is used. A separate AWS account for this project
   (D22) would turn most of this rule into a wall instead of a promise.
5. **The keys to the pipeline.** The identity provider and deploy roles that let GitHub act in AWS, and their
   permissions. The pipeline never changes what the pipeline is allowed to do.
6. **Secrets.** They are never printed, pasted into chat, committed or sent to an agent. Secrets that only the
   owner can obtain (the Google client secret) are set by him on his own machine.
7. **Opening the doors.** Turning on sign-in, inviting a learner, making the repository public, letting search
   engines index the site, publishing a plugin.
8. **Learners' privacy.** The privacy text and consent wording; collecting any new kind of data; any use of
   recordings; letting anyone, the owner included, see a learner's personal content; any **new** place a
   learner's data goes. `privacy.md` lists where it goes already (the browser's maker for the microphone,
   OpenAI for the hand-off, GitHub and the AI provider for reports); adding to that list, or to what the
   hand-off carries, is his decision.
9. **Speaking for him.** Forms, applications and messages to third parties in his name, and any message to the
   learner outside the report channel.
10. **Rewriting history.** Force-pushing `main`, deleting another agent's branch or worktree, removing tests.
11. **Third-party code that runs for learners.** Any script, font or asset loaded from someone else's server.

## 14. What was not carried over from the game project, and why

- A separate pipeline repository with its own queue and merge judge: GitHub Actions and pull requests do this
  job here.
- Handoff files and review files in the tree: the pull request body and a review comment hold the same facts
  without adding files to every change.
- "One code line at a time": that rule came from collisions in a very large codebase. Here parallel lines are
  allowed under the path rule of section 3, with a low starting limit that is earned upward.
- Kept as they are: the reviewer is a different model and does one round; the reviewer first proves the tests
  fail on `main`; nobody merges by hand; never weaken a failing test; an incident is a line, not a rule;
  questions to the owner are batched with a default.
