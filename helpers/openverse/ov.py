#!/usr/bin/env python3
"""ov.py: search and download openly licensed audio and images through the Openverse API.

Standard library only. Run with: python3 -I ov.py <command> --help

  search  MEDIA "query"           look without downloading
  fetch   MEDIA "query" --out DIR  search, confirm each licence on its source, download the top n
  fetch   MEDIA --needs needs.json --out DIR    the same for a list of needs
  get     MEDIA ID... --out DIR    download results picked from a search
  related MEDIA ID                 works similar to one result
  check   manifest.json            re-confirm every licence in a manifest (do this before publishing)
  credits manifest.json            attribution text; exit 1 if a used file has no confirmed licence
  sheet   manifest.json out.png    contact sheet of downloaded images (needs pillow)
  sources MEDIA                    the sources Openverse indexes, with counts
  limits                           the rate limit left today
  register NAME DESC EMAIL         get an API key (the person does this, it uses their email)

MEDIA is audio or images. Exit codes: 0 ok, 1 something was not found or not confirmed, 2 bad usage or
API error, 3 rate limited.
"""
import argparse, hashlib, http.client, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

API = 'https://api.openverse.org/v1/'
UA = {'User-Agent': 'openverse-skill/1.0 (open media search and licence check)'}
CACHE = os.path.expanduser('~/.cache/openverse-skill')
CRED = os.path.expanduser('~/.config/openverse/credentials.json')
CACHE_HOURS = 24
ALL = ['cc0', 'pdm', 'by', 'by-sa', 'by-nc', 'by-nd', 'by-nc-sa', 'by-nc-nd', 'sampling+', 'nc-sampling+']
PRESETS = {'cc0': ['cc0'], 'free': ['cc0', 'pdm'], 'attribution': ['cc0', 'pdm', 'by'],
           'commercial': ['cc0', 'pdm', 'by', 'by-sa'], 'any': []}
NO_CACHE = False
UNREACHABLE_AFTER, NO_LICENCE_AFTER = 2, 5  # stop asking a source that keeps failing, so one bad host can't burn minutes
host_seen = {}


class RateLimited(Exception):
    pass


class ApiError(Exception):
    pass


def log(*a):
    print(*a, file=sys.stderr, flush=True)


# ---- HTTP ------------------------------------------------------------------------------------------
def fetch_url(url, timeout=40, headers=None, data=None):
    """GET or POST; returns (bytes, response headers)."""
    req = urllib.request.Request(url, headers={**UA, **(headers or {})}, data=data)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read(), r.headers


def token():
    """Bearer token when credentials exist; None means anonymous."""
    cid, sec = os.environ.get('OPENVERSE_CLIENT_ID'), os.environ.get('OPENVERSE_CLIENT_SECRET')
    if not cid and os.path.exists(CRED):
        c = json.load(open(CRED))
        cid, sec = c.get('client_id'), c.get('client_secret')
    if not cid or not sec:
        return None
    path = os.path.join(CACHE, 'token.json')
    if os.path.exists(path):
        t = json.load(open(path))
        if t.get('client_id') == cid and t.get('expires', 0) > time.time() + 60:
            return t['access_token']
    body = urllib.parse.urlencode(dict(client_id=cid, client_secret=sec, grant_type='client_credentials')).encode()
    try:
        raw, _ = fetch_url(API + 'auth_tokens/token/', data=body, headers={'Content-Type': 'application/x-www-form-urlencoded'})
    except urllib.error.HTTPError as e:
        log(f'API key rejected ({e.code}), continuing anonymously. A new key must be verified from its email first.')
        return None
    t = json.loads(raw)
    os.makedirs(CACHE, exist_ok=True)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w') as f:
        json.dump(dict(client_id=cid, access_token=t['access_token'], expires=time.time() + t.get('expires_in', 3600)), f)
    return t['access_token']


def api(path, params=None, use_cache=True):
    """JSON from the API. Repeats within a day come from a local cache, since anonymous use has 200 requests a day."""
    q = {k: v for k, v in (params or {}).items() if v not in (None, '')}
    url = API + path + ('?' + urllib.parse.urlencode(q) if q else '')
    cpath = os.path.join(CACHE, hashlib.sha256(url.encode()).hexdigest()[:32] + '.json')
    if use_cache and not NO_CACHE and os.path.exists(cpath) and time.time() - os.path.getmtime(cpath) < CACHE_HOURS * 3600:
        return json.load(open(cpath))
    tok = token()
    head = {'Authorization': 'Bearer ' + tok} if tok else {}
    for attempt in (1, 2, 3):
        try:
            raw, hdr = fetch_url(url, headers=head)
            break
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = int(e.headers.get('Retry-After') or 0)
                if attempt < 3 and 0 < wait <= 90:
                    log(f'  rate limited, waiting {wait} s')
                    time.sleep(wait + 1)
                    continue
                raise RateLimited(f'Openverse rate limit reached (Retry-After {wait or "not given"} s). Anonymous use allows 20 requests a minute and 200 a day.')
            detail = e.read().decode('utf8', 'ignore')[:300]
            raise ApiError(f'API {e.code} for {url}: {detail}')
        except (OSError, http.client.HTTPException) as e:
            if attempt == 3:
                raise ApiError(f'cannot reach Openverse: {e}')
            time.sleep(3 * attempt)
    for k, v in hdr.items():
        if k.lower().endswith('available-anon_sustained') and v.isdigit() and int(v) < 20:
            log(f'  only {v} anonymous API requests left today')
    d = json.loads(raw)
    os.makedirs(CACHE, exist_ok=True)
    json.dump(d, open(cpath, 'w'))
    return d


# ---- licences --------------------------------------------------------------------------------------
def display(code, version=None):
    """Human licence name. 'CC0 1.0' is the exact string other credit tools look for."""
    code = (code or '').lower()
    if code == 'cc0':
        return 'CC0 1.0'
    if code == 'pdm':
        return 'PDM 1.0'
    if code in ('sampling+', 'nc-sampling+'):
        return f'CC {code} {version or "1.0"}'
    return f'CC {code.upper()} {version}'.rstrip() if version else f'CC {code.upper()}'


DEED = re.compile(r'creativecommons\.org/(publicdomain/zero|publicdomain/mark|licenses/([a-z+-]+))/([\d.]+)?', re.I)


def deeds_in(text):
    """[(code, version)] for every Creative Commons deed linked in the text."""
    out = []
    for m in DEED.finditer(text):
        kind = m.group(1).lower()
        code = 'cc0' if kind.endswith('zero') else 'pdm' if kind.endswith('mark') else m.group(2).lower()
        out.append((code, m.group(3)))
    return out


def judge(expected, deeds):
    """Compare what Openverse says with what the source shows."""
    if not deeds:
        return 'unverified', None, 'the source page shows no licence link'
    for code, ver in deeds:
        if code == expected:
            return 'confirmed', display(code, ver), ''
    code, ver = deeds[0]
    return 'conflict', display(code, ver), f'Openverse says {display(expected)}, the source says {display(code, ver)}'


def freesound_deeds(page):
    """Only the sound's own licence link, so a comment or footer can't confirm it."""
    return deeds_in(' '.join(re.findall(r'<a[^>]+full license text[^>]+>', page))) or deeds_in(page)


WIKI = {'cc0': 'cc0', 'pd': 'pdm', 'public domain': 'pdm'}


def wikimedia_code(meta):
    """Openverse licence code from Wikimedia's extmetadata 'License' value, e.g. cc-by-sa-4.0."""
    v = (meta or '').strip().lower()
    if v in WIKI:
        return WIKI[v], None
    m = re.match(r'cc-([a-z-]+?)-(\d(?:\.\d)?)', v)
    return (m.group(1), m.group(2)) if m else (None, None)


def source_gave_up(url):
    """A note if this source has failed enough times in this run that asking again is pointless."""
    t = host_seen.get(urllib.parse.urlparse(url or '').netloc.lower(), {})
    if t.get('unreachable', 0) >= UNREACHABLE_AFTER:
        return 'this source cannot be reached from here'
    if t.get('nolicence', 0) >= NO_LICENCE_AFTER:
        return 'this source does not show licences in a way that can be read'
    return None


def check_licence(x):
    """check_source, remembering which sources keep failing."""
    url = x.get('foreign_landing_url') or ''
    note = source_gave_up(url)
    if note:
        return 'unverified', None, note
    status, shown, note = check_source(x)
    t = host_seen.setdefault(urllib.parse.urlparse(url).netloc.lower(), {})
    if note.startswith('could not read'):
        t['unreachable'] = t.get('unreachable', 0) + 1
    elif status == 'unverified':
        t['nolicence'] = t.get('nolicence', 0) + 1
    else:
        t.clear()
    return status, shown, note


def check_source(x):
    """Ask the source itself. Returns (status, licence name or None, note). Status: confirmed, conflict, unverified."""
    expected, url = (x.get('license') or '').lower(), x.get('foreign_landing_url') or ''
    host = urllib.parse.urlparse(url).netloc.lower()
    try:
        if host.endswith('commons.wikimedia.org'):  # regular pages have a wiki-wide footer licence, so use its API
            m = re.search(r'curid=(\d+)', url)
            if not m:
                return 'unverified', None, 'no Wikimedia page id in the link'
            q = urllib.parse.urlencode(dict(action='query', pageids=m.group(1), prop='imageinfo', iiprop='extmetadata', iiextmetadatafilter='License|LicenseShortName', format='json'))
            d = json.loads(fetch_url('https://commons.wikimedia.org/w/api.php?' + q)[0])
            page = next(iter(d.get('query', {}).get('pages', {}).values()), {})
            meta = (page.get('imageinfo') or [{}])[0].get('extmetadata', {})
            code, ver = wikimedia_code((meta.get('License') or {}).get('value'))
            return judge(expected, [(code, ver)] if code else [])
        if host.endswith('metmuseum.org'):  # its pages refuse scripts; its open API states public domain directly
            m = re.search(r'/(\d+)/?$', url)
            d = json.loads(fetch_url(f'https://collectionapi.metmuseum.org/public/collection/v1/objects/{m.group(1)}')[0])
            return judge(expected, [('cc0', '1.0')] if d.get('isPublicDomain') else [])
        page = fetch_url(url)[0].decode('utf8', 'ignore')
    except Exception as e:
        return 'unverified', None, f'could not read the source: {e}'
    return judge(expected, freesound_deeds(page) if 'freesound.org' in host else deeds_in(page))


# ---- search ----------------------------------------------------------------------------------------
def licences(arg):
    if arg in PRESETS:
        return PRESETS[arg]
    codes = [c.strip().lower() for c in arg.split(',') if c.strip()]
    bad = [c for c in codes if c not in ALL]
    if bad:
        raise ApiError(f'unknown licence {bad}; use {sorted(PRESETS)} or {ALL}')
    return codes


def search_params(a, q):
    p = dict(page_size=a.per_page, license=','.join(licences(a.license)), source=a.source, excluded_source=a.exclude_source,
             extension=a.extension, category=a.category, mature='true' if a.mature else None)
    if a.media == 'audio':
        p['length'] = a.length
    else:
        p['aspect_ratio'], p['size'] = a.aspect, a.size
    field = getattr(a, 'field', 'q')
    p[{'q': 'q', 'tags': 'tags', 'title': 'title'}[field]] = q
    return p


def passes(x, a, codes=None, max_dur=None, min_dur=None):
    """Filters the API can't apply itself. Also re-checks the licence, so a server change can't widen it."""
    if codes and (x.get('license') or '').lower() not in codes:
        return False
    if a.media == 'audio':
        d = (x.get('duration') or 0) / 1000
        max_dur = a.max_dur if max_dur is None else max_dur
        min_dur = a.min_dur if min_dur is None else min_dur
        if (max_dur and (not d or d > max_dur)) or (min_dur and d < min_dur):
            return False
    else:
        if (a.min_width and (x.get('width') or 0) < a.min_width) or (a.min_height and (x.get('height') or 0) < a.min_height):
            return False
    return True


def row(x, media):
    size = f"{(x.get('duration') or 0) / 1000:.1f}s" if media == 'audio' else f"{x.get('width') or '?'}x{x.get('height') or '?'}"
    return f"{x['id']}  {display(x.get('license'), x.get('license_version')):<12} {size:<10} {x.get('source', ''):<16} {(x.get('creator') or '')[:18]:<18} {(x.get('title') or '')[:48]}"


def cmd_search(a):
    d = api(a.media + '/', {**search_params(a, a.query), 'page': a.page})
    codes = licences(a.license)
    res = [x for x in d['results'] if passes(x, a, codes)]
    if a.json:
        print(json.dumps(res, indent=1))
        return 0
    print(f"{d.get('result_count')} results, page {d.get('page')} of {d.get('page_count')}; {len(res)} shown after filters. Licences are as Openverse states them, unconfirmed until fetched.")
    for x in res:
        print(row(x, a.media))
    if not d['results'] and a.category:
        log('Nothing found. Many works have no category, so --category hides them: try without it.')
    return 0 if res else 1


# ---- download --------------------------------------------------------------------------------------
def safe(s, n=40):
    return re.sub(r'[^A-Za-z0-9._-]+', '-', str(s)).strip('-.')[:n] or 'x'


def save_media(url, path, max_mb):
    """Stream to a temporary name so a failed download never looks finished. Returns sha256."""
    req = urllib.request.Request(url, headers=UA)
    h = hashlib.sha256()
    part, size = path + '.part', 0
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            ctype = (r.headers.get('Content-Type') or '').lower()
            if ctype.startswith(('text/html', 'application/json')):
                raise ApiError(f'got {ctype}, not media')
            with open(part, 'wb') as f:
                while True:
                    b = r.read(1 << 16)
                    if not b:
                        break
                    size += len(b)
                    if size > max_mb << 20:
                        raise ApiError(f'over the {max_mb} MB limit')
                    h.update(b)
                    f.write(b)
        if not size:
            raise ApiError('empty file')
        os.replace(part, path)
    finally:
        if os.path.exists(part):
            os.remove(part)
    return h.hexdigest()


def load_manifest(out):
    path = os.path.join(out, 'manifest.json')
    return path, (json.load(open(path)) if os.path.exists(path) else [])


def save_manifest(path, man):
    tmp = path + '.tmp'
    json.dump(man, open(tmp, 'w'), indent=1)
    os.replace(tmp, path)


def key(url):
    return str(url or '').rstrip('/').lower()


def take(x, media, need, query, out, man, mpath, a):
    """Confirm and download one result. Returns True if it was added."""
    label = (x.get('title') or x['id'])[:45]
    if key(x.get('foreign_landing_url')) in {key(m.get('page_url')) for m in man}:
        return False
    status, shown, note = check_licence(x)
    if status == 'conflict' or (status == 'unverified' and not a.allow_unverified):
        log(f'  skip {label}: {status.upper()}, {note}')
        return False
    path_ext = os.path.splitext(urllib.parse.urlparse(x['url']).path)[1].lower()
    ext = path_ext if re.fullmatch(r'\.[a-z0-9]{2,5}', path_ext) else '.' + safe(x.get('filetype') or 'bin', 5)
    fid = (re.findall(r'(\d+)/?$', x.get('foreign_landing_url') or '') or [x['id'][:8]])[0]
    ext = {'.mp32': '.mp3', '.jpeg': '.jpg'}.get(ext, ext)
    name = f"ov-{safe(x.get('source'), 20)}-{safe(fid, 16)}_{safe(need)}{ext}"
    dest = os.path.join(out, name)
    try:
        sha = save_media(x['url'], dest, a.max_mb)
    except Exception as e:
        log(f'  skip {label}: download failed, {e}')
        return False
    if sha in {m.get('sha256') for m in man}:
        os.remove(dest)
        log(f'  skip {label}: same file as one already downloaded')
        return False
    entry = dict(id=x['id'], need=need, query=query, media=a.media, file=os.path.abspath(dest), title=x.get('title') or '', author=x.get('creator') or '',
                 author_url=x.get('creator_url') or '', page_url=x.get('foreign_landing_url'), download_url=x['url'],
                 license_confirmed=shown if status == 'confirmed' else 'UNVERIFIED', license_openverse=display(x.get('license'), x.get('license_version')),
                 license_url=x.get('license_url'), check_note=note, checked_on=time.strftime('%Y-%m-%d'), source=x.get('source'), provider=x.get('provider'), sha256=sha,
                 attribution=x.get('attribution'), original_url=((x.get('alt_files') or [{}])[0] or {}).get('url'), bit_rate=x.get('bit_rate'), duration=(x.get('duration') or 0) / 1000 or None, width=x.get('width'), height=x.get('height'))
    man.append(entry)
    save_manifest(mpath, man)
    print(f"  {need}: {name}  {entry['license_confirmed']}  {label}", flush=True)
    return True


def cmd_fetch(a):
    if bool(a.needs) == bool(a.query):
        raise ApiError('give a query or --needs, not both')
    needs = json.load(open(a.needs)) if a.needs else [dict(need=a.need or a.query, query=a.query, n=a.n)]
    os.makedirs(a.out, exist_ok=True)
    mpath, man = load_manifest(a.out)
    short, told = [], set()
    for nd in needs:
        query, need, n, got = nd['query'], safe(nd.get('need') or nd['query']), nd.get('n', a.n), 0
        codes = licences(nd.get('license', a.license))
        b = argparse.Namespace(**{**vars(a), 'license': nd.get('license', a.license), 'source': nd.get('source', a.source)})
        for page in range(1, a.pages + 1):
            d = api(a.media + '/', {**search_params(b, query), 'page': page})
            for x in d['results']:
                if got >= n:
                    break
                gave_up = source_gave_up(x.get('foreign_landing_url')) if not a.allow_unverified else None
                if gave_up:
                    if gave_up not in told:
                        log(f"  {x.get('source')}: {gave_up}. Skipping the rest of it; --allow-unverified keeps its files, marked UNVERIFIED.")
                        told.add(gave_up)
                    continue
                if passes(x, a, codes, nd.get('max_dur'), nd.get('min_dur')) and take(x, a.media, need, query, a.out, man, mpath, a):
                    got += 1
                    time.sleep(a.pause)
            if got >= n or page >= (d.get('page_count') or 1):
                break
        print(f'{need}: {got} of {n} [{query}]', flush=True)
        if got < n:
            short.append(need)
    print(f'Manifest: {mpath}')
    if short:
        log(f'Short of the asked number: {short}. Try other wording, a wider --license, or --pages.')
        return 1
    return 0


def cmd_get(a):
    os.makedirs(a.out, exist_ok=True)
    mpath, man = load_manifest(a.out)
    bad = 0
    for i in a.ids:
        x = api(f'{a.media}/{i}/')
        need = safe(a.need or x.get('title') or i)
        if key(x.get('foreign_landing_url')) in {key(m.get('page_url')) for m in man}:
            print(f'  already downloaded: {i}')
        elif not take(x, a.media, need, f'id:{i}', a.out, man, mpath, a):
            bad += 1
        time.sleep(a.pause)
    return 1 if bad else 0


def cmd_related(a):
    d = api(f'{a.media}/{a.id}/related/')
    res = d['results']
    if a.json:
        print(json.dumps(res, indent=1))
        return 0
    for x in res:
        print(row(x, a.media))
    return 0 if res else 1


def cmd_check(a):
    """Licences can change or be wrong. Re-read each source and update the manifest."""
    man, bad = json.load(open(a.manifest)), 0
    for m in man:
        if 'license_openverse' not in m:
            continue  # came from another tool
        code = m['license_openverse'].replace('CC ', '').split(' ')[0].lower()
        status, shown, note = check_licence(dict(license=code, foreign_landing_url=m['page_url']))
        m['license_confirmed'], m['check_note'], m['checked_on'] = shown if status == 'confirmed' else status.upper(), note, time.strftime('%Y-%m-%d')
        print(f"{m['license_confirmed']:<12} {m['title'][:50]}  {note}")
        bad += status != 'confirmed'
        time.sleep(a.pause)
    save_manifest(a.manifest, man)
    return 1 if bad else 0


def cmd_credits(a):
    man = json.load(open(a.manifest))
    if a.used:
        wanted = {os.path.basename(u) for u in a.used}
        known = {os.path.basename(m['file']) for m in man}
        missing = sorted(wanted - known)
        man = [m for m in man if os.path.basename(m['file']) in wanted]
    else:
        missing = []
    bad = [m for m in man if m.get('license_confirmed') in (None, 'UNVERIFIED', 'CONFLICT')]
    seen = set()
    for m in sorted(man, key=lambda m: m['title'].lower()):
        if m in bad or m['page_url'] in seen:
            continue
        seen.add(m['page_url'])
        deed = f" ({m['license_url']})" if m.get('license_url') else ''
        changes = f' {a.changes}.' if a.changes else ''
        print(f"- \"{m['title']}\" by {m['author'] or 'unknown'}: {m['page_url']}, {m['license_confirmed']}{deed}.{changes}")
    for m in bad:
        log(f"NOT CREDITED, licence not confirmed: {m['file']} {m.get('check_note', '')}")
    for f in missing:
        log(f'NOT CREDITED, not in this manifest: {f}')
    return 1 if bad or missing else 0


def cmd_sheet(a):
    from PIL import Image, ImageDraw
    items = [m for m in json.load(open(a.manifest)) if m.get('media') == 'images']
    if not items:
        raise ApiError('no images in this manifest')
    cell, cols = 320, min(a.columns, len(items))
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * cell, rows * (cell + 44)), 'white')
    draw = ImageDraw.Draw(sheet)
    for i, m in enumerate(items):
        x, y = (i % cols) * cell, (i // cols) * (cell + 44)
        dims = '?'
        try:
            im = Image.open(m['file']).convert('RGB')
            dims = f'{im.width}x{im.height}'
            im.thumbnail((cell - 8, cell - 8))
            sheet.paste(im, (x + 4, y + 4))
        except Exception as e:
            draw.text((x + 8, y + 8), f'cannot open: {e}'[:45], fill='red')
        draw.text((x + 6, y + cell), f"{os.path.basename(m['file'])[:48]}", fill='black')
        draw.text((x + 6, y + cell + 15), f"{m['license_confirmed']}  {dims}", fill='black')
    sheet.save(a.out)
    print(a.out)
    return 0


def cmd_sources(a):
    for s in sorted(api(a.media + '/stats/'), key=lambda s: -s['media_count']):
        print(f"{s['media_count']:>12,}  {s['source_name']:<40} {s['display_name']}")
    return 0


def cmd_limits(a):
    tok = token()
    if tok:
        print(json.dumps(json.loads(fetch_url(API + 'rate_limit/', headers={'Authorization': 'Bearer ' + tok})[0]), indent=1))
        return 0
    with urllib.request.urlopen(urllib.request.Request(API + 'audio/?q=sound&page_size=1', headers=UA), timeout=30) as r:  # costs one request
        for k, v in r.headers.items():
            if 'ratelimit' in k.lower():
                print(f'{k}: {v}')
    print('No API key: anonymous limits. These counters did not fall during testing, so treat them as the limit, not as usage.')
    return 0


def cmd_register(a):
    if os.path.exists(CRED):
        raise ApiError(f'credentials already exist at {CRED}')
    body = json.dumps(dict(name=a.name, description=a.description, email=a.email)).encode()
    try:
        d = json.loads(fetch_url(API + 'auth_tokens/register/', data=body, headers={'Content-Type': 'application/json'})[0])
    except urllib.error.HTTPError as e:
        raise ApiError(f"Openverse refused the sign-up ({e.code}): {e.read().decode('utf8', 'ignore')[:400]}")
    os.makedirs(os.path.dirname(CRED), exist_ok=True)
    fd = os.open(CRED, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, 'w') as f:
        json.dump(dict(client_id=d['client_id'], client_secret=d['client_secret']), f)
    print(f'Saved to {CRED}. Openverse has emailed a verification link: click it before the key works.')
    return 0


# ---- command line ----------------------------------------------------------------------------------
def filters(p):
    p.add_argument('--license', default='cc0', help="cc0 (default), free (cc0,pdm), attribution (+by), commercial (+by-sa), any, or codes joined by commas")
    p.add_argument('--source', help='only these sources, comma separated (see: sources)')
    p.add_argument('--exclude-source')
    p.add_argument('--extension', help='file types, e.g. wav,flac or svg,png')
    p.add_argument('--category', help='audio: sound_effect, music, ...; images: photograph, illustration, digitized_artwork. Many works have none, so this can hide nearly everything')
    p.add_argument('--mature', action='store_true', help='include sensitive results')
    p.add_argument('--per-page', type=int, default=20, help='anonymous maximum is 20')
    p.add_argument('--length', help='audio: shortest, short, medium, long')
    p.add_argument('--max-dur', type=float, help='audio: seconds')
    p.add_argument('--min-dur', type=float, help='audio: seconds')
    p.add_argument('--aspect', help='images: tall, wide, square')
    p.add_argument('--size', help='images: small, medium, large')
    p.add_argument('--min-width', type=int)
    p.add_argument('--min-height', type=int)


def downloads(p):
    p.add_argument('--out', required=True, help='folder; manifest.json is kept here')
    p.add_argument('--allow-unverified', action='store_true', help='also keep files whose source shows no licence, marked UNVERIFIED. A source that contradicts Openverse is always refused')
    p.add_argument('--max-mb', type=int, default=200)
    p.add_argument('--pause', type=float, default=1.0, help='seconds between files, to be polite to sources')
    p.add_argument('--need', help='short label for file names')


def build():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--no-cache', action='store_true', help='ignore the 24 hour search cache')
    sub = ap.add_subparsers(dest='cmd', required=True)
    media = dict(choices=['audio', 'images'])

    p = sub.add_parser('search', help='look without downloading')
    p.add_argument('media', **media); p.add_argument('query'); filters(p)
    p.add_argument('--field', choices=['q', 'tags', 'title'], default='q', help='search everything, or only tags or titles')
    p.add_argument('--page', type=int, default=1); p.add_argument('--json', action='store_true')
    p.set_defaults(fn=cmd_search)

    p = sub.add_parser('fetch', help='search, confirm licences, download')
    p.add_argument('media', **media); p.add_argument('query', nargs='?'); filters(p); downloads(p)
    p.add_argument('--needs', help='JSON list: [{"need": "fire", "query": "fire roar", "n": 3, "max_dur": 30}]; a need may also set min_dur, license, source')
    p.add_argument('-n', type=int, default=3); p.add_argument('--pages', type=int, default=2)
    p.set_defaults(fn=cmd_fetch)

    p = sub.add_parser('get', help='download chosen results by id')
    p.add_argument('media', **media); p.add_argument('ids', nargs='+'); downloads(p)
    p.set_defaults(fn=cmd_get)

    p = sub.add_parser('related', help='works similar to one result')
    p.add_argument('media', **media); p.add_argument('id'); p.add_argument('--json', action='store_true')
    p.set_defaults(fn=cmd_related)

    p = sub.add_parser('check', help='re-confirm a manifest')
    p.add_argument('manifest'); p.add_argument('--pause', type=float, default=1.0)
    p.set_defaults(fn=cmd_check)

    p = sub.add_parser('credits', help='attribution text from a manifest')
    p.add_argument('manifest'); p.add_argument('--used', nargs='*', help='only these files')
    p.add_argument('--changes', help='what you changed, e.g. "Trimmed and mixed"; CC BY licences require saying so')
    p.set_defaults(fn=cmd_credits)

    p = sub.add_parser('sheet', help='contact sheet of images')
    p.add_argument('manifest'); p.add_argument('out'); p.add_argument('--columns', type=int, default=4)
    p.set_defaults(fn=cmd_sheet)

    p = sub.add_parser('sources', help='what Openverse indexes')
    p.add_argument('media', **media)
    p.set_defaults(fn=cmd_sources)

    p = sub.add_parser('limits', help='rate limit left')
    p.set_defaults(fn=cmd_limits)

    p = sub.add_parser('register', help='get an API key (the person runs this)')
    p.add_argument('name'); p.add_argument('description'); p.add_argument('email')
    p.set_defaults(fn=cmd_register)
    return ap


def main():
    global NO_CACHE
    a = build().parse_args()
    NO_CACHE = a.no_cache
    try:
        return a.fn(a)
    except RateLimited as e:
        log(e)
        return 3
    except (ApiError, OSError, http.client.HTTPException, json.JSONDecodeError, ImportError) as e:
        log(e)
        return 2


if __name__ == '__main__':
    sys.exit(main())
