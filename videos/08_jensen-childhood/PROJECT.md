# 08 What if you got Jensen Huang's childhood?

Status: 7 done (final.mp4 + PUBLISH.md)
Composition: V08JensenChildhood
Code: studio/src/videos/08_jensen-childhood/
Assets: studio/public/videos/08_jensen-childhood/

## Log
- 2026-11-21: project created
- 2026-11-21: topic 08a picked by the user; user asked to add the current news (Huang left Nvidia ~12 Nov 2026): open and close on him leaving, scandal never mentioned.
- 2026-11-21: script 92 words; Puck take 2 at atempo 1.1 = 32.1 s (take 1 was 42.6 s, too slow). Whisper hears "Huang" as "Wong" (his own pronunciation): fine.
- 2026-11-21: 27 set-ups, 5 sets, 3 characters. Engine: lib/rig/world.tsx drawScaled/viewFrom/unscale (draw a rig at another size by moving the camera; kid 0.78, roommate 1.1).
- 2026-11-21: stills pass 1-3: fixed fringe over the eyes, sign off frame, bucket blob, kid's back hiding the roommate/book, plant over the face, book plates hiding the kid's face on the bench. qc: 0 faults.
- 2026-11-21: look approved by the user. Strict check on the half-size preview (13 crop sheets, 5 shots sheets): fixed C2 post occlusion, D3 framing, F3/F4 faces hidden, H2 box off frame; every set-up now pushes in. Details in qa/QA.md.
- 2026-11-21: sound: Openverse CC0 (sound/v08) + kit; beds lobby murmur / birds / bathroom hum / birds through the window, all crackle-tested. Voice SNR median 32.0 dB, min 11.2 dB.
- 2026-11-21: final.mp4 33.1 s, -14.5 LUFS, -2.2 dBTP. earshot critique: no music (channel rule, by choice) and salient-hit density 1.88/s, which is the narrator's own pace (voice alone 1.81/s); pops and swooshes already softened 3 dB. render/picture.mp4 kept for sound-only remixes.
