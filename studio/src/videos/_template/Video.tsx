// __TITLE__ (video __NN__): drawing. Characters are ball hulls from lib/rig/kit (drawHuman), the world is 3D, every
// strike recolours the frame, captions are one word, hero words stand in the world.
import React from 'react';
import {AbsoluteFill, Audio, random, staticFile, useCurrentFrame} from 'remotion';
import {V, add, lerp3, makeView} from '../../lib/rig/core';
import {Groups, Scene} from '../../lib/rig/Draw';
import {Backdrop, Caption, Hero, HumanLook, Shadow, Sky, drawHuman, drawSkeleton, groundStroke, heroWord, loadTitan, recolor} from '../../lib/rig/kit';
import {Bed, Cue, Cues, duckOf, fadeIn, fadeOut, makeMix} from '../../lib/rig/sound';
import {VO_ACT} from './voact';
import {N, W, WORDS, camAt, capY, flashAt, sim, youJ} from './anim';

export const __COMP___FRAMES = N;
loadTitan();
const DIR = 'videos/__NN_SLUG__';

const SKY: Sky = {top: '#5fbcec', mid: '#a9dcf2', horizon: '#e6f2dc', groundFar: '#bcd98a', groundNear: '#8dbd57'};
const YOU: HumanLook = {skin: '#f7bba3', skinDark: '#e3967c', shirt: '#ee6a2c', pants: '#2f4774', shoes: '#5b3c26', hair: '#5a3620', sleeves: 'short'};
const HEROES: Hero[] = [{text: 'BOOM', from: W.hit + 2, to: W.hit + 30, at: [-1.5, 2.6, -3], size: 1.2, fill: '#ffd84a'}];
const TUFTS = Array.from({length: 50}, (_, i) => [(random(`tx${i}`) - 0.5) * 16, 0, (random(`tz${i}`) - 0.6) * 14] as V);

// ---- sound (references/sound.md). The user hears silence as "empty": a steady, crackle-free bed under every shot, a
// swoosh on every cut, a pop on every hero word, reaction sounds in the gaps between lines. Level every file first.
// One slider per layer in Remotion Studio (registered in Root.tsx by new_video.py):
const MIX = makeMix(['voice', 'bed', 'whooshes', 'impacts', 'comedy'] as const);
export const __COMP__Mix = MIX.schema;
export const __COMP__MixDefault = MIX.defaults;
type Mix = typeof MIX.defaults;
const HAS_VO = false; // set true once public/videos/__NN_SLUG__/vo.wav exists
// [event frame (from W / sim.landings / FLASHES, never guessed), file, seconds to its peak (peaks.py), volume, layer, max frames?]
const CUES: Cue[] = [
  // [W.hit, 'impact', 0.02, 0.8, 'impacts'],
];
// beds dip under the narrator (scripts/voact.py writes voact.ts); check with scripts/voice_snr.sh
const duck = duckOf(VO_ACT);
const bedVol = (fr: number) => 0.4 * duck(fr) * fadeIn(fr) * fadeOut(fr, N);
const HAS_BED = false; // set true once sfx/bed.wav exists (a steady bed, tested for crackle with earshot)

export const __COMP__: React.FC<Partial<Mix>> = (props) => {
  const mix: Mix = {...MIX.defaults, ...props};
  const f = useCurrentFrame();
  const cam = camAt(f);
  const v = makeView(cam);
  const fs = flashAt(f);
  const sc = new Scene(v, Math.floor(f / 3));
  const j = youJ(f);
  if (fs.mode === 'xray') drawSkeleton(sc, j);
  drawHuman(sc, 'you', j, null, YOU, {smug: f > W.stop + 8 && f < W.hit, scared: f >= W.hit && f < W.hit + 3, daze: f >= W.hit}, f);
  HEROES.forEach((h) => heroWord(sc, f, h, fs.mode));
  const groups = recolor(sc.groups, fs.mode, 'you-');
  const c = lerp3(j.pelvis, j.chest, 0.5);
  return (
    <AbsoluteFill style={{background: SKY.top}}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <g transform={`translate(${cam.shake[0].toFixed(1)} ${cam.shake[1].toFixed(1)})`}>
          <Backdrop v={v} sky={SKY} far={groups.filter((g) => g.z >= 900)} mode={fs.mode} id="bg">
            {TUFTS.map((p, i) => (v.cam(p)[2] > 0.6 ? <g key={i}>{groundStroke(v, [p, add(p, [-0.06, 0.22, 0])], 0.035, '#5d9a3f', 'a')}{groundStroke(v, [p, add(p, [0.05, 0.26, 0.02])], 0.035, '#5d9a3f', 'b')}</g> : null))}
            <Shadow v={v} c={c} r={0.42} />
          </Backdrop>
          <Groups groups={groups.filter((g) => g.z < 900)} />
        </g>
        {fs.tint > 0 ? <rect width={1080} height={1920} fill="#eef6ff" opacity={fs.tint} /> : null}
        <Caption f={f} words={WORDS} end={N} y={capY(f)} hide={HEROES.some((h) => f >= h.from && f < h.to)} />
      </svg>
      {HAS_VO ? <Audio src={staticFile(`${DIR}/vo.wav`)} volume={mix.voice} /> : null}
      {HAS_BED ? <Bed dir={DIR} file="bed" from={0} dur={N} volume={(fr) => bedVol(fr) * mix.bed} /> : null}
      <Cues dir={DIR} cues={CUES} mix={mix} />
      {sim.landings.length ? null : null}
    </AbsoluteFill>
  );
};
