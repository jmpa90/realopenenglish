# The lesson generator

When a learner's interest has no topic of its own (their classes use the generic `my-interest`), the site can write
sessions 1 to 3 of a new topic for it with Claude, check them with the same validator CI uses, have them reviewed
against the authors' checklist, and publish them for every learner with that interest. The generic topic stays as it
is: the generator only ever adds.

**It is off until the owner stores an API key** (see "Turning it on and off"). Off, every route answers `{"on": false}`,
the worker does nothing and the page is exactly as before.

## How it works

1. **The page reports the interest** (`POST /api/interest`, with the `x-roe` header), one request at a time per
   learner: the learner's own words when they went to a broad topic (with that topic as `near`), the interest row
   they matched, or the free text when nothing matched ("Where an interest goes", below). It never waits for the
   answer: the first class starts at once.
2. **The API** (`backend/app.py`, `backend/interest.py`) normalises the text to a key (`me gusta la astronomía` →
   `astronomia`), rejects anything that is not a hobby or a job (names, sex, drugs, weapons, politics, English itself,
   too long), rate-limits per IP (6 an hour, the address CloudFront saw) and per guest id (4 a day; every request
   without one is counted as one and the same guest, so leaving it out skips nothing), dedupes on the key, checks the
   new topics' share of the spend cap ("Spend", below) and a daily limit of new interests (25), and queues `{"key"}` on SQS. The counters' keys are an HMAC of
   the address or guest id with the session key, never the address itself, and expire after three days.
3. **The worker** (`backend/generator/worker.py`, a Lambda fed by the queue, at most 2 at a time):
   - *screen*: a short, cheap call (effort low, no cache) decides whether the text is a hobby or a job and gives the
     topic id (`gen-<slug>`) and Spanish name. Two texts with one slug share one job.
   - *write*: Claude Opus 5.5 (adaptive thinking, effort high, streaming) writes the three sessions **one call
     each** (session 1 with the topic entry; sessions 2 and 3 each shown what the earlier ones say), so that no answer
     comes near `max_tokens` (64000) or the Lambda's 15 minutes: about 10k output tokens a call with thinking, where
     one call for the whole set needed about 18k and could run past the cap. Each session is kept as it comes (a cut
     or unreadable answer asks for the same session once more; twice in a row ends the job); an answer that holds
     more sessions than asked is kept whole. Each answer is one ```json block, described by a JSON Schema at the end of
     the system prompt. It is not sent as structured output:
     compiled, that schema is too large for the API ("The compiled grammar is too large"). An answer that does not
     parse is a repair round like a validator error; only the short screening call uses structured output. Its
     system prompt (`prompts.py`, about 41k tokens, cached for an hour) holds what sessions 1 to 3 need of the
     authors' brief (sections 3 to 11), the spec (2, 3.1 to 3.3, 4.1 to 4.5, 5.1) and the plan (1, 3); one whole
     answer that passed the validator and the review (`example_set.json`); the lexicon and every respelling in use;
     and the rules of a generated topic, which say where the validator is stricter than documents written for human
     authors (no `sound`, the openers, "I'm a big fan" but not "a fan of", the words refused before session 9, the
     24 characters of a name slot, `place` and `order_words`, names said their own way). Left out on purpose: units 4
     to 12, gates, the generic topic and hand-made example lessons ("I work", "I'm a nurse", "I sing"). The request
     names the keywords near the interest that other topics already have, and for a row, the row's own. It may
     decline.
   - *before validating*, the worker fixes what has one right answer (`checks.normalize`), and lists it in the
     next repair and the logs: a `sound` (no notice before week 5), `listen` or `reply` is left out; a lexicon
     addition of a word that already has a respelling is dropped (the existing form wins: an addition made every
     lesson of other topics with that word an error the writer never saw); a word with one binding form (the
     lexicon's, else the one every lesson uses, but never a name said its own way, "real" as rei-AL) is written in
     it. Keywords another topic or interest has are left out, as before.
   - *validate*: `tools/validate_content.py` itself (packaged, not copied) runs on a scratch copy of `content/`
     with the new topic and the generated topics already published in it (`backend/generator/checks.py`); an
     interest row a generated topic was written for counts as replaced there, as on the site (the topic has its
     keywords), unless a gate sends learners to it. **Only the lines about what the job writes count** (its lessons,
     its lexicon additions, its catalogue entry and its keywords, the topic as a whole: `checks.split_errors`); a
     line about a file it did not write (another published topic against the shared content, another topic's lesson)
     is logged, listed in the owner's email and never sent for repair: it can neither fail the job nor be fixed by
     it. Errors go back for repair, up to 3 rounds, grouped by
     lesson with the phrase they name (`phrases[4] (p5)`), with the draft in the answer's own shape; a repair may
     send only the lessons it changes (a lesson left out stays as it was). The validator's warnings about the
     topic (a respelling CMUdict disagrees with, a new word above its unit's level) go along in a repair the errors
     caused and never cause a round of their own; a set is published with the warnings that remain, and the owner's
     email lists them. The package carries a subset of CMUdict, so a word outside it is not compared.
   - *review*: a separate pass (effort medium) against the reviewer checklist. The reviewer either approves, with a
     short list of nits (exact text and its replacement, applied mechanically and validated again; if the validator
     refuses the result, every nit is dropped), or rewrites the lessons that need it, which are validated and
     reviewed again. It sees the validator's warnings. **A topic is published
     only when the validator and the reviewer both pass.** Not approved after 2 rounds, it ends as `failed-review`:
     nothing is published and the owner gets an email.
   - *publish*: lessons and lexicon go to `content/generated/<topic>/`, the topic joins
     `content/generated/catalogue.json` (a DynamoDB lease serialises writers), the job is marked ready and the
     owner gets an email.
   Only the interest text reaches Claude: nothing about the learner.
4. **The page** loads `content/generated/catalogue.json` with the catalogue (a missing file changes nothing). New
   learners whose words match a generated topic get it like any topic. What a learner who reported the interest sees on home is in "What the learner is told", below.
   **A topic's name and emoji are text** (tester sec, S-1: they come from a model fed by a stranger's words, and two
   labels inserted them as HTML): the page escapes them wherever it shows them; `mergeGenerated` skips a generated
   topic whose name has `<`, `>` or `&` or whose emoji is not one emoji (`isEmoji`); the validator refuses both in
   any topic (`check_es`, `is_emoji` in `tools/content_check/spanish.py`), so a draft with them goes to repair (the
   entry's own lines, `<topic>.name_es: …`, are the job's to answer); the screening's name falls back to the learner's
   words; and `publish` writes nothing for an entry that is not plain text.
   Home checks once a minute while open (15 times at most per visit), with `GET /api/interest?id=<id>`: the `id` the
   report answered (an HMAC of the request's key with the session key, then the key). Asked by the words alone
   (`?key=`, as the page did before 8 Dec 2026), the answer says nothing about them (`running`), so nobody learns
   what someone else typed, or that it was refused, by guessing words (tester sec, S-10); a page that kept a request
   from before ids reports it again once (the same key: its state and its id, nothing new queued). A week of a
   generated topic may still be asked by its key (`unit:<topic>:<week>`: a public topic and a number).

## Where an interest goes (5 Dec 2026)

A learner wrote "marketing digital", it matched the keyword `marketing` of the office topic, no request was sent and
nothing on the screen said where her words had gone. The rule since then: **what a learner types is always visibly
handled.**

**The match rule.** A topic of `content/catalogue.json` may list some of its keywords under `broad`: keywords that
name a field of their own which the topic only shelters (`marketing`, `contab*`, `abogad*` in the office topic; `yoga`,
`natacion`, `tenis` in the fitness topic; `mecanic*` in cars; `mineria` in trades; `psicolog*` in health). Every other
keyword is the topic itself (`oficina*`, `enfermer*`, `gasfiter*`, `futbol`).

- A text that hits a keyword that is **not** in `broad` is a *specific* match: the learner gets the topic, as before.
- A text that hits a `broad` keyword is a *broad* match: the learner gets the topic and starts with it at once,
  **and** the page asks for a topic of their own, in their own words, through `/api/interest` (`{"text": "Marketing
  digital", "near": "office"}`): the same rules, block list, rate limits, dedupe on the key, daily limit and monthly
  cap as any request. `near` is kept on the request so that the screening call does not answer "existing: office".
- The learner's own words (`finds` in `js/own.js`) are the keyword's words as written and, for a broad match, one
  more word when it is part of the name ("marketing digital", "mecánica automotriz") and "de …" once ("abogada de
  familia"); never past punctuation, a number, or a word that is not part of a name ("yoga los martes" is "Yoga").
- A broad keyword inside words that another topic has as its own is not broad: once `gen-digital-marketing` is
  published with the keyword `marketing digital`, the next learner who writes it gets that topic and nothing is asked.
- One request at a time per learner (`user.gen`); `user.asked` remembers what was asked. The order: words that went
  to a broad topic, then the interest row (with the learner's own words for it, «Historia de la guerra», so home
  says them), then words that matched nothing. A second interest waits until the first has been published and taken
  or left, or refused and read.
- **Words that matched nothing, in a sentence that matched something** (5 Dec 2026, the two learners): «las
  conspiraciones» in "me gusta la historia de la guerra, las conspiraciones y el ruso que escribe ciencia ficción"
  used to vanish. `strays` in `js/own.js` cuts the text into list items (commas, "y", "o", "también", and an article
  that does not follow a preposition, so "la guerra las conspiraciones" is two items and "la historia de la guerra"
  one). An item that matches no topic and no row is kept as `{t: '', w, b: 1}` (three at most) when it opens with
  an article or a liking ("me gusta…", "soy fan de…") or what matched nothing in its sentence is short items ("guerra
  y conspiraciones", "historia de la guerra, conspiraciones y el ruso que escribe ciencia ficción"), and never when it
  opens with a greeting, a possessive, a verb of the learner's life or a word of a pair that is not a thing ("hola",
  "mi señora", "vivo en Viña", "en blanco y negro"). It is said on the topics screen, kept, and asked for in turn, as «Mis temas» does
  with words that match nothing; when the whole text matched nothing, its items are asked for instead of the text.
- **Longer words win** (`placeText`): words that a longer keyword of the rows or the topics covers count for that
  one only, so «ciencia ficción» is the reading topic and not also the row of science, and «la segunda guerra
  mundial» is the row of history and not soccer's «mundial».

Known edge: the matcher reads every keyword, so "abogada de familia" also matches the family topic (`familia`);
the learner sees both lines and can drop the chip.

The lists are the owner's to tune: moving a keyword into or out of `broad` is the whole change (the validator checks
that each one is a keyword of its topic). A longer `broad` list means more requests, each about US$ 1 under the cap.

**Fifteen interests an adult in Chile might write, and where each goes.** The table is what `finds`, `findRows`,
`matchTopics` and `genReport` return today for each text typed alone; `tests/logic.test.js` (`WHERE`) asserts every row,
so a catalogue change that moves one fails CI until this table is updated with it.

| The learner writes | Topic at once | Match | Asked for |
|---|---|---|---|
| marketing digital | Oficina y administración | broad (`marketing`) | «Marketing digital» |
| contabilidad | Oficina y administración | broad (`contab*`) | «Contabilidad» |
| fotografía | Lo mío: la fotografía (generic) | interest row | the row `photography` |
| yoga | Deporte y ejercicio | broad (`yoga`) | «Yoga» |
| mecánica | Autos y motos | broad (`mecanic*`) | «Mecánica» |
| enfermería | Salud | specific (`enfermer*`) | nothing |
| minería | Construcción y oficios | broad (`mineria`) | «Minería» |
| gasfitería | Construcción y oficios | specific (`gasfiter*`) | nothing |
| repostería | Cocina | specific (`reposter*`) | nothing |
| psicología | Salud | broad (`psicolog*`) | «Psicología» |
| natación | Deporte y ejercicio | broad (`natacion`) | «Natación» |
| peluquería | Lo mío: la peluquería (generic) | interest row | the row `hair` |
| corretaje de propiedades | none: she picks from the list | nothing matched | her words, «Corretaje de propiedades» |
| turismo | Restaurantes, hoteles y turismo | specific (`turismo`) | nothing |
| fútbol | Fútbol | specific (`futbol`) | nothing |

## What the learner is told

- **Where it was typed** (the topics screen of the first run; «Mis temas», which now has a field "¿No está tu tema?"
  for a topic in the learner's own words): one line per thing written, "«Marketing digital» → lo vemos en 🗂️ Oficina y
  administración", for a row "«Historia de la guerra» → lo vemos en ⭐ la historia, con tres clases generales", and
  for a broad match or a row "Si podemos, además te preparamos clases propias y te avisamos". Words that match
  nothing: "«Conspiraciones» → todavía no tengo clases sobre eso. Lo anotamos y, si podemos, te las preparamos."; when
  nothing at all matched, the screen names them ("Todavía no tengo clases sobre «Guerra» y «Conspiraciones»") above
  the list to choose from. Up to eight topics are kept (it was five: a learner who wrote eleven interests lost three
  without a word). One interest takes one topic: words that a topic written for them matches («marketing digital»)
  are that topic's, not also the office topic's broad «marketing» (`placeText`; tester round 3, M6). A topic past the
  eighth is never dropped without a word: its line says, in the learner's words, that it is left for later, with
  «Sumarlo ahora» beside it.
- **Kept** in the profile (`user.own`: words, topic, broad or not) and shown under «Sobre mí → Mis temas» ("Lo que
  escribiste") and, for a broad match, on home under the next class.
- **While the topic is written** (`queued`, `running`), on home, next to the next class and never under «Más
  opciones»: "Estamos preparando tus clases de «Marketing digital». Te avisamos aquí cuando estén. Mientras tanto, lo
  vemos en 🗂️ Oficina y administración."
- **Published** (`ready`, and the topic is in the generated catalogue): a card above the next class, marked "Nuevo",
  "Tus clases de Marketing digital están listas", with *Empezar con 📣 Marketing digital* (the topic joins the
  learner's and its class starts: the next class when the topic has that session, else its first, as an extra) and
  *Seguir como antes*. A topic written for a row replaces the generic topic for the sessions it has; one written for
  a broad match replaces nothing, and the broad topic stays. Once started, the words it was written for point at it
  (`n` on the `user.own` entry): home stops saying "lo vemos en 🗂️ Oficina y administración", «Mis temas» says
  "«Marketing digital» → tus clases propias de 📣 Marketing digital", and they are never asked for again.
- **Not written**: the note says so and names the topic the learner goes on with, until they tap *Entendido*.
  `declined` and `rejected`: "Esta vez no vamos a poder preparar clases propias de «…»." with the topic they go on
  with and a button «Elegir otro tema» that opens «Mis temas» (never a refusal left alone; the same button for
  `failed-review`, written but not good enough to publish, and `withdrawn`, taken back to be corrected). `failed`:
  "Tus clases de «…» todavía no quedaron listas."; a request that did not get through (no connection, 429): "Todavía
  no pudimos pedir tus clases de «…»."; `capped`: said; each "Lo intentamos de nuevo otro día, sin que hagas nada.",
  and the page asks again by itself on a later day, at most once a day, also after *Entendido*
  (`L.genAsk`): read, it is asked again quietly (home says nothing while it is written, nor if it fails again; a
  published topic is still announced with its card), twice at most (`capped`: every day until it starts, as every new
  interest waits alike until the month has room), and the next interest waits meanwhile. Nothing
  says "falló" (5 Dec 2026: an older learner reads it as something he broke). «Mis temas» says the same news in a few
  words after the learner's line (`GEN_SHORT`), so what is tried again reads so there too ("· todavía no pudimos
  pedir tus clases propias: lo intentamos de nuevo otro día, sin que hagas nada"; tester round 3, m3).
- **The generator is off** (`{"on": false}`): nothing is promised; the learner's words and their topic are still shown.
- **A learner from before 5 Dec 2026** (`ownV` 0 in the profile): the first time they come back, their own words are
  read again from what they wrote in the first run, for the topics they still have. A broad match among them is
  shown on home and asked for then, as if written that day.

### Telling a signed-in learner by email (built, off until a domain exists)

Built as planned here, in `backend/mail/` (`docs/email.md`): a signed-in learner who switched on «Tus clases propias»
in «Sobre mí» → «Correos» and confirmed the address is remembered as waiting when they report an interest
(`mwait#…`, not on the request item), and after `worker.publish` gets "Tus clases de X están listas", BCC the owner.
While email is off (no sending domain, `/realopenenglish/mail-from` unset) nothing changes: learners are told on home
on their next visit, on any device.

## What a generated lesson may say (the owner's rule, 3 Dec 2026)

All the generator knows is that a learner named an interest. **Its lessons are about liking the topic or being
interested in it, never about a life the learner did not describe.** "I like bees", "I love honey", "My favorite part
is the honey", "I don't like the stings", "I want to learn about bees", "I want to see a hive", "I'm a big fan" and
plain facts ("Bees make honey") are fine. A phrase that states or presupposes something about the learner's life
(having, owning or keeping something, doing, making, growing, selling, using or playing it, how often, working at
it, being a beekeeper or a beginner, where they live, their family, money or skill) is refused, even with a "not yet"
option. It holds for jobs too ("I'm interested in nursing", not "I work in a hospital"). Three places enforce it:

- *the writing prompt* (`GENERATOR_RULES` in `prompts.py`) states it above the brief, the spec and the example lessons,
  and frames sessions 1 to 3 as liking, what it is like, and what the learner wants to see or learn. The writer no
  longer receives the interest row's `do` ("keep bees"), only its `thing`;
- *the reviewer* (checklist item 5) treats an assumed life as a reason to rewrite, never a nit;
- *the validator* (`check_assumed_life` in `tools/validate_content.py`, only for topics whose id starts `gen-`) reads
  every statement with every option of its slots and refuses "I have / own / keep / work / live / grow / make /
  sell / use / play / eat …" (also after don't, can, can't or a frequency word), "I'm a …" unless it is a fan or a
  lover, and "my …" unless it is "my favorite" or "my name". The check is narrower than the rule; the reviewer covers
  the rest. The hand-made topics are not held to it: learners pick those from a list that says what they are about.

## History, war, mysteries and conspiracy theories (5 Dec 2026)

An older learner who will write «guerra», «historia de la guerra» and «conspiraciones» can only be served by the
generator, so these are interests like any other, written with care:

- **The API** (`backend/interest.py`) blocks whole words where a stem caught hobbies and jobs: `arma`, `armas`,
  `bomba`, `bombas`, `robo`, `robos` instead of `arma*`, `bomba*`, `robo*`, which refused «armar maquetas», «la
  armada», «bombero» and «robótica». «guerra», «historia» and «conspiraciones» never were on the list; «las armas»,
  «fabricar bombas», «robar» still are (`backend/test_app.py`).
- **Where the words go:** «historia de la guerra», «guerra», «guerras», «la guerra mundial» match the interest row
  `history` (keywords "historia", "guerra", "guerras", "guerra mundial", "primera guerra", "segunda guerra"; since 5
  Dec 2026 «guerra» alone is there too, so a learner who writes only that starts at once with the general classes
  of history instead of a list of 26 topics, and the row is asked for); the topic written for it takes over that row
  for everyone. «conspiraciones» matches nothing: alone it is asked for as written, and in a sentence with other
  interests it is kept as a list item and asked for after them (`strays`, above).
- **The screening** accepts history with its wars (slug `war-history` for «guerra») and mysteries or conspiracy
  theories as stories people tell (slug `conspiracy-theories`), and refuses violence itself, weapons as a pastime,
  hate, a political side or a religion as such.
- **The writer** writes them about liking to learn about them (stories, eras, maps, museums, documentaries, a
  question for another fan): history without violence described, no side taken, no country, people or group blamed,
  no numbers or dates; a mystery or a conspiracy theory always as a story, never as a fact, a hidden truth or a lie,
  and no person, group, company or government named. **The worker refuses** violent words in any text of a generated
  lesson, English or Spanish (`checks.VIOLENT`: kill, died, blood, bomb, gun, weapon, muerte, sangre, arma…), as one
  more error line that a repair round fixes; **the reviewer** rewrites anything that takes a side or tells a
  conspiracy as fact (checklist item 10).
- **A refusal is never left alone:** the note on home names the topic the learner goes on with and has a button,
  «Elegir otro tema», that opens «Mis temas» right there (5 Dec 2026: «Sobre mí → Mis temas» was a way an older learner would not find by himself).

Recorded runs: `history` (the row, from «historia de la guerra») and `conspiracies` publish after five calls; a
third test screens «guerra» as `war-history`.

## Past session 3: a week at a time, one week ahead (5 Dec 2026)

A generated topic used to stop at session 3; its learners then had `daily-life` for every topic class of weeks 3 to
12. The plan's decision 5 (`docs/course-plan.md`, 4.2 and 4.5): the generator writes **only the topic strand** of a
generated topic (sessions 13 + 4(N−3) and 15 + 4(N−3) of week N: 13 and 15, 17 and 19, … 49 and 51), **one week at
a time, one week ahead of its furthest learner, at most US$ 2 a week.** The life strand (14, 16, …) stays with
`family` or `daily-life`, as for every learner.

- **The page** (`L.genUnitsWanted` in `js/logic.js`, `genUnits` in `js/app/generated.js`): from week 2, for each of
  the learner's generated topics that lacks a week up to the one after theirs, it sends `POST /api/interest`
  `{"topic": "gen-history", "unit": 4, "gid": …}` (the week after theirs), once a day, and at once when a later week
  is wanted; while it is written, home asks `GET /api/interest?key=unit:gen-history:3` with the others, and when it
  is ready it reads `content/generated/catalogue.json` again (`mergeGenerated` now keeps the topic-strand lessons of
  weeks 3 to 12 and adds what was published since). `user.gu[topic]` keeps the week asked, its state, its key and the
  day. Until the week is published the learner takes those classes in `daily-life` (the plan's fallback, as before),
  and home says: **"Estamos preparando tu próxima semana de «Historia». Mientras tanto, sigues con tu día a día."**
  while it is queued or written, or "Tu próxima semana de «Historia» todavía no está lista. Mientras tanto, sigues con
  tu día a día." on a day the learner needs it and it is not being written (asked again the next day).
- **The API** (`_report_unit` in `backend/app.py`): a generated topic id and a week from 3 to 12, the topic in the
  generated catalogue; the **lowest week the topic lacks** up to that one is the one queued (`{"unit", "topic"}`),
  deduped on `unit:<topic>:<week>`; a week already published answers `ready`. The same limits as an interest: per IP
  and per guest, and the month's cap (`capped`). A stalled week is queued again after an hour. **One new week of a
  topic a day** (`LIMIT_WEEKS_PER_TOPIC_DAY`), and ten a day for every topic together (`LIMIT_WEEKS_PER_DAY`): past
  them the answer is `busy` and the page asks again the next day. A week a learner needs is the lowest one missing,
  so this is as fast as anyone can need it (a week is six classes), and nobody can walk a topic to week 12 in an
  afternoon with `{"unit": 12}` and spend the month's cap on it (tester sec, S-2). A week that failed or waited at
  the cap starts again outside these limits: its two tries and its budget bound it.
- **The worker** (`backend/generator/units.py`, mixed into `Worker`): one job per week, `gen#<topic>#u<N>`, with the
  phases of a topic's job: write (one call per session; the second sees the first) → validate → (repair →
  validate)×3 at most → review ×2 at most (nits as for a topic) → publish. It is validated **with the whole topic**
  (sessions 1 to 3 and every earlier week, as the validator counts what the learner has: these lessons and
  `daily-life` 4 to 12); lines about lessons already published are not the week's to answer (they are logged), nor
  warnings about the topic's own respellings. Before validating, `checks.normalize` binds the topic's earlier lexicon
  forms, a slot asked before is copied from the lesson that first asked it (the learner's answer stays valid), and
  `sound` is left out (and `listen` before week 5). Published: the two lessons, the topic's merged `lexicon.json`,
  the week's sessions added to the topic's `lessons` in the catalogue, and the owner's email ("semana N de X", with
  the cost).
- **Its prompt** (`prompts.unit_system_prefix`, about 47k tokens, cached for an hour, apart from the topic's): the
  brief (sections 3 to 11 and 14, the rows of weeks 4 to 12), the spec and the plan as for a topic, plus the plan's
  rules for the generator (4.2); two hand-made unit lessons as examples of the format only (`daily-life-17`, `-21`);
  the lexicon and respellings; the rules of a generated topic, then those of a week (what of sessions 1 to 3 does not
  apply: `reply`, `optional` and `skip` allowed, `listen` from week 5, the grammar of the week's sessions, no keywords,
  no decline; liking only, the past and the future only about the class itself, no numbers, dates or people of the
  real world, a person only one the learner names in an optional slot); the checklist and the schema. Each request
  shows the topic so far: its slots (with the lesson that asked each), every phrase said (not to be repeated), the
  words the learner has, and the topic's lexicon.
- **Budget:** a week costs at most US$ 2 in all, its tries together (`UNIT_BUDGET_USD`; a job stops before a call
  with less than US$ 0.30 of it left). A week that failed starts again when a learner asks an hour or more later, at
  most twice in all and only with US$ 1 or more of its budget left; otherwise its learners keep `daily-life` for
  that week, at no further cost. At the month's cap a week waits as `capped` and starts again when asked.
- **When the topic changes:** written again under new rules, its catalogue entry goes back to sessions 1 to 3 and
  its weeks are written again as learners reach them; withdrawn, its weeks' files go with it.
- **Expected cost** (recorded run `history-u3`, estimated as above with 6k thinking tokens for a session written and
  8k for a week repaired): the first call writes the 47k-token prompt to the cache (≈ US$ 0.38) and session 13 (≈
  US$ 0.17); session 15 ≈ US$ 0.2; a review ≈ US$ 0.1; a repair ≈ US$ 0.2. **A week that passes at once: 3 calls,
  about US$ 0.85; with one repair: 4 calls, about US$ 1.05.** A generated topic over weeks 3 to 12 (ten weeks):
  about US$ 9–11, spread over ten weeks of one learner's progress; weeks of several topics asked within the same hour
  share the cached prompt.

Recorded runs: `history-u3` (week 3 of the history topic: two writes, a repair of session 13 only, a review with one
nit); `marketing-u3` and `marketing-u4` (weeks 3 and 4 of the topic the live run published, beside the live
catalogue's two foreign lines: three and four calls, about US$ 0.83 and 1.06; week 4 with its replies and numbers);
and `test_units.py` (which week starts, retries, the budget, a withdrawn topic).

## Rule versions and regenerating a topic

Each job records the rules it was written under (`version`; `GEN_VERSION` in `backend/interest.py`, shared by the
API and the worker; 1 = the first rules, 2 = the rule above). Published topics are never rewritten on their own: a
topic written under an older version is written again only when its id is in `REGENERATE` (each one is a paid
generation the owner approved) **and** a learner reports its interest. Then the API queues the request again with
`regen`, and the worker restarts that topic's job from the beginning with the same interest, without the screening
call. The old lessons stay on the site until the new set passes the validator and the reviewer and replaces them;
if the new set is not published (failed, not approved, declined), the old topic is withdrawn and learners get the
generic topic. A topic already written under the current version is never written again. Today `REGENERATE` holds
only `gen-beekeeping`; to approve another, add its id and push, then report its interest once.

Every published topic also gets `content/generated/<topic>/meta.json` (rules version, publish date, the estimated
cost of the set, calls, repairs and reviews), so the cost can be checked from the site.

States of a request: `queued`, `running`, `ready`, `declined`, `failed`, `failed-review`, `capped`, `withdrawn`. A request or job
stuck for an hour is queued again the next time a learner asks about it. A request or topic that `failed` (a call
the API rejected, a draft still invalid after the repairs) starts again from the beginning when a learner reports
the interest an hour or more later; `declined` (not a hobby or job, or refused) stays declined. Error messages from
the API are stored whole (up to 1500 characters, with anything shaped like a key removed).

## Spend

- The worker estimates the cost of every response from its `usage` (per iteration, when the server-side fallback
  served part of it) and adds it to `spend#YYYY-MM` in DynamoDB.
- **The month's cap is US$ 50** (`MONTHLY_CAP_USD`, in the worker and the API; the owner raised it from US$ 20 on
  5 Dec 2026). No call starts unless its worst case (US$ 1.5) fits under the cap. At the cap jobs stop as `capped`
  and learners keep the generic topic. The count restarts on the 1st (UTC).
- **New topics have the first US$ 35 of it; the next weeks of the topics learners already have keep the whole cap**
  (the coordinator's decision of 8 Dec 2026, on tester sec S-2: a stranger rotating guest ids could use the day's 25
  new-topic slots, about US$ 30 a day, and reach the cap in two days, while a learner's next week waited). No new
  interest starts once the month has less than US$ 15 left (`NEW_TOPIC_RESERVE_USD`, in the worker and the API): a
  request queued before that waits as `capped` before its screening, and a topic screened before it waits before its
  first call; a topic already begun goes on, bounded by its budget and the cap. A week starts while the month has
  US$ 2 left (`START_MARGIN_USD`). That keeps US$ 13 for weeks once new topics stop: at least six weeks at their US$ 2
  budget, about thirteen at the US$ 0.85–1.05 of the recorded runs, a month of weeks for three learners' topics. The
  learner of a held topic sees what the cap says ("Este mes ya escribimos todas las clases nuevas que podíamos…
  Lo intentamos de nuevo más adelante, sin que hagas nada."): the page asks again by itself every day, also after
  *Entendido* (every new interest waits alike), and once the month has room the request starts again and its topic
  goes on where it stopped (`_retryable` in `backend/app.py`, `screen` in the worker).
- One topic may cost at most US$ 8 (`TOPIC_BUDGET_USD`); one week past session 3, at most US$ 2 with its tries
  together (`UNIT_BUDGET_USD`, "Past session 3").
- Expected calls and cost per topic (Opus 5.5: US$ 4 in, 20 out, 0.20 cache read per million tokens; a 1-hour cache
  write is twice the input price), as the recorded runs estimate them (`test_recorded.py`: text at 3.2 characters a
  token, thinking assumed at 6k tokens for one session written, 12k for a repair, 4k for a review): the screening
  ≈ US$ 0.01; the three session calls write the 44k-token prompt to the cache once (≈ US$ 0.35) and produce about
  9–10k output tokens each with thinking (≈ US$ 0.19 each, plus the earlier sessions read as input); a review ≈ US$
  0.11; a repair or a partial rewrite ≈ US$ 0.15–0.40. **A set that passes at once: 5 calls, about US$ 1.0; with one
  repair or a second review: 6 calls, about US$ 1.1–1.4; US$ 3.5 in a bad case** (three repairs and a rewrite).
  Writing per session costs about US$ 0.2 more than one call for the whole set and keeps every answer far from the
  64k cap. About 35 to 50 new topics a month under the cap, fewer as weeks past session 3 are written (about US$
  0.85 to 1.05 a week). The owner's email shows the real figure for each topic.

## Turning it on and off (the owner, from a phone)

**On:**
1. Open console.anthropic.com and sign in. Go to *Settings → API keys → Create key*, name it `ya-entendi`, and copy
   it. (Also worth setting: *Settings → Limits*, a monthly spend limit of US$ 50 as a second guard.)
2. Open the AWS console, region **US East (Ohio) us-east-2**. Search **Parameter Store** (Systems Manager →
   Parameter Store). Open `/realopenenglish/anthropic-api-key` → *Edit*. In *Value* paste the key (leave the type
   *SecureString*) → *Save changes*.
3. It is on within 5 minutes. Nothing else to deploy.
4. Only if the key is not scoped to a workspace (the API then answers 400 asking for the `anthropic-workspace-id`
   header, and the owner gets an email saying so): copy the workspace ID (`wrkspc_…`, Claude Console → Settings →
   Workspaces) into the String parameter `/realopenenglish/anthropic-workspace-id`. The worker sends it as the
   `anthropic-workspace-id` header through the SDK's default headers; `unset` or no parameter sends nothing.

**Off:** the same parameter → *Edit* → value `unset` → *Save changes*. Within 5 minutes nothing new starts; topics
already published stay. Deleting the parameter also turns it off. A rejected or revoked key sends the owner one
email (at most every 6 hours) and jobs wait.

## Withdrawing a topic

Every "new topic" email carries a link (valid 90 days) to a page with a *Retirar este tema* button, and an
`aws sqs send-message` command for later. Withdrawing removes the topic from the generated catalogue and deletes its
files; learners who had it go on with the generic topic.

## Notifications

SNS topic `realopenenglish-generated`, with the owner's address subscribed by email (the subscription must be
confirmed once from the email AWS sends). It receives every new topic and the key alerts. The address lives only in
the subscription; if it must become configurable, keep it in SSM `/realopenenglish/owner-email`, never in the
repository.

**Standing rule: every notification reaches the owner's inbox.** While email is on (`docs/email.md`) these emails
go through SES with an HTML part and the same text; off, or if SES fails, through SNS as here. Learner emails that
answer one learner's action (confirmation, "clases listas") BCC the owner; the weekly and monthly sends give the
owner one copy per run (sample data) and a summary instead of one BCC per learner.

## Where things are

| What | Where |
|---|---|
| API routes | `backend/app.py` (`/api/interest`, `/api/admin/withdraw`), `backend/interest.py` |
| Worker | `backend/generator/` (`worker.py`, `units.py` for weeks past session 3, `llm.py`, `prompts.py`, `checks.py`, `awsio.py`) |
| SDK pin | `backend/generator/requirements.txt` (anthropic 2.16.0, hashes, Lambda python3.13 x86_64) |
| Package | `tools/build_worker.py` (CI deploys it on every push) |
| Tests | `backend/generator/test_worker.py` (Claude mocked; `example_set.json` is a valid answer, rewritten by hand under rules version 2, and the prompt's example); `backend/generator/test_recorded.py` (whole runs replayed from `fixtures/recorded/`, below); `backend/generator/test_units.py` (weeks past session 3) |
| Rules version | `backend/interest.py` (`GEN_VERSION`, `REGENERATE`, `stale`) |
| Infra | `infra/site.yaml`: `GeneratorQueue` (+ dead letters), `WorkerFunction`, `WorkerEvents`, `GeneratorTopic` |
| Page | `js/own.js` (`finds`, `findRows`, `genWants`, `genNext`, `ownFromAbout`), `js/logic.js` (`mergeGenerated`, `genFirst`, `genUnitsWanted`), `js/app/generated.js` (`genReport`, `genCheck`, `genSays`, `ownList`, `genUnits`, `unitHome`), `js/app/setup.js` and `profile.js` (where it is typed) |
| Broad keywords | `content/catalogue.json` (`broad`), checked by `tools/content_check/catalogue.py` |
| Browser walk | `tests/live/sections/25-own-words.js` (answers written in the test; the generator is never reached) |
| The one real request | `tests/live/interest_once.js` (`ONCE=marketing-digital` or `ONCE=war-history`, `DRY=1` to send nothing; run by hand, once, after a deploy; see its header). Its context blocks the service worker: while sw.js controls the page, the page's requests go around Playwright's routes, so the guard that stops a second report never saw them (found 5 Dec 2026, when a dry run sent a real «historia de la guerra» request); it now checks that it sees the page's requests before anything is typed |

What only a real key can verify: that the prompts give lessons that pass the validator without many repairs, the
real token counts and cost, refusals and fallbacks as the API sends them, and the end-to-end path from a learner's
report to the email.

**The one live run (5 Dec 2026, «marketing digital», site at fd19560).** A fresh iPhone 13 (WebKit) context typed
"marketing digital" on the published site. The topics screen said «Marketing digital» → lo vemos en 🗂️ Oficina y
administración; one `POST /api/interest` (`{"text": "Marketing digital", "near": "office"}`) was answered `queued`;
home showed "Estamos preparando tus clases de «Marketing digital»…" next to the office class. The screening passed
(the status carries `name_es: "Marketing digital"`), but the job ended `failed` within 40 minutes and nothing was
published; home then says "Algo falló…" with the office topic. The reason and the cost are on `gen#…` in DynamoDB and
in the worker's logs (not read: no AWS access from that session); the cost is at most `TOPIC_BUDGET_USD` (8). The
request starts again when a learner reports it more than an hour later (`RETRY_AFTER`), which costs again.

**What really failed (the worker's logs and the job, read by the coordinator, 5 Dec 2026).** Every generation
since gen-beekeeping was published failed the same way: the published gen-beekeeping, written for the interest row
`beekeeping`, has that row's keywords, and the worker validated every new topic with the generated topics and the
whole interest table, so each round had two lines no answer could fix: "content/interests.json: beekeeping: keyword
'apicultura' is already in topic gen-beekeeping" and the same for 'colmena*'. The writes passed; three repairs
later the job ended `failed`. It killed «noticias» (gen-news, US$ 1.63), «moda» (gen-fashion, 1.38), «ciencia»
(gen-science, 1.97) and the second «marketing digital» run (gen-digital-marketing, 6 calls, US$ 1.29, at
32b99c8). Fixed: the row counts as replaced, and only the job's own lines count (*validate*, above). Recorded runs
`marketing-live` (the live catalogue, publishes in 5 calls) and `marketing-live-norow` (the two lines exactly as
logged, kept apart and emailed). Those requests start again by the normal path: the page reports a failed interest
again on a later day, and the API re-queues it once an hour has passed (`RETRY_AFTER`).

**Why it failed (diagnosed offline, without the API or AWS, 5 Dec 2026; the offline replay could not see the
catalogue above, so these were real faults but not the one that failed the live runs).** The worker was run locally with only
the network call replaced: the answers were written to the prompts it really sends, playing the model, for
«marketing digital», «yoga» and «fotografía» (the row `photography`). Since gen-beekeeping, the validator had
learnt the visual «Fíjate», CEFR-J, CMUdict, `{he}`, pronunciation by level and rules version 2, and the prompt
had not kept up. What broke a run, worst first:

1. *Repairs that could not converge.* A lexicon addition of a word that already had a respelling ("hour" as "aur";
   seven lessons of other topics say "AU-er") turned those seven lessons into errors, reported on files the writer
   never saw, with "fix every problem; change nothing else". The writer fixed what it could see and sent the same
   set again: after three repairs, `failed: still invalid after 3 repairs` (four long calls, about 40 minutes): the
   live run's end. The stored reason kept only 200 characters of the errors.
2. *A prompt that contradicted the validator.* Its schema required a `sound` in every lesson (none is shown before
   week 5, and the brief said "never in weeks 1 to 4"); it called "I'm a big fan." right, while "I'm a big fan of
   yoga." is refused; it proposed facts like "Bees make honey." (a noun opener is refused); it never said that
   "paid ads" or "sponsored posts" count as past tenses, that a name slot counts as 24 characters ("My favorite
   photographer is {who}." is too long), which keywords other topics have, or that a `place` needs two other
   pieces. It also carried the brief's units 4 to 12 (replies, "listen"), the spec's section 5.2 and six hand-made
   lessons that say "I work", "I'm a nurse" and "I sing".
3. *A repair round trip that lost data.* The draft went back with its lexicon as an object while the answer had to
   be a list: a writer that copied it lost every lexicon addition without a word. A row topic was never told it
   replaced its row (`row_info` was never set). Any two cut answers in the life of a job failed it.

The fixes are in the list of "How it works" above. The validator is unchanged. Since then the sessions are
written one call each, so a long thinking pass no longer puts the whole set at risk of `max_tokens`. Only a real run
can tell the real thinking length and cost, and whether the reviewer rewrites more often than these runs assume.

## Recorded runs

`backend/generator/fixtures/recorded/<case>/` holds whole runs: `case.json` (the request and what must happen:
the state, the effort of each call, the repairs, reviews and validator rounds, a cost bound, the published
lexicon) and one file per call, `NN-<kind>.txt`, the model's answer as written to the real prompt. The test
replays them through the real worker, prompts, parser, validator, repairs and review; only the SDK client is a
stand-in. A call with no answer left fails the test and prints the request it needed: a change to a prompt or a
rule that changes what the worker asks shows up there, before a real run pays for it. `marketing`, `yoga` and
`photography` were written to the prompt as it is now, one session per call (`photography` with a partial rewrite
by the reviewer and a second review); `photography-before` and `yoga-before` are answers written to the old prompt
(the whole set in one answer, which the worker still takes), which used to end as the live run did and now
publish after one repair. To add a case, write `01-screen.txt` and the answers in
turn, reading the request the test prints for each missing one; never call the API for it.
