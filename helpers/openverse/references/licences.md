# What each licence allows

A working guide, not legal advice. For something high-stakes, read the deed linked in the manifest's `license_url` and ask a lawyer.

| Code | Name | Credit | Commercial use | Change it | Your work must share alike |
|---|---|---|---|---|---|
| `cc0` | CC0 | Not required | Yes | Yes | No |
| `pdm` | Public Domain Mark | Not required | Yes, with the caution below | Yes | No |
| `by` | CC BY | **Required** | Yes | Yes, and say you did | No |
| `by-sa` | CC BY-SA | **Required** | Yes | Yes, and say you did | **Yes** |
| `by-nd` | CC BY-ND | **Required** | Yes | **No** | n/a |
| `by-nc` | CC BY-NC | **Required** | **No** | Yes, and say you did | No |
| `by-nc-sa` | CC BY-NC-SA | **Required** | **No** | Yes, and say you did | **Yes** |
| `by-nc-nd` | CC BY-NC-ND | **Required** | **No** | **No** | n/a |
| `sampling+`, `nc-sampling+` | Retired sampling licences | **Required** | Limited, read the deed | Limited | Avoid unless the user asks |

## Choosing for the use
- **Monetized video, ads, client work, a product:** `cc0`, `pdm`, or `by` with the credit shown. `nc` is out, and monetized YouTube counts as commercial for most rights holders.
- **Cutting or mixing sounds, cropping or recolouring images:** that's a change, so `nd` is out.
- **Mixing into a film:** `by-sa` may pull the whole film under share-alike. Avoid it unless the user accepts that.
- **Nowhere to put credits:** `cc0` or `pdm`.

## Giving credit under CC BY
Give the **title, author, source link and licence with its link, and say if you changed it.** `ov.py credits --changes "Trimmed"` writes this. Put it where people can find it, such as a video description or an app's about page.

## Limits of any licence
- **Someone can upload what isn't theirs.** A licence is only as good as the person who applied it. A famous character or a commercial song marked CC0 is a warning sign, not a bargain. Skip it.
- **PDM isn't a promise.** It means someone believes a work is free of known copyright, and that can differ by country. It's most reliable from museums and archives on old works.
- **Other rights remain.** Licences cover copyright only. Trademarks, logos, a recognizable person's likeness and privacy rules still apply, especially for ads or endorsements.
- **A photo of an artwork has two layers:** the artwork and the photo. Both must be free.
- **Licences can't usually be withdrawn, but listings change.** `checked_on` in the manifest records when it was checked, so keep the manifest with the project as your evidence.
