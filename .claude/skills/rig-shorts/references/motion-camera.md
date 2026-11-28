# Motion and camera

## 1. Choreography file (`anim.ts`)
- `N`, `W` (word frames that drive actions), `WORDS` (captions), `SHOTS` (start frame → set-up id), the actor's
  `Dim`, `keyCtl(t)` (the keyed pose at any time), `sim = simulate({...})`, flashes, `camAt(f)`.
- Everything is a pure function of the frame. The one simulation runs once at module load.
- Write the exposure table first: every action frame in one place, keyed to `W`.

## 2. Keyed poses (`motion.ts`)
- `standCtl(pos, yaw, {crouch, daze, t, thumb, lookUp, headYaw, flinch, h})`: stands, crouches, sways, thumbs-up,
  looks up.
- `runCtl(a, b, t0, t1, t)`: a straight run with a procedural cycle (stride 1.35, knee lift 0.17, pelvis bob twice a
  cycle, lean 0.28, arms beside the body, back low and front at chest height).
- `kneelCtl(pos, yaw)`: one knee down, hands on the ground.
- `lerpCtl(a, b, k)` blends two controls; `jLerp(a, b, k)` blends two joint sets.
- **Key only the important effector** and derive the rest (the bear: one hand path; pelvis shift and dip, lean,
  twist, the other arm, head look, hops and feet all follow the hand). The body re-poses every frame without keying
  15 joints.
- Poses on **twos** in calm moments, **ones** in action; the camera always on ones.

## 3. Hits, falls, get-ups (`simulate`)
- `hits: [{f, vel, axis, spin}]`: at frame `f` the actor becomes a ragdoll from the current pose and is launched (a
  relaunch mid-air works). Seed velocities so they never change between renders.
- `isKeyed(t)`: where the keyed pose rules again (after cuts, after get-ups).
- `getups: [{from, to, at, yaw}]`: ragdoll → kneel (55 %) → keyed pose. **Start after the measured landing**
  (`sim.landings`; check them with qc.ts). A straight blend from lying to standing looks like a lifted puppet.
- `resets`: drop the ragdoll at a hard cut, to restart from a keyed pose.
- Landings drive thuds, dust and camera shake. The knee hinge keeps knees from folding backward.

## 4. Cartoon timing
- **Anticipation**: crouch or stretch 4–8 frames before a big action.
- **Squash and stretch** of the whole pose (`squashJ`, volume kept): stretch about 1.07 into anticipation;
  `SQUASH_AFTER` = 0.84 → 0.88 → 0.95 → 1.04 → 1.02 → 1 after an impact.
- **Smears**: pass the pose half a frame back (`sim.at(f - 0.5)`) to `drawHuman` on fast frames; the hull stretches
  (capped at 2.2 radii for people, 1.6 for big bodies).
- **A swing that slams**: slow lift, fast drop (time warp `0.3u + 0.7u^2.4`).
- **Hold the punchline pose** 12–20 frames before the last gag.

## 5. Camera grammar
Every beat is a new set-up. Proven set-ups:

| Set-up | Numbers (1.8-tall actor) | Used for |
|---|---|---|
| Low dutch two-shot | camera 0.2–0.45 high, roll −8…−10°, fov 52–58 | the opening, a looming threat |
| Side tracking | camera beside the path at 1.0 high, 6 away, target follows x | runs, chases |
| Push-in to the face | 2.6–3.1 away, 1.6 high, target the head (1.55), roll 3–4° | smug moments, "right?" |
| Straight down | 9–13 above, a small z offset, fov 44–50 | launches toward the lens, scale |
| Worm's-eye orbit | 0.3 high, 3.4 away, roll 8°, fov 60, orbit 25→60° | falls back into frame, standing up dazed |
| Crane up a tall object | from street level fov 66 to the top fov 58 | buildings, towers, waves |
| Rapid new angles on repeated hits | a hard cut every 9 frames: high side, worm's-eye, overhead, wide | counting gags |
| Wide that tilts to follow a launch | target y = max(1.8, pelvis.y · 0.8) | flying off |
| Low behind the actor looking up | at a sky character or a looming object | endings |

- The vertical frame is narrow: at the actor's depth only about ±1.8 units fit. Stage big actions toward and away
  from the camera, or follow a smoothed copy of the action point.
- **Frame where the actor really is after physics**: aim at the measured landing spot while they lie there, and ease
  back to the standing spot as they get up.
- Shake on impacts `30–34 px · 0.7^k` for 10 frames, landings `14 px · 0.6^k`.
- Check camera framing with numbers before rendering (`qc.ts` flags a head off frame; print projected head and feet
  per frame if a shot is in doubt).

## 6. Rotated bodies (falling, tumbling, lying down) — video 02
`biped` only builds upright bodies (the spine is `lean`, the face direction comes from `yaw`). For a body that is
belly-down, face-up or cartwheeling: build the pose standing at the origin (`biped(dim, ctl)`), move the pelvis to 0
(`moveJ(j, mul(j.pelvis, -1))`), turn it (`rotJ(j, [0,0,0], axis, deg)`: about +x by +90 = belly-down with the head
toward +z; by −90 = face-up), then `moveJ` it to its place. To hand such a pose to physics, give `simulate` a
`keyJ: (t) => J | null` (null = use `keyCtl`). `squashAbout(j, c, axis, s)` squashes along any axis.
- A fall over a big distance: one world, the actor's height from an integrated speed curve (`tanh` ramp to a top speed),
  the camera placed relative to the actor; cloud puffs fixed in the world pass by on their own. Things that must be
  read (hero words) fall *with* the actor or the camera slows down past them, or they flash by in 4 frames.
- Branches / obstacles: relaunch the ragdoll at each contact (`hits`), tune their velocities until the measured
  landing lands on its word.
