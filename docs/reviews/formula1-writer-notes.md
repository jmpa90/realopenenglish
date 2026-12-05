# formula1: writer's notes, units 4 to 12 (5 Dec 2026)

The writer wrote the topic strand of units 4 to 12 (`formula1-17` to `formula1-51`, odd sessions) and read all of
them three times with `--render formula1` and the JSON: as a 68-year-old Chilean with no English, as an English
teacher, and as a course designer. This file lists the choices the owner should know about.

## What the strand does

| Unit | Sessions | In this topic |
|---|---|---|
| 4 | 17, 19 | What time the race is in Chile, a favourite car number (numbers to 100), how many races this year, the month of a favourite race; the price of a team cap in pesos, a ticket, asking for team merchandise |
| 5 | 21, 23 | Third person about the person named in `formula1-5` (`buddy`, copied exactly): what they know, where they watch, what they don't like, where they live, how they talk after a race, what they don't watch |
| 6 | 25, 27 | Race day in order (*First, Then, After the race*); how often the learner reads F1 news, Saturdays (qualifying, sprint, work), getting up on race day |
| 7 | 29, 31 | *I'm watching the race right now*, a call or messages in the middle of a race |
| 8 | 33, 35 | The shop and the bathroom at the track; asking a bar to put on the race and turn it up |
| 9 | 37, 39 | The last race in order (*saw, had, took, went*, *ago*); what the named person did after the race |
| 10 | 41, 43 | Nerves before the start, who can win, the best part of a race, rain; what the learner thought of the race |
| 11 | 45, 47 | Inviting someone to watch, *I'll make breakfast*; going to a race one day, comparing F1 now and before |
| 12 | 49, 51 | When I was young; when they started to follow F1, their first team, what it is in their life |

`listen` is in 35, 39, 43, 47 and 51. No `sound` anywhere (optional from unit 5; left to the pronunciation pass, as in
family).

## Choices to know about

1. **Unit 3 (sessions 13 and 15) does not exist for formula1.** The brief asked for units 4 to 12 only. The
   validator is green, and the strand counts only on sessions 1 to 12 and on itself, so nothing depends on unit 3.
   But a formula1 learner in week 3 gets whatever the page does for a missing topic session (the daily-life
   fallback). If unit 3 is wanted, it is a separate line.
2. **`who` slot gained "with my grandkids"** in `formula1-1`, `-3` (`mate`) and `-11`, as the soccer review did, and in
   the new lessons that copy it (25, 37, 49).
3. **`race`, `races` and `lap` recorded under `above_level`** (`content/lexicon/u04-formula1.json`,
   `u09-formula1.json`): the CEFR-J list puts *race* at B1 and *lap* at B2, but a Formula 1 fan cannot do without
   them. This also silences the five old warnings on `formula1-1` to `-8`.
4. **No facts that date.** Teams appear only as the learner's own choice (the `team` slot of `formula1-1`). The car
   numbers in 17 (1, 4, 14, 16, 44, 55, 63, 81) are numbers fans know, offered as "your favourite number", with no
   driver named. 17 p4 asks *How many races are there this year?* and the reply is *A lot of races.*, not a number.
   47 p5 *Brazil / Mexico / Miami / Las Vegas / Canada is closer than Europe* is geography from Chile, not a result.
5. **Chilean words chosen:** «jockey» for *cap*, «polera» for *T-shirt*, «autito de colección» for *model car*,
   «la largada» for *the start*, «el autódromo» for *the track*, «la micro» for *the bus*, «pan con palta» for the
   reply *Toast with avocado.*, «Ya» for *OK*. «el safety car» and «el sprint» stay in English, as Chilean
   broadcasts say them.
6. **17 p2 *In Chile, it's at {one … ten}.*** The race hour in Chile goes from the small hours (Asia, Australia) to
   the afternoon (the Americas); the options cover that range with no half hours.
7. **21 p5 *We love the races.*** A fixed line about the learner and their named person; `formula1-5` already says
   that person is *a big fan*, so it holds.
8. **39 p3 *After the race, {buddy} {called me / texted me / came over / went to bed / was very happy}.*** No
   "nothing" option; *went to bed* is the honest fallback. Recommendation: keep.
9. **41 p5 *I feel {happy / tired / hungry / great / sad} after a long race.*** Used instead of a *My … hurts*
   phrase, so no learner has to claim a pain (the soccer-41 note). The unit's *hurts* is left to the life strand.
10. **51 p3 *Now I enjoy it {more than before / a lot / very much / less than before}.*** Slotted, so a learner who
   cares less now has an honest answer (the soccer-51 note).
11. **The same named person** (`buddy`) is in 21, 23, 31 and 39, as `family` does with its person.
