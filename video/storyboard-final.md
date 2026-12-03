# Intro video: final storyboard

Working title: **"Lo tuyo, paso a paso, hasta el día en que entiendes"**. 35.0 s, 8 shots (10 beats), silent, loops.
Sketches: `storyboard-final.png` (contact sheet, portrait and landscape), `final/png/` (every frame),
`final/sketch.html` (`?shot=<id>&layout=p|l|page`). The three proposals and their scoring: `storyboards/a`, `b`, `c`
and `verdict.md`. This document is what gets built; the sketches fix the idea and the wording, not the final look.

## 1. The concept, and what came from where

It is a merge. No single proposal passed all the tests (scores in `verdict.md`): A has the heart but explains least,
B explains best but has no hook and the weakest first frame, C has the best first frame but a placeholder lesson and
a hurried middle. The final video takes one strong part from each and drops their weak parts.

- **From C, the opening:** the first frame shows the whole promise without motion. The learner says in Spanish what
  they like, and a marker line joins "Me gusta" to "I like" on a class card. "English classes about what you like" is
  understood in under five seconds, even by someone who reads only the caption.
- **From B, the spine:** four numbered steps with a rail that always says where you are. Step 3, the hand-off to the
  learner's own ChatGPT, is shown honestly: the page's real button label, the note that the account is the learner's
  own, a separate darker surface for "another app", and the note coming back with the words "copias y pegas". Also
  from B: one caption per beat, a reading rate of at most 12 characters per second, the 4:5 stage that keeps the
  page's own button on the first screen, and the neutral-Spanish fixes ("Mucho", not "harto").
- **From A, the ending:** the viewer gets one small win of their own. At second 7 they see "I like" large, and at
  second 30 they catch the same two words, sharp, inside blurred speech from a TV in the room. This is the north
  star (the owner's own kitchen moment), felt by the viewer and not only shown. The learner's thought is "¡Ya
  entendí!", which is also the working name.
- **The avatar from B and C, made smaller:** the orange cat (the manifest's default base, and the product is
  cat-first) is a small "you" badge in the corner during the product steps. It gains one keepsake per thing done
  (first class, first tutor note, first lived moment) and becomes the protagonist only in the last five seconds.
  This keeps the "for children" risk low and lets the animal be swapped out without redrawing a shot.

Dropped on purpose: A's "rewind" at second 3 and its thin noise strip (unreadable on a phone), A's three-colour day
grid; B's five-row list as the poster (it says neither "English" nor why), its two near-identical chat shots and its
"Escuché" recognition line (test 3 of the content plan may make self-report the default); C's "cazuela" phrase (its
lesson does not exist), its three 1.5-second captions, and its three-animal ending (new information at the moment
attention is lowest; the topic chips of step 1 carry "every person has their own class").

## 2. Who it is for and what they take away

Adults in Chile who know little or no English, on a phone, with the sound off. The test viewers are the two first
users: a young adult woman who was let down by a commercial academy, and a man of about 60 who may not know what
ChatGPT is.

Within five seconds: *these are free English classes, in Spanish, about what I like.* By the end:

1. I start in Spanish by saying what I like.
2. I hear one phrase slowly, read it the way it sounds, and say it aloud, at my pace.
3. If I want, the class continues by voice with an AI teacher in my own ChatGPT account, and a summary comes back.
4. A little English every day is what helps most. One day I will understand something without trying.

The feeling: calm, no hype, nobody grading. No confetti, points, streaks or promises of time.

## 3. Format

| | Portrait (phones) | Landscape (wide desktop band, 16:9 export) |
|---|---|---|
| Stage | 4:5, full width: 390 × 488 on a 390 px phone | 16:9 (sketched at 800 × 450) |
| Layout | Picture on top (390 × 372), caption band below (116 px) with the eyebrow, the caption and a four-segment rail | Left column (37 %): wordmark, the four steps as a list (done = tick, current = highlighted), eyebrow, caption. Right: the same picture, scaled 1.2× |
| When | Any container narrower than about 640 px or taller than 5:4, including a narrow desktop hero column | Containers wider than 5:4 and at least 640 px wide |

One component chooses its layout by its own shape with a container query, not by device. The picture is drawn once.
Captions are the same strings in both layouts; only the line breaks differ.

## 4. Shot list

Times in seconds. "Badge" is the small avatar at the top-left of the picture. All English and all lesson labels
below are generated from real files (section 8.5); the values shown are what the generator produces today.

| # | Time | On screen (portrait) | Landscape | Motion | Transition out |
|---|---|---|---|---|---|
| 1 | 0.0–3.5 | **Poster.** The cat, large, top left. Its bubble, labelled "Tú, en español": "**Me gusta** la Fórmula 1." with "Me gusta" underlined. Below, a class card: "Tu clase 1 · La Fórmula 1 y yo", "**I like** Formula 1." (serif, "I like" on a marker), "Así se lee: ai laik FOR-miu-la uan", buttons Lento, Normal, Dilo tú. A dashed arrow runs from "Me gusta" to "I like". Rail: four empty segments. | Step list with no step active; caption in the column. | Still for 0.6 s, then the arrow draws (0.6 s). Nothing else moves. | Bubble and card slide down and out; the step-1 card rises (0.4 s). |
| 2 | 3.5–6.5 | **Paso 1.** Badge. Card "Cuéntame de ti / ¿Qué te gusta?" with seven topic chips (Mascotas, Fórmula 1, Cocina, Fútbol, Música y baile, Series y películas, Familia) and a dashed "otra cosa…". A tap lands on "Fórmula 1", which fills. "Tu clase de hoy: La Fórmula 1 y yo" slides up. | Same; step 1 highlighted. | Chips appear in two quick rows (0.4 s); tap ring; fill; strip slides up. | The strip grows into the phrase card (0.4 s). |
| 3a | 6.5–10.0 | **Paso 2, listen.** Phrase card "Frase 1": "Me gusta la Fórmula 1." small, "I like Formula 1." large, a blue box "Así se lee: ai laik FOR-miu-la uan". "Lento" is pressed, its bars move. | Same; step 2. | Syllables of the reading guide light one by one in step with the bars. | Same card; the two buttons cross-fade into the microphone (0.25 s). |
| 3b | 10.0–13.0 | **Paso 2, say.** Same card, guide under the phrase. Large microphone with rings, "Ahora dilo tú", the learner's bars, then a quiet green line "✓ Lo dijiste en voz alta". | Same. | Rings pulse; bars; the line fades in at 12.0 s. | The card becomes the end-of-class card; the first-class keepsake (bow tie) lands on the badge (0.4 s). |
| 4 | 13.0–17.0 | **Paso 3, the hand-off.** Card "Ya puedes decir" with three ticked phrases: "I like Formula 1." / "I watch the races on Sundays." / "I watch with my family." The page's real button "Abrir mi clase en ChatGPT"; under it "Se abre ChatGPT con tu clase ya escrita." and, in bold, "Necesitas una cuenta de ChatGPT." The dark panel already peeks in at the right edge. | Same; step 3. | Ticks in turn (0.3 s apart); tap ring on the button at 15.5 s. | Slow push left (0.5 s): the site leaves, the dark panel takes the stage, a cream sliver of the site stays at the left edge. |
| 5 | 17.0–21.5 | **Paso 3, the tutor by voice.** Dark panel. Two tags: "En tu ChatGPT · por voz" and "Con tu propia cuenta". Four bubbles, each with sound bars: (learner, yellow, with the cat) "Hola, profe" / (tutor, with the voice mark, labelled "Tu profe") "Hola, Ale. ¿Cómo dices «me gusta la Fórmula 1»?" / (learner) "I like Formula 1." / (tutor) "¡Muy bien! Vamos con la siguiente." | Same. | Bubbles arrive in turn; bars move only for whoever speaks. No typing dots: it is a voice. | The panel slides half back to the right; the site card returns from the left (0.5 s). |
| 6 | 21.5–25.5 | **Paso 3, the note comes back.** Left: site card "Tu clase 1" with a dashed box "Pega aquí el resumen de ChatGPT". Right: the dark panel, tag "En tu ChatGPT". A paper note "NOTA DE CLASE / Frases bien: 1, 2, 4, 5 / Frases por repasar: 3 / Comentario: Muy buen comienzo." travels left along an arrow marked "copias y pegas" into the box. A green line appears: "Con profe · Tu profe te entendió 4 de 5 frases." The microphone lands in the badge's paw. | Same. | Note travels (1.2 s), drops into the box; line fades in; keepsake pops. | The card dissolves into the week card in place (0.3 s). |
| 7 | 25.5–30.0 | **Paso 4, every day.** Tag "Semana 3" top right. Card "Tu semana": seven circles L M M J V S D, three ticked with gaps, today half filled. "¿Qué escuchaste hoy?" Canción, **Video**, Juego, Charla. "¿Cuánto entendiste?" Nada, **Algo**, Mucho. | Same; step 4. | Tag counts "Semana 1 → 3"; tap Video, tap Algo; today's circle fills. Empty days stay empty. | The card sinks; the badge grows into the scene; the TV slides in from the right (0.5 s). |
| 8a | 30.0–32.5 | **The moment.** A room in two soft tones. A generic TV at the right; from it, a speech bubble of blurred grey words. The cat, large, with bow tie and microphone. Rail: four done. | Same picture; all four steps ticked. | Words stream out blurred; at 31.3 s one of them comes into focus as "**I like**" with a marker and a ring; the cat's ears lift. | The bulb (keepsake of the milestone) drops on the cat's head with one small bounce (0.3 s). |
| 8b | 32.5–35.0 | **"¡Ya entendí!"** The same picture, bulb on. A quiet green card: "✓ Momento guardado: «Entendí algo sin traducirlo»". | Same. | Caption scales in, large, in the marker colour. From 34.4 s: the focused "I like" flies into the class card of frame 1, TV, keepsakes and green card fade, the learner's bubble returns. | None: the last frame is frame 1. |

### Captions (exact)

Same string in portrait and landscape. "/" marks the portrait line break at 390 px; landscape breaks where the
column ends. The eyebrow is the small label above the caption.

| # | Eyebrow (portrait) | Eyebrow (landscape) | Caption | Chars / s |
|---|---|---|---|---|
| 1 | YA ENTENDÍ · GRATIS · EN ESPAÑOL · DESDE CERO | GRATIS · EN ESPAÑOL · DESDE CERO (the wordmark is above) | Clases de inglés / sobre lo que te gusta. | 11.1 |
| 2 | PASO 1 DE 4 | PASO 1 DE 4 | Cuentas qué te / gusta, en español. | 11.0 |
| 3a | PASO 2 DE 4 | PASO 2 DE 4 | Escuchas la frase lento / y lees cómo suena. | 12.0 |
| 3b | PASO 2 DE 4 | PASO 2 DE 4 | La dices en voz alta, a tu ritmo. | 11.0 |
| 4 | PASO 3 DE 4 | PASO 3 DE 4 | Si quieres, sigues por voz / en tu propio ChatGPT. | 12.0 |
| 5 | PASO 3 DE 4 | PASO 3 DE 4 | Un profe de IA te habla en / español, frase por frase. | 11.6 |
| 6 | PASO 3 DE 4 | PASO 3 DE 4 | Al final te da un resumen / y lo guardas aquí. | 11.0 |
| 7 | PASO 4 DE 4 | PASO 4 DE 4 | Un poco de inglés cada día: / eso es lo que más ayuda. | 11.6 |
| 8a | (none) | (none) | Y un día, sin buscarlo… | 9.2 |
| 8b | (none) | (none) | ¡Ya entendí! (large, marker colour) | 4.8 |

Landscape step list (left column, all shots): "Cuentas qué te gusta" · "Escuchas, lees y hablas" · "Sigues por voz en
tu ChatGPT" · "Un poco de inglés cada día".

Rules: one caption per beat, never over the picture, never animated except a 150 ms cross-fade; at most two lines in
portrait; at most 12 characters per second (subtitling practice for adults is 15 to 17). No caption is in English.
The words inside the picture are support; the video makes sense from the captions alone, and the order of events
is also carried by the rail and the direction of movement for someone who reads nothing.

## 5. The poster frame

Frame 1 at t = 0, before the arrow draws (`final/png/p-1.png`): the cat, its Spanish bubble, the class card with
"I like Formula 1." and its reading guide, and the caption "Clases de inglés sobre lo que te gusta." with "Ya
Entendí · gratis · en español · desde cero" above it. It says what, for whom, in which language and at what price,
with no motion. It is the initial HTML state of the component (no image to download), the reduced-motion and
no-JavaScript state, and, exported to 1200 × 630 from the landscape layout, the link-preview image. In landscape the
poster also lists the four steps, so a desktop visitor who never sees motion still gets the whole flow.

## 6. The loop

The story is a circle: your phrase, your steps, your moment, back to your phrase. In the last 0.6 s the focused "I
like" flies from the TV bubble into the class card of frame 1, the TV and the keepsakes fade and the learner's
bubble returns; the result is identical to the poster, so the restart has no cut. Across the loop point the moment
and the promise are on screen together for 6 s (8b, then 1). On a second pass the viewer reads "I like" in frame 1
at once, which is the small win again. Entering mid-loop works because every beat has its own caption and step
number.

## 7. How the tutor is shown

- **A voice, not a character.** The tutor is a ring with four sound bars, in the page's marker colour, labelled "Tu
  profe". No face, no robot, no mascot: the learner meets a voice that speaks Spanish, and a character would promise
  a personality the site does not control.
- **Clearly somewhere else.** The conversation happens on a darker surface made from the page's own ink (token
  `--elsewhere`), entered by a slow push left with a sliver of the site left behind, and left by the reverse. The
  tag says it in words: "En tu ChatGPT · por voz".
- **The account is the learner's, and needed.** "Necesitas una cuenta de ChatGPT." under the button (shot 4), "Con tu
  propia cuenta" on the panel (shot 5), "en tu propio ChatGPT" in the caption. This is the honest version for both
  viewers: the older one learns the condition before signing up, the sceptic sees why a free site can offer a
  spoken teacher.
- **What ChatGPT is, in two words.** "Un profe de IA" in the caption of shot 5 tells a viewer who has never heard the
  name that it is an artificial-intelligence app; nothing longer fits.
- **Optional.** "Si quieres" opens step 3: the site lesson is complete without it (content plan, section 6).
- **What the site adds** is visible without a sentence about it: the class "ya escrita" goes with the learner, the
  tutor knows their name and their phrase, and the note comes back to the site.
- **No imitation.** "ChatGPT" appears only as plain words in the page's font. No logo or wordmark, none of its
  colours or typography, no sidebar, composer bar, message layout or voice orb. The panel is navy-ink with
  yellow-marker accents, which no chat product uses; the voice mark is an outlined ring, not a filled gradient
  sphere (B's and C's filled blue circle came too close to a voice-assistant orb and is not used).
- **Honest about the manual step.** "copias y pegas" stays on the arrow while the return is manual. It is one
  string; if the plugin (`spike/chatgpt-plugin`) makes the return automatic, that label and the dashed box go and
  the note simply arrives.

## 8. Production decisions

### 8.1 Technique

A live animation inside the page, not a video file: HTML and CSS for the cards, the project's own SVG layers for the
avatar, one small script. All three proposals reached this independently, for the same reasons: captions stay real
text (sharp, scalable with the reader's text size, readable by screen readers), portrait and landscape are one
build, and it weighs a few dozen kilobytes instead of a megabyte.

- `intro.js` holds one timeline (the shot list of `final/shots.js`, grown with element timings) and drives it with
  the Web Animations API. Everything on screen is a pure function of time: `seek(t)`, `play()`, `pause()`. Only
  `transform` and `opacity` are animated, so the compositor does the work on cheap phones.
- No animation library, no canvas, no web font of its own: it uses the page's fonts and CSS custom properties.
- A rendered MP4 is a by-product of the same source, made by Playwright stepping `seek(t)` at 30 fps and ffmpeg
  encoding the frames. It is for WhatsApp, social posts and presentations. The landing page never downloads it.

### 8.2 Format and target size

| Deliverable | Format | Target |
|---|---|---|
| The live animation | Inline markup, CSS, a small driver script (estimate: about 120 lines), 6 avatar layers inlined | **≤ 35 kB gzipped**, no extra request. Basis: the six layers used are 5.0 kB raw (measured in `final/avatar/`); the three proposals measured 4 to 6 kB gzipped per scene of similar markup. The budget is a target, not a measurement |
| Poster | The component's initial HTML | 0 extra bytes |
| Link preview | PNG or WebP 1200 × 630 from the landscape poster | ≤ 90 kB |
| Export, portrait | MP4 H.264, 720 × 900, 30 fps, no audio track, `+faststart` | ≤ 1.0 MB. Drop to 540 × 675 or 24 fps before raising compression; caption edges suffer first |
| Export, landscape | MP4 H.264, 1280 × 720 | ≤ 1.2 MB |

### 8.3 Embedding

```html
<figure class="intro" aria-label="Así funciona Ya Entendí: cuentas qué te gusta, escuchas una frase y la dices,
  si quieres sigues por voz con un profe de IA en tu propia cuenta de ChatGPT, anotas un poco de inglés cada día,
  y un día entiendes algo sin traducirlo.">
  <div class="intro-stage" aria-hidden="true"> … frame 1 as server-rendered HTML … </div>
  <ol class="visually-hidden"> … the four steps … </ol>
  <button class="intro-pause" aria-pressed="false">Pausar</button>
</figure>
```

- Placed between the headline and the page's main button. On a 390 × 844 phone, header, headline, the 4:5 stage and
  the button all fit on the first screen (`final/png/page.png`). No call to action inside the video: the page's own
  button is directly below it.
- `aspect-ratio` is reserved in CSS: no layout shift when the script starts. The script is deferred and inline; if
  it never runs, the poster stays.
- Starts when half of the stage is visible (`IntersectionObserver`); pauses when it leaves the screen or the tab is
  hidden; after a pause longer than 30 s it restarts from frame 1.
- A visible pause button (content moving longer than 5 s must be pausable, WCAG 2.2.2); tapping the stage also
  pauses. When paused, the rail becomes ten tappable dots to step through the beats at one's own pace, which is
  what a slow reader needs.
- `Save-Data` or `prefers-reduced-data`: no autoplay; poster plus a "Ver cómo funciona" button.

### 8.4 Reduced motion

With `prefers-reduced-motion: reduce` nothing plays and nothing slides or pulses. The visitor sees frame 1 and,
under it, "Ver paso a paso": each tap swaps in the next beat's still with its caption, no transitions. The ten stills
are the frames in `final/png/`. The same stepper is what everyone gets after pressing pause.

### 8.5 Lesson phrases come from real content, nothing is a placeholder

The build never contains typed-in English or lesson labels. `final/content.cjs` (a working prototype of the build
step) reads `final/video.config.json` and generates every string from the product's own files, failing the build
when one is missing:

| On screen | Source |
|---|---|
| "I like Formula 1.", "I watch the races on Sundays.", "I watch with my family.", their Spanish and the reading guides | `content/lessons/formula1-1.json` phrases p1, p4, p5, slots filled with `when = on Sundays`, `who = with my family` by the same rule as `fill()` in `tools/validate_content.py`. p2 and p3 are skipped because they need a team or driver name |
| "La Fórmula 1 y yo" | `title_es` of the same lesson |
| Topic chips | `content/catalogue.json`, by id (`pets`, `formula1`, `cooking`, `soccer`, `music`, `movies-series`, `family`) |
| "Abrir mi clase en ChatGPT", "Se abre ChatGPT con tu clase ya escrita.", "Pega aquí el resumen de ChatGPT" | `index.html` (checked for presence; the real build reads the page's string table once it has one) |
| "NOTA DE CLASE", "Frases bien:", "Frases por repasar:", "Comentario:" | `content/handoff.json`, `templates.beginner` |
| "Entendí algo sin traducirlo"; bow tie, microphone, bulb | `assets/avatars/manifest.json`: milestone `no_translation`; items `neck-bowtie` (1 lesson), `held-microphone` (first ChatGPT note), `head-idea` (that milestone). Three different slots, so the animal only gains |

UI words that are not content ("Cuéntame de ti", "Así se lee", "Lento", "Normal", "Dilo tú", "Ya puedes decir", "Tu
semana", "Nada / Algo / Mucho", "Me pasó") come from the page's strings once the real build has them; the CI check
below fails if the page renames one. Changing the example topic (for example to cats when `pets-1` is written) is a
change to `video.config.json`, not to the animation.

### 8.6 Staying right when the page changes

- **Look:** the animation declares no colours or fonts of its own. It uses the page's tokens (`--paper`, `--sheet`,
  `--ink`, `--accent`, `--marker`, `--green`, plus one new `--elsewhere`). The sketches use direction A of
  `design/system` only because it was at hand; directions B and C swap in for free.
- **Cards are schematic replicas**, never screenshots, so moving a button on the real page does not make the video
  wrong. When the rebuild has real components (phrase card, chip, button), the animation imports them.
- **CI:** one job regenerates `content.js`, fails on a missing string, lesson phrase, catalogue id or manifest item,
  renders the ten beats in both layouts plus one at 130 % text size, and re-exports the two MP4 files.
- **Needs a person:** if the flow itself changes (the plugin removes copy and paste, the log stops being two taps,
  the milestone list is renamed per the content plan's eight ids), the affected beat is redrawn. Each beat is
  independent, two to three hours.

### 8.7 Effort and order

About four developer days: timeline engine, stage, both layouts and controls (1); the ten beats (1.5); reduced motion,
stepper, visibility handling, Save-Data (0.5); content step, CI check, capture and export (0.5); tuning on one cheap
Android phone, one iPhone and desktop (0.5).

Before any animation work, show the ten portrait stills (`final/png/p-*.png`) on a phone to the two first users,
without explanation, and ask two questions: "¿Qué es esta página?" and "¿Dónde está el profe y qué necesitas para
hablar con él?". If either cannot answer the second, step 3 is redrawn first.

## 9. Left out on purpose

| Left out | Why |
|---|---|
| People, faces, hands, a phone frame inside the phone | Brief; an animal suits both first users; a phone frame wastes a fifth of the width |
| Sign-in | The page starts without an account; a login screen would suggest a barrier |
| The ChatGPT micro-steps (send the text, tap voice, say "hola profe") | The page explains them next to the button. "Hola, profe" appears as the first bubble, which is enough |
| Other lesson steps, levels, checkpoints, the twelve-session path | One phrase card shows the shape of a class |
| Team or driver names, any result, any brand mark | Brief. p2 and p3 are not used |
| Streaks, points, levels, pronunciation scores, confetti | The product refuses them. Day circles are drawn with gaps |
| A time promise ("en 3 semanas…") | "Semana 3" labels the log; the moment shown is the smallest real one, two words, and the caption says "un día" |
| The big moment (laughing at a joke in a series) | It takes years; showing it would be dishonest |
| A call to action inside the video | The page's button sits right under the stage |
| Audio and anything that needs it | Brief. Sound is drawn as bars and rings |

## 10. Main risks

1. **Step 3 must be understood silently** by a viewer who may not know what ChatGPT is: another app, his own account,
   a voice that teaches, a note that comes back. It is 12.5 s of the 35 and has the most words. Test with the stills
   first (section 8.7).
2. **The tutor shown must match the real tutor.** The conversation follows the hand-off template, but the content
   plan's test 1 (does ChatGPT's voice obey the script on a real phone?) has not been run. Build after that test.
3. **The moment must read.** Blurred words reading as "speech I do not understand" is more universal than A's
   squiggles, and the caption "Y un día, sin buscarlo…" sets it up, but it is the second thing to check on the stills.
4. **35 s is long for the top of a page.** The poster carries the essentials for the many who watch five seconds; the
   rest is for those who stay.

## Details the owner should confirm

1. **Naming ChatGPT in words.** The video says "tu propio ChatGPT", "profe de IA" and "Necesitas una cuenta de
   ChatGPT", with no logo and no imitation of its screens. Default: keep, after a look at OpenAI's current brand
   guidelines; if not, three strings change to "tu propia cuenta de inteligencia artificial".
2. **A free ChatGPT account and the voice class.** On your phone, check that a free account can open the voice class.
   If yes, the panel tag becomes "Con tu cuenta (sirve la gratuita)". Default: the tag stays "Con tu propia cuenta".
3. **The example topic.** Formula 1 is used because its lesson exists and its first phrase needs no brand name.
   Default: switch to cats (`pets-1`) as soon as that lesson is written and reviewed, since both first users like
   cats; it is a one-line change.
4. **The last line depends on the working name.** "¡Ya entendí!" is the learner's thought and the site's name. Default:
   if the name changes, keep the line and show the new name under it.
5. **The animal.** It stays small until the last five seconds. Default: keep the orange cat; if the 60-year-old user
   dislikes the animals (content plan, test 4), the badge becomes the learner's initial in a circle and the moment
   keeps the TV and the caption, with no shot redrawn.
