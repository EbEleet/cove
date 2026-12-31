"""Puts Brackwater together: web/games/brackwater/src/ -> web/games/brackwater/index.html (one page, 3D engine included).
Run from anywhere: python3 tools/build_brackwater.py"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = ROOT + '/web/games/brackwater/'
PARTS = ['util.js', 'rules.js', 'rules2.js', 'rules3.js', 'rules4.js', 'layout.js', 'clearings.js', 'grimmap.js', 'tombmap.js', 'vaultmap.js', 'bathmap.js', 'engine.js', 'mainmap.js', 'scourmap.js', 'seamap.js', 'town.js', 'bare.js', 'nature.js', 'ground.js', 'people.js', 'walk.js', 'scourfolk.js', 'folk.js', 'game.js', 'rooms.js', 'glow.js', 'grim.js', 'scour.js', 'sea.js', 'main.js', 'cities.js', 'skills.js', 'quests.js', 'arenas.js', 'grimplay.js', 'scourpeople.js', 'chef.js', 'wildplaces.js', 'isles.js', 'slag.js', 'cart.js', 'net.js', 'chartfolk.js', 'mainfolk.js', 'crownfolk.js', 'knights.js', 'cabinet.js', 'intro.js', 'fun.js', 'pit.js', 'events.js', 'maps.js', 'held.js', 'travel.js', 'songs.js', 'music.js', 'scourplay.js', 'undertow.js', 'arms.js', 'wild.js', 'runes.js', 'thrill.js', 'home.js', 'wyrm.js', 'sail.js', 'thal.js', 'qol.js', 'guide.js', 'social.js', 'room.js', 'mappics.js', 'atlas.js', 'chart.js', 'crown.js', 'citylife.js', 'lost.js', 'sixpics.js', 'six.js', 'tombs.js', 'heist.js', 'tide.js', 'tidenet.js', 'soak.js', 'first.js', 'drone.js', 'fx.js', 'pose.js', 'talk.js', 'frame.js']

def rd(f):
    with open(GAME + 'src/' + f, encoding='utf-8') as h: return h.read()
def safe(t): return t.replace('</script', '<\\/script')

page = '''<!DOCTYPE html>
<html lang="en" data-music="https://raw.githubusercontent.com/EbEleet/cove/main/web/games/brackwater/music/"><head><meta charset="utf-8">
<title>Brackwater</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Grenze:wght@500;700&display=swap">
<style>%s</style></head><body>
%s
<script type="text/plain" id="three">%s</script>
<script type="module">
%s
</script></body></html>
''' % (rd('style.css'), rd('body.html'), safe(rd('three.module.min.js')), safe('\n'.join(rd(f) for f in PARTS)))
with open(GAME + 'index.html', 'w', encoding='utf-8') as h: h.write(page)
print('brackwater %d KB' % (len(page.encode()) // 1024))
