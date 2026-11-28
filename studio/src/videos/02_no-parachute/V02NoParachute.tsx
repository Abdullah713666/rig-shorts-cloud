// What happens if you fall out of a plane without a parachute? (video 02): drawing. Everything is ball hulls and brush
// strokes (lib/rig): the airliner, cloud puffs, the cloud deck, speed lines, the wind wall, pines, snow, the moon.
import React from 'react';
import {z} from 'zod';
import {AbsoluteFill, Audio, Sequence, random, staticFile, useCurrentFrame} from 'remotion';
import {Ball, J, V, View, add, clamp, dist, lerp, lerp3, makeView, mul, norm, rad, smooth, sub} from '../../lib/rig/core';
import {Groups, INK, Part, Scene, groundCircle} from '../../lib/rig/Draw';
import {Backdrop, Caption, Hero, HumanLook, Shadow, Sky, drawHuman, drawSkeleton, groundStroke, heroWord, loadTitan, mixHex, recolor} from '../../lib/rig/kit';
import {BRANCH_HITS, DOOR, LAND, N, PINE, VT, W, WORDS, actorPrefix, camAt, clumpAt, fallPos, flashAt, manSim, shotAt, speedAt, world, youJ} from './anim';

export const V02NoParachute_FRAMES = N;
// one volume slider per sound layer (Remotion Studio props panel): 0 mutes, 1 is the mix, 2 doubles
const level = () => z.number().min(0).max(2).step(0.05);
export const mixSchema = z.object({
  voice: level(), airBed: level(), gusts: level(), jet: level(), nightWind: level(),
  whooshes: level(), scream: level(), impacts: level(), comedy: level(), owl: level(),
});
export type Mix = z.infer<typeof mixSchema>;
export const MIX_DEFAULT: Mix = {voice: 1, airBed: 1, gusts: 1, jet: 1, nightWind: 1, whooshes: 1, scream: 1, impacts: 1, comedy: 1, owl: 1};
const GROUP: Record<string, keyof Mix> = {
  whoosh: 'whooshes', whoosh_big: 'whooshes', swoosh: 'whooshes', swoosh2: 'whooshes', whistle: 'whooshes', scream: 'scream',
  snap: 'impacts', snap_big: 'impacts', rustle: 'impacts', rustle2: 'impacts', snow_fall: 'impacts', snow_plop: 'impacts', crunch: 'impacts',
  pop: 'comedy', boing: 'comedy', tick: 'comedy', owl: 'owl',
};
loadTitan();
const DIR = 'videos/02_no-parachute';

// ---------------------------------------------------------------- palettes
const SKY_HIGH: Sky = {top: '#1f4fc9', mid: '#5b9bff', horizon: '#ffd7a8', groundFar: '#f6efe4', groundNear: '#dfe6f3'};
const SKY_LOW: Sky = {top: '#3f7fe6', mid: '#8fc0ff', horizon: '#e2eed6', groundFar: '#a9c47e', groundNear: '#6f9f4c'};
const SKY_NIGHT: Sky = {top: '#0d1435', mid: '#1f2d63', horizon: '#46589a', groundFar: '#27335f', groundNear: '#1a2348'};
const SKY_FOREST: Sky = {top: '#0f1739', mid: '#22316a', horizon: '#4f62a3', groundFar: '#9eaedb', groundNear: '#e6eeff'};
const YOU: HumanLook = {skin: '#f1b98e', skinDark: '#d9946a', shirt: '#f2a33a', pants: '#3b5bab', shoes: '#2b2b33', hair: '#4a2e1e', sleeves: 'long'};
const MAN: HumanLook = {
  skin: '#e8ae8a', skinDark: '#c88664', shirt: '#7a5232', pants: '#56637d', shoes: '#1f1b1a', hair: '#3a2a1e', sleeves: 'long', ears: false,
  hat: (sc, j, col) => {
    const {head: h, hf, hu, hs} = j;
    const hz = sc.v.cam(h)[2];
    const front = sc.facing(h, hf, -0.2);
    // leather flying helmet: a cap behind the skull that shows over the top, ear flaps on both sides
    sc.group('man-hat', [{balls: [{p: add(h, add(mul(hu, 0.09), mul(hf, -0.05))), r: 0.272}], fill: col('#6b4428')}], {z: front ? hz + 0.05 : hz - 0.05});
    for (const sg of [-1, 1]) {
      const e = add(h, add(mul(hs, 0.235 * sg), mul(hu, -0.06)));
      sc.group(`man-flap${sg}`, [{balls: [{p: e, r: 0.085}, {p: add(e, mul(hu, -0.07)), r: 0.07}], fill: col('#5a3820')}], {z: sc.facing(e, mul(hs, sg), -0.05) ? sc.v.cam(e)[2] - 0.02 : hz + 0.13});
    }
    // goggles pushed up on the forehead (only when the face is toward the camera)
    if (front && gogglesOn) {
      const parts: Part[] = [];
      for (const sg of [-1, 1]) parts.push({balls: [{p: add(h, add(add(mul(hu, 0.3), mul(hf, 0.07)), mul(hs, 0.095 * sg))), r: 0.06}], fill: '#a7d8e8', wMul: 0.7});
      const g = add(h, add(mul(hu, 0.3), mul(hf, 0.07)));
      sc.group('man-goggles', parts, {z: sc.v.cam(g)[2] - 0.08, merged: true});
    }
  },
};

// ---------------------------------------------------------------- seeded props
const R = (k: string) => random(k);
let gogglesOn = true; // hidden once the snow clump sits on his head
const COLUMN: V = [-4.2, 0, 0.9];
const PUFFS = Array.from({length: 170}, (_, i) => {
  const a = R(`pa${i}`) * Math.PI * 2;
  const d = 7 + Math.pow(R(`pd${i}`), 0.8) * 70;
  return {c: [COLUMN[0] + Math.cos(a) * d, 120 + R(`py${i}`) * 1330, COLUMN[2] + Math.sin(a) * d] as V, s: 2.2 + R(`ps${i}`) * 5, seed: i};
});
const DECK = Array.from({length: 80}, (_, i) => ({c: [(R(`dx${i}`) - 0.5) * 3000, R(`dy${i}`) * 10, (R(`dz${i}`) - 0.5) * 3000] as V, s: 25 + R(`ds${i}`) * 55, seed: 500 + i}));
const FIELDS = Array.from({length: 46}, (_, i) => ({c: [(R(`fx${i}`) - 0.5) * 700, 0, (R(`fz${i}`) - 0.5) * 700] as V, r: 14 + R(`fr${i}`) * 34, col: ['#7fb25a', '#a8c96a', '#5f9447', '#c9b46a', '#8fbf62'][i % 5]}));
const PINES: [number, number, number][] = [[PINE[0], PINE[2], 15], [-3.6, -4.5, 9], [7.5, -6.5, 12.5], [-8, -12, 13], [12, -15, 14], [-15, -22, 15], [2, -24, 16], [18, -30, 14], [-22, -38, 15], [9, -44, 16], [-6, -52, 14], [26, -55, 15], [-30, -60, 16], [16, -70, 15]];
const STARS = Array.from({length: 80}, (_, i) => {
  const az = R(`sa${i}`) * Math.PI * 2;
  const el = 0.15 + R(`se${i}`) * 1.35;
  return {d: [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)] as V, r: 0.0011 + R(`sr${i}`) * 0.0016};
});
const TWIGS = BRANCH_HITS.flatMap((hf, h) => Array.from({length: 6}, (_, i) => ({f0: hf, v: [(R(`tw${h}${i}`) - 0.5) * 5, 1 + R(`tv${h}${i}`) * 3, (R(`tz${h}${i}`) - 0.5) * 4] as V, spin: R(`ts${h}${i}`) * 6})));
const MOUNDS = Array.from({length: 14}, (_, i) => [(R(`mx${i}`) - 0.5) * 18, 0, -3 - R(`mz${i}`) * 30] as V).filter((m) => Math.hypot(m[0] - 2.1, m[2] + 0.6) > 5);

// ---------------------------------------------------------------- drawing helpers
const puff = (sc: Scene, key: string, c: V, s: number, seed: number, light: string, shade: string, ink: string | null, z?: number) => {
  const balls: Ball[] = [{p: c, r: s}, {p: add(c, [0, 0.45 * s, 0]), r: 0.62 * s}];
  for (let k = 0; k < 5; k++) {
    const a = k * 1.256 + R(`pf${seed}`) * 6;
    balls.push({p: add(c, [Math.cos(a) * 0.85 * s, -0.12 * s, Math.sin(a) * 0.6 * s]), r: (0.55 + 0.2 * R(`pr${seed}${k}`)) * s});
  }
  const parts: Part[] = [
    {balls: balls.filter((_, k) => k !== 1).map((b) => ({p: add(b.p, [0, -0.1 * s, 0]), r: b.r})), fill: shade, ink, wMul: 0.55},
    ...balls.map((b) => ({balls: [{p: add(b.p, [-0.06 * s, 0.08 * s, 0]), r: b.r * 0.86}], fill: light, ink, wMul: 0.55} as Part)),
  ];
  sc.group(key, parts, {merged: true, z});
};
const drawPuffs = (sc: Scene, v: View, hz: string) => {
  for (const p of PUFFS) {
    const q = v.cam(p.c);
    if (q[2] < 2.5 || q[2] > 420 || dist(v.pos, p.c) < p.s * 1.6) continue;
    const s = v.px(q);
    const rp = (v.f * p.s * 1.8) / q[2];
    if (s[0] < -rp || s[0] > 1080 + rp || s[1] < -rp || s[1] > 1920 + rp) continue;
    const haze = clamp((q[2] - 40) / 300) * 0.7;
    puff(sc, `puff${p.seed}`, p.c, p.s, p.seed, mixHex('#fbf8f2', hz, haze), mixHex('#cfd9ee', hz, haze), q[2] > 160 ? null : '#6f80aa');
  }
  for (const p of DECK) {
    const q = v.cam(p.c);
    if (q[2] < 10) continue;
    const s = v.px(q);
    const rp = (v.f * p.s * 1.8) / q[2];
    if (s[0] < -rp || s[0] > 1080 + rp || s[1] < -rp || s[1] > 1920 + rp) continue;
    puff(sc, `deck${p.seed}`, p.c, p.s, p.seed, '#fbf8f2', '#d3dcee', null, 800 + Math.min(1990, q[2]) * 0.05);
  }
};
// air streaks fixed in the world along the fall column: they rise past the faller, longer with speed
const speedLines = (sc: Scene, P: V, sp: number, key: string, color = '#f2f7ff', n = 16) => {
  if (sp < 0.2) return;
  const L = 2.6 * (sp / VT);
  for (let i = 0; i < n; i++) {
    const a = R(`sla${i}`) * Math.PI * 2;
    const d = 0.75 + R(`sld${i}`) * 2.4;
    const y = P[1] + (((R(`sly${i}`) * 14 - P[1]) % 14) + 14) % 14 - 7;
    const b: V = [P[0] + Math.cos(a) * d, y, P[2] + Math.sin(a) * d];
    sc.group(`${key}${i}`, [{line: [b, add(b, [0, -L * 0.5, 0]), add(b, [0, -L, 0])], w: 0.035, c: color, taper: true}]);
  }
};
const drawPlane = (sc: Scene) => {
  const O = DOOR;
  const ax = (x: number, phi: number, r = 2): V => add(O, [x, 1.0 + r * Math.sin(rad(phi)), -1.85 + r * Math.cos(rad(phi))]);
  const body: Ball[] = [];
  for (let x = -15; x <= 13; x += 1.4) body.push({p: add(O, [x, 1.0, -1.85]), r: 2});
  for (let k = 1; k <= 5; k++) body.push({p: add(O, [13 + k * 0.75, 1.0 - k * 0.12, -1.85]), r: 2 - k * 0.3});
  for (let k = 1; k <= 6; k++) body.push({p: add(O, [-15 - k * 1.1, 1.0 + k * 0.2, -1.85]), r: 2 - k * 0.24});
  const parts: Part[] = [];
  for (let i = 0; i + 1 < body.length; i++) if (Math.abs(body[i].p[0] - body[i + 1].p[0]) < 1.6) parts.push({balls: [body[i], body[i + 1]], fill: '#e9edf3'});
  sc.group('plane-body', parts, {merged: true, zBias: 2});
  // tail fin and the wing with an engine
  sc.group('plane-fin', [{balls: [{p: add(O, [-17, 3.2, -1.85]), r: 0.3}, {p: add(O, [-21.5, 3.4, -1.85]), r: 0.3}, {p: add(O, [-23, 7.5, -1.85]), r: 0.25}, {p: add(O, [-21, 7.5, -1.85]), r: 0.25}], fill: '#ff6a3d'}], {zBias: 3});
  sc.group('plane-wing', [{balls: [{p: add(O, [-2.5, -0.85, -0.6]), r: 0.28}, {p: add(O, [-8, -0.85, -0.6]), r: 0.28}, {p: add(O, [-16, -0.1, 13]), r: 0.2}, {p: add(O, [-13, -0.1, 13]), r: 0.2}], fill: '#d7dce6'}], {zBias: 1});
  sc.group('plane-engine', [{balls: [{p: add(O, [-5.2, -1.85, 3.6]), r: 0.85}, {p: add(O, [-8.2, -1.85, 3.6]), r: 0.7}], fill: '#c5ccd8'}, {balls: [{p: add(O, [-4.6, -1.85, 3.6]), r: 0.62}], fill: '#3a4258', wMul: 0.6}], {merged: true});
  // windows, the stripe, the open door
  for (let x = -14.5; x <= 12.5; x += 0.95) {
    if (Math.abs(x) < 1.2) continue;
    const p = ax(x, 16, 2.01);
    if (!sc.facing(p, [0, Math.sin(rad(16)), Math.cos(rad(16))], 0.05)) continue;
    sc.group(`plane-win${x.toFixed(2)}`, [{balls: [{p, r: 0.12}, {p: add(p, [0, 0.07, 0]), r: 0.12}], fill: '#31405e', wMul: 0.4}], {zBias: 1.2});
  }
  const stripe: V[] = [];
  for (let x = -15; x <= 13; x += 1) stripe.push(ax(x, -22, 2.02));
  sc.group('plane-stripe', [{line: stripe.filter((p) => Math.abs(p[0] - O[0]) > 0.75), w: 0.16, c: '#ff6a3d'}], {zBias: 1.4});
  sc.group('plane-door', [{balls: [ax(-0.6, -27), ax(0.6, -27), ax(-0.6, 31), ax(0.6, 31)].map((p) => ({p, r: 0.16})), fill: '#232a3b', wMul: 0.8}], {zBias: 1.0});
};

const pine = (sc: Scene, v: View, i: number, x: number, z: number, h: number) => {
  const base: V = [x, 0, z];
  const dz = v.cam(base)[2];
  if (dz < 0.5) return;
  const haze = clamp((dz - 8) / 60) * 0.65;
  const g = mixHex('#2e6a52', '#4f62a3', haze);
  const sn = mixHex('#eef4ff', '#8e9fd0', haze);
  const ink = haze > 0.5 ? null : INK;
  const tiers = Math.round(h / 2.1);
  const Rb = h * 0.2;
  sc.group(`pine${i}-trunk`, [{line: [base, add(base, [0, h * 0.95, 0])], w: 0.28, c: mixHex('#4a3424', '#4f62a3', haze)}], {zBias: 0.4});
  for (let k = 0; k < tiers; k++) {
    const y = 1.1 + (k * (h - 1.6)) / tiers;
    const r = Rb * (1 - k / tiers) + 0.35;
    const c: V = [x, y, z];
    const ring: Ball[] = Array.from({length: 13}, (_, q) => {
      const a = q * 0.483 + k;
      const rr = r * (0.82 + 0.3 * R(`pt${i}${k}${q}`));
      return {p: add(c, [Math.cos(a) * rr, -0.42 - 0.18 * R(`pd${i}${k}${q}`), Math.sin(a) * rr]), r: 0.3 + 0.12 * R(`pb${i}${k}${q}`)};
    });
    const parts: Part[] = [{balls: [...ring, {p: add(c, [0, 0.8, 0]), r: 0.32}], fill: mixHex(g, mixHex('#4f9a74', '#4f62a3', haze), (k % 2 ? 0.35 : 0) + 0.3 * (k / tiers)), ink, wMul: 1}];
    if (v.cam(add(c, [0, 2, 0]))[1] < v.cam(c)[1] + 1.5 && sc.facing(c, [0, 1, 0], 0.08)) {
      const cap: Ball[] = Array.from({length: 7}, (_, q) => ({p: add(c, [Math.cos(q * 0.9 + k) * r * 0.55, 0.1, Math.sin(q * 0.9 + k) * r * 0.55]), r: 0.24}));
      parts.push({balls: [...cap, {p: add(c, [0, 0.66, 0]), r: 0.2}], fill: sn, ink, wMul: 0.5});
    }
    sc.group(`pine${i}-t${k}`, parts, {merged: true});
  }
};

// the hollow he left in the snow (flat on the ground, drawn under everything standing)
const Crater: React.FC<{v: View; c: V}> = ({v, c}) => {
  const out = groundCircle(v, c, 0.95, 20, 0.7, 0.1, 'crater-o');
  const inn = groundCircle(v, add(c, [0.04, 0, 0.05]), 0.72, 18, 0.66, 0.12, 'crater-i');
  return (
    <g>
      {out ? <path d={out} fill="#f6f9ff" stroke="#7d8cba" strokeWidth={3} /> : null}
      {inn ? <path d={inn} fill="#b9c7ea" /> : null}
    </g>
  );
};

// ---------------------------------------------------------------- sound cues: [frame of the event, file, seconds to its peak, volume]
// every file is levelled first (one-shots peak -3 dBFS, beds -20 LUFS); [frame, file, seconds to peak, volume, max frames]
const SFX: [number, string, number, number, number?][] = [
  [W.plane, 'whoosh', 0.06, 0.5], // the slip out of the door
  [78, 'scream', 0.08, 0.5], // tumbling away, in the gap after "parachute?"
  [65, 'swoosh', 0.15, 0.3], [118, 'swoosh2', 0.09, 0.28], [236, 'swoosh', 0.15, 0.28], [362, 'swoosh2', 0.09, 0.28],
  [435, 'whoosh', 0.06, 0.3], [520, 'swoosh', 0.15, 0.32], [635, 'whoosh_big', 0.35, 0.5], [712, 'swoosh', 0.15, 0.5], [905, 'swoosh2', 0.09, 0.22],
  [W.nope - 1, 'whoosh_big', 0.35, 0.7], // the wind wall, peaking just before "Nope"
  [W.back + 3, 'boing', 0.03, 0.32], // the air pushes back like a mattress
  [W.mph, 'pop', 0.04, 0.4], [W.two, 'pop', 0.04, 0.35], [W.ft, 'pop', 0.04, 0.38], // hero words slam in
  [W.two - 10, 'whoosh', 0.06, 0.4], // rolling over to lounge
  [W.think - 1, 'tick', 0.82, 0.4], // the watch (first tick on THINK)
  [775, 'owl', 0.12, 0.22],
  [BRANCH_HITS[0], 'snap_big', 0.04, 0.75], [BRANCH_HITS[0], 'rustle', 0.06, 0.5, 30],
  [BRANCH_HITS[1], 'snap', 0.16, 0.7], [BRANCH_HITS[1], 'rustle2', 0.3, 0.45, 30],
  [BRANCH_HITS[2], 'snap', 0.16, 0.65], [BRANCH_HITS[2], 'rustle', 0.06, 0.35, 20],
  [826, 'snow_fall', 0.02, 0.85], // the measured landing (manSim.landings)
  [850, 'crunch', 0.06, 0.5], [863, 'crunch', 0.06, 0.45], [873, 'crunch', 0.06, 0.32],
  [W.leg + 2, 'pop', 0.04, 0.22], // the thumbs-up
  [W.upset - 13, 'whistle', 0.04, 0.3, 13], // the clump falling
  [W.upset, 'snow_plop', 0.02, 0.85],
];
// beds: the constant rush of air while falling (rising with speed, a little lower for "right?"), gusts on top,
// the jet at the door, the cold night wind
const fadeOut = (f: number, end: number, d = 8) => Math.min(1, Math.max(0, (end - f) / d));
const airSky = (f: number) => (f < W.plane ? 0.12 : f < W.nope ? 0.15 + 0.4 * Math.min(1, (f - W.plane) / (W.nope - W.plane)) : 0.42) * (f >= W.right && f < W.nope ? 0.7 : 1) * fadeOut(f, 634);
const gusts = (f: number) => 0.12 * Math.min(1, Math.max(0, (f - W.plane) / 20)) * fadeOut(f, 634);
const jetBed = (f: number) => 0.45 * fadeOut(f, 64, 6);
const airNight = (f: number) => 0.3 * Math.min(1, f / 6) * fadeOut(f, W.pine - 635, 4);
const nightWind = (f: number) => 0.38 * Math.min(1, f / 10);

export const V02NoParachute: React.FC<Partial<Mix>> = (props) => {
  const mix: Mix = {...MIX_DEFAULT, ...props};
  const f = useCurrentFrame();
  const id = shotAt(f).id;
  const wd = world(f);
  const cam = camAt(f);
  const v = makeView(cam);
  const fs = flashAt(f);
  const sc = new Scene(v, Math.floor(f / 3));
  const j = youJ(f);
  const fast = (f >= W.plane && f < W.right) || (f >= BRANCH_HITS[0] && f < 845);
  const jp: J | null = fast ? youJ(f - 0.5) : null;
  const sky = wd === 'sky' ? SKY_HIGH : wd === 'low' ? SKY_LOW : wd === 'night' ? SKY_NIGHT : SKY_FOREST;
  const heroes: Hero[] = [];

  // ---- the actor
  if (fs.mode === 'xray') drawSkeleton(sc, j);
  if (f < 635) {
    const face = f < W.out ? {smug: true} : f < W.nope + 8 ? {scared: true} : id === 'I' ? {smug: true} : {};
    drawHuman(sc, 'you', j, jp, YOU, face, f);
    if (id === 'I') {
      const w = lerp3(j.elL, j.haL, 0.8);
      sc.group('you-watch', [{balls: [{p: w, r: 0.062}], fill: '#2b2b33', wMul: 0.6}, {balls: [{p: add(w, mul(j.hf, 0.0)), r: 0.036}], fill: '#fffdf4', ink: null}], {zBias: -0.06, merged: true});
    }
  } else {
    const face = f < W.snow + 20 ? {scared: true} : f >= W.upset && f < W.upset + 3 ? {scared: true} : {daze: true, thumbUp: f >= W.leg - 2};
    gogglesOn = f < W.upset;
    drawHuman(sc, 'man', j, jp, MAN, face, f);
    sc.group('man-collar', [-1, 0, 1].map((k) => ({balls: [{p: add(add(j.chest, mul(j.u, 0.05)), add(mul(j.side, 0.12 * k), mul(j.fwd, 0.05 * (1 - Math.abs(k))))), r: 0.1}], fill: '#efe6d2', wMul: 0.7} as Part)), {merged: true, zBias: -0.03});
  }

  // ---- the world
  if (wd === 'sky') {
    if (id === 'A') drawPlane(sc);
    drawPuffs(sc, v, sky.horizon);
    if (id === 'A') {
      // the wind past the open door
      for (let i = 0; i < 9; i++) {
        const x = 12 - ((R(`wx${i}`) * 30 + f * 2.4) % 30);
        const b = add(DOOR, [x, R(`wq${i}`) < 0.5 ? -0.7 + R(`wy${i}`) * 0.5 : 2.5 + R(`wy${i}`) * 1.0, 0.6 + R(`wz${i}`) * 2.2]);
        sc.group(`wind${i}`, [{line: [b, add(b, [-1.4, 0, 0]), add(b, [-2.8, 0.02, 0])], w: 0.03, c: '#f2f7ff', taper: true}]);
      }
    } else speedLines(sc, fallPos(f), speedAt(f), 'sl');
    if (f >= W.nope - 3 && f < W.nope + 9) {
      // the wind wall: rings rushing up through him
      const P = fallPos(f);
      for (let r = 0; r < 3; r++) {
        const y = P[1] - 3.6 + (f - W.nope + 3) * 0.75 - r * 0.5;
        for (let a = 0; a < 3; a++) {
          const pts: V[] = [];
          for (let q = 0; q <= 6; q++) {
            const t = a * 2.09 + q * 0.26 + r;
            pts.push([P[0] + Math.cos(t) * (1.3 + r * 0.6), y + 0.1 * Math.sin(q), P[2] + Math.sin(t) * (1.3 + r * 0.6)]);
          }
          sc.group(`wall${r}${a}`, [{line: pts, w: 0.09, c: '#ffffff', taper: true}]);
        }
      }
    }
    if (f >= W.mph && f < W.mph + 52) {
      const P = fallPos(f);
      heroes.push({text: '120', from: W.mph, to: W.mph + 52, at: add(P, [0.15, -1.4, -1.5]), size: 1.4, fill: '#ffd84a'});
      heroes.push({text: 'MPH', from: W.mph + 3, to: W.mph + 52, at: add(P, [0.15, -2.25, -1.5]), size: 0.55, fill: '#fffdf4'});
    }
    if (id === 'I' && f >= W.two && f < W.two + 40) {
      const P = fallPos(f);
      heroes.push({text: '2½', from: W.two, to: W.two + 40, at: add(P, [-3, 1.5, 0.3]), size: 1.6, fill: '#ffd84a'});
      heroes.push({text: 'MINUTES', from: W.two + 4, to: W.two + 40, at: add(P, [-3, 0.5, 0.3]), size: 0.62, fill: '#fffdf4'});
    }
  } else if (wd === 'low') {
    speedLines(sc, j.pelvis, VT, 'sl');
  } else {
    // night: stars and the moon stay at infinity
    const moonDir = wd === 'night' ? norm([-0.42, 0.82, -0.33]) : norm([-0.25, 0.7, -0.67]);
    STARS.forEach((s, i) => sc.group(`star${i}`, [{balls: [{p: add(v.pos, mul(s.d, 2000)), r: s.r * 2000}], fill: '#fff8de', ink: null}]));
    sc.group('moon-glow', [{balls: [{p: add(v.pos, mul(moonDir, 1900)), r: 150}], fill: '#33457f', ink: null}]);
    sc.group('moon', [{balls: [{p: add(v.pos, mul(moonDir, 1800)), r: 70}], fill: '#fff1cf', ink: null}]);
    if (wd === 'night') speedLines(sc, j.pelvis, VT, 'sl', '#b9c8f2');
    if (wd === 'forest') {
      PINES.forEach(([x, z, h], i) => pine(sc, v, i, x, z, h));
      MOUNDS.forEach((m, i) => sc.group(`mound${i}`, [{balls: [{p: add(m, [0, -0.35, 0]), r: 0.7}, {p: add(m, [0.6, -0.4, 0.1]), r: 0.55}], fill: '#e9f0ff', ink: '#7d8cba', wMul: 0.6}], {merged: true}));
      if (id === 'K') {
        speedLines(sc, j.pelvis, 0.37 / 0.37 * 1.2, 'sl', '#b9c8f2', 10);
        if (f >= W.ft && f < W.ft + 40) {
          heroes.push({text: '18,000', from: W.ft, to: W.ft + 40, at: [-0.4, 33.3, 0.6], size: 1.25, fill: '#ffd84a'});
          heroes.push({text: 'FEET', from: W.ft + 3, to: W.ft + 40, at: [-0.4, 32.3, 0.6], size: 0.6, fill: '#fffdf4'});
        }
      }
      // twigs snapping off at each branch
      for (const t of TWIGS) {
        const k = (f - t.f0) / 30;
        if (k < 0 || k > 0.6) continue;
        const o = manSim.hitHead[BRANCH_HITS.indexOf(t.f0)] ?? j.head;
        const p = add(o, add(mul(t.v, k), [0, -8 * k * k, 0]));
        const d = norm([Math.cos(t.spin + k * 20), Math.sin(t.spin + k * 20), 0.3]);
        sc.group(`twig${t.f0}${t.spin.toFixed(3)}`, [{line: [p, add(p, mul(d, 0.22))], w: 0.035, c: '#3c5a2e'}]);
      }
      // the snow: the crater, the body half-buried, the poof, the clump
      const L0 = manSim.landings[0];
      if (L0 && f >= L0.f) {
        const c = L0.pos;
        const k = f - L0.f;
        if (k < 14) {
          // snow spray: many small flakes thrown up and out, falling back, shrinking
          for (let q = 0; q < 22; q++) {
            const a = R(`sa${q}`) * Math.PI * 2;
            const sp = 1.2 + R(`ss${q}`) * 2.2;
            const t = k / 30;
            const p: V = [c[0] + Math.cos(a) * sp * t * 1.6, Math.max(0, (2.5 + R(`su${q}`) * 3) * t - 8 * t * t) + 0.05, c[2] + Math.sin(a) * sp * t];
            sc.group(`poof${q}`, [{balls: [{p, r: (0.05 + 0.07 * R(`sr${q}`)) * (1 - k / 16)}], fill: '#f6f9ff', ink: '#8e9cc6', wMul: 0.4}]);
          }
          for (let q = 0; q < 5; q++) {
            const a = q * 1.26 + 0.4;
            const r = 0.3 + 0.9 * smooth(k / 14);
            sc.group(`cloud${q}`, [{balls: [{p: [c[0] + Math.cos(a) * r, 0.18 + 0.25 * smooth(k / 14), c[2] + Math.sin(a) * r * 0.6], r: 0.26 * (1 - k / 15)}], fill: '#eef4ff', ink: null}], {zBias: -0.2});
          }
        }
      }
      const cl = clumpAt(f);
      if (cl) sc.group('clump', [{balls: [{p: cl, r: 0.16}, {p: add(cl, [0.13, -0.03, 0.02]), r: 0.12}, {p: add(cl, [-0.12, -0.02, 0.04]), r: 0.12}, {p: add(cl, [0, 0.09, 0]), r: 0.1}], fill: '#f4f8ff', ink: INK, wMul: 0.8}], {zBias: -0.15});
    }
  }
  heroes.forEach((h) => heroWord(sc, f, h, fs.mode));

  const groups = recolor(sc.groups, fs.mode, actorPrefix(f));
  const L0 = manSim.landings[0];
  const white = L0 ? [0.92, 0.6, 0.3][f - L0.f] ?? 0 : 0;
  const heroUp = heroes.length > 0;
  return (
    <AbsoluteFill style={{background: sky.top}}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <g transform={`translate(${cam.shake[0].toFixed(1)} ${cam.shake[1].toFixed(1)})`}>
          <Backdrop v={v} sky={sky} far={groups.filter((g) => g.z >= 900)} mode={fs.mode} id="bg">
            {wd === 'low' ? FIELDS.map((p, i) => {
              const d = groundCircle(v, p.c, p.r, 14, 1, 0.12, `fl${i}`);
              return d ? <path key={i} d={d} fill={p.col} /> : null;
            }) : null}
            {wd === 'low' ? groundStroke(v, [[-400, 0, 40], [0, 0, 10], [400, 0, -60]], 3, '#d9cfae', 'road') : null}
            {wd === 'forest' && L0 && f >= L0.f ? <Crater v={v} c={L0.pos} /> : null}
            {wd === 'forest' ? <Shadow v={v} c={j.pelvis} r={0.45} o={0.25 * clamp(1 - j.pelvis[1] / 6)} /> : null}
          </Backdrop>
          <Groups groups={groups.filter((g) => g.z < 900)} />
        </g>
        {fs.tint > 0 ? <rect width={1080} height={1920} fill="#eef6ff" opacity={fs.tint} /> : null}
        {white > 0 ? <rect width={1080} height={1920} fill="#f6f9ff" opacity={white} /> : null}
        <Caption f={f} words={WORDS} end={N} hide={heroUp} y={f >= W.snow && f < W.one ? 560 : 1500} colors={{'12': '#ffd84a', 'NOPE.': '#ff5b4d', '1944,': '#ffd84a', GRAVITY: '#8fd3ff'}} />
      </svg>
      <Audio src={staticFile(`${DIR}/vo.wav`)} volume={mix.voice} />
      <Sequence from={0} durationInFrames={635}>
        <Audio src={staticFile(`${DIR}/sfx/air_bed.wav`)} volume={(fr) => airSky(fr) * mix.airBed} />
      </Sequence>
      <Sequence from={0} durationInFrames={635}>
        <Audio src={staticFile(`${DIR}/sfx/wind_sky.wav`)} volume={(fr) => gusts(fr) * mix.gusts} />
      </Sequence>
      <Sequence from={0} durationInFrames={66}>
        <Audio src={staticFile(`${DIR}/sfx/jet.wav`)} volume={(fr) => jetBed(fr) * mix.jet} />
      </Sequence>
      <Sequence from={635} durationInFrames={W.pine - 635}>
        <Audio src={staticFile(`${DIR}/sfx/air_bed.wav`)} startFrom={300} volume={(fr) => airNight(fr) * mix.airBed} />
      </Sequence>
      <Sequence from={635} durationInFrames={N - 635}>
        <Audio src={staticFile(`${DIR}/sfx/wind_night.wav`)} volume={(fr) => nightWind(fr) * mix.nightWind} />
      </Sequence>
      {SFX.map(([fr, sid, sync, vol, len], i) => (
        <Sequence key={i} from={Math.max(0, Math.round(fr - sync * 30))} durationInFrames={len ?? Infinity}>
          <Audio src={staticFile(`${DIR}/sfx/${sid}.wav`)} volume={(t) => vol * mix[GROUP[sid] ?? 'impacts'] * (sid === 'scream' ? Math.max(0.15, 1 - t / 60) : 1)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
