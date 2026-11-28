# Topic research

Goal: topics in the formats that win the most views in the least time, that the rig can show well (a body in a
physical situation), and that can be told in ~30 s with checkable facts.

## 1. The lanes (measured 2026-11-13, `$RS/research/2026-11-13_formats.md`)
Median views/day of the top 50 Shorts uploaded in the last 60 days, per query:

| Lane | Median views/day | Examples that broke out on small channels |
|---|---|---|
| **What happens if / what if** (physics, scale, the body) | 55–88k | "What if you dropped 10kg of tungsten from space?" 9.2M in 22 d (59.6k subs); "How Many Folds To Reach The Moon?" 27.8M in 24 d (33k subs) |
| **History, one person in a scene** | 82k | "What If You Insulted Genghis Khan's Messenger?" 581k in 9 d (940 subs); "The Test Nobody Wanted in Hungary" 5.7M in 16 d (2.7k subs) |
| **Could you survive…** | smaller pool, big hits | "Could You Survive a T. Rex by Standing Still?" 5.3M in 34 d |
| **News explained in 3D** | spiky | "Florida Learjet Crash: Where's the Debris? (3D Animation)" 4.8M in 10 d (1.5k subs) |
| **A searched myth, as a question** | via search | "Can Lightning Strike The Same Place Twice?" 26.5M (all-time) |
| ✗ "Myth busted" as a label, "unluckiest man", records | 180–1,000 | avoid as framing |

Re-measure every few months: lanes move. The lightning video (01) sits in the "searched myth as a question" lane.

## 2. Finding this week's candidates (about 15 minutes, ~1,000 API units)
```bash
YR=$RS/helpers/youtube-researcher
# what is winning now, per lane (Shorts uploaded in the last 14-30 days, sorted by views; then rank by views/day)
python3 $YR/yt_search.py "what happens if animation" --duration short --sort views --order viewCount --days 14 --limit 50 --json > r1.json
python3 $YR/yt_search.py "what if you animation"     --duration short --sort views --order viewCount --days 14 --limit 50 --json > r2.json
python3 $YR/yt_search.py "could you survive"          --duration short --sort views --order viewCount --days 30 --limit 50 --json > r3.json
python3 $YR/yt_search.py "history animated"           --duration short --sort views --order viewCount --days 14 --limit 50 --json > r4.json
# the exact question people type (search demand that lasts)
python3 $YR/yt_autocomplete.py "what happens if you"
python3 $YR/yt_autocomplete.py "could you survive"
python3 $YR/yt_autocomplete.py "can you <subject>"
```
- Rank every result by views per day (views / age in days). Keep only rows really about the subject (the API
  drifts). One huge number on a tiny channel with a like ratio under 0.3 % may be paid promotion: prefer premises
  that several channels hit.
- News: also check what is in the news this week (your web search tool) for a physical event that can be asked as a
  question ("Where did the debris go?", "Could you survive that wave?"). Post those within days.
- `yt_scan.py` (0-unit search) is fine for wide, cheap scans, but returns few Shorts and drifts off topic.
- Save the raw JSON and a ranked summary into `$RS/research/<date>_<topic>.md`.

## 3. Turning a winner into our topic
Never copy a video. Take the *premise class* that is winning and find our own question in it:
- the tungsten rod winning → "What if you dropped a bowling ball from the Empire State Building?" (own question,
  own facts, own gag);
- a T-Rex survival hit → "Could you outrun a hippo?";
- a history hit → "What if you laughed at a Roman emperor?".

Score each candidate 1–3 on:
1. **Demand**: is the question searched (autocomplete) or is the class winning this week?
2. **Rig fit**: a body in a physical situation (falls, launches, scale, chases, impacts, x-ray), one or two characters,
   few hands, no crowds of detailed people.
3. **Truth**: a real, checkable answer with a surprising number or twist.
4. **Comedy**: a "Wrong." moment and an escalation that ends on a punchline.
5. **Freshness**: not a topic already in TOPICS.md, and not the same gag as our last video.
Offer the top 3–5 (9+ points).

## 4. Presenting candidates (the topic checkpoint)
For each: the title question · lane · evidence (2–3 comparable Shorts with views, age, views/day, channel size; the
autocomplete line) · the twist fact · the signature rig gag (e.g. "x-ray skeleton every time he's hit", "camera
rides the ball down") · a fact-risk note. Recommend one. Write all of them into TOPICS.md (`candidate`), the pick as
`picked`.
