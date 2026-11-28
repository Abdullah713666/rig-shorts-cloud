#!/usr/bin/env python3
"""Quota-light YouTube scan: many searches for ~1 API unit per 50 videos.

The YouTube Data API charges 100 units per search (10,000 a day = ~100 searches) but 1 unit per 50 videos for
videos.list / channels.list. This script searches with yt-dlp (YouTube's own results page: 0 units), then fetches
exact stats for every result with the cheap calls. 2026-10-28: 897 videos for ~35 units (the API search way
would have cost ~6,400 and hit 429s).

  yt_scan.py "query one|query two|..." --out scan.json [--when week|month|year|any] [--sort views|date]
             [--per 40] [--long] [--report] [--min-views 0] [--days 0] [--top 40] [--by vpd|views|mult]

  --when/--sort   YouTube's own upload-date filter and sort. Measured 2026-11-06, see SP below: --when is honoured.
                  --sort views = a rough list of winners from a narrow pool, not the true top. --sort date = NOT
                  newest-first, but a view-blind sample of uploads in the window, good for hit rates.
  --long          keep only videos 4–60 min in the report (long-form)
  --report        print a ranked table: views/day (vpd), views, age, subs, views/subs (mult), title
Rows in --out: id, q, title, ch, cid, views, likes, comments, age (days), dur (ISO), secs, lang, subs, mult, vpd,
ch_vids, ch_created. Uses the API key of yt_search.py (or $YOUTUBE_API_KEY).
"""
import argparse
import base64, datetime, importlib.util, json, os, re, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

# YouTube search-filter tokens: sort + upload date + type=video.
# The type filter is required. Without it, many queries came back empty through yt-dlp ('funny history' for a month: 0;
# the same query with the filter: 30). Measured 2026-11-06 on 4 queries, 30 results each, plus 2 queries against the API:
#   window   honoured, loosely at the edge: for 'week', 218 of 222 results were at most 8 days old, the oldest 11. For 'month', 235 of 239 within 31 days.
#   views    roughly sorted: 83-100% of all pairs in order, top video first in 13 of 16 runs. So re-sort on exact stats (--report does).
#            But the pool is narrow: for 'funny history', month, its best of 120 was 5.6M while API order=viewCount found 31.8M,
#            and none of the API's top 10 appeared. For the ceiling of a subject use yt_search.py --sort views.
#   date     does not sort: about half of all pairs in order, the same as chance. Mostly the relevance pool (64-92 of 120 shared)
#            reshuffled, with no lean towards high views, so it still works as a view-blind sample.
SP = {
    ('views', 'week'): 'CAMSBAgDEAE=', ('views', 'month'): 'CAMSBAgEEAE=', ('views', 'year'): 'CAMSBAgFEAE=', ('views', 'any'): 'CAMSAhAB',
    ('date', 'week'): 'CAISBAgDEAE=', ('date', 'month'): 'CAISBAgEEAE=', ('date', 'year'): 'CAISBAgFEAE=', ('date', 'any'): 'CAISAhAB',
}


def api_key():
    if os.environ.get('YOUTUBE_API_KEY'):
        return os.environ['YOUTUBE_API_KEY']
    p = os.path.join(os.path.dirname(os.path.realpath(__file__)), 'yt_search.py')
    s = importlib.util.spec_from_file_location('yt_search', p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m.DEFAULT_API_KEY


def get(url, **q):
    for t in range(6):
        try:
            return json.load(urllib.request.urlopen(url + '?' + urllib.parse.urlencode(q), timeout=30))
        except urllib.error.HTTPError as e:
            if e.code != 429 or t == 5:
                raise
            time.sleep(10 * (t + 1))


def secs(d):
    m = re.match(r'P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?', d or '')
    return sum(int(x or 0) * k for x, k in zip(m.groups(), (3600, 60, 1))) if m else 0


def search(q, sp, per):
    u = 'https://www.youtube.com/results?' + urllib.parse.urlencode({'search_query': q, 'sp': sp})
    try:
        r = subprocess.run(['yt-dlp', '--flat-playlist', '--playlist-end', str(per), '--print', '%(id)s', u],
                           capture_output=True, text=True, timeout=180)
    except subprocess.TimeoutExpired:
        print(f'yt-dlp timed out on "{q}"', file=sys.stderr)
        return q, []
    ids = [l.strip() for l in r.stdout.splitlines() if len(l.strip()) == 11]
    if not ids and r.stderr.strip():
        print(f'yt-dlp on "{q}": {r.stderr.strip()[-300:]}', file=sys.stderr)
    return q, ids


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('queries')
    ap.add_argument('--out', required=True)
    ap.add_argument('--when', default='month', choices=['week', 'month', 'year', 'any'])
    ap.add_argument('--sort', default='views', choices=['views', 'date'])
    ap.add_argument('--per', type=int, default=40)
    ap.add_argument('--long', action='store_true')
    ap.add_argument('--report', action='store_true')
    ap.add_argument('--min-views', type=int, default=0)
    ap.add_argument('--days', type=float, default=0, help='report only videos at most this old (0 = any)')
    ap.add_argument('--top', type=int, default=40)
    ap.add_argument('--by', default='vpd', choices=['vpd', 'views', 'mult'])
    a = ap.parse_args()
    K = api_key()
    sp = SP[(a.sort, a.when)]
    qs = [q.strip() for q in a.queries.split('|') if q.strip()]
    src = {}
    with ThreadPoolExecutor(4) as ex:
        for q, ids in ex.map(lambda q: search(q, sp, a.per), qs):
            print(f'{len(ids):3} {q}', file=sys.stderr)
            for i in ids:
                src.setdefault(i, q)
    ids, now, rows, units = list(src), datetime.datetime.now(datetime.timezone.utc), [], 0
    for i in range(0, len(ids), 50):
        units += 1
        for it in get('https://www.googleapis.com/youtube/v3/videos', part='snippet,statistics,contentDetails', id=','.join(ids[i:i + 50]), key=K)['items']:
            sn, st = it['snippet'], it['statistics']
            t = datetime.datetime.fromisoformat(sn['publishedAt'].replace('Z', '+00:00'))
            rows.append(dict(id=it['id'], q=src[it['id']], title=sn['title'], ch=sn['channelTitle'], cid=sn['channelId'],
                             views=int(st.get('viewCount', 0)), likes=int(st.get('likeCount', 0) or 0), comments=int(st.get('commentCount', 0) or 0),
                             age=(now - t).total_seconds() / 86400, dur=it['contentDetails'].get('duration','PT0S'), secs=secs(it['contentDetails'].get('duration','PT0S')),
                             lang=sn.get('defaultAudioLanguage', '') or sn.get('defaultLanguage', '')))
    cids, ch = list({r['cid'] for r in rows}), {}
    for i in range(0, len(cids), 50):
        units += 1
        for c in get('https://www.googleapis.com/youtube/v3/channels', part='statistics,snippet', id=','.join(cids[i:i + 50]), key=K)['items']:
            ch[c['id']] = (int(c['statistics'].get('subscriberCount', 0) or 0), int(c['statistics'].get('videoCount', 0) or 0), c['snippet']['publishedAt'][:10])
    for r in rows:
        subs, vids, created = ch.get(r['cid'], (0, 0, ''))
        r.update(subs=subs, ch_vids=vids, ch_created=created, mult=r['views'] / max(subs, 1), vpd=r['views'] / max(r['age'], 0.1))
    json.dump(rows, open(a.out, 'w'))
    print(f'{len(rows)} videos -> {a.out}; API units used ~{units}', file=sys.stderr)
    if not rows:
        sys.exit('No videos found. An empty scan means the search failed or the filter tokens broke again, not that the topic has no videos.')
    if a.report:
        sel = [r for r in rows if r['views'] >= a.min_views and (not a.days or r['age'] <= a.days) and (not a.long or 240 <= r['secs'] <= 3600)]
        for r in sorted(sel, key=lambda r: -r[a.by])[: a.top]:
            print(f"{r['vpd']:>10,.0f}/d {r['views']:>11,} {r['age']:5.1f}d subs{r['subs']:>10,} x{r['mult']:7.1f} {r['secs'] // 60:3}m | {r['ch'][:18]:18} | {r['title'][:80]}")


if __name__ == '__main__':
    main()
