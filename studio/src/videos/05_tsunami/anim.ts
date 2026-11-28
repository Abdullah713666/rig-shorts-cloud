// Can you survive a tsunami? (video 05): choreography only (pure functions of the frame).
// World: a beach along x. Sand y = 0, the sea toward -z, the land toward +z. A white concrete building (front face
// z = BLD.z0) and a hill with the evacuation sign stand behind the beach. The open-ocean beat (G) is its own world.
// Word frames from words.py (take 2).
import {Cam, Ctl, Dim, J, P2, V, add, biped, clamp, lerp, lerp3, mul, smooth, yawDir} from '../../lib/rig/core';
import {lerpCtl, runCtl, simulate, standCtl, u01} from '../../lib/rig/motion';

export const N = 1056;
export const W = {
  can: 0, tsunami: 29, easy: 59, sea: 84, pulls: 89, back: 109, free: 127, fish: 133, everywhere: 141, so: 160, grab: 170, some: 178, right: 192,
  nope: 218, thats: 239, warning: 256, water: 283, coming: 299, back2: 307,
  out: 340, sea2: 348, tsunami2: 364, fast: 386, jet: 409, near: 435, shore: 443, slows: 457, about: 469, n25: 475, hour: 501,
  still: 524, faster: 535, you: 553, so2: 575, dont: 580, outrun: 587, it: 602, out2: 621, climb: 626, it2: 641,
  high: 659, ground: 668, or: 676, top: 689, strong: 701, building: 711,
  in: 743, y2004: 748, ten: 775, tilly: 790, smith: 800, saw: 811, sea3: 827, pull: 833, back3: 838, remember: 848, geography: 868, class: 883,
  and: 903, cleared: 905, whole: 921, beach: 930, geo2: 961, finally: 997, useful: 1013,
};
export const WORDS: [number, string][] = [
  [0, 'CAN'], [5, 'YOU'], [10, 'SURVIVE'], [23, 'A'], [29, 'TSUNAMI?'], [59, 'EASY.'], [79, 'THE'], [84, 'SEA'], [89, 'PULLS'], [97, 'WAY'], [109, 'BACK,'],
  [127, 'FREE'], [133, 'FISH'], [141, 'EVERYWHERE,'], [160, 'SO'], [164, 'YOU'], [167, 'GO'], [170, 'GRAB'], [178, 'SOME...'], [192, 'RIGHT?'],
  [218, 'NOPE.'], [239, "THAT'S"], [251, 'THE'], [256, 'WARNING.'], [278, 'THE'], [283, 'WATER'], [291, 'IS'], [299, 'COMING'], [307, 'BACK.'],
  [340, 'OUT'], [344, 'AT'], [348, 'SEA,'], [362, 'A'], [364, 'TSUNAMI'], [373, 'MOVES'], [382, 'AS'], [386, 'FAST'], [398, 'AS'], [404, 'A'], [409, 'JET.'],
  [435, 'NEAR'], [439, 'THE'], [443, 'SHORE,'], [454, 'IT'], [457, 'SLOWS'], [463, 'TO'], [469, 'ABOUT'], [475, '25'], [489, 'MILES'], [495, 'AN'], [501, 'HOUR.'],
  [524, 'STILL'], [535, 'FASTER'], [545, 'THAN'], [553, 'YOU.'],
  [575, 'SO'], [580, "DON'T"], [587, 'OUTRUN'], [602, 'IT.'], [621, 'OUT-CLIMB'], [641, 'IT.'],
  [659, 'HIGH'], [668, 'GROUND,'], [676, 'OR'], [685, 'THE'], [689, 'TOP'], [695, 'OF'], [699, 'A'], [701, 'STRONG'], [711, 'BUILDING.'],
  [743, 'IN'], [748, '2004,'], [775, '10-YEAR-OLD'], [790, 'TILLY'], [800, 'SMITH'], [811, 'SAW'], [821, 'THE'], [827, 'SEA'], [833, 'PULL'], [838, 'BACK,'],
  [848, 'REMEMBERED'], [868, 'GEOGRAPHY'], [883, 'CLASS,'], [903, 'AND'], [905, 'CLEARED'], [914, 'THE'], [921, 'WHOLE'], [930, 'BEACH.'],
  [961, 'GEOGRAPHY.'], [997, 'FINALLY'], [1013, 'USEFUL.'],
];

// ---------------------------------------------------------------- shots
export type ShotId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J' | 'K' | 'L' | 'M' | 'M2' | 'N' | 'O' | 'P';
export const SHOTS: [number, ShotId][] = [
  [0, 'A'], [W.easy, 'B'], [W.free, 'C'], [W.right, 'D'], [W.nope - 3, 'E'], [W.warning, 'F'], [W.out, 'G'], [W.near - 3, 'H'], [W.still, 'I'],
  [W.so2, 'J'], [W.out2, 'K'], [W.high, 'L'], [W.in, 'M'], [W.tilly, 'M2'], [W.remember, 'N'], [W.and, 'O'], [W.geo2, 'P'],
];
export const shotAt = (f: number) => {
  let r = SHOTS[0];
  for (const s of SHOTS) if (f >= s[0]) r = s;
  return {id: r[1], start: r[0]};
};
export const is2004 = (id: ShotId) => id === 'M' || id === 'M2' || id === 'N' || id === 'O';
export const isOcean = (id: ShotId) => id === 'G';
export const capY = (f: number) => {
  const id = shotAt(f).id;
  if (id === 'D') return 1640;
  if (id === 'N') return 1700;
  if (id === 'P') return 1660;
  if (id === 'J') return 1720;
  return 1500;
};

// ---------------------------------------------------------------- the town behind the beach
export const BLD = {x0: -3.5, x1: 3.5, z0: 30, z1: 37, h: 15};
export const ROOF: V = [0.5, BLD.h, 30.8];
export const HILL: V = [-24, 0, 40];

// ---------------------------------------------------------------- the sea
// the waterline z (the sea covers z < shoreZ): lapping, the drawback before the wave, and again in 2004
export const shoreZ = (f: number): number => {
  const {id} = shotAt(f);
  const lap = 0.35 * Math.sin(f * 0.07);
  if (is2004(id)) return lerp(-3.5 + lap, -38, smooth(u01(f, W.pull, W.pull + 30)));
  if (id === 'A') return -4 + lap;
  if (id === 'B') return lerp(-4 + lap, -42, smooth(u01(f, W.pulls, W.pulls + 34)));
  return -42;
};
// the wave: front z, height (0 = none). E: bursts up far out; F: rolls in; H: near shore, slows and grows; I: catches you
export const waveAt = (f: number): {z: number; h: number} => {
  const {id} = shotAt(f);
  if (id === 'E') return {z: -52, h: 15 * smooth(u01(f, W.nope - 1, W.nope + 7))};
  if (id === 'F') return {z: lerp(-52, -27, u01(f, W.warning, W.out)), h: 15};
  if (id === 'H') {
    const u = u01(f, W.near - 3, W.still);
    return {z: lerp(-62, -30, 1 - (1 - u) ** 1.6), h: lerp(4, 14, smooth(u01(f, W.slows - 8, W.hour)))};
  }
  if (id === 'I') return {z: lerp(-22, 5.5, u01(f, W.still, 563)), h: 9};
  return {z: 0, h: 0};
};
// the flood around the building (L, P): front sweeps inland, level rises
export const floodAt = (f: number): {front: number; level: number} => {
  const {id} = shotAt(f);
  if (id === 'L') return {front: lerp(-25, 90, smooth(u01(f, W.high - 4, W.or))), level: lerp(0.3, 3.4, smooth(u01(f, W.high + 2, W.strong)))};
  if (id === 'P') return {front: 200, level: 3.6};
  return {front: -1e9, level: 0};
};
// foam whiteout at the catch (I)
export const whiteAt = (f: number) => (shotAt(f).id === 'I' ? smooth(u01(f, 559, 568)) : 0);

// ---------------------------------------------------------------- "you": swim trunks, sun hat
export const YOU: Dim = {hipW: 0.12, shW: 0.22, spine: 0.6, neck: 0.12, headR: 0.25, uArm: 0.3, fArm: 0.28, thigh: 0.38, shin: 0.36};
const P0: V = [0, 0, -1.5];
export const PF: V = [0.6, 0, -12.5];
const PR: V = [0.2, 0, 4];
const tall = (c: Ctl): Ctl => ({...c, pelvis: add(c.pelvis, [0, 0.06, 0])});
const sideOf = (yaw: number) => yawDir(yaw + 90);
// hands on the hips (elbows out)
const hips = (c: Ctl): Ctl => {
  const s = sideOf(c.yaw);
  return {...c, handR: add(c.pelvis, add(mul(s, 0.27), [0, 0.12, 0])), handL: add(c.pelvis, add(mul(s, -0.27), [0, 0.12, 0]))};
};
// holding the fish in front of the chest
const holdFish = (c: Ctl, k = 1): Ctl => {
  const f = yawDir(c.yaw);
  const s = sideOf(c.yaw);
  const ch = add(c.pelvis, [0, 0.3, 0]);
  return {...c, handR: lerp3(c.handR, add(ch, add(mul(f, 0.38), mul(s, 0.2))), k), handL: lerp3(c.handL, add(ch, add(mul(f, 0.38), mul(s, -0.2))), k)};
};
// arms thrown up (fright, or victory)
const armsUp = (c: Ctl, k = 1, spread = 0.42): Ctl => ({
  ...c,
  handR: lerp3(c.handR, add(add(c.pelvis, mul(sideOf(c.yaw), spread)), [0, 1.05, 0]), k),
  handL: lerp3(c.handL, add(add(c.pelvis, mul(sideOf(c.yaw), -spread)), [0, 1.05, 0]), k),
});
// reading a book held low in front
const readBook = (c: Ctl, k = 1): Ctl => {
  const f = yawDir(c.yaw);
  const s = sideOf(c.yaw);
  const ch = add(c.pelvis, [0, 0.36, 0]);
  return {...c, handR: lerp3(c.handR, add(ch, add(mul(f, 0.36), mul(s, 0.15))), k), handL: lerp3(c.handL, add(ch, add(mul(f, 0.36), mul(s, -0.15))), k)};
};
const RUN_F0 = W.everywhere;
const RUN_F1 = 168;
const DOOR: V = [0, 0, 30.3];
const J_FROM: V = [6.0, 0, 25.4];
const J_SPOT: V = [1.6, 0, 26.2];
const keyCtl0 = (t: number): Ctl => {
  // A-B: on the beach, hands on hips; turns to watch the sea pull back
  if (t < W.free) {
    const yaw = t < W.easy ? 20 : lerp(20, 180, smooth(u01(t, W.sea - 4, W.sea + 8)));
    return hips(standCtl(P0, yaw, {t, headYaw: t >= W.easy && t < W.sea ? -25 : 0}));
  }
  // C: anticipation, run out onto the sea floor, crouch, grab, rise with the fish
  if (t < RUN_F0) return standCtl(P0, 180, {t, crouch: 0.35 * smooth(u01(t, W.free + 4, RUN_F0))});
  if (t < RUN_F1) return runCtl(P0, PF, RUN_F0, RUN_F1, t);
  if (t < W.some) {
    const k = smooth(u01(t, RUN_F1, RUN_F1 + 5));
    const c = lerpCtl(runCtl(P0, PF, RUN_F0, RUN_F1, RUN_F1), standCtl(PF, 180, {t, crouch: 0.85}), k);
    const f = yawDir(180);
    return {...c, handR: lerp3(c.handR, add(PF, add(mul(f, 0.5), [0.2, 0.12, 0])), k), handL: lerp3(c.handL, add(PF, add(mul(f, 0.5), [-0.2, 0.12, 0])), k)};
  }
  if (t < W.right) return holdFish(standCtl(PF, 180, {t, crouch: 0.85 * (1 - smooth(u01(t, W.some, W.some + 8)))}), 1);
  // D: turned to the camera (the land), smug, fish up in the left hand, thumbs-up right
  if (t < W.nope + 18) {
    const yaw = lerp(180, 360, smooth(u01(t, W.right - 9, W.right - 1)));
    const c = standCtl(PF, yaw, {t, thumb: smooth(u01(t, W.right + 6, W.right + 12))});
    const s = sideOf(yaw);
    return {...c, handL: add(c.pelvis, add(add(mul(s, -0.4), mul(yawDir(yaw), 0.12)), [0, 0.28, 0]))};
  }
  // E: feels the shadow, turns round to look at the wave; scared
  if (t < W.warning) {
    const k = smooth(u01(t, W.nope + 18, W.nope + 24));
    const c = standCtl(PF, 360, {t, flinch: k, headYaw: 14 * k});
    const s = sideOf(360);
    return {...c, handL: add(c.pelvis, add(add(mul(s, -0.4), mul(yawDir(360), 0.12)), [0, 0.28, 0])), handR: lerp3(c.handR, add(c.pelvis, add(mul(s, 0.42), [0, 0.95, 0.1])), k)};
  }
  // F: turns back to the land and runs (the fish fly at W.warning + 6)
  if (t < W.warning + 7) return armsUp(standCtl(PF, 360, {t, flinch: 1}), smooth(u01(t, W.warning, W.warning + 5)));
  if (t < W.out) return runCtl(PF, PR, W.warning + 7, W.out + 8, t, 1.05);
  if (t < W.still) return standCtl(PR, 0, {t});
  // I: the race (lost)
  if (t < W.so2) return runCtl([0, 0, -6], [0, 0, 8.5], W.still, W.so2, t, 1.1);
  // J: runs in, skids to a stop at the building, looks up, dashes for the door
  if (t < 590) return runCtl(J_FROM, J_SPOT, W.so2 - 4, 592, t);
  if (t < 612) {
    const c = standCtl(J_SPOT, 20, {t, lookUp: 0.85 * smooth(u01(t, 592, 600)), crouch: 0.3 * (1 - u01(t, 588, 596))});
    return lerpCtl(runCtl(J_FROM, J_SPOT, W.so2 - 4, 592, 590), c, smooth(u01(t, 590, 596)));
  }
  if (t < W.out2) return runCtl(J_SPOT, DOOR, 612, W.out2, t);
  // K-L: on the roof. Arms up on "climb", smug thumbs-up, then hands on hips watching the flood
  if (t < W.in) {
    const c = standCtl(ROOF, 180, {t, thumb: smooth(u01(t, 652, 657)) * (1 - smooth(u01(t, W.high + 6, W.high + 12)))});
    const up = smooth(u01(t, 636, 642)) * (1 - smooth(u01(t, 650, 656)));
    if (t >= W.high + 8) return hips(standCtl(ROOF, 180, {t, lookUp: -0.25}));
    return armsUp(c, up, 0.5);
  }
  // P: reading the geography book on the roof, looks up to camera, thumbs-up
  const look = smooth(u01(t, W.finally - 4, W.finally + 4));
  const c = standCtl(ROOF, 180, {t, lookUp: lerp(-0.45, 0, look), thumb: smooth(u01(t, W.useful, W.useful + 6))});
  const r = readBook(c, 1);
  const up = add(c.pelvis, add(add(mul(sideOf(180), 0.44), mul(yawDir(180), 0.22)), [0, 0.78, 0]));
  return {...r, handR: lerp3(r.handR, up, smooth(u01(t, W.useful - 2, W.useful + 6)))};
};
const keyCtl = (t: number): Ctl => tall(keyCtl0(t));
export const sim = simulate({dim: YOU, frames: N, keyCtl, isKeyed: () => true, hits: [], getups: []});
export const youJ = (f: number): J => sim.at(f);
export const RAGDOLL: [number, number][] = [];
export const actorVisible = (f: number) => {
  const {id} = shotAt(f);
  if (id === 'G' || id === 'H' || is2004(id)) return false;
  if (id === 'J') return youJ(f).pelvis[2] < 29.9;
  if (id === 'I') return f < 566;
  return true;
};

// the fish: on the exposed sea floor (B-C); two in your hands (C-E); they fly when you run (F)
export const FISH: V[] = [[-1.5, 0, -10.5], [2.2, 0, -14], [-0.4, 0, -16.8], [3.4, 0, -9], [-3.2, 0, -13.6], [1.2, 0, -19.5], [-2.4, 0, -21], [4.4, 0, -18]];
export const FISH_GRAB = W.some - 4; // picked up from the sand here
export const FISH_DROP = W.warning + 6;

// ---------------------------------------------------------------- Tilly (2004): a ten-year-old (generic, not a likeness)
export const KID: Dim = {hipW: 0.09, shW: 0.16, spine: 0.43, neck: 0.08, headR: 0.22, uArm: 0.22, fArm: 0.2, thigh: 0.27, shin: 0.26};
const KH = 0.72;
export const T0: V = [0, 0, -3];
const T_END: V = [0.6, 0, 13];
const kidCtl = (t: number): Ctl => {
  const k = (c: Ctl): Ctl => ({...c, pelvis: add(c.pelvis, [0, 0.03, 0])});
  if (t < W.saw) return k(standCtl(T0, 180, {t, h: KH, headYaw: t > W.tilly ? 0 : -10}));
  if (t < W.remember) {
    // points at the sea with the right arm
    const c = standCtl(T0, 180, {t, h: KH, lookUp: 0.05});
    const p = smooth(u01(t, W.saw, W.saw + 6));
    return k({...c, handR: lerp3(c.handR, add(c.pelvis, [-0.6, 0.66, -0.28]), p)});
  }
  if (t < W.and) {
    // N: turned toward the land (the camera); finger up on "remembered", then hands to the mouth to shout
    const yaw = 180;
    const c = standCtl(T0, yaw, {t, h: KH});
    const f = yawDir(yaw);
    const s = sideOf(yaw);
    const up = smooth(u01(t, W.remember + 2, W.remember + 8)) * (1 - smooth(u01(t, W.class - 6, W.class)));
    const shout = smooth(u01(t, W.class - 4, W.class + 2));
    const finger = add(c.pelvis, add(add(mul(s, 0.26), mul(f, 0.1)), [0, 0.74, 0]));
    const mouthR = add(c.pelvis, add(add(mul(s, 0.25), mul(f, 0.26)), [0, 0.56, 0]));
    const mouthL = add(c.pelvis, add(add(mul(s, -0.25), mul(f, 0.26)), [0, 0.56, 0]));
    return k({...c, handR: lerp3(lerp3(c.handR, finger, up), mouthR, shout), handL: lerp3(c.handL, mouthL, shout)});
  }
  if (t < W.and + 6) return k(standCtl(T0, lerp(180, 360, smooth(u01(t, W.and, W.and + 6))), {t, h: KH, crouch: 0.3}));
  return k(runCtl(T0, T_END, W.and + 6, W.geo2 + 4, t, KH));
};
export const tillyJ = (f: number): J => biped(KID, kidCtl(f));
// the beach crowd that leaves (O): staggered starts
export const CROWD: {pos: V; yaw: number; go: number}[] = [
  {pos: [-4.2, 0, 1.2], yaw: 160, go: 910}, {pos: [3.6, 0, 2.4], yaw: 200, go: 916}, {pos: [5.8, 0, -0.8], yaw: 220, go: 922}, {pos: [-6.5, 0, 3.8], yaw: 140, go: 913},
];
export const crowdJ = (i: number, f: number): J => {
  const {pos, yaw, go} = CROWD[i];
  const to: V = [pos[0] * 1.1, 0, pos[2] + 14];
  const c = f < go ? standCtl(pos, f < W.cleared ? yaw : lerp(yaw, 180, 0), {t: f + i * 13, headYaw: f > W.and ? 25 : 0}) : runCtl(pos, to, go, go + 55, f);
  return biped(YOU, tall(c));
};
export const heroActor = (f: number): J | null => {
  const {id} = shotAt(f);
  if (id === 'M' || id === 'M2' || id === 'N' || id === 'O') return tillyJ(f);
  return actorVisible(f) ? youJ(f) : null;
};

// ---------------------------------------------------------------- flashes
export const FLASHES = [{f: W.nope, kind: 'flash' as const}];
export const flashAt = (f: number) => {
  for (const s of FLASHES) {
    const k = f - s.f;
    if (k >= 0 && k <= 3) return {mode: k < 1 ? s.kind : ('normal' as const), k, tint: [0, 0.4, 0.2, 0.08][k]};
  }
  return {mode: 'normal' as const, k: 0, tint: 0};
};
const SHAKES: [number, number, number][] = [[W.nope, 30, 0.7], [W.warning + 6, 10, 0.6], [W.high + 4, 14, 0.65], [W.n25, 12, 0.65], [592, 8, 0.6]];

// ---------------------------------------------------------------- cameras
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({pos: lerp3(a.pos, b.pos, k), target: lerp3(a.target, b.target, k), roll: lerp(a.roll, b.roll, k), fov: lerp(a.fov, b.fov, k)});
// a smoothed copy of a point (camera follow without the run bob)
const follow = (f: number, g: (t: number) => V, n = 6): V => {
  let s: V = [0, 0, 0];
  const st = shotAt(f).start;
  for (let i = 0; i < n; i++) s = add(s, g(Math.max(st, f - i + n / 2)));
  return mul(s, 1 / n);
};
export const camAt = (f: number): Cam & {shake: P2} => {
  const {id, start} = shotAt(f);
  const u = (a: number, b: number) => smooth(u01(f, a, b));
  let c: Cam;
  switch (id) {
    case 'A':
      c = camLerp({pos: [1.9, 0.55, 2.6], target: [-0.4, 1.35, -3], roll: -7, fov: 56}, {pos: [1.7, 0.6, 2.1], target: [-0.4, 1.4, -3], roll: -8, fov: 56}, u(0, W.easy));
      break;
    case 'B':
      c = camLerp({pos: [1.8, 3.4, 4.2], target: [0, 0.2, -10], roll: 3, fov: 58}, {pos: [1.6, 4.4, 5.2], target: [0, 0, -16], roll: 2, fov: 58}, u(start, W.free));
      break;
    case 'C': {
      const p = follow(f, (t) => sim.at(t).pelvis, 8);
      c = {pos: [6.8, 1.15, p[2] + 2.0], target: [p[0], 0.9, p[2] - 0.8], roll: -4, fov: 52};
      break;
    }
    case 'D':
      c = camLerp({pos: add(PF, [0.55, 1.62, 3.0]), target: add(PF, [0.05, 1.5, 0]), roll: 4, fov: 46}, {pos: add(PF, [0.42, 1.62, 2.4]), target: add(PF, [0.05, 1.52, 0]), roll: 4, fov: 46}, u(start, start + 26));
      break;
    case 'E':
      c = {pos: add(PF, [1.0, 0.32, 4.4]), target: add(PF, [-0.2, 3.0, -6]), roll: 7, fov: 62};
      break;
    case 'F': {
      const p = follow(f, (t) => sim.at(t).pelvis, 10);
      c = {pos: [1.6, 2.3, p[2] + 7.5], target: [0.1, 3.6, p[2] - 15], roll: -5, fov: 62};
      break;
    }
    case 'G':
      c = camLerp({pos: [9, 7, 34], target: [-1, 6.0, 0], roll: -6, fov: 56}, {pos: [7, 6.5, 30], target: [-1.5, 6.0, 0], roll: -4, fov: 56}, u(start, W.near));
      break;
    case 'H': {
      const w = waveAt(f);
      c = camLerp({pos: [-2, 1.4, 10], target: [0, 3, -60], roll: -5, fov: 62}, {pos: [-2, 2.4, 12], target: [0, 7, -32], roll: -3, fov: 64}, u(start, W.hour));
      void w;
      break;
    }
    case 'I': {
      const p = follow(f, (t) => sim.at(t).pelvis, 8);
      c = {pos: [7.0, 1.4, p[2] - 1.2], target: [p[0], 1.7, p[2] - 0.5], roll: 5, fov: 60};
      break;
    }
    case 'J':
      c = {pos: [2.8, 0.5, 21.5], target: [0.4, 4.2, 30], roll: -6, fov: 66};
      break;
    case 'K':
      c = camLerp({pos: [5, 2.0, 22], target: [0.5, 4, 30], roll: -4, fov: 60}, {pos: [4.2, 16.6, 25.6], target: [0.5, 15.9, 30.8], roll: -3, fov: 54}, u(start, W.it2));
      break;
    case 'L':
      c = camLerp({pos: [-8, 18, 12], target: [-22, 6, 40], roll: 2, fov: 60}, {pos: [6, 20, 12], target: [0, 10, 33], roll: 3, fov: 60}, u(W.or, W.top + 4));
      break;
    case 'M':
      c = camLerp({pos: [2.4, 5.2, 5.5], target: [0.4, 0, -4], roll: 0, fov: 56}, {pos: [2.0, 4.6, 4.6], target: [0.3, 0.2, -4], roll: 0, fov: 54}, u(start, W.tilly));
      break;
    case 'M2':
      c = camLerp({pos: [0.5, 0.6, 0.4], target: [-0.4, 1.0, -9], roll: -6, fov: 56}, {pos: [0.45, 0.62, -0.2], target: [-0.4, 1.0, -9], roll: -7, fov: 56}, u(start, W.remember));
      break;
    case 'N':
      c = camLerp({pos: add(T0, [0.55, 1.08, -2.4]), target: add(T0, [0, 1.06, 0]), roll: 4, fov: 46}, {pos: add(T0, [0.45, 1.08, -1.95]), target: add(T0, [0, 1.06, 0]), roll: 4, fov: 46}, u(start, W.and));
      break;
    case 'O':
      c = camLerp({pos: [3.6, 3.0, 12], target: [0, 0.8, 2], roll: 3, fov: 58}, {pos: [3.2, 2.8, 15], target: [0.3, 0.8, 6], roll: 3, fov: 58}, u(start, W.geo2));
      break;
    default:
      // P: the roof, close on "you" reading; the flood swirls below
      c = camLerp({pos: add(ROOF, [1.1, 1.35, -3.2]), target: add(ROOF, [0, 1.35, 0]), roll: 3, fov: 50}, {pos: add(ROOF, [0.85, 1.45, -2.6]), target: add(ROOF, [0, 1.4, 0]), roll: 3, fov: 50}, u(start, N));
  }
  let sx = 0;
  let sy = 0;
  for (const [s, a0, d] of SHAKES) {
    const k = f - s;
    if (k >= 0 && k < 10) {
      const amp = a0 * Math.pow(d, k);
      sx += amp * Math.cos(k * 2.3 + s);
      sy += amp * Math.sin(k * 2.9 + 1);
    }
  }
  // the ground rumbles while the wave is close (F, H, I)
  if (id === 'F' || id === 'H' || id === 'I') {
    const a = id === 'I' ? 4 + 6 * u01(f, W.still, 563) : 3;
    sx += Math.sin(f * 7.3) * a;
    sy += Math.cos(f * 5.1) * a;
  }
  return {...c, shake: [sx, sy]};
};
void clamp;

// intentional off-frame heads: J entrance from off-screen, K crane reveal, L opens on the hill before panning to the roof
export const OFF_OK: [number, number][] = [[575, 584], [621, 641], [659, 689]];
