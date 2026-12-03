# The three lesson reviews: what was applied

Three reviewers (another model) read all 114 lessons and the interest table on 3 Dec 2026 and left lists of
"must" and "should" items. This is what happened to each item. The integrator had already changed some of the
same lines, so every item was checked against the file as it was.

| Review | Items | Applied | Already resolved | Not applied |
|---|---|---|---|---|
| 1: formula1, data-science, global G1 to G3 | 23 | 15 | 8 | 0 |
| 2: pets, daily-life | 26 | 17 | 9 | 0 |
| 3: 21 three-session topics, my-interest, interest rows, D1 | 63 | 29 | 34 | 0 |
| **Total** | **112** | **61** | **51** | **0** |

No item was left out. "Already resolved" means the fault the reviewer named is gone, though not always by the
reviewer's wording: section 2 lists those, because a later reader may expect the proposed text and not find it.
Section 3 lists the items applied with other wording because the proposed text broke a validator limit.

## 1. Applied (61)

**Review 1.** G2 (*He's* `jiis`, *She's* `shiis`: lexicon, the reserved slots in the validator and the page, the
spec, and the four lessons that teach them); G3 (*year* `yir`, in the lexicon, the spec and six lessons).
`formula1-1` "at night" for "sometimes"; Audi for Haas in `formula1-1`, `-4`, `-5`; `formula1-2` p2 and p3
swapped, with its exercises, tip, q2 and the three reviews that named them (`formula1-4`, `-6`, `-8`);
`formula1-2` hunt gloss; `formula1-3` "puedo" and England for Las Vegas; `formula1-4` q2; `formula1-7`
"weekends" for "Mondays"; `formula1-12` review order; `formula1-5` and `data-science-5` respellings and sound
text; `data-science-2` "My work is…" (words, exercises, hunt, q2, q3; the sound is now the a of *data*, since
*job* left the lesson); `data-science-5` q3 "Is {poss} work good?".

**Review 2, pets.** #1 "una gata" (with the option key, section 4); #2 the question before the topic
(section 5); #3 `pets-3` "I {want} to adopt another pet." and #12 "I can have pets at home."; #4 `pets-11` p4;
#7 `pets-8` q3 "Were you nervous?"; #11 `pets-2` q2; #13 `pets-7` q1; #14 `pets-9` p1 and q1; #15 `pets-10` q2.
**Daily-life.** #1 `daily-life-4` "My neighborhood is {placeq}." with "noisy", its question, words, tip,
exercises and sound (and *Where* is now taught in `daily-life-7`, which had relied on "where I live");
#3 "an office worker"; #4 `daily-life-2` q2; #6 `daily-life-4` q3; #8 `daily-life-9` q1; #9 "very little";
#10 `daily-life-10` q2.

**Review 3.** `cars-2` without "my dream car"; `cars-3` "wash a car"; `music-2` p5 "I'm happy when I listen to
music."; `family-1` aunt and uncle for daughter and son; `family-2` p5 "I like family time.", "play board
games", q2 (and *for* is now taught in `family-3`); `gardening-2` p1 without "every day" (and q1 "What do you
take care of?"); `crafts-1` "cards", "después del almuerzo"; `crafts-2` "I have a project now."; `office-1`
"an office clerk"; `office-2` q2; `sales-2` and `driving-2` "Mi trabajo es {feel}."; `business-2` "local" and
q1 "Do you have a boss?"; `health-1` "TENS" and "en atención primaria"; `trades-1` "[maestro/a]" without the
parentheses. Six missing roles and options: feriante and remedios (`sales-1`), special-ed teacher
(`teaching-1`), mechanic (`trades-1`), screwdriver (`trades-2`), kitchen helper (`hospitality-1`).
`my-interest-1` p5; interest rows `makeup` ("me maquillo") and `wine` ("voy a catas de vino").

## 2. Already resolved (51), and how

| Items | How it was resolved |
|---|---|
| G1 and D1: gendered words about the learner (review 1 G1; review 3 D1, the role slots of 8 lessons) | The learner is asked once how to be addressed; every such form is in brackets and the page writes it. Checked again here: no role option about the learner is left unmarked, and "Prefiero no decir" writes both words. |
| "solo/a" and the other learner forms, 37 rows in all (`formula1-1`, `-3`, `-8`, `-11`; `data-science-1`, `-4`, `-8`; `pets-2`, `-4`, `-8`; `daily-life-1`, `-4`, `-8`, `-11`; 22 rows of review 3) | In brackets, in the author's wording. The reviewers' gender-free rewordings ("sin compañía", "a solas", "con mucho trabajo", "siento cansancio", "get promoted" for "be a manager", "con nervios") were not put on top: the integration decision is not to reword what the mechanism resolves. |
| `pets-8` #5: the learner's feeling took the pet's gender | The feeling is "[preocupado/a]" (the learner). The validator now refuses a bare form in any sentence of a `{pron}` lesson that is not about the person. |
| `cars-2`, four rows: adjectives of the car or motorcycle | `agree`: the adjectives follow the vehicle the learner chose ("Es rápida"). Not reworded to "Es un vehículo…". |
| `soccer-1` p3, `music-1` p2 and q2, `music-3` p5, `business-1` "amigo/a" | Reworded by the integrator ("Mi futbolista número uno", "Mi artista número uno", "¿Qué artista te gusta más?", "con un amigo o una amiga"). |
| `cars-1` words "a fan" | p5 keeps "[fanático/a]", so "fanático, fanática" in the word list matches it. |
| `pets-8` #6 "worried"; `cooking-1` and `video-games-1` "grandkids" | One respelling each in every lesson: `UER-id`, and `GRAND-kids` (the integrator chose the form with the d, against the reviewer's `GRAN-kids`). |
| Interest rows `weather`, `self-help` | Already changed as proposed. |

## 3. Applied with other wording, to keep a validator limit

| Item | Reviewer's text | Used | Limit |
|---|---|---|---|
| `formula1-4` q2 | What do you really like about Formula 1? | What do you really like about it? | a question has at most 7 words |
| `pets-7` q1 | How many of you are there at home? | How many of you are at home? | the same |
| `formula1-2` hunt | ¡a boxes!: llaman al piloto a entrar a pits | ¡a boxes!: el piloto debe entrar a pits | 40 characters |
| `pets-11` p4 | I'm going to play with {petname} tomorrow. | I'm going to play with {petname}. | 48 characters with an 18-letter name |
| `my-interest-1` p5 | I love {thing}. | I love {thing} very much. | session 1 teaches at least six words |
| `teaching-1` | a special ed teacher | a special-ed teacher | an option has at most three words |
| `pets-3` words | remove "I want to", add "another" | "to adopt", "another pet", "pets at home" | every fixed word is taught, at most 8 entries |
| `pets-8` q3 | ¿Estabas con nervios? | ¿Estabas [nervioso/a]? | none: the natural form is now possible |

## 4. Outside the three lists

- **The seven drink rows** (`tea`, `mate`, `coffee`, `beer`, `jam`, `cheese`, `kombucha`). Their reported fault
  was "I want to drink tea more". No lesson has a bare "more": `my-interest-3` offers "more often", "every
  day", "all day". The frame in the spec and in `interests.json` said "more" and now says "more often". `beer`
  now says "drink craft beer" and `cheese` "eat cheese"; the other five were read in every frame and left.
- **Three interest rows added:** `cats`, `dogs`, `animals`, for the pets question.
- **Options that share their English:** an option may carry a key (`"k": "a female cat"`), which is what the
  profile stores (spec 4.6). The pets variant also offers "una perra".
- **Validator:** the gap in `{pron}` lessons is closed; `gate`, `variants` and option keys are checked;
  "special-ed" is an allowed adjective.

## 5. The pets question

Before the first pets lesson the page asks "¿Tienes mascota?".

- **"Sí":** the topic as written, with the fixes above.
- **"No, pero hay un animal que quiero mucho (de un familiar, de un vecino o de antes)":** each pets lesson has a
  variant. What changed, lesson by lesson:

| Lesson | Written for an owner | Variant |
|---|---|---|
| 1 | I have {pet}. / My pet's name is… / I play with … every day. | I love {pet} a lot. / My favorite animal is {petname}. / I think of {petname} a lot. |
| 2 | I feed … every day. / (since I have a pet) I don't… / I always talk to… / I'm never alone. | I talk about {petname} a lot. / I don't {have a pet…}. / I never forget {petname}. / I'm always happy with animals. |
| 3 | I {want} to adopt another pet. / I can have pets at home. | I {want} to adopt a pet. / I {can, can't} have pets at home. |
| 4 | …because I have {petname}. / I really like to play with… / I'm never alone because I have {pet}. | …because I know {petname}. / I really like to talk about… / I smile because I think of {petname}. |
| 5 | {petname} is part of my family. / "my bed" | {petname} is my friend. / "the bed" |
| 7 | There are {count} of us at home. / "on my bed", "in my room" | There are no pets at home. / "at home", "on a bed" |
| 8 | I was at the vet with… / I was with … yesterday. | I was with {petname} one day. / I was so happy with… ; "ya no está" among the answers to how the animal is now |
| 9 | (what you buy for your pet) / We … yesterday. | (what you buy most weeks) / We … one day. |
| 10 | I fed {petname} this morning. | I fed {petname} one day. |
| 11 | I'm going to see the vet… / I'm going to play with {petname}. | I'm going to see animals… / I'm going to think of {petname}. |
| 6, 12 | titles "Mi gato y yo", "Mi semana con mi gato" | "Mi animal favorito y yo", "Mi semana y ese animal" |

- **"No":** the page asks "¿Qué animales te gustan más?" (cats, dogs, all animals), removes pets from the
  learner's topics and gives them the generic topic with that interest: "I like cats.", "I see cats on
  weekends.".

**Not solved.** The middle answer covers an animal "de antes". Sessions 5 and 7 of the variant say how old the
animal is and where it is at night, in the present; that is not true of an animal that died. Session 8 has
"ya no está". The clean fix is to split that answer into "de alguien cercano" and "que ya no está" with a
variant each, which is an owner's decision on the wording of the question. `pets-10` "I fed {petname} one day."
is also not true of a learner who never fed the animal.
