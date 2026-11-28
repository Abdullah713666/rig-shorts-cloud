// Camera probe: where do world points land on screen for candidate cameras? Use it to frame a shot BEFORE rendering
// (mental maths with roll and side vectors went wrong four times in video 05).
//   bash $SK/scripts/camprobe.sh '{"A":{"pos":[1.9,0.55,2.6],"target":[-0.4,1.35,-3],"roll":-7,"fov":56}}' '[[0,1.8,-1.5],[0,0,-1.5]]'
// prints x,y per point per camera (1080x1920 frame; "!" = behind the camera).
import {Cam, V, makeView} from '../src/lib/rig/core';
const cams: Record<string, Cam> = JSON.parse(process.argv[2]);
const pts: V[] = JSON.parse(process.argv[3]);
for (const [k, c] of Object.entries(cams)) {
  const v = makeView(c);
  console.log(k.padEnd(6), pts.map((p) => {
    const q = v.proj(p);
    const off = q.z < 0 || q.x < 0 || q.x > 1080 || q.y < 0 || q.y > 1920;
    return `${q.x.toFixed(0)},${q.y.toFixed(0)}${q.z < 0 ? '!' : off ? '(off)' : ''}`;
  }).join('  '));
}
