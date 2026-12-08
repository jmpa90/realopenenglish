# Security headers and the monthly budget alarm (stack update, prepared 8 Dec 2026)

Tester sec found that the site sends no security headers (S-4: no CSP, HSTS, `X-Content-Type-Options`,
`X-Frame-Options` or `Referrer-Policy`; only the owner's dashboard sets a CSP) and that nothing tells the owner when
the AWS bill climbs (S-7: profile writes or a flood of requests cost money by the hour). Both are in `infra/site.yaml`,
which CI never deploys: **they take effect only with a stack update**, described below. Until then the site is as
before; nothing in the code depends on them.

## What the update adds

**Three response headers policies**, one per kind of answer, attached to the distribution's cache behaviours:

| Policy | Behaviours | Content-Security-Policy |
|---|---|---|
| `SiteHeaders` | default (the page, its files, `/temas/`, `/blog/`, the legal pages, `content/`) | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self'; connect-src 'self' blob:; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` |
| `PreviewHeaders` | a new behaviour `/preview/*`, served exactly as before | the same, with `script-src 'self' 'unsafe-inline'` (the design mock-ups' scripts are inline) |
| `ApiHeaders` | `/api/*`, `/auth/*` | `default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`, **Override false**: the dashboard keeps its own stricter policy, and the email pages their `no-referrer` |

All three also send `Strict-Transport-Security: max-age=31536000`, `X-Content-Type-Options: nosniff`,
`X-Frame-Options: DENY` and `Referrer-Policy: same-origin` (ChatGPT, YouTube and Google learn nothing of the page a
learner came from).

Why each part of the page's policy:
- **Scripts: the site's own files, nothing inline.** The page's one inline script (the `noindex` of the owner's
  sample-week links) became `js/noindex.js`, so `script-src` needs no hash: CI deploys the pages but never the stack,
  and a hashed inline script would break on the site the day it changed. `infra/test_site.py` fails on any inline
  script or inline handler in the page, the legal pages or the public pages' layout. The JSON-LD blocks are data, which
  the browser never runs: CSP does not touch them.
- **Styles** may be inline (the page sets `style=` in its markup); they cannot run anything.
- **`blob:`** for the lesson audio the page keeps in memory and the share picture (and reading them back, which the
  walk does to check the picture is a PNG); **`data:`** for the CSS icons (`mask: url(data:image/svg+xml...)`) and
  the silent sound that unlocks audio on an iPhone.
- **Nothing from another site**: fonts are self-hosted, fetches and the beacon go to the site itself, the service
  worker and the manifest are its own files.
- **Not limited by CSP, and checked to keep working**: the ChatGPT and YouTube links (new tabs) and the Google
  sign-in's redirects are navigations.

**The monthly budget**: `MonthlyBudget` (`AWS::Budgets::Budget`, `<stack>-monthly`), a COST budget of
`MonthlyBudgetUsd` (a new parameter, default **US$ 25**) for the **whole account** (everything billed to it, not only
this site), alerting the owner's existing alarm email (the SNS topic `realopenenglish-generated`, the same as the API
alarms) at 80 % actually spent and when the month is forecast past 100 %. AWS updates budget figures a few times a day,
so it catches hours of abuse, not minutes.

**The alarm topic's access policy** (`GeneratorTopicPolicy`): a topic policy replaces SNS's default, so it states
again what the default allowed (the account's own users and roles), and adds the two services that publish there:
`cloudwatch.amazonaws.com` (the existing alarms) and `budgets.amazonaws.com`, each limited to this account.

## How it was tested before anyone deploys it

- `tests/local_server.py` sends these very headers on every answer (it reads the three policies from
  `infra/site.yaml` through `tests/edge_headers.py`; `--no-headers` leaves them out). Every CI walk job therefore runs
  all of its sections under the site's CSP, and `tests/live/helpers.js` turns any `securitypolicyviolation` into an
  error that fails the walk (Firefox reports violations only that way). A positive control showed an inline script and
  an image from another site refused, and reported, in Chromium, WebKit and Firefox.
- Walk section 63 checks the headers on every kind of answer (page, file, public page, 404, preview, API, sign-in),
  that the dashboard keeps its own policy, that `js/noindex.js` runs, that links to ChatGPT and YouTube open and a
  navigation away works (those sites are answered by the test), and, when the server has sign-in on (without
  `--no-google`), that the Google sign-in's redirects end signed in.
- The whole walk runs under the policy in all six CI jobs (Chromium, WebKit and Firefox). Before this was pushed it
  ran whole under it locally in WebKit (iPhone) and Chromium (Pixel): fonts, audio from `blob:` URLs (section 26),
  the share picture (section 53), the service worker and the manifest (section 28, Chromium), the JSON-LD on every
  page, the public pages, the preview. Its one violation was the walk reading the share picture back from its
  `blob:` URL, which is why `connect-src` allows `blob:`; with that, section 53 passed in the three engines. The API's
  own pages (the unsubscribe page and its button, the withdraw page, the 404 page) were checked under their policies
  in the three engines too.
- `infra/test_site.py` (no AWS): every behaviour has its policy, each CSP is under CloudFront's 1,783 characters, no
  `unsafe-eval` and no inline script, the API's own headers win, the local server sends what the template says, the
  budget's two alerts go to the owner's topic, and the topic lets the alarms and the budget publish.

## Applying it (the coordinator, with the owner's OK; CI never does this)

The stack is `realopenenglish-site` in us-east-2, deployed as in `infra/deploy.sh`. From the repository root, with the
owner's AWS credentials (the AWS connector):

1. **Make a change set and read it before running it.** The origin secret comes from SSM and is never printed:

   ```
   aws cloudformation deploy --stack-name realopenenglish-site --template-file infra/site.yaml \
     --capabilities CAPABILITY_IAM --no-execute-changeset --tags project=realopenenglish \
     --parameter-overrides "OriginSecret=$(aws ssm get-parameter --name /realopenenglish/origin-secret \
       --with-decryption --query Parameter.Value --output text)" MonthlyBudgetUsd=25
   ```

   Set `MonthlyBudgetUsd` to what the account normally costs in a month plus a margin (the budget counts everything
   in the account). `MailDomain` keeps its value when it is not named. The change set must
   show only: **Add** `SiteHeaders`, `PreviewHeaders`, `ApiHeaders`, `GeneratorTopicPolicy`, `MonthlyBudget`;
   **Modify** `Distribution` (the three policies on its behaviours, and the new `/preview/*` behaviour). Anything
   else (a table, a function, the bucket being replaced) means stop and ask.
2. **Run it** (`aws cloudformation execute-change-set` with the name the command printed). CloudFront takes a few
   minutes to spread the distribution's change; the site stays up meanwhile.

## What to check after it

1. **Headers** (a plain GET, no harness needed):
   `curl -s -D - -o /dev/null https://d1r7cqnu0knji5.cloudfront.net/` shows `strict-transport-security`,
   `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy: same-origin` and the
   `content-security-policy` above. The same on `/privacidad.html`, `/temas/futbol/` and `/js/logic.js`;
   `/preview/design/` with `'unsafe-inline'` in `script-src`; `/api/push/key` with `default-src 'none'`.
2. **The page under it**, through the safe harness only (`H.open`, never `tests/live_check.js`): the landing, a
   class, «Mi bitácora» and its share sheet, «Sobre mí», with a `securitypolicyviolation` listener added to the page:
   it must stay silent. Then on a real iPhone, in WhatsApp and from the home-screen icon, open the page: nothing
   looks different.
3. **The owner's dashboard** (`/api/admin/metrics`, signed in as the owner): it loads, and its
   `content-security-policy` is still its own (`form-action 'none'`).
4. **The installed app**: it keeps serving the shell it cached before (without the new headers) until a deploy
   changes the shell; the next CI deploy that touches `index.html` or a script after the update brings the headers to
   every phone.
5. **The budget**: Billing and Cost Management → Budgets shows `realopenenglish-site-monthly` with two alerts to the
   SNS topic. The topic's access policy shows the three statements. To prove the alarm email still arrives:
   `aws cloudwatch set-alarm-state --alarm-name <ApiThrottlesAlarm's name> --state-value ALARM --state-reason test`
   (it returns to OK by itself at the next evaluation).

**Rolling back**: the quickest is to take the policy off a behaviour (CloudFront console → the distribution →
Behaviors → Edit → Response headers policy: none), then the same change in `infra/site.yaml` and a stack update, so
the two agree again.

## When something changes later

- **The page needs something from another site** (a CDN, an embed, an analytics script): `SiteHeaders` in
  `infra/site.yaml` must allow it, and **the stack update must come before the deploy that uses it**: CI deploys the
  page, never the policy. The walk fails first, locally, because it runs under the template's policy.
- **An inline script or an `on...=` handler** is refused by `infra/test_site.py`: make it a file.
- A new response headers policy counts against the account's 20 custom ones (three are used here).
