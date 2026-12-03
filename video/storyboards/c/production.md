# Storyboard C: production

## 1. Technique: a live animation in the page, with a video file made from the same source

**Primary: HTML, CSS and inline SVG animated with CSS keyframes, shipped as part of the landing page.** Not a
video file.

Why this concept suits a live animation better than a video:

- It is flat shapes, text and a stack of small SVG layers. That is a few kilobytes as markup and hundreds of
  kilobytes as video.
- The captions are the content. As real text they are sharp at every screen density, follow the reader's text
  size, and cannot be blurred by compression.
- One markup serves portrait and landscape. The sketch already works this way: `sketch/frames.html` is one set
  of elements and two grids.
- It uses the page's own colours and the avatar art by reference, so it follows a redesign (section 6).
- No autoplay rules to fight: muted autoplaying video is blocked or shows a play button in iOS Low Power Mode
  and with data saving on; an animation is just the page.

**Secondary: an MP4 captured from that same page** with Playwright and ffmpeg, in 9:16 and 16:9, for sharing
(WhatsApp, social posts, link previews) and as a fallback if the owner prefers a `<video>` in the page after all.
It is an export, never edited by hand.

### How the timeline works

- Every animated element has one CSS animation of exactly 33 s, `linear`, `infinite`, and places its own
  movement inside it with keyframe percentages (shot 3 is 21.2 % to 34.8 %). All elements therefore share one
  clock, stay in sync for ever and loop without code.
- Only `transform` and `opacity` are animated, so the browser can run it off the main thread. The two effects
  that are not plain moves are done with opacity too: the chip "flying" into the phrase is one element moving
  along a path set by two CSS variables per layout; the day dots filling are 21 small fades.
- The keyframe percentages are generated from one list of shots (the `sketch/shots.js` of this folder, grown
  with element timings) by a small build script, so changing a shot's length is one number and nobody edits
  percentages by hand.
- The base state of the markup, with no animation applied, is shot 1 at 0.0 s. That makes the poster free:
  it is what exists before, without and after the animation.
- JavaScript is optional and small (about 40 lines): pause when the block leaves the screen
  (`IntersectionObserver` toggling `animation-play-state`), and the pause button of section 5.

### Capture, for the video file and for checks

Playwright opens the page at 720 × 1280 (and 1280 × 720), pauses every animation and steps time itself:

```js
for (let f = 0; f < 33 * 30; f++) {
  await page.evaluate(t => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), f * 1000 / 30);
  await page.screenshot({ path: `frames/${String(f).padStart(4, '0')}.png` });
}
// ffmpeg -framerate 30 -i frames/%04d.png -c:v libx264 -crf 24 -preset slow -pix_fmt yuv420p -movflags +faststart intro-9x16.mp4
```

Stepping time, instead of recording the screen, gives the same frames on every run and never drops one. The
sketch frames in this folder were rendered the same way, one still per shot (`sketch/render.js`).

## 2. Format and expected size

| What | Format | Expected size | Basis |
|---|---|---|---|
| Live animation | markup, CSS and inline SVG inside `index.html`; about 40 lines of JS | 35 to 45 kB raw, **8 to 12 kB gzipped**, no extra request, no font | Measured here: the sketch page is 22 kB raw; all 19 avatar SVGs it uses are 15.2 kB raw and 2.7 kB gzipped. Keyframes will add roughly as much CSS again |
| Poster | none: it is the unanimated markup | 0 | |
| Link-preview image | PNG 1200 × 630 from shot 1 | 60 to 90 kB | The 390 × 844 sketch frames are 70 to 85 kB each |
| Exported video, portrait | MP4 (H.264), 720 × 1280, 30 fps, no audio track | **0.5 to 1.0 MB** | An estimate. The floor is known: `animatic.mp4` here (the eight stills, 390 × 844, 10 fps) is 237 kB. Flat colour compresses well; small text needs a fairly low CRF to stay sharp |
| Exported video, landscape | MP4, 1280 × 720 | about the same | |
| Optional | WebM (VP9 or AV1) of each | about 60 % of the MP4 | Only if a `<video>` goes in the page |

The system font stack of the page is used (`ui-rounded`, system fonts), so text looks slightly different per
device, as the rest of the page does. The exported video bakes in whatever font the capture machine has; fix
that by loading one open font file in the capture step only.

## 3. Keeping captions legible

- One caption band, fixed place, fixed size, dark ink (`#17203a`) with warm white text (`#fffaf2`): contrast
  15.5 to 1. The highlighted short captions in yellow are 10.5 to 1.
- Size 25 px on a 390 px wide stage (6.4 % of the width), weight 800, set in container units with a floor:
  `font-size: clamp(20px, 6.4cqw, 34px)`. It never goes under 20 px, whatever the block's size.
- At most two lines and nine words. Each stays at least 0.4 s per word plus one second. Captions change with a
  0.2 s fade and never move.
- They are real text, so a reader who has enlarged text in the phone's settings gets larger captions. The band
  grows upwards and the stage gives up the space; the layout test in section 6 includes a run at 130 % text.
- Nothing essential lives only in the small print of the cards. Each shot is written so that the caption plus
  the picture is enough; the cards are there for people who look closer.
- English is always on a yellow marker, the reading guide always blue, Spanish plain. After shot 1 a viewer
  can tell the two languages apart without reading them.
- In the exported video the captions are part of the picture, at the same size. Because the export is 720 px
  wide and phones show it near that size, they stay sharp at CRF 24; this has to be checked by eye on a phone,
  not assumed.

## 4. Embedding in the page

The landing page today has a two-column hero whose right side is a tilted mock of a chat (`.mock` in
`index.html`). The animation replaces that mock.

```html
<figure class="intro" role="img"
        aria-label="Una persona dice qué le gusta, recibe su primera clase de inglés sobre eso,
                    la practica en voz alta, sigue por voz con su profe y un día entiende una palabra en una canción.">
  <div class="intro-stage" aria-hidden="true"> … animal, cards, caption band … </div>
  <button class="intro-pause" aria-pressed="false">Pausar</button>
</figure>
```

- **Phone, portrait:** full width under the headline, height `min(70svh, 150vw)`, so the page's own start
  button is still on the first screen under it. The stage is fluid: the animal and the cards are sized in
  container units and the middle zone absorbs the difference. The sketch frames are drawn at the full 390 × 844
  the brief asked for, which is the tallest case.
- **Desktop:** the right column of the current hero is about 430 px wide, so a 16:9 picture there would be
  240 px tall and unreadable. In that column the block uses the **portrait** composition at about 4:5. The
  landscape composition is for a full-width band under the headline, if the redesign has one, and for the 16:9
  export. The block chooses by its own shape with a container query, not by the device:
  `@container intro (min-aspect-ratio: 5/4) { … landscape grid … }`.
- **Loading:** inline in the HTML, so there is no layout shift (`aspect-ratio` is reserved in CSS) and nothing
  to wait for. The animation starts when the block is on screen and the page has finished loading its styles.
- **The last shot and the real page:** shot 8 ends on an empty "Me gusta…" field. The page's real start button
  should sit directly under the block, so the question on screen and the thing to tap are next to each other.
  The field in the animation is not interactive and must not look tappable on a phone (no focus ring when
  static, `pointer-events: none`). This needs one look on a real phone.

## 5. Reduced motion and control

- `@media (prefers-reduced-motion: reduce)`: no animation runs. The block shows shot 1, the poster, which is a
  complete message by itself. Under it, a row of eight dots labelled "Ver paso a paso" lets the person tap
  through the eight stills at their own pace, each with its caption, with no transitions.
- The same step-by-step control appears for everyone after the pause button is pressed. A viewer who reads
  slowly, which includes the older first user, can pause and step. This also answers the accessibility rule
  that content moving for more than five seconds needs a way to stop it.
- The animation pauses when the block is off screen or the tab is hidden, so it costs no battery while the
  person reads the rest of the page.
- Screen readers get the one-sentence label above; the captions inside are hidden from them so nothing is read
  out every few seconds.

## 6. Staying in sync when the real page changes

The video is not a screen recording, on purpose: it shows simplified cards, so a redesign of the lesson screen
does not make it false. What it shares with the page, it shares by reference:

| What can change | How the animation follows |
|---|---|
| Colours, radius, shadows, font | It uses the page's CSS custom properties (`--ink`, `--accent`, `--card`, …) and declares none of its own |
| Avatar art, or a renamed item | Layers are read from `assets/avatars/manifest.json` by id at build time and inlined. The build fails if an id is missing |
| The lesson's wording | The two phrases, their Spanish and their reading guide are read from `content/lessons/cooking-1.json` (`p1`, `p2` and the slot value) at build time, so they pass the content validator like every other phrase |
| Name, domain, the tutor's name | One strings file: `brand`, `domain`, `tutor_place` ("tu propio ChatGPT"), the eight captions, the tutor's line |
| The look of the phrase card or buttons | The cards use the page's component classes where they exist. When the planned rebuild defines real components, the animation imports the phrase card instead of drawing its own |
| A shot's length or order | The shot list: one number |

And one check that makes drift visible: a CI step renders the middle of each shot in both layouts, plus one
run at 130 % text size, and compares them with committed images. A page change that breaks the animation fails
there, and the same step re-exports the two MP4 files so the shared video never lags behind the page.

What does **not** follow by itself and needs a person: if the product changes what a class is (the three
steps), drops the note, or changes the keepsake rules, shots 3 to 6 must be rewritten. Those are listed in a
short comment at the top of the shot list.

## 7. Effort

For one developer who knows the page, with this storyboard approved:

| Part | Time |
|---|---|
| Stage, two layouts, caption band, shot list and keyframe generator | 0.5 day |
| The eight shots' movement and timing | 1 day |
| Reduced motion, pause and step-by-step, labels | 0.5 day |
| Capture script, MP4 export, link-preview image, the CI check | 0.5 day |
| Phones: one old Android, one iPhone, desktop; tuning by eye | 0.5 day |
| Showing it to the two first users and adjusting timings and wording | 0.5 day, plus their time |

About 3.5 days. In this project's way of working that is three lines: build, export and checks, then a review
on real devices. It depends on two things that do not exist yet: the cooking lesson file (or a decision to use
placeholder phrases until it does), and the avatar art being merged from the `assets/avatars` branch.

## 8. The riskiest part

**Shot 4, the tutor.** In five and a half silent seconds it has to say four things: the class continues by
voice, the teacher speaks Spanish and knows the learner's name and topic, this happens outside the site in the
learner's own ChatGPT, and a note comes back. It may not use the one picture everybody would recognise. If it
fails, it fails in one of two bad ways: the viewer thinks the tutor is inside the site and feels misled later,
or the viewer sees an unfamiliar name, does not have that app, and concludes the site is not for them. The
second is the likelier one with the older first user.

How I would find out early: build shot 4 first, alone, and show it once to each first user with one question,
"¿dónde está el profe y qué necesitas para hablar con él?". If either cannot answer, split it into two shots
(the hand-off, then the conversation) and take the seconds from shot 5, or move the hand-off out of the video
and let the page explain it next to the button, where it can use more words.

Second risk, technical: 33 seconds of continuous CSS animation with about 40 moving elements on a cheap Android
phone. Kept to transforms and opacity it should be smooth, but it must be measured on a real low-end device
before anything else is polished. The fallback is already in the design: the step-by-step stills.
