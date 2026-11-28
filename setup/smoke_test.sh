#!/usr/bin/env bash
# smoke_test.sh: runs the whole rig-shorts tool chain once on a throwaway copy of the template (~3-6 min), so a broken
# install shows up now and not halfway through a video. Touches nothing in videos/ or studio/src (works in tmp/smoke).
#   new_video.py -> still.sh -> render (60 frames, 0.3 scale) -> qc.ts -> rig_sheets.py + frames.py -> voact.py ->
#   peaks.py -> level_sfx.py -> master.sh -> words.py (+ a real Gemini TTS line when GEMINI_API_KEY is set) -> earshot
set -euo pipefail
main() {  # whole body in a function: bash then reads it fully first, so editing this file mid-run is safe
REAL="$(cd "$(dirname "$0")/.." && pwd)"
source "$REAL/setup/env.sh"
SKD="$SK"; T="$REAL/tmp/smoke"
step() { printf '\n\033[1m-- %s\033[0m\n' "$*"; }
rm -rf "${T:?}"; mkdir -p "$T/studio" "$T/videos" "$T/sound/test"
# a mini workspace: own src/ + public/, the real node_modules shared by symlink
cp -r "$ST/src" "$ST/public" "$ST/package.json" "$ST/remotion.config.ts" "$ST/tsconfig.json" "$T/studio/"
ln -s "$ST/node_modules" "$T/studio/node_modules"
cp "$REAL/setup/Root.clean.tsx" "$T/studio/src/Root.tsx"
export RS="$T"

step "new_video.py"
python3 "$SKD/scripts/new_video.py" new smoke --title "Smoke Test?"
C=V01Smoke; N=01_smoke
python3 "$SKD/scripts/new_video.py" list

step "still.sh (bundle + 1 full-size still)"
bash "$SKD/scripts/still.sh" $C "$T/videos/$N/qa/stills" 20
python3 - "$T/videos/$N/qa/stills/f20.png" <<'EOF'
import sys; from PIL import Image
im = Image.open(sys.argv[1]); print('still', im.size); assert im.size == (1080, 1920)
EOF

step "render.sh preview (frames 0-59, scale 0.3)"
bash "$SKD/scripts/render.sh" $C "$T/prev.mp4" 0.3 --frames=0-59
ffprobe -v error -show_entries stream=codec_type,width,height -of csv=p=0 "$T/prev.mp4"

step "qc.ts (esbuild + node)"
"$ST/node_modules/.bin/esbuild" "$T/studio/src/videos/$N/qc.ts" --bundle --platform=node --outfile="$T/qc.cjs" --log-level=warning
node "$T/qc.cjs" "$T/videos/$N/qa/qc.json" 5 probe | tail -5

step "rig_sheets.py + frames.py"
"$PY" "$SKD/scripts/rig_sheets.py" "$T/prev.mp4" "$T/videos/$N/qa/qc.json" "$T/videos/$N/qa/crops" 16
"$PY" "$SKD/scripts/frames.py" "$T/prev.mp4" "$T/videos/$N/qa/frames.png" 0,30,59

step "audio tools on a synthetic tone"
ffmpeg -nostdin -v error -y -f lavfi -i "sine=f=440:d=3" -f lavfi -i "anoisesrc=d=3:a=0.05" -filter_complex "[0][1]amix=inputs=2" -ar 48000 -ac 2 "$T/sound/test/tone.wav"
"$PY" "$SKD/scripts/voact.py" "$T/sound/test/tone.wav" "$T/voact.ts"
"$PY" "$SKD/scripts/peaks.py" "$T/sound/test/tone.wav"
cat > "$T/lvl.json" <<EOF
{"out": "\$RS/studio/public/videos/$N/sfx", "items": [{"name": "pop", "src": "test/tone.wav", "start": 0, "end": 0.8}, {"name": "bed_x", "src": "test/tone.wav", "start": 0, "end": 3, "kind": "bed"}]}
EOF
PATH="$REAL/.venv/bin:$PATH" "$PY" "$SKD/scripts/level_sfx.py" "$T/lvl.json"
ffmpeg -nostdin -v error -y -i "$T/prev.mp4" -i "$T/sound/test/tone.wav" -map 0:v -map 1:a -c:v copy -c:a pcm_s16le -shortest "$T/mux.mov"
bash "$SKD/scripts/master.sh" "$T/mux.mov" "$T/final.mp4"

step "words.py (faster-whisper small.en)"
if [ -n "${GEMINI_API_KEY:-}${GOOGLE_API_KEY:-}" ]; then
  echo "Can lightning strike the same place twice? Wrong." > "$T/line.txt"
  if python3 "$TTS" --file "$T/line.txt" --output "$T/take.wav" --voice Puck --director-note "Fast, dry, deadpan comedy narrator." 2>&1 | tail -3 && [ -s "$T/take.wav" ]; then
  ffmpeg -nostdin -v error -y -i "$T/take.wav" -af "silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-15:TP=-1.5" -ar 48000 "$T/vo.wav"
  "$PY" "$SKD/scripts/words.py" "$T/vo.wav" "$T/words.json"
  else
    echo "WARNING: Gemini TTS failed (see above: 429 = quota; free tier allows only ~10 TTS requests/day per key). Whisper tested on a tone instead."
    "$PY" "$SKD/scripts/words.py" "$T/sound/test/tone.wav" "$T/words.json"
  fi
else
  echo "(GEMINI_API_KEY not set: TTS skipped; whisper is loaded on a tone only)"
  "$PY" "$SKD/scripts/words.py" "$T/sound/test/tone.wav" "$T/words.json"
fi

step "earshot"
if [ -x "$ES" ] && "$ES" -c "import earshot" 2>/dev/null; then
  "$ES" -m earshot measure "$T/final.mp4" | head -5
else echo "(earshot not installed: skipped)"; fi

mv "$T" "$REAL/tmp/smoke-ok-$(date +%s)"
printf '\n\033[32mSMOKE TEST PASSED\033[0m (outputs kept in tmp/smoke-ok-*; delete them when done)\n'
}
main "$@"
