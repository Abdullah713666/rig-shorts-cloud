# Sound

Voice + real recorded sound effects + a quiet ambience bed. No music unless the user asks. Every effect is a real
recording (Openverse / Freesound, CC0 first), judged by ear with earshot before it is used.

## 1. The channel kit (`$RS/sound/`)
- One folder per category (`impacts/`, `whooshes/`, `weather/`, `body/` for thuds, grunts and scrapes,
  `electric/`, `ambience/`, `comedy/` for pops, boings and dings), each with the Openverse `manifest.json` (source,
  author, licence, hash).
- `sound/KIT.md` lists every vetted file: what it is, its trim (start / end), its peak (from `peaks.py`), the earshot
  realness verdict, and the videos that used it.
- **Reuse the kit first.** Source only what is missing, and add every new vetted file to the kit.

## 2. Sourcing (Openverse helper: `$OV`, manual in `$RS/helpers/openverse/SKILL.md`)
```bash
python3 -I $OV search audio "thunder crack close" --source freesound --max-dur 10          # look first
python3 -I $OV fetch audio --needs needs.json --source freesound --out "$RS/sound/<category>" # downloads + checks each licence
```
- `needs.json`: `[{"need": "body thud on grass", "query": "body fall grass thud", "n": 4, "max_dur": 4}]`.
- Licence `cc0` by default (no credit needed); `attribution` (CC BY) is fine when credited in PUBLISH.md. Never
  `nc` (the channel may be monetized).
- Openverse is an index: `ov.py check manifest.json` before publishing, because licences change.
- (On the PC a separate real-sound skill existed for big sound designs; it is not needed for a 30 s Short.)

## 3. Judging (earshot, manual in `$RS/helpers/earshot/SKILL.md`): never pick a sound by its title
`judge_sounds.py spec.json` (run with `$ES`) does the rank / find / realness / crackle steps below for every need in
one process. The single commands, for one-off checks (`$ES -m earshot ...`):
```bash
earshot rank "a single close thunder crack" "$RS/sound/weather/" --top 5      # shortlist
earshot find best.ogg "the crack itself, no rumble tail" --top 3              # the best moment as a trim
earshot realness best.ogg --start 0.20 --end 1.40                             # does it read as a real recording?
```
In the cloud `earshot` = `$ES -m earshot` (models load ~20-60 s per process: batch calls in judge_sounds.py). After
the mix: `$ES -m earshot critique final.mp4 --fast` and `$ES -m earshot timeline` to hear that cues land on the picture.

## 4. Placement
`level_sfx.py spec.json` does the trimming and levelling and prints the `PK` peak map; `voact.py` writes the ducking
array. Openverse misses some wordings ("big wave crash", "huge splash", "beach crowd" found nothing): retry with
plainer words ("waves crashing", "water drain").
- Convert each chosen trim to 48 kHz WAV into `studio/public/videos/NN_slug/sfx/`.
- `python3 $SK/scripts/peaks.py studio/public/videos/NN_slug/sfx/` gives each file's peak (s). Place the cue so the
  PEAK lands on the event frame: `<Sequence from={frame - peak*30}><Audio src=... volume=.../></Sequence>`
  (the `CUES` list: `[frame, file, peak s, volume, slider layer, max frames?]`, drawn by `<Cues>` from
  `lib/rig/sound.tsx`; beds with `<Bed>` and a volume function of the frame).
- Event frames come from the choreography: hits (`FLASHES`), landings (`sim.landings`), word frames (`W`).
  Never guess a time.
- Typical layering per hit: the crack/zap at the hit (−9 frames for a zap with a long attack), thunder or boom −8,
  sizzle +3, a thud on each detected landing. Whooshes on cuts and throws, a pop on each thumbs-up or comedy beat.
- Ambience bed (rain, wind, city) under everything at 0.2–0.3 volume, looped by Sequences of the file's length.
- Voice at 1.0. Effects sit under the voice: no effect peak on a spoken word that carries the joke. Duck or move it.

## 5. Loudness
`master.sh` → about −15 LUFS integrated (loudnorm to −14, then the safety limiter takes ~1 dB), true peak ≤ −2 dBTP.
Remotion's own mix can peak above 0 dBTP, so always master. Then `$ES -m earshot critique final.mp4 --fast`: 0 critical
and 0 major. "Too many salient hits" there usually means the pops and cut swooshes are 3 dB too hot.

## 6. Lessons from video 02
- In shell loops over a list, call `ffmpeg -nostdin` (ffmpeg eats the loop's stdin and mangles the next lines).
- Run all earshot judging in one Python process (`from earshot import api`: rank, find, realness) so the models load once.
- Wind beds can follow the story with a volume function (`volume={(fr) => ...}`): rising while speeding up, steady after.
- **Level every file before placing it** (one-shots to -3 dBFS peak, beds to -20 LUFS with loudnorm); Freesound files
  vary by 40 dB, so a volume of 0.3 means nothing until they are levelled. Video 02's first night wind and ticks were
  inaudible.
- **The falling / travelling bed must be steady**: measure short-term loudness (ebur128 S) and pick the file with the
  smallest spread (the steady air rush was ±0.4 dB; the "wind howl" swung 47 dB and left holes). Put gusts on top.
- **Fill every beat**: a bed under every shot, a swoosh on every cut, a pop on every hero word, a reaction sound
  (scream, boing) in the gaps between lines. The user hears silence as "empty". A scream goes in a gap of the narration,
  fading as the actor falls away; never a scream for a real person in a real tragedy.
- **Test every bed for crackle before using it**: `api.match(bed, 'crackling static noise like rain or frying',
  alts=['wind blowing'])` must give the wind >90 %. "Wind noise microphone" recordings crackle (wind on the mic, not
  air), and quiet files levelled up by 20 dB bring their grit with them. A low-pass (3-5 kHz) softens a distant wind.
- **Give the user volume sliders**: a zod schema on the composition (one `z.number().min(0).max(2).step(0.05)` per
  layer, multiplied into every `volume`) lets them solo and judge each layer in Remotion Studio.

## 7. Lessons from video 05 (tsunami): measure that the voice stays on top
- The user's rule: effects must never bury the narrator. Measure it, don't guess: render the effects-only stem
  (`remotion render <index> V<NN> stem.wav --codec=wav --props='{"voice":0}'`, ~30 s, no frames rendered) and run
  `python3 $SK/scripts/voice_snr.py stem.wav public/videos/NN/vo.wav src/videos/NN/anim.ts`. The first pass of 05 was
  median 8.6 dB (beds at 0.5-0.85 and long crashes over words); the fix brought it to 19.7 dB.
- Duck every bed under the voice: a per-frame voice-activity array from vo.wav (`voact.ts`, RMS > -38 dB, ±3 frames)
  and `volume *= 1 - 0.55 * mean(activity over ±4 frames)`.
- Put big hits in the gaps between lines, and cut long one-shots short (a 0.7 s crash, not a 4 s one): a crash's
  tail masks the next sentence. Check where a file's sound actually starts (peaks.py onset): a cue whose first 0.4 s
  is silence lands late.
