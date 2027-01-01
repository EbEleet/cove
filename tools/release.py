#!/usr/bin/env python3
"""C0VE's calendar (web/releases.txt): updates, drops and the version number.

  python3 tools/release.py                            shows the calendar, with the version each line gets
  python3 tools/release.py "What changed"             an update, out now: the version goes up by one
  python3 tools/release.py --big "What changed"       a big update, out now: 1.2.7 becomes 1.3.0
  python3 tools/release.py --at "2027-02-01 08:30" --game CV-020 "Lights Out is out: ..."
                                                      a drop: the game stays locked until then, New York time

Run it once for every push to main that players can see. A drop needs nothing on its day: the site opens the game and
counts the new version by itself. Rebuilds the page."""
import re, subprocess, sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
ROOT = Path(__file__).resolve().parent.parent
F = ROOT / 'web/releases.txt'
NY = ZoneInfo('America/New_York')

def read(text=None):
    """[(when, what, text)], oldest first. build_gas.py uses this too"""
    out = []
    for l in (F.read_text(encoding='utf-8') if text is None else text).split('\n'):
        if not l.strip() or l.startswith('#'): continue
        p = [c.strip() for c in l.split('|')]
        if len(p) != 3 or not re.fullmatch(r'\d{4}-\d\d-\d\d \d\d:\d\d', p[0]) or not re.fullmatch(r'-|V\d+\.\d+|CV-\d{3} [a-z0-9-]+( CV-\d{3} [a-z0-9-]+)*', p[1]) or not p[2] or '<' in p[2]:
            sys.exit('web/releases.txt: this line is not "when | what opens | what changed": ' + l)
        out.append((datetime.strptime(p[0], '%Y-%m-%d %H:%M').replace(tzinfo=NY), p[1], p[2]))
    out.sort(key=lambda r: r[0])
    if not out or not out[0][1].startswith('V'): sys.exit('web/releases.txt: the oldest line has to start a version, like V1.2')
    return out

def numbered(L):
    v, out = [0, 0, 0], []
    for r in L:
        v = [*map(int, r[1][1:].split('.')), 0] if r[1][0] == 'V' else [v[0], v[1], v[2] + 1]
        out.append(('.'.join(map(str, v)), *r))
    return out

def add(line):
    T = F.read_text(encoding='utf-8').split('\n'); i = next(k for k, l in enumerate(T) if l.strip() and not l.startswith('#'))
    T.insert(i, line); head, rows = T[:i], [l for l in T[i:] if l.strip()]
    rows.sort(key=lambda l: l.split('|')[0], reverse=True); read('\n'.join(rows))
    F.write_text('\n'.join(head + rows) + '\n', encoding='utf-8')
    subprocess.run([sys.executable, str(ROOT / 'tools/build_gas.py')], check=True, stdout=subprocess.DEVNULL)

def main():
    a = sys.argv[1:]; opt = {}
    for k in ('--at', '--game'):
        if k in a: i = a.index(k); opt[k] = a[i + 1]; del a[i:i + 2]
    big = '--big' in a; text = ' '.join(x for x in a if x != '--big').strip(); now = datetime.now(NY)
    L = numbered(read())
    if text:
        if '|' in text or '<' in text: sys.exit('leave | and < out of the text')
        what = '-'
        if '--game' in opt:
            hub = (ROOT / 'web/index.html').read_text(encoding='utf-8'); m = re.search(r"\{code:'" + re.escape(opt['--game']) + r"'.*?src:'games/([\w-]+)/", hub)
            if not m: sys.exit(opt['--game'] + ' needs a line in GAMES in web/index.html, with its src, first')
            what = opt['--game'] + ' ' + m[1]
            if '--at' not in opt: sys.exit('a game needs --at "2027-02-01 08:30"')
        elif '--at' in opt: sys.exit('--at goes with --game')
        if big: x, y, _ = L[-1][0].split('.'); what = f'V{x}.{int(y) + 1}'
        when = opt.get('--at') or f'{now:%Y-%m-%d %H:%M}'
        if '--at' not in opt and now < L[0][1]: sys.exit(f"V{L[0][0]} isn't out yet, so this is still part of it. Nothing to add: just rebuild.")
        add(f'{when} | {what} | {text}'); L = numbered(read())
    for v, t, what, s in reversed(L): print(f"{'V' + v:8} {t:%a %b} {t.day}, {t:%Y %H:%M}  {'out   ' if t <= now else 'locked'}  {what:20} {s}")

if __name__ == '__main__': main()
