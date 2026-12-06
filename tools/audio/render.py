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

from measure import ebur128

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


def limit(ffmpeg, pcm, ceiling_db):
    """A lookahead limiter, run at four times the rate so that it sees true peaks, holding the peaks to ceiling_db
    (dBFS); it touches the bursts above it and nothing else."""
    lim = max(0.0625, min(1.0, 10 ** (ceiling_db / 20)))
    af = f'aresample={SR * 4},alimiter=limit={lim:.4f}:attack=2:release=40:level=disabled:latency=1,aresample={SR}'
    r = subprocess.run([ffmpeg, '-hide_banner', '-nostats', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-af', af,
                        '-f', 's16le', '-ar', str(SR), '-ac', '1', 'pipe:1'], input=pcm, capture_output=True)
    if r.returncode or len(r.stdout) < len(pcm) * 0.9:
        raise RuntimeError('alimiter: ' + r.stderr.decode()[-300:])
    return r.stdout[:len(pcm)]


def gain(ffmpeg, pcm, db):
    r = subprocess.run([ffmpeg, '-hide_banner', '-nostats', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-af', f'volume={db:.2f}dB',
                        '-f', 's16le', '-ar', str(SR), '-ac', '1', 'pipe:1'], input=pcm, capture_output=True)
    if r.returncode or len(r.stdout) < len(pcm) * 0.9:
        raise RuntimeError('volume: ' + r.stderr.decode()[-300:])
    return r.stdout


def loudnorm(ffmpeg, pcm, extra=0.0, shift=0.0):
    """The PCM at the pinned loudness (pins.json 'loudness'), in two passes as ffmpeg's loudnorm does: the first
    measures it (EBU R128 integrated loudness and true peak, by loudnorm), the second applies one gain for the whole
    file (loudnorm's linear mode; its dynamic mode is audible on a two-second phrase). The model often starts a
    phrase with one burst 3 to 6 dB above the rest of it, and the target leaves only 'lufs' to 'true_peak' between
    loudness and peak: before the gain, a limiter holds the peaks to that distance less 'margin' (and less `extra`,
    which the caller raises when the encoder pushed a peak over the ceiling), measured again until they fit. So the
    loudness is always the target (moved by `shift` when an encoded file read outside the range) and the peaks give
    way, never the other way round. Returns (pcm, passes of the limiter)."""
    L = PINS['loudness']
    target = L['lufs'] + shift
    room = L['true_peak'] - target - L['margin'] - extra
    i, tp = loudness(ffmpeg, pcm)
    passes = 0
    while tp - i > room + 0.1 and passes < 4:
        pcm = limit(ffmpeg, pcm, i + room - 0.6 - 0.4 * passes)   # the limiter lets a little through: aim under
        i, tp = loudness(ffmpeg, pcm)
        passes += 1
    return gain(ffmpeg, pcm, target - i), passes


def clean_onset(audio, tm):
    """The model sometimes sounds a short vowel before the first word, longer at slow speeds ("And do you have a
    pet?" to a listener): everything before the quietest 10 ms of the 150 ms that precede the first phoneme is made
    silent (with a 5 ms fade), so the file starts with the word. The timings stay valid: nothing is moved."""
    first = next((t.start for t in tm if t.phoneme.strip() and not all(ch in PUNCT for ch in t.phoneme)), None)
    x = np.array(audio, dtype=np.float32)
    if first is None:
        return x
    win, step, fade = int(0.01 * SR), int(0.002 * SR), int(0.005 * SR)
    lo, hi = max(0, int((first - 0.15) * SR)), max(0, int((first - 0.005) * SR) - win)
    if hi <= lo:
        return x
    e = [float(np.sum(x[j:j + win] ** 2)) for j in range(lo, hi, step)]
    cut = lo + int(np.argmin(e)) * step + win // 2
    x[:cut] = 0
    x[cut:cut + fade] *= np.linspace(0, 1, len(x[cut:cut + fade]), dtype=np.float32)
    return x


def voiced(x):
    """Seconds from the first to the last sound of the model's audio."""
    loud = np.flatnonzero(np.abs(np.asarray(x)) > 0.01)
    return (loud[-1] - loud[0]) / SR if len(loud) else 0.0


def stretch(ffmpeg, x, factor):
    """The audio slowed to `factor` of its speed (0.5 to 1) at the same pitch, by ffmpeg's atempo."""
    pcm = (np.clip(np.asarray(x, dtype=np.float32), -1, 1) * 32767).astype('<i2').tobytes()
    r = subprocess.run([ffmpeg, '-hide_banner', '-nostats', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-af', f'atempo={factor:.4f}',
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


def lengthen_pauses(x, starts, need, cap):
    """Adds up to `need` seconds of silence inside the silences the model already made between words (a run of
    at least 30 ms 40 dB under the loudest 10 ms, between the first and the last sound, ending in the 0.3 s before
    a word's start), each pause at most `cap` seconds long: there is no sound there to cut. Returns (audio, starts)."""
    x = np.asarray(x, dtype=np.float32)
    if need <= 0 or not starts or len(starts) < 2:
        return x, starts
    hop = int(0.01 * SR)
    env = np.array([float(np.sqrt(np.mean(x[i:i + hop] ** 2))) for i in range(0, len(x) - hop + 1, hop)])
    if not len(env) or env.max() <= 0:
        return x, starts
    db = 20 * np.log10(np.maximum(env, 1e-9) / env.max())
    loud = np.flatnonzero(db > -40)
    if len(loud) < 2:
        return x, starts
    runs, i = [], int(loud[0])
    while i < loud[-1]:
        if db[i] <= -40:
            j = i
            while j < loud[-1] and db[j] <= -40:
                j += 1
            if j - i >= 3:
                runs.append((i * hop, j * hop))
            i = j
        else:
            i += 1
    # a pause belongs to the word it precedes
    picked = []
    for w in starts[1:]:
        at = int(w * SR)
        near = [r for r in runs if at - int(0.3 * SR) <= r[1] <= at + int(0.05 * SR) and r not in picked]
        if near:
            picked.append(max(near, key=lambda r: r[1] - r[0]))
    room = [(r, max(0.0, cap - (r[1] - r[0]) / SR)) for r in picked]
    total = sum(v for _, v in room)
    if total <= 0:
        return x, starts
    share = min(1.0, need / total)
    out, last, new = [], 0, list(starts)
    for (a0, a1), v in sorted(room):
        add = v * share
        mid = (a0 + a1) // 2
        out += [x[last:mid], np.zeros(int(add * SR), np.float32)]
        last = mid
        new = [t + add if t * SR >= mid else t for t in new]
    out.append(x[last:])
    return np.concatenate(out), new


def slow_take(k, ffmpeg, text, voice, normal_len):
    """The slow file: the text with commas between word groups (slow_text), read at pins 'slow' speed. While it is
    under 'min_ratio' times the normal file's length, the steps of 'ladder' are tried, [speed, a comma before every
    word]; at each step the model's own pauses may grow to 'pause_cap' seconds (lengthen_pauses). The model slurs
    under 0.6 (a Whisper check heard "c-cuck" for "cook" at 0.55). What is still short (a single word, "a plumber":
    the model hardly slows a short word, and there is nowhere to pause) is stretched at the same pitch to
    'stretch_to' times the normal length, never below 'stretch_floor' of its speed. Returns (audio, timings, word
    starts in seconds or None, speed, ratio, stretched)."""
    cfg, best = PINS['slow'], None
    for speed, dense in cfg['ladder']:
        said = slow_text(text, cfg, dense)
        a, sr, tm = k.create_timed(said, voice=voice, speed=speed, lang=PINS['lang'])
        a = clean_onset(a, tm)
        cs = word_starts(said, tm, 0.0)
        starts = [c / 100 for c in cs] if cs else None
        if normal_len and voiced(a) / normal_len < cfg['min_ratio']:
            a, starts = lengthen_pauses(a, starts, cfg['stretch_to'] * normal_len - voiced(a), cfg['pause_cap'])
        r = voiced(a) / normal_len if normal_len else 0.0
        if best is None or r > best[4]:
            best = (a, tm, starts, speed, r)
        if r >= cfg['min_ratio']:
            return best + (False,)
    a, tm, starts, speed, r = best
    if not r:
        return best + (False,)
    factor = max(cfg['stretch_floor'], r / cfg['stretch_to'])
    a = stretch(ffmpeg, a, factor)
    starts = [t / factor for t in starts] if starts else None
    return a, tm, starts, speed, voiced(a) / normal_len, True


def encode(ffmpeg, pcm, path, codec):
    args = {'webm': ['-c:a', 'libopus', '-b:a', PINS['opus_bitrate'], '-application', 'voip', '-f', 'webm'],
            'mp3': ['-c:a', 'libmp3lame', '-b:a', PINS['mp3_bitrate'], '-ar', '24000', '-f', 'mp3']}[codec]
    r = subprocess.run([ffmpeg, '-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0',
                        '-map_metadata', '-1', *args, str(path)], input=pcm, capture_output=True)
    if r.returncode or not path.exists() or path.stat().st_size < 200:
        raise RuntimeError(f'ffmpeg {codec}: {r.stderr.decode()[:300]}')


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
    ratios, speeds = [], {}
    if todo:
        k = load_model(a.model_dir)
        ALIGN['k'] = k
        k.create('Warm up.', voice=PINS['voice'], speed=1.0, lang=PINS['lang'])
    for n, s in enumerate(todo):
        try:
            text, voice = s['text'], PINS['voice_b'] if s.get('voice') == 'b' else PINS['voice']
            # The normal file first: the slow one is measured against it.
            a_n, sr, tm_n = k.create_timed(text, voice=voice, speed=PINS['normal_speed'], lang=PINS['lang'])
            assert sr == SR
            a_n = clean_onset(a_n, tm_n)
            a_s, tm_s, starts_s, speed_s, ratio, stretched = slow_take(k, ffmpeg, text, voice, voiced(a_n))
            ratios.append(ratio)
            key = str(speed_s) + ('+stretched' if stretched else '')
            speeds[key] = speeds.get(key, 0) + 1
            both = []
            for tag, audio, tm, starts in (('s', a_s, tm_s, starts_s), ('n', a_n, tm_n, None)):
                y, shift = normalise(audio)
                if len(y) < SR * 0.15:
                    raise RuntimeError('no sound')
                raw = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()
                L, extra, shift = PINS['loudness'], 0.0, 0.0
                for attempt in range(5):
                    pcm, passes = loudnorm(ffmpeg, raw, extra, shift)
                    tps = []
                    for codec in PINS['formats']:
                        p = out / 'f' / f'{s["id"]}-{tag}.{codec}'
                        encode(ffmpeg, pcm, p, codec)
                        tps.append(ebur128(ffmpeg, p))   # the meter of measure.py: loudnorm's reads up to 0.35 LU apart
                    over = max(tp for _, tp in tps) - L['ceiling']
                    lo_ok, hi_ok = L['range'][0] + L['guard'], L['range'][1] - L['guard']   # measure.py reads with ebur128
                    off = [li for li, _ in tps if not lo_ok <= li <= hi_ok]
                    if over <= 0 and not off:
                        break
                    extra += max(over, 0) + 0.3 if over > 0 else 0   # the encoder pushed a peak over: hold the peaks lower
                    hi = max(li for li, _ in tps) - hi_ok
                    lo = lo_ok - min(li for li, _ in tps)
                    shift += -(hi + 0.2) if hi > 0 else (lo + 0.2) if lo > 0 else 0
                else:
                    raise RuntimeError(f'loudness {[round(li, 2) for li, _ in tps]} LUFS, true peak {max(tp for _, tp in tps):.2f} dBTP after five tries')
                how = f'limited x{passes}' if passes else 'gain only'
                if attempt:
                    how += ' +again'
                lufs[how] = lufs.get(how, 0) + 1
                lufs['i'].append(tps[-1][0]); lufs['tp'].append(max(tp for _, tp in tps))
                size += sum((out / 'f' / f'{s["id"]}-{tag}.{codec}').stat().st_size for codec in PINS['formats'])
                seconds += len(y) / SR
                both.append([max(0, round((t + shift) * 100)) for t in starts] if starts else word_starts(text, tm, shift) or 0)
            timings[s['id']] = both
        except Exception as e:   # one sentence that cannot be rendered stays on the phone's own voice
            failed.append(s['id'])
            for p in (out / 'f').glob(s['id'] + '-*'):
                p.unlink()
            print(f'FAILED {s["id"]} «{s["text"]}»: {e}', file=sys.stderr)
        if (n + 1) % 50 == 0:
            print(f'{n + 1}/{len(todo)} in {time.time() - t0:.0f} s', flush=True)
    ratios.sort()
    stats = {'sentences': len(timings), 'failed': failed, 'render_s': round(time.time() - t0, 1), 'audio_s': round(seconds, 1), 'bytes': size,
             'no_timings': sum(1 for v in timings.values() for x in v if not x),
             # loudness of the files as served (the last format of pins.json, MP3): integrated LUFS, true peak
             'lufs_min': min(lufs['i'], default=0), 'lufs_max': max(lufs['i'], default=0), 'tp_max': max(lufs['tp'], default=0),
             'loudnorm': {key: v for key, v in lufs.items() if key not in ('i', 'tp')},
             # slow length over normal length (the model's audio, first to last sound), and the slow speeds used
             'slow_ratio_min': round(ratios[0], 2) if ratios else 0, 'slow_ratio_median': round(ratios[len(ratios) // 2], 2) if ratios else 0,
             'slow_under_target': sum(1 for r in ratios if r < PINS['slow']['min_ratio']), 'slow_speeds': speeds}
    (out / 'timings.json').write_text(json.dumps({'timings': timings, 'stats': stats}, separators=(',', ':')))
    print(json.dumps(stats))
    # A sentence that cannot be made within the limits (26 of 25,124 in k6: a sharp burst the Opus encoder pushes
    # over the peak ceiling) keeps the phone's voice and is tried again by the next run; only many failures fail
    # the job, which means something is broken.
    if failed and len(failed) > max(30, len(todo) // 20):
        sys.exit('too many sentences failed')


if __name__ == '__main__':
    main()
