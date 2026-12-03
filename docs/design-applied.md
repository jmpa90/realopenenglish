# The design applied to the live page (3 Dec 2026)

The owner approved putting the design proposal (the mock-ups under `preview/design/`, direction A "Cuaderno") on the
live page. This applies its **visual layer** to `index.html`, `404.html`, `privacidad.html` and `terminos.html`. What
the page does and says is unchanged: same screens, same flow, same words, same markup apart from the wordmark. The
mock-ups predate tester rounds 1 and 2 (`docs/tester-round-1.md`, `docs/tester-round-2.md`); where they disagree,
the fixed behaviour stays.

## Applied

- **Type.** Literata (headings, every English phrase, the wordmark) and Atkinson Hyperlegible Next (everything
  else), self-hosted in `assets/fonts/` with their OFL 1.1 texts. No third-party font server. To keep the page
  light the files are cut down: the Latin subset limited to the characters Spanish and English need, and the weight
  axis limited to the weights the page uses (Literata 500–700, Atkinson 400–700). The italic Literata file holds
  only the letters of the wordmark (3 kB). Together the fonts are 52 kB. Body text is 18 px (design scale); the
  "Letra" setting steps are the design's (118.75 %, 137.5 %).
- **Colour.** Paper `#F7F1E5`, sheet `#FFFDF8`, ink `#17203A`, second ink `#454C63`, accent `#A8371F`, green
  `#17694A`, marker `#FFE28A`, edge `#877D66`, focus blue `#2847C4`. The high-contrast palette of the design follows
  the system setting (`prefers-contrast: more`).
- **Components.** Cards become the design's sheets (square corners, a rule border, a paper shadow; the next class's
  card has the accent band on top). Buttons: accent primary, ink-outlined secondary, dashed quiet button for "Más
  opciones". Chips and options: 2 px edge; selected is marker yellow with an ink border and the existing ✓, never
  colour alone; a right answer is tinted green, a ruled-out one dashed and struck through. Fields, the progress bar
  (ink outline, ink fill), the week strip (squares; a day with English is ink, today has the accent ring), the tab
  bar (accent band and underline on the current tab), section labels in accent capitals, dashed rules between
  lines, numbered hand-off steps with accent numbers, a 3 px blue focus ring everywhere.
- **Wordmark.** "Ya *entendí*" with the marker stroke, as in the design (named "Ya Entendí" for screen readers).
- **Wide screens** (the design covers them; deferred since round 1, #30): from 600 px the column widens to 44 rem and
  the tabs lay out in a row with icon and name side by side; from 1024 px the tabs become the notebook's index at
  the left with the wordmark above them, and the landing has two columns (the text and buttons left, the intro
  animation right, the three features in a row below).
- **Legal pages and 404**: the same type, colours, wordmark and sheet; the 404 page gets the header too.
- **Reduced motion and forced colours**: the design's rules.

## Adapted because the behaviour won

- **Home after a class** keeps ONE primary next step and everything else under "Más opciones" (round 2 #3). The
  mock-up's home (recording of yesterday, the "¿Te pasó?" card, the week and the animal in a margin column) is not
  built: those are blocks the page either does not have or keeps under "Más opciones".
- **Landing**: "Empezar ahora, sin cuenta" stays the only primary button; Google stays secondary when it is on
  (round 1 #21). The landing keeps its own copy and the intro animation; the mock-up's headline and sample sheet are
  not used.
- **"Así se lee"** stays blue, because the page's own text says "la línea azul" (the mock-up puts it on a marker
  box). The label "Así se lee:" keeps its case, and section labels that were not upper case before stay so, because
  `innerText` (what the tests read) follows the CSS case.
- **Play buttons** are outlined circles with the existing 🔊 emoji instead of the design's ink circle with an SVG
  icon: an emoji does not turn white.
- **Focus** still moves to each new screen's heading; toggles keep `aria-pressed`; the free-text skip, the pet rules
  and the hand-off text are untouched (they are behaviour, not style).
- **Accent colour** is the design's `#A8371F`, a brick red. The hand-off step that said "el botón naranja" now names
  the button by its label («Abrir mi clase en ChatGPT»); no learner-facing text names the accent colour. (The
  orange cat is the drawing's colour, not the design's.)
- **Generic topic, beekeeping row**: its activity said "keep bees" / "crío abejas", an assumed life; it now says
  "read about bees" / "leo sobre las abejas" (`content/interests.json`). No generation was triggered.

## Left out

- **Dark mode**: the design has none (only light and high contrast), so the page stays light (round 1 #29 still
  waits for a dark design).
- **Two-column lesson and home on desktop** (phrase left, words right; the margin column on home): the real lesson
  and home screens are one column of blocks whose order matters to the flow; at desktop they stay one centred
  column, 46 rem wide.
- **The mock-up's SVG icon set, microphone dock, recorded voice, waveform, stamp, "Mi diario" tabs and settings
  switches**: they belong to features the page does not have.
- **The mock-up's italic body styles** (gloss in italics): the italic fonts would add 90 kB.

## Checked

Measured from computed styles on every screen type (landing, first run, topics, lesson phrase, practice before and
after the answer, end of class, tutor offer, hand-off, home, "Más opciones", "Sobre mí", "Mi avance", "Mis frases",
404, privacy, terms) at iPhone 13, Pixel 7, iPad, 1366×768 and 320 px with 200 % text: every text at least 4.5:1
(3:1 large), every control's border or fill at least 3:1 against its surface, a 3 px focus ring on the first control
reached with Tab, no horizontal overflow. `tests/live_check.js` passes locally and live.

Landing transfer size (iPhone 13 and 1366×768, cache off, live): **110.3 KiB before, 165.7 KiB after**; the
difference is the three font files (54 KiB). Live check after the deploy of `17d396a`, with `EDGE404=1`: sections 1
to 20 pass, no console error and no failed request.
