# Full-size crop sheets of the actor, every Nth frame: rig_sheets.py <render.mp4> <qc.json> <outdir> [per_sheet=16]
# Boxes come from the video's qc.ts. Works on scaled previews. Streams frames (never loads the whole video).
import sys, json, subprocess, numpy as np, os
from PIL import Image, ImageDraw
v, q, od = sys.argv[1], sys.argv[2], sys.argv[3]
per = int(sys.argv[4]) if len(sys.argv) > 4 else 12
os.makedirs(od, exist_ok=True)
boxes = {int(k): b for k, b in json.load(open(q))['boxes'].items()}
# the video may be a scaled preview: read its size and scale the boxes (they are in 1080x1920 frame pixels)
W, H = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', v], capture_output=True, text=True).stdout.strip().split(',')[:2])
K = W / 1080
# stream the video one frame at a time and keep only the frames we crop (the whole video would not fit in RAM)
want = set(boxes)
F = {}
pr = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', v, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
n, sz = 0, W * H * 3
while True:
    buf = pr.stdout.read(sz)
    if len(buf) < sz:
        break
    if n in want:
        F[n] = Image.fromarray(np.frombuffer(buf, np.uint8).reshape(H, W, 3)).resize((1080, 1920)).copy()
    n += 1
pr.wait()
cell = 360
frames = sorted(f for f in boxes if f in F)  # a preview shorter than qc.json: crop what exists
if len(frames) < len(boxes):
    print(f'note: {len(boxes) - len(frames)} boxed frames are past the end of {v}')
for si in range(0, len(frames), per):
    chunk = frames[si:si + per]
    cols = 4
    rows = (len(chunk) + cols - 1) // cols
    G = Image.new('RGB', (cols * cell, rows * cell), '#222')
    d = ImageDraw.Draw(G)
    for i, f in enumerate(chunk):
        x0, y0, x1, y1 = boxes[f]
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        s = max(x1 - x0, y1 - y0, 220)
        s = min(s, 1400)
        if s > 1080:
            # a close-up: keep the top of the box (the head) instead of the middle (the belly)
            cy = y0 + 540
        s = min(s, 1080)
        cx = min(max(cx, s / 2), 1080 - s / 2)
        cy = min(max(cy, s / 2), 1920 - s / 2)
        box = [int(cx - s / 2), int(cy - s / 2), int(cx + s / 2), int(cy + s / 2)]
        im = F[f].crop(box).resize((cell, cell))
        G.paste(im, ((i % cols) * cell, (i // cols) * cell))
        d.rectangle([(i % cols) * cell, (i // cols) * cell, (i % cols) * cell + 40, (i // cols) * cell + 16], fill='black')
        d.text(((i % cols) * cell + 3, (i // cols) * cell + 2), str(f), fill='yellow')
    G.save(f'{od}/qc_{chunk[0]:03d}.png')
print(len(frames), 'crops in', (len(frames) + per - 1) // per, 'sheets')
