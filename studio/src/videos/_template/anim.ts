// __TITLE__: choreography only (pure functions of the frame). Replace the placeholder beats with the real ones once
// the voiceover exists: W / WORDS come from scripts/words.py (word frames), everything else keys off W.
import {Cam, Dim, P2, V, add, lerp, lerp3, smooth} from '../../lib/rig/core';
import {simulate, standCtl, runCtl, lerpCtl, u01} from '../../lib/rig/motion';

export const N = 150; // frames (set to the voiceover length + ~1 s)
// first frame of each spoken word that drives an action (placeholder until words.py runs)
export const W = {start: 0, run: 10, stop: 46, hit: 80, getup: 118};
export const WORDS: [number, string][] = [[0, 'WHAT'], [10, 'HAPPENS'], [30, 'IF'], [46, 'YOU...'], [80, 'BOOM.']];

export type ShotId = 'A' | 'B';
export const SHOTS: [number, ShotId][] = [[0, 'A'], [W.hit, 'B']];
export const shotAt = (f: number) => {
  let r = SHOTS[0];
  for (const s of SHOTS) if (f >= s[0]) r = s;
  return {id: r[1], start: r[0]};
};

// "you": a 1.8-tall adult. Proportions that read: spine 0.6, neck 0.12, hips no wider than the chest.
export const YOU: Dim = {hipW: 0.12, shW: 0.22, spine: 0.6, neck: 0.12, headR: 0.25, uArm: 0.3, fArm: 0.28, thigh: 0.38, shin: 0.36};
export const SPOT: V = [0, 0, 0];
const RUN_FROM: V = [-6, 0, 0];

const keyCtl = (t: number) => {
  if (t < W.run) return runCtl(RUN_FROM, SPOT, W.run, W.stop, W.run);
  if (t < W.stop) return runCtl(RUN_FROM, SPOT, W.run, W.stop, t);
  if (t < W.stop + 8) return lerpCtl(runCtl(RUN_FROM, SPOT, W.run, W.stop, W.stop), standCtl(SPOT, 0, {t}), smooth(u01(t, W.stop, W.stop + 8)));
  if (t < W.hit) return standCtl(SPOT, 0, {t, thumb: smooth(u01(t, W.stop + 8, W.stop + 14))});
  return standCtl(SPOT, 0, {t, daze: 1});
};
export const sim = simulate({
  dim: YOU, frames: N, keyCtl,
  isKeyed: (t) => t < W.hit,
  hits: [{f: W.hit, vel: [0.4, 9, 0.3], axis: [1, 0.2, 0.3], spin: 8}],
  getups: [{from: W.getup, to: W.getup + 16, at: SPOT, yaw: 10}],
});
export const youJ = sim.at;
// frames where physics rules (anatomy checks relax there) and where the actor is on screen: used by qc.ts
export const RAGDOLL: [number, number][] = [[W.hit, W.getup + 16]];
export const actorVisible = (f: number) => f >= 0;
// the actor qc.ts measures at each frame: "you", or whoever carries the shot (a stand-in character); null = nobody
export const heroActor = (f: number) => (actorVisible(f) ? youJ(f) : null);
// frames where the head may leave the frame on purpose (an entrance from off-screen, a crane that reveals the actor)
export const OFF_OK: [number, number][] = [];
// caption height per frame (lower third; raise or lower it where a face sits at 1500)
export const capY = (f: number) => (f >= 0 ? 1500 : 1500);

// hits that flash the frame: kind 'xray' shows the skeleton for 2 frames
export const FLASHES = [{f: W.hit, kind: 'xray' as const}];
export const flashAt = (f: number) => {
  for (const s of FLASHES) {
    const k = f - s.f;
    if (k >= 0 && k <= 3) return {mode: k < 2 ? s.kind : ('normal' as const), k, tint: [0, 0, 0.35, 0.15][k]};
  }
  return {mode: 'normal' as const, k: 0, tint: 0};
};

const camLerp = (a: Cam, b: Cam, k: number): Cam => ({pos: lerp3(a.pos, b.pos, k), target: lerp3(a.target, b.target, k), roll: lerp(a.roll, b.roll, k), fov: lerp(a.fov, b.fov, k)});
export const camAt = (f: number): Cam & {shake: P2} => {
  const j = youJ(f);
  let c: Cam;
  if (shotAt(f).id === 'A') {
    // side tracking, then push in on the thumbs-up
    const x = j.pelvis[0];
    c = camLerp({pos: [x + 0.4, 1.0, 6], target: [x + 0.3, 0.95, 0], roll: 0, fov: 48}, {pos: [0.55, 1.62, 3.0], target: [0, 1.55, 0], roll: 4, fov: 46}, smooth(u01(f, W.stop + 6, W.stop + 18)));
  } else {
    // worm's-eye: he flies up out of frame and drops back in
    c = {pos: [1.8, 0.3, 2.6], target: [0, add([0, 1.6, 0], [0, Math.min(2.5, Math.max(0, j.pelvis[1] - 1)) * 0.5, 0])[1], 0], roll: 8, fov: 62};
  }
  let sx = 0;
  let sy = 0;
  for (const s of FLASHES) {
    const k = f - s.f;
    if (k >= 0 && k < 10) {
      const amp = 30 * Math.pow(0.7, k);
      sx += amp * Math.cos(k * 2.3 + s.f);
      sy += amp * Math.sin(k * 2.9 + 1);
    }
  }
  for (const l of sim.landings) {
    const k = f - l.f;
    if (k >= 0 && k < 6) sy += 14 * Math.pow(0.6, k) * (k % 2 ? -1 : 1);
  }
  return {...c, shake: [sx, sy]};
};
