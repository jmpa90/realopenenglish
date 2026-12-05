# Soccer, review round 1 (5 Dec 2026)

Independent reviewer, after the writer finished sessions 13 to 51. All 32 lessons (1 to 51) read with
`--render soccer` and the JSON (tips, words, replies, `listen`) three times: as a 68-year-old Chilean with zero
English, as a Chilean English teacher, as a course designer.

Overall: the topic is in good shape. The English is natural, the Spanish is Chilean (*la tele, el celular, la
micro, un completo, el entretiempo, hincha, Ya*), units follow the rows of `docs/course-plan.md`, weeks 1 to 4 carry
no sound notice, third person is only about the learner's named buddy, no result of a real team is stated.

## Found and fixed (10)

| # | Lesson | Found | Fix |
|---|---|---|---|
| 1 | `soccer-1`, `-9`, `-11`, `-13`, `-25`, `-37`, `-49` | The `who` slot (with whom you watch) had no grandkids option (review backlog; course plan 3.4) | Added "with my grandkids" / "con mis nietos" after "with my kids", identically in all seven copies |
| 2 | `soccer-37` p3 | With the new option the phrase passed 48 characters | *After that, I watched it {who}.* / «Después de eso, lo vi {who}.» (same words, same tip) |
| 3 | `soccer-19` p4 | *I'm over {age}, and I love soccer.*: an awkward sentence that makes every learner state an age by decade (twenty to seventy only), with no way to skip it (review backlog). `daily-life-18` already teaches the age | Replaced by *How much is a team shirt?* with the reply *Forty thousand pesos.*; slot `age` and the word *I'm over* removed; its `fill_gap` now on *shirt*; goal updated |
| 4 | `soccer-13` words | Note «Fan se dice «fan», como en español» is a note on how a word sounds, in week 3 (decision 11) | «Fan es «hincha». Después va of y el equipo: a fan of Colo-Colo.» |
| 5 | `soccer-23` p1 | «Alex habla de fútbol mucho»: unnatural order | «{buddy} habla {talkoften} de fútbol» (habla mucho / todo el día / a veces de fútbol) |
| 6 | `soccer-25` slot `after` | *have dinner* glossed «como algo» | «ceno» |
| 7 | `soccer-43` p1 | Same English as q1 but «¿Qué te parece…?» against «¿Qué te pareció…?» in q1 and the listening; its reply was in the present | «¿Qué te pareció el partido?»; reply *I think it was great.* / «Creo que estuvo muy bueno.» |
| 8 | `soccer-49` slot `oldwho` | Only individual relatives or friends; nothing for someone who watched with the family in general | Added "with my family" / «con mi familia» |
| 9 | `soccer-37` title | Same title as `soccer-9` («Lo que hice el día del partido») | «Mi día de partido, en orden» |
| 10 | `soccer-41` p5 | *After the game, my {throat/head/back} hurts.* made every learner pick a pain | Coordinator's decision, same rule as `daily-life-41/44`: *After the game, {hurtpart}.* with «no me duele nada» first, then throat, head and back as whole options; *hurts* leaves `words` (as in daily-life), *Do you think* is taught instead |

## Looked at and kept

- `soccer-23` option «Tiene muchas camisetas» stays without «del equipo»: the longer form passes the 32-character limit.
- `soccer-39` p3 *Yesterday, {buddy} sent me the video.* states one event. Kept: it is the shape the course plan itself
  uses for unit 9 (*{gkname} came to my house*), about the learner's own named person, and the tip is built on it.
- `soccer-43` p4 *Maybe next year.*: a fan's set phrase; reads fine as a reaction.
- The `gamewas` slot (great, good, bad…) returns in 8, 37 and 43 in three different frames (*It was*, *I saw*,
  *I think it was*): a spiral, not a repeat.
- Respellings: no warning for any soccer file; `--complete soccer` is clean.

## Decided by the coordinator (5 Dec 2026)

1. `soccer-41` p5: «Nothing hurts» as a first-class option (fix 10).
2. `soccer-51` p3 *Now I love it more than before.*: kept.
3. Age stays with `daily-life-18`; `soccer-19` keeps the team-shirt question (fix 3).

## Questions that went to the owner (now decided above)


1. **`soccer-41` p5 *After the game, my {throat / head / back} hurts.*** Every learner must pick a pain; there is no
   "nothing hurts" option and the frame cannot take one. It is `p5` (only five-phrase learners) and the throat from
   shouting is a light, fan-like line. *Recommendation:* keep, but drop *back* and *head* so it stays the fan's
   sore throat (or accept as is).
2. **`soccer-51` p3 *Now I love it more than before.*** A core phrase that assumes the love grew. Someone who cares
   less now has no option. *Recommendation:* keep for now (it carries *than*, the unit 11 comparison back into the
   story); if a tester objects, make it a slot *more than before / like before*.
3. **`soccer-19` age phrase removed** (fix 3): if you want soccer learners to say their age in the topic strand too,
   say so and it comes back as *I'm over {age}.* with a «Prefiero no decirlo» path, which needs an engine change
   (optional choice slots do not exist; only name slots can be skipped). *Recommendation:* leave it to `daily-life-18`.
