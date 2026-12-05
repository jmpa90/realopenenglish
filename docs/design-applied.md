# The design applied to the live page: direction D (5 Dec 2026)

The owner compared five directions (`preview/v3/`, A to E) and picked **D, "Día claro con vecinos"**. This applies
it to `index.html`, `404.html`, `privacidad.html`, `terminos.html` and the markup of `js/app/` and `js/player.js`.
What the page does and says is unchanged, except the one sentence that named a colour (below). It replaces
direction A "Cuaderno" (3 Dec 2026; the previous version of this file is in git).

## Applied

- **Type.** Bricolage Grotesque (headings, every English phrase, the wordmark) and Lexend (everything else),
  self-hosted in `assets/fonts/` with their OFL 1.1 texts: 35 kB together. Literata is gone; the Atkinson file stays
  only because the preview pages are built from it.
- **Colour** (Radix steps). A warm white page `#FFFCF8`, white cards, ink `#1F2D5C`, second ink `#555A63`; **blue
  `#3E63DD` is the one main action** of a screen; **yellow `#FFC53D` is everything that makes sound** (the listen
  button, every round play button) and the marks of the week; the reading line stays blue (`#3A5BC7`), so "la línea
  azul" is still true; coral `#C2290C` for the step label; green for a right answer. High contrast follows the
  system setting.
- **Components.** Buttons have an edge that presses (blue main, white secondary, yellow sound). Cards are white
  with a 2 px line and round corners. A chosen option or chip has a blue edge, a tint **and a tick** (never colour
  alone; `aria-pressed` as before). The week is a row of boxes, ticked on the days with English, "hoy" on a dark
  pill. Hover styles only where a pointer hovers, so a tapped option never looks chosen on a phone.
- **Icons.** Lucide (ISC), as `<symbol>`s at the top of `index.html`, used through `icon(name)` (`js/app/render.js`,
  published to the player as `App.icon`): the tabs, every listen button, slow, normal, "Así se lee", the microphone
  and the back arrow of a class; since 5 Dec 2026 also every label that had an emoji: the microphone of dictation,
  the spoken class (`messages-square`), the starting points (`sprout`, `repeat`, `footprints`), the logbook kinds,
  the moments (`sparkles`), the sound check (`thumbs-up`, `snail`, `volume-x`), the recorder and the YouTube links.
  A topic's emoji stays only as decoration, `aria-hidden` (section 43 of the walk checks every label).
- **People.** Open Peeps (CC0): a neighbour looks over the main button of the landing (on the first screen of a
  phone, never in the button's way), another closes each class in place of the party emoji, a third sits beside the
  title of "Sobre mí". The three reasons of the landing use Fluent Emoji pictures (MIT). Sources and licences:
  `assets/THIRD-PARTY.md`.
- **Phone, tablet, computer.** Phone: the tabs at the bottom. From 768 px the tabs move into a white bar at the top
  beside the wordmark (with the text set to "Grande" or "Muy grande", from 1024 px, so they always fit). From
  1024 px the text is one step larger and the screens use the width: the landing in two columns with the three
  reasons in a row; "Hoy" with the next class at the left and, at the right, the week and "Lo que ya dices" (the
  three newest phrases of the learner's own classes, each with its listen button; added 5 Dec 2026; a phone does
  not show it and keeps one next step and "Más opciones"); a phrase of a class with its
  new words at the right; the end of a class with the neighbour at the left and "Ya puedes decir" at the right;
  "Sobre mí" in two columns of cards.
- **Legal pages and 404**: the same type, colours, wordmark and card.

## Changed words

- "Toca el botón oscuro para escuchar tu frase." is now "Toca el botón **amarillo**…" (the listen button is yellow);
  `tests/live/sections/16-camila.js` follows. No other learner-facing text names a colour or an icon that changed.

## Kept because the behaviour won (tester rounds 1 and 2)

One primary next step on home and everything else under "Más opciones"; "Empezar ahora, sin cuenta" as the only
primary button of the landing; focus to each new screen's heading; toggles with `aria-pressed`; the skip on name
questions; the intro animation on the landing (it takes the page's new colours through its tokens).

## Left out

- Dark mode (no design for it yet).

## Checked

Every screen of a first class, home, "Más opciones", the three other tabs, the animal picker, 404, privacy and terms
at iPhone 13, Pixel 7, iPad and 1440×900, and at 320 px with 200 % text: every text at least 4.5:1 (3:1 large), no
screen wider than the device, no tap target under 44 px, a 3 px focus ring. `tests/live_check.js` passes locally and
live.
