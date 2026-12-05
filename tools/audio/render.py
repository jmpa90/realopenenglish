#!/usr/bin/env python3
"""Renders the page's English sentences to audio files with Kokoro-82M (voice af_heart; am_michael for the
second person of a conversation, sentences with "voice": "b"), slow and normal.

    python3 tools/audio/render.py --sentences todo.json --out out/ --model-dir model/ [--shard K --of N]

todo.json: {"sentences": [{"id", "text"}]} (tools/audio/plan.py writes it: only what is not rendered yet).
For each sentence four files go to out/f/: <id>-s.webm, <id>-n.webm (Opus) and <id>-s.mp3, <id>-n.mp3 (for
Safari on iPhones before iOS 17.4, which cannot play WebM), all at the same loudness. out/timings.json holds
{"<id>": [[slow], [normal]]}: when each word starts, in hundredths of a second, from the model's own durations
(or 0 where the words of the text and the words the model spoke do not line up one to one).

The model, the voice, the two speeds and the encoder settings are pinned in tools/audio/pins.json; a change
there is a new version directory in the bucket, so nothing old is ever mixed with new.
"""
import argparse, hashlib, json, subprocess, sys, time
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
PINS = json.loads((HERE / 'pins.json').read_text())
SPEEDS = (('s', PINS['speeds']['slow']), ('n', PINS['speeds']['normal']))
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


def word_starts(text, timings, shift):
    """Start of each word of the text (split on spaces), in hundredths of a second; None when they do not line up."""
    words, groups, cur = text.split(), [], None
    for t in timings:
        if t.phoneme == ' ':
            cur = None
        elif t.phoneme.strip() and not all(c in '.,!?;:—…"()“”' for c in t.phoneme):
            if cur is None:
                cur = t.start
                groups.append(cur)
    if len(groups) != len(words):
        return None
    out = [max(0, round((g + shift) * 100)) for g in groups]
    return out if all(b >= a for a, b in zip(out, out[1:])) else None


def with_pauses(text, audio, tm, cfg):
    """The slow file with short silences between word groups: cfg['punct'] seconds after a word that ends in a
    comma or a stop, cfg['group'] seconds before every cfg['every']-th word (never before the last word). Each cut
    is put at the quietest 10 ms just before the word the model says starts there, with 6 ms fades, so it does
    not click. Returns (audio, word starts in seconds in that audio) or (audio, None) when the words and the
    model's timings do not line up (then the file has no pauses)."""
    starts = word_starts(text, tm, 0.0)
    if not starts or not cfg:
        return audio, None
    words, x = text.split(), np.asarray(audio, np.float32)
    starts = [t / 100 for t in starts]
    win, step, fade = int(0.01 * SR), int(0.002 * SR), int(0.006 * SR)
    out, last, added = [], 0, 0.0
    new = list(starts)
    for i in range(1, len(words)):
        gap = cfg['punct'] if words[i - 1][-1] in ',.?!;:' else cfg['group'] if i % cfg['every'] == 0 and len(words) - i >= 2 else 0
        if not gap:
            continue
        at = int(starts[i] * SR)
        lo, hi = max(last + fade * 2, at - int(0.06 * SR)), min(len(x) - win, at + int(0.01 * SR))
        if hi <= lo:
            continue
        e = [float(np.sum(x[j:j + win] ** 2)) for j in range(lo, hi, step)]
        cut = lo + int(np.argmin(e)) * step + win // 2
        seg = x[last:cut].copy()
        if out:
            seg[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
        seg[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
        out += [seg, np.zeros(int(gap * SR), np.float32)]
        added += gap
        for j in range(i, len(new)):
            new[j] = starts[j] + added
        last = cut
    if not out:
        return audio, None
    seg = x[last:].copy()
    seg[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
    out.append(seg)
    return np.concatenate(out), new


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
    timings, failed, t0, seconds, size = {}, [], time.time(), 0.0, 0
    if todo:
        k = load_model(a.model_dir)
        k.create('Warm up.', voice=PINS['voice'], speed=1.0, lang=PINS['lang'])
    for n, s in enumerate(todo):
        try:
            both = []
            for tag, speed in SPEEDS:
                audio, sr, tm = k.create_timed(s['text'], voice=PINS['voice_b'] if s.get('voice') == 'b' else PINS['voice'], speed=speed, lang=PINS['lang'])
                assert sr == SR
                paused = None
                if tag == 's':
                    audio, paused = with_pauses(s['text'], audio, tm, PINS.get('slow_pauses'))
                y, shift = normalise(audio)
                if len(y) < SR * 0.15:
                    raise RuntimeError('no sound')
                pcm = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()
                for codec in PINS['formats']:
                    p = out / 'f' / f'{s["id"]}-{tag}.{codec}'
                    encode(ffmpeg, pcm, p, codec); size += p.stat().st_size
                seconds += len(y) / SR
                both.append([max(0, round((t + shift) * 100)) for t in paused] if paused else word_starts(s['text'], tm, shift) or 0)
            timings[s['id']] = both
        except Exception as e:   # one sentence that cannot be rendered stays on the phone's own voice
            failed.append(s['id'])
            for p in (out / 'f').glob(s['id'] + '-*'):
                p.unlink()
            print(f'FAILED {s["id"]} «{s["text"]}»: {e}', file=sys.stderr)
        if (n + 1) % 50 == 0:
            print(f'{n + 1}/{len(todo)} in {time.time() - t0:.0f} s', flush=True)
    stats = {'sentences': len(timings), 'failed': failed, 'render_s': round(time.time() - t0, 1), 'audio_s': round(seconds, 1), 'bytes': size,
             'no_timings': sum(1 for v in timings.values() for x in v if not x)}
    (out / 'timings.json').write_text(json.dumps({'timings': timings, 'stats': stats}, separators=(',', ':')))
    print(json.dumps(stats))
    if failed and len(failed) > max(3, len(todo) // 20):
        sys.exit('too many sentences failed')


if __name__ == '__main__':
    main()
