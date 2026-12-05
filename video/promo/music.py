"""An original, quiet bed for the promo videos, synthesised here (no samples, no third-party music).

A warm four-chord loop (C, G/B, Am, F, then Dm7, G) at 84 bpm: soft electric-piano chords (sine partials with a
slow attack and long decay), a gentle arpeggio an octave up and a round bass. It sits about 20 dB under the voice
(the mix in build.sh). Deterministic: the same arguments give the same file.

    python3 music.py --seconds 30 --out work/music-30.wav [--seed 1]
"""
import argparse
import wave

import numpy as np

SR = 48000
BPM = 84
BEAT = 60 / BPM
# Each chord lasts one bar (4 beats): its notes as MIDI numbers (bass first).
CHORDS = [
    [36, 60, 64, 67, 72],   # C
    [35, 59, 62, 67, 71],   # G/B
    [33, 57, 60, 64, 69],   # Am
    [29, 57, 60, 65, 69],   # F
    [38, 57, 60, 62, 65],   # Dm7
    [31, 55, 59, 62, 67],   # G
    [36, 60, 64, 67, 72],   # C
    [29, 57, 60, 65, 69],   # F
]


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tone(f, dur, amp, attack=0.02, decay=1.6, partials=((1, 1.0), (2, 0.35), (3, 0.12), (4, 0.05))):
    n = int(dur * SR)
    t = np.arange(n) / SR
    env = np.minimum(1, t / attack) * np.exp(-t / decay)
    s = sum(a * np.sin(2 * np.pi * f * k * t + k) for k, a in partials)
    # a slow tremolo, like an electric piano
    s *= 1 + 0.08 * np.sin(2 * np.pi * 4.5 * t)
    out = amp * env * s
    tail = int(0.08 * SR)
    out[-tail:] *= np.linspace(1, 0, tail)
    return out


def render(seconds, seed):
    rng = np.random.default_rng(seed)
    n = int(seconds * SR) + SR * 3
    L = np.zeros(n)
    R = np.zeros(n)
    bar = 4 * BEAT
    i = 0
    t0 = 0.0
    while t0 < seconds + bar:
        ch = CHORDS[i % len(CHORDS)]
        s = int(t0 * SR)
        # bass, on beats 1 and 3
        for b in (0, 2):
            x = tone(hz(ch[0]), BEAT * 2.2, 0.32, attack=0.01, decay=0.9, partials=((1, 1.0), (2, 0.25)))
            a = s + int(b * BEAT * SR)
            L[a:a + len(x)] += x[:max(0, n - a)]
            R[a:a + len(x)] += x[:max(0, n - a)]
        # the chord, softly, on beat 1
        for k, m in enumerate(ch[1:]):
            x = tone(hz(m), bar * 1.3, 0.09, attack=0.06, decay=2.4)
            pan = 0.35 + 0.1 * k
            a = s + int(0.012 * k * SR)
            seg = x[:max(0, n - a)]
            L[a:a + len(seg)] += seg * (1 - pan)
            R[a:a + len(seg)] += seg * pan
        # an arpeggio of eighth notes, an octave up, with small human timing
        notes = ch[1:] + ch[2:4][::-1]
        for e in range(8):
            m = notes[e % len(notes)] + 12
            x = tone(hz(m), BEAT * 1.6, 0.05 * (0.85 + 0.3 * rng.random()), attack=0.005, decay=0.45,
                     partials=((1, 1.0), (2, 0.2), (3, 0.05)))
            a = s + int((e * BEAT / 2 + rng.normal(0, 0.006)) * SR)
            a = max(0, a)
            seg = x[:max(0, n - a)]
            pan = 0.25 + 0.5 * ((e * 3) % 8) / 7
            L[a:a + len(seg)] += seg * (1 - pan)
            R[a:a + len(seg)] += seg * pan
        t0 += bar
        i += 1
    # a short room: a few quiet echoes
    for d, g in ((0.031, 0.25), (0.067, 0.18), (0.113, 0.12), (0.171, 0.08)):
        k = int(d * SR)
        L[k:] += g * R[:-k]
        R[k:] += g * L[:-k]
    out = np.stack([L, R], 1)[:int(seconds * SR)]
    # fade in 1 s, fade out 2.5 s
    fi, fo = int(1.0 * SR), int(2.5 * SR)
    out[:fi] *= np.linspace(0, 1, fi)[:, None]
    out[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
    out *= 0.5 / max(1e-9, np.max(np.abs(out)))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--seconds', type=float, required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--seed', type=int, default=1)
    a = ap.parse_args()
    x = (render(a.seconds, a.seed) * 32767).astype(np.int16)
    with wave.open(a.out, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(x.tobytes())


if __name__ == '__main__':
    main()
