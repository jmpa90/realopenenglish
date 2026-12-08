# Mi bitácora: the app as one notebook that fills up (6 Dec 2026)

An exploration for the owner's idea of 5 Dec ("a logbook or planner where I record my progress and earn stamps over
time"). The owner approved it on 6 Dec 2026 (build it in phases, the postage-stamp skin, the animal as an optional
companion whose keepsakes become special stamps, the week strip off home), and it is built into the live page (all
six phases): see «In the live page» below for what is there and where it departs from this design. The clickable prototype is at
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
- **Surprises (intermittent reinforcement), added at the owner's question:**
  - every class gets its stamp, always;
  - a «Edición especial» of the stamp comes only after real learning behaviours, on a seeded schedule;
  - a class that brings no edition may end with a short postcard about the learner's interests: the learner's first
    early (from class 3), then about one class in five;
  - there are no loot boxes, timers or streaks (section «Sorpresas»).
- **Effort:** about 11 to 15 agent-days in six phases, each shippable alone. No backend work. The only new stored value
  is the edition a class got (`c.ed`).

## In the live page

The owner's answers of 6 Dec 2026 settled open questions 1, 3 and 4 (the postage-stamp skin; the week strip leaves home;
the animal stays as an optional companion, without its keepsake list or wear/swap, and its keepsakes become special
stamps). The coordinator settled question 2 (the album shows the weeks lived and names the next one; no "3 de 12" and
no silhouettes of the twelve weeks; decision 7). The other questions keep their defaults.

**Phase 1, today's page and the ritual (live).**
- **Files.** `js/bitacora.js` (`window.YEB`, no DOM; `tests/bitacora.test.js`): the stamps read from the profile, their
  pictures, captions and labels, the line a class leaves, the marks of a day. `js/app/stamps.js`: the art (the
  prototype's postage stamps, its postmark, and five new pictures for the moments that had none: a light bulb, a
  clapperboard, two cups of coffee, a starry night, star-shaped glasses). `js/app/bitacora.js`: today's page and the
  ritual. `assets/sounds/stamp.{webm,mp3}`: the thunk, rendered by `tools/sounds/render.py --only stamp`.
- **Home.** The day is the heading («Domingo / 6 de diciembre»); the greeting stays as a line beside the animal. The
  frame «Aquí va la estampilla de tu clase de hoy» waits until a class is done, and the class card (with its «Semana N»)
  sits on the page under it. After a class the page holds its stamp, struck, with its line; the next class follows
  under a dashed line with «Ya hiciste una clase hoy…». The English of the day logged with two taps is an ink mark
  («También: una canción (entendí algo)»). «Quedamos hoy en la tarde» moved from the strip to the page. The week strip
  is gone from home.
- **The ritual** is the first of the class's last screens (`js/player-end.js`, the step that said «¡Clase terminada!»),
  drawn as today's page without the tabs: the stamp settles into the frame, «Tu estampilla de hoy» and «Timbrar con la
  fecha de hoy» wait in the bar at the bottom. The tap plays the `stamp` cue and a 20 ms pulse on Android, gives the
  iPhone's haptic through the hidden switch under the button, strikes the postmark, dips the page, says «Timbrada con la
  fecha de hoy. Ya puedes decir: …» to a screen reader, moves the focus to the way on and scrolls to the line. 0.4 s
  later the class's own cue plays (`done`, `week` after a review with its result, `keepsake` for «De vuelta»).
- **What the class leaves.** «Ya puedo decir:» with the phrase the learner was asked to say to someone (one they can
  hear as it was recorded, a choice of theirs in it first; a phrase with words they typed, a name, which only the
  phone's voice reads and inside WhatsApp often does not sound, only when every phrase has some, and then with how it
  sounds under it: tester round 3, m8), its listen button, and the other phrases of the class under «Y también:» (the old
  screen listed them all). A review keeps its result card under its line. A week's review says what the week was for in
  the learner's voice («Ya puedo hablar un minuto de mí, en inglés.»); «De vuelta» says «Volví, y mis frases siguen
  aquí.»; Tu repaso, «Repasé mis frases de la semana.».
- **Labels** follow the coordinator's example and add the picture: «Estampilla de la clase 3, Hablemos de música, 3 de
  diciembre, con un violín.»; before the strike, «…, con un violín. Todavía sin fecha.».
- **Haptics.** The hidden switch sits under «Timbrar», under «Me pasó» and under the class's last tap, only on an
  iPhone, with «Sonidos» on and motion allowed.

Departures from the design, in phase 1:
1. The derivation is `js/bitacora.js`, not `L.stampsOf` in `js/logic.js`: that file is already past its size limit.
2. The ritual is the class's own last screen, not a phase of home. «Continuar» goes to what the class offered before
   (the spoken class or the animal at the end of week 1), and «Listo, volver al inicio» to home, as before.
3. The postmark sits further right than in the prototype, over the stamp's right edge, so the picture stays readable.
4. The page header names today's place («Semana 1 · clase 4») only after a class; before it the class card says
   «Semana 1» and «Tu clase 4: …», as home did.
5. Until every topic has its picture (phase 5, by another agent), a topic without one is its name set in type with its
   English caption (FORMULA 1, SOCCER…) and a small icon of its kind.

**Phase 2, «Mi semana» and «Mi álbum» (live).**
- **The tab.** «Mi avance» is «Mi bitácora» (same place, an open book for its icon; its view keeps the name `avance`).
  `js/app/album.js` draws it: «Mi semana» and «Mi álbum» are two buttons at its top. It opens on the week of today's
  class; else on the week the learner is in, once it has a class; else on the last week lived, which ends by naming the
  next one.
- **The week** is a page with one place per class («Clase 7» to «Clase 12» in week 2; «Clase 1», «Tu repaso»… from week
  3). Each stamp sits beside «Clase 4 · martes 1 dic», the class's title (a button that opens its day) and the line it
  left. The special stamps of a day sit beside its class; a moment on a day without a class has a row of its own. A
  place not done yet is a dotted frame, and the next one says «Tu próxima clase». A finished week says «Tu semana 1 está
  completa.» and «La próxima semana: «Mi semana».». Buttons go to the week before and to the week ahead.
- **The album.** A blue cover with the learner's name, «Desde el …», the three newest stamps and the animal; «Tus
  semanas», each with its six small stamps or dotted places and «Completa»; the next page by its name only («Semana 2
  «Mi semana» · Tu próxima página»); «Días especiales» (the special stamps, each opening its day).
- **A day's page.** Its stamps, each class's title, its line and every phrase with its sound, what the tutor said («Con
  tu profe · …»), «Repetir esta clase», «Ver la clase completa», the special stamps of the day with the learner's own
  words, and the ink marks of the day.
- **Kept from «Mi avance».** «Tus momentos» (named in advance, with «Me pasó»; a moment lived shows its special stamp),
  «Lo que ya sabes» (without the week strip) and the recordings sit under the week. «Tu camino» and «Tu bitácora» became
  the week and the day pages; their «Repetir» and «Ver esta clase» are on the day's page.
- **The special stamps** (`specialsOf` in `js/bitacora.js`): «MI PROFE» for the first talk with the tutor and «ME PASÓ»
  for each moment, with the keepsake's own picture. They replace every keepsake line: the moment's card shows its stamp
  landing, the first talk's card says «Tu primera conversación con tu profe tiene su estampilla en tu bitácora.», and a
  checkpoint's keepsake is its week stamp. Today's page lists the day's special stamps under «También hoy, en tu
  bitácora:». «Me pasó» plays the `keepsake` cue.
- **The animal** is an optional companion: its memories list and «Ponérselo / Quitárselo» are retired; it goes beside the
  greeting and on the album's cover, wearing its newest keepsake of each kind, and its picture opens the album. Its offer
  says «Va contigo en tu bitácora.».
- **Learners who had classes before.** The first day they open this version, home says «Tus clases ya están en tu
  bitácora, cada una con su estampilla.» with «Ver mi bitácora», and the tab says «Tus clases ya están aquí, cada una
  con su estampilla.». The day is kept on the phone (`ye-bitacora`); the profile gets nothing new.

Departures in phase 2:
1. The album always names the week after the last one lived, also while that week is not done yet (decision 7 as the
   coordinator gave it: the weeks lived, and the next one named).
2. «Tus momentos», «Lo que ya sabes» and the recordings stay under the week, where «Mi avance» had them.
3. A learner who once chose what the animal wears keeps that choice in the profile, and it still counts; nothing on the
   page changes it now.

**Phase 3, the tutor's postcard (live).**
- Back from ChatGPT, «¡Volviste!» still sits on top of home. After the two taps (or the summary brought), the talk
  arrives as a postcard (`postcardEl` in `js/app/handoff.js`): «Tu conversación con tu profe», or «Postal de tu profe»
  when the summary came, with the words the card always said (what came out well, what comes back in the review, «Tu
  profe anotó: «…»», or how it went and the phrase that was hardest), «Para: Ana · Mi bitácora» and a stamp box.
- «Guardar la postal en mi bitácora», in the bar, pins it with tape (while it waits, the tabs step aside, as at the end of
  a class, so the bar is not under them). On the first talk the special stamp «MI PROFE»
  lands in the box with the thunk under the finger (the hidden switch on an iPhone), and the `keepsake` cue follows
  (`done` on a later talk); a screen reader hears «Tu postal quedó en tu bitácora.». Then the page's own ending: «Hoy
  hiciste tu clase y además conversaste con tu profe. Lo que sigue: …» and «Continuar», which ends on home with the next
  class in view however the talk was opened. «¿Quieres seguir conversando?» stays under the postcard, and a longer
  talk's new summary still comes in there. The postcard arrives in sight, the focus on its heading, also after
  «Guardar el resumen» far down the screen (tester army, A-14).
- It stays pinned to the day of its class: on today's page under the class's stamp, on that day's page in «Mi
  bitácora», and, when the last class with a talk is from another day, under today's page as the card was. A reload
  before the pin loses nothing: the postcard is simply pinned. Nothing new is stored.

Departures in phase 3:
1. The postcard keeps the card's own sentences («Guardé el resumen de tu profe.», «Estas ya te salen: …») rather than
   the prototype's shorter «Te salieron: …», so what the page said about the talk does not change.

**Phase 5's pictures in the page (live with phase 3).**
- Every stamp on the page is now phase 5's file (`img/stamps/`, listed in `content/stamps.json`, which the page loads
  with the other content and which is optional): `artOf` in `js/bitacora.js` picks the file, `ST.art` in
  `js/app/stamps.js` lays it out as an `<img>` sized by its box (212 × 252, or 252 × 212 for a special one), the
  topic's name in type over a category's stamp (`typeLines`/`typeLayer`, the sheet's code, in the page's own Bricolage
  Grotesque), and the edition's file over it all. The postmark is still drawn by the page, over the file.
- Which picture: a catalogue topic's own; a «Lo mío» class with an interest row, its row's category with the learner's
  words for it (when they fit, 24 letters at most; else the row's name) and the row's English; a topic written for the
  learner, its category by the sheet's rule with its Spanish name and its English from its id; Tu repaso, «De vuelta»,
  the week's review, the first talk with the tutor and each moment, their own. VoiceOver's label takes the picture's
  words from the list («…, con un reloj de arena y las palabras «Historia de la guerra».»).
- The service worker keeps every stamp at install (67 files, about 69 kB gzipped; `stampFilesOf` in `sw.js`) with the
  assets, so a class ended offline still gets its picture; `tests/local_server.py` serves `img/`.
- The motifs the page drew until phase 5 are gone from `js/app/stamps.js`. Without the list (it did not load), a stamp
  is its name in type with a small icon, as a topic without a picture was before.

Departures with phase 5's pictures:
1. A pet that is not a cat (her words or the class's answers name a dog, a fish, a bird…) takes the animals' stamp
   with her words in type instead of the cat: a dog is never drawn as a cat. A cat and a dog: the cat's stamp.
2. A catalogue topic keeps its own picture whatever the learner's words (her «ciencia ficción» under books is the book):
   the prototype let the words choose among a few drawn motifs, and phase 5 has one picture a topic. A topic's second
   class has the same picture as its first (phase 5 left the second pictures for later).
3. «Tu minuto» and the checkpoints take the week's stamp everywhere, also on a day's page; `built.minuto` is not used.
4. On a stamp with a name in type, the postmark is struck higher and a little smaller, off the words, so they stay readable.
5. A later talk's postcard carries the tutor's stamp, undated and hidden from screen readers, where it had a drawn
   «POSTAL»; the special stamp «MI PROFE» stays the first talk's.

**Phase 4, a page shared as a picture (live).**
- «Compartir esta página» sits under today's page once it has a stamp and at the foot of a day's page; «Compartir esta
  semana» under a week's page. It opens a sheet (`js/app/share.js`, a `<dialog>`) with the picture made in the phone,
  so the learner sees what goes out: a 1080 × 1350 PNG on the notebook's dotted paper with «Mi bitácora de inglés ·
  Ana», the day in words, the place («Semana 1 · clase 3»), the stamp with its postmark (its file, the name in type,
  the edition), «Ya puedo decir:» with the phrase and its Spanish (or the line a week's review, «De vuelta» or Tu
  repaso leaves), and the wordmark. A week shows its six places: the stamps of the classes done, dotted frames for the
  rest, and its line once complete.
- «Enviar la imagen» hands the PNG to the phone's share sheet as a file, with a short text («Mira mi bitácora de
  inglés: ya puedo decir "I love cats"»). It shows only where the phone can share files (`navigator.canShare`), and
  the picture is drawn when the sheet opens, so the share sheet opens inside the tap. «Guardar la imagen» downloads
  the PNG, and is the main button where sharing files is missing. Inside an app's browser (WhatsApp, Instagram,
  Facebook) a line says: «Si no se guarda, mantén el dedo sobre la imagen y elige «Guardar en Fotos». Después la mandas
  desde WhatsApp.»
- Nothing is uploaded: the canvas is drawn and shared on the phone. The sheet says «La imagen lleva tu nombre y tus
  frases. Tú eliges a quién se la mandas.» A status line says when the picture is ready; «Cerrar» or Escape closes the
  sheet and the focus goes back to the button that opened it.
- The sheet's action («Enviar la imagen», else «Guardar la imagen») and «Cerrar» wait in a bar at its bottom, in sight
  at any size, as in a class; the focus is on «Cerrar» there. The title stays over the part that scrolls, and the
  picture takes what the screen leaves; the line about the name, the status and, where «Enviar» is the action,
  «Guardar la imagen» follow it (tester round 4, M3: with «Muy grande» the sheet opened with no button in sight).
- Live section 53 walks it in every engine: the PNG's size and kind, the file handed to the share sheet and its text,
  a week and a day, the download inside WhatsApp's browser, the sheet at 375 × 667 with 200 % text, nothing uploaded.

Departures in phase 4:
1. The sheet is the page's own, with the picture shown before sending, rather than sharing straight from the button:
   the share sheet must open within the tap, and the picture takes a moment to draw.
2. A day with two classes shares the last one's stamp and line.
3. The ritual's last screen has no share button: today's page, one tap after it, has it.

**Phase 6, surprises (live).**
- Every class keeps its stamp. When a new class ends, the page decides once what it brings besides, and keeps it on
  the class: `c.ed`, the one new stored value (`surpriseFor` in `js/bitacora.js`, called by `js/player.js`).
  - A «Edición especial» after one of the six behaviours since the last class: `r7`, `rm` and `fr` are seen by the
    player while the class runs (a «Me acordé» on a phrase of a week or more; every phrase of the class's «Recuerda»,
    two or more, said from memory; the first «Me acordé» of a phrase from another day), `mo`, `tu` and `bk` are read
    from the profile. `rm` replaced `cl` («Una clase de corrido», every phrase said without hearing it again), which
    rewarded not listening again while the class asks a beginner to tap «Lento» (tester round 3, m4): no new class
    gets `cl`; a class that got it keeps its stamp, its line says only «Dijiste todas las frases de esta clase.», and
    the album keeps it among the learner's editions. The schedule is the one above: weeks 1 and 2, three classes in four that follow a behaviour; from week
    3, one in four; the week's last class gets one whenever a behaviour happened and none came that week; at most one
    a class. It is kept as two letters and, for a recall, the phrase's key (`r7:pets-1.p1`).
  - Else, for a class of a topic that has postcards, a postcard (`pc`): the learner's first in the first such class
    from class 3 on, then about one in five (tester round 4, m6, the owner's decision: an engaged learner has an
    edition in three classes in four in weeks 1 and 2, and 63 % of them saw no postcard in two weeks). Read from the
    classes kept, like the rest: nothing new is stored.
  - A card is never given twice (tester army, A-10: a topic has two, and the third came again as new: 48 % of the
    learners on one topic had a repeat within six weeks). A class's card is the first of its topic's that no class
    before it showed: the topic's own, then its category's (`CARDS_AFTER` in `js/bitacora.js` for a catalogue topic,
    chosen by hand; a generated topic's or an interest row's as its stamp's, as before). Once every one was given, the
    topic brings no postcard, and a class that kept one then (decided before this rule) shows none.
  - When the class saw several behaviours, the edition names first one the learner has no edition of yet (tester
    round 4, m3: «Inglés de verdad», «Conversaste con tu profe» and «De vuelta a tus frases» never came to a learner
    who remembers something in every class), then the one that says most about learning.
  - Nothing on the learner's first class, on Tu repaso or «De vuelta» (postcards), or on opening the app.
- The reveal: the stamp settles plain; at the strike, 0.45 s later, the edition's file (warm margins, the ribbon, the
  dotted gold frame, two sparkles) comes in and a light passes over the stamp. The two-note `ready` chime plays
  instead of the class's cue; Android vibrates 10-70-10-70-26; the iPhone keeps the strike's single haptic. A line in a
  sun-coloured box says what it was for: «Edición especial. Te acordaste de «I love cats.», que aprendiste hace 12
  días.» A screen reader hears it with the strike, and the stamp's label says «edición especial». With "reduce
  motion" it is simply there. Home and the day's page keep the line under the stamp. With large text or on a short
  screen the line comes before «Ya puedo decir», and once the stamp has shown its edition the page brings it into
  sight over «Continuar» (tester round 4, m1: at B's sizes it arrived under the button).
- A postcard: «Una postal para ti», two lines in English with their Spanish and a listen button each, «De: Gatos y
  mascotas · Para: Ana» and the topic's own stamp. It comes in after the line at the strike («Te llegó una postal.»
  for a screen reader) and stays under its stamp on today's page and on its day's page. With large text or on a short
  screen «Te llegó una postal.», in the edition's sun-coloured box, and the card come before «Ya puedo decir», brought
  into sight as an edition's line is. `content/postcards.json`
  holds 114 reviewed cards: two for each catalogue topic and two for the history interest row, and three to eight
  for each stamp category, which a topic written for the learner or an interest row with no cards of its own takes
  (`cardsOf` in `js/bitacora.js`: the category of its stamp). Every claim was checked against sources
  (`docs/postcards-sources.md`), and every English line is voiced with the lessons (`tools/audio/sentences.js`).
- «Mi álbum» ends with «Ediciones especiales»: «Aparecen de vez en cuando, después de algo que hiciste con tu
  inglés.», and the six kinds by name. One lived shows its latest stamp and its day and opens that day; one not lived
  yet is a stamp's shape in dots with a star, its name and how it comes («Aparece cuando recuerdas una frase que
  aprendiste hace más de una semana.»). No count, no lock.
- «What it is not» holds (the brief made it binding): nothing is spun, opened or tapped to reveal (the edition comes
  with the strike that every class has, and a postcard simply arrives); no timer and nothing that expires; no streak;
  nothing for opening the app (the decision is made only when a class ends); no notification mentions a surprise; no
  surprise asks for more time or money.
- Live section 54 walks it (the week's review that brings the edition, the reveal, its chime and vibration, home and a
  reload, the album, a postcard at the strike and on home, "reduce motion", 375 × 667 with 200 % text), and section 56
  the postcards of a topic with no cards of its own (a «Lo mío» row's and a generated topic's, each from its category
  and on its own stamp, the name in type over the picture); the unit tests cover the schedule's rates, the rule for
  the week's last class, the behaviours, the kept decision and its line, the postcards' turns (a topic's own, and a
  category's across a generated topic and an interest row) and the content file (cards for every topic and category,
  copy and audio rules).

Departures in phase 6:
1. The seed is the learner's name and first class, without the first class's day: the same path decides the same on
   any day, so the walk is the same every day. Once decided, nothing is drawn again (a rename changes nothing kept).
2. A postcard is decided and kept like an edition (`pc`) rather than recomputed from the seed: a class from before the
   surprises has no decision, so no old day changes, with no date cut. Which card is still worked out (its topic's
   next one).
3. A postcard comes from its class's own topic (a «Lo mío» class: the interest row's), not from the learner's topics in
   turn, so a past day's card stays the same when the topics change. A topic written for the learner, or an interest
   row, with no cards of its own takes its category's (the category of its stamp), in turn across that category; a
   class that kept no `pc` still gets none, so no old day changes. Since the tester army (A-10) no card comes twice:
   a topic goes on with its category's once its own were given, then has none, and a day whose card was one given
   before shows none.
4. Nothing on the learner's very first class: the first stamp is the plain one.
5. `cl` counted a tap on «Lento» or «Normal» on a phrase's own screen after it played; since tester round 3 (m4) no
   listen is counted at all: `rm`, «Recuerda» said from memory, took its place.
6. Two postcards a catalogue topic instead of about four; the categories add three to eight each, more for the
   categories of the two learners' interests (history, science, animals, music, work, tech).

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
   - The one exception came later, at the owner's request: the six kinds of special edition appear in the album as
     dotted shapes with a plain hint («Sorpresas»).
2. **The memory stamps have no tiers.** The special stamps (the first talk with the tutor, a moment, «De vuelta») keep
   no rarity and no count. Content plan §8 puts it this way: a keepsake measures nothing. Rarity lives only in the
   special editions, which reward learning behaviours («Sorpresas»).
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

## Every element read from the profile (one stored value: the editions)

| Element | From | Stored? |
|---|---|---|
| The date and «Semana N · clase M» | `today()`; `L.planNext` (`u`, `k`) or `L.whereOf` of today's class | no |
| The dotted frame | a class is offered (`planNext`) | no |
| A class stamp | one per `user.classes[i]` (`lesson`, `date`) | no |
| Its picture | the learner's own words for the topic (`user.own`, «gatos», «música clásica», «ciencia ficción», «historia de la guerra») mapped to a picture; else the class's answers (`c.values`: a dog); else the topic's picture. A generated topic (`gen-*`) or an interest row with no picture shows its name in type with an icon of its kind. A topic's second class takes its second picture | no |
| Its caption | the topic in English, a word the learner meets in class: CATS, MUSIC, HISTORY, SCI-FI. A typeset topic gets its English name (`user.gen`) | no |
| The postmark's date | `c.date` | no |
| «Ya puedo decir: …» | `classInfo(ci).phrases`: the phrase `user.say` picked for "say it to someone", else a recorded one (`sayOf`, tester round 3, m8) | no |
| The week stamp | the class at place 6 of a week (`whereOf().k === 6`: checkpoint 6 or 12, `minuto-uN`); the week's name is `L.UNIT_NAMES` | no |
| First talk with the tutor | the first class with `note` or `self` (`L.livedAt(user, 'tutor')`) | no |
| The postcard | that class's `note` (`ok`, `review`, `comment`) or `self` (`how`, `hard`) | no |
| A moment's stamp | `user.ms[id]` (`d`, and `w` in the learner's words) | no |
| «De vuelta» | a class record `vuelta-uN` (`R.comeback`, 14 days) | no |
| The ink marks of a day | `user.log` entries with `u` (song, video, audio, game, talk) | no |
| A special edition | decided once when the class ends, from the behaviours since the last class ended («Sorpresas») and a seeded draw | yes: `c.ed`, two letters, plus the key of a recalled phrase. Only on the classes that got one |
| A surprise postcard | decided once when the class ends, like an edition (the learner's first from class 3 on, then the seeded draw); the card is the next of its topic's | yes: `c.ed` is `pc` |
| The share picture | all of the above, drawn on a canvas in the browser | no, nothing is uploaded |
| The skin | none: one skin ships | no |

A reload during the ritual loses nothing, because a class that is done is a struck stamp. The profile's 30 kB budget
(`R.fit`) is barely touched: the editions add about 20 bytes to a class that got one, well under 1 kB over twelve
weeks.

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

## Las estampillas

Phase 5's art, ready for the page: 65 stamps and the «Edición especial», all original, in design D's style. Every one
is on the sheet <https://d1r7cqnu0knji5.cloudfront.net/preview/bitacora/stamps.html> (unlinked, `noindex`), at 160 and
72 px, alone and with the edition.

- **Files.** `img/stamps/*.svg`, one a stamp, each an `<img loading="lazy">` or a picture on the share canvas: no outside
  reference, font or metadata. Captions are outlines of the site's Bricolage Grotesque 800, since an SVG image cannot
  use the page's fonts. `content/stamps.json` gives each one `{file, label_en or label_es, alt_es, shape}`.
  `tools/stamps/build.py` writes both (the pictures are in `art.py`).
- **Size.** 67 files, 69 kB gzipped in all (about 1 kB each, against a budget of 120 kB); `content/stamps.json` 11 kB.
- **Shapes.** A class stamp is portrait (viewBox `-6 -6 212 252`) and a special one is wide (`-6 -6 252 212`), as in the
  prototype.
- **What there is.**
  - `topics`: the 26 catalogue topics. Each caption is the page's own English for the topic (`TOPIC_EN` in
    `js/bitacora.js`): SOCCER, RACES, EXERCISE, COOKING, MUSIC, MOVIES, VIDEO GAMES, TRAVEL, BOOKS, PETS, PLANTS, CARS,
    CRAFTS, FAMILY, MY DAY, DATA, TECH, WORK, SALES, HEALTH, TEACHING, MY TRADE, DRIVING, TOURISM, BUSINESS, and I LOVE
    IT for `my-interest`. The one change is RACES for `formula1`: a stamp carries no trademark.
  - `built`: «Tu repaso» (REVIEW), «Tu minuto» and «De vuelta».
  - `tutor` (MI PROFE) and the eight `moments` (ME PASÓ), each with its keepsake's picture.
  - `weeks`: one picture per week after its name, on warm paper with a double gold frame.
  - `categories`: fifteen, for topics with no stamp of their own.
  - The milestones keep the prototype's Spanish captions (`label_es`): MI PROFE, ME PASÓ, SEMANA N, TU MINUTO and DE
    VUELTA.
  - Phase 1's `artOf` already takes this file as `ctx.art`.
- **«Edición especial»** is one more file per shape (`edition`), laid over any stamp in the same box. It adds warm
  margins, the «ESPECIAL» ribbon, a dotted gold frame and two sparkles. The label gains «, edición especial».
- **«Tu minuto»** closes its week, so in the ritual its class takes the week's stamp, as in the prototype.
  `built.minuto` is for «Tu minuto» shown on its own, for example on a day's page.
- **Labels.** `alt_es` is always «Estampilla: » and the picture («Estampilla: un gato»), so the page can put the kind
  and the date around the picture's words.

**The categories:**

| Key | Icon | Examples |
|---|---|---|
| `history` | an hourglass | wars, ancient times, museums, coins, mysteries |
| `science` | a rocket | science fiction, astronomy, dinosaurs, maths |
| `music` | two notes | songs, instruments, dance, opera, radio |
| `arts` | a palette | photography, theatre, writing, fashion, hair, crafts |
| `animals` | a paw print | dogs, birds, bees, horses |
| `food` | a plate | baking, wine, coffee, cheese |
| `health` | a beating heart | nursing, yoga, meditation, psychology |
| `sport` | a ball | climbing, surf, martial arts |
| `nature` | mountains and a sun | fishing, the sea, mushrooms, recycling |
| `travel` | a suitcase | backpacking, languages, maps, trains |
| `tech` | a laptop | data, robotics, electronics, drones |
| `family` | a family | parenting, family history |
| `home` | a house | decorating, carpentry, plumbing |
| `work` | a briefcase | marketing, accounting, law |
| `general` | a star | everything else: chess, cards, news |

**How a generated topic is mapped.** A generated topic (`gen-*`) and a «Lo mío» class take their category's stamp:
1. With an interest row (`row` on the generated entry, or the row the learner matched), the topic takes `rows[row]`.
   All 162 rows are mapped by hand.
2. Otherwise it takes the category with the most keyword hits in the topic's id, Spanish name and keywords. Matching
   works as `keywordHits` in `js/logic.js`, and the topic's emoji counts as one more hit. Ties go to the earliest hit,
   then to `order`.
3. With no hit, a job goes to `work` and anything else to `general`.

The rule puts 161 of the 162 rows where the hand list does: `true-crime` goes to history by the rule and to general by
hand. `categoryOf` in the sheet is the rule as code, with a table of examples.

**The name in type.** Over the category's file the page lays an `<svg>` with the same viewBox. It carries:
- the topic's Spanish name in capitals, at the panel's foot, as large as fits on up to three lines;
- its English name as the caption: from the id (`gen-war-history` gives WAR HISTORY), or a row's `thing.en`, else the
  category's `label_en`.

`type` in `content/stamps.json` holds the measures and the letters' widths. `typeLayer` in the sheet is the code to
copy, and it also serves the share canvas.

**Checked:**
- WebKit as an iPhone 13 and as a desktop at deviceScaleFactor 2: no console errors, all 67 files load, nothing wider
  than the screen;
- axe-core 4.14.1 finds no violation;
- every SVG passes xmllint;
- in greyscale every picture keeps its meaning (the sheet's «Ver en gris»).

**Not done:**
- a second picture for a topic's second class (the plan's «one or two»), about 30 kB more;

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
  A special edition adds «, edición especial» to the stamp's label and «Edición especial: …» to that line.
- **The editions are words too.** The album's silhouettes are hidden from VoiceOver, and their name and hint are text.
- **Names match what is on screen.** A day is opened by the class's title, which is a real button whose name is its
  text (axe's `label-content-name-mismatch`). The stamp beside it is a labelled picture that a finger can also tap.
- **Large text** was tested at 149 % (an older learner's phone) and 200 % on 375 × 667.
  - There is no horizontal scroll.
  - The ritual's way on stays in a bar at the bottom, as in a class (`docs/ux-lesson-player.md`). After the strike
    the page scrolls to the line. On a short screen (Display Zoom inside a browser's bars, page zoom, with «Muy
    grande») the page opens as far down as the stamp needs, so «Timbrar» covers none of it (tester round 4, m1).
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
- **Android haptics:** one `navigator.vibrate([20])` at the strike, and a special edition's own pattern,
  `[10, 70, 10, 70, 26]`, at its reveal.
- **A special edition plays the page's `ready` chime** (two notes, up a fourth) instead of `done`. The iPhone keeps the
  strike's one haptic, since nothing is tapped to reveal it.
- **Never:** a sound per stamp in the album, a fanfare, a sound for a day without a class, a buzz for anything wrong.

## What it is not

- No confetti, fireworks, trophies, medals, crowns or "¡Felicitaciones!" banners.
- No streak, no "días seguidos", no broken chain and no calendar with holes. A missed day leaves nothing.
- No points, XP, levels, rarity, "colección completa", counters ("3 de 12", "te faltan…") or locked or grey
  silhouettes.
- No leaderboard, no comparison with anyone, no public profile. Sharing is a picture the learner sends.
- No stamps for speed, accuracy or recall, since nothing is graded, and no stamp per phrase (no inflation).
- No reminders that guilt ("¡no pierdas tu racha!").
- No wheels, chests, loot boxes, timers, expiring rewards or notifications that tease a reward. The surprises reward
  learning behaviours only («Sorpresas»).
- No childish art: the stamps are adult illustrations.

## Sorpresas (refuerzo intermitente)

The owner asked how intermittent reinforcement applies here. The answer is a fixed base plus a variable layer that
rewards real learning behaviours only. It never rewards opening the app, and nothing in it manipulates.

**The base, always.** Every class gets its stamp and its postmark. Effort is always acknowledged, and in the first
weeks this is what builds the habit.

**«Edición especial».** A variant of the class's stamp.
- **How it looks.** Warm paper, a dotted gold frame, an «ESPECIAL» ribbon across the corner and two sparkles. In ink it
  is a second ring of gold dots that follows the stamp's shape, with four small stars.
- **Its own reveal.** 0.45 s after the strike, the frame and ribbon come in and a light passes over the stamp.
  - The page plays its two-note `ready` chime instead of `done`.
  - Android vibrates its own pattern (10-70-10-70-26 ms). The iPhone keeps the strike's single haptic, because the
    switch gives one haptic per tap and nothing is opened by a second tap.
- **A line says what it was for, never a number.** For example: «Edición especial. Te acordaste de «I read science
  fiction.», de ayer.»
- **With reduced motion** the edition is simply there.

| The behaviour | Its line | What it reads | Known |
|---|---|---|---|
| `r7` A «me acordé» 7 or more days after the phrase was learned | «Te acordaste de «I love cats.», que aprendiste hace 21 días.» | the hit in `recallResult` with `daysBetween(ph[k][0], today) >= 7`: the hit that sets `ph[k][3]`, counted by `L.recalled7`. The review brings old phrases back unannounced, so it comes on its own schedule and rewards retrieval itself | in the class («Recuerda») or the day's review |
| `rm` Every phrase of the class's «Recuerda» said from memory, two or more (it replaced `cl`, which rewarded not listening again; tester round 3, m4) | «Dijiste de memoria todas las frases de «Recuerda».» | the answers to the class's «Recuerda» steps (`P.rc`, kept with the class in progress): all «Me acordé» | in the class |
| `fr` The first «me acordé» of a phrase from an earlier day | «Te acordaste de «I read science fiction.», de ayer.» | a hit on a phrase learned before today whose gap was still one day (`ph[k][1] === 1`): never remembered yet, or remembered again after a «todavía no» reset it. Both are worth marking | in the class or the day's review |
| `mo` A real-life moment logged | «Anotaste un momento con inglés de verdad.» | `user.ms[id].d`, or a `user.log` entry with `u`, after the last class's day | the profile |
| `tu` A talk with the tutor | «Conversaste con tu profe por voz.» | `note` or `self` on the previous class | the profile |
| `bk` Coming back after three or more days without a class | «Volviste a tus frases.» (never the days away) | `daysBetween(last class's date, today) >= 3` | the profile |

The behaviours since the last class ended are gathered when a class ends. When several happened, the line names first
one the learner has no edition of yet, then the one that says most about learning, in the order `r7`, `rm`, `fr`, `mo`,
`tu`, `bk` (tester round 4, m3: a learner who remembers anything had one of the first three nearly every class, so the
last three never came).

**The schedule** (`surpriseFor` in `preview/bitacora/bitacora.js`):
- In weeks 1 and 2, three classes in four that follow a behaviour get an edition: a small surprise in most classes.
- From week 3, one in four.
- **No droughts:** if no class of the week got one, the week's last class does whenever a behaviour happened, and «Tu
  minuto» always has recalls.
- At most one edition per class, and never two surprises in one ending: a postcard waits for another class.
- **Seeded:** the draw is a hash of the learner (their first class's day and their name) and the class, mapped to
  [0, 1). It is the same every time, so a reload never draws again.

**What is stored.**
- Three of the six behaviours (`r7`, `rm`, `fr`) are known only while the class runs. So the decision is made once,
  when the class ends, and kept on the class: `c.ed`, two letters, plus the key of a recalled phrase.
- That is about 20 bytes, only on the classes that got an edition, and travels with the profile like everything else.
  No endpoint, table or job changes.
- It is the only new value in the whole design. In the live page a postcard is kept the same way (`c.ed` is `pc`,
  phase 6's departure 2), and its card is worked out from its topic.

**The album's mystery.**
- «Ediciones especiales» lists the six kinds under «Aparecen de vez en cuando, después de algo que hiciste con tu
  inglés.»
  - A kind that has happened shows its latest stamp and its day.
  - A kind not yet lived is the shape of a stamp in dots with a star, its name and a plain hint, for example «Aparece
    cuando recuerdas una frase que aprendiste hace más de una semana.»
  - There is no count ("2 de 6"), no progress bar and no lock.
- **This bends the rule of `docs/avatars.md`** ("never a grey silhouette") for this one set, at the owner's request. It
  follows the plan's own precedent: the eight moments are named in advance so a learner recognises them (content plan
  §8). The hints name learning behaviours the same way; they do not name prizes.
- **The hints say «Aparece cuando…» and never «Se gana…».** The walk forbids "gana", "ganar", "premio" and "colección"
  on screens with keepsakes (`pictures()` in `tests/live/helpers.js`), because a keepsake is never a prize. The same
  words stay out of the editions.
- Everything else in the album still shows only what was lived.

**Surprise postcards.**
- A class that brought no edition may end with a short postcard: the learner's first comes in the first such class
  from class 3 on, of a topic with cards; after it, about one class in five. It is seeded like the editions, and kept
  like them (`pc`). Never on class 1, Tu repaso, «De vuelta» or a week's review, and never two surprises in a class.
  Over 500 made-up learners for six weeks (`surpriseFor`, tester round 4, m6): of those who remember something in every
  class, 88.8 % see a postcard in weeks 1 and 2 (37.2 % before), and postcards come in 10.0 % of their classes over six
  weeks (7.9 % before), 3.6 a learner.
- It holds two lines in English with their Spanish, from one of the learner's topics («De: Música y baile · Para: Ana»),
  and stays on the day's page.
- **Rules for their words:** original; true and stable (no records, no counts of today), or told as a story people
  tell ("People say…"); a story made up says so ("Imagine…"); a myth is told as a myth, never as true; no country or
  group blamed or praised; no dark subjects and no violence; A1–A2 English; the learner's own words where they fit
  (her cat, Mishi). Each card's sources are in `docs/postcards-sources.md`.
- **In the app** they would be content files per topic, about four each, reviewed like lessons and with their audio
  rendered like any phrase so they can be heard.
- **The prototype's postcards for A:**
  1. "Cats sleep twelve to sixteen hours a day. / Maybe Mishi is right."
  2. "People say Beethoven could not hear the applause. / Someone turned him around to see the people clapping."
  3. "In marketing, a CTA is a call to action. / It's the button that says: Try it now!"
  4. "A group of cats is called a clowder. / Now you know a rare word."
- **The prototype's postcards for B:**
  1. "In 1872, sailors found a ship with nobody on board. / People still tell the story. Nobody knows what happened."
  2. "The word "robot" comes from a play written in 1920. / Now robots are in many stories."
  3. "There is a book, about 600 years old, that nobody can read. / People still try."
  4. "The old robot read every book in the library. / Then it asked: what is a friend?" This is original, in the spirit
     of the science fiction he reads, with none of its characters or text.

**Why this is sound.**
- Remembering a phrase a week later is the behaviour that makes it stay (retrieval practice). Rewarding it now and then
  strengthens the habit of trying to remember, and a miss is never punished: the phrase just comes back, as now.
- Each surprise says what real thing it celebrates. The base never depends on luck.

**What it is not:**
- no wheels, chests or loot boxes: nothing is spun, opened or tapped to reveal;
- no timers and no reward that expires;
- no streak that can be lost;
- no points for opening the app;
- no notification that teases a reward ("¡hoy podría tocarte…!");
- no surprise that asks for more time or money.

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
| 6. Sorpresas | The player tracks the three in-class behaviours. `L.surpriseFor` (Node-tested: seeded, at most one per class, at least one a week, a reload never changes a class's edition) and `c.ed`. The edition's frame for every stamp, the reveal and the album's «Ediciones especiales». Content agents write about four postcards per topic, with their audio. The walk checks the forbidden words on the album | M, 2–3, plus the postcards' content |

The total is about 11 to 15 agent-days. There is no backend and no API spend. The only new stored value is `c.ed`. The
week strip and the retired screens go in phases 1 and 2 if the owner agrees.

## Open questions for the owner (each with the default that applies)

1. **Which skin?** Default: postage stamps and postmarks.
2. **The album: the weeks lived and the next page, or twelve pages from the start?** Default: lived and next (decision
   7).
3. **Retire the week strip of days on home?** Default: yes. The days with English stay on each day's page.
4. **The animal:** keep it as an optional companion on the cover and the greeting, move its items onto the special
   stamps, and retire «Mi animal»'s wear/swap? Default: yes.
5. **The shared picture carries the learner's first name?** Default: yes. They see the picture before sending it.
6. **English captions on class stamps (CATS, MUSIC, HISTORY)?** Default: yes. They are words met in class.
7. **The album's silhouettes of the six special editions** bend `docs/avatars.md`'s rule. Keep them? Default: yes, these
   six only, with «Aparece cuando…» hints.
8. **Who writes the surprise postcards?** Default: content agents, about four per topic, checked for facts like the
   lessons.

## The prototype (`preview/bitacora/`)

- **What it shows.** One class is simulated; everything around it is real. Each learner's days count back from today,
  so the postmark carries today's date. «Ajustes del prototipo» switches between:
  - **A at the end of week 1:** her five classes, a day skipped without a mark, her first talk with the tutor, a
    moment, three special editions and a postcard. Her class 6, «Tu minuto», closes the week. It ends with a surprise
    postcard (Beethoven) and no edition: the behaviour happened and the draw said no, as it often will.
  - **B on day 2:** a rocket from yesterday (science fiction). Today's class leaves a map (history), revealed as a
    special edition because he remembered yesterday's phrase. His first talk with the tutor and its postcard can be
    tried live.
  - **A back after 15 days:** «De vuelta», as a special edition («Volviste a tus frases»). Her next class shows a recall
    from 21 days before.
  - The simulated class says what happened in it («En esta clase (simulado)»), so the surprise that may follow can be
    read. The draw's salt is chosen so the three live classes show one of each surprise.
  - The two skins, the twelve-week album for comparison, a preview of reduced motion, and «Sonidos y vibración».
- **Files.** `index.html`, `bitacora.css`, `bitacora.js` (the screens, the stamps read from a profile of the page's
  shape, the thunk), `stamps.js` (the art, both skins) and `share.js` (canvas, Web Share, the download fallback).
  - It reuses `../interactions/kit.js` and `kit.css` (cues, haptics, the lesson audio and its listen buttons) and the
    site's fonts and sound files.
  - It stores only `ye-bitacora-proto` in the browser.
- **Size, gzipped.** The prototype's own files are 38 kB. With the shared kit they are 49 kB. The site's fonts (35 kB)
  are cached, and three cues (`week`, `keepsake`, `ready`) are fetched after the first tap. That is within the 60 kB
  budget.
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
