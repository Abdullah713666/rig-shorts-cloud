// "Don't poke the bear": choreography only (no drawing). Everything is a pure function of the frame.
// Directions are given as "alpha": degrees around the bear, 0 = toward the main camera, +90 = screen right.
import {
  Cam, Ctl, Dim, J, P2, RI, Rag, UP, V, add, biped, clamp, dot, len, lerp, lerp3, mul, norm, ragFromJ, ragLaunch, ragStep, ragToJ,
  smooth, sub, yawDir,
} from '../rig/core';

export const N = 134;
export const CAMAZ = 56;
export const dirA = (alpha: number): V => yawDir(CAMAZ + alpha);
export const pol = (alpha: number, r: number, y: number): V => {
  const d = dirA(alpha);
  return [d[0] * r, y, d[2] * r];
};

export const BEAR: Dim = {hipW: 0.36, shW: 0.6, spine: 1.15, neck: 0.02, headR: 0.52, uArm: 0.8, fArm: 0.8, thigh: 0.55, shin: 0.5};
export const KID: Dim = {hipW: 0.085, shW: 0.15, spine: 0.32, neck: 0.02, headR: 0.2, uArm: 0.2, fArm: 0.19, thigh: 0.22, shin: 0.2};

// the exposure sheet of the action (frames)
export const T = {
  ant: 22, reach: 28, grab: 30, lift: 33, top: 41, down: 43, hitA: 47, sw1: 52, hitB: 62, sw2: 67, hitC: 77,
  wind: 82, hang: 89, thr: 91, rel: 94, ft: 100, rest: 106, shade: 110, twinkle: 112, turn: 118, turned: 124,
};
const THROW_A = -140;
export const DTHROW = norm(add(dirA(THROW_A), mul(UP, 0.9)));

const u01 = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eIn = (x: number) => x * x;
const eOut = (x: number) => 1 - (1 - x) * (1 - x);
const bez = (a: V, c: V, b: V, t: number): V => lerp3(lerp3(a, c, t), lerp3(c, b, t), t);
const deg = (r: number) => (r * 180) / Math.PI;

// ---------------------------------------------------------------- the camper before he is grabbed (keyed)
const KP = pol(6, 1.75, 0);
const KYAW = CAMAZ + 6 + 180;
const BELLY: V = [0, 1.38, 0];
export const CAM1_POS = pol(52, 4.8, 0.22);
const CAM1_TGT: V = pol(6, 0.98, 1.5);

export const pokeExt = (t: number) => {
  for (const p of [4, 10, 16]) {
    if (t >= p - 3 && t < p - 1) return -0.6;
    if (t >= p - 1 && t < p + 2) return 1;
  }
  return 0;
};

const kidCtl = (t: number): Ctl => {
  const f = yawDir(KYAW);
  const s = yawDir(KYAW + 90);
  const ext = t < T.ant ? pokeExt(t) : 0;
  const scared = t >= 26;
  const shake = scared ? (Math.floor(t) % 2 ? 0.014 : -0.014) : 0;
  const pelvis = add(KP, add(mul(f, 0.05 * ext), [shake, 0.5 - (scared ? 0.03 : 0), 0]));
  const sh = add(pelvis, [0, 0.32, 0]);
  const up: V = [0, 0.5, 0];
  const sT = yawDir(KYAW + 90 - 55); // the shoulders' side once he has twisted round
  return {
    pelvis,
    yaw: KYAW,
    lean: norm(add(UP, mul(f, 0.3 * ext))),
    twist: t >= 24 ? -55 : 0,
    look: t >= 24 ? norm(sub(CAM1_POS, add(pelvis, [0, 0.5, 0]))) : undefined,
    headPitch: 28,
    handL: scared ? add(add(sh, up), mul(sT, -0.32)) : add(add(sh, mul(s, -0.15)), add(mul(f, 0.19 + 0.17 * ext), [0, -0.06, 0])),
    handR: scared ? add(add(sh, up), mul(sT, 0.32)) : add(pelvis, add(mul(s, 0.2), [0, 0.03, 0])),
    footR: add(KP, add(mul(s, 0.09), [0, 0.07, 0])),
    footL: add(KP, add(mul(s, -0.09), [0, 0.07, 0])),
  };
};
const G: V = add(biped(KID, kidCtl(T.grab)).anL, [0, 0.03, 0]);

// ---------------------------------------------------------------- the bear: one hand path + a body that follows it
const A = {a: -40, r: 1.8};
const B = {a: 48, r: 1.8};
const C = {a: 5, r: 1.75};
const REST = pol(3 - 80, 0.95, 0.95);
const ANT = pol(-100, 0.85, 3.35);
const TOP1 = pol(-60, 0.35, 3.85);
const TOP1B = pol(-100, 0.45, 3.8);
const PA = pol(A.a, A.r, 0.2);
const PC = pol(C.a, C.r, 0.2);
const WIND = pol(40, 0.8, 3.3);
const WINDB = pol(40, 1.05, 3.05);
const RELP = add([0, 2.5, 0], mul(DTHROW, 2.3));
const FT = pol(THROW_A + 30, 1.2, 1.2);
const REST2 = pol(-128 - 80, 0.95, 0.95);
const SHADE = add([0, 2.95, 0], add(mul(dirA(-128), 0.62), mul(dirA(-218), 0.25)));
const REST3 = pol(57 - 80, 0.95, 0.95);

// time warp of a swing: slow lift, fast slam
const swS = (u: number) => 0.3 * u + 0.7 * Math.pow(u, 2.4);
const swing = (p0: {a: number; r: number}, p1: {a: number; r: number}, u: number): V => {
  const s = swS(u);
  const al = lerp(p0.a, p1.a, smooth(s));
  const r = 0.3 + (lerp(p0.r, p1.r, s) - 0.3) * Math.pow(Math.abs(1 - 2 * s), 0.75);
  return pol(al, r, 0.2 + 3.6 * Math.pow(Math.sin(Math.PI * s), 0.7));
};

export const handL = (t: number): V => {
  if (t < T.ant) return REST;
  if (t < T.reach) return bez(REST, add(REST, [0, 1.4, 0]), ANT, eOut(u01(t, T.ant, T.reach)));
  if (t < T.grab) return bez(ANT, pol(0, 1.6, 2.6), G, eIn(u01(t, T.reach, T.grab)));
  if (t < T.lift) return G;
  if (t < T.top) return bez(G, pol(6, 2.3, 2.9), TOP1, eOut(u01(t, T.lift, T.top)));
  if (t < T.down) return lerp3(TOP1, TOP1B, u01(t, T.top, T.down));
  if (t < T.hitA) return bez(TOP1B, pol(A.a, 1.7, 3.7), PA, eIn(u01(t, T.down, T.hitA)));
  if (t < T.sw1) return PA;
  if (t < T.hitB) return swing(A, B, u01(t, T.sw1, T.hitB));
  if (t < T.sw2) return pol(B.a, B.r, 0.2);
  if (t < T.hitC) return swing(B, C, u01(t, T.sw2, T.hitC));
  if (t < T.wind) return PC;
  if (t < T.hang) return bez(PC, pol(25, 2.2, 3.2), WIND, eOut(u01(t, T.wind, T.hang)));
  if (t < T.thr) return lerp3(WIND, WINDB, u01(t, T.hang, T.thr));
  if (t < T.rel) return bez(WINDB, pol(40, 0.2, 4.3), RELP, eIn(u01(t, T.thr, T.rel)));
  if (t < T.ft) return bez(RELP, add(RELP, [0, -0.6, 0]), FT, eOut(u01(t, T.rel, T.ft)));
  if (t < T.rest) return lerp3(FT, REST2, smooth(u01(t, T.ft, T.rest)));
  if (t < T.shade) return bez(REST2, add(REST2, [0, 1.2, 0]), SHADE, eOut(u01(t, T.rest, T.shade)));
  if (t < T.turn) return SHADE;
  return bez(SHADE, add(REST3, [0, 1.6, 0]), REST3, smooth(u01(t, T.turn, T.turned)));
};

export const yawAlpha = (t: number) => {
  if (t < T.down) return 3;
  if (t < T.hitA) return lerp(3, A.a + 12, smooth(u01(t, T.down, T.hitA)));
  if (t < T.sw1) return A.a + 12;
  if (t < T.hitB) return lerp(A.a + 12, B.a + 12, smooth(swS(u01(t, T.sw1, T.hitB))));
  if (t < T.sw2) return B.a + 12;
  if (t < T.hitC) return lerp(B.a + 12, C.a + 12, smooth(swS(u01(t, T.sw2, T.hitC))));
  if (t < T.wind) return C.a + 12;
  if (t < T.hang) return lerp(C.a + 12, -128, smooth(u01(t, T.wind, T.hang)));
  if (t < T.turn) return -128;
  return lerp(-128, 57, smooth(u01(t, T.turn, T.turned)));
};

const hopOf = (u: number, a: number, b: number, h: number) => h * Math.sin(Math.PI * clamp((u - a) / (b - a)));
export const hopY = (t: number) => {
  if (t >= T.sw1 && t < T.hitB) return hopOf(u01(t, T.sw1, T.hitB), 0.25, 0.9, 0.55);
  if (t >= T.sw2 && t < T.hitC) return hopOf(u01(t, T.sw2, T.hitC), 0.25, 0.9, 0.55);
  if (t >= T.wind && t < T.hang) return hopOf(u01(t, T.wind, T.hang), 0.15, 0.85, 0.3);
  if (t >= T.turn && t < T.turned) return hopOf(u01(t, T.turn, T.turned), 0, 1, 0.25);
  return 0;
};

export const bearCtl = (t: number): Ctl => {
  const H = handL(t);
  const yaw = CAMAZ + yawAlpha(t);
  const fwd0 = yawDir(yaw);
  const side0 = yawDir(yaw + 90);
  const act = Math.min(smooth(u01(t, T.ant, T.ant + 2)), 1 - smooth(u01(t, T.ft, T.rest)));
  const h: V = [H[0], 0, H[2]];
  const dh = len(h);
  const hd = dh > 0.05 ? mul(h, 1 / dh) : fwd0;
  const k = act * clamp((2.6 - H[1]) / 2.4) * clamp(dh / 1.9);
  const high = act * clamp((H[1] - 2.6) / 1.2);
  const hop = hopY(t);
  const rock = t < T.ant && pokeExt(t) > 0.5 ? 1 : 0;
  const pelvis: V = add(mul(hd, 0.45 * k), [0, 1.13 - 0.42 * k + 0.04 * high + hop, 0]);
  const th = deg(Math.atan2(-dot(hd, side0), dot(hd, fwd0)));
  const idleR = add(pelvis, add(add(mul(side0, 0.85), mul(fwd0, 0.1)), [0, -0.05, 0]));
  const actR = add([pelvis[0], pelvis[1] + 0.35 + 0.9 * k + 0.5 * high, pelvis[2]], add(mul(side0, 1.0), mul(hd, -0.55 * k)));
  let look: V | undefined;
  if (t >= T.ant && t < T.rel) look = norm(lerp3(fwd0, norm(sub(H, [0, 2.7, 0])), 0.6));
  else if (t >= T.rel && t < T.turn) look = norm(lerp3(fwd0, DTHROW, 0.7));
  return {
    pelvis,
    yaw,
    lean: norm(add(add(UP, mul(hd, 1.25 * k)), mul(fwd0, -0.16 * high - 0.07 * rock))),
    twist: clamp((90 - th) * 0.55 * k, -80, 80),
    look,
    headPitch: t >= T.turn ? -12 : -22,
    handL: H,
    handR: lerp3(idleR, actR, act),
    footR: add(add(mul(side0, 0.44), mul(fwd0, 0.04)), [0, 0.14 + 0.9 * hop, 0]),
    footL: add(add(mul(side0, -0.44), mul(fwd0, 0.04)), [0, 0.14 + 0.9 * hop, 0]),
  };
};
export const bearJ = (t: number): J => biped(BEAR, bearCtl(t));

export const bearFace = (t: number) => {
  const anger = t < T.lift ? smooth(u01(t, 14, 20)) : t < T.rel ? 0.55 : 0.55 * (1 - smooth(u01(t, T.rel, T.ft)));
  const lid = t >= 128 && t < 130 ? 1 : t >= 18 && t < T.lift ? 0.25 : 0.5;
  const belly = pokeExt(t) > 0.5 ? -1 : pokeExt(t - 2) > 0.5 ? 0.6 : 0;
  return {anger, lid, belly};
};

// ---------------------------------------------------------------- the camper: keyed, then a ragdoll pinned by one ankle, then thrown
const SUB = 6;
export type Impact = {f: number; pos: V};
const sim = (() => {
  const samples: J[] = []; // index = 2 * frame (half-frames are kept for smear frames)
  const impacts: Impact[] = [];
  let rag: Rag | null = null;
  let maxY = 0;
  const dt = 1 / 30 / SUB;
  for (let step = 0; step <= N * SUB; step++) {
    const t = step / SUB;
    if (t < T.grab) {
      if (step % (SUB / 2) === 0) samples.push(biped(KID, kidCtl(t)));
      continue;
    }
    if (!rag) rag = ragFromJ(biped(KID, kidCtl(T.grab)), KID);
    else {
      const pinned = t <= T.rel;
      if (step === T.rel * SUB + 1) ragLaunch(rag, dt, mul(DTHROW, 55), dirA(THROW_A + 90), 9);
      ragStep(rag, dt, pinned ? 16 : 8, pinned ? {i: RI.anL, pos: bearJ(t).haL} : null);
    }
    if (step % (SUB / 2) === 0) {
      const j = ragToJ(rag);
      samples.push(j);
      if (step % SUB === 0 && t <= T.rel) {
        const y = j.chest[1];
        if (y < 0.3 && maxY > 0.9) {
          impacts.push({f: Math.round(t), pos: [j.chest[0], 0, j.chest[2]]});
          maxY = y;
        } else maxY = Math.max(maxY, y);
      }
    }
  }
  return {samples, impacts};
})();
export const impacts = sim.impacts;
export const kidJ = (f: number): J => sim.samples[clamp(Math.round(f * 2), 0, sim.samples.length - 1)];
export const kidFace = (f: number) => ({scared: f >= 24, held: f >= T.grab, gone: f >= T.twinkle});

// loose props: a thing that is carried until frame t0, then flies and comes to rest on the ground
const tossed = (p0: V, v: V, g: number, t: number, restY: number) => {
  const s = t / 30;
  const y = p0[1] + v[1] * s - 0.5 * g * s * s;
  // time of landing
  const tl = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * (p0[1] - restY))) / g;
  const sl = Math.min(s, tl);
  return {p: [p0[0] + v[0] * sl, Math.max(restY, y), p0[2] + v[2] * sl] as V, landed: s >= tl, air: sl};
};

const STICK_T = 26;
export const stickAt = (f: number): {a: V; b: V} => {
  const t = Math.min(f, STICK_T);
  const j = biped(KID, kidCtl(t));
  const dir = norm(sub(BELLY, j.haL));
  const a0 = sub(j.haL, mul(dir, 0.1));
  const b0 = add(j.haL, mul(dir, 0.72));
  if (f <= STICK_T) return {a: a0, b: b0};
  const side = yawDir(KYAW + 90);
  const m = tossed(lerp3(a0, b0, 0.5), add(mul(side, -1.6), [0, 2.4, 0]), 24, f - STICK_T, 0.03);
  const spin = m.landed ? 0 : m.air * 14;
  const flat = norm([dir[0], 0, dir[2]]);
  const d = m.landed ? flat : norm(add(mul(flat, Math.cos(spin + 0.8)), mul(UP, Math.sin(spin + 0.8))));
  return {a: sub(m.p, mul(d, 0.41)), b: add(m.p, mul(d, 0.41))};
};

// the hat stays on the head until the first slam knocks it off
export const hatAt = (f: number): {on: boolean; p: V; up: V} => {
  const f0 = impacts.length ? impacts[0].f : 9999;
  if (f <= f0) {
    const j = kidJ(f);
    return {on: true, p: j.head, up: j.hu};
  }
  const j = kidJ(f0);
  const m = tossed(add(j.head, [0, 0.1, 0]), add(mul(dirA(-70), 1.5), [0, 5.2, 0]), 15, f - f0, 0.05);
  const wob = m.landed ? 0 : m.air * 9;
  return {on: false, p: m.p, up: norm(add(UP, mul(dirA(20), 0.5 * Math.sin(wob))))};
};

// ---------------------------------------------------------------- camera: low and tilted, crane up to a high three-quarter view, cut to a low view for the throw
export const CUT = T.rel;
export const camAt = (f: number): Cam & {shake: P2} => {
  let H: V = [0, 0, 0];
  for (let i = -3; i <= 1; i++) H = add(H, mul(handL(clamp(f + i, 0, T.rel)), 0.2));
  const c1: Cam = {pos: lerp3(CAM1_POS, CAM1_TGT, 0.04 * u01(f, 0, 30)), target: CAM1_TGT, roll: -8, fov: 56};
  const push = 0.06 * u01(f, T.top, T.rel);
  const c2: Cam = {pos: lerp3(pol(0, 6.4, 5.4), [0, 1.7, 0], push), target: [H[0] * 0.4, 1.25 + H[1] * 0.3, H[2] * 0.4], roll: 0, fov: 50};
  let cam: Cam;
  if (f < CUT) {
    const k = smooth(u01(f, T.ant, T.top - 1));
    cam = {pos: lerp3(c1.pos, c2.pos, k), target: lerp3(c1.target, c2.target, k), roll: lerp(c1.roll, c2.roll, k), fov: lerp(c1.fov, c2.fov, k)};
  } else {
    const k = smooth(u01(f, CUT, CUT + 14));
    const far = add(mul(dirA(THROW_A), 5), [0, 6.0, 0]);
    const near = add(mul(dirA(THROW_A), 1.5), [0, 3.2, 0]);
    const back = smooth(u01(f, T.turn - 2, T.turned));
    cam = {pos: pol(62, 6.0, lerp(0.45, 1.7, back)), target: lerp3(lerp3(near, far, k), [0.2, 2.2, 0.2], back), roll: lerp(6, 0, back), fov: 50};
  }
  let sx = 0;
  let sy = 0;
  for (const im of impacts) {
    const k = f - im.f;
    if (k >= 0 && k < 9) {
      const amp = 30 * Math.pow(0.68, k);
      sx += amp * Math.cos(k * 2.4 + im.f);
      sy += amp * Math.sin(k * 2.9 + 1);
      cam.fov -= 3 * Math.pow(0.6, k);
    }
  }
  return {...cam, shake: [sx, sy]};
};
