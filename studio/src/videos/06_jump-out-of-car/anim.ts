// What happens if you jump out of a moving car like in GTA? (video 06): choreography only (pure functions of the frame).
// Two worlds: GAME (a neon Vice City sunset chase, the game's rules: roll, stand up, walk away) and REAL (daylight
// asphalt and a tower: the same jump with real physics). Word frames from words.py (take 1).
import {Cam, Ctl, Dim, J, P2, V, add, biped, clamp, lerp, lerp3, mul, norm, smooth, yawDir} from '../../lib/rig/core';
import {lerpCtl, moveJ, rotJ, simulate, standCtl, u01} from '../../lib/rig/motion';

export const N = 950;
export const W = {
  gta: 0, six: 9, is: 20, out: 26, and: 45, every: 48, chase: 61, ends: 70, same: 84, way: 92,
  jump: 112, car: 125, roll: 140, stand: 160, up: 165, walk: 178, away: 182,
  so: 203, real: 232, life: 238, right: 254, wrong: 293,
  jump2: 320, at: 331, n30: 337, hour: 358, and2: 364, hit: 374, road: 383,
  energy: 398, falling: 413, off: 421, three: 431, building: 451,
  n60: 486, n12: 512, stories: 523, and3: 552, land: 566,
  skid: 595, asphalt: 622, basically: 654, cheese: 670, grater: 680,
  ingame: 708, up2: 743, inreal: 762, road2: 796, wins: 806,
  use: 817, door: 852, after: 876, stops: 895,
};
export const WORDS: [number, string][] = [
  [0, 'GTA'], [9, '6'], [20, 'IS'], [26, 'OUT,'], [45, 'AND'], [48, 'EVERY'], [61, 'CHASE'], [70, 'ENDS'], [78, 'THE'], [84, 'SAME'], [92, 'WAY.'],
  [112, 'JUMP'], [115, 'OUT'], [120, 'OF'], [122, 'THE'], [125, 'CAR,'], [140, 'ROLL,'], [160, 'STAND'], [165, 'UP,'], [178, 'WALK'], [182, 'AWAY.'],
  [203, 'SO'], [208, 'YOU'], [217, 'COULD'], [220, 'DO'], [224, 'THAT'], [228, 'IN'], [232, 'REAL'], [238, 'LIFE,'], [254, 'RIGHT?'],
  [293, 'WRONG.'], [320, 'JUMP'], [326, 'OUT'], [331, 'AT'], [337, '30'], [345, 'MILES'], [351, 'AN'], [358, 'HOUR'], [364, 'AND'], [371, 'YOU'], [374, 'HIT'], [379, 'THE'], [383, 'ROAD'],
  [389, 'WITH'], [394, 'THE'], [398, 'ENERGY'], [407, 'OF'], [413, 'FALLING'], [421, 'OFF'], [427, 'A'], [431, 'THREE-STORY'], [451, 'BUILDING.'],
  [482, 'AT'], [486, '60?'], [512, '12'], [523, 'STORIES.'], [552, 'AND'], [557, 'YOU'], [560, "DON'T"], [566, 'LAND.'],
  [590, 'YOU'], [595, 'SKID'], [611, 'ON'], [622, 'ASPHALT,'], [654, 'BASICALLY'], [663, 'A'], [670, 'CHEESE'], [680, 'GRATER.'],
  [708, 'IN'], [714, 'THE'], [718, 'GAME,'], [731, 'YOU'], [738, 'GET'], [743, 'UP.'], [762, 'IN'], [766, 'REAL'], [773, 'LIFE,'], [792, 'THE'], [796, 'ROAD'], [806, 'WINS.'],
  [817, 'USE'], [847, 'THE'], [852, 'DOOR,'], [876, 'AFTER'], [886, 'THE'], [890, 'CAR'], [895, 'STOPS.'],
];

// ---------------------------------------------------------------- shots
export type ShotId = 'A' | 'B1' | 'B2' | 'C1' | 'C2' | 'C3' | 'C4' | 'D1' | 'D2' | 'E' | 'F' | 'G1' | 'G2' | 'H' | 'I' | 'I3' | 'J' | 'K' | 'S1' | 'S2' | 'S3' | 'S4' | 'M1' | 'M2' | 'N1' | 'N2' | 'O1' | 'O2' | 'O3';
export const SHOTS: [number, ShotId][] = [
  [0, 'A'], [W.and, 'B1'], [85, 'B2'], [W.jump, 'C1'], [128, 'C2'], [W.stand, 'C3'], [W.walk, 'C4'],
  [W.so, 'D1'], [W.right, 'D2'], [W.wrong, 'E'], [W.jump2, 'F'], [W.and2, 'G1'], [W.hit, 'G2'],
  [389, 'H'], [W.off, 'I'], [462, 'I3'], [482, 'J'], [504, 'K'],
  [W.and3, 'S1'], [W.skid - 5, 'S2'], [W.asphalt, 'S3'], [663, 'S4'],
  [W.ingame, 'M1'], [731, 'M2'], [W.inreal, 'N1'], [792, 'N2'], [W.use, 'O1'], [W.after, 'O2'], [900, 'O3'],
];
export const shotAt = (f: number) => {
  let r = SHOTS[0];
  for (const s of SHOTS) if (f >= s[0]) r = s;
  return {id: r[1], start: r[0]};
};
export const isGame = (id: ShotId) => ['A', 'B1', 'B2', 'C1', 'C2', 'C3', 'C4', 'M1', 'M2'].includes(id);
export const isTower = (id: ShotId) => ['H', 'I', 'I3', 'J', 'K'].includes(id);

// ---------------------------------------------------------------- "you"
export const YOU: Dim = {hipW: 0.12, shW: 0.22, spine: 0.6, neck: 0.12, headR: 0.25, uArm: 0.3, fArm: 0.28, thigh: 0.38, shin: 0.36};
const bip = (c: Ctl) => biped(YOU, c);
const G = 16; // the engine's gravity (units/s^2)

// ---------------------------------------------------------------- the cars
export const VG = 0.4; // game car speed (units/frame)
export const VR = 0.45; // real car speed: 13.4 m/s = 30 mph
export const LANE = -1.5;
export type CarState = {x: number; z: number; yaw: number; pitch?: number};
export const gameCar = (f: number): CarState => ({x: VG * f, z: LANE, yaw: 90});
export const realCar = (f: number): CarState => ({x: VR * f, z: LANE, yaw: 90});
// the parked-then-driving car of the ending (O): drives at 0.3/frame, brakes to a stop at W.stops
const O_X0 = 600;
export const carO = (f: number): CarState => {
  const vO = 0.3;
  const b0 = W.after;
  const b1 = W.stops;
  if (f < b0) return {x: O_X0 + vO * (f - 817), z: LANE, yaw: 90, pitch: 0};
  const xb = O_X0 + vO * (b0 - 817);
  if (f < b1) {
    const u = (f - b0) / (b1 - b0);
    return {x: xb + vO * (b1 - b0) * (u - u * u * 0.5), z: LANE, yaw: 90, pitch: 5 * Math.sin(Math.min(1, u) * Math.PI * 0.5)};
  }
  const k = f - b1;
  return {x: xb + vO * (b1 - b0) * 0.5, z: LANE, yaw: 90, pitch: 5 * Math.exp(-k * 0.3) * Math.cos(k * 0.9)};
};
// cops chasing in the game (0..150): behind the player, weaving
export const COP_OFF = [6, 9.5, 13];
export const copChase = (i: number, f: number): CarState => ({x: VG * f - COP_OFF[i], z: [0.9, -3.6, 2.8][i] + 0.5 * Math.sin(f * 0.09 + i * 2), yaw: 90 + 5 * Math.cos(f * 0.09 + i * 2)});
// head-on crash (C4): cop 1 keeps driving, cop 2 comes the other way, they meet at W.walk + 10
export const CRASH_F = 190;
export const CRASH_X = 58.04 + 4.6;
// cop 1 slows from the chase to the crash point; cop 2 comes the other way
const herm = (x0: number, v0: number, x1: number, v1: number, u: number, T: number) => {
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1;
  const h10 = u ** 3 - 2 * u ** 2 + u;
  const h01 = -2 * u ** 3 + 3 * u ** 2;
  const h11 = u ** 3 - u ** 2;
  return h00 * x0 + h10 * T * v0 + h01 * x1 + h11 * T * v1;
};
export const crashCop = (i: 0 | 1, f: number): CarState => {
  const lane = -0.2;
  const k = Math.max(0, f - CRASH_F);
  const bounce = 0.7 * Math.exp(-k * 0.3) * Math.cos(k * 0.8) * (k > 0 ? 1 : 0);
  const pitch = k > 0 ? -7 * Math.exp(-k * 0.2) : 0;
  if (i === 0) {
    const f0 = 140;
    const x = f < f0 ? VG * f - COP_OFF[0] : f < CRASH_F ? herm(VG * f0 - COP_OFF[0], VG, CRASH_X - 2.2, 0.25, (f - f0) / (CRASH_F - f0), CRASH_F - f0) : CRASH_X - 2.2 - Math.abs(bounce);
    return {x, z: lane, yaw: 90, pitch};
  }
  const x = f < CRASH_F ? CRASH_X + 2.2 + 0.3 * (CRASH_F - f) : CRASH_X + 2.2 + Math.abs(bounce);
  return {x, z: lane, yaw: 270, pitch};
};

// ---------------------------------------------------------------- the tower (real world, riding and falling)
export const Z0 = 8; // the front face of the tower
export const TW = {x0: -6, x1: 6, z0: Z0, floorH: 3};
export const H3 = 9; // 3 floors
export const H12 = 36; // 12 floors
export const towerFloors = (id: ShotId) => (id === 'J' || id === 'K' ? 12 : 3);

// ---------------------------------------------------------------- poses
// the driver's seat in a car at (cx, cz), heading +x
export const seatP = (c: CarState): V => [c.x - 0.2, 0.62, c.z + 0.38];
const seatedCtl = (c: CarState, o: {twist?: number; headYaw?: number; headPitch?: number; thumb?: number; shake?: number; t?: number; lean?: number} = {}): Ctl => {
  const p = seatP(c);
  const t = o.t ?? 0;
  const wob = (o.shake ?? 0) * 0.015 * Math.sin(t * 1.7);
  const wheel: V = [p[0] + 0.52, 1.0 + wob, p[2]];
  const th = o.thumb ?? 0;
  const base: Ctl = {
    pelvis: p, yaw: 90, lean: norm([-0.12 + (o.lean ?? 0), 1, 0]), twist: o.twist ?? 0, headYaw: o.headYaw ?? 0, headPitch: o.headPitch ?? -3,
    handR: add(wheel, [0, 0, -0.17]), handL: add(wheel, [0, 0, 0.17]),
    footR: [p[0] + 0.55, 0.14, p[2] - 0.1], footL: [p[0] + 0.55, 0.14, p[2] + 0.1],
  };
  if (th > 0) {
    // right arm up in a thumbs-up toward the camera side (+z)
    const sh: V = [p[0], p[1] + 0.6, p[2]];
    base.handR = lerp3(base.handR, add(sh, [0.28, 0.12, 0.34]), th);
  }
  return base;
};
// standing on the seat of the car
const onSeatCtl = (c: CarState, o: {crouch?: number; headPitch?: number; t?: number; flinch?: number} = {}): Ctl => {
  const s = standCtl([c.x - 0.15, 0.3, c.z + 0.38], 90, {crouch: o.crouch ?? 0, t: o.t, flinch: o.flinch});
  return {...s, headPitch: o.headPitch ?? s.headPitch};
};
// a walk (facing +x): stride 1.2 per cycle, small knee lift, loose arms
const walkCtl = (x: number, z: number, t: number, x0: number, dir = 1): Ctl => {
  const ph = Math.abs(x - x0) / 1.2;
  const d: V = [dir, 0, 0];
  const s: V = [0, 0, -dir];
  const leg = (i: number): V => {
    const w = 2 * Math.PI * (ph + i * 0.5);
    return add([x, 0, z], add(add(mul(d, -0.3 * Math.cos(w)), mul(s, (i ? -0.12 : 0.12))), [0, 0.09 + Math.max(0, Math.sin(w)) * 0.1, 0]));
  };
  const pelvis: V = [x, 0.72 + 0.03 * Math.abs(Math.cos(2 * Math.PI * ph)), z];
  const arm = (i: number): V => {
    const c = Math.cos(2 * Math.PI * (ph + i * 0.5));
    return add(add(pelvis, mul(s, (i ? -0.3 : 0.3))), add(mul(d, 0.2 * c), [0, -0.1, 0]));
  };
  return {pelvis, yaw: dir > 0 ? 90 : 270, lean: norm([0.05 * dir, 1, 0]), headPitch: 0, handR: arm(0), handL: arm(1), footR: leg(0), footL: leg(1)};
};

// a body rolling forward (game): tucked, about the point c, `turns` full turns between t0 and t1, ending upright
const tuckCtl = (): Ctl => ({
  pelvis: [0, 0.45, 0], yaw: 90, lean: norm([0.8, 1, 0]), headPitch: 25,
  handR: [0.5, 0.35, -0.2], handL: [0.5, 0.35, 0.2], footR: [0.12, 0.12, -0.13], footL: [0.12, 0.12, 0.13],
});
export const rollJ = (x: number, y: number, z: number, deg: number): J => {
  const j = bip(tuckCtl());
  const c: V = lerp3(j.pelvis, j.chest, 0.5);
  const r = rotJ(j, c, [0, 0, 1], -deg);
  return moveJ(r, [x - c[0], y - c[1], z - c[2]]);
};
// the "leap" pose in the air (facing +x): arms out, legs apart
const leapCtl = (p: V, t: number, tuck = 0): Ctl => ({
  pelvis: p, yaw: 90, lean: norm([0.3, 1, 0]), headPitch: 8,
  handR: add(p, [0.8 - 0.35 * tuck, 0.78 - 0.4 * tuck, -0.22]), handL: add(p, [0.78 - 0.35 * tuck, 0.82 - 0.4 * tuck, 0.22]),
  footR: add(p, [-0.1 - 0.0 * tuck, -0.62 + 0.3 * tuck, -0.13]), footL: add(p, [-0.5, -0.5 + 0.3 * tuck, 0.13]),
});
// falling feet first, facing the camera (-z), arms flailing
const fallCtl = (p: V, t: number, k = 1): Ctl => {
  const w = t * 0.95;
  return {
    pelvis: p, yaw: 180, lean: norm([0.05 * Math.sin(w), 1, -0.1]), headPitch: 10,
    handR: add(p, [-0.5 * k, 0.85 + 0.2 * Math.sin(w), 0.05]), handL: add(p, [0.5 * k, 0.85 + 0.2 * Math.sin(w + 2), 0.05]),
    footR: add(p, [-0.14, -0.68 + 0.08 * Math.sin(w + 1), 0.04 + 0.05 * Math.sin(w)]), footL: add(p, [0.14, -0.68 + 0.08 * Math.sin(w + 3), -0.04 + 0.05 * Math.sin(w + 2)]),
  };
};
// lying belly-down, head up, arms forward (a superman skid), head toward +x
export const skidJ = (x: number, z: number, t: number, o: {faceUp?: boolean; spread?: number; thumb?: number} = {}): J => {
  const y = 0.2;
  const sp = o.spread ?? 0;
  const p: V = [x, y, z];
  const c: Ctl = {
    pelvis: p, yaw: 90, lean: norm([0.99, 0.14, 0]), headPitch: 78 - 25 * sp,
    handR: add(p, [0.95 - 0.45 * sp, 0.05, -0.28 - 0.45 * sp]), handL: add(p, [0.95 - 0.45 * sp, 0.05, 0.28 + 0.45 * sp]),
    footR: add(p, [-0.82, 0.04, -0.14 - 0.3 * sp]), footL: add(p, [-0.82, 0.04, 0.14 + 0.3 * sp]),
  };
  if (o.faceUp) c.headPitch = 5;
  let j = bip(c);
  if (o.faceUp) j = moveJ(rotJ(j, p, [1, 0, 0], 180), [0, 0.22, 0]);
  void t;
  return j;
};
export const skidX = (t: number): number => {
  const t0 = W.and3;
  const t1 = 700;
  const x0 = 1000;
  const v0 = 0.89;
  const u = clamp((t - t0) / (t1 - t0));
  return x0 + v0 * (t1 - t0) * (u - u * u * 0.5);
};
export const SKID_Z = 0.3;

// where the game tumble happens (C): the leap from the car and the rolls
export const LEAP0 = 114;
export const LAND = 130;
const leapP = (t: number): V => {
  const c = gameCar(LEAP0);
  const tau = (t - LEAP0) / 30;
  const x0 = c.x - 0.15;
  return [x0 + 0.46 * 30 * tau * 0.95, 1.02 + 3.4 * tau - 0.5 * G * tau * tau, c.z + 0.38 + 6.8 * tau];
};
const landPos = leapP(LAND);
export const ROLL_X0 = landPos[0];
export const ROLL_Z = landPos[2];
// roll distance: speed 0.4/frame decelerating to 0 over the roll (28 frames)
const rollX = (t: number, t0: number, t1: number, x0: number, v0 = 0.4) => {
  const u = clamp((t - t0) / (t1 - t0));
  return x0 + v0 * (t1 - t0) * (u - u * u * 0.5);
};
export const ROLL_END = LAND + 28;
export const ROLL_XE = rollX(ROLL_END, LAND, ROLL_END, ROLL_X0);
// the second (short) game roll in M
export const M_X0 = 2000;
export const M_END = 731;
export const M_XE = rollX(M_END, 708, M_END, M_X0, 0.34);
export const WALK_X0 = ROLL_XE;

// the roof edge (H, I): where he steps off
const roofEdge: V = [0, H3, Z0 - 0.25];
export const FALL3_T0 = W.off;
export const fall3Y = (t: number) => H3 - 0.5 * G * ((t - FALL3_T0) / 30) ** 2;
export const FALL12_T0 = 492;
export const fall12Y = (t: number) => H12 - 0.5 * G * ((t - FALL12_T0) / 30) ** 2;
export const T3_LAND = Math.round(FALL3_T0 + 30 * Math.sqrt((2 * (H3 - 0.0)) / G));

// the keyed pose at any time (everything except the ragdoll windows)
const poseJ = (t: number): J => {
  // ---- game: driving, the leap, the roll, the stand up, the walk
  if (t < LEAP0) {
    const c = gameCar(t);
    const s = seatedCtl(c, {t, shake: 1, headYaw: 0});
    if (t < W.jump - 8) return bip(s);
    return bip(lerpCtl(s, onSeatCtl(c, {crouch: 0.55, t}), smooth(u01(t, W.jump - 8, W.jump - 2))));
  }
  if (t < LAND) return bip(leapCtl(leapP(t), t, smooth(u01(t, LEAP0 + 3, LAND - 2))));
  if (t < ROLL_END) {
    const u = (t - LAND) / (ROLL_END - LAND);
    const deg = 720 * u;
    const bounce = 0.12 * Math.abs(Math.sin(u * Math.PI * 4));
    return rollJ(rollX(t, LAND, ROLL_END, ROLL_X0), 0.52 + bounce, ROLL_Z, deg);
  }
  if (t < W.walk) {
    // pop up from the tuck, then smug thumbs-up
    const u = (t - ROLL_END) / (W.up + 6 - ROLL_END);
    const base = standCtl([ROLL_XE, 0, ROLL_Z], 90, {crouch: 0.8 * (1 - smooth(u)), thumb: smooth(u01(t, W.up + 4, W.up + 10)), t});
    return bip({...base, headPitch: -3});
  }
  if (t < W.so) {
    // he turns his back on the crash and walks away (toward -x)
    const turn = smooth(u01(t, W.walk - 2, W.walk + 9));
    const x = WALK_X0 - 1.3 * ((t - W.walk) / 27) * smooth(Math.min(1, Math.max(0, (t - W.walk) / 8 + 0.2)));
    const stand = standCtl([WALK_X0, 0, ROLL_Z], 90 + 180 * turn, {thumb: 1 - turn, t});
    return bip(lerpCtl(stand, walkCtl(x, ROLL_Z, t, WALK_X0, -1), smooth(u01(t, W.walk + 5, W.walk + 12))));
  }
  // ---- real: seated at 30 mph, smug, scared, stand on the seat, crouch (the leap is the ragdoll at W.and2)
  if (t < W.jump2) {
    const c = realCar(t);
    const look = -75 * smooth(u01(t, 212, 222)) * (1 - smooth(u01(t, W.right - 8, W.right - 2)));
    const tw = -65 * smooth(u01(t, W.right - 6, W.right + 2)) * (1 - smooth(u01(t, W.wrong - 3, W.wrong)));
    const thumb = smooth(u01(t, W.right + 2, W.right + 8)) * (1 - smooth(u01(t, W.wrong - 3, W.wrong)));
    return bip(seatedCtl(c, {headYaw: look, twist: tw, thumb, t, shake: 1, headPitch: -3}));
  }
  if (t < W.and2) {
    const c = realCar(t);
    const up = smooth(u01(t, W.jump2, W.jump2 + 22));
    const cr = smooth(u01(t, W.hour - 4, W.and2 - 1));
    const s = seatedCtl(c, {t, shake: 1});
    const o = onSeatCtl(c, {crouch: 0.15 + 0.55 * cr, headPitch: -35 * smooth(u01(t, W.at - 4, W.at + 6)), t, flinch: 0.5});
    return bip(lerpCtl(s, o, up));
  }
  if (t < W.and2 + 100 && t < 389) return bip(onSeatCtl(realCar(t), {crouch: 0.7, t})); // (ragdoll takes over at the hit)
  // ---- tower: standing on the roof edge, then falling
  if (t < W.off) {
    const st = standCtl(roofEdge, 180, {t, crouch: 0.1 * smooth(u01(t, W.off - 8, W.off)), flinch: 0.4});
    return bip({...st, headPitch: -28 * smooth(u01(t, 395, 410))});
  }
  if (t < 482) {
    const y = Math.max(0.72, fall3Y(t) + 0.72);
    const p: V = [0, y, lerp(roofEdge[2], roofEdge[2] - 1.15, smooth(u01(t, W.off, T3_LAND)))];
    return bip(fallCtl(p, t, 1));
  }
  if (t < FALL12_T0) {
    const st = standCtl([0, H12, Z0 - 0.25], 180, {t, crouch: 0.1 * smooth(u01(t, FALL12_T0 - 6, FALL12_T0)), flinch: 0.4});
    return bip({...st, headPitch: -20});
  }
  if (t < W.and3) {
    const y = fall12Y(t) + 0.72;
    return bip(fallCtl([0, y, lerp(Z0 - 0.25, Z0 - 2.2, smooth(u01(t, FALL12_T0, W.and3 + 8)))], t, 1.1));
  }
  // ---- the skid, then the lying man
  if (t < 700) return skidJ(skidX(t), SKID_Z, t);
  if (t < W.ingame) return skidJ(skidX(700), SKID_Z, t);
  // ---- game: the short roll, the stand up (M)
  if (t < M_END) {
    const u = (t - 708) / (M_END - 708);
    return rollJ(rollX(t, 708, M_END, M_X0, 0.34), 0.52 + 0.1 * Math.abs(Math.sin(u * Math.PI * 3)), 0, 720 * u * 0.5 + 360 * 0);
  }
  if (t < W.inreal) {
    const base = standCtl([M_XE, 0, 0], 90, {crouch: 0.8 * (1 - smooth(u01(t, M_END, W.up2 + 4))), thumb: smooth(u01(t, W.up2 + 6, W.up2 + 12)), t});
    return bip({...base, headPitch: -3});
  }
  // ---- real: lying face-up on the road; the thumb goes up and flops down
  if (t < W.use) {
    const th = smooth(u01(t, W.wins - 2, W.wins + 8)) * (1 - smooth(u01(t, W.wins + 12, W.wins + 15)));
    const j = skidJ(1500, 0.2, t, {faceUp: true, spread: 1});
    void th;
    return j;
  }
  // ---- real: the end, in the car (O)
  const c = carO(t);
  if (t < 900) {
    const fwdLean = t >= W.after ? 0.5 * Math.sin(u01(t, W.after, W.stops) * Math.PI) - 0.2 * Math.exp(-(t - W.stops) * 0.3) * (t >= W.stops ? 1 : 0) : 0;
    const look = -75 * smooth(u01(t, W.use, W.use + 8));
    return bip(seatedCtl(c, {headYaw: look * (1 - smooth(u01(t, W.after + 8, W.after + 14))), t, lean: fwdLean, headPitch: -3}));
  }
  // O3: the door opens, he steps out, thumbs-up
  const c0 = carO(900);
  const seat = seatedCtl(c0, {headYaw: 0, t});
  const out: Ctl = standCtl([c0.x - 0.1, 0, c0.z + 1.55], 90, {t, thumb: smooth(u01(t, 940, 946))});
  const stepping = smooth(u01(t, 912, 932));
  const c1 = lerpCtl(seat, out, stepping);
  // lift the pelvis in an arc during the step so he does not slide through the door
  c1.pelvis = add(c1.pelvis, [0, 0.12 * Math.sin(stepping * Math.PI), 0]);
  c1.headYaw = lerp(0, -60, smooth(u01(t, 934, 942)));
  return bip(c1);
};
export const doorOpen = (t: number) => (t < 904 ? 0 : t < 914 ? smooth(u01(t, 904, 914)) : t < 930 ? 1 : 1 - smooth(u01(t, 930, 937)));

const RAG_WINDOWS: [number, number][] = [[W.and2, 389], [T3_LAND - 2, 482]];
export const sim = simulate({
  dim: YOU, frames: N,
  keyCtl: () => standCtl([0, 0, 0], 90),
  keyJ: poseJ,
  isKeyed: (t) => !RAG_WINDOWS.some(([a, b]) => t >= a && t < b),
  hits: [
    {f: W.and2, vel: [VR * 30 + 0.6, 3.0, 4.2], axis: [0.1, 0.2, 1], spin: -6},
    {f: T3_LAND - 2, vel: [0.3, -4, -1.2], axis: [1, 0, 0.2], spin: 3},
  ],
  getups: [],
  resets: [389, 482],
});
export const youJ = sim.at;
export const RAGDOLL: [number, number][] = RAG_WINDOWS;
export const actorVisible = (f: number) => f >= 0;
export const heroActor = (f: number) => (actorVisible(f) ? youJ(f) : null);
export const OFF_OK: [number, number][] = [[482, 504]];
export const capY = (f: number) => {
  const id = shotAt(f).id;
  if (id === 'D2') return 1660;
  if (id === 'O3') return 1640;
  return 1500;
};

// ---------------------------------------------------------------- flashes (xray on a hit, a silhouette on WRONG.)
export const FLASHES = [
  {f: W.wrong, kind: 'flash' as const},
  {f: W.hit, kind: 'xray' as const},
  {f: T3_LAND + 1, kind: 'xray' as const},
  {f: CRASH_F, kind: 'flash' as const},
];
export const flashAt = (f: number) => {
  for (const s of FLASHES) {
    const k = f - s.f;
    if (k >= 0 && k <= 3) {
      if (s.kind === 'flash') return {mode: k < 1 ? ('flash' as const) : ('normal' as const), k, tint: [0, 0.5, 0.25, 0.1][k]};
      return {mode: k < 2 ? ('xray' as const) : ('normal' as const), k, tint: [0, 0, 0.35, 0.15][k]};
    }
  }
  return {mode: 'normal' as const, k: 0, tint: 0};
};

// ---------------------------------------------------------------- cameras
type C = Cam;
const camLerp = (a: C, b: C, k: number): C => ({pos: lerp3(a.pos, b.pos, k), target: lerp3(a.target, b.target, k), roll: lerp(a.roll, b.roll, k), fov: lerp(a.fov, b.fov, k)});
const around = (p: V, off: V): V => add(p, off);
// a smoothed copy of a moving point (so the camera does not jitter with a ragdoll)
const follow = (fn: (f: number) => V, f: number, span = 4): V => {
  const sh = shotAt(f);
  const idx = SHOTS.findIndex((s) => s[0] === sh.start);
  const hi = (SHOTS[idx + 1]?.[0] ?? N) - 1;
  let a: V = [0, 0, 0];
  let n = 0;
  for (let k = -span; k <= span; k++) {
    a = add(a, fn(Math.min(hi, Math.max(sh.start, f + k))));
    n++;
  }
  return mul(a, 1 / n);
};
export const camBase = (f: number): C => {
  const id = shotAt(f).id;
  const s = shotAt(f).start;
  const j = youJ(f);
  const pel = j.pelvis;
  const gc = gameCar(f);
  const rc = realCar(f);
  const k = f - s;
  switch (id) {
    case 'A': // low front three-quarter, the player car with the cops on its tail
      return {pos: [gc.x + 8.2, 0.55, 3.8], target: [gc.x - 2.4, 1.0, gc.z], roll: -9, fov: 56};
    case 'B1': { // chase cam behind the pack
      const c3 = copChase(2, f);
      return {pos: [c3.x - 5.0, 1.7, 0.4], target: [gc.x - 5.5, 0.9, -1], roll: 3, fov: 60};
    }
    case 'B2': // worm's-eye in front of the cars, looking back
      return {pos: [gc.x + 8.2, 0.3, -3.4 + 0.25 * Math.sin(k * 0.3)], target: [gc.x - 3.0, 0.9, gc.z], roll: 8, fov: 60};
    case 'C1': { // side tracking: he leaps toward the camera
      const x = f < LEAP0 ? gc.x : Math.max(gc.x - 1, pel[0]);
      return {pos: [x + 1.2, 1.2, 9.4], target: [x + 0.4, 1.1, -0.2], roll: -3, fov: 50};
    }
    case 'C2': { // low wide: the roll, the camera tracking the decelerating roller
      const x = follow((q) => youJ(q).pelvis, f, 5)[0];
      return {pos: [x + 2.6, 0.55, 8.4], target: [x + 0.3, 0.6, ROLL_Z], roll: 7, fov: 56};
    }
    case 'C3': { // worm's-eye, he stands up smug
      const x = ROLL_XE;
      return camLerp({pos: [x + 2.9, 0.25, ROLL_Z + 3.8], target: [x, 0.55, ROLL_Z], roll: 8, fov: 60}, {pos: [x + 2.1, 0.3, ROLL_Z + 4.0], target: [x, 1.2, ROLL_Z], roll: 5, fov: 58}, smooth(k / 18));
    }
    case 'C4': { // wide: he turns his back on the crash and walks away
      const x = WALK_X0 + 1.9;
      return {pos: [x + 0.2, 1.25, ROLL_Z + 12.5], target: [x, 1.05, -0.8], roll: -2, fov: 58};
    }
    case 'D1': // side tracking on the real driver
      return {pos: [rc.x + 0.7, 1.3, rc.z + 6.6], target: [rc.x + 0.3, 1.2, rc.z], roll: -2, fov: 48};
    case 'D2': { // push in to the smug face
      const h = pel;
      const u = smooth(k / 38);
      return camLerp({pos: [h[0] + 1.2, 1.55, rc.z + 4.6], target: [h[0] + 0.1, 1.5, rc.z + 0.3], roll: 2, fov: 46}, {pos: [h[0] + 0.9, 1.62, rc.z + 3.4], target: [h[0] + 0.0, 1.55, rc.z + 0.4], roll: 4, fov: 44}, u);
    }
    case 'E': // low front dutch: the car rushes at the lens
      return {pos: [rc.x + 6.6, 0.35, rc.z + 2.0], target: [rc.x - 0.3, 1.0, rc.z + 0.3], roll: -11, fov: 58};
    case 'F': // side, he stands on the seat and looks at the road
      return {pos: [rc.x + 1.2, 0.9, rc.z + 7.4], target: [rc.x + 0.2, 1.2, rc.z], roll: 3, fov: 50};
    case 'G1': { // the leap
      const x = follow((q) => youJ(q).pelvis, f, 2)[0];
      return {pos: [x + 1.0, 0.8, 7.2], target: [x + 0.9, 0.9, 0.5], roll: -4, fov: 52};
    }
    case 'G2': { // worm's-eye on the road
      const p = follow((q) => youJ(q).pelvis, f, 3);
      return {pos: [p[0] + 3.0, 0.22, p[2] + 3.6], target: [p[0], 0.4, p[2]], roll: 9, fov: 62};
    }
    case 'H': { // street-level crane up the 3-storey tower to him on the roof edge
      const u = smooth(k / 22);
      return camLerp({pos: [0, 1.3, Z0 - 17], target: [0, 1.5, Z0], roll: -3, fov: 62}, {pos: [1.5, 2.4, Z0 - 12], target: [0, H3 - 0.2, Z0 - 0.3], roll: -3, fov: 58}, u);
    }
    case 'I': { // follows the fall
      const y = pel[1];
      return {pos: [2.4, Math.max(1.5, y + 0.3), Z0 - 9], target: [0, Math.max(1.2, y), Z0 - 1.0], roll: -5, fov: 56};
    }
    case 'I3': // close, low, on him lying there
      return {pos: [1.9, 0.35, Z0 - 4.3], target: [0.1, 0.45, Z0 - 1.3], roll: 8, fov: 58};
    case 'J': // street level looking up the 12-storey tower
      return {pos: [3, 1.0, Z0 - 31], target: [0, 18.5, Z0], roll: -7, fov: 60};
    case 'K': { // riding the fall
      const y = pel[1];
      return {pos: [2.2, y + 0.2, Z0 - 9.2], target: [0, y - 0.3, Z0 - 1.5], roll: -6, fov: 56};
    }
    case 'S1': { // low side, sliding at 60
      const x = skidX(f);
      return {pos: [x + 0.8, 0.45, SKID_Z + 5.0], target: [x + 0.3, 0.3, SKID_Z], roll: -4, fov: 54};
    }
    case 'S2': { // in front, looking back at the face
      const x = skidX(f);
      return {pos: [x + 6.8, 0.42, SKID_Z + 3.6], target: [x + 0.3, 0.4, SKID_Z], roll: 6, fov: 56};
    }
    case 'S3': { // behind and above, the word ASPHALT on the road ahead
      const x = skidX(f);
      void x;
      return {pos: [skidX(W.asphalt) - 8.5, 5.2, SKID_Z - 0.6], target: [skidX(W.asphalt) + 5.0, 0, SKID_Z], roll: 0, fov: 54};
    }
    case 'S4': { // the grater: low, in front of him
      const x = skidX(f);
      return {pos: [x + 5.2, 0.55, SKID_Z + 3.2], target: [x + 0.2, 0.5, SKID_Z], roll: -6, fov: 56};
    }
    case 'M1': {
      const x = follow((q) => youJ(q).pelvis, f, 4)[0];
      return {pos: [x + 1.5, 0.7, 6.8], target: [x + 0.6, 0.6, 0], roll: 6, fov: 56};
    }
    case 'M2': {
      const x = M_XE;
      return camLerp({pos: [x + 3.6, 0.3, 4.6], target: [x, 0.6, 0], roll: 7, fov: 60}, {pos: [x + 3.0, 0.4, 5.2], target: [x, 1.1, 0], roll: 4, fov: 56}, smooth(k / 20));
    }
    case 'N1': // low front along the road: he lies flat, face-up
      return {pos: [1500 + 5.8, 0.4, 3.5], target: [1500 + 0.2, 0.3, 0.2], roll: -9, fov: 58};
    case 'N2': {
      const u = smooth(k / 25);
      return camLerp({pos: [1500 + 4.6, 0.45, 3.8], target: [1500 + 0.3, 0.45, 0.3], roll: -6, fov: 58}, {pos: [1500 + 4.0, 0.85, 4.6], target: [1500 + 0.1, 0.8, 0.3], roll: -3, fov: 58}, u);
    }
    case 'O1': {
      const c = carO(f);
      return {pos: [c.x + 0.9, 1.35, c.z + 6.0], target: [c.x + 0.2, 1.2, c.z], roll: 2, fov: 46};
    }
    case 'O2': {
      const c = carO(f);
      return {pos: [c.x + 2.6, 0.9, c.z + 5.4], target: [c.x + 0.1, 1.1, c.z], roll: -3, fov: 48};
    }
    default: {
      const c = carO(900);
      return camLerp({pos: [c.x + 2.5, 1.1, c.z + 6.4], target: [c.x - 0.1, 1.1, c.z + 0.6], roll: 2, fov: 48}, {pos: [c.x + 1.5, 1.45, c.z + 5.0], target: [c.x - 0.1, 1.35, c.z + 1.0], roll: 1, fov: 46}, smooth(k / 34));
    }
  }
};
export const camAt = (f: number): Cam & {shake: P2} => {
  const c = camBase(f);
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
  // the car shakes at speed
  const id = shotAt(f).id;
  if (['A', 'B1', 'B2', 'C1', 'D1', 'D2', 'E', 'F', 'O1'].includes(id)) {
    sy += 2.2 * Math.sin(f * 2.1);
    sx += 1.2 * Math.sin(f * 1.3);
  }
  if (['S1', 'S2', 'S3', 'S4'].includes(id)) {
    sy += 3 * Math.sin(f * 2.7);
    sx += 2 * Math.sin(f * 1.9);
  }
  void yawDir;
  return {...c, shake: [sx, sy]};
};
