# Script, brief and voice

## 1. Tone (the lightning video's voice)
A dry, fast, confident narrator who finds the whole thing slightly ridiculous. Deadpan about the facts, playful in the
phrasing. Short sentences. It talks to the viewer ("So the safest spot is right where it just hit… right?") and lets
the picture land the joke. The animation is the comedy; the narration sets it up and gets out of the way.

Video 01, for reference (68 words, 22.6 s):
> They say lightning never strikes the same place twice. So the safest spot is right where it just hit... right?
> Wrong. Lightning loves tall things, and it hits them over and over. The Empire State Building gets struck about
> twenty-five times a year. And park ranger Roy Sullivan? Hit seven times. He survived every single one.
> The lightning just... kept trying.

## 2. Structure (~30 s = 70–95 words at ~3 words/s)
1. **Hook (0–3 s)**: the searched question or the hypothetical, said plainly, on a striking first image.
2. **The assumption (3–7 s)**: what "you" would think or do, acted out ("So the safest spot is…").
3. **The turn (one word)**: "Wrong." / "Nope." / "Bad idea." on its own, flat, with a hard visual (the flash, the
   hit). One beat of silence before it.
4. **Escalation (7–22 s)**: 2–3 real facts, each bigger than the last, each a physical gag. Numbers in round
   honest words ("about twenty-five times a year").
5. **Punchline (last 3–5 s)**: a callback or a personification ("The lightning just… kept trying."), with a final
   visual button (a tiny extra zap, a deadpan look to camera).
Optional loop: the last image leads back into the first.

## 3. Writing devices
- Ask, then answer with the picture ("…right?" → strike).
- Rule of three with the third broken ("Hit once. Hit twice. Hit seven times.").
- Personify the force or object (the cloud that keeps trying, the rod that doesn't care).
- Understatement after a huge event ("He survived. Mostly.").
- Name one real person or place for credibility (Roy Sullivan, the Empire State Building).
- One idea per sentence; no lists of facts read out; no "Did you know".
- No text cards, ever: everything said is also shown as action; one-word captions only.

## 4. BRIEF.md
- **Question** (the title) and lane.
- **Facts**: each claim, its number, and 1–2 sources (prefer agencies, encyclopedias, the original record holder).
  Note what is disputed and how the script words it.
- **Direction** (new every video; read the previous briefs and change at least the world, palette and signature gag):
  1. World: where it happens (storm hill, city, the sea, a historic street), built in 3D.
  2. Palette: 5–8 hex colours, sky gradient, a key-word caption colour.
  3. Cast: "you" (look.md) or a stand-in, plus at most one more character or creature.
  4. Signature gag: the visual idea the video is remembered by (x-ray on every hit, the camera riding the falling
     object, the counter burned into the ground).
  5. Flash idea: what a strike or impact does to the whole frame (silhouette, x-ray, colour inversion, a freeze).
  6. Hero words: 2–4 key words and where they stand in the world.

## 5. Voice (Gemini TTS helper `$TTS`, voice Puck, model gemini-3.1-flash-tts-preview only)
```bash
python3 $RS/helpers/google-tts/generate_speech.py --file "$RS/videos/NN_slug/SCRIPT.txt" \
  --output "$RS/videos/NN_slug/vo/take1.wav" --voice Puck \
  --director-note "Fast, dry, deadpan comedy narrator. Confident and quick. A tiny smug pause before the setup's
  question, then the one-word turn flat and immediate. A tired little pause in the punchline."
```
- Make 2 takes when the first misses a beat; keep the one whose turn word lands flattest and whose punchline pause
  is clearest (listen with earshot).
- Trim the lead-in silence and normalise:
  `ffmpeg -i take.wav -af "silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-15:TP=-1.5" -ar 48000 vo.wav`
  into `studio/public/videos/NN_slug/vo.wav`, and add `<Audio src={staticFile(\`${DIR}/vo.wav\`)} />` to the video.
- Word timings: `words.py` (faster-whisper small.en, 2 threads). Whisper mishears ("hits" for "hit", digits for
  numbers): captions are typed from the script; only the frames come from whisper. When
  whisper turns a word into a different one ("out-climate" for "out-climb it"), settle it with
  `words.py vo.wav check.json --model medium.en` before blaming the voice; regenerate the take only if medium hears it
  wrong too. Set `N` to the voice length plus
  about 1 s.
