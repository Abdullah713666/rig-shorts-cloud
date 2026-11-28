// Sound plumbing shared by every rig video (proven on video 02): one volume slider per layer for Remotion Studio,
// beds (steady ambience under whole sections), and the cue list (one-shots placed by their measured peak).
// Every file is levelled before it is placed (one-shots peak -3 dBFS, beds -20 LUFS): see references/sound.md.
import React from 'react';
import {z} from 'zod';
import {Audio, Sequence, staticFile} from 'remotion';

// ---------------------------------------------------------------- sliders (Remotion Studio props panel)
const level = () => z.number().min(0).max(2).step(0.05);
// makeMix(['voice', 'bed', 'whooshes', ...]) -> {schema, defaults}: pass both to <Composition schema defaultProps>
export const makeMix = <K extends string>(layers: readonly K[]) => {
  const shape = Object.fromEntries(layers.map((k) => [k, level()])) as Record<K, ReturnType<typeof level>>;
  const schema = z.object(shape);
  const defaults = Object.fromEntries(layers.map((k) => [k, 1])) as Record<K, number>;
  return {schema, defaults};
};

// ---------------------------------------------------------------- volume shapes
export const fadeIn = (f: number, d = 8) => Math.min(1, Math.max(0, f / d));
export const fadeOut = (f: number, end: number, d = 8) => Math.min(1, Math.max(0, (end - f) / d));

// ---------------------------------------------------------------- a bed: a steady layer under a section
// `volume` gets the frame inside the bed (0 = its start). startFrom = frames into the file.
export const Bed: React.FC<{dir: string; file: string; from: number; dur: number; volume: (fr: number) => number; startFrom?: number}> = ({dir, file, from, dur, volume, startFrom}) => (
  <Sequence from={from} durationInFrames={dur}>
    <Audio src={staticFile(`${dir}/sfx/${file}.wav`)} startFrom={startFrom} volume={volume} />
  </Sequence>
);

// ---------------------------------------------------------------- the cue list
// [event frame, file in public/<dir>/sfx, seconds from file start to its peak (peaks.py), volume, slider layer, max frames?]
export type Cue = [number, string, number, number, string, number?];
export const Cues: React.FC<{dir: string; cues: Cue[]; mix: Record<string, number>; shape?: (file: string, t: number) => number}> = ({dir, cues, mix, shape}) => (
  <>
    {cues.map(([fr, file, sync, vol, layer, len], i) => (
      <Sequence key={i} from={Math.max(0, Math.round(fr - sync * 30))} durationInFrames={len ?? Infinity}>
        <Audio src={staticFile(`${dir}/sfx/${file}.wav`)} volume={(t) => vol * (mix[layer] ?? 1) * (shape ? shape(file, t) : 1)} />
      </Sequence>
    ))}
  </>
);

// ---------------------------------------------------------------- ducking under the narrator (video 05)
// duckOf(VO_ACT)(frame) -> 1 in silence, 1 - depth while the narrator speaks (smoothed over +-4 frames). VO_ACT comes
// from scripts/voact.py (voact.ts in the video folder). Multiply every BED's volume by it, not the one-shots: place
// those in the gaps instead. An empty VO_ACT (no voice yet) gives 1 everywhere.
export const duckOf = (act: number[], depth = 0.55) => (f: number) => {
  if (!act.length) return 1;
  let a = 0;
  for (let k = -4; k <= 4; k++) a += act[Math.max(0, Math.min(act.length - 1, Math.round(f) + k))] ?? 0;
  return 1 - depth * (a / 9);
};
