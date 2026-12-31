/* Shared by the small party games: menu, rooms, waiting room, and the connection.
   One player's browser (the host) runs the match; everyone, the host included, draws the same public state.
   A match against the computer is the same thing with nothing sent. Someone watching gets the state and sends nothing.
   PICK is Party Games (party-games.js): several games on one page. GAME is then whichever one is out, and a room can move from
   one to another. It's null on a page with a single game. */
const PARTY = (() => { try { return parent !== window && parent.COVE_PARTY || window.COVE_PARTY || null; } catch (e) { return null; } })();
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ME = () => { try { const m = PARTY && PARTY.me && PARTY.me(); return m && m.name || ''; } catch (e) { return ''; } };
const app = $('#app'), rnd = (n) => Math.floor(Math.random() * n), pnow = () => performance.now(), sleep = (t) => new Promise((r) => setTimeout(r, t));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lsk = (k) => (PICK && k === 'mute' ? 'party' : GAME.key) + '.' + k, ssk = (k) => (PICK ? 'party' : GAME.key) + '.' + k;
const ls = { get(k, d) { try { const v = localStorage.getItem(lsk(k)); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(lsk(k), JSON.stringify(v)); } catch (e) {} } };
const ss = { get(k) { try { return JSON.parse(sessionStorage.getItem(ssk(k)) || 'null'); } catch (e) { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(ssk(k)) : sessionStorage.setItem(ssk(k), JSON.stringify(v)); } catch (e) {} } };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : /ss$|sh$|ch$/.test(w) ? 'es' : 's');

/* small sounds, made in code */
let AC = null, muted = false;
const ac = () => { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; };
function tone(f, d, type, vol, to, at) { if (muted) return; try { const A = ac(), t = A.currentTime + (at || 0), o = A.createOscillator(), g = A.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(vol || .12, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(A.destination); o.start(t); o.stop(t + d + .02); } catch (e) {} }
function hiss(d, vol, f, at, q) { if (muted) return; try { const A = ac(), n = A.sampleRate * d | 0, b = A.createBuffer(1, n, A.sampleRate), a = b.getChannelData(0), t = A.currentTime + (at || 0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = A.createBufferSource(), g = A.createGain(), k = A.createBiquadFilter(); k.type = 'bandpass'; k.frequency.value = f || 3000; k.Q.value = q || 1; g.gain.value = vol || .15; s.buffer = b; s.connect(k).connect(g).connect(A.destination); s.start(t); } catch (e) {} }

let tstT = 0;
function toast(t) { let e = $('#tst'); if (!e) { e = document.createElement('div'); e.id = 'tst'; e.setAttribute('role', 'status'); document.body.append(e); } e.textContent = t; e.hidden = false; clearTimeout(tstT); tstT = setTimeout(() => { e.hidden = true; }, 2600); }
function shake(el, px) { if (calm || !el || !el.animate) return; const p = px || 5; el.animate([0, 1, 2, 3, 4, 5].map((i) => ({ transform: i === 5 ? 'none' : 'translate(' + (i % 2 ? -p : p) * (1 - i / 6) + 'px,' + (i % 3 - 1) * p * .7 * (1 - i / 6) + 'px)' })), { duration: 300 }); }

/* ---------- the room ---------- */
const R = { scr: 'menu', code: '', id: '', token: '', host: false, local: false, watch: false, name: '', players: [], bots: 0, cfg: {}, opt: {}, ver: -1, seen: {}, st: null, seq: 0, busy: false, fails: 0, cd: 0, hbAt: 0, lastHb: null, pushAt: 0, actAt: 0, heard: {}, rooms: [], msg: '', entering: false, em: {}, emSeen: {}, tally: {}, tallied: 0, want: '', sit: false, votes: {}, last: {}, lastN: 0, champ: '' };
const only = () => /^(Challenge|Tourney match)$/.test(R.name), tourney = () => R.name === 'Tourney match';
const net = (q) => Promise.resolve(PARTY(Object.assign({ g: PICK ? 'pg' : GAME.g, k: R.token }, q))).then((r) => JSON.parse(JSON.stringify(r || {})));
const errText = (e) => { e = String(e || ''); return /signin|noname/.test(e) ? 'Sign in to C0VE to play online.' : /Unknown game/.test(e) ? 'Online play needs the newest C0VE script. Ask the site owner to update it.' : /not found/i.test(e) ? 'That room isn\'t open anymore.' : e && e.length < 70 ? e : 'Couldn\'t connect. Try again.'; };
function status(t) { R.msg = t || ''; const e = $('#stat'); if (e) e.textContent = R.msg; }
/* room settings: each game lists its own; challenges and tourneys always use the first choice */
const optList = () => GAME.opts || [];
const optDef = () => Object.fromEntries(optList().map((o) => [o.k, o.d]));
const optMine = () => Object.fromEntries(optList().map((o) => { const v = ls.get('opt.' + o.k, o.d); return [o.k, o.v.some((x) => x[0] === v) ? v : o.d]; }));
const optNow = () => only() ? optDef() : optMine();
const optRows = () => optList().map((o) => seg('opt.' + o.k, o.l, o.v, optMine()[o.k])).join('');

async function enter(q) {
  if (!PARTY || !ME()) { status('Sign in to C0VE to play online.'); return false; }
  if (R.entering) return false; R.entering = true; R.street = !GAME.g; status(q.op === 'join' ? 'Joining…' : q.op === 'spectate' ? 'Finding the match…' : 'Opening a room…');
  try {
    const r = await net(Object.assign({ k: '' }, q)); if (r.err) { status(errText(r.err)); return false; }
    openRoom(r, q.op === 'spectate'); return true;
  } catch (e) { status(errText(e && e.message)); return false; } finally { R.entering = false; }
}
/* Party Games: put another game on the table. Everyone in the room follows the host */
function swap(gm) { if (!PICK || GAME.g === gm || !PICK.has(gm)) return false; GAME.stop && GAME.stop(); PICK.use(gm); R.st = null; R.emReady = null; if (R.code) { R.scr = 'lobby'; if (!R.watch && GAME.enter) GAME.enter(); } if (R.host) { R.opt = optNow(); R.bots = GAME.bots ? Math.max(0, Math.min(R.bots, GAME.max - R.players.length)) : 0; } return true; }
function change(gm) { if (!R.host || !swap(gm)) return; R.votes = {}; R.cfg = Object.assign({}, R.cfg, { gm }); net({ op: 'cfg', code: R.code, cfg: { pub: R.cfg.pub !== false, gm } }).catch(() => {}); R.cd = 0; go('lobby'); lobbyChanged(); tone(392, .08, 'triangle', .09); tone(587, .12, 'triangle', .09, 0, .08); }
function openRoom(r, watch) {
  const saved = ss.get('live'), mine = !watch && saved && saved.code === r.room.code ? saved : null;
  if (PICK) { const gm = mine && mine.gm || r.room.state && r.room.state.gm || r.room.cfg && r.room.cfg.gm; R.code = ''; if (gm) swap(gm); }
  Object.assign(R, { code: r.room.code, id: r.id, token: r.token || '', local: false, watch: !!watch, name: r.room.name || '', players: r.room.players || [], cfg: r.room.cfg || {}, opt: {}, ver: -1, seen: mine && mine.seen || {}, st: null, fails: 0, cd: 0, bots: 0, lastHb: null, hbAt: pnow(), heard: {}, msg: '', em: {}, emSeen: {}, tally: mine && mine.tally || {}, tallied: 0, want: '', sit: false, votes: {}, last: mine && mine.last || {}, lastN: 0, champ: '' });
  R.host = !watch && !!(R.players.find((p) => p.id === R.id) || {}).host; if (R.host) R.opt = optNow();
  if (!watch) GAME.enter && GAME.enter(mine && mine.mine);
  if (R.host && mine && mine.full) { GAME.restore(mine.full); go('game'); push(); toast('You\'re back in the match.'); }
  else { go('lobby'); if (R.host && R.players.length > 1) lobbyChanged(); }
  sync();
}
function save() { if (!R.code || R.local || R.watch) return; const end = R.st && R.st.over; if (end && (!PICK || only())) { ss.set('live', null); return; } ss.set('live', { code: R.code, gm: GAME.g, seen: R.seen, tally: R.tally, last: R.last, full: R.host && !end && GAME.on() ? GAME.full() : null, mine: GAME.mine ? GAME.mine() : null, at: Date.now() }); }
async function quick() {
  if (!PARTY || !ME()) { status('Sign in to C0VE to play online.'); return; }
  status('Looking for a room…'); let L = [];
  try { const r = await net({ op: 'list' }); L = (r.rooms || []).filter((x) => x.phase === 'lobby' && x.n < x.max && x.host !== ME() && here(x)); } catch (e) {}
  for (const x of L.sort((a, b) => b.n - a.n)) if (await enter({ op: 'join', code: x.code })) return;
  await enter({ op: 'create', cfg: { pub: true, gm: GAME.g } });
}
const here = (x) => !PICK || !GAME.g || !x.cfg || x.cfg.gm === GAME.g;
async function listRooms() {
  if (R.scr !== 'menu' || !PARTY || document.hidden || !ME()) return;
  try { const r = await net({ op: 'list' }); if (r.err) { status(errText(r.err)); return; } R.rooms = r.rooms || []; const e = $('#rooms'); if (e) e.innerHTML = roomRows(); } catch (e) {}
}
const roomRows = () => {
  const L = R.rooms.filter(here), a = L.filter((x) => x.phase === 'lobby' && x.n < x.max), b = L.filter((x) => x.phase === 'game').slice(0, 4), row = (x, w) => '<li><b>' + (PICK && !GAME.g && x.cfg ? esc(PICK.name(x.cfg.gm)) + '<small>' + esc(x.host) + '\'s room</small>' : esc(x.host) + '\'s room') + '</b><span>' + (w ? 'Playing' : x.n + '/' + x.max) + '</span><button class="bt sm" type="button" data-act="' + (w ? 'watch' : 'join') + '" data-code="' + esc(x.code) + '">' + (w ? 'Watch' : 'Join') + '</button></li>';
  return (a.length ? a.map((x) => row(x)).join('') : '<li class="none">' + (PICK && !GAME.g ? 'No open rooms right now.' : 'No open rooms right now. Quick match opens one that others can join.') + '</li>') + b.map((x) => row(x, 1)).join('');
};
setInterval(listRooms, 6000);

async function sync() {
  if (!R.code || R.local || R.busy) return; R.busy = true; const code = R.code, t0 = pnow();
  try {
    const r = await net({ op: 'sync', code, ver: R.ver, seen: R.seen }); if (R.code !== code) return;
    if (r.err) { if (/not found/i.test(r.err)) { gone(R.watch ? 'That match is over.' : 'The host left, so the room closed.'); return; } throw new Error(r.err); }
    const t = pnow(); R.lag = R.lag ? R.lag * .7 + (t - t0) * .3 : t - t0; if (R.fails) { R.hbAt = t; Object.keys(R.heard).forEach((k) => { R.heard[k] = t; }); } R.fails = 0;
    if (r.room) { R.ver = r.ver; const was = R.players.length; R.players = r.room.players || []; R.cfg = r.room.cfg || R.cfg; R.name = r.room.name || R.name;
      if (!R.watch && !R.players.some((p) => p.id === R.id)) { gone('You left the room.'); return; }
      if (R.host) { if (was !== R.players.length) { if (R.scr === 'lobby') { if (R.players.length > was) { tone(520, .1, 'triangle', .1); tone(700, .14, 'triangle', .1, 0, .09); } lobbyChanged(); } else GAME.hostRoster && GAME.hostRoster(); } }
      else { const s = r.room.state; if (s) { if (s.gm) swap(s.gm); if (s.hb !== R.lastHb) { R.lastHb = s.hb; R.hbAt = pnow(); } R.st = s; if (s.sid) { sitting(s); if (R.scr !== 'game') go('game'); show(s); save(); } else { R.sit = false; R.bots = s.bots | 0; R.cd = s.cd | 0; R.opt = s.opt || {}; R.votes = s.vt || {}; R.tally = s.tl || {}; if (R.scr === 'lobby') draw(); else if (R.scr === 'game' && !R.watch) go('lobby'); } } else if (R.scr === 'lobby') draw(); } }
    if (R.host && r.acts) { let any = false; r.acts.sort((a, b) => a.s - b.s).forEach((a) => { if (a.s <= (R.seen[a.id] || 0)) return; R.seen[a.id] = a.s; R.heard[a.id] = pnow(); any = true; if (a.w !== 'p') hostGot(a.id, String(a.w)); }); if (any) save(); }
  } catch (e) { if (R.code === code && ++R.fails === 4) toast('Connection trouble. Trying again…'); }
  finally { R.busy = false; }
}
(function loop() { sync(); setTimeout(loop, !R.code || R.local ? 1200 : document.hidden ? 1500 : R.watch ? 1100 : R.scr === 'game' && GAME.fast() ? 420 : 950); })();
/* what a player sent, on the host's side. Quick phrases and rematches work the same in every game */
function hostGot(id, w) {
  if (/^e:\d$/.test(w)) { const last = R.em[id]; if (last && pnow() - last[2] < 1500) return; R.em[id] = [+w[2], (last ? last[1] : 0) + 1, pnow()]; push(); return; }
  if (/^v:\w+$/.test(w)) { if (PICK && PICK.has(w.slice(2)) && R.scr === 'lobby') { R.votes[id] = w.slice(2); draw(); push(); } return; }
  if (w === 'again') { const s = R.st, p = s && s.over && s.ps.find((x) => x.id === id); if (p) { R.want = p.n; const b = $('[data-act=again]'); if (b) { b.textContent = p.n + ' wants a rematch: go'; b.classList.add('hot'); } tone(620, .12, 'triangle', .1); } return; }
  GAME.hostAct(id, w);
}
async function act(w) {
  if (R.watch) return; if (R.local || R.host) { hostGot(R.id, w); return; }
  const q = { op: 'act', code: R.code, w, s: (R.seq = Math.max(Date.now(), R.seq + 1)) }; R.actAt = pnow();
  for (let i = 0; i < 5 && R.code === q.code; i++) { try { const r = await net(q); if (!r.err || /not/i.test(r.err)) return; } catch (e) {} if (w === 'p') return; await sleep(500 * (i + 1)); }
}
/* in a room with more people than seats, the ones without a seat look on */
function sitting(s) { R.sit = !R.local && !R.watch && !s.ps.some((p) => p.id === R.id); const e = $('#wt'); if (e) { e.hidden = !R.watch && !R.sit; e.textContent = R.sit ? 'Sitting out' : 'Watching'; } }
/* draw a state, then whatever people said */
function show(s) {
  sitting(s);
  GAME.view(s);
  Object.entries(s.em || {}).forEach(([id, e]) => { const was = R.emSeen[id]; R.emSeen[id] = e[1]; if (was === e[1] || (was == null && R.emReady !== s.sid)) return; const at = $('[data-pid="' + id + '"]'); if (!at) { const p = R.players.find((q) => q.id === id); if (p && PHRASES[e[0]]) toast(p.n + ': ' + PHRASES[e[0]]); return; } const old = at.querySelector('.say'); if (old) old.remove(); const b = document.createElement('span'); b.className = 'say'; b.textContent = PHRASES[e[0]] || ''; at.append(b); tone(880, .05, 'triangle', .06); setTimeout(() => b.remove(), 3200); });
  R.emReady = s.sid;
}
const PHRASES = ['Good luck', 'Nice one', 'Close!', 'No way', 'Run it back', 'Good game'];
const sayBtn = () => R.local || R.watch ? '' : '<span class="sayw"><button class="bt sm" type="button" data-act="say" aria-expanded="false">Say</button><span class="saym" hidden>' + PHRASES.map((p, i) => '<button type="button" data-act="em" data-i="' + i + '">' + p + '</button>').join('') + '</span></span>';
/* the host sends what everyone may see */
async function push() {
  const s = GAME.on() ? GAME.snap()  : { sid: 0, bots: R.bots, cd: R.cd, opt: R.opt }; if (PICK) { s.gm = GAME.g; if (!s.sid) { s.vt = R.votes; s.tl = R.tally; } } s.hb = Math.round(pnow()); R.pushAt = pnow();
  if (s.sid) {
    if (s.over && R.tallied !== s.sid) { R.tallied = s.sid; const w = GAME.won(s); if (w) { R.tally[w] = (R.tally[w] | 0) + 1; R.champ = w; } } if (s.over && PICK && !R.local && R.players.length > GAME.max) s.nx = lineup().map((p) => p.n);
    s.tl = R.tally; s.em = Object.fromEntries(Object.entries(R.em).map(([k, v]) => [k, v.slice(0, 2)])); R.st = s; show(s);
  }
  if (R.local || !R.code) return; save();
  R.pend = { op: 'st', code: R.code, phase: s.sid && !s.over ? 'game' : 'lobby', state: s }; if (R.pushing) return; R.pushing = true; let tries = 0;
  while (R.pend) { const q = R.pend; R.pend = null; try { const r = await net(q); if (r.err) throw new Error(r.err); tries = 0; } catch (e) { if (!R.pend && R.code === q.code && ++tries < 6) { await sleep(600 * tries); if (!R.pend) R.pend = q; } } }
  R.pushing = false;
}
/* once a second: check in, count down, notice who's gone (45 seconds without a word) */
const AWAY = 45000;
setInterval(() => {
  if (R.local) { GAME.on() && GAME.hostTick && GAME.hostTick(); return; } if (!R.code) return; const t = pnow();
  if (R.watch) { if (R.scr === 'game' && t - R.hbAt > AWAY && !R.fails && !(R.st && R.st.over)) gone('That match stopped.'); return; }
  if (R.host) {
    if (R.scr === 'lobby') { if (R.cd > 0) { R.cd--; if (!R.cd) { start(); return; } if (R.cd < 4) tone(440, .06, 'triangle', .07); draw(); push(); } else if (t - R.pushAt > 8000) push(); }
    else { GAME.hostTick && GAME.hostTick(); if (t - R.pushAt > 7000) push(); R.players.forEach((p) => { if (p.id !== R.id && !p.bot) { R.heard[p.id] = R.heard[p.id] || t; if (t - R.heard[p.id] > AWAY && !R.fails) GAME.hostAway && GAME.hostAway(p.id); } }); }
  } else { if (t - R.actAt > 6000) act('p'); if (R.scr === 'game' && t - R.hbAt > AWAY && !R.fails) gone('The host stopped responding.'); }
}, 1000);
function gone(why) { const c = R.code; R.code = ''; ss.set('live', null); if (!R.watch && R.scr === 'game' && GAME.hostGone && GAME.hostGone()) { show(R.st); return; } if (c) R.msg = why; home(why); }
function lobbyChanged() {
  const n = R.players.length;
  if (only()) { if (n >= 2) start(); else draw(); return; }
  if (R.cfg.pub !== false && n >= (GAME.min || 2)) R.cd = n >= GAME.max ? 3 : R.cd > 0 ? Math.max(R.cd, 6) : GAME.wait || 12; else R.cd = 0;
  if (GAME.max === 2 && n === 2 && (!PICK || R.cfg.pub !== false && !Object.keys(R.tally).length)) { start(); return; } draw(); push();
}
/* who gets a seat. With more people than seats the last winner stays on and the longest wait goes first */
function lineup() { const L = R.players; if (L.length <= GAME.max) return L.slice(); const t = pnow(), v = (p) => (p.id === R.champ ? -1 : R.last[p.id] | 0) + (p.id !== R.id && t - (R.heard[p.id] || t) > AWAY ? 1e6 : 0); return L.map((p, i) => [v(p), i, p]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, GAME.max).sort((a, b) => a[1] - b[1]).map((x) => x[2]); }
function start() {
  if (!R.host) return; const ps = lineup().map((p) => ({ id: p.id, n: p.n })); if (ps.length + R.bots < (GAME.min || 2)) { toast('Wait for one more player, or add a computer player.'); return; }
  R.lastN = Math.max(0, ...Object.values(R.last)) + 1; ps.forEach((p) => { R.last[p.id] = R.lastN; }); R.votes = {}; R.cd = 0; R.want = ''; if (!R.local || !Object.keys(R.opt).length) R.opt = optNow(); R.players.forEach((p) => { R.heard[p.id] = pnow(); });
  for (let i = 0; i < R.bots && ps.length < GAME.max; i++) ps.push({ id: 'b' + i, n: botName(i), bot: 1 });
  go('game'); GAME.hostStart(ps); push();
}
const botName = (i) => (GAME.botNames && GAME.botNames(i)) || BOT_NAMES[i];
const BOT_NAMES = ['Rail', 'Token', 'Marker', 'Primer', 'Express', 'Stencil', 'Chalk'];
function localGame(bots, opt) { const same = R.local; R.code = ''; Object.assign(R, { local: true, watch: false, host: true, id: 'me', name: '', players: [{ id: 'me', n: ME() || 'You' }], bots, st: null, opt: Object.assign(optMine(), opt), em: {} }); if (!same) R.tally = {}; GAME.enter && GAME.enter(); start(); }
function leave() { const c = R.code; if (c && !R.watch) net({ op: 'leave', code: c }).catch(() => {}); R.code = ''; if (!R.watch) ss.set('live', null); GAME.stop && GAME.stop(); home(); }
function home(msg) { R.local = false; R.host = false; R.watch = false; R.sit = false; if (PICK && R.street) PICK.use(''); R.st = null; R.tally = {}; GAME.stop && GAME.stop(); go('menu'); status(msg || ''); listRooms(); }
/* your record on this computer: online and against the computer. [wins, losses, streak, best streak] */
const rec = (k) => ls.get('rec.' + k, [0, 0, 0, 0]);
const recLine = () => { const o = rec('on'), b = rec('bot'), t = (r, n) => r[0] + r[1] ? n + ' ' + r[0] + '-' + r[1] + (r[2] > 1 ? ', ' + r[2] + ' in a row' : r[3] > 1 ? ', best run ' + r[3] : '') : ''; return [t(o, 'Online'), t(b, 'Computer')].filter(Boolean).join('. '); };
/* tells C0VE how a match ended. humans = real players in it */
function report(o) {
  const k = o.mode === 'online' ? 'on' : 'bot', r = rec(k); if (o.res === 'win') { r[0]++; r[2]++; r[3] = Math.max(r[3], r[2]); } else { r[1]++; r[2] = 0; } ls.set('rec.' + k, r);
  try { if (parent !== window) parent.postMessage(Object.assign({ type: 'cove:result', max: 1 }, PICK ? { gm: GAME.g } : null, o), '/'); } catch (e) {}
}
window.coveBusy = () => R.code && !R.watch && R.scr === 'game' && R.st && !R.st.over ? 'You\'re in an online match. Leave it?' : null;

/* ---------- screens ---------- */
function go(s) { const was = R.scr; R.scr = s; document.body.dataset.scr = s; if (s === 'game') { if (was !== 'game') { app.innerHTML = GAME.html(); GAME.mount && GAME.mount(); } } else draw(); }
const seg = (id, label, list, val) => '<div class="row"><span class="lb">' + label + '</span><span class="seg" role="group" aria-label="' + label + '">' + list.map(([v, t]) => '<button type="button" data-seg="' + id + '" data-v="' + v + '" aria-pressed="' + (String(v) === String(val)) + '">' + t + '</button>').join('') + '</span></div>';
function draw() {
  if (R.scr === 'menu' && PICK && !GAME.g) PICK.home(); else if (R.scr === 'menu') {
    const rl = recLine();
    const online = (PARTY ? '<section class="panel"><h2>Play online</h2><div class="row"><button class="bt go" type="button" data-act="quick">Quick match</button><button class="bt" type="button" data-act="priv">Private room</button></div><form class="code" id="cf"><input id="ci" maxlength="6" placeholder="Room code" aria-label="Room code" autocomplete="off" spellcheck="false"><button class="bt" type="submit">Join</button></form><ul class="rooms" id="rooms">' + roomRows() + '</ul><p class="stat" id="stat" role="status">' + esc(R.msg || (ME() ? '' : 'Sign in to C0VE to play online.')) + '</p></section>' : '');
    const solo = '<section class="panel solo"><h2>' + (GAME.soloName || 'Play the computer') + '</h2>' + GAME.solo() + '</section>';
    app.innerHTML = '<div class="menu"><div class="mm">' + (PICK ? '<button class="bt sm allg" type="button" data-act="all">All games</button>' : '') + '<h1>' + GAME.logo + '</h1><p class="tag">' + GAME.tag + '</p>'
      + (GAME.soloFirst ? solo + online : online + solo)
      + '<p class="foot"><button class="bt sm" type="button" data-act="how">How to play</button>' + (rl ? '<span>' + rl + '</span>' : '') + '</p></div><div class="art" aria-hidden="true">' + GAME.art() + '</div></div>';
    GAME.menu && GAME.menu();
  } else if (R.scr === 'lobby' && PICK && !only() && !R.watch) PICK.lobby(); else if (R.scr === 'lobby') {
    let h = ''; for (let i = 0; i < GAME.max; i++) { const p = R.players[i], b = i - R.players.length; h += p ? '<li><i class="bl" style="--k:' + i + '">' + esc(p.n[0].toUpperCase()) + '</i>' + esc(p.n) + '<small>' + (p.id === R.id ? 'You' : '') + (p.host ? (p.id === R.id ? ', host' : 'Host') : '') + '</small></li>' : b < R.bots ? '<li><i class="bl" style="--k:' + i + '">' + botName(b)[0] + '</i>' + botName(b) + '<small>Computer</small></li>' : i < Math.max(4, R.players.length + R.bots + 1) && i < (only() ? 2 : GAME.max) ? '<li class="open">Open seat</li>' : ''; }
    const set = only() || R.watch ? '' : R.host ? optRows() : optList().map((o) => { const x = o.v.find((q) => q[0] === R.opt[o.k]); return x ? '<div class="row"><span class="lb">' + o.l + '</span><b>' + x[1] + '</b></div>' : ''; }).join('');
    app.innerHTML = '<div class="lob"><h1>' + (R.watch ? 'Watching' : only() ? R.name : 'Waiting room') + '</h1>' + (R.watch ? '<p>The match hasn\'t started yet. It shows up here when it does.</p>' : only() ? '<p>The match starts as soon as you\'re both here.</p>' : '<p>Room code <span class="big">' + esc(R.code) + '</span></p><p class="net">' + (R.cfg.pub === false ? 'Private: only people with the code can join.' : 'Public: anyone can join from the menu.') + '</p>')
      + '<ul>' + h + '</ul>' + (set ? '<div class="opts">' + set + '</div>' : '') + '<p class="stat" role="status">' + (R.cd ? '<b class="dep">Starting in ' + R.cd + '</b>' : R.host || R.watch ? '' : 'Waiting for the host to start.') + '</p><div class="row">'
      + (R.host && !only() ? '<button class="bt go" type="button" data-act="start"' + (R.players.length + R.bots < 2 ? ' disabled' : '') + '>Start</button>' + (GAME.bots ? '<button class="bt" type="button" data-act="bot"' + (R.players.length + R.bots >= GAME.max ? ' disabled' : '') + '>Add computer</button>' + (R.bots ? '<button class="bt" type="button" data-act="unbot">Remove one</button>' : '') : '') : '') + '<button class="bt" type="button" data-act="leave">Leave</button></div></div>';
  }
}
function how() { const d = document.createElement('div'); d.className = 'how'; d.innerHTML = '<div role="dialog" aria-label="How to play"><h2>How to play</h2>' + GAME.how + '<button class="bt go" type="button">Got it</button></div>'; d.onclick = (e) => { if (e.target === d || e.target.closest('button')) d.remove(); }; document.body.append(d); d.querySelector('button').focus({ preventScroll: true }); }
document.addEventListener('click', (e) => {
  const s = e.target.closest('[data-seg]'); if (s) { const k = s.dataset.seg, v = s.dataset.v; if (k.startsWith('opt.')) { const o = optList().find((x) => x.k === k.slice(4)), x = o.v.find((q) => String(q[0]) === v); ls.set(k, x[0]); if (R.host && R.scr === 'lobby') { R.opt = optNow(); push(); } } else GAME.set(k, v); tone(300, .03, 'square', .03); $$('[data-seg="' + k + '"]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)); return; }
  if (!e.target.closest('.sayw')) $$('.saym').forEach((m) => { m.hidden = true; });
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const a = b.dataset.act;
  if (a === 'quick') quick(); else if (a === 'priv') enter({ op: 'create', cfg: { pub: false, gm: GAME.g || PICK && PICK.first } });
  else if (a === 'join') enter({ op: 'join', code: b.dataset.code }); else if (a === 'watch') enter({ op: 'spectate', code: b.dataset.code }); else if (a === 'how') how(); else if (a === 'start') start();
  else if (a === 'bot') { R.bots++; draw(); push(); } else if (a === 'unbot') { R.bots--; draw(); push(); }
  else if (a === 'say') { const m = b.nextElementSibling; m.hidden = !m.hidden; b.setAttribute('aria-expanded', !m.hidden); }
  else if (a === 'em') { b.parentElement.hidden = true; act('e:' + b.dataset.i); }
  else if (a === 'leave') { if (R.code && !R.watch && R.scr === 'game' && R.st && !R.st.over && b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Leave the match?'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Leave'; }, 3000); return; } leave(); }
  else if (a === 'again') { if (R.host) start2(); else { act('again'); b.disabled = true; b.textContent = 'Waiting for the host'; } }
  else if (a === 'lob') { if (R.host && R.code) { GAME.stop(); R.st = null; go('lobby'); push(); } }
  else if (a === 'all' || a === 'game') PICK.open(a === 'all' ? '' : b.dataset.gm);
  else if (a === 'gm') { if (R.host) change(b.dataset.gm); else { act('v:' + b.dataset.gm); R.votes[R.id] = b.dataset.gm; draw(); } }
  else if (a === 'mute') { muted = !muted; ls.set('mute', muted); b.textContent = muted ? 'Sound off' : 'Sound on'; }
  else GAME.click && GAME.click(a, b);
});
function start2() { const n = R.players.length + (R.local || !only() ? R.bots : 0); if (n < (GAME.min || 2)) { R.code ? go('lobby') : home(); if (R.code) { GAME.stop(); push(); } return; } start(); }
document.addEventListener('submit', (e) => { if (e.target.id === 'cf') { e.preventDefault(); const c = $('#ci').value.trim(); if (c) enter({ op: 'join', code: c }); } });
const endBtns = () => R.watch ? '<button class="bt" type="button" data-act="leave">Stop watching</button>' : R.sit && !R.host ? '<p>Hang on, the next round is coming.</p><button class="bt" type="button" data-act="leave">Leave</button>' : (tourney() ? '<p>Go back to C0VE. Your next match opens from there.</p>' : '<button class="bt go' + (R.want ? ' hot' : '') + '" type="button" data-act="again">' + (R.host ? R.want ? esc(R.want) + ' wants a rematch: go' : 'Play again' : 'Rematch') + '</button>') + (PICK && R.host && !R.local && !only() ? '<button class="bt" type="button" data-act="lob">Another game</button>' : '') + '<button class="bt" type="button" data-act="leave">Leave</button>';
/* how many each player has won since the room opened */
const tallyLine = (s) => { const t = s.tl || {}, n = Object.values(t).reduce((a, b) => a + b, 0), L = s.ps.concat(PICK && !R.local ? R.players.filter((p) => !s.ps.some((q) => q.id === p.id)) : []); return (n > 1 ? '<p class="tally">' + L.map((p) => '<span>' + esc(p.n) + ' <b>' + (t[p.id] | 0) + '</b></span>').join('') + '</p>' : '') + (Array.isArray(s.nx) ? '<p class="tally">Up next: ' + s.nx.map(esc).join(', ') + '</p>' : ''); };
const soundBtn = () => '<button class="bt sm" type="button" data-act="mute">' + (muted ? 'Sound off' : 'Sound on') + '</button>';
const hud = (left, right) => '<div class="hud">' + left + '<span class="sp"></span>' + '<b class="wtch" id="wt"' + (R.watch || R.sit ? '' : ' hidden') + '>' + (R.sit ? 'Sitting out' : 'Watching') + '</b>' + (right || '') + sayBtn() + soundBtn() + '<button class="bt sm" type="button" data-act="leave">' + (R.watch ? 'Stop' : 'Leave') + '</button></div>';
function boot() { muted = !!ls.get('mute', false); document.body.dataset.scr = 'menu'; draw(); listRooms(); const l = ss.get('live'); if (l && l.code && Date.now() - l.at < 90000 && PARTY) enter({ op: 'join', code: l.code }); }
