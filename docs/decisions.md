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
