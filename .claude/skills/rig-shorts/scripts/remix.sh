#!/usr/bin/env bash
# remix.sh <Composition> <picture.mp4> <out final_vN.mp4>: sound-only changes. Renders just the audio of the
# composition (default slider mix), puts it on an already-rendered picture (video stream copied) and masters it.
# Minutes instead of a full re-render. Use only when the picture code did not change since <picture.mp4>.
set -e
RS="${RS:-$(cd "$(dirname "$0")/../../../.." && pwd)}"; ST="$RS/studio"; SK="$(dirname "$0")"
TMP="$(mktemp -d)"
nice -n 10 "$ST/node_modules/.bin/remotion" render "$ST/src/index.ts" "$1" "$TMP/mix.wav" --codec=wav --public-dir="$ST/public" --concurrency=1 --log=error
ffmpeg -nostdin -v error -y -i "$2" -i "$TMP/mix.wav" -map 0:v -map 1:a -c:v copy -c:a pcm_s16le -shortest "$TMP/mux.mov"
bash "$SK/master.sh" "$TMP/mux.mov" "$3"
mv "$TMP" "/tmp/remix-done-$(date +%s)"
