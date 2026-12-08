# Email: built, and off until the site has a domain

The owner's decision (5 Dec 2026): learners and the owner get email from our own system on Amazon SES. There is no
domain yet, so everything is built and tested and **stays off**, the same way the lesson generator stays off without
its key. Off means: `/realopenenglish/mail-from` is missing or `unset`, the stack has no SES identity
(`MailDomain` empty), and both schedules are `DISABLED`. While off, every learner route answers `{"on": false}`,
«Sobre mí» shows no "Correos" card, nothing is sent, and the owner keeps the plain-text SNS emails.

## What a learner gets

Only learners signed in with Google (Google gives a verified address; guests have none). In «Sobre mí» → **Correos**,
three separate switches, all off by default:

| Switch (list) | What | When |
|---|---|---|
| Ánimo semanal (`weekly`) | their own latest phrases, Spanish, how it is read, a yellow "Escuchar" link to the phrase's MP3 when the site has one, a line that never scolds | Mondays, 09:00–20:00 Chile time |
| Tus clases propias (`ready`) | "Tus clases de X están listas", when the generator publishes a topic they asked for | when it is published |
| Boletín mensual (`news`) | an editorial, three phrases of the month, a short A1 story with its Spanish | first Saturday of the month, only an approved issue |

**Double opt-in.** The first "yes" sends one confirmation email ("Confirma tu correo"); nothing else is sent until
its button is pressed. The link opens a page with one button (a mail scanner that opens links confirms nothing); the
POST confirms. Moving a switch while a confirmation sent within the hour is out sends no second email: that button
confirms the latest choice. At most 3 confirmation emails a day per learner; a send that fails is not counted.
Once confirmed, switches apply at once. Every change is kept (`consent`: when, what, how).

**Leaving.** Every learner email has, in the footer and as `List-Unsubscribe` + `List-Unsubscribe-Post:
List-Unsubscribe=One-Click` headers (RFC 2369/8058, what Gmail and Apple Mail use for their own button):
- *Dejar de recibir…*: opens a page with one button, no sign-in (a GET changes nothing, so a mail scanner that opens
  every link unsubscribes nobody; tester sec, S-13); the button stops that list and says so. A POST with
  `List-Unsubscribe=One-Click` is the RFC 8058 one-click;
  the confirmation email's link stops everything. It works even after email is switched off.
- *Elegir qué correos recibo*: a preference page with three checkboxes, no sign-in (the signed link is the proof).
Signed links (HMAC with `/realopenenglish/session-key`): unsubscribe and preferences never expire; confirmation lasts
7 days and dies when used.

**Bounces and complaints.** SES → configuration set `realopenenglish-mail` → SNS `realopenenglish-mail-feedback` →
the mail Lambda (`backend/mail/feedback.py`): a permanent bounce or a complaint suppresses the address; a transient
bounce counts, and the third in 30 days suppresses it. A suppressed address is stored only as a SHA-256 hash
(`sup#…`), kept after the account is deleted so it is never emailed again; «Sobre mí» and the preference page say it
is blocked. The configuration set also uses SES's own account-level suppression for bounces and complaints.

**Deleting the account** (`POST /api/me/delete`) deletes `mail#<account>` too: address, choices, consent log and the
weekly material. Send logs keep only the account id and expire after 400 days.

## The emails

Design D (`docs/design-applied.md`): warm white page, white card with a 2 px line and round corners, ink `#1F2D5C`,
blue main button with its pressed edge, yellow for everything that makes sound, coral step label, the blue reading
line on each phrase, Bricolage Grotesque and Lexend from the site (system fonts where a mail app ignores web fonts),
one Open Peeps neighbour per email as a PNG from `assets/email/` (made from `assets/people/*.svg`; mail apps do not
show SVG).
- Tables and inline CSS, 600 px wide, one column; the picture hides under 620 px.
- Dark mode: `color-scheme` meta, a full `prefers-color-scheme: dark` palette (Apple Mail, iOS, Outlook.com via
  `[data-ogsc]`); the picture has its own light plate so it reads on any background.
- Accessible: `lang="es"`, English phrases `lang="en"`, one `h1`, `role="presentation"` tables, decorative images
  with `alt=""`, text 15–31 px, links and buttons at least 44 px high, contrast 4.5:1, a hidden preheader.
- A plain-text part with every link (`multipart/alternative`, quoted-printable UTF-8, plain first).
- No tracking: no pixels, no redirects, no parameters added to links; images and links only from the site.

**Owner emails.** While email is on, the generator's owner emails (new topic, not published, withdrawn, key alert)
go through SES with an HTML part (`backend/mail/owner.py`); their plain-text part is exactly the text they always
had. Off, or if SES fails, they go through SNS as before. The standing rule ("every notification reaches the owner's
inbox", `docs/lesson-generator.md`) holds this way: the confirmation and "clases listas" emails BCC the owner; the
weekly and monthly sends do not BCC each learner (that would be one owner email per learner): the owner gets one copy
per run, made with sample data and links that touch nobody, and a summary with the counts.

**Previews.** `python3 backend/mail/preview.py` writes every email with sample data to `preview/emails/` (noindex,
linked from nowhere; CI uploads it): `/preview/emails/index.html` lists them with their subject and plain text. The
same files are the snapshots: `preview.py --check` (and the tests) fail when a template changed without rebuilding.

## Sending

- `backend/mail/ses.py` is the only code that sends: SES v2 `SendEmail` with raw MIME, the configuration set and an
  `EmailTags` kind. Throttling stops the run (`Throttled`); a refused message is counted and never retried
  (`Rejected`).
- `backend/mail/campaign.py`: EventBridge Scheduler starts the mail Lambda every hour of the sending day. A lease
  keeps runs from overlapping; each email is claimed first (`mlog#<kind>#<period>#<account>`, conditional put), so
  nobody gets one twice; the run keeps its cursor and counts in `mrun#<kind>#<period>`, pauses 30 s before the
  Lambda's limit or on throttling and goes on at the next hour; a finished run makes the rest of the day's starts
  return at once. Pacing: one email every `1/MAIL_RATE` seconds (1 in the sandbox). Subscribers are read with a
  scan of `mail#` items, page by page (the table is small).
- Weekly material: the page sends `PUT /api/mail/digest` when it is left (`js/app/mail.js`), only for a learner whose
  weekly email is confirmed and only when it changed: the phrases of their latest classes (at most 5, as the page
  shows them in "Mis frases"), the audio key when the site has a recording, the days with English this week and
  their name. A learner with no phrases sent in the last 21 days gets no weekly email.
- "Clases listas": the API remembers a signed-in learner with `ready` on as waiting for the interest they report
  (`mwait#<key>`); the worker moves them to the topic when it knows it (`mail.ready.link`) and, after publishing,
  sends each one email (`mlog#ready#<topic>#<account>`), BCC the owner.
- **The monthly newsletter** is `backend/mail/issues/YYYY-MM.json` (editorial, three phrases with Spanish and how
  they are read, a short A1 story paragraph by paragraph with its Spanish, its words). It is sent only while its
  `"approved"` is `true`; without an approved issue the owner gets one email saying so and nothing is sent. To publish
  one: write the file (copy the last one), run `preview.py`, look at `/preview/emails/`, set `"approved": true`, push
  before the first Saturday. December 2026 is written and not approved.

## Where things are

| What | Where |
|---|---|
| Package | `backend/mail/` (one small module per concern; its `__init__.py` lists them) |
| Templates | `backend/mail/templates/*.html` and `*.txt`, rendered by `render.py` (a strict Mustache subset, standard library, ~100 lines, its own tests) |
| API routes | `backend/mail/api.py`, handed over by `backend/app.py` |
| Worker hooks | `backend/generator/worker.py` (`tell_owner`, `mail.ready`), `awsio.Mailer` |
| Page | `js/app/mail.js` (the card, the digest), one line in `js/app/profile.js`, one `<script>` in `index.html` |
| Lambda package | `tools/build_mail.py` (also adds `mail/` to the API and worker zips) |
| Tests | `backend/mail/test_*.py` (run `python3 -m unittest discover -s backend/mail -t backend`), `backend/generator/test_mail_hooks.py`; the mailer in tests only records |
| Local | `python3 tests/local_server.py --mail`: email on, every email printed (subject and links), nothing sent |
| Infra | `infra/site.yaml`: `MailDomain`, `MailConfigurationSet`, `MailFeedbackTopic`(+policy), `MailEventDestination`, `MailIdentity` (only with a domain), `MailRole`, `MailFunction`, `MailFeedbackPermission`, `MailFeedbackSubscription`, `MailSchedulerRole`, `MailWeeklySchedule`, `MailMonthlySchedule` (both DISABLED), `MailErrorsAlarm`; `ses:SendEmail` for the API and worker roles; the worker may read the three mail parameters |

## The stack update (the coordinator runs it; CI does not)

`aws cloudformation deploy` with `infra/site.yaml` as it is (`MailDomain` empty) adds, and changes nothing else:
- the SES configuration set `realopenenglish-mail` (TLS required, reputation metrics, suppression of bounces and
  complaints) and its event destination (bounce, complaint, reject → SNS);
- the SNS topic `realopenenglish-mail-feedback` (encrypted) and its policy (only SES of this account may publish);
- the Lambda `realopenenglish-mail` (python3.13, 256 MB, 15 min, placeholder code), its role (the table incl. Scan,
  `ses:SendEmail` on the identity and the configuration set only, five SSM parameters), its SNS subscription and
  permission, its errors alarm to the owner's topic;
- the role EventBridge Scheduler uses to invoke it, and the two schedules, **DISABLED**;
- `ses:SendEmail` (same two resources) on the API and worker roles, and the three mail parameters on the worker's.
Without a domain no identity exists, so even a mistake cannot send. Capabilities: `CAPABILITY_IAM` as today (no
named IAM resources). After the update, CI's "Mail code" step uploads the real code on the next push (the deploy role
needs `lambda:GetFunction` and `lambda:UpdateFunctionCode` on `realopenenglish-mail`; until then the step skips), or
run `infra/deploy.sh`. Cost while off: nothing (no sends, no schedule runs).

## Switching it on (once a domain exists)

1. **Domain.** Buy one (Route 53 or a registrar, about US$ 15 a year). Point the site at it if wanted
   (`/realopenenglish/public-base-url`, `docs/google-login.md`); email works with the CloudFront address too, but
   links look better on the domain.
2. **Identity.** Update the stack with `--parameter-overrides MailDomain=<domain>` (plus the usual `OriginSecret`).
   The outputs `MailDkim1..3` are three CNAME records: create them at the DNS. Also at the DNS:
   - SPF for the MAIL FROM subdomain: `mail.<domain>  MX  10 feedback-smtp.us-east-2.amazonses.com` and
     `mail.<domain>  TXT  "v=spf1 include:amazonses.com ~all"`;
   - DMARC: `_dmarc.<domain>  TXT  "v=DMARC1; p=none; rua=mailto:<owner address>; adkim=s; aspf=r"` (move to
     `p=quarantine` after a few clean weeks).
   SES shows the identity as verified within an hour or so (Console → SES → Identities).
3. **Sandbox.** A new SES account sends only to verified addresses, 200 a day, 1 a second. Request production access
   (Console → SES → Account dashboard → Request production access; mail type *Marketing*, website the site's address)
   with this text:

   > Ya Entendí is a free, non-profit website that helps Spanish-speaking adults in Chile learn English. We send
   > three kinds of email, only to signed-in users who switch each one on in their profile and then confirm their
   > address with a double opt-in email: a weekly encouragement with the user's own practice phrases, a notice when
   > lessons they requested are ready, and a monthly newsletter. Addresses come only from Google sign-in (verified
   > by Google); we never buy, rent or import lists. Every email has a one-click unsubscribe link and
   > List-Unsubscribe/List-Unsubscribe-Post headers, plus a preference page. Bounces and complaints are published by
   > our configuration set to SNS and processed by a Lambda that suppresses the address immediately (permanent
   > bounces and complaints; transient bounces after three in 30 days); SES account-level suppression is on too. We
   > expect a few hundred emails a week at most, sent at a paced rate by a scheduled job. No tracking pixels or link
   > tracking are used.

4. **Parameters** (region us-east-2, from your own machine so nothing passes through chat):
   ```
   aws ssm put-parameter --name /realopenenglish/owner-email --type String --value "<owner address>" --overwrite
   aws ssm put-parameter --name /realopenenglish/mail-from --type String --value "Ya Entendí <hola@<domain>>" --overwrite
   ```
   Optional: `/realopenenglish/mail-reply-to`. Within five minutes «Sobre mí» shows "Correos". In the sandbox, verify
   the owner's address in SES first and test with it.
5. **Rate.** Once out of the sandbox, set the Lambda's `MAIL_RATE` to the account's sending rate (in the template).
6. **Schedules.** Set `State: ENABLED` on `MailWeeklySchedule` (and `MailMonthlySchedule` once an issue is
   approved) and update the stack.
7. **Check.** Open `/preview/emails/`; switch on your own weekly email in «Sobre mí», confirm, wait for a Monday or
   invoke `realopenenglish-mail` with `{"kind": "weekly"}` once.

**Off again:** `mail-from` → `unset` (learner routes and sends stop within five minutes; unsubscribe links keep
working) and the schedules back to `DISABLED`.

## Cost

SES: US$ 0.10 per thousand emails. Lambda and DynamoDB: cents. The domain: about US$ 15 a year.
