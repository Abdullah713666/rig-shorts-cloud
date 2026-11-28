#!/usr/bin/env python3
"""Rig Shorts project folders.

  new_video.py new <slug> --title "What If You Dropped a Bowling Ball From Space?"
      -> $RS/videos/<NN>_<slug>/ (PROJECT.md, vo/, qa/, sound/), code in studio/src/videos/<NN>_<slug>/
         (copied from _template), public/videos/<NN>_<slug>/sfx/, and the composition V<NN><Name> registered in Root.tsx.
         NN = next free number (01, 02, ...): the folder number says how many videos exist.
  new_video.py list
      -> every video with its Status line.
"""
import argparse, datetime, os, re, shutil, sys

RS = os.environ.get('RS') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../..'))  # workspace root (setup/env.sh exports it)
VID = os.path.join(RS, 'videos')
ST = os.path.join(RS, 'studio')


def existing():
    out = []
    for d in sorted(os.listdir(VID)) if os.path.isdir(VID) else []:
        m = re.match(r'^(\d{2,})_(.+)$', d)
        if m and os.path.isdir(os.path.join(VID, d)):
            out.append((int(m.group(1)), d))
    return out


def status(d):
    p = os.path.join(VID, d, 'PROJECT.md')
    if not os.path.exists(p):
        return '(no PROJECT.md)'
    for line in open(p):
        if line.startswith('Status:'):
            return line.strip()
    return '(no Status line)'


def camel(slug):
    return ''.join(w.capitalize() for w in re.split(r'[^a-zA-Z0-9]+', slug) if w)


def new(slug, title):
    slug = re.sub(r'[^a-z0-9]+', '-', slug.lower()).strip('-')
    nums = [n for n, _ in existing()]
    nn = f'{(max(nums) + 1) if nums else 1:02d}'
    name = f'{nn}_{slug}'
    comp = f'V{nn}{camel(slug)}'
    vd = os.path.join(VID, name)
    for sub in ('', 'vo', 'qa', 'qa/crops', 'sound'):
        os.makedirs(os.path.join(vd, sub), exist_ok=True)
    today = datetime.date.today().isoformat()
    with open(os.path.join(vd, 'PROJECT.md'), 'w') as fh:
        fh.write(f'# {nn} {title}\n\nStatus: 1 topic picked\nComposition: {comp}\nCode: studio/src/videos/{name}/\n'
                 f'Assets: studio/public/videos/{name}/\n\n## Log\n- {today}: project created\n')
    code = os.path.join(ST, 'src', 'videos', name)
    if os.path.exists(code):
        sys.exit(f'{code} already exists')
    shutil.copytree(os.path.join(ST, 'src', 'videos', '_template'), code)
    for fn in os.listdir(code):
        p = os.path.join(code, fn)
        s = open(p).read()
        s = s.replace('__COMP__', comp).replace('__NN_SLUG__', name).replace('__TITLE__', title).replace('__NN__', nn)
        open(p, 'w').write(s)
    os.rename(os.path.join(code, 'Video.tsx'), os.path.join(code, f'{comp}.tsx'))
    os.makedirs(os.path.join(ST, 'public', 'videos', name, 'sfx'), exist_ok=True)
    root = os.path.join(ST, 'src', 'Root.tsx')
    r = open(root).read()
    imp = f"import {{{comp}, {comp}_FRAMES, {comp}Mix, {comp}MixDefault}} from './videos/{name}/{comp}';\n// @new-video-imports"
    cmp_ = (f'<Composition id="{comp}" component={{{comp}}} schema={{{comp}Mix}} defaultProps={{{comp}MixDefault}} durationInFrames={{{comp}_FRAMES}} fps={{30}} width={{1080}} height={{1920}} />\n'
            '    {/* @new-video-compositions */}')
    if '// @new-video-imports' not in r or '{/* @new-video-compositions */}' not in r:
        sys.exit('Root.tsx markers missing: add "// @new-video-imports" and "{/* @new-video-compositions */}"')
    r = r.replace('// @new-video-imports', imp, 1).replace('{/* @new-video-compositions */}', cmp_, 1)
    open(root, 'w').write(r)
    print(f'video {nn}: {vd}\ncode: {code}\ncomposition: {comp}')


def main():
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest='cmd', required=True)
    a = sp.add_parser('new'); a.add_argument('slug'); a.add_argument('--title', required=True)
    sp.add_parser('list')
    o = ap.parse_args()
    if o.cmd == 'new':
        new(o.slug, o.title)
    else:
        for n, d in existing():
            print(f'{d:40s} {status(d)}')


main()
