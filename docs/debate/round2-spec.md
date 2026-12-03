# Round 2: the lesson designer answers

The spec is unchanged.

## 1. Twelve sessions

Today twelve sessions means four topics: breadth, not progress, because grammar follows the lesson number and every topic stops at lesson 3.

The format extends without redesign: `lesson` goes to 12, the grammar table (spec 4.4) gets nine more rows, and the validator tables follow. That is the curriculum paper's shared spine. I accept its order, but would keep question-asking early.

Three things need work:

- **Checkpoints** (lessons 6 and 12) need a lesson kind with only `review` and `dialogue`.
- **Third person and past collide with "no claims about real people".** "He lives in Monaco" and "Verstappen won" go stale or are wrong as static content. Those lessons must be about people the learner knows (*My dad likes…*) and the learner's own past (*I watched it. It was great.*).
- **Cost.** One lesson is about 100 lines: 5 phrases, 8 words, 15 option rows. Twelve per topic is about 1,200 lines and, by my estimate, three hours of review. For 25 topics that is 300 lessons, and quality fails there first.

So: write all twelve for `daily-life` and the first users' three or four real topics; keep the rest at three lessons as entry islands. About 115 lessons, not 300.

## 2. Per-learner settings

Already supported, because they are page behaviour: audio rate, microphone default, Spanish shown or hidden (`es` is always in the file), "Inténtalo primero" (Spanish cue, then the phrase), three or five phrases (the first three are a complete lesson), and the hand-off gate.

Would have to change:

- Two or four phrases per lesson: the core rule allows only three or five.
- Hiding Spanish per item needs recall history per phrase in the profile.
- No typing: `name` slots need a dictation button.

On "no hand-off before lesson 5": the owner tested it at class 1 and asked for a teacher-like class. Make it per learner: at once for "he empezado varias veces", later and accompanied for "parto de cero".

## 3. Log, daily contact, milestones

- **The floor of daily contact is replaying one's own phrases.** The content already provides them.
- **Each topic needs English search keywords** in the catalogue, to build search links.
- **Each lesson should name three words to listen for in the wild** ("cuando veas una carrera, escucha: race, team, driver"). That gives a nameable first milestone: "escuché *team* en una transmisión". New field.
- **The day-1 recording** uses lesson 1's phrases.
- **Log entries in the hand-off** are the first cut under the length budget.

The gap the north star exposes: my lessons are production. The learner never hears English as it is spoken about their interest. I would add two or three recognition-only lines per lesson that real content uses (a commentator's phrase), never to be said.

## 4. The catalogue ceiling

Best without AI: two tiers. Keep the 25 hand-written topics and add one generic topic driven by a table of 500 to 1,000 interests and jobs (Spanish keywords, English noun, verb phrase, respelling: "pesca", *fishing*, *go fishing*). The same matcher feeds it: "I like astronomy", "I play chess on Sundays". Shallow, but theirs.

Possible today: the learner's ChatGPT writes five phrases in a fixed block, pasted back like the note and gated by the validator's rules. Unreviewed English and two copy-pastes: fine for the owner, too much for his father-in-law.

A plugin removes the copy and paste and returns structured data. Server-side generation writes lesson files in this format per learner, with the validator as the gate: the format becomes the contract instead of the bottleneck.

## 5. What I would reverse

1. **Three lessons as the unit.** The unit is the twelve-row spine.
2. **Every phrase first-person.** Add recognition-only lines.
3. **"Tu profe te entendió 4 de 5" as a result.** The tutor is a kind judge. Use the note to choose review; show phrases recalled after a week.
4. **`básico` equals beginner.** Use the three doors and "Inténtalo primero".
5. **Typing as the only way to give a name.** Add dictation.

I keep: present tense first, slots, strict respelling, the Spanish-only tutor, the pasted note.
