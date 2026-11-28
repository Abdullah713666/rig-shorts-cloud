---
name: openverse
description: Find, licence-check, download and credit openly licensed audio and images through Openverse (openverse.org, api.openverse.org), the search engine for Creative Commons and public-domain media. Covers millions of sounds and music tracks from Freesound, Jamendo and Wikimedia Commons, and photos, illustrations and artworks from Flickr, Wikimedia, NASA, the Met, Rijksmuseum, the Smithsonian and dozens more. Use whenever the user mentions Openverse, or needs free, royalty-free, CC0, public-domain or Creative Commons media for any purpose, such as sound effects, ambience, music, photos, artwork, historical pictures, blog or slide images, game assets, or video b-roll stills, or asks "is this image free to use" or "find me a CC0 sound", even if they don't name Openverse. Use it as a fallback when another sound or image source comes up short, and whenever the result needs a licence check or attribution text. Not for video clips, which Openverse doesn't index.
---

# Openverse

Openverse searches openly licensed media across many sites. **It is an index, not the rights holder:** its licence field is a copy of what a source said at indexing time, and it can be wrong or out of date. In testing, Openverse listed `Boing Spring Mouth harp` as CC0 while its Freesound page said CC BY 4.0, which requires credit. So this skill always asks the source itself before calling a file safe.

```bash
OV=$RS/helpers/openverse/ov.py     # standard library only; run with python3 -I
```

## The usual flow
**1. Decide the licence first.** The default is `cc0`, because it asks nothing of the user. Choose by how the work will be used; `references/licences.md` explains each one.

| `--license` | Includes | Use when |
|---|---|---|
| `cc0` (default) | CC0 | No credit wanted, or any commercial use |
| `free` | CC0, Public Domain Mark | Old works and museum pieces, which are often PDM |
| `attribution` | + CC BY | Credit can be shown |
| `commercial` | + CC BY-SA | Credit can be shown, and share-alike is acceptable |
| `any` or codes such as `by-nc` | Your choice | Only when the user knows the limits: `nc` rules out monetized work |

**2. Search to see what exists.** This doesn't download anything.
```bash
python3 -I $OV search audio "door slam" --source freesound --max-dur 10
python3 -I $OV search images "lunar module" --license free --aspect tall --min-width 1200
```

**3. Download, which checks each licence.** Either take the top results or choose by id:
```bash
python3 -I $OV fetch audio "door slam" -n 3 --max-dur 10 --need door --out assets/sound
python3 -I $OV fetch audio --needs needs.json --source freesound --out assets/sound
python3 -I $OV get images <id> <id> --need moon --out assets/pictures
```
`needs.json` is a list: `[{"need": "fire", "query": "fire roar", "n": 3, "max_dur": 30}]`. A need may also set `min_dur`, `license` and `source`. Each file goes into `manifest.json` in the `--out` folder, with its source, author, licence and hash. Run downloads of more than a few files in the background.

**4. Judge the files yourself.** A good licence says nothing about fit. The fire search above returned a CC0 "Dragon Roar".
- **Sound:** you can't hear it, so use the `earshot` skill: `rank`, `find` and `realness`. Never describe a sound from its title alone.
- **Images:** look at them. `$ES $OV sheet manifest.json sheet.png` makes a contact sheet (any Python with pillow works), and you can read the sheet.

**5. Credit, then re-check before publishing.**
```bash
python3 -I $OV credits manifest.json --used file1.mp3 file2.jpg --changes "Trimmed and mixed"
python3 -I $OV check manifest.json      # licences change, so re-read the sources when the work is final
```
Both exit 1 if anything isn't confirmed. Treat that as a stop and replace the file. Give CC0 and PDM credit too when there's room: it isn't required, but it shows where the file came from.

## How licences get judged
| Result | Meaning | What happens |
|---|---|---|
| `confirmed` | The source shows the licence Openverse states | Downloaded; `license_confirmed` holds its name, such as `CC0 1.0` |
| `CONFLICT` | The source shows a different licence | **Always refused.** Trust the source. It may still be usable under its real licence: search with that licence |
| `UNVERIFIED` | The source shows no readable licence, or can't be reached | Skipped. `--allow-unverified` keeps it, marked, but `credits` refuses it. Tell the user plainly if you do this |

Other tools can read the manifest: it has `id`, `need`, `file`, `title`, `author`, `page_url`, `download_url` and `license_confirmed`, which is the format toon-studio's `credits.py` already reads. For the `real-sound` skill, `real-sound/scripts/from_openverse.py` converts it to that skill's manifest and audit records.

## What each source allows (tested 2026-11-07)
| Source | Licence check | Notes |
|---|---|---|
| Freesound (audio) | Works, reads the sound's own licence link | Best for effects. `url` is a 128 kbps preview; the original needs a Freesound login. `original_url` in the manifest points to it |
| Flickr, including NASA's photos (images) | Works | Flickr's image is usually 1024 px on its long side |
| The Met (images) | Works, through the museum's open API | Its web pages refuse scripts. Large files |
| Jamendo (audio) | **Can't confirm** | Its pages show no licence link, so it stays UNVERIFIED. Check on the page by hand and tell the user |
| Wikimedia Commons (audio, images) | **Written but not run** | Uses Wikimedia's API, but Commons reset every connection from this machine. It reports UNVERIFIED here, and may work on another network. Check its first real result by hand |
| Others (Rijksmuseum, Smithsonian and more) | Reads the page for a licence link | Often UNVERIFIED if the page builds itself with scripts. `sources images` lists them all |

## Traps found in testing
- **Don't use `--category sound_effect`.** Freesound items often have no category, so `door` went from 240 results to 0. Use `--source freesound` for effects.
- **Wikimedia audio is mostly spoken words** from language projects, such as "LL-Q1860 (eng)". For effects, restrict the source.
- **Search matches any field,** including long descriptions. Use `--field title` or `--field tags` when results drift.
- **3D sources** such as Sketchfab and Thingiverse give pictures of models, not the models.
- **A licence covers the file, not everything in it.** A CC0 photo can still show a trademark, a recognizable person or someone else's artwork. See `references/licences.md`.

## Limits
Anonymous use allows 20 requests a minute and 200 a day, 20 results a page, and about 240 results per query. Openverse's terms forbid scraping, so don't use this to mirror a collection. Searches are cached for 24 hours; `--no-cache` skips that. Licence pages and downloads go to the source sites and don't count, but `--pause` keeps a gap between files to be polite.

The API key route raises the page size and slightly raises the limits. Registering uses the person's own email and needs a click on a verification link, so **the person does this, never you**. Give them this command to run:
```bash
python3 -I $RS/helpers/openverse/ov.py register "<project name>" "<what it's for>" "<their email>"
```
It saves the key to `~/.config/openverse/credentials.json`, readable only by them, and the script then uses it automatically. `OPENVERSE_CLIENT_ID` and `OPENVERSE_CLIENT_SECRET` also work. This route has not been run against the live API.

## Everything else
`related audio|images <id>` finds similar works. `sources audio|images` lists what's indexed. `limits` shows the rate limit. `references/api.md` has every filter. `python3 -I scripts/test_ov.py` runs the licence logic tests offline.
