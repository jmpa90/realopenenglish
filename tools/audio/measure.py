#!/usr/bin/env python3
"""Measures every audio file the render made, and fails when one is outside the pinned loudness or a slow file
is not slow enough.

    python3 tools/audio/measure.py out/f --out out/loudness.json [--sentences todo.json] [--ffmpeg PATH]

Each *.webm and *.mp3 in the folder is measured with ffmpeg's ebur128 filter (EBU R128: integrated loudness in
LUFS, true peak in dBTP), independently of the measurement render.py normalises with. Each slow file (<key>-s) is
also measured against its normal file (<key>-n) of the same format: the time with sound in each, as ffmpeg's
silencedetect counts it (every stretch of 40 ms or more under -40 dBFS is silence, so the pauses are left out and
only the words count). Writes the distributions (count, min, median, max, a histogram, per format and speed; the
slow/normal ratio per format and per length of the sentence, from --sentences) and every reading, and exits 1
when a file is outside pins.json 'loudness' 'range' or over its 'ceiling', or a slow file says its words less
than 'slow' 'gate' times as long as its normal file. The Audio workflow runs it on every render job's own files;
the publish job adds the readings up (docs/audio-loudness.md).
"""
import argparse, json, re, statistics, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

PINS = json.loads((Path(__file__).resolve().parent / 'pins.json').read_text())
I_RE = re.compile(r'Integrated loudness:\s+I:\s+(-?[\d.]+|-inf) LUFS')
TP_RE = re.compile(r'True peak:\s+Peak:\s+(-?[\d.]+|-inf) dBFS')


def ebur128(ffmpeg, path):
    """(integrated loudness LUFS, true peak dBTP) of a file."""
    r = subprocess.run([ffmpeg, '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True)
    i, tp = I_RE.findall(r.stderr), TP_RE.findall(r.stderr)
    if r.returncode or not i or not tp:
        raise RuntimeError(f'{path.name}: ebur128 gave no reading')
    return float(i[-1]), float(tp[-1])


def speech_seconds(ffmpeg, path):
    """Seconds with sound in a file, as silencedetect at -40 dBFS with 40 ms counts them."""
    import numpy as np
    raw = subprocess.run([ffmpeg, '-v', 'error', '-i', str(path), '-ar', '24000', '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.abs(np.frombuffer(raw, np.float32))
    quiet = (x < 10 ** (-40 / 20)).astype(np.int8)
    edges = np.flatnonzero(np.diff(np.concatenate([[0], quiet, [0]])))
    silent = sum(int(e - s) for s, e in zip(edges[0::2], edges[1::2]) if e - s >= 960)
    return (len(x) - silent) / 24000


def length_group(words):
    return '1 word' if words <= 1 else '2-4 words' if words <= 4 else '5+ words'


def summary(values, step=0.25):
    if not values:
        return {'count': 0}
    v = sorted(values)
    hist = {}
    for x in v:
        b = f'{(x / step // 1) * step:.2f}'
        hist[b] = hist.get(b, 0) + 1
    return {'count': len(v), 'min': v[0], 'median': round(statistics.median(v), 2), 'max': v[-1], 'hist': hist}


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('folder'); ap.add_argument('--out', required=True); ap.add_argument('--ffmpeg')
    ap.add_argument('--sentences', help='the todo.json the render read: the length of each sentence')
    a = ap.parse_args()
    ffmpeg = a.ffmpeg
    if not ffmpeg:
        import imageio_ffmpeg
        ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    files = sorted(p for p in Path(a.folder).iterdir() if p.suffix in ('.webm', '.mp3'))
    with ThreadPoolExecutor(8) as ex:
        got = list(ex.map(lambda p: (p, ebur128(ffmpeg, p)), files))
        speech = dict(ex.map(lambda p: (p.name, speech_seconds(ffmpeg, p)), files))
    words = {}
    if a.sentences:
        words = {x['id']: len(x['text'].split()) for x in json.loads(Path(a.sentences).read_text())['sentences']}
    gate = PINS['slow']['gate']
    ratios, slow_short = {}, []
    for name, sec in speech.items():
        stem, ext = name.rsplit('.', 1)
        if not stem.endswith('-s') or f'{stem[:-2]}-n.{ext}' not in speech:
            continue
        key, normal = stem[:-2], speech[f'{stem[:-2]}-n.{ext}']
        r = round(sec / normal, 3) if normal else 0.0
        ratios.setdefault(key, {'words': words.get(key, 0)})[ext] = r
        if r < gate:
            slow_short.append({'file': name, 'ratio': r})
    L = PINS['loudness']
    lo, hi, ceiling = L['range'][0], L['range'][1], L['ceiling']
    groups, outside = {}, []
    for p, (i, tp) in got:
        speed = 'slow' if p.stem.endswith('-s') else 'normal'
        for key in ('all', p.suffix[1:], f'{p.suffix[1:]} {speed}'):
            g = groups.setdefault(key, {'lufs': [], 'tp': []})
            g['lufs'].append(i); g['tp'].append(tp)
        if not lo <= i <= hi or tp > ceiling:
            outside.append({'file': p.name, 'lufs': i, 'tp': tp})
    report = {'version': PINS['version'], 'limits': {'lufs': [lo, hi], 'true_peak_max': ceiling},
              'groups': {k: {'lufs': summary(v['lufs']), 'tp': summary(v['tp'])} for k, v in sorted(groups.items())},
              'outside': outside, 'files': [p.name for p, _ in got], 'readings': {p.name: [i, tp] for p, (i, tp) in got},
              'slow': ratio_report(ratios, gate), 'slow_short': slow_short, 'ratios': ratios}
    Path(a.out).write_text(json.dumps(report, separators=(',', ':')))
    al = report['groups'].get('all', {'lufs': {'count': 0}, 'tp': {'count': 0}})
    if al['lufs']['count']:
        print(f"{al['lufs']['count']} files: {al['lufs']['min']} / {al['lufs']['median']} / {al['lufs']['max']} LUFS (min / median / max), "
              f"true peak at most {al['tp']['max']} dBTP; {len(outside)} outside {lo}..{hi} LUFS or over {ceiling} dBTP")
    else:
        print('no files')
    for o in outside[:20]:
        print('OUTSIDE', o, file=sys.stderr)
    sr = report['slow'].get('all', {})
    if sr.get('count'):
        print(f"slow / normal, words only: {sr['count']} pairs, {sr['min']} / {sr['median']} / {sr['max']} (min / median / max); "
              f"{len(slow_short)} under {gate}")
    for o in slow_short[:20]:
        print('TOO FAST', o, file=sys.stderr)
    sys.exit(1 if outside or slow_short else 0)


def ratio_report(ratios, gate):
    """The slow/normal ratios ({key: {'words', format: ratio}}) by format and by length of the sentence."""
    groups = {}
    for key, r in ratios.items():
        for ext in ('mp3', 'webm'):
            if ext in r:
                for g in ('all', ext, f"{ext} {length_group(r['words'])}" if r['words'] else ext):
                    groups.setdefault(g, []).append(r[ext])
    return {g: summary(v, 0.05) for g, v in sorted(groups.items())}


if __name__ == '__main__':
    main()
