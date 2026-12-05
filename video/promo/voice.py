"""The Spanish voice-over of the promo videos: every line of script.json rendered once with Kokoro-82M.

Same model, voice file and pinned Python set as the lesson audio (tools/audio/pins.json, tools/audio/requirements.txt;
Apache-2.0); the Spanish voices ef_dora and em_alex are part of that voice file. Text goes through espeak-ng's Latin
American Spanish ("es-419": "seseo", as spoken in Chile). Each line: one loudness (RMS -20 dBFS, peak under 0.89),
no padding (the timeline in videos/ places it).

    python3 voice.py --script script.json --model-dir model --out work/voice
"""
import argparse
import hashlib
import json
import os
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
PINS = os.path.join(HERE, '..', '..', 'tools', 'audio', 'pins.json')


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(1 << 20), b''):
            h.update(block)
    return h.hexdigest()


def level(a):
    a = a.astype(np.float64)
    rms = np.sqrt(np.mean(a ** 2)) or 1e-9
    a = a * (10 ** (-20 / 20) / rms)
    peak = np.max(np.abs(a))
    if peak > 0.89:
        a = a * (0.89 / peak)
    return a


def trim(a, sr):
    """Kokoro leaves a little silence at both ends: keep 30 ms of it."""
    loud = np.where(np.abs(a) > 0.01)[0]
    if not len(loud):
        return a
    pad = int(0.03 * sr)
    return a[max(0, loud[0] - pad):loud[-1] + pad]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--script', default=os.path.join(HERE, 'script.json'))
    ap.add_argument('--model-dir', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--only', default='')
    args = ap.parse_args()
    pins = json.load(open(PINS))
    for kind in ('model', 'voices'):
        p = os.path.join(args.model_dir, pins[kind]['file'])
        if sha256(p) != pins[kind]['sha256']:
            raise SystemExit('%s is not the pinned file (tools/audio/pins.json)' % p)
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(args.model_dir, pins['model']['file']), os.path.join(args.model_dir, pins['voices']['file']))
    script = json.load(open(args.script))
    for vid, v in script['videos'].items():
        if args.only and vid not in args.only.split(','):
            continue
        d = os.path.join(args.out, vid)
        os.makedirs(d, exist_ok=True)
        info = {}
        for lid, line in v['lines'].items():
            say = line.get('say', line['text'])
            a, sr = k.create(say, voice=v['voice'], speed=line.get('speed', v.get('speed', 1.0)), lang=script.get('lang', 'es-419'))
            a = level(trim(np.asarray(a, dtype=np.float32), sr))
            pcm = (np.clip(a, -1, 1) * 32767).astype(np.int16)
            with wave.open(os.path.join(d, lid + '.wav'), 'wb') as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(sr)
                w.writeframes(pcm.tobytes())
            info[lid] = {'text': line['text'], 'dur': round(len(pcm) / sr, 3), 'file': lid + '.wav'}
            print(vid, lid, info[lid]['dur'])
        json.dump(info, open(os.path.join(d, 'lines.json'), 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
