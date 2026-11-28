// What happens if you drink too much water? (video 10): choreography (pure functions of frame, node-safe for qc.ts).
import {Cam, Dim, P2, V, add, clamp, lerp, lerp3, smooth} from '../../lib/rig/core';
import {simulate, standCtl, runCtl, kneelCtl, lerpCtl, u01} from '../../lib/rig/motion';

export const N = 1095; // 36.5 s at 30 fps (VO = 1065 frames + 1 s button hold)

export const W = {
  start: 0,
  water: 55,
  chug: 121,
  healthy: 174,
  right: 199,
  wrong: 257,
  one: 333,
  liter: 345,
  three: 389,
  floods: 451,
  blood: 471,
  sodium: 508,
  now: 545,
  swell: 631,
  balloons: 652,
  brain: 711,
  skull: 812,
  even: 846,
  toxic: 891,
  outrun: 918,
  kidneys: 935,
  next: 970,
  maybe: 1003,
  thirsty: 1041,
};

export const WORDS: [number, string][] = [
  [0, 'WHAT'], [5, 'HAPPENS'], [14, 'IF'], [21, 'YOU'], [26, 'DRINK'], [32, 'TOO'], [43, 'MUCH'], [55, 'WATER?'],
  [81, "IT'S"], [89, 'JUST'], [94, 'WATER,'], [114, 'SO'], [121, 'CHUGGING'], [135, 'A'], [138, 'WHOLE'], [145, 'GALLON'],
  [155, 'IS'], [163, 'SUPER'], [174, 'HEALTHY...'], [199, 'RIGHT?'],
  [257, 'WRONG.'],
  [289, 'YOUR'], [293, 'KIDNEYS'], [302, 'CAN'], [308, 'ONLY'], [318, 'CLEAR'], [326, 'ABOUT'], [333, 'ONE'], [345, 'LITER'], [352, 'AN'], [360, 'HOUR.'],
  [386, 'DRINK'], [389, 'THREE'], [400, 'LITERS'], [410, 'FAST,'], [421, 'AND'], [432, 'THE'], [435, 'EXTRA'], [443, 'WATER'], [451, 'FLOODS'], [464, 'YOUR'], [471, 'BLOOD'], [481, 'AND'], [488, 'DILUTES'], [503, 'YOUR'], [508, 'SODIUM.'],
  [545, 'NOW'], [551, 'WATER'], [561, 'RUSHES'], [572, 'STRAIGHT'], [589, 'INTO'], [596, 'YOUR'], [602, 'CELLS,'], [619, 'MAKING'], [625, 'THEM'], [631, 'SWELL'], [644, 'LIKE'], [652, 'BALLOONS,'],
  [686, 'INCLUDING'], [703, 'YOUR'], [711, 'BRAIN...'], [735, 'WHICH'], [741, 'IS'], [749, 'TRAPPED'], [762, 'INSIDE'], [773, 'A'], [781, 'VERY'], [796, 'HARD'], [812, 'SKULL.'],
  [846, 'EVEN'], [856, 'PLAIN'], [870, 'WATER'], [882, 'TURNS'], [891, 'TOXIC'], [907, 'IF'], [914, 'YOU'], [918, 'OUTRUN'], [930, 'YOUR'], [935, 'KIDNEYS.'],
  [970, 'NEXT'], [979, 'TIME...'], [1003, 'MAYBE'], [1009, 'JUST'], [1019, 'WAIT'], [1028, 'TILL'], [1033, "YOU'RE"], [1041, 'THIRSTY.'],
];

export type ShotId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
export const SHOTS: [number, ShotId][] = [
  [0, 'A'],
  [W.wrong, 'B'],
  [386, 'C'],
  [W.now, 'D'],
  [686, 'E'],
  [W.even, 'F'],
  [W.next, 'G'],
];
export const shotAt = (f: number) => {
  let r = SHOTS[0];
  for (const s of SHOTS) if (f >= s[0]) r = s;
  return {id: r[1], start: r[0]};
};

export const YOU: Dim = {hipW: 0.12, shW: 0.22, spine: 0.6, neck: 0.12, headR: 0.25, uArm: 0.3, fArm: 0.28, thigh: 0.38, shin: 0.36};
export const SPOT: V = [0, 0, 0];
const RUN_IN_FROM: V = [-3.2, 0, 0.2];
const SPRINT_A: V = [-3.2, 0, 0.4];
const SPRINT_B: V = [2.6, 0, 0.4];

// Balloon-swell intensity (0..1) used in Shot C late and Shot D only (clean torso in Shot E x-ray)
export const swellAt = (f: number): number => {
  if (f < W.blood || f >= 686) return 0;
  if (f < W.now) return smooth(u01(f, W.blood, W.now)) * 0.32;
  return 0.32 + smooth(u01(f, W.now + 10, W.balloons + 12)) * 0.68;
};

const keyCtl = (t: number) => {
  if (t < 48) return runCtl(RUN_IN_FROM, SPOT, 0, 48, t);
  if (t < 60) return lerpCtl(runCtl(RUN_IN_FROM, SPOT, 0, 48, 48), standCtl(SPOT, 8, {t}), smooth(u01(t, 48, 60)));
  if (t < W.chug) return standCtl(SPOT, 8, {t, crouch: 0.04 * Math.sin(t * 0.15)});
  if (t < W.healthy) {
    const k = smooth(u01(t, W.chug, W.chug + 10)) * (1 - smooth(u01(t, W.healthy - 10, W.healthy)));
    return standCtl(SPOT, 10, {t, lookUp: k * 0.9, crouch: -0.04 * k});
  }
  if (t < W.wrong) {
    return standCtl(SPOT, 10, {t, thumb: smooth(u01(t, W.healthy, W.healthy + 12))});
  }
  if (t < 386) return standCtl([-0.3, 0, 0.2], 14, {t, daze: 1 - smooth(u01(t, 330, 355))});
  if (t < W.now) {
    const fl = smooth(u01(t, W.three, W.three + 12));
    return standCtl(SPOT, -8, {t, crouch: 0.14 * fl, flinch: fl, lookUp: 0.5});
  }
  if (t < 686) {
    const k = smooth(u01(t, W.swell - 12, W.balloons + 10));
    const bob = 0.05 * Math.sin(t * 0.28) * k;
    return standCtl([0, 0.12 * k + bob, 0], 6, {t, crouch: -0.06 * k, flinch: 0.5 * k});
  }
  if (t < W.even) {
    const fl = smooth(u01(t, W.brain, W.skull));
    return standCtl(SPOT, 4, {t, flinch: 0.8 * fl, crouch: 0.06 * fl});
  }
  if (t < W.next) {
    return runCtl(SPRINT_A, SPRINT_B, W.even, W.outrun + 8, Math.min(t, W.outrun));
  }
  const back = smooth(u01(t, W.thirsty, W.thirsty + 24)) * 0.16;
  return kneelCtl([-back, 0, 0.1], 18);
};

export const sim = simulate({
  dim: YOU,
  frames: N,
  keyCtl,
  isKeyed: (t) => t < W.wrong || (t >= 325 && t < W.outrun) || t >= W.next,
  hits: [
    {f: W.wrong, vel: [-1.4, 5.2, 0.5], axis: [0.8, 0.3, 0.4], spin: 6},
    {f: W.outrun, vel: [3.2, 4.4, 0.2], axis: [0.3, 0.2, -1], spin: 9},
  ],
  getups: [
    {from: 305, to: 325, at: [-0.3, 0, 0.2], yaw: 14},
  ],
  resets: [386, W.next],
});

export const youJ = sim.at;
export const RAGDOLL: [number, number][] = [[W.wrong, 325], [W.outrun, W.next]];
export const actorVisible = (f: number) => f >= 0;
export const heroActor = (f: number) => (actorVisible(f) ? youJ(f) : null);
export const OFF_OK: [number, number][] = [[0, 26]];
export const capY = (f: number) => {
  if (f >= 925 && f < W.next) return 420; // keep clear of tumbling face in Shot F
  if (shotAt(f).id === 'G') return 1680; // cleanly below shoes & tiny cup
  return 1500;
};

export const FLASHES = [
  {f: W.wrong, kind: 'flash' as const},
  {f: W.blood, kind: 'xray' as const},
  {f: W.skull, kind: 'xray' as const},
];

export const flashAt = (f: number) => {
  for (const s of FLASHES) {
    const k = f - s.f;
    if (k >= 0 && k <= 3) return {mode: k < 2 ? s.kind : ('normal' as const), k, tint: [0, 0, 0.35, 0.15][k]};
  }
  return {mode: 'normal' as const, k: 0, tint: 0};
};

const camLerp = (a: Cam, b: Cam, k: number): Cam => ({
  pos: lerp3(a.pos, b.pos, k),
  target: lerp3(a.target, b.target, k),
  roll: lerp(a.roll, b.roll, k),
  fov: lerp(a.fov, b.fov, k),
});

export const camAt = (f: number): Cam & {shake: P2} => {
  const j = youJ(f);
  const sh = shotAt(f).id;
  let c: Cam;
  if (sh === 'A') {
    const open: Cam = {pos: [1.35, 0.62, 4.4], target: [0.32, 0.96, -0.25], roll: -6, fov: 54};
    const close: Cam = {pos: [0.55, 1.56, 2.75], target: [0.05, 1.48, 0], roll: 4, fov: 46};
    c = camLerp(open, close, smooth(u01(f, 76, 128)));
  } else if (sh === 'B') {
    const aim = lerp3(j.pelvis, [0.1, 1.2, -0.1], smooth(u01(f, 305, 335)));
    c = {pos: [-2.0, 0.55, 4.0], target: [aim[0] + 0.3, Math.max(0.9, aim[1]), aim[2]], roll: 6, fov: 56};
  } else if (sh === 'C') {
    c = {pos: [2.1, 2.2, 3.6], target: [0, 1.05, 0], roll: -6, fov: 50};
  } else if (sh === 'D') {
    const k = smooth(u01(f, W.now, W.balloons));
    c = camLerp(
      {pos: [-1.4, 0.65, 3.5], target: [0, 1.08, 0], roll: 5, fov: 54},
      {pos: [-1.15, 0.52, 3.3], target: [0, 1.18, 0], roll: 7, fov: 56},
      k,
    );
  } else if (sh === 'E') {
    const k = smooth(u01(f, 686, W.skull));
    c = camLerp(
      {pos: [0.45, 1.56, 2.85], target: [0, 1.52, 0], roll: -3, fov: 46},
      {pos: [0.22, 1.58, 2.6], target: [0, 1.58, 0], roll: -4, fov: 44},
      k,
    );
  } else if (sh === 'F') {
    const x = clamp(j.pelvis[0], -3.0, 4.5);
    c = {pos: [x + 0.5, 1.05, 5.2], target: [x + 0.2, 0.95, 0.3], roll: -3, fov: 48};
  } else {
    c = {pos: [0.95, 0.88, 2.8], target: [0.15, 0.72, 0.1], roll: 3, fov: 48};
  }

  let sx = 0;
  let sy = 0;
  for (const s of FLASHES) {
    const k = f - s.f;
    if (k >= 0 && k < 10) {
      const amp = 32 * Math.pow(0.7, k);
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
