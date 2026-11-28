// What happens if you get swallowed by a sperm whale? (video 03): drawing. Characters are ball hulls (drawHuman,
// whale.tsx), every world is 3D, flashes recolour the frame, captions are one word, hero words stand in the world.
import React from 'react';
import {AbsoluteFill, Audio, random, staticFile, useCurrentFrame} from 'remotion';
import {J, V, View, add, cross, lerp, lerp3, makeView, mul, norm, sub} from '../../lib/rig/core';
import {Groups, INK, Part, Scene} from '../../lib/rig/Draw';
import {Backdrop, Caption, FlashMode, Hero, HumanLook, Shadow, Sky, drawHuman, drawSkeleton, groundStroke, heroWord, horizon, loadTitan, recolor} from '../../lib/rig/kit';
import {Bed, Cue, Cues, fadeIn, fadeOut, makeMix} from '../../lib/rig/sound';
import {N, W, WORDS, camAt, clench, diverJ, flashAt, humpAt, sailorJ, shotAt, sim, spermAt, worldOf, youJ} from './anim';
import {drawWhale, whaleFrame} from './whale';

export const V03SpermWhale_FRAMES = N;
loadTitan();
const DIR = 'videos/03_sperm-whale';

// ---------------------------------------------------------------- looks
const hairAndGoggles = (sc: Scene, j: J, col: (c: string) => string) => {
  const {head: h, hf, hu, hs} = j;
  const hz = sc.v.cam(h)[2];
  sc.group('you-hair', [{balls: [{p: add(h, add(mul(hu, 0.07), mul(hf, -0.08))), r: 0.24}], fill: col('#5a3620')}], {z: sc.facing(h, hf, -0.2) ? hz + 0.05 : hz - 0.05});
  // goggles pushed up on the forehead (above the eyes, look.md §5), strap round the head
  const front = sc.facing(add(h, mul(hf, 0.2)), hf, -0.1);
  const strap: Part[] = [{line: [-1, -0.5, 0, 0.5, 1].map((k) => add(h, add(mul(hu, 0.2), add(mul(hs, 0.25 * k), mul(hf, 0.18 * Math.cos(k * 1.2)))))), w: 0.04, c: '#1d4f7a'}];
  sc.group('you-strap', strap, {z: front ? hz - 0.2 : hz + 0.2});
  if (front) sc.group('you-goggles', [-1, 1].map((sg) => ({balls: [{p: add(h, add(add(mul(hu, 0.21), mul(hf, 0.17)), mul(hs, 0.095 * sg))), r: 0.07}], fill: '#8fe0ff', wMul: 0.7})), {z: hz - 0.32});
  // snorkel up the side of the head
  const sn = [add(h, add(mul(hs, 0.2), add(mul(hf, 0.14), mul(hu, -0.1)))), add(h, add(mul(hs, 0.29), mul(hu, 0.1))), add(h, add(mul(hs, 0.27), mul(hu, 0.42)))];
  sc.group('you-snorkel', [{line: sn, w: 0.055, c: '#ff7a2a'}], {z: hz + 0.02});
};
const YOU_L: HumanLook = {skin: '#f1b98e', skinDark: '#d9946a', shirt: '#f1b98e', pants: '#ffcf3a', shoes: '#d9946a', hair: '#5a3620', sleeves: 'short', hat: hairAndGoggles};
const SAILOR_L: HumanLook = {skin: '#eab48f', skinDark: '#c98d68', shirt: '#e9e2cf', pants: '#3b4a6b', shoes: '#3a2a1d', hair: '#5a3620', mustache: '#6b4426', sleeves: 'long',
  hat: (sc, j, col) => sc.group('sailor-cap', [{balls: [{p: add(j.head, add(mul(j.hu, 0.16), mul(j.hf, -0.02))), r: 0.24}, {p: add(j.head, add(mul(j.hu, 0.2), mul(j.hf, 0.18))), r: 0.13}], fill: col('#26324d')}], {zBias: 0.02})};
const DIVER_L: HumanLook = {skin: '#d9a07a', skinDark: '#b77c58', shirt: '#1d2630', pants: '#1d2630', shoes: '#ffb21e', hair: '#1d2630', sleeves: 'long', ears: false,
  hat: (sc, j, col) => {
    sc.group('diver-hood', [{balls: [{p: add(j.head, mul(j.hf, -0.06)), r: 0.27}], fill: col('#1d2630')}], {zBias: 0.08});
    sc.group('diver-mask', [{balls: [{p: add(j.head, add(mul(j.hu, 0.2), mul(j.hf, 0.17))), r: 0.08}], fill: '#9fd8e8', wMul: 0.7}], {zBias: -0.3});
  }};

const WATER = {surf: '#8fdcf5', top: '#2fa7d8', deep: '#0b2a55', ray: '#bfefff'};
const CAPE = {surf: '#d3f0e2', top: '#3e8d7d', deep: '#0d2b2a', ray: '#d6f5e6'};
const GUT: Sky = {top: '#3a0d1b', mid: '#6e1f33', horizon: '#a3354a', groundFar: '#b9465a', groundNear: '#d65a6c'};
const DECK: Sky = {top: '#d9c08f', mid: '#e9d7b0', horizon: '#9fb6ae', groundFar: '#a77b4f', groundNear: '#8c6440'};

const HEROES: Hero[] = [
  {text: 'NOPE.', from: W.nope, to: W.noair, at: [0.05, 2.0, 0.4], size: 0.3, fill: '#ff5b4d'},
  {text: '1891', from: W.y1891, to: W.his, at: [0.8, 4.6, -2.5], size: 1.2, fill: '#ffd84a'},
  {text: 'FAKE', from: W.madeup, to: W.his, at: [0.8, 3.4, -2.45], size: 1.5, fill: '#ff5b4d'},
  {text: '30 SEC', from: W.thirty, to: W.spat, at: [-0.6, -7.6, 2.5], size: 0.9, fill: '#ffd84a'},
];
const CAP_COLORS = {'NOPE,': '#ff5b4d', '1891': '#ffd84a', '2021,': '#ffd84a', '30': '#ffd84a', 'FOUR': '#ffd84a'};

// ---------------------------------------------------------------- sound (phase 4: references/sound.md)
const MIX = makeMix(['voice', 'bed', 'whooshes', 'impacts', 'comedy'] as const);
export const V03SpermWhaleMix = MIX.schema;
export const V03SpermWhaleMixDefault = MIX.defaults;
type Mix = typeof MIX.defaults;
const HAS_VO = true;
const PK: Record<string, number> = {whale: 3.41, gulp: 0.66, squelch: 0.23, heart: 0.02, bubbles: 0.1, splash: 0.06, gull: 0.06, click: 0.2, swoosh: 0.15, swoosh2: 0.09, pop: 0.04, boing: 0.03, thud: 0.02, snap: 0.16};
const cue = (f: number, file: string, vol: number, layer: string, max?: number): Cue => [f, file, PK[file], vol, layer, max];
const CUTS = [W.its, W.so, W.right, W.noair, W.and, W.muscle, W.sailor, W.his, W.y2021, W.thirty, W.whales];
const CUES: Cue[] = [
  ...CUTS.map((f, i) => cue(f, i % 2 ? 'swoosh2' : 'swoosh', 0.45, 'whooshes')),
  cue(8, 'bubbles', 0.5, 'comedy'), cue(60, 'whale', 0.45, 'bed'), cue(W.throat, 'whale', 0.35, 'bed'),
  cue(W.fit + 11, 'gulp', 0.9, 'impacts'),
  cue(sim.landings[0]?.f ?? 169, 'thud', 0.8, 'impacts'), cue(sim.landings[0]?.f ?? 169, 'squelch', 0.6, 'impacts'),
  cue(W.camp, 'pop', 0.7, 'comedy'), cue(W.out, 'click', 0.7, 'comedy'), cue(W.there, 'pop', 0.45, 'comedy'), cue(W.like + 4, 'pop', 0.55, 'comedy'),
  cue(W.nope - 1, 'click', 0.9, 'comedy'), cue(W.nope + 8, 'heart', 0.7, 'impacts', 30), cue(W.noair + 12, 'heart', 0.6, 'impacts', 30),
  cue(W.and + 4, 'whale', 0.3, 'bed'), ...[0, 1, 2, 3].map((i) => cue(W.four + i * 6, 'pop', 0.5, 'comedy')),
  cue(W.muscle + 2, 'squelch', 0.7, 'impacts'), cue(W.squeeze, 'squelch', 1, 'impacts'), cue(W.squeeze, 'thud', 0.7, 'impacts'), cue(W.you2 - 2, 'squelch', 0.8, 'impacts'), cue(W.you2 + 14, 'boing', 0.6, 'comedy'),
  cue(W.sailor + 6, 'gull', 0.5, 'bed'), cue(W.y1891, 'pop', 0.6, 'comedy'), cue(W.madeup, 'thud', 1, 'impacts'), cue(W.madeup, 'snap', 0.6, 'impacts'), cue(W.his + 10, 'gull', 0.45, 'bed'),
  cue(W.y2021 + 5, 'bubbles', 0.5, 'comedy'), cue(W.humpback, 'whale', 0.4, 'bed'), cue(W.scooped + 17, 'gulp', 0.9, 'impacts'),
  cue(W.thirty, 'pop', 0.5, 'comedy'), cue(W.thirty + 20, 'bubbles', 0.45, 'comedy'), cue(W.spat, 'splash', 1, 'impacts'), cue(W.spat + 2, 'boing', 0.5, 'comedy'),
  cue(W.want - 4, 'swoosh', 0.5, 'whooshes'), cue(W.want + 20, 'bubbles', 0.4, 'comedy'),
];
// beds per world, each crossfaded over 6 frames at the cut
const BEDS: {file: string; from: number; to: number; vol: number}[] = [
  {file: 'bed_water', from: 0, to: W.so, vol: 0.5}, {file: 'bed_gut', from: W.so, to: W.sailor, vol: 0.45},
  {file: 'bed_deck', from: W.sailor, to: W.y2021, vol: 0.55}, {file: 'bed_water', from: W.y2021, to: W.whales, vol: 0.5},
  {file: 'bed_water', from: W.whales, to: N, vol: 0.5},
];
const HAS_BED = true;

// ---------------------------------------------------------------- worlds
const SNOW = Array.from({length: 70}, (_, i) => [(random(`sx${i}`) - 0.5) * 22, -random(`sy${i}`) * 18, (random(`sz${i}`) - 0.5) * 22] as V);
const RAYS = Array.from({length: 7}, (_, i) => [(random(`rx${i}`) - 0.5) * 20, (random(`rz${i}`) - 0.6) * 16, 0.8 + random(`rw${i}`) * 1.6] as V);
const quad = (v: View, pts: V[]) => {
  const q = pts.map((p) => v.proj(p));
  if (q.some((p) => p.z < 0.4)) return null;
  return 'M' + q.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L') + 'Z';
};
const WaterBg: React.FC<{v: View; f: number; c: typeof WATER; id: string}> = ({v, f, c, id}) => {
  const hz = horizon(v);
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-w`} gradientUnits="userSpaceOnUse" x1="0" y1={hz.hy} x2="0" y2={hz.hy + 2200}>
          <stop offset="0" stopColor={c.top} />
          <stop offset="1" stopColor={c.deep} />
        </linearGradient>
      </defs>
      <rect x={-400} y={-400} width={1880} height={2720} fill={c.surf} />
      {/* ripples on the underside of the surface */}
      {Array.from({length: 26}, (_, i) => {
        const x0 = ((i % 6) - 2.5) * 4 + Math.sin(i * 7.1) * 1.5;
        const z0 = (Math.floor(i / 6) - 2) * 4 + Math.cos(i * 3.3);
        const d = quad(v, [[x0, 0, z0], [x0 + 1.6, 0, z0 + 0.3 * Math.sin(f * 0.05 + i)], [x0 + 1.5, 0, z0 + 0.25], [x0 - 0.1, 0, z0 + 0.2]]);
        return d ? <path key={i} d={d} fill={c.top} opacity={0.35} /> : null;
      })}
      <path d={hz.d} fill={`url(#${id}-w)`} />
      {RAYS.map(([x, z, w], i) => {
        const sw = Math.sin(f * 0.02 + i) * 0.6;
        const d = quad(v, [[x + sw, 0, z], [x + w + sw, 0, z], [x + w - 5, -26, z + 2], [x - 5, -26, z + 2]]);
        return d ? <path key={`r${i}`} d={d} fill={c.ray} opacity={0.13} /> : null;
      })}
      {SNOW.map((p, i) => {
        const q = v.proj(add(add(p, [Math.sin(f * 0.03 + i) * 0.3, (f * 0.004) % 1, 0]), [v.pos[0], v.pos[1] * 0.5, v.pos[2] - 6]));
        if (q.z < 0.5) return null;
        return <circle key={`s${i}`} cx={q.x} cy={q.y} r={Math.min(6, (0.035 * v.f) / q.z)} fill="#eafcff" opacity={0.5} />;
      })}
    </g>
  );
};

// stomach: ribbed arches of muscle down the tunnel, wet blobs, walls that close in
const drawGut = (sc: Scene, f: number, k: number) => {
  for (let i = 0; i < 7; i++) {
    const z = 2.5 - i * 3.2;
    const r = (3.6 - 1.4 * k) * (1 - i * 0.03);
    const pts: V[] = Array.from({length: 13}, (_, a) => {
      const t = Math.PI * (a / 12);
      return [Math.cos(t) * r, Math.sin(t) * r * 1.05, z];
    });
    sc.group(`gut-arch${i}`, [{line: pts, w: 0.22, taper: true, c: i % 2 ? '#8c2a40' : '#ff9aa6'}], {z: sc.v.cam([0, 2, z])[2] + 4});
  }
  for (const sg of [-1, 1]) {
    const x = sg * (3.3 - 2.2 * k);
    sc.group(`gut-wall${sg}`, [
      {balls: [{p: [x, 0.3, 1.5], r: 1.3}, {p: [x, 2.2, 1.2], r: 1.2}, {p: [x, 0.5, -3], r: 1.4}, {p: [x, 2.6, -3.2], r: 1.2}], fill: sg < 0 ? '#c7475a' : '#b23d52'},
      {line: [[x - sg * 0.9, 2.8, 1.4], [x - sg * 1.1, 1.6, 0.5], [x - sg * 0.95, 0.6, -0.5]], w: 0.09, taper: true, c: '#ff9aa6'},
    ], {merged: true});
  }
  for (let i = 0; i < 9; i++) {
    const p: V = [(random(`gb${i}`) - 0.5) * 5, 0.02, -random(`gz${i}`) * 9];
    sc.group(`gut-blob${i}`, [{balls: [{p, r: 0.18 + random(`gr${i}`) * 0.2}], fill: '#e0707f', wMul: 0.6}]);
  }
  void f;
};

const drawCamp = (sc: Scene, f: number, j: J, k: number) => {
  if (f < W.camp) return;
  const pop = [0.2, 1.3, 0.92, 1.04][Math.min(f - W.camp, 3)];
  const flat = 1 - 0.8 * k;
  const T: V = [-1.35, 0, -1.1];
  const S = (x: number, y: number, z: number): V => add(T, [x * pop, y * pop * flat, z * pop]);
  sc.group('camp-tent', [
    {balls: [{p: S(-0.65, 0.05, 0.5), r: 0.06}, {p: S(0.65, 0.05, 0.5), r: 0.06}, {p: S(-0.65, 0.05, -0.5), r: 0.06}, {p: S(0.65, 0.05, -0.5), r: 0.06}, {p: S(0, 1.0, 0.55), r: 0.06}, {p: S(0, 1.0, -0.55), r: 0.06}], fill: '#3fae6a'},
    {line: [S(0, 0.95, 0.56), S(-0.28, 0.06, 0.6)], w: 0.03},
    {line: [S(0, 0.95, 0.56), S(0.28, 0.06, 0.6)], w: 0.03},
  ]);
  if (f >= W.out) {
    const L: V = [-0.4, 0, -2.6];
    sc.group('camp-lantern', [{balls: [{p: L, r: 0.1}, {p: add(L, [0, 0.06, 0]), r: 0.1}], fill: '#2d2a33'}, {balls: [{p: add(L, [0, 0.26, 0]), r: 0.12 * flat}], fill: f < W.nope ? '#ffe27a' : '#5a4a3a'}]);
  }
  if (f >= W.there && f < W.nope + 40) {
    const m = add(j.haR, mul(j.fwd, 0.05));
    sc.group('you-mug', [{balls: [{p: add(m, [0, 0.03, 0]), r: 0.07}, {p: add(m, [0, 0.13, 0]), r: 0.07}], fill: '#f2f0ea'}, {line: [add(m, add(mul(j.side, 0.07), [0, 0.13, 0])), add(m, add(mul(j.side, 0.12), [0, 0.08, 0])), add(m, add(mul(j.side, 0.07), [0, 0.03, 0]))], w: 0.025}], {zBias: -0.08});
  }
};

const drawDeck = (sc: Scene) => {
  sc.group('ship-mast', [{balls: [{p: [0.8, 0, -2.7], r: 0.16}, {p: [0.8, 8, -2.7], r: 0.1}], fill: '#7a5232'}]);
  sc.group('ship-yard', [{balls: [{p: [-1.4, 6.1, -2.65], r: 0.07}, {p: [3.0, 6.1, -2.65], r: 0.07}], fill: '#7a5232'}]);
  sc.group('ship-sail', [{balls: [{p: [-1.3, 2.2, -2.6], r: 0.05}, {p: [2.9, 2.2, -2.6], r: 0.05}, {p: [-1.2, 6.0, -2.6], r: 0.05}, {p: [2.8, 6.0, -2.6], r: 0.05}, {p: [0.8, 4.1, -2.2], r: 0.05}], fill: '#f1e6cc'}], {zBias: 0.3});
  for (let i = -6; i <= 8; i++) sc.group(`ship-post${i}`, [{balls: [{p: [i * 0.9, 0, -4], r: 0.06}, {p: [i * 0.9, 1.0, -4], r: 0.06}], fill: '#7a5232'}]);
  sc.group('ship-rail', [{balls: [{p: [-5.6, 1.05, -4], r: 0.08}, {p: [7.4, 1.05, -4], r: 0.08}], fill: '#8c6440'}]);
  const crate = (key: string, c: V, s: number) => {
    const b = [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [0, 1].map((y) => ({p: add(c, [x * s, y * 2 * s, z * s]) as V, r: 0.03}))));
    sc.group(key, [{balls: b, fill: '#b98a52'}, {line: [add(c, [-s, 0.05, s + 0.01]), add(c, [s, 2 * s - 0.05, s + 0.01])], w: 0.035, c: '#7a5232'}]);
  };
  crate('ship-crate1', [-1.8, 0, -1.6], 0.45);
  crate('ship-crate2', [-1.7, 0.9, -1.6], 0.35);
  crate('ship-crate3', [2.6, 0, -0.9], 0.5);
  crate('ship-crate4', [3.7, 0, -2.1], 0.42);
};

// ---------------------------------------------------------------- the video
export const V03SpermWhale: React.FC<Partial<Mix>> = (props) => {
  const mix: Mix = {...MIX.defaults, ...props};
  const f = useCurrentFrame();
  const {id} = shotAt(f);
  const world = worldOf(id);
  const cam = camAt(f);
  const v = makeView(cam);
  const fs = flashAt(f);
  const mode: FlashMode = fs.mode;
  const sc = new Scene(v, Math.floor(f / 3));
  const k = clench(f);
  let actor = 'you-';
  let you: J | null = null;

  if (world === 'water' || world === 'gut') {
    const visible = !(id === 'B' && f >= W.fit + 12) && id !== 'E';
    you = youJ(f);
    if (visible || id === 'E') {
      if (mode === 'xray') drawSkeleton(sc, you);
      drawHuman(sc, 'you', you, null, YOU_L, {
        smug: (f >= W.like && f < W.nope) || id === 'M',
        scared: (id === 'B' && f > W.throat) || id === 'E' || id === 'F' || (id === 'H' && k > 0.4),
        lookUp: id === 'A',
        thumbUp: f >= W.like && f < W.noair,
      }, f);
      if (id === 'F') {
        const {head: h, hf, hu, hs} = you;
        for (const sg of [-1, 1]) sc.group(`you-cheek${sg}`, [{balls: [{p: add(h, add(add(mul(hf, 0.12), mul(hu, -0.15)), mul(hs, 0.17 * sg))), r: 0.075}], fill: '#f6a98c', wMul: 0.6}], {z: v.cam(add(h, mul(hf, 0.2)))[2] + 0.01});
      }
    }
  }
  if (world === 'gut' && id !== 'E') {
    drawGut(sc, f, k);
    if (you) drawCamp(sc, f, you, k);
  }
  const sw = spermAt(f);
  if (sw) drawWhale(sc, 'whale', sw, f);
  if (id === 'G' && sw) {
    actor = 'whale-';
    const {P} = whaleFrame(sw);
    [-6.2, -7.5, -8.8, -10.1].forEach((x, i) => {
      const lit = f >= W.four + i * 6;
      sc.group(lit ? `x-ch${i}` : `whale-ch${i}`, [{balls: [{p: P(x, -0.6, 0), r: 0.62}, {p: P(x - 0.3, -0.2, 0), r: 0.5}], fill: '#f7f6ee', wMul: 0.6}], {z: v.cam(P(x, 0, 0))[2] - 3});
    });
    sc.group('x-dot', [{balls: [{p: P(-6.2, -0.4, 0.4), r: 0.16}], fill: '#ffd84a'}], {z: v.cam(P(-6.2, 0, 0))[2] - 4});
    if (f >= W.four) heroWord(sc, f, {text: '4 STOMACHS', from: W.four, to: W.muscle, at: P(-6.5, 3.2, 0), size: 1.3, fill: '#ffd84a'}, 'normal');
  }
  const hw = humpAt(f);
  if (hw) drawWhale(sc, 'hump', hw, f);
  const dj = diverJ(f);
  if (dj) drawHuman(sc, 'diver', dj, null, DIVER_L, {scared: id === 'L'}, f);
  if (id === 'L' && f < W.spat) {
    // stopwatch bubble
    const c: V = [-0.6, -5.9, 2.5];
    const a = ((f - W.thirty) / 30) * Math.PI * 2 * 0.25;
    sc.group('watch', [{balls: [{p: c, r: 0.55}], fill: '#eafcff'}, {line: [c, add(c, [Math.sin(a) * 0.42, Math.cos(a) * 0.42, 0.02])], w: 0.06}], {zBias: -0.2});
  }
  const sj = sailorJ(f);
  if (world === 'deck') {
    drawDeck(sc);
    if (sj) drawHuman(sc, 'you', sj, null, SAILOR_L, {smug: f < W.madeup, scared: f >= W.madeup && f < W.madeup + 8}, f);
  }
  HEROES.forEach((h) => heroWord(sc, f, h, mode));

  let groups = sc.groups;
  if (id === 'E') groups = groups.filter((g) => /eye|pupil|hero/.test(g.key));
  groups = recolor(groups, mode, actor);
  const c = you ? lerp3(you.pelvis, you.chest, 0.5) : ([0, 0, 0] as V);
  const dark = id === 'F' ? 0.32 : id === 'H' ? 0.12 : 0;
  const bg = (() => {
    if (mode === 'flash') return <rect x={-400} y={-400} width={1880} height={2720} fill="#fffdf4" />;
    if (id === 'E') return <rect x={-400} y={-400} width={1880} height={2720} fill="#07040a" />;
    if (world === 'void' || mode === 'xray') return <rect x={-400} y={-400} width={1880} height={2720} fill="#071022" />;
    if (world === 'water') return <WaterBg v={v} f={f} c={WATER} id="wb" />;
    if (world === 'cape') return <WaterBg v={v} f={f} c={CAPE} id="cb" />;
    const sky = world === 'gut' ? GUT : DECK;
    return (
      <Backdrop v={v} sky={sky} far={[]} mode={mode} id={world}>
        {world === 'deck' ? Array.from({length: 14}, (_, i) => <g key={i}>{groundStroke(v, [[-8, 0, 2 - i * 0.55], [9, 0, 2 - i * 0.55]], 0.025, '#6e4c30', `p${i}`)}</g>) : null}
        {world === 'gut' ? <Shadow v={v} c={c} r={0.42} /> : null}
        {world === 'deck' && sj ? <Shadow v={v} c={lerp3(sj.pelvis, sj.chest, 0.5)} r={0.42} /> : null}
      </Backdrop>
    );
  })();
  const lantern = world === 'gut' && f >= W.out && f < W.nope && mode === 'normal' ? v.proj([-0.4, 0.26, -2.6]) : null;
  return (
    <AbsoluteFill style={{background: '#07040a'}}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <defs>
          <radialGradient id="lglow">
            <stop offset="0" stopColor="#ffe9a0" stopOpacity={0.55} />
            <stop offset="1" stopColor="#ffe9a0" stopOpacity={0} />
          </radialGradient>
        </defs>
        <g transform={`translate(${cam.shake[0].toFixed(1)} ${cam.shake[1].toFixed(1)})`}>
          {bg}
          {lantern && lantern.z > 0.4 ? <circle cx={lantern.x} cy={lantern.y} r={(2.4 * v.f) / lantern.z} fill="url(#lglow)" /> : null}
          <Groups groups={groups} />
        </g>
        {dark > 0 && mode === 'normal' ? <rect width={1080} height={1920} fill="#12030a" opacity={dark} /> : null}
        {fs.tint > 0 ? <rect width={1080} height={1920} fill="#eef6ff" opacity={fs.tint} /> : null}
        <Caption f={f} words={WORDS} end={N} colors={CAP_COLORS} hide={HEROES.some((h) => f >= h.from && f < h.to) || (id === 'G' && f >= W.four)} />
      </svg>
      {HAS_VO ? <Audio src={staticFile(`${DIR}/vo.wav`)} volume={mix.voice} /> : null}
      {HAS_BED ? BEDS.map((b, i) => <Bed key={i} dir={DIR} file={b.file} from={b.from} dur={b.to - b.from + 6} startFrom={b.from} volume={(fr) => b.vol * fadeIn(fr, 6) * fadeOut(fr, b.to - b.from + 6, 6) * (b.from === 0 ? fadeIn(fr) : 1) * (b.to === N ? fadeOut(fr, N - b.from) : 1) * (b.file === 'bed_gut' && 0 ? 0 : 1) * mix.bed} />) : null}
      <Cues dir={DIR} cues={CUES} mix={mix} />
      {sim.landings.length ? null : null}
    </AbsoluteFill>
  );
};
// keep imports used by later phases
void [INK, cross, lerp, norm, sub];
