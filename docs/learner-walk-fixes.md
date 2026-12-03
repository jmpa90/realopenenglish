# The learner walk of 3 Dec 2026: what was done with each finding

Two simulated learners walked the live site: Hernán (61, Android, large text, has never used ChatGPT) and Camila
(26, iPhone, has a cat called Luna). Their reports had 52 findings. **43 fixed, 4 partly, 5 not fixed.** The
decisions are in `docs/decisions.md`; `tests/live_check.js` sections 16 and 17 walk both learners again.

Screens between the landing and the first English phrase: about 17 before; **4 for Camila, 3 for Hernán** now.

## Hernán

| Item | Result | What was done, or why not |
|---|---|---|
| B1 The hand-off never says what ChatGPT is | Fixed | A screen before any button: another company's application, a tutor you talk to by voice, needs its app or page and an account, a free account may limit voice and we could not confirm it, better with someone the first time. "Hoy prefiero seguir solo aquí" has the same weight and closes the matter for that class. |
| B2 Coming back needs copy and paste | Fixed | "¿Cómo te fue con tu profe?" comes first and is enough ("Me fue bien" is one tap). Bringing the summary is a closed, optional box that explains "mantén el dedo apretado… Copiar… Pegar". No paste instructions before ChatGPT is opened. |
| B3 The back button leaves the site and loses the first run | Fixed | Back means "the screen before" everywhere but the landing and "Hoy". First-run answers are saved as typed; a reload resumes the first run and the first class. |
| H1 "Nadie te pone nota", then a "nota" and a score | Fixed | No count anywhere: "Estas ya te salen: …", "Estas vuelven en tu próximo repaso: …". The note is "el resumen de tu profe" ("RESUMEN DE CLASE"). The checkpoint and "Mi avance" are in words. |
| H2 No button on the first screen | Fixed | "Empezar ahora" and "Es gratis. No pide tarjeta ni cuenta." are above the animation, also at 360 px with large text. |
| H3 The intro is too fast and ignores text size | Partly | It plays at 0.6 of its speed, once, "Siguiente" is a word, "profe de IA" is "un profesor automático", ChatGPT is "otra aplicación". Not done: the text inside the scenes does not grow with the phone's text size, and the example is still Fórmula 1 (the animation is drawn in fixed pixels). |
| H4 "¿Cómo prefieres que te hablemos?" reads as tú or usted | Fixed | Asked as "¿Escribimos «solo» o «sola»?" with the lesson's own word, only before the first screen that needs it. "Tú / Usted" is a setting for the tutor under "Sobre mí"; the page itself stays in "tú". |
| H5 The blue line is never explained | Fixed | "Así se lee:" above it on every phrase; on the first one, "se lee como si fuera español; la parte en MAYÚSCULAS suena más fuerte". |
| H6 The end of a class is six screens with five requests | Fixed | One thing per screen, each with a way on: the phrases; the spoken class; after the first class the animal and the starting point; tomorrow. |
| H7 The tutor text is not written for a nervous first-timer | Fixed | Adult, first time, never rushed, waits through silence, never "está mal", "no sé" is fine, praise in few words, recall of two or three phrases with the first word as help, meanings sent, a short welcome. |
| H8 The steps point at things he cannot recognise | Fixed | Drawings of the send arrow and the voice button, "se abre otra ventana", how to come back, what to do if it asks for an account; the steps stay available after the button. Only a real phone shows whether the drawings match today's ChatGPT. |
| H9 English and technical words | Fixed | "en construcción" (hidden while doing something), "este teléfono", "Videos en inglés: «…»" with "estos enlaces abren YouTube", "un audio o la radio", no "IA"; "Pegar" and "Copiar" only with the gesture explained. |
| H10 Two questions whose answers contradict them | Fixed | "Termina la frase: «Hoy no…»" and "Elige el comienzo: «… jugar fútbol»". |
| H11 Football ends without a word; two cat classes skipped | Partly | The home card says "Fútbol llega hasta la clase 3 por ahora. Seguimos con …". The earlier cat classes are still under "Otra vuelta"; the words of those classes are shown before the first cat class, as before. |
| H12 The daily log is unlabelled pictures; no undo | Fixed | Each button has its word; "Deshacer lo último" on the log, "Lo toqué sin querer: deshacer" on a moment, "Quitar" in "Mi avance". |
| H13 Fields too narrow | Fixed | "¿Dónde fue?" and the name are full width, buttons below. |
| H14 "Fíjate" uses phrases not taught yet | Fixed | Its examples are only phrases already taught. The explanation itself is unchanged. |
| H15 No sound, no message | Fixed | The sound is checked on the first phrase ("¿Se escuchó bien?"), and "¿No suena?" stays under the buttons. The microphone link goes away after "Seguir sin micrófono". |
| P1 Classes silently become five phrases | Fixed | They no longer do; "Terminar aquí" is always there. |
| P2 Nothing suggests stopping for the day | Fixed | The card says a class was done today and that tomorrow is fine; "¿Escuchaste alguna?" is not asked on the same day. |
| P3 "futbolista número uno" against "favorite" | Not fixed | An earlier decision: the neutral wording avoids "favorito o favorita" for a person of unknown gender. |
| P4 The "animal que quiero mucho" phrases sound mournful | Not fixed | Splitting the answer needs a third wording of twelve lessons. The label is now true for both cases. |
| P5 Respelling nits (uiz, zink, zrii, lus) | Not fixed | They are lexicon-wide choices that need a test by ear with real learners. |
| P6 "Dejarla y empezar otra" has no confirmation | Fixed | It asks first. |
| P7 The daily review is the fourth card | Fixed | It is above the class card. |
| P8 The week strip has two M's | Fixed | "lu ma mi ju vi sá do", and "hoy". |
| P9 The animal leans childish | Fixed | Offered after the first class, skippable, not on the home screen of a new learner. |
| P10 "Casi" for an answer that is not close | Fixed | "Esa no es. Prueba con otra." |
| P11 Nine steps before any English | Fixed | Three. |

## Camila

| Item | Result | What was done, or why not |
|---|---|---|
| H1 Too many screens before the first phrase | Fixed | Name, what she likes, her topic, one confirmation, the phrase. Sound, text size, microphone, "ella/él", the animal, "una cosa importante" and the starting point left the first run. |
| H2 The site asks again what she typed | Fixed | "Tu gata se llama Luna, ¿cierto?" with her three phrases, one tap; the gate, the animal she likes, her pet and its name are not asked. |
| H3 "tu gato" after "una gata" | Fixed | "¿Cómo se llama tu gata?", in the class and in "Sobre mí"; "una gata" is "ella" without asking. |
| H4 The landing's button is below the first screen | Fixed | Above the animation; the lead is one sentence; the animation plays once. |
| H5 Generic class titles | Fixed | The home card and "Tu camino" use the class's own title ("Lo que hago por mi mascota"). Titles are not rewritten with her words. |
| H6 The end screen is four screens and hides the tutor | Fixed | One thing per screen; "Ver cómo es" on the home screen opens the spoken class alone. |
| H7 The text does not let the tutor know her | Fixed | Meanings, her own sentence, facts, tone, a welcome that may be longer than two sentences, no recap on a first class. One point open: review phrases (R1, R2) are still not reported in the summary; the template now says to use only today's numbers. |
| H8 "series coreanas" has no true answer | Not fixed | A question has eight options at most and the list is full; which one to replace is a content decision. A text of two words that matches an option is now preselected. |
| H9 Swiping back leaves the site | Fixed | See Hernán B3. |
| P1 A rejected note erases what she pasted | Fixed | The text stays. |
| P2 No-note wording, double full stop | Fixed | "Anotado. Te fue más o menos." and one full stop. |
| P3 "Repaso de hoy: listo." comes back after a reload | Partly | It stays done for the day. The next class still opens with "Recuerda" on phrases she may have just reviewed. |
| P4 "tu clase tus frases" | Fixed | "tu clase · tus frases". |
| P5 "Otra cosa" | Fixed | "Ver más momentos". |
| P6 A moment is saved on one tap with no undo | Fixed | See Hernán H12. |
| P7 "Buenas noches" at 20:05 | Fixed | From 21:00. |
| P8 The same sentence three times on day one | Fixed | It is on the home card only, on the first day and once a week, without "no bastan". |
| P9 Class 3 ignores her "Tres" setting | Partly | She is no longer moved to five phrases. A review of up to four phrases before a class is unchanged. |
| P10 "Soy amante de los gatos" is stiff | Not fixed | Wording of the reviewed content; "no slang" is an owner decision, so it is left for him. |
| P11 "Dile esta frase" always picks the first | Fixed | It prefers a phrase with a name she gave. |
| P12 The grammar note uses a phrase she has not met | Fixed | See Hernán H14. |
| P13 "en inglés de verdad" | Fixed | "en inglés real". |
| P14 The animal as a tenth step, and daily on home | Fixed | After the first class, once, skippable. |

Also from her notes: the YouTube chips now say what they are; "Probar con el micrófono" listens at once, says so
when it hears nothing, and "Seguir sin micrófono" puts things back.

## What only a real phone or a real ChatGPT can tell

- The voices of the phone, the Spanish voice of "Así se lee", and the microphone.
- Whether ChatGPT's page and its app put the text of the link in the message box (it is 3.5 to 4.0 kB; chatgpt.com
  accepts the address), whether a free account can talk by voice and for how long, and whether its buttons look
  like the two drawings.
- Whether the tutor keeps to the tone and to the phrases, and writes the summary.
- The phone's own text size on a real Android, and the edge swipe on a real iPhone.

## The final check of 3 Dec 2026 (0 blockers, 6 hurts, 17 polish)

`tests/live_check.js` section 18 walks the six again; the decisions are in `docs/decisions.md`.

| Item | Result | What was done |
|---|---|---|
| H1 A three-phrase class promises five phrases | Fixed | The opening screen of a three-phrase class lists its three phrases in Spanish, or says "tres frases nuevas"; "Al final puedes sumar dos frases más, si quieres." |
| H2 "Mi gato se murió" read back as "Tengo un gato" | Fixed | Past and death wordings are detected; nothing is read as a pet of today. The page says "entendí que tu animal ya no está contigo. Lo siento mucho." with "No es así". |
| H3 A bereaved owner speaks of the animal in the present | Fixed | A fourth gate answer, "Tuve uno, y ya no está conmigo", goes to the generic classes about the animals they like. The variant's label is now only "No es mío, pero hay un animal que quiero mucho". |
| H4 Generic classes assume the learner does the hobby | Fixed | The three generic lessons speak of liking and following only; no "¿Cuándo lo haces?", no `{do}`. |
| H5 Spanish and English say different things | Fixed | "I like cats." is "Me gustan los gatos."; "I love a cat a lot." is gone ("My favorite animal is a cat.", "I love Michi a lot."). |
| H6 The checkpoint's listening part assumes speech, then a count | Fixed | Without a voice the phrase is written, in English only; "Mi avance" has no number. |
| P2 Chilean words | Fixed | "Gato naranja", "Perro mestizo", "el botón naranja". |
| P16 "Te puedo mostrar" in the cats class | Not fixed | The phrase stays in the generic lesson 3 (its sound and exercises are built on "show"). |

### Left for later

- P1 "Hoy prefiero seguir solo aquí" / "sigo solo aquí": "solo" reads as "only here", but a woman may read "alone". Needs a wording the owner likes.
- P3 A long name is cut at 30 characters in the middle of a word.
- P4 The "about" text is cut at 600 characters without a notice.
- P5 Something already written is asked again ("aunque no tengo ninguno" still gets "¿Tienes mascota?"; "científico" still gets "¿científico o científica?").
- P6 F1-5 can pair "ella" with "papá": the relation should be asked first.
- P7 With two topics the home card shows the generic path title.
- P8 A pasted tutor summary is trusted as written (an unfilled "{nombre}" is shown).
- P9 The checkpoint hand-off sends 6 of the 12 phrases while the page says "tus frases de las clases 1 a 5".
- P10 The microphone on "Mejor lo cuento hablando" fails without a message.
- P11 One tap on "Probar con el micrófono" turns microphone mode on for later phrases.
- P12 The landing animation: "medio minuto" against about 55 s, "L M M J V S D", "Frases bien: 1, 2, 4, 5", "copias y pegas".
- P13 "Tu avance se guarda en este teléfono" on a desktop (an earlier decision chose "teléfono" as the plain word).
- P14 A wrong address shows the storage's raw error page (needs a CloudFront error response).
- P15 Free-text answers go into the English phrase as typed.
- P16 "Mi plato favorito es cazuela"; the landing button on a cold load.
- P17 The fixed bottom bar over the end of long pages, to be checked on real phones.
- Not from the check: many interest rows still translate "I like stamps" as "Me gusta coleccionar estampillas" (an infinitive); only the three animal rows were aligned. A three-phrase class whose phrases start with an unanswered question falls back to "tres frases nuevas" (22 lessons); a `goal3_es` per lesson would say more.
