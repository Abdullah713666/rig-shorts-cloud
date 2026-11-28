#!/usr/bin/env python3
"""Word timings from the voiceover: words.py <vo.wav> <out words.json>
Prints a WORDS table ready to paste into anim.ts ([frame, 'WORD'], uppercase) and the frame of every word.
Runs faster-whisper small.en on 2 threads (low-spec PC); `--model medium.en` settles a doubtful word (slower). Check every word against the script: whisper mishears
("hits" for "hit", "25" for "twenty-five"); captions are typed from the script, the frames come from here."""
import json, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel

src, out = sys.argv[1], sys.argv[2]
model = sys.argv[sys.argv.index('--model') + 1] if '--model' in sys.argv else 'small.en'
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
m = WhisperModel(model, device='cpu', compute_type='int8', cpu_threads=2)
segs, _ = m.transcribe(a, word_timestamps=True, language='en')
words = [{'w': w.word.strip(), 's': round(w.start, 3), 'e': round(w.end, 3)} for s in segs for w in s.words]
json.dump(words, open(out, 'w'), indent=0)
print(f'duration {len(a) / 16000:.2f}s = {int(len(a) / 16000 * 30)} frames')
print('export const WORDS: [number, string][] = [')
print('  ' + ', '.join(f"[{round(w['s'] * 30)}, '{w['w'].upper()}']" for w in words))
print('];')
