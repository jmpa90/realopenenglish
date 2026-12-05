# data-science: writer notes (5 Dec 2026)

The writer's notes for `data-science` week 3 (13, 15) and the topic strand of units 4 to 12 (17, 19 … 51): twenty
lessons, read three times from `--render data-science` and the JSON (a 68-year-old Chilean with no English, a Chilean
English teacher, a course designer). Sessions 1 to 12 are untouched; the catalogue's `sessions` stays 12.

## What the strand is

English for a person who works or studies with data, at beginner level: the hours and meetings of a week (17), the
numbers of the job with *percent* (19), a person they work with (21, 23, 39), a day and a week (25, 27), what they are
working on and a video call (29, 31), asking in a meeting (33, 35), yesterday in order (37), how they feel before
presenting (41), **explaining a result** (43), plans and comparing (45, 47), and their story with data (49, 51).

The lines a data person meets in real meetings are the spine: *I'm sharing my screen. Can you see my screen? Sorry, I
can't hear you. I'd like to ask a question. Can you repeat that, please? I'd like to go back to the first chart. Here
you can see the results. The number is up this month. I think the results are clear. Maybe we need more data. I'll
send you the link. Can you make it bigger, please?*

## Nothing assumed about seniority or employer

- The role slot of session 1 already has *a student*; every later lesson reads right for a student, a junior and a
  lead. Questions say «trabajas o estudias» (17, 19) and the person of the topic is «alguien con quien trabajas o
  estudias» (the `mate` slot of session 5, copied into 21, 23 and 39).
- No company, no salary, no title above another. *My first job* is asked of the other person (51 p4), never stated
  by the learner; the learner's own start is *My first tool was {Excel / a calculator / pen and paper…}*.
- 49 p1 *I started to work with data {this year … thirty years ago}*: *this year* is first, for someone who is starting.
- 19 p2 *I'm in meetings {ten … eighty} percent of the time* is «lo más cercano»; there is no zero.
- 47 p2 *I think {Python / SQL / … / nothing} is easier than English*: *nothing* is there for the learner who finds
  English the easy part.

## Choices the owner should know

1. **Week 3 written too (13, 15).** The brief allowed it "if `--complete` needs it". The validator lets unit 4 stand
   only on sessions 1 to 12 and the strand's own earlier lessons, and with 13 and 15 missing it stops checking the
   strand's re-use rule; so I wrote them: 13 short answers and *And you?*, 15 *Sorry? Slowly, please.* and *I don't
   understand {this chart}*.
2. **`percent` is above level** (B1 in CEFR-J, taught in unit 4), recorded with its reason in
   `content/lexicon/u04-data-science.json`. A data person cannot explain a number without it. The same file records
   `data` (B2 in the list), which sessions 1, 2 and 9 already teach: three old warnings are gone.
3. **One sound only,** `final` on *makes* (21), where the *-s* changes who the sentence is about. Weeks 9 to 12 have
   none; left for the pronunciation pass.
4. **The numbers themselves are never in `words`.** They arrive as slot options (hours, percent, people, years), as
   the unit 4 rows ask. So the `listen` scripts avoid numbers.
5. **43 p2 *The number is {up / down / the same…} this month*** asks the learner to «piensa en un número que sigues».
   It is the only phrase about a result, and it is about *their* number, not a real one. Someone who follows no
   number can still pick one (*the same*, *very good*).
6. **37 p1 *Yesterday, I had {…}*** has *a day off* among the options; the next slot then asks about «tu último día
   de trabajo», so the lesson still reads true the day after a holiday.
7. **«juntos»** in 23 p5 *We work together.* follows the course-wide convention noted in the cooking review.
8. **33 p4 *Excuse me, where is {the meeting room…}?*** is the one line outside the screen: a new office or a
   visit. Kept because *Excuse me* and *where is* are the unit's own forms.
9. **Respellings I chose** (not in the shared lexicon; no CMUdict warning): *percent* `per-SENT`, *uses* `IU-sis`,
   *sharing* `SHE-ring`, *easier* `II-si-er`, *bigger* `BI-guer` (in my lexicon file), and in options or heard lines
   *thesis* `ZII-sis`, *strange* `streinch`, *calculator* `KAL-kiu-lei-ter`, *puzzles* `PA-sols`.

## Unsure, for the reviewer

- **41 p3 *I want to learn, so I {study every week / ask a lot / read a lot / watch videos / take courses / practice
  every day}.*** True for anyone taking this course, but it is the least "data" phrase of the strand.
- **47 p5 *Sure. I'll make it bigger.*** answers p3 of the same lesson (*Can you make it bigger, please?*): the
  learner learns both sides of one exchange. A reviewer may prefer two different exchanges.
- **19 p4 *How much is it?*** has no slot and no data word; the scene of the tip is the price of a data course.
- **35 p3 «la diapositiva anterior»** for *the last slide*: «lámina» and «slide» are also said in Chile.
- **21 `mtool`** is a plain choice (with *many tools*), not a free brand name like `tool`: a name slot and a free
  text slot together pass the 48-character limit of a phrase.

## Self-review fixes made before the push

- 13: the lesson had two questions and a reaction, so only two phrases could be answered in the dialogue; p4 is now
  the statement *Yes, I use {tool} every week.*
- 35: «volver a el primer gráfico»; the preposition moved into the options («al primer gráfico», «a la tabla»).
- 37: *Then I found a good idea* (not English) became *the cause*; *a lot of meetings* became *many meetings*.
- 43: *a little up* became *up a little*.
- 33 and 35 ended with the same heard question (*Is that all?*); 33 now asks *Is it OK now?*
- 41 and 43 both had *What do you think?*; 41 p4 is now *How do you feel about your work?*
