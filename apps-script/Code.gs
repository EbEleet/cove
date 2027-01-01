/* C0VE on Google Apps Script.

   The site lives on GitHub (github.com/EbEleet/cove): this script pulls the hub, the games and the music from
   there, keeps a copy for 10 minutes, and saves the last working copy in your Drive in case GitHub can't be
   reached. Krillion comes straight from its own repo (nathan-vincent-dev/krillion-answers). Push to GitHub and
   C0VE updates itself.

   Players make a C0VE account (username + password). No Google account is needed to play, and passwords are
   only kept as a one-way scramble. The first account made is the admin.
   Player data lives in a Drive folder named "C0VE data" that this script makes.

   Deploy as a web app: Execute as "Me", Who has access "Anyone". */

var GITHUB = { repo: 'EbEleet/cove', branch: 'main' };
var KRILLION = { repo: 'nathan-vincent-dev/krillion-answers', branch: 'main', folder: 'Krillion Daily Dive (4)/' };
/* PolyTrack: this script serves all of it. tools/build_polytrack.py packs the game (from EbEleet/POLYTRACKC0VE) into
   apps-script/site/polytrack/: page.cove is the page, and the game asks for the rest in packs with getPtPack */
var PT_DIR = 'apps-script/site/polytrack/';
/* where each piece of the site lives in the repo */
var FILES = {
  'index': 'apps-script/site/index.cove',
  'krillion': 'apps-script/site/krillion.cove',          /* backup copy, used when Krillion's own repo can't be read */
  'hold-the-lagoon': 'web/games/hold-the-lagoon/index.html',
  'levels': 'web/games/levels/index.html',
  'puffer-party': 'web/games/puffer-party/index.html',
  'bombparty': 'web/games/bombparty/index.html',
  'aura': 'web/games/aura/index.html',
  'chess': 'web/games/chess/index.html',
  'arena': 'web/games/arena/index.html',
  'boost-ball': 'web/games/boost-ball/index.html',
  'party-games': 'web/games/party-games/index.html',
  'got-next': 'web/games/got-next/index.html',            /* Build a Player */
  'first-light': 'web/games/first-light/index.html',
  'woods': 'web/games/woods/index.html',
  'worldguessr': 'web/games/worldguessr/index.html',
  'brackwater': 'web/games/brackwater/index.html',       /* tools/build_brackwater.py puts it together */
  'city': 'web/city/index.html',                         /* C0VE City (tools/build_city.py): the Games tab as a city */
  'music': 'web/music/cove-theme.ogg',
  'tape': 'web/tape.txt',                                /* the inside jokes on the opening's caution tape */
  'releases': 'web/releases.txt',                        /* the calendar: every update and every drop */
  'polytrack': PT_DIR + 'page.cove'
};
var GAME_FILES = ['krillion', 'hold-the-lagoon', 'levels', 'puffer-party', 'bombparty', 'polytrack', 'aura', 'chess', 'arena', 'worldguessr', 'city', 'boost-ball', 'party-games', 'got-next', 'first-light', 'woods', 'brackwater'];
var SITE_CACHE_SECS = 600;   /* pushes show up within about 10 minutes (run clearSiteCache to see them now) */
var BOARD_CACHE_SECS = 60;
var DATA_FOLDER = 'C0VE data', SITE_FOLDER = 'C0VE site';
var REQ = {};                 /* boards already read during this one request */
var TOKEN = '';               /* the signed-in player's key for this request (sent with every batch) */

/* tells the C0VE hub how a Krillion dive went (added to Krillion's page when it's put together here) */
var KRILLION_HOOK = "(function(){if(typeof record!=='function'||parent===window)return;var orig=record;" +
  "if(String(orig).indexOf('cove:result')>=0)return;window.record=function(h,d,p,kc){var out=orig.apply(this,arguments);" +
  "try{var daily=typeof S==='object'&&S.mode==='daily';parent.postMessage({type:'cove:result',score:p,max:700,depth:d,krill:kc," +
  "mode:typeof S==='object'?S.mode:null,dno:daily?S.dno:null},'/')}catch(e){}return out}})()";

/* ---------------- the page ---------------- */
function doGet(e) {
  var fresh = !!(e && e.parameter && e.parameter.fresh);
  var html = asset_('index', fresh);
  if (!html) {
    return HtmlService.createHtmlOutput('<p style="font:16px/1.5 sans-serif;padding:24px;max-width:520px">C0VE can\'t load its files right now. ' +
      'If this keeps happening, run setupCheck in the script editor to see what\'s wrong.</p>').setTitle('C0VE');
  }
  html = html.split('__COVE_URL__').join(ScriptApp.getService().getUrl());
  html = html.split('__COVE_TAPE__').join(tapeJson_());
  html = html.split('__COVE_RELEASES__').join(JSON.stringify(releases_()).replace(/</g, '\\u003c'));
  html = html.split('__COVE_NOW__').join(String(Date.now()));   /* the real time, so a wrong clock can't open anything early (web/clock.js) */
  return HtmlService.createHtmlOutput(html).setTitle('C0VE').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* the caution tape's inside jokes from web/tape.txt: one per line, lines starting with # are notes */
function tapeJson_() {
  var s = '';
  try { s = asset_('tape', false) || ''; } catch (e) {}
  var out = [];
  String(s).split(/\r?\n/).forEach(function (l) { l = l.trim(); if (l && l.charAt(0) !== '#' && out.length < 100) out.push(l.slice(0, 60)); });
  return JSON.stringify(out).replace(/</g, '\\u003c');
}

/* ---------------- drops: the calendar in web/releases.txt ----------------
   Every line is [when, what opens, what changed]: when is in ms, and 0 means it's on hold. The page works out the version number,
   the locks and the news from it. Admins can move a drop from the site (Profile > Admins > Drops): that's kept in the script
   property "drops" as { what: { to, was } } and counts until the line's own time is changed in the file. */
var NY_ = 'America/New_York';
function clock() { return Date.now(); }
function ny_(t) { return Number(Utilities.parseDate(String(t).replace('T', ' '), NY_, 'yyyy-MM-dd HH:mm').getTime()); }
function moved_() { try { var m = JSON.parse(props_().getProperty('drops') || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } }
function releases_() {
  var out = [], mv = moved_(), s = '';
  try { s = asset_('releases', false) || ''; } catch (e) {}
  String(s).split(/\r?\n/).forEach(function (l) {
    if (l.charAt(0) === '#' || !l.trim()) return;
    var p = l.split('|').map(function (x) { return x.trim(); }), t = 0;
    try { t = ny_(p[0]); if (Utilities.formatDate(new Date(t), NY_, 'yyyy-MM-dd HH:mm') !== p[0]) t = 0; } catch (e) {}
    /* a line with a typo in it keeps its game on hold, so a slip can't let a game out early */
    if (!t || p.length !== 3) { var c = l.match(/CV-\d{3} [a-z0-9-]+/g); if (c) out.push([0, c.join(' '), '']); return; }
    var m = Object.prototype.hasOwnProperty.call(mv, p[1]) ? mv[p[1]] : null;
    out.push([m && m.was === t ? m.to : t, p[1], p[2]]);
  });
  return out;
}
/* is this game's folder still waiting for its drop? */
function lockedGame_(name) { return releases_().some(function (r) { return (!r[0] || r[0] > Date.now()) && r[1].split(' ').indexOf(name) > 0; }); }
function adminDrops() {
  if (!isAdmin_(member_())) throw new Error('cove-notadmin');
  var mv = moved_(), now = Date.now();
  return { now: now, l: releases_().filter(function (r) { return /^CV-/.test(r[1]) && (!r[0] || r[0] > now - 7 * 864e5); }).map(function (r) {
    return { what: r[1], t: r[0], ny: r[0] ? Utilities.formatDate(new Date(r[0]), NY_, 'yyyy-MM-dd HH:mm').replace(' ', 'T') : '', text: r[2], moved: !!(mv[r[1]] && mv[r[1]].to === r[0]) };
  }) };
}
/* how: 'at' (New York time, 2027-01-11T08:30), 'now', 'hold', or 'back' to the calendar's own time */
function adminDrop(what, how, when) {
  if (!isAdmin_(member_())) throw new Error('cove-notadmin');
  what = String(what || '');
  locked_(function () {
    var mv = moved_(), p = props_(), was = 0;
    String(asset_('releases', false) || '').split(/\r?\n/).forEach(function (l) { var c = l.split('|'); if (l.charAt(0) !== '#' && c.length === 3 && c[1].trim() === what) was = ny_(c[0].trim()); });
    if (!was || !/^CV-/.test(what)) throw new Error('cove-nodrop');
    if (how === 'back') delete mv[what];
    else {
      if (how === 'at' && !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(String(when))) throw new Error('cove-when');
      mv[what] = { to: how === 'hold' ? 0 : how === 'now' ? Date.now() : ny_(when), was: was };
    }
    p.setProperty('drops', JSON.stringify(mv));
  });
  return adminDrops();
}

/* a game's page, or the theme music (as base64 text) */
/* the multiplayer games are also kept inside this Apps Script project, in the HTML file "multiplayer"
   (tools/build_mp.py makes it). It's the last backup: used only when GitHub and the copy in Drive both fail */
var MP_LOCAL = ['bombparty', 'chess', 'worldguessr', 'puffer-party'];
function localGame_(name) {
  /* PolyTrack's page has its own backup file, "polytrack" (its game files are kept in Drive by savePolyTrack) */
  if (name === 'polytrack') { try { var pt = HtmlService.createHtmlOutputFromFile('polytrack').getContent(); return pt.length > 1000 ? pt : null; } catch (e) { return null; } }
  if (MP_LOCAL.indexOf(name) < 0) return null;
  try {
    var all = HtmlService.createHtmlOutputFromFile('multiplayer').getContent(), tag = '<!--@@C0VE-GAME ';
    var a = all.indexOf(tag + name + '@@-->'); if (a < 0) return null;
    a = all.indexOf('\n', a) + 1;
    var b = all.indexOf(tag, a);
    var s = all.slice(a, b < 0 ? all.length : b).replace(/\n$/, '');
    return s.length > 200 ? s : null;
  } catch (e) { return null; }
}
/* Run this from the editor (setupCheck runs it too): saves every PolyTrack pack in Drive right now, so PolyTrack keeps
   working if GitHub goes down. Packs that are already saved and up to date are skipped */
function savePolyTrack() {
  var page = asset_('polytrack', true) || '', m = page.match(/window\.__PT_CFG=(\{[\s\S]*?\});<\/script>/), packs = [];
  try { packs = m ? JSON.parse(m[1]).packs || [] : []; } catch (e) {}
  if (!packs.length) { Logger.log('PolyTrack: could not read its page, so no packs were saved.'); return 0; }
  var p = props_(), saved = 0, kb = 0;
  packs.forEach(function (k) {
    var had = p.getProperty('h:pt-' + k.n) === k.h;
    try { var s = getPtPack(k.n, k.h); kb += s.length / 1024; saved++; if (!had) Logger.log('saved  ' + k.n + '  (' + Math.round(s.length / 1024) + ' KB)'); }
    catch (e) { Logger.log('MISSING ' + k.n + '  (' + (e && e.message || e) + ')'); }
  });
  var ok = packs.every(function (k) { return p.getProperty('h:pt-' + k.n) === k.h; });
  Logger.log('PolyTrack: ' + saved + ' of ' + packs.length + ' packs in Drive (' + Math.round(kb / 1024) + ' MB)' + (ok ? ', all up to date.' : '. Some are older copies, run this again when GitHub is reachable.'));
  return saved;
}
function getGame(name) {
  name = String(name || '');
  if (GAME_FILES.indexOf(name) < 0) {
    /* a game added after this script was pasted: it only has to be on the site's own list, in web/games/<name>/index.html */
    if (FILES[name] || !/^[a-z0-9][a-z0-9-]{1,30}$/.test(name) || String(asset_('index', false) || '').indexOf("src:'games/" + name + "/index.html'") < 0) throw new Error('cove-nogame');
    FILES[name] = 'web/games/' + name + '/index.html';
  }
  if (lockedGame_(name)) throw new Error('cove-locked');   /* not out yet */
  var s = asset_(name, false);
  if (!s) throw new Error('cove-nofile');
  return s;
}
function getMusic() { return asset_('music', false) || ''; }
/* one pack of PolyTrack's files. h is the pack's MD5 from page.cove: the copy kept in Drive is used while it matches,
   otherwise the pack comes from GitHub (and is kept). Packs are a few MB, so they skip CacheService */
function getPtPack(name, h) {
  name = String(name || ''); h = String(h || '');
  if (!/^[a-z0-9-]{1,40}$/.test(name)) throw new Error('cove-nofile');
  var key = 'pt-' + name, p = props_();
  if (h && p.getProperty('h:' + key) === h) { var kept = lastGood_(key); if (kept) return kept; }
  var s = null;
  try { s = fetchText_(raw_(GITHUB.repo, GITHUB.branch, PT_DIR + name + '.cove')); } catch (e) { Logger.log(String(e && e.message || e)); }
  if (s) { keep_(key, s); return s; }
  s = lastGood_(key) || fromDriveFolder_(key);
  if (!s) throw new Error('cove-nofile');
  return s;
}

/* ---------------- site files: GitHub first, then the last working copy, then a "C0VE site" Drive folder ---------------- */
/* Google gives a home account 50,000 script property reads and writes a day, and checking who's signed in reads a few on every trip:
   a full house would use the day's worth in under an hour, and then nobody could sign in. So what's read is remembered, in REQ for
   this request and in the cache for everybody, and a write goes to both right away. Inside a locked step everything that step might
   change is read fresh. Passwords and reset codes are never put in the cache. Something changed by hand in Project Settings can take
   10 minutes to show. Always go through props_(), never PropertiesService */
var PROPS_ = {
  raw: function () { return PropertiesService.getScriptProperties(); },
  /* how many seconds the cache may keep it; 0 is never */
  secs: function (k, v) { return /^(pw|rc):/.test(k) || (v == null && /^(u|n):/.test(k)) ? 0 : /^(u:|n:|salt$|dataFolder$)/.test(k) ? 21600 : /^k:/.test(k) ? 3600 : 600; },
  got: function (k, v) {
    (LOCKED_ ? (REQ.prl = REQ.prl || {}) : {})[k] = v; (REQ.pr = REQ.pr || {})[k] = v;
    var t = PROPS_.secs(k, v);
    try { var c = CacheService.getScriptCache(); if (t) c.put('P:' + k, v == null ? '-' : '=' + v, t); else if (!/^(pw|rc):/.test(k)) c.remove('P:' + k); } catch (e) {}
    return v;
  },
  getProperty: function (k) {
    var m = LOCKED_ && !/^(u:|salt$|dataFolder$)/.test(k) ? REQ.prl || (REQ.prl = {}) : REQ.pr || (REQ.pr = {});
    if (Object.prototype.hasOwnProperty.call(m, k)) return m[k];
    if (m === REQ.pr && PROPS_.secs(k, '')) { var c = null; try { c = CacheService.getScriptCache().get('P:' + k); } catch (e) {} if (c) return (m[k] = c === '-' ? null : c.slice(1)); }
    return PROPS_.got(k, PROPS_.raw().getProperty(k));
  },
  /* fetch a few from the cache in one go */
  warm: function (ks) {
    try { var g = CacheService.getScriptCache().getAll(ks.map(function (k) { return 'P:' + k; })), m = REQ.pr || (REQ.pr = {}); ks.forEach(function (k) { var c = g['P:' + k]; if (c) m[k] = c === '-' ? null : c.slice(1); }); } catch (e) {}
  },
  getProperties: function () { return PROPS_.raw().getProperties(); },
  setProperty: function (k, v) { v = String(v); PROPS_.raw().setProperty(k, v); PROPS_.got(k, v); return PROPS_; },
  setProperties: function (o) { PROPS_.raw().setProperties(o); for (var k in o) PROPS_.got(k, String(o[k])); return PROPS_; },
  deleteProperty: function (k) { PROPS_.raw().deleteProperty(k); PROPS_.got(k, null); return PROPS_; }
};
function props_() { return PROPS_; }

function raw_(repo, branch, path) {
  return 'https://raw.githubusercontent.com/' + repo + '/' + branch + '/' + path.split('/').map(encodeURIComponent).join('/');
}
function fetchText_(url) {
  var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
  if (r.getResponseCode() !== 200) throw new Error('cove-fetch ' + r.getResponseCode() + ' ' + url);
  return r.getContentText('UTF-8');
}
function fromGitHub_(name) {
  var path = FILES[name], url = raw_(GITHUB.repo, GITHUB.branch, path);
  if (/\.ogg$/.test(path)) {
    var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
    if (r.getResponseCode() !== 200) throw new Error('cove-fetch ' + r.getResponseCode());
    return Utilities.base64Encode(r.getContent());
  }
  return fetchText_(url);
}
/* games put together from their own repos */
var BUILDERS = { krillion: function () { return krillionFromRepo_(); } };
/* Krillion straight from its repo: index.html plus every script and stylesheet it uses, all put into one page */
function krillionFromRepo_() {
  var base = function (p) { return raw_(KRILLION.repo, KRILLION.branch, KRILLION.folder + p); };
  var html = fetchText_(base('index.html'));
  /* C0VE's bigger answer lists go right after Krillion's own (web/games/krillion/more.js); without them it plays with its own */
  var more = ''; try { more = fetchText_(raw_(GITHUB.repo, GITHUB.branch, 'web/games/krillion/more.js')); } catch (e) {}
  var last = html.lastIndexOf('<script src="js/data/'), cut = last < 0 ? -1 : html.indexOf('</script>', last);
  if (more && cut > 0) html = html.slice(0, cut + 9) + '<script>' + more.replace(/<\/script/gi, '<\\/script') + '</script>' + html.slice(cut + 9);
  var srcs = [], m, rs = /<script src="([^"]+)"><\/script>/g, rl = /<link rel="stylesheet" href="([^":]+)">/g;
  while ((m = rs.exec(html))) srcs.push(m[1]);
  while ((m = rl.exec(html))) srcs.push(m[1]);
  if (!srcs.length) throw new Error('cove-krillion-empty');
  var got = UrlFetchApp.fetchAll(srcs.map(function (p) { return { url: base(p), muteHttpExceptions: true }; }));
  var body = {};
  got.forEach(function (r, i) { if (r.getResponseCode() !== 200) throw new Error('cove-fetch ' + srcs[i]); body[srcs[i]] = r.getContentText('UTF-8'); });
  html = html.replace(/<script src="([^"]+)"><\/script>/g, function (_, p) { return '<script>' + body[p].replace(/<\/script/gi, '<\\/script') + '</script>'; });
  html = html.replace(/<link rel="stylesheet" href="([^":]+)">/g, function (_, p) { return '<style>' + body[p].replace(/<\/style/gi, '<\\/style') + '</style>'; });
  var at = html.lastIndexOf('</body>');
  return at < 0 ? html + '<script>' + KRILLION_HOOK + '</script>' : html.slice(0, at) + '<script>' + KRILLION_HOOK + '</script>\n' + html.slice(at);
}
function asset_(name, fresh) {
  var key = 'a:' + name;
  if (!fresh) { var hit = cget_(key); if (hit != null) return hit; }
  var s = null, tries = [];
  if (BUILDERS[name]) tries.push(BUILDERS[name]);
  if (FILES[name]) tries.push(function () { return fromGitHub_(name); });
  for (var i = 0; i < tries.length && !s; i++) { try { s = tries[i](); } catch (e) { Logger.log(String(e && e.message || e)); } }
  if (s) keep_(name, s);
  else s = lastGood_(name) || fromDriveFolder_(name) || localGame_(name);
  if (s) cput_(key, s, SITE_CACHE_SECS);
  return s;
}
/* the last copy that worked, kept in your Drive (only rewritten when it changes) */
function keep_(name, s) {
  try {
    var h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s, Utilities.Charset.UTF_8)), p = props_();
    if (p.getProperty('h:' + name) === h) return;
    wj_('site-' + name, s); p.setProperty('h:' + name, h);
  } catch (e) {}
}
function lastGood_(name) { try { var s = rj_('site-' + name, null); return typeof s === 'string' && s ? s : null; } catch (e) { return null; } }
/* last resort: files uploaded by hand to a Drive folder named "C0VE site" (index.cove, krillion.cove, ...) */
function fromDriveFolder_(name) {
  try {
    var it = DriveApp.getFoldersByName(SITE_FOLDER);
    while (it.hasNext()) { var d = it.next(); if (d.isTrashed()) continue; var f = newest_(d, name + '.cove'); if (f) return f.getBlob().getDataAsString('UTF-8'); }
  } catch (e) {}
  return null;
}

function folder_(propKey, name, create) {
  var p = props_(), id = p.getProperty(propKey);
  if (id) {
    try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {}
  }
  var it = DriveApp.getFoldersByName(name), best = null;
  while (it.hasNext()) { var x = it.next(); if (!x.isTrashed() && (!best || x.getLastUpdated() > best.getLastUpdated())) best = x; }
  if (!best && create) best = DriveApp.createFolder(name);
  if (best) p.setProperty(propKey, best.getId());
  return best;
}
/* newest file with that name (re-uploading can leave two with the same name) */
function newest_(folder, name) {
  var it = folder.getFilesByName(name), best = null;
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed() && (!best || f.getLastUpdated() > best.getLastUpdated())) best = f; }
  return best;
}

/* CacheService holds 100 KB per entry, so long text is stored in pieces */
function cget_(key) {
  try {
    var c = CacheService.getScriptCache(), n = c.get(key + ':n');
    if (n == null) return null;
    n = +n; var keys = [];
    for (var i = 0; i < n; i++) keys.push(key + ':' + i);
    var got = c.getAll(keys), out = '';
    for (var j = 0; j < n; j++) { if (got[keys[j]] == null) return null; out += got[keys[j]]; }
    return out;
  } catch (e) { return null; }
}
function cput_(key, s, secs) {
  try {
    var o = {}, parts = [], at = 0, step = 24000;
    while (at < s.length) {
      var end = Math.min(s.length, at + step), c = s.charCodeAt(end - 1);
      if (end < s.length && c >= 0xD800 && c <= 0xDBFF) end--;   /* never split an emoji in half */
      parts.push(s.slice(at, end)); at = end;
    }
    if (!parts.length) parts.push('');
    if (parts.length > 80) return;
    for (var i = 0; i < parts.length; i++) o[key + ':' + i] = parts[i];
    o[key + ':n'] = String(parts.length);
    CacheService.getScriptCache().putAll(o, secs);
  } catch (e) {}
}
function cdel_(key) { try { CacheService.getScriptCache().remove(key + ':n'); } catch (e) {} }

/* ---------------- player data (Drive folder "C0VE data") ---------------- */
function dfile_(name) {
  var c = CacheService.getScriptCache(), id = c.get('id:' + name);
  if (id) { try { var f = DriveApp.getFileById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  var g = newest_(folder_('dataFolder', DATA_FOLDER, true), name);
  if (g) c.put('id:' + name, g.getId(), 21600);
  return g;
}
function rj_(name, def) {
  var f = dfile_(name), s = null;
  if (!f) return def;
  /* Drive trips now and then. Taking that for an empty file would blank a board for everyone, or save over it, so try again and
     then stop with an error: the page keeps what it had and asks again */
  for (var i = 0; ; i++) {
    try { s = f.getBlob().getDataAsString('UTF-8'); break; }
    catch (e) { if (i > 1) throw new Error('cove-busy'); Utilities.sleep(350 * (i + 1)); }
  }
  try { return s ? JSON.parse(s) : def; } catch (e) { return def; }
}
function wj_(name, v) {
  var s = JSON.stringify(v), f = dfile_(name);
  if (f) { f.setContent(s); return; }
  f = folder_('dataFolder', DATA_FOLDER, true).createFile(name, s, MimeType.PLAIN_TEXT);
  CacheService.getScriptCache().put('id:' + name, f.getId(), 21600);
}
/* one writer at a time; a locked step that calls another locked step just carries on */
var LOCKED_ = false;
function locked_(fn) {
  if (LOCKED_) return fn();
  var l = LockService.getScriptLock();
  if (!l.tryLock(20000)) throw new Error('cove-busy');
  LOCKED_ = true; REQ.prl = {};
  try { return fn(); } finally { LOCKED_ = false; REQ.prl = null; l.releaseLock(); }
}

/* ---------------- who is playing ---------------- */
function email_() { var e = ''; try { e = Session.getActiveUser().getEmail() || ''; } catch (x) {} return String(e).toLowerCase(); }
function owner_() { var e = ''; try { e = Session.getEffectiveUser().getEmail() || ''; } catch (x) {} return String(e).toLowerCase(); }
function salt_() {
  var p = props_(), s = p.getProperty('salt');
  if (s) return s;
  return locked_(function () { var t = p.getProperty('salt'); if (!t) { t = Utilities.getUuid(); p.setProperty('salt', t); } return t; });
}
function hash_(s) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)).replace(/=+$/, ''); }
/* older accounts were tied to a Google email; the owner can still claim theirs by setting a password */
function emailUid_() { var e = email_(); return e ? hash_(salt_() + '|' + e).slice(0, 20) : ''; }
/* a signed-in player's key is their ID plus a signature only this script can make. A new password changes `k:<uid>`, so every key made
   before it stops working; an account that never changed its password has no `k:`, and its key is the same as always */
function tok_(uid) { var k = props_().getProperty('k:' + uid); return uid + '.' + hash_(salt_() + '|tok|' + uid + (k ? '|' + k : '')).slice(0, 32); }
function pwHash_(uid, pw) { var h = pw; for (var i = 0; i < 150; i++) h = hash_(salt_() + '|pw|' + uid + '|' + h); return h; }
function uid_() {
  var t = String(TOKEN || ''), i = t.indexOf('.');
  if (i < 1 || tok_(t.slice(0, i)) !== t) throw new Error('cove-signin');
  return t.slice(0, i);
}
function uname_(uid) { return props_().getProperty('u:' + uid); }
function member_() { var uid = uid_(), n = uname_(uid); if (!n) throw new Error('cove-noname'); return uid; }
function admins_() { try { var a = JSON.parse(props_().getProperty('admins') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function isAdmin_(uid) { var e = email_(); return (!!e && e === owner_()) || admins_().indexOf(uid) >= 0; }
function bans_() { try { var a = JSON.parse(props_().getProperty('bans') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function dev_(d) { return String(d || '').replace(/[^\w ·.-]/g, '').slice(0, 40); }
function log_(uid, how, device) {
  var list = rj_('l-' + uid, []);
  if (!Array.isArray(list)) list = [];
  list.unshift({ at: Date.now(), how: how, device: dev_(device) });
  wj_('l-' + uid, list.slice(0, 8));
}

/* ---------------- account ---------------- */
function boot(device) {
  var uid = null; try { uid = uid_(); } catch (e) {}
  var name = uid && uname_(uid), out = { admin: !!name && isAdmin_(uid), news: news_() };
  if (!name) { out.user = null; return out; }
  out.user = { uid: uid, uname: name };
  out.profile = rj_('p-' + uid, null);
  /* one "back again" line in the sign-in log per day */
  var day = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'), p = props_();
  if (p.getProperty('seen:' + uid) !== day) { p.setProperty('seen:' + uid, day); log_(uid, 'back again', device); }
  return out;
}
function signUp(name, pw, device) {
  name = String(name || '').toLowerCase(); pw = String(pw || '');
  if (!/^[a-z0-9_]{3,16}$/.test(name)) throw new Error('cove-format');
  if (pw.length < 6 || pw.length > 100) throw new Error('cove-weak weak-password');
  if (reservedTag_(name) && admins_().length) throw new Error('cove-reserved');
  var uid = locked_(function () {
    var p = props_(), had = p.getProperty('n:' + name);
    if (had) {
      if (!p.getProperty('pw:' + had) && had === emailUid_()) { p.setProperty('pw:' + had, pwHash_(had, pw)); return had; }
      throw new Error('cove-taken email-already-in-use');
    }
    var id = hash_(Utilities.getUuid() + '|' + Date.now()).slice(0, 20), o = {};
    o['u:' + id] = name; o['n:' + name] = id; o['pw:' + id] = pwHash_(id, pw);
    if (!admins_().length) o.admins = JSON.stringify([id]);
    p.setProperties(o);
    cdel_('allu'); REQ.allu = null;
    return id;
  });
  log_(uid, 'new account', device);
  feedAdd_({ k: 'join', uid: uid, tag: name });
  return { uid: uid, uname: name, tok: tok_(uid), admin: isAdmin_(uid), profile: rj_('p-' + uid, null) };
}
function signIn(name, pw, device) {
  name = String(name || '').toLowerCase();
  var c = CacheService.getScriptCache(), fk = 'fail:' + name, fails = +(c.get(fk) || 0);
  if (fails >= 8) throw new Error('cove-slow too-many-requests');
  var p = props_(), uid = p.getProperty('n:' + name), h = uid && p.getProperty('pw:' + uid);
  if (!h || h !== pwHash_(uid, String(pw || ''))) { c.put(fk, String(fails + 1), 600); throw new Error('cove-login invalid-credential'); }
  log_(uid, 'signed in', device);
  return { uid: uid, uname: name, tok: tok_(uid), admin: isAdmin_(uid), profile: rj_('p-' + uid, null) };
}
/* ---------------- passwords ----------------
   Accounts have no email, so there are two ways to a new password: the old one, in Settings, or a one-time code from an admin.
   rc:<uid> is a code that's waiting: { h: its hash, t: when it stops working }. "resets" in Drive is who asked for one. */
var RC_ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', RC_MS = 24 * 3600e3, RS_MS = 7 * 864e5;
function rcNorm_(c) { return String(c || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); }
function rcHash_(uid, c) { return hash_(salt_() + '|rc|' + uid + '|' + rcNorm_(c)); }
function pwOk_(pw) { pw = String(pw || ''); if (pw.length < 6 || pw.length > 100) throw new Error('cove-weak weak-password'); return pw; }
/* saves a new password and signs out every device that was signed in with the old one */
function pwSet_(uid, pw) {
  locked_(function () {
    var p = props_(), old = tok_(uid), o = {};
    o['pw:' + uid] = pwHash_(uid, pw); o['k:' + uid] = hash_(Utilities.getUuid()).slice(0, 12);
    p.setProperties(o); if (p.getProperty('rc:' + uid)) p.deleteProperty('rc:' + uid);
    try { pc_().remove('bwu:' + hash_('bw|' + old)); } catch (e) {}
  });
}
function pwChange(old, pw, device) {
  var uid = member_(), name = uname_(uid), c = pc_(), fk = 'fail:' + name, fails = +(c.get(fk) || 0), h = props_().getProperty('pw:' + uid);
  if (fails >= 8) throw new Error('cove-slow too-many-requests');
  if (!h || h !== pwHash_(uid, String(old || ''))) { c.put(fk, String(fails + 1), 600); throw new Error('cove-oldpw'); }
  pw = pwOk_(pw); if (pw === String(old)) throw new Error('cove-samepw');
  pwSet_(uid, pw); c.remove(fk); log_(uid, 'password changed', device);
  return { tok: tok_(uid) };
}
function resets_() { var l = rj_('resets', []), now = Date.now(); return Array.isArray(l) ? l.filter(function (x) { return x && x.u && now - x.t < RS_MS; }) : []; }
/* "Forgot your password?": puts the account on the admins' list, once a day at most */
function resetAsk(name, device) {
  name = String(name || '').trim().toLowerCase().replace(/^@/, '');
  var c = pc_(), n = +(c.get('rask') || 0), uid = /^[a-z0-9_]{3,16}$/.test(name) ? props_().getProperty('n:' + name) : null;
  if (!uid) { if (n >= 60) throw new Error('cove-slow too-many-requests'); c.put('rask', String(n + 1), 600); throw new Error('cove-nouser'); }
  return locked_(function () {
    var l = resets_(), had = l.filter(function (x) { return x.u === uid; })[0];
    if (!had || Date.now() - had.t > 864e5) {
      l = l.filter(function (x) { return x.u !== uid; }); l.unshift({ u: uid, n: name, t: Date.now(), d: dev_(device) });
      wj_('resets', l.slice(0, 60)); log_(uid, 'asked for a reset code', device);
    }
    return { adm: admins_().indexOf(uid) >= 0 ? 1 : 0 };
  });
}
function rcMake_(uid) {
  var s = '', i = 0;
  while (s.length < 8) Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + '|' + (i++), Utilities.Charset.UTF_8).forEach(function (b) { b &= 255; if (s.length < 8 && b < 248) s += RC_ABC.charAt(b % 31); });
  var t = Date.now() + RC_MS;
  props_().setProperty('rc:' + uid, JSON.stringify({ h: rcHash_(uid, s), t: t }));
  pc_().remove('rfail:' + uid);
  return { code: s.slice(0, 4) + '-' + s.slice(4), t: t };
}
/* username, the admin's code and a new password: signs you in */
function resetUse(name, code, pw, device) {
  name = String(name || '').trim().toLowerCase().replace(/^@/, '');
  var uid = /^[a-z0-9_]{3,16}$/.test(name) ? props_().getProperty('n:' + name) : null;
  if (!uid) throw new Error('cove-nouser');
  pw = pwOk_(pw);
  locked_(function () {
    var c = pc_(), fk = 'rfail:' + uid, fails = +(c.get(fk) || 0), r = null;
    if (fails >= 6) throw new Error('cove-slow too-many-requests');
    try { r = JSON.parse(props_().getProperty('rc:' + uid) || 'null'); } catch (e) {}
    if (r && r.t < Date.now()) { props_().deleteProperty('rc:' + uid); throw new Error('cove-oldcode'); }
    if (!r || r.h !== rcHash_(uid, code)) { c.put(fk, String(fails + 1), 600); throw new Error('cove-badcode'); }
    pwSet_(uid, pw); c.remove(fk); c.remove('fail:' + name);
    var l = resets_(); if (l.some(function (x) { return x.u === uid; })) wj_('resets', l.filter(function (x) { return x.u !== uid; }));
  });
  log_(uid, 'new password, with a reset code', device);
  return { uid: uid, uname: name, tok: tok_(uid), admin: isAdmin_(uid), profile: rj_('p-' + uid, null) };
}
/* admins: who asked, a code for one of them, or taking one off the list */
function adminResets() {
  if (!isAdmin_(member_())) throw new Error('cove-notadmin');
  var a = admins_(); return resets_().map(function (x) { return { uid: x.u, n: x.n, at: x.t, d: x.d || '', adm: a.indexOf(x.u) >= 0 ? 1 : 0 }; });
}
function adminReset(who) {
  var me = member_(); if (!isAdmin_(me)) throw new Error('cove-notadmin');
  who = String(who || ''); var n = uname_(who); if (!n) throw new Error('cove-nouser');
  if (admins_().indexOf(who) >= 0) throw new Error('cove-isadmin');
  var r = locked_(function () { return rcMake_(who); });
  log_(who, 'reset code made by @' + uname_(me), '');
  return { n: n, code: r.code, t: r.t };
}
function adminResetDrop(who) {
  if (!isAdmin_(member_())) throw new Error('cove-notadmin');
  locked_(function () { wj_('resets', resets_().filter(function (x) { return x.u !== String(who); })); });
  return adminResets();
}
function loadProfile() { return rj_('p-' + member_(), null); }
function saveProfile(data) {
  var uid = member_();
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('cove-profile');
  var s = JSON.stringify(data);
  if (s.length > 200000) throw new Error('cove-toobig');
  if (data.tag && reservedTag_(data.tag) && !isAdmin_(uid)) data.tag = '';
  data.updated = Date.now();
  wj_('p-' + uid, data);
  return true;
}
function logins() { var l = rj_('l-' + member_(), []); return Array.isArray(l) ? l : []; }

/* game saves: one file per player per game */
function okCode_(c) { if (!/^[A-Za-z0-9-]{1,16}$/.test(String(c))) throw new Error('cove-code'); return String(c); }
function loadSave(code) { return rj_('s-' + member_() + '-' + okCode_(code), null); }
function saveSave(code, data, t) {
  var uid = member_(); code = okCode_(code);
  if (typeof data !== 'string' || data.length > 700000) throw new Error('cove-save');
  wj_('s-' + uid + '-' + code, { data: data, t: Math.round(+t || Date.now()), at: Date.now() });
  return true;
}

/* news pop-ups: anyone can read, admins (you, the owner, plus anyone in the "admins" list) can change */
function news_() {
  var c = cget_('d:news');
  if (c != null) { try { return JSON.parse(c); } catch (e) {} }
  var n = rj_('news', null); cput_('d:news', JSON.stringify(n), SITE_CACHE_SECS); return n;
}
function loadNews() { return news_(); }
function saveNews(n) {
  var uid = member_();
  if (!isAdmin_(uid)) throw new Error('cove-notadmin');
  if (!n || typeof n !== 'object' || JSON.stringify(n).length > 20000) throw new Error('cove-news');
  wj_('news', n); cput_('d:news', JSON.stringify(n), SITE_CACHE_SECS);
  return true;
}
function isAdmin() { try { return isAdmin_(uid_()); } catch (e) { return false; } }
/* admins can make other accounts admins (or take it back) by username; there's always at least one left */
function adminRows_(me) { return admins_().map(function (u) { return { uid: u, uname: uname_(u) || '?', me: u === me }; }); }
function adminList() { var uid = member_(); if (!isAdmin_(uid)) throw new Error('cove-notadmin'); return adminRows_(uid); }
function adminSet(name, on) {
  var uid = member_(); if (!isAdmin_(uid)) throw new Error('cove-notadmin');
  name = String(name || '').trim().toLowerCase().replace(/^@/, '');
  locked_(function () {
    var p = props_(), who = p.getProperty('n:' + name); if (!who) throw new Error('cove-nouser');
    var a = admins_(), i = a.indexOf(who);
    if (on && i < 0) a.push(who);
    if (!on && i >= 0) { if (a.length <= 1) throw new Error('cove-lastadmin'); a.splice(i, 1); }
    p.setProperty('admins', JSON.stringify(a));
  });
  return adminRows_(uid);
}

/* ---------------- Wall of Fame boards ----------------
   One file per board: b-<game>-<col>, where col is "all", "w<week>" or "d<Daily Dive number>".
   Each holds { uid: { tag, av, title, v, runs, at, dno } }. Writes happen one at a time (script lock). */
function bname_(game, col) {
  if (!/^[A-Za-z0-9-]{1,16}$/.test(String(game)) || !/^(all|w\d{1,7}|d\d{1,7})$/.test(String(col))) throw new Error('cove-board');
  return 'b-' + game + '-' + col;
}
function bread_(game, col) {
  var n = bname_(game, col);
  if (REQ[n]) return REQ[n];
  var c = cget_('d:' + n), v = null;
  if (c != null) { try { v = JSON.parse(c); } catch (e) {} }
  if (!v || typeof v !== 'object') { v = rj_(n, {}); cput_('d:' + n, JSON.stringify(v), BOARD_CACHE_SECS); }
  REQ[n] = v; return v;
}
function bfresh_(game, col) { var n = bname_(game, col), v = rj_(n, {}); return v && typeof v === 'object' ? v : {}; }
function bwrite_(game, col, v) { var n = bname_(game, col); wj_(n, v); REQ[n] = v; cput_('d:' + n, JSON.stringify(v), BOARD_CACHE_SECS); }
function card_(c, uid) {
  c = c || {};
  var clean = function (s) { return String(s || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 12); };
  /* av packs the icon, both kit colors, glow and card frame (see avCode in the hub) */
  var out = { tag: clean(c.tag), av: Math.max(0, Math.min(4194303, (c.av | 0))), title: clean(c.title), x: String(c.x || '').toLowerCase().replace(/[^a-z0-9.:]/g, '').slice(0, 48) };
  /* official-looking nicknames are kept for admins; anyone else shows up under their username */
  if (uid && reservedTag_(out.tag) && !isAdmin_(uid)) { var un = uname_(uid) || ''; out.tag = un && !reservedTag_(un) ? un : 'Player'; }
  return out;
}
/* nicknames that could pass for C0VE staff: admin, c0ve, mod, staff, owner, official (any case, number-for-letter swaps) */
function reservedTag_(t) {
  var base = String(t || '').toLowerCase().replace(/[0@]/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't');
  var words = base.split(/[^a-z]+/).filter(Boolean), flat = words.join('');
  if (/admin|cove|moderator|staff|owner|official/.test(flat) || /admin/.test(flat.replace(/l/g, 'i'))) return true;
  return words.some(function (w) { return /^(mods?|devs?|system|support)$/.test(w); });
}
function adminSet_() { var a = admins_(), o = {}; a.forEach(function (u) { o[u] = 1; }); return o; }
function row_(uid, x) { return { uid: uid, tag: x.tag || '', av: x.av | 0, x: x.x || '', title: x.title || '', v: x.v | 0, runs: x.runs | 0, at: x.at || 0, dno: x.dno == null ? null : x.dno }; }
function rows_(b) { var out = []; for (var k in b) out.push(row_(k, b[k])); return out; }
/* boards where each player keeps their best few runs instead of just one (WorldGuessr: 5 each).
   The entry's v is still their best (so ranks, placements and cards work as before); the others sit in alt */
var MULTI = { 'CV-013': 5 };
function runsOf_(x) {
  var l = [{ v: x.v | 0, t: x.bt || x.at || 0 }];
  (x.alt || []).forEach(function (a) { l.push({ v: a.v | 0, t: a.t || 0 }); });
  return l;
}
/* every run on a board as its own row (one per player, or up to MULTI[game] each) */
function allRuns_(game, b) {
  if (!MULTI[game]) return rows_(b);
  var out = [];
  for (var k in b) runsOf_(b[k]).forEach(function (r, i) { var x = row_(k, b[k]); x.v = r.v; x.at = r.t; if (i) x.alt = 1; out.push(x); });
  return out;
}
/* score floors set by admins: { game: { uid: score } }. That player's runs on that board only count above it */
function floors_() { if (REQ.fl) return REQ.fl; var f = {}; try { f = JSON.parse(props_().getProperty('floors') || '{}') || {}; } catch (e) {} return (REQ.fl = f); }
function floor_(game, uid) { var f = floors_(); return f[game] && f[game][uid] ? f[game][uid] | 0 : 0; }

/* the top of a board, with each player's username and pod for the Leaderboards card */
function bTop(game, col, n) {
  n = Math.max(1, Math.min(100, n | 0));
  var top = allRuns_(game, bread_(game, col)).sort(function (a, b) { return b.v - a.v || a.at - b.at; }).slice(0, n);
  var nm = allNames_(), s = null;
  try { s = REQ.soc || (REQ.soc = soc_()); } catch (e) {}
  var adm = REQ.adm || (REQ.adm = adminSet_());
  top.forEach(function (r) {
    r.un = nm[r.uid] || '';
    if (adm[r.uid]) r.adm = 1;
    var aw = awTop_(r.uid); if (aw) r.aw = aw;
    var pod = s && s.pm[r.uid] && s.pods[s.pm[r.uid]];
    if (pod) r.pod = pod.name;
  });
  return top;
}
function bAbove(game, col, field, value) {
  if (field !== 'v' && field !== 'runs') throw new Error('cove-field');
  var b = bread_(game, col), n = 0; value = +value;
  if (MULTI[game] && field === 'v') { for (var j in b) runsOf_(b[j]).forEach(function (r) { if (r.v > value) n++; }); return n; }
  for (var k in b) if ((b[k][field] | 0) > value) n++;
  return n;
}
function bTotals(game, col) {
  var b = bread_(game, col), n = 0, runs = 0, sum = 0;
  for (var k in b) { n++; runs += b[k].runs | 0; sum += b[k].v | 0; }
  return { players: n, runs: runs, avg: n ? sum / n : 0 };
}
function bMine(game, col, uid) { var b = bread_(game, col); return b[uid] ? row_(uid, b[uid]) : null; }
function bAround(game, col, v, uid, n) {
  n = Math.max(1, Math.min(10, n | 0)); v = +v;
  var all = rows_(bread_(game, col));
  var up = all.filter(function (r) { return r.v > v; }).sort(function (a, b) { return a.v - b.v; }).slice(0, n).reverse();
  var down = all.filter(function (r) { return r.v <= v && r.uid !== uid; }).sort(function (a, b) { return b.v - a.v; }).slice(0, n);
  return { up: up, down: down };
}
function bSpread(game, col, edges) {
  if (!Array.isArray(edges) || edges.length > 40) throw new Error('cove-edges');
  var all = rows_(bread_(game, col));
  return edges.map(function (a, i) { var b = edges[i + 1]; return all.filter(function (r) { return r.v >= a && (b == null || r.v < b); }).length; });
}

/* one finished run. The best value only goes up, runs go up by one, and runs must be 15+ seconds apart.
   On MULTI boards the run joins the player's best few. A run at or under the player's score floor isn't posted */
/* most boards top out at 7,000 (Krillion's deepest dive); Aura counts aura, which runs into the hundreds of thousands */
var BOARD_CAP = { 'CV-010': 9999999, 'CV-013': 25000 };
function bSubmit(game, run, c, seed, parts) {
  var uid = member_();
  if (bans_().indexOf(uid) >= 0) throw new Error('cove-banned');
  c = card_(c, uid); run = run || {};
  parts = Array.isArray(parts) ? parts : ['all', 'week', 'day'];
  var cap = BOARD_CAP[game] || 7000, raw = Math.round(+run.v || 0);
  if (!(raw >= 0) || raw > cap * 1.5 || (SANE[game] && raw > SANE[game])) { feedAdd_({ k: 'flag', uid: uid, tag: c.tag, g: game, v: raw }); throw new Error('cove-score'); }
  var v = Math.max(0, Math.min(cap, raw)), out = { failed: [] }, now = Date.now();
  var top0 = topOf_(game);
  var fl = floor_(game, uid);
  var bump = function (col, val) {
    var b = bfresh_(game, col), o = b[uid];
    if (o && now - (o.at || 0) < 15000) throw new Error('cove-toofast');
    if (fl && v <= fl) return { col: col, v: o ? o.v | 0 : 0, runs: o ? o.runs | 0 : 0, low: fl };
    if (MULTI[game]) {
      var list = (o ? runsOf_(o) : []).concat([{ v: val, t: now }]).sort(function (a, b) { return b.v - a.v || a.t - b.t; }).slice(0, MULTI[game]);
      var mr = (o ? o.runs | 0 : 0) + 1;
      b[uid] = { tag: c.tag, av: c.av, title: c.title, x: c.x, v: list[0].v, bt: list[0].t, alt: list.slice(1), runs: mr, at: now };
      bwrite_(game, col, b);
      return o ? { col: col, v: list[0].v, runs: mr, pb: val > (o.v | 0) } : { col: col, v: val, runs: 1, first: true };
    }
    if (WINS[game] && o && val > (o.v | 0) + 1) val = (o.v | 0) + 1;
    var nv = Math.max(o ? o.v | 0 : 0, val), runs = (o ? o.runs | 0 : 0) + 1;
    b[uid] = { tag: c.tag, av: c.av, title: c.title, x: c.x, v: nv, runs: runs, at: now };
    bwrite_(game, col, b);
    return o ? { col: col, v: nv, runs: runs, pb: val > (o.v | 0) } : { col: col, v: nv, runs: 1, first: true };
  };
  var part = function (k, f) { if (parts.indexOf(k) < 0) return; try { out[k] = locked_(f); } catch (e) { out.failed.push(k); out.error = String(e && e.message || e); } };
  /* the seed (the player's best on this device) fills in a best that never got sent; MULTI boards take the run as it is */
  part('all', function () { return bump('all', MULTI[game] ? v : Math.max(v, Math.min(cap, Math.round(+seed || 0)))); });
  part('week', function () { if (!/^\d{1,7}$/.test(String(run.week))) throw new Error('cove-week'); return bump('w' + run.week, v); });
  if (run.dno != null) part('day', function () {
    if (!/^\d{1,7}$/.test(String(run.dno))) throw new Error('cove-day');
    var col = 'd' + run.dno, b = bfresh_(game, col);
    if (b[uid]) return { col: col, v: b[uid].v | 0, first: false };
    if (fl && v <= fl) return { col: col, v: 0, first: false, low: fl };
    b[uid] = { tag: c.tag, av: c.av, title: c.title, x: c.x, v: v, runs: 1, at: now, dno: +run.dno };
    bwrite_(game, col, b);
    return { col: col, v: v, first: true };
  });
  /* this run also counts for duels and tourneys ('all' is sent once per run) */
  if (parts.indexOf('all') >= 0 && out.all && !(fl && v <= fl)) { if (!WINS[game]) duelRun_(uid, game, v); if (!WINS[game] || out.all.first || out.all.pb) compRun_(uid, game, v); }
  try { var top1 = topOf_(game); if (top1 && top1.uid === uid && (!top0 || top0.uid !== uid)) feedAdd_({ k: 'top', uid: uid, tag: c.tag, g: game, v: top1.v }); } catch (e) {}
  return out;
}
/* the most a real score can be in each game; anything above is thrown out and flagged for admins */
var SANE = { 'CV-001': 12000, 'CV-005': 6000, 'CV-006': 999, 'CV-011': 3500, 'CV-013': 25000, 'CV-010': 9999999, 'CV-018': 7000, 'CV-019': 1725 };
var WINS = { 'CV-007': 1, 'CV-008': 1, 'CV-012': 1, 'CV-014': 1, 'CV-015': 1 };
function topOf_(game) { var t = rows_(bread_(game, 'all')).sort(function (a, b) { return b.v - a.v || a.at - b.at; })[0]; return t || null; }
/* the Levels board: XP climbs at most 2,000 per update, 30+ seconds apart */
function bSyncXP(xp, c) {
  var uid = member_();
  if (bans_().indexOf(uid) >= 0) return false;
  c = card_(c, uid); xp = Math.max(0, Math.min(10000000, Math.round(+xp || 0)));
  return locked_(function () {
    var b = bfresh_('xp', 'all'), o = b[uid], now = Date.now();
    if (!o) { b[uid] = { tag: c.tag, av: c.av, title: c.title, x: c.x, v: Math.min(xp, 50000), runs: 1, at: now }; bwrite_('xp', 'all', b); return true; }
    var same = o.tag === c.tag && (o.av | 0) === c.av && (o.title || '') === c.title && (o.x || '') === c.x;
    if (xp > (o.v | 0) && now - (o.at || 0) > 30000) {
      var nv = Math.min(xp, (o.v | 0) + 2000);
      b[uid] = { tag: c.tag, av: c.av, title: c.title, x: c.x, v: nv, runs: o.runs | 0, at: now }; bwrite_('xp', 'all', b);
      var l0 = lvOf_(o.v | 0), l1 = lvOf_(nv); if (Math.floor(l1 / 5) > Math.floor(l0 / 5)) feedAdd_({ k: 'lv', uid: uid, tag: c.tag, v: Math.floor(l1 / 5) * 5 });
      return true;
    }
    if (!same) { b[uid] = { tag: c.tag, av: c.av, title: c.title, x: c.x, v: o.v | 0, runs: o.runs | 0, at: o.at }; bwrite_('xp', 'all', b); return true; }
    return false;
  });
}
/* new tag, icon or title: repaint the player's entry without counting a run */
function bRefresh(game, col, c) {
  var uid = member_(); c = card_(c, uid);
  return locked_(function () {
    var b = bfresh_(game, col), o = b[uid];
    if (!o) return false;
    if (o.tag === c.tag && (o.av | 0) === c.av && (o.title || '') === c.title && (o.x || '') === c.x) return false;
    var n = { tag: c.tag, av: c.av, title: c.title, x: c.x, v: o.v | 0, runs: o.runs | 0, at: o.at, dno: o.dno };
    if (o.alt) { n.alt = o.alt; n.bt = o.bt; }
    b[uid] = n; bwrite_(game, col, b); return true;
  });
}
/* admins only: take a player off the boards and keep them off */
function bRemove(game, cols, who) {
  var uid = member_();
  if (!isAdmin_(uid)) throw new Error('cove-notadmin');
  if (!Array.isArray(cols) || cols.length > 10) throw new Error('cove-cols');
  locked_(function () {
    cols.forEach(function (col) { var b = bfresh_(game, col); if (b[who]) { delete b[who]; bwrite_(game, col, b); } });
    var bans = bans_(); if (bans.indexOf(who) < 0) { bans.push(who); props_().setProperty('bans', JSON.stringify(bans)); }
  });
  return true;
}

/* ---------------- friends and pods ----------------
   One Drive file, "social": { f: { uid: [friend uids] }, rq: { uid: [uids asking to be their friend] },
   pods: { id: { id, name, lead, m: [uids], open, at } }, pm: { uid: pod id } }.
   Names, icons and XP come from the XP board, so nothing here needs a profile read.
   "Online" means the player's C0VE page checked in within the last 5 minutes (kept in the script cache only). */
var POD_MAX = 6, FRIEND_MAX = 100;
function soc_() {
  var c = cget_('d:social'), v = null;
  if (c != null) { try { v = JSON.parse(c); } catch (e) {} }
  if (!v) v = rj_('social', null);
  v = v && typeof v === 'object' ? v : {};
  ['f', 'rq', 'pods', 'pm'].forEach(function (k) { if (!v[k] || typeof v[k] !== 'object' || Array.isArray(v[k])) v[k] = {}; });
  return v;
}
function socSave_(v) { wj_('social', v); cput_('d:social', JSON.stringify(v), 60); }
function socEdit_(fn) { return locked_(function () { cdel_('d:social'); var v = soc_(); var out = fn(v); socSave_(v); return out; }); }
/* a check-in counts for 5 minutes, so a missed one doesn't take someone off the list. It's kept longer than that because a full
   cache throws out whatever expires soonest first */
var ONLINE_MS = 300000;
function ping_(uid, game, room) {
  var g = /^(CV-\d{3}|CITY)$/.test(String(game || '')) ? String(game) : '', r = /^[A-Za-z0-9-]{1,24}$/.test(String(room || '')) ? String(room) : '';
  try { CacheService.getScriptCache().put('on:' + uid, String(Date.now()) + (g ? '|' + g + (r ? '|' + r : '') : ''), 21600); } catch (e) {}
}
/* "down to play": for 45 minutes friends and everyone on the Social tab see that you want a game ('any', or one game), and anybody may challenge you */
var DOWN_FOR = 2700;
function downSet(g) {
  var uid = member_(), c = CacheService.getScriptCache(); g = String(g || '');
  if (g !== 'any' && !DUEL_LIVE[g]) { c.remove('dn:' + uid); return { g: '', left: 0 }; }
  if (bans_().indexOf(uid) >= 0) throw new Error('cove-banned');
  c.put('dn:' + uid, g, DOWN_FOR); return { g: g, left: DOWN_FOR };
}
function downs_(uids) {
  if (!uids.length) return {}; var out = {}, got = CacheService.getScriptCache().getAll(uids.slice(0, 300).map(function (u) { return 'dn:' + u; }));
  uids.forEach(function (u) { if (got['dn:' + u]) out[u] = got['dn:' + u]; }); return out;
}
function online_(uids) {
  if (!uids.length) return {};
  var got = CacheService.getScriptCache().getAll(uids.map(function (u) { return 'on:' + u; })), out = {}, now = Date.now();
  uids.forEach(function (u) { var v = String(got['on:' + u] || ''), t = +v.split('|')[0] || 0; if (now - t < ONLINE_MS) out[u] = v.split('|').slice(1).join('|') || '1'; });
  return out;
}
/* what other players see of someone: their XP board entry and username */
function who_(uid, xpb) {
  var x = xpb[uid] || {}, n = uname_(uid), adm = REQ.adm || (REQ.adm = adminSet_());
  return n ? { uid: uid, uname: n, tag: x.tag || n, av: x.av | 0, x: x.x || '', title: x.title || '', xp: x.v | 0, adm: adm[uid] ? 1 : 0, aw: awTop_(uid) } : null;
}
function podOut_(p, xpb, full) {
  var o = { id: p.id, name: p.name, lead: p.lead, open: !!p.open, n: p.m.length, max: POD_MAX, score: 0 };
  p.m.forEach(function (u) { o.score += (xpb[u] && xpb[u].v) | 0; });
  if (full) o.m = p.m.map(function (u) { return who_(u, xpb); }).filter(Boolean);
  return o;
}
function arr_(o, k) { if (!Array.isArray(o[k])) o[k] = []; return o[k]; }
function socClean_(s) { return String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim(); }

/* everything the Online and Profile tabs show about you: friends (with online dots), requests, your pod */
function social(game, room) {
  var uid = member_(), v = soc_(), xpb = bread_('xp', 'all');
  if (!(v.hd && v.hd[uid])) ping_(uid, game, room);
  var fr = arr_(v.f, uid).slice(), inc = arr_(v.rq, uid).slice(), out = [];
  for (var k in v.rq) if (k !== uid && v.rq[k].indexOf(uid) >= 0) out.push(k);
  var on = online_(fr), dn = downs_(fr.filter(function (u) { return on[u]; }));
  var pod = v.pm[uid] && v.pods[v.pm[uid]] ? podOut_(v.pods[v.pm[uid]], xpb, true) : null;
  return {
    me: uid,
    friends: fr.map(function (u) { var w = who_(u, xpb); if (w) { w.on = !!on[u]; w.at = on[u] && on[u] !== '1' ? on[u] : ''; if (dn[u]) w.dn = dn[u]; } return w; }).filter(Boolean),
    incoming: inc.map(function (u) { return who_(u, xpb); }).filter(Boolean),
    outgoing: out.map(function (u) { return who_(u, xpb); }).filter(Boolean),
    pod: pod, set: socMine_(v, uid)
  };
}
function ping(game, room) { var u = member_(), h = soc_().hd; if (!(h && h[u])) ping_(u, game, room); return true; }
/* which of these players are online right now (their C0VE pinged in the last 5 minutes), for the dots on the players list */
function onlineNow(uids) {
  if (!Array.isArray(uids)) return [];
  var list = uids.filter(function (u) { return typeof u === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(u); }).slice(0, 100);
  return online_(list);
}
/* every account (player id -> username), kept in the cache for 5 minutes; a new account clears it */
function allNames_() {
  if (REQ.allu) return REQ.allu;
  var v = cget_('allu');
  if (v) { try { var o = JSON.parse(v); if (o && typeof o === 'object') return (REQ.allu = o); } catch (e) {} }
  var pa = props_().getProperties(), out = {};
  for (var k in pa) if (k.indexOf('u:') === 0) out[k.slice(2)] = pa[k];
  cput_('allu', JSON.stringify(out), 300);
  return (REQ.allu = out);
}
/* everyone online right now (their C0VE checked in during the last 5 minutes), most XP first, for the Online tab's players list */
var ONLINE_LIST_MAX = 300;
function onlineList() {
  var names = allNames_(), uids = Object.keys(names), on = {}, xpb = bread_('xp', 'all'), bans = bans_(), adm = REQ.adm || (REQ.adm = adminSet_()), out = [];
  for (var i = 0; i < uids.length; i += 400) { var part = online_(uids.slice(i, i + 400)); for (var u in part) on[u] = part[u]; }
  for (var id in on) {
    if (bans.indexOf(id) >= 0) continue;
    var x = xpb[id] || {}, n = names[id];
    out.push({ uid: id, uname: n, tag: x.tag || n, av: x.av | 0, x: x.x || '', title: x.title || '', xp: x.v | 0, adm: adm[id] ? 1 : 0, aw: awTop_(id), at: on[id] !== '1' ? on[id] : '' });
  }
  out.sort(function (a, b) { return b.xp - a.xp || (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0); });
  var top = out.slice(0, ONLINE_LIST_MAX), dn = downs_(top.map(function (x) { return x.uid; })); top.forEach(function (x) { if (dn[x.uid]) x.dn = dn[x.uid]; });
  return { n: out.length, list: top };
}
/* ask by username or player id; if they already asked you, you're friends right away */
function friendAdd(to) {
  var uid = member_(), t = String(to || '').trim().toLowerCase().replace(/^@/, '');
  var them = /^[a-z0-9_]{3,16}$/.test(t) ? props_().getProperty('n:' + t) : null;
  if (!them && /^[A-Za-z0-9_-]{20}$/.test(String(to || ''))) them = uname_(String(to)) ? String(to) : null;
  if (!them) throw new Error('cove-nouser');
  if (them === uid) throw new Error('cove-self');
  return socEdit_(function (v) {
    if (blocked_(v, uid, them)) throw new Error('cove-nouser');
    var mine = arr_(v.f, uid), theirs = arr_(v.f, them), myIn = arr_(v.rq, uid), theirIn = arr_(v.rq, them);
    if (mine.indexOf(them) >= 0) return { state: 'friends' };
    if (myIn.indexOf(them) >= 0) {
      if (mine.length >= FRIEND_MAX || theirs.length >= FRIEND_MAX) throw new Error('cove-full');
      v.rq[uid] = myIn.filter(function (u) { return u !== them; }); mine.push(them); theirs.push(uid);
      return { state: 'friends' };
    }
    if (theirIn.indexOf(uid) < 0) { if (theirIn.length >= 50) throw new Error('cove-full'); theirIn.push(uid); }
    return { state: 'sent' };
  });
}
function friendAccept(from) { return friendAdd(String(from || '')); }
/* turns down a request, takes back your own request, or unfriends */
function friendDrop(other) {
  var uid = member_(), o = String(other || '');
  if (!/^[A-Za-z0-9_-]{20}$/.test(o)) throw new Error('cove-nouser');
  return socEdit_(function (v) {
    var rm = function (k, x) { if (Array.isArray(v[k][x])) v[k][x] = v[k][x].filter(function (u) { return u !== (x === uid ? o : uid); }); };
    rm('rq', uid); rm('rq', o); rm('f', uid); rm('f', o);
    return true;
  });
}
/* pods: open ones anyone can join, closed ones by invite code only. Score = everyone's XP added up */
function podList() {
  var v = soc_(), xpb = bread_('xp', 'all'), all = [];
  for (var k in v.pods) all.push(podOut_(v.pods[k], xpb, false));
  all.sort(function (a, b) { return b.score - a.score || a.name.localeCompare(b.name); });
  return all.slice(0, 60);
}
function podCreate(name, open) {
  var uid = member_(), n = socClean_(name).slice(0, 20);
  if (n.length < 3) throw new Error('cove-podname');
  return socEdit_(function (v) {
    if (v.pm[uid]) throw new Error('cove-inpod');
    for (var k in v.pods) if (v.pods[k].name.toLowerCase() === n.toLowerCase()) throw new Error('cove-podtaken');
    var id = 'P' + Utilities.getUuid().replace(/-/g, '').slice(0, 7).toUpperCase();
    v.pods[id] = { id: id, name: n, lead: uid, m: [uid], open: open !== false, at: Date.now() };
    v.pm[uid] = id;
    return { id: id };
  });
}
function podJoin(id) {
  var uid = member_(); id = String(id || '').toUpperCase();
  return socEdit_(function (v) {
    var p = v.pods[id];
    if (!p) throw new Error('cove-nopod');
    if (v.pm[uid] === id) return { id: id };
    if (v.pm[uid]) throw new Error('cove-inpod');
    if (p.m.length >= POD_MAX) throw new Error('cove-podfull');
    if (!p.open && arr_(v.f, p.lead).indexOf(uid) < 0) throw new Error('cove-podclosed');
    p.m.push(uid); v.pm[uid] = id;
    return { id: id };
  });
}
function podLeave() {
  var uid = member_();
  return socEdit_(function (v) {
    var id = v.pm[uid], p = id && v.pods[id];
    delete v.pm[uid];
    if (!p) return true;
    p.m = p.m.filter(function (u) { return u !== uid; });
    if (!p.m.length) delete v.pods[id];
    else if (p.lead === uid) p.lead = p.m[0];
    return true;
  });
}
/* the pod's leader: open or close it, rename it, or take someone out */
function podSet(o) {
  var uid = member_(); o = o && typeof o === 'object' ? o : {};
  return socEdit_(function (v) {
    var p = v.pods[v.pm[uid]];
    if (!p || p.lead !== uid) throw new Error('cove-notlead');
    if (o.open != null) p.open = !!o.open;
    if (o.name != null) {
      var n = socClean_(o.name).slice(0, 20); if (n.length < 3) throw new Error('cove-podname');
      for (var k in v.pods) if (k !== p.id && v.pods[k].name.toLowerCase() === n.toLowerCase()) throw new Error('cove-podtaken');
      p.name = n;
    }
    if (o.kick && o.kick !== uid && p.m.indexOf(o.kick) >= 0) { p.m = p.m.filter(function (u) { return u !== o.kick; }); delete v.pm[o.kick]; }
    return true;
  });
}

/* PPE:BEGIN  Puffer Party rules. The same code runs in the game page and in Code.gs, so both always agree on
   when the puffer pops. Keep the two copies identical (tools/build_gas.py checks). */
var PPE = (function () {
  var V = 1;
  var TIERS = [
    { id: 'krillion', name: 'One in a krillion', c: 58 },
    { id: 'deep', name: 'Deep cut', c: 38 },
    { id: 'rare', name: 'Rare', c: 25 },
    { id: 'school', name: 'Schooler', c: 14 },
    { id: 'clever', name: 'Too clever', c: 8 },
    { id: 'plank', name: 'Plankton', c: 4 }
  ];
  /* hidden fuse in seconds, then a grace period (ms) that every pass resets */
  var SPEEDS = {
    chill: { min: 16, max: 36, grace: 6000 },
    normal: { min: 10, max: 30, grace: 5000 },
    frantic: { min: 6, max: 16, grace: 3500 }
  };
  var LAG = 400, READY = 3500, POPWAIT = 3200, MAXH = 5;

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* answers are listed most-said first, so a later answer is a rarer one */
  function tier(i, n) {
    if (i >= n - 1) return 0;
    var x = i * 100000;
    if (x > n * 33425) return 1;
    if (x > n * 18634) return 2;
    if (x > n * 10924) return 3;
    if (x > n * 5672) return 4;
    return 5;
  }
  function cfg(c) {
    c = c && typeof c === 'object' ? c : {};
    var h = Math.round(+c.hearts);
    return { hearts: h >= 1 && h <= 5 ? h : 3, speed: Object.prototype.hasOwnProperty.call(SPEEDS, c.speed) ? c.speed : 'normal' };
  }
  function alive(s) { var n = 0; for (var i = 0; i < s.ps.length; i++) if (s.ps[i].alive) n++; return n; }
  function nextAlive(s, from) {
    var n = s.ps.length;
    for (var k = 1; k <= n; k++) { var j = (from + k) % n; if (s.ps[j].alive) return j; }
    return from;
  }

  /* m: { seed, t0, cfg, ps: [{ id, n, bot }], lens: [answers in each deck] }
     ev: [[time, player, answer], ...] in time order; left: { player: time }.
     Returns the match as it stands at time `now`. With `hold`, a pop due after that time is not applied yet
     (an answer may still be on its way to the server); s.held says so. */
  function sim(m, ev, left, now, hold) {
    var R = rng(m.seed), c = cfg(m.cfg), sp = SPEEDS[c.speed], nd = m.lens.length;
    var s = {
      v: V, phase: 'ready', round: 0, ps: [], turn: 0, from: -1, deck: -1, used: {}, said: [], recent: [],
      start: 0, baseEnd: 0, passAt: 0, popAt: 0, botAt: 0, botI: -1, nextAt: m.t0 + READY, grace: sp.grace,
      pop: null, pass: null, total: 0, rare: null, held: false, endAt: 0, t: now
    };
    for (var i = 0; i < m.ps.length; i++) {
      s.ps.push({ id: m.ps[i].id, n: m.ps[i].n, bot: !!m.ps[i].bot, h: c.hearts, c: 0, alive: true, left: false, place: 0, outRound: 0, said: 0, best: null });
    }
    s.turn = Math.floor(R() * s.ps.length);
    var lv = [];
    for (var k in left) if (Object.prototype.hasOwnProperty.call(left, k) && s.ps[+k]) lv.push([+left[k], +k]);
    lv.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });

    function plan(t) {
      s.botAt = 0; s.botI = -1;
      var p = s.ps[s.turn];
      if (!p.bot || !p.alive) return;
      /* bots blank more often the longer a round runs, and a lot once the fuse is down to the grace period */
      if (R() < Math.min(0.8, 0.08 + 0.03 * s.said.length + (t >= s.baseEnd ? 0.4 : 0))) return;
      var free = [], L = m.lens[s.deck];
      for (var a = 0; a < L && free.length < 16; a++) if (!s.used[a]) free.push(a);
      if (!free.length) return;
      var r = R();
      s.botI = free[Math.floor(r * r * r * free.length)];
      s.botAt = t + 1400 + Math.floor(R() * 3000);
    }
    function newRound(t) {
      s.round++;
      var pool = [];
      for (var q = 0; q < nd; q++) if (s.recent.indexOf(q) < 0) pool.push(q);
      var d = pool.length ? pool[Math.floor(R() * pool.length)] : Math.floor(R() * nd);
      s.recent.push(d); if (s.recent.length > 12) s.recent.shift();
      s.deck = d; s.used = {}; s.said = [];
      var fuse = (sp.min + Math.floor(R() * (sp.max - sp.min + 1))) * 1000;
      s.start = t; s.baseEnd = t + fuse; s.passAt = t; s.popAt = s.baseEnd + sp.grace;
      s.phase = 'play'; s.pop = null; s.pass = null; s.from = -1;
      plan(t);
    }
    function pass(t, from, a, ti, heart, gone) {
      s.from = from; s.turn = nextAlive(s, from); s.passAt = t; s.popAt = Math.max(s.baseEnd, t) + sp.grace;
      s.pass = { t: t, from: from, to: s.turn, a: a, ti: ti, heart: heart, left: !!gone };
      plan(t);
    }
    function answer(t, pi, a) {
      var p = s.ps[pi], ti = tier(a, m.lens[s.deck]), heart = false;
      s.used[a] = 1; s.said.push([pi, a, ti]); s.total++; p.said++;
      if (!p.best || ti < p.best[2] || (ti === p.best[2] && a > p.best[1])) p.best = [s.deck, a, ti];
      if (!s.rare || ti < s.rare[3] || (ti === s.rare[3] && a > s.rare[2])) s.rare = [pi, s.deck, a, ti];
      if (p.h < MAXH) { p.c += TIERS[ti].c; if (p.c >= 100) { p.h++; p.c -= 100; heart = true; } }
      pass(t, pi, a, ti, heart, false);
    }
    function out(p) { p.place = alive(s); p.alive = false; p.outRound = s.round; }
    function finish(t) {
      for (var i = 0; i < s.ps.length; i++) if (s.ps[i].alive) s.ps[i].place = 1;
      s.phase = 'over'; s.endAt = t; s.botI = -1;
    }
    function pop(t) {
      var p = s.ps[s.turn];
      p.h--;
      var gone = p.h <= 0;
      if (gone) { p.h = 0; out(p); }
      s.pop = { t: t, p: s.turn, out: gone, deck: s.deck };
      s.phase = 'pop'; s.nextAt = t + POPWAIT; s.botI = -1;
    }
    function leave(t, pi) {
      var p = s.ps[pi];
      p.left = true;
      if (!p.alive || s.phase === 'over') return;
      out(p);
      if (alive(s) <= 1) { finish(t); return; }
      if (s.phase === 'play' && s.turn === pi) pass(t, pi, -1, -1, false, true);
    }

    var ei = 0, li = 0;
    for (var guard = 0; guard < 100000; guard++) {
      var tin = Infinity, kin = '';
      if (s.phase === 'ready' || s.phase === 'pop') { tin = s.nextAt; kin = 'next'; }
      else if (s.phase === 'play') {
        tin = s.popAt + LAG; kin = 'pop';
        if (s.botI >= 0 && s.botAt < tin) { tin = s.botAt; kin = 'bot'; }
      } else break;
      var te = ei < ev.length ? ev[ei][0] : Infinity, tl = li < lv.length ? lv[li][0] : Infinity, tx = Math.min(te, tl);
      if (tx < tin) {
        if (tx > now) break;
        if (tl <= te) { leave(tl, lv[li][1]); li++; }
        else {
          var e = ev[ei++], who = s.ps[e[1]];
          if (s.phase === 'play' && who && e[1] === s.turn && who.alive && !who.bot && e[2] >= 0 && e[2] < m.lens[s.deck] && !s.used[e[2]]) answer(e[0], e[1], e[2]);
        }
        continue;
      }
      if (tin > now) break;
      if (kin === 'pop' && hold != null && tin > hold) { s.held = true; break; }
      if (kin === 'next') {
        if (alive(s) <= 1) finish(tin);
        else {
          if (s.round > 0 || !s.ps[s.turn].alive) s.turn = nextAlive(s, s.turn);
          newRound(tin);
        }
      } else if (kin === 'bot') { var b = s.botI; s.botI = -1; answer(tin, s.turn, b); }
      else pop(tin);
    }
    return s;
  }
  /* can this player answer with this answer right now? (the server's check) */
  function check(m, ev, left, t, pi, a, deck) {
    var s = sim(m, ev, left, t, null);
    if (s.phase !== 'play' || s.deck !== deck) return 'late';
    if (s.turn !== pi || !s.ps[pi] || !s.ps[pi].alive) return 'turn';
    if (!(a >= 0 && a < m.lens[s.deck]) || s.used[a]) return 'used';
    return '';
  }
  return { V: V, TIERS: TIERS, SPEEDS: SPEEDS, LAG: LAG, READY: READY, POPWAIT: POPWAIT, MAXH: MAXH, rng: rng, tier: tier, cfg: cfg, sim: sim, check: check };
})();
/* PPE:END */

/* ---------------- party games: rooms for BombParty, Puffer Party and Chess ----------------
   Rooms live in the script cache for up to 6 hours. A player's C0VE username is their name in every room.
   BombParty and Chess: the host's browser runs the match and sends it here; the others read it and send
   their words or moves.
   Puffer Party: this script keeps the answers; the rules above (PPE) work out the rest, the same way in
   every browser. Only lobby changes wait for the script lock, so a busy moment never stalls a match. */
var PARTY_TTL = 21600, PARTY_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
var PARTY_MAX = { bp: 8, pp: 10, ch: 2, wg: 8, bb: 6, pg: 6, gn: 2 };
/* Party Games: one kind of room for all of its games. cfg.gm says which one is out; an open room only takes as many people as that game seats */
var PG_MAX = { dm: 4, cc: 4, nc: 6, tf: 4, bs: 2, fc: 2 };
function pmax_(r) { return r.g === 'pg' && r.cfg.pub !== false ? PG_MAX[r.cfg.gm] || 6 : PARTY_MAX[r.g]; }
var PARTY_BOTS = { gn: [], pg: [], bp: ['NovaQ', 'Lexi', 'Quill', 'Mango', 'Riff', 'Zed', 'Pip', 'Juno'], pp: ['Kelp', 'Barnacle', 'Sandy', 'Coral', 'Drift', 'Pebble', 'Squid', 'Murk', 'Ripple'], ch: [], wg: ['GeoBot', 'Atlas', 'Mercator', 'Magellan', 'Sherpa', 'Scout', 'Drifter', 'Tundra'], bb: [] };
/* games where the host's browser runs the match */
function prelay_(g) { return g !== 'pp'; }

function pc_() { return CacheService.getScriptCache(); }
function pget_(k) { var v = pc_().get(k); return v ? JSON.parse(v) : null; }
function pput_(k, v) {
  var s = JSON.stringify(v);
  if (s.length > 95000) throw new Error('That is too much to send');
  pc_().put(k, s, PARTY_TTL);
}
function plock_(fn) {
  var l = LockService.getScriptLock();
  if (!l.tryLock(10000)) throw new Error('Busy right now, try again');
  try { return fn(); } finally { l.releaseLock(); }
}
function pcode_(c) { return String(c || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8); }
function proom_(code, g) {
  var r = pget_('pm:' + pcode_(code));
  if (!r) throw new Error('Room not found');
  if (g && r.g !== g) throw new Error('That code is for a different game');
  return r;
}
function pwho_() { var uid = uid_(), n = uname_(uid); if (!n) throw new Error('cove-noname'); return { uid: uid, name: n }; }
function pid_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 8); }
function pme_(r, k) { if (!k) return null; for (var i = 0; i < r.ps.length; i++) if (r.ps[i].k === k) return r.ps[i]; return null; }
function phost_(r, k) { var me = pme_(r, k); if (!me || !me.host) throw new Error('Host only'); return me; }
function pclean_(p) { return { id: p.id, n: p.n, av: p.av | 0, ready: !!p.ready, host: !!p.host, bot: !!p.bot, sk: p.sk || undefined }; }
function pcfg_(g, c) {
  if (g === 'pp') return PPE.cfg(c);
  c = c && typeof c === 'object' ? c : {};
  if (g === 'ch') return { tc: [60, 180, 300, 600].indexOf(+c.tc) >= 0 ? +c.tc : 300, pub: c.pub !== false };
  if (g === 'bb') return { size: [1, 2, 3].indexOf(+c.size) >= 0 ? +c.size : 2, len: [120, 180, 300].indexOf(+c.len) >= 0 ? +c.len : 180, bots: c.bots !== false, pub: c.pub !== false };
  if (g === 'gn') return { pub: c.pub !== false };
  if (g === 'pg') return { pub: c.pub !== false, gm: Object.prototype.hasOwnProperty.call(PG_MAX, c.gm) ? c.gm : 'dm' };
  if (g === 'wg') return { map: ['ALL', 'STATE:NY', 'REGION:LI', 'THEME_PARKS:NA', 'COUNTRY:KR'].indexOf(c.map) >= 0 ? c.map : 'ALL', rules: ['MOVE', 'NO_MOVE', 'NMPZ'].indexOf(c.rules) >= 0 ? c.rules : 'MOVE', mode: c.mode === 'classic' ? 'classic' : 'battle', pub: c.pub !== false };
  return {
    dict: c.dict === 'sc' ? 'sc' : 'bp',
    mode: ['Classic', 'Blitz', 'Alphabet'].indexOf(c.mode) >= 0 ? c.mode : 'Classic',
    lives: Math.min(5, Math.max(1, Math.round(+c.lives) || 3)),
    fuse: Math.min(15, Math.max(4, Math.round(+c.fuse) || 8))
  };
}
function pstate_(code) { return pget_('ps:' + code) || { ver: 0, phase: 'lobby', state: null }; }
/* what everyone in the room may see (no player keys) */
function ppub_(r, st) {
  var o = { code: r.code, g: r.g, name: r.name, phase: r.phase, cfg: r.cfg, players: r.ps.map(pclean_) };
  if (prelay_(r.g)) { st = st || pstate_(r.code); o.phase = st.phase; o.state = st.state; o.ver = r.ver + '.' + st.ver; }
  else { o.ver = r.ver; o.m = r.m || null; o.left = r.left || {}; }
  return o;
}
function pbeat_(code, last) { var now = Date.now(); if (now - (+last || 0) > 10000) pc_().put('ph:' + code, String(now), PARTY_TTL); }
function psave_(r) { r.ver = (r.ver | 0) + 1; pput_('pm:' + r.code, r); return r; }

var PARTY_OPS = {
  create: function (q, g) {
    var who = pwho_();
    return plock_(function () {
      var code, c = pc_();
      do { code = ''; for (var i = 0; i < 5; i++) code += PARTY_CHARS.charAt(Math.floor(Math.random() * PARTY_CHARS.length)); } while (c.get('pm:' + code));
      var me = { id: pid_(), n: who.name, av: 0, ready: true, host: true, u: who.uid, k: Utilities.getUuid() };
      var nm = String(q.rname || '').replace(/[^\w '’-]/g, '').trim().slice(0, 28) || who.name + '’s room';
      var r = { code: code, g: g, name: nm, ver: 0, phase: 'lobby', cfg: pcfg_(g, q.cfg), ps: [me], at: Date.now() };
      psave_(r);
      c.put('ph:' + code, String(Date.now()), PARTY_TTL);
      var ix = pget_('pi:' + g) || []; ix.push(code); pput_('pi:' + g, ix.slice(-60));
      return { id: me.id, token: me.k, room: ppub_(r) };
    });
  },
  list: function (q, g) {
    var ix = pget_('pi:' + g) || [], keys = [];
    ix.forEach(function (c) { keys.push('pm:' + c, 'ph:' + c); if (prelay_(g)) keys.push('ps:' + c); });
    var got = keys.length ? pc_().getAll(keys) : {}, now = Date.now(), out = [];
    ix.forEach(function (c) {
      var v = got['pm:' + c]; if (!v) return;
      if (now - (+got['ph:' + c] || 0) > 45000) return;          /* the host stopped checking in */
      var r = JSON.parse(v), st = got['ps:' + c] ? JSON.parse(got['ps:' + c]) : null, h = r.ps.filter(function (p) { return p.host; })[0];
      if (r.only || (g !== 'bp' && r.cfg && r.cfg.pub === false)) return;      /* private rooms join by code only */
      var o = { code: c, name: r.name, host: h ? h.n : '?', phase: prelay_(g) ? (st ? st.phase : 'lobby') : r.phase, n: r.ps.length, max: pmax_(r), cfg: r.cfg };
      if (g === 'bp') { o.mode = r.cfg.mode; o.fuse = r.cfg.fuse; o.lives = r.cfg.lives; o.round = st && st.state && st.state.round || 1; }
      if (g === 'ch') o.tc = r.cfg.tc;
      out.push(o);
    });
    return { rooms: out.reverse() };
  },
  join: function (q, g) {
    var who = pwho_();
    return plock_(function () {
      var r = proom_(q.code, g);
      /* a challenge or tourney room is only for its players; the first time each one arrives is written down */
      if (r.only) { if (r.only.indexOf(who.uid) < 0) throw new Error('That room is private'); r.here = r.here || {}; if (!r.here[who.uid]) { r.here[who.uid] = 1; psave_(r); } }
      for (var i = 0; i < r.ps.length; i++) if (r.ps[i].u === who.uid) return { id: r.ps[i].id, token: r.ps[i].k, room: ppub_(r), back: true };
      var phase = prelay_(g) ? pstate_(r.code).phase : r.phase;
      /* a party room lets friends in during a game: they look on until the next one */
      if (phase !== 'lobby' && !(g === 'pg' && !r.only && r.cfg.pub === false)) throw new Error('Game already in progress');
      if (r.ps.length >= pmax_(r)) throw new Error('Room is full');
      var me = { id: pid_(), n: who.name, av: r.ps.length % 8, ready: g !== 'bp', u: who.uid, k: Utilities.getUuid() };
      r.ps.push(me); psave_(r);
      return { id: me.id, token: me.k, room: ppub_(r) };
    });
  },
  spectate: function (q, g) { var r = proom_(q.code, g); return { id: 's' + pid_(), room: ppub_(r) }; },
  sync: function (q, g) {
    var code = pcode_(q.code), t = Date.now(), keys = ['pm:' + code, 'ph:' + code, prelay_(g) ? 'ps:' + code : 'pe:' + code];
    var got = pc_().getAll(keys);
    if (!got['pm:' + code]) throw new Error('Room not found');
    var r = JSON.parse(got['pm:' + code]), me = pme_(r, q.k), out;
    if (me && me.host) pbeat_(code, got['ph:' + code]);
    if (prelay_(g)) {
      var st = got['ps:' + code] ? JSON.parse(got['ps:' + code]) : { ver: 0, phase: 'lobby', state: null }, ver = r.ver + '.' + st.ver;
      out = { ver: ver };
      if (q.ver !== ver) out.room = ppub_(r, st);
      if (me && me.host) {
        var seen = q.seen && typeof q.seen === 'object' ? q.seen : {}, ak = [], acts = [];
        r.ps.forEach(function (p) { if (!p.bot) ak.push('pa:' + code + ':' + p.id); });
        var ga = ak.length ? pc_().getAll(ak) : {};
        r.ps.forEach(function (p) {
          var l = ga['pa:' + code + ':' + p.id]; if (!l) return;
          JSON.parse(l).forEach(function (a) { if (a.s > (+seen[p.id] || 0)) acts.push({ t: 'word', id: p.id, w: a.w, s: a.s }); });
        });
        out.acts = acts;
      }
      return out;
    }
    var ev = got['pe:' + code] ? JSON.parse(got['pe:' + code]) : [];
    out = { mv: r.ver, ne: ev.length, safe: t - 400 };
    if (q.mv !== r.ver) out.room = ppub_(r);
    if (q.ne !== ev.length || q.mv !== r.ver) out.ev = ev;
    out.now = Date.now();
    return out;
  },
  ready: function (q, g) {
    return plock_(function () { var r = proom_(q.code, g), me = pme_(r, q.k); if (me) { me.ready = !!q.v; psave_(r); } return { ok: 1 }; });
  },
  leave: function (q, g) {
    return plock_(function () {
      var code = pcode_(q.code), r = pget_('pm:' + code); if (!r) return { ok: 1 };
      var me = pme_(r, q.k); if (!me) return { ok: 1 };
      if (prelay_(g) && me.host) { pc_().removeAll(['pm:' + code, 'ps:' + code]); return { ok: 1 }; }
      if (g === 'pp' && r.phase === 'play' && r.m) {
        for (var i = 0; i < r.m.ps.length; i++) if (r.m.ps[i].id === me.id && !(i in r.left)) r.left[i] = Date.now();
      }
      r.ps = r.ps.filter(function (p) { return p !== me; });
      if (!r.ps.some(function (p) { return !p.bot; })) { pc_().removeAll(['pm:' + code, 'ps:' + code, 'pe:' + code]); return { ok: 1 }; }
      if (me.host) { var h = r.ps.filter(function (p) { return !p.bot; })[0]; h.host = true; h.ready = true; }
      psave_(r);
      return { ok: 1 };
    });
  },
  cfg: function (q, g) {
    return plock_(function () { var r = proom_(q.code, g); phost_(r, q.k); r.cfg = pcfg_(g, q.cfg); psave_(r); return { ok: 1 }; });
  },
  addbot: function (q, g) {
    return plock_(function () {
      var r = proom_(q.code, g); phost_(r, q.k);
      if (!PARTY_BOTS[g].length) throw new Error('No bots in this game');
      if (r.ps.length >= PARTY_MAX[g]) throw new Error('Room is full');
      if (g === 'pp' && r.phase !== 'lobby') throw new Error('Game already in progress');
      var used = r.ps.map(function (p) { return p.n; }), n = PARTY_BOTS[g].filter(function (x) { return used.indexOf(x) < 0; })[0] || 'Bot' + r.ps.length;
      r.ps.push({ id: 'b' + pid_(), n: n, av: r.ps.length % 8, ready: true, bot: true, sk: Math.min(1.3, Math.max(0.7, +q.sk || 1)) });
      psave_(r);
      return { ok: 1 };
    });
  },
  rm: function (q, g) {
    return plock_(function () {
      var r = proom_(q.code, g); phost_(r, q.k);
      if (g === 'pp' && r.phase !== 'lobby') throw new Error('Game already in progress');
      r.ps = r.ps.filter(function (p) { return p.id !== q.id || p.host; });
      psave_(r);
      return { ok: 1 };
    });
  },
  /* BombParty, Chess and WorldGuessr: the host sends the match; a player sends a word, a move or a guess */
  st: function (q, g) {
    if (!prelay_(g)) throw new Error('Unknown op');
    var r = proom_(q.code, g); phost_(r, q.k);
    var st = pstate_(r.code);
    pput_('ps:' + r.code, { ver: (st.ver | 0) + 1, phase: ['lobby', 'game', 'podium'].indexOf(q.phase) >= 0 ? q.phase : st.phase, state: q.state || null });
    return { ok: 1 };
  },
  act: function (q, g) {
    if (!prelay_(g)) throw new Error('Unknown op');
    var r = proom_(q.code, g), me = pme_(r, q.k);
    if (!me) throw new Error('Not in room');
    var k = 'pa:' + r.code + ':' + me.id, l = pget_(k) || [];
    l.push({ s: Math.max(0, Math.floor(+q.s || 0)), w: String(q.w || '').slice(0, 40) });
    pput_(k, l.slice(-20));
    return { ok: 1 };
  },
  /* Puffer Party: the host starts a match, players answer, the host takes everyone back to the lobby */
  start: function (q, g) {
    if (g !== 'pp') throw new Error('Unknown op');
    return plock_(function () {
      var r = proom_(q.code, g); phost_(r, q.k);
      if (r.phase !== 'lobby') throw new Error('Game already in progress');
      if (r.ps.length < 2) throw new Error('Add at least one more player');
      var lens = Array.isArray(q.lens) ? q.lens : [];
      if (lens.length < 10 || lens.length > 400 || lens.some(function (n) { return !(n >= 2 && n <= 2000 && n === Math.floor(n)); })) throw new Error('The question decks did not load');
      if (q.v !== PPE.V) throw new Error('cove-ppver');
      r.m = { seed: Math.floor(Math.random() * 4294967296), t0: Date.now(), cfg: r.cfg, ps: r.ps.map(function (p) { return { id: p.id, n: p.n, bot: !!p.bot, av: p.av | 0 }; }), lens: lens, dk: Math.floor(+q.dk) || 0 };
      r.left = {}; r.phase = 'play';
      pput_('pe:' + r.code, []);
      psave_(r);
      return { ok: 1, room: ppub_(r) };
    });
  },
  ans: function (q, g) {
    if (g !== 'pp') throw new Error('Unknown op');
    var code = pcode_(q.code), got = pc_().getAll(['pm:' + code, 'pe:' + code]);
    if (!got['pm:' + code]) throw new Error('Room not found');
    var r = JSON.parse(got['pm:' + code]), ev = got['pe:' + code] ? JSON.parse(got['pe:' + code]) : [];
    if (r.phase !== 'play' || !r.m) return { ok: false, why: 'late', now: Date.now() };
    var me = pme_(r, q.k), pi = -1;
    if (me) for (var i = 0; i < r.m.ps.length; i++) if (r.m.ps[i].id === me.id) pi = i;
    if (pi < 0) throw new Error('Not in this match');
    var t = Date.now(), a = Math.floor(+q.a), why = PPE.check(r.m, ev, r.left || {}, t, pi, a, +q.d);
    if (why) return { ok: false, why: why, now: Date.now() };
    ev.push([t, pi, a]);
    pput_('pe:' + code, ev);
    return { ok: true, t: t, ne: ev.length, ev: ev, mv: r.ver, now: Date.now() };
  },
  lobby: function (q, g) {
    if (g !== 'pp') throw new Error('Unknown op');
    return plock_(function () {
      var r = proom_(q.code, g); phost_(r, q.k);
      r.phase = 'lobby'; r.m = null; r.left = {};
      pput_('pe:' + r.code, []);
      psave_(r);
      return { ok: 1 };
    });
  }
};
/* one door for every party game; problems come back as { err } so a match never throws mid-turn */
function party(q) {
  try {
    q = q && typeof q === 'object' ? q : {};
    var g = typeof q.g === 'string' && Object.prototype.hasOwnProperty.call(PARTY_MAX, q.g) ? q.g : null;
    if (!g) throw new Error('Unknown game');
    if (!Object.prototype.hasOwnProperty.call(PARTY_OPS, q.op)) throw new Error('Unknown op');
    return PARTY_OPS[q.op](q, g);
  } catch (e) { return { err: String(e && e.message || e) }; }
}

/* ---------------- Brackwater: the shared town ----------------
   Every player's browser runs its own game. This script passes along who is where, gathers crews for the three crew
   bosses, passes short notes between two players (trades, duels, party invitations), and keeps the boards, the guilds
   and the Exchange in the Drive file "brackwater".
   Players only ever send whole numbers and item ids: where they stand, what they're doing, their gear, and which of the
   game's ready-made chat lines they picked. Guild names are a number too: the words are in the game. Positions and notes
   live in the script cache and fade 20 seconds after the last check-in. */
var BW_SEEN = 20, BW_SHOW = 47, BW_CREW = 4, BW_WAIT = 30000, BW_HP = 320, BW_MIN = 45000, BW_CAP = 75, BW_SKILLS = 22;
/* the most each number of a player's state can be: x, y, going to x, going to y, doing, room, blade, total level, health %, boss damage, coat, chat count, chat line, gear, face, looks from chests, ship, heading, party, guild, last move, duels won */
var BW_TOP = [32000, 4480, 32000, 4480, 40, 20, 60, 1650, 100, 99999, 20, 999, 23, 3, 35, 9999, 2000, 359, 65535, 576, 19999, 99999];
/* the most one player can take off each crew boss in 2.4 seconds */
var BW_HIT = [40, 120, 320];
/* the quickest any time board believes, in milliseconds */
var BW_FAST = { slag: 45000, thal: 60000, loop: 15000, keel: 10000, long: 45000 };
var BW_GUILD = 20, BW_OFFERS = 6, BW_MARKET = 600;
var BW_XP = (function () { var a = [0], p = 0; for (var l = 1; l < BW_CAP; l++) { p += Math.floor(l + 300 * Math.pow(2, l / 7)); a.push(Math.floor(p / 4)); } return a; })();
function bwJson_(v) { try { return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function bwId_(v) { v = String(v || ''); return /^[a-z0-9]{8}$/.test(v) ? v : ''; }
/* checking a sign-in reads script properties, and Google limits those per day, so check-ins remember the answer for 20 minutes */
function bwWho_() {
  var c = pc_(), k = 'bwu:' + hash_('bw|' + String(TOKEN || '')), v = bwJson_(c.get(k));
  if (v && v.uid) return v;
  v = pwho_(); c.put(k, JSON.stringify(v), 1200); return v;
}
/* what a player has done to the sea floor this tide: numbers, and two short strings of digits */
function bwTide_(w) {
  if (!Array.isArray(w) || w.length < 12) return null;
  return w.slice(0, 12).map(function (v, i) { return i === 3 ? String(v).replace(/[^0-9a-f]/g, '').slice(0, 48) : i === 4 ? String(v).replace(/[^0-3]/g, '').slice(0, 14) : Math.max(0, Math.min(2e6, Math.round(+v) || 0)); });
}
function bwState_(s) {
  if (!Array.isArray(s)) throw new Error('Bad state');
  return BW_TOP.map(function (top, i) { var n = Math.round(+s[i]); return n > 0 ? Math.min(top, n) : 0; });
}
function bwNum_(v, top) { v = Math.floor(+v); return v > 0 ? Math.min(top, v) : 0; }
function bwItem_(v) { v = String(v || ''); return /^[a-z][a-z0-9_]{0,15}$/.test(v) ? v : ''; }
/* notes for other players: [number, who for, kind, then whole numbers or item ids]. Anything else is dropped */
function bwNotes_(o) {
  if (!Array.isArray(o)) return [];
  return o.slice(-12).map(function (m) {
    if (!Array.isArray(m) || m.length > 24 || !/^[\w-]{1,40}$/.test(String(m[1] || ''))) return null;
    return [bwNum_(m[0], 9e15), String(m[1]), bwNum_(m[2], 20)].concat(m.slice(3).map(function (v) { return typeof v === 'string' ? bwItem_(v) : bwNum_(v, 2e9); }));
  }).filter(Boolean);
}
function bwIn_(f, uid) { return !!f && f.crew.some(function (x) { return x[0] === uid; }); }
function bwFight_(f) { return { id: f.id, b: f.b | 0, seed: f.seed, t0: f.t0, crew: f.crew }; }
/* the boards: { k: Krak-Maw, l: total level, slag, thal, loop, keel, long: times, duel: wins, each { uid: { v, at } },
   g: { uid: { g: guild, w: week, p: points } }, m: { offer: { u: seller, k: item, n: how many, p: price each, at, by: buyer } } } */
var BW_BOARDS = ['k', 'l', 'slag', 'thal', 'loop', 'keel', 'long', 'duel', 'g', 'm'];
function bwBoards_(fresh) {
  var d = fresh ? null : bwJson_(cget_('d:brack'));
  if (!d) { d = rj_('brackwater', null); if (!d || typeof d !== 'object' || Array.isArray(d)) d = {};  if (!fresh) cput_('d:brack', JSON.stringify(d), 120); }
  BW_BOARDS.forEach(function (b) { if (!d[b] || typeof d[b] !== 'object') d[b] = {}; });
  return d;
}
function bwSave_(d) { wj_('brackwater', d); cput_('d:brack', JSON.stringify(d), 120); }
function bwRows_(b, up) {
  var names = allNames_(), bans = bans_();
  return Object.keys(b).filter(function (u) { return names[u] && bans.indexOf(u) < 0 && b[u] && b[u].v > 0; })
    .map(function (u) { return { id: u, n: names[u], v: b[u].v, at: b[u].at || 0 }; })
    .sort(function (x, y) { return (up ? x.v - y.v : y.v - x.v) || x.at - y.at; });
}
/* a higher total level goes on the board, at most once a minute per player; if the board is busy it goes with a later check-in */
function bwLevel_(me, xp, now) {
  if (!Array.isArray(xp) || xp.length !== BW_SKILLS) return;
  var total = 0;
  xp.forEach(function (x) { x = +x || 0; var l = 1; while (l < BW_CAP && x >= BW_XP[l]) l++; total += l; });
  if (total <= BW_SKILLS + 9) return;
  var c = pc_(), k = 'bwl:' + me.uid, last = String(c.get(k) || '').split('|');
  if (last[0]) { if (total <= +last[0] || now - (+last[1] || 0) < 60000) return; }
  else { var had = bwBoards_().l[me.uid]; if (had && had.v >= total) { c.put(k, had.v + '|0', 21600); return; } }
  var l = LockService.getScriptLock();
  if (!l.tryLock(1500)) return;
  try {
    var d = bwBoards_(true), o = d.l[me.uid];
    if (!o || total > o.v) { d.l[me.uid] = { v: total, at: now }; bwSave_(d); }
    c.put(k, total + '|' + now, 21600);
  } finally { l.releaseLock(); }
}
/* weeks start on Monday, the same count the game keeps */
function bwWeek_() { return Math.floor((Date.now() / 864e5 + 3) / 7); }
/* every guild with somebody in it: [guild, points this week, members], best first */
function bwGuilds_(d, w) {
  var t = {};
  Object.keys(d.g).forEach(function (u) { var o = d.g[u], e = t[o.g] || (t[o.g] = [0, 0]); e[1]++; if (o.w === w) e[0] += o.p; });
  return Object.keys(t).map(function (g) { return [+g, t[g][0], t[g][1]]; }).sort(function (a, b) { return b[1] - a[1]; });
}
var BW_OPS = {
  /* a player's regular check-in: here's where I am, who else is around? */
  tick: function (q, me) {
    var c = pc_(), now = Date.now(), s = bwState_(q.s), fid = bwId_(q.f), got = c.getAll(['bwi', 'bwm0', 'bwm1', 'bwm2'].concat(fid ? ['bwf:' + fid] : [])), f = fid ? bwJson_(got['bwf:' + fid]) : null;
    if (!bwIn_(f, me.uid)) { f = null; fid = ''; s[9] = 0; }
    else s[9] = Math.min(s[9], BW_HIT[f.b | 0] * (Math.floor(Math.max(0, now - f.t0) / 2400) + 2));   /* nobody hits harder than a level 75 with the best gear */
    var ids = bwJson_(got.bwi) || [], isNew = ids.indexOf(me.uid) < 0;
    if (isNew) ids.push(me.uid);
    c.put('bw:' + me.uid, JSON.stringify([me.name, s, fid, bwNotes_(q.o), bwTide_(q.w)]), BW_SEEN);
    var all = c.getAll(ids.map(function (u) { return 'bw:' + u; }));
    /* the list of who's here is written without waiting for a lock: anyone a busy moment leaves out adds themselves back on their next check-in */
    var live = ids.filter(function (u) { return u === me.uid || all['bw:' + u]; });
    if (isNew || live.length < ids.length) c.put('bwi', JSON.stringify(live.slice(-400)), 21600);
    var ps = live.filter(function (u) { return u !== me.uid; }).map(function (u) { var v = bwJson_(all['bw:' + u]); return v && [u, v[0], v[1], v[2], (v[3] || []).filter(function (n) { return n[1] === me.uid; }), v[4] || null]; }).filter(Boolean);
    if (ps.length > BW_SHOW) {
      var far = function (p) { return (p[3] && p[3] === fid ? -1e6 : 0) + (p[2][5] === s[5] ? 0 : 1e5) + Math.abs(p[2][0] - s[0]) + Math.abs(p[2][1] - s[1]); };
      ps = ps.sort(function (a, b) { return far(a) - far(b); }).slice(0, BW_SHOW);
    }
    try { bwLevel_(me, q.xp, now); } catch (e) {}
    var out = { now: Date.now(), me: me.uid, ps: ps, n: live.length };
    if (f) out.fight = bwFight_(f);
    [got.bwm0, got.bwm1, got.bwm2].forEach(function (v) {
      var m = bwJson_(v);
      if (m && m.t0 - now > 4000 && m.crew.length && m.crew.length < BW_CREW && !bwIn_(m, me.uid) && (!out.boat || m.t0 > out.boat.t0)) out.boat = { id: m.id, b: m.b | 0, n: m.crew[0][1], t0: m.t0 };
    });
    return out;
  },
  /* off to a boss (0 Krak-Maw, 1 the Slag-Behemoth, 2 Thalassor): alone right away, or on the boat that leaves when it fills up or 30 seconds after the first person gets on */
  sail: function (q, me) {
    var c = pc_(), b = bwNum_(q.b, 2), mk = function (wait) { return { id: pid_(), b: b, seed: Math.floor(Math.random() * 2147483647), t0: Date.now() + wait, crew: [[me.uid, me.name]] }; };
    if (q.solo) { var f = mk(3500); f.solo = 1; c.put('bwf:' + f.id, JSON.stringify(f), 1800); return bwFight_(f); }
    return plock_(function () {
      var now = Date.now(), m = bwJson_(c.get('bwm' + b));
      if (m && m.t0 - now > 2500 && (bwIn_(m, me.uid) || m.crew.length < BW_CREW)) {
        if (!bwIn_(m, me.uid)) m.crew.push([me.uid, me.name]);
        if (m.crew.length >= BW_CREW) m.t0 = Math.min(m.t0, now + 6000);
      } else m = mk(BW_WAIT);
      c.put('bwm' + b, JSON.stringify(m), 60); c.put('bwf:' + m.id, JSON.stringify(m), 1800);
      return bwFight_(m);
    });
  },
  /* back off the boat before it leaves */
  ashore: function (q, me) {
    return plock_(function () {
      var c = pc_(), id = bwId_(q.f), f = id && bwJson_(c.get('bwf:' + id)), at = 'bwm' + (f ? f.b | 0 : 0), m = bwJson_(c.get(at));
      if (!bwIn_(f, me.uid) || f.solo || Date.now() > f.t0) return { ok: 0 };
      f.crew = f.crew.filter(function (x) { return x[0] !== me.uid; });
      if (!f.crew.length) { c.remove('bwf:' + id); if (m && m.id === id) c.remove(at); }
      else { c.put('bwf:' + id, JSON.stringify(f), 1800); if (m && m.id === id) c.put(at, JSON.stringify(f), 60); }
      return { ok: 1 };
    });
  },
  /* a finished solo fight. The time can't beat the fastest one the rules allow, or the clock since the boat left */
  kill: function (q, me) {
    var c = pc_(), now = Date.now(), id = bwId_(q.f), f = id && bwJson_(c.get('bwf:' + id)), ms = Math.round(+q.ms), none = { place: 0 };
    if (!f || f.b || f.crew.length !== 1 || f.done || !bwIn_(f, me.uid) || !(ms >= BW_MIN) || ms > 3600000 || !(+q.d >= BW_HP) || now - f.t0 < BW_MIN || bans_().indexOf(me.uid) >= 0) return none;
    f.done = 1; c.put('bwf:' + id, JSON.stringify(f), 1800);
    ms = Math.max(ms, now - f.t0 - 12000);
    return locked_(function () {
      var d = bwBoards_(true), o = d.k[me.uid];
      if (!o || ms < o.v) { d.k[me.uid] = { v: ms, at: now }; bwSave_(d); }
      var rows = bwRows_(d.k, true), at = rows.map(function (r) { return r.id; }).indexOf(me.uid) + 1;
      return { place: at, best: rows[at - 1] ? rows[at - 1].v : ms };
    });
  },
  board: function () {
    var d = bwBoards_(), top = function (b, up) { return bwRows_(d[b], up).slice(0, 10).map(function (r) { return { id: r.id, n: r.n, v: r.v }; }); };
    return { kills: top('k', true), levels: top('l', false), t: { slag: top('slag', true), thal: top('thal', true), loop: top('loop', true), keel: top('keel', true), long: top('long', true), duel: top('duel', false) },
      guilds: bwGuilds_(d, bwWeek_()).filter(function (g) { return g[1] > 0; }).map(function (g) { return [g[0], g[1]]; }).slice(0, 10) };
  },
  /* a personal best on one of the other boards. Times only go down, duel wins only go up */
  best: function (q, me) {
    var k = String(q.k || ''), v = bwNum_(q.v, 3600000), time = Object.prototype.hasOwnProperty.call(BW_FAST, k);
    if (!time && k !== 'duel' || !v || time && v < BW_FAST[k] || bans_().indexOf(me.uid) >= 0) return { ok: 0 };
    var had = bwBoards_()[k][me.uid];
    if (had && (time ? had.v <= v : had.v >= v)) return { ok: 0 };
    return locked_(function () {
      var d = bwBoards_(true), o = d[k][me.uid];
      if (!o || (time ? v < o.v : v > o.v)) { d[k][me.uid] = { v: v, at: Date.now() }; bwSave_(d); }
      return { ok: 1 };
    });
  },
  /* guilds: say which one you're in and how many points you made this week, get back who else is in it and the rest of the guilds */
  gd: function (q, me) {
    var g = bwNum_(q.g, 576), w = bwWeek_(), p = +q.w === w ? bwNum_(q.p, 5000) : 0, out = function (d) {
      var names = allNames_(), all = bwGuilds_(d, w);
      return { g: g, m: g ? Object.keys(d.g).filter(function (u) { return d.g[u].g === g && names[u]; }).map(function (u) { return [u, names[u], d.g[u].w === w ? d.g[u].p : 0]; }) : [], top: all.slice(0, 24) };
    };
    var d0 = bwBoards_(), o0 = d0.g[me.uid];
    if (o0 ? o0.g === g && o0.w === w && o0.p >= p : !g) return out(d0);
    return locked_(function () {
      var d = bwBoards_(true), o = d.g[me.uid] || { g: 0, w: w, p: 0 };
      if (g && o.g !== g && Object.keys(d.g).filter(function (u) { return d.g[u].g === g; }).length >= BW_GUILD) return { full: 1 };
      if (!g) delete d.g[me.uid]; else d.g[me.uid] = { g: g, w: w, p: o.w === w ? Math.max(o.p, p) : p };
      bwSave_(d); return out(d);
    });
  },
  /* the Exchange. The seller's things leave their pack before they go up, and come back (or the gold does) when they take the offer down */
  mk: function (q, me) {
    var id = bwId_(q.id), now = Date.now();
    if (q.a === 'list') {
      var d0 = bwBoards_(), names = allNames_(), bans = bans_(), o = [], mine = [];
      Object.keys(d0.m).forEach(function (i) { var x = d0.m[i]; if (x.u === me.uid) mine.push([i, x.k, x.n, x.p, x.at, x.by ? 1 : 0]); else if (!x.by && names[x.u] && bans.indexOf(x.u) < 0) o.push([i, x.u, names[x.u], x.k, x.n, x.p]); });
      return { o: o.slice(-300), mine: mine };
    }
    if (!id || bans_().indexOf(me.uid) >= 0) return { err: 'gone' };
    return locked_(function () {
      var d = bwBoards_(true), x = d.m[id];
      if (q.a === 'sell') {
        var k = bwItem_(q.k), n = bwNum_(q.n, 9999), p = bwNum_(q.p, 5000000), all = Object.keys(d.m);
        if (x) return x.u === me.uid ? { ok: 1 } : { err: 'gone' };
        if (!k || !n || !p) return { err: 'bad' };
        if (all.length >= BW_MARKET || all.filter(function (i) { return d.m[i].u === me.uid; }).length >= BW_OFFERS) return { err: 'full' };
        d.m[id] = { u: me.uid, k: k, n: n, p: p, at: now }; bwSave_(d); return { ok: 1 };
      }
      if (q.a === 'buy') {
        if (!x || x.u === me.uid) return { err: 'gone' };
        if (x.by) return x.by === me.uid ? { ok: 1 } : { err: 'gone' };
        x.by = me.uid; bwSave_(d); return { ok: 1 };
      }
      if (q.a === 'take') {
        if (!x || x.u !== me.uid) return { st: 'gone' };
        delete d.m[id]; bwSave_(d); return { st: x.by ? 'sold' : 'back' };
      }
      return { err: 'bad' };
    });
  },
  /* did that trade go through? Whoever finishes one says so, in case the other side's connection dropped on the last step */
  deal: function (q) {
    var c = pc_(), k = 'bwd:' + bwNum_(q.id, 2e9);
    if (q.done) { c.put(k, '1', 21600); return { ok: 1 }; }
    return { done: c.get(k) ? 1 : 0 };
  }
};
function brack(q) {
  q = q && typeof q === 'object' ? q : {};
  if (!Object.prototype.hasOwnProperty.call(BW_OPS, q.op)) throw new Error('Unknown op');
  return BW_OPS[q.op](q, bwWho_());
}

/* ---------------- several calls in one trip (fewer runs of the script at once) ---------------- */
/* ---------------- C0VE ranked racing ----------------
   Uses the existing signed-in C0VE account token and username.
   Records one fastest time per player per track. Client-submitted times
   are not replay-verified; treat these as community-trust records. */
function raceTrack_(v) {
  var s = String(v || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 48);
  if (!s) throw new Error('cove-race-track');
  return s;
}
function raceMs_(v) {
  var n = Math.round(+v);
  if (!isFinite(n) || n < 1000 || n > 3600000) throw new Error('cove-race-time');
  return n;
}
/* race records (Drive file race-records): { tracks: { trackId: { uid: { ms, at } } }, recent: [ ... ] }, cached for two minutes */
function raceData_() {
  var c = cget_('d:race'), d = null;
  if (c != null) { try { d = JSON.parse(c); } catch (e) {} }
  if (!d) { d = rj_('race-records', null); }
  if (!d || typeof d !== 'object' || Array.isArray(d)) d = { tracks: {} };
  if (!d.tracks || typeof d.tracks !== 'object') d.tracks = {};
  if (!Array.isArray(d.recent)) d.recent = [];
  if (c == null) cput_('d:race', JSON.stringify(d), 120);
  return d;
}
function raceSave_(d) { wj_('race-records', d); cput_('d:race', JSON.stringify(d), 120); cdel_('d:racehub'); }
/* names and icons for racers: their card on the XP board, or their username */
function raceWho_() {
  if (REQ.rw) return REQ.rw;
  var nm = allNames_(), xp = bread_('xp', 'all'), adm = admins_(), out = {};
  for (var uid in nm) {
    var c = xp[uid] || {};
    out[uid] = { name: c.tag || nm[uid], un: nm[uid], av: c.av | 0, x: c.x || '', adm: adm.indexOf(uid) >= 0 ? 1 : 0 };
  }
  return (REQ.rw = out);
}
function raceRows_(d, track) {
  var t = d.tracks[track] || {}, who = raceWho_(), out = [];
  Object.keys(t).forEach(function(uid) {
    var x = t[uid], w = who[uid];
    if (!x || !(+x.ms > 0) || !w) return;
    out.push({ uid: uid, name: w.name, un: w.un, av: w.av, ms: +x.ms, at: +x.at || 0 });
  });
  out.sort(function(a,b) { return a.ms-b.ms || a.at-b.at || a.name.localeCompare(b.name); });
  out.forEach(function(x,i) { x.place = i+1; });
  return out;
}
/* one track's board (the in-game C0VE board uses this): top 50, your row, how many racers, the record */
function raceBoard(track) {
  var uid = null;
  try { uid = member_(); } catch(e) {}
  track = raceTrack_(track);
  var d = raceData_(), rows = raceRows_(d, track);
  return { track: track, rows: rows.slice(0,50), total: rows.length, wr: rows[0] ? rows[0].ms : 0,
    mine: uid ? (rows.filter(function(x){return x.uid===uid;})[0] || null) : null };
}
/* everything for the PolyTrack boards in one go: every track's times (fastest 200), who's who, the latest records.
   The hub works out racing points, places and standings from this */
function raceHub() {
  member_();
  var c = cget_('d:racehub');
  if (c != null) { try { return JSON.parse(c); } catch (e) {} }
  var d = raceData_(), who = raceWho_(), bans = bans_(), t = {}, people = {};
  Object.keys(d.tracks).forEach(function(track) {
    var rows = [];
    Object.keys(d.tracks[track]).forEach(function(uid) {
      var x = d.tracks[track][uid];
      if (!x || !(+x.ms > 0) || !who[uid] || bans.indexOf(uid) >= 0) return;
      rows.push([uid, +x.ms, +x.at || 0]); people[uid] = 1;
    });
    rows.sort(function(a,b){ return a[1]-b[1] || a[2]-b[2]; });
    if (rows.length) t[track] = rows.slice(0, 200);
  });
  var recent = d.recent.filter(function(r){ return who[r.u] && bans.indexOf(r.u) < 0; }).slice(-30).reverse();
  recent.forEach(function(r){ people[r.u] = 1; });
  var p = {};
  Object.keys(people).forEach(function(uid){ var w = who[uid]; p[uid] = [w.name, w.un, w.av, w.x, w.adm]; });
  var out = { t: t, p: p, r: recent, at: Date.now() };
  cput_('d:racehub', JSON.stringify(out), 60);
  return out;
}
function raceSubmit(track, ms) {
  var uid = member_(), name = uname_(uid);
  if (!name) throw new Error('cove-noname');
  if (bans_().indexOf(uid) >= 0) throw new Error('cove-banned');
  track = raceTrack_(track); ms = raceMs_(ms);
  duelRun_(uid, 'CV-009', ms, track); compRun_(uid, 'CV-009', ms, track);
  return locked_(function() {
    var d = raceData_(), t = d.tracks[track] || {}, old = t[uid] || null;
    if (old && ms >= (+old.ms || Infinity))
      return { ok: true, improved: false, ms: +old.ms, previous: +old.ms };
    var before = raceRows_(d, track), wr0 = before[0] || null;
    t[uid] = { ms: ms, at: Date.now() }; d.tracks[track] = t;
    var rows = raceRows_(d, track), mine = rows.filter(function(x){return x.uid===uid;})[0] || null;
    var wr = !!(mine && mine.place === 1), took = wr && (!wr0 || wr0.uid !== uid);
    d.recent.push({ u: uid, t: track, ms: ms, p: old ? +old.ms : 0, pl: mine ? mine.place : 0, wr: wr ? 1 : 0, o: took && wr0 ? wr0.ms : 0, at: Date.now() });
    if (d.recent.length > 60) d.recent = d.recent.slice(-60);
    raceSave_(d);
    if (took) { var w = raceWho_()[uid] || {}; feedAdd_({ k: 'race', uid: uid, tag: w.name || name, tr: track, v: ms }); }
    return { ok: true, improved: true, ms: ms, previous: old ? +old.ms : 0, place: mine ? mine.place : null, racers: rows.length, wr: wr, took: took, oldWr: wr0 ? wr0.ms : 0 };
  });
}
/* admins only: take every PolyTrack time a player has off the boards */
function adminRaceClear(who) {
  if (!isAdmin_(member_())) throw new Error('cove-notadmin');
  who = String(who || '');
  return locked_(function () {
    var d = rj_('race-records', null), n = 0;
    if (!d || !d.tracks) return 0;
    Object.keys(d.tracks).forEach(function (k) { if (d.tracks[k][who]) { delete d.tracks[k][who]; n++; } if (!Object.keys(d.tracks[k]).length) delete d.tracks[k]; });
    if (Array.isArray(d.recent)) d.recent = d.recent.filter(function (r) { return r.u !== who; });
    raceSave_(d);
    return n;
  });
}

/* ---------------- PolyTrack multiplayer: invite codes and the C0VE relay ----------------
   PolyTrack's own multiplayer server is replaced by this. Every page has mailboxes (an id made up in the browser);
   each mailbox is a cache entry only its own page writes: pto:<id> = { n: last number, q: [[n, to, message]], a: { from: last seen }, t }.
   A page reads the mailboxes of the pages it talks to and keeps what was sent to it. Nobody waits on a lock except
   to join an invite. Invites: pti:<code> = { h: host mailbox, n: name, x: expires }; a host's joiners: pth:<host> = [[session, joiner, at]].
   Players connect to each other directly when they can; otherwise the game's own data goes through these mailboxes too. */
var PT_CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', PT_INVITE_MS = 30 * 60 * 1000, PT_BOX_SECS = 600;
function ptId_(s) { s = String(s || ''); if (!/^[A-Za-z0-9-]{8,48}$/.test(s)) throw new Error('pt-id'); return s; }
function ptNick_(s) { return String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24); }
function ptJson_(v) { try { return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function ptNet(req) {
  req = req && typeof req === 'object' ? req : {};
  var out = {};
  if (req.host) out.host = ptHost_(req.host);
  if (req.unhost) out.unhost = ptUnhost_(req.unhost);
  if (req.join) out.join = ptJoin_(req.join);
  if (Array.isArray(req.eps)) out.eps = ptPoll_(req.eps.slice(0, 12));
  return out;
}
/* a host asks for an invite code (the same one again while it lasts) */
function ptHost_(o) {
  var sid = ptId_(o && o.sid), c = pc_(), now = Date.now(), nick = ptNick_(o.nick), code = c.get('ptk:' + sid), inv = code ? ptJson_(c.get('pti:' + code)) : null;
  if (!inv || inv.h !== sid) {
    for (var t = 0; t < 12; t++) {
      code = ''; for (var i = 0; i < 6; i++) code += PT_CODE.charAt(Math.floor(Math.random() * PT_CODE.length));
      if (!c.get('pti:' + code)) break;
    }
  }
  var put = {};
  put['pti:' + code] = JSON.stringify({ h: sid, n: nick, x: now + PT_INVITE_MS });
  put['ptk:' + sid] = code;
  c.putAll(put, PT_INVITE_MS / 1000);
  return { code: code, key: String(o.key || '') || Utilities.getUuid(), ms: PT_INVITE_MS, nick: nick || null };
}
function ptUnhost_(o) {
  var sid = ptId_(o && o.sid), c = pc_(), code = c.get('ptk:' + sid), inv = code ? ptJson_(c.get('pti:' + code)) : null;
  if (inv && inv.h === sid) c.remove('pti:' + code);
  c.remove('ptk:' + sid);
  return { ok: 1 };
}
/* a player joins with a code: the host's page finds them on its next check and reads their offer */
function ptJoin_(o) {
  var sid = ptId_(o && o.sid), c = pc_(), now = Date.now();
  var code = String(o.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12), inv = code ? ptJson_(c.get('pti:' + code)) : null;
  if (!inv || !(inv.x > now)) return { err: 'ExpiredInvite' };
  var m = o.m && typeof o.m === 'object' ? o.m : null;
  if (!m || typeof m.offer !== 'string' || JSON.stringify(m).length > 40000) return { err: 'MalformedClientData' };
  var session = Utilities.getUuid();
  var msg = { type: 'joinInvite', session: session, offer: m.offer, version: String(m.version || '0.6.3').slice(0, 24),
    mods: Array.isArray(m.mods) ? m.mods.filter(function (x) { return typeof x === 'string'; }).slice(0, 20) : [],
    isModsVanillaCompatible: m.isModsVanillaCompatible !== false, nickname: ptNick_(m.nickname) || 'Guest',
    countryCode: typeof m.countryCode === 'string' ? m.countryCode.slice(0, 8) : null, carStyle: String(m.carStyle || '').slice(0, 2000),
    iceServers: Array.isArray(m.iceServers) ? m.iceServers.slice(0, 8) : [] };
  plock_(function () {
    var l = ptJson_(c.get('pth:' + inv.h)) || [];
    l = l.filter(function (x) { return now - x[2] < 300000; }).slice(-15);
    l.push([session, sid, now]);
    c.put('pth:' + inv.h, JSON.stringify(l), PT_INVITE_MS / 1000);
  });
  var box = ptJson_(c.get('pto:' + sid)) || { n: 0, q: [], a: {} };
  box.n++; box.q.push([box.n, inv.h, msg]); box.t = now;
  c.put('pto:' + sid, JSON.stringify(box), PT_BOX_SECS);
  return { host: inv.h, session: session };
}
/* every page's regular check: send what it has, pick up what's new for it, and say what it has read */
function ptPoll_(eps) {
  var c = pc_(), now = Date.now(), keys = {}, puts = {};
  eps = eps.map(function (e) {
    e = e && typeof e === 'object' ? e : {};
    var x = { sid: ptId_(e.sid), h: !!e.h, peers: [], seen: e.seen && typeof e.seen === 'object' ? e.seen : {}, send: Array.isArray(e.send) ? e.send.slice(0, 300) : [] };
    (Array.isArray(e.peers) ? e.peers.slice(0, 24) : []).forEach(function (p) { try { p = ptId_(p); if (x.peers.indexOf(p) < 0 && p !== x.sid) x.peers.push(p); } catch (err) {} });
    keys['pto:' + x.sid] = 1; if (x.h) keys['pth:' + x.sid] = 1;
    x.peers.forEach(function (p) { keys['pto:' + p] = 1; });
    return x;
  });
  var got = c.getAll(Object.keys(keys)), more = {};
  eps.forEach(function (x) {
    if (!x.h) return;
    x.j = (ptJson_(got['pth:' + x.sid]) || []).filter(function (r) { return now - r[2] < 300000; });
    x.j.forEach(function (r) { if (x.peers.indexOf(r[1]) < 0) x.peers.push(r[1]); if (!(('pto:' + r[1]) in got)) more['pto:' + r[1]] = 1; });
  });
  if (Object.keys(more).length) { var g2 = c.getAll(Object.keys(more)); for (var k in g2) got[k] = g2[k]; }
  var out = eps.map(function (x) {
    var mine = ptJson_(got['pto:' + x.sid]) || { n: 0, q: [], a: {} }, res = { got: [], gone: [], took: 0 }, size = 0;
    if (!Array.isArray(mine.q)) mine.q = [];
    x.peers.forEach(function (p) {
      var po = ptJson_(got['pto:' + p]);
      if (!po) return;
      var seen = +x.seen[p] || 0;
      (po.q || []).forEach(function (it) { if (it[1] === x.sid && it[0] > seen && size < 150000) { res.got.push([p, it[0], it[2]]); size += JSON.stringify(it[2]).length; } });
      var ack = +((po.a || {})[x.sid]) || 0;
      if (ack) mine.q = mine.q.filter(function (it) { return it[1] !== p || it[0] > ack; });
      if (now - (+po.t || 0) > 20000) res.gone.push(p);
    });
    /* what this page has read from each one, so they can let go of it; and nothing kept for pages it no longer talks to */
    mine.a = {};
    x.peers.forEach(function (p) { if (+x.seen[p] > 0) mine.a[p] = Math.floor(+x.seen[p]); });
    mine.q = mine.q.filter(function (it) { return x.peers.indexOf(it[1]) >= 0 || x.send.some(function (s) { return Array.isArray(s) && s[0] === it[1]; }); }).slice(-1500);
    var base = JSON.stringify(mine).length;
    for (var i = 0; i < x.send.length; i++) {
      var s = x.send[i];
      if (!Array.isArray(s) || typeof s[0] !== 'string' || !/^[A-Za-z0-9-]{8,48}$/.test(s[0])) { res.took++; continue; }
      var item = [mine.n + 1, s[0], s[1] === undefined ? null : s[1]], len = JSON.stringify(item).length + 1;
      if (len > 40000) { res.took++; continue; }
      if (base + len > 90000) break;
      mine.n++; mine.q.push(item); base += len; res.took++;
    }
    mine.t = now;
    puts['pto:' + x.sid] = JSON.stringify(mine);
    if (x.h) res.j = x.j.map(function (r) { return [r[0], r[1]]; });
    return res;
  });
  if (Object.keys(puts).length) c.putAll(puts, PT_BOX_SECS);
  return out;
}

/* ---------------- inbox: quick messages, challenges, gifts, coins from admins ----------------
   One Drive file per player, m-<uid>: [{ id, t, from, tag, k, d }], newest last, 50 at most. */
var QUICK = ['gg', 'rematch?', 'nice one', 'let\'s play', 'good luck', 'on my way'];
function msgSend(to, kind, data) {
  var uid = member_(), me = (bread_('xp', 'all')[uid] || {}).tag || uname_(uid);
  if (mutes_().indexOf(uid) >= 0) throw new Error('cove-muted');
  if (!uname_(String(to || ''))) throw new Error('cove-nouser');
  var admin = isAdmin_(uid), d = null;
  if (kind === 'coins') { if (!admin) throw new Error('cove-notadmin'); d = { n: Math.max(1, Math.min(5000, Math.round(+data || 0))) }; }
  else {
    var fr = arr_(soc_().f, uid);
    if (fr.indexOf(to) < 0 && !admin) throw new Error('cove-notfriend');
    if (kind === 'q') { if (QUICK.indexOf(String(data)) < 0) throw new Error('cove-msg'); d = { s: String(data) }; }
    else if (kind === 'ch') { if (!/^CV-\d{3}$/.test(String(data && data.g)) || !(+data.v >= 0)) throw new Error('cove-msg'); d = { g: String(data.g), v: Math.round(+data.v) }; }
    else if (kind === 'gift') { if (!/^[icgfnbat]\d{1,2}$/.test(String(data))) throw new Error('cove-msg'); d = { i: String(data) }; }
    else throw new Error('cove-msg');
  }
  var c = CacheService.getScriptCache(), rk = 'ms:' + uid, n = +c.get(rk) || 0;
  if (n >= 30 && !admin) throw new Error('cove-toofast');
  c.put(rk, String(n + 1), 600);
  return locked_(function () {
    var box = rj_('m-' + to, []); if (!Array.isArray(box)) box = [];
    box.push({ id: Utilities.getUuid().slice(0, 12), t: Date.now(), from: uid, tag: String(me || '').slice(0, 12), k: kind, d: d });
    wj_('m-' + to, box.slice(-50));
    return true;
  });
}
function msgList() { var b = rj_('m-' + member_(), []); return Array.isArray(b) ? b : []; }
function msgAck(ids) {
  var uid = member_(); if (!Array.isArray(ids) || !ids.length) return true;
  return locked_(function () { var b = rj_('m-' + uid, []); if (!Array.isArray(b)) b = []; wj_('m-' + uid, b.filter(function (m) { return ids.indexOf(m.id) < 0; })); return true; });
}
function mutes_() { try { var a = JSON.parse(props_().getProperty('mutes') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }

/* ---------------- the live feed: new #1s, level milestones, new players, flagged scores (admins only) ---------------- */
function feedAdd_(e) {
  try { locked_(function () { var f = rj_('feed', []); if (!Array.isArray(f)) f = []; e.t = Date.now(); f.push(e); wj_('feed', f.slice(-60)); cdel_('d:feed'); }); } catch (x) {}
}
function feed() {
  var uid = member_(), admin = isAdmin_(uid), c = cget_('d:feed'), f = null;
  if (c != null) { try { f = JSON.parse(c); } catch (e) {} }
  if (!f) { f = rj_('feed', []); if (!Array.isArray(f)) f = []; cput_('d:feed', JSON.stringify(f), 60); }
  return f.filter(function (e) { return e.k !== 'flag' || admin; }).slice(-40).reverse();
}

/* week number (Thursday-based, same as the hub) and the level for an XP total */
function wkNo_() { return Math.floor((Date.now() / 864e5 + 3) / 7); }
function lvOf_(xp) { var L = 1, base = 0; while (xp >= base + 40 + 20 * (L - 1)) { base += 40 + 20 * (L - 1); L++; } return L; }
var BOARD_GAMES = ['CV-001', 'CV-005', 'CV-006', 'CV-007', 'CV-008', 'CV-010', 'CV-011', 'CV-012', 'CV-013', 'CV-014', 'CV-015', 'CV-018', 'CV-019'];

/* ---------------- likes and plays: hearts on the wall and what's trending this week ---------------- */
function gameStats() {
  var uid = member_(), lk = rj_('likes', {}), pl = rj_('plays-' + wkNo_(), {}), likes = {}, mine = [];
  for (var g in lk) { likes[g] = (lk[g] || []).length; if ((lk[g] || []).indexOf(uid) >= 0) mine.push(g); }
  return { likes: likes, mine: mine, plays: pl };
}
function gameLike(g, on) {
  var uid = member_(); if (!/^CV-\d{3}$/.test(String(g))) throw new Error('cove-code');
  return locked_(function () { var lk = rj_('likes', {}); var a = lk[g] || []; var i = a.indexOf(uid); if (on && i < 0) a.push(uid); if (!on && i >= 0) a.splice(i, 1); lk[g] = a; wj_('likes', lk); return a.length; });
}
function gamePlayed(g) {
  var uid = member_(); if (!/^CV-\d{3}$/.test(String(g))) return false;
  var c = CacheService.getScriptCache(), k = 'pl:' + uid + ':' + g; if (c.get(k)) return false; c.put(k, '1', 3600);
  return locked_(function () { var n = 'plays-' + wkNo_(), pl = rj_(n, {}); pl[g] = (pl[g] | 0) + 1; wj_(n, pl); return true; });
}

/* ---------------- admin tools ---------------- */
function adminFind(name) {
  if (!isAdmin_(member_())) throw new Error('cove-notadmin');
  var n = String(name || '').toLowerCase().replace(/^@/, ''), uid = /^[a-z0-9_]{3,16}$/.test(n) ? props_().getProperty('n:' + n) : null;
  if (!uid) throw new Error('cove-nouser');
  var boards = {}; BOARD_GAMES.concat(['xp']).forEach(function (g) { var b = bread_(g, 'all'); if (b[uid]) boards[g] = b[uid].v | 0; });
  var fl = {}, f = floors_(); for (var g in f) if (f[g][uid]) fl[g] = f[g][uid];
  var rc = 0; try { var rd = raceData_(); for (var tk in rd.tracks) if (rd.tracks[tk][uid]) rc++; } catch (e) {}
  return { uid: uid, uname: n, muted: mutes_().indexOf(uid) >= 0, banned: bans_().indexOf(uid) >= 0, admin: isAdmin_(uid), boards: boards, floors: fl, races: rc };
}
/* a player's runs on one board only get posted when they're over min (0 takes the floor off). Runs already up stay up */
function adminFloor(who, game, min) {
  if (!isAdmin_(member_())) throw new Error('cove-notadmin');
  if (BOARD_GAMES.indexOf(String(game)) < 0) throw new Error('cove-board');
  who = String(who || ''); if (!props_().getProperty('u:' + who)) throw new Error('cove-nouser');
  min = Math.max(0, Math.min(10000000, Math.round(+min || 0)));
  return locked_(function () {
    var f = {}; try { f = JSON.parse(props_().getProperty('floors') || '{}') || {}; } catch (e) {}
    f[game] = f[game] || {};
    if (min) f[game][who] = min; else delete f[game][who];
    if (!Object.keys(f[game]).length) delete f[game];
    props_().setProperty('floors', JSON.stringify(f)); REQ.fl = f;
    return min;
  });
}
function adminMute(who, on) {
  if (!isAdmin_(member_())) throw new Error('cove-notadmin');
  return locked_(function () { var m = mutes_(), i = m.indexOf(who); if (on && i < 0) m.push(who); if (!on && i >= 0) m.splice(i, 1); props_().setProperty('mutes', JSON.stringify(m)); return !!on; });
}
function adminUnban(who) {
  if (!isAdmin_(member_())) throw new Error('cove-notadmin');
  return locked_(function () { var b = bans_(), i = b.indexOf(who); if (i >= 0) { b.splice(i, 1); props_().setProperty('bans', JSON.stringify(b)); } return true; });
}

/* ================= chat: friends, pods, tourneys and the site-wide public chat =================
   Messages live in the cache and are copied to Drive (files c-<chat>) at most every 25 seconds, or right away when the
   other person is offline. A chat's file is 'all' (everyone), two player ids joined with '~', 'p-<pod>' or 't-<tourney>'.
   The hub names them 'all', the friend's id, 'pod' and 't:<tourney>' (chKey_ turns one into the other and checks you're allowed
   in). Messages last 7 days. */
function chKey_(uid, to) {
  to = String(to || '');
  if (to === 'all') return 'all';
  if (to === 'pod') { var v = soc_(), p = v.pm[uid]; if (!p || !v.pods[p]) throw new Error('cove-nopod'); return 'p-' + p; }
  if (/^t:[\w-]{3,16}$/.test(to)) { var c = comps_()[to.slice(2)]; if (!c || !(c.p[uid] || c.by === uid || isAdmin_(uid))) throw new Error('cove-notin'); return 't-' + to.slice(2); }
  if (/^[A-Za-z0-9_-]{20}$/.test(to) && to !== uid) return pair_(uid, to);
  throw new Error('cove-chat');
}
/* a message as one player sees it: stickers become a count and whether one of them is yours */
var STICKERS = 8;
function chOut_(m, uid) {
  if (!m.rx && !m.rp) return m;
  var o = {}; for (var k in m) if (k !== 'rx' && k !== 'rp') o[k] = m[k];
  if (m.rx) { o.rx = {}; for (var q in m.rx) if (m.rx[q].length) o.rx[q] = [m.rx[q].length, m.rx[q].indexOf(uid) >= 0 ? 1 : 0]; }
  return o;
}
function chEdit_(v, id) { v.e = (v.e | 0) + 1; v.el = (v.el || []).concat([[v.e, id]]).slice(-60); }
/* things you can put in a message besides words. The server looks each one up, so nobody can make one up */
function chCard_(uid, c) {
  if (!c || typeof c !== 'object') return null; var k = String(c.k || ''), g = String(c.g || '');
  if (k === 'inv') { var code = pcode_(c.code), rm = pget_('pm:' + code); if (!rm || rm.only || !rm.ps.some(function (p) { return p.u === uid; })) throw new Error('cove-gone'); return { k: 'inv', p: rm.g, code: code }; }
  if (k === 'best') { var b = BOARD_GAMES.indexOf(g) >= 0 ? bread_(g, 'all')[uid] : null; if (!b || !(b.v > 0)) throw new Error('cove-nobest'); return { k: 'best', g: g, v: b.v, rk: rankIn_(g, uid) }; }
  if (k === 'aw') { var a = (awards_()[uid] || []).filter(function (x) { return x.id === c.id; })[0]; if (!a) throw new Error('cove-gone'); return { k: 'aw', n: a.n, ic: a.ic, c: a.c, c2: a.c2 | 0, p: a.p | 0, t: a.t, cn: a.cn, g: a.g }; }
  if (k === 'city') { var l = c.l | 0; if (l < 1 || l > CITY_LOBS || !cityLob_(l)[uid]) throw new Error('cove-gone'); return { k: 'city', l: l }; }
  if (k === 'stk') { var sn = c.n | 0; if (sn < 0 || sn >= STICKERS) throw new Error('cove-msg'); return { k: 'stk', n: sn }; }
  if (k === 'comp') { var t = comps_()[String(c.id || '')]; if (!t) throw new Error('cove-gone'); return { k: 'comp', id: t.id, n: t.name, g: t.g }; }
  return null;
}
var CHAT_MAX = 200, CHAT_KEEP = 150, CHAT_DAYS = 7;
/* the filter's word lists (LDNOOBW, CC BY 4.0, plus our own), encoded so the words aren't sitting in the open:
   h = the message is refused and counts as a strike, s = the word is starred out */
var CHAT_H = null, CHAT_S = null;
function chatWords_() {
  if (CHAT_H) return;
  var dec = function (s) { return JSON.parse(Utilities.newBlob(Utilities.base64Decode(s)).getDataAsString('UTF-8')); };
  var list = dec('WyIyZzFjIiwiMiBnaXJscyAxIGN1cCIsImFjcm90b21vcGhpbGlhIiwiYWxhYmFtYSBob3QgcG9ja2V0IiwiYWxhc2thbiBwaXBlbGluZSIsImFuaWxpbmd1cyIsImFudXMiLCJhc3NtdW5jaCIsImF1dG8gZXJvdGljIiwiYXV0b2Vyb3RpYyIsImJhYmVsYW5kIiwiYmFieSBiYXR0ZXIiLCJiYWJ5IGp1aWNlIiwiYmFsbCBnYWciLCJiYWxsIGdyYXZ5IiwiYmFsbCBraWNraW5nIiwiYmFsbCBsaWNraW5nIiwiYmFsbCBzYWNrIiwiYmFuZ2Jyb3MiLCJiYW5nYnVzIiwiYmFyZWJhY2siLCJiYXJlbHkgbGVnYWwiLCJiYXN0YXJkbyIsImJhc3RpbmFkbyIsImJidyIsImJkc20iLCJiZWFuZXIiLCJiZWFuZXJzIiwiYmVhc3RpYWxpdHkiLCJiZXN0aWFsaXR5IiwiYmlnIGJyZWFzdHMiLCJiaWcga25vY2tlcnMiLCJiaWcgdGl0cyIsImJpcmRsb2NrIiwiYmxhY2sgY29jayIsImJsb25kZSBhY3Rpb24iLCJibG9uZGUgb24gYmxvbmRlIGFjdGlvbiIsImJsb3dqb2IiLCJibG93IGpvYiIsImJsb3cgeW91ciBsb2FkIiwiYmx1ZSB3YWZmbGUiLCJibHVtcGtpbiIsImJvbGxvY2tzIiwiYm9uZXIiLCJib29iIiwiYm9vYnMiLCJib290eSBjYWxsIiwiYnJvd24gc2hvd2VycyIsImJydW5ldHRlIGFjdGlvbiIsImJ1a2tha2UiLCJidWxsZHlrZSIsImJ1bmcgaG9sZSIsImJ1bmdob2xlIiwiYnVzdHkiLCJidXR0Y2hlZWtzIiwiYnV0dGhvbGUiLCJjYW1naXJsIiwiY2Ftc2x1dCIsImNhbXdob3JlIiwiY2FycGV0IG11bmNoZXIiLCJjYXJwZXRtdW5jaGVyIiwiY2hvY29sYXRlIHJvc2VidWRzIiwiY2lhbGlzIiwiY2lyY2xlamVyayIsImNsZXZlbGFuZCBzdGVhbWVyIiwiY2xpdCIsImNsaXRvcmlzIiwiY2xvdmVyIGNsYW1wcyIsImNvY2siLCJjb2NrcyIsImNvcHJvbGFnbmlhIiwiY29wcm9waGlsaWEiLCJjb3JuaG9sZSIsImNvb25zIiwiY3JlYW1waWUiLCJjdW0iLCJjdW1taW5nIiwiY3Vtc2hvdCIsImN1bXNob3RzIiwiY3VubmlsaW5ndXMiLCJjdW50IiwiZGF0ZSByYXBlIiwiZGF0ZXJhcGUiLCJkZWVwIHRocm9hdCIsImRlZXB0aHJvYXQiLCJkZW5kcm9waGlsaWEiLCJkaWxkbyIsImRpbmdsZWJlcnJ5IiwiZGluZ2xlYmVycmllcyIsImRpcnR5IHBpbGxvd3MiLCJkaXJ0eSBzYW5jaGV6IiwiZG9nZ2llIHN0eWxlIiwiZG9nZ2llc3R5bGUiLCJkb2dneSBzdHlsZSIsImRvZ2d5c3R5bGUiLCJkb2cgc3R5bGUiLCJkb2xjZXR0IiwiZG9tbWVzIiwiZG9ua2V5IHB1bmNoIiwiZG91YmxlIGRvbmciLCJkb3VibGUgcGVuZXRyYXRpb24iLCJkcCBhY3Rpb24iLCJkcnkgaHVtcCIsImR2ZGEiLCJlYXQgbXkgYXNzIiwiZWNjaGkiLCJlamFjdWxhdGlvbiIsImZhZyIsImZhZ2dvdCIsImZlbGNoIiwiZmVsbGF0aW8iLCJmZWx0Y2giLCJmZW1hbGUgc3F1aXJ0aW5nIiwiZmVtZG9tIiwiZmlnZ2luZyIsImZpbmdlcmJhbmciLCJmaXN0aW5nIiwiZm9vdCBmZXRpc2giLCJmb290am9iIiwiZnJvdHRpbmciLCJmdWNrIGJ1dHRvbnMiLCJmdWNrdGFyZHMiLCJmdWRnZSBwYWNrZXIiLCJmdWRnZXBhY2tlciIsImZ1dGFuYXJpIiwiZ2FuZ2JhbmciLCJnYW5nIGJhbmciLCJnYXkgc2V4IiwiZ2lhbnQgY29jayIsImdpcmwgb24gdG9wIiwiZ2lybHMgZ29uZSB3aWxkIiwiZ29hdGN4IiwiZ29hdHNlIiwiZ29ra3VuIiwiZ29sZGVuIHNob3dlciIsImdvbyBnaXJsIiwiZ29yZWdhc20iLCJncm91cCBzZXgiLCJndXJvIiwiaGFuZCBqb2IiLCJoYW5kam9iIiwiaGFyZCBjb3JlIiwiaGFyZGNvcmUiLCJoZW50YWkiLCJob21vZXJvdGljIiwiaG9ybnkiLCJob3QgY2FybCIsImhvdCBjaGljayIsImh1Z2UgZmF0IiwiaHVtcGluZyIsImluY2VzdCIsImludGVyY291cnNlIiwiamFjayBvZmYiLCJqYWlsIGJhaXQiLCJqYWlsYmFpdCIsImplbGx5IGRvbnV0IiwiamVyayBvZmYiLCJqaWdhYm9vIiwiamlnZ2Fib28iLCJqaWdnZXJib28iLCJqaXp6Iiwia2lrZSIsImtpbmJha3UiLCJraW5rc3RlciIsImtub2JiaW5nIiwibGVhdGhlciByZXN0cmFpbnQiLCJsZWF0aGVyIHN0cmFpZ2h0IGphY2tldCIsImxlbW9uIHBhcnR5IiwibGl2ZXNleCIsImxvbGl0YSIsImxvdmVtYWtpbmciLCJtYWtlIG1lIGNvbWUiLCJtYWxlIHNxdWlydGluZyIsIm1hc3R1cmJhdGUiLCJtYXN0dXJiYXRpbmciLCJtYXN0dXJiYXRpb24iLCJtZW5hZ2UgYSB0cm9pcyIsIm1pbGYiLCJtaXNzaW9uYXJ5IHBvc2l0aW9uIiwibW9uZyIsIm1vdW5kIG9mIHZlbnVzIiwibXIgaGFuZHMiLCJtdWZmIGRpdmVyIiwibXVmZmRpdmluZyIsIm5hbWJsYSIsIm5pZ2dhIiwibmlnZ2VyIiwibmlnIG5vZyIsIm5pbXBob21hbmlhIiwibmlwcGxlIiwibmlwcGxlcyIsIm5zZnciLCJuc2Z3IGltYWdlcyIsIm51dHRlbiIsIm9tb3Jhc2hpIiwib25lIGN1cCB0d28gZ2lybHMiLCJvbmUgZ3V5IG9uZSBqYXIiLCJvcmdhc20iLCJvcmd5IiwicGFlZG9waGlsZSIsInBha2kiLCJwZWRvYmVhciIsInBlZG9waGlsZSIsInBlZ2dpbmciLCJwZW5pcyIsInBob25lIHNleCIsInBpZWNlIG9mIHNoaXQiLCJwaWtleSIsInBpc3NpbmciLCJwaXNzIHBpZyIsInBpc3NwaWciLCJwbGVhc3VyZSBjaGVzdCIsInBvbGUgc21va2VyIiwicG9vbiIsInBvb250YW5nIiwicHVuYW55IiwicG9vcCBjaHV0ZSIsInBvb3BjaHV0ZSIsInBvcm4iLCJwb3JubyIsInBvcm5vZ3JhcGh5IiwicHJpbmNlIGFsYmVydCBwaWVyY2luZyIsInB0aGMiLCJwdXNzeSIsInF1ZWFmIiwicXVlZWYiLCJxdWltIiwicmFnaGVhZCIsInJhcGUiLCJyYXBpbmciLCJyYXBpc3QiLCJyZXZlcnNlIGNvd2dpcmwiLCJyaW1qb2IiLCJyaW1taW5nIiwicm9zeSBwYWxtIGFuZCBoZXIgNSBzaXN0ZXJzIiwicnVzdHkgdHJvbWJvbmUiLCJzYW50b3J1bSIsInNjaGxvbmciLCJzY2lzc29yaW5nIiwic2VtZW4iLCJzZXh1YWwiLCJzZXh1YWxseSIsInNleHVhbGl0eSIsInNoYXZlZCBiZWF2ZXIiLCJzaGF2ZWQgcHVzc3kiLCJzaGVtYWxlIiwic2hpYmFyaSIsInNoaXRibGltcCIsInNocmltcGluZyIsInNrZWV0Iiwic2x1dCIsInNtdXQiLCJzb2RvbWl6ZSIsInNvZG9teSIsInNwYXN0aWMiLCJzcGljIiwic3Bsb29nZSBtb29zZSIsInNwb29nZSIsInNwcmVhZCBsZWdzIiwic3RyYXAgb24iLCJzdHJhcG9uIiwic3RyYXBwYWRvIiwic3R5bGUgZG9nZ3kiLCJzdWljaWRlIGdpcmxzIiwidGFpbnRlZCBsb3ZlIiwidGVhIGJhZ2dpbmciLCJ0aHJvYXRpbmciLCJ0aHVtYnppbGxhIiwidGlnaHQgd2hpdGUiLCJ0aXQiLCJ0aXRzIiwidGl0dGllcyIsInRpdHR5IiwidG9uZ3VlIGluIGEiLCJ0b3dlbGhlYWQiLCJ0cmFubnkiLCJ0cmliYWRpc20iLCJ0dWIgZ2lybCIsInR1YmdpcmwiLCJ0d2luayIsInR3aW5raWUiLCJ1bmRyZXNzaW5nIiwidXBza2lydCIsInVyb3BoaWxpYSIsInZhZ2luYSIsInZlbnVzIG1vdW5kIiwidmlhZ3JhIiwidm9yYXJlcGhpbGlhIiwidm95ZXVyd2ViIiwidm95dWVyIiwidnVsdmEiLCJ3ZXRiYWNrIiwid2V0IGRyZWFtIiwid2hvcmUiLCJ3b3JsZHNleCIsIndyYXBwaW5nIG1lbiIsIndyaW5rbGVkIHN0YXJmaXNoIiwieHh4IiwidHdhdCIsImNvb24iLCJkYXJraWUiLCJuZW9uYXppIiwid2hpdGUgcG93ZXIiLCJzZXgiLCJzZXhjYW0iLCJ0b3BsZXNzIiwic2xhbnRleWUiLCJ3YW5rIiwiem9vcGhpbGlhIiwiaG93IHRvIGtpbGwiLCJob3cgdG8gbXVyZGVyIiwiZ2VuaXRhbHMiLCJudWRlIiwibnVkaXR5IiwicG9vZiIsInBhbnRpZXMiLCJlcm90aWMiLCJ2aWJyYXRvciIsImFuYWwiLCJ0aHJlZXNvbWUiLCJjYW1lbCB0b2UiLCJueW1waG8iLCJ5ZWxsb3cgc2hvd2VycyIsImt5cyIsImtpbGwgeW91cnNlbGYiLCJraWxsIHVyc2VsZiIsImtpbGwgeW91ciBzZWxmIiwiZ28gZGllIiwibmVjayB5b3Vyc2VsZiIsImhhbmcgeW91cnNlbGYiLCJyYXBlZCIsIm1vbGVzdCIsInBvcm5odWIiLCJvbmx5ZmFucyIsInNlbmQgbnVkZXMiLCJudWRlcyIsImhpdGxlciB3YXMgcmlnaHQiLCJoZWlsIGhpdGxlciIsImdhcyB0aGUiLCJzaG9vdCB1cCB0aGUgc2Nob29sIiwic2Nob29sIHNob290ZXIiLCJjb2Nrc3Vja2VyIiwidGhvdCJd');
  CHAT_H = { w: {}, p: [] }; CHAT_S = {};
  list.forEach(function (w) { if (w.indexOf(' ') >= 0) CHAT_H.p.push(w); else CHAT_H.w[chatSqz_(w)] = 1; });
  dec('WyJzaGl0IiwiZnVjayIsImJpdGNoIiwiYXNzaG9sZSIsImJhc3RhcmQiLCJidWxsc2hpdCIsInBpc3MiLCJkaWNrIiwibW90aGVyZnVja2VyIiwiZnVja2luZyIsImZ1Y2tpbiIsInNoaXR0eSIsInNoaXRoZWFkIiwiZGlja2hlYWQiLCJkdW1iYXNzIiwiamFja2FzcyIsImFyc2Vob2xlIiwiYml0Y2hlcyIsImZ1Y2tlZCIsImZ1Y2tlciIsImZ1Y2tlcnMiLCJwaXNzZWQiXQ==').forEach(function (w) { CHAT_S[chatSqz_(w)] = 1; });
}
/* letters only, with number-for-letter swaps undone and stretched letters shortened: "Sh1iiit" -> "shit" */
function chatLeet_(s) {
  try { s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
  return s.toLowerCase().replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/[5$]/g, 's').replace(/7/g, 't').replace(/[^a-z]/g, '');
}
function chatSqz_(s) { return chatLeet_(s).replace(/(.)\1+/g, '$1'); }
function chatHit_(word, set) {
  var a = chatSqz_(word); if (a.length < 3) return false;
  if (set[a]) return true;
  var ends = ['s', 'es', 'ed', 'er', 'ers', 'ing', 'in', 'y', 'z'];
  for (var i = 0; i < ends.length; i++) { var e = ends[i]; if (a.length - e.length >= 3 && a.slice(-e.length) === e && set[a.slice(0, -e.length)]) return true; }
  return false;
}
/* checks one message: { ok, s (the text to post) } or { why }. Strikes are for slurs, sexual words and threats */
function chatFilter_(raw) {
  chatWords_();
  var s = String(raw == null ? '' : raw).replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g, ' ').replace(/[\u0300-\u036f]{2,}/g, '').replace(/\s+/g, ' ').trim();
  if (!s) return { why: 'empty' };
  if (s.length > CHAT_MAX) return { why: 'long' };
  var low = s.toLowerCase();
  if (/\b(want(ed)?|going|gonna|wanna|thinking (of|about)) (to )?(kill(ing)?|hurt(ing)?|end(ing)?) (myself|my life|it all)\b|\bkms\b|\bsuicid|\bi (want|wanna) (to )?die\b/.test(low)) return { why: 'care' };
  if (/https?:|www\.|\b[a-z0-9-]{2,}\s*(\.|\(dot\)|\bdot\b)\s*(com|net|org|io|gg|app|xyz|dev|tv|gov|edu|info|site|online|club)\b|\b[a-z0-9-]{2,}\.(co|me|ly|us|to|be|link|live|fun|shop)(\/|$)/.test(low)) return { why: 'link' };
  if (/[a-z0-9._-]+\s*(@|\(at\))\s*[a-z0-9-]+\s*(\.|\bdot\b)\s*[a-z]{2,}/.test(low)) return { why: 'info' };
  if (/(\+?\d[\s().-]*){10,}/.test(s) || /\b\d{3}[\s.-]\d{4}\b/.test(s)) return { why: 'info' };
  if (/\b\d{1,5}\s+([a-z]+\s+){1,3}(street|st|avenue|ave|road|rd|lane|ln|drive|dr|blvd|boulevard|court|ct|place|pl|terrace|way)\b\.?/.test(low)) return { why: 'info' };
  if (/\b(my|his|her|their) (snap(chat)?|insta(gram)?|ig|tiktok|discord|telegram|whatsapp)\s*(user(name)?|handle|name|@)?\s*(is|:|=|-)\s*\S{3,}/.test(low) || /\b(snap(chat)?|insta(gram)?|ig|sc|tiktok|discord|disc|telegram|whatsapp|phone|cell|number)\s*(is|:|=|-|@)\s*\S*[\d_]\S*/.test(low) || /\b(add|text|dm|follow|snap|call|message) me (on|at)\s*(my\s*)?(snap|insta|ig|tiktok|discord|telegram|whatsapp|\d)/.test(low)) return { why: 'info' };
  /* words, and single letters spaced out to spell something */
  var parts = s.split(' '), flat = ' ' + low.replace(/[^a-z0-9 ]/g, '') .replace(/\s+/g, ' ') + ' ';
  for (var p = 0; p < CHAT_H.p.length; p++) if (flat.indexOf(' ' + CHAT_H.p[p] + ' ') >= 0) return { why: 'word', strike: 1 };
  var run = [];
  for (var i = 0; i <= parts.length; i++) {
    var w = parts[i] || '', l = chatLeet_(w);
    if (l.length === 1 && i < parts.length) { run.push(l); continue; }
    if (run.length >= 3) { var j = run.join(''); if (chatHit_(j, CHAT_H.w)) return { why: 'word', strike: 1 }; if (chatHit_(j, CHAT_S)) return { why: 'word' }; }
    run = [];
    if (i < parts.length && chatHit_(w, CHAT_H.w)) return { why: 'word', strike: 1 };
    var bits = w.split(/[-_\/.,+]+/); if (bits.length > 1) for (var b = 0; b < bits.length; b++) if (chatHit_(bits[b], CHAT_H.w)) return { why: 'word', strike: 1 };
  }
  s = parts.map(function (w) { return chatHit_(w, CHAT_S) || /f+[^a-z]*u+[^a-z]*c+[^a-z]*k/i.test(w) ? w.charAt(0) + '****' : w; }).join(' ');
  if (s.length > 12 && s.replace(/[^a-z]/gi, '').length > 8 && s === s.toUpperCase()) s = s.charAt(0) + s.slice(1).toLowerCase();
  return { ok: 1, s: s.replace(/(.)\1{7,}/g, '$1$1$1$1') };
}
function clean_(s, max) { var f = chatFilter_(String(s || '').slice(0, max)); return f.ok && f.s.indexOf('****') < 0 && !reservedTag_(f.s) ? f.s : ''; }

function pair_(a, b) { return a < b ? a + '~' + b : b + '~' + a; }
function cfile_(k) { return 'c-' + k; }
function cread_(k) {
  var c = cget_('ch:' + k), v = null;
  if (c != null) { try { v = JSON.parse(c); } catch (e) {} }
  if (!v) { v = rj_(cfile_(k), null); if (!v || !Array.isArray(v.m)) v = { n: 0, d: 0, e: 0, m: [] }; cput_('ch:' + k, JSON.stringify(v), 21600); }
  return v;
}
function cwrite_(k, v) {
  var old = Date.now() - CHAT_DAYS * 864e5;
  v.m = v.m.filter(function (m) { return m.t > old; }).slice(-CHAT_KEEP);
  cput_('ch:' + k, JSON.stringify(v), 21600);
  pc_().put('cd:' + k, '1', 21600);
}
/* copy a chat to Drive if it changed and hasn't been copied in the last 25 seconds */
function cflush_(k, now) {
  var c = pc_(); if (!c.get('cd:' + k)) return;
  if (!now && c.get('cf:' + k)) return;
  c.put('cf:' + k, '1', 25); c.remove('cd:' + k);
  try { var s = cget_('ch:' + k); if (s) wj_(cfile_(k), JSON.parse(s)); } catch (e) { c.put('cd:' + k, '1', 21600); }
}
/* your list of chats: who wrote last, and how far you've read. ix = { peer: { i, r, t, s, by } } */
function cix_(uid) {
  var c = cget_('ci:' + uid), v = null; if (c != null) { try { v = JSON.parse(c); } catch (e) {} }
  if (!v) { v = rj_('ci-' + uid, null); if (!v || typeof v !== 'object' || Array.isArray(v)) v = {}; cput_('ci:' + uid, JSON.stringify(v), 21600); }
  return v;
}
function cixw_(uid, v, now) {
  cput_('ci:' + uid, JSON.stringify(v), 21600);
  var c = pc_(); if (!now && c.get('cif:' + uid)) { c.put('cid:' + uid, '1', 21600); return; }
  c.put('cif:' + uid, '1', 40); c.remove('cid:' + uid); wj_('ci-' + uid, v);
}
function set_(v, uid) { var s = v.set && v.set[uid] || {}; return { dm: s.dm === 0 ? 0 : 1, ch: s.ch === 'all' || s.ch === 'none' ? s.ch : 'friends', hide: s.hide ? 1 : 0 }; }
function blocked_(v, a, b) { var x = v.bl || {}; return (x[a] || []).indexOf(b) >= 0 || (x[b] || []).indexOf(a) >= 0; }
function strikes_() { var c = cget_('d:strikes'), v = null; if (c != null) { try { v = JSON.parse(c); } catch (e) {} } if (!v) { v = rj_('strikes', {}); cput_('d:strikes', JSON.stringify(v), 3600); } return v; }
function strikesw_(v) { wj_('strikes', v); cput_('d:strikes', JSON.stringify(v), 3600); }
/* minutes left on a chat timeout (strikes: 10 minutes, then an hour, then a day; or one set by an admin) */
function chatOut_(uid) {
  var t = +pc_().get('co:' + uid) || 0; if (!t) return 0;
  return Math.max(0, t - Date.now());
}
function chatStrike_(uid, tag, text) {
  return locked_(function () {
    var s = strikes_(), x = s[uid] || { n: 0, t: 0 }, now = Date.now();
    if (now - x.t > 14 * 864e5) x.n = 0;
    x.n++; x.t = now; s[uid] = x; strikesw_(s);
    var mins = x.n === 1 ? 0 : x.n === 2 ? 10 : x.n === 3 ? 60 : 1440;
    if (mins) pc_().put('co:' + uid, String(now + mins * 60000), Math.min(21600, mins * 60));
    if (mins > 360) { x.till = now + mins * 60000; strikesw_(s); }
    return mins;
  });
}
function chatSend(to, text, card, re) {
  var uid = member_(), c = pc_(), now = Date.now(), k = chKey_(uid, to), pub = k.indexOf('~') < 0;
  chatMay_(uid);
  if (!pub) {
    var soc = soc_(); to = String(to);
    if (arr_(soc.f, uid).indexOf(to) < 0) throw new Error('cove-notfriend');
    if (blocked_(soc, uid, to) || !set_(soc, to).dm) throw new Error('cove-nodm');
  }
  var last = +c.get('cr:' + uid) || 0;
  if (now - last < 1400) throw new Error('cove-toofast');
  c.put('cr:' + uid, String(now), 60);
  var xp = bread_('xp', 'all')[uid] || {}, kd = chCard_(uid, card), f = kd && !String(text || '').trim() ? { ok: 1, s: '' } : chatFilter_(text);
  if (!f.ok) {
    if (f.strike) { var mins = chatStrike_(uid, xp.tag, text); throw new Error('cove-word:' + mins); }
    throw new Error('cove-chat-' + f.why);
  }
  var lk = hash_((f.s.toLowerCase().replace(/[^a-z0-9]/g, '') || f.s) + (kd ? JSON.stringify(kd) : '')).slice(0, 12), prev = (c.get('cl:' + uid) || '').split(',');
  if (k === 'all' && prev.indexOf(lk) >= 0) throw new Error('cove-repeat');
  c.put('cl:' + uid, [lk].concat(prev).slice(0, 2).join(','), 90);
  var msg = null;
  locked_(function () {
    var v = cread_(k); v.n = (v.n | 0) + 1;
    msg = { i: v.n, t: now, u: uid, s: f.s }; if (kd) msg.k = kd;
    if (re) { var q = v.m.filter(function (x) { return x.i === (re | 0) && !x.del; })[0]; if (q) msg.re = { i: q.i, u: q.u, g: q.g || uname_(q.u) || '', s: (q.s || (q.k ? 'Shared something' : '')).slice(0, 70) }; }
    if (pub) { msg.g = xp.tag || uname_(uid); msg.av = xp.av | 0; msg.x = xp.x || ''; if (isAdmin_(uid)) msg.adm = 1; var aw = awTop_(uid); if (aw) msg.aw = aw; }
    v.m.push(msg); cwrite_(k, v);
    if (!pub) {
      var a = cix_(uid), b = cix_(to), s = f.s.slice(0, 60) || { inv: 'Invited you to a game', best: 'Shared a score', city: 'Meet up in C0VE City', aw: 'Shared an award', comp: 'Shared a tourney', stk: 'Sent a sticker' }[kd.k];
      a[to] = { i: v.n, r: v.n, t: now, s: s, by: uid };
      b[uid] = { i: v.n, r: b[uid] ? b[uid].r | 0 : 0, t: now, s: s, by: uid };
      var off = !online_([to])[to];
      cixw_(uid, a); cixw_(to, b, off); if (off) cflush_(k, true);
    }
  });
  if (!pub) c.remove('ty:' + k + ':' + uid);
  cflush_(k);
  return msg;
}
/* muted, banned or on a chat timeout: throws. Everything with words in it checks this first */
function chatMay_(uid) {
  var now = Date.now(), c = pc_();
  if (mutes_().indexOf(uid) >= 0 || bans_().indexOf(uid) >= 0) throw new Error('cove-muted');
  var out = chatOut_(uid);
  if (!out) { var sx = strikes_()[uid]; if (sx && sx.till > now) { out = sx.till - now; c.put('co:' + uid, String(sx.till), Math.min(21600, Math.ceil(out / 1000))); } }
  if (out) throw new Error('cove-timeout:' + Math.ceil(out / 60000));
}
/* slap a sticker on a message, or peel yours off */
function chatReact(to, id, n) {
  var uid = member_(), k = chKey_(uid, to); id = id | 0; n = n | 0; if (n < 0 || n >= STICKERS) throw new Error('cove-msg'); chatMay_(uid);
  if (k.indexOf('~') >= 0 && blocked_(soc_(), uid, String(to))) throw new Error('cove-nodm');
  return locked_(function () {
    var v = cread_(k), m = v.m.filter(function (x) { return x.i === id && !x.del; })[0]; if (!m) return false;
    m.rx = m.rx || {}; var l = m.rx[n] = m.rx[n] || [], at = l.indexOf(uid); if (at >= 0) l.splice(at, 1); else if (l.length < 200) l.push(uid); if (!l.length) delete m.rx[n];
    chEdit_(v, id); cwrite_(k, v); return chOut_(m, uid);
  });
}
/* what's new since last time, in one trip. o: { a: last public message id (or null when the public chat is closed), ad: public delete count,
   dm: the friend whose chat is open, i: last id there, dd: delete count there, seen: 1 when it's on screen } */
function chatSync(o) {
  var uid = member_(), out = { now: Date.now() }, c = pc_(); o = o || {};
  var ix = cix_(uid);
  if (o.k) {
    var k = null; try { k = chKey_(uid, o.k); } catch (e) { out.c = { k: o.k, err: String(e.message || e) }; }
    if (k) {
      var v = cread_(k), from = +o.i, all = !(from >= 0) || (o.d | 0) !== (v.d | 0), seen = o.e | 0, el = v.el || [];
      if (!all && seen < (v.e | 0) && (!el.length || el[0][0] > seen + 1)) all = true;
      var m = v.m.filter(function (x) { return !x.del && (all || x.i > from); }).slice(-CHAT_KEEP).map(function (x) { return chOut_(x, uid); });
      out.c = { k: o.k, m: m, n: v.n | 0, d: v.d | 0, e: v.e | 0, all: all ? 1 : 0 }; if (v.pin) out.c.pin = v.pin;
      if (!all && seen < (v.e | 0)) { var ids = {}; el.forEach(function (x) { if (x[0] > seen) ids[x[1]] = 1; }); out.c.ch = v.m.filter(function (x) { return ids[x.i] && !x.del && x.i <= from; }).map(function (x) { return chOut_(x, uid); }); }
      cflush_(k);
      if (k.indexOf('~') >= 0) {
        if (o.seen && ix[o.k] && (ix[o.k].r | 0) < (ix[o.k].i | 0)) locked_(function () { var a = cix_(uid); if (a[o.k]) { a[o.k].r = a[o.k].i; cixw_(uid, a); ix = a; } });
        if (o.ty) c.put('ty:' + k + ':' + uid, '1', 8);
        if (c.get('ty:' + k + ':' + o.k)) out.c.ty = 1;
        var h = cix_(o.k)[uid]; if (h) out.c.sr = h.r | 0;
      }
    }
  }
  out.an = cread_('all').n | 0;
  var soc = soc_(), pod = soc.pm[uid]; if (pod && soc.pods[pod]) { var pv = cread_('p-' + pod), lm = pv.m.filter(function (x) { return !x.del; }).slice(-1)[0]; out.pod = { n: pv.n | 0, name: soc.pods[pod].name, t: lm ? lm.t : 0, s: lm ? (lm.g || '') + ': ' + (lm.s || 'shared something') : '', by: lm ? lm.u : '' }; }
  if (c.get('cid:' + uid) && !c.get('cif:' + uid)) cixw_(uid, ix);
  out.ix = ix;
  var t = chatOut_(uid); if (t) out.out = Math.ceil(t / 60000);
  out.ch = duelMine_(uid);
  out.tm = compMine_(uid);
  return out;
}
/* reports go to the admins; a public message three different people report is hidden until one of them looks */
function chatReport(to, id) {
  var uid = member_(), key = chKey_(uid, to); id = id | 0;
  return locked_(function () {
    var v = cread_(key), m = v.m.filter(function (x) { return x.i === id; })[0]; if (!m || m.u === uid) return false;
    m.rp = m.rp || []; if (m.rp.indexOf(uid) >= 0) return true;
    m.rp.push(uid); if (key.indexOf('~') < 0 && m.rp.length >= 3 && !m.del) { m.del = 1; v.d = (v.d | 0) + 1; }
    cwrite_(key, v); repAdd_({ k: key, i: id, mt: m.t, u: m.u, tag: m.g || uname_(m.u), s: m.s, by: uname_(uid), n: m.rp.length });
    return true;
  });
}
function repAdd_(e) {
  var r = rj_('reports', []); if (!Array.isArray(r)) r = [];
  var old = r.filter(function (x) { return x.k === e.k && x.i === e.i; })[0]; if (old) old.n = Math.max(e.n | 0, (old.n | 0) + (e.k === 'city' ? 1 : 0)); else { e.t = Date.now(); r.push(e); }
  wj_('reports', r.slice(-100));
}
function chatReports() { if (!isAdmin_(member_())) throw new Error('cove-notadmin'); var r = rj_('reports', []); return (Array.isArray(r) ? r : []).slice().reverse(); }
/* admins: take a message down and/or give a timeout, and close the report. o: { k, i, del, mins } */
function chatMod(o) {
  if (!isAdmin_(member_())) throw new Error('cove-notadmin');
  o = o || {};
  return locked_(function () {
    var key = String(o.k || 'all'), v = cread_(key), m = v.m.filter(function (x) { return x.i === (o.i | 0); })[0], who = m ? m.u : String(o.u || '');
    if (o.del && m && !m.del) { m.del = 1; v.d = (v.d | 0) + 1; if (v.pin && v.pin.i === m.i) delete v.pin; cwrite_(key, v); cflush_(key, true); }
    if ('pin' in o && m) { if (o.pin) v.pin = { i: m.i, s: (m.s || 'Shared something').slice(0, 160), g: m.g || uname_(m.u) }; else delete v.pin; cwrite_(key, v); cflush_(key, true); return true; }
    if (o.undo && m && m.del) { delete m.del; m.rp = []; v.d = (v.d | 0) + 1; cwrite_(key, v); }
    if (o.mins && who) { var till = Date.now() + Math.min(10080, Math.max(1, o.mins | 0)) * 60000, s = strikes_(), x = s[who] || { n: 0, t: 0 }; x.till = till; x.t = Date.now(); s[who] = x; strikesw_(s); pc_().put('co:' + who, String(till), Math.min(21600, Math.ceil((till - Date.now()) / 1000))); }
    var r = rj_('reports', []); wj_('reports', (Array.isArray(r) ? r : []).filter(function (x) { return !(x.k === key && x.i === (o.i | 0)); }));
    return true;
  });
}
/* who can message and challenge you, hiding when you're online, and blocking */
function socSet(o) {
  var uid = member_(); o = o || {};
  return socEdit_(function (v) {
    v.set = v.set || {}; v.bl = v.bl || {}; var s = set_(v, uid);
    if ('dm' in o) s.dm = o.dm ? 1 : 0;
    if ('ch' in o && ['all', 'friends', 'none'].indexOf(o.ch) >= 0) s.ch = o.ch;
    if ('hide' in o) { s.hide = o.hide ? 1 : 0; if (s.hide) pc_().remove('on:' + uid); }
    v.set[uid] = s; v.hd = v.hd || {}; if (s.hide) v.hd[uid] = 1; else delete v.hd[uid];
    if (/^[A-Za-z0-9_-]{20}$/.test(String(o.block || '')) && o.block !== uid) {
      var b = arr_(v.bl, uid); if (b.indexOf(o.block) < 0) b.push(o.block); v.bl[uid] = b.slice(-200);
      ['f', 'rq'].forEach(function (k) { [[uid, o.block], [o.block, uid]].forEach(function (q) { if (Array.isArray(v[k][q[0]])) v[k][q[0]] = v[k][q[0]].filter(function (u) { return u !== q[1]; }); }); });
    }
    if (o.unblock) v.bl[uid] = arr_(v.bl, uid).filter(function (u) { return u !== o.unblock; });
    return socMine_(v, uid);
  });
}
function socMine_(v, uid) { var s = set_(v, uid); s.bl = ((v.bl || {})[uid] || []).map(function (u) { return { uid: u, n: uname_(u) || '?' }; }); return s; }

/* ================= challenges: one player against another =================
   Party games open a private room for the two of them ('live'). Score games are a duel: after accepting, each player's first
   finished run counts, and the better one wins within a day ('score'; 'race' = a PolyTrack track, fastest time).
   Live ones can be best of 3 or 5 (bo): every game gets a fresh room, and the two take turns hosting. A challenge with nobody
   named in it (st 'open') sits in the public chat until someone takes it. */
var DUEL_LIVE = { 'CV-007': 'pp', 'CV-008': 'bp', 'CV-011': 'ch', 'CV-013': 'wg', 'CV-014': 'bb', 'CV-015': 'pg', 'CV-018': 'gn' };
var DUEL_SCORE = ['CV-001', 'CV-005', 'CV-006', 'CV-010'], DUEL_CFG = { ch: { tc: 300 }, bb: { size: 1, len: 180, bots: false }, wg: { mode: 'battle' }, bp: { lives: 3, fuse: 8 }, pp: {}, pg: {}, gn: {} };
function duels_() { var c = cget_('d:duels'), v = null; if (c != null) { try { v = JSON.parse(c); } catch (e) {} } if (!v) { v = rj_('duels', {}); if (!v || typeof v !== 'object' || Array.isArray(v)) v = {}; cput_('d:duels', JSON.stringify(v), 600); } return v; }
function duelEdit_(fn) {
  return locked_(function () {
    var v = duels_(), now = Date.now();
    for (var k in v) { var d = v[k]; if (now > d.x + 3 * 864e5 || (d.st !== 'done' && d.st !== 'on' && now > d.x) || (d.st === 'no' && now > d.t + 6e4)) delete v[k]; }
    var out = fn(v); wj_('duels', v); cput_('d:duels', JSON.stringify(v), 600); return out;
  });
}
/* a private room for exactly these players, made by the script. The first one is the host; joining hands them their seat */
function proomFor_(g, uids, cfg, tag) {
  return plockSoft_(function () {
    var code, c = pc_();
    do { code = ''; for (var i = 0; i < 5; i++) code += PARTY_CHARS.charAt(Math.floor(Math.random() * PARTY_CHARS.length)); } while (c.get('pm:' + code));
    var cf = {}, k; for (k in DUEL_CFG[g] || {}) cf[k] = DUEL_CFG[g][k]; for (k in cfg || {}) cf[k] = cfg[k]; cf.pub = false;
    if (g === 'pg' && !Object.prototype.hasOwnProperty.call(PG_MAX, cf.gm)) { var pl = Object.keys(PG_MAX); cf.gm = pl[Math.floor(Math.random() * pl.length)]; }
    var r = { code: code, g: g, name: g === 'ch' ? 'Match - 1200 - 0' : tag || 'Match', ver: 0, phase: 'lobby', cfg: pcfg_(g, cf), only: uids, at: Date.now(),
      ps: [{ id: pid_(), n: uname_(uids[0]), av: 0, ready: true, host: true, u: uids[0], k: Utilities.getUuid() }] };
    psave_(r); c.put('ph:' + code, String(Date.now()), PARTY_TTL);
    return code;
  });
}
function plockSoft_(fn) { return LOCKED_ ? fn() : locked_(fn); }
function duelOut_(d, uid) {
  var o = d.a === uid ? d.b : d.a, x = bread_('xp', 'all')[o] || {};
  return { id: d.id, k: d.k, g: d.g, st: d.st, me: d.a === uid ? 'a' : 'b', o: { uid: o, tag: o ? x.tag || uname_(o) || '?' : 'Anyone', av: x.av | 0, x: x.x || '', lv: lvOf_(x.v | 0) }, t: d.t, x: d.x, code: d.st === 'on' ? d.code || '' : '', tr: d.tr || '', pg: d.pg || '', bo: d.bo || 1, sc: d.sc ? d.a === uid ? d.sc : [d.sc[1], d.sc[0]] : [0, 0], gm: d.gm || 1, note: d.note || '', mine: d.r[uid] == null ? null : d.r[uid], theirs: d.r[uid] == null && d.st !== 'done' ? (d.r[o] == null ? null : 'in') : d.r[o] == null ? null : d.r[o], w: d.w === undefined ? null : d.w === uid ? 1 : d.w === '' ? 0 : -1 };
}
function duelMine_(uid) {
  var v = duels_(), now = Date.now(), out = [], late = false;
  for (var k in v) { var d = v[k]; if (d.a !== uid && d.b !== uid) continue; if (d.st === 'on' && (now > d.x || (d.k === 'live' && d.rt && now - d.rt > 60000))) late = true; if (d.st !== 'done' && d.st !== 'on' && now > d.x) continue; if (d.st === 'done' && now - (d.dt || 0) > 864e5) continue; if (d.st === 'no' && now - (d.dt || 0) > 60000) continue; out.push(duelOut_(d, uid)); }
  if (late) duelEdit_(function (v) { for (var k in v) { var d = v[k]; if (d.st !== 'on') continue; if (now > d.x) duelEnd_(d); else if (d.k === 'live' && d.rt && now - d.rt > 60000) duelGame_(d); } });
  return out.sort(function (a, b) { return b.t - a.t; }).slice(0, 20);
}
function duelSend(to, g, o) {
  var uid = member_(), soc = soc_(); to = String(to || ''); g = String(g || ''); o = o || {};
  var bo = DUEL_LIVE[g] && (o.bo === 3 || o.bo === 5) ? o.bo : 1, note = o.note ? clean_(o.note, 60) : '';
  if (to === '*') return duelOpen_(uid, g, bo);
  if (mutes_().indexOf(uid) >= 0 || bans_().indexOf(uid) >= 0) throw new Error('cove-muted');
  if (!uname_(to) || to === uid) throw new Error('cove-nouser');
  var s = set_(soc, to); if (blocked_(soc, uid, to) || s.ch === 'none' || (s.ch !== 'all' && arr_(soc.f, uid).indexOf(to) < 0 && !downs_([to])[to])) throw new Error('cove-nochal');
  var k = DUEL_LIVE[g] ? 'live' : DUEL_SCORE.indexOf(g) >= 0 ? 'score' : g === 'CV-009' ? 'race' : null; if (!k) throw new Error('cove-code');
  var tr = k === 'race' ? raceTrack_(o.track) : '', pg = g === 'CV-015' && Object.prototype.hasOwnProperty.call(PG_MAX, o.pg) ? o.pg : '';   /* one of the Party Games; with none picked, every game is a surprise */
  return duelEdit_(function (v) {
    var n = 0; for (var i in v) { var d = v[i]; if (d.a === uid && (d.st === 'sent' || d.st === 'on')) { n++; if (d.b === to && d.g === g) { if (d.st === 'on' && d.k === 'live') { delete v[i]; n--; } else throw new Error('cove-already'); } } }
    if (n >= 8) throw new Error('cove-toofast');
    var id = Utilities.getUuid().slice(0, 12), now = Date.now();
    v[id] = { id: id, k: k, g: g, a: uid, b: to, t: now, x: now + (k === 'live' ? 10 * 60000 : 864e5), st: 'sent', r: {}, tr: tr, pg: pg, bo: bo, sc: [0, 0], gm: 1, note: note };
    return duelOut_(v[id], uid);
  });
}
/* "who wants one?": a challenge in the public chat that the first person to press it takes */
function duelOpen_(uid, g, bo) {
  if (!DUEL_LIVE[g]) throw new Error('cove-code'); chatMay_(uid);
  var d = duelEdit_(function (v) {
    for (var i in v) if (v[i].a === uid && (v[i].st === 'open' || (v[i].st === 'on' && v[i].k === 'live'))) { if (v[i].st === 'open') delete v[i]; else throw new Error('cove-already'); }
    var id = Utilities.getUuid().slice(0, 12), now = Date.now(); return v[id] = { id: id, k: 'live', g: g, a: uid, b: '', t: now, x: now + 10 * 60000, st: 'open', r: {}, tr: '', bo: bo, sc: [0, 0], gm: 1, note: '' };
  });
  locked_(function () { var v = cread_('all'), xp = bread_('xp', 'all')[uid] || {}; v.n = (v.n | 0) + 1; var m = { i: v.n, t: Date.now(), u: uid, s: '', g: xp.tag || uname_(uid), av: xp.av | 0, x: xp.x || '', k: { k: 'open', id: d.id, g: g, bo: bo } }; if (isAdmin_(uid)) m.adm = 1; v.m.push(m); cwrite_('all', v); });
  return duelOut_(d, uid);
}
function duelTake(id) {
  var uid = member_(); if (bans_().indexOf(uid) >= 0) throw new Error('cove-muted');
  return duelEdit_(function (v) {
    var d = v[id]; if (!d || d.st !== 'open' || Date.now() > d.x) throw new Error('cove-gone'); if (d.a === uid) throw new Error('cove-own'); if (blocked_(soc_(), uid, d.a)) throw new Error('cove-gone');
    if (!online_([d.a])[d.a]) { delete v[id]; throw new Error('cove-gone'); }
    d.b = uid; d.st = 'on'; d.x = Date.now() + 60 * 60000; d.code = proomFor_(DUEL_LIVE[d.g], [d.a, d.b], null, 'Challenge'); return duelOut_(d, uid);
  });
}
/* yes or no to a challenge; the sender can also take theirs back */
function duelAnswer(id, yes) {
  var uid = member_();
  return duelEdit_(function (v) {
    var d = v[id]; if (!d || (d.a !== uid && d.b !== uid)) throw new Error('cove-gone');
    if (d.a === uid || !yes) { if (d.st === 'sent' || d.st === 'open') { if (d.a === uid) delete v[id]; else { d.st = 'no'; d.dt = Date.now(); } } else if (d.st === 'on' && !yes) { d.st = 'no'; d.dt = Date.now(); } return true; }
    if (d.st !== 'sent') return duelOut_(d, uid);
    d.st = 'on'; d.x = Date.now() + (d.k === 'live' ? 60 * 60000 : 864e5);
    if (d.k === 'live') d.code = proomFor_(DUEL_LIVE[d.g], [d.a, d.b], { gm: d.pg }, 'Challenge');
    return duelOut_(d, uid);
  });
}
/* better score wins (lower time in a race); a missing score loses to a score */
function duelEnd_(d) {
  var a = d.r[d.a], b = d.r[d.b]; d.st = 'done'; d.dt = Date.now();
  if (d.k === 'live') { d.w = d.sc[0] === d.sc[1] ? '' : d.sc[0] > d.sc[1] ? d.a : d.b; return; }
  if (a == null && b == null) d.w = ''; else if (a == null) d.w = d.b; else if (b == null) d.w = d.a;
  else d.w = a === b ? '' : (d.k === 'race' ? a < b : a > b) ? d.a : d.b;
  if (a == null && b == null) return; h2hAdd_(d, d.w);
}
function h2hAdd_(d, w) { var h = rj_('h2h', {}), p = pair_(d.a, d.b), x = h[p] || (h[p] = {}), y = x[d.g] || (x[d.g] = {}); if (w) y[w] = (y[w] | 0) + 1; else y.d = (y.d | 0) + 1; wj_('h2h', h); cdel_('d:h2h'); }
/* one live game is over: count it, then either that's the match or the next game gets its room */
function duelGame_(d) {
  var a = d.r[d.a], b = d.r[d.b], w = (a === 'w' && b !== 'w') || (b === 'l' && a !== 'l') ? d.a : (b === 'w' && a !== 'w') || (a === 'l' && b !== 'l') ? d.b : '';
  d.last = w; h2hAdd_(d, w); if (w) d.sc[w === d.a ? 0 : 1]++; d.dr = w ? d.dr | 0 : (d.dr | 0) + 1;
  if ((d.bo || 1) === 1 || d.sc[0] * 2 > d.bo || d.sc[1] * 2 > d.bo || d.dr > 3) { duelEnd_(d); return; }
  d.gm = (d.gm | 0) + 1; d.r = {}; d.rt = 0; d.x = Date.now() + 60 * 60000; d.code = proomFor_(DUEL_LIVE[d.g], d.gm % 2 ? [d.a, d.b] : [d.b, d.a], { gm: d.pg }, 'Challenge');
}
/* a live match's result from one side: 'w', 'l' or 'd'. A loss is believed right away; a win waits a minute for the other side */
function duelResult(id, res, code) {
  var uid = member_(); if (['w', 'l', 'd'].indexOf(res) < 0) throw new Error('cove-msg');
  return duelEdit_(function (v) {
    var d = v[id]; if (!d || d.k !== 'live' || (d.a !== uid && d.b !== uid)) return null;
    if (d.st !== 'on' || (code && code !== d.code)) return duelOut_(d, uid);
    var o = d.a === uid ? d.b : d.a; d.r[uid] = res; d.rt = d.rt || Date.now();
    if (res === 'l' && d.r[o] == null) d.r[o] = 'w';
    if (d.r[o] != null) duelGame_(d);
    return duelOut_(d, uid);
  });
}
/* a finished run in a score game, or a time on a track, counts toward any duel that's waiting for it */
function duelRun_(uid, g, val, track) {
  try {
    var v = duels_(), hit = false; for (var k in v) { var d = v[k]; if (d.st === 'on' && d.g === g && d.k !== 'live' && (d.a === uid || d.b === uid) && d.r[uid] == null && (d.k !== 'race' || d.tr === track)) hit = true; }
    if (!hit) return;
    duelEdit_(function (v) { for (var k in v) { var d = v[k]; if (d.st === 'on' && d.g === g && d.k !== 'live' && (d.a === uid || d.b === uid) && d.r[uid] == null && (d.k !== 'race' || d.tr === track)) { d.r[uid] = val; if (d.r[d.a] != null && d.r[d.b] != null) duelEnd_(d); } } });
  } catch (e) {}
}
/* you against one other player, game by game */
function h2hOf(who) {
  var uid = member_(), c = cget_('d:h2h'), h = null; if (c != null) { try { h = JSON.parse(c); } catch (e) {} } if (!h) { h = rj_('h2h', {}); cput_('d:h2h', JSON.stringify(h), 120); }
  var x = h[pair_(uid, String(who || ''))] || {}, out = {}; for (var g in x) out[g] = [x[g][uid] | 0, x[g][who] | 0, x[g].d | 0]; return out;
}

/* ================= Compete: tourneys and awards =================
   Anyone in the top 25 of a game's board (all time) can host a tourney for it. Their place decides the best award they can give;
   they can always pick a smaller one. Coins come from C0VE, not from the host. */
var TIERS = [ /* Bronze, Silver, Gold, Legendary: the place needed, the fewest players, coins per player, the most coins */
  { rk: 25, min: 2, per: 25, cap: 300 }, { rk: 10, min: 4, per: 50, cap: 1000 }, { rk: 3, min: 6, per: 100, cap: 2500 }, { rk: 1, min: 8, per: 200, cap: 5000 }];
var COMP_SCORE = ['CV-001', 'CV-005', 'CV-006', 'CV-007', 'CV-008', 'CV-010', 'CV-012', 'CV-013', 'CV-014', 'CV-015', 'CV-018', 'CV-009'];
var COMP_NOSHOW = 180000, COMP_LONG = 30 * 60000;
function comps_() { var c = cget_('d:comps'), v = null; if (c != null) { try { v = JSON.parse(c); } catch (e) {} } if (!v) { v = rj_('comps', {}); if (!v || typeof v !== 'object' || Array.isArray(v)) v = {}; cput_('d:comps', JSON.stringify(v), 600); } return v; }
function compEdit_(fn) {
  return locked_(function () {
    var v = comps_(), now = Date.now(); for (var k in v) if ((v[k].st === 'done' || v[k].st === 'off') && now - (v[k].dt || v[k].end) > 21 * 864e5) delete v[k];
    var out = fn(v); wj_('comps', v); cput_('d:comps', JSON.stringify(v), 600); return out;
  });
}
/* your place on a game's all-time board (PolyTrack: the racing points standings); 0 = not on it */
function rankIn_(g, uid) {
  if (g === 'CV-009') {
    var d = raceData_(), pts = {}, bans = bans_();
    Object.keys(d.tracks).forEach(function (t) { var r = d.tracks[t], best = Infinity; for (var u in r) if (+r[u].ms > 0 && +r[u].ms < best) best = +r[u].ms; for (var q in r) if (+r[q].ms > 0) pts[q] = (pts[q] || 0) + Math.round(best / r[q].ms * 1000); });
    if (!pts[uid] || bans.indexOf(uid) >= 0) return 0; var n = 1; for (var z in pts) if (pts[z] > pts[uid]) n++; return n;
  }
  var b = bread_(g, 'all'), me = b[uid]; if (!me || !(me.v > 0)) return 0; var k = 1; for (var p in b) if ((b[p].v | 0) > (me.v | 0)) k++; return k;
}
function tierFor_(rk) { for (var i = TIERS.length - 1; i >= 0; i--) if (rk > 0 && rk <= TIERS[i].rk) return i; return -1; }
/* the games you can host for right now: { 'CV-001': { rk, tier } } */
function compHost() { var uid = member_(), out = {}, adm = isAdmin_(uid); BOARD_GAMES.concat(['CV-009']).forEach(function (g) { var rk = 0; try { rk = rankIn_(g, uid); } catch (e) {} var t = tierFor_(rk); if (adm && t < 3) { t = 3; } if (t >= 0) out[g] = { rk: rk, tier: t }; }); return out; }
function compMake(o) {
  var uid = member_(), now = Date.now(); o = o || {};
  if (mutes_().indexOf(uid) >= 0 || bans_().indexOf(uid) >= 0) throw new Error('cove-muted');
  var g = String(o.g || ''), adm = isAdmin_(uid), rk = BOARD_GAMES.indexOf(g) >= 0 || g === 'CV-009' ? rankIn_(g, uid) : 0, best = adm ? 3 : tierFor_(rk);
  if (best < 0) throw new Error('cove-norank');
  var tier = Math.max(0, Math.min(best, o.tier | 0)), fmt = o.fmt === 'bracket' ? 'bracket' : 'score';
  if (fmt === 'bracket' && !DUEL_LIVE[g]) throw new Error('cove-code');
  if (fmt === 'score' && COMP_SCORE.indexOf(g) < 0) throw new Error('cove-code');
  var name = clean_(o.name, 28), an = clean_(o.aw && o.aw.n, 20); if (name.length < 3 || an.length < 2) throw new Error('cove-name');
  var start = Math.max(now + 60000, Math.min(now + 7 * 864e5, +o.start || 0)), len = Math.max(15, Math.min(4320, o.len | 0 || 60)), track = g === 'CV-009' ? raceTrack_(o.track) : '';
  var x = bread_('xp', 'all')[uid] || {};
  return compEdit_(function (v) {
    var live = 0, week = 0; for (var k in v) if (v[k].by === uid && v[k].st !== 'off') { if (v[k].st !== 'done') live++; if (now - v[k].at < 7 * 864e5) week++; }
    if (!adm && live >= 1) throw new Error('cove-onelive'); if (!adm && week >= 3) throw new Error('cove-week3');
    var id = Utilities.getUuid().slice(0, 10), cfg = {};
    v[id] = { id: id, g: g, by: uid, tag: x.tag || uname_(uid), av: x.av | 0, rk: rk, name: name, fmt: fmt, tier: tier, pay: o.pay === false ? 0 : 1, aw: { n: an, ic: Math.max(0, Math.min(35, o.aw.ic | 0)), c: Math.max(0, Math.min(11, o.aw.c | 0)), c2: Math.max(0, Math.min(11, o.aw.c2 | 0)), p: Math.max(0, Math.min(6, o.aw.p | 0)) },
      at: now, start: start, end: fmt === 'score' ? start + len * 60000 : 0, bo: o.bo === 3 ? 3 : 1, max: [4, 8, 16, 32].indexOf(o.max | 0) >= 0 ? o.max | 0 : 16, track: track, pg: g === 'CV-015' && fmt === 'bracket' && Object.prototype.hasOwnProperty.call(PG_MAX, o.pg) ? o.pg : '', st: 'up', p: {}, br: null, win: [] };
    feedAdd_({ k: 'comp', uid: uid, tag: v[id].tag, g: g, v: 0, n: name, id: id });
    return id;
  });
}
function compJoin(id, on) {
  var uid = member_(); if (bans_().indexOf(uid) >= 0) throw new Error('cove-banned');
  var x = bread_('xp', 'all')[uid] || {};
  return compEdit_(function (v) {
    var c = v[id]; if (!c || c.st === 'done' || c.st === 'off') throw new Error('cove-gone');
    if (on === false) { if (c.fmt === 'bracket' && c.st !== 'up') throw new Error('cove-started'); if (c.p[uid] && !c.p[uid].n) delete c.p[uid]; return true; }
    if (c.fmt === 'bracket' && c.st !== 'up') throw new Error('cove-started');
    if (c.p[uid]) return true;
    if (Object.keys(c.p).length >= (c.fmt === 'bracket' ? c.max : 200)) throw new Error('cove-full');
    c.p[uid] = { tag: x.tag || uname_(uid), av: x.av | 0, v: 0, n: 0, t: Date.now() };
    return true;
  });
}
function compCancel(id) {
  var uid = member_(), adm = isAdmin_(uid);
  return compEdit_(function (v) { var c = v[id]; if (!c) throw new Error('cove-gone'); if (!adm && (c.by !== uid || c.st !== 'up')) throw new Error('cove-notadmin'); if (c.st === 'done') return false; c.st = 'off'; c.dt = Date.now(); return true; });
}
/* a finished run counts in every live score tourney for that game you joined: best run, or wins added up (wins games), or fastest time */
function compRun_(uid, g, val, track) {
  try {
    var now = Date.now(), v = comps_(), hit = false, ok = function (c) { return c.fmt === 'score' && c.g === g && (c.p[uid] || c.house) && now >= c.start && now <= c.end + 20000 && c.st !== 'done' && c.st !== 'off' && (g !== 'CV-009' || c.track === track); };
    for (var k in v) if (ok(v[k])) hit = true; if (!hit) return;
    compEdit_(function (v) { for (var k in v) { var c = v[k]; if (!ok(c)) continue; if (!c.p[uid]) { if (Object.keys(c.p).length >= 300) continue; var x = bread_('xp', 'all')[uid] || {}; c.p[uid] = { tag: x.tag || uname_(uid), av: x.av | 0, v: 0, n: 0, t: now }; } var p = c.p[uid]; p.n++; var old = p.v; p.v = WINS[g] ? p.v + 1 : g === 'CV-009' ? (p.v ? Math.min(p.v, val) : val) : Math.max(p.v, val); if (p.v !== old) p.t = now; } });
  } catch (e) {}
}
/* time moves tourneys along: whoever asks next makes it happen */
/* C0VE's own cups, so there's always one on. The Corner Cup is one game a day, midnight to 9 pm New York time; the Block Party runs
   from Friday 3 pm to Sunday 9 pm. Nobody signs up: play the game and you're in. Returns the ones that should exist and don't */
var CUP_GAMES = ['CV-001', 'CV-013', 'CV-006', 'CV-015', 'CV-005', 'CV-009', 'CV-010', 'CV-018'], PARTY_GAMES = ['CV-013', 'CV-015', 'CV-009', 'CV-001', 'CV-006', 'CV-018'];
function cups_(v) {
  var now = Date.now(), at = Utilities.formatDate(new Date(now), 'America/New_York', 'yyyyMMdd|H|m|u').split('|'), h = +at[1] + at[2] / 60, dow = +at[3], mid = now - h * 36e5, out = [];
  var mk = function (id, house, g, name, start, end, tier, aw) {
    if (v[id]) return; var track = '';
    if (g === 'CV-009') { var ts = []; try { var d = raceData_().tracks; ts = Object.keys(d).filter(function (k) { return Object.keys(d[k]).length > 1; }).sort(); } catch (e) {} if (ts.length) track = ts[Math.floor(mid / 864e5) % ts.length]; else g = 'CV-013'; }
    out.push({ id: id, house: house, g: g, by: '', tag: 'C0VE', av: 0, rk: 0, name: name, fmt: 'score', tier: tier, pay: 1, aw: aw, at: now, start: start, end: end, bo: 1, max: 300, track: track, st: 'up', p: {}, br: null, win: [] });
  };
  var day = Math.floor((now - 5 * 36e5) / 864e5), cup = function (n, start) { var g = CUP_GAMES[n % CUP_GAMES.length]; mk('d' + n, 'd', g, 'Corner Cup', start, start + 21 * 36e5, 0, { n: 'Corner Cup', ic: 14, c: 1, c2: 11, p: 2 }); };
  /* the day changes at midnight there; after 9 pm the next one goes up on the wall */
  var n = Math.floor(Date.UTC(+at[0].slice(0, 4), +at[0].slice(4, 6) - 1, +at[0].slice(6)) / 864e5); if (h < 20.9) cup(n, mid); else cup(n + 1, mid + 864e5);
  if ((dow === 5 && h >= 12) || dow === 6 || (dow === 7 && h < 20)) { var fri = mid - (dow - 5) * 864e5 + 15 * 36e5, w = Math.floor((n - dow) / 7); mk('w' + w, 'w', PARTY_GAMES[w % PARTY_GAMES.length], 'Block Party', fri, fri + 54 * 36e5, 2, { n: 'Block Party', ic: 15, c: 7, c2: 2, p: 3 }); }
  return out;
}
/* who has the most to show for it, and the last winners for the wall */
function compHall() { member_(); return hall_(); }
function hall_() {
  var c = cget_('d:hall'); if (c != null) { try { return JSON.parse(c); } catch (e) {} }
  var a = awards_(), xb = bread_('xp', 'all'), W = [1, 3, 6, 10], top = [], bans = bans_(), v = comps_(), wall = [];
  for (var u in a) { if (!a[u].length || bans.indexOf(u) >= 0) continue; var n = [0, 0, 0, 0], p = 0; a[u].forEach(function (x) { n[x.t] += x.x || 1; p += W[x.t] * (x.x || 1); }); var x = xb[u] || {}; top.push({ uid: u, tag: x.tag || uname_(u) || '?', av: x.av | 0, x: x.x || '', p: p, n: n, aw: awTop_(u) }); }
  for (var k in v) { var t = v[k]; if (t.st !== 'done' || !t.aww || bans.indexOf(t.aww) >= 0) continue; wall.push({ id: t.id, n: t.name, g: t.g, t: t.got, uid: t.aww, tag: (xb[t.aww] || {}).tag || (t.p[t.aww] || {}).tag || '?', av: (xb[t.aww] || {}).av | 0, at: t.dt }); }
  var out = { top: top.sort(function (p, q) { return q.p - p.p; }).slice(0, 30), wall: wall.sort(function (p, q) { return q.at - p.at; }).slice(0, 14) };
  /* who calls it right the most, from 3 calls up */
  var cf = rj_('calls', {}) || {}; out.eye = Object.keys(cf).filter(function (u) { return cf[u][1] >= 3 && cf[u][0] > 0 && bans.indexOf(u) < 0; }).sort(function (p, q) { return cf[q][0] / cf[q][1] - cf[p][0] / cf[p][1] || cf[q][1] - cf[p][1]; }).slice(0, 3).map(function (u) { return { uid: u, tag: (xb[u] || {}).tag || uname_(u) || '?', av: (xb[u] || {}).av | 0, r: cf[u][0], n: cf[u][1] }; });
  cput_('d:hall', JSON.stringify(out), 120); return out;
}
function compDue_(c, now) {
  if (c.st === 'done' || c.st === 'off') return false;
  if (c.st === 'up') return now >= c.start;
  if (c.fmt === 'score') return now >= c.end + 20000;
  return now - (c.tk || 0) > 8000;
}
function compTick_() {
  var v = comps_(), now = Date.now(), due = false, cup = cups_(v); for (var k in v) if (compDue_(v[k], now)) due = true; if (!due && !cup.length) return v;
  try {
    return locked_(function () {
      var v = comps_(), ch = false; cups_(v).forEach(function (c) { v[c.id] = c; ch = true; });
      for (var k in v) { var c = v[k]; if (!compDue_(c, now)) continue; var was = JSON.stringify(c);
        if (c.fmt === 'score') { if (c.st === 'up') c.st = 'live'; if (now >= c.end + 20000) compEnd_(c); }
        else if (c.st === 'up') compDraw_(c, now); else compMatches_(c, now);
        c.tk = now; if (JSON.stringify(Object.assign({}, c, { tk: 0 })) !== JSON.stringify(Object.assign(JSON.parse(was), { tk: 0 }))) ch = true; }
      if (ch) wj_('comps', v); cput_('d:comps', JSON.stringify(v), 600); return v;
    });
  } catch (e) { return v; }
}
/* the bracket: everyone who signed up and is on C0VE when it starts, seeded by their place on the game's board */
function compDraw_(c, now) {
  var on = online_(Object.keys(c.p)), b = c.g === 'CV-009' ? {} : bread_(c.g, 'all'), who = Object.keys(c.p).filter(function (u) { return on[u]; });
  Object.keys(c.p).forEach(function (u) { if (!on[u]) c.p[u].out = 1; });
  if (who.length < 2) { c.st = 'off'; c.dt = now; c.why = 'few'; return; }
  who.sort(function (x, y) { return (b[y] ? b[y].v | 0 : 0) - (b[x] ? b[x].v | 0 : 0); });
  var size = 2; while (size < who.length) size *= 2;
  var seeds = [1, 2]; while (seeds.length < size) { var n = seeds.length * 2 + 1, s2 = []; seeds.forEach(function (s) { s2.push(s, n - s); }); seeds = s2; }
  var r1 = []; for (var i = 0; i < size; i += 2) { var A = who[seeds[i] - 1] || '', B = who[seeds[i + 1] - 1] || ''; r1.push({ a: A, b: B, s: [0, 0], w: !B ? A : !A ? B : '', r: {}, bye: !A || !B ? 1 : 0 }); }
  c.br = [r1]; for (var z = size / 4; z >= 1; z /= 2) { var row = []; for (var q = 0; q < z; q++) row.push({ a: '', b: '', s: [0, 0], w: '', r: {} }); c.br.push(row); }
  who.forEach(function (u, i) { c.p[u].sd = i + 1; }); c.st = 'live'; compMatches_(c, now);
}
function compMatches_(c, now) {
  for (var i = 0; i < c.br.length; i++) for (var j = 0; j < c.br[i].length; j++) {
    var m = c.br[i][j];
    if (i) { var x = c.br[i - 1][j * 2], y = c.br[i - 1][j * 2 + 1]; if ((x.w || x.dead) && (y.w || y.dead)) { m.a = x.w || ''; m.b = y.w || ''; if (!m.a && !m.b) m.dead = 1; else if (!m.a || !m.b) { m.w = m.a || m.b; m.bye = 1; } } }
    if (m.w || m.dead || !m.a || !m.b) continue;
    if (!m.code) { m.code = proomFor_(DUEL_LIVE[c.g], [m.a, m.b], { gm: c.pg }, 'Tourney match'); m.t = now; m.r = {}; continue; }
    var rm = pget_('pm:' + m.code), here = rm && rm.here || {};
    if (m.r[m.a] && m.r[m.b]) compSettle_(m, now);
    else if ((m.r[m.a] || m.r[m.b]) && now - (m.rt || now) > 60000) compSettle_(m, now);
    else if (!m.r[m.a] && !m.r[m.b] && now - m.t > COMP_NOSHOW && !(here[m.a] && here[m.b])) { if (here[m.a]) m.w = m.a; else if (here[m.b]) m.w = m.b; else m.dead = 1; m.ff = 1; }
    else if (now - m.t > COMP_LONG) { m.w = (c.p[m.a].sd || 99) < (c.p[m.b].sd || 99) ? m.a : m.b; m.ff = 1; }
    if (!m.w && !m.dead && !m.code && !m.nx) { m.code = proomFor_(DUEL_LIVE[c.g], (m.g | 0) % 2 ? [m.b, m.a] : [m.a, m.b], { gm: c.pg }, 'Tourney match'); m.t = now; }
    if (m.s[0] * 2 > c.bo) m.w = m.a; else if (m.s[1] * 2 > c.bo) m.w = m.b;
    if (m.w && !m.dt) m.dt = now;
  }
  /* rounds after this one may have opened up */
  var f = c.br[c.br.length - 1][0]; if (f.w || f.dead) { compEnd_(c); return; }
  if (!c.again) { c.again = 1; compMatches_(c, now); delete c.again; }
}
/* both sides agree: count it. A draw or two people claiming the win: play it again (twice), then the higher seed goes through */
function compSettle_(m, now) {
  var a = m.r[m.a], b = m.r[m.b], w = a === 'w' && b !== 'w' ? 0 : b === 'w' && a !== 'w' ? 1 : a === 'l' && b !== 'l' ? 1 : b === 'l' && a !== 'l' ? 0 : -1;
  if (w >= 0) m.s[w]++; else { m.rp = (m.rp | 0) + 1; if (m.rp >= 3) m.s[0]++; }
  m.g = (m.g | 0) + 1; m.code = ''; m.r = {}; m.rt = 0; m.t = now;
}
function compResult(id, code, res) {
  var uid = member_(), now = Date.now(); if (['w', 'l', 'd'].indexOf(res) < 0) throw new Error('cove-msg');
  return compEdit_(function (v) {
    var c = v[id]; if (!c || c.st !== 'live' || !c.br) return false;
    for (var i = 0; i < c.br.length; i++) for (var j = 0; j < c.br[i].length; j++) { var m = c.br[i][j]; if (m.code !== code || m.w || (m.a !== uid && m.b !== uid)) continue;
      m.r[uid] = res; m.rt = m.rt || now; var o = m.a === uid ? m.b : m.a; if (res === 'l' && !m.r[o]) m.r[o] = 'w'; compMatches_(c, now); return true; }
    return false;
  });
}
/* results: places, the award (a smaller one when too few people played), and coins for the top 3 */
function compEnd_(c) {
  c.st = 'done'; c.dt = Date.now(); var ps = [];
  if (c.fmt === 'score') ps = Object.keys(c.p).filter(function (u) { return c.p[u].n > 0 && c.p[u].v > 0; }).sort(function (a, b) { var x = c.p[a], y = c.p[b]; return (c.g === 'CV-009' ? x.v - y.v : y.v - x.v) || x.t - y.t; });
  else { var seen = {}, add = function (u) { if (u && !seen[u]) { seen[u] = 1; ps.push(u); } }; add(c.br[c.br.length - 1][0].w);
    /* round by round from the last one back: whoever went out there, and both players of a match nobody showed up for */
    for (var i = c.br.length - 1; i >= 0; i--) c.br[i].reduce(function (l, m) { return l.concat(m.dead ? [m.a, m.b] : !m.bye && m.w ? [m.w === m.a ? m.b : m.a] : []); }, []).filter(Boolean).sort(function (a, b) { return (c.p[a] && c.p[a].sd || 99) - (c.p[b] && c.p[b].sd || 99); }).forEach(add); }
  c.win = ps.slice(0, 200); compCalls_(c); var n = ps.length, tier = c.tier; while (tier >= 0 && n < TIERS[tier].min) tier--;
  c.got = tier; if (tier < 0) return;
  /* the host can play, but the award and the coins go to the best players who aren't the host */
  var ok = ps.filter(function (u) { return u !== c.by; }); if (!ok.length) return;
  c.aww = ok[0];
  var aw = rj_('awards', {}), l = arr_(aw, ok[0]), pins = l.filter(function (x) { return x.pin; }).length;
  /* C0VE's own cups come round again: winning the same one again adds to the one you have */
  var same = c.house ? l.filter(function (x) { return x.hs === c.house && x.t === tier; })[0] : null;
  if (same) { same.x = (same.x || 1) + 1; same.at = Date.now(); same.g = c.g; }
  else l.push({ id: c.id, n: c.aw.n, ic: c.aw.ic, c: c.aw.c, c2: c.aw.c2 | 0, p: c.aw.p | 0, t: tier, g: c.g, cn: c.name, by: c.tag, of: n, at: Date.now(), pin: pins < 3 ? 1 : 0, hs: c.house || undefined, x: 1 }); aw[ok[0]] = l.slice(-60); wj_('awards', aw); cdel_('d:awards');
  c.coins = {}; if (c.pay) {
    var pot = Math.min(TIERS[tier].cap, TIERS[tier].per * n), xb = bread_('xp', 'all'), wk = rj_('comppay-' + wkNo_(), {}), split = ok.length >= 3 ? [.5, .3, .2] : ok.length === 2 ? [.7, .3] : [1];
    split.forEach(function (s, i) { var u = ok[i]; if (!u || lvOf_(xb[u] ? xb[u].v | 0 : 0) < 5 || (wk[u] | 0) >= 3) return; var amt = Math.round(pot * s / 5) * 5; wk[u] = (wk[u] | 0) + 1; c.coins[u] = amt;
      var box = rj_('m-' + u, []); if (!Array.isArray(box)) box = []; box.push({ id: Utilities.getUuid().slice(0, 12), t: Date.now(), from: '', tag: 'C0VE', k: 'coins', d: { n: amt, why: '#' + (i + 1) + ' in ' + c.name } }); wj_('m-' + u, box.slice(-50)); });
    wj_('comppay-' + wkNo_(), wk);
  }
  feedAdd_({ k: 'comp', uid: ok[0], tag: c.p[ok[0]].tag, g: c.g, v: 1, n: c.name, id: c.id, aw: c.aw.n });
}
/* calling it: anyone can say who's going to win until the tourney starts (a bracket: until its first match is over). Nothing is at stake
   but the count of how often you were right (Drive file 'calls': { player: [right, all] }) */
function compCallOpen_(c) { return !c.house && (c.st === 'up' || (c.fmt === 'bracket' && c.st === 'live' && !!c.br && !c.br[0].some(function (m) { return (m.w && !m.bye) || m.dead; }))); }
function compCall(id, who) {
  var uid = member_(); if (bans_().indexOf(uid) >= 0) throw new Error('cove-banned');
  return compEdit_(function (v) { var c = v[id]; if (!c) throw new Error('cove-gone'); if (!compCallOpen_(c)) throw new Error('cove-started'); c.vt = c.vt || {}; if (c.vt[uid] === who || !who) delete c.vt[uid]; else { if (!c.p[who]) throw new Error('cove-gone'); if (Object.keys(c.vt).length >= 400) throw new Error('cove-full'); c.vt[uid] = who; } return compOut_(c, uid, true); });
}
function compCalls_(c) {
  if (!c.vt || !c.win.length || Object.keys(c.p).length < 2) return; var f = rj_('calls', {}); if (!f || typeof f !== 'object' || Array.isArray(f)) f = {};
  for (var u in c.vt) { var x = f[u] || (f[u] = [0, 0]); x[1]++; if (c.vt[u] === c.win[0]) x[0]++; }
  wj_('calls', f); cdel_('d:hall');
}
/* C0VE's daily cup, four days back and two ahead: [day number, game, id, winner's id, name, icon, players] */
function cupWeek_(v) {
  var at = Utilities.formatDate(new Date(), 'America/New_York', 'yyyyMMdd'), n = Math.floor(Date.UTC(+at.slice(0, 4), +at.slice(4, 6) - 1, +at.slice(6)) / 864e5), out = [], xb = bread_('xp', 'all');
  for (var d = n - 4; d <= n + 2; d++) { var c = v['d' + d], w = c && c.aww || c && c.st === 'done' && c.win && c.win[0] || ''; out.push([d, c ? c.g : CUP_GAMES[d % CUP_GAMES.length], c ? c.id : '', w, w ? (xb[w] || {}).tag || (c.p[w] || {}).tag || '?' : '', w ? (xb[w] || {}).av | 0 : 0, c ? Object.keys(c.p).length : 0]); }
  return { today: n, days: out };
}
/* the front of the Compete tab in one trip */
function compHome() {
  var uid = member_(), list = compList(), h = hall_(), v = comps_(), a = awards_()[uid] || [], n = [0, 0, 0, 0], c = (rj_('calls', {}) || {})[uid] || [0, 0]; a.forEach(function (x) { n[x.t] += x.x || 1; });
  var rk = 0; h.top.some(function (x, i) { if (x.uid === uid) { rk = i + 1; return true; } });
  return { list: list, wk: cupWeek_(v), top: h.top.slice(0, 5), eye: h.eye, wall: h.wall.slice(0, 5), me: { n: n, rk: rk, call: c } };
}
function compOut_(c, uid, full) {
  var ps = Object.keys(c.p), o = { id: c.id, g: c.g, by: c.by, tag: c.tag, av: c.av, rk: c.rk, name: c.name, fmt: c.fmt, tier: c.tier, pay: c.pay, aw: c.aw, at: c.at, start: c.start, end: c.end, dt: c.dt || 0, bo: c.bo, max: c.max, pg: c.pg || '', track: c.track, st: c.st, house: c.house || '', n: ps.length, me: c.p[uid] ? 1 : 0, why: c.why || '', got: c.got, aww: c.aww || '', awt: c.aww && c.p[c.aww] ? c.p[c.aww].tag : '' };
  /* the top three and where you are, for the big posters */
  if (c.fmt === 'score' && c.st !== 'up') { var rk = ps.filter(function (u) { return c.p[u].n > 0; }).sort(function (a, b) { var x = c.p[a], y = c.p[b]; return (c.g === 'CV-009' ? x.v - y.v : y.v - x.v) || x.t - y.t; }); o.top = rk.slice(0, 3).map(function (u) { return [u, c.p[u].tag, c.p[u].av, c.p[u].v]; }); o.mr = rk.indexOf(uid) + 1; o.mv = c.p[uid] ? c.p[uid].v : 0; if (o.mr > 1) { var ab = c.p[rk[o.mr - 2]]; o.up = [ab.tag, ab.v]; } }
  /* a few faces for the lists, how many matches are on, and the calls */
  o.pv = ps.slice(0, 6).map(function (u) { return [u, c.p[u].tag, c.p[u].av]; }); if (c.br && c.st === 'live') o.on = c.br.reduce(function (k, r) { return k + r.filter(function (m) { return m.code && !m.w; }).length; }, 0);
  o.nc = c.vt ? Object.keys(c.vt).length : 0; o.co = compCallOpen_(c) ? 1 : 0;
  if (!full) return o;
  o.vt = {}; for (var vu in c.vt || {}) o.vt[c.vt[vu]] = (o.vt[c.vt[vu]] | 0) + 1; o.call = c.vt && c.vt[uid] || '';
  o.p = {}; ps.forEach(function (u) { var p = c.p[u]; o.p[u] = [p.tag, p.av, p.v, p.n, p.out ? 1 : 0, p.t]; });
  o.br = c.br ? c.br.map(function (r) { return r.map(function (m) { var on = c.st === 'live' && m.code && !m.w && !m.dead; return { a: m.a, b: m.b, s: m.s, w: m.w, bye: m.bye, ff: m.ff, dead: m.dead, dt: m.dt || 0, on: on ? 1 : 0, wc: on ? m.code : '', code: on && (m.a === uid || m.b === uid) ? m.code : '' }; }); }) : null;
  o.win = c.win; o.coins = c.coins || {}; return o;
}
function compList() { var uid = member_(), v = compTick_(), out = []; for (var k in v) out.push(compOut_(v[k], uid)); return out.filter(function (c) { return (c.st !== 'off' || c.by === uid) && !(c.house && c.st === 'done' && !c.n); }).sort(function (a, b) { return b.start - a.start; }).slice(0, 80); }
function compGet(id) { var uid = member_(), v = compTick_(); if (!v[id]) throw new Error('cove-gone'); return compOut_(v[id], uid, true); }
/* what you need to know wherever you are on C0VE: a match that's ready, or a tourney you're in that starts soon or is live */
function compMine_(uid) {
  var v = compTick_(), now = Date.now(), out = [];
  for (var k in v) { var c = v[k]; if (!c.p[uid] || c.st === 'off' || (c.st === 'done' && now - c.dt > 3600000)) continue;
    var o = { id: c.id, g: c.g, name: c.name, fmt: c.fmt, st: c.st, start: c.start, end: c.end, track: c.track, house: c.house || '', bo: c.bo || 1 };
    if (c.st === 'done') { o.pl = c.win.indexOf(uid) + 1; o.aw = c.aww === uid ? 1 : 0; o.coins = c.coins && c.coins[uid] || 0; }
    if (c.br && c.st === 'live') { o.alive = 0; for (var i = 0; i < c.br.length; i++) c.br[i].forEach(function (m) { if (m.w || m.dead || (m.a !== uid && m.b !== uid)) return; o.alive = 1; if (m.code) { var q = m.a === uid ? m.b : m.a; o.code = m.code; o.opp = c.p[q] ? c.p[q].tag : '?'; o.ou = q; o.oav = c.p[q] ? c.p[q].av | 0 : 0; o.rd = c.br.length - i; o.left = Math.max(0, COMP_NOSHOW - (now - m.t)); o.sent = m.r[uid] ? 1 : 0; o.s = m.a === uid ? m.s : [m.s[1], m.s[0]]; } });
      if (!o.alive) { c.br.some(function (r) { return r.some(function (m) { if (!m.w && !m.dead && !m.code && false) return true; }); }); var next = c.br.some(function (r, i) { return r.some(function (m, j) { return m.w === uid && i < c.br.length - 1 && !c.br[i + 1][j >> 1].w && !c.br[i + 1][j >> 1].dead; }); }); o.alive = next ? 1 : 0; } }
    out.push(o); }
  return out.slice(0, 6);
}
function awards_() { var c = cget_('d:awards'), v = null; if (c != null) { try { v = JSON.parse(c); } catch (e) {} } if (!v) { v = rj_('awards', {}); cput_('d:awards', JSON.stringify(v), 300); } return v; }
function awardsOf(who) { return (awards_()[String(who || member_())] || []).slice().reverse(); }
/* the first pinned award, small, for rows and lists: "icon.colour.tier.colour2.pattern" */
function awTop_(uid) { var a = REQ.aw || (REQ.aw = awards_()), l = (a[uid] || []).filter(function (x) { return x.pin; })[0]; return l ? l.ic + '.' + l.c + '.' + l.t + '.' + (l.c2 | 0) + '.' + (l.p | 0) : ''; }
/* o: { pin: [ids] } picks up to 3 for your card; admins can take one away with { uid, drop: id } */
function awardSet(o) {
  var uid = member_(); o = o || {}; var who = o.drop && o.uid && isAdmin_(uid) ? String(o.uid) : uid;
  return locked_(function () { var a = rj_('awards', {}), l = arr_(a, who); if (o.drop && isAdmin_(uid)) l = l.filter(function (x) { return x.id !== o.drop; }); if (Array.isArray(o.pin)) { var p = o.pin.slice(0, 3); l.forEach(function (x) { x.pin = p.indexOf(x.id) >= 0 ? 1 : 0; }); } a[who] = l; wj_('awards', a); cdel_('d:awards'); return l.slice().reverse(); });
}

/* ================= C0VE City: everyone walking around the square =================
   Up to 20 people a lobby. Each player's page posts where it has walked since last time (a few points with times) and gets everyone
   else's, so other cubes replay the same steps about two seconds later. It all lives in the cache: cyl:<lobby> is who's in it (changed
   only when someone comes in), cyp:<id> one player's last post, cys:<id> their name and look. Chalk tags on the ground are kept in the
   Drive file 'citytags': one per player, and a new one covers whatever is under it. */
var CITY_MAX = 20, CITY_LOBS = 10, CITY_GONE = 30000;
function cityLob_(n) { var v = pget_('cyl:' + n); return v && typeof v === 'object' ? v : {}; }
function cityHere_(l) { var ks = Object.keys(l); if (!ks.length) return []; var got = pc_().getAll(ks.map(function (u) { return 'cyp:' + u; })), now = Date.now(); return ks.filter(function (u) { try { var p = JSON.parse(got['cyp:' + u] || 'null'); return p && now - p.t < CITY_GONE; } catch (e) { return false; } }); }
/* o: { l lobby (0 = pick one), j 1 when coming in, k 1 when the look changed, s the page's clock, p [[time, x, z, run]], e [emote, number, who], w game being played, say, tv }  */
function cityNet(o) {
  var uid = member_(), c = pc_(), now = Date.now(), out = {}; o = o && typeof o === 'object' ? o : {}; if (bans_().indexOf(uid) >= 0) throw new Error('cove-banned');
  if (o.bye) { c.remove('cyp:' + uid); return { bye: 1 }; }
  var lob = Math.max(0, Math.min(CITY_LOBS, o.l | 0));
  if (o.j || !lob) {
    locked_(function () {
      var best = 0, bn = -1, here = {};
      for (var n = 1; n <= CITY_LOBS; n++) { if (lob && n !== lob) continue; var l = cityHere_(cityLob_(n)).filter(function (u) { return u !== uid; }); here[n] = l; if (l.length < CITY_MAX && l.length > bn) { best = n; bn = l.length; } if (!lob && !l.length) break; }
      if (!best) throw new Error('cove-full'); lob = best; var v = {}; here[best].concat([uid]).forEach(function (u) { v[u] = 1; }); pput_('cyl:' + lob, v);
    }); o.k = 1;
  }
  var got = c.getAll(['cyl:' + lob, 'cys:' + uid, 'cyp:' + uid]), was = null, st = null; try { was = JSON.parse(got['cyp:' + uid] || 'null'); st = JSON.parse(got['cys:' + uid] || 'null'); } catch (e) {}
  if (!st || o.k) { var x = bread_('xp', 'all')[uid] || {}; st = { u: uid, g: x.tag || uname_(uid), av: x.av | 0, x: x.x || '', lv: lvOf_(x.v | 0) }; if (isAdmin_(uid)) st.adm = 1; var aw = awTop_(uid); if (aw) st.aw = aw; c.put('cys:' + uid, JSON.stringify(st), 21600); }
  var f = function (v, a, b) { v = Math.round(+v * 100) / 100; return v >= a && v <= b ? v : a; }, me = { t: now, i: st, s: Math.max(0, Math.round(+o.s || 0)), p: (Array.isArray(o.p) ? o.p : []).slice(-40).map(function (q) { return Array.isArray(q) ? [Math.round(+q[0] || 0), f(q[1], 0, 400), f(q[2], 0, 400), q[3] ? 1 : 0] : null; }).filter(Boolean), c: was && was.c || [] };
  if (Array.isArray(o.e)) me.e = [String(o.e[0]).replace(/[^a-z]/g, '').slice(0, 8), o.e[1] | 0, /^[A-Za-z0-9_-]{20}$/.test(String(o.e[2] || '')) ? o.e[2] : ''];
  if (/^CV-\d{3}$/.test(String(o.w || ''))) me.w = o.w;
  if (o.say) {
    try {
      chatMay_(uid); if (now - (+c.get('cr:' + uid) || 0) < 1200) throw new Error('cove-toofast'); c.put('cr:' + uid, String(now), 60);
      var fl = chatFilter_(String(o.say).slice(0, 120)); if (!fl.ok) throw new Error(fl.strike ? 'cove-word:' + chatStrike_(uid, st.g, o.say) : 'cove-chat-' + fl.why);
      me.c = me.c.concat([[now, fl.s]]).slice(-3); out.said = fl.s;
    } catch (e) { out.err = String(e.message || e); }
  }
  c.put('cyp:' + uid, JSON.stringify(me), 60);
  var l = {}; try { l = JSON.parse(got['cyl:' + lob] || '{}'); } catch (e) {} if (o.j || !got['cyl:' + lob]) l = cityLob_(lob);
  if (!l[uid]) return { l: lob, re: 1, p: [] };   /* the list was lost or someone else's join raced ours: come in again */
  var ks = Object.keys(l).filter(function (u) { return u !== uid; }), g2 = ks.length ? c.getAll(ks.map(function (u) { return 'cyp:' + u; })) : {}; out.l = lob; out.p = [];
  ks.forEach(function (u) { try { var p = JSON.parse(g2['cyp:' + u] || 'null'); if (p && now - p.t < CITY_GONE) { p.a = now - p.t; delete p.t; p.c = p.c.filter(function (m) { return now - m[0] < 20000; }); out.p.push(p); } } catch (e) {} });
  var tg = cityTags_(); if ((o.tv | 0) !== (tg.v | 0)) out.tags = tg;
  if (o.lobs) { out.lobs = []; for (var n = 1; n <= CITY_LOBS; n++) { var h = cityHere_(cityLob_(n)).length; if (h || n === lob) out.lobs.push([n, h]); } }
  return out;
}
function cityTags_() { var c = cget_('d:citytags'), v = null; if (c != null) { try { v = JSON.parse(c); } catch (e) {} } if (!v) { v = rj_('citytags', null); if (!v || !Array.isArray(v.t)) v = { v: 1, t: [] }; cput_('d:citytags', JSON.stringify(v), 1800); } return v; }
/* your name in chalk on the ground, one at a time; it covers any it lands on */
function cityTag(o) {
  var uid = member_(), c = pc_(); o = o || {}; chatMay_(uid); if (c.get('cyt:' + uid)) throw new Error('cove-toofast'); var x = +o.x, z = +o.z; if (!(x >= 0 && x <= 400 && z >= 0 && z <= 400)) throw new Error('cove-msg');
  c.put('cyt:' + uid, '1', 20); var xp = bread_('xp', 'all')[uid] || {};
  return locked_(function () { var v = cityTags_(), now = Date.now(), over = 0; v.t = v.t.filter(function (q) { if (q.u === uid || now - q.t > 3 * 864e5) return false; if (Math.abs(q.x - x) < 1.5 && Math.abs(q.z - z) < 0.8) { over++; return false; } return true; }).slice(-59); v.t.push({ u: uid, g: xp.tag || uname_(uid), av: xp.av | 0, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, a: Math.max(-0.5, Math.min(0.5, +o.a || 0)), k: Math.max(0, Math.min(3, o.k | 0)), t: now }); v.v = (v.v | 0) + 1; wj_('citytags', v); cput_('d:citytags', JSON.stringify(v), 1800); return { tags: v, over: over }; });
}
/* report something said in the city: the script keeps the player's own words, not the reporter's */
function cityReport(who) {
  var uid = member_(); who = String(who || ''); var p = pget_('cyp:' + who), m = p && p.c.slice(-1)[0]; if (!m || who === uid) return false;
  return locked_(function () { repAdd_({ k: 'city', i: m[0], mt: m[0], u: who, tag: p.i.g, s: p.c.map(function (x) { return x[1]; }).join(' / '), by: uname_(uid), n: 1 }); return true; });
}

var API = {
  boot: boot, signUp: signUp, signIn: signIn, loadProfile: loadProfile, saveProfile: saveProfile, logins: logins,
  loadSave: loadSave, saveSave: saveSave, loadNews: loadNews, saveNews: saveNews, isAdmin: isAdmin, adminList: adminList, adminSet: adminSet,
  bTop: bTop, bAbove: bAbove, bTotals: bTotals, bMine: bMine, bAround: bAround, bSpread: bSpread,
  bSubmit: bSubmit, bSyncXP: bSyncXP, bRefresh: bRefresh, bRemove: bRemove, party: party, raceBoard: raceBoard, raceSubmit: raceSubmit, raceHub: raceHub, adminRaceClear: adminRaceClear, ptNet: ptNet, brack: brack,
  social: social, ping: ping, onlineNow: onlineNow, onlineList: onlineList, friendAdd: friendAdd,
  msgSend: msgSend, msgList: msgList, msgAck: msgAck, feed: feed, gameStats: gameStats, gameLike: gameLike, gamePlayed: gamePlayed,
  adminFind: adminFind, adminMute: adminMute, adminUnban: adminUnban, adminFloor: adminFloor, adminDrops: adminDrops, adminDrop: adminDrop,
  pwChange: pwChange, resetAsk: resetAsk, resetUse: resetUse, adminResets: adminResets, adminReset: adminReset, adminResetDrop: adminResetDrop, friendAccept: friendAccept, friendDrop: friendDrop,
  cityNet: cityNet, cityTag: cityTag, cityReport: cityReport, chatReact: chatReact, duelTake: duelTake, compHall: compHall,
  chatSync: chatSync, chatSend: chatSend, chatReport: chatReport, chatReports: chatReports, chatMod: chatMod, socSet: socSet,
  duelSend: duelSend, duelAnswer: duelAnswer, duelResult: duelResult, h2hOf: h2hOf,
  compHost: compHost, compMake: compMake, compJoin: compJoin, compCancel: compCancel, compResult: compResult, compList: compList, compGet: compGet, compHome: compHome, compCall: compCall, downSet: downSet, awardsOf: awardsOf, awardSet: awardSet,
  podList: podList, podCreate: podCreate, podJoin: podJoin, podLeave: podLeave, podSet: podSet
};
function batch(list, tok) {
  if (!Array.isArray(list) || list.length > 40) throw new Error('cove-batch');
  TOKEN = String(tok || ''); var who = TOKEN.split('.')[0];
  if (/^[\w-]{20}$/.test(who)) props_().warm(['salt', 'u:' + who, 'k:' + who, 'admins']);
  return list.map(function (c) {
    try {
      if (!Array.isArray(c) || !Object.prototype.hasOwnProperty.call(API, c[0])) throw new Error('cove-fn');
      var v = API[c[0]].apply(null, Array.isArray(c[1]) ? c[1] : []);
      return { ok: true, v: v === undefined ? null : v };
    } catch (e) { return { ok: false, e: String(e && e.message || e) }; }
  });
}

/* ---------------- run these from the editor ---------------- */
/* Checks that C0VE can reach its files, and asks for permission the first time. */
function setupCheck() {
  Object.keys(FILES).forEach(function (n) {
    var how = 'GitHub', s = null;
    try { s = BUILDERS[n] ? BUILDERS[n]() : fromGitHub_(n); if (BUILDERS[n]) how = 'its own repo'; }
    catch (e) { try { s = BUILDERS[n] && FILES[n] ? fromGitHub_(n) : null; } catch (x) {} if (!s) { s = lastGood_(n); how = 'saved copy in Drive'; } }
    if (s) keep_(n, s);
    Logger.log((s ? 'OK      ' : 'MISSING ') + n + (s ? '  (' + Math.round(s.length / 1024) + ' KB, from ' + how + ')' : '  (could not reach GitHub, and there is no saved copy yet)'));
  });
  savePolyTrack();
  Logger.log((localGame_('polytrack') ? 'BACKUP  polytrack page  (in the "polytrack" file)' : 'NO BACKUP polytrack page  (add the "polytrack" HTML file to keep it working when GitHub is down)'));
  MP_LOCAL.forEach(function (n) { var s = localGame_(n); Logger.log((s ? 'BACKUP  ' : 'NO BACKUP ') + n + (s ? '  (' + Math.round(s.length / 1024) + ' KB in the "multiplayer" file)' : '  (add the "multiplayer" HTML file to keep it working when GitHub is down)')); });
  folder_('dataFolder', DATA_FOLDER, true);
  Logger.log('Player data goes in the "' + DATA_FOLDER + '" folder in your Drive. The first account made on C0VE is the admin.');
}
/* For an admin who forgot their password (nobody can make a code for an admin on the site). Press "Forgot your password?" on C0VE with
   that username first, then run this and read the code in the log. With no admin on the list it makes one for the first admin. */
function adminResetCode() {
  if (!email_() || email_() !== owner_()) return;   /* only from the editor, never from the site */
  var a = admins_(), ask = resets_().map(function (x) { return x.u; }).filter(function (u) { return a.indexOf(u) >= 0; });
  (ask.length ? ask : a.slice(0, 1)).forEach(function (u) { var r = locked_(function () { return rcMake_(u); }); Logger.log('@' + uname_(u) + ':  ' + r.code + '   (works once, for 24 hours)'); });
  if (!a.length) Logger.log('There are no admins yet. The first account made on C0VE is the admin.');
}
/* After a push to GitHub: clears the 10-minute copies so the new files show up right away. */
function clearSiteCache() { Object.keys(FILES).forEach(function (n) { cdel_('a:' + n); }); Logger.log('Done. The next visit loads the newest files from GitHub.'); }
