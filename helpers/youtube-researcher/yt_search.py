#!/usr/bin/env python3
"""
YouTube Video & Channel Research Tool
Analyzes search results, calculates outlier ratios (Views vs Channel Median/Subs), and ranks videos.
"""
import os
import sys
import json
import argparse
import urllib.request
import urllib.parse
from datetime import datetime

DEFAULT_API_KEY = os.environ.get("YOUTUBE_API_KEY", "")  # export YOUTUBE_API_KEY (YouTube Data API v3)

def search_youtube(query, api_key=DEFAULT_API_KEY, max_results=15, duration="any", published_after=None, relevance_language=None, region_code=None, order="relevance"):
    if not api_key:
        print("Error: No YouTube API key provided.")
        sys.exit(1)
        
    query_params = {
        "part": "snippet",
        "q": query,
        "type": "video",
        "order": order,
        "maxResults": min(max_results, 50),
        "key": api_key
    }
    if duration != "any":
        query_params["videoDuration"] = duration # short, medium, long
    if published_after:
        query_params["publishedAfter"] = published_after
    if relevance_language:
        query_params["relevanceLanguage"] = relevance_language
    if region_code:
        query_params["regionCode"] = region_code

    url = f"https://www.googleapis.com/youtube/v3/search?{urllib.parse.urlencode(query_params)}"
    req = urllib.request.Request(url)
    with urllib.request.urlopen(req) as resp:
        search_data = json.loads(resp.read().decode("utf-8"))

    video_ids = [item["id"]["videoId"] for item in search_data.get("items", []) if "videoId" in item.get("id", {})]
    if not video_ids:
        return []

    # Get video statistics & details
    v_url = f"https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails&id={','.join(video_ids)}&key={api_key}"
    with urllib.request.urlopen(urllib.request.Request(v_url)) as v_resp:
        v_data = json.loads(v_resp.read().decode("utf-8"))

    channel_ids = list(set([item["snippet"]["channelId"] for item in v_data.get("items", [])]))
    
    # Get channel statistics
    c_url = f"https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id={','.join(channel_ids)}&key={api_key}"
    with urllib.request.urlopen(urllib.request.Request(c_url)) as c_resp:
        c_data = json.loads(c_resp.read().decode("utf-8"))

    channel_map = {}
    for c in c_data.get("items", []):
        subs = int(c["statistics"].get("subscriberCount", 0))
        total_vids = int(c["statistics"].get("videoCount", 0))
        created = c["snippet"].get("publishedAt", "")[:10]
        channel_map[c["id"]] = {
            "subs": subs,
            "total_vids": total_vids,
            "created": created
        }

    results = []
    for item in v_data.get("items", []):
        cid = item["snippet"]["channelId"]
        views = int(item["statistics"].get("viewCount", 0))
        likes = int(item["statistics"].get("likeCount", 0))
        comments = int(item["statistics"].get("commentCount", 0))
        published_at = item["snippet"]["publishedAt"]
        
        c_stats = channel_map.get(cid, {"subs": 0, "total_vids": 0, "created": ""})
        subs = c_stats["subs"]
        
        # Outlier ratio: Views to Subscriber count
        outlier_ratio = round(views / max(subs, 1), 2) if subs > 0 else 0

        # Calculate rough VPH (Views Per Hour)
        try:
            pub_dt = datetime.fromisoformat(published_at.replace("Z", "+00:00"))
            hours_elapsed = max((datetime.now(pub_dt.tzinfo) - pub_dt).total_seconds() / 3600.0, 1.0)
            vph = round(views / hours_elapsed, 1)
        except Exception:
            vph = 0

        results.append({
            "title": item["snippet"]["title"],
            "video_id": item["id"],
            "video_url": f"https://www.youtube.com/watch?v={item['id']}",
            "channel_title": item["snippet"]["channelTitle"],
            "channel_id": cid,
            "channel_subs": subs,
            "channel_created": c_stats["created"],
            "channel_total_vids": c_stats["total_vids"],
            "views": views,
            "likes": likes,
            "comments": comments,
            "published_at": published_at[:10],
            "duration": item["contentDetails"].get("duration"),
            "outlier_ratio": outlier_ratio,
            "vph": vph
        })

    return results

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="YouTube Topic & Competition Researcher")
    parser.add_argument("query", help="Search keyword or topic")
    parser.add_argument("--key", default=DEFAULT_API_KEY, help="YouTube Data API v3 Key")
    parser.add_argument("--limit", type=int, default=10, help="Number of results to display")
    parser.add_argument("--duration", choices=["any", "short", "medium", "long"], default="any", help="Video duration filter")
    parser.add_argument("--sort", choices=["views", "outlier", "vph", "relevance"], default="outlier", help="Sort results by metric")
    parser.add_argument("--order", choices=["relevance", "viewCount"], default=None,
                        help="Which videos the API search returns. Default: viewCount with --sort views (the real most-viewed "
                             "for the query, read from a full page of 50), otherwise relevance. Either way a search costs 100 units.")
    parser.add_argument("--json", action="store_true", help="Output raw JSON")
    parser.add_argument("--days", type=int, default=0, help="Only videos published in the last N days (0 = any time)")
    parser.add_argument("--lang", default=None, help="Relevance language, e.g. en")

    args = parser.parse_args()
    after = None
    if args.days > 0:
        from datetime import timedelta, timezone
        after = (datetime.now(timezone.utc) - timedelta(days=args.days)).strftime("%Y-%m-%dT%H:%M:%SZ")
    order = args.order or ("viewCount" if args.sort == "views" else "relevance")
    # viewCount results are only roughly in order (2026-11-06: about 60% of neighbours), so read a full page, re-sort, then cut.
    videos = search_youtube(args.query, api_key=args.key, max_results=50 if order == "viewCount" else args.limit, duration=args.duration,
                            published_after=after, relevance_language=args.lang, order=order)

    if args.sort == "views":
        videos.sort(key=lambda x: x["views"], reverse=True)
    elif args.sort == "outlier":
        videos.sort(key=lambda x: x["outlier_ratio"], reverse=True)
    elif args.sort == "vph":
        videos.sort(key=lambda x: x["vph"], reverse=True)

    videos = videos[:args.limit]

    if args.json:
        print(json.dumps(videos, indent=2))
    else:
        print(f"\n========================================================")
        print(f" YOUTUBE RESEARCH REPORT: '{args.query}' (Sorted by {args.sort.upper()}, search order={order})")
        print(f"========================================================\n")
        for i, v in enumerate(videos, 1):
            print(f"[{i}] {v['title']}")
            print(f"    🔗 URL: {v['video_url']}")
            print(f"    📺 Channel: {v['channel_title']} ({v['channel_subs']:,} subs | Created {v['channel_created']})")
            print(f"    👁️ Views: {v['views']:,} | 🚀 Outlier Ratio: {v['outlier_ratio']}x | ⚡ VPH: {v['vph']}")
            print(f"    📅 Published: {v['published_at']} | ⏱️ Duration: {v['duration']}")
            print("-" * 56)
