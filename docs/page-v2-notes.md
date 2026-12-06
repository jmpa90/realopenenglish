# Page, version 2: choices, divergences and what is not verified

The page (`index.html`, `js/logic.js`, `js/app/`, `js/player.js`) implements `docs/content-plan.md` and
`docs/content-spec.md`. This file lists what those two left open and how the page decided it, where the page
does something other than the spec says, defects found in the spec or the content format, and what nobody has
verified. The rule for an open detail was: the simplest behaviour that serves an older beginner on a phone.

## 1. How it is built

- Plain JavaScript, no build step. `js/logic.js` has everything without the DOM (matching, slots, the hand-off,
  the note, the path, the profile) and runs in Node too: `node tests/logic.test.js` checks it against the tests
  inside the content files and, for the hand-off text, against `build_handoff` in `tools/validate_content.py`,
  character by character. CI runs it.
- `tests/local_server.py` stands in for CloudFront, Lambda and Google. `tests/live_check.js <address>` walks the
  learner's path in Chromium at phone size (375×812) against it, and against the published site after a deploy:
  first runs, sessions in sequence, a checkpoint, hand-off and notes, a class resumed after a reload, the pets
  gate, the learner's gender. It is not run in CI. It also covers the two-tap log, the moments, the animal and its
  keepsakes, a version-1 profile and the design preview. Not covered: account mode in a browser (its logic is in
  `tests/logic.test.js` and `backend/test_app.py`).
- Content is fetched from `content/` as static JSON. The deploy job writes `content/index.json`; a lesson that
  is not in the index is "pronto". A lesson file that fails to load never breaks the page.
- Opening `index.html` as a local file no longer works (lessons are fetched): use the local server.

## 2. Choices where the plan and the spec were open

**First run**
- Order: name, the three doors, sound, text size, microphone, "cuéntame de ti", the topics found, the reason for
  daily contact. Each calibration step is one screen with two or three large buttons.
- Door defaults: "Parto de cero" gets three phrases and no "Inténtalo primero"; the other two doors get five
  phrases and "Inténtalo primero". Everything can be changed under "Sobre mí"; one tap changes door.
- "Más lento" lowers both rates by 0.12 per tap (floor 0.4 and 0.7). Text size has three steps.
- Text size follows the phone's own until the learner picks one in «Sobre mí» (`set.bigPick`; a Grande or Muy grande
  stored before that counts as a pick, a Normal follows the phone). On an iPhone or iPad the page reads the size of the
  phone's body text from a hidden probe in `font: -apple-system-body` (17 px at iOS's default): up to 18 px Normal, 19
  to 22 Grande, 23 and up Muy grande. It reads it on load and when the page shows again (`js/app/render.js`, `phonePx`).
  Why it works in Safari, the icon and WhatsApp's browser (WebKit `f208a36082e5`, 6 Dec 2026; webkit.org/blog/3709): every
  WKWebView passes the app's `preferredContentSizeCategory` to its page when it is made and observes
  `UIContentSizeCategoryDidChangeNotification` (`WKWebView.mm:707-709`, `WKWebViewIOS.mm:326`, `:3889-3901`); the web
  process stores it and clears its font caches (`WebPageIOS.mm:4049`), which restyles the page (`Page.cpp:631`);
  `-apple-system-body` is the Body text style at that category (`SystemFontDatabaseCoreText.cpp:402-427`). The keyword exists only on Apple's platforms
  (`SystemFontDatabase.h:51`), and on a Mac its category is fixed (`FontCacheCocoa.mm:60`), so the page reads it only
  with an iPhone's or iPad's user agent. Playwright's WebKit 26.6, Chromium 158 and Firefox 155 drop the declaration
  (`CSS.supports` is false): the probe keeps its 1px and nothing changes. Not yet seen on a real iPhone.
- The microphone check asks the learner to say "hola" with Spanish recognition. A word heard turns the
  microphone on for classes; a failure, no recognition in the browser or "Prefiero no usar el micrófono" leaves
  the answer mode at "Lo dije en voz alta".
- Up to five matched topics are kept, and one interest row (the best match) for the generic topic. Chips are
  removed with a tap. "Prefiero elegir de una lista" skips the text.
- A topic marked "pronto" can be chosen (the demand is recorded and its lessons appear when written) but not
  started.

**The path**
- The position is the lowest session not done. When no topic of the learner has that session, the page uses
  `daily-life`; when that is missing too it says "Esta clase todavía se está escribiendo", offers the same
  session in any topic that has it, and offers to do the next written session of the learner's topics ahead of
  time ("adelantar"). The position does not move: the missing session is offered as soon as it is published.
  This is how sessions 5, 6 and 8 of Formula 1 can be reached tonight, and it is a divergence from "one position
  that never skips"; remove `ahead` in `planNext` once the twelve sessions exist.
- "Otra vuelta" is offered on the home screen for the session just done, and after a weak checkpoint (under two
  thirds on recall or listening) for the sessions it reviewed. It never blocks.
- A repeated lesson ("Repetir" in "Mi avance") updates its class record and adds no new one.
- A topic new to the learner shows its earlier words as one list to tap and hear, not one screen per word.

**The lesson**
- One thing per screen, a progress bar, "‹" to go back and "Salir". A class left half way continues at the same
  screen after a reload or after coming back from another app (kept on the device, not in the profile).
- Slot answers already saved are not asked again; they are changed under "Sobre mí", "Lo que sé de ti".
  "¿Él o ella?" is stored with the slot that names the person, so a later lesson about the same person reuses it.
- Core and extension: with three phrases, or in sessions 8 to 11, the core (three phrases, their exercises, `q1`
  and `q2`) is a whole lesson, then "¿Seguimos con dos frases más?" offers `p4`, `p5`, their exercises and `q3`.
  With five phrases outside 8 to 11 everything goes in one pass. A learner on three phrases who takes the
  extension twice in a row is moved to five.
- Audio is not played on arrival at a new phrase (the learner taps "Escuchar: lento y después normal"); it is
  played on arrival for a dialogue question, a "choose the meaning" exercise and the checkpoint's listening
  check, and after a correct exercise.
- Recognition compares what it heard with the fixed words of the phrase (three letters or more) plus the words
  of the slot value; for a dialogue question, with its `keywords` too. One word is enough. After two misses on a
  screen "Lo dije en voz alta" becomes the main button; after that happens on three screens of a class the
  answer mode changes to "Lo dije en voz alta".
- Exercises: a wrong option is greyed out with "Casi. Prueba con otra." and the learner goes on; nothing is
  counted. In "order the words" a wrong piece is refused and after two wrong taps the right one is outlined.
- Spanish "tap to show" (offered after checkpoint 6) hides the Spanish of a new phrase and of a dialogue
  question behind "Ver en español". A phrase left without revealing it counts as understood with Spanish hidden.
- "Así se lee" (a Spanish voice reading the respelling, spec 3.4) is shown. Nobody has heard it; `READ_ALOUD` in
  `js/player.js` removes it.

**The checkpoint**
- Uses the phrases the learner actually has: fewer than twelve when a session was not done, was done at three
  phrases, or its file does not exist yet ("Entendiste 5 de 6 sin ver el español").
- The listening check plays the phrase and shows nothing until the learner taps "La entendí" or "No la
  entendí"; then English and Spanish appear. Without speech synthesis it shows the English text instead.
- The one-minute talk is a list and one button; there is no timer.

**The spoken class**
- The button is a real link (`target="_blank"`), so no browser blocks it as a pop-up; the same tap copies the
  text. "Ver el texto que se envía" shows it, with a copy button.
- Only the latest class offers the spoken class, because `CLASE PASADA` is the class before it.
- The paste box appears after the button is used, on the last screen and on the home screen; "Todavía no hago la
  clase con mi profe" puts the button back.
- A note marks its "por repasar" phrases, and the two taps their hardest phrase, as due at once: they open the
  next "Recuerda" (at most two), the daily recall and `REPASO` of the next hand-off.
- "Alone or with someone" is asked on the first hand-off and only changes one line of the steps.

**Daily contact, milestones, progress**
- "This week" is the seven days that end today, in the strip and in `ESTA SEMANA`.
- The home screen holds the day's cards in this order: a class waiting for its note, the next class, the
  sentence to say to someone, the recall (hidden on a day with a lesson), the two-tap log with search links,
  "¿Te pasó alguna de estas?".
- A recall hit doubles the gap (first gap one day, at most 64); a miss is due again at once with gap one.
- Time hints for milestones 1 to 4 are ours; the plan asks for them and gives no text.
- "¿Mañana en qué momento?" has four answers and is only shown back on the home screen; there are no reminders.
- Progress shows exactly: the milestones, phrases recalled after seven days or more, phrases understood with
  Spanish hidden, the checkpoint listening line and the week strip. Points and class counters of version 1 are
  gone.

**Storage**
- One profile object, `v: 2`: settings, topics, slot answers per topic, class records
  (`{lesson, date, values, note | self}` as in spec 6.3, plus `t` title, `n` phrases taught and `w` while a note
  is awaited), recall state per phrase (four values), the log (last 120 entries), milestones. Four classes with
  a note come to about 3 KB; a test fills an extreme profile and checks that trimming (old raw notes, old log
  entries) keeps it under 32 KiB.
- Phrases are not stored filled in: they are rebuilt from the lesson file and the saved answers, so changing an
  answer changes "Mis frases".
- A version-1 profile (guest or account) keeps its name and "about" text, maps the old level to a door, says
  plainly that lesson progress could not be kept, and goes through the set-up again.
- "Salir" for a guest used to erase the profile from the top bar. It is now "Borrar mi perfil de este teléfono"
  under "Sobre mí".

**Avatars** (4 Dec): the learner chooses an animal once (first run, or a card on the home screen for an older
profile); it is shown small on the home screen and on "Mi avance", never in a lesson. A recorded moment, a
finished checkpoint and the first class with the tutor each leave one keepsake with a line saying what it
remembers. The mapping, the storage and the rules are in `docs/avatars.md`.

## 3. Not built

- The learner's switch to share progress with the owner, and any owner view (plan, section 9). In guest mode
  the text of an unmatched learner and the topics they wanted (`unmatched`, `wanted`) stay in their browser,
  so the owner cannot read them yet (spec 7.2, 7.3).
- Reminders or notifications.
- Deleting content from the bucket: the deploy role can only write, so a lesson removed from the repository
  stays in the bucket but leaves the index, and the page no longer offers it.

## 4. Defects and gaps found in the spec and the content format

1. **The class record of spec 6.3 is not enough to read a note.** The note's numbers are positions in the
   hand-off, which had three or five phrases depending on the pace; the record needs the count (`n`), and the
   next hand-off needs the title (`t`).
2. **"o/a" for the learner is never resolved.** The page asks "¿Él o ella?" about the named person only, so
   "Estaba nervioso/a.", "Las veo solo/a." and "Soy científico/a de datos." are shown and reviewed with the
   slash. The format needs either the learner's own answer or wording without gender. Related: spec 4.2 says
   the page resolves "o/a" in a lesson that uses `{pron}`; it must be only there, because `formula1-8` reuses
   the slot `buddy` while its "o/a" words are about the learner. The page does that.
3. **`review` may name `p4` or `p5`** (`formula1-5` reviews `formula1-1` `p4`), which a learner at three
   phrases was never taught. The page skips such entries, so that learner gets a shorter "Recuerda".
4. **`q3` may be answered by a core phrase** (`formula1-5`: `q3` to `p3`) while spec 8 gives the core `q1` and
   `q2` only. The page follows the spec, so a three-phrase learner never hears that question.
5. **A note with nothing understood and nothing to review** (everything "no alcanzamos") would read "Nota: 0 de
   0 frases bien." in the reference builder. The page sends the title alone in that case.
6. **Two typed fields in one lesson.** The plan says the only typing is a name, but `other: true` on a choice
   slot is a second typed name in the same lesson (`formula1-1`: team "Otro" and driver).
7. **"Pronto" cannot mean "not reviewed".** `content/index.json` lists the files that exist and pass the
   validator; there is no review mark. Whatever is merged to `main` is live.
8. **The hand-off opens with "Recién empiezo con el inglés" for the door "Me defiendo"** too, since all three
   doors use one template. By design in `handoff.json`, but that learner may find it odd.
9. `ESTA SEMANA` and the week strip need a definition of "week"; see the choice above.

**Resolved in the integration pass (3 Dec, night):** 2 (the learner is asked once how to be addressed;
"[x/a]" marks the learner, a bare form the named person or the `agree` thing), 3 (`review` is core-only in the
validator; the page still skips what was not taught), 4 (a question goes with the part that teaches its
answer), 5 (title alone in both builders; the page says "No alcanzaron a ver las frases esta vez."). "Adelantar"
in section 2 is gone: the position never skips. The landing shows the intro animation in place of the sample
phrase. See `docs/decisions.md` and `docs/integration-notes.md`.

## 5. Not verified

- **Real speech synthesis**: which voices a phone has, whether slow and normal sound right, the pause, and
  "Así se lee". Tests replace the browser's speech with a stand-in that records what the page asked for.
- **Real speech recognition**: whether it hears a beginner at all. Only the page's reaction to a heard text, a
  miss and silence was tested.
- **What ChatGPT does with the hand-off**: whether the link fills the box in the app as in the browser, whether
  the tutor obeys the rules, and whether its note comes back in the fixed format. The parser passes the cases in
  `handoff.json`; no real note has been read.
- **Real phones and Safari.** Everything ran in headless Chromium at 390×844 with touch. iOS Safari may refuse
  the second (normal-speed) utterance, which starts from a timer, or recognition altogether; the page then still
  works through "Lo dije en voz alta". The copy to the clipboard and the recording were tested in Chromium only.
- **Google sign-in in production** is still off; account mode was tested against the local stand-in.
- **An older beginner using it.** No learner has seen any screen.

**Review pass (3 Dec, night):** a topic may ask one question before its first lesson (`gate` in the catalogue,
spec 4.6). `pets` asks "¿Tienes mascota?": "Sí" is the topic as written; "No, pero hay un animal que quiero
mucho…" gives the variant wording of each pets lesson; "No" asks which animals the learner likes and moves them
to the generic topic with that interest (the pets topic leaves their list). The answer is under "Sobre mí",
"Lo que sé de ti", with "Cambiar". "Prefiero no decir" writes forms side by side together ("profesor
universitario o profesora universitaria"). Not built: the gate does not tell an animal "de antes" from a living
one, so sessions 5 and 7 of the variant still speak of that animal in the present (session 8 offers "ya no está").
