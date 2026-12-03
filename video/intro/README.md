# Intro animation ("the video")

The 35 s silent explainer of `../storyboard-final.md`, built as a live in-page animation: no video file, no
dependencies, no build step, no external request. One clock drives about 160 Web Animations of the same length, so
`seek(t)` is exact; only `transform` and `opacity` are animated.

## Embed

```html
<link rel="stylesheet" href="video/intro/intro.css">
<div id="intro"></div>
<script src="video/intro/intro.js"></script>
<script>YaEntendiIntro.mount(document.getElementById('intro'));</script>
```

Put it between the headline and the page's main button. Keep the two scripts right after the container and not
deferred: the component then exists before the content below it is laid out, so nothing jumps. (Alternative:
`<div data-yei-intro></div>` is mounted automatically on `DOMContentLoaded`, with a layout shift.)

- `mount(el, {autoplay: false})` returns `{play(), pause(), seek(seconds), beat(0..9), time, playing, destroy()}`.
- Layout follows the container, not the device: under 640 px wide it is the picture with a caption band below;
  from 640 px it is steps and caption on the left and the picture on the right. Maximum width 60 rem.
- Look: it reads the page's tokens when they exist (`--paper`, `--sheet`, `--ink`, `--marker`, `--elsewhere`,
  `--font-read`, `--font-ui`, and `--yei-intro-accent` for the button colour) and falls back to the storyboard's
  palette. Every class starts with `yei-`.
- Text: the lesson phrases, topic names, note labels and button labels are copied from `origin/main`
  (`content/lessons/formula1-1.json`, `content/catalogue.json`, `content/handoff.json`, `index.html`) into the `C`
  object at the top of `intro.js`. There is no generator yet: when those files change, change `C`.
- `demo.html` shows it in place. Debug: `?t=12` (seconds), `?beat=3`, `?autoplay=0`.

## Behaviour

Starts when half of the picture is visible, pauses off-screen and in a hidden tab, restarts from the first frame
after a pause longer than 30 s, loops (the last frame is the first). Controls: play/pause, from the start, previous
and next step (all buttons, keyboard reachable); tapping the picture also pauses; the ten-segment bar shows
progress and jumps to a beat on click. With `prefers-reduced-motion` nothing moves: the poster is shown and the
visitor steps through ten stills. With `Save-Data` it waits for "Ver cómo funciona". The figure has an
`aria-label` describing the flow, the ten captions are real text in the DOM, and manual steps are announced.

## Size

| File | Bytes | Gzip |
|---|---|---|
| `intro.js` | 35 919 | |
| `intro.css` | 11 208 | |
| Both | 47 127 | 14 101 |

## Verified (Playwright, bundled Chromium only)

- 14 points of the timeline (all ten beats plus transitions and the loop end) at 375 × 812, 768 × 1024 and
  1280 × 800, looked at one by one; four at 320 px; three at 150 % root text size. No console errors or warnings.
- Autoplay starts, pauses when scrolled away, resumes on return; Tab reaches the buttons, Enter pauses, the next
  button steps and announces the caption.
- The component's height is identical on all ten beats (no page jump); no horizontal overflow at 320 px.
- Animated properties are only `transform` and `opacity`.
- `reducedMotion: 'reduce'`: no running animation, poster shown, stepping works.

## Not verified

- Real phones, Safari and Firefox. Risks: container queries need Safari 16+; without them the portrait layout is
  used at every width. Frame rate on a cheap Android phone was not measured (about 160 small composited layers).
- The page's real fonts: the test machine has only DejaVu, which is wider than most. The flying "I like" measures
  its two positions at mount and again when fonts finish loading, but other spacing was tuned by eye on DejaVu.
- A screen reader, and the `Save-Data` path.
- The real landing page: it is being rewritten, so the embed was tried only in `demo.html`.

## Different from the storyboard

- Paused state: previous/next buttons and a ten-segment bar, not ten dots (larger targets on a phone).
- Shot 1's arrow appears dash by dash (opacity) instead of being drawn, to stay within transform/opacity.
- Card to card changes (2 to 3, 6 to 7) are cross-fades, not growth or dissolve morphs.
- Shot 8a: the cat hops when the words come into focus; the ears do not move on their own.
- "Gatos y mascotas", not "Mascotas": that is the catalogue's current name.
- No MP4 export, no link-preview image, no content generator or CI check (storyboard sections 8.2, 8.5, 8.6).
