# Tester round 3 (6 Dec 2026): the two learners on the live site, after a day of large changes

Two real learners, as neutral personas (`docs/ux-two-learners.md`), walked the live site at
<https://d1r7cqnu0knji5.cloudfront.net> as it stood after `b0b71d2` («Mi bitácora», phase 6; the page plays `audio/k6/`,
service worker `5177f01cbbde`). Main has moved since (`f0288bd`, audio k8, not yet played by the page during the walk).

- **A**: younger, iPhone, opens the link from WhatsApp, week 2 day 2, uses the ChatGPT talk, carries her progress to the
  home-screen icon.
- **B**: older, iPhone from WhatsApp, zero English, large text, types «guerra, conspiraciones, el ruso que escribe ciencia
  ficción».

Findings: **0 blocker, 7 major, 10 minor, 10 polish**. Nothing stopped either learner for good. What hurts most is
large text, which moves «what to do now» under the bar on the steps B needs most (M2 to M4), and home, where every
morning the start button is under the fold (M1). Second come three things A will notice within a week: the icon is
taken for WhatsApp's browser (M5), her topics split and lose «series» (M6), and the tutor forgets her last talk (M7).

## How it was run

- **Engines and devices.**
  - Every journey ran in Playwright 1.63 WebKit 26.6 (Safari's engine on Linux, not iOS). The offline run with the
    service worker ran in Chromium 158. Firefox could not reach the site through the sandbox proxy.
  - Sizes: iPhone 13 (390×664), iPhone SE (375×667), the SE inside WhatsApp's own bars (375×548), and Display Zoom
    (320×568).
  - Text: 100 %, the site's own «Grande» and «Muy grande» (118.75 and 137.5 %), 150 % and 200 % (root font size, as
    `tests/live` does). Safari's page zoom at 150 % was run as the page it makes: 250×445 on the SE, 260×443 on the
    iPhone 13.
  - An iPhone's own text size does not reach this page, in Safari or in WhatsApp. B's large text is therefore Safari's
    page zoom, Display Zoom, or the site's «Muy grande» once set. M2 and M3 reproduce with page zoom at 150 %, and with
    Display Zoom plus «Muy grande».
  - User agents: WhatsApp's in-app browser, Safari, and the home-screen icon (standalone, with the icon's own user agent,
    which has no `Safari/`). Reduced motion was also run.
- **Safety.**
  - Every context blocked service workers and aborted `**/api/interest**`.
  - Each context proved its guard with a canary `fetch('/api/interest?key=t3canary')` before anything was typed.
  - Every request the page made there (first runs and the daily retries) was aborted. The harness exits on any answer
    from that path, and none came.
  - Metrics (`/api/e`) were answered locally, with Global Privacy Control on. `/api/push/*` was aborted, except `GET
    /api/push/key` in two runs.
  - `chatgpt.com`, `openai.com` and Google were blocked. Leaving for ChatGPT was simulated with `visibilitychange`,
    `pagehide` and a reload. There were no popups and no external requests.
  - The service-worker run used a separate Chromium context and a profile that asks nothing of the generator. The same
    profile was first proven, with the worker blocked, to send no `/api/interest`. In the worker run every request was
    watched with a hard stop: 0 requests.
- **Profiles.**
  - B was fresh: first run, class 1, then the next day class 2.
  - A was built through the live page itself, with `window.YE_NOW` set per day. The build had 7 classes over 6 days
    (29 Nov to 5 Dec): two classes on 2 Dec, a day off, and the week-1 Tu minuto. It had one talk with the tutor with
    a pasted summary (class 1), one moment, «todavía no» in classes 3, 4 and 7, and four special editions and a
    surprise postcard on the way. Her journey ran on 6 Dec (week 2, day 2).
- **Pictures.** All screenshots (deviceScaleFactor 2, iPhone emulation) are in
  `/tmp/claude-0/-home-user-dbo2/5cb0e258-ae4c-5fc0-ac8b-dae67bf118a6/scratchpad/tester3/`, written below as
  `tester3/<file>`. They are not committed. The scripts are in the session scratchpad, `t3work/`.

## Blocker

None.

## Major

### M1. Every morning, home has no start button on the first screen (both)

- **Steps.**
  1. Use iPhone SE 375×667 or iPhone 13 390×664, WhatsApp or Safari user agent, at default text size.
  2. Finish class 1, then open the page the next day.
- **Expected.** One clear next step on the first screen, as tester round 2 #3 fixed it.
- **Actual.** The first screen shows the greeting, «Martes / 8 de diciembre» and the dotted frame «Aquí va la estampilla
  de tu clase de hoy», which is not tappable, and the title «Tu clase 2: Cómo leo yo».
  - SE: «Empezar mi clase 2» is at 619–679 px, under the tab bar (from 582 px).
  - iPhone 13: 627–687 px, under the tab bar (from 593 px).
  - Inside WhatsApp's own bars (375×548) it ends 131 px below the fold. On the SE with the site's «Grande» it ends 89 px
    below the screen, and with «Muy grande» 161 px, before the tab bar is counted.
  - The same happens to A on 6 Dec («Empezar mi clase 8»), to «Qué bueno verte de nuevo» after 15 days away («Empezar
    con mis frases» off the screen), and to «Tienes una clase a medias» at 150 %.
  - B, who taps what he sees, sees no button. The first screen ends on the class title, and the title is not a button.
- **Screenshots.** `tester3/report-B-day2-home-se-wa.png`, `tester3/report-B-day2-home-i13-wa.png`,
  `tester3/report-A-de-vuelta-home.png`.
- **Suspected.** `js/app/bitacora.js` `todayPage()` draws the date header and `frameEl('')`, about 150 px, before
  `o.card`. `js/app/home.js` `views.hoy` adds the greeting above it. Before the class, the frame could be the start
  button, or the card could come before the frame.
- **Fixed in 79cb3af:** before today's class the page shows the class right under the day and the empty frame under it;
  «Empezar mi clase» sits in a bar that stays over the tabs until the card scrolls up to it, and the class's title
  starts it too. It is on the first screen from 100 to 200 % on the SE and the iPhone 13, inside WhatsApp's bars, with
  Display Zoom and with Safari's page zoom, and so are «Continuar mi clase» and «Empezar con mis frases». Walk
  section 55.

### M2. Large text: on class 1's first phrase, «Lento» and its instruction are under the bar and nothing plays (B)

- **Steps.**
  1. Use the SE, WhatsApp user agent, text at 150 %.
  2. Landing, name, «guerra, conspiraciones, el ruso que escribe ciencia ficción», «Empezar mi primera clase».
  3. Look at «Escucha y repite · 1 de 3».
- **Expected.** The phrase, «Lento» and «Normal» and the one line «Toca «Lento» para escucharla…» above the bar, as at
  100 %.
- **Actual.** He sees «Me gusta leer. / I like to read.», «Así suena», and one big «Ya la dije».
  - At 150 %, «Lento» is 18 px under the bar and the instruction (`#sayInvite`) is 224 px under it.
  - At 200 %: 391 and 662 px. iPhone 13 at 150 %: 23 px.
  - Safari's page zoom at 150 % on the SE (a 250×445 page): 16 and 156 px.
  - Display Zoom (320×568) with the site's «Muy grande»: 94 and 283 px. SE inside WhatsApp's bars with «Muy grande»: 85
    and 274 px.
  - The first phrase of all never plays by itself (`docs/ux-lesson-player.md`, remaining issue 2). So a learner with
    zero English is asked to say a line he cannot read, and the only thing on the screen is the button that skips
    it.
  - Later phrases play by themselves, so this is the first phrase of his first class: the moment he learns how a class
    works.
- **Screenshots.** `tester3/report-B-phrase1-100-se.png` (how it should look), `tester3/report-B-phrase1-150-se.png`,
  `tester3/report-B-phrase1-200-se.png`, `tester3/report-B-phrase1-safari-pagezoom150-se.png`,
  `tester3/report-B-phrase1-137.5-zoom.png`.
- **Suspected.**
  - `js/player.js`, the `afterRender` large-text rule: past a quarter of the screen the bar's `.lead` goes into the
    page, under the speeds row, so the instruction ends up 1 to 2 screens down.
  - The phrase card, «Así suena» and «La línea azul se lee…» come before `audioRow()`.
  - While nothing has played, the speeds row (or «Lento» alone) could live in the bar.
- **Fixed in d7238cc and f9bb6f9:** a class started by a tap plays its first phrase by itself, slow then normal (that
  tap starts the page's audio element on a moment of silence, so an iPhone lets it play after the class file arrives);
  picked up after a reload, with no tap, it still waits for «Lento». The English is a button that plays it as «Lento»
  does. With large text «Lento», «Normal» and the line that says what to do come right under the English, above the bar,
  from 100 to 200 % on the SE and the iPhone 13, inside WhatsApp's bars, with Display Zoom and with page zoom. Walk
  section 55.

### M3. Large text: «Conversa» shows the English question and «Ya la dije», but not what to answer (B)

- **Steps.**
  1. Same setup as M2.
  2. Play class 1 to «Conversa · 1 de 2» («Do you like to read?»).
- **Expected.** The Spanish answer («Respóndela con tu frase:» plus the cue) and «Ver mi frase en inglés» above the bar.
  This is what the lesson-player round fixed at normal size.
- **Actual.**
  - At 150 %, the answer is 21 px under the bar and «Ver mi frase en inglés» 84 px under it.
  - At 200 %: 491 and 576 px.
  - Safari's page zoom at 150 % (SE): 18 and 60 px.
  - Display Zoom with «Muy grande»: 132 and 190 px.
  - On screen are the question, its respelling, «¿Te gusta leer?», «Respóndela con tu frase:» and «Ya la dije». This is
    the "before" picture of `docs/ux-lesson-player.md` again.
- **Screenshot.** `tester3/report-B-conversa-150-se.png`
- **Suspected.** `js/player.js` `SCREEN.talk`: the question card with its Spanish comes first. The same bar rule
  applies.
- **Fixed in 1153caf:** with large text the question's blue line waits under the answer; the answer and «Ver mi frase en
  inglés» are above the bar at 150 %, with page zoom and with Display Zoom plus «Muy grande», and at 200 % on the SE the
  question, its Spanish and the answer are (its help is one short scroll down). Walk section 55.

### M4. Large text: the first run's way on is off the screen (B)

- **Steps.**
  1. Use the SE, WhatsApp user agent.
  2. Open the link, first at 150 % and then at 200 %.
  3. Tap «Empezar ahora», then type a name.
- **Expected.** The start button, then the field to type in, on the first screen.
- **Actual.**
  - The landing is 5.5 screens at 150 %, where only the top edge of «Empezar ahora, sin cuenta» shows (571–671 of 667
    px). At 200 % it is 8.3 screens and the button starts 191 px below the first screen. The first screen is the brand,
    «Gratis · sin anuncios…» and a paragraph.
  - On «Cuéntame qué te gusta, Raúl», the paragraph fills the screen. The field is half under the bar at 150 % and 246
    px under it at 200 %. In WhatsApp's bars at «Muy grande» it is 23 px under.
  - The only control on screen is a dashed, disabled «Continuar». Its reason, «Para seguir, escribe algo de ti…», is
    also below.
- **Screenshots.** `tester3/report-B-landing-200-se.png`, `tester3/report-B-about-150-se.png`,
  `tester3/report-B-about-200-se.png`
- **Suspected.** `index.html`, the landing hero: the badge and paragraph come before the button. `js/app/setup.js`, the
  «Cuéntame qué te gusta» step: the explanation paragraph comes before the textarea.
- **Fixed in ed42be7 and bbae2a4:** with large text the landing's button follows its heading (the badge and the
  paragraph come after), and «Cuéntame qué te gusta» shows the box to write in right under the question, with why
  «Continuar» is off; both are on the first screen at 150 and 200 %, inside WhatsApp's bars with «Muy grande», with
  Display Zoom and with page zoom. In the icon, where the landing opens on «¿Ya hiciste clases?», the start follows the
  heading at any size, so at 100 % «Pegar mi avance» and «Empezar ahora, sin cuenta» share an SE's first screen. Walk
  section 55.

### M5. The home-screen icon counts as WhatsApp's browser: no reminder, no thunk, no haptic (A; B once moved)

- **Steps.**
  1. Use WebKit as an iPhone 13, standalone (`navigator.standalone` and `display-mode`).
  2. Use the user agent a home-screen app sends: `…AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148`, with no
     `Safari/`.
  3. Give `PushManager` and `Notification`, as on iOS 16.4 and later.
  4. Paste A's progress and open «Sobre mí».
- **Expected.** «Un aviso en tu teléfono» with «Avisarme cada día». The icon is the only place it works on an iPhone, and
  it is step 5 of «Día 1 en persona».
- **Actual.**
  - There is no aviso card. With the walk's user agent (`…Safari/604.1`) the same profile shows it.
  - `YEApp.IN_APP` is `true` in the icon, and `YESfx.whyNot('stamp')` is `in-app`. So «Timbrar»'s thunk, the cues and
    the iPhone haptic are off in the icon, as in WhatsApp. The two learners would never hear or feel the ritual.
  - The share sheet in the icon ends «Después la mandas desde WhatsApp».
  - `tests/live/sections/28` fakes the icon with Safari's user agent, so the walk cannot see this.
  - High confidence that iOS home-screen apps send no `Safari/`. One look at «Sobre mí» from a real icon settles it.
- **Screenshots.** `tester3/report-A-icon-sobre-mi-icon-ua.png` against `tester3/report-A-icon-sobre-mi-safari-ua.png`
- **Suspected.**
  - `js/app/speech.js` `IN_APP`, lines 10–11: «an iPhone/iPad browser that is WebKit without the word Safari».
  - Its consumers: `js/app/pwa.js` `pushBox()` (`if (IN_APP) return ''`), `js/app/sounds.js` `sfxWhyNot()` and
    `js/app/share.js` (the hint).
  - `standalone()` should win over that test.
- **Fixed in b8d113c:** standalone wins over the user agent (`YEPWA.inAppBrowser`): in the icon «Sobre mí» offers the
  daily reminder, the cues play, and «Timbrar» keeps its haptic (the switch never depended on `IN_APP`). The mic follows
  Safari's rule there; Google's sign-in stays out of the iPhone icon (`NO_GOOGLE`, not verified there). Unit test with
  the icon's real user agent (`tests/pwa.test.js`); walk section 28 opens the icon in standalone emulation in three
  engines.

### M6. A's interests: «Marketing digital» becomes two topics and «series» disappears without a word (A)

- **Steps.**
  1. First run with her sentence, «Trabajo en marketing digital, me gusta la música clásica y mis gatos. Estoy estudiando
     para la certificación de AWS, análisis de datos, SQL y Python. Me gusta cocinar, viajar y ver series».
- **Expected.** As `docs/ux-two-learners.md` and `tests/logic.test.js` say: eight topics, one of them 🎬 Series y
  películas, and one line each in her words.
- **Actual.**
  - Since `gen-digital-marketing` was published (`content/generated/catalogue.json`), the screen and «Sobre mí» list
    both «Marketing digital» → 📈 Marketing digital and «Marketing» → 🗂️ Oficina y administración.
  - That fills the eight places, so «Series» is cut, with no line saying so.
  - «trabajo en marketing digital» alone also gives the two topics. This was reproduced in Node with the live
    catalogue.
  - The unit test passes because it reads only the shipped catalogue.
- **Screenshot.** `tester3/report-A-topics-i13.png` (full page).
- **Suspected.**
  - `js/own.js` `placeText()`: `keep`/`covered` drops a topic hit only when a longer row hit covers it, never when a
    longer topic hit does (the generated «marketing digital» over Office's broad «marketin*»).
  - `js/app/setup.js` (`OB_TOPICS`) drops the ninth topic silently.
- **Fixed in 11ddf12:** one interest takes one topic: `placeText` gives words another topic matches with a longer
  keyword (or alike, earlier) to that topic only, so «marketing digital» is 📈 Marketing digital alone and «Series» keeps
  its place. A topic past the eighth is said on the topics screen in the learner's words, «lo dejamos para más
  adelante», with «Sumarlo ahora». The unit test and walk section 49 read the live catalogue
  (`tests/fixtures/live-generated-catalogue.json`, as served on 6 Dec).

### M7. The tutor forgets the last talk unless it was the class right before (A)

- **Steps.**
  1. A talks with her tutor after class 1 and pastes the summary, whose «Comentario» is about her cat on the keyboard.
  2. Classes 2 to 7 have no talk.
  3. After class 8 she opens the talk again.
- **Expected.** The new text carries `Mi profe anotó: "…"`, as `docs/chatgpt-class.md` («The thread between sessions»)
  says. The postcard pinned on 29 Nov promises it: «Tu profe anotó: «…» Se lo recuerdo la próxima vez que conversen.»
- **Actual.** Class 8's text has «CLASE PASADA: Reuniones, equipo y lugar de trabajo.» and no note.
  - The thread of the owner's complaint ("everything dies there") is lost for any learner who does not talk after every
    class.
- **Evidence.** `tester3/evidence-A-class8-text-sent-to-chatgpt.txt` and `tester3/report-A-postcard-promise-29nov.png`
- **Suspected.** `js/app/classes.js` `buildFor()` reads `last` only from `user.classes[ci - 1]`. It should read the latest
  class with a `note` (or `self`).
- **Fixed in 1ace02f:** when the class right before had no talk (or nothing was reached in it), CLASE PASADA carries the
  last talk's note as «Mi profe anotó: "…"» (`last.thread`, cut like any note; page and Python reference). A later talk
  with the two taps is the last talk. Unit test: the page's own `buildFor` in a vm, a note from class 1 in class 8's
  text.

## Minor

### m1. Ritual at 200 %: the stamp is half under «Timbrar», then scrolled away (B)

- **Steps.** SE at 200 %, end of class 1.
- **Actual.** The date and the «Semana 1 · clase 1» pill wrap to five lines. Only the stamp's top half shows above the
  «Timbrar» bar, and «Tu estampilla de hoy» is gone.
  - After the tap, the page scrolls to «Ya puedo decir». The postmark strikes on a stamp he barely saw.
  - At 150 % it is fine.
- **Screenshot.** `tester3/report-B-ritual-200-se.png`
- **Suspected.** `js/app/bitacora.js` `ritual()` and `A.strike` (`scrollIntoView` of `#sayLine`).
- **Fixed in d30e370:** at 200 % the day, «Tu estampilla de hoy», the whole stamp and «Timbrar» share the first screen,
  and after the tap the page scrolls only as far as the stamp stays on it. Walk section 55.

### m2. One class, two numbers (A, and both from week 2)

- **Actual.** A's eighth class is «Tu clase 8» on home's card, on the week page («Clase 8 · domingo 6 dic») and in the
  shared week picture («Clase 8»). It is «Semana 2 · clase 2» in today's page pill, in the ritual and in the shared day
  picture. A family chat can get both pictures.
- **Screenshot.** `tester3/report-A-home-after-class8-wa.png`, which shows the pill «Semana 2 · clase 2» above «Tu clase
  9».
- **Suspected.** `js/bitacora.js` `placeOf()` against `js/app/home.js` `classCard()` (`plan.n` up to `L.SESSIONS`) and
  `js/app/album.js`.
- **Fixed in f4536c9:** one name, «Semana N · clase K», from the first week (decision 7): home's card under «Semana N»
  («Tu clase 2», «Empezar mi clase»), the week page and its picture («Clase 2»), the class's intro, the stamps' labels,
  «Otra vuelta» and the tutor's label (`classWhere` and its Python twin).

### m3. The aborted request is "we'll try again" on home and "we couldn't" in «Sobre mí» (B)

- **Actual.** Home says «Todavía no pudimos pedir tus clases de «Guerra». Lo intentamos de nuevo otro día, sin que hagas
  nada.», which is kind and right. «Sobre mí» says, for the same request: ««Guerra» → lo vemos en ⭐ la historia, con
  tres clases generales · no pudimos preparar clases propias», which reads as final.
- **Screenshots.** `tester3/report-B-home-interest-note-150.png`, `tester3/report-B-sobre-mi-guerra-150.png`
- **Suspected.** `js/app/generated.js` `ownList()`: its `bad` text does not tell a request that never arrived (`g.err`,
  asked again) from a refusal.
- **Fixed in bb25354:** «Mis temas» gives home's news in a few words for each state (`GEN_SHORT`): «todavía no pudimos
  pedir tus clases propias: lo intentamos de nuevo otro día, sin que hagas nada»; a refusal reads as home's. Walk
  section 25 reads both screens.

### m4. «Una clase de corrido» rewards not listening again (B, A)

- **Actual.** The album's hint reads «Aparece cuando dices todas las frases de una clase sin volver a escucharlas.», and
  the ritual says «Dijiste todas las frases de esta clase sin volver a escucharlas.». The class tells B to tap «Lento».
  - For a learner with zero English, listening again is the right thing. The surprise reads as a rule against it.
  - It is also the same line in 4 of A's 7 classes, twice on 2 Dec's page. The walk never replayed a phrase, so a real
    learner gets it less often.
- **Screenshot.** `tester3/report-B-album-de-corrido-hint-150.png`
- **Suspected.** `js/bitacora.js` editions (`cl`, line 150) and `surpriseFor()`.
- **Fixed in 4e1fefe:** «Todo de memoria» replaces «Una clase de corrido»: it comes when every phrase of the class's
  «Recuerda» (two or more) is said from memory, and the player no longer counts listens. A class that got the old
  edition keeps its stamp, with «Dijiste todas las frases de esta clase.», and the album keeps it. Unit tests and
  section 54.

### m5. The install card inside WhatsApp says «pega el enlace arriba» (both)

- **Actual.** Since iOS 15, Safari's address bar is at the bottom by default, and the Safari card of the same page says
  «abajo, en la barra de Safari».
- **Not verified.** In iOS 26's compact Safari, «Compartir» sits under «···».
- **Screenshot.** `tester3/report-A-install-card-wa.png`
- **Suspected.** `js/app/pwa.js` `installCard()`, in-app branch (line 191).
- **Fixed in 0bbd199:** «Toca la barra de la dirección (abajo, o arriba en algunos iPhone), pega el enlace y ábrelo»
  («arriba» in Chrome and on an iPad), and for Compartir «si no lo ves, toca primero «···»» (iOS 26 not verified). Walk
  section 28.

### m6. In the icon, right after «Pegar mi avance», home shows the migration line (A)

- **Actual.** Home says «Tus clases ya están en tu bitácora, cada una con su estampilla.», the line for learners from
  before «Mi bitácora». It shows because `ye-bitacora` is per device and does not travel with the progress.
- **Screenshot.** `tester3/report-A-icon-after-paste-home.png`
- **Suspected.** `js/app/album.js` `bitaMoved()`.
- **Fixed in cc842d1:** «Pegar mi avance» marks «Mi bitácora» as seen on this device, so the line for learners from
  before it does not show after a paste. Walk section 28.

### m7. «Pegar mi avance» exists only on the icon's very first screen (A)

- **Actual.** If the icon was opened and a first run done there, which the card forbids («No abras el ícono todavía»)
  but a curious tap does, nothing can bring the WhatsApp progress in except «Borrar mi perfil de este teléfono».
- **Suspected.** `js/app/pwa.js`, the `pasteBox` `afterRender` (`ui.view !== 'landing'`).
- **Fixed in 61271b1:** «Sobre mí» in the icon offers «Pegar mi avance» to a guest, and replaces the icon's progress
  only after «Sí, usar el avance copiado». Walk section 28, three engines.

### m8. «Ya puedo decir» puts forward the one phrase that has no recording (B)

- **Actual.** `sayOf()` prefers the phrase with a name the learner gave: B's «My favorite book is Fundación.», whose
  files are 404, as expected for typed words. So the line of the ritual, of «Dile esta frase a alguien» and of the
  shared picture is the one the phone's voice reads.
  - Inside WhatsApp that voice «often does not» sound (`js/app/audio.js`).
- **Not verified.** Needs a real iPhone in WhatsApp.
- **Suspected.** `js/app/bitacora.js` `sayOf()`.
- **Fixed in 918fae1:** `sayOf` prefers a recorded phrase, a choice of theirs first; a phrase with words they typed only
  when every phrase has some, and then with «Así suena: …» under it, while its button uses the phone's voice. «Dile esta
  frase a alguien» follows the same choice. Walk section 50, both cases.

### m9. After one talk, every class ends on a 3.5-screen steps page whose way out is at its bottom (A)

- **Actual.** Once `set.gpt` is on, the end of class 8, and of «De vuelta», is «Tu conversación con tu profe, paso a
  paso».
  - Neither «Abrir la conversación en ChatGPT» nor «Hoy prefiero seguir solo aquí» is on the first screen (iPhone 13).
  - The question with its two answers is not shown again.
- **Suspected.** `js/app/handoff.js` `tutorFlow()` (`!user.set.gpt && ui.tstep !== 'steps'`).
- **Fixed in 4f58ae4:** «Abrir la conversación en ChatGPT» and «Hoy prefiero seguir solo aquí» wait together in a bar at
  the bottom of the steps, on the first screen at any size. Walk section 55.

### m10. «Sobre mí» is 11.8 screens for B at 150 %

- **Actual.** «Tamaño de la letra», the only way to large text he controls, is at screen 7.9. Known from
  `docs/ux-two-learners.md`, and longer now.
- **Screenshot.** Not saved at 2×. A full page at 1× is in the scratchpad's `t3work/shots/`.
- **Fixed in fc7ee58:** «Sobre mí» opens on «Mis clases» with «Tamaño de la letra», «Velocidad del audio» and «Sonidos»;
  «Lo que sé de ti» and «Más ajustes» wait closed. For B at 150 %: 6.4 screens, the text size on the first. Walk
  section 55.

## Polish

- **p1.** At 200 %, «Atrás» on the topics screen overflows its button (75 px wide, its word 83 px), and the bar's two
  buttons are 177 px tall, 27 % of the screen. Screenshot: `tester3/report-B-topics-200-se.png`.
  - **Fixed in ed42be7:** «Atrás» keeps its whole word, and at 200 % the main button takes a row of its own instead of
    four lines.
- **p2.** The tab labels stay at 14.4–15 px at any text size (`index.html` `.nav button { font-size: min(.9rem, 4vw)
  }`), while the tab bar grows to 86 px at 150 %.
  - **Fixed in 7cea9cc:** the labels grow with large text as far as «bitácora» fits whole in a tab (up to 18 px on an
    SE), and the bar stops growing past what they need.
- **p3.** «Quitar», beside a lived moment in «Tus momentos», is 26 px wide at 320 px with 200 % text (`js/app/album.js`).
  - **Fixed in 7cea9cc:** the number and the small stamp stop growing with large text; «Quitar» is 103 px wide at 320 px
    and 200 %.
- **p4.** axe-core 4.14.1 found only `heading-order` (moderate), on home (`h1` then `#classCard > h3`), in «Sobre mí»
  («Mi nombre»), on the postcard and on the back card. There are no serious or critical violations on about 40
  distinct screens.
  - **Fixed in 3a84d27:** the cards of home and «Sobre mí» (the class, «De vuelta», the class half-way, «Correos», the
    install card), the topics screen's card and the postcards under a day's heading are h2 after the screen's h1, with
    the same look, so no heading skips a level there. Walk section 55.
- **p5.** With reduced motion, the line, the edition and the surprise postcard still appear late, after 0.22, 0.45, 0.7
  and 0.9 s. The `@media (prefers-reduced-motion: reduce)` rule (`index.html`) shortens durations but not
  `animation-delay`, and `both` keeps them invisible meanwhile. Nothing moves; things pop in instead of «simply
  there».
  - **Fixed in 7cea9cc:** with reduced motion the delays are 0 too, so what comes after the strike is simply there.
- **p6.** Under «Más opciones»: «⭐ Lo mío: la historia: Cómo vivo lo mío», with two colons and a generic title for war
  history (`js/app/home.js` `otherClasses()`).
  - **Fixed in 2d32514:** «⭐ Lo mío: la historia» alone, without the general class's title. Walk section 49.
- **p7.** The landing's intro shows «Dilo tú» with a microphone and «Así se lee». A week-1 class inside WhatsApp has
  neither.
  - **Fixed in d037824:** the intro says «Así suena» and «Ya la dije», with a speech balloon in place of the microphone.
    Walk section 1.
- **p8.** The tutor's text clips «Lo que conté de mí» at 140 characters, so A's cooking, travel and series never reach
  the tutor (`content/handoff.json` `limits.about`).
  - **Fixed in 5d1dbef:** `limits.about` is 300 (a first-run sentence of a few interests travels whole, a longer one is
    cut with «…»; still the last cut, every lesson fits). Unit test with A's sentence.
- **p9.** On the ChatGPT offer at 200 %, the question and its two answers are clamped to about 22 px (`#tutorExplain`,
  `6vw`), smaller than the 32 px paragraph under them.
  - **Fixed in 7cea9cc:** the question and its answers are never smaller than the text under them (36 and 34 px at
    200 %), and both answers stay on the first screen.
- **p10.** The stamp captions are English only (BOOKS, DATA, CRAFTS). This is the owner's decision 6. For B the only word
  on his stamp is one he cannot read.
  - **Fixed in ce443f4:** the captions stay in English, a word to learn. On today's page, the end of a class, a day's
    page and «Mi semana» a line under the stamp gives the word with its Spanish («BOOKS · libros»), and a tap on the
    line or on the stamp says the English: its recording when there is one, else the phone's voice. A caption already in
    Spanish has no line; the stamp keeps its VoiceOver label; the album's small stamps and the shared picture are as
    they were. Walk section 55.

## Works well

- **The aborted request** is handled kindly: no error, his own word («Guerra»), what he gets meanwhile, «Entendido», and
  a quiet retry the next day, which was aborted too. «Conspiraciones» is said and kept.
- **Personalized «Recuerda».** Class 8's three came from classes 1, 7 and 3: the «todavía no» one, the newest and the
  one due longest. Class 1 does not dominate. A phrase answered «todavía no» returned in the next class, and the tutor's
  «por repasar» came first in class 2.
- **Audio k6.** The slow file's speech is 1.66–1.96 times the normal one (mostly about 1.7). Both are at −16 LUFS, with
  an 80 ms lead-in so the first word is whole. The snail on «Lento» and the slow-then-normal autoplay work. k8, already
  on the CDN, measures 1.69–1.97.
- **The ChatGPT round.**
  - The way back is worded by device: «◀ WhatsApp» in WhatsApp, the icon's own words in the icon.
  - «¡Volviste! ¿Cómo te fue con tu profe?» is the `h1` and takes the focus at scroll 0, both after `visibilitychange`
    and after a reload, on top of home.
  - Two taps, then the postcard arrives with «Guardar la postal en mi bitácora» in view. The pin is announced («Tu
    postal quedó en tu bitácora.»), the focus goes to «Continuar», and the ending names the next class. The postcard
    stays on today's page and on the day's page.
  - The text has no clock, «Yo decido cuándo terminamos» and «¿Seguimos un ratito más?».
- **Carrying the progress.** «Copiar el enlace» then «Copiar mi avance» in WhatsApp, and «Pegar mi avance» (its textarea
  fallback) in the icon, brought 7 classes, 8 topics, her words, the moment, the note and the editions.
- **Sharing.** The PNG renders at 1080×1350 for a day and a week, with a 30-character name, in WebKit. The sheet shows
  the picture before sending, the focus returns to the button, and the WhatsApp hint says how to save.
- **«Mi bitácora».**
  - Struck stamps carry full VoiceOver labels, «edición especial» included.
  - The album shows the weeks lived and «Tu próxima página», and opens special days.
  - The surprise postcard sits on its day.
  - Nothing is counted, and «gana», «premio» and «racha» appear nowhere.
- **Edges.**
  - Two classes in a day give two stamps with a cut.
  - A reload mid-class lands on «Tienes una clase a medias» and resumes on the same step.
  - The phone's back button goes to the step before.
  - Double taps on «Ya la dije», «Me acordé» and «Timbrar» skip nothing and record one class.
  - «De vuelta» after 15 days never mentions the days away.
  - A 30-character name fits everywhere.
- **Offline.** With the service worker (Chromium), home, class 2, its audio and the stamp pictures all worked offline.
  Without it, a class opened from memory still ran.
- **Layout.** No horizontal scroll on any screen at 320, 375 or 390 px, up to 200 %. Every control in a class is at least
  44 px. The SE at 100 % holds every step's way on above the bar.

## Not verifiable here (a real iPhone)

- Whether the icon's user agent lacks `Safari/` (M5). This is one look at «Sobre mí» from the icon.
- Whether WhatsApp's browser keeps the progress overnight, can share or save the PNG, and plays the phone's voice (m8).
- The haptic of «Timbrar».
- Where iOS 26 Safari puts «Compartir» (m5).
- How «Pegar mi avance» behaves with the system's paste prompt.

## Follow-ups after round 3

- **«Mi semana» and «Mi álbum» spilled at large text** (with «Muy grande» at page zoom 150 %, scrollWidth 118 and 109
  against 103; at 200 %, 176 and 162 against 157). **Fixed in 6d58897:** side by side while both fit, else a row each.
- **The phone's own text size did not reach the page.** **Fixed in 30956cf:** on an iPhone it sets «Tamaño de la letra»
  until the learner taps one in «Sobre mí» (not yet seen on a real iPhone, `docs/page-v2-notes.md`).
- **No walk guarded the sizes B reaches.** **Fixed in 215d543:** section 57, no text out of its box with «Muy grande» on
  an SE, with Display Zoom and at page zoom 150 %; in Firefox it also found «Normal» of a class step, fixed in 1404eb5.
