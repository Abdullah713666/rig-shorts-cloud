# 02 What happens if you fall out of a plane without a parachute?

Status: 7 done (final_v3.mp4 is the delivered final + PUBLISH.md)
Composition: V02NoParachute
Code: studio/src/videos/02_no-parachute/
Assets: studio/public/videos/02_no-parachute/

## Log
- 2026-11-13: project created
- 2026-11-13: topic picked (02a). Facts checked, BRIEF.md, SCRIPT.txt (93 words). Voice take1 (Puck), vo.wav 32.3 s, words.json.
- 2026-11-13: SHOTLIST.md (15 set-ups). Built anim.ts + V02NoParachute.tsx: sky world with plane, puffs, deck, speed lines,
  wind wall; low farmland; night sky + forest with pines, ragdoll through 3 branches (landing f826), crater, snow clump.
  Engine: motion.ts keyJ option + mapJ/rotJ/moveJ/squashAbout; kit.tsx far ear now drawn behind the head.
  Still fixes: G/I hero placement by probe, front-below arch camera, pine tiers + no snow caps from below, crater instead
  of rim balls, mounds kept away from the landing.
- 2026-11-13: look approved (user spotted the goggles over the eyes and the hairline pine edges: fixed). Strict check, sound,
  final render, master (-15.0 LUFS, -1.5 dBTP), PUBLISH.md. Delivered final.mp4.
- 2026-11-13: final_v2.mp4 (sound pass, picture unchanged). User: sound felt empty, wanted a constant subtle falling wind
  and a scream. Found: the sky wind was a gusty howl swinging -65..-18 LUFS, the night wind and ticks ~25 dB under the
  voice, most cuts silent. Now: steady air-rush bed (Freesound 97605, ±0.4 dB) through every fall, gusts on top, jet at
  the door, scream as he tumbles away (in the gap after "parachute?"), swooshes on cuts, pops on hero words, boing on
  "back", audible ticks, needle rustle on branch snaps, owl, falling whistle on the clump. All files levelled first.
  -15.3 LUFS, -1.5 dBTP; earshot: 0 critical/major, cuts 83 % within 100 ms.
- 2026-11-13: final_v3.mp4 (sound only). User heard an irritating crackle "like rain". earshot: the v2 air bed (97605,
  "wind noise microphone") read as gravel/crackling fire at 9 onsets/s; the night wind (344975, then 620454 boosted
  +20 dB) read as heavy rain. Replaced: sky bed = cold wind 216608 (smooth >99 %), night = howl 521696 20-33.5 s
  low-passed 3.5 kHz. Remaining "crackle" readings come from the TTS voice itself (34-36 % on vo.wav alone).
  Ticks lowered to 0.4. Composition now has per-layer volume sliders (zod schema) for Remotion Studio.
- 2026-11-13: user approved v3 as is after viewing in Remotion Studio; no music. final_v3.mp4 = the current composition (picture from the full render, audio rendered from the same code with default mix).
