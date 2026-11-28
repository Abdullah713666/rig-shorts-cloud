# Helpers (were separate skills on the user's PC)

All paths are set by `source setup/env.sh`.

| Var | Helper | What for | Needs |
|---|---|---|---|
| `$TTS` | `google-tts/generate_speech.py` | Gemini TTS voiceover, voice Puck | `GEMINI_API_KEY` (+ `GEMINI_API_KEY_2` ... for failover). Standard library only |
| `$YR` | `youtube-researcher/` | topic research: `yt_search.py` (Data API), `yt_autocomplete.py` (what people type), `yt_scan.py` (cheap wide scan), `yt_monetization.py` | `YOUTUBE_API_KEY` for yt_search.py; the others work without |
| `$OV` | `openverse/ov.py` | search / fetch / licence-check CC0 sounds (Freesound via Openverse) | nothing (anonymous); `OPENVERSE_CLIENT_ID/SECRET` raise the rate limit |
| `$ES` | earshot (installed by bootstrap into `.venv-earshot`) | listening: rank, find, realness, crackle tests, critique | ~3 GB disk, CPU only. Manual: `earshot/SKILL.md` (`earshot` there = `$ES -m earshot`) |

## Voice (the channel's settings)
```bash
python3 $TTS --file "$RS/videos/NN_slug/SCRIPT.txt" --output "$RS/videos/NN_slug/vo/take1.wav" --voice Puck \
  --director-note "Fast, dry, deadpan comedy narrator. Confident and quick. A tiny smug pause before the setup's
  question, then the one-word turn flat and immediate. A tired little pause in the punchline."
```
Model: `gemini-3.1-flash-tts-preview` only. Free-tier keys get 10 TTS requests/day each: 1-3 takes per video, keys rotate automatically on HTTP 429. The 2.5 model reads Puck about 80 Hz lower, a different narrator, so it is
used only with `ALLOW_TTS_FALLBACK=1` and the user's OK. The script prints which key index and model it used.

## Research
`youtube-researcher/SKILL.md` is the full manual. Quick use (see the rig-shorts `references/research.md`):
```bash
python3 $YR/yt_search.py "what happens if animation" --duration short --sort views --order viewCount --days 14 --limit 50 --json > r1.json
python3 $YR/yt_autocomplete.py "what happens if you"
```

## Sounds
`openverse/SKILL.md` is the manual. Always `--source freesound`, licence cc0 (CC BY only when credited, never NC).
```bash
python3 -I $OV search audio "body fall grass thud" --source freesound --max-dur 4
python3 -I $OV fetch audio --needs needs.json --source freesound --out "$RS/sound/v10"
```
Run `ov.py check` from `$RS` (the kit manifests store paths relative to it).
