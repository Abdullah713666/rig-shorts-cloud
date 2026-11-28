# Openverse API and ov.py filters

Base URL `https://api.openverse.org/v1/`. Live schema: `https://api.openverse.org/v1/schema/?format=json`. Read 2026-11-07. Use `ov.py` unless you need something it doesn't expose.

## ov.py filters (search and fetch)
| Flag | API parameter | Values |
|---|---|---|
| `--license` | `license` | Presets `cc0`, `free`, `attribution`, `commercial`, `any`, or codes joined by commas |
| `--source`, `--exclude-source` | `source`, `excluded_source` | Names from `ov.py sources audio` or `images`, joined by commas |
| `--extension` | `extension` | `wav,flac`, `svg,png` |
| `--category` | `category` | Audio: `audiobook`, `music`, `news`, `podcast`, `pronunciation`, `sound_effect`. Images: `digitized_artwork`, `illustration`, `photograph`. Many works have none |
| `--field` (search only) | `tags` or `title` instead of `q` | `q`, `tags`, `title` |
| `--mature` | `mature` | Off by default |
| `--per-page`, `--page` | `page_size`, `page` | Anonymous maximum 20 a page |
| `--length` | `length` | Audio: `shortest`, `short`, `medium`, `long` |
| `--max-dur`, `--min-dur` | Applied by ov.py | Audio seconds; a file with no known length fails a maximum |
| `--aspect`, `--size` | `aspect_ratio`, `size` | Images: `tall`, `wide`, `square`; `small`, `medium`, `large` |
| `--min-width`, `--min-height` | Applied by ov.py | Images, pixels |

## Endpoints
| Endpoint | Use |
|---|---|
| `GET audio/`, `GET images/` | Search |
| `GET audio/{id}/`, `GET images/{id}/` | One work |
| `GET audio/{id}/related/`, `GET images/{id}/related/` | Similar works |
| `GET audio/{id}/waveform/` | Waveform peaks |
| `GET audio/{id}/thumb/`, `GET images/{id}/thumb/` | Thumbnails |
| `GET audio/stats/`, `GET images/stats/` | Sources and counts |
| `POST auth_tokens/register/`, `POST auth_tokens/token/` | API key, then a bearer token |
| `GET rate_limit/` | Usage, with a key |

Also in the API but not in ov.py: `license_type` (`commercial`, `modification`), `creator` collections, and the `unstable__` parameters such as `unstable__sort_by=indexed_on`, which can change without notice.

## Fields in a result
`id`, `title`, `creator`, `creator_url`, `license`, `license_version`, `license_url`, `foreign_landing_url` (the source page), `url` (the file), `provider`, `source`, `category`, `filetype`, `filesize`, `tags`, `attribution`, `mature`. Audio adds `duration` (milliseconds), `bit_rate`, `sample_rate`, `alt_files`, `genres`. Images add `width`, `height`, which can be empty.
