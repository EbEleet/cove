#!/usr/bin/env python3
"""Writes apps-script/multiplayer.html: the multiplayer games (BombParty, Chess, WorldGuessr, Puffer Party) in one
file for the Apps Script project. The owner adds it there as an HTML file named "multiplayer". Code.gs uses it only
when a game can't come from GitHub or from the copy kept in Drive, so multiplayer still works with GitHub down.
Each game starts after a marker line: <!--@@C0VE-GAME name@@-->
"""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAMES = [('bombparty', 'web/games/bombparty/index.html'), ('chess', 'web/games/chess/index.html'),
         ('worldguessr', 'web/games/worldguessr/index.html'), ('puffer-party', 'web/games/puffer-party/index.html')]
out = ['<!-- C0VE multiplayer backup: BombParty, Chess, WorldGuessr and Puffer Party. Made by tools/build_mp.py.\n'
       '     Code.gs only reads this when a game can\'t load from GitHub or from the saved copy in Drive.\n'
       '     Don\'t edit it here: change the games in the repo, then rebuild and paste the new file. -->\n']
for name, path in GAMES:
    s = open(os.path.join(ROOT, path), encoding='utf-8').read()
    assert '<!--@@C0VE-GAME' not in s, name
    out.append('<!--@@C0VE-GAME %s@@-->\n%s\n' % (name, s))
dst = os.path.join(ROOT, 'apps-script', 'multiplayer.html')
open(dst, 'w', encoding='utf-8').write(''.join(out))
print('apps-script/multiplayer.html', os.path.getsize(dst) // 1024, 'KB')
