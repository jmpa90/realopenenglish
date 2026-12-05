#!/usr/bin/env python3
"""The two ends of the audio pipeline (.github/workflows/audio.yml); the middle is tools/audio/render.py.

    plan.py plan    --sentences all.json --site URL --out work/      what is not rendered yet
    plan.py publish --sentences all.json --site URL --out work/ --parts URL [URL ...]

"Rendered" is read from the site itself: audio/<version>/manifest.json lists the index files, one per lesson
(audio/<version>/idx/<lesson>.json: {"<key>": [[slow word starts], [normal word starts]]}), and a key that is in
an index has its four files. So the cache is the text's own hash: a sentence is rendered once, and only new or
changed sentences cost anything. The CI role can only put objects, which is why nothing is listed or read from
the bucket directly.

plan writes work/todo.json ({"sentences": [...]}) and prints "todo=N" and "shards=[0, 1, ...]" for the workflow.
publish reads what the render jobs reported (--parts: the address of each job's timings file), and writes to
work/site/ only the index files that changed, plus the manifest: that folder is uploaded as it is.
"""
import argparse, json, math, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
PINS = json.loads((HERE / 'pins.json').read_text())
VER = PINS['version']
PER_SHARD = 450   # sentences a render job takes
MAX_SHARDS = 20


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
    a = ap.parse_args()
    site = a.site.rstrip('/')
    doc = json.loads(Path(a.sentences).read_text())
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    have, old_idx = rendered(site)
    if a.cmd == 'plan':
        todo = [s for s in doc['sentences'] if a.all or s['id'] not in have]
        (out / 'todo.json').write_text(json.dumps({'sentences': todo}, ensure_ascii=False))
        shards = min(MAX_SHARDS, math.ceil(len(todo) / PER_SHARD))
        print(f'{len(doc["sentences"])} sentences, {len(have)} already rendered, {len(todo)} to render in {shards} jobs', file=sys.stderr)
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
        for k in ('sentences', 'render_s', 'audio_s', 'bytes', 'no_timings'):
            stats[k] += part['stats'][k]
        stats['failed'] += len(part['stats']['failed'])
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
    manifest = {'version': VER, 'voice': PINS['voice'], 'model': PINS['model_card'], 'formats': PINS['formats'], 'speeds': PINS['speeds'],
                'idx': names, 'sentences': len(total)}
    old = get(f'{site}/audio/{VER}/manifest.json') or {}
    if changed or {k: old.get(k) for k in manifest} != manifest:
        (site_dir / 'manifest.json').write_text(json.dumps(manifest, separators=(',', ':')))
        changed += 1
    stats.update(indexes_changed=changed, with_audio=len(total), of=len(doc['sentences']))
    stats['render_s'] = round(stats['render_s']); stats['audio_s'] = round(stats['audio_s'])
    print(json.dumps(stats))
    print(f'changed={changed}')


if __name__ == '__main__':
    main()
