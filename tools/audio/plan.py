#!/usr/bin/env python3
"""The two ends of the audio pipeline (.github/workflows/audio.yml); the middle is tools/audio/render.py.

    plan.py plan    --sentences all.json --site URL --out work/ --run-key K [--adopt URL ...]    what is not rendered yet
    plan.py publish --sentences all.json --site URL --out work/ --parts URL [URL ...]

"Rendered" is read from the site itself: audio/<version>/manifest.json lists the index files, one per lesson
(audio/<version>/idx/<lesson>.json: {"<key>": [[slow word starts], [normal word starts]]}), and a key that is in
an index has its four files. So the cache is the text's own hash: a sentence is rendered once, and only new or
changed sentences cost anything. The CI role can only put objects, which is why nothing is listed or read from
the bucket directly.

plan writes work/todo.json ({"sentences": [...]}) and work/pending.json (the part files publish must read: this
run's, and those of earlier runs that were never published), and prints "todo=N" and "shards=[0, 1, ...]".
publish reads what the render jobs reported (--parts: the address of each part file), and writes to work/site/
only the index files that changed, the manifest, and an empty pending.json: that folder is uploaded as it is.
"""
import argparse, json, math, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
PINS = json.loads((HERE / 'pins.json').read_text())
VER = PINS['version']
PER_SHARD = 450   # sentences a render job takes
MAX_SHARDS = 30


def get(url, tries=1):
    """The JSON at url; None when it is not there."""
    last = None
    for k in range(tries):
        try:
            req = urllib.request.Request(url + ('&' if '?' in url else '?') + 't=' + str(int(time.time())), headers={'user-agent': 'audio-pipeline'})
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode('utf-8'))
        except (urllib.error.URLError, ValueError, TimeoutError) as e:
            last = e
            if k + 1 < tries:
                time.sleep(10)
    print(f'not read: {url}: {last}', file=sys.stderr)
    return None


def rendered(site):
    """({key: timings} of every sentence the site has audio for, {index name: its content})."""
    base = f'{site}/audio/{VER}/'
    man = get(base + 'manifest.json')
    if not man or man.get('version') != VER or not isinstance(man.get('idx'), list):
        return {}, {}
    with ThreadPoolExecutor(8) as ex:
        files = list(ex.map(lambda n: get(f'{base}idx/{n}.json', tries=2), man['idx']))
    have, idx = {}, {}
    for name, f in zip(man['idx'], files):
        if isinstance(f, dict):
            idx[name] = f
            have.update(f)
    return have, idx


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['plan', 'publish'])
    ap.add_argument('--sentences', required=True); ap.add_argument('--site', required=True); ap.add_argument('--out', required=True)
    ap.add_argument('--parts', nargs='*', default=[]); ap.add_argument('--all', action='store_true', help='plan: render everything again')
    ap.add_argument('--run-key', default='', help='plan: the name of this run\'s part files')
    ap.add_argument('--adopt', nargs='*', default=[], help='plan: part files of an earlier run whose publish did not happen')
    ap.add_argument('--redo', default='', help='plan: keys to render again although they are rendered (comma-separated)')
    a = ap.parse_args()
    site = a.site.rstrip('/')
    doc = json.loads(Path(a.sentences).read_text())
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    have, old_idx = rendered(site)
    if a.cmd == 'plan':
        # Files rendered by a run whose last job never ran (cancelled, refused, failed) are in the bucket with their
        # part file: pending.json lists those part files until a publish has indexed them, so nothing is rendered twice.
        base = f'{site}/audio/{VER}/'
        old_pending = get(base + 'pending.json') or []
        carried, indexed = [], set(have)
        for url in dict.fromkeys([u for u in old_pending if isinstance(u, str)] + a.adopt):
            part = get(url, tries=2)
            if part and isinstance(part.get('timings'), dict) and any(k not in indexed for k in part['timings']):
                have.update(part['timings']); carried.append(url)   # a part already in the indexes is done with
        redo = {x.strip() for x in a.redo.split(',') if x.strip()}
        todo = [s for s in doc['sentences'] if a.all or s['id'] not in have or s['id'] in redo]
        (out / 'todo.json').write_text(json.dumps({'sentences': todo}, ensure_ascii=False))
        shards = min(MAX_SHARDS, math.ceil(len(todo) / PER_SHARD))
        mine = [f'{base}parts/{a.run_key}-{k}.json' for k in range(shards)]
        (out / 'pending.json').write_text(json.dumps(carried + mine))
        print(f'{len(doc["sentences"])} sentences, {len(have)} already rendered ({len(carried)} part files of earlier runs adopted), {len(todo)} to render in {shards} jobs', file=sys.stderr)
        print(f'todo={len(todo)}'); print(f'shards={json.dumps(list(range(shards)))}')
        return
    stats = {'sentences': 0, 'failed': 0, 'render_s': 0.0, 'audio_s': 0.0, 'bytes': 0, 'no_timings': 0, 'jobs': 0, 'jobs_missing': 0}
    for url in a.parts:
        part = get(url, tries=6)
        if not part:
            stats['jobs_missing'] += 1   # that job's sentences stay on the phone's voice until the next run
            continue
        have.update(part['timings'])
        stats['jobs'] += 1
        ps = part['stats']
        for k in ('sentences', 'render_s', 'audio_s', 'bytes', 'no_timings'):
            stats[k] += ps[k]
        stats['failed'] += len(ps['failed'])
        if ps.get('sentences'):   # loudness and slow length of the files this job made (render.py)
            for k, pick in (('lufs_min', min), ('lufs_max', max), ('tp_max', max), ('slow_ratio_min', min)):
                if k in ps:
                    stats[k] = pick(stats[k], ps[k]) if k in stats else ps[k]
            stats['slow_under_target'] = stats.get('slow_under_target', 0) + ps.get('slow_under_target', 0)
    site_dir = out / 'site'
    (site_dir / 'idx').mkdir(parents=True, exist_ok=True)
    names, changed, total = [], 0, set()
    for name, ids in sorted(doc['groups'].items()):
        idx = {i: have[i] for i in ids if i in have}
        if not idx:
            continue
        names.append(name); total.update(idx)
        if old_idx.get(name) != idx:
            changed += 1
            (site_dir / 'idx' / f'{name}.json').write_text(json.dumps(idx, separators=(',', ':')))
    manifest = {'version': VER, 'voice': PINS['voice'], 'voice_b': PINS['voice_b'], 'model': PINS['model_card'], 'formats': PINS['formats'], 'speeds': {'slow': PINS['slow']['speed'], 'normal': PINS['normal_speed']}, 'slow': {k: v for k, v in PINS['slow'].items() if k != 'why'},
                'loudness': {k: v for k, v in PINS['loudness'].items() if k != 'why'},
                'idx': names, 'sentences': len(total)}
    old = get(f'{site}/audio/{VER}/manifest.json') or {}
    (site_dir / 'pending.json').write_text('[]')   # uploaded last, once the indexes and the manifest are there
    if changed or {k: old.get(k) for k in manifest} != manifest:
        (site_dir / 'manifest.json').write_text(json.dumps(manifest, separators=(',', ':')))
        changed += 1
    stats.update(indexes_changed=changed, with_audio=len(total), of=len(doc['sentences']))
    stats['render_s'] = round(stats['render_s']); stats['audio_s'] = round(stats['audio_s'])
    print(json.dumps(stats))
    # Loudness of every file, as tools/audio/measure.py measured it in each render job, added up with what the
    # site already has for this version: audio/<version>/loudness.json (docs/audio-loudness.md).
    fresh = [p for p in (get(u[:-len('.json')] + '-loudness.json', tries=2) for u in a.parts) if p]
    merged = loudness_merge(fresh, get(f'{site}/audio/{VER}/loudness.json')) if fresh else None
    if merged:
        (site_dir / 'loudness.json').write_text(json.dumps(merged, separators=(',', ':')))
        al = merged['groups'].get('all', {})
        if al:
            print(f"loudness: {al['lufs']['count']} files, {al['lufs']['min']} / {al['lufs']['median']} / {al['lufs']['max']} LUFS "
                  f"(min / median / max), true peak at most {al['tp']['max']} dBTP, {len(merged['outside'])} outside the limits")
        for g, v in (merged.get('slow') or {}).items():
            if v.get('count'):
                print(f"loudness: slow / normal, words only, {g}: {v['count']} pairs, {v['min']} / {v['median']} / {v['max']}")
        changed += 1
    print(f'changed={changed}')


def loudness_report(readings, limits, ratios=None):
    """The distribution of {file: [lufs, true peak]}, and of the slow/normal ratios, as tools/audio/measure.py
    writes them."""
    from measure import ratio_report
    import statistics
    lo, hi, ceiling = limits['lufs'][0], limits['lufs'][1], limits['true_peak_max']
    groups, outside = {}, []
    for name, (i, tp) in sorted(readings.items()):
        ext, speed = name.rsplit('.', 1)[1], 'slow' if name.rsplit('.', 1)[0].endswith('-s') else 'normal'
        for key in ('all', ext, f'{ext} {speed}'):
            g = groups.setdefault(key, {'lufs': [], 'tp': []})
            g['lufs'].append(i); g['tp'].append(tp)
        if not lo <= i <= hi or tp > ceiling:
            outside.append({'file': name, 'lufs': i, 'tp': tp})

    def summary(v):
        v = sorted(v)
        hist = {}
        for x in v:
            b = f'{(x * 4 // 1) / 4:.2f}'
            hist[b] = hist.get(b, 0) + 1
        return {'count': len(v), 'min': v[0], 'median': round(statistics.median(v), 2), 'max': v[-1], 'hist': hist}
    ratios = ratios or {}
    gate = PINS['slow']['gate']
    return {'version': VER, 'limits': limits, 'groups': {k: {'lufs': summary(g['lufs']), 'tp': summary(g['tp'])} for k, g in groups.items()},
            'outside': outside, 'readings': readings, 'slow': ratio_report(ratios, gate), 'ratios': ratios,
            'slow_short': [{'key': k, **{x: v for x, v in r.items() if x != 'words'}} for k, r in ratios.items()
                           if any(v < gate for x, v in r.items() if x != 'words')]}


def loudness_merge(fresh, old=None):
    """One distribution from the tools/audio/measure.py reports of this run's jobs and the site's report so far:
    histograms added, min and max kept, the median read from the histogram (to 0.25 LU). A file measured again (a
    sentence rendered again) takes its old reading out of the site's report where that reading is known, i.e. when
    it was outside the limits."""
    ok = lambda r: isinstance(r, dict) and r.get('version') == VER and isinstance(r.get('groups'), dict)
    fresh = [r for r in fresh if ok(r)]
    if not fresh:
        return None
    again = {f for r in fresh for f in r.get('files', [])}
    old = old if ok(old) else {'groups': {}, 'outside': []}
    if isinstance(old.get('readings'), dict):   # every file's reading is known: the fresh ones replace theirs
        readings, ratios = dict(old['readings']), dict(old.get('ratios', {}))
        for r in fresh:
            readings.update(r.get('readings', {}))
            ratios.update(r.get('ratios', {}))
        return loudness_report(readings, fresh[0].get('limits'), ratios)
    if not old['groups']:   # the first reports of a version: nothing to take out
        readings, ratios = {}, {}
        for r in fresh:
            readings.update(r.get('readings', {}))
            ratios.update(r.get('ratios', {}))
        if readings:
            return loudness_report(readings, fresh[0].get('limits'), ratios)
    for o in [o for o in old.get('outside', []) if o['file'] in again]:
        old['outside'].remove(o)
        ext = o['file'].rsplit('.', 1)[1]
        for key in ('all', ext, f"{ext} {'slow' if o['file'].rsplit('.', 1)[0].endswith('-s') else 'normal'}"):
            g = old['groups'].get(key, {}).get('lufs', {})
            b = f"{(o['lufs'] * 4 // 1) / 4:.2f}"
            if g.get('hist', {}).get(b):
                g['hist'][b] -= 1
                g['count'] -= 1
                bins = sorted(float(k) for k, n in g['hist'].items() if n)
                if bins and g.get('max') == o['lufs']:
                    g['max'] = min(bins[-1] + 0.25, max(bins[-1], *[x['lufs'] for x in old['outside']], -99))
                if bins and g.get('min') == o['lufs']:
                    g['min'] = bins[0]
    groups, reports = {}, fresh + [old]
    for r in reports:
        for key, g in r['groups'].items():
            m = groups.setdefault(key, {'lufs': {'count': 0, 'hist': {}}, 'tp': {'count': 0, 'hist': {}}})
            for what in ('lufs', 'tp'):
                src, dst = g.get(what) or {}, m[what]
                if not src.get('count'):
                    continue
                dst['count'] += src['count']
                dst['min'] = min(dst.get('min', src['min']), src['min'])
                dst['max'] = max(dst.get('max', src['max']), src['max'])
                for b, n in src.get('hist', {}).items():
                    dst['hist'][b] = dst['hist'].get(b, 0) + n
    for m in groups.values():
        for d in m.values():
            seen, half = 0, d['count'] / 2
            for b in sorted(d['hist'], key=float):
                seen += d['hist'][b]
                if seen >= half:
                    d['median'] = round(float(b) + 0.125, 2)
                    break
    return {'version': VER, 'limits': fresh[0].get('limits'), 'groups': groups,
            'outside': [o for r in reports for o in r.get('outside', [])][:200]}


if __name__ == '__main__':
    main()
