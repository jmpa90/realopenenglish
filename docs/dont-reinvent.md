# Don't reinvent: what to adopt, what to keep, what to skip

Research of 5 Dec 2026, for the owner's rule "never reinvent the wheel". It compares what the site built itself
(`js/`, `tools/validate_content.py`, the content format, `tests/live_check.js`) and what `docs/course-plan.md` is
about to build with what already exists and is free to use on a free, non-profit site served from our own AWS.

How to read the marks: **checked** means read on the source page, the package registry or run in this container on
that date; **not checked** means taken from memory or a secondary page and to be confirmed in the spike. Nothing here
was installed in the site and nothing costs money unless a row says so.

Constraints every candidate was held to: no build step (plain files from S3), an older beginner on a cheap Android or
an old iPhone, "the recordings of your voice never leave your phone" (`privacidad.html`), nothing graded, no spend
without the owner, and a private repository (so "free for open source" programmes do not apply).

## 1. The shortlist: eight actions, best value for effort first

| # | Action | Licence | Effort | Why |
|---|---|---|---|---|
| 1 | **Pre-render the lesson audio once with Kokoro-82M** and play files; keep `speechSynthesis` only for phrases with a typed name | Apache-2.0, model and voices | M (spike S: one lesson, the owner listens on his phone) | The biggest quality gap. The browser voice differs on every phone, is missing in Android in-app browsers (a link opened inside WhatsApp or Facebook) and in Firefox for Android, and "slow" is the engine's guess. A file sounds the same everywhere and works offline |
| 2 | **Run `tests/live_check.js` in WebKit and Firefox too**, in CI and in the container | Apache-2.0 (Playwright, already used) | S | Checked here: both engines install and launch in this Linux container. Today the walk is run by hand in Chromium only (CI just syntax-checks the file), and Chromium is the one engine that has every speech API |
| 3 | **Add axe-core to that same walk** (`@axe-core/playwright`) | MPL-2.0, test-only | S | Contrast, labels, names of buttons and focus order on every screen, for free, for users with weak eyesight. Nothing ships to the page |
| 4 | **Check every respelling against CMUdict** in the validator (stress and vowel class) | BSD-style (CMUdict) | S–M | No open Spanish-speaker respelling data exists, so the lexicon stays ours; but its raw material (which syllable is stressed, which vowel it is) is in CMUdict for 134k words. Catches author and generator slips before 275 more lessons are written |
| 5 | **Check word level against CEFR-J (or NGSL)** in the validator's new-word rows | CEFR-J: free incl. commercial with citation; NGSL: CC BY-SA 4.0 | S | The plan adds about 24 new words a unit for ten units, chosen by hand. A list flags a B1 word in week 4 mechanically |
| 6 | **Read usage from CloudFront's own logs with GoAccess**; add no analytics script | MIT (GoAccess); logs are an AWS feature | S | No cookie, no third party, nothing in the page. Answers "how many came back on day 7" well enough. No logging is configured in `infra/site.yaml` today |
| 7 | **A small service worker and a manifest**: the page, the content and the audio of the next class available offline | none (hand-written) or MIT (Workbox, from our bucket) | S–M, after 1 | Learners on prepaid data; a class that plays on the bus. Only worth it once audio is files |
| 8 | **Keep "record and listen back" as the speaking path; ask Chrome for on-device recognition** (`processLocally`) where it exists; ship no speech model | none (browser API) | S (spike) | Makes the privacy line true on Chrome too. Every downloadable recogniser is 40–150 MB and unreliable on a beginner's accent; a wrong "I did not understand you" is the shame the plan forbids |

**Adopted so far** (what was built is in `docs/architecture.md`):

- Action 7, 5 Dec 2026: a hand-written service worker (`sw.js`, no Workbox: range requests and size limits took about
  twenty lines), the manifest and icons, the install card after the first class, the daily reminder by Web Push
  through our own API (VAPID signed in plain Python, no payload) and the offline screens. `docs/pwa.md`.

- Action 2, 5 Dec 2026: the walk runs in CI in Chromium, WebKit and Firefox (six device jobs). Against the local
  server all 21 sections pass in the three engines; it found no bug in `js/`, only two assumptions of the walk
  itself (a screen 664 px high does not show the animation without scrolling; WebKit's console line for a fetch
  cut off by leaving the page).
- Action 3, 5 Dec 2026: axe-core 4.14.1 on every screen of the walk, in all six jobs; serious and critical
  violations fail. First run: one finding on 42 screens (the "Así se lee" button's spoken name did not contain
  its visible words, WCAG 2.5.3), fixed in `js/player.js`.
- Action 1, 5 Dec 2026: Kokoro-82M (`af_heart`; `am_michael` for the second person of "Escucha a alguien")
  renders every sentence that has no typed name, slow and normal, in GitHub Actions (`tools/audio/README.md`);
  the page plays the file and keeps the phone's voice as the fallback. First render: 9,092 sentences in 20 jobs,
  343 MB (WebM/Opus and MP3), 7.8 runner hours, 74 minutes from start to the last file; only new or changed
  sentences are rendered after that. The words light up as they are said, timed by the model's own durations.
- Action 4, 5 Dec 2026: `tools/content_check/pronounce.py` checks every respelling against a vendored subset of
  CMUdict (131 kB, licence beside it), as warnings. First run: 1,321 respellings checked, 47 words not in the
  dictionary (names), 26 flagged. Three were errors and are fixed (*hard-working* stressed on the wrong word,
  *barista* and *graffiti* without the long `ii`); 23 are right and are kept in the accepted list with the reason
  (names and brands, Spanish words, pronunciations CMUdict does not list).
- Action 5, 5 Dec 2026: `tools/content_check/lesson/level.py` checks the new words of every lesson against the
  CEFR-J Wordlist 1.5 (cited in `tools/content_check/data/`; NGSL was not needed, so no share-alike data is in the
  repository). Warnings in units 1 to 3, errors from unit 4. First run: 1,368 new-word tokens have a level, 22 are
  not in the list, and 16 are above A2, all in units 1 and 2 and all the topic's own words (*race*, *data*,
  *vet*, *adopt*, *artist*, *neighborhood*, *season*, *project*). *sometimes* (B1 in the list, session 2 of the
  spine) is excepted in the rule.

- Action 6, 5 Dec 2026, **changed by the owner's decision** (no IP storage): a first-party beacon to our Lambda with
  daily DynamoDB counters and a private dashboard instead of CloudFront logs and GoAccess (`docs/metrics.md`, which
  says why logs add nothing the owner asked for).

Decisions the other way, just as useful: **do not adopt FSRS now** (2.1), **do not adopt a CSS framework** (6),
**do not adopt LibreLingo or Oppia** (4), **do not use Piper's best-sounding English voices** (their datasets are
non-commercial, 2.2), **do not use Tatoeba sentences as lesson content** (3.1), **no pronunciation scoring** (2.4).

## 2. Area by area

### 2.1 Spaced repetition

What we have: `recallResult` in `js/logic.js`, eight lines: a hit doubles the gap (up to 64 days), a miss returns it
to one day. Binary, because the learner only taps "me acordé" or "todavía no". Planned (E2): at most six due phrases
a day, sleeping phrases, compact storage in a 30 kB profile.

| Candidate | What it is | Licence | State (checked on npm) | Verdict |
|---|---|---|---|---|
| [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) | The reference TypeScript FSRS scheduler (what Anki uses since 23.10) | MIT | 6.0.1, 22 Nov 2026, very active. v6 is a new API (`await DefaultScheduler()`, `scheduler.review({card, grade, now})`) and defaults to the FSRS-7 model; ESM, about 50 kB before minifying | **Adopt later, if at all** |
| [femto-fsrs](https://www.npmjs.com/package/femto-fsrs) | A 4 kB single-file FSRS | MIT | 2.0.0, May 2025, one author | Skip (if FSRS, use the reference) |
| [fsrs-browser](https://github.com/open-spaced-repetition/fsrs-browser) | The Rust optimiser in WASM (trains weights from a review log) | MIT/BSD (not checked) | active | Skip: needs about a thousand reviews per learner; ours will have a few hundred in twelve weeks |
| Leitner boxes, SM-2 | Older public algorithms | public | n/a | Skip: SM-2 with two answers is our doubling rule |

Why not now, critically:

- FSRS earns its accuracy from four grades, a per-card stability and difficulty and a review log. We have two
  answers and at most 260 cards. With two grades and default weights it is a smoother doubling rule, not a better one
  we could demonstrate.
- What E2 actually has to build is **policy**, which no scheduler library has: six a day, nothing piles up, sleeping
  phrases, "missed twice shows the Spanish", the storage budget. That work remains ours either way.
- Its state per card (stability, difficulty, due, last review, state, counters) is several times our four numbers; the
  30 kB profile is already the named risk.
- The v6 API is two weeks old.

**Re-evaluated on 5 Dec 2026, when the scheduler for weeks 4 to 12 was built: still no, for the whole twelve
weeks.** Checked on npm that day: ts-fsrs 6.0.1, MIT, 848 kB unpacked, and it now depends on a second package
(`@open-spaced-repetition/srs-kit` 1.0.1). Vendoring it without a build step means two ESM packages behind
`<script type="module">`, while every other script of the page is a classic one. Against that, for a learner who
takes six classes a week and is never graded:

1. FSRS picks *when* each card is due so as to hold a retention target, and it learns from four grades. We have
   two taps, and the rule that matters to a beginner of 68 is the opposite one, a *ceiling*: six phrases a day
   whatever is due, so that a week away adds nothing. Under a ceiling the order of the queue matters more than each
   interval, and the order is ours either way.
2. The course already re-meets phrases on its own calendar: "Recuerda" in every class, Tu repaso every third class,
   Tu minuto every sixth. Finer intervals would mostly be overruled by it.
3. Its state per phrase (stability, difficulty, due, last review, counters) takes 260 phrases from about 14 kB to
   about 21 kB of a 30 kB profile that must also hold 72 classes and the tutor's notes.

So the scheduler stays the doubling rule, and the policy is in `js/review.js` (`tests/review.test.js`): six a day,
phrases that sleep from a 32-day gap until week 12, due phrases from any topic in "Recuerda", "missed twice" heard
with its Spanish in sight in Tu minuto, and "De vuelta" after two weeks away (lighter in weeks 1 to 3). Otherwise
weeks 1 to 3 are as they were.
Kept per phrase: the day learned, the gap, the day due (with the doubling rule the day of the last answer is the
day due minus the gap) and the misses in a row, only while there are any. Not kept: hit and miss totals, which a
later move to FSRS would want to replay; the "todavía no" taps per day would be the cheaper signal to add first.
Reopen only with data: if learners keep tapping "todavía no" on phrases with long gaps.

### 2.2 Text to speech: files instead of the phone's voice

What we have: `speechSynthesis` with the first `en-US` voice the phone lists, slow then normal by `rate`; a Spanish
voice reads the respelling; "¿No suena? Ver la frase escrita" when there is no voice.

Why it is the weakest part of the product:

- **Android in-app browsers have no Web Speech at all.** Chromium's own notes say Android WebView does not support
  the API ([blink-dev](https://groups.google.com/a/chromium.org/g/blink-dev/c/XpkevOngqUs)); a link tapped in
  WhatsApp, Facebook or Instagram can open in one. How each app opens links on a given phone was **not checked** on a
  device; the page already detects "no voice", so the share of learners who see it is measurable (action 6).
- Firefox for Android and Linux list no voices (checked: Playwright Firefox reports 0 voices), iOS changes its voice
  list between versions ([Apple forum, iOS 18](https://developer.apple.com/forums/thread/764438)), Android quality
  depends on the installed engine ([Readium's survey](https://readium.org/speech/docs/WebSpeech.html)).
- A slowed synthetic voice is not a slowly spoken sentence, and `rate` behaves differently per engine.

Size of the job (rough count over `content/lessons/`): about 2,100 distinct English strings, about 2,400 more once
choice slots are expanded, about 70,000 characters; 131 strings contain a typed name and cannot be rendered ahead.
As MP3 at 48 kbit/s mono that is in the order of 100 MB in S3 for today's 124 lessons: cents a month.

| Candidate | What it is | Licence, and may we use it | State | Verdict |
|---|---|---|---|---|
| [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) | 82M-parameter TTS, 28 English voices (US and UK, both genders), runs on a CPU; also Spanish voices | **Apache-2.0** for weights and voices, stated on the model card: yes | v1.0, Jan 2025; widely used; Python `kokoro` and `kokoro-onnx` | **Adopt now** (spike first) |
| [Piper](https://github.com/OHF-Voice/piper1-gpl) | Fast small VITS voices | Code: the MIT repo was archived Oct 2025, development continues as **GPL-3.0** (fine for a tool we only run). **Voices carry their dataset's licence** (checked on each [MODEL_CARD](https://huggingface.co/rhasspy/piper-voices)): `ryan` and `hfc_female` are **CC BY-NC-SA**, `lessac` is the Blizzard research licence; usable ones are `ljspeech`, `kristin`, `norman` (public domain), `joe` (CC0), `libritts_r` (CC BY 4.0) | active | **Skip**: the voices that sound good are the ones we may not use; the usable ones are clearly below Kokoro |
| [Amazon Polly](https://aws.amazon.com/polly/pricing/) neural | Managed TTS in our own AWS account; SSML `prosody rate`, `phoneme` for names | Paid; AWS states output may be cached and replayed at no extra cost | n/a | **Adopt later, as plan B**: about US$ 16 per million characters, so all of today's content at two speeds is about US$ 2–3 once. It is spending, so the owner decides. Also the only simple way to render a typed name on demand (a Lambda that caches in S3) |
| [kokoro-js](https://www.npmjs.com/package/kokoro-js) in the browser | Kokoro through Transformers.js on the phone | Apache-2.0 | 1.2.1, May 2025 | **Skip**: an 86–326 MB model download on a grandparent's phone |
| [Chatterbox](https://github.com/resemble-ai/chatterbox) (MIT), MeloTTS (MIT), Parler-TTS (Apache-2.0) | Other permissive open TTS | permissive (not checked in detail) | active | Skip unless Kokoro fails the listening test: all need a GPU or more care |
| XTTS-v2, F5-TTS | High-quality cloning models | Coqui CPML and CC BY-NC: **non-commercial, and voice cloning** | n/a | **Skip** on licence |
| [Lingua Libre](https://lingualibre.org) / Wikimedia Commons | Human recordings of single words | CC BY-SA or CC0 per file | active | Adopt later for single words in the tip, if wanted; not sentences |
| [EasySpeech](https://github.com/leaonline/easy-speech) | A wrapper for `speechSynthesis` quirks (late voice lists, Android cut-offs) | MIT | 2.4.0, Sep 2024 | **Skip as a dependency, read as a checklist**: our code (`js/app/speech.js`) never listens for `voiceschanged`, which its docs name as the first quirk. One fix in our 40 lines beats a library around an API we are leaving |

The spike (half a day, no cost): render one lesson with two or three Kokoro voices in a GitHub Actions job or a
work session, at normal speed only, and play it slow with the audio element's `playbackRate` (browsers keep the
pitch by default) against a second render with Kokoro's own speed setting. The owner listens on his phone and picks
a voice and a way of slowing down. Things to listen for: Chilean proper names in the options (Colo-Colo, Viña),
which any English voice will bend; "live" (`liv`/`laiv`) and other words the lexicon marks as two-faced; very short
answers ("Yes, I do.").

Design that follows: a build tool beside `validate_content.py` writes `content/audio/<hash of text and voice>.mp3`
and an index; the page plays the file when the index has it and falls back to today's code when it does not (a
typed name, a generated topic not rendered yet). The generator's worker can render its own topic the same way, or
leave generated topics on the phone's voice.

### 2.3 Speech recognition

What we have: Web Speech recognition when the browser has it (Chrome, and partly Safari on iOS 14.5+), and the
honest alternative "Lo dije en voz alta"; a local recorder with `MediaRecorder`.

| Candidate | What it is | Licence | Size, cost, privacy | Verdict |
|---|---|---|---|---|
| Web Speech `processLocally` ([MDN](https://developer.mozilla.org/docs/Web/API/SpeechRecognition/processLocally)) | Chrome 139+ can recognise on the device after installing a language pack | browser feature | No download from us; audio stays on the phone. Experimental; Safari and Firefox do not have it ([caniuse](https://caniuse.com/mdn-api_speechrecognition_processlocally)) | **Adopt (spike)**: ask for it first, fall back to today's behaviour. Phone support **not checked** on a device |
| [Whisper tiny/base via Transformers.js](https://github.com/huggingface/transformers.js) | Whisper in WASM/WebGPU | MIT model, Apache-2.0 library (4.3.2, Oct 2026) | Tens of MB quantised for tiny, more for base (not checked precisely); seconds per phrase on a cheap phone; iOS tabs are killed for memory | **Skip for now** |
| [Moonshine](https://github.com/moonshine-ai/moonshine) / moonshine-js | Small English ASR made for devices | MIT (English models) | 27M parameters, but the browser files listed add to well over 100 MB; package last published Jul 2025 | Skip for now; the one to re-check in a year |
| [Vosk](https://alphacephei.com/vosk/) / [vosk-browser](https://www.npmjs.com/package/vosk-browser) | Kaldi in WASM; a grammar can restrict it to the expected phrase | Apache-2.0 | 40 MB small model; vosk-browser's last release is **Dec 2022** | Skip: unmaintained wrapper |
| [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) WASM | Streaming ASR, keyword spotting, many models | Apache-2.0 | active (2.0.3, Nov 2026); needs a build of the WASM bundle and model hosting | Adopt later, if ever: the only maintained route to "did they say this phrase" offline |
| Cloud ASR (Amazon Transcribe, Azure, Google) | Server recognition | paid | Audio leaves the phone | **Skip**: breaks the privacy promise and the "no spend" rule |

Why "skip" is the right call and not laziness: every on-device model is trained mostly on fluent speech. An absolute
beginner aged 68 with a Chilean accent is the worst case for all of them, and the product's rule is that nothing is
graded. A recogniser that fails on a correct attempt does harm; one that accepts everything adds nothing over "Lo
dije en voz alta". The existing recorder (hear the model, hear yourself) is the technique language teachers use and
it works in every browser that has `MediaRecorder`.

One thing to fix regardless: Linux WebKit in Playwright has no `MediaRecorder` and no recognition (checked), so
action 2 also walks the "no microphone at all" path for free.

### 2.4 Pronunciation feedback

| Candidate | What it is | Licence | Verdict |
|---|---|---|---|
| Azure Pronunciation Assessment, SpeechAce, ELSA API | Phoneme-level scores from a cloud | paid | **Skip**: audio leaves the phone, costs money, and a score is a grade |
| [OpenPronounce](https://github.com/Halleck45/OpenPronounce), [ai-pronunciation-trainer](https://github.com/Thiagohgl/ai-pronunciation-trainer) | wav2vec2-based scoring on a Python server | open (licences not checked) | **Skip**: a server with a GPU-sized model; small projects |
| Phoneme recognisers in ONNX (for example [speako-phoneme-recognizer](https://huggingface.co/robg/speako-phoneme-recognizer), about 355 MB) | Building blocks for "goodness of pronunciation" in the browser | Apache-2.0 | **Skip**: size, and we would be writing the scoring ourselves |

What exists and fits: the tip already teaches one sound a lesson in Spanish terms. If more is ever wanted, a
waveform or pitch picture of "model versus you" from the Web Audio API needs no model and judges nothing.

### 2.5 The Spanish voice reading the respelling

No open project does "English respelled for Spanish speakers" (searched GitHub and the web: only IPA dictionaries and
English-to-English respellers). `content/say-lexicon.json` and its rules are original work worth keeping. See 3.2
for checking it.

## 3. Content and data

### 3.1 Sentences

| Candidate | What it is | Licence | Verdict |
|---|---|---|---|
| [Tatoeba](https://tatoeba.org/downloads) | Crowd-written sentences with translations; a large English–Spanish set | Text CC BY 2.0 FR (part CC0): usable with a credit line. **Audio is licensed per contributor**, some non-commercial | **Skip as lesson content**: our phrases are true statements about the learner, in a controlled grammar, with slots; Tatoeba's are other people's sentences, of uneven quality and mostly Peninsular or mixed Spanish. **Adopt later** as a searchable pool for the listening step (E7) filtered to the words a learner knows |
| [VOA Learning English](https://learningenglish.voanews.com) | Slow-speed news, stories and beginner video courses with transcripts | VOA states its Learning English texts, audio and video are **public domain** (terms page not read in full) | **Adopt now for the "daily contact" links**, from unit 5 on: it is the largest free source of real, slow, human English, and the north star is contact |
| OPUS / OpenSubtitles | Subtitle pairs | unclear rights over the subtitles | Skip |
| [Wikibooks "Inglés"](https://es.wikibooks.org/wiki/Ingl%C3%A9s) | A Spanish-language English textbook | CC BY-SA | Skip: grammar-first, the opposite of the course |

### 3.2 Pronunciation dictionaries

| Candidate | What it is | Licence | Verdict |
|---|---|---|---|
| [CMUdict](https://github.com/cmusphinx/cmudict) | 134k US English words in ARPAbet with stress marks | BSD-style, attribution | **Adopt now, in the validator only**: for each lexicon word, the stressed syllable of the respelling (the capitals) must match CMUdict's primary stress, and each vowel must map to an allowed Spanish spelling (a table of about 40 rows from spec 3.3). Words not in CMUdict (names) are skipped. Also lets the generator propose a first respelling by rule instead of by guess |
| [ipa-dict](https://github.com/open-dict-data/ipa-dict) | IPA lists per language, `en_US` built from CMUdict | MIT | Skip: same data, one step removed |
| [Wiktionary through kaikki.org / Wiktextract](https://kaikki.org) | IPA, audio links, translations, senses | CC BY-SA and GFDL: share-alike reaches derived data | Adopt later, for words missing in CMUdict; keep derived files clearly separate |
| [WikiPron](https://github.com/CUNY-CL/wikipron) | Cleaned Wiktionary pronunciations | Apache-2.0 code, CC BY-SA data | Skip (covered above) |
| [eSpeak NG](https://github.com/espeak-ng/espeak-ng) | Rule-based phonemiser | GPL-3.0, fine as a tool | Adopt later: a guess for proper names |

### 3.3 Word lists and levels

| Candidate | What it is | Licence | Verdict |
|---|---|---|---|
| [CEFR-J Wordlist](https://github.com/openlanguageprofiles/olp-en-cefrj) | About 7,800 words tagged A1–B2, by Tono Lab (TUFS) | "Research and commercial purposes with no charge, provided that you cite the dataset" (checked) | **Adopt now, in the validator**: a new word above A2 before unit 9 is a warning the author must answer. Add the citation to the README |
| [NGSL](https://www.newgeneralservicelist.com) | 2,800 most useful words by frequency | CC BY-SA 4.0 (secondary source) | Adopt with or instead of CEFR-J: frequency rank is a good second opinion |
| Oxford 3000/5000, [English Vocabulary Profile](https://www.englishprofile.org) | The best-known levelled lists | Publisher copyright; EVP is free to look up, not to redistribute | **Skip**: consult by hand, never copy into the repository |
| [wordfreq](https://github.com/rspeer/wordfreq) | Frequency from many corpora | Apache-2.0 code, CC BY-SA data; frozen since 2024 | Skip: NGSL covers it |
| COCA lists | Corpus frequency | paid | Skip |

### 3.4 Checking our Spanish

| Candidate | What it is | Licence | Verdict |
|---|---|---|---|
| [LanguageTool](https://github.com/languagetool-org/languagetool) | Open grammar and spelling checker with Spanish rules | LGPL-2.1 | **Adopt later** as an advisory CI step over every `es` field (it runs offline as a Java server): authors and the generator write thousands of Spanish lines no person rereads |

## 4. Open-source learning apps and frameworks

| Project | What it solved | Licence, state | Verdict |
|---|---|---|---|
| [LibreLingo](https://github.com/LibreLingo/LibreLingo) | Duolingo-style courses written as YAML, exported to JSON for a Svelte app: skills, word and phrase lists, generated card, option and listening exercises | AGPL-3.0; **archived 19 Jun 2026**, the author says it is not maintained (a fork exists) | **Skip the code** (a build, a framework, AGPL would cover our page). **Learn**: authors write only words and phrases and the app derives every exercise type, which is the plan's "the page builds reviews and checkpoints" taken further; a `--render` of each exercise the page would derive is worth having in our validator |
| [Oppia](https://github.com/oppia/oppia) | Branching "explorations" that react to wrong answers, with a lesson editor | Apache-2.0; active; Angular on Google App Engine | **Skip**: a platform, not a library; its lessons are maths. Learn: every wrong answer gets a specific reply, never a mark |
| [H5P](https://h5p.org) | Forty embeddable exercise types (dictation, drag the words, speak the words) | MIT; active | **Skip**: needs a host (Moodle, WordPress or its Node server); its speech type is Chrome-only |
| [Anki](https://apps.ankiweb.net) | The reference spaced-repetition app | AGPL-3.0 | Skip the code. **Adopt later**: an export of "Mis frases" as an Anki or CSV file is a free gift to the few learners who use it |
| [Kolibri](https://learningequality.org/kolibri/) | Offline-first learning platform for places without internet | MIT | Skip: a server product. Learn: its offline-first channel packaging if we ever make a no-internet version |
| [Language Transfer](https://www.languagetransfer.org) | Free audio courses, including English for Spanish speakers, built on thinking from Spanish | free to use; licence for reuse **not checked** | **Learn, and link** as optional daily contact; do not copy content without permission |
| Lute, LinguaCafe, LWT | Reading with word lookup | open | Skip: for readers, not beginners |

No open project does what is distinctive here (personal true phrases with slots, a validator for grammar by session,
respellings for Spanish ears, an optional human-like tutor through ChatGPT). None of that is a reinvented wheel.

What an existing standard does better than our code:

- **The structural half of `validate_content.py`** (required fields, types, id patterns) duplicates the JSON Schema
  the generator already carries in `backend/generator/prompts.py`. One schema file checked with the `jsonschema`
  package (MIT) in the validator and sent to the model would remove the duplication. Adopt later, when the format
  next changes; the language checks (the other 80 %) stay ours.
- **`tests/logic.test.js`** uses bare `assert`; Node's built-in `node:test` gives names, isolation and a report with
  no dependency. S, whenever that file is next touched.

## 5. Cross-browser and device testing

Checked in this container (Ubuntu 24.04, Playwright 1.63): `npx playwright install webkit firefox` and
`npx playwright install-deps webkit firefox` work, and all three engines launch. What each reports on a blank page
with the iPhone 13 profile:

| Engine | `speechSynthesis` voices | Recognition | `MediaRecorder` |
|---|---|---|---|
| Chromium 158 | 0 (headless) | yes | yes |
| WebKit 26.6 (Linux build) | 4 | **no** | **no** |
| Firefox 155 | 0 | no | yes |

Loading the published site from WebKit and Firefox through this session's proxy timed out; against the local server
(`tests/local_server.py`) it was not tried. That is the first thing the adopting line checks.

| Candidate | What it is | Cost | Verdict |
|---|---|---|---|
| [Playwright](https://playwright.dev) WebKit + Firefox on `ubuntu-latest` | The same walk in three engines; `devices['iPhone 13']`, `devices['Pixel 7']` profiles | Free: a private repository has 2,000 Linux minutes a month and the job is a few minutes | **Adopt now.** `live_check.js` takes the engine from an argument; CI, which today only runs `node --check` on it, runs the local-server walk in all three before deploy. Honest limit: Linux WebKit is Safari's engine, **not iOS Safari**: no real voices, no microphone prompt, no home-screen behaviour |
| [axe-core](https://github.com/dequelabs/axe-core) + `@axe-core/playwright` | Automated accessibility rules on each screen of the walk | Free (MPL-2.0; 4.14.1, Nov 2026) | **Adopt now** |
| [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci) | Performance and best-practice budget against the live site | Free (Apache-2.0) | Adopt later: one budget (weight, time to first phrase on slow 4G) once audio files exist |
| macOS runner with real Safari or the iOS Simulator | Real Safari on a Mac | About US$ 0.06 a minute on a private repository, ten times Linux | **Skip in CI**; consider a manual monthly run only if a Safari-only bug appears |
| BrowserStack / Sauce / TestingBot open-source plans | Real phones in a cloud | Free only for public open-source projects | **Skip** while the repository is private |
| TestMu AI (LambdaTest) free plan | A few two-minute real-device sessions a month | Free | Adopt later, by hand, before a release |
| **A real-device page** | A hidden `/preview/device.html` that prints what this phone has (voices, recognition, recorder, storage, in-app browser or not) and plays one audio file | Free | **Adopt now (S)**: the owner and three relatives open one link from WhatsApp on their own phones and send a screenshot. This is the only free test of the thing that matters, and it answers the in-app browser question of 2.2 |

## 6. Design system and accessible components

What we have: our own CSS in `index.html`, Atkinson Hyperlegible Next and Literata served by us (OFL), a design pass
(`docs/design-applied.md`), one thing per screen.

| Candidate | What it is | Licence, size | Verdict |
|---|---|---|---|
| [Pico CSS](https://picocss.com) | Styles plain semantic HTML, no build, no classes | MIT; 2.1.1 (Mar 2025); 71–83 kB minified | **Skip**: we are past the stage it helps, and it would fight a finished design |
| [GOV.UK Frontend](https://github.com/alphagov/govuk-frontend) and [Design System](https://design-system.service.gov.uk) | The most-tested accessible components and patterns for the general public, older users included | MIT (6.6.0, Oct 2026); prebuilt CSS and JS exist; its typeface is not licensed for others | **Skip the code, adopt the patterns as a checklist**: "one thing per page", error messages, question pages, button size and spacing. Each pattern page documents the user research behind it |
| [USWDS](https://designsystem.digital.gov) | The US government system | public domain / MIT; heavy, needs a build | Skip |
| [Gobierno de Chile Kit Digital](https://kitdigital.gob.cl) | What Chilean public sites look like (Bootstrap based) | open (not checked) | Skip the code; a useful reference for what feels familiar and official to a Chilean older adult |
| [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/) | Reference behaviour for dialogs, tabs, disclosure | W3C licence | **Adopt as the reference** whenever a new widget is written; prefer native `<dialog>`, `<details>`, `<button>` |
| [Open Props](https://open-props.style) | CSS variables (sizes, easings) from a CDN | MIT | Skip: our variables exist |
| Web Awesome / Shoelace | Web components from a CDN | MIT | Skip: older beginners gain nothing from a component runtime |

The real substitute for a design system here is test coverage: axe (action 3), text at 200 %, and the device page.

## 7. Everything else

### 7.1 Offline and install

| Candidate | What it is | Licence | Verdict |
|---|---|---|---|
| A hand-written service worker | About sixty lines: cache the shell, serve content and audio cache-first with an update in the background | ours | **Adopt, after audio files** |
| [Workbox](https://github.com/GoogleChrome/workbox) (`workbox-sw` 7.4.1, May 2026) | Google's service-worker recipes; usable without a build by `importScripts` of a copy in our bucket | MIT | Adopt **only if** the hand-written one grows past simple: its range-request and expiry plugins are what audio caching eventually needs |
| Web app manifest | Name, icon, "add to home screen" | standard | **Adopt now (S)**: none exists; an icon on the home screen is how an older beginner finds the site again |
| [idb-keyval](https://github.com/jakearchibald/idb-keyval) | A 1 kB promise wrapper over IndexedDB | Apache-2.0 (6.3.0, Jul 2026) | Adopt later if profile storage moves from `localStorage` (the 30 kB budget is the server's, but `localStorage` is also what iOS clears first) |

### 7.2 Analytics that respect privacy

| Candidate | What it is | Licence, cost | Verdict |
|---|---|---|---|
| CloudFront standard logs + [GoAccess](https://github.com/allinurl/goaccess) | Server logs to S3, a report built on demand; no script, no cookie | MIT; S3 cents | **Adopt now.** Requests for `content/lessons/<topic>-<n>.json` already say which class was opened. Set a 90-day expiry on the log bucket and add one line to `privacidad.html` (logs hold IP addresses) |
| A first-party counter in our Lambda | Anonymous events into DynamoDB daily counters | ours | **Adopted 5 Dec 2026** in place of the logs (`docs/metrics.md`) |
| [GoatCounter](https://www.goatcounter.com) | Light privacy analytics; hosted free for non-commercial sites | EUPL-style open source | Skip: a third-party script and a second place holding visitor data, for no more than the logs give |
| [Plausible](https://github.com/plausible/analytics), [Umami](https://github.com/umami-software/umami) | Privacy dashboards | AGPL / MIT; need a database server or a paid plan | Skip |
| Cloudflare Web Analytics | Free beacon | proprietary | Skip: a third party on a page that promises none |
| Google Analytics | | | Skip |

### 7.3 Feedback and errors

| Candidate | What it is | Verdict |
|---|---|---|
| A two-field form posting to our API, forwarded by the existing SNS topic to the owner's inbox | ours, about thirty lines; fits "every notification reaches the owner's inbox" | **Adopt now (S)** |
| A "write to us on WhatsApp" link (`wa.me`) | The channel every Chilean grandparent already uses; free | Adopt if the owner wants to publish a number: his decision |
| [Formbricks](https://github.com/formbricks/formbricks), Tally, Google Forms | Survey tools | Skip: a server to run, or a third party |
| Sentry (free tier), GlitchTip | Error tracking | Skip. `window.onerror` posting one line to our API, rate-limited, covers a page this small |

### 7.4 Sign-in

Google sign-in is already the provider's own flow; nothing to replace. Amazon Cognito would add a hosted page in
English and a monthly-active-user price for nothing we need.

## 8. What was not done, and open questions for the owner

- No audio was rendered: the Kokoro voice, its speed setting and how it says Chilean names are unheard. Action 1
  starts with the listening spike, and the owner's ear decides between Kokoro (free) and Polly (about US$ 3 once).
- Whether WhatsApp, Facebook and Instagram open our link in an in-app browser on common Chilean phones, and what
  those browsers can do, needs the device page of section 5.
- GitHub's repository pages could not be read through its API from this session; maintenance dates come from npm,
  Hugging Face and the project pages cited.
- Typed names in phrases (131 strings) keep the phone's voice until someone decides on on-demand rendering.
- The generator's topics: render audio in the worker (more Lambda time, a model in the package) or leave them on the
  phone's voice.

## 9. Sources

Scheduling: <https://github.com/open-spaced-repetition/ts-fsrs>, <https://www.npmjs.com/package/ts-fsrs>,
<https://www.npmjs.com/package/femto-fsrs>.
Speech out: <https://huggingface.co/hexgrad/Kokoro-82M>, <https://www.npmjs.com/package/kokoro-js>,
<https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX>, <https://github.com/OHF-Voice/piper1-gpl>,
<https://huggingface.co/rhasspy/piper-voices>, <https://github.com/rhasspy/piper/discussions/271>,
<https://aws.amazon.com/polly/pricing/>, <https://readium.org/speech/docs/WebSpeech.html>,
<https://developer.apple.com/forums/thread/764438>,
<https://groups.google.com/a/chromium.org/g/blink-dev/c/XpkevOngqUs>, <https://github.com/leaonline/easy-speech>.
Speech in: <https://developer.mozilla.org/docs/Web/API/SpeechRecognition/processLocally>,
<https://caniuse.com/speech-recognition>, <https://caniuse.com/mdn-api_speechrecognition_processlocally>,
<https://github.com/moonshine-ai/moonshine>, <https://huggingface.co/onnx-community/moonshine-tiny-ONNX>,
<https://www.npmjs.com/package/vosk-browser>, <https://github.com/k2-fsa/sherpa-onnx>,
<https://github.com/huggingface/transformers.js>, <https://github.com/Halleck45/OpenPronounce>,
<https://huggingface.co/robg/speako-phoneme-recognizer>.
Data: <https://tatoeba.org/downloads>, <https://en.wiki.tatoeba.org>, <https://github.com/cmusphinx/cmudict>,
<https://github.com/open-dict-data/ipa-dict>, <https://kaikki.org>, <https://github.com/CUNY-CL/wikipron>,
<https://github.com/openlanguageprofiles/olp-en-cefrj>, <https://www.newgeneralservicelist.com>,
<https://learningenglish.voanews.com/p/5373.html>, <https://github.com/languagetool-org/languagetool>.
Apps: <https://github.com/LibreLingo/LibreLingo>, <https://github.com/oppia/oppia>, <https://h5p.org>,
<https://www.languagetransfer.org>.
Testing: <https://playwright.dev/docs/browsers>, <https://github.com/dequelabs/axe-core>,
<https://docs.github.com/en/billing/reference/actions-runner-pricing>, <https://www.browserstack.com/open-source>.
Design: <https://picocss.com>, <https://design-system.service.gov.uk>, <https://www.w3.org/WAI/ARIA/apg/patterns/>.
Other: <https://github.com/GoogleChrome/workbox>, <https://github.com/allinurl/goaccess>,
<https://www.goatcounter.com>, <https://github.com/jakearchibald/idb-keyval>.
