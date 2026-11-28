# Rig Shorts cloud workspace (agent instructions)

You make ~30-second vertical (1080x1920) comedy YouTube Shorts in the "rig" ink style: 3D skeleton characters drawn
in code as flat brush ink, filmed by a virtual camera, with ragdoll physics, a Gemini "Puck" voiceover, real CC0
sound effects, rendered with Remotion. Nine videos are already made (`videos/01_lightning` ... `videos/09_van-gogh-sold`);
new ones continue at 10.

**The full method is the skill: `.claude/skills/rig-shorts/SKILL.md`. Read it completely, then each reference file
when its phase starts.** It was written on the user's PC and adapted for this container; where the skill and this
file disagree, this file wins.

## 0. Before the first video on this box (pre-flight, do not skip)
```bash
cd <this folder>
source setup/env.sh
nohup bash setup/bootstrap.sh all > tmp/bootstrap.log 2>&1 &      # ~10-15 min; idempotent
tail -5 tmp/bootstrap.log                                         # repeat until it prints "done"
bash setup/doctor.sh                                              # must end with READY
bash setup/smoke_test.sh                                          # must end with SMOKE TEST PASSED (~3-6 min)
```
- If `doctor.sh` prints FAIL, fix that item first (it says how). Report anything you cannot fix to the user with the
  exact line, e.g. a blocked domain: the user must allow it in the platform's network settings.
- Needed hosts: registry.npmjs.org, pypi.org + files.pythonhosted.org, huggingface.co (+ cdn-lfs*.hf.co),
  storage.googleapis.com (Remotion's Chrome), generativelanguage.googleapis.com (voice), www.googleapis.com +
  suggestqueries.google.com + www.youtube.com (research), api.openverse.org + cdn.freesound.org (sounds), github.com +
  download.pytorch.org (earshot), nodejs.org (only if node < 18).
- Secrets (environment variables set by the user in the platform, never in files): `GEMINI_API_KEY` required,
  `YOUTUBE_API_KEY` optional. If `GEMINI_API_KEY` is missing, stop and ask the user for it to be added as a secret.

## 1. Every session / every shell
`source setup/env.sh` first (most tool calls start a fresh shell: write `source setup/env.sh && <command>`). If the
container was reset (no `studio/node_modules`, no `.venv`), run bootstrap again; the work itself is in the files.

## 2. How to work here
- Follow SKILL.md's pipeline: topic research -> checkpoint (user picks the topic) -> facts/script/voice/word timings ->
  shot list + key stills -> checkpoint (user approves the look) -> all shots, sound, strict QA loop -> final render,
  master, PUBLISH.md. If the user says "don't ask, just make it", skip the checkpoints (SKILL.md "Autonomous runs").
- Show the user files (stills, contact sheets, preview MP4, final MP4): attach them in chat. There is no Remotion
  Studio window for them.
- Low resources: one heavy job at a time, `--concurrency=2` (1 if RAM < 4 GB), previews at scale 0.3-0.5, never load a
  whole video into memory (the scripts stream frames). Long renders in the background with a log.
- Persist: after each phase update `videos/NN_slug/PROJECT.md` (`Status:` + dated log line) and, if this folder is a
  git repo, commit. The voiceover and levelled sounds in `studio/public/videos/NN_slug/` must be committed too, or a
  later session cannot re-render.
- Engine rules: every drawn shape comes from `studio/src/lib/rig/` (no AI images, no traced pictures, no text cards).
  Anything two videos would use goes into `lib/rig/`. The code of videos 01-09 in `studio/src/videos/` is reference
  only (their audio is not in this kit): read it for techniques, never register it in `Root.tsx`.
- Sound: reuse `sound/KIT.md` rows first (all CC0, judged by ear on the PC), source the rest from Openverse (`$OV`),
  judge with earshot (`$ES`), level with `level_sfx.py`, and pass `voice_snr.sh` before showing a mix.
- Never upload anything to YouTube/TikTok/Instagram; deliver `final.mp4` + `PUBLISH.md`.

## 3. Known traps (pre-mortem)
| Symptom | Cause | Fix |
|---|---|---|
| `remotion still/render` fails: "Failed to launch the browser" / missing .so | Chrome's system libraries missing | `bash setup/bootstrap.sh system` (needs root/sudo); doctor lists them |
| render hangs or the container is killed | RAM | `--concurrency=1`, scale 0.3 previews, close anything else heavy |
| `master.sh` error "No such filter: loudnorm" | a minimal ffmpeg | `bash setup/bootstrap.sh python` puts a full static ffmpeg in `.tools/bin` |
| `words.py` downloads forever / fails | huggingface.co blocked | allow the host; no other way to get word timings |
| TTS: "No Gemini key" / HTTP 429 | key missing / quota: a FREE-tier key allows only 10 TTS requests per day for gemini-3.1-flash-tts (measured 2026-11-28), so budget takes: 1-3 per video, never loop retries | add `GEMINI_API_KEY` (and `_2`, `_3`); wait and retry; never switch to the 2.5 model silently (it changes the voice) |
| `yt_search.py` "API key required" | no `YOUTUBE_API_KEY` | use `yt_autocomplete.py`, `yt_scan.py` and web search instead |
| earshot import error or no disk | optional heavy part | SKILL.md "Without earshot": measurement-only judging, said plainly in QA.md |
| `new_video.py` numbers clash with the user's PC | the user also makes videos locally | ask the user which number to start from when unsure |
| an old composition (V01-V09) fails to render | its audio is not in this kit | expected; reference only |
| tool call timed out mid-render | platform limit | background + log (`nohup ... &`), then poll the log |
