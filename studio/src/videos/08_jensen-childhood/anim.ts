// What if you got Jensen Huang's childhood? (video 08): choreography only (pure functions of the frame).
// Sets (each shot draws one): the Nvidia lobby (inside / outside on the sidewalk), the Kentucky school gate, the school
// bathroom, the dorm room. Three people: "you" as the kid (KID dims, drawn at scale KS about the origin), the roommate
// (RMD dims at scale RS about the origin) and grown-up Jensen (adult, scale 1). Poses are written in each character's own
// space (real / scale); `unscale` maps them back. Word frames: words.py medium.en on take 2 at 1.1x (vo/words.json).
import {Cam, Ctl, Dim, J, P2, V, add, biped, clamp, lerp, lerp3, mul, norm, smooth, yawDir} from '../../lib/rig/core';
import {lerpCtl, mapJ, moveJ, rotJ, simulate, squashJ, standCtl, u01} from '../../lib/rig/motion';

export const N = 990;
export const W = {
  jensen: 0, huang: 10, left: 28, nvidia: 35, but: 59, childhood: 95, future: 126, billionaire: 133, so: 151, fancy: 155, boarding: 174, right: 196,
  nope: 217, at: 239, nine: 245, kentucky: 287, reform: 315, school: 324, troubled: 342, kids: 355,
  his: 377, job: 383, cleaning: 406, bathrooms: 425, every: 439, single: 471, day: 495,
  roommate: 534, n17: 547, covered: 572, tattoos: 584, knife: 602, scars: 607, couldnt: 630, read: 637,
  so2: 655, deal: 671, jensen2: 691, taught: 697, read2: 714, he2: 731, bench: 755, press: 763,
  that: 787, kid: 793, grew: 796, build: 814, nvidia2: 823, and: 844, now: 860, left2: 874, relax: 905, hes: 926, worse: 935, jobs: 941,
};
export const WORDS: [number, string][] = [
  [0, 'JENSEN'], [10, 'HUANG'], [18, 'JUST'], [28, 'LEFT'], [35, 'NVIDIA.'], [59, 'BUT'], [62, 'WHAT'], [66, 'IF'], [73, "YOU'D"], [80, 'HAD'], [85, 'HIS'], [95, 'CHILDHOOD?'],
  [126, 'FUTURE'], [133, 'BILLIONAIRE,'], [151, 'SO...'], [155, 'FANCY'], [174, 'BOARDING'], [182, 'SCHOOL,'], [196, 'RIGHT?'],
  [217, 'NOPE.'], [239, 'AT'], [245, 'NINE,'], [259, 'HE'], [262, 'WAS'], [265, 'SENT'], [269, 'TO'], [272, 'A'], [276, 'SCHOOL'], [281, 'IN'], [287, 'KENTUCKY.'],
  [311, 'A'], [315, 'REFORM'], [324, 'SCHOOL,'], [334, 'FOR'], [342, 'TROUBLED'], [355, 'KIDS.'],
  [377, 'HIS'], [383, 'JOB?'], [406, 'CLEANING'], [416, 'THE'], [425, 'BATHROOMS.'], [439, 'EVERY'], [471, 'SINGLE'], [495, 'DAY.'],
  [527, 'HIS'], [534, 'ROOMMATE'], [541, 'WAS'], [547, 'SEVENTEEN,'], [572, 'COVERED'], [577, 'IN'], [584, 'TATTOOS'], [595, 'AND'], [602, 'KNIFE'], [607, 'SCARS.'],
  [616, 'AND'], [628, 'HE'], [630, "COULDN'T"], [637, 'READ.'],
  [655, 'SO'], [662, 'THEY'], [665, 'MADE'], [668, 'A'], [671, 'DEAL.'], [691, 'JENSEN'], [697, 'TAUGHT'], [705, 'HIM'], [709, 'TO'], [714, 'READ.'],
  [731, 'HE'], [734, 'TAUGHT'], [740, 'JENSEN'], [749, 'TO'], [755, 'BENCH'], [763, 'PRESS.'],
  [787, 'THAT'], [793, 'KID'], [796, 'GREW'], [802, 'UP'], [806, 'TO'], [814, 'BUILD'], [823, 'NVIDIA.'],
  [844, 'AND'], [860, 'NOW'], [864, 'THAT'], [868, "HE'S"], [874, 'LEFT'], [878, 'IT?'], [905, 'RELAX.'], [926, "HE'S"], [932, 'HAD'], [935, 'WORSE'], [941, 'JOBS.'],
];

// ---------------------------------------------------------------- shots and sets
export type ShotId = 'A1' | 'A2' | 'B1' | 'B2' | 'B3' | 'C1' | 'C2' | 'C3' | 'C4' | 'D1' | 'D2' | 'D3' | 'D4' | 'D5' | 'E1' | 'E2' | 'E3' | 'E4' | 'F1' | 'F2' | 'F3' | 'F4' | 'G1' | 'G2' | 'H1' | 'H2' | 'H3';
export const SHOTS: [number, ShotId][] = [
  [0, 'A1'], [59, 'A2'], [95, 'B1'], [126, 'B2'], [174, 'B3'], [217, 'C1'], [239, 'C2'], [311, 'C3'], [342, 'C4'],
  [377, 'D1'], [406, 'D2'], [439, 'D3'], [471, 'D4'], [495, 'D5'], [527, 'E1'], [547, 'E2'], [572, 'E3'], [628, 'E4'],
  [655, 'F1'], [691, 'F2'], [731, 'F3'], [763, 'F4'], [787, 'G1'], [814, 'G2'], [844, 'H1'], [905, 'H2'], [926, 'H3'],
];
export const shotAt = (f: number) => {
  let r = SHOTS[0];
  for (const s of SHOTS) if (f >= s[0]) r = s;
  return {id: r[1], start: r[0]};
};
export type SetId = 'lobby' | 'outside' | 'school' | 'bath' | 'dorm';
export const setOf = (id: ShotId): SetId => {
  if (id === 'A1' || id === 'G2') return 'lobby';
  if (id === 'A2' || id[0] === 'H') return 'outside';
  if (id[0] === 'B' || id[0] === 'C') return 'school';
  if (id[0] === 'D') return 'bath';
  return 'dorm';
};

// ---------------------------------------------------------------- the three people
export const KS = 0.78; // the kid is drawn at 0.78 of an adult rig with child proportions (~1.36 tall)
export const RS = 1.1; // the roommate: a tall 17-year-old (~2.0 tall)
export const KID: Dim = {hipW: 0.12, shW: 0.21, spine: 0.52, neck: 0.1, headR: 0.25, uArm: 0.27, fArm: 0.25, thigh: 0.32, shin: 0.3};
export const ADULT: Dim = {hipW: 0.12, shW: 0.22, spine: 0.6, neck: 0.12, headR: 0.25, uArm: 0.3, fArm: 0.28, thigh: 0.38, shin: 0.36};
export const RMD: Dim = {hipW: 0.13, shW: 0.25, spine: 0.62, neck: 0.12, headR: 0.25, uArm: 0.31, fArm: 0.29, thigh: 0.38, shin: 0.36};
const KH = 0.86; // standCtl height factor for the kid's shorter legs
const k = (p: V): V => mul(p, 1 / KS); // real -> kid space
const r = (p: V): V => mul(p, 1 / RS); // real -> roommate space
const O: V = [0, 0, 0];

// helpers
const towards = (from: V, to: V) => (Math.atan2(to[0] - from[0], to[2] - from[2]) * 180) / Math.PI;
const walk = (a: V, b: V, t0: number, t1: number, t: number, stride = 0.95, h = 0.72): Ctl => {
  const u = u01(t, t0, t1);
  const p = lerp3(a, b, u);
  const d = norm([b[0] - a[0], 0, b[2] - a[2]], [0, 0, 1]);
  const yaw = towards(a, b);
  const s = yawDir(yaw + 90);
  const ph = (Math.hypot(b[0] - a[0], b[2] - a[2]) * u) / stride;
  const moving = u > 0 && u < 1 ? 1 : 0;
  const leg = (i: number): V => {
    const w = 2 * Math.PI * (ph + i * 0.5);
    return add(add(p, mul(d, -0.26 * Math.cos(w) * moving)), add(mul(s, (i ? -0.13 : 0.13) * h / 0.72), [0, 0.09 + Math.max(0, Math.sin(w)) * 0.1 * moving, 0]));
  };
  const pelvis = add(p, [0, h + 0.025 * Math.abs(Math.cos(2 * Math.PI * ph)) * moving, 0]);
  const arm = (i: number): V => {
    const c = Math.cos(2 * Math.PI * (ph + i * 0.5)) * moving;
    return add(add(pelvis, mul(s, (i ? -0.29 : 0.29) * h / 0.72)), add(mul(d, 0.04 + 0.16 * c), [0, -0.08 + 0.06 * c, 0]));
  };
  return {pelvis, yaw, lean: norm(add([0, 1, 0], mul(d, 0.06))), headPitch: 0, handR: arm(0), handL: arm(1), footR: leg(0), footL: leg(1)};
};
// both hands in front of the chest (carrying a box)
const carry = (c: Ctl, h = 1): Ctl => {
  const f = yawDir(c.yaw);
  const s = yawDir(c.yaw + 90);
  const base = add(c.pelvis, add(mul(f, 0.36 * h), [0, 0.16 * h, 0]));
  return {...c, handR: add(base, mul(s, 0.19 * h)), handL: add(base, mul(s, -0.19 * h))};
};
export const boxAt = (c: Ctl, h = 1): V => {
  const f = yawDir(c.yaw);
  return add(c.pelvis, add(mul(f, 0.4 * h), [0, 0.16 * h, 0]));
};

// ---------------------------------------------------------------- the kid ("you"), in kid space
export const KID_SPOT = {
  gate: [0, 0, 3.2] as V, bath: [0.4, 0, 0.6] as V, shake: [0.68, 0, -0.6] as V, read: [-1.7, 0, -1.75] as V,
};
export const SHAKE_P: V = [1.1, 0.95, -0.6]; // where the two right hands meet (real)
export const BOOK_P: V = [-1.95, 0.92, -1.0]; // the open book in F2 (real)
export const BENCH: V = [0.8, 0, -0.4]; // bench centre (real), along z, the head end at -z
export const SLIP = 498;
export const DROP = W.kids; // the suitcase falls
export const MOP_CATCH = 389;
// press height of the bar above the chest (kid space), F3..F4
export const pressK = (t: number) => {
  if (t < 740) return 0.2;
  if (t < 757) return 0.2 + 0.18 * smooth(u01(t, 740, 752)) - 0.13 * smooth(u01(t, 752, 757)); // first try, sags
  if (t < W.press) return 0.25 - 0.05 * smooth(u01(t, 757, W.press));
  return 0.2 + 0.32 * smooth(u01(t, W.press, W.press + 7)); // locks out on PRESS
};
const benchPose = (t: number): J => {
  // built standing at the origin facing +z, hands forward at the bar, knees bent, then laid face-up on the bench
  const h = KH;
  const pel: V = [0, 0.72 * h, 0];
  const shY = pel[1] + KID.spine;
  const press = pressK(t);
  const wob = t >= 752 && t < W.press ? 0.02 * Math.sin(t * 2.1) : 0;
  const c: Ctl = {
    pelvis: pel, yaw: 0, lean: [0, 1, 0], headPitch: t >= W.press ? 10 : -6,
    handR: [0.27, shY - 0.02 + wob, press], handL: [-0.27, shY - 0.02 - wob, press],
    footR: [0.17, pel[1] - 0.36, -0.46], footL: [-0.17, pel[1] - 0.36, -0.46],
  };
  let j = biped(KID, c);
  j = moveJ(j, mul(pel, -1));
  j = rotJ(j, O, [1, 0, 0], -90); // face up, head toward -z
  return moveJ(j, k([BENCH[0], 0.53, BENCH[2] + 0.28]));
};
const kidCtl = (t: number): Ctl | null => {
  const {id} = shotAt(t);
  const st = (p: V, yaw: number, o: Parameters<typeof standCtl>[2] = {}) => standCtl(k(p), yaw, {h: KH, t, ...o});
  switch (id) {
    case 'B1': return st(KID_SPOT.gate, 0, {lookUp: 0.25});
    case 'B2': return st(KID_SPOT.gate, 0, {headYaw: 14 * Math.sin(t * 0.05)});
    case 'B3': return st(KID_SPOT.gate, 0, {thumb: smooth(u01(t, W.right, W.right + 6))});
    case 'C1': return st([0, 0, 2.4], 180, {flinch: smooth(u01(t, 219, 222)) * (1 - smooth(u01(t, 226, 236)))});
    case 'C2': {
      const c = walk(k([-0.55, 0, 2.0]), k([-0.55, 0, -3.0]), 250, 302, t, 0.75, 0.72 * KH);
      return c;
    }
    case 'C3': return st([0.35, 0, 0.9], 185, {lookUp: 0.75});
    case 'C4': return st([0, 0, -1.0], 0, {flinch: 0.5, crouch: 0.08});
    case 'D1': {
      const c = st(KID_SPOT.bath, 0, {flinch: t >= MOP_CATCH ? 0.6 * (1 - smooth(u01(t, MOP_CATCH + 3, MOP_CATCH + 12))) : 0});
      if (t >= MOP_CATCH) return mopHands(c, t, 0);
      return c;
    }
    case 'D2': case 'D3': case 'D4': return mopHands(st(KID_SPOT.bath, 0, {crouch: 0.12}), t, 1);
    case 'D5': return mopHands(st(KID_SPOT.bath, 0, {crouch: 0.12}), t, 1);
    case 'F1': {
      const c = st(KID_SPOT.shake, 90, {lookUp: 0.35});
      const bob = 0.05 * Math.sin((t - 655) * 0.9) * (t > 664 && t < 686 ? 1 : 0);
      return {...c, handR: k(add(SHAKE_P, [0, bob, 0]))};
    }
    case 'F2': {
      const c = st(KID_SPOT.read, towards(KID_SPOT.read, BOOK_P), {crouch: 0.06});
      const tap = 0.04 * Math.max(0, Math.sin((t - 691) * 0.5));
      return {...c, handR: k(add(BOOK_P, [0.08, 0.1 + tap, -0.08]))};
    }
    case 'G1': return st([0.4, 0, 0.4], 0);
    default: return null;
  }
};
// hands on the mop handle; the mop head sweeps side to side in front (phase 0 = still, 1 = mopping)
export const mopSweep = (t: number, on: number) => on * 0.32 * Math.sin((t - 400) * 0.32);
const mopHands = (c: Ctl, t: number, on: number): Ctl => {
  const f = yawDir(c.yaw);
  const s = yawDir(c.yaw + 90);
  const sw = mopSweep(t, on);
  return {
    ...c,
    handR: add(c.pelvis, add(add(mul(f, 0.32), mul(s, 0.06 + sw * 0.35)), [0, 0.42, 0])),
    handL: add(c.pelvis, add(add(mul(f, 0.4), mul(s, -0.02 + sw * 0.55)), [0, 0.12, 0])),
    headPitch: -22,
  };
};
// the mop (real space): handle from the top grip down through the lower hand to the floor
export const mopOf = (t: number, kidJ: J): {top: V; head: V} | null => {
  const {id} = shotAt(t);
  if (id === 'D1' && t < MOP_CATCH) {
    // thrown in from the right: an arc that lands in the hands
    const u = u01(t, 380, MOP_CATCH);
    if (t < 380) return null;
    const hands = mul(kidJ.haR, KS);
    const start: V = [3.4, 2.3, 0.2];
    const p = add(lerp3(start, hands, u), [0, 1.1 * Math.sin(u * Math.PI), 0]);
    const spin = (1 - u) * 5;
    return {top: add(p, [0.45 * Math.cos(spin), 0.5 * Math.sin(spin) + 0.2, 0]), head: add(p, [-0.45 * Math.cos(spin), -0.5 * Math.sin(spin) - 0.6, 0])};
  }
  if (id[0] === 'D' && t < SLIP + 2) {
    const a = mul(kidJ.haR, KS);
    const b = mul(kidJ.haL, KS);
    const dir = norm(add(b, mul(a, -1)));
    const toFloor = b[1] / Math.max(0.2, -dir[1]);
    return {top: add(a, mul(dir, -0.25)), head: add(b, mul(dir, Math.min(1.4, toFloor)))};
  }
  if (id === 'D5') {
    // flies off on the slip and clatters down
    const u = t - SLIP - 2;
    const p0: V = [0.7, 0.6, 1.1];
    const fall = Math.max(0, 0.6 + 2.6 * (u / 30) - 9 * (u / 30) ** 2);
    const ang = Math.min(1.45, u * 0.12);
    const c: V = [p0[0] + 0.025 * Math.min(u, 20), fall, p0[2] + 0.02 * Math.min(u, 20)];
    const d: V = [Math.sin(ang) * 0.75, Math.cos(ang) * 0.75, 0];
    return {top: add(c, d), head: add(c, mul(d, -1))};
  }
  return null;
};
export const kidSim = simulate({
  dim: KID, frames: N,
  keyCtl: (t) => kidCtl(t) ?? standCtl(k(KID_SPOT.gate), 0, {h: KH, t}),
  keyJ: (t) => {
    const id = shotAt(t).id;
    if (id === 'F3' || id === 'F4') {
      const j = benchPose(t);
      // the bar locking out on PRESS: a small squash and settle
      return t >= W.press && t < W.press + 6 ? squashJ(j, [0.96, 0.98, 1.03, 1.02, 1.01, 1][t - W.press]) : j;
    }
    if (id === 'C2') return null;
    return null;
  },
  isKeyed: (t) => !(t >= SLIP && t < 527),
  hits: [{f: SLIP, vel: [0, 3.4, 1.2], axis: [1, 0, 0], spin: -6.5}],
  getups: [],
  resets: [527],
  gravity: 16 / KS,
});
export const kidJ = kidSim.at;
export const kidVisible = (f: number) => {
  const id = shotAt(f).id;
  return ['B1', 'B2', 'B3', 'C1', 'C2', 'C3', 'C4', 'D1', 'D2', 'D3', 'D4', 'D5', 'F1', 'F2', 'F3', 'F4'].includes(id);
};
// E1: the kid seen from behind in the foreground, looking up at the roommate
export const kidE1 = (t: number): J => biped(KID, standCtl(k([-0.4, 0, 1.75]), 150, {h: KH, t, lookUp: 0.6}));

// ---------------------------------------------------------------- growing up (G1): the kid becomes the man in the jacket
export const GROW = [W.grew + 2, W.grew + 14] as const;
export const growK = (t: number) => smooth(u01(t, GROW[0], GROW[1]));
export const GROW_AT: V = [0.4, 0, 0.4];
const lerpDim = (a: Dim, b: Dim, u: number): Dim => Object.fromEntries(Object.keys(a).map((key) => [key, lerp((a as never)[key], (b as never)[key], u)])) as Dim;
export const growPose = (t: number): {j: J; s: number; c: V; adult: boolean} => {
  const u = growK(t);
  const dim = lerpDim(KID, ADULT, u);
  const s = lerp(KS, 1, u);
  const c = standCtl(GROW_AT, 0, {h: lerp(KH, 1, u), t, lookUp: 0.3 * (1 - u), thumb: smooth(u01(t, GROW[1] + 3, GROW[1] + 9))});
  return {j: biped(dim, c), s, c: GROW_AT, adult: t >= W.grew + 7};
};

// ---------------------------------------------------------------- the roommate, in roommate space
export const RM_SPOT = {door: [2.2, 0, -2.72] as V, wall: [1.85, 0, -2.45] as V, front: [1.5, 0, -1.7] as V, shake: [1.6, 0, -0.6] as V, bed: [-2.38, 0, -1.0] as V, spot: [0.2, 0, -1.4] as V};
const rmCtl = (t: number): Ctl | null => {
  const {id} = shotAt(t);
  const st = (p: V, yaw: number, o: Parameters<typeof standCtl>[2] = {}) => standCtl(r(p), yaw, {t, ...o});
  switch (id) {
    case 'E1': {
      const c = st(RM_SPOT.door, towards(RM_SPOT.door, [0.35, 0, 1.5]), {lookUp: -0.25});
      return {...c, handL: r([2.75, 1.45, -2.78])}; // a hand on the door frame
    }
    case 'E2': return st(RM_SPOT.wall, -12, {lookUp: -0.15, headYaw: -10});
    case 'E3': return st(RM_SPOT.wall, -12, {lookUp: -0.1, headYaw: 8});
    case 'E4': {
      const c = st(RM_SPOT.front, 0, {});
      const f = yawDir(0);
      const book = add(r(RM_SPOT.front), add(mul(f, 0.42), [0, 1.12, 0]));
      return {...c, handR: add(book, [0.17, -0.05, 0]), handL: add(book, [-0.17, -0.05, 0]), headPitch: -14};
    }
    case 'F1': {
      const c = st(RM_SPOT.shake, 270, {lookUp: -0.35});
      const bob = 0.05 * Math.sin((t - 655) * 0.9) * (t > 664 && t < 686 ? 1 : 0);
      return {...c, handR: r(add(SHAKE_P, [0, bob, 0]))};
    }
    case 'F2': {
      // sitting on the bed edge, the book open in both hands
      const p = r(RM_SPOT.bed);
      const pel: V = add(p, [0, 0.5 / RS, 0]);
      const b = r(BOOK_P);
      return {
        pelvis: pel, yaw: 90, lean: norm([0.25, 1, 0]), headPitch: -24,
        handR: add(b, [-0.05, -0.02, 0.17]), handL: add(b, [-0.05, -0.02, -0.17]),
        footR: add(p, [0.55, 0.09, 0.17]), footL: add(p, [0.5, 0.09, -0.17]),
      };
    }
    case 'F3': case 'F4': {
      const c = st(RM_SPOT.spot, 35, {crouch: 0.15, lookUp: -0.6});
      const bar = barCenter(t);
      const hover = t >= W.press ? 0.18 : 0.08;
      return {...c, handR: r(add(bar, [0.32, hover, 0])), handL: r(add(bar, [-0.32, hover, 0])), headPitch: -40};
    }
    default: return null;
  }
};
export const rmJ = (t: number): J | null => {
  const c = rmCtl(t);
  return c ? biped(RMD, c) : null;
};
export const barCenter = (t: number): V => {
  const j = kidJ(t);
  return mul(add(mul(j.haR, 0.5), mul(j.haL, 0.5)), KS);
};

// ---------------------------------------------------------------- grown-up Jensen (adult scale), real space
export const LOBBY_WALK = [[0.35, 0, -3.8] as V, [0.35, 0, 1.2] as V] as const;
export const SIDEWALK: V = [0.55, 0, 7.0];
export const MOP_RISE = [909, 924] as const;
const jenCtl = (t: number): Ctl | null => {
  const {id} = shotAt(t);
  switch (id) {
    case 'A1': return carry(walk(LOBBY_WALK[0], LOBBY_WALK[1], 0, 59, t));
    case 'A2': {
      const w = carry(walk([0.35, 0, 4.4], SIDEWALK, 59, 84, t));
      const turn = smooth(u01(t, 84, 94));
      return {...w, yaw: w.yaw + 25 * turn, headYaw: 55 * turn};
    }
    case 'G2': return standCtl([0, 0, -2.2], 0, {t, thumb: smooth(u01(t, W.nvidia2, W.nvidia2 + 6))});
    case 'H1': {
      const c = carry(standCtl(SIDEWALK, 8, {t}));
      const look = smooth(u01(t, W.left2 - 6, W.left2 + 4)) * (1 - smooth(u01(t, 893, 903)));
      return {...c, yaw: 8 + 22 * look, headYaw: 60 * look};
    }
    case 'H2': {
      // the box held on the left forearm, the right hand pulls the mop up out of it
      const c = standCtl(SIDEWALK, 8, {t, lookUp: -0.25});
      const bx = h2Box(c);
      const u = smooth(u01(t, MOP_RISE[0], MOP_RISE[1]));
      return {...c, handL: add(bx, [-0.22, -0.12, 0.05]), handR: add(bx, [0.02, 0.2 + 0.55 * u, 0.02])};
    }
    case 'H3': {
      const c = standCtl(SIDEWALK, 8, {t, thumb: smooth(u01(t, W.worse - 4, W.worse + 2))});
      return {...c, handL: add(c.pelvis, [-0.34, 0.28, 0.12])};
    }
    default: return null;
  }
};
const h2Box = (c: Ctl): V => add(c.pelvis, add(mul(yawDir(c.yaw + 90), 0.3), add(mul(yawDir(c.yaw), 0.3), [0, 0.02, 0])));
export const jenJ = (t: number): J | null => {
  const c = jenCtl(t);
  return c ? biped(ADULT, c) : null;
};
export const jenBox = (t: number): V | null => {
  const {id} = shotAt(t);
  const c = jenCtl(t);
  if (!c) return null;
  if (id === 'H2') return h2Box(c);
  if (id === 'A1' || id === 'A2' || id === 'H1') return boxAt(c);
  if (id === 'H3') return [SIDEWALK[0] + 0.62, 0.21, SIDEWALK[2] + 0.1]; // on the ground beside him
  return null;
};
// the mop in the last two shots (real space)
export const jenMop = (t: number, j: J): {top: V; head: V} | null => {
  const {id} = shotAt(t);
  if (id === 'H2') {
    if (t < MOP_RISE[0]) return null;
    const bx = jenBox(t)!;
    const u = smooth(u01(t, MOP_RISE[0], MOP_RISE[1]));
    const top = j.haR;
    return {top: add(top, [0, 0.15, 0]), head: add(bx, [0.05, 0.17 + 0.35 * smooth(u01(t, 916, 926)), 0.02])};
    void u;
  }
  if (id === 'H3') {
    // held upright like a staff: mop head on the ground
    const hnd = j.haL;
    return {top: add(hnd, [0, 0.35, 0]), head: [hnd[0] - 0.05, 0.02, hnd[2] + 0.05]};
  }
  return null;
};

// ---------------------------------------------------------------- the gate, the suitcase
export const gateOpen = (t: number) => {
  if (t < W.nope + 1) return 0;
  const u = (t - W.nope - 1) / 6;
  if (u < 1) return 78 * u * u;
  return 78 - 9 * Math.exp(-(t - W.nope - 7) * 0.25) * Math.cos((t - W.nope - 7) * 1.3);
};
export const suitcaseAt = (t: number, j: J): V | null => {
  const {id} = shotAt(t);
  if (!['B1', 'B2', 'B3', 'C1', 'C2', 'C3', 'C4'].includes(id)) return null;
  const hand = mul(j.haL, KS);
  if (id === 'C4' && t >= DROP) {
    const u = t - DROP;
    const y = Math.max(0.17, hand[1] - 0.2 - 0.5 * 16 * (u / 30) ** 2);
    const bounce = u > 6 && u < 10 ? 0.04 * Math.sin((u - 6) * 0.8) : 0;
    return [hand[0], y + bounce, hand[2]];
  }
  return add(hand, [0, -0.2, 0]);
};

// ---------------------------------------------------------------- who is the hero actor (qc.ts)
export const heroActor = (f: number): J | null => {
  const {id} = shotAt(f);
  if (id === 'G1') {
    const g = growPose(f);
    return mapJ(g.j, (p) => [g.c[0] + (p[0] - g.c[0]) * g.s, p[1] * g.s, g.c[2] + (p[2] - g.c[2]) * g.s], (d) => d);
  }
  if (id[0] === 'E') {
    const j = rmJ(f);
    return j ? mapJ(j, (p) => mul(p, RS), (d) => d) : null;
  }
  if (kidVisible(f)) return mapJ(kidJ(f), (p) => mul(p, KS), (d) => d);
  const j = jenJ(f);
  return j;
};
export const RAGDOLL: [number, number][] = [[SLIP, 527], [731, 787]]; // the slip, and the body lying on the bench
export const OFF_OK: [number, number][] = [[239, 252]];

// ---------------------------------------------------------------- flashes: silhouette on NOPE and on growing up, x-ray on PRESS
export const FLASHES = [
  {f: W.nope, kind: 'flash' as const},
  {f: W.press, kind: 'xray' as const},
  {f: W.grew + 7, kind: 'flash' as const},
];
export const flashAt = (f: number) => {
  for (const s of FLASHES) {
    const kk = f - s.f;
    if (kk >= 0 && kk <= 3) {
      if (s.kind === 'flash') return {mode: kk < 1 ? ('flash' as const) : ('normal' as const), k: kk, tint: [0, 0.5, 0.25, 0.1][kk]};
      return {mode: kk < 2 ? ('xray' as const) : ('normal' as const), k: kk, tint: [0, 0, 0.35, 0.15][kk]};
    }
  }
  return {mode: 'normal' as const, k: 0, tint: 0};
};

// ---------------------------------------------------------------- cameras
type C = Cam;
const camLerp = (a: C, b: C, kk: number): C => ({pos: lerp3(a.pos, b.pos, kk), target: lerp3(a.target, b.target, kk), roll: lerp(a.roll, b.roll, kk), fov: lerp(a.fov, b.fov, kk)});
export const camBase = (f: number): C => {
  const {id, start} = shotAt(f);
  const t = f - start;
  switch (id) {
    case 'A1': { // low dutch inside the lobby: he walks at the lens with the box, NVIDIA on the wall behind him
      const z = lerp(LOBBY_WALK[0][2], LOBBY_WALK[1][2], u01(f, 0, 59));
      return camLerp({pos: [1.5, 0.55, 3.4], target: [0.2, 1.7, -3.5], roll: -8, fov: 56}, {pos: [1.35, 0.6, 3.3], target: [0.3, 1.55, z - 1.5], roll: -6, fov: 52}, smooth(t / 59));
    }
    case 'A2': // the sidewalk: he comes out of the glass doors and looks back
      return camLerp({pos: [3.2, 1.0, 11.6], target: [0.4, 1.9, 4.6], roll: 4, fov: 50}, {pos: [2.8, 1.05, 11.0], target: [0.5, 1.6, 5.6], roll: 3, fov: 48}, smooth(t / 36));
    case 'B1': // worm's-eye on the kid with his suitcase
      return {pos: [0.85, 0.32, 5.55], target: [0.05, 1.05, 3.1], roll: 8, fov: 56};
    case 'B2': // side two-shot: the kid dreams, the gate behind
      return camLerp({pos: [2.6, 0.95, 5.0], target: [0, 0.95, 2.6], roll: -3, fov: 52}, {pos: [2.3, 0.95, 4.8], target: [0, 1.0, 2.8], roll: -2, fov: 50}, smooth(t / 48));
    case 'B3': // push in on the smug face, thumbs up
      return camLerp({pos: [0.55, 1.0, 5.3], target: [0, 1.05, 3.2], roll: 3, fov: 46}, {pos: [0.4, 1.06, 4.75], target: [0, 1.08, 3.2], roll: 4, fov: 42}, smooth(t / 43));
    case 'C1': // reverse: behind the kid, the gate clangs open, the dorm on the hill
      return {pos: [1.1, 1.05, 7.0], target: [0, 2.1, -3], roll: 6, fov: 54};
    case 'C2': // crane down the hill: a tiny kid walks in
      return camLerp({pos: [5.5, 7.5, 9.5], target: [0, 0.8, -3.5], roll: 0, fov: 54}, {pos: [4.2, 4.0, 7.5], target: [0, 1.2, -4.5], roll: 0, fov: 52}, smooth(t / 72));
    case 'C3': // under the sign
      return {pos: [0.5, 0.7, 8.4], target: [0.0, 2.35, 0], roll: 5, fov: 54};
    case 'C4': // close on the scared face, the dorm behind
      return camLerp({pos: [0.45, 1.05, 1.55], target: [0, 1.02, -1.0], roll: -4, fov: 48}, {pos: [0.35, 1.05, 1.15], target: [0, 1.03, -1.0], roll: -5, fov: 46}, smooth(t / 35));
    case 'D1': // the bathroom: the mop flies into his hands
      return {pos: [0.6, 1.0, 3.9], target: [0.6, 1.1, 0.3], roll: -3, fov: 56};
    case 'D2': // wide along the stalls
      return camLerp({pos: [4.4, 1.7, 3.8], target: [-0.6, 1.0, -0.8], roll: 2, fov: 58}, {pos: [4.0, 1.6, 3.4], target: [-0.4, 1.0, -0.8], roll: 2, fov: 56}, smooth(t / 33));
    case 'D3': // EVERY: high corner looking down past the wall sign
      return {pos: [1.5, 2.5, 4.0], target: [0.75, 1.55, -2.0], roll: -5, fov: 60};
    case 'D4': // SINGLE: on the wet floor
      return {pos: [-1.5, 0.25, 2.6], target: [0.6, 1.0, -0.6], roll: 8, fov: 58};
    case 'D5': // DAY.: the slip, low from the side
      return {pos: [2.9, 0.55, 2.9], target: [0.35, 0.7, 0.6], roll: -8, fov: 56};
    case 'E1': // behind the kid: the roommate fills the doorway
      return {pos: [1.25, 0.42, 2.2], target: [2.1, 1.65, -2.7], roll: 8, fov: 56};
    case 'E2': // "17" on the wall
      return {pos: [0.0, 1.4, 1.6], target: [1.5, 1.75, -2.6], roll: -3, fov: 54};
    case 'E3': // push in: tattoos, scars
      return camLerp({pos: [2.0, 1.8, -0.4], target: [1.85, 1.75, -2.45], roll: 3, fov: 50}, {pos: [2.05, 1.95, -1.0], target: [1.85, 1.9, -2.45], roll: 4, fov: 46}, smooth(t / 56));
    case 'E4': // the book upside down
      return {pos: [1.9, 1.5, 1.1], target: [1.5, 1.45, -1.7], roll: -4, fov: 50};
    case 'F1': // the deal: side two-shot, the handshake
      return {pos: [1.1, 0.8, 2.9], target: [1.1, 1.2, -0.6], roll: -6, fov: 54};
    case 'F2': // reading lesson on the bed
      return {pos: [-0.3, 1.05, 1.9], target: [-2.0, 0.95, -1.0], roll: 4, fov: 52};
    case 'F3': // bench press, side low
      return {pos: [1.7, 1.6, 1.45], target: [0.75, 0.75, -0.8], roll: 4, fov: 52};
    case 'F4': // PRESS: worm's-eye from the bench's foot
      return {pos: [2.5, 1.25, -1.6], target: [0.75, 0.75, -0.45], roll: 8, fov: 52};
    case 'G1': { // he grows up: the camera tilts up with him
      const u = growK(f);
      return {pos: [0.7, lerp(1.0, 1.35, u), lerp(3.2, 4.1, u)], target: [0.4, lerp(0.95, 1.4, u), 0.4], roll: 3, fov: 52};
    }
    case 'G2': // he built Nvidia: low, the wall word over his head
      return camLerp({pos: [0.7, 0.55, 1.1], target: [0.05, 2.5, -4], roll: -6, fov: 58}, {pos: [0.6, 0.6, 0.8], target: [0.05, 2.45, -4], roll: -5, fov: 56}, smooth(t / 30));
    case 'H1': // outside again with the box
      return camLerp({pos: [2.2, 0.9, 10.6], target: [0.5, 1.55, 6.6], roll: -4, fov: 50}, {pos: [1.9, 0.95, 10.2], target: [0.5, 1.5, 6.6], roll: -3, fov: 48}, smooth(t / 61));
    case 'H2': // the mop comes out of the box
      return {pos: [1.5, 1.0, 9.9], target: [0.7, 1.05, 7.0], roll: 3, fov: 52};
    default: // H3: push in, the punchline pose
      return camLerp({pos: [1.2, 1.2, 10.1], target: [0.5, 1.2, 7.0], roll: -3, fov: 52}, {pos: [1.0, 1.35, 9.4], target: [0.5, 1.3, 7.0], roll: -4, fov: 48}, smooth(t / 30));
  }
};
// every set-up drifts: a slow push toward its target over the shot (nothing stands still)
const shotLen = (f: number) => {
  const {start} = shotAt(f);
  const nx = SHOTS.find((s) => s[0] > start);
  return (nx ? nx[0] : N) - start;
};
export const camAt = (f: number): Cam & {shake: P2} => {
  const c0 = camBase(f);
  const {start} = shotAt(f);
  const c = {...c0, pos: lerp3(c0.pos, c0.target, 0.06 * smooth((f - start) / shotLen(f)))};
  let sx = 0;
  let sy = 0;
  for (const s of FLASHES) {
    const kk = f - s.f;
    if (kk >= 0 && kk < 10) {
      const amp = (s.kind === 'xray' ? 20 : 26) * Math.pow(0.7, kk);
      sx += amp * Math.cos(kk * 2.3 + s.f);
      sy += amp * Math.sin(kk * 2.9 + 1);
    }
  }
  for (const l of kidSim.landings) {
    const kk = f - l.f;
    if (kk >= 0 && kk < 8) sy += 24 * Math.pow(0.65, kk) * (kk % 2 ? -1 : 1);
  }
  // the mop smacks into his hands
  const km = f - MOP_CATCH;
  if (km >= 0 && km < 6) sy += 10 * Math.pow(0.6, km) * (km % 2 ? -1 : 1);
  void clamp;
  return {...c, shake: [sx, sy]};
};
export const capY = (f: number) => {
  const id = shotAt(f).id;
  if (id === 'B3' || id === 'C4' || id === 'E3' || id === 'H3') return 1700;
  return 1500;
};
