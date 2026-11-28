#!/usr/bin/env bash
# studio.sh [port]: Remotion Studio for the Rig Shorts studio (scrub, per-layer volume sliders in the props panel).
# In the Claude desktop app prefer preview_start with a .claude/launch.json entry (see SKILL.md, "Studio for the user").
RS="${RS:-$(cd "$(dirname "$0")/../../../.." && pwd)}"; ST="$RS/studio"
exec nice -n 5 "$ST/node_modules/.bin/remotion" studio "$ST/src/index.ts" --public-dir="$ST/public" --port="${1:-3000}" --no-open
