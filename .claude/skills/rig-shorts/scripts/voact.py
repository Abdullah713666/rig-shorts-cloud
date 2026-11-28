#!/usr/bin/env python3
"""voact.py <vo.wav> <out voact.ts>: voice activity per frame (30 fps) for ducking the beds under the narrator.
1 where the voice is above -38 dBFS RMS, widened by +-3 frames. The video's beds multiply their volume by
duckOf(VO_ACT)(frame) from lib/rig/sound.tsx."""
import subprocess, sys
import numpy as np
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-ac', '1', '-ar', '48000', '-f', 's16le', '-'], capture_output=True).stdout
a = np.frombuffer(raw, np.int16).astype(float) / 32768
hop = 1600
n = len(a) // hop
db = np.array([20 * np.log10(np.sqrt((a[i * hop:(i + 1) * hop] ** 2).mean()) + 1e-9) for i in range(n)])
act = (db > -38).astype(int)
k = np.array([act[max(0, i - 3):i + 4].max() for i in range(n)])
open(sys.argv[2], 'w').write('// voice activity per frame (1 = narrator speaking, +-3 frames), from vo.wav by scripts/voact.py\n'
                             'export const VO_ACT: number[] = [' + ','.join(map(str, k)) + '];\n')
print(f'{n} frames, voice active {k.mean():.0%}')
