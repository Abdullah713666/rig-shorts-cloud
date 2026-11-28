#!/usr/bin/env python3
"""judge_sounds.py <spec.json>: every earshot judgement for one video in ONE process (the models load once).
Run with earshot's own python:  $ES -I judge_sounds.py spec.json
(the `earshot` command is not on PATH; the CLI is `$ES -m earshot ...`).

spec.json: [{"need": "wave crash", "query": "a huge ocean wave crashing", "glob": "$RS/sound/v05/*wave-crash*", "bed": false}, ...]
For each need: rank the candidates, find the best moment(s) of the winner (kind=texture for beds), realness of that
trim, and for beds the crackle test (water/wind must beat 'crackling static' by a wide margin, >90 %).
API shapes: rank() -> {'results': [{'path', 'z', 'verdict'}]}, find() -> {'segments': [{'start','end','z','kind'}]},
realness() -> {'p_real', 'verdict'}, match() -> {'summary', ...}."""
import glob, json, os, sys
from earshot import api
for n in json.load(open(sys.argv[1])):
    files = sorted(glob.glob(os.path.expanduser(os.path.expandvars(n['glob']))))
    if not files:
        print('==', n['need'], ': no files'); continue
    rows = api.rank(files, n['query'])['results']
    print('==', n['need'])
    for r in rows[:4]:
        print('   ', os.path.basename(r['path']), round(r['z'], 2), r.get('verdict', ''))
    best = rows[0]['path']
    segs = api.find(best, n['query'], top=3, kind='texture' if n.get('bed') else n.get('kind', 'auto'))['segments']
    for s in segs[:3]:
        print('    seg %.2f-%.2f z %.2f %s head %s tail %s' % (s['start'], s['end'], s['z'], s['kind'], s.get('head'), s.get('tail')))
    if segs:
        r = api.realness(best, start=segs[0]['start'], end=segs[0]['end'])
        print('    realness', r.get('p_real'), r.get('verdict'))
    if n.get('bed'):
        m = api.match(best, 'steady water or wind ambience', alts=['crackling static noise like frying', 'distorted microphone noise'])
        print('    crackle test:', m['summary'].split('Forced choice')[-1][:160])
