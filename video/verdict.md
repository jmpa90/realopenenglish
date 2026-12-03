# Intro video: verdict on the three storyboards

Jury reading of `storyboards/a` ("¡Ya entendí!", feeling first), `storyboards/b` ("Tu primera clase, paso a paso",
how it works) and `storyboards/c` ("Un recuerdo a la vez", one learner over weeks). Everything was read in full,
including the self-critiques, and every contact sheet and key frame was looked at. The result is a merge:
`storyboard-final.md`.

## Scores

1 = fails, 3 = adequate, 5 = excellent. The first eight criteria are the brief's; the ninth is the product's own
test (`docs/north-star.md`), weighted as one criterion like the rest.

| Criterion | A | B | C |
|---|---|---|---|
| 1. Understood in 5 s: what it is and that it is for me | 3 | 2 | 5 |
| 2. Real flow shown honestly, incl. the hand-off and the learner's own account | 3 | 4 | 3 |
| 3. Serves an older viewer who may not know ChatGPT | 2 | 4 | 3 |
| 4. Serves a sceptical young adult let down by an academy | 3 | 2 | 3 |
| 5. Respects the owner's request to show how it works | 3 | 5 | 3 |
| 6. Holds attention (where it drops) | 3 | 2 | 3 |
| 7. Buildable with code at small size | 3 | 4 | 4 |
| 8. Ages well when the page and product change | 2 | 3 | 2 |
| 9. Carries the north star (the moment of understanding without trying) | 5 | 2 | 4 |
| **Total (of 45)** | **27** | **28** | **30** |

No proposal is good enough alone: the totals are close and each one fails a different criterion badly. The final
storyboard takes C's opening (criterion 1), B's spine and hand-off (2, 3, 5) and A's ending (9).

Gaps common to all three: **none says plainly that the learner needs a ChatGPT account** (the brief requires it;
"en tu propio ChatGPT" implies it at best), none glosses what ChatGPT is for someone who has never heard of it, and
all three hard-code a palette that matches none of the three candidate directions on `design/system`.

## A: "¡Ya entendí!" (32 s, 7 shots, 9 beats)

**The idea.** English drawn as grey squiggles from a TV in the next room; the viewer learns "I like" in the class
shot and catches it in the noise at second 27. It is the only proposal that lets the viewer feel the product's goal,
and it is literally the owner's kitchen story.

**Frames that work.**
- *04-class:* "Me gusta" and "I like" in the same colour, the reading guide under the phrase, three verbs as three
  buttons. The clearest phrase card of the three.
- *05a-tutor:* the site shrinks to a chip at the top and an arrow drops into a separate "Tu profe · en tu ChatGPT"
  box. Leaving the site is visible without words.
- *07a/07b:* the squiggle snapping into "I like", then "¡Ya entendí!" in large type. The emotional peak of all three
  proposals; taken into the final.

**Frames that do not.**
- *01 → 02 "rewind":* the bulb and bandana pop off and the word blurs back at second 3, exactly when a first-time
  viewer is still working out what they are looking at. It reads as a glitch.
- *01 poster:* promises the moment ("Un día entiendes inglés sin darte cuenta") but says what the product is only in
  a 12 px line. Plus a sceptic hears every miracle course in that sentence.
- *02 "Hoy el inglés te suena así":* depends on reading squiggles as speech. A's own riskiest point; squiggles are a
  comics convention the older viewer may not share.
- *The noise strip* above the product shots: 20 px tall on a phone, with one word changing. Nobody will notice it.
- *05b note:* "Frases bien: 4 de 5" floats up with no hint of how it travels (it is copied and pasted), and "4 de 5"
  reads as a grade.
- *06 log:* a three-colour dot grid with a legend, a counter and two milestone pills in 4.5 s. Too dense; the legend
  is 14 px.

**For the older viewer:** a sticker dog in a kitchen is the first picture; card text is 14 to 19 px. **For the
sceptic:** "two words in 24 days" and an owl-app look. **Hand-off:** shown as separate, named, but no account and no
real button. **Attention** drops at the rewind (3 s) and in the log (22 s). **Build:** needs new kitchen art and
reaction poses. **Ageing:** the coral palette and placeholder labels ("Seguir con mi profe", "Nota guardada").

## B: "Tu primera clase, paso a paso" (36 s, 7 shots, 11 beats)

**The idea.** The first session as five numbered steps with a rail that is always on screen; opens and closes on the
same list. It answers the owner's words most literally.

**Frames that work.**
- *2a and 2b:* the phrase card at its most legible: large English, a yellow "Así suena" box, Lento with moving bars,
  then the microphone. Readable at arm's length.
- *3a:* the best hand-off frame of the three: the page's real button label "Abrir mi clase en ChatGPT", a tap ring,
  and the dark panel already peeking in at the right edge. Taken into the final almost as is.
- *3d:* the note going back with "copias y pegas" written on the arrow. Honest about the manual step; kept.
- *4:* the log in two taps (Video, Algo) with gaps in the week. Kept, with B's "Mucho" instead of "harto".
- *The rail and the reading rate* (≤ 12 characters per second): the best accessibility thinking of the three. Kept.

**Frames that do not.**
- *0 poster:* "Tu primera clase, paso a paso" and five rows. It says neither "English", nor "about you", nor why; it
  looks like every app's "how it works" template. The weakest five seconds of the three.
- *3b and 3c:* two consecutive dark-panel chat frames with left/right bubbles, avatars and a filled blue voice circle.
  Two shots of the same thing, and the closest any proposal comes to a chat-app layout and a voice-assistant orb.
- *2b "Escuché: I like Formula 1":* depends on speech recognition, which the content plan's test 3 may turn into
  self-report. It would age first.
- *5:* "Y guardas los momentos en que entendiste" over a cat receiving a vinyl record reads as a sticker reward; the
  north star gets four seconds and no feeling.
- *Step 3 lasts 13.5 s across four beats,* starting at second 13. This is the attention trough of all three
  proposals.

**For the older viewer:** the best of the three (rail, pace, pause and step dots), but four dense chat beats. **For the
sceptic:** a familiar template with no hook and no outcome. **Hand-off:** the most honest, still no account.
**Build:** clean (WAAPI with `seek`, measured sizes). **Ageing:** recognition line, copy-paste (the plugin spike may
remove it) and a hard-coded navy and coral.

## C: "Un recuerdo a la vez" (33 s, 8 shots)

**The idea.** One learner, as their animal, says in Spanish what they like; it becomes their English phrase; weeks
pass as keepsakes accumulate; the last word is the site's name; three other learners close the loop.

**Frames that work.**
- *1 poster:* the cat's bubble "Me gusta cocinar" linked to "I like cooking" on a class card, "gratis" in the top
  bar, caption "Empieza por lo que te gusta." Understood in under five seconds without reading the card. The best
  first frame; its device is the final's opening.
- *4 tutor panel:* the label "fuera de la página, en tu ChatGPT" says the hand-off literally, and the note slides
  back. Good wording, kept in spirit.
- *5 logbook:* three weeks of dots with gaps left empty; the only frame in any proposal that shows "no streak".
- *6 song ribbon:* grey bars with one readable word; a cleaner picture of "noise" than A's squiggles.

**Frames that do not.**
- *2 "cazuela":* the chip flying into "My favorite dish is [cazuela]" is charming, but the cooking lesson does not
  exist; every phrase in the proposal is a placeholder, which the brief rules out. A sceptic also sees the template.
- *3:* three captions of 1.5 s each while three rows light up. The most important shot for the older viewer is the
  most hurried, as C's own critique says.
- *4:* the whole hand-off in 5.5 s with no button; the panel's key words are 11 px.
- *7 wordmark* and *8 three animals:* new characters and an empty "Me gusta…" field arrive in the last four seconds,
  when attention is lowest; the field looks tappable on a phone; the wordmark reveal reads as advertising.
- *Labels at 10 px* ("Tú, en español") carry the meaning that the cat is the viewer.

**For the older viewer:** a cat in a chef's hat may say "for children"; the typewriter reading guide may look like
code. **For the sceptic:** "Semana 3" next to "entiendes sin traducir" can read as a time promise. **Hand-off:** named
and separate, no account, no button. **Build:** the cheapest engine (one CSS clock), but depends on an unwritten
lesson and an unmerged branch. **Ageing:** placeholder lesson, keepsake mapping, name-dependent ending.

## What the final storyboard keeps and drops

| From | Kept | Dropped |
|---|---|---|
| A | The viewer catches "I like" in blurred speech; "¡Ya entendí!"; the loop that lands back on the poster; the warning against a tutor character | The rewind, the squiggle strip, the dot legend, the kitchen illustration, the coral palette |
| B | Step rail and numbered eyebrows; the real button label; the peeking dark panel; "copias y pegas"; the two-tap log; ≤ 12 characters per second; the 4:5 stage; neutral Spanish fixes | The list poster, the second chat beat, "Escuché", the reward shot, the in-video call to action |
| C | The first frame (Spanish linked to English); empty days in the log; the single CSS-or-WAAPI clock idea; landscape chosen by container shape | "Cazuela" and the unwritten cooking lesson, the three 1.5 s captions, the three-animal ending |
| None | Added: "Necesitas una cuenta de ChatGPT." and "Con tu propia cuenta"; "profe de IA" as a two-word gloss; all lesson text generated from `formula1-1.json`; the voice mark as an outlined ring, not a filled orb; colours only by token name | |
