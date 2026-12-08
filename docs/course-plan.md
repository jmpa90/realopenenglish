# Course plan: twelve weeks of daily classes

Status: **week 3 built and written, for the owner to read before anything is written at scale** (section 9). Written
3 Dec 2026 at the owner's request, after testers showed that a steady learner finishes today's content in one to two
weeks. It extends `docs/content-plan.md` (the twelve-session spine) and obeys `docs/north-star.md`; where they differ,
the owner decides (section 8).

## Decisions (3 Dec 2026)

The owner answered section 8.2; the coordinator took the plan's default for the rest.

| # | Question | Decision | By |
|---|---|---|---|
| 1 | Rhythm | Six classes a week, one day off (the rest card). "Week" is a label, never a calendar | owner |
| 2 | Grammar after unit 2 | Third person *-s* from unit 5, only about people the learner named; questions in the core from unit 3; *I'd like* and *I'll* as chunks at 8 and 11 | coordinator (default) |
| 3 | Who pays for hand-written lessons | Written by authoring agents in work sessions: no API spend | coordinator |
| 4 | Depth first | `soccer`, `family`, `cooking` | owner |
| 5 | Generated topics past session 3 | The generator writes only the topic strand of interest topics, one unit ahead, at most US$ 2 a unit. Built 5 Dec 2026: a learner's page asks for the week after theirs (`docs/lesson-generator.md`, "Past session 3") | coordinator (default) |
| 6 | The cap | US$ 20 a month stays. Raised to US$ 50 a month on 5 Dec 2026. From 8 Dec 2026 new topics stop at US$ 35, keeping US$ 15 for the next weeks of the topics learners already have, which keep the whole cap less US$ 2 (`NEW_TOPIC_RESERVE_USD`; docs/lesson-generator.md, "Spend") | coordinator (default, the reserve); owner (US$ 50) |
| 7 | "Semana N" on home | Yes, with no total ("Semana 3", never "3 de 12") | owner |
| 8 | The tutor in "Pregunta tú" | May say short listed English answers: only the replies written in the lesson | coordinator (default) |
| 9 | Relatives in the life strand | A relative who died is handled exactly like a pet that died: never assumed alive, never a "what does X do now" lesson | coordinator (default) |
| 10 | What the owner reads before bulk writing | Week 3 on the page (section 9), before anything else is written at scale | owner |
| 11 | Pronunciation by level (5 Dec 2026) | **Weeks 1–4:** understanding and daring to say things; pronunciation is not a goal: no sound notice, no pronunciation notes, no "say it correctly" framing; the respelling stays only as a quiet aid. **Weeks 5–8:** light intelligibility, only for the few sounds that change the meaning or block understanding. **Weeks 9–12:** some deliberate pronunciation work on the learner's own phrases. The validator holds lessons to it (`sound`, `tools/content_check/limits.py`) and the page shows no sound notice before week 5 | owner |
| 12 | Tu minuto for an older learner (5 Dec 2026) | The week's review (sessions 6 and 12, then "Tu minuto" of every week) takes **at most six** of the week's phrases, spaced across its classes (one a class first, the learner's own words first): three said from memory, three heard with the Spanish hidden, **two questions**, then all six in a row, and the same celebratory close. Under 25 taps and about five minutes (it was 32 steps, 58 taps, about ten). The checkpoint files keep their twelve; the page picks the six (`minuteSet`, `minuteQuestions` in `js/logic.js`; `docs/ux-lesson-player.md`) | coordinator (owner delegated) |
| 13 | «Recuerda» from week 1 (5 Dec 2026, on the owner's "we're at class 6 and it keeps reviewing things from class one") | The start of every class reviews the learner's own **due** phrases from week 1, as from week 4 before: what the tutor or the learner marked (two at most), then due phrases from any topic, three at most and six a day, a phrase answered «Todavía no» first (back in the next class, even the same day), the latest classes' and the ones due longest ago taking turns; the lesson's `review` list only fills in when fewer than two are due, and never with a phrase whose gap has not passed (one learned that day may come back once). A class-1 phrase comes back after its gap, not in every class. Classes 6 and 12 stay as written (`recuerda`, `recuerdaKeys` in `js/review.js`; `tests/review.test.js`) | coordinator |
| 14 | «Recuerda» and Tu repaso over twelve weeks (8 Dec 2026, tester A-5, on the owner's same question) | With the one due longest ago first, the older half of «Recuerda» stayed on weeks 1 and 2 from week 3 to week 7, half the phrases of later weeks never came back and Tu repaso held none of its week's own, though its stamp says «Repasé mis frases de la semana». Now the older half takes the phrases not asked since their class, the newest first (of one class its last phrases first: the first three also come back in Tu minuto), then the ones furthest past their day for their gap (the days since the last answer over the gap: two gaps late is as late for a phrase of week 1 known well as for one of last week answered once); Tu repaso takes four of the week's own (its classes in turns) and two older ones, the ones that waited longest; Tu minuto, within a class, takes one not asked yet first. Limits, saved entries and lengths as before. Twelve weeks, one class a day, always «Me acordé» (`tests/review.test.js`): at three phrases a class every phrase learned before week 12 comes back (16 never did), most twice, each week's alike (about 2.2 times in weeks 1 to 6, where weeks 1 and 2 had 3.7 and 2.7): after a day or two, then days to weeks later, some a third time about a month on; at five, 17 of 230 never come back (74 did), each week's about once, after one to three days: «Recuerda», Tu repaso and Tu minuto have room for about one return a phrase at five a class and two at three (home's «Repaso de hoy», three a day, about doubles it). Weeks 1 and 2 still come back after week 4, about a third as often as before (`duePhrases`, `repasoKeys`, `minutoRefs` in `js/logic.js`) | coordinator |
| 15 | «Repaso de hoy» on home (8 Dec 2026, after the spaced-review round: at five phrases a class A's phrases came back about once) | «En el inicio la invito a hacer el repaso del día: 3 frases, un minuto. Las clases no cambian.» Home invites under the class, never over it: «Repaso de hoy: 3 frases, 1 minuto», one button and «Ahora no», on a day the learner took a class or has none to take (the next week being written, the twelve weeks done), while some phrase is due; once a day, until it is done or «Ahora no» (`invites` in `js/review.js`, `recallInvite` in `js/app/home.js`; walk section 81). What it asks is «Recuerda»'s, within the day's six: after a class, three more than the class took, never its own. Before the day's class nothing is added: the class first, and «Repaso de hoy» stays under «Más opciones». Twelve weeks, one class a day, the invitation taken after each (the twelve-week simulation): at five a class every phrase of weeks 1 to 7 comes back at least twice (2.1 to 2.6 times), after a day or two, then about 13 days later, some a third time about a month after that; 4 of 250 never come back, all from the last week (25 without it). No stamp: it counts as the day's English, as before | owner |

Read with: `docs/content-spec.md` (format, grammar table), `docs/content-authoring.md` (rules and quality bar),
`docs/lesson-generator.md` (paid generation), the tester rounds (what hurt real learners).

## 0. The plan in ten lines

1. **One class a day, about six minutes (the three-phrase core), six days a week; the seventh is today's rest card.**
2. **Twelve units of one week each.** Units 1 and 2 are the existing sessions 1 to 12, unchanged.
3. **Units 3 to 12 each have six classes:** four new lessons, one mid-week review built from the learner's own
   phrases ("Tu repaso"), and a checkpoint built from the learner's own phrases ("Tu minuto").
4. **Two strands.** Two lessons a unit are in the learner's interest (the *topic strand*), two in their life (the
   *life strand*: `family` if they chose it, otherwise `daily-life`). Same grammar in both, the unit's.
5. **The page builds reviews and checkpoints;** nobody writes them. Only the four lessons a unit are authored.
6. **Nobody runs out:** `daily-life` gets all four lessons of every unit first (40 lessons). Every other topic adds
   depth on top; a missing lesson falls back to `daily-life`, as today.
7. **About 275 hand-written lessons in three phases**, by authoring agents with the current validator and reviewer
   loop. API cost: zero for these.
8. **The paid generator only extends generated topics, one unit ahead of the furthest learner,** under the
   "liking, never an assumed life" rule. About US$ 0.6–0.9 a unit, so the cap (US$ 20 then; US$ 50 since 5 Dec
   2026) carries about five generated topics in progress plus about four new ones a month, at US$ 20.
9. **Target at twelve weeks: a solid A1 about their own life and interest,** with first edges of A2 (telling a past
   story, comparing). Listening at real speed comes from daily contact, not from the course, and the site says so.
10. **Engine work:** a longer path with units and strands, a review scheduler over the learner's own phrases, two
    built classes, two new steps (asking back, listening to someone), validator rows. All M or S; none L.

## 1. Target: what the learner can do

The site grades nothing, so every statement is something the learner does on the site or in life, never a score.
"Shown by" says where it becomes visible without a test: the learner's own "me acordé" taps, a checkpoint talk
done, the optional tutor's note, a milestone they record.

| After | Can do (CEFR) | Shown by |
|---|---|---|
| **Week 1** (unit 1, sessions 1–6) | **Pre-A1.** Say 15 to 30 true phrases about themselves and their interest from a Spanish cue: who they are, what they like, their favourite, what they do and do not do, what they want and can do, why, and one person or pet of theirs (*He's / She's*). Hear *Do you like…? What's your favorite…?* and answer aloud with their own phrase. Say six of their phrases in a row (decision 12). | Checkpoint 1 done ("yo en un minuto"); moment `said_it` (each class ends with a sentence to say to someone) |
| **Week 4** (units 1–4) | **A1, entry.** Keep a short exchange going about their interest and family: ask *Do you…? Where…? Who…? How many…?*, answer *Yes, I do / No, I don't*, react *Me too, Really?*, repair *Sorry? Slowly, please.* Say what they did last weekend and how it was in three or four sentences, and what they are going to do. Say and catch, spoken slowly, numbers to 100, ages, times, days, prices in pesos. | Unit 4 talk; the asking-back step done; moment `got_question`; optional tutor class as a real five-minute exchange |
| **Week 8** (units 5–8) | **A1.** Tell about their own people's lives (*Mateo lives in Viña. He plays soccer.*); describe a normal day and what they are doing right now (a phone or video call); get things done politely: order in a café, buy in a shop, ask where something is and how much it is, ask someone to repeat. Understand a short, slow scripted dialogue on their topic with the Spanish hidden. | Listening step without Spanish; moments `read_it`, `real_exchange` |
| **Week 12** (units 9–12) | **A1 solid, first A2 edges.** Tell a one- to two-minute personal story (a day they remember, when they were young) with *first, then, after that*; say how they feel, what hurts, what they think and why; compare two things; make and answer plans and invitations; introduce themselves and their people for two minutes without a cue. Catch whole sentences in slow real content on their topic. | Final talk "mi historia" (recorded on the phone if they want); moments `whole_sentence`, `by_accident` |

Honest limits, said on the site in Spanish when a unit starts: the course makes them able to *say* their own life;
*understanding* English at normal speed comes from the five minutes of daily contact (`docs/content-plan.md` §7).
Twelve weeks is not A2. No level is ever shown to the learner (content-plan §9).

Size: about 52 lessons × 3–5 phrases, so 160 to 260 phrases of their own, and about 330 words and chunks they have
said aloud, with more they recognise.

## 2. The spine

### 2.1 Units

Grammar follows the unit, never the topic, as today. Each unit adds one function and **spirals** five threads that
come back every week in new grammar: *me and my interest*, *why*, *my people*, *what happened*, *what's next*.
A question is heard in one unit and asked by the learner the same or the next unit (recognise first, then produce).

| Unit, week | Sessions | The learner can | New language | Threads it re-uses |
|---|---|---|---|---|
| 1 | 1–6 | introduce themselves and their interest, a person of theirs | the existing rows 1–6 | (existing) |
| 2 | 7–12 | say when, where, how many; was; what they did; going to | the existing rows 7–12 | (existing) |
| 3 "Conversemos de verdad" | 13–16 | ask back and keep a short talk going; repair it | *Do you…? Where / Who / What … do you…?*, *Yes, I do / No, I don't*, *Me too, Me neither, Really?, That's nice*, *them*; repair: *Sorry? Slowly, please. I don't understand.* | likes (1), want/can (3), people (5) |
| 4 "Números y horas" | 17–20 | numbers to 100, age, time, days, months, prices, a phone number | *{name} is seven*, *at seven thirty*, *How much is it? It's five thousand pesos*, *What time…?*, *How old…?* | numbers (7), when (7) |
| 5 "Mi gente hace cosas" | 21–24 | tell about their own people's lives | third person *-s* (*lives, plays, works, likes*), *doesn't*, *Does … ?*; reserved `{he}` (*He / She*), only about a person or pet the learner named | people (5), likes (1) |
| 6 "Mi día" | 25–28 | describe a normal day and a week | *I get up, I have breakfast, I take the bus*; *usually*; *first, then*; *in the morning*; *once a week* | frequency (2), time (4) |
| 7 "Ahora mismo" | 29–32 | say what they are doing now; talk on a call | *I'm watching / cooking*, *now*, *What are you doing?*, *I'm at home* | routine (6) |
| 8 "Pedir y conseguir" | 33–36 | ask for things in a shop, café, pharmacy, the street | *I'd like…*, *Can I have…? Can you…?*, *please, thank you, Excuse me*, *Where is…?* | prices (4), want (3) |
| 9 "Lo que pasó" | 37–40 | tell what happened, in order | about 20 irregular pasts as words (*saw, took, had, came, gave, got*), *first, then, after that*, *ago*; their own people in the past | past (8–10) |
| 10 "Cómo me siento y qué pienso" | 41–44 | say feelings, health, opinions | *I feel…*, *My … hurts*, *I think…*, *I don't think so*, *so* | because (4), *It's* + quality (2) |
| 11 "Planes" | 45–48 | make plans, invite, offer, compare | *Let's…*, *Do you want to…?*, *I'll…* (offers), *better, bigger, more … than* | going to (11), want (3) |
| 12 "Mi historia" | 49–52 | tell their story for two minutes | *When I was young, I…*, *years ago*, *now I…* | all of them |

Rules that change after unit 2 (each needs the owner's yes, section 8, question 2):

- **Third person *-s* enters at unit 5,** only after a name the learner gave or `{he}`. Never a public figure, never a
  result (*Colo-Colo won* stays banned).
- **Questions may sit in the core from unit 3** (up to three a lesson), because asking back is the function.
- **Short reactions** (*Me too. That's nice.*) are allowed from unit 3 as `p4`/`p5`; they are true as answers to
  someone else.
- **`I'd like` and `I'll` enter as chunks** at units 8 and 11. *would, could, should, will* as bare words and the
  present perfect stay out of the twelve weeks.

### 2.2 One unit across very different interests

Unit 9 ("Lo que pasó"), the topic strand, two phrases per interest. Every fact comes from a slot the learner
answered; nothing presupposes a life they did not describe.

| Interest | Topic | Two phrases of unit 9 |
|---|---|---|
| Football | `soccer` (hand-made) | *I watched the game {when}.* (on Sunday, last night…) · *We went to {place}.* (the stadium, my son's house, a bar…) Never the result. |
| Cooking | `cooking` | *I made {dish} {when}.* · *It was {taste}.* (delicious, easy, too salty…) |
| Grandchildren | `family` (life strand) | *{name} came to my house {when}.* · *We {did} together.* (played in the park, watched a movie…) |
| A pet | `pets` (cat-first) | *{petname} slept on my bed {when}.* · *I took {petname} to {place}.* (the vet, the park…; options start with cats) |
| A nurse's job | `health` | *I had a long shift {when}.* · *I helped {count} patients.* |
| Beekeeping | `gen-beekeeping` (generated) | *Yesterday I learned the word "hive".* · *I saw a video about bees.* is **refused** (it presupposes); the learner's own past goes to the life strand |

The same table for unit 5 would read *Mateo plays soccer* (grandchildren), *Luna sleeps all day* (a pet),
*{name} likes {team} too* (football), *{name} cooks on Sundays* (cooking, the person and the day from slots).

## 3. Structure

### 3.1 A unit, day by day

| Day | Class | Content | Written by |
|---|---|---|---|
| 1 | T1, topic strand | the unit's function, introduced in their interest | authors |
| 2 | L1, life strand | the same function about their people or day | authors |
| 3 | **Tu repaso** | six of their own phrases due for review, four of them heard with the Spanish hidden, three questions answered aloud, one question asked back. No new words | the page |
| 4 | T2, topic strand | the function extended (question, negative, a second frame) | authors |
| 5 | L2, life strand | the function applied to their week | authors |
| 6 | **Tu minuto** (checkpoint) | six of the unit's phrases (decision 12): three recalled, three in the listening check, two questions, a one-minute talk built from the six, the optional recording and tutor | the page |
| 7 | rest card | three recalls, the log, "¿Te pasó?" (exists today) | the page |

A class keeps the length the learner chose (three or five phrases). "Week" is a label, not a calendar: a learner
who does two classes a day moves faster; one who skips a day is never "behind" and nothing piles up (section 6).

Units 1 and 2 keep their current shape (five lessons and a checkpoint each); the review class starts at unit 3.

### 3.2 What "class N" means with several interests

- **The position is the session number,** as today (`planNext`): the lowest one not done. It never skips or resets.
- **Each session belongs to a strand.** Topic sessions are taken in the learner's main topic (the one of their last
  topic class, decision of tester round 2 #4); if it lacks that session, in their other topics that have it; else
  `daily-life`. Life sessions are taken in `family` if the learner has it, else `daily-life`.
- **The page chooses; it never asks.** Other topics stay under "Más opciones" as "otra vuelta", the same session in
  another skin, never the way forward.
- **Before a topic that is new to them,** the learner taps through that topic's earlier words (exists today).

### 3.3 Spaced review of their own phrases

Every phrase the learner completes is already kept with a gap that doubles on a hit and resets on a miss
(`recallResult` in `js/logic.js`). The plan uses that one store everywhere:

- the "Recuerda" step of each lesson takes two or three **due** phrases from any topic (the authored `review` list
  becomes the fallback), from week 1 (decision 13): the latest classes' and older ones in turns, the older ones not
  asked yet the newest first, then the furthest past their day for their gap (decision 14);
- Tu repaso and Tu minuto are built from it: Tu repaso, four of the week's own and two that waited longest;
- **at most six due phrases a day**; older phrases with long gaps "sleep" and come back in the unit 12 story;
- a phrase missed twice in a row is offered in Tu minuto with its Spanish visible.

### 3.4 The existing 114 lessons

| Lessons | Decision |
|---|---|
| All 26 topics, sessions 1–3; `formula1`, `data-science`, `pets`, `daily-life` sessions 1–12 | **Keep** as units 1–2. Nothing moves. |
| Checkpoint files (sessions 6 and 12) | **Keep.** Built checkpoints are used from unit 3 on. |
| Three-session topics at sessions 4–12 | Unchanged: they continue in `daily-life`. Phase 2 and 3 write 4–12 for the most wanted topics. |
| `soccer-1` slot `who` | **Rewrite (small):** add "with my grandkids"; every later reuse copies it. Same check for other `who` slots. |
| The "Tu tema llega hasta aquí" line, the end of `daily-life-12` | **Rewrite** to name next week's unit instead of an end. |

### 3.5 The end of a unit

Tu minuto, then: the keepsake (checkpoints already leave one, `docs/avatars.md`); the milestone that fits the unit,
named in advance ("Esta semana puede pasarte: crucé unas frases en inglés con alguien"); "Mis frases" gets a
chapter "Semana N" with their phrases; one line about next week ("La próxima semana: números y horas"); the tutor
offer as today. If they tapped "todavía no" on many recalls, the page offers one "otra vuelta" class first. It never
blocks (content-plan §1: the past is not gated).

## 4. Production

### 4.1 Who writes what

| Set | Lessons | Written by | Phase |
|---|---|---|---|
| `daily-life` sessions 13–52 (topic and life strand) | 40 | authoring agents | 1 |
| `family` life strand 13–52 | 20 | authoring agents | 2 |
| `soccer`, `cooking` topic strand 13–52 | 40 | authoring agents | 2 |
| `soccer`, `family`, `cooking` sessions 4–12 | 27 | authoring agents | 2 |
| `formula1`, `data-science`, `pets` topic strand 13–52 | 60 | authoring agents | 3 |
| Next three most wanted topics (from the profiles' `unmatched` and topic demand): 4–12 and 13–52 | about 90 | authoring agents | 3 |
| **Hand-written total** | **about 275** | | |
| Each generated topic: topic strand 13–52, one unit at a time | 20 per topic | the paid generator | 3 |

Authoring agents work as the overnight run did: batches of 8 to 12 lessons, the brief, the validator, `--render`,
a reviewer, a fixer. Checkpoints and reviews from unit 3 on are built by the page, so no checkpoint files are
written. Life-strand lessons that ask about relatives use a gate, as `pets` does (who the class is about:
grandchildren, children, siblings, nephews; and a relative who died is never read back as alive).

### 4.2 Rules the generator must follow (added to the current ones)

1. **Only the topic strand, from unit 3.** Sessions 4–12 and the whole life strand stay in `daily-life` for
   generated topics. The learner's own past, people and plans come only from hand-written lessons with slots.
2. **Liking, never an assumed life** (the owner's rule, unchanged): opinions, wishes with a slot that makes them
   true (*I {want} to see a hive*), questions to ask another fan, and plain general facts (*Bees live in a hive.*,
   unit 5 on: third person about things, never about people).
3. **Past and future only about the class itself:** *Yesterday I learned the word "hive".*, *I'm going to learn
   more words about bees.* Never *I saw / went / made / watched…* about the interest.
4. **No numbers, records, prices, dates or people of the real world** in facts; the reviewer rejects a fact a
   person in the field could dispute.
5. **The unit's grammar and words only;** at least half of each lesson's phrases re-use words of earlier sessions.
6. **One unit per job (two lessons),** written when the first learner of that topic starts the unit before it.

### 4.3 Validator checks to add

- Grammar rows for units 3–12: openers, the unit each word is allowed from (*does, doesn't, -s* verbs at 5,
  *I'd* at 8, *I'll*, *Let's*, *than* at 11), "must contain" per unit; *-s* verbs only after a learner-given name
  or `{he}`; questions in the core from unit 3.
- A `strand` per session (from the session number) and fallbacks: `daily-life` complete for every unit written.
- Re-use: at least half the phrases of a lesson use words of earlier sessions of the topic or of `daily-life`;
  a per-unit cap of new words (about 24).
- No phrase identical to one of an earlier session (a spiral re-uses words, not sentences).
- Generated topics: `check_assumed_life` extended to past verbs and *We …*, and the class-only past of rule 3.
- The new step fields (asking back, listening) use only taught words, plus at most two glossed ones.
- A reaction phrase (*Me too.*) only as `p4`/`p5`, from unit 3.

### 4.4 Review loop and what the owner reads

1. Author agent: validator, `--render`, `--prompt`, report with doubts (as today).
2. Reviewer agent, a different run from the author: the authors' checklist plus four new items: the unit's can-do
   is reachable from the lesson; a spiral thread returns; nothing presupposes a life; would an older beginner with
   zero English follow the tip?
3. Fixer, CI green, `tests/live_check.js` against the published site.
4. **The owner reads:** this plan; the rendered unit 3 of `daily-life`, `family` and `soccer` before anything else
   is written at scale; afterwards one lesson per unit of his choice. He approves any change to a "never" rule.
5. A teacher tester (like r2d) every four units; a learner tester aged 60+ walks week 3 live before unit 5 is
   written at scale.

### 4.5 Cost

Hand-written lessons are written in agent work sessions and **cost nothing under the API cap** (assumption, section
8, question 3). The generator, from `docs/lesson-generator.md` and the one real job (US$ 1.53 for sessions 1–3 with
one repair; Opus 5.5 at US$ 4 in, 20 out, 0.20 cache read per million tokens, a one-hour cache write at twice the
input price):

| Job | Estimate |
|---|---|
| A new generated topic (sessions 1–3, today) | US$ 1.0–1.5 |
| One unit of a generated topic (two lessons): cache write of the 34k prompt ≈ 0.27, writing ≈ 0.2–0.3, review ≈ 0.1–0.2, repairs on average ≈ 0.1–0.2 | **US$ 0.6–0.9** |
| A generated topic over the whole path (ten units) | US$ 6–9, spread over ten weeks |
| Under US$ 20 a month (the cap until 5 Dec 2026; US$ 50 since, about two and a half times this) | about four new topics (≈ 5) plus about five generated topics in progress (≈ 15) |

Two levers if demand grows: the Message Batches API halves the price, and a unit written a week ahead can wait for
it; jobs started within the same hour share the cached prompt. At the cap, learners get `daily-life` for the topic
strand: they never run out; the job runs on the 1st. `TOPIC_BUDGET_USD` (8) becomes a per-unit budget (2).

## 5. Engine changes (sizes only; nothing built here)

| # | Change | Size | Why |
|---|---|---|---|
| E1 | **Path of 52 sessions in 12 units with strands:** `SESSIONS` and the validator's limit, `planNext` picks per strand with the fallbacks of 3.2, "Semana N" on home (no total, no countdown), unit chapters in "Mis frases" | M | nothing else works without it |
| E2 | **Review scheduler over own phrases:** due phrases from any topic feed "Recuerda"; six a day at most; sleeping phrases; compact storage so 260 phrases and 72 classes fit the 30 kB profile (`fitProfile`) | M | the review cadence; profile size is the hidden risk |
| E3 | **Tu repaso,** a class built from the scheduler with existing step screens | M | day 3 of every unit |
| E4 | **Tu minuto,** a checkpoint built from the learner's phrases of the unit and five questions from its dialogues; the one-minute talk shows their phrases in order | M | day 6; no checkpoint files to write |
| E5 | **Validator rows 13–52,** reserved `{he}`, strands, the checks of 4.3 | M | authors cannot start unit 5 without it; units 3–4 need only the rows |
| E6 | **"Pregunta tú" step:** the page asks, the learner answers, the learner asks back, the page answers with a listed line (*Yes, I do. Me too.*) | M | unit 3's function; also the tutor's |
| E7 | **"Escucha a alguien" step:** a three- to five-line scripted exchange between two voices, built from words they know, Spanish hidden, then one tap "¿De qué hablaron?" | M | the week 8 can-do; the north star |
| E8 | **Generator per unit:** unit-ahead jobs, per-unit budget, rules 4.2, optional batches | M | generated topics past session 3 |
| E9 | **Hand-off:** the welcome names the unit; the tutor may say the listed answers in English during "Pregunta tú" | S | tutor classes from unit 3 |
| E10 | **Coming back after two weeks or more:** Tu repaso first, then the class they were at | S | a gap must not become a wall |

Order of need: E1, E2, E5 (units 3–4 rows), E3, E4, E6, then E7, E8, E9, E10.

## 6. Risks for an older beginner with zero English

| Risk | Guard in this plan |
|---|---|
| **Overload** (tester r2a: dense tips, many notes) | Three phrases a class by default; at most five new chunks in the core; one tip; reviews capped at six a day; units 5 (*-s*) and 9 (irregular pasts) spread their new forms over four lessons, one form a lesson |
| **Pace too fast** | No calendar: "Semana 3" is where they are, not where they should be; a missed day adds nothing; Tu repaso every third class; "otra vuelta" offered after a weak Tu minuto |
| **Falling behind, then quitting** | No streaks, no "behind", no counts (decisions of 3 Dec); after a gap, E10 |
| **Boredom** (the same frames for twelve weeks) | Every phrase about their own people and interest; new step types at units 3 and 8; the threads change grammar each week; real content links and the word hunt every class |
| **Confusion when grammar changes** (*he plays* after weeks of *he's*) | Introduced only about people they named; the tip contrasts with Spanish, never names the rule; the Spanish gloss always shown until they hide it |
| **Grief** (a grandchild far away, a relative who died) | Life-strand gates like `pets`; past and plans always through options that include "no"; a relative who died is never read back as alive |
| **Shame about speaking** | Nothing graded; "Lo dije en voz alta" always available; the tutor stays optional; unit 3 teaches repair (*Slowly, please*) so a real exchange can fail gently |
| **Hearing and eyesight** | Existing settings (rate, text size); the listening step can be replayed and shown in writing |
| **The course feels like school** | Each unit is named by what they will be able to say, never by grammar; the end of a unit is a keepsake and a moment, never a grade |

## 7. A worked week: unit 3 for one learner

The learner (the invented sample persona of section 9): zero English, three phrases a class. In units 1–2 he chose `soccer` (team Colo-Colo) and
`family` (he wrote "mis nietos"; the gate prefilled grandchildren). He has two grandchildren; one is Mateo.
Phrases are shown with every slot filled as he would see them; options are listed once. Respellings use the shared
lexicon; *them* `dem`, *that's* `dats`, *tell* `tel`, *grandson* `GRAND-san`, *granddaughter* `GRAND-do-ter` are new
and follow spec 3.3. Grammar: unit 3. This assumes `soccer` and `family` have their unit 3 (phase 2); without them, days 1, 2,
4 and 5 come from `daily-life` with the same frames.

### Day 1, Monday: `soccer-13` "¿Y a ti te gusta?" (topic strand)

Slots: `team` and `who`, copied from `soccer-1` (`who` with the new option "with my grandkids", "con mis nietos").

| | English | Spanish | Respelling |
|---|---|---|---|
| p1 | Yes, I do. I love soccer. | Sí. Me encanta el fútbol. | ies, ai du. ai lav SA-ker |
| p2 | I'm a Colo-Colo fan. | Soy hincha de Colo-Colo. | aim a ko-lo-KO-lo fan |
| p3 | And you? Do you like soccer? | ¿Y a ti? ¿Te gusta el fútbol? | and iu. du iu laik SA-ker |
| p4 | I watch the games with my grandkids. | Veo los partidos con mis nietos. | ai uach de gueims uiz mai GRAND-kids |
| p5 | What team do you like? | ¿Qué equipo te gusta a ti? | uat tiim du iu laik |

New words: *Yes, I do* (sí; note_es: "se responde con el mismo do de la pregunta"), *I love* (me encanta), *a … fan*
(hincha de…), *Do you like…?* (¿te gusta…?), *What team* (qué equipo).
Tip: "En español la pregunta se nota en la voz. En inglés empieza con *Do*: *Do you like soccer?* Para responder
que sí, se repite el *do*: *Yes, I do.*"
Pregunta tú (E6): the page says *I like soccer.*; he asks p3; the page answers *Yes, I do. Me too.*
Hunt: *fan* · *Do you like…?* · heard only: *What a goal* ("¡qué golazo!").

### Day 2, Tuesday: `family-14` "Mis nietos" (life strand)

Slots: `gknum` "¿Cuántos nietos tienes?" (two grandkids, three, four, five, six grandkids, a lot of grandkids:
"dos nietos" … "muchos nietos"); `seewhen` "¿Cada cuánto los ves?" (every day, on Sundays, on weekends, every month,
on vacation, sometimes). A learner with one grandchild gets the variant `one` with *him / her*.

| | English | Spanish | Respelling |
|---|---|---|---|
| p1 | I have two grandkids. | Tengo dos nietos. | ai jav tu GRAND-kids |
| p2 | I see them on Sundays. | Los veo los domingos. | ai sii dem on SAN-deis |
| p3 | Do you have grandkids? | ¿Tienes nietos? | du iu jav GRAND-kids |
| p4 | How many do you have? | ¿Cuántos tienes? | jau ME-ni du iu jav |
| p5 | I love my grandkids. | Quiero mucho a mis nietos. | ai lav mai GRAND-kids |

New words: *them* (los, las; note_es: "va después de la acción: *I see them*, los veo"), *Do you have…?* (¿tienes…?),
*How many* (cuántos, cuántas).
Tip: "*them* va después: en español «los veo», en inglés «veo los»: *I see them*."
Hunt: *grandkids* · *How many* · heard only: *Grandpa* ("abuelo", what a grandchild calls him).

### Day 3, Wednesday: Tu repaso (built by the page)

His due phrases this day (from the scheduler): *I like soccer.* (soccer-1), *My favorite team is Colo-Colo.*
(soccer-1), *I miss my grandkids.* (family-1), *It's fun to be with my family.* (family-2), *I'm a Colo-Colo fan.* and
*I have two grandkids.* (this week). Steps: recall six from the Spanish; hear four with the Spanish hidden; the page
asks *Do you like soccer? Do you have grandkids? What team do you like?* and he answers aloud; he asks *And you?*
and the page answers *Me too.* About five minutes, no new word.

### Day 4, Thursday: `soccer-15` "¿Dónde y con quién?" (topic strand)

Slots: `where` "¿Dónde ves los partidos?" (at home, on TV, on my phone, at the stadium, at my family's house: "en la
casa", "en la tele", "en el celular", "en el estadio", "en la casa de mi familia"); `play` "¿Juegas fútbol?" (play
soccer, play with my grandkids, don't play soccer: "juego fútbol", "juego con mis nietos", "no juego fútbol").

| | English | Spanish | Respelling |
|---|---|---|---|
| p1 | Where do you watch the games? | ¿Dónde ves los partidos? | uer du iu uach de gueims |
| p2 | I watch them on TV. | Los veo en la tele. | ai uach dem on ti-VII |
| p3 | I play with my grandkids. | Juego con mis nietos. | ai plei uiz mai GRAND-kids |
| p4 | Do you play soccer? | ¿Tú juegas fútbol? | du iu plei SA-ker |
| p5 | Really? That's great. | ¿En serio? Qué bueno. | RII-li. dats greit |

New words: *Where do you…?* (¿dónde…?), *on TV* (en la tele), *I play* (juego), *Really?* (¿en serio?),
*That's great* (qué bueno).
Tip: "Para preguntar dónde, cuándo o qué, la palabra va primero y después el *do*: *Where do you watch the games?*"
Repair line taught in the dialogue step: *Sorry? Slowly, please.* ("¿Perdón? Más lento, por favor.", `SA-ri. SLOU-li, pliis`).
Hunt: *Where* · *Really?* · heard only: *Let's go* ("¡vamos!").

### Day 5, Friday: `family-16` "Te cuento de Mateo" (life strand)

Slots: `gkname` (name, person) "¿Cómo se llama uno de tus nietos o nietas?", then "¿él o ella?" for `{pron}`;
`gkrel` (grandson, granddaughter: "nieto", "nieta"); `gkdo` "¿Qué hacen juntos?" (play soccer, go to the park,
watch TV, cook, play games, eat ice cream: "jugamos fútbol", "vamos al parque", "vemos tele", "cocinamos", "jugamos
juegos", "comemos helado"); `gkis` (funny, sweet, smart, active, curious, calm: "divertido/a", "cariñoso/a",
"inteligente", "activo/a", "curioso/a", "tranquilo/a").

| | English | Spanish | Respelling |
|---|---|---|---|
| p1 | I want to tell you about Mateo. | Te quiero contar de Mateo. | ai uant tu tel iu a-BAUT Mateo |
| p2 | He's my grandson. | Es mi nieto. | jiis mai GRAND-san |
| p3 | We play soccer together. | Jugamos fútbol juntos. | ui plei SA-ker tu-GUE-der |
| p4 | He's very funny. | Es muy divertido. | jiis VE-ri FA-ni |
| p5 | That's nice. | Qué lindo. | dats nais |

New words: *tell you about* (contarte de), *grandson / granddaughter* (nieto, nieta), *together* (juntos),
*That's nice* (qué lindo).
Tip: "Con *We* la acción no cambia: *We play, We cook*. En español sí: jugamos, cocinamos."
Author's doubt to report: "juntos" is "juntas" when both are women; the validator needs a marker for the learner
plus the named person.
Hunt: *together* · *grandson* · heard only: *I love you, Grandpa*.

### Day 6, Saturday: Tu minuto (built by the page)

Six of his phrases (decision 12), one from each class of the week first: three recalled, three in the listening
check with the Spanish hidden; two questions asked aloud (*Do you like soccer? Who is Mateo?*); then the one-minute
talk, the six shown in order. (Written before decision 12, the talk below was twelve phrases long:)

> *Yes, I do. I love soccer. I'm a Colo-Colo fan. I watch the games on TV, with my grandkids. I have two grandkids.
> I see them on Sundays. I want to tell you about Mateo. He's my grandson. We play soccer together. He's very
> funny. And you? Do you like soccer?*

The optional tutor class asks the same and answers his questions with listed lines. The checkpoint keepsake. The
moment named for this week: "Crucé unas frases en inglés con alguien", with a suggestion that fits him: ask Mateo,
who studies English at school, *Do you like soccer?*

### Day 7, Sunday: rest card

Three recalls from "Mis frases", the two-tap log, "¿Te pasó?" with *fan*, *How many*, *together*.

## 8. Roadmap and open questions

### 8.1 Phases

The standing rule: **written content stays at least two units ahead of the furthest active learner.**

| Phase | Builds | Done when |
|---|---|---|
| **1. Nobody runs out** (first, about a week: a steady learner reaches session 12 in one to two weeks) | E1, E2, E5 for units 3–4, E3, E4; `daily-life` units 3–4 (8 lessons), then 5–12 rolling; the owner's answers below | a learner at session 12 opens unit 3 and can continue to unit 12 in `daily-life` |
| **2. Personal depth** | E6; `family` life strand, `soccer` and `cooking` topic strand, sessions 4–12 of the three; the week-3 walk by a 60+ tester; a teacher review | the worked week above runs live, in his topics |
| **3. Long tail** | E7, E8, E9, E10; `formula1`, `data-science`, `pets` topic strand; the three most wanted topics; generated topics past session 3 | every published topic has a path to week 12, by hand or by the generator |
| **4. After week 12** | decided with data from phases 1–3 | — |

### 8.2 Open questions for the owner, each with a default that applies if he does not answer

1. **Rhythm:** six classes a week with a rest day? *Default: yes; "week" is a label, never a calendar.*
2. **Grammar after unit 2:** third person *-s* from unit 5 (only about people the learner named), questions in the
   core from unit 3, *I'd like* and *I'll* as chunks at 8 and 11? *Default: yes to all four.*
3. **Who pays for hand-written lessons:** authoring agents in work sessions, outside the US$ 20 API cap? *Default:
   yes; the cap stays for the live generator only.*
4. **Which topics get depth first:** *Default: `soccer`, `family`, `cooking` in phase 2, then the topics learners
   asked for most, read from the profiles after two weeks.*
5. **Generated topics past session 3:** topic strand only, liking-only, one unit ahead, US$ 2 a unit at most?
   *Default: yes, with the Batch API once more than three topics are in progress.*
6. **The cap:** keep US$ 20 a month? *Default: keep it; at the cap learners get `daily-life` and nothing breaks.*
   (The owner raised it to US$ 50 a month on 5 Dec 2026.)
7. **Show "Semana N" on home?** *Default: yes, without a total ("Semana 3", never "3 de 12").*
8. **The tutor in "Pregunta tú":** may it say short listed answers in English (*Yes, I do. Me too.*)? *Default: yes,
   only lines from the lesson.*
9. **Relatives in the life strand:** the same handling as pets for a relative who died (gate, never read back as
   alive)? *Default: yes.*
10. **What the owner reads before bulk writing:** *Default: this plan and the rendered unit 3 of `daily-life`,
    `family` and `soccer`; after that one lesson per unit of his choice.*

## 9. Week 3 as built (3 Dec 2026)

### 9.1 Reading week 3 on the page

Each link opens week 3 for a sample learner who already walked weeks 1 and 2, in guest mode, on any phone or computer.
The sample lives in its own storage on that device, so a real profile there is untouched, and without the link the
page is exactly as before (nothing changes for learners). Every class can be played to its end, the spoken class
included.

| Topic | Link | The sample learner | Week 3 |
|---|---|---|---|
| Football | <https://d1r7cqnu0knji5.cloudfront.net/?semana=3&tema=soccer> | Hernán, soccer and family | `soccer-13`, `family-14`, Tu repaso, `soccer-15`, `family-16`, Tu minuto |
| Family | <https://d1r7cqnu0knji5.cloudfront.net/?semana=3&tema=family> | Rosa, family only | `daily-life-13`, `family-14`, Tu repaso, `daily-life-15`, `family-16`, Tu minuto |
| Cooking | <https://d1r7cqnu0knji5.cloudfront.net/?semana=3&tema=cooking> | Marta, cooking only | `cooking-13`, `daily-life-14`, Tu repaso, `cooking-15`, `daily-life-16`, Tu minuto |

`&clase=4` starts at the fourth class of the week (the ones before it done with sample answers); `&nuevo=1` starts
the sample again. `tema=daily-life` shows the four `daily-life` lessons in a row. The sample answers come from the
lessons' own options (Colo-Colo, grandkids, cazuela; a grandson called Mateo).

### 9.2 What was built (section 5)

| # | Built | Where |
|---|---|---|
| E1 | The path goes on in weeks: units 1–2 as before, then six classes a week (topic, life, Tu repaso, topic, life, Tu minuto). Topic sessions in the learner's interest (the topic of their latest class first), life sessions in `family` when they have it, else `daily-life`. "Semana N" on home, no total; "Mis frases" and "Mi avance" in weeks; the first class of a week says what the week is for, the moment it may bring and that understanding comes from daily contact; the end of a week names the next one. A week nobody has written yet says it is being written | `js/logic.js` (`planNext`, `unitSteps`, `classWhere`), `js/app/`, `js/player.js` |
| E3 | Tu repaso: six of the learner's own phrases, due ones first (two of the week's own and one older in turns, the older ones those that waited longest: decision 14), four heard with the Spanish hidden, three questions of the week, and one question the learner asks, answered by the page with the lesson's reply | `builtLesson` in `js/app/content.js`, `repasoKeys` in `js/logic.js` |
| E4 | Tu minuto: the week's core phrases in order (then older ones), of which the page plays six (decision 12): three recalled, three heard, two questions of the week, the one-minute talk | `minutoRefs`, `unitQuestions`, `minuteSet`, `minuteQuestions` |
| E5 | Validator rows for unit 3 (sessions 13–16): its openers (*Yes, No, Me, That's, Really, Sorry*), *them* from 13, up to three questions also in the core, at least one, reactions only as `p4`/`p5`, the unit's tips; strands (a life topic writes only life sessions, a hobby only topic ones, the fallback both); each strand counts only on sessions 1–12 the learner walked and on its own earlier lessons; no sentence repeated from an earlier session; a unit started is complete in the topic's strand, and the fallback has the whole unit | `tools/validate_content.py` |
| E6 (part) | "Pregunta tú" inside Tu repaso; a question phrase may carry `reply`, the short listed answer | lesson field `reply` |
| E9 | The hand-off's class line names the week (only the label passed to it; the prompt itself is `content/handoff.json`) ("Fútbol, semana 3, clase 1: …") and lets the tutor say the lesson's replies in English, and nothing else | `content/handoff.json` (`answers_line`, cut `answers`) |

Not built: the review scheduler's six-a-day cap and sleeping phrases (E2: "Recuerda" still uses the lesson's own
review), the listening step (E7), the generator per unit (E8), coming back after two weeks (E10).

### 9.3 What was written

Ten lessons: `soccer-13`, `soccer-15`, `cooking-13`, `cooking-15` (topic strand), `family-14`, `family-16` (life
strand) and the four of `daily-life` (13 to 16), which every other learner meets. Units 1 and 2 are unchanged.

Where it differs from the worked week (section 7), and why:

- **No lesson assumes grandchildren.** `family-14` asks "¿A quiénes de tu familia ves más seguido?" (grandkids, kids,
  parents, brothers, sisters, cousins, nephews, nieces) and `family-16` names "alguien de tu familia que ves
  seguido". Asking for someone the learner sees is also what keeps a relative who died out of every phrase (decision 9).
- **`soccer-1` was not touched** (units 1–2 unchanged), so its "who" slot still has no "with my grandkids";
  `soccer-15` asks "¿Con quién hablas de fútbol?" with grandkids among the options instead.
- **No numbers** (*two grandkids*): numbers are unit 4.
- **Spanish gender of a group:** the generic plural, natural in Chile for a mixed or unknown group: *I see them* is
  "Los veo", *We cook together* is "Cocinamos juntos".
- **Repair** (*Sorry? Slowly, please.*) is a core phrase of `soccer-15`, `cooking-15` and `daily-life-15`; the page
  asks a question that is answered with it.

### 9.4 For the owner to look at closely

1. Reactions as whole phrases (*Me too.*, *That's nice.*, *Really? That's great.*): short, true only as an answer to
   someone else. They count as one of the five phrases.
2. `daily-life` 13 to 16 count only on `daily-life` 4 to 12 and their own strand (the validator enforces it), so
   they teach again where first used words a `daily-life` learner already met in 1 to 3 (*like, it's, a lot, I want
   to, is*).
3. The tutor may now say English that is not on the phrase list: only the reply written next to each question.

## 10. Pronunciation by level (decision 11), and the notes held for weeks 5 to 12 (5 Dec 2026)

The owner watched a beginner strain to pronounce class 1 perfectly. That is not what a beginner needs, so the focus
changes by level:

| Weeks | Units | Pronunciation |
|---|---|---|
| 1–4 | 1–4 | **Not a goal.** The goal is understanding and daring to say it: «Lo importante es que lo entiendas y te atrevas a decirlo». No sound notice, no note on how a word is said, nothing that asks the learner to say it right. The respelling under a phrase stays as a quiet aid |
| 5–8 | 5–8 | **Light intelligibility,** only for sounds that change the meaning (*can / can't*, *live / leave*, *vet / bet*): at most one short notice in a class, heard before said |
| 9–12 | 9–12 | **Deliberate work** on the learner's own phrases: the sounds below, a few at a time, on sentences they already say |

So the lessons of units 1 to 3 lost their «Fíjate en este sonido» step (119 notices, three of them in the `loved` variants of `pets`)
and 22 notes or lines on how a word is said; three lines that called a slip an error now say that the learner is understood
anyway. A class is one step shorter: 21.3 steps on average instead of 22.3 (the five-phrase path of a first run:
intro, recalls, questions, phrases, tip, exercises, talk). Nothing was put in the gap; the tip, about meaning, is now
the only «Fíjate». The lessons as they were are at commit `60ce432` (`git show 60ce432:content/lessons/<id>.json`),
with each notice's longer `why_es`.

### 10.1 The sound notices, by sound

Held for weeks 5 to 12, not deleted: reuse the good ones, in the shape of spec 4.2 (`sound`). "Changes meaning" is the
authors' first guess at what belongs to weeks 5 to 8; the rest wait for weeks 9 to 12. Words are written *word* «respelling»
(letters marked). The wording to reuse is the short text; one longer explanation is kept per sound.

**`long-i`: long *ee* against short *i* (*easy / it's*).** Changes meaning: yes (*eat / it*, *leave / live*, *these / this*). 8 notices.

Longer explanation (`formula1-10`): "El inglés tiene dos íes. La de see es larga y tensa, con la boca estirada como en una sonrisa: «sii». La de did y la de it son cortas y relajadas, casi entre una i y una e. Si alargas la de it, se entiende eat, que es «comer»."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `daily-life-3` | *please* «pliis» (ea), *repeat* «ri-PIIT» (ea) | La i larga de please y repeat | La i larga se estira, con la boca como en una sonrisa. La i corta es rápida. |
| `formula1-10` | *see* «sii» (ee), *did* «did» (i), *it* «it» (i) | See es larga, did es corta | La i larga se estira, con la boca como en una sonrisa. La i corta es rápida. |
| `hospitality-1` | *feet* «fiit» (ee), *meeting* «MII-ting» (ee) | Feet lleva una i larga | La i larga se estira, con la boca como en una sonrisa. La i corta es rápida. |
| `office-2` | *meetings* «MII-tings» (ee), *emails* «II-meils» (e) | La i larga de meetings y emails | La i larga se estira, con la boca como en una sonrisa. La i corta es rápida. |
| `pets-2` | *feed* «fiid» (ee), *It's* «its» (I) | La i larga de feed | La i larga se estira, con la boca como en una sonrisa. La i corta es rápida. |
| `pets-2` (loved) | *easy* «II-si» (ea), *It's* «its» (I) | La i larga de easy | La i larga se estira, con la boca como en una sonrisa. La i corta es rápida. |
| `reading-1` | *read* «riid» (ea), *is* «is» (i) | La i larga de read | La i larga se estira, con la boca como en una sonrisa. La i corta es rápida. |
| `teaching-1` | *teach* «tiich» (ea), *in* «in» (i) | Teach lleva una i larga | La i larga se estira, con la boca como en una sonrisa. La i corta es rápida. |

**`v`: *v* is not *b* (*love, have, very*).** Changes meaning: yes (*vet / bet*, *very / berry*). 11 notices.

Longer explanation (`cars-2`): "En español la v y la b suenan igual. En inglés la v se dice con los dientes de arriba tocando el labio de abajo, dejando salir el aire, como una f con voz. Love termina con ese sonido: «lav». No cierres los dos labios como en una b."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `cars-2` | *love* «lav» (v), *expensive* «ik-SPEN-siv» (v) | La v de love | La v se dice con los dientes de arriba sobre el labio de abajo. No es una «b». |
| `cooking-13` | *love* «lav» (v) | La v de love | La v se dice con los dientes de arriba sobre el labio de abajo. No es una «b». |
| `daily-life-4` | *very* «VE-ri» (v) | La v se dice con los dientes | La v se dice con los dientes de arriba sobre el labio de abajo. No es una «b». |
| `data-science-4` | *very* «VE-ri» (v) | La v se dice con los dientes | La v se dice con los dientes de arriba sobre el labio de abajo. No es una «b». |
| `family-1` | *live* «liv» (v), *love* «lav» (v), *have* «jav» (v) | La v de live, love y have | La v se dice con los dientes de arriba sobre el labio de abajo. No es una «b». |
| `formula1-4` | *very* «VE-ri» (v) | La v se dice con los dientes | La v se dice con los dientes de arriba sobre el labio de abajo. No es una «b». |
| `music-1` | *favorite* «FEI-vrit» (v), *love* «lav» (v) | La v no es una b | La v se dice con los dientes de arriba sobre el labio de abajo. No es una «b». |
| `pets-1` | *love* «lav» (v), *have* «jav» (v) | La v de love y have | La v se dice con los dientes de arriba sobre el labio de abajo. No es una «b». |
| `pets-1` (loved) | *love* «lav» (v), *favorite* «FEI-vrit» (v) | La v de love y favorite | La v se dice con los dientes de arriba sobre el labio de abajo. No es una «b». |
| `soccer-13` | *love* «lav» (v) | La v de love | La v se dice con los dientes de arriba sobre el labio de abajo. No es una «b». |
| `travel-1` | *travel* «TRA-vel» (v), *favorite* «FEI-vrit» (v), *love* «lav» (v) | La v de travel se dice con los dientes | La v se dice con los dientes de arriba sobre el labio de abajo. No es una «b». |

**`sh`: *sh* is not *ch* (*she, shop, fish*).** Changes meaning: yes (*shop / chop*, *wash / watch*). 7 notices.

Longer explanation (`cooking-2`): "En delicious, las letras «ci» suenan como sh, el sonido que haces al pedir silencio: «di-LI-shas». Es el mismo sonido con que termina fish. No es una «ch»: el aire sale suave y seguido, sin golpe."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `cooking-2` | *delicious* «di-LI-shas» (ci), *fish* «fish» (sh) | La sh de delicious | Es el sonido de pedir silencio: «shhh». No es la «ch» de «chao». |
| `daily-life-5` | *She's* «shiis» (Sh) | La sh de She's: como pedir silencio | Es el sonido de pedir silencio: «shhh». No es la «ch» de «chao». |
| `health-1` | *patients* «PEI-shents» (ti), *shifts* «shifts» (sh) | El sonido de pedir silencio | Es el sonido de pedir silencio: «shhh». No es la «ch» de «chao». |
| `hospitality-3` | *English* «IN-glish» (sh) | El sonido de pedir silencio | Es el sonido de pedir silencio: «shhh». No es la «ch» de «chao». |
| `movies-series-3` | *English* «IN-glish» (sh) | La sh de English | Es el sonido de pedir silencio: «shhh». No es la «ch» de «chao». |
| `my-interest-3` | *show* «shou» (sh) | La sh de show | Es el sonido de pedir silencio: «shhh». No es la «ch» de «chao». |
| `pets-5` | *She's* «shiis» (Sh) | La sh de She's | Es el sonido de pedir silencio: «shhh». No es la «ch» de «chao». |

**`final`: the last consonant is said (*work, want, can't*).** Changes meaning: yes (*can / can't*, *play / played*, *car / card*). 13 notices.

Longer explanation (`daily-life-2`): "En español casi ninguna palabra termina en t, p o d, y por eso tendemos a no decirlas. En inglés se dicen, cortitas: don't termina en t («dount»), up termina en p («ap») y understand termina en d. Sin su t final, don't deja de entenderse."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `cars-3` | *can't* «kant» (t), *want* «uant» (t) | La t de can't marca la diferencia | En inglés las letras del final se dicen, cortitas y claras. |
| `crafts-3` | *can't* «kant» (t), *want* «uant» (t) | La t del final se dice | En inglés las letras del final se dicen, cortitas y claras. |
| `daily-life-2` | *don't* «dount» (t), *up* «ap» (p), *understand* «an-der-STAND» (d) | Las letras del final también se dicen | En inglés las letras del final se dicen, cortitas y claras. |
| `data-science-3` | *want* «uant» (t), *can't* «kant» (t) | Las consonantes del final se dicen | En inglés las letras del final se dicen, cortitas y claras. |
| `formula1-3` | *want* «uant» (t), *can't* «kant» (t) | La t del final sí se dice | En inglés las letras del final se dicen, cortitas y claras. |
| `my-interest-2` | *don't* «dount» (t), *but* «bat» (t), *it's* «its» (t's) | La consonante del final se dice | En inglés las letras del final se dicen, cortitas y claras. |
| `pets-10` | *did* «did» (d), *fed* «fed» (d), *didn't* «DI-dent» (t) | La d y la t del final se dicen | En inglés las letras del final se dicen, cortitas y claras. |
| `reading-3` | *want* «uant» (t), *fast* «fast» (t), *can't* «kant» (t) | La t del final se dice | En inglés las letras del final se dicen, cortitas y claras. |
| `sales-3` | *help* «jelp» (p), *need* «niid» (d), *want* «uant» (t) | Las consonantes del final se dicen | En inglés las letras del final se dicen, cortitas y claras. |
| `soccer-3` | *can't* «kant» (t), *want* «uant» (t) | La t de can't marca la diferencia | En inglés las letras del final se dicen, cortitas y claras. |
| `teaching-3` | *want* «uant» (t), *understand* «an-der-STAND» (d) | Las consonantes del final se dicen | En inglés las letras del final se dicen, cortitas y claras. |
| `trades-3` | *fix* «fiks» (x), *start* «start» (t), *want* «uant» (t) | El final de fix y de start se dice | En inglés las letras del final se dicen, cortitas y claras. |
| `video-games-2` | *don't* «dount» (t), *but* «bat» (t), *it's* «its» (t's) | La consonante del final se dice | En inglés las letras del final se dicen, cortitas y claras. |

**`ed`: the past ending *-ed* said as «t» or «d» (*watched, played*).** Changes meaning: yes (it is how the past is heard: *watch / watched*). 4 notices.

Longer explanation (`daily-life-9`): "Talked se escribe con -ed, pero esa e no se dice: es «tokt», de una sola sílaba. Lo mismo pasa con watched («uacht») y cooked («kukt»). No digas «tok-ed»: solo agrega una t cortita al final."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `daily-life-9` | *talked* «tokt» (ed), *watched* «uacht» (ed), *cooked* «kukt» (ed) | La -ed del pasado casi no suena | La e de -ed no se dice. Solo se agrega una «t» o una «d» corta al final. |
| `data-science-9` | *cleaned* «kliind» (ed), *fixed* «fikst» (ed) | La -ed del pasado no agrega una sílaba | La e de -ed no se dice. Solo se agrega una «t» o una «d» corta al final. |
| `formula1-9` | *watched* «uacht» (ed), *talked* «tokt» (ed) | Watched se dice de un solo golpe | La e de -ed no se dice. Solo se agrega una «t» o una «d» corta al final. |
| `pets-9` | *played* «pleid» (ed), *cleaned* «kliind» (ed) | La e de -ed no se dice | La e de -ed no se dice. Solo se agrega una «t» o una «d» corta al final. |

**`h`: the breathed *h* (*have*, not «av»).** Changes meaning: sometimes (*his / is*, *hi / I*). 11 notices.

Longer explanation (`daily-life-1`): "En español la h es muda. En inglés se dice: es un soplo de aire, como una j muy suave, sin raspar. Hello no es «elou»: es «je-LOU». Pon la mano frente a la boca al decirlo: tienes que sentir el aire."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `business-1` | *have* «jav» (h) | La h de have sí suena | En inglés la h sí suena. Es un soplo de aire, como una «j» muy suave. |
| `daily-life-1` | *Hello* «je-LOU» (H) | La h de Hello sí suena | En inglés la h sí suena. Es un soplo de aire, como una «j» muy suave. |
| `data-science-5` | *He's* «jiis» (H), *Her* «jer» (H) | La h de He's sí suena | En inglés la h sí suena. Es un soplo de aire, como una «j» muy suave. |
| `fitness-2` | *hard* «jard» (h), *home* «joum» (h) | La h sí suena | En inglés la h sí suena. Es un soplo de aire, como una «j» muy suave. |
| `formula1-5` | *He's* «jiis» (H), *Her* «jer» (H) | La h de He's sí suena | En inglés la h sí suena. Es un soplo de aire, como una «j» muy suave. |
| `health-3` | *Hello* «je-LOU» (H), *help* «jelp» (h) | La h de hello sí suena | En inglés la h sí suena. Es un soplo de aire, como una «j» muy suave. |
| `music-2` | *happy* «JA-pi» (h), *home* «joum» (h) | La h sí suena | En inglés la h sí suena. Es un soplo de aire, como una «j» muy suave. |
| `office-1` | *Hi* «jai» (H) | La h de Hi sí suena | En inglés la h sí suena. Es un soplo de aire, como una «j» muy suave. |
| `pets-3` | *have* «jav» (h), *home* «joum» (h) | La h sí suena: have, home | En inglés la h sí suena. Es un soplo de aire, como una «j» muy suave. |
| `sales-2` | *help* «jelp» (h) | La h de help sí suena | En inglés la h sí suena. Es un soplo de aire, como una «j» muy suave. |
| `trades-1` | *hands* «jands» (h) | La h de hands sí suena | En inglés la h sí suena. Es un soplo de aire, como una «j» muy suave. |

**`th-z`: the *th* of *think, three, Thursday*.** Changes meaning: sometimes (*three / tree*, *think / sink*). 5 notices.

Longer explanation (`hospitality-2`): "Para decir thank, pon la punta de la lengua entre los dientes y sopla, como una s dicha con la punta de la lengua afuera. No es una t: se dice «zank iu», no «tank iu». Si al principio te cuesta, una s suave también se entiende."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `crafts-1` | *things* «zings» (th), *with* «uiz» (th) | La th de things y with | Para esta th, la punta de la lengua va entre los dientes y sale aire. |
| `family-2` | *with* «uiz» (th) | La th de with | Para esta th, la punta de la lengua va entre los dientes y sale aire. |
| `hospitality-2` | *thank* «zank» (th) | La th de thank you | Para esta th, la punta de la lengua va entre los dientes y sale aire. |
| `programming-1` | *with* «uiz» (th) | La th de with | Para esta th, la punta de la lengua va entre los dientes y sale aire. |
| `reading-2` | *with* «uiz» (th) | La th de with | Para esta th, la punta de la lengua va entre los dientes y sale aire. |

**`j`: the *j* of *job, just* is not *y*.** Changes meaning: sometimes (*jet / yet*). 1 notice.

Longer explanation (`health-2`): "La j en inglés no suena como la jota del español. Se parece a una «y» dicha con fuerza, como en «yo» cuando se dice con énfasis. Job se dice «yab», con la boca bien abierta en la vocal."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `health-2` | *job* «yab» (j) | La j de job no es la jota | La j del inglés suena como una «y» dicha con fuerza. No es la jota del español. |

**`th-d`: the soft *th* of *the, this, with*.** Changes meaning: no. 9 notices.

Longer explanation (`driving-2`): "El sonido con que empieza the se parece mucho a la d suave de «nada» o «lado»: la punta de la lengua toca apenas los dientes de arriba. Por eso the suena «de», no «te» ni «ze». Prueba: the traffic, the road."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `cooking-15` | *them* «dem» (th), *the* «de» (th) | La th de them y the | Esta th suena como la «d» suave de «nada». La lengua toca apenas los dientes. |
| `daily-life-7` | *There's* «ders» (Th), *the* «de» (th) | La th de There's y de the | Esta th suena como la «d» suave de «nada». La lengua toca apenas los dientes. |
| `data-science-7` | *there* «der» (th), *the* «de» (th) | La th de there y the | Esta th suena como la «d» suave de «nada». La lengua toca apenas los dientes. |
| `driving-2` | *the* «de» (th) | The suena casi como «de» | Esta th suena como la «d» suave de «nada». La lengua toca apenas los dientes. |
| `family-14` | *them* «dem» (th), *They're* «der» (Th) | La th de them y They're | Esta th suena como la «d» suave de «nada». La lengua toca apenas los dientes. |
| `formula1-7` | *There's* «ders» (Th), *the* «de» (th), *this* «dis» (th) | La th de There's, the y this | Esta th suena como la «d» suave de «nada». La lengua toca apenas los dientes. |
| `movies-series-2` | *the* «de» (th) | La th de the | Esta th suena como la «d» suave de «nada». La lengua toca apenas los dientes. |
| `pets-7` | *There* «der» (Th), *the* «de» (th) | La th de There | Esta th suena como la «d» suave de «nada». La lengua toca apenas los dientes. |
| `soccer-15` | *them* «dem» (th), *the* «de» (th) | La th de them y the | Esta th suena como la «d» suave de «nada». La lengua toca apenas los dientes. |

**`w`: *w* is «u», never «gu» (*watch, we, with*).** Changes meaning: no. 16 notices.

Longer explanation (`cooking-3`): "La w en inglés suena como una u corta, pegada a la vocal que sigue: want es «uant» y What's es «uats». No es una v ni una «gu»: los labios parten redondos, como para decir «u», y se abren de inmediato."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `business-3` | *want* «uant» (w), *what* «uat» (wh) | Want y what empiezan con una u rápida | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `cooking-3` | *want* «uant» (w), *What's* «uats» (Wh) | Want y What's empiezan con una u rápida | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `daily-life-8` | *was* «uas» (w), *weekend* «UIIK-end» (w) | Was suena «uas» | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `data-science-8` | *was* «uas» (w), *week* «uiik» (w) | Was y week empiezan con una u rápida | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `driving-3` | *want* «uant» (w), *way* «uei» (w), *where* «uer» (wh) | Want, way y where empiezan con una u rápida | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `family-3` | *want* «uant» (w), *with* «uiz» (w) | La w de want | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `fitness-3` | *want* «uant» (w), *swim* «suim» (w) | La w es una «u» rápida | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `formula1-8` | *was* «uas» (w), *work* «uerk» (w) | Was suena «uas» | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `gardening-3` | *want* «uant» (w), *What* «uat» (Wh) | La w de want y What | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `movies-series-1` | *watch* «uach» (w) | La w es una «u» rápida | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `music-3` | *want* «uant» (w), *what* «uat» (wh) | La w es una «u» rápida | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `office-3` | *want* «uant» (w), *where* «uer» (wh), *work* «uerk» (w) | La w de want, where y work | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `pets-8` | *was* «uas» (w), *with* «uiz» (w) | Was suena «uas» | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `sales-1` | *work* «uerk» (w), *with* «uiz» (w) | Work y with empiezan con una u rápida | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `travel-3` | *want* «uant» (w), *where* «uer» (wh) | Want y where empiezan con una u rápida | La w suena como una «u» corta, pegada a la vocal que sigue. |
| `video-games-3` | *want* «uant» (w), *win* «uin» (w), *with* «uiz» (w) | La w es una «u» rápida | La w suena como una «u» corta, pegada a la vocal que sigue. |

**`r`: the American *r*.** Changes meaning: no. 4 notices.

Longer explanation (`driving-1`): "La r del inglés no es la nuestra. La lengua se echa un poco hacia atrás y no toca nada: no golpea ni vibra. Al principio de una palabra tampoco es la «rr» de «ruta». Prueba con road, «roud», y con driver."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `daily-life-14` | *very* «VE-ri» (r), *important* «im-POR-tant» (r) | La r de very | La r del inglés no vibra. La lengua se va hacia atrás y no toca nada. |
| `driving-1` | *road* «roud» (r), *driver* «DRAI-ver» (r) | La r de road no vibra | La r del inglés no vibra. La lengua se va hacia atrás y no toca nada. |
| `formula1-2` | *race* «reis» (r) | La r de race no vibra | La r del inglés no vibra. La lengua se va hacia atrás y no toca nada. |
| `gardening-1` | *grow* «grou» (r) | La r de grow no vibra | La r del inglés no vibra. La lengua se va hacia atrás y no toca nada. |

**`er`: the weak ending *-er* (*player, driver*).** Changes meaning: no. 5 notices.

Longer explanation (`trades-2`): "La «or» de work no suena como se escribe. Suena parecido a «er», con la boca casi cerrada y la lengua quieta: «uerk». No es «uork» ni «uirk». Escúchala lento y repite: work."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `daily-life-16` | *together* «tu-GUE-der» (er) | El final de together | El final suena «er» suave, con la lengua recogida y sin vibrar. |
| `data-science-1` | *work* «uerk» (or) | Work no suena «uork» | Estas letras suenan parecido a «er», con la boca casi cerrada. |
| `family-16` | *together* «tu-GUE-der» (er) | El final de together | El final suena «er» suave, con la lengua recogida y sin vibrar. |
| `programming-3` | *learn* «lern» (ear), *work* «uerk» (or) | Learn y work suenan con «er» | Estas letras suenan parecido a «er», con la boca casi cerrada. |
| `trades-2` | *work* «uerk» (or) | Work no suena «uork» | Estas letras suenan parecido a «er», con la boca casi cerrada. |

**`s-start`: *s* + consonant with no «e» before it (*school, Spanish*).** Changes meaning: no. 3 notices.

Longer explanation (`soccer-2`): "En español ninguna palabra empieza con s seguida de otra consonante, y por eso se nos escapa una e: «estadio». En inglés stadium parte directo con la s: «STEI-di-am». Alarga la s un momento, «sss», y sigue con el resto, sin poner una e antes."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `daily-life-10` | *sleep* «sliip» (s), *slept* «slept» (s) | Sleep empieza con s, sin «e» adelante | La palabra parte directo con la «s», sin una «e» adelante. |
| `soccer-2` | *stadium* «STEI-di-am» (s) | Stadium empieza con s, sin e | La palabra parte directo con la «s», sin una «e» adelante. |
| `teaching-2` | *students* «STU-dents» (s) | Students empieza con s, no con «es» | La palabra parte directo con la «s», sin una «e» adelante. |

**`a-ei`: *a* read «ei» (*game, data, late*).** Changes meaning: no. 4 notices.

Longer explanation (`travel-2`): "En muchas palabras en inglés la letra a no suena «a», sino «ei»: take es «teik» y place es «pleis». La e del final no se dice: está ahí para avisar que la a cambia. No es «ta-ke» ni «pla-ce»."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `data-science-2` | *data* «DEI-ta» (a) | La primera a de data suena «ei» | En estas palabras la a suena «ei», como en «rey». |
| `gardening-2` | *take* «teik» (a) | La a de take suena «ei» | En estas palabras la a suena «ei», como en «rey». |
| `travel-2` | *take* «teik» (a), *place* «pleis» (a) | La a de take y place suena «ei» | En estas palabras la a suena «ei», como en «rey». |
| `video-games-1` | *play* «plei» (a), *game* «gueim» (a) | La a que suena «ei» | En estas palabras la a suena «ei», como en «rey». |

**`silent-e`: the final *e* that is written and not said (*like, home*).** Changes meaning: no. 10 notices.

Longer explanation (`data-science-10`): "En muchas palabras la e del final se escribe pero no se dice. Time no es «ti-me»: es «taim», y use se dice «ius». Esa e muda avisa que la vocal de antes cambia: la i de time suena «ai»."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `cars-1` | *like* «laik» (e), *have* «jav» (e), *favorite* «FEI-vrit» (e) | La e del final no suena | La e del final se escribe pero no se dice. La palabra termina en la consonante. |
| `cooking-1` | *like* «laik» (e), *use* «ius» (e), *favorite* «FEI-vrit» (e) | La e del final no suena | La e del final se escribe pero no se dice. La palabra termina en la consonante. |
| `crafts-2` | *make* «meik» (e), *time* «taim» (e), *have* «jav» (e) | La e final de make no suena | La e del final se escribe pero no se dice. La palabra termina en la consonante. |
| `daily-life-13` | *love* «lav» (e), *like* «laik» (e) | La e del final de love no suena | La e del final se escribe pero no se dice. La palabra termina en la consonante. |
| `data-science-10` | *time* «taim» (e), *use* «ius» (e) | La e final de time y use no suena | La e del final se escribe pero no se dice. La palabra termina en la consonante. |
| `fitness-1` | *like* «laik» (e), *place* «pleis» (e), *exercise* «EK-ser-sais» (e) | La e del final no suena | La e del final se escribe pero no se dice. La palabra termina en la consonante. |
| `formula1-1` | *like* «laik» (e), *favorite* «FEI-vrit» (e) | La e del final no suena | La e del final se escribe pero no se dice. La palabra termina en la consonante. |
| `my-interest-1` | *like* «laik» (e), *love* «lav» (e) | La e del final no suena | La e del final se escribe pero no se dice. La palabra termina en la consonante. |
| `pets-4` | *like* «laik» (e), *love* «lav» (e), *have* «jav» (e) | La e final de like no suena | La e del final se escribe pero no se dice. La palabra termina en la consonante. |
| `pets-4` (loved) | *like* «laik» (e), *love* «lav» (e), *smile* «smail» (e) | La e final de like no suena | La e del final se escribe pero no se dice. La palabra termina en la consonante. |

**`o-a`: the open American short *o* (*soccer, job*).** Changes meaning: no. 4 notices.

Longer explanation (`business-2`): "En inglés americano, la o de lot no suena como nuestra o. Se abre bien la boca y sale casi una a: «lat». Por eso «a lot» se dice «a lat». Pasa lo mismo en otras palabras cortas, como job y not."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `business-2` | *lot* «lat» (o) | La o de lot suena casi como una a | Esta o se dice con la boca bien abierta. Suena casi como una «a». |
| `daily-life-15` | *Sorry* «SA-ri» (o) | Sorry suena con a | Esta o se dice con la boca bien abierta. Suena casi como una «a». |
| `programming-2` | *job* «yab» (o), *not* «nat» (o) | La o de job y not suena casi «a» | Esta o se dice con la boca bien abierta. Suena casi como una «a». |
| `soccer-1` | *soccer* «SA-ker» (o) | Soccer suena con a | Esta o se dice con la boca bien abierta. Suena casi como una «a». |

**`ng`: the ending *-ng* (*going, morning*).** Changes meaning: no. 4 notices.

Longer explanation (`daily-life-11`): "En going, la g del final no se dice sola. El sonido ng sale por la nariz, como la n de «tengo» justo antes de la g. Se dice «GOU-ing» y el sonido se apaga suave: no es «GOU-in», y tampoco termina con un golpe de g."

| Lesson | Words | Title | Text |
|---|---|---|---|
| `daily-life-11` | *going* «GOU-ing» (ng) | Going termina en ng, sin una g fuerte | La g del final no se dice sola. El sonido sale por la nariz, como la n de «tengo». |
| `data-science-11` | *going* «GOU-ing» (ng) | Going termina en ng, sin g fuerte | La g del final no se dice sola. El sonido sale por la nariz, como la n de «tengo». |
| `formula1-11` | *going* «GOU-ing» (ng) | Going termina en ng, sin g fuerte | La g del final no se dice sola. El sonido sale por la nariz, como la n de «tengo». |
| `pets-11` | *going* «GOU-ing» (ng) | La ng de going | La g del final no se dice sola. El sonido sale por la nariz, como la n de «tengo». |

### 10.2 Notes on how a word is said

They were `note_es` of a word (one was the last line of a tip). The rest of each note, about meaning or use, stayed in the lesson.

| Lesson | Word | Note taken out |
|---|---|---|
| `business-1` | *business* «BIS-nes» | La i del medio no se dice: son solo dos sílabas. |
| `cars-1` | *of* «ov» | Termina con sonido de v suave, no de f. |
| `cooking-15` | *vegetables* «VECH-ta-bols» | Se dice en tres sílabas: «VECH-ta-bols». |
| `daily-life-5` | *I talk to* «ai tok tu» | La l de talk no se dice: suena «tok». |
| `data-science-1` | *data* «DEI-ta» | Se dice igual para un dato o para muchos. La primera a suena «ei». |
| `data-science-3` | *I can't always* «ai kant OL-ueis» | La t final la distingue de can. |
| `data-science-10` | *used* «iusd» | Es el pasado de use. Se dice de un golpe: «iusd». |
| `data-science-11` | *present* «pri-SENT» | Como acción, la fuerza va al final: «pri-SENT». |
| `formula1-5` | *talk about* «tok a-BAUT» | La l de talk no se dice: suena «tok». |
| `gardening-2` | *talk to* «tok tu» | La l de talk no se dice. |
| `health-1` | *patients* «PEI-shents» | Se escribe casi igual que en español, pero suena muy distinto. |
| `music-1` | *I listen to* «ai LI-sen tu» | Siempre lleva to antes de lo que escuchas. La t de listen no suena. |
| `office-3` | *I can't* «ai kant» | Forma corta de I cannot. La t del final es lo que la distingue de can. |
| `pets-2` | *talk to* «tok tu» | La l de talk no se dice. |
| `pets-2` (loved) | *talk about* «tok a-BAUT» | La l de talk no se dice: suena «tok». |
| `pets-4` (loved) | *I know* «ai nou» | La k de know no se dice. |
| `pets-9` | *I bought* «ai bot» | Es el pasado de buy. La gh no se dice. |
| `pets-9` (loved) | *I bought* «ai bot» | Es el pasado de buy. La gh no se dice. |
| `programming-1` | *technology* «tek-NA-lo-yi» | La fuerza va en «NA». La ch suena como k. |
| `programming-1` | *I* «ai» | (del tip) I se dice «ai». |
| `soccer-13` | *a fan of* «a fan ov» | Fan se dice «fan», como en español. |
| `formula1-11` | *I'm going to* «aim GOU-ing tu» | (del tip) Todo junto suena «aim GOU-ing tu». |

### 10.3 Lines reworded toward being understood

| Lesson | Was | Now |
|---|---|---|
| `cars-2` (tip, `why_es`) | Decir solo «Is fast» es un error muy común y suena incompleto. | Si dices solo «Is fast», te van a entender igual; con It's la frase queda completa. |
| `cooking-2` (tip, `why_es`) | Decir solo «Is delicious» es un error muy común de quienes hablamos español. | Si dices solo «Is delicious», te entienden igual: nos pasa a todos los que hablamos español. |
| `formula1-4` (tip, `why_es`) | Decir «because is fast» es el error más común. | Si se te escapa «because is fast», te entienden igual. |

### 10.4 Left for their owners

- `docs/content-spec.md` 4.2 and `docs/content-authoring.md` (sections 5, 6 and 10) still describe `sound` as a part of every lesson; `backend/generator/prompts.py` still asks the generator for one.
- The worked week of section 7 was written with a sound in each class; day 1's is now out of the text.

## 11. Weeks 4 to 12 as built (5 Dec 2026)

### 11.1 Reading a week on the page

The link of section 9.1 works for every week: `?semana=N&tema=X`, N from 3 to 12, opens week N for the sample learner
of that topic who walked every week before it (`&clase=4` and `&nuevo=1` as before). A week shows once its lessons
are published; until then the card says it is being written.

| Week | Football | Family | Cooking | Day to day |
|---|---|---|---|---|
| 4 | <https://d1r7cqnu0knji5.cloudfront.net/?semana=4&tema=soccer> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=4&tema=family> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=4&tema=cooking> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=4&tema=daily-life> |
| 5 | <https://d1r7cqnu0knji5.cloudfront.net/?semana=5&tema=soccer> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=5&tema=family> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=5&tema=cooking> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=5&tema=daily-life> |
| 6 | <https://d1r7cqnu0knji5.cloudfront.net/?semana=6&tema=soccer> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=6&tema=family> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=6&tema=cooking> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=6&tema=daily-life> |
| 7 | <https://d1r7cqnu0knji5.cloudfront.net/?semana=7&tema=soccer> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=7&tema=family> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=7&tema=cooking> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=7&tema=daily-life> |
| 8 | <https://d1r7cqnu0knji5.cloudfront.net/?semana=8&tema=soccer> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=8&tema=family> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=8&tema=cooking> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=8&tema=daily-life> |
| 9 | <https://d1r7cqnu0knji5.cloudfront.net/?semana=9&tema=soccer> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=9&tema=family> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=9&tema=cooking> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=9&tema=daily-life> |
| 10 | <https://d1r7cqnu0knji5.cloudfront.net/?semana=10&tema=soccer> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=10&tema=family> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=10&tema=cooking> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=10&tema=daily-life> |
| 11 | <https://d1r7cqnu0knji5.cloudfront.net/?semana=11&tema=soccer> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=11&tema=family> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=11&tema=cooking> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=11&tema=daily-life> |
| 12 | <https://d1r7cqnu0knji5.cloudfront.net/?semana=12&tema=soccer> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=12&tema=family> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=12&tema=cooking> | <https://d1r7cqnu0knji5.cloudfront.net/?semana=12&tema=daily-life> |

### 11.2 What was built (section 5)

| # | Built | Where |
|---|---|---|
| E1 | The path already ran through twelve weeks; every week from 4 to 12 now says what it is for and names its moment when it starts | `UNIT_GOALS`, `UNIT_MOMENTS` in `js/logic.js` |
| E2 | **The review scheduler, ours** (the decision and its reasons: `docs/dont-reinvent.md` 2.1). A hit doubles the gap, a miss returns it to a day, as before; on top: at most six phrases come back in a day whatever is due; a phrase with a gap of 32 days or more sleeps until week 12; "Recuerda" takes up to three due phrases from any topic (the lesson's list fills in); a phrase missed twice in a row comes first in Tu minuto, heard with its Spanish in sight; week 12's Tu minuto wakes the phrases that slept. "Recuerda" and the six a day from week 1 (decision 13); the rest from week 4 | `js/review.js`, `tests/review.test.js` |
| E2 | **Profile size:** a twelve-week learner (260 phrases, 72 classes, every moment with a note, long notes from the tutor) fits 30 kB: after the old steps, the copies of old answers, what old built classes reviewed and the oldest notes go; never a phrase, a class or a moment | `fit` in `js/review.js` |
| E5 | Validator rows for units 4 to 12, `{he}`, replies, `listen`, pronunciation by level | `tools/content_check/units/`, `docs/content-authoring.md` 14 |
| E6 | **"Pregúntame tú" in every lesson from week 4:** the learner asks the lesson's question aloud and the page answers with its `reply` | `js/player.js` (`askBack`) |
| E7 | **"Escucha a alguien":** the lesson's `listen`, two people in the learner's words with the Spanish hidden, glossed words first if any, then one tap «¿De qué hablaron?»; any tap shows the lines with their Spanish. Both voices are the phone's one English voice for now; each part carries whose line it is (`voice: 'a'|'b'`), for the speech code to give each its own voice | `js/app/hear.js` |
| E9 | The hand-off's class line names the week ("Mi día a día, semana 4 «Números y horas», clase 1: …") when it has room. Only the label passed to the hand-off; the prompt itself is `content/handoff.json` | `js/app/classes.js` |
| E10 | **Back after two weeks or more (every week):** home offers "De vuelta" first, six phrases the learner knew best, four heard, three questions, nothing new and not a word about the days away; "Prefiero seguir con mi clase" is one tap; then the class they were at. Nothing piled up meanwhile (the six a day). Also while the next week is being written. Weeks 1 to 3 have a lighter one, four from memory, three heard, two questions, "unos tres minutos" (`VUELTA_LIGHT`; the coordinator's decision of 5 Dec 2026: early dropouts need it most); their lessons are unchanged | `comeback`, `vueltaKeys` in `js/review.js`, `js/app/home.js` |
| — | **Pronunciation by level** (decision 11): no sound notice before week 5 whatever the file carries; `{he}` on the page (He / She from the answer to "¿él o ella?"; where it is not known, the person's name, never a guess) | `soundShown`, `RESERVED.he` in `js/logic.js` |

The browser walk plays all of it with the two example lessons (`tests/live/sections/26-weeks-4-to-12.js`).

Not built: the generator per unit (E8); two different voices in "Escucha a alguien" (the speech code's part);
the "otra vuelta" offer after a weak Tu minuto beyond what week 3 already does.
