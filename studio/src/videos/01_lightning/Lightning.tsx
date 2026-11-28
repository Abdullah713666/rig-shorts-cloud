// "Lightning never strikes the same place twice" — second video on the skeleton-first rig (3D balls drawn as brush ink).
// Direction: a stormy night palette; every strike flips the whole frame to a 1-frame black-on-white silhouette, and
// every hit on the ranger shows his x-ray skeleton for 2 frames (the rig's own bones, drawn).
import React from 'react';
import {AbsoluteFill, Audio, Sequence, continueRender, delayRender, random, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Montserrat';
import {Ball, J, P2, UP, V, View, add, clamp, cross, dist, lerp3, makeView, mul, norm, sub} from '../../lib/rig/core';
import {Group, Groups, INK, Part, Scene, groundCircle, proj2, smoothClosed, taperRibbon} from '../../lib/rig/Draw';
import {
  CLOUD, FlashState, HERO_25, N, P0, RSTRIKES, STRIKES, Strike, TREE_STRIKE, W, WORDS, ZAP, camAt, flashAt, hatFly, hitsBy, landings,
  rangerFace, rangerJ, shotAt,
} from './anim';

export const LIGHTNING_FRAMES = N;
const {fontFamily} = loadFont('normal', {weights: ['900'], subsets: ['latin']});

const K = {
  sky0: '#1d2147', sky1: '#4a4b7c', sky2: '#8a7896', ground0: '#3f5d43', ground1: '#22382a', hill: '#2b3f4a', cloud: '#3d4170',
  cloudHi: '#575b8c', tuft: '#2a4a2c', rock: '#6d7085',
  trunk: '#5b4130', charred: '#2a221d', ember: '#ff9a3c',
  khaki: '#c8ad72', pants: '#3f5b3c', boot: '#4a3020', skin: '#f2bf98', skinDark: '#d9906e', hat: '#a27c44', hatBand: '#5a3d22',
  mustache: '#5a3a24', badge: '#f2c94c', white: '#fffdf4',
  city0: '#120f2a', city1: '#3a2b58', city2: '#9c5a74', bld: '#2a2d4f', bldHi: '#3a3e66', esb: '#4a4e7a', win: '#ffd36b',
  smoke: '#8e90a8', bone: '#f7f6ee', xbody: '#3b8fe0', xbg: '#071022', xworld: '#0f1d3a',
  boltCore: '#fffbe0', boltGlow: '#a9dcff', rain: '#9fb2e6',
};

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixHex = (a: string, b: string, t: number) => {
  const x = hex(a);
  const y = hex(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

const ballsOf = (j: J, jp: J | null, cap: number) => (get: (q: J) => V, r: number): Ball[] => {
  const a = get(j);
  if (!jp) return [{p: a, r}];
  const b = get(jp);
  const d = dist(a, b);
  if (d < 0.6 * r + 0.05) return [{p: a, r}];
  return [{p: a, r}, {p: lerp3(a, b, Math.min(1.5, (cap * r) / d)), r: r * 0.75}];
};
const sideOf = (dir: V, up: V): V => norm(cross(dir, up), norm(cross(dir, [1, 0, 0])));

// ---------------------------------------------------------------- the ranger
type Face = ReturnType<typeof rangerFace>;
const hatParts = (p: V, up: V, fwdHint: V, col: (c: string) => string): Part[] => {
  const a = norm(sub(fwdHint, mul(up, fwdHint[0] * up[0] + fwdHint[1] * up[1] + fwdHint[2] * up[2])), [1, 0, 0]);
  const c = cross(up, a);
  const base = add(p, mul(up, 0.17));
  const brim: Ball[] = [];
  for (let i = 0; i < 14; i++) {
    const t = (i / 14) * Math.PI * 2;
    brim.push({p: add(base, add(mul(a, 0.44 * Math.cos(t)), mul(c, 0.44 * Math.sin(t)))), r: 0.022});
  }
  // campaign hat: flat wide brim, a tall crown pinched into four dents at the top
  return [
    {balls: brim, fill: col(K.hat)},
    {balls: [{p: add(p, mul(up, 0.26)), r: 0.19}, {p: add(add(p, mul(up, 0.42)), mul(a, 0.06)), r: 0.1}, {p: add(add(p, mul(up, 0.42)), mul(a, -0.06)), r: 0.1}], fill: col(K.hat)},
    {balls: [{p: add(p, mul(up, 0.21)), r: 0.192}, {p: add(p, mul(up, 0.25)), r: 0.192}], fill: col(K.hatBand), wMul: 0.6},
  ];
};

const drawRanger = (sc: Scene, j: J, jp: J | null, face: Face, f: number) => {
  const b = ballsOf(j, jp, 2.2);
  const ch = (c: string, k = 1) => mixHex(c, K.charred, face.char * k);
  const farSide = sc.v.cam(j.shL)[2] > sc.v.cam(j.shR)[2] ? 'L' : 'R';
  for (const s of ['L', 'R'] as const) {
    const fs = (c: string, k = 1) => (s === farSide ? mixHex(ch(c, k), '#15142a', 0.22) : ch(c, k));
    const hip = (q: J) => q[`hip${s}`];
    const kn = (q: J) => q[`kn${s}`];
    const an = (q: J) => q[`an${s}`];
    sc.group(`r-leg${s}`, [
      {balls: [...b(hip, 0.092), ...b(kn, 0.078)], fill: fs(K.pants)},
      {balls: [...b(kn, 0.078), ...b(an, 0.068)], fill: fs(K.pants)},
      {balls: [...b((q) => add(an(q), [0, -0.01, 0]), 0.09), ...b((q) => add(add(an(q), mul(q.toe, 0.15)), [0, -0.03, 0]), 0.08)], fill: fs(K.boot)},
    ], {merged: true});
    const sh = (q: J) => q[`sh${s}`];
    const el = (q: J) => q[`el${s}`];
    const ha = (q: J) => q[`ha${s}`];
    const dir = norm(sub(j[`ha${s}`], j[`el${s}`]));
    const tside = sideOf(dir, j.u);
    const thumbUp = s === 'R' && face.smug;
    const proud = s === 'R' && f >= W.one - 2 && f < W.the3;
    const thumbP = thumbUp || proud ? add(j[`ha${s}`], [0, 0.085, 0]) : add(j[`ha${s}`], mul(tside, 0.07 * (s === 'L' ? -1 : 1)));
    sc.group(`r-arm${s}`, [
      {balls: [...b(sh, 0.08), ...b(el, 0.066)], fill: fs(K.khaki)},
      {balls: [...b(el, 0.066), ...b(ha, 0.058)], fill: fs(K.khaki)},
      {balls: [...b((q) => add(ha(q), mul(dir, 0.04)), 0.075)], fill: fs(K.skin, 0.6)},
      {balls: [{p: thumbP, r: 0.034}, {p: lerp3(thumbP, j[`ha${s}`], 0.5), r: 0.032}], fill: fs(K.skin, 0.6)},
    ], {merged: true});
  }
  const torso: Part[] = [
    {balls: [...b((q) => add(q.pelvis, mul(q.u, 0.14)), 0.19), ...b((q) => add(q.pelvis, mul(q.u, 0.34)), 0.2), ...b((q) => sub(q.chest, mul(q.u, 0.05)), 0.22)], fill: ch(K.khaki)},
    {balls: [...b((q) => q.hipL, 0.11), ...b((q) => q.hipR, 0.11), ...b((q) => q.pelvis, 0.15)], fill: ch(K.pants)},
  ];
  const badge = add(add(sub(j.chest, mul(j.u, 0.1)), mul(j.fwd, 0.22)), mul(j.side, -0.1));
  if (sc.facing(badge, j.fwd, 0.1)) torso.push({balls: [{p: badge, r: 0.035}], fill: K.badge, wMul: 0.5});
  sc.group('r-torso', torso);
  sc.group('r-neck', [{balls: [{p: add(j.chest, mul(j.u, 0.04)), r: 0.075}, {p: sub(j.head, mul(j.hu, 0.2)), r: 0.07}], fill: ch(K.skin, 0.6)}], {zBias: 0.05});
  const {head: h, hf, hu, hs} = j;
  const hz = sc.v.cam(h)[2];
  sc.group('r-head', [
    {balls: [...b((q) => q.head, 0.25), {p: add(h, add(mul(hu, -0.1), mul(hf, 0.05))), r: 0.21}], fill: ch(K.skin, 0.6)},
    {balls: [{p: add(h, mul(hs, 0.24)), r: 0.06}], fill: ch(K.skin, 0.6)},
    {balls: [{p: add(h, mul(hs, -0.24)), r: 0.06}], fill: ch(K.skin, 0.6)},
  ]);
  // eyes: refs-style, big and touching; dazed = pupils pointing different ways; smug = half lids
  for (const sg of [-1, 1]) {
    const ed = norm(add(add(mul(hf, 0.8), mul(hu, 0.36)), mul(hs, 0.3 * sg)));
    const ec = add(h, mul(ed, 0.235));
    if (!sc.facing(ec, ed, -0.15)) continue;
    const ez = sc.v.cam(ec)[2];
    const er = face.scared ? 0.1 : 0.085;
    sc.group(`r-eye${sg}`, [{balls: [{p: ec, r: er}], fill: K.white}], {z: ez});
    let po = mul(hf, er * 0.85);
    if (face.daze) po = add(po, add(mul(hu, 0.04 * sg * Math.cos(f * 0.4)), mul(hs, 0.035 * Math.sin(f * 0.4 + sg))));
    if (face.lookUp) po = add(po, mul(hu, 0.04));
    sc.group(`r-pupil${sg}`, [{balls: [{p: add(ec, po), r: face.scared ? 0.018 : 0.026}], fill: INK, ink: null}], {z: ez - 0.02});
    if (face.smug) sc.group(`r-lid${sg}`, [{balls: [{p: add(add(ec, mul(hu, er * 1.05)), mul(ed, 0.01)), r: er * 1.05}], fill: ch(K.skin, 0.6), wMul: 0.8, clip: [{p: ec, r: er}]}], {z: ez - 0.04});
  }
  const np = add(h, add(mul(hf, 0.25), mul(hu, -0.06)));
  const nz = sc.v.cam(np)[2];
  sc.group('r-nose', [{balls: [{p: np, r: 0.055}, {p: add(np, mul(hu, -0.02)), r: 0.05}], fill: ch(K.skinDark, 0.6), wMul: 0.6}], {z: nz - 0.01});
  // mustache: two heavy brush strokes, frazzled upward after enough hits
  if (sc.facing(np, hf, -0.3)) {
    const frz = clamp(face.char * 1.3);
    const m = add(np, add(mul(hu, -0.08), mul(hf, -0.01)));
    const parts: Part[] = [-1, 1].map((sg) => ({
      line: [add(m, mul(hs, 0.01 * sg)), add(m, add(mul(hs, 0.1 * sg), mul(hu, -0.02))), add(m, add(mul(hs, 0.18 * sg), mul(hu, -0.05 + 0.12 * frz)))],
      w: 0.065, taper: true, c: ch(K.mustache, 0.3),
    }));
    if (face.scared) parts.push({balls: [{p: add(m, add(mul(hu, -0.09), mul(hf, -0.02))), r: 0.045}], fill: '#4a1712', wMul: 0.6});
    sc.group('r-stache', parts, {z: nz - 0.02});
  }
  const hat = hatFly(f);
  if (face.hatOn) sc.group('r-hat', hatParts(h, hu, hf, (c) => ch(c, 0.5)));
  else if (hat) sc.group('r-hat', hatParts(hat.p, hat.up, [1, 0, 0], (c) => ch(c, 0.5)));
  if (!face.hatOn) {
    // frazzled hair standing up, smoking
    const spikes: Part[] = [];
    for (let k = 0; k < 9; k++) {
      const a = -1.1 + (k / 8) * 2.2;
      const d = norm(add(add(mul(hu, 1), mul(hs, Math.sin(a) * 0.9)), mul(hf, Math.cos(a * 1.7) * 0.25 - 0.15)));
      const r0 = add(h, mul(d, 0.22));
      spikes.push({line: [r0, add(r0, mul(d, 0.16 + 0.05 * random(`hs${k}-${Math.floor(f / 3)}`)))], w: 0.05, taper: true, c: '#2a1d16'});
    }
    sc.group('r-hair', spikes, {z: hz + 0.02});
  }
};

// x-ray: the rig's own skeleton
const drawSkeleton = (sc: Scene, j: J) => {
  const bone = (key: string, a: V, b: V, r: number) =>
    sc.group(key, [{balls: [{p: a, r: r * 1.5}, {p: b, r: r * 1.5}], fill: K.bone, wMul: 0.5}, {balls: [{p: lerp3(a, b, 0.2), r}, {p: lerp3(a, b, 0.8), r}], fill: K.bone, wMul: 0.5}], {merged: true, zBias: -0.05});
  for (const s of ['L', 'R'] as const) {
    bone(`x-thigh${s}`, j[`hip${s}`], j[`kn${s}`], 0.03);
    bone(`x-shin${s}`, j[`kn${s}`], j[`an${s}`], 0.026);
    bone(`x-uarm${s}`, j[`sh${s}`], j[`el${s}`], 0.024);
    bone(`x-farm${s}`, j[`el${s}`], j[`ha${s}`], 0.02);
  }
  const vert: Ball[] = [0, 0.25, 0.5, 0.75, 1].map((t) => ({p: lerp3(j.pelvis, j.chest, t), r: 0.03}));
  sc.group('x-spine', [{balls: vert, fill: K.bone, wMul: 0.5}], {zBias: -0.04});
  sc.group('x-pelvis', [{balls: [{p: j.hipL, r: 0.07}, {p: j.hipR, r: 0.07}, {p: add(j.pelvis, mul(j.u, 0.05)), r: 0.06}], fill: K.bone, wMul: 0.5}], {zBias: -0.04});
  const rc = sub(j.chest, mul(j.u, 0.1));
  const ribs: Part[] = [{balls: [{p: add(rc, mul(j.u, 0.06)), r: 0.17}, {p: sub(rc, mul(j.u, 0.12)), r: 0.13}], fill: K.bone, wMul: 0.5}];
  if (sc.facing(rc, j.fwd, -0.2)) {
    for (const y of [0.07, -0.01, -0.09]) {
      ribs.push({line: [add(add(rc, mul(j.u, y)), add(mul(j.side, -0.15), mul(j.fwd, 0.1))), add(add(rc, mul(j.u, y - 0.03)), mul(j.fwd, 0.17)), add(add(rc, mul(j.u, y)), add(mul(j.side, 0.15), mul(j.fwd, 0.1)))], w: 0.022, taper: true});
    }
  }
  sc.group('x-ribs', ribs, {zBias: -0.05});
  const {head: h, hf, hu, hs} = j;
  const skull: Part[] = [{balls: [{p: h, r: 0.2}, {p: add(h, add(mul(hu, -0.14), mul(hf, 0.06))), r: 0.13}], fill: K.bone, wMul: 0.6}];
  if (sc.facing(h, hf, -0.1)) {
    for (const sg of [-1, 1]) skull.push({balls: [{p: add(h, add(add(mul(hf, 0.15), mul(hu, 0.02)), mul(hs, 0.08 * sg))), r: 0.055}], fill: INK, ink: null});
    skull.push({line: [add(h, add(mul(hf, 0.17), add(mul(hu, -0.17), mul(hs, -0.06)))), add(h, add(mul(hf, 0.18), add(mul(hu, -0.17), mul(hs, 0.06))))], w: 0.02, taper: true});
  }
  sc.group('x-skull', skull, {zBias: -0.06});
};

// ---------------------------------------------------------------- hill world
const drawTree = (sc: Scene, f: number) => {
  if (f < TREE_STRIKE) {
    const trunk: Part[] = [{balls: [{p: [0, 0.1, 0], r: 0.3}, {p: [0, 1.6, 0], r: 0.18}, {p: [0, 3.0, 0], r: 0.1}], fill: K.trunk}];
    const br: [V, V, number][] = [[[0, 1.8, 0], [0.9, 2.8, 0.2], 0.08], [[0, 2.2, 0], [-0.8, 3.1, -0.1], 0.07], [[0, 2.6, 0], [0.5, 3.5, -0.3], 0.05], [[0.6, 2.5, 0.1], [1.2, 2.7, 0.3], 0.04]];
    for (const [a, b, r] of br) trunk.push({balls: [{p: a, r}, {p: b, r: r * 0.5}], fill: K.trunk});
    sc.group('tree', trunk, {merged: true});
    return;
  }
  // split, charred stump with splinters and embers
  const parts: Part[] = [{balls: [{p: [0, 0.1, 0], r: 0.3}, {p: [0, 1.0, 0], r: 0.21}], fill: K.charred}];
  for (const [x, z, h] of [[0.1, 0.05, 1.55], [-0.12, -0.02, 1.35], [0.02, -0.12, 1.25], [-0.05, 0.12, 1.45]]) {
    parts.push({balls: [{p: [x * 1.4, 0.95, z * 1.4], r: 0.07}, {p: [x * 2.2, h, z * 2.2], r: 0.012}], fill: K.charred});
  }
  sc.group('tree', parts, {merged: true});
  const glow = Math.floor(f / 3) % 2;
  sc.group('embers', [0, 1, 2].map((k) => ({balls: [{p: [0.12 * Math.cos(k * 2.1), 1.12 + 0.06 * k, 0.12 * Math.sin(k * 2.1) + 0.1] as V, r: 0.025 + 0.012 * ((k + glow) % 2)}], fill: K.ember, ink: null})), {zBias: -0.3});
};

const CLOUDS = Array.from({length: 22}, (_, i) => ({p: [(random(`cx${i}`) - 0.5) * 80, 22 + random(`cy${i}`) * 6, -18 - random(`cz${i}`) * 50] as V, r: 4 + random(`cr${i}`) * 5}));
const TUFTS = Array.from({length: 60}, (_, i) => [(random(`tx${i}`) - 0.5) * 16, 0, (random(`tz${i}`) - 0.6) * 14] as V);
const ROCKS = Array.from({length: 9}, (_, i) => ({p: [(random(`rx${i}`) - 0.5) * 9, 0.05, (random(`rz${i}`) - 0.5) * 6] as V, r: 0.08 + random(`rs${i}`) * 0.12})).filter((r) => Math.hypot(r.p[0] - 0.9, r.p[2] - 0.35) > 1.6);

const drawHill = (sc: Scene, f: number) => {
  drawTree(sc, f);
  ROCKS.forEach((r, i) => sc.group(`rock${i}`, [{balls: [{p: r.p, r: r.r}, {p: add(r.p, [r.r * 0.8, -0.02, 0.1]), r: r.r * 0.7}], fill: K.rock, wMul: 0.7}]));
  [[-30, -60, 20], [12, -80, 26], [45, -55, 18], [-60, -40, 16]].forEach(([x, z, r], i) => sc.group(`hill${i}`, [{balls: [{p: [x, -r * 0.7, z], r}], fill: K.hill, ink: null}], {z: 900 + i}));
  CLOUDS.forEach((c, i) => {
    const drift = (f * 0.01 * (1 + (i % 3))) % 4;
    const p = add(c.p, [drift, 0, 0]);
    sc.group(`cl${i}`, [
      {balls: [{p, r: c.r}, {p: add(p, [c.r * 0.9, -c.r * 0.3, 0]), r: c.r * 0.7}, {p: add(p, [-c.r, -c.r * 0.35, 0.5]), r: c.r * 0.75}], fill: i % 2 ? K.cloud : K.cloudHi, wMul: 0.7},
    ], {z: 950 + i});
  });
};

// the cloud character for the last shot
const drawCloudFace = (sc: Scene, f: number) => {
  const puff = f >= W.kept - 6 && f < ZAP ? 1 + 0.08 * smoothStep(f, W.kept - 6, ZAP - 2) : 1;
  const c = CLOUD;
  const balls: Ball[] = [
    {p: c, r: 1.9 * puff}, {p: add(c, [1.8, -0.4, 0.3]), r: 1.4 * puff}, {p: add(c, [-1.9, -0.3, 0.2]), r: 1.5 * puff},
    {p: add(c, [0.8, 0.9, -0.4]), r: 1.3 * puff}, {p: add(c, [-0.9, 0.8, -0.3]), r: 1.2 * puff},
  ];
  sc.group('cloudface', [{balls, fill: K.cloudHi}]);
  // the face looks down at the ranger
  const look = norm(sub(rangerJ(f).head, c));
  const fwd = norm(add(look, [0, 0.55, 0]));
  const side = norm(cross(UP, fwd));
  const up = cross(fwd, side);
  const fc = add(c, add(mul(fwd, 1.85), mul(up, -0.2)));
  const z0 = sc.v.cam(fc)[2];
  const squint = f >= W.just && f < W.kept ? 0.45 : 0;
  for (const sg of [-1, 1]) {
    const ec = add(fc, add(mul(side, 0.42 * sg), mul(up, 0.25)));
    sc.group(`cf-eye${sg}`, [{balls: [{p: ec, r: 0.36}], fill: K.white}], {z: z0 - 0.3});
    sc.group(`cf-pupil${sg}`, [{balls: [{p: add(add(ec, mul(look, 0.2)), mul(up, -0.08)), r: 0.09}], fill: INK, ink: null}], {z: z0 - 0.4});
    sc.group(`cf-lid${sg}`, [{balls: [{p: add(add(ec, mul(up, 0.62 - 0.4 * squint)), mul(fwd, 0.04)), r: 0.38}], fill: K.cloudHi, wMul: 0.8, clip: [{p: ec, r: 0.36}]}], {z: z0 - 0.45});
    sc.group(`cf-brow${sg}`, [{line: [add(ec, add(mul(side, 0.38 * sg), mul(up, 0.5))), add(ec, add(mul(side, -0.32 * sg), mul(up, 0.28)))], w: 0.16, taper: true}], {z: z0 - 0.5});
  }
  // mouth: a flat scowl, an O when it spits, a smirk at the end
  const mc = add(fc, mul(up, -0.45));
  const mouth: Part[] =
    f >= ZAP - 3 && f < ZAP + 3
      ? [{balls: [{p: mc, r: 0.2}], fill: '#24203f'}]
      : f >= W.trying
        ? [{line: [add(mc, mul(side, -0.4)), add(add(mc, mul(up, -0.1)), mul(side, 0.05)), add(add(mc, mul(side, 0.42)), mul(up, 0.18))], w: 0.11, taper: true}]
        : [{line: [add(mc, add(mul(side, -0.38), mul(up, -0.06))), mc, add(mc, add(mul(side, 0.38), mul(up, -0.06)))], w: 0.1, taper: true}];
  sc.group('cf-mouth', mouth, {z: z0 - 0.4});
};
const smoothStep = (t: number, a: number, b: number) => {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};

// ---------------------------------------------------------------- city world
type Box = {c: V; w: number; d: number; h: number; y0: number};
const boxBalls = (b: Box): Ball[] => {
  const out: Ball[] = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [b.y0, b.y0 + b.h]) out.push({p: [b.c[0] + (x * b.w) / 2, y, b.c[2] + (z * b.d) / 2], r: 0.04});
  return out;
};
const ESB: Box[] = [
  {c: [0, 0, 0], w: 10, d: 7, h: 6, y0: 0},
  {c: [0, 0, 0], w: 7, d: 5, h: 22, y0: 6},
  {c: [0, 0, 0], w: 5, d: 3.6, h: 9, y0: 28},
  {c: [0, 0, 0], w: 3.4, d: 2.6, h: 3.5, y0: 37},
  {c: [0, 0, 0], w: 2, d: 2, h: 2.5, y0: 40.5},
  {c: [0, 0, 0], w: 1, d: 1, h: 2, y0: 43},
];
const CITY: Box[] = Array.from({length: 34}, (_, i) => {
  let x = (random(`bx${i}`) - 0.5) * 90;
  let z = -random(`bz${i}`) * 70 + 15;
  if (Math.hypot(x, z) < 10) x += 14 * Math.sign(x || 1);
  if (z > 12 && Math.abs(x - 9) < 6) z -= 20;
  return {c: [x, 0, z] as V, w: 4 + random(`bw${i}`) * 6, d: 4 + random(`bd${i}`) * 5, h: 6 + random(`bh${i}`) * 24, y0: 0};
});

// lit windows on the two faces of a box that face the camera, as short yellow strokes
const windows = (sc: Scene, b: Box, seed: string, density: number): Part[] => {
  const out: Part[] = [];
  const faces: [V, V][] = [[[0, 0, 1], [1, 0, 0]], [[0, 0, -1], [1, 0, 0]], [[1, 0, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1]]];
  for (const [n, t] of faces) {
    const half = n[0] ? b.w / 2 : b.d / 2;
    const span = n[0] ? b.d : b.w;
    const fc: V = add(b.c, mul(n, half + 0.02));
    if (!sc.facing(add(fc, [0, b.y0 + b.h / 2, 0]), n, 0.05)) continue;
    const cols = Math.max(2, Math.floor(span / 0.9));
    const rows = Math.floor(b.h / 1.25);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (random(`${seed}-${n.join()}-${r}-${c}`) > density) continue;
        const x = -span / 2 + (c + 0.5) * (span / cols);
        const y = b.y0 + 0.6 + r * 1.25;
        const p = add(add(fc, mul(t, x)), [0, y, 0]);
        out.push({line: [p, add(p, [0, 0.55, 0])], w: 0.2, c: K.win});
      }
    }
  }
  return out;
};

const drawCity = (sc: Scene) => {
  ESB.forEach((b, i) => sc.group(`esb${i}`, [{balls: boxBalls(b), fill: i % 2 ? K.esb : K.bldHi}, ...windows(sc, b, `esb${i}`, 0.45)]));
  sc.group('esb-mast', [{balls: [{p: [0, 45, 0], r: 0.22}, {p: [0, 47.6, 0], r: 0.05}], fill: K.esb}]);
  CITY.forEach((b, i) => sc.group(`bld${i}`, [{balls: boxBalls(b), fill: i % 3 ? K.bld : K.bldHi, wMul: 0.8}, ...windows(sc, b, `b${i}`, 0.3)]));
  CLOUDS.forEach((c, i) => sc.group(`ccl${i}`, [{balls: [{p: add(c.p, [0, 50, -20]), r: c.r * 1.6}, {p: add(c.p, [c.r * 1.4, 49, -20]), r: c.r}], fill: K.cloud, ink: null}], {z: 950 + i}));
};

// ---------------------------------------------------------------- smoke puffs
type Emitter = {from: number; to: number; every: number; at: (f: number) => V};
const EMITTERS: Emitter[] = [
  {from: TREE_STRIKE + 2, to: N, every: 5, at: () => [0, 1.3, 0]},
  ...RSTRIKES.map((s) => ({from: s + 2, to: s + 70, every: 5, at: (f: number) => add(rangerJ(f).chest, mul(rangerJ(f).fwd, -0.25))})),
  {from: ZAP + 2, to: N, every: 4, at: (f: number) => add(rangerJ(f).head, [0, 0.3, 0])},
];
const drawSmoke = (sc: Scene, f: number) => {
  EMITTERS.forEach((e, ei) => {
    for (let b = e.from; b <= Math.min(f, e.to); b += e.every) {
      const age = f - b;
      if (age > 36) continue;
      const a2 = Math.floor(age / 2) * 2;
      const p0 = e.at(b);
      if (ei > 0 && p0[1] > 1.4) continue; // no puffs while he flies: they read as rocks
      const p = add(p0, [0.12 * Math.sin(b * 1.7) + 0.004 * a2, 0.035 * a2, 0.1 * Math.cos(b)]);
      const r = (0.045 + 0.004 * a2) * (ei > 0 ? 0.8 : 1);
      sc.group(`sm${ei}-${b}`, [{balls: [{p, r}, {p: add(p, [r * 0.7, r * 0.4, 0]), r: r * 0.75}], fill: mixHex('#a9abc4', K.sky1, a2 / 36), wMul: 0.3}], {boil: a2, zBias: 0.8});
    }
  });
};

// ---------------------------------------------------------------- ground and sky
const horizon = (v: View) => {
  const flat = norm([v.fwd[0], 0, v.fwd[2]], [0, 0, 1]);
  const side: V = [-flat[2], 0, flat[0]];
  const vp = (k: number) => {
    const d = norm(add(flat, mul(side, k)));
    const c: V = [d[0] * v.right[0] + d[2] * v.right[2], d[0] * v.up[0] + d[2] * v.up[2], d[0] * v.fwd[0] + d[2] * v.fwd[2]];
    return c[2] > 0.02 ? v.px(c) : null;
  };
  const a = vp(-0.7);
  const b = vp(0.7);
  // horizon above the frame (looking down): all ground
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

const groundStroke = (v: View, pts: V[], wWorld: number, color: string, key: string | number) => {
  const q = proj2(v, pts);
  if (!q) return null;
  const z = v.cam(pts[0])[2];
  return <path key={key} d={taperRibbon(q, clamp((wWorld * v.f) / z, 1.5, 12))} fill={color} />;
};

const Backdrop: React.FC<{v: View; f: number; city: boolean; far: Group[]; mode: FlashState['mode']; shadows: {c: V; r: number}[]}> = ({v, f, city, far, mode, shadows}) => {
  const hz = horizon(v);
  if (mode === 'flash') return <rect x={-400} y={-400} width={1880} height={2720} fill={K.white} />;
  const x = mode === 'xray';
  const scorch = city ? [] : STRIKES.filter((s) => (s.kind === 'tree' || s.kind === 'ranger') && f >= s.f).map((s) => [s.target[0], 0, s.target[2]] as V);
  return (
    <g>
      <defs>
        <linearGradient id="lt-sky" gradientUnits="userSpaceOnUse" x1="0" y1={hz.hy - 1600} x2="0" y2={hz.hy}>
          <stop offset="0" stopColor={city ? K.city0 : K.sky0} />
          <stop offset="0.65" stopColor={city ? K.city1 : K.sky1} />
          <stop offset="1" stopColor={city ? K.city2 : K.sky2} />
        </linearGradient>
        <linearGradient id="lt-ground" gradientUnits="userSpaceOnUse" x1="0" y1={hz.hy} x2="0" y2={hz.hy + 1200}>
          <stop offset="0" stopColor={city ? '#1a1830' : K.ground0} />
          <stop offset="1" stopColor={city ? '#0d0c1c' : K.ground1} />
        </linearGradient>
      </defs>
      <rect x={-400} y={-400} width={1880} height={2720} fill={x ? K.xbg : 'url(#lt-sky)'} />
      <Groups groups={far} />
      <path d={hz.d} fill={x ? K.xworld : 'url(#lt-ground)'} />
      {!city && !x
        ? TUFTS.map((p, i) => {
            if (v.cam(p)[2] < 0.6) return null;
            return (
              <g key={`t${i}`}>
                {groundStroke(v, [p, add(p, [-0.06, 0.22, 0])], 0.035, K.tuft, 'a')}
                {groundStroke(v, [p, add(p, [0.05, 0.26, 0.02])], 0.035, K.tuft, 'b')}
              </g>
            );
          })
        : null}
      {scorch.map((c, i) => {
        const d = groundCircle(v, c, 0.45 + 0.05 * (i % 3), 16, 1, 0.5, `sc${i}`);
        return d ? <path key={`s${i}`} d={d} fill="#14110f" opacity={0.55} /> : null;
      })}
      {shadows.map((s, i) => {
        const d = groundCircle(v, s.c, s.r, 18);
        return d ? <path key={`h${i}`} d={d} fill="#0b1310" opacity={0.35} /> : null;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- the bolt
const boltPoints = (s: Strike): {main: V[]; branches: V[][]} => {
  const span = s.kind === 'zap' ? 7 : s.kind === 'city' ? 40 : 26;
  const start: V = s.kind === 'zap' ? add(CLOUD, [0.3, -1.2, 2.0]) : add(s.target, [(random(`bs${s.seed}`) - 0.5) * 6, span, (random(`bz${s.seed}`) - 0.5) * 4]);
  let pts: V[] = [start, s.target];
  for (let lv = 0; lv < 5; lv++) {
    const nx: V[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const L = dist(a, b);
      const m = lerp3(a, b, 0.5);
      const j = L * 0.22;
      nx.push(add(m, [(random(`j${s.seed}-${lv}-${i}`) - 0.5) * j, 0, (random(`k${s.seed}-${lv}-${i}`) - 0.5) * j]), b);
    }
    pts = nx;
  }
  const branches: V[][] = [];
  for (const k of [0.3, 0.55]) {
    const i0 = Math.floor(pts.length * k);
    const o = pts[i0];
    const dir: V = [(random(`bd${s.seed}${k}`) - 0.5) * 2, -1.2, (random(`be${s.seed}${k}`) - 0.5) * 2];
    const L = span * 0.18;
    const br: V[] = [o];
    for (let n = 1; n <= 5; n++) br.push(add(add(o, mul(dir, (L * n) / 5)), [(random(`bj${s.seed}${k}${n}`) - 0.5) * L * 0.3, 0, 0]));
    branches.push(br);
  }
  return {main: pts, branches};
};

// project a 3D polyline, clipping the part that is behind the camera
const clipProj = (v: View, pts: V[]): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const c = v.cam(pts[i]);
    if (c[2] > 0.25) {
      if (i > 0 && out.length === 0) {
        const pc = v.cam(pts[i - 1]);
        const t = (0.25 - pc[2]) / (c[2] - pc[2]);
        out.push(v.px(lerp3(pc, c, t)));
      }
      out.push(v.px(c));
    }
  }
  return out;
};

const Bolt: React.FC<{v: View; fs: FlashState}> = ({v, fs}) => {
  if (!fs.bolt) return null;
  const {main, branches} = boltPoints(fs.bolt);
  const thin = fs.k >= 2 ? 0.55 : 1;
  const sc = fs.bolt.kind === 'zap' ? 0.45 : 1;
  const d = (pts: V[]) => {
    const q = clipProj(v, pts);
    return q.length > 1 ? q.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') : '';
  };
  const lines = [d(main), ...branches.map(d)];
  const flash = fs.mode === 'flash';
  return (
    <g>
      {lines.map((l, i) => (
        <g key={i}>
          {!flash ? <path d={l} fill="none" stroke={K.boltGlow} strokeOpacity={0.35} strokeWidth={46 * sc * thin * (i ? 0.5 : 1)} strokeLinejoin="round" strokeLinecap="round" /> : null}
          <path d={l} fill="none" stroke={INK} strokeWidth={(flash ? 14 : 20) * sc * thin * (i ? 0.55 : 1)} strokeLinejoin="round" strokeLinecap="round" />
          {!flash ? <path d={l} fill="none" stroke={K.boltCore} strokeWidth={10 * sc * thin * (i ? 0.55 : 1)} strokeLinejoin="round" strokeLinecap="round" /> : null}
        </g>
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- rain and captions
const Rain: React.FC<{f: number; roll: number}> = ({f, roll}) => {
  const seed = Math.floor(f / 2);
  const a = ((roll + 12) * Math.PI) / 180;
  return (
    <g opacity={0.55}>
      {Array.from({length: 46}, (_, i) => {
        const x = random(`rx${seed}-${i}`) * 1300 - 110;
        const y = random(`ry${seed}-${i}`) * 2100 - 90;
        const l = 50 + random(`rl${i}`) * 90;
        return <path key={i} d={`M${x} ${y}l${(Math.sin(a) * l).toFixed(1)} ${(Math.cos(a) * l).toFixed(1)}`} stroke={K.rain} strokeWidth={3} strokeLinecap="round" />;
      })}
    </g>
  );
};

const KEY_COLOR: Record<string, string> = {'WRONG.': '#ff5b4d', 'SEVEN': '#ffd84a', 'STRIKES': '#ffd84a', 'TWICE.': '#bfe3ff', 'TRYING.': '#bfe3ff'};

// hero word: "25" stands in the city between the towers, seen through the same camera (perspective, parallax, and the
// Empire State Building in front of it), slams in on the spoken word, flashes with every strike
const fontHandle = delayRender('Titan One');
new FontFace('Titan One', `url(${staticFile('fonts/TitanOne-Regular.ttf')})`)
  .load()
  .then((ft) => {
    (document.fonts as unknown as {add: (x: FontFace) => void}).add(ft);
    continueRender(fontHandle);
  })
  .catch(() => continueRender(fontHandle));
const HERO_AT: V = [0.1, 40, -20]; // just behind the tower's right side: the tower clips a bit of the 2
const heroWord = (sc: Scene, f: number, mode: FlashState['mode']) => {
  if (f < HERO_25.from || f >= HERO_25.to) return;
  const v = sc.v;
  const k = f - HERO_25.from;
  const pop = [1.4, 1.14, 0.96, 1][Math.min(k, 3)];
  const S = 11 * pop; // letter height in world units
  const right = norm([v.right[0], 0, v.right[2]]);
  const p0 = v.proj(HERO_AT);
  const p1 = v.proj(add(HERO_AT, right));
  const p2 = v.proj(add(HERO_AT, UP));
  if (p0.z < 1) return;
  const s = S / 100;
  const m = [(p1.x - p0.x) * s, (p1.y - p0.y) * s, (p0.x - p2.x) * s, (p0.y - p2.y) * s, p0.x, p0.y].map((n) => n.toFixed(3)).join(' ');
  const lit = STRIKES.some((st) => st.kind === 'city' && f - st.f >= 0 && f - st.f < 3);
  const fill = mode === 'flash' ? INK : lit ? K.white : '#ffd84a';
  const style = {fontFamily: 'Titan One', fontSize: 100} as const;
  sc.raw('hero-25', p0.z, (
    <g transform={`matrix(${m})`}>
      {mode !== 'flash' ? <text x={7} y={42} textAnchor="middle" style={style} fill="#120f2a" opacity={0.6}>25</text> : null}
      <text x={0} y={36} textAnchor="middle" style={style} fill={fill} stroke={INK} strokeWidth={9} strokeLinejoin="round" paintOrder="stroke">25</text>
    </g>
  ));
};

const Caption: React.FC<{f: number}> = ({f}) => {
  let cur: [number, string] | null = null;
  for (let i = 0; i < WORDS.length; i++) {
    const [s, w] = WORDS[i];
    const next = i + 1 < WORDS.length ? WORDS[i + 1][0] : N;
    if (f >= s && f < Math.min(next, s + 24)) cur = [s, w];
  }
  if (!cur) return null;
  if (f >= HERO_25.from && f < HERO_25.to) return null;
  const k = f - cur[0];
  const sc = [1.18, 1.07, 1][Math.min(k, 2)];
  const style = {fontFamily, fontWeight: 900, fontSize: 70, letterSpacing: 1} as const;
  return (
    <g transform={`translate(540 1500) scale(${sc})`}>
      <text x={5} y={8} textAnchor="middle" style={style} fill={INK} stroke={INK} strokeWidth={12} strokeLinejoin="round">
        {cur[1]}
      </text>
      <text x={0} y={0} textAnchor="middle" style={style} fill={KEY_COLOR[cur[1]] ?? K.white} stroke={INK} strokeWidth={12} strokeLinejoin="round" paintOrder="stroke">
        {cur[1]}
      </text>
    </g>
  );
};

// recolour every group for the 1-frame silhouette flash and the x-ray frames
const recolor = (groups: Group[], mode: FlashState['mode']) => {
  if (mode === 'normal') return groups;
  return groups.map((g) => {
    const ranger = g.key.startsWith('r-');
    const bone = g.key.startsWith('x-');
    const fill = mode === 'flash' ? INK : bone ? K.bone : ranger ? K.xbody : K.xworld;
    const ink = mode === 'flash' ? INK : bone ? INK : ranger ? '#bfe3ff' : '#050a18';
    return {
      ...g,
      shapes: g.shapes.map((s) => ({...s, fill: bone && s.fill === INK ? INK : fill, ink})),
      lines: g.lines.map((l) => ({...l, c: mode === 'flash' ? INK : bone ? INK : ranger ? '#bfe3ff' : l.c})),
    };
  });
};

// ---------------------------------------------------------------- sound
const SFX: [number, string, number, number][] = [
  [TREE_STRIKE, 'rs_crack', 1.05, 0.9], [TREE_STRIKE, 'rs_thunder', 0.28, 0.9],
  [W.so + 2, 'whoosh-epic-fast', 0.21, 0.4], [118, 'rs_kick', 0.06, 0.45],
  [W.rightQ, 'pop-smooth', 0.01, 0.55],
  [W.the2, 'whoosh-deep-short', 0.16, 0.5],
  [W.one, 'pop-smooth', 0.01, 0.55],
  [ZAP, 'zap_short', 1.01, 0.8], [ZAP + 2, 'sizzle', 0.28, 0.6],
];

export const Lightning: React.FC = () => {
  const f = useCurrentFrame();
  const sh = shotAt(f);
  const city = sh.id === 'E';
  // exposure: character poses on twos in calm moments, ones in action; camera on ones
  const calm = (f >= 140 && f < 190) || (f >= 430 && f < 482) || (f >= 566 && f < 636);
  const fa = calm ? Math.floor(f / 2) * 2 : f;
  const cam = camAt(f);
  const v = makeView(cam);
  const fs = flashAt(f);
  const sc = new Scene(v, Math.floor(f / 3));
  const shadows: {c: V; r: number}[] = [];
  if (city) {
    drawCity(sc);
    heroWord(sc, f, fs.mode);
  }
  else {
    drawHill(sc, f);
    if (sh.id === 'H') drawCloudFace(sc, f);
    const visible = f >= W.so && sh.id !== 'A';
    if (visible) {
      const j = rangerJ(fa);
      const fast = RSTRIKES.some((s) => f >= s && f < s + 30) || (f >= W.so && f < 124);
      if (fs.mode === 'xray') drawSkeleton(sc, j);
      drawRanger(sc, j, fast ? rangerJ(fa - 0.5) : null, rangerFace(fa), fa);
      const c = lerp3(j.pelvis, j.chest, 0.5);
      shadows.push({c: [c[0], 0, c[2]], r: 0.42 * clamp(1.2 - c[1] / 4, 0.3, 1)});
    }
    // looking straight down, rising smoke comes at the lens and hides him: no smoke in the overhead shots
    const overhead = sh.id === 'C' || (f >= RSTRIKES[5] && f < RSTRIKES[6]);
    if (!overhead) drawSmoke(sc, f);
  }
  const groups = recolor(sc.groups, fs.mode);
  const far = groups.filter((g) => g.z >= 900);
  const near = groups.filter((g) => g.z < 900);
  return (
    <AbsoluteFill style={{background: K.sky0}}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <g transform={`translate(${cam.shake[0].toFixed(1)} ${cam.shake[1].toFixed(1)})`}>
          <Backdrop v={v} f={f} city={city} far={far} mode={fs.mode} shadows={shadows} />
          <Groups groups={near} />
          <Bolt v={v} fs={fs} />
        </g>
        {fs.mode === 'normal' ? <Rain f={f} roll={cam.roll} /> : null}
        {fs.tint > 0 ? <rect width={1080} height={1920} fill="#eef6ff" opacity={fs.tint} /> : null}
        <Caption f={f} />
      </svg>
      <Audio src={staticFile('videos/01_lightning/vo.wav')} />
      {[0, 330, 660].map((s) => (
        <Sequence key={`rain${s}`} from={s} durationInFrames={330}>
          <Audio src={staticFile('videos/01_lightning/sfx/rs_amb_rain.wav')} volume={0.28} />
        </Sequence>
      ))}
      {SFX.map(([fr, id, sync, vol], i) => (
        <Sequence key={i} from={Math.max(0, Math.round(fr - sync * 30))}>
          <Audio src={staticFile(`videos/01_lightning/sfx/${id}.wav`)} volume={vol} />
        </Sequence>
      ))}
      {RSTRIKES.map((s, i) => (
        <React.Fragment key={`rs${i}`}>
          <Sequence from={Math.max(0, s - 9)}>
            <Audio src={staticFile('videos/01_lightning/sfx/rs_zap.wav')} volume={0.75} />
          </Sequence>
          <Sequence from={Math.max(0, s - 8)}>
            <Audio src={staticFile(`videos/01_lightning/sfx/${i % 2 ? 'thunder_krak' : 'rs_thunder'}.wav`)} volume={i < 3 ? 0.8 : 0.55} />
          </Sequence>
          <Sequence from={s + 3}>
            <Audio src={staticFile('videos/01_lightning/sfx/sizzle.wav')} volume={0.4} />
          </Sequence>
        </React.Fragment>
      ))}
      {STRIKES.filter((s) => s.kind === 'city').map((s, i) => (
        <Sequence key={`cs${i}`} from={s.f - 8}>
          <Audio src={staticFile(`videos/01_lightning/sfx/${i % 2 ? 'thunder_krak' : 'rs_thunder'}.wav`)} volume={0.45} />
        </Sequence>
      ))}
      {landings.map((l, i) => (
        <Sequence key={`ld${i}`} from={l.f - 1}>
          <Audio src={staticFile('videos/01_lightning/sfx/soft_thud.wav')} volume={0.9} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

void smoothClosed;
void hitsBy;
void P0;
