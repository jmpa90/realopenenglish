# cars: writer notes (5 Dec 2026)

Written by the content writer: sessions 4 to 12 (units 1 and 2, old rows) and the topic strand of units 4 to 12
(17, 19, … 51), twenty-seven lessons on top of the existing 1 to 3. Sessions 13 and 15 (unit 3) are not written:
`--complete cars` does not need them, a cars learner takes them in `daily-life`, and no later lesson counts on them.
Read three times with `--render cars` and the JSON: as a 68-year-old Chilean with no English, as an English teacher,
and as a course designer, after reading the round-1 reviews of soccer, family, cooking and daily-life.

## The rule the topic is written under

**Nobody is assumed to own a car or to be able to afford one.** Liking cars, fixing them, watching races and dreaming
all count. How each lesson keeps it:

- Every phrase about a vehicle of the learner's own is an option beside options for someone without one: *take the
  bus, take the subway, walk, stay home* (11, 25), *watch car videos, read car news, check car prices, talk about
  cars* (27, 29), *share a car, want a car* (the `own` slot of session 1, reused in 49).
- The past is a car the learner *saw* (8, 37), never one they had. The family of their youth may have had *no car*
  (49), and the named person may have *no car* (23).
- Prices are the price of the dream car, judged *expensive, very expensive, OK* or *cheap* (19), and the car wash
  near home. 33 is a visit to a dealer with the line *I can't buy it, but I love it.*; 41 has *It's very expensive, so
  I'm going to wait.*
- Unit 8's second scene is a taxi (35), not a mechanic or a car rental: anyone can use it.
- *One day, I want to…* (51) starts with *learn to drive*, for the learner who does not drive.

## Choices the owner should know

| # | Lesson | Choice | Why |
|---|---|---|---|
| 1 | `cars-2` slot `ride` | Added a sixth option, *my dream car* / «el auto de mis sueños» | The lesson had only owned vehicles; a learner without one had nothing true to pick. Nothing else of sessions 1 to 3 changed |
| 2 | catalogue | `sessions` of `cars` raised from 3 to 12 (that number only) | The brief |
| 3 | Fixed phrases say *cars* | *I talk about cars with {buddy}*, *Why do you like cars?*, *I started to like cars…* | A phrase takes one slot, and the topic's noun had to be one word. A motorcycle-only fan chooses motorcycles in every slot but says *cars* in about ten fixed phrases. Watch in testing |
| 4 | 4 p1 | *I like it because it's {reliable / powerful / elegant / different / the best}*: *it* is the favorite brand of session 1 | A phrase cannot carry the brand slot and the reason slot together |
| 5 | 4 p4 | *It's a very expensive hobby.* | True for the owner and the dreamer alike; teaches *hobby*, which Chileans already say |
| 6 | 5 slot `relation` | friend, brother, son, grandson, dad, partner, sister, daughter. No mom | Eight is the maximum; a grandson matters to the oldest learners. Change if testers miss her |
| 7 | 5 onward | The named person (`buddy`, «alguien con quien hablas de autos o motos») returns in 9, 21, 23, 31 and 39, asked once | The course plan's design |
| 8 | 7 | The lesson is about cars and traffic where the learner lives (*There are a lot of {old cars / taxis / buses} near me*), not about a race calendar | True for everyone; a race schedule is Formula 1's lesson |
| 9 | 8, 37 | One slot, `spotted` («un auto o moto que te llamó la atención»), with `agree`, tells the same sighting in *was* (8) and in irregular pasts (37) | A spiral on the learner's own answer |
| 10 | 10 p3 | *I really want to watch it.* | Keeps the core to five new words and follows *I didn't watch {the race…}* naturally |
| 11 | 17 p2 | *My favorite car is {two … sixty} years old.* | The age of a car is the topic's natural number; the learner's own age stays in `daily-life-18` |
| 12 | 19 | Millions of pesos for the dream car (two to one hundred), thousands for a car wash (five to fifteen) | Plausible for Chile in 2026; replies are someone else's answer |
| 13 | 35 p5 | *Thank you. I love your car.* | A car fan's goodbye to a driver; made only of earlier words |
| 14 | 41, 43 | No *My … hurts* phrase | The topic has no natural pain without forcing one (soccer review, item 10). *I feel* and *I think* carry the row |
| 15 | 41 p3, 47 | Opinions: *I think electric cars are {the future / great / boring / expensive / quiet / OK}*, *A car is {safer / slower / more boring…} than a motorcycle* | Opinions the learner chooses; no fact is stated |
| 16 | 51 p2 | *It started with {my dad / my grandpa / my mom / my brother / a friend / a toy car / a race / a movie}* | In the past, so nobody is presupposed alive |
| 17 | Sounds | Two: `final` in 21 (*loves*), `th-z` in 41 (*think*) | Weeks 5 to 8 light, 9 to 12 optional; none before week 5 |

## Words above the level (recorded with reasons)

- `race`, `races` (`content/lexicon/u02-cars.json`): what a fan watches every week. Recording them also silences the
  old warnings of `formula1` for the same word.
- `motorcycle` (`u05-cars.json`): half of the topic's name.

## Respellings I chose (not in the shared lexicon)

*reliable* `ri-LAI-a-bol`, *powerful* `PAU-er-ful`, *elegant* `E-le-gant`, *design* `di-SAIN`, *interior*
`in-TI-ri-er`, *hobby* `JA-bi`, *highway* `JAI-uei`, *subway* `SAB-uei`, *dealer* `DII-ler`, *million* `MI-lion`,
*garage* `ga-RACH`, *convertible* `kon-VER-ti-bol`, *mileage* `MAI-lich`, *gearhead* `GUIR-jed`. The validator's
dictionary check flags none.

## Doubts

- 9 and 31 assume the learner has someone to talk cars with (the name slot of session 5 cannot be skipped). Someone
  who has nobody will name a friend anyway; if testers stumble, the slot should become optional with a `skip`.
- 9 p2 *I learned a lot.* is a fixed claim after *I watched {a race / a car video…}*; true for most, flat for some.
- 23 p2 *{He} has no car.* is right but less common than *doesn't have a car*, which the frame cannot hold.
- 27 p3 *Sometimes I dream about {a classic car…}* reuses the `dream` slot of session 3; a learner who chose there
  without much conviction says it again here.
- 35 p3 *I'd like to stop here, please.* is correct; *Can you stop here, please?* is what most people say, but the
  dialogue needs two statements in the core.
- 39 p5 *And it was fun.* and 23 p5 *{buddy} is great.* are fixed and warm; they are outside the core.
- 45 is an invitation to a car show (*exposición de autos*); the learner who has never been to one still can say it.
- 51 p1 has no option under five years: someone who began to like cars last year picks *five*.
