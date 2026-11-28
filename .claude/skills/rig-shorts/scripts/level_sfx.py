#!/usr/bin/env python3
"""level_sfx.py <spec.json>: trim, filter and LEVEL every sound for one video in one go, then print the measured
peaks as a ready-to-paste `PK` map for the video file.

spec.json:
  {"out": "$RS/studio/public/videos/NN_slug/sfx",
   "items": [
     {"name": "crash", "src": "v05/ov-freesound-610298_ocean-wave-crash.mp3", "start": 21.55, "end": 22.75},
     {"name": "boom",  "src": "v05/....mp3", "start": 9.14, "end": 11.73, "filter": "lowpass=f=800"},
     {"name": "bed_beach", "src": "v05/....mp3", "start": 3, "end": 43, "kind": "bed"}]}
src is relative to $RS/sound/ (or absolute). One-shots ("kind": "one", the default) are peak-
normalised to -3 dBFS with a 5 ms fade-in and a short fade-out; beds are loudnorm'ed to -20 LUFS with a 0.3 s fade-in.
Keep one-shots SHORT (under ~1.2 s for anything that lands near a spoken line): a long tail masks the next words.
Watch the printed onset: a file whose sound starts late (onset >> 0) lands late unless you trim its lead."""
import json, os, re, subprocess, sys
spec = json.load(open(sys.argv[1]))
RS = os.environ.get('RS') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../..'))
K = os.path.join(RS, 'sound') + '/'
O = os.path.expanduser(os.path.expandvars(spec['out'].replace('$RS', RS)))
os.makedirs(O, exist_ok=True)
run = lambda a: subprocess.run(a, capture_output=True, text=True)
for it in spec['items']:
    src = it['src'] if it['src'].startswith('/') else K + it['src']
    a, b = float(it.get('start', 0)), float(it['end'])
    d = b - a
    flt = (it['filter'] + ',') if it.get('filter') else ''
    dst = os.path.join(O, it['name'] + '.wav')
    if it.get('kind', 'one') == 'bed':
        run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-ss', str(a), '-t', str(d), '-i', src, '-af', f'{flt}afade=t=in:d=0.3,loudnorm=I=-20:TP=-3', '-ar', '48000', '-ac', '2', dst])
        continue
    fo = min(it.get('fade', 0.25), d * 0.3)
    tmp = dst + '.tmp.wav'
    run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-ss', str(a), '-t', str(d), '-i', src, '-af', f'{flt}afade=t=in:d=0.005,afade=t=out:st={d - fo}:d={fo}', '-ar', '48000', '-ac', '2', tmp])
    m = re.search(r'max_volume: ([-\d.]+)', run(['ffmpeg', '-nostdin', '-i', tmp, '-af', 'volumedetect', '-f', 'null', '-']).stderr)
    run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', tmp, '-af', f'volume={-3 - float(m.group(1))}dB', '-ar', '48000', dst])
    os.remove(tmp)
out = run([sys.executable, os.path.join(os.path.dirname(__file__), 'peaks.py'), O]).stdout
print(out)
pk = {m.group(1): float(m.group(2)) for m in re.finditer(r'^(\S+)\.wav\s+dur\s+\S+\s+peak\s+([\d.]+)s', out, re.M) if not m.group(1).startswith('bed')}
print('const PK: Record<string, number> = {' + ', '.join(f'{k}: {v}' for k, v in sorted(pk.items())) + '};')
