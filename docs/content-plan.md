# Content plan, version 2

Binding outcome of the debate in `docs/debate/`. The spec and the authors' brief are revised from this file;
until then it wins. The owner's statements and `docs/north-star.md` outrank every paper.

Voices: **C** curriculum, **T** two learners, **H** habits, **D** designer (the spec).

## 1. The spine

**One twelve-session spine for everyone. Grammar follows the learner's position on it; a topic is a skin.**
`<topic>-<n>` is session *n*, with the same grammar in every topic. The position never resets: a new topic
continues at the next session, and nobody returning after weeks is sent back. D tied grammar to each topic's
lesson number and stopped at three; C and T called that the "to be" loop with better nouns; D conceded.

1. **Yo y mi tema:** *I like, I'm, I* with a verb, *My (favorite) … is …*
2. **Lo que hago:** *I don't*, *It's* with an adjective, *always, sometimes, never*, *and, but*
3. **Conversemos:** *I want to*, *I can, I can't*, two questions the learner asks
4. **Por qué:** *because*, *really, very, too*; the frames of 1–3 recombined
5. **Mi gente:** *He's, She's, They're* with an adjective or noun, *his, her*
6. **Checkpoint, "yo en un minuto":** nothing new
7. **Cuándo y dónde:** numbers, days, times, *There are*, *When is…? How many…?*
8. **Cómo estuvo:** *It was, I was*; *yesterday, last week*
9. **Qué hice:** four to six past verbs as words (*watched, went, made*); *we*
10. **Preguntas del pasado:** *Did you…?*, *I didn't*
11. **Lo que viene:** *I'm going to*; *tomorrow, this weekend*
12. **Checkpoint, "mi semana":** nothing new

**4 is a real session.** C made it "otra vuelta", stage 1 in a second topic. I ruled that 4 teaches *because*
over recombined frames, and "otra vuelta" is a labelled extra after any session, never the way forward: the
brake stays and the numbering has no hole.

**Third person enters at 5 as "be" forms; no third-person *-s* verb is produced in the twelve.** C withdrew *he
drives* because *-s* comes late; D's example was *My dad likes…*. I ruled with C: *can* and the past give the
learner's people verbs without *-s*.

**Own people, own past.** From 5, a third-person phrase is about a person or pet the learner names, never a
public figure. From 8, a past phrase starts with *I*, *It*, *We* or *My* and says what the learner did or how it
was, never a result. C's *Verstappen won* fell to the spec's rule.

**"To be" is never a lesson:** inside phrases at 1, named once at 5, back as *was* at 8. **The week is Spanish
until 8,** carried by the log and the tutor's welcome. **The past is not gated:** after a weak checkpoint 1 the
site only suggests "otra vuelta".

**Checkpoints at 6 and 12 are complete on the site:** recall from Spanish cues, a listening check (twelve taught
phrases, Spanish hidden), a one-minute talk, the recording. C wanted them tutor-led; H, usable without ChatGPT.

## 2. Topics and tonight's volume

**Twelve sessions for `formula1`, `data-science`, `pets` and `daily-life`; sessions 1–3 for the other 21 topics
and the generic topic: 114 lessons.** D proposed the split; C and T wanted depth before breadth. Six authors
allow both, but full topics are reviewed first, and an unreviewed island stays "pronto".

`pets` is one topic, cat-first ("Gatos y mascotas"), in the first person: the spec's row needs *doesn't*. A
three-session learner continues at 4 in `daily-life` and is told so; the profile records the demand. A learner
picks each session's skin among their topics, and first taps through that topic's earlier words.

## 3. Lesson size

**Five phrases per file, the first three a complete lesson; the core carries at most five new chunks.** Words
per phrase: 7, 8, then 9 from session 3. New chunks: 6–9 in session 1, 4–8 after. In 8–11 everyone gets the core
first. T wanted three sentences and accepted D's core; C added the cap. Seven-day recall settles the numbers.

**Every lesson carries `hunt`: three things to listen for,** at least two its own words, at most one a
heard-only chunk of real content (never a fact). H wanted lesson words, D recognition-only lines; unpractised
lines cost load.

## 4. Settings per learner

**One course, seven settings, set by the door, a 20-second calibration and behaviour; never by age.** Pace
(three or five), audio rate, text size, Spanish visible or tap-to-show (after checkpoint 1), microphone or "Lo
dije en voz alta", "Inténtalo primero", first tutor class accompanied. Calibration: "¿más lento?", "¿letra más
grande?", a microphone test. T's design; all agreed.

The only typing is a name: `name` slots stay, with dictation (T wanted none).

## 5. Placement

**One question, three doors, then "Inténtalo primero"; no test, no level.** "Parto de cero", "He empezado varias
veces y siempre quedo en lo mismo", "Me defiendo". Everyone starts at session 1, whose slots collect facts later
sessions use. Doors 2 and 3 see each phrase as a Spanish cue first and tap "lo sabía" or "todavía no", so a
known session takes two minutes. Nothing is scored. C's doors, T's "no test on day one".

## 6. The spoken class

**Offered from session 1 to everyone, never required; the site lesson is complete without it.** T and C gated it
(lessons 5 and 6), picturing English conversation, and withdrew on reading the spec's Spanish-speaking tutor; D
wanted it later for door 1. The owner asked for it from the first class.

**Start:** two taps: send, then voice and "hola profe". Spanish; English only for the listed phrases.

**Welcome:** name, which class, the last class and how it went, the learner's week, the plan (review, then new),
"quiero terminar" to finish. The week is a new line, `ESTA SEMANA: {week}`: days with English, newest milestone.

**End note:**

```
NOTA DE CLASE
Frases bien: (números)
Frases por repasar: (números)
No alcanzamos: (números)
Comentario: (una oración)
FIN DE NOTA
```

"Bien" means understood without help in the "¿cómo dices…?" step. H's changes, minus "what I heard": a
beginner's voice transcript is unreliable.

**Stored:** `{lesson, date, values, note: {ok, review, skipped, comment, raw}}`, `raw` cut at 300 characters; or
`self: {how, hard}`.

**Shown** on that class's logbook entry, never as a trend: "Tu profe te entendió 3 de 4 frases", the comment,
the mark "con profe". Marked phrases open the next review. The owner wants the note recorded as progress; H and
D distrust a kind judge, so it stays a fact about one class.

**No note pasted:** two taps, "¿Cómo te fue?" and "¿Cuál te costó?", feed the next welcome (T).

## 7. Daily contact

**The site asks for five minutes of contact with English a day, says why, suggests what and logs it in two
taps.** "Contacto", never "pasivo" (H). Said at onboarding and weekly: "Esta página y tu profe ayudan, pero no
bastan. Lo que más cambia es oír un poco de inglés cada día."

**Counts:** a lesson or replaying "Mis frases" (both log themselves), a song with lyrics, a subtitled video on
the topic, a game, a real exchange. The site offers a search link from the topic's English keywords.

**Log:** tap what (🎵📺🎧🎮💬), tap how much was understood (nada, algo, mucho).

**A day without a lesson:** one card: three recalls from "Mis frases" (a miss returns next time, a hit doubles
its gap), the log, "¿Te pasó alguna de estas?".

**Word hunt:** a lesson ends "Esta semana, escucha: *race, team, driver*." The next opens "¿Te pasó?", a chip
per item; the first yes records milestone 2.

**Shown:** a strip of this week's days, no streak. H wanted "4 de 7 días"; T wanted it hidden from the older
learner. Both see the same strip: hiding by person needs an age proxy.

Adopted: "¿Mañana en qué momento?" (T).

## 8. Milestones

**Eight named moments, shown in advance, recorded in one tap, kept at the top of the logbook.**

1. `said_it`: Le dije una frase mía a alguien
2. `caught_word`: Reconocí una palabra mía en una canción o un video
3. `read_it`: Entendí un letrero o un botón sin traducir
4. `got_question`: Entendí la pregunta sin mirar el español
5. `whole_sentence`: Entendí una frase entera de mi tema
6. `real_exchange`: Crucé unas frases en inglés con alguien
7. `by_accident`: Entendí algo sin querer
8. `laughed`: Me reí de un chiste sin intentarlo

"Me pasó" on the home card shows the next two moments and "otra cosa"; one tap saves the date, an optional
second dictates where. The answer is a quiet card: their sentence, the date, the keepsake. Each lesson ends with
a sentence to say to someone (moment 1). Only 1–4 carry a time hint. H's seven rungs are merged with the avatar
set's five. H wanted no item for the last (a false tap); I keep it: a keepsake measures nothing.

## 9. Progress and recordings

| Measure | The learner sees | The owner sees, if the learner opts in |
|---|---|---|
| Milestones | all | first dates |
| Phrases recalled after 7+ days (tapped or spoken) | a count | per phrase |
| Checkpoint listening | "Entendiste 10 de 12 sin ver el español" | per item |
| Phrases understood with Spanish hidden | a count | settings stored with each result |
| Days with English | the week strip | the log |

**Refused:** pronunciation scores, "% de mejora", CEFR levels, speed, vocabulary size, XP, streaks, comparisons,
note trends, recogniser rates. Learners see only counts of things they did or know (H). Sharing is the learner's
switch, off by default (T).

**Recordings stay on the phone.** After session 1 and at each checkpoint the learner may record the same three
phrases and hear every take. Nothing is uploaded or scored. The owner's objective evidence is seven-day recall,
the listening check and, if a learner sends the files, his own blind comparison.

## 10. Avatar

**The animal is chosen at the start; items are keepsakes of milestones and progress, never streak prizes.** T
wanted milestone keepsakes only; H also allowed lessons, topics and cumulative days. The owner said learners
choose an animal; the rest is H's.

On `assets/avatars`:

- `free`, `topic`: unchanged
- `lessons` N: spine session N finished
- `checkpoint` 5 and 10: checkpoints 6 and 12
- `streak` N: N days with English in total, never consecutive
- `chatgpt_note`: first tutor class recorded, by note or two taps, whatever it says
- `milestone`: the eight ids; a moment without art still records

For both learners alike: an item appears after the lesson, never announced; no greyed-out items, countdowns or
confetti; no avatar inside a lesson.

## 11. Outside the catalogue; "about me"

**One generic topic, `my-interest` ("Lo mío"), three sessions, fed by `content/interests.json`:** per row,
Spanish keywords, a noun (*fishing*) and a verb phrase (*go fishing*). The 25 topics match first. Tonight: 150
hobby rows. D proposed up to 1,000 with jobs, but a row is unreviewed English until read inside every phrase.
Its limits: two topic words, three sessions, then `daily-life`; the screen says "Todavía no tengo clases hechas
a mano sobre la pesca." No match offers the full list and keeps the text for the owner.

**"About me" means** their topic, facts picked from authored options, their names, people and week, all
remembered and handed to the tutor, and a logbook in their own Spanish. **It cannot** translate what they write,
say a sentence nobody authored, or know this week's race. Phrases written by the learner's own ChatGPT (D) wait
for the plugin.

## 12. What must change before authoring

**Lesson format.** `format: 2`; `lesson` is the spine session, 1–12. New `kind` (`lesson`, `checkpoint`) and
`hunt` (three `{en, es, say}`, at most one `heard: true`). `review` from session 2. A checkpoint has only
`review` (twelve core phrases; the first six go to the hand-off) and `dialogue` (five questions). Reserved
slots: `thing` and `do`, from the interest row; `pron` (*He's, She's*).

**`docs/content-spec.md`.** §1: a pointer here replaces decisions 1 and 15 and the debate notes. §2.3: "¿Te
pasó?", "Inténtalo primero", the last screen. §4: the format, the limits, a twelve-row grammar table with "must
contain", tips for 4–11, own people and own past. §5: the spine; rows for sessions 4–12; `pets` rewritten. §6:
section 6 here. §7: `my-interest`, `search_en`. §8: the page behaviour of sections 1–10; review uses the
learner's own phrases from other topics. §9: section 14.

**`docs/content-authoring.md`.** "Three lessons of one topic" becomes "your batch"; rules 2–4 follow the spine.
New rules: own people and own past, `hunt`, checkpoints, cat-first. New mistakes: a public figure, a real
result, *doesn't* or *likes*.

**`content/catalogue.json`.** `format: 2`; `search_en` per topic; `pets` shown as "Gatos y mascotas"; new topic
`my-interest` (kind `generic`) beside `content/interests.json` (rows `{id, keywords, thing, do}`).

**`content/handoff.json`.** `levels` become the doors (`cero`, `otra-vez`, `me-defiendo`), all `beginner`.
`templates.beginner`: `ESTA SEMANA: {week}`, the new note, recall-only "Bien"; new `templates.checkpoint`.
`limits.week: 100`, `limits.raw_note: 300`, `week` first in `cut_order`, `self_report` texts, `note_tests` for
the new note.

**`tools/validate_content.py`.** Format 2; `OPENERS`, `BANNED`, `TIPS`, limits and "must contain" for sessions
1–12. Allowed from: *because* 4; *he's, she's, they're, his, her* 5; *was, were* 8; past verbs and *we* 9; *did,
didn't* 10; *going* 11; *can* after *My …* or a name from 5; never *does, doesn't, has*. Also checked: own-past
openers; five new `words` at most in p1–p3; `kind`, checkpoints, `hunt`, reserved slots, `interests.json`; a
topic has lessons 1–3 or 1–12. `parse_note` and `build_handoff` follow.

**Also:** `content/say-lexicon.json` gains the spine's words first; the avatar manifest takes sections 8 and 10.

## 13. Authoring assignment

| Batch (one author each) | Lesson | Session | Focus ("Spec" is the topic's row in spec 5.2) |
|---|---|---|---|
| A | `formula1-1` | Yo y mi tema | Exists. Move to format 2; `hunt`: *race, team, driver* |
| A | `formula1-2` | Lo que hago | Spec: always watches the race, what they do not watch, what a race is like, where |
| A | `formula1-3` | Conversemos | Spec: wants to go to a race in {place}; cannot watch every race; asks about the other person's team and driver |
| A | `formula1-4` | Por qué | Why {team} or {driver} is the favorite (*because it's fast*); what they *really* like; a second team they like *too* |
| A | `formula1-5` | Mi gente | The person they watch with: what they are like, whether they are a fan too (*He's a big fan*). Never a driver |
| A | `formula1-6` | Checkpoint | "Yo y la Fórmula 1": core phrases of 1–5 |
| A | `formula1-7` | Cuándo y dónde | The day and time they watch (their own, by slot), how many races they watch, where; asks *When is the race?* |
| A | `formula1-8` | Cómo estuvo | The last race they watched: how it was (*great, long, close*), how and where they were |
| A | `formula1-9` | Qué hice | Race day: got up early, watched the race, saw the start, made coffee, went to a friend's place. No results |
| A | `formula1-10` | Preguntas del pasado | *Did you watch the race? Did you like it?* What they did not watch |
| A | `formula1-11` | Lo que viene | The next race: when, where and with whom they are going to watch; one day, going to a race |
| A | `formula1-12` | Checkpoint | "Mi fin de semana de carrera": core phrases of 7–11 |
| A | `cars-1`, `cars-2`, `cars-3` | 1, 2, 3 | Spec |
| A | `soccer-1`, `soccer-2`, `soccer-3` | 1, 2, 3 | Spec |
| B | `data-science-1` | Yo y mi tema | Exists. Move to format 2; `hunt`: *data, chart, team* |
| B | `data-science-2` | Lo que hago | Spec: works with {who}; what they do not like; what the work is like |
| B | `data-science-3` | Conversemos | Spec: wants to learn {skill}; can explain a chart; asks *What do you do? What tools do you use?* |
| B | `data-science-4` | Por qué | Why they like the job or {tool} (*because it's useful*); what they *really* like; a second tool they use *too* |
| B | `data-science-5` | Mi gente | A colleague or boss they name: role, what they are like; *They're my team* |
| B | `data-science-6` | Checkpoint | "Mi trabajo en un minuto": core phrases of 1–5 |
| B | `data-science-7` | Cuándo y dónde | Meetings by day and time; how many people on the team; days at home or at the office; asks *When is the meeting?* |
| B | `data-science-8` | Cómo estuvo | Last week at work: how it was (*busy, good, hard*); how a meeting or a project was; how they were |
| B | `data-science-9` | Qué hice | What they did: made a chart, wrote code, cleaned the data, had a meeting, fixed a problem |
| B | `data-science-10` | Preguntas del pasado | *Did you finish the report? What did you use?* What they did not have time for |
| B | `data-science-11` | Lo que viene | What they are going to learn, finish or present, and when |
| B | `data-science-12` | Checkpoint | "Mi semana de trabajo": core phrases of 7–11 |
| B | `programming-1`, `programming-2`, `programming-3` | 1, 2, 3 | Spec |
| B | `office-1`, `office-2`, `office-3` | 1, 2, 3 | Spec |
| C | `pets-1` | Yo y mi tema | Loves cats (or {animal}); has {pet}; the name; when they play together. First person and *My … is …* only. Cat-first in the whole topic: option lists start with cats, and every phrase sounds right for a person with one cat |
| C | `pets-2` | Lo que hago | What they do every day for the pet (feed, play, brush); what they do not do; what living with it is like (*It's fun*) |
| C | `pets-3` | Conversemos | Wants another pet or not; can or cannot have one at home; asks *Do you have a pet? What's your pet's name?* |
| C | `pets-4` | Por qué | Why they love cats (*because it's quiet*); what they *really* like about theirs; another animal they like *too* |
| C | `pets-5` | Mi gente | The pet itself, by name: *She's funny. She's two. Luna can jump.* Who else loves it: *They're my family* |
| C | `pets-6` | Checkpoint | "Mi gato y yo": core phrases of 1–5 |
| C | `pets-7` | Cuándo y dónde | How many pets, ages, feeding times, where the pet sleeps; asks *How many cats do you have? Where is the cat?* |
| C | `pets-8` | Cómo estuvo | A day with the pet: it was sick, scared or happy; how the visit to the vet was; how they were (*worried*) |
| C | `pets-9` | Qué hice | What they did for the pet: went to the vet, bought food, played, cleaned, took a photo |
| C | `pets-10` | Preguntas del pasado | *Did you feed the cat? Did you see my cat?* What they did not do |
| C | `pets-11` | Lo que viene | What they are going to buy, do or adopt; the next visit to the vet |
| C | `pets-12` | Checkpoint | "Mi semana con mi gato": core phrases of 7–11 |
| C | `family-1`, `family-2`, `family-3` | 1, 2, 3 | Spec |
| C | `gardening-1`, `gardening-2`, `gardening-3` | 1, 2, 3 | Spec |
| C | `crafts-1`, `crafts-2`, `crafts-3` | 1, 2, 3 | Spec |
| D | `daily-life-1` | Yo y mi tema | Spec: *Hello, I'm {name}*; from {city}; what they are ({role}); one thing they like. Every three-session learner continues here, so the topic assumes no job, partner, children, retirement or interest |
| D | `daily-life-2` | Lo que hago | Spec: their day; what they do not do; what the day is like. p4 or p5: *I don't understand.* |
| D | `daily-life-3` | Conversemos | Spec: wants to learn English for {reason}; asks *What do you do? And you?* p4 or p5: *Can you repeat that?* |
| D | `daily-life-4` | Por qué | Why English, why they like their city or their mornings; p4 or p5: *How do you say … in English?* |
| D | `daily-life-5` | Mi gente | One person close to them, by name: who they are, what they are like, where they are from |
| D | `daily-life-6` | Checkpoint | "Yo en un minuto": core phrases of 1–5 |
| D | `daily-life-7` | Cuándo y dónde | Their week by day and hour; what there is near home; a phone number or address as numbers; asks *When? Where?* |
| D | `daily-life-8` | Cómo estuvo | Yesterday and the weekend: how it was, where they were, how they felt |
| D | `daily-life-9` | Qué hice | Yesterday in five verbs: got up, had breakfast, went out, cooked, watched or talked |
| D | `daily-life-10` | Preguntas del pasado | *Did you sleep well? What did you do yesterday?* What they did not do |
| D | `daily-life-11` | Lo que viene | Tomorrow and the weekend: what they are going to do, with whom |
| D | `daily-life-12` | Checkpoint | "Mi semana": core phrases of 7–11 |
| D | `travel-1`, `travel-2`, `travel-3` | 1, 2, 3 | Spec |
| D | `cooking-1`, `cooking-2`, `cooking-3` | 1, 2, 3 | Spec |
| E | `fitness-1`, `fitness-2`, `fitness-3` | 1, 2, 3 | Spec |
| E | `music-1`, `music-2`, `music-3` | 1, 2, 3 | Spec |
| E | `movies-series-1`, `movies-series-2`, `movies-series-3` | 1, 2, 3 | Spec |
| E | `video-games-1`, `video-games-2`, `video-games-3` | 1, 2, 3 | Spec |
| E | `reading-1`, `reading-2`, `reading-3` | 1, 2, 3 | Spec |
| E | `my-interest-1` | Yo y mi tema | Likes {thing}; how they follow it; how much (as written since 3 Dec: liking and following only, never `{do}`). Every phrase must read right for every interest row |
| E | `my-interest-2` | Lo que hago | How often they {do}; what they do not do; what it is like (*relaxing, hard, fun*) |
| E | `my-interest-3` | Conversemos | Wants to {do} more or better; can teach it; asks *Do you like {thing}? What do you like?* |
| F | `sales-1`, `sales-2`, `sales-3` | 1, 2, 3 | Spec |
| F | `health-1`, `health-2`, `health-3` | 1, 2, 3 | Spec |
| F | `teaching-1`, `teaching-2`, `teaching-3` | 1, 2, 3 | Spec |
| F | `trades-1`, `trades-2`, `trades-3` | 1, 2, 3 | Spec |
| F | `driving-1`, `driving-2`, `driving-3` | 1, 2, 3 | Spec |
| F | `hospitality-1`, `hospitality-2`, `hospitality-3` | 1, 2, 3 | Spec |
| F | `business-1`, `business-2`, `business-3` | 1, 2, 3 | Spec |

| Batch | Twelve sessions | Sessions 1–3 | Lessons |
|---|---|---|---|
| A | `formula1` | `cars`, `soccer` | 18 |
| B | `data-science` | `programming`, `office` | 18 |
| C | `pets` | `family`, `gardening`, `crafts` | 21 |
| D | `daily-life` | `travel`, `cooking` | 18 |
| E | | `fitness`, `music`, `movies-series`, `video-games`, `reading`, `my-interest` | 18 |
| F | | `sales`, `health`, `teaching`, `trades`, `driving`, `hospitality`, `business` | 21 |
| All | 48, of which 8 checkpoints and 2 existing lessons to revise | 66 | **114** |
| Designer | | first 150 rows of `content/interests.json`; batch E reads them all through `--render` and reports rows that break a phrase | |

## 14. What only a real test can settle, in under 20 minutes each

1. **ChatGPT's voice obeys the script and waits through pauses.** Run `--prompt formula1-1` three times on his
   phone, silent for five seconds twice per run; count English outside the list and interruptions; paste each
   note. More than one failure: lengthen that rule; then decision 4.
2. **A learner brings the note back alone.** Watch the accompanied first class. If not, two taps become the
   default.
3. **Recognition works on their phones.** Five session-1 phrases twice per phone; count correct "Escuché"
   lines. Under half: self-report by default.
4. **The animals suit an older learner.** Show him the gallery; otherwise the avatar hides until asked for.
5. **Past tense by session 9 from zero.** A week after a learner's session 8, ask its three core phrases. Fewer
   than two: "otra vuelta" before 9.

## 15. The owner's decisions

1. **Which topics get twelve sessions.** Only he knows what the two learners care about besides cats. Default:
   the four above.
2. **Whether he asks the two learners to share progress with him.** Default: he asks after checkpoint 1.
3. **Whether a recording may ever leave the phone,** which needs a lawyer's reading of Ley 21.719. Default: no.
4. **If test 1 fails:** keep the class from session 1, labelled "en prueba", or hold it for door 1 until
   checkpoint 1. Default: keep it.
