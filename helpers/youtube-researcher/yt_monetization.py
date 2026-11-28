#!/usr/bin/env python3
"""
YouTube Channel & Video Monetization Checker
Inspects public YouTube HTML for monetization flags, Super Thanks, Memberships, and ad placements.
"""
import sys
import re
import urllib.request

def check_video_monetization(video_url_or_id):
    if "youtube.com" in video_url_or_id or "youtu.be" in video_url_or_id:
        if "v=" in video_url_or_id:
            vid = video_url_or_id.split("v=")[1].split("&")[0]
        elif "youtu.be/" in video_url_or_id:
            vid = video_url_or_id.split("youtu.be/")[1].split("?")[0]
        else:
            vid = video_url_or_id
    else:
        vid = video_url_or_id

    url = f"https://www.youtube.com/watch?v={vid}"
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    })
    
    try:
        with urllib.request.urlopen(req) as resp:
            html = resp.read().decode("utf-8", errors="ignore")
    except Exception as e:
        return {"error": str(e), "url": url}

    # Signals for monetization:
    # 1. 'yt_ad' or ad placement parameters in ytInitialPlayerResponse
    # 2. 'monetizationDetails' or 'has_ad'
    # 3. Super Thanks / Sponsor button presence
    
    has_ads = bool(re.search(r'"adPlacements"|"adSlots"|"monetizationDetails"', html))
    has_super_thanks = "super_thanks" in html.lower() or "buttonRenderer" in html and "Thanks" in html
    has_join_button = "sponsorButton" in html or '"text":"Join"' in html or '"text":{"runs":[{"text":"Join"}' in html

    # Channel title
    title_match = re.search(r'<title>(.*?)</title>', html)
    title = title_match.group(1).replace(" - YouTube", "") if title_match else "Unknown"

    is_monetized = has_ads or has_super_thanks or has_join_button

    return {
        "title": title,
        "video_url": url,
        "is_monetized": is_monetized,
        "signals": {
            "ad_placements_detected": has_ads,
            "super_thanks_enabled": has_super_thanks,
            "channel_memberships_join": has_join_button
        }
    }

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 yt_monetization.py <video_url_or_id>")
        sys.exit(1)
        
    target = sys.argv[1]
    res = check_video_monetization(target)
    
    print(f"\n========================================================")
    print(f" YOUTUBE MONETIZATION AUDIT: {res.get('title')}")
    print(f"========================================================")
    print(f"🔗 URL: {res.get('video_url')}")
    if res.get("is_monetized"):
        print("💰 Monetization Status: ✅ MONETIZED (In YouTube Partner Program)")
    else:
        print("❌ Monetization Status: ❓ NOT DETECTED (Likely unmonetized or new)")
    print("\n🔍 Detected Signals:")
    for k, v in res.get("signals", {}).items():
        print(f"  • {k}: {'✅ Yes' if v else '❌ No'}")
    print("========================================================\n")
