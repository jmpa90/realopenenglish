# Storyboard A: production

## Recommendation: ship it as a live animation, keep a rendered video as a by-product

The piece is flat shapes, real text and seven avatar layers that already exist as SVG. A video file would turn
all of that into pixels, and the captions are the part that must stay sharpest.

| | Live animation (proposed) | Video file only |
|---|---|---|
| Captions | Real text in the page's font: sharp at any size, can be made larger, read by screen readers, editable without re-rendering | Baked in; soft on some screens; a typo means a re-render |
| Portrait and landscape | One component, two layouts in CSS | Two files |
| Weight | About 20 to 30 kB compressed, no extra requests (estimate, see below) | About 0.8 to 1.6 MB for portrait alone (estimate) |
| First frame | Is the page itself at t = 0: no poster swap, no flash | Needs a separate poster image |
| Follows the page design | Uses the page's CSS variables and font directly | Re-render on every design change |
| Risk | Smoothness on slow Android phones; must be tested on a real one | Autoplay rules, weight on mobile data |

### Technique

- **Markup**: one `<figure class="intro">` with the picture block (inline SVG for the kitchen and the avatar
  layers, plain HTML for the cards) and one caption element. No canvas, no animation library.
- **Timeline**: a single list in JS, `[{at: 0, shot: 'moment'}, {at: 3.0, shot: 'today'}, …]`. A 30-line driver
  sets `data-shot` and `data-beat` on the figure from one clock (`performance.now()`), and CSS transitions and
  keyframes do the motion. Only `transform` and `opacity` are animated, so the compositor does the work.
  The driver can be given a fixed time (`?t=12.4`), which is what makes capture and testing exact.
- **Clock control**: starts when the stage is 50% visible (IntersectionObserver), pauses when it leaves the
  screen or the tab is hidden, and restarts from shot 1 after a long pause so nobody returns to the middle.
- **Content**: the phrase card reads phrase 1 of `content/lessons/formula1-1.json` at build time; the avatar
  layers and their order come from `assets/avatars/manifest.json`; step names and button labels come from the
  same strings the page uses.

### Sizes

Measured on the sketches in this folder:

- A sketch frame with the avatar inlined is 14 to 19 kB of HTML, 3.9 to 5.7 kB gzipped.
- The seven avatar layers the video uses (base, paw, bulb, cap, bandana, mug, microphone) are 1.7 kB gzipped
  together.
- `animatic.mp4` (780×976, 33 s, the sketch frames held with hard cuts, H.264 CRF 26) is 392 kB. It has no
  motion, so it is a floor for a video file, not a forecast.

Estimates, not measured:

- Live animation: 20 to 30 kB gzipped for markup, CSS, driver and art, inlined in the page.
- Rendered video with real motion: two to four times the animatic, so about 0.8 to 1.6 MB as H.264 at
  780×976, less as AV1 or VP9 in WebM. Budget to hold: 1.5 MB portrait, 2 MB landscape.

### The rendered video (by-product, same source)

`tools/capture` opens the page with Playwright at a fixed size, steps the clock in 1/30 s increments with
`?t=`, screenshots each step, and ffmpeg encodes MP4 (H.264, `+faststart`, no audio track) and WebM. Uses:
social posts and link previews, and a `<video autoplay muted loop playsinline poster>` fallback if a test shows
the live version stutters on common phones. The capture is deterministic, so CI can re-render it.

## Captions

- One caption per beat, at most two lines in portrait, at most 55 characters.
- 24 px bold at 390 px wide, scaling with the stage (`clamp`), ink `#17203a` on warm white `#fffaf2`: contrast
  about 15:1.
- Always on its own band under the picture (right column in landscape). Never over art, never moving. It changes
  by a 150 ms cross-fade.
- On screen at least 2.5 s and at least 0.4 s per word; the longest (11 words) stays 4.5 s.
- English inside the picture is limited to "I like", "Formula 1" and, in the strip, "my" and "Sundays". No
  caption is in English.
- The caption element is `aria-live="off"`; the figure has one `aria-label` that tells the whole story in a
  sentence, so a screen reader is not interrupted every four seconds.

## Embedding

```html
<figure class="intro" aria-label="Un día entiendes inglés sin darte cuenta. …">
  <!-- server-rendered state of t = 0: this is the poster -->
</figure>
```

- The t = 0 state is in the HTML, styled by CSS alone. It paints with the page, before any script runs, and it
  is what a visitor without JavaScript sees.
- The driver is inline and deferred, and starts only after first paint.
- Stage: `aspect-ratio: 4 / 5` up to about 700 px wide, `16 / 9` above. Both are container queries on the
  figure, so the hero can place it anywhere.
- `Save-Data` and `prefers-reduced-data`: stay on the poster and show a small "Ver cómo funciona" button.

## Reduced motion

With `prefers-reduced-motion: reduce` the driver does not start. The visitor sees the poster (shot 1), which
carries the promise, the name and "gratis". Below it, a "Ver paso a paso" control steps through the seven shots
as still images with their captions, one tap each, with no transitions. The same control is available to
everyone as pause and step, which also helps slow readers.

## Staying in sync with the real page

- **Colours, font, radii**: the animation uses the page's custom properties (`--ink`, `--accent`, …) and font
  stack. A palette change reaches it for free.
- **Cards are schematic on purpose.** They are simplified drawings of the page's cards, not screenshots, so a
  layout change does not make them wrong. What must match is the wording.
- **Wording**: every label in a card is imported from the page's strings, and the phrase from the lesson file. A
  small check in CI (next to `tools/validate_content.py`) fails when a string, a lesson phrase or an avatar item
  id that the video uses no longer exists.
- **What a person must re-check** when the product changes: the name and domain (the last caption is the name),
  whether the hand-off still goes to the learner's ChatGPT, the note's fields, and the milestone list.
- **Rendered video**: CI re-runs the capture when the animation, the tokens or the art change, and the output
  is compared with the committed poster to catch accidental changes.

## Effort

For one agent or developer, with review:

| Part | Days |
|---|---|
| Stage, timeline driver, captions, responsive layout, t = 0 poster state | 0.5 |
| Kitchen scene: wide version of the kitchen, doorway and TV, squiggle stream, avatar reactions (look up, ear lift) | 1 |
| The four product shots and their transitions | 1 |
| Reduced motion, step control, pause off screen, Save-Data | 0.5 |
| Capture script, MP4 and WebM, CI check for strings and items | 0.5 |
| Test on real phones (one slow Android), fix timing and sizes | 0.5 |
| **Total** | **4** |

New art needed beyond `assets/avatars`: the kitchen as a wide scene (the sketch re-draws `bg-kitchen` by hand),
the doorway with the TV, two avatar reaction poses or a simple head-tilt transform, and five small icons.

## The riskiest part

**Whether a first-time viewer reads the squiggles as "English I do not understand" and notices one of them
become a word, in three seconds, silently, on a small screen.** Everything else in the concept depends on it.
If it does not read, the video is a dog in a kitchen followed by four app screens.

How to find out cheaply before building: show `animatic.mp4` on a phone to five people, at least two of them
over 55, with one question afterwards: "¿Qué pasó en el video?" If fewer than four mention understanding
something in English, change the picture (for example a subtitle strip under the TV instead of a speech bubble)
before any animation work.

Second risk: the last beat depends on the working name. "Ya Entendí" is not final (`docs/decisions.md`). With
another name the story still works up to the bulb, but the closing line has to be rewritten and loses its
double meaning.

Third risk: smoothness of the live animation on slow phones. The rendered video is the fallback and comes from
the same source.
