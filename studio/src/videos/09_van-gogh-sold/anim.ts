// How many paintings did Van Gogh sell while he was alive? (video 09): choreography only (pure functions of the frame).
// Sets (each shot draws one): the 2026 auction room, the 1890 wheat field (and the same field in spring with chestnut
// trees), Vincent's yellow studio. Two people: Vincent ("you" as Van Gogh) and the auctioneer. Word frames: words.py
// small.en on take 1 at 1.1x (vo/words.json).
import {Cam, Ctl, Dim, J, P2, V, add, biped, clamp, lerp, lerp3, mul, norm, smooth, sub, yawDir} from '../../lib/rig/core';
import {simulate, squashJ, standCtl, u01} from '../../lib/rig/motion';

export const N = 1000;
export const W = {
  van: 0, sold: 25, n190: 39, million: 64, dollars: 80, so: 109, sell: 140, alive: 152, hundreds: 183, right: 190,
  nope: 218, one: 263, one2: 310, know: 329, name: 338, the: 361, red: 365, vineyard: 372, n400: 403, francs: 414,
  meanwhile: 452, painted: 472, n860: 489, his: 539, brother: 545, theo: 553, paid: 564, bills: 578,
  and: 610, record: 624, chestnut: 650, trees: 659, n1890: 685, it: 727, beat: 729, n70: 755, million2: 770,
  so2: 807, van2: 818, bad: 840, selling: 849, he: 858, was: 868, just: 887, n136: 898, years: 943, early: 959,
};
export const WORDS: [number, string][] = [
  [0, 'A'], [4, 'VAN'], [9, 'GOGH'], [17, 'JUST'], [25, 'SOLD'], [33, 'FOR'], [39, '$190'], [64, 'MILLION'], [80, 'DOLLARS.'],
  [109, 'SO'], [115, 'HOW'], [122, 'MANY'], [125, 'PAINTINGS'], [133, 'DID'], [137, 'HE'], [140, 'SELL'], [145, 'WHILE'], [148, 'HE'], [151, 'WAS'], [152, 'ALIVE?'],
  [183, 'HUNDREDS,'], [190, 'RIGHT?'], [218, 'NOPE.'], [263, 'ONE.'],
  [310, 'ONE'], [322, 'THAT'], [326, 'WE'], [329, 'KNOW'], [333, 'BY'], [338, 'NAME.'], [361, 'THE'], [365, 'RED'], [372, 'VINEYARD.'], [403, '400'], [414, 'FRANCS.'],
  [452, 'MEANWHILE,'], [468, 'HE'], [472, 'PAINTED'], [478, 'MORE'], [484, 'THAN'], [489, '860.'],
  [539, 'HIS'], [545, 'BROTHER'], [553, 'THEO'], [564, 'PAID'], [572, 'HIS'], [578, 'BILLS.'],
  [610, 'AND'], [617, 'THE'], [620, 'NEW'], [624, 'RECORD?'], [650, 'CHESTNUT'], [659, 'TREES,'], [673, 'PAINTED'], [679, 'IN'], [685, '1890.'],
  [727, 'IT'], [729, 'BEAT'], [733, 'HIS'], [737, 'OLD'], [741, 'RECORD'], [748, 'BY'], [755, '70'], [770, 'MILLION.'],
  [807, 'SO'], [818, 'VAN'], [826, 'GOGH'], [832, "WASN'T"], [840, 'BAD'], [844, 'AT'], [849, 'SELLING.'],
  [858, 'HE'], [868, 'WAS'], [887, 'JUST...'], [898, '136'], [943, 'YEARS'], [959, 'EARLY.'],
];

// ---------------------------------------------------------------- shots and sets
export type ShotId = 'A1' | 'A2' | 'B1' | 'B2' | 'B3' | 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'D1' | 'D2' | 'E1' | 'E2' | 'F1' | 'F2' | 'F3' | 'G1' | 'G2' | 'H1' | 'H2' | 'H3';
export const SHOTS: [number, ShotId][] = [
  [0, 'A1'], [W.n190, 'A2'], [W.so, 'B1'], [W.sell, 'B2'], [W.hundreds, 'B3'], [W.nope, 'C1'], [W.one, 'C2'], [W.one2, 'C3'], [W.the, 'C4'], [W.n400, 'C5'],
  [W.meanwhile, 'D1'], [W.n860, 'D2'], [W.his, 'E1'], [W.paid, 'E2'], [W.and, 'F1'], [W.chestnut, 'F2'], [W.n1890, 'F3'], [W.it, 'G1'], [W.n70, 'G2'],
  [W.so2, 'H1'], [W.he, 'H2'], [W.n136, 'H3'],
];
export const shotAt = (f: number) => {
  let r = SHOTS[0];
  for (const s of SHOTS) if (f >= s[0]) r = s;
  return {id: r[1], start: r[0]};
};
export type SetId = 'auction' | 'field' | 'orchard' | 'studio';
export const setOf = (id: ShotId): SetId => {
  if (id === 'A1' || id === 'A2' || id === 'F1' || id === 'G1' || id === 'G2' || id === 'H3') return 'auction';
  if (id === 'F2' || id === 'F3') return 'orchard';
  if (id[0] === 'D' || id[0] === 'E') return 'studio';
  return 'field';
};

// ---------------------------------------------------------------- the people
export const YOU: Dim = {hipW: 0.12, shW: 0.22, spine: 0.6, neck: 0.12, headR: 0.25, uArm: 0.3, fArm: 0.28, thigh: 0.38, shin: 0.36};
const towards = (from: V, to: V) => (Math.atan2(to[0] - from[0], to[2] - from[2]) * 180) / Math.PI;

// the field: Vincent at the origin facing +z (yaw 20), the easel in front of him to the right, its canvas turned to him
export const V0: V = [0, 0, 0];
export const VYAW = 20;
export const EASEL: V = [0.58, 0, 0.72];
export const CANVAS_C: V = [0.58, 1.3, 0.72];
export const CANVAS_N: V = norm([-0.58, 0, -0.72]); // the painted face looks at Vincent
// the orchard (F2/F3): he paints the chestnut trees, easel turned the other way
export const OYAW = 200;
export const O_EASEL: V = [-0.5, 0, -0.65];
export const O_CANVAS_C: V = [-0.5, 1.3, -0.65];
export const O_CANVAS_N: V = norm([0.5, 0, 0.65]);
// the studio: he stands by the tower of canvases
export const S0: V = [0.2, 0, 0.4];
export const TOWER: V = [1.25, 0, -0.55];
export const SLAB = 0.075; // thickness of one canvas in the tower
// the auction room
export const PODIUM: V = [1.3, 0, -0.9];
export const AUCT: V = [1.3, 0, -1.5];
export const PAINT_C: V = [-0.9, 1.65, -1.25]; // the record painting on its easel, facing +z
export const OLD_C: V = [-2.75, 1.5, -1.6]; // the old record (2022) beside it
export const H3_SPOT: V = [0.15, 0, 0.55];

// a painting stroke: the brush hand dabs at the canvas (phase from t)
const paintHands = (c: Ctl, t: number, cc: V, n: V): Ctl => {
  const f = yawDir(c.yaw);
  const s = yawDir(c.yaw + 90);
  const dab = Math.max(0, Math.sin(t * 0.55));
  const sweep = 0.1 * Math.sin(t * 0.13);
  const brush = add(add(cc, mul(n, 0.3 - 0.06 * dab)), add(mul(s, sweep), [0, 0.06 * Math.sin(t * 0.21), 0]));
  return {...c, handR: brush, handL: add(c.pelvis, add(add(mul(f, 0.28), mul(s, -0.27)), [0, 0.24, 0]))};
};
// a canvas held in both hands in front of the belly (below the face)
export const HOLD = {fwd: 0.42, up: 0.36};
const holdHands = (c: Ctl, w = 0.34): Ctl => {
  const f = yawDir(c.yaw);
  const s = yawDir(c.yaw + 90);
  const ctr = add(c.pelvis, add(mul(f, HOLD.fwd), [0, HOLD.up, 0]));
  return {...c, handR: add(ctr, mul(s, w)), handL: add(ctr, mul(s, -w))};
};
export const heldCanvas = (j: J): {c: V; n: V; x: V} => {
  const c = lerp3(j.haR, j.haL, 0.5);
  const x = norm(sub(j.haR, j.haL));
  const n = norm([j.toe[0], 0, j.toe[2]]);
  return {c: add(c, [0, 0.0, 0.0]), n, x};
};
// cupped hands in front of the waist (the coins)
const cupHands = (c: Ctl): Ctl => {
  const f = yawDir(c.yaw);
  const s = yawDir(c.yaw + 90);
  const ctr = add(c.pelvis, add(mul(f, 0.4), [0, 0.34, 0]));
  return {...c, handR: add(ctr, mul(s, 0.08)), handL: add(ctr, mul(s, -0.08))};
};
export const COINS = [W.n400 + 2, W.n400 + 7, W.n400 + 12, W.n400 + 17]; // landing frames of the four coins
export const ENV_FROM = 547;
export const HIT = W.paid + 1; // Theo's envelope smacks into his face

const vinCtl = (t: number): Ctl => {
  const {id} = shotAt(t);
  const st = (p: V, yaw: number, o: Parameters<typeof standCtl>[2] = {}) => standCtl(p, yaw, {t, ...o});
  switch (id) {
    case 'B1': case 'B2': return paintHands(st(V0, VYAW, {headYaw: 6 * Math.sin(t * 0.07)}), t, CANVAS_C, CANVAS_N);
    case 'B3': {
      const th = smooth(u01(t, W.right - 4, W.right + 3));
      const c = paintHands(st(V0, VYAW - 25 * smooth(u01(t, 183, 192))), t, CANVAS_C, CANVAS_N);
      const up = st(V0, VYAW - 25 * smooth(u01(t, 183, 192)), {thumb: 1});
      return {...c, handR: lerp3(c.handR, up.handR, th)};
    }
    case 'C1': return holdHands(st(V0, VYAW, {flinch: smooth(u01(t, W.nope, W.nope + 3)) * (1 - smooth(u01(t, W.nope + 8, W.nope + 20)))}));
    case 'C2': return holdHands(st(V0, VYAW, {lookUp: 0.1}));
    case 'C3': case 'C4': return holdHands(st(V0, VYAW, {lookUp: -0.05}));
    case 'C5': {
      const c = cupHands(st(V0, VYAW, {}));
      const look = smooth(u01(t, COINS[3] + 2, COINS[3] + 10));
      return {...c, headPitch: -6 - 30 * smooth(u01(t, W.n400, W.n400 + 5)) + 20 * look};
    }
    case 'D1': return st(S0, 0, {headYaw: 30 * smooth(u01(t, 470, 486))});
    case 'D2': return st(S0, 15, {lookUp: 0.15 + 0.6 * smooth(u01(t, 492, 520)), headYaw: 25});
    case 'E1': case 'E2': return st(S0, 10 - 80 * smooth(u01(t, 541, 552)), {lookUp: 0.05});
    case 'F2': case 'F3': return paintHands(st(V0, OYAW, {lookUp: 0.25}), t, O_CANVAS_C, O_CANVAS_N);
    case 'H1': return holdHands(st(V0, VYAW, {}));
    case 'H2': return holdHands(st(V0, VYAW, {}));
    case 'H3': {
      const c = holdHands(st(H3_SPOT, 0, {}));
      const th = smooth(u01(t, W.early - 3, W.early + 4));
      const up = st(H3_SPOT, 0, {thumb: 1});
      return {...c, handR: lerp3(c.handR, up.handR, th)};
    }
    default: return st(V0, VYAW);
  }
};
export const sim = simulate({
  dim: YOU, frames: N,
  keyCtl: vinCtl,
  keyJ: () => null,
  isKeyed: (t) => !(t >= HIT && t < W.and),
  hits: [{f: HIT, vel: [3.0, 2.6, -1.2], axis: [0.3, 0, -1], spin: -7}],
  getups: [],
  resets: [W.and],
});
export const youJ = sim.at;
export const vinVisible = (f: number) => {
  const id = shotAt(f).id;
  return !['A1', 'A2', 'F1', 'G1', 'G2'].includes(id);
};
// the canvas in his hands (C1..C4, H1..H3): the Red Vineyard; null when he is not holding one
export const heldArt = (f: number): 'vineyard' | null => {
  const id = shotAt(f).id;
  return ['C1', 'C2', 'C3', 'C4', 'H1', 'H2', 'H3'].includes(id) ? 'vineyard' : null;
};
// in H3 the right hand lets go for the thumbs-up: the canvas then hangs from the left hand
export const heldBy = (f: number) => (shotAt(f).id === 'H3' && f >= W.early - 3 ? 'left' : 'both');

// how much of the field painting is painted (0..1): strokes appear while he dabs
export const paintProgress = (f: number) => clamp(0.35 + (f - W.so) / 240);
export const orchardProgress = (f: number) => clamp(0.4 + (f - W.chestnut) / 90);

// ---------------------------------------------------------------- the auctioneer
export const SLAMS = [W.sold, W.beat];
const gavelCtl = (t: number): Ctl => {
  const c = standCtl(AUCT, 0, {t, lookUp: -0.08});
  const top = PODIUM[1] + 1.12;
  let y = top + 0.12;
  let fwd = 0.45;
  for (const s of SLAMS) {
    if (t >= s - 16 && t < s) {
      const up = smooth(u01(t, s - 16, s - 4));
      const down = u01(t, s - 4, s);
      y = top + 0.12 + 0.55 * up - 0.67 * (0.3 * down + 0.7 * down ** 2.4);
      fwd = 0.45 - 0.1 * up + 0.12 * down;
    } else if (t >= s && t < s + 8) {
      y = top + 0.02 + 0.1 * smooth(u01(t, s + 2, s + 8));
    }
  }
  return {...c, handR: [AUCT[0] + 0.22, y, AUCT[2] + fwd], handL: [AUCT[0] - 0.3, top - 0.08, AUCT[2] + 0.38]};
};
export const auctJ = (t: number): J => {
  const j = biped(YOU, gavelCtl(t));
  for (const s of SLAMS) if (t >= s && t < s + 6) return squashJ(j, [0.95, 0.97, 1.02, 1.01, 1, 1][t - s]);
  return j;
};
// the gavel: handle from the fist, head forward of it (tilted down while it falls)
export const gavelOf = (j: J): {a: V; b: V; head: V} => {
  const h = j.haR;
  const d = norm(sub(h, j.elR));
  return {a: h, b: add(h, mul(d, 0.22)), head: add(h, mul(d, 0.26))};
};

// ---------------------------------------------------------------- props in motion
// Theo's envelope: in through the window, spinning, into his face at HIT
export const WINDOW: V = [-2.9, 1.5, 0.85]; // the open door: the letter comes in through it
export const envelopeAt = (f: number, face: V): {p: V; spin: number} | null => {
  if (f < ENV_FROM || f > HIT + 1) return null;
  const u = u01(f, ENV_FROM, HIT);
  const p = add(lerp3(WINDOW, face, u), [0, 0.5 * Math.sin(u * Math.PI), 0]);
  return {p, spin: (1 - u) * 9};
};
// banknotes and coins bursting out on the hit (seeded, deterministic)
const rnd = (s: number) => {
  const x = Math.sin(s * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const burst = (f: number, at: V): {p: V; a: number; coin: boolean}[] => {
  if (f < HIT || f >= W.and) return [];
  const t = (f - HIT) / 30;
  return Array.from({length: 14}, (_, i) => {
    const coin = i % 3 === 0;
    const v0: V = [(rnd(i) - 0.5) * 3.2, 1.6 + rnd(i + 9) * 2.2, (rnd(i + 3) - 0.3) * 2.6];
    const drag = coin ? 1 : 0.35;
    const g = coin ? 9.8 : 2.2;
    let y = at[1] + v0[1] * drag * t - 0.5 * g * t * t;
    if (y < 0.02) y = 0.02;
    const sway = coin ? 0 : 0.25 * Math.sin(t * 6 + i);
    return {p: [at[0] + v0[0] * drag * t + sway, y, at[2] + v0[2] * drag * t] as V, a: t * (coin ? 9 : 4) + i, coin};
  });
};
// the tower: slabs stacked over D1/D2; on the hit the top part topples
export const towerCount = (f: number) => {
  if (f < W.meanwhile) return 0;
  if (f < W.n860) return Math.round(4 + 14 * smooth(u01(f, W.meanwhile, W.n860)));
  return Math.round(18 + 42 * smooth(u01(f, W.n860, W.n860 + 34)));
};
export const TOPPLE_FROM = 34; // slabs above this index fall when he hits the tower
export const slabAt = (i: number, f: number): {p: V; rx: number; rz: number} => {
  const base: V = [TOWER[0] + (rnd(i * 3) - 0.5) * 0.08, SLAB * (i + 0.5), TOWER[2] + (rnd(i * 5) - 0.5) * 0.08];
  const fallStart = HIT + 3 + Math.max(0, 60 - i) * 0.15;
  if (i < TOPPLE_FROM || f < fallStart || f >= W.and) return {p: base, rx: 0, rz: (rnd(i) - 0.5) * 0.12};
  const t = (f - fallStart) / 30;
  const vx = 0.6 + rnd(i + 1) * 1.6;
  const vz = 0.4 + rnd(i + 2) * 1.2;
  const y = Math.max(0.04 + 0.05 * (i - TOPPLE_FROM) * 0.25, base[1] - 4.9 * t * t);
  const landed = y <= 0.04 + 0.05 * (i - TOPPLE_FROM) * 0.25 + 1e-3;
  const tl = landed ? Math.sqrt(Math.max(0, (base[1] - y) / 4.9)) : t;
  return {p: [base[0] + vx * tl, y, base[2] + vz * tl], rx: landed ? 0 : t * (2 + rnd(i) * 3), rz: landed ? (rnd(i) - 0.5) * 0.6 : t * 3 * (rnd(i + 7) - 0.5)};
};
// the old record (2022) tips off its easel when the gavel slams on BEAT... no: when "70" lands
export const OLD_TIP = W.n70 + 2;
export const oldTip = (f: number) => (f < OLD_TIP ? 0 : Math.min(90, 0.5 * 2600 * ((f - OLD_TIP) / 30) ** 2));

// ---------------------------------------------------------------- who carries each shot (qc.ts)
export const heroActor = (f: number): J | null => {
  const id = shotAt(f).id;
  if (id === 'A1' || id === 'G1') return auctJ(f);
  if (id === 'A2' || id === 'G2' || id === 'F1') return null;
  return youJ(f);
};
export const RAGDOLL: [number, number][] = [[HIT, W.and]];
export const OFF_OK: [number, number][] = [];

// ---------------------------------------------------------------- flashes: silhouette on each gavel slam, NOPE and the time jump; x-ray on the envelope
export const FLASHES = [
  {f: W.sold, kind: 'flash' as const},
  {f: W.nope, kind: 'flash' as const},
  {f: HIT, kind: 'xray' as const},
  {f: W.beat, kind: 'flash' as const},
  {f: W.n136, kind: 'flash' as const},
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
const shotLen = (f: number) => {
  const {start} = shotAt(f);
  const nx = SHOTS.find((s) => s[0] > start);
  return (nx ? nx[0] : N) - start;
};
export const camBase = (f: number): C => {
  const {id, start} = shotAt(f);
  const u = smooth((f - start) / shotLen(f));
  switch (id) {
    case 'A1': // low dutch from the seats: the painting on the left, the auctioneer and his gavel on the right
      return camLerp({pos: [0.25, 0.55, 4.9], target: [0.15, 1.6, -1.3], roll: -8, fov: 60}, {pos: [0.3, 0.62, 4.2], target: [0.2, 1.55, -1.3], roll: -6, fov: 58}, u);
    case 'A2': // the painting, the price above it
      return camLerp({pos: [-0.55, 1.75, 2.6], target: [-0.9, 2.25, -1.25], roll: 3, fov: 56}, {pos: [-0.6, 1.8, 2.15], target: [-0.9, 2.25, -1.25], roll: 4, fov: 56}, u);
    case 'B1': // 1890: worm's-eye in the wheat, Vincent at his easel, the swirling sky
      return camLerp({pos: [-1.1, 0.3, 3.2], target: [0.1, 1.35, 0.1], roll: 8, fov: 60}, {pos: [-1.0, 0.35, 2.9], target: [0.1, 1.35, 0.1], roll: 7, fov: 58}, u);
    case 'B2': // side two-shot: the brush on the canvas
      return camLerp({pos: [2.0, 1.8, -2.7], target: [0.15, 1.4, 0.3], roll: -3, fov: 58}, {pos: [1.85, 1.8, -2.5], target: [0.15, 1.4, 0.3], roll: -3, fov: 56}, u);
    case 'B3': // push in on the smug face: hundreds, right?
      return camLerp({pos: [-0.3, 1.6, 2.6], target: [0.05, 1.58, 0.0], roll: 3, fov: 46}, {pos: [-0.25, 1.62, 2.05], target: [0.05, 1.6, 0.0], roll: 4, fov: 44}, u);
    case 'C1': // NOPE: high and wide, one man and his canvases on an empty road
      return camLerp({pos: [3.4, 4.6, 6.2], target: [-0.2, 0.8, -0.4], roll: 0, fov: 54}, {pos: [3.1, 4.3, 5.7], target: [-0.2, 0.8, -0.4], roll: 0, fov: 54}, u);
    case 'C2': // ONE: low, the "1" standing in the wheat beside him
      return camLerp({pos: [0.6, 0.6, 3.9], target: [-0.3, 1.45, 0.0], roll: -6, fov: 56}, {pos: [0.55, 0.65, 3.5], target: [-0.3, 1.45, 0.0], roll: -5, fov: 56}, u);
    case 'C3': // ONE THAT WE KNOW BY NAME: medium, proud, canvas up
      return camLerp({pos: [-1.0, 1.25, 2.8], target: [0.0, 1.3, 0.1], roll: 3, fov: 50}, {pos: [-0.9, 1.3, 2.5], target: [0.0, 1.3, 0.1], roll: 3, fov: 50}, u);
    case 'C4': // THE RED VINEYARD: close on the canvas, his face peeking over it
      return camLerp({pos: [0.35, 1.3, 1.85], target: [0.12, 1.3, 0.2], roll: -3, fov: 52}, {pos: [0.3, 1.32, 1.6], target: [0.12, 1.32, 0.2], roll: -4, fov: 52}, u);
    case 'C5': // FOUR HUNDRED FRANCS: high, looking down into his hands as the coins drop
      return camLerp({pos: [-0.9, 2.5, 1.7], target: [0.05, 1.05, 0.25], roll: 4, fov: 50}, {pos: [-0.8, 2.35, 1.5], target: [0.05, 1.1, 0.25], roll: 5, fov: 48}, u);
    case 'D1': // the studio: canvases pile up
      return camLerp({pos: [-1.6, 1.3, 3.4], target: [0.6, 1.1, -0.3], roll: 3, fov: 56}, {pos: [-1.4, 1.3, 3.1], target: [0.6, 1.2, -0.3], roll: 3, fov: 56}, u);
    case 'D2': // EIGHT HUNDRED AND SIXTY: crane up the tower
      return camLerp({pos: [-1.4, 1.5, 4.0], target: [0.95, 2.9, -0.55], roll: -4, fov: 62}, {pos: [-1.6, 2.4, 4.6], target: [1.1, 4.0, -0.55], roll: -3, fov: 62}, smooth(u01(f, W.n860, W.n860 + 30)));
    case 'E1': // the letter flies in through the window
      return camLerp({pos: [1.3, 1.45, 3.6], target: [-0.6, 1.5, 0.1], roll: -4, fov: 60}, {pos: [1.2, 1.45, 3.35], target: [-0.5, 1.5, 0.1], roll: -4, fov: 60}, u);
    case 'E2': // PAID HIS BILLS: low side, he goes over into the tower
      return {pos: [-1.3, 0.6, 3.2], target: [0.8, 0.85, -0.3], roll: 8, fov: 62};
    case 'F1': // AND THE NEW RECORD?: push in on the painting
      return camLerp({pos: [0.3, 1.5, 4.2], target: [-0.5, 1.6, -1.3], roll: 2, fov: 54}, {pos: [-0.5, 1.65, 2.4], target: [-0.9, 1.65, -1.3], roll: 3, fov: 52}, u);
    case 'F2': // CHESTNUT TREES: spring, he paints the blossoms
      return camLerp({pos: [-2.6, 1.6, 2.6], target: [-0.2, 1.5, -0.6], roll: -3, fov: 56}, {pos: [-2.3, 1.7, 2.3], target: [-0.2, 1.6, -0.6], roll: -3, fov: 56}, u);
    case 'F3': // 1890: worm's-eye under the blossoms
      return camLerp({pos: [1.3, 0.3, -2.1], target: [-0.1, 1.75, 0.0], roll: 8, fov: 62}, {pos: [1.15, 0.32, -1.9], target: [-0.1, 1.8, 0.0], roll: 8, fov: 62}, u);
    case 'G1': // IT BEAT: the gavel from the side
      return {pos: [3.1, 1.35, 1.2], target: [1.1, 1.3, -1.1], roll: -5, fov: 54};
    case 'G2': // SEVENTY MILLION: wide, both paintings, the old one tips over
      return camLerp({pos: [-1.0, 1.4, 3.8], target: [-1.8, 1.45, -1.4], roll: 4, fov: 56}, {pos: [-1.1, 1.4, 3.4], target: [-1.8, 1.4, -1.4], roll: 5, fov: 56}, u);
    case 'H1': // SO VAN GOGH WASN'T BAD AT SELLING: wide behind, the road and the sky
      return camLerp({pos: [-2.6, 1.0, 3.4], target: [0.0, 1.3, 0.0], roll: -3, fov: 54}, {pos: [-2.3, 1.05, 3.0], target: [0.0, 1.3, 0.0], roll: -3, fov: 52}, u);
    case 'H2': // HE WAS JUST...: slow push to the face
      return camLerp({pos: [0.25, 1.55, 3.0], target: [0.05, 1.5, 0.0], roll: 2, fov: 48}, {pos: [0.2, 1.6, 2.3], target: [0.05, 1.55, 0.0], roll: 3, fov: 46}, u);
    default: // H3: he is in the auction room now, under 136 YEARS
      return camLerp({pos: [0.6, 1.1, 4.4], target: [-0.3, 1.75, -0.6], roll: -4, fov: 56}, {pos: [0.5, 1.2, 3.9], target: [-0.3, 1.75, -0.6], roll: -4, fov: 54}, u);
  }
};
export const camAt = (f: number): Cam & {shake: P2} => {
  const c = camBase(f);
  let sx = 0;
  let sy = 0;
  for (const s of FLASHES) {
    const kk = f - s.f;
    if (kk >= 0 && kk < 10) {
      const amp = (s.kind === 'xray' ? 24 : 28) * Math.pow(0.7, kk);
      sx += amp * Math.cos(kk * 2.3 + s.f);
      sy += amp * Math.sin(kk * 2.9 + 1);
    }
  }
  for (const l of sim.landings) {
    const kk = f - l.f;
    if (kk >= 0 && kk < 8) sy += 16 * Math.pow(0.6, kk) * (kk % 2 ? -1 : 1);
  }
  for (const cf of COINS) {
    const kk = f - cf;
    if (kk >= 0 && kk < 4) sy += 5 * Math.pow(0.5, kk) * (kk % 2 ? -1 : 1);
  }
  const kt = f - OLD_TIP - 5;
  if (kt >= 0 && kt < 8) sy += 14 * Math.pow(0.6, kt) * (kt % 2 ? -1 : 1);
  return {...c, shake: [sx, sy]};
};
export const capY = (f: number) => {
  const id = shotAt(f).id;
  if (id === 'B3' || id === 'H2') return 1720;
  return 1500;
};
// tiny helper for the drawing file
export const vinFace = (f: number) => {
  const id = shotAt(f).id;
  return {
    smug: id === 'B3' || id === 'C3' || (id === 'H3' && f >= W.years) || (id === 'D1' && f < 470),
    scared: (id === 'C1' && f < W.nope + 20) || (id === 'E1' && f > 553) || (id === 'E2' && f < HIT + 4),
    daze: (id === 'C5' && f > COINS[3] + 4) || (id === 'E2' && f > HIT + 10),
    lookUp: id === 'D2' || id === 'F2' || id === 'F3' || id === 'C2',
    thumbUp: (id === 'B3' && f >= W.right) || (id === 'H3' && f >= W.early),
  };
};
export const towardsYaw = towards;
