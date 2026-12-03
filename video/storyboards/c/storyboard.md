# Storyboard C: "Un recuerdo a la vez"

A proposal to be judged, not a finished video. Everything on screen is a sketch.

| File | What it is |
|---|---|
| `contact-sheet.png` | All eight shots in order, portrait and landscape, with captions and timings |
| `animatic.mp4` | The eight portrait stills held for their real durations (33 s, no movement), to feel the pace |
| `sketch/frames.html` | The sketch frames: `?shot=1..8&layout=p` (390 × 844) or `&layout=l` (832 × 468) |
| `sketch/shots.js` | Timing, captions and transitions, one list used by the frames and the contact sheet |
| `sketch/png/` | The rendered frames. `node sketch/render.js` rebuilds them and the contact sheet |
| `production.md` | How I would build it, the effort and the riskiest part |
| `self-critique.md` | Where it could fail with a 60-year-old and with a sceptical young viewer |

## 1. The idea

One learner, drawn as their animal, says in Spanish what they like, and within three seconds that same thing is
their first English phrase; the video then compresses three weeks into half a minute, and each stage (first
class, the spoken class with the tutor, daily contact, the first time they understand a word without
translating) leaves one keepsake on the animal. The animal never leaves its place on screen, so a viewer who
reads nothing still sees one person's own story filling up, and the last thing the animal says is the name of
the site.

## 2. Who it is for and what they should take away

Adults in Chile who know little or no English, on a phone, sound off, possibly 60 years old and not technical,
possibly 25 and tired of language apps.

By the end they should **understand** four things:

1. The class starts from what I like, not from a textbook.
2. I will hear it slowly, read it the way it sounds in Spanish, and say it aloud.
3. A tutor continues by voice, in my own ChatGPT, if I want.
4. A little every day adds up, and the goal is the day I understand something without translating.

And they should **feel**: "this is about me, I could do the first step right now, and nobody is going to test
me". Calm, not hype: no confetti, no points, no countdowns, which is also what `docs/content-plan.md` rules for
the product (section 11).

## 3. Structure: the assigned one, with three changes

The brief's angle is one learner over a few weeks. I kept it, because personalisation is easier to believe when
you watch one case go deep than when you are told it in general. I changed three things, and say why:

- **The first frame is not the beginning of the story, it is its first result.** A journey told in order pays
  off at the end, and most people at the top of a landing page stay five seconds. So frame 0 already shows the
  whole promise: a Spanish sentence about what the learner likes and the English class made from it. The first
  three seconds only underline that link. Everything after is the proof for those who stay.
- **The learner stands still and the world changes.** The animal keeps one position and one size for six of the
  eight shots. Time passing is shown by what accumulates on it and by a "Día 1 / Semana 3" label, not by scene
  changes. That makes the loop readable from any entry point and makes the build cheap.
- **The last four seconds leave the single learner.** Two other animals with other keepsakes and other classes
  appear, then an empty field addressed to the viewer. One learner alone cannot show "and nobody else"; the
  comparison has to appear once, and the end is the cheapest place for it because it is also the hand-over to
  the loop.

An alternative I considered and rejected: two learners side by side for the whole video (the young woman's
class and the older man's class in parallel). It proves personalisation in the first second, but on a phone it
halves the size of everything and doubles the reading.

## 4. The learner in the video

- **An orange cat, no visible age or gender, called "Ale"** (a name used by men and women in Chile). The two
  first users are a young woman and a man of about 60; an animal lets both project themselves, and avoids
  drawing a person, which the brief forbids for real people and which would force a choice between the two.
- **The interest is cooking, the personal fact is a dish: cazuela.** A Chilean dish name inside an English
  sentence is the proof of "about you" that needs no reading skill: the same coloured word is seen in the
  Spanish bubble and then inside the English phrase. Cooking has keepsakes already drawn (chef hat, kitchen
  background), needs no team, driver or brand name, and states no real result. Formula 1 was the other
  candidate; its lesson exists today, but a personal phrase there needs a real team name on screen.
- The phrases follow `docs/content-spec.md`: *I like cooking.* (`ai laik KU-king`) and *My favorite dish is
  cazuela.* (`mai FEI-vrit dish is cazuela`). **The cooking lesson is planned but not written yet**
  (`content/lessons/` holds Formula 1 and data science only), so the wording is a placeholder to be replaced by
  the real `cooking-1.json` at build time.

Keepsakes, each mapped to a rule that exists in `assets/avatars/manifest.json`:

| Shot | Keepsake | Rule in the manifest | Slot |
|---|---|---|---|
| 3 | Chef hat | first lesson of the cooking topic | head |
| 5 | Kitchen background | third lesson of the cooking topic | background |
| 5 | Neckerchief (pañuelo) | fourth lesson | neck |
| 6 | Vinyl record | lived moment "Entendí una palabra en una canción" | held |

One keepsake per slot, so nothing is ever replaced and the animal only gains. The tutor class leaves a note,
not an item: its two items (headphones, microphone) would take the head or the paw from the hat or the record.

## 5. Shot list

33 seconds, one continuous take with no cuts: elements enter and leave around the animal. Captions sit in a
fixed dark band, always the same place and size, at most two lines and nine words. A thin eight-step progress
line above the caption shows where the loop is.

Portrait: top bar, animal with its speech bubble under it, the "world" (cards) below, caption band at the
bottom. Landscape (16:9): animal and bubble in a left column, the world on the right, caption on one line
across the bottom. Same elements, same timeline.

| # | Seconds | On screen | Caption (Spanish, as shown) | Portrait framing | Landscape framing | Transition out |
|---|---|---|---|---|---|---|
| 1 | 0.0 – 3.5 | **Poster.** Bare animal on cream. Its bubble, labelled "Tú, en español": *Me gusta cocinar.* A class card: "Tu clase 1 · La cocina y yo", *I like cooking.*, the reading guide *ai laik KU-king*, buttons Lento / Normal / Dilo. After 0.6 s a coral underline joins "cocinar" and "cooking". Top bar: name of the site, "gratis", "Día 1" | **Empieza por lo que te gusta.** | Animal centred in the upper third, bubble under it, card in the middle | Animal and bubble left, card right, vertically centred | Card stays. The bubble's text changes (0.3 s) |
| 2 | 3.5 – 7.0 | The site asks, in a blue question bubble: *¿Cuál es tu plato favorito?* The animal answers *La cazuela.*, with "cazuela" as a coral chip. The chip flies into the gap of the English phrase: *My favorite dish is [cazuela].* Reading guide under it | **Tus frases hablan de ti.** | Question above the card; the chip travels straight down | Question above the card; the chip travels left to right | Question slides up and out; the phrase card stays |
| 3 | 7.0 – 11.5 | The same phrase with three rows that light up one after another: (1) a speaker and long, slow sound waves, "Lento"; (2) the reading guide with the stressed syllable marked; (3) a microphone, the learner's waves and a tick. The animal's bubble becomes the English phrase, on yellow, labelled "Tú, en inglés". At 10.5 s the chef hat lands on the animal with a small tag "Recuerdo de tu clase 1" | Three short captions, 1.5 s each: **Escucha lento.** / **Lee cómo suena.** / **Dilo en voz alta.** | Rows stacked in the card; captions replace each other in the band | Same card on the right; the three captions sit side by side and light up in turn | Card slides left; the tutor panel slides in from the right |
| 4 | 11.5 – 17.0 | A dark navy panel, visibly a different surface from the site's white cards. A round voice mark (sound bars, no face) and "Tu profe, por voz · fuera de la página, en tu ChatGPT". The tutor's line in Spanish: *Hola, Ale. ¿Cómo dices «me gusta cocinar»?* The animal answers in English: *I like cooking.* Bars pulse on whichever side is talking. At 15.5 s a yellow paper note, "NOTA DE CLASE · Frases bien: 1, 2, 4, 5 · Por repasar: 3", slides out of the panel back towards the site | **Si quieres, sigue por voz en tu propio ChatGPT.** | Panel in the middle, note under it at the right | Panel on the right, note under it | The panel folds into the note; the note drops into the logbook card |
| 5 | 17.0 – 21.0 | The label "Día 1" counts to "Semana 3". The logbook card: three rows of seven day dots (L M M J V S D) fill in coral, **with gaps left empty**; small chips of what counted: clase, canción, video, profe. Kitchen background and neckerchief appear on the animal at weeks 2 and 3 | **Un poco de inglés cada día.** | Logbook card in the middle | Logbook on the right | Logbook sinks; the animal grows and moves to the centre |
| 6 | 21.0 – 25.5 | A song: a dark ribbon with a music note and grey bars standing for words not understood. One word turns readable on yellow: *favorite*. The animal's ears twitch, bubble *¡Eso lo entendí!* A record lands in its paw; a card keeps the moment in the learner's words: *«Entendí una palabra en una canción» · Semana 3 · tu recuerdo* | **Y un día, entiendes sin traducir.** | Large animal centred, ribbon and memory card below | Large animal left, ribbon and card right | The bubble's text becomes *¡Ya entendí!* and then the wordmark |
| 7 | 25.5 – 29.0 | The animal with all four keepsakes. Its bubble: *¡Ya entendí!* The same words settle as the name of the site, large, with "Gratis · desde Chile" and `yaentendi.cl`. Nothing else moves for two seconds | **Inglés gratis, hecho para ti.** | Animal above, wordmark in the middle | Animal left, wordmark right | The animal shrinks; two other learners slide in beside it |
| 8 | 29.0 – 33.0 | Three animals in a row: a beagle with a racing cap and chequered flag ("carreras · su clase"), ours ("cocina · tu clase"), a black and white cat with headphones and popcorn ("series · su clase"). Under them an empty field with a blinking cursor: *Me gusta…* In the last 0.4 s the other two leave and the keepsakes lift off our animal | **¿Y a ti, qué te gusta?** | Row of three in the upper third, field in the middle | Row of three left, field right | Loop: the last frame is the first frame |

Reading time: every caption stays at least 0.4 s per word plus one second, except the three short ones in
shot 3, which are two to four words each and repeat what the picture shows. That shot is the first to slow down
if a test with the older user says so (see `self-critique.md`).

Language: neutral Spanish that reads naturally in Chile, "tú", no slang. "Profe" is the product's own word (the
learner says "hola profe" to start the spoken class). "Tu bitácora" is my placeholder for the logbook; use the
page's real label.

## 6. The first frame as poster

Shot 1 at 0.0 s, before any movement (`sketch/png/portrait-01.png`). It contains the whole promise in one
still: an animal that says *Me gusta cocinar*, a card that turns it into *I like cooking* with a guide to read
it, the caption *Empieza por lo que te gusta*, and "gratis" beside the name. It is the state of the page before
any animation runs, so it is what people see with reduced motion, with a slow connection, or if the animation
fails. It also works as the image for link previews.

## 7. The loop

The video ends with a question to the viewer (*¿Y a ti, qué te gusta?*, an empty field) and begins with a
learner answering it (*Me gusta cocinar*), so the restart reads as a second person taking their turn, not as a
rewind. Mechanically: in the last 0.4 s the other animals leave, the keepsakes lift off, the field becomes the
bubble, and the last frame is identical to the first. The progress line empties at the same moment. Entering
at any point works because every shot is complete with its own caption and the animal is always there.

## 8. Showing "your own AI tutor"

**Decision: name ChatGPT once, in plain text in the site's own type, and draw the tutor as a voice with no face
and no logo, on a panel that is clearly not the site.**

- **Why name it.** The product really sends the learner out to their own ChatGPT, and the page already says so
  ("Sigue con tu ChatGPT"). A video that shows a tutor apparently living inside the site sets up a bad surprise
  at the exact moment an older learner is most likely to give up: a new app, an account, a button to find.
  Saying "en tu propio ChatGPT" is the honest version, and for the sceptical viewer it is also the more
  credible one: it explains how a free site has a spoken tutor.
- **Why it is allowed.** It is the name of the thing, used once as a plain word to say where the class
  continues. No logo, no wordmark, none of its colours, typeface or layout, no chat screen imitated, no claim
  of partnership. The tutor's mark is ours: sound bars in a blue circle from the site palette.
- **Why a voice and not a character.** The real experience is a voice that speaks Spanish. A robot or a
  human-looking teacher would promise something else, and a sparkle icon reads as "AI" in the generic way the
  product is trying not to be.
- **Why a separate panel.** Dark navy against the site's white cards, sliding in from outside, with the note
  travelling back: the hand-off and the return are the two facts to get across, and the panel's label says it
  literally ("fuera de la página").
- **"Si quieres".** The content plan rules that the site lesson is complete without the spoken class. Two words
  in the caption keep that promise.
- **Kept changeable.** The name sits in one string. If the owner prefers no product name, or the tutor later
  runs elsewhere, the caption becomes *Si quieres, sigue por voz con tu propia IA.* with nothing else to redo.
  I would not ship that version first: "tu propia IA" means little to a 60-year-old.

## 9. Left out on purpose

| Left out | Why |
|---|---|
| A human figure, hands, a phone frame | No real people; a drawn person forces an age and a gender on two very different first users. A phone frame inside a phone screen wastes a fifth of the width |
| Real screenshots of the page | The page design is about to be planned from scratch. The video uses simplified cards built from the same colours and parts, so it survives a redesign (`production.md`) |
| The steps of a lesson beyond hear, read, say | Exercises, the remark on grammar and the dialogue are real but are detail; three verbs fit in four seconds |
| The copy and paste of the tutor's note | True and slightly awkward. The note is shown going back; how it travels is for the page to explain, at the moment it is needed |
| Sign-in, Google, accounts | Not a reason to start |
| Streaks, points, levels, percentages, confetti | The product refuses them (content plan, sections 9 and 11). Day dots are shown with gaps on purpose |
| Any promise of time or level ("en 3 semanas…") | The moment shown is the smallest real one: one word caught in a song, in week 3. The plan dates that moment to the first weeks and is frank that understanding a series takes far longer |
| The big moment itself (laughing at a joke in a series) | It is the north star, but showing it at second 22 of a three-week story would be a lie about how long it takes |
| Team names, driver names, results, brand marks | The racing learner in shot 8 has a generic cap and a chequered flag, nothing else |
| Sound, music, voice-over | By brief. Sound is drawn: long bars for slow, short bars for normal speech |
| Emoji | They change from phone to phone; the icons are drawn |

## 10. Where the sketch departs from the product, knowingly

- The avatar never appears inside a lesson in the product (content plan, section 11). Here it stands beside the
  lesson for the whole video, because here it is the learner, not a part of the screen.
- The product shows one strip of the current week. The video stacks three strips to show weeks passing.
- The keepsake tags and the logbook card are simplified; their real wording is the page's.
- "Ya Entendí" and `yaentendi.cl` are the working name (`docs/decisions.md`), not final. The ending depends on
  the name: *¡Ya entendí!* as the learner's line only works while the site is called that. With another name,
  shot 7 keeps the line and shows the new name under it; the link between them is lost.
