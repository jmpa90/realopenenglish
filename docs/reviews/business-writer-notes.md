# business: writer's notes (5 Dec 2026)

Written in one pass: sessions 4 to 12 (units 1 and 2), week 3 (13, 15) and the topic strand of units 4 to 12
(17, 19 … 51). Sessions 1 to 3 were kept as they were. The catalogue's `sessions` of `business` went from 3 to 12.
Read three times from `--render business` (older Chilean with no English, English teacher, course designer).

## The one thing the owner should decide

**Sessions 1 to 3 assume the learner already has a business** (*I have my own business. I don't have a boss. My
customers are nice.*), and the catalogue sends there anyone who writes "emprender" or "quiero mi negocio". I did not
rewrite them: the public pages and `tests/notice.test.js` quote them, and the real fix is not in the lessons.
*Recommendation:* a gate on the topic, as `pets` has: «¿Ya tienes tu negocio?» with «Sí» / «Todavía no: es una idea o
un plan» (`variant: true`), and a variant of sessions 1 to 3 for the second answer (*I want my own business. I have
an idea. I want to sell …*). The gate lives in `content/catalogue.json`, which a topic writer does not edit.

Everything from session 4 on was written so that it is true for both: someone with a business and someone with a
plan. How:

- No phrase assumes premises, employees, sales, money or a size. Where a fact is needed it is a slot with options
  for both («Piensa en algo que vendes o quieres vender», «tu negocio o tu idea», *Now I have my business / have a
  plan / have an idea / want a business*).
- Wishes and plans carry the weight: *I want to sell {where}*, *I want to start something new in {month}*, *Maybe I
  need {help, a plan, a partner…}*, *One day, I want to {goal}*, *It was only a dream {…} ago. Now it's my plan.*
- Unit 9 tells how the idea started (*I had the idea a year ago*), not how the company grew.
- Still said as a fact, because session 1 already made the learner say it: *I work for myself because…* (4),
  *I feel … about my business* (41). With the gate these would get a variant too.

## Choices

- **The person** (5, 21, 23, 39): «alguien que te apoya con tu negocio o idea», one name slot (`ally`) copied
  exactly, so the learner is asked once. Not a partner, an employee or a relative by default. Fixed claims about
  that person follow from the question itself: *is a big help*, *has good ideas*, *believes in me*, *says I can do it*.
- **Two roles in unit 8:** 33 is the learner buying (*I'd like a receipt, please. Can I pay by card?*), 35 the learner
  serving a customer (*Can I help you? It's … pesos, please. Here you are.*). 35 is the lesson a seller at a fair
  with a foreign customer would want first.
- **Pain** (41 p5): «no me duele nada» first, then back, feet, head, hands as whole options (the coordinator's rule
  from `soccer-41`).
- **Rest** (27): *I usually rest {on Sundays … when I can / very little}*, so nobody is given a day off they do not
  have. *rest* is B1 in CEFR-J: recorded in `content/lexicon/u06-business.json` with its reason.
- **Chilean Spanish:** «plata», «boleta», «factura», «local», «feria», «tomamos once», «Juntémonos», «¿Te sirve el
  viernes?», «Ya. Te llamo mañana.», «saco las cuentas», «papeleo».
- **Pronunciation by level:** nothing in weeks 1 to 4. One sound in the whole strand: `final` in 21 (the *-s* of
  *helps, knows*). None in weeks 9 to 12; left to the pronunciation pass.
- `listen` in 35, 39, 43, 47, 51, each with at most two glossed words.
- *the* is first taught in session 10 (*the message*); before that no fixed phrase needs it.

## Unsure, for the reviewer

1. **4 p2** *I work for myself because I need money* / «necesito la plata»: honest and common; say if it reads too blunt.
2. **19 `month`**: eight months only (the option limit); May, July, November and February are missing.
3. **33 p3** *I need it for Friday, please.*: *by Friday* is the stricter English; *for* was kept because it is taught
   in session 1 and matches «para el viernes».
4. **43 p1** *I think the hard part is to start / to find customers*: *starting* is a shade more natural; the
   infinitive keeps *to* + action, which the learner has had since session 3.
5. **47 p2** *I want a bigger {store, kitchen, workshop, team, house, car, space}*: assumes they want something
   bigger. It is the unit's comparison in the plainest frame; *house* and *car* are there for the learner with no
   premises.
6. **39 p3** «Almorzamos juntos»: the generic masculine for the learner and their person (the course-wide convention).
7. **15 q3** *Did you know I sell abroad?* is there only so the reaction *Really? That's great.* has something to
   answer in the dialogue step.
8. **Respellings not in any lexicon, by the rules of spec 3.3:** *ideas* `ai-DII-as`, *prices* `PRAI-sis`, *believes*
   `bi-LIIVS`, *freedom* `FRII-dom`, *challenges* `CHA-len-yis`, *hardworking* `jard-UER-king`, *supplier*
   `sa-PLAI-er`, *invoice* `IN-vois`, *transfers* `TRANS-fers`, *confident* `KAN-fi-dent`, *website* `UEB-sait`,
   *workshop* `UERK-shap`, *paperwork* `PEI-per-uerk`. The validator raised no CMUdict warning for any business file.
