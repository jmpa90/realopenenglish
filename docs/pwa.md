# Ya Entendí as an installable app (PWA)

Owner's decision, 5 Dec 2026: the site becomes an app a learner installs from the browser now; app stores come later.
This is action 7 of `docs/dont-reinvent.md` (a hand-written service worker and a manifest), plus the install card, the
daily reminder and the offline screens. No build step and no library: Workbox was not needed.

## Files

| File | What |
|---|---|
| `manifest.webmanifest` | name, short name «Ya Entendí», Spanish, standalone, start `/`, colours of direction D (page `#fffcf8`), icons |
| `assets/icons/` | the PNG icons: 192 and 512 (any, rounded), 192 and 512 maskable (full square, drawing inside the safe circle), Apple touch icons 180, 167, 152, 120 (opaque), 32 for the tab. Drawn for this project: `tools/pwa/icon.svg` (blue square, white speech balloon, «Ya» in Bricolage Grotesque with the wordmark's yellow mark); `tools/pwa/icons.js` renders them with Playwright's Chromium (`NODE_PATH=tests/node_modules node tools/pwa/icons.js`) |
| `sw.js` | the service worker, at the root so its scope is the whole site |
| `tools/pwa/stamp.py` | writes the worker's `VERSION`: the hash of the app shell (run by the deploy job; the local server stamps on the fly) |
| `js/pwa-logic.js` | the logic without the DOM (`window.YEPWA`): install steps per browser, when the card is offered, quiet screens, lessons kept, reminder time, progress carried into the iPhone app |
| `js/app/pwa.js` | registration and quiet updates, the install card, «Pegar mi avance», the reminder in «Sobre mí», the offline line and screen. It adds to other screens after they are drawn (`afterRender`), so `home.js`, `profile.js` and `landing.js` did not change |
| `backend/push.py` | the reminder's backend: routes, storage, VAPID signing (ES256 in plain Python), the run every quarter hour |
| `index.html` | the manifest link, theme colour, icons and the iPhone's home-screen tags; two script lines |

## The service worker

| Request | Strategy | Cache (limit) |
|---|---|---|
| `/api/*`, `/auth/*`, `sw.js`, other sites, anything but GET, `/preview/` | never touched | none |
| the page (`/`, `/index.html`) | the shell first; network if missing; a small Spanish offline page if neither | `ye-shell-<version>` |
| other pages (privacy, terms, a future blog) | network first; the shell's copy or the offline page when offline | shell |
| `js/`, `intro/`, manifest | shell first, network for anything new | shell |
| `content/*.json`, `content/generated/catalogue.json`, `audio/k8/manifest.json` | network first; the cache after 3.5 s or offline | `ye-content-1` (40) |
| lessons, generated lessons, `audio/k8/idx/*` | cache at once, refreshed in the background | `ye-lessons-1` (220) |
| `audio/k8/f/*` | cache first; a range request is cut from the cached file (206) | `ye-audio-1` (900 files) |
| other `assets/` (avatars) | the shell's copy, else cache refreshed in the background | `ye-assets-1` (250) |

The shell is read from `index.html` at install (every `<script src>` and local `<link href>`) plus a fixed list (intro,
legal pages, icons, the people and emoji of the first screens), so a new script line needs nothing here. At install the
content indexes are also cached, so a phone that opened the page once can open it offline the next time.

**Lessons kept.** On «Hoy», in a class and at its end the page sends the worker a list (`PW.keepList`): the lesson in
progress, the next class in every topic it can be taken in, the class after it, and every class done (their phrases
make «Mis frases» and the reviews). The audio of the current and the next class is fetched ahead from their index
(both speeds, the format this browser plays, at most 240 files a class, four at a time); not with Data Saver on.
The oldest entries leave a cache first when it passes its limit.

**Updates.** A deploy that changes the shell changes `VERSION` (lessons alone do not). The browser finds the new worker
on its own, installs it in the background and it waits. The page lets it take over only on a quiet screen («Hoy»,
the landing, the tabs; never a class, its end, the first run or a topic's question), and only before the learner's
first tap (the page reloads as it opens) or while the page is in the background. Otherwise the next opening takes it.
When it has the page (`controllerchange`, which a phone may give long after it was asked for), the page reloads only if
the moment is still quiet: a quiet screen with nothing half-done on it (the day's review on «Hoy», a postcard to pin),
hidden or untouched since the update was asked for; else it waits for the page to go to the background on a quiet
screen, and a reload never comes in the middle of a step (`reloadNow`; tester round 4, p8). The very first worker of a
phone takes the page at once without a reload. The old shell cache is removed then. The deploy uploads `sw.js` last,
after the page and its scripts, so a phone that finds the new worker never pairs the old page with new scripts.

**If the worker ever misbehaves:** deploy an `sw.js` that only unregisters itself
(`self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', () => self.registration.unregister());`);
phones pick it up at their next visit. The page works without a worker.

## The install card

On «Hoy», after the class card, from the second day with a class (5 Dec 2026, the two learners: the first day
already asks a lot of a beginner, and a learner who came back once is the one an icon helps), until the learner taps
«Ahora no» or installs; then never again on that device (`localStorage` `ye-install`). One card, white, a ghost
button: the class stays the one blue action. Its words compare it with what the learner has: «Te queda un ícono en
la pantalla, como el de WhatsApp: lo tocas y llegas directo a tu clase.» They name the device (`PW.deviceKind`): «tu
teléfono» and WhatsApp's icon on a phone only; «tu iPad» (also Safari on an iPad, which calls itself a Mac with a touch
screen), «tu tablet» or «tu computador» elsewhere, without WhatsApp (tester army, X-10). By browser (`PW.installMode`):

- **iPhone or iPad, Safari**: a small picture of the Share button and the «Agregar a inicio» line, and three steps
  (Share, «Agregar a inicio», «Agregar»). Chrome or Firefox on an iPhone: the same, the Share button at the top.
- **Android or a computer with Chrome's prompt**: «Instalar Ya Entendí» opens Chrome's own dialog.
- **Android without the prompt**: the menu ⋮ and «Instalar aplicación» / «Agregar a la pantalla principal».
- **WhatsApp's, Instagram's or Facebook's browser**: nothing installs there, and what was done there stays there.
  The card gives three steps in an order that carries the progress, because one clipboard holds one thing: «Copiar
  el enlace», open it in Safari (Chrome on Android) and add the icon there, without opening it yet; back in the app's
  browser, «Copiar mi avance»; in the icon, «Pegar mi avance». Each copy button says "copiado ✓" only while its
  text is the one on the clipboard. The first step says where the address goes in: Safari's bar, at the bottom of an
  iPhone since iOS 15 (at the top for whoever moved it, and on an iPad), Chrome's at the top; and, where Compartir is
  not in sight (iOS 26 puts it under «···»), to tap «···» first (tester round 3, m5; not verified on iOS 26). The landing and «Sobre mí» there show no «Continuar con Google»: Google refuses
  to sign in inside an app's browser.
- A computer without the prompt, or the app already installed: no card.

**The iPhone keeps the installed app's storage apart from Safari's** (and every phone keeps an app's own browser,
WhatsApp's, apart from both). A guest's progress would stay behind. So on an iPhone the card has a step before
installing, «Copiar mi avance» (the profile as one line of text, `YAENTENDI1:…`, to the clipboard; nothing is sent
anywhere), «Sobre mí» offers the same button next to "Tu avance se guarda solo en este navegador" (in an app's
browser, and in Safari on an iPhone, for a guest with a class), and the installed app's first screen, «¿Ya hiciste
clases?», offers «Pegar mi avance» (from the clipboard, or a box to paste into); the paste brings everything, her
week, classes, topics and a topic written for her. «Sobre mí» in the icon offers it too, for an icon opened and used
before the paste (its first screen is gone then), and asks first: «El avance que copiaste va a reemplazar el de este
ícono: las clases que hiciste aquí se borran. ¿Lo usamos?» (tester round 3, m7). Walk section 28 copies inside WhatsApp's browser and pastes in a
context that stands for the icon. With a Google account the progress is on our server anyway,
but the learner signs in again inside the app (sign-in is off on the live site today). Android shares Chrome's storage.

**The copy left behind** (tester army, A-3). After the carry the classes go on in the icon, and the copy in WhatsApp's
browser (or Safari) stays as it was: the next day it offered a class already done, as if nothing had happened, and a
class taken there made the two differ for good, without a word. «Copiar mi avance» now keeps in this copy the day it was
carried and how many classes it had (`user.carried`, `{d, n}`; the copy that goes to the icon never carries it, and a
paste drops it). The next time this copy opens (a new page, or the same page shown again after leaving it), «Hoy» is
one card: «Tus clases siguen en el ícono», the day it was copied, that what is done here does not reach the icon, a
line for a class done here after the copy, and two ways: «Seguir en el ícono» (how to open it: leave WhatsApp, the home
screen, the icon, with its picture) and «Seguir aquí de todos modos» (kept as `here`; home as before, with one line
that what is done here stays here). Until she chooses to stay, every opening asks again; a new copy asks again too.
«Ahora no» on the install card right after the copy, without leaving the page, means she is not carrying it now: the
mark goes.
«Sobre mí» says it for good, with the day: «Avance copiado ✓» lasted only while the page was open. The install card
is not offered again in that copy (she has the icon), unless she asks for its steps. Nothing is joined and nothing is
dropped: carrying again still replaces the icon's progress only after the icon asks.

**Its steps from «Sobre mí»** (tester army, A-24). Inside WhatsApp's browser, after «Ahora no» on the install card, the
steps to make the icon were nowhere. «Sobre mí» there offers «Cómo tener el ícono» (until a copy was carried): home
with the install card open at its steps, in sight.

## The daily reminder (Web Push)

Opt-in only, in «Sobre mí», inside the existing «Recordatorio» card: a time (quarter hours) and «Avisarme cada día»;
when on, «Te aviso cada día a las 19:00», «Cambiar la hora» and «Dejar de avisarme». Permission is asked in that tap
and never before. The words are gentle and vary by day (`REMINDERS` in `sw.js`: no streaks, no guilt, no numbers;
`tests/pwa.test.js` checks them). A tap on the notification opens or focuses the app.

- **Hidden until our API answers.** The page asks `GET /api/push/key`; only `{"on": true, "key"}` shows the option.
  Until the stack update and the key below, the API answers `{"on": false}` and «Sobre mí» is as before.
- **iPhone**: Web Push works only for the app installed on the home screen (iOS 16.4 or later). In Safari the card
  says so in plain words («con su ícono en tu pantalla», no version numbers) and offers «Cómo instalarla» (the
  install card, also before the second day). Inside WhatsApp's browser nothing is said: nothing there can be set up.
  The icon is told from an app's own browser by its display mode, never by its user agent, which has no "Safari/" on
  an iPhone either (`YEPWA.inAppBrowser`; tester round 3, M5): in the icon the reminder is offered and the sounds and
  the haptic work as in Safari. «Continuar con Google» stays out of the icon on an iPhone (`NO_GOOGLE` of
  `js/app/speech.js`): whether a sign-in comes back into it is not verified. Walk section 28 opens the icon with its
  own user agent.
- **No payload.** The push is empty; the worker shows its own text. Nothing about the learner reaches the push
  service, and nothing needs encrypting (RFC 8291 is not used).
- **What the server stores** (table `PushTable`): the phone's push address, the time chosen, its time zone and UTC
  offset, the day it was set, and how many runs in a row it failed. Nothing else, no name, no profile. A push
  service that answers 404/410 (the learner revoked permission or uninstalled) deletes the row, and so do three
  failed runs in a row whatever the answer (a host that does not exist, a refusal, a timeout; tester sec, S-8: those
  were kept and posted every day). «Dejar de avisarme» deletes it too. The privacy page says this.
- **Time zones**: the slot is the UTC quarter hour of the learner's time in their IANA zone; after each send the next
  day's slot is computed again, so a change to or from summer time (Chile: April and September) moves it. If the
  Lambda runtime has no time zone data, the offset the phone sent is used, and the page sends it again when the
  phone's offset changes.
- **Abuse**: only push services of the browsers we serve are accepted (FCM, Mozilla, Apple, Windows), on port 443
  only, 12 changes per IP an hour; the run is started only by a direct invocation (a request through the function URL
  always has a `requestContext` and is refused).
- **Capacity**: a quarter hour holds 40 subscriptions (`SLOT_MAX`; one more is refused with 429 `full` and the page
  says it could not set the reminder). A run sends with 8 threads, 4 s at most each (`POST_TIMEOUT`), those that
  worked last time first, and starts no post after 7 s (`RUN_BUDGET`), so it ends inside the API's 15 s timeout
  however slow the addresses are; one not tried is tried in the next run. Raise the timeout or move the run to its
  own function before a quarter hour needs more.

## What the stack update adds (the coordinator runs it; CI never changes the stack)

`infra/site.yaml`, applied with `infra/deploy.sh` (or `aws cloudformation deploy` as there):

1. `PushTable`: DynamoDB, on demand, keys `pk` (S) and `sk` (S), encrypted, retained on delete.
2. `ApiRole`: `dynamodb:GetItem`, `PutItem`, `DeleteItem`, `Query` on `PushTable`. (It already reads
   `/realopenenglish/*` from SSM.)
3. `ApiFunction`: the environment variable `PUSH_TABLE`.
4. `ReminderSchedule`: an EventBridge rule, `cron(0/15 * * * ? *)`, target the API function with the input
   `{"task": "reminders", "time": <the event's time>}`.
5. `ReminderPermission`: lets `events.amazonaws.com` invoke the API function from that rule only.
6. Output `PushTable`.

**The VAPID key** (a SecureString, made once, never printed, never in the repository). `infra/deploy.sh` creates it
when it is missing. By hand, the same:

    python3 -c 'import base64, secrets; n = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551; print(base64.urlsafe_b64encode((secrets.randbelow(n - 1) + 1).to_bytes(32, "big")).rstrip(b"=").decode())' \
      | { read -r k; aws ssm put-parameter --name /realopenenglish/vapid-private-key --type SecureString \
          --tags Key=project,Value=realopenenglish --value "$k" >/dev/null; }

Optional: `/realopenenglish/vapid-subject` (String), a `mailto:` contact for the push services; without it the public
URL of the site is sent. Never replace the key once phones have subscribed: every reminder would stop (the page
subscribes again with a new key the next time the learner opens it, but not before). The API reads parameters every
five minutes, so the option appears within five minutes of the key and the table existing.

Check after the update: `curl -s https://d1r7cqnu0knji5.cloudfront.net/api/push/key` answers `{"on": true, "key": …}`.

## Offline

- **A line** at the top while the phone is offline, or while the worker sees the network failing (a signal that
  carries nothing still says "online"): «Estás sin conexión. Lo que hagas se guarda en este teléfono.» with «Qué puedo
  hacer».
- **«Qué puedo hacer»**: what works (the class and the next one if saved, «Mis frases», noting today's English) and
  what needs a connection, with each of the next classes marked «lista sin internet» or «necesita conexión» (asked to
  the caches).
- **Nothing saved yet** (the content cannot be read and the phone is offline): «Estás sin conexión», why, and that the
  page opens by itself when the connection is back.
- **A class that is not on the phone**: «Esta clase necesita conexión: todavía no está guardada en tu teléfono.»

## Tests

- `node tests/pwa.test.js`: `js/pwa-logic.js`, the helpers of `sw.js` (the shell read from `index.html` and every file
  of it present, where each request goes, `/api` and `/auth` never touched, range requests, the reminder's words), the
  manifest and the size and opacity of every icon.
- `backend/test_push.py`: ES256 against OpenSSL (OpenSSL makes the key; we derive the same public key and OpenSSL
  verifies our signatures), the VAPID header, the routes through `app.handler` (off until set up, refusals, rate
  limit), slots with summer time, a scheduled run against a fake push service (sent, gone, kept, dropped after three
  failures, the working ones first, nothing started past the budget, a full quarter hour), and the run never
  reachable through the URL.
- Walk section 28 (`tests/live/sections/28-installable-app.js`), all six CI jobs: the card on the second day with a
  class and not before, per device, dismissed for good, none in WhatsApp's browser (nor a Google button), the reminder hidden until the API answers then on
  and off (the browser's push service is a stand-in), the offline screen. Chromium only (Playwright drives service
  workers there): Chrome's own installability errors (none) and manifest errors (none), as Lighthouse checks them;
  the next lessons and their audio cached; reload and a class with `context.setOffline(true)`; a range request from
  the cache; a new version that waits during a class and takes over at a quiet moment. Every other section runs with
  service workers blocked (`tests/live/helpers.js`), so their routes reach every request in every engine.
  `PWA_SHOTS=dir` saves the card's pictures.

## Not done, on purpose

- No app store packaging (TWA, Capacitor): later, the owner's decision.
- No payload encryption and no rich notification (actions, images): one gentle line is the whole point.
- No background sync: profiles of signed-in learners are saved when the connection is back, as before.
