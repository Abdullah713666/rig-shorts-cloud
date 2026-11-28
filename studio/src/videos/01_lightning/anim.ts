// "Lightning never strikes twice": choreography only. Every value is a pure function of the frame.
// Word frames come from whisper on public/lightning/vo.wav (projects/lightning/vo/words.json).
import {
  Cam, Ctl, Dim, J, P2, Rag, UP, V, add, biped, clamp, lerp, lerp3, mul, norm, ragFromJ, ragLaunch, ragStep, ragToJ, smooth,
  yawDir,
} from '../../lib/rig/core';
import {random} from 'remotion';

export const N = 712;
// first frame of each spoken word that drives an action
export const W = {
  strikes: 33, twice: 63, so: 80, hit: 142, rightQ: 163, wrong: 193, lightning2: 220, tall: 239, over1: 278, over2: 298,
  the2: 322, struck: 356, n25: 370, times: 389, year: 407, and3: 430, roy: 451, hit2: 471, seven: 485, times2: 502,
  he: 535, one: 575, the3: 600, just: 611, kept: 627, trying: 650,
};
// captions: one word at a time (the refs' format), text as it should read
export const WORDS: [number, string][] = [
  [0, 'THEY'], [3, 'SAY'], [9, 'LIGHTNING'], [20, 'NEVER'], [33, 'STRIKES'], [43, 'THE'], [49, 'SAME'], [55, 'PLACE'], [63, 'TWICE.'],
  [80, 'SO'], [90, 'THE'], [96, 'SAFEST'], [104, 'SPOT'], [114, 'IS'], [120, 'RIGHT'], [128, 'WHERE'], [134, 'IT'], [138, 'JUST'], [142, 'HIT...'],
  [163, 'RIGHT?'], [193, 'WRONG.'], [220, 'LIGHTNING'], [226, 'LOVES'], [239, 'TALL'], [248, 'THINGS,'], [262, 'AND'], [264, 'IT'], [267, 'HITS'],
  [273, 'THEM'], [278, 'OVER'], [290, 'AND'], [298, 'OVER.'], [322, 'THE'], [325, 'EMPIRE'], [334, 'STATE'], [343, 'BUILDING'], [351, 'GETS'],
  [356, 'STRUCK'], [364, 'ABOUT'], [370, '25'], [389, 'TIMES'], [400, 'A'], [407, 'YEAR.'], [430, 'AND'], [435, 'PARK'], [442, 'RANGER'],
  [451, 'ROY'], [458, 'SULLIVAN?'], [471, 'HIT'], [485, 'SEVEN'], [502, 'TIMES.'], [535, 'HE'], [537, 'SURVIVED'], [547, 'EVERY'],
  [564, 'SINGLE'], [575, 'ONE.'], [600, 'THE'], [603, 'LIGHTNING'], [611, 'JUST...'], [627, 'KEPT'], [650, 'TRYING.'],
];

export type ShotId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
export const SHOTS: [number, ShotId][] = [[0, 'A'], [80, 'B'], [193, 'C'], [220, 'D'], [322, 'E'], [430, 'F'], [535, 'G'], [600, 'H']];
export const shotAt = (f: number): {id: ShotId; start: number} => {
  let r = SHOTS[0];
  for (const s of SHOTS) if (f >= s[0]) r = s;
  return {id: r[1], start: r[0]};
};

export const RANGER: Dim = {hipW: 0.12, shW: 0.22, spine: 0.6, neck: 0.12, headR: 0.25, uArm: 0.3, fArm: 0.28, thigh: 0.38, shin: 0.36};
export const P0: V = [0.9, 0, 0.35];
export const TREE_STRIKE = W.strikes;
export const RSTRIKES = [W.wrong, W.over1, W.over2, W.seven, W.seven + 9, W.seven + 18, W.seven + 27];
export const CITY_STRIKES = [W.struck, W.n25, 380, W.times, 398, W.year, 418];
export const ZAP = 640;
export const CLOUD: V = [-0.6, 8.6, -5.5];

const u01 = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const angLerp = (a: number, b: number, t: number) => a + (((((b - a) % 360) + 540) % 360) - 180) * t;

// ---------------------------------------------------------------- keyed poses
type StandO = {crouch?: number; daze?: number; t?: number; thumb?: number; lookUp?: number; headYaw?: number; flinch?: number};
const standCtl = (pos: V, yaw: number, o: StandO = {}): Ctl => {
  const f = yawDir(yaw);
  const s = yawDir(yaw + 90);
  const c = o.crouch ?? 0;
  const dz = o.daze ?? 0;
  const t = o.t ?? 0;
  const sway = dz * 0.07 * Math.sin(t * 0.22);
  const pelvis = add(pos, add(mul(s, sway), [0, 0.72 - 0.3 * c - 0.05 * (o.flinch ?? 0), 0]));
  const lean = norm(add(UP, add(mul(f, 0.35 * c + 0.05 * dz), mul(s, sway * 1.6))));
  const sh = add(pelvis, mul(lean, 0.5));
  let handR = add(add(pelvis, mul(s, 0.3 + 0.05 * c)), add(mul(f, 0.05 + 0.28 * c), [0, -0.1 + 0.18 * c, 0]));
  const handL = add(add(pelvis, mul(s, -0.3 - 0.05 * c)), add(mul(f, 0.05 + 0.28 * c), [0, -0.1 + 0.18 * c, 0]));
  if (o.thumb) handR = lerp3(handR, add(add(sh, mul(f, 0.32)), add(mul(s, 0.14), [0, -0.02, 0])), o.thumb);
  return {
    pelvis, yaw, lean,
    headPitch: (o.lookUp ?? 0) * 55 - 6 + dz * 8 * Math.sin(t * 0.17),
    headYaw: (o.headYaw ?? 0) + dz * 12 * Math.sin(t * 0.13),
    handR, handL,
    footR: add(pos, add(mul(s, 0.15 + 0.12 * c), add(mul(f, 0.06), [0, 0.09, 0]))),
    footL: add(pos, add(mul(s, -0.15 - 0.12 * c), add(mul(f, -0.04), [0, 0.09, 0]))),
  };
};

const RUN0 = -7.5;
const RUN1 = 0.55;
const runX = (t: number) => lerp(RUN0, RUN1, u01(t, W.so, 116));
const runCtl = (t: number): Ctl => {
  const x = runX(t);
  const ph = (x - RUN0) / 1.35;
  const f: V = [1, 0, 0];
  const s = yawDir(180);
  const leg = (k: number): V => {
    const a = 2 * Math.PI * (ph + k * 0.5);
    const rel = -0.45 * Math.cos(a);
    const h = Math.max(0, Math.sin(a)) * 0.17;
    return [x + rel, 0.09 + h, P0[2] + (k ? -0.13 : 0.13)];
  };
  const pelvis: V = [x, 0.66 + 0.07 * Math.abs(Math.cos(2 * Math.PI * ph)), P0[2]];
  const arm = (k: number): V => {
    const a = 2 * Math.PI * (ph + k * 0.5);
    const c = Math.cos(a);
    return add(add(pelvis, mul(s, k ? -0.27 : 0.27)), add(mul(f, 0.05 + 0.3 * c), [0, 0.22 + 0.2 * c, 0]));
  };
  return {pelvis, yaw: 90, lean: norm([0.28, 1, 0]), headPitch: 4, handR: arm(0), handL: arm(1), footR: leg(0), footL: leg(1)};
};
const skidCtl = (): Ctl => {
  const pos: V = [P0[0], 0, P0[2]];
  return {
    pelvis: [P0[0] - 0.12, 0.62, P0[2]], yaw: 90, lean: norm([-0.35, 1, 0]), headPitch: -10,
    handR: [P0[0] - 0.55, 1.15, P0[2] + 0.35], handL: [P0[0] - 0.55, 1.15, P0[2] - 0.35],
    footR: add(pos, [0.25, 0.09, 0.14]), footL: add(pos, [0.05, 0.09, -0.14]),
  };
};

const lerpCtl = (a: Ctl, b: Ctl, k: number): Ctl => ({
  pelvis: lerp3(a.pelvis, b.pelvis, k),
  yaw: angLerp(a.yaw, b.yaw, k),
  lean: norm(lerp3(a.lean ?? UP, b.lean ?? UP, k)),
  headPitch: lerp(a.headPitch ?? 0, b.headPitch ?? 0, k),
  headYaw: lerp(a.headYaw ?? 0, b.headYaw ?? 0, k),
  handR: lerp3(a.handR, b.handR, k), handL: lerp3(a.handL, b.handL, k),
  footR: lerp3(a.footR, b.footR, k), footL: lerp3(a.footL, b.footL, k),
});

// halfway up from the ground: one knee down, both hands pushing on the ground
const kneelCtl = (): Ctl => {
  const f = yawDir(10);
  const s = yawDir(100);
  const pos = P0;
  return {
    pelvis: add(pos, [0, 0.42, 0]), yaw: 10, lean: norm(add(UP, mul(f, 0.9))), headPitch: 10,
    handR: add(pos, add(add(mul(f, 0.45), mul(s, 0.22)), [0, 0.06, 0])), handL: add(pos, add(add(mul(f, 0.45), mul(s, -0.22)), [0, 0.06, 0])),
    footR: add(pos, add(add(mul(f, 0.3), mul(s, 0.16)), [0, 0.09, 0])), footL: add(pos, add(add(mul(f, -0.42), mul(s, -0.16)), [0, 0.09, 0])),
  };
};
const crouch = (t: number) => standCtl(P0, -25, {crouch: 0.85, lookUp: 0.5, headYaw: 8 * Math.sin(t * 0.5)});
const smug = (t: number) => standCtl(P0, 0, {thumb: 1, t, lookUp: 0.05 + 0.03 * Math.sin(t * 0.3)});
const dazed = (t: number) => standCtl(P0, 15, {daze: 1, t});
const proud = (t: number) => standCtl(P0, 0, {daze: 0.35, t, thumb: smooth(u01(t, W.one - 6, W.one))});
export const HERO_25 = {from: 370, to: 430};
const lookUpAtCloud = (t: number) =>
  standCtl(P0, 205, {lookUp: 0.9, t, daze: 0.2, flinch: t >= ZAP && t < ZAP + 8 ? 1 - u01(t, ZAP, ZAP + 8) : 0, crouch: t >= ZAP && t < ZAP + 6 ? 0.25 : 0});

export const keyCtl = (t: number): Ctl => {
  if (t < W.so) return runCtl(W.so);
  if (t < 116) return runCtl(t);
  if (t < 124) return lerpCtl(runCtl(116), skidCtl(), smooth(u01(t, 116, 120)));
  if (t < 140) return lerpCtl(skidCtl(), crouch(t), smooth(u01(t, 124, 136)));
  if (t < 155) return crouch(t);
  if (t < W.rightQ + 2) return lerpCtl(crouch(t), smug(t), smooth(u01(t, 155, W.rightQ + 1)));
  if (t < W.wrong) return smug(t);
  if (t < W.and3) return dazed(t);
  if (t < W.seven) return dazed(t);
  if (t < W.the3) return proud(t);
  return lookUpAtCloud(t);
};

// ---------------------------------------------------------------- simulation: keyed, ragdoll after each strike, get-up blends
const SUB = 6;
// [start, end] of each get-up: blend from the frozen ragdoll pose to the keyed pose
const GETUP: [number, number][] = [[247, 264], [557, 571]];
// keyed again (hard reset of the ragdoll) at these frames, hidden by cuts
const RESET = [W.and3, W.the3];
const isKeyed = (t: number) => t < W.wrong || (t >= W.and3 && t < W.seven) || t >= W.the3;

const jLerp = (a: J, b: J, k: number): J => {
  const o: Record<string, V> = {};
  for (const key of Object.keys(a)) o[key] = lerp3((a as never)[key], (b as never)[key], k);
  for (const key of ['u', 'fwd', 'side', 'hf', 'hu', 'hs', 'toe']) o[key] = norm(o[key]);
  return o as unknown as J;
};

export type Landing = {f: number; pos: V};
const sim = (() => {
  const samples: J[] = [];
  const landings: Landing[] = [];
  const strikeHead: V[] = [];
  let rag: Rag | null = null;
  let frozen: J | null = null;
  let airborne = false;
  const dt = 1 / 30 / SUB;
  for (let step = 0; step <= N * SUB; step++) {
    const t = step / SUB;
    let j: J;
    const gu = GETUP.find(([a, b]) => t >= a && t < b + 1);
    if (RESET.includes(t)) rag = null;
    const si = RSTRIKES.findIndex((s) => step === s * SUB);
    if (si >= 0) {
      const cur = rag ? ragToJ(rag) : biped(RANGER, keyCtl(t));
      strikeHead.push(cur.head);
      if (!rag) rag = ragFromJ(cur, RANGER);
      const vy = [12, 6.5, 5.5, 7, 6.5, 6.5, 7][si];
      const vx = (random(`lv${si}`) - 0.5) * 1.4;
      const vz = (random(`lz${si}`) - 0.5) * 1.4;
      const ax = norm([random(`la${si}`) - 0.5, 0.2, random(`lb${si}`) - 0.5]);
      ragLaunch(rag, dt, [vx, vy, vz], ax, 6 + random(`ls${si}`) * 5);
      airborne = true;
      frozen = null;
    }
    if (gu && rag) {
      if (!frozen) frozen = ragToJ(rag);
      const mid = gu[0] + (gu[1] - gu[0]) * 0.55;
      const kneel = kneelCtl();
      j = t < mid
        ? jLerp(frozen, biped(RANGER, kneel), smooth(u01(t, gu[0], mid)))
        : biped(RANGER, lerpCtl(kneel, keyCtl(t), smooth(u01(t, mid, gu[1]))));
      if (t >= gu[1]) rag = null;
    } else if (rag && !isKeyed(t)) {
      ragStep(rag, dt, 16, null);
      j = ragToJ(rag);
      if (step % SUB === 0) {
        const y = j.chest[1];
        if (airborne && y < 0.4 && rag.p.every((p) => p[1] < 1.2)) {
          landings.push({f: Math.round(t), pos: [j.chest[0], 0, j.chest[2]]});
          airborne = false;
        }
      }
    } else {
      rag = null;
      frozen = null;
      j = biped(RANGER, keyCtl(t));
    }
    if (step % (SUB / 2) === 0) samples.push(j);
  }
  return {samples, landings, strikeHead};
})();
export const rangerJ = (f: number): J => sim.samples[clamp(Math.round(f * 2), 0, sim.samples.length - 1)];
export const landings = sim.landings;
export const strikeHead = sim.strikeHead;

// how many strikes he has taken by frame f (char level, scorch marks)
export const hitsBy = (f: number) => RSTRIKES.filter((s) => f >= s).length;
export const rangerFace = (f: number) => {
  const n = hitsBy(f);
  return {
    smug: f >= 158 && f < W.wrong,
    scared: (f >= 140 && f < 155) || (f >= W.wrong - 0 && f < W.wrong + 3),
    daze: n > 0 && !(f >= 566 && f < W.the3),
    char: Math.min(0.5, n * 0.08),
    hatOn: f < ZAP + 1,
    lookUp: f >= W.the3,
  };
};

// hat after the zap
export const hatFly = (f: number): {p: V; up: V} | null => {
  if (f <= ZAP) return null;
  const j = rangerJ(ZAP);
  const s = (f - ZAP) / 30;
  const v: V = [2.4, 3.4, 0.4]; // sideways, so it never covers the cloud's face
  const tl = (v[1] + Math.sqrt(v[1] * v[1] + 2 * 15 * (j.head[1] + 0.25))) / 15;
  const sl = Math.min(s, tl);
  const p: V = [j.head[0] + v[0] * sl, Math.max(0.03, j.head[1] + 0.25 + v[1] * s - 7.5 * s * s), j.head[2] + v[2] * sl];
  const spin = s < tl ? s * 12 : 0;
  return {p, up: s < tl ? norm([Math.sin(spin) * 0.6, 1, Math.cos(spin) * 0.3]) : UP};
};

// ---------------------------------------------------------------- strikes: flash state per frame
export type Strike = {f: number; kind: 'tree' | 'ranger' | 'city' | 'zap'; target: V; seed: number};
export const STRIKES: Strike[] = [
  {f: TREE_STRIKE, kind: 'tree', target: [0, 3.2, 0], seed: 1},
  ...RSTRIKES.map((f, i) => ({f, kind: 'ranger' as const, target: add(strikeHead[i], [0, 0.3, 0]), seed: 10 + i})),
  ...CITY_STRIKES.map((f, i) => ({f, kind: 'city' as const, target: [0, 47.5, 0] as V, seed: 30 + i})),
  {f: ZAP, kind: 'zap', target: add(rangerJ(ZAP).head, [0, 0.35, 0]), seed: 50},
];
export type FlashState = {mode: 'normal' | 'flash' | 'xray'; bolt: Strike | null; k: number; tint: number};
export const flashAt = (f: number): FlashState => {
  for (const s of STRIKES) {
    const k = f - s.f;
    if (k < 0 || k > 3) continue;
    if (s.kind === 'zap') return {mode: 'normal', bolt: k < 3 ? s : null, k, tint: [0.25, 0.15, 0.05, 0][k]};
    const mode = k === 0 ? (s.kind === 'ranger' ? 'xray' : 'flash') : k === 1 && s.kind === 'ranger' ? 'xray' : 'normal';
    return {mode, bolt: k < 3 ? s : null, k, tint: [0, 0, 0.35, 0.15][k]};
  }
  return {mode: 'normal', bolt: null, k: 0, tint: 0};
};

// ---------------------------------------------------------------- cameras, one per shot
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({pos: lerp3(a.pos, b.pos, k), target: lerp3(a.target, b.target, k), roll: lerp(a.roll, b.roll, k), fov: lerp(a.fov, b.fov, k)});
export const camAt = (f: number): Cam & {shake: P2} => {
  const sh = shotAt(f);
  let c: Cam;
  const j = rangerJ(f);
  switch (sh.id) {
    case 'A': {
      // low dutch wide on the lone tree, slow push
      const k = u01(f, 0, 80);
      c = camLerp({pos: [-2.2, 0.4, 6.4], target: [0.1, 2.0, 0], roll: -8, fov: 52}, {pos: [-1.6, 0.42, 5.0], target: [0.1, 1.9, 0], roll: -10, fov: 52}, k);
      break;
    }
    case 'B': {
      // side tracking on the run, settle on the stump, push in on "right?"
      const x = runX(Math.min(f, 116));
      const track: Cam = {pos: [x + 0.6, 1.0, 6.2], target: [x + 0.4, 0.95, P0[2]], roll: 0, fov: 48};
      const settle: Cam = {pos: [0.7, 1.05, 4.6], target: [0.5, 0.95, P0[2]], roll: 0, fov: 48};
      const push: Cam = {pos: [1.25, 1.62, 2.7], target: [0.95, 1.55, P0[2]], roll: 4, fov: 46};
      c = f < 116 ? track : f < W.rightQ ? camLerp(camLerp(track, settle, 1), settle, 1) : camLerp(settle, push, smooth(u01(f, W.rightQ, W.rightQ + 6)));
      if (f >= 116 && f < 128) c = camLerp({pos: [runX(116) + 0.6, 1.0, 6.2], target: [runX(116) + 0.4, 0.95, P0[2]], roll: 0, fov: 48}, settle, smooth(u01(f, 116, 128)));
      break;
    }
    case 'C':
      // straight down from the cloud
      c = {pos: [P0[0] + 0.1, 9.5, P0[2] + 1.2], target: [P0[0], 0, P0[2]], roll: 0, fov: 44};
      break;
    case 'D': {
      // worm's-eye, he drops back into frame, slow orbit
      const a = lerp(25, 60, u01(f, 220, 322));
      const d = yawDir(a);
      // while he lies where he landed, frame him there; ease back to his standing spot as he gets up
      const lp = sim.landings[0]?.pos ?? P0;
      const k = smooth(u01(f, 247, 266));
      const cx = lerp(lp[0], P0[0], k);
      const cz = lerp(lp[2], P0[2], k);
      const ty = f < 231 ? 1.6 : lerp(0.75, 1.6, k);
      c = {pos: [cx + d[0] * 3.4, 0.3, cz + d[2] * 3.4], target: [cx, ty, cz], roll: 8, fov: 60};
      break;
    }
    case 'E': {
      // the Empire State Building: crane from the street to the spire
      const k = smooth(u01(f, 322, 372));
      c = camLerp({pos: [9, 1.5, 24], target: [0, 9, 0], roll: -4, fov: 66}, {pos: [12, 34, 26], target: [0, 43, 0], roll: 5, fov: 58}, k);
      c.pos = add(c.pos, [0, 0.03 * Math.max(0, f - 372), 0]);
      break;
    }
    case 'F': {
      const base: Cam = {pos: [1.6, 0.85, 4.4], target: [0.85, 1.15, P0[2]], roll: -3, fov: 46};
      const push: Cam = {pos: [1.35, 1.05, 3.4], target: [0.85, 1.3, P0[2]], roll: -4, fov: 46};
      if (f < RSTRIKES[3]) c = camLerp(base, push, u01(f, 430, 485));
      else if (f < RSTRIKES[4]) c = {pos: [5, 3.4, 2.5], target: [P0[0], 1.5, P0[2]], roll: 10, fov: 50};
      else if (f < RSTRIKES[5]) c = {pos: [P0[0] + 0.6, 0.15, P0[2] + 2.4], target: [P0[0], 2.4, P0[2]], roll: -12, fov: 70};
      else if (f < RSTRIKES[6]) c = {pos: [P0[0] + 0.2, 9, P0[2] + 1.6], target: [P0[0], 0, P0[2]], roll: 0, fov: 50};
      else c = {pos: [-3.5, 1.6, 8.5], target: [P0[0], Math.max(1.8, j.pelvis[1] * 0.8), P0[2]], roll: 0, fov: 46};
      break;
    }
    case 'G': {
      const wide: Cam = {pos: [1.9, 0.9, 4.6], target: [0.9, 0.8, P0[2]], roll: 2, fov: 46};
      const close: Cam = {pos: [1.4, 1.45, 3.1], target: [0.9, 1.38, P0[2]], roll: 3, fov: 44};
      c = camLerp(wide, close, smooth(u01(f, 571, W.one + 4)));
      break;
    }
    default: {
      // H: low behind the ranger, looking up at the cloud
      const k = smooth(u01(f, 600, 620));
      c = camLerp({pos: [2.2, 0.5, 4.2], target: [0.8, 1.6, P0[2]], roll: 0, fov: 50}, {pos: [1.9, 0.35, 3.6], target: [0.2, 5.0, -2.8], roll: -6, fov: 56}, k);
    }
  }
  let sx = 0;
  let sy = 0;
  for (const s of STRIKES) {
    const k = f - s.f;
    if (k >= 0 && k < 10 && s.kind !== 'zap') {
      const amp = (s.kind === 'city' ? 18 : 34) * Math.pow(0.7, k);
      sx += amp * Math.cos(k * 2.3 + s.f);
      sy += amp * Math.sin(k * 2.9 + 1);
    }
  }
  for (const l of landings) {
    const k = f - l.f;
    if (k >= 0 && k < 6) sy += 14 * Math.pow(0.6, k) * (k % 2 ? -1 : 1);
  }
  void j;
  return {...c, shake: [sx, sy]};
};
