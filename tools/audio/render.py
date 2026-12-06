#!/usr/bin/env python3
"""Renders the page's English sentences to audio files with Kokoro-82M (voice af_heart; am_michael for the
second person of a conversation, sentences with "voice": "b"), slow and normal.

    python3 tools/audio/render.py --sentences todo.json --out out/ --model-dir model/ [--shard K --of N]

todo.json: {"sentences": [{"id", "text"}]} (tools/audio/plan.py writes it: only what is not rendered yet).
For each sentence four files go to out/f/: <id>-s.webm, <id>-n.webm (Opus) and <id>-s.mp3, <id>-n.mp3 (for
Safari on iPhones before iOS 17.4, which cannot play WebM), all at the same loudness (pins.json 'loudness': ffmpeg's
loudnorm in two passes, then each encoded file measured: a true peak over the ceiling is rendered again lower). out/timings.json holds
{"<id>": [[slow], [normal]]}: when each word starts, in hundredths of a second, from the model's own durations
(or 0 where the words of the text and the words the model spoke do not line up one to one).

The model, the voice, the two speeds and the encoder settings are pinned in tools/audio/pins.json; a change
there is a new version directory in the bucket, so nothing old is ever mixed with new.
"""
import argparse, hashlib, json, subprocess, sys, time
from pathlib import Path

import numpy as np

from measure import ebur128, speech_seconds

HERE = Path(__file__).resolve().parent
PINS = json.loads((HERE / 'pins.json').read_text())
SR = 24000


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(1 << 20), b''):
            h.update(block)
    return h.hexdigest()


def load_model(model_dir):
    from kokoro_onnx import Kokoro
    files = {}
    for kind in ('model', 'voices'):
        p = Path(model_dir) / PINS[kind]['file']
        got = sha256(p)
        if got != PINS[kind]['sha256']:
            sys.exit(f'{p}: sha256 {got} is not the pinned {PINS[kind]["sha256"]}')
        files[kind] = str(p)
    k = Kokoro(files['model'], files['voices'])
    if not k.has_timings:
        sys.exit('the pinned model must expose phoneme durations')
    return k


def normalise(x):
    """One loudness for every file: RMS of the spoken part at -20 dBFS, never over 0.89 of full scale; 80 ms of
    silence before the first sound and 150 ms after the last, whatever the model left. Returns (audio, shift in s):
    shift is what to add to a time in the model's audio to get the time in the file."""
    x = np.asarray(x, dtype=np.float32)
    loud = np.flatnonzero(np.abs(x) > 0.01)
    if not len(loud):
        return x, 0.0
    a, b = int(loud[0]), int(loud[-1]) + 1
    lead, tail = int(0.08 * SR), int(0.15 * SR)
    start = max(0, a - lead)
    body = x[start:min(len(x), b + tail)]
    pad_front = lead - (a - start)
    voiced = x[a:b]
    rms = float(np.sqrt(np.mean(voiced[np.abs(voiced) > 0.01] ** 2)))
    gain = min(10 ** (-20 / 20) / max(rms, 1e-6), 0.89 / float(np.max(np.abs(voiced))))
    y = np.concatenate([np.zeros(pad_front, np.float32), body * gain, np.zeros(max(0, tail - (len(x) - b)), np.float32)])
    if len(y) < int(0.6 * SR):   # EBU R128 needs a whole 400 ms block: a file of one short word gets more silence after
        y = np.concatenate([y, np.zeros(int(0.6 * SR) - len(y), np.float32)])
    fade = int(0.01 * SR)   # the first 10 ms of sound fade in: a sharp start after silence makes the encoders overshoot
    y[lead:lead + fade] *= np.linspace(0, 1, len(y[lead:lead + fade]), dtype=np.float32)
    return y, (pad_front - start) / SR


# The model's phonemes do not come one group per word: espeak joins a short word to the next ("was the" is one
# group, "wʌzðə") and splits others ("JavaScript" is two). Each word is phonemized alone and the two sequences are
# aligned (edit distance), so every word gets the time of its own first phoneme. ALIGN['k'] is the loaded model.
ALIGN = {'k': None, 'cache': {}}
PUNCT = set('.,!?;:—–-…"()“”‘’«»\'')


def _phonemes(word):
    c = ALIGN['cache']
    if word not in c:
        c[word] = [ch for ch in ALIGN['k'].tokenizer.phonemize(word, PINS['lang']) if ch.strip() and ch not in PUNCT] or ['?']
    return c[word]


def word_starts(text, timings, shift):
    """Start of each word of the text (split on spaces), in hundredths of a second, from the model's phoneme
    timings; None when they cannot be placed."""
    words = text.split()
    A = [(t.phoneme, t.start) for t in timings if t.phoneme.strip() and not all(ch in PUNCT for ch in t.phoneme)]
    if not A or not words:
        return None
    if ALIGN['k'] is None:   # no phonemizer: one group of phonemes per word, or nothing
        groups, cur = [], None
        for t in timings:
            if t.phoneme == ' ':
                cur = None
            elif t.phoneme.strip() and not all(ch in PUNCT for ch in t.phoneme) and cur is None:
                cur = t.start
                groups.append(cur)
        starts = groups if len(groups) == len(words) else None
    else:
        B, owner = [], []
        for i, w in enumerate(words):
            ph = _phonemes(w.strip(''.join(PUNCT)) or w)
            B += ph
            owner += [i] * len(ph)
        n, m = len(A), len(B)
        D = [[0] * (m + 1) for _ in range(n + 1)]
        for i in range(1, n + 1):
            D[i][0] = i
        for j in range(1, m + 1):
            D[0][j] = j
        for i in range(1, n + 1):
            ai, Di, Dp = A[i - 1][0], D[i], D[i - 1]
            for j in range(1, m + 1):
                Di[j] = min(Dp[j - 1] + (ai != B[j - 1]), Dp[j] + 1, Di[j - 1] + 1)
        first, i, j = [None] * len(words), n, m
        while i and j:
            if D[i][j] == D[i - 1][j - 1] + (A[i - 1][0] != B[j - 1]):
                first[owner[j - 1]] = i - 1   # walking back: the last write is the word's first phoneme
                i, j = i - 1, j - 1
            elif D[i][j] == D[i - 1][j] + 1:
                i -= 1
            else:
                j -= 1
        if first[0] is None:
            first[0] = 0
        for w in range(1, len(words)):   # a word with nothing aligned starts with the next one that has
            if first[w] is None:
                first[w] = next((x for x in first[w + 1:] if x is not None), first[w - 1])
        starts = [A[x][1] for x in first]
        for w in range(1, len(starts)):
            starts[w] = max(starts[w], starts[w - 1])
    if not starts:
        return None
    out = [max(0, round((g + shift) * 100)) for g in starts]
    return out if all(b2 >= a2 for a2, b2 in zip(out, out[1:])) else None


# Words a slow speaker does not pause after: an article, a preposition or a possessive belongs to the next word.
CLINGS = set('a an the to of in on at for with from by about into my your his her its our their this that these those and or but'.split())


def pause_plan(words, cfg, dense=False):
    """Before which words the slow file pauses (indexes): after a comma or a stop; in a short phrase
    (cfg['short'] words or fewer) before every word; in a longer one after every cfg['every'] words (dense: before
    every word). Never right after a word of CLINGS (the pause moves on to the next word)."""
    at, run, short = set(), 0, len(words) <= cfg['short']
    for i in range(1, len(words)):
        prev = words[i - 1]
        run += 1
        if prev[-1] in ',.?!;:':
            at.add(i); run = 0
        elif prev.lower().strip('"\'“”‘’') in CLINGS:
            continue
        elif short or dense or run >= cfg['every']:
            at.add(i); run = 0
    return at


def _json_tail(err):
    t = err.decode('utf-8', 'replace')
    return json.loads(t[t.rindex('{'):t.rindex('}') + 1])


def loudness(ffmpeg, path_or_pcm):
    """Integrated loudness (LUFS) and true peak (dBTP) of a file, or of 24 kHz s16 PCM, by ffmpeg's loudnorm."""
    src = ['-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0'] if isinstance(path_or_pcm, bytes) else ['-i', str(path_or_pcm)]
    r = subprocess.run([ffmpeg, '-hide_banner', '-nostats', *src, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'],
                       input=path_or_pcm if isinstance(path_or_pcm, bytes) else None, capture_output=True)
    m = _json_tail(r.stderr)
    return float(m['input_i']), float(m['input_tp'])


def limit(ffmpeg, pcm, ceiling_db, release=30):
    """A lookahead limiter holding the samples to ceiling_db (dBFS), at the file's own rate: limiting at a higher rate
    and coming back down rings past the limit on a sharp burst ("Book club"), so the true peak is held by lowering
    the ceiling until the measured true peak fits (loudnorm)."""
    lim = max(0.0625, min(1.0, 10 ** (ceiling_db / 20)))
    af = f'alimiter=limit={lim:.4f}:attack=1:release={release}:level=disabled:latency=1'
    r = subprocess.run([ffmpeg, '-hide_banner', '-nostats', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-af', af,
                        '-f', 's16le', '-ar', str(SR), '-ac', '1', 'pipe:1'], input=pcm, capture_output=True)
    if r.returncode or len(r.stdout) < len(pcm) * 0.9:
        raise RuntimeError('alimiter: ' + r.stderr.decode()[-300:])
    return r.stdout[:len(pcm)]


def sample_peak_db(pcm):
    x = np.abs(np.frombuffer(pcm, '<i2').astype(np.float32))
    return 20 * np.log10(max(1.0, float(x.max())) / 32767)


def gain(ffmpeg, pcm, db):
    r = subprocess.run([ffmpeg, '-hide_banner', '-nostats', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-af', f'volume={db:.2f}dB',
                        '-f', 's16le', '-ar', str(SR), '-ac', '1', 'pipe:1'], input=pcm, capture_output=True)
    if r.returncode or len(r.stdout) < len(pcm) * 0.9:
        raise RuntimeError('volume: ' + r.stderr.decode()[-300:])
    return r.stdout


def loudnorm(ffmpeg, pcm, extra=0.0, shift=0.0, fast=False):
    """The PCM at the pinned loudness (pins.json 'loudness'), in two passes as ffmpeg's loudnorm does: the first
    measures it (EBU R128 integrated loudness and true peak, by loudnorm), the second applies one gain for the whole
    file (loudnorm's linear mode; its dynamic mode is audible on a two-second phrase). The model often starts a
    phrase with one burst 3 to 6 dB above the rest of it, and the target leaves only 'lufs' to 'true_peak' between
    loudness and peak: before the gain, a limiter holds the peaks to 'true_peak' less 'margin' (less `extra` too,
    which the caller raises when an encoder pushed a peak over the ceiling), measured again and lowered until they
    fit. So the loudness is always the target (moved by `shift`) and the peaks give way, never the other way round.
    Returns (pcm, passes of the limiter)."""
    L = PINS['loudness']
    target = L['lufs'] + shift
    peak = L['true_peak'] - L['margin'] - extra   # the true peak wanted once the gain is applied
    i, tp = loudness(ffmpeg, pcm)
    passes = 0
    while tp + (target - i) > peak + 0.05 and passes < (12 if fast else 8):
        over = tp + (target - i) - peak
        # fast: a 5 ms release holds a short word's burst without pulling its vowel down with it
        pcm = limit(ffmpeg, pcm, sample_peak_db(pcm) - over - 0.1, 5 if fast else 30)
        i, tp = loudness(ffmpeg, pcm)
        passes += 1
    return gain(ffmpeg, pcm, target - i), passes


def stretch(ffmpeg, x, factor):
    """The audio slowed to `factor` of its speed (0.5 to 1) at the same pitch, by ffmpeg's atempo."""
    pcm = (np.clip(np.asarray(x, dtype=np.float32), -1, 1) * 32767).astype('<i2').tobytes()
    chain = f'atempo={factor:.4f}' if factor >= 0.5 else f'atempo=0.5,atempo={factor / 0.5:.4f}'
    r = subprocess.run([ffmpeg, '-hide_banner', '-nostats', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-af', chain,
                        '-f', 's16le', '-ar', str(SR), '-ac', '1', 'pipe:1'], input=pcm, capture_output=True)
    if r.returncode or len(r.stdout) < len(pcm) * 0.9:
        raise RuntimeError('atempo: ' + r.stderr.decode()[-300:])
    return np.frombuffer(r.stdout, '<i2').astype(np.float32) / 32767


def slow_text(text, cfg, dense=False):
    """The text the model reads for the slow file: a comma where pause_plan wants a pause, so the model makes the
    pause itself. Inserting silence into the model's audio cut through sounds (the model's phoneme times run up to
    0.2 s behind the sound, so a cut before "fencing" left its "f" before the silence)."""
    words = text.split()
    plan = pause_plan(words, cfg, dense)
    return ' '.join(w + (',' if i + 1 in plan and w[-1] not in ',.?!;:' else '') for i, w in enumerate(words))


def speech_time(pcm):
    """Seconds with sound in 24 kHz s16 PCM, as ffmpeg's silencedetect (-40 dBFS, 40 ms) and tools/audio/measure.py
    count them: every stretch of 40 ms or more under -40 dBFS is silence, the rest is speech."""
    x = np.abs(np.frombuffer(pcm, '<i2').astype(np.float32) / 32767)
    quiet = (x < 10 ** (-40 / 20)).astype(np.int8)
    edges = np.flatnonzero(np.diff(np.concatenate([[0], quiet, [0]])))
    silent = sum(int(e - st) for st, e in zip(edges[0::2], edges[1::2]) if e - st >= int(0.04 * SR))
    return (len(x) - silent) / SR


LEAD_INS = ('So. ', 'Right. ', 'Okay. ', 'So... ')   # read before the text and cut off (synth_after)


def synth(k, text, voice, speed):
    """The model's audio of text, and when each of its words starts (seconds, or None): after a lead-in that is cut
    off (synth_after), or, for the rare text that leaves no pause after either lead-in, as the model says it."""
    for lead in LEAD_INS:
        try:
            return synth_after(k, lead, text, voice, speed)
        except RuntimeError:
            continue
    a, sr, tm = k.create_timed(text, voice=voice, speed=speed, lang=PINS['lang'])
    cs = word_starts(text, tm, 0.0)
    return np.asarray(a, dtype=np.float32), ([c / 100 for c in cs] if cs else None)


def synth_after(k, lead, text, voice, speed):
    """The model's audio of text, and when each of its words starts (seconds, or None). The model sounds a vowel at
    the very start of what it reads, longer at slow speeds (a listener heard "And do you have a pet?"), and the
    sound of a first word starts up to 0.3 s before the time the model reports, so the start cannot be cut by time.
    So the model reads the lead-in first, and the audio is cut in the silence its full stop leaves: the text then
    starts as the model says a sentence that follows another, whole."""
    full = lead + text
    a, sr, tm = k.create_timed(full, voice=voice, speed=speed, lang=PINS['lang'])
    x = np.asarray(a, dtype=np.float32)
    cs = word_starts(full, tm, 0.0)
    dot = next((t.start for t in tm if t.phoneme == '.'), None)
    if dot is None:
        raise RuntimeError('the lead-in has no full stop')
    nxt = cs[1] / 100 if cs and len(cs) > 1 else dot + 0.6
    hop = int(0.005 * SR)
    lo, hi = max(0, int((dot - 0.1) * SR)), min(len(x) - hop * 2, int((nxt + 0.05) * SR))
    env = np.array([20 * np.log10(max(1e-7, float(np.sqrt(np.mean(x[i:i + hop * 2] ** 2))))) for i in range(lo, hi, hop)])
    if not len(env):
        raise RuntimeError('no room after the lead-in')
    top = 20 * np.log10(max(1e-7, float(np.max(np.abs(x)))))
    # At slow speeds the full stop leaves a silence; at 0.9 often only a dip, which is no place to cut (it can be the
    # start of the next word): the longest stretch 35 dB under the loudest sample, at least 20 ms, or the next lead-in.
    best, run, start = (0, 0), 0, 0
    for j, e in enumerate(env):
        if e < top - 35:
            if not run:
                start = j
            run += 1
            if run > best[1]:
                best = (start, run)
        else:
            run = 0
    if best[1] < 4:   # 20 ms: a real gap between the lead-in and the text, not a dip inside a word
        raise RuntimeError('no pause after the lead-in')
    end = best[0] + best[1]
    cut = lo + max(best[0], end - 4) * hop   # 20 ms before the sound comes back, or the start of a short dip
    starts = [c / 100 - cut / SR for c in cs[1:]] if cs and len(cs) > 1 else None
    return x[cut:], starts


def slow_base(k, text, voice):
    """The slow file before it is stretched: the text with commas between word groups (slow_text), so that the
    model makes the pauses itself, read at pins 'slow' 'speed'. Returns (audio, timings, word starts in seconds or
    None)."""
    a, starts = synth(k, slow_text(text, PINS['slow']), voice, PINS['slow']['speed'])
    return a, None, starts


def encode(ffmpeg, pcm, path, codec):
    args = {'webm': ['-c:a', 'libopus', '-b:a', PINS['opus_bitrate'], '-application', 'voip', '-f', 'webm'],
            'mp3': ['-c:a', 'libmp3lame', '-b:a', PINS['mp3_bitrate'], '-ar', '24000', '-f', 'mp3']}[codec]
    r = subprocess.run([ffmpeg, '-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0',
                        '-map_metadata', '-1', *args, str(path)], input=pcm, capture_output=True)
    if r.returncode or not path.exists() or path.stat().st_size < 200:
        raise RuntimeError(f'ffmpeg {codec}: {r.stderr.decode()[:300]}')


def phase_rotate(ffmpeg, pcm):
    """One all-pass filter at 200 Hz: the same sound (an all-pass leaves every frequency at its level), but a
    vowel's waveform comes out more even, 2.5 to 4 dB less peak for the same loudness ("Book fair" 20.7 dB from
    peak to loudness, 16.8 after), as broadcast speech processors do; the limiter then has that much less to do."""
    r = subprocess.run([ffmpeg, '-hide_banner', '-nostats', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-af', 'allpass=f=200:t=q:w=0.7',
                        '-f', 's16le', '-ar', str(SR), '-ac', '1', 'pipe:1'], input=pcm, capture_output=True)
    if r.returncode or len(r.stdout) < len(pcm) * 0.9:
        raise RuntimeError('allpass: ' + r.stderr.decode()[-300:])
    return r.stdout[:len(pcm)]


def prepare(ffmpeg, audio, extra=0.0, nudge=0.0, rotate=False, fast=False):
    """normalise (phase_rotate when asked) and loudnorm: (pcm, shift of the word times, seconds, limiter passes)."""
    y, shift = normalise(audio)
    if len(y) < SR * 0.15:
        raise RuntimeError('no sound')
    raw = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()
    if rotate:
        raw = phase_rotate(ffmpeg, raw)
    pcm, passes = loudnorm(ffmpeg, raw, extra, nudge, fast)
    return pcm, shift, len(y) / SR, passes


def scaled(pcm, db):
    """s16 PCM made db louder or quieter."""
    if not db:
        return pcm
    x = np.frombuffer(pcm, '<i2').astype(np.float32) * 10 ** (db / 20)
    return np.clip(np.round(x), -32768, 32767).astype('<i2').tobytes()


def make_files(ffmpeg, audio, stem, formats=None):
    """The files of one speed, each format encoded and measured with ebur128 (measure.py's meter) until it is in the
    loudness range and under the peak ceiling. Each format is held on its own, because the encoders overshoot
    differently (Opus adds 2 to 3.5 dB on the burst of a short word such as "Fall", MP3 next to nothing): its peaks
    held lower by the limiter (from the third try with an all-pass at 200 Hz that evens the waveform, and a faster
    limiter), its level nudged to the middle of the range, and at last a little quieter, still in the range. Returns
    (pcm, shift of the word times, seconds, readings, how)."""
    L, formats = PINS['loudness'], formats or PINS['formats']
    lo_ok, hi_ok = L['range'][0] + L['guard'], L['range'][1] - L['guard']
    extra = {codec: 0.0 for codec in formats}
    per = {codec: 0.0 for codec in formats}
    nudge = {codec: 0.0 for codec in formats}
    for attempt in range(8):
        made, readings = {}, []
        for codec in formats:
            key = (extra[codec], nudge[codec])
            if key not in made:
                made[key] = prepare(ffmpeg, audio, extra[codec], nudge[codec], rotate=attempt >= 2, fast=attempt >= 3)
            pcm, shift, seconds, passes = made[key]
            p = stem.with_name(f'{stem.name}.{codec}')
            encode(ffmpeg, scaled(pcm, per[codec]), p, codec)
            readings.append(ebur128(ffmpeg, p))
        ok = True
        for codec, (li, tp) in zip(formats, readings):
            over = tp - L['ceiling']
            if over > 0:   # the encoder pushed a peak over: hold this format's peaks lower, then a little quieter
                ok = False
                extra[codec] += over + 0.3
                if attempt >= 4:
                    nudge[codec] -= min(over + 0.1, max(0.0, li - lo_ok))
            if not lo_ok <= li <= hi_ok:   # each format to the middle of the range on its own
                ok = False
                per[codec] += (lo_ok + hi_ok) / 2 - li
        if ok:
            pcm, shift, seconds, passes = made[(extra[formats[0]], nudge[formats[0]])]
            how = (f'limited x{passes}' if passes else 'gain only') + (' +again' if attempt else '') + (' +rotated' if attempt >= 2 else '')
            return pcm, shift, seconds, readings, how
    raise RuntimeError(f'loudness {[round(li, 2) for li, _ in readings]} LUFS, true peak {max(tp for _, tp in readings):.2f} dBTP after eight tries')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--sentences', required=True); ap.add_argument('--out', required=True); ap.add_argument('--model-dir', required=True)
    ap.add_argument('--shard', type=int, default=0); ap.add_argument('--of', type=int, default=1)
    ap.add_argument('--limit', type=int, default=0)
    a = ap.parse_args()
    import imageio_ffmpeg
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    todo = [s for i, s in enumerate(json.loads(Path(a.sentences).read_text())['sentences']) if i % a.of == a.shard]
    if a.limit:
        todo = todo[:a.limit]
    out = Path(a.out); (out / 'f').mkdir(parents=True, exist_ok=True)
    timings, failed, t0, seconds, size, lufs = {}, [], time.time(), 0.0, 0, {'i': [], 'tp': []}
    ratios, factors, mp3_only = [], [], []
    cfg = PINS['slow']
    if todo:
        k = load_model(a.model_dir)
        ALIGN['k'] = k
        k.create('Warm up.', voice=PINS['voice'], speed=1.0, lang=PINS['lang'])
    for n, s in enumerate(todo):
        try:
            text, voice = s['text'], PINS['voice_b'] if s.get('voice') == 'b' else PINS['voice']
            # The normal file first: the slow one is measured against what it says, as measure.py measures them.
            a_n, starts_n = synth(k, text, voice, PINS['normal_speed'])
            # Opus pushes the burst of a few short words ("Fall", "Girl") over the peak ceiling whatever is done; such
            # a sentence is made as MP3 only, and its index entry says so (the page and the service worker read it).
            formats = PINS['formats']
            try:
                pcm_n, shift_n, sec_n, read_n, how_n = make_files(ffmpeg, a_n, out / 'f' / f'{s["id"]}-n')
            except RuntimeError:
                formats = ['mp3']
                for p in (out / 'f').glob(s['id'] + '-*'):
                    p.unlink()
                pcm_n, shift_n, sec_n, read_n, how_n = make_files(ffmpeg, a_n, out / 'f' / f'{s["id"]}-n', formats)
            speech_n = speech_time(pcm_n)
            # The slow one: the model's slow reading with its pauses, stretched at the same pitch until what it says
            # (its time with sound, pauses left out) is 'stretch_to' times the normal one, so that the words
            # themselves are slower and not only the silence between them.
            base, tm_s, starts0 = slow_base(k, text, voice)
            factor = 1.0
            for attempt in range(4):
                y = stretch(ffmpeg, base, factor) if factor < 0.999 else base
                r = speech_time(prepare(ffmpeg, y)[0]) / speech_n if speech_n else 0.0
                if r >= cfg['min_ratio'] or factor <= cfg['stretch_floor'] + 1e-6:
                    break
                factor = max(cfg['stretch_floor'], factor * r / cfg['stretch_to'])
            # Then as measure.py will measure the files themselves, each format against its own normal file: the
            # encoders blur a short word's edges differently, so the files can read a little under the PCM.
            for attempt in range(6):
                try:
                    pcm_s, shift_s, sec_s, read_s, how_s = make_files(ffmpeg, y, out / 'f' / f'{s["id"]}-s', formats)
                except RuntimeError:
                    if formats == ['mp3']:
                        raise
                    formats = ['mp3']
                    for p in (out / 'f').glob(s['id'] + '-*.webm'):
                        p.unlink()
                    pcm_s, shift_s, sec_s, read_s, how_s = make_files(ffmpeg, y, out / 'f' / f'{s["id"]}-s', formats)
                r = min(speech_seconds(ffmpeg, out / 'f' / f'{s["id"]}-s.{codec}') / speech_seconds(ffmpeg, out / 'f' / f'{s["id"]}-n.{codec}')
                        for codec in formats)
                if r >= cfg['min_ratio'] or factor <= cfg['stretch_floor'] + 1e-6:
                    break
                factor = max(cfg['stretch_floor'], factor * r / cfg['stretch_to'])
                y = stretch(ffmpeg, base, factor)
            if r < cfg['gate']:
                raise RuntimeError(f'slow says its words only {r:.2f} times as long as normal')
            ratios.append(r); factors.append(factor)
            for how, rd in ((how_s, read_s), (how_n, read_n)):
                lufs[how] = lufs.get(how, 0) + 1
                lufs['i'].append(rd[-1][0]); lufs['tp'].append(max(tp for _, tp in rd))
            size += sum((out / 'f' / f'{s["id"]}-{tag}.{codec}').stat().st_size for tag in 'sn' for codec in formats)
            seconds += sec_s + sec_n
            # when each word starts, in the files: the model's times, stretched, moved by what normalise trimmed
            slow_t = [max(0, round((t / factor + shift_s) * 100)) for t in starts0] if starts0 else 0
            timings[s['id']] = [slow_t, [max(0, round((t + shift_n) * 100)) for t in starts_n] if starts_n else 0] + (['mp3'] if formats == ['mp3'] else [])
            if formats == ['mp3']:
                mp3_only.append(s['id'])
        except Exception as e:   # one sentence that cannot be rendered stays on the phone's own voice
            failed.append(s['id'])
            for p in (out / 'f').glob(s['id'] + '-*'):
                p.unlink()
            print(f'FAILED {s["id"]} «{s["text"]}»: {e}', file=sys.stderr)
        if (n + 1) % 50 == 0:
            print(f'{n + 1}/{len(todo)} in {time.time() - t0:.0f} s', flush=True)
    ratios.sort(); factors.sort()
    stats = {'sentences': len(timings), 'failed': failed, 'render_s': round(time.time() - t0, 1), 'audio_s': round(seconds, 1), 'bytes': size,
             'no_timings': sum(1 for v in timings.values() for x in v[:2] if not x),
             # loudness of the files as served (the last format of pins.json, MP3): integrated LUFS, true peak
             'lufs_min': min(lufs['i'], default=0), 'lufs_max': max(lufs['i'], default=0), 'tp_max': max(lufs['tp'], default=0),
             'loudnorm': {key: v for key, v in lufs.items() if key not in ('i', 'tp')},
             # slow speech over normal speech (time with sound, as measure.py counts it), and the stretch used
             'slow_ratio_min': round(ratios[0], 2) if ratios else 0, 'slow_ratio_median': round(ratios[len(ratios) // 2], 2) if ratios else 0,
             'slow_under_target': sum(1 for r in ratios if r < cfg['min_ratio']),
             'stretch_min': round(factors[0], 2) if factors else 0, 'stretch_median': round(factors[len(factors) // 2], 2) if factors else 0,
             'mp3_only': mp3_only}
    (out / 'timings.json').write_text(json.dumps({'timings': timings, 'stats': stats}, separators=(',', ':')))
    print(json.dumps(stats))
    # A sentence that cannot be made within the limits keeps the phone's voice and is tried again by the next run;
    # only many failures fail the job, which means something is broken.
    if failed and len(failed) > max(30, len(todo) // 20):
        sys.exit('too many sentences failed')


if __name__ == '__main__':
    main()
