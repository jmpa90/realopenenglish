# The conversation with ChatGPT

Written 5 Dec 2026, after the owner's feedback: *the ChatGPT classes are ridiculously short and just repeat what
the site's class already did, so they add no value. ChatGPT should be used as what it is: like a human talking
with you.* This document is the design, the text sent per level, and how it was evaluated. The source of truth
for every word sent is `content/handoff.json`; the builder is `buildHandoff` in `js/logic.js` and its reference
`build_handoff` in `tools/content_check/handoff.py`. It replaces section 6.2, 6.4 and 6.5 of
`docs/content-spec.md`; section 6.1 (what a link can do) and 6.3 (the summary and the two taps) still hold.

## 1. What was wrong

The old text made ChatGPT a second copy of the page: review each phrase, say each new phrase and have it
repeated, then "¿cómo dices…?". The page already does all of that, with the learner's own voice and a slow
model. Five phrases repeated once each is two minutes, and the tutor then had nothing left to do.

## 2. What the session is for

The page can show, play, wait and remember. It cannot **listen and answer**. ChatGPT's voice can: it is a
patient person who asks about your life, reacts to what you said, tells you something, plays a part, slows down
and changes to Spanish when you are lost. So the session is the one place in the week where the learner's
phrases are *used on someone* and something comes back that nobody scripted.

Every session has the same four moves, about 10 to 15 minutes:

1. **A real conversation** about what the learner's phrases say and what they wrote about themselves. The tutor
   asks one thing at a time and reacts to the answer. The learner's phrases come out because the talk reaches
   them, never as a list.
2. **Something to understand**: the tutor tells a few sentences about an *invented* character (and says it is
   invented), at the learner's level, and asks yes/no questions. This is the listening the page cannot give:
   new sentences, made on the spot from words the learner knows.
3. **A scene from life** (the week's role-play): being introduced to someone, a new neighbour, a market stall,
   showing photos of your people, a phone call, ordering in a café, telling the weekend, making a plan.
4. **A warm close**: one or two concrete things the learner did in English, then the summary the site reads.

What it never does, in any stage: make the learner repeat phrases in a row, examine, say "está mal", explain
grammar or pronunciation, score, or state anything about the learner's life that is not in the text (tester
rounds 1 and 2). Sad subjects are never raised by the tutor; if the learner raises one, it is received and
followed, without advice. It stays optional and skippable, and the page still tells a learner with no English
that the sign-up can be done with someone at home or skipped.

### What the research says, and how far it carries

- **Conversation in which meaning is negotiated helps acquisition.** Long's interaction hypothesis; the
  meta-analysis of Mackey and Goo (2007, 28 studies) found interaction helps, more in laboratories than in
  classrooms. This is the reason for move 1.
  [Lyster and Ranta on that evidence](https://resolve.cambridge.org/core/journals/studies-in-second-language-acquisition/article/oral-feedback-in-classroom-sla/4999EE1C8379B2BF026B148EAF373CA1)
- **Tasks with a real outcome** (ordering, arranging a time) rather than display questions: task-based language
  teaching (Ellis, *Task-based Language Learning and Teaching*, 2003; Long, 2015). This is move 3: the scene has
  something to get done, and in the later stages it is played twice with a change, since repeating a task with a
  twist is where fluency shows.
- **Comprehensible input and stories.** Krashen's input hypothesis; Mason and Krashen's story-listening studies
  report vocabulary gains from one hearing of a story. A caution the same literature states: those learners
  had years of English, so it does not show that story listening works for beginners.
  [Study and caution](https://dergipark.org.tr/en/download/article-file/512989). So in weeks 1 to 4 the "story"
  is two to four sentences made of the learner's own words, and comprehension is checked with yes/no questions,
  the questioning that TPRS teachers call circling.
- **Recasts.** Lyster and Ranta (1997) found teachers use recasts most, and that recasts lead to the least
  self-repair, because learners often do not notice them.
  [The study](https://escholarship.mcgill.ca/downloads/6w924g64b). Later meta-analyses (Li, 2010, *Language
  Learning* 60(2); Lyster and Saito, 2010) find all feedback types help, prompts somewhat more in classrooms.
  We use recasts for a different reason: an adult beginner who is corrected stops talking. The recast keeps the
  talk going and lets the right form be heard; what makes the form stick is the site (a phrase the tutor had to
  help with comes back in the next review), and from week 5 the close names one more natural form explicitly.
- **Spanish within reach.** Butzkamm and Caldwell (*The Bilingual Reform*, 2009) argue for the mother tongue as
  the fastest route to meaning, with the "sandwich": English, the same in Spanish, English again. That is the
  rule for anything said outside the learner's words in the early stages.
- **Anxiety.** Horwitz, Horwitz and Cope (1986) describe foreign-language anxiety as fear of being judged while
  speaking. Small recent studies of ChatGPT's voice report learners feel less anxious; a Columbia thesis found
  they *said* so while the measures showed no significant change.
  [Columbia](https://academiccommons.columbia.edu/doi/10.7916/xm8w-px11/download),
  [DOAJ](https://doaj.org/article/795a8beda7374b28a05752a4a3f74774). Nothing was found on beginners over 60.
  So the design does not claim an effect; it removes the known causes (no grade, no "wrong", a "yes" is enough).

This fits the course plan's focus by level: in weeks 1 to 4 the aim is **understanding and daring**, with no
attention to pronunciation; the tutor is told not to speak of it at all.

## 3. The session by level

The stage follows the week. A learner who entered through "Me defiendo" is one stage ahead (`stages.ahead`).

| Stage | Weeks | Minutes | Language | What happens |
|---|---|---|---|---|
| `primeras` | 1–2 | 10 | Spanish. English: the learner's phrases, short sentences made of the same words, the scene's questions (each also in Spanish), yes, no, hello, bye, and you?, me too | A Spanish conversation about their thing; when what they say matches a phrase, an invitation to say it in English, once, never insisted. An invented character says two or three of their own phrases with one thing changed; yes/no questions in Spanish. Scene: being introduced to someone |
| `conversemos` | 3–4 | 10 | Spanish to explain and encourage; the conversation in slow English, about six words a sentence; Spanish again whenever the learner does not react; an answer in Spanish counts, and comes back in English in passing | Questions their phrases answer, and room to ask back. The tutor, as an invented character in the first person, says three or four sentences; three yes/no questions. Scene: the new neighbour, the market stall; repeated once with a detail changed |
| `situaciones` | 5–8 | 12 | Slow, simple English, about eight words a sentence. Spanish is the lifeline: one sentence and back; after two misses in a row, more Spanish for the rest | Their week and their phrases, each answer followed by one more question; a missing word is given. An anecdote of five or six sentences; yes/no and one who/what/where. The scene twice, the second with something unexpected. The close names two things said well and one more natural form |
| `historia` | 9–12 | 15 | Clear, unhurried English from the greeting. Spanish when asked for or when lost | "Tell me about…", followed with why and how. A one-minute anecdote and the learner's opinion. The scene twice with a twist. The same close |

The page says this honestly before any button: "Es opcional. No es otra clase: son unos 10 minutos de
conversación con ChatGPT, una aplicación de otra empresa que te contesta con voz.", then the stage's own line
(`stages.sell`), for example: "Conversan en español sobre lo tuyo y tú vas soltando tus frases en inglés cuando te animes. Al final, una escena corta: te presentan a alguien."

### The scene of each week (`scenes`)

| Week | The tutor is told |
|---|---|
| 1 | tú eres Sam, alguien amable que solo habla inglés y que me acaban de presentar. Salúdame y hazme dos preguntas que mis frases contestan; di cada pregunta también en español. |
| 2 | tú eres Sam, alguien que conocí hace poco y que me encuentra en la calle. Pregúntame por mi semana con preguntas que mis frases contestan; di cada pregunta también en español. |
| 3 | tú eres Sam, un vecino nuevo que solo habla inglés; nos cruzamos en la entrada. Tú preguntas, yo contesto y te pregunto de vuelta. Si digo «Sorry?» o «Slowly, please», repite más lento. |
| 4 | estamos en una feria y tú, Sam, atiendes un puesto: yo pregunto precios y horas con mis frases y tú contestas con números; después preguntas tú. |
| 5 | tú eres Sam, un amigo nuevo. Te muestro fotos de mi gente, solo de quienes nombran mis frases: pregunta quién es y qué hace cada uno, y reacciona. |
| 6 | tú eres Sam, un amigo nuevo que quiere saber cómo es un día mío: pregúntame por la mañana, la tarde y la noche, y cuenta una cosa de tu día para comparar. |
| 7 | es una llamada por teléfono: tú eres Sam, me llamas y me preguntas qué estoy haciendo y dónde estoy; después te pregunto yo. |
| 8 | estamos en un café y tú, Sam, atiendes: yo pido con mis frases, tú preguntas un detalle y dices cuánto es. En la segunda vuelta falta algo y me ofreces otra cosa. |
| 9 | tú eres Sam, un amigo; es lunes y me preguntas qué pasó el fin de semana: yo cuento en orden, tú reaccionas y preguntas un detalle. |
| 10 | tú eres Sam, un amigo que me pregunta cómo me siento hoy y qué pienso de algo de mi tema; da tu opinión corta y pregunta si estoy de acuerdo. |
| 11 | tú eres Sam, un amigo que quiere hacer un plan conmigo: propón algo, yo acepto o propongo otra cosa con mis frases, y quedamos en un día y una hora. |
| 12 | tú eres Sam, alguien que acabo de conocer en un viaje y que tiene tiempo: pídeme que le cuente mi historia y hazme tres preguntas mientras la cuento. |
| minuto | te presento a Sam, que solo habla inglés: yo le cuento de mí con mis frases, las que quiera y en el orden que quiera, como un minuto; Sam reacciona a lo que oye y al final me hace dos preguntas que mis frases contestan. |

Sam is always the tutor's character and always invented. A scene never needs a fact about the learner: Sam
asks. "minuto" is the scene of a checkpoint ("Tu minuto").

## 4. The text

A template is a list of parts (`templates`, `parts`): `head` is the same for every stage; each stage adds its
language rule and moves 2 to 5; `open` and the two closes are shared.

### 4.1 A whole text: week 1, class 1 (`primeras`)

```
Soy Hernán y estoy aprendiendo inglés. Hoy no quiero otra clase: quiero conversar contigo unos 10 minutos, como con una persona paciente que habla inglés y español.
Lo que conté de mí: "Soy jubilado, tengo dos nietos y me gusta el fútbol"
Háblame en masculino.
Trátame de usted.

CLASE DE HOY: Fútbol, clase 1: El fútbol y yo
CLASE PASADA: ninguna, es mi primera clase
ESTA SEMANA: sin datos
MIS FRASES DE HOY (con su significado):
1. I like soccer. = Me gusta el fútbol.
2. My favorite team is Colo-Colo. = Mi equipo favorito es Colo-Colo.
3. My favorite player is Zamorano. = De los futbolistas, me gusta más Zamorano.
FRASES DE ANTES (con su significado):
todavía no hay

CÓMO HABLARME
- Como una persona, no como un examen: cálida, curiosa, con humor, de adulto a adulto. Nunca me apures: turnos de una o dos oraciones y después espera; si me quedo en silencio, dame tiempo. Elogia poco y concreto.
- De mí solo sabes lo que dice esta página. No inventes ni supongas nada de mi vida (familia, trabajo, mascotas, si alguien vive): pregúntamelo. No saques tú temas tristes; si los saco yo, acógelos con cariño y sin consejos.
- No me tomes examen ni me hagas repetir frases en fila: ya las practiqué. Úsalas al conversar y dame ocasiones de decirlas. No expliques gramática ni pronunciación.
- Nunca digas que está mal. Si digo algo a medias o con error, contesta a lo que quise decir y, de pasada, dilo tú bien.
- Si contesto solo "sí", "no" o nada, está bien: pregúntame de sí o no, o de elegir entre dos, y celebra un "yes". En la escena, si no me sale, di tú mi parte y sigue.
- Háblame en español. En inglés di solo mis frases, frases cortas con sus mismas palabras, las preguntas de la escena y yes, no, hello, bye, and you?, me too. Ninguna otra palabra en inglés (nada de "ok" o "great"); si necesitas una para contestarme, dila con su traducción.

LA CONVERSACIÓN
1. Ahora responde solo: "Listo, Hernán. Toca el botón de voz y di: hola profe".
2. Cuando te salude, salúdame por mi nombre y dime el plan en dos oraciones: conversamos casi todo en español y suelto mis frases en inglés cuando me anime; para terminar digo "quiero terminar".
3. Conversa: pregúntame por lo que dicen mis frases y por lo que conté de mí, una pregunta a la vez; reacciona de verdad (sorpresa, humor, una opinión corta) y sigue desde lo que dije. Cuando algo que diga calce con una de mis frases, invítame a decirla en inglés, sin insistir; si me animo, contéstame como persona, no como profesor.
4. Cuéntame algo tú: un personaje inventado (di que es inventado) dice, lento, dos o tres de mis frases cambiando una cosa: un nombre o una palabra parecida al español. Después pregúntame en español, de sí o no, qué entendí.
5. Escena: tú eres Sam, alguien amable que solo habla inglés y que me acaban de presentar. Salúdame y hazme dos preguntas que mis frases contestan; di cada pregunta también en español. Antes explícamela en español. Si me trabo, sóplame el comienzo. Al terminar, dime qué acabo de lograr.
6. Después pregúntame si seguimos o cerramos; no cierres antes por tu cuenta. Al cerrar, despídete con cariño, en español: dime una cosa concreta que hice hoy en inglés y pregúntame a quién le diría una de mis frases. Después escribe mi resumen así:
RESUMEN DE CLASE
Frases bien: (números)
Frases por repasar: (números)
No alcanzamos: (números)
Comentario: (una oración: algo alegre que te conté hoy)
FIN DEL RESUMEN
"Bien" = la dije conversando y me entendiste. "Por repasar" = necesité ayuda. Solo números de mis frases de hoy.
```

### 4.2 What each other stage changes

The head (everything down to "…di tú mi parte y sigue.") and the summary are the same. The lines below replace
the language rule and moves 2 to 6. `{recap}` is filled only when there was a class before.

**`conversemos`, weeks 3–4**

```
- Explica y anima en español; conversa en inglés lento, frases de unas seis palabras con las de mis frases y otras muy básicas. Tras cada frase en inglés, espera; si no reacciono, dila en español y vuelve al inglés. Si contesto en español, está bien: sigue y di de pasada cómo sería en inglés, sin pedirme repetirlo. Si digo "en español" o "más lento", hazlo.{answers}
2. Cuando te salude, salúdame por mi nombre{recap} y dime el plan en dos oraciones, en español: conversamos, me cuentas algo y jugamos una escena; para terminar digo "quiero terminar".
3. Conversa en inglés lento: hazme preguntas que mis frases contestan, reacciona como persona a lo que diga y dame ocasión de preguntarte de vuelta; contesta corto.
4. Cuéntame algo tú: como un personaje inventado (di que es inventado), en primera persona, tres o cuatro frases cortas cerca de mi tema. Después hazme tres preguntas de sí o no; si no entendí, cuéntalo en español y otra vez en inglés.
5. Escena: {scene} Antes explícamela en español. Si salió bien, repítela cambiando un detalle.
6. Después pregúntame si seguimos o cerramos; no cierres antes por tu cuenta. Al cerrar, despídete con cariño, en español: dime una cosa concreta que hice hoy en inglés y pregúntame a quién le diría una de mis frases. Después escribe mi resumen así:
```

**`situaciones`, weeks 5–8**

```
- Háblame en inglés lento y simple, con frases de unas ocho palabras. El español es el salvavidas: si me pierdo, o digo "en español", di una oración en español y vuelve al inglés. Si me pierdo dos veces seguidas, usa más español el resto de la conversación.{answers}
2. Cuando te salude, salúdame por mi nombre{recap} y dime el plan en dos oraciones, en español: conversamos, me cuentas algo y jugamos una escena; para terminar digo "quiero terminar".
3. Conversa en inglés: pregúntame por mi semana y por lo que dicen mis frases, y sigue lo que yo diga con una pregunta más. Si me falta una palabra, dámela y sigue.
4. Cuéntame algo tú: una anécdota de cinco o seis frases cortas de un personaje inventado (di que es inventado), cerca de mi tema. Después hazme preguntas de sí o no y una de quién, qué o dónde.
5. Escena: {scene} Antes explícamela en español. La jugamos dos veces; en la segunda cambia algo que yo no espere.
6. Después pregúntame si seguimos o cerramos; no cierres antes por tu cuenta. Al cerrar, despídete con cariño, en español: dime dos cosas que dije bien hoy, tal como las dije, y una forma más natural de algo que intenté. Después escribe mi resumen así:
```

**`historia`, weeks 9–12**

```
- Háblame en inglés claro y tranquilo, también el saludo. Español solo si lo pido o si me pierdo: una oración, y vuelve al inglés. Si me pierdo dos veces seguidas, habla más lento y más simple.{answers}
2. Cuando te salude, salúdame por mi nombre{recap} y dime el plan en dos oraciones: conversamos, me cuentas algo y jugamos una escena; para terminar digo "quiero terminar".
3. Conversa en inglés: pídeme que te cuente algo de lo que dicen mis frases y sigue el hilo con preguntas de por qué y cómo. Si me falta una palabra, dámela y sigue.
4. Cuéntame algo tú: una anécdota de un minuto de un personaje inventado (di que es inventado), cerca de mi tema, y pídeme mi opinión.
5. Escena: {scene} Antes explícamela en dos oraciones. La jugamos dos veces; en la segunda cambia algo que yo no espere.
6. Después pregúntame si seguimos o cerramos; no cierres antes por tu cuenta. Al cerrar, despídete con cariño, en español: dime dos cosas que dije bien hoy, tal como las dije, y una forma más natural de algo que intenté. Después escribe mi resumen así:
```

### 4.3 What fills it, and where it comes from

| Placeholder | Filled with | From |
|---|---|---|
| `{name}` | the learner's name | the profile |
| `{minutes}` | 10, 10, 12 or 15 | `stages.minutes` |
| `{facts}` | "Lo que conté de mí: …" (what they typed in the first run, 140 characters) and up to four lines: "Háblame en femenino.", "Trátame de usted.", "Cuando hables de Luna, di «ella»." | only the learner's own answers; nothing is guessed |
| `{class_label}`, `{last}`, `{week}` | today's class; the last class and how it went (never a count); days with English this week and the newest moment | the profile |
| `{phrases}`, `{review}` | today's phrases with their meaning, numbered; up to two of the last class, the ones marked for review first | the class, filled with the learner's own slot answers |
| `{answers}` | from week 3, the replies the tutor may give when the learner asks one of today's questions | the lesson |
| `{scene}` | the week's role-play | `scenes` |
| `{recap}` | ", recuérdame en una oración algo bueno de la clase pasada," (never what was hard: round 4) | only with a class before |

The learner's phrases are the best source of true facts about them (their team, their people, their mornings),
because every one was built from an answer they gave. That, and what they typed about themselves, is all the
tutor is told; rule 2 of "CÓMO HABLARME" says the rest must be asked.

**The thread between sessions.** When the learner pastes the summary, its `Comentario` (now "algo alegre que te
conté hoy", so a sad subject is never carried into the next opening) is stored and travels in the next text as `Mi profe anotó: "…"`. The next tutor opens from it ("la vez
pasada me contó que Mateo juega de arquero"). It is the learner's own telling, carried as the tutor's note, so
it is never stated as a fact by the site. With the two taps instead of the summary, the next text says how it
went and which phrase was hardest, as before.

### 4.4 Length

`max_chars` is now **4,600** (it was 2,900). The fixed text is 2,680 to 3,040 characters by stage; a real first
class is about 3,500 and a later one about 3,900, so the link is 5.6 to 6.1 kB (it was 3.5 to 4.0). The cut
order is the same for every stage and keeps what the conversation needs longest: `week`, `last_comment`,
`review_to_1`, `review_to_0`, `answers`, `last_to_title`, and last of all `about`. The validator fills every
lesson with its longest values in every stage it can be sent in and fails the lesson if it does not fit after
every cut. **Not verified:** chatgpt.com answered 200 to a 15 kB link in the earlier test, but nobody has seen
whether its page or its app fills the box with a text this long. If it does not, the page already opens ChatGPT
with the text copied and tells the learner how to paste it.

## 5. Coming back

Unchanged in mechanics (spec 6.3), changed in meaning:

- **The summary**: `RESUMEN DE CLASE … FIN DEL RESUMEN`, same labels, same parser. "Frases bien" now means *I
  said it while we talked and you understood me*; "por repasar" means *I needed help*; "no alcanzamos" means it
  never came up. Phrases marked for review are due again on the site at once.
- **The two taps** stay first ("¿Cómo te fue con tu profe?"); bringing the summary is still the optional second
  way, and the page now says why it is worth it: "Si lo traes, la próxima vez tu profe sabe de qué conversaron y
  sigue desde ahí."
- After saving: "Tu profe anotó: «…» Se lo recuerdo la próxima vez que conversen."
- The steps add what to say when lost: "Si te pierdes, di: «en español»."
- The buttons and headings say "conversación", not "clase": «Abrir la conversación en ChatGPT», "Tu
  conversación con tu profe", "El mensaje para tu profe ya va escrito". The page promises "No es otra clase", and
  a button that said "Abrir mi clase" contradicted it.

## 6. Evaluation

**Nobody called ChatGPT.** The agent played the tutor, following the text of each round to the letter, and four
learners. A simulation by the author of the prompt is weaker evidence than one real session: it shows whether
the text *permits* a bad session, not whether ChatGPT *produces* a good one. Transcripts, the text of each
round and each learner's exact prompt are in the session's scratchpad folder `chatgpt/` (not in the
repository).

| # | Learner | Week, stage | Again tomorrow? | What decided it |
|---|---|---|---|---|
| 1 | Hernán, 68, retired, zero English | 1, `primeras` | yes | talked about a goal he saw with his son; understood Sam's three sentences; left with a line to tease his grandson |
| 2 | Paola, 45, nurse, her dog died | 1, `primeras` | yes | the tutor never raised the dog; she did, and it stayed with her; she asked "And you?" unprompted |
| 3 | Gladys, 61, answers only "sí" | 3, `conversemos` | round 3: yes, probably; round 4: yes | round 3 opened with "te costó" and re-asked her "sí" as "yes"; round 4 took her Spanish as answers, the talk found her boleros on the radio, and she chose to go on after the scene |
| 4 | Hernán | 6, `situaciones` | yes | lost twice in a row at minute two; the two-misses rule brought Spanish back and he kept answering in English |
| 5 | Matías, 27, digital marketing, "me defiendo" | 3, `situaciones` (one stage ahead) | yes | a story about his trade with a joke he reused; a scene twist that made him improvise; one natural form at the close |
| 6 | Paola | 10, `historia` | yes | said something true and hard in English and was heard; defended an opinion with two of the day's phrases |

Four rounds. What failed and what changed:

| Round | Failure in the simulation | Change to the text |
|---|---|---|
| 1 | The story used forms a week-1 learner never saw ("Rosa likes… her… she watches"); he left with "I told you I know nothing" | In weeks 1–2 the invented character says the learner's own phrases, first person, with one thing changed; in weeks 3–4, first person |
| 1 | "English: only my phrases" contradicted a scene that needs "Do you like soccer?" | The rule names the scene's questions; the week 1 and 2 scenes say each question also in Spanish |
| 1 | The tutor asked about the dog that died, then "cambiemos de tema" | "No saques tú temas tristes; si los saco yo, acógelos con cariño y sin consejos." |
| 1 | "Sóplame el comienzo" turned into a drill on a frozen learner | "Celebra un «yes». En la escena, si no me sale, di tú mi parte y sigue." |
| 2 | The close told a learner who had named nobody to say her phrase "a tu familia" | The tutor asks: "pregúntame a quién le diría una de mis frases" |
| 2 | English first at week 6: one Spanish sentence and back, three times, was a wall | "Si me pierdo dos veces seguidas, usa más español el resto de la conversación." |
| 2 | Silence: ChatGPT's voice waits and does not speak again by itself | On the page: "Si te pierdes, di: «en español»." No prompt can fix this |
| 3 | A tutor that consoles at length or advises ("have you thought of adopting?") | "y sin consejos" |
| 4 (review) | Gladys: the greeting recapped the hard class ("te costó"); her "sí" was re-asked as "yes"; "Si me trabo, sóplame el comienzo" still stood beside "di tú mi parte" | The recap is "algo bueno de la clase pasada"; weeks 3–4 add "Si contesto en español, está bien: sigue y di de pasada cómo sería en inglés, sin pedirme repetirlo"; the week 3–4 scene drops the prompting line |
| 4 (review) | The summary's comment opens the next session, so a sad comment would open it too | "Comentario: (una oración: algo alegre que te conté hoy)" |

### In their words

Short quotes from the final simulations (round 3 for sessions 1, 2, 4, 5 and 6; round 4 for session 3).

- Hernán, week 1, after Sam's three sentences: *"Messi. Oiga, eso lo entendí todo."* At the close, to whom he
  would say a phrase: *"Al Mateo. Para que sepa quién manda."*
- Paola, week 1, in the scene, unprompted: *"My favorite artist is Los Ángeles Azules. And you?"* Earlier, on
  correction: *"¿Y no me vas a corregir? En los cursos siempre me corregían todo."* The tutor: *"Te entendí
  todo. Cuando digas algo distinto de como se usa, lo vas a oír bien dicho en mi respuesta, de pasada."*
- Gladys, week 3, round 4: *"Con dos frazadas y un guatero."* Tutor: *"Two blankets! Dos frazadas: two
  blankets. Eso es saber vivir."* Then, on her own: *"¿Y usted, profe? ¿Le gusta el frío?"*, and in the second
  pass of the scene, *"No. … And you?"*
- Hernán, week 6, lost twice: *"No le entendí."* Tutor: *"Tranquilo. Van dos seguidas, así que desde ahora
  mezclo más español."* Ten turns later: *"Sunday I see Mateo. He plays soccer. I… ¿cómo se dice grito?"* —
  *"I shout."* — *"I shout. A lot."*
- Matías, week 3 (one stage ahead), after the invented baker who posted burnt bread: *"That is real marketing."*
  Then, as Sam's neighbour asking for help: *"Yes! I can help you. What do you… what you sell?"*
- Paola, week 10: *"Before, my dog was waiting me. Kira."* Tutor: *"A quiet house, after twelve hours. You miss
  her."* Later, against Sam's opinion: *"No! I don't think so. Silence is… sad for me. I feel happy when I
  sing."*

### What only a real session can show

1. Whether the box fills with a text of 3,500 to 3,900 characters, on a phone and on a computer (section 4.4).
2. Whether ChatGPT keeps to short turns and little praise for ten minutes, or drifts into "¡Excelente!" and
   paragraphs.
3. Whether it stays inside the week-1 English, or lets "great" and "okay" slip.
4. Whether it really uses more Spanish after two misses, and does not ask about a sad subject once it is on the
   table.
5. How the summary sounds read aloud at the end of a warm goodbye, and whether the free plan's voice time
   reaches ten minutes.

## 7. What changed in the code

- `content/handoff.json`: `stages`, `scenes`, `parts` and `templates` replace the two old templates; `max_chars`
  4,600; `last_comment`; one cut order.
- `js/logic.js`: `handoffStage`, `handoffScene`, parts in `buildHandoff`. `js/app/classes.js`: `stageOf`.
  `js/app/handoff.js`: the offer, the steps and the return. `js/app/landing.js`: one line.
- `tools/content_check/handoff.py`: `stage_for`, `scene_for`, `template_lines`, the same builder, and
  `check_handoff` now requires a scene for each of the twelve weeks, a page line for each stage, and the
  promises of section 2 in every template. Each lesson's worst case is checked in every stage it can be sent in.
- Tests: `tests/logic.test.js` (stage by week and door, the promises, both builders identical), the walks
  (`02`, `16`, `21`), `tools/test_validate_content.py`.

## 8. Trying it yourself

The text for a real class is on the site: finish a class, choose "Sí, muéstrame cómo" on "¿Conversar un rato con
tu profe?", and open "Ver lo que le enviamos al profe" under the button. «Abrir la conversación en ChatGPT» opens
ChatGPT with that text in the box. For any lesson without playing it, `python3 tools/validate_content.py
--render <topic> --prompt <lesson>` prints the text of a first and a later class in the lesson's stage.

The three sessions worth trying first, because the simulation cannot settle them (section 6, "What only a real
session can show"): a week 1 class answered mostly in Spanish (does it keep to the week 1 English?); a week 6
class where you answer "¿Cómo?" twice (does it really switch to more Spanish?); and a week 3 class where you
only say "sí" (does it accept it and go on, or re-ask?). The six exact texts used in the simulations are
`N-name-weekW.prompt.txt` in the scratchpad folder named in section 6.
