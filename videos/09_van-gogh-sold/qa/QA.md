# QA: video 09 (How many paintings did Van Gogh sell while he was alive?)
Autonomous run: these checks stand in for the user's review.

## 2026-11-22 stills pass 1-2 (full-size stills of every set-up)
- Hat band drawn as a stroke across the crown read as a "V" on the forehead -> removed.
- Chestnut blossoms read as eggs (inked ovals) -> small inkless clusters, twice as many.
- A1: painting cut at the left edge, auctioneer tiny -> camera pulled back and centred.
- B2: back of Vincent's head filled the frame, a bald skin-coloured back of head -> camera over his right shoulder; the hair ball now sorts in front when seen from behind.
- C5: easel back covered the coins -> camera from the left.
- F3: back of his body, then the easel back blocked him -> worm's-eye from the front-right.
- "860" lost behind the top of the tower; "136 YEARS" behind his hat -> anchors moved.
## Preview pass (half size: 11 crop sheets, 4 shots sheets)
- B2 head cut at the right edge -> camera further back.
- C3 easel back covered the held canvas -> camera from the left.
- D2: "860" off the top on the crane's first frames -> crane starts higher.
- E1: the envelope flew in from the window behind him, hidden by his body -> it now comes through the open door in front of him; he turns to it; camera front-right.
- E2: lying body at the frame edge -> camera moved.
- Profile face lost the beard (sorted behind the head) -> beard depth capped in front of the head.
- qc: 0 faults except "caption over the face" 489-512, a false positive (the caption is hidden while 860 is up).
## Sound
- Field bed candidate (cicadas, 482264) failed the crackle test (42 % "distorted microphone noise") -> kit birds bed instead.
- Voice SNR pass 1: HUNDREDS 1.6 dB (cut swoosh + bird tail), HIS 0.3 dB (tower crash + thud + coins on "his bills"), 136 -2.6 dB (whoosh + boom + pop), EARLY 3.7 dB (applause) -> crash moved into the gap after BILLS, bird capped, cut swooshes dropped at 183/858, time-jump hits cut down, applause after the last word.
- Pass 2: median 32.0 dB, min 10.3 dB, no word under 10 dB.
