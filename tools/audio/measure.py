#!/usr/bin/env python3
"""Measures every audio file the render made, and fails when one is outside the pinned loudness.

    python3 tools/audio/measure.py out/f --out out/loudness.json [--ffmpeg PATH]

Each *.webm and *.mp3 in the folder is measured with ffmpeg's ebur128 filter (EBU R128: integrated loudness in
LUFS, true peak in dBTP), independently of the measurement render.py normalises with. Writes the distribution
(count, min, median, max, a histogram in 0.25 LU steps, per format and speed) and the files outside the limits,
and exits 1 when any file is outside pins.json 'loudness' 'range' or over its 'ceiling'. The Audio workflow runs
it on every render job's own files; the publish job adds the histograms up (docs/audio-loudness.md).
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


def summary(values):
    if not values:
        return {'count': 0}
    v = sorted(values)
    hist = {}
    for x in v:
        b = f'{(x * 4 // 1) / 4:.2f}'
        hist[b] = hist.get(b, 0) + 1
    return {'count': len(v), 'min': v[0], 'median': round(statistics.median(v), 2), 'max': v[-1], 'hist': hist}


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('folder'); ap.add_argument('--out', required=True); ap.add_argument('--ffmpeg')
    a = ap.parse_args()
    ffmpeg = a.ffmpeg
    if not ffmpeg:
        import imageio_ffmpeg
        ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    files = sorted(p for p in Path(a.folder).iterdir() if p.suffix in ('.webm', '.mp3'))
    with ThreadPoolExecutor(8) as ex:
        got = list(ex.map(lambda p: (p, ebur128(ffmpeg, p)), files))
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
              'outside': outside, 'files': [p.name for p, _ in got], 'readings': {p.name: [i, tp] for p, (i, tp) in got}}
    Path(a.out).write_text(json.dumps(report, separators=(',', ':')))
    al = report['groups'].get('all', {'lufs': {'count': 0}, 'tp': {'count': 0}})
    if al['lufs']['count']:
        print(f"{al['lufs']['count']} files: {al['lufs']['min']} / {al['lufs']['median']} / {al['lufs']['max']} LUFS (min / median / max), "
              f"true peak at most {al['tp']['max']} dBTP; {len(outside)} outside {lo}..{hi} LUFS or over {ceiling} dBTP")
    else:
        print('no files')
    for o in outside[:20]:
        print('OUTSIDE', o, file=sys.stderr)
    sys.exit(1 if outside else 0)


if __name__ == '__main__':
    main()
