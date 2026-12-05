# Crafts: writer notes (5 Dec 2026)

Sessions 4 to 12, unit 3 (13, 15) and the topic strand of units 4 to 12 (17, 19 … 51), written on top of the
existing sessions 1 to 3. I read the topic three times with `--render crafts`: as a 68-year-old Chilean with no
English, as an English teacher, and as a course designer. The catalogue's `sessions` for `crafts` is now 12.

## What the topic is

Making things by hand as Chilean adults do it: tejido (palillos and crochet), bordado, costura, carpintería and
reciclaje, with painting, drawing and pottery kept from sessions 1 to 3. Every option list mixes yarn, thread and
fabric with wood, nails, a hammer, sanding, an old chair, old clothes and recycled things, so a woodworker and a
knitter both find their answer.

## Choices the owner should know

1. **Nobody is asked who they make things for, and nobody sells.** After the existing `forwho` slot of crafts-1,
   no phrase, option or question says who a project is for, and nothing mentions selling, prices of the learner's
   work or customers. The only prices are a class (17) and materials in a store (33).
2. **Unit 3 (13, 15) was written too.** Without it the strand has a gap, the reuse check is skipped and units 4 to
   12 are not really checked.
3. **The learner's person** is `cfriend` («¿Cómo se llama alguien que también hace cosas a mano?»), named in 5 and
   copied exactly into 21, 23 and 39. The question is in the present, about someone the learner knows now; a mother
   or grandmother who taught them appears only as a past option (*I learned a lot from my grandma*, *It all began
   with my mom*), which assumes nothing about today.
4. **The `rel` list of crafts-5** has eight options (friend, partner, mom, dad, sister, brother, daughter,
   teacher). There is no neighbor, son or coworker: the list was full. *Recommendation:* keep.
5. **Pain (41 p5)** follows the coordinator's rule for daily-life-41 and soccer-41: *After many hours, {…}.* with
   *nothing hurts* first, then hands, back, eyes, neck, fingers as whole options.
6. **One sound only,** `final` on *works* (21). None in weeks 1 to 4, none in weeks 9 to 12.
7. **Chilean Spanish:** «taller» for a craft class, «feria de artesanía», «la tijera», «huincha de medir», «pieza»,
   «hacer aseo», «más rato», «café» for brown, «tomo mate», «de a poco», «chico» for small. *Sweater* stays «suéter»,
   as crafts-3 already had it; «chaleco» would be the other choice.
8. **Above level, recorded with reasons:** *project* (B2 in CEFR-J; it clears crafts-2's old warning,
   `content/lexicon/u02-crafts.json`) and *craft* (B1, in *craft fair*, `u04-crafts.json`). *Yarn, thread, fabric,
   stitch, needle* appear only as slot options, never as taught words.

## One validator warning, left on purpose

`crafts-29`, option *embroidering*, respelled `im-BROI-de-ring`: CMUdict lists the first vowel as EH, while it lists
*embroider* with IH, and crafts-1 already teaches *embroider* as `im-BROI-der`. Merriam-Webster gives
\im-ˈbrȯi-dər\ for the verb in all its forms. I kept the two consistent for the learner; the reviewer may add
*embroidering* to `ACCEPTED` in `tools/content_check/pronounce.py`.

## Content I was unsure about

- **crafts-19 p1 *I started to make things at {seven … sixty}.*** An age by rough steps, about when the learner
  began, not how old they are. If it reads as too personal, *How long is the class?* could move into the core and
  this phrase go.
- **crafts-2 (existing) says *I have a project now*,** so later lessons speak of *my project* and *my last
  project* (7, 8, 9, 27, 31, 37). A learner between projects still has a last one; crafts-37 assumes one was
  finished at some time.
- **crafts-21 p5 *I learn a lot from {cfriend}*** and **23 p3 *{he} helps me {a lot / a little / sometimes …}***:
  mild claims about the learner's person; *a little* and *sometimes* are the honest exits.
- **crafts-25 p3 *Once a week, I {…}*:** the frame cannot hold "never"; the options run from *take a class* to
  *watch videos* and *tidy my things*.
- **crafts-39 p3 *We {talked / worked / laughed …} for a long time*:** glossed «un buen rato», so the Spanish needs
  no «juntos». *together* is taught in p4 (*We had a lot of fun together*, «Lo pasamos muy bien»).
- **crafts-23 p5 *We both love to make things*** is glossed «Nos encanta hacer cosas a mano», again without
  «los dos / las dos».
- **crafts-43 p2 *I'm tired, so I'm going to {stop for today …}*:** a moment phrase, like music-43's.
- **crafts-51 p3 *Today, making things is my {hobby / therapy / joy / quiet time / passion / life}*:** warm
  options; *hobby* is there for a learner who cares less.

## Self-review fixes made before the push

- crafts-8: «Quedé no muy contenta» became «No quedé muy [contento/a] con el resultado» (the verb moved into the
  options).
- crafts-9: *I went to church / for a walk this month* read oddly; the options are now places a person who makes
  things goes in a month (a fair, a class, the market, the store, the mall, downtown).
- crafts-13: *I {craft} a lot* gave «Hago cerámica mucho»; now *I {craft} when I can*, «… cuando puedo».
- crafts-39: *We had tea for a long time* and *We made plans for a long time* went; the options are things done
  for a while.
- crafts-49: «Me encantaba los colores» (option *colors*) became *painting*.
- crafts-51: *It all began as a kid* is not English; the options now fit the frame (*at school*, *with my mom*,
  *with a class*, *years ago*, *not long ago*).
