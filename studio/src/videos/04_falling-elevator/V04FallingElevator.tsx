// Can jumping save you in a falling elevator? (video 04): drawing. "You" and the 1854 cast are ball hulls (drawHuman);
// the shaft, the cut-away car and the exhibition hall are 3D; impacts x-ray the frame; captions are one word, hero
// words stand in the world.
import React from 'react';
import {AbsoluteFill, Audio, random, staticFile, useCurrentFrame} from 'remotion';
import {J, V, View, add, lerp3, makeView, mul} from '../../lib/rig/core';
import {Groups, INK, Part, Scene, groundCircle} from '../../lib/rig/Draw';
import {Backdrop, Caption, FlashMode, Hero, HumanLook, Shadow, Sky, drawHuman, drawSkeleton, groundStroke, heroWord, loadTitan, mixHex, recolor} from '../../lib/rig/kit';
import {Bed, Cue, Cues, fadeIn, fadeOut, makeMix} from '../../lib/rig/sound';
import {
  CABLE_X, CAR, CROWD, capY, N, PLAT_Y, W, WORDS, actorVisible, brakeAt, cableSnap, camAt, carDip, carSquash, carY, crowdJ, flashAt,
  hallShot, otisJ, platY, ropeCut, scrollAt, shotAt, sim, speedAt, youJ,
} from './anim';

export const V04FallingElevator_FRAMES = N;
loadTitan();
const DIR = 'videos/04_falling-elevator';

// ---------------------------------------------------------------- looks
const officeHair = (sc: Scene, j: J, col: (c: string) => string) => {
  const {head: h, hf, hu} = j;
  const hz = sc.v.cam(h)[2];
  sc.group('you-hair', [{balls: [{p: add(h, add(mul(hu, 0.07), mul(hf, -0.08))), r: 0.24}, {p: add(h, add(mul(hu, 0.16), mul(hf, 0.06))), r: 0.15}], fill: col('#4a2e1c')}], {z: sc.facing(h, hf, -0.2) ? hz + 0.05 : hz - 0.05});
  // the tie, only when the chest faces the camera
  const top = add(add(j.chest, mul(j.u, 0.02)), mul(j.fwd, 0.2));
  if (sc.facing(top, j.fwd, 0.05)) {
    const bot = add(add(j.chest, mul(j.u, -0.3)), mul(j.fwd, 0.19));
    sc.group('you-tie', [{line: [top, lerp3(top, bot, 0.5), bot], w: 0.075, taper: true, c: col('#2a3a6a')}], {z: sc.v.cam(top)[2] - 0.12});
  }
};
const YOU_L: HumanLook = {skin: '#f1b98e', skinDark: '#d9946a', shirt: '#a9d6f2', pants: '#3d4652', shoes: '#2a2220', hair: '#4a2e1c', sleeves: 'long', hat: officeHair};
const topHat = (key: string, crown: string) => (sc: Scene, j: J, col: (c: string) => string) => {
  const {head: h, hf, hu, hs} = j;
  const brim: V[] = [-1, 1].flatMap((a) => [-1, 1].map((b) => add(h, add(mul(hu, 0.2), add(mul(hs, 0.27 * a), mul(hf, 0.24 * b))))));
  sc.group(`${key}-brim`, [{balls: brim.map((p) => ({p, r: 0.05})), fill: col(crown)}], {zBias: 0.02});
  sc.group(`${key}-crown`, [{balls: [{p: add(h, mul(hu, 0.3)), r: 0.18}, {p: add(h, mul(hu, 0.58)), r: 0.18}], fill: col(crown)}, {line: [add(add(h, mul(hu, 0.34)), mul(hs, -0.18)), add(add(add(h, mul(hu, 0.33)), mul(hf, 0.19)), mul(hs, 0)), add(add(h, mul(hu, 0.34)), mul(hs, 0.18))], w: 0.05, c: '#6b2a2a'}], {zBias: 0.01});
};
const OTIS_L: HumanLook = {skin: '#eab48f', skinDark: '#c98d68', shirt: '#33302e', pants: '#4a4036', shoes: '#1d1714', hair: '#6d5a48', mustache: '#cfc8bb', sleeves: 'long', hat: topHat('otis', '#1f1b1a')};
const CROWD_L: HumanLook[] = [
  {skin: '#eab48f', skinDark: '#c98d68', shirt: '#6b4a3a', pants: '#3a3430', shoes: '#1d1714', hair: '#3a2a1d', sleeves: 'long', hat: topHat('c0', '#3a2f28')},
  {skin: '#d9a07a', skinDark: '#b77c58', shirt: '#7c3b3b', pants: '#2d2a33', shoes: '#1d1714', hair: '#2a1d16', sleeves: 'long', mustache: '#2a1d16'},
  {skin: '#f1c4a0', skinDark: '#d9a07a', shirt: '#4d5a3a', pants: '#3a3430', shoes: '#1d1714', hair: '#8a5a2e', sleeves: 'long',
    hat: (sc, j, col) => sc.group('c2-cap', [{balls: [{p: add(j.head, add(mul(j.hu, 0.14), mul(j.hf, -0.02))), r: 0.25}, {p: add(j.head, add(mul(j.hu, 0.13), mul(j.hf, 0.2))), r: 0.12}], fill: col('#5a4a3a')}], {zBias: 0.02})},
];

const HALL: Sky = {top: '#5e4a35', mid: '#a7865a', horizon: '#dcc596', groundFar: '#a88558', groundNear: '#7d5c3a'};
const SHAFT = {wall: '#1d2b33', side: '#26383f', sill: '#3d545d', mark: '#c9d4d8', rail: '#8a9aa3', bracket: '#55666e', cable: '#b7c3c9'};
const CARC = {back: '#f4e6c4', side: '#e7d3a4', floor: '#7b5a36', ceil: '#fff3d6', outer: '#b08a3e', under: '#4a3a24', trim: '#d9b35a'};

const HEROES: Hero[] = [
  {text: '60 MPH', from: W.sixty, to: 339, at: [0, 3.35, 0.4], size: 0.85, fill: '#ffd84a'},
  {text: '-10', from: W.ten2, to: W.you2, at: [-0.15, 1.5, -1.1], size: 0.7, fill: '#ffd84a'},
  {text: '50', from: W.fifty, to: W.better, at: [-0.5, 1.85, -1.15], size: 0.8, fill: '#ff5b4d'},
  {text: '1854', from: W.y1854, to: W.cut - 3, at: [-0.3, 1.0, -0.7], size: 0.9, fill: '#ffd84a'},
];
const CAP_COLORS: Record<string, string> = {'NOPE.': '#ff5b4d', '10': '#ffd84a', '60': '#ffd84a', '10.': '#ffd84a', '50.': '#ff5b4d', '1854,': '#ffd84a', 'FLAT.': '#9fe0ff', 'FALL.': '#9fe0ff'};

// ---------------------------------------------------------------- sound (filled in phase 4)
const MIX = makeMix(['voice', 'bed', 'whooshes', 'impacts', 'comedy'] as const);
export const V04FallingElevatorMix = MIX.schema;
export const V04FallingElevatorMixDefault = MIX.defaults;
type Mix = typeof MIX.defaults;
const HAS_VO = true;
const PK: Record<string, number> = {chop: 0.06, clank: 0.1, clunk: 0.11, crack: 0.16, crash: 0.09, creak: 0.14, ding: 0.1, gasp: 0.18, scream: 0.08, screech: 0.17, snap: 0.22, swoosh: 0.15, swoosh2: 0.09, thud: 0.14, whoosh: 0.35};
const cue = (f: number, file: string, vol: number, layer: string, max?: number): Cue => [f, file, PK[file] ?? 0, vol, layer, max];
// a swoosh on the cuts (soft: real air, not cartoon)
const CUTS = [W.just, W.right, W.fall, 339, W.better, W.but, W.snap, 757, W.front, W.it];
const L0 = sim.landings[0]?.f ?? 225;
const L1 = sim.landings[1]?.f ?? 414;
const snapAt = (f: number, v = 1): Cue[] => [cue(f, 'snap', 0.75 * v, 'impacts'), cue(f, 'crack', 0.55 * v, 'impacts')];
const CUES: Cue[] = [
  ...CUTS.map((f, i) => cue(f, i % 2 ? 'swoosh2' : 'swoosh', 0.3, 'whooshes')),
  // A: the snap, the drop, a yelp in the gap after the question
  cue(W.falling - 14, 'creak', 0.5, 'impacts'), ...snapAt(W.falling, 1.1), cue(W.falling + 2, 'whoosh', 0.45, 'whooshes'), cue(71, 'scream', 0.3, 'comedy', 36),
  // B-D: the imagined hop and the soft arrival
  cue(W.second, 'swoosh2', 0.4, 'whooshes'), cue(W.land + 6, 'ding', 0.42, 'comedy'),
  // E: NOPE, the real crash
  cue(W.nope - 1, 'crash', 0.75, 'impacts'), cue(W.nope - 1, 'clank', 0.45, 'impacts'), cue(L0, 'thud', 0.7, 'impacts'),
  // F: the ride; the hero number
  cue(W.sixty, 'clunk', 0.6, 'comedy'),
  // G-H: the great jump, the still-hit
  cue(W.jump, 'swoosh', 0.45, 'whooshes'), cue(W.ten2, 'clunk', 0.5, 'comedy'),
  cue(W.hit, 'crash', 0.85, 'impacts'), cue(W.hit, 'clank', 0.5, 'impacts'), cue(L1, 'thud', 0.8, 'impacts'), cue(W.fifty, 'clunk', 0.55, 'comedy'),
  // I: flat on his back
  cue(W.lie + 9, 'thud', 0.75, 'impacts'),
  // J-K: the strain, then three cables go one by one, the last one holds (creak)
  cue(W.cables + 4, 'creak', 0.45, 'impacts'), ...snapAt(W.any, 0.9), ...snapAt(W.one + 4, 0.9), ...snapAt(W.hold, 0.9), cue(W.car, 'creak', 0.55, 'impacts'),
  // L: the last cable, the drop, the brakes bite the rails
  ...snapAt(W.all, 1.0), cue(W.all + 2, 'whoosh', 0.4, 'whooshes'), cue(W.grab - 2, 'screech', 0.8, 'impacts'), cue(W.grab, 'clank', 0.8, 'impacts'),
  // 1854: the axe, the gasp, the pawls catch; the button
  cue(W.y1854, 'clunk', 0.45, 'comedy'), cue(ropeCut, 'chop', 0.9, 'impacts'), cue(ropeCut + 6, 'clunk', 0.9, 'impacts'), cue(ropeCut + 7, 'clank', 0.35, 'impacts'), cue(ropeCut + 3, 'gasp', 0.6, 'comedy'),
  cue(W.fall2 + 8, 'ding', 0.5, 'comedy'),
];
// beds: the car's hum under every shaft shot, rushing air while the car falls, a murmuring hall in 1854
const fallAir = (f: number) => Math.min(1, Math.max(0, (speedAt(f) - 0.1) / 0.5));
const BEDS: {file: string; from: number; to: number; vol: number; shape?: (f: number) => number}[] = [
  {file: 'bed_hum', from: 0, to: 757, vol: 0.55},
  {file: 'bed_wind', from: 0, to: 757, vol: 0.75, shape: fallAir},
  {file: 'bed_crowd', from: 757, to: N, vol: 0.7, shape: (f) => (f >= ropeCut && f < ropeCut + 40 ? 0.35 : 1)},
];
void cue;

// ---------------------------------------------------------------- 3D polygons (clipped at the camera plane)
const NEAR = 0.25;
const polyPath = (v: View, pts: V[]): string | null => {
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
const inkW = (v: View, p: V, k = 1) => Math.max(1.5, Math.min(9, (0.03 * v.f) / Math.max(0.3, v.cam(p)[2]))) * k;
// a flat panel into the depth sort
const panel = (sc: Scene, key: string, pts: V[], fill: string, z: number, ink = true) => {
  const d = polyPath(sc.v, pts);
  if (!d) return;
  const c = pts.reduce((a, b) => add(a, mul(b, 1 / pts.length)), [0, 0, 0] as V);
  sc.raw(key, z, <path d={d} fill={fill} stroke={ink ? INK : 'none'} strokeWidth={inkW(sc.v, c, 1.4)} strokeLinejoin="round" />);
};
const line = (sc: Scene, key: string, pts: V[], w: number, c: string, z?: number) => sc.group(key, [{line: pts, w, c, taper: true}], z === undefined ? {} : {z});

// ---------------------------------------------------------------- the shaft (scrolls past the car)
const FLOOR_H = 6;
const shaftFloorY = (f: number, k: number) => {
  // floor k (label 10 - k) relative to the car; in F floor "10" passes the car on the word "ten"
  const {id} = shotAt(f);
  const base = id === 'F' ? scrollAt(f) - scrollAt(W.ten) + 1.2 : scrollAt(f) + 1.2;
  return base - FLOOR_H * k;
};
const drawShaft = (sc: Scene, f: number, pit: boolean) => {
  const v = sc.v;
  const far = (p: V) => v.cam(p)[2] + 200;
  const X = 2.4;
  const Z0 = -1.9;
  const Z1 = 14;
  const s = scrollAt(f);
  panel(sc, 'sh-back', [[-X, -60, Z0], [X, -60, Z0], [X, 60, Z0], [-X, 60, Z0]], SHAFT.wall, far([0, 0, Z0]) + 30, false);
  for (const sg of [-1, 1]) panel(sc, `sh-side${sg}`, [[sg * X, -60, Z0], [sg * X, -60, Z1], [sg * X, 60, Z1], [sg * X, 60, Z0]], SHAFT.side, far([sg * X, 0, 3]) + 20, false);
  // floor sills, landing-door outlines on the side walls and the painted floor numbers
  const fid = shotAt(f).id;
  for (let k = -2; k < 14; k++) {
    const y = shaftFloorY(f, k);
    if (y < -14 || y > 18) continue;
    line(sc, `sh-sill${k}`, [[-X, y, Z0 + 0.01], [X, y, Z0 + 0.01]], 0.09, SHAFT.sill, far([0, y, Z0]) + 10);
    for (const sg of [-1, 1]) {
      line(sc, `sh-sillS${k}${sg}`, [[sg * X, y, Z0], [sg * X, y, Z1]], 0.09, SHAFT.sill, far([sg * X, y, 2]) + 10);
      line(sc, `sh-door${k}${sg}`, [[sg * (X - 0.01), y, 1.6], [sg * (X - 0.01), y + 2.3, 1.6], [sg * (X - 0.01), y + 2.3, 3.2], [sg * (X - 0.01), y, 3.2]], 0.05, SHAFT.sill, far([sg * X, y, 2.4]) + 9);
    }
    const label = fid === 'F' || fid === 'A' ? 10 - k : 3 - k;
    if (label >= 1 && label <= 12 && !pit) {
      for (const sg of [-1, 1]) {
        const p: V = [sg * 1.85, y + 1.3, Z0 + 0.02];
        const q = v.proj(p);
        if (q.z < 0.5) continue;
        const fs = (0.75 * v.f) / q.z;
        sc.raw(`sh-num${k}${sg}`, far(p) + 5, <text x={q.x} y={q.y} textAnchor="middle" style={{fontFamily: 'Titan One', fontSize: fs}} fill={SHAFT.mark} opacity={0.75}>{label}</text>);
      }
    }
  }
  // the two guide rails beside the car, with brackets that streak past
  for (const sg of [-1, 1]) {
    line(sc, `sh-rail${sg}`, [[sg * 1.45, -40, 0], [sg * 1.45, 40, 0]], 0.09, SHAFT.rail, far([sg * 1.45, 0, 0]) - 150);
    for (let b = -10; b < 12; b++) {
      const y = ((b * 2.2 + s) % 44 + 44) % 44 - 20;
      line(sc, `sh-br${sg}${b}`, [[sg * 1.45, y, 0], [sg * 2.4, y, 0]], 0.07, SHAFT.bracket, far([sg * 1.9, y, 0]) - 140);
    }
  }
  // speed streaks on the walls while falling fast
  const sp = speedAt(f);
  if (sp > 0.25) {
    for (let i = 0; i < 14; i++) {
      const x = (random(`stx${i}`) - 0.5) * 4.6;
      const y0 = ((random(`sty${i}`) * 30 + s * 1.0) % 30) - 12;
      const z = random(`stz${i}`) < 0.5 ? Z0 + 0.03 : 0;
      const xx = z === 0 ? (x < 0 ? -2.38 : 2.38) : x;
      const zz = z === 0 ? -1.5 + random(`stw${i}`) * 6 : Z0 + 0.03;
      line(sc, `sh-st${i}`, [[xx, y0, zz], [xx, y0 + Math.min(5, sp * 5), zz]], 0.05, '#9fb0b8', far([xx, y0, zz]) + 2);
    }
  }
  if (pit) {
    // the pit: floor with hazard stripes, two buffer springs under the car
    const py = -1.3;
    panel(sc, 'pit-floor', [[-X, py, Z0], [X, py, Z0], [X, py, Z1], [-X, py, Z1]], '#151f24', far([0, py, 2]) + 5, false);
    for (let i = 0; i < 9; i++) {
      const x = -2.2 + i * 0.55;
      panel(sc, `pit-haz${i}`, [[x, py + 0.01, 1.9], [x + 0.25, py + 0.01, 1.9], [x + 0.45, py + 0.01, 2.3], [x + 0.2, py + 0.01, 2.3]], '#e8b63a', far([x, py, 2.1]) + 4, false);
    }
    const top = -0.12 + (carY(f) > 0 ? 0 : (1 - carSquash(f)) * -0.8);
    for (const sg of [-1, 1]) {
      const x = sg * 0.65;
      const coils: V[] = [];
      for (let c = 0; c <= 24; c++) {
        const a = (c / 24) * Math.PI * 10;
        coils.push([x + Math.cos(a) * 0.16, py + ((top - py) * c) / 24, Math.sin(a) * 0.16]);
      }
      sc.group(`pit-spring${sg}`, [{line: coils, w: 0.045, c: '#c9c2a8'}, {balls: [{p: [x - 0.2, top, 0], r: 0.05}, {p: [x + 0.2, top, 0], r: 0.05}], fill: '#55666e'}]);
    }
  }
};

// ---------------------------------------------------------------- the cut-away car (open at +z)
const drawCar = (sc: Scene, f: number, y0: number, sq: number, near: number) => {
  const v = sc.v;
  const {w, d} = CAR;
  const h = CAR.h * sq;
  const P = (x: number, y: number, z: number): V => [x * (sq < 1 ? 1 + (1 - sq) * 0.5 : 1), y0 + y * sq, z];
  const cp = v.pos;
  const behind = (p: V) => v.cam(p)[2] + 60;
  // a panel seen from outside covers the actor (it is between him and the camera); from inside it is behind him
  const out = (o: boolean, p: V) => (o ? near - 0.6 : behind(p));
  const yc = cp[1] - y0;
  panel(sc, 'car-back', [P(-w, 0, -d), P(w, 0, -d), P(w, h / sq, -d), P(-w, h / sq, -d)], CARC.back, behind(P(0, 1, -d)) + 3);
  for (const sg of [-1, 1]) {
    const o = sg * cp[0] > w;
    panel(sc, `car-side${sg}`, [P(sg * w, 0, -d), P(sg * w, 0, d), P(sg * w, h / sq, d), P(sg * w, h / sq, -d)], o ? CARC.outer : sg < 0 ? CARC.side : mixHex(CARC.side, '#8a6a3c', 0.12), out(o, P(sg * w, 1, 0)) + 2);
  }
  const below = yc < 0;
  panel(sc, 'car-floor', [P(-w, 0, -d), P(w, 0, -d), P(w, 0, d), P(-w, 0, d)], below ? CARC.under : CARC.floor, out(below, P(0, 0, 0)) + 1);
  const above = yc > h;
  if (shotAt(f).id !== 'I') panel(sc, 'car-ceil', [P(-w, h / sq, -d), P(w, h / sq, -d), P(w, h / sq, d), P(-w, h / sq, d)], above ? CARC.outer : CARC.ceil, out(above, P(0, h / sq, 0)) + 1);
  if (!below && !above) {
    // inside details: the floor indicator over the back wall, a handrail, the ceiling light, floor tiles
    const ind = P(0, 2.08, -d + 0.01);
    panel(sc, 'car-ind', [P(-0.32, 1.92, -d + 0.01), P(0.32, 1.92, -d + 0.01), P(0.32, 2.24, -d + 0.01), P(-0.32, 2.24, -d + 0.01)], '#20262b', behind(ind) + 2.5);
    const q = v.proj(add(ind, [0, -0.11, 0]));
    const fid = shotAt(f).id;
    const fl = fid === 'F' ? Math.max(1, Math.min(10, 10 - Math.floor((scrollAt(f) - scrollAt(W.ten)) / FLOOR_H))) : fid === 'A' ? Math.max(1, 10 - Math.floor(scrollAt(f) / FLOOR_H)) : speedAt(f) > 0.2 ? Math.max(1, 9 - Math.floor(f / 6) % 9) : 1;
    if (q.z > 0.4) sc.raw('car-indnum', behind(ind) + 2.4, <text x={q.x} y={q.y} textAnchor="middle" style={{fontFamily: 'Titan One', fontSize: (0.26 * v.f) / q.z}} fill={speedAt(f) > 0.2 ? '#ff5b4d' : '#ffd84a'}>{speedAt(f) > 0.2 ? `▼${fl}` : `${fl}`}</text>);
    line(sc, 'car-rail', [P(-w + 0.05, 0.95, -d + 0.07), P(w - 0.05, 0.95, -d + 0.07)], 0.06, '#c9a24a', behind(P(0, 1, -d)) + 2);
    for (let i = 1; i < 4; i++) line(sc, `car-tile${i}`, [P(-w, 0.005, -d + i * 0.6), P(w, 0.005, -d + i * 0.6)], 0.025, '#6a4c2c', out(false, P(0, 0, 0)) + 0.9);
    if (fid !== 'I') panel(sc, 'car-light', [P(-0.5, h / sq - 0.01, -0.3), P(0.5, h / sq - 0.01, -0.3), P(0.5, h / sq - 0.01, 0.3), P(-0.5, h / sq - 0.01, 0.3)], '#fffbe9', out(false, P(0, h / sq, 0)) + 0.9);
  }
  if (!below) {
    const jj = youJ(f);
    const lift = Math.min(jj.anL[1], jj.anR[1]) - y0;
    const c: V = [jj.pelvis[0], y0 + 0.004, jj.pelvis[2]];
    const dd = groundCircle(v, c, 0.38 * (1 - Math.min(0.4, lift * 0.5)), 18);
    if (dd && actorVisible(f) && shotAt(f).id !== 'I') sc.raw('car-shadow', behind(P(0, 0, 0)) + 0.8, <path d={dd} fill="#3a2716" opacity={0.45 - Math.min(0.25, lift * 0.4)} />);
  }
  // the front trim of the cut-away (brass edges); in front of the actor only along the edges
  const tr = (a: V, b: V, key: string) => sc.group(key, [{line: [a, b], w: 0.07, c: CARC.trim}], {z: Math.min(v.cam(a)[2], v.cam(b)[2])});
  tr(P(-w, 0, d), P(w, 0, d), 'car-trimB');
  if (shotAt(f).id !== 'I') tr(P(-w, h / sq, d), P(w, h / sq, d), 'car-trimT');
  tr(P(-w, 0, d), P(-w, h / sq, d), 'car-trimL');
  tr(P(w, 0, d), P(w, h / sq, d), 'car-trimR');
  // guide shoes / brake shoes on both sides at the rails
  const bk = brakeAt(f);
  for (const sg of [-1, 1]) {
    for (const yy of [0.2, h / sq - 0.2]) {
      const c = P(sg * (w + 0.12 + 0.04 * bk), yy, 0);
      sc.group(`car-shoe${sg}${yy > 1 ? 't' : 'b'}`, [{balls: [{p: add(c, [0, -0.1, -0.12]), r: 0.06}, {p: add(c, [0, 0.1, 0.12]), r: 0.06}, {p: add(c, [0, -0.1, 0.12]), r: 0.06}, {p: add(c, [0, 0.1, -0.12]), r: 0.06}], fill: bk > 0.5 ? '#ff9a3a' : '#3a3f44'}]);
    }
  }
  // the crosshead on the roof (behind the ceiling when seen from under it)
  if (shotAt(f).id !== 'I') sc.group('car-cross', [{balls: [{p: P(-0.75, h / sq + 0.12, 0), r: 0.09}, {p: P(0.75, h / sq + 0.12, 0), r: 0.09}], fill: '#3a3f44'}], above ? {} : {z: behind(P(0, h / sq, 0)) + 1.5});
  // the sliding doors, pushed open at both sides of the front: it reads as an elevator, not a box
  for (const sg of [-1, 1]) {
    const x0 = sg * w;
    const x1 = sg * (w - 0.42);
    panel(sc, `car-door${sg}`, [P(x0, 0, d + 0.02), P(x1, 0, d + 0.02), P(x1, h / sq, d + 0.02), P(x0, h / sq, d + 0.02)], '#a7b3ba', near - 0.7);
    line(sc, `car-doorln${sg}`, [P(x1 + sg * 0.12, 0.1, d + 0.03), P(x1 + sg * 0.12, h / sq - 0.1, d + 0.03)], 0.025, '#7d8a91', near - 0.75);
  }
  // call buttons on the right door
  sc.group('car-btn', [{balls: [{p: P(w - 0.2, 1.15, d + 0.05), r: 0.045}], fill: '#ffd84a'}, {balls: [{p: P(w - 0.2, 1.3, d + 0.05), r: 0.045}], fill: '#f2f0ea'}], {z: near - 0.8});
};

// cables: intact ones run up out of the shaft; snapped ones leave a whipping stub, the top end flies up
const drawCables = (sc: Scene, f: number, y0: number) => {
  if (shotAt(f).id === 'I') return;
  const snaps = cableSnap(f);
  const top = y0 + CAR.h + 0.15;
  const under = sc.v.pos[1] < top - 0.1;
  const zc = (p: V) => (under ? sc.v.cam(p)[2] + 61.5 : undefined);
  CABLE_X.forEach((x, i) => {
    const s = snaps[i];
    const k = f - s;
    if (s === Infinity || k < 0) {
      line(sc, `cab${i}`, [[x, top, 0], [x, top + 70, 0]], 0.06, SHAFT.cable, zc([x, top + 3, 0]));
      return;
    }
    const age = Math.min(k, 30);
    const whip = Math.exp(-age / 10);
    const stub: V[] = Array.from({length: 7}, (_, q) => {
      const t = q / 6;
      const bend = Math.sin(t * 3 + f * 0.9 + i) * 0.35 * t * (0.3 + whip);
      return [x + bend, top + t * (0.9 + 0.3 * whip), Math.cos(t * 2 + i) * 0.15 * t];
    });
    line(sc, `cab${i}-stub`, stub, 0.05, SHAFT.cable, zc(stub[3]));
    if (k < 40) {
      const up = top + 1.6 + 0.12 * k * k;
      line(sc, `cab${i}-top`, [[x + 0.2 * Math.sin(k + i), up, 0], [x, up + 70, 0]], 0.05, SHAFT.cable);
    }
    if (k >= 0 && k < 8) sparks(sc, `cab${i}`, [x, top + 1.2, 0], k, 9, 0.6);
  });
};
const sparks = (sc: Scene, key: string, at: V, k: number, n: number, spd: number) => {
  for (let i = 0; i < n; i++) {
    const a = random(`${key}a${i}`) * Math.PI * 2;
    const e = random(`${key}e${i}`) * 0.8 + 0.2;
    const dir: V = [Math.cos(a) * e, (random(`${key}u${i}`) - 0.3) * 1.2, Math.sin(a) * e * 0.6];
    const t = k + random(`${key}t${i}`) * 2;
    const p = add(at, add(mul(dir, spd * t * 0.35), [0, -0.02 * t * t, 0]));
    const q = add(p, mul(dir, -0.18));
    sc.group(`${key}-sp${i}`, [{line: [q, p], w: 0.035, c: i % 3 ? '#ffd84a' : '#fff4c2', taper: true}], {zBias: -0.2});
  }
};

// ---------------------------------------------------------------- 1854: the exhibition hall
const drawHall = (sc: Scene, f: number) => {
  const py = platY(f);
  // guide posts with ratchet teeth, the top beam and the pulley
  for (const sg of [-1, 1]) {
    sc.group(`hall-post${sg}`, [{balls: [{p: [sg * 1.5, 0, 0], r: 0.13}, {p: [sg * 1.5, 8.6, 0], r: 0.12}], fill: '#7a5232'}]);
    const teeth: Part[] = [];
    for (let i = 0; i < 30; i++) teeth.push({line: [[sg * 1.38, 0.4 + i * 0.27, 0.06], [sg * 1.33, 0.52 + i * 0.27, 0.06]], w: 0.035, c: '#3a2618'});
    sc.group(`hall-teeth${sg}`, teeth, {zBias: -0.05});
  }
  sc.group('hall-beam', [{balls: [{p: [-1.8, 8.7, 0], r: 0.15}, {p: [1.8, 8.7, 0], r: 0.15}], fill: '#6b4628'}]);
  sc.group('hall-pulley', [{balls: Array.from({length: 8}, (_, i) => ({p: [Math.cos(i * 0.785) * 0.28, 8.35 + Math.sin(i * 0.785) * 0.28, 0.05] as V, r: 0.05})), fill: '#55606a'}], {zBias: -0.02});
  // platform deck and its frame (uprights, the spring bar the rope pulls on)
  const deck = (y: number): V[] => [[-1.15, y, -0.85], [1.15, y, -0.85], [1.15, y, 0.85], [-1.15, y, 0.85]];
  const corners = [...deck(py), ...deck(py - 0.16)].map((p) => ({p, r: 0.04}));
  sc.group('plat-deck', [{balls: corners, fill: '#b98a52'}, {line: [[-1.1, py + 0.005, 0.86], [1.1, py + 0.005, 0.86]], w: 0.03, c: '#8c6440'}]);
  for (const sg of [-1, 1]) {
    sc.group(`plat-up${sg}`, [{balls: [{p: [sg * 1.3, py - 0.1, 0], r: 0.07}, {p: [sg * 1.3, py + 2.55, 0], r: 0.07}], fill: '#5e3f24'}]);
    sc.group(`plat-pawl${sg}`, [{balls: [{p: [sg * 1.3, py + 0.15, 0.05], r: 0.06}, {p: [sg * 1.4, py + 0.05, 0.05], r: 0.05}], fill: '#3a3f44'}], {zBias: -0.1});
  }
  const bar = py + 2.6;
  sc.group('plat-bar', [{balls: [{p: [-1.35, bar, 0], r: 0.08}, {p: [1.35, bar, 0], r: 0.08}, {p: [0, bar + 0.12, 0], r: 0.09}], fill: '#5e3f24'}]);
  // the rope: whole until the cut; then the top end whips up over the pulley and the bottom end falls slack
  const cutY = 5.55;
  if (f < ropeCut) line(sc, 'rope', [[0, bar + 0.15, 0], [0, 8.1, 0]], 0.06, '#c9a46a');
  else {
    const k = f - ropeCut;
    const upEnd = Math.min(8.05, cutY + 0.25 * k * k);
    if (upEnd < 8.05) line(sc, 'rope-top', [[0, upEnd, 0], [0, 8.1, 0]], 0.06, '#c9a46a');
    const sag = Math.min(1, k / 10);
    const pts: V[] = Array.from({length: 7}, (_, i) => {
      const t = i / 6;
      return [0.5 * sag * Math.sin(t * Math.PI) * 0.6 + 0.08 * Math.sin(k * 0.7) * t, bar + 0.15 + t * (cutY - bar - 0.15) * (1 - sag * 0.75), 0.25 * sag * t];
    });
    line(sc, 'rope-bot', pts, 0.06, '#c9a46a');
    if (k < 6) for (let i = 0; i < 6; i++) {
      const a = random(`fib${i}`) * 6.28;
      const p: V = [Math.cos(a) * 0.05 * k, cutY + Math.sin(a) * 0.04 * k - 0.01 * k * k, 0.1];
      line(sc, `fib${i}`, [p, add(p, [Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0])], 0.025, '#e6cf9c');
    }
  }
  // the axe that cuts it (comes in from the right, swings through the rope)
  if (f >= W.cut - 3 && f < ropeCut + 6) {
    const u = Math.min(1, (f - (W.cut - 3)) / 7);
    const a = (1 - u) * 1.3 - 0.25;
    const piv: V = [1.25, cutY + 0.05, 0.2];
    const head: V = add(piv, [-Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0]);
    sc.group('axe', [{line: [add(piv, [0.4, -0.25, 0]), head], w: 0.06, c: '#7a5232'}, {balls: [{p: head, r: 0.09}, {p: add(head, [-0.1, -0.16, 0]), r: 0.06}, {p: add(head, [-0.1, 0.14, 0]), r: 0.06}], fill: '#b9c2c8'}], {zBias: -0.3});
  }
  // the hall: floor planks drawn on the ground in the Backdrop children; banner rope across the back
  line(sc, 'hall-bunting', Array.from({length: 9}, (_, i) => [-5 + i * 1.25, 7.6 - Math.sin((i / 8) * Math.PI) * 0.5, -3.3] as V), 0.04, '#6b4628');
  for (let i = 0; i < 8; i++) {
    const x = -4.4 + i * 1.25;
    const y = 7.55 - Math.sin(((i + 0.5) / 8) * Math.PI) * 0.5;
    sc.group(`hall-flag${i}`, [{balls: [{p: [x - 0.25, y, -3.3], r: 0.03}, {p: [x + 0.25, y, -3.3], r: 0.03}, {p: [x, y - 0.45, -3.3], r: 0.03}], fill: i % 2 ? '#a8423a' : '#e8d3a6'}], {zBias: 0.1});
  }
};
// the glass-and-iron arches of the hall, far behind (no ink, hazy)
const hallFar = (sc: Scene) => {
  for (let i = 0; i < 5; i++) {
    const x = -8 + i * 4;
    const pts: V[] = Array.from({length: 11}, (_, a) => {
      const t = Math.PI * (a / 10);
      return [x + Math.cos(t) * 2, 4 + Math.sin(t) * 6, -9];
    });
    sc.group(`far-arch${i}`, [{line: pts, w: 0.16, c: '#c6a978'}], {z: 950 + i});
    sc.group(`far-col${i}`, [{line: [[x - 2, 0, -9], [x - 2, 4.2, -9]], w: 0.18, c: '#c6a978'}], {z: 950 + i});
  }
};

// ---------------------------------------------------------------- the video
export const V04FallingElevator: React.FC<Partial<Mix>> = (props) => {
  const mix: Mix = {...MIX.defaults, ...props};
  const f = useCurrentFrame();
  const {id} = shotAt(f);
  const hall = hallShot(id);
  const cam = camAt(f);
  const v = makeView(cam);
  const fs = flashAt(f);
  const mode: FlashMode = fs.mode;
  const sc = new Scene(v, Math.floor(f / 3));
  const j = youJ(f);
  const smear = Math.abs(j.pelvis[1] - sim.at(f - 0.5).pelvis[1]) > 0.12 ? sim.at(f - 0.5) : null;
  const near = v.cam(j.chest)[2];

  if (!hall) {
    const y0 = carY(f) + carDip(f);
    drawShaft(sc, f, id === 'E');
    drawCar(sc, f, y0, carSquash(f), near);
    drawCables(sc, f, y0);
    if (id === 'L' && f >= W.grab - 2 && f < W.grab + 26) for (const sg of [-1, 1]) for (const yy of [0.2, 2.2]) sparks(sc, `brk${sg}${yy}`, [sg * 1.45, y0 + yy, 0.1], (f - W.grab + 2) % 9, 12, 1.0);
    if (id === 'E' && f >= W.nope && f < W.nope + 16) {
      // dust: many small flakes thrown out from under the car, plus a few soft inkless puffs
      const k = f - W.nope;
      for (let i = 0; i < 26; i++) {
        const a = random(`dsa${i}`) * Math.PI * 2;
        const sp = 0.05 + random(`dss${i}`) * 0.07;
        const p: V = [Math.cos(a) * (1.25 + sp * k), -1.0 + 0.09 * k * (0.5 + random(`dsu${i}`)) - 0.006 * k * k, 0.3 + Math.sin(a) * (0.9 + sp * k)];
        sc.group(`dust${i}`, [{balls: [{p, r: 0.025}], fill: '#b9b6a6', ink: null}]);
      }
    }
    if (actorVisible(f) || id === 'J') {
      if (mode === 'xray') drawSkeleton(sc, j);
      const scared = (f >= W.falling && f < W.just + 6) || (id === 'E') || id === 'F' || id === 'H' || (id === 'L' && f >= W.all);
      drawHuman(sc, 'you', j, smear, YOU_L, {
        smug: (f >= W.nothing && f < W.nope) || (id === 'I' && f > W.flat + 8),
        scared: scared && !(id === 'E' && f >= W.nope + 4) && !(id === 'H' && f >= W.hit + 4),
        daze: (id === 'E' && f >= W.nope + 4) || (id === 'H' && f >= W.hit + 4) || (id === 'I' && f < W.lie),
        lookUp: (f > 28 && f < W.falling) || (id === 'J' && f > W.hang) || (id === 'G' && f >= W.jump),
        thumbUp: f >= 150 && f < W.nope,
      }, f);
    }
  } else {
    hallFar(sc);
    drawHall(sc, f);
    const oj = otisJ(f);
    drawHuman(sc, 'otis', oj, null, OTIS_L, {smug: f < W.cut - 3 || f > ropeCut + 20, scared: f >= ropeCut && f < ropeCut + 12, thumbUp: f >= W.didnt}, f);
    if (!(id === 'P' && f >= 958)) CROWD.forEach((_, i) => drawHuman(sc, `c${i}`, crowdJ(i, f), null, CROWD_L[i], {lookUp: true, scared: f >= ropeCut && f < ropeCut + 50}, f));
    if (id === 'P' && f >= 950) drawHuman(sc, 'you', j, null, YOU_L, {smug: true}, f);
  }
  HEROES.forEach((h) => heroWord(sc, f, h, mode));

  const groups = recolor(sc.groups.filter((g) => !(hall && g.z >= 900)), mode, 'you-');
  const far = sc.groups.filter((g) => hall && g.z >= 900);
  const bg = (() => {
    if (mode === 'xray') return <rect x={-400} y={-400} width={1880} height={2720} fill="#071022" />;
    if (!hall) return <rect x={-400} y={-400} width={1880} height={2720} fill="#0f181d" />;
    return (
      <Backdrop v={v} sky={HALL} far={far} mode={mode} id="hall">
        {Array.from({length: 16}, (_, i) => <g key={i}>{groundStroke(v, [[-9, 0, 4 - i * 0.7], [9, 0, 4 - i * 0.7]], 0.025, '#6e4c30', `pl${i}`)}</g>)}
        <Shadow v={v} c={[0, 0, 0]} r={1.2} o={0.12} />
        {CROWD.map((c, i) => <Shadow key={i} v={v} c={c.pos} r={0.38} />)}
      </Backdrop>
    );
  })();
  const sepia = hall && mode === 'normal';
  return (
    <AbsoluteFill style={{background: '#0f181d'}}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <defs>
          <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
            <stop offset="0.6" stopColor="#2a1a0c" stopOpacity={0} />
            <stop offset="1" stopColor="#2a1a0c" stopOpacity={0.55} />
          </radialGradient>
          <radialGradient id="lamp" cx="0.5" cy="0.12" r="0.7">
            <stop offset="0" stopColor="#fff2c4" stopOpacity={0.22} />
            <stop offset="1" stopColor="#fff2c4" stopOpacity={0} />
          </radialGradient>
        </defs>
        <g transform={`translate(${cam.shake[0].toFixed(1)} ${cam.shake[1].toFixed(1)})`}>
          {bg}
          <Groups groups={groups} />
        </g>
        {!hall && mode === 'normal' ? <rect width={1080} height={1920} fill="url(#lamp)" /> : null}
        {sepia ? <rect width={1080} height={1920} fill="url(#vig)" /> : null}
        {fs.tint > 0 ? <rect width={1080} height={1920} fill="#eef6ff" opacity={fs.tint} /> : null}
        <Caption f={f} words={WORDS} end={N} colors={CAP_COLORS} y={capY(f)} hide={HEROES.some((h) => f >= h.from && f < h.to)} />
      </svg>
      {HAS_VO ? <Audio src={staticFile(`${DIR}/vo.wav`)} volume={mix.voice} /> : null}
      {BEDS.map((b, i) => <Bed key={i} dir={DIR} file={b.file} from={b.from} dur={b.to - b.from + 6} startFrom={b.file === 'bed_crowd' ? 0 : b.from} volume={(fr) => b.vol * (b.shape ? b.shape(fr + b.from) : 1) * fadeIn(fr, 6) * fadeOut(fr, b.to - b.from + 6, 6) * (b.from === 0 ? fadeIn(fr) : 1) * (b.to === N ? fadeOut(fr, N - b.from) : 1) * mix.bed} />)}
      <Cues dir={DIR} cues={CUES} mix={mix} />
    </AbsoluteFill>
  );
};
void [PLAT_Y, lerp3];
