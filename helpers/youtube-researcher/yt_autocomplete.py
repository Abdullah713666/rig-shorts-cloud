#!/usr/bin/env python3
"""
YouTube Search Autocomplete & Keyword Demand Discovery
Queries YouTube's live suggestion engine (free, no API key/quota required).
"""
import sys
import json
import urllib.request
import urllib.parse

def get_suggestions(query, lang="en", country="us"):
    url = f"https://suggestqueries.google.com/complete/search?client=youtube&ds=yt&hl={lang}&gl={country}&q={urllib.parse.quote(query)}"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
    try:
        with urllib.request.urlopen(req) as resp:
            raw = resp.read().decode("utf-8", errors="ignore")
            start = raw.find("(")
            end = raw.rfind(")")
            if start != -1 and end != -1:
                data = json.loads(raw[start+1:end])
                return [item[0] for item in data[1]]
    except Exception as e:
        print(f"Error fetching suggestions for '{query}': {e}", file=sys.stderr)
    return []

def keyword_tree(seed):
    prefixes = ["", "how to ", "why ", "the psychology of ", "what is "]
    results = {}
    for p in prefixes:
        q = f"{p}{seed}".strip()
        suggs = get_suggestions(q)
        if suggs:
            results[q] = suggs[:6]
    return results

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 yt_autocomplete.py '<seed keyword>'")
        sys.exit(1)
        
    seed = sys.argv[1]
    tree = keyword_tree(seed)
    
    print(f"\n========================================================")
    print(f" YOUTUBE AUTOCOMPLETE SEARCH DEMAND FOR: '{seed}'")
    print(f"========================================================\n")
    for q, suggs in tree.items():
        print(f"📌 '{q}'")
        for s in suggs:
            print(f"    👉 {s}")
        print()
