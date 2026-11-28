#!/usr/bin/env python3
"""voice_snr.py <effects_stem.wav> <vo.wav> <anim.ts>: does every word stay on top of the effects?
Per caption word (WORDS in anim.ts), the speech-band (300-4000 Hz) level of the voice over the effects stem, measured
on the loud 20 ms slices of the word only. Normally run through voice_snr.sh, which renders the stem.
Pass: median >= 18 dB and no content word under 10 dB (one-syllable function words like "a", "so" may dip)."""
import re, subprocess, sys
import numpy as np
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', '48000', '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(float) / 32768
sr = 48000
fx, vo = load(sys.argv[1]), load(sys.argv[2])
src = open(sys.argv[3]).read()
i0 = src.index('export const WORDS')
body = src[i0:src.index('];', i0)]
W = sorted((int(a), b or c) for a, b, c in re.findall(r"\[(\d+),\s*(?:'([^']*)'|\"([^\"]*)\")\]", body))
def band(x):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / sr); X[(f < 300) | (f > 4000)] = 0
    return np.fft.irfft(X, len(x))
FUNC = {'A', 'AN', 'THE', 'SO', 'IT', 'IS', 'OF', 'TO', 'IN', 'AT', 'AS', 'OR', 'AND', 'ON', 'IT.', 'SO,'}
res = []
for i, (f, w) in enumerate(W):
    e = min(W[i + 1][0] if i + 1 < len(W) else f + 18, f + 18)
    a, b = int(f / 30 * sr), min(int(e / 30 * sr), len(vo), len(fx))
    if b - a < 960:
        continue
    v, x = band(vo[a:b]), band(fx[a:b])
    h = int(0.02 * sr); n = len(v) // h
    ve = np.array([np.sqrt((v[k * h:(k + 1) * h] ** 2).mean()) for k in range(n)])
    xe = np.array([np.sqrt((x[k * h:(k + 1) * h] ** 2).mean()) for k in range(n)])
    m = ve > ve.max() * 0.3
    res.append((f, w, 20 * np.log10((ve[m].mean() + 1e-9) / (xe[m].mean() + 1e-9))))
snr = [r[2] for r in res]
print(f'median {np.median(snr):.1f} dB, min {min(snr):.1f} dB over {len(res)} words')
bad = [r for r in res if r[2] < 10 and r[1].upper().strip('.,?!') not in FUNC]
low = [r for r in res if r[2] < 10 and r[1].upper().strip('.,?!') in FUNC]
print('CONTENT WORDS UNDER 10 dB (fix these):', [(f, w, round(s, 1)) for f, w, s in bad] or 'none')
print('function words under 10 dB:', [(f, w, round(s, 1)) for f, w, s in low] or 'none')
sys.exit(1 if bad or np.median(snr) < 18 else 0)
