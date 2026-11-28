# Handing rig-shorts to a cloud agent (read this yourself, then give the agent the files)

This folder is a complete, self-contained copy of the rig-shorts setup: the skill (adapted for a cloud box), the
Remotion studio and the rig engine, the 9 finished videos' code and notes as references, the vetted CC0 sound kit,
the helper tools (Gemini TTS, YouTube research, Openverse), and scripts that install everything on an empty Linux
container, check it, and test it end to end.

Nothing in it runs on your PC. Nothing in it contains your API keys (they were removed from the helper scripts).

## What you give the agent

**Option A: GitHub repo (best, for Claude Code on the web or any agent that clones repos).**
Push this folder as a private repo and open the agent on it. Claude Code finds the skill by itself
(`.claude/skills/rig-shorts/`) and reads `CLAUDE.md`. Other agents (Codex and similar) read `AGENTS.md`. Each video's
work gets committed, so nothing is lost when the container resets.

**Option B: file upload (any web agent with a sandbox).** Upload:
- `rig-shorts-cloud-core.zip` (code, skill, docs: small)
- the sound kit: `rig-shorts-cloud-sound.zip` (78 MB), or, if the upload limit is small, the 4 parts in
  `rig-shorts-cloud-sound-parts/` (`.part-00` ... `.part-03`, 24 MB each; the agent rebuilds the zip with
  `cat rig-shorts-cloud-sound.zip.part-* > rig-shorts-cloud-sound.zip`).
  Both zips unpack into the same `rig-shorts-cloud/` folder: `unzip -o core.zip && unzip -o sound.zip`.
  The sound kit is optional: the agent can source every sound fresh from Openverse, it just takes longer.
Download `final.mp4` and `PUBLISH.md` from the agent at the end: an upload-only sandbox is usually wiped after the chat.

## Secrets to add in the agent's settings (environment variables, never pasted into files or chat history if avoidable)
| Name | Needed? | What |
|---|---|---|
| `GEMINI_API_KEY` | **yes** | a Google AI Studio key (voiceover). Free tier = only **10 TTS requests per day** per key (one of yours was already used up today), so add `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3` ... for failover, or use a billed key |
| `YOUTUBE_API_KEY` | recommended | YouTube Data API v3 key (topic research with real view counts) |

Your old keys were hard-coded in the PC's helper scripts; this kit reads them only from these variables. If the
platform has no secrets panel, paste the key into the agent's own environment settings, not into the chat.

## Network the agent needs
The container must be allowed to reach: registry.npmjs.org, pypi.org, files.pythonhosted.org, huggingface.co,
storage.googleapis.com, generativelanguage.googleapis.com, www.googleapis.com, suggestqueries.google.com,
www.youtube.com, api.openverse.org, cdn.freesound.org, github.com, download.pytorch.org (nodejs.org if its Node is
older than 18). On a "restricted network" setting the install or the voiceover fails: choose full network access or
add these hosts. `setup/doctor.sh` tests every one and says which is blocked.

## Box size
About 5 GB disk after setup (node packages 1.2 GB, Chrome 0.3 GB, whisper 0.5 GB, earshot + torch + models ~3 GB)
plus renders. 4 GB RAM or more is comfortable; under 4 GB it still works with concurrency 1. Your 19 GB disk is enough.

## The prompt to paste to the agent (first message)
```
You're going to make vertical comedy YouTube Shorts in my "rig" ink style, with the rig-shorts skill that's in this
workspace. Everything you need is here; nothing is installed yet.

1. Read AGENTS.md, then .claude/skills/rig-shorts/SKILL.md completely.
2. Set up the box: source setup/env.sh, run setup/bootstrap.sh all in the background with a log, then
   setup/doctor.sh (it has to say READY) and setup/smoke_test.sh (it has to say SMOKE TEST PASSED). Fix whatever
   they report. If a host is blocked or a key is missing, tell me exactly which one and stop.
3. Then start video 10 following the skill: topic research first, and give me 3-5 topic candidates with evidence.
   Show me the key stills before you build the whole video. Attach files (stills, previews, final.mp4, PUBLISH.md)
   in the chat, and commit after every phase if this is a git repo.
Don't upload anything to YouTube.
```
For a hands-off run, replace step 3 with: "Then make video 10 from start to finish without asking me anything (the
skill's 'Autonomous runs' rule): pick the strongest topic yourself and deliver final.mp4 + PUBLISH.md."

## What is in here
| Path | What |
|---|---|
| `AGENTS.md` / `CLAUDE.md` | the agent's entry point: setup, rules for the cloud, known traps |
| `.claude/skills/rig-shorts/` | the skill: SKILL.md, references/ (research, script, look, motion, typography, QA, sound, publish), scripts/, examples/ |
| `setup/` | `env.sh` (paths), `bootstrap.sh` (installs everything), `doctor.sh` (health + network check), `smoke_test.sh` (whole tool chain once) |
| `studio/` | the Remotion project (4.0.521, React 19): `src/lib/rig/` engine, `src/videos/_template/`, videos 01-09 code (reference only), Titan One and other fonts |
| `videos/01..09/` | each finished video's PROJECT, BRIEF, SCRIPT, SHOTLIST, QA and PUBLISH notes (so numbering continues at 10 and topics aren't repeated) |
| `TOPICS.md`, `research/` | topic backlog and past research |
| `sound/` | the vetted CC0 kit (`KIT.md` + Openverse manifests + the files) |
| `helpers/` | Gemini TTS, YouTube research, Openverse, earshot manual (`helpers/README.md`) |

## Differences from the PC version
- No Remotion Studio window: the agent shows you stills, sheets and preview MP4s instead (slider mixes are rendered
  as variants on request).
- Paths are relative to the workspace (`$RS`), not `~/Desktop/Rig Shorts`.
- TTS uses the 3.1 model only; it never falls back to 2.5 (different voice) unless told to with `ALLOW_TTS_FALLBACK=1`.
- If earshot can't be installed, the agent judges sounds by measurement and says so.
- If you keep making videos on the PC too, tell the agent which number to use so the folders don't clash.
