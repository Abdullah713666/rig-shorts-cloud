// Every video registers here as V<NN><Name>. scripts/new_video.py adds the import and the <Composition> line.
// The code of videos 01-09 is in src/videos/ as REFERENCE ONLY: their voiceovers and sounds are not in this kit, so do
// not register them here (rendering them would fail on missing audio). Copy ideas and helpers from them instead.
import React from 'react';
import {Composition} from 'remotion';
import {V10TooMuchWater, V10TooMuchWater_FRAMES, V10TooMuchWaterMix, V10TooMuchWaterMixDefault} from './videos/10_too-much-water/V10TooMuchWater';
// @new-video-imports

export const Root: React.FC = () => (
  <>
    <Composition id="V10TooMuchWater" component={V10TooMuchWater} schema={V10TooMuchWaterMix} defaultProps={V10TooMuchWaterMixDefault} durationInFrames={V10TooMuchWater_FRAMES} fps={30} width={1080} height={1920} />
    {/* @new-video-compositions */}
  </>
);
