// What happens if you jump out of a moving car like in GTA? (video 06): drawing. "You" is a ball-hull human (drawHuman);
// the cars, palms, skyline, tower, grater and trophy are ball hulls and 3D panels. Two worlds: the game (neon sunset)
// and the real one (daylight asphalt). Captions are one word; hero words stand in the world.
import React from 'react';
import {AbsoluteFill, Audio, random, staticFile, useCurrentFrame} from 'remotion';
import {J, V, View, add, lerp, lerp3, makeView, mul, norm, sub, yawDir} from '../../lib/rig/core';
import {Groups, INK, Part, Scene, groundCircle} from '../../lib/rig/Draw';
import {Backdrop, Caption, FlashMode, Hero, HumanLook, Sky, drawHuman, drawSkeleton, heroWord, loadTitan, mixHex, recolor} from '../../lib/rig/kit';
import {Bed, Cue, Cues, duckOf, fadeIn, fadeOut, makeMix} from '../../lib/rig/sound';
import {VO_ACT} from './voact';
import {
  CRASH_F, CRASH_X, CarState, H12, H3, N, SHOTS, SKID_Z, T3_LAND, TW, W, WORDS, Z0, camAt, capY, carO, copChase, crashCop, doorOpen, fall12Y, fall3Y, flashAt, gameCar, isGame, isTower,
  realCar, shotAt, skidX, sim, youJ, ShotId, towerFloors,
} from './anim';

export const V06JumpOutOfCar_FRAMES = N;
loadTitan();
const DIR = 'videos/06_jump-out-of-car';

// ---------------------------------------------------------------- palettes
const GAME: Sky = {top: '#2a0f5e', mid: '#d03a9c', horizon: '#ffb35a', groundFar: '#3a2a62', groundNear: '#241a48'};
const REAL: Sky = {top: '#4fb2ea', mid: '#a6dcf6', horizon: '#eef6e4', groundFar: '#b5d68a', groundNear: '#8fbf5f'};
const REAL_T: Sky = {top: '#4fb2ea', mid: '#a6dcf6', horizon: '#eef6e4', groundFar: '#d2cdbf', groundNear: '#c3bdae'};
const PAL = {
  game: {road: '#2a2840', line: '#fff3b0', edge: '#ffd84a', walk: '#6a4a9a', walkEdge: '#8a62c4', speck: '#3a3858', palm: '#1d6b6a', palmDark: '#124a52', trunk: '#4a2f5a', bldg: '#341a68', glow: '#ff4fa3', win: ['#ff4fa3', '#33e1ff', '#ffd84a']},
  real: {road: '#585d68', line: '#f4f0e6', edge: '#f4f0e6', walk: '#d8d2c4', walkEdge: '#bdb7a8', speck: '#40444e', palm: '#3f9a4a', palmDark: '#2d7a3a', trunk: '#9a6a3a', bldg: '#dbe6ee', glow: '#ffffff', win: ['#a9d4ee', '#bfe0f2', '#cfe9f6']},
};
const YOU: HumanLook = {skin: '#f7bba3', skinDark: '#e3967c', shirt: '#ee6a2c', pants: '#2f4774', shoes: '#f4f0e6', hair: '#5a3620', sleeves: 'long'};
const GOLD = '#ffd84a';
const CAP_COLORS: Record<string, string> = {
  'GTA': '#ff4fa3', '6': '#ff4fa3', 'WRONG.': '#ff5b4d', '30': GOLD, '60?': GOLD, '12': GOLD, 'STORIES.': GOLD, 'THREE-STORY': GOLD, 'ASPHALT,': GOLD, 'GRATER.': '#c9d6e6', 'WINS.': GOLD, 'DOOR,': '#9fe0ff', 'STOPS.': '#9fe0ff', 'UP.': '#ff4fa3', 'ROAD': '#ff8a5b',
};

let MODE: FlashMode = 'normal';
const modeFill = (c: string) => (MODE === 'flash' ? INK : MODE === 'xray' ? '#0f1d3a' : c);
const modeStroke = (c: string) => (MODE === 'flash' ? INK : MODE === 'xray' ? '#050a18' : c);

// ---------------------------------------------------------------- sound (filled in phase 4)
const MIX = makeMix(['voice', 'bed', 'whooshes', 'impacts', 'comedy'] as const);
export const V06JumpOutOfCarMix = MIX.schema;
export const V06JumpOutOfCarMixDefault = MIX.defaults;
type Mix = typeof MIX.defaults;
const HAS_VO = true;
// measured peaks (s, peaks.py) of the levelled files in public/videos/06_jump-out-of-car/sfx
const PK: Record<string, number> = {boing: 0.03, boom: 0.18, brake: 0.17, cheer: 0.53, clunk: 0.11, crack: 0.16, crash: 0.59, ding: 0.1, door: 0.16, door_open: 0.13, gasp: 0.18, passby: 1.38, pop: 0.04, scrape: 0.33, scream: 0.08, screech: 0.56, siren1: 1.26, siren2: 1.95, slide: 0.08, slidewh: 0.59, steps: 0.08, swoosh: 0.15, swoosh2: 0.09, thud: 0.14, whistle: 0.82, whoosh: 0.35};
const cue = (f: number, file: string, vol: number, layer: string, max?: number): Cue => [f, file, PK[file] ?? 0, vol, layer, max];
// a soft swoosh on every cut (the hits carry their own sound)
const CUTS = SHOTS.map((s) => s[0]).filter((f) => f > 0 && f !== W.wrong && f !== W.hit && f !== 462 && f !== W.and3);
const CUES: Cue[] = [
  ...CUTS.map((f, i) => cue(f - 5, i % 2 ? 'swoosh2' : 'swoosh', f === W.jump || f === W.use ? 0.07 : 0.15, 'whooshes', 14)),
  // the game chase: the title pops, sirens far behind, a swerve
  cue(0, 'pop', 0.25, 'comedy'), cue(4, 'siren1', 0.09, 'impacts', 66), cue(58, 'siren2', 0.09, 'impacts', 46), cue(88, 'screech', 0.16, 'impacts', 22),
  // the game stunt: the leap, the land, the roll, the stand-up, the walk, the crash
  cue(130, 'thud', 0.4, 'impacts'), cue(130, 'boing', 0.2, 'comedy'), cue(134, 'slide', 0.16, 'impacts', 24),
  cue(W.up + 6, 'pop', 0.2, 'comedy'), cue(W.walk + 22, 'steps', 0.1, 'impacts', 14),
  cue(CRASH_F + 6, 'crash', 0.3, 'impacts', 22), cue(CRASH_F, 'boom', 0.3, 'impacts'),
  // real life: the thumbs-up, then WRONG. with the silence before it
  cue(W.right + 3, 'pop', 0.2, 'comedy'), cue(W.wrong, 'boom', 0.65, 'impacts'),
  cue(W.n30, 'pop', 0.2, 'comedy'), cue(W.and2 - 1, 'whoosh', 0.3, 'whooshes'),
  // the hit: bone crack, thud, the slide
  cue(W.hit, 'crack', 0.6, 'impacts'), cue(W.hit, 'thud', 0.7, 'impacts'), cue(W.hit + 3, 'slide', 0.28, 'impacts', 28),
  // 3 storeys: the fall, the landing, the number, the gasp
  cue(446, 'whistle', 0.14, 'whooshes', 40), cue(T3_LAND + 1, 'thud', 0.7, 'impacts'), cue(T3_LAND + 1, 'crack', 0.55, 'impacts'), cue(462, 'pop', 0.24, 'comedy'), cue(472, 'gasp', 0.2, 'comedy'),
  // 12 storeys: 60 MPH, a scream in the gap, the fall, the number
  cue(W.n60, 'pop', 0.2, 'comedy'), cue(494, 'scream', 0.3, 'comedy', 18), cue(506 + 25, 'whistle', 0.2, 'whooshes', 46), cue(W.n12, 'pop', 0.2, 'comedy'),
  // the skid: a thud as he arrives, gravel and scrape under the words, the word on the road, the grater
  cue(W.and3 + 1, 'thud', 0.4, 'impacts'),
  ...[578, 606, 634].map((f) => cue(f, 'slide', 0.12, 'impacts', 30)),
  ...[592, 620, 648].map((f) => cue(f, 'scrape', 0.1, 'impacts', 30)),
  cue(W.asphalt, 'pop', 0.24, 'comedy'),
  ...[666, 684, 700].map((f) => cue(f, 'scrape', 0.2, 'impacts', 30)),
  // the game again: a roll, the stand-up; real life: the slide whistle, the trophy and the cheer
  cue(722, 'boing', 0.22, 'comedy'), cue(W.up2 + 4, 'pop', 0.22, 'comedy'),
  cue(768, 'slidewh', 0.22, 'comedy'), cue(790, 'whoosh', 0.14, 'whooshes', 20), cue(800, 'pop', 0.2, 'comedy'),
  // the end: the door glow, the brakes, the stop, the door, the steps, the slam, the thumbs-up
  cue(W.door, 'pop', 0.15, 'comedy'), cue(W.after + 5, 'brake', 0.2, 'impacts', 20), cue(907, 'clunk', 0.3, 'impacts'),
  cue(910, 'door_open', 0.4, 'impacts'), cue(916, 'steps', 0.12, 'impacts', 20), cue(932, 'door', 0.5, 'impacts'), cue(940, 'pop', 0.24, 'comedy'), cue(941, 'ding', 0.2, 'comedy'),
];
// beds: the engine under the car shots (silent for the beat before WRONG.), wind while he falls, quiet traffic and wind
// in the two short ones. Every bed dips under the narrator (VO_ACT).
const duck = duckOf(VO_ACT);
const BEDS: {file: string; from: number; to: number; vol: number; at?: number; shape?: (f: number) => number}[] = [
  {file: 'bed_engine', from: 0, to: 140, vol: 0.3, at: 0, shape: (f) => (f > 126 ? Math.max(0, 1 - (f - 126) / 14) : 1)},
  {file: 'bed_engine', from: 203, to: 291, vol: 0.4, at: 0, shape: (f) => (f > 280 ? Math.max(0, 1 - (f - 280) / 11) : 1)},
  {file: 'bed_engine', from: 293, to: 384, vol: 0.42, at: 3, shape: (f) => (f > 372 ? Math.max(0, 1 - (f - 372) / 12) : 1)},
  {file: 'bed_wind', from: 389, to: 554, vol: 0.34, at: 0, shape: (f) => (f < 482 ? 0.5 : 0.5 + 0.5 * Math.min(1, (f - 482) / 40))},
  {file: 'bed_wind', from: 552, to: 708, vol: 0.2, at: 4},
  {file: 'bed_engine', from: 708, to: 762, vol: 0.2, at: 2},
  {file: 'bed_wind', from: 762, to: 808, vol: 0.2, at: 8},
  {file: 'bed_engine', from: 817, to: 905, vol: 0.3, at: 0, shape: (f) => Math.min(1, (f - 817) / 30) * (f > W.after ? Math.max(0.12, 1 - (f - W.after) / 22) : 1)},
  {file: 'bed_wind', from: 902, to: N, vol: 0.14, at: 2},
];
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
const centroid = (pts: V[]) => pts.reduce((a, b) => add(a, mul(b, 1 / pts.length)), [0, 0, 0] as V);
const panel = (sc: Scene, key: string, pts: V[], fill: string, z: number, ink = true, k = 1.4) => {
  const d = polyPath(sc.v, pts);
  if (!d) return;
  sc.raw(key, z, <path d={d} fill={modeFill(fill)} stroke={ink ? modeStroke(INK) : 'none'} strokeWidth={inkW(sc.v, centroid(pts), k)} strokeLinejoin="round" />);
};
const decal = (v: View, key: string, pts: V[], fill: string, o = 1) => {
  const d = polyPath(v, pts);
  return d ? <path key={key} d={d} fill={fill} opacity={o} /> : null;
};
const decalLine = (v: View, key: string, pts: V[], w: number, c: string, o = 1) => {
  const q = pts.map((p) => v.cam(p));
  if (q.some((p) => p[2] < NEAR)) return null;
  const s = q.map((p) => v.px(p));
  const z = q.reduce((a, p) => a + p[2], 0) / q.length;
  const ww = Math.max(1.2, Math.min(16, (w * v.f) / z));
  return <path key={key} d={'M' + s.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')} fill="none" stroke={c} strokeWidth={ww} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
};
const line = (sc: Scene, key: string, pts: V[], w: number, c: string, z?: number) => sc.group(key, [{line: pts, w, c, taper: true}], z === undefined ? {} : {z});

// ---------------------------------------------------------------- the road (decals under everything that stands)
const roadDecals = (v: View, cx: number, game: boolean): React.ReactNode[] => {
  const P = game ? PAL.game : PAL.real;
  const out: React.ReactNode[] = [];
  const x0 = cx - 90;
  const x1 = cx + 110;
  out.push(decal(v, 'walk', [[x0, 0, 6.2], [x1, 0, 6.2], [x1, 0, 10.5], [x0, 0, 10.5]], P.walk));
  out.push(decal(v, 'walk2', [[x0, 0, -6.2], [x1, 0, -6.2], [x1, 0, -10.5], [x0, 0, -10.5]], P.walk));
  out.push(decal(v, 'road', [[x0, 0, -6.2], [x1, 0, -6.2], [x1, 0, 6.2], [x0, 0, 6.2]], P.road));
  for (const z of [6.2, -6.2]) out.push(decalLine(v, `cu${z}`, [[x0, 0, z], [x1, 0, z]], 0.16, P.walkEdge));
  for (const z of [5.5, -5.5]) out.push(decalLine(v, `ed${z}`, [[x0, 0, z], [x1, 0, z]], 0.13, P.edge));
  const d0 = Math.floor(x0 / 9) * 9;
  for (const z of [-3.6, 0, 3.6]) for (let x = d0; x < x1; x += 9) out.push(decalLine(v, `d${z}-${x}`, [[x, 0, z], [x + 3.4, 0, z]], 0.13, P.line));
  // asphalt flecks
  const s0 = Math.floor((cx - 28) / 2.6) * 2.6;
  for (let x = s0; x < cx + 36; x += 2.6) {
    for (let k = 0; k < 3; k++) {
      const z = (random(`f${x.toFixed(1)}-${k}`) - 0.5) * 11.4;
      const xx = x + random(`g${x.toFixed(1)}-${k}`) * 2.2;
      out.push(decalLine(v, `s${x.toFixed(1)}-${k}`, [[xx, 0, z], [xx + 0.35, 0, z + 0.06]], 0.05, P.speck, 0.8));
    }
  }
  return out;
};
const patchDecals = (v: View, cx: number): React.ReactNode[] => {
  // the pavement in front of the tower
  const out: React.ReactNode[] = [];
  out.push(decal(v, 'pave', [[cx - 80, 0, Z0 - 5.5], [cx + 80, 0, Z0 - 5.5], [cx + 80, 0, Z0], [cx - 80, 0, Z0]], '#d9d4c6'));
  out.push(decal(v, 'street', [[cx - 80, 0, Z0 - 40], [cx + 80, 0, Z0 - 40], [cx + 80, 0, Z0 - 5.5], [cx - 80, 0, Z0 - 5.5]], '#5b606b'));
  out.push(decalLine(v, 'kerb', [[cx - 80, 0, Z0 - 5.5], [cx + 80, 0, Z0 - 5.5]], 0.18, '#f4f0e6'));
  for (let x = -40; x < 40; x += 3) out.push(decalLine(v, `p${x}`, [[x, 0, Z0 - 5.5], [x, 0, Z0]], 0.05, '#bdb7a8', 0.7));
  return out;
};

// ---------------------------------------------------------------- palms and the skyline
const palm = (sc: Scene, key: string, base: V, h: number, lean: number, game: boolean) => {
  const P = game ? PAL.game : PAL.real;
  const top: V = add(base, [lean, h, 0]);
  const mid: V = add(base, [lean * 0.35, h * 0.55, 0]);
  const parts: Part[] = [{balls: [{p: base, r: 0.22}, {p: mid, r: 0.16}, {p: top, r: 0.12}], fill: P.trunk}];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const dx = Math.cos(a) * 1.9;
    const dz = Math.sin(a) * 1.9;
    parts.push({line: [add(top, [0, 0.1, 0]), add(top, [dx * 0.5, 0.65, dz * 0.5]), add(top, [dx, 0.1, dz])], w: 0.34, taper: true, c: k % 2 ? P.palm : P.palmDark});
  }
  sc.group(key, parts, {zBias: 0});
};
const drawPalms = (sc: Scene, cx: number, game: boolean) => {
  const sp = 12;
  const i0 = Math.floor((cx - 60) / sp);
  for (let i = i0; i < i0 + 12; i++) {
    for (const [z, o] of [[11.5, 0], [-11.8, 4.5]] as [number, number][]) {
      const x = i * sp + o + (random(`px${i}${z}`) - 0.5) * 3;
      const h = 6 + 2.2 * random(`ph${i}${z}`);
      palm(sc, `palm${i}${z}`, [x, 0, z], h, (random(`pl${i}${z}`) - 0.5) * 1.6, game);
    }
  }
};
const skyline = (sc: Scene, v: View, game: boolean) => {
  const P = game ? PAL.game : PAL.real;
  const az = Math.atan2(v.fwd[2], v.fwd[0]);
  const D = 420;
  const step = (7 * Math.PI) / 180;
  const n0 = Math.round(az / step);
  for (let n = n0 - 12; n <= n0 + 12; n++) {
    const th = n * step + (random(`ba${n}`) - 0.5) * 0.03;
    const dir: V = [Math.cos(th), 0, Math.sin(th)];
    const perp: V = [-Math.sin(th), 0, Math.cos(th)];
    const c = add([v.pos[0], 0, v.pos[2]], mul(dir, D));
    const w = 30 + 34 * random(`bw${n}`);
    const h = 28 + 100 * random(`bh${n}`) ** 1.6;
    const pts: V[] = [add(c, mul(perp, -w / 2)), add(c, mul(perp, w / 2)), add(add(c, mul(perp, w / 2)), [0, h, 0]), add(add(c, mul(perp, -w / 2)), [0, h, 0])];
    const d = polyPath(v, pts);
    if (!d) continue;
    const rows = Math.floor(h / 9);
    const wins: React.ReactNode[] = [];
    for (let r = 1; r < rows; r++) {
      const a = v.proj(add(add(c, mul(perp, -w / 2 + 3)), [0, r * 9, 0]));
      const b = v.proj(add(add(c, mul(perp, w / 2 - 3)), [0, r * 9, 0]));
      if (a.z < 1) continue;
      const u = v.f / a.z;
      wins.push(<line key={r} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={P.win[(r + n + 30) % 3]} strokeWidth={Math.max(2, 2.6 * u)} strokeDasharray={`${Math.max(3, 3.2 * u)} ${Math.max(3, 2.6 * u)}`} opacity={game ? 0.9 : 0.55} />);
    }
    sc.raw(`sky${n}`, 950 + random(`bz${n}`), <g><path d={d} fill={modeFill(game ? mixHex(P.bldg, '#ff4fa3', 0.14 * random(`sm${n}`)) : mixHex(P.bldg, '#c4d4e0', 0.4 * random(`sm${n}`)))} stroke={modeStroke(game ? '#1a0a3a' : '#9fb4c2')} strokeWidth={3} />{MODE === 'normal' ? wins : null}</g>);
  }
};
const SUN: V = [0, 70, -700];
const drawSun = (sc: Scene, cx: number) => {
  const p: V = [cx - 100, SUN[1], SUN[2]];
  sc.group('sun', [{balls: [{p, r: 85}], fill: '#ffd0a0', ink: null}, {balls: [{p, r: 62}], fill: '#fff0c0', ink: null}], {z: 990});
};

// ---------------------------------------------------------------- cars
type CarLook = {body: string; trim: string; glass: string; cop?: boolean};
const PLAYER: CarLook = {body: '#14c8c0', trim: '#0d8f95', glass: '#bfeaf5'};
const PLAYER_R: CarLook = {body: '#e8433a', trim: '#a52a24', glass: '#bfeaf5'};
const COP: CarLook = {body: '#f2f2f2', trim: '#2a5aff', glass: '#2b3550', cop: true};
const carLocal = (c: CarState) => {
  const f = yawDir(c.yaw);
  const s = yawDir(c.yaw + 90);
  const pitch = ((c.pitch ?? 0) * Math.PI) / 180;
  return (a: number, y: number, b: number): V => add([c.x, 0, c.z], add(mul(f, a), add(mul(s, b), [0, y - a * Math.sin(pitch) * 0.5, 0])));
};
const drawCar = (sc: Scene, key: string, c: CarState, L: CarLook, f: number, o: {door?: number; glowDoor?: number; inside?: boolean} = {}) => {
  const P = carLocal(c);
  const fw = yawDir(c.yaw);
  const sd = yawDir(c.yaw + 90);
  const ctr = P(0, 0.5, 0);
  const cz = sc.v.cam(ctr)[2];
  if (cz < 0.6 || cz > 90) return;
  const zb = cz - (o.inside ? 1.0 : 0.05);
  const dark = (col: string) => mixHex(col, '#15142a', 0.25);
  // body: a rounded box, low
  const lower: V[] = [];
  for (const a of [-2.0, 2.0]) for (const b of [-0.72, 0.72]) lower.push(P(a, 0.5, b));
  const upper: V[] = [];
  for (const a of [-1.95, 1.95]) for (const b of [-0.68, 0.68]) upper.push(P(a, 0.8, b));
  sc.group(`${key}-body`, [{balls: [...lower.map((p) => ({p, r: 0.3})), ...upper.map((p) => ({p, r: 0.18}))], fill: L.body}], {z: zb});
  if (L.cop) {
    // cabin with dark glass and a roof cap, a light bar
    const cab: V[] = [];
    for (const a of [-0.95, 0.55]) for (const b of [-0.6, 0.6]) cab.push(P(a, 1.12, b));
    sc.group(`${key}-cab`, [{balls: cab.map((p) => ({p, r: 0.2})), fill: L.glass}, {balls: [P(-0.9, 1.5, 0), P(0.5, 1.5, 0)].map((p) => ({p, r: 0.13})), fill: L.body}], {z: zb - 0.05});
    const ph = Math.floor(f / 4) % 2;
    for (const [bb, col, on] of [[-0.35, '#ff2a2a', ph === 0], [0.35, '#2a6aff', ph === 1]] as [number, string, boolean][]) {
      const lp = P(-0.2, 1.68, bb);
      sc.group(`${key}-lt${bb}`, [{balls: [{p: lp, r: 0.13}], fill: on ? col : mixHex(col, '#222', 0.6)}], {z: zb - 0.08});
      if (on && MODE === 'normal') {
        const q = sc.v.proj(lp);
        if (q.z > 0.5) sc.raw(`${key}-gl${bb}`, zb - 0.09, <circle cx={q.x} cy={q.y} r={Math.min(170, (0.6 * sc.v.f) / q.z)} fill={col} opacity={0.2} />);
      }
    }
  } else {
    // convertible: windscreen and seat backs
    const ws: V[] = [P(0.5, 0.95, -0.66), P(0.5, 0.95, 0.66), P(0.2, 1.38, 0.62), P(0.2, 1.38, -0.62)];
    panel(sc, `${key}-ws`, ws, L.glass, zb - 0.02, true, 1.0);
    sc.group(`${key}-seat`, [{balls: [P(-0.75, 0.95, -0.36), P(-0.75, 0.95, 0.36)].map((p) => ({p, r: 0.2})), fill: dark(L.trim)}], {z: zb + 0.4});
  }
  // wheels
  const spin = (c.x * 0.37 > 0 ? c.x : -c.x) / 0.37;
  for (const a of [-1.3, 1.3]) {
    for (const b of [-0.82, 0.82]) {
      const wc = P(a, 0.37, b);
      const wz = sc.v.cam(wc)[2];
      const near = wz < cz;
      const z = near ? wz - 0.45 : wz + 0.3;
      const outer = P(a, 0.37, b * 1.1);
      sc.group(`${key}-w${a}${b}`, [
        {balls: [{p: P(a, 0.37, b * 0.9), r: 0.38}, {p: outer, r: 0.38}], fill: '#26262e'},
        {balls: [{p: outer, r: 0.2}], fill: '#c9ccd4', wMul: 0.7},
        {line: [add(outer, mul(fw, 0.17 * Math.cos(spin + a)) as V), add(outer, mul(fw, -0.17 * Math.cos(spin + a)) as V)].map((p, i) => add(p, [0, (i ? -1 : 1) * 0.17 * Math.sin(spin + a), 0]) as V), w: 0.05, c: '#6c7078'},
      ], {z});
    }
  }
  // lights and side details on the faces that face the camera
  const frontP = P(2.08, 0.62, 0);
  if (sc.facing(frontP, fw, 0.0)) {
    for (const b of [-0.5, 0.5]) sc.group(`${key}-hl${b}`, [{balls: [{p: P(2.1, 0.62, b), r: 0.11}], fill: '#fff2a0'}], {z: zb - 0.3});
  }
  const rearP = P(-2.08, 0.62, 0);
  if (sc.facing(rearP, mul(fw, -1), 0.0)) {
    for (const b of [-0.5, 0.5]) sc.group(`${key}-tl${b}`, [{balls: [{p: P(-2.1, 0.62, b), r: 0.1}], fill: '#ff3a3a'}], {z: zb - 0.3});
  }
  for (const sg of [-1, 1]) {
    const sideP = P(0, 0.6, 0.78 * sg);
    if (!sc.facing(sideP, mul(sd, sg), 0.02)) continue;
    const open = o.door && sg === -1 ? o.door : 0;
    const parts: Part[] = [];
    if (L.cop) parts.push({line: [P(-1.9, 0.56, 0.8 * sg), P(0, 0.54, 0.82 * sg), P(1.9, 0.56, 0.8 * sg)], w: 0.16, c: L.trim, taper: true});
    parts.push({line: [P(-0.6, 0.45, 0.8 * sg), P(-0.6, 0.95, 0.8 * sg)], w: 0.025, c: INK});
    parts.push({line: [P(0.55, 0.45, 0.8 * sg), P(0.55, 0.95, 0.8 * sg)], w: 0.025, c: INK});
    parts.push({line: [P(-0.5, 0.88, 0.8 * sg), P(-0.2, 0.88, 0.8 * sg)], w: 0.045, c: INK});
    if (!open) sc.group(`${key}-side${sg}`, parts, {z: zb - 0.4});
    // the door: swings open about its front edge
    if (open && sg === -1) {
      const th = (open * 80 * Math.PI) / 180;
      const hinge = (y: number): V => P(0.55, y, -0.8);
      const free = (y: number): V => add(hinge(y), add(mul(fw, -1.1 * Math.cos(th)), mul(sd, 1.1 * Math.sin(th) * -1)));
      panel(sc, `${key}-door`, [hinge(0.4), free(0.4), free(0.98), hinge(0.98)], L.body, zb - 0.6, true, 1.1);
    }
    if (o.glowDoor && sg === -1 && MODE === 'normal') {
      const q = sc.v.proj(P(-0.35, 0.88, -0.82));
      if (q.z > 0.5) sc.raw(`${key}-hdl`, zb - 0.7, <circle cx={q.x} cy={q.y} r={(0.5 + 0.5 * o.glowDoor) * (0.5 * sc.v.f) / q.z} fill="none" stroke="#ffd84a" strokeWidth={8} opacity={o.glowDoor} />);
    }
  }
};

// ---------------------------------------------------------------- the tower
const tower = (sc: Scene, id: ShotId, f: number, pelY: number) => {
  const floors = towerFloors(id);
  const H = floors * TW.floorH;
  const x0 = TW.x0;
  const x1 = TW.x1;
  const z = Z0;
  const pts: V[] = [[x0, 0, z], [x1, 0, z], [x1, H, z], [x0, H, z]];
  panel(sc, 'tw-wall', pts, '#ece3d2', z + 50, true, 1.6);
  // a ledge on the roof
  panel(sc, 'tw-ledge', [[x0 - 0.3, H - 0.35, z - 0.45], [x1 + 0.3, H - 0.35, z - 0.45], [x1 + 0.3, H, z - 0.45], [x0 - 0.3, H, z - 0.45]], '#cfc4ae', z + 40, true, 1.2);
  // floor bands and windows
  const cols = [-4.5, -1.5, 1.5, 4.5];
  for (let r = 0; r < floors; r++) {
    const y0 = r * TW.floorH;
    const lit = Math.abs(pelY - (y0 + 1.5)) < 1.15 && id !== 'J';
    panel(sc, `tw-band${r}`, [[x0, y0 + 0.02, z - 0.02], [x1, y0 + 0.02, z - 0.02], [x1, y0 + 0.16, z - 0.02], [x0, y0 + 0.16, z - 0.02]], '#b8ac95', z + 45, false);
    for (let c = 0; c < cols.length; c++) {
      const xc = cols[c];
      const on = lit && c >= 1 && c <= 2;
      panel(sc, `tw-w${r}-${c}`, [[xc - 0.85, y0 + 0.8, z - 0.03], [xc + 0.85, y0 + 0.8, z - 0.03], [xc + 0.85, y0 + 2.4, z - 0.03], [xc - 0.85, y0 + 2.4, z - 0.03]], on ? '#fff1a8' : '#7fc4e8', z + 44, true, 0.8);
      if (!on) panel(sc, `tw-m${r}-${c}`, [[xc - 0.03, y0 + 0.8, z - 0.04], [xc + 0.03, y0 + 0.8, z - 0.04], [xc + 0.03, y0 + 2.4, z - 0.04], [xc - 0.03, y0 + 2.4, z - 0.04]], '#b8ac95', z + 43, false);
    }
  }
  void f;
};

// ---------------------------------------------------------------- effects
const puffs = (sc: Scene, f: number, tag: string, from: number, to: number, at: (t: number) => V, every: number, life: number, col: string, fade: string, rise = 0.04, r0 = 0.1, grow = 0.012, ink = 0.35) => {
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
const sparks = (sc: Scene, f: number, at: V, back: number) => {
  for (let k = 0; k < 4; k++) {
    const s = `${Math.floor(f / 2)}-${k}`;
    const a = add(at, [(random(`spa${s}`) - 0.5) * 0.3, 0.02, (random(`spb${s}`) - 0.5) * 0.5]);
    const b = add(a, [-back * (0.3 + random(`spc${s}`)), 0.2 + 0.4 * random(`spd${s}`), (random(`spe${s}`) - 0.5) * 0.4]);
    line(sc, `sp${k}`, [a, b], 0.07, '#ffb347');
  }
};
const trophy = (sc: Scene, f: number, base: V, rise: number, pop: number) => {
  if (rise <= 0) return;
  const s = pop;
  const P = (x: number, y: number): V => add(base, [x * s, (y - (1 - rise) * 1.4) * s, 0]);
  const parts: Part[] = [
    {balls: [{p: P(-0.2, 0.08), r: 0.13}, {p: P(0.2, 0.08), r: 0.13}], fill: '#b8942a'},
    {balls: [{p: P(0, 0.3), r: 0.08}, {p: P(0, 0.55), r: 0.07}], fill: GOLD},
    {balls: [{p: P(-0.26, 1.0), r: 0.14}, {p: P(0.26, 1.0), r: 0.14}, {p: P(0, 0.78), r: 0.2}, {p: P(0, 0.95), r: 0.24}], fill: GOLD},
    {line: [P(-0.34, 1.0), P(-0.55, 0.95), P(-0.5, 0.75), P(-0.25, 0.72)], w: 0.07, c: INK},
    {line: [P(0.34, 1.0), P(0.55, 0.95), P(0.5, 0.75), P(0.25, 0.72)], w: 0.07, c: INK},
    {line: [P(-0.34, 1.0), P(-0.55, 0.95), P(-0.5, 0.75), P(-0.25, 0.72)], w: 0.04, c: GOLD},
    {line: [P(0.34, 1.0), P(0.55, 0.95), P(0.5, 0.75), P(0.25, 0.72)], w: 0.04, c: GOLD},
    {line: [P(-0.12, 1.12), P(-0.05, 0.85)], w: 0.05, c: '#fff6c2', taper: true},
  ];
  sc.group('trophy', parts, {merged: false});
  void f;
};
const confetti = (sc: Scene, f: number, from: number, c: V) => {
  if (f < from) return;
  const t = (f - from) / 30;
  const cols = ['#ff4fa3', '#33e1ff', '#ffd84a', '#7fe08a', '#ff8a5b'];
  for (let i = 0; i < 26; i++) {
    const a = random(`ca${i}`) * Math.PI * 2;
    const sp = 1.6 + 2.2 * random(`cs${i}`);
    const p: V = [c[0] + Math.cos(a) * sp * t * 0.9, c[1] + 0.9 + 3.2 * t * random(`cu${i}`) * 1.4 - 0.5 * 5 * t * t + 1.2, c[2] + Math.sin(a) * sp * t * 0.5];
    if (p[1] < 0.05) continue;
    const q = add(p, [0.16 * Math.cos(t * 9 + i), 0.16 * Math.sin(t * 9 + i), 0]);
    line(sc, `cf${i}`, [p, q], 0.09, cols[i % 5], undefined);
  }
};
const cheeseCurls = (sc: Scene, f: number, j: J, x: number) => {
  for (let i = 0; i < 14; i++) {
    const t0 = f - ((i * 3) % 24);
    const age = (f - t0) / 30;
    const sx = skidX(Math.max(0, t0)) + (random(`cx${i}`) - 0.3) * 0.9;
    const v0: V = [-0.8 - 1.2 * random(`cvx${i}`), 2.6 + 1.6 * random(`cvy${i}`), (random(`cvz${i}`) - 0.5) * 2.2];
    const pts: V[] = [0, 0.04, 0.08, 0.12, 0.16].map((d) => {
      const tt = age + d;
      return [sx + v0[0] * tt, Math.max(0.04, 0.15 + v0[1] * tt - 0.5 * 9 * tt * tt), SKID_Z + v0[2] * tt] as V;
    });
    if (pts[0][1] <= 0.05 && age > 0.3) continue;
    sc.group(`cc${i}`, [{line: pts, w: 0.2, c: INK, taper: true}, {line: pts, w: 0.13, c: GOLD, taper: true}], {});
  }
  void j;
  void x;
};
const grater = (v: View, cx: number): React.ReactNode[] => {
  const out: React.ReactNode[] = [];
  const x0 = cx - 12;
  const x1 = cx + 22;
  out.push(decal(v, 'gr', [[x0, 0, -4.2], [x1, 0, -4.2], [x1, 0, 4.2], [x0, 0, 4.2]], '#c3cad6'));
  out.push(decalLine(v, 'gre1', [[x0, 0, 4.2], [x1, 0, 4.2]], 0.2, '#8d96a6'));
  out.push(decalLine(v, 'gre2', [[x0, 0, -4.2], [x1, 0, -4.2]], 0.2, '#8d96a6'));
  const s0 = Math.floor(x0 / 1.1) * 1.1;
  for (let x = s0; x < x1; x += 1.1) {
    for (let z = -3.6; z < 3.7; z += 0.9) {
      const xo = x + ((Math.round(z / 0.9) % 2) * 0.55);
      out.push(decalLine(v, `gh${x.toFixed(1)}-${z.toFixed(1)}`, [[xo - 0.2, 0, z], [xo + 0.1, 0, z + 0.04], [xo + 0.2, 0, z]], 0.16, '#2a2f3a'));
      out.push(decalLine(v, `gl${x.toFixed(1)}-${z.toFixed(1)}`, [[xo - 0.2, 0, z - 0.1], [xo + 0.2, 0, z - 0.1]], 0.04, '#f2f6fb'));
    }
  }
  return out;
};
// the stars of the game's wanted level (a HUD graphic, no text)
const Stars: React.FC<{n: number; blink: boolean; f: number}> = ({n, blink, f}) => {
  const star = (cx: number, cy: number, r: number) => {
    const pts = Array.from({length: 10}, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      return `${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
    });
    return 'M' + pts.join('L') + 'Z';
  };
  const on = !blink || Math.floor(f / 3) % 2 === 0;
  return (
    <g>
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={star(540 + (i - 2) * 86, 300, 36)} fill={i < n ? (on ? '#ffd84a' : '#ff5b4d') : '#ffffff'} fillOpacity={i < n ? 1 : 0.18} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      ))}
    </g>
  );
};
const starsAt = (f: number) => {
  if (f < W.every) return {n: 0, blink: false};
  const marks = [W.every, W.chase, W.ends, W.same, W.way];
  const n = marks.filter((m) => f >= m).length;
  return {n, blink: f >= W.way};
};

// ---------------------------------------------------------------- the frame
export const V06JumpOutOfCar: React.FC<Partial<Mix>> = (props) => {
  const mix: Mix = {...MIX.defaults, ...props};
  const f = useCurrentFrame();
  const cam = camAt(f);
  const v = makeView(cam);
  const fs = flashAt(f);
  MODE = fs.mode;
  const {id} = shotAt(f);
  const game = isGame(id);
  const tw = isTower(id);
  const sc = new Scene(v, Math.floor(f / 3));
  const j = youJ(f);
  const jp = f > 0 ? youJ(f - 0.5) : null;
  const fast = false;

  // ---- the world
  const camX = cam.pos[0];
  const road = !tw;
  if (road) drawPalms(sc, id === 'N1' || id === 'N2' ? 1500 : camX, game);
  skyline(sc, v, game);
  if (game) drawSun(sc, camX);
  if (tw) {
    tower(sc, id, f, j.pelvis[1]);
    // far palms on the street side
    for (const x of [-16, -9, 9, 16]) palm(sc, `tpalm${x}`, [x, 0, Z0 - 8], 5.5, 0.6, false);
  }

  // ---- cars
  const inCar = (c: CarState) => Math.abs(j.pelvis[0] - c.x) < 2.6 && Math.abs(j.pelvis[2] - c.z) < 1.3 && j.pelvis[1] < 2.2;
  if (id === 'A' || id === 'B1' || id === 'B2' || id === 'C1') drawCar(sc, 'pc', gameCar(f), PLAYER, f, {inside: inCar(gameCar(f))});
  if (id === 'A' || id === 'B1' || id === 'B2') for (let i = 0; i < 3; i++) drawCar(sc, `cop${i}`, copChase(i, f), COP, f + i * 2);
  if (id === 'C1' || id === 'C2' || id === 'C3') drawCar(sc, 'cop0', copChase(0, f), COP, f);
  if (id === 'C4') {
    drawCar(sc, 'cr0', crashCop(0, f), COP, f);
    drawCar(sc, 'cr1', crashCop(1, f), COP, f + 2);
  }
  if (['D1', 'D2', 'E', 'F', 'G1', 'G2'].includes(id)) drawCar(sc, 'rc', realCar(f), PLAYER_R, f, {inside: inCar(realCar(f))});
  if (['O1', 'O2', 'O3'].includes(id)) drawCar(sc, 'oc', carO(f), PLAYER_R, f, {inside: inCar(carO(f)), door: id === 'O3' ? doorOpen(f) : 0, glowDoor: f >= W.door && f < W.door + 14 ? Math.sin(((f - W.door) / 14) * Math.PI) : 0});

  // ---- the actor
  const face = {
    smug: (id === 'C3' && f > W.up) || id === 'C4' || (id === 'D1' && f >= W.real - 6) || id === 'D2' || id === 'M2' || id === 'O1' || id === 'O3' || (id === 'H' && f < 410),
    scared: ['E', 'F', 'G1', 'I', 'K', 'S1', 'S2', 'S3', 'S4', 'C1'].includes(id) || (id === 'H' && f >= 410),
    daze: ['G2', 'I3', 'N1', 'N2'].includes(id),
    thumbUp: (id === 'D2' && f >= W.right + 2 && f < W.wrong) || ((id === 'C3' || id === 'C4') && f >= W.up + 6) || (id === 'M2' && f >= W.up2 + 8) || (id === 'O3' && f >= 942),
  };
  if (fs.mode === 'xray') drawSkeleton(sc, j);
  drawHuman(sc, 'you', j, fast ? jp : null, YOU, face, f);

  // ---- effects
  if (id === 'G2') puffs(sc, f, 'dl', W.hit, W.hit + 12, () => [youJ(W.hit).pelvis[0], 0, youJ(W.hit).pelvis[2]], 2, 14, '#ece6dc', '#c3bdb3', 0.04, 0.09, 0.016, 0.12);
  if (['S1', 'S2', 'S3', 'S4'].includes(id)) {
    puffs(sc, f, 'sk', W.and3, 700, (t) => [skidX(t) - 0.5, 0.08, SKID_Z], 2, 14, '#ece6dc', '#b9b4aa', 0.03, 0.07, 0.012, 0.1);
    if (f < 700) sparks(sc, f, [skidX(f) - 0.6, 0.05, SKID_Z], 1.4);
  }
  if (id === 'S4') cheeseCurls(sc, f, j, skidX(f));
  if (id === 'C4' && f >= CRASH_F) {
    const k = f - CRASH_F;
    const c: V = [CRASH_X, 0.9, -0.2];
    const cols = ['#ffd84a', '#ff8a3a', '#ff4a2a', '#ffb347'];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const r = Math.min(1.4, 0.2 + 0.18 * k) * (0.7 + 0.3 * random(`fb${i}`)) * (k > 10 ? Math.max(0, 1 - (k - 10) / 8) : 1);
      if (r < 0.05) continue;
      sc.group(`fb${i}`, [{balls: [{p: add(c, [Math.cos(a) * r * 0.9, 0.3 * Math.sin(a * 2) + k * 0.03, Math.sin(a) * r * 0.5]), r: r * 0.8}], fill: cols[i % 4], wMul: 0.8}], {boil: k, zBias: -0.3});
    }
    puffs(sc, f, 'cs', CRASH_F, CRASH_F + 40, () => [CRASH_X, 1.0, -0.2], 2, 30, '#4a4558', '#6a6578', 0.06, 0.16, 0.025);
  }
  if (id === 'N2') {
    const pop = f < W.wins ? 1 : [1.3, 1.12, 0.96, 1][Math.min(f - W.wins, 3)];
    trophy(sc, f, [1500 - 1.0, 0, 0.7], smoothstep((f - 794) / 12), pop * 1.5);
    confetti(sc, f, W.wins, [1500 - 1.0, 0, 0.7]);
  }
  if (id === 'O3' && f >= 900 && f < 920) puffs(sc, f, 'od', 900, 915, () => [carO(900).x + 0.1, 0.1, carO(900).z + 0.9], 3, 14, '#d6cfc3', '#9a958c', 0.03, 0.08, 0.01);

  // ---- hero words
  const heroes: Hero[] = [];
  const gc = gameCar(f);
  const rc = realCar(f);
  if (f >= W.gta && f < W.is) heroes.push({text: 'GTA 6', from: W.gta, to: W.is, at: [gc.x - 11, 5.2, gc.z - 5.5], size: 3.4, fill: '#ff4fa3'});
  if (id === 'F') {
    heroes.push({text: '30', from: W.n30, to: W.and2, at: [rc.x + 0.2, 3.7, rc.z], size: 2.0, fill: GOLD});
    heroes.push({text: 'MPH', from: W.n30, to: W.and2, at: [rc.x + 0.2, 2.85, rc.z], size: 0.95, fill: '#fffdf4'});
  }
  if (id === 'I3') heroes.push({text: '3', from: 462, to: 482, at: [-0.1, 1.55, Z0 - 0.5], size: 1.6, fill: GOLD});
  if (id === 'J') {
    heroes.push({text: '60', from: W.n60, to: 504, at: [1.2, 8.0, Z0 - 10], size: 4.7, fill: GOLD});
    heroes.push({text: 'MPH', from: W.n60, to: 504, at: [1.2, 4.6, Z0 - 10.2], size: 2.3, fill: '#fffdf4'});
  }
  if (id === 'K') heroes.push({text: '12', from: W.n12, to: W.stories, at: [0.5, j.pelvis[1] - 2.7, Z0 - 3.4], size: 3.0, fill: GOLD});
  heroes.forEach((h) => heroWord(sc, f, h, fs.mode));
  const heroUp = heroes.some((h) => f >= h.from && f < h.to);

  // ---- backdrop and the ground
  const groups = recolor(sc.groups.filter((g) => g.z < 900), fs.mode, 'you-');
  const far = sc.groups.filter((g) => g.z >= 900);
  const sky = game ? GAME : tw ? REAL_T : REAL;
  let ground: React.ReactNode[] = [];
  if (tw) ground = patchDecals(v, 0);
  else if (id === 'N1' || id === 'N2') ground = roadDecals(v, 1500, false);
  else if (id === 'S4') ground = [...roadDecals(v, camX, false), ...grater(v, skidX(f))];
  else ground = roadDecals(v, camX, game);
  const asphaltWord = f >= W.asphalt && f < W.basically ? groundWord(v, f, 'ASPHALT', [skidX(W.asphalt) + 6.2, 0.01, SKID_Z - 0.2], 1.45, W.asphalt) : null;
  const shadows: React.ReactNode[] = [];
  if (!tw && j.pelvis[1] < 3) shadows.push(<ShadowAt key="s" v={v} p={j.pelvis} />);
  const star = game ? starsAt(f) : null;
  const stars = game && f < W.so && id !== 'M1' && id !== 'M2' ? <Stars n={f >= 195 ? 0 : (star?.n ?? 0)} blink={(star?.blink ?? false) && f < 195} f={f} /> : null;
  const showStars = stars && f >= W.every - 6 && f < 200;
  return (
    <AbsoluteFill style={{background: '#2a0f5e'}}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <defs>
          <linearGradient id="gtint" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6a1a9a" stopOpacity={0.25} />
            <stop offset="0.5" stopColor="#ff4fa3" stopOpacity={0.0} />
            <stop offset="1" stopColor="#2a0f5e" stopOpacity={0.3} />
          </linearGradient>
          <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
            <stop offset="0.6" stopColor="#1a0a2a" stopOpacity={0} />
            <stop offset="1" stopColor="#1a0a2a" stopOpacity={0.4} />
          </radialGradient>
        </defs>
        <g transform={`translate(${cam.shake[0].toFixed(1)} ${cam.shake[1].toFixed(1)})`}>
          <Backdrop v={v} sky={sky} far={far} mode={fs.mode} id="bk">
            {ground}
            {asphaltWord}
            {shadows}
          </Backdrop>
          <Groups groups={groups} />
        </g>
        {game && fs.mode === 'normal' ? <rect width={1080} height={1920} fill="url(#gtint)" /> : null}
        {game && fs.mode === 'normal' ? <rect width={1080} height={1920} fill="url(#vig)" /> : null}
        {showStars ? stars : null}
        {fs.tint > 0 ? <rect width={1080} height={1920} fill="#eef6ff" opacity={fs.tint} /> : null}
        <Caption f={f} words={WORDS} end={N} colors={CAP_COLORS} y={capY(f)} hide={heroUp || (f >= W.asphalt && f < W.basically)} />
      </svg>
      {HAS_VO ? <Audio src={staticFile(`${DIR}/vo.wav`)} volume={mix.voice} /> : null}
      {BEDS.map((b, i) => <Bed key={i} dir={DIR} file={b.file} from={b.from} dur={b.to - b.from + 6} startFrom={(b.at ?? 0) * 30} volume={(fr) => b.vol * (b.shape ? b.shape(fr + b.from) : 1) * duck(fr + b.from) * fadeIn(fr, 6) * fadeOut(fr, b.to - b.from + 6, 6) * mix.bed} />)}
      <Cues dir={DIR} cues={CUES} mix={mix} />
      {sim.landings.length || H3 || H12 || fall12Y(0) || fall3Y(0) || CRASH_X ? null : null}
    </AbsoluteFill>
  );
};
const smoothstep = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const ShadowAt: React.FC<{v: View; p: V}> = ({v, p}) => {
  const d = groundCircle(v, [p[0], 0.005, p[2]], Math.max(0.2, 0.42 - p[1] * 0.04), 18);
  return d ? <path d={d} fill="#0b0716" opacity={0.3} /> : null;
};
// a word written flat on the road: the text reads left to right across the road (+z), its top pointing ahead (+x)
const groundWord = (v: View, f: number, text: string, at: V, size: number, from: number) => {
  const p0 = v.proj(at);
  const p1 = v.proj(add(at, [0, 0, 1]));
  const p2 = v.proj(add(at, [1, 0, 0]));
  if (p0.z < 0.5) return null;
  const pop = [1.3, 1.1, 0.97, 1][Math.min(f - from, 3)];
  const s = (size * pop) / 100;
  const m = [(p1.x - p0.x) * s, (p1.y - p0.y) * s, (p0.x - p2.x) * s, (p0.y - p2.y) * s, p0.x, p0.y].map((n) => n.toFixed(3)).join(' ');
  const style = {fontFamily: 'Titan One', fontSize: 100} as const;
  return (
    <g transform={`matrix(${m})`}>
      <text x={3} y={40} textAnchor="middle" style={style} fill="#2a2e38" stroke="#2a2e38" strokeWidth={10} strokeLinejoin="round" paintOrder="stroke">{text}</text>
      <text x={0} y={36} textAnchor="middle" style={style} fill={GOLD} stroke={INK} strokeWidth={7} strokeLinejoin="round" paintOrder="stroke">{text}</text>
    </g>
  );
};
void [lerp, lerp3, sub];
