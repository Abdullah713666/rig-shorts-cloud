// Strict frame check (run before every preview you show): measures every frame for faults and writes the actor's
// screen box for every 5th frame, for the full-size crop sheets.
//   ST=$RS/studio; $ST/node_modules/.bin/esbuild $ST/src/videos/<NN_slug>/qc.ts --bundle --platform=node --outfile=/tmp/qc.cjs
//   node /tmp/qc.cjs <video folder>/qa/qc.json 5
//   python3 $SK/scripts/rig_sheets.py <preview.mp4> <video folder>/qa/qc.json <video folder>/qa/crops 16
import {writeFileSync} from 'fs';
import {J, V, dist, dot, lerp3, makeView, norm, sub} from '../../lib/rig/core';
import {CAR, WORDS, capY, otisJ, N, RAGDOLL, actorVisible, camAt, carY, hallShot, shotAt, sim, youJ} from './anim';

const out = process.argv[2] ?? 'qc.json';
const step = Number(process.argv[3] ?? 5);
const ragdoll = (f: number) => RAGDOLL.some(([a, b]) => f >= a && f < b);
const segDist = (p: V, a: V, b: V) => {
  const ab = sub(b, a);
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1)));
  return dist(p, lerp3(a, b, t));
};
const faults: string[] = [];
const boxes: Record<number, [number, number, number, number]> = {};
for (let f = 0; f < N; f++) {
  if (hallShot(shotAt(f).id)) {
    const v0 = makeView(camAt(f));
    const oh = v0.proj(otisJ(f).head);
    const speaking = WORDS.some(([s], i) => f >= s && f < Math.min(s + 24, WORDS[i + 1]?.[0] ?? N));
    if (speaking && oh.z > 0 && Math.abs(oh.x - 540) < 330 && Math.abs(oh.y - capY(f)) < 180) faults.push(`${f} caption over Otis's face`);
  }
  const j: J = youJ(f);
  for (const v of Object.values(j)) if ((v as number[]).some((x) => !Number.isFinite(x))) faults.push(`${f} non-finite joint`);
  if (!hallShot(shotAt(f).id)) {
    // inside the car: every joint stays between the walls and above the floor (ball radius allowed)
    for (const [k, p] of Object.entries(j)) {
      if (['u', 'fwd', 'side', 'hf', 'hu', 'hs', 'toe'].includes(k)) continue;
      const q = p as V;
      const r = k === 'head' ? 0.25 : 0.08;
      if (Math.abs(q[0]) > CAR.w - r + 0.02 || Math.abs(q[2]) > CAR.d - r + 0.02 || q[1] - carY(f) < 0.03 || q[1] - carY(f) > CAR.h - r) faults.push(`${f} ${k} outside the car`);
    }
  }
  if (!actorVisible(f)) continue;
  const v = makeView(camAt(f));
  const pts = [j.head, j.pelvis, j.chest, j.haL, j.haR, j.anL, j.anR, j.knL, j.knR, j.elL, j.elR];
  const sp = pts.map((p) => v.proj(p)).filter((p) => p.z > 0.2);
  if (!sp.length) continue;
  const pad = Math.max(...pts.map((p) => (v.f * 0.45) / Math.max(0.3, v.cam(p)[2])));
  const xs = sp.map((p) => p.x);
  const ys = sp.map((p) => p.y);
  if (f % step === 0) boxes[f] = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
  const head = v.proj(j.head);
  // the caption never sits on a face (caption box ~ 600 x 140 px around capY)
  const speaking = WORDS.some(([s], i) => f >= s && f < Math.min(s + 24, WORDS[i + 1]?.[0] ?? N));
  const onFace = (p: {x: number; y: number}) => Math.abs(p.x - 540) < 330 && Math.abs(p.y - capY(f)) < 70 + 110;
  if (speaking && onFace(head)) faults.push(`${f} caption over the face`);
  if (!ragdoll(f) && (head.x < 0 || head.x > 1080 || head.y < 0 || head.y > 1920)) faults.push(`${f} head off frame`);
  if (ragdoll(f)) continue;
  for (const s of ['L', 'R'] as const) {
    const m = lerp3(j[`hip${s}`], j[`an${s}`], 0.5);
    if (dist(j[`kn${s}`], m) > 0.05 && dot(norm(sub(j[`kn${s}`], m)), j.toe) < -0.3) faults.push(`${f} knee ${s} bends backward`);
    if (segDist(j[`ha${s}`], j.pelvis, j.chest) < 0.13) faults.push(`${f} hand ${s} inside the torso`);
    if (dist(j[`sh${s}`], j[`ha${s}`]) < 0.12) faults.push(`${f} arm ${s} folded flat`);
  }
}
writeFileSync(out, JSON.stringify({boxes, faults, landings: sim.landings.map((l) => l.f)}));
const grouped: Record<string, number[]> = {};
for (const x of faults) {
  const [f, ...r] = x.split(' ');
  (grouped[r.join(' ')] ??= []).push(Number(f));
}
for (const [k, fs] of Object.entries(grouped)) console.log(`${k}: ${fs.length} frames, e.g. ${fs.slice(0, 12).join(',')}`);
console.log(`landings ${sim.landings.map((l) => l.f).join(',')} | crops ${Object.keys(boxes).length}`);
