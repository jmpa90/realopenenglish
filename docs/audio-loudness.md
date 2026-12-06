# Lesson audio loudness, measured

Every file of the lesson audio is measured after it is rendered (`tools/audio/measure.py`, run by each render job of
`.github/workflows/audio.yml`; EBU R128 by ffmpeg's `ebur128`: integrated loudness in LUFS, true peak in dBTP). A file
outside -17.0 to -15.0 LUFS or over -1.5 dBTP fails its job, and nothing of that job is
uploaded. The distribution of a version is `audio/<version>/loudness.json` on the site; the publish job adds every
job's up. This page is the measurement of the version the page plays, written when it was switched.

## k6: every file (25,110 sentences, slow and normal, WebM/Opus and MP3)

| Files | Count | Min LUFS | Median LUFS | Max LUFS | Highest true peak (dBTP) |
|---|---|---|---|---|---|
| all | 100,446 | -16.9 | -16.12 | -15.0 | -1.5 |
| mp3 | 50,224 | -16.9 | -16.12 | -15.1 | -1.5 |
| mp3 normal | 25,112 | -16.9 | -16.12 | -15.8 | -1.5 |
| mp3 slow | 25,112 | -16.9 | -16.12 | -15.1 | -1.5 |
| webm | 50,222 | -16.8 | -15.88 | -15.0 | -1.5 |
| webm normal | 25,112 | -16.5 | -15.88 | -15.2 | -1.5 |
| webm slow | 25,110 | -16.8 | -15.88 | -15.0 | -1.5 |

Medians are read from the histogram (0.25 LU steps). Files outside the limits: 0. Two slow Opus files first read -14.9
(render.py checked with loudnorm's meter, which read them 0.35 LU lower); they were rendered again (`redo`), and the 12
files of those runs are counted twice in the table. 14 sentences of 25,124 have no file: a sharp burst the encoder
pushes over the peak ceiling whatever the limiter does ("Book fair", "At the park"); they keep the phone's voice.

Length (render.py `slow_take`, every sentence): slow is at least 1.75 times the normal length (median 1.8; 27 single
words stay between 1.47 and 1.75, where the stretch stops at 0.6 of the speed). On 30 lesson phrases measured from the
files: 1.75 to 1.90 times (median 1.80), normal 1.70 s and slow 3.04 s at the median (k2: 1.54 s and 2.84 s; k1's slow
was 1.44 times its normal). The phrases, before and now, are on `preview/sounds/slow.html`.

| LUFS (from) | Files |
|---|---|
| -17.00 | 16 |
| -16.75 | 94 |
| -16.50 | 15,710 |
| -16.25 | 40,020 |
| -16.00 | 39,320 |
| -15.75 | 4,130 |
| -15.50 | 1,112 |
| -15.25 | 43 |
| -15.00 | 1 |

## Before: k2, the version played until then (a sample)

30 lesson phrases, both speeds and both formats (120 files), measured the same way:

| Files | Count | Min LUFS | Median LUFS | Max LUFS | Highest true peak (dBTP) |
|---|---|---|---|---|---|
| all | 120 | -24.5 | -23.6 | -22.4 | -4.7 |
| mp3 | 60 | -24.5 | -23.7 | -22.7 | -4.7 |
| mp3 normal | 30 | -24.2 | -23.5 | -22.7 | -4.7 |
| mp3 slow | 30 | -24.5 | -24.0 | -23.0 | -5.5 |
| webm | 60 | -24.2 | -23.4 | -22.4 | -5.2 |
| webm normal | 30 | -23.9 | -23.2 | -22.4 | -5.2 |
| webm slow | 30 | -24.2 | -23.7 | -22.7 | -5.6 |

A second sample of 78 k2 MP3 files measured by the coordinator: -24.9 / -23.5 / -22.4 LUFS (min / median / max), true
peaks about -5 to -9 dBTP. Phones played these too quietly: -16 LUFS is about 7.5 dB louder.

## How (tools/audio/pins.json, "loudness")

- Target -15.9 LUFS (the MP3 reads about 0.3 dB lower than the Opus file); every file within 1 LU of -16.
- The model often starts a phrase with one burst 3 to 6 dB above the rest; a lookahead limiter at four times the rate
  (so that it sees true peaks) holds the peaks until they fit, then one gain for the whole file (loudnorm's linear second
  pass). An encoded file outside the limits is made again with the peaks lower and the loudness the same.
- The sound effects are played 4.6 dB above their files (`SFX_GAIN`, `js/app/sounds.js`), 10.6 to 13.8 dB under this
  voice in the measure of `tools/sounds/render.py`.
