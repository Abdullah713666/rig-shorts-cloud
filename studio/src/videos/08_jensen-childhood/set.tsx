// The sets and props of video 08, all flat panels, ball hulls and brush strokes (no AI images, no traced pictures):
// the Nvidia lobby (a glass box on a sidewalk), the Kentucky school gate on an autumn hill, the tiled bathroom, the dorm.
import React from 'react';
import {random} from 'remotion';
import {J, V, View, add, mul, norm, sub, UP} from '../../lib/rig/core';
import {INK, Scene} from '../../lib/rig/Draw';
import {FlashMode, HumanLook, Sky, mixHex} from '../../lib/rig/kit';
import {decal, decalLine, line, modeFill, modeStroke, panel, polyPath, inkW, isNormal} from '../../lib/rig/world';
import {SetId} from './anim';

// ---------------------------------------------------------------- palettes
export const SKIES: Record<SetId, Sky> = {
  lobby: {top: '#111417', mid: '#171b1f', horizon: '#1d2226', groundFar: '#2a3035', groundNear: '#3b444a'},
  outside: {top: '#7fa9c4', mid: '#b9d3dc', horizon: '#f3e2bc', groundFar: '#b5aea2', groundNear: '#9d968b'},
  school: {top: '#7fa9c4', mid: '#c4d6cf', horizon: '#f3d9a4', groundFar: '#9c9450', groundNear: '#7c7a38'},
  bath: {top: '#c9ddd2', mid: '#d8e8de', horizon: '#d8e8de', groundFar: '#dfe9e3', groundNear: '#eef4f0'},
  dorm: {top: '#cdbb93', mid: '#d9c9a4', horizon: '#d9c9a4', groundFar: '#9a6a40', groundNear: '#b0804f'},
};
export const NV_GREEN = '#76b900';
export const KID_LOOK: HumanLook = {skin: '#f1c49b', skinDark: '#d9a27a', shirt: '#e8b23a', pants: '#6e4f33', legs: '#f1c49b', shoes: '#4a3426', hair: '#1d1a1c', sleeves: 'short'};
export const JEN_LOOK: HumanLook = {skin: '#f1c49b', skinDark: '#d9a27a', shirt: '#211f25', pants: '#2b2f39', shoes: '#141216', hair: '#38373d', sleeves: 'long'};
export const RM_LOOK: HumanLook = {skin: '#efbf9e', skinDark: '#d69a7c', shirt: '#ece6d8', pants: '#3b5a86', shoes: '#5b3c26', hair: '#6b4a2e', sleeves: 'short'};

// ---------------------------------------------------------------- generic pieces
const zOf = (sc: Scene, p: V) => sc.v.cam(p)[2];
// an axis-aligned box: the faces that face the camera, inked
export const box = (sc: Scene, key: string, c: V, h: V, col: {top: string; side: string; front: string}, zb = 0) => {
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
    panel(sc, `${key}-${i}`, pts, fill, cz + zb - 0.001 * i);
  });
};
// a word painted on a flat surface: x along `xa`, up along `ya` (walls, boards, chalk)
export const wallWord = (sc: Scene, key: string, text: string, at: V, xa: V, ya: V, size: number, fill: string, mode: FlashMode, o: {pop?: number; z?: number; stroke?: string; font?: string; opacity?: number} = {}) => {
  const v = sc.v;
  const p0 = v.proj(at);
  if (p0.z < 0.3) return;
  const p1 = v.proj(add(at, xa));
  const p2 = v.proj(add(at, ya));
  const s = (size * (o.pop ?? 1)) / 100;
  const m = [(p1.x - p0.x) * s, (p1.y - p0.y) * s, (p0.x - p2.x) * s, (p0.y - p2.y) * s, p0.x, p0.y].map((n) => n.toFixed(3)).join(' ');
  const style = {fontFamily: o.font ?? 'Titan One', fontSize: 100} as const;
  const f = mode === 'flash' ? INK : mode === 'xray' ? '#1b2c52' : fill;
  sc.raw(key, o.z ?? p0.z, (
    <g transform={`matrix(${m})`} opacity={o.opacity ?? 1}>
      <text x={0} y={36} textAnchor="middle" style={style} fill={f} stroke={o.stroke === 'none' ? 'none' : modeStroke(o.stroke ?? INK)} strokeWidth={o.stroke === 'none' ? 0 : 8} strokeLinejoin="round" paintOrder="stroke">{text}</text>
    </g>
  ));
};
// a slam pop for a word that appears at f0
export const popOf = (f: number, f0: number) => (f < f0 ? 0 : [1.4, 1.14, 0.96, 1][Math.min(f - f0, 3)]);
const tree = (sc: Scene, key: string, p: V, s: number, cols: string[]) => {
  sc.group(`${key}-t`, [{balls: [{p, r: 0.14 * s}, {p: add(p, [0, 2.0 * s, 0]), r: 0.1 * s}], fill: '#5a3a24'}], {merged: true});
  const parts = [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * Math.PI * 2 + random(`${key}a`) * 3;
    const c = add(p, [Math.cos(a) * 0.55 * s, (2.3 + 0.35 * Math.sin(i * 2.1)) * s, Math.sin(a) * 0.45 * s]);
    return {balls: [{p: c, r: 0.62 * s}, {p: add(c, [0, 0.35 * s, 0]), r: 0.5 * s}], fill: cols[i % cols.length]};
  });
  sc.group(`${key}-c`, [{balls: [{p: add(p, [0, 2.6 * s, 0]), r: 0.85 * s}], fill: cols[0]}, ...parts], {merged: true});
};
const farHills = (sc: Scene, cols: string[]) => {
  const v = sc.v;
  for (let i = -9; i <= 9; i++) {
    const th = (i * 11 * Math.PI) / 180 - Math.PI / 2;
    for (const [D, col, h] of [[700, cols[0], 70], [470, cols[1], 46]] as [number, string, number][]) {
      const c: V = [v.pos[0] + Math.cos(th) * D, -h * 0.55, v.pos[2] + Math.sin(th) * D];
      sc.group(`hill${D}${i}`, [{balls: [{p: c, r: h * (0.9 + 0.4 * random(`hr${D}${i}`))}], fill: col, ink: null}], {z: 900 + D * 0.1 + random(`hz${i}`)});
    }
  }
};
// a flat inkless glow behind everything (sun, lamp)
const glow = (sc: Scene, key: string, p: V, r: number, col: string) => sc.group(key, [{balls: [{p, r}], fill: col, ink: null}], {z: 995});

// ---------------------------------------------------------------- the Nvidia lobby: a glass box, x -7..7, z -6..4, 7 tall
export const lobby = (sc: Scene, f: number, inside: boolean, pop: number, mode: FlashMode) => {
  const far = inside ? 60 : 0;
  const zw = (p: V) => (inside ? far : zOf(sc, p));
  // back wall, side walls
  panel(sc, 'lb-back', [[-7, 0, -6], [7, 0, -6], [7, 7, -6], [-7, 7, -6]], '#1f252a', zw([0, 3.5, -6]) + 0.5);
  panel(sc, 'lb-left', [[-7, 0, -6], [-7, 0, 4], [-7, 7, 4], [-7, 7, -6]], '#262d33', zw([-7, 3.5, -1]) + 0.6);
  panel(sc, 'lb-right', [[7, 0, -6], [7, 0, 4], [7, 7, 4], [7, 7, -6]], '#262d33', zw([7, 3.5, -1]) + 0.6);
  // a green light strip under the wall word, and the word
  panel(sc, 'lb-strip', [[-4.6, 3.45, -5.98], [4.6, 3.45, -5.98], [4.6, 3.58, -5.98], [-4.6, 3.58, -5.98]], NV_GREEN, zw([0, 2.6, -6]) + 0.2, false);
  wallWord(sc, 'lb-word', 'NVIDIA', [0, 3.95, -5.95], [1, 0, 0], UP, 1.45, NV_GREEN, mode, {pop: pop || 1, z: zw([0, 3.4, -6]) + 0.1, stroke: '#0b0d0f'});
  // ceiling lights (seen from inside)
  if (inside) for (const x of [-4, 0, 4]) for (const z of [-4, -1, 2]) panel(sc, `lb-l${x}${z}`, [[x - 0.8, 6.95, z - 0.12], [x + 0.8, 6.95, z - 0.12], [x + 0.8, 6.95, z + 0.12], [x - 0.8, 6.95, z + 0.12]], '#f4f1e6', far - 1, false);
  // reception desk and two planters
  box(sc, 'lb-desk', [-3.6, 0.55, -4.4], [1.5, 0.55, 0.45], {top: '#d9dcd8', side: '#8d9398', front: '#b7bcc0'});
  panel(sc, 'lb-desk-g', [[-5.1, 0.82, -3.94], [-2.1, 0.82, -3.94], [-2.1, 0.9, -3.94], [-5.1, 0.9, -3.94]], NV_GREEN, zOf(sc, [-3.6, 0.8, -3.9]) - 0.01, false);
  for (const [x, z] of [[4.2, -4.6], [-5.6, 2.6]] as [number, number][]) {
    box(sc, `lb-pot${x}`, [x, 0.35, z], [0.35, 0.35, 0.35], {top: '#3b3f44', side: '#2a2d31', front: '#34383c'});
    sc.group(`lb-plant${x}`, [0, 1, 2, 3].map((i) => ({balls: [{p: [x + 0.3 * Math.cos(i * 1.7), 1.0 + 0.25 * i, z + 0.3 * Math.sin(i * 1.7)] as V, r: 0.34 - 0.04 * i}], fill: ['#3f7a3a', '#4f8f45', '#2f6a35', '#5f9a4a'][i]})), {merged: true});
  }
  // the glass front (z = 4): mullions, the door gap at x -1..1, a fascia on top
  if (!inside) {
    const gz = zOf(sc, [0, 3, 4]);
    for (const [x0, x1] of [[-7, -1], [1, 7]] as [number, number][]) {
      const d = polyPath(sc.v, [[x0, 0, 4], [x1, 0, 4], [x1, 6.2, 4], [x0, 6.2, 4]]);
      if (d) sc.raw(`lb-glass${x0}`, gz + 0.05, <path d={d} fill={isNormal() ? '#a9cde0' : modeFill('#a9cde0')} opacity={isNormal() ? 0.28 : 1} />);
    }
    panel(sc, 'lb-fascia', [[-7.05, 6.2, 4.02], [7.05, 6.2, 4.02], [7.05, 7.2, 4.02], [-7.05, 7.2, 4.02]], '#dcdfdb', gz - 0.02);
    for (const x of [-7, -5, -3, -1, 1, 3, 5, 7]) line(sc, `lb-m${x}`, [[x, 0, 4.01], [x, 6.2, 4.01]], 0.07, '#2a3036', gz - 0.03);
    line(sc, 'lb-mh', [[-7, 3.1, 4.01], [-1, 3.1, 4.01]], 0.05, '#2a3036', gz - 0.03);
    line(sc, 'lb-mh2', [[1, 3.1, 4.01], [7, 3.1, 4.01]], 0.05, '#2a3036', gz - 0.03);
    // the side walls seen from outside, and two street trees
    panel(sc, 'lb-sideout', [[7.05, 0, -6], [7.05, 0, 4], [7.05, 7.2, 4], [7.05, 7.2, -6]], '#3a4248', zOf(sc, [7, 3.5, -1]));
    panel(sc, 'lb-sideout2', [[-7.05, 0, -6], [-7.05, 0, 4], [-7.05, 7.2, 4], [-7.05, 7.2, -6]], '#3a4248', zOf(sc, [-7, 3.5, -1]));
    tree(sc, 'st1', [-4.2, 0, 8.4], 1.1, ['#5f8f45', '#4f7f3a', '#6f9f52']);
    tree(sc, 'st2', [5.6, 0, 9.4], 1.2, ['#4f7f3a', '#6f9f52', '#5f8f45']);
    glow(sc, 'sun', [-260, 180, -600], 70, '#fff1cf');
  }
  void f;
};
export const lobbyFloor = (v: View, inside: boolean) => {
  const out: React.ReactNode[] = [];
  if (inside) {
    for (let x = -6; x <= 6; x += 2) {
      const d = decalLine(v, `lf${x}`, [[x, 0.002, -6], [x, 0.002, 4]], 0.02, '#4a545b', 0.6);
      if (d) out.push(d);
    }
    const g = decal(v, 'lf-g', [[-0.9, 0.003, -6], [0.9, 0.003, -6], [0.9, 0.003, 4], [-0.9, 0.003, 4]], '#2e3a2a', 0.8);
    if (g) out.push(g);
  } else {
    const pts: [string, V[], string][] = [
      ['sw', [[-30, 0.001, 4], [30, 0.001, 4], [30, 0.001, 12.5], [-30, 0.001, 12.5]], '#c9c4b9'],
      ['curb', [[-30, 0.002, 12.5], [30, 0.002, 12.5], [30, 0.002, 13.1], [-30, 0.002, 13.1]], '#e2ddd2'],
      ['road', [[-30, 0.001, 13.1], [30, 0.001, 13.1], [30, 0.001, 40], [-30, 0.001, 40]], '#4a4a50'],
      ['in', [[-7, 0.002, -6], [7, 0.002, -6], [7, 0.002, 4], [-7, 0.002, 4]], '#2a3035'],
    ];
    for (const [k, p, c] of pts) {
      const d = decal(v, k, p, c);
      if (d) out.push(d);
    }
    for (let x = -12; x <= 12; x += 1.5) {
      const d = decalLine(v, `swl${x}`, [[x, 0.003, 4], [x, 0.003, 12.5]], 0.015, '#aaa498', 0.8);
      if (d) out.push(d);
    }
  }
  return out;
};

// ---------------------------------------------------------------- the school: gate at z = 0, the dorm at z = -14
export const school = (sc: Scene, f: number, open: number, signPop: number, mode: FlashMode) => {
  farHills(sc, ['#a8a27a', '#8f8a4e']);
  glow(sc, 'sun', [300, 160, -700], 60, '#fff1cf');
  // brick posts
  for (const sx of [-1, 1]) {
    box(sc, `post${sx}`, [sx * 1.75, 1.3, 0], [0.28, 1.3, 0.28], {top: '#b8573f', side: '#7f2f22', front: '#9c3d2c'});
    box(sc, `cap${sx}`, [sx * 1.75, 2.66, 0], [0.34, 0.07, 0.34], {top: '#d9d2c4', side: '#a59d8e', front: '#c2bbad'});
  }
  // the sign board between the posts; the words slam on at REFORM
  panel(sc, 'board', [[-1.95, 2.72, 0.02], [1.95, 2.72, 0.02], [1.95, 3.45, 0.02], [-1.95, 3.45, 0.02]], '#2f4a3a', zOf(sc, [0, 3.1, 0]));
  if (signPop) wallWord(sc, 'board-w', 'REFORM SCHOOL', [0, 2.93, 0.06], [1, 0, 0], UP, 0.43, '#f3e6c4', mode, {pop: signPop, z: zOf(sc, [0, 3.1, 0]) - 0.02});
  // the two gate leaves (hinged on the posts, swing in toward -z)
  for (const sx of [-1, 1]) {
    const hx = sx * 1.47;
    const a = (open * Math.PI) / 180;
    const dir: V = [-sx * Math.cos(a), 0, -Math.sin(a)];
    const at = (u: number, y: number): V => [hx + dir[0] * 1.45 * u, y, dir[2] * 1.45 * u];
    const z = zOf(sc, at(0.5, 1.2));
    for (let i = 0; i <= 7; i++) line(sc, `gb${sx}${i}`, [at(i / 7, 0.08), at(i / 7, 2.15 + 0.12 * Math.sin((i / 7) * Math.PI))], 0.045, '#25211f', z + 0.001 * i);
    for (const y of [0.25, 1.95]) line(sc, `gr${sx}${y}`, [at(0, y), at(1, y)], 0.055, '#25211f', z - 0.01);
    for (let i = 1; i < 7; i++) sc.group(`gs${sx}${i}`, [{balls: [{p: at(i / 7, 2.3 + 0.12 * Math.sin((i / 7) * Math.PI)), r: 0.03}], fill: '#25211f'}], {z: z - 0.02});
  }
  // the fence
  for (const sx of [-1, 1]) {
    const z = zOf(sc, [sx * 5, 0.8, 0]);
    for (let i = 0; i < 22; i++) {
      const x = sx * (2.15 + i * 0.4);
      line(sc, `fb${sx}${i}`, [[x, 0, 0], [x, 1.55, 0]], 0.035, '#25211f', zOf(sc, [x, 0.8, 0]));
    }
    for (const y of [0.3, 1.35]) line(sc, `fr${sx}${y}`, [[sx * 2.05, y, 0], [sx * 11, y, 0]], 0.04, '#25211f', z);
  }
  // the dorm on the hill: red brick, white trim, lit windows, a roof
  box(sc, 'dorm', [0, 3.2, -14], [6, 3.2, 2.4], {top: '#7a3328', side: '#7f2f22', front: '#9c3d2c'});
  const fz = zOf(sc, [0, 3, -11.6]);
  if (sc.facing([0, 3, -11.6], [0, 0, 1])) {
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
      const x = -4.5 + i * 1.8;
      const y = 1.0 + row * 1.85;
      if (row === 0 && (i === 2 || i === 3)) continue;
      panel(sc, `win${row}${i}`, [[x - 0.4, y, -11.58], [x + 0.4, y, -11.58], [x + 0.4, y + 1.05, -11.58], [x - 0.4, y + 1.05, -11.58]], (row + i) % 3 ? '#f3d9a4' : '#2b3a44', fz - 0.01 - 0.001 * i);
    }
    panel(sc, 'door', [[-0.6, 0, -11.58], [0.6, 0, -11.58], [0.6, 2.0, -11.58], [-0.6, 2.0, -11.58]], '#4a2a20', fz - 0.02);
    panel(sc, 'trim', [[-6.05, 6.3, -11.57], [6.05, 6.3, -11.57], [6.05, 6.55, -11.57], [-6.05, 6.55, -11.57]], '#e9e4d8', fz - 0.03);
  }
  panel(sc, 'roofF', [[-6.3, 6.4, -11.3], [6.3, 6.4, -11.3], [6.3, 8.2, -14], [-6.3, 8.2, -14]], '#4b3a3a', zOf(sc, [0, 7.3, -12.6]));
  panel(sc, 'roofB', [[-6.3, 6.4, -16.7], [6.3, 6.4, -16.7], [6.3, 8.2, -14], [-6.3, 8.2, -14]], '#3a2c2c', zOf(sc, [0, 7.3, -15.4]));
  box(sc, 'chim', [3.6, 8.4, -14.3], [0.35, 0.9, 0.35], {top: '#5a2a22', side: '#7f2f22', front: '#9c3d2c'});
  // autumn trees around the grounds
  const TR: [number, number, number][] = [[-5.5, -5, 1.1], [-8.5, -9, 1.3], [6.2, -6.5, 1.2], [9.5, -11, 1.4], [-11, -16, 1.5], [12, -18, 1.5], [-4, 6.5, 1.0], [5, 7.2, 1.15], [-9, 3, 1.2], [10, 2.5, 1.1]];
  TR.forEach(([x, z, s], i) => tree(sc, `tr${i}`, [x, 0, z], s, i % 2 ? ['#d08a3a', '#c9a33a', '#a5652f'] : ['#a5652f', '#d08a3a', '#b8573f']));
  void f;
};
export const schoolGround = (v: View, f: number) => {
  const out: React.ReactNode[] = [];
  const path = decal(v, 'path', [[-1.2, 0.002, 6], [1.2, 0.002, 6], [1.0, 0.002, -11.6], [-1.0, 0.002, -11.6]], '#b89a6a');
  if (path) out.push(path);
  const road = decal(v, 'road', [[-40, 0.001, 4.5], [40, 0.001, 4.5], [40, 0.001, 7.5], [-40, 0.001, 7.5]], '#a98c5e');
  if (road) out.push(road);
  for (let i = 0; i < 90; i++) {
    const x = (random(`lfx${i}`) - 0.5) * 22;
    const z = -random(`lfz${i}`) * 16 + 6;
    const c = ['#d08a3a', '#a5652f', '#c9a33a', '#6f6a2a'][i % 4];
    const d = decalLine(v, `leaf${i}`, [[x, 0.003, z], [x + 0.18, 0.003, z + 0.06]], 0.07, c, 0.9);
    if (d) out.push(d);
  }
  void f;
  return out;
};

// ---------------------------------------------------------------- the bathroom: back wall z = -3, x -5..5
export const bath = (sc: Scene, f: number, words: {text: string; pop: number}[], mode: FlashMode) => {
  const far = 60;
  panel(sc, 'bw-back', [[-5, 0, -3], [5, 0, -3], [5, 4.6, -3], [-5, 4.6, -3]], '#d8e8de', far + 0.5);
  panel(sc, 'bw-tile', [[-5, 0, -2.99], [5, 0, -2.99], [5, 1.8, -2.99], [-5, 1.8, -2.99]], '#a9d8c8', far + 0.4, false);
  panel(sc, 'bw-left', [[-5, 0, -3], [-5, 0, 6], [-5, 4.6, 6], [-5, 4.6, -3]], '#cfe2d7', far + 0.6);
  panel(sc, 'bw-right', [[5, 0, -3], [5, 0, 6], [5, 4.6, 6], [5, 4.6, -3]], '#cfe2d7', far + 0.6);
  for (let y = 0.3; y <= 1.8; y += 0.3) line(sc, `gh${y}`, [[-5, y, -2.98], [5, y, -2.98]], 0.012, '#6fa797', far + 0.3);
  for (let x = -4.7; x <= 5; x += 0.3) line(sc, `gv${x.toFixed(1)}`, [[x, 0, -2.98], [x, 1.8, -2.98]], 0.012, '#6fa797', far + 0.3);
  // a high window and a hanging bulb
  panel(sc, 'bw-win', [[-1.6, 3.4, -2.98], [-0.2, 3.4, -2.98], [-0.2, 4.2, -2.98], [-1.6, 4.2, -2.98]], '#9fc6dc', far + 0.2);
  line(sc, 'bulbw', [[2.0, 4.6, -1.2], [2.0, 3.9, -1.2]], 0.012, INK);
  sc.group('bulb', [{balls: [{p: [2.0, 3.82, -1.2], r: 0.09}], fill: '#fff3c4'}]);
  // three stalls on the left: partitions, doors ajar, a toilet in the open one
  const st = '#e2a65a';
  for (const x of [-4.4, -3.0, -1.6, -0.2]) panel(sc, `part${x}`, [[x, 0.2, -3], [x, 0.2, -1.6], [x, 2.1, -1.6], [x, 2.1, -3]], mixHex(st, '#000000', 0.12), zOf(sc, [x, 1.1, -2.3]));
  for (const [i, x0] of [-4.4, -3.0, -1.6].entries()) {
    const ang = [0.15, 0.7, 0.3][i];
    const hinge: V = [x0 + 0.05, 0, -1.6];
    const w = 1.3;
    const tip: V = [hinge[0] + w * Math.cos(ang), 0, hinge[2] + w * Math.sin(ang)];
    panel(sc, `door${i}`, [[hinge[0], 0.2, hinge[2]], [tip[0], 0.2, tip[2]], [tip[0], 2.05, tip[2]], [hinge[0], 2.05, hinge[2]]], st, zOf(sc, [(hinge[0] + tip[0]) / 2, 1.1, (hinge[2] + tip[2]) / 2]));
    if (i === 1) {
      sc.group('toilet', [{balls: [{p: [x0 + 0.7, 0.32, -2.55], r: 0.22}, {p: [x0 + 0.7, 0.32, -2.3], r: 0.2}, {p: [x0 + 0.7, 0.1, -2.5], r: 0.13}], fill: '#f7f6ee'}], {merged: true});
      box(sc, 'tank', [x0 + 0.7, 0.75, -2.86], [0.24, 0.22, 0.1], {top: '#ffffff', side: '#dcdcd2', front: '#f0f0e8'});
    }
  }
  // the sink and mirror on the right
  sc.group('sinkp', [{balls: [{p: [3.7, 0.05, -2.75], r: 0.1}, {p: [3.7, 0.75, -2.75], r: 0.09}], fill: '#f0f0e8'}], {merged: true});
  box(sc, 'sink', [3.7, 0.88, -2.72], [0.36, 0.1, 0.24], {top: '#ffffff', side: '#dcdcd2', front: '#f0f0e8'});
  panel(sc, 'mirror', [[3.3, 1.3, -2.98], [4.1, 1.3, -2.98], [4.1, 2.2, -2.98], [3.3, 2.2, -2.98]], '#bcd8e4', far + 0.1);
  // the bucket
  sc.group('bucket', [{balls: [{p: [2.7, 0.04, -2.3], r: 0.17}, {p: [2.7, 0.3, -2.3], r: 0.21}], fill: '#6f8fb0'}], {merged: true});
  // the rule painted on the wall: EVERY / SINGLE / DAY, each on its spoken word
  words.forEach((w, i) => {
    if (!w.pop) return;
    wallWord(sc, `rule${i}`, w.text, [1.25, 3.65 - i * 0.68, -2.97], [1, 0, 0], UP, 0.62, '#d9463a', mode, {pop: w.pop, z: far - 0.5 - i * 0.01, stroke: '#5a1a14'});
  });
  void f;
};
export const bathFloor = (v: View, wet: number) => {
  const out: React.ReactNode[] = [];
  for (let x = -5; x <= 5; x += 0.5) {
    const d = decalLine(v, `bx${x}`, [[x, 0.002, -3], [x, 0.002, 6]], 0.01, '#b9cfc4', 0.9);
    if (d) out.push(d);
  }
  for (let z = -3; z <= 6; z += 0.5) {
    const d = decalLine(v, `bz${z}`, [[-5, 0.002, z], [5, 0.002, z]], 0.01, '#b9cfc4', 0.9);
    if (d) out.push(d);
  }
  if (wet > 0) {
    const pts: V[] = Array.from({length: 14}, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      const rr = wet * (1 + 0.25 * Math.sin(i * 2.7));
      return [0.4 + Math.cos(a) * rr * 1.3, 0.003, 1.05 + Math.sin(a) * rr * 0.8] as V;
    });
    const d = decal(v, 'wet', pts, '#b9dce8', 0.75);
    if (d) out.push(d);
  }
  return out;
};

// ---------------------------------------------------------------- the dorm room: back wall z = -3 (x -3.6..4), left wall x = -3.6
export const DOOR_X = [1.6, 2.85] as const;
export const dorm = (sc: Scene, f: number, chalk: number, mode: FlashMode, showBar: boolean) => {
  const far = 60;
  panel(sc, 'dw-back', [[-3.6, 0, -3], [6, 0, -3], [6, 3.8, -3], [-3.6, 3.8, -3]], '#d9c9a4', far + 0.5);
  panel(sc, 'dw-wain', [[-3.6, 0, -2.99], [6, 0, -2.99], [6, 0.9, -2.99], [-3.6, 0.9, -2.99]], '#8a5a3a', far + 0.4, false);
  panel(sc, 'dw-left', [[-3.6, 0, -3], [-3.6, 0, 6], [-3.6, 3.8, 6], [-3.6, 3.8, -3]], '#cdbb93', far + 0.6);
  panel(sc, 'dw-lwain', [[-3.59, 0, -3], [-3.59, 0, 6], [-3.59, 0.9, 6], [-3.59, 0.9, -3]], '#7a4e32', far + 0.45, false);
  // the doorway (dark hall behind) and its frame
  panel(sc, 'dw-door', [[DOOR_X[0], 0, -2.98], [DOOR_X[1], 0, -2.98], [DOOR_X[1], 2.45, -2.98], [DOOR_X[0], 2.45, -2.98]], '#2a2320', far + 0.2);
  for (const [a, b] of [[[DOOR_X[0], 0], [DOOR_X[0], 2.5]], [[DOOR_X[1], 0], [DOOR_X[1], 2.5]], [[DOOR_X[0] - 0.05, 2.5], [DOOR_X[1] + 0.05, 2.5]]] as [number[], number[]][]) {
    line(sc, `df${a[0]}${a[1]}${b[1]}`, [[a[0], a[1], -2.97], [b[0], b[1], -2.97]], 0.08, '#5a3a24', far + 0.1);
  }
  // the window with autumn outside
  panel(sc, 'dw-win', [[-2.5, 1.35, -2.98], [-0.9, 1.35, -2.98], [-0.9, 2.65, -2.98], [-2.5, 2.65, -2.98]], '#a9cde0', far + 0.2);
  sc.group('dw-wtree', [{balls: [{p: [-1.4, 1.6, -2.97], r: 0.35}], fill: '#d08a3a', ink: null}], {z: far + 0.15});
  line(sc, 'dw-wm', [[-1.7, 1.35, -2.96], [-1.7, 2.65, -2.96]], 0.05, '#e9e4d8', far + 0.1);
  line(sc, 'dw-wm2', [[-2.5, 2.0, -2.96], [-0.9, 2.0, -2.96]], 0.05, '#e9e4d8', far + 0.1);
  // a pennant
  panel(sc, 'pennant', [[3.4, 2.9, -2.97], [3.4, 2.4, -2.97], [4.6, 2.65, -2.97]], '#3b5a86', far + 0.1);
  // the beds along the left wall
  for (const [i, z] of [[0, -1.9], [1, 1.6]] as [number, number][]) {
    box(sc, `bed${i}`, [-2.95, 0.22, z], [0.55, 0.22, 1.05], {top: '#6b4a2e', side: '#5a3a24', front: '#6b4a2e'});
    box(sc, `mat${i}`, [-2.95, 0.5, z], [0.52, 0.07, 1.0], {top: i ? '#7f5f9a' : '#5f7f4a', side: '#e9e4d8', front: '#e9e4d8'});
    sc.group(`pil${i}`, [{balls: [{p: [-2.95, 0.64, z - 0.75], r: 0.13}, {p: [-2.75, 0.64, z - 0.75], r: 0.12}, {p: [-3.15, 0.64, z - 0.75], r: 0.12}], fill: '#f7f6ee'}], {merged: true});
  }
  // the bench (along z) and, when nobody lifts it, the bar on the floor
  box(sc, 'bench', [0.8, 0.4, -0.4], [0.19, 0.05, 0.62], {top: '#8a2f2a', side: '#5e1f1c', front: '#6e2522'});
  for (const z of [-0.9, 0.1]) box(sc, `bleg${z}`, [0.8, 0.18, z], [0.16, 0.18, 0.04], {top: '#3b3b44', side: '#2b2b33', front: '#3b3b44'});
  if (showBar) barbell(sc, 'floorbar', [-1.6, 0.14, -2.4], 1.0, 1);
  // the chalk "17" (the roommate's age) on the wall next to the door
  if (chalk) wallWord(sc, 'chalk17', '17', [0.9, 1.95, -2.96], [1, 0, 0], UP, 0.95, '#f4f1e6', mode, {pop: chalk, z: far - 0.5, stroke: '#6f6450'});
  void f;
};
export const dormFloor = (v: View) => {
  const out: React.ReactNode[] = [];
  for (let z = -3; z <= 6; z += 0.36) {
    const d = decalLine(v, `pl${z.toFixed(2)}`, [[-3.6, 0.002, z], [6, 0.002, z]], 0.012, '#7f5530', 0.8);
    if (d) out.push(d);
  }
  const rug = decal(v, 'rug', [[-0.4, 0.003, -1.6], [2.2, 0.003, -1.6], [2.2, 0.003, 1.0], [-0.4, 0.003, 1.0]], '#9a4a3a', 0.85);
  if (rug) out.push(rug);
  return out;
};

// ---------------------------------------------------------------- props
// a barbell along x at c whose plates are BOOKS (the deal: reading for lifting); s scales it (kid space draws at 1/KS)
export const barbell = (sc: Scene, key: string, c: V, s: number, k: number) => {
  const hl = 0.85 * s * k;
  line(sc, `${key}-bar`, [add(c, [-hl, 0, 0]), add(c, [hl, 0, 0])], 0.035 * s * k, '#4a4c55');
  const books: [number, string, number][] = [[0.6, '#c8402f', 0.14], [0.68, '#3b5a86', 0.12], [0.75, '#e8b23a', 0.11]];
  for (const sx of [-1, 1]) {
    books.forEach(([x, col, hh], i) => {
      const p = add(c, [sx * x * s * k, 0, 0]);
      box(sc, `${key}-bk${sx}${i}`, p, [0.035 * s * k, hh * s * k, (hh + 0.03) * s * k], {top: '#f7f2e4', side: col, front: '#f7f2e4'});
    });
  }
};
// the suitcase hanging under the hand (real space; drawn in the main scene)
export const suitcase = (sc: Scene, p: V) => {
  box(sc, 'case', p, [0.07, 0.16, 0.24], {top: '#8a5a32', side: '#7a4a2a', front: '#6a3e22'});
  line(sc, 'case-h', [add(p, [0, 0.17, -0.06]), add(p, [0, 0.22, 0]), add(p, [0, 0.17, 0.06])], 0.025, '#3a2618');
  line(sc, 'case-s', [add(p, [0.075, -0.1, -0.24]), add(p, [0.075, -0.1, 0.24])], 0.02, '#c9a36a');
};
// the mop (real space): wooden handle and a head of grey strands
export const mop = (sc: Scene, key: string, top: V, head: V, f: number) => {
  line(sc, `${key}-h`, [top, head], 0.032, '#c9a36a');
  const d = norm(sub(head, top));
  const side = norm([d[2] || 0.0001, 0, -d[0]], [1, 0, 0]);
  const parts = [] as {line: V[]; w: number; c: string; taper: boolean}[];
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * 1.4;
    const wig = 0.03 * Math.sin(f * 0.6 + i);
    const tip = add(add(head, mul(d, 0.22)), add(mul(side, Math.sin(a) * 0.2 + wig), [0, 0, Math.cos(a) * 0.08 - 0.04]));
    parts.push({line: [add(head, mul(side, Math.sin(a) * 0.05)), add(lerpV(head, tip, 0.55), mul(side, wig)), tip], w: 0.05, c: i % 2 ? '#cfcac0' : '#b8b2a6', taper: true});
  }
  sc.group(`${key}-s`, [{balls: [{p: head, r: 0.06}], fill: '#9a948a'}, ...parts]);
};
const lerpV = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// the cardboard box of desk things: a plant and a photo frame poke out
export const cardBox = (sc: Scene, p: V, yaw: number) => {
  const c = Math.cos((yaw * Math.PI) / 180);
  void c;
  box(sc, 'cbox', p, [0.27, 0.16, 0.2], {top: '#8a6a3c', side: '#b8894c', front: '#c79a5b'});
  const z = sc.v.cam(p)[2];
  sc.group('cb-plant', [0, 1, 2].map((i) => ({balls: [{p: add(p, [-0.12 + 0.06 * i, 0.2 + 0.04 * i, -0.05]), r: 0.07 - 0.012 * i}], fill: ['#4f8f45', '#3f7a3a', '#5f9a4a'][i]})), {merged: true, z: z + 0.05});
  box(sc, 'cb-frame', add(p, [0.12, 0.2, -0.06]), [0.08, 0.1, 0.012], {top: '#2b2b33', side: '#2b2b33', front: '#e9e4d8'}, 0.04);
};
// an open book (real space): two pages and a cover; flipped = upside down (the roommate's first try)
export const book = (sc: Scene, key: string, p: V, faceDir: V, flipped: boolean) => {
  const n = norm(faceDir);
  const side = norm([n[2], 0, -n[0]], [1, 0, 0]);
  const up: V = [0, 1, 0];
  const w = 0.16;
  const h = 0.22;
  const page = (sg: number) => [add(p, mul(side, 0)), add(p, mul(side, sg * w)), add(add(p, mul(side, sg * w)), mul(up, h)), add(p, mul(up, h))].map((q) => add(q, mul(up, -h / 2)));
  const z = sc.v.cam(p)[2];
  panel(sc, `${key}-c`, [add(p, add(mul(side, -w - 0.02), [0, -h / 2 - 0.02, 0])), add(p, add(mul(side, w + 0.02), [0, -h / 2 - 0.02, 0])), add(p, add(mul(side, w + 0.02), [0, h / 2 + 0.02, 0])), add(p, add(mul(side, -w - 0.02), [0, h / 2 + 0.02, 0]))].map((q) => add(q, mul(n, -0.01))), '#c8402f', z + 0.01);
  panel(sc, `${key}-p1`, page(-1), '#f7f2e4', z);
  panel(sc, `${key}-p2`, page(1), '#f7f2e4', z - 0.001);
  // text lines on the pages (upside down = the title block at the bottom)
  for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) {
    const y = (flipped ? -1 : 1) * (0.07 - i * 0.04);
    const a = add(add(p, mul(side, sg * 0.03)), [0, y, 0]);
    const b = add(add(p, mul(side, sg * (i === 0 ? 0.09 : 0.13))), [0, y, 0]);
    line(sc, `${key}-t${sg}${i}`, [add(a, mul(n, 0.005)), add(b, mul(n, 0.005))], i === 0 ? 0.018 : 0.009, '#6a6458', z - 0.005);
  }
};

// ---------------------------------------------------------------- character details
// the kid's bowl cut: hair round the top and back, a straight fringe above the eyes (HumanLook.hat)
export const bowlCut = (sc: Scene, j: J, col: (c: string) => string) => {
  const {head: h, hf, hu, hs} = j;
  const hz = sc.v.cam(h)[2];
  const front = sc.facing(h, hf, -0.2);
  sc.group('you-hair', [{balls: [{p: add(h, add(mul(hu, 0.08), mul(hf, -0.07))), r: 0.255}, {p: add(h, add(mul(hu, -0.04), mul(hf, -0.12))), r: 0.22}], fill: col('#1d1a1c')}], {z: front ? hz + 0.06 : hz - 0.06});
  if (front) {
    const pts: V[] = [-1, -0.5, 0, 0.5, 1].map((u) => add(h, add(add(mul(hf, 0.15 - 0.05 * u * u), mul(hu, 0.215)), mul(hs, u * 0.155))));
    sc.group('you-fringe', [{line: pts, w: 0.05, c: col('#1d1a1c')}], {z: hz - 0.3});
  }
};
// the leather jacket: lapels, a zip line, a shine on the shoulder
export const jacket = (sc: Scene, id: string, j: J, flashMode: FlashMode) => {
  if (flashMode !== 'normal') return;
  const z = sc.v.cam(j.chest)[2];
  if (sc.facing(j.chest, j.fwd, 0)) {
    const nk = add(j.chest, add(mul(j.u, 0.04), mul(j.fwd, 0.17)));
    for (const sg of [-1, 1]) sc.group(`${id}-lapel${sg}`, [{line: [add(nk, mul(j.side, 0.09 * sg)), add(add(nk, mul(j.side, 0.15 * sg)), add(mul(j.u, -0.18), mul(j.fwd, 0.04))), add(add(nk, mul(j.side, 0.05 * sg)), add(mul(j.u, -0.34), mul(j.fwd, 0.06)))], w: 0.03, c: '#4d4954'}], {z: z - 0.25});
    sc.group(`${id}-zip`, [{line: [add(nk, add(mul(j.u, -0.32), mul(j.fwd, 0.07))), add(j.pelvis, add(mul(j.u, 0.1), mul(j.fwd, 0.2)))], w: 0.014, c: '#8d8996'}], {z: z - 0.26});
    sc.group(`${id}-tee`, [{balls: [{p: add(nk, add(mul(j.u, -0.06), mul(j.fwd, 0.02))), r: 0.045}], fill: '#3a3840', wMul: 0.5}], {z: z - 0.24});
  }
  const shp = add(j.shR, add(mul(j.u, 0.06), mul(j.fwd, 0.03)));
  sc.group(`${id}-shine`, [{line: [add(shp, mul(j.side, -0.06)), add(shp, mul(j.side, 0.03))], w: 0.03, c: '#6f6a78', taper: true} as never], {z: sc.v.cam(shp)[2] - 0.1});
};
// the roommate's tattoos (forearms and upper arms) and two knife scars on the cheek
export const roommateMarks = (sc: Scene, j: J, flashMode: FlashMode) => {
  if (flashMode !== 'normal') return;
  const ink = '#2f6f8a';
  for (const s of ['L', 'R'] as const) {
    const sh = j[`sh${s}`];
    const el = j[`el${s}`];
    const ha = j[`ha${s}`];
    const out = s === 'R' ? j.side : mul(j.side, -1);
    if (!sc.facing(lerpV(sh, el, 0.5), add(out, mul(j.fwd, 0.6)), -0.3)) continue;
    const a = lerpV(sh, el, 0.45);
    const b = lerpV(sh, el, 0.8);
    const lift = (p: V) => add(p, add(mul(out, 0.058), mul(j.fwd, 0.04)));
    sc.group(`rm-tat${s}`, [
      {line: [lift(a), lift(lerpV(a, b, 0.5)), lift(b)].map((p, i) => add(p, mul(j.fwd, i === 1 ? 0.03 : 0))), w: 0.022, c: ink, taper: true},
      {balls: [{p: lift(lerpV(a, b, 0.5)), r: 0.028}], fill: '#c8402f', wMul: 0.4},
    ], {z: sc.v.cam(a)[2] - 0.08});
    const fa = lerpV(el, ha, 0.35);
    const fb = lerpV(el, ha, 0.75);
    const lift2 = (p: V) => add(p, add(mul(out, 0.045), mul(j.fwd, 0.035)));
    sc.group(`rm-tatf${s}`, [{line: [lift2(fa), lift2(lerpV(fa, fb, 0.5)), lift2(fb)], w: 0.016, c: ink, taper: true}], {z: sc.v.cam(fa)[2] - 0.08});
  }
  const {head: h, hf, hu, hs} = j;
  const cheek = add(h, add(add(mul(hf, 0.2), mul(hu, -0.08)), mul(hs, 0.13)));
  if (sc.facing(cheek, norm(add(hf, mul(hs, 0.6))), -0.1)) {
    for (const o of [0, 0.045]) sc.group(`rm-scar${o}`, [{line: [add(cheek, add(mul(hu, 0.06 + o), mul(hs, -0.03))), add(cheek, add(mul(hu, -0.05 + o), mul(hs, 0.04)))], w: 0.016, c: '#b05a4a', taper: true}], {z: sc.v.cam(cheek)[2] - 0.12});
  }
  void inkW;
};
