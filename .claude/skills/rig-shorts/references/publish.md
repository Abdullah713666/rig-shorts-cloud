# PUBLISH.md

Written at the end of every video, into `videos/NN_slug/PUBLISH.md`. Video 01's file is the model
(`examples/lightning/PUBLISH.md`).

## Research the wording (5 minutes)
```bash
python3 $RS/helpers/youtube-researcher/yt_autocomplete.py "<the question's first words>"
python3 $RS/helpers/youtube-researcher/yt_search.py "<the question>" --duration short --sort views --limit 15
```
Keep the exact searched phrasing, its variants and common misspellings. Drop other channels' names, news brands,
reporters and unrelated hits that share words (misleading metadata breaks YouTube's spam policy).

## Contents
1. **3 title options, one recommended with the reason**:
   - the searched question word for word plus one emoji;
   - a story hook;
   - a challenge to the saying (one CAPS word at most).
   40–60 characters. Never promise what the video doesn't show.
2. **YouTube Shorts**:
   - the title;
   - a description: (1) the question restated, (2) the answer in one sentence with the key number, (3) `Sources:`
     with the 1–2 strongest links, (4) "Sound effects: CC0 recordings from Freesound.org via Openverse." plus
     attributions if any are CC BY, (5) 3–4 hashtags;
   - 10–15 tags (the exact question, variants, the subject, the topic area, a misspelling);
   - Category Education, Made for kids No, Altered or synthetic content No (animation is out of scope; the narrator
     imitates no real person).
3. **TikTok**: the question word for word, one punchy line, 4–5 hashtags. AI-generated content **On** (realistic
   AI narrator voice).
4. **Instagram Reels**: the question, one line with 2–3 natural keywords, at most 5 hashtags. AI info **On**.
5. **Fact check of every caption line**, with the source, plus notes on anything sensitive (real people, deaths).
6. **Research notes**: the comparable Shorts with views, the autocomplete lines, and what was left out of the tags on
   purpose.
