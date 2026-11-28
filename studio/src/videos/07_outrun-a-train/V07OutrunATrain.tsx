// Can you outrun a train? (video 07): drawing. "You" is a ball-hull human (drawHuman); the train, the rails, the poles, the
// course and the signs are ball hulls and flat panels. Captions are one word; hero words stand in the world.
import React from 'react';
import {AbsoluteFill, Audio, random, staticFile, useCurrentFrame} from 'remotion';
import {V, add, makeView} from '../../lib/rig/core';
import {Groups, INK, Scene} from '../../lib/rig/Draw';
import {Backdrop, Caption, Hero, HumanLook, drawHuman, drawSkeleton, heroWord, loadTitan, recolor} from '../../lib/rig/kit';
import {Bed, Cue, Cues, duckOf, fadeIn, fadeOut, makeMix} from '../../lib/rig/sound';
import {ShadowAt, decal, line, puffs, setMode} from '../../lib/rig/world';
import {VO_ACT} from './voact';
import {
  COLLAPSE, N, SHOTS, SIGN_X, W, WORDS, ZR, braking, camAt, capY, flashAt, headX, runnerX, shotAt, sim, trainSpeed, youJ,
} from './anim';
import {PAL, SKY, bushes, clouds, courseDecals, drawVeh, finishArch, mesas, mileSign, poles, railDecals, startPosts, sun, trainOf} from './train';

export const V07OutrunATrain_FRAMES = N;
loadTitan();
const DIR = 'videos/07_outrun-a-train';

const YOU_LOOK: HumanLook = {skin: '#f7bba3', skinDark: '#e3967c', shirt: '#ee6a2c', pants: '#2f4774', shoes: '#f4f0e6', hair: '#5a3620', sleeves: 'long'};
const GOLD = '#ffd84a';
const CAP_COLORS: Record<string, string> = {
  'WRONG.': '#ff5b4d', '55': GOLD, 'TWICE': GOLD, '27.': GOLD, '100': GOLD, 'FOUR': GOLD, 'SECONDS.': GOLD, 'NINE': GOLD, "CAN'T": '#ff5b4d', 'STOP.': '#ff5b4d', 'MILE.': GOLD, 'TRACKS.': '#9fe0ff', 'RACE.': '#ffb35a', 'TRAIN?': '#ffb35a', 'HUGE.': GOLD,
};

// ---------------------------------------------------------------- sound (filled in phase 4)
const MIX = makeMix(['voice', 'bed', 'whooshes', 'impacts', 'comedy'] as const);
export const V07OutrunATrainMix = MIX.schema;
export const V07OutrunATrainMixDefault = MIX.defaults;
type Mix = typeof MIX.defaults;
const HAS_VO = true;
const PK: Record<string, number> = {bird: 0.2, boing: 0.03, boom: 0.18, breath1: 0.31, breath2: 0.54, clunk: 0.11, crack: 0.16, ding: 0.1, gasp: 0.18, hiss: 0.17, horn: 0.18, horn2: 0.33, page: 0.46, pass1: 0.41, pass2: 1.05, pass3: 2.0, pop: 0.04, scrape: 0.33, slidewh: 0.59, squeal: 0.85, steps1: 0.35, swoosh: 0.15, swoosh2: 0.09, thud: 0.14, whoosh: 0.35};
const cue = (f: number, file: string, vol: number, layer: string, max?: number): Cue => [f, file, PK[file] ?? 0, vol, layer, max];
// a soft swoosh on every cut (the strike, the slam and the collapse carry their own sound)
const CUTS = SHOTS.map((s) => s[0]).filter((f) => f > 0 && f !== W.wrong && f !== W.slam && f !== 604);
const LAND = sim.landings.length ? sim.landings[0].f : COLLAPSE + 8;
const CUES: Cue[] = [
  ...CUTS.map((f, i) => cue(f - 5, i % 2 ? 'swoosh2' : 'swoosh', 0.14, 'whooshes', 14)),
  // hook, thumbs-up, the turn (a horn blast and a boom after one beat of silence)
  cue(0, 'pop', 0.22, 'comedy'), cue(171, 'pop', 0.2, 'comedy'),
  cue(W.wrong - 3, 'boom', 0.4, 'impacts'), cue(W.wrong + 8, 'horn2', 0.2, 'impacts', 40),
  // the numbers: a pop on every hero word
  cue(W.n55, 'pop', 0.22, 'comedy'), cue(W.n27, 'pop', 0.22, 'comedy'), cue(W.four, 'pop', 0.22, 'comedy'), cue(W.nine, 'pop', 0.22, 'comedy'), cue(W.mile, 'pop', 0.22, 'comedy'),
  // after "ever.": a horn goes by, he pants
  cue(361, 'horn', 0.32, 'impacts', 34), cue(366, 'pass1', 0.3, 'impacts', 60), cue(372, 'breath2', 0.35, 'comedy', 24), cue(382, 'breath1', 0.3, 'comedy', 24),
  // running: gravel steps under the sprints
  ...[138, 154].map((f) => cue(f, 'steps1', 0.1, 'impacts', 20)),
  ...[394, 412, 430, 448].map((f) => cue(f, 'steps1', 0.09, 'impacts', 20)),
  // the finish: the train tears the tape, the runner breaks his, the collapse
  cue(513, 'whoosh', 0.3, 'whooshes', 30), cue(513, 'pass3', 0.3, 'impacts'), cue(583, 'whoosh', 0.12, 'whooshes', 20),
  cue(LAND, 'thud', 0.5, 'impacts'), cue(LAND, 'crack', 0.25, 'impacts'), cue(LAND + 1, 'boing', 0.15, 'comedy'),
  // it can't stop: horn and a tired breath in the gap, then the slam
  cue(658, 'horn2', 0.28, 'impacts', 40), cue(664, 'breath1', 0.25, 'comedy', 22),
  cue(W.brakes, 'boom', 0.15, 'impacts'), cue(702, 'squeal', 0.1, 'impacts', 30), cue(726, 'squeal', 0.14, 'impacts', 40), cue(746, 'hiss', 0.3, 'impacts', 30),
  // step off: a pop on the thumbs-up, the loco blasts by, the engineer turns the page, the bird
  cue(788, 'pop', 0.2, 'comedy'), cue(794, 'pass1', 0.2, 'impacts', 40), cue(816, 'page', 0.2, 'comedy', 14), cue(840, 'page', 0.2, 'comedy', 14),
  cue(884, 'bird', 0.32, 'comedy'),
];
// beds: wind under the whole film, the rumble of the train under the shots where it is near. Every bed dips under the narrator.
const duck = duckOf(VO_ACT);
const BEDS: {file: string; from: number; to: number; vol: number; len: number}[] = [
  ...[0, 300, 600].map((f) => ({file: 'bed_wind', from: f, to: Math.min(N, f + 306), vol: 0.3, len: 306})),
  ...[[200, 388], [457, 556], [604, 757], [780, N]].flatMap(([a, b]) => Array.from({length: Math.ceil((b - a) / 120)}, (_, i) => ({file: 'bed_rumble', from: a + i * 120, to: Math.min(b, a + i * 120 + 126), vol: 0.16, len: 126}))),
];
const HAS_BED = true;

const FAST_IDS = ['C', 'D1', 'D2', 'E', 'G1', 'G2', 'G3', 'H1', 'H2', 'K2', 'L2'];
export const V07OutrunATrain: React.FC<Partial<Mix>> = (props) => {
  const mix: Mix = {...MIX.defaults, ...props};
  const f = useCurrentFrame();
  const cam = camAt(f);
  const v = makeView(cam);
  const fs = flashAt(f);
  setMode(fs.mode);
  const {id} = shotAt(f);
  const cx = cam.pos[0];
  const sc = new Scene(v, Math.floor(f / 3));
  const j = youJ(f);

  // ---- far scenery and things that stand
  mesas(sc);
  clouds(sc);
  sun(sc, cx);
  poles(sc, cx);
  bushes(sc, cx);
  const inCourse = ['G1', 'G2', 'G3', 'G4'].includes(id);
  if (inCourse) startPosts(sc);
  if (inCourse) {
    const tape = f < 513 ? 'on' : f < 556 ? 'broken' : f < 583 ? 'on' : 'broken';
    finishArch(sc, f, tape, f < 556 ? 513 : 583);
  }
  if (id === 'I2') mileSign(sc, SIGN_X);

  // ---- the train
  const head = headX(f);
  const spd = Math.abs(trainSpeed(f));
  const vehs = trainOf(head);
  vehs.forEach((vh, i) => drawVeh(sc, `v${i}`, vh, {sparks: braking(f) && (id === 'I1' || id === 'I2'), spd, engineer: id === 'L1', f}));
  if (FAST_IDS.includes(id) && spd > 0.5) {
    for (let i = 0; i < 9; i++) {
      const s = `${Math.floor(f / 2)}-${i}`;
      const xx = head - 4 - random(`sx${s}`) * 100;
      const y = 0.8 + random(`sy${s}`) * 3.8;
      const z = (cam.pos[2] > 0 ? 1 : -1) * (2.0 + random(`sz${s}`) * 0.9);
      const len = 5 + random(`sl${s}`) * 9;
      line(sc, `spd${i}`, [[xx, y, z], [xx - len, y, z]], 0.07, '#fff3e0');
    }
  }
  if (id === 'I1' || id === 'I2') puffs(sc, f, 'bk', id === 'I1' ? W.slam : 694, id === 'I1' ? 693 : 753, (t) => [headX(t) - 8, 0.25, 1.9], 2, 16, '#e8dcc0', '#c4aa80', 0.03, 0.2, 0.025, 0.1);

  // ---- the runner
  const visible = !['B1', 'C', 'G1', 'G2', 'H1', 'I1', 'I2', 'L1'].includes(id);
  const look: HumanLook = {...YOU_LOOK, shoes: f >= W.so ? GOLD : YOU_LOOK.shoes};
  const face = {
    smug: (id === 'A' && f > 25) || id === 'B2' || id === 'B3' || id === 'B4' || (id === 'K1' && f >= 758) || id === 'K2' || id === 'L2',
    scared: id === 'D1' || id === 'D2' || id === 'F' || id === 'G3' || id === 'G4',
    daze: id === 'E' || id === 'H2',
    frazzled: id === 'D1' && f > 236,
    thumbUp: (id === 'B4' && f >= W.right + 2) || (id === 'K1' && f >= 776) || (id === 'K2' && f < 808),
  };
  if (visible) {
    if (fs.mode === 'xray') drawSkeleton(sc, j);
    drawHuman(sc, 'you', j, null, look, face, f);
    const sprint = ['B3', 'D2', 'F', 'G3', 'G4'].includes(id);
    if (sprint) {
      const t0 = shotAt(f).start;
      puffs(sc, f, 'rd', t0, Math.min(f, id === 'G4' ? COLLAPSE : 99999), (t) => [runnerX(t) - 0.5, 0.06, ZR], 3, 10, '#ecdcb8', '#c4aa80', 0.03, 0.045, 0.008, 0.08);
    }
  }

  // ---- hero words
  const heroes: Hero[] = [];
  const rx = runnerX(f);
  if (f >= W.n55 && f < 294) heroes.push({text: '55', from: W.n55, to: 294, at: [16, 5.6, -3.4], size: 3.2, fill: GOLD});
  if (f >= W.miles && f < 294) heroes.push({text: 'MPH', from: W.miles, to: 294, at: [16, 3.1, -3.4], size: 1.5, fill: '#fffdf4'});
  if (f >= W.n27 && f < 457) {
    heroes.push({text: '27', from: W.n27, to: 457, at: [rx - 0.6, 3.5, ZR - 0.4], size: 1.5, fill: GOLD});
    heroes.push({text: 'MPH', from: W.n27, to: 457, at: [rx - 0.6, 2.35, ZR - 0.4], size: 0.7, fill: '#fffdf4'});
  }
  if (f >= W.four && f < 521) heroes.push({text: '4 SEC', from: W.four, to: 521, at: [100, 3.0, 1.2], size: 2.3, fill: GOLD});
  if (f >= W.nine && f < 600) {
    heroes.push({text: '9.58', from: W.nine, to: 600, at: [100, 4.0, ZR + 0.2], size: 1.6, fill: GOLD});
    heroes.push({text: 'SEC', from: W.nine, to: 600, at: [100, 2.95, ZR + 0.2], size: 0.8, fill: '#fffdf4'});
  }
  if (f >= W.mile && f < 758) heroes.push({text: '1 MILE', from: W.mile, to: 758, at: [SIGN_X, 3.1, -8.0], size: 1.7, fill: '#fff7e0'});
  heroes.forEach((h) => heroWord(sc, f, h, fs.mode));
  const heroUp = heroes.some((h) => f >= h.from && f < h.to);

  // ---- backdrop and the ground
  const groups = recolor(sc.groups.filter((g) => g.z < 900), fs.mode, 'you-');
  const far = sc.groups.filter((g) => g.z >= 900);
  const ground: React.ReactNode[] = [...railDecals(v, cx, SKY), ...(inCourse ? courseDecals(v, cx) : [])];
  vehs.forEach((vh, i) => {
    const d = decal(v, `vs${i}`, [[vh.x - vh.hl, 0, -1.3], [vh.x + vh.hl, 0, -1.3], [vh.x + vh.hl, 0, 2.9], [vh.x - vh.hl, 0, 2.9]], '#2a1a30', 0.26);
    if (d) ground.push(d);
  });
  if (visible && j.pelvis[1] < 3) ground.push(<ShadowAt key="ys" v={v} p={j.pelvis} />);
  return (
    <AbsoluteFill style={{background: SKY.top}}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <defs>
          <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
            <stop offset="0.6" stopColor="#2a1226" stopOpacity={0} />
            <stop offset="1" stopColor="#2a1226" stopOpacity={0.32} />
          </radialGradient>
        </defs>
        <g transform={`translate(${cam.shake[0].toFixed(1)} ${cam.shake[1].toFixed(1)})`}>
          <Backdrop v={v} sky={SKY} far={far} mode={fs.mode} id="bk">
            {ground}
          </Backdrop>
          <Groups groups={groups} />
        </g>
        {fs.mode === 'normal' ? <rect width={1080} height={1920} fill="url(#vig)" /> : null}
        {fs.tint > 0 ? <rect width={1080} height={1920} fill="#fff4e6" opacity={fs.tint} /> : null}
        <Caption f={f} words={WORDS} end={N} colors={CAP_COLORS} y={capY(f)} hide={heroUp} />
      </svg>
      {HAS_VO ? <Audio src={staticFile(`${DIR}/vo.wav`)} volume={mix.voice} /> : null}
      {HAS_BED ? BEDS.map((b, i) => <Bed key={i} dir={DIR} file={b.file} from={b.from} dur={b.to - b.from} volume={(fr) => b.vol * duck(fr + b.from) * fadeIn(fr, 6) * fadeOut(fr, b.to - b.from, 6) * mix.bed} />) : null}
      <Cues dir={DIR} cues={CUES} mix={mix} />
      {sim.landings.length || add([0, 0, 0] as V, [0, 0, 0]) || PAL || INK ? null : null}
    </AbsoluteFill>
  );
};
