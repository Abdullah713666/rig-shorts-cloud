#!/usr/bin/env bash
# bootstrap.sh [all|system|node|studio|python|whisper|earshot]   (default: all)
# Installs everything rig-shorts needs on a fresh Linux box (Debian/Ubuntu; root or sudo for system packages).
# Idempotent: safe to run again; finished parts are skipped. Log: $RS/tmp/bootstrap.log
# Long steps (npm install ~2-4 min, torch + earshot models ~5-10 min): run it in the background if your tool calls
# time out:  nohup bash setup/bootstrap.sh all > tmp/bootstrap.log 2>&1 &   then  tail -f tmp/bootstrap.log
set -uo pipefail
main() {  # whole body in a function: bash then reads it fully first, so editing this file mid-run is safe
RS="$(cd "$(dirname "$0")/.." && pwd)"; export RS
source "$RS/setup/env.sh"
WHAT="${1:-all}"
EARSHOT_REF="925ebe56a1b755e5d354ab642bb8f344440cfa9c"   # the earshot commit the channel's scripts were built on
NODE_VER="22.12.0"
say()  { printf '\n\033[1m== %s\033[0m\n' "$*"; }
warn() { printf '\033[33mWARN: %s\033[0m\n' "$*"; }
die()  { printf '\033[31mFAIL: %s\033[0m\n' "$*"; exit 1; }
want() { [ "$WHAT" = all ] || [ "$WHAT" = "$1" ]; }
SUDO=""; if [ "$(id -u)" != 0 ]; then command -v sudo >/dev/null && sudo -n true 2>/dev/null && SUDO="sudo"; fi

# ---------------------------------------------------------------- 1. system packages
if want system; then
  say "system packages (ffmpeg, python venv, Chrome libraries for Remotion)"
  if command -v apt-get >/dev/null && { [ "$(id -u)" = 0 ] || [ -n "$SUDO" ]; }; then
    $SUDO apt-get update -qq || warn "apt-get update failed (network?)"
    # one by one so a renamed package (libasound2 -> libasound2t64 on Ubuntu 24.04) never blocks the rest
    for p in ffmpeg python3 python3-venv python3-pip curl ca-certificates xz-utils git unzip \
             libnss3 libdbus-1-3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libgbm1 libxkbcommon0 \
             libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libpango-1.0-0 libcairo2 fonts-liberation; do
      dpkg -s "$p" >/dev/null 2>&1 || $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends "$p" >/dev/null 2>&1 || warn "could not install $p"
    done
    dpkg -s libasound2t64 >/dev/null 2>&1 || dpkg -s libasound2 >/dev/null 2>&1 || \
      $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq libasound2t64 >/dev/null 2>&1 || \
      $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq libasound2 >/dev/null 2>&1 || warn "no libasound2"
  else
    warn "no apt-get with root/sudo: system packages skipped. Need ffmpeg+ffprobe, python3 with venv, and Chrome's shared libraries (setup/doctor.sh tells what is missing)."
  fi
fi

# ---------------------------------------------------------------- 2. node >= 18
if want node; then
  say "node"
  v="$(node -v 2>/dev/null | sed 's/^v//; s/\..*//')"
  if [ -z "$v" ] || [ "$v" -lt 18 ]; then
    case "$(uname -m)" in x86_64) A=x64;; aarch64|arm64) A=arm64;; *) die "unsupported CPU $(uname -m)";; esac
    mkdir -p "$RS/.tools"; T="$RS/tmp/node.tar.xz"
    curl -fsSL "https://nodejs.org/dist/v$NODE_VER/node-v$NODE_VER-linux-$A.tar.xz" -o "$T" || die "node download failed (is nodejs.org reachable?)"
    rm -rf "$RS/.tools/node"; mkdir -p "$RS/.tools/node"; tar -xJf "$T" -C "$RS/.tools/node" --strip-components=1; rm -f "$T"
    hash -r
  fi
  node -v || die "node not working"
fi

# ---------------------------------------------------------------- 3. studio (Remotion 4.0.521, React 19) + headless Chrome
if want studio; then
  say "studio: npm ci + Remotion's headless Chrome"
  cd "$ST"
  if [ ! -x node_modules/.bin/remotion ]; then
    npm ci --no-audit --no-fund --loglevel=error || npm install --no-audit --no-fund --loglevel=error || die "npm install failed (is registry.npmjs.org reachable?)"
  fi
  [ -x node_modules/.bin/esbuild ] || npm install --no-save --no-audit --no-fund esbuild@0.28.1 || warn "esbuild missing"
  node_modules/.bin/remotion browser ensure || warn "Remotion could not fetch headless Chrome (stills/renders will fail); check network to storage.googleapis.com / remotion.media"
  cd "$RS"
  # ffprobe fallback: Remotion ships an ffprobe (its ffmpeg lacks loudnorm/ebur128, so ffmpeg itself comes from the
  # python step below: imageio-ffmpeg, a full static build from pypi)
  if ! command -v ffprobe >/dev/null; then
    CP="$(ls -d "$ST"/node_modules/@remotion/compositor-linux-*-gnu 2>/dev/null | head -1)"
    if [ -n "$CP" ]; then mkdir -p "$RS/.tools/bin"
      printf '#!/usr/bin/env bash\nLD_LIBRARY_PATH="%s${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}" exec "%s/ffprobe" "$@"\n' "$CP" "$CP" > "$RS/.tools/bin/ffprobe"
      chmod +x "$RS/.tools/bin/ffprobe"; warn "no system ffprobe: using Remotion's ($CP)"; fi
  fi
fi

# ---------------------------------------------------------------- 4. python venv (numpy, pillow, faster-whisper)
mkvenv() {  # mkvenv <dir>
  [ -x "$1/bin/python" ] && return 0
  python3 -m venv "$1" 2>/dev/null && return 0
  warn "python3 -m venv failed (no python3-venv): trying virtualenv"
  python3 -m pip install --user -q virtualenv 2>/dev/null && python3 -m virtualenv -q "$1" && return 0
  python3 -m pip install --user -q --break-system-packages virtualenv 2>/dev/null && python3 -m virtualenv -q "$1" && return 0
  die "cannot create a Python virtual environment at $1"
}
if want python || want whisper; then
  say "python venv $RS/.venv"
  mkvenv "$RS/.venv"
  "$RS/.venv/bin/python" -m pip install -q --upgrade pip
  "$RS/.venv/bin/python" -m pip install -q "numpy>=1.26" "pillow>=10" "faster-whisper==1.2.1" || die "pip install failed (is pypi.org reachable?)"
  FL="$(ffmpeg -hide_banner -filters 2>/dev/null || true)"   # captured first: grep -q + pipefail = false failure
  if ! command -v ffmpeg >/dev/null || ! grep -qw loudnorm <<<"$FL"; then
    warn "no full system ffmpeg: installing the static build from pypi (imageio-ffmpeg) into .tools/bin"
    "$RS/.venv/bin/python" -m pip install -q imageio-ffmpeg && mkdir -p "$RS/.tools/bin" && \
      ln -sf "$("$RS/.venv/bin/python" -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')" "$RS/.tools/bin/ffmpeg" || warn "no ffmpeg at all"
  fi
fi
if want whisper; then
  say "whisper small.en (word timings) from huggingface.co; medium.en downloads on first --model medium.en"
  "$RS/.venv/bin/python" - <<'EOF' || warn "whisper model download failed (huggingface.co blocked?): words.py will not work"
from faster_whisper import WhisperModel
for m in ("small.en",):
    WhisperModel(m, device="cpu", compute_type="int8", cpu_threads=2); print("ok", m)
EOF
fi

# ---------------------------------------------------------------- 5. earshot (listening: rank / find / realness / critique)
if want earshot; then
  say "earshot (CPU torch + CLAP/AST models, ~3 GB disk; optional but the skill expects it)"
  mkvenv "$RS/.venv-earshot"
  E="$RS/.venv-earshot/bin/python"
  "$E" -m pip install -q --upgrade pip
  "$E" -c "import torch" 2>/dev/null || "$E" -m pip install -q torch --index-url https://download.pytorch.org/whl/cpu || warn "CPU torch install failed"
  "$E" -c "import earshot" 2>/dev/null || "$E" -m pip install -q "earshot @ git+https://github.com/Leonxlnx/earshot@$EARSHOT_REF" \
     || "$E" -m pip install -q "earshot @ git+https://github.com/Leonxlnx/earshot" || warn "earshot install failed (github.com reachable?)"
  "$E" -m earshot doctor --load || warn "earshot doctor reported problems (models download from huggingface.co on first use)"
fi

say "done. Next: bash setup/doctor.sh  then  bash setup/smoke_test.sh"
}
main "$@"
