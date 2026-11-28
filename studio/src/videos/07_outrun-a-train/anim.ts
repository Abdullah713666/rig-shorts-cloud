// Can you outrun a train? (video 07): choreography only (pure functions of the frame).
// World: dry plains at dawn, a dead-straight railway along +x (rails at z = +-0.72), a gravel lane at z ~ 4.4 where "you"
// runs. The train (a locomotive + 6 cars) always moves +x; every set-up places it where its beat needs it (cuts hide the
// jumps). 100 m course: start line x = 0, finish line x = 100. Word frames from words.py (take 1).
import {Cam, Ctl, Dim, J, P2, V, add, biped, clamp, lerp, lerp3, mul, norm, smooth, yawDir} from '../../lib/rig/core';
import {lerpCtl, simulate, standCtl, u01} from '../../lib/rig/motion';

export const N = 903;
export const W = {
  can: 0, outrun: 8, train: 25, its: 49, huge: 58, looks: 82, slow: 94, so: 111, sprint: 127, ahead: 139, right: 165,
  wrong: 200, freight: 236, n55: 255, miles: 274, hour: 287, twice: 301, fast: 319, fastest: 336, human: 347, ever: 355,
  usain: 388, bolt: 395, near: 415, n27: 419,
  covers: 470, n100: 478, meters: 491, four: 507, seconds: 521, bolt2: 556, nine: 566, half: 583,
  and: 600, cant: 622, stop: 630, slam: 671, brakes: 676, rolls: 695, mile: 714,
  so2: 754, step: 760, off: 769, tracks: 779, theTrain: 805, never: 815, knew: 827, race: 853,
};
export const WORDS: [number, string][] = [
  [0, 'CAN'], [4, 'YOU'], [8, 'OUTRUN'], [17, 'A'], [25, 'TRAIN?'], [49, "IT'S"], [58, 'HUGE.'], [80, 'IT'], [82, 'LOOKS'], [94, 'SLOW,'], [111, 'SO'], [117, 'YOU'], [120, 'COULD'], [123, 'JUST'], [127, 'SPRINT'], [139, 'AHEAD,'], [165, 'RIGHT?'],
  [200, 'WRONG.'], [230, 'A'], [236, 'FREIGHT'], [241, 'TRAIN'], [249, 'DOING'], [255, '55'], [274, 'MILES'], [281, 'AN'], [287, 'HOUR'], [294, 'IS'], [301, 'TWICE'], [311, 'AS'], [319, 'FAST'], [326, 'AS'], [331, 'THE'], [336, 'FASTEST'], [347, 'HUMAN'], [355, 'EVER.'],
  [388, 'USAIN'], [395, 'BOLT'], [403, 'TOPS'], [410, 'OUT'], [415, 'NEAR'], [419, '27.'],
  [457, 'THE'], [465, 'TRAIN'], [470, 'COVERS'], [478, '100'], [491, 'METERS'], [499, 'IN'], [507, 'FOUR'], [521, 'SECONDS.'],
  [556, 'BOLT'], [559, 'NEEDED'], [566, 'NINE'], [574, 'AND'], [579, 'A'], [583, 'HALF.'],
  [600, 'AND'], [618, 'IT'], [622, "CAN'T"], [630, 'STOP.'], [671, 'SLAM'], [676, 'BRAKES,'], [686, 'AND'], [694, 'IT'], [695, 'ROLLS'], [701, 'ON'], [706, 'FOR'], [710, 'A'], [714, 'MILE.'],
  [754, 'SO'], [760, 'STEP'], [769, 'OFF'], [774, 'THE'], [779, 'TRACKS.'], [805, 'THE'], [809, 'TRAIN'], [815, 'NEVER'], [822, 'EVEN'], [827, 'KNEW'], [833, 'THERE'], [838, 'WAS'], [848, 'A'], [853, 'RACE.'],
];

// ---------------------------------------------------------------- shots
export type ShotId = 'A' | 'B1' | 'B2' | 'B3' | 'B4' | 'C' | 'D1' | 'D2' | 'E' | 'F' | 'G1' | 'G2' | 'G3' | 'G4' | 'H1' | 'H2' | 'I1' | 'I2' | 'K1' | 'K2' | 'L1' | 'L2';
export const SHOTS: [number, ShotId][] = [
  [0, 'A'], [48, 'B1'], [80, 'B2'], [W.so, 'B3'], [W.right, 'B4'], [W.wrong, 'C'], [230, 'D1'], [294, 'D2'], [355, 'E'], [388, 'F'],
  [457, 'G1'], [490, 'G2'], [521, 'G3'], [556, 'G4'], [604, 'H1'], [628, 'H2'], [W.slam, 'I1'], [694, 'I2'], [W.so2, 'K1'], [780, 'K2'], [W.theTrain, 'L1'], [845, 'L2'],
];
export const shotAt = (f: number) => {
  let r = SHOTS[0];
  for (const s of SHOTS) if (f >= s[0]) r = s;
  return {id: r[1], start: r[0]};
};

// ---------------------------------------------------------------- the train
export const LOCO_HL = 10; // half lengths
export const CAR_HL = 7;
export const NCARS = 6;
export const TRAIN_LEN = 20 + NCARS * 15;
export const V55 = 0.82; // 55 mph = 24.6 m/s = 0.82 units/frame
export const V27 = 0.41; // 27 mph
export const LAPSE = 3; // I2 is a time-lapse: the world moves 3x faster than the train would
const brakeS = (tau: number) => (tau <= 0 ? 0 : tau < 46 ? tau - (tau * tau) / 92 : 23);
export const I2_X0 = 100;
export const I2_STOP = I2_X0 + LAPSE * V55 * brakeS(46);
export const SIGN_X = I2_STOP + 8;
// x of the nose of the locomotive at frame f
export const headX = (f: number): number => {
  switch (shotAt(f).id) {
    case 'A': return -100 + 0.5 * f;
    case 'B1': return -16 + 0.12 * (f - 48);
    case 'B2': return 0 + 0.12 * (f - 80);
    case 'B3': return 4 + 0.12 * (f - W.so);
    case 'B4': return 10.5 + 0.12 * (f - W.right);
    case 'C': return -14 + V55 * (f - W.wrong);
    case 'D1': return -25 + V55 * (f - 230);
    case 'D2': case 'E': return 2 + V55 * (f - 294);
    case 'F': return -600;
    case 'G1': return -24 + V55 * (f - 457);
    case 'G2': return 100 - V55 * (513 - f);
    case 'G3': return 100 + V55 * (f - 513);
    case 'G4': return 900;
    case 'H1': return 60 - V55 * (625 - f);
    case 'H2': return 60 + V55 * (f - 625);
    case 'I1': return 20 + V55 * (f - W.slam) - 0.0004 * (f - W.slam) ** 2 * 18;
    case 'I2': return I2_X0 + LAPSE * V55 * brakeS(f - 694);
    case 'K1': return -40 + V55 * (f - W.so2);
    case 'K2': return -6 + V55 * (f - 780);
    case 'L1': return 1.5 + V55 * (f - W.theTrain);
    default: return 108 + V55 * (f - 850);
  }
};
export const braking = (f: number) => f >= W.slam + 2 && f < 758;
// how fast the train is going (units/frame) at f, for smears and speed lines
export const trainSpeed = (f: number) => headX(f + 1) - headX(f);

// ---------------------------------------------------------------- "you"
export const YOU: Dim = {hipW: 0.12, shW: 0.22, spine: 0.6, neck: 0.12, headR: 0.25, uArm: 0.3, fArm: 0.28, thigh: 0.38, shin: 0.36};
const bip = (c: Ctl) => biped(YOU, c);
export const ZR = 4.4; // the gravel lane
// a running or jogging cycle (facing +x or -x): phase from distance / stride
const gait = (x: number, z: number, x0: number, dir: number, g: {stride: number; reach: number; lift: number; lean: number; arm: number; h: number}): Ctl => {
  const ph = Math.abs(x - x0) / g.stride;
  const d: V = [dir, 0, 0];
  const s: V = [0, 0, -dir];
  const leg = (i: number): V => {
    const w = 2 * Math.PI * (ph + i * 0.5);
    return add([x, 0, z], add(add(mul(d, -g.reach * Math.cos(w)), mul(s, i ? -0.13 : 0.13)), [0, 0.09 + Math.max(0, Math.sin(w)) * g.lift, 0]));
  };
  const pelvis: V = [x, g.h + 0.06 * Math.abs(Math.cos(2 * Math.PI * ph)), z];
  const arm = (i: number): V => {
    const c = Math.cos(2 * Math.PI * (ph + i * 0.5));
    return add(add(pelvis, mul(s, i ? -0.27 : 0.27)), add(mul(d, 0.05 + g.arm * c), [0, 0.2 + g.arm * 0.6 * c, 0]));
  };
  return {pelvis, yaw: dir > 0 ? 90 : 270, lean: norm(add([0, 1, 0], mul(d, g.lean))), headPitch: 4, handR: arm(0), handL: arm(1), footR: leg(0), footL: leg(1)};
};
// hands on knees, bent forward, breathing hard (E, G4 aftermath, H2)
const pantCtl = (x: number, z: number, t: number, headYaw = 0): Ctl => {
  const br = 0.03 * Math.sin(t * 0.9);
  const pelvis: V = [x, 0.62 + br, z];
  const lean = norm([0.95, 1, 0]);
  return {
    pelvis, yaw: 90, lean, headPitch: -18, headYaw,
    handR: [x + 0.28, 0.38, z - 0.2], handL: [x + 0.28, 0.38, z + 0.2],
    footR: [x + 0.05, 0.09, z - 0.17], footL: [x - 0.12, 0.09, z + 0.17],
  };
};
export const SPRINT = {stride: 2.3, reach: 0.5, lift: 0.34, lean: 0.42, arm: 0.5, h: 0.6};
export const JOG = {stride: 1.6, reach: 0.38, lift: 0.2, lean: 0.2, arm: 0.34, h: 0.66};

// where "you" is at each moment (everything except the collapse)
export const runnerX = (t: number): number => {
  if (t < 111) return -8 + 0.5 * (t - 80); // B2 jog (hidden before 80)
  if (t < W.right) return 14 + 0.5 * (t - 111); // B3 sprint ahead
  if (t < 294) return 41; // B4 and the pause
  if (t < 355) return 10 + V27 * (t - 294); // D2 the real sprint
  if (t < 388) return 35 + 3 * smooth(u01(t, 355, 372)); // E he stops, hands on knees
  if (t < 521) return 40 + V27 * (t - 388); // F
  if (t < 556) return 52 + V27 * (t - 521); // G3 far behind
  return 90 + V27 * (t - 556); // G4 to the tape
};
export const COLLAPSE = 588;
const poseJ = (t: number): J => {
  if (t < 80) {
    const sm = smooth(u01(t, 22, 30));
    return bip(standCtl([-1, 0, 4.7], 100, {crouch: 0.3 + 0.1 * Math.sin(t * 0.3) - 0.2 * sm, t, thumb: smooth(u01(t, 38, 46))}));
  }
  if (t < 111) return bip(gait(runnerX(t), ZR, -8, 1, JOG));
  if (t < W.right) return bip(gait(runnerX(t), ZR, 14, 1, SPRINT));
  if (t < W.wrong) {
    const x = runnerX(W.right);
    // pulls up from the sprint, turns smug, thumbs-up
    const stand = standCtl([x, 0, ZR], 90, {t, thumb: smooth(u01(t, W.right + 2, W.right + 9)), crouch: 0.1 * (1 - smooth(u01(t, W.right, W.right + 8)))});
    return bip(lerpCtl(gait(x + 0.4, ZR, 14, 1, SPRINT), stand, smooth(u01(t, W.right - 5, W.right + 2))));
  }
  if (t < 294) {
    // D1: he watches the train go by, hair blown flat
    return bip(standCtl([16, 0, ZR], 270, {t, flinch: 0.6, headYaw: -50 * smooth(u01(t, 262, 290))}));
  }
  if (t < 355) return bip(gait(runnerX(t), ZR, 10, 1, SPRINT));
  if (t < 388) {
    const u = smooth(u01(t, 355, 372));
    const run = gait(runnerX(355) + 0.41 * Math.min(t - 355, 8) * 0.6, ZR, 10, 1, SPRINT);
    return bip(lerpCtl(run, pantCtl(runnerX(t), ZR, t), u));
  }
  if (t < 556) return bip(gait(runnerX(t), ZR, t < 521 ? 40 : 40, 1, SPRINT));
  if (t < COLLAPSE) return bip(gait(runnerX(t), ZR, 90, 1, SPRINT));
  if (t < 628) return bip(pantCtl(101, ZR, t));
  if (t < W.slam) {
    // H2: hands on knees, head turning to follow the train
    return bip(pantCtl(60, ZR, t, -60 * smooth(u01(t, 636, 654))));
  }
  if (t < W.so2) return bip(standCtl([30, 0, ZR], 90, {t}));
  if (t < 780) {
    // K1: standing on the rails, a calm side-step to the gravel
    const u = smooth(u01(t, 766, 779));
    const z = lerp(0, ZR, u);
    const c = standCtl([0, 0, z], 90, {t, thumb: smooth(u01(t, 776, 779))});
    const lift = Math.sin(clamp(u) * Math.PI);
    c.footR = add(c.footR, [0, 0.16 * lift, 0]);
    c.footL = add(c.footL, [0, 0.1 * lift, 0.1 * lift]);
    return bip({...c, headYaw: -35 * smooth(u01(t, 758, 766)) * (1 - smooth(u01(t, 766, 774)))});
  }
  if (t < 845) return bip(standCtl([0, 0, ZR], 0, {t, thumb: smooth(u01(t, 780, 786)) * (1 - smooth(u01(t, 806, 812)))}));
  return bip(standCtl([-2, 0, 4.8], 285, {t, headYaw: 8 * Math.sin(t * 0.05)}));
};
export const sim = simulate({
  dim: YOU, frames: N,
  keyCtl: () => standCtl([0, 0, 0], 90),
  keyJ: poseJ,
  isKeyed: (t) => !(t >= COLLAPSE && t < 604),
  hits: [{f: COLLAPSE, vel: [1.6, 1.8, 0.4], axis: [0, 0, 1], spin: -3}],
  getups: [],
  resets: [604],
});
export const youJ = sim.at;
export const RAGDOLL: [number, number][] = [[COLLAPSE, 604]];
// who is on screen (qc.ts measures the head and feet only then)
export const actorVisible = (f: number) => {
  const id = shotAt(f).id;
  return !['B1', 'C', 'G1', 'G2', 'H1', 'I1', 'I2', 'L1'].includes(id);
};
export const heroActor = (f: number) => (actorVisible(f) ? youJ(f) : null);
export const OFF_OK: [number, number][] = [[521, 556]];
export const capY = (f: number) => {
  const id = shotAt(f).id;
  if (id === 'B4') return 1660;
  if (id === 'K2') return 1680;
  return 1500;
};

// ---------------------------------------------------------------- flashes (silhouette on WRONG. and on the brake slam, x-ray on the collapse)
const landF = sim.landings.length ? sim.landings[0].f : COLLAPSE + 8;
export const FLASHES = [
  {f: W.wrong, kind: 'flash' as const},
  {f: W.brakes, kind: 'flash' as const},
  {f: landF, kind: 'xray' as const},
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
export const camBase = (f: number): C => {
  const {id, start} = shotAt(f);
  const k = f - start;
  const h = headX(f);
  switch (id) {
    case 'A': // low dutch: you in front, the train a speck on the horizon
      return camLerp({pos: [5.0, 0.5, 5.2], target: [-24, 1.3, 3.4], roll: -9, fov: 54}, {pos: [4.2, 0.7, 5.0], target: [-14, 1.3, 3.4], roll: -6, fov: 50}, smooth(k / 48));
    case 'B1': // worm's-eye at the front wheels: the loco looms
      return {pos: [h + 8.5, 0.35, 3.9], target: [h - 1.5, 2.7, 0.3], roll: -8, fov: 60};
    case 'B2': { // side tracking on the jog
      const x = runnerX(f);
      return {pos: [x + 2.6, 1.1, ZR + 7.5], target: [x + 0.4, 1.5, 1.2], roll: -2, fov: 54};
    }
    case 'B3': // low and ahead: he sprints at the lens, the loco creeps far behind
      return {pos: [53, 1.0, 3.4], target: [30, 1.4, 4.2], roll: 3, fov: 36};
    case 'B4': { // push in on the smug face
      const x = runnerX(W.right);
      return camLerp({pos: [x + 5.0, 1.45, ZR + 1.0], target: [x, 1.45, ZR], roll: 2, fov: 46}, {pos: [x + 3.2, 1.6, ZR + 0.5], target: [x, 1.55, ZR], roll: 4, fov: 44}, smooth(k / 34));
    }
    case 'C': // trackside: the loco blasts at the lens
      return {pos: [18, 0.45, 4.4], target: [-2, 2.2, 0.3], roll: -9, fov: 62};
    case 'D1': // over his shoulder: the train flashes past
      return {pos: [23, 0.9, ZR + 2.0], target: [10, 1.8, 1.4], roll: -5, fov: 58};
    case 'D2': { // tracking the sprinter; the train overtakes behind him
      const x = runnerX(f);
      return {pos: [x + 1.0, 1.0, ZR + 8.0], target: [x + 0.4, 1.5, 0.5], roll: 2, fov: 52};
    }
    case 'E': // he is dwarfed, hands on knees, the cars blur by
      return {pos: [runnerX(f) + 5.2, 0.5, ZR + 3.6], target: [runnerX(f) + 0.3, 0.85, ZR], roll: 7, fov: 58};
    case 'F': { // low front: the sprint at full tilt, poles whipping past
      const x = runnerX(f);
      return {pos: [x + 7.0, 0.7, ZR + 2.0], target: [x + 0.4, 1.1, ZR], roll: -7, fov: 56};
    }
    case 'G1': // at the start line, the loco rips through
      return {pos: [14, 0.55, 3.4], target: [-8, 1.8, 0.8], roll: -6, fov: 58};
    case 'G2': // at the finish: it arrives
      return {pos: [118, 1.0, 5.0], target: [92, 2.4, 1.0], roll: 5, fov: 60};
    case 'G3': // high: the train rips past, he is a dot
      { const rx = runnerX(f); return {pos: [rx - 5, 10, 17], target: [rx + 3, 0.5, 2.5], roll: 0, fov: 50}; }
    case 'G4': // the tape
      return {pos: [109, 0.8, 3.2], target: [96, 1.1, 4.3], roll: -5, fov: 56};
    case 'H1': // on the rails: it will not stop
      return {pos: [58, 0.5, 3.2], target: [38, 1.8, 0.4], roll: -9, fov: 62};
    case 'H2': // he watches it go
      return {pos: [66, 0.9, ZR + 3.4], target: [60.2, 1.0, ZR], roll: 6, fov: 56};
    case 'I1': // beside the front wheels, sparks
      return {pos: [h - 3 + 4.2, 0.55, 4.0], target: [h - 6, 0.85, 0.5], roll: -7, fov: 58};
    case 'I2': { // time-lapse chase: the world streaks, the train slows, the sign arrives
      const u = clamp(k / 56);
      const tx = lerp(h - 5, (h + SIGN_X) / 2 - 1, smooth(u));
      return {pos: [tx - 1, lerp(3.2, 4.6, smooth(u)), lerp(19, 30, smooth(u))], target: [tx, 2.4, -1], roll: -4, fov: 52};
    }
    case 'K1': // behind-the-lens: he stands on the rails, the headlight far behind
      return {pos: [11, 0.6, 2.2], target: [0, 1.3, 2.0], roll: -6, fov: 56};
    case 'K2': // low, near: thumbs-up, the loco behind
      return camLerp({pos: [3.2, 0.5, 8.4], target: [0.4, 1.15, ZR], roll: 6, fov: 56}, {pos: [2.2, 0.8, 7.2], target: [0.2, 1.3, ZR], roll: 4, fov: 50}, smooth(k / 25));
    case 'L1': { // tracking the cab window: the engineer reads the paper
      const cx = h - 14.85;
      return {pos: [cx + 1.3, 3.5, 7.6], target: [cx, 3.45, 1.6], roll: 0, fov: 38};
    }
    default: // L2
      return camLerp({pos: [-9, 0.7, 7.6], target: [-2, 1.2, 4.7], roll: -4, fov: 50}, {pos: [-7.4, 0.95, 7.0], target: [-2, 1.3, 4.7], roll: -3, fov: 44}, smooth(k / 58));
  }
};
export const camAt = (f: number): Cam & {shake: P2} => {
  const c = camBase(f);
  let sx = 0;
  let sy = 0;
  for (const s of FLASHES) {
    const k = f - s.f;
    if (k >= 0 && k < 10) {
      const amp = (s.kind === 'xray' ? 26 : 30) * Math.pow(0.7, k);
      sx += amp * Math.cos(k * 2.3 + s.f);
      sy += amp * Math.sin(k * 2.9 + 1);
    }
  }
  for (const l of sim.landings) {
    const k = f - l.f;
    if (k >= 0 && k < 6) sy += 14 * Math.pow(0.6, k) * (k % 2 ? -1 : 1);
  }
  // the ground shakes when the train is close and fast
  const id = shotAt(f).id;
  if (['C', 'D1', 'G1', 'G2', 'H1', 'I1', 'L1'].includes(id)) {
    sy += 3.4 * Math.sin(f * 2.7);
    sx += 2.2 * Math.sin(f * 1.9);
  }
  void yawDir;
  void norm;
  return {...c, shake: [sx, sy]};
};
