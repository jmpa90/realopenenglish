# The page's sound effects

Eight short cues that make the page feel alive without turning it into a game. They are **ours**: synthesised from
sine waves by `render.py` (numpy, a fixed seed, no recording, no sample, no sound bank), so there is no third-party
licence to track. The files are in `assets/sounds/` (Opus in WebM, and MP3 for Apple's WebKit), under the
repository's own licence. The page code is `js/app/sounds.js`; the owner can listen to all of them at
`/preview/sounds/index.html` (noindex, linked from nowhere).

| Cue | When | Sound | Length |
|---|---|---|---|
| `tap` | a choice that stays chosen (a topic, a setting, an answer about yourself) | one soft touch of the bar | 0.15 s |
| `step` | «Continuar» and the other steps forward | two quick notes going up | 0.27 s |
| `said` | «Ya la dije», or the microphone heard the phrase | a warm open interval that rests | 0.7 s |
| `done` | «¡Clase terminada!» | a slow rolled A-major chord | 1.25 s |
| `week` | the end of a review with its result («Tu minuto», «Mi semana») | a rising figure into the chord, a light sparkle | 1.75 s |
| `keepsake` | the animal keeps a memory, is chosen, or a memory is opened | two music-box notes | 0.9 s |
| `ready` | «Tus clases de … están listas» on «Hoy», once per topic | a soft two-note chime, up a fourth | 1.0 s |
| `stamp` | «Timbrar»: the learner strikes the postmark of a class's stamp (`docs/ux-bitacora.md`); 0.4 s later the class's own cue (`done`, `week`, or `keepsake` for «De vuelta») | a muted knock: a low body falling from 190 to 105 Hz, the bar's short knock, a band of paper noise | 0.2 s |

**Never**: a sound for a wrong answer (the page never grades: answers to practice questions make no sound at all,
right or wrong), anything descending or buzzing, a cue over the lesson voice.

## How they are made

One instrument for all: a soft mallet on a warm bar (sine, a little octave, a 20 ms inharmonic knock), a 4 ms
attack, a gentle low-pass and a small room (convolution with a decaying noise tail, fixed seed). Every note is
from one A-major pentatonic scale, so two cues close together agree.

Loudness: K-weighted RMS (the filter of ITU-R BS.1770) over the 50 ms blocks within 20 dB of the loudest, i.e.
what is heard and not the silence. The cues are at -30 (done, week, ready), -31 (said, keepsake), -33 (step) and
-34 dB (tap), peaks under -14 dBFS. The lesson voice (audio/k8, `tools/audio/README.md`) is at -16 LUFS, about -15 dB
in this measure (MP3 -15.2, Opus -14.9), so the page plays the cues 4.6 dB louder than their files (`SFX_GAIN` in
`js/app/sounds.js`): about 10.5 to 14 dB under the voice, the small ones lowest. The stamp is at -31 dB. Together the
eight are 39 kB as WebM and 52 kB as MP3; a browser fetches one format, after the first tap (the stamp's two files are
also in the service worker's shell, so the strike sounds offline).

    python3 tools/sounds/render.py            # writes assets/sounds/*.webm and *.mp3
    python3 tools/sounds/render.py --check    # length and loudness only
    python3 tools/sounds/render.py --wav DIR  # also keeps the 48 kHz WAV files
    python3 tools/sounds/render.py --only stamp   # only these cues; the other files stay as they are

Needs numpy and ffmpeg (with libopus and libmp3lame; both build-time tools, nothing of them is in the files'
content). The same numpy and ffmpeg give the same files byte for byte.

## How the page plays them (`js/app/sounds.js`)

- **Web Audio**, not a second `<audio>` element: the lesson voice keeps its one element (`js/app/audio.js`) to itself. The audio context is created at the learner's first tap and
  the files are fetched then (a few kB each); before a tap nothing is fetched and nothing can sound.
- **Never over the voice.** A cue asked for while a phrase plays (a file, the phone's voice, or one queued) is
  skipped; a phrase that starts fades a cue still sounding out in 60 ms (`say()` in `js/app/speech.js` calls
  `sfxHush`).
- **«Sonidos» under «Sobre mí»** (`user.set.sfx`, on unless 0) turns sounds and vibration off together.
- **In-app browsers** (WhatsApp, Instagram, Facebook: `IN_APP` of `js/app/speech.js`): no sound effects, because
  their web views handle a second audio source badly and we cannot test each; the vibration stays. The app opened
  from its icon is never one, although an iPhone's icon has no "Safari/" in its user agent either (tester round 3,
  M5): there the cues play as in Safari.
- **Haptics**: `navigator.vibrate` with 6 to 24 ms pulses on the same moments, Android only (iPhones give the web no
  haptics), and only after a tap (Chrome refuses it before one).
- **iPhone silent switch**: the page sets its audio session to `playback` so the lesson voice sounds with the switch
  on (`js/app/audio.js`); the cues follow the same session, so they too sound with the switch on. They are quiet,
  and «Sonidos» turns them off.
- **"Reduce sounds"**: no browser exposes a system setting for it (there is no media query for sound;
  `prefers-reduced-motion` is about motion and is not used here). The toggle is the control.

Tests: `node tests/sounds.test.js` (when a cue plays or is skipped, without a browser) and section 47 of the live
walk (no audio before a tap, the toggle, never over the voice, none in WhatsApp's browser, the files served).
