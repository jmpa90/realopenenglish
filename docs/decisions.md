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

## Learner walk, 3 Dec 2026 (night), decided by the coordinator and the fixer under the same mandate

Two simulated learners walked the live site; `docs/learner-walk-fixes.md` has every item.

- **First run is three screens:** name, "cuéntame qué te gusta" (or the list), the topics; then the first class starts at once. At most four screens before the first English phrase.
- **Everything else is asked where it is first needed:** the sound when the first phrase plays; the microphone when the learner first chooses it; "¿solo o sola?" right before the first screen that needs it (the home card is gone); each "cuéntame de ti" question right before the first phrase that uses its answer; the animal, the starting point and tomorrow's hour after the first class.
- **A learner who was not asked their starting point gets the gentlest start** (three phrases, no "inténtalo primero").
- **What the learner wrote is read and confirmed in one tap** ("Tu gata se llama Luna, ¿cierto?"): a pet they say they have, its name, a team or other proper name among the options, what they say they like. Only plain statements; "No, quiero cambiarlo" brings the questions back. "una gata" is "ella" and "un gato" is "él" without asking.
- **The phone's back button means "the screen before"** and never leaves the site mid-flow; first-run answers and the place in a class are kept on the phone at every step, and a reload resumes.
- **The spoken class is explained before any button:** what ChatGPT is, that it is another company's application and needs an account there, that a free account may limit voice and we could not confirm it. "Hoy prefiero seguir solo aquí" has the same weight and ends the matter for that class.
- **The way back from the tutor is two taps;** bringing the tutor's summary is the optional second way.
- **Nobody grades the learner, so nothing is a count:** no "2 de 3 frases", no "Entendiste 12 de 12", on the page, in the intro animation or in what the tutor is told. The page says which phrases come back in the next review.
- **The tutor's note is called "resumen"** ("RESUMEN DE CLASE"); the old name is still read.
- **Hand-off text:** meanings, the learner's own words, facts, tone and the class shape; limit 2,900 characters (`docs/content-spec.md`, section 6).
- **The class keeps the length the learner chose:** asking for the two extra phrases twice no longer switches them to five; it only offers "Sí" first.
- **The last screens of a class show one thing at a time,** each with a way on.
- **Pets gate, middle answer:** not split into "alive" and "from before" (it would need a third wording of twelve lessons). Its label now reads "No es mío, o ya no está conmigo, pero hay un animal que quiero mucho", which is true for both, as the variant's phrases are.
- **"Tú" or "usted"** is a setting under "Sobre mí" for the tutor only; the page itself stays in "tú".
- **The intro animation plays once, at 0.6 of its drawn speed,** and the landing's button is above it.

## Final check, 3 Dec 2026, decided by the fixer under the same mandate

An independent check of the live site found no blockers and six things that hurt; `docs/learner-walk-fixes.md` has each one.

- **An animal that died is never read back as one the learner has.** "mi gato se murió", "tenía un perro", "mi gata se llamaba Luna", "falleció" next to an animal: the page says what it understood ("entendí que tu animal ya no está contigo. Lo siento mucho.") and offers classes about the animals they like. "No es así" brings the topic's question. An animal they have today is still read ("tenía un perro, ahora tengo una gata"), and a person who died is not taken for the animal.
- **The pets gate has four answers** (this replaces "not split" above): "Sí"; "No es mío, pero hay un animal que quiero mucho" (the variant, now only for a living animal); "Tuve uno, y ya no está conmigo"; "No". The last two go to the generic topic with cats, dogs or all animals. A third wording of twelve lessons was not written: routing is the only way every line stays true for someone whose animal died.
- **The generic topic speaks of liking and following only.** Its three lessons no longer use `{do}`: liking beekeeping is not keeping bees. They say what the learner likes, how they follow it (they choose: videos, reading, talking, learning), how much, how often they think about it, that it does not bore them, how long they can talk about it. `do` stays in the interest table, unused.
- **Spanish and English say the same.** The rows `cats`, `dogs` and `animals` are "los gatos", "los perros", "los animales"; the page writes "gustan" and "encantan" before "los" or "las" ("Me gustan los gatos" for "I like cats"). The variant's "I love a cat a lot" is now "My favorite animal is a cat." and "I love {petname} a lot."
- **A three-phrase class promises three phrases.** Its opening screen lists them in Spanish ("…" where an answer is not given yet), or says "tres frases nuevas" when they would not read well that way; the five-phrase goal is shown only to a five-phrase learner.
- **A phone that cannot read aloud:** the listening part of a checkpoint shows the phrase in English, without the Spanish, and says so; with a voice, "¿No suena? Ver la frase escrita" does the same on request. "Mi avance" says what the learner already understands and recalls without a number.
- **Neutral Spanish for two animal names:** "Gato naranja", "Perro mestizo"; "el botón naranja".
