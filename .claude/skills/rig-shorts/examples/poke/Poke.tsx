// "Don't poke the bear": the skeleton-first test. No AI images, no traced frames: every shape is a hull of 3D balls
// projected by the camera and drawn as flat brush ink. Choreography lives in anim.ts.
// Look (v2): refs-style faces (big touching white eyes, dot pupils), thick-thin ink, tapered detail strokes, claws,
// mitten hands, speed lines on fast moves, a flatter world with a sun glow and hand-drawn ground marks.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, random, staticFile, useCurrentFrame} from 'remotion';
import {Ball, J, UP, V, View, add, clamp, cross, dist, lerp3, makeView, mul, norm, sub} from '../rig/core';
import {Group, Groups, INK, Part, Scene, groundCircle, proj2, taperRibbon} from '../rig/Draw';
import {DTHROW, N, T, bearFace, bearJ, camAt, dirA, hatAt, impacts, kidFace, kidJ, pol, stickAt} from './anim';

export const POKE_FRAMES = N;

const K = {
  sky0: '#5fbcec', sky1: '#c4e9f4', sun: '#fff3c4', grassFar: '#bcd98a', grassNear: '#8dbd57', tuft: '#5d9a3f',
  dirt: '#e2cb92', dirtMark: '#b89c5f', pebble: '#b8b1a2',
  pine: '#3b8a5a', pine2: '#2f7350', trunk: '#7a5236', hill: '#9cc9b4', haze: '#cfe9e4',
  bear: '#8d5b3b', bearDark: '#6b4128', muzzle: '#e3c194', nose: '#2b1c15', claw: '#f6eedb',
  skin: '#f7bba3', skinDark: '#e3967c', shirt: '#ee6a2c', shorts: '#2f4774', hat: '#4f9a3e', hair: '#5a3620', boot: '#5b3c26',
  stick: '#bf8f50', tent: '#f2ab2f', pack: '#3f72b5', white: '#fffdf6', dust: '#f1e8cc', mouth: '#5a1a14', tongue: '#e8737a',
};

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixHex = (a: string, b: string, t: number) => {
  const x = hex(a);
  const y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
};

// balls for a joint: when it moved far since the half-frame before, add the earlier ball so the hull becomes a smear
const ballsOf = (j: J, jp: J | null, cap: number) => (get: (q: J) => V, r: number): Ball[] => {
  const a = get(j);
  if (!jp) return [{p: a, r}];
  const b = get(jp);
  const d = dist(a, b);
  if (d < 0.6 * r + 0.05) return [{p: a, r}];
  // the trail is capped so a smear stays a stretched limb and never becomes a slab
  return [{p: a, r}, {p: lerp3(a, b, Math.min(1.5, (cap * r) / d)), r: r * 0.75}];
};

const sideOf = (dir: V, up: V): V => norm(cross(dir, up), norm(cross(dir, [1, 0, 0])));

// three claws fanning out of a paw along dir
const claws = (tip: V, dir: V, side: V, len: number, r: number, spread: number): Part[] =>
  [-1, 0, 1].map((k) => {
    const b = add(tip, mul(side, k * spread));
    return {balls: [{p: b, r}, {p: add(add(b, mul(dir, len)), mul(side, k * spread * 0.4)), r: r * 0.35}], fill: K.claw, wMul: 0.6};
  });

// ---------------------------------------------------------------- the bear
const drawBear = (sc: Scene, j: J, jp: J | null, face: {anger: number; lid: number; belly: number}) => {
  const b = ballsOf(j, jp, 1.6);
  for (const s of ['L', 'R'] as const) {
    const hip = (q: J) => q[`hip${s}`];
    const kn = (q: J) => q[`kn${s}`];
    const an = (q: J) => q[`an${s}`];
    const toe = j.toe;
    const tside = sideOf(toe, UP);
    const foot = add(an(j), add(mul(toe, 0.32), [0, -0.09, 0]));
    sc.group(`bear-leg${s}`, [
      {balls: [...b(hip, 0.37), ...b(kn, 0.29)], fill: K.bear},
      {balls: [...b(kn, 0.29), ...b(an, 0.25)], fill: K.bear},
      {balls: [...b((q) => add(an(q), [0, -0.03, 0]), 0.24), ...b((q) => add(add(an(q), mul(q.toe, 0.3)), [0, -0.08, 0]), 0.21)], fill: K.bear},
      ...(sc.facing(foot, toe, -0.2) ? claws(add(foot, mul(toe, 0.16)), toe, tside, 0.12, 0.045, 0.1) : []),
    ], {merged: true});
    const sh = (q: J) => q[`sh${s}`];
    const el = (q: J) => q[`el${s}`];
    const ha = (q: J) => q[`ha${s}`];
    const dir = norm(sub(j[`ha${s}`], j[`el${s}`]));
    const cside = sideOf(dir, j.u);
    sc.group(`bear-arm${s}`, [
      {balls: [...b(sh, 0.32), ...b(el, 0.25)], fill: K.bear},
      {balls: [...b(el, 0.25), ...b(ha, 0.21)], fill: K.bear},
      {balls: [...b(ha, 0.27), ...b((q) => add(ha(q), mul(dir, 0.1)), 0.24)], fill: K.bear},
      ...claws(add(j[`ha${s}`], mul(dir, 0.3)), dir, cside, 0.14, 0.05, 0.11),
    ], {merged: true});
  }
  // torso: belly, chest and a hunched back; a pale belly patch on the front
  const bellyR = 0.8 * (1 + 0.07 * face.belly);
  const bc = add(j.pelvis, mul(j.u, 0.4));
  const torso: Part[] = [{
    balls: [
      ...b((q) => add(q.pelvis, mul(q.u, 0.4)), bellyR),
      ...b((q) => sub(q.chest, mul(q.u, 0.12)), 0.66),
      ...b((q) => sub(add(q.chest, mul(q.u, 0.06)), mul(q.fwd, 0.2)), 0.6),
    ],
    fill: K.bear,
  }];
  if (sc.facing(bc, j.fwd, 0.15)) torso.push({balls: [{p: add(bc, mul(j.fwd, 0.43)), r: bellyR * 0.47}, {p: add(add(bc, mul(j.fwd, 0.38)), mul(j.u, 0.3)), r: bellyR * 0.4}], fill: K.muzzle, ink: null});
  sc.group('bear-torso', torso);
  sc.group('bear-tail', [{balls: b((q) => add(sub(q.pelvis, mul(q.fwd, 0.74)), mul(q.u, 0.1)), 0.17), fill: K.bear}]);
  // head: skull + jowls, so it reads wide and heavy, not a ball
  const {head: h, hf, hu, hs} = j;
  const at = (f: number, u: number, s: number): V => add(h, add(add(mul(hf, f), mul(hu, u)), mul(hs, s)));
  sc.group('bear-head', [{balls: [...b((q) => q.head, 0.5), {p: at(0.06, -0.16, 0.3), r: 0.36}, {p: at(0.06, -0.16, -0.3), r: 0.36}], fill: K.bear}]);
  for (const sg of [-1, 1]) {
    sc.group(`bear-ear${sg}`, [
      {balls: [{p: at(-0.06, 0.44, 0.36 * sg), r: 0.17}], fill: K.bear},
      ...(sc.facing(at(-0.06, 0.44, 0.36 * sg), hf, 0) ? [{balls: [{p: at(0.04, 0.43, 0.36 * sg), r: 0.09}], fill: K.bearDark, ink: null} as Part] : []),
    ], {zBias: 0.3}); // ears sit at the back of the skull: never in front of the face
    // big white eyes high on the face, touching, bulging past the outline (the refs' face)
    const ed = norm(add(add(mul(hf, 0.82), mul(hu, 0.42)), mul(hs, 0.3 * sg)));
    const ec = add(h, mul(ed, 0.47));
    const ez = sc.v.cam(ec)[2];
    if (!sc.facing(ec, ed, -0.15)) continue;
    sc.group(`bear-eye${sg}`, [{balls: [{p: ec, r: 0.165}], fill: K.white}], {z: ez});
    sc.group(`bear-pupil${sg}`, [{balls: [{p: add(add(ec, mul(hf, 0.14)), mul(hu, -0.03)), r: 0.042}], fill: INK, ink: null}], {z: ez - 0.04});
    // the lid comes down from above: bored = half-closed
    sc.group(`bear-lid${sg}`, [{balls: [{p: add(ec, add(mul(hu, 0.36 * (1 - face.lid) + 0.02), mul(ed, 0.03))), r: 0.18}], fill: K.bear, wMul: 0.7}], {z: ez - 0.08});
    const bo = add(add(ec, mul(hu, 0.22)), mul(hs, 0.17 * sg));
    const bi = add(add(ec, mul(hu, 0.22 - 0.2 * face.anger)), mul(hs, -0.12 * sg));
    const out = (p: V) => add(h, mul(norm(sub(p, h)), 0.66));
    sc.group(`bear-brow${sg}`, [{line: [out(bo), out(lerp3(bo, bi, 0.5)), out(bi)], w: 0.1, taper: true}], {z: ez - 0.12});
  }
  const mz = at(0.4, -0.18, 0);
  sc.group('bear-muzzle', [{balls: [{p: mz, r: 0.27}, {p: at(0.36, -0.28, 0), r: 0.22}], fill: K.muzzle}]);
  const nz = sc.v.cam(at(0.7, -0.06, 0))[2];
  sc.group('bear-nose', [{balls: [{p: at(0.66, -0.04, 0.06), r: 0.08}, {p: at(0.66, -0.04, -0.06), r: 0.08}, {p: at(0.66, -0.13, 0), r: 0.05}], fill: K.nose, wMul: 0.5}], {z: nz - 0.03});
  sc.group('bear-shine', [{balls: [{p: at(0.73, 0.0, -0.04), r: 0.022}], fill: K.white, ink: null}], {z: nz - 0.06});
  const onM = (p: V) => add(mz, mul(norm(sub(p, mz)), 0.29));
  const frown = 0.05 * face.anger;
  sc.group('bear-mouth', [{line: [onM(at(0.56, -0.38 - frown, -0.15)), onM(at(0.64, -0.3, 0)), onM(at(0.56, -0.38 - frown, 0.15))], w: 0.045, taper: true}], {z: sc.v.cam(at(0.69, -0.2, 0))[2] - 0.05});
};

// squash (sy < 1) or stretch (sy > 1) a whole pose about a ground point, keeping volume roughly constant
const DIRS = new Set(['u', 'fwd', 'side', 'hf', 'hu', 'hs', 'toe']);
const squashJ = (j: J, sy: number): J => {
  if (Math.abs(sy - 1) < 1e-3) return j;
  const c: V = [j.pelvis[0], 0, j.pelvis[2]];
  const sxz = 1 / Math.sqrt(sy);
  const o: Record<string, V> = {};
  for (const [k, p] of Object.entries(j)) {
    o[k] = DIRS.has(k) ? p : [c[0] + (p[0] - c[0]) * sxz, p[1] * sy, c[2] + (p[2] - c[2]) * sxz];
  }
  return o as unknown as J;
};
const bearSquash = (f: number) => {
  // stretch up while reaching back, squash on every slam and on the hop landings
  let sy = 1;
  if (f >= T.ant && f < T.reach) sy = 1 + 0.07 * Math.sin((Math.PI * (f - T.ant)) / (T.reach - T.ant));
  for (const im of impacts) {
    const k = f - im.f;
    if (k >= 0 && k < 6) sy = Math.min(sy, [0.84, 0.88, 0.95, 1.04, 1.02, 1][k]);
  }
  if (f >= T.reach && f < T.grab) sy = 0.93;
  return sy;
};

// ---------------------------------------------------------------- the camper
const hatParts = (p: V, up: V, fwdHint: V): Part[] => {
  const a = norm(sub(fwdHint, mul(up, fwdHint[0] * up[0] + fwdHint[1] * up[1] + fwdHint[2] * up[2])), [1, 0, 0]);
  const c = cross(up, a);
  const base = add(p, mul(up, 0.14));
  const brim: Ball[] = [];
  for (let i = 0; i < 10; i++) {
    const t = (i / 10) * Math.PI * 2;
    // the brim dips at the front and back, like a soft bucket hat
    brim.push({p: add(add(base, add(mul(a, 0.3 * Math.cos(t)), mul(c, 0.3 * Math.sin(t)))), mul(up, -0.03 * Math.abs(Math.cos(t)))), r: 0.025});
  }
  return [
    {balls: brim, fill: K.hat},
    {balls: [{p: add(p, mul(up, 0.2)), r: 0.17}, {p: add(add(p, mul(up, 0.33)), mul(a, -0.02)), r: 0.13}], fill: K.hat},
  ];
};

const drawKid = (sc: Scene, j: J, jp: J | null, face: {scared: boolean}, hatOn: boolean) => {
  const b = ballsOf(j, jp, 2.2);
  for (const s of ['L', 'R'] as const) {
    const hip = (q: J) => q[`hip${s}`];
    const kn = (q: J) => q[`kn${s}`];
    const an = (q: J) => q[`an${s}`];
    sc.group(`kid-leg${s}`, [
      {balls: [...b(hip, 0.068), ...b(kn, 0.056)], fill: K.skin},
      {balls: [...b(kn, 0.056), ...b(an, 0.05)], fill: K.skin},
      {balls: [...b((q) => add(an(q), [0, -0.01, 0]), 0.072), ...b((q) => add(add(an(q), mul(q.toe, 0.13)), [0, -0.025, 0]), 0.07)], fill: K.boot},
    ], {merged: true});
    const sh = (q: J) => q[`sh${s}`];
    const el = (q: J) => q[`el${s}`];
    const ha = (q: J) => q[`ha${s}`];
    const dir = norm(sub(j[`ha${s}`], j[`el${s}`]));
    const tside = sideOf(dir, j.u);
    const thumbSide = s === 'L' ? -1 : 1;
    sc.group(`kid-arm${s}`, [
      {balls: [...b(sh, 0.05), ...b(el, 0.045)], fill: K.skin},
      {balls: [...b(el, 0.045), ...b(ha, 0.04)], fill: K.skin},
      {balls: [...b((q) => add(ha(q), mul(dir, 0.03)), 0.064)], fill: K.skin},
      {balls: [{p: add(add(j[`ha${s}`], mul(tside, 0.055 * thumbSide)), mul(dir, -0.005)), r: 0.028}], fill: K.skin},
      {balls: [...b(sh, 0.072), ...b((q) => lerp3(sh(q), el(q), 0.55), 0.064)], fill: K.shirt},
    ], {merged: true});
  }
  sc.group('kid-torso', [
    {balls: [...b((q) => add(q.pelvis, mul(q.u, 0.07)), 0.15), ...b((q) => sub(q.chest, mul(q.u, 0.05)), 0.17)], fill: K.shirt},
    {balls: [...b((q) => q.hipL, 0.1), ...b((q) => q.hipR, 0.1), ...b((q) => q.pelvis, 0.14)], fill: K.shorts},
  ]);
  const {head: h, hf, hu, hs} = j;
  const hz = sc.v.cam(h)[2];
  sc.group('kid-head', [
    {balls: [...b((q) => q.head, 0.21), {p: add(h, add(mul(hu, -0.07), mul(hf, 0.03))), r: 0.19}], fill: K.skin},
    {balls: [{p: add(h, mul(hs, 0.2)), r: 0.055}], fill: K.skin},
    {balls: [{p: add(h, mul(hs, -0.2)), r: 0.055}], fill: K.skin},
  ]);
  // hair: a cap at the back, plus a few spiky tufts when the hat is gone
  const hair: Part[] = [{balls: [{p: add(h, add(mul(hu, 0.07), mul(hf, -0.08))), r: 0.2}], fill: K.hair}];
  if (!hatOn) {
    for (const k of [-1, 0, 1]) {
      const r0 = add(h, add(mul(hu, 0.2), add(mul(hf, -0.03), mul(hs, 0.07 * k))));
      hair.push({line: [r0, add(r0, add(mul(hu, 0.12), add(mul(hf, -0.05), mul(hs, 0.05 * k))))], w: 0.05, taper: true});
    }
  }
  sc.group('kid-hair', hair, {z: sc.facing(h, hf, -0.2) ? hz + 0.05 : hz - 0.05});
  const eyeR = face.scared ? 0.09 : 0.072;
  for (const sg of [-1, 1]) {
    const ed = norm(add(add(mul(hf, 0.8), mul(hu, 0.4)), mul(hs, 0.33 * sg)));
    const ec = add(h, mul(ed, 0.2));
    const ez = sc.v.cam(ec)[2];
    if (!sc.facing(ec, ed, -0.15)) continue;
    sc.group(`kid-eye${sg}`, [{balls: [{p: ec, r: eyeR}], fill: K.white}], {z: ez});
    sc.group(`kid-pupil${sg}`, [{balls: [{p: add(ec, mul(hf, eyeR * 0.85)), r: face.scared ? 0.014 : 0.02}], fill: INK, ink: null}], {z: ez - 0.02});
  }
  const np = add(h, add(mul(hf, 0.21), mul(hu, -0.03)));
  sc.group('kid-nose', [{balls: [{p: np, r: 0.035}], fill: K.skinDark, wMul: 0.6}], {z: sc.v.cam(np)[2] - 0.01});
  const mp = add(h, mul(norm(add(mul(hf, 0.86), mul(hu, -0.5))), 0.2));
  const mz = sc.v.cam(mp)[2] - 0.02;
  if (face.scared) {
    sc.group('kid-mouth', [{balls: [{p: mp, r: 0.055}, {p: add(mp, mul(hu, -0.03)), r: 0.05}], fill: K.mouth, wMul: 0.7}], {z: mz});
    sc.group('kid-tongue', [{balls: [{p: add(add(mp, mul(hu, -0.045)), mul(hf, 0.03)), r: 0.026}], fill: K.tongue, ink: null}], {z: mz - 0.01});
  } else {
    sc.group('kid-mouth', [{line: [add(mp, mul(hs, -0.05)), add(add(mp, mul(hu, -0.015)), mul(hf, 0.01)), add(add(mp, mul(hs, 0.05)), mul(hu, 0.012))], w: 0.022, taper: true}], {z: mz});
  }
  if (hatOn) sc.group('kid-hat', hatParts(h, hu, hf));
};

// speed lines behind a fast-moving point: tapered strokes along its path over the last frame and a half
const trail = (sc: Scene, key: string, path: V[], w: number, minPx: number, sideways: V) => {
  const q = proj2(sc.v, path);
  if (!q) return;
  const px = Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]);
  if (px < minPx) return;
  const parts: Part[] = [-1, 0, 1].map((k) => ({line: path.map((p, i) => add(p, mul(sideways, k * w * 2.2 * (1 + i * 0.3)))), w: w * (k ? 0.6 : 1), taper: true}));
  sc.group(key, parts, {zBias: 0.4});
};

// ---------------------------------------------------------------- the world (fixed in 3D, so the camera gives real parallax)
type Tree = {p: V; h: number; c: string};
const TREES: Tree[] = (() => {
  const out: Tree[] = [];
  for (let i = 0; i < 30; i++) {
    const a = 96 + i * 5.7 + random(`ta${i}`) * 5;
    const r = 10.5 + random(`tr${i}`) * 13;
    out.push({p: pol(a, r, 0), h: 3.6 + random(`th${i}`) * 2.6, c: i % 3 ? K.pine : K.pine2});
  }
  for (const [a, r, h] of [[-78, 8.5, 4.6], [-98, 12, 5.2], [78, 9.5, 4.2], [-58, 13, 4.8]]) out.push({p: pol(a, r, 0), h, c: K.pine});
  return out;
})();
const TUFTS = Array.from({length: 70}, (_, i) => pol(random(`ua${i}`) * 360, 3 + random(`ur${i}`) * 9, 0));
const MARKS = Array.from({length: 26}, (_, i) => ({p: pol(random(`ma${i}`) * 360, 0.5 + random(`mr${i}`) * 2.0, 0), a: random(`mo${i}`) * 360, l: 0.12 + random(`ml${i}`) * 0.16}));
const PEBBLES = Array.from({length: 9}, (_, i) => ({p: pol(random(`ba${i}`) * 360, 1.4 + random(`br${i}`) * 1.4, 0.03), r: 0.035 + random(`bs${i}`) * 0.04}));
const SUN = mul(norm(add(dirA(-122), [0, 0.95, 0])), 300);

const drawWorld = (sc: Scene) => {
  const v = sc.v;
  TREES.forEach((t, i) => {
    const z = v.cam(t.p)[2];
    if (z < 1) return;
    const haze = clamp((z - 12) / 34) * 0.55;
    const up = (y: number): V => add(t.p, [0, y * t.h, 0]);
    sc.group(`tree${i}`, [
      {balls: [{p: up(0.03), r: 0.05 * t.h}, {p: up(0.3), r: 0.04 * t.h}], fill: mixHex(K.trunk, K.haze, haze), wMul: 0.6},
      ...[0, 1, 2].map((k) => ({
        balls: [{p: up(0.3 + 0.2 * k), r: (0.25 - 0.055 * k) * t.h}, {p: up(0.66 + 0.17 * k), r: 0.012 * t.h}],
        fill: mixHex(t.c, K.haze, haze),
        wMul: 0.6,
      })),
    ], {z: z + 0.5});
  });
  // tent
  const tp = pol(158, 8.2, 0);
  const e = dirA(60);
  const n = dirA(150);
  const tb: Ball[] = [];
  for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) tb.push({p: add(tp, add(mul(e, a * 1.2), add(mul(n, c * 1.1), [0, 0.06, 0]))), r: 0.06});
  tb.push({p: add(tp, add(mul(e, 1.1), [0, 1.7, 0])), r: 0.06}, {p: add(tp, add(mul(e, -1.1), [0, 1.7, 0])), r: 0.06});
  sc.group('tent', [
    {balls: tb, fill: K.tent},
    {line: [add(tp, add(mul(e, 1.1), [0, 1.66, 0])), add(tp, add(mul(e, -1.1), [0, 1.66, 0]))], w: 0.05, taper: true},
    {line: [add(tp, add(mul(n, 1.12), [0, 0.08, 0])), add(tp, [0, 1.6, 0]), add(tp, add(mul(n, -1.12), [0, 0.08, 0]))], w: 0.04, taper: true},
  ]);
  // log and backpack
  const lp = pol(-30, 5.6, 0.24);
  sc.group('log', [
    {balls: [{p: add(lp, mul(dirA(10), 0.8)), r: 0.24}, {p: add(lp, mul(dirA(10), -0.8)), r: 0.24}], fill: K.trunk},
    {line: [add(add(lp, mul(dirA(10), 0.5)), [0, 0.1, 0]), add(add(lp, mul(dirA(10), -0.2)), [0, 0.12, 0])], w: 0.03, taper: true},
  ]);
  const bp = pol(112, 3.4, 0.17);
  sc.group('pack', [{balls: [{p: bp, r: 0.17}, {p: add(bp, [0, 0.16, 0]), r: 0.13}], fill: K.pack}]);
  PEBBLES.forEach((p, i) => sc.group(`peb${i}`, [{balls: [{p: p.p, r: p.r}, {p: add(p.p, mul(dirA(i * 40), p.r * 0.6)), r: p.r * 0.8}], fill: K.pebble, wMul: 0.6}]));
  // far hills and clouds: flat, no ink (the refs keep the far plane quiet)
  [[150, 95, 44], [198, 110, 52], [246, 90, 40]].forEach(([a, r, s], i) => sc.group(`hill${i}`, [{balls: [{p: pol(a, r, -s * 0.62), r: s}], fill: K.hill, ink: null}], {z: 900 + i}));
  [[185, 70, 27, 4], [232, 80, 31, 5], [128, 75, 24, 4]].forEach(([a, r, y, s], i) =>
    sc.group(`cloud${i}`, [{balls: [{p: pol(a, r, y), r: s}, {p: pol(a + 5, r, y - 1), r: s * 0.7}, {p: pol(a - 5.5, r, y - 1.2), r: s * 0.75}], fill: K.white, ink: null}], {z: 950 + i}),
  );
};

// a brush mark lying on the ground
const groundStroke = (v: View, pts: V[], wWorld: number, color: string, key: string | number) => {
  const q = proj2(v, pts);
  if (!q) return null;
  const z = v.cam(pts[0])[2];
  return <path key={key} d={taperRibbon(q, clamp((wWorld * v.f) / z, 1.5, 12))} fill={color} />;
};

// sky, sun, ground, clearing, marks, cracks, shadows: flat things under everything else
const Ground: React.FC<{v: View; f: number; far: Group[]; shadows: {c: V; r: number; o: number}[]}> = ({v, f, far, shadows}) => {
  // horizon from two points at infinity on the ground plane
  const flat = norm([v.fwd[0], 0, v.fwd[2]], [0, 0, 1]);
  const side: V = [-flat[2], 0, flat[0]];
  const vp = (k: number) => {
    const d = norm(add(flat, mul(side, k)));
    const c: V = [d[0] * v.right[0] + d[2] * v.right[2], d[0] * v.up[0] + d[2] * v.up[2], d[0] * v.fwd[0] + d[2] * v.fwd[2]];
    return c[2] > 0.02 ? v.px(c) : null;
  };
  const a = vp(-0.7);
  const b = vp(0.7);
  let groundD = 'M-400 -400H1480V2320H-400Z';
  let hy = -400;
  if (a && b) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const ux = dx / l;
    const uy = dy / l;
    const p0 = [a[0] - ux * 4000, a[1] - uy * 4000];
    const p1 = [a[0] + ux * 4000, a[1] + uy * 4000];
    groundD = `M${p0[0]} ${p0[1]}L${p1[0]} ${p1[1]}L${p1[0] - uy * 6000} ${p1[1] + ux * 6000}L${p0[0] - uy * 6000} ${p0[1] + ux * 6000}Z`;
    hy = (a[1] + b[1]) / 2;
  }
  const sun = v.proj(SUN);
  const dirt = groundCircle(v, [0, 0, 0], 2.75, 30, 1, 0.16, 'dirt');
  return (
    <g>
      <defs>
        <linearGradient id="pk-sky" gradientUnits="userSpaceOnUse" x1="0" y1={hy - 1500} x2="0" y2={hy}>
          <stop offset="0" stopColor={K.sky0} />
          <stop offset="1" stopColor={K.sky1} />
        </linearGradient>
        <linearGradient id="pk-grass" gradientUnits="userSpaceOnUse" x1="0" y1={hy} x2="0" y2={hy + 1300}>
          <stop offset="0" stopColor={K.grassFar} />
          <stop offset="1" stopColor={K.grassNear} />
        </linearGradient>
        <radialGradient id="pk-sun">
          <stop offset="0.28" stopColor={K.sun} stopOpacity={1} />
          <stop offset="0.36" stopColor={K.sun} stopOpacity={0.55} />
          <stop offset="1" stopColor={K.sun} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={-400} y={-400} width={1880} height={2720} fill="url(#pk-sky)" />
      {sun.z > 0 ? <circle cx={sun.x} cy={sun.y} r={260} fill="url(#pk-sun)" /> : null}
      <Groups groups={far} />
      <path d={groundD} fill="url(#pk-grass)" />
      {dirt ? <path d={dirt} fill={K.dirt} /> : null}
      {MARKS.map((m, i) => groundStroke(v, [m.p, add(m.p, mul(dirA(m.a), m.l))], 0.035, K.dirtMark, `m${i}`))}
      {TUFTS.map((p, i) => {
        const z = v.cam(p)[2];
        if (z < 0.6) return null;
        return (
          <g key={`t${i}`}>
            {groundStroke(v, [p, add(p, [-0.06, 0.2, 0])], 0.04, K.tuft, 'a')}
            {groundStroke(v, [p, add(p, [0.05, 0.24, 0.02])], 0.04, K.tuft, 'b')}
          </g>
        );
      })}
      {impacts.map((im, i) => {
        if (f < im.f) return null;
        const crater = groundCircle(v, im.pos, 0.62, 18, 0.85, 0.3, `cr${i}`);
        return (
          <g key={i}>
            {crater ? <path d={crater} fill="#9a8148" opacity={0.45} /> : null}
            {Array.from({length: 7}, (_, k) => {
              const a0 = k * 51 + random(`cr${i}-${k}`) * 30;
              const l = 0.3 + random(`cl${i}-${k}`) * 0.45;
              const g = (al: number, r: number): V => add(im.pos, add(mul(dirA(al), r), [0, 0.01, 0]));
              return groundStroke(v, [g(a0, 0.5), g(a0 + 9, 0.5 + l * 0.4), g(a0 - 5, 0.5 + l * 0.7), g(a0 + 6, 0.5 + l)], 0.06, '#5b4a2a', k);
            })}
          </g>
        );
      })}
      {shadows.map((s, i) => {
        const d = groundCircle(v, s.c, s.r, 20);
        return d ? <path key={i} d={d} fill="#3c4a1e" opacity={s.o} /> : null;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- effects
const drawDust = (sc: Scene, f: number) => {
  impacts.forEach((im, i) => {
    const k = f - im.f;
    if (k < 0 || k >= 16) return;
    const k2 = Math.floor(k / 2) * 2;
    for (let n = 0; n < 5 && k >= 2; n++) {
      const a = n * 72 + random(`da${i}-${n}`) * 40;
      const d = dirA(a);
      const r = (0.14 + random(`dr${i}-${n}`) * 0.1) * Math.sin((Math.PI * (k2 + 3)) / 20);
      const p = add(im.pos, add(mul(d, 0.75 + 0.1 * k2), [0, 0.12 + 0.03 * k2, 0]));
      sc.group(`dust${i}-${n}`, [{balls: [{p, r}, {p: add(p, [0.6 * r, 0.5 * r, 0]), r: r * 0.7}], fill: K.dust, wMul: 0.7}], {boil: k2});
    }
    // pebbles
    for (let n = 0; n < 6; n++) {
      const s = k / 30;
      const d = dirA(n * 60 + random(`pa${i}-${n}`) * 50);
      const vy = 4 + random(`pv${i}-${n}`) * 3;
      const y = 0.05 + vy * s - 8 * s * s * 2;
      if (y < 0.04) continue;
      sc.group(`fly${i}-${n}`, [{balls: [{p: add(im.pos, add(mul(d, 0.3 + 3.2 * s), [0, y, 0])), r: 0.045}], fill: K.pebble, wMul: 0.7}]);
    }
  });
};

const star = (cx: number, cy: number, r1: number, r2: number, n: number, rot: number) => {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const r = (i % 2 ? r2 : r1) * (i % 4 === 0 ? 1.15 : 1);
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
  }
  return d + 'Z';
};

const Overlay: React.FC<{v: View; f: number}> = ({v, f}) => {
  const out: React.ReactNode[] = [];
  // impact bursts (2 frames each)
  impacts.forEach((im, i) => {
    const k = f - im.f;
    if (k < 0 || k > 1) return;
    const s = v.proj([im.pos[0], 0.15, im.pos[2]]);
    const u = v.f / s.z;
    out.push(<path key={`b${i}`} d={star(s.x, s.y, u * (0.75 + 0.2 * k), u * (0.36 + 0.1 * k), 9, i + k * 0.3)} fill={K.white} stroke={INK} strokeWidth={9} strokeLinejoin="round" />);
  });
  // the camper notices: three brush ticks over his head
  if (f >= 24 && f < T.grab) {
    const h = kidJ(Math.floor(f / 2) * 2).head;
    const s = v.proj(add(h, [0, 0.38, 0]));
    const u = v.f / s.z;
    [-0.55, 0, 0.55].forEach((a, i) => {
      const dx = Math.sin(a);
      const dy = -Math.cos(a);
      out.push(<path key={`a${i}`} d={taperRibbon([[s.x + dx * u * 0.08, s.y + dy * u * 0.08], [s.x + dx * u * 0.26, s.y + dy * u * 0.26]], u * 0.05, 0.8)} fill={INK} />);
    });
  }
  // the twinkle where he disappears
  const tk = f - T.twinkle;
  if (tk >= 0 && tk < 8) {
    const s = v.proj(kidJ(T.twinkle).chest);
    const r = [26, 70, 110, 84, 60, 40, 22, 10][tk];
    out.push(<path key="tw" d={star(s.x, s.y, r, r * 0.16, 4, tk * 0.12)} fill={K.white} stroke={INK} strokeWidth={5} strokeLinejoin="round" />);
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- sound: real recordings, each placed by its measured peak
const SFX: [number, string, number, number][] = [
  // frame of the event, file, seconds from file start to its peak, volume
  [4, 'pop-smooth', 0.01, 0.5], [10, 'pop-smooth', 0.01, 0.5], [16, 'pop-smooth', 0.01, 0.55],
  [26, 'whoosh-deep-short', 0.16, 0.45],
  [T.grab, 'rs_kick', 0.06, 0.7],
  [T.lift + 1, 'scream_funny', 0.06, 0.4],
  [T.hitA - 1, 'whoosh-epic-fast', 0.21, 0.6],
  [T.hitB - 1, 'whoosh-epic-fast', 0.21, 0.6],
  [T.hitC - 1, 'whoosh-epic-fast', 0.21, 0.6],
  [T.wind + 3, 'whoosh-deep-short', 0.16, 0.5],
  [T.rel - 1, 'whoosh-cinematic-fast', 0.31, 0.75],
  [T.rel + 2, 'scream_funny', 0.06, 0.3],
  [T.twinkle + 1, 'rs_ding', 0.13, 0.6],
  [129, 'pop-smooth', 0.01, 0.3],
];

export const Poke: React.FC = () => {
  const f = useCurrentFrame();
  // exposure: the quiet opening and ending are on twos, the action is on ones; the camera always moves on ones
  const fa = f < T.ant || f >= T.turned ? Math.floor(f / 2) * 2 : f;
  const cam = camAt(f);
  const v = makeView(cam);
  const sc = new Scene(v, Math.floor(f / 3));
  const bj = bearJ(fa);
  const kj = kidJ(fa);
  const fast = fa >= T.reach && fa <= T.ft;
  const kf = kidFace(fa);
  drawWorld(sc);
  drawBear(sc, squashJ(bj, bearSquash(fa)), fast ? squashJ(bearJ(fa - 0.5), bearSquash(fa)) : null, bearFace(fa));
  const hat = hatAt(fa);
  if (!kf.gone) {
    drawKid(sc, kj, fast && fa > T.grab ? kidJ(fa - 0.5) : null, kf, hat.on);
  }
  if (fast) {
    // speed lines: the camper's head and feet, the bear's slamming paw
    if (fa > T.grab && !kf.gone) {
      const hist = (get: (q: J) => V) => [0.5, 1, 1.5, 2].map((d) => get(kidJ(fa - d)));
      const side = sideOf(norm(sub(kidJ(fa - 0.5).head, kidJ(fa - 2).head)), v.fwd);
      trail(sc, 'tr-kh', hist((q) => q.head), 0.035, 90, side);
      trail(sc, 'tr-kf', hist((q) => q.anR), 0.03, 110, side);
    }
    const ph = [0.5, 1, 1.5, 2].map((d) => bearJ(fa - d).haL);
    trail(sc, 'tr-bp', ph, 0.06, 140, sideOf(norm(sub(ph[0], ph[3])), v.fwd));
  }
  if (!hat.on) sc.group('hat-loose', hatParts(sub(hat.p, mul(hat.up, 0.14)), hat.up, dirA(0)));
  const st = stickAt(fa);
  sc.group('stick', [
    {balls: [{p: st.a, r: 0.032}, {p: st.b, r: 0.022}], fill: K.stick, wMul: 0.7},
    {balls: [{p: lerp3(st.a, st.b, 0.62), r: 0.022}, {p: add(lerp3(st.a, st.b, 0.66), [0, 0.09, 0]), r: 0.012}], fill: K.stick, wMul: 0.6},
  ], {merged: true});
  drawDust(sc, f);
  const kc = lerp3(kj.pelvis, kj.chest, 0.5);
  const shadows = [
    {c: [bj.pelvis[0], 0, bj.pelvis[2]] as V, r: 0.95 - 0.25 * clamp(bj.anL[1] - 0.14, 0, 1), o: 0.32},
    ...(kf.gone ? [] : [{c: [kc[0], 0, kc[2]] as V, r: 0.3 * clamp(1.15 - kc[1] / 5, 0.4, 1), o: 0.32 * clamp(1.2 - kc[1] / 4, 0.25, 1)}]),
  ];
  return (
    <AbsoluteFill style={{background: K.sky0}}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <g transform={`translate(${cam.shake[0].toFixed(1)} ${cam.shake[1].toFixed(1)})`}>
          <Ground v={v} f={f} far={sc.groups.filter((g) => g.z >= 900)} shadows={shadows} />
          <Groups groups={sc.groups.filter((g) => g.z < 900)} />
          <Overlay v={v} f={f} />
        </g>
      </svg>
      <Audio src={staticFile('poke/sfx/park_birds.wav')} volume={0.22} />
      {SFX.map(([fr, id, sync, vol], i) => (
        <Sequence key={i} from={Math.max(0, Math.round(fr - sync * 30))}>
          <Audio src={staticFile(`poke/sfx/${id}.wav`)} volume={vol} />
        </Sequence>
      ))}
      {impacts.map((im, i) => (
        <React.Fragment key={`im${i}`}>
          <Sequence from={im.f - 1}>
            <Audio src={staticFile('poke/sfx/rs_hit.wav')} volume={1} />
          </Sequence>
          <Sequence from={im.f - 1}>
            <Audio src={staticFile('poke/sfx/soft_thud.wav')} volume={0.9} />
          </Sequence>
        </React.Fragment>
      ))}
    </AbsoluteFill>
  );
};
