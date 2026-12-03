# Writing lessons: the author's brief

You are writing the three lessons of one topic for a beginner. Read these first, in this order:

1. `docs/content-spec.md`, sections 2 (the lesson), 3 (respelling), 4 (file format, limits, grammar by lesson
   number) and the row for your topic in 5.2.
2. `content/lessons/formula1-1.json` and `content/lessons/data-science-1.json`. Match their standard.
3. `content/say-lexicon.json`: respellings you must use as they are.

You deliver `content/lessons/<topic>-1.json`, `-2.json` and `-3.json`. You do not edit the catalogue, the
hand-off, the lexicon, the validator or the page. If one of them blocks you, say so in your report.

## Who you are writing for

An adult in Chile who speaks Spanish and almost no English, on a phone. Think of an older adult who has never
studied English and a younger one who left a bad course. Both must finish lesson 1 feeling "this was about me
and I could do it".

## The rules that matter most

1. **Every phrase is a true sentence the learner says about themselves.** If it is not true for everyone who
   likes the topic, it needs a slot whose options cover the common true answers.
2. **Lesson number decides the grammar** (spec 4.4). Lesson 1: *I like*, *I'm*, *I* + verb, *My … is …*.
   Lesson 2 adds *don't*, *It's* + adjective, frequency words, *and*, *but*. Lesson 3 adds *I want to*,
   *I can*, and two questions the learner asks. Present tense only. No *he / she / they*.
3. **Five phrases. The first three are a complete short lesson.** Seven words at most in lesson 1, eight in
   lesson 2, nine in lesson 3, counting the longest slot option.
4. **Only new words go in `words`,** and every fixed word of every phrase is taught there or in an earlier
   lesson of the topic. 6 to 9 in lesson 1, 4 to 8 afterwards.
5. **Natural American English.** Say each phrase aloud: would a person say it? Short is good.
6. **Spanish that reads naturally in Chile:** "tú", "auto", "computador", "celular", "fútbol", "en la mañana".
   No "usted", no Spain-only words, no slang.
7. **Respelling by the rules of section 3,** one respelled word per English word, capitals on the stressed
   syllable. Use the lexicon's form when the word is there.
8. **No facts about real people or real results.** Real names may appear only as the learner's own choice.
9. **Do not assume a life:** no assumed job, partner, children or retirement. Offer them as options.

## How to work

1. Read your topic's row in spec 5.2. Decide the slots first: what would a fan or a worker in this topic want
   to say about themselves? Reuse lesson 1's slots in lessons 2 and 3, with the identical definition.
2. Write the 15 phrases as plain English before any JSON. Check them against the grammar table.
3. For each slot, write every option into every phrase that uses it, in English and in Spanish. Fix anything
   that reads wrong (gender, plural, article, *a / an*).
4. Fill in the files. Write the Spanish first as you would say it, not as a word-for-word copy.
5. Run `python3 tools/validate_content.py`, fix every error, then run it with `--render` and read every line
   of your lessons aloud, English and respelling.
6. Run `python3 tools/validate_content.py --prompt <lesson id>` and read the hand-off as if you were the tutor.

## Checklist before you hand in

- [ ] The validator prints `OK`.
- [ ] `--render` read in full: every slot option gives a correct sentence in both languages.
- [ ] Each lesson says something the learner will want to say to another person.
- [ ] Lesson 2 has a negative and an *It's*; lesson 3 has *want* or *can* and ends with two questions.
- [ ] Lessons 2 and 3 reuse at least three words from earlier lessons, and their `review` picks the phrases
      most worth remembering.
- [ ] No past tense, no third-person verb (*likes, has, wins*), anywhere, including questions and options.
- [ ] Each `fill_gap` has one right answer only, given the Spanish shown.
- [ ] The tip explains by contrast with Spanish, in everyday words, and quotes phrases of the lesson.
- [ ] The sound is one the lesson's own words show, and differs across the three lessons.
- [ ] Notes on words are true and useful (a false friend, a usage), not filler.
- [ ] A person who knows the topic would not find anything odd or wrong.

## Common mistakes

| Mistake | Example | Instead |
|---|---|---|
| Respelling copies English spelling | *like* → `like`, *watch* → `watch` | `laik`, `uach` |
| Using `c`, `h`, `w` or doubled vowels | `cat`, `have`, `wi`, `fuud` | `kat`, `jav`, `ui`, `fud` |
| Stress on the Spanish-sounding syllable | *computer* → `KOM-piu-ter` | `kom-PIU-ter` |
| Two respellings of one word | *team* as `tim` and `tiim` | the lexicon's, everywhere |
| Translating word for word | *I like soccer* → "Yo gusto fútbol" | "Me gusta el fútbol" |
| An option that breaks the Spanish | "Me gusta {like}" with "los números" | options that agree, or reword the phrase |
| An option that breaks the English | *I'm {role}* with "engineer" | put the article in the option: "an engineer" |
| A phrase true only for some | *I play every weekend.* | a slot, or a phrase true for all |
| Third-person verb slipping in | *My team plays on Sundays.* | *My favorite team is {team}.* |
| Past tense slipping in | *I watched the race.* | *I watch the races {when}.* |
| British words or spelling | *favourite, football, film* | *favorite, soccer, movie* |
| Spain-only Spanish | "coche", "ordenador", "vale" | "auto", "computador", "ya" |
| A claim about a real person | *Hamilton is the best.* | *My favorite driver is {driver}.* |
| Teaching a word twice | *I watch* in `words` of lessons 1 and 2 | list it once, reuse it freely |
| A distractor that also works | *I ___ Formula 1*: like / watch | pick words of another kind: like / my / team |
| A question harder than its answer | *How often do you usually train?* | *Do you train every week?* |
| A tip in grammar jargon | "El adjetivo antecede al sustantivo" | "Primero cómo es, después la cosa" |
| Too many topic nouns | five car parts in lesson 1 | at most a third of the new words are topic nouns; the rest are words useful everywhere |

## What the validator cannot see

It checks format, limits, word-for-word respelling shape, banned words and consistency. It cannot tell whether
the English is natural, the Spanish is right, a respelling matches the real sound, an irregular past (*won*,
*saw*) or a third-person verb slipped in, or whether the lesson is interesting. Those are yours, and the
reviewer will check them.

## Report

Say which decisions you were unsure about (an option list that may not cover real answers, a word whose
respelling you doubted, a phrase you could not make true for everyone). The reviewer would rather read a doubt
than find it.
