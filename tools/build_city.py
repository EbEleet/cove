"""Builds C0VE City into one page: web/city/index.html (three.js, its bloom pass, the city code, styles and markup).
Run from anywhere: python3 tools/build_city.py
  --preview DIR   also writes DIR/index.html, a copy that runs on its own with the game posters built in."""
import base64, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CITY = os.path.join(ROOT, 'web', 'city')
rd = lambda p, m='r': open(p, m, **({} if 'b' in m else {'encoding': 'utf-8'})).read()

def esc_script(t): return re.sub(r'</script', r'<\\/script', t, flags=re.I)

three = rd(os.path.join(CITY, 'vendor', 'three.min.js'))
three = re.sub(r'^console\.warn\([^\n]*\),\n', 'void 0,\n', three, count=1)
assert three.startswith('void 0,'), three[:80]

# three.js's post-processing examples (MIT) are ES modules; this turns them into one plain script that fills CITYFX
FX_FILES = ['CopyShader', 'LuminosityHighPassShader', 'OutputShader', 'Pass', 'MaskPass', 'ShaderPass', 'EffectComposer', 'RenderPass', 'UnrealBloomPass', 'OutputPass']
def fx_script():
    out = ['/* three.js r160 post-processing (examples/jsm), MIT license, https://threejs.org */', '(function () {', 'const FX = window.CITYFX = {};']
    for f in FX_FILES:
        s = rd(os.path.join(CITY, 'vendor', 'fx', f + '.js'))
        s = re.sub(r"import\s*\{([^}]*)\}\s*from\s*'three';", lambda m: 'var {' + m.group(1) + '} = THREE;', s)
        s = re.sub(r"import\s*\{([^}]*)\}\s*from\s*'\.{1,2}/[^']*';", lambda m: 'var {' + m.group(1) + '} = FX;', s)
        s, n = re.subn(r'export\s*\{([^}]*)\};', lambda m: 'Object.assign(FX, {' + m.group(1) + '});', s)
        assert n == 1 and 'import ' not in s and 'export ' not in s, f
        out.append('{ /* ' + f + ' */\n' + s + '\n}')
    out.append('})();')
    return '\n'.join(out)

PARTS = ['data.js', 'gfx.js', 'world.js', 'title.js', 'actors.js', 'sound.js', 'ui.js', 'net.js', 'main.js']

def page(extra=''):
    src = lambda p: rd(os.path.join(CITY, 'src', p))
    return ('<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<title>C0VE City</title>\n'
            '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
            '<link href="https://fonts.googleapis.com/css2?family=Saira+Stencil+One&family=Sedgwick+Ave+Display&display=swap" rel="stylesheet">\n'
            '<style>\n' + src('style.css') + '</style>\n</head>\n' + src('body.html') +
            '<script>\n/* three.js r160, MIT license, https://threejs.org */\n' + esc_script(three) + '\n</script>\n' +
            ''.join('<script>\n' + esc_script(src(p)) + ('\n' + extra if p == 'data.js' and extra else '') + '</script>\n' for p in PARTS) +
            '</body>\n</html>\n')

html = page()
out = os.path.join(CITY, 'index.html')
open(out, 'w', encoding='utf-8').write(html)
print('wrote', out, len(html) // 1024, 'KB')
# a second copy where getPtPack can find it: Code.gs versions from before the city can only hand out files from this folder
open(os.path.join(ROOT, 'apps-script', 'site', 'polytrack', 'c0ve-city.cove'), 'w', encoding='utf-8').write(html)

if '--preview' in sys.argv:
    d = sys.argv[sys.argv.index('--preview') + 1]
    hub = rd(os.path.join(ROOT, 'web', 'index.html'))
    shots = {}
    for m in re.finditer(r"\{code:'(CV-\d+)'[^\n]*?shot:'(games/[\w-]+/shot\.jpg)'", hub):
        p = os.path.join(ROOT, 'web', m.group(2))
        if os.path.exists(p): shots[m.group(1)] = 'data:image/jpeg;base64,' + base64.b64encode(rd(p, 'rb')).decode()
    extra = 'CITY.FALLBACK_GAMES.forEach(function (g) { g.shot = (' + repr(shots).replace("'", '"') + ')[g.code] || null; });'
    # the icon art, so the copy that runs on its own shows real C0VE cubes
    i0 = hub.index('const lnS'); art = hub[i0:hub.index('const CUBE_NAMES', i0)] + hub[hub.index('function cubeSvg('):hub.index('const AV_NAMES')]
    extra += '\n(function(){' + art + "CITY.ICONS=function(n,c1,c2){return cubeSvg(n).replace('<svg class=\"cube\"','<svg xmlns=\"http://www.w3.org/2000/svg\" class=\"cube\"').split('var(--k1)').join(c1).split('var(--k2)').join(c2)};})();"
    os.makedirs(d, exist_ok=True)
    meta = ('<title>C0VE City</title>\n<meta name="claude:search" content="C0VE City is a 3D city you walk around, seen from above at a fixed angle, where every game sits in a market booth on a central square. '
            'Click or use WASD to walk, ride a five-line subway between districts, fill a passport with stamps, and open taped game posters. '
            'Low-poly buildings at dusk with lit windows, caution tape and graffiti; similar to a top-down town hub in a browser RPG.">')
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(page(extra).replace('<title>C0VE City</title>', meta, 1))
    print('wrote preview', os.path.join(d, 'index.html'), len(shots), 'posters')
