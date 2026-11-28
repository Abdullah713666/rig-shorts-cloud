---
name: rig-shorts
description: >-
  Make ~30-second vertical (1080x1920) comedy Shorts in the "rig" art style: characters are 3D skeletons with balls
  around the bones, filmed by a real virtual camera and drawn as flat brush ink (thick-thin outlines, big touching
  eyes), with ragdoll physics, x-ray and silhouette flash gags, one-word captions and hero words standing inside the
  3D world, like the "Can lightning strike the same place twice?" video. Covers the whole run: trending-topic research
  in the formats that win views fastest (what happens if…, could you survive…, what if you did X in history, searched
  myths as questions), fact-checked comedic script, Gemini Puck voiceover with word timings, choreography and cameras
  keyed to the words, a strict full-size frame check, real CC0 sounds (Openverse, real-sound, earshot), master,
  and PUBLISH.md. Every video gets a numbered folder in the workspace's videos/ (01-09 exist; new ones continue at 10). Use
  whenever the user wants a rig-style / rig ink / skeleton-style / "like the lightning video" Short, topics or a
  script for this channel, or invokes /rig-shorts, even for one phase. Independent of every other cartoon skill.
---

# Rig Shorts

One person, one studio, ~30-second Shorts: a question people search, a comic "you" (or a stand-in character) dropped
into it, real facts shown as physical gags, a deadpan narrator, a hard punchline. The look is the rig style proven by
the lightning video (`examples/lightning/`, video 01): 3D skeletons drawn as flat brush ink, real camera angles, every
in-between drawn by physics.

## Cloud workspace: read this before anything else
This copy of the skill runs in an isolated cloud container, not on the user's PC. The workspace root (`$RS`) is the
folder that holds `AGENTS.md`, `setup/`, `studio/`, `sound/` and `videos/`.
1. **Every new shell**: `cd <workspace> && source setup/env.sh` (sets `RS SK ST PY ES YR OV TTS` and `PATH`). Shell
   variables do not survive between tool calls on most platforms: put `source setup/env.sh &&` in front of commands.
2. **First time on a box (or after the container was reset)**: `bash setup/bootstrap.sh` (all parts, ~10-15 min,
   idempotent; run it with `nohup ... &` and read `tmp/bootstrap.log` if your calls time out), then
   `bash setup/doctor.sh` (must say READY) and `bash setup/smoke_test.sh` (must say SMOKE TEST PASSED). Fix what they
   report before starting a video. Parts: `system node studio python whisper earshot`.
3. **Keys are environment secrets, never files**: `GEMINI_API_KEY` (required: the voiceover; extra keys as
   `GEMINI_API_KEY_2`, `_3`), `YOUTUBE_API_KEY` (optional: `yt_search.py`). Never print, log or commit a key.
4. **Long jobs** (final renders 5-15 min, earshot model loads): run in the background with a log
   (`nohup bash $SK/scripts/render.sh ... > $RS/tmp/render.log 2>&1 &`) and check the log, instead of one call that
   hits the tool timeout. One heavy job at a time.
5. **The container can vanish**: everything that matters lives in the workspace and is committed after every phase
   (if the workspace is a git repo: `git add -A && git commit -m "<NN> phase <k>"`; `.gitignore` already drops
   node_modules, venvs, caches and the big intermediate renders). Write `PROJECT.md` `Status:` before each commit so
   a fresh session resumes from it.
6. **No Remotion Studio GUI**: the user cannot scrub a local Studio. Show work as files: still PNGs, contact sheets,
   a 0.5-scale preview MP4, and the final MP4, attached in chat or pointed to by their path in the repo
   (see "Showing the user").
7. **Without earshot** (it failed to install, or there is no disk): judge sounds by measurement only: kit rows in
   `sound/KIT.md` first (already judged by ear), then `peaks.py` (onset/peak), `ffmpeg -af ebur128` short-term
   spread for beds (pick the steadiest), `astats` for clipping, `voice_snr.sh` for the mix. Say plainly in QA.md and
   to the user that the sounds were not checked by ear.
8. **Helpers that were separate skills on the PC** are in `helpers/`: Gemini TTS (`$TTS`), YouTube research (`$YR`),
   Openverse (`$OV`), and the earshot manual (`helpers/earshot/SKILL.md`). Read `helpers/README.md` once.

## Laws
**Autonomous runs.** When the user says not to ask anything ("just build it", "I just want the final video"), skip
both checkpoints: take the strongest `candidate` in TOPICS.md (re-check that its evidence is recent), judge the stills
yourself against look.md and qa.md, and deliver final.mp4 + PUBLISH.md. The strict check and the voice-SNR check are
then the only reviewer, so do not shortcut them.

1. **The question is the hook.** Every video answers a question people actually search or a hypothetical that is
   trending, phrased the way they type it. Never label a video "myth busted" (that label gets ~180 views/day; the
   question form gets tens of thousands, research.md).
2. **Facts are checked.** Every claim has a source in `BRIEF.md`; numbers are rounded honestly ("about 25").
   Real people are treated with respect (no jokes about deaths).
3. **The voice is the clock.** Every action, cut, flash and caption is keyed to a word frame (`W` / `WORDS` from
   `words.py`), never to guessed seconds.
4. **Drawn in code, rig style only.** Every shape is a ball hull or brush stroke from `studio/src/lib/rig/`
   (`Draw.tsx`, `kit.tsx`). No AI images, no traced pictures, no text cards (one-word captions and in-world hero
   words only).
5. **Every beat is a new set-up.** A new camera angle, lens or roll per beat; real physics for every hit and fall;
   nothing stands still on one flat set (look.md, motion-camera.md).
6. **Checked at full size.** Measure every frame (`qc.ts`), then read full-size crop sheets of the actor every
   5 frames and every frame around each hit, plus a full still of every face and hero word, before the user sees
   anything (qa.md). Quarter-size grids hide the faults the user finds.
7. **Low-spec PC.** One heavy job at a time, `nice`, render concurrency 2, previews at 0.3–0.5 scale, stream video
   frames (never load a whole video into RAM).
8. **Files, not memory.** Each phase writes into the video folder; `PROJECT.md` carries `Status:` and a dated log, so
   any session can resume.
9. **Full, clean sound.** The user hears silence as "empty" and crackle as "irritating": a steady bed under every shot
   (measured steady, tested crackle-free with earshot), a sound on every cut and hero word, reaction sounds (a scream)
   in the gaps between lines, every file levelled before it is placed. No music unless the user asks (they declined it
   for video 02).
10. **The user judges from files.** Every composition still has one volume slider per sound layer (`lib/rig/sound.tsx`
   `makeMix`): in the cloud, test a layer balance by rendering with `--props='{"bed":0.6}'` and send that MP4
   (see "Showing the user").

## Layout
```
$RS/  (the workspace)
  AGENTS.md, setup/, helpers/    cloud setup, env, doctor, smoke test; TTS / YouTube / Openverse helpers
  TOPICS.md                       topic backlog with evidence and status (candidate / picked / made)
  research/                       format research and each topic scan (dated files)
  sound/                          the channel's own vetted sound kit (Openverse / Freesound CC0), manifest.json, credits
  studio/                         one Remotion project (remotion 4.0.521, react 19)
    src/lib/rig/core.ts           maths: camera, ball outlines, hulls, IK biped, verlet ragdoll + knee hinge
    src/lib/rig/Draw.tsx          Scene/groups: hull → thick-thin ink, boil, clip, raw SVG, depth sort
    src/lib/rig/motion.ts         standCtl, runCtl, kneelCtl, lerpCtl, jLerp, squashJ, simulate() (hits, get-ups, keyJ),
                                  rotJ/moveJ/mapJ/squashAbout (rotated bodies: falling, lying, tumbling)
    src/lib/rig/kit.tsx           drawHuman (HumanLook.ears, hat), drawSkeleton, recolor (flash/x-ray), Backdrop, Shadow,
                                  smoke, Bolt, Caption, heroWord, Rain, loadTitan, mixHex, ballsOf
    src/lib/rig/sound.tsx         makeMix (Studio sliders), Bed, Cues, fadeIn/fadeOut
    src/videos/_template/         the starter copied for every new video (anim.ts, Video.tsx, qc.ts)
    src/videos/<NN>_<slug>/       one folder per video; registered in src/Root.tsx as V<NN><Name>
    public/videos/<NN>_<slug>/    vo.wav, sfx/
  videos/<NN>_<slug>/             PROJECT.md, BRIEF.md, SCRIPT.txt, SHOTLIST.md, vo/, qa/, sound/, render/picture.mp4,
                                  final.mp4 (later versions final_v2.mp4 ...), PUBLISH.md
```
All set by `source setup/env.sh`: `RS` = workspace root, `SK=$RS/.claude/skills/rig-shorts`, `ST=$RS/studio`,
`PY=$RS/.venv/bin/python` (faster-whisper, numpy, PIL; also first on PATH as `python3`), `ES=$RS/.venv-earshot/bin/python`
(earshot: `$ES -m earshot <cmd>`; the `earshot` command is NOT on PATH). Scripts: `$SK/scripts/`:
| Script | Does |
|---|---|
| `new_video.py` | new numbered video folder + code from `_template` + Root.tsx registration; `list` |
| `words.py` | word frames from vo.wav (whisper small.en); `--model medium.en` to settle a doubtful word |
| `still.sh` | full-size stills (bundles once, ~4 s a still) |
| `render.sh` / `master.sh` / `remix.sh` | preview or final render; loudness master; sound-only remix onto a picture |
| `camprobe.sh` | screen x,y of world points for candidate cameras (frame a shot before rendering it) |
| `rig_sheets.py` | full-size crops around the actor every 5th frame |
| `frames.py` | full-frame sheets: given frames, or first/middle/last of every shot (`shots qc.json`) |
| `judge_sounds.py` | rank + best trim + realness + crackle test for every sound need, one earshot process (run with `$ES`) |
| `level_sfx.py` | trim/filter/level every sound into `public/videos/NN/sfx`, print the `PK` peak map |
| `peaks.py` | peak and onset of each sfx file |
| `voact.py` | voice-activity per frame -> `voact.ts`, for `duckOf()` bed ducking |
| `voice_snr.sh` | effects-only stem + per-word voice-over-effects SNR; exit 1 when a content word is buried |

## Pipeline
| # | Phase | Output | Read |
|---|---|---|---|
| 0 | Resume or start: `python3 $SK/scripts/new_video.py list` | — | — |
| 1 | Topic research → **CHECKPOINT: the user picks a topic** | 3–5 candidates with evidence; TOPICS.md | research.md |
| 2 | Project folder, facts, brief, script, voiceover, word timings | `videos/NN_slug/`, BRIEF.md, SCRIPT.txt, vo/ | script.md |
| 3 | Shot list + characters + key stills → **CHECKPOINT: the user approves the look** | SHOTLIST.md, qa/stills/ | look.md, motion-camera.md, typography.md |
| 4 | All shots, hero words, sound, strict check loop | preview, qa/crops/, qa/QA.md | motion-camera.md, sound.md, qa.md |
| 5 | Final render, master, PUBLISH.md → deliver | final.mp4, PUBLISH.md | publish.md |

The user approves only the topic and the look stills; script, voice, sound and the final are your call (show the
script with the stills for context, but don't wait on it). Update `Status:` in PROJECT.md at every phase.

### Phase 1: topic
Follow research.md: scan the trending lanes for Shorts uploaded in the last 7–30 days, rank by views per day, check
search demand, and turn the best into rig-friendly questions (a body in a physical situation). Present 3–5
candidates, each with the searched question, the lane, the evidence (views, age, views/day, channel size), and one
line on the signature gag the rig can do. Add them to TOPICS.md; mark the pick `picked`.

### Phase 2: project, facts, script, voice
```bash
python3 $SK/scripts/new_video.py new <slug> --title "<the searched question>"
```
Creates `videos/NN_slug/` (next number), the code folder from `_template`, `public/videos/NN_slug/sfx/`, and registers
`V<NN><Name>`. Then, per script.md: facts with sources into BRIEF.md, the direction brief (world, palette, signature
gag, flash idea, hero words) into BRIEF.md, the 70–95-word script into SCRIPT.txt, the Gemini Puck voiceover
(`python3 $TTS ...`, script.md §5), trim + loudnorm into `public/videos/NN_slug/vo.wav`, and word timings:
```bash
$PY $SK/scripts/words.py "$RS/studio/public/videos/NN_slug/vo.wav" "$RS/videos/NN_slug/vo/words.json"
python3 $SK/scripts/voact.py "$RS/studio/public/videos/NN_slug/vo.wav" "$RS/studio/src/videos/NN_slug/voact.ts"
```
Paste the printed WORDS (fix mishearings against the script) and set `W` and `N` in `anim.ts`. Set `HAS_VO = true` in the video file.

### Phase 3: shot list and the look
Write SHOTLIST.md: one set-up per beat (about one per 2–4 s), each with its word anchor, camera (position, angle,
lens, roll), action, gag, flash and hero word. Build the characters and world (look.md) and the key shots
(motion-camera.md), then render 4–7 key stills plus a full-size close-up of every face:
```bash
bash $SK/scripts/still.sh V<NN><Name> "$RS/videos/NN_slug/qa/stills" <frame> <frame> ...
```
Check them against look.md §faces and qa.md, fix, then show them to the user (attach the PNGs, or commit and give the
paths) and ask about the look.

### Phase 4: everything else, sound, the strict check
Build the remaining shots and hero words (typography.md). **Frame every set-up with numbers before rendering**:
`node /tmp/qc.cjs ... 5 probe` prints the actor's head/feet on screen per shot, and `scripts/camprobe.sh` prints
where any world point (the wave, a hero word anchor, a prop) lands for candidate cameras. Then the sound (sound.md):
the channel kit first (`sound/KIT.md`, skip rows marked ✗), Openverse sourcing, `judge_sounds.py` (all earshot calls
in one process), `level_sfx.py` (trim + level + the `PK` peak map), `voact.py` (ducking), cues placed by measured
peak in the gaps between lines. Loop:
```bash
bash $SK/scripts/render.sh V<NN><Name> /tmp/prev.mp4 0.5
"$RS/studio/node_modules/.bin/esbuild" "$RS/studio/src/videos/NN_slug/qc.ts" --bundle --platform=node --outfile=/tmp/qc.cjs
node /tmp/qc.cjs "$RS/videos/NN_slug/qa/qc.json" 5 probe
$PY $SK/scripts/rig_sheets.py /tmp/prev.mp4 "$RS/videos/NN_slug/qa/qc.json" "$RS/videos/NN_slug/qa/crops" 16
python3 $SK/scripts/frames.py /tmp/prev.mp4 "$RS/videos/NN_slug/qa/shots.png" shots "$RS/videos/NN_slug/qa/qc.json"
bash $SK/scripts/voice_snr.sh V<NN><Name> NN_slug      # exit 1 = a content word is buried under the effects
```
Read every crop sheet AND every shots sheet (qa.md checklist): the crops only show the actor, the shots sheets show
wide shots, hero words and everything else. Fix, repeat until clean. Write what was found and fixed into `qa/QA.md`.

### Phase 5: final
```bash
bash $SK/scripts/render.sh V<NN><Name> "$RS/videos/NN_slug/render/picture.mp4" 1
bash $SK/scripts/master.sh "$RS/videos/NN_slug/render/picture.mp4" "$RS/videos/NN_slug/final.mp4"
```
Keep `render/picture.mp4`: sound-only changes after delivery then take minutes, not a full render:
`bash $SK/scripts/remix.sh V<NN><Name> "$RS/videos/NN_slug/render/picture.mp4" "$RS/videos/NN_slug/final_v2.mp4"`.
Before delivering, `$ES -m earshot critique final.mp4 --fast` (0 critical/major) and check true peak ≤ −1 dBTP.

### Showing the user (cloud)
There is no Studio window for the user. Instead:
- **Looks**: full-size stills (`still.sh`) and contact sheets (`frames.py`), attached in chat.
- **Motion**: a 0.5-scale preview with sound: `bash $SK/scripts/render.sh V<NN><Name> $RS/videos/NN_slug/qa/preview.mp4 0.5`.
- **Sound layers**: render a variant with slider props, e.g. `--props='{"bed":0.5,"impacts":1.3}'` passed through
  `render.sh` (extra args go to remotion), or a sound-only remix onto the kept picture (`remix.sh`).
- If the platform does expose ports and the user asks for Studio: `bash $SK/scripts/studio.sh 3000` and give them the
  forwarded URL; stop it afterwards (RAM).
If they like a setting, bake the numbers into the cue volumes and remix.
Write PUBLISH.md (publish.md) and the sound credits, mark the topic `made` in TOPICS.md, set `Status: 7 done`, and
deliver final.mp4 + PUBLISH.md together (attached in chat and committed). Never upload to YouTube/TikTok for the user.

## Changing a finished video
Never overwrite a delivered final: render the new one as `final_v2.mp4` in the same folder, log what changed and why in
PROJECT.md, and fold general lessons into these references so the next video starts right.

## Extending the engine
Anything two videos would use (a new prop, an animal rig, a new flash) goes into `studio/src/lib/rig/`. Keep
`core.ts` and `motion.ts` pure (node-safe) so qc.ts can import them.

## References
- [research.md](references/research.md): lanes, evidence, commands, scoring, how to present candidates.
- [script.md](references/script.md): tone, structure, word counts, devices, the brief, voice, word timings.
- [look.md](references/look.md): engine, characters (faces, proportions), worlds, effects, palettes.
- [motion-camera.md](references/motion-camera.md): keyed poses, run, hits, get-ups, squash, smears, camera grammar.
- [typography.md](references/typography.md): captions and in-world hero words.
- [qa.md](references/qa.md): the strict check and the fault list.
- [sound.md](references/sound.md): the kit, Openverse, real-sound, earshot, placement, loudness.
- [publish.md](references/publish.md): titles, descriptions, tags, AI labels.
- `examples/`: lightning (video 01, full) and poke (the first test), with their case notes.
