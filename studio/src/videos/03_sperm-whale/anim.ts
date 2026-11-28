// What happens if you get swallowed by a sperm whale?: choreography only (pure functions of the frame).
// Every action keys off W (word frames from scripts/words.py). Worlds: 'water' (surface at y = 0, "you" floats at it),
// 'gut' (the whale's stomach, floor y = 0), 'void' (x-ray of the whole whale), 'deck' (1891 ship), 'cape' (2021 water).
import {Cam, Dim, J, P2, V, add, biped, lerp, lerp3, mul, norm, smooth, sub} from '../../lib/rig/core';
import {moveJ, rotJ, simulate, squashAbout, standCtl, u01} from '../../lib/rig/motion';
import {Whale, mouthPoint} from './whale';

export const N = 1034; // voiceover 1004 frames + 1 s
export const W = {
  hook: 0, its: 80, throat: 113, fit: 139, so: 157, camp: 181, out: 191, there: 202, like: 208, right: 252, nope: 283,
  noair: 307, and: 336, four: 356, muscle: 400, digest: 446, squeeze: 480, you2: 506, sailor: 534, y1891: 601,
  madeup: 625, his: 668, whaler: 694, y2021: 725, humpback: 764, scooped: 779, diver: 812, thirty: 864, spat: 906,
  whales: 949, want: 985,
};
export const WORDS: [number, string][] = [[0, "WHAT"], [5, "HAPPENS"], [13, "IF"], [18, "YOU"], [20, "GET"], [24, "SWALLOWED"], [34, "BY"], [41, "A"], [48, "SPERM"], [57, "WHALE?"], [80, "IT'S"], [86, "THE"], [90, "ONLY"], [95, "WHALE"], [104, "WITH"], [109, "A"], [113, "THROAT"], [120, "BIG"], [127, "ENOUGH"], [133, "TO"], [139, "FIT"], [144, "YOU,"], [157, "SO"], [165, "YOU"], [175, "JUST"], [181, "CAMP"], [191, "OUT"], [198, "IN"], [202, "THERE"], [208, "LIKE"], [215, "PINOCCHIO,"], [252, "RIGHT?"], [283, "NOPE,"], [307, "THERE'S"], [314, "NO"], [319, "AIR,"], [336, "AND"], [339, "THE"], [343, "FIRST"], [347, "OF"], [352, "ITS"], [356, "FOUR"], [367, "STOMACHS"], [382, "IS"], [387, "PURE"], [400, "MUSCLE."], [434, "IT"], [438, "DOESN'T"], [446, "DIGEST"], [458, "YOU,"], [475, "IT"], [480, "SQUEEZES"], [506, "YOU."], [534, "THAT"], [539, "FAMOUS"], [550, "SAILOR"], [559, "WHO"], [569, "LIVED"], [577, "INSIDE"], [589, "ONE"], [598, "IN"], [601, "1891"], [625, "MADE"], [649, "UP."], [668, "HIS"], [671, "SHIP"], [677, "WASN'T"], [684, "EVEN"], [689, "A"], [694, "WHALER."], [725, "IN"], [731, "2021,"], [759, "A"], [764, "HUMPBACK"], [779, "SCOOPED"], [796, "UP"], [799, "A"], [803, "LOBSTER"], [812, "DIVER"], [823, "BY"], [830, "ACCIDENT."], [864, "30"], [872, "SECONDS"], [881, "LATER,"], [905, "IT"], [906, "SPAT"], [914, "HIM"], [917, "OUT."], [949, "WHALES"], [960, "DON'T"], [968, "EVEN"], [974, "WANT"], [985, "YOU."]];

export type ShotId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J' | 'K' | 'L' | 'M';
export const SHOTS: [number, ShotId][] = [
  [0, 'A'], [W.its, 'B'], [W.so, 'C'], [W.right, 'D'], [W.nope, 'E'], [W.noair, 'F'], [W.and, 'G'], [W.muscle, 'H'],
  [W.sailor, 'I'], [W.his, 'J'], [W.y2021, 'K'], [W.thirty, 'L'], [W.whales, 'M'],
];
export const shotAt = (f: number) => {
  let r = SHOTS[0];
  for (const s of SHOTS) if (f >= s[0]) r = s;
  return {id: r[1], start: r[0]};
};
export type World = 'water' | 'gut' | 'void' | 'deck' | 'cape';
export const worldOf = (id: ShotId): World =>
  id === 'A' || id === 'B' || id === 'M' ? 'water' : id === 'G' ? 'void' : id === 'I' || id === 'J' ? 'deck' : id === 'K' || id === 'L' ? 'cape' : 'gut';

// "you": a 1.8-tall adult. Proportions that read: spine 0.6, neck 0.12, hips no wider than the chest.
export const YOU: Dim = {hipW: 0.12, shW: 0.22, spine: 0.6, neck: 0.12, headR: 0.25, uArm: 0.3, fArm: 0.28, thigh: 0.38, shin: 0.36};
export const SPOT: V = [0, 0, 0];
const DROP: V = [0.3, 2.9, -0.4]; // where "you" comes down the throat into the stomach

// ---------------------------------------------------------------- "you" in the stomach (one simulation)
const keyCtl = (t: number) => {
  if (t < W.so) return standCtl(DROP, 20, {t});
  if (t < W.right) return standCtl(SPOT, 20, {t, thumb: smooth(u01(t, W.like, W.like + 8))});
  if (t < W.noair) return standCtl(SPOT, 20, {t, thumb: 1});
  if (t < W.muscle) return standCtl(SPOT, 20, {t, crouch: 0.12, flinch: 1});
  return standCtl(SPOT, 20, {t, crouch: 0.15 * smooth(u01(t, W.muscle, W.muscle + 20)), flinch: 1, headYaw: 20 * Math.sin(t * 0.08)});
};
export const sim = simulate({
  dim: YOU, frames: N, keyCtl,
  isKeyed: (t) => t < W.so,
  hits: [{f: W.so, vel: [-0.4, -1.5, 0.5], axis: [0.3, 0.2, 1], spin: 5}],
  getups: [{from: W.so + 22, to: W.so + 36, at: SPOT, yaw: 20}],
});

// squeeze of the stomach walls 0..1 (slow tightening on "muscle", a hard clench on "squeezes", release after "you.")
export const clench = (f: number) =>
  f < W.muscle || f >= W.sailor ? 0 : 0.3 * smooth(u01(f, W.muscle, W.muscle + 30)) + 0.6 * smooth(u01(f, W.squeeze - 4, W.squeeze + 4)) - 0.75 * smooth(u01(f, W.you2 + 8, W.you2 + 20));

// ---------------------------------------------------------------- "you" floating at the surface (water world)
const floatJ = (f: number): J => {
  const yaw = shotAt(f).id === 'B' ? 25 : 0;
  const c = standCtl([0, 0, 0], yaw, {t: f});
  const bob = 0.05 * Math.sin(f * 0.12);
  const s: V = [Math.cos((yaw * Math.PI) / 180), 0, -Math.sin((yaw * Math.PI) / 180)];
  c.handR = add(c.pelvis, add(mul(s, 0.55), [0, 0.32 + 0.05 * Math.sin(f * 0.2), 0.05]));
  c.handL = add(c.pelvis, add(mul(s, -0.55), [0, 0.32 + 0.05 * Math.sin(f * 0.2 + 1), 0.05]));
  c.footR = add(c.footR, [0.05 * Math.sin(f * 0.17), 0.08 + 0.06 * Math.sin(f * 0.17), 0.1]);
  c.footL = add(c.footL, [0, 0.08 + 0.06 * Math.sin(f * 0.17 + 2), -0.05]);
  if (shotAt(f).id === 'B') c.headYaw = -55; // looking down at the whale
  c.headPitch = shotAt(f).id === 'A' ? 25 : shotAt(f).id === 'B' ? 30 : -4;
  return moveJ(biped(YOU, c), [0, -1.62 + bob, 0]);
};

// the joints "you" is drawn with (world-correct for the shot)
export const youJ = (f: number): J => {
  const id = shotAt(f).id;
  if (worldOf(id) === 'water') return floatJ(f);
  const j = sim.at(f);
  const k = clench(f);
  if (k > 0.01) return squashAbout(j, [0, 0.9, 0], [0, 0, 1], 1 - 0.5 * k);
  return j;
};
export const RAGDOLL: [number, number][] = [[W.so, W.so + 36]];
export const actorVisible = (f: number) => {
  const id = shotAt(f).id;
  return (id === 'B' ? f < W.fit + 12 : true) && 'ABCDFHM'.includes(id);
};

// ---------------------------------------------------------------- the whales
export const spermAt = (f: number): Whale | null => {
  const id = shotAt(f).id;
  const tail = f * 0.16;
  if (id === 'A') return {kind: 'sperm', pos: [0.4, lerp(-26, -5.8, smooth(u01(f, 0, W.its))), -3.5], fwd: [0.08, 1, 0.12], up: [0, 0, 1], jaw: 0, tail};
  if (id === 'B') {
    const x = f < W.fit ? lerp(-9, -3.2, smooth(u01(f, W.its, W.fit))) : lerp(-3.2, 1.6, smooth(u01(f, W.fit, W.fit + 11)));
    const jaw = smooth(u01(f, W.its + 22, W.throat + 18)) * (1 - smooth(u01(f, W.fit + 8, W.fit + 16)));
    return {kind: 'sperm', pos: [x, 0.35, -0.3], fwd: [1, 0.12, 0], up: [0, 1, 0], jaw, tail: tail * 1.4};
  }
  if (id === 'G') return {kind: 'sperm', pos: [7.5, 0, 0], fwd: [1, 0, 0], up: [0, 1, 0], jaw: 0, tail};
  if (id === 'M') {
    const u = u01(f, W.whales, N);
    const turn = smooth(u01(f, W.want - 14, W.want + 10));
    const fwd = norm(lerp3([-1, 0, 0.05], [-0.55, -0.25, -0.8], turn));
    return {kind: 'sperm', pos: [lerp(2.5, -4.5, u), -3.2 - 1.2 * turn, -7 - 2 * turn], fwd, up: [0, 1, 0], jaw: 0, tail: tail + 2.5 * turn * Math.sin(f * 0.5), lid: 0.55, look: [0, -0.4, 0]};
  }
  return null;
};

// the diver (2021): swims at DIVER0, scooped at W.scooped + 17, spat at W.spat
const diverPos = (f: number): V => [-1.2 + (Math.min(f, W.scooped + 17) - W.y2021) * 0.012, -7.5, 0];
const HUMP_FWD = norm([1, 0.5, 0]);
const HUMP_UP = norm([-0.5, 1, 0]);
export const humpAt = (f: number): Whale | null => {
  const id = shotAt(f).id;
  const tail = f * 0.2;
  if (id === 'K') {
    const tc = W.scooped + 17;
    const end = add(add(diverPos(tc), mul(HUMP_FWD, 2.2)), mul(HUMP_UP, 0.9));
    const start = sub(end, mul(HUMP_FWD, 16));
    const u = f < tc ? smooth(u01(f, W.y2021, tc)) : 1 + (f - tc) * 0.004;
    const jaw = smooth(u01(f, W.humpback, W.scooped + 8)) * (1 - smooth(u01(f, tc - 2, tc + 4)));
    return {kind: 'hump', pos: add(start, mul(HUMP_FWD, 16 * u)), fwd: HUMP_FWD, up: HUMP_UP, jaw, tail};
  }
  if (id === 'L') {
    const y = lerp(-15, -1.2, smooth(u01(f, W.thirty, W.spat - 4)));
    const jaw = smooth(u01(f, W.spat - 6, W.spat)) * (1 - smooth(u01(f, W.spat + 14, W.spat + 24)));
    return {kind: 'hump', pos: [0, y, 0], fwd: norm([0.15, 1, 0]), up: norm([-1, 0.15, 0]), jaw, tail};
  }
  return null;
};

export const DIVER: Dim = YOU;
// swimming belly-down along +x (built standing, turned with rotJ), or tumbling out of the whale after the spit
export const diverJ = (f: number): J | null => {
  const id = shotAt(f).id;
  if (id === 'K' && f < W.scooped + 17) {
    const c = standCtl([0, 0, 0], 90, {t: f});
    c.handR = add(c.pelvis, [0.35, 0.95, 0.18]);
    c.handL = add(c.pelvis, [0.35, 0.95, -0.18]);
    c.footR = add(c.footR, [0, 0, 0.15 * Math.sin(f * 0.35)]);
    c.footL = add(c.footL, [0, 0, -0.15 * Math.sin(f * 0.35)]);
    const j = biped(DIVER, c);
    return moveJ(rotJ(moveJ(j, mul(j.pelvis, -1)), [0, 0, 0], [0, 0, 1], -90), diverPos(f));
  }
  if (id === 'L' && f >= W.spat) {
    const w = humpAt(W.spat)!;
    const t = (f - W.spat) / 30;
    const p0 = mouthPoint(w);
    const p: V = [p0[0] + 3 * t, p0[1] + 8 * t - 4.9 * t * t, p0[2] + 1.2 * t];
    const c = standCtl([0, 0, 0], 0, {t: f, flinch: 1});
    c.handR = add(c.pelvis, [0.5, 0.9, 0.1]);
    c.handL = add(c.pelvis, [-0.5, 0.9, 0.1]);
    const j = biped(DIVER, c);
    return moveJ(rotJ(moveJ(j, mul(j.pelvis, -1)), [0, 0, 0], norm([0.3, 0.2, 1]), -(f - W.spat) * 14), p);
  }
  return null;
};

// the 1891 sailor: proud, then a shrug when the stamp lands
export const sailorJ = (f: number): J | null => {
  const id = shotAt(f).id;
  if (id !== 'I' && id !== 'J') return null;
  const pos: V = id === 'J' ? [lerp(0, 1.6, smooth(u01(f, W.his + 6, W.whaler + 10))), 0, 0] : [0, 0, 0];
  const shrug = smooth(u01(f, W.madeup + 3, W.madeup + 10));
  const c = standCtl(pos, id === 'J' ? 70 : 10, {t: f, thumb: id === 'I' ? 1 - shrug : 0, headYaw: id === 'J' ? 30 : 0});
  if (shrug > 0 && id === 'I') {
    const s: V = [1, 0, 0];
    c.handR = lerp3(c.handR, add(c.pelvis, add(mul(s, 0.42), [0, 0.42, 0.18])), shrug);
    c.handL = lerp3(c.handL, add(c.pelvis, add(mul(s, -0.42), [0, 0.42, 0.18])), shrug);
  }
  return biped(YOU, c);
};

// ---------------------------------------------------------------- flashes
// xray: you glow inside the clenching stomach; flash: 1-frame silhouette (the stamp, the spit)
export const FLASHES = [
  {f: W.squeeze, kind: 'xray' as const, shake: 30},
  {f: W.you2 - 2, kind: 'xray' as const, shake: 22},
  {f: W.madeup, kind: 'flash' as const, shake: 26},
  {f: W.spat, kind: 'flash' as const, shake: 30},
];
export const flashAt = (f: number) => {
  for (const s of FLASHES) {
    const k = f - s.f;
    const len = s.kind === 'xray' ? 2 : 1;
    if (k >= 0 && k <= len + 1) return {mode: k < len ? s.kind : ('normal' as const), k, tint: k < len ? 0 : [0.35, 0.15][k - len] ?? 0};
  }
  if (shotAt(f).id === 'G') return {mode: 'xray' as const, k: 0, tint: 0};
  return {mode: 'normal' as const, k: 0, tint: 0};
};

// ---------------------------------------------------------------- cameras
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({pos: lerp3(a.pos, b.pos, k), target: lerp3(a.target, b.target, k), roll: lerp(a.roll, b.roll, k), fov: lerp(a.fov, b.fov, k)});
const C_END: Cam = {pos: [2.0, 1.45, 3.9], target: [-0.3, 1.0, 0], roll: 3, fov: 52};
export const camAt = (f: number): Cam & {shake: P2} => {
  const {id, start} = shotAt(f);
  const t = f - start;
  let c: Cam;
  switch (id) {
    case 'A': c = {pos: [4.5 - t * 0.01, -4.5, 11 - t * 0.012], target: [0.3, -4.6, -1], roll: -9, fov: 64}; break;
    case 'B': c = {pos: [-2.5 + t * 0.012, -2.2, 23], target: [-4.2 + t * 0.012, -1.4, 0], roll: -14, fov: 60}; break;
    case 'C': c = camLerp({pos: [2.6, 1.6, 4.8], target: [-0.3, 1.2, 0], roll: 3, fov: 54}, C_END, smooth(u01(f, W.so, W.right))); break;
    case 'D':
    case 'E': c = camLerp(C_END, {pos: [0.62, 1.62, 2.75], target: [0, 1.52, 0], roll: 4, fov: 46}, smooth(u01(f, W.right, W.right + 12))); break;
    case 'F': c = {pos: [-0.75, 2.15, 2.25 - t * 0.004], target: [0, 1.42, 0], roll: -5, fov: 50}; break;
    case 'G': c = {pos: [-2 + t * 0.01, 1.2, 20], target: [-0.6, 0, 0], roll: -16, fov: 52}; break;
    case 'H': c = {pos: [1.9, 0.35, 2.7], target: [0, 1.15, 0], roll: 8, fov: 60}; break;
    case 'I': c = {pos: [1.2, 0.45, 4.6], target: [0.4, 2.3, -1], roll: -8, fov: 60}; break;
    case 'J': c = camLerp({pos: [3.5, 1.2, 8], target: [0.5, 1.6, -1], roll: 0, fov: 58}, {pos: [4.5, 6.5, 11.5], target: [0.8, 2.6, -2], roll: 3, fov: 58}, smooth(u01(f, W.his, W.y2021))); break;
    case 'K': c = {pos: [3 + t * 0.006, -6.2, 15], target: [-2 + t * 0.006, -7.6, 0], roll: -6, fov: 58}; break;
    case 'L': c = {pos: [5, -10.5, 12], target: [0, -4.5, 0], roll: 6, fov: 62}; break;
    default: c = {pos: [1.1, -0.6, 3.6 - t * 0.003], target: [0, -1.6, -2], roll: 3, fov: 60};
  }
  let sx = 0;
  let sy = 0;
  for (const s of FLASHES) {
    const k = f - s.f;
    if (k >= 0 && k < 10) {
      const amp = s.shake * Math.pow(0.7, k);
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
