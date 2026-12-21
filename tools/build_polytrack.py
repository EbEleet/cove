#!/usr/bin/env python3
"""Pack PolyTrack so C0VE's script serves all of it (no GitHub Pages).

Usage: python3 tools/build_polytrack.py <path to a POLYTRACKC0VE checkout>

Writes apps-script/site/polytrack/:
  page.cove      the page the script serves: tools/polytrack/loader.js plus PolyTrack's index.html (ready to write)
  <name>.cove    packs of game files (JSON: {"f": {path: [mime, data, base64?]}}), about 3 MB each.
                 "core" packs load before the game starts; the rest (track files, thumbnails, flags) load when asked for.
Modules get their import.meta.url and relative imports turned into full addresses under BASE, which the loader's
import map points at blob: copies. Computed import() calls go through window.__ptImport.
"""
import base64, hashlib, json, os, re, sys, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'apps-script', 'site', 'polytrack')
LOADER = os.path.join(ROOT, 'tools', 'polytrack', 'loader.js')
BASE = 'https://ebeleet.github.io/POLYTRACKC0VE/'
PACK_MAX = 3_000_000

SKIP_DIRS = ('.git/', '.github/', 'workers/', 'licenses/', 'tools/fixtures/', 'tools/verifier/', 'images/icons/', 'public-snapshots')
SKIP_FILES = {'index.html', 'about.html', 'package.json', 'robots.txt', 'sitemap.xml', 'manifest.json',
              '.gitignore', '.gitattributes', '.nojekyll'}
SKIP_EXT = ('.md', '.ps1', '.cs', '.cjs', '.mp3', '.jsonc')
NODE = re.compile(r"""(?:\bfrom\s*|\bimport\s*)['"](?:node:[\w/]+|fs|fs/promises|path|url|child_process|os|crypto|worker_threads|http|https|zlib|stream|util|readline|module|assert|v8|perf_hooks)['"]""")
MIME = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
        '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
        '.ogg': 'audio/ogg', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.woff': 'font/woff',
        '.ttf': 'font/ttf', '.track': 'text/plain', '.txt': 'text/plain', '.html': 'text/html', '.xml': 'application/xml'}
TEXT = {'.js', '.mjs', '.css', '.json', '.svg', '.track', '.txt', '.html', '.xml'}
# classic page scripts that may call import(); worker scripts are left alone
CLASSIC_IMPORTS = re.compile(r'^(?:polytrack_062_patch|main\.bundle|\d+\.bundle|c0ve-overlay|public-name-policy|error_screen\.bundle)\.js$')


def ext(p):
    return os.path.splitext(p)[1].lower()


def lazy_group(p):
    e = ext(p)
    if p.startswith('images/countries/'):
        return 'flags'
    if p.startswith('tracks/') and e in ('.track', '.png', '.webp', '.jpg'):
        return 'tracks-' + p.split('/')[1] if p.count('/') >= 2 else 'tracks'
    if p.startswith('extra-tracks/') and e in ('.track', '.png', '.webp', '.jpg'):
        return 'extra-' + (p.split('/')[1] if p.count('/') >= 2 else 'root')
    if p.startswith('events/') and e == '.track':
        return 'event-tracks'
    if p.startswith('audio/'):
        return 'audio'
    return None


def canon(spec, frm):
    """full address (no ?query or #hash) for a relative module specifier, or None to leave it"""
    if spec.startswith(BASE):
        u = spec
    elif spec.startswith(('./', '../')):
        u = urllib.parse.urljoin(BASE + frm, spec)
    else:
        return None
    return u.split('#')[0].split('?')[0]


DYN_ANY = re.compile(r'(?<![\w$.])import\s*\(')


def fix_module(s, p):
    me = BASE + p
    s = s.replace('import.meta.url', json.dumps(me))

    def stat(m):
        c = canon(m.group(3), p)
        return m.group(1) + m.group(2) + c + m.group(2) if c else m.group(0)
    s = re.sub(r"""(\bfrom\s*)(["'])(\.{1,2}/[^"'\n]+?)\2""", stat, s)
    s = re.sub(r"""(\bimport\s*)(["'])(\.{1,2}/[^"'\n]+?)\2""", stat, s)

    def dyn_lit(m):
        c = canon(m.group(2), p)
        return 'import(' + json.dumps(c) + ')' if c else m.group(0)
    s = re.sub(r"""(?<![\w$.])import\s*\(\s*(["'])(\.{1,2}/[^"'\n]+?)\1\s*\)""", dyn_lit, s)
    # what's left is computed: send it through the loader
    s = re.sub(r"""(?<![\w$.])import\s*\((?!\s*"https://[^"\n]*"\s*\))""", '__ptImport(', s)
    return s


def fix_classic(s):
    return DYN_ANY.sub('__ptImport(', s)


def collect(src):
    files = {}
    for dp, dn, fn in os.walk(src):
        rel = os.path.relpath(dp, src).replace(os.sep, '/')
        rel = '' if rel == '.' else rel + '/'
        if rel.startswith(SKIP_DIRS):
            dn[:] = []
            continue
        for f in fn:
            p = rel + f
            if p in SKIP_FILES or f in SKIP_FILES or ext(p) in SKIP_EXT or p.startswith('images/cover') or ext(p) not in MIME:
                continue
            files[p] = os.path.join(dp, f)
    return files


def write_tracks(src):
    """web/pt-tracks.js: every known track by the first 48 characters of its id (what C0VE's boards use):
    [name, kind (o official, c community, e extra), little map picture, author, order]"""
    import io
    try:
        from PIL import Image
    except ImportError:
        Image = None

    def pic(rel):
        f = os.path.join(src, (rel or '').lstrip('./'))
        if not rel or not os.path.isfile(f) or not Image:
            return ''
        im = Image.open(f).convert('RGBA')
        if max(im.size) > 64:
            im.thumbnail((64, 64), Image.NEAREST)
        b = io.BytesIO()
        im.save(b, 'PNG', optimize=True)
        return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
    out = {}
    cat = json.load(open(os.path.join(src, 'tracks', 'catalog.json'), encoding='utf-8'))['tracks']
    meta = {m.get('thumbnail'): m for m in json.load(open(os.path.join(src, 'tracks', 'search-metadata.json'), encoding='utf-8'))}
    for i, t in enumerate(cat):
        m = meta.get(t.get('thumbnail')) or {}
        out[t['id'][:48]] = [t['name'], 'o' if t['type'] == 'official' else 'c', pic(t.get('thumbnail')), m.get('author') or ('Kodub' if t['type'] == 'official' else ''), i]
    extra = json.load(open(os.path.join(src, 'extra-tracks', 'catalog.json'), encoding='utf-8'))
    for i, t in enumerate(extra):
        k = str(t.get('trackId') or '')[:48]
        if len(k) == 48 and k not in out:
            out[k] = [t.get('name') or 'Extra track', 'e', pic(t.get('thumbnailUrl')), (t.get('author') or '')[:60], 1000 + i]
    js = ('/* PolyTrack\'s tracks for C0VE\'s racing boards. Made by tools/build_polytrack.py, do not edit */\n'
          'window.PT_TRACKS=' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\n')
    open(os.path.join(ROOT, 'web', 'pt-tracks.js'), 'w', encoding='utf-8').write(js)
    print('web/pt-tracks.js: %d tracks, %d KB' % (len(out), len(js.encode()) // 1024))


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = os.path.abspath(sys.argv[1])
    files = collect(src)
    data, skipped_node = {}, []
    for p, full in sorted(files.items()):
        e = ext(p)
        raw = open(full, 'rb').read()
        if e in TEXT:
            try:
                t = raw.decode('utf-8')
            except UnicodeDecodeError:
                data[p] = [MIME[e], base64.b64encode(raw).decode(), 1]
                continue
            if e == '.mjs':
                if NODE.search(t):
                    skipped_node.append(p)
                    continue
                t = fix_module(t, p)
            elif e == '.js' and CLASSIC_IMPORTS.match(p):
                t = fix_classic(t)
            data[p] = [MIME[e], t, 0]
        else:
            data[p] = [MIME[e], base64.b64encode(raw).decode(), 1]

    # multiplayer: the mod sends PolyTrack's invite socket to Firebase; on C0VE it goes to the script instead (tools/polytrack/c0ve-net.js)
    pp = data.get('polytrack_062_patch.js')
    assert pp and 'return new FirebaseSignalingSocket(target);' in pp[1], 'the mod changed how it makes the invite socket'
    pp[1] = pp[1].replace('return new FirebaseSignalingSocket(target);', 'return new (window.__coveSignalSocket||FirebaseSignalingSocket)(target);')

    # C0VE's own copy of the in-game C0VE board (the popup after a race) replaces the repo's
    mine = os.path.join(ROOT, 'tools', 'polytrack', 'c0ve-overlay.js')
    if os.path.isfile(mine):
        data['c0ve-overlay.js'] = [MIME['.js'], open(mine, encoding='utf-8').read(), 0]

    write_tracks(src)

    # PolyTrack's page, ready for the loader to write
    html = open(os.path.join(src, 'index.html'), encoding='utf-8').read()
    html = re.sub(r'<link\b[^>]*\brel="(?:preload|modulepreload|manifest|icon|shortcut icon|apple-touch-icon)"[^>]*>\s*', '', html)

    def path_of(v):
        c = canon(v if v.startswith(('./', '../')) else './' + v, '')
        return c[len(BASE):] if c and c.startswith(BASE) else None

    def tag_src(m):
        tag, attr, q, v = m.group(1), m.group(2), m.group(3), m.group(4)
        p = path_of(v)
        if not p or p not in data:
            return m.group(0)
        return '%s%s=%s{{PT:%s}}%s data-pt-%s=%s%s%s' % (tag, attr, q, p, q, attr, q, v, q)
    html = re.sub(r'(<script\b[^>]*?\s)(src)=(["\'])([^"\']+)\3', tag_src, html)
    html = re.sub(r'(<link\b[^>]*?\brel="stylesheet"[^>]*?\s)(href)=(["\'])([^"\']+)\3', tag_src, html)
    html = re.sub(r'(<link\b[^>]*?\s)(href)=(["\'])([^"\']+)\3(?=[^>]*\brel="stylesheet")', tag_src, html)

    def inline_url(m):
        v = m.group(2)
        p = path_of(v)
        if not p or p not in data:
            return m.group(0)
        d = data[p]
        b64 = d[1] if d[2] else base64.b64encode(d[1].encode()).decode()
        return "url('data:%s;base64,%s')" % (d[0], b64)
    html = re.sub(r"""url\(\s*(['"]?)(\./[^'")]+)\1\s*\)""", inline_url, html)
    html = re.sub(r'<head([^>]*)>', lambda m: '<head%s><base href="%s"><script type="importmap">{{PTIMPORTMAP}}</script>' % (m.group(1), BASE), html, count=1)
    assert '{{PTIMPORTMAP}}' in html and '{{PT:main.bundle.js}}' in html and '{{PT:polytrack_062_patch.js}}' in html, 'index.html changed shape'

    # packs: core first (everything the menu needs, all scripts/modules/styles), then groups that load on demand
    core, groups = [], {}
    for p in sorted(data):
        g = lazy_group(p)
        (groups.setdefault(g, []) if g else core).append(p)

    def split(paths, prefix):
        out, cur, size = [], {}, 0
        for p in paths:
            item = json.dumps([p, data[p]], separators=(',', ':'))
            if cur and size + len(item) > PACK_MAX:
                out.append(cur)
                cur, size = {}, 0
            cur[p] = data[p]
            size += len(item)
        if cur:
            out.append(cur)
        return [('%s-%d' % (prefix, i + 1), c) for i, c in enumerate(out)]

    packs = [(n, c, True) for n, c in split(core, 'core')]
    for g in sorted(groups):
        packs += [(n, c, False) for n, c in split(groups[g], g)]

    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.endswith('.cove') and f != 'c0ve-city.cove':   # C0VE City's copy lives here too (build_city.py)
            os.remove(os.path.join(OUT, f))
    meta, lazy = [], {}
    for n, c, is_core in packs:
        assert re.fullmatch(r'[a-z0-9-]{1,40}', n), n
        text = json.dumps({'f': c}, separators=(',', ':'), ensure_ascii=True)
        h = base64.b64encode(hashlib.md5(text.encode()).digest()).decode()
        open(os.path.join(OUT, n + '.cove'), 'w', encoding='utf-8').write(text)
        meta.append({'n': n, 'h': h, 'c': 1 if is_core else 0, 's': len(text)})
        if not is_core:
            for p in c:
                lazy[p] = n
    cfg = {'base': BASE, 'packs': meta, 'lazy': lazy, 'html': html}
    J = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=True).replace('<', '\\u003c')
    loader = open(LOADER, encoding='utf-8').read()
    net = open(os.path.join(ROOT, 'tools', 'polytrack', 'c0ve-net.js'), encoding='utf-8').read()
    page = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>PolyTrack</title><style>'
            'html,body{margin:0;height:100%;background:#16224a;color:#eaf4ff;font:600 15px/1.4 system-ui,sans-serif}'
            '#ptL{position:fixed;inset:0;display:grid;place-content:center;justify-items:center;gap:14px;text-align:center}'
            '#ptL p{margin:0}#ptT{width:min(340px,70vw);height:8px;border-radius:4px;background:#0c1430;overflow:hidden}'
            '#ptBar{height:100%;width:0;background:#9ad0ff;transition:width .3s}'
            '</style></head><body><div id="ptL"><p id="ptNote">Loading PolyTrack…</p><div id="ptT"><div id="ptBar"></div></div></div>'
            '<aside id="ptStartupFailure" hidden></aside>'
            '<script>window.__PT_CFG=' + J(cfg) + ';</script><script>' + net.replace('</script', '<\\/script') + '</script>'
            '<script>' + loader.replace('</script', '<\\/script') + '</script></body></html>')
    open(os.path.join(OUT, 'page.cove'), 'w', encoding='utf-8').write(page)
    # the same page as a backup file for the Apps Script project (HTML file "polytrack"); the packs' backup is in Drive
    note = ('<!-- C0VE PolyTrack backup page. Made by tools/build_polytrack.py. Code.gs only reads this when the page '
            'can\'t load from GitHub or from the saved copy in Drive. The game files themselves are saved in Drive by savePolyTrack. -->')
    open(os.path.join(ROOT, 'apps-script', 'polytrack.html'), 'w', encoding='utf-8').write(page.replace('<head>', '<head>' + note, 1))

    tot_core = sum(m['s'] for m in meta if m['c'])
    tot_lazy = sum(m['s'] for m in meta if not m['c'])
    print('files: %d (left out %d server-only modules)' % (len(data), len(skipped_node)))
    print('page.cove %d KB; core packs %d (%.1f MB); on-demand packs %d (%.1f MB)' % (
        len(page) // 1024, sum(1 for m in meta if m['c']), tot_core / 1e6, sum(1 for m in meta if not m['c']), tot_lazy / 1e6))
    for m in meta:
        print('  %-22s %6d KB %s' % (m['n'], m['s'] // 1024, 'core' if m['c'] else ''))


if __name__ == '__main__':
    main()
