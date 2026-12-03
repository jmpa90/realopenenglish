# Tester round 2 (3 Dec 2026): triage

Four testers walked the live site: r2a (older man, zero English, iPhone 13, also 150% text), r2b (nurse 45, Pixel 7,
her dog died last year, ChatGPT hand-off), r2c (accessibility: keyboard at 1366×768, iPad, 320 px with 200% text),
r2d (Chilean English teacher, content, iPhone 13). Their 39 findings are merged here into 36 items. "Reproduced"
means seen on the live site with Playwright before any fix, at the tester's device setup, in contexts that abort
`/api/interest` (script: `repro.js` in the session scratchpad), or confirmed in the content files. The
coordinator's binding decisions are D1 to D11.

Decision: **fix now**, **later** (with the reason) or **won't fix** (with the reason). All fixes are in `0f28dd7`
and earlier commits of the same push (`e554a49` content and validator, `fba8286` logic, `e68bb7f` page,
`0f28dd7` live check). The last column is the tester's reproduction run again on the live site after the deploy.

## Flow, home and hand-off

| # | From | Problem | Reproduced | Decision | Fix | Live after fix |
|---|---|---|---|---|---|---|
| 1 | r2b F1 | "Tuve una perra… murió" made 🐱 Gatos y mascotas a topic: chip, class 2 "Lo que hago por mi mascota", "Repetir la clase 1 con…", "Sobre mí" | yes | fix now (D1): a pet spoken of in the past (any wording) never becomes a topic, class, repeat or suggestion; liking those animals ("me gustan los gatos") leads to the generic topic about them; a learner who picks the topic from the list still gets the gentle gate | fba8286, e68bb7f | verified (Pixel 7: topics music, cooking, health; no pets on home, "Más opciones" or "Sobre mí"); live check §20 |
| 2 | r2b F2 | Animal picker: no "no pet"/"pet died" way out; placeholder "tengo una perra" | yes | fix now (D1): "No tengo mascota" and "Mi mascota ya no está" (the second also marks the loss); new placeholder; no animal suggested on home after a loss | e68bb7f | verified (Pixel 7) |
| 3 | r2a F1, F9 | Home after class 1: about a dozen blocks (3 topic buttons, repeat, log, videos, moments, words, animal), "Anotado hoy: tu clase" | yes (21 buttons, 3 primary) | fix now (D2): one card, one primary "Empezar mi clase N"; everything else under one quiet "Más opciones" (closed again after every class) | e68bb7f | verified (iPhone 13, day 1 and day 2: 1 primary, 2 controls) |
| 4 | r2a F5 | Day 2 asks "¿Con qué tema la quieres hoy?" again | yes | fix now (D2): the next class keeps the last class's topic; the other topics wait under "Más opciones" | e68bb7f | verified (iPhone 13, clock +26 h) |
| 5 | r2a F3 | Footballer question: no skip; "Mi futbolista número uno" states a ranking | yes | fix now (D3): "Prefiero saltar esta" on every name question about a favourite or a place (17 lessons); the class then says neutral words ("I like the players."), and the question that asks for that answer is not asked; "número uno" removed | e554a49, e68bb7f | verified (iPhone 13) |
| 6 | r2b F5, r2d F7 | "Los Ángeles Azules", "Los Prisioneros" leave Continuar off with no reason | yes | fix now (D4): names of several words accepted ("la abuela", "un amigo" still are not names); every disabled Continuar shows one line why (first run, slots, "Sobre mí", the hunt) | fba8286, e68bb7f | verified (Pixel 7) |
| 7 | r2b F3 | Hand-off says "Trátame de tú" though she never chose; "Tú" preselected | yes | fix now (D5): the line only when chosen; no chip preselected. The site's own voice stays "tú" | e68bb7f | verified (Pixel 7) |
| 8 | r2a F4 | The site always says "tú"; no way to choose | yes | later (D5): the owner decides the site's register; the hand-off follows the learner's own choice | — | — |
| 9 | r2a F2 | ChatGPT step talks of English sign-up screens and a second company | yes | fix now (D6): "Tu clase ya está completa. Esto es un extra… está bien saltarlo, o hacerlo con alguien de tu casa al lado"; the sign-up step says it can be skipped or done with help | e68bb7f | verified (iPhone 13) |
| 10 | r2b F4 | The tutor's saved summary disappears from home after a reload | yes (stored, not shown) | fix now (D7): the latest class's summary stays on home | e68bb7f | verified (Pixel 7, reload); live check §20 |
| 11 | r2b F8 | "Lo dije en voz  alta" gap; "arriba , a la derecha" | yes | fix now: one label span; icon flush with the word | e68bb7f | verified |
| 12 | r2a F11, r2b F8 | "Así se / lee", "Lo dije en voz / alta" wrap | yes | fix now: kept on one line; the row wraps instead | e68bb7f | verified (code live) |
| 13 | r2a F8 | Class "complete", then "two more phrases" | yes | fix now: "Tus tres frases de hoy ya están. Si quieres, hay dos más…; si no, terminas aquí." | e68bb7f | verified (code live) |
| 14 | r2a F10 | Weekday strip "vi sá do…" with no legend | yes | fix now, partly: each day carries its full name (title); the strip stays short | e68bb7f | verified (code live) |
| 15 | r2a F6, r2d F9 | Tips are dense; class 1 has many notes | yes | later: the tip wording pass of round 1 (#55) and the pacing need the owner | — | — |
| 16 | r2a F7 | 26 chips in the list | yes | later: the free text is the main path; a shorter list belongs to the design plan | — | — |
| 17 | r2b F6 | "Tu respuesta" shows the Spanish | yes | later: same as round 1 #57, needs the owner | — | — |
| 18 | r2b F7 | "cocinar" not on the music class's confirmation | yes | won't fix: the confirmation is about this class; Cocina is her own topic | — | — |

## Accessibility (D8)

| # | From | Problem | Reproduced | Decision | Fix | Live after fix |
|---|---|---|---|---|---|---|
| 19 | r2c F1 | Focus falls to body after a chip, an option or a word tile | yes | fix now: focus stays on the tapped control, moves to "Continuar" when it appears, to the next sibling when the control leaves | e68bb7f | verified (1366×768: chip, practice option) |
| 20 | r2c F2 | Selected topics: no state, glyph only | yes | fix now: `aria-pressed` on every toggle; selected chips show ✓ and the blue style; chosen ones are "Quitar …" | e68bb7f | verified |
| 21 | r2c F5 | Emoji read in chip names | yes | fix now: emoji `aria-hidden` | e68bb7f | verified |
| 22 | r2c F3 | /privacidad.html (363 px) and /terminos.html (329 px) scroll sideways at 320 px, 200% | yes | fix now: words break and hyphenate inside the card; less padding on small screens | e68bb7f | verified (320 px, 200%: 320 px both) |
| 23 | r2c F4 | Lesson progress bar 21 px at 320 px, 200% | yes | fix now: the bar takes its own row when large text leaves no room (container query); it is a `progressbar` | e68bb7f | verified (256 px) |
| 24 | r2c F6 | Enter in the name field does nothing | yes | fix now: Enter submits the name and the slot fields | e68bb7f | verified |
| 25 | r2c F7 | Mic button named "Dictar" | yes | fix now: "Dictar con el micrófono", emoji hidden | e68bb7f | verified |

## Content (D9, D10)

| # | From | Problem | Reproduced | Decision | Fix | Live after fix |
|---|---|---|---|---|---|---|
| 26 | r2d F1 | "Mi plato favorito es las empanadas" (phrase, quiz, conversation, recap) | yes; the only case in the 26 topics | fix now: option "la empanada"; validator refuses a plural option after «es» | e554a49 | verified (iPhone 13) |
| 27 | r2d F2 | "Dish es el plato preparado, la receta" | yes | fix now: "el plato de comida, lo que se cocina y se sirve" | e554a49 | verified |
| 28 | r2d F3 | "Use es «ius»" garbled (cooking-1; also data-science-10) | yes | fix now in both | e554a49 | verified |
| 29 | r2d F4 | "la z de España" (family-2; also crafts-1, hospitality-2, programming-1, reading-2 and the page's first-"z" note) | yes, 6 places | fix now: "como una s dicha con la punta de la lengua afuera"; validator refuses "España" in learner-facing text (a place option the learner picks, "Spain" in formula1-3, is allowed) | e554a49, e68bb7f | verified (family class) |
| 30 | r2d F5 | Tip quotes "It's nice" under "It's fun" | yes | fix now: "«It's fun», «It's nice», «It's easy»" | e554a49 | verified (content live) |
| 31 | (D3 grep) | "Mi artista número uno" (music-1), same claim as #5 | yes | fix now: "De los artistas, me gusta más …"; no other invented ranking in the 26 topics | e554a49 | verified |
| 32 | r2d F6 | "What do you never cook?" | yes | won't fix: natural American English for the answer "I never cook …" | — | — |
| 33 | r2d F8 | "tu", "II-si" may be misread | yes | won't fix: spec 3.3 (as round 1 #44, #51) | — | — |
| 34 | r2d F10 | "Este tema es nuevo para ti" + "palabras de las clases anteriores" | yes | fix now: "Empiezas este tema en la clase N. Estas son las palabras de sus clases anteriores" | e68bb7f | verified (code live) |
| 35 | r2d F11, F12 | "¿solo o sola?" with no phrase; "llega hasta la clase 3 por ahora" | yes | won't fix #11: it writes an option on the next screen (round 1 #14); later #12: depth of three-session topics is the owner's | — | — |
| 36 | r2d (D10) | "Unhandled quiz type" in Música y baile class 1 | no: it is a "¿Cómo se dice en inglés?" screen (choose_phrase) with three labelled buttons; the tester's driver did not handle it. Class 1 plays to the end live | test only | — | verified (music-1 played to the end) |

Counts: 36 items. Fixed and verified live: 27 (#14 partly). Test only, not a bug: 1 (#36). Later: 4 (#8, #15,
#16, #17). Won't fix: 3 (#18, #32, #33). #35 is one won't fix and one later.

## Notes

- **D3, not applied to every name:** the skip is on the 12 name slots about a favourite or a place (player,
  driver, artist, title, game, place, dream, city). The person and pet names (someone you talk to, your pet's
  name; sessions 5 to 11 are about that person or pet) have no skip yet: a neutral phrase would empty those
  lessons. Owner question.
- **D11:** `tests/live_check.js` section 18 reads the site's generated catalogue: an interest with a published
  topic (beekeeping) must open that topic, and the generic-topic checks run with the first interest that has
  none, with the same assertions built from that interest's row. Sections 1 to 20 pass live (`EDGE404=0`; the
  CloudFront 404 response still waits for the stack update).
- **New finding for the owner:** the live generated topic `gen-beekeeping-1` assumes the learner keeps bees
  ("I have {hives}", every option a number of hives). The generator's prompt or validator should refuse an
  assumed life (authoring rule 14). Done after the round, below.

## After the round: generated lessons assume no life (3 Dec 2026)

The owner's decision: a generated lesson is about liking the topic or being interested in it, never a life the
learner did not describe. `fa6461a` puts it in the writing prompt and the reviewer's checklist and adds a validator
rule for `gen-` topics (a statement opening "I have / keep / work / live / grow / make / sell / use …", "I'm a …"
other than a fan or lover, or "my …" other than "my favorite" or "my name", with every slot option); `bc98657`
records the rules version of each job and writes a listed topic again on its next report (only `gen-beekeeping`
is listed); `docs/lesson-generator.md` explains both. One real report from the live site (`POST /api/interest`,
row beekeeping, 15:53 UTC) wrote `gen-beekeeping` again under version 2: published at 16:01 after 3 calls (write,
one repair, review approved), **estimated cost US$ 1.53** (`content/generated/gen-beekeeping/meta.json`). No other
topic was generated.

The new class 1, "Me gusta la apicultura": "I like beekeeping.", "My favorite part is {part}." (the honey, the
queen bee, the hive, the wax, the teamwork, the buzzing, nature), "I like {likes}." (flowers, beehives,
honeycombs, beeswax candles, bumblebees), "I'm a big fan.", "I love bees." Class 2 says what it is like, what the
learner does not like (stings, wasps …), "The honey is {taste}." and "It's never boring."; class 3 what they want
to do (see a hive, learn about bees, try fresh honey, take a class …), "I can talk about bees in English.", "I can
say {beeword} in English." and two questions. Nothing says the learner keeps bees. Read on the live site;
`tests/live_check.js` sections 1 to 20 pass live afterwards.
- The page's own voice still says "tú" everywhere (D5).
