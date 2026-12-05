/* COVE Accounts: sign-in with a username and password (no email), kept signed in on this browser,
   player data and a sign-in log in Firestore. The page talks to this file through window.COVE_ACCT
   and two events: "cove:acct" (accounts on or off) and "cove:auth" (who is signed in, or null).
   Every player has their own session in their own browser, so any number of people can be
   signed in to separate accounts at the same time. */
const V = '10.14.1';
const SDK = 'https://www.gstatic.com/firebasejs/' + V + '/';
const api = { enabled: false, user: null, reason: '' };
window.COVE_ACCT = api;
let resolveReady;
api.ready = new Promise(r => { resolveReady = r; });
const fire = (type, detail) => dispatchEvent(new CustomEvent(type, { detail }));

const CFG = window.COVE_FIREBASE;
const configured = CFG && typeof CFG.apiKey === 'string' && CFG.apiKey && !/PASTE/.test(CFG.apiKey + CFG.projectId);

function device() {
  const u = navigator.userAgent || '';
  const os = /CrOS/.test(u) ? 'Chromebook' : /iPhone|iPad/.test(u) ? 'iPhone or iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac OS X/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'Other';
  const br = /Edg\//.test(u) ? 'Edge' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : '';
  return br ? os + ' · ' + br : os;
}

async function start() {
  if (!configured) { api.reason = 'not-configured'; resolveReady(null); fire('cove:acct', { on: false, reason: api.reason }); return; }
  let A, F, app;
  try {
    const [appMod, authMod, fsMod] = await Promise.all([
      import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')
    ]);
    A = authMod; F = fsMod;
    app = appMod.initializeApp(CFG);
  } catch (e) {
    api.reason = 'offline'; resolveReady(null); fire('cove:acct', { on: false, reason: api.reason }); return;
  }
  const auth = A.getAuth(app), db = F.getFirestore(app);
  try { await A.setPersistence(auth, A.browserLocalPersistence); } catch (e) { /* default persistence is local anyway */ }

  /* usernames become a sign-in address on your own Firebase domain; no email is ever sent there */
  const domain = (CFG.authDomain || CFG.projectId + '.firebaseapp.com').replace(/^https?:\/\//, '');
  const mail = u => u + '@' + domain;
  const nameOf = u => (u.displayName || (u.email || '').split('@')[0] || 'player').toLowerCase();
  const log = (uid, how) => F.addDoc(F.collection(db, 'users', uid, 'logins'), { at: F.serverTimestamp(), how, device: device() }).catch(() => {});
  let explicit = false;

  api.enabled = true;
  api.signUp = async (u, p) => {
    explicit = true;
    const c = await A.createUserWithEmailAndPassword(auth, mail(u), p);
    try { await A.updateProfile(c.user, { displayName: u }); } catch (e) {}
    await log(c.user.uid, 'new account');
    return c.user;
  };
  api.signIn = async (u, p) => {
    explicit = true;
    const c = await A.signInWithEmailAndPassword(auth, mail(u), p);
    await log(c.user.uid, 'signed in');
    return c.user;
  };
  api.signOut = () => A.signOut(auth);
  api.loadProfile = async uid => { const s = await F.getDoc(F.doc(db, 'users', uid)); return s.exists() ? s.data() : null; };
  api.saveProfile = (uid, data) => F.setDoc(F.doc(db, 'users', uid), Object.assign({}, data, { updated: F.serverTimestamp() }));
  api.logins = async uid => {
    const s = await F.getDocs(F.query(F.collection(db, 'users', uid, 'logins'), F.orderBy('at', 'desc'), F.limit(8)));
    return s.docs.map(d => { const x = d.data(); return { how: x.how || '', device: x.device || '', at: x.at && x.at.toDate ? x.at.toDate() : null }; });
  };
  /* game saves: one doc per game, the game's storage keys packed into a string */
  api.loadSave = async (uid, code) => { const s = await F.getDoc(F.doc(db, 'users', uid, 'saves', code)); return s.exists() ? s.data() : null; };
  api.saveSave = (uid, code, data, t) => F.setDoc(F.doc(db, 'users', uid, 'saves', code), { data, t, at: F.serverTimestamp() });
  api.loadNews = async () => { const s = await F.getDoc(F.doc(db, 'site', 'news')); return s.exists() ? s.data() : null; };
  api.saveNews = n => F.setDoc(F.doc(db, 'site', 'news'), n);
  api.isAdmin = async uid => {
    try { const s = await F.getDoc(F.doc(db, 'site', 'admins')); const u = s.exists() ? s.data().uids : null; return Array.isArray(u) && u.includes(uid); }
    catch (e) { return false; }
  };

  /* ---- Wall of Fame: public leaderboards in boards/{game}/{col}/{uid} ----
     col is "all" (all time), "w<week>" (this week, weeks start Monday 00:00 UTC) or "d<day>" (one Daily Dive).
     Each entry holds the player's card (tag, icon, title), their best value v, their run count and a server time.
     Rank and percentile come from count queries, so they stay cheap however many players there are. */
  const B = (game, col) => F.collection(db, 'boards', game, col);
  const R = (game, col, uid) => F.doc(db, 'boards', game, col, uid);
  const when = t => t && t.toDate ? t.toDate() : null;
  const row = d => { const x = d.data() || {}; return { uid: d.id, tag: x.tag || '', av: x.av | 0, title: x.title || '', v: x.v | 0, runs: x.runs | 0, at: when(x.at) }; };
  const card = c => ({ tag: String(c.tag || '').slice(0, 12), av: Math.max(0, Math.min(8, c.av | 0)), title: String(c.title || '').slice(0, 12) });
  const cnt = async q => (await F.getCountFromServer(q)).data().count | 0;
  const sameCard = (o, c) => o.tag === c.tag && (o.av | 0) === c.av && (o.title || '') === c.title;
  /* one finished run: best value only goes up, runs go up by exactly one (the rules check both) */
  async function bump(game, col, uid, v, c, extra) {
    const ref = R(game, col, uid), s = await F.getDoc(ref);
    if (!s.exists()) { await F.setDoc(ref, Object.assign(card(c), { v, runs: 1, at: F.serverTimestamp() }, extra || {})); return { col, v, runs: 1, first: true }; }
    const o = s.data(), nv = Math.max(o.v | 0, v);
    await F.setDoc(ref, Object.assign(card(c), { v: nv, runs: (o.runs | 0) + 1, at: F.serverTimestamp() }, extra || {}));
    return { col, v: nv, runs: (o.runs | 0) + 1, pb: v > (o.v | 0) };
  }
  api.board = {
    scope: 'global',
    /* run: { v, dno (Daily Dive number or null), week }, seed: best value from before the wall existed */
    async submit(game, uid, run, c, seed, parts) {
      c = card(c); parts = parts || ['all', 'week', 'day'];
      const v = Math.max(0, Math.round(run.v)), out = { failed: [] };
      const part = async (k, f) => { if (!parts.includes(k)) return; try { out[k] = await f(); } catch (e) { out.failed.push(k); out.error = e; } };
      await part('all', () => bump(game, 'all', uid, Math.max(v, Math.round(seed || 0)), c));
      await part('week', () => bump(game, 'w' + run.week, uid, v, c));
      if (run.dno != null) await part('day', async () => {
        const col = 'd' + run.dno, ref = R(game, col, uid), s = await F.getDoc(ref);
        if (s.exists()) return { col, v: s.data().v | 0, first: false };
        await F.setDoc(ref, Object.assign({}, c, { v, runs: 1, at: F.serverTimestamp(), dno: run.dno }));
        return { col, v, first: true };
      });
      return out;
    },
    /* the Levels board: XP climbs at most 2,000 per save and saves at least 30 seconds apart (rules) */
    async syncXP(uid, xp, c) {
      c = card(c); const ref = R('xp', 'all', uid), s = await F.getDoc(ref);
      if (!s.exists()) { await F.setDoc(ref, Object.assign(c, { v: Math.min(xp, 50000), runs: 1, at: F.serverTimestamp() })); return true; }
      const o = s.data(), at = when(o.at), old = o.v | 0;
      if (xp > old && (!at || Date.now() - at.getTime() > 31000)) { await F.setDoc(ref, Object.assign(c, { v: Math.min(xp, old + 2000), runs: o.runs | 0, at: F.serverTimestamp() })); return true; }
      if (!sameCard(o, c)) { await F.setDoc(ref, Object.assign(c, { v: old, runs: o.runs | 0, at: o.at })); return true; }
      return false;
    },
    /* new tag, icon or title: repaint the player's existing entries without counting a run */
    async refresh(game, col, uid, c) {
      c = card(c); const ref = R(game, col, uid), s = await F.getDoc(ref);
      if (!s.exists()) return false; const o = s.data();
      if (sameCard(o, c)) return false;
      await F.setDoc(ref, Object.assign(c, { v: o.v | 0, runs: o.runs | 0, at: o.at }));
      return true;
    },
    async top(game, col, n) { return (await F.getDocs(F.query(B(game, col), F.orderBy('v', 'desc'), F.limit(n)))).docs.map(row); },
    above(game, col, field, value) { return cnt(F.query(B(game, col), F.where(field, '>', value))); },
    async totals(game, col) {
      const d = (await F.getAggregateFromServer(B(game, col), { n: F.count(), runs: F.sum('runs'), avg: F.average('v') })).data();
      return { players: d.n | 0, runs: d.runs | 0, avg: d.avg || 0 };
    },
    async mine(game, col, uid) { const s = await F.getDoc(R(game, col, uid)); return s.exists() ? row(s) : null; },
    async around(game, col, v, uid, n) {
      const [up, down] = await Promise.all([
        F.getDocs(F.query(B(game, col), F.where('v', '>', v), F.orderBy('v', 'asc'), F.limit(n))),
        F.getDocs(F.query(B(game, col), F.where('v', '<=', v), F.orderBy('v', 'desc'), F.limit(n + 1)))]);
      return { up: up.docs.map(row).reverse(), down: down.docs.map(row).filter(r => r.uid !== uid).slice(0, n) };
    },
    spread(game, col, edges) {
      return Promise.all(edges.map((a, i) => {
        const parts = [F.where('v', '>=', a)]; if (edges[i + 1] != null) parts.push(F.where('v', '<', edges[i + 1]));
        return cnt(F.query(B(game, col), ...parts));
      }));
    },
    /* admins only: take a player off the wall and keep them off (site/bans) */
    async remove(game, cols, uid) {
      await Promise.all(cols.map(c => F.deleteDoc(R(game, c, uid)).catch(() => {})));
      await F.setDoc(F.doc(db, 'site', 'bans'), { uids: F.arrayUnion(uid) }, { merge: true });
    }
  };

  /* ---- PolyTrack racing: records are keyed by the authenticated Firebase UID.
     The caller never supplies a UID to submit(), so a browser cannot submit for another account. */
  const raceTrack = id => {
    id = String(id || '').trim();
    if (!/^[a-zA-Z0-9_-]{1,48}$/.test(id)) throw new Error('Invalid track ID');
    return id;
  };
  const raceCol = id => F.collection(db, 'racing', raceTrack(id), 'records');
  const raceRef = (id, uid) => F.doc(db, 'racing', raceTrack(id), 'records', uid);
  const raceCard = async () => {
    const u = auth.currentUser;
    if (!u) throw new Error('Sign in to C0VE before submitting a racing time.');
    let p = {};
    try { p = await api.loadProfile(u.uid) || {}; } catch (e) {}
    return {
      tag: String(p.tag || u.displayName || nameOf(u) || 'player').slice(0, 12),
      av: Math.max(0, Math.min(8, Number(p.av) | 0)),
      title: String(p.title || '').slice(0, 12)
    };
  };
  const raceRow = d => {
    const x = d.data() || {};
    return { uid: d.id, tag: x.tag || 'player', av: x.av | 0, title: x.title || '',
      timeMs: x.timeMs | 0, runs: x.runs | 0, at: when(x.at) };
  };
  api.racing = {
    /* Submit only against the currently authenticated C0VE account. timeMs is milliseconds. */
    async submit(trackId, timeMs) {
      const u = auth.currentUser;
      if (!u) throw new Error('Sign in to C0VE before submitting a racing time.');
      const id = raceTrack(trackId), ms = Math.round(Number(timeMs));
      if (!Number.isSafeInteger(ms) || ms < 1000 || ms > 86400000)
        throw new Error('Invalid racing time.');
      const ref = raceRef(id, u.uid), snap = await F.getDoc(ref), c = await raceCard();
      if (!snap.exists()) {
        await F.setDoc(ref, Object.assign({}, c, { timeMs: ms, runs: 1, at: F.serverTimestamp() }));
        return { accepted: true, personalBest: true, timeMs: ms, runs: 1 };
      }
      const old = snap.data(), best = Math.min(old.timeMs | 0, ms), runs = (old.runs | 0) + 1;
      await F.setDoc(ref, Object.assign({}, c, {
        timeMs: best, runs, at: F.serverTimestamp()
      }));
      return { accepted: true, personalBest: ms < (old.timeMs | 0), timeMs: best, runs };
    },
    async mine(trackId) {
      const u = auth.currentUser;
      if (!u) return null;
      const s = await F.getDoc(raceRef(trackId, u.uid));
      return s.exists() ? raceRow(s) : null;
    },
    async top(trackId, limit = 100) {
      const n = Math.max(1, Math.min(100, Number(limit) | 0));
      const s = await F.getDocs(F.query(raceCol(trackId), F.orderBy('timeMs', 'asc'), F.limit(n)));
      return s.docs.map(raceRow);
    },
    /* Overall standings: average placement across the supplied track IDs.
       Missing tracks do not count; first-place finishes break ties, then completions. */
    async overall(trackIds, limitPerTrack = 500) {
      const ids = [...new Set((trackIds || []).map(raceTrack))];
      const n = Math.max(1, Math.min(500, Number(limitPerTrack) | 0));
      const totals = new Map();
      for (const id of ids) {
        const s = await F.getDocs(F.query(raceCol(id), F.orderBy('timeMs', 'asc'), F.limit(n)));
        s.docs.forEach((d, i) => {
          const r = raceRow(d), v = totals.get(r.uid) || {
            uid: r.uid, tag: r.tag, av: r.av, title: r.title,
            placements: [], firsts: 0, tracksCompleted: 0, runs: 0
          };
          v.placements.push(i + 1);
          v.firsts += i === 0 ? 1 : 0;
          v.tracksCompleted++;
          v.runs += r.runs;
          totals.set(r.uid, v);
        });
      }
      return [...totals.values()].map(v => Object.assign(v, {
        averagePlacement: v.placements.reduce((a, b) => a + b, 0) / v.placements.length
      })).sort((a, b) => a.averagePlacement - b.averagePlacement ||
        b.firsts - a.firsts || b.tracksCompleted - a.tracksCompleted ||
        a.tag.localeCompare(b.tag));
    }
  };

  fire('cove:acct', { on: true });

  let first = true;
  A.onAuthStateChanged(auth, u => {
    api.user = u ? { uid: u.uid, uname: nameOf(u) } : null;
    /* a session that was already signed in when the page opened gets one "back again" log a day */
    if (u && !explicit) {
      try { const k = 'cove-resume-' + u.uid, t = new Date().toDateString(); if (localStorage.getItem(k) !== t) { localStorage.setItem(k, t); log(u.uid, 'back again'); } } catch (e) {}
    }
    const how = explicit ? 'explicit' : 'resumed';
    explicit = false;
    if (first) { first = false; resolveReady(api.user); }
    fire('cove:auth', { user: api.user, how });
  });
}
start();
