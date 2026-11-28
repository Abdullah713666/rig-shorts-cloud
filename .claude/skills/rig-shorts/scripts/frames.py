#!/usr/bin/env python3
"""Full-frame contact sheets from a render (complements rig_sheets.py, which crops around the actor only and so
hides wide shots, establishing shots and anything the actor is not in).

  frames.py <render.mp4> <out.png> 120,240,300 [cols=4]     these frames
  frames.py <render.mp4> <out.png> shots <qc.json> [cols=4]  the first, middle and last frame of every shot
                                                               (qc.ts writes the shot starts into qc.json)
Streams the video one frame at a time (never the whole video in RAM). Frame numbers are drawn on each cell."""
import json, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

v, out, what = sys.argv[1], sys.argv[2], sys.argv[3]
if what == 'shots':
    q = json.load(open(sys.argv[4]))
    starts, n = q['shots'], q['frames']
    ends = starts[1:] + [n]
    frames = sorted({f for a, b in zip(starts, ends) for f in (a + 1, (a + b) // 2, b - 2) if 0 <= f < n})
    cols = int(sys.argv[5]) if len(sys.argv) > 5 else 6
else:
    frames = [int(x) for x in what.split(',')]
    cols = int(sys.argv[4]) if len(sys.argv) > 4 else 4
W, H = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', v], capture_output=True, text=True).stdout.strip().split(',')[:2])
# cells at most 540 wide (a 0.5 preview is shown 1:1; a full render is halved)
k = min(1, 540 / W)
cw, ch = int(W * k), int(H * k)
want, F = set(frames), {}
pr = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', v, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
n = 0
while n <= max(frames):
    b = pr.stdout.read(W * H * 3)
    if len(b) < W * H * 3:
        break
    if n in want:
        F[n] = Image.fromarray(np.frombuffer(b, np.uint8).reshape(H, W, 3)).resize((cw, ch))
    n += 1
pr.kill()
per = cols * 3  # at most 3 rows a sheet, so each sheet stays readable
for si in range(0, len(frames), per):
    chunk = frames[si:si + per]
    rows = (len(chunk) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * cw, rows * (ch + 26)), 'white')
    d = ImageDraw.Draw(sheet)
    for i, f in enumerate(chunk):
        x, y = (i % cols) * cw, (i // cols) * (ch + 26)
        if f in F:
            sheet.paste(F[f], (x, y + 26))
        d.text((x + 6, y + 6), str(f), fill='black')
    o = out if len(frames) <= per else out.replace('.png', f'_{si // per:02d}.png')
    sheet.save(o)
    print(o)
