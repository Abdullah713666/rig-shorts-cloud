#!/usr/bin/env bash
# doctor.sh [--no-net]: is this box ready for rig-shorts? PASS / WARN / FAIL per item, exit 1 on any FAIL.
# Never prints a key, only whether it is set.
main() {  # whole body in a function: bash then reads it fully first, so editing this file mid-run is safe
RS="$(cd "$(dirname "$0")/.." && pwd)"; export RS
source "$RS/setup/env.sh"
F=0; W=0
ok()   { printf '  \033[32mPASS\033[0m %s\n' "$*"; }
wa()   { printf '  \033[33mWARN\033[0m %s\n' "$*"; W=$((W+1)); }
no()   { printf '  \033[31mFAIL\033[0m %s\n' "$*"; F=$((F+1)); }

echo "== machine"
c=$(nproc 2>/dev/null); m=$(awk '/MemTotal/{printf "%.1f", $2/1048576}' /proc/meminfo); d=$(df -Pk "$RS" | awk 'NR==2{printf "%.1f", $4/1048576}')
echo "  cpus $c, ram ${m} GB, free disk ${d} GB"
awk -v d="$d" 'BEGIN{exit !(d>=6)}' && ok "disk >= 6 GB free" || no "less than 6 GB free disk (need ~5 GB for tools + models + renders)"
awk -v m="$m" 'BEGIN{exit !(m>=3.5)}' && ok "ram >= 3.5 GB" || wa "under 3.5 GB RAM: render with --concurrency=1 and scale 0.3 previews"

echo "== tools"
v=$(node -v 2>/dev/null); [ -n "$v" ] && [ "$(echo "$v" | sed 's/^v//; s/\..*//')" -ge 18 ] && ok "node $v" || no "node >= 18 missing (bootstrap.sh node)"
[ -x "$ST/node_modules/.bin/remotion" ] && ok "remotion $(cd "$ST" && node -p "require('remotion/package.json').version" 2>/dev/null)" || no "studio/node_modules missing (bootstrap.sh studio)"
[ -x "$ST/node_modules/.bin/esbuild" ] && ok "esbuild" || no "esbuild missing (qc.ts and camprobe need it)"
ls "$ST/node_modules/.remotion/chrome-headless-shell" >/dev/null 2>&1 && ok "Remotion headless Chrome downloaded" || wa "headless Chrome not found in node_modules/.remotion (first render downloads it; bootstrap.sh studio runs 'remotion browser ensure')"
for b in ffmpeg ffprobe; do command -v $b >/dev/null && ok "$b ($(command -v $b))" || no "$b missing"; done
if command -v ffmpeg >/dev/null; then
  fl=$(ffmpeg -hide_banner -filters 2>/dev/null)
  for x in loudnorm ebur128 alimiter volumedetect silenceremove afade aresample lowpass; do echo "$fl" | grep -qw "$x" || no "ffmpeg lacks the $x filter (install a full ffmpeg: apt-get install ffmpeg)"; done
  ffmpeg -hide_banner -decoders 2>/dev/null | grep -qw mp3 && ok "ffmpeg filters + mp3 decoder" || no "ffmpeg cannot decode mp3 (the sound kit is mp3)"
fi
command -v python3 >/dev/null && ok "python3 $(python3 -V 2>&1 | cut -d' ' -f2)" || no "python3 missing"
if [ -x "$PY" ]; then
  "$PY" -c "import numpy, PIL, faster_whisper" 2>/dev/null && ok ".venv: numpy, pillow, faster-whisper" || no ".venv lacks numpy/pillow/faster-whisper (bootstrap.sh python)"
  "$PY" - <<'EOF' 2>/dev/null && ok "whisper small.en cached" || wa "whisper small.en not cached yet (bootstrap.sh whisper; else downloaded on first words.py)"
from faster_whisper.utils import download_model
download_model("small.en", local_files_only=True)
EOF
else no ".venv missing (bootstrap.sh python)"; fi
if [ -x "$ES" ] && "$ES" -c "import earshot" 2>/dev/null; then ok "earshot importable ($ES)"; else wa "earshot not installed: sound judging falls back to measurements only (SKILL.md 'Without earshot')"; fi

echo "== keys (values never printed)"
[ -n "${GEMINI_API_KEY:-}${GOOGLE_API_KEY:-}" ] && ok "GEMINI_API_KEY set" || no "GEMINI_API_KEY not set: no voiceover possible (Google AI Studio key, as a secret env var)"
[ -n "${YOUTUBE_API_KEY:-}" ] && ok "YOUTUBE_API_KEY set" || wa "YOUTUBE_API_KEY not set: yt_search.py won't work; use yt_scan.py / yt_autocomplete.py / web search for topic research"
[ -n "${OPENVERSE_CLIENT_ID:-}" ] && ok "OPENVERSE credentials set" || ok "Openverse anonymous (fine; lower rate limit)"

if [ "${1:-}" != "--no-net" ]; then
  echo "== network (HTTPS reachability; any HTTP answer counts)"
  chk() { code=$(curl -s -o /dev/null -m 10 -w '%{http_code}' "$2" 2>/dev/null); if [ "$code" != "000" ]; then ok "$1 ($code)"; else $3 "$1 unreachable: $4"; fi; }
  chk registry.npmjs.org     https://registry.npmjs.org/remotion               no "npm installs"
  chk pypi.org               https://pypi.org/simple/numpy/                    no "pip installs"
  chk huggingface.co         https://huggingface.co/api/models/Systran/faster-whisper-small.en wa "whisper/earshot model downloads"
  chk storage.googleapis.com https://storage.googleapis.com/                   wa "Remotion's Chrome download"
  chk generativelanguage     https://generativelanguage.googleapis.com/        no "Gemini TTS voiceover"
  chk youtube-data-api       https://www.googleapis.com/youtube/v3/            wa "yt_search.py research"
  chk suggestqueries.google  "https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=test" wa "yt_autocomplete.py"
  chk www.youtube.com        https://www.youtube.com/                          wa "yt_scan.py"
  chk api.openverse.org      https://api.openverse.org/v1/                     wa "sound sourcing (the kit in sound/ still works)"
  chk cdn.freesound.org      https://cdn.freesound.org/                        wa "downloading Openverse audio files"
  chk github.com             https://github.com/Leonxlnx/earshot               wa "earshot install"
  chk download.pytorch.org   https://download.pytorch.org/whl/cpu/             wa "earshot's CPU torch"
fi

echo; [ $F = 0 ] && echo "READY ($W warnings)" || echo "NOT READY: $F failures, $W warnings"
[ $F = 0 ] || return 1
}
main "$@"
