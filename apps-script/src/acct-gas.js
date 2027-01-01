/* C0VE on Apps Script: the page talks to the script (Code.gs) through google.script.run.
   COVE_ACCT is the same account interface the GitHub version gets from Firebase, so the rest of the page
   doesn't care where accounts live. Players are signed in with their school Google account automatically;
   the only thing they do is pick a username the first time. COVE_GAS loads the games and the music through the script, which pulls them from GitHub. */
(function () {
  var api = { enabled: false, user: null, reason: '', google: false };
  var TK = 'cove-tok';
  var tok = function () { try { return localStorage.getItem(TK) || ''; } catch (e) { return ''; } };
  var setTok = function (v) { try { if (v) localStorage.setItem(TK, v); else localStorage.removeItem(TK); } catch (e) {} };
  window.COVE_ACCT = api;
  var resolveReady; api.ready = new Promise(function (r) { resolveReady = r; });
  var fire = function (type, detail) { dispatchEvent(new CustomEvent(type, { detail: detail })); };
  var hasRun = !!(window.google && google.script && google.script.run);

  function device() {
    var u = navigator.userAgent || '';
    var os = /CrOS/.test(u) ? 'Chromebook' : /iPhone|iPad/.test(u) ? 'iPhone or iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac OS X/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'Other';
    var br = /Edg\//.test(u) ? 'Edge' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : '';
    return br ? os + ' · ' + br : os;
  }

  /* one server function, with a couple of retries when the script is busy */
  function call(fn) {
    var args = [].slice.call(arguments, 1);
    return new Promise(function (res, rej) {
      if (!hasRun) { rej(new Error('cove-noscript')); return; }
      var tries = 0;
      var go = function () {
        google.script.run.withSuccessHandler(res).withFailureHandler(function (e) {
          var m = String(e && e.message || e), full = /simultaneous|too many (scripts|requests)/i.test(m);   /* Google runs 30 at once; the rest are turned away before they start */
          if (++tries < (full ? 6 : 3) && !/^cove-|cove-/.test(m)) setTimeout(go, (full ? 1200 : 700) * tries + Math.random() * (full ? 2000 : 600)); else rej(e);
        })[fn].apply(null, args);
      };
      go();
    });
  }
  /* calls made within a few milliseconds of each other travel together in one trip */
  var queue = [], timer = 0;
  function q(fn) {
    var args = [].slice.call(arguments, 1);
    return new Promise(function (res, rej) {
      queue.push({ fn: fn, args: args, res: res, rej: rej });
      if (!timer) timer = setTimeout(flush, 12);
    });
  }
  function flush() {
    timer = 0;
    var list = queue.splice(0, 40);
    if (queue.length) timer = setTimeout(flush, 0);
    var key = tok();
    call('batch', list.map(function (x) { return [x.fn, x.args]; }), key).then(function (out) {
      /* the key this device had doesn't work anymore: the password was changed somewhere else. Say so, instead of playing on without saving */
      if (key && key === tok() && key !== dead && api.user && Array.isArray(out) && out.some(function (r) { return r && !r.ok && /cove-signin/.test(r.e); })) { dead = key; fire('cove:kicked', { uname: api.user.uname }); }
      list.forEach(function (x, i) { var r = out && out[i]; if (r && r.ok) x.res(r.v); else x.rej(new Error(r ? r.e : 'cove-batch')); });
    }, function (e) { list.forEach(function (x) { x.rej(e); }); });
  }
  /* cove-busy means the script or Drive had a moment and didn't save anything: wait and ask again instead of losing a score */
  function again(ask, waits) {
    return ask().catch(function (e) {
      if (!waits.length || !/cove-busy/.test(String(e && e.message || e))) throw e;
      return new Promise(function (r) { setTimeout(r, waits[0]); }).then(function () { return again(ask, waits.slice(1)); });
    });
  }
  var plain = function (o) { return JSON.parse(JSON.stringify(o == null ? null : o)); };
  var when = function (t) { return t ? new Date(t) : null; };
  var rowIn = function (r) { if (r) r.at = when(r.at); return r; };

  var cached = {}, dead = '';
  /* C0VE accounts: username + password; the script hands back a key that keeps you signed in on this device */
  function signedIn(r) {
    setTok(r.tok); var user = { uid: r.uid, uname: r.uname };
    api.user = user; cached.profile = r.profile || null; cached.admin = !!r.admin;
    fire('cove:auth', { user: user, how: 'explicit' }); return user;
  }
  api.signUp = function (u, p) { return q('signUp', u, p, device()).then(signedIn); };
  api.signIn = function (u, p) { return q('signIn', u, p, device()).then(signedIn); };
  /* a new password: with the old one, or with a one-time code from an admin. Both sign out every other device */
  api.changePw = function (old, pw) { return q('pwChange', old, pw, device()).then(function (r) { setTok(r.tok); return true; }); };
  api.resetAsk = function (u) { return q('resetAsk', u, device()); };
  api.resetUse = function (u, code, pw) { return q('resetUse', u, code, pw, device()).then(signedIn); };
  api.signOut = function () { setTok(''); api.user = null; cached = {}; fire('cove:auth', { user: null }); return Promise.resolve(); };
  api.loadProfile = function () {
    if ('profile' in cached) { var p = cached.profile; delete cached.profile; return Promise.resolve(p); }
    return q('loadProfile');
  };
  api.saveProfile = function (uid, data) { return q('saveProfile', plain(data)); };
  api.logins = function () { return q('logins').then(function (l) { return (l || []).map(function (x) { return { how: x.how || '', device: x.device || '', at: when(x.at) }; }); }); };
  api.loadSave = function (uid, code) { return q('loadSave', code); };
  api.saveSave = function (uid, code, data, t) { return q('saveSave', code, data, t); };
  api.loadNews = function () {
    if ('news' in cached) { var n = cached.news; delete cached.news; return Promise.resolve(n); }
    return q('loadNews');
  };
  api.saveNews = function (n) { return q('saveNews', plain(n)); };
  api.isAdmin = function () {
    if ('admin' in cached) { var a = cached.admin; delete cached.admin; return Promise.resolve(a); }
    return q('isAdmin').catch(function () { return false; });
  };
  /* admins only: who the admins are, and adding or removing one by username */
  api.admins = {
    list: function () { return q('adminList'); },
    set: function (name, on) { return q('adminSet', String(name || ''), !!on); }
  };
  api.board = {
    scope: 'global',
    submit: function (game, uid, run, c, seed, parts) { run = plain(run); c = plain(c); return again(function () { return q('bSubmit', game, run, c, seed || 0, parts || null); }, [3000, 8000]); },
    syncXP: function (uid, xp, c) { return q('bSyncXP', xp, plain(c)); },
    refresh: function (game, col, uid, c) { return q('bRefresh', game, col, plain(c)); },
    top: function (game, col, n) { return q('bTop', game, col, n).then(function (r) { return (r || []).map(rowIn); }); },
    above: function (game, col, field, value) { return q('bAbove', game, col, field, value); },
    totals: function (game, col) { return q('bTotals', game, col); },
    mine: function (game, col, uid) { return q('bMine', game, col, uid).then(rowIn); },
    around: function (game, col, v, uid, n) { return q('bAround', game, col, v, uid, n).then(function (r) { return { up: (r.up || []).map(rowIn), down: (r.down || []).map(rowIn) }; }); },
    spread: function (game, col, edges) { return q('bSpread', game, col, edges); },
    remove: function (game, cols, uid) { return q('bRemove', game, cols, uid); }
  };
  /* Ranked racing uses the same C0VE sign-in token as profiles and multiplayer. */
  api.racing = {
    board: function(track) { return q('raceBoard', String(track || '')); },
    submit: function(track, ms) { return again(function () { return q('raceSubmit', String(track || ''), Math.round(+ms)); }, [3000, 8000]); },
    hub: function() { return q('raceHub'); },
    clear: function(uid) { return q('adminRaceClear', String(uid || '')); }
  };

  /* friends and pods */
  api.social = {
    get: function (game, room) { return q('social', game || '', room || ''); },
    ping: function (game, room) { return q('ping', game || '', room || ''); },
    online: function (uids) { return q('onlineNow', (uids || []).map(String)); },
    everyone: function () { return q('onlineList'); },
    add: function (who) { return q('friendAdd', String(who || '')); },
    accept: function (uid) { return q('friendAccept', String(uid || '')); },
    drop: function (uid) { return q('friendDrop', String(uid || '')); },
    pods: function () { return q('podList'); },
    podCreate: function (name, open) { return q('podCreate', String(name || ''), !!open); },
    podJoin: function (id) { return q('podJoin', String(id || '')); },
    podLeave: function () { return q('podLeave'); },
    podSet: function (o) { return q('podSet', plain(o)); },
    down: function (g) { return q('downSet', String(g || '')); }
  };
  /* inbox, live feed, likes and admin tools */
  api.msg = {
    send: function (to, kind, data) { return q('msgSend', String(to || ''), kind, plain(data)); },
    list: function () { return q('msgList'); },
    ack: function (ids) { return q('msgAck', plain(ids)); }
  };
  /* chat, challenges and tourneys */
  api.chat = {
    sync: function (o) { return q('chatSync', plain(o)); },
    send: function (to, text, card, re) { return q('chatSend', String(to), String(text || ''), card ? plain(card) : null, re | 0); },
    react: function (k, id, n) { return q('chatReact', String(k), id | 0, n | 0); },
    report: function (k, id) { return q('chatReport', String(k), id | 0); },
    reports: function () { return q('chatReports'); },
    mod: function (o) { return q('chatMod', plain(o)); },
    set: function (o) { return q('socSet', plain(o)); }
  };
  api.duel = {
    send: function (to, g, o) { return q('duelSend', String(to), String(g), plain(o || {})); },
    answer: function (id, yes) { return q('duelAnswer', String(id), !!yes); },
    take: function (id) { return q('duelTake', String(id)); },
    result: function (id, r, code) { return q('duelResult', String(id), r, String(code || '')); },
    h2h: function (uid) { return q('h2hOf', String(uid)); }
  };
  api.comp = {
    host: function () { return q('compHost'); },
    make: function (o) { return q('compMake', plain(o)); },
    join: function (id, on) { return q('compJoin', String(id), on !== false); },
    cancel: function (id) { return q('compCancel', String(id)); },
    result: function (id, code, r) { return q('compResult', String(id), String(code), r); },
    list: function () { return q('compList'); },
    home: function () { return q('compHome'); },
    call: function (id, who) { return q('compCall', String(id), String(who || '')); },
    hall: function () { return q('compHall'); },
    get: function (id) { return q('compGet', String(id)); },
    awards: function (uid) { return q('awardsOf', String(uid || '')); },
    pin: function (ids) { return q('awardSet', { pin: plain(ids) }); },
    take: function (uid, id) { return q('awardSet', { uid: String(uid), drop: String(id) }); }
  };
  /* C0VE City: other players in the square */
  api.city = {
    net: function (o) { return q('cityNet', plain(o)); },
    tag: function (o) { return q('cityTag', plain(o)); },
    report: function (uid) { return q('cityReport', String(uid)); }
  };
  api.feed = function () { return q('feed'); };
  api.games = {
    stats: function () { return q('gameStats'); },
    like: function (g, on) { return q('gameLike', String(g), !!on); },
    played: function (g) { return q('gamePlayed', String(g)); }
  };
  api.tools = {
    find: function (name) { return q('adminFind', String(name || '')); },
    mute: function (uid, on) { return q('adminMute', String(uid), !!on); },
    unban: function (uid) { return q('adminUnban', String(uid)); },
    floor: function (uid, game, min) { return q('adminFloor', String(uid), String(game), Math.round(+min || 0)); },
    resets: function () { return q('adminResets'); },
    reset: function (uid) { return q('adminReset', String(uid)); },
    resetDrop: function (uid) { return q('adminResetDrop', String(uid)); },
    drops: function () { return q('adminDrops'); },
    drop: function (what, how, when) { return q('adminDrop', String(what), String(how), String(when || '')); }
  };

  /* party games (BombParty, Puffer Party) reach their rooms through here; rooms use the player's C0VE username */
  var party = function (o) {
    return q('party', plain(o)).then(function (r) {
      try { if (o && (o.op === 'create' || o.op === 'join') && r && !r.err) party.room = { g: o.g, id: String((r.room && r.room.code) || o.code || '') }; if (o && o.op === 'leave') party.room = null;
        /* whether the match has started, for the gate that covers a challenge until then */
        if (party.room && o.op === 'st' && o.phase) party.room.phase = o.phase; else if (party.room && r && r.room && r.room.phase && (!r.room.code || r.room.code === party.room.id)) party.room.phase = r.room.phase; } catch (e) {}
      return r;
    });
  };
  party.me = function () { return api.user ? { name: api.user.uname } : null; };
  window.COVE_PARTY = party;
  /* Brackwater: who else is in town, crews and its boards (brack in Code.gs) */
  window.COVE_BRACK = function (o) { return q('brack', plain(o)); };

  /* start: who's here? (after the page's own script has set up its listeners) */
  function start() { again(function () { return q('boot', device()); }, [2000, 4000, 8000]).then(function (b) {
    if (!b || b.nogoogle) {
      api.reason = 'nogoogle'; resolveReady(null); fire('cove:acct', { on: false, reason: api.reason }); fire('cove:auth', { user: null }); return;
    }
    api.enabled = true;
    cached.news = b.news || null; cached.admin = !!b.admin;
    if (b.user) cached.profile = b.profile || null;
    fire('cove:acct', { on: true });
    api.user = b.user || null;
    resolveReady(api.user);
    fire('cove:auth', { user: api.user, how: 'resumed' });
  }, function () {
    api.reason = 'offline'; resolveReady(null); fire('cove:acct', { on: false, reason: api.reason }); fire('cove:auth', { user: null });
  }); }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else setTimeout(start, 0);

  /* ---------- games and music: the script puts each game together (Krillion straight from its own repo) ---------- */
  var pages = {};
  function load(g) {
    var name = String(g.src || '').split('/')[1];
    var timed = function (h) { return window.COVE_CLOCK ? COVE_CLOCK.page(h) : h; };   /* games run on the real time too (web/clock.js) */
    if (pages[name]) return Promise.resolve(timed(pages[name]));
    return call('getGame', name).then(function (h) { pages[name] = h; return timed(h); });
  }
  function music() {
    return call('getMusic').then(function (b64) {
      if (!b64) throw new Error('nomusic');
      var bin = atob(b64.replace(/\s+/g, '')), u = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      return u.buffer;
    });
  }
  /* PolyTrack asks for its files in packs (it keeps them in this browser after the first time) */
  function ptPack(name, h) { return call('getPtPack', String(name), String(h || '')); }
  /* PolyTrack multiplayer: invite codes and the relay go through the script (ptNet in Code.gs) */
  /* on its own trip: a car's next move shouldn't wait for a friends list or a leaderboard */
  function ptNet(o) {
    return call('batch', [['ptNet', [plain(o)]]], tok()).then(function (out) {
      var r = out && out[0]; if (r && r.ok) return r.v; throw new Error(r ? r.e : 'cove-batch');
    });
  }
  window.COVE_GAS = { url: '__COVE_URL__', load: load, music: music, ptPack: ptPack, ptNet: ptNet };
})();
