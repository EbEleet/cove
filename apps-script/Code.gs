/* C0VE on Google Apps Script.

   The site lives on GitHub (github.com/EbEleet/cove): this script pulls the hub, the games and the music from
   there, keeps a copy for 10 minutes, and saves the last working copy in your Drive in case GitHub can't be
   reached. Krillion comes straight from its own repo (nathan-vincent-dev/krillion-answers). Push to GitHub and
   C0VE updates itself.

   Players are signed in automatically with their school Google account. Emails are never stored: each player
   gets an ID made from a one-way scramble of their email, and picks a C0VE username the first time.
   Player data lives in a Drive folder named "C0VE data" that this script makes.

   Deploy as a web app: Execute as "Me", Who has access "Anyone within <your school>". */

var GITHUB = { repo: 'EbEleet/cove', branch: 'main' };
var KRILLION = { repo: 'nathan-vincent-dev/krillion-answers', branch: 'main', folder: 'Krillion Daily Dive (4)/' };
/* where each piece of the site lives in the repo */
var FILES = {
  'index': 'apps-script/site/index.cove',
  'krillion': 'apps-script/site/krillion.cove',          /* backup copy, used when Krillion's own repo can't be read */
  'hold-the-lagoon': 'web/games/hold-the-lagoon/index.html',
  'music': 'web/music/cove-theme.ogg'
};
var GAME_FILES = ['krillion', 'hold-the-lagoon'];
var SITE_CACHE_SECS = 600;   /* pushes show up within about 10 minutes (run clearSiteCache to see them now) */
var BOARD_CACHE_SECS = 60;
var DATA_FOLDER = 'C0VE data', SITE_FOLDER = 'C0VE site';
var REQ = {};                 /* boards already read during this one request */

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
  return HtmlService.createHtmlOutput(html).setTitle('C0VE').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* a game's page, or the theme music (as base64 text) */
function getGame(name) {
  if (GAME_FILES.indexOf(name) < 0) throw new Error('cove-nogame');
  var s = asset_(name, false);
  if (!s) throw new Error('cove-nofile');
  return s;
}
function getMusic() { return asset_('music', false) || ''; }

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
  var s = null, tries = name === 'krillion' ? [krillionFromRepo_, function () { return fromGitHub_(name); }] : [function () { return fromGitHub_(name); }];
  for (var i = 0; i < tries.length && !s; i++) { try { s = tries[i](); } catch (e) { Logger.log(String(e && e.message || e)); } }
  if (s) keep_(name, s);
  else s = lastGood_(name) || fromDriveFolder_(name);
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
function locked_(fn) {
  var l = LockService.getScriptLock();
  if (!l.tryLock(20000)) throw new Error('cove-busy');
  try { return fn(); } finally { l.releaseLock(); }
}

/* ---------------- who is playing ---------------- */
function email_() { var e = ''; try { e = Session.getActiveUser().getEmail() || ''; } catch (x) {} return String(e).toLowerCase(); }
function owner_() { var e = ''; try { e = Session.getEffectiveUser().getEmail() || ''; } catch (x) {} return String(e).toLowerCase(); }
function salt_() {
  var p = props_(), s = p.getProperty('salt');
  if (s) return s;
  return locked_(function () { var t = p.getProperty('salt'); if (!t) { t = Utilities.getUuid(); p.setProperty('salt', t); } return t; });
}
/* the player's ID: a one-way scramble of their email, so the email itself is never kept */
function uid_() {
  var e = email_();
  if (!e) throw new Error('cove-nogoogle');
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt_() + '|' + e, Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(d).replace(/=+$/, '').slice(0, 20);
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
  if (!email_()) return { nogoogle: true };
  var uid = uid_(), name = uname_(uid), out = { admin: isAdmin_(uid), news: news_() };
  if (!name) { out.user = null; out.fresh = true; return out; }
  out.user = { uid: uid, uname: name };
  out.profile = rj_('p-' + uid, null);
  /* one "back again" line in the sign-in log per day */
  var day = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'), p = props_();
  if (p.getProperty('seen:' + uid) !== day) { p.setProperty('seen:' + uid, day); log_(uid, 'back again', device); }
  return out;
}
function claim(name, device) {
  var uid = uid_();
  name = String(name || '').toLowerCase();
  if (!/^[a-z0-9_]{3,16}$/.test(name)) throw new Error('cove-format');
  var made = locked_(function () {
    var p = props_(), had = p.getProperty('u:' + uid);
    if (had) return { uid: uid, uname: had, old: true };
    if (p.getProperty('n:' + name)) throw new Error('cove-taken');
    var o = {}; o['u:' + uid] = name; o['n:' + name] = uid; p.setProperties(o);
    return { uid: uid, uname: name };
  });
  if (!made.old) log_(uid, 'new account', device);
  return { uid: made.uid, uname: made.uname };
}
function loadProfile() { return rj_('p-' + member_(), null); }
function saveProfile(data) {
  var uid = member_();
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('cove-profile');
  var s = JSON.stringify(data);
  if (s.length > 200000) throw new Error('cove-toobig');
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
function isAdmin() { return email_() ? isAdmin_(uid_()) : false; }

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
function card_(c) {
  c = c || {};
  var clean = function (s) { return String(s || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 12); };
  return { tag: clean(c.tag), av: Math.max(0, Math.min(8, (c.av | 0))), title: clean(c.title) };
}
function row_(uid, x) { return { uid: uid, tag: x.tag || '', av: x.av | 0, title: x.title || '', v: x.v | 0, runs: x.runs | 0, at: x.at || 0, dno: x.dno == null ? null : x.dno }; }
function rows_(b) { var out = []; for (var k in b) out.push(row_(k, b[k])); return out; }

function bTop(game, col, n) { n = Math.max(1, Math.min(100, n | 0)); return rows_(bread_(game, col)).sort(function (a, b) { return b.v - a.v || a.at - b.at; }).slice(0, n); }
function bAbove(game, col, field, value) {
  if (field !== 'v' && field !== 'runs') throw new Error('cove-field');
  var b = bread_(game, col), n = 0; value = +value;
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

/* one finished run. The best value only goes up, runs go up by one, and runs must be 15+ seconds apart */
function bSubmit(game, run, c, seed, parts) {
  var uid = member_();
  if (bans_().indexOf(uid) >= 0) throw new Error('cove-banned');
  c = card_(c); run = run || {};
  parts = Array.isArray(parts) ? parts : ['all', 'week', 'day'];
  var v = Math.max(0, Math.min(7000, Math.round(+run.v || 0))), out = { failed: [] }, now = Date.now();
  var bump = function (col, val) {
    var b = bfresh_(game, col), o = b[uid];
    if (o && now - (o.at || 0) < 15000) throw new Error('cove-toofast');
    var nv = Math.max(o ? o.v | 0 : 0, val), runs = (o ? o.runs | 0 : 0) + 1;
    b[uid] = { tag: c.tag, av: c.av, title: c.title, v: nv, runs: runs, at: now };
    bwrite_(game, col, b);
    return o ? { col: col, v: nv, runs: runs, pb: val > (o.v | 0) } : { col: col, v: nv, runs: 1, first: true };
  };
  var part = function (k, f) { if (parts.indexOf(k) < 0) return; try { out[k] = locked_(f); } catch (e) { out.failed.push(k); out.error = String(e && e.message || e); } };
  part('all', function () { return bump('all', Math.max(v, Math.min(7000, Math.round(+seed || 0)))); });
  part('week', function () { if (!/^\d{1,7}$/.test(String(run.week))) throw new Error('cove-week'); return bump('w' + run.week, v); });
  if (run.dno != null) part('day', function () {
    if (!/^\d{1,7}$/.test(String(run.dno))) throw new Error('cove-day');
    var col = 'd' + run.dno, b = bfresh_(game, col);
    if (b[uid]) return { col: col, v: b[uid].v | 0, first: false };
    b[uid] = { tag: c.tag, av: c.av, title: c.title, v: v, runs: 1, at: now, dno: +run.dno };
    bwrite_(game, col, b);
    return { col: col, v: v, first: true };
  });
  return out;
}
/* the Levels board: XP climbs at most 2,000 per update, 30+ seconds apart */
function bSyncXP(xp, c) {
  var uid = member_();
  if (bans_().indexOf(uid) >= 0) return false;
  c = card_(c); xp = Math.max(0, Math.min(10000000, Math.round(+xp || 0)));
  return locked_(function () {
    var b = bfresh_('xp', 'all'), o = b[uid], now = Date.now();
    if (!o) { b[uid] = { tag: c.tag, av: c.av, title: c.title, v: Math.min(xp, 50000), runs: 1, at: now }; bwrite_('xp', 'all', b); return true; }
    var same = o.tag === c.tag && (o.av | 0) === c.av && (o.title || '') === c.title;
    if (xp > (o.v | 0) && now - (o.at || 0) > 30000) { b[uid] = { tag: c.tag, av: c.av, title: c.title, v: Math.min(xp, (o.v | 0) + 2000), runs: o.runs | 0, at: now }; bwrite_('xp', 'all', b); return true; }
    if (!same) { b[uid] = { tag: c.tag, av: c.av, title: c.title, v: o.v | 0, runs: o.runs | 0, at: o.at }; bwrite_('xp', 'all', b); return true; }
    return false;
  });
}
/* new tag, icon or title: repaint the player's entry without counting a run */
function bRefresh(game, col, c) {
  var uid = member_(); c = card_(c);
  return locked_(function () {
    var b = bfresh_(game, col), o = b[uid];
    if (!o) return false;
    if (o.tag === c.tag && (o.av | 0) === c.av && (o.title || '') === c.title) return false;
    b[uid] = { tag: c.tag, av: c.av, title: c.title, v: o.v | 0, runs: o.runs | 0, at: o.at, dno: o.dno };
    bwrite_(game, col, b); return true;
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

/* ---------------- several calls in one trip (fewer runs of the script at once) ---------------- */
var API = {
  boot: boot, claim: claim, loadProfile: loadProfile, saveProfile: saveProfile, logins: logins,
  loadSave: loadSave, saveSave: saveSave, loadNews: loadNews, saveNews: saveNews, isAdmin: isAdmin,
  bTop: bTop, bAbove: bAbove, bTotals: bTotals, bMine: bMine, bAround: bAround, bSpread: bSpread,
  bSubmit: bSubmit, bSyncXP: bSyncXP, bRefresh: bRefresh, bRemove: bRemove
};
function batch(list) {
  if (!Array.isArray(list) || list.length > 40) throw new Error('cove-batch');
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
  ['index', 'krillion', 'hold-the-lagoon', 'music'].forEach(function (n) {
    var how = 'GitHub', s = null;
    try { s = n === 'krillion' ? krillionFromRepo_() : fromGitHub_(n); if (n === 'krillion') how = "Krillion's repo"; }
    catch (e) { try { s = n === 'krillion' ? fromGitHub_(n) : null; } catch (x) {} if (!s) { s = lastGood_(n); how = 'saved copy in Drive'; } }
    if (s) keep_(n, s);
    Logger.log((s ? 'OK      ' : 'MISSING ') + n + (s ? '  (' + Math.round(s.length / 1024) + ' KB, from ' + how + ')' : '  (could not reach GitHub, and there is no saved copy yet)'));
  });
  folder_('dataFolder', DATA_FOLDER, true);
  Logger.log('Player data goes in the "' + DATA_FOLDER + '" folder in your Drive. You are the admin: ' + owner_());
}
/* After a push to GitHub: clears the 10-minute copies so the new files show up right away. */
function clearSiteCache() { ['index', 'krillion', 'hold-the-lagoon', 'music'].forEach(function (n) { cdel_('a:' + n); }); Logger.log('Done. The next visit loads the newest files from GitHub.'); }
