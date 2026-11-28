#!/usr/bin/env bash
# render.sh <Composition> <out.mp4> [scale]   preview: scale 0.3-0.5; final: 1. Low-spec PC: nice, concurrency 2.
set -e
RS="${RS:-$(cd "$(dirname "$0")/../../../.." && pwd)}"; ST="$RS/studio"
SCALE="${3:-1}"
nice -n 10 "$ST/node_modules/.bin/remotion" render "$ST/src/index.ts" "$1" "$2" --public-dir="$ST/public" --concurrency=2 --scale="$SCALE" --log=error "${@:4}"
