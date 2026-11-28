// What happens if you drink too much water? (video 10): 3D park running track + hydration station, giant water jugs,
// balloon-swelling gag, x-ray skull/brain flash, one-word captions and in-world hero words.
import React from 'react';
import {AbsoluteFill, Audio, random, staticFile, useCurrentFrame} from 'remotion';
import {V, add, lerp3, makeView, mul} from '../../lib/rig/core';
import {Groups, INK, Part, Scene, groundCircle} from '../../lib/rig/Draw';
import {
  Backdrop, Caption, Hero, HumanLook, Shadow, Sky,
  drawHuman, drawSkeleton, groundStroke, heroWord, loadTitan, recolor,
} from '../../lib/rig/kit';
import {Bed, Cue, Cues, duckOf, fadeIn, fadeOut, makeMix} from '../../lib/rig/sound';
import {VO_ACT} from './voact';
import {N, W, WORDS, camAt, capY, flashAt, shotAt, sim, swellAt, youJ} from './anim';

export const V10TooMuchWater_FRAMES = N;
loadTitan();
const DIR = 'videos/10_too-much-water';

// Fresh palette: sunny turquoise sky, pale park apron & terracotta running track
const SKY: Sky = {
  top: '#3aa8d8',
  mid: '#8dd6ee',
  horizon: '#e5f5f2',
  groundFar: '#b8d48c',
  groundNear: '#dfd5c0',
};
const YOU: HumanLook = {
  skin: '#f7bba3',
  skinDark: '#e3967c',
  shirt: '#f25c2a',
  pants: '#263a63',
  legs: '#f7bba3',
  shoes: '#f2f2ea',
  hair: '#4a2e1b',
  sleeves: 'short',
};

const CAP_COLORS: Record<string, string> = {
  'WRONG.': '#ff5b4d',
  'WATER?': '#7be0ff',
  'GALLON': '#ffd84a',
  'ONE': '#ffd84a',
  'LITER': '#ffd84a',
  'THREE': '#ffd84a',
  'LITERS': '#ffd84a',
  'BLOOD': '#ff5b4d',
  'SWELL': '#7be0ff',
  'BALLOONS,': '#7be0ff',
  'BRAIN...': '#ff8fa3',
  'SKULL.': '#ff5b4d',
  'TOXIC': '#ff5b4d',
  'THIRSTY.': '#7be0ff',
};

// Stacked hero words cleanly above props & inside the 1080x1920 frame
const HEROES: Hero[] = [
  {text: '1', from: W.one, to: 384, at: [1.38, 2.72, -1.05], size: 0.85, fill: '#ffd84a'},
  {text: 'LITER', from: W.liter, to: 384, at: [1.38, 1.98, -1.05], size: 0.38, fill: '#7be0ff'},
  {text: '3', from: W.three, to: 446, at: [-1.05, 2.55, -1.2], size: 0.92, fill: '#ffd84a'},
  {text: 'LITERS', from: W.three + 10, to: 446, at: [-1.05, 1.78, -1.2], size: 0.42, fill: '#7be0ff'},
  {text: 'SKULL', from: W.skull, to: 844, at: [0.0, 2.22, -0.15], size: 0.24, fill: '#ff5b4d'},
];

const TUFTS = Array.from({length: 44}, (_, i) => [
  (random(`tx${i}`) - 0.5) * 18,
  0,
  -2.2 - random(`tz${i}`) * 10,
] as V);

const drawBox = (sc: Scene, key: string, c: V, sx: number, sy: number, sz: number, fill: string, r = 0.05) => {
  const balls = [];
  for (const dx of [-sx / 2, sx / 2])
    for (const dy of [-sy / 2, sy / 2])
      for (const dz of [-sz / 2, sz / 2])
        balls.push({p: add(c, [dx, dy, dz]), r});
  sc.group(key, [{balls, fill}]);
};

const drawJug = (sc: Scene, key: string, base: V, scale = 1, tiltZ = 0) => {
  const ct = Math.cos(tiltZ);
  const st = Math.sin(tiltZ);
  const rot = (p: V): V => add(base, [p[0] * ct - p[1] * st, p[0] * st + p[1] * ct, p[2]]);
  const s = scale;
  sc.group(key, [
    {
      balls: [
        {p: rot([0, 0.16 * s, 0]), r: 0.19 * s},
        {p: rot([0, 0.36 * s, 0]), r: 0.2 * s},
        {p: rot([0, 0.52 * s, 0]), r: 0.14 * s},
      ],
      fill: '#48b8f0',
    },
    {
      balls: [
        {p: rot([-0.06 * s, 0.24 * s, 0.08 * s]), r: 0.09 * s},
        {p: rot([-0.05 * s, 0.38 * s, 0.08 * s]), r: 0.08 * s},
      ],
      fill: '#9be7ff',
      ink: null,
    },
    {
      balls: [
        {p: rot([0, 0.62 * s, 0]), r: 0.065 * s},
        {p: rot([0, 0.67 * s, 0]), r: 0.055 * s},
      ],
      fill: '#f5f8fa',
    },
  ], {merged: true});
};

const drawCup = (sc: Scene, key: string, base: V) => {
  sc.group(key, [
    {balls: [{p: add(base, [0, 0.06, 0]), r: 0.06}, {p: add(base, [0, 0.16, 0]), r: 0.075}], fill: '#fffdf4'},
    {balls: [{p: add(base, [0, 0.18, 0]), r: 0.065}], fill: '#48b8f0', wMul: 0.5},
  ], {merged: true});
};

const drawFarWorld = (sc: Scene) => {
  const clouds: [V, number][] = [
    [[-12, 9, -28], 2.8], [[-9, 9.5, -28], 3.4], [[-6, 9, -28], 2.6],
    [[7, 10, -30], 3.0], [[10.5, 10.6, -30], 3.6], [[13.5, 9.8, -30], 2.5],
  ];
  sc.group('far-clouds', clouds.map(([p, r]) => ({balls: [{p, r}], fill: '#f0fafc', ink: null})), {z: 960});
  sc.group('far-hills', [
    {balls: [{p: [-14, 0.5, -24], r: 5.5}, {p: [-6, 1.2, -25], r: 6.2}, {p: [4, 0.8, -24], r: 5.8}, {p: [14, 1.0, -25], r: 6.0}], fill: '#9bc49a', ink: null},
  ], {z: 920});
};

// ---- sound (Phase 4: vetted CC0 kit, levelled with level_sfx.py)
const MIX = makeMix(['voice', 'bed', 'whooshes', 'impacts', 'comedy'] as const);
export const V10TooMuchWaterMix = MIX.schema;
export const V10TooMuchWaterMixDefault = MIX.defaults;
type Mix = typeof MIX.defaults;
const HAS_VO = true;
const PK: Record<string, number> = {
  boing: 0.03, bubbles: 0.1, crack: 0.16, drip: 0.4, gulp: 0.66, heart: 0.03,
  pop: 0.04, slam: 0.02, splash: 0.06, squeak: 0.1, squelch: 0.23, steps: 0.35,
  swoosh1: 0.15, swoosh2: 0.09, thud: 0.14,
};
const CUES: Cue[] = [
  [8, 'steps', PK.steps, 0.11, 'impacts'],
  [126, 'gulp', PK.gulp, 0.34, 'comedy'],
  [188, 'pop', PK.pop, 0.24, 'comedy'],
  [W.wrong, 'slam', PK.slam, 0.38, 'impacts'],
  [W.wrong + 2, 'splash', PK.splash, 0.3, 'impacts'],
  [276, 'thud', PK.thud, 0.32, 'impacts'],
  [W.one, 'pop', PK.pop, 0.22, 'comedy'],
  [W.liter, 'pop', PK.pop, 0.06, 'comedy'],
  [386, 'swoosh1', PK.swoosh1, 0.24, 'whooshes'],
  [W.three, 'pop', PK.pop, 0.22, 'comedy'],
  [404, 'splash', PK.splash, 0.24, 'impacts'],
  [W.blood, 'crack', PK.crack, 0.32, 'impacts'],
  [W.blood + 4, 'bubbles', PK.bubbles, 0.24, 'comedy'],
  [W.now, 'swoosh2', PK.swoosh2, 0.24, 'whooshes'],
  [W.swell, 'squelch', PK.squelch, 0.24, 'comedy'],
  [662, 'boing', PK.boing, 0.3, 'comedy'],
  [680, 'swoosh1', PK.swoosh1, 0.14, 'whooshes'],
  [720, 'heart', PK.heart, 0.24, 'impacts'],
  [W.skull, 'slam', PK.slam, 0.36, 'impacts'],
  [W.skull + 1, 'crack', PK.crack, 0.3, 'impacts'],
  [W.even, 'swoosh2', PK.swoosh2, 0.24, 'whooshes'],
  [864, 'steps', PK.steps, 0.2, 'impacts'],
  [W.outrun, 'squeak', PK.squeak, 0.15, 'comedy'],
  [W.outrun + 2, 'boing', PK.boing, 0.13, 'comedy'],
  [935, 'thud', PK.thud, 0.32, 'impacts'],
  [W.next, 'swoosh1', PK.swoosh1, 0.22, 'whooshes'],
  [1058, 'drip', PK.drip, 0.42, 'comedy'],
];
const duck = duckOf(VO_ACT);
const bedVol = (fr: number) => 0.25 * duck(fr) * fadeIn(fr) * fadeOut(fr, N);
const HAS_BED = true;

export const V10TooMuchWater: React.FC<Partial<Mix>> = (props) => {
  const mix: Mix = {...MIX.defaults, ...props};
  const f = useCurrentFrame();
  const cam = camAt(f);
  const v = makeView(cam);
  const fs = flashAt(f);
  const sh = shotAt(f).id;
  const sc = new Scene(v, Math.floor(f / 3));

  drawFarWorld(sc);

  const j = youJ(f);
  const jp = f > 0 ? youJ(f - 0.5) : null;
  const sw = swellAt(f);

  // Hydration station table + giant blue jugs (clearly visible beside actor in A, B, C)
  if (sh === 'A' || sh === 'B' || sh === 'C') {
    const tbl: V = [1.12, 0.45, -0.82];
    drawBox(sc, 'table-top', [tbl[0], 0.86, tbl[2]], 1.35, 0.08, 0.68, '#f2eee4', 0.04);
    for (const lx of [-0.56, 0.56])
      for (const lz of [-0.24, 0.24])
        sc.group(`tleg-${lx}-${lz}`, [{line: [[tbl[0] + lx, 0, tbl[2] + lz], [tbl[0] + lx, 0.84, tbl[2] + lz]], w: 0.045, c: '#5b6670'}]);
    drawJug(sc, 'jug-t1', [tbl[0] - 0.3, 0.9, tbl[2]], 0.92);
    drawJug(sc, 'jug-t2', [tbl[0] + 0.18, 0.9, tbl[2] - 0.04], 1.0);
    if (sh === 'A' && f < W.chug) {
      drawJug(sc, 'jug-t3', [tbl[0] + 0.5, 0.9, tbl[2] + 0.08], 0.82);
    }
  }

  // Shot A: giant blue jug held up while chugging
  if (sh === 'A' && f >= W.chug - 8 && f < W.healthy + 4) {
    const tilt = f < W.chug + 10 ? ((f - (W.chug - 8)) / 18) * 1.9 : 1.9;
    const jugPos = add(j.head, add(mul(j.hf, 0.38), mul(j.hu, 0.26)));
    drawJug(sc, 'jug-hand', jugPos, 0.78, tilt);
  }

  // Shot C: 3 giant blue jugs pouring water streams overhead
  if (sh === 'C') {
    const pour = Math.min(1, (f - 386) / 18);
    drawJug(sc, 'jug-p1', [-0.75, 2.25, -0.15], 0.82, 2.2 * pour);
    drawJug(sc, 'jug-p2', [0.0, 2.55, -0.25], 0.86, 2.35 * pour);
    drawJug(sc, 'jug-p3', [0.75, 2.28, -0.15], 0.82, -2.2 * pour);
    if (f >= 398) {
      for (let i = 0; i < 12; i++) {
        const phase = ((f * 0.16 + i * 0.27) % 1);
        const sx = ((i % 3) - 1) * 0.55 + Math.sin(i * 3.1) * 0.12;
        const sy = 2.15 - phase * 1.9;
        sc.group(`drop-${i}`, [{balls: [{p: [sx, sy, 0.08], r: 0.055}], fill: '#7be0ff', wMul: 0.4}]);
      }
    }
  }

  // Shot F: giant rolling water jug chasing him down the track
  if (sh === 'F') {
    const jx = j.pelvis[0] - 1.75;
    drawJug(sc, 'jug-chase', [jx, 0.35 + Math.abs(Math.sin(f * 0.35)) * 0.18, 0.4], 1.55, -f * 0.22);
  }

  // Shot G: one tiny harmless paper cup of water on the ground in front of him
  if (sh === 'G') {
    drawCup(sc, 'tiny-cup', [0.58, 0, 0.25]);
    if (f >= W.thirsty) {
      const dropY = Math.max(0.18, 1.35 - (f - W.thirsty) * 0.08);
      if (dropY > 0.19) sc.group('single-drop', [{balls: [{p: [0.58, dropY, 0.25], r: 0.032}], fill: '#48b8f0', wMul: 0.4}]);
    }
  }

  // X-ray skeleton (with skull pushed cleanly in front of face details)
  if (fs.mode === 'xray') {
    drawSkeleton(sc, j);
    if (sh === 'E') {
      // Extra crisp skull + sockets right in front during close-up x-ray
      const {head: h, hf, hu, hs} = j;
      sc.group('x-skull-front', [
        {balls: [{p: h, r: 0.21}, {p: add(h, add(mul(hu, -0.14), mul(hf, 0.06))), r: 0.135}], fill: '#f7f6ee', wMul: 0.6},
        {balls: [{p: add(h, add(add(mul(hf, 0.16), mul(hu, 0.02)), mul(hs, -0.085))), r: 0.055}], fill: INK, ink: null},
        {balls: [{p: add(h, add(add(mul(hf, 0.16), mul(hu, 0.02)), mul(hs, 0.085))), r: 0.055}], fill: INK, ink: null},
      ], {zBias: -0.25});
    }
  }

  const face = {
    smug: sh === 'A' && f >= W.healthy && f < W.wrong,
    thumbUp: sh === 'A' && f >= W.healthy && f < W.wrong,
    scared: (sh === 'B' && f < W.wrong + 16) || sh === 'C' || sh === 'D' || sh === 'E' || (sh === 'F' && f >= W.outrun),
    daze: (sh === 'B' && f >= W.wrong + 16 && f < 355) || sh === 'G',
    lookUp: (sh === 'A' && f >= W.chug && f < W.healthy) || sh === 'C',
  };

  drawHuman(sc, 'you', j, jp, YOU, face, f);

  // Clean vibrant blue water-balloon belly bulge (kept lower so chin & arms stay visible)
  if (sw > 0.04) {
    const bellyP = add(add(j.pelvis, mul(j.u, 0.24)), mul(j.fwd, 0.12 + 0.12 * sw));
    const wobble = 1 + 0.04 * Math.sin(f * 0.55) * sw;
    const br = (0.2 + 0.24 * sw) * wobble;
    sc.group('you-belly', [
      {balls: [{p: bellyP, r: br}, {p: add(bellyP, mul(j.u, -0.06)), r: br * 0.9}], fill: '#48b8f0'},
      {balls: [{p: add(bellyP, add(mul(j.fwd, br * 0.45), mul(j.u, br * 0.22))), r: br * 0.34}], fill: '#a9ecff', ink: null},
    ], {zBias: -0.01});
  }

  // Shot E head stress lines before SKULL x-ray
  if (sh === 'E' && f >= W.brain && f < W.skull) {
    const h = j.head;
    const pulse = 0.03 * Math.sin(f * 0.9);
    const lines: Part[] = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.3;
      const d: V = [Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0];
      lines.push({line: [add(h, mul(d, 0.88 + pulse)), add(h, mul(d, 1.15 + pulse))], w: 0.025, taper: true, c: '#ff5b4d'});
    }
    sc.group('stress-lines', lines, {zBias: -0.08});
  }

  HEROES.forEach((h) => heroWord(sc, f, h, fs.mode));
  const groups = recolor(sc.groups, fs.mode, 'you-');
  const c = lerp3(j.pelvis, j.chest, 0.5);

  // Terracotta running track rendered in short segments so it never clips behind camera
  const trackSegs: string[] = [];
  for (let x0 = -8; x0 < 8; x0 += 2) {
    const pts: V[] = [[x0, 0, -0.65], [x0 + 2.04, 0, -0.65], [x0 + 2.04, 0, 1.15], [x0, 0, 1.15]];
    const q = pts.map((p) => {
      const cp = v.cam(p);
      return cp[2] > 0.15 ? v.px(cp) : null;
    });
    if (!q.some((x) => !x)) {
      const p = q as [number, number][];
      trackSegs.push(`M${p[0][0]} ${p[0][1]}L${p[1][0]} ${p[1][1]}L${p[2][0]} ${p[2][1]}L${p[3][0]} ${p[3][1]}Z`);
    }
  }
  const puddleD = sh === 'C' || sh === 'D' ? groundCircle(v, [0, 0, 0], 1.15, 22) : null;

  return (
    <AbsoluteFill style={{background: SKY.top}}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <g transform={`translate(${cam.shake[0].toFixed(1)} ${cam.shake[1].toFixed(1)})`}>
          <Backdrop v={v} sky={SKY} far={groups.filter((g) => g.z >= 900)} mode={fs.mode} id="bg">
            {trackSegs.map((d, i) => <path key={`trk${i}`} d={d} fill="#c76b4c" />)}
            {groundStroke(v, [[-8, 0, -0.6], [8, 0, -0.6]], 0.045, '#fffdf4', 'lane1')}
            {groundStroke(v, [[-8, 0, 0.25], [8, 0, 0.25]], 0.04, '#fffdf4', 'lane2')}
            {puddleD ? <path d={puddleD} fill="#5ec4f2" opacity={0.55} /> : null}
            {TUFTS.map((p, i) =>
              v.cam(p)[2] > 0.6 ? (
                <g key={i}>
                  {groundStroke(v, [p, add(p, [-0.05, 0.2, 0])], 0.032, '#5d9a3f', 'a')}
                  {groundStroke(v, [p, add(p, [0.05, 0.24, 0.02])], 0.032, '#5d9a3f', 'b')}
                </g>
              ) : null,
            )}
            <Shadow v={v} c={c} r={0.44 + 0.14 * sw} />
          </Backdrop>
          <Groups groups={groups.filter((g) => g.z < 900)} />
        </g>
        {fs.tint > 0 ? <rect width={1080} height={1920} fill="#eef6ff" opacity={fs.tint} /> : null}
        <Caption
          f={f}
          words={WORDS}
          end={N}
          y={capY(f)}
          colors={CAP_COLORS}
          hide={HEROES.some((h) => f >= h.from && f < h.to)}
        />
      </svg>
      {HAS_VO ? <Audio src={staticFile(`${DIR}/vo.wav`)} volume={mix.voice} /> : null}
      {HAS_BED ? <Bed dir={DIR} file="bed" from={0} dur={N} volume={(fr) => bedVol(fr) * mix.bed} /> : null}
      <Cues dir={DIR} cues={CUES} mix={mix} />
      {sim.landings.length ? null : null}
    </AbsoluteFill>
  );
};
