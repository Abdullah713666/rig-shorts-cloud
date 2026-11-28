// The train and the railway world for video 07, all ball hulls and flat panels (no AI images, no traced pictures).
import React from 'react';
import {random} from 'remotion';
import {V, View, add, mul} from '../../lib/rig/core';
import {INK, Part, Scene} from '../../lib/rig/Draw';
import {mixHex} from '../../lib/rig/kit';
import {decal, decalLine, line, panel, polyPath, modeFill, modeStroke, isNormal} from '../../lib/rig/world';
import {CAR_HL, LOCO_HL, NCARS} from './anim';

// ---------------------------------------------------------------- palette
export const SKY = {top: '#3b4f8a', mid: '#e98a7a', horizon: '#ffd9a8', groundFar: '#d2ac74', groundNear: '#b0814a'};
export const PAL = {
  ballast: '#847f7a', ballastEdge: '#6c6762', tie: '#6a4c34', rail: '#2e2e36', railHi: '#b9bcc6', gravel: '#c4aa80', gravelEdge: '#a98f66', tuft: '#9b7a46',
  loco: '#c8402f', locoDark: '#9c2f23', stripe: '#f2b632', glass: '#7fb4d8', dark: '#2b2b33', steel: '#6c7078', pole: '#6a4a30',
  sage: '#7f8f50', sageDark: '#5f7040', rock: '#a89684',
};
type CarLook = {kind: 'box' | 'tank' | 'cont'; body: string; trim: string};
export const CARS: CarLook[] = [
  {kind: 'box', body: '#3f6b8c', trim: '#2c4d68'},
  {kind: 'tank', body: '#4d5360', trim: '#e8e2d2'},
  {kind: 'cont', body: '#e8a33d', trim: '#3d9aa6'},
  {kind: 'box', body: '#9a5b36', trim: '#6e3f22'},
  {kind: 'tank', body: '#6b4f8a', trim: '#e8e2d2'},
  {kind: 'box', body: '#5f7f4a', trim: '#41592f'},
];

// ---------------------------------------------------------------- far scenery (z >= 900: drawn by the Backdrop)
export const mesas = (sc: Scene) => {
  const v = sc.v;
  const az = Math.atan2(v.fwd[2], v.fwd[0]);
  const step = (5 * Math.PI) / 180;
  const n0 = Math.round(az / step);
  for (const [D, col, z0, hs] of [[620, '#d19686', 960, 1], [440, '#b8705f', 940, 1.25]] as [number, string, number, number][]) {
    for (let n = n0 - 11; n <= n0 + 11; n++) {
      const r = random(`ms${D}${n}`);
      if (r < 0.28) continue;
      const th = n * step + (random(`ma${D}${n}`) - 0.5) * 0.04;
      const dir: V = [Math.cos(th), 0, Math.sin(th)];
      const perp: V = [-Math.sin(th), 0, Math.cos(th)];
      const c = add([v.pos[0], 0, v.pos[2]], mul(dir, D));
      const w = (D * 0.2) * (0.7 + 0.8 * random(`mw${D}${n}`));
      const h = (r > 0.7 ? 34 : 14) * hs * (0.7 + 0.6 * random(`mh${D}${n}`));
      const pts: V[] = [add(c, mul(perp, -w / 2)), add(add(c, mul(perp, -w * 0.3)), [0, h, 0]), add(add(c, mul(perp, w * 0.3)), [0, h, 0]), add(c, mul(perp, w / 2))].map((p, i) => (i === 0 || i === 3 ? add(p, [0, -6, 0]) : p)) as V[];
      const d = polyPath(v, pts);
      if (!d) continue;
      sc.raw(`mesa${D}${n}`, z0 + random(`mz${D}${n}`), <path d={d} fill={modeFill(mixHex(col, '#ffd9a8', 0.12 * random(`mc${n}`)))} />);
    }
  }
};
export const sun = (sc: Scene, cx: number) => {
  const p: V = [cx - 160, 52, -720];
  sc.group('sun', [{balls: [{p, r: 95}], fill: '#ffe2b0', ink: null}, {balls: [{p, r: 66}], fill: '#fff4d4', ink: null}], {z: 990});
};
export const clouds = (sc: Scene) => {
  const v = sc.v;
  const az = Math.atan2(v.fwd[2], v.fwd[0]);
  const step = (14 * Math.PI) / 180;
  const n0 = Math.round(az / step);
  for (let n = n0 - 4; n <= n0 + 4; n++) {
    const th = n * step;
    const dir: V = [Math.cos(th), 0, Math.sin(th)];
    const perp: V = [-Math.sin(th), 0, Math.cos(th)];
    const c = add([v.pos[0], 0, v.pos[2]], mul(dir, 900));
    const y = 110 + 120 * random(`cy${n}`);
    const balls = [-1, -0.4, 0.2, 0.9].map((k, i) => ({p: add(add(c, mul(perp, k * 90)), [0, y + 6 * i, 0]) as V, r: 22 + 10 * random(`cr${n}${i}`)}));
    sc.group(`cl${n}`, [{balls, fill: '#f6b8a0', ink: null}], {z: 995});
  }
};

// ---------------------------------------------------------------- ground decals (inside the Backdrop)
export const railDecals = (v: View, cx: number, sky: typeof SKY): React.ReactNode[] => {
  const out: React.ReactNode[] = [];
  const x0 = cx - 260;
  const x1 = cx + 260;
  out.push(decal(v, 'gravel', [[x0, 0, 2.5], [x1, 0, 2.5], [x1, 0, 7.0], [x0, 0, 7.0]], PAL.gravel));
  out.push(decalLine(v, 'gedge', [[x0, 0, 7.0], [x1, 0, 7.0]], 0.2, PAL.gravelEdge));
  out.push(decal(v, 'slope', [[x0, 0, -2.7], [x1, 0, -2.7], [x1, 0, 2.7], [x0, 0, 2.7]], PAL.ballastEdge));
  out.push(decal(v, 'ballast', [[x0, 0, -2.15], [x1, 0, -2.15], [x1, 0, 2.15], [x0, 0, 2.15]], PAL.ballast));
  // ties near the camera (far ones melt into the ballast)
  const tx0 = Math.floor((cx - 70) / 0.8) * 0.8;
  for (let x = tx0; x < cx + 70; x += 0.9) out.push(decalLine(v, `t${x.toFixed(1)}`, [[x, 0, -1.4], [x, 0, 1.4]], 0.12, PAL.tie, 0.95));
  for (const s of [-1, 1]) {
    out.push(decalLine(v, `r${s}`, [[x0, 0, 0.72 * s], [x1, 0, 0.72 * s]], 0.13, PAL.rail));
    out.push(decalLine(v, `rh${s}`, [[x0, 0, 0.72 * s + 0.03], [x1, 0, 0.72 * s + 0.03]], 0.035, PAL.railHi, 0.9));
  }
  // dry-grass tufts
  const g0 = Math.floor((cx - 40) / 3) * 3;
  for (let x = g0; x < cx + 44; x += 3) {
    for (let k = 0; k < 3; k++) {
      const z = (random(`gz${x}${k}`) < 0.6 ? 1 : -1) * (7.6 + random(`gq${x}${k}`) * 18);
      const xx = x + random(`gx${x}${k}`) * 3;
      out.push(decalLine(v, `tu${x}${k}a`, [[xx, 0, z], [xx - 0.05, 0.3, z]], 0.04, PAL.tuft));
      out.push(decalLine(v, `tu${x}${k}b`, [[xx + 0.1, 0, z], [xx + 0.17, 0.27, z]], 0.04, PAL.tuft));
    }
  }
  void sky;
  return out;
};
// the start line (x = 0), the finish line (x = 100) and their ground marks
export const courseDecals = (v: View, cx: number): React.ReactNode[] => {
  const out: React.ReactNode[] = [];
  for (const x of [0, 100]) {
    if (Math.abs(x - cx) > 160) continue;
    out.push(decalLine(v, `cl${x}`, [[x, 0, 2.5], [x, 0, 7.0]], 0.45, '#f8f6ee'));
    if (x === 100) for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) out.push(decal(v, `ck${i}${j}`, [[x + 0.4 * j, 0, 2.5 + 0.5 * i], [x + 0.4 * j + 0.4, 0, 2.5 + 0.5 * i], [x + 0.4 * j + 0.4, 0, 3.0 + 0.5 * i], [x + 0.4 * j, 0, 3.0 + 0.5 * i]], '#15110e'));
  }
  return out;
};

// ---------------------------------------------------------------- scenery that stands
export const poles = (sc: Scene, cx: number) => {
  const sp = 45;
  const i0 = Math.floor((cx - 200) / sp);
  const topY = 7.4;
  for (let i = i0; i < i0 + 10; i++) {
    const x = i * sp + 6;
    const z = -8.4;
    sc.group(`pole${i}`, [
      {balls: [{p: [x, 0, z], r: 0.16}, {p: [x, topY * 0.5, z], r: 0.13}, {p: [x, topY, z], r: 0.11}], fill: PAL.pole},
      {line: [[x, topY - 0.5, z - 1.0], [x, topY - 0.5, z + 1.0]], w: 0.12, c: PAL.pole},
    ]);
    for (const dz of [-0.9, 0.9]) {
      const a: V = [x, topY - 0.5, z + dz];
      const b: V = [x + sp, topY - 0.5, z + dz];
      sc.group(`wire${i}${dz}`, [{line: [a, [x + sp * 0.5, topY - 1.3, z + dz], b], w: 0.03, c: '#2a2a30'}], {z: sc.v.cam(a)[2] + 0.5});
    }
  }
};
export const bushes = (sc: Scene, cx: number) => {
  const b0 = Math.floor((cx - 60) / 9) * 9;
  for (let x = b0; x < cx + 66; x += 9) {
    for (const side of [1, -1]) {
      const r = random(`bs${x}${side}`);
      if (r < 0.35) continue;
      const bx = x + random(`bx${x}${side}`) * 7;
      const bz = side * (10 + random(`bz${x}${side}`) * 24);
      const s = 0.55 + random(`bq${x}${side}`) * 0.6;
      const col = r > 0.7 ? PAL.sageDark : PAL.sage;
      if (r > 0.9) sc.group(`rk${x}${side}`, [{balls: [{p: [bx, 0.3, bz], r: 0.55}, {p: [bx + 0.5, 0.25, bz + 0.2], r: 0.4}], fill: PAL.rock}]);
      else sc.group(`bu${x}${side}`, [{balls: [{p: [bx, 0.4 * s, bz], r: 0.5 * s}, {p: [bx + 0.6 * s, 0.35 * s, bz + 0.1], r: 0.42 * s}, {p: [bx - 0.5 * s, 0.32 * s, bz - 0.1], r: 0.38 * s}], fill: col, wMul: 0.8}]);
    }
  }
};
export const finishArch = (sc: Scene, f: number, tape: 'on' | 'broken' | 'off', brokeAt: number) => {
  const x = 100;
  const zs = [-3.4, 7.8];
  for (const z of zs) sc.group(`fp${z}`, [{balls: [{p: [x, 0.2, z], r: 0.26}, {p: [x, 3.0, z], r: 0.2}, {p: [x, 6.1, z], r: 0.2}], fill: '#e9e4d4'}]);
  // the banner: a black and white check
  const y0 = 5.2;
  const y1 = 6.3;
  const n = 14;
  const zA = zs[0];
  const zB = zs[1];
  panel(sc, 'fb', [[x, y0, zA], [x, y0, zB], [x, y1, zB], [x, y1, zA]], '#f8f6ee', sc.v.cam([x, 5.7, 2.2])[2] - 0.2, true, 1.3);
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) {
    const za = zA + ((zB - zA) / n) * i;
    const zb = zA + ((zB - zA) / n) * (i + 1);
    const ya = y0 + ((y1 - y0) / 2) * j;
    panel(sc, `fk${i}${j}`, [[x - 0.02, ya, za], [x - 0.02, ya, zb], [x - 0.02, ya + (y1 - y0) / 2, zb], [x - 0.02, ya + (y1 - y0) / 2, za]], '#15110e', sc.v.cam([x, 5.7, 2.2])[2] - 0.25, false);
  }
  const zc = sc.v.cam([x, 0.9, 2.2])[2];
  if (tape === 'on') line(sc, 'tape', [[x, 0.95, zs[0]], [x, 0.9, 2.2], [x, 0.95, zs[1]]], 0.1, '#ff5b4d', zc);
  if (tape === 'broken') {
    const k = Math.max(0, f - brokeAt);
    const fl = (z0: number, dir: number) => [[x, 0.95, z0], [x + 0.1 * k * dir * 0.4, 0.9 - 0.04 * k, z0 + dir * (2.4 + 0.02 * k)], [x + 0.25 * k * 0.4, 0.7 - 0.04 * k, z0 + dir * (3.4 + 0.05 * k)]].map((p) => [p[0], Math.max(0.1, p[1]), p[2]] as V);
    line(sc, 'tapeL', fl(zs[0], 1), 0.1, '#ff5b4d', zc);
    line(sc, 'tapeR', fl(zs[1], -1), 0.1, '#ff5b4d', zc);
  }
};
export const startPosts = (sc: Scene) => {
  for (const z of [-3.4, 7.8]) sc.group(`sp${z}`, [{balls: [{p: [0, 0.2, z], r: 0.2}, {p: [0, 1.8, z], r: 0.15}], fill: '#e9e4d4'}, {balls: [{p: [0.1, 1.8, z], r: 0.28}], fill: '#ff5b4d'}]);
};
export const mileSign = (sc: Scene, x: number) => {
  const z = -8.2;
  const cz = sc.v.cam([x, 3.4, z])[2];
  for (const dx of [-2.6, 2.6]) sc.group(`msp${dx}`, [{balls: [{p: [x + dx, 0.2, z], r: 0.22}, {p: [x + dx, 2.4, z], r: 0.18}], fill: '#8a6a44'}], {z: cz + 0.3});
  panel(sc, 'msb', [[x - 3.7, 2.2, z], [x + 3.7, 2.2, z], [x + 3.7, 5.2, z], [x - 3.7, 5.2, z]], '#fff7e0', cz, true, 1.6);
  panel(sc, 'msb2', [[x - 3.4, 2.5, z + 0.02], [x + 3.4, 2.5, z + 0.02], [x + 3.4, 4.9, z + 0.02], [x - 3.4, 4.9, z + 0.02]], '#2f6b46', cz - 0.05, false);
};

// ---------------------------------------------------------------- the vehicles
export type Veh = {kind: 'loco' | 'box' | 'tank' | 'cont'; x: number; hl: number; look: CarLook | null};
export const trainOf = (head: number): Veh[] => {
  const v: Veh[] = [{kind: 'loco', x: head - LOCO_HL, hl: LOCO_HL, look: null}];
  for (let k = 0; k < NCARS; k++) v.push({kind: CARS[k].kind, x: head - 20 - 1 - CAR_HL - 15 * k, hl: CAR_HL, look: CARS[k]});
  return v;
};
const shade = (c: string, k = 0.25) => mixHex(c, '#15142a', k);
const lit = (c: string, k = 0.2) => mixHex(c, '#fff6dc', k);

// wheels for a vehicle: near-side pairs (or both sides when the camera is near the track plane)
const wheels = (sc: Scene, key: string, veh: Veh, cz: number, f: number, sparks: boolean, spd: number) => {
  const camZ = sc.v.pos[2];
  const sides = Math.abs(camZ) < 1.7 ? [-1, 1] : [camZ > 0 ? 1 : -1];
  const axles = veh.kind === 'loco' ? [-7.6, -5.8, -4.0, 4.0, 5.8, 7.6] : [-5.0, -3.4, 3.4, 5.0];
  for (const a of axles) {
    for (const s of sides) {
      const c: V = [veh.x + a, 0.52, 0.82 * s];
      const outer: V = [veh.x + a, 0.52, 0.98 * s];
      const near = (sc.v.pos[2] - 0) * s > 0;
      const spin = (veh.x + a) / 0.52;
      sc.group(`${key}-w${a}${s}`, [
        {balls: [{p: c, r: 0.5}, {p: outer, r: 0.5}], fill: '#26262e'},
        {balls: [{p: outer, r: 0.27}], fill: '#a9acb6', wMul: 0.7},
        {line: [add(outer, [0.24 * Math.cos(spin), 0.24 * Math.sin(spin), 0]), add(outer, [-0.24 * Math.cos(spin), -0.24 * Math.sin(spin), 0])], w: 0.05, c: '#5a5d66'},
      ], {z: near ? cz - 0.5 : cz + 0.6});
      if (sparks && near) {
        for (let k = 0; k < 3; k++) {
          const sd = `${Math.floor(f / 2)}-${a}-${k}`;
          const p0: V = [veh.x + a - 0.4, 0.14, 0.98 * s + 0.1 * s];
          const len = 0.6 + random(`sl${sd}`) * (1.2 + spd * 2);
          const p1 = add(p0, [-len, 0.15 + random(`su${sd}`) * 0.8, (random(`sv${sd}`) - 0.3) * 0.6 * s]);
          line(sc, `${key}-sp${a}${s}${k}`, [p0, p1], 0.075, k % 2 ? '#ffd84a' : '#ff9a3a', cz - 0.7);
        }
      }
    }
  }
};

export type LocoOpts = {sparks: boolean; spd: number; engineer: boolean; f: number};
export const drawVeh = (sc: Scene, key: string, veh: Veh, o: LocoOpts) => {
  const v = sc.v;
  const {x, hl} = veh;
  const P = (a: number, y: number, b: number): V => [x + a, y, b];
  const cz = v.cam(P(0, 2, 0))[2];
  const ends = [v.cam(P(-hl, 2, 0))[2], v.cam(P(hl, 2, 0))[2]];
  if (Math.max(...ends, cz) < 0.5 || cz > 700 || Math.min(...ends, cz) > 650) return;
  const sideZ = v.pos[2] > 0 ? 1 : -1;
  const near = cz < 140;
  const faceSide = (b: number) => (b > 0 ? v.pos[2] > b + 0.02 : v.pos[2] < b - 0.02);
  const camAhead = v.pos[0] > x + hl; // camera in front of the vehicle (looking back at its +x end)
  const camBehind = v.pos[0] < x - hl;
  const body = veh.look?.body ?? '#c8402f';
  const trim = veh.look?.trim ?? '#9c2f23';
  const Rr = 0.3;
  // underframe and shadow-side
  sc.group(`${key}-under`, [{balls: [-hl + 0.4, hl - 0.4].flatMap((a) => [-1, 1].map((s) => ({p: P(a, 0.95, 1.1 * s), r: 0.2}))), fill: PAL.dark}], {z: cz + 0.35});

  if (veh.kind === 'loco') {
    const hood: Ball8 = box(P, 1.4, 9.7, 1.2, 3.1, 1.28, Rr, 0.35);
    const cab: Ball8 = box(P, -9.7, 1.6, 1.2, 4.35, 1.4, Rr, 0.2);
    sc.group(`${key}-body`, [
      {balls: hood, fill: body},
      {balls: cab, fill: shade(body, 0.12)},
      {balls: [P(2.5, 3.3, -0.9), P(2.5, 3.3, 0.9), P(7.2, 3.3, -0.9), P(7.2, 3.3, 0.9)].map((p) => ({p, r: 0.28})), fill: shade(body, 0.2)},
    ], {z: cz});
    // fan housing and horn on the roof
    sc.group(`${key}-roof`, [{balls: [{p: P(-1.2, 4.6, 0), r: 0.35}, {p: P(-7.5, 4.55, 0), r: 0.3}], fill: PAL.dark}, {balls: [{p: P(4.8, 3.95, 0), r: 0.42}], fill: PAL.steel}], {z: cz - 0.2});
    // side detail on whichever long sides face the camera
    for (const b of [1.52, -1.52]) {
      if (!faceSide(b)) continue;
      const bz = b;
      // stripe
      panel(sc, `${key}-st${b}`, [P(-9.7, 1.55, bz), P(9.7, 1.55, bz), P(9.7, 2.05, bz), P(-9.7, 2.05, bz)], PAL.stripe, cz - 0.3, false);
      // cab windows
      panel(sc, `${key}-cw${b}`, [P(-6.8, 2.5, bz), P(-2.9, 2.5, bz), P(-2.9, 3.95, bz), P(-6.8, 3.95, bz)], PAL.glass, cz - 0.4, true, 1.1);
      panel(sc, `${key}-cw2${b}`, [P(-2.4, 2.6, bz), P(-0.6, 2.6, bz), P(-0.6, 3.9, bz), P(-2.4, 3.9, bz)], PAL.glass, cz - 0.4, true, 1.0);
      // hood doors
      for (let i = 0; i < 4; i++) panel(sc, `${key}-hd${b}${i}`, [P(2.0 + i * 1.9, 2.3, bz), P(3.5 + i * 1.9, 2.3, bz), P(3.5 + i * 1.9, 3.0, bz), P(2.0 + i * 1.9, 3.0, bz)], shade(body, 0.28), cz - 0.3, true, 0.8);
      // number board
      panel(sc, `${key}-nb${b}`, [P(-9.3, 1.25, bz), P(-7.6, 1.25, bz), P(-7.6, 1.5, bz), P(-9.3, 1.5, bz)], '#fff7e0', cz - 0.3, false);
    }
    if (o.engineer) engineerBlock(sc, key, veh, cz, o.f);
    // nose: grill and headlights face +x
    if (camAhead || v.pos[0] > x + hl - 3.5) {
      const nx = x + 9.82;
      if (sc.facing([nx, 2, 0], [1, 0, 0], 0.02) || camAhead) {
        panel(sc, `${key}-gr`, [[nx, 1.3, -1.0], [nx, 1.3, 1.0], [nx, 2.5, 1.0], [nx, 2.5, -1.0]], PAL.dark, cz - 2.8, true, 1.1);
        for (let i = -3; i <= 3; i++) line(sc, `${key}-gl${i}`, [[nx + 0.01, 1.4, i * 0.28], [nx + 0.01, 2.4, i * 0.28]], 0.04, '#9a9da8', cz - 2.9);
        panel(sc, `${key}-gs`, [[nx, 2.5, -1.2], [nx, 2.5, 1.2], [nx, 2.95, 1.2], [nx, 2.95, -1.2]], PAL.stripe, cz - 2.8, false);
        for (const s of [-1, 1]) sc.group(`${key}-hl${s}`, [{balls: [{p: [nx + 0.06, 3.1, 0.55 * s], r: 0.26}], fill: '#fff6c0'}], {z: cz - 3.0});
        if (o.spd > 0.2 && isNormal()) {
          const q = v.proj([nx + 0.2, 3.1, 0]);
          if (q.z > 0.5) sc.raw(`${key}-glow`, cz - 3.1, <circle cx={q.x} cy={q.y} r={Math.min(200, (0.7 * v.f) / q.z)} fill="#fff1a0" opacity={0.2} />);
        }
      }
    }
    if (camBehind) {
      sc.group(`${key}-rear`, [{balls: [P(-9.85, 1.2, -1.2), P(-9.85, 1.2, 1.2), P(-9.85, 4.2, -1.2), P(-9.85, 4.2, 1.2)].map((p) => ({p, r: 0.2})), fill: PAL.locoDark}], {z: cz - 2.5});
    }
  } else if (veh.kind === 'box' || veh.kind === 'cont') {
    const len = hl - 0.3;
    if (veh.kind === 'box') {
      const bb = box(P, -len, len, 1.0, 4.15, 1.45, Rr, 0.6);
      sc.group(`${key}-body`, [{balls: bb, fill: body}, {balls: [P(-len, 4.25, 0), P(len, 4.25, 0)].map((p) => ({p, r: 0.38})), fill: shade(body, 0.15)}], {z: cz});
    } else {
      sc.group(`${key}-body`, [{balls: box(P, -hl + 0.2, hl - 0.2, 0.95, 1.4, 1.35, 0.2, 0.2), fill: PAL.dark}], {z: cz});
      const c1: Ball8 = box(P, -6.6, -0.3, 1.45, 3.9, 1.3, 0.22, 0.3);
      const c2: Ball8 = box(P, 0.4, 6.6, 1.45, 3.9, 1.3, 0.22, 0.3);
      sc.group(`${key}-c1`, [{balls: c1, fill: body}], {z: cz - 0.1});
      sc.group(`${key}-c2`, [{balls: c2, fill: veh.look?.trim ?? '#3d9aa6'}], {z: cz - 0.1});
    }
    for (const b of veh.kind === 'box' ? [1.5, -1.5] : [1.34, -1.34]) {
      if (!faceSide(b)) continue;
      if (veh.kind === 'box') {
        panel(sc, `${key}-door${b}`, [P(-1.6, 1.3, b), P(1.6, 1.3, b), P(1.6, 3.9, b), P(-1.6, 3.9, b)], shade(body, 0.22), cz - 0.3, true, 1.0);
        for (let i = -3; i <= 3; i++) if (Math.abs(i) > 1) line(sc, `${key}-rb${b}${i}`, [P(i * 1.7, 1.3, b), P(i * 1.7, 3.95, b)], 0.05, shade(body, 0.4), cz - 0.3);
        panel(sc, `${key}-tb${b}`, [P(-len, 3.5, b), P(len, 3.5, b), P(len, 3.85, b), P(-len, 3.85, b)], trim, cz - 0.28, false);
        line(sc, `${key}-lt${b}`, [P(-5.4, 2.4, b), P(-3.0, 2.45, b)], 0.14, '#f6efdc', cz - 0.35);
      } else {
        for (const [a0, a1, col] of [[-6.6, -0.3, body], [0.4, 6.6, veh.look?.trim ?? '#3d9aa6']] as [number, number, string][]) {
          for (let i = 1; i < 6; i++) line(sc, `${key}-cr${b}${a0}${i}`, [P(a0 + ((a1 - a0) / 6) * i, 1.5, b), P(a0 + ((a1 - a0) / 6) * i, 3.85, b)], 0.05, shade(col, 0.32), cz - 0.35);
        }
      }
    }
  } else {
    // tank car: a long capsule on a frame
    const balls = [-hl + 1.1, -hl * 0.6, -hl * 0.2, hl * 0.2, hl * 0.6, hl - 1.1].map((a) => ({p: P(a, 2.65, 0), r: 1.42}));
    sc.group(`${key}-body`, [{balls, fill: body}, {balls: [{p: P(0, 4.1, 0), r: 0.5}, {p: P(0, 3.8, 0), r: 0.6}], fill: shade(body, 0.2)}], {z: cz});
    for (const b of [1.42, -1.42]) {
      if (!faceSide(b * 0.7)) continue;
      for (const a of [-4.4, -1.4, 1.4, 4.4]) line(sc, `${key}-bd${b}${a}`, [P(a, 1.4, b * 0.55), P(a, 3.9, b * 0.55)], 0.2, veh.look?.trim ?? '#e8e2d2', cz - 1.2);
      line(sc, `${key}-hi${b}`, [P(-5.6, 3.55, b * 0.7), P(5.6, 3.55, b * 0.7)], 0.16, lit(body, 0.3), cz - 1.2);
    }
  }
  if (near) wheels(sc, key, veh, cz, o.f, o.sparks && veh.kind === 'loco', o.spd);
  void [sideZ, trim];
};

type Ball8 = {p: V; r: number}[];
// the eight corner balls of a rounded box between a0..a1 (along x), y0..y1, half-width hb; the top corners can be pulled in
const box = (P: (a: number, y: number, b: number) => V, a0: number, a1: number, y0: number, y1: number, hb: number, r: number, topIn: number): Ball8 => {
  const out: Ball8 = [];
  for (const a of [a0, a1]) for (const b of [-hb, hb]) {
    out.push({p: P(a, y0 + r, b), r});
    out.push({p: P(a, y1 - r, b * (1 - topIn * 0.0) * (1 - 0.0)), r});
  }
  void topIn;
  return out;
};

// ---------------------------------------------------------------- the engineer behind the cab window (video 07, L1)
const engineerBlock = (sc: Scene, key: string, veh: Veh, cz: number, f: number) => {
  const x = veh.x;
  const P = (a: number, y: number, b: number): V => [x + a, y, b];
  const camZ = sc.v.pos[2];
  if (camZ < 1.6) return;
  const bz = 1.5;
  // the dark cab interior behind the glass
  panel(sc, `${key}-in`, [P(-6.7, 2.55, bz + 0.0), P(-3.0, 2.55, bz + 0.0), P(-3.0, 3.9, bz + 0.0), P(-6.7, 3.9, bz + 0.0)], '#2b3345', cz - 0.42, false);
  const flip = Math.floor(f / 24) % 2;
  const head: V = P(-4.85, 3.55, 1.0);
  const z0 = cz - 0.5;
  // shoulders in blue overalls, a head, a striped cap
  sc.group(`${key}-eng-sh`, [{balls: [{p: P(-5.9, 2.75, 1.0), r: 0.5}, {p: P(-3.8, 2.75, 1.0), r: 0.5}, {p: P(-4.85, 3.0, 1.0), r: 0.55}], fill: '#3b5b9a'}], {z: z0 + 0.04});
  sc.group(`${key}-eng-hd`, [{balls: [{p: head, r: 0.4}, {p: add(head, [0, -0.15, 0.04]), r: 0.37}], fill: '#f1b49c'}], {z: z0});
  // eyes above the paper, looking down at it
  for (const s of [-1, 1]) {
    const ec: V = add(head, [0.19 * s, 0.1, 0.36]);
    sc.group(`${key}-eng-e${s}`, [{balls: [{p: ec, r: 0.15}], fill: '#fffdf4'}], {z: z0 - 0.05});
    sc.group(`${key}-eng-p${s}`, [{balls: [{p: add(ec, [0.0, -0.06, 0.1]), r: 0.04}], fill: INK, ink: null}], {z: z0 - 0.07});
  }
  sc.group(`${key}-eng-cap`, [{balls: [{p: add(head, [0, 0.33, -0.02]), r: 0.42}], fill: '#2f3f6a'}, {balls: [{p: add(head, [0, 0.5, 0.34]), r: 0.12}, {p: add(head, [0.25, 0.46, 0.34]), r: 0.12}, {p: add(head, [-0.25, 0.46, 0.34]), r: 0.12}], fill: '#2f3f6a', wMul: 0.8}], {z: z0 - 0.04});
  // the newspaper: two big pages, the right one folds over now and then
  const pg = (a0: number, a1: number, k: number) => [P(a0, 2.55, 1.28), P(a1, 2.55, 1.28), P(a1, 3.45 + 0.02 * k, 1.28), P(a0, 3.45 - 0.02 * k, 1.28)];
  panel(sc, `${key}-eng-n1`, pg(-5.7, -4.82, 0), '#f4f1e6', z0 - 0.1, true, 1.0);
  panel(sc, `${key}-eng-n2`, flip ? pg(-4.82, -3.95, 3) : pg(-4.82, -3.95, 0), '#ebe7d8', z0 - 0.11, true, 1.0);
  for (let i = 0; i < 4; i++) {
    line(sc, `${key}-eng-t1${i}`, [P(-5.6, 2.75 + i * 0.16, 1.3), P(-4.95, 2.75 + i * 0.16, 1.3)], 0.04, '#5a5a62', z0 - 0.14);
    line(sc, `${key}-eng-t2${i}`, [P(-4.7, 2.75 + i * 0.16, 1.3), P(-4.05, 2.75 + i * 0.16, 1.3)], 0.04, '#5a5a62', z0 - 0.14);
  }
  // hands at the page edges
  for (const a of [-5.78, -3.88]) sc.group(`${key}-eng-h${a}`, [{balls: [{p: P(a, 2.95, 1.3), r: 0.17}], fill: '#f1b49c'}], {z: z0 - 0.16});
  // the window frame on top of everything
  line(sc, `${key}-eng-fr`, [P(-6.8, 2.5, bz + 0.05), P(-2.9, 2.5, bz + 0.05), P(-2.9, 3.95, bz + 0.05), P(-6.8, 3.95, bz + 0.05), P(-6.8, 2.5, bz + 0.05)], 0.07, INK, cz - 0.6);
  void [modeStroke, f];
};
