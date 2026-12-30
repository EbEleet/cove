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
  'worldguessr': 'web/games/worldguessr/index.html',
  'music': 'web/music/cove-theme.ogg',
  'tape': 'web/tape.txt',                                /* the inside jokes on the opening's caution tape */
  'polytrack': PT_DIR + 'page.cove'
};
var GAME_FILES = ['krillion', 'hold-the-lagoon', 'levels', 'puffer-party', 'bombparty', 'polytrack', 'aura', 'chess', 'arena', 'worldguessr'];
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
  if (GAME_FILES.indexOf(name) < 0) throw new Error('cove-nogame');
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
function props_() { return PropertiesService.getScriptProperties(); }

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
  var f = dfile_(name);
  if (!f) return def;
  try { var s = f.getBlob().getDataAsString('UTF-8'); return s ? JSON.parse(s) : def; } catch (e) { return def; }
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
  LOCKED_ = true;
  try { return fn(); } finally { LOCKED_ = false; l.releaseLock(); }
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
/* a signed-in player's key is their ID plus a signature only this script can make */
function tok_(uid) { return uid + '.' + hash_(salt_() + '|tok|' + uid).slice(0, 32); }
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
    try { CacheService.getScriptCache().remove('allu'); } catch (e) {}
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
function adminRows_(me) { var pa = props_().getProperties(); return admins_().map(function (u) { return { uid: u, uname: pa['u:' + u] || '?', me: u === me }; }); }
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
  var pa = REQ.pa || (REQ.pa = props_().getProperties()), s = null;
  try { s = REQ.soc || (REQ.soc = soc_()); } catch (e) {}
  var adm = REQ.adm || (REQ.adm = adminSet_());
  top.forEach(function (r) {
    r.un = pa['u:' + r.uid] || '';
    if (adm[r.uid]) r.adm = 1;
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
  try { var top1 = topOf_(game); if (top1 && top1.uid === uid && (!top0 || top0.uid !== uid)) feedAdd_({ k: 'top', uid: uid, tag: c.tag, g: game, v: top1.v }); } catch (e) {}
  return out;
}
/* the most a real score can be in each game; anything above is thrown out and flagged for admins */
var SANE = { 'CV-001': 12000, 'CV-005': 6000, 'CV-006': 999, 'CV-011': 3500, 'CV-013': 25000, 'CV-010': 9999999 };
var WINS = { 'CV-007': 1, 'CV-008': 1, 'CV-012': 1 };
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
  var g = /^CV-\d{3}$/.test(String(game || '')) ? String(game) : '', r = /^[A-Za-z0-9-]{1,24}$/.test(String(room || '')) ? String(room) : '';
  try { CacheService.getScriptCache().put('on:' + uid, String(Date.now()) + (g ? '|' + g + (r ? '|' + r : '') : ''), 21600); } catch (e) {}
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
  return n ? { uid: uid, uname: n, tag: x.tag || n, av: x.av | 0, x: x.x || '', title: x.title || '', xp: x.v | 0, adm: adm[uid] ? 1 : 0 } : null;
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
  ping_(uid, game, room);
  var fr = arr_(v.f, uid).slice(), inc = arr_(v.rq, uid).slice(), out = [];
  for (var k in v.rq) if (k !== uid && v.rq[k].indexOf(uid) >= 0) out.push(k);
  var on = online_(fr);
  var pod = v.pm[uid] && v.pods[v.pm[uid]] ? podOut_(v.pods[v.pm[uid]], xpb, true) : null;
  return {
    me: uid,
    friends: fr.map(function (u) { var w = who_(u, xpb); if (w) { w.on = !!on[u]; w.at = on[u] && on[u] !== '1' ? on[u] : ''; } return w; }).filter(Boolean),
    incoming: inc.map(function (u) { return who_(u, xpb); }).filter(Boolean),
    outgoing: out.map(function (u) { return who_(u, xpb); }).filter(Boolean),
    pod: pod
  };
}
function ping(game, room) { ping_(member_(), game, room); return true; }
/* which of these players are online right now (their C0VE pinged in the last 5 minutes), for the dots on the players list */
function onlineNow(uids) {
  if (!Array.isArray(uids)) return [];
  var list = uids.filter(function (u) { return typeof u === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(u); }).slice(0, 100);
  return online_(list);
}
/* every account (player id -> username), kept in the cache for 5 minutes; a new account clears it */
function allNames_() {
  var c = CacheService.getScriptCache(), v = c.get('allu');
  if (v) { try { var o = JSON.parse(v); if (o && typeof o === 'object') return o; } catch (e) {} }
  var pa = props_().getProperties(), out = {};
  for (var k in pa) if (k.indexOf('u:') === 0) out[k.slice(2)] = pa[k];
  try { c.put('allu', JSON.stringify(out), 300); } catch (e) {}
  return out;
}
/* everyone online right now (their C0VE checked in during the last 5 minutes), most XP first, for the Online tab's players list */
var ONLINE_LIST_MAX = 300;
function onlineList() {
  var names = allNames_(), uids = Object.keys(names), on = {}, xpb = bread_('xp', 'all'), bans = bans_(), adm = REQ.adm || (REQ.adm = adminSet_()), out = [];
  for (var i = 0; i < uids.length; i += 400) { var part = online_(uids.slice(i, i + 400)); for (var u in part) on[u] = part[u]; }
  for (var id in on) {
    if (bans.indexOf(id) >= 0) continue;
    var x = xpb[id] || {}, n = names[id];
    out.push({ uid: id, uname: n, tag: x.tag || n, av: x.av | 0, x: x.x || '', title: x.title || '', xp: x.v | 0, adm: adm[id] ? 1 : 0, at: on[id] !== '1' ? on[id] : '' });
  }
  out.sort(function (a, b) { return b.xp - a.xp || (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0); });
  return { n: out.length, list: out.slice(0, ONLINE_LIST_MAX) };
}
/* ask by username or player id; if they already asked you, you're friends right away */
function friendAdd(to) {
  var uid = member_(), t = String(to || '').trim().toLowerCase().replace(/^@/, '');
  var them = /^[a-z0-9_]{3,16}$/.test(t) ? props_().getProperty('n:' + t) : null;
  if (!them && /^[A-Za-z0-9_-]{20}$/.test(String(to || ''))) them = uname_(String(to)) ? String(to) : null;
  if (!them) throw new Error('cove-nouser');
  if (them === uid) throw new Error('cove-self');
  return socEdit_(function (v) {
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
var PARTY_MAX = { bp: 8, pp: 10, ch: 2, wg: 8 };
var PARTY_BOTS = { bp: ['NovaQ', 'Lexi', 'Quill', 'Mango', 'Riff', 'Zed', 'Pip', 'Juno'], pp: ['Kelp', 'Barnacle', 'Sandy', 'Coral', 'Drift', 'Pebble', 'Squid', 'Murk', 'Ripple'], ch: [], wg: ['GeoBot', 'Atlas', 'Mercator', 'Magellan', 'Sherpa', 'Scout', 'Drifter', 'Tundra'] };
/* games where the host's browser runs the match */
function prelay_(g) { return g === 'bp' || g === 'ch' || g === 'wg'; }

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
      if ((g === 'ch' || g === 'wg') && r.cfg && r.cfg.pub === false) return;      /* private rooms join by code only */
      var o = { code: c, name: r.name, host: h ? h.n : '?', phase: prelay_(g) ? (st ? st.phase : 'lobby') : r.phase, n: r.ps.length, max: PARTY_MAX[g], cfg: r.cfg };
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
      for (var i = 0; i < r.ps.length; i++) if (r.ps[i].u === who.uid) return { id: r.ps[i].id, token: r.ps[i].k, room: ppub_(r), back: true };
      var phase = prelay_(g) ? pstate_(r.code).phase : r.phase;
      if (phase !== 'lobby') throw new Error('Game already in progress');
      if (r.ps.length >= PARTY_MAX[g]) throw new Error('Room is full');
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
    var g = q.g === 'bp' || q.g === 'pp' || q.g === 'ch' || q.g === 'wg' ? q.g : null;
    if (!g) throw new Error('Unknown game');
    if (!Object.prototype.hasOwnProperty.call(PARTY_OPS, q.op)) throw new Error('Unknown op');
    return PARTY_OPS[q.op](q, g);
  } catch (e) { return { err: String(e && e.message || e) }; }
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
  var pa = props_().getProperties(), xp = bread_('xp', 'all'), adm = admins_(), out = {};
  for (var k in pa) if (k.indexOf('u:') === 0) {
    var uid = k.slice(2), c = xp[uid] || {};
    out[uid] = { name: c.tag || pa[k], un: pa[k], av: c.av | 0, x: c.x || '', adm: adm.indexOf(uid) >= 0 ? 1 : 0 };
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
var BOARD_GAMES = ['CV-001', 'CV-005', 'CV-006', 'CV-007', 'CV-008', 'CV-010', 'CV-011', 'CV-012', 'CV-013'];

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

var API = {
  boot: boot, signUp: signUp, signIn: signIn, loadProfile: loadProfile, saveProfile: saveProfile, logins: logins,
  loadSave: loadSave, saveSave: saveSave, loadNews: loadNews, saveNews: saveNews, isAdmin: isAdmin, adminList: adminList, adminSet: adminSet,
  bTop: bTop, bAbove: bAbove, bTotals: bTotals, bMine: bMine, bAround: bAround, bSpread: bSpread,
  bSubmit: bSubmit, bSyncXP: bSyncXP, bRefresh: bRefresh, bRemove: bRemove, party: party, raceBoard: raceBoard, raceSubmit: raceSubmit, raceHub: raceHub, adminRaceClear: adminRaceClear, ptNet: ptNet,
  social: social, ping: ping, onlineNow: onlineNow, onlineList: onlineList, friendAdd: friendAdd,
  msgSend: msgSend, msgList: msgList, msgAck: msgAck, feed: feed, gameStats: gameStats, gameLike: gameLike, gamePlayed: gamePlayed,
  adminFind: adminFind, adminMute: adminMute, adminUnban: adminUnban, adminFloor: adminFloor, friendAccept: friendAccept, friendDrop: friendDrop,
  podList: podList, podCreate: podCreate, podJoin: podJoin, podLeave: podLeave, podSet: podSet
};
function batch(list, tok) {
  if (!Array.isArray(list) || list.length > 40) throw new Error('cove-batch');
  TOKEN = String(tok || '');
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
/* After a push to GitHub: clears the 10-minute copies so the new files show up right away. */
function clearSiteCache() { Object.keys(FILES).forEach(function (n) { cdel_('a:' + n); }); Logger.log('Done. The next visit loads the newest files from GitHub.'); }
