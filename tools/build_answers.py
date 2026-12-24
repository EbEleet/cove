"""Adds the extra answers in tools/answers/*.txt to both answer games.
Puffer Party: rewrites the PUFFER_DECKS line in web/games/puffer-party/index.html (safe to run again: anything already there is skipped).
Krillion: writes web/games/krillion/more.js, which Code.gs puts after Krillion's own question files."""
import json, os, re, unicodedata
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PP = R + '/web/games/puffer-party/index.html'


def norm(v):
    v = ''.join(c for c in unicodedata.normalize('NFD', v) if not 0x300 <= ord(c) <= 0x36f).lower()
    v = re.sub(r'^\s*the\s+', '', v).replace('+', 'plus').replace('#', 'sharp').replace('&', 'and')
    return re.sub(r'[^a-z0-9]', '', v)


def forms(k):
    s = {k, k + 's', k + 'es'}
    if k.endswith('s'): s.add(k[:-1])
    if k.endswith('es'): s.add(k[:-2])
    if k.endswith('ies'): s.add(k[:-3] + 'y')
    if k.endswith('y'): s.add(k[:-1] + 'ies')
    return s


extra = {}
for f in ('more.txt', 'more-data.txt'):
    for line in open(R + '/tools/answers/' + f, encoding='utf-8'):
        line = line.strip()
        if not line or line[0] == '#': continue
        q, a = line.split('|', 1)
        extra.setdefault(q, []).extend(x.strip() for x in a.split(';') if x.strip())

html = open(PP, encoding='utf-8').read()
m = re.search(r'<script>window\.PUFFER_DECKS=(\[.*?\]);?</script>', html, re.S)
decks = json.loads(m.group(1))
titles = {d[1] for d in decks}
assert not set(extra) - titles, set(extra) - titles
before = sum(d[3].count(';') + 1 for d in decks)
for d in decks:
    if d[1] not in extra: continue
    have = d[3].split(';'); last = have.pop()   # the rarest answer stays last
    seen = set()

    def keys(parts):
        out = [norm(p) for p in parts]
        if d[2]:
            w = parts[0].split()
            out += [norm(' '.join(w[i:])) for i in range(1, len(w))]
        return [k for k in out if k]
    for x in have + [last]:
        for k in keys(x.split('|')): seen |= forms(k)
    add = []
    for x in extra[d[1]]:
        parts = x.split('~'); full = [norm(p) for p in parts]
        if not full[0] or any(k in seen for k in full if k): continue
        for k in keys(parts): seen |= forms(k)
        add.append('|'.join(parts))
    # commoner extras go nearer the front, rarer ones nearer the end; the best known answers stay where they were
    n = len(have); out = []; j = 0
    for i, x in enumerate(have):
        out.append(x)
        while j < len(add) and .25 + .72 * j / len(add) <= (i + 1) / n: out.append(add[j]); j += 1
    d[3] = ';'.join(out + add[j:] + [last])
after = sum(d[3].count(';') + 1 for d in decks)
html = html[:m.start(1)] + json.dumps(decks, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + html[m.end(1):]
open(PP, 'w', encoding='utf-8').write(html)
big = [[d[1], '~'.join(d[3].split('|'))] for d in decks if d[1] in extra]
js = ('/* Krillion: the bigger answer lists (tools/build_answers.py makes this from tools/answers). Each one replaces the list of a question\n'
      '   Krillion already has, keeps its short-name rule, and leaves the One in a Krillion as it was. */\n'
      '(function(){var M=' + json.dumps(big, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + ';\n'
      'try{M.forEach(function(m){var r=RAW.find(function(x){return x[1]===m[0]});if(!r||r[2][0]!=="#")return;'
      'var pre=r[2][1]==="@"?"#@":"#",a=r[2].slice(pre.length).split(";"),k=a[a.length-1],b=m[1].split(";"),n=function(s){return norm(s.split("~")[0])};'
      'if(n(b[b.length-1])!==n(k)){b=b.filter(function(x){return n(x)!==n(k)});b.push(k)}'
      'var s={};b.forEach(function(x){s[n(x)]=1});var miss=a.filter(function(x){return !s[n(x)]});b.splice(Math.round(b.length*.6),0,...miss);r[2]=pre+b.join(";")})}catch(e){}})();\n')
open(R + '/web/games/krillion/more.js', 'w', encoding='utf-8').write(js)
print('answers', before, '->', after, '| smallest:', sorted((d[3].count(';') + 1, d[1]) for d in decks)[:8], '| krillion more.js', len(js) // 1024, 'KB')
