# Content spec, version 2

How lessons are designed, written, stored and checked. Lessons are written ahead of time and shipped as static
files, because no AI runs on the site. Authors write from this spec, `tools/validate_content.py` enforces what a
machine can check, and a reviewer checks the rest.

| What | Where |
|---|---|
| Lessons, one file each | `content/lessons/<topic>-<n>.json` |
| Interest catalogue | `content/catalogue.json` |
| ChatGPT hand-off templates, limits, note test cases | `content/handoff.json` |
| Fixed respellings of common words | `content/say-lexicon.json` |
| Validator and reference algorithms | `tools/validate_content.py` |
| Brief for authors | `docs/content-authoring.md` |
| Examples to imitate | `content/lessons/formula1-1.json`, `content/lessons/data-science-1.json` |

The JSON files are the source of truth. Where this document repeats them (the hand-off text, the catalogue
table), the file wins.

## 1. Decisions and doubts

Each line is a decision and its reason. "Unsure" marks the ones a test with a real beginner could overturn.

1. **Beginners get the present tense only, about stable facts.** Version 1 asked "what did you do this week?",
   which needs the past tense: that is A2 grammar and is why the class felt advanced. "My week" comes back when
   the past is taught, not before.
2. **The first class is about the learner's interest, not greetings or "to be".** The owner judged version 1
   on whether the class was about him. Unsure: a learner at true zero may still need a survival set ("I don't
   understand", "Can you repeat?"); it lives in the `daily-life` topic for now.
3. **A lesson is five phrases, the first three a complete lesson on their own.** Five gives the learner a short
   self-introduction; three is what a slower learner finishes without tiring. The page can stop after three.
   Unsure: five is my least certain number.
4. **Every phrase is a true sentence about the learner.** They choose the facts in Spanish from fixed options
   or type a proper name. Proper names (a team, a driver, a tool, a city) personalise at no vocabulary cost.
5. **No free Spanish text is translated.** Without AI it cannot be done correctly, and a wrong sentence taught
   as right is the worst outcome.
6. **Phrases are taught as whole chunks, with one grammar remark per lesson, in Spanish, after the learner has
   already said the phrases.**
7. **Contractions are the taught form** (*I'm*, *don't*, *what's*): this is a speaking product and that is what
   the learner will hear. The full form is mentioned once. Slightly unsure.
8. **American English** in spelling, words and target pronunciation: the browser's and ChatGPT's default voices
   are American, and that is the accent the owner named.
9. **Respelling uses only Spanish letters, capitals for stress, and one length mark (`ii`).** Simple rules are
   what make different authors agree. Unsure about `ii`: it separates *eat* from *it* but adds visual noise.
10. **"Latin accent, then American accent" becomes: the respelling (read by the learner, optionally by a
    Spanish voice), then slow English, then normal English.** Section 3.4 says what is and is not possible.
    Unsure, and untested by ear.
11. **Speech recognition encourages and never grades or blocks.** Its accuracy on a Chilean beginner is unknown.
12. **The ChatGPT tutor speaks Spanish and says in English only the phrases on the list.** After teaching them
    it asks in Spanish "how do you say…?", so no English outside the list is needed.
13. **ChatGPT judges whether it understood each phrase, not the accent.** How well its voice mode hears
    pronunciation is unproven, so the note never scores it.
14. **The note comes back by copy and paste in a fixed, readable format.** Nothing else can return from ChatGPT.
15. **`básico` learners get the beginner treatment.** The owner chose `básico` and found version 1 too hard.
    Unsure for a strong `básico` learner, who may find it slow.
16. **The catalogue has 25 topics and Formula 1 is its own topic,** separate from cars, so the class says
    "Formula 1" and not "motorsport".
17. **One file per lesson, strict format, no optional extras.** Bulk authoring needs one way to do each thing.

Disagreements with the brief, stated plainly:

- **Three lessons per topic is a path of about half an hour.** It proves the content can be good; it does not
  take anyone to A1. The format numbers lessons, so a longer path is more files and more rows in section 4.4,
  not a redesign.
- **The catalogue is the ceiling of "about me".** A learner whose interest is not among the 25 topics gets a
  fallback, however good the lessons are. Write the first users' real topics first, and grow the catalogue from
  what learners type that matches nothing (section 7.3).
- **The free-text box promises understanding the site does not have.** It should show at once which topics it
  recognised, and always offer the full list to pick from.
- **The site lesson must be complete without ChatGPT.** A non-technical beginner may never press the button.
  The hand-off is an extra class, not the second half of this one.
- **A 1,500-character link is tight** now that the text also carries the welcome, the last class and the note
  format. A typical later class comes to about 1,450 to 1,500 characters. If a test on the owner's phone shows
  that a 2,000-character link opens correctly, raise `max_chars` in `content/handoff.json` and the cuts in
  section 6.5 stop happening.

Where this differs from the three debate papers in `docs/debate/`, written in parallel:

- `curriculum-path.md` proposes twelve lessons per topic reaching the past by lesson 9. This spec covers
  lessons 1 to 3 only, and its lessons 1 and 2 match that paper's. Lesson 3 differs: here the learner asks
  questions and says *I want to* and *I can*; there, lesson 3 describes a third person (*He is fast*). I keep
  third-person out of the first three lessons because it is where Spanish speakers make their most lasting
  errors, and asking questions is what makes a conversation.
- `two-learners.md` proposes three sentences in five minutes. This spec keeps five but makes the first three a
  complete lesson, so the page can serve either pace from the same file.
- The same paper wants no typing and the hand-off unlocked after lesson 5. Here one typed proper name per
  lesson is allowed, because a name is the strongest personalisation available, and the hand-off is offered
  from lesson 1 but never required. Both are open to the debate.

## 2. The lesson

### 2.1 Who it is for

An adult Spanish speaker in Chile who knows little or no English (A0 to A1), on a phone, possibly not
technical, possibly 60 years old. They are not at school: they need to feel within the first two minutes that
the class is about them and that they can do it.

### 2.2 Principles

1. **Meaning first.** The learner sees the Spanish meaning before saying anything in English. An adult who does
   not know what they are saying stops.
2. **Spanish is the language of the class.** Every instruction, explanation and piece of feedback is in
   Spanish. English appears only in the target phrases and questions.
3. **Whole phrases, then one remark.** The learner says *My favorite team is Ferrari* before anyone mentions
   adjectives. One short Spanish remark follows, comparing with Spanish.
4. **True sentences.** After the learner fills the slots, every phrase is a fact about them.
5. **Say it aloud, many times, with nobody judging.** Each phrase is heard at least three times and said at
   least four times in a lesson (repeat, exercises, dialogue, recap).
6. **Small load.** Five phrases, at most nine new words or chunks in lesson 1 and eight afterwards.
7. **Help that fades inside the lesson.** First the full phrase is on screen; by the dialogue the learner sees
   only the Spanish cue, with the phrase one tap away.
8. **Earlier phrases come back.** Lessons 2 and 3 open with phrases from earlier lessons.

### 2.3 The steps

About ten minutes for five phrases, about six for the three-phrase core.

| # | Step (name on screen) | Time | What happens | Uses |
|---|---|---|---|---|
| 1 | Tu clase de hoy | 20 s | Title and what the learner will be able to say, in Spanish | `title_es`, `goal_es` |
| 2 | Cuéntame de ti | 40 s | The learner answers 2 to 4 questions in Spanish by tapping options; at most one asks for a typed name. Answers are saved and reused | `slots` |
| 3 | Recuerda (lessons 2 and 3) | 1 min | Two or three earlier phrases: Spanish cue, the learner says it, then sees and hears it | `review` |
| 4 | Escucha y repite | 4 min | One phrase per screen: Spanish meaning, English, respelling, audio slow then normal, the learner repeats. New words of that phrase listed below | `phrases`, `words` |
| 5 | Fíjate | 1 min | One remark on a pattern and one on a sound | `tip`, `sound` |
| 6 | Practica | 2 min | Five or six tap exercises, checked by the page | `exercises` |
| 7 | Conversa | 2 min | The page asks three questions aloud; the learner answers aloud with their own phrase | `dialogue` |
| 8 | Ya puedes decir | 1 min | The learner's phrases in a list, one sentence to say to someone at home today, and the button for the ChatGPT class | `phrases`, hand-off |

Why this order: understand (4), notice (5), recognise (6), produce with a cue (7). Recognition comes before
production because it is easier, and an early success keeps a nervous adult going. The remark comes after the
learner has said the phrases so that it explains something they already own.

### 2.4 How the lesson is about the learner without AI

- **The topic** comes from their own words, matched against the catalogue (section 7).
- **Slots.** Each lesson asks 2 to 4 questions in Spanish. A `choice` slot offers fixed options, each written
  ahead of time in English, Spanish and respelling. A `name` slot takes a typed proper name, which is the same
  in both languages. With `other: true`, a list of proper names also accepts a typed one.
- **Their name** is available to any phrase as `{name}`, from the profile.
- **Memory.** Slot answers are stored in the profile, shown under "Lo que sé de ti", reused by later lessons of
  the topic (a slot keeps the same definition across lessons) and editable.
- **Mis frases.** Every phrase the learner completes is kept, filled in, as their own phrasebook.
- **The hand-off** carries the filled phrases, so the ChatGPT class is about the same facts.

Limits of this approach: the learner can only say what an author foresaw. Options must therefore cover the
common true answers. Where no list can, use a proper name.

### 2.5 Speaking and listening on the site

- Audio is the browser's speech synthesis: English at rate 0.7 ("lento") and 1.0 ("normal"), an `en-US` voice
  when the device has one. Any Spanish text read aloud uses a Spanish voice. There is no recorded audio.
- In "Escucha y repite", the main button plays slow, waits about a second and a half, then plays normal.
  Separate buttons replay either. The learner repeats after each.
- Speech recognition, where the browser has it, shows "Escuché: …" and compares against the question's
  `keywords` plus the words of the chosen slot value. One keyword heard is enough for a tick. A miss is worded
  as the microphone's fault, and after two misses "Lo dije en voz alta" becomes the main button. The lesson
  never waits for recognition.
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
| y of *yes*, and the y sound in *use, music* | yes, use | `i` before the vowel | `ies`, `ius`, `MIU-sik` |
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
speakers most need.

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

One JSON object per file, UTF-8, named `<topic>-<lesson>.json`. Every field below is required unless marked
optional. Unknown fields are errors.

### 4.1 Top level

| Field | Type | Meaning |
|---|---|---|
| `format` | number | Always `1` |
| `id` | string | `<topic>-<lesson>`, equal to the file name |
| `topic` | string | A topic id from `content/catalogue.json` |
| `lesson` | number | 1, 2 or 3: the position in the topic's path. It decides the grammar allowed (4.4) |
| `level` | string | `a0` for every lesson written under this spec |
| `title_es` | string | Lesson title in Spanish, at most 40 characters. Also said by the ChatGPT tutor |
| `goal_es` | string | "Vas a poder decir…": what the learner can say afterwards, at most 160 characters |
| `slots` | list | 2 to 4 questions the learner answers in Spanish (4.2) |
| `phrases` | list | Exactly 5 target phrases, in teaching order; the first 3 are the core (4.2) |
| `words` | list | The new words and chunks of this lesson (4.2) |
| `tip` | object | One remark on a pattern (4.2) |
| `sound` | object | One remark on a sound (4.2) |
| `exercises` | list | 5 or 6 exercises (4.2) |
| `dialogue` | list | Exactly 3 questions the page asks aloud (4.2) |
| `review` | list | Lessons 2 and 3 only: 2 or 3 earlier phrases to recall (4.2). Absent in lesson 1 |

### 4.2 Parts

**Slot**, type `choice`:

| Field | Meaning |
|---|---|
| `id` | 2 to 12 lower-case letters. Used in phrases as `{id}`. `name` is reserved for the learner's name |
| `type` | `choice` |
| `ask_es` | The question, in Spanish, at most 60 characters |
| `options` | 2 to 8 options, each `{en, es, say}`. `en` has at most 3 words and 24 characters, no punctuation; `es` at most 32 characters |
| `other` | Optional, `true`: the learner may type a proper name instead. Only allowed when every option has `en` equal to `es` (a list of proper names) |

**Slot**, type `name`: a typed proper name (a person, a team, a place, a brand).

| Field | Meaning |
|---|---|
| `id`, `type`, `ask_es` | As above, with `type: "name"` |
| `placeholder_es` | Hint inside the box, at most 40 characters. Do not name a real person in it |
| `max` | Optional. Longest text accepted, 2 to 24 characters; 24 if absent |

A typed value is shown and spoken as typed; its respelling is the value itself. At most one `name` slot per
lesson, because it is the only place where the learner must type. A slot id used in two lessons of a topic must
have the identical definition in both.

**Phrase**: `{id, en, es, say}`.

- `id`: `p1` to `p5`, in order.
- `en`: the English sentence. One sentence, ending in a full stop (or a question mark, lesson 3 only). At most
  one slot. Only letters, digits, straight apostrophes, hyphens and `. , ?`.
- `es`: the natural Spanish for it, at most 70 characters, with the same slot.
- `say`: the respelling (section 3), with the same slot.

The page fills the slot and capitalises the first letter of the result, so a Spanish sentence may begin with a
slot (`{task} todas las semanas.`). Every option of a slot must read correctly in every phrase that uses it, in
both languages: check gender, number and articles. Run the validator with `--render` to read every combination.

`p1` to `p3` are the core: they must be statements and make sense as a lesson on their own. `p4` and `p5`
extend it.

**Word**: `{en, es, say}` and optional `note_es`.

- `en`: a new word or a chunk taught as one piece (*I like*, *every week*), 1 to 3 words, exactly as it appears
  in a phrase.
- `es`: its meaning, at most 40 characters.
- `note_es`: optional, at most 90 characters: a false friend, a usage note.

`words` lists what is new in this lesson and nothing else. Every fixed word of every phrase must be in `words`
of this lesson or an earlier lesson of the same topic; proper nouns, *I* and digits are exempt. Slot options
are not listed: the page adds the learner's chosen values to their word list.

**Tip**: `{id, title_es, text_es, phrases}`. One pattern, explained in Spanish by contrast with Spanish, in
everyday words (no "auxiliar", no "tercera persona"). `title_es` at most 50 characters, `text_es` at most 320.
`phrases` names one or two phrases of the lesson that show the pattern. `id` comes from this list, by lesson:

| Lesson | `id` | The point |
|---|---|---|
| 1 | `subject-i` | English always says *I*: "Veo" is *I watch*, never just *watch* |
| 1 | `adjective-first` | *favorite team*: the quality goes before the thing |
| 1 | `i-like` | *I like* is "me gusta": the person comes first, and there is no "me" |
| 1 | `a-with-jobs` | A job takes *a*: *I'm a teacher* |
| 1 | `im` | *I'm* is *I am*; it covers both "soy" and "estoy" |
| 2 | `dont` | To say no, put *don't* before the action |
| 2 | `its` | *It's* cannot be dropped: "Es divertido" is *It's fun* |
| 2 | `frequency` | *always, usually, sometimes, never* go before the action |
| 2 | `and-but` | Joining two ideas with *and*, *but* |
| 2 | `plural-s` | Plurals add *s*, and the quality word does not change |
| 3 | `want-to` | *I want to* + action |
| 3 | `can` | *I can* + action, with no *to* |
| 3 | `questions-do` | A question starts with *Do you…?* |
| 3 | `and-you` | *And you?* returns the question |

**Sound**: `{id, title_es, text_es, words}`. One sound, described in Spanish by what the mouth does or what
Spanish sound it resembles. `words` holds 1 to 3 `{en, say}` examples that are words of this lesson. The three
lessons of a topic use three different sounds. `id` comes from this list:

| `id` | The point |
|---|---|
| `h` | *have, home*: a soft "j", only breath |
| `th-d` | *the, this*: like the d of "nada" |
| `th-z` | *think, with*: tongue between the teeth, like the z of Spain |
| `v` | *very, favorite*: top teeth on the lower lip |
| `sh` | *she, English*: the sound for asking for silence |
| `j` | *job, engineer*: like a strong "y" |
| `r` | *race, red*: the tongue touches nothing and never rolls |
| `w` | *watch, one*: a quick "u" |
| `er` | *work, first*: not "or", not "ir" |
| `long-i` | *team* against *it* |
| `s-start` | *study, Spanish*: no "e" before the s |
| `final` | End consonants are said: *like, work, want* |
| `a-ei` | The letter a said "ei": *data, name, race* |
| `silent-e` | The final e is written and not said: *like, favorite* |
| `o-a` | The American o that sounds like "a": *job, not* |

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
most twice. When the page stops at the core, it uses the exercises of `p1` to `p3`.

**Dialogue question**: `{id, en, es, say, answer, keywords}`.

- `id`: `q1` to `q3`. `en` ends in a question mark and has at most 7 words.
- `answer`: the phrase the learner answers with. A statement. Each question has a different answer, and `q1`
  and `q2` are answered by core phrases.
- `keywords`: 1 to 3 lower-case fixed words of the answer phrase, used only to show a tick when recognition
  hears one of them.

The learner hears and understands these questions; they do not have to produce them in lessons 1 and 2. A
question may use a word that is not in `words` (it always appears with its Spanish and respelling), but keep
to one such word per question.

**Review entry** (lessons 2 and 3): `{lesson, phrase}`, naming a phrase of an earlier lesson of the same topic,
for example `{"lesson": "formula1-1", "phrase": "p2"}`. The page shows it filled with the learner's saved
answers.

### 4.3 Limits

| What | Limit |
|---|---|
| Phrases per lesson | exactly 5 |
| Words in a phrase, counting a slot as its longest option (a typed name as 2) | 2 to 7 in lesson 1, 8 in lesson 2, 9 in lesson 3 |
| Characters in a phrase with its longest slot value | 48 |
| New words or chunks (`words`) | 6 to 9 in lesson 1; 4 to 8 in lessons 2 and 3 |
| Slots | 2 to 4, at most one of type `name`; at most one per phrase |
| Phrases that carry a slot | at least 2 of 5 |
| Options in a `choice` slot | 2 to 8 |
| Exercises | 5 or 6 |
| Dialogue questions | exactly 3, at most 7 words each |
| Review entries | none in lesson 1; 2 or 3 in lessons 2 and 3 |
| Hand-off text for the lesson, worst case | within `max_chars` of `content/handoff.json` after the cuts of section 6.5 |

Why these numbers: a beginner holds about four new items at once, so phrases are short and arrive one per
screen; nine new chunks in ten minutes is the upper end of what audio courses for beginners introduce, and
several are near-cognates (*favorite*, *data*). Lesson 1 allows more because everything is new, including
*I* and *my*.

### 4.4 Grammar allowed, by lesson number

A learner may take topics in any order, so the lesson number, not the topic, decides the grammar. The same
frames return in every topic with new content, which is how they stick.

| | Lesson 1 | Lesson 2 | Lesson 3 |
|---|---|---|---|
| A phrase starts with | *I*, *I'm*, *My* | also *It*, *It's*, *The* | also *Do*, *What*, *What's*, *Where*, *When*, *Who*, *How*, *And*, *Can* |
| Frames | *I like…*, *I'm…*, *I* + verb…, *My (favorite) … is …* | adds *I don't* + verb, *It's* + adjective, *always / usually / sometimes / never*, *and*, *but* | adds *I want to* + verb, *I can / can't* + verb, and questions the learner asks |
| Extras | time, place and company added at the end (*on Sundays*, *at home*, *with my family*) | the same | the same |
| Must contain | at least 2 phrases with a slot | at least one negative and one *It's* | exactly 2 questions (not among `p1` to `p3`) and at least one *want* or *can* |
| Not allowed | negatives, *can*, *but*, *because* | *can*, *because* | |
| Never in lessons 1 to 3 | past and future (*was, did, went, will*, words ending in *-ed* unless adjectives), *he / she / they* and their verbs (*likes, has, does*), *would, could, should* | | |

After *My …* the only verb is *is* (and *are* from lesson 2), which keeps third-person verbs out. Questions in
`dialogue` start with *Do, What, What's, Where, When, Who, How, Is, Are* or *Can* and obey the same bans.

The validator enforces the opening words, the banned words, the *-ed* rule and the "must contain" row. It
cannot see every past tense (*won*, *saw*) or third-person verb: those are the reviewer's.

### 4.5 Language

- **English:** American spelling and words (*favorite, soccer, movie, vacation*). Natural, the way a person
  would say it; short is fine (*I use Python.*). No slang, no idioms, no exclamation marks.
- **Spanish:** neutral Latin American that reads naturally in Chile. "Tú", never "usted" or "vosotros".
  "Auto", "computador", "celular", "fútbol", "en la mañana". No Chilean slang either. Prefer wording without
  gender; where a noun has one, write "científico/a".
- **Vocabulary:** at most about a third of a lesson's new words are nouns of the topic (*team*, *driver*). The
  rest are words useful in any topic (*I like*, *my*, *every week*), so a learner who changes topic keeps
  what they learned.
- **Facts:** nothing about real people or real results is stated. A real team, driver or tool may appear as
  the learner's own choice (*My favorite team is Ferrari*), never as a claim (*Ferrari won*).
- **No spoilers, no brands as advice, nothing a learner could find offensive or presumptuous** (do not assume
  a job, a partner, children or retirement: offer them as options).

## 5. Three lessons per topic

### 5.1 The path

| | Lesson 1: "Yo y mi tema" | Lesson 2: "Lo que hago" | Lesson 3: "Conversemos" |
|---|---|---|---|
| The learner can | say who they are in the topic and what they like | say what they do and do not do, how often, and what it is like | say what they want and can do, and ask another person |
| Shape | 5 statements | 5 statements | 3 statements, then 2 questions the learner asks |
| Questions heard | *Do you like…? What's your favorite…? What do you do?* | *Do you…? When / Where do you…? Is it…?* | *Do you want to…? Can you…?* |
| Review | none | 2 or 3 phrases of lesson 1 | 2 or 3 phrases of lessons 1 and 2 |

Questions heard in lesson 1 (*Do you like…? What's your favorite…?*) are the ones the learner asks in lesson
3: recognise first, produce later. After lesson 3 the learner can hold a five-line exchange about their topic
in both directions.

Across the three lessons of a topic: reuse the slots (the team chosen in lesson 1 returns in lesson 3), reuse
at least three words of earlier lessons in new phrases, and use three different sounds.

### 5.2 Topic by topic

A plan for authors, not fixed wording. Slots are in braces.

| Topic | Lesson 1 | Lesson 2 | Lesson 3 |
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
| `pets` | Has {pet}; name {petname}; loves it; walks or plays {when} | What the pet does not like; what it is like (*big, funny, quiet*) | Wants another pet or not; the pet can {trick}; asks *Do you have a pet?* |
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

For job topics, lesson 3 leans toward what the learner would ask a customer, a patient or a colleague, because
that is where they will use it.

## 6. The ChatGPT hand-off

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
   voz y di: hola profe`. That line is the instruction the learner needs at that moment, in the place they are
   looking.
2. The learner taps voice and says "hola profe". The tutor gives the spoken welcome.
3. The class: short review, then the new phrases, then "how do you say…?".
4. The learner says "quiero terminar". The tutor says goodbye and gives the note. The learner copies it into
   the site.

The site shows the same steps beside the button, with the sentence to say.

### 6.2 The text for beginners

Used for levels `cero` and `básico`. Source of truth: `templates.beginner` in `content/handoff.json`.

```
Soy {name}, de Chile. Recién empiezo con el inglés. Sé mi profesor en esta clase hablada.

CLASE DE HOY: {class_label}
CLASE PASADA: {last}
REPASO:
{review}
FRASES NUEVAS:
{phrases}

REGLAS
1. Habla siempre en español, corto y con calma. En inglés di solo las frases de arriba, nada más.
2. Ahora responde solo: "Listo, {name}. Toca el botón de voz y di: hola profe".
3. Cuando te salude, dame la bienvenida como profesor: mi nombre, qué clase es, qué vimos la clase pasada, el plan (repaso corto y después lo nuevo) y que para terminar diga "quiero terminar".
4. Repaso: pídeme decir cada frase. Lo nuevo, una frase a la vez: di qué significa, dila lento y pídeme repetirla. Si no me entiendes, repítela y dame un intento más; después sigue con ánimo. Luego pregúntame en español cómo digo cada una.
5. Dos oraciones por turno como máximo; espera mi respuesta.
6. Cuando diga "quiero terminar", o al acabar, despídete y da mi nota así:
NOTA DE CLASE
Frases bien: (números)
Frases por repasar: (números)
Comprensión: buena, regular o baja
Palabras por repasar: (lista)
Comentario: (una oración)
FIN DE NOTA
"Bien" = me entendiste sin ayuda. No evalúes mi acento.
```

What each rule is for:

| Rule | Purpose |
|---|---|
| 1 | The tutor speaks Spanish and uses no English outside the list. This is what version 1 lacked |
| 2 | The first written answer tells the learner what to tap and what to say |
| 3 | The spoken welcome the owner asked for: name, which class, last class, the plan, how to finish |
| 4 | Review first, then one phrase at a time with meaning, slow model and repetition; gentle correction with one extra try; then recall from a Spanish cue, which is harder and more useful than repeating |
| 5 | Short turns, and the tutor waits |
| 6 | The finish and the note, in the format the site reads |
| Last line | Makes the judgement honest: understood or not, no accent score |

The placeholders:

| Placeholder | Filled with | Longest |
|---|---|---|
| `{name}` | The learner's name | 30 |
| `{class_label}` | `<topic name>, clase <n>: <title_es>`, for example `Fórmula 1, clase 2: Mis domingos de carrera` | 80 |
| `{last}` | First class ever: `ninguna, es mi primera clase`. Otherwise the last class's title, then `Nota: 4 de 5 frases bien.` if a note was pasted, then the note's comment | title 40, comment 100 |
| `{review}` | Up to two English phrases of the last class, filled in, numbered `R1.` and `R2.`: first those the last note marked for review, then the others in order. None: `hoy no hay` | 2 phrases |
| `{phrases}` | The five phrases of today's lesson, filled in, numbered `1.` to `5.` | 48 each |

"Last class" is the last class the learner finished on the site, whatever its topic.

The lesson's `dialogue` questions are not sent to a beginner's tutor. They would add English and length, and
the Spanish "how do you say…?" does the same job. They stay on the site.

### 6.3 The note

The tutor is the judge of the spoken class. What it can honestly judge is whether it understood each phrase
without help. Whether ChatGPT's voice mode hears pronunciation well enough to say more is unproven: in some
modes it may only see a transcript, and competitors' voice checks are known to be too generous. So the note
records understood or not, and the site says "Tu profe te entendió 4 de 5 frases", never a pronunciation mark.

The format is plain Spanish, readable by the learner and by the site:

```
NOTA DE CLASE
Frases bien: 1, 2, 4
Frases por repasar: 3, 5
Comprensión: buena
Palabras por repasar: driver, watch
Comentario: Dijiste muy claro tu equipo favorito.
FIN DE NOTA
```

| Line | Meaning | The site reads |
|---|---|---|
| `Frases bien` | Numbers of today's phrases the tutor understood without help | digits 1 to 5, or the words "uno" to "cinco" |
| `Frases por repasar` | Numbers it did not understand, or that needed help | the same. A number on both lines counts as understood |
| `Comprensión` | Whether the learner followed the class and knew what the phrases meant | one of `buena`, `regular`, `baja` |
| `Palabras por repasar` | Words to practise | a list split on commas; "ninguna" is empty |
| `Comentario` | One sentence from the tutor | free text, kept as written, at most 200 characters |

How the site reads it (reference: `parse_note` in `tools/validate_content.py`, test cases in `note_tests` of
`content/handoff.json`):

1. Ignore capitals, accents and Markdown marks (`*`, `_`, `#`, `>`, backticks).
2. Find the last "nota de clase" in the pasted text. Everything before it is ignored, so the learner may paste
   one message or the whole chat.
3. From there, find each label followed by a colon, wherever it is. The value runs to the next label or to
   "fin de nota". Line breaks are not needed, because a voice transcript may come as one paragraph.
4. The note counts as read if it gives at least one phrase number or a comprehension value. The unfilled
   template from the hand-off text gives neither, so pasting it by mistake is detected.

What the learner sees:

- After the button: "Cuando termines, di «quiero terminar». Tu profe te va a dar tu nota. Cópiala y pégala
  aquí." with a paste box, on the lesson's last screen and on the home screen while a class is waiting for its
  note.
- If the note is on screen in ChatGPT only as speech: "¿No ves la nota escrita? Escribe en ChatGPT: dame mi
  nota."
- After pasting: what was understood, in words: "Guardé tu nota: tu profe te entendió 4 de 5 frases. Para
  repasar: frase 3." If it cannot be read: "No encontré la nota en ese texto. Busca el mensaje que empieza con
  NOTA DE CLASE." The class still counts as done. The text is kept.

What the site stores, per class, in the profile:

```json
{"lesson": "formula1-1", "date": "2026-12-03", "values": {"team": "Ferrari"},
 "note": {"ok": [1, 2, 4], "review": [3, 5], "comprehension": "buena",
          "words": ["driver", "watch"], "comment": "Dijiste muy claro tu equipo favorito.",
          "raw": "…the pasted text, at most 3,000 characters…"}}
```

The note belongs to the lesson whose hand-off was opened last and has no note yet. It is the learner's own
data: shown in "Lo que sé de ti", deletable.

How the next class uses it:

- **On the site**, "Recuerda" starts with the phrases marked for review, before the lesson's own `review`.
- **In the next hand-off**, `{last}` says what the last class was and how it went, and `{review}` lists the
  phrases marked for review. The tutor's welcome then says, in its own words, "la clase pasada vimos…, hoy
  repasamos… y después…".
- **In progress**, a class is "hecha" when finished on the site and "con nota" when the note is pasted. Three
  or more phrases for review, or comprehension `baja`, and the site suggests repeating the class before the
  next one. No points are taken away for anything.

Without a pasted note the next hand-off still works: `{last}` carries the title alone and `{review}` the first
two phrases of the last class.

### 6.4 The welcome

Rule 3 asks for five things and leaves the wording to the tutor, so it sounds like a person and not a script.
With the example above, a good welcome is close to: "Hola, Camila. Bienvenida a tu clase 2 de Fórmula 1. La
clase pasada dijiste cuál es tu equipo y tu piloto favorito, y te fue bien en cuatro de cinco frases. Hoy
partimos con un repaso corto y después vemos cinco frases nuevas. Cuando quieras terminar, dime «quiero
terminar». ¿Partimos?" Everything it needs is in the text: the name, `CLASE DE HOY`, `CLASE PASADA`, `REPASO`.

### 6.5 Length

The whole text must fit in `max_chars` (1,500). The fixed part is about 1,100 characters. A first class comes
to about 1,300 to 1,350, a later class with review and comment to about 1,450 to 1,500. When it does not fit,
the site cuts in this order and stops as soon as it fits (`cut_order` in `content/handoff.json`):

1. The comment of the last note.
2. The second review phrase.
3. The remaining review phrase (`REPASO: hoy no hay`).
4. The result of the last note, leaving only the last class's title.

Never cut: the rules, today's five phrases, the note format. The validator fills every lesson with its longest
slot values, a 30-character name and the longest label, applies all four cuts, and fails the lesson if it still
does not fit.

The rules were written as tightly as I could manage while keeping the six behaviours. If testing shows the
tutor ignoring one, lengthen that rule and accept an earlier cut, rather than keeping a rule that does not work.

### 6.6 Higher levels

| | Beginner (`cero`, `básico`) | Intermediate (`intermedio`) | Advanced (`avanzado`) |
|---|---|---|---|
| Tutor speaks | Spanish; English only for listed phrases | Simple English; Spanish only when asked or when the learner is lost | English only, natural speed |
| Content sent | Today's phrases | The lesson's questions, and the learner's "about me" text | The same |
| The class | Review, teach and repeat each phrase, recall from a Spanish cue | Review, the questions, then four new questions about the learner's life | The questions as a start, then reasons, examples, disagreement |
| Correction | Repeat the phrase, one more try, move on | Say it correctly, ask to repeat, one correction per answer | The more natural version in one line, small slips ignored |
| Start and finish | "hola profe" / "quiero terminar" | "hello teacher" / "quiero terminar" | "hello coach" / "I want to finish" |
| Note | The same Spanish format, so the site reads all three alike. "Bien" means understood | "Bien" means understood | "Bien" means it sounded natural and correct |
| Cut first | Comment, then review | Comment, one review phrase, then "about me" | The same |

The two higher templates are in `content/handoff.json` and pass the length check, but no lesson content is
written for those levels yet and nobody has tried them. Treat them as a starting point. Until higher-level
lessons exist, an intermediate learner would do the same site lesson quickly and get most of the value from
the hand-off.

## 7. The interest catalogue

### 7.1 Matching

The learner writes about themselves in Spanish. The site matches the text against `content/catalogue.json`
(reference: `match_topics` in `tools/validate_content.py`; test sentences in `tests` of the catalogue).

1. Normalise the text: lower case, remove accents (ñ becomes n), turn everything that is not a letter or a
   digit into a space, collapse spaces, and add a space at each end.
2. A keyword matches when it appears as whole words. A keyword ending in `*` matches any word that starts
   that way: `cocin*` matches "cocina", "cocino", "cocinar".
3. A topic's score is the number of its keywords that match.
4. Topics with a score are ordered by score, then by where their first match appears in the text.

Keywords are stored already normalised. A keyword belongs to one topic only.

The page shows the first three as chips while the learner types ("Tus clases van a tratar de: …"), each
removable, plus a button "Elegir otros temas" that opens the whole list. The first lesson is on the first
topic unless the learner picks another. A topic with no lessons written yet is shown as "pronto" and cannot be
started; `tools/validate_content.py --write-index` writes `content/index.json`, which says which lessons exist.

### 7.2 When nothing matches

1. The page does not show an error and does not ask the learner to rewrite. It says: "Todavía no tengo clases
   sobre eso. Elige lo que más se parezca a ti:" and shows the full list, hobbies first.
2. `daily-life` ("Mi día a día") is always offered. It fits everyone, and its lesson 1 is a self-introduction.
3. The same happens when the only matches are topics without lessons.

### 7.3 Growing it

The profile already keeps the learner's text. When it matched nothing, mark the profile (`unmatched: true`) so
the owner can read what people wrote and decide the next topics. That list, more than anyone's guess, should
choose what is written next.

Known weak spots: one word can mean two things ("jardín" also matches a learner who works in a "jardín
infantil", who then sees both Educación and Jardín y plantas). The chips are removable for that reason. Short
ambiguous words ("ti", "it", "la u", "leo") were left out on purpose.

### 7.4 The topics

Generated from the file with `python3 tools/validate_content.py --catalogue-table`.

| id | Kind | Spanish name | Keywords |
|---|---|---|---|
| `soccer` | hobby | ⚽ Fútbol | futbol, fulbol, furbol, futbolito, futbolista*, baby futbol, soccer, football, pichanga*, la roja, seleccion chilena, colo colo, colocolo, champions, libertadores, sudamericana, mundial, premier league, la liga, real madrid, barca, messi, cristiano, alexis sanchez, partido*, gol, goles, golazo*, estadio, cancha, hincha*, arquero, pelota, campeonato |
| `formula1` | hobby | 🏎️ Fórmula 1 | formula 1, formula1, formula uno, formula one, fromula 1, la formula, f1, f 1, gran premio, grand prix, automovilismo, monoplaza*, pole position, pit stop, pits, ferrari, mclaren, mc laren, red bull, aston martin, verstappen, hamilton, leclerc, norris, piastri, sainz, fernando alonso, checo perez, colapinto, senna, schumacher, carreras de autos, carreras de formula |
| `fitness` | hobby | 🏃 Deporte y ejercicio | deporte*, ejercicio*, gimnasio, gym, gim, entren*, pesas, crossfit, correr, corro, trot*, running, maraton*, bicicleta, bici, ciclis*, pedale*, natacion, nadar, nado, piscina, yoga, pilates, tenis, padel, basquet*, basket*, voleibol, volley, voley, caminar, caminata*, trekking, senderismo, subir cerros, zumba, boxeo, artes marciales, karate, surf, skate, ski, esqui*, rugby, handball, golf, atletismo |
| `cooking` | hobby | 🍳 Cocina | cocin*, receta*, hornear, horneo, horno, reposter*, pasteler*, queque*, kuchen, pan amasado, asado*, parrilla*, comida*, gastronom*, empanada*, postre*, tortas, masterchef |
| `music` | hobby | 🎵 Música y baile | music*, cancion*, cantar, canto, cantante*, guitarra, piano, bateria, violin, banda*, concierto*, recital*, rock, pop, reggaeton, regueton, cumbia, salsa, jazz, metal, rap, trap, k pop, kpop, spotify, coro, karaoke, bailar, baile*, festival*, lollapalooza, vinilo*, dj |
| `movies-series` | hobby | 🎬 Series y películas | serie, series, pelicula*, peli, pelis, netflix, cine, anime, teleserie*, telenovela*, comedia*, dorama*, kdrama*, hbo, disney plus, prime video, streaming, documental*, marvel, star wars, actor, actriz, television, tele, tv, youtube |
| `video-games` | hobby | 🎮 Videojuegos | videojuego*, video juego*, juegos de video, gamer, gaming, playstation, play station, la play, jugar play, juego play, ps4, ps5, xbox, nintendo, switch, steam, fortnite, minecraft, fifa, ea fc, call of duty, cod, lol, league of legends, valorant, gta, zelda, mario, consola*, pc gamer, twitch, esports, roblox, juegos online, jugar en linea |
| `travel` | hobby | ✈️ Viajes | viaj*, vacacion*, turist*, conocer paises, conocer lugares, mochil*, avion*, aeropuerto, pasaje*, playa*, camping, acampar, torres del paine, san pedro de atacama, extranjero, europa, estados unidos, eeuu, miami, disneyland, disney world, pasaporte, crucero*, road trip, paseo* |
| `reading` | hobby | 📚 Libros y lectura | libro*, leer, leyendo, lectura*, lector*, novela*, cuento*, poesia, poema*, literatura, comic*, manga, mangas, biblioteca, kindle, audiolibro*, escribir, escritor*, club de lectura, harry potter, ciencia ficcion |
| `pets` | hobby | 🐶 Mascotas | mascota*, perro*, perrito*, perra, gato*, gatito*, gata, cachorro*, animal*, veterinari*, pajaro*, loro*, conejo*, hamster, pez, peces, acuario, caballo*, equitacion, perrhijo*, gatuno*, michi* |
| `gardening` | hobby | 🌱 Jardín y plantas | jardin, jardines, jardiner*, planta*, huerto*, huerta*, flor, flores, rosas, suculenta*, cactus, arbol*, regar, riego, sembrar, siembra, cosecha*, tomates, maceta*, macetero*, compost*, invernadero, parcela, campo, cesped, pasto, podar, poda, bonsai, orquidea* |
| `cars` | hobby | 🚗 Autos y motos | auto, autos, automovil*, moto, motos, motocicleta*, mecanic*, motor*, tuerca*, tuning, rally, motogp, moto gp, nascar, camioneta*, 4x4, jeep, toyota, karting, kart, drift*, carrocer*, motoquer*, fierrero* |
| `crafts` | hobby | 🧶 Manualidades y tejido | manualidad*, tejer, tejo, tejido*, tejiendo, crochet, croche, palillos, lana*, bordar, bordado*, coser, costura*, maquina de coser, pintar, pintura*, dibuj*, artesani*, ceramica, greda, madera*, muebles, origami, scrapbook*, macrame, bisuteria, joyeria, diy, bricolaje, amigurumi*, patchwork, arte, acuarela* |
| `family` | life | 👪 Familia | familia*, hijo, hijos, hija, hijas, niet*, espos*, marido, pareja, polol*, mama, papa, mis papas, padres, madre, padre, herman*, abuel*, guagua*, bebe*, sobrin*, mis ninos, mis ninas, crianza, embaraz*, suegr*, casad* |
| `daily-life` (fallback) | life | ☀️ Mi día a día | rutina*, dia a dia, mi dia, mi casa, en la casa, duena de casa, dueno de casa, labores de casa, quehaceres, asesora del hogar, nana, aseo, limpieza, jubilad*, pensionad*, cesante, sin trabajo, busco trabajo, buscando trabajo, descansar, descanso, dormir, amigos, amigas, ir de compras, feria, iglesia, tomar once, vecin*, barrio, estudi*, universidad, universitari* |
| `data-science` | job | 📊 Ciencia de datos | data science, data sciense, datascience, data scientist, data cientist, datascientist, cientifico de datos, cientifica de datos, ciencia de datos, ciencias de datos, analista de datos, analisis de datos, analitica*, data analyst, data analytics, data engineer, ingeniero de datos, ingeniera de datos, machine learning, aprendizaje automatico, inteligencia artificial, ia, big data, estadistic*, python, phyton, sql, power bi, powerbi, tableau, dashboard*, modelos predictivos, datos, data |
| `programming` | job | 💻 Programación y tecnología | programador*, programacion, programar, programo, desarrollador*, developer, dev, software, informatic*, computacion, computador*, en sistemas, de sistemas, codigo, codear, backend, back end, frontend, front end, full stack, fullstack, javascript, java, react, web, desarrollo web, desarrollo de apps, aplicaciones moviles, soporte tecnico, soporte ti, area ti, tecnologia*, ciberseguridad, devops, cloud, aws, qa, tester, linux, github, hacker*, tech |
| `office` | job | 🗂️ Oficina y administración | oficina*, administra*, secretari*, asistente*, recepcionista, contab*, contador*, finanzas, financier*, banco*, bancari*, recursos humanos, rrhh, rr hh, excel, planilla*, reunion*, correo*, email*, mail, informes, gerente*, jefe*, jefa, jefatura, ejecutiv*, analista*, abogad*, estudio juridico, ingenier*, proyectos, project manager, logistica, adquisiciones, auditor*, marketing, publicidad, comunicaciones, periodis*, funcionari*, municipalidad, sector publico |
| `sales` | job | 🛍️ Ventas y atención de público | venta*, vendo, vender, vendedor*, atencion al cliente, atencion de publico, atencion a publico, call center, callcenter, cajer*, caja, tienda*, retail, supermercado, comercio, cliente, clientes, promotor*, reponedor*, corredor de propiedades, corredora de propiedades, inmobiliari*, seguros, farmacia, mall, vitrina*, mostrador |
| `health` | job | 🩺 Salud | salud, enfermer*, medic*, doctor, doctora, doctores, hospital*, clinica*, consultorio, cesfam, posta, paramedic*, tens, kinesiolog*, kine, dentista*, odontolog*, matron*, nutricionista*, nutricion, psicolog*, fonoaudiolog*, terapeuta*, terapia ocupacional, paciente*, cuidador*, cuido a, adultos mayores, farmaceutic*, urgencia*, ambulancia, samu |
| `teaching` | job | 🍎 Educación | profesor*, profe, profes, docente*, docencia, maestra, educador*, parvulari*, colegio*, liceo, escuela*, jardin infantil, sala cuna, alumno*, alumna*, hago clases, dar clases, doy clases, clases particulares, pedagog*, asistente de aula, asistente de la educacion, inspector*, academic*, tutor*, capacita*, relator*, psicopedagog*, educacion diferencial, ensen* |
| `trades` | job | 🔧 Construcción y oficios | construccion, construir, constructor*, obra, obras, maestro, maestros, albanil*, electricista*, electricidad, gasfiter*, plomer*, carpinter*, soldador*, soldadura, soldar, pintor*, jornal*, contratista*, ceramista*, instalador*, mantencion, mantenimiento, reparacion*, reparar, arreglar, arreglo*, herramienta*, taladro, operario*, operador*, fabrica, bodega, bodeguero, mineria, minero*, mina, faena*, turnos, prevencion de riesgos, prevencionista*, topograf*, arquitect*, guardia*, seguridad |
| `driving` | job | 🚚 Transporte y reparto | chofer*, conductor*, camion*, uber, didi, cabify, taxi*, colectiv*, micro, micros, bus, buses, transporte*, transportista*, repart*, delivery, rappi, pedidosya, pedidos ya, uber eats, despacho*, flete, fletes, mudanza*, furgon*, ruta*, licencia profesional, grua*, encomienda*, courier, mensajer*, motoboy |
| `hospitality` | job | 🍽️ Restaurantes, hoteles y turismo | restaurant*, restoran*, garzon*, mesero*, mesera, chef, cocinero*, cocinera, ayudante de cocina, barista, bartender, barman, bar, cafeteria*, hotel*, hostal*, hosteria, recepcion, turismo, guia turistico, guia turistica, guia de turismo, tour*, agencia de viajes, cabanas, airbnb, eventos, banqueter*, catering, propina*, fuente de soda, sangucheria, food truck, foodtruck, lodge |
| `business` | job | 💼 Mi negocio | negocio*, emprend*, pyme*, mipyme, microempresa*, empresari*, mi empresa, mi propia empresa, trabajo independiente, independiente, por mi cuenta, cuenta propia, comerciante*, almacen, mi local, local comercial, mi tienda, freelance*, boleta de honorarios, socio*, startup*, feriante*, feria libre, importador*, exporta*, franquicia* |

## 8. What the page has to do

For whoever implements the page. Everything here is behaviour the content assumes.

- Load `content/catalogue.json`, `content/handoff.json` and `content/index.json`; fetch a lesson file when the
  class starts. The deploy job must upload `content/` (today it uploads only `index.html`) and write the index.
- Fill slots in `en`, `es` and `say`; capitalise the first letter of a filled sentence. A typed name is used
  as typed in all three.
- Show, for each phrase: Spanish, English, respelling, in that order, with Spanish always visible for
  beginners.
- Add the learner's chosen slot values to the word list of the lesson.
- Build exercise screens from the phrase (section 4.2). Wrong options for the two "choose" types are other
  phrases of the same lesson.
- Play audio as in 2.5 and 3.4. Recognition as in 2.5.
- Offer to stop after the core (`p1` to `p3`, their exercises, `q1` and `q2`) and continue another time.
- Build the hand-off as in section 6 (`build_handoff` is the reference), copy it, open the link, store the
  class as waiting for its note, parse the pasted note (`parse_note`) and store it.
- Keep slot answers, finished phrases and notes in the profile, visible and deletable.

## 9. Not verified

- **Nothing here was tried with a learner.** The numbers (five phrases, nine words, ten minutes) are judgement.
- **No audio was heard.** The respelling rules were written by reasoning, not by listening to a Spanish reader
  or a Spanish voice.
- **ChatGPT was not run.** Whether it obeys the one-line first reply, keeps to Spanish in voice mode, waits
  through a beginner's pauses, or writes the note in the exact format is untested. The parser is tolerant for
  that reason.
- **Whether voice mode shows its words as text afterwards**, so the note can be copied, is assumed. The
  fallback is asking for the note in writing.
- **How well ChatGPT's voice hears pronunciation** is unknown, hence "understood", not "pronounced well".
- **The link limit** of `chatgpt.com/?q=` and what the ChatGPT phone app does with the link are unknown.
- **Recognition of a Chilean beginner** by the browser is unknown.
- **The catalogue keywords** come from knowledge of Chilean Spanish, not from real learners' texts. Fourteen
  test sentences pass; real text will find gaps.
