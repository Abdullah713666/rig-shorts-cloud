// World helpers shared by rig videos: 3D polygons clipped at the camera plane (panels, ground decals), ink lines, puffs,
// a word written flat on the ground, and the flash mode the panels follow. (Video 07 is the first user; older videos keep
// their own copies.)
import React from 'react';
import {random} from 'remotion';
import {V, View, add, mul} from './core';
import {INK, Scene, groundCircle} from './Draw';
import {FlashMode, mixHex} from './kit';

let MODE: FlashMode = 'normal';
export const setMode = (m: FlashMode) => {
  MODE = m;
};
export const modeFill = (c: string) => (MODE === 'flash' ? INK : MODE === 'xray' ? '#0f1d3a' : c);
export const modeStroke = (c: string) => (MODE === 'flash' ? INK : MODE === 'xray' ? '#050a18' : c);
export const isNormal = () => MODE === 'normal';

const NEAR = 0.25;
export const polyPath = (v: View, pts: V[]): string | null => {
  const c = pts.map((p) => v.cam(p));
  const out: V[] = [];
  for (let i = 0; i < c.length; i++) {
    const a = c[i];
    const b = c[(i + 1) % c.length];
    if (a[2] >= NEAR) out.push(a);
    if (a[2] >= NEAR !== b[2] >= NEAR) {
      const t = (NEAR - a[2]) / (b[2] - a[2]);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]);
    }
  }
  if (out.length < 3) return null;
  return 'M' + out.map((q) => v.px(q).map((n) => n.toFixed(1)).join(' ')).join('L') + 'Z';
};
export const inkW = (v: View, p: V, k = 1) => Math.max(1.5, Math.min(9, (0.03 * v.f) / Math.max(0.3, v.cam(p)[2]))) * k;
export const centroid = (pts: V[]) => pts.reduce((a, b) => add(a, mul(b, 1 / pts.length)), [0, 0, 0] as V);
// an inked flat polygon in the depth sort
export const panel = (sc: Scene, key: string, pts: V[], fill: string, z: number, ink = true, k = 1.4) => {
  const d = polyPath(sc.v, pts);
  if (!d) return;
  sc.raw(key, z, <path d={d} fill={modeFill(fill)} stroke={ink ? modeStroke(INK) : 'none'} strokeWidth={inkW(sc.v, centroid(pts), k)} strokeLinejoin="round" />);
};
// ground decals (drawn inside the Backdrop, under everything that stands)
export const decal = (v: View, key: string, pts: V[], fill: string, o = 1) => {
  const d = polyPath(v, pts);
  return d ? <path key={key} d={d} fill={fill} opacity={o} /> : null;
};
export const decalLine = (v: View, key: string, pts: V[], w: number, c: string, o = 1) => {
  const q = pts.map((p) => v.cam(p));
  if (q.some((p) => p[2] < NEAR)) return null;
  const s = q.map((p) => v.px(p));
  const z = q.reduce((a, p) => a + p[2], 0) / q.length;
  const ww = Math.max(1.2, Math.min(40, (w * v.f) / z));
  return <path key={key} d={'M' + s.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')} fill="none" stroke={c} strokeWidth={ww} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
};
export const line = (sc: Scene, key: string, pts: V[], w: number, c: string, z?: number) => sc.group(key, [{line: pts, w, c, taper: true}], z === undefined ? {} : {z});

// soft round puffs rising from a moving point (dust, steam, smoke)
export const puffs = (sc: Scene, f: number, tag: string, from: number, to: number, at: (t: number) => V, every: number, life: number, col: string, fade: string, rise = 0.04, r0 = 0.1, grow = 0.012, ink = 0.35) => {
  for (let b = from; b <= Math.min(f, to); b += every) {
    const age = f - b;
    if (age > life) continue;
    const a2 = Math.floor(age / 2) * 2;
    const p0 = at(b);
    const p = add(p0, [(random(`${tag}x${b}`) - 0.5) * 0.4, rise * a2 + 0.03, (random(`${tag}z${b}`) - 0.5) * 0.5]);
    const r = r0 + grow * a2;
    sc.group(`${tag}${b}`, [{balls: [{p, r}, {p: add(p, [r * 0.7, r * 0.3, 0]), r: r * 0.75}], fill: mixHex(col, fade, a2 / life), wMul: ink}], {boil: a2, zBias: 0.4});
  }
};

export const smoothstep = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
export const ShadowAt: React.FC<{v: View; p: V; r?: number}> = ({v, p, r}) => {
  const d = groundCircle(v, [p[0], 0.005, p[2]], r ?? Math.max(0.2, 0.42 - p[1] * 0.04), 18);
  return d ? <path d={d} fill="#0b0716" opacity={0.3} /> : null;
};

// ---------------------------------------------------------------- characters at another size (video 08: a kid, a tall teen)
// Drawing a rig scaled by s about the ground point c is the same picture as drawing it unscaled with the camera moved to
// c + (pos - c) / s: so a child (s ~ 0.78) or a giant reuses drawHuman with its adult ball radii. Depths are mapped back
// (z * s) and the ink is kept the same width, so the scaled character sorts and inks like everything else.
export const viewFrom = (v: View, pos: V): View => {
  const cam = (p: V): V => {
    const d: V = [p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]];
    return [d[0] * v.right[0] + d[1] * v.right[1] + d[2] * v.right[2], d[0] * v.up[0] + d[1] * v.up[1] + d[2] * v.up[2], d[0] * v.fwd[0] + d[1] * v.fwd[1] + d[2] * v.fwd[2]];
  };
  const proj = (p: V) => {
    const q = cam(p);
    const s = v.px(q);
    return {x: s[0], y: s[1], z: q[2]};
  };
  return {...v, pos, cam, proj};
};
export const drawScaled = (sc: Scene, s: number, c: V, fn: (s2: Scene) => void) => {
  const pos: V = add(c, mul([sc.v.pos[0] - c[0], sc.v.pos[1] - c[1], sc.v.pos[2] - c[2]], 1 / s));
  const s2 = new Scene(viewFrom(sc.v, pos), sc.boil, sc.inkWorld / s);
  fn(s2);
  for (const g of s2.groups) sc.groups.push({...g, z: g.z * s});
};
// a point of a scaled character in the real world
export const unscale = (p: V, c: V, s: number): V => [c[0] + (p[0] - c[0]) * s, c[1] + (p[1] - c[1]) * s, c[2] + (p[2] - c[2]) * s];
