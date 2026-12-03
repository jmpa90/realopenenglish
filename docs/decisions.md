# Owner decisions

Short log of what the owner has decided, newest last. Anything not here is still open.

- **3 Dec 2026 — Working name: "Ya Entendí", domain `yaentendi.cl`.** Option 1 for now, not final; nothing is
  registered yet. He wants `.cl` so people know it is a Chilean site. No Chilean slang or idioms in the copy:
  natural, neutral Spanish that reads well in Chile. The repository keeps its name; the placeholder "Tu Inglés"
  is to be replaced by the working name.
- **3 Dec 2026 (night) — Name is "Ya Entendí", yaentendi.cl.** The site stays on its CloudFront address for now;
  no domain is bought or attached yet.
- **3 Dec 2026 (night) — Overnight mandate.** The owner went to sleep and delegated every open question to the
  coordinator: decide, keep agents working through the night, and have the final version 2 live when he wakes.
  Still not allowed without him: spending money, buying domains, anything outside this project's AWS stack,
  touching the game, sending learner recordings off the phone.

## Integration pass, 3 Dec 2026 (night), decided by the integrator under that mandate

- **Gendered Spanish (coordinator's rule, replacing "reword everything").** The first run asks once "¿Cómo prefieres que te hablemos?" (ella / él / prefiero no decir); profiles without an answer are asked once on the home screen; it is changed under "Sobre mí".
- **Marker for the referent:** `[cansado/a]` in square brackets is the learner; a bare `divertido/a` is the lesson's named person or pet (`{pron}`), or the thing of the new `agree` field. The validator refuses any other slash form.
- **"Prefiero no decir" and "not asked yet" write both words in full** ("cansado o cansada"), never the slash.
- **Authors' wording was restored** wherever a first neutral rewording had been tried; only the brackets were added. Third parties of unknown gender were reworded: "Mi artista número uno", "Mi futbolista número uno", "con un amigo o una amiga", "mi mejor amigo o amiga".
- **`agree` (new lesson field):** `cars-2` adjectives follow the car or motorcycle the learner chose ("Es rápida").
- **`review` in a lesson names core phrases only** (validator rule); 15 entries that named `p4`/`p5` were repointed to the first free core phrase of the same lesson.
- **A question is asked in the part that teaches its answer:** `q3` reaches a three-phrase learner when a core phrase answers it. Page and spec changed; no content changed.
- **A note where nothing was reached** sends the class title alone and reads "No alcanzaron a ver las frases esta vez." on the page.
- **"Adelantar" is removed.** The position never skips; when a session is missing the page offers the same session in another topic.
- **Lexicon clashes between batches:** "worried" is `UER-id` (B and D against C), "grandkids" is `GRAND-kids` (D and E against C).
- **"live":** `liv` after its subject or helper, `laiv` elsewhere; either when the word stands alone.
- **Validator allowances:** more "-ed" adjectives (stressed, crowded, self-employed…), "a saw" as a noun, an all-capitals lexicon entry (IT), an English question quoted in «» inside a Spanish text.
- **Interest table:** the ten rows that broke a phrase and seven stiff ones were fixed; rows no longer carry "my"/"mi" (they read wrong in a question); the seven drink rows were left, as the report advises.
- **Intro animation:** it takes the place of the sample phrase card on the landing, full width of the phone, fetched after the page is up; if it fails the sample card returns. Its three smallest text sizes went from 10.5–11 px to 11.5 px.
- **CI runs the validator with `--complete`** for every topic: all 26 are written.

## Review pass, 3 Dec 2026 (night), decided by the fixer under the same mandate

- **Reviewers' lists:** every "must" and "should" of the three reviews was applied or was already resolved; `docs/review-applied.md` has the counts and each item.
- **A slash form the integrator had already bracketed stays as the author wrote it** ("[solo/a]", "[ocupado/a]"); the reviewers' gender-free rewordings ("sin compañía", "con mucho trabajo") were not applied on top.
- **D1/G1, gendered role nouns:** the learner-gender answer resolves them; every such option is in brackets, and "Prefiero no decir" writes both words, keeping forms side by side together ("profesor universitario o profesora universitaria").
- **Lexicon:** *He's* is `jiis`, *She's* `shiis` (*His* stays `jis`); *year* is `yir`, the one exception to "y is written i".
- **Pets asks "¿Tienes mascota?" before its first lesson** (owner's decision). "Sí": the topic as written. "No, pero hay un animal que quiero mucho (de un familiar, de un vecino o de antes)": a variant wording of every pets lesson, with nothing about owning, feeding daily, the vet or adopting. "No": the learner chooses cats, dogs or all animals and goes to the generic topic with that interest; pets leaves their topics.
- **Gate and variants are format, not page code:** `gate` on the catalogue topic, `variants` in the lesson, and the validator checks each variant as a whole lesson and topic (spec 4.6).
- **Two options may share their English** ("a cat": "un gato", "una gata") when one carries a key `k`, which is what the profile stores.
- **Nobody is made to claim a wish or a liking:** "I {want} to adopt another pet" (want / don't want), "I'm going to play with {petname}" in place of adopting one day, "My neighborhood is {placeq}" (with "noisy") in place of "I like where I live because…".
- **Three interest rows were added for the pets gate:** `cats`, `dogs`, `animals` ("I like cats", "I see cats on weekends").
- **The seven drink rows:** no lesson uses a bare "more" (the option is "more often"), so the word order problem cannot appear; the frame in the spec and in `interests.json` now says "more often". `beer` and `cheese` say "drink craft beer" and "eat cheese": most people who like them do not make them. The other five were read in every frame and left.
- **Where a reviewer's text broke a validator limit, the wording was adapted and the limit kept:** `formula1-4` q2 "What do you really like about it?", `pets-7` q1 "How many of you are at home?", `pets-11` p4 without "tomorrow", `my-interest-1` p5 "I love {thing} very much.", `formula1-2` hunt gloss, "a special-ed teacher".
- **Validator:** in a `{pron}` lesson a bare both-genders form is refused in every phrase and question that is not about the person (not only in sentences that open with "I"); "special-ed" is allowed as an adjective.
- **`tests/e2e.js` was deleted;** `tests/live_check.js` is the browser test, for the local server and for the published site.
- **Known limit, for the owner:** the middle gate answer puts an animal "de antes" together with a living one; sessions 5 and 7 of the variant speak of the animal in the present. Splitting that answer in two would fix it.

## Avatars, 4 Dec 2026, decided by the integrator under the same mandate

- **Items are keepsakes only:** eight moments, the two checkpoints and the first class with the tutor leave one item each; a plain lesson, a count of days or a topic leaves nothing. The prize-like items of the set (medal, trophy, crown, graduation cap, party hat, confetti) are not used. `docs/avatars.md` has the table.
- **All nine animals are offered from the start;** the manifest's rules that held four of them back are not applied, since nothing is ever shown locked.
- **The animal has no name and is called "tu animal",** so it is not confused with the learner's pet and needs no gendered word.
- **The design proposal is published for the owner at `/preview/design/`,** unlinked and `noindex`, without screenshots.
