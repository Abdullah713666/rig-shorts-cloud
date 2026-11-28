---
name: youtube-researcher
description: >-
  Search, analyze, and reverse-engineer YouTube topics, niches, keywords, and competitor channels.
  Use whenever the user wants to research YouTube ideas, find breakout/outlier videos from small channels,
  evaluate search volume and keyword demand, check channel monetization status, or calculate Views Per Hour (VPH).
---

# YouTube Researcher & Niche Intelligence Skill

This skill equips the agent to perform deep-dive YouTube market research, topic validation, competitor intelligence, and breakout video detection using both official YouTube Data API v3 and live web scrapers/autocomplete endpoints.

---

## 🛠️ Included Tools & Scripts

All scripts are pre-installed in `scripts/`:

### 1. `scripts/yt_search.py` (Video & Outlier Metric Analyzer)
Searches YouTube videos, extracts real view counts, subscriber counts, published dates, and computes the **Outlier Ratio** ($\frac{\text{Video Views}}{\text{Channel Subscribers}}$) and **Views Per Hour (VPH)**.

```bash
# Search by outlier ratio (finds videos that outperformed the channel size)
python3 $RS/helpers/youtube-researcher/yt_search.py "psychology of money" --sort outlier --limit 10

# Most-viewed videos for the query: the real ceiling of a subject (uses the API's order=viewCount)
python3 $RS/helpers/youtube-researcher/yt_search.py "dark psychology animated" --sort views --limit 10

# Filter by duration (short, medium, long)
python3 $RS/helpers/youtube-researcher/yt_search.py "how banks work animation" --duration medium
```

Every search costs **100 API units** whatever the sort, plus about 2 for stats. The daily limit is 10,000.

`--sort views` asks the API for `order=viewCount`, reads a full page of 50, re-sorts on exact stats and shows `--limit`. It used to re-sort only the first page of relevance results, which showed 240,500 for a subject whose real top Short had 2.5M. All other sorts still search by relevance. Add `--order viewCount` or `--order relevance` to choose the search yourself: `--sort views --order relevance` ranks the videos that lead the search page.

Most-viewed results drift off the subject, because a very popular video only has to match the words loosely. Read the titles and keep only the rows really about the subject.

### 2. `scripts/yt_autocomplete.py` (Keyword Demand & Search Volume)
Queries YouTube's live autocomplete suggestions engine to see what real viewers are actively typing into the YouTube search bar.

```bash
python3 $RS/helpers/youtube-researcher/yt_autocomplete.py "why rich people"
```

### 3. `scripts/yt_monetization.py` (Monetization Checker)
Inspects public video & channel HTML for YouTube Partner Program (YPP) signals including ad placement tokens, Super Thanks, and Channel Memberships ("Join").

```bash
python3 $RS/helpers/youtube-researcher/yt_monetization.py "https://www.youtube.com/watch?v=VIDEO_ID"
```

---

### 4. `scripts/yt_scan.py` (Quota-Light Scanner — use this for anything bigger than a few searches)
`yt_search.py` costs **100 API units per search** (the daily 10,000 runs out after ~100 searches, then 429s).
`yt_scan.py` searches through yt-dlp (0 units) and only fetches stats with the cheap calls (1 unit per 50
videos): 897 videos cost ~35 units on 2026-10-28.

```bash
# winners this week, long-form only, ranked by views per day
python3 $RS/helpers/youtube-researcher/yt_scan.py "what if you|myths debunked|ancient humans" --out scan.json --when week --long --report
# a view-blind sample of uploads in the window, to measure hit rates, not just winners
python3 $RS/helpers/youtube-researcher/yt_scan.py "what if|what would happen if" --out new.json --when month --sort date --per 80
```
What YouTube's filters really do through yt-dlp, measured 2026-11-06:

| Filter | Result | What it means |
|---|---|---|
| Type = video | Required, built into every token | Without it, many queries return 0 videos |
| `--when` | Honoured | Trust the window, but it runs a little loose: a few "week" results were up to 11 days old |
| `--sort views` | Rough, and from a narrow pool | Finds winners, but not the top. For "funny history" over a month its best of 120 was 5.6M, while `yt_search.py --sort views` found 31.8M and none of that top 10 appeared here |
| `--sort date` | Does not sort | Not newest-first. It is mostly the relevance pool reshuffled, with no lean towards high views, so it still works as a sample |

It also returns few Shorts (8 of 45 in one test), so for Shorts prefer `yt_search.py --duration short`.

So use `yt_scan.py` for wide, cheap scans and `yt_search.py --sort views` for how big a subject has ever got. An empty scan now exits with an error: it means the search broke, not that the topic has no videos.

Every row has views, age, views/day, subs, views/subs, likes, comments, duration, channel video count and creation date.
Treat low like ratios (< 0.3%) as a sign of paid promotion: one big number on a tiny channel is weaker evidence than
several channels hitting the same premise.

## 📊 Analytical Methodology

When researching a niche or topic for a user:

1. **Demand Validation:** Run `yt_autocomplete.py` on core seed keywords to ensure people are actively searching for this topic.
2. **Outlier / Breakout Analysis:** Run `yt_search.py --sort outlier` to identify small or new channels (e.g. < 50k subs) whose videos hit 100k–1M+ views.
3. **Monetization & RPM Viability:** Verify if the topic complies with YouTube Partner Program monetization guidelines (avoiding AI-spam/repetitive content bans) and assess niche RPM.
4. **Saturation & Angle Gap:** Check the top 10 ranking videos. If all are 5M+ channels, recommend specific high-curiosity sub-angles or untapped long-tail titles.
