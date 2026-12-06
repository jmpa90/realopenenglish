#!/usr/bin/env python3
"""The page's sound effects (tools/sounds/README.md), synthesised here from sine waves: no recording, no sample,
no third-party sound. Every run makes the same samples (fixed seed); ffmpeg encodes them to Opus in WebM and to
MP3 in assets/sounds/.

    python3 tools/sounds/render.py            # writes assets/sounds/<name>.webm and .mp3
    python3 tools/sounds/render.py --wav DIR  # also the 48 kHz WAV files, to listen before encoding
    python3 tools/sounds/render.py --check    # prints each sound's length and gated loudness, writes nothing
    python3 tools/sounds/render.py --only stamp   # renders these cues only; the other files stay as they are

One instrument for all of them: a soft mallet on a warm bar (a sine, a little second harmonic, a short
inharmonic knock at the start), a felt-like attack and a small room. Notes come from one A-major pentatonic
scale, so any two cues heard close together agree. Nothing descends, nothing buzzes: there is no "wrong" sound.
"""
import argparse, json, subprocess, sys, tempfile, wave
from pathlib import Path

import numpy as np

SR = 48000
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets' / 'sounds'
# Gated loudness (K-weighted RMS over the part that sounds, as LUFS does) of each cue, the small ones lowest. The page
# plays them 4.6 dB louder (SFX_GAIN in js/app/sounds.js), 10 to 14 dB under the lesson voice (-16 LUFS, audio/k6).
TARGET = {'tap': -34.0, 'step': -33.0, 'said': -31.0, 'done': -30.0, 'week': -30.0, 'keepsake': -31.0, 'ready': -30.0, 'stamp': -31.0}
PEAK = 10 ** (-6 / 20)   # never above -6 dBFS

A4 = 440.0
def note(semis):
    """Frequency of the note `semis` semitones above A4."""
    return A4 * 2 ** (semis / 12)

# A major pentatonic: A B C# E F#, by semitones from A4.
A, B, Cs, E, Fs = 0, 2, 4, 7, 9


def mallet(freq, dur, amp=1.0, decay=0.35, bright=0.25, knock=0.5):
    """One struck note: fundamental, a soft octave, and a brief inharmonic 'knock' that gives the touch."""
    t = np.arange(int(dur * SR)) / SR
    attack = 1 - np.exp(-t / 0.004)                     # 4 ms: soft, not a click
    body = np.sin(2 * np.pi * freq * t) * np.exp(-t / decay)
    body += bright * np.sin(2 * np.pi * 2 * freq * t) * np.exp(-t / (decay * 0.45))
    body += knock * 0.35 * np.sin(2 * np.pi * 3.93 * freq * t) * np.exp(-t / 0.018)
    return amp * attack * body


def bell(freq, dur, amp=1.0, decay=0.6):
    """A small music-box bell: the same bar with its higher, slightly inharmonic partials kept longer."""
    t = np.arange(int(dur * SR)) / SR
    attack = 1 - np.exp(-t / 0.003)
    s = np.sin(2 * np.pi * freq * t) * np.exp(-t / decay)
    s += 0.30 * np.sin(2 * np.pi * 2.76 * freq * t) * np.exp(-t / (decay * 0.35))
    s += 0.12 * np.sin(2 * np.pi * 5.40 * freq * t) * np.exp(-t / (decay * 0.15))
    return amp * attack * s


def place(track, sound, at):
    i = int(at * SR)
    n = min(len(sound), len(track) - i)
    track[i:i + n] += sound[:n]


def fft_filter(x, response):
    """Applies a frequency response (a function of frequency in Hz) in one FFT, with padding: zero phase, fast."""
    n = 1 << int(np.ceil(np.log2(len(x) * 2)))
    f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(np.fft.rfft(x, n) * response(f), n)[: len(x)]


def lowpass(x, cutoff):
    """A gentle low-pass (two one-pole stages, applied without phase shift): takes the edge off the top."""
    return fft_filter(x, lambda f: 1 / (1 + (f / cutoff) ** 2))


def room(x, mix=0.16, length=0.45, seed=7):
    """A small, warm room: the sound convolved with a decaying, low-passed noise tail (fixed seed)."""
    rng = np.random.default_rng(seed)
    n = int(length * SR)
    t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t / (length / 5))
    ir = lowpass(ir, 3500)
    ir[: int(0.012 * SR)] = 0                            # 12 ms before the first reflection
    ir /= np.sqrt(np.sum(ir ** 2))
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    wet = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]
    return (1 - mix) * x + mix * wet


def fade_tail(x, ms=30):
    n = int(ms * SR / 1000)
    x[-n:] *= np.linspace(1, 0, n) ** 2
    return x


# ---------- The sounds ----------

def tap():
    """Choosing something: one soft, short touch of the bar."""
    x = np.zeros(int(0.14 * SR))
    place(x, mallet(note(E + 12), 0.14, decay=0.035, bright=0.15, knock=0.8), 0)
    return lowpass(x, 5000)


def step():
    """Moving on: two quick notes going up, like a page turned gently."""
    x = np.zeros(int(0.26 * SR))
    place(x, mallet(note(Cs + 12), 0.2, decay=0.05, bright=0.2), 0)
    place(x, mallet(note(E + 12), 0.2, amp=0.9, decay=0.07, bright=0.2), 0.055)
    return room(lowpass(x, 5000), mix=0.10, length=0.25)


def said():
    """A phrase said aloud: a warm, open interval that rises and rests (a nod, not a score)."""
    x = np.zeros(int(0.7 * SR))
    place(x, mallet(note(A), 0.6, amp=0.8, decay=0.22), 0)
    place(x, mallet(note(E), 0.6, amp=0.85, decay=0.25), 0.07)
    place(x, mallet(note(A + 12), 0.6, amp=0.55, decay=0.22, bright=0.15), 0.14)
    return room(lowpass(x, 4500), mix=0.16)


def done():
    """A class finished (about a second): a slow rolled A-major chord that rings out."""
    x = np.zeros(int(1.25 * SR))
    for k, (s, amp) in enumerate([(A - 12, 0.6), (E - 12, 0.6), (A, 0.75), (Cs, 0.7), (E, 0.65)]):
        place(x, mallet(note(s), 1.1 - k * 0.06, amp=amp, decay=0.42, bright=0.2), k * 0.075)
    return fade_tail(room(lowpass(x, 4200), mix=0.2, length=0.6))


def week():
    """A week finished, "Tu minuto": a short rising figure that opens into the chord, with a light sparkle on top."""
    x = np.zeros(int(1.75 * SR))
    for k, s in enumerate([A, Cs, E, Fs]):
        place(x, mallet(note(s), 0.45, amp=0.6, decay=0.12, bright=0.2), k * 0.09)
    for s, amp in [(A - 12, 0.55), (E - 12, 0.5), (A, 0.6), (Cs, 0.55), (E, 0.5), (A + 12, 0.45)]:
        place(x, mallet(note(s), 1.3, amp=amp, decay=0.5, bright=0.2), 0.40)
    for k, s in enumerate([E + 24, A + 24]):
        place(x, bell(note(s), 0.6, amp=0.09, decay=0.25), 0.46 + k * 0.08)
    return fade_tail(room(lowpass(x, 5200), mix=0.22, length=0.7), 60)


def keepsake():
    """The animal keeps a memory: two music-box notes, high and gentle."""
    x = np.zeros(int(0.9 * SR))
    place(x, bell(note(Cs + 12), 0.8, amp=0.7, decay=0.3), 0)
    place(x, bell(note(A + 12), 0.8, amp=0.6, decay=0.35), 0.13)
    place(x, mallet(note(E), 0.6, amp=0.25, decay=0.3), 0.13)
    return fade_tail(room(lowpass(x, 5500), mix=0.2))


def ready():
    """Something is ready for you (your topic's classes): a soft two-note chime, up a fourth."""
    x = np.zeros(int(1.0 * SR))
    place(x, bell(note(E), 0.9, amp=0.8, decay=0.4), 0)
    place(x, bell(note(A + 12), 0.9, amp=0.8, decay=0.45), 0.16)
    place(x, mallet(note(A - 12), 0.8, amp=0.3, decay=0.35), 0.16)
    return fade_tail(room(lowpass(x, 4800), mix=0.2))


def stamp():
    """«Timbrar» (docs/ux-bitacora.md): the postmark struck on today's page, a muted knock a phone's speaker can carry.
    A low body whose pitch falls from 190 to 105 Hz as the rubber meets the paper, the bar's own short inharmonic knock
    (the family's touch), and a little band of paper noise around 1.4 kHz; under 0.2 s. Nothing rings on."""
    n = int(0.2 * SR)
    t = np.arange(n) / SR
    f = 105 + (190 - 105) * np.exp(-t / 0.03)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.045) * (1 - np.exp(-t / 0.002))
    knock = 0.35 * np.sin(2 * np.pi * 3.93 * 190 * t) * np.exp(-t / 0.018)
    noise = np.random.default_rng(11).standard_normal(n) * np.exp(-t / 0.012)
    paper = fft_filter(noise, lambda fr: np.exp(-((fr - 1400) / 600) ** 2))
    x = body + 0.5 * knock + 0.2 * paper / (np.max(np.abs(paper)) or 1)
    return fade_tail(room(lowpass(x, 4000), mix=0.08, length=0.2), 20)


SOUNDS = {'tap': tap, 'step': step, 'said': said, 'done': done, 'week': week, 'keepsake': keepsake, 'ready': ready, 'stamp': stamp}


# ---------- Loudness ----------

def biquad_response(b, a):
    """The magnitude of a biquad's response at frequency f (Hz), at 48 kHz."""
    def h(f):
        z = np.exp(-1j * 2 * np.pi * f / SR)
        return np.abs((b[0] + b[1] * z + b[2] * z * z) / (a[0] + a[1] * z + a[2] * z * z))
    return h


# The K-weighting of ITU-R BS.1770 at 48 kHz (its published coefficients): a high shelf and a high-pass.
SHELF = biquad_response((1.53512485958697, -2.69169618940638, 1.19839281085285), (1.0, -1.69065929318241, 0.73248077421585))
HIGHPASS = biquad_response((1.0, -2.0, 1.0), (1.0, -1.99004745483398, 0.99007225036621))


def k_weight(x):
    return fft_filter(x, lambda f: SHELF(f) * HIGHPASS(f))


def gated_loudness(x):
    """K-weighted RMS in dBFS over 50 ms blocks that are within 20 dB of the loudest: what is heard, not silence."""
    y = k_weight(x)
    n = int(0.05 * SR)
    blocks = np.array([np.mean(y[i:i + n] ** 2) for i in range(0, len(y) - n + 1, n // 2)])
    top = blocks.max()
    keep = blocks[blocks >= top * 10 ** (-20 / 10)]
    return 10 * np.log10(np.mean(keep) + 1e-20)


def finish(name, x):
    x = x - np.mean(x)
    x = x * 10 ** ((TARGET[name] - gated_loudness(x)) / 20)
    peak = np.max(np.abs(x))
    if peak > PEAK:
        x *= PEAK / peak
    lead = np.zeros(int(0.005 * SR))                     # 5 ms before the sound: no click on a cold start
    return np.concatenate([lead, x])


def write_wav(path, x):
    pcm = np.clip(np.round(x * 32767), -32768, 32767).astype('<i2')
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def encode(wav, out_base):
    common = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(wav), '-map_metadata', '-1', '-fflags', '+bitexact']
    subprocess.run(common + ['-c:a', 'libopus', '-b:a', '40k', '-ac', '1', '-flags', '+bitexact', str(out_base) + '.webm'], check=True)
    subprocess.run(common + ['-c:a', 'libmp3lame', '-b:a', '64k', '-ac', '1', '-ar', '44100', '-flags', '+bitexact', '-write_xing', '0', '-id3v2_version', '0', str(out_base) + '.mp3'], check=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--wav', help='also keep the WAV files in this folder')
    ap.add_argument('--check', action='store_true', help='print length and loudness only')
    ap.add_argument('--only', help='comma-separated cue names: render only these, the other files stay as they are')
    args = ap.parse_args()
    only = set(args.only.split(',')) if args.only else set(SOUNDS)
    unknown = only - set(SOUNDS)
    if unknown:
        raise SystemExit('unknown cue: ' + ', '.join(sorted(unknown)))
    report = {}
    with tempfile.TemporaryDirectory() as tmp:
        for name, make in SOUNDS.items():
            if name not in only:
                continue
            x = finish(name, make())
            report[name] = {'seconds': round(len(x) / SR, 3), 'loudness_db': round(gated_loudness(x), 1), 'peak_db': round(20 * np.log10(np.max(np.abs(x))), 1)}
            if args.check:
                continue
            wav = Path(args.wav or tmp) / f'{name}.wav'
            wav.parent.mkdir(parents=True, exist_ok=True)
            write_wav(wav, x)
            OUT.mkdir(parents=True, exist_ok=True)
            encode(wav, OUT / name)
            report[name]['bytes'] = {ext: (OUT / f'{name}.{ext}').stat().st_size for ext in ('webm', 'mp3')}
    json.dump(report, sys.stdout, indent=1)
    print()


if __name__ == '__main__':
    main()
