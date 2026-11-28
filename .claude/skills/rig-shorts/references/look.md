# The look: engine, characters, worlds, effects

## 1. Engine (`studio/src/lib/rig/`)
- `core.ts`:
  - `makeView({pos, target, roll, fov})` gives `proj(p)` → `{x, y, z}` pixels and `cam(p)` → camera space;
  - `biped(dim, ctl)` gives joints `J` (pelvis, chest, head + head frame `hf/hu/hs`, shoulders, elbows, hands,
    hips, knees, ankles, torso frame `u/fwd/side`, `toe`) from a few controls, with two-bone IK;
  - the ragdoll: `ragFromJ`, `ragStep` (verlet, ground, knee hinge), `ragToJ`, `ragLaunch`.
- `Draw.tsx`:
  - `const sc = new Scene(view, Math.floor(f / 3))`, then `sc.group(key, parts, {merged, zBias, z, boil})`.
  - A part is either `{balls, fill, ink?, wMul?, clip?}` (the hull of the projected balls) or
    `{line: V[], w, c?, taper?}` (a brush stroke).
  - The ink is a ribbon outside the fill, thin on the lit top-left, heavy on the bottom-right, swelling slowly. It
    boils on threes.
  - `merged` draws all outlines of a group before its fills (no inner lines at joints). `clip` keeps a part inside
    other balls. `sc.facing(p, n, bias)` tells whether a surface faces the camera. `sc.raw(key, z, svg)` puts any
    SVG into the depth sort.
  - `<Groups groups/>` sorts by depth and draws.
- `kit.tsx`: `drawHuman` ("you" and any person), `drawSkeleton` (x-ray), `recolor` (flash / x-ray), `Backdrop`
  (sky gradient, far groups, ground plane), `Shadow`, `groundStroke`, `drawSmoke`, `Bolt`, `Caption`, `heroWord`,
  `Rain`, `loadTitan`, `mixHex`, `ballsOf` (smears), `sideOf`.
- Units: a 1.8-tall adult; ground y = 0; 30 fps; 1080×1920.

## 2. Characters
- **One primitive**: every part is the hull of 2–8 balls.
  - Limbs taper from the root.
  - Torsos are hip + waist + chest balls.
  - Heads are a skull ball plus a jaw/jowl ball (never a bare sphere).
  - Boxes and buildings are 8 tiny corner balls.
  - Tents are 6 balls.
- **Faces** (the look's signature):
  - big white eyes placed high on the face, touching each other and bulging past the head outline, with small
    dot pupils;
  - **lids are skin-coloured balls clipped to the eye** (`clip: [{p: eye, r}]`); an unclipped lid sticks out as a
    bump above the eye (happened twice);
  - brows, mouths and mustaches are tapered strokes; noses are 1–3 balls;
  - skip every eye part when the eye faces away (`facing(ec, ed, -0.15)`), or a far lid floats in front of the
    face;
  - ears and hats get `zBias` toward the back (a far ear read as a second eye);
  - expressions: smug = half lids + thumbs-up; scared = bigger eyes, tiny pupils, open mouth; dazed = pupils
    drifting in different directions; looking up = pupils raised.
- **Proportions that read**:
  - a neck (dim.neck ≥ 0.1 plus a neck part);
  - a torso about 0.6 of the leg length;
  - hips no wider than the chest;
  - oversized shoes;
  - big head (headR 0.25 on a 1.8 body).
  - A short torso with the head on the chest reads as a lump (the user called the run "anatomically wrong" until
    this was fixed).
- **Far-side limbs ~20 % darker** (compare camera depth of `shL` / `shR`), so two legs never merge.
- **Hands**: a mitten ball plus a thumb ball (thumbs-up = thumb above the hand). Avoid shots that need fingers.
- **Claws, toes, badges, belly patches**: only when they face the camera.
- **Damage and state through colour**: char, fear, cold via `mixHex`, capped near 50 %, or the character stops
  reading.
- **Animals and creatures**: same rules (the bear: skull + jowls, a hunched back ball, a belly patch on the front,
  claws). Build one rig per creature in the video's own file; move it to `lib/` if a second video needs it.
- **"You"**: the default protagonist is a plain modern person (`kit.tsx` YOU look in the template). Keep them
  recognisable across videos (same proportions and face), and change the outfit per world.

## 3. Worlds
- **Built in 3D**, so every camera move gives true parallax:
  - the ground plane, with the horizon from two points at infinity;
  - props and trees from balls;
  - buildings as boxes with lit-window strokes on the faces that face the camera;
  - clouds as big ball clusters at z ≥ 900 (drawn before the ground).
- **Quiet far plane**: no ink on far hills and clouds, haze toward the sky colour. **Clear foreground**: nothing
  between the camera and the actor's feet or face (a rock hid the feet in the first lightning pass).
- **A sky gradient per world**: top, middle, horizon. A sun or moon glow as a radial gradient. Weather is a
  screen-space layer (rain on twos).
- **Ground marks**: tapered grass tufts, dirt strokes, scorch patches that accumulate (they count hits),
  cracks as brush strokes.

## 4. Effects
- **Silhouette flash** (1 frame): `recolor(groups, 'flash')` (all ink) on a white backdrop. For strikes, explosions,
  camera flashes.
- **X-ray** (2 frames): `recolor(groups, 'xray', 'you-')` plus `drawSkeleton`. Dark world, glowing blue body, the
  rig's own bones in white. For hits on a character.
- **Pale tint** for 2 frames after a flash, and camera shake `amp · 0.7^k`.
- **Bolts, sparks, cracks**: `Bolt` (3D midpoint displacement, clipped at the camera plane, glow + ink + core).
- **Smoke** (`drawSmoke`): small, pale, ink 0.3, behind the actor (`zBias`). Use `maxY` so there are no puffs while
  the actor flies (they read as grey rocks), and no smoke in shots looking down (it comes at the lens).
- **Impact burst**: a white star with ink for 2 frames, dust puffs on twos, pebbles on arcs, and a crater patch with
  cracks that stays.
- **Speed lines**: 3 tapered strokes along the last 1.5 frames of a fast point, when it moved more than ~100 px.

## 5. Lessons from video 02 (no parachute)
- **Headgear**: goggles, visors and badges sit on the helmet *above* the eyes (hu ≥ 0.28), or they read as odd lids.
  Ear flaps cover the ears: set `HumanLook.ears = false`. The kit now draws the far ear behind the head.
- **Stacked shapes of one colour** (pine tiers, cloud layers) show only a hairline edge that reads as a wire through the
  actor: alternate the shade per layer. Seen from below, skip top-surface details (snow caps).
- **Spray, not balls**: snow, dust and splashes are many small flakes thrown up and falling back, plus a few soft
  inkless puffs; a ring of big clean circles reads as snowballs or eggs.
- **Rotated bodies** (falling, lying, tumbling): build a standing pose, then `rotJ`/`moveJ` it (motion.ts) and pass it to
  `simulate` as `keyJ`. Check the face isn't covered by the near arm or the chest at the chosen camera.
- **A body lying horizontal** doesn't fit the vertical frame from the side: use a dutch roll of 20-30° or shoot along it.

## 6. Lessons from video 05 (tsunami)
- `HumanLook.legs` colours the lower legs (shorts, swim trunks): bare shins under short trousers.
- Water: the sea is a flat ground decal (near and far bands, a foam line at the waterline) that can slide away; a
  tsunami is a churning wall (dark gradient face, streaks running down, a foam lip of inked white balls, spray at the
  foot), not a surfing curl. A flood is a decal plane at a level; draw buildings only above it.
- Check camera framing with `scripts/camprobe.sh` and `qc ... probe` before rendering (project the actor and the set pieces); mental maths with roll
  and side vectors went wrong four times (no sea in the hook, the wave 40 m off-frame in the chase, a camera inside an
  umbrella, a close-up of the back of a head).
- Hats: brim and band sit above the eyes (hu >= 0.27); draw the band only when the front of the head faces the camera.
- Crop sheets crop around the actor: a wide shot where the actor is off to one side shows only ground; look at full
  frames of wide and establishing shots too.
