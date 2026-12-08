# Content spec, version 2

How lessons are designed, written, stored and checked. Lessons are written ahead of time and shipped as static
files, because no AI runs on the site. Authors write from `docs/content-authoring.md`, which is the short form
of this document; `tools/validate_content.py` enforces what a machine can check, and a reviewer checks the rest.

`docs/content-plan.md` is the binding outcome of the design debate. This spec implements it; where the two
differ, the plan wins and this file is wrong.

| What | Where |
|---|---|
| Lessons, one file each | `content/lessons/<topic>-<session>.json` |
| Interest catalogue (the hand-made topics) | `content/catalogue.json` |
| Interests for the generic topic | `content/interests.json` |
| ChatGPT hand-off templates, limits, note test cases | `content/handoff.json` |
| Fixed respellings of common words | `content/say-lexicon.json`, plus `content/lexicon/<batch>.json` |
| Validator, reference algorithms, tests | `tools/validate_content.py`, `tools/test_validate_content.py` |
| Brief for authors | `docs/content-authoring.md` |
| Examples to imitate | `content/lessons/formula1-1.json` (session 1), `data-science-1.json` (a job), `formula1-5.json` (own people), `formula1-6.json` (checkpoint), `formula1-8.json` (own past) |

The JSON files are the source of truth. Where this document repeats them (the hand-off text, the catalogue
table), the file wins.

## 1. Decisions

The plan (`docs/content-plan.md`) holds the decisions about the path, the lesson size, placement, the spoken
class, daily contact, milestones, progress and the generic topic. What remains here are the decisions about
how the content is written. "Unsure" marks the ones a test with a real beginner could overturn.

1. **Every phrase the learner says is a true sentence about them.** They choose the facts in Spanish from fixed
   options or give a proper name. Proper names (a team, a pet, a colleague, a city) personalise at no
   vocabulary cost.
2. **No free Spanish text is translated.** Without AI it cannot be done correctly, and a wrong sentence taught
   as right is the worst outcome.
3. **Phrases are taught as whole chunks, with one remark per lesson, in Spanish, after the learner has already
   said the phrases.**
4. **Contractions are the taught form** (*I'm*, *don't*, *He's*, *didn't*): this is a speaking product and that
   is what the learner will hear. The full form is mentioned once. Slightly unsure.
5. **American English** in spelling, words and target pronunciation: the browser's and ChatGPT's default voices
   are American.
6. **Respelling uses only Spanish letters, capitals for stress, and one length mark (`ii`).** Simple rules are
   what make different authors agree. Unsure about `ii`: it separates *eat* from *it* but adds visual noise.
7. **"Latin accent, then American accent" becomes: the respelling (read by the learner, optionally by a
   Spanish voice), then slow English, then normal English.** Section 3.4. Unsure, and untested by ear.
8. **Speech recognition encourages and never grades or blocks.**
9. **The ChatGPT tutor speaks Spanish and says in English only the phrases on the list;** it judges whether it
   understood each phrase, never the accent.
10. **He and she come through two reserved slots** (`{pron}`, `{poss}`), never as fixed words, so a phrase is
    never wrong for the person the learner named. This goes beyond the plan, which reserves only `pron`.
11. **The hand-off limit was 1,600 characters, not 1,500 (2,900 since 3 Dec 2026, see section 6).** The plan added the week line and kept the last
    class, its note and two review phrases. A normal later class is about 1,500 characters with all of them,
    so at 1,500 the week would be cut almost every time. The encoded link is about 2,400 bytes. If the test in
    section 9 shows a problem, lower `max_chars` in `content/handoff.json`; the cut order does the rest.
12. **One file per lesson, strict format, no optional extras.** Bulk authoring needs one way to do each thing.

## 2. The lesson

### 2.1 Who it is for

An adult Spanish speaker in Chile who knows little or no English (A0 to A1), on a phone, possibly not
technical, possibly older. They need to feel within the first two minutes that the class is about them
and that they can do it. The goal the product is judged against is in `docs/north-star.md`: the moment the
learner notices they understood English without trying. Lessons exist to make that moment more likely.

### 2.2 Principles

1. **Meaning first.** The learner sees the Spanish meaning before saying anything in English.
2. **Spanish is the language of the class.** Every instruction, explanation and piece of feedback is in
   Spanish. English appears only in the target phrases and questions.
3. **Whole phrases, then one remark.** The learner says *My favorite team is Ferrari* before anyone mentions
   word order. One short Spanish remark follows, comparing with Spanish.
4. **True sentences.** After the learner fills the slots, every phrase is a fact about them, their own people
   or their own past.
5. **Say it aloud, many times, with nobody judging.**
6. **Small load.** Five phrases; the first three are a complete lesson and carry at most five new chunks.
7. **Help that fades inside the lesson.** First the full phrase is on screen; by the dialogue the learner sees
   only the Spanish cue, with the phrase one tap away.
8. **Earlier phrases come back,** in the next lesson, at the checkpoints and on days without a lesson.
9. **The lesson points outward.** It ends with a sentence to say to someone and three things to listen for in
   real English during the week.

### 2.3 The steps

About ten minutes for five phrases, about six for the three-phrase core. Which pace a learner gets is a
setting (section 8).

| # | Step (name on screen) | What happens | Uses |
|---|---|---|---|
| 1 | ¿Te pasó? (from the learner's second lesson) | Three chips, one per thing the last lesson asked them to listen for: "¿Escuchaste alguna?". A yes records the milestone `caught_word` the first time | the last lesson's `hunt` |
| 2 | Tu clase de hoy | Title and what the learner will be able to say, in Spanish | `title_es`, `goal_es` |
| 3 | Cuéntame de ti | The learner answers 2 to 4 questions in Spanish by tapping options; at most one asks for a name, typed or dictated. Answers are saved and reused | `slots` |
| 4 | Recuerda (from session 2) | Two or three earlier phrases: Spanish cue, the learner says it, then sees and hears it, and taps "me acordé" or "todavía no". The learner's own due phrases come first; the lesson's list fills in (course plan, decision 13) | `review` |
| 5 | Inténtalo primero (doors 2 and 3) | Each new phrase as a Spanish cue first; the learner tries it and taps "lo sabía" or "todavía no". Known phrases are skipped in step 6 | `phrases` |
| 6 | Escucha y repite | One phrase per screen: Spanish meaning, English, respelling, audio slow then normal, the learner repeats. New words of that phrase listed below | `phrases`, `words` |
| 7 | Fíjate | One point about a pattern, shown in the learner's own phrase (a word to tap, a place to tap, or piece by piece over the Spanish), and one sound with its letters marked | `tip`, `sound` |
| 8 | Practica | Tap exercises, checked by the page | `exercises` |
| 9 | Conversa | The page asks the questions aloud; the learner answers aloud with their own phrase | `dialogue` |
| 10 | Ya puedes decir | The learner's phrases in a list; one sentence to say to someone today (`p1`, or another they pick); "Esta semana, escucha: *race, team, driver*"; the button for the spoken class | `phrases`, `hunt`, hand-off |

Why this order: understand (6), notice (7), recognise (8), produce with a cue (9). Recognition comes before
production because it is easier, and an early success keeps a nervous adult going. The remark comes after the
learner has said the phrases so that it explains something they already own.

A **checkpoint** (sessions 6 and 12) has its own steps and teaches nothing new: recall of twelve core phrases
from Spanish cues; a listening check of the same twelve with the Spanish hidden ("Entendiste 10 de 12 sin ver
el español"); five questions answered aloud; a one-minute talk, saying their phrases in a row; the optional
recording. It is complete on the site, without ChatGPT.

### 2.4 How the lesson is about the learner without AI

- **The topic** comes from their own words, matched against the catalogue and the interest table (section 7).
- **Slots.** Each lesson asks 2 to 4 questions in Spanish. A `choice` slot offers fixed options, each written
  ahead of time in English, Spanish and respelling. A `name` slot takes a proper name, which is the same in
  both languages. With `other: true`, a list of proper names also accepts a typed one.
- **Their name** is available to any phrase as `{name}`, from the profile.
- **Their people.** From session 5 the learner names a person or a pet, says whether it is "él" or "ella", and
  the phrases use `{pron}` and `{poss}`.
- **Memory.** Slot answers are stored in the profile, shown under "Lo que sé de ti", reused by later lessons of
  the topic (a slot keeps the same definition across lessons) and editable.
- **Mis frases.** Every phrase the learner completes is kept, filled in, as their own phrasebook. Replaying it
  counts as the day's contact with English.
- **The spoken class** carries the filled phrases, the last class and the learner's week.

"About me" means their topic, facts picked from written options, their names, their people and their week.
It cannot translate what they write, say a sentence nobody wrote, or know this week's race. Options must
therefore cover the common true answers; where no list can, use a proper name.

### 2.5 Speaking and listening on the site

- Audio is the browser's speech synthesis: English at a slow rate and a normal rate, an `en-US` voice when the
  device has one. The rates are a setting, 0.7 and 1.0 by default. There is no recorded audio.
- In "Escucha y repite", the main button plays slow, waits about a second and a half, then plays normal.
- Speech recognition, where the browser has it, shows "Escuché: …" and compares against the question's
  `keywords` plus the words of the chosen slot value. One keyword heard is enough for a tick. A miss is worded
  as the microphone's fault ("El micrófono no captó bien. Sigamos."), and after two misses "Lo dije en voz
  alta" becomes the main button. The lesson never waits for recognition.
- There is no pronunciation score anywhere on the site.

## 3. Pronunciation

### 3.1 What the respelling is

Every English phrase, word and option has a `say` field: the phrase rewritten so that a Spanish reader, reading
it by Spanish rules, says it roughly right. *I like Formula 1* is `ai laik FOR-miu-la uan`. It is a bridge, not
phonetics. The audio is the model. The respelling exists so the learner is not left alone with English
spelling, which misleads a Spanish reader (*like* read as "li-ke").

Target: general American pronunciation, careful speech.

### 3.2 Form

- One respelled word per English word, in the same order, separated by spaces. A contraction is one word. A
  number is spelled as it sounds (`1` → `uan`). A slot stays as it is (`{team}`).
- Words of several syllables are split with hyphens, and the stressed syllable is in capitals: `FA-mi-li`,
  `kom-PIU-ter`. Exactly one stressed syllable per word.
- One-syllable words are in lower case: `laik`, `tiim`.
- Letters only. No accents, no punctuation, no digits.
- The same English word is respelled the same way everywhere. `content/say-lexicon.json` fixes the common
  words; the validator also rejects a word respelled two ways in two lessons.

### 3.3 Sounds

Write the sound, never the English spelling.

| English sound | Example | Write | Notes |
|---|---|---|---|
| long i (*see, team*) in a stressed syllable | team, easy | `ii` | `tiim`, `II-si`. The only doubled vowel |
| long i unstressed, short i (*sit, it*) | happy, it | `i` | `JA-pi`, `it` |
| a of *day* | day, race | `ei` | `dei`, `reis` |
| e of *bed* | every | `e` | `EV-ri` |
| a of *cat*, u of *cup*, American o of *not, job* | fast, fun, job | `a` | `fast`, `fan`, `yab`. Three sounds, one letter: Spanish has no closer vowels |
| o of *saw, talk, small* | small, walk | `o` | `smol`, `uok` |
| o of *go* | home | `ou` | `joum` |
| u of *food* and of *good* | food, good | `u` | `fud`, `gud` |
| i of *like* | like, my | `ai` | `laik`, `mai` |
| ou of *house* | how | `au` | `jau` |
| oy of *boy* | boy | `oi` | `boi` |
| ur of *work, first, learn*, and unstressed *-er, -or, -ar* | work, driver, doctor | `er` | `uerk`, `DRAI-ver`, `DAK-ter` |
| ar, or, ear, air | car, for, here, where | `ar`, `or`, `ir`, `er` | `kar`, `for`, `jir`, `uer` |
| weak vowel (schwa) | about, seven, family | the Spanish vowel of the letter it is spelled with | `a-BAUT`, `SE-ven`, `FA-mi-li`. Spelled u or ou: `a` (`FEI-mas`) |
| h | have, home | `j` | `jav`. Never written `h` |
| y of *yes*, and the y sound in *use, music* | yes, use | `i` before the vowel | `ies`, `ius`, `MIU-sik`. One exception: *year* is `yir`, because `iir` is read "ir", which is *ear* |
| j of *job*, g of *engineer*; s of *usually* | job, usually | `y` + vowel | `yab`, `en-yi-NIR`, `IU-yu-a-li` |
| the same j sound at the end of a syllable | page, language | `ch` | `peich` |
| sh | she, English | `sh` | `shi`, `IN-glish` |
| ch | watch | `ch` | `uach` |
| th of *the, this* | the, this | `d` | `de`, `dis`. Close to the d of "nada" |
| th of *think, three, with* | think | `z` | `zink`, `zrii`, `uiz`. `z` is used for nothing else |
| s and z | is, music | `s` | `is` |
| k, hard c, q | car, quick | `k` | `kar`, `kuik`. Never `c` or `q` |
| hard g | go, get, give | `g`; `gu` before e or i | `gou`, `guet`, `guiv` |
| w | watch, one, we | `u` + vowel | `uach`, `uan`, `ui` |
| v | very | `v` | `VE-ri` |
| ng | morning | `ng` | `MOR-ning` |
| x | six | `ks` | `siks` |
| *-tion*, *-ture*, *-le* | station, picture, people | `shon`, `cher`, `ol` | `STEI-shon`, `PIK-cher`, `PII-pol` |
| plural or verb *-es* after s, ch, sh | races, watches | `is` | `REI-sis`, `UA-chis` |
| silent letters | like, know, write | not written | `laik`, `nou`, `rait` |

Not used at all: `c` alone, `h` alone, `q`, `w`, `x`, `ñ`, `ll`, `rr`, accents, and doubled vowels other than
`ii`. Function words keep the short forms in the lexicon (`mi`, `ui`, `iu`, `tu`, `du`, `de`).

Proper names follow the same rules, by their usual American pronunciation: Ferrari is `fe-RA-ri`, Python is
`PAI-zan`. Letters said one by one are spelled as they sound: SQL is `es-kiu-EL`.

What the respelling cannot do, and the audio must: the difference between the three sounds written `a`; the
English r, which never rolls; `v` against `b`; the American t in *water*, which stays `t` here because it is
understood everywhere.

Each lesson also teaches one sound in Spanish (`sound`, section 4.2), from a fixed list of the sounds Spanish
speakers most need. Past forms follow the sound, not the spelling: *watched* is `uacht`, *played* is `pleid`,
*wanted* is `UAN-tid`.

### 3.4 "Latin accent, then American accent"

The owner's idea: hear a phrase as a Latin American would say it, then as an American would.

What browser voices cannot do:

- There is no voice that speaks English with a Latin American accent. English voices are native-sounding, and
  which ones exist depends on the phone.
- A Spanish voice given English text does not produce an accent. It reads the letters as Spanish ("li-ke"),
  which is how someone who knows no English would read it. That would teach errors.
- The site cannot control the quality of either voice, and there is no recorded human on either side.

What they can do, and what I chose:

1. **The respelling is the "Latin" step.** It is the phrase made only of Spanish sounds. The learner reads it
   aloud themselves, which is the useful part of the idea: starting from sounds they already have.
2. **Optionally, a Spanish voice reads the respelling.** Given `ai laik FOR-miu-la uan`, a Spanish voice says
   something close to English spoken with Spanish sounds. Before speaking it, the page lower-cases it, removes
   the hyphens, turns `ii` into `i` and puts a written accent on the vowel of the capitalised syllable
   (`FOR-miu-la` → `fórmiula`), so the voice stresses it correctly. The button is labelled "Así se lee", never
   presented as correct English.
3. **Then the English voice, slow, then normal.** This is the model the learner copies.
4. **The best American voice the learner has is ChatGPT's**, in the hand-off, where the tutor says each phrase
   slowly and waits.

So the sequence on a phrase is: read it (and optionally hear it read) with Spanish sounds, hear it slow in
English, hear it at normal speed, say it.

Doubts. Step 2 is untested by ear: it was designed without audio, and Spanish voices may stumble on invented
spellings. It needs five minutes of listening on the owner's phone and on an iPhone before it ships; if it
sounds wrong, remove the button and nothing in the content changes. There is also a teaching risk: a voice
modelling the approximate version may fix the accent instead of bridging to the real one. Steps 1, 3 and 4 do
not depend on it.

## 4. The lesson file

One JSON object per file, UTF-8, named `<topic>-<session>.json`. Every field below is required unless marked
optional. Unknown fields are errors.

### 4.1 Top level

| Field | Type | Meaning |
|---|---|---|
| `format` | number | Always `2` |
| `id` | string | `<topic>-<session>`, equal to the file name |
| `topic` | string | A topic id from `content/catalogue.json` |
| `lesson` | number | The session on the spine, 1 to 12. It decides the grammar allowed (4.4). A topic goes to 3 or to 12 (`sessions` in the catalogue) |
| `kind` | string | `checkpoint` for sessions 6 and 12, `lesson` for the others |
| `level` | string | `a0` |
| `title_es` | string | Title in Spanish, at most 40 characters. Also said by the ChatGPT tutor |
| `goal_es` | string | "Vas a poder decir…": what the learner can say afterwards, at most 160 characters |
| `slots` | list | 2 to 4 questions the learner answers in Spanish (the generic topic may have fewer) |
| `phrases` | list | Exactly 5 target phrases, in teaching order; the first 3 are the core |
| `words` | list | The new words and chunks of this lesson |
| `tip` | object | One remark on a pattern |
| `sound` | object | One remark on a sound |
| `hunt` | list | Exactly 3 things to listen for during the week |
| `exercises` | list | 5 or 6 exercises |
| `dialogue` | list | Exactly 3 questions the page asks aloud |
| `review` | list | From session 2: 2 or 3 earlier phrases to recall, played when the learner has few due ones (course plan, decision 13). Absent in session 1 |

A **checkpoint** has `format`, `id`, `topic`, `lesson`, `kind`, `level`, `title_es`, `goal_es`, and only two
content fields: `review` and `dialogue` (4.2). It has no slots: it uses the learner's saved answers.

### 4.2 Parts

**Slot**, type `choice`:

| Field | Meaning |
|---|---|
| `id` | 2 to 12 lower-case letters. Used in phrases as `{id}`. Not a reserved name (below) |
| `type` | `choice` |
| `ask_es` | The question, in Spanish, at most 60 characters |
| `options` | 2 to 8 options (9 at most, where one was added to a full slot later), each `{en, es, say}`. `en` has at most 3 words and 24 characters, no punctuation, and Spanish accents only in a proper name (Valparaíso, Pucón) or a Spanish word kept as it is (en = es); `es` at most 32 characters |
| `other` | Optional, `true`: the learner may give a proper name instead. Only allowed when every option has `en` equal to `es` (a list of proper names) |
| `name_of` | Required with `other`: the kind of proper name typed (`person`, `pet`, `team`, `place`, `title`, `brand`) |

**Slot**, type `name`: a proper name (a person, a pet, a team, a place, a brand), typed or dictated.

| Field | Meaning |
|---|---|
| `id`, `type`, `ask_es` | As above, with `type: "name"` |
| `placeholder_es` | Hint inside the box, at most 40 characters. Do not name a real person in it |
| `max` | Optional, 2 to 24 characters (24 if absent): the longest name of a pet, a team, a place or a brand, and how the 48-character rule counts a typed name. A title or an artist's name takes 40 characters and a person's 30, whatever `max` says (js/logic.js `nameMax`: real titles, long Chilean names); the hand-off is checked with those |
| `name_of` | Required: `person`, `pet`, `team`, `place`, `title` or `brand`. For a person or a pet, `ask_es` asks for the name ("¿Cómo se llama…?"). Free text never goes into an English phrase unless it is a proper name; anything else is a `choice` (tester round 1) |

A given value is shown and spoken as given; its respelling is the value itself. At most one `name` slot per
lesson. A slot id used in two lessons of a topic must have the identical definition in both, so the learner's
answer stays valid.

**Reserved slots.** The page fills these; a lesson uses them without declaring them.

| Slot | English | Spanish | Respelling | Where |
|---|---|---|---|---|
| `{name}` | the learner's name | the same | the same | anywhere |
| `{pron}` | `He's` / `She's` | `Él` / `Ella` (the author writes the verb: `{pron} es mi papá.`) | `jiis` / `shiis` | from session 5; always the first word of the phrase |
| `{poss}` | `His` / `Her` | not used: Spanish says `Su` for both, written as a fixed word | `jis` / `jer` | from session 5 |
| `{thing}` | the interest as a noun (*fishing*) | `thing.es` (*la pesca*) | `thing.say` | generic topic only |
| `{do}` | the interest as an action (*go fishing*) | `do.es`, the "yo" form (*voy de pesca*) | `do.say` | generic topic only |
| `{doinf}` | Spanish text only | `do.es_inf`, the infinitive (*ir de pesca*), for "Quiero {doinf} más" | | generic topic only |

When a lesson uses `{pron}` or `{poss}`, the page asks once "¿Él o ella?" right after the slot that names the
person. In the Spanish of that lesson, the page then resolves endings written "o/a" to the answer
("divertido/a" becomes "divertida", "jefe/a" becomes "jefa", "profesor/a" becomes "profesora"), in slot
options, phrases and dialogue questions only, so every such ending in that lesson must describe the named
person or pet, never the learner.

A lesson without a person may name a choice slot in the optional field `agree` (`"agree": "ride"`): each
option of that slot then carries `"g": "m"` or `"g": "f"`, the gender of its Spanish noun, and the page
resolves the lesson's "o/a" endings to the option the learner chose ("mi moto": "Es rápida."). Use it for
adjectives that describe a thing the learner picked.

**Both-genders Spanish.** The learner never reads a slash. Every form written "x/a" says whom it is about:

- **The learner: square brackets.** "Estaba [cansado/a].", "Soy [científico/a] de datos.", "[profesor/a]
  [universitario/a]". Allowed in any Spanish text of a lesson. The page asks once, in the first run, "¿Cómo
  prefieres que te hablemos?" ("Como a ella", "Como a él", "Prefiero no decir"; kept in the profile as `set.g`,
  changed under "Sobre mí", and asked once of a profile that has no answer) and writes the form when it
  loads the lesson: "cansada", "cansado", or both words in full, "cansado o cansada".
- **Someone or something else: bare,** resolved from that referent as above (`{pron}`/`{poss}`, or `agree`),
  and only in slot options, phrases and dialogue questions. Never from the learner's answer.
- **Nobody the page knows** ("mi jefe/a" with no slot): reword ("un amigo o una amiga") or give it a slot.

The feminine is made from the masculine: final "o" or "e" becomes "a" (jefe, jefa), "ón" becomes "ona",
"és" becomes "esa", any other ending adds "a" (profesor, profesora). A word that does not follow this is
written out. The validator refuses a bare form where nothing resolves it, any other slash form ("el/la",
"amigos/as", "(a)"), and, in a lesson with a person, a bare form in a sentence that opens with *I* (it would
take the person's gender). Text limits count a bracketed form without its brackets.

*He's, She's, His, Her* are never written as fixed words in a lesson: the
validator rejects them. They may be listed in `words` when the lesson uses the slot. The filled sentence is
capitalised by the page, so the stored values are lower case.

**Phrase**: `{id, en, es, say}`.

- `id`: `p1` to `p5`, in order.
- `en`: the English sentence. One sentence, ending in a full stop, or a question mark where 4.4 allows a
  question. At most one slot of the lesson, plus at most one reserved slot. Only letters, digits, straight
  apostrophes, hyphens and `. , ?`.
- `es`: the natural Spanish for it, at most 70 characters, with the same slots.
- `say`: the respelling (section 3), with the same slots.

The page fills the slots and capitalises the first letter, so a Spanish sentence may begin with a slot
(`{task} todas las semanas.`). Every option of a slot must read correctly in every phrase that uses it, in
both languages: check gender, number and articles. `--render` prints every combination. It prints all of
them, including ones no learner would choose ("She's my dad"); what matters is that each is grammatical.

`p1` to `p3` are the core: statements that make sense as a lesson on their own, with at most five of the
lesson's new `words` between them. `p4` and `p5` extend it. `p1` should be the sentence most worth saying to
another person: the last screen offers it for that.

**Word**: `{en, es, say}` and optional `note_es`.

- `en`: a new word or a chunk taught as one piece (*I like*, *my favorite*, *every week*), 1 to 3 words,
  exactly as it appears in a phrase.
- `es`: its meaning, at most 40 characters.
- `note_es`: optional, at most 90 characters: a false friend, a usage note.

`words` lists what is new in this lesson and nothing else. Every fixed word of every phrase must be in `words`
of this lesson or an earlier lesson of the same topic; proper nouns, *I* and digits are exempt. Slot options
are not listed: the page adds the learner's chosen values to their word list. A learner who arrives from
another topic first taps through this topic's earlier words (section 8).

**Tip**: `{id, title_es, scene_es, phrases, focus, show, text_es}` and optional `why_es`. One pattern, **shown, not
told**: the learner sees it in their own phrase and reads at most two short sentences about it (the owner's phone, 5
Dec 2026: nine lines of yellow text about a letter that the phrase under it did not even mark). The page draws it
(`js/app/notice.js`); the validator holds every tip to this (`tools/content_check/lesson/notice.py`).

| Field | Meaning |
|---|---|
| `title_es` | The point as a heading, at most 50 characters |
| `scene_es` | The moment the phrase is said, one short line, at most 80 characters: "Alguien te pregunta a qué te dedicas." The point arrives through the learner's own phrase in a small situation, never as a rule |
| `phrases` | One or two phrases of the lesson. **The first is the one the point is shown in**, with what the learner chose for its slot; the second, if it carries the focus too, is listed under it. A tip whose first phrase is `p4` or `p5` is shown after those two phrases are taught |
| `focus` | 1 to 3 things to mark inside the English: a word or words (`"a"`, `"going to"`), a slot (`"{pron}"`: what the learner chose), or a word with the part to mark between `<` and `>` (`"plant<s>"`). Whole words, any case. **At least one must be in the first phrase with every option of its slot**; the first one found is the hole of a `missing` and the piece of a `place`. Marked with the yellow highlighter, and named for a screen reader ("Fíjate en: an.") |
| `show` | The picture (below) |
| `text_es` | What the picture showed, in words: **at most 140 characters and two sentences**, by contrast with Spanish, in everyday words ("pasado", "pregunta"; never "auxiliar" or "tercera persona") |
| `why_es` | Optional, at most 320 characters: the longer reason, behind «¿Por qué?». Nobody has to open it |

`show` is one of:

- `{"kind": "missing", "options": [...]}`: the phrase with a hole where the focus goes, and 2 or 3 words to tap
  (at most 12 characters each), one of them the focus for every option of the slot: `["a", "an"]`, `["It's", "Is"]`,
  `["to", "nada"]` (the Spanish "nada" is the learner's instinct: Spanish puts nothing there). Any tap shows the
  phrase whole, with the focus marked; a wrong one is never a mistake that blocks.
- `{"kind": "place"}`: the phrase without the focus and three places to tap ("¿Dónde va *always*?"). The focus is
  whole words of the phrase, or a whole slot; never part of what the learner chose.
- `{"kind": "match", "chunks": [{es, en}, ...]}`: the phrase piece by piece, each English piece over its Spanish, 2
  to 5 pairs in the order of the English. The English pieces spell the phrase; a Spanish piece is at most 24
  characters and may be a word-for-word gloss (`{"es": "soy, estoy", "en": "I'm"}`); an empty text on one side means that
  language says nothing there. No tap.

`id` comes from this list, by session:

| Session | `id` | The point |
|---|---|---|
| 1 | `subject-i` | English always says *I*: "Veo" is *I watch*, never just *watch* |
| 1 | `adjective-first` | *favorite team*: the quality goes before the thing |
| 1 | `i-like` | *I like* is "me gusta": the person comes first, and there is no "me" |
| 1 | `a-with-jobs` | A job takes *a*: *I'm a teacher* |
| 1 | `im` | *I'm* is *I am*; it covers both "soy" and "estoy" |
| 2 | `dont` | To say no, put *don't* before the action |
| 2 | `its` | *It's* cannot be dropped: "Es divertido" is *It's fun* |
| 2 | `frequency` | *always, sometimes, never* go before the action |
| 2 | `and-but` | Joining two ideas with *and*, *but* |
| 2 | `plural-s` | Plurals add *s*, and the quality word does not change |
| 3 | `want-to` | *I want to* + action |
| 3 | `can` | *I can* + action, with no *to* |
| 3 | `questions-do` | A question starts with *Do you…?* |
| 3 | `and-you` | *And you?* returns the question |
| 4 | `because` | *because* gives the reason, and the reason is a whole sentence: *because it's fast* |
| 4 | `really-very` | *really* goes before the action, *very* before the quality |
| 4 | `too` | *too* at the end means "también" |
| 5 | `he-she` | *He's* for him, *She's* for her; English never drops it |
| 5 | `be` | *am, is, are* are one verb, and it is both "ser" and "estar". The only place "to be" is named |
| 5 | `his-her` | *his* and *her* depend on the owner, not on the thing |
| 5 | `theyre` | *They're* for several people or animals |
| 7 | `there-are` | *There's* one, *There are* several: "hay" |
| 7 | `numbers` | Saying numbers and ages: *She's two* has no "años" |
| 7 | `time-at-on` | *at* with the hour, *on* with the day |
| 7 | `how-many` | *How many…?* asks for a number |
| 8 | `was` | *am* and *is* become *was* |
| 8 | `last-yesterday` | *yesterday*, *last week*, *last Sunday* go at the end |
| 9 | `past-ed` | Many actions in the past end in *-ed*, and the *e* is not said |
| 9 | `past-irregular` | Some actions change completely: *go* becomes *went*. They are learned as words |
| 9 | `we` | *We* for "nosotros", with the same form of the action |
| 10 | `did-question` | A past question starts with *Did you* and the action goes back to its base form |
| 10 | `didnt` | *I didn't* + the base form |
| 11 | `going-to` | *I'm going to* + action for plans |
| 11 | `future-time` | *tomorrow*, *this weekend*, *next week* |

**Sound**: `{id, title_es, text_es, words}` and optional `why_es`. One sound, described in Spanish by what the mouth
does or what Spanish sound it resembles: `text_es` in at most 140 characters and two sentences, the rest in `why_es`
(at most 320). `words` holds 1 to 3 examples `{en, say, mark}` that are words of this lesson; `mark` is the letters
of the word that carry the sound (`"or"` in *work*: their first place), or the word with them between `<` and `>`
(`"exercis<e>"`), and the optional `mark_say` is the same for the respelling (`"er"` in `uerk`). The page marks both.
No sound is used twice in a topic. `id` comes from this list:

| `id` | The point |
|---|---|
| `h` | *have, He's*: a soft "j", only breath |
| `th-d` | *the, this*: like the d of "nada" |
| `th-z` | *think, with*: tongue between the teeth, like the z of Spain |
| `v` | *very, favorite*: top teeth on the lower lip |
| `sh` | *she, English*: the sound for asking for silence |
| `j` | *job, engineer*: like a strong "y" |
| `r` | *race, red*: the tongue touches nothing and never rolls |
| `w` | *watch, was*: a quick "u" |
| `er` | *work, first*: not "or", not "ir" |
| `long-i` | *team* against *it* |
| `s-start` | *study, Spanish*: no "e" before the s |
| `final` | End consonants are said: *like, work, want* |
| `a-ei` | The letter a said "ei": *data, name, race* |
| `silent-e` | The final e is written and not said: *like, favorite* |
| `o-a` | The American o that sounds like "a": *job, not* |
| `ed` | The past ending: *watched* is "uacht", one syllable |
| `ng` | *going, morning*: the g is not said on its own |

**Hunt**: exactly three `{en, es, say}` items, each 1 to 3 words: what the lesson asks the learner to listen
for in real English during the week ("Esta semana, escucha: *race, team, driver*"). At least two are made of
the lesson's own words (a plural or singular of one counts). At most one may carry `"heard": true`: a short
line of real content about the topic that the learner only listens for and never has to say (*lights out*,
*what a race*). A heard line is never a fact about a person or a result. The next lesson opens with "¿Te
pasó?" and these three as chips.

**Exercise**: the page builds the screen from the phrase; the author chooses which phrase and which kind.

| `type` | Fields | What the learner does |
|---|---|---|
| `choose_meaning` | `phrase` | Hears and reads the English phrase, picks its Spanish among three (the other two are other phrases of the lesson) |
| `choose_phrase` | `phrase` | Reads the Spanish, picks the English among three |
| `order_words` | `phrase` | Taps the pieces of the phrase in order; a slot value is one piece |
| `fill_gap` | `phrase`, `gap`, `options` | Sees the Spanish and the English with one word missing, picks the word among three |

For `fill_gap`, `gap` is a fixed word of the phrase, and `options` holds exactly three different words from
this lesson's phrases, one of them the gap. A wrong option must not produce a sentence that also fits the
Spanish shown. 5 or 6 exercises, at least three different types, every phrase practised at least once and at
most twice. When the page stops at the core, it uses the exercises of `p1` to `p3` and the questions that a
core phrase answers.

**Dialogue question**: `{id, en, es, say, answer, keywords}`.

- `id`: `q1` to `q3`. `en` ends in a question mark and has at most 7 words.
- `answer`: the phrase the learner answers with. A statement. Each question has a different answer, and `q1`
  and `q2` are answered by core phrases.
- `keywords`: 1 to 3 lower-case fixed words of the answer phrase, used only to show a tick when recognition
  hears one of them.

The learner hears and understands these questions; they do not have to produce them. A question may use a
word that is not in `words` (it always appears with its Spanish and respelling), but keep to one such word per
question.

**Review entry**: `{lesson, phrase}`, naming a phrase of an earlier lesson of the same topic, for example
`{"lesson": "formula1-1", "phrase": "p2"}`. The page shows it filled with the learner's saved answers. If the
learner did that session in another topic, the page uses their own phrases from that session instead.
In a lesson, `review` names core phrases only (`p1` to `p3`): a learner at three phrases never learned the
other two. The page also leaves out any phrase the learner was not taught.

**Checkpoint.** `review` holds exactly twelve entries `{lesson, phrase}`: core phrases (`p1` to `p3`) of the
five sessions before it (1 to 5 for session 6, 7 to 11 for session 12), at least two from each session. The
first six are the ones sent to the spoken class, so put first the six most worth saying. `dialogue` holds
exactly five entries `{lesson, question}`: questions of those sessions' dialogues, from at least three
different sessions. Nothing new is written in a checkpoint except its title and goal.

### 4.3 Limits

| What | Limit |
|---|---|
| Phrases per lesson | exactly 5 |
| Words in a phrase, counting a slot as its longest value (a name as 2, `{thing}` as 3, `{do}` as 4) | 2 to 7 in session 1, 8 in session 2, 9 from session 3 |
| Characters in a phrase with its longest slot value (a typed name counted at its slot's `max`, 24 if absent) | 48 |
| New words or chunks (`words`) | 6 to 9 in session 1; 4 to 8 afterwards |
| New words in the core (`p1` to `p3`) | at most 5 |
| Slots | 2 to 4, at most one of type `name`; at most one per phrase, plus one reserved slot |
| Phrases that carry a slot | at least 2 of 5 |
| Options in a `choice` slot | 2 to 8; 9 at most where one was added to a full slot later («science fiction» in reading, 5 Dec 2026) |
| Hunt items | exactly 3, at most one heard-only |
| Exercises | 5 or 6 |
| Dialogue questions | exactly 3, at most 7 words each |
| Review entries | none in session 1; 2 or 3 afterwards; 12 in a checkpoint |
| Hand-off text for the lesson, worst case | within `max_chars` of `content/handoff.json` after the cuts of section 6.5 |

### 4.4 Grammar by session

Grammar follows the learner's position on the spine, never the topic. The same frames return in every topic
with new content. A row adds to the rows above it.

| # | Session | New here | A statement may also start with | Must contain |
|---|---|---|---|---|
| 1 | Yo y mi tema | *I like, I'm, I* + action, *My (favorite) … is …* | *I, I'm, My, Hello, Hi* | 2 phrases with a slot (every session) |
| 2 | Lo que hago | *I don't*, *It's* + quality, *always, sometimes, never*, *and, but* | *It, It's, The* | a negative; an *It's* |
| 3 | Conversemos | *I want to*, *I can, I can't*; two questions the learner asks | | exactly 2 questions; *want* or *can* |
| 4 | Por qué | *because*; *really, very, too*; the frames of 1 to 3 recombined | | *because*; one of *really, very, too* |
| 5 | Mi gente | `{pron}` (*He's, She's*) + quality or noun; `{poss}` (*His, Her*); *They're*; a name + *is* or *can* | `{pron}`, `{poss}`, *They're*, a name the learner gave | 2 phrases about the learner's own person or pet |
| 6 | Checkpoint, "yo en un minuto" | nothing | | |
| 7 | Cuándo y dónde | numbers, days, times; *There's, There are*; *When is…? How many…?* | *There, There's* | a *There* phrase; a question the learner asks |
| 8 | Cómo estuvo | *I was, It was*; *yesterday, last week* | | 2 phrases with *was* |
| 9 | Qué hice | four to six past actions learned as words (*watched, went, made*); *we* | *We* | 4 to 6 different past actions |
| 10 | Preguntas del pasado | *Did you…?*, *I didn't* | | a question with *Did*; a *didn't* |
| 11 | Lo que viene | *I'm going to*; *tomorrow, this weekend* | *We're* | 2 phrases with *going to* |
| 12 | Checkpoint, "mi semana" | nothing | | |
| 13–16 | Unit 3, "Conversemos de verdad" (`docs/course-plan.md`) | *Yes, I do / No, I don't*, *Do you…? Where / Who / What … do you…?*, *them*, reactions (*Me too. That's nice. Really?*), repair (*Sorry? Slowly, please.*) | *Yes, No, Me, That's, Really, Sorry* | a question the learner asks (up to three, also in the core) |

From unit 3 a session belongs to a strand: 13 and 15 the topic strand (hobbies and jobs), 14 and 16 the life strand
(`family`); `daily-life` writes both. A lesson counts only on the sessions 1 to 12 its learner walked (for a
three-session topic, its own 1 to 3 and `daily-life` 4 to 12; for `daily-life` itself, only 4 to 12, since
every learner meets it) and on earlier lessons of its own strand; its review
names only those. A reaction (a phrase opening *Me, That's, Really*) is `p4` or `p5`. A question phrase may carry
`reply`, `{en, es, say}`: the short answer the page gives in "Tu repaso" and the tutor may say in English; taught
words plus at most two new ones. Unit-3 tips: `short-answers`, `wh-do`, `them`, `reactions`, `repair`, and also
`questions-do`, `and-you`, `too`, `we`. No checkpoint files from unit 3: the page builds Tu repaso and Tu minuto.

Rules that hold across the table:

- **Questions the learner asks** are phrases ending in `?`. None before session 3. At most two per lesson, in
  `p4` and `p5`; session 10 may have one in the core. They start with *Do, What, What's, Where, When, Who,
  How, Is, Are*, from session 3 also *Can* and *And*, from 4 *Why*, from 8 *Was, Were*, from 10 *Did*. The same
  openers apply to `dialogue` questions, which the learner only hears; there *Did* is allowed from session 9,
  one session before the learner has to ask it.
- **No third-person verb with *-s* is produced in the twelve sessions.** *likes, has, does, doesn't* are
  rejected everywhere. The learner's people get *is*, *can* and, from session 8, *was*: after *My …* or after
  a name, only those may follow.
- **Own people.** From session 5, a phrase in the third person is about a person or pet the learner names,
  never a public figure. *He's fast* about a driver is not a lesson phrase.
- **Own past.** From session 8, a past statement starts with *I*, *It*, *We* or *My* and says what the learner
  did or how it was. After *My …* the past is only *was* or *were*. Never a result: *Ferrari won* cannot be
  written, and neither can *My team won*.
- **"To be" is never a lesson.** It is inside phrases from session 1, named once at session 5 (tip `be`), and
  returns as *was* at session 8.
- **Never in the twelve:** *he, she, they* as bare words; *would, could, should, will*; the present perfect.

The validator enforces the openers, the session each word is allowed from, the bans, "must contain", own-past
openers and the verbs allowed after a name. It cannot see every past form or third-person verb, nor whether a
named person is a public figure: those are the reviewer's.

### 4.5 Language

- **English:** American spelling and words (*favorite, soccer, movie, vacation*). Natural, the way a person
  would say it; short is fine (*I use Python.*). No slang, no idioms, no exclamation marks.
- **Spanish:** neutral Latin American that reads naturally in Chile, with no slang and no idioms. "Tú", never
  "usted" or "vosotros". "Auto", "computador", "celular", "fútbol", "en la mañana". Prefer wording without
  gender; where a word about the learner has one, write "[científico/a]" (section 4.2, "Both-genders Spanish").
- **Vocabulary:** at most about a third of a lesson's new words are nouns of the topic (*team*, *driver*). The
  rest are words useful in any topic (*I like*, *my favorite*, *every week*), so a learner who changes topic
  keeps what they learned.
- **Facts:** nothing about real people or real results is stated. A real team, driver or tool may appear as
  the learner's own choice (*My favorite team is Ferrari*), never as a claim.
- **Nothing presumptuous:** do not assume a job, a partner, children or retirement. Offer them as options.
  `daily-life` in particular assumes nothing, because every learner of a three-session topic continues there.
- **Cats first in `pets`.** Option lists start with cats, and every phrase sounds right for a person with one
  cat. The topic asks first whether the learner has a pet (section 4.6): nobody says "I have a cat" untruly.
- **Nobody is made to claim a wish or a liking.** "I want to adopt…", "I like where I live…" need an answer
  that makes them true for everyone ("I {want} to adopt…": want / don't want), or other wording.
- **Filled, every line still means what it says** (army round 5; `tools/content_check/lesson/sense.py`). A
  question someone asks the learner never carries the learner's own «my» through a slot (*Did you finish my
  code?*): word the options without it (*the code*). *And you?* gives the question back, so what follows asks
  about the other person. «a few» is «unos pocos» or «unos», never «pocos» alone. Spanish about the learner
  takes their gender even outside the phrases: «no estoy [seguro/a]» in a tip or a goal too. Straight
  apostrophes everywhere. A list of years with *this year* and *last year* has every year before them; the
  validator warns when the calendar leaves one without an answer.

### 4.6 A topic's gate, variants, and options that share their English

Some topics are only true for some learners (`pets` assumes a pet). The topic's catalogue entry may carry a
`gate`: one question the page asks before the learner's first lesson of that topic, with two to four answers.

```json
"gate": {"ask_es": "¿Tienes mascota?", "options": [
  {"id": "yes", "es": "Sí"},
  {"id": "loved", "es": "No, pero hay un animal que quiero mucho (…)", "variant": true},
  {"id": "no", "es": "No", "route": {"ask_es": "¿Qué animales te gustan más?",
     "rows": [{"row": "cats", "es": "Los gatos"}, {"row": "animals", "es": "Todos los animales"}]}}]}
```

- An answer with neither field keeps the topic as written.
- **`variant: true`:** the learner gets the *variant* of each lesson of the topic. A lesson (or checkpoint)
  writes it under `"variants": {"<answer id>": {…}}`, with any of `title_es`, `goal_es`, `slots`, `phrases`,
  `words`, `tip`, `sound`, `hunt`, `exercises`, `dialogue`, `review`, `agree`. `phrases` and `dialogue` list
  whole items and replace the lesson's items with the same `id`; every other field replaces the lesson's whole.
  A lesson without a variant is used as it is. The validator rebuilds every lesson of the topic as that learner
  gets it and runs all the rules on the result (limits, grammar by session, every word taught in order, one
  definition per slot), reporting with the prefix `[variant <id>]`. The answer is kept in the profile
  (`gates`), shown under "Sobre mí", and can be changed there.
- **`route`:** the learner leaves the topic and gets the generic topic with the interest row they choose
  (`rows`, ids of `content/interests.json`; one row asks nothing). Nothing is stored for the topic.
- A learner who already did a class of the topic is not asked: they are the topic as written.

**Options that share their English.** The learner's answer to a choice slot is stored as the option's English
text. Where two options have the same English ("a cat": "un gato", "una gata"), one of them carries a key,
`"k": "a female cat"` (lower-case words, not shown), and that is what is stored. An option whose English is
corrected after learners saved it keeps its earlier English as its key, so their answer still finds it: «the code»
in `data-science-10` carries `"k": "my code"` (army round 5).

## 5. The spine and the topics

### 5.1 The spine

One path of twelve sessions for everyone. `<topic>-<n>` is session *n* in that topic's words; the grammar of
session *n* is the same in every topic. The learner's position never resets: a new topic continues at the next
session. Four topics have all twelve sessions (`formula1`, `data-science`, `pets`, `daily-life`); the others
and the generic topic have sessions 1 to 3, and their learners continue at session 4 in `daily-life`.

| # | The learner can | Questions they hear |
|---|---|---|
| 1 | say who they are in the topic and what they like | *Do you like…? What's your favorite…? What do you do?* |
| 2 | say what they do and do not do, how often, and what it is like | *Do you…? When do you…? Is it…?* |
| 3 | say what they want and can do, and ask another person | *Do you want to…? Can you…?* |
| 4 | say why | *Why do you like…?* |
| 5 | talk about one person or pet of theirs | *Who is…? Is … a fan?* |
| 6 | say twelve phrases from memory and talk for a minute | the five best of sessions 1 to 5 |
| 7 | say when, where and how many, and ask it | *When is…? How many…? Where is…?* |
| 8 | say how something was and where they were | *How was…? Where were you?* |
| 9 | say what they did | *What did you do?* (heard here, asked in 10) |
| 10 | ask and deny in the past | *Did you…?* |
| 11 | say what they are going to do | *What are you going to do?* |
| 12 | tell their week: twelve phrases, a minute | the five best of sessions 7 to 11 |

Questions heard in one session are often asked by the learner two sessions later: recognise first, produce
later. Across a topic: reuse the slots (the team chosen in session 1 returns in session 4, the person named
in 5 returns in 8 and 11), reuse earlier words in new phrases, and never repeat a sound.

After any session the page may offer "otra vuelta": the same session in another of the learner's topics. It
is an extra, never the way forward.

### 5.2 Sessions 1 to 3, topic by topic

A plan for authors, not fixed wording. Slots are in braces. What each author writes, lesson by lesson, with
the focus of sessions 4 to 12 for the four whole topics, is the table in `docs/content-plan.md`, section 13.

| Topic | Session 1 | Session 2 | Session 3 |
|---|---|---|---|
| `soccer` | Likes soccer; favorite team {team} and player {player}; when and with whom they watch | Plays or does not ({when}); what a game is like; what they never miss | Wants to see {team} at the stadium; can or can't play; asks *Do you like soccer? What's your favorite team?* |
| `formula1` | Likes Formula 1; favorite {team} and {driver}; when and with whom they watch (written) | Always watches the race, does not watch something; what a race is like ({feel}); where they watch | Wants to go to a race in {place}; can't watch every race; asks about the other person's team and driver |
| `fitness` | What they do ({activity}: *go running, play tennis, do yoga*); when; where; with whom | How often; what they do not do; what it is like (*hard, fun*) | Wants to run {goal}; can or can't swim; asks *Do you play a sport?* |
| `cooking` | Likes cooking; favorite dish {dish}; cooks for {who}; when | What they cook often and never; what the dish is like (*easy, delicious*) | Wants to learn {dish}; can make {food}; asks *Do you cook? What's your favorite food?* |
| `music` | Likes {genre}; favorite artist {artist}; listens {when}; plays {instrument} or sings or dances | When they do not listen; what the music is like; where they listen | Wants to see {artist} live; can or can't sing; asks about the other person's music |
| `movies-series` | Likes {kind}; favorite series or movie {title}; watches {when}, {who} | How often; what they do not watch; what {title} is like | Wants to watch something in English; can understand a little; asks *What's your favorite movie?* |
| `video-games` | Plays {game}; on {platform}; when; with whom | How often; what they do not play; what the game is like | Wants to play in English; can or can't win; asks *Do you play video games?* |
| `travel` | Likes to travel; favorite place {place}; travels with {who}; how ({how}) | What they always take; what they do not like; what {place} is like | Wants to go to {dream}; can speak a little English; asks *Where do you want to go?* |
| `reading` | Likes to read; favorite book {title} or author {author}; reads {when}, {where} | How often; what they do not read; what the book is like | Wants to read in English; can read a little; asks *Do you like to read?* |
| `pets` | Loves cats (or {animal}); has {pet}; its name {petname}; when they play together. First person and *My … is …* only | What they do every day for the pet (feed, play, brush); what they do not do; what living with it is like (*It's fun*) | Wants another pet or not; can or can't have one at home; asks *Do you have a pet? What's your pet's name?* |
| `gardening` | Has {garden}; favorite plant {plant}; works in it {when} | Waters often; what they do not grow; what the garden is like | Wants to plant {plant}; can grow tomatoes; asks *Do you like plants?* |
| `cars` | Likes cars or bikes; has or drives {vehicle}; favorite brand {brand}; drives {when} | Fixes it or does not; what it is like (*fast, old, new*) | Wants {dream}; can fix an engine or can't; asks *Do you have a car?* |
| `crafts` | What they make ({craft}: *knit, sew, paint*); for whom; when | What they make often; what they do not make; what it is like (*relaxing*) | Wants to make {thing}; can teach it; asks *Do you make things?* |
| `family` | Family size ({have}); lives with {who}; a name {relname}; loves them | What they do together and when; what they never do; what the family is like | Wants to visit {relname}; can cook for everyone; asks *Do you have kids? And you?* |
| `daily-life` (fallback) | *Hello, I'm {name}*; from {city}; what they are ({role}: *a student, retired, a homemaker…*); likes {thing} | Their day: gets up, has breakfast, works or stays home; what they do not do; what the day is like | Wants to learn English for {reason}; can say a few things; asks *What do you do? And you?* |
| `data-science` | Works with data; role {role}; tool {tool}; weekly task {task}; likes {like} (written) | Works with {who}; does not like {dislike}; what the work is like | Wants to learn {skill}; can explain a chart; asks *What do you do? What tools do you use?* |
| `programming` | Role {role}; language {language}; builds {thing}; works {where} | Writes code every day; does not like meetings or bugs; what the work is like | Wants to learn {language}; can fix it; asks *What do you use?* |
| `office` | Role {role}; area {area}; works {where}; uses {tool} | Has meetings {when}; does not work {when}; what the job is like | Wants to write emails in English; can help you; asks *Where do you work?* |
| `sales` | Sells {product}; works {where}; likes the customers; when | Helps people every day; does not work {when}; what a day is like | Wants to sell more; *Can I help you?*; asks *What do you need?* |
| `health` | Role {role}; works {where}; shift {when}; likes helping people | Works nights or does not; what the job is like (*hard, important*) | Wants to help in English; can help you; asks *Do you need help? Are you okay?* |
| `teaching` | Is a teacher; teaches {subject}; at {where}; to {who} | Has classes {when}; does not work {when}; what the students are like | Wants to teach in English; can explain; asks *Do you understand? Do you have questions?* |
| `trades` | Role {role}; what they build or fix {thing}; works {where}; with {who} | Uses {tool} every day; does not work {when}; what the work is like | Wants more work or their own business; can fix {thing}; asks *What do you need?* |
| `driving` | Role {role}; drives {vehicle}; in {city}; shift {when} | Drives every day; does not drive at night or does; what the traffic is like | Wants a new truck or route; can take you; asks *Where do you want to go?* |
| `hospitality` | Role {role}; works {where}; when; likes the guests | Serves food or makes coffee; does not work {when}; what a shift is like | Wants to speak with tourists; *Can I help you?*; asks *Do you want a table? What do you want to drink?* |
| `business` | Has a business; sells or makes {product}; in {city}; works with {who} | Works every day; does not close on {day} or does; what the business is like | Wants more customers; can deliver; asks *What do you need? Do you want it today?* |
| `my-interest` (generic) | Likes {thing}; how they follow it (*watch videos, read, talk, learn*); how much they like it | How often they think about it; it does not bore them; what it is like (*relaxing, hard, fun*) | How long they can talk about it; can show it; asks *Do you like {thing}? What do you like?* (liking and following only: `{do}` is not used, since liking a thing is not doing it) |

For job topics, session 3 leans toward what the learner would ask a customer, a patient or a colleague,
because that is where they will use it.

## 6. The spoken class with ChatGPT

Offered from session 1 to everyone, never required: the site lesson is complete without it.

> **Changed on 5 Dec 2026: it is a conversation, not a second class.** `docs/chatgpt-class.md` replaces 6.2, 6.4
> and 6.5 below: the text is built from parts, by stage (`primeras`, `conversemos`, `situaciones`, `historia`,
> chosen by week and door), with a role-play for each week; `max_chars` is 6,200. Section 6.1 and the summary and
> two taps of 6.3 still hold; in the summary, "Frases bien" now means said in the conversation and understood.
> The learner, never the tutor, ends the conversation; the text brings material to go on with (PARA SEGUIR), and
> the page can copy a message to pick it up again («¿Quieres seguir conversando?»). The goodbye and the last line
> send the learner back to the page with the words for where it is open, never a link, and the page welcomes her
> back («¡Volviste!») and ends the class.

> **Changed on 3 Dec 2026 after the learner walk (`docs/learner-walk-fixes.md`).** `content/handoff.json` is the
> source of truth; where the text below differs, the file wins. What changed:
> - Each phrase travels with its meaning (`1. I have a cat. = Tengo una gata.`), today's and the review's.
> - Under the first line: what the learner wrote about themselves (`about`, 140 characters) and up to four facts
>   the site knows (`facts`: "Soy mujer: háblame en femenino.", "Trátame de tú.", "Cuando hables de Luna, di
>   «ella».").
> - A block "CÓMO HABLARME" (warm, patient, adult, Spanish, never rushed, one phrase at a time, waits through
>   silence, no English outside the list, never "está mal", no score) and a block "LA CLASE" (greet by name,
>   which class, a one-sentence recap only when there was a class before, review then new, "quiero terminar",
>   the summary). The welcome is the one turn that may be longer than two sentences.
> - The recall quiz is two or three phrases with the first word as help, not every phrase.
> - The note is called "RESUMEN DE CLASE … FIN DEL RESUMEN"; the parser also reads the old name. Review phrases
>   (R1, R2) are not reported in it: the template says to use only today's numbers.
> - Nothing is sent or shown as a count: the last class reads "Me salieron todas las frases." or "Me salieron
>   varias frases; algunas quedaron para repasar."; the week reads "Tuve inglés 4 días."
> - `max_chars` is 2,900 (worst case after every cut: about 2,770). A first class is about 2,250 characters, a
>   later one about 2,560; the encoded link is 3.5 to 4.0 kB. chatgpt.com answered 200 to a 15 kB link; whether
>   its page and its app fill the box with a text this long is not verified. If the text ever does not fit, the
>   page opens ChatGPT without it and tells the learner how to paste the copy. New cut: `about`.
> - On the page the two taps come first ("¿Cómo te fue con tu profe?"; "Me fue bien" is one tap) and bringing the
>   summary is the optional second way. Before any button, a screen says what ChatGPT is, what it needs and that
>   the free voice limit could not be confirmed, with "Hoy prefiero seguir solo aquí" at the same weight.

### 6.1 What is possible

- The site opens `https://chatgpt.com/?q=` followed by the text. The text appears in the message box. The site
  also copies it, for pasting when the box is empty.
- A link can fill in text. It cannot start voice mode, and in the owner's test the learner still had to press
  send.
- The tutor does not speak first. After the text is sent, ChatGPT answers in writing. Voice starts only when
  the learner taps the voice button, and the tutor speaks only after the learner says something.
- Nothing comes back to the site by itself.

So the class is built in four moves:

1. The learner sends the text. ChatGPT is told to answer with one line only: `Listo, {name}. Toca el botón de
   voz y di: hola profe`.
2. The learner taps voice and says "hola profe". The tutor gives the spoken welcome.
3. The class: short review, then the new phrases, then "¿cómo dices…?".
4. The learner says "quiero terminar". The tutor says goodbye and gives the note. The learner copies it into
   the site, or answers two taps instead.

The site shows the same steps beside the button, with the sentence to say.

### 6.2 The text

All three doors (`cero`, `otra-vez`, `me-defiendo`) use the same template. Source of truth:
`templates.beginner` in `content/handoff.json`.

```
Soy {name} y estoy aprendiendo inglés. Sé mi profesor en esta clase hablada.

CLASE DE HOY: {class_label}
CLASE PASADA: {last}
ESTA SEMANA: {week}
REPASO:
{review}
FRASES NUEVAS:
{phrases}

REGLAS
1. Habla en español, corto y con calma. En inglés di solo las frases de arriba.
2. Ahora responde solo: "Listo, {name}. Toca el botón de voz y di: hola profe".
3. Cuando te salude, dame la bienvenida como profesor: mi nombre, qué clase es, cómo me fue la clase pasada, mi semana, el plan (repaso y después lo nuevo) y que para terminar diga "quiero terminar".
4. Repaso: pídeme decir cada frase. Lo nuevo, una frase a la vez: di qué significa, dila lento y pídeme repetirla. Si no me entiendes, repítela y dame un intento más; después sigue. Luego pregúntame "¿cómo dices…?" por cada frase nueva.
5. Máximo dos oraciones por turno; espera mi respuesta.
6. Cuando diga "quiero terminar", o al acabar, despídete y da mi nota así:
NOTA DE CLASE
Frases bien: (números)
Frases por repasar: (números)
No alcanzamos: (números)
Comentario: (una oración)
FIN DE NOTA
"Bien" = en "¿cómo dices…?" me entendiste sin ayuda. No evalúes mi acento.
```

| Rule | Purpose |
|---|---|
| 1 | The tutor speaks Spanish and uses no English outside the list |
| 2 | The first written answer tells the learner what to tap and what to say |
| 3 | The spoken welcome: name, which class, the last class and how it went, the learner's week, the plan, how to finish |
| 4 | Review first; then one phrase at a time with meaning, slow model and repetition; one extra try; then recall from a Spanish cue, which is the step the note judges |
| 5 | Short turns, and the tutor waits |
| 6 | The finish and the note, in the format the site reads |
| Last line | "Bien" means understood without help in the recall step, and no accent mark |

| Placeholder | Filled with | Longest |
|---|---|---|
| `{name}` | The learner's name | 30 |
| `{class_label}` | `<topic name>, clase <session>: <title_es>`, for example `Fórmula 1, clase 5: Con quién veo las carreras` | 80 |
| `{last}` | First class ever: `ninguna, es mi primera clase`. Otherwise the last class's title, then how it went (below) | title 40, detail 100 |
| `{week}` | One Spanish line built by the site: days with English this week and the newest milestone, for example `4 de 7 días con inglés. Reconocí una palabra mía en un video.` None: `sin datos` | 100 |
| `{review}` | Up to two English phrases of the last class, filled in, numbered `R1.` and `R2.`: first those marked for review (by the note or by "¿Cuál te costó?"), then the others in order. None: `todavía no hay` | 2 phrases |
| `{phrases}` | Today's phrases, filled in, numbered from `1.`: three or five, by the learner's pace | 48 each |

How the last class went, in `{last}`:

- With a pasted note: `Nota: 3 de 4 frases bien.` and the tutor's comment.
- With the two taps: the sentence for the answer (`Me fue bien.`, `Me fue más o menos.`, `Me costó bastante.`)
  and, if a phrase was named, `La que más me costó: <phrase>`. The texts are in `self_report` of
  `content/handoff.json`.
- With neither: the title alone.

"Last class" is the last class the learner finished on the site, whatever its topic. The lesson's `dialogue`
questions are not sent: they would add English and length, and "¿cómo dices…?" does the same job in Spanish.

A **checkpoint** uses `templates.checkpoint`: the same header and note, `MIS FRASES` with the first six
`review` phrases, a welcome that says today is review with nothing new, recall of each phrase out of order,
and at the end all of them in a row as a one-minute presentation.

### 6.3 The note, and the two taps

The tutor is the judge of the spoken class. What it can honestly judge is whether it understood each phrase
without help when the learner had to recall it. Whether ChatGPT's voice mode hears pronunciation well enough
to say more is unproven, so the note never scores the accent, and the site never turns notes into a trend.

```
NOTA DE CLASE
Frases bien: 1, 2, 4
Frases por repasar: 3
No alcanzamos: 5
Comentario: Dijiste muy claro tu equipo favorito.
FIN DE NOTA
```

| Line | Meaning | The site reads |
|---|---|---|
| `Frases bien` | Phrases the tutor understood without help in "¿cómo dices…?" | digits, or the words "uno" to "seis", up to the number of phrases sent |
| `Frases por repasar` | Phrases it did not understand, or that needed help | the same |
| `No alcanzamos` | Phrases the class did not reach | the same |
| `Comentario` | One sentence from the tutor | free text, kept as written, at most 200 characters |

A number on two lines counts once: understood beats review, review beats not reached.

How the site reads it (reference: `parse_note` in `tools/validate_content.py`; test cases in `note_tests` of
`content/handoff.json`):

1. Ignore capitals, accents and Markdown marks (`*`, `_`, `#`, `>`, backticks).
2. Find the last "nota de clase" in the pasted text. Everything before it is ignored, so the learner may paste
   one message or the whole chat.
3. From there, find each label followed by a colon, wherever it is. The value runs to the next label or to
   "fin de nota". Line breaks are not needed, because a voice transcript may come as one paragraph.
4. The note counts as read if it names at least one phrase number. The unfilled template from the hand-off
   names none, so pasting it by mistake is detected.

What the learner sees:

- After the button: "Cuando termines, di «quiero terminar». Tu profe te va a dar tu nota. Cópiala y pégala
  aquí." with a paste box, on the lesson's last screen and on the home screen while a class is waiting.
- If the note was only spoken: "¿No ves la nota escrita? Escribe en ChatGPT: dame mi nota."
- After pasting: "Guardé tu nota: tu profe te entendió 3 de 4 frases." and the comment. If it cannot be read:
  "No encontré la nota en ese texto. Busca el mensaje que empieza con NOTA DE CLASE."
- **No note:** below the paste box, "¿No tienes la nota?" opens two taps. "¿Cómo te fue con tu profe?" (Bien,
  Más o menos, Me costó), then "¿Cuál frase te costó más?" (the phrases, and Ninguna). If a first-time learner
  does not bring the note back alone, the two taps become the default and the paste box the alternative.

What the site stores, per class, in the profile. One of `note` or `self`, or neither:

```json
{"lesson": "formula1-1", "date": "2026-12-03", "values": {"team": "Ferrari"},
 "note": {"ok": [1, 2, 4], "review": [3], "skipped": [5],
          "comment": "Dijiste muy claro tu equipo favorito.", "raw": "…the note, cut at 300 characters…"}}
```

```json
{"lesson": "formula1-1", "date": "2026-12-03", "values": {"team": "Ferrari"},
 "self": {"how": "mas-o-menos", "hard": 3}}
```

How it is used:

- **Shown** on that class's logbook entry, as a fact about one class: "Tu profe te entendió 3 de 4 frases",
  the comment, and the mark "con profe". Never a total, an average or a trend.
- **On the site**, the next "Recuerda" starts with the phrases marked for review or named in the two taps.
- **In the next hand-off**, `{last}` and `{review}` as above. The tutor's welcome then says, in its own words,
  how the last class went and what is reviewed today.
- Recording a first spoken class, by note or by two taps and whatever it says, is what the avatar item
  `chatgpt_note` marks.

### 6.4 The welcome

Rule 3 asks for six things and leaves the wording to the tutor, so it sounds like a person and not a script.
A good welcome is close to: "Hola, Camila. Bienvenida a tu clase 5 de Fórmula 1. La clase pasada te fue bien
en cuatro de cinco frases. Esta semana tuviste inglés cuatro días y reconociste una palabra en un video, qué
bueno. Hoy partimos con un repaso corto y después vemos cinco frases nuevas. Cuando quieras terminar, dime
«quiero terminar». ¿Partimos?" Everything it needs is in the text.

### 6.5 Length

The whole text must fit in `max_chars` (1,600; decision 11). The fixed part is about 1,100 characters. A first
class comes to about 1,330, a later class with the week, the note and two review phrases to about 1,500. When
it does not fit, the site cuts in this order and stops as soon as it fits (`cut_order`):

1. The week line (`ESTA SEMANA: sin datos`).
2. The comment of the last note, or the phrase named in the two taps.
3. The second review phrase.
4. The remaining review phrase (`REPASO: todavía no hay`).
5. How the last class went, leaving only its title.

Never cut: the rules, today's phrases, the note format. The validator fills every lesson with its longest
slot values, a 30-character name and the longest label, applies every cut, and fails the lesson if it still
does not fit.

## 7. Topics, interests and matching

### 7.1 Matching

The learner says what they like and do: by tapping topic chips, by dictating, or by writing. Free text is
matched against `content/catalogue.json` and then `content/interests.json` (reference: `match_topics` and
`match_interests` in `tools/validate_content.py`; test sentences in `tests` of both files).

1. Normalise the text: lower case, remove accents (ñ becomes n), turn everything that is not a letter or a
   digit into a space, collapse spaces, and add a space at each end.
2. A keyword matches when it appears as whole words. A keyword ending in `*` matches any word that starts
   that way: `cocin*` matches "cocina", "cocino", "cocinar".
3. A score is the number of keywords that match. Results are ordered by score, then by where the first match
   appears in the text.
4. Hand-made topics come first. Interest rows come after them and lead to the generic topic.

Keywords are stored already normalised. A keyword belongs to one topic or one interest only.

The page shows the result as chips ("Tus clases van a tratar de: …"), each removable, plus "Elegir otros
temas", which opens the whole list. A topic with no reviewed lessons yet is shown as "pronto" and cannot be
started; `tools/validate_content.py --write-index` writes `content/index.json`, which says which lessons
exist.

### 7.2 When nothing matches

1. The page does not show an error and does not ask the learner to rewrite. It says: "Todavía no tengo clases
   sobre eso. Elige lo que más se parezca a ti:" and shows the full list, hobbies first.
2. `daily-life` ("Mi día a día") is always offered. It fits everyone, and its session 1 is a self-introduction.
3. The text is kept and the profile is marked (`unmatched: true`), so the owner can read what people wrote
   and decide the next topics and interest rows.

### 7.3 Topics that stop at session 3

A learner who finishes session 3 of a three-session topic continues at session 4 in `daily-life`, and is told
so ("Tu tema llega hasta aquí por ahora. Seguimos con tu día a día."). The profile records the topic they
wanted, which is how the owner learns where depth is missing. Before a session in a topic that is new to them,
the learner taps through that topic's earlier words.

### 7.4 Daily contact

Each topic has `search_en`: one to three English search phrases. The page builds search links from them
(`https://www.youtube.com/results?search_query=…`); no content link is stored, because links rot. In the
generic topic, `{thing}` in `search_en` is replaced by the interest.

### 7.5 The generic topic

`my-interest` ("Lo mío") serves interests that have no hand-made topic. It has three sessions and no keywords
of its own: `content/interests.json` feeds it. Each row has:

| Field | Meaning |
|---|---|
| `id` | lower-case words joined by hyphens |
| `name_es` | The interest with its article, for "«Pesca» → lo vemos en ⭐ la pesca, con tres clases generales." (the first run and «Mis temas»; until 5 Dec 2026 a separate notice, "Todavía no tengo clases hechas a mano sobre la pesca.") |
| `keywords` | As in the catalogue |
| `thing` | `{en, es, say}`: the interest as a noun, at most 3 words. It must read right in *I like {thing}.* and, in Spanish, in "Me gusta {thing}.": a singular noun with its article, or an infinitive |
| `do` | `{en, es, es_inf, say}`: the interest as an action, at most 4 words. It must read right in *I {do} on weekends.* and *I want to {do} more often.* (never a bare "more": "drink tea more" is the wrong order) `es` is the "yo" form ("juego ajedrez"), `es_inf` the infinitive |

An interest uses only words that fit sessions 1 to 3. Every phrase of the generic lessons must read right for
every row: `--render my-interest` prints each phrase once per row, and whoever writes those lessons reads all
of it. A row is unreviewed English until someone has read it inside every phrase. The screen is honest about
the limit: two topic words, three sessions, then `daily-life`.

### 7.6 The topics

Generated from the file with `python3 tools/validate_content.py --catalogue-table`.

| id | Kind | Sessions | Spanish name | Search (English) | Keywords |
|---|---|---|---|---|---|
| `soccer` | hobby | 3 | ⚽ Fútbol | soccer highlights; soccer goals | futbol, fulbol, furbol, futbolito, futbolista*, baby futbol, soccer, football, pichanga*, la roja, seleccion chilena, colo colo, colocolo, champions, libertadores, sudamericana, mundial, premier league, la liga, real madrid, barca, messi, cristiano, alexis sanchez, partido*, gol, goles, golazo*, estadio, cancha, hincha*, arquero, pelota, campeonato |
| `formula1` | hobby | 12 | 🏎️ Fórmula 1 | Formula 1 highlights; Formula 1 onboard lap | formula 1, formula1, formula uno, formula one, fromula 1, la formula, f1, f 1, gran premio, grand prix, automovilismo, monoplaza*, pole position, pit stop, pits, ferrari, mclaren, mc laren, red bull, aston martin, verstappen, hamilton, leclerc, norris, piastri, sainz, fernando alonso, checo perez, colapinto, senna, schumacher, carreras de autos, carreras de formula |
| `fitness` | hobby | 3 | 🏃 Deporte y ejercicio | workout at home; running tips | deporte*, ejercicio*, gimnasio, gym, gim, entren*, pesas, crossfit, correr, corro, trot*, running, maraton*, bicicleta, bici, ciclis*, pedale*, natacion, nadar, nado, piscina, yoga, pilates, tenis, padel, basquet*, basket*, voleibol, volley, voley, caminar, caminata*, trekking, senderismo, subir cerros, zumba, boxeo, artes marciales, karate, surf, skate, ski, esqui*, rugby, handball, golf, atletismo |
| `cooking` | hobby | 3 | 🍳 Cocina | easy recipes; cooking at home | cocin*, receta*, hornear, horneo, horno, reposter*, pasteler*, queque*, kuchen, pan amasado, asado*, parrilla*, comida*, gastronom*, empanada*, postre*, tortas, masterchef |
| `music` | hobby | 3 | 🎵 Música y baile | songs with lyrics; live concert | music*, cancion*, cantar, canto, cantante*, guitarra, piano, bateria, violin, banda*, concierto*, recital*, rock, pop, reggaeton, regueton, cumbia, salsa, jazz, metal, rap, trap, k pop, kpop, spotify, coro, karaoke, bailar, baile*, festival*, lollapalooza, vinilo*, dj |
| `movies-series` | hobby | 3 | 🎬 Series y películas | movie trailers; series trailer | serie, series, pelicula*, peli, pelis, netflix, cine, anime, teleserie*, telenovela*, comedia*, dorama*, kdrama*, hbo, disney plus, prime video, streaming, documental*, marvel, star wars, actor, actriz, television, tele, tv, youtube |
| `video-games` | hobby | 3 | 🎮 Videojuegos | gameplay; game trailer | videojuego*, video juego*, juegos de video, gamer, gaming, playstation, play station, la play, jugar play, juego play, ps4, ps5, xbox, nintendo, switch, steam, fortnite, minecraft, fifa, ea fc, call of duty, cod, lol, league of legends, valorant, gta, zelda, mario, consola*, pc gamer, twitch, esports, roblox, juegos online, jugar en linea |
| `travel` | hobby | 3 | ✈️ Viajes | travel vlog; walking tour | viaj*, vacacion*, turist*, conocer paises, conocer lugares, mochil*, avion*, aeropuerto, pasaje*, playa*, camping, acampar, torres del paine, san pedro de atacama, extranjero, europa, estados unidos, eeuu, miami, disneyland, disney world, pasaporte, crucero*, road trip, paseo* |
| `reading` | hobby | 3 | 📚 Libros y lectura | book review; short stories for beginners | libro*, leer, leyendo, lectura*, lector*, novela*, cuento*, poesia, poema*, literatura, comic*, manga, mangas, biblioteca, kindle, audiolibro*, escribir, escritor*, club de lectura, harry potter, ciencia ficcion |
| `pets` | hobby | 12 | 🐱 Gatos y mascotas | funny cats; cat videos | gato*, gatito*, gata, gatuno*, michi*, mascota*, perro*, perrito*, perra, cachorro*, animal*, veterinari*, pajaro*, loro*, conejo*, hamster, pez, peces, acuario, caballo*, equitacion, perrhijo* |
| `gardening` | hobby | 3 | 🌱 Jardín y plantas | garden tour; growing tomatoes | jardin, jardines, jardiner*, planta*, huerto*, huerta*, flor, flores, rosas, suculenta*, cactus, arbol*, regar, riego, sembrar, siembra, cosecha*, tomates, maceta*, macetero*, compost*, invernadero, parcela, campo, cesped, pasto, podar, poda, bonsai, orquidea* |
| `cars` | hobby | 3 | 🚗 Autos y motos | car review; car restoration | auto, autos, automovil*, moto, motos, motocicleta*, mecanic*, motor*, tuerca*, tuning, rally, motogp, moto gp, nascar, camioneta*, 4x4, jeep, toyota, karting, kart, drift*, carrocer*, motoquer*, fierrero* |
| `crafts` | hobby | 3 | 🧶 Manualidades y tejido | knitting for beginners; easy crafts | manualidad*, tejer, tejo, tejido*, tejiendo, crochet, croche, palillos, lana*, bordar, bordado*, coser, costura*, maquina de coser, pintar, pintura*, dibuj*, artesani*, ceramica, greda, madera*, muebles, origami, scrapbook*, macrame, bisuteria, joyeria, diy, bricolaje, amigurumi*, patchwork, arte, acuarela* |
| `family` | life | 3 | 👪 Familia | family vlog; family dinner | familia*, hijo, hijos, hija, hijas, niet*, espos*, marido, pareja, polol*, mama, papa, mis papas, padres, madre, padre, herman*, abuel*, guagua*, bebe*, sobrin*, mis ninos, mis ninas, crianza, embaraz*, suegr*, casad* |
| `daily-life` (fallback) | life | 12 | ☀️ Mi día a día | my morning routine; a day in my life | rutina*, dia a dia, mi dia, mi casa, en la casa, duena de casa, dueno de casa, labores de casa, quehaceres, asesora del hogar, nana, aseo, limpieza, jubilad*, pensionad*, cesante, sin trabajo, busco trabajo, buscando trabajo, descansar, descanso, dormir, amigos, amigas, ir de compras, feria, iglesia, tomar once, vecin*, barrio, estudi*, universidad, universitari* |
| `data-science` | job | 12 | 📊 Ciencia de datos | data science for beginners; data analyst day in the life | data science, data sciense, datascience, data scientist, data cientist, datascientist, cientifico de datos, cientifica de datos, ciencia de datos, ciencias de datos, analista de datos, analisis de datos, analitica*, data analyst, data analytics, data engineer, ingeniero de datos, ingeniera de datos, machine learning, aprendizaje automatico, inteligencia artificial, ia, big data, estadistic*, python, phyton, sql, power bi, powerbi, tableau, dashboard*, modelos predictivos, datos, data |
| `programming` | job | 3 | 💻 Programación y tecnología | coding for beginners; day in the life of a programmer | programador*, programacion, programar, programo, desarrollador*, developer, dev, software, informatic*, computacion, computador*, en sistemas, de sistemas, codigo, codear, backend, back end, frontend, front end, full stack, fullstack, javascript, java, react, web, desarrollo web, desarrollo de apps, aplicaciones moviles, soporte tecnico, soporte ti, area ti, tecnologia*, ciberseguridad, devops, cloud, aws, qa, tester, linux, github, hacker*, tech |
| `office` | job | 3 | 🗂️ Oficina y administración | office day in the life; business English for beginners | oficina*, administra*, secretari*, asistente*, recepcionista, contab*, contador*, finanzas, financier*, banco*, bancari*, recursos humanos, rrhh, rr hh, excel, planilla*, reunion*, correo*, email*, mail, informes, gerente*, jefe*, jefa, jefatura, ejecutiv*, analista*, abogad*, estudio juridico, ingenier*, proyectos, project manager, logistica, adquisiciones, auditor*, marketing, publicidad, comunicaciones, periodis*, funcionari*, municipalidad, sector publico |
| `sales` | job | 3 | 🛍️ Ventas y atención de público | customer service English; at the store English | venta*, vendo, vender, vendedor*, atencion al cliente, atencion de publico, atencion a publico, call center, callcenter, cajer*, caja, tienda*, retail, supermercado, comercio, cliente, clientes, promotor*, reponedor*, corredor de propiedades, corredora de propiedades, inmobiliari*, seguros, farmacia, mall, vitrina*, mostrador |
| `health` | job | 3 | 🩺 Salud | English for nurses; a day in the life of a nurse | salud, enfermer*, medic*, doctor, doctora, doctores, hospital*, clinica*, consultorio, cesfam, posta, paramedic*, tens, kinesiolog*, kine, dentista*, odontolog*, matron*, nutricionista*, nutricion, psicolog*, fonoaudiolog*, terapeuta*, terapia ocupacional, paciente*, cuidador*, cuido a, adultos mayores, farmaceutic*, urgencia*, ambulancia, samu |
| `teaching` | job | 3 | 🍎 Educación | classroom English; a day in the life of a teacher | profesor*, profe, profes, docente*, docencia, maestra, educador*, parvulari*, colegio*, liceo, escuela*, jardin infantil, sala cuna, alumno*, alumna*, hago clases, dar clases, doy clases, clases particulares, pedagog*, asistente de aula, asistente de la educacion, inspector*, academic*, tutor*, capacita*, relator*, psicopedagog*, educacion diferencial, ensen* |
| `trades` | job | 3 | 🔧 Construcción y oficios | construction time lapse; how to fix | construccion, construir, constructor*, obra, obras, maestro, maestros, albanil*, electricista*, electricidad, gasfiter*, plomer*, carpinter*, soldador*, soldadura, soldar, pintor*, jornal*, contratista*, ceramista*, instalador*, mantencion, mantenimiento, reparacion*, reparar, arreglar, arreglo*, herramienta*, taladro, operario*, operador*, fabrica, bodega, bodeguero, mineria, minero*, mina, faena*, turnos, prevencion de riesgos, prevencionista*, topograf*, arquitect*, guardia*, seguridad |
| `driving` | job | 3 | 🚚 Transporte y reparto | truck driver day in the life; driving in the USA | chofer*, conductor*, camion*, uber, didi, cabify, taxi*, colectiv*, micro, micros, bus, buses, transporte*, transportista*, repart*, delivery, rappi, pedidosya, pedidos ya, uber eats, despacho*, flete, fletes, mudanza*, furgon*, ruta*, licencia profesional, grua*, encomienda*, courier, mensajer*, motoboy |
| `hospitality` | job | 3 | 🍽️ Restaurantes, hoteles y turismo | English for waiters; hotel English | restaurant*, restoran*, garzon*, mesero*, mesera, chef, cocinero*, cocinera, ayudante de cocina, barista, bartender, barman, bar, cafeteria*, hotel*, hostal*, hosteria, recepcion, turismo, guia turistico, guia turistica, guia de turismo, tour*, agencia de viajes, cabanas, airbnb, eventos, banqueter*, catering, propina*, fuente de soda, sangucheria, food truck, foodtruck, lodge |
| `business` | job | 3 | 💼 Mi negocio | small business day in the life; how I started my business | negocio*, emprend*, pyme*, mipyme, microempresa*, empresari*, mi empresa, mi propia empresa, trabajo independiente, independiente, por mi cuenta, cuenta propia, comerciante*, almacen, mi local, local comercial, mi tienda, freelance*, boleta de honorarios, socio*, startup*, feriante*, feria libre, importador*, exporta*, franquicia* |
| `my-interest` | generic | 3 | ⭐ Lo mío | {thing} for beginners | from `content/interests.json` |

## 8. What the page has to do

For whoever implements the page. Everything here is behaviour the content and the plan assume.

**Content**

- Load `content/catalogue.json`, `content/interests.json`, `content/handoff.json` and `content/index.json`;
  fetch a lesson file when the class starts. The deploy job must upload `content/` (today it uploads only
  `index.html`) and write the index.
- Fill slots in `en`, `es` and `say`; capitalise the first letter of a filled sentence. A given name is used
  as given in all three. Reserved slots as in 4.2, including "¿Él o ella?" and the "o/a" endings.
- Show, for each phrase: Spanish, English, respelling, in that order.
- Add the learner's chosen slot values to the word list of the lesson.
- Build exercise screens from the phrase (4.2). Play audio as in 2.5 and 3.4. Recognition as in 2.5.
- A `name` slot accepts dictation.

**The path**

- The learner has one position on the spine, 1 to 12, which never goes back. Each session they pick its skin
  among their topics that have that session; otherwise `daily-life`.
- Placement is one question with three doors: "Parto de cero" (`cero`), "He empezado varias veces y siempre
  quedo en lo mismo" (`otra-vez`), "Me defiendo" (`me-defiendo`). Everyone starts at session 1. Doors 2 and 3
  get "Inténtalo primero". Nothing is scored; one tap changes door.
- Review uses the learner's own phrases: when a lesson's `review` names a session they did in another topic,
  show their phrases from that session.
- After a weak checkpoint the page suggests "otra vuelta"; it never blocks the next session. The past is not
  gated.
- In sessions 8 to 11 everyone gets the core first, whatever their pace.

**Settings per learner**, set by the door, a 20-second calibration ("¿más lento?", "¿letra más grande?", a
microphone test) and behaviour, never by age:

| Setting | Values | Content it uses |
|---|---|---|
| Pace | three phrases (the core, with its exercises and the questions a core phrase answers: `q1`, `q2`, and `q3` when its answer is `p1` to `p3`) or five | the core rule |
| Audio rate | slow and normal rates | none |
| Text size | | none |
| Spanish | visible, or tap to show (offered after checkpoint 1) | `es` is always in the file |
| Answer mode | microphone, or "Lo dije en voz alta" | `keywords` |
| Inténtalo primero | on for doors 2 and 3 | `es` as the cue |
| First spoken class | alone, or with someone beside them | none |

**Daily contact, log and milestones**

- The site asks for five minutes of contact with English a day and says why, at onboarding and weekly: "Esta
  página y tu profe ayudan, pero no bastan. Lo que más cambia es oír un poco de inglés cada día."
- A lesson and replaying "Mis frases" log themselves. Anything else is two taps: what (🎵 📺 🎧 🎮 💬) and how
  much was understood (nada, algo, mucho).
- A day without a lesson shows one card: three recalls from "Mis frases" (a miss returns next time, a hit
  doubles its gap), the log, and "¿Te pasó alguna de estas?".
- The week is shown as a strip of days. No streak. After a lesson the page asks "¿Mañana en qué momento?".
- Milestones are eight named moments, shown in advance and recorded in one tap: `said_it`, `caught_word`,
  `read_it`, `got_question`, `whole_sentence`, `real_exchange`, `by_accident`, `laughed` (their Spanish names
  are in the plan, section 8). A lesson feeds two of them: its last screen offers a sentence to say to someone
  (`said_it`), and its `hunt` returns as "¿Te pasó?" (`caught_word`).
- The spoken class: build the text as in section 6 (`build_handoff`), copy it, open the link, store the class
  as waiting, then read the pasted note (`parse_note`) or take the two taps.

**Progress.** The learner sees only counts of things they did or know: milestones, phrases recalled after
seven days or more, the checkpoint listening result, phrases understood with Spanish hidden, days with
English. Never shown: pronunciation scores, percentages of improvement, levels, speed, vocabulary size,
points, streaks, comparisons, trends of notes, recognition rates.

**Recordings** stay on the phone. After session 1 and at each checkpoint the learner may record the same three
phrases, the core of their session 1 filled in, and hear every take. Nothing is uploaded or scored.

## 9. Not verified

Nothing here was tried with a learner, no audio was heard, and ChatGPT was not run. The plan (section 14)
lists the five tests that settle the open questions, each under twenty minutes:

1. **ChatGPT's voice obeys the script and waits through pauses.** Run `--prompt formula1-1` three times on the
   owner's phone, silent for five seconds twice per run; count English outside the list and interruptions;
   paste each note. Include one run with a later-class text (about 1,500 characters) to test the link length.
2. **A learner brings the note back alone.** If not, the two taps become the default.
3. **Recognition works on their phones.** Five session-1 phrases twice per phone. Under half: self-report by
   default.
4. **The animals suit an older learner.**
5. **Past tense by session 9 from zero.** A week after a learner's session 8, ask its three core phrases.

Also unverified, and not covered by those tests:

- **The respelling was written by reasoning, not by ear,** and the Spanish-voice reading of it (3.4) is
  untested.
- **Whether voice mode shows its words as text afterwards,** so the note can be copied. The fallback is asking
  for the note in writing, then the two taps.
- **The catalogue keywords and the 159 interest rows** come from knowledge of Chilean Spanish, not from real
  learners' texts. Each interest row was checked by the validator and read once; none has been read inside
  the generic lessons, which do not exist yet.
