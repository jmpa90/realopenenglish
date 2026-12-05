# The lesson generator

When a learner's interest has no topic of its own (their classes use the generic `my-interest`), the site can write
sessions 1 to 3 of a new topic for it with Claude, check them with the same validator CI uses, have them reviewed
against the authors' checklist, and publish them for every learner with that interest. The generic topic stays as it
is: the generator only ever adds.

**It is off until the owner stores an API key** (see "Turning it on and off"). Off, every route answers `{"on": false}`,
the worker does nothing and the page is exactly as before.

## How it works

1. **The page reports the interest** once (`POST /api/interest`, with the `x-roe` header): the interest row the learner
   matched, or the free text when nothing matched. It never waits for the answer.
2. **The API** (`backend/app.py`, `backend/interest.py`) normalises the text to a key (`me gusta la astronomía` →
   `astronomia`), rejects anything that is not a hobby or a job (names, sex, drugs, weapons, politics, English itself,
   too long), rate-limits per IP (6 an hour) and per guest id (4 a day), dedupes on the key, checks the spend cap and
   a daily limit of new interests (25), and queues `{"key"}` on SQS.
3. **The worker** (`backend/generator/worker.py`, a Lambda fed by the queue, at most 2 at a time):
   - *screen*: a short, cheap call (effort low, no cache) decides whether the text is a hobby or a job and gives the
     topic id (`gen-<slug>`) and Spanish name. Two texts with one slug share one job.
   - *write*: Claude Opus 5.5 (adaptive thinking, effort high, streaming) writes the three sessions as one
     ```json block, described by a JSON Schema at the end of the system prompt. It is not sent as structured output:
     compiled, that schema is too large for the API ("The compiled grammar is too large"). An answer that does not
     parse is a repair round like a validator error; only the short screening call uses structured output. Its system prompt is the authors' brief, the spec and plan excerpts, six example lessons and the
     lexicon (about 34k tokens, cached for an hour). It may decline.
   - *validate*: `tools/validate_content.py` itself (packaged, not copied) runs on a scratch copy of `content/`
     with the new topic in it (`backend/generator/checks.py`). Errors go back for repair, up to 3 rounds. The validator's warnings about the
     topic (a respelling CMUdict disagrees with, a new word above its unit's level) go along in a repair the errors
     caused and never cause a round of their own; a set is published with the warnings that remain, and the owner's
     email lists them. The package carries a subset of CMUdict, so a word outside it is not compared.
   - *review*: a separate pass (effort medium) against the reviewer checklist. The reviewer either approves, with a
     short list of nits (exact text and its replacement, applied mechanically and validated again; a nit the
     validator refuses is dropped), or rewrites the set, which is validated and reviewed again. **A topic is published
     only when the validator and the reviewer both pass.** Not approved after 2 rounds, it ends as `failed-review`:
     nothing is published and the owner gets an email.
   - *publish*: lessons and lexicon go to `content/generated/<topic>/`, the topic joins
     `content/generated/catalogue.json` (a DynamoDB lease serialises writers), the job is marked ready and the
     owner gets an email.
   Only the interest text reaches Claude: nothing about the learner.
4. **The page** loads `content/generated/catalogue.json` with the catalogue (a missing file changes nothing). New
   learners whose words match a generated topic get it like any topic. A learner who reported the interest sees
   "Estamos preparando clases sobre …" on home while it is written, then "Tu clase de … está lista" with
   *Usar* / *Seguir como antes*. Using it changes only the next class, never one in progress; the topic replaces
   the generic one for the sessions it has, and the generic one comes back after them. Home checks once a minute
   while open (15 times at most per visit).

## What a generated lesson may say (the owner's rule, 3 Dec 2026)

All the generator knows is that a learner named an interest. **Its lessons are about liking the topic or being
interested in it, never about a life the learner did not describe.** "I like bees", "I love honey", "My favorite part
is the honey", "I don't like the stings", "I want to learn about bees", "I want to see a hive", "I'm a big fan" and
plain facts ("Bees make honey") are fine. A phrase that states or presupposes something about the learner's life
(having, owning or keeping something, doing, making, growing, selling, using or playing it, how often, working at
it, being a beekeeper or a beginner, where they live, their family, money or skill) is refused, even with a "not yet"
option. It holds for jobs too ("I'm interested in nursing", not "I work in a hospital"). Three places enforce it:

- *the writing prompt* (`GENERATOR_RULES` in `prompts.py`) states it above the brief, the spec and the example lessons,
  and frames sessions 1 to 3 as liking, what it is like, and what the learner wants to see or learn. The writer no
  longer receives the interest row's `do` ("keep bees"), only its `thing`;
- *the reviewer* (checklist item 5) treats an assumed life as a reason to rewrite, never a nit;
- *the validator* (`check_assumed_life` in `tools/validate_content.py`, only for topics whose id starts `gen-`) reads
  every statement with every option of its slots and refuses "I have / own / keep / work / live / grow / make /
  sell / use / play / eat …" (also after don't, can, can't or a frequency word), "I'm a …" unless it is a fan or a
  lover, and "my …" unless it is "my favorite" or "my name". The check is narrower than the rule; the reviewer covers
  the rest. The hand-made topics are not held to it: learners pick those from a list that says what they are about.

## Rule versions and regenerating a topic

Each job records the rules it was written under (`version`; `GEN_VERSION` in `backend/interest.py`, shared by the
API and the worker; 1 = the first rules, 2 = the rule above). Published topics are never rewritten on their own: a
topic written under an older version is written again only when its id is in `REGENERATE` (each one is a paid
generation the owner approved) **and** a learner reports its interest. Then the API queues the request again with
`regen`, and the worker restarts that topic's job from the beginning with the same interest, without the screening
call. The old lessons stay on the site until the new set passes the validator and the reviewer and replaces them;
if the new set is not published (failed, not approved, declined), the old topic is withdrawn and learners get the
generic topic. A topic already written under the current version is never written again. Today `REGENERATE` holds
only `gen-beekeeping`; to approve another, add its id and push, then report its interest once.

Every published topic also gets `content/generated/<topic>/meta.json` (rules version, publish date, the estimated
cost of the set, calls, repairs and reviews), so the cost can be checked from the site.

States of a request: `queued`, `running`, `ready`, `declined`, `failed`, `failed-review`, `capped`, `withdrawn`. A request or job
stuck for an hour is queued again the next time a learner asks about it. A request or topic that `failed` (a call
the API rejected, a draft still invalid after the repairs) starts again from the beginning when a learner reports
the interest an hour or more later; `declined` (not a hobby or job, or refused) stays declined. Error messages from
the API are stored whole (up to 1500 characters, with anything shaped like a key removed).

## Spend

- The worker estimates the cost of every response from its `usage` (per iteration, when the server-side fallback
  served part of it) and adds it to `spend#YYYY-MM` in DynamoDB.
- **The month's cap is US$ 20** (`MONTHLY_CAP_USD`). No new interest starts with less than US$ 2 left, and no call
  starts unless its worst case (US$ 1.5) fits under the cap. At the cap jobs stop as `capped` and learners keep the
  generic topic. The count restarts on the 1st (UTC).
- One topic may cost at most US$ 8 (`TOPIC_BUDGET_USD`).
- Expected cost per topic (Opus 5.5: US$ 4 in, 20 out, 0.20 cache read per million tokens; a 1-hour cache write is
  twice the input price): the write is about 34k prompt tokens written to the cache (≈ US$ 0.27) plus 15–25k output
  tokens with thinking (≈ US$ 0.30–0.50); a review that approves is ≈ US$ 0.10–0.20; each repair or review with
  fixes ≈ US$ 0.35–0.55. **Typically US$ 0.8–1.2 a topic, US$ 3 in a bad case**: 15 to 25 topics a month under the cap.
  The owner's email shows the real figure for each topic.

## Turning it on and off (the owner, from a phone)

**On:**
1. Open console.anthropic.com and sign in. Go to *Settings → API keys → Create key*, name it `ya-entendi`, and copy
   it. (Also worth setting: *Settings → Limits*, a monthly spend limit of US$ 20 as a second guard.)
2. Open the AWS console, region **US East (Ohio) us-east-2**. Search **Parameter Store** (Systems Manager →
   Parameter Store). Open `/realopenenglish/anthropic-api-key` → *Edit*. In *Value* paste the key (leave the type
   *SecureString*) → *Save changes*.
3. It is on within 5 minutes. Nothing else to deploy.
4. Only if the key is not scoped to a workspace (the API then answers 400 asking for the `anthropic-workspace-id`
   header, and the owner gets an email saying so): copy the workspace ID (`wrkspc_…`, Claude Console → Settings →
   Workspaces) into the String parameter `/realopenenglish/anthropic-workspace-id`. The worker sends it as the
   `anthropic-workspace-id` header through the SDK's default headers; `unset` or no parameter sends nothing.

**Off:** the same parameter → *Edit* → value `unset` → *Save changes*. Within 5 minutes nothing new starts; topics
already published stay. Deleting the parameter also turns it off. A rejected or revoked key sends the owner one
email (at most every 6 hours) and jobs wait.

## Withdrawing a topic

Every "new topic" email carries a link (valid 90 days) to a page with a *Retirar este tema* button, and an
`aws sqs send-message` command for later. Withdrawing removes the topic from the generated catalogue and deletes its
files; learners who had it go on with the generic topic.

## Notifications

SNS topic `realopenenglish-generated`, with the owner's address subscribed by email (the subscription must be
confirmed once from the email AWS sends). It receives every new topic and the key alerts. The address lives only in
the subscription; if it must become configurable, keep it in SSM `/realopenenglish/owner-email`, never in the
repository.

**Standing rule: every notification reaches the owner's inbox.** Learner email is out of scope today; any future
email to a learner must BCC the owner.

## Where things are

| What | Where |
|---|---|
| API routes | `backend/app.py` (`/api/interest`, `/api/admin/withdraw`), `backend/interest.py` |
| Worker | `backend/generator/` (`worker.py`, `llm.py`, `prompts.py`, `checks.py`, `awsio.py`) |
| SDK pin | `backend/generator/requirements.txt` (anthropic 2.16.0, hashes, Lambda python3.13 x86_64) |
| Package | `tools/build_worker.py` (CI deploys it on every push) |
| Tests | `backend/generator/test_worker.py` (Claude mocked; `fixtures/lesson_set.json` is a valid answer, rewritten by hand under rules version 2) |
| Rules version | `backend/interest.py` (`GEN_VERSION`, `REGENERATE`, `stale`) |
| Infra | `infra/site.yaml`: `GeneratorQueue` (+ dead letters), `WorkerFunction`, `WorkerEvents`, `GeneratorTopic` |
| Page | `js/logic.js` (`mergeGenerated`, `genReport`, `genFirst`), `js/app/generated.js` (`genCard`, `genCheck`) |

What only a real key can verify: that the prompts give lessons that pass the validator without many repairs, the
real token counts and cost, refusals and fallbacks as the API sends them, and the end-to-end path from a learner's
report to the email.
