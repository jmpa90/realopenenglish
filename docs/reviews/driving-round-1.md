# Driving, review round 1 (5 Dec 2026)

Independent review of `driving` sessions 1 to 51 (all 32 files: units 1 and 2, week 3, and the writer's units 4 to
12), read three times from `--render driving` and the lesson JSON (slots, replies, tips, `listen`, exercises): as a
68-year-old Chilean with no English, as a Chilean English teacher, and as a course designer. The backlog items for
`driving` and for every job topic were checked first.

Counts: **25 found, 18 fixed, 4 for the owner, 3 left as they are.**

## Fixed (18)

| Lesson | Found | Fix |
|---|---|---|
| validator | *It's on the left.* was refused as "a past phrase that does not start with I, It, We or My": the phrase rule read *left* as the past of *leave*, although `PAST_NOUNS` already says a past form after a determiner is a noun, and the word check reads it so | `past_forms` in `tools/content_check/lesson/phrases.py` applies the same exception; tests in `tools/test_units.py` (the function, and the rule end to end on a copy of the example lesson: *It's on the left.* passes, *The bus left at six.* is still refused) |
| driving-35 | p2 said *on the right* only to dodge the validator; *right* (derecha) was never taught as a word, the learner only knew *Right now* | p2 *It's near here, on the left.* («a la izquierda»), *on the left* taught and in the hunt; p1's reply is now *Go straight. It's on the right.*, so the learner says one side and hears the other (also in `listen`) |
| driving-17 | core p2 *I can take you at {time}* is false for a courier, a delivery driver or a truck driver, whom the topic promises every core phrase | *I can be there at {time}.* («Puedo estar ahí a…»); slot question «Si te llaman para mañana, ¿a qué hora puedes llegar?», q1 *What time can you be here?*, the exercise and the goal follow; *be there* is taught here and no longer in 45 |
| driving-17 | «Son {veinte} minutos al aeropuerto» | «El aeropuerto queda a {veinte} minutos.» |
| driving-19 | «Son {veinte} mil pesos al aeropuerto» | «Al aeropuerto son {veinte} mil pesos.» |
| driving-11 | p4 *I'm going to start at {six} tomorrow* contradicted p1 *I'm going to work {today / tonight / this weekend / on Monday / next week}* for five options of six | *I'm going to start at {six}.* («Voy a empezar a…»); goal adjusted |
| driving-29 | «¿Qué estás haciendo ahora mismo?» offered only work answers (*driving, working, waiting…*), never the true one during the class | added *learning English* («aprendiendo inglés»), first, as cars, travel and daily-life do in unit 7 |
| driving-27 | option *In the morning, I take passengers* is not a whole sentence without a destination (the writer's own reason for *picked up* in 9) | *pick up passengers* («recojo pasajeros») |
| driving-37 | option *First, I had something.* is vague English; the fill-gap of p2 offered *got*, which is also right (*I got a coffee*) | *something to eat* («comí algo»); distractor *went* |
| driving-39 | p5 *After that, I went home.* was the third "went/came home" ending in the strand (9 p5, 37 p4) and said nothing about the person of the lesson | *It was nice to see {mate}.* («Me gustó ver a {mate}.»), all earlier words |
| driving-41 | «¿Cómo te sientes cuando andas trabajando?» offered *good, happy, calm, free, safe* and *tired*: nothing for a driver who feels stressed in traffic | added *stressed* («[estresado/a]») |
| driving-15 | the country list has Haití, but «¿Qué idioma hablas?» had only Spanish answers | added *French* («francés») and *Creole* («creole») |
| driving-51 | option *My first job was as a driver* glossed «Mi primer trabajo fue manejando» | «Mi primer trabajo fue de [conductor/a].» |
| driving-51 | `listen` title «Dos conductores cuentan cómo empezaron» gave away the answer to «¿De qué hablaron?» (spec 14.3: who is talking, not what about) | «Dos conductores conversan» |
| driving-9, 31 | *packages* respelled `PA-ki-chis`; spec 3.3 writes the j sound that opens a syllable `y` (`ME-si-yis`, and `LAN-güi-yis` in driving-23) | `PA-ki-yis` |
| driving-2, 31 | tip scenes «Cuentas qué haces mientras manejas», «Vas manejando…»: a courier on a bike does not «manejar» | «mientras trabajas», «Vas en camino…» |
| driving-45 | q2 *What way do we take?* is not natural American English; q3 repeated 17's new q1 | q2 *How do we get there?* («¿Cómo llegamos?»), q3 *When can you be here?* |
| driving-1, 13, 49 | slot `role` had no option for a colectivo driver, a large group in Chile and in the topic's own keywords | added «[colectivero/a]» (English *a taxi driver*, key *shared taxi driver*), copied exactly in the three lessons |

## Checked (backlog items and the writer's doubts)

- **driving-15, the learner's country.** The tone is neutral (it is the tourist's first question), Chile comes first,
  and any other country can be typed. «Prefiero no decir» cannot be offered: the validator allows `optional` only on
  a `name` slot, not on a choice list with `other: true` (owner list, 2).
- **Weeks 1 to 4 (sessions 1 to 19)** have no sound notice, no note on how a word sounds and no "say it right"
  framing. The one sound of the topic is `final` on *works* (21), a sound that changes the meaning, as weeks 5 to 8
  allow.
- **The writer's doubts:** «Recogí» for *I picked up* (9) is glossed «recogí, pasé a buscar»: kept. *{He} speaks
  {Spanish…} at work* (23): natural, kept. «de [chico/a]» (49) is about the learner: right. «mi jefatura» and
  driving-5 p4: owner list, 3 and 4.

## Read and found sound

- Units progress as `docs/course-plan.md` 2.1 says: 13/15 asking back and repair; 17/19 times, minutes, prices in
  pesos, months; 21/23 third person about the person the learner named (`mate`, copied exactly from driving-5 into
  21, 23 and 39); 25/27 the working day and frequency; 29/31 *-ing* on a call; 33/35 asking politely and directions,
  with `listen`; 37/39 the last working day in order and the person's past; 41/43 feelings and opinions; 45/47
  offers, plans, comparing; 49/51 the learner's story.
- The spiral works on the learner's own answers: *I want to {goal}* (3) comes back as *I'm going to {goal} next year*
  (11) and *One day, I hope to {goal}* (51); *I usually get up at {six}* (25) as *I got up at {six}* (37); *I'm
  {role}* (1) as *Now I'm {role}* (49).
- Chilean Spanish reads naturally: «manejar», «echo bencina», «bencinera», «paradero», «la cordillera», «día por
  medio», «el vuelto», «Ya, chao», «más rato», «¿Qué te acomoda más?», «ando de vacaciones», «hacer aseo». No Spain
  forms.
- The tips are pictures in the learner's phrase with one or two lines; every question from unit 4 has a short,
  true-sounding reply; every `listen` has the right answer first and two plainly wrong ones.
- `node tests/notice.test.js` fails on main at `reading-43` (another topic). The same checks over every `driving`
  lesson and option pass (90 of 90).

## For the owner (4)

1. **The topic assumes a job today, in all 32 lessons, not only in 1 to 3** («¿Cuál es tu trabajo hoy?», *I work at
   night*, *I make ten trips a day* (7), *I worked yesterday* (9), *I'm going to work tomorrow* (11), *I started this
   job ten years ago* (49)). The backlog asks job topics to offer "studying, looking, used to, want to" in 1 to 3, but
   here an option such as *I'm retired* in session 1 would sit next to *I drive a truck for work* and *I work at
   night* in the same lesson, and every later lesson asks about the last working day. A driver between jobs is fine
   (*I'm a truck driver*, *I drive a truck for work* stay true of the trade); a retired driver is not.
   *Recommendation:* a gate for job topics, as `pets` has: «¿Trabajas en esto hoy?» Sí / «Ya no (me jubilé o cambié
   de trabajo)» / «Todavía no, quiero trabajar en esto», the last two routed to `daily-life` (or to a future "used to"
   variant). The catalogue is the coordinator's file, so I changed nothing in 1 to 3 beyond the colectivero option.
2. **«Prefiero no decir» for the country (15).** *Recommendation:* let the validator accept `optional` on a choice
   list with `other: true` (the skip line could be *I live here.* once *live* is taught, or *I work here.*); until
   then the learner can type anything.
3. **«mi jefatura» for *my boss*** (9, 13), as `health` does, to avoid «mi jefe/a». It reads a little like an office
   for a taxi driver. *Recommendation:* keep for consistency across topics; the alternative is «mi jefe o jefa».
4. **driving-5 p4 *{His / Her} work is very good.*** is odd when the person is a passenger or a customer (two of six
   relations). *Recommendation:* keep; it is p4, and the natural replacement (*{pron} a very good person*) would drop
   *His / Her*, which this lesson teaches.

## Left as they are (3)

1. ***Perú* and *Haití* keep their Spanish accents in the English line** (15): an `other: true` list needs the same
   text in both languages, so that a typed country works the same way. The respelling is the American one.
2. **Directions as imperatives** (*Turn left*, *Go straight*) stay heard only (replies, hunt), since the course has no
   imperative row (writer's note 2); the learner now says *It's on the left* and hears *It's on the right*.
3. **For the validator owner:** `past_forms` is local to the phrase rule. `units/unit02.py`, `units/unit09.py` and
   `english.check_words_allowed` still read past forms their own way; the unit counts would take *on the left* for a
   past phrase (lenient, never a false error). Unify when convenient.
