#!/usr/bin/env python3
"""The site's version number.

  python3 tools/version.py                        shows the version now
  python3 tools/version.py "What changed"         the next one (1.2.0 becomes 1.2.1), dated today in New York
  python3 tools/version.py --big "What changed"   a big update (1.2.7 becomes 1.3.0)

It adds a line to web/versions.txt and rebuilds the page. Run it once for every push to main that players can see."""
import re, subprocess, sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
ROOT = Path(__file__).resolve().parent.parent
F = ROOT / 'web/versions.txt'

def main():
    a = sys.argv[1:]; big = '--big' in a; text = ' '.join(x for x in a if x != '--big').strip()
    L = F.read_text(encoding='utf-8').split('\n'); i = next(k for k, l in enumerate(L) if re.match(r'\d+\.\d+\.\d+ \|', l))
    x, y, z = map(int, L[i].split('|')[0].strip().split('.'))
    if not text: print(f'{x}.{y}.{z}'); return
    if '|' in text or '<' in text: sys.exit('leave | and < out of the text')
    v = f'{x}.{y + 1}.0' if big else f'{x}.{y}.{z + 1}'
    L.insert(i, f"{v} | {datetime.now(ZoneInfo('America/New_York')):%Y-%m-%d} | {text}"); F.write_text('\n'.join(L), encoding='utf-8')
    subprocess.run([sys.executable, str(ROOT / 'tools/build_gas.py')], check=True, stdout=subprocess.DEVNULL)
    print('now', v)
main()
