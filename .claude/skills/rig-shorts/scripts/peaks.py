#!/usr/bin/env python3
"""peaks.py <file or folder>...: duration, loudest moment (peak) and onset of each sound file, in seconds.
A cue is placed so the PEAK lands on the event frame: <Sequence from={frame - peak*30}>."""
import glob, os, subprocess, sys
import numpy as np
files = []
for a in sys.argv[1:]:
    files += sorted(glob.glob(os.path.join(a, '*.*'))) if os.path.isdir(a) else [a]
for p in files:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout
    d = np.frombuffer(raw, np.float32)
    if not len(d):
        continue
    e = np.convolve(d * d, np.ones(320) / 320, 'same')
    print(f"{os.path.basename(p):36s} dur {len(d) / 16000:6.2f}s  peak {np.argmax(e) / 16000:5.2f}s  onset {np.argmax(e > e.max() * 0.1) / 16000:5.2f}s")
