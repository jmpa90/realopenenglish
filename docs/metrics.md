# Usage metrics: what is counted, where, and how the owner reads it

Owner decision (5 Dec 2026): privacy-friendly metrics, no cookies, no third parties. This page is the reference for
the beacon (`js/metrics.js`), the counters (`backend/metrics.py`, `backend/generator/tally.py`), the dashboard
(`backend/dashboard.py`) and the stack resources (`infra/site.yaml`, `MetricsTable`). The learner-facing text is
"Lo que contamos" in `privacidad.html`; change both together.

## The questions and where each answer comes from

| The owner asks | Counter | On the dashboard |
|---|---|---|
| How many people start | `milestone\|m=first_start` (and `open\|ret=new`, first visits) | hero tile, funnel |
| How many finish class 1 | `milestone\|m=first_class` | tile, funnel, cohort grid |
| Who comes back the next day | `milestone\|m=back_next_day` (opened on the calendar day after the first class) | tile, funnel, cohort grid |
| Who reaches week 2, 4, 8, 12 | `milestone\|m=week2..week12` (finished a class of that course week) | funnel, cohort grid |
| ChatGPT hand-off | `handoff` (the "open ChatGPT" button) | tile |
| PWA installs | `pwa_install` (`appinstalled`, or the first visit in standalone mode, which covers iOS); `open\|app=1` | tile |
| Which topics | `class_start\|topic=`, `class_done\|topic=` | ranked bars with completion |
| Which devices | `open\|dev=` | ranked bars |
| Where people get stuck | `left\|step=` (the screen a class was left on) against `class_start`/`class_done` | ranked bars |
| Coming back over time | `open\|ret=` (days since this phone's first visit) | ranked bars |
| Generator requests and failures | `gen_req\|state=` (API), `gen_out\|state=`, `gen_screen\|state=`, `gen_usd_e4` (worker); the month's spend from the existing `spend#YYYY-MM` | tiles, meter, bars, spend line |

## The event list (fixed; anything else is dropped by the server)

| Event | Sent | Properties |
|---|---|---|
| `open` | first open of the day on this phone | `dev`, `ret` (`new`, `d1`, `d2_6`, `d7_29`, `d30`), `app` (`0`/`1`) |
| `class_start` | a class starts (not when one is picked up again) | `dev`, `topic`, `wk` (1–12) |
| `class_done` | a class ends | `dev`, `topic`, `wk` |
| `left` | a class is left unfinished: "salir"/back to home, or found unfinished 30 minutes later | `dev`, `topic`, `step` (one of the player's screen types, or `end`/`other`) |
| `milestone` | once per phone each: `first_start`, `first_class`, `back_next_day`, `week2`, `week4`, `week8`, `week12` | `dev`, `m`, `cohort` (ISO week of the first class, `2026-W49`) |
| `handoff` | the ChatGPT button | `dev` |
| `pwa_install` | once per phone | `dev` |

`dev` is `android_phone`, `android_tablet`, `iphone`, `ipad`, `desktop` or `other`, read from the user agent on the
phone. `topic` is the catalogue id; every generated topic (`gen-*`) is counted as `gen`, because a generated topic
came from one learner's own words; Tu repaso, Tu minuto and Otra vuelta count as `repaso`, `minuto`, `vuelta`. The
server keeps a closed list of them (`metrics.TOPICS`, checked against `content/catalogue.json` by
`backend/test_metrics.py`: **a new topic in the catalogue needs its id there too**); any other id counts as `other`.
`cohort` is a week from 2026-W48 to next week; any other is dropped. So no caller can fill a day's item (DynamoDB
keeps 400 KB at most; past it every update of that day, the worker's cost tally too, fails silently) or the
dashboard (tester sec, S-5: about 430 beacons of made-up topics did the first, 19,000 the second). The dashboard
also lists 40 topics at most, the rest added up in one row, for days counted before the list was closed.

## Privacy design

- **No id at all, not even a rotating one.** Everything that needs "the same person" (first time, came back the next
  day, reached week 4) is decided on the phone from its own `localStorage` key `ye-m` (dates and flags, never sent),
  and only the event leaves it. Consequence: we count phones, not people. A learner on two devices counts twice; a
  learner who clears the browser starts again. That is the price of holding nothing.
- **Marginal counters only.** `class_done|topic=pets` and `class_done|dev=iphone`, never topic × device × week: no
  cell can describe one person by a combination. The one crossed counter is milestone × cohort week, which is what a
  retention grid is.
- **No address stored.** The abuse limit (300 events per address per day) keys on
  `HMAC(session-key, day | address)`, cut to 20 hex characters: unlinkable across days, untestable without the key,
  deleted by TTL after two days. The address is the one CloudFront saw (the last `x-forwarded-for` entry, as the
  generator's limits take it); the first entry is whatever the client wrote, and a new one each beacon skipped the
  limit.
- **No free text.** Every property is from a fixed list or a strict pattern; a batch is at most 25 events and 4 kB.
- **Retention:** a day's counters expire after 400 days (DynamoDB TTL); the metrics table has no point-in-time
  recovery, so no backup outlives that.
- **Opt-out:** with Global Privacy Control or Do Not Track the page sends nothing and stores nothing.
- **Fails silently:** `sendBeacon` with a `text/plain` body (no preflight, no custom header). If `/api/e` is missing,
  errors or the table does not exist yet, nothing shows on the page; the queue on the phone keeps at most 50 events.

## The owner's dashboard

`https://<site>/api/admin/metrics?days=30&by=day` (`days` 7, 30, 90, 365; `by` day or week). It is rendered by the
API Lambda (HTML and inline SVG, no script, strict CSP, `noindex`), so not even its shell is public. Signed out, it
sends the owner through Google sign-in and back; a signed-in account whose **verified** Google email is not in the
SSM parameter `/realopenenglish/owner-emails` (comma- or space-separated) gets a 403 page. Every chart has its
numbers under "Ver los números"; the cohort grid prints its percentages; the page is light only, like design D.

Set the allow-list once (no secret, a plain String):

    aws ssm put-parameter --name /realopenenglish/owner-emails --type String --value 'owner@example.com'

## What the stack update adds (`infra/site.yaml`; run by the coordinator, not CI)

1. `MetricsTable`: DynamoDB, on demand, key `pk` (string), TTL on `ttl`, SSE, **no** point-in-time recovery,
   `DeletionPolicy: Delete`. New output `MetricsTable`.
2. `ApiRole`: `dynamodb:UpdateItem` and `dynamodb:BatchGetItem` on that table only.
3. `WorkerRole`: `dynamodb:UpdateItem` on that table only.
4. `ApiFunction` and `WorkerFunction`: environment variable `METRICS_TABLE`.

Nothing else changes: no CloudFront change (`/api/e` and `/api/admin/metrics` already go to the API through
`/api/*`), no new SSM permission (the API already reads `/realopenenglish/*`), no change to the accounts table.

**Before the update** CI already deploys the code: the page sends beacons, `/api/e` answers 204 and counts nothing,
the worker counts nothing, and the dashboard shows "La tabla de métricas todavía no existe". After the update counting
starts at once (the environment change restarts both functions). `infra/test_site.py` checks the table and the rights.

## Not adopted: CloudFront standard logs with GoAccess

`docs/dont-reinvent.md` 7.2 proposed CloudFront logs and GoAccess. With the beacon, they would add referrers, 404s,
bot traffic and byte counts, and nothing the owner asked for: they cannot tell a finished class from an opened one,
nor "the same phone the next day" without IP addresses. They would store every viewer's IP address and user agent
for the logs' life, which the owner ruled out, plus a scheduled job and a bucket to run. If the owner later wants
referrers, the beacon can carry a referrer category from a fixed list; logs stay off (`infra/test_site.py` asserts
the distribution has no `Logging`).

## Changing the list

A new event or property is a change in four places, in one commit: `EVENTS` in `backend/metrics.py`, `js/metrics.js`,
this page and "Lo que contamos" in `privacidad.html`. A new screen type of the player must be added to `STEPS` in
`js/metrics.js`, `backend/metrics.py` and `backend/dashboard.py` (`test_steps_match_the_player_and_the_page` fails
until it is).
