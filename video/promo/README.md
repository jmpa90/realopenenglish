# Promo videos

Five short videos made entirely by code, so anyone can make them again: the screens are the live site recorded in
Chromium, the words are on screen in big type, the music is synthesised by `music.py`, and every frame is drawn by
`stage.js`. The only voice is the lesson's own English audio (Kokoro `af_heart`), heard where the app plays a phrase.
A Spanish voice-over (Kokoro `ef_dora`, `em_alex`) is built in but off: the owner found it sounded like an American
speaking Spanish (5 Dec 2026). `"voiceover": true` in `config.json` turns it back on; without it each line stays on
screen for its reading time (14 characters a second, at least 1.4 s).
No stock footage, no third-party music, no paid service. The rendered files are not in git (they are large): the
**Promo videos** workflow uploads them to the site bucket under `promo/`.

| Video | File | Size | For |
|---|---|---|---|
| Reel | `reel.mp4` | 1080 × 1920, 30 s | Instagram Reels, TikTok, WhatsApp status: hook, the real first class with its karaoke, "gratis, sin anuncios, a tu ritmo", end card |
| Explainer | `explainer.mp4` | 1920 × 1080, 60 s | the site and YouTube: who it is for, how a class works, the optional ChatGPT conversation, the twelve weeks |
| Spot, family | `spot-familia.mp4` | 1080 × 1920, 15 s | a grandparent: a class about their family |
| Spot, football | `spot-futbol.mp4` | 1080 × 1920, 15 s | a football fan: a class about their team |
| Spot, work | `spot-trabajo.mp4` | 1080 × 1920, 15 s | an office worker: a class about their job (marketing) |

Each MP4 has a `.vtt` beside it with the same captions; the captions are also burned in, since most people watch
without sound.

## Honest by construction

- Every screen of the app is a screenshot of the live site at phone size (`capture.js` walks a first class as a
  learner named Rosa would). The lit word of the karaoke is drawn by the page's own `karaokePaint`, with the audio
  paused at each word's start, and the sound is the page's own Kokoro file for that phrase.
- Every claim is the site's own words ("Gratis · sin anuncios", "Empezar ahora, sin cuenta", "unos 10 minutos" for
  ChatGPT) or `docs/course-plan.md` (twelve weeks, one class a day, six days a week). No testimonials, no numbers
  of learners, no promised level. The ChatGPT exchange is labelled "Ejemplo de conversación", and the video says
  ChatGPT is another company's app used with the learner's own account.
- No flashing: every change is a fade or a slide of at least 0.18 s; nothing blinks.
- The words said are in `script.json`; change them there.

## How it is made

| Step | File | What |
|---|---|---|
| the app | `capture.js` | walks class 1 of soccer, family and office on the site; screenshots (1170 × 2532), the karaoke pictures and the audio files, into `work/app/<run>/` with `capture.json` |
| the people | `peeps.js` | Open Peeps (CC0) composed with `@opeepsfun/open-peeps` in design D's colours, into `work/peeps/` |
| the voice (off) | `voice.py` | only with `"voiceover": true`: each line of `script.json` with Kokoro-82M, the pinned model and voice file of `tools/audio/pins.json`; text through espeak-ng's Latin American Spanish (`es-419`) |
| the music | `music.py` | a quiet four-chord loop (electric-piano tones, arpeggio, bass), deterministic, ducked while a phrase plays |
| the pictures | `stage.html`, `stage.js`, `stage.css`, `videos/*.js` | each video places things and gives them keyframes; `seek(t)` draws frame t exactly |
| the file | `render.js` | serves the stage, records 30 frames a second, encodes H.264 (yuv420p, BT.709), mixes the sound (loudness -16 LUFS, true peak -1.5 dB), writes MP4 and VTT |

`build.sh` does all of it:

    video/promo/build.sh                        # all five, into video/promo/out/
    PROMO_URL=www.example.org video/promo/build.sh reel   # another address on the end card

`config.json` holds the sizes, lengths, caption place and encoder settings, and the address shown on the end cards
(`url`; no domain yet, so it is the CloudFront address). Looking at single frames while editing:

    node render.js reel --work work --out stills --stills 0,7.5,24     # PNGs of those seconds
    node render.js reel --work work --out out --keep && node render.js reel --work work --out out --mix-only

A frame takes about a quarter of a second, so the reel takes two to four minutes and the explainer about twice that.

## Publishing

Actions > **Promo videos** > Run workflow (optionally another address for the end card, or only some videos). It
builds everything on the runner and uploads `promo/<video>.mp4` and `.vtt` to the site bucket, then lists their
addresses in the run summary. By hand, after `build.sh`:

    aws s3 cp --recursive video/promo/out/ s3://$SITE_BUCKET/promo/ --exclude '*' --include '*.mp4' --content-type video/mp4
    aws s3 cp --recursive video/promo/out/ s3://$SITE_BUCKET/promo/ --exclude '*' --include '*.vtt' --content-type 'text/vtt; charset=utf-8'

## What it is built on, with licences

| What | Licence |
|---|---|
| Kokoro-82M v1.0: `af_heart` in the lesson audio the videos play; `ef_dora` and `em_alex` for the optional voice-over | Apache-2.0 (`tools/audio/LICENSE-Kokoro-82M.txt`) |
| kokoro-onnx, onnxruntime, numpy, espeak-ng (build-time only) | as listed in `tools/audio/README.md` |
| Open Peeps by Pablo Stanley; `@opeepsfun/open-peeps` 1.0.6 | CC0 1.0; MIT |
| Lucide icons (`lucide-static` 1.87.0) | ISC |
| Bricolage Grotesque, Lexend (`assets/fonts/`) | SIL OFL 1.1 |
| Playwright 1.63.0, React 18.3.1 (to compose the people) | Apache-2.0, MIT |
| ffmpeg with libx264 (build-time only) | GPL |
| the music | ours, made by `music.py` |
