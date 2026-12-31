"""Builds the small party games from tools/party/ into web/games/<name>/index.html. Run it after editing any of them.
Party Games is one page with six games in it: party-games.js is the front, and each game is <name>.js + <name>.css around the shared
shell.js and shell.css. Four of the six also share table.js and table.css. A game not in Party Games gets a page of its own (SOLO)."""
import base64, io, os
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = R + '/tools/party/'
rd = lambda n: open(D + n, encoding='utf-8').read()
def page(name, title, fonts, styles, script):
    h = ('<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>' + title + '</title>\n'
         '<!-- made by tools/build_party.py from tools/party/: edit there -->\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=' + fonts + '&display=swap">\n'
         + styles + '</head>\n<body>\n<div id="app"></div>\n<script>\n"use strict";\n' + script + '\nboot();\n</script>\n</body>\n</html>\n')
    os.makedirs(R + '/web/games/' + name, exist_ok=True)
    open(R + '/web/games/' + name + '/index.html', 'w', encoding='utf-8').write(h); print('%-11s %4d KB' % (name, len(h.encode()) // 1024))

# the six games in Party Games: its code (the hub, Code.gs and the rooms use it), file name, and whether it's a table game
SIX = [('dm', 'bones', 1), ('cc', 'crosstown', 0), ('nc', 'no-cap', 1), ('tf', 'turf', 1), ('bs', 'deep-six', 0), ('fc', 'four-cans', 1)]
def cover(n):
    b = io.BytesIO(); Image.open(D + 'covers/' + n + '.jpg').convert('RGB').resize((360, 360), Image.LANCZOS).save(b, 'WEBP', quality=74, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
st = lambda who, css, on=False: '<style data-gs="' + who + '" media="' + ('all' if on else 'not all') + '">\n' + css + '</style>\n'
page('party-games', 'Party Games', 'Alfa+Slab+One&family=Bowlby+One&family=Overpass:wght@400;700;900&family=Rubik+Spray+Paint&family=Shrikhand&family=Ultra',
     '<style>\n' + rd('shell.css') + '</style>\n' + st('front', rd('party-games.css'), True) + st(' '.join(g for g, _, t in SIX if t), rd('table.css')) + ''.join(st(g, rd(n + '.css')) for g, n, _ in SIX) + st(' '.join(g for g, _, _ in SIX), rd('party-room.css')),
     'let GAME = null; const PICK = {}, DEF = {}, COVERS = {' + ', '.join(g + ': "' + cover(n) + '"' for g, n, _ in SIX) + '};\n' + rd('shell.js') + rd('table.js')
     + ''.join('\nDEF.' + g + ' = () => {\n' + rd(n + '.js') + '\nreturn GAME;\n};\n' for g, n, _ in SIX) + rd('party-games.js'))

# games with a page of their own: name, title, fonts, parts
SOLO = [('got-next', 'Build a Player', 'Rubik:wght@400..900', ['got-next-data.js', 'got-next.js', 'got-next-scene.js', 'got-next-league.js', 'got-next-career.js', 'got-next-block.js'])]
for name, title, fonts, parts in SOLO:
    page(name, title, fonts, '<style>\n' + rd('shell.css') + rd(name + '.css') + '</style>\n', 'const PICK = null;\n' + ''.join(rd(f) for f in parts) + rd('shell.js'))
