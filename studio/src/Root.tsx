// Every video registers here as V<NN><Name>. scripts/new_video.py adds the import and the <Composition> line.
// The code of videos 01-09 is in src/videos/ as REFERENCE ONLY: their voiceovers and sounds are not in this kit, so do
// not register them here (rendering them would fail on missing audio). Copy ideas and helpers from them instead.
import React from 'react';
import {Composition} from 'remotion';
// @new-video-imports

export const Root: React.FC = () => (
  <>
    {/* @new-video-compositions */}
  </>
);
