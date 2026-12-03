# Design: three directions for the real build

Prepared on 3 Dec 2026 on branch `design/system`. Nothing here is wired to the product: `index.html`, `backend/`,
`infra/` and the content are untouched. The working name in every mock-up is **Ya Entendí** (`yaentendi.cl`), the
owner's option 1 for now; it lives in one place, `tools/common.py` (`NAME_FIRST`, `NAME_SECOND`, `DOMAIN`).

## How to look at it

| What | Where |
|---|---|
| One picture per direction (13 phone screens side by side) | `screens/overview-a.png`, `overview-b.png`, `overview-c.png` |
| Review page with every mock-up and every screenshot, made for a phone | `index.html` (Spanish) |
| The mock-ups themselves, plain HTML and CSS, no build step | `a/`, `b/`, `c/`: thirteen views each, plus `system.html` |
| Palette, type, spacing, components and tone of voice of each direction | `a/system.html`, `b/system.html`, `c/system.html` |
| The recommendation drawn as four views (A plus two borrowings) | `r/`, `screens/overview-r.png` |
| Screenshots, 7 devices per view, plus the reader-settings renders | `screens/<a\|b\|c>/<view>--<device>.png` |

![A · Cuaderno](screens/overview-a.png)
![B · Conversa](screens/overview-b.png)
![C · Álbum](screens/overview-c.png)

To open the mock-ups locally: `cd design && python3 -m http.server 8000`, then `http://localhost:8000/`. They
also open straight from the file system.

## The three directions

They are three different ideas of what the site *is*, so they differ in structure, navigation and interaction,
not only in colour. All three show the same learner, the same lesson and the same copy, so they can be compared.

| | A · Cuaderno | B · Conversa | C · Álbum |
|---|---|---|---|
| The site is | the learner's own notebook | one conversation thread | a sticker album |
| Idea | Paper, ink and dates. What the learner says and lives is written down in their own words; a lesson is one more page. | The site writes and speaks; the learner answers with one big button at the bottom, and their voice stays as a voice note. | Flat colour, ink outlines and hard shadows, drawn like the avatars. Every lived moment is a sticker; the missing ones are named, empty slots. |
| Navigation on a phone | 4 tabs at the bottom: Hoy, Diario, Avance, Yo | 3 tabs (Hoy, Diario, Yo) under a docked "composer" that always holds the one next action | 4 tabs on an ink bar: Hoy, Álbum, Avance, Yo |
| From 1024 px | Index at the left, main column, notes in a right margin | Two panes like a messaging app; a third pane from 1280 px | Ink rail at the left with the avatar, two-column spreads |
| Lesson step | A page: sentence in a reading serif, Spanish gloss, action docked below | Bubbles: the site's audio is a voice note, the learner's answer is their own bubble | A full-colour stage per step type, one white card, oversized controls |
| Speaking control | 88 px round button in the page | 72 px button inside the composer, always in the same place | 112 px button, the largest of the three |
| Log and milestones | Dated diary; lived moments are highlighted entries; a stamp marks the moment | The thread is the diary; moments are the learner's own yellow, pinned messages | Album page: lived moments are stickers, the rest are named empty slots |
| Home of the avatar | Owner of the notebook (ex libris frame); items listed under "Yo" | The learner's face next to every bubble they send | Centre stage: on the home header, the rail, and every sticker |
| Fonts (all SIL OFL 1.1) | Literata + Atkinson Hyperlegible Next | Lexend | Bricolage Grotesque + Nunito |
| Tone | Calm, first person, full sentences | Short messages, one idea each | Energetic, celebrates, measured exclamation marks |

Tone-of-voice examples in Spanish, the palette with every contrast ratio, the type scale, the spacing and radius
scale and all core components (buttons, cards, lesson step, audio control, speaking control in four states,
progress, avatar frame, log entry, milestone moment, navigation) are on each direction's `system.html`.

### Wordmark sketches

Type only, as asked, one per direction: A sets "Ya" upright and "entendí" in the serif italic over a marker
stroke; B puts "Ya" in a speech bubble; C makes the name a sticker with a tick. They are sketches to show the
name in context, not a logo proposal.

## Specification of each direction

The same information, drawn with the real components, is on each `system.html`.

### A · Cuaderno

**Idea.** The site is the learner's own English notebook. Paper, ink and dates: every lesson is a page, what the
learner said is written down, and what they lived outside the lessons is entered in their own words and stamped
with the day. It is calm, adult and built for reading, so honesty about progress looks natural instead of
looking like a missing score. The avatar is the notebook's owner, shown in an ex libris frame, and its items
arrive like stickers on the cover.

**Type.** Literata (SIL OFL 1.1) for headings and English sentences, fallback `"Iowan Old Style", "Palatino
Linotype", Palatino, Georgia, serif`. Atkinson Hyperlegible Next (SIL OFL 1.1) for everything else, fallback
`system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.

| Step | Size | Use |
|---|---|---|
| display | 34 to 56 px (`clamp`) | landing headline |
| h1 | 30 px, 34 px from 600 px | page title |
| en | 26 px, 30 px from 600 px | English target sentence, Literata 600 |
| h2 / h3 | 24 px / 21 px | section and card titles |
| lead / body | 20 px / 18 px | text, line height 1.55 |
| min | 16 px | notes and labels; nothing is smaller |

**Spacing** 4, 8, 12, 16, 24, 32, 48, 64 px. **Radius** 2 px (sheets), 6 px (controls), 10 px (notices), pill
(chips). Hairline rules and one soft shadow; no elevation system.

**Palette and contrast**

| Foreground | Background | Ratio | Needs | Result | Use |
|---|---|---|---|---|---|
| ink `#17203A` | paper `#F7F1E5` | 14.31 | 4.5 | pass | body text on the page |
| ink `#17203A` | sheet `#FFFDF8` | 15.84 | 4.5 | pass | body text on a card |
| ink-2 `#454C63` | paper `#F7F1E5` | 7.57 | 4.5 | pass | secondary text on the page |
| ink-2 `#454C63` | sheet `#FFFDF8` | 8.37 | 4.5 | pass | secondary text on a card |
| white `#FFFFFF` | accent `#A8371F` | 6.50 | 4.5 | pass | primary button label |
| accent `#A8371F` | paper `#F7F1E5` | 5.78 | 4.5 | pass | links and accents on the page |
| accent `#A8371F` | sheet `#FFFDF8` | 6.39 | 4.5 | pass | links on a card |
| white `#FFFFFF` | green `#17694A` | 6.65 | 4.5 | pass | done badge label |
| green `#17694A` | sheet `#FFFDF8` | 6.55 | 4.5 | pass | done text on a card |
| green `#17694A` | tint-green `#E2F0E7` | 5.66 | 4.5 | pass | done text on a green tint |
| ink `#17203A` | marker `#FFE28A` | 12.65 | 4.5 | pass | highlighted words |
| ink `#17203A` | tint-green `#E2F0E7` | 13.69 | 4.5 | pass | text on a green tint |
| ink `#17203A` | tint-accent `#F8E3DA` | 13.03 | 4.5 | pass | text on an accent tint |
| accent-dark `#7F2814` | tint-accent `#F8E3DA` | 7.67 | 4.5 | pass | accent text on its tint |
| edge `#877D66` | sheet `#FFFDF8` | 4.01 | 3.0 | pass | control borders on a card |
| edge `#877D66` | paper `#F7F1E5` | 3.62 | 3.0 | pass | control borders on the page |
| focus `#2847C4` | paper `#F7F1E5` | 6.69 | 3.0 | pass | focus ring on the page |
| focus `#2847C4` | sheet `#FFFDF8` | 7.41 | 3.0 | pass | focus ring on a card |
| white `#FFFFFF` | ink `#17203A` | 16.10 | 4.5 | pass | label on the play button |
| rule `#D8CEB8` | paper `#F7F1E5` | 1.39 | - | n/a | decorative rules, no requirement |

**Voice.** "Hola, Carolina. Ayer dijiste «I cook on Sundays». Hoy seguimos desde ahí." · "Eso es. Lo entendiste
al oído." · "El micrófono no captó bien. Sigamos." · "Día en blanco. No pasa nada." · "Esto vale más que
cualquier número. Quedó guardado con tus palabras."

### B · Conversa

**Idea.** The site is one conversation, like the ones both first users already have on their phones every day.
The site writes and speaks in short messages; the learner answers with a single large control docked at the
bottom, and their spoken answer stays in the thread as a voice note they can replay. Nothing has to be learned:
the next thing to do is always in the same place. The diary is the thread itself, scrolled back; the avatar is
the learner's face beside every message they send.

**Type.** Lexend (SIL OFL 1.1), one family for everything, fallback `system-ui, -apple-system, "Segoe UI",
Roboto, "Helvetica Neue", Arial, sans-serif`.

| Step | Size | Use |
|---|---|---|
| display | 32 to 52 px (`clamp`) | landing headline |
| h1 | 28 px, 32 px from 600 px | titles inside cards |
| en | 24 px, 28 px from 600 px | English target sentence, weight 600 |
| h2 / h3 | 24 px / 20 px | card titles |
| lead / body | 20 px / 18 px | messages, line height 1.5 |
| min | 16 px | labels, durations |

**Spacing** 4, 8, 12, 16, 24, 32, 48, 64 px. **Radius** 8 px (fields), 14 px (cards), 22 px with one 6 px
corner (bubbles), pill (buttons and chips).

**Palette and contrast**

| Foreground | Background | Ratio | Needs | Result | Use |
|---|---|---|---|---|---|
| ink `#141B33` | bg `#EEF1F8` | 15.05 | 4.5 | pass | text on the thread background |
| ink `#141B33` | surface `#FFFFFF` | 17.01 | 4.5 | pass | text in a site bubble |
| ink `#141B33` | mine `#FFE9A6` | 14.14 | 4.5 | pass | text in the learner's bubble |
| ink-2 `#475069` | bg `#EEF1F8` | 7.09 | 4.5 | pass | secondary text on the background |
| ink-2 `#475069` | surface `#FFFFFF` | 8.02 | 4.5 | pass | secondary text in a bubble |
| ink-2 `#475069` | mine `#FFE9A6` | 6.67 | 4.5 | pass | secondary text in the learner's bubble |
| white `#FFFFFF` | primary `#2F45C5` | 7.56 | 4.5 | pass | primary button label |
| primary `#2F45C5` | surface `#FFFFFF` | 7.56 | 4.5 | pass | links in a bubble |
| primary `#2F45C5` | bg `#EEF1F8` | 6.68 | 4.5 | pass | links on the background |
| primary-dark `#22339A` | tint-primary `#E3E8FF` | 8.59 | 4.5 | pass | text on a primary tint |
| white `#FFFFFF` | record `#C2331A` | 5.55 | 4.5 | pass | icon on the record button |
| white `#FFFFFF` | green `#156B4A` | 6.49 | 4.5 | pass | done badge label |
| green `#156B4A` | surface `#FFFFFF` | 6.49 | 4.5 | pass | done text in a bubble |
| ink `#141B33` | tint-green `#DDF1E6` | 14.42 | 4.5 | pass | text on a green tint |
| ink `#141B33` | sun `#FFC94D` | 11.11 | 4.5 | pass | text on the milestone yellow |
| white `#FFFFFF` | night `#1B2247` | 15.37 | 4.5 | pass | text on the dark top bar |
| sun `#FFC94D` | night `#1B2247` | 10.04 | 4.5 | pass | accent on the dark top bar |
| edge `#7A8299` | surface `#FFFFFF` | 3.83 | 3.0 | pass | control borders in a bubble |
| edge `#7A8299` | bg `#EEF1F8` | 3.39 | 3.0 | pass | control borders on the background |
| mine-edge `#8A6A00` | mine `#FFE9A6` | 4.21 | 3.0 | pass | borders inside the learner's bubble |
| focus `#B3270F` | bg `#EEF1F8` | 5.78 | 3.0 | pass | focus ring on the background |
| focus `#B3270F` | surface `#FFFFFF` | 6.53 | 3.0 | pass | focus ring on a bubble |
| line `#D5DAE8` | bg `#EEF1F8` | 1.24 | - | n/a | decorative dividers, no requirement |

**Voice.** "Hola, Carolina. Ayer dijiste esto:" · "Eso es. Lo entendiste al oído." · "No te escuché bien. Fue
el micrófono, no tú. Sigamos." · "Ayer no anotaste nada. No pasa nada: hoy seguimos." · "Te digo la verdad:
esta página y ChatGPT ayudan, pero no alcanzan solos."

### C · Álbum

**Idea.** The site is a sticker album drawn in the same language as the avatars: flat colour, a dark ink
outline and a hard shadow. Every lived moment is a sticker stuck in with the learner's own words; the moments
still to come are named, empty slots, so they are recognised when they happen. The avatar stands at the centre
and wears what the learner earns and lives. It is the warmest and most energetic of the three, and the one
that has to work hardest not to look like a children's game.

**Type.** Bricolage Grotesque (SIL OFL 1.1) for headings, buttons and English sentences, fallback `"Arial
Rounded MT Bold", ui-rounded, system-ui, sans-serif`. Nunito (SIL OFL 1.1) for text, fallback `ui-rounded,
"SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.

| Step | Size | Use |
|---|---|---|
| display | 38 to 64 px (`clamp`) | landing headline |
| h1 | 32 px, 40 px from 600 px | page title |
| en | 28 px, 34 px from 600 px | English target sentence |
| h2 / h3 | 26 px / 22 px | card titles |
| lead / body | 20 px / 18 px | text, weight 500, line height 1.5 |
| min | 16 px | labels and tags |

**Spacing** 4, 8, 12, 16, 24, 32, 48, 64 px. **Radius** 10 px (tags), 16 px (buttons), 24 px (stickers), pill.
Outline 2.5 px and a 4 px hard shadow on everything that can be pressed. Rule of this direction: text is always
ink; white is used only on ink.

**Palette and contrast**

| Foreground | Background | Ratio | Needs | Result | Use |
|---|---|---|---|---|---|
| ink `#17203A` | bg `#FFFAF2` | 15.50 | 4.5 | pass | body text on the page |
| ink `#17203A` | surface `#FFFFFF` | 16.10 | 4.5 | pass | text on a sticker card |
| ink-2 `#434B63` | bg `#FFFAF2` | 8.33 | 4.5 | pass | secondary text on the page |
| ink-2 `#434B63` | surface `#FFFFFF` | 8.66 | 4.5 | pass | secondary text on a card |
| ink `#17203A` | coral `#FF6B4A` | 5.72 | 4.5 | pass | primary button label (ink, never white) |
| ink `#17203A` | yellow `#FFC94D` | 10.52 | 4.5 | pass | text on yellow |
| ink `#17203A` | mint `#8CC7A6` | 8.31 | 4.5 | pass | text on mint |
| ink `#17203A` | sky `#CFDCFF` | 11.76 | 4.5 | pass | text on sky |
| ink `#17203A` | blush `#FFCFC2` | 11.47 | 4.5 | pass | text on blush |
| ink `#17203A` | cream `#FFF1DC` | 14.47 | 4.5 | pass | text on cream |
| ink-2 `#434B63` | cream `#FFF1DC` | 7.78 | 4.5 | pass | secondary text on cream |
| ink-2 `#434B63` | sky `#CFDCFF` | 6.32 | 4.5 | pass | secondary text on sky |
| ink-2 `#434B63` | blush `#FFCFC2` | 6.17 | 4.5 | pass | secondary text on blush |
| white `#FFFFFF` | ink `#17203A` | 16.10 | 4.5 | pass | label on ink buttons and the nav |
| yellow `#FFC94D` | ink `#17203A` | 10.52 | 4.5 | pass | active tab on the ink nav |
| blue `#2B49C8` | bg `#FFFAF2` | 6.99 | 4.5 | pass | links on the page |
| blue `#2B49C8` | surface `#FFFFFF` | 7.27 | 4.5 | pass | links on a card |
| green `#12694A` | surface `#FFFFFF` | 6.68 | 4.5 | pass | done text on a card |
| brick `#B5361C` | surface `#FFFFFF` | 5.98 | 4.5 | pass | attention text on a card |
| ink `#17203A` | bg `#FFFAF2` | 15.50 | 3.0 | pass | outlines of every control |
| focus `#2B49C8` | bg `#FFFAF2` | 6.99 | 3.0 | pass | focus ring on the page |
| white `#FFFFFF` | coral `#FF6B4A` | 2.82 | - | n/a | NOT used: white on coral fails |
| ink `#17203A` | sand `#F1E2C8` | 12.62 | 4.5 | pass | text on an empty slot |

**Voice.** "¡Hola, Carolina!" · "¡Eso es! Lo entendiste al oído." · "El micrófono no captó bien. No fuiste tú.
Sigamos." · "¡Lámina nueva! Esto vale más que cualquier número." · "La parte honesta: esta página y ChatGPT
ayudan, pero no alcanzan solos."

## Views (thirteen per direction)

`01-landing`, `02-calibration`, `03-about-you`, `04-home`, `05-lesson-listen`, `06-lesson-speak`,
`07-lesson-end` (with the ChatGPT hand-off), `08-tutor-note`, `09-log` (daily log and milestones),
`10-milestone` (the moment itself), `11-progress`, `12-avatar`, `13-profile` ("Lo que sé de ti").

The mock learner is Carolina, 27, from Valparaíso, who likes cooking, on day 6 with two lessons done. The mock
data had to pick values the product has not decided; these are illustrations, not decisions:

- The hand-off appears after lesson 3. The debate papers say lesson 5 or 6, earlier for a returning learner.
- Unlock rules follow `assets/avatars/manifest.json` at commit `67f2e64`, including the new lived-moment items.
  Streak rules are worded "7 días con inglés" because the habits paper rejects broken streaks; the manifest
  still says consecutive days. Somebody has to settle that.
- "Why it is free" on the landing page says only "Gratis. Sin tarjeta, sin contrato y sin anuncios." The
  competition report warns that free can look suspicious without an explanation; the owner should word one.
- The interface says "tú" throughout. Some Chileans of 60 expect "usted" from a stranger. Ask him.
- Item names come from the manifest ("jockey", "humita", "ampolleta"). They are ordinary Chilean words, not
  slang; everything else is neutral Latin American Spanish with no idioms.

## Rules shared by all three

### Breakpoints and layout

Mobile first, sized in `rem`, so the reader's text size moves the breakpoints too.

| Range | Devices | Layout rule |
|---|---|---|
| under 600 px | every phone in portrait | One column. Navigation at the bottom, sticky. In a lesson the navigation is hidden and one action is docked at the bottom. Gutters 16 to 20 px. |
| 600 to 1023 px | large phones in landscape, iPad portrait | Still one reading column (44 to 46 rem), larger gutters and type steps. Secondary blocks go two-up where they are short (stats, moments, choices). Navigation stays at the bottom, centred. |
| 1024 to 1279 px | iPad landscape, small laptops | Navigation moves to the left side (13 to 19 rem). Content in two columns: the main task and its context (week, moments, next unlock). Lesson steps split into "prompt" and "answer" columns. |
| 1280 px and up | laptops, desktops | Wider side column and margin; B gains a third pane. |
| 1440 px and up | large desktops | The app stops growing (90 rem) and is centred; type does not scale further. |

Other rules: no fixed heights; `min-height: 100dvh` with a `100vh` fallback; bottom bars are `position: sticky`
and padded with `env(safe-area-inset-bottom)`; every grid track is `minmax(0, …)` so long words cannot push the
page sideways; the viewport meta never disables zoom.

### Accessibility for an older reader (a requirement, not a mode)

There is no "senior mode": the defaults are the accommodation, as `docs/debate/two-learners.md` argues.

- **Text:** body 18 px, English sentence 24 to 28 px on a phone, nothing under 16 px anywhere, on any screen.
  Inputs are 18 px or more, so iOS does not zoom on focus.
- **Targets:** every control is at least 48 x 48 px with 8 px or more between neighbours; primary buttons are
  52 to 56 px tall, the microphone 72 to 112 px.
- **Never colour alone:** selected chips and choices change border weight or fill *and* show a tick; a correct
  answer has a tick and words; week days use a tick or a star inside the shape; locked items have a padlock, a
  dashed border and the rule in words; the current tab has a shape or bar and bold text; the lesson stepper
  always says "Paso 2 de 6".
- **Contrast:** every text pair meets WCAG AA (4.5:1; the tables are on each `system.html` and are produced by
  `tools/contrast.py`, which exits non-zero on a failure). Control borders and focus rings meet 3:1.
- **Settings**, all in "Lo que sé de ti" and asked once in the 20-second calibration: Letra (normal 18 px,
  grande 21 px, muy grande 25 px: the whole interface scales, not only the text), Más contraste (also follows
  `prefers-contrast: more`; a `forced-colors` rule keeps shapes visible), Menos movimiento (also follows
  `prefers-reduced-motion`), audio speed, Spanish always or on tap, microphone or "lo dije en voz alta".
- **Zoom:** readable at 200% browser zoom on desktop and with a 200% text size on a 375 px phone without
  horizontal scrolling (rendered and checked; words hyphenate only at the two large text settings).
- **Motion:** two small animations exist (the microphone pulse and the milestone stamp). Both stop under either
  motion switch. Nothing moves on its own otherwise.
- **Blame:** the microphone states say the microphone failed, never the person, and "lo dije en voz alta" is
  always one tap away.
- **Markup:** English is marked `lang="en"` so a screen reader switches voice; icons are hidden from assistive
  technology unless they carry meaning; the avatar stack has one label.

## Comparison against the two first users and the north star

| | A · Cuaderno | B · Conversa | C · Álbum |
|---|---|---|---|
| **She** (young adult, left a generic academy) | Reads as serious and private, the opposite of an academy with a sales team. Risk: plain. | "Ayer dijiste…" lives naturally in a thread; follow-up is visible. Feels current. | The most rewarding at first sight. Risk: looks like the apps she already dropped. |
| **He** (about 60, phone, non-technical) | Most legible type, calm pages, the same four places every day. More reading per screen than the others. | The interaction he already knows from his messages; the next action is always in the same spot. But the thread grows, and on a small phone the bar, composer and tabs take over 40% of the screen. | Largest targets, and buttons that look like buttons. Risk: he may read stickers and a dressed-up cat as childish; busiest screens of the three. |
| **North star: lived moments** | Strongest for "in their own words" and for celebrating without being childish: a dated stamp and a quoted sentence. | Weakest: a moment is one more message, even when pinned. | Strongest for "named in advance so they recognise it": the empty slot. Risk: "2 de 6" turns moments into a set to complete, which invites claiming them. |
| **Honest progress** | A page of what you did; counts sit in text. | Fine, but stats inside a chat feel like a report from someone. | Big coloured numbers look like scores even when they are not. |
| **Speaking every lesson** | Clear, conventional. | Best: the microphone never moves and the recording is a familiar voice note. | Biggest button; the stage colour tells listening from speaking at a glance. |
| **ChatGPT hand-off and the note** | Three numbered steps, each with its own button. | One button copies and opens; pasting the note is literally sending a message. Best fit. | Three steps; the note is "stuck" into the album. |
| **Avatars and unlocks** | Works: stickers on a notebook. The art style differs from the page, on purpose. | Always present but small. | Native: same drawing language, avatar at the centre. |
| **What it asks of the build** | Least: document layout, two font families. | Most: thread state, scroll anchoring, a composer that survives the on-screen keyboard. | Middle: many composed avatars per screen, more art direction per new item. |

## Recommendation

**Build on A (Cuaderno), and take two things from the others.**

1. From C, the **named empty slots** for moments, in A's calm drawing, without the "2 de 6" counter. It is the
   best answer in the set to "name them in advance so learners recognise them".
2. From B, the **fixed place for the microphone** (docked at the bottom during a speaking step), the learner's
   recording shown as a **voice note** they can replay, and the **single "copiar y abrir ChatGPT" button**.

Four views of this blend are drawn in `r/` (speaking step, moments, recording a moment in three taps, lesson
end with one hand-off button). They reuse A's stylesheet and add about sixty lines.

![Recommendation](screens/overview-r.png)

Reasons, in order of weight:

- The north star is a remembered moment in the learner's own words. A is the only direction whose whole form is
  a record of what the learner said and lived; the diary is the product, not a tab of it.
- For the older user it is the safest: the most legible faces (Atkinson Hyperlegible was drawn for low vision
  and tells I, l and 1 apart, which matters when learning to read English), the calmest screens, and the same
  layout every day.
- It carries honesty best. No direction shows scores, but A is the one where their absence does not look like
  something missing.
- It is the cheapest to build well and the most forgiving of content that is not written yet.

C is the direction to choose instead if the first sessions with both users show that the avatar is what brings
them back; it is the most appealing at a glance and the owner should expect to like its pictures most. B is the
direction with the best single interactions and the highest build risk; I would not take it whole.

## Weakest parts, and what I am unsure of

- **A may be too quiet.** It has little delight in the first minute. The borrowings are meant to fix that, and
  `r/` shows four views of the blend, but the other nine views were not redrawn and nobody has used it.
- **Whether a 60-year-old man enjoys or resents the avatar** is unknown, in every direction. A keeps it at the
  edge; C bets on it.
- **B's chat form promises a conversation the site does not have.** The learner cannot type a question and get
  an answer here; the tutor lives in their ChatGPT. A user may expect otherwise.
- **C's lesson end and home are dense.** They pass every automated check and still look busy.
- **Recording a moment is drawn once only**, in the recommended blend (`r/r3-capture.html`: say it in your own
  words, where, when). Directions B and C show the "Me pasó" button and the saved moment, not the taps between.
- **States are thin.** Loading, offline, empty first day, errors, the microphone permission prompt and denial,
  and a returning learner after weeks away are not mocked. The four speaking states are on `system.html` only.
- **No dark theme.** Only the high-contrast variant exists.
- **Colour-blind simulation was not run.** The designs do not rely on colour, but nobody looked through a filter.
- **No screen reader was used.** Roles and labels in the mock-ups are indicative.
- **Phone landscape is the tightest case** for all three (sticky bars on a 390 px tall screen); it renders
  without overflow but leaves little room. See the `iphone-landscape` renders.
- **Desktop at 1920 px** is correct but not designed with care: the app is a centred 1440 px block.

## What was verified, and what was not

`tools/shots.js` renders every view of every direction with Playwright's Chromium and its device descriptors:
iPhone SE 3rd gen (375 x 667), iPhone 16 Pro Max (440 x 763 visible), Galaxy A55 (480 x 1040), iPad 7th gen
portrait (810 x 1080) and landscape (1080 x 810), and desktop at 1280 x 800 and 1920 x 1080. For five key views
it also renders: Letra muy grande, Más contraste, a 200% text size, a 320 px wide screen, desktop at 200% zoom,
iPad mini landscape (1024 px, exactly on a breakpoint) and a phone in landscape. That is 294 + 105 renders,
plus 28 for the four recommended views.

Each render is audited in the page (results in `screens/audit.json`): content wider than the device, any element
past the screen edge, any control under 48 x 48 px, any text under 16 px, any text whose contrast against its
computed background is under AA, broken images and script errors. The last run reports **no findings**. The
first runs did: a field pushing the page 61 px wide, a 43 px target, a link at 3.75:1 on mint, grids that would
not shrink, week rows and audio controls that broke at 200% text. I also looked at contact sheets of the phone,
tablet and desktop renders and moved the microphone above the fold on the small iPhone, fixed a tablet-landscape
margin that wrapped one word per line, and a class clash that shrank a tile.

What the audit does not see: text over gradients (there is almost none), meaning, tone, and anything that needs a
finger.

**Only Chromium emulation was available.** Emulation sets the viewport, pixel ratio, touch and user agent. It is
not Safari, not Firefox, and not a phone. Not verified: real Safari on iOS and macOS, Firefox, Samsung Internet,
font rendering outside this Linux machine, and every speech and audio feature (the mock-ups draw them).

### Test these on real devices before trusting the design

1. **Safe areas and the notch.** Bottom bars use `env(safe-area-inset-bottom)` with `viewport-fit=cover`. Check
   the home indicator does not cover the tabs or the docked button, and landscape with the notch at the side.
2. **`100vh` on mobile Safari.** The shells use `min-height: 100dvh` with a `100vh` fallback. On iOS before
   15.4 there is no `dvh`; check the bottom bar is not hidden behind the toolbar, and that nothing jumps when
   the toolbar collapses.
3. **Sticky bars and the on-screen keyboard.** The name field and B's composer field: iOS does not resize the
   layout viewport, so a sticky bottom bar can end up under the keyboard or floating mid-screen.
4. **Input zoom.** Inputs are 18 px or larger; confirm no zoom on focus in iOS, also with "Letra" at normal.
5. **The reader's own text size.** `text-size-adjust: 100%` is set to stop iOS inflating text in landscape. On
   Android it may also switch off Chrome's text-scaling setting, which an older user may rely on. Test both
   values on his phone before keeping it.
6. **Speech recognition by browser.** Chrome on Android sends audio to Google; Safari on iOS has a prefixed
   version that depends on dictation being on; Chrome on iPhone and Firefox have had none; Samsung Internet is
   unknown here. The design assumes it can be absent: "lo dije en voz alta" must be a complete path.
7. **Recording and playback.** MediaRecorder gives different formats on Safari and Chrome; the day-1 recording
   must play back on the same phone months later. Check audio plays with the iPhone's silent switch on, and
   that the first play needs no second tap.
8. **Clipboard.** "Copiar mi clase" then opening ChatGPT from one tap, and "Pegar lo que copié": iOS shows its
   own paste confirmation, Firefox on Android cannot read the clipboard. The manual long-press path must work.
9. **In-app browsers.** A link opened from a messaging or social app runs in a web view where the microphone
   and Google sign-in are often blocked. Both first users will probably arrive that way.
10. **Fonts.** Variable fonts at in-between weights (650, 750) on older Android; the flash when the web font
    replaces the system font; Spanish hyphenation at the large text settings, which depends on the platform.
11. **Performance on a mid-range Android**, mostly for C: an album or item grid stacks 3 to 6 SVG layers per
    avatar and can reach a hundred image requests.
12. **Newer CSS**: `text-wrap: balance`, `dvh`, `:focus-visible`, `aspect-ratio`, flex `gap`. All degrade without
    breaking layout, but check the oldest iPhone in the family.

## What each direction would require from the tech stack

No stack is chosen here. These are the demands each direction makes on whatever is chosen.

**All three:** theming with CSS custom properties and `rem`; reader settings stored in the profile and applied
as attributes on `<html>` before first paint (no flash of the wrong size); self-hosted WOFF2 fonts with the OFL
text; an avatar component that stacks SVG layers from the manifest; audio playback of lesson sentences; optional
speech recognition behind a feature check; local recording storage; clipboard write and, where allowed, read.

**A · Cuaderno:** the least. Pages are documents; it works as server-rendered pages or as a single-page app.
Four font files (about 178 kB; the two italics could be dropped for about 90 kB less). The stamp is SVG text on
a path and needs the font loaded or the text outlined.

**B · Conversa:** client-side thread state; appending messages with the scroll pinned to the latest; restoring
position on return; paging or virtualising the history by day; `aria-live` announcements for new messages; a
composer that changes content per step and copes with the on-screen keyboard (`visualViewport`). One font file
(40 kB). The one-tap "copy and open" depends on browser rules for clipboard writes followed by navigation.

**C · Álbum:** two font files used heavily at display sizes (about 120 kB with the italic); avatar compositing
that is cheap when twenty appear on one screen (inlined or pre-composed, not a hundred requests); small
transforms and one entrance animation; and an ongoing cost in art direction, because every new item and moment
needs a sticker that holds up at 80 px.

## Artwork, icons, fonts and names

- **Icons:** 45 original line icons drawn for these mock-ups (`tools/common.py`, `ICONS`), 24 px grid. No icon
  set was copied. The stamp (A) and the starburst (C) are original SVG.
- **Avatars:** copied unchanged from branch `assets/avatars` at `67f2e64` into `assets/avatars/` so the mock-ups
  can show the real art; see `assets/avatars/SOURCE.md`. Original work of this project.
- **Fonts:** five families, all SIL Open Font License 1.1, self-hosted from `fonts/`; names, copyright holders
  and licence texts are in `fonts/LICENCES.md` and `fonts/OFL-*.txt`. System fallbacks are in each stylesheet.
- **Brands:** no logos or brand assets are used. "ChatGPT" and "Google" appear only as words. The real
  "Continuar con Google" button will have to follow Google's sign-in branding rules; the mock-ups show a plain
  button on purpose. Speech bubbles and voice notes in B use this project's own colours and shapes.
- **No emoji** are used as icons: they render differently on every system.

## Regenerating

```
python3 design/tools/build.py          # writes a/, b/, c/ and r/ from the dir_*.py templates
node design/tools/shots.js --variants  # renders and audits everything; add a b c or --only=04-home to narrow
python3 design/tools/compress.py       # 256-colour PNGs, about a third of the size
node design/tools/overview.js <dir>    # the three overview pictures
python3 design/tools/make_index.py     # the review page
python3 design/tools/contrast.py       # contrast tables; fails on any pair under its minimum
```

The generator exists only so the `<head>` and navigation are not typed thirty-nine times; the output is static
and is what should be reviewed. The screenshots are about 45 MB; they can be dropped from the branch once a
direction is chosen, since one command brings them back.
