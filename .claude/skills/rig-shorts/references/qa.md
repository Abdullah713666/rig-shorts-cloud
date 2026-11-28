# The strict check

The user inspects closely, frame by frame. Faults they found that small grids hid: lids sticking out as circles above
the eyes (twice), a running body with no neck and a squat torso, smoke puffs that looked like rocks over the face, a
rock hiding the feet, a character charred too dark to read, puppet-like get-ups, knees folding backward, a character
lying half off frame.

## 1. Measure (every frame): `qc.ts` in the video's code folder
Flags: non-finite joints · caption over a face · head off frame (outside ragdoll windows and `OFF_OK`, the
intentional entrances and crane reveals) · knee bending backward · hand inside the torso
· arm folded flat. Also prints the landing frames (start get-ups after them) and writes the actor's screen box for
every 5th frame. Keep `RAGDOLL`, `OFF_OK`, `actorVisible`, `heroActor` (who carries each shot: "you" or a stand-in) and `capY` in
`anim.ts` accurate. qc.json also gets the shot starts (for frames.py). Fix everything except single
in-between frames of a blend.

## 2. Look (full size)
1. **Crop sheets**: `rig_sheets.py <render> qa/qc.json qa/crops 16`. Every 5th frame, cropped around the actor at
   full resolution, 16 per sheet. It works on 0.5-scale previews and streams frames (never load a whole video into
   RAM: 4.4 GB killed the process once).
2. **Every frame around each hit, launch and landing** (±6 frames): a numbered strip at full size of the region.
3. **Stills at 100 %**: every face close-up, every hero word, the first frame of every shot (`still.sh` takes ~4 s a
   still).
4. **Shots sheets** (`frames.py <render> shots.png shots qa/qc.json`): first, middle and last frame of every shot, full
   frame. The crop sheets crop around the actor, so a wide shot where the actor is small or off to one side, a hero
   word, a shot without the actor and the whole composition are invisible there. In video 05 the shots sheet found
   "MPH" overlapping "500" and "25" after the final had shipped.

## 3. Checklist (each crop and still)
- Can you tell what is happening, where the actor is, and what to look at?
- Face: eyes on the face, lids inside the eyes, no far-side lid or ear in front of the face, pupils where the
  expression wants them.
- Body: a neck, a readable torso, hips no wider than the chest, far limbs darker, knees bending forward, hands
  outside the torso.
- Nothing in front of the face or feet (props, smoke, rocks, the caption).
- Smoke and effects read as what they are (smoke not like rocks, dust not like eggs).
- Colour state still readable (char, fear).
- Framing: nothing important crossing the frame edge; the character not lost in a wide shot; a hero word fully
  readable.
- Motion: anticipation before big moves, squash on impacts, no pose pop between shots that should match.
- Captions: right word on the right frame, never over a face.
- Sound (after the mix): every cue lands on its event; effects never mask a joke word.

## 4. Record
`videos/NN_slug/qa/QA.md`: each pass with the date, what was found (frame numbers), what was changed, and what still
needs the user's eye. Only show the user a version that passed.
