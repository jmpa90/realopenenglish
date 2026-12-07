# Lesson audio: loudness and slow speed, measured

Every file of the lesson audio is measured after it is rendered (`tools/audio/measure.py`, run by each render job of
`.github/workflows/audio.yml`): its loudness and true peak with ffmpeg's `ebur128` (EBU R128), and each slow file against
its normal file of the same format: the time with sound in each, as ffmpeg's `silencedetect` counts it (every stretch of
40 ms or more under -40 dBFS is silence, so the pauses are left out and only the words count). A file outside -17 to -15
LUFS or over -1.5 dBTP, or a slow file whose words last less than 1.7 times its normal file's, fails its job, and nothing
of that job is uploaded. Every reading of a version is in `audio/<version>/loudness.json` on the site.

## k8: every file (25,228 sentences, slow and normal, WebM/Opus and MP3)

### Slow against normal, the words only

| Files | Pairs | Min | Median | Max | Under 1.7 |
|---|---|---|---|---|---|
| mp3, 1 word | 1,430 | 1.71 | 1.81 | 2.13 | 0 |
| mp3, 2-4 words | 8,765 | 1.75 | 1.81 | 2.71 | 0 |
| mp3, 5+ words | 15,033 | 1.75 | 1.80 | 2.08 | 0 |
| mp3, all | 25,228 | 1.71 | 1.81 | 2.71 | 0 |
| webm, 1 word | 1,426 | 1.75 | 1.81 | 2.48 | 0 |
| webm, 2-4 words | 8,765 | 1.75 | 1.80 | 2.84 | 0 |
| webm, 5+ words | 15,033 | 1.75 | 1.79 | 2.11 | 0 |
| webm, all | 25,224 | 1.75 | 1.80 | 2.84 | 0 |

### Loudness

| Files | Count | Min LUFS | Median LUFS | Max LUFS | Highest true peak (dBTP) |
|---|---|---|---|---|---|
| all | 100,904 | -16.9 | -16.1 | -15.1 | -1.5 |
| mp3 | 50,456 | -16.9 | -16.3 | -15.3 | -1.5 |
| mp3 normal | 25,228 | -16.9 | -16.3 | -15.7 | -1.5 |
| mp3 slow | 25,228 | -16.9 | -16.2 | -15.3 | -1.5 |
| webm | 50,448 | -16.9 | -16.0 | -15.1 | -1.5 |
| webm normal | 25,224 | -16.9 | -16.0 | -15.1 | -1.5 |
| webm slow | 25,224 | -16.8 | -15.9 | -15.1 | -1.5 |

Files outside the loudness limits: 0; slow files under 1.7: 0. Four single words ("Girl", "Fall", "Give", "Stuck") are made as MP3 only: Opus adds 2 to 3.5 dB on their burst whatever the limiter does, and their index entry says 'mp3', so the page and its service worker fetch MP3 for them. The 104 lines of the surprise postcards (`content/postcards.json`) are in the shared index. So are the stamps' English captions, as the page says them («BOOKS» is "Books"; tester round 4, m2): the eight that had no recording (Pets, Tech, Arts, Crafts, Teaching, Tourism, My trade, Rc cars) were rendered on 7 Dec 2026 (Audio run 47721448733), slow against normal 1.756 / 1.8 / 2.107, -16.3 to -16.1 LUFS, true peak at most -1.6 dBTP.

## Before: k6 (5 to 6 December 2026), every sentence, MP3

k6's own check measured the model's audio from its first to its last sound, pauses included, and passed everything at
1.75. The learner hears the words: with the pauses left out, most slow files were well under 1.7 times the normal.
Measured on the files in the bucket, three ways:

| Measure | Items | Count | Min | Median | Max | Under 1.7 |
|---|---|---|---|---|---|---|
| words only (pauses out) | 1 word | 1,430 | 1.41 | 1.81 | 2.10 | 101 |
| words only (pauses out) | 2-4 words | 8,746 | 1.08 | 1.56 | 2.05 | 6,777 |
| words only (pauses out) | 5+ words | 14,934 | 1.22 | 1.59 | 1.98 | 12,944 |
| words only (pauses out) | all | 25,110 | 1.08 | 1.59 | 2.10 | 19,822 |
| first to last sound | 1 word | 1,430 | 1.43 | 1.82 | 2.10 | 21 |
| first to last sound | 2-4 words | 8,746 | 1.63 | 1.80 | 2.33 | 8 |
| first to last sound | 5+ words | 14,934 | 1.65 | 1.79 | 2.31 | 16 |
| first to last sound | all | 25,110 | 1.43 | 1.80 | 2.33 | 45 |
| whole file | 1 word | 1,430 | 1.30 | 1.58 | 1.67 | 1,430 |
| whole file | 2-4 words | 8,746 | 1.50 | 1.64 | 2.02 | 8,046 |
| whole file | 5+ words | 14,934 | 1.60 | 1.70 | 2.13 | 7,657 |
| whole file | all | 25,110 | 1.30 | 1.68 | 2.13 | 17,133 |

The whole file counts the 80 ms before and 150 ms after every file, the same in both: it pulls a short item's ratio
toward 1 (a single word was 1.58 times at the median). k6 also left normalise's shift out of every word time, so
the karaoke ran 0.1 to 0.5 s late; k7 has it.

## Loudness before: k2 (a sample)

30 lesson phrases, both speeds and both formats (120 files): -24.5 / -23.6 / -22.4 LUFS (min / median / max), true peaks -10.6 to -4.7 dBTP. A second sample of 78 k2 MP3 files: -24.9 / -23.5 /
-22.4 LUFS. Phones played these too quietly: -16 LUFS is about 7.5 dB louder.

## How (tools/audio/pins.json)

- Slow: the model reads the text with a comma between word groups at 0.65, so it makes the pauses itself; then the
  audio is stretched at the same pitch (ffmpeg atempo) until the words, pauses left out, last 1.8 times as long as in
  the normal file (0.9), checked on each encoded file. The model slurs under 0.6, so the rest of the slowing is the stretch.
- Loudness: target -15.9 LUFS (the MP3 reads about 0.3 dB lower than the Opus file); the model's opening burst held by
  a lookahead limiter at four times the rate, then one gain (loudnorm's linear second pass); an encoded file outside
  the limits is made again with the peaks lower, then rounded off by a soft clipper oversampled 8x.
- The sound effects are played 4.6 dB above their files (`SFX_GAIN`, `js/app/sounds.js`): 10.7 to 13.8 dB under this
  voice in the measure of `tools/sounds/render.py`.
