# The companion animal and its keepsakes

How the avatars of `origin/assets/avatars` are used on the page. The rule comes from `docs/content-plan.md`
(section 10), the methodology and the design proposal (`design/r/30-avatar.html`): **an item is a keepsake of
something the learner lived, never a prize.**

## What the learner sees

- **Choosing.** Offered once, at the end of week 1 (after "Yo en un minuto", the checkpoint of class 6), as one
  calm card: "¿Quieres un animal que te acompañe?" with "Ahora no" and "Ver los animales"; the animals appear only
  after a yes, so nothing is put in front of the learner at once. "Ahora no" is stored as `avatar.n = 1` and the
  question comes back once more at the end of week 3 (after Tu minuto); a second "Ahora no" ends it. Never on home
  and never inside a class. "Sobre mí" chooses, changes or removes the animal at any time. After a pet that died
  (`user.lost`, or "se murió" in what the learner wrote) the first animals are the fox, the penguin and the owl,
  never a dog or a cat. The rule is `L.animalOfferDue`; the card is `animalOffer` in `js/app/animal.js`.
- **Where it is.** Small, next to the greeting on the home screen and next to the title of "Mi avance" (moments
  and logbook). Larger on its own screen, "Mi animal". Never inside a lesson. The last screen of a checkpoint and
  the card of the first class with the tutor show only the one-line keepsake.
- **A keepsake.** When one of the things below happens, the animal puts the item on and one quiet line says so:
  "Tu animal guarda un recuerdo de este día", the item and what it remembers. Tapping it opens "Mi animal",
  where each keepsake shows its day, what the learner wrote about it, and "Ponérselo" / "Quitárselo".
- **Never:** an item shown or named before it is lived, a lock, a grey silhouette, a count ("3 de 11"), a
  "do X to get Y", confetti. An animal without keepsakes shows nothing about them. `tests/live_check.js` checks
  that no screen names an item the learner has not lived and that none of those words appear.

## The mapping

| What the learner lived | Item | Slot | The line |
|---|---|---|---|
| Moment `said_it` | `held-hello` Cartel de saludo | held | Del día que le dijiste una frase tuya a alguien |
| Moment `caught_word` | `held-vinyl` Disco de vinilo | held | Del día que reconociste una palabra tuya en una canción o un video |
| Moment `read_it` | `face-reading` Lentes de lectura | face | Del día que entendiste un letrero o un botón sin traducir |
| Moment `got_question` | `head-idea` Ampolleta | head | Del día que entendiste la pregunta sin mirar el español |
| Moment `whole_sentence` | `held-clapperboard` Claqueta | held | Del día que entendiste una frase entera de tu tema |
| Moment `real_exchange` | `held-mug` Taza de café | held | Del día que cruzaste unas frases en inglés con alguien |
| Moment `by_accident` | `bg-night` Noche estrellada | background | Del día que entendiste algo sin querer |
| Moment `laughed` | `face-star` Lentes de estrella | face | Del día que te reíste de un chiste en inglés |
| First class with the tutor recorded (note or two taps) | `head-headphones` Audífonos | head | De tu primera clase con tu profe |
| Checkpoint 6 finished | `held-book` Libro | held | Del repaso en que contaste quién eres en un minuto |
| Checkpoint 12 finished | `bg-library` Biblioteca | background | Del repaso en que contaste tu semana |

Why these: the five items the asset set drew for lived moments keep their moments (vinyl, star glasses, light
bulb, clapperboard, HI! sign); the rest were chosen for meaning. The medal, trophy, crown, graduation cap, party
hat and confetti of the set are not used, because they read as prizes; neither are the lesson-count, streak and
topic rules of the manifest. A plain lesson leaves nothing. One slot holds one item, so with several keepsakes of
a slot the animal wears the newest and the learner can swap; every keepsake stays in the list.

## Storage

`profile.avatar` is `null` (never asked), or `{b, w}`: `b` the animal id (`''` when the learner wants none; with `n: 1`
after one "Ahora no", asked once more at the end of week 3) and
`w` the learner's choice per slot (`{held: 'held-vinyl'}`, `''` for nothing). About 60 bytes. Which keepsakes
exist is not stored: `keepsakesOf` in `js/logic.js` reads them from `ms`, `cp` and the class records, so an
older profile has its keepsakes the moment an animal is chosen, and a keepsake cannot exist without its memory.
`migrate` drops anything in `avatar` that is not an animal or an item of the table. Guest and account profiles
are the same object.

## Files

`assets/avatars/bases/` (nine animals and their paws) and the twelve item files used (the table and
`bg-cream`), copied unchanged from `origin/assets/avatars`: 30 SVG files, about 45 kB, none loaded before an
animal is on the screen. The page does not fetch the manifest; ids, Spanish names and lines are in
`js/logic.js` (`ANIMALS`, `KEEPSAKES`). The deploy job uploads `assets/**/*.svg`.

A picture is a stack of same-size `<img alt="">` layers with one label for the whole ("Gato naranja con disco de
vinilo, sobre un fondo de noche estrellada"). A chosen animal is marked with a tick and `aria-pressed`, a worn
keepsake with a sentence, so nothing depends on colour.

## The design preview

`preview/design/` holds the proposal of `origin/design/system` (`design/r/`, its stylesheets, two font families
and the avatar files it uses; no screenshots, about 0.7 MB) with a shorter index. Every page carries
`noindex`, and nothing on the site links to it: https://d1r7cqnu0knji5.cloudfront.net/preview/design/
