# Sales, review round 1 (5 Dec 2026)

Independent review of `sales` sessions 1 to 51 (all 32 files: units 1 and 2, week 3 and the writer's topic strand of
units 4 to 12), read three times from `--render sales` and the lesson JSON (slots, words, tips, replies, `listen`,
exercises): as a 68-year-old Chilean with no English, as a Chilean English teacher, and as a course designer. Read with
the writer's notes and the review backlog (job topics: sessions 1 to 3 must not assume a current job; sales-19 p5
assumes a day off). Sales 4 to 51 on main were checked against the writer's branch after the restore of 8f2289b:
identical.

Counts: **24 found, 17 fixed, 3 for the owner (one is the coordinator's file), 4 left as they are.**

## Fixed (17)

| Lesson | Found | Now |
|---|---|---|
| sales-1 | All five phrases assumed a job today (backlog): «¿Cuál es tu trabajo hoy?», *I work with customers*, *I work {where}*, *I sell {product}*. Nothing true for someone retired, out of work or studying | p1 *I'm {role}.* asked «¿Qué trabajo haces, o hacías?» (same eight roles; the tip `a-with-jobs` moves to p1); p2 *I'm {status}.* «¿Cuál te describe mejor hoy?»: *in sales, in retail, in customer service, my own boss, an employee, retired, looking for work, a student* (Spanish in the option, as `daily-life-1` and `trades-1`); p3 *I like {like}.* (unchanged slot, still reused in 4); p4 *I'm good with people.* «Soy [bueno/a] para tratar con la gente.»; p5 *My name is {name}.* «Me llamo {name}.», the customer-service opening. `where` is now first asked in 51 (and then replaced there, below); `product` is gone. q2 *Are you working now?*, q3 *What do you like?*; title «Me presento: ventas y atención» |
| sales-2 | p1 *I help customers all day*, «Mi trabajo es…», «Siempre hay mucho trabajo», *I sometimes work {late…}*; `off` had no answer for someone not working | p1 *I'm {with customers / on my feet / on the phone / at the store / out / at home / busy} all day.* «Paso todo el día…»; `off` gains *now* «ahora» (copied into 13: *Do you work now? No, I don't. I don't work now.*); p3 «Es un trabajo {feel}.», asked «Para ti, ¿cómo es el trabajo con clientes?» (copied into 41); p4 *It's always busy.* «Siempre hay mucho movimiento.» (the `busy` slot went: a fifth slot, and "when is it busy" returns in 11 and 19); p5 *I sometimes {work late / work overtime / work on Sundays / work on holidays / sell things online / sell at markets / help at home}.*; *work* taught here, *help* in 3, *good, with, people, My name is* in 1 (and out of 15, 17, 19) |
| sales-3 | `goal` had nothing for someone looking for work; «¿Qué le ofreces más seguido a un cliente?» assumed serving today | *find a job* «encontrar trabajo» (copied into 51); «¿Qué le ofrecerías a un cliente?» |
| sales-51 | p3 *Today, I work {where}.* was false for anyone not working and, with *find a job* in p5, gave *Today, I work at a store… One day, I hope to find a job.* | *Today, I'm {status}.* «Hoy {status}.» (sales-1's slot: *Today, I'm retired.*, *Today, I'm looking for work.*); q3 *What about today?* «¿Y hoy?»; the `fill_gap` and the goal follow |
| sales-19 | p5 *My day off is {Monday … Sunday}* (backlog, writer's doubt 5): no true answer for a vendor who works every day | *What's your day off?* «¿Cuál es tu día libre?», reply *It's Sunday.* «El domingo.»; goal |
| sales-29 | q3 *Where are you?* expected every learner to say *I'm at work now.* during the class | *I'm {at home / at work / on the bus / on the metro / at the store} now.* «Ahora estoy…», as p2 already offers *studying English* |
| sales-15 | No Perú and no Haití in «¿De qué país eres?» (writer's doubt 4) | added with their accents in the English line too, as `driving-15` (`pe-RU`, `JEI-ti`); Cuba out of the list (it can be typed) |
| sales-10 | q1 *Did you work yesterday?* was answered by *I didn't work {on Sunday / last week…}* | *Did you work every day?* «¿Trabajaste todos los días?» |
| sales-4 | *I work with customers because I need it.*: not how it is said | *because I need to* («porque lo necesito») |
| sales-7 | *a few customers* glossed «pocos clientes» (few, not a few) | «unos pocos clientes» |
| sales-8 | p5 *It was busy last week at work.* | *It was {busy} at work last week.* |
| sales-23 | *We always talk about the family.* (whose family?) | *family* («de la familia»), as trades-39 |
| sales-25 | *Once a week, I count everything.* for «hago inventario» | *count the stock* |
| sales-49 | *I started this job this year.* | *last month* «el mes pasado» |
| sales-29 | hunt gloss «vuelvo altiro» | «ya vuelvo» |
| sales-31 | heard hunt *just looking* repeated sales-3's and was the lesson's own reply | *on sale* «en oferta» |
| sales-6 | title «Yo y mi trabajo con clientes» | «Yo y el trabajo con clientes» |

## Backlog items, judged

- **Sessions 1 to 3 assume a current job.** Fixed (above). Read in order, a cashier says *I'm a cashier. I'm in retail.
  I like helping people. I'm good with people. My name is Camila.*; a retired salesperson *I'm a salesperson. I'm
  retired. … I'm at home all day. I don't work now. It's a hard job.*; someone looking for work *I'm looking for work.
  … I want to find a job.* Every phrase of the changed lessons was filled with every option of its slot on the page's
  own logic (`valuesFor`, `fillItem`; He and She): 690 lines, none with a bracket or a slot left open.
- **sales-19 p5, a day off.** Fixed (above).
- **Weeks 1 to 4 (sessions 1 to 19):** no `sound`, no note on how a word is said, no "say it right" framing. One sound
  in the strand, `final` on *likes* (21), from the short list of weeks 5 to 8.
- **Saved answers:** an option renamed (2 `extra`, 23, 25, 49) only makes the page ask that question again (`P.ask`
  keeps a slot whose saved value matches no option); slots taken out (1 `where`, `product`; 2 `busy`; 19 `dayoff`) are
  simply not asked; Cuba, out of 15's list, still works as a typed country. `role`, `like`, `goal` and `feel` keep
  every option, so the answers reused in 4, 13, 41, 49 and 51 stay valid.

## Left as they are (4)

- sales-5 p5 *They're {group}.* right after the person of the lesson: the question just asked «¿Cómo son tus clientes?»,
  and it is p5.
- sales-33 q2 *Is that everything?* answered by *Thank you. Have a nice day.*: a customer says it too.
- sales-41 p2 *I think my job is busy.*: the answer reused from 2, where *It's a busy job* is natural; kept for one slot.
- sales-13 p1 *Yes, I do. I'm {role}.* to *Do you work here?*: the best line for a worker at the counter; the learner
  who is not working is the owner's question 1.
- The writer's other doubts (5 p4, 23 p1, 37 p5, 45 p1 «Yo reviso el precio», 49 *this job*, the respellings): agreed.

## Read and found sound

- Units follow `docs/course-plan.md` 2.1 row by row: 13/15 asking back and repair; 17/19 prices in pesos, hours, days,
  months, a discount; 21/23 the third person about `mate` only (copied from 5 into 21, 23 and 39); 25/27 the working
  day; 29/31 *-ing* and a call; 33/35 asking politely and the till; 37/39 the last working day in order and the
  person's past; 41/43 feelings and opinions; 45/47 offers, plans, comparing; 49/51 the story. `listen` in 35, 39,
  43, 47 and 51, the right answer first; every question from unit 4 has a short reply.
- The spiral works on the learner's own answers: *I like {like}* (1) → *I really like {like}* (4); *I want to {goal}*
  (3) → *One day, I hope to {goal}* (51); *I'm {role}* (1) → *Yes, I do. I'm {role}* (13) → *Now I'm {role}* (49);
  *I'm {status}* (1) → *Today, I'm {status}* (51).
- Chilean Spanish: «feriante», «boleta», «sencillo», «vuelto», «la micro», «paradero», «armo el puesto», «mercadería»,
  «hora de colación», «harto», «¿Qué día te acomoda?», «Ya, chao», «más rato»; nothing from Spain.

## For the owner (3)

1. **Sessions 4 to 51 still assume a current job** (that is what the topic is): a learner who says in 1 or 2 that they
   are retired, looking for work or studying meets *I start at…* (7), *I worked {when}* (9), *Do you work here? Yes,
   I do.* (13, beside their own *I don't work now*). *Recommendation:* the gate for job topics that office and driving
   proposed, before session 4: «¿Trabajas en esto hoy?» Sí / Ya no / Todavía no; anything but «Sí» continues in
   `daily-life` after session 3.
2. **Roles the keywords promise but the list lacks:** «promotor/a», «reponedor/a», insurance («seguros») are routed to
   `sales` by the catalogue, and `role` is full (eight). *Recommendation:* keep for now; if promoters matter, *a
   promoter* «[promotor/a]» in place of *a supervisor* (kept in the list until then, since live answers use it).
3. **For the coordinator, `tools/site/topics.json`:** the sales page says «tu cargo, dónde trabajas, qué vendes» and
   «contar qué vendes»; sessions 1 to 3 now say the role, how the learner stands with work today, what they like and
   their name. Its quoted phrases still build (`node tools/site/build.js --check`): `sales-1/p1` now shows *I'm a
   salesperson.* and `sales-2/p1` *I'm with customers all day.* (first options). The audio of the new phrase texts of
   1, 2, 19, 29 and 51 is not recorded yet; the page uses the phone's voice until it is.

## Checks run

`python3 tools/validate_content.py --complete` and `--complete sales`: OK. `python3 -m unittest tools/test_units.py`:
OK. `node tests/logic.test.js`: 27 passed. `node tests/notice.test.js`: 11 passed (every lesson's tip, sales
included). `node tools/site/build.js --check`: OK.
