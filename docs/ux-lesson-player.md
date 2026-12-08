# The lesson player, made obvious for two real learners (5 Dec 2026)

The owner's decision of 5 Dec 2026: UX comes first, content work waits. This is the pass over every step of a class
(`js/player.js`, `js/player-end.js`, `js/app/notice.js`, `js/app/hear.js` and their CSS in `index.html`), judged as
the two people who actually use the site:

- **Learner A**: a younger woman, iPhone, opens the link from WhatsApp, a little English. Her real feedback:
  she got stuck on the speak step, could not tell the slow audio from the normal one, and the audio was too quiet.
- **Learner B**: an older man, iPhone, opens the link from WhatsApp, no English at all.

## How it was measured

Classes 1 and 2 and the week-1 checkpoint ("Yo en un minuto", class 6; classes 3 to 5 played on the way) were played
on the live site, first as B, then as A, in Playwright's WebKit as an iPhone 13 (390×664 visible, the WhatsApp in-app
browser's user agent, `es-CL`). The after walks also ran with the site's service worker blocked (in WebKit a
worker sends requests past Playwright's routes), a canary request that the abort of `/api/interest` must stop before
anything is typed, and a hard stop if any request there got an answer: none did. B is "Hernán" ("me gusta el fútbol,
soy del Colo, y mis nietos"; three phrases a class, he ends with «Terminar aquí»); A is "Camila" ("me encantan los
gatos, tengo una gata que se llama Luna, y cocinar"; she takes the two extra phrases). The walk script photographs
every step as it arrives and after each tap that changes it, and measures what the learner sees before any scroll:
the page height in screens, whether the main button is on the screen, the words of instruction (everything that is
not a phrase, an option or a button), controls under 48 px, text under 16 px, and taps (each "listen" tap counted).

- **Before**: the live site at `cee7a8c` (the player as of `dd69367`), 5 Dec 2026 20:04 UTC.
- **After**: the live site at `4adba64`, 5 Dec 2026 21:50 UTC (B) and 21:52 UTC (A), with `b14dc97`, `44ac27f` and `7b1d5c8`
  deployed (CI run 47569930391: all six browser walks and the tests green, deployed 21:48 UTC).

## Learner A's three complaints

- **Stuck on the speak step**: «Ya la dije» was found only after scrolling past four listen buttons, and inside
  WhatsApp the step said the microphone needed Safari. Now the step's one way on is in the bar on the first
  screen, with what to do written over it, and nothing listens unless asked.
- **Could not tell slow from normal**: one long button played both. Now there is one button a speed, a phrase plays
  by itself slow and then normal, and the button of the speed that plays is the one outlined. The slow files
  themselves are clearly slower from the audio agent's k2 render on (at least 1.7 times the normal length).
- **Too quiet**: the loudness is the audio agent's (k3 and k4 are rendered at -16 LUFS; the page plays k2 until it
  moves). The player asks once, under the buttons, whether it can be heard, and keeps "¿No se oye?" there.

## Results

| Learner | Class | Steps | Taps | of them, listen or reveal taps | Words of instruction | Steps taller than the phone | Screens with the way on off the screen | Controls under 48 px |
|---|---|---|---|---|---|---|---|---|
| B (Hernán) | class 1 | 12 | 27 → **25** | 3 → 1 | 305 → **253** | 12 → 3 | 1 → 0 | 5 → 0 |
| B (Hernán) | class 2 | 18 | 33 → **30** | 5 → 2 | 391 → **347** | 15 → 5 | 3 → 0 | 6 → 0 |
| B (Hernán) | week 1 review (class 6) | 32 | 58 → **58** | 12 → 12 | 556 → **435** | 7 → 1 | 2 → 0 | 17 → 0 |
| B (Hernán) | **all six classes of week 1** | 118 | 229 → **214** | 38 → 24 | 2589 → **2152** | 77 → 19 | 14 → 0 | 49 → 0 |
| A (Camila) | class 1 | 18 | 38 → **33** | 5 → 0 | 446 → **343** | 17 → 5 | 1 → 0 | 8 → 0 |
| A (Camila) | class 2 | 23 | 51 → **46** | 7 → 2 | 505 → **434** | 20 → 5 | 2 → 0 | 12 → 0 |
| A (Camila) | week 1 review (class 6) | 32 | 58 → **58** | 12 → 12 | 564 → **443** | 7 → 1 | 2 → 0 | 17 → 0 |
| A (Camila) | **all six classes of week 1** | 140 | 301 → **275** | 47 → 22 | 3004 → **2503** | 99 → 28 | 15 → 0 | 67 → 0 |

Over the six classes of week 1: taps 229 → 214 for B and 301 → 275 for A (most of the cut is listening: a phrase
plays by itself, 38 → 24 and 47 → 22 listen taps), words of instruction 17 % fewer for both, the way on off the
screen 14 → 0 and 15 → 0, controls under 48 px 49 → 0 and 67 → 0.

"Taller than the phone": the steps whose first screen does not hold the whole step. Since the action bar is sticky,
every step's way on is on the first screen whatever its height; what is left below the fold is secondary (the new
words of a phrase, the longer reason of «Fíjate»). The week's review was then left at 32 screens; the second round
below shortened it.

## Second round (the coordinator's decisions, 5 Dec 2026)

- **Tu minuto for an older beginner** (course plan, decision 12): at most six of the week's phrases, spaced across its
  classes (one a class first, the learner's own words first): three said from memory, three heard with the Spanish
  hidden, two questions (those its six phrases answer first), then the six in a row, and the same close
  ("¡Clase terminada!", what was understood, the keepsake, next week's name). `minuteSet` and `minuteQuestions` in
  `js/logic.js` choose them; the class keeps the six it played (`refs`), so its end screen, the spoken class and
  "Mi avance" speak of the same six. The checkpoint files keep their twelve.

  | Tu minuto of week 1 | Steps | Taps | Words of instruction |
  |---|---|---|---|
  | B (Hernán) | 32 → **14** | 58 → **19** | 556 → **205** |
  | A (Camila) | 32 → **14** | 58 → **19** | 564 → **213** |

  About three and a half minutes at a calm pace (three recalls, three phrases heard, two questions, the six in a
  row), against about ten.
- **«Lento» shows a snail** (the turtle read as a car); «Normal» keeps the speaker.
- **The smallest iPhone (SE, 375×667).** Both learners' whole week walked at that size: on every step the phrase,
  its two speed buttons, the sound question, the answer to give and its help, the cue to recall and what was told
  are above the bar when the step opens. To get there: "Así suena:" sits on the line of the respelling, "¿No se
  oye?" moved beside the step's name (a 48 px target that adds no height), the say line is one line ("Dila en voz
  alta, como te salga."), the capitals note of the first phrase went (a note on how a word is said, decision 11),
  the end of a class has no wordmark and a smaller drawing on a short screen, and a bar whose button is still off
  (an answer to choose first) waits after the answers instead of covering them (a long list, as the other teams
  of class 4, would hide «Otro» under it). Tu minuto's six, with their Spanish, fit one screen. What can still go
  under the bar is a list that goes on (the new words of a phrase, the end of a class): it scrolls up above it.
- **Large text** ("Muy grande" and 149 %): a step is two or three screens tall, so the bar keeps only its buttons
  (its words go back into the page past a quarter of the screen; 17 % at 375×667) and the fade above the bar
  lets a tap through to what shows under it. Nothing is out of reach: a scroll brings it above the bar.
- **A short screen** (Display Zoom inside a browser's bars, 320×449, at the phone's own size) takes the large-text
  order too: under 37rem high where the step is under 20rem wide, and under 35rem high where it is under 21.5rem (an
  SE inside WhatsApp's bars, 375×548; `index.html`, the container queries of `#screen`). Large text and a short
  screen are two rules with the same lines, so a phone that cannot read the height (written with `calc()` and `svh`)
  keeps large text's order. Under 29rem the step and its bar have less air, and «Recuerda», the quiz and the words in
  order are closer; under 24rem (with «Muy grande» in those bars, or with page zoom) the step's name is for VoiceOver
  only, and «Conversa» puts what to answer and «Ver mi frase en inglés» right under the question, with the question's
  Spanish under the help: B, with no English, has the question said aloud, and what he must do is say his phrase
  (tester round 4, M2 and its follow-ups). The English «Ver y escuchar» shows comes into sight over the bar when it
  is not, unless the learner touched the page since the tap.
- **The spoken class waits on home** once the learner's last two answers to its offer were "Hoy prefiero seguir
  solo aquí": answers, not classes (`tutorAlone`; a class it was not offered after no longer brings it back).

## «Arma la conversación» (7 Dec 2026)

The owner asked for more interactive classes; of the three prototypes (`preview/interactions/`), this is the first
one in the real classes. Tomás, a friend, writes to the learner with voice notes, and the learner answers each one
by tapping the right one of two of their own phrases, which then plays. The chat grows line by line, and at the end
the whole conversation can be heard in two voices. A wrong answer only steps back: it is struck out, the line over
the answers says «Esa no le responde. Prueba la otra.», and nothing sounds.

What to do is said as a tap, since 8 Dec 2026 (B's tester, B-10: «Contéstale con tus frases» read like «Conversa»,
where the learner speaks): «Tomás, tu amigo, te manda audios. Contéstale: toca una de tus frases.» at the top, and
«¿Qué le contestas? Toca la que le responde.» over the answers; on a very short screen the question's Spanish takes
the place of «¿Qué le contestas?» and «Toca la que le responde.» stays, smaller (at 213×379 with «Muy grande» the
question's Spanish then starts 1 px from the top of the screen, where it was 30 px above it in a longer line). A
voice note that has not begun 2.5 s after it is asked for, or has not ended after its own length (2.5 s and 0.6 s a
word), is stopped, and the chat goes on in writing with «Los audios no se escuchan, pero la conversación sigue: lee
cada mensaje y elige tu respuesta.» at the top (logic tester, L-6: with the recordings stalled and the phone's voice
silent, as inside WhatsApp, the chat stood still 48 to 104 s with nothing to tap, under «Puedes seguir igual»). With
«El español de cada frase: lo veo con un toque» the lines and the answers have no Spanish until «Ver en español»,
under the chat, as in every step, and a very short screen shows the question in English (A's tester, A-21).

**Nothing is written for it.** The prototype's chats were written by hand; these are built from the lesson
(`js/chat.js`, `YEChat.plan`):

- **The questions** are those of the core's «Conversa» (two or three, in the lesson's order), and the answers are
  the learner's own phrases with their own answers to the class's questions. A question whose answer uses a skipped
  name is left out, as its «Conversa» is.
- **Every line is a recording in its voice**: Tomás's questions in the lessons' second voice (`am_michael`), the
  learner's answers in the first. The second voice used to be rendered only for «Escucha a alguien», so the render
  now voices every question in it too (`tools/audio/sentences.js`: 1,656 more sentences, no new English). An answer
  the class has still to ask counts as each of its options. A name the learner types has no recording, so a class
  with one keeps its «Practica» (as does a class whose answer turns out to be one the learner wrote with «Otro»).
  Nothing in the step plays in the phone's voice.
- **The wrong option** is the answer to another question of the conversation (the next one first) that does not
  answer this one too. That rules out an answer inside the right one or containing it («I like history.» and «I like
  history a lot.»), a yes or no to a yes-or-no question («Yes, I do.» to «Do you read everything?»), and a line with
  every word the question's answer needs (its keywords; "can't" counts as "can"). With no such option the class keeps
  its «Practica». Since the testers of 8 Dec 2026 (content tester C-2, C-3), also never a line that fits any question
  («Sorry? Slowly, please.», «Can you repeat that, please?»), nor one that answers the question in its words or its
  frame: every word a do/does/did question asks about («I like to cook for my family.» to «Do you like to cook?»), a
  line on what the learner did to «What did you do last week?» («I cleaned the data.»), another «I didn't…» where the
  answer is «I didn't…» («I didn't have time.» to «Did you finish the report?»), a line on the week to «How was your
  week?» («I was busy last week.»). The plan is made as the class starts, before the class asks its questions; when
  the step opens each wrong option is checked again with the learner's answers (`YEChat.check`): kept while it holds,
  else the next one, else the «Practica» comes back. Over every lesson of sessions 1 to 28, both paces and both
  persons, 442 of 492 classes keep the step; it leaves data science 8, 9, 10 and 15, programming 9, 10 and 15, office
  10, travel 10, cooking 13 and 15, daily life 9, 13 and 15, and reading 15.
- **The friend** is always Tomás («tu amigo»), because the second voice is a man's. His portrait is an Open Peeps bust
  (CC0) from the prototypes' people (`assets/people/amigo.svg`), and he is no one real.

**Where it goes, and why.** The step comes right after the core's «Conversa», and it replaces one «Practica» of the
core where the learner taps an option (a choose-the-phrase first, then a choose-the-meaning, then a missing word), on
a phrase that answers one of its questions. So a class has the same number of steps: three «Practica» instead of four
for B's classes. «Conversa» is where each answer is said aloud, one at a time. Right after it, the same questions come
back as one conversation, now to be understood by ear (Tomás's voice notes), with the answers recognised among the
learner's own. Speaking keeps all its steps, and of the four «Practica» the one that goes is a tap among options,
which is what the conversation asks for. It is one step for one, not an extra step, because B's class must not grow:
he takes about six minutes a class. «Escuchar la conversación» at the end is optional. «Continuar» stays the
one button in the bar.

**Taps and time in a class** (each answer right the first time; the reading and choosing time is assumed: 3 s for each
of A's answers, 6 s for each of B's, 4 s and 8 s for a «Practica»; the voices are the live files of their classes,
measured):

| | The «Practica» it replaces | «Arma la conversación» | Difference in a class of about six minutes |
|---|---|---|---|
| A (weeks 3 and 4, six classes, two questions each) | 2 taps, about 5 s | 3 taps, about 14.5 s | +1 tap, about +9 s |
| B (weeks 2 to 4, eight classes, two or three questions) | 2 taps, about 9.5 s | 3 or 4 taps, about 21.5 s (31 s with three) | +1 tap (+2 with three questions), about +12 s (+22 s) |
| «Escuchar la conversación», if tapped | | +1 tap, 6 to 12 s | |

B's class 9, for example: 34 taps before, 36 after (37 with the whole conversation heard).

**Who gets it** (A's and B's saved states; the classes the page offers them next, and every topic they could pick;
the live audio index after the render, 7 Dec 2026):

| Learner | Default path | Any of their topics | Without it, and why |
|---|---|---|---|
| A, weeks 3 and 4 | 6 of 8 classes | 23 of 30 | a yes-and-no pair (programming 13), a name typed (daily life 16; pets 17 asks about her cat by name) |
| A, digital marketing (classes 1 to 3, generated) | | 3 of 3 | |
| B, from day 1 (reading 2 to 11) | 8 of 9 | 10 of 11 | the friend B names (reading 5) |
| B, from day 12 (reading 9 to 19, daily life) | 8 of 10 | 8 of 10 | a yes-and-no pair (reading 13), a name typed (daily life 16) |
| B, war history («Lo mío», classes 1 to 3) | | 2 of 3 | «I like history.» inside «I like history a lot.» (class 1) |

**It holds what was validated.** On every size of A and B (390×664, 390×844, 375×548, 375×667, 320×568, 320×449,
250×445, 213×379), at Normal and «Muy grande»:

- the two answers are whole on the screen with no bar over them, and so is what to do (213×379 with «Muy grande»
  apart: see the end of this section);
- at the end, «Armaste una conversación en inglés.» and «Escuchar la conversación» are over the bar, with «Continuar»
  in it;
- the newest line comes into sight as it arrives.

There is no bar during the answers: the bar appears only at the end. On a very short screen (under 24rem high:
320×449, 250×445 and 213×379 with «Muy grande», 213×379 at Normal), the chat may have gone up by the time the
answers come, so the question's Spanish takes the place of «¿Qué le contestas?» over them («¿Cuándo tuviste tiempo
para leer?»). With large text a
line takes the chat's whole width, with its listen button beside the English and the Spanish under both, so no word
is cut. At 320×449 with «Muy grande», Tomás's question, what to do and both answers then share the screen.

**Accessibility:**
- **VoiceOver.** Each line says who speaks («Tomás:», «Tú:»). When the answers come, the focus goes to what to do,
  which says the question with it. After a wrong answer the focus is on the other answer; after the right one, on the
  line it put in the chat, never back on the step's name (tester army, X-5). At the end it is on «Continuar». What a
  tap did is said in the live line, as in every step.
- **Reduced motion.** Nothing moves: no line rises, the dots do not bounce, and the page jumps instead of scrolling.
- **Sound.** No sound effect or haptic is added: an answer, right or wrong, makes none, as in «Practica». «Continuar»
  has the step's sound as everywhere, and «Sonidos» works as before.

**An old saved class resumes.** What the class keeps on the phone (`ye-lesson`) now says whether it has the
conversation and which one (`chat`). A class kept by the page before the step existed has nothing there, so it is
rebuilt with the steps it had, and it resumes on the same step: walk section 61 resumes one saved by `d4bc07f` at
«Practica · 2 de 4». A class kept with the step resumes on it, with the same conversation.

**Tests:**
- `tests/chat.test.js`: the plan from the lessons' data, against the render's own list of recordings. It checks every
  question in the second voice, typed names, skipped names, an option missing its file, the wrong option, the
  «Practica» it replaces, and two or three questions.
- `tests/live/sections/61-arma-conversacion.js`: B's class 2 at 390×664, 375×548 and 320×449, at the phone's own size
  and with «Muy grande», as listed above, plus the old saved class and reduced motion.
- `tests/live/sections/64-names-and-voices.js`: the step says to tap, and with its recordings stalled and the phone's
  voice silent it goes on, one line at a time (the whole chat in under 20 s), never under «Puedes seguir igual».

**Left as they are:**
- At 213×379 with «Muy grande» (Display Zoom and a page zoom of 150 %), the first line of the question's Spanish over
  the answers can start about 25 px above the screen when both answers are long. The answers themselves are whole, at
  that size and at every other. After a wrong answer, a very short screen shows «Esa no le responde. Prueba la otra.»
  over the one answer left (the question for VoiceOver only), and the answer struck out keeps its English only, so
  both fit there; with the question added, they started up to 85 px off the screen.
- The learner's answers are in the first voice, a woman's, also for B. The render has no man's voice for them yet.
- The wrong option is chosen by its words and a few frames, not by its meaning. A line that asks to repeat («Sorry?
  Slowly, please.», week 3) is never the wrong option, but it stays a right answer where the lesson has it as one.

## What changed, step by step

Screenshots (iPhone 13, what the learner sees before any scroll) are in `docs/ux-lesson-player/`, `before-*` and
`after-*` of the same step.

| Step | Before | After | Screenshots |
|---|---|---|---|
| **Every step** | The way on was often under the fold: «Continuar» after the last tap of every class (12 of 12 walked), "Todavía no" of «¿Te pasó?» (8 of 8), «Continuar» after choosing an answer (5 of 16), «Me acordé» (4 of 45). The wordmark and the footer links (Temas, Blog…) took room and offered ways out mid-class; a disabled back arrow looked broken | One **action bar** at the bottom of the screen in every step: what to do now (one line), the button that does it, and what the last tap did. Same place, same look, every step. No wordmark or footer during a class; the back arrow is hidden on the first step | [before](ux-lesson-player/before-end.png) · [after](ux-lesson-player/after-end.png) |
| **Escucha y repite** (the speak step) | 2.0 to 2.9 screens tall. Four listen buttons: a long yellow "Escuchar: lento y después normal" (two lines) and «Lento», «Normal», «Así se lee» half hidden under the sticky «Ya la dije». Nothing said which speed was playing. "Ahora dila tú en voz alta…" sat under the fold, so «Ya la dije» was seen before the instruction; inside WhatsApp: "Para usar el micrófono, abre esta página en Safari… Copiar el enlace", which reads as "you need the microphone" and would lose a guest's progress | Two yellow buttons of the same size, **«Lento» and «Normal»**, on the first screen. A phrase opened from a tap **plays by itself, slow, a pause, then normal**, and the button of the speed that plays is the one outlined: the two speeds are told apart by sight as well as by ear. The bar says "Ahora dila en voz alta, como te salga." over «Ya la dije»; the first time it names the button, and when nothing has played yet (the first phrase of all) it says to tap «Lento». Nothing about a microphone inside WhatsApp; in Safari a small "Probar con el micrófono" link, never in the bar. «Así se lee» and the notes on the "j" and "z" of the blue line wait for week 5 (decision 11) | [before](ux-lesson-player/before-phrase-first.png) · [after](ux-lesson-player/after-phrase-first.png)<br>[before](ux-lesson-player/before-phrase-plays.png) · [after](ux-lesson-player/after-phrase-plays.png) |
| **The sound check** | A yellow card with three options appeared under the fold after the first listen (1 of 1 off the screen), and came back on every phrase until answered | One line right under the two buttons, asked once: **«¿Se oye bien?» Sí / No**. "No" gives the one tip (volume buttons, silent switch) and keeps "¿No se oye?" under the buttons | [before](ux-lesson-player/before-sound.png) · [after](ux-lesson-player/after-sound.png) |
| **Conversa** | The question card, then "Tu respuesta" and "Ver mi frase en inglés" under the fold on every question (36 of 36): B saw an English question and «Ya la dije» with nothing to say | The question with its round listen button (it says itself on arriving), "Respóndela con tu frase:" and the Spanish answer, and **«Ver mi frase en inglés»** (a 48 px button, it shows and says the English slowly), all above the bar | [before](ux-lesson-player/before-talk.png) · [after](ux-lesson-player/after-talk.png) |
| **Practica** (meaning, phrase, gap, order) | "✓ Eso es" and "Esa no es. Prueba con otra." were written under the options, under the sticky «Continuar»; a word of one letter in «Ordena» was 38 px wide | What the tap did is **in the bar**, over «Continuar» (or alone, after a wrong tap); the right option gets a green tick; every word to order is at least 48 px | [before](ux-lesson-player/before-practice.png) · [after](ux-lesson-player/after-practice.png) |
| **Fíjate** | After the tap, its feedback sat at the bottom edge, half under «Continuar» | The scene line goes once answered; "✓ Eso es." or "Aquí va «an»." is in the bar | [before](ux-lesson-player/before-tip.png) · [after](ux-lesson-player/after-tip.png) |
| **Cuéntame de ti / Lo que me contaste** | After choosing, «Continuar» was under the list | «Continuar» (and the one line saying why it is off) in the bar; the two answers of the confirmation in the bar | [before](ux-lesson-player/before-slot.png) · [after](ux-lesson-player/after-slot.png) |
| **¿Te pasó?** | B, who heard nothing, saw a disabled dashed "Sí, la escuché" and had to scroll for "Todavía no" | «Todavía no» and «Sí, la escuché» side by side in the bar; the question in one line | [before](ux-lesson-player/before-hunt.png) · [after](ux-lesson-player/after-hunt.png) |
| **Recuerda / Inténtalo primero** | «Me acordé» off the screen on long phrases; the full instruction repeated on each of twelve recalls | Both answers in the bar; the phrase card has its listen button; after the first recall only "¿Cómo se dice en inglés?" | [before](ux-lesson-player/before-recall.png) · [after](ux-lesson-player/after-recall.png) |
| **¿Seguimos con dos frases más?** | Fine, 31 words | The same buttons in the bar; 19 words | — |
| **Escucha** (the week's review) and **Ahora, todas seguidas** | "Otra vez" and "Más lento" in other words and colours than the phrase step's; twelve phrases recalled, twelve heard, five questions | The same «Lento» and «Normal» as a phrase; the answer in the bar, then the meaning and «Continuar»; after the first, only "¿La entendiste?". Six phrases, two questions (second round) | [before](ux-lesson-player/before-listen.png) · [after](ux-lesson-player/after-listen.png) |
| **Pregúntame tú**, **Escucha a alguien** (weeks 4 and 5 on; not in the walked classes) | | The same bar and the same two speed buttons | — |
| **End of a class** | A 160 px drawing pushed «Continuar» under the fold in every class; the spoken class (ChatGPT) was a screen of its own after every class, though B declined it every time | A smaller drawing on a phone; «Continuar» in the bar; "Sí, probemos" of the hidden-Spanish offer is no longer a second main button; after two «Hoy prefiero seguir solo aquí» in a row the spoken class waits on home, under «Más opciones» (one tap less a class from class 3) | [before](ux-lesson-player/before-end.png) · [after](ux-lesson-player/after-end.png) |

## Accessibility for an older reader

- **Text size.** Nothing in a step is under 16 px; instructions are 18 px (`.lead`), the phrase 36 px, the blue line
  24 px. With large text (149 % as Hernán's phone, 200 % at 320 px) the bar keeps only its buttons when its words
  would take it over a quarter of the screen: the words go back into the page above it (`js/player.js`,
  `afterRender`), so a bar never covers the step.
- **Targets.** Every control of a step is at least 48×48 px (the walk's new section checks it on every screen):
  "¿No se oye?", "Ver mi frase en inglés", "¿No suena? Ver la frase escrita", "¿Por qué?" and a word of one letter
  in «Ordena» were 44 or 38 px.
- **Contrast.** Unchanged palette (every text at least 4.5:1); the sound buttons are both yellow with dark ink.
- **Focus.** A new step still puts the focus on its heading; after a tap the focus moves to «Continuar» when it
  appears (in the bar). `scroll-padding-bottom` keeps a control reached by keyboard above the bar.
- **Reduced motion.** Nothing in the player moves by itself: the button that plays is outlined, and with "reduce
  motion" the outline stays still (the walk checks it). A fade between steps was tried and dropped: a colour in
  the middle of a fade is a colour the contrast rules cannot vouch for.
- **Screen readers.** What a tap did ("Eso es.", "Esa no es. Prueba con otra.", "Entendida sin ver el español.",
  "Hablaron de otra cosa.") is also said through one live line (`#lessonLive`, `role="status"`), because the step
  is drawn again and a new live region is not reliably read. A word of «Toca las palabras en orden» put in its place
  is said too, with the line so far, and the focus stays on a word still to place. English in the line is marked as
  English, and a new screen empties it (tester army, X-1, X-6). What a tap brings in the place of its button («Ver mi
  frase en inglés», «Ver y escuchar», the tip of «¿Se oye bien?» «No», «Ver en español») takes the focus, so it is read
  instead of the step's name (X-5). The question's listen button is named «Escuchar la pregunta», a line's of the chat
  «Escuchar a Tomás» or «Escuchar tu respuesta», any other «Escuchar: » and its phrase (X-8); "No" of the sound check
  is named «No, no se oye».

## Tests

- `tests/live/sections/48-lesson-player.js` (new): Hernán inside WhatsApp and Camila in Safari at 390×664, every
  step of their first class: the bar's buttons on the first screen, every control at least 48 px, nothing about a
  microphone or another browser inside WhatsApp, the first phrase waits for «Lento» and asks about the sound once
  above the bar, a phrase opened from a tap lights «Lento» then «Normal» (slow rate, then normal), a tap on a speed
  stops the sequence, a wrong answer is said in the bar and to the live line, «Conversa» shows the answer and its
  help above the bar, no pronunciation note in week 1, nothing pulses with "reduce motion", and large text keeps
  the bar's buttons on the screen.
- Sections 16, 23, 24, 26 and 43 follow the new words and buttons (the long "lento y después normal" button is
  gone; the sound check has two answers; the in-app hint is gone; "Fíjate"'s feedback is in the bar).
- Second round: section 48 walks Hernán's whole first class again at 375×667 and checks that nothing a step needs is
  under its bar, that with large text the bar is at most a quarter of the screen, and that after two «Hoy prefiero
  seguir solo aquí» and a class without the offer, his next class ends without it and it waits on home; section 21
  checks week 3's Tu minuto (three recalls, three heard, two questions, the six from all four classes of the week).
- `tests/logic.test.js`: `pronAids` (no aid on how a word is said before week 5) and `soundShown` follow one rule;
  `minuteSet` and `minuteQuestions` (six spaced across the week, own words first, the questions its phrases answer);
  `tutorAlone` (answers, not classes).
- `tests/notice.test.js`: the action bar receives "Fíjate"'s feedback.

## Remaining issues

1. **Tu repaso** (the mid-week review, weeks 3 on) keeps its six recalls and four phrases heard; only Tu minuto
   was shortened.
2. **The first phrase of all cannot play by itself**: it opens after the first run's start, which waits for the
   lesson file, and a phone plays sound only right after a tap on the screen. The bar asks for «Lento» instead.
3. **A guest inside WhatsApp stays inside WhatsApp.** Their progress lives in WhatsApp's browser; opening Safari
   starts over. The player no longer suggests it; carrying progress across (an account, a link) is the owner's.
4. **Loudness and speeds are the audio agent's.** The k3 and k4 renders are louder (-16 LUFS) and their slow is at
   least 1.7 times the normal; the page plays `audio/k2/` until `AUDIO_DIR` in `js/app/audio.js` moves. A's "too
   quiet" waits for that move; the page's part is the "¿No se oye?" tip.
5. **Outside the lessons** (another agent's, `docs/ux-two-learners.md`; as seen in the after walk): the spoken-class
   offer after a class still has two equal answers and no main button (`js/app/handoff.js`); home's weekday letters
   are 15 px; the landing is 3.4 screens tall. The topics screen's start button is now in the same bar as a lesson's.
6. **«Fíjate»'s one line** can fall under the bar on a long phrase (the point is marked in the phrase above it; the
   line is one scroll away).
7. **The keyboard.** With the keyboard open on a name question, the bar may sit under it; Enter in the field
   continues (tester round 2). Not measured in emulation.
8. **The microphone in Safari** is still offered in weeks 1 to 4, as a small link that never grades. Whether to
   offer it at all before week 5 (decision 11: no pronunciation pressure) is the owner's.
9. **Emulation is not an iPhone.** Playwright's WebKit on Linux is Safari's engine, not iOS, and there is no real
   WhatsApp: a phrase playing by itself after a tap relies on WebKit's rule that a tap allows sound, checked only
   here. A real iPhone, inside WhatsApp, is the next check.
