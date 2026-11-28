// What if you got Jensen Huang's childhood? (video 08): drawing. Three ball-hull people (the kid "you", the roommate, grown-up
// Jensen in the leather jacket) drawn with drawHuman at their own scale (drawScaled), five sets from set.tsx, one-word
// captions, words painted in the world (NVIDIA on the lobby wall, REFORM SCHOOL on the gate, EVERY / SINGLE / DAY on the
// bathroom wall, a chalk 17 by the roommate).
import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {J, V, makeView, mul} from '../../lib/rig/core';
import {Groups, Scene} from '../../lib/rig/Draw';
import {Backdrop, Caption, HumanFace, HumanLook, drawHuman, drawSkeleton, loadTitan, mixHex, recolor} from '../../lib/rig/kit';
import {Bed, Cue, Cues, duckOf, fadeIn, fadeOut, makeMix} from '../../lib/rig/sound';
import {ShadowAt, drawScaled, setMode} from '../../lib/rig/world';
import {VO_ACT} from './voact';
import {
  BOOK_P, KS, N, RS, SHOTS, SLIP, W, WORDS, barCenter, camAt, capY, flashAt, gateOpen, growPose, jenBox, jenJ, jenMop, kidE1, kidJ, kidSim, kidVisible, mopOf, rmJ, setOf, shotAt, suitcaseAt,
} from './anim';
import {
  JEN_LOOK, KID_LOOK, RM_LOOK, SKIES, barbell, bath, bathFloor, book, bowlCut, cardBox, dorm, dormFloor, jacket, lobby, lobbyFloor, mop, popOf, roommateMarks, school, schoolGround, suitcase,
} from './set';

export const V08JensenChildhood_FRAMES = N;
loadTitan();
const DIR = 'videos/08_jensen-childhood';
const GOLD = '#ffd84a';
const CAP_COLORS: Record<string, string> = {
  'NVIDIA.': '#9fe05a', 'NOPE.': '#ff5b4d', 'NINE,': GOLD, 'KENTUCKY.': GOLD, 'SEVENTEEN,': GOLD, "COULDN'T": '#ff5b4d', 'DEAL.': GOLD, 'BENCH': GOLD, 'JOBS.': '#ffb35a', 'RELAX.': '#9fe0ff', 'CHILDHOOD?': '#ffb35a',
};
const KID: HumanLook = {...KID_LOOK, hat: bowlCut};

// ---------------------------------------------------------------- sound (phase 4)
const MIX = makeMix(['voice', 'bed', 'whooshes', 'impacts', 'comedy'] as const);
export const V08JensenChildhoodMix = MIX.schema;
export const V08JensenChildhoodMixDefault = MIX.defaults;
type Mix = typeof MIX.defaults;
const HAS_VO = true;
const PK: Record<string, number> = {bigwhoosh: 0.35, bird: 0.2, boing: 0.03, boom: 0.18, cardboard: 0.11, chalk: 0.22, clank: 0.1, clatter: 0.02, creak: 0.71, drip: 0.4, gasp: 0.18, grunt: 0.13, page: 0.46, pop: 0.04, slap: 0.05, squeak: 0.1, squelch: 0.23, suitcase: 0.16, swoosh: 0.15, swoosh2: 0.09, thud: 0.14, whoosh: 0.35};
const cue = (f: number, file: string, vol: number, layer: string, max?: number): Cue => [f, file, PK[file] ?? 0, vol, layer, max];
// a soft swoosh on every cut (NOPE and PRESS carry their own hits)
const CUTS = SHOTS.map((s) => s[0]).filter((f) => f > 0 && f !== W.nope && f !== W.press);
const SLIP_LAND = kidSim.landings.length ? kidSim.landings[0].f : SLIP + 12;
const CUES: Cue[] = [
  ...CUTS.map((f, i) => cue(f - 4, i % 2 ? 'swoosh2' : 'swoosh', 0.09, 'whooshes', 14)),
  // the lobby: the box rustles, NVIDIA slams onto the wall
  cue(4, 'cardboard', 0.22, 'impacts'), cue(W.nvidia, 'pop', 0.14, 'comedy'),
  // the gate: thumbs-up, NOPE (boom + the gate clangs open), a gasp in the gap, a bird after KENTUCKY
  cue(W.right + 1, 'pop', 0.14, 'comedy'), cue(W.nope, 'boom', 0.38, 'impacts'), cue(224, 'clank', 0.42, 'impacts'), cue(229, 'gasp', 0.22, 'comedy', 26),
  cue(300, 'bird', 0.28, 'comedy'), cue(W.reform, 'pop', 0.14, 'comedy'), cue(W.reform + 1, 'clank', 0.18, 'impacts'), cue(359, 'suitcase', 0.42, 'impacts'),
  // the bathroom: the mop smacks into his hands, mopping squelches, drips, the rule slams on, the slip
  cue(389, 'clatter', 0.4, 'impacts'), cue(389, 'slap', 0.3, 'impacts'),
  ...[412, 432, 452, 472, 488].map((f) => cue(f, 'squelch', 0.09, 'impacts', 18)),
  cue(398, 'drip', 0.12, 'comedy'), cue(462, 'drip', 0.1, 'comedy'),
  cue(W.every, 'pop', 0.14, 'comedy'), cue(W.single, 'pop', 0.14, 'comedy'), cue(W.day, 'pop', 0.14, 'comedy'),
  cue(SLIP - 1, 'squeak', 0.38, 'impacts'), cue(SLIP_LAND, 'thud', 0.5, 'impacts'), cue(SLIP_LAND + 1, 'boing', 0.16, 'comedy'), cue(513, 'clatter', 0.32, 'impacts'),
  // the dorm: the door creaks, chalk 17, a page in the gap after READ, the handshake, the bench
  cue(531, 'creak', 0.3, 'impacts', 30), cue(W.n17, 'chalk', 0.3, 'comedy'), cue(W.n17, 'pop', 0.16, 'comedy'),
  cue(646, 'page', 0.28, 'comedy', 30), cue(667, 'slap', 0.28, 'impacts'), cue(W.deal, 'pop', 0.14, 'comedy'), cue(722, 'page', 0.22, 'comedy', 30),
  cue(W.press + 13, 'grunt', 0.3, 'comedy'), cue(W.press + 16, 'clank', 0.3, 'impacts'),
  // growing up, NVIDIA again
  cue(W.grew + 3, 'bigwhoosh', 0.28, 'whooshes'), cue(W.grew + 7, 'pop', 0.14, 'comedy'), cue(W.nvidia2, 'pop', 0.14, 'comedy'), cue(W.nvidia2, 'boom', 0.12, 'impacts'),
  // outside: the box, the mop out of the box, the thumbs-up, a last bird
  cue(850, 'cardboard', 0.14, 'impacts'), cue(907, 'cardboard', 0.24, 'impacts'), cue(915, 'whoosh', 0.18, 'whooshes', 24), cue(W.worse - 1, 'pop', 0.14, 'comedy'), cue(962, 'bird', 0.24, 'comedy'),
];
// beds per set, looped by their file length; every bed dips under the narrator
const duck = duckOf(VO_ACT);
const LEN: Record<string, number> = {bed_crowd: 370, bed_hum: 600, bed_birds: 750, bed_window: 750};
const bedRun = (file: string, from: number, to: number, vol: number) =>
  Array.from({length: Math.ceil((to - from) / (LEN[file] - 12))}, (_, i) => ({file, from: from + i * (LEN[file] - 12), to: Math.min(to, from + (i + 1) * (LEN[file] - 12) + 6), vol, len: LEN[file]}));
const BEDS: {file: string; from: number; to: number; vol: number; len: number}[] = [
  ...bedRun('bed_crowd', 0, 62, 0.12), ...bedRun('bed_birds', 56, 98, 0.2),
  ...bedRun('bed_birds', 92, 380, 0.26), ...bedRun('bed_hum', 374, 530, 0.24),
  ...bedRun('bed_window', 524, 817, 0.3), ...bedRun('bed_crowd', 811, 847, 0.12), ...bedRun('bed_birds', 841, N, 0.22),
];
const HAS_BED = true;

// who is on screen, and how they look
const kidFace = (f: number): HumanFace => {
  const id = shotAt(f).id;
  return {
    smug: id === 'B2' || id === 'B3' || (id === 'F4' && f >= W.press + 4),
    scared: id === 'C1' || id === 'C4' || (id === 'D1' && f >= 389 && f < 400) || id === 'D5',
    lookUp: id === 'B1' || id === 'C3' || id === 'F1' || id === 'E1',
    daze: id === 'D5' && f > SLIP + 14,
    thumbUp: id === 'B3' && f >= W.right,
  };
};
const rmFace = (f: number): HumanFace => {
  const id = shotAt(f).id;
  return {smug: id === 'E1' || id === 'E2' || id === 'E3' || id === 'F1', daze: id === 'E4', lookUp: false};
};
const jenFace = (f: number): HumanFace => {
  const id = shotAt(f).id;
  return {smug: id === 'G2' || id === 'H3' || (id === 'H2' && f > 918), thumbUp: (id === 'G2' && f >= W.nvidia2) || (id === 'H3' && f >= W.worse - 2)};
};

export const V08JensenChildhood: React.FC<Partial<Mix>> = (props) => {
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
  if (set === 'lobby') {
    lobby(sc, f, true, Math.max(popOf(f, W.nvidia), id === 'G2' ? popOf(f, W.nvidia2) : 0), fs.mode);
    ground.push(...lobbyFloor(v, true));
  } else if (set === 'outside') {
    lobby(sc, f, false, 1, fs.mode);
    ground.push(...lobbyFloor(v, false));
  } else if (set === 'school') {
    school(sc, f, gateOpen(f), popOf(f, W.reform), fs.mode);
    ground.push(...schoolGround(v, f));
  } else if (set === 'bath') {
    const words = [{text: 'EVERY', pop: popOf(f, W.every)}, {text: 'SINGLE', pop: popOf(f, W.single)}, {text: 'DAY.', pop: popOf(f, W.day)}];
    bath(sc, f, words, fs.mode);
    ground.push(...bathFloor(v, f < 406 ? 0 : Math.min(0.9, 0.25 + (f - 406) * 0.006)));
  } else {
    dorm(sc, f, id === 'E1' ? 0 : popOf(f, W.n17), fs.mode, !(id === 'F3' || id === 'F4'));
    ground.push(...dormFloor(v));
  }

  // ---- the kid ("you")
  if (kidVisible(f) || id === 'G1') {
    let j: J;
    let s = KS;
    let c: V = [0, 0, 0];
    let look = KID;
    if (id === 'G1') {
      const g = growPose(f);
      j = g.j;
      s = g.s;
      c = g.c;
      if (g.adult) look = JEN_LOOK;
    } else j = id === 'E1' ? kidE1(f) : kidJ(f);
    const face = id === 'G1' ? {lookUp: f < W.grew + 7, smug: f >= W.grew + 12, thumbUp: f >= W.grew + 18} : kidFace(f);
    drawScaled(sc, s, c, (s2) => {
      if (fs.mode === 'xray') drawSkeleton(s2, j);
      drawHuman(s2, 'you', j, null, look, face, f);
      if (look === JEN_LOOK) jacket(s2, 'you', j, fs.mode);
      if (id === 'F3' || id === 'F4') barbell(s2, 'bar', mul(barCenter(f), 1 / KS), 1 / KS, KS);
    });
    const real = (p: V): V => [c[0] + (p[0] - c[0]) * s, p[1] * s, c[2] + (p[2] - c[2]) * s];
    if (!(id === 'F3' || id === 'F4')) shadow(real(j.pelvis), 0.32);
    const sc0 = suitcaseAt(f, j);
    if (sc0) suitcase(sc, sc0);
    const m = mopOf(f, j);
    if (m) mop(sc, 'mop', m.top, m.head, f);
  }

  // ---- the roommate
  const rj = rmJ(f);
  if (rj) {
    drawScaled(sc, RS, [0, 0, 0], (s2) => {
      drawHuman(s2, 'rm', rj, null, RM_LOOK, rmFace(f), f);
      roommateMarks(s2, rj, fs.mode);
    });
    if (id !== 'F2') shadow(mul(rj.pelvis, RS), 0.38);
    if (id === 'E4') {
      const b = mul(mul([rj.haR[0] + rj.haL[0], rj.haR[1] + rj.haL[1], rj.haR[2] + rj.haL[2]] as V, 0.5), RS);
      book(sc, 'book', [b[0], b[1] + 0.12, b[2] + 0.05], [0, 0, 1], true);
    }
    if (id === 'F2') book(sc, 'book', [BOOK_P[0], BOOK_P[1] + 0.08, BOOK_P[2]], [0.3, 0.9, 0.0], false);
  }

  // ---- grown-up Jensen
  const jj = jenJ(f);
  if (jj) {
    drawHuman(sc, 'jen', jj, null, JEN_LOOK, jenFace(f), f);
    jacket(sc, 'jen', jj, fs.mode);
    shadow(jj.pelvis, 0.36);
    const bx = jenBox(f);
    if (bx) cardBox(sc, bx, 0);
    const m = jenMop(f, jj);
    if (m) mop(sc, 'jmop', m.top, m.head, f);
  }

  const groups = recolor(sc.groups.filter((g) => g.z < 900), fs.mode, 'you-');
  const far = sc.groups.filter((g) => g.z >= 900);
  const sky = SKIES[set];
  const heroUp = (f >= W.nvidia && f < W.but) || (f >= W.reform && f < W.troubled) || (f >= W.every && f < 527) || (f >= W.n17 && f < W.covered) || (f >= W.nvidia2 && f < W.and);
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
        <Caption f={f} words={WORDS} end={N} colors={CAP_COLORS} y={capY(f)} hide={heroUp} />
      </svg>
      {HAS_VO ? <Audio src={staticFile(`${DIR}/vo.wav`)} volume={mix.voice} /> : null}
      {HAS_BED ? BEDS.map((b, i) => <Bed key={i} dir={DIR} file={b.file} from={b.from} dur={b.to - b.from} volume={(fr) => b.vol * duck(fr + b.from) * fadeIn(fr, 6) * fadeOut(fr, b.to - b.from, 6) * mix.bed} />) : null}
      <Cues dir={DIR} cues={CUES} mix={mix} />
      {SHOTS.length && kidSim.landings && mixHex("#000000", "#ffffff", 0) ? null : null}
    </AbsoluteFill>
  );
};
