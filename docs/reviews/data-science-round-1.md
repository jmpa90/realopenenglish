# data-science: independent content review, round 1 (5 Dec 2026)

Independent reviewer, after the writer finished week 3 and the topic strand of units 4 to 12. All 32 lessons (1 to
51) read in order with `--render data-science` and the lesson files (slots, words, tips, replies, `listen`,
exercises), three times: as a 68-year-old Chilean with no English, as a Chilean English teacher, and as a course
designer. Also checked: the writer's notes, the review backlog (41 p3, 47 p5, 19 p4, and the rule for every job topic:
sessions 1 to 3 must not assume a current job), and what the tests pin in `data-science-1` (the role slot and its
«a / an» tip in `tests/notice.test.js`, `tools/test_notice_rules.py` and the walk's sections 7 and 23).

Counts: **29 found, 20 fixed, 9 kept with a reason, 3 for the owner.**

Overall: a good topic. The English is what a data person says in a meeting (*Can you see my screen? Sorry, I can't
hear you. Maybe we need more data. Can you make it bigger, please?*), the Spanish is Chilean («me junto con mi
equipo», «más rato», «¿Quieres partir tú?», «Juntémonos», «Ya. Hablamos mañana.»), the units follow
`docs/course-plan.md` row by row, and weeks 1 to 4 carry no sound and no note on how a word is said. The main problem
was the backlog's: sessions 1 to 3 made every learner say they work with data today.

## Fixed (20)

| Lesson | Found | Now |
|---|---|---|
| data-science-1 | p1 *I work with data.* (fixed) was false for someone retired, looking for work or still wanting to work with data | *I like to work with data.* «Me gusta trabajar con datos.»; *to work with* taught as one chunk (the core keeps five new words) |
| data-science-1 | The role had nothing for someone retired | adds *a retiree* «[jubilado/a]», copied into 13 and 49 (*Now I'm a retiree.*). *I'm retired* would be more usual, but every option must carry «a / an» for the lesson's tip, and the tests and the walk pin that slot |
| data-science-1 | p4 *I {task} every week.* had nothing for someone who does no data work each week | adds *study English* «estudio inglés», true for every learner |
| data-science-1, 4 | The catalogue sends «ia» and «inteligencia artificial» here, but `like` had no AI | adds *AI* «la inteligencia artificial» |
| data-science-1, 6 | Titles «Mi trabajo con datos», «Mi trabajo en un minuto» | «Los datos y yo», «Yo y los datos en un minuto»; goals to match |
| data-science-2 | p1 *I work with {who}* (a team, clients…) assumed a job | *I like to work {likework}.*: *in a team, in small teams, alone, with people, with numbers, with clients, from home, with my classmates*; q1 *How do you like to work?* |
| data-science-2 | p3 *My work is {how}* (and q2, q3) assumed a job | *My field is {field}.* «Mi área es…», asked «de trabajo o de estudio» («entretenida» agrees with «área»); q2 *What's your field like?*, q3 *Is it hard to work with data?* (41 keeps its own `how`) |
| data-science-2 | p5 *I always check the data.* false for anyone not handling data now | *It's always good to check the data.* «Siempre es bueno revisar los datos.»; *good* is taught here now (out of 5's words); title «Cómo me gusta trabajar» |
| data-science-2, 13 | `dislike` asked «¿Qué no te gusta de tu trabajo?» | «¿Qué no te gusta?» |
| data-science-3 | p3 *I can't always explain my work.* assumed a job | *I can't always explain {what} in English.* «No siempre puedo explicar {what} en inglés.»: the pair with p2 (*I can explain a chart*) is true for every learner; q3 *Can you explain it in English?*; *I can explain* is one chunk and *in English* is new (so 19 no longer lists *in*) |
| data-science-3 | `fill_gap` on p1 offered *work*: *I work to learn Python* also fits | *can* (*I can to learn* is the very mistake the tip shows) |
| data-science-13 | q1 *Do you work with data?* forced *Yes, I do* on someone retired or studying | *Do you like to work with data?* «¿Te gusta trabajar con datos?»; the tip's scene follows |
| data-science-21 | The sound said that without the *s* of *makes* «parece que hablas de ti», which is not so (the subject is there) | «La s del final de makes se dice: es la marca de que hablas de otra persona.» |
| data-science-23 | q1 *What is {mate} like?* was answered by *Alex has a lot of meetings / work* | *What about {mate}?* «¿Y {mate}?» |
| data-science-25 | The tip's `why_es` quoted 2's old *I always check the data* | «Always» y «never» van en el mismo lugar |
| data-science-27 | Same title as the checkpoint 12 («Mi semana de trabajo») | «Una vez a la semana» |
| data-science-29 | «¿En qué estás trabajando estos días?» had no true answer for someone not on a project; the reply *Sure. No problem.* was the third in the topic | adds *my English* «mi inglés» (*I'm working on my English.*); reply *Yes, call me later.* «Sí, llámame más rato.» |
| data-science-31 | *I'm waiting for a meeting.* | *the meeting* «la reunión» |
| data-science-41 | p5 *Really? I don't think so.* answered q3 *Is English very hard?*: a «Really?» to a question, and it made a beginner say English is not hard | p5 *No, I don't think so.* «No, creo que no.», q3 *Is it a big problem?* «¿Es un problema grande?»; goal «y responder «creo que no»» |
| data-science-49 | `agos` stopped at thirty years: short for an older learner who started young; *I started to work* | adds *forty years ago*, asked «Lo más cercano»; *I started working with data {agos}.* (as office-49) |

## Looked at and kept

- **19 p4** *How much is it?* (backlog): kept. It is the only price question a data-science learner meets in week 4,
  where the course plan asks for prices in pesos (the life strand's 18 and 20 have none); the tip's scene ties it to
  the price of a data course, and a question assumes nothing.
- **41 p3** *I want to learn, so I {study every week / ask a lot / …}.* (backlog): kept. True for anyone taking the
  course, and *so* is the unit's word.
- **47 p5** *Sure. I'll make it bigger.* (backlog): kept. With p3 the learner says both sides of the most common
  request in a screen-share; it is the unit's *I'll* offer.
- **35 p3** «a la diapositiva anterior» for *the last slide*: kept; «lámina» is also said, «diapositiva» is understood
  everywhere.
- **15 p5** *I work {place} this week.* with `place` asked «la mayoría de los días» (7's slot): kept; *usually* is
  a word of unit 6.
- **17 p3** *I work {hours} hours a day.* asked «trabajas o estudias»: kept; a student's study counts as work, and
  *I work or study* would cost a word the unit does not have.
- **5 p4** *{poss} work is very good.*: p4, a compliment; dropping it loses *His / Her*.
- **33 p1** *I'd like to ask a question.* and **35 p4** *Can I ask a question?*: two ways to ask for the floor in one
  unit, both meeting staples.
- Respellings: no CMUdict warning for data-science; the new forms *ri-tai-RII*, *ei-AI* (letters), *fiild* and *in
  IN-glish* follow spec 3.3 and the lexicon. The `above_level` reasons for *percent* and *data* hold.

## For the owner

1. **Sessions 4 to 52 still speak of a working learner** (4 why I work with data, 7 my meetings, 9 to 11 my last week
   at work, 17 to 47 meetings, reports and screens). Sessions 1 to 3, 13 and 49 are now true for someone retired,
   studying or looking for work. *Recommendation:* the trades review's proposal, one gate for all job topics before
   the first class («¿Trabajas en esto hoy?»), decided once for the ten topics.
2. **The sharing picture is stale:** `assets/og/tema-ciencia-de-datos.png` shows *I work with data.*, the old p1,
   which the topic page (`tools/site/topics.json`, `data-science-1/p1`) now shows as *I like to work with data.*;
   `data-science-2/p5` there is now *It's always good to check the data.* *Recommendation:* the site's owner reruns
   `node tools/site/og.js` for «ciencia-de-datos».
3. **«I'm a retiree»** in place of the more usual *I'm retired*: the role slot of class 1 must keep «a / an» before
   every option (its tip, `tests/notice.test.js`, `tools/test_notice_rules.py`, walk 23). *Recommendation:* keep it;
   if the owner prefers *I'm retired*, it needs a status slot of its own as in trades-1, in place of one of class 1's
   four slots (`like` is the one to give up).
