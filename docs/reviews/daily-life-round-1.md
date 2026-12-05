# daily-life, independent review, round 1

Reviewer: an agent other than the writer, 5 Dec 2026. Read sessions 1 to 52 with `--render daily-life` and the
lesson files (words, tips, replies, `listen`, exercises), three times: as a 68-year-old Chilean with zero English,
as a Chilean English teacher, and as a course designer.

Counts: **23 found, 16 fixed, 3 for the owner, 4 left as they are (minor, reasons below).**

## Fixed

| Lesson | What was wrong | Now |
|---|---|---|
| 50 | p2 was "I {kidhome}." with options such as "keep it private", "lived with grandparents", "lived with family": unnatural English, an option that is a refusal said aloud as a phrase, and a sensitive question (childhood household) in the core | p2 is "I loved {kidlove}." / "Me encantaba {kidlove}.", options school, playing outside, soccer, music, reading, drawing, the beach, dancing: true for everyone, nothing assumed about a household. New word *I loved* |
| 50 | Title "Cuando era niño" and goal "cómo eras de niño" speak to men only | Title "Mi infancia", goal "de niño o niña" |
| 48 | Reply and `listen` line "Yes, I'd love to.": *I'd* is only allowed before *like* | "Yes, I'd like that." (as in 46); the unused gloss *love* removed |
| 42 | p5 option "He feels not very well today": not English | option *sick* = "mal" ("Hoy se siente mal"; no gender on the named person) |
| 42 | q2 "How do you feel with Alex?": unnatural | "How do you feel about Alex?" (Spanish kept: "¿Cómo te sientes con Alex?") |
| 47 | "I'd like to see the snow someday" | "see snow" (Spanish "conocer la nieve" kept) |
| 47 | q3 "How is this week?" / "¿Cómo está esta semana?" | "How is your week?" / "¿Cómo va tu semana?" |
| 33 | "I'd like a cake, please" asks for a whole cake, while the Spanish says "un pedazo de torta" | "I'd like some cake, please." |
| 36 | "Alex helps me with the kitchen" / "Can you help me with the kitchen?" | "the cooking" (Spanish "la cocina" kept, as said in Chile) |
| 31 | "Is it good?" glossed "¿Es bueno?"; `listen` "¿Es buena?" / "Sí, es muy buena." about a movie | "¿Está bueno?", "¿Está buena?", "Sí, está muy buena." (Chile says *está* of a show, as p4 already did) |
| 32 | p4 "I can call Alex tonight." glossed "en la noche" while the word and hunt teach *tonight* = "esta noche" | "Puedo llamar a Alex esta noche." |
| 30 | "I'm shopping with Alex" = "Estoy comprando con Alex" | "Estoy de compras con Alex." |
| 38 | hunt "miss you = te echo de menos" (reads as Spain; 16 already teaches "te extraño") | "te extraño" |
| 41 | goal said "qué te duele a veces"; the phrase is about right now | "si algo te duele ahora" |
| 27 | note on *Once a week*: "«once» aquí no es once" is confusing in Chile, where *once* is also the evening meal | "Aquí «once» no es el número 11 ni la once de la tarde: es «una vez»." |
| 4 | *neighborhood* (B1) printed a level warning on every run | recorded under `above_level` in `content/lexicon/u04-daily-life.json`: the learner's own barrio, used in 4, 21 and 43 |

## Checked and left as they are

- **Backlog: 41, 44, 50 "just fixed".** 41 and 44 offer "nothing hurts" first and assume no pain: good. 50 was
  re-fixed above.
- **Backlog: Spanish choices.** "tomo once" for *have tea* (16, 26, 28, 38, 42, 46, 48): right for Chile, where the
  evening tea is *la once*. "la micro" for *the bus* (25, 29, 37): the ordinary Chilean word, not slang. "sencillo"
  for *change* (35): the Chilean word for coins and small bills. "Quisiera" for *I'd like* (33, 34): polite and used in
  Chile; it maps to the chunk. "Aquí está" for *Here you are* (34, 35): natural when handing something over, and it
  avoids both *tú* and *usted*; kept.
- **Weeks 1 to 4:** no `sound`, no note on how a word sounds, no "say it correctly" framing in sessions 1 to 20.
  Sounds start at 21 (`final`), 39 (`ed`), 41 (`th-z`), 49 (`v`), within the rules.
- 44 p3 "Are you feeling fine today?" is a little stiff ("Are you feeling OK today?" is what a native says), but
  every natural rewording either removes *fine*, the lesson's fourth new word, or teaches *OK* a lesson before 45
  teaches it. Left; a later pass can rebalance 44's words.
- 25 q3 "When do you get up on Saturdays?" glossed "¿A qué hora…?": the answers include *late* and *early*, so
  *When* is right in English; the Spanish is what a Chilean asks.
- 2 glosses *usually* as "casi siempre", 15 onward as "normalmente". Both are right; not worth re-teaching.
- 43's tip has the id `dont-think-so` but shows *Maybe / I'm not sure*; close enough in function, and the id list is
  the validator's.

## For the owner

1. **The fallback learner hears unit 5 and unit 10 twice.** A learner who has `daily-life` in both strands gets
   all four lessons. Because each strand may count only on itself, the life strand repeats the topic strand almost
   word for word: 24 ("Alex likes music. He doesn't like the cold.") after 21 and 23 ("He likes music", "Alex
   doesn't like the cold"); 44 ("Today my back hurts. So I'm going to rest today.") after 41 ("Right now my back
   hurts. So I'm going to rest."). 21/23 and 22/24 at least ask for two different people (someone you see often,
   someone you talk to every day). **Recommendation:** keep the strands self-contained, but in a round 2 give 24 and
   44 different option lists and one new phrase each, so a fallback learner hears a spiral, not a repeat.
2. **Age in the core (18 p3, "I'm over sixty").** It is a range, never exact, and every age is covered. The backlog
   asks for "prefer not to say" in soccer-19. **Recommendation:** leave daily-life 18 as it is (the ranges are already
   discreet), unless you want the same escape everywhere; then a `skip` like the name slots' would be the way.
3. **50 p2 changed subject.** The writer had made p2 about who the learner lived with as a child, with a "keep it
   private" option. I replaced it with what they loved as a child, which needs no escape. **Recommendation:** keep it;
   who raised someone is a question for the tutor, not a drilled phrase.
