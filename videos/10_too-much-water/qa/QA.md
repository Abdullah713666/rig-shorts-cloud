# QA Log: Video 10 — What happens if you drink too much water?

## Pass 1 (2026-11-28 — Look Stills & Framing)
- **Found:**
  - Terracotta track band clipped behind camera when endpoints were at `x = ±14`.
  - Hydration table barely peeked into frame at `f60`.
  - `LITER` hero word overlapped the blue jugs at `f350`.
  - Balloon belly mixed orange + blue into grey and covered chin at `f655`.
  - `SKULL` hero word clipped edges at `f812`, and skull eye sockets didn't use `INK` constant.
  - `qc.ts` flagged `caption over the face` on `f935–954` during Shot F ragdoll tumble.
- **Fixed:**
  - Segmented terracotta track every 2 world units (`-8..8`).
  - Moved table closer (`x = 1.12, z = -0.82`) and shifted Shot A opening target.
  - Raised `1` / `LITER` cleanly above the jugs (`x = 1.38, y = 2.72 / 1.98`).
  - Made belly vibrant cyan-blue `#48b8f0`, lowered slightly so chin and arms stay visible.
  - Sized `SKULL` to `0.24` centered above head and used `INK` for eye sockets.
  - Set `capY(f) = 420` during Shot F tumble (`f925–969`) and `1680` in Shot G.

## Pass 2 (2026-11-28 — Full 0.5x Preview, Crop Sheets, Shots Sheets & Voice SNR)
- **Found:**
  - Remotion audio download hit Node 18 IPv6 `::1:3000` `ECONNREFUSED`; added `NODE_OPTIONS="--dns-result-order=ipv4first"` to `setup/env.sh`.
  - Inspected `shots_00.png`, `shots_01.png`, and actor crop sheets (`qc_240`, `qc_400`, `qc_880`): Shot G inch-back (`0.28`) pushed left ear close to left edge at `f1093`.
  - `voice_snr.sh` flagged 5 content words under 10 dB (`YOU` 8.5, `LITER` 3.4, `INCLUDING` 9.0, `OUTRUN` 7.5, `YOUR` 8.6).
- **Fixed:**
  - Reduced Shot G inch-back to `0.16` so full head stays cleanly framed through `f1094`.
  - Trimmed/leveled the 4 overlapping SFX cues so all 87 words pass `voice_snr.sh` (> 10 dB SNR, median ~36.7 dB).
- **Status:** Clean for Phase 5 final 1080x1920 render and loudness mastering.
