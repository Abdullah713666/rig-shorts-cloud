// Motion helpers shared by every rig video: keyed poses, blends, a run cycle, squash, and the one-simulation runner
// (keyed poses -> ragdoll at hits -> two-stage get-ups -> hard resets at cuts). Pure functions, node-safe.
import {Ctl, Dim, J, Rag, UP, V, add, biped, clamp, dot, lerp, lerp3, mul, norm, ragFromJ, ragLaunch, ragStep, ragToJ, rotAxis, smooth, sub, yawDir} from './core';

export const u01 = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const angLerp = (a: number, b: number, t: number) => a + (((((b - a) % 360) + 540) % 360) - 180) * t;

// a standing pose at pos facing yaw. crouch 0..1, daze 0..1 (sway + wobbly head), thumb 0..1 (right thumbs-up),
// lookUp -1..1, flinch 0..1. Height constants fit a 1.8-tall adult (pelvis 0.72): scale with `h` for other sizes.
export type StandO = {crouch?: number; daze?: number; t?: number; thumb?: number; lookUp?: number; headYaw?: number; flinch?: number; h?: number};
export const standCtl = (pos: V, yaw: number, o: StandO = {}): Ctl => {
  const k = o.h ?? 1;
  const f = yawDir(yaw);
  const s = yawDir(yaw + 90);
  const c = o.crouch ?? 0;
  const dz = o.daze ?? 0;
  const t = o.t ?? 0;
  const sway = dz * 0.07 * k * Math.sin(t * 0.22);
  const pelvis = add(pos, add(mul(s, sway), [0, (0.72 - 0.3 * c - 0.05 * (o.flinch ?? 0)) * k, 0]));
  const lean = norm(add(UP, add(mul(f, 0.35 * c + 0.05 * dz), mul(s, sway * 1.6))));
  const sh = add(pelvis, mul(lean, 0.5 * k));
  let handR = add(add(pelvis, mul(s, (0.3 + 0.05 * c) * k)), add(mul(f, (0.05 + 0.28 * c) * k), [0, (-0.1 + 0.18 * c) * k, 0]));
  const handL = add(add(pelvis, mul(s, (-0.3 - 0.05 * c) * k)), add(mul(f, (0.05 + 0.28 * c) * k), [0, (-0.1 + 0.18 * c) * k, 0]));
  if (o.thumb) handR = lerp3(handR, add(add(sh, mul(f, 0.32 * k)), add(mul(s, 0.14 * k), [0, -0.02 * k, 0])), o.thumb);
  return {
    pelvis, yaw, lean,
    headPitch: (o.lookUp ?? 0) * 55 - 6 + dz * 8 * Math.sin(t * 0.17),
    headYaw: (o.headYaw ?? 0) + dz * 12 * Math.sin(t * 0.13),
    handR, handL,
    footR: add(pos, add(mul(s, (0.15 + 0.12 * c) * k), add(mul(f, 0.06 * k), [0, 0.09 * k, 0]))),
    footL: add(pos, add(mul(s, (-0.15 - 0.12 * c) * k), add(mul(f, -0.04 * k), [0, 0.09 * k, 0]))),
  };
};

// halfway up from the ground: one knee down, both hands pushing on the ground (the middle of every get-up)
export const kneelCtl = (pos: V, yaw: number, k = 1): Ctl => {
  const f = yawDir(yaw);
  const s = yawDir(yaw + 90);
  return {
    pelvis: add(pos, [0, 0.42 * k, 0]), yaw, lean: norm(add(UP, mul(f, 0.9))), headPitch: 10,
    handR: add(pos, add(add(mul(f, 0.45 * k), mul(s, 0.22 * k)), [0, 0.06 * k, 0])), handL: add(pos, add(add(mul(f, 0.45 * k), mul(s, -0.22 * k)), [0, 0.06 * k, 0])),
    footR: add(pos, add(add(mul(f, 0.3 * k), mul(s, 0.16 * k)), [0, 0.09 * k, 0])), footL: add(pos, add(add(mul(f, -0.42 * k), mul(s, -0.16 * k)), [0, 0.09 * k, 0])),
  };
};

// run along a straight line from a to b between frames t0 and t1 (stride 1.35, knees low, arms beside the body)
export const runCtl = (a: V, b: V, t0: number, t1: number, t: number, k = 1): Ctl => {
  const u = u01(t, t0, t1);
  const p = lerp3(a, b, u);
  const d = norm([b[0] - a[0], 0, b[2] - a[2]], [1, 0, 0]);
  const yaw = (Math.atan2(d[0], d[2]) * 180) / Math.PI;
  const s = yawDir(yaw + 90);
  const dist = Math.hypot(b[0] - a[0], b[2] - a[2]) * u;
  const ph = dist / (1.35 * k);
  const leg = (i: number): V => {
    const w = 2 * Math.PI * (ph + i * 0.5);
    return add(add(p, mul(d, -0.45 * k * Math.cos(w))), add(mul(s, (i ? -0.13 : 0.13) * k), [0, (0.09 + Math.max(0, Math.sin(w)) * 0.17) * k, 0]));
  };
  const pelvis = add(p, [0, (0.66 + 0.07 * Math.abs(Math.cos(2 * Math.PI * ph))) * k, 0]);
  const arm = (i: number): V => {
    const c = Math.cos(2 * Math.PI * (ph + i * 0.5));
    return add(add(pelvis, mul(s, (i ? -0.27 : 0.27) * k)), add(mul(d, (0.05 + 0.3 * c) * k), [0, (0.22 + 0.2 * c) * k, 0]));
  };
  return {pelvis, yaw, lean: norm(add(UP, mul(d, 0.28))), headPitch: 4, handR: arm(0), handL: arm(1), footR: leg(0), footL: leg(1)};
};

export const lerpCtl = (a: Ctl, b: Ctl, k: number): Ctl => ({
  pelvis: lerp3(a.pelvis, b.pelvis, k),
  yaw: angLerp(a.yaw, b.yaw, k),
  lean: norm(lerp3(a.lean ?? UP, b.lean ?? UP, k)),
  headPitch: lerp(a.headPitch ?? 0, b.headPitch ?? 0, k),
  headYaw: lerp(a.headYaw ?? 0, b.headYaw ?? 0, k),
  handR: lerp3(a.handR, b.handR, k), handL: lerp3(a.handL, b.handL, k),
  footR: lerp3(a.footR, b.footR, k), footL: lerp3(a.footL, b.footL, k),
});

const DIRS = ['u', 'fwd', 'side', 'hf', 'hu', 'hs', 'toe'];
export const jLerp = (a: J, b: J, k: number): J => {
  const o: Record<string, V> = {};
  for (const key of Object.keys(a)) o[key] = lerp3((a as never)[key], (b as never)[key], k);
  for (const key of DIRS) o[key] = norm(o[key]);
  return o as unknown as J;
};

// squash (sy < 1) or stretch (sy > 1) a whole pose about the ground point under the pelvis, volume roughly kept
export const squashJ = (j: J, sy: number): J => {
  if (Math.abs(sy - 1) < 1e-3) return j;
  const c: V = [j.pelvis[0], 0, j.pelvis[2]];
  const sxz = 1 / Math.sqrt(sy);
  const o: Record<string, V> = {};
  for (const [k, p] of Object.entries(j)) o[k] = DIRS.includes(k) ? p : [c[0] + (p[0] - c[0]) * sxz, p[1] * sy, c[2] + (p[2] - c[2]) * sxz];
  return o as unknown as J;
};
// the squash curve after an impact (frames 0..5), and a stretch for anticipation
export const SQUASH_AFTER = [0.84, 0.88, 0.95, 1.04, 1.02, 1];

// ---------------------------------------------------------------- the one simulation per actor
export type Hit = {f: number; vel: V; axis: V; spin: number};
export type ActorSim = {
  dim: Dim;
  frames: number;
  keyCtl: (t: number) => Ctl; // keyed pose at any time
  keyJ?: (t: number) => J | null; // optional: a keyed pose given as joints (rotated bodies: falling, lying); null = use keyCtl
  isKeyed: (t: number) => boolean; // true where the keyed pose rules (outside hits)
  hits: Hit[]; // ragdoll launches (a launch mid-air works)
  getups: {from: number; to: number; at: V; yaw: number}[]; // ragdoll -> kneel at `at` -> keyed pose; start after the landing
  resets?: number[]; // drop the ragdoll at these frames (hidden by a cut)
  gravity?: number;
};
export type Landing = {f: number; pos: V};
export const simulate = (a: ActorSim) => {
  const SUB = 6;
  const dt = 1 / 30 / SUB;
  const samples: J[] = [];
  const landings: Landing[] = [];
  const hitHead: V[] = [];
  let rag: Rag | null = null;
  let frozen: J | null = null;
  let airborne = false;
  const keyed = (t: number): J => a.keyJ?.(t) ?? biped(a.dim, a.keyCtl(t));
  for (let step = 0; step <= a.frames * SUB; step++) {
    const t = step / SUB;
    let j: J;
    if (a.resets?.includes(t)) rag = null;
    const hit = a.hits.find((h) => step === h.f * SUB);
    if (hit) {
      const cur = rag ? ragToJ(rag) : keyed(t);
      hitHead.push(cur.head);
      if (!rag) rag = ragFromJ(cur, a.dim);
      ragLaunch(rag, dt, hit.vel, norm(hit.axis), hit.spin);
      airborne = true;
      frozen = null;
    }
    const gu = a.getups.find((g) => t >= g.from && t < g.to + 1);
    if (gu && rag) {
      if (!frozen) frozen = ragToJ(rag);
      const mid = gu.from + (gu.to - gu.from) * 0.55;
      const kneel = kneelCtl(gu.at, gu.yaw);
      j = t < mid ? jLerp(frozen, biped(a.dim, kneel), smooth(u01(t, gu.from, mid))) : biped(a.dim, lerpCtl(kneel, a.keyCtl(t), smooth(u01(t, mid, gu.to))));
      if (t >= gu.to) rag = null;
    } else if (rag && !a.isKeyed(t)) {
      ragStep(rag, dt, a.gravity ?? 16, null);
      j = ragToJ(rag);
      if (step % SUB === 0 && airborne && j.chest[1] < 0.4 && rag.p.every((p) => p[1] < 1.2)) {
        landings.push({f: Math.round(t), pos: [j.chest[0], 0, j.chest[2]]});
        airborne = false;
      }
    } else {
      rag = null;
      frozen = null;
      j = keyed(t);
    }
    if (step % (SUB / 2) === 0) samples.push(j);
  }
  // J at any frame, half-frames included (for smears): index = 2 * frame
  const at = (f: number): J => samples[clamp(Math.round(f * 2), 0, samples.length - 1)];
  return {at, landings, hitHead};
};

// ---------------------------------------------------------------- whole-body transforms (falling, tumbling, lying down)
// every point of a pose moved by `fp`, every direction turned by `fd`
export const mapJ = (j: J, fp: (p: V) => V, fd: (d: V) => V): J => {
  const o: Record<string, V> = {};
  for (const [k, p] of Object.entries(j)) o[k] = DIRS.includes(k) ? norm(fd(p)) : fp(p);
  return o as unknown as J;
};
// rotate a pose about the point c around the unit axis by deg
export const rotJ = (j: J, c: V, axis: V, deg: number): J =>
  mapJ(j, (p) => add(c, rotAxis(sub(p, c), axis, deg)), (d) => rotAxis(d, axis, deg));
export const moveJ = (j: J, d: V): J => mapJ(j, (p) => add(p, d), (x) => x);
// squash (s < 1) or stretch a pose along any axis through c, volume roughly kept
export const squashAbout = (j: J, c: V, axis: V, s: number): J => {
  if (Math.abs(s - 1) < 1e-3) return j;
  const k = 1 / Math.sqrt(s);
  return mapJ(j, (p) => {
    const d = sub(p, c);
    const along = dot(d, axis);
    const perp = sub(d, mul(axis, along));
    return add(c, add(mul(axis, along * s), mul(perp, k)));
  }, (x) => x);
};
