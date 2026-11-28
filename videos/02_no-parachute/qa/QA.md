# QA: 02 no-parachute

## Pass 1 (2026-11-13): look stills
- Far ear drawn over the face (bump beside the eye): kit.tsx now draws the far ear behind the head (all videos).
- "120" and "2½" ran off the frame: placed by projecting candidate anchors (probe), then stills.
- Pine tiers read as flat pentagons from below: drooping irregular skirts, snow caps only when seen from above.
- Snow rim balls hid his legs: replaced by a flat crater; ground mounds kept away from the landing.
- User: goggles over the eyes read as odd lids; hairline pine-layer edges ran through his head. Fixed: goggles on the
  helmet brow, alternating tier shades, ears hidden under the flaps (HumanLook.ears = false).

## Pass 2: qc.ts (no faults; landing f826) + 13 crop sheets
- 170-205 chest over the chin (leaning back): leans toward the camera instead.
- 0-30 wind streaks across the face: kept above and below the body.
- 245-260 near arm over the cheek: arch hands wider.
- 565-590 hands-behind-head read as a hand over the eye: hands moved behind the skull.
- 830-845 the poof read as snowballs/eggs: small spray flakes + soft puffs; the white cover mound removed.
- 845-856 caption over the face: caption moved to y 560 there.
- 937+ goggles floating over the snow clump: hidden once the clump lands.

## Sound
earshot critique --fast: 0 critical, 0 major; minor: near mono, thin sub, mids (voice-led, no music: accepted).
The cut at 0:05.60 ("right?") has no sound: a deliberate stop.
Master: loudnorm alone gave +0.8 dBTP after AAC; master.sh now limits (-15.0 LUFS, -1.5 dBTP).

## Sound pass 2 (final_v2, user feedback: "empty", wants constant subtle falling wind + a scream)
- Measured: sky wind gusty (-65..-18 LUFS momentary), night wind -31.5 and ticks -44.7 LUFS before volume: inaudible.
- Fixed: every file levelled (one-shots -3 dBFS peak, beds -20 LUFS); steady air-rush bed under every fall; extra cues.
- earshot: 0 critical/major; low-end share -26.6 -> -18.1 dB; cuts with a hit 72 % -> 83 % within 100 ms.
