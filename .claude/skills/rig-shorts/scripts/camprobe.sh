#!/usr/bin/env bash
# camprobe.sh '<{"name": Cam, ...} json>' '<[[x,y,z], ...] json>': screen x,y of world points for candidate cameras.
set -e
RS="${RS:-$(cd "$(dirname "$0")/../../../.." && pwd)}"; ST="$RS/studio"; O="$(mktemp -d)"
"$ST/node_modules/.bin/esbuild" "$ST/tools/camprobe.ts" --bundle --platform=node --outfile="$O/p.cjs" --log-level=warning
node "$O/p.cjs" "$1" "$2"
mv "$O" "/tmp/camprobe-done-$(date +%s)"
