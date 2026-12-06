# Mi bitácora: the app as one notebook that fills up (6 Dec 2026)

An exploration for the owner's idea of 5 Dec ("a logbook or planner where I record my progress and earn stamps over
time"). Nothing in the live page changes. The clickable prototype is at
<https://d1r7cqnu0knji5.cloudfront.net/preview/bitacora/> (unlinked, `noindex`, files in `preview/bitacora/`).
The two learners are the neutral personas of `docs/ux-two-learners.md`: A (younger, iPhone, opens from WhatsApp; cats,
music, digital marketing, data) and B (older, iPhone, WhatsApp, zero English; war history, mysteries, Asimov).

## In one screen

- **Today's page is home.** It shows the date, «Semana 1 · clase 6», a frame drawn in dots («Aquí va la estampilla de
  tu clase de hoy») and «Empezar la clase».
- **The ritual closes every class.** Back on today's page, the class's stamp settles into the frame by itself. Then the
  learner taps «Timbrar con la fecha de hoy», and the postmark strikes under their finger: one thunk, one haptic, one
  line in their own voice: «Ya puedo decir: I love cats.»
- **The week is a page of six places and the album holds the weeks.** The tutor's note becomes a postcard pinned to its
  day. A page can be shared to WhatsApp as a picture.
- **Recommendation:** the postage stamp skin («Estampillas y matasellos»). Ink stays only for the small marks of daily
  contact.
- **Merge:** the stamp becomes the only keepsake.
  - The animal's items move onto the special stamps.
  - «Mi avance» becomes «Mi bitácora».
  - Retire the keepsake lines, «Mi animal»'s list and its wear/swap, «Tu camino», the «Tu bitácora» list and the week
    strip of days. Two of these need the owner's OK (open questions below).
- **Effort:** about 8 to 11 agent-days in five phases, each shippable alone. No backend work and no new stored value.

## Why a notebook fits these two learners

- **B.** Stamp albums and postmarks belong to his generation. A postmark marks a day without making a game of it. Each
  page holds what he can now say, about his own history and books, in his language and in English. A page sent to the
  family group is the proud moment a first-time older learner rarely gets, and it costs him one tap. The page shows no
  number, no streak and no level.
- **A.** She likes design, data and travel. A week that looks like her (a cat, a violin, «MARKETING DIGITAL» set in
  type) is a record she would keep. It also gives the talk with the tutor the closure she missed: the owner reported
  that after ChatGPT "everything dies there" (`docs/chatgpt-class.md`). Now the talk ends as a postcard on her page.
- **Both.** Both learners open from WhatsApp, where the site plays no sound effects (`js/app/sounds.js`) and where the
  iPhone haptic is unproven (`preview/interactions/haptics.html`). So the ritual is visual first: the strike reads with
  the sound off and no vibration.
- **The page already uses the word.** It already writes «Anotado en tu bitácora» when a moment is recorded
  (`js/app/milestones.js`), and «Mi avance» already has a card called «Tu bitácora». The idea extends what exists
  instead of adding a game.

## Where this departs from the brief, and why

1. **The album does not show silhouettes of stamps to come, or twelve pages from the start.**
   - The page already forbids it. `docs/avatars.md` says "never: an item shown or named before it is lived, a lock, a
     grey silhouette, a count", and content plan §10 says "no greyed-out items, countdowns". The live walk enforces it
     (`pictures()` in `tests/live/helpers.js`).
   - The owner's decision 7 (`docs/course-plan.md`) is "Semana 3", never "3 de 12". The page names the twelve weeks only
     once they are done («Terminaste las doce semanas»).
   - So the album shows the weeks lived, then the next page by its name alone («Semana 2 · «Mi semana» · Tu próxima
     página»). That still pulls the learner forward, and it is the line the page already says at the end of a week
     (course plan 3.5).
   - The prototype keeps the brief's version as a switch, «Las doce semanas (para comparar)», so the owner can judge.
   - The six dotted places of the current week are allowed: they are the week's classes, which «Mi avance» already
     lists. The week's own stamp is never announced.
2. **There are no "rarer" stamps.** The special stamps (the first talk with the tutor, a moment, «De vuelta») have no
   tiers, no rarity and no count. Content plan §8 puts it this way: a keepsake measures nothing.
3. **The learner strikes the postmark.** iOS 26.5 stopped a script from playing the switch haptic. Only a real tap on
   the hidden switch still does (`preview/interactions/haptics.html`, `kit.js`). So nothing can vibrate when the stamp
   lands by itself.
   - The stamp therefore settles on its own, softly, as paper would.
   - The learner's tap on «Timbrar» strikes the postmark. The thunk, the haptic and the ink all happen under the finger
     at the same instant.
   - That adds one tap per class, and the tap is the ritual itself.
4. **The week strip of days goes.** Home's strip («Tus días con inglés esta semana») shows an empty box for a day
   without English, a mark that "a missed day leaves no mark" rules out. Content plan §7 adopted the strip, so its
   removal needs the owner.
   - The days with English stay as small ink marks on a day's page («También: un video o una serie (entendí algo)»).
   - The tutor's hand-off line keeps «Tuve inglés N días».
5. **Real-life moments.** The eight named moments (`user.ms`) become special stamps. The two-tap log (a song, a video)
   becomes ink marks in the day's margin, so that stamps do not inflate.

## The daily ritual, step by step

| # | What happens | What the learner sees | Sound | Touch | With «Reducir movimiento» | VoiceOver |
|---|---|---|---|---|---|---|
| 1 | Opens the app | Today's page: «Domingo / 6 de diciembre», «Semana 1 · clase 6», the dotted frame, «Tu clase 6: … · unos diez minutos, hablando.», «Empezar la clase» | — | — | same | heading «Domingo 6 de diciembre» |
| 2 | The class | unchanged | unchanged | unchanged | unchanged | unchanged |
| 3 | The class's last tap | Today's page again, still the class's last screen (no tabs). The stamp drops 2.6 rem into the frame and settles (0.8 s). A bar at the bottom says «Tu estampilla de hoy» with «Timbrar con la fecha de hoy» | none | a `step` haptic on the last tap | the stamp is already in its frame | focus on the date; the stamp is «Estampilla de tu clase 1: un gato. Todavía sin fecha.» |
| 4 | Taps «Timbrar» | The postmark strikes (0.17 s) with the date, «MI BITÁCORA» and «SEMANA 1»; the page dips 3 px. The line rises in: «Ya puedo decir: I love cats. / Me encantan los gatos.», with its listen button. Then «Continuar» | the thunk at the tap; 0.4 s later the page's own cue (`done`, `week` for a week, `keepsake` for a special stamp) | iPhone: the switch haptic under the finger. Android: one 20 ms pulse | the postmark simply appears; no haptic (the kit's rule) | live line: «Timbrada con la fecha de hoy. Ya puedes decir: I love cats.» Focus on «Continuar» |
| 5 | «Continuar» | The rest of today's page: «Compartir esta página», the next class (with the existing «Ya hiciste una clase hoy…» line), the tutor offer, «¿Te pasó alguna de estas?». At the end of a week, the week's page: «Tu semana 1 está completa.» and «La próxima semana: «Mi semana».» | — | — | same | heading of the page |
| 6 | The tutor (optional) | Back from ChatGPT, after the two taps (and the summary if brought), the postcard slides onto today's page with «Guardar la postal en mi bitácora». A tap pins it with tape. After the first talk, its special stamp lands in the postcard's stamp box. Then «Hoy hiciste tu clase y además conversaste con tu profe.» (the page's existing line) | thunk if a stamp lands, then `keepsake` (`done` otherwise) | the switch under the button | the postcard is simply there | the postcard is an article headed «Postal de tu profe» |
| 7 | «Me pasó» (a moment) | Its special stamp under «También hoy, en tu bitácora», «Anotado en tu bitácora · …», «Lo toqué sin querer: deshacer» | `keepsake` | the switch under the option | appears | «Anotado en tu bitácora.» |

**Two classes in a day** put two stamps on the page, cut by a dashed line. **After two weeks away**, the page offers
«Qué bueno verte de nuevo» and «Empezar con mis frases», the page's existing «De vuelta» (E10). It ends with the
«DE VUELTA» stamp (an open door with light) and the line «Volví, y mis frases siguen aquí.». Nothing anywhere mentions
the days away: there is no calendar, so they leave no hole.

## The screens

- **Hoy (today's page):** three states (before the class, the ritual, after), plus «De vuelta» and two classes in a
  day. A notebook page with a dot grid and a blue ribbon marking today.
- **A day's page:** opened from the week or the album. It holds the stamps of that day, every phrase with its listen
  button, the postcard, that day's moments in the learner's own words, the ink marks of daily contact and «Compartir
  esta página».
- **The week:** six places, one per class.
  - Each place shows the stamp, «Clase 1 · lunes 30 nov», the class's title (the button that opens its day) and the
    line it left.
  - Special stamps sit beside the class of their day.
  - Classes not done yet are dotted frames; the next one says «Tu próxima clase».
  - On a computer the week is two facing pages that read like a book.
- **The album:** a cover with the name and «Desde el lunes 30 de noviembre», then «Tus semanas» (each week with its
  six small stamps), the next page by its name, and «Días especiales» when there are any.
- **Share:** a sheet with the picture, «Enviar la imagen» and «Guardar la imagen». The sheet says that the picture
  carries the learner's name and phrases and that they choose who gets it.
- **In the real app** the tabs become «Hoy · Mis frases · Mi bitácora · Sobre mí»: «Mi bitácora» replaces «Mi avance»,
  opens on this week and has the album above it. The prototype shows «Mi semana» and «Mi álbum» as two tabs only to
  make both easy to reach.

## Every element read from the profile (no new server state)

| Element | From | Stored? |
|---|---|---|
| The date and «Semana N · clase M» | `today()`; `L.planNext` (`u`, `k`) or `L.whereOf` of today's class | no |
| The dotted frame | a class is offered (`planNext`) | no |
| A class stamp | one per `user.classes[i]` (`lesson`, `date`) | no |
| Its picture | the learner's own words for the topic (`user.own`, «gatos», «música clásica», «ciencia ficción», «historia de la guerra») mapped to a picture; else the class's answers (`c.values`: a dog); else the topic's picture. A generated topic (`gen-*`) or an interest row with no picture shows its name in type with an icon of its kind. A topic's second class takes its second picture | no |
| Its caption | the topic in English, a word the learner meets in class: CATS, MUSIC, HISTORY, SCI-FI. A typeset topic gets its English name (`user.gen`) | no |
| The postmark's date | `c.date` | no |
| «Ya puedo decir: …» | `classInfo(ci).phrases`: the phrase `user.say` picked for "say it to someone", else `p1` | no |
| The week stamp | the class at place 6 of a week (`whereOf().k === 6`: checkpoint 6 or 12, `minuto-uN`); the week's name is `L.UNIT_NAMES` | no |
| First talk with the tutor | the first class with `note` or `self` (`L.livedAt(user, 'tutor')`) | no |
| The postcard | that class's `note` (`ok`, `review`, `comment`) or `self` (`how`, `hard`) | no |
| A moment's stamp | `user.ms[id]` (`d`, and `w` in the learner's words) | no |
| «De vuelta» | a class record `vuelta-uN` (`R.comeback`, 14 days) | no |
| The ink marks of a day | `user.log` entries with `u` (song, video, audio, game, talk) | no |
| The share picture | all of the above, drawn on a canvas in the browser | no, nothing is uploaded |
| The skin | none: one skin ships | no |

A reload during the ritual loses nothing, because a class that is done is a struck stamp. The profile's 30 kB budget
(`R.fit`) is untouched, since no field is added.

## Stamps: the kinds and their pictures

- **Class stamp:** a portrait postage stamp, 5:6, with a perforated edge whose paper casts a thin shadow. The picture is
  on a tinted panel, the caption sits below it, and the tilt is slight and different per stamp.
- **Week stamp:** the sixth place. Warm paper, a double gold frame, «SEMANA 1», and a path that reaches a flag.
- **Special stamp:** wider (6:5). It is used for the first talk with the tutor («MI PROFE», two speech balloons), each
  moment («ME PASÓ», with the keepsake's own picture: a vinyl record for `caught_word`, glasses before an OPEN sign for
  `read_it`, a HI! sign for `said_it`…) and «DE VUELTA» (an open door with light).
- **The postmark (matasellos):** a double ring with «MI BITÁCORA» along the top, the date in the middle and
  «SEMANA N» along the bottom. It has five wavy bars that run onto the page and slightly worn ink. On a small stamp it
  sits on the upper corner, clear of the caption.
- **The prototype's pictures:** all original SVG in design D's style, with flat palette colours and the ink outline
  `#1f2d5c`. They are a cat (sitting, sleeping), a violin, a laptop with a rising chart, a rocket among stars, a friendly
  robot, an old map with a compass, an open book, speech balloons, a vinyl record, a HI! sign, glasses with an OPEN
  sign, an open door, the week's path, and a type stamp with Lucide icons (megaphone, magnifier, star).
- **What the pictures avoid:** real countries, coats of arms, brands, other apps' designs and passport marks. Nothing
  depicts war, even for a learner who reads war history: his stamp is a map and a compass.
- **The full set:** about 35 pictures for the 26 catalogue topics and the specials, each 0.5 to 1 kB as SVG.

## What it replaces or merges (one keepsake system, not two)

| Today | Becomes | Why |
|---|---|---|
| Home's greeting and «Tus días con inglés esta semana» | today's page header (date, week, class) | the strip marks missed days (owner's OK) |
| «¡Clase terminada!» with «Ya puedes decir» and the `done` cue | the ritual on today's page; the same cue after the thunk; the line in the learner's own voice, «Ya puedo decir» | one closure, on the page that keeps it |
| The keepsake lines («Tu animal guarda un recuerdo de este día…») | the special stamps (same events: moments, first tutor talk, checkpoints) | two rewards for one event is the stacking to avoid |
| «Mi animal»: the list of memories, «Ponérselo / Quitárselo» | the album's «Días especiales». The animal stays an optional companion beside the greeting and on the album's cover, wearing its newest keepsake as `wornItems` already does by default | one place for memories; nothing to manage (owner's OK) |
| «Mi avance» | «Mi bitácora»: «Tu camino» and the «Tu bitácora» list become the week and day pages; «Lo que ya sabes» stays as one card; «Tus momentos», named in advance with «Me pasó», stays (also on Hoy); the recordings stay | the same data, shown once |
| The ChatGPT return card («Tu conversación con tu profe») | the postcard, with the same content | the closure the owner asked for |
| The class itself, «Mis frases», «Sobre mí» | unchanged | — |

The animal's offer at the end of week 1 stays, but its pitch changes: from «guarda recuerdos…» to «Va contigo en tu
bitácora.». If the owner later wants the animal more present, its portrait wearing the keepsake can be the face of the
special stamps. That costs layered images inside a stamp and in the share picture (about 1 day).

## Accessibility

- **Labels.** A stamp is one picture (`role="img"`) whose label names its kind, picture and date, for example
  «Estampilla de tu clase 1: un gato. Timbrada el lunes 30 de noviembre.» Before the strike the label ends «Todavía sin
  fecha.» A special stamp reads like «Estampilla especial, tu primera conversación con tu profe: dos globos de
  conversación. Martes 1 de diciembre.»
- **Nothing is read twice.** The caption and the postmark live inside the picture.
- **The strike is announced** through one live line, and the focus moves to «Continuar» (as in the lesson player).
- **Names match what is on screen.** A day is opened by the class's title, which is a real button whose name is its
  text (axe's `label-content-name-mismatch`). The stamp beside it is a labelled picture that a finger can also tap.
- **Large text** was tested at 149 % (an older learner's phone) and 200 % on 375 × 667.
  - There is no horizontal scroll.
  - The ritual's way on stays in a bar at the bottom, as in a class (`docs/ux-lesson-player.md`). After the strike
    the page scrolls to the line.
  - A stamp never takes more than about 30 % of the screen's height.
  - A week's text wraps under its stamp, and the postcard stacks under 21 rem.
- **Reduced motion.** Nothing lands, strikes, dips or rises: the stamp is in its frame when the page opens, and the
  postmark simply appears on the tap. There is no haptic. Sound follows «Sonidos». The prototype can preview this
  without changing the phone («Movimiento: Reducido (vista previa)»).
- **Contrast.** All text uses design D's palette at 4.5:1 or more. The postmark and captions are decoration inside a
  labelled picture. Nothing depends on colour: «Tu semana 1 está completa.» is words, and a chosen setting has a tick.
- **Targets** are at least 44 px, including the class titles in the week.

## Sound and haptics

- **The thunk.** The prototype synthesises it as a muted knock a phone's speaker can carry: a body falling from 190 to
  105 Hz plus a 1.4 kHz band of noise, 0.17 s, at about the level of the page's cues.
  - In the app it becomes a new cue, `stamp`, made by `tools/sounds/render.py` with the same instrument (its 20 ms
    knock) so it belongs to the family.
  - 0.4 s later the page's existing cue plays: `done`, `week` or `keepsake`.
- **The rules are those of `js/app/sounds.js`.** No sound before a tap or over the lesson voice, and none in the
  in-app browsers of WhatsApp, Instagram or Facebook. «Sonidos» turns sound and vibration off together.
- **iPhone haptics:** the kit's hidden switch (`arm`) under «Timbrar», «Guardar la postal…» and «Me pasó», and under
  the class's last tap. This needs iOS 18; inside WhatsApp it is unknown, and `haptics.html` is the test.
- **Android haptics:** one `navigator.vibrate([20])` at the strike.
- **Never:** a sound per stamp in the album, a fanfare, a sound for a day without a class, a buzz for anything wrong.

## What it is not

- No confetti, fireworks, trophies, medals, crowns or "¡Felicitaciones!" banners.
- No streak, no "días seguidos", no broken chain and no calendar with holes. A missed day leaves nothing.
- No points, XP, levels, rarity, "colección completa", counters ("3 de 12", "te faltan…") or locked or grey
  silhouettes.
- No leaderboard, no comparison with anyone, no public profile. Sharing is a picture the learner sends.
- No stamps for speed, accuracy or recall, since nothing is graded, and no stamp per phrase (no inflation).
- No reminders that guilt ("¡no pierdas tu racha!").
- No childish art: the stamps are adult illustrations.

## The two skins, and the recommendation

| | Estampillas y matasellos | Timbres de tinta |
|---|---|---|
| Legible for B (older) | coloured pictures on white paper, large captions | one ink colour with worn texture: weaker, worst at album size |
| Meaning | a stamp album, familiar to his generation; a postmark is a date | a travel journal; can read as a passport or an office stamp |
| Ritual | two beats: the stamp settles, the learner strikes | one beat: the learner prints the impression |
| Share picture | rich in colour; stands out in a family chat | sober; looks like paperwork at small sizes |
| Fit with design D | the site's illustrations in a frame | needs a second, line-only style |
| Cost | one picture per topic | the same pictures inked (free) plus shapes |

**Recommendation: «Estampillas y matasellos».** Borrow the ink only for the small marks of daily contact in a day's
margin. A, who likes travel, loses little: her pictures are the same, now in colour.

## Phased plan into the real app (agent-days, rough)

| Phase | What | Size |
|---|---|---|
| 1. Today's page and the ritual | `L.stampsOf` in `js/logic.js` (Node-tested): the stamps read from the profile. `js/app/bitacora.js`: the stamp and postmark SVG, ten pictures. The class's `done` screen (`js/player-end.js`) becomes the ritual on today's page. A `stamp` cue in `tools/sounds/`. The iPhone switch haptic in `js/app/sounds.js` (the kit's `arm`). A walk section covering the ritual, reduced motion, the SE at 149 % with the bar in view, and WhatsApp's browser. The owner tries it on his iPhone in Safari, from the icon and inside WhatsApp | M, 2–3 |
| 2. The week and the album | «Mi avance» becomes «Mi bitácora»: week page, day page, album, special stamps (moments, first tutor talk, «De vuelta»). The keepsake lines and «Mi animal»'s list are retired (owner's OK). The walk's `pictures()` rules apply to stamps: nothing before it is lived | M, 2–3 |
| 3. The postcard | `js/app/handoff.js`'s finished state becomes the postcard and «Guardar la postal en mi bitácora» | S, 1 |
| 4. Share a page | `share.js` as in the prototype. A walk section renders the PNG in three engines. A real iPhone inside WhatsApp checks the share sheet | S, 1–2 |
| 5. A picture for every topic | the 26 catalogue topics with one or two pictures each; interest rows and generated topics in type with about eight icons of their kinds | S–M, 1–2 |

The total is about 8 to 11 agent-days. There is no backend, no API spend and no new stored value. The week strip and
the retired screens go in phases 1 and 2 if the owner agrees.

## Open questions for the owner (each with the default that applies)

1. **Which skin?** Default: postage stamps and postmarks.
2. **The album: the weeks lived and the next page, or twelve pages from the start?** Default: lived and next (decision
   7).
3. **Retire the week strip of days on home?** Default: yes. The days with English stay on each day's page.
4. **The animal:** keep it as an optional companion on the cover and the greeting, move its items onto the special
   stamps, and retire «Mi animal»'s wear/swap? Default: yes.
5. **The shared picture carries the learner's first name?** Default: yes. They see the picture before sending it.
6. **English captions on class stamps (CATS, MUSIC, HISTORY)?** Default: yes. They are words met in class.

## The prototype (`preview/bitacora/`)

- **What it shows.** One class is simulated; everything around it is real. Each learner's days count back from today,
  so the postmark carries today's date. «Ajustes del prototipo» switches between:
  - **A at the end of week 1:** her five classes, a day skipped without a mark, her first talk with the tutor and a
    moment. Her class 6, «Tu minuto», closes the week.
  - **B on day 2:** a rocket from yesterday (science fiction); today's class leaves a map (history). His first talk
    with the tutor and the postcard can be tried live.
  - **A back after 15 days:** «De vuelta».
  - The two skins, the twelve-week album for comparison, a preview of reduced motion, and «Sonidos y vibración».
- **Files.** `index.html`, `bitacora.css`, `bitacora.js` (the screens, the stamps read from a profile of the page's
  shape, the thunk), `stamps.js` (the art, both skins) and `share.js` (canvas, Web Share, the download fallback).
  - It reuses `../interactions/kit.js` and `kit.css` (cues, haptics, the lesson audio and its listen buttons) and the
    site's fonts and sound files.
  - It stores only `ye-bitacora-proto` in the browser.
- **Size, gzipped.** The prototype's own files are 33 kB. With the shared kit they are 44 kB. The site's fonts (35 kB)
  are cached, and two cues (`week`, `keepsake`) are fetched after the first tap. That is within the 60 kB budget.
- **Sharing.** The picture is 1080 × 1350 PNG, about 0.3 MB.
  - It is made when the sheet opens, so «Enviar la imagen» calls `navigator.share({files})` inside the tap, which the
    share sheet requires.
  - Files can be shared in Safari 14 and later and in iOS web views, which follow Safari (MDN compatibility data).
  - Where sharing files is missing, «Guardar la imagen» downloads the PNG. Inside an app's browser a line adds «mantén
    el dedo sobre la imagen y elige «Guardar en Fotos»».
- **Checked:**
  - Playwright 1.63 WebKit as an iPhone 13; as an iPhone SE (375 × 667) at 149 % text inside WhatsApp's in-app user
    agent; at 200 % text; with reduced motion; and Chromium at 1440 × 900.
  - 28 screens each, all at deviceScaleFactor 2.
  - axe-core 4.14.1 found no violation of any impact. Targets are 44 px or more, nothing is wider than the screen and
    there were no console errors.
  - On an iPhone the hidden switch sits under «Timbrar» and the class's last tap, and is gone with reduced motion.
  - The share picture renders in WebKit and Chromium. Inside WhatsApp's user agent no audio context is created, as
    the page's rule says.
- **Not verified:**
  - the iPhone haptic and the share sheet inside WhatsApp (they need a real phone: `haptics.html` and this page are the
    tests);
  - the thunk's loudness against the page's measured cues (measure it with `tools/sounds/render.py --check` when it
    becomes a cue);
  - how A and B feel about it.
