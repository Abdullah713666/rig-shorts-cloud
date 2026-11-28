# Case: "Lightning never strikes the same place twice" (23.7 s, 712 frames) — second video on the skeleton rig (2026-11-12)

The user liked the rig style of the bear test ("kind of good", "something new") and asked for a new topic with a whole new
creative direction in the same art style. Output: `studio/out/lightning-twice.mp4` (comp `Lightning`), -14.6 LUFS,
-1.3 dBTP after an ffmpeg loudnorm pass (Remotion's mix peaked at +0.6 dBTP).

## Facts (checked)
- Empire State Building: about 25 strikes a year (National Weather Service figure; NOAA quoted as ~23 by others).
  livescience.com/13704-empire-state-building-lightning-strike.html, nts.com/?p=11273
- Roy Sullivan, Shenandoah National Park ranger, struck 7 times 1942–1977, survived all, Guinness record.
  en.wikipedia.org/wiki/Roy_Sullivan, theweathernetwork.com "this day in weather history June 25 1977".
  (He died in 1983 by suicide: never joke about his death.)

## Script and voice
"They say lightning never strikes the same place twice. So the safest spot is right where it just hit... right? Wrong.
Lightning loves tall things, and it hits them over and over. The Empire State Building gets struck about twenty-five
times a year. And park ranger Roy Sullivan? Hit seven times. He survived every single one. The lightning just... kept trying."
Puck, gemini-3.1-flash-tts-preview, one take; leading silence removed, loudnorm -15 → `public/lightning/vo.wav`.
Word frames: faster-whisper small.en → `projects/lightning/vo/words.json`, copied by hand into `W` / `WORDS` in anim.ts
(whisper heard "hits seven" for "Hit seven": captions are typed, not taken blindly).

## Creative direction (different from the bear)
- Stormy night palette (indigo sky graded to a mauve horizon, dark green hill, rain streaks on twos).
- **Every strike = graphic flash**: a tree/city strike flips the whole frame for 1 frame to black silhouettes on white
  (`recolor()` maps every group's fill/ink); a hit on the ranger shows an **x-ray** for 2 frames: dark navy world, blue
  glowing body, and the rig's own skeleton drawn in white (bones = ball hulls along the real joints, skull with sockets,
  ribs). Frames 3–4 after a strike: pale tint. The rig makes the x-ray gag free: the bones are the data.
- 7 strikes on the ranger, counted visibly by black scorch marks on the ground and his clothes charring 13 % per hit
  (`mixHex` toward charred). Mustache frazzles upward with the char level.
- Cloud character for the ending: refs-style eyes and brows on a ball-hull cloud; squints on "just", cheeks puff, spits a
  tiny bolt that knocks the hat off, smirks on "trying". Hair underneath: frazzled spikes, smoking.

## Shots (anim.ts `SHOTS`, `camAt`)
A 0 low dutch on the lone tree, push; tree struck on "strikes" (flash), swapped for a split charred stump with embers.
B 80 side tracking run (procedural run: feet on a sine cycle, stance foot sliding back), skid, crouch peeking up, stand,
  turn to camera, smug half-lids + thumbs-up on "right?" with a push-in.
C 193 straight down from the cloud; x-ray; launched up toward the lens (12 u/s).
D 220 worm's-eye orbit: he drops back into frame from the sky, lies, gets up (blend), dazed; hit on "over" and "over".
E 322 night city, crane from the street to the Empire State Building spire (stacked boxes = hulls of 8 corner balls,
  lit windows = short yellow strokes on camera-facing faces); 7 strikes, each a silhouette flash.
F 430 dazed medium shot; on "seven" four strikes 9 frames apart, each a hard cut to a new angle (high side, worm's eye,
  overhead, wide that tilts to follow him up).
G 535 he falls back from the sky into the wide, gets up, proud thumbs-up push-in on "one".
H 600 low behind him looking up at the cloud face; zap at 640, hat flies, cloud smirks.

## Technique notes
- One simulation for the whole video (`sim` in anim.ts): keyed poses (`keyCtl`), ragdoll from the current pose at each
  strike with a seeded launch velocity and spin (a relaunch mid-air works), get-up = linear blend from the frozen ragdoll
  pose to the keyed pose (`jLerp`, re-normalising direction vectors), hard resets at cuts (`RESET`).
- Get-ups must start after the measured landing: check `landings` in `tools/ltcheck.ts` (the first draft started the
  second get-up while he was still 2 units up).
- Horizon: when looking almost straight down, the projected horizon lies far above the frame and the ground polygon is
  built on the wrong side. Fix: if both horizon points are above y=-300, the whole frame is ground.
- Bolt: midpoint displacement in 3D (5 levels, 22 % jitter) + 2 branches; projected with clipping at the camera plane
  (the bolt starts above the overhead camera). Drawn as glow (pale blue, 35 %), ink, white core.
- Smoke: emitters spawn puffs every 4–5 frames that rise and grow on twos and fade toward the sky colour.
- Sounds: real recordings from the shared kits (rs_thunder, a Freesound thunder crack, rs_zap, sizzle, rs_amb_rain,
  a Freesound tesla zap, rs_crack for the tree, soft_thud on detected landings, pops on the two thumbs-ups).
- Full-size render: ~4 min at concurrency 2 (the city shot with hundreds of window strokes is the slow part).

## Fix after review: eyelids (2026-11-12)
The user asked what the skin-coloured circles above the eyes were: the smug lids, drawn as whole balls above each eye,
so they stuck out above the eyes as bumps. Draw.tsx now supports `clip: Ball[]` on a part (the shape is drawn only inside
the hull of those balls, via an SVG clipPath). Lid = skin ball pushed up by its radius, clipped to the eye: it covers the
top half and its ink edge becomes the lid line. Use this for any lid, cheek patch or marking that must stay inside a shape.
(The bear's lids in Poke.tsx still use the old unclipped ball.)

## Known weak spots
- Not watched at speed by me; judged on a quarter-size grid of all 712 frames plus 10 full stills.
- Overhead shots make the ranger small; the x-ray body reads as blue pills from above.
- The hill world is sparse (tree, rocks, tufts); the city is the richest set.
- Rain is screen-space only (no parallax).

## Second review (2026-11-13): strict check, anatomy, hero word
User feedback: liked the style; asked for strict frame checks ("every 5 frames"), said the run looked anatomically wrong,
found purple circles above the cloud's eyes, and asked for in-world typography.
- **Tools**: `studio/tools/rigqc.ts` measures every frame (head off frame, knee bending backward, hand inside the torso,
  arm folded flat; relaxed during ragdoll) and writes the character's screen box for every 5th frame;
  `studio/tools/qcsheets.py` streams the render (never load a whole 1080x1920 video into RAM: it was killed at 4.4 GB)
  and makes full-size crop sheets, 16 per sheet. The quarter-size grid had hidden every fault below.
- **Faults found and fixed**: cloud lids unclipped (now `clip`); smoke puffs while flying read as grey rocks over his face
  (now only near the ground, from behind the shoulders, smaller, paler, ink 0.3, zBias behind him, none in overhead
  shots); a rock in front of his feet (rocks kept 1.6 away from his spot); charred to unreadable (max char 0.5, 8 %/hit);
  linear get-up looked like a lifted puppet (now ragdoll → kneel with hands on the ground → stand); ragdoll knees folded
  backward on landing (`ragKnees` hinge in core.ts); he lay half off frame in shot D (camera frames the landing spot).
- **Run anatomy**: spine 0.5 → 0.6 and a neck (0.12) with a neck part, slimmer hips, a waist ball, arms swing beside
  the body (back low, front at chest height), lower knee lift (0.17) and shorter stride, far-side limbs 22 % darker.
- **Hero word**: "25" stands in the city (world position, projected with an affine matrix from three projected points,
  depth-sorted via `Scene.raw`) just right of the tower, which clips the edge of the 2; Titan One, yellow with ink
  outline, slams in 1.4 → 1.14 → 0.96 → 1 on the word and turns white on each strike; the bottom caption hides meanwhile.
  Placement was found by projecting candidate points (scratch script) and two test stills.
- **Captions**: key words coloured (WRONG. red, SEVEN/STRIKES yellow, TWICE./TRYING. pale blue).
