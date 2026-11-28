// Can you survive a tsunami? (video 05): drawing. "You" and Tilly are ball hulls (drawHuman); the beach, the sea,
// the wave wall, the open ocean with its jet, the town building and the hill are 3D. Captions are one word; hero
// words stand in the world ("500 MPH" over the open sea, "25 MPH" on the wave, "2004" written in the sand).
import React from 'react';
import {AbsoluteFill, Audio, random, staticFile, useCurrentFrame} from 'remotion';
import {J, V, View, add, biped, lerp, lerp3, makeView, mul, norm, sub} from '../../lib/rig/core';
import {standCtl} from '../../lib/rig/motion';
import {Groups, INK, Part, Scene, groundCircle} from '../../lib/rig/Draw';
import {Backdrop, Caption, FlashMode, Hero, HumanLook, Sky, drawHuman, heroWord, loadTitan, mixHex, recolor} from '../../lib/rig/kit';
import {Bed, Cue, Cues, fadeIn, fadeOut, makeMix} from '../../lib/rig/sound';
import {VO_ACT} from './voact';
import {
  BLD, CROWD, YOU as YOU_DIM, FISH, FISH_DROP, FISH_GRAB, HILL, N, PF, ROOF, T0, W, WORDS, actorVisible, camAt, capY, crowdJ, flashAt, floodAt, is2004, isOcean,
  shoreZ, shotAt, tillyJ, waveAt, whiteAt, youJ,
} from './anim';

export const V05Tsunami_FRAMES = N;
loadTitan();
const DIR = 'videos/05_tsunami';

// ---------------------------------------------------------------- palette
const C = {
  sand: '#f2d79a', sandFar: '#ead08f', wet: '#c9a46a', wetDark: '#b48f58', sea: '#2fb5b8', seaFar: '#1b7f9e', foam: '#f4fbff',
  wave: '#155a6e', waveTop: '#2c8f9c', waveDeep: '#0d3f50', palm: '#3f9a4a', palmDark: '#2d7a3a', trunk: '#9a6a3a', grass: '#8fc463',
  bld: '#eef0ea', bldSide: '#cfd4cc', bldTop: '#dfe3da', glass: '#5b7f95', road: '#9a9a92', flood: '#3f8f8a', floodFoam: '#e8f4ef',
  hill: '#4f8f3a', hillDark: '#3f7a2e',
};
const BEACH: Sky = {top: '#3fa9e0', mid: '#8fdaf4', horizon: '#e4f7ff', groundFar: C.sandFar, groundNear: C.sand};
const PAST: Sky = {top: '#5aa6d0', mid: '#b5dfe8', horizon: '#ffeccc', groundFar: '#e9cf98', groundNear: '#f0d7a0'};
const OCEAN: Sky = {top: '#2f8fd0', mid: '#86cdee', horizon: '#dcf3ff', groundFar: '#2a8fb0', groundNear: '#1b6f8e'};

// "you": bare chest, orange swim trunks, flip-flops, a straw sun hat
const strawHat = (sc: Scene, j: J, col: (c: string) => string) => {
  const {head: h, hf, hu, hs} = j;
  const rim: V[] = Array.from({length: 10}, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return add(h, add(mul(hu, 0.27), add(mul(hs, Math.cos(a) * 0.42), mul(hf, Math.sin(a) * 0.42 - 0.02))));
  });
  sc.group('you-hatbrim', [{balls: rim.map((p) => ({p, r: 0.035})), fill: col('#f3d27a')}], {zBias: 0.03});
  const band: V[] = [-1, -0.5, 0, 0.5, 1].map((k) => add(h, add(mul(hu, 0.31), add(mul(hs, 0.19 * Math.sin(k * 1.2)), mul(hf, 0.19 * Math.cos(k * 1.2) - 0.04)))));
  sc.group('you-hatcrown', [
    {balls: [{p: add(h, add(mul(hu, 0.26), mul(hf, -0.04))), r: 0.2}, {p: add(h, add(mul(hu, 0.4), mul(hf, -0.05))), r: 0.16}], fill: col('#e9c25e')},
    ...(sc.facing(add(h, mul(hu, 0.3)), hf, 0.1) ? [{line: band, w: 0.05, c: '#d9483a'} as Part] : []),
  ], {zBias: 0.02});
};
const YOU_L: HumanLook = {skin: '#f1b98e', skinDark: '#d9946a', shirt: '#f1b98e', pants: '#ff7a3a', legs: '#f1b98e', shoes: '#2f7fd0', hair: '#4a2e1c', sleeves: 'short', hat: strawHat};
// Tilly (generic ten-year-old): ponytail, pink t-shirt, denim shorts
const ponytail = (sc: Scene, j: J, col: (c: string) => string) => {
  const {head: h, hf, hu} = j;
  const hz = sc.v.cam(h)[2];
  sc.group('t-hair', [{balls: [{p: add(h, add(mul(hu, 0.1), mul(hf, -0.04))), r: 0.225}, {p: add(h, add(mul(hu, 0.17), mul(hf, 0.08))), r: 0.15}], fill: col('#7a4a26')}], {z: sc.facing(h, hf, -0.2) ? hz + 0.05 : hz - 0.05});
  const tie = add(h, add(mul(hu, 0.12), mul(hf, -0.22)));
  sc.group('t-tail', [{balls: [{p: tie, r: 0.07}, {p: add(tie, add(mul(hu, -0.16), mul(hf, -0.12))), r: 0.06}, {p: add(tie, add(mul(hu, -0.3), mul(hf, -0.1))), r: 0.04}], fill: col('#7a4a26')}], {zBias: 0.08});
};
const TILLY_L: HumanLook = {skin: '#f3c29c', skinDark: '#dca07a', shirt: '#ff8fb5', pants: '#4f78b8', legs: '#f3c29c', shoes: '#f4f0e6', hair: '#7a4a26', sleeves: 'short', hat: ponytail};
const CROWD_L: HumanLook[] = [
  {skin: '#e3a985', skinDark: '#c98d68', shirt: '#ffd84a', pants: '#2e5a8a', legs: '#e3a985', shoes: '#3a3430', hair: '#3a2a1d', sleeves: 'short'},
  {skin: '#c98d68', skinDark: '#a8704e', shirt: '#7fd1b9', pants: '#3a3430', legs: '#c98d68', shoes: '#1d1714', hair: '#1d1714', sleeves: 'short'},
  {skin: '#f1c4a0', skinDark: '#d9a07a', shirt: '#ffffff', pants: '#d9483a', legs: '#f1c4a0', shoes: '#4a6aa0', hair: '#c9a05a', sleeves: 'short'},
  {skin: '#9c6a4a', skinDark: '#7d5034', shirt: '#b98ae0', pants: '#2a2a33', legs: '#9c6a4a', shoes: '#1d1714', hair: '#1d1714', sleeves: 'short', mustache: '#1d1714'},
];

const HEROES: Hero[] = [
  {text: '500', from: W.fast, to: W.near - 3, at: [2, 3.2, 12], size: 4.2, fill: '#ffd84a'},
  {text: 'MPH', from: W.fast, to: W.near - 3, at: [2, 1.3, 12.2], size: 2.1, fill: '#fffdf4'},
];
const CAP_COLORS: Record<string, string> = {'NOPE.': '#ff5b4d', 'TSUNAMI?': '#ffd84a', '25': '#ffd84a', 'JET.': '#ffd84a', '2004,': '#ffd84a', 'OUT-CLIMB': '#9fe0ff', 'USEFUL.': '#9fe0ff', 'TILLY': '#ff8fb5'};

// ---------------------------------------------------------------- sound (filled in phase 4)
const MIX = makeMix(['voice', 'bed', 'whooshes', 'impacts', 'comedy'] as const);
export const V05TsunamiMix = MIX.schema;
export const V05TsunamiMixDefault = MIX.defaults;
type Mix = typeof MIX.defaults;
const HAS_VO = true;
// measured peaks (s, peaks.py) of the levelled files in public/videos/05_tsunami/sfx
const PK: Record<string, number> = {boom: 0.28, crash2: 0.28, crash_big: 0.27, crash_short: 0.27, crash_tiny: 0.27, ding: 0.1, door: 0.16, drain: 2.02, fish: 0.05, fish2: 0.09, gull: 0.04, jet: 2.5, page: 0.46, pop: 0.04, scream: 0.08, shout: 0.5, steps: 0.01, swoosh: 0.15, swoosh2: 0.09, thud: 0.14, whoosh: 0.35};
const cue = (f: number, file: string, vol: number, layer: string, max?: number): Cue => [f, file, PK[file] ?? 0, vol, layer, max];
// a soft swoosh on every cut (the crash cuts carry their own hit)
const CUTS = [W.easy, W.free, W.right, W.warning, W.out, W.near - 3, W.still, W.so2, W.out2, W.high, W.in, W.tilly, W.remember, W.and, W.geo2];
const CUES: Cue[] = [
  ...CUTS.map((f, i) => cue(f - 3, i % 2 ? 'swoosh2' : 'swoosh', 0.15, 'whooshes')),
  // A-D: the calm beach, the sea sucked away, the fish, the smug thumbs-up
  cue(4, 'gull', 0.2, 'comedy'), cue(W.free - 6, 'gull', 0.16, 'comedy'),
  cue(W.pulls + 8, 'drain', 0.38, 'impacts', 108),
  cue(W.everywhere, 'steps', 0.12, 'impacts', 17), cue(W.grab + 2, 'fish', 0.4, 'comedy'), cue(W.some + 4, 'fish2', 0.32, 'comedy'),
  cue(W.right + 7, 'pop', 0.26, 'comedy'),
  // E: NOPE. a low boom under the word, the crash right after it
  cue(W.nope, 'boom', 0.6, 'impacts'), cue(W.nope + 13, 'crash_short', 0.3, 'impacts'),
  // F: the fish fly, a scream in the gap after "coming back."
  cue(W.warning + 6, 'swoosh2', 0.25, 'whooshes'), cue(W.warning + 22, 'fish', 0.25, 'comedy'), cue(321, 'scream', 0.38, 'comedy', 19),
  // G: the jet (peak on "fast"), the hero number
  cue(W.fast - 2, 'jet', 0.18, 'impacts'), cue(W.fast, 'pop', 0.22, 'comedy'),
  // H: the hero number on the wave
  cue(W.n25, 'thud', 0.35, 'comedy'), cue(W.n25, 'pop', 0.2, 'comedy'),
  // I: the race and the catch (the crash just after "you")
  cue(W.still, 'steps', 0.16, 'impacts', 28), cue(570, 'crash_tiny', 0.75, 'impacts'),
  // J-K: the skid, the door, the crane up, the thumbs-up on the roof
  cue(W.so2 + 2, 'steps', 0.14, 'impacts', 14), cue(617, 'door', 0.45, 'impacts'), cue(W.out2 + 2, 'whoosh', 0.18, 'whooshes'), cue(654, 'pop', 0.24, 'comedy'),
  // L: the flood hits the town
  cue(W.high + 4, 'crash_short', 0.3, 'impacts'),
  // M-O: 2004: the year in the sand, gulls, the sea pulls back, the idea, the shout
  cue(W.y2004, 'pop', 0.24, 'comedy'), cue(W.y2004 + 14, 'gull', 0.16, 'comedy'), cue(W.pull + 8, 'drain', 0.3, 'impacts', 100),
  cue(W.remember + 3, 'ding', 0.2, 'comedy'), cue(W.and + 6, 'steps', 0.14, 'impacts', 46),
  // P: pages, the thumbs-up, the button
  cue(W.geo2 + 6, 'page', 0.38, 'comedy'), cue(1030, 'pop', 0.26, 'comedy'), cue(1038, 'ding', 0.26, 'comedy'),
];
// beds: the beach under every calm shot, the wave's roar while it is on screen, wind over the open ocean, the flood in
// the town. Every bed dips under the narrator (VO_ACT) so the voice always sits on top.
const duck = (f: number) => {
  let a = 0;
  for (let k = -4; k <= 4; k++) a += VO_ACT[Math.max(0, Math.min(VO_ACT.length - 1, f + k))] ?? 0;
  return 1 - 0.55 * (a / 9);
};
const roarIn = (from: number, to: number) => (f: number) => 0.25 + 0.75 * Math.min(1, Math.max(0, (f - from) / (to - from)));
const BEDS: {file: string; from: number; to: number; vol: number; at?: number; shape?: (f: number) => number}[] = [
  {file: 'bed_beach', from: 0, to: W.warning, vol: 0.5, at: 0, shape: (f) => (f >= W.nope ? 0.45 : 1)},
  {file: 'bed_roar', from: W.nope - 1, to: W.out + 4, vol: 0.55, at: 0, shape: roarIn(W.nope, W.nope + 20)},
  {file: 'bed_wind', from: W.out - 2, to: W.near, vol: 0.35, at: 0},
  {file: 'bed_roar', from: W.near - 4, to: 568, vol: 0.55, at: 8, shape: roarIn(W.near, W.still)},
  {file: 'bed_beach', from: W.still - 2, to: W.out2 + 4, vol: 0.32, at: 14},
  {file: 'bed_flood', from: W.out2 - 2, to: W.in + 2, vol: 0.5, at: 0, shape: (f) => (f < W.high ? 0.3 : 1)},
  {file: 'bed_beach', from: W.in - 2, to: W.geo2 + 2, vol: 0.5, at: 20},
  {file: 'bed_crowd', from: W.in - 2, to: W.geo2 + 2, vol: 0.12, at: 0},
  {file: 'bed_flood', from: W.geo2 - 2, to: N, vol: 0.38, at: 12},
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
const panel = (sc: Scene, key: string, pts: V[], fill: string, z: number, ink = true, k = 1.4) => {
  const d = polyPath(sc.v, pts);
  if (!d) return;
  const c = pts.reduce((a, b) => add(a, mul(b, 1 / pts.length)), [0, 0, 0] as V);
  sc.raw(key, z, <path d={d} fill={fill} stroke={ink ? INK : 'none'} strokeWidth={inkW(sc.v, c, k)} strokeLinejoin="round" />);
};
const line = (sc: Scene, key: string, pts: V[], w: number, c: string, z?: number) => sc.group(key, [{line: pts, w, c, taper: true}], z === undefined ? {} : {z});
// a flat decal on the ground (drawn in the Backdrop children, under everything that stands)
const decal = (v: View, key: string, pts: V[], fill: string, o = 1) => {
  const d = polyPath(v, pts);
  return d ? <path key={key} d={d} fill={fill} opacity={o} /> : null;
};
const decalLine = (v: View, key: string, pts: V[], w: number, c: string, o = 1) => {
  const q = pts.map((p) => v.cam(p));
  if (q.some((p) => p[2] < NEAR)) return null;
  const s = q.map((p) => v.px(p));
  const z = q.reduce((a, p) => a + p[2], 0) / q.length;
  const ww = Math.max(1.2, Math.min(14, (w * v.f) / z));
  return <path key={key} d={'M' + s.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')} fill="none" stroke={c} strokeWidth={ww} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
};
// a word written flat on the ground (affine from three projected points)
const groundWord = (v: View, f: number, text: string, at: V, size: number, from: number, to: number, fill: string) => {
  if (f < from || f >= to) return null;
  const p0 = v.proj(at);
  const p1 = v.proj(add(at, [1, 0, 0]));
  const p2 = v.proj(add(at, [0, 0, 1]));
  if (p0.z < 0.5) return null;
  const pop = [1.3, 1.1, 0.97, 1][Math.min(f - from, 3)];
  const s = (size * pop) / 100;
  const m = [(p1.x - p0.x) * s, (p1.y - p0.y) * s, (p2.x - p0.x) * s, (p2.y - p0.y) * s, p0.x, p0.y].map((n) => n.toFixed(3)).join(' ');
  const style = {fontFamily: 'Titan One', fontSize: 100} as const;
  return (
    <g transform={`matrix(${m})`}>
      <text x={0} y={36} textAnchor="middle" style={style} fill="#b48f58" stroke="#8a6a3c" strokeWidth={10} strokeLinejoin="round" paintOrder="stroke">{text}</text>
      <text x={-3} y={30} textAnchor="middle" style={style} fill={fill} stroke={INK} strokeWidth={6} strokeLinejoin="round" paintOrder="stroke">{text}</text>
    </g>
  );
};

// ---------------------------------------------------------------- the beach and the sea (decals)
const beachGround = (v: View, f: number, past: boolean) => {
  const sz = shoreZ(f);
  const fl = floodAt(f);
  const out: React.ReactNode[] = [];
  // grass and the road behind the beach, the wet sea floor out to the drawback line
  out.push(decal(v, 'grass', [[-3000, 0, 17], [3000, 0, 17], [3000, 0, 3000], [-3000, 0, 3000]], C.grass));
  out.push(decal(v, 'road', [[-3000, 0, 26.6], [3000, 0, 26.6], [3000, 0, 29.4], [-3000, 0, 29.4]], C.road));
  for (let i = -10; i < 10; i++) out.push(decalLine(v, `rd${i}`, [[i * 6, 0, 28], [i * 6 + 2.5, 0, 28]], 0.12, '#f4f0e6'));
  out.push(decal(v, 'wet', [[-3000, 0, -60], [3000, 0, -60], [3000, 0, -3.1], [-3000, 0, -3.1]], C.wet));
  // the sea floor: ripples, puddles, weed (seen once the water pulls back)
  for (let i = 0; i < 26; i++) {
    const x = (random(`rx${i}`) - 0.5) * 40;
    const z = -6 - random(`rz${i}`) * 44;
    out.push(decalLine(v, `rip${i}`, [[x - 1.2, 0, z], [x, 0, z - 0.25], [x + 1.2, 0, z]], 0.05, C.wetDark, 0.8));
  }
  for (let i = 0; i < 7; i++) {
    const c: V = [(random(`px${i}`) - 0.5) * 30, 0, -9 - random(`pz${i}`) * 30];
    const d = groundCircle(v, c, 0.8 + random(`pr${i}`) * 1.2, 18);
    if (d) out.push(<path key={`pud${i}`} d={d} fill="#8fd0d8" opacity={0.75} />);
  }
  // dry-sand strokes
  for (let i = 0; i < 30; i++) {
    const x = (random(`sx${i}`) - 0.5) * 40;
    const z = -2 + random(`sz${i}`) * 18;
    out.push(decalLine(v, `sd${i}`, [[x - 0.5, 0, z], [x + 0.5, 0, z + 0.1]], 0.04, '#d9bc7c', 0.7));
  }
  if (!fl.level) {
    // the sea: a near band and a far band, the foam line at the waterline, ripples
    out.push(decal(v, 'sea-far', [[-3000, 0, -3000], [3000, 0, -3000], [3000, 0, sz - 30], [-3000, 0, sz - 30]], C.seaFar));
    out.push(decal(v, 'sea', [[-3000, 0, sz - 30], [3000, 0, sz - 30], [3000, 0, sz], [-3000, 0, sz]], C.sea));
    const foam: V[] = Array.from({length: 41}, (_, i) => [-40 + i * 2, 0, sz + 0.25 * Math.sin(i * 1.3 + f * 0.1)] as V);
    out.push(decalLine(v, 'foam', foam, 0.22, C.foam));
    out.push(decalLine(v, 'foam2', foam.map((p) => add(p, [0, 0, -1.4])), 0.08, '#bff0ef', 0.8));
    for (let i = 0; i < 22; i++) {
      const x = (random(`wx${i}`) - 0.5) * 60;
      const z = sz - 3 - random(`wz${i}`) * 40;
      out.push(decalLine(v, `wr${i}`, [[x - 1.5, 0, z], [x + 1.5, 0, z]], 0.07, '#7fd8d8', 0.7));
    }
  }
  if (past) out.push(decal(v, 'towel', [[2.5, 0, 0.6], [3.5, 0, 0.6], [3.5, 0, 2.6], [2.5, 0, 2.6]], '#4fa3d9'));
  else out.push(decal(v, 'towel', [[-2.6, 0, 1.2], [-1.6, 0, 1.2], [-1.6, 0, 3.2], [-2.6, 0, 3.2]], '#ff5b4d'));
  return out;
};
// the flood (L, P): churning water over the land up to its front, foam at the front, swirls
const floodGround = (v: View, f: number) => {
  const {front, level} = floodAt(f);
  if (!level) return null;
  const y = level;
  const out: React.ReactNode[] = [];
  out.push(decal(v, 'fl', [[-3000, y, -3000], [3000, y, -3000], [3000, y, front], [-3000, y, front]], C.flood));
  const edge: V[] = Array.from({length: 61}, (_, i) => [-60 + i * 2, y, front + 0.8 * Math.sin(i * 1.7 + f * 0.3)] as V);
  out.push(decalLine(v, 'fl-edge', edge, 0.9, C.floodFoam));
  for (let i = 0; i < 40; i++) {
    const x = (random(`fx${i}`) - 0.5) * 70 + Math.sin(f * 0.05 + i) * 1.5;
    const z = 50 - random(`fz${i}`) * 90 + ((f * 0.25) % 6);
    if (z > front - 1) continue;
    out.push(decalLine(v, `fs${i}`, [[x - 1.6, y, z], [x, y, z + 0.5 * Math.sin(i)], [x + 1.6, y, z]], 0.12, C.floodFoam, 0.75));
  }
  return out;
};

// ---------------------------------------------------------------- things that stand
const palm = (sc: Scene, key: string, base: V, lean: number, h: number, minY = 0) => {
  const pts: V[] = Array.from({length: 7}, (_, i) => {
    const t = i / 6;
    return [base[0] + lean * t * t * h * 0.35, Math.max(minY, base[1] + t * h), base[2] + lean * 0.3 * t * t] as V;
  });
  const top = pts[6];
  sc.group(`${key}-trunk`, [{line: pts, w: 0.32, c: C.trunk, taper: true}], {zBias: 0.05});
  const parts: Part[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const d: V = [Math.cos(a), 0, Math.sin(a)];
    const L = 2.2 + 0.4 * Math.sin(i * 2.1);
    parts.push({line: [top, add(top, add(mul(d, L * 0.5), [0, 0.45, 0])), add(top, add(mul(d, L), [0, -0.5, 0]))], w: 0.5, c: i % 2 ? C.palm : C.palmDark, taper: true});
  }
  sc.group(`${key}-fronds`, parts);
  sc.group(`${key}-nuts`, [{balls: [{p: add(top, [0.15, -0.2, 0.1]), r: 0.16}, {p: add(top, [-0.12, -0.22, 0.12]), r: 0.15}], fill: '#6b4a2a'}], {zBias: -0.05});
};
const umbrella = (sc: Scene, key: string, base: V, col: string, tilt = 0.12) => {
  const top: V = add(base, [tilt, 2.35, 0]);
  sc.group(`${key}-pole`, [{line: [base, top], w: 0.06, c: '#f4f0e6'}]);
  const rim: V[] = Array.from({length: 8}, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return add(top, [Math.cos(a) * 1.25, -0.42, Math.sin(a) * 1.25]);
  });
  sc.group(`${key}-canopy`, [
    {balls: [...rim.map((p) => ({p, r: 0.06})), {p: add(top, [0, 0.12, 0]), r: 0.1}], fill: col},
    ...[0, 2, 4, 6].map((i) => ({line: [add(top, [0, 0.12, 0]), rim[i]], w: 0.05, c: '#fffdf4'} as Part)),
  ]);
};
const rock = (sc: Scene, key: string, p: V, r: number) =>
  sc.group(key, [{balls: [{p: add(p, [0, r * 0.3, 0]), r}, {p: add(p, [r * 0.8, r * 0.15, r * 0.2]), r: r * 0.7}], fill: '#8a8f86'}]);
// a fish: body, tail, an eye; it flops (k = bend)
const fish = (sc: Scene, key: string, p: V, dir: V, up: V, flop: number, s = 1) => {
  const d = norm(dir);
  const side = norm([d[2] * up[1] - d[1] * up[2], d[0] * up[2] - d[2] * up[0], d[1] * up[0] - d[0] * up[1]]);
  const bend = mul(side, 0.12 * flop * s);
  const tail = add(add(p, mul(d, -0.36 * s)), bend);
  sc.group(`${key}`, [
    {balls: [{p: add(p, mul(d, 0.2 * s)), r: 0.07 * s}, {p, r: 0.11 * s}, {p: add(add(p, mul(d, -0.2 * s)), mul(bend, 0.4)), r: 0.07 * s}], fill: '#9cc3d8'},
    {balls: [{p: tail, r: 0.03 * s}, {p: add(tail, add(mul(d, -0.14 * s), mul(up, 0.1 * s))), r: 0.03 * s}, {p: add(tail, add(mul(d, -0.14 * s), mul(up, -0.1 * s))), r: 0.03 * s}], fill: '#7fa9c2'},
  ], {merged: false});
  const eye = add(add(p, mul(d, 0.17 * s)), mul(up, 0.04 * s));
  for (const sg of [-1, 1]) {
    const e = add(eye, mul(side, 0.065 * s * sg));
    if (sc.facing(e, mul(side, sg), 0)) sc.group(`${key}-eye${sg}`, [{balls: [{p: e, r: 0.03 * s}], fill: '#fffdf4', wMul: 0.5}, {balls: [{p: add(e, mul(side, 0.012 * sg)), r: 0.012 * s}], fill: INK, ink: null}], {zBias: -0.02});
  }
};

// the town building: only the faces that face the camera, windows on them; nothing below the flood level
const building = (sc: Scene, f: number, level: number) => {
  const {x0, x1, z0, z1, h} = BLD;
  const v = sc.v;
  const y0 = level;
  const zb = (p: V) => v.cam(p)[2] + 30;
  const faces: {n: V; pts: V[]; fill: string}[] = [
    {n: [0, 0, -1], pts: [[x0, y0, z0], [x1, y0, z0], [x1, h, z0], [x0, h, z0]], fill: C.bld},
    {n: [-1, 0, 0], pts: [[x0, y0, z1], [x0, y0, z0], [x0, h, z0], [x0, h, z1]], fill: C.bldSide},
    {n: [1, 0, 0], pts: [[x1, y0, z0], [x1, y0, z1], [x1, h, z1], [x1, h, z0]], fill: C.bldSide},
    {n: [0, 1, 0], pts: [[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]], fill: C.bldTop},
  ];
  faces.forEach((fc, i) => {
    const c = fc.pts.reduce((a, b) => add(a, mul(b, 0.25)), [0, 0, 0] as V);
    if (!sc.facing(c, fc.n, 0)) return;
    panel(sc, `bld${i}`, fc.pts, fc.fill, zb(c) + 2);
    if (i === 3) {
      // the parapet edge and a roof hatch
      panel(sc, 'bld-hatch', [[x1 - 1.6, h + 0.01, z1 - 2.2], [x1 - 0.6, h + 0.01, z1 - 2.2], [x1 - 0.6, h + 0.01, z1 - 1.2], [x1 - 1.6, h + 0.01, z1 - 1.2]], '#9aa39a', zb(c) + 1.5);
      return;
    }
    // windows: 5 floors x 3 per face
    const along = i === 0 ? ([1, 0, 0] as V) : ([0, 0, 1] as V);
    const o = fc.pts[i === 0 ? 0 : i === 1 ? 1 : 0];
    const w0 = i === 0 ? x1 - x0 : z1 - z0;
    const off = mul(fc.n, 0.02);
    for (let fl = 0; fl < 5; fl++) {
      for (let k = 0; k < 3; k++) {
        const yb = fl * 3 + 0.9;
        if (yb < y0 + 0.1) continue;
        if (i === 0 && fl === 0 && k === 1) continue;
        const a = (w0 * (k + 0.5)) / 3 - 0.55;
        const p = (x: number, y: number): V => add(add(add([o[0], 0, o[2]], mul(along, a + x)), [0, y, 0]), off);
        panel(sc, `bw${i}-${fl}-${k}`, [p(0, yb), p(1.1, yb), p(1.1, yb + 1.5), p(0, yb + 1.5)], C.glass, zb(c) + 1, true, 0.8);
        line(sc, `bwr${i}-${fl}-${k}`, [p(0.2, yb + 1.2), p(0.5, yb + 1.4)], 0.05, '#b9d6e6', zb(c) + 0.9);
      }
    }
    if (i === 0 && y0 < 2.5) {
      const p = (x: number, y: number): V => [x, y, z0 - 0.02];
      panel(sc, 'bld-door', [p(-0.65, Math.max(y0, 0)), p(0.65, Math.max(y0, 0)), p(0.65, 2.4), p(-0.65, 2.4)], '#3a4a56', zb(c) + 1);
      panel(sc, 'bld-awn', [p(-1.0, 2.6), p(1.0, 2.6), [1.0, 2.9, z0 - 0.7], [-1.0, 2.9, z0 - 0.7]], '#2f7fd0', zb(c) + 0.5);
    }
  });
};
// the hill behind the town with its evacuation sign (a wave and an arrow pointing up the hill)
const hill = (sc: Scene, level: number) => {
  const [hx, , hz] = HILL;
  sc.group('hill', [{balls: [{p: [hx, -4, hz], r: 12}, {p: [hx + 7, -5, hz + 3], r: 9}, {p: [hx - 7, -6, hz + 2], r: 9}], fill: C.hill}], {z: sc.v.cam([hx, 0, hz])[2] + 40});
  const top: V = [hx + 5.2, 5.4, hz - 6.4];
  sc.group('sign-post', [{line: [top, add(top, [0, 3.2, 0])], w: 0.16, c: '#6b6f73'}], {z: sc.v.cam(top)[2] - 0.2});
  const c = add(top, [0, 3.4, -0.06]);
  const P = (x0: number, y0: number): V => add(c, [x0 * 1.7, y0 * 1.7, 0]);
  panel(sc, 'sign', [P(-0.9, -0.7), P(0.9, -0.7), P(0.9, 0.7), P(-0.9, 0.7)], '#2266c4', sc.v.cam(c)[2] - 0.3);
  const curl: V[] = Array.from({length: 9}, (_, i) => {
    const t = i / 8;
    return P(-0.6 + t * 0.85, -0.4 + Math.sin(t * Math.PI) * 0.65 - (t > 0.7 ? (t - 0.7) * 1.2 : 0));
  });
  line(sc, 'sign-wave', curl, 0.12, '#fffdf4', sc.v.cam(c)[2] - 0.35);
  line(sc, 'sign-arrow', [P(0.55, -0.45), P(0.55, 0.45)], 0.09, '#fffdf4', sc.v.cam(c)[2] - 0.35);
  line(sc, 'sign-arrowL', [P(0.55, 0.47), P(0.35, 0.22)], 0.08, '#fffdf4', sc.v.cam(c)[2] - 0.36);
  line(sc, 'sign-arrowR', [P(0.55, 0.47), P(0.75, 0.22)], 0.08, '#fffdf4', sc.v.cam(c)[2] - 0.36);
  void level;
};

// the wave: a churning wall (a bore, not a surfing curl): dark face with streaks, a foam lip, spray at the foot
const wave = (sc: Scene, f: number) => {
  const {z, h} = waveAt(f);
  if (h < 0.05) return;
  const v = sc.v;
  const lipZ = z + 0.12 * h;
  const n = 30;
  const X = 160;
  const crest = (i: number): V => {
    const x = -X + (2 * X * i) / n;
    return [x, h * (1 + 0.05 * Math.sin(x * 0.4 + f * 0.15)), lipZ + 0.6 * Math.sin(x * 0.23)];
  };
  const foot = (i: number): V => {
    const x = -X + (2 * X * i) / n;
    return [x, 0, z + 0.6 * Math.sin(x * 0.23)];
  };
  const zc = v.cam([v.pos[0], h * 0.4, z])[2];
  const back: V[] = [[X, h * 0.9, z - 60], [-X, h * 0.9, z - 60]];
  // the water mass behind the face, then the face
  panel(sc, 'wave-top', [crest(0), crest(n), back[0], back[1]], C.waveTop, zc + 6, false);
  const face = [...Array.from({length: n + 1}, (_, i) => foot(i)), ...Array.from({length: n + 1}, (_, i) => crest(n - i))];
  const d = polyPath(v, face);
  const lp = v.proj([v.pos[0], h, lipZ]);
  const fp = v.proj([v.pos[0], 0, z]);
  if (d)
    sc.raw('wave-face', zc + 3, (
      <g>
        <defs>
          <linearGradient id="wf" gradientUnits="userSpaceOnUse" x1="0" y1={lp.y} x2="0" y2={fp.y}>
            <stop offset="0" stopColor={C.waveTop} />
            <stop offset="0.45" stopColor={C.wave} />
            <stop offset="1" stopColor={C.waveDeep} />
          </linearGradient>
        </defs>
        <path d={d} fill="url(#wf)" stroke={INK} strokeWidth={inkW(v, [v.pos[0], h * 0.5, z], 1.6)} strokeLinejoin="round" />
      </g>
    ));
  // streaks running down the face (churn)
  for (let i = 0; i < 34; i++) {
    const x = (random(`wsx${i}`) - 0.5) * 70;
    const t0 = (random(`wst${i}`) + f * 0.035) % 1;
    const y1 = h * (0.95 - t0 * 0.7);
    const y2 = y1 - h * 0.22;
    const zz = (y: number) => z + (0.12 * h * y) / h + 0.6 * Math.sin(x * 0.23) - 0.05;
    line(sc, `wst${i}`, [[x, y1, zz(y1)], [x + 0.2, y2, zz(y2)]], 0.12 * Math.max(1, h / 8), i % 3 ? '#3fa3ae' : '#bfe9ee', zc + 2.5);
  }
  // the foam lip: churning white balls along the crest; spray at the foot
  const parts: Part[] = [];
  for (let i = 0; i < 70; i++) {
    const x = (i / 69 - 0.5) * 90 + (random(`flx${i}`) - 0.5) * 1.2;
    const b = Math.floor(f / 2);
    const jit = random(`fl${i}-${b}`);
    const r = h * (0.05 + 0.04 * random(`flr${i}`)) * (0.85 + 0.3 * jit);
    parts.push({balls: [{p: [x, h * (1.02 + 0.05 * Math.sin(x * 0.4 + f * 0.15)) + r * 0.4 * jit, lipZ + 0.6 * Math.sin(x * 0.23) + r * 0.3], r}, {p: [x + r, h * 0.98, lipZ + 0.6 * Math.sin(x * 0.23) + r * 0.6], r: r * 0.7}], fill: i % 4 ? C.foam : '#d6f0f2', wMul: 0.7});
  }
  sc.group('wave-lip', parts, {z: zc + 1});
  const spray: Part[] = [];
  for (let i = 0; i < 50; i++) {
    const x = (i / 49 - 0.5) * 90;
    const b = Math.floor(f / 2);
    const r = h * (0.04 + 0.04 * random(`spr${i}-${b}`));
    spray.push({balls: [{p: [x, r * 0.6, z + 0.6 * Math.sin(x * 0.23) + r * 1.4], r}], fill: C.foam, wMul: 0.6});
  }
  sc.group('wave-spray', spray, {z: zc + 0.5});
};

// the open ocean (G): a long low swell under a jet, both racing left; the sea marks scroll past
const ocean = (v: View, f: number): React.ReactNode[] => {
  const out: React.ReactNode[] = [];
  const s = (f - W.out) * 1.2;
  for (let i = 0; i < 60; i++) {
    const x0 = (random(`ox${i}`) - 0.5) * 120;
    const z = 20 - random(`oz${i}`) * 140;
    const x = ((x0 + s + 60) % 120 + 120) % 120 - 60;
    out.push(decalLine(v, `os${i}`, [[x - 2, 0, z], [x + 2, 0, z]], 0.12, i % 3 ? '#5fc0d8' : '#cdeff7', 0.85));
  }
  return out;
};
const swell = (sc: Scene, f: number) => {
  // bands across the swell from far to near: a low hump along x (the wave under the jet), ~2.5 high
  const prof = (x: number) => 2.4 * Math.exp(-((x + 1) ** 2) / 260);
  for (let b = 0; b < 9; b++) {
    const z = -60 + b * 9;
    const pts: V[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = -80 + i * 4;
      pts.push([x, prof(x) * (1 + 0.04 * Math.sin(i + f * 0.2)), z]);
    }
    const poly: V[] = [...pts, [80, -1, z], [-80, -1, z]];
    panel(sc, `sw${b}`, poly, mixHex('#1b6f8e', '#2fb5b8', b / 9), sc.v.cam([0, 0, z])[2] + 200, false);
    line(sc, `swc${b}`, pts.filter((_, i) => i > 8 && i < 32), 0.12, '#cdeff7', sc.v.cam([0, 0, z])[2] + 199);
  }
};
const jet = (sc: Scene, f: number) => {
  const c: V = [-1.5, 7.2 + 0.08 * Math.sin(f * 0.2), 4];
  const P = (x: number, y: number, z: number): V => add(c, [x, y, z]);
  // fuselage along x, nose at -x
  const fus = [-6.4, -5.6, -4, -2, 0, 2, 4, 5.6].map((x, i) => ({p: P(x, x > 4 ? 0.25 : 0, 0), r: [0.45, 0.75, 0.9, 0.95, 0.95, 0.9, 0.7, 0.45][i]}));
  sc.group('jet-body', [{balls: fus, fill: '#f7f8f6'}]);
  // a blue stripe and windows on the near side
  sc.group('jet-stripe', [{line: [P(-5.4, -0.15, 0.93), P(4.4, -0.15, 0.75)], w: 0.18, c: '#2f7fd0'}], {zBias: -0.3});
  for (let i = 0; i < 12; i++) sc.group(`jet-win${i}`, [{balls: [{p: P(-4.4 + i * 0.75, 0.3, 0.92), r: 0.11}], fill: '#3a4a56', wMul: 0.5}], {zBias: -0.35});
  sc.group('jet-cockpit', [{balls: [{p: P(-5.7, 0.38, 0.45), r: 0.2}, {p: P(-5.4, 0.4, 0.65), r: 0.18}], fill: '#3a4a56', wMul: 0.5}], {zBias: -0.35});
  // wings (swept back) and the tail fin
  for (const sg of [-1, 1]) {
    panel(sc, `jet-wing${sg}`, [P(-1.6, -0.3, 0.6 * sg), P(1.2, -0.3, 0.6 * sg), P(3.6, -0.1, 7.5 * sg), P(2.6, -0.1, 7.5 * sg)], sg > 0 ? '#dfe3e6' : '#c7cdd2', sc.v.cam(P(1, 0, 3 * sg))[2] + (sg > 0 ? -0.2 : 0.4));
    sc.group(`jet-eng${sg}`, [{balls: [{p: P(-0.4, -0.75, 2.6 * sg), r: 0.38}, {p: P(0.9, -0.75, 2.6 * sg), r: 0.34}], fill: '#b9c2c8'}], {zBias: sg > 0 ? -0.3 : 0.5});
    panel(sc, `jet-stab${sg}`, [P(4.6, 0.3, 0.3 * sg), P(5.8, 0.3, 0.3 * sg), P(6.6, 0.4, 2.6 * sg), P(6.0, 0.4, 2.6 * sg)], '#dfe3e6', sc.v.cam(P(5.5, 0.3, 1.2 * sg))[2] + (sg > 0 ? -0.1 : 0.3));
  }
  panel(sc, 'jet-fin', [P(4.2, 0.6, 0), P(6.0, 0.4, 0), P(6.7, 3.0, 0), P(5.9, 3.0, 0)], '#2f7fd0', sc.v.cam(P(5.5, 1.5, 0))[2] + 0.1);
  // speed lines behind it
  for (let i = 0; i < 5; i++) {
    const y = -0.6 + i * 0.35;
    const L = 5 + 3 * random(`jl${i}-${Math.floor(f / 2)}`);
    line(sc, `jet-sl${i}`, [P(7.2, y, 1.2), P(7.2 + L, y, 1.2)], 0.06, '#ffffff', sc.v.cam(P(8, y, 1))[2] + 1);
  }
};
// far clouds (no ink, behind everything)
const clouds = (sc: Scene, past: boolean) => {
  for (let i = 0; i < 6; i++) {
    const p: V = [-260 + i * 105, 70 + 30 * random(`cy${i}`), -620 + 900 * (i % 2 ? -0.1 : 0.05)];
    const k = 26 + 14 * random(`cr${i}`);
    sc.group(`far-cloud${i}`, [{balls: [{p, r: k}, {p: add(p, [k, -k * 0.3, 0]), r: k * 0.75}, {p: add(p, [-k, -k * 0.35, 0]), r: k * 0.7}], fill: past ? '#fff4e2' : '#ffffff', ink: null}], {z: 950 + i});
  }
};

// ---------------------------------------------------------------- the video
export const V05Tsunami: React.FC<Partial<Mix>> = (props) => {
  const mix: Mix = {...MIX.defaults, ...props};
  const f = useCurrentFrame();
  const {id} = shotAt(f);
  const past = is2004(id);
  const sea = isOcean(id);
  const cam = camAt(f);
  const v = makeView(cam);
  const fs = flashAt(f);
  const mode: FlashMode = fs.mode;
  const sc = new Scene(v, Math.floor(f / 3));
  const fl = floodAt(f);

  clouds(sc, past);
  if (sea) {
    swell(sc, f);
    jet(sc, f);
  } else {
    // the land: palms, umbrellas, the town building and the hill
    const palms: [number, number, number, number][] = [[-7, 11, 0.5, 6.5], [-3.5, 14, -0.6, 7.2], [6.5, 10, -0.7, 6.2], [10, 15, 0.4, 7.4], [-11, 16, 0.6, 6.8], [14, 12, -0.4, 6.6], [3.5, 18, 0.5, 7]];
    palms.forEach(([x, z, l, h], i) => palm(sc, `palm${i}`, [x, 0, z], l, h, fl.level));
    if (!fl.level && id !== 'H') {
      if (past) {
        umbrella(sc, 'umb0', [-4.8, 0, 2.2], '#2f7fd0');
        umbrella(sc, 'umb1', [4.2, 0, 3.2], '#ffd84a', -0.15);
        umbrella(sc, 'umb2', [7.5, 0, 0.5], '#7fd1b9');
      } else {
        umbrella(sc, 'umb0', [-3.2, 0, 2.4], '#ff5b4d');
        umbrella(sc, 'umb1', [5.5, 0, 4], '#ffd84a', -0.15);
      }
      // rocks and fish on the exposed sea floor (once the water is gone)
      const exposed = shoreZ(f) < -8;
      if (exposed && !past) {
        rock(sc, 'rock0', [-4.5, 0, -18], 0.5);
        rock(sc, 'rock1', [5.5, 0, -24], 0.7);
        rock(sc, 'rock2', [-1.8, 0, -27], 0.4);
        FISH.forEach((p, i) => {
          if (i < 2 && f >= FISH_GRAB) return;
          const flop = Math.sin(f * 0.55 + i * 2) * (Math.sin(f * 0.13 + i) > 0.2 ? 1 : 0.15);
          const lift = Math.max(0, Math.sin(f * 0.55 + i * 2)) * 0.06 * (Math.sin(f * 0.13 + i) > 0.6 ? 1 : 0);
          fish(sc, `fish${i}`, add(p, [0, 0.11 + lift, 0]), [Math.cos(i * 1.7), 0, Math.sin(i * 1.7)], [-Math.sin(i * 1.7), 0, Math.cos(i * 1.7)], flop);
        });
      }
    }
    if (id === 'J' || id === 'K' || id === 'L' || id === 'P' || id === 'O' || id === 'H') building(sc, f, fl.level);
    if (id === 'L' || id === 'K' || id === 'P' || id === 'O' || id === 'J') hill(sc, fl.level);
    wave(sc, f);
  }

  // "you"
  if (actorVisible(f)) {
    const j = youJ(f);
    const scared = (f >= W.nope + 18 && f < W.out) || id === 'I' || (id === 'J' && f < 600);
    drawHuman(sc, 'you', j, null, YOU_L, {
      smug: (f >= W.right && f < W.nope + 20) || id === 'L' || (id === 'K' && f > 652) || (id === 'P' && f >= W.finally),
      scared,
      lookUp: (id === 'J' && f >= 592 && f < 612),
      thumbUp: (f >= W.right + 6 && f < W.nope + 18) || (id === 'K' && f > 652) || (id === 'P' && f >= W.useful),
    }, f);
    // fish in the hands (C-E), flying off (F)
    if (f >= FISH_GRAB && f < FISH_DROP) {
      const hands: V[] = f >= W.right - 4 && f < W.warning ? [j.haL] : [j.haL, j.haR];
      hands.forEach((h, i) => fish(sc, `held${i}`, add(h, [0, i ? -0.02 : 0.03, 0]), add(j.side, [0, 0.15, 0]), [0, 1, 0], Math.sin(f * 0.8 + i * 2) * 0.8, f >= W.right && f < W.warning ? 0.75 : 0.85));
    }
    if (f >= FISH_DROP && f < FISH_DROP + 26 && id === 'F') {
      const j0 = youJ(FISH_DROP);
      [j0.haL, j0.haR].forEach((h, i) => {
        const t = (f - FISH_DROP) / 30;
        const vel: V = i ? [1.6, 4.5, -1.0] : [-1.4, 5.2, -0.6];
        const p: V = add(h, [vel[0] * t, Math.max(-h[1] + 0.12, vel[1] * t - 0.5 * 16 * t * t), vel[2] * t]);
        fish(sc, `fly${i}`, p, [Math.cos(f * 0.5 + i), 0.3, Math.sin(f * 0.5 + i)], [0, 1, 0], Math.sin(f * 1.1 + i), 0.95);
      });
    }
    // the geography book (P): open, the cover (a globe) toward the camera
    if (id === 'P') {
      const c = add(lerp3(j.haL, f >= W.useful ? add(j.haL, [0, 0, 0]) : j.haR, 0.5), [0, 0.06, 0]);
      const fwd = j.fwd;
      const side = j.side;
      const book = (sg: number) => {
        const a = add(c, mul(side, 0.02 * sg));
        const b = add(add(c, mul(side, 0.27 * sg)), mul(fwd, 0.08));
        return [add(a, [0, -0.13, 0]), add(b, [0, -0.13, 0]), add(b, [0, 0.13, 0]), add(a, [0, 0.13, 0])] as V[];
      };
      const zb = v.cam(c)[2] - 0.15;
      panel(sc, 'you-bookL', book(-1), '#2f7fd0', zb, true, 0.9);
      panel(sc, 'you-bookR', book(1), '#2f7fd0', zb, true, 0.9);
      const gc = lerp3(book(1)[0], book(1)[2], 0.5);
      sc.group('you-globe', [{balls: [{p: add(gc, mul(fwd, -0.02)), r: 0.075}], fill: '#8fd0f2', wMul: 0.6}, {balls: [{p: add(add(gc, mul(fwd, -0.03)), [0.02, 0.02, 0]), r: 0.03}], fill: '#6fae4f', ink: null}], {z: zb - 0.02});
    }
  }
  // two people already safe on the hill (L)
  if (id === 'L') {
    [[-22, 7.57, 37.5, 0], [-25.5, 7.74, 38, 1]].forEach(([x, y, z, i]) => {
      const c = standCtl([x, y, z], 180, {t: f + i * 9});
      const s2 = i ? 1 : -1;
      const wave2 = {...c, handR: i ? add(c.pelvis, [-0.4 * s2, 1.0 + 0.12 * Math.sin(f * 0.5), 0]) : c.handR};
      drawHuman(sc, `h${i}`, biped(YOU_DIM, {...wave2, pelvis: add(wave2.pelvis, [0, 0.06, 0])}), null, CROWD_L[i], {}, f);
    });
  }
  // Tilly and the crowd (2004)
  if (past) {
    const tj = tillyJ(f);
    drawHuman(sc, 't', tj, null, TILLY_L, {scared: (f >= W.remember + 2 && f < W.class - 6) || (f >= W.class - 4 && f < W.and), lookUp: id === 'M2'}, f);
    if (id === 'O' || id === 'M') CROWD.forEach((_, i) => drawHuman(sc, `c${i}`, crowdJ(i, f), null, CROWD_L[i], {scared: f >= CROWD[i].go}, f));
  }
  HEROES.forEach((h) => heroWord(sc, f, h, mode));
  if (id === 'H') {
    const w = waveAt(f);
    heroWord(sc, f, {text: '25', from: W.n25, to: W.still, at: [0, w.h * 0.6, w.z + 3], size: Math.max(6, w.h * 0.95), fill: '#ffd84a'}, mode);
    heroWord(sc, f, {text: 'MPH', from: W.n25, to: W.still, at: [0, w.h * 0.12, w.z + 3.2], size: Math.max(3, w.h * 0.42), fill: '#fffdf4'}, mode);
  }

  const groups = recolor(sc.groups.filter((g) => g.z < 900), mode, 'you-');
  const far = sc.groups.filter((g) => g.z >= 900);
  const sky = sea ? OCEAN : past ? PAST : BEACH;
  const ground = sea ? ocean(v, f) : [...beachGround(v, f, past), floodGround(v, f)];
  const bg = (
    <Backdrop v={v} sky={sky} far={far} mode={mode} id="bk">
      {ground}
      {groundWord(v, f, '2004', [0.9, 0.01, -1.4], 1.3, W.y2004, W.tilly, '#ffd84a')}
      {!sea && !fl.level ? <ShadowAt v={v} p={actorVisible(f) ? youJ(f).pelvis : null} /> : null}
      {past ? <ShadowAt v={v} p={tillyJ(f).pelvis} r={0.3} /> : null}
    </Backdrop>
  );
  const w = whiteAt(f);
  return (
    <AbsoluteFill style={{background: '#8fdaf4'}}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <defs>
          <radialGradient id="sun" cx="0.78" cy="0.12" r="0.55">
            <stop offset="0" stopColor="#fffbe0" stopOpacity={0.55} />
            <stop offset="1" stopColor="#fffbe0" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
            <stop offset="0.6" stopColor="#6a3a10" stopOpacity={0} />
            <stop offset="1" stopColor="#6a3a10" stopOpacity={0.35} />
          </radialGradient>
        </defs>
        <g transform={`translate(${cam.shake[0].toFixed(1)} ${cam.shake[1].toFixed(1)})`}>
          {bg}
          <Groups groups={groups} />
        </g>
        {mode === 'normal' ? <rect width={1080} height={1920} fill="url(#sun)" /> : null}
        {past && mode === 'normal' ? <rect width={1080} height={1920} fill="url(#vig)" /> : null}
        {id === 'E' && f >= W.nope && mode === 'normal' ? <rect width={1080} height={1920} fill="#0d3f50" opacity={0.12 * Math.min(1, (f - W.nope) / 6)} /> : null}
        {fs.tint > 0 ? <rect width={1080} height={1920} fill="#eef6ff" opacity={fs.tint} /> : null}
        {w > 0 ? <Whiteout f={f} k={w} /> : null}
        <Caption f={f} words={WORDS} end={N} colors={CAP_COLORS} y={capY(f)} hide={HEROES.some((h) => f >= h.from && f < h.to) || (id === 'H' && f >= W.n25) || (f >= W.y2004 && f < W.tilly)} />
      </svg>
      {HAS_VO ? <Audio src={staticFile(`${DIR}/vo.wav`)} volume={mix.voice} /> : null}
      {BEDS.map((b, i) => <Bed key={i} dir={DIR} file={b.file} from={b.from} dur={b.to - b.from + 6} startFrom={(b.at ?? 0) * 30} volume={(fr) => b.vol * (b.shape ? b.shape(fr + b.from) : 1) * duck(fr + b.from) * fadeIn(fr, 6) * fadeOut(fr, b.to - b.from + 6, 6) * (b.to >= N ? fadeOut(fr, N - b.from, 20) : 1) * mix.bed} />)}
      <Cues dir={DIR} cues={CUES} mix={mix} shape={(file, t) => (file === 'drain' ? Math.min(1, Math.max(0, (100 - t) / 14)) : 1)} />
    </AbsoluteFill>
  );
};
const ShadowAt: React.FC<{v: View; p: V | null; r?: number}> = ({v, p, r = 0.38}) => {
  if (!p) return null;
  const d = groundCircle(v, [p[0], p[1] > 10 ? BLD.h + 0.01 : 0.005, p[2]], r, 18);
  return d ? <path d={d} fill="#5a3f1c" opacity={0.3} /> : null;
};
// the foam closes over the frame (I): white, with foam blobs rolling in from the right
const Whiteout: React.FC<{f: number; k: number}> = ({f, k}) => (
  <g>
    {Array.from({length: 26}, (_, i) => {
      const x = 1180 - k * (900 + 500 * random(`wox${i}`)) + 60 * Math.sin(f * 0.4 + i);
      const y = random(`woy${i}`) * 2000 - 40;
      const r = 120 + 160 * random(`wor${i}`);
      return <circle key={i} cx={x} cy={y} r={r * (0.6 + k)} fill={i % 3 ? '#f4fbff' : '#d6f0f2'} stroke={INK} strokeWidth={6} />;
    })}
    <rect width={1080} height={1920} fill="#f4fbff" opacity={Math.max(0, k * 1.4 - 0.4)} />
  </g>
);
void [T0, PF, ROOF, lerp, sub];
