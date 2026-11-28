# QA log: 06 jump-out-of-car (2026-11-19)

## Pass 1 (stills, full size)
- Skyline built as flat billboards: first version put walls edge-on to the camera (huge coloured slabs at A, D, H).
- Cars sorted over the actor when he stood next to them (the car body z bias was applied always): now only when he is inside the car's footprint.
- Crash (C4) was 14 m from the walker, off frame: cops re-timed so it happens 4.6 m from him and he turns his back to it.
- Hero words: GTA 6, 3 and 60 MPH re-anchored with numbers (probe script), the trophy moved off his head, ASPHALT narrowed to fit the road.

## Pass 2 (preview, shots sheets + 190-frame crop sheets)
- Head smear on fast frames made a "bald dome" in the falls and the skid, an elongated head at the leap: smear switched off everywhere.
- The camera in G2 followed a smoothed copy of the actor across the cut (a frame from the tower) and lost him at 386-388: follow() now clamps to the shot.
- Dust puffs read as grey rocks (seen from above especially): smaller, paler, thin ink.
- Leap pose had a fist in front of the face: arms now reach forward.
- qc.ts: no faults (head off frame, knee, hand in torso, caption over face) on any frame.

## Sound
- Voice-over-effects SNR (voice_snr.sh): median 23.2 dB. Fixed buried words by moving or shortening: JUMP (cut swoosh softened), AWAY. (crash moved after the word, steps removed), YOU (skid sounds moved after LAND.), WINS./USE (cheer dropped, bed faded in), STOPS. (brake and clunk shortened). Function words THE/IN stay under 10 dB (short words).
