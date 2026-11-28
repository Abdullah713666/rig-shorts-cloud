// Skeleton-first rig: 3D maths, a real camera, ball silhouettes, IK biped, verlet ragdoll.
// Pure functions only (no React), so the same code runs in Remotion and in a node check script.
// World: y is up, the ground is y = 0, units are arbitrary ("a bear is about 3.3 tall").

export type V = [number, number, number];
export type P2 = [number, number];

export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V) => Math.sqrt(dot(a, a));
export const dist = (a: V, b: V) => len(sub(a, b));
export const norm = (a: V, fallback: V = [0, 1, 0]): V => {
  const l = len(a);
  return l > 1e-7 ? mul(a, 1 / l) : fallback;
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const mid = (a: V, b: V): V => lerp3(a, b, 0.5);
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};
export const UP: V = [0, 1, 0];
export const rad = (d: number) => (d * Math.PI) / 180;
// yaw 0 looks along +z, yaw 90 along +x
export const yawDir = (deg: number): V => [Math.sin(rad(deg)), 0, Math.cos(rad(deg))];
// Rodrigues rotation of v about the unit axis k
export const rotAxis = (v: V, k: V, deg: number): V => {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)));
};

// ---------------------------------------------------------------- camera
export type Cam = {pos: V; target: V; roll: number; fov: number};
export type View = {
  pos: V;
  f: number;
  right: V;
  up: V;
  fwd: V;
  cam: (p: V) => V; // world -> camera space (x right, y up, z depth)
  px: (c: V) => P2; // camera space -> pixels
  proj: (p: V) => {x: number; y: number; z: number};
};

export const makeView = (c: Cam, W = 1080, H = 1920): View => {
  const fwd = norm(sub(c.target, c.pos));
  const r0 = norm(cross(fwd, UP), [1, 0, 0]);
  const u0 = cross(r0, fwd);
  const cr = Math.cos(rad(c.roll));
  const sr = Math.sin(rad(c.roll));
  const right = add(mul(r0, cr), mul(u0, sr));
  const up = sub(mul(u0, cr), mul(r0, sr));
  const f = H / 2 / Math.tan(rad(c.fov) / 2);
  const cam = (p: V): V => {
    const d = sub(p, c.pos);
    return [dot(d, right), dot(d, up), dot(d, fwd)];
  };
  const px = (q: V): P2 => [W / 2 + (f * q[0]) / q[2], H / 2 - (f * q[1]) / q[2]];
  const proj = (p: V) => {
    const q = cam(p);
    const s = px(q);
    return {x: s[0], y: s[1], z: q[2]};
  };
  return {pos: c.pos, f, right, up, fwd, cam, px, proj};
};

// ---------------------------------------------------------------- solids: every body part is the hull of a few balls
export type Ball = {p: V; r: number};

// exact outline of a ball under perspective (an ellipse, sampled)
export const ballOutline = (v: View, b: Ball, K = 14): P2[] => {
  const c = v.cam(b.p);
  if (c[2] - b.r < 0.12) return [];
  const d2 = dot(c, c);
  const k = 1 - (b.r * b.r) / d2;
  if (k <= 0.01) return [];
  const cc = mul(c, k);
  const rho = b.r * Math.sqrt(k);
  const n = mul(c, 1 / Math.sqrt(d2));
  const u = norm(cross(n, Math.abs(n[1]) < 0.9 ? UP : [1, 0, 0]));
  const w = cross(n, u);
  const out: P2[] = [];
  for (let i = 0; i < K; i++) {
    const a = (i / K) * Math.PI * 2;
    out.push(v.px(add(cc, add(mul(u, rho * Math.cos(a)), mul(w, rho * Math.sin(a))))));
  }
  return out;
};

export const hull2 = (pts: P2[]): P2[] => {
  if (pts.length < 3) return pts;
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P2[] = [];
  for (const q of p) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const hi: P2[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop();
    hi.push(q);
  }
  lo.pop();
  hi.pop();
  return lo.concat(hi);
};

// ---------------------------------------------------------------- two-bone IK
export const ik2 = (a: V, t: V, l1: number, l2: number, pole: V): {mid: V; end: V} => {
  const d = sub(t, a);
  const dir = norm(d, [0, -1, 0]);
  const L = clamp(len(d), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.999);
  const ca = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L);
  const h = l1 * Math.sqrt(Math.max(0, 1 - ca * ca));
  let pp = sub(pole, mul(dir, dot(pole, dir)));
  if (len(pp) < 1e-4) pp = cross(dir, [0.3, 0.2, 0.9]);
  pp = norm(pp);
  return {mid: add(a, add(mul(dir, l1 * ca), mul(pp, h))), end: add(a, mul(dir, L))};
};

// ---------------------------------------------------------------- biped: a whole body from a few controls
export type Dim = {hipW: number; shW: number; spine: number; neck: number; headR: number; uArm: number; fArm: number; thigh: number; shin: number};
export type Ctl = {
  pelvis: V;
  yaw: number;
  lean?: V; // direction of the spine (default straight up)
  twist?: number; // shoulders against hips, degrees
  look?: V; // world direction the face points at
  headYaw?: number;
  headPitch?: number;
  handL: V;
  handR: V;
  footL: V;
  footR: V;
};
// "R" is the side at +x when the character faces +z; "L" is the other one
export type J = {
  pelvis: V; chest: V; head: V;
  u: V; fwd: V; side: V; // torso frame: spine, forward, R side
  hf: V; hu: V; hs: V; // head frame
  shL: V; shR: V; elL: V; elR: V; haL: V; haR: V;
  hipL: V; hipR: V; knL: V; knR: V; anL: V; anR: V;
  toe: V; // direction the feet point
};

export const biped = (d: Dim, c: Ctl): J => {
  const fwd0 = yawDir(c.yaw);
  const side0: V = [Math.cos(rad(c.yaw)), 0, -Math.sin(rad(c.yaw))];
  const u = norm(c.lean ?? UP);
  const fwdB = norm(sub(fwd0, mul(u, dot(fwd0, u))), fwd0);
  const sideB = cross(u, fwdB);
  const tw = c.twist ?? 0;
  const fwd = rotAxis(fwdB, u, tw);
  const side = rotAxis(sideB, u, tw);
  const chest = add(c.pelvis, mul(u, d.spine));
  const shR = add(chest, mul(side, d.shW));
  const shL = add(chest, mul(side, -d.shW));
  const hipR = add(c.pelvis, mul(side0, d.hipW));
  const hipL = add(c.pelvis, mul(side0, -d.hipW));
  let hf: V;
  if (c.look) hf = norm(lerp3(fwd, norm(c.look), 0.85), fwd);
  else {
    const y = rotAxis(fwd, u, c.headYaw ?? 0);
    const p = rad(c.headPitch ?? 0);
    hf = norm(add(mul(y, Math.cos(p)), mul(u, Math.sin(p))));
  }
  const hu = norm(sub(u, mul(hf, dot(u, hf))), u);
  const hs = cross(hu, hf);
  const head = add(add(chest, mul(u, d.neck)), mul(hu, d.headR));
  const aR = ik2(shR, c.handR, d.uArm, d.fArm, add(add(mul(u, -0.4), mul(fwd, -0.5)), mul(side, 0.7)));
  const aL = ik2(shL, c.handL, d.uArm, d.fArm, add(add(mul(u, -0.4), mul(fwd, -0.5)), mul(side, -0.7)));
  const lR = ik2(hipR, c.footR, d.thigh, d.shin, add(add(fwd0, mul(side0, 0.3)), [0, 0.2, 0]));
  const lL = ik2(hipL, c.footL, d.thigh, d.shin, add(add(fwd0, mul(side0, -0.3)), [0, 0.2, 0]));
  return {
    pelvis: c.pelvis, chest, head, u, fwd, side, hf, hu, hs,
    shL, shR, elL: aL.mid, elR: aR.mid, haL: aL.end, haR: aR.end,
    hipL, hipR, knL: lL.mid, knR: lR.mid, anL: lL.end, anR: lR.end, toe: fwd0,
  };
};

// ---------------------------------------------------------------- verlet ragdoll with the same joints as the biped
const RN = ['hipL', 'hipR', 'shL', 'shR', 'head', 'elL', 'elR', 'haL', 'haR', 'knL', 'knR', 'anL', 'anR'] as const;
export const RI: Record<(typeof RN)[number], number> = Object.fromEntries(RN.map((n, i) => [n, i])) as never;
export type Rag = {p: V[]; q: V[]; cons: [number, number, number, number][]}; // i, j, length, kind (0 = exact, 1 = at least)

export const ragFromJ = (j: J, d: Dim): Rag => {
  const p: V[] = RN.map((n) => [...j[n]] as V);
  const cons: Rag['cons'] = [];
  const eq = (a: keyof typeof RI, b: keyof typeof RI, l?: number) => cons.push([RI[a], RI[b], l ?? dist(p[RI[a]], p[RI[b]]), 0]);
  const mn = (a: keyof typeof RI, b: keyof typeof RI, l: number) => cons.push([RI[a], RI[b], l, 1]);
  // rigid torso and a head fixed to it
  eq('hipL', 'hipR'); eq('shL', 'shR'); eq('hipL', 'shL'); eq('hipR', 'shR'); eq('hipL', 'shR'); eq('hipR', 'shL');
  eq('head', 'shL'); eq('head', 'shR'); eq('head', 'hipL'); eq('head', 'hipR');
  // limbs
  eq('shL', 'elL', d.uArm); eq('elL', 'haL', d.fArm); eq('shR', 'elR', d.uArm); eq('elR', 'haR', d.fArm);
  eq('hipL', 'knL', d.thigh); eq('knL', 'anL', d.shin); eq('hipR', 'knR', d.thigh); eq('knR', 'anR', d.shin);
  // keep limbs from folding flat or through the body
  const arm = d.uArm + d.fArm;
  const leg = d.thigh + d.shin;
  mn('shL', 'haL', arm * 0.45); mn('shR', 'haR', arm * 0.45);
  mn('hipL', 'anL', leg * 0.8); mn('hipR', 'anR', leg * 0.6);
  mn('anL', 'shL', (leg + d.spine) * 0.8); mn('anR', 'shR', (leg + d.spine) * 0.55);
  mn('haL', 'hipR', d.hipW * 2.2); mn('haR', 'hipL', d.hipW * 2.2);
  mn('knL', 'knR', d.hipW * 1.2);
  return {p, q: p.map((x) => [...x] as V), cons};
};

export const ragStep = (r: Rag, dt: number, g: number, pin: {i: number; pos: V} | null, damp = 0.996, groundR = 0.06, iters = 12) => {
  const n = r.p.length;
  for (let i = 0; i < n; i++) {
    const p = r.p[i];
    const q = r.q[i];
    const nx: V = [p[0] + (p[0] - q[0]) * damp, p[1] + (p[1] - q[1]) * damp - g * dt * dt, p[2] + (p[2] - q[2]) * damp];
    r.q[i] = p;
    r.p[i] = nx;
  }
  for (let it = 0; it < iters; it++) {
    if (pin) r.p[pin.i] = [...pin.pos] as V;
    for (const [a, b, l, kind] of r.cons) {
      const d = sub(r.p[b], r.p[a]);
      const L = len(d);
      if (L < 1e-6 || (kind === 1 && L >= l)) continue;
      const k = (L - l) / L / 2;
      const wa = pin && pin.i === a ? 0 : pin && pin.i === b ? 2 : 1;
      const wb = 2 - wa;
      r.p[a] = add(r.p[a], mul(d, k * wa));
      r.p[b] = sub(r.p[b], mul(d, k * wb));
    }
    for (let i = 0; i < n; i++) {
      if (pin && pin.i === i) continue;
      if (r.p[i][1] < groundR) {
        r.p[i] = [lerp(r.p[i][0], r.q[i][0], 0.35), groundR, lerp(r.p[i][2], r.q[i][2], 0.35)];
      }
    }
  }
  if (pin) r.p[pin.i] = [...pin.pos] as V;
  ragKnees(r);
};

// knees are hinges: if a knee has folded backward (behind the hip-ankle line, against the body's forward), mirror it
// to the front, and its previous position too so no velocity is injected
export const ragKnees = (r: Rag) => {
  const g = (i: number) => r.p[i];
  const pelvis = mid(g(RI.hipL), g(RI.hipR));
  const chest = mid(g(RI.shL), g(RI.shR));
  const u = norm(sub(chest, pelvis));
  const side = norm(sub(g(RI.hipR), g(RI.hipL)), [1, 0, 0]);
  const fwd = norm(cross(side, u), [0, 0, 1]);
  for (const [hi, ki, ai] of [[RI.hipL, RI.knL, RI.anL], [RI.hipR, RI.knR, RI.anR]]) {
    const leg = norm(sub(g(ai), g(hi)));
    const fp = norm(sub(fwd, mul(leg, dot(fwd, leg))), fwd);
    const m = mid(g(hi), g(ai));
    const off = dot(sub(g(ki), m), fp);
    if (off < 0) {
      r.p[ki] = sub(r.p[ki], mul(fp, 2 * off));
      r.q[ki] = sub(r.q[ki], mul(fp, 2 * dot(sub(r.q[ki], m), fp)));
    }
  }
};

export const ragToJ = (r: Rag): J => {
  const g = (n: keyof typeof RI) => r.p[RI[n]];
  const pelvis = mid(g('hipL'), g('hipR'));
  const chest = mid(g('shL'), g('shR'));
  const u = norm(sub(chest, pelvis));
  const side = norm(sub(g('shR'), g('shL')), [1, 0, 0]);
  const fwd = norm(cross(side, u), [0, 0, 1]);
  const head = g('head');
  const hu = norm(sub(head, chest), u);
  const hf = norm(sub(fwd, mul(hu, dot(fwd, hu))), fwd);
  const hs = cross(hu, hf);
  return {
    pelvis, chest, head, u, fwd, side, hf, hu, hs,
    shL: g('shL'), shR: g('shR'), elL: g('elL'), elR: g('elR'), haL: g('haL'), haR: g('haR'),
    hipL: g('hipL'), hipR: g('hipR'), knL: g('knL'), knR: g('knR'), anL: g('anL'), anR: g('anR'), toe: fwd,
  };
};

// set every particle's velocity (units per second) for a release: linear + spin about an axis through the centre
export const ragLaunch = (r: Rag, dt: number, vel: V, axis: V, spin: number) => {
  let c: V = [0, 0, 0];
  for (const p of r.p) c = add(c, p);
  c = mul(c, 1 / r.p.length);
  r.q = r.p.map((p) => {
    const v = add(vel, mul(cross(axis, sub(p, c)), spin));
    return sub(p, mul(v, dt));
  });
};
