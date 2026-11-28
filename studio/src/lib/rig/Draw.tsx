// Turns 3D ball groups into flat ink drawings: hull outline, boil, thick-thin brush ink, tapered detail lines, depth sort.
import React from 'react';
import {random} from 'remotion';
import {Ball, P2, V, View, ballOutline, clamp, hull2} from './core';

export const INK = '#15110e';
// light comes from the top left, so the ink is thick on the bottom-right side of every shape (screen space)
const SHADOW_DIR: P2 = [0.38, 0.92];

export type Shape = {fd: string; id: string | null; fill: string; ink: string; clip?: string};
export type Line = {d: string; w: number; c: string; filled: boolean};
export type Group = {key: string; z: number; merged: boolean; shapes: Shape[]; lines: Line[]; svg?: React.ReactNode};

// a part is a hull of balls, or a 3D polyline drawn as an ink line (taper = brush stroke pointed at both ends)
export type Part =
  | {balls: Ball[]; fill: string; ink?: string | null; wMul?: number; clip?: Ball[]} // clip: drawn only inside the hull of these balls
  | {line: V[]; w: number; c?: string; taper?: boolean};

const f1 = (n: number) => Math.round(n * 10) / 10;

// closed smooth path through the points (quadratic through the midpoints)
export const smoothClosed = (p: P2[]): string => {
  const n = p.length;
  const m = (i: number): P2 => [(p[i % n][0] + p[(i + 1) % n][0]) / 2, (p[i % n][1] + p[(i + 1) % n][1]) / 2];
  const s = m(0);
  let d = `M${f1(s[0])} ${f1(s[1])}`;
  for (let i = 1; i <= n; i++) {
    const c = p[i % n];
    const e = m(i);
    d += `Q${f1(c[0])} ${f1(c[1])} ${f1(e[0])} ${f1(e[1])}`;
  }
  return d + 'Z';
};

const chaikin = (p: P2[], n: number): P2[] => {
  let a = p;
  if (a.length === 2) a = [a[0], [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2], a[1]];
  for (let k = 0; k < n; k++) {
    const b: P2[] = [a[0]];
    for (let i = 0; i < a.length - 1; i++) {
      const [x0, y0] = a[i];
      const [x1, y1] = a[i + 1];
      b.push([0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1], [0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1]);
    }
    b.push(a[a.length - 1]);
    a = b;
  }
  return a;
};

// a brush stroke: a filled ribbon along the polyline, pointed at both ends (start = 0..1 how blunt the start is)
export const taperRibbon = (pts: P2[], w: number, start = 0): string => {
  const q = chaikin(pts, 3);
  const n = q.length;
  const cum = [0];
  for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const L = cum[n - 1] || 1;
  const left: P2[] = [];
  const right: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = q[Math.max(0, i - 1)];
    const b = q[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0];
    let ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    const t = cum[i] / L;
    const h = (w / 2) * Math.max(start * (1 - t), Math.pow(Math.sin(Math.PI * clamp(t)), 0.55));
    left.push([q[i][0] - ty * h, q[i][1] + tx * h]);
    right.push([q[i][0] + ty * h, q[i][1] - tx * h]);
  }
  const all = left.concat(right.reverse());
  return 'M' + all.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
};

// resample a hull to even steps and wobble it with a noise that depends only on the angle around the centre (so the
// wobble stays put while the shape moves and changes only with the boil state). Returns the fill path and the ink
// ribbon around it: thin on the lit top-left side, thick on the bottom-right side, with a slow swell along the line.
const inkShape = (poly: P2[], id: string, boil: number, amp: number, w: number): {fd: string; id: string | null} => {
  const n = poly.length;
  let per = 0;
  const seg: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    seg.push(l);
    per += l;
  }
  const m = clamp(Math.round(per / 18), 10, 72);
  const step = per / m;
  const out: P2[] = [];
  let i = 0;
  let acc = 0;
  for (let k = 0; k < m; k++) {
    const t = k * step;
    while (i < n - 1 && acc + seg[i] < t) {
      acc += seg[i];
      i++;
    }
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const u = seg[i] > 1e-6 ? (t - acc) / seg[i] : 0;
    out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  let cx = 0;
  let cy = 0;
  for (const q of out) {
    cx += q[0];
    cy += q[1];
  }
  cx /= m;
  cy /= m;
  const ph = [0, 1, 2, 3].map((j) => random(`${id}-${boil}-${j}`) * Math.PI * 2);
  const a = Math.min(amp, per / 90);
  const pts = out.map((q) => {
    const dx = q[0] - cx;
    const dy = q[1] - cy;
    const th = Math.atan2(dy, dx);
    const r = Math.hypot(dx, dy) || 1;
    const nz = a * (Math.sin(2 * th + ph[0]) + 0.6 * Math.sin(3 * th + ph[1]) + 0.4 * Math.sin(5 * th + ph[2]));
    return [q[0] + (dx / r) * nz, q[1] + (dy / r) * nz] as P2;
  });
  if (w <= 0) return {fd: smoothClosed(pts), id: null};
  const outer = pts.map((p, k) => {
    const a2 = pts[(k - 1 + m) % m];
    const b2 = pts[(k + 1) % m];
    let nx = b2[1] - a2[1];
    let ny = -(b2[0] - a2[0]);
    const l = Math.hypot(nx, ny) || 1;
    nx /= l;
    ny /= l;
    if (nx * (p[0] - cx) + ny * (p[1] - cy) < 0) {
      nx = -nx;
      ny = -ny;
    }
    const s = clamp(0.5 + 0.5 * (nx * SHADOW_DIR[0] + ny * SHADOW_DIR[1]));
    const th = Math.atan2(p[1] - cy, p[0] - cx);
    const swell = 1 + 0.22 * Math.sin(3 * th + ph[3]);
    const wi = w * (0.45 + 1.15 * s * s) * swell;
    return [p[0] + nx * wi, p[1] + ny * wi] as P2;
  });
  return {fd: smoothClosed(pts), id: smoothClosed(outer)};
};

export const proj2 = (v: View, pts: V[]): P2[] | null => {
  const out: P2[] = [];
  for (const p of pts) {
    const s = v.proj(p);
    if (s.z < 0.15) return null;
    out.push([s.x, s.y]);
  }
  return out;
};

export const line3 = (v: View, pts: V[]): string | null => {
  const q = proj2(v, pts);
  return q ? q.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join('') : null;
};

// a flat circle lying on the ground (jitter = static wobble of the radius, for hand-drawn patches)
export const groundCircle = (v: View, c: V, r: number, n = 22, squash = 1, jitter = 0, seed = ''): string | null => {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + jitter * (random(`${seed}-${i}`) - 0.5));
    const s = v.proj([c[0] + Math.cos(a) * rr, c[1], c[2] + Math.sin(a) * rr * squash]);
    if (s.z < 0.2) return null;
    pts.push([s.x, s.y]);
  }
  return smoothClosed(pts);
};

export class Scene {
  groups: Group[] = [];
  constructor(public v: View, public boil: number, public inkWorld = 0.032) {}

  pxPerUnit(p: V) {
    return this.v.f / Math.max(0.2, this.v.cam(p)[2]);
  }

  // true when a surface at p with outward normal n faces the camera
  facing(p: V, n: V, bias = 0) {
    const d: V = [this.v.pos[0] - p[0], this.v.pos[1] - p[1], this.v.pos[2] - p[2]];
    const l = Math.hypot(d[0], d[1], d[2]) || 1;
    return (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / l > bias;
  }

  // raw SVG at a depth (in-world typography, decals): sorted with the drawn groups, so nearer shapes cover it
  raw(key: string, z: number, svg: React.ReactNode) {
    this.groups.push({key, z, merged: false, shapes: [], lines: [], svg});
  }

  // merged = draw every outline first and every fill after, so joints inside the group show no inner line
  group(key: string, parts: Part[], o: {merged?: boolean; zBias?: number; z?: number; boil?: number} = {}) {
    const shapes: Shape[] = [];
    const lines: Line[] = [];
    let zs = 0;
    let zn = 0;
    parts.forEach((pt, i) => {
      if ('line' in pt) {
        const q = proj2(this.v, pt.line);
        if (!q) return;
        const mp = pt.line[Math.floor(pt.line.length / 2)];
        const z = this.v.cam(mp)[2];
        zs += z;
        zn++;
        const w = clamp((pt.w * this.v.f) / z, 2, 48);
        if (pt.taper) lines.push({d: taperRibbon(q, w), w, c: pt.c ?? INK, filled: true});
        else lines.push({d: q.map((p, k) => `${k ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join(''), w, c: pt.c ?? INK, filled: false});
        return;
      }
      let pts: P2[] = [];
      let z = 0;
      let k = 0;
      for (const b of pt.balls) {
        const o2 = ballOutline(this.v, b);
        if (!o2.length) continue;
        pts = pts.concat(o2);
        z += this.v.cam(b.p)[2];
        k++;
      }
      if (!k) return;
      const poly = hull2(pts);
      if (poly.length < 3) return;
      if (poly.some((q) => !Number.isFinite(q[0]) || !Number.isFinite(q[1]))) {
        if (typeof console !== 'undefined') console.warn(`skip non-finite outline ${key}`);
        return;
      }
      z /= k;
      zs += z;
      zn++;
      const w = pt.ink === null ? 0 : clamp((this.inkWorld * this.v.f) / z, 2, 11) * (pt.wMul ?? 1);
      const sh = inkShape(poly, `${key}-${i}`, o.boil ?? this.boil, clamp((this.inkWorld * this.v.f) / z, 2, 11) * 0.28, w);
      let clip: string | undefined;
      if (pt.clip) {
        let cp: P2[] = [];
        for (const b of pt.clip) cp = cp.concat(ballOutline(this.v, b, 24));
        if (cp.length > 2) clip = smoothClosed(hull2(cp));
      }
      shapes.push({...sh, fill: pt.fill, ink: pt.ink ?? INK, clip});
    });
    if (!zn) return;
    this.groups.push({key, z: o.z ?? zs / zn + (o.zBias ?? 0), merged: !!o.merged, shapes, lines});
  }
}

const LineEl: React.FC<{l: Line}> = ({l}) =>
  l.filled ? <path d={l.d} fill={l.c} /> : <path d={l.d} fill="none" stroke={l.c} strokeWidth={l.w} strokeLinecap="round" strokeLinejoin="round" />;

export const Groups: React.FC<{groups: Group[]}> = ({groups}) => {
  const g = [...groups].sort((a, b) => b.z - a.z);
  // React keys must be unique: two groups with the same key (e.g. two characters sharing a hat key) leave stale
  // shapes behind between frames of a continuous render. Duplicates get a #n suffix.
  const seen = new Map<string, number>();
  const keyOf = (k: string) => {
    const n = seen.get(k) ?? 0;
    seen.set(k, n + 1);
    return n ? `${k}#${n}` : k;
  };
  return (
    <>
      {g.map((gr) => (
        <g key={keyOf(gr.key)}>
          {gr.merged ? (
            <>
              {gr.shapes.map((s, i) => (s.id ? <path key={`s${i}`} d={s.id} fill={s.ink} /> : null))}
              {gr.shapes.map((s, i) => (
                <path key={`f${i}`} d={s.fd} fill={s.fill} />
              ))}
            </>
          ) : (
            gr.shapes.map((s, i) => {
              const body = (
                <>
                  {s.id ? <path d={s.id} fill={s.ink} /> : null}
                  <path d={s.fd} fill={s.fill} />
                </>
              );
              if (!s.clip) return <React.Fragment key={i}>{body}</React.Fragment>;
              const id = `clip-${gr.key}-${i}`;
              return (
                <React.Fragment key={i}>
                  <clipPath id={id}>
                    <path d={s.clip} />
                  </clipPath>
                  <g clipPath={`url(#${id})`}>{body}</g>
                </React.Fragment>
              );
            })
          )}
          {gr.lines.map((l, i) => (
            <LineEl key={`l${i}`} l={l} />
          ))}
          {gr.svg ?? null}
        </g>
      ))}
    </>
  );
};
