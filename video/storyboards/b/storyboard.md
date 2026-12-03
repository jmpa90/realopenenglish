# Storyboard B: "Tu primera clase, paso a paso"

Angle: show how it works, step by step, as plainly as possible.

Files: `contact-sheet.png` (portrait, all shots), `contact-sheet-landscape.png`, `frames/portrait-*.png`
(390 × 844), `frames/landscape-*.png` (1280 × 720), `production.md`, `self-critique.md`.
Captions and timings live in one place, `frames/shots.js`; this document repeats them.

## 1. The idea

The video is the learner's first session as five numbered steps, each shown as the one piece of screen they
will actually touch, with a counter that always says which step of five they are on. It opens and closes on the
same list of five steps, so the first frame is already the whole explanation and the last frame is the first
frame with five ticks.

## 2. Audience and outcome

Spanish-speaking adult beginners in Chile, on a phone, sound off. The two first users are the test: a young
adult woman and a man of about 60 who may not know what ChatGPT is.

By the end they should **understand**:

1. I say what I like, in Spanish, and the class is about that.
2. I hear a phrase slowly, I read how it sounds written the Spanish way, and I say it aloud.
3. If I want, the class continues by voice with a teacher inside my own ChatGPT, who talks to me in Spanish and
   gives me a summary to bring back.
4. Each day I note my contact with English, in two taps.
5. I keep the moments when I understood something, and my animal keeps a memento of each.

And **feel**: "this is short, it is in my language, nobody is grading me, and I know what happens after I press
the button." The feeling aimed for is calm confidence, not excitement. Nothing in the video moves fast.

## 3. Rules that every shot follows

- **One component per shot, drawn large.** Never a whole screen and never a phone inside the phone.
- **One caption per shot**, in the same place for the whole video, two lines at most, 4 to 9 words, shown for
  the whole shot. It appears at once (150 ms fade); no letter-by-letter typing.
- **Reading rate at most 12 characters per second** on every step shot (measured: 8.3 to 12.0). Subtitling
  practice for adults allows about 15 to 17; this is slower on purpose.
- **The counter never disappears**: "Paso 3 de 5" above the caption and the rail of five dots.
- **Sound is drawn**: moving bars next to whoever is speaking, a pulsing ring around the microphone.
- **Two places, two colours.** Cream is the site. Navy is "another app" (the learner's ChatGPT). Going there
  moves the picture left; coming back moves it right. The round trip is explained by direction, not by text.
- **The learner is the orange cat** from the project's own avatar set. No drawn or photographed person appears.
- English on screen is only the real lesson phrases, from `content/lessons/formula1-1.json` (p1, p4, p5): no team,
  no driver, no result.

## 4. Shot list (36.0 s)

Portrait is a 4:5 stage (the frame between headline and button in the 390 × 844 sketches). Landscape is 16:9:
left column 35% with the brand, the five steps as a list and the caption; right 65% with the same scene at
about twice the size. Captions, timings and motion are identical in both. The "Landscape" column lists only
what differs beyond that rule.

| # | Time (s) | On screen (portrait) | Landscape | Caption (label above it) | Transition out |
|---|---|---|---|---|---|
| 0 | 0.0–2.0 | Poster. Cat avatar, title "Tu primera clase, paso a paso", the five steps as five numbered rows. Still. | The five rows are the left column; the right shows the cat large with the title. | **Así funciona, en cinco pasos.** (Gratis · En español · A tu ritmo) | Row 1 grows into the card of shot 1; rail dot 1 lights. 400 ms. |
| 1 | 2.0–6.0 | Card "Cuéntame de ti": "Hola, Ale. ¿Qué te gusta?", eight chips (Gatos, Fórmula 1, Cocina, Fútbol, Mi trabajo, Música, Series, otra cosa…). A tap ring lands on one chip, it fills, and "Tu clase de hoy: La Fórmula 1 y yo" slides up. | Same. | **Cuentas qué te gusta, en español.** (Paso 1 de 5) | Push left. 350 ms. |
| 2a | 6.0–10.0 | Phrase card: small Spanish meaning, large "I like Formula 1.", yellow box "Así suena: ai laik FOR-miu-la uan". Button "Lento" is on and its bars move; the syllables of the guide light up one at a time in step with the bars. | Same. | **Escuchas la frase lento y lees cómo suena.** (Paso 2 de 5) | Card stays; the two buttons cross-fade into the microphone. 250 ms. |
| 2b | 10.0–13.0 | Same card. Round microphone with pulsing rings, "Ahora dilo tú", bars move, then the green line "Escuché: I like Formula 1" with a tick. | Same. | **La dices en voz alta, a tu ritmo.** (Paso 2 de 5) | Push left. |
| 3a | 13.0–16.5 | Card "Ya puedes decir": three phrases tick one by one. Line "¿Seguimos hablando? Tu profe te espera." The button with its real label, "Abrir mi clase en ChatGPT"; the tap ring lands on it. A navy edge is already visible at the right. | Same. | **Si quieres, sigues la clase en tu ChatGPT.** (Paso 3 de 5) | Slow push, 500 ms: the cream card leaves to the left, the navy panel takes the stage. A cream sliver stays at the left edge. |
| 3b | 16.5–19.5 | Navy panel, tag "En tu ChatGPT · por voz". Yellow bubble from the cat: "Hola, profe" with moving bars. White bubble from a blue circle with sound bars, labelled "Tu profe": "Hola, Ale. Hoy vemos tu clase: la Fórmula 1 y tú." | Same. | **Tu profe te saluda, en español.** (Paso 3 de 5) | Bubbles scroll up, as in a conversation. No cut. |
| 3c | 19.5–23.0 | Same panel, counter "Frase 1 2 3". Tutor: "Se dice: I like Formula 1. Ahora tú." Learner: "I like Formula 1." Tutor: tick, "¡Muy bien!". The counter moves to 2. | Same. | **Te enseña las frases una por una, por voz.** (Paso 3 de 5) | Navy panel slides half out to the right; the site card comes back from the left. 500 ms. |
| 3d | 23.0–26.5 | Split: site card "Tu registro" on the left with a dashed box "Pega aquí tu resumen"; navy panel on the right. A paper card "Nota de clase: Frases bien 1, 2 · Por repasar 3 · «Muy buen comienzo.»" travels right to left along an arrow marked "copias y pegas" and lands in the box. The green line appears: "Clase con profe. Tu profe te entendió 2 de 3 frases." | Same. | **Te deja un resumen y lo traes de vuelta.** (Paso 3 de 5) | The note shrinks into the log; the card dissolves into "Tu semana" (same place, so no push). 300 ms. |
| 4 | 26.5–30.0 | Card "Tu semana": seven circles L M M J V S D, two already green. "¿Qué escuchaste hoy?" four tiles (Canción, Video, Juego, Charla): tap on Canción. "¿Cuánto entendiste?" Nada / Algo / Mucho: tap on Algo. Today's circle fills. | Same. | **Cada día anotas tu contacto con el inglés.** (Paso 4 de 5) | Push left. |
| 5 | 30.0–33.5 | Card "Me pasó · hoy": «Reconocí una palabra en una canción». The cat, large; a vinyl record slides into its paw. Yellow label "Un recuerdo de hoy: Tu disco de vinilo", button state "Guardado". No confetti, no fanfare. | Same. | **Y guardas los momentos en que entendiste.** (Paso 5 de 5) | The card shrinks into row 5 of the list; the five rows tick in turn, 80 ms apart. |
| 6 | 33.5–36.0 | The list of shot 0 with five green ticks; the cat now holds the record. Still for 2 s. The page's real button "Empezar gratis" is directly below the video. | Left column all ticked; right shows the cat with the record. | **Empieza hoy. Es gratis.** (Eso es todo) | Loop, see section 6. |

Step 3 takes 13.5 of the 36 seconds on purpose: it is the part the owner asked for by name, the part no
competitor has, and the part a first-time viewer understands least.

A 31-second cut exists if the jury wants shorter (merge 2a with 2b and 3b with 3c, trim 4 and 5 to 3 s). I do
not recommend it: it pushes the reading rate of step 3 above 14 characters per second, which is exactly where
the older viewer needs the most time.

## 5. First frame (poster)

Shot 0, unchanged: the cat, the title and the five steps as a numbered list, with "Así funciona, en cinco
pasos." underneath. It is chosen so that someone who never sees anything move still gets the whole message:
five steps, in this order, free, in Spanish. It is real text on the page, not a picture of text, so it is there
before any script runs, a screen reader reads it as an ordered list, and it scales with the user's font size.

## 6. How it loops

Shot 6 is shot 0 plus five ticks and one record. To loop, the ticks fade back into the numbers and the record
leaves the paw (400 ms); the result is pixel-identical to the poster, and the next pass starts. There is no
cut, no fade to black and no jump. The list is therefore on screen for 4.5 s in a row at every loop point
(2.5 s ticked, 2.0 s unticked), which is when a viewer can read all five rows.

## 7. How "your own AI tutor" is shown, and why

**Decision: name ChatGPT in plain words, draw everything else ourselves.**

- The word "ChatGPT" appears as text in three places only: the caption of shot 3a, the button label (which is
  the page's real label) and the tag "En tu ChatGPT" on the navy panel.
- No OpenAI logo, no knot or orb shape, no ChatGPT colours, fonts, layout, icons or screenshots. The
  conversation is two speech bubbles in the site's own palette on a navy panel that no real app looks like.
- The tutor is a blue circle with sound bars, labelled "Tu profe". It is not a person, not a robot and not a
  mascot: it is a voice, which is what the learner will actually meet.
- "tu" is on screen every time ("tu ChatGPT", "tu profe"): the account is the learner's, not ours.
- "Si quieres" opens the step: the site lesson is complete without it (content plan, section 6), and the video
  must not make the tutor look like a requirement.

Why this and not something vaguer such as "tu asistente de IA": the learner will press a button that says
ChatGPT and land in an app that says ChatGPT. A video that hides the name is less honest and makes the hand-off
a surprise; a video that shows the logo or mimics the interface claims a relationship the site does not have.
Naming a product in a sentence to say what ours works with is the honest minimum. The owner should still read
OpenAI's current brand guidelines before publishing; if naming it turns out to be a problem, only three strings
change.

What the video does not claim: that the tutor is free, that it is part of the site, that it grades the learner
or that it always behaves like this. The summary line says "te entendió 2 de 3", not a score.

## 8. Deliberately left out

| Left out | Why |
|---|---|
| A second learner, or one scene per first user | Two protagonists in 36 s read as two products. The chips in shot 1 carry the variety (cats, cooking, job). |
| The other lesson steps (Fíjate, Practica, Conversa, Recuerda) | They are more of step 2. The viewer needs the shape of a class, not its table of contents. |
| The twelve-session path, checkpoints, the three entry doors | A first session does not touch them. |
| Sign-in | The page offers "Probar sin cuenta"; a login screen in the video would suggest a barrier that is not there. |
| The mechanics of the hand-off (sending the text, pressing the voice button, saying "hola profe") | Three extra micro-steps inside step 3 would bury it. The page explains them at the moment they are needed. "Copias y pegas" stays, because hiding the manual part would be dishonest. |
| Team names, driver names, any race result, any real person | Constraint, and static content cannot know results. |
| Any promise of outcome ("habla inglés en 3 meses") | The content plan refuses it; the video shows what you do, not what you will become. |
| The owner's sitcom story (the north star) | It is the reason the site exists, but it is a story about year twenty, not about session one. Step 5 points at it. |
| Streaks, points, levels, confetti | The product refuses them; the video must not suggest them. |
| Choosing and dressing the animal | The cat is simply there as "you". Whether the animals suit the older learner is still an open test (content plan, test 7). |
| Music, voice-over, any audio track | Constraint. Nothing in the video depends on it. |

## 9. Wording I changed from the plan, for the owner to confirm

The owner asked for neutral Spanish with no slang. Three strings in the product plan would break that on the
landing page, so the sketch uses neutral versions. If the product keeps its wording, the video must match it.

| In the plan | In the video | Reason |
|---|---|---|
| nada / algo / **harto** | Nada / Algo / **Mucho** | "Harto" is Chilean colloquial. |
| "**Pillé** una palabra mía en una canción" | "**Reconocí** una palabra en una canción" | "Pillé" is colloquial. |
| "**Nota** de clase" in the caption | "un **resumen**" in the caption; the card keeps its real title | In Chile "nota" is first of all a school grade, and the product's promise is that nobody grades you. |

Other things the video depends on that are not live today: the daily log, the moments and the avatar are not in
`index.html` yet. The video should not go live before steps 4 and 5 exist, or it ships as a three-step cut.
