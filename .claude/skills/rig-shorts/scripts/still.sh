#!/usr/bin/env bash
# still.sh <Composition> <outdir> <frame> [frame...]   full-size stills (scale 1) for the look check.
# Bundles the studio once, then renders each frame from the bundle (~4 s a still instead of ~30 s).
set -e
RS="${RS:-$(cd "$(dirname "$0")/../../../.." && pwd)}"; ST="$RS/studio"
C="$1"; O="$2"; shift 2; mkdir -p "$O"
B="$(mktemp -d)"
nice -n 10 "$ST/node_modules/.bin/remotion" bundle "$ST/src/index.ts" --public-dir="$ST/public" --out-dir="$B/b" --log=error
for f in "$@"; do nice -n 10 "$ST/node_modules/.bin/remotion" still "$B/b" "$C" "$O/f$f.png" --frame="$f" --log=error; done
mv "$B" "/tmp/still-bundle-done-$(date +%s)"
echo "stills: $O (f<frame>.png)"
