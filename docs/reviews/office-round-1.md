# office: independent content review, round 1 (5 Dec 2026)

Independent reviewer, after the writer finished sessions 4 to 51. All 32 lessons (1 to 51) read in order with
`--render office` and the lesson files (slots, words, tips, replies, `listen`, exercises), three times: as a
68-year-old Chilean with no English, as a Chilean English teacher, and as a course designer. The review backlog's
job-topic rule (sessions 1 to 3 must not assume a current job) and the topic's broad interests (marketing, law,
engineering…) were the first things checked.

Counts: **21 found, 16 fixed, 2 for the owner, 3 left as they are.**

## Fixed

| Lesson | Found | Now |
|---|---|---|
| office-1 | Four of five phrases assumed a current job: «¿Cuál es tu cargo?», *I work in {area}*, *I work {where}*, *I use {tool} every day*. No role option for law or for a student, although the catalogue sends *abogad\**, *ingenier\**, *marketing* and students here | Profession and field, true for workers, students, job seekers and retirees: *I'm {role}* asks «profesión u ocupación» and adds *a lawyer* and *a student* (out: *a receptionist*, *an office clerk*, who can take «asistente»); p3 *My field is {area}.* «Mi área es…», asked «de trabajo o de estudio» (*law* is «lo legal», which reads right in «Mi área es…» and in 13/49's «Trabajo en…»); p4 *I use {tool} every day* with *WhatsApp* (for *PowerPoint*, still kept as typed); p5 *I like to work {with people / with numbers / in a team / alone / from home / in an office / early / with computers}.* `where` is now first asked in 15. Title «Me presento»; q3 *What's your field?* |
| office-2 | *I have meetings {when}*, *My job is…*, *It's {freq} busy* (the office) assumed a job with meetings | p1 *I {always / usually / sometimes / never} have meetings.*; p2 `offwhen` adds *right now* («por ahora no trabajo») and *anymore* («ya no trabajo»), its options now whole Spanish sentences because the choice screen shows only the Spanish; p3 *It's {interesting … boring} to work in an office.* (an opinion anyone can give); p4 *I don't like {long meetings / Mondays / paperwork / Excel…}.*; p5 kept. Tip `frequency` (where *never* goes) instead of `plural-s`; dialogue to match; *My job is* moves to office-4 |
| office-3 | The goal was asked «en tu trabajo»; p3 *I can't work {offwhen}* would have turned office-2's *right now* / *anymore* into *I can't work anymore* | «¿Qué quieres poder hacer en inglés?»; p3 has its own slot `cantwhen` «¿Cuándo no puedes trabajar?» (q3 follows). Title «Inglés para el trabajo» |
| office-4 | Re-taught *like* (now in 1); *job* untaught after 2 changed | teaches *My job is* |
| office-6 | Title «Yo y mi trabajo» | «Yo y el trabajo» |
| office-10 | Slot «¿Qué te piden mandar?» for p4 *Did you send the report?*, a question to someone else | «¿Qué esperas que te manden?» |
| office-13 | q3 *Do you work on Sundays?* answered by *I don't work at night / in the afternoon…* | *Do you work all week?*; `area` and `offwhen` copied; Spanish «No, {offwhen}.» |
| office-15 | q3 *Where do you work?* answered by *Really? I work {where}.*: a "Really?" to nothing | *I work {where}.* (no longer repeats office-1, which dropped it) |
| office-23 | `mcall` had nothing for a person who rarely calls; q3 *Does {mate} work on weekends?* answered by *doesn't work at night…* | + *sometimes* «a veces»; q3 *Does {mate} work {moff}?* |
| office-29 | Slot «Cuando llamas por trabajo, ¿por qué es?» | «…, ¿por qué llamas?» |
| office-33 | q2 *Is that all?* answered by *Thank you for calling.*, which the person who takes the call says, not the one asked | p3 *Thank you for your help.* «Gracias por tu ayuda.»; goal updated |
| office-39 | q3 *When did you speak?* (unclear English) | *When did you speak to {mate}?* «¿Cuándo hablaste con {mate}?» |
| office-43 | *not sure* glossed «sin seguridad, con dudas» (reads as "without security") | «no seguro, no segura» |
| office-45, 47 | «Tengamos una reunión» (p1 of 45, the `listen` of 47) | «Hagamos una reunión», as said in Chile |
| office-47 | Slot «¿A qué hora llamas?» for the offer *I'll call you at {tat}* | «¿A qué hora te ofreces a llamar?» |
| office-49 | *I started to work {x} ago* (p1, q1) | *I started working {x} ago*, the natural form for starting a job |

## Checked and left as they are

- office-37 *Yesterday I had no meetings.* «Ayer tuve cero reuniones.»: colloquial, natural in Chile, and the frame
  needs it.
- office-19 reply *It's in my email.* to *What's your phone number?*: a real office answer; numbers are taught in the
  lesson's own phrases.
- office-5 p5 *They're good people.* (the writer's doubt): p5, and a friendly line about coworkers in general.
- The writer's other doubts (21 p5, 33 phone and visit, 35 p3, 39 p5, 41 p1, 47 p3, 51 p5, «Ya.» for *OK*): agreed,
  kept.
- Weeks 1 to 4 (sessions 1 to 19): no `sound`, no note on how a word sounds, no "say it right" framing. One sound,
  `final` on *works* (21). Unit rows 3 to 12 are followed lesson by lesson; `listen` in 35, 39, 43, 47 and 51.
- Chilean Spanish: «el casino» (cafeteria), «plata», «una mano», «me acomoda», «un segundito», «lentes», «lápiz»,
  «celular», «jefatura» read naturally; nothing from Spain. The Python render shows «No me gusta las reuniones
  largas»; the page writes «gustan» (`fillItem`, as in daily-life-24 and trades-21).
- `tools/site/topics.json` shows `office-1/p3 area=accounting` on the office landing page: still valid, it now reads
  *My field is accounting.* (the coordinator's file; its wording «en qué área trabajas» still fits).

## For the owner

1. **Sessions 4 to 51 still assume a current desk job** (that is what the topic is). A learner who says in 1 to 3
   that they study, are looking or no longer work meets *My job is…*, *I work with {mate}*, *I start at…* from
   session 4 on, and office-13 p1 *Yes, I do. I work in {area}.* contradicts their own office-2 answer.
   *Recommendation:* a gate for job topics before session 4, like `pets`: «¿Trabajas en esto hoy?» Sí / Estudio /
   Busco trabajo / Ya no; anything but «Sí» continues in `daily-life` after session 3 (engine and catalogue).
2. **The role list holds eight.** I added *a lawyer* and *a student* and took out *a receptionist* and *an office
   clerk* («administrativo/a»); journalism and communications have neither a role nor an area (`area` is full).
   *Recommendation:* keep; if «administrativo/a» matters more, swap it back in for *an analyst*.
