#!/usr/bin/env bash
# voice_snr.sh <Composition> <NN_slug>: render the effects-only stem (voice slider 0, audio only: ~30 s, no frames)
# and measure per word how far the narrator sits above the effects (voice_snr.py). Exit 1 = a word is buried.
set -e
RS="${RS:-$(cd "$(dirname "$0")/../../../.." && pwd)}"; ST="$RS/studio"; SK="$(dirname "$0")"; T="$(mktemp -d)"
nice -n 10 "$ST/node_modules/.bin/remotion" render "$ST/src/index.ts" "$1" "$T/stem.wav" --codec=wav --props='{"voice":0}' --public-dir="$ST/public" --concurrency=2 --log=error
set +e
"${PY:-python3}" "$SK/voice_snr.py" "$T/stem.wav" "$ST/public/videos/$2/vo.wav" "$ST/src/videos/$2/anim.ts"; rc=$?
mv "$T" "/tmp/voice-snr-done-$(date +%s)"
exit $rc
