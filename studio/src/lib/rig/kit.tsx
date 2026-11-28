// Drawing kit shared by every rig video: colour helpers, smears, a generic human, the sky/ground backdrop, ground
// strokes, smoke, bolts, graphic flashes (silhouette / x-ray), the one-word caption and in-world hero words.
import React from 'react';
import {continueRender, delayRender, random, staticFile} from 'remotion';
import {Ball, J, P2, UP, V, View, add, clamp, cross, dist, lerp3, mul, norm, sub} from './core';
import {Group, Groups, INK, Part, Scene, groundCircle, proj2, taperRibbon} from './Draw';

// ---------------------------------------------------------------- colour and small helpers
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mixHex = (a: string, b: string, t: number) => {
  const x = hex(a);
  const y = hex(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * clamp(t)).toString(16).padStart(2, '0')).join('');
};
// balls for a joint; when it moved far since half a frame ago, add the earlier ball so the hull smears (capped)
export const ballsOf = (j: J, jp: J | null, cap: number) => (get: (q: J) => V, r: number): Ball[] => {
  const a = get(j);
  if (!jp) return [{p: a, r}];
  const b = get(jp);
  const d = dist(a, b);
  if (d < 0.6 * r + 0.05) return [{p: a, r}];
  return [{p: a, r}, {p: lerp3(a, b, Math.min(1.5, (cap * r) / d)), r: r * 0.75}];
};
export const sideOf = (dir: V, up: V): V => norm(cross(dir, up), norm(cross(dir, [1, 0, 0])));

// ---------------------------------------------------------------- the human ("you", or any person)
export type HumanLook = {
  skin: string; skinDark: string; shirt: string; pants: string; shoes: string; hair: string;
  sleeves?: 'long' | 'short';
  legs?: string; // lower-leg colour (shorts, swim trunks, skirts); default = pants
  mustache?: string; // colour, or undefined for none
  ears?: boolean; // false when headgear covers them (flaps, hoods); default true
  badge?: string;
  hat?: (sc: Scene, j: J, col: (c: string) => string) => void; // draws the hat (null = hair shows)
};
export type HumanFace = {smug?: boolean; scared?: boolean; daze?: boolean; lookUp?: boolean; char?: number; thumbUp?: boolean; frazzled?: boolean};
// key prefix: every group key starts with `${id}-` so flashes can recolour the character (x-ray glow)
export const drawHuman = (sc: Scene, id: string, j: J, jp: J | null, L: HumanLook, face: HumanFace, f: number) => {
  const b = ballsOf(j, jp, 2.2);
  const ch = (c: string, k = 1) => mixHex(c, '#2a221d', (face.char ?? 0) * k);
  const farSide = sc.v.cam(j.shL)[2] > sc.v.cam(j.shR)[2] ? 'L' : 'R';
  for (const s of ['L', 'R'] as const) {
    // far-side limbs ~20 % darker, so two legs or two arms never merge into one shape
    const fs = (c: string, k = 1) => (s === farSide ? mixHex(ch(c, k), '#15142a', 0.22) : ch(c, k));
    const hip = (q: J) => q[`hip${s}`];
    const kn = (q: J) => q[`kn${s}`];
    const an = (q: J) => q[`an${s}`];
    sc.group(`${id}-leg${s}`, [
      {balls: [...b(hip, 0.092), ...b(kn, 0.078)], fill: fs(L.pants)},
      {balls: [...b(kn, 0.078), ...b(an, 0.068)], fill: L.legs ? fs(L.legs, 0.6) : fs(L.pants)},
      {balls: [...b((q) => add(an(q), [0, -0.01, 0]), 0.09), ...b((q) => add(add(an(q), mul(q.toe, 0.15)), [0, -0.03, 0]), 0.08)], fill: fs(L.shoes)},
    ], {merged: true});
    const sh = (q: J) => q[`sh${s}`];
    const el = (q: J) => q[`el${s}`];
    const ha = (q: J) => q[`ha${s}`];
    const dir = norm(sub(j[`ha${s}`], j[`el${s}`]));
    const tside = sideOf(dir, j.u);
    const thumbP = s === 'R' && face.thumbUp ? add(j[`ha${s}`], [0, 0.085, 0]) : add(j[`ha${s}`], mul(tside, 0.07 * (s === 'L' ? -1 : 1)));
    const sleeve = L.sleeves === 'short';
    sc.group(`${id}-arm${s}`, [
      {balls: [...b(sh, 0.075), ...b(el, 0.062)], fill: sleeve ? fs(L.skin, 0.6) : fs(L.shirt)},
      {balls: [...b(el, 0.062), ...b(ha, 0.055)], fill: sleeve ? fs(L.skin, 0.6) : fs(L.shirt)},
      {balls: [...b((q) => add(ha(q), mul(dir, 0.04)), 0.075)], fill: fs(L.skin, 0.6)},
      {balls: [{p: thumbP, r: 0.034}, {p: lerp3(thumbP, j[`ha${s}`], 0.5), r: 0.032}], fill: fs(L.skin, 0.6)},
      ...(sleeve ? [{balls: [...b(sh, 0.085), ...b((q) => lerp3(sh(q), el(q), 0.55), 0.072)], fill: fs(L.shirt)} as Part] : []),
    ], {merged: true});
  }
  const torso: Part[] = [
    {balls: [...b((q) => add(q.pelvis, mul(q.u, 0.14)), 0.19), ...b((q) => add(q.pelvis, mul(q.u, 0.34)), 0.2), ...b((q) => sub(q.chest, mul(q.u, 0.05)), 0.22)], fill: ch(L.shirt)},
    {balls: [...b((q) => q.hipL, 0.11), ...b((q) => q.hipR, 0.11), ...b((q) => q.pelvis, 0.15)], fill: ch(L.pants)},
  ];
  if (L.badge) {
    const badge = add(add(sub(j.chest, mul(j.u, 0.1)), mul(j.fwd, 0.22)), mul(j.side, -0.1));
    if (sc.facing(badge, j.fwd, 0.1)) torso.push({balls: [{p: badge, r: 0.035}], fill: L.badge, wMul: 0.5});
  }
  sc.group(`${id}-torso`, torso);
  sc.group(`${id}-neck`, [{balls: [{p: add(j.chest, mul(j.u, 0.04)), r: 0.075}, {p: sub(j.head, mul(j.hu, 0.2)), r: 0.07}], fill: ch(L.skin, 0.6)}], {zBias: 0.05});
  const {head: h, hf, hu, hs} = j;
  const hz = sc.v.cam(h)[2];
  sc.group(`${id}-head`, [
    {balls: [...b((q) => q.head, 0.25), {p: add(h, add(mul(hu, -0.1), mul(hf, 0.05))), r: 0.21}], fill: ch(L.skin, 0.6)},
  ]);
  // ears: the near ear over the head outline, the far ear behind the head (drawn on the face it reads as a bump or a second eye)
  for (const sg of L.ears === false ? [] : [-1, 1]) {
    const ep = add(h, mul(hs, 0.24 * sg));
    const near = sc.facing(ep, mul(hs, sg), -0.05);
    sc.group(`${id}-ear${sg}`, [{balls: [{p: ep, r: 0.06}], fill: ch(L.skin, 0.6)}], {z: near ? sc.v.cam(ep)[2] : hz + 0.12});
  }
  // eyes: big, touching, high on the face; lids clipped to the eye; far eyes skipped
  for (const sg of [-1, 1]) {
    const ed = norm(add(add(mul(hf, 0.8), mul(hu, 0.36)), mul(hs, 0.3 * sg)));
    const ec = add(h, mul(ed, 0.235));
    if (!sc.facing(ec, ed, -0.15)) continue;
    const ez = sc.v.cam(ec)[2];
    const er = face.scared ? 0.1 : 0.085;
    sc.group(`${id}-eye${sg}`, [{balls: [{p: ec, r: er}], fill: '#fffdf4'}], {z: ez});
    let po = mul(hf, er * 0.85);
    if (face.daze) po = add(po, add(mul(hu, 0.04 * sg * Math.cos(f * 0.4)), mul(hs, 0.035 * Math.sin(f * 0.4 + sg))));
    if (face.lookUp) po = add(po, mul(hu, 0.04));
    sc.group(`${id}-pupil${sg}`, [{balls: [{p: add(ec, po), r: face.scared ? 0.018 : 0.026}], fill: INK, ink: null}], {z: ez - 0.02});
    if (face.smug) sc.group(`${id}-lid${sg}`, [{balls: [{p: add(add(ec, mul(hu, er * 1.05)), mul(ed, 0.01)), r: er * 1.05}], fill: ch(L.skin, 0.6), wMul: 0.8, clip: [{p: ec, r: er}]}], {z: ez - 0.04});
  }
  const np = add(h, add(mul(hf, 0.25), mul(hu, -0.06)));
  const nz = sc.v.cam(np)[2];
  sc.group(`${id}-nose`, [{balls: [{p: np, r: 0.055}, {p: add(np, mul(hu, -0.02)), r: 0.05}], fill: ch(L.skinDark, 0.6), wMul: 0.6}], {z: nz - 0.01});
  if (sc.facing(np, hf, -0.3)) {
    const m = add(np, add(mul(hu, -0.08), mul(hf, -0.01)));
    const parts: Part[] = [];
    if (L.mustache) {
      const frz = clamp((face.char ?? 0) * 1.3);
      for (const sg of [-1, 1]) {
        parts.push({line: [add(m, mul(hs, 0.01 * sg)), add(m, add(mul(hs, 0.1 * sg), mul(hu, -0.02))), add(m, add(mul(hs, 0.18 * sg), mul(hu, -0.05 + 0.12 * frz)))], w: 0.065, taper: true, c: ch(L.mustache, 0.3)});
      }
    }
    const mp = add(m, add(mul(hu, L.mustache ? -0.09 : -0.06), mul(hf, -0.02)));
    if (face.scared) parts.push({balls: [{p: mp, r: 0.045}], fill: '#4a1712', wMul: 0.6});
    else if (!L.mustache) parts.push({line: [add(mp, mul(hs, -0.06)), add(add(mp, mul(hu, face.smug ? 0.005 : -0.012)), mul(hf, 0.01)), add(add(mp, mul(hs, 0.06)), mul(hu, face.smug ? 0.03 : 0.01))], w: 0.024, taper: true});
    if (parts.length) sc.group(`${id}-mouth`, parts, {z: nz - 0.02});
  }
  if (L.hat && !face.frazzled) L.hat(sc, j, (c) => ch(c, 0.5));
  else {
    const hair: Part[] = [{balls: [{p: add(h, add(mul(hu, 0.07), mul(hf, -0.08))), r: 0.24}], fill: ch(L.hair, 0.4)}];
    if (face.frazzled) {
      for (let k = 0; k < 9; k++) {
        const a = -1.1 + (k / 8) * 2.2;
        const d = norm(add(add(mul(hu, 1), mul(hs, Math.sin(a) * 0.9)), mul(hf, Math.cos(a * 1.7) * 0.25 - 0.15)));
        const r0 = add(h, mul(d, 0.22));
        hair.push({line: [r0, add(r0, mul(d, 0.16 + 0.05 * random(`hs${k}-${Math.floor(f / 3)}`)))], w: 0.05, taper: true, c: '#2a1d16'});
      }
    }
    sc.group(`${id}-hair`, hair, {z: sc.facing(h, hf, -0.2) ? hz + 0.05 : hz - 0.05});
  }
};

// x-ray: the rig's own skeleton (group keys `x-*`)
export const drawSkeleton = (sc: Scene, j: J) => {
  const W = '#f7f6ee';
  const bone = (key: string, a: V, b: V, r: number) =>
    sc.group(key, [{balls: [{p: a, r: r * 1.5}, {p: b, r: r * 1.5}], fill: W, wMul: 0.5}, {balls: [{p: lerp3(a, b, 0.2), r}, {p: lerp3(a, b, 0.8), r}], fill: W, wMul: 0.5}], {merged: true, zBias: -0.05});
  for (const s of ['L', 'R'] as const) {
    bone(`x-thigh${s}`, j[`hip${s}`], j[`kn${s}`], 0.03);
    bone(`x-shin${s}`, j[`kn${s}`], j[`an${s}`], 0.026);
    bone(`x-uarm${s}`, j[`sh${s}`], j[`el${s}`], 0.024);
    bone(`x-farm${s}`, j[`el${s}`], j[`ha${s}`], 0.02);
  }
  sc.group('x-spine', [{balls: [0, 0.25, 0.5, 0.75, 1].map((t) => ({p: lerp3(j.pelvis, j.chest, t), r: 0.03})), fill: W, wMul: 0.5}], {zBias: -0.04});
  sc.group('x-pelvis', [{balls: [{p: j.hipL, r: 0.07}, {p: j.hipR, r: 0.07}, {p: add(j.pelvis, mul(j.u, 0.05)), r: 0.06}], fill: W, wMul: 0.5}], {zBias: -0.04});
  const rc = sub(j.chest, mul(j.u, 0.1));
  const ribs: Part[] = [{balls: [{p: add(rc, mul(j.u, 0.06)), r: 0.17}, {p: sub(rc, mul(j.u, 0.12)), r: 0.13}], fill: W, wMul: 0.5}];
  if (sc.facing(rc, j.fwd, -0.2)) {
    for (const y of [0.07, -0.01, -0.09]) ribs.push({line: [add(add(rc, mul(j.u, y)), add(mul(j.side, -0.15), mul(j.fwd, 0.1))), add(add(rc, mul(j.u, y - 0.03)), mul(j.fwd, 0.17)), add(add(rc, mul(j.u, y)), add(mul(j.side, 0.15), mul(j.fwd, 0.1)))], w: 0.022, taper: true});
  }
  sc.group('x-ribs', ribs, {zBias: -0.05});
  const {head: h, hf, hu, hs} = j;
  const skull: Part[] = [{balls: [{p: h, r: 0.2}, {p: add(h, add(mul(hu, -0.14), mul(hf, 0.06))), r: 0.13}], fill: W, wMul: 0.6}];
  if (sc.facing(h, hf, -0.1)) for (const sg of [-1, 1]) skull.push({balls: [{p: add(h, add(add(mul(hf, 0.15), mul(hu, 0.02)), mul(hs, 0.08 * sg))), r: 0.055}], fill: INK, ink: null});
  sc.group('x-skull', skull, {zBias: -0.06});
};

// ---------------------------------------------------------------- graphic flashes
export type FlashMode = 'normal' | 'flash' | 'xray';
// recolour every group: 'flash' = all ink on white for 1 frame; 'xray' = dark world, glowing actor (key prefix), white bones
export const recolor = (groups: Group[], mode: FlashMode, actorPrefix = 'you-') => {
  if (mode === 'normal') return groups;
  return groups.map((g) => {
    const actor = g.key.startsWith(actorPrefix);
    const bone = g.key.startsWith('x-');
    const fill = mode === 'flash' ? INK : bone ? '#f7f6ee' : actor ? '#3b8fe0' : '#0f1d3a';
    const ink = mode === 'flash' ? INK : bone ? INK : actor ? '#bfe3ff' : '#050a18';
    return {
      ...g,
      shapes: g.shapes.map((s) => ({...s, fill: bone && s.fill === INK ? INK : fill, ink})),
      lines: g.lines.map((l) => ({...l, c: mode === 'flash' ? INK : bone ? INK : actor ? '#bfe3ff' : l.c})),
    };
  });
};

// ---------------------------------------------------------------- sky and ground
export const horizon = (v: View) => {
  const flat = norm([v.fwd[0], 0, v.fwd[2]], [0, 0, 1]);
  const side: V = [-flat[2], 0, flat[0]];
  const vp = (k: number) => {
    const d = norm(add(flat, mul(side, k)));
    const c: V = [d[0] * v.right[0] + d[2] * v.right[2], d[0] * v.up[0] + d[2] * v.up[2], d[0] * v.fwd[0] + d[2] * v.fwd[2]];
    return c[2] > 0.02 ? v.px(c) : null;
  };
  const a = vp(-0.7);
  const b = vp(0.7);
  // looking almost straight down the horizon is far above the frame: everything is ground
  if (!a || !b || (a[1] < -300 && b[1] < -300)) return {d: 'M-400 -400H1480V2320H-400Z', hy: -400};
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  const p0 = [a[0] - ux * 4000, a[1] - uy * 4000];
  const p1 = [a[0] + ux * 4000, a[1] + uy * 4000];
  return {d: `M${p0[0]} ${p0[1]}L${p1[0]} ${p1[1]}L${p1[0] - uy * 6000} ${p1[1] + ux * 6000}L${p0[0] - uy * 6000} ${p0[1] + ux * 6000}Z`, hy: (a[1] + b[1]) / 2};
};

export const groundStroke = (v: View, pts: V[], wWorld: number, color: string, key: string | number) => {
  const q = proj2(v, pts);
  if (!q) return null;
  const z = v.cam(pts[0])[2];
  return <path key={key} d={taperRibbon(q, clamp((wWorld * v.f) / z, 1.5, 12))} fill={color} />;
};

export type Sky = {top: string; mid: string; horizon: string; groundNear: string; groundFar: string};
// sky gradient, far groups (z >= 900), ground plane, then `children` (ground marks, shadows) on top of the ground
export const Backdrop: React.FC<{v: View; sky: Sky; far: Group[]; mode: FlashMode; id: string; children?: React.ReactNode}> = ({v, sky, far, mode, id, children}) => {
  const hz = horizon(v);
  if (mode === 'flash') return <rect x={-400} y={-400} width={2720} height={2720} fill="#fffdf4" />;
  const x = mode === 'xray';
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} gradientUnits="userSpaceOnUse" x1="0" y1={hz.hy - 1600} x2="0" y2={hz.hy}>
          <stop offset="0" stopColor={sky.top} />
          <stop offset="0.65" stopColor={sky.mid} />
          <stop offset="1" stopColor={sky.horizon} />
        </linearGradient>
        <linearGradient id={`${id}-ground`} gradientUnits="userSpaceOnUse" x1="0" y1={hz.hy} x2="0" y2={hz.hy + 1200}>
          <stop offset="0" stopColor={sky.groundFar} />
          <stop offset="1" stopColor={sky.groundNear} />
        </linearGradient>
      </defs>
      <rect x={-400} y={-400} width={2720} height={2720} fill={x ? '#071022' : `url(#${id}-sky)`} />
      <Groups groups={far} />
      <path d={hz.d} fill={x ? '#0f1d3a' : `url(#${id}-ground)`} />
      {x ? null : children}
    </g>
  );
};

export const Shadow: React.FC<{v: View; c: V; r: number; o?: number}> = ({v, c, r, o = 0.35}) => {
  const d = groundCircle(v, [c[0], 0, c[2]], r, 18);
  return d ? <path d={d} fill="#0b1310" opacity={o} /> : null;
};

// ---------------------------------------------------------------- smoke (rules: small, pale, behind, not while flying)
export type Emitter = {from: number; to: number; every: number; at: (f: number) => V; maxY?: number};
export const drawSmoke = (sc: Scene, f: number, em: Emitter[], fade: string) => {
  em.forEach((e, ei) => {
    for (let b = e.from; b <= Math.min(f, e.to); b += e.every) {
      const age = f - b;
      if (age > 36) continue;
      const a2 = Math.floor(age / 2) * 2;
      const p0 = e.at(b);
      if (e.maxY !== undefined && p0[1] > e.maxY) continue;
      const p = add(p0, [0.12 * Math.sin(b * 1.7) + 0.004 * a2, 0.035 * a2, 0.1 * Math.cos(b)]);
      const r = 0.045 + 0.004 * a2;
      sc.group(`sm${ei}-${b}`, [{balls: [{p, r}, {p: add(p, [r * 0.7, r * 0.4, 0]), r: r * 0.75}], fill: mixHex('#a9abc4', fade, a2 / 36), wMul: 0.3}], {boil: a2, zBias: 0.8});
    }
  });
};

// ---------------------------------------------------------------- lightning-style bolt (also sparks, cracks)
export const boltPoints = (from: V, to: V, seed: number, branches = 2): {main: V[]; branches: V[][]} => {
  let pts: V[] = [from, to];
  for (let lv = 0; lv < 5; lv++) {
    const nx: V[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const L = dist(pts[i], pts[i + 1]);
      const m = lerp3(pts[i], pts[i + 1], 0.5);
      nx.push(add(m, [(random(`j${seed}-${lv}-${i}`) - 0.5) * L * 0.22, 0, (random(`k${seed}-${lv}-${i}`) - 0.5) * L * 0.22]), pts[i + 1]);
    }
    pts = nx;
  }
  const span = dist(from, to);
  const br: V[][] = [];
  for (let n = 0; n < branches; n++) {
    const o = pts[Math.floor(pts.length * (0.3 + 0.25 * n))];
    const dir: V = [(random(`bd${seed}${n}`) - 0.5) * 2, -1.2, (random(`be${seed}${n}`) - 0.5) * 2];
    const L = span * 0.18;
    br.push([o, ...[1, 2, 3, 4, 5].map((i) => add(add(o, mul(dir, (L * i) / 5)), [(random(`bj${seed}${n}${i}`) - 0.5) * L * 0.3, 0, 0]))]);
  }
  return {main: pts, branches: br};
};
// project a polyline, clipping the part behind the camera
export const clipProj = (v: View, pts: V[]): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const c = v.cam(pts[i]);
    if (c[2] > 0.25) {
      if (i > 0 && out.length === 0) {
        const pc = v.cam(pts[i - 1]);
        out.push(v.px(lerp3(pc, c, (0.25 - pc[2]) / (c[2] - pc[2]))));
      }
      out.push(v.px(c));
    }
  }
  return out;
};
export const Bolt: React.FC<{v: View; from: V; to: V; seed: number; k: number; mode: FlashMode; scale?: number}> = ({v, from, to, seed, k, mode, scale = 1}) => {
  const {main, branches} = boltPoints(from, to, seed);
  const thin = (k >= 2 ? 0.55 : 1) * scale;
  const flash = mode === 'flash';
  return (
    <g>
      {[main, ...branches].map((pts, i) => {
        const q = clipProj(v, pts);
        if (q.length < 2) return null;
        const d = q.map((p, n) => `${n ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
        const w = thin * (i ? 0.55 : 1);
        return (
          <g key={i}>
            {!flash ? <path d={d} fill="none" stroke="#a9dcff" strokeOpacity={0.35} strokeWidth={46 * w} strokeLinejoin="round" strokeLinecap="round" /> : null}
            <path d={d} fill="none" stroke={INK} strokeWidth={(flash ? 14 : 20) * w} strokeLinejoin="round" strokeLinecap="round" />
            {!flash ? <path d={d} fill="none" stroke="#fffbe0" strokeWidth={10 * w} strokeLinejoin="round" strokeLinecap="round" /> : null}
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- typography
// Titan One (comedic display font) from public/fonts; call once at module level in each video
let titanLoaded = false;
export const loadTitan = () => {
  if (titanLoaded) return;
  titanLoaded = true;
  const h = delayRender('Titan One');
  new FontFace('Titan One', `url(${staticFile('fonts/TitanOne-Regular.ttf')})`)
    .load()
    .then((ft) => {
      (document.fonts as unknown as {add: (x: FontFace) => void}).add(ft);
      continueRender(h);
    })
    .catch(() => continueRender(h));
};

// one-word caption: shown from its start to the next word (max 24 frames), 2-frame pop, key words coloured
export const Caption: React.FC<{f: number; words: [number, string][]; end: number; colors?: Record<string, string>; hide?: boolean; y?: number; font?: string}> = ({f, words, end, colors = {}, hide, y = 1500, font = 'Titan One'}) => {
  if (hide) return null;
  let cur: [number, string] | null = null;
  for (let i = 0; i < words.length; i++) {
    const [s, w] = words[i];
    const next = i + 1 < words.length ? words[i + 1][0] : end;
    if (f >= s && f < Math.min(next, s + 24)) cur = [s, w];
  }
  if (!cur) return null;
  const sc = [1.18, 1.07, 1][Math.min(f - cur[0], 2)];
  const style = {fontFamily: font, fontSize: 74, letterSpacing: 1} as const;
  return (
    <g transform={`translate(540 ${y}) scale(${sc})`}>
      <text x={5} y={8} textAnchor="middle" style={style} fill={INK} stroke={INK} strokeWidth={12} strokeLinejoin="round">{cur[1]}</text>
      <text x={0} y={0} textAnchor="middle" style={style} fill={colors[cur[1]] ?? '#fffdf4'} stroke={INK} strokeWidth={12} strokeLinejoin="round" paintOrder="stroke">{cur[1]}</text>
    </g>
  );
};

// a hero word standing in the world: perspective, parallax, occlusion (depth-sorted through sc.raw)
export type Hero = {text: string; from: number; to: number; at: V; size: number; fill: string; flashFill?: string};
export const heroWord = (sc: Scene, f: number, h: Hero, mode: FlashMode, lit = false) => {
  if (f < h.from || f >= h.to) return;
  const v = sc.v;
  const pop = [1.4, 1.14, 0.96, 1][Math.min(f - h.from, 3)];
  const right = norm([v.right[0], 0, v.right[2]]);
  const p0 = v.proj(h.at);
  const p1 = v.proj(add(h.at, right));
  const p2 = v.proj(add(h.at, UP));
  if (p0.z < 0.5) return;
  const s = (h.size * pop) / 100;
  const m = [(p1.x - p0.x) * s, (p1.y - p0.y) * s, (p0.x - p2.x) * s, (p0.y - p2.y) * s, p0.x, p0.y].map((n) => n.toFixed(3)).join(' ');
  const fill = mode === 'flash' ? INK : lit ? (h.flashFill ?? '#fffdf4') : h.fill;
  const style = {fontFamily: 'Titan One', fontSize: 100} as const;
  sc.raw(`hero-${h.text}-${h.from}`, p0.z, (
    <g transform={`matrix(${m})`}>
      {mode !== 'flash' ? <text x={7} y={42} textAnchor="middle" style={style} fill="#120f2a" opacity={0.6}>{h.text}</text> : null}
      <text x={0} y={36} textAnchor="middle" style={style} fill={fill} stroke={INK} strokeWidth={9} strokeLinejoin="round" paintOrder="stroke">{h.text}</text>
    </g>
  ));
};

// rain streaks in screen space (on twos)
export const Rain: React.FC<{f: number; roll: number; color?: string; n?: number}> = ({f, roll, color = '#9fb2e6', n = 46}) => {
  const seed = Math.floor(f / 2);
  const a = ((roll + 12) * Math.PI) / 180;
  return (
    <g opacity={0.55}>
      {Array.from({length: n}, (_, i) => {
        const x = random(`rx${seed}-${i}`) * 1300 - 110;
        const y = random(`ry${seed}-${i}`) * 2100 - 90;
        const l = 50 + random(`rl${i}`) * 90;
        return <path key={i} d={`M${x} ${y}l${(Math.sin(a) * l).toFixed(1)} ${(Math.cos(a) * l).toFixed(1)}`} stroke={color} strokeWidth={3} strokeLinecap="round" />;
      })}
    </g>
  );
};
