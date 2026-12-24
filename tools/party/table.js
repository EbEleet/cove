/* ---------- Shared by the table games (Bones, Turf, Four Cans, No Cap): seats, turns, clocks and secret hands ----------
   A game is TABLE plus its own rules. On the host, H is the whole match. H.n goes up with everything that happens, so a move
   made on an old state is ignored. H.ph is 'play', or something else while everyone looks at a result (then round() runs at H.wait). */
let SC = ['#d8432c', '#2b6cc4', '#dc9a12', '#2f8f57', '#8a4fb5', '#17171a'], H = null, TURN = 25000;
const D = { key: '', sid: 0, done: 0, n: -1, s: null, me: -1, busy: false };
const mix = (s, n) => { let h = 2166136261; for (const ch of s + '|' + n) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; };
/* hands travel scrambled with a key only that player and the host have, so nobody can peek */
const lock = (hand, key, n) => hand.map((c, i) => (c + mix(key, n + ':' + i)) % 97).join('.'), unlock = (t, key, n) => t ? t.split('.').map((v, i) => ((+v - mix(key, n + ':' + i) % 97) % 97 + 97) % 97) : [];
const my = () => !!D.s && !D.wt && !D.s.over && D.s.ph === 'play' && D.s.turn === D.me && !D.busy;
const who = (s, i) => i === D.me && !D.wt ? 'You' : s.ps[i].n, vb = (i, a, b) => i === D.me && !D.wt ? a : b;
const TABLE = {
  bots: true, max: 4, wait: 14, secret: 0, lv: 1, foes: 1, keys: {},
  set(k, v) { this[k] = +v; ls.set(k, +v); },
  solo() { this.lv = +ls.get('lv', 1); this.foes = Math.min(this.max - 1, +ls.get('foes', Math.min(2, this.max - 1))); return (this.max > 2 ? seg('foes', 'Opponents', [1, 2, 3, 4, 5].slice(0, this.max - 1).map((n) => [n, n]), this.foes) : '') + seg('lv', 'They play', [[0, 'Easy'], [1, 'Normal'], [2, 'Sharp']], this.lv) + optRows() + '<button class="bt go" type="button" data-act="solo">' + (this.goText || 'Play') + '</button>'; },
  enter(mine) { D.key = mine && mine.key || Math.random().toString(36).slice(2, 12); D.done = mine && mine.done || 0; D.s = null; D.sid = 0; if (this.secret && !R.host) act('k:' + D.key); },
  mine: () => ({ key: D.key, done: D.done }),
  on: () => !!H, full: () => H, restore(o) { H = o; H.at = pnow(); H.think = -1; if (H.ph !== 'play') H.wait = pnow() + 2500; },
  stop() { H = null; D.s = null; this.clean && this.clean(); }, fast: () => true, won: (s) => s.ps[s.over.rank[0]].id,
  /* the host's side */
  deal(ps, o) { const keys = H && H.keys || this.keys || {}; keys[R.id] = D.key; H = Object.assign({ sid: Date.now(), ps, turn: 0, n: 1, at: pnow(), over: null, gone: {}, think: -1, log: null, keys, ph: 'play', wait: 0 }, o); },
  level() { return R.local ? this.lv : 1; },
  alive: (i) => !H.gone[i],
  after(i) { let t = i; for (let q = 0; q < H.ps.length; q++) { t = (t + 1) % H.ps.length; if (this.alive(t)) return t; } return i; },
  hostAct(id, w) {
    if (w.startsWith('k:')) { this.keys[id] = w.slice(2, 40); if (H) { H.keys[id] = this.keys[id]; push(); } return; }
    if (!H) return; const i = H.ps.findIndex((p) => p.id === id); if (i < 0 || H.over || H.gone[i]) return;
    if (w === 'go') { if (R.local && H.ph !== 'play') { H.wait = 0; this.hostTick(); } return; }
    const a = w.split(':'); if (+a[1] === H.n && H.ph === 'play' && H.turn === i) this.got(i, a);
  },
  /* something happened: everyone hears about it, and the next computer player starts thinking */
  moved(turn) { if (turn != null) H.turn = turn; H.n++; H.at = pnow(); push(); this.bot(); },
  bot(extra) {
    if (!H || H.over || H.ph !== 'play' || !H.ps[H.turn].bot || H.think === H.n) return; const n = H.think = H.n, sid = H.sid;
    setTimeout(() => { if (H && H.sid === sid && H.n === n && !H.over && H.ph === 'play') this.think(H.turn); }, (extra || 0) + Math.max(0, H.at - pnow()) + (this.pace || 900) + rnd(700));
  },
  hostTick() {
    if (!H || H.over) return; if (H.ph !== 'play') { if (pnow() > H.wait) this.round(); return; }
    this.bot(); if (this.tick) this.tick(); if (H && !H.over && H.ph === 'play' && pnow() - H.at > TURN + 2500 && !H.ps[H.turn].bot) this.late(H.turn);
  },
  finish(rank, why) { H.over = { rank, why: why || '' }; H.n++; push(); },
  order: (v) => H.ps.map((_, i) => i).sort((a, b) => (H.gone[a] ? 1 : 0) - (H.gone[b] ? 1 : 0) || v(b) - v(a)),
  out(i) {
    if (!H || H.over || i < 0 || H.gone[i]) return; const turn = H.turn === i; H.gone[i] = 1; const left = H.ps.map((_, k) => k).filter((k) => !H.gone[k]);
    if (left.length < 2 || left.every((k) => H.ps[k].bot)) { this.finish(this.order((k) => this.value(k)), 'left'); return; }
    H.log = { i, t: 'Left' }; if (this.dropped) this.dropped(i, turn); if (H.over) return; if (H.ph === 'play' && turn) this.moved(this.after(i)); else { H.n++; push(); this.bot(); }
  },
  hostRoster() { if (H) H.ps.forEach((p, i) => { if (!p.bot && !R.players.some((q) => q.id === p.id)) this.out(i); }); }, hostAway(id) { if (H) this.out(H.ps.findIndex((p) => p.id === id)); },
  hostGone() { const s = R.st; if (!s || s.over || s.ps.length !== 2) return false; const i = s.ps.findIndex((p) => p.id === R.id); if (i < 0) return false; s.over = { rank: [i, 1 - i], why: 'left' }; s.n++; return true; },
  snap() { const h = H; return Object.assign({ sid: h.sid, ps: h.ps.map((p, i) => ({ id: p.id, n: p.n, bot: p.bot, gone: h.gone[i] })), turn: h.turn, n: h.n, ph: h.ph, log: h.log, over: h.over, el: Math.round((pnow() - h.at) / 1000) }, this.secret ? { h: h.ps.map((p, i) => p.bot || !h.h ? '' : lock(h.h[i], h.keys[p.id] || String(h.sid), h.n)), k: h.ps.map((p) => h.keys[p.id] ? 1 : 0) } : null, this.pub()); },
  /* everyone's side */
  mount() { D.s = null; },
  view(s) {
    let me = s.ps.findIndex((p) => p.id === R.id); D.wt = me < 0; if (D.wt) { if (!R.watch && !R.sit) return; me = 0; }
    const P = D.s && D.s.sid === s.sid ? D.s : null, fresh = !P, isNew = fresh || s.n !== D.n; D.s = s; D.me = me; D.at = pnow() - s.el * 1000;
    if (fresh) { D.sid = s.sid; $('#over').innerHTML = ''; const f = $('.flash'); if (f) f.remove(); this.fresh && this.fresh(s); }
    if (this.secret) { if (!D.wt && !s.k[me] && !R.host && pnow() - (D.kAt || 0) > 4000) { D.kAt = pnow(); act('k:' + D.key); } D.hand = D.wt || !s.h ? [] : unlock(s.h[me], s.k[me] ? D.key : String(s.sid), s.n); }
    if (isNew) { D.n = s.n; D.busy = false; }
    this.paint(s, P, isNew);
    if (isNew && my() && !(P && P.turn === me && P.ph === 'play')) [660, 523].forEach((f, i) => tone(f, .3, 'sine', .09, 0, .3 + i * .17));
    if (s.over && D.done !== s.sid) {
      D.done = s.sid; const hum = s.ps.filter((p) => !p.bot).length, pl = s.over.rank.indexOf(me) + 1, w = pl === 1;
      if (!D.wt) { w ? [392, 494, 587, 784].forEach((f, i) => tone(f, .4, 'triangle', .13, 0, .35 + i * .13)) : tone(220, .7, 'triangle', .12, 98, .35); report({ mode: hum > 1 ? 'online' : 'bot', score: w ? 1 : 0, res: w ? 'win' : 'loss', place: pl, players: s.ps.length, humans: hum }); }
      const sid = s.sid; setTimeout(() => { if (D.s && D.s.sid === sid) endCard(D.s); }, s.over.why === 'left' ? 300 : this.endWait || 1100);
    } else if (s.over && fresh) endCard(s);
  }
};
/* a move goes out once; the table waits for the answer */
const send = (w) => { if (!my()) return false; D.busy = true; act(w.replace(/^(\w+)/, '$1:' + D.s.n)); setTimeout(() => { if (D.busy && D.s && R.scr === 'game') { D.busy = false; GAME.paint(D.s, D.s, false); } }, 6000); return true; };
/* who's playing: a dot with their letter and the clock around it, their name, and a line from the game */
function seatRow(s, line, extra) {
  const el = $('#seats'), n = s.ps.length; if (!el) return;
  el.innerHTML = Array.from({ length: n }, (_, k) => { const i = D.wt ? k : (D.me + k) % n, p = s.ps[i], on = s.turn === i && !s.over && s.ph === 'play'; return '<div class="seat' + (on ? ' on' : '') + (p.gone ? ' gone' : '') + '" data-i="' + i + '" data-pid="' + esc(p.id) + '" style="--k:' + SC[i % SC.length] + '"><span class="rnd"><svg viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="19" fill="' + SC[i % SC.length] + '"/>' + (on ? '<circle class="tm" cx="23" cy="23" r="21.500" fill="none" stroke="currentColor" stroke-width="3" pathLength="100" stroke-dasharray="100" transform="rotate(-90 23 23)"/>' : '') + '</svg><b>' + esc(p.n[0].toUpperCase()) + '</b></span><span class="nm">' + esc(p.n) + (i === D.me && !D.wt && p.n !== 'You' ? ' (you)' : '') + '</span><span class="ln">' + (p.gone ? 'Left' : line(i)) + '</span>' + (extra ? extra(i) : '') + '</div>'; }).join('');
  const rc = $('#rc'); if (rc) rc.textContent = R.code && !only() && !R.watch ? 'Room ' + R.code : '';
}
function flash(t, sub, cls) { const m = $('#mid'); if (!m) return; $$('.flash').forEach((e) => e.remove()); const e = document.createElement('div'); e.className = 'flash ' + (cls || ''); e.innerHTML = '<b>' + esc(t) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : ''); m.append(e); setTimeout(() => e.remove(), 1500); }
function endCard(s) {
  const b = $('#over'); if (!s || !s.over || !b) return; const r = s.over.rank, pl = r.indexOf(D.me) + 1;
  b.innerHTML = '<div class="end"><div role="dialog" aria-label="Game over"><h2>' + (pl === 1 && !D.wt ? 'You win' : esc(s.ps[r[0]].n) + ' wins') + '</h2><div class="bd">' + (s.over.why === 'left' ? '<p>Everyone else left.</p>' : '') + '<ol>' + r.map((i, k) => '<li><i style="background:' + SC[i % SC.length] + '">' + (k + 1) + '</i>' + esc(s.ps[i].n) + '<small>' + (s.ps[i].gone ? 'Left' : GAME.tally(s, i, k)) + '</small></li>').join('') + '</ol>' + tallyLine(s) + '<div class="row">' + endBtns() + '</div></div></div></div>';
}
const nextBtn = () => R.local ? '<button class="bt go" type="button" data-act="go">Next round</button>' : '<p class="net">The next round starts in a moment.</p>';
/* the clock, for whoever's turn it is */
setInterval(() => { const s = D.s; if (!s || s.over || s.ph !== 'play') return; const left = Math.max(0, Math.min(1, 1 - (pnow() - D.at) / TURN)), t = $('.tm'), n = Math.ceil(left * TURN / 1000); if (t) t.setAttribute('stroke-dashoffset', 100 - left * 100); if (my() && n < 7 && n > 0 && D.tick !== s.n + ':' + n) { D.tick = s.n + ':' + n; tone(420, .04, 'square', .04); } }, 300);
let rsT = 0; addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { if (D.s && R.scr === 'game') { GAME.sized && GAME.sized(); GAME.paint(D.s, D.s, false); } }, 80); });
/* shapes drawn in an SVG work with the keyboard like buttons do */
addEventListener('keydown', (e) => { const b = e.target; if ((e.key === 'Enter' || e.key === ' ') && b instanceof SVGElement && b.dataset.act) { e.preventDefault(); b.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
