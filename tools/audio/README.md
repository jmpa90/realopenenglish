# The lesson audio: rendered once with Kokoro, played as files

The page plays a file for every English sentence that does not contain something the learner typed; a typed name
keeps the phone's own voice. No audio is in the repository: the files live in the site bucket under
`audio/<version>/` and are made by `.github/workflows/audio.yml`.

| Step | File | What |
|---|---|---|
| which sentences | `sentences.js` | every text under an `en` key of every lesson, in every combination of its choice slots, filled by the page's own `js/logic.js`; the file name is `js/audiokey.js` of the text, the same function the page uses. What the page says outside a class goes to the shared index it always loads (`_shared`): the interest table, the surprise postcards and the stamps' English captions, as the page says them (`js/bitacora.js` `wordOf`: «BOOKS» is "Books"), the captions of the topics the generator published included |
| what is missing | `plan.py plan` | reads `audio/<version>/manifest.json` and the index files from the site: a key that is in an index is rendered. Only the rest is rendered (the cache is the hash of the text) |
| render | `render.py` | Kokoro (pins `normal_speed` 0.9; `slow`: the model reads the text with a comma between word groups at 0.65, so it makes the pauses itself, and the audio is then stretched at the same pitch until the words alone, pauses left out, last 1.8 times as long as in the normal file, checked on each encoded file; 107 lesson items: 1.75 to 2.6, median 1.81). The model sounds a vowel at the start of what it reads, so it reads a lead-in first ("So. ") and the audio is cut in the silence after it (`synth`). Loudness (`loudness`): every file -16 LUFS integrated within 1 LU and at most -1.5 dBTP true peak, both formats (EBU R128): measured by ffmpeg's loudnorm, the peaks held by a lookahead limiter until the true peak fits, then one gain (loudnorm's linear second pass) to -15.9 LUFS; each encoded file is measured with ebur128 and made again until it fits (peaks lower; each format nudged on its own; for the few the encoders keep pushing over, an all-pass at 200 Hz that evens the waveform, and at last a little quieter, inside the range). 80 ms before and 150 ms after; Opus in WebM, and MP3 for Safari before iOS 17.4; when each word starts, from the model's phoneme times aligned to the words (`word_starts`; they run up to 0.2 s behind the sound), stretched and moved by what `normalise` trimmed |
| measure | `measure.py` | every file of the job measured again with ffmpeg's ebur128, and every slow file against its normal file of the same format: the time with sound in each (silencedetect's count: 40 ms under -40 dBFS is silence, so pauses are left out). One file outside -17..-15 LUFS or over -1.5 dBTP, or a slow file whose words are under 1.7 times as long as the normal file's, fails the job (nothing of it is uploaded). Every reading goes to `audio/<version>/loudness.json`; `docs/audio-loudness.md` |
| publish | `plan.py publish` | one index per lesson (`idx/<lesson>.json`, key to word starts at both speeds) and the manifest; only changed files are uploaded |

The workflow runs when content changes, by hand (`workflow_dispatch`, with "all" to render everything again), and
every six hours for topics the lesson generator published (it reads them from the site, as the page does; a run
with nothing to do takes about a minute). Until a topic's run, its sentences use the phone's voice. The jobs pass
their lists to each other through `audio/<version>/parts/` in the bucket, because the CI role can put objects and
nothing else.

## Pinned, with licences

`pins.json` holds the model file and the voice file with their SHA-256 (the render refuses any other), the
voices, the speeds and pauses (`slow`, with the reasons), the loudness and the encoder settings. Changing any of them needs a new `version` there and in
`AUDIO_DIR` of `js/app/audio.js`: a new folder in the bucket, never a mix.

| What | Version | Licence |
|---|---|---|
| [hexgrad/Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), model and the voices `af_heart` and `am_michael` (the second person of a conversation) | v1.0, ONNX export of kokoro-onnx `model-files-v1.1` (the export that reports phoneme durations) | Apache-2.0 (`LICENSE-Kokoro-82M.txt`, also stored beside the audio as `audio/<version>/LICENSE.txt`) |
| kokoro-onnx | 0.6.1 | MIT |
| onnxruntime | 1.32.0 | MIT |
| numpy | 2.5.5 | BSD-3-Clause |
| espeak-ng through espeakng-loader 0.2.4 and phonemizer 3.6.0 | | GPL-3.0: build-time tools that turn text into sounds; nothing of them is in the audio or the page |
| ffmpeg 7.0.2 through imageio-ffmpeg 0.6.0, with libopus and libmp3lame | | GPL/LGPL build-time tool; BSD-2-Clause wrapper |

`requirements.txt` is the whole frozen set.

## By hand

    node tools/audio/sentences.js > all.json
    python3 tools/audio/plan.py plan --sentences all.json --site https://d1r7cqnu0knji5.cloudfront.net --out work
    python3 tools/audio/render.py --sentences work/todo.json --out work/out --model-dir model --limit 5

## When runs happen

The workflow runs on every push to main that touches content or the audio tools, every six hours (to pick up
topics written by the lesson generator), and by hand from the Actions tab. A run whose publish job never ran
(for example, one stopped by a billing block) leaves its part files in the bucket; the next run adopts them, so
nothing is rendered twice.
