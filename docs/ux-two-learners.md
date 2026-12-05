# Two learners, outside the lesson (5 Dec 2026)

The owner's decision: experience first, content work stopped, and the only users soon are two real people. This is
their walk through everything outside a lesson (landing, first run, home, «Sobre mí», the install card, the
reminder, the conversation with ChatGPT, the generator's notes, empty and error states), what each of them would
hit, what was fixed, and what is left. In-lesson findings are at the end, for the lesson-player agent. No real
names or relationships here: two neutral personas.

## The two learners

| | Learner A | Learner B |
|---|---|---|
| Who | younger woman, a little English | older man, zero English |
| Phone | iPhone, opens the link from WhatsApp | iPhone, opens the link from WhatsApp |
| Will type | marketing digital, música clásica, gatos, certificación de AWS, análisis de datos, SQL, Python, cocinar, oficina, viajar, series | «guerra» / «historia de la guerra», «conspiraciones», «el ruso que escribe ciencia ficción» (Isaac Asimov) |
| Real feedback before | stuck on the speak step; could not tell slow from normal; the audio was quiet; typed «marketing digital» and nothing happened | none yet |

## How the journeys were run

Playwright WebKit (Safari's engine) as an iPhone 13, with WhatsApp's in-app user agent and once with Safari's, on
the live site: landing, first run typing their real interests in their own words (no accents, no commas), class 1,
home, the next day, class 2, and on to the end of week 1 (Tu minuto, the animal offer, home in week 2, «Sobre mí»
with the reminder). Every context aborted `/api/interest` before anything else, so the generator was never reached;
the generator's other answers (being written, refused) were seen with answers written in the script. Every screen
was saved as a picture and judged as that person (pictures in the session scratchpad, not committed).

After the deploy of these fixes (CI run 47569930391, green in all six walks) the same journeys ran again on the live
site with a guard against the paid generator: service workers blocked (in WebKit a page a service worker controls
sends its requests around Playwright's routes), every `/api/interest` request aborted or answered by the script,
a status query from the page proven caught before anything was typed, and every attempt the page made counted and
matched against what the route caught. Every run ended with no request sent: B in WhatsApp 6 aborted (one a day,
`row:history`), A in WhatsApp 6, each Safari run 2, and the generator's answers 5, all written by the script.

## Where each interest goes now

What the first run does with each text typed alone (`js/own.js`: `placeText`, `finds`, `findRows`, `strays`,
`genWants`; asserted in `tests/logic.test.js`, "the two learners").

| Typed | Goes to | The topics screen says | Asked of the generator |
|---|---|---|---|
| marketing digital (also «marketin digital») | 🗂️ Oficina y administración | «Marketing digital» → lo vemos en 🗂️ Oficina y administración. Si podemos, además te preparamos clases propias y te avisamos. | «Marketing digital», near office |
| me gusta la música clásica | 🎵 Música y baile | «Música clásica» → lo vemos en 🎵 Música y baile. (her classes offer and prefill "classical music") | nothing |
| mis gatos | 🐱 Gatos y mascotas | «Gatos» → … | nothing |
| certificación de AWS | 💻 Programación y tecnología | «AWS» → … | nothing |
| análisis de datos, SQL, Python | 📊 Ciencia de datos | «Análisis de datos» → … | nothing |
| cocinar / oficina / viajar / series | Cocina / Oficina / Viajes / Series y películas | one line each | nothing |
| guerra, la guerra, guerras | ⭐ la historia, three general classes | «Guerra» → lo vemos en ⭐ la historia, con tres clases generales. Si podemos, además te preparamos clases propias… | the row `history` |
| historia de la guerra | the same | «Historia de la guerra» → … | the row `history`; home names it «Historia de la guerra» |
| la segunda guerra mundial | the same (no longer ⚽ Fútbol for «mundial») | «Segunda guerra mundial» → … | the row `history` |
| conspiraciones, teorías conspirativas | nothing matches: he chooses a topic to start | Todavía no tengo clases sobre «Conspiraciones». Lo anotamos y, si podemos, te las preparamos. | «Conspiraciones» |
| el ruso que escribe ciencia ficción | 📚 Libros y lectura (no longer also the row of science) | «Ciencia ficción» → lo vemos en 📚 Libros y lectura. | nothing |
| Asimov, Isaac Asimov | 📚 Libros y lectura | «Asimov» → … | nothing |

Their whole sentences:

- **A**, "Trabajo en marketing digital, me gusta la música clásica y mis gatos. Estoy estudiando para la
  certificación de AWS, análisis de datos, SQL y Python. Me gusta cocinar, viajar y ver series": eight topics
  (data, music, office, pets, programming, cooking, travel, series), one line each in her words, «Marketing
  digital» asked for. Before: five topics, cooking, travel and series dropped without a word, «Estudiando» → ☀️ Mi
  día a día, «Musica» for «música clásica».
- **B**, "me gusta la historia de la guerra, las conspiraciones y el ruso que escribe ciencia ficción" (also
  without the comma): 📚 Libros y lectura and ⭐ la historia; three lines in his words; the row of history asked for
  first, then «Conspiraciones» on a later day, one request at a time. Before: «Conspiraciones» vanished, the line
  said «Historia», and a separate notice repeated it.
- **If a request is refused**, the note on home says so, names the topics he goes on with, and has «Elegir otro
  tema», which opens «Mis temas» right there (before: "en «Sobre mí → Mis temas»", a way he would not find).

## B's journey, screen by screen

| Screen | What he would hit | Now |
|---|---|---|
| Landing in WhatsApp | A second big button, «Continuar con Google»: Google refuses to sign in inside an app's browser, so it ends on Google's error page, in English. The illustration covered "sobre ti" (Safari let the picture grow over the text, 21–33 px). | No Google button inside WhatsApp, Instagram or Facebook (nor «Guardar mi avance con mi cuenta de Google» in «Sobre mí», nor the promise of an account there). The picture is cut to its intended height in every engine. |
| «Cuéntame qué te gusta» | "«Continuar» se activa cuando escribes algo": words about the screen, not about him. | "Con unas pocas palabras basta. Si te gustan varias cosas, sepáralas con comas." |
| Topics | «Conspiraciones» gone; «Historia» instead of his words; a lower-case chip "⭐ la historia"; a second notice saying the same; the start button two screens down. | One line per thing he wrote, in his words; "⭐ La historia" on the chip; one notice fewer; «Atrás» and «Empezar mi primera clase» stay at the bottom of the screen, as the way on does in a lesson. |
| End of class 1 | "¿Conversar un rato con tu profe?" before anything says who the "profe" is. | "¿Quieres conversar un rato, por voz, con un profesor automático?" (the explanation, "Es opcional… ChatGPT, una aplicación de otra empresa", is unchanged under it). |
| Home, day 1 | Inside WhatsApp: "Instálala… Para instalarla, abre esta página en Safari… Copiar el enlace": a task he cannot do. In Safari: a picture, four steps and a paragraph on the first day. A note "falló la conexión" when a request did not get through. | From the second day with a class, worded as "Te queda un ícono en la pantalla, como el de WhatsApp"; inside WhatsApp its steps carry the progress, in an order that works with one clipboard (the link to Safari and the icon, then «Copiar mi avance» back in WhatsApp, then «Pegar mi avance» in the icon). Notes in plain words: "Todavía no pudimos pedir tus clases de «Historia de la guerra». Lo intentamos de nuevo otro día, sin que hagas nada." Nothing says "falló". |
| «Sobre mí» → aviso | "(iOS 16.4 o más nuevo)"; inside WhatsApp, "abre esta página en Safari". | No version numbers; inside WhatsApp nothing about the aviso (nothing can be set up there). |
| End of week 1 | Tu minuto, then the animal offer («Ahora no» is one tap), then home "Semana 2". | Unchanged: it reads well. |

## A's journey

| Screen | What she would hit | Now |
|---|---|---|
| Topics | Eleven interests typed, five topics kept: cooking, travel and series vanished; «Estudiando» → ☀️ Mi día a día; «Musica» for «música clásica». Her old report: «marketing digital» and nothing happened. | Eight topics; a line for each in her words; «Marketing digital» says where it goes and that it is asked for; «estudiando» is no topic (`estudiante*` is). A typo, «marketin digital», still lands. The screen is over two screens tall, and «Empezar mi primera clase» stays at its bottom. |
| First class | Starts with 📊 Ciencia de datos (the most keywords). | Unchanged. |
| Home, notes, install card, «Sobre mí» | As for B. | As for B. |

## What was fixed (each with a test)

1. Words that matched nothing in a sentence are said, kept and asked for (`strays`; `tests/logic.test.js`, walk §49).
2. Longer words win between topics and rows: «ciencia ficción» is reading, «segunda guerra mundial» is history
   (`placeText`, and `finds` leaves out the hits a row covers; logic test).
3. The learner's own words for an interest row («Historia de la guerra»), on the topics screen, in «Mis temas» and
   in home's note (`findRows`, `genWants`; logic test, §49).
4. Keywords: «guerra», «guerras», «guerra mundial», «primera guerra» → history; «asimov», «sci fi» → reading;
   «musica clasica» → music; «marketin» → office (broad); «guerra de las galaxias» → series; `estudi*` → `estudiante*`;
   the wine row no longer takes the city of Viña del Mar (`vina*` → `vinas`, `una vina`, `la vina`, `vinedo*`).
5. Up to eight topics from the first run (it was five).
6. The topics screen: one line per thing written, no duplicate notice, a capitalised chip, a short card; the first
   run's way on stays at the bottom of the screen, however long the step (§11, §18, §49).
7. «Continuar con Google» and the Google line of «Sobre mí» hidden inside app browsers (§28).
8. The landing picture no longer covers the text in Safari (`index.html`, measured in WebKit and Chromium).
9. The install card: from the second day with a class, plainer words; inside WhatsApp, the steps that carry the
   progress into the icon, and «Copiar mi avance» in «Sobre mí» (`tests/pwa.test.js`, §28: copied in WhatsApp's
   browser, pasted in the icon, the same week, class and topics).
10. The generator's notes: plain words, his own words, «Elegir otro tema» on a refusal (§25, §49).
11. The ChatGPT offer's question says what it is.
12. The reminder's line without version numbers, and nothing inside WhatsApp.

## Remaining (not fixed here)

- **WhatsApp's own browser on an iPhone.** If WhatsApp opens links inside the app, whether it keeps the progress
  from one day to the next cannot be checked from here; Safari does, and the icon on the home screen does. Hence
  "Día 1 en persona" below, and the fallback line in the first-day messages.
- **«Sobre mí» is about eight screens long** for a guest: settings an older learner will not need. A shorter page
  needs the owner's design.
- **A generic topic for conspiracies.** «conspiraciones» has no topic and no row: B starts with his other topics,
  and only the generator can serve it. A row would need the owner (the generic lessons would say "I like conspiracy
  theories.").

## For the lesson-player agent (in-lesson findings)

Seen on the live site before `b14dc97` and `7b1d5c8`, the lesson player's own rounds for these two learners, which
landed while this walk ran. Each is marked with the commit that answers it.

- **The speak step (A's "stuck").** The phrase screen had three listen buttons (the yellow «Escuchar: lento y
  después normal», then «Lento» and «Normal»), the respelling with a line about it, the new words, and «Ya la dije»,
  which was reached after scrolling. *Answered by `b14dc97`: one way on per step, in a bar that stays on the screen.*
- **Inside WhatsApp, every first phrase said "Para usar el micrófono, abre esta página en Safari… Copiar el
  enlace"**, the same dead end the install card had. *Answered: nothing about a microphone or another browser there.*
- **Slow and normal (A could not tell them apart).** One button played both in a row. *Answered: «Lento» and
  «Normal», and the one that plays lights up.* Speeds and volume are the audio agent's.
- **A pronunciation note in week 1** (the «z» of the blue line on A's first phrase), against decision 11.
  *Answered: no note on a letter in weeks 1 to 4.*
- **"Mi libro favorito es {title}"** took any name; B would type an author ("Asimov") and the phrase would say "My
  favorite book is Asimov." *Answered by `7b1d5c8`: the title of the work is asked for, not its author.*
- **The conversation with ChatGPT was offered at the end of every class**, a whole screen each time for a learner
  who always says no. *Answered by `7b1d5c8`: after two «Hoy prefiero seguir solo aquí» in a row it waits on home,
  under «Más opciones».* Seen live after it: for both learners, who always say no, it came after classes 1 and 2,
  not 3, then again after 4 and 5: class 3, where it was not offered, broke the "two in a row". *Answered by the
  lesson player's second round: the learner's last two answers count, not the last two classes (`tutorAlone`,
  tested in `tests/logic.test.js` and live section 48; `docs/ux-lesson-player.md`).*

## Science fiction in the reading lessons (done after the walk)

The owner's decision, through the coordinator: «ciencia ficción» is an answer wherever reading asks for a kind of book
or story, as an added option, nothing rewritten: "science fiction" («ciencia ficción», SAI-ens FIK-shon) in
`kind` (reading 1, 4, 13, 51), `nokind` (2, 13), `goalread` (3), `bkind` (5), `breads` (21), `nowread` (29),
`section` (33), `wantread` (35) and `oldlike` (49); "a sci-fi novel" («una novela de ciencia ficción») in `nextkind`
(11); "sci-fi books" («los libros de ciencia ficción») in `bdis` (21, after «No le gustan»). Four slots already
had eight options, the most the validator allowed, so the limit is now nine (`tools/content_check/limits.py`; the
spec says 2 to 8, 9 at most where one was added later). The favourite book's example is a science-fiction title:
"El título, por ejemplo: Fundación" (reading 1 and 41, one definition of the slot).

## Día 1 en persona (for the owner, with B, and with A if possible)

What WhatsApp's own browser keeps from one day to the next is the biggest unknown. The icon on the home screen keeps
everything, so on day 1, in person:

1. Open the link in **Safari** (if it opens inside WhatsApp: the Safari button or «Abrir en Safari», or copy the
   link into Safari).
2. Before the first run, add the icon: Share ⬆️ → «Agregar a inicio» → «Agregar».
3. Close Safari and open **«Ya Entendí» from the icon**, once: the first run and class 1 are done there, so the
   progress lives in the icon. Tomorrow he opens the icon, not the link.
4. If classes were already done inside WhatsApp's browser (A's case), in this order, because one clipboard holds
   one thing: (a) in WhatsApp's browser, «Copiar el enlace» (the card on «Hoy», from her second day; or copy the
   link in the chat), open Safari, paste it, and add the icon from there, without opening it yet; (b) back in WhatsApp, open the same link and tap «Copiar mi avance»
   (the card, or «Sobre mí»); (c) open the icon: its first screen, «¿Ya hiciste clases?», has «Pegar mi avance»,
   which brings her week, classes and topics, «Marketing digital» included. If they were done in Safari: «Copiar mi
   avance» there («Sobre mí»), then «Pegar mi avance» in the icon.
5. Optional, in the icon: «Sobre mí» → «Un aviso en tu teléfono» → an hour → «Avisarme cada día» → allow.
6. Sound: the silent switch off and the volume up; tap «Lento» once together.

## First-day WhatsApp messages

Sent by whoever invites them, with the link on its own line after the text. No app, no ChatGPT, no install. Five
lines at most.

**For A**

> ¡Hola! Te mando Ya Entendí: clases cortas de inglés armadas con lo que te gusta.
> Escribe tu nombre y lo que te gusta (marketing, música, tus gatos, datos…), separado con comas.
> Cada clase dura unos 6 minutos: sube el volumen, toca «Lento» o «Normal», dila en voz alta y toca «Ya la dije».
> Mañana abre este mismo link (o el ícono, si lo agregaste) y sigues donde quedaste.
> Si mañana no ves tu avance, avísame. 😊

**For B**

> ¡Hola! Te mando unas clases de inglés para empezar desde cero, con lo que a ti te gusta.
> Toca el link, escribe tu nombre y cuéntale lo que te gusta, como me lo contarías a mí.
> Cada clase dura unos 6 minutos: escuchas una frase, la dices en voz alta y tocas el botón azul. Nadie te pone nota.
> Mañana toca el ícono «Ya Entendí» (o este mismo link) y sigues donde quedaste.
> Si mañana no ves tu avance, avísame. 😊
