// Strict frame check (run before every preview you show): measures every frame for faults, writes the actor's screen
// box for every 5th frame (full-size crop sheets) and the shot starts (full-frame sheets: frames.py ... shots).
//   ST=$RS/studio; $ST/node_modules/.bin/esbuild $ST/src/videos/<NN_slug>/qc.ts --bundle --platform=node --outfile=/tmp/qc.cjs
//   node /tmp/qc.cjs <video folder>/qa/qc.json 5 [probe]
//   python3 $SK/scripts/rig_sheets.py <preview.mp4> <video folder>/qa/qc.json <video folder>/qa/crops 16
//   python3 $SK/scripts/frames.py <preview.mp4> <video folder>/qa/shots.png shots <video folder>/qa/qc.json
// "probe" prints the actor's projected head/feet at every shot start and every 15th frame: check framing with these
// numbers BEFORE rendering (head x 0..1080, y 0..1920; feet y below 1920 = cropped at the knees).
import {writeFileSync} from 'fs';
import {J, V, dist, dot, lerp3, makeView, norm, sub} from '../../lib/rig/core';
import {N, OFF_OK, RAGDOLL, SHOTS, WORDS, camAt, capY, heroActor, kidSim as sim} from './anim';

const out = process.argv[2] ?? 'qc.json';
const step = Number(process.argv[3] ?? 5);
const within = (f: number, rs: [number, number][]) => rs.some(([a, b]) => f >= a && f < b);
const segDist = (p: V, a: V, b: V) => {
  const ab = sub(b, a);
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1)));
  return dist(p, lerp3(a, b, t));
};
const faults: string[] = [];
const probe: string[] = [];
const boxes: Record<number, [number, number, number, number]> = {};
for (let f = 0; f < N; f++) {
  const j0 = heroActor(f);
  if (!j0) continue;
  const j: J = j0;
  for (const v of Object.values(j)) if ((v as number[]).some((x) => !Number.isFinite(x))) faults.push(`${f} non-finite joint`);
  const v = makeView(camAt(f));
  const pts = [j.head, j.pelvis, j.chest, j.haL, j.haR, j.anL, j.anR, j.knL, j.knR, j.elL, j.elR];
  const sp = pts.map((p) => v.proj(p)).filter((p) => p.z > 0.2);
  if (!sp.length) continue;
  const pad = Math.max(...pts.map((p) => (v.f * 0.45) / Math.max(0.3, v.cam(p)[2])));
  const xs = sp.map((p) => p.x);
  const ys = sp.map((p) => p.y);
  if (f % step === 0) boxes[f] = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
  const head = v.proj(j.head);
  if (SHOTS.some(([s0]) => s0 === f) || f % 15 === 0) probe.push(`${f}: head ${head.x.toFixed(0)},${head.y.toFixed(0)} z${head.z.toFixed(1)} feet y ${v.proj(j.anL).y.toFixed(0)} height ${(Math.max(...ys) - Math.min(...ys)).toFixed(0)}px`);
  // the caption (~600 x 140 px around capY) never sits on a face
  const speaking = WORDS.some(([s0], i) => f >= s0 && f < Math.min(s0 + 24, WORDS[i + 1]?.[0] ?? N));
  if (speaking && head.z > 0 && Math.abs(head.x - 540) < 330 && Math.abs(head.y - capY(f)) < 180) faults.push(`${f} caption over the face`);
  if (!within(f, RAGDOLL) && !within(f, OFF_OK) && (head.z < 0 || head.x < 0 || head.x > 1080 || head.y < 0 || head.y > 1920)) faults.push(`${f} head off frame`);
  if (within(f, RAGDOLL)) continue;
  for (const s of ['L', 'R'] as const) {
    const m = lerp3(j[`hip${s}`], j[`an${s}`], 0.5);
    if (dist(j[`kn${s}`], m) > 0.05 && dot(norm(sub(j[`kn${s}`], m)), j.toe) < -0.3) faults.push(`${f} knee ${s} bends backward`);
    if (segDist(j[`ha${s}`], j.pelvis, j.chest) < 0.13) faults.push(`${f} hand ${s} inside the torso`);
    if (dist(j[`sh${s}`], j[`ha${s}`]) < 0.12) faults.push(`${f} arm ${s} folded flat`);
  }
}
if (process.argv[4]) console.log(probe.join('\n'));
writeFileSync(out, JSON.stringify({boxes, faults, landings: sim.landings.map((l) => l.f), shots: SHOTS.map((s) => s[0]), frames: N}));
const grouped: Record<string, number[]> = {};
for (const x of faults) {
  const [f, ...r] = x.split(' ');
  (grouped[r.join(' ')] ??= []).push(Number(f));
}
for (const [k, fs] of Object.entries(grouped)) console.log(`${k}: ${fs.length} frames, e.g. ${fs.slice(0, 12).join(',')}`);
console.log(`landings ${sim.landings.map((l) => l.f).join(',')} | crops ${Object.keys(boxes).length} | shots ${SHOTS.length}`);
