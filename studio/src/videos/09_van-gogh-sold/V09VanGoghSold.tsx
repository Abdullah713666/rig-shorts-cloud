// How many paintings did Van Gogh sell while he was alive? (video 09): drawing. Two ball-hull people (Vincent, "you" as
// Van Gogh with straw hat and orange beard; the auctioneer), four sets from set.tsx, one-word captions, hero words in
// the world ($190 MILLION over the record painting, a 1 in the wheat, 860 on the canvas tower, 136 YEARS at the end).
import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {V, add, makeView, mul, norm, cross, UP} from '../../lib/rig/core';
import {Groups, Scene} from '../../lib/rig/Draw';
import {Backdrop, Caption, Hero, drawHuman, drawSkeleton, heroWord, loadTitan, recolor} from '../../lib/rig/kit';
import {Bed, Cue, Cues, duckOf, fadeIn, fadeOut, makeMix} from '../../lib/rig/sound';
import {ShadowAt, setMode} from '../../lib/rig/world';
import {VO_ACT} from './voact';
import {
  CANVAS_N, COINS, HIT, OLD_TIP, N, O_CANVAS_N, SHOTS, W, WORDS, auctJ, burst, camAt, capY, envelopeAt, flashAt, gavelOf, heldArt, heldBy, heldCanvas, oldTip,
  orchardProgress, paintProgress, setOf, shotAt, sim, slabAt, towerCount, vinFace, vinVisible, youJ,
} from './anim';
import {AUCT_LOOK, SKIES, VIN_LOOK, auction, auctionFloor, banknote, beard, brush, canvas, coin, envelope, field, fieldGround, gavel, palette, slab, studio, studioFloor} from './set';

export const V09VanGoghSold_FRAMES = N;
loadTitan();
const DIR = 'videos/09_van-gogh-sold';
const GOLD = '#ffd84a';
const CAP_COLORS: Record<string, string> = {
  'SOLD': GOLD, 'NOPE.': '#ff5b4d', 'ONE.': GOLD, 'RED': '#ff6a4d', '400': GOLD, 'FRANCS.': GOLD, '860.': GOLD, 'THEO': '#9fd0ff',
  'RECORD?': GOLD, '1890.': GOLD, '70': GOLD, 'MILLION.': GOLD, 'EARLY.': '#9fd0ff', 'HUNDREDS,': GOLD,
};
const HEROES: Hero[] = [
  {text: '$190', from: W.n190, to: W.so, at: [-0.9, 2.92, -1.0], size: 0.62, fill: GOLD},
  {text: 'MILLION', from: W.million, to: W.so, at: [-0.9, 2.36, -1.0], size: 0.34, fill: '#fffdf4'},
  {text: '1', from: W.one, to: W.one2, at: [-1.05, 0.15, -0.6], size: 1.5, fill: GOLD},
  {text: '860', from: W.n860, to: W.his, at: [1.25, 5.05, -0.55], size: 0.85, fill: GOLD},
  {text: '136', from: W.n136 + 1, to: N, at: [-0.75, 3.52, -1.0], size: 0.72, fill: GOLD},
  {text: 'YEARS', from: W.years, to: N, at: [-0.75, 2.97, -1.0], size: 0.36, fill: '#fffdf4'},
];
const heroUp = (f: number) => (f >= W.n190 && f < W.so) || (f >= W.one && f < W.one2) || (f >= W.n860 && f < W.his) || (f >= W.n136 && f < W.early);

// ---------------------------------------------------------------- sound (phase 4)
const MIX = makeMix(['voice', 'bed', 'whooshes', 'impacts', 'comedy'] as const);
export const V09VanGoghSoldMix = MIX.schema;
export const V09VanGoghSoldMixDefault = MIX.defaults;
type Mix = typeof MIX.defaults;
const HAS_VO = true;
const PK: Record<string, number> = {applause: 0.43, bigwhoosh: 0.35, bird: 0.2, boing: 0.03, boom: 0.28, clack: 0.02, coin1: 0.03, coin2: 0.01, coins: 0.18, gasp: 0.18, gavel: 0.02, page: 0.46, paper: 0.87, pop: 0.04, swoosh: 0.15, swoosh2: 0.09, thud: 0.14, woodfall: 0.54};
const cue = (f: number, file: string, vol: number, layer: string, max?: number): Cue => [f, file, PK[file] ?? 0, vol, layer, max];
// a soft swoosh on every cut (the flash cuts carry their own hits)
const CUTS = SHOTS.map((s) => s[0]).filter((f) => f > 0 && f !== W.nope && f !== W.n136 && f !== W.hundreds && f !== W.he);
const LAND = sim.landings.length ? sim.landings[0].f : HIT + 11;
const CUES: Cue[] = [
  ...CUTS.map((f, i) => cue(f - 4, i % 2 ? 'swoosh2' : 'swoosh', 0.09, 'whooshes', 14)),
  // the auction: the gavel on SOLD, the price slams in, a short round of applause in the gap
  cue(W.sold, 'gavel', 0.4, 'impacts'), cue(W.sold, 'boom', 0.16, 'impacts'), cue(W.n190, 'pop', 0.13, 'comedy'), cue(W.million, 'pop', 0.13, 'comedy'),
  cue(92, 'applause', 0.2, 'comedy', 22),
  // 1890: a bird, the thumbs-up, NOPE, a boing in the long gap, the 1
  cue(W.right + 1, 'pop', 0.12, 'comedy'), cue(W.nope, 'boom', 0.36, 'impacts'), cue(240, 'boing', 0.16, 'comedy'),
  cue(W.one, 'pop', 0.14, 'comedy'), cue(W.one, 'clack', 0.22, 'impacts'), cue(292, 'bird', 0.18, 'comedy', 18),
  // the Red Vineyard: four coins land in his hands
  ...COINS.map((f, i) => cue(f, i % 2 ? 'coin2' : 'coin1', 0.22, 'impacts')), cue(438, 'boing', 0.1, 'comedy'),
  // the studio: canvases stack up, the crane, 860
  cue(W.meanwhile - 3, 'clack', 0.13, 'impacts'), cue(W.n860, 'pop', 0.14, 'comedy'), cue(494, 'bigwhoosh', 0.16, 'whooshes'), cue(520, 'clack', 0.14, 'impacts'),
  // Theo's envelope: it flutters in, smacks him into the tower, money and canvases everywhere
  cue(560, 'paper', 0.26, 'whooshes', 22), cue(HIT, 'boom', 0.24, 'impacts', 10), cue(LAND, 'thud', 0.2, 'impacts', 8), cue(591, 'woodfall', 0.38, 'impacts'),
  cue(596, 'coins', 0.24, 'impacts'), cue(603, 'boing', 0.12, 'comedy'),
  // spring, then the gavel on BEAT, the old record falls off its easel, the room gasps
  cue(700, 'bird', 0.2, 'comedy', 22), cue(W.beat + 1, 'gavel', 0.32, 'impacts'),
  cue(OLD_TIP + 8, 'woodfall', 0.32, 'impacts'), cue(792, 'gasp', 0.24, 'comedy', 22),
  // the field again, then the jump to 2026: whoosh, 136 YEARS, the thumbs-up, applause to the end
  cue(W.n136 - 6, 'bigwhoosh', 0.13, 'whooshes', 10),
  cue(W.years, 'pop', 0.1, 'comedy'), cue(984, 'applause', 0.22, 'comedy', 16),
];
// beds per set, looped by their file length; every bed dips under the narrator
const duck = duckOf(VO_ACT);
const LEN: Record<string, number> = {bed_crowd: 370, bed_birds: 750, bed_window: 750};
const bedRun = (file: string, from: number, to: number, vol: number) =>
  Array.from({length: Math.ceil((to - from) / (LEN[file] - 12))}, (_, i) => ({file, from: from + i * (LEN[file] - 12), to: Math.min(to, from + (i + 1) * (LEN[file] - 12) + 6), vol, len: LEN[file]}));
const BEDS: {file: string; from: number; to: number; vol: number; len: number}[] = [
  ...bedRun('bed_crowd', 0, 112, 0.16), ...bedRun('bed_birds', 106, 455, 0.26), ...bedRun('bed_window', 449, 613, 0.28),
  ...bedRun('bed_crowd', 607, 653, 0.16), ...bedRun('bed_birds', 647, 730, 0.26), ...bedRun('bed_crowd', 724, 810, 0.16),
  ...bedRun('bed_birds', 804, 901, 0.26), ...bedRun('bed_crowd', 895, N, 0.18),
];
const HAS_BED = true;

const auctFace = (f: number) => {
  const id = shotAt(f).id;
  return {smug: id === 'A1' || id === 'G1' || id === 'F1', scared: id === 'H3', lookUp: false};
};

export const V09VanGoghSold: React.FC<Partial<Mix>> = (props) => {
  const mix: Mix = {...MIX.defaults, ...props};
  const f = useCurrentFrame();
  const cam = camAt(f);
  const v = makeView(cam);
  const fs = flashAt(f);
  setMode(fs.mode);
  const {id} = shotAt(f);
  const set = setOf(id);
  const sc = new Scene(v, Math.floor(f / 3));
  const ground: React.ReactNode[] = [];
  const shadow = (p: V, r?: number) => ground.push(<ShadowAt key={`sh${ground.length}`} v={v} p={p} r={r} />);

  // ---- the set
  if (set === 'auction') {
    auction(sc, f, fs.mode, 'chestnut', oldTip(f));
    ground.push(...auctionFloor(v));
  } else if (set === 'field' || set === 'orchard') {
    const spring = set === 'orchard';
    field(sc, f, fs.mode, spring, spring ? 'orchardwip' : 'wheat', spring ? orchardProgress(f) : paintProgress(f));
    ground.push(...fieldGround(v, f, spring));
  } else {
    studio(sc, f, fs.mode, Math.min(18, Math.max(0, Math.round((f - W.meanwhile) / 2.2))));
    ground.push(...studioFloor(v));
    const n = towerCount(f);
    for (let i = 0; i < n; i++) {
      const s = slabAt(i, f);
      slab(sc, i, s.p, s.rx, s.rz);
    }
  }

  // ---- the auctioneer
  if (set === 'auction') {
    const aj = auctJ(f);
    drawHuman(sc, 'auct', aj, null, AUCT_LOOK, auctFace(f), f);
    gavel(sc, gavelOf(aj), aj.side);
  }

  // ---- Vincent
  if (vinVisible(f)) {
    const j = youJ(f);
    const jp = id === 'E2' && f > HIT ? youJ(f - 0.5) : null;
    if (fs.mode === 'xray') drawSkeleton(sc, j);
    drawHuman(sc, 'you', j, jp, VIN_LOOK, vinFace(f), f);
    beard(sc, j, fs.mode);
    shadow(j.pelvis, 0.32);
    const painting = id === 'B1' || id === 'B2' || id === 'F2' || id === 'F3' || (id === 'B3' && f < W.right - 3);
    if (painting) {
      palette(sc, j);
      brush(sc, j, id[0] === 'F' ? O_CANVAS_N : CANVAS_N);
    }
    const art = heldArt(f);
    if (art) {
      const h = heldCanvas(j);
      let c = add(h.c, [0, 0.05, 0]);
      if (heldBy(f) === 'left') c = add(j.haL, add(mul(h.x, 0.3), [0, 0.02, 0]));
      canvas(sc, 'held', add(c, mul(h.n, 0.03)), h.n, norm(cross(UP, h.n)), 0.62, 0.5, art, fs.mode);
    }
    if (id === 'C5') {
      const hands = add(add(mul(j.haR, 0.5), mul(j.haL, 0.5)), [0, 0.07, 0]);
      COINS.forEach((cf, i) => {
        if (f < cf - 14) return;
        const off: V = [0.035 * (i - 1.5), 0.012 * i, 0.02 * ((i % 2) - 0.5)];
        const y = f < cf ? hands[1] + 4.9 * ((cf - f) / 30) ** 2 * 3 : hands[1];
        const bounce = f >= cf && f < cf + 4 ? 0.05 * Math.sin(((f - cf) / 4) * Math.PI) : 0;
        coin(sc, `coin${i}`, add([hands[0], y + bounce, hands[2]], off));
      });
    }
    if (id === 'E1' || id === 'E2') {
      const e = envelopeAt(f, add(j.head, mul(j.hf, 0.22)));
      if (e) envelope(sc, e.p, e.spin, fs.mode);
      burst(f, add(j.head, mul(j.hf, 0.25))).forEach((b, i) => (b.coin ? coin(sc, `bc${i}`, b.p) : banknote(sc, `bn${i}`, b.p, b.a, fs.mode)));
    }
  }

  HEROES.forEach((h) => heroWord(sc, f, h, fs.mode, fs.tint > 0.2));
  const groups = recolor(sc.groups.filter((g) => g.z < 900), fs.mode, 'you-');
  const far = sc.groups.filter((g) => g.z >= 900);
  const sky = SKIES[set];
  return (
    <AbsoluteFill style={{background: sky.top}}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <defs>
          <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
            <stop offset="0.6" stopColor="#1a1410" stopOpacity={0} />
            <stop offset="1" stopColor="#1a1410" stopOpacity={0.3} />
          </radialGradient>
        </defs>
        <g transform={`translate(${cam.shake[0].toFixed(1)} ${cam.shake[1].toFixed(1)})`}>
          <Backdrop v={v} sky={sky} far={far} mode={fs.mode} id="bk">
            {ground}
          </Backdrop>
          <Groups groups={groups} />
        </g>
        {fs.mode === 'normal' ? <rect width={1080} height={1920} fill="url(#vig)" /> : null}
        {fs.tint > 0 ? <rect width={1080} height={1920} fill="#fff4e6" opacity={fs.tint} /> : null}
        <Caption f={f} words={WORDS} end={N} colors={CAP_COLORS} y={capY(f)} hide={heroUp(f)} />
      </svg>
      {HAS_VO ? <Audio src={staticFile(`${DIR}/vo.wav`)} volume={mix.voice} /> : null}
      {HAS_BED ? BEDS.map((b, i) => <Bed key={i} dir={DIR} file={b.file} from={b.from} dur={b.to - b.from} volume={(fr) => b.vol * duck(fr + b.from) * fadeIn(fr, 6) * fadeOut(fr, b.to - b.from, 6) * mix.bed} />) : null}
      <Cues dir={DIR} cues={CUES} mix={mix} />
      {SHOTS.length && sim.landings ? null : null}
    </AbsoluteFill>
  );
};
