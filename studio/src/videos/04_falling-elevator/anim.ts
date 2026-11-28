// Can jumping save you in a falling elevator? (video 04): choreography only (pure functions of the frame).
// Two worlds: the steel shaft (the car's floor is y = carY, the car's interior spans x ±CAR.w, z ±CAR.d, open at +z)
// and the 1854 exhibition hall (Otis's platform between two guide posts). The car never really moves in the shaft
// shots: the shaft scrolls past it (`scrollAt`), so "you" lives in car coordinates. Word frames from words.py.
import {Cam, Ctl, Dim, J, P2, V, add, biped, clamp, lerp, lerp3, mul, smooth} from '../../lib/rig/core';
import {SQUASH_AFTER, lerpCtl, moveJ, rotJ, simulate, squashJ, standCtl, u01} from '../../lib/rig/motion';

export const N = 1031;
export const W = {
  can: 0, falling: 44, elevator: 54, just: 83, hop: 86, last: 105, second: 111, land: 130, nothing: 145, right: 182,
  nope: 217, fall: 245, ten: 252, sixty: 287, hour: 316, great: 343, jump: 349, off: 362, ten2: 369,
  you2: 397, hit: 407, fifty: 415, better: 454, lie: 488, flat: 499,
  but: 536, hang: 556, cables: 592, any: 616, one: 621, hold: 638, car: 647,
  snap: 680, all: 684, brakes: 706, grab: 712, rails: 726,
  y1854: 761, otis: 816, cut: 825, rope: 866, front: 878, crowd: 892, it: 937, didnt: 946, fall2: 983,
};
export const WORDS: [number, string][] = [
  [0, 'CAN'], [4, 'JUMPING'], [18, 'SAVE'], [30, 'YOU'], [37, 'IN'], [40, 'A'], [44, 'FALLING'], [54, 'ELEVATOR?'],
  [83, 'JUST'], [86, 'HOP'], [98, 'AT'], [102, 'THE'], [105, 'LAST'], [111, 'SECOND,'], [120, 'AND'], [130, 'LAND'], [136, 'LIKE'], [145, 'NOTHING'], [155, 'HAPPENED...'], [182, 'RIGHT?'],
  [217, 'NOPE.'], [245, 'FALL'], [252, '10'], [260, 'FLOORS'], [271, 'AND'], [277, 'YOU'], [280, 'HIT'], [282, 'ABOUT'], [287, '60'], [302, 'MILES'], [309, 'AN'], [316, 'HOUR.'],
  [339, 'A'], [343, 'GREAT'], [349, 'JUMP'], [356, 'TAKES'], [362, 'OFF'], [369, '10.'], [397, 'YOU'], [402, 'STILL'], [407, 'HIT'], [411, 'AT'], [415, '50.'],
  [454, 'BETTER'], [463, 'PLAN:'], [488, 'LIE'], [499, 'FLAT.'],
  [536, 'BUT'], [541, 'ELEVATORS'], [556, 'HANG'], [563, 'ON'], [568, 'SEVERAL'], [581, 'STEEL'], [592, 'CABLES,'], [607, 'AND'], [616, 'ANY'], [621, 'ONE'], [632, 'CAN'], [638, 'HOLD'], [643, 'THE'], [647, 'CAR.'],
  [680, 'SNAP'], [682, 'THEM'], [684, 'ALL,'], [692, 'AND'], [702, 'THE'], [706, 'BRAKES'], [712, 'GRAB'], [721, 'THE'], [726, 'RAILS.'],
  [757, 'IN'], [761, '1854,'], [804, 'ELISHA'], [816, 'OTIS'], [825, 'CUT'], [831, 'HIS'], [838, 'OWN'], [848, "ELEVATOR'S"], [866, 'ROPE'], [872, 'IN'], [878, 'FRONT'], [886, 'OF'], [889, 'A'], [892, 'CROWD.'],
  [937, 'IT'], [941, 'JUST'], [946, "DIDN'T..."], [983, 'FALL.'],
];

// ---------------------------------------------------------------- shots
export type ShotId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J' | 'K' | 'L' | 'M' | 'N' | 'O' | 'P';
export const SHOTS: [number, ShotId][] = [
  [0, 'A'], [W.just, 'B'], [W.nothing, 'C'], [W.right, 'D'], [W.nope - 4, 'E'], [W.fall, 'F'], [339, 'G'], [W.you2, 'H'],
  [W.better, 'I'], [W.but, 'J'], [W.any - 2, 'K'], [W.snap, 'L'], [757, 'M'], [W.cut - 3, 'N'], [W.front, 'O'], [W.it, 'P'],
];
export const shotAt = (f: number) => {
  let r = SHOTS[0];
  for (const s of SHOTS) if (f >= s[0]) r = s;
  return {id: r[1], start: r[0]};
};
export const hallShot = (id: ShotId) => id >= 'M';
// caption height: lower third, raised where a face sits there
export const capY = (f: number) => (shotAt(f).id === 'J' && f > 560 ? 420 : shotAt(f).id === 'K' ? 1080 : shotAt(f).id === 'H' ? 1100 : 1500);

// ---------------------------------------------------------------- the car and the shaft
export const CAR = {w: 1.2, d: 1.2, h: 2.4};
// how far the car has fallen, as the shaft's upward scroll (units); 0 = hanging
const G = 0.022; // cartoon gravity, units per frame^2
export const scrollAt = (f: number): number => {
  const {id} = shotAt(f);
  if (id === 'A') return f < W.falling ? 0 : 0.5 * G * (f - W.falling) ** 2;
  if (id === 'B' || id === 'C' || id === 'D') return f < W.land ? 6 + 0.9 * (f - W.just) : 0; // the imagined ride, then the imagined stop
  if (id === 'F') {
    const t = f - W.fall;
    return 0.38 * t + 0.0028 * t * t; // 0.38 -> 0.9 units per frame
  }
  if (id === 'G' || id === 'H') return f < W.hit ? 0.9 * (f - 339) : 0.9 * (W.hit - 339);
  if (id === 'L') {
    if (f < W.all) return 0;
    const t = Math.min(f, W.grab) - W.all;
    return 0.5 * G * t * t; // drops until the brakes grab (no motion after)
  }
  return 0;
};
export const speedAt = (f: number) => scrollAt(f + 0.5) - scrollAt(f - 0.5);
// the car's own world height (only the crash shot E: it falls into frame onto the pit buffers)
export const carY = (f: number) => {
  const {id} = shotAt(f);
  if (id === 'E' && f < W.nope) return 3.2 * ((W.nope - f) / 4) ** 2 * 1.4;
  return 0;
};
// car squash on the crash (E), on the brake stop (L)
export const carSquash = (f: number) => {
  const k = f - W.nope;
  if (shotAt(f).id === 'E' && k >= 0 && k < 6) return [0.86, 0.9, 0.96, 1.03, 1.01, 1][k];
  return 1;
};
// cables: 4 at x = -0.45, -0.15, 0.15, 0.45. snap frame per cable (Infinity = intact) for the current shot
export const CABLE_X = [-0.45, -0.15, 0.15, 0.45];
export const cableSnap = (f: number): number[] => {
  const {id} = shotAt(f);
  if (id === 'A') return [W.falling, W.falling, W.falling + 1, W.falling];
  if (id === 'J') return [Infinity, Infinity, Infinity, Infinity];
  if (id === 'K') return [W.any, W.one + 4, Infinity, W.hold];
  if (id === 'L') return [-99, -99, W.all, -99];
  return [-99, -99, -99, -99]; // the falling shots: no cables at all
};
// the car dips each time a cable goes in K, and bounces back on the springy last one
export const carDip = (f: number) => {
  if (shotAt(f).id !== 'K') return 0;
  let y = 0;
  for (const s of cableSnap(f)) {
    const k = f - s;
    if (s !== Infinity && k >= 0) y += -0.09 * Math.exp(-k / 7) * Math.cos(k * 0.55) - 0.03;
  }
  return y;
};
// brake shoes: 0 open .. 1 clamped on the rails
export const brakeAt = (f: number) => (shotAt(f).id === 'L' ? smooth(u01(f, W.grab - 3, W.grab)) : 0);

// ---------------------------------------------------------------- "you" (car coordinates: floor y 0, facing +z, the open side)
export const YOU: Dim = {hipW: 0.12, shW: 0.22, spine: 0.6, neck: 0.12, headR: 0.25, uArm: 0.3, fArm: 0.28, thigh: 0.38, shin: 0.36};
export const SPOT: V = [0.0, 0, 0.2];
const LIE_AT: V = [0.05, 0, 0.8]; // stands near the open side so the backward fall fits the car

// hands thrown up in fright (and floating a little: the car falls as fast as he does)
const scared = (t: number, k = 1, float = 0): Ctl => {
  const c = standCtl(add(SPOT, [0, float * (0.06 + 0.03 * Math.sin(t * 0.3)), 0]), 0, {t, flinch: 1});
  return {
    ...c,
    handR: lerp3(c.handR, add(c.pelvis, [0.42, 0.95, 0.12]), k),
    handL: lerp3(c.handL, add(c.pelvis, [-0.42, 0.95, 0.12]), k),
    headPitch: 6,
  };
};
// a hop: pelvis lift (the feet come with it), legs tucked a little in the air
const hop = (pos: V, lift: number, t: number, o: {thumb?: number; crouch?: number} = {}) =>
  standCtl(add(pos, [0, lift, 0]), 0, {t, crouch: (o.crouch ?? 0) + (lift > 0.02 ? 0.25 : 0), thumb: o.thumb});
const B_UP = (t: number) => {
  // B: crouch 100-111, up 111-120 (0.5), hovers (falling with the car) until the stop at 130, down by 137
  if (t < 111) return 0;
  if (t < 120) return 0.42 * Math.sin((Math.PI / 2) * u01(t, 111, 120));
  if (t < W.land) return 0.42 + 0.02 * Math.sin(t);
  return 0.44 * (1 - u01(t, W.land, 137) ** 2);
};
const G_UP = (t: number) => (t < W.jump ? 0 : 0.42 * Math.sin((Math.PI / 2) * u01(t, W.jump, W.ten2)) + 0.03 * Math.sin(t * 0.25) * u01(t, W.ten2, W.ten2 + 10));

// standing legs nearly straight (standCtl's pelvis sits low for this rig: a seated look from above)
const tall = (c: Ctl): Ctl => ({...c, pelvis: add(c.pelvis, [0, 0.07, 0])});
const keyCtl = (t: number): Ctl => tall(keyCtl0(t));
const keyCtl0 = (t: number): Ctl => {
  if (t < W.falling) return standCtl(SPOT, 0, {t, lookUp: t > 28 ? 0.5 : 0, headYaw: t > 28 ? 10 : 0});
  if (t < W.just) return scared(t, smooth(u01(t, W.falling, W.falling + 5)), 1);
  if (t < W.right + 35) {
    if (t < 100) return lerpCtl(scared(t, 1, 1), standCtl(SPOT, 0, {t}), smooth(u01(t, W.just, W.just + 8)));
    const crouch = t < 111 ? 0.6 * smooth(u01(t, 100, 108)) : t >= 137 && t < 146 ? 0.45 * (1 - u01(t, 137, 146)) : 0;
    const c = hop(SPOT, B_UP(t), t, {crouch});
    const th = smooth(u01(t, 150, 157));
    return {...c, handR: lerp3(c.handR, add(c.pelvis, [0.52, 0.5, 0.12]), th)};
  }
  if (t < W.fall) return scared(t, 1, 1); // E, before the crash (ragdoll after)
  if (t < 339) return scared(t, 1, 1);
  if (t < W.better) {
    // G: a great jump (anticipation crouch 343-349), still in the air when the car hits at 407
    const crouch = t < W.jump ? 0.7 * smooth(u01(t, W.great, W.jump)) : 0;
    const c = hop(SPOT, G_UP(t), t, {crouch});
    const up = smooth(u01(t, W.jump, W.jump + 6));
    return {...c, handR: lerp3(c.handR, add(c.pelvis, [0.5, 1.1, 0.1]), up), handL: lerp3(c.handL, add(c.pelvis, [-0.5, 1.1, 0.1]), up)};
  }
  if (t < W.but) return standCtl(LIE_AT, 0, {t, daze: 1});
  if (t < W.all) return standCtl(SPOT, 0, {t, lookUp: t > W.any - 2 ? 0.6 : 0});
  if (t < 757) return scared(t, smooth(u01(t, W.all, W.all + 5)), t < W.grab ? 1 : 0);
  return standCtl(SPOT, 0, {t});
};

// rotated bodies: the timber fall onto his back (I), and lying flat under Otis's platform (P)
const starfish = (t: number, pos: V, k: number): J => {
  const c = standCtl(pos, 0, {t});
  return biped(YOU, {
    ...c,
    handR: lerp3(c.handR, add(c.pelvis, [0.62, 0.55, 0]), k), handL: lerp3(c.handL, add(c.pelvis, [-0.62, 0.55, 0]), k),
    footR: lerp3(c.footR, add(pos, [0.26, 0.09, 0.02]), k), footL: lerp3(c.footL, add(pos, [-0.26, 0.09, 0.02]), k), headPitch: 0,
  });
};
// fall backward about the ankles (head toward -z, face up), 488 -> 497, then a little squash
const lieJ = (t: number, pos: V, a: number): J => {
  const j = starfish(t, pos, smooth(Math.min(1, a * 1.6)));
  const piv: V = add(pos, [0, 0.09, 0]);
  return moveJ(rotJ(j, piv, [1, 0, 0], -90 * a + 0.0001), [0, 0.13 * a, 0]);
};
export const HALL_LIE: V = [0.85, 0, 1.25];
const keyJ = (t: number): J | null => {
  if (t >= W.lie && t < W.but) {
    const u = u01(t, W.lie, W.lie + 9);
    const a = Math.min(1, u * u * 1.0); // accelerating like a falling plank
    let j = lieJ(t, LIE_AT, a);
    const k = Math.floor(t) - (W.lie + 9);
    if (k >= 0 && k < 6) j = squashJ(moveJ(j, [0, 0, 0]), lerp(1, SQUASH_AFTER[k], 0.5));
    return j;
  }
  if (t >= 757) return moveJ(rotJ(lieJ(t, [0, 0, 0], 1), [0, 0, 0], [0, 1, 0], 90), HALL_LIE);
  // brake stop: squash on the hard grab
  if (t >= W.grab && t < W.grab + 6) return squashJ(biped(YOU, keyCtl(t)), SQUASH_AFTER[Math.floor(t) - W.grab]);
  return null;
};

export const sim = simulate({
  dim: YOU, frames: N, keyCtl, keyJ,
  isKeyed: (t) => !((t >= W.nope && t < W.fall) || (t >= W.hit && t < W.better)),
  hits: [
    {f: W.nope, vel: [-1, -7, -0.5], axis: [0.7071, 0, 0.7071], spin: -6},
    {f: W.hit, vel: [-1, -7, -1.2], axis: [0.7071, 0, 0.7071], spin: -6},
  ],
  getups: [],
  resets: [W.fall, W.better],
});
// "you" in the world: car coordinates lifted by the car's own height (shot E)
export const youJ = (f: number): J => {
  const j = sim.at(f);
  const y = carY(f);
  return y ? moveJ(j, [0, y, 0]) : j;
};
export const RAGDOLL: [number, number][] = [[W.nope, W.fall], [W.hit, W.better], [W.lie, W.but], [757, N]];
export const actorVisible = (f: number) => {
  const id = shotAt(f).id;
  if ((id === 'J' && f > 596) || (id === 'E' && f < W.nope)) return false;
  if (hallShot(id)) return id === 'P' && f >= 958;
  return true;
};

// ---------------------------------------------------------------- 1854: Otis on his platform, the crowd
export const PLAT_Y = 2.45;
export const platY = (f: number) => {
  if (f < W.cut + 4) return PLAT_Y;
  const t = f - (W.cut + 4);
  if (t < 6) return PLAT_Y - 0.5 * 0.03 * t * t * 0.83; // drops ~0.15, the pawls catch the teeth
  const k = t - 6;
  return PLAT_Y - 0.15 + 0.03 * Math.exp(-k / 3) * Math.sin(k * 1.4);
};
export const ropeCut = W.cut + 4;
const OTIS: Dim = {...YOU, spine: 0.62};
export const otisJ = (f: number): J => {
  const pos: V = [0, platY(f), -0.1];
  const t = f;
  const wob = f >= ropeCut && f < ropeCut + 16 ? Math.sin((f - ropeCut) * 0.9) * Math.exp(-(f - ropeCut) / 6) : 0;
  const c = tall(standCtl(pos, 0, {t, thumb: smooth(u01(f, W.didnt, W.didnt + 6)), headYaw: 8, flinch: Math.abs(wob)}));
  // left hand on the hip; arms out for balance just after the cut
  const bal = f >= ropeCut && f < ropeCut + 18 ? Math.exp(-(f - ropeCut) / 8) : 0;
  const handL = lerp3(add(c.pelvis, [-0.3, 0.12, 0.08]), add(c.pelvis, [-0.6, 0.55, 0.1]), bal);
  const handR = c.handR && bal ? lerp3(c.handR, add(c.pelvis, [0.6, 0.55, 0.1]), bal) : c.handR;
  let j = biped(OTIS, {...c, handL, handR, lean: [0.08 * wob, 1, 0]});
  const k = f - (ropeCut + 6);
  if (k >= 0 && k < 6) j = squashJ(j, SQUASH_AFTER[k]);
  return j;
};
export const CROWD: {pos: V; yaw: number}[] = [{pos: [-2.3, 0, 2.0], yaw: 160}, {pos: [2.6, 0, 2.0], yaw: 205}, {pos: [-0.5, 0, 3.4], yaw: 175}];
export const crowdJ = (i: number, f: number): J => {
  const {pos, yaw} = CROWD[i];
  const gasp = smooth(u01(f, ropeCut, ropeCut + 4)) * (1 - smooth(u01(f, ropeCut + 40, ropeCut + 60)));
  const c = tall(standCtl(pos, yaw, {t: f + i * 17, lookUp: 0.65}));
  const hands = (s: number): V => add(c.pelvis, [0.25 * s, 0.85, 0]);
  return biped(YOU, {...c, handR: lerp3(c.handR, hands(1), gasp * (i === 1 ? 1 : 0.6)), handL: lerp3(c.handL, hands(-1), gasp), lean: [0, 1, -0.12 * gasp]});
};

// ---------------------------------------------------------------- flashes
export const FLASHES = [{f: W.nope, kind: 'xray' as const}, {f: W.hit, kind: 'xray' as const}];
export const flashAt = (f: number) => {
  for (const s of FLASHES) {
    const k = f - s.f;
    if (k >= 0 && k <= 3) return {mode: k < 2 ? s.kind : ('normal' as const), k, tint: [0, 0, 0.35, 0.15][k]};
  }
  return {mode: 'normal' as const, k: 0, tint: 0};
};
const SHAKES: [number, number, number][] = [[W.nope, 34, 0.7], [W.hit, 32, 0.7], [W.grab, 26, 0.68], [W.land, 8, 0.6], [ropeCut + 6, 12, 0.6], [W.falling, 10, 0.65]];

// ---------------------------------------------------------------- cameras
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({pos: lerp3(a.pos, b.pos, k), target: lerp3(a.target, b.target, k), roll: lerp(a.roll, b.roll, k), fov: lerp(a.fov, b.fov, k)});
export const camAt = (f: number): Cam & {shake: P2} => {
  const {id, start} = shotAt(f);
  const u = (a: number, b: number) => smooth(u01(f, a, b));
  let c: Cam;
  switch (id) {
    case 'A': {
      // low dutch outside the car, looking up at it on its cables; after the snap the car drops a little in frame
      const lag = Math.min(1.2, scrollAt(f) * 0.12);
      c = camLerp({pos: [0.8, 0.5, 8.0], target: [0, 2.3, 0], roll: -6, fov: 60}, {pos: [0.6, 0.6, 6.8], target: [0, 1.6, 0], roll: -9, fov: 58}, u(0, W.falling));
      c = {...c, pos: add(c.pos, [0, lag, 0]), target: add(c.target, [0, lag * 0.6, 0])};
      break;
    }
    case 'B':
      c = camLerp({pos: [0.75, 0.95, 3.8], target: [0.05, 1.0, 0], roll: 3, fov: 54}, {pos: [0.55, 0.95, 3.4], target: [0.05, 1.1, 0], roll: 2, fov: 54}, u(start, W.nothing));
      break;
    case 'C':
      c = {pos: [-0.75, 0.35, 2.5], target: [0.1, 1.25, 0], roll: 8, fov: 60};
      break;
    case 'D':
      c = camLerp({pos: [0.55, 1.62, 3.0], target: [0.15, 1.5, 0], roll: 4, fov: 46}, {pos: [0.42, 1.6, 2.35], target: [0.15, 1.52, 0], roll: 4, fov: 46}, u(start, start + 30));
      break;
    case 'E': {
      // the pit: the car crashes onto the buffers, worm's-eye from the pit floor
      c = {pos: [-0.7, 1.1, 6.9], target: [0, 0.55, 0], roll: -9, fov: 58};
      break;
    }
    case 'F':
      c = camLerp({pos: [0.9, 2.0, 7.2], target: [0.1, 1.6, 0], roll: -6, fov: 58}, {pos: [0.6, 2.2, 6.6], target: [0.1, 1.6, 0], roll: -3, fov: 56}, u(start, 339));
      break;
    case 'G':
      c = camLerp({pos: [-0.85, 0.95, 3.3], target: [0.1, 1.15, 0], roll: -4, fov: 56}, {pos: [-0.7, 1.0, 3.1], target: [0.1, 1.45, 0], roll: -5, fov: 56}, u(start, W.ten2));
      break;
    case 'H':
      c = {pos: [0.15, 0.4, 2.9], target: [-0.05, 0.9, 0], roll: 10, fov: 62};
      break;
    case 'I':
      c = camLerp({pos: [0.05, 4.0, 4.6], target: [0.05, 0.85, 0.3], roll: 0, fov: 46}, {pos: [0.05, 6.8, 0.22], target: [0.05, 0, -0.05], roll: 0, fov: 42}, u(W.lie - 14, W.lie + 6));
      break;
    case 'J':
      // the car hanging on its cables, crane up along them
      c = camLerp({pos: [0.9, 0.2, 6.6], target: [0, 1.3, 0], roll: -4, fov: 58}, {pos: [0.9, 3.6, 5.4], target: [0, 5.0, 0], roll: -2, fov: 58}, u(W.hang, W.any - 4));
      break;
    case 'K':
      c = {pos: [2.0, 1.9, 5.6], target: [0, 3.6, 0], roll: 6, fov: 60};
      break;
    case 'L':
      // low front-right by the right rail: brake shoe, rail, and him inside
      c = {pos: [0.95, 0.9, 4.0], target: [0.55, 1.25, 0], roll: -6, fov: 58};
      break;
    case 'M':
      c = camLerp({pos: [3.6, 0.7, 8.2], target: [0, 3.3, 0], roll: -6, fov: 58}, {pos: [3.0, 0.9, 7.4], target: [0, 3.5, 0], roll: -5, fov: 58}, u(start, W.cut));
      break;
    case 'N':
      c = {pos: [1.7, 3.6, 3.5], target: [0, 3.55, 0], roll: 5, fov: 56};
      break;
    case 'O':
      c = {pos: [0.15, 1.5, 5.4], target: [0, 3.1, 0], roll: -4, fov: 58};
      break;
    default: {
      // P: push in on Otis, then tilt down to "you" lying flat under the platform
      const a = camLerp({pos: [0.75, 3.7, 3.6], target: [0, 3.95, 0], roll: 3, fov: 48}, {pos: [0.55, 3.85, 2.9], target: [0, 3.95, 0], roll: 3, fov: 48}, u(start, 958));
      const b: Cam = {pos: [0.3, 2.5, 4.9], target: [0.05, 0.35, 1.2], roll: 2, fov: 50};
      c = camLerp(a, b, u(958, 976));
    }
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
  // a fast-falling car rattles
  const sp = Math.abs(speedAt(f));
  if (sp > 0.2 && !hallShot(id)) {
    sx += Math.sin(f * 7.3) * sp * 4;
    sy += Math.cos(f * 5.1) * sp * 4;
  }
  return {...c, shake: [sx, sy]};
};
void clamp;
