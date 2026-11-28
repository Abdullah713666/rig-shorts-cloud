# Case: "Don't poke the bear" (4.5 s, 134 frames) — first test of the skeleton-first route (2026-11-11)

Purpose: prove full in-between motion, real camera angles and a 3D world with **no AI images and no traced frames**.
Status: built and rendered; waiting for the user's verdict. Checked by me only on frame grids and stills, never at speed.
Output: `studio/out/poke-the-bear-test.mp4` (comp `Poke`, render under a minute at concurrency 2, -16.2 LUFS).

## Files
- `studio/src/rig/core.ts` — pure maths: vectors, camera (`makeView`), exact ball outline under perspective
  (`ballOutline`), 2D convex hull, two-bone IK (`ik2`), a whole biped from ~8 controls (`biped`), verlet ragdoll
  (`ragFromJ`, `ragStep`, `ragToJ`, `ragLaunch`).
- `studio/src/rig/Draw.tsx` — `Scene.group()` turns ball groups into ink shapes; `Groups` sorts by depth and draws.
- `studio/src/poke/anim.ts` — the choreography: exposure sheet `T`, hand path, body law, camper sim, props, camera.
- `studio/src/poke/Poke.tsx` — character designs (which balls, which colours), world, effects, sound cues.
- `studio/tools/rigcheck.ts` — numeric check before rendering (NaN, hand heights, impact frames, screen positions).

## How a character is built
- **Every body part is the convex hull of 2–8 balls** (a limb = 2 balls, a torso = belly ball + chest ball, a hat brim = a
  ring of 8 small balls, a tent = 6 balls). Project each ball's exact outline, take the 2D hull, resample every ~22 px,
  wobble it, smooth it. One primitive covers everything and it foreshortens correctly by itself.
- **Ink**: a black stroke of twice the line width is drawn under the fill, so the line sits outside the shape. A "merged"
  group draws all strokes first and all fills after, so elbows and knees show no inner line. Line width is 0.03 world
  units, so near things get thicker lines.
- **Boil**: the wobble is a noise over the angle around the shape's centre, seeded by part + `floor(frame/3)`. It stays
  put while the shape moves and changes only on threes.
- **Depth order**: groups are sorted by mean camera depth. Eyes, pupils, lids, brows, muzzle and nose are small balls
  sitting on the head ball, each its own group: on the far side they sort behind the head and vanish by themselves.
  Hair is a ball pushed slightly back and up: it shows as a rim from the front and covers the head from behind.

## How the motion is made
- **Bear = one hand path + a body law.** Only the grabbing hand is keyed (bezier arcs and a polar "swing" with a time
  warp `0.3u + 0.7u^2.4`: 7 frames up, 3 frames down). Pelvis shift and dip, spine lean, shoulder twist, the other arm
  as counterweight, head look, hop height and foot lift are all computed from where that hand is. Result: the whole
  body re-poses on every frame without keying 15 joints.
- **Camper = keyed, then ragdoll.** Before the grab he is the same biped rig (poke cycle, look back at the camera,
  hands up). At the grab frame the joints become a 13-point verlet ragdoll pinned by one ankle to the bear's actual
  hand (6 substeps per frame, gravity 16). The whip, the flail and the late body landing come from the sim. At the
  release every particle gets a velocity (55 units/s along the throw + spin).
- **Impacts are detected, not keyed**: the frame where the chest first reaches the ground after being above 0.9.
  Star burst (2 frames), dust on twos, pebbles, crater + cracks, camera shake (30 px × 0.68^k), hits in the sound,
  and the hat flying off all hang on that list.
- **Smear frames for free**: when a ball moved far since the half-frame before, the earlier ball is added to the hull
  (trail capped at 1.6 radii for the bear, 5 for the camper).
- **Exposure**: opening and ending on twos, action on ones, camera always on ones.

## Camera (3 set-ups, all from numbers)
1. Low two-shot, 0.22 above the ground, 8° dutch roll, 56° lens: the bear looms over the camper.
2. Continuous crane (frames 22–40) to a high three-quarter view that follows a smoothed copy of the hand
   (40 % sideways, 30 % in height) and pushes in 6 %.
3. Hard cut on the release to a low view behind the bear, tilting up after the camper; then the camera rises as the
   bear turns round for the deadpan look and blink.

## What went wrong on the way (fixed)
- First opening was from behind the camper: the stick and the poke were hidden. Side-on low angle fixed it.
- A slam placed behind the bear was hidden by his own body. All slams now land in front of him (alpha -40, 48, 5).
- The vertical frame is narrow: at the bear's depth only about ±1.8 units fit. Stage big actions toward and away
  from the camera, or let the camera follow.
- Uncapped smears turned the arm into a slab filling the frame.
- Dust on the impact frame hid the flattened camper: dust now starts 2 frames later and further out.
- Cracks drawn from the impact centre looked like insect legs: now a crater patch plus short jagged brown cracks
  starting 0.5 out.
- A log behind the bear at hip height made him look seated in the last shot; a ground-level wide lens did the same.
- Far hills are balls reaching below the ground, so they must be drawn before the ground polygon (groups with z ≥ 900).
- Partial renders are not needed for checks: a `--scale=0.3` render of the whole test takes well under a minute and
  `analysis/strip.py` turns it into a numbered grid.

## v2 look pass (2026-11-12), output `studio/out/poke-the-bear-v2.mp4`
Motion and camera unchanged; only the drawing changed. Compared against `analysis/ref1_sheet.png` and `ref3_sheet.png`.
- **Thick-thin ink** (`Draw.tsx` `inkShape`): the outline is now a filled ribbon outside the fill, not a stroke.
  Width = w·(0.45 + 1.15·s²)·swell, where s = how much the outline normal points to the bottom-right (shadow side)
  and swell is a slow angle-based wave. Thin on the lit top-left, heavy on the bottom-right, like a brush.
- **Tapered detail strokes** (`taperRibbon`, Part `{line, taper: true}`): Chaikin-smoothed polyline turned into a
  ribbon pointed at both ends. Used for brows, mouths, tent seams, hair spikes, ground marks, grass tufts, speed lines.
- **Refs' faces**: big white eyes high on the head, touching, bulging past the outline, small dot pupils, lid ball for
  bored/half-closed. Eyes, pupils, lids and brows are skipped when the eye faces away (`Scene.facing`), otherwise a
  far-side lid floats in front of the head.
- **Bear**: head = skull + two jowl balls (wide, heavy head, not a ball); hunched back ball; pale belly patch only when
  the belly faces the camera; two-ball nose with a shine; three cream claws on every paw and foot (foot claws only
  when the toes face the camera).
- **Camper**: pink skin like the refs, ears, nose, mitten hands with a thumb, short sleeves over the arm, bigger
  shoes, open mouth with tongue when scared, hair spikes once the hat is gone.
- **Speed lines** behind the camper's head and feet and the bear's slamming paw (3 tapered strokes along the last
  1.5 frames of the path, only when it moved more than ~100 px). Kid smear capped at 2.2 radii (was 5).
- **World**: grain overlay removed (the refs are clean). Sky gradient toward the horizon, a sun with a soft glow,
  far hills and clouds without ink, thinner ink on trees, a clearing with a hand-wobbled edge, dirt marks, pebbles,
  tapered grass tufts, cracks as brush strokes.
- Run from the wonder_why folder: `studio/node_modules/.bin/remotion render studio/src/index.ts Poke out.mp4
  --public-dir=studio/public --concurrency=2` (npx fails outside the studio folder).

## v3 (2026-11-12), output `studio/out/poke-the-bear-v3.mp4`
- Ears get `zBias: 0.3`, so the far ear never sorts in front of the face (it read as a second eye in the opening).
- **Squash and stretch** (`squashJ` in Poke.tsx): the whole pose is scaled about the ground point under the pelvis,
  y by sy and x/z by 1/√sy (volume roughly kept). The bear stretches up 7 % while reaching back, crouches to 0.93
  on the grab, and squashes 0.84 → 0.88 → 0.95 → 1.04 → 1.02 → 1 over the 6 frames after every slam.
- High camera moved from 6.8/5.8 to 6.4/5.4 (distance/height) so the camper reads bigger. 5.9/5.0 was too close:
  the camper went off the top at the lift and the slams went off the sides.

## Known weak spots (told to the user)
- The look is constructed: sausage limbs and ball heads, closer to flat-shaded toys than to hand-shaped drawings.
- No hands or fingers, no cloth, no mouth shapes beyond one ball / one line.
- The camper is small in the smash shot and his raised arm crosses his face in the scare pose.
- Two smear frames (62, 77) are still blocky.
- The gag itself (grab and smash) was picked as the hardest motion test, not as an original idea.
