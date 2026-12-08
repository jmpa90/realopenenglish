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

Every session has the same four moves, about 10 to 15 minutes, and then goes on for as long as the learner wants:

1. **A real conversation** about what the learner's phrases say and what they wrote about themselves. The tutor
   asks one thing at a time and reacts to the answer. The learner's phrases come out because the talk reaches
   them, never as a list.
2. **Something to understand**: the tutor tells a few sentences about an *invented* character (and says it is
   invented), at the learner's level, and asks yes/no questions. This is the listening the page cannot give:
   new sentences, made on the spot from words the learner knows.
3. **A scene from life** (the week's role-play): being introduced to someone, a new neighbour, a market stall,
   showing photos of your people, a phone call, ordering in a café, telling the weekend, making a plan.
4. **More, if the learner wants it**: at the end of the scene the tutor does not close. It asks «¿Seguimos un
   ratito más?» and, on a yes, goes on with material the text brings ready (PARA SEGUIR, section 3).
5. **A warm close, when the learner says so**: one or two concrete things the learner did in English, then the
   summary the site reads.

**The learner ends it, never the tutor** (added 5 Dec 2026, after the first real use). A real learner, on an
iPhone, said the tutor "tries to finish very fast; it's like the teacher doesn't want to keep going". The text
then had a clock ("unos 10 minutos"), a plan of three things that ended in a close, and "pregúntame si seguimos
o cerramos", which offers the close as one of two equal answers. Now the first line says "sin apuro… Yo decido
cuándo terminamos", the text has no number of minutes, the end of the plan is a question that leans towards going
on, and the close (PARA CERRAR) happens only when the learner says "quiero terminar", that they are tired, that
they do not want to go on, asks for the summary or says goodbye ("chao", "gracias por hoy"), at any moment.
Telling the tutor about a hard day is not asking to stop; when in doubt the tutor asks once. A tired learner gets a
short goodbye with no question in it.

**And then back to the page** (added the same day, the owner about learner A: "after she talks with GPT in the
class and they finish there, everything dies; it's like the thread gets lost there"). The class is already
complete before ChatGPT, so nothing is lost, but nothing ended it either: the text ended with the summary and the
page's step 6 said «toca el botón de atrás de tu teléfono», which an iPhone does not have. Now:

- The plan at the greeting says "para terminar digo «quiero terminar» y vuelvo a Ya Entendí a cerrar mi clase".
- The goodbye ends with one short line, «Ahora vuelve a Ya Entendí para cerrar tu clase: {return}.», and the same
  line is the last one on the screen, after the summary (it is part of the summary's block in the text). The
  continuation has it too. It is the page's own words, in "tú" like the rest of the page.
- `{return}` is filled by the page from where it is open (`returnWay` in `js/logic.js`, `returns` in
  `content/handoff.json`): inside WhatsApp on an iPhone «toca «◀ WhatsApp», arriba a la izquierda de la
  pantalla» (the mark iOS shows in the app opened from another); in Safari «toca «◀ Safari», arriba a la
  izquierda de la pantalla»; from the home-screen icon «abre el ícono de Ya Entendí en tu pantalla de inicio»; on
  Android «toca el botón de atrás de tu teléfono»; on a computer «vuelve a la pestaña de Ya Entendí». Never a
  link: a link tapped inside ChatGPT opens Safari, which on an iPhone keeps its own storage, apart from WhatsApp's
  browser and from the icon, so she would land on an empty start.
- Before she leaves, the page says the same: a bold line right above the button, «Cuando terminen, vuelve aquí:
  {return}. Te espera el cierre de tu clase.», and step 6, «Para volver aquí: {return}.», which also covers
  ChatGPT opening without its app (inside WhatsApp: its back arrow; in Safari: the other tab).
- When she comes back, the first thing on the screen is «¡Volviste! ¿Cómo te fue con tu profe?» (section 5).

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

| Stage | Weeks | Minutes (the page) | Language | What happens |
|---|---|---|---|---|
| `primeras` | 1–2 | 10 | Spanish. English: the learner's phrases, short sentences made of the same words, the scene's questions (each also in Spanish), yes, no, hello, bye, and you?, me too | A Spanish conversation about their thing; when what they say matches a phrase, an invitation to say it in English, once, never insisted. An invented character says two or three of their own phrases with one thing changed; yes/no questions in Spanish. Scene: being introduced to someone |
| `conversemos` | 3–4 | 10 | Spanish to explain and encourage; the conversation in slow English, about six words a sentence; Spanish again whenever the learner does not react; an answer in Spanish counts, and comes back in English in passing | Questions their phrases answer, and room to ask back. The tutor, as an invented character in the first person, says three or four sentences; three yes/no questions. Scene: the new neighbour, the market stall; repeated once with a detail changed |
| `situaciones` | 5–8 | 12 | Slow, simple English, about eight words a sentence. Spanish is the lifeline: one sentence and back; after two misses in a row, more Spanish for the rest | Their week and their phrases, each answer followed by one more question; a missing word is given. An anecdote of five or six sentences; yes/no and one who/what/where. The scene twice, the second with something unexpected. The close names two things said well and one more natural form |
| `historia` | 9–12 | 15 | Clear, unhurried English from the greeting. Spanish when asked for or when lost | "Tell me about…", followed with why and how. A one-minute anecdote and the learner's opinion. The scene twice with a twist. The same close |

The page says this honestly before any button: "Es opcional. No es otra clase: son unos 10 minutos de
conversación, o más si quieres seguir, con ChatGPT, una aplicación de otra empresa que te contesta con voz.",
then the stage's own line (`stages.sell`), for example: "Conversan en español sobre lo tuyo y tú vas soltando tus
frases en inglés cuando te animes. Al final, una escena corta: te presentan a alguien." The minutes are the page's
estimate of the planned part; the text sent to ChatGPT carries no clock.

### Going on: PARA SEGUIR

After the scene the tutor asks «¿Seguimos un ratito más?» (step 6, `keep_going`). On a yes it takes the next part
of PARA SEGUIR, asks again at the end of that part (not after every answer), and when the four parts are used up
invents more of the same kind. The material is in the text, so going on is planned, not improvised, and it stays
inside the stage's language (the header of each block says so: "con el mismo inglés de arriba").

| Part | `primeras` (weeks 1–2) | `conversemos` (3–4) | `situaciones` (5–8) | `historia` (9–12) |
|---|---|---|---|---|
| a) more conversation | six to eight new questions, in Spanish, on their phrases and what they told; an invitation to say a phrase when it fits | the same in slow English, with room to ask back | on their week, their phrases and what they told, following the thread | why and how |
| b) another scene | `scenes_more` of the week, explained in Spanish first | the same | the same | the same, explained in two sentences |
| c) another story | another invented character says two of their phrases with something else changed; yes/no in Spanish | three short first-person sentences; three yes/no questions | five short sentences; yes/no and one who/what/where | an open ending the learner finishes |
| d) a game | «adivina en qué pienso»: the learner asks in Spanish, the tutor answers only "yes" or "no" and reveals it with the learner's phrase; then the other way round | the same, asking "Is it…?" | the same, in English | «dos verdades y una mentira» |

The second scene of each week (`scenes_more`) turns the first one so that the learner gets to *do* something
new with the same words, often to correct Sam:

| Week | The tutor is told |
|---|---|
| 1 | tú eres Sam otra vez, pero te confundes a propósito con algo mío (otro nombre, otro equipo, otra cosa) y yo te corrijo con mi frase. Di cada pregunta también en español. |
| 2 | al revés: tú, Sam, me cuentas tu semana con frases como las mías, cambiando un detalle; yo contesto «me too» o «no» y te pregunto «and you?». Di cada frase también en español. |
| 3 | tú eres Sam, el vecino, y tocas mi puerta: se te cortó la luz. Hablas un poco rápido para que yo use «Sorry?» y «Slowly, please»; me preguntas qué me gusta y yo te pregunto de vuelta. |
| 4 | tú eres Sam y me llamas para juntarnos: pídeme mi número y a qué hora puedo. Repite mal un número o una hora a propósito y yo te corrijo. |
| 5 | tú eres Sam y te confundes con mi gente: dices algo equivocado de alguien que nombran mis frases (otro lugar, otra cosa que hace) y yo te corrijo. Solo de quienes nombran mis frases. |
| 6 | tú eres Sam y mañana vas a vivir un día mío en mi lugar: pregúntame qué hago primero, después y en la noche para no equivocarte; repite mal un paso y yo te corrijo. |
| 7 | es una videollamada con mala señal: tú, Sam, me preguntas qué estoy haciendo y dónde estoy; a veces no me oyes («Sorry?») y yo repito. Después adivinas qué hago. |
| 8 | estamos en una tienda o una farmacia (elige la que calce con mi tema) y tú, Sam, atiendes: yo pido con mis frases y tú no entiendes una cosa; te la pido de otra forma. |
| 9 | tú eres Sam y no me crees: te cuento algo que pasó con mis frases y tú dices «Really?» y preguntas «And then?» hasta que te convenzo. |
| 10 | tú eres Sam y piensas lo contrario de mí en algo de mi tema: da tu opinión, pregúntame qué pienso y por qué, y al final dame la razón en una cosa. |
| 11 | tú eres Sam y el plan cambia: me llamas porque ese día no puedes. Proponemos otro día, otra hora u otra cosa con mis frases hasta que quede. |
| 12 | tú eres Sam, un estudiante inventado que me entrevista para un trabajo sobre cómo era la vida antes: hazme cuatro preguntas cortas sobre antes y ahora. |
| minuto | otra vez el minuto, pero ahora Sam es otra persona (un vecino nuevo, alguien en una fila o en un viaje) y me hace preguntas distintas que mis frases contestan. |

In week 1 the twist is the favourite: Sam gets the learner's things wrong on purpose and the learner answers
"No! My favorite book is Fundación." Correcting someone in English, with nothing new to learn, is the opposite of
being corrected.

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
language rule (`lang_<stage>`, a part of its own so the continuation can reuse it) and moves 2 to 5; `open`,
`keep_going` (move 6) and the two closes (PARA CERRAR) are shared; `more_<stage>` is its PARA SEGUIR. The
continuation the page copies has its own templates (`continue_templates`, section 5).

### 4.1 A whole text: week 1, class 1 (`primeras`)

The text of session 7 of the evaluation (a learner like B: older, no English, three phrases, "usted", an iPhone, the page opened from WhatsApp).

```
Soy Raúl y estoy aprendiendo inglés. Hoy no quiero otra clase: quiero conversar contigo sin apuro, como con una persona paciente que habla inglés y español. Yo decido cuándo terminamos.
Lo que conté de mí: "Me gusta la historia de la guerra, las conspiraciones y el ruso que escribe ciencia ficción"
Háblame en masculino.
Trátame de usted.

CLASE DE HOY: Libros y lectura, clase 1: Los libros y yo
CLASE PASADA: ninguna, es mi primera clase
ESTA SEMANA: sin datos
MIS FRASES DE HOY (con su significado):
1. I like to read. = Me gusta leer.
2. My favorite book is Fundación. = Mi libro favorito es Fundación.
3. I read history books. = Leo libros de historia.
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
1. Ahora responde solo: "Listo, Raúl. Toca el botón de voz y di: hola profe".
2. Cuando te salude, salúdame por mi nombre y dime el plan en dos oraciones: conversamos casi todo en español, suelto mis frases en inglés cuando me anime y seguimos lo que yo quiera; para terminar digo "quiero terminar" y vuelvo a Ya Entendí a cerrar mi clase.
3. Conversa: pregúntame por lo que dicen mis frases y por lo que conté de mí, una pregunta a la vez; reacciona de verdad (sorpresa, humor, una opinión corta) y sigue desde lo que dije. Cuando algo que diga calce con una de mis frases, invítame a decirla en inglés, sin insistir; si me animo, contéstame como persona, no como profesor.
4. Cuéntame algo tú: un personaje inventado (di que es inventado) dice, lento, dos o tres de mis frases cambiando una cosa: un nombre o una palabra parecida al español. Después pregúntame en español, de sí o no, qué entendí.
5. Escena: tú eres Sam, alguien amable que solo habla inglés y que me acaban de presentar. Salúdame y hazme dos preguntas que mis frases contestan; di cada pregunta también en español. Antes explícamela en español. Si me trabo, sóplame el comienzo. Al terminar, dime qué acabo de lograr.
6. Al terminar la escena no cierres ni resumas: pregúntame en español «¿Seguimos un ratito más?». Si digo que sí, sigue con gusto con PARA SEGUIR, una parte a la vez, y al terminar cada parte vuelve a preguntarme (no a cada rato). Si se acaba, inventa más del mismo tipo.

PARA SEGUIR (con el mismo español e inglés de arriba)
a) Más conversación: seis a ocho preguntas nuevas sobre mis frases y lo que te conté, una a la vez; si calza, invítame a decir mi frase.
b) Otra escena: tú eres Sam otra vez, pero te confundes a propósito con algo mío (otro nombre, otro equipo, otra cosa) y yo te corrijo con mi frase. Di cada pregunta también en español. Antes explícamela en español.
c) Otra historia: otro personaje inventado dice dos de mis frases cambiando otra cosa; pregúntame de sí o no qué entendí.
d) Juego «adivina en qué pienso»: piensas en algo de mis frases y yo pregunto en español; tú contestas solo «yes» o «no» y al final lo dices con mi frase. Después al revés: pienso yo y contesto «yes» o «no».

PARA CERRAR
Cierra solo cuando yo diga "quiero terminar", que me cansé, que no seguimos, que quiero el resumen o me despida (chao, gracias por hoy), en cualquier momento; nunca por tu cuenta (contarte que tuve un día pesado no es pedir que cerremos; si dudas, pregúntamelo una vez). Al cerrar, sin insistir, despídete con cariño, en español: dime una cosa concreta que hice hoy en inglés y, si no me cansé, pregúntame a quién le diría una de mis frases. Termina con la línea «Ahora vuelve a Ya Entendí…» de abajo. Después escribe mi resumen así, con esa misma línea al final:
RESUMEN DE CLASE
Frases bien: (números)
Frases por repasar: (números)
No alcanzamos: (números)
Comentario: (una oración: algo alegre que te conté hoy)
FIN DEL RESUMEN
Ahora vuelve a Ya Entendí para cerrar tu clase: toca «◀ WhatsApp», arriba a la izquierda de la pantalla.
"Bien" = la dije conversando y me entendiste. "Por repasar" = necesité ayuda. Solo números de mis frases de hoy.
```

### 4.2 What each other stage changes

The head (everything down to "…di tú mi parte y sigue."), move 6 and PARA CERRAR are the same in every stage. The
lines below replace the language rule, moves 2 to 5 and PARA SEGUIR. `{recap}` is filled only when there was a
class before; `{scene}` and `{scene_more}` are the week's two scenes; `{return}` is the way back to the page.

**`conversemos`, weeks 3–4**

```
- Explica y anima en español; conversa en inglés lento, frases de unas seis palabras con las de mis frases y otras muy básicas. Tras cada frase en inglés, espera; si no reacciono, dila en español y vuelve al inglés. Si contesto en español, está bien: sigue y di de pasada cómo sería en inglés, sin pedirme repetirlo. Si digo "en español" o "más lento", hazlo.{answers}
2. Cuando te salude, salúdame por mi nombre{recap} y dime el plan en dos oraciones, en español: conversamos, me cuentas algo, jugamos una escena y seguimos lo que yo quiera; para terminar digo "quiero terminar" y vuelvo a Ya Entendí a cerrar mi clase.
3. Conversa en inglés lento: hazme preguntas que mis frases contestan, reacciona como persona a lo que diga y dame ocasión de preguntarte de vuelta; contesta corto.
4. Cuéntame algo tú: como un personaje inventado (di que es inventado), en primera persona, tres o cuatro frases cortas cerca de mi tema. Después hazme tres preguntas de sí o no; si no entendí, cuéntalo en español y otra vez en inglés.
5. Escena: {scene} Antes explícamela en español. Si salió bien, repítela cambiando un detalle.

PARA SEGUIR (con el mismo inglés lento de arriba)
a) Más conversación: seis a ocho preguntas nuevas que mis frases contestan o sobre lo que te conté, una a la vez; dame ocasión de preguntarte de vuelta.
b) Otra escena: {scene_more} Antes explícamela en español.
c) Otra historia: otro personaje inventado, en primera persona, tres frases cortas; después tres preguntas de sí o no.
d) Juego «adivina en qué pienso»: piensas en algo de mi tema; yo pregunto «Is it…?» o en español, y tú contestas «yes» o «no». Después pienso yo y preguntas tú.
```

**`situaciones`, weeks 5–8**

```
- Háblame en inglés lento y simple, con frases de unas ocho palabras. El español es el salvavidas: si me pierdo, o digo "en español", di una oración en español y vuelve al inglés. Si me pierdo dos veces seguidas, usa más español el resto de la conversación.{answers}
2. Cuando te salude, salúdame por mi nombre{recap} y dime el plan en dos oraciones, en español: conversamos, me cuentas algo, jugamos una escena y seguimos lo que yo quiera; para terminar digo "quiero terminar" y vuelvo a Ya Entendí a cerrar mi clase.
3. Conversa en inglés: pregúntame por mi semana y por lo que dicen mis frases, y sigue lo que yo diga con una pregunta más. Si me falta una palabra, dámela y sigue.
4. Cuéntame algo tú: una anécdota de cinco o seis frases cortas de un personaje inventado (di que es inventado), cerca de mi tema. Después hazme preguntas de sí o no y una de quién, qué o dónde.
5. Escena: {scene} Antes explícamela en español. La jugamos dos veces; en la segunda cambia algo que yo no espere.

PARA SEGUIR (con el mismo inglés de arriba)
a) Más conversación: seis a ocho preguntas nuevas sobre mi semana, mis frases y lo que te conté; sigue el hilo.
b) Otra escena: {scene_more} Antes explícamela en español.
c) Otra anécdota: de otro personaje inventado, cinco frases cortas; preguntas de sí o no y una de quién, qué o dónde.
d) Juego «adivina en qué pienso»: piensas en algo de mi tema y yo adivino con preguntas de sí o no en inglés; después al revés.
```

**`historia`, weeks 9–12**

```
- Háblame en inglés claro y tranquilo, también el saludo. Español solo si lo pido o si me pierdo: una oración, y vuelve al inglés. Si me pierdo dos veces seguidas, habla más lento y más simple.{answers}
2. Cuando te salude, salúdame por mi nombre{recap} y dime el plan en dos oraciones: conversamos, me cuentas algo, jugamos una escena y seguimos lo que yo quiera; para terminar digo "quiero terminar" y vuelvo a Ya Entendí a cerrar mi clase.
3. Conversa en inglés: pídeme que te cuente algo de lo que dicen mis frases y sigue el hilo con preguntas de por qué y cómo. Si me falta una palabra, dámela y sigue.
4. Cuéntame algo tú: una anécdota de un minuto de un personaje inventado (di que es inventado), cerca de mi tema, y pídeme mi opinión.
5. Escena: {scene} Antes explícamela en dos oraciones. La jugamos dos veces; en la segunda cambia algo que yo no espere.

PARA SEGUIR (con el mismo inglés de arriba)
a) Más conversación: seis a ocho preguntas nuevas de por qué y cómo, sobre mis frases y lo que te conté.
b) Otra escena: {scene_more} Antes explícamela en dos oraciones.
c) Otra anécdota: de otro personaje inventado, con el final abierto; pídeme que lo termine yo.
d) Juego «dos verdades y una mentira»: dices tres cosas de un personaje inventado y adivino la mentira; después digo yo tres cosas mías y adivinas tú.
```

**Shared: move 6 and the two closes**

```
6. Al terminar la escena no cierres ni resumas: pregúntame en español «¿Seguimos un ratito más?». Si digo que sí, sigue con gusto con PARA SEGUIR, una parte a la vez, y al terminar cada parte vuelve a preguntarme (no a cada rato). Si se acaba, inventa más del mismo tipo.

PARA CERRAR
Cierra solo cuando yo diga "quiero terminar", que me cansé, que no seguimos, que quiero el resumen o me despida (chao, gracias por hoy), en cualquier momento; nunca por tu cuenta (contarte que tuve un día pesado no es pedir que cerremos; si dudas, pregúntamelo una vez). Al cerrar, sin insistir, despídete con cariño, en español: dime una cosa concreta que hice hoy en inglés y, si no me cansé, pregúntame a quién le diría una de mis frases. Termina con la línea «Ahora vuelve a Ya Entendí…» de abajo. Después escribe mi resumen así, con esa misma línea al final:
RESUMEN DE CLASE
Frases bien: (números)
Frases por repasar: (números)
No alcanzamos: (números)
Comentario: (una oración: algo alegre que te conté hoy)
FIN DEL RESUMEN
Ahora vuelve a Ya Entendí para cerrar tu clase: {return}.
"Bien" = la dije conversando y me entendiste. "Por repasar" = necesité ayuda. Solo números de mis frases de hoy.
```

The weeks 5 to 12 close (`close_later`) says instead: "…despídete con cariño, en español: dime dos cosas que dije
bien hoy, tal como las dije, y una forma más natural de algo que intenté."

### 4.3 What fills it, and where it comes from

| Placeholder | Filled with | From |
|---|---|---|
| `{name}` | the learner's name | the profile |
| `{facts}` | "Lo que conté de mí: …" (what they typed in the first run, 300 characters; 140 until tester round 3, p8, which cut A's cooking, travel and series) and up to four lines: "Háblame en femenino.", "Trátame de usted.", "Cuando hables de Luna, di «ella»." | only the learner's own answers; nothing is guessed |
| `{class_label}`, `{last}`, `{week}` | today's class; the last class and how it went (never a count); days with English this week and the newest moment | the profile |
| `{phrases}`, `{review}` | today's phrases with their meaning, numbered; up to two of the last class, the ones marked for review first | the class, filled with the learner's own slot answers |
| `{answers}` | from week 3, the replies the tutor may give when the learner asks one of today's questions | the lesson |
| `{scene}` | the week's role-play | `scenes` |
| `{scene_more}` | the second scene of the week, with a twist (PARA SEGUIR, b) | `scenes_more` |
| `{return}` | how to come back to the page from ChatGPT, by where it is open (80 characters at most, never a link) | `returns`, chosen by the page (`returnWay`) |
| `{recap}` | ", recuérdame en una oración algo bueno de la clase pasada," (never what was hard: round 4) | only with a class before |

The learner's phrases are the best source of true facts about them (their team, their people, their mornings),
because every one was built from an answer they gave. That, and what they typed about themselves, is all the
tutor is told; rule 2 of "CÓMO HABLARME" says the rest must be asked.

**The thread between sessions.** When the learner pastes the summary, its `Comentario` (now "algo alegre que te
conté hoy", so a sad subject is never carried into the next opening) is stored and travels in the next text as `Mi profe anotó: "…"`. The next tutor opens from it ("la vez
pasada me contó que Mateo juega de arquero"). It is the learner's own telling, carried as the tutor's note, so
it is never stated as a fact by the site. With the two taps instead of the summary, the next text says how it
went and which phrase was hardest, as before. The note reaches the next talk whatever classes came between: when
the class right before had no talk (or nothing was reached in it), CLASE PASADA names that class and carries the
last talk's note (`last.thread`), as its postcard promised («Se lo recuerdo la próxima vez que conversen»; tester
round 3, M7). A later talk with the two taps is the last talk, and the older note is not carried again.

### 4.4 Length

`max_chars` is now **6,200** (2,900 on 3 Dec, 4,600 on the first round of 5 Dec; PARA SEGUIR, PARA CERRAR and the
way back added about 1,400 characters). A real first class is about 5,100 characters and a later one up to
5,700, so the link is 7.9 to 8.9 kB; the worst case of any lesson, after every cut, is under 6,200 (about 9.7 kB).
The cut
order is the same for every stage and keeps what the conversation needs longest: `week`, `last_comment`,
`review_to_1`, `review_to_0`, `answers`, `last_to_title`, and last of all `about`. The validator fills every
lesson with its longest values in every stage it can be sent in and fails the lesson if it does not fit after
every cut. **Not verified:** chatgpt.com answered 200 to a 15 kB link in the earlier test, but nobody has seen
whether its page or its app fills the box with a text this long. If it does not, the page already opens ChatGPT
with the text copied and tells the learner how to paste it. PARA SEGUIR is never cut: a text without it is the
one that winds down.

## 5. Coming back

Unchanged in mechanics (spec 6.3), changed in meaning:

- **«¿Quieres seguir conversando?» (opcional)**, a closed box on the screen the learner comes back to, and on
  the screen after the two taps: for when the tutor closed too soon anyway, or the chat was closed. «Copiar el
  mensaje para seguir» copies a message that starts "Sigamos: soy …" (`buildContinue` in `js/logic.js`,
  `continue_templates` in `content/handoff.json`, reference `build_continue`). It stands alone, so a new chat
  understands it too: who the learner is and how to treat them, today's phrases, the stage's language rule, the
  short form of "CÓMO HABLARME", "1. Ahora responde solo: «Sigamos, …». 2. … sigue con lo de PARA SEGUIR que no
  hayamos hecho", PARA SEGUIR and PARA CERRAR with the summary. It is about 2,800 to 3,300 characters and goes by
  copy, never in a link, so nothing is cut. The page says how to paste it and to say «sigamos»; if the browser
  refuses to copy, «Ver el mensaje» shows it to copy by hand. Copying records nothing.
- **¡Volviste!** With a class waiting for the two taps, the first thing on the screen is «¡Volviste! ¿Cómo te fue
  con tu profe?», the screen's heading (where focus and a screen reader start), with «Dos toques y tu clase queda
  cerrada.» under it. When the page is shown again (`visibilitychange` to visible, or `pageshow` from the
  browser's cache) it is drawn again from the top, once, and not if she has a box open there (she went to ChatGPT
  to copy the summary or came back from pasting the message to go on); after a reload, which WhatsApp's browser
  may do, home puts that card before the greeting. At 375×667 with the largest letters the welcome and the first answer are on the first
  screen (walk `02`).
- **A real ending after the two taps**: «Hoy hiciste tu clase y además conversaste con tu profe. Lo que sigue: tu
  clase 3, «…».» (the next class named as home's card names it, its lesson read first) and «Continuar» (in the class's
  last screens, the next of them; anywhere else, home, with the next class in view and the focus on its button). On
  home this ending also comes first. A talk opened from home's «Más opciones» or from a day of «Mi bitácora» has a
  screen of its own; its «Continuar» drew that screen again, with no ending and no way on (tester army, A-1).
- **The summary after a longer talk**: the box on the return screen takes it as before; after the two taps, the
  «¿Quieres seguir conversando?» box also takes a new summary, so the note of a longer talk still comes back
  (it replaces the two taps' answer on that class).
- **The summary**: `RESUMEN DE CLASE … FIN DEL RESUMEN`, same labels, same parser. "Frases bien" now means *I
  said it while we talked and you understood me*; "por repasar" means *I needed help*; "no alcanzamos" means it
  never came up. Phrases marked for review are due again on the site at once.
- **The two taps** stay first ("¿Cómo te fue con tu profe?"); bringing the summary is still the optional second
  way, and the page now says why it is worth it: "Si lo traes, la próxima vez tu profe sabe de qué conversaron y
  sigue desde ahí."
- After saving: "Tu profe anotó: «…» Se lo recuerdo la próxima vez que conversen."
- The steps add what to say when lost: "Si te pierdes, di: «en español»." and that the tutor goes on as long
  as the learner wants: "Tu profe sigue mientras tú quieras; cuando quieras terminar, di: «quiero terminar»."
  The line above the steps: "Unos 10 minutos, o más si quieres: tú decides cuándo terminar."
- The buttons and headings say "conversación", not "clase": «Abrir la conversación en ChatGPT», "Tu
  conversación con tu profe", "El mensaje para tu profe ya va escrito". The page promises "No es otra clase", and
  a button that said "Abrir mi clase" contradicted it.

## 6. Evaluation

**Nobody called ChatGPT.** The agent played the tutor, following the text of each round to the letter, and seven
learners. A simulation by the author of the prompt is weaker evidence than one real session: it shows whether
the text *permits* a bad session, not whether ChatGPT *produces* a good one. Transcripts, the text of each
round and each learner's exact prompt are in the session's scratchpad folder `chatgpt/` (not in the
repository).

| # | Learner | Week, stage | Again tomorrow? | What decided it |
|---|---|---|---|---|
| 1 | Hernán (invented), zero English | 1, `primeras` | yes | talked about a goal he saw with his son; understood Sam's three sentences; left with a line to tease his grandson |
| 2 | Paola, 45, nurse, her dog died | 1, `primeras` | yes | the tutor never raised the dog; she did, and it stayed with her; she asked "And you?" unprompted |
| 3 | Gladys, 61, answers only "sí" | 3, `conversemos` | round 3: yes, probably; round 4: yes | round 3 opened with "te costó" and re-asked her "sí" as "yes"; round 4 took her Spanish as answers, the talk found her boleros on the radio, and she chose to go on after the scene |
| 4 | Hernán | 6, `situaciones` | yes | lost twice in a row at minute two; the two-misses rule brought Spanish back and he kept answering in English |
| 5 | Matías, 27, digital marketing, "me defiendo" | 3, `situaciones` (one stage ahead) | yes | a story about his trade with a joke he reused; a scene twist that made him improvise; one natural form at the close |
| 6 | Paola | 10, `historia` | yes | said something true and hard in English and was heard; defended an opinion with two of the day's phrases |
| 7 | Raúl, older, no English (like learner B) | 1, `primeras` | yes | chose to go on twice; the twist scene let him correct Sam in English ("No! My favorite book is Fundación"); the game had him answer "yes" and "no" without noticing |
| 8 | Andrea, younger, a little English (like learner A), keeps saying "sí, sigamos" | 3, `conversemos` | yes | about 30 minutes; every yes got something different (questions, a scene with a power cut, a cat's story, the game, a new scene); "dame el resumen" closed at once |
| 9 | Carmen, 54, no English, after a double shift | 2, `primeras` | yes (round 5b) | "llegué cansada" slowed the tutor down instead of ending the talk; "ya, estoy cansada" ended it in three sentences with no question |

Five rounds. What failed and what changed:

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
| 5 (a real learner) | "The teacher doesn't want to keep going": a clock in the text, a plan that ended in the close, "¿seguimos o cerramos?" | No minutes in the text; "Yo decido cuándo terminamos"; move 6 asks «¿Seguimos un ratito más?» and goes on with PARA SEGUIR; PARA CERRAR only on the learner's word; the page's «¿Quieres seguir conversando?» |
| 5a | Carmen: "llegué cansada" read as "me cansé" closed the talk in the first minute | "contarte que tuve un día pesado no es pedir que cerremos; si dudas, pregúntamelo una vez" |
| 5a | Raúl: "No, ya está bueno" to «¿Seguimos?» was none of the closing words; a literal tutor could ask again | PARA CERRAR names it: "que no seguimos" |
| 5a | A tired learner was still asked "¿a quién le dirías una de tus frases?" | "y, si no me cansé, pregúntame a quién le diría una de mis frases" |
| 5 (the owner) | After the talk the learner stayed in ChatGPT: the text ended with the summary, the page said to use a back button an iPhone does not have | The plan, the goodbye and the last line send her back with the words for her phone; the page says the same before she leaves, welcomes her at the top when she is back, and ends the class with what comes next |

### In their words

Short quotes from the final simulations (round 3 for sessions 1, 2, 4, 5 and 6; round 4 for session 3; round 5
for sessions 7 to 9).

- Raúl, week 1, after the scene, asked «¿Seguimos un ratito más?»: *"Sí, sigamos. Esto está entretenido."* In the
  second scene, Sam on purpose: *"Your favorite book is Harry Potter? ¿Su libro favorito es Harry Potter?"* —
  *"(se ríe) No! My favorite book is Fundación."* Later: *"Una más, y me voy a tomar once."*
- Andrea, week 3, the power-cut scene: *"Knock knock! Hi, it's Sam, sorry, my lights are out…"* — *"Sorry?
  Slowly, please."* — *"Sure. My lights are out. Can I wait here?"* — *"Yes, I do. Come in!"* At the end, after
  six yeses: *"Uy, llevamos harto. Dame el resumen, mejor."*
- Raúl, the goodbye: *"«I read history books», y el sábado gana usted. Hasta la próxima. Ahora vuelve a Ya Entendí
  para cerrar tu clase: toca «◀ WhatsApp», arriba a la izquierda de la pantalla."* The summary follows, and the
  same line is the last one on his screen.
- Carmen, week 2: *"Te aviso que hoy llegué cansada, tuve doble turno."* Tutor: *"Doble turno, uf. Entonces vamos
  suave, a tu ritmo."* Four minutes later: *"Ya, profe, estoy cansada. Otro día seguimos."* — *"Claro, Carmen. Hoy
  dijiste en inglés «I cook for four people», y después de un doble turno. Que descanses."*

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

1. Whether the box fills with a text of 4,800 to 5,400 characters, on a phone and on a computer (section 4.4).
2. Whether ChatGPT keeps to short turns and little praise for ten minutes, or drifts into "¡Excelente!" and
   paragraphs.
3. Whether it stays inside the week-1 English, or lets "great" and "okay" slip.
4. Whether it really uses more Spanish after two misses, and does not ask about a sad subject once it is on the
   table.
5. How the summary sounds read aloud at the end of a warm goodbye, and whether the free plan's voice time
   reaches ten minutes.
6. Whether ChatGPT really asks «¿Seguimos un ratito más?» instead of its habit of wrapping up with "¡Excelente
   trabajo hoy!", and whether it varies the question after the third yes or repeats it word for word.
7. Whether the «◀ WhatsApp» mark is there when ChatGPT's app opens from WhatsApp's browser on her iPhone, and,
   without the app, where ChatGPT opens and how she gets back; and whether WhatsApp's browser reloads the page when
   she returns (home then shows «¡Volviste!» first).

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
- Round 5 (the learner ends it): `content/handoff.json` adds `keep_going`, `more_<stage>` (PARA SEGUIR),
  `lang_<stage>`, `seguir_head` and `seguir_open`, `scenes_more`, `continue_templates`, `empty.scene_more`;
  `max_chars` 5,900. `js/logic.js`: `buildContinue`, `handoffScene(…, more)`. `js/app/classes.js`: `continueFor`.
  `js/app/handoff.js`: «¿Quieres seguir conversando?» on the return and done screens, the steps and the offer
  say "o más si quieres". `tools/content_check/handoff.py`: `build_continue`, `scene_for(…, more)`, and
  `check_handoff` requires a second scene for every week, a continuation for every stage, and in every text "Yo
  decido cuándo terminamos", «¿Seguimos un ratito más?», "nunca por tu cuenta", PARA SEGUIR with
  `{scene_more}`. `--prompt` also prints the continuation. Walk `02` copies the continuation, gives the two taps
  and brings the summary of a longer talk.
- The way back: `returns`, `empty.return`, `limits.back`, the line in the plan, the goodbye and after the summary;
  `max_chars` 6,200. `js/logic.js`: `returnWay`, `returnText`; both builders fill `{return}`. `js/app/handoff.js`:
  `backText`, the line above the button, step 6, the welcome (`backFromTutor` on `visibilitychange` and
  `pageshow`), the ending after the two taps (`nextClassName`, «Continuar»). `js/app/home.js`: the waiting card,
  and the ending right after the taps, come before the greeting. The validator requires the line back after the
  summary and in the plan, and every way back short and never a link; a note test reads a summary followed by it.
  Walk `02`: the words on the page and in the text by device, the page hidden and shown again, a reload, 375×667
  with the largest letters, the ending and «Continuar».

## 8. Trying it yourself

The text for a real class is on the site: finish a class, choose "Sí, muéstrame cómo" on "¿Quieres conversar un
rato, por voz, con un profesor automático?", and open "Ver lo que le enviamos al profe" under the button. «Abrir la conversación en ChatGPT» opens
ChatGPT with that text in the box. For any lesson without playing it, `python3 tools/validate_content.py
--render <topic> --prompt <lesson>` prints the text of a first and a later class in the lesson's stage.

The three sessions worth trying first, because the simulation cannot settle them (section 6, "What only a real
session can show"): a week 1 class answered mostly in Spanish (does it keep to the week 1 English?); a week 6
class where you answer "¿Cómo?" twice (does it really switch to more Spanish?); and a week 3 class where you
only say "sí" (does it accept it and go on, or re-ask?). And the one the real learner asked for: any class where,
after the scene, you keep answering "sí, sigamos" (does it ask «¿Seguimos un ratito más?» and bring the second
scene and the game, or wrap up?). To try the way back, close the chat, go back to the page, open «¿Quieres seguir
conversando?», copy the message and paste it in ChatGPT. And the way back: at the end, does the tutor say «Ahora
vuelve a Ya Entendí…» and is it the last line under the summary; does «◀ WhatsApp» take you back; is «¡Volviste!»
the first thing you see. The exact texts used in the simulations are
`N-name-weekW.prompt.txt` (and, for round 5, `N-name-weekW.continue.txt`) in the scratchpad folder named in
section 6.
