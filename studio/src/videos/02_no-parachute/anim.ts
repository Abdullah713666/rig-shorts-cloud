// What happens if you fall out of a plane without a parachute? (video 02): choreography only, pure functions of the
// frame. One sky world (cloud deck = ground plane y 0, the plane's door at y 1400), a low world for shot H2, a night
// forest for the 1944 beat. Word frames from words.py (vo/words.json).
import {Cam, Ctl, Dim, J, P2, V, add, biped, clamp, lerp, lerp3, mul, norm, smooth, sub} from '../../lib/rig/core';
import {SQUASH_AFTER, lerpCtl, moveJ, rotJ, simulate, squashAbout, standCtl, u01} from '../../lib/rig/motion';

export const N = 1000;
export const W = {
  out: 32, plane: 44, para: 65, faster: 122, faster2: 141, right: 168, nope: 206, twelve: 244, pushes: 280, back: 288,
  stop: 324, mph: 371, six: 440, half: 524, two: 566, think: 593, y1944: 642, fell: 712, ft: 719, pine: 797, snow: 827,
  one: 857, leg: 877, gravity: 911, upset: 937,
};
export const WORDS: [number, string][] = [
  [0, 'WHAT'], [5, 'HAPPENS'], [14, 'IF'], [20, 'YOU'], [24, 'FALL'], [32, 'OUT'], [38, 'OF'], [40, 'A'], [44, 'PLANE'], [52, 'WITHOUT'], [59, 'A'], [65, 'PARACHUTE?'],
  [99, 'YOU'], [102, 'JUST'], [107, 'KEEP'], [113, 'GOING'], [122, 'FASTER'], [134, 'AND'], [141, 'FASTER...'], [168, 'RIGHT?'],
  [206, 'NOPE.'], [221, 'AFTER'], [237, 'ABOUT'], [244, '12'], [255, 'SECONDS,'], [268, 'THE'], [274, 'AIR'], [280, 'PUSHES'], [288, 'BACK'], [296, 'SO'], [308, 'HARD'],
  [319, 'YOU'], [324, 'STOP'], [335, 'SPEEDING'], [345, 'UP.'], [365, 'AROUND'], [371, '120'], [394, 'MILES'], [403, 'AN'], [410, 'HOUR.'],
  [435, 'FROM'], [440, 'SIX'], [448, 'MILES'], [457, 'UP,'], [466, "YOU'D"], [473, 'HIT'], [476, 'THE'], [481, 'GROUND'], [488, 'JUST'], [499, 'AS'], [506, 'FAST'],
  [514, 'AS'], [520, 'FROM'], [524, 'HALF'], [533, 'A'], [536, 'MILE.'], [554, 'YOU'], [558, 'JUST'], [562, 'GET'], [566, 'TWO'], [573, 'AND'], [575, 'A'], [578, 'HALF'],
  [582, 'MINUTES'], [586, 'TO'], [593, 'THINK'], [600, 'ABOUT'], [607, 'IT.'], [635, 'IN'], [642, '1944,'], [675, 'GUNNER'], [680, 'NICHOLAS'], [694, 'ALKEMADE'],
  [712, 'FELL'], [719, '18,000'], [758, 'FEET.'], [797, 'PINE'], [808, 'TREES.'], [821, 'DEEP'], [827, 'SNOW.'], [857, 'ONE'], [865, 'SPRAINED'], [877, 'LEG.'],
  [911, 'GRAVITY'], [926, 'IS'], [933, 'STILL'], [937, 'UPSET'], [947, 'ABOUT'], [954, 'IT.'],
];

export type ShotId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'H2' | 'I' | 'J' | 'K' | 'L' | 'M' | 'NN';
export const SHOTS: [number, ShotId][] = [
  [0, 'A'], [65, 'B'], [118, 'C'], [168, 'D'], [206, 'E'], [236, 'F'], [362, 'G'], [435, 'H'], [520, 'H2'], [554, 'I'],
  [635, 'J'], [712, 'K'], [797, 'L'], [845, 'M'], [905, 'NN'],
];
export const shotAt = (f: number) => {
  let r = SHOTS[0];
  for (const s of SHOTS) if (f >= s[0]) r = s;
  return {id: r[1], start: r[0]};
};
export const world = (f: number): 'sky' | 'low' | 'night' | 'forest' => {
  const id = shotAt(f).id;
  if (id === 'H2') return 'low';
  if (id === 'J') return 'night';
  if (f >= 712) return 'forest';
  return 'sky';
};

// "you" and the airman: 1.8-tall adults (spine 0.6, neck 0.12, hips no wider than the chest)
export const YOU: Dim = {hipW: 0.12, shW: 0.22, spine: 0.6, neck: 0.12, headR: 0.25, uArm: 0.3, fArm: 0.28, thigh: 0.38, shin: 0.36};
export const MAN: Dim = YOU;

// ---------------------------------------------------------------- the fall: speed (units per frame) and height
export const VT = 1.8; // stylised terminal speed, ~54 m/s at 30 fps with 1 unit = 1 m
export const DOOR: V = [0, 1400, 0];
const vel = (f: number) => (f < W.plane ? 0 : VT * Math.tanh((f - W.plane) / 90));
const DROP: number[] = [0];
for (let f = 1; f <= N + 2; f++) DROP.push(DROP[f - 1] + vel(f));
export const speedAt = (f: number) => vel(f);
const drop = (f: number) => DROP[clamp(Math.round(f), 0, N + 2)];
// pelvis position in the sky world (A-I); after the slip he is swept back and down out of the door
export const fallPos = (f: number): V => {
  const t = Math.max(0, f - W.plane);
  return [-4.2 * (1 - Math.exp(-t / 14)), DOOR[1] + 0.72 - drop(f), 0.9 * (1 - Math.exp(-t / 10))];
};
// shot H2: the same fall, low over farmland
export const LOW_ALT = 95;
export const lowPos = (f: number): V => [0, LOW_ALT - VT * (f - 520), 0];
// shot J: the airman in the night sky; shot K: dropping past the pine
export const nightPos = (f: number): V => [0, 600 - VT * (f - 635), 0];
const FOREST_TOP = 40;
const forestY = (f: number) => FOREST_TOP - 0.37 * (f - 712);
export const PINE: V = [3.7, 0, -3.4];
const DROP_XZ: [number, number] = [1.55, -1.25];

// ---------------------------------------------------------------- local poses (built standing at the origin facing +z, pelvis then moved to 0)
const toPelvis = (j: J) => moveJ(j, mul(j.pelvis, -1));
const X: V = [1, 0, 0];
const Y: V = [0, 1, 0];
const Z: V = [0, 0, 1];
// windmilling arms, bicycling legs
const flailCtl = (t: number, k = 1): Ctl => {
  const w = t * 0.55 * k;
  return {
    pelvis: [0, 0.72, 0], yaw: 0, headPitch: 12,
    handR: [0.5 + 0.12 * Math.cos(w), 1.4 + 0.32 * Math.sin(w), 0.1 + 0.14 * Math.cos(w * 0.7)],
    handL: [-0.5 - 0.12 * Math.cos(w + 2.6), 1.4 + 0.32 * Math.sin(w + 2.6), 0.1 + 0.14 * Math.cos(w * 0.7 + 1)],
    footR: [0.17, 0.18 + 0.18 * Math.max(0, Math.sin(w * 0.8)), 0.08 + 0.2 * Math.cos(w * 0.8)],
    footL: [-0.17, 0.18 + 0.18 * Math.max(0, Math.sin(w * 0.8 + 3.1)), 0.08 + 0.2 * Math.cos(w * 0.8 + 3.1)],
  };
};
// the skydiver's arch (belly-down once rotated): arms out and up, knees bent, head up
const archCtl = (t: number): Ctl => {
  const b = 0.03 * Math.sin(t * 0.21);
  return {
    pelvis: [0, 0.72, 0], yaw: 0, headPitch: 34,
    handR: [0.78, 1.42 + b, -0.15], handL: [-0.78, 1.42 - b, -0.15],
    footR: [0.33, 0.16, -0.32 + b], footL: [-0.33, 0.16, -0.32 - b],
  };
};
// lounging face-up (once rotated): hands behind the head, ankles crossed; watch = left wrist in front of the face
const loungeCtl = (watch: number): Ctl => {
  const rest: V = [-0.2, 1.8, -0.3];
  const look: V = [-0.04, 1.62, 0.42];
  return {
    pelvis: [0, 0.72, 0], yaw: 0, headPitch: lerp(18, -12, watch), headYaw: lerp(0, -8, watch),
    handR: [0.2, 1.8, -0.3], handL: lerp3(rest, look, watch),
    footR: [-0.07, 0.07, 0.12], footL: [0.07, 0.14, 0.14],
  };
};
// leaning out of the door, looking down
const doorCtl = (t: number): Ctl => {
  const lean = smooth(u01(t, W.out, W.out + 8));
  const c = standCtl([0, 0, 0], 0, {t, lookUp: -0.75 * lean, crouch: 0.25 * lean});
  c.handR = lerp3(c.handR, [0.55, 1.35, -0.1], lean); // holding the door frame
  return c;
};

const easeBack = (u: number) => {
  const c = 2.2;
  return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2);
};
const archOrient = (j: J, t: number) => rotJ(rotJ(j, [0, 0, 0], Z, 4 * Math.sin(t * 0.13)), [0, 0, 0], X, 90 + 3 * Math.sin(t * 0.17));

// the keyed pose of "you" at any frame (sky world; shot H2 moves it to the low world)
const youRaw = (f: number): J => {
  if (f < W.plane) {
    const j = biped(YOU, doorCtl(f));
    return moveJ(j, DOOR);
  }
  const P = fallPos(f);
  if (f < W.right) {
    // the slip: from the door pose into a cartwheeling flail
    const k = smooth(u01(f, W.plane, W.plane + 6));
    let j = toPelvis(biped(YOU, k < 1 ? lerpCtl(doorCtl(f), flailCtl(f), k) : flailCtl(f)));
    j = rotJ(j, [0, 0, 0], norm([0.3, 0.2, 1]), 6.5 * (f - W.plane) * (0.4 + 0.6 * k));
    return moveJ(j, P);
  }
  if (f < W.nope) {
    // "right?": leaning back, facing the camera, arms up (slower flail)
    const j = rotJ(toPelvis(biped(YOU, flailCtl(f, 0.45))), [0, 0, 0], X, 30);
    return moveJ(j, P);
  }
  if (f < W.two - 12) {
    // NOPE: the wind wall flips him into the arch, with overshoot
    const u = u01(f, W.nope, W.nope + 7);
    const ang = lerp(30, 90, easeBack(u));
    let j = toPelvis(biped(YOU, u < 1 ? lerpCtl(flailCtl(f, 0.45), archCtl(f), smooth(u)) : archCtl(f)));
    j = rotJ(j, [0, 0, 0], X, ang);
    if (u >= 1) j = archOrient(toPelvis(biped(YOU, archCtl(f))), f);
    // the air pushes back: squashed like a mattress on BACK
    const sq = f - W.back;
    if (sq >= 0 && sq < SQUASH_AFTER.length) j = squashAbout(j, [0, 0, 0], Y, SQUASH_AFTER[sq]);
    return moveJ(j, P);
  }
  // roll over and lounge, check the watch on THINK
  const r = smooth(u01(f, W.two - 12, W.two));
  const watch = smooth(u01(f, W.think - 4, W.think + 5)) * (1 - smooth(u01(f, W.think + 28, W.think + 36)));
  let j = toPelvis(biped(YOU, lerpCtl(archCtl(f), loungeCtl(watch), r)));
  j = rotJ(j, [0, 0, 0], X, 90);
  j = rotJ(j, [0, 0, 0], Z, 180 * r);
  return moveJ(j, P);
};
const youAt = (f: number): J => {
  const j = youRaw(f);
  if (world(f) === 'low') return moveJ(j, sub(lowPos(f), j.pelvis));
  return j;
};

// ---------------------------------------------------------------- the airman: keyed fall, ragdoll through the branches, one-legged stand
export const LAND: V = [2.1, 0, -0.6]; // the measured landing spot (manSim.landings)
const GETUP = {from: 845, to: 870};
const manStandCtl = (t: number): Ctl => {
  const c = standCtl(LAND, 20, {t, daze: 1, thumb: smooth(u01(t, W.leg - 4, W.leg + 4)), flinch: t >= W.upset ? Math.max(0, 1 - (t - W.upset) / 10) : 0});
  // the sprained leg held up off the snow
  const s: V = [Math.cos((20 * Math.PI) / 180), 0, -Math.sin((20 * Math.PI) / 180)];
  const fw: V = [Math.sin((20 * Math.PI) / 180), 0, Math.cos((20 * Math.PI) / 180)];
  const up = smooth(u01(t, GETUP.to - 4, GETUP.to + 6));
  c.footR = lerp3(c.footR, add(add(LAND, mul(s, 0.14)), add(mul(fw, -0.22), [0, 0.36, 0])), up);
  c.pelvis = add(c.pelvis, mul(s, -0.04 * up));
  return c;
};
const manKeyJ = (t: number): J | null => {
  if (t >= GETUP.from) return null;
  if (t < 712) {
    const j = archOrient(toPelvis(biped(MAN, archCtl(t))), t);
    return moveJ(j, nightPos(t));
  }
  // dropping past the pine: arch, starting to tumble just before the branches
  const tumble = smooth(u01(t, 780, 797));
  let j = archOrient(toPelvis(biped(MAN, tumble > 0 ? lerpCtl(archCtl(t), flailCtl(t), tumble) : archCtl(t))), t);
  j = rotJ(j, [0, 0, 0], norm([0.2, 0, 1]), 40 * tumble);
  return moveJ(j, [DROP_XZ[0], forestY(t), DROP_XZ[1]]);
};
export const BRANCH_HITS = [W.pine, W.pine + 9, W.pine + 17];
export const manSim = simulate({
  dim: MAN, frames: N, keyCtl: manStandCtl, keyJ: manKeyJ,
  isKeyed: (t) => t < W.pine || t >= GETUP.to,
  hits: [
    {f: BRANCH_HITS[0], vel: [0.2, -7.5, 0.5], axis: [0.3, 0.2, 1], spin: 4},
    {f: BRANCH_HITS[1], vel: [-0.3, -6.5, 0.4], axis: [1, 0.1, 0.2], spin: -5},
    {f: BRANCH_HITS[2], vel: [0.25, -6.5, 0.2], axis: [0.2, 1, 0.4], spin: 4},
  ],
  getups: [{from: GETUP.from, to: GETUP.to, at: LAND, yaw: 20}],
});
const manAt = (f: number): J => {
  const j = manSim.at(f);
  const k = f - W.upset;
  if (k >= 0 && k < SQUASH_AFTER.length) return squashAbout(j, [j.pelvis[0], 0, j.pelvis[2]], Y, SQUASH_AFTER[k]);
  return j;
};

// ---------------------------------------------------------------- the actor on screen, for drawing and qc.ts
export const ACTOR_SWITCH = 635;
export const youJ = (f: number): J => (f < ACTOR_SWITCH ? youAt(f) : manAt(f));
export const actorPrefix = (f: number) => (f < ACTOR_SWITCH ? 'you-' : 'man-');
export const sim = manSim; // landings (qc.ts prints them)
export const RAGDOLL: [number, number][] = [[W.plane, W.right], [W.pine, GETUP.to]];
export const actorVisible = (f: number) => !(f >= W.plane + 12 && f < W.para);

// flashes: 'flash' = 1-frame silhouette, 'xray' = 2-frame skeleton
export const FLASHES: {f: number; kind: 'flash' | 'xray'}[] = [{f: W.nope, kind: 'flash'}, ...BRANCH_HITS.map((f) => ({f, kind: 'xray' as const}))];
export const flashAt = (f: number) => {
  for (const s of FLASHES) {
    const k = f - s.f;
    const len = s.kind === 'flash' ? 1 : 2;
    if (k >= 0 && k <= len + 1) return {mode: k < len ? s.kind : ('normal' as const), k, tint: k === len ? 0.35 : k === len + 1 ? 0.15 : 0};
  }
  return {mode: 'normal' as const, k: 0, tint: 0};
};
// the clump of snow that drops on his head
export const clumpAt = (f: number): V | null => {
  if (f < W.upset - 13) return null;
  const head = manAt(Math.min(f, W.upset)).head;
  const top = add(head, [0, 0.27, 0]);
  if (f >= W.upset) return add(manAt(f).head, [0, 0.27, 0]);
  const u = (f - (W.upset - 13)) / 13;
  return lerp3(add(top, [0.05, 4.1, -0.1]), top, u * u);
};

// ---------------------------------------------------------------- cameras
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({pos: lerp3(a.pos, b.pos, k), target: lerp3(a.target, b.target, k), roll: lerp(a.roll, b.roll, k), fov: lerp(a.fov, b.fov, k)});
const rel = (P: V, o: V, t: V, roll: number, fov: number): Cam => ({pos: add(P, o), target: add(P, t), roll, fov});
const forestCamY = (f: number) => {
  if (f < W.ft) return forestY(f) + 0.6;
  const a = forestY(W.ft) + 0.6;
  if (f < 752) return a - 0.22 * (f - W.ft);
  const b = a - 0.22 * (752 - W.ft);
  return lerp(b, forestY(796) + 1.4, smooth(u01(f, 752, 796)));
};
export const camAt = (f: number): Cam & {shake: P2} => {
  const id = shotAt(f).id;
  let c: Cam;
  const P = fallPos(f);
  switch (id) {
    case 'A':
      c = camLerp({pos: add(DOOR, [2.5, -0.55, 5.6]), target: add(DOOR, [-0.4, 1.05, 0]), roll: -8, fov: 56}, {pos: add(DOOR, [2.2, -0.45, 5.0]), target: add(DOOR, [-0.6, 0.9, 0]), roll: -9, fov: 56}, smooth(u01(f, 0, 64)));
      break;
    case 'B':
      c = rel(P, [0.4, 5.0, 1.2], [0, -1, 0], 0, 50);
      break;
    case 'C':
      c = rel(P, [0.8, 0.9, 5.4], [0, 0.05, 0], -4, 50);
      break;
    case 'D': {
      const h = youJ(f).head;
      c = {pos: add(h, [0.45, 0.4, 2.9]), target: add(h, [0, -0.08, 0]), roll: 4, fov: 46};
      break;
    }
    case 'E':
      c = rel(P, [1.0, -4.6, 1.8], [0, 0.4, 0], 8, 62);
      break;
    case 'F': {
      const a = ((lerp(-70, 18, smooth(u01(f, 236, 361))) * Math.PI) / 180);
      c = rel(P, [4.4 * Math.sin(a), -0.55, 4.4 * Math.cos(a)], [0, 0.1, 0.2], 3, 50);
      break;
    }
    case 'G':
      c = rel(P, [-2.9, -1.3, 4.3], [-0.45, -0.45, 0], -6, 54);
      break;
    case 'H': {
      const d = lerp(6, 28, smooth(u01(f, 435, 485)));
      c = rel(P, [d * 0.45, d * 0.12, d], [0, -d * 0.3, 0], 0, 54);
      break;
    }
    case 'H2': {
      const L = add(lowPos(f), [0, 0.72, 0]);
      c = rel(L, [5, 1.5, 20], [0, -9, 0], 0, 54);
      break;
    }
    case 'I':
      c = camLerp(rel(P, [4.8, 0.9, 0.5], [0, 0.1, 0.3], 24, 46), rel(P, [4.0, 0.75, 0.45], [0, 0.1, 0.3], 22, 46), smooth(u01(f, 554, 634)));
      break;
    case 'J': {
      const Q = nightPos(f);
      c = rel(Q, [2.0, -5.5, 3.0], [0, 0.5, 0], 6, 58);
      break;
    }
    case 'K': {
      const y = forestCamY(f);
      c = {pos: [-3.6, y + 0.4, 10.5], target: [1.3, y - 1.4, -1.4], roll: -3, fov: 56};
      break;
    }
    case 'L': {
      const py = youJ(f).pelvis[1];
      const ty = lerp(Math.max(1.0, py * 0.85), 1.0, smooth(u01(f, W.snow, W.snow + 10)));
      c = {pos: [-0.9, 0.45, 3.9], target: [1.9, ty, -1.0], roll: 6, fov: 64};
      break;
    }
      break;
    case 'M':
      c = camLerp({pos: add(LAND, [1.6, 0.5, 3.5]), target: add(LAND, [0, 0.95, 0]), roll: -8, fov: 52}, {pos: add(LAND, [1.15, 0.62, 2.7]), target: add(LAND, [0, 1.0, 0]), roll: -8, fov: 50}, smooth(u01(f, 845, 904)));
      break;
    default:
      c = {pos: add(LAND, [-1.7, 0.55, 4.2]), target: add(LAND, [0, 1.65, 0]), roll: 5, fov: 56};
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
  // buffeting while tumbling faster and faster
  if (id === 'C') {
    const a = 3 + 9 * u01(f, 118, 167);
    sx += a * Math.sin(f * 1.7);
    sy += a * Math.cos(f * 2.3);
  }
  const shocks = [...manSim.landings.map((l) => l.f), W.back, W.upset];
  for (const l of shocks) {
    const k = f - l;
    if (k >= 0 && k < 6) sy += 14 * Math.pow(0.6, k) * (k % 2 ? -1 : 1);
  }
  return {...c, shake: [sx, sy]};
};
