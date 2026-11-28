# source setup/env.sh   (every new shell / session, before any rig-shorts command)
# Sets the variables every rig-shorts doc and script uses. Works wherever the workspace was unpacked.
_here="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")/.." && pwd)"
export RS="${RS:-$_here}"                         # workspace root (this folder)
export SK="$RS/.claude/skills/rig-shorts"         # the skill: SKILL.md, references/, scripts/
export ST="$RS/studio"                            # the Remotion project
export PY="$RS/.venv/bin/python"                  # numpy, pillow, faster-whisper
export ES="$RS/.venv-earshot/bin/python"          # earshot (run as: $ES -m earshot <cmd>)
export YR="$RS/helpers/youtube-researcher"        # yt_search.py, yt_autocomplete.py, yt_scan.py
export OV="$RS/helpers/openverse/ov.py"           # Openverse search / fetch / licence check
export TTS="$RS/helpers/google-tts/generate_speech.py"
# the workspace's own node / ffmpeg fallbacks (bootstrap puts them here only when the system has none) and the venv
export PATH="$RS/.tools/node/bin:$RS/.tools/bin:$RS/.venv/bin:$PATH"
export EARSHOT_THREADS="${EARSHOT_THREADS:-2}"
export REMOTION_CONCURRENCY="${REMOTION_CONCURRENCY:-2}"
mkdir -p "$RS/tmp"
unset _here
export NODE_OPTIONS="${NODE_OPTIONS:+$NODE_OPTIONS }--dns-result-order=ipv4first"
