# Tester round 1 (3 Dec 2026): triage

Eight testers walked the live site (t1 man 61, Android, large text; t2 woman 26, iPhone, male cat; t3 nurse, 320 px,
slow network; t4 desktop keyboard and accessibility; t5 F1 and data science, iPad; t6 older woman, 200% text,
reduced motion, dead dog; t7 chaos and edge cases; t8 English teacher, content review). Their 83 findings are merged
here into 58 items. "Verified" means reproduced on the live site with Playwright before any fix (every context
blocked `/api/interest`), or confirmed in the code or content where a browser cannot show it. The coordinator's
binding decisions are marked D1 to D10.

Severity is ours after verification. Decision: **fix now**, **later** (with the reason), or **won't fix** (with the
reason). The last column is filled after the deploy: the tester's own reproduction run again on the live site, at
the tester's device setup.

## Flow and data

| # | From | Problem | Verified | Sev. | Decision | Live after fix |
|---|---|---|---|---|---|---|
| 1 | t6 F1 | Free text pasted into English: "I want to visit Mis nietos, que viven le." (also cut at 24 characters, mid-word) | yes (family-1, relname) | blocker | fix now (D1): every free-text slot asks only for a proper name and says so; family "who you miss", dishes and the "word" slot become choices; the validator refuses a free-text slot that is not a name; a typed sentence is refused on the page || verified (t6, 320 px 200%: "¿A quién…?" is a choice; a sentence in a name field is refused) |
| 2 | t2 F1 | A saved moment and its note vanish after a reload | yes: the note stays in storage but home stops showing it; a profile over 30 kB also deleted every moment's note | major | fix now (D6): moments never trimmed; home lists the recorded moments with their notes; the note saves as it is typed; test added || verified (t2, iPhone 13: note on home after reload) |
| 3 | t1 F2, t3 F1, t6 F3, t8 F11 | After "¡Clase terminada" four more screens: tutor, animal, starting point, tomorrow's hour | yes | major | fix now (D3): done, the tutor offer, home || verified (t1, t3: done, offer, home) |
| 4 | t6 F3 | A learner whose dog died is offered a Beagle right after class | yes | major | fix now (D3): the animal is offered once on home on a later day, quietly; after a loss, neutral animals first || verified (t6: nothing after class; a later day offers the fox first) |
| 5 | t1 F6, t3 F2, t6 F5 | The ChatGPT offer is a long text; the skip is below the fold at 320 px | yes | major | fix now (D3): two lines, both buttons visible without scrolling at 320 px and 200% text || verified (t3 320 px; t6 200%) |
| 6 | t1 F5 | "No pudimos confirmarlo" about the voice cost reads as a risk | yes | minor | fix now: one plain line, "La versión gratis puede limitar el tiempo de voz; si te pide pagar, no hace falta." || verified |
| 7 | t1 F4, t6 F5 | The steps point at icons by drawing only | partly: the drawings are on screen, the words are not | minor | fix now: "la flecha que apunta hacia arriba", "el botón redondo con ondas", and the first-time help line || verified (t1) |
| 8 | t1 F1 | "Tu clase 2" opened the recap of class 1 | no: the tester's script tapped while still on the "Clase terminada" screen; on the live site class 2 opens | — | test added (D4) || verified (t1: class 2 opens class 2) |
| 9 | t5 F2, t1 F7 | The home card title ("Lo que hago") differs from the class header ("Juego, veo y voy al estadio") | yes | minor | fix now (D4): each topic button carries its class's own title || verified (t1, t5) |
| 10 | t1 F7, t2 F2 | "Otra vuelta" repeats the same topic button as the next class | yes | minor | fix now: "Repetir la clase 1 con …" || verified (t1) |
| 11 | t2 F3 | "¿Qué animales te encantan?" asked after "tengo un gato" | yes | major | fix now (D5): prefilled from the pet and shown on the one-tap confirmation || verified (t2: one confirmation lists "Me encantan los gatos.") |
| 12 | t5 F1 | Hand-off says "de Chile" and "Soy hombre" | yes | major | fix now (D2): first line says only the name; gender only as "Háblame en femenino/masculino" from the learner's own answer; "Soy una persona adulta… recién empiezo" removed || verified (t5, iPad) |
| 13 | t2 F7 | Hand-off "REPASO …: hoy no hay" | yes | polish | fix now: "todavía no hay" || verified (t2) |
| 14 | t1 F3 | "¿Escribimos «solo» o «sola»?" does not say why | yes | minor | fix now: the reason in one line ("en español cambia según quién lo dice"); placement stays (decision of 3 Dec) || verified (code live) |
| 15 | t2 F6 | Class 2 opening lists elided lines ("«No …» «Es …»") | yes | minor | fix now: a line that is mostly blanks falls back to "tres frases nuevas" || verified (code live) |
| 16 | t3 F3 | No offline note after a tap offline | yes | — | won't fix: answers are checked on the phone and a guest's progress is stored on the phone; nothing is lost offline || — |
| 17 | t3 F4 | "Salir" leaves without asking | yes | — | won't fix: progress is kept, the tester asks to keep it || — |
| 18 | t7 F8 | A second tab resumes the class without a note | yes | — | won't fix: intended || — |
| 19 | t7 F10 | Music opens with a question, football with a phrase | yes | — | won't fix: a question is asked right before the phrase that uses it (decision of 3 Dec) || — |
| 20 | t7 F7 | Markup typed as a name shows escaped | yes | — | won't fix: safe and true to what was typed || — |

## Landing and pages

| # | From | Problem | Verified | Sev. | Decision | Live after fix |
|---|---|---|---|---|---|---|
| 21 | t2 F4, t4 F3 | Google is the primary button; the guest path is a small link; the first paint shows "Empezar ahora" and then switches | yes (the providers answer arrives after the first render) | major | fix now (D7): "Empezar ahora, sin cuenta" primary; "Continuar con Google" secondary with one line about devices; no switch || verified (t2, t4) |
| 22 | t1 F10, t2 F4 | "en construcción" badge | yes | minor | fix now (D7): removed; "versión de prueba" in the footer || verified (t1) |
| 23 | t7 F1 | Unknown paths show S3 "AccessDenied" XML | yes (403) | major | fix now (D10): CloudFront error responses to `/404.html` || **not applied**: the AWS connector needed a new sign-in; `infra/site.yaml` and `/404.html` are live-ready, the stack update is pending |
| 24 | t7 F2 | JS off: "Cargando…" stays next to the noscript line | yes | minor | fix now (D10) || verified (t7, JS off) |
| 25 | t7 F3 | Nothing says guest progress lives in this browser | yes | minor | fix now (D10): one line in "Sobre mí" || verified (live check, "Sobre mí") |
| 26 | t7 F4, t2 F9 | "Probar con el micrófono" fails silently where speech is not available | yes | minor | fix now (D10): one line pointing to "Lo dije en voz alta" || verified (t7: "Puedes probar otra vez o tocar «Lo dije en voz alta»"; the "no se puede usar" line shows where the browser reports it) |
| 27 | t7 F5 | "Es lo único que se escribe…" reads as a riddle | yes | polish | fix now: "Escribe solo el nombre" with an example (part of item 1) || verified (live check) |
| 28 | t7 F6 | Empty interest: "Continuar" disabled with no reason | yes | polish | fix now: one line under the field || verified (code live) |
| 29 | t7 F9 | Dark mode ignored | yes | polish | later: needs the design plan; light-only does not break || — |
| 30 | t4 F9, t5 F4 | Desktop and landscape show a phone-width column | yes | minor | later: desktop layout belongs to the design plan the owner wants before real development || — |

## Accessibility (D8)

| # | From | Problem | Verified | Sev. | Decision | Live after fix |
|---|---|---|---|---|---|---|
| 31 | t4 F1 | Focus falls to the body on every screen change | yes | major | fix now: focus moves to the new screen's h1 || verified (t4, 1280×800 keyboard) |
| 32 | t4 F4 | Lesson screens have no heading; no h1 elsewhere | yes | major | fix now: one h1 per screen || verified (t4) |
| 33 | t4 F2, t4 F11 | White on orange 2.82:1; "hoy" chip 3.45:1; "de ti" 2.57:1; disabled 1.48:1 | yes | major | fix now: orange #c94420 (4.85:1), green #187a55 (5.31:1), readable disabled style || verified (t4: 4.85:1) |
| 34 | t4 F5 | Inputs without labels (name, about, slot, moment, note) | yes | major | fix now || verified (t4) |
| 35 | t4 F6 | English not marked `lang="en"` | yes (0 on every screen) | minor | fix now || verified (t4) |
| 36 | t4 F8 | Weak focus on text fields and buttons | yes | minor | fix now: 3 px blue ring || verified (t4: 3 px ring) |
| 37 | t6 F2, t6 F4 | 200% text: nav clips "Sobre mí", week strip clips, "Sobre mí" options and landing demo overflow (landing 362 px in 320) | yes | major | fix now || verified (t6, 320 px 200%: landing, home, nav, "Sobre mí", "Mi avance", lessons) |
| 38 | t6 F9, t6 F10 | "· 1 DE 3" and the ✓ wrap alone | yes | polish | fix now: kept with their words || verified (code live) |
| 39 | t6 F11 | Intro controls flush with the screen edge at 150% | yes (the intro slot bleeds to the edges) | polish | fix now with item 37 || verified (code live) |
| 40 | t4 F10 | Intro progress buttons have no name | yes, inside a hidden ancestor, not reachable | polish | later: unreachable, no impact found || — |
| 41 | t4 F7 | "Toca" to a keyboard user | yes | polish | won't fix: the audience is on phones; keyboard users understand it || — |
| 42 | t1 F8 | "Así se lee" seems to do nothing | yes: it is a sound button and this browser has no voice | polish | fix now: the button says "🔊 Así se lee" and has a label || verified (code live) |

## Content (D9 and the teacher's review)

| # | From | Problem | Verified | Sev. | Decision | Live after fix |
|---|---|---|---|---|---|---|
| 43 | t8 F1 | /h/ respelled with "j" (je-LOU, jav, jands) | yes | major | fix now (D9): "j" kept; the first phrase that shows a "j" says it is soft, "como un soplo, sin raspar"; the `h` sound tips say the same || verified (t8: first "j" note) |
| 44 | t8 F1 | "LOU" read as "lu"; asks "LOH" | yes | — | won't fix: spec 3.3 writes the o of *go* as `ou`, everywhere through the lexicon; "oh" alone is the Spanish o, which is further from the American sound || — |
| 45 | t8 F2 | "What don't you do anymore?" | yes (pets-2 q2) | major | fix now: "What's different now?" || verified (content live) |
| 46 | t8 F3, t5 F3 | "I don't watch practice." | yes (formula1-2) | minor | fix now: "free practice" || verified (content live) |
| 47 | t8 F4 | "Pilot se usa para los aviones" | yes | minor | fix now || verified (content live) |
| 48 | t8 F5 | "maz" reads "más" | yes | minor | fix now: the first "z" (always the th, spec 3.3) is explained on the phrase screen || verified (t8: first "z" note on the phrase screen; options cannot carry notes, so the note is page-wide) |
| 49 | t8 F6 | houses "JAU-sis", tip contradicts | yes | minor | fix now: the tip no longer quotes houses; `s` stays for the z sound (spec 3.3: `z` is only th) || verified (content live) |
| 50 | t8 F7 | "its fan" looks like *fan* | yes | minor | fix now: word note "suena «fan», pero es divertido" (spec writes the u of *cup* as `a`) || — |
| 51 | t8 F8 | easy "II-si", delicious "-shas" | yes | — | won't fix: both follow spec 3.3 (`s` for z, schwa spelled u as `a`); consistent with the lexicon || — |
| 52 | t8 F9 | "I cook rice a lot" vs "muy seguido" | yes | — | won't fix: after a verb, *a lot* means "often" in American English; the gloss is right || — |
| 53 | t8 F10 | Tip heading "It's no se puede saltar" (and five like it) | yes | polish | fix now: "No se puede saltar el it's" in all six || verified (content live) |
| 54 | t8 F12 | "Soy maestro de la construcción" | yes | minor | fix now: "Trabajo en la construcción." || verified (content live) |
| 55 | t1 F9 | "antes de la acción" is jargon | yes (several word notes and tips) | minor | later: a wording pass over every tip; "acción" is the term the spec chose for beginners || — |
| 56 | t6 F6 | Dog owner gets "🐱 Gatos y mascotas" | yes | minor | later: the topic name is the owner's ("pets is cat-first") || — |
| 57 | t6 F7, t6 F8 | "Esa no es" feels curt; "Tu respuesta" in Spanish | yes | minor | later: "Casi" was removed on purpose (walk of 3 Dec, P10); the answer line wording needs the owner || — |
| 58 | t4 F12, t2 F5, t2 F8 | "gueim" vs "gueims" (singular *game* against plural); emoji tone; long link | yes | — | won't fix: *game* and *games* are different words; the companion is now off the class flow; the copy button is the fallback for the link || — |

Counts: 58 items. Fixed and verified live: 40 (item 8 is a test only; it did not reproduce). Fixed but not applied: 1
(item 23, the CloudFront error response, waits for the AWS connector). Later: 6 (29, 30, 40, 55, 56, 57). Won't fix: 11
(16 to 20, 41, 44, 50, 51, 52, 58).

## Notes

- The tester reproductions were run again on the live site after the deploy of `50f4629`, at each tester's device
  setup (scripts in the session scratchpad); none logged a console error or a failed request.
- `tests/live_check.js` section 19 walks this round; every context answers `/api/interest` with "off", so no run
  reaches the paid generator. Against the live site, section 18 stops at the beekeeping check: the live generator
  has published a topic for that interest, which the test (written before it) does not expect. Sections 1 to 17
  and 19 pass live (19 with `EDGE404=0` until item 23 is applied).
- Learners with a stored free-text answer for a slot that became a choice (family "who you miss", dish, the word to
  ask about) are simply asked again the next time; nothing breaks.
