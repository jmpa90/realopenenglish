# Independent review of the three directions and the blend

Reviewer: a second model that did not author the mock-ups. I opened the screenshots and checked them against
`docs/north-star.md`, `docs/content-plan.md` and `docs/debate/two-learners.md`. Paths are relative to `design/`.

## Verdict

The craft is high and the three directions really are different. Even so, **no direction draws the lesson the content
plan describes**, and all three break the plan's avatar rules. The blend is the right base, but it needs the fixes
below before the owner chooses from pictures. If he doesn't get them, he will be choosing between visual styles of a
lesson that will not be built.

## 1. Against the two users, by view

**A · Cuaderno**
- *Him.* At "Letra muy grande" on an iPhone SE the microphone sits below the fold. Only its halo shows
  (`screens/a/06-lesson-speak--iphone-small--letra-muy-grande.png`), and the docked button is "Seguir". He can skip
  speaking without ever seeing the microphone.
- *Him.* The home page is 3.2 screens long (`screens/a/04-home--iphone-small.png`), and "Me pasó" is on screen two.
  Unselected chips have thin tan outlines (edge `#877D66`, 3.6:1) and read as labels, not buttons.
- *Him.* "Yo" has a second tab row ("Mi avatar / Lo que sé de ti", `screens/a/12-avatar--iphone-small.png`),
  so the navigation has two levels.
- *Her.* It is slow. The lesson end runs 3.5 screens with eight actions (`screens/a/07-lesson-end--iphone-small.png`).
  The filled red button there is "Abrir ChatGPT", which is step 2 of 3.
- *Her.* It is the most adult and private of the three. That counts in its favour.

**B · Conversa**
- *Him.* The thread promises a conversation the site cannot hold. "Dime qué significa" (05) is really a quiz.
- *Him.* The note-paste field sits directly on top of the tab bar (`screens/b/08-tutor-note--iphone-small.png`, bottom),
  so a mis-tap is likely.
- *Him.* The composer always sits in the same place but holds different buttons at each step, so he has to re-read
  it every time.
- *Her.* "Hola, Carolina. Ayer dijiste esto:" with her own voice note (04) is the strongest proof in the set that
  this is not the academy.
- *Her.* The avatar next to every bubble she sends gets in the way inside a lesson.

**C · Álbum**
- *Him.* It has the biggest targets. But the starburst reading "¡Ya entendí!" (`screens/c/10-milestone--iphone-small.png`),
  "23 de 56 láminas" (12) and "¡Hola, Carolina!" are what will make him close the tab.
- *Her.* It looks like the apps she already dropped, and the count of láminas reads as a collection to complete.
- *Both.* The home page is dense, and "Conver-sación" is hyphenated inside a chip at default size
  (`screens/c/04-home--iphone-small.png`).

**Ranking**

| | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Him (about 60) | Blend, once fixed | B | A | C |
| Her (sceptical young adult) | B | Blend | A | C |

## 2. Does the lesson match the content plan? It only looks like it does

| Plan element | What the mock-ups show |
|---|---|
| Slots answered in Spanish at the start of the lesson | Absent. The about-you screen (03) is onboarding, not a lesson step. |
| "Escucha y repite": Spanish, English, respelling, one button that plays slow then normal | Absent. View 05 is "¿Qué dice?", a multiple-choice quiz: that is spec step 6 (Practica), with the English hidden until the learner answers. "Más lento" is a separate button. |
| Spanish-style respelling (`say`) | Not on any screen of any direction. This is the biggest omission for both learners. |
| Say aloud, "Escuché:", never grades | Drawn well (06): the failure is worded as the microphone's, and "lo dije en voz alta" is offered. Only the success state is shown on a phone. |
| Recall "me acordé / todavía no" | Absent. |
| Core of three, then "¿Otra?" | Absent. |
| Word hunt "Esta semana, escucha: …", then "¿Te pasó?" with one chip per word | Absent. "¿Te pasó?" on home is a generic milestone, not the hunt. |
| Hand-off | Present. The blend's single button (`screens/r/r4-handoff--iphone-small.png`) is the best version. |
| Pasting the tutor's note | Drawn, but in the wrong format. The plan's `NOTA DE CLASE` uses phrase numbers and appears as "Tu profe te entendió 3 de 4 frases" plus "con profe". The mock note invents "Frase nueva tuya: My mum makes the best cazuela", a third-person *-s* sentence the plan forbids, which nobody authored. |

Smaller points:
- "favourite" and "mum" contradict the general-American target.
- The README says the hand-off comes after lesson 3 and cites the debate papers. Content plan §6 now offers it from
  session 1.

## 3. Hierarchy and legibility

- **Two equal primaries in the blend's dock.** The microphone and "Seguir" are the same red side by side
  (`screens/r/r1-speak--iphone-small.png`).
  - Until a take exists, the microphone should be the only filled control.
  - The two-line link "Prefiero no usar el micrófono" sits under the dock, on the home-indicator edge.
- **200% text.**
  - C's stepper collapses into hairlines (`screens/c/06-lesson-speak--iphone-small--texto-200.png`).
  - A breaks "suen / a" mid-word, and the microphone ends up 2.5 screens down
    (`screens/a/06-lesson-speak--iphone-small--texto-200.png`).
  - B's header wraps to three lines.
  - A's home is 15.7 screens long (`screens/a/04-home--iphone-small--texto-200.png`).
- **The blend was never rendered at large text.**
- **The "Recomendación" banner** costs about 60 px on every `r/` screenshot. Remove it before the owner looks.
- **Contrast** passes on paper. In practice the issue is A's faint control borders, not its text.

## 4. Tablet and desktop

- iPad landscape and desktop are real layouts:
  - A: index, column and margin.
  - B: three panes.
  - C: a rail and spreads.
- iPad portrait is a centred phone column in all three, which is acceptable.
- B's lesson on desktop is a stretched phone with a 470 px "Seguir" (`screens/b/06-lesson-speak--desktop-1280.png`).
- At 1280 × 800, B's home puts "Empezar la clase" below the fold.
- No direction gives keyboard affordances: Space to record, Enter to continue.
- No direction designs for desktop browsers without speech recognition (Firefox, Linux).

## 5. Avatar and keepsakes

- C matches the art exactly. A's ex libris frame makes the same art feel adult. B shrinks it to a chat badge.
- All three break content plan §10 ("never announced; no greyed-out items, countdowns"):
  - "Lo próximo para Luna" and "Con esta clase llegan…" on home;
  - padlocked "Audífonos" in the item grid;
  - "23 de 56 láminas";
  - the avatar inside the lesson (B's bubbles, and the blend's "Tu voz" card).
- The mock pairs a cat in a chef's hat and bow tie with a profile that says her real cat is called Luna. Is Luna her
  pet or her avatar?
- For him, the default outfit matters more than the style. Show him a plain dog or owl, not a crown or party hat.

## 6. Missing for a build

None of these are drawn:
- choosing the animal, and a learner who has not chosen one;
- the first-run home: day 1, no "ayer dijiste";
- the home for someone returning after weeks away;
- a learner set up the way he would be (large text, Spanish always shown, self-report as default);
- the microphone permission prompt, and what happens after it is denied;
- unsupported recognition (Chrome on iPhone, in-app browsers from messaging apps);
- no en-US voice on the device;
- offline, loading and error states;
- a paste that fails, or a paste of the wrong text;
- an empty diary;
- a "día sin clase" card with three recalls;
- the "Mis frases" page;
- checkpoint screens;
- long Spanish slot values and long names;
- a visible "your progress is private" switch, which matters to her.

## 7. The recommendation

The blend is coherent. Its borrowings are interaction patterns, not styling, so A's calm survives. I support it, with
four corrections:
- Add a fifth borrowing: B's home opener, where yesterday's own recording opens the day.
- Empty slots in the plan's order, with time hints. "No tienen orden" in `r2` contradicts the north star's ladder.
- Capture in one tap, with words optional. `r3` makes dictation step 1 of 3.
- Make the dock's microphone the single primary.

Without these corrections it keeps A's length and A's announced keepsakes.

## Ten changes before the owner sees it, by importance

1. Redraw the lesson to the plan: slots, recall, "Escucha y repite" with respelling and slow-then-normal, the core of
   three, then "¿Otra?".
2. Add the word hunt at the lesson end and the matching "¿Te pasó?" chips on the next home.
3. Fix the tutor note: use the plan's format and display, and drop the invented sentence.
4. Remove announced items, locked or grey items, counts of láminas and moments, and the avatar inside the lesson.
5. Dock: the microphone is the only primary until a take exists. Move the opt-out link off the bottom edge.
6. Home: one card above the fold. Also draw first-run, returning, and his setup.
7. Draw onboarding's animal choice and the no-avatar state.
8. Draw the microphone permission, unsupported-browser, offline, error and paste-failure states.
9. Render the blend at "Letra muy grande", 200%, 320 px and landscape, and fix the wrapping found above.
10. Lesson end: one primary ("Listo por hoy") and the hand-off as secondary. Use American spelling, update the README's
    hand-off timing, and remove the banner.

## Only the owner or the learners can answer

- **Him:** "tú" or "usted"? Does he want an animal at all (test 4 in the content plan)? At his text size, does he find
  the microphone without help?
- **Her:** shown A's home and B's home side by side, which one does she trust?
- **Both:** which phone and browser do they use? Do they arrive through a messaging app's browser? Is the ChatGPT app
  installed, and have they used its voice?
- **Owner:** are moments ordered or unordered? How is "why it's free" worded? Will either learner ever use a PC, and
  how much should desktop and Linux weigh before the phone is right?
