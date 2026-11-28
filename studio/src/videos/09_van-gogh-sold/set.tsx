// The sets and props of video 09, all flat panels, ball hulls and brush strokes drawn in code (no AI images, no traced
// pictures): the 2026 auction room, the 1890 wheat field under a brush-stroke sky (and the same field in spring with
// chestnut trees), Vincent's yellow studio, the canvases (each painting is a set of seeded brush dabs), the easel, the
// gavel, Theo's envelope, coins and banknotes, the tower of 860 canvases.
import React from 'react';
import {random} from 'remotion';
import {J, V, View, add, cross, mul, norm, rotAxis, sub, UP} from '../../lib/rig/core';
import {INK, Scene} from '../../lib/rig/Draw';
import {FlashMode, HumanLook, Sky, mixHex} from '../../lib/rig/kit';
import {decal, decalLine, line, modeFill, modeStroke, panel, inkW} from '../../lib/rig/world';
import {SetId} from './anim';

// ---------------------------------------------------------------- palettes
export const SKIES: Record<SetId, Sky> = {
  auction: {top: '#2a0d10', mid: '#3a1216', horizon: '#4a1a1e', groundFar: '#2c1a12', groundNear: '#4a2c1c'},
  field: {top: '#24448f', mid: '#4f76c6', horizon: '#f0dc8c', groundFar: '#d9ad3e', groundNear: '#c88f2a'},
  orchard: {top: '#4d79b8', mid: '#86aed6', horizon: '#e8edc8', groundFar: '#9fbd5c', groundNear: '#7c9d40'},
  studio: {top: '#e9c95a', mid: '#e9c95a', horizon: '#e9c95a', groundFar: '#a8703a', groundNear: '#bd8546'},
};
const hat = (sc: Scene, j: J, col: (c: string) => string) => {
  const {head: h, hf, hu, hs} = j;
  const hz = sc.v.cam(h)[2];
  // orange hair showing under the hat at the back and sides (behind the head)
  const back = !sc.facing(h, hf, -0.2);
  sc.group('you-hairback', [{balls: [{p: add(h, add(mul(hu, 0.02), mul(hf, -0.1))), r: 0.24}], fill: col('#d9772e')}], {z: back ? hz - 0.05 : hz + 0.06});
  // the brim: a ring of small balls well above the eyes (its hull is a filled ellipse), then the crown
  const c0 = add(h, mul(hu, 0.27));
  const ring: V[] = Array.from({length: 12}, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return add(c0, add(mul(hf, Math.cos(a) * 0.38 + 0.03), mul(hs, Math.sin(a) * 0.38)));
  });
  const fromAbove = sc.facing(c0, hu, 0.0);
  sc.group('you-brim', [{balls: ring.map((p) => ({p, r: 0.03})), fill: col('#e8c25a'), wMul: 0.8}], {z: fromAbove ? hz - 0.02 : hz - 0.02});
  sc.group('you-crown', [
    {balls: [{p: add(h, mul(hu, 0.3)), r: 0.2}, {p: add(h, mul(hu, 0.4)), r: 0.17}], fill: col('#efd06a')},
  ], {z: hz - 0.03, merged: true});
};
export const VIN_LOOK: HumanLook = {skin: '#f3c7a1', skinDark: '#dba07a', shirt: '#3b63b4', pants: '#7a6a4f', shoes: '#4a3426', hair: '#d9772e', sleeves: 'long', mustache: '#cf6a26', hat};
export const AUCT_LOOK: HumanLook = {skin: '#efc3a4', skinDark: '#d39c7e', shirt: '#1f2a44', pants: '#1a2236', shoes: '#0f0f14', hair: '#9a9aa2', sleeves: 'long'};
// Vincent's beard: an orange jaw under the mustache (in front of the head, behind the nose and mouth)
export const beard = (sc: Scene, j: J, mode: FlashMode) => {
  const {head: h, hf, hu, hs} = j;
  const np = add(h, add(mul(hf, 0.25), mul(hu, -0.06)));
  const nz = sc.v.cam(np)[2];
  const front = sc.facing(add(h, mul(hf, 0.2)), hf, -0.25);
  const col = mode === 'normal' ? '#cf6a26' : mode === 'flash' ? INK : '#3b8fe0';
  sc.group('you-beard', [{balls: [
    {p: add(h, add(mul(hu, -0.2), mul(hf, 0.1))), r: 0.12},
    {p: add(h, add(add(mul(hu, -0.13), mul(hf, 0.04)), mul(hs, 0.15))), r: 0.1},
    {p: add(h, add(add(mul(hu, -0.13), mul(hf, 0.04)), mul(hs, -0.15))), r: 0.1},
    {p: add(h, add(mul(hu, -0.27), mul(hf, 0.07))), r: 0.08},
  ], fill: col, wMul: 0.8}], {z: front ? Math.min(nz + 0.004, sc.v.cam(h)[2] - 0.012) : sc.v.cam(h)[2] + 0.1});
};

// ---------------------------------------------------------------- generic pieces
const zOf = (sc: Scene, p: V) => sc.v.cam(p)[2];
export const box = (sc: Scene, key: string, c: V, h: V, col: {top: string; side: string; front: string}, zb = 0, ink = true) => {
  const [x, y, z] = c;
  const [a, b, d] = h;
  const faces: [V, V[], string][] = [
    [[0, 1, 0], [[x - a, y + b, z - d], [x + a, y + b, z - d], [x + a, y + b, z + d], [x - a, y + b, z + d]], col.top],
    [[0, -1, 0], [[x - a, y - b, z - d], [x + a, y - b, z - d], [x + a, y - b, z + d], [x - a, y - b, z + d]], mixHex(col.side, '#000000', 0.3)],
    [[0, 0, 1], [[x - a, y - b, z + d], [x + a, y - b, z + d], [x + a, y + b, z + d], [x - a, y + b, z + d]], col.front],
    [[0, 0, -1], [[x - a, y - b, z - d], [x + a, y - b, z - d], [x + a, y + b, z - d], [x - a, y + b, z - d]], col.front],
    [[1, 0, 0], [[x + a, y - b, z - d], [x + a, y - b, z + d], [x + a, y + b, z + d], [x + a, y + b, z - d]], col.side],
    [[-1, 0, 0], [[x - a, y - b, z - d], [x - a, y - b, z + d], [x - a, y + b, z + d], [x - a, y + b, z - d]], col.side],
  ];
  const cz = zOf(sc, c);
  faces.forEach(([n, pts, fill], i) => {
    const fc = add(c, [n[0] * a, n[1] * b, n[2] * d]);
    if (!sc.facing(fc, n, 0.01)) return;
    panel(sc, `${key}-${i}`, pts, fill, cz + zb - 0.001 * i, ink, 1.1);
  });
};
// a box turned by two axes (x along xa, y along ya, z = xa x ya)
export const obox = (sc: Scene, key: string, c: V, xa: V, ya: V, h: V, cols: string[], zb = 0) => {
  const za = norm(cross(xa, ya));
  const P = (sx: number, sy: number, sz: number) => add(c, add(add(mul(xa, sx * h[0]), mul(ya, sy * h[1])), mul(za, sz * h[2])));
  const faces: [V, V[], string][] = [
    [ya, [P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1)], cols[0]],
    [mul(ya, -1), [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)], cols[1]],
    [za, [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], cols[2]],
    [mul(za, -1), [P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1), P(-1, 1, -1)], cols[2]],
    [xa, [P(1, -1, -1), P(1, -1, 1), P(1, 1, 1), P(1, 1, -1)], cols[1]],
    [mul(xa, -1), [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)], cols[1]],
  ];
  const cz = zOf(sc, c);
  const hs = [h[1], h[1], h[2], h[2], h[0], h[0]];
  faces.forEach(([n, pts, fill], i) => {
    if (!sc.facing(add(c, mul(n, hs[i])), n, 0.01)) return;
    panel(sc, `${key}-${i}`, pts, fill, cz + zb - 0.001 * i, true, 1.0);
  });
};
// a word painted on a flat surface: x along `xa`, up along `ya`
export const wallWord = (sc: Scene, key: string, text: string, at: V, xa: V, ya: V, size: number, fill: string, mode: FlashMode, o: {pop?: number; z?: number; stroke?: string} = {}) => {
  const v = sc.v;
  const p0 = v.proj(at);
  if (p0.z < 0.3) return;
  const p1 = v.proj(add(at, xa));
  const p2 = v.proj(add(at, ya));
  const s = (size * (o.pop ?? 1)) / 100;
  const m = [(p1.x - p0.x) * s, (p1.y - p0.y) * s, (p0.x - p2.x) * s, (p0.y - p2.y) * s, p0.x, p0.y].map((n) => n.toFixed(3)).join(' ');
  const style = {fontFamily: 'Titan One', fontSize: 100} as const;
  const f = mode === 'flash' ? INK : mode === 'xray' ? '#1b2c52' : fill;
  sc.raw(key, o.z ?? p0.z, (
    <g transform={`matrix(${m})`}>
      <text x={0} y={36} textAnchor="middle" style={style} fill={f} stroke={o.stroke === 'none' ? 'none' : modeStroke(o.stroke ?? INK)} strokeWidth={o.stroke === 'none' ? 0 : 8} strokeLinejoin="round" paintOrder="stroke">{text}</text>
    </g>
  ));
};
export const popOf = (f: number, f0: number) => (f < f0 ? 0 : [1.4, 1.14, 0.96, 1][Math.min(f - f0, 3)]);
const glow = (sc: Scene, key: string, p: V, r: number, col: string, z = 995) => sc.group(key, [{balls: [{p, r}], fill: col, ink: null}], {z});

// ---------------------------------------------------------------- paintings: seeded brush dabs in a local 100-wide box
export type Art = 'chestnut' | 'vineyard' | 'cypress' | 'wheat' | 'orchardwip' | number;
type Dab = {d: string; c: string; w: number};
const rr = (s: string) => random(s);
const dab = (key: string, x: number, y: number, len: number, ang: number, bend: number) => {
  const dx = Math.cos(ang) * len;
  const dy = Math.sin(ang) * len;
  const mx = x + dx / 2 - dy * bend;
  const my = y + dy / 2 + dx * bend;
  void key;
  return `M${x.toFixed(1)} ${y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
};
const ART_CACHE: Record<string, Dab[]> = {};
// h = local height (width is 100, centred at 0,0, y down)
export const artDabs = (art: Art, h: number): Dab[] => {
  const key = `${art}-${h.toFixed(1)}`;
  if (ART_CACHE[key]) return ART_CACHE[key];
  const out: Dab[] = [];
  const H = h / 2;
  const fill = (tag: string, y0: number, y1: number, cols: string[], n: number, len: number, angF: (x: number, y: number) => number, w = 5.5) => {
    for (let i = 0; i < n; i++) {
      const x = -50 + rr(`${tag}x${i}`) * 100;
      const y = y0 + rr(`${tag}y${i}`) * (y1 - y0);
      out.push({d: dab(tag, x - len / 2, y, len * (0.7 + 0.6 * rr(`${tag}l${i}`)), angF(x, y) + (rr(`${tag}a${i}`) - 0.5) * 0.5, (rr(`${tag}b${i}`) - 0.5) * 0.5), c: cols[i % cols.length], w: w * (0.8 + 0.5 * rr(`${tag}w${i}`))});
    }
  };
  const blob = (tag: string, cx: number, cy: number, r: number, cols: string[], n: number, w = 4.5) => {
    for (let i = 0; i < n; i++) {
      const a = rr(`${tag}a${i}`) * Math.PI * 2;
      const d = Math.sqrt(rr(`${tag}d${i}`)) * r;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d * 0.85;
      out.push({d: dab(tag, x, y, 3 + rr(`${tag}l${i}`) * 4, a + 1.6, 0.3), c: cols[i % cols.length], w});
    }
  };
  const swirl = (tag: string, cx: number, cy: number, r: number, cols: string[]) => {
    for (let k = 0; k < 3; k++) {
      let d = '';
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 3.2 + k * 2.1;
        const rad = r * (0.25 + (i / 24) * 0.75) * (1 - k * 0.18);
        d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rad).toFixed(1)} ${(cy + Math.sin(a) * rad * 0.7).toFixed(1)}`;
      }
      out.push({d, c: cols[k % cols.length], w: 4});
    }
  };
  const tag = String(art);
  if (art === 'chestnut') {
    fill(`${tag}s`, -H, H * 0.05, ['#9ec0cf', '#7fa8c4', '#bcd3c6', '#d9e2c9'], 70, 16, () => 0.15);
    fill(`${tag}g`, H * 0.05, H, ['#6f9a42', '#8fb04f', '#5f8a3a', '#b5bf62'], 70, 14, () => -0.3);
    fill(`${tag}p`, H * 0.45, H, ['#e3cf92', '#d4b978'], 12, 18, () => -0.6);
    for (const [tx, s] of [[-24, 1], [20, 1.15]] as [number, number][]) {
      for (let i = 0; i < 6; i++) out.push({d: dab(`${tag}t`, tx - 2 + i * 0.8, H * 0.55, -H * 0.6 * s, Math.PI / 2 - 0.05 + i * 0.02, 0.1), c: '#4a3326', w: 3.5});
      blob(`${tag}c${tx}`, tx, -H * 0.25 * s, 22 * s, ['#3f6a35', '#4f7d3a', '#5d8c44'], 60, 5);
      blob(`${tag}b${tx}`, tx, -H * 0.3 * s, 20 * s, ['#f6f1e4', '#f2c9d2', '#fbe9ee', '#ffffff'], 70, 3.6);
    }
  } else if (art === 'vineyard') {
    fill(`${tag}s`, -H, -H * 0.2, ['#f0c84a', '#e9a93a', '#f5dc7a', '#e8b84f'], 60, 14, () => 0.05);
    fill(`${tag}f`, -H * 0.2, H, ['#c4302b', '#d9532f', '#e07b39', '#a8262a', '#e9a03a'], 120, 12, () => -0.5);
    fill(`${tag}r`, -H * 0.25, -H * 0.05, ['#f6d86a', '#fbe79a'], 18, 20, () => 0.1, 4);
    blob(`${tag}sun`, 30, -H * 0.62, 9, ['#fff2a8', '#ffe066', '#fff8d0'], 30, 3.4);
    for (let i = 0; i < 9; i++) out.push({d: dab(`${tag}m`, -38 + i * 8.5, H * (0.0 + 0.25 * rr(`m${i}`)), 4, Math.PI / 2, 0), c: '#3d2a4a', w: 4});
  } else if (art === 'cypress') {
    fill(`${tag}s`, -H, 0, ['#a9cbe2', '#8fb6d6', '#c8dcea'], 60, 15, () => 0.1);
    fill(`${tag}g`, 0, H, ['#7da047', '#93b358', '#6a8f3a'], 60, 12, () => -0.2);
    for (const cx of [-34, 34]) for (let i = 0; i < 14; i++) out.push({d: dab(`${tag}cy`, cx + (rr(`cy${cx}${i}`) - 0.5) * 8, H * 0.2 - i * 3.6, 7, -Math.PI / 2 + (rr(`ca${cx}${i}`) - 0.5) * 0.8, 0.4), c: i % 2 ? '#2e4f33' : '#3d6640', w: 5});
    for (const cx of [-12, 10]) blob(`${tag}o${cx}`, cx, H * 0.05, 13, ['#f6e7ef', '#f0cdd9', '#ffffff', '#cfe0b0'], 50, 3.6);
  } else if (art === 'wheat') {
    for (const [cx, cy, r] of [[-25, -H * 0.6, 14], [15, -H * 0.7, 12], [35, -H * 0.4, 10]] as [number, number, number][]) swirl(`${tag}sw${cx}`, cx, cy, r, ['#e9eef6', '#9fbbe8', '#f2d35b']);
    fill(`${tag}s`, -H, -H * 0.05, ['#3f63b8', '#5a80cc', '#2f4f9e', '#7fa2de'], 90, 14, (x, y) => Math.atan2(y + H * 0.6, x) + 1.6);
    fill(`${tag}w`, -H * 0.05, H, ['#e2b440', '#c9902c', '#f0cc5a', '#d8a536'], 110, 10, () => -1.2);
    for (let i = 0; i < 12; i++) out.push({d: dab(`${tag}cy`, -36 + (rr(`wc${i}`) - 0.5) * 6, H * 0.1 - i * 3.4, 6, -Math.PI / 2 + (rr(`wa${i}`) - 0.5) * 0.9, 0.4), c: i % 2 ? '#24452f' : '#2f5a3a', w: 5});
  } else if (art === 'orchardwip') {
    fill(`${tag}s`, -H, H * 0.1, ['#9ec0cf', '#bcd3c6'], 40, 16, () => 0.15);
    fill(`${tag}g`, H * 0.1, H, ['#7da047', '#93b358'], 40, 14, () => -0.3);
    blob(`${tag}c`, -5, -H * 0.2, 24, ['#3f6a35', '#4f7d3a'], 40, 5);
    blob(`${tag}b`, -5, -H * 0.25, 22, ['#f6f1e4', '#f2c9d2', '#ffffff'], 60, 3.6);
  } else {
    // a random canvas from the stacks: one of four palettes
    const pals = [['#3f63b8', '#e2b440', '#6f93d8', '#c9902c'], ['#c4302b', '#e9a93a', '#f0c84a', '#6b3a2a'], ['#5f8a3a', '#a8c46a', '#f2e6b0', '#3e6a8a'], ['#e9c95a', '#3b6fb6', '#d9772e', '#f4efe4']];
    const p = pals[art % 4];
    fill(`r${art}a`, -H, 0, [p[0], p[2]], 26, 18, () => 0.2 * (art % 3));
    fill(`r${art}b`, 0, H, [p[1], p[3]], 26, 16, () => -0.4);
    blob(`r${art}c`, -20 + (art * 13) % 40, -H * 0.2, 10, [p[3], p[1]], 14, 4.5);
  }
  ART_CACHE[key] = out;
  return out;
};

// a canvas (or a framed painting) standing in the world: centre c, painted face normal n, width w, height h.
// The front shows the art (the first `progress` of its dabs); the back shows raw canvas and stretcher bars.
export const canvas = (sc: Scene, key: string, c: V, n: V, xAxis: V, w: number, h: number, art: Art, mode: FlashMode, o: {progress?: number; frame?: 'gold' | 'none'; zb?: number; tilt?: number} = {}) => {
  const v = sc.v;
  const ya0 = norm(cross(n, xAxis));
  const ya = o.tilt ? rotAxis(ya0, xAxis, o.tilt) : ya0;
  const nn = norm(cross(xAxis, ya));
  const z = zOf(sc, c) + (o.zb ?? 0);
  const front = sc.facing(c, nn, 0.0);
  const p0 = v.proj(c);
  if (p0.z < 0.3) return;
  const px = v.proj(add(c, mul(xAxis, w / 100)));
  const pyd = v.proj(add(c, mul(ya, -w / 100)));
  const m = [px.x - p0.x, px.y - p0.y, pyd.x - p0.x, pyd.y - p0.y, p0.x, p0.y].map((q) => q.toFixed(4)).join(' ');
  const lh = (100 * h) / w;
  const H = lh / 2;
  const ink = modeStroke(INK);
  const gold = o.frame === 'gold';
  const fw = gold ? 7 : 0;
  const normal = mode === 'normal';
  let body: React.ReactNode;
  if (front) {
    const ds = artDabs(art, lh);
    const k = Math.round(ds.length * (o.progress ?? 1));
    body = (
      <>
        {gold ? <rect x={-50 - fw} y={-H - fw} width={100 + 2 * fw} height={lh + 2 * fw} fill={modeFill('#d9a441')} stroke={ink} strokeWidth={2.4} /> : null}
        {gold ? <rect x={-50 - fw * 0.45} y={-H - fw * 0.45} width={100 + fw * 0.9} height={lh + fw * 0.9} fill="none" stroke={normal ? '#f3d27a' : modeFill('#f3d27a')} strokeWidth={1.6} /> : null}
        <rect x={-50} y={-H} width={100} height={lh} fill={modeFill('#efe6d2')} stroke={ink} strokeWidth={gold ? 1.4 : 2.6} />
        {normal || mode === 'xray' ? (
          <g clipPath={`url(#cl-${key})`} opacity={mode === 'xray' ? 0.25 : 1}>
            {ds.slice(0, k).map((d, i) => <path key={i} d={d.d} stroke={d.c} strokeWidth={d.w} strokeLinecap="round" fill="none" />)}
          </g>
        ) : null}
        <clipPath id={`cl-${key}`}><rect x={-50} y={-H} width={100} height={lh} /></clipPath>
      </>
    );
  } else {
    body = (
      <>
        <rect x={-50} y={-H} width={100} height={lh} fill={modeFill(gold ? '#6b4a2a' : '#d9cdb0')} stroke={ink} strokeWidth={2.6} />
        <path d={`M-46 ${-H + 4}L46 ${H - 4}M46 ${-H + 4}L-46 ${H - 4}M0 ${-H + 3}V${H - 3}`} stroke={modeFill('#9c7a4c')} strokeWidth={5} />
        <rect x={-46} y={-H + 3} width={92} height={lh - 6} fill="none" stroke={modeFill('#9c7a4c')} strokeWidth={4} />
      </>
    );
  }
  sc.raw(`cv-${key}`, z, <g transform={`matrix(${m})`}>{body}</g>);
};

// the easel: three legs, a crossbar and a ledge under the canvas (c = canvas centre, n = its face normal)
export const easel = (sc: Scene, key: string, c: V, n: V, h: number) => {
  const side = norm(cross(UP, n));
  const foot = (k: number): V => [c[0] + side[0] * 0.32 * k - n[0] * 0.08, 0, c[2] + side[2] * 0.32 * k - n[2] * 0.08];
  const topP = add(c, add(mul(UP, h * 0.62), mul(n, -0.03)));
  const back: V = [c[0] - n[0] * 0.55, 0, c[2] - n[2] * 0.55];
  const col = '#8a5a32';
  sc.group(`${key}-l1`, [{line: [foot(-1), topP], w: 0.035, c: col}], {zBias: 0.05});
  sc.group(`${key}-l2`, [{line: [foot(1), topP], w: 0.035, c: col}], {zBias: 0.05});
  sc.group(`${key}-l3`, [{line: [back, add(topP, mul(n, -0.05))], w: 0.03, c: mixHex(col, '#000000', 0.25)}], {zBias: 0.12});
  const ledge = add(c, mul(UP, -h * 0.52));
  sc.group(`${key}-ledge`, [{line: [add(ledge, mul(side, -0.36)), add(ledge, mul(side, 0.36))], w: 0.045, c: '#6f4626'}], {zBias: -0.01});
};

// ---------------------------------------------------------------- the auction room (x -5..5, z -3.5..5, 4.6 tall)
export const auction = (sc: Scene, f: number, mode: FlashMode, paintArt: Art, oldTipDeg: number) => {
  const far = 40;
  const wall = '#5e1a20';
  panel(sc, 'au-back', [[-5, 0, -3.5], [5, 0, -3.5], [5, 4.6, -3.5], [-5, 4.6, -3.5]], wall, far + 0.5, false);
  panel(sc, 'au-left', [[-5, 0, -3.5], [-5, 0, 6], [-5, 4.6, 6], [-5, 4.6, -3.5]], '#521519', far + 0.6, false);
  panel(sc, 'au-right', [[5, 0, -3.5], [5, 0, 6], [5, 4.6, 6], [5, 4.6, -3.5]], '#521519', far + 0.6, false);
  panel(sc, 'au-wain', [[-5, 0, -3.48], [5, 0, -3.48], [5, 1.0, -3.48], [-5, 1.0, -3.48]], '#3a1013', far + 0.4, false);
  line(sc, 'au-rail', [[-5, 1.0, -3.47], [5, 1.0, -3.47]], 0.04, '#d9a441', far + 0.3);
  // soft spotlights on the wall behind each painting
  if (mode === 'normal') {
    const d1 = sc.v.proj([PAINT_X, 2.0, -3.45]);
    if (d1.z > 0) sc.raw('au-spot1', far + 0.35, <ellipse cx={d1.x} cy={d1.y} rx={(1.9 * sc.v.f) / d1.z} ry={(2.2 * sc.v.f) / d1.z} fill="#a8434a" opacity={0.45} />);
    const d2 = sc.v.proj([-2.75, 1.9, -3.45]);
    if (d2.z > 0) sc.raw('au-spot2', far + 0.35, <ellipse cx={d2.x} cy={d2.y} rx={(1.4 * sc.v.f) / d2.z} ry={(1.8 * sc.v.f) / d2.z} fill="#8a3238" opacity={0.4} />);
  }
  // the podium with a gold plaque
  box(sc, 'au-pod', [1.3, 0.55, -0.9], [0.4, 0.55, 0.28], {top: '#4a2c1c', side: '#2e1a10', front: '#3d2416'});
  panel(sc, 'au-plq', [[1.12, 0.6, -0.615], [1.48, 0.6, -0.615], [1.48, 0.78, -0.615], [1.12, 0.78, -0.615]], '#d9a441', zOf(sc, [1.3, 0.7, -0.6]) - 0.01, true, 0.8);
  // the record painting on its easel (gold frame), the 2022 record beside it (it tips off its easel on "70")
  easel(sc, 'au-e1', [PAINT_X, 1.65, -1.25], [0, 0, 1], 1.05);
  canvas(sc, 'au-p1', [PAINT_X, 1.65, -1.25], [0, 0, 1], [1, 0, 0], 1.2, 0.95, paintArt, mode, {frame: 'gold'});
  easel(sc, 'au-e2', [-2.75, 1.5, -1.6], [0, 0, 1], 0.85);
  if (oldTipDeg < 89) {
    // pivots on its bottom edge and falls toward the camera
    const piv: V = [-2.75, 1.5 - 0.4, -1.55];
    const ya = rotAxis(UP, [1, 0, 0], oldTipDeg);
    const c = add(piv, mul(ya, 0.4));
    const nrm = rotAxis([0, 0, 1], [1, 0, 0], oldTipDeg);
    canvas(sc, 'au-p2', oldTipDeg > 0 ? [c[0], Math.max(0.1, c[1] - (oldTipDeg / 90) * 1.0), c[2] + (oldTipDeg / 90) * 0.3] : c, nrm, [1, 0, 0], 1.0, 0.8, 'cypress', mode, {frame: 'gold'});
  } else {
    canvas(sc, 'au-p2', [-2.75, 0.04, -0.75], [0, 1, 0], [1, 0, 0], 1.0, 0.8, 'cypress', mode, {frame: 'gold'});
  }
  // a velvet rope on posts in front of the painting
  for (const x of [-1.7, -0.1]) sc.group(`au-post${x}`, [{balls: [{p: [x, 0.05, -0.3], r: 0.07}, {p: [x, 0.85, -0.3], r: 0.035}], fill: '#d9a441'}, {balls: [{p: [x, 0.9, -0.3], r: 0.055}], fill: '#f0c45a'}], {merged: true});
  if (zOf(sc, [-0.9, 0.7, -0.3]) > 0.4) sc.group('au-rope', [{line: [[-1.7, 0.86, -0.3], [-1.3, 0.66, -0.3], [-0.9, 0.62, -0.3], [-0.5, 0.66, -0.3], [-0.1, 0.86, -0.3]], w: 0.035, c: '#a8262a'}]);
  void f;
};
export const PAINT_X = -0.9;
export const auctionFloor = (v: View) => {
  const out: React.ReactNode[] = [];
  for (let x = -5; x <= 5; x += 0.5) {
    const d = decalLine(v, `af${x}`, [[x, 0.002, -3.5], [x, 0.002, 6]], 0.012, '#2a180e', 0.5);
    if (d) out.push(d);
  }
  const c = decal(v, 'af-carpet', [[-2.0, 0.003, -0.5], [2.4, 0.003, -0.5], [2.4, 0.003, 6], [-2.0, 0.003, 6]], '#6b1a20', 0.85);
  if (c) out.push(c);
  return out;
};

// ---------------------------------------------------------------- the 1890 field (wheat, a dirt road, a cypress, a brush-stroke sky)
const SWIRLS = Array.from({length: 26}, (_, i) => {
  const a = (i / 26) * Math.PI * 2 + random(`swa${i}`) * 0.2;
  return {a, y: 40 + random(`swy${i}`) * 200, r: 30 + random(`swr${i}`) * 40, cols: [['#9fbbe8', '#e9eef6', '#6f93d8'], ['#f2d35b', '#9fbbe8', '#e9eef6'], ['#6f93d8', '#bcd0f2', '#f2d35b']][i % 3], ph: random(`swp${i}`) * 6};
});
const skySwirls = (sc: Scene, f: number, spring: boolean) => {
  const v = sc.v;
  SWIRLS.forEach((s, i) => {
    const D = 520;
    const c: V = [Math.sin(s.a) * D, s.y, -Math.cos(s.a) * D];
    const pc = v.proj(c);
    if (pc.z < 1) return;
    const k = v.f / pc.z;
    const R = s.r * k;
    const turn = 0.12 * Math.sin(f * 0.04 + s.ph);
    const paths = [0, 1, 2].map((q) => {
      let d = '';
      for (let n = 0; n <= 30; n++) {
        const a = (n / 30) * Math.PI * 2.6 + q * 2.1 + turn;
        const rad = R * (0.2 + (n / 30) * 0.8) * (1 - q * 0.15);
        d += `${n ? 'L' : 'M'}${(pc.x + Math.cos(a) * rad).toFixed(1)} ${(pc.y + Math.sin(a) * rad * 0.62).toFixed(1)}`;
      }
      return d;
    });
    const op = spring ? 0.35 : 0.8;
    sc.raw(`sw${i}`, 960 + i * 0.1, (
      <g opacity={op} fill="none" strokeLinecap="round">
        {paths.map((d, q) => <path key={q} d={d} stroke={s.cols[q]} strokeWidth={Math.max(5, Math.min(22, R * 0.09))} />)}
      </g>
    ));
  });
  // short sky dabs (the brush texture of the whole sky)
  for (let i = 0; i < 70; i++) {
    const a = random(`sda${i}`) * Math.PI * 2;
    const c: V = [Math.sin(a) * 560, 20 + random(`sdy${i}`) * 260, -Math.cos(a) * 560];
    const pc = v.proj(c);
    if (pc.z < 1) continue;
    const L = (14 * v.f) / pc.z;
    const ang = random(`sdg${i}`) * 0.8 - 0.4;
    sc.raw(`sd${i}`, 970, <path d={`M${(pc.x - L).toFixed(1)} ${pc.y.toFixed(1)}q${L.toFixed(1)} ${(-L * 0.25 + ang * L).toFixed(1)} ${(2 * L).toFixed(1)} 0`} stroke={spring ? '#c9dcef' : ['#6f93d8', '#9fbbe8', '#3f63b8'][i % 3]} strokeWidth={Math.max(4, L * 0.2)} strokeLinecap="round" fill="none" opacity={0.7} />);
  }
  // the sun with rings, low over the field
  const sp = v.proj([-160, 120, -480]);
  if (sp.z > 1) {
    const R = (34 * v.f) / sp.z;
    sc.raw('sun', 950, (
      <g fill="none">
        <circle cx={sp.x} cy={sp.y} r={R * 2.1} stroke="#f2d35b" strokeWidth={R * 0.12} opacity={0.45} />
        <circle cx={sp.x} cy={sp.y} r={R * 1.55} stroke="#fff0a8" strokeWidth={R * 0.14} opacity={0.6} />
        <circle cx={sp.x} cy={sp.y} r={R} fill="#ffe27a" stroke="#f2b43a" strokeWidth={R * 0.12} />
      </g>
    ));
  }
};
const cypress = (sc: Scene, key: string, p: V, h: number) => {
  const parts = [0, 1, 2, 3, 4, 5].map((i) => {
    const y = h * (0.12 + i * 0.15);
    const r = h * 0.13 * (1 - i * 0.14);
    return {balls: [{p: add(p, [0.06 * Math.sin(i * 1.9) * h, y, 0]) as V, r}, {p: add(p, [0, y + h * 0.1, 0]) as V, r: r * 0.85}], fill: i % 2 ? '#24452f' : '#2f5a3a'};
  });
  sc.group(key, parts, {merged: true});
};
const chestnut = (sc: Scene, key: string, p: V, s: number, bloom: number) => {
  sc.group(`${key}-t`, [{balls: [{p, r: 0.16 * s}, {p: add(p, [0, 1.9 * s, 0]), r: 0.1 * s}], fill: '#5a3a24'}, {line: [add(p, [0, 1.5 * s, 0]), add(p, [0.7 * s, 2.3 * s, 0.1])], w: 0.06 * s, c: '#5a3a24'}], {merged: true});
  const cols = ['#4f7d3a', '#5d8c44', '#3f6a35'];
  const crown = [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * Math.PI * 2 + random(`${key}a`) * 3;
    const c = add(p, [Math.cos(a) * 0.6 * s, (2.4 + 0.3 * Math.sin(i * 2.1)) * s, Math.sin(a) * 0.5 * s]);
    return {balls: [{p: c, r: 0.62 * s}, {p: add(c, [0, 0.3 * s, 0]), r: 0.5 * s}], fill: cols[i % 3]};
  });
  sc.group(`${key}-c`, [{balls: [{p: add(p, [0, 2.6 * s, 0]), r: 0.9 * s}], fill: cols[0]}, ...crown], {merged: true});
  // blossom candles: white and pink dabs on the side of the crown that faces the camera
  const cz = zOf(sc, add(p, [0, 2.6 * s, 0]));
  const toCam = norm(sub(sc.v.pos, add(p, [0, 2.6 * s, 0])));
  for (let i = 0; i < 55; i++) {
    if (random(`${key}bl${i}`) > bloom) continue;
    const a = random(`${key}ba${i}`) * Math.PI * 2;
    const e = (random(`${key}be${i}`) - 0.3) * 1.2;
    const d = norm(add(add(mul(toCam, 0.9), [Math.cos(a) * 0.8, e, Math.sin(a) * 0.8]), [0, 0, 0]));
    const q = add(add(p, [0, 2.65 * s, 0]), mul(d, 1.0 * s));
    sc.group(`${key}-b${i}`, [{balls: [{p: q, r: 0.05 * s}, {p: add(q, [0.03 * s, 0.07 * s, 0]), r: 0.04 * s}, {p: add(q, [-0.04 * s, 0.03 * s, 0]), r: 0.04 * s}], fill: i % 3 ? '#fbf3ea' : '#f4c4cf', ink: null}], {z: cz - 0.4 - i * 0.001});
  }
};
// three finished canvases leaning by a FOR SALE sign at the roadside
export const FOR_SALE: V = [-2.4, 0, -0.9];
export const field = (sc: Scene, f: number, mode: FlashMode, spring: boolean, wipArt: Art, progress: number) => {
  skySwirls(sc, f, spring);
  // far hills, inkless
  const v = sc.v;
  for (let i = -12; i <= 12; i++) {
    const th = (i * 15 * Math.PI) / 180;
    const c: V = [Math.sin(th) * 400, -24, -Math.cos(th) * 400];
    sc.group(`hill${i}`, [{balls: [{p: c, r: 40 + 18 * random(`hr${i}`)}], fill: spring ? '#7fa25a' : '#5f8a4a', ink: null}], {z: 930 + random(`hz${i}`)});
  }
  cypress(sc, 'cy1', [-3.6, 0, -5.5], 4.6);
  cypress(sc, 'cy2', [6.5, 0, -11], 5.2);
  cypress(sc, 'cy3', [-9, 0, 6], 5.0);
  if (spring) {
    chestnut(sc, 'ch1', [-1.9, 0, -3.4], 1.05, 1);
    chestnut(sc, 'ch2', [1.6, 0, -4.2], 1.2, 1);
    chestnut(sc, 'ch3', [-4.4, 0, -2.0], 0.95, 1);
    chestnut(sc, 'ch4', [3.8, 0, -2.6], 1.0, 1);
    chestnut(sc, 'ch5', [-1.5, 0, 3.6], 1.1, 1);
    easel(sc, 'easel', [-0.5, 1.3, -0.65], norm([0.5, 0, 0.65]), 0.6);
    canvas(sc, 'wip', [-0.5, 1.3, -0.65], norm([0.5, 0, 0.65]), norm(cross(UP, norm([0.5, 0, 0.65]))), 0.62, 0.5, wipArt, mode, {progress});
  } else {
    easel(sc, 'easel', [0.58, 1.3, 0.72], norm([-0.58, 0, -0.72]), 0.6);
    canvas(sc, 'wip', [0.58, 1.3, 0.72], norm([-0.58, 0, -0.72]), norm(cross(UP, norm([-0.58, 0, -0.72]))), 0.62, 0.5, wipArt, mode, {progress});
    // the roadside: a sign and three canvases leaning on a low fence
    const [sx, , sz] = FOR_SALE;
    sc.group('sign-post', [{line: [[sx, 0, sz], [sx, 1.25, sz]], w: 0.05, c: '#6f4626'}]);
    panel(sc, 'sign', [[sx - 0.42, 0.95, sz + 0.03], [sx + 0.42, 0.95, sz + 0.03], [sx + 0.42, 1.4, sz + 0.03], [sx - 0.42, 1.4, sz + 0.03]], '#c79a5c', zOf(sc, [sx, 1.15, sz]) - 0.01);
    wallWord(sc, 'sign-w', 'FOR SALE', [sx, 1.095, sz + 0.04], [1, 0, 0], UP, 0.15, '#fff3d6', mode, {z: zOf(sc, [sx, 1.15, sz]) - 0.02});
    sc.group('fence', [{line: [[-4.6, 0.55, -1.3], [-0.9, 0.55, -1.3]], w: 0.05, c: '#7a5434'}, {line: [[-4.6, 0.25, -1.3], [-0.9, 0.25, -1.3]], w: 0.045, c: '#7a5434'}]);
    for (const x of [-4.4, -3.2, -2.0, -1.0]) sc.group(`fp${x}`, [{line: [[x, 0, -1.3], [x, 0.7, -1.3]], w: 0.05, c: '#6a462a'}]);
    ([[-3.85, 0], [-3.2, 2], [-1.55, 3]] as [number, number][]).forEach(([x, a], i) => {
      canvas(sc, `lean${i}`, [x, 0.33, -1.15], [0, 0, 1], [1, 0, 0], 0.5, 0.62, a, mode, {tilt: -14});
    });
  }
  void v;
};
const TUFTS = Array.from({length: 120}, (_, i) => [(random(`tx${i}`) - 0.5) * 14, 0, (random(`tz${i}`) - 0.62) * 13] as V);
export const fieldGround = (v: View, f: number, spring: boolean) => {
  const out: React.ReactNode[] = [];
  const road = decal(v, 'road', [[-40, 0.001, -2.4], [40, 0.001, -1.0], [40, 0.001, 0.3], [-40, 0.001, -1.1]], spring ? '#d8c793' : '#d9b97a', 1);
  if (!spring && road) out.push(road);
  TUFTS.forEach((p, i) => {
    if (!spring && p[2] < -1.0 + p[0] * 0.0175 + 0.15 && p[2] > -2.4 + p[0] * 0.0175 - 0.1) return; // keep the road clear
    if (Math.hypot(p[0], p[2]) < 0.6) return; // nothing at his feet
    const sway = 0.05 * Math.sin(f * 0.08 + i);
    const col = spring ? ['#6f9a3a', '#8fb04f', '#5a8a35'][i % 3] : ['#b07a1e', '#e8c04a', '#c9902c'][i % 3];
    const h = spring ? 0.18 : 0.42;
    const d = decalLine(v, `tu${i}`, [p, [p[0] + sway, h * 0.6, p[2]], [p[0] + sway * 2, h, p[2]]], 0.012, col, 1);
    if (d) out.push(d);
    const d2 = decalLine(v, `tv${i}`, [[p[0] + 0.06, 0, p[2]], [p[0] + 0.1 + sway, h * 0.85, p[2] + 0.02]], 0.01, col, 1);
    if (d2) out.push(d2);
  });
  return out;
};

// ---------------------------------------------------------------- the yellow studio (x -3..3.2, z -3..4, 3.2 tall)
export const studio = (sc: Scene, f: number, mode: FlashMode, leaning: number) => {
  const far = 30;
  panel(sc, 'st-back', [[-3, 0, -3], [3.2, 0, -3], [3.2, 3.2, -3], [-3, 3.2, -3]], '#e9c95a', far + 0.5, false);
  panel(sc, 'st-left', [[-3, 0, -3], [-3, 0, 4], [-3, 3.2, 4], [-3, 3.2, -3]], '#dcb84f', far + 0.6, false);
  panel(sc, 'st-right', [[3.2, 0, -3], [3.2, 0, 4], [3.2, 3.2, 4], [3.2, 3.2, -3]], '#d4ae48', far + 0.6, false);
  panel(sc, 'st-ceil', [[-3, 3.2, -3], [3.2, 3.2, -3], [3.2, 3.2, 4], [-3, 3.2, 4]], '#cfb46a', far + 0.7, false);
  line(sc, 'st-c1', [[-3, 3.18, -2.98], [3.2, 3.18, -2.98]], 0.03, '#a68a3c', far + 0.45);
  // the window (where Theo's letter comes in): blue-green frame, sky, open shutters
  const [wx, wy, wz] = [-1.3, 1.75, -2.98];
  panel(sc, 'st-win', [[wx - 0.55, wy - 0.6, wz], [wx + 0.55, wy - 0.6, wz], [wx + 0.55, wy + 0.6, wz], [wx - 0.55, wy + 0.6, wz]], '#a9cfe8', far + 0.3);
  line(sc, 'st-wm', [[wx, wy - 0.6, wz + 0.01], [wx, wy + 0.6, wz + 0.01]], 0.04, '#3f7a5c', far + 0.25);
  line(sc, 'st-wh', [[wx - 0.55, wy, wz + 0.01], [wx + 0.55, wy, wz + 0.01]], 0.04, '#3f7a5c', far + 0.25);
  panel(sc, 'st-sh1', [[wx - 1.1, wy - 0.6, wz + 0.02], [wx - 0.58, wy - 0.6, wz + 0.02], [wx - 0.58, wy + 0.6, wz + 0.02], [wx - 1.1, wy + 0.6, wz + 0.02]], '#4f8a6a', far + 0.2);
  panel(sc, 'st-sh2', [[wx + 0.58, wy - 0.6, wz + 0.02], [wx + 1.1, wy - 0.6, wz + 0.02], [wx + 1.1, wy + 0.6, wz + 0.02], [wx + 0.58, wy + 0.6, wz + 0.02]], '#4f8a6a', far + 0.2);
  // the blue door on the left wall, the red bed on the right wall, the rush chair
  panel(sc, 'st-door', [[-2.98, 0, 0.4], [-2.98, 0, 1.3], [-2.98, 2.2, 1.3], [-2.98, 2.2, 0.4]], '#3a2a1c', far + 0.2);
  panel(sc, 'st-leaf', [[-2.97, 0, 1.3], [-2.4, 0, 1.95], [-2.4, 2.2, 1.95], [-2.97, 2.2, 1.3]], '#3b6fb6', zOf(sc, [-2.7, 1.1, 1.6]));
  box(sc, 'st-bed', [2.45, 0.32, -1.9], [0.7, 0.32, 1.05], {top: '#c4302b', side: '#a8743f', front: '#b5652c'});
  box(sc, 'st-head', [2.45, 0.75, -2.92], [0.72, 0.75, 0.06], {top: '#b5652c', side: '#8a5a32', front: '#a8743f'});
  box(sc, 'st-pillow', [2.45, 0.7, -2.6], [0.55, 0.08, 0.22], {top: '#f2e9c8', side: '#d9cfa8', front: '#e6dcb6'});
  box(sc, 'st-seat', [-1.9, 0.45, -1.7], [0.24, 0.04, 0.24], {top: '#e2b440', side: '#b5862c', front: '#c99a33'});
  for (const [x, z] of [[-2.12, -1.92], [-1.68, -1.92], [-2.12, -1.48], [-1.68, -1.48]] as [number, number][]) sc.group(`st-cl${x}${z}`, [{line: [[x, 0, z], [x, z < -1.7 ? 0.95 : 0.45, z]], w: 0.03, c: '#b5862c'}]);
  // canvases leaning against the left wall: more and more of them (leaning = 0..18)
  for (let i = 0; i < leaning; i++) {
    const row = Math.floor(i / 6);
    const k = i % 6;
    const z = -2.4 + row * 0.95;
    const c: V = [-2.72 - k * 0.025, 0.42, z + k * 0.05];
    canvas(sc, `sl${i}`, c, [1, 0, 0], [0, 0, 1], 0.62, 0.8, 10 + i, mode, {tilt: 12, zb: -k * 0.004});
  }
  void f;
};
export const studioFloor = (v: View) => {
  const out: React.ReactNode[] = [];
  for (let x = -3; x <= 3.2; x += 0.42) {
    const d = decalLine(v, `sf${x.toFixed(2)}`, [[x, 0.002, -3], [x, 0.002, 4]], 0.01, '#8a5a2a', 0.7);
    if (d) out.push(d);
  }
  return out;
};
// the tower of canvases: one slab per painting, edges in many colours
const EDGE = ['#3f63b8', '#e2b440', '#c4302b', '#5f8a3a', '#d9772e', '#efe6d2', '#6f93d8', '#a8262a'];
export const slab = (sc: Scene, i: number, p: V, rx: number, rz: number) => {
  const xa = norm(rotAxis([1, 0, 0], [0, 0, 1], (rz * 180) / Math.PI));
  const ya = norm(rotAxis(rotAxis(UP, [0, 0, 1], (rz * 180) / Math.PI), [1, 0, 0], (rx * 180) / Math.PI));
  const e = EDGE[i % EDGE.length];
  obox(sc, `slab${i}`, p, xa, ya, [0.42, 0.034, 0.33], ['#efe6d2', mixHex(e, '#000000', 0.15), e], 0);
};

// ---------------------------------------------------------------- small props
export const gavel = (sc: Scene, g: {a: V; b: V; head: V}, side: V) => {
  sc.group('gavel-h', [{line: [g.a, g.b], w: 0.035, c: '#5a3a24'}]);
  sc.group('gavel-k', [{balls: [{p: add(g.head, mul(side, 0.09)), r: 0.05}, {p: add(g.head, mul(side, -0.09)), r: 0.05}], fill: '#4a2c1c'}]);
};
export const coin = (sc: Scene, key: string, p: V) => sc.group(key, [{balls: [{p, r: 0.038}, {p: add(p, [0.012, 0, 0]), r: 0.036}], fill: '#f2c23a', wMul: 0.55}]);
export const banknote = (sc: Scene, key: string, p: V, a: number, mode: FlashMode) => {
  const xa: V = [Math.cos(a), 0.3 * Math.sin(a * 1.3), Math.sin(a)];
  const ya = norm(cross([0, 0.2, 1], xa));
  const P = (x: number, y: number) => add(p, add(mul(xa, x), mul(ya, y)));
  panel(sc, key, [P(-0.11, -0.055), P(0.11, -0.055), P(0.11, 0.055), P(-0.11, 0.055)], '#cfe0b0', zOf(sc, p), true, 0.7);
  void mode;
};
// Theo's envelope: a white rectangle with THEO written on it, spinning about the vertical
export const envelope = (sc: Scene, p: V, spin: number, mode: FlashMode) => {
  const xa: V = [Math.cos(spin), 0, Math.sin(spin)];
  const ya: V = UP;
  const nrm = norm(cross(xa, ya));
  const n2 = sc.facing(p, nrm, 0) ? nrm : mul(nrm, -1);
  const x2 = norm(cross(ya, n2));
  const P = (x: number, y: number) => add(p, add(mul(x2, x), mul(ya, y)));
  const z = zOf(sc, p);
  panel(sc, 'env', [P(-0.2, -0.13), P(0.2, -0.13), P(0.2, 0.13), P(-0.2, 0.13)], '#f6efdc', z, true, 1.1);
  sc.group('env-fl', [{line: [P(-0.19, 0.12), P(0, 0.0), P(0.19, 0.12)], w: 0.012, c: '#b89a6a'}], {z: z - 0.01});
  wallWord(sc, 'env-w', 'THEO', add(P(0, -0.075), mul(n2, 0.005)), x2, ya, 0.085, '#3b63b4', mode, {z: z - 0.02, stroke: 'none'});
};
export const palette = (sc: Scene, j: J) => {
  const h = add(j.haL, [0, 0.03, 0]);
  const s = norm([j.side[0], 0, j.side[2]]);
  const f = norm([j.fwd[0], 0, j.fwd[2]]);
  const P = (x: number, z: number): V => add(h, add(mul(s, x), mul(f, z)));
  sc.group('you-pal', [{balls: [P(0.0, 0.05), P(-0.12, 0.06), P(-0.1, -0.06), P(0.03, -0.05)].map((p) => ({p, r: 0.07})), fill: '#c9965a', wMul: 0.7}], {zBias: -0.02});
  ['#3f63b8', '#e2b440', '#c4302b', '#f4efe4'].forEach((c, i) => sc.group(`you-pd${i}`, [{balls: [{p: add(P(-0.13 + i * 0.06, 0.02 + (i % 2) * 0.05), [0, 0.03, 0]), r: 0.025}], fill: c, wMul: 0.4}], {zBias: -0.03}));
};
export const brush = (sc: Scene, j: J, n: V) => {
  const h = j.haR;
  const tip = add(h, mul(n, -0.0));
  const d = norm(sub(h, j.elR));
  sc.group('you-brush', [{line: [add(h, mul(d, -0.08)), add(tip, mul(d, 0.22))], w: 0.018, c: '#6a4428'}, {line: [add(tip, mul(d, 0.2)), add(tip, mul(d, 0.27))], w: 0.024, c: '#3f63b8'}], {zBias: -0.02});
};
void inkW;
