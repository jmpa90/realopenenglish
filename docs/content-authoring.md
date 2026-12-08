# Writing lessons: the author's brief

You write one batch of lessons for adult beginners. This brief is enough to do it; `docs/content-spec.md` is
the long form, for when you need the exact definition of a field (section 4) or the respelling table
(section 3).

## 1. Your batch

Your lessons and the focus of each are in the table of `docs/content-plan.md`, section 13, under your batch
letter. For sessions 1 to 3 of a topic, the plan says "Spec": that is the topic's row in
`docs/content-spec.md`, section 5.2.

**You touch only the lesson files of your batch,** in `content/lessons/`, plus one optional file of your own:
`content/lexicon/<your batch letter>.json` (section 7 below). Never edit the spec, this brief, the catalogue,
`content/interests.json`, `content/handoff.json`, `content/say-lexicon.json`, the validator, its tests or
another batch's lessons. Other authors are working at the same time. If one of those files blocks you or
looks wrong, say so in your report and carry on.

Files that already exist in your batch (`formula1-1`, `-5`, `-6`, `-8` and `data-science-1`) are examples to
imitate. Their author may improve them, and must update `formula1-6` once sessions 2 to 4 exist.

**File names:** `content/lessons/<topic>-<session>.json`, for example `pets-7.json`. The `id` inside equals
the file name without `.json`. Topic ids are those of `content/catalogue.json`.

## 2. Examples

| File | Shows |
|---|---|
| `content/lessons/formula1-1.json` | Session 1 of a hobby: slots, core phrases, chunks as words, `hunt` |
| `content/lessons/data-science-1.json` | Session 1 of a job |
| `content/lessons/formula1-5.json` | Session 5: a person the learner names, `{pron}` and `{poss}` |
| `content/lessons/formula1-6.json` | A checkpoint |
| `content/lessons/formula1-8.json` | Session 8: the learner's own past with *was* |

## 3. Who you are writing for

An adult in Chile who speaks Spanish and almost no English, on a phone. Think of an older adult who has never
studied English and a younger one who left a bad course. Both must finish a lesson feeling "this was about me
and I could do it". What the product is after is the day they understand something in English without
trying; your lesson gives them words they will meet again.

## 4. The rules

1. **Every phrase is a true sentence the learner says about themselves, their own people or their own past.**
   If it is not true for everyone in the topic, it needs a slot whose options cover the common true answers.
2. **The session number decides the grammar** (the table below). It is the same in every topic. Do not use a
   form before its session, and do include what the session must contain.
3. **Five phrases. The first three are a complete short lesson** with at most five new words between them.
   `p1` is the one most worth saying to another person.
4. **Phrase length:** 2 to 7 words in session 1, 8 in session 2, 9 from session 3, counting the longest slot
   option (a name counts as 2).
5. **Only new words go in `words`,** and every fixed word of every phrase is taught there or in an earlier
   session of the topic. 6 to 9 in session 1, 4 to 8 afterwards. Teach chunks as one piece (*I like*,
   *my favorite*, *I was*). About a third at most are nouns of the topic; the rest are useful anywhere.
6. **No third-person verb with -s, ever:** no *likes, has, does, doesn't*. The learner's people get *is*,
   *can* and, from session 8, *was*.
7. **Own people.** From session 5, *he* and *she* are a person or pet the learner names, through `{pron}`
   (He's / She's, always first in the phrase) and `{poss}` (His / Her). Never write *He's, She's, His, Her* as
   fixed words. Never a public figure: *He's fast* about a driver is not a lesson phrase.
8. **Own past.** From session 8, a past statement starts with *I*, *It*, *We* or *My* and says what the
   learner did or how it was. After *My …* only *was* or *were*. Never a result: not *Ferrari won*, not
   *My team won*.
9. **`hunt`: three things to listen for this week.** At least two are words of your lesson; at most one is a
   short line of real content the learner only listens for (`"heard": true`), never a fact.
10. **Natural American English** (*favorite, soccer, movie*). Say each phrase aloud: would a person say it?
    Short is good. Contractions are the taught form (*I'm, don't, didn't*).
11. **Spanish that reads naturally in Chile, with no slang:** "tú", "auto", "computador", "celular", "fútbol",
    "en la mañana". No "usted", no Spain-only words.
    Prefer wording without gender. Where a word has one, **say whom it is about**, because the learner
    never reads a slash: about the learner, square brackets, "Estaba [cansado/a]", "Soy [enfermero/a]"
    (the page writes "cansada", "cansado" or "cansado o cansada" from the learner's own answer); about the
    person or pet of a lesson with `{pron}` or `{poss}`, bare, "divertido/a", in a slot option, a phrase or
    a question; about a thing the learner chose, bare, with `agree` (spec 4.2). Anyone else ("mi jefe/a")
    is reworded, "un amigo o una amiga", or gets a slot. The validator refuses the rest, and "el/la",
    "amigos/as", "(a)".
12. **Respelling by the rules of spec section 3,** one respelled word per English word, capitals on the
    stressed syllable. Use the lexicon's form when the word is there.
13. **No facts about real people or real results.** Real names appear only as the learner's own choice.
14. **Do not assume a life:** no assumed job, partner, children or retirement. Offer them as options.
    `daily-life` assumes nothing at all: learners of every three-session topic continue there.
15. **`pets` is cat-first:** option lists start with cats, and every phrase sounds right for a person with one
    cat.

## 5. Grammar by session

A row adds to the rows above it.

| # | Session | New here | A statement may start with | Must contain |
|---|---|---|---|---|
| 1 | Yo y mi tema | *I like, I'm, I* + action, *My (favorite) … is …* | *I, I'm, My, Hello, Hi* | 2 phrases with a slot (every session) |
| 2 | Lo que hago | *I don't*, *It's* + quality, *always, sometimes, never*, *and, but* | + *It, It's, The* | a negative; an *It's* |
| 3 | Conversemos | *I want to*, *I can, I can't*; two questions the learner asks | | exactly 2 questions, in `p4` and `p5`; *want* or *can* |
| 4 | Por qué | *because*; *really, very, too*; frames of 1 to 3 recombined | | *because*; one of *really, very, too* |
| 5 | Mi gente | `{pron}` + quality or noun; `{poss}`; *They're*; a name + *is* or *can* | + `{pron}`, `{poss}`, *They're*, a name the learner gave | 2 phrases about their own person or pet |
| 6 | Checkpoint | nothing | | |
| 7 | Cuándo y dónde | numbers, days, times; *There's, There are*; *When is…? How many…?* | + *There, There's* | a *There* phrase; a question the learner asks |
| 8 | Cómo estuvo | *I was, It was*; *yesterday, last week* | | 2 phrases with *was* |
| 9 | Qué hice | four to six past actions as words (*watched, went, made*); *we* | + *We* | 4 to 6 different past actions |
| 10 | Preguntas del pasado | *Did you…?*, *I didn't* | | a question with *Did*; a *didn't* |
| 11 | Lo que viene | *I'm going to*; *tomorrow, this weekend* | + *We're* | 2 phrases with *going to* |
| 12 | Checkpoint | nothing | | |

- **From week 3** (sessions 13 to 16, `docs/course-plan.md` and spec 4.4): each session is in a strand (13, 15
  the learner's interest; 14, 16 their life; `daily-life` writes both), counts only on sessions 1 to 12 and on
  its own strand, may have up to three questions (also in the core), puts reactions (*Me too.*) in `p4`/`p5`, and
  may give a question a `reply`. Nothing presupposes a person is alive: ask for someone the learner *sees*.
- **Questions the learner asks** (phrases ending in `?`): none before session 3; at most two, in `p4` and
  `p5`; session 10 may have one in the core. Openers: *Do, What, What's, Where, When, Who, How, Is, Are*; from
  3 *Can, And*; from 4 *Why*; from 8 *Was, Were*; from 10 *Did*.
- **Questions the learner hears** (`dialogue`): the same openers, and *Did* already in session 9.
- **Never:** *he, she, they* as bare words, *would, could, should, will*, *have* + past.
- **Tips** (`tip.id`) and **sounds** (`sound.id`) come from the lists in spec 4.2. The tip must be one for
  your session. A sound is used once per topic in each stretch of the course (weeks 5 to 8, weeks 9 to 12).
- **Units 4 to 12** (sessions 17 to 52): section 14 has their rows and the two new parts of a lesson.

## 6. The parts of a lesson, briefly

- `slots`: 2 to 4 questions in Spanish. `choice` with 2 to 8 options (9 at most where one was added later) `{en, es, say}` (at most 3 English
  words), or `name` for a proper name (at most one per lesson). `other: true` only on lists of proper names.
  **Free text goes into an English phrase only as a proper name.** A `name` slot and an `other: true` slot carry
  `name_of`: `person`, `pet`, `team`, `place`, `title` (a book, series, game or band) or `brand` (a make, a
  program, a language). A person's or a pet's name is asked as a name ("¿Cómo se llama…?"), never "¿Con quién…?"
  or "¿A quién…?", which invite "mi abuela" or a sentence. Anything that is not a name (a dish, a relative, a
  word) is a `choice`. The validator refuses the rest.
  A slot reused from an earlier session of the topic is copied exactly.
  A `name` slot about a favourite or a place (a player, an artist, a title, a city) carries `"optional": true`:
  the learner may tap «Prefiero saltar esta». Every phrase or question that uses it then carries `"skip":
  {en, es, say}`, neutral words held to the same rules, with no slot; a question answered by a skipped phrase is
  not asked. Never put words in the learner's mouth: «número uno» for "favorite" is a claim they did not make.
- `phrases`: `p1` to `p5`, each `{id, en, es, say}`, at most one slot of the lesson plus one reserved slot
  (`{name}`, `{pron}`, `{poss}`; in `my-interest` also `{thing}`, `{do}` and, in Spanish only, `{doinf}`).
  With `{pron}`, the Spanish is `{pron} es …` or `{pron} está …`; with `{poss}`, the Spanish says "Su".
- `words`: the new words and chunks, with an optional `note_es`.
- `tip`: one point, **shown in the learner's own phrase, not told** (spec 4.2, "Tip"). `scene_es` is the moment
  ("Alguien te pregunta a qué te dedicas."); `phrases[0]` is the phrase it is shown in; `focus` names what to mark
  inside the English (`"a"`, `"going to"`, `"{pron}"`, `"plant<s>"`) and must be there with every option of the
  slot; `show` is the picture: `missing` (a hole and two or three words to tap), `place` (three places to tap) or
  `match` (piece by piece over the Spanish); `text_es` says what the picture showed in at most 140 characters and two
  sentences; `why_es` (optional) is the longer reason, behind «¿Por qué?».
- `sound`: **optional, and never in weeks 1 to 4** (section 14, "Pronunciation by level"). One sound; each example word carries `mark`, the letters that make it (`"or"`, or `"exercis<e>"`), and
  `mark_say` for the respelling. The same short `text_es` and optional `why_es`.
- `hunt`: three `{en, es, say}`.
- `exercises`: 5 or 6, at least three types, every phrase practised once or twice.
- `dialogue`: `q1` to `q3`, each answered by a different statement of the lesson; `q1` and `q2` by core
  phrases. A question is asked in the part that teaches its answer, so `q3` reaches a three-phrase learner
  only when a core phrase answers it.
- `review`: from session 2, two or three `{lesson, phrase}` from earlier sessions of the topic, core
  phrases only (`p1` to `p3`).
- **A checkpoint** (sessions 6 and 12) has no slots, phrases, words, tip, sound, hunt or exercises: only
  `title_es`, `goal_es`, twelve `review` entries (core phrases, at least two from each of the five sessions
  before it, the six best first) and five `dialogue` entries `{lesson, question}` from at least three of
  those sessions. Write it last.
- **In `my-interest`,** `{thing}` counts as 3 words and `{do}` as 4, so keep the rest of the phrase short, and
  read every phrase with every interest row (`--render my-interest`).

## 7. Respellings and the lexicon

`content/say-lexicon.json` fixes the respelling of common words; the validator makes you use them. For any
other word, respell it by the rules and use the same form every time: the validator rejects a word respelled
two ways.

If you introduce a word you expect other topics to share (a day, a number, a common verb), record it in your
own file, `content/lexicon/<batch letter>.json`:

```json
{"format": 2, "words": {"engine": "EN-yin", "garden": "GAR-den"}}
```

The validator then holds your lessons to it. You never need this file to make a lesson valid; it only fixes
your own choices. The shared lexicon always wins. If your form and another batch's differ, the validator
reports it when the batches are merged, and the reviewer decides. If you think the shared lexicon is wrong,
say so in your report. Two special cases: *live* is `liv` after its subject or helper (*I live*, *to live*)
and `laiv` elsewhere (*see it live*); an abbreviation in capitals (*IT*) may have its own entry, apart from
the lower-case word.

**The validator also compares every respelling with a pronouncing dictionary** (CMUdict, American English)
and prints a `WARNING` when they disagree: the capitals are not on the syllable the dictionary stresses, a vowel
is not the one section 3.3 of the spec writes for that sound (`lik` for *like*, `MAR-ning` for *morning*), or
the number of syllables differs. A warning does not fail the run; it is a question you answer. Either the
respelling is wrong (most often the English spelling read as Spanish, or the stress of the Spanish cognate:
`JOU-tel`), and you fix it; or it is right and the dictionary is not (a name, a brand, a Spanish word, a
pronunciation it does not list), and you say so in your report with the word, the respelling and where a
learner's dictionary shows it, so the reviewer adds it to the accepted list (`ACCEPTED` in
`tools/content_check/pronounce.py`). Names and words the dictionary does not have are skipped; letters said one
by one (`es-kiu-EL`) are not compared. The check cannot hear consonants, and it accepts any one Spanish vowel
for a weak vowel.

**The level of your new words is checked too.** Each word of `words` is looked up in the CEFR-J Wordlist (A1 to
B2; a regular form counts as its headword). The course works at A1 until unit 8 and reaches the first edges of A2
in units 9 to 12 (`docs/course-plan.md`, section 1), and a new word may sit one level above that: **up to A2 in
units 1 to 8, up to B1 in units 9 to 12.** A word the list puts higher is a `WARNING` in units 1 to 3 and an
**error from unit 4 on**. First look for an easier word (*doctor for animals* is not it; *help* instead of
*assist* is). If the word is the topic's own and the learner needs it (*vet* for a pet owner, *race* for a
Formula 1 fan), keep it and record why in your lexicon file, beside `words`:

```json
{"format": 2, "words": {}, "above_level": {"vet": "the animal's doctor: a pet owner says it every month"}}
```

One lower-case word per entry, with a reason in a few words; the reviewer reads the reasons. Words the list does
not have (names, brands, the vocabulary of a trade such as *hive*) are not judged: the rule about re-using
earlier words still limits them.

## 8. How to work

1. Decide the slots first: what would a person in this topic want to say about themselves? Reuse session 1's
   slots later, with the identical definition.
2. Write all the phrases of a topic as plain English before any JSON, session by session, and check each
   against the grammar table. Plan which words each session teaches, so that later sessions can reuse them.
3. For each slot, write every option into every phrase that uses it, in English and in Spanish. Fix anything
   that reads wrong (gender, plural, article, *a / an*).
4. Fill in the files. Write the Spanish as you would say it, not word for word.
5. Validate, fix every error, then read your lessons with `--render`, aloud, English and respelling.
6. Read the spoken class with `--prompt` as if you were the tutor.

```
python3 tools/validate_content.py                      # everything; exits 1 on errors
python3 tools/validate_content.py --render pets        # your lessons with every slot option filled in
python3 tools/validate_content.py --prompt pets-1      # the text sent to ChatGPT for one lesson
python3 tools/validate_content.py --complete pets family   # when those topics are whole: nothing may be pending
python3 -m unittest tools/test_validate_content.py     # the validator's own tests (must stay green)
```

Lines that start with `PENDING` are not errors: they name things that wait for a lesson not yet written (a
checkpoint that reviews session 3 before session 3 exists; a word that an unwritten earlier session may
teach). They must be gone when your topic is whole: `--complete` followed by your topic ids fails on any that
remain and on any missing session. A three-session topic is whole with sessions 1 to 3, a twelve-session
topic with all twelve.

## 9. Checklist before you hand in

- [ ] `--complete` with your topic ids prints `OK`.
- [ ] `--render` read in full: every slot option gives a correct sentence in both languages.
- [ ] Each lesson's `p1` is something the learner will want to say to another person.
- [ ] Each session contains what its row requires, and nothing from a later row.
- [ ] No third-person verb (*likes, has, wins*) and no bare *he, she, they*, anywhere, including questions,
      options and `hunt`.
- [ ] From session 5: the person is one the learner names. From session 8: every past phrase is the
      learner's own, and none states a result.
- [ ] Later sessions reuse words and slots of earlier ones; `review` picks the phrases most worth
      remembering.
- [ ] Each `fill_gap` has one right answer only, given the Spanish shown.
- [ ] The tip is seen at a glance: read only the scene, the phrase with its mark and the two lines. Is the point
      there without opening «¿Por qué?»?
- [ ] `hunt` words are ones the learner is likely to hear in real content about the topic.
- [ ] A person who knows the topic would not find anything odd or wrong.

## 10. Common mistakes

| Mistake | Example | Instead |
|---|---|---|
| Respelling copies English spelling | *like* → `like`, *watch* → `watch` | `laik`, `uach` |
| Using `c`, `h`, `w` or doubled vowels | `cat`, `have`, `wi`, `fuud` | `kat`, `jav`, `ui`, `fud` |
| Past ending respelled as written | *watched* → `UA-ched` | `uacht` |
| Stress on the Spanish-sounding syllable | *computer* → `KOM-piu-ter` | `kom-PIU-ter` |
| Two respellings of one word | *team* as `tim` and `tiim` | the lexicon's, everywhere |
| Translating word for word | *I like soccer* → "Yo gusto fútbol" | "Me gusta el fútbol" |
| An option that breaks the Spanish | "Me gusta {like}" with "los números" | options that agree, or reword the phrase |
| An option that breaks the English | *I'm {role}* with "engineer" | put the article in the option: "an engineer" |
| A phrase true only for some | *I play every weekend.* | a slot, or a phrase true for all |
| A third-person verb | *My dad likes Ferrari.* *My cat doesn't sleep.* | *{pron} a big fan.* *{petname} can jump.* |
| *He's* or *Her* typed as a word | *He's my dad.* | `{pron} my {relation}.` |
| A public figure | *He's fast.* about a driver | the person the learner watches with |
| A real result | *Ferrari won.* *My team won.* | *It was great.* *I watched the race.* |
| A past phrase about someone else | *The race was long.* | *It was long.* |
| Grammar from a later session | *because* in session 2, *was* in session 5 | wait for its session |
| Too much new in the core | six new words in `p1` to `p3` | move a phrase to `p4`, or teach a chunk |
| British words or spelling | *favourite, football, film* | *favorite, soccer, movie* |
| A sound compared with Spain | «como la z de España» | describe it: «como una s dicha con la punta de la lengua afuera» |
| «es» before a plural option | «Mi plato favorito es las empanadas» | a singular option, or reword |
| Spain-only Spanish, or slang | "coche", "ordenador", "vale", "bacán" | "auto", "computador", "ya", "muy bueno" |
| Teaching a word twice | *I watch* in `words` of sessions 1 and 2 | list it once, reuse it freely |
| A distractor that also works | *I ___ Formula 1*: like / watch | words of another kind: like / my / team |
| A question harder than its answer | *How often do you usually train?* | *Do you train every week?* |
| A tip in grammar jargon | "El adjetivo antecede al sustantivo" | "Primero cómo es, después la cosa" |
| A tip that tells | nine lines on «a» and «an» | the learner's phrase with a hole, «a» and «an» to tap, two lines |
| A focus some option does not have | `"focus": ["a"]` with the option "an engineer" | `["a", "an"]` |
| A `hunt` line that states a fact | *Hamilton wins* | *lights out*, *what a race* |
| A checkpoint with something new | a new question in session 6 | only entries that point at earlier sessions |
| Assuming a life | *I play with my kids.* | a slot with options, none preselected |
| «my» through a slot, in a question someone asks | *Did you finish {unfinished}?* with "my code" | "the code", «el código» |
| A question that names one answer | *Is your favorite book long?*, answered «It's interesting.» | *What's your favorite book like?* |
| *And you?* before a question not about them | *And you? What day is it today?* | *And you? What do you do on Sundays?* |
| «a few» as «pocos» | *a few books*: «pocos libros» | «unos pocos libros» |
| The learner's gender left out of a tip or a goal | «no estoy seguro» | «no estoy [seguro/a]» |
| `z` for an s sound, a final s lost | *sandwiches* → `SAND-ui-chiz`, *months* → `manz` | `SAND-ui-chis`, `manzs` |
| Curly apostrophes | «I didn’t» | «I didn't» |
| Years that run out | *this year, last year, in twenty twenty-four* in 2027 | every year before *last year*; the validator warns |

## 11. What the validator cannot see

(It does see a both-genders form about the wrong person: in a lesson with `{pron}` or `{poss}`, a bare
"nervioso/a" is refused in any phrase or question whose English does not carry `{pron}`, `{poss}` or the name
slot, and in the options such a sentence shows. About the learner, write "[nervioso/a]".)

It checks format, limits, the session each word is allowed from, respelling shape and consistency. It cannot
tell whether the English is natural, the Spanish is right, a respelling matches the real sound, an irregular
past or third-person verb it does not know slipped in, whether a named person is a public figure, or whether
the lesson is interesting. Those are yours, and the reviewer will check them.

## 12. Your report

List the files you wrote, the validator's last line, and what you were unsure about: an option list that may
not cover real answers, a word whose respelling you doubted, a phrase you could not make true for everyone, a
word the shared lexicon lacks or has wrong, an adjective the validator took for a past tense. The reviewer
would rather read a doubt than find it. Authors of `my-interest` also list every interest row that reads
wrong inside one of their phrases.

## 13. Working in parallel: a unit or a topic without touching shared files

From week 4 on, several authors write at once, one per topic and unit. Each one touches only files that are
theirs, so nothing has to be merged by hand. `docs/architecture.md` has the same rules for engine and
validator work.

**Never edited by hand:** `content/index.json` (which lessons exist). It is not in the repository: the deploy
job writes it with `python3 tools/validate_content.py --write-index` and `tests/local_server.py` builds it on
the fly. A new lesson file is live as soon as it is merged; nothing lists it.

**Yours (one author per topic and unit):**

- `content/lessons/<topic>-<session>.json` for your topic and your unit's sessions (unit N is sessions
  13 + 4(N-3) to 16 + 4(N-3): unit 4 is 17 to 20). Your strand only: a hobby or job topic writes the topic
  sessions (17, 19), a life topic the life sessions (18, 20); `daily-life`, the fallback, writes both.
- Your own lexicon file, `content/lexicon/u<NN>-<topic>.json` (for example `u04-soccer.json`), in the format of
  section 7. Before you add a word, look for it in `content/say-lexicon.json` and every file of
  `content/lexicon/`: if it is there, use that form and do not repeat it. Two files may hold the same word only
  with the same respelling (the validator fails otherwise, after the merge, not as a git conflict).

**Written before the unit's lessons, by the unit's owner (an engine or validator agent, not a topic author):**

- `tools/content_check/units/unitNN.py`: the unit's grammar rows from `docs/course-plan.md` (the words a phrase
  may start with or use from its sessions, its tips) and what each session must contain. Until it is merged,
  the validator refuses any lesson of the unit ("later units wait for their grammar rows"). Copy
  `units/unit03.py`; nothing else in the validator changes.
- In `js/logic.js`, the unit's line in `UNIT_GOALS` and `UNIT_MOMENTS` (the page's names of the units are
  already there).

**Shared, changed only by the coordinator:** `content/catalogue.json` (a new topic only: a new unit of an
existing topic needs no change there), `content/interests.json`, `content/handoff.json`,
`content/say-lexicon.json`, the docs of the plan and the spec, and the validator's tests.

**Order for unit N:** (1) `units/unitNN.py` is merged; (2) `daily-life`'s sessions of the unit are merged, since
the fallback must have every session of every unit that any topic has started and CI runs `--complete` on
everything; (3) the topic authors, who may write in parallel with (2) but merge after it, each with
`python3 tools/validate_content.py --complete <topic>` green. Until (2) is merged, that command also reports
`topic daily-life: sessions [...] are missing`; that one line is expected and is not the author's to fix.

## 14. Units 4 to 12

Everything of sections 4 to 6 still holds (five phrases, the first three a whole short lesson; 4 to 8 new words; 2
to 4 slots; three dialogue questions; `review`; `hunt`; `exercises`). Each unit's rules are one file,
`tools/content_check/units/unitNN.py`; what several units share is in `limits.py`. Two whole lessons that pass
the validator are in `docs/examples/`: `daily-life-17.json` (unit 4) and `daily-life-21.json` (unit 5, with
`{he}`, a sound of the short list and `listen`). `tools/test_units.py` keeps them valid. Copy their shape.

### 14.1 What changes from unit 4 on (every unit)

- **Every question the learner asks carries `reply`,** and every lesson has at least one such question (up to
  three; they may sit in the core, and one in `p1` to `p3` reaches a three-phrase learner). The reply is the other
  person's short answer, `{en, es, say}`, no slots, at most seven words, made of taught words plus at most two new
  ones. The page uses it in **"Pregúntame tú"**: the learner asks the question aloud and the page answers with the
  reply; "Tu repaso", "Tu minuto" and the tutor use the same line. Nothing else to write for that step.
- **Pronunciation by level** (the owner's decision of 5 Dec 2026, `docs/course-plan.md`, decision 11).
  Weeks 1 to 4: understanding and daring to say things. **No `sound` in a lesson of unit 4** (an error), no
  `note_es` about how a word sounds, no tip about saying it correctly; `say` stays on every item as a quiet aid.
  Weeks 5 to 8: `sound` is optional, and only one of `final`, `long-i`, `sh`, `v`, `j`: sounds that change the
  meaning or block understanding (the *-s* of *likes*; *live* and *leave*). Use few. Weeks 9 to 12: `sound` is
  optional, any id of the list, as deliberate work on a phrase of the learner's own.
- **A new word above the unit's level is an error** (section 7): up to A2 in units 4 to 8, B1 in 9 to 12, unless
  your lexicon file records it under `above_level` with its reason.
- **At most 12 new words or chunks per strand in a unit** (your two lessons together; `daily-life` has two strands
  of 12), and **at least three of a lesson's five phrases are made mostly of earlier words**: half or more of the
  fixed words of the phrase were taught before this lesson (in sessions 1 to 12 your learners walked, or earlier in
  your strand).
- No sentence of an earlier session is repeated; a strand counts only on itself and on sessions 1 to 12 (as in
  week 3).

### 14.2 The rows

Sessions of unit N: 13 + 4(N−3) to 16 + 4(N−3); the first and third are the topic strand, the second and fourth the
life strand. A row adds to every row before it.

| Unit | Sessions | New here | A statement may also start with | Each lesson must contain | Tips (`tip.id`) |
|---|---|---|---|---|---|
| 4 "Números y horas" | 17–20 | numbers to 100, age (*{name} is seven*), the time, days, months, prices in pesos, a phone number; *What time…? How old…? How much is it?* | *At, On, In, Today* | 2 phrases with a number, an age, a time, a day, a month or a price (fixed or in a slot's options) | `numbers`, `time-at-on`, `how-many`, `age-is`, `how-old`, `how-much`, `what-time`, `tens-teens`, `days-on`, `months-in`, `prices`, `phone-number` |
| 5 "Mi gente hace cosas" | 21–24 | third person *-s* (*lives, plays, works, likes*), *has*, *doesn't*, *Does … ?*; the reserved slot `{he}` | | 2 phrases about a person or pet the learner named, with a verb in *-s*, *has*, *doesn't* or *Does…?* | `third-s`, `has`, `doesnt`, `does-question`, `he-she`, `his-her`, `be`, `too` |
| 6 "Mi día" | 25–28 | *I get up, I have breakfast, I take the bus*; *usually*; *first, then*; *in the morning*; *once a week* | *First, Then, Usually, Every, Once, Twice, After, Sometimes, Always* | 2 phrases that say when or how often (*usually, first, then, every, once, in the morning…*) | `routine`, `usually`, `first-then`, `in-the-morning`, `once-a-week`, `have-breakfast`, `frequency`, `time-at-on` |
| 7 "Ahora mismo" | 29–32 | *I'm watching / cooking*, *now*, *What are you doing?*, *I'm at home* | *Now, Right* (now) | 2 phrases with an action in *-ing* (fixed or in a slot's options; *going to* does not count) | `ing-now`, `im-ing`, `what-are-you-doing`, `now`, `at-home`, `im`, `routine` |
| 8 "Pedir y conseguir" | 33–36 | *I'd like…* (a chunk), *Can I have…? Can you…?*, *please, thank you, Excuse me*, *Where is…?* | *I'd, Excuse, Thank, Thanks, Please, A, An, One, Two, Just, Here*; a question also with *Excuse* | 2 phrases that ask for something (*I'd like, Can I, Can you, please, Excuse me*); *I'd* only before *like*; **`listen` in the unit's third and fourth session, from here to unit 12** | `id-like`, `can-i-have`, `can-you`, `please-thank-you`, `excuse-me`, `where-is`, `how-much`, `can`, `prices` |
| 9 "Lo que pasó" | 37–40 | about 20 irregular pasts as words over the four lessons (*saw, took, had, came, gave, got*), *first, then, after that*, *ago*; the past of the learner's own people | *Yesterday, Last, And, But* | 2 phrases in the past; 1 that says when or in what order (*first, then, after that, ago, yesterday, last*) | `past-irregular`, `past-ed`, `first-then-after`, `ago`, `people-past`, `did-question`, `didnt`, `was`, `last-yesterday` |
| 10 "Cómo me siento y qué pienso" | 41–44 | *I feel…*, *My … hurts*, *I think…*, *I don't think so*, *so* | *So, Maybe* | 2 phrases with *I feel*, *My … hurts* or *I think* | `i-feel`, `hurts`, `i-think`, `dont-think-so`, `so`, `because`, `its`, `really-very` |
| 11 "Planes" | 45–48 | *Let's…*, *Do you want to…?*, *I'll…* (a chunk, for offers), *better, bigger, more … than* | *Let's, I'll, Sure, OK, Okay* | 2 phrases that plan, invite, offer or compare | `lets`, `do-you-want-to`, `ill-offer`, `comparing`, `more-than`, `going-to`, `future-time`, `want-to` |
| 12 "Mi historia" | 49–52 | *When I was young, I…*, *years ago*, *now I…* | *When* | 1 phrase in the past; 1 with *when, ago, now, then* or *today* | `when-i-was`, `years-ago`, `now-i`, `story-order`, and every tip of units 1 to 11 |

Rules across the rows:

- **Third person, from unit 5, only about a person or pet the learner named.** A sentence with a verb in *-s*,
  *has*, *does* or *doesn't* carries `{he}` or the slot with their name (a `name` slot or an `other: true` list
  with `name_of` `person` or `pet`): *{gkname} plays soccer.*, *{he} doesn't like Mondays.*, *Does {gkname} live
  near you?* Never a team, a public figure or a relative by role: *Colo-Colo plays*, *My son lives in Viña* and a
  bare *he* or *she* are refused; after *My …* the verbs stay *is, are, can, was, were* (and *hurts* from unit 10).
  After the subject comes the verb in *-s* (*{he} usually cooks* is fine), never the bare verb.
- **`{he}`** is reserved, like `{pron}`: the page writes *He* or *She* from the learner's answer to "¿él o ella?".
  English and `say` carry it (`"say": "{he} laiks …"`); the Spanish may leave it out ("Le gusta la música."). Teach
  it once as the word `He` (`{"en": "He", "es": "él", "say": "ji"}`). From unit 5 a phrase may carry the name slot
  and one more slot of the lesson (*{person} lives {lives}.*). The slot that names the person is copied exactly
  from the earlier lesson that asked for it, so the learner is not asked twice; a relative is someone the learner
  *sees* or *talks to*, never assumed alive (decision 9).
- **The past of their people, from unit 9:** *{gkname} came to my house.*, *{he} made a cake.* A past statement
  still starts with *I, It, We, My*, or now their person, after an optional lead (*First, Then, After that,
  Yesterday, Last week, When I was young,*). Never a result.
- ***would, could, should, will* never.** *I'd* only in *I'd like*; *I'll* only as an offer or a plan of the learner
  (*I'll bring the bread.*). No present perfect. *they, their* stay out; *They're* and *them* are there.
- The validator cannot see a third-person or past verb it does not know, a comparative, or whether an *-ing* word
  is an action: the reviewer reads for those.

### 14.3 "Escucha a alguien": the `listen` field

Two other people talk; the learner only hears them, with the Spanish hidden, and then taps what they talked about.
Allowed from unit 5; **from unit 8 the second lesson of each strand (the unit's third and fourth session) must have
it.** A tiny one, from `docs/examples/daily-life-21.json`:

```json
"listen": {
  "title_es": "Dos personas hablan del barrio",
  "lines": [
    {"who": "a", "en": "Do you like your neighborhood?", "es": "¿Te gusta tu barrio?", "say": "du iu laik ior NEI-ber-jud"},
    {"who": "b", "en": "Yes, I do. It's great.", "es": "Sí. Es muy bueno.", "say": "ies ai du its greit"},
    {"who": "a", "en": "Really? Me too.", "es": "¿En serio? A mí también.", "say": "RII-li mi tu"}
  ],
  "about_es": ["De su barrio", "De su trabajo", "De la comida"]
}
```

- `lines`: 3 to 5, voices `a` and `b` in turns, `a` first; no slots (they are not the learner); each at most nine
  words and 48 characters; the session's grammar, as for a question the learner hears.
- Every word is one the learner has (this lesson's words and options, earlier sessions), or is in `gloss`: at most
  two `{en, es, say}` shown before listening. Leave `gloss` out when there is none.
- `about_es`: three short answers to «¿De qué hablaron?», **the right one first** (the page shuffles them); the two
  others plainly wrong for someone who understood.
- `title_es` says who is talking, not what about.

### 14.4 "Pregúntame tú": the `reply` field

No new field: it is the `reply` of a question phrase (14.1). From `docs/examples/daily-life-17.json`:

```json
{"id": "p1", "en": "What time do you get up?", "es": "¿A qué hora te levantas?", "say": "uat taim du iu guet ap",
 "reply": {"en": "At six thirty.", "es": "A las seis y media.", "say": "at siks ZER-ti"}}
```

The reply is what a real person might answer about themselves: short, true-sounding, never about the learner.

### 14.5 Before you hand in a unit

```
python3 tools/validate_content.py --complete <topic>     # your strand of the unit is whole, nothing pending
python3 tools/validate_content.py --render <topic>       # every option in every phrase, with He and She
python3 -m unittest tools/test_units.py                  # the unit rules themselves (must stay green)
```
