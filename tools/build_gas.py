"""Builds the Apps Script site files from the site source in web/.
Run from anywhere: python3 tools/build_gas.py
Writes apps-script/site/index.cove (the hub, everything inlined, school Google sign-in) and
apps-script/site/krillion.cove (Krillion's backup copy in one page). Code.gs pulls these from GitHub."""
import io, base64, json, os, re, shutil, sys
sys.dont_write_bytecode = True
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = ROOT + '/web'
SRC = ROOT + '/apps-script/src'
SITE = ROOT + '/apps-script/site'

def rd(p, mode='r'):
    with open(p, mode) as f: return f.read()

def once(s, a, b, label=''):
    n = s.count(a)
    assert n == 1, ('expected one match', label or a[:80], n)
    return s.replace(a, b)

HOOK = ("(function(){if(typeof record!=='function'||parent===window)return;var orig=record;"
        "if(String(orig).indexOf('cove:result')>=0)return;window.record=function(h,d,p,kc){var out=orig.apply(this,arguments);"
        "try{var daily=typeof S==='object'&&S.mode==='daily';parent.postMessage({type:'cove:result',score:p,max:700,depth:d,krill:kc,"
        "mode:typeof S==='object'?S.mode:null,dno:daily?S.dno:null},'/')}catch(e){}return out}})()")

def esc_script(t): return re.sub(r'</script', r'<\\/script', t, flags=re.I)

# ---------------- index.cove ----------------
def build_index():
    s = rd(WEB + '/index.html')
    s = once(s, '<meta property="og:image" content="thumb.png">\n', '')
    s = once(s, '<link rel="stylesheet" href="wall.css">', '<style>\n' + rd(WEB + '/wall.css') + '\n</style>')
    s = once(s, '<script src="firebase-config.js"></script>\n', '')
    s = once(s, '<link rel="stylesheet" href="social.css">', '<style>\n' + rd(WEB + '/social.css') + '\n</style>')
    # the Social and Compete code shares the hub's script, so it goes inside it
    s = once(s, '/*@social.js@*/', esc_script(rd(WEB + '/social.js')))
    s = once(s, '/*@soon.js@*/', esc_script(rd(WEB + '/soon.js')))
    # the calendar (web/releases.txt), as the backup for the copy the script sends with the page
    sys.path.insert(0, ROOT + '/tools'); import release
    rels = release.read()
    for t, what, _ in rels:
        for code, folder in re.findall(r'(CV-\d{3}) ([a-z0-9-]+)', what):
            assert re.search(r"\{code:'" + code + r"'[^\n]*src:'games/" + folder + "/index\\.html'", s), 'web/releases.txt: ' + code + ' ' + folder + ' has no line like that in GAMES'
            assert os.path.exists(WEB + '/games/' + folder + '/index.html'), 'web/games/' + folder + '/index.html is missing'
    s = once(s, '/*@releases@*/', ','.join(json.dumps([int(t.timestamp() * 1000), what, text]) for t, what, text in rels))
    s = once(s, '<script src="clock.js"></script>', '<script>\n' + esc_script(rd(WEB + '/clock.js')) + '\n</script>')
    # the opening countdown: it borrows the hub's own title painter (seeded and piece)
    cd = rd(WEB + '/countdown.js')
    sd = re.search(r"^const seeded=.*$", rd(WEB + '/wall.js'), re.M).group(0)
    pf = s[s.index("const PFAM="):s.index("let pieceMode=null;")]
    cd = once(cd, '/*@piece@*/', "var esc=function(x){return x};\n" + sd + "\n" + pf)
    s = once(s, '<script src="countdown.js"></script>', '<script>\n' + esc_script(cd) + '\n</script>')
    adapter = rd(SRC + '/acct-gas.js')
    s = once(s, '<script type="module" src="account.js"></script>', '<script>\n' + esc_script(adapter) + '\n</script>')
    # no service worker on Apps Script
    s = re.sub(r"<script>/\* offline support \(see sw\.js\) \*/.*?</script>\n?", '', s, count=1, flags=re.S)
    assert 'serviceWorker' not in s
    s = once(s, '<script src="wall.js"></script>', '<script>\n' + esc_script(rd(WEB + '/wall.js')) + '\n</script>')
    s = once(s, '<script src="pt-tracks.js"></script>', '<script>\n' + esc_script(rd(WEB + '/pt-tracks.js')) + '\n</script>')
    # covers inline (the script serves one page, so no image files)
    for g in sorted(set(re.findall(r"shot:'games/([\w-]+)/shot\.jpg'", s))):
        # as webp: the same picture at about half the size, so the page opens faster
        b = io.BytesIO(); im = Image.open(WEB + '/games/' + g + '/shot.jpg').convert('RGB'); im.save(b, 'WEBP', quality=80, method=6)
        b64 = base64.b64encode(b.getvalue()).decode()
        s = once(s, "shot:'games/" + g + "/shot.jpg'", "shot:'data:image/webp;base64," + b64 + "'")
    # share link = the web app's link
    s = once(s, "const siteUrl=()=>(location.protocol==='file:'||/claude/.test(location.hostname))?SITE:location.href.split('#')[0];",
             "const siteUrl=()=>(window.COVE_GAS&&/^https:/.test(COVE_GAS.url))?COVE_GAS.url:SITE;")
    # games load into the player as one page each (srcdoc), so they share this page's storage for saves
    s = once(s, "function openGame(code,from){",
             "/* PolyTrack's own exit guard asks \"Leave site?\" whenever its page goes away; C0VE closing or restarting it is on purpose */\n"
             "function clearFrame(){try{const w=frame.contentWindow,x=w&&w.__polytrackExitGuard;if(x)x.allowReload()}catch(e){}frame.removeAttribute('srcdoc');frame.src='about:blank'}\n"
             "function fillFrame(g){say('Loading '+g.title+'…',true);if(g.externalUrl){frame.removeAttribute('srcdoc');frame.src=g.externalUrl;bootStart(g);return Promise.resolve()}return COVE_GAS.load(g).then(h=>{if(plGame===g&&!player.hidden){frame.removeAttribute('src');frame.srcdoc=h;bootStart(g)}},e=>{if(plGame===g)say(/cove-nogame/.test(String(e&&e.message||e))?'This game needs the newest C0VE script. Ask the site owner to update it.':'This game couldn\\'t load. Check the Wi-Fi, then press Restart.',true)})}\n"
             "function openGame(code,from){")
    s = once(s, "frame.title=g.title;frame.src='about:blank';player.hidden=false;", "frame.title=g.title;clearFrame();player.hidden=false;")
    s = once(s, "savesIn(g).catch(()=>{}).then(()=>{if(plGame===g&&!player.hidden){frame.src=g.src;bootStart(g)}});",
             "savesIn(g).catch(()=>{}).then(()=>{if(plGame===g&&!player.hidden)fillFrame(g)});")
    s = once(s, "bootN++;const sg=plGame;frame.src='about:blank';player.hidden=true;", "bootN++;const sg=plGame;clearFrame();player.hidden=true;")
    s = once(s, "if(plGame){bootN++;frame.src='about:blank';setTimeout(()=>{frame.src=plGame.src;bootStart(plGame)},30)}",
             "if(plGame){bootN++;const g=plGame;clearFrame();setTimeout(()=>fillFrame(g),30)}")
    assert "frame.src=g.src" not in s and "frame.src=plGame.src" not in s
    # theme music comes from the script as text
    s = once(s, "const r=await fetch('music/cove-theme.ogg');if(!r.ok)throw 0;MUS.buf=await AU.c.decodeAudioData(await r.arrayBuffer())",
             "MUS.buf=await AU.c.decodeAudioData(await COVE_GAS.music())")
    # COVE Account screen: school Google sign-in, so the only step is picking a username
    s = once(s, "'COVE Accounts aren\\'t switched on yet. You can still play as a guest.';\n}",
             "'COVE Accounts aren\\'t switched on yet. You can still play as a guest.';\n  gasGate();\n}\n"
             "function gasGate(){\n"
             "  if(!window.COVE_ACCT||!COVE_ACCT.google)return;\n"
             "  const off=ACCT.on===false;\n"
             "  if(off&&COVE_ACCT.reason==='nogoogle')$('#gOff').textContent='Open C0VE while you\\'re signed in to your school Google account to save your progress. You can still play as a guest.';\n"
             "  gate.querySelector('.gt-tabs').hidden=true;$('#gP').closest('.gt-f').hidden=true;$('#gP2Wrap').hidden=true;\n"
             "  $('#gUHint').hidden=off;$('#gUHint').textContent='3 to 16 letters, numbers or _. Don\\'t use your real name.';\n"
             "  $('#gGo').textContent='Start playing';$('#gGuest').hidden=!off;\n"
             "  const sm=gate.querySelector('.gt-small');sm.hidden=off;sm.textContent='You\\'re signed in with your school Google account. Pick a C0VE username to start. Nobody on C0VE sees your email.';\n"
             "}")
    s = once(s, "  const u=$('#gU').value.trim().toLowerCase(),p=$('#gP').value,msg=$('#gMsg');\n",
             "  const u=$('#gU').value.trim().toLowerCase(),p=$('#gP').value,msg=$('#gMsg');\n"
             "  if(window.COVE_ACCT&&COVE_ACCT.google){\n"
             "    if(!/^[a-z0-9_]{3,16}$/.test(u)){msg.textContent='Usernames are 3 to 16 letters, numbers or _.';$('#gU').focus();return}\n"
             "    if(!COVE_ACCT.enabled){msg.textContent='C0VE is still connecting. Try again in a second.';return}\n"
             "    gBusy=true;$('#gGo').disabled=true;msg.textContent='Setting up your account…';\n"
             "    try{signingUp=true;await COVE_ACCT.signUp(u);msg.textContent='';hideGate();toast({a:'Welcome to COVE, @'+u,b:'Your account is ready'})}\n"
             "    catch(err){signingUp=false;const c=String(err&&err.message||err);msg.textContent=/taken/.test(c)?'That username is taken. Try another one.':/format/.test(c)?'Usernames are 3 to 16 letters, numbers or _.':/nogoogle/.test(c)?'Sign in to your school Google account first.':'Something went wrong. Try again.'}\n"
             "    gBusy=false;$('#gGo').disabled=false;return;\n"
             "  }\n")
    s = once(s, '<button class="btn ghost sm" type="button" data-signout>Sign out</button>\';',
             '\'+(COVE_ACCT.google?\'<p class="set-note">Signed in with your school Google account. To use a different account, switch Google accounts in Chrome.</p>\':\'<button class="btn ghost sm" type="button" data-signout>Sign out</button>\');')
    s = s.replace('data-gate>Sign in or create account</button>', 'data-gate>\'+(window.COVE_ACCT&&COVE_ACCT.google?\'Pick a username\':\'Sign in or create account\')+\'</button>')
    for bad in ['firebase-config', 'account.js', "'music/", "/shot.jpg'", 'thumb.png']:
        assert bad not in s, bad
    return s

# ---------------- krillion.cove (backup copy, used when the GitHub repo can't be reached) ----------------
def build_krillion():
    base = WEB + '/games/krillion/game/'
    s = rd(base + 'index.html')
    def inline_js(m): return '<script>' + esc_script(rd(base + m.group(1))) + '</script>'
    last = [m.end() for m in re.finditer(r'<script src="js/data/[^"]+"></script>', s)][-1]   # C0VE's bigger answer lists (tools/build_answers.py)
    s = s[:last] + '<script>' + esc_script(rd(WEB + '/games/krillion/more.js')) + '</script>' + s[last:]
    s, n = re.subn(r'<script src="([^"]+\.js)"></script>', inline_js, s)
    assert n >= 15, n
    s = once(s, '<link rel="stylesheet" href="css/styles.css">', '<style>' + rd(base + 'css/styles.css') + '</style>')
    s = once(s, '</body></html>', '<script>' + HOOK + '</script>\n</body></html>')
    assert not re.search(r'src="js/|href="css/', s)
    return s

# ---------------- Puffer Party's rules live in two places (the game page and Code.gs); they must match ----------------
def check_puffer_rules():
    def rules(path):
        t = rd(path)
        m = re.search(r'/\* PPE:BEGIN.*?/\* PPE:END \*/', t, re.S)
        assert m, 'no Puffer Party rules in ' + path
        return m.group(0)
    game, server = rules(WEB + '/games/puffer-party/index.html'), rules(os.path.join(ROOT, 'apps-script', 'Code.gs'))
    if game != server:
        raise SystemExit('Puffer Party rules differ between web/games/puffer-party/index.html and apps-script/Code.gs. Copy the PPE block so both match.')
    print('puffer rules     match')

def main():
    check_puffer_rules()
    os.makedirs(SITE, exist_ok=True)
    files = {'index.cove': build_index(), 'krillion.cove': build_krillion()}
    for n, t in files.items():
        with open(SITE + '/' + n, 'w', encoding='utf-8') as f: f.write(t)
        print('%-16s %6d KB' % (n, len(t.encode()) // 1024))

main()
