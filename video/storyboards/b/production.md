# Storyboard B: production

## Technique

**Ship it as a live animation in the page, not as a video file.** HTML and CSS for the scenes, the project's
own SVG for the cat, and one small script that plays a timeline with the Web Animations API. No library.

Reasons, in order of weight:

1. **Captions are real text.** Crisp at any size, they follow the user's font-size setting, and a screen reader
   can read the five steps. A video file burns text into pixels.
2. **Size.** See the table below: about a twentieth of the video file.
3. **Portrait and landscape are one build.** The same DOM rearranges with a container query (rail and caption
   band in portrait, list column in landscape). A video file needs two encodes and a `<picture>`-style switch.
4. **It can be paused and stepped.** Tapping the stage pauses; tapping a dot on the rail jumps to that step.
   For the older viewer this turns a 36-second film into five cards read at his own pace.
5. **It stays in sync with the page** (last section).

A video file is still produced from the same timeline, for places where a page cannot run (WhatsApp, social
posts, a presentation). The landing page never downloads it.

### How it is built

- `video/intro/timeline.json`: the eleven shots with start, end, caption and step number. It is today's
  `frames/shots.js` promoted to data.
- `video/intro/intro.css` and `intro.js`: scenes as plain elements; every motion is `transform` or `opacity`
  only (cheap on old phones, no layout work), 150 to 500 ms, ease-out.
- The timeline exposes `seek(ms)`, `play()`, `pause()`. Everything on screen is a pure function of the current
  time, so any frame can be drawn on demand. That is what makes capture and testing exact.
- Capture for the video file: Playwright opens the page at 720 × 900, calls `seek(i * 1000 / 30)` for 1,080
  frames and screenshots each one; ffmpeg encodes them. No screen recording, so no dropped frames and the same
  bytes on every run.

## Format and size

| Deliverable | Format | Expected size | Basis |
|---|---|---|---|
| Live animation (what the page loads) | inline HTML + CSS + JS + the cat's SVG layers | 30 to 45 kB gzipped, no extra request if inlined | Sketch source is 28 kB uncompressed for all eleven scenes; the five avatar SVGs are 4.2 kB |
| Poster | none: it is the animation's initial HTML | 0 extra | |
| Video file, portrait 720 × 900, 30 fps, 36 s, H.264 MP4, `+faststart`, no audio track | `.mp4` | 0.7 to 1.2 MB | Measured floor: the eleven sketch frames as a static slideshow encode to 420 kB (x264, CRF 26). Motion and sharp text add to that |
| Video file, landscape 1280 × 720 | `.mp4` | 0.8 to 1.4 MB | Same reasoning |

Budget if the jury prefers shipping the video file on the page instead: 800 kB for portrait. To meet it, drop
to 540 × 675 and 24 fps before lowering quality, because caption edges are the first thing compression ruins.
VP9 did not beat H.264 on this flat, text-heavy material in my test (560 kB against 420 kB), so one MP4 is
enough.

## Keeping captions legible

- One caption per shot, fixed position, on a solid ink band (`#17203a`) with warm white text (`#fffaf2`):
  contrast about 15:1. Never text over a moving picture.
- Portrait: 21.5 px bold at a 390 px wide stage (5.5% of the width), two lines at most. It scales with the
  stage, with a floor of 18 px, the size the content plan sets for everyone.
- Landscape: 38 px bold in the left column.
- At most 12 characters per second on step shots; the caption is up for the full shot and does not animate.
- Text inside the scenes (chips, bubbles) is support only. The video must make sense reading the captions
  alone, and also reading none: rail position, colours and direction of movement carry the order of events.
- In the video file the captions are burned in from the same text, at the same sizes. Check on a real phone at
  arm's length before accepting any encode.

## Embedding

```html
<section class="intro" aria-label="Cómo funciona: tu primera clase en cinco pasos">
  <ol class="intro-steps">…the five steps, real text: this is the poster…</ol>
  <div class="intro-stage" aria-hidden="true">…scenes…</div>
  <p class="intro-caption">Así funciona, en cinco pasos.</p>
  <button class="intro-pause" aria-label="Pausar la animación">…</button>
</section>
```

- Placed between the headline and the main button. Portrait stage is 4:5 so that on a 390 × 844 phone the
  headline, the whole video and the button are all in the first screen (see the "page" cell of the contact
  sheet). A full-screen 9:16 video would push the button out of sight.
- `aspect-ratio` is set in CSS, so nothing shifts when the script starts.
- The script is deferred. Before it runs, and if it never runs, the visitor sees the poster.
- It starts when at least half of the stage is visible (`IntersectionObserver`) and pauses when scrolled away
  or when the tab is hidden, so it costs no battery off screen.
- A visible pause button is required: content that moves for more than five seconds must be pausable
  (WCAG 2.2.2). Tap on the stage does the same.
- The scenes are `aria-hidden`; the ordered list is the accessible version of the whole thing.

## Reduced motion

With `prefers-reduced-motion: reduce` nothing plays by itself and nothing slides or pulses. The visitor sees the
poster: title, cat, five steps. Each row is a button; pressing it swaps in that step's still frame and caption
with no transition. That is the same content, at the visitor's pace, and it is also what a visitor on a very
slow connection gets until the script arrives.

## Staying in sync when the real page changes

The README says the real design (typography, colours, views) is decided in a planning round that has not
happened yet. So the video must be cheap to re-skin:

1. **Same tokens.** The animation uses the page's CSS custom properties (`--ink`, `--accent`, `--bg`, the font
   stack, the radius). A palette or font change reaches the video with no edit.
2. **Same component classes** where they exist (chip, button, card). The scenes are simplified replicas of
   components, not screenshots, so moving a button on the real page does not make the video wrong.
3. **Strings come from the content files.** The phrase, its Spanish and its respelling are read from
   `content/lessons/formula1-1.json` at build time; the button label from the page; the moment's wording from
   the milestone list. The example topic is one constant: changing it to cats is a one-line edit.
4. **A check in CI.** A small test fails when a string the video shows no longer exists in its source (for
   example, if "Abrir mi clase en ChatGPT" is renamed), and re-renders the eleven key frames to PNG so a
   reviewer can compare them with the page in one glance.
5. **The video file is an output**, rebuilt by the same CI job when the timeline or the tokens change. Nobody
   edits it by hand.

What this does not solve: if the flow itself changes (for example the hand-off stops being copy and paste, or
the log stops being two taps), a shot has to be redrawn. Shots are independent, about two to three hours each.

## Effort

For one developer who knows the page, working days:

| Part | Days |
|---|---|
| Timeline engine with `seek`, the stage, rail and caption, portrait and landscape | 1 |
| Eleven scenes with their motion | 1.5 |
| Poster markup, reduced motion, pause and step controls, visibility handling | 0.5 |
| Capture script and encodes, CI check | 0.5 |
| Showing it to the two first users, fixes | 0.5 |
| **Total** | **4** |

## The riskiest part

**Step 3, the ChatGPT section**, for three separate reasons:

1. **Comprehension.** It asks a viewer who may not know what ChatGPT is to understand, in 13.5 silent seconds,
   that he leaves the site, talks to a voice in another app, and brings a text back. If the two first users do
   not get it from the sketch frames alone, the video has failed at the one thing the owner asked for. Test
   this with the contact sheet before building anything.
2. **Truth.** The shots show a tutor that greets by name, speaks Spanish and teaches one phrase at a time. That
   is what the script asks for, but the content plan's own test 1 (does ChatGPT's voice obey the script on a
   real phone?) has not been run. The video must be built after that test, and redrawn if the real behaviour
   differs.
3. **The name.** Using the word "ChatGPT" without the logo is the honest option, but the owner should read
   OpenAI's current brand guidelines before the page is public.

Second risk: length. Thirty-six seconds is long for the top of a page. The poster, the rail and the pause and
step controls are there so that the video still works for someone who gives it five seconds.
