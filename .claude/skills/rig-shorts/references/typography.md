# Typography: captions and hero words

The only text on screen. Never a still frame with text on it ("text cards"), never a sentence.

## 1. One-word captions (`kit.tsx` `Caption`)
- **Font**: Titan One (comedic display font in `studio/public/fonts`; call `loadTitan()` once per video). White fill,
  a 12 px ink outline drawn under it (`paintOrder="stroke"`), and a hard ink shadow offset (5, 8).
- **Place**: centred, y ≈ 1500 (lower third, above the platform UI). Move it up (`y`) if a face or a key action sits
  there.
- **Timing**: from the word's start frame to the next word's start, at most 24 frames, at least 6. A 2-frame pop
  (1.18 → 1.07 → 1).
- **Key colours** (`colors`): the turn word in red (`WRONG.` #ff5b4d), numbers and the main subject in yellow
  (#ffd84a), the punchline in the sky or accent colour. At most one coloured word every few seconds.
- **Text**: typed from the script in capitals with its punctuation (`HIT...`, `RIGHT?`, `WRONG.`). Never whisper's
  spelling.

## 2. Hero words in the world (`kit.tsx` `heroWord`)
2–4 per video, only on the key word of a beat: the number, the verdict, the punchline subject.
- The word stands in the 3D scene: anchored at a world point, facing the camera horizontally, projected with an affine
  matrix from 3 projected points, depth-sorted through `sc.raw`. It gets perspective and parallax and is hidden by
  nearer things. "25" stood just behind the Empire State Building's edge.
- **Placement**: project candidate anchor points with a small node script first (print screen x/y for a grid of
  world points next to the occluder's outline), then check 2 full stills. A little occlusion sells the depth. Too much
  is unreadable, and the word must not run off the frame (the first "25" lost its "5" behind the tower, the second
  ran off the right edge).
- **Size**: letter height in world units (`size`), so that it reads at about 350–500 px tall.
- **Motion**: slams in on its spoken word (1.4 → 1.14 → 0.96 → 1), holds 0.6–1.3 s, leaves on a cut. It reacts to the
  scene: white on each flash, ink in a silhouette frame.
- **Hide the bottom caption** while a hero word is up (`Caption hide`).
- **A number with a unit** ("500 MPH", "25 MPH") is two hero words stacked: put the unit's anchor at least one full
  letter height (the number's `size` x 0.75) below the number's anchor, so the unit never overlaps the digits. Check
  both on the shots sheet; video 05 shipped with "MPH" over the bottom of "500" and "25".
- **A word on the ground** (written in the sand, burned into the floor): an affine from the projected x and z axes
  instead of x and up (video 05 `groundWord`); keep it clear of the caption, or hide the caption while it shows.
- **Ideas**: a number between buildings, a word burned into the ground as scorch marks, a word crackling inside a
  cloud, a word on a wall or sign the camera passes, a word the actor lands on.
