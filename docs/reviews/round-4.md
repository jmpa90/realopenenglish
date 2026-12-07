# Tester round 4 (6 Dec 2026): the two learners on the live site, after round 3's fixes

Two real learners, as neutral personas (`docs/ux-two-learners.md`), walked the live site at
<https://d1r7cqnu0knji5.cloudfront.net> as it stood at `56a47ba`. The page and its 37 scripts were compared byte for
byte with that commit; the service worker is `694e7e97e6ef` and the page plays `audio/k8/`. The version was the same at
every look from 22:05 to 23:20 UTC, so the whole walk is that build. At 23:28 UTC the live site was `5f0929b`, where the
page takes the phone's own text size: a short look at it is in its own section, after the findings.

- **A**: younger, iPhone, opens the link from WhatsApp, uses the ChatGPT talk, carries her progress to the home-screen icon.
  Walked for 20 days: week 1 and half of week 2 inside WhatsApp, the rest of week 2 and all of week 3 in the icon.
- **B**: older, iPhone from WhatsApp, zero English, slow reader, large text. Walked for his first two weeks (days 1 to 14,
  one day missed, one gap of four days), then two more classes to the end of his week 2, and a return after 16 days.

Findings: **0 blocker, 3 major, 6 minor, 10 polish**. Of round 3's 27 fixes, **21 hold, 6 are partly met, none
regressed**. Nothing stopped either learner. What hurts most:

1. The first morning of week 3, home tells both learners that every topic of theirs «llega hasta aquí por ahora» (M1).
   A is a few classes away from it.
2. With Display Zoom inside a browser's own bars, B's class hides «Lento», «Normal» and the answer of «Conversa» under
   the bar again, from his first class (M2: round 3's M2 and M3 hold where Display Zoom has the whole screen).
3. With «Muy grande» the share sheet opens with no button on it (M3), and B's special editions and his postcard arrive
   under the button (m1).

## How it was run

- **Engines and devices.**
  - Every journey ran in Playwright 1.63 WebKit 26.6 (Safari's engine on Linux, not iOS). The service-worker run ran in
    Chromium 158, on a local copy only.
  - Sizes: iPhone 13 (390×664), iPhone SE (375×667), the SE inside WhatsApp's own bars (375×548), Display Zoom on the
    whole screen (320×568), in the icon (320×548) and inside a browser's bars (320×449: the same 119 px of bars as on
    the SE), Safari's page zoom at 150 % as the page it makes (250×445 on the SE), and Display Zoom with page zoom
    (213×379). Each alone and with the site's «Muy grande» (a 22 px root).
  - B cannot have «Muy grande» before his first class is done (the setting lives in «Sobre mí»), so his first run and
    class 1 were walked at the phone's own text size with Display Zoom and with page zoom.
  - User agents: WhatsApp's in-app browser, Safari, and the icon (standalone, no `Safari/`). Reduced motion was also
    run.
- **Safety.**
  - Every context blocked service workers, except the one local run below, and aborted `**/api/interest**` before
    anything else. Each context proved it with a canary `fetch('/api/interest?key=t4canary')` before anything was typed.
  - Every request the page made to that path was aborted: B's daily retries for the row `history`, A's requests for the
    next week of her generated topic (47 in the runs that logged a summary). The harness exits on any answer from that
    path, and none came.
  - Metrics (`/api/e`) were answered locally with 204. `/api/push/*` was aborted, except `GET /api/push/key` in the icon
    runs. Any other call under `/api/` but `GET /api/me` was aborted (none was made). `chatgpt.com`, `openai.com`,
    Google and YouTube were blocked. Leaving for ChatGPT was simulated with `visibilitychange`, `pagehide` and a reload.
    No popups, no external requests, no response of 400 or more in any run.
  - Days were set with `window.YE_NOW`. No account, no secrets, nothing in AWS.
  - Load: two or three browser sessions at a time, about 250 page loads in under two hours, and 968 audio files
    fetched once over one connection to measure them.
- **Profiles**, both built through the live page itself.
  - B: «guerra, conspiraciones, el ruso que escribe ciencia ficción», Display Zoom inside WhatsApp. First run and
    class 1 on 7 Dec, then «Muy grande» set in «Sobre mí». Ten classes in 14 days (no class on day 4 nor on days 8 to
    10), one of them «⭐ Lo mío: la historia»; about one «Todavía no» in three. Then classes 11 and 12 and the first
    morning of week 3; and, from day 14, a return 16 days later.
  - A: «marketing digital, música clásica, gatos, certificación de AWS, análisis de datos, SQL, Python, cocinar,
    oficina, viajar, series». Eighteen classes in 20 days (23 Nov to 12 Dec) in eight topics, one of them written by
    the generator; a talk with a pasted summary after class 1, a moment, a song logged, the animal; «Copiar mi avance»
    after class 8 and «Pegar mi avance» in the icon; talks opened from home after classes 4, 5 and 8 in side runs.
- **Measured without the page.** The surprises' schedule was run with the page's own `surpriseFor` (the served
  `js/bitacora.js`) over 500 made-up learners; the recordings were measured with ffmpeg.
- **Pictures.** All screenshots (deviceScaleFactor 2) are in
  `/tmp/claude-0/-home-user-dbo2/5cb0e258-ae4c-5fc0-ac8b-dae67bf118a6/scratchpad/tester4/`, written below as
  `tester4/<file>`. They are not committed. The scripts are in the session scratchpad, `t4work/`.

## Round 3's fixes, as the two learners meet them

| R3 | What was fixed | Status | As met in the walk |
|---|---|---|---|
| M1 | Home's start button on the first screen | holds | A: 17 mornings of 17. B: every morning at Display Zoom + «Muy grande», and at every combination of two of his ways. With all three at once it is cut by 82 px. |
| M2 | Class 1's first phrase plays; the speeds stay in sight | partly | It plays by itself, slow then normal, and the English plays it. The speeds hold with «Muy grande» and with page zoom, but not with Display Zoom at the phone's own size inside a browser's bars (M2 below). |
| M3 | «Conversa» shows what to answer | partly | Holds on the SE with «Muy grande», with page zoom alone and with Display Zoom + «Muy grande» on the whole screen. The answer is under the bar at 320×449, with or without «Muy grande», and with page zoom + «Muy grande» (M2 below). |
| M4 | The first run's way on | holds | The landing's button, the name and the box to write in are on the first screen at Display Zoom, in the bars (the box cut by 69 px, its first line in sight), with page zoom, and in the icon. |
| M5 | The icon is not WhatsApp's browser | holds | In the emulated icon `IN_APP` is false, «Un aviso en tu teléfono» is offered, and the thunk played at the end of A's ten classes there, each followed by its cue. A real icon is still to be seen once. |
| M6 | One interest, one topic; the ninth is said | holds | «Marketing digital» is 📈 alone; «Series» is said with «Sumarlo ahora», which adds it. See p5. |
| M7 | The tutor remembers the last talk | holds | Class 4's and class 8's texts carry «Mi profe anotó: "…"» from class 1. After a talk with two taps, class 5's carries «Me fue más o menos. La que más me costó: …». |
| m1 | The ritual with large text | partly | The stamp, what it is and «Timbrar» share the screen on the SE and with Display Zoom + «Muy grande». In the bars, or with page zoom + «Muy grande», «Timbrar» covers the stamp's lower 43 to 45 px. After the tap the stamp always stays (m1 below). |
| m2 | One name, «Semana N · clase K» | partly | Home, the intro, the ritual, the week, the album, both shared pictures and the tutor's text agree. Home's offer still says «Practicar tu clase 8 conversando» (m5 below). |
| m3 | The aborted request, one wording | holds | «Sobre mí»: «todavía no pudimos pedir tus clases propias: lo intentamos de nuevo otro día, sin que hagas nada», as home. |
| m4 | «Todo de memoria» for «Una clase de corrido» | holds | A got it after classes 4 and 5; nothing counts a listen. See m3 below for the kinds that never come. |
| m5 | The install card's words in WhatsApp | holds | «Toca la barra de la dirección (abajo, o arriba en algunos iPhone)…». |
| m6 | No migration line after a paste | holds | None after the paste, from the icon's first screen and from «Sobre mí». |
| m7 | «Pegar mi avance» in the icon's «Sobre mí» | partly | It is there, asks before replacing, and «No» changes nothing. A class left half-way in the icon survives the replacement (m4 below). |
| m8 | «Ya puedo decir» prefers a recorded phrase | holds | B: «I read science fiction.», not the one with his book's title; class 5: «He's my friend.», not the one with a name. |
| m9 | The steps page keeps both ways on | holds | «Abrir la conversación en ChatGPT» and «Hoy prefiero seguir solo aquí» on the first screen at the end of A's classes and from home. |
| m10 | «Sobre mí» opens on the text size | holds | First card, first lines. 7.5 screens for B at Display Zoom + «Muy grande». |
| p1 | «Atrás» keeps its word | holds | No word wider than its button on the topics screen at any size B can reach there. |
| p2 | The tab labels grow | holds | 14.4 to 17.9 px on the SE. At Display Zoom they stop at 14.9 px (p10 below). |
| p3 | «Quitar» is wide enough | holds | 51, 61 and 71 px wide at 320 px with the three sizes. |
| p4 | Heading order | holds | axe-core 4.14.1: no violation on 22 screens; one `h1` each. See p6 for the icon's first screen. |
| p5 | Reduced motion has no delays | holds | The line, the edition and its note are there at once (delays 0 s); no hidden switch, no smooth scroll. |
| p6 | «⭐ Lo mío: la historia» alone | holds | As written. |
| p7 | The landing's intro | holds | «Así suena», «Lento», «Normal», «Ya la dije». |
| p8 | «Lo que conté de mí» travels whole | holds | A's eleven interests are in the tutor's text, uncut. |
| p9 | The ChatGPT offer's sizes | holds | The question and both answers are on the first screen at every combination of two. With «Muy grande» the answers are 23 px beside 25 px text: no longer a small clamp. |
| p10 | The stamp's word, with its Spanish and its sound | partly | The line is there and reads well. A tap plays a recording for B's two words and for one of A's ten; the rest go to the phone's voice (m2 below). |

## Blocker

None.

## Major

### M1. The first morning of week 3, home says every topic «llega hasta aquí por ahora» (both)

- **Steps.**
  1. Finish the week-2 review (class 12).
  2. Look at home, that day and every morning until week 3's first class is done.
- **Expected.** «Semana 3», «Tu clase 1: …» and the start button, as every other morning.
- **Actual.** Under the class's title the card lists one line for every topic the learner has had a class in:
  - A, in the icon, 5 and 7 Dec: «Ciencia de datos llega hasta aquí por ahora. Seguimos con Programación y tecnología.»,
    then the same sentence for Oficina y administración, Música y baile, Gatos y mascotas, **Programación y
    tecnología**, Cocina and Viajes. Seven lines, the start button stuck over the third.
  - B, 22 and 23 Dec: «Libros y lectura llega hasta aquí por ahora. Seguimos con Libros y lectura.»
  - It is not true. Week 3's classes exist in all of them but pets, and the class the same card starts is in the
    topic it says has ended (A played `programming-13`; B's card starts «¿Y tú lees?», `reading-13`).
  - A learner who reads it at the end of two weeks reads that her topics are over.
- **Screenshots.** `tester4/A-home-semana-3.png`, `tester4/A-home-semana-3-pagina.png` (the whole page),
  `tester4/B-home-semana-3-zoom-muy-grande.png`.
- **Suspected.** `js/app/home.js` `classCard()`: `topic(id).sessions === plan.n - 1`. Every catalogue topic has
  `sessions: 12` (`content/catalogue.json`), so the line is true for a generated topic or «Lo mío» after their three
  classes, and fires for every topic when the plan reaches class 13.
- **Smallest fix.** Say it only for a topic with no lesson for this class (`!L.hasLesson(C.index, id, plan.n)`) and
  never for the topic the card goes on with.
- **Fixed in af07cac:** the line is said only of a topic the learner had a class in that has no lesson for this class nor
  after it, on the class right after its last one, and never of the topic the card goes on with: on the first morning of
  week 3 nothing ends, for A (pets included: it goes on in week 4) and for B. Walk section 59 (5767549; its seeding
  made steady in 6923285).

### M2. Display Zoom inside a browser's bars: «Lento», «Normal» and the answer are under the bar again (B)

- **Steps.**
  1. Use Display Zoom (320 px wide) with the link opened from WhatsApp or in Safari, where the bars leave 320×449.
     Keep the phone's own text size, as on B's first day.
  2. First run, then class 1.
- **Expected.** As round 3's M2 and M3: the two speeds over «Ya la dije», and the answer of «Conversa» over it.
- **Actual.**
  - Class 1, «Escucha y repite · 2 de 3», the phrase with the title he typed: the first screen is the Spanish, the
    English on three lines, «Así suena: …» and «Ya la dije». «Lento» and «Normal» are 43 px under the bar and the
    instruction 110 px. This is the one phrase with no recording: the phone's voice says it, and inside WhatsApp that
    voice often does not sound.
  - Phrase 3: the speeds are cut by 28 px. Class 2: cut by 28 px, under by 11 px, cut by 28 px.
  - «Conversa · 2 de 2»: the answer is 58 px under the bar, with «Respóndela con tu frase:» as the last line in sight.
    In class 2 both answers are cut by 31 px.
  - In the icon with Display Zoom (320×548) phrase 2's speeds are cut by 42 px; the rest holds.
- **The same with his other ways.**

  | B's text | Start on home | Speeds | Instruction | «Conversa»: the answer | Stamp before «Timbrar» |
  |---|---|---|---|---|---|
  | SE + «Muy grande» (375×667) | yes | yes | yes | yes | yes |
  | SE in the bars + «Muy grande» (375×548) | yes | yes | yes | yes | yes |
  | Display Zoom + «Muy grande» (320×568) | yes | yes | yes | yes | yes |
  | Display Zoom in the bars (320×449) | yes | under | under | cut or under | yes |
  | Display Zoom in the bars + «Muy grande» | yes | yes | cut | cut by 40 to 45 px | cut by 43 px |
  | Page zoom 150 % (250×445) | yes | yes | yes | yes | yes |
  | Page zoom + «Muy grande» | yes | yes | under | 32 px under | cut by 45 px |
  | Display Zoom + page zoom (213×379) | yes | yes | under | cut or under | cut by 25 px |
  | All three | cut by 82 px | under | under | under | under |

  - With «Muy grande» alone on an SE, every step of a class, the ritual and home hold. So do page zoom alone and
    Display Zoom + «Muy grande» on the whole screen, which is where round 3's fixes were measured.
- **Screenshots.** `tester4/B-clase1-frase2-zoom-en-barras.png`, `tester4/B-clase1-conversa2-zoom-en-barras.png`,
  `tester4/B-conversa-zoom-en-barras-muy-grande.png`, `tester4/B-conversa-zoom-de-pagina-muy-grande.png`,
  `tester4/B-ritual-antes-zoom-en-barras-muy-grande.png`.
- **Suspected.** `index.html`: the order for large text is a container query on the step's width in rem (`#screen`,
  `@container (max-width: 17rem)`). 320 px at the phone's own size is 20 rem, so the old order stays, and it needs
  about 480 px of height for a phrase of two lines and 590 for one of three. With «Muy grande» the new order is on, and
  «Conversa» still holds five blocks before the answer's help.
- **Smallest fix.** Let a short screen switch the same order on (a height in rem beside the width). For «Conversa» the
  fix is not obvious: at these heights the answer has to come before the question's Spanish.
- **Fixed in ae9be43 and 11c3939:** a short screen takes the large-text order too: under 37rem high where the step is
  under 20rem wide, the height read from `100svh` so nothing moves while Safari's bars hide. Under 29rem the step and
  its bar have less air; under 24rem (320×449 or 250×445 with «Muy grande») the step's name is for VoiceOver only, and
  «Conversa» puts what to answer and «Ver mi frase en inglés» right under the question with its listen button, the
  question's Spanish under the help (with page zoom «Te preguntan en inglés:» also goes to VoiceOver). B has no English,
  the question says itself, and what he must do is say his phrase; a Spanish line shrunk under the size he reads would
  be one he cannot read. At 320×449 at the phone's own size and with «Muy grande», at 250×445 with «Muy grande» and at
  213×379, every phrase and question of class 1 and class 2 keeps the English, «Lento», «Normal», what to do and «Ya la
  dije», or the question with its button, the answer, its help and «Ya la dije», on the first screen; «Recuerda», the
  quiz and the words in order keep their answers in sight. Walk section 60.

### M3. With «Muy grande» or page zoom, the share sheet opens with no button on it (B)

- **Steps.**
  1. SE or Display Zoom, «Muy grande».
  2. Home after a class, or a day's page: «Compartir esta página».
- **Expected.** The picture and «Guardar la imagen» (or «Enviar la imagen»), and a way to close.
- **Actual.** The sheet covers the page with its title, «La imagen lleva tu nombre y tus frases…» and the picture.
  - SE + «Muy grande»: the sheet shows 630 px of 1027. The picture ends at 593 px, «Guardar la imagen» starts at 861 and
    «Cerrar» at 964.
  - Display Zoom + «Muy grande»: 531 px of 1052, the buttons at 886 and 989. Page zoom alone: 417 of 673, the buttons at
    531 and 614. Page zoom + «Muy grande»: 408 of 1102.
  - Nothing says the sheet scrolls, and the page behind it does not answer. The focus is on «Cerrar», which is not on
    the screen.
  - At the phone's own size «Guardar la imagen» shows on the iPhone 13 and on the SE; «Cerrar» is on the sheet's edge
    or just under it.
  - The page an older learner would send to his family is the moment `docs/ux-bitacora.md` builds for him.
- **Screenshots.** `tester4/B-zoom-mg-compartir.png`, and `tester4/B-se-compartir.png` (the SE at the phone's own size).
- **Suspected.** `js/app/share.js` `sheet()`: the buttons follow the picture and the hint. `index.html`: `dialog.share`
  scrolls as a whole, and `.share-pic img` keeps `max-height: min(46vh, 26rem)`.
- **Smallest fix.** Keep the sheet's buttons in a bar at its bottom, as a class step does.
- **Fixed in cb7f3a5:** the sheet is its title, then what scrolls, then a bar at its bottom with «Enviar la imagen»
  (else «Guardar la imagen») and «Cerrar», in sight at every size; the picture comes first in what scrolls and takes
  what the title and the bar leave (with «Enviar», «Guardar la imagen» waits under it), and the focus is on «Cerrar» in
  the bar. Walk section 60.

## Minor

### m1. At B's size the surprise arrives under the button (B)

- **Steps.** Display Zoom + «Muy grande»; end a class that brings a special edition or a postcard; tap «Timbrar».
- **Expected.** The line that says what the edition was for, as `docs/ux-bitacora.md` asks («a line says what it was
  for»), or the postcard.
- **Actual.**
  - After the tap the screen holds the stamp, «BOOKS · libros», «Ya puedo decir:» and the phrase. The note «Edición
    especial. Te acordaste de…» was cut to its first word or wholly under «Continuar» in 6 of B's 6 editions (139 to
    281 px cut, or 20 to 60 px under).
  - The postcard of his class 11 was 48 px under «Listo, volver al inicio». Nothing on the screen said one had come.
  - The ribbon on the stamp is all that shows, and at that size its word cannot be read.
  - The same in the bars and with page zoom. On the SE with «Muy grande» the note shows. A screen reader hears it.
  - Before the tap, in the bars or with page zoom + «Muy grande», «Timbrar» covers the stamp's lower 43 to 45 px
    (round 3's m1, partly).
- **Screenshots.** `tester4/B-ritual-edicion-zoom-muy-grande.png`, `tester4/B-ritual-postal-zoom-muy-grande.png`,
  `tester4/B-ritual-edicion-zoom-en-barras-muy-grande.png`.
- **Suspected.** `js/app/bitacora.js` `A.strike`: the page scrolls only as far as the stamp stays (round 3's m1), which
  at these sizes leaves the note under the bar.
- **Smallest fix.** With large text, put the edition's note (or «Te llegó una postal») before «Ya puedo decir».
- **Fixed in 43c2621:** with large text or on a short screen the edition's line, or «Te llegó una postal» with the
  card, comes before «Ya puedo decir»; the strike still keeps the stamp in sight, and once it has shown its edition the
  page brings the line, or the card's heading, over «Continuar» (not if the learner touched the page meanwhile). On a
  very short screen the day, «Tu estampilla de hoy» and the stamp are closer, and the page opens as far down as the
  stamp needs: «Timbrar» covers none of it in the bars or with page zoom and «Muy grande». Walk section 60.

### m2. Nine of A's ten stamp words have no recording when she taps them (A)

- **Steps.** A's home after each class, the link opened from WhatsApp: tap the line under the day's stamp.
- **Expected.** The word said as the classes say it (round 3, p10).
- **Actual.**
  - A recording played for DATA only. DIGITAL MARKETING, PETS, MUSIC, COOKING, WORK, TRAVEL, TECH, MY DAY and REVIEW
    went to the phone's own voice. Inside WhatsApp that voice often does not sound (`js/app/audio.js` says so), and A
    does her first classes there: a 🔊 that may do nothing.
  - B's two words, BOOKS and HISTORY, played their recording every day.
  - The files exist for most of these words (only «Pets» and «Tech» have none). The page finds one only when the lesson
    whose index holds the word is loaded: «data» is a word of her first class, «music» of a class she did not take.
  - 32 of the 35 caption words are not in the shared index, which is the one always loaded.
- **Evidence.** `t4work/jW.log`: one line per day with the word and what the tap played.
- **Suspected.** `js/app/audio.js` `audioHas()` and the indexes loaded; `tools/audio/sentences.js` (the shared list).
- **Smallest fix.** Add the captions (`GLOSS` in `js/bitacora.js`, the generated topics' English names) to the shared
  list of the audio render.
- **Fixed in 1b89094:** the render's list puts every caption a stamp can show in the shared index the page always
  loads, as the page says it: the glossed captions, the stamps' own, each interest row's thing and each generated topic's
  English name (195 captions with the site's topics). The Audio run 47721448733 rendered the eight that had no recording
  (Pets, Tech, Arts, Crafts, Teaching, Tourism, My trade, Rc cars: slow against normal 1.756 / 1.8 / 2.107, loudness
  -16.3 to -16.1 LUFS, true peak at most -1.6 dBTP) and indexed the rest. Unit test in `tests/bitacora.test.js`.

### m3. The album promises three editions that her own behaviours do not bring (both)

- **Steps.** A after three weeks: «Mi bitácora», «Mi álbum», «Ediciones especiales».
- **Expected.** A kind she lived shown as lived, or a hint that stays true.
- **Actual.**
  - «Inglés de verdad: Aparece cuando anotas un momento en que usaste inglés de verdad.» is still a dotted shape. She
    noted a moment on 24 Nov and a song on 28 Nov; the stamp of that moment is two rows above, under «Días especiales».
  - «Conversaste con tu profe: Aparece después de conversar con tu profe.» is still dotted. She did, on 23 Nov; its
    stamp is also two rows above.
  - B's «De vuelta a tus frases: Aparece cuando vuelves a tus clases después de unos días.» is still dotted after a
    return from four days and one from sixteen.
  - Each time another behaviour of the same class was named instead (a phrase remembered), or the draw said no. A
    learner who remembers anything has one of the first three kinds in nearly every class, so the last three almost
    never come.
- **Screenshot.** `tester4/A-album-dias-especiales-y-ediciones.png`
- **Suspected.** `js/bitacora.js` `surpriseFor()`: `ED_ORDER.find(k => all[k])` always names the first kind of the list.
- **Smallest fix.** Among the behaviours of a class, name first one whose edition the learner has not had yet.
- **Fixed in 5eea3d6:** among the behaviours of a class, the edition names first one whose edition the learner has
  not had yet, then the order says most about learning. Unit test in `tests/bitacora.test.js`.

### m4. The icon: a class left half-way there survives «Sí, usar el avance copiado» (A)

- **Steps.**
  1. In the icon, start a first run and leave its class 1 after one phrase (the curious tap round 3's m7 is about).
  2. «Sobre mí», «Pegar mi avance», «Sí, usar el avance copiado».
- **Expected.** Her eight classes, and home on her next one, «Semana 2», «Tu clase 3».
- **Actual.**
  - Her classes arrive, and home says «Tienes una clase a medias» with «Continuar mi clase». Her next class is behind
    the small link «Dejarla y empezar otra».
  - «Continuar mi clase» resumes the discarded profile's class 1 («¿Cuál es tu plato favorito para cocinar?»). It ends
    with a stamp «Semana 1 · clase 1» dated in her week 2, and a ninth class in her record (`cooking-1`).
- **Screenshots.** `tester4/A-icono-reemplazar-avance.png`, `tester4/A-icono-clase-a-medias-ajena.png`
- **Suspected.** `js/app/pwa.js` `pwaTake()` writes the profile and `ye-bitacora`, and leaves `ye-lesson`.
- **Smallest fix.** Clear the class in progress there.
- **Fixed in a486064:** the paste takes away `ye-lesson` (and a first run left half-way) with the profile it
  replaces. Walk section 28.

### m5. Week 2: home still says «Practicar tu clase 8 conversando» (both)

- **Actual.** After A's «Semana 2 · clase 2», home's offer under «Más opciones» is headed «Practicar tu clase 8
  conversando». The pill of the same page says «Semana 2 · clase 2», and so does the text it sends to ChatGPT.
  - B's home said «tu clase 7», «8» and «9» on his three mornings of week 2, and A's «tu clase 12» after her review.
  - It is the way into the talk once a learner has said «Hoy prefiero seguir solo aquí» twice in a row, which both
    did.
  - Week 1 reads the same either way; in week 3 it said «esta clase» and «tu repaso».
- **Screenshot.** `tester4/A-home-practicar-clase-8.png`
- **Suspected.** `js/app/home.js` `views.hoy`, `tutorOffer`: `'tu clase ' + L.lessonParts(c.lesson).n`.
- **Fixed in 51dc240:** «Practicar conversando: Semana 2 · clase 2» («Semana 3 · Tu repaso»). Walk section 59.

### m6. A postcard comes to about 1 class in 23 in the first two weeks, not 1 in 5 (both)

- **Measured** with the page's own `surpriseFor`, 500 made-up learners over six weeks.
  - A learner who remembers something in every class: an edition in 75.5 % of classes 2 to 12 and 27.5 % from week 3,
    never two in a class, none on the first class, no week without one. That is the schedule.
  - The same learner gets a postcard in 4.3 % of classes in weeks 1 and 2: 63 % of them see none in their first two
    weeks. From week 3 it is 9.9 %, about one class in ten.
  - A learner who never remembers gets no edition and a postcard in 16.8 % of classes.
- **In the walk.** A: 7 editions in classes 2 to 12, 1 in week 3, no postcard in 18 classes. B: 7 editions and 1
  postcard in 11.
- **Why.** A postcard is drawn only when the class brought no edition (`docs/ux-bitacora.md` says so; the brief for this
  round says «about 1 class in 5»). The 114 cards are written and voiced; the two learners will meet one or none.
- **Suspected.** `js/bitacora.js` `surpriseFor()`: `roll('pc') < 0.2` after the edition's draw. For the owner to decide.
- **Fixed in b896e4f:** the owner's decision: the rule stays, and a learner's first postcard comes in the first class
  from class 3 on that brings no edition, of a topic with cards; then one in five. Kept as `pc`, from the classes kept.
  The tester's 500 learners again: of those who remember something in every class, 88.8 % see a postcard in weeks 1 and 2
  (37.2 % before), and postcards come in 10.0 % of their classes over six weeks (7.9 % before), 3.6 a learner. Unit test
  in `tests/bitacora.test.js`; `docs/ux-bitacora.md` says so.

## Polish

- **p1.** Inside WhatsApp, «Sobre mí» offers «Sonidos (efectos suaves y vibración…) Sí / No», and no cue plays there
  (`YESfx.whyNot('tap')` is `in-app`). The reminder is rightly absent there. Screenshot:
  `tester4/A-sobre-mi-whatsapp.png`. `js/app/sounds.js` `sfxRow()`.
  - **Fixed in 55f9105:** not offered inside WhatsApp's, Instagram's or Facebook's browser; in Safari and the icon it
    stays. Walk section 59.
- **p2.** «Mi semana»: a tap on a stamp says its word, and the underlined title opens the day. That reads clearly at
  the phone's own size (`tester4/B-se-mi-semana.png`): the 🔊 is under the stamp and the title looks like a link. Two
  things blur it. A stamp with no English word (the week's, «De vuelta») opens the day instead, so one gesture has two
  results in one list. And all of B's stamps say «Books». `js/app/album.js` `weekPage()`.
  - **Fixed in 320ce32:** a stamp with an English word says it; one without is no button and does nothing; every
    row's title opens its day. Walk section 59.
- **p3.** From the second day with a class, the install card sits inside today's page, between the class and the frame
  «Aquí va la estampilla de tu clase de hoy». It is over three screens at B's size, and home is 6.3 screens every
  morning until «Ahora no». Screenshot: `tester4/A-home-dia-3-pagina.png`. `js/app/pwa.js` puts it after
  `#classCard`, which since round 3's M1 comes before the frame.
  - **Fixed in d0a57be:** the card comes after today's page, under the frame, with what it gives, «Ver cómo» (which
    opens the same steps) and «Ahora no»: 447 px at B's size, home 3.4 screens there. Walk sections 28 and 59.
- **p4.** After his third class, B's home says «Lo mío llega hasta aquí por ahora. Seguimos con Libros y lectura.» He
  wrote «guerra», and the button he tapped said «⭐ Lo mío: la historia». His history is three classes, reached only
  through «Más opciones».
  - **Fixed in af07cac:** «Las tres clases generales de ⭐ la historia llegan hasta aquí.», then, when it is true, «Estamos
    preparando tus clases de «Guerra». Te avisamos aquí cuando estén.» or «Todavía no pudimos pedir tus clases de «Guerra».
    Lo intentamos de nuevo otro día, sin que hagas nada.», and «Seguimos con Libros y lectura.»; the note below does not
    repeat it, and after the general classes it no longer says he sees «guerra» there. Walk section 59.
- **p5.** The first run says of «Series»: «Lo sumas cuando quieras en «Sobre mí»». There, «Mis temas» lists her eight
  lines and nothing about «Series»; she has to open «Cambiar mis temas» and find it among 26.
  - **Fixed in d273008:** the profile keeps what was left for later, and «Mis temas» says «Series» → Series y
    películas: lo dejamos para más adelante, with «Sumarlo ahora»; a profile from before reads it again once from her
    words. Walk section 59, unit test in `tests/logic.test.js`.
- **p6.** In the icon:
  - a refused permission says «Puedes cambiarlo en los ajustes del navegador», and the account note says «este
    navegador»: there is no browser there;
  - the first screen's «¿Ya hiciste clases?» is an `h3` before the page's `h1`;
  - a paste that failed on the first screen leaves its «Eso no parece tu avance…» in «Sobre mí» later.
  - **Fixed in 06ff117:** a refused reminder in the icon on an iPhone says «abre Configuración, toca Notificaciones y
    luego Ya Entendí, y activa «Permitir notificaciones»» (Apple's iPhone guide, es-lamr: Configuración › Notificaciones ›
    the app › «Permitir notificaciones»; WebKit: a Home Screen web app's permission is managed per app in Notifications);
    the account note says «solo en este ícono, en este teléfono»; «¿Ya hiciste clases?» is an h2 right after the h1; a
    paste's message stays on the screen it was said on. Walk section 59.
- **p7.** After «Guardar la postal en mi bitácora» on home, «Continuar» is 34 px under the tabs (iPhone 13).
  - **Fixed in d39432f:** «Continuar» stays in the bar once the postcard is pinned, and the tabs wait until it is
    tapped, as while the postcard waits. Walk section 60.
- **p8.** A deploy (local run below).
  - The page reloads for a new worker when the worker takes over on a quiet screen, and does not look again at whether
    the learner has touched the page since it asked. In Chromium under automation the takeover came 301 s after the
    page asked, in the middle of her «Repaso de hoy»: the page jumped to its top and the review began again at «1 de
    2». Nothing was lost. A real phone may hand over at once. `js/app/pwa.js`, the `controllerchange` handler.
  - `.github/workflows/ci.yml` uploads `sw.js` before `index.html`. A phone that looks for an update between the two
    keeps the old page with the new scripts under the new version, until the next deploy. Not walked. The fix is to
    upload `sw.js` last.
  - **Fixed in c26302e and 4ab15e9:** once the new version has the page it reloads only if the moment is still quiet
    (nothing half-done on a quiet screen, and hidden or untouched since it asked), else the next time the page goes to the
    background; a version found while the page loads is followed too; `sw.js` is uploaded last. Unit test in
    `tests/pwa.test.js`, walk section 28 (Chromium, local copy).
- **p9.** Two wordings.
  - The tutor's text says «CLASE PASADA: ¿Tienes mascota?. Mi profe anotó…», with two marks.
  - With the request aborted, home says «Tu próxima semana de «Marketing digital» todavía no está lista. Mientras tanto,
    sigues con tu día a día.» while the card offers «Programación y tecnología».
  - **Fixed in e1ebda0:** «CLASE PASADA: ¿Tienes mascota? Mi profe anotó…» (the page and the validator's reference
    alike), and «Mientras tanto, sigues con Programación y tecnología.». Unit tests, walk section 59.
- **p10.** At Display Zoom the tab labels stay at 14.9 px with «Muy grande», beside 25 px text. They are as large as
  «bitácora» allows in a 74 px tab (round 3's p2).

Also seen, and already known: the «Mi semana» / «Mi álbum» buttons spill their text with «Muy grande» at 320 px and
with page zoom (see the deploy at the end).

## A deploy landing mid-class (local copy only)

`tests/local_server.py` on localhost served build A (`863568d`), then build B (`56a47ba`) copied over it; its stamped
worker is the live one, `694e7e97e6ef`. Chromium, service workers allowed, a profile that asks nothing of the generator
(«me gusta cocinar»), first proven with the worker blocked.

- **Mid-class.** At step 8 of 25 of class 2 the deploy landed and the new worker installed. It waited: the same
  document, the same step. The same after leaving and coming back mid-step, on the ritual before «Timbrar», after it,
  and on home after the class. It took over when she left the app on home: one reload, both classes and the edition
  kept.
- **The phone drops the page mid-class** while the new worker waits: home says «Tienes una clase a medias», and
  «Continuar mi clase» resumes on the same step, 10 of 22. The class ended with its stamp, both classes' phrases kept.
- **The page is open on home, untouched,** when the deploy is found: it reloads within 1.5 s on the new build.
- A new version never reloaded a learner in a class or lost anything. The one soft spot is p8.

## The deploy that landed as the walk ended: the phone's own text size (`5f0929b`)

At 23:28 UTC the live site was `5f0929b` (service worker `c0c879435d3e`; its page and the scripts it changes compared
with that commit). A short look on the live site, with a phone whose body text is 23 px stood in for: this engine has
no such size, so `#textProbe` was given it. A real iPhone is the test.

- **The first run.** The page is «Muy grande» from the landing on, before any profile. The landing's button, the name,
  the box to write in and the topics' button are on the first screen at 320×449, at 320×568 and on the SE.
- **B's class 1** is then the row «Display Zoom in the bars + «Muy grande»» of M2's table from his first phrase. At
  320×449 the speeds are on the screen, the instruction is cut by 26 to 62 px, the answer of «Conversa · 2 de 2» is cut
  by 77 px and the stamp by 43 px before «Timbrar». At 320×568 and on the SE the class is clean. With the phone at
  20 px the page is «Grande», and the class at 320×449 is clean.
- **«Sobre mí»** marks «Muy grande» and says «Igual que en tu teléfono.». «Normal», once picked, stays after a reload.
- **Profiles from before.** One that chose «Muy grande» keeps it. One at «Normal» that never picked a size follows the
  phone: A's turns «Muy grande» on a phone at 23 px, and stays as it was on one at 17 px.
- **The findings above on this build.** M1 shows the same seven lines. M3's sheet has the same measures (531 px of 1052,
  the buttons at 886 and 989). The commits do not touch what m1 to m5 point at (`js/app/home.js`, `share.js`, `pwa.js`,
  `bitacora.js`, `js/bitacora.js` are as walked). A phone with Display Zoom and its own text at the default still gets
  M2's first case.
- **The known item.** «Mi semana» and «Mi álbum» keep their words inside their buttons at Display Zoom with «Muy
  grande».
- **Screenshots.** `tester4/B-texto-del-telefono-landing-zoom-en-barras.png`,
  `tester4/B-texto-del-telefono-sobre-mi.png`.

## Works well

- **Home every morning.** One start button on the first screen, the class named under «Semana N», the title starting it
  too. After a gap of four days nothing mentions the days away.
- **The class.** With «Muy grande» on an SE every step keeps its way on, the speeds, the instruction and the answer on
  the first screen. A choice longer than the screen keeps «Continuar» out of the way until one is picked, then in sight.
- **The review.** Personalized from the second class: the «todavía no» ones return (the phrase A said was hardest in
  her talk led the next class), the newest follow, and class 1 does not dominate for either learner.
- **Audio.**
  - No 404: 2,065 audio requests in the two walks, eleven of them cancelled by the next step and none refused. 527
    texts met (131 by B, 396 by A), 516 with a file; the 11 without are phrases with a name the learner typed and the
    two words of m2. All 968 files of those texts answered 200.
  - «Lento» is 1.46 to 2.41 times «Normal» for B (median 1.70) and 1.32 to 1.99 for A (median 1.67; only «buy» and
    «near» are under 1.4). Every file has 51 to 95 ms before its first word.
  - The word being said lights within 0.04 s of its start, in order, on the English and on the blue line, at both
    speeds and on the questions of «Conversa». The index is within about 0.1 s of the pauses of the sound itself.
  - Both lines of B's postcard have their recording, and all 228 lines of the 114 cards are in the shared index.
- **The ChatGPT round.** «¡Volviste! ¿Cómo te fue con tu profe?» is the `h1` with the focus at scroll 0, after
  `visibilitychange` and after a reload. The postcard arrives with «Guardar la postal en mi bitácora», is announced, and
  the ending names the next class. The text has no clock, and the way back is worded for WhatsApp.
- **Carrying the progress.** «Copiar el enlace», «Copiar mi avance», and in the icon «Pegar mi avance» with its box to
  paste in: the profile arrived identical, key by key. A wrong paste (the link, or half of the text) is refused kindly.
- **«Mi bitácora».**
  - The ritual holds at every size on the whole screen. The stamps' labels read well: «Estampilla de la semana 2, clase
    1, Cuántos libros y cuánto rato, edición especial, 17 de diciembre, con un libro abierto.»
  - The line under the stamp («BOOKS · libros») and the stamp both say the word on today's page, the ritual, a day's
    page and «Mi semana».
  - The album shows the weeks lived, «Tu próxima página», «Días especiales» and the editions lived, each opening its
    day. Both shared pictures render at 1080×1350 with «Semana 2 · clase 1» and «Clase 1» to «Clase 6».
  - Editions came only after real behaviours, at most one a class, at least one a week, none on the first class.
  - Nothing is spun, opened or counted. No «gana», «premio», «racha», «puntos» or «N de M» on any screen, and the four
    reminder texts tease nothing.
- **«De vuelta».** After 16 days: «Qué bueno verte de nuevo», «Empezar con mis frases» on the first screen, three
  minutes of his own phrases, the «DE VUELTA» stamp and «Volví, y mis frases siguen aquí.». Nothing about the days away.
- **The icon.** The reminder is offered there and not in WhatsApp; the thunk and the cues play there.
- **Accessibility.** axe-core finds nothing on 22 screens. One `h1` a screen, no level skipped, the focus on it after
  every change of screen, on «Continuar» after the strike and back on its button after the share sheet. The small
  stamps of the album are hidden from VoiceOver and their names are text.
- **Layout.** No horizontal scroll at any combination of two of B's ways. Nothing is left under the bottom bar at the
  end of any page. Targets are 44 px or more; with page zoom the round listen buttons are 38 px of a 250 px page, 57
  on the glass.

## Not verifiable here (a real iPhone)

- Whether Safari's page zoom and Display Zoom give the pages assumed here (250×445, 320×568, 119 px of bars).
- Whether the phone's own text size reaches the page in Safari, in WhatsApp's browser and in the icon (`5f0929b`), and
  which sizes of the phone's slider give «Grande» and «Muy grande».
- Whether the phone's voice sounds inside WhatsApp for a typed name and for the stamp words of m2.
- The icon's user agent, its reminder's permission prompt and its haptic (round 3's list stands).
- How an iPhone hands a waiting service worker over (p8 was seen in Chromium only).
- What the generator answers: every request was aborted, so its notes were seen only in their «todavía no» wording.

## Follow-ups after round 4

- **Round 3's large-text order rode on round 4's short-screen condition** (one rule: under 17rem wide, or a height
  written with `calc()` and `svh`): with that condition made unreadable in a local copy, WebKit and Chromium dropped
  the whole rule, and the order was gone at every step under 17rem, B's «Muy grande» included. **Fixed in 95f472d:**
  two rules with the same lines, large text first (the end of a class's rule too); every class screen at the 13 sizes
  and A's measures as before in WebKit, Chromium and Firefox, and with the condition unreadable the order holds under
  17rem in all three.
- **«Recuerda»: after «Ver y escuchar» the English sat under the bar** (16 px at 250×445 with «Muy grande», 21 at
  213×379, 36 at 320×568 and 43 at 375×548 with «Muy grande»). **Fixed in b53c114:** the page brings it over the bar
  when it is not in sight, as the end of a class brings its line, at once with reduced motion, and not when the
  learner scrolled or touched the page since the tap; at the last two sizes the closer «Recuerda» of c09b062 already
  shows it.
- **«Ver mi frase en inglés» at 375×548 (27 px) and the quiz's last answer (48 px at 250×445, 45 at 375×548 with «Muy
  grande»).** **Fixed in c09b062:** the SE inside WhatsApp's bars takes the short screen's order (under 35rem high
  where the step is under 21.5rem wide), and «Recuerda», the quiz and the words in order are closer from 29rem instead
  of 24rem; A's sizes (390×664 and 390×844, at each text size) measure exactly as before. Walk section 60 checks all
  three (31f11ee).
