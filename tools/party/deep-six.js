/* ---------- Deep Six: find and sink the other fleet ---------- */
const SUBS = [['Leviathan', 5], ['Kraken', 4], ['Marlin', 3], ['Stingray', 3], ['Minnow', 2]];
const cellsOf = (s) => Array.from({ length: s.l }, (_, i) => s.c + i * (s.d ? 10 : 1));
const fits = (s) => s.c >= 0 && (s.d ? Math.floor(s.c / 10) + s.l <= 10 : s.c % 10 + s.l <= 10);
const clash = (all, s, skip) => { const m = new Set(); all.forEach((o, i) => { if (i !== skip) cellsOf(o).forEach((c) => m.add(c)); }); return cellsOf(s).some((c) => m.has(c)); };
function randomFleet() { const f = []; SUBS.forEach(([, l]) => { let s; do { s = { c: rnd(100), d: rnd(2), l }; } while (!fits(s) || clash(f, s, -1)); f.push(s); }); return f; }
const enc = (f) => f.map((s) => String(s.c).padStart(2, '0') + s.d).join('');
function dec(t) { if (!/^\d{15}$/.test(t)) return null; const f = SUBS.map(([, l], i) => ({ c: +t.substr(i * 3, 2), d: +t[i * 3 + 2] ? 1 : 0, l })); return f.every((s, i) => fits(s) && !clash(f, s, i)) ? f : null; }
const at = (x, y) => x < 0 || y < 0 || x > 9 || y > 9 ? -1 : y * 10 + x, X = (c) => c % 10, Y = (c) => Math.floor(c / 10), NAME = (c) => 'ABCDEFGHIJ'[X(c)] + (Y(c) + 1);
const plus = (c) => [c, at(X(c), Y(c) - 1), at(X(c) - 1, Y(c)), at(X(c) + 1, Y(c)), at(X(c), Y(c) + 1)].filter((x) => x >= 0), box9 = (c) => { const o = []; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) o.push(at(X(c) + x, Y(c) + y)); return o.filter((v) => v >= 0); }, lane = (c, d) => Array.from({ length: 10 }, (_, i) => d ? i * 10 + X(c) : Y(c) * 10 + i);
const CAPS = [['Cadet', 'Mostly guessing'], ['Ensign', 'Follows up on hits'], ['Lieutenant', 'Uses depth charges'], ['Commander', 'Reads the whole chart'], ['Admiral', 'Hides well, rarely misses']];
const D = { fleet: null, ready: false, tool: '', cur: 45, drag: null, sid: 0, done: 0, vis: [0, 0], q: [], aim: [] };   /* what only this player knows, and what's on screen */
let H = null;   /* the host's match */
const GAME = {
  g: 'bs', key: 'deepsix', max: 2, bots: false, logo: 'Deep Six', tag: 'Hide five submarines on the chart. Find theirs before they find yours.', lvl: 0,
  opts: [{ k: 'mode', l: 'Rules', d: 'full', v: [['full', 'Full arsenal'], ['salvo', 'Salvo'], ['plain', 'Just shots']] }, { k: 'sec', l: 'Shot clock', d: 40, v: [[40, '40 seconds'], [15, '15 seconds']] }],
  how: '<ul><li>Drag your five submarines into place. Tap one to turn it.</li><li>Take turns firing at a square. A hit gets you another go.</li><li><b>Full arsenal</b> gives each side three tools, one use each. <b>Sonar</b> counts the submarine squares in a 3 by 3 patch and you still get your shot. A <b>torpedo</b> runs along a whole row or column until it hits something. A <b>depth charge</b> hits five squares in a plus.</li><li><b>Salvo</b>: every turn you fire one shot for each submarine you have left, all at once.</li><li>Sink all five to win.</li></ul>',
  solo() { const best = ls.get('cap', -1); return optRows() + '<div class="caps">' + CAPS.map(([n, t], i) => '<button class="cp' + (i <= best ? ' done' : '') + '" type="button" data-act="cap" data-i="' + i + '"' + (i > best + 1 ? ' disabled' : '') + '><i>' + [0, 1, 2, 3, 4].map((k) => '<u' + (k > i ? ' class="o"' : '') + '></u>').join('') + '</i><b>' + n + '</b><small>' + (i > best + 1 ? 'Beat the ' + CAPS[i - 1][0].toLowerCase() + ' first' : t) + '</small></button>').join('') + '</div>'; },
  set() {},
  art: () => boardSvg({ ships: [{ c: 12, d: 0, l: 5 }, { c: 36, d: 1, l: 4 }, { c: 71, d: 0, l: 3 }, { c: 58, d: 1, l: 3 }, { c: 40, d: 0, l: 2 }], shots: [[13, 1], [14, 1], [22, 0], [46, 1], [56, 1], [77, 0], [31, 0], [84, 0], [68, 1], [5, 0]], art: 1 }),
  enter(mine) { D.fleet = mine && mine.fleet || randomFleet(); D.ready = !!(mine && mine.ready); D.sid = mine && mine.sid || 0; D.done = mine && mine.done || 0; D.tool = ''; D.back = !!mine; },
  mine: () => ({ fleet: D.fleet, ready: D.ready, sid: D.sid, done: D.done }), on: () => !!H, full: () => H, restore(o) { H = o; H.at = pnow(); H.think = 0; }, stop() { H = null; D.s = null; D.q = []; },
  fast: () => true, won: (s) => s.ps[s.over.w].id,
  botNames: () => CAPS[GAME.lvl][0],
  /* host */
  hostStart(ps) { const o = R.opt, t = () => o.mode === 'full' ? { s: 1, t: 1, d: 1 } : { s: 0, t: 0, d: 0 }; H = { sid: Date.now(), ps, mode: o.mode || 'full', sec: o.sec || 40, lay: [null, null], sh: [[], []], ord: [], sunk: [[], []], son: [null, null], ar: [t(), t()], turn: rnd(2), n: 0, at: pnow(), ev: null, over: null }; ps.forEach((p, i) => { if (p.bot) H.lay[i] = GAME.lvl === 4 ? slyFleet() : randomFleet(); }); },
  idx: (id) => H ? H.ps.findIndex((p) => p.id === id) : -1,
  hostAct(id, w) {
    if (!H) return; const i = this.idx(id); if (i < 0 || H.over) return;
    if (w.startsWith('L:')) { if (H.lay[i]) return; const f = dec(w.slice(2)); if (f) { H.lay[i] = f; if (H.lay[0] && H.lay[1]) { H.at = pnow(); push(); this.bot(); } else push(); } return; }
    const m = /^([fstdv]):(\d+):([\d.]+)(?::([01]))?$/.exec(w); if (!m || !H.lay[0] || !H.lay[1] || H.turn !== i || +m[2] !== H.n) return; const k = m[1], cs = m[3].split('.').map(Number).filter((c) => c >= 0 && c < 100); if (!cs.length) return;
    if (k === 'v') { if (H.mode === 'salvo') this.fire(i, [...new Set(cs)].slice(0, this.shots(i)), 'v'); return; }
    if (H.mode === 'salvo') return; if (k === 'f') { this.fire(i, [cs[0]], 'f'); return; } if (!H.ar[i][k]) return;
    if (k === 's') { H.ar[i].s = 0; const set = new Set(H.lay[1 - i].flatMap(cellsOf)); H.son[i] = [cs[0], box9(cs[0]).filter((c) => set.has(c)).length]; H.n++; H.ev = { n: H.n, by: i, k: 's', c: cs[0] }; push(); return; }
    H.ar[i][k] = 0; if (k === 'd') this.fire(i, plus(cs[0]), 'd', cs[0]); else { const d = +m[4] || 0, foe = new Set(H.lay[1 - i].flatMap(cellsOf)), shot = new Set(H.sh[i].map((s) => s[0])), run = []; for (const c of lane(cs[0], d)) { if (shot.has(c)) continue; run.push(c); if (foe.has(c)) break; } this.fire(i, run, 't', cs[0], d); }
  },
  shots: (i) => 5 - H.sunk[1 - i].length,
  fire(i, cells, k, c, d) {
    const foe = H.lay[1 - i], shot = new Set(H.sh[i].map((s) => s[0])); let hit = 0, any = 0;
    cells.forEach((x) => { if (shot.has(x)) return; any = 1; shot.add(x); const s = foe.find((q) => cellsOf(q).includes(x)); H.sh[i].push([x, s ? 1 : 0]); H.ord.push(i); if (s) { hit++; if (cellsOf(s).every((y) => shot.has(y))) { H.sunk[i].push(s); if (H.sunk[i].length === 5) H.over = { w: i, why: 'sunk' }; } } });
    if (!any && k === 'f') return; H.n++; H.at = pnow(); H.ev = { n: H.n, by: i, k, c: c == null ? cells[0] : c, d }; if (!hit || H.mode === 'salvo') H.turn = 1 - i; push(); this.bot();
  },
  hostTick() {
    if (!H || H.over) return; const el = (pnow() - H.at) / 1000;
    if (!H.lay[0] || !H.lay[1]) { if (el > 78) { H.lay = H.lay.map((l) => l || randomFleet()); H.at = pnow(); const me = this.idx(R.id); if (me >= 0 && !D.ready) { D.fleet = H.lay[me]; D.ready = true; } push(); } return; }
    if (H.ps[H.turn].bot) { this.bot(); return; } if (el > H.sec + 4) { const i = H.turn, open = shuffle([...Array(100).keys()].filter((c) => !H.sh[i].some((s) => s[0] === c))); this.fire(i, open.slice(0, H.mode === 'salvo' ? this.shots(i) : 1), H.mode === 'salvo' ? 'v' : 'f'); }
  },
  /* the captains wait until the last shot has landed on screen */
  bot() {
    if (!H || H.over || !H.ps[H.turn].bot || H.think || !H.lay[0] || !H.lay[1]) return; H.think = 1; const sid = H.sid, go = () => {
      if (!H || H.sid !== sid) return; if (D.q.length || D.busy) { setTimeout(go, 200); return; } H.think = 0; if (H.over || !H.ps[H.turn].bot) return; const i = H.turn, sh = H.sh[i], sk = H.sunk[i], lv = this.lvl;
      if (H.mode === 'salvo') { const n = this.shots(i), cs = []; for (let q = 0; q < n; q++) cs.push(botShot(sh.concat(cs.map((c) => [c, 0])), sk, lv)); this.fire(i, cs, 'v'); return; }
      const dead = new Set(sk.flatMap(cellsOf)), hot = sh.filter((s) => s[1] && !dead.has(s[0]));
      if (H.ar[i].d && lv > 1 && hot.length === 1) { H.ar[i].d = 0; this.fire(i, plus(hot[0][0]), 'd', hot[0][0]); return; }
      if (H.ar[i].t && lv > 2 && !hot.length && sh.length > 5) { let b = [0, 0, -1]; const sc = heat(sh, sk); for (let q = 0; q < 10; q++) for (const d of [0, 1]) { const v = lane(d ? q : q * 10, d).reduce((a, c) => a + sc[c], 0); if (v > b[2]) b = [d ? q : q * 10, d, v]; } H.ar[i].t = 0; const foe = new Set(H.lay[1 - i].flatMap(cellsOf)), shot = new Set(sh.map((s) => s[0])), run = []; for (const c of lane(b[0], b[1])) { if (shot.has(c)) continue; run.push(c); if (foe.has(c)) break; } this.fire(i, run, 't', b[0], b[1]); return; }
      this.fire(i, [botShot(sh, sk, lv)], 'f');
    }; setTimeout(go, 520 + rnd(500));
  },
  hostRoster() { if (!H || H.over) return; const i = H.ps.findIndex((p) => !p.bot && !R.players.some((q) => q.id === p.id)); if (i >= 0) { H.over = { w: 1 - i, why: 'left' }; push(); } },
  hostAway(id) { if (!H || H.over) return; const i = this.idx(id); if (i >= 0) { H.over = { w: 1 - i, why: 'left' }; push(); } },
  hostGone() { const s = R.st; if (!s || s.over) return false; const i = s.ps.findIndex((p) => p.id === R.id); if (i < 0) return false; s.over = { w: i, why: 'left' }; return true; },
  snap: () => ({ sid: H.sid, ps: H.ps, mode: H.mode, sec: H.sec, rdy: H.lay.map(Boolean), sh: H.sh, sunk: H.sunk, son: H.son, ar: H.ar, turn: H.turn, n: H.n, ev: H.ev, el: Math.round((pnow() - H.at) / 1000), over: H.over, lay: H.over ? H.lay : null, ord: H.over ? H.ord : null }),
  html: () => '<div class="g">' + hud('<span class="turn" id="turn" role="status"></span>', '<span class="net" id="clk"></span>') + '<div class="sea" id="sea"></div><div id="endBox"></div></div>',
  mount() { D.mode = ''; },
  view(s) {
    let me = s.ps.findIndex((p) => p.id === R.id); D.wt = me < 0; if (D.wt) { if (!R.watch && !R.sit) return; me = 0; }
    if (s.sid !== D.sid || !D.s) { const same = s.sid === D.sid; D.sid = s.sid; if (!same && !D.wt) { D.ready = false; D.fleet = randomFleet(); } D.vis = same || D.wt || s.over ? s.sh.map((x) => x.length) : [0, 0]; D.q = []; D.busy = false; D.tool = ''; D.aim = []; D.evn = s.ev ? s.ev.n : 0; D.sonv = s.son.slice(); D.rep = false; $('#endBox') && ($('#endBox').innerHTML = ''); D.mode = ''; }
    D.s = s; D.me = me; D.at = pnow() - s.el * 1000; if (s.rdy[me]) D.ready = true;
    if (s.ev && s.ev.n > D.evn) { const e = s.ev; D.evn = e.n; for (const k of [0, 1]) if (s.sh[k].length > queued(k)) D.q.push({ by: k, to: s.sh[k].length, k: e.by === k ? e.k : 'f', c: e.c, d: e.d }); if (e.k === 's') D.q.push({ by: e.by, k: 's', c: e.c }); D.aim = []; if (D.tool && !s.ar[me][D.tool[0]]) D.tool = ''; runQ(); }
    paint(); if (s.over && !D.q.length && !D.busy) finish();
  },
  click(a, b) {
    if (a === 'cap') { this.lvl = +b.dataset.i; localGame(1); } else if (a === 'shuf') { D.fleet = randomFleet(); hiss(.12, .1, 900); paint(); } else if (a === 'rdy') { D.ready = true; paint(); act('L:' + enc(D.fleet)); save(); }
    else if (a === 'tool') { const t = b.dataset.t; D.tool = t === 't' ? D.tool === 't0' ? 't1' : D.tool === 't1' ? '' : 't0' : D.tool === t ? '' : t; tone(D.tool ? 520 : 340, .05, 'triangle', .07); paint(); }
    else if (a === 'salvo') { if (D.aim.length) { act('v:' + D.s.n + ':' + D.aim.join('.')); D.sent = D.s.n; } } else if (a === 'replay') replay();
  }
};
const queued = (k) => { let n = D.vis[k]; D.q.forEach((q) => { if (q.by === k && q.to) n = q.to; }); if (D.now && D.now.by === k && D.now.to) n = Math.max(n, D.now.to); return n; };
/* ---- the captains' eyes: where the submarines that are left could still be ---- */
function heat(sh, sunk) {
  const shot = new Map(sh.map((s) => [s[0], s[1]])), dead = new Set(sunk.flatMap(cellsOf)), hot = new Set(sh.filter((s) => s[1] && !dead.has(s[0])).map((s) => s[0])), left = SUBS.map((x) => x[1]), sc = new Array(100).fill(0); sunk.forEach((s) => left.splice(left.indexOf(s.l), 1));
  left.forEach((l) => { for (let d = 0; d < 2; d++) for (let c = 0; c < 100; c++) { const s = { c, d, l }; if (!fits(s)) continue; const cs = cellsOf(s); if (cs.some((x) => shot.has(x) && (!shot.get(x) || dead.has(x)))) continue; const on = cs.filter((x) => hot.has(x)).length; if (hot.size && !on) continue; cs.forEach((x) => { if (!shot.has(x)) sc[x] += 1 + (on ? on * on * 12 : 0); }); } });
  return sc;
}
function botShot(sh, sunk, lv) {
  const shot = new Set(sh.map((s) => s[0])), open = [...Array(100).keys()].filter((c) => !shot.has(c)), wild = [.62, .3, .12, 0, 0][lv], noise = [.8, .7, .5, .16, 0][lv]; if (Math.random() < wild) return open[rnd(open.length)];
  const sc = heat(sh, sunk); let b = [open[0]], top = -1; open.forEach((c) => { const v = sc[c] * (1 - noise * Math.random()); if (v > top) { top = v; b = [c]; } else if (v === top) b.push(c); }); return b[rnd(b.length)];
}
/* the admiral tries a few fleets and keeps the one a good hunter would find last */
function slyFleet() { const base = heat([], []); let best = null, low = 1e9; for (let i = 0; i < 60; i++) { const f = randomFleet(), v = f.flatMap(cellsOf).reduce((a, c) => a + base[c], 0) * (.8 + Math.random() * .4); if (v < low) { low = v; best = f; } } return best; }

/* ---- pencil and water, drawn over the charts ---- */
const FX = { a: [], run: 0 };
function fx(bd, d, f) { FX.a.push({ bd, d, f, t: pnow(), s: Math.random() * 1e3 }); if (!FX.run) { FX.run = 1; requestAnimationFrame(fxTick); } }
function fxTick() {
  const T = pnow(), cs = { foe: $('#fxFoe'), mine: $('#fxMine') };
  for (const k in cs) { const c = cs[k]; if (!c) continue; const w = Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1)); if (c.width !== w) c.width = c.height = w; const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, w); g.scale(w / 111, w / 111); g.lineCap = 'round'; FX.a.forEach((p) => { if (p.bd === k) { const q = (T - p.t) / p.d; if (q >= 0 && q < 1) { g.save(); p.f(g, q, p.s); g.restore(); } } }); }
  FX.a = FX.a.filter((p) => T - p.t < p.d); if (FX.a.length) requestAnimationFrame(fxTick); else FX.run = 0;
}
const INK = '#16324a', RED = '#c5362b', cx = (c) => 15 + X(c) * 10, cy = (c) => 15 + Y(c) * 10, wob = (s, i) => Math.sin(s * 7.3 + i * 91.7) * .5 + Math.sin(s * 3.1 + i * 37.1) * .5;
function splash(bd, c, hit) {
  const x = cx(c), y = cy(c);
  if (!hit) { fx(bd, 620, (g, q) => { g.strokeStyle = INK; for (let i = 0; i < 3; i++) { const r = (q * 1.25 - i * .16) * 7.5; if (r <= 0) continue; g.globalAlpha = (1 - q) * .8; g.lineWidth = .7; g.beginPath(); g.ellipse(x, y, r, r * .86, 0, 0, 7); g.stroke(); } }); fx(bd, 380, (g, q, s) => { g.fillStyle = INK; g.globalAlpha = 1 - q; for (let i = 0; i < 7; i++) { const a = i * .9 + wob(s, i), r = q * 6; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r - Math.sin(q * 3.1) * 3, .55, 0, 7); g.fill(); } }); return; }
  fx(bd, 520, (g, q, s) => { g.strokeStyle = RED; g.globalAlpha = 1 - q * q; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + wob(s, i) * .5, r0 = 1.5 + q * 5, r1 = r0 + 3.6 * (1 - q) + wob(s, i + 20) * 1.2; g.lineWidth = 1.1 * (1 - q * .6); g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1 * 1.25, y + Math.sin(a) * r1 * 1.25); g.stroke(); } });
  fx(bd, 1300, (g, q, s) => { for (let i = 0; i < 6; i++) { const k = Math.min(1, q * 1.4), r = 1 + k * (2.6 + wob(s, i)); g.globalAlpha = (1 - q) * .3; g.fillStyle = INK; g.beginPath(); g.arc(x + wob(s, i + 5) * 3.4, y - k * (5 + i * 1.6), r, 0, 7); g.fill(); } });
}
/* a shot's pencil line across the chart; resolves when it lands */
const trail = (bd, x0, y0, x1, y1, ms) => { fx(bd, ms, (g, q) => { const e = q * q * (3 - 2 * q); g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = .7; g.setLineDash([2, 1.7]); g.globalAlpha = .75; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; g.translate(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e); g.rotate(Math.atan2(y1 - y0, x1 - x0)); g.beginPath(); g.ellipse(0, 0, 2.5, 1, 0, 0, 7); g.fill(); }); return sleep(ms); };
const boom = () => { hiss(.5, .4, 260, 0, .6); hiss(.2, .2, 1600); tone(110, .45, 'sine', .3, 34); }, plop = () => { tone(300, .16, 'sine', .12, 90); hiss(.22, .1, 1300, .03); };
async function runQ() {
  if (D.busy) return; D.busy = true; const sid = D.sid;
  while (D.q.length && D.sid === sid && D.s) {
    const e = D.now = D.q.shift(), bd = e.by === D.me ? 'foe' : 'mine', up = bd === 'foe', S = D.s;
    if (e.k === 's') { const x = cx(e.c), y = cy(e.c); for (let i = 0; i < 3; i++) { setTimeout(() => { fx(bd, 900, (g, q) => { g.strokeStyle = INK; g.lineWidth = 1.2; g.globalAlpha = 1 - q; g.beginPath(); g.arc(x, y, q * 24, 0, 7); g.stroke(); }); tone(980, .7, 'sine', .09, 940); }, i * 330); } await sleep(1150); D.sonv = S.son.slice(); paint(); continue; }
    const fresh = S.sh[e.by].slice(D.vis[e.by], e.to), sunkWas = seen(e.by).length; if (!fresh.length) continue; const quick = calm ? 1 : 0;
    const land = (s) => { splash(bd, s[0], s[1]); s[1] ? boom() : plop(); if (s[1]) shake($(up ? '#bFoe' : '#bMine'), up ? 4 : 6); };
    if (e.k === 't') { const a = fresh[0][0], b = fresh[fresh.length - 1][0], d = e.d; hiss(.9, .12, 700); const x0 = d ? cx(a) : 10, y0 = d ? 10 : cy(a), n = fresh.length; trail(bd, x0, y0, cx(b), cy(b), 90 * n + 160); await sleep(160); for (const s of fresh) { await sleep(90); D.vis[e.by]++; if (s[1]) land(s); else { splash(bd, s[0], 0); tone(260, .05, 'sine', .05); } paint(); } }
    else if (e.k === 'd') { const x = cx(e.c), y = cy(e.c); fx(bd, 420, (g, q) => { g.fillStyle = INK; g.globalAlpha = .25 + q * .75; const r = 9 * (1 - q) + 2; g.beginPath(); g.arc(x, y - (1 - q) * 14, r, 0, 7); g.fill(); g.globalAlpha = .4; g.strokeStyle = INK; g.lineWidth = .6; g.beginPath(); g.arc(x, y, 10, 0, 7); g.stroke(); }); tone(700, .4, 'sine', .08, 160); await sleep(420); fx(bd, 500, (g, q) => { g.strokeStyle = INK; g.lineWidth = 2 * (1 - q); g.globalAlpha = 1 - q; g.beginPath(); g.arc(x, y, 5 + q * 17, 0, 7); g.stroke(); }); hiss(.6, .35, 200, 0, .5); fresh.forEach(land); D.vis[e.by] = e.to; paint(); }
    else if (e.k === 'v') { for (const s of fresh) { trail(bd, 60, up ? 110 : 10, cx(s[0]), cy(s[0]), 260).then(() => { if (D.sid !== sid) return; D.vis[e.by]++; land(s); paint(); }); await sleep(170); } await sleep(280); }
    else for (const s of fresh) { hiss(.18, .12, 2200); await trail(bd, 60, up ? 110 : 10, cx(s[0]), cy(s[0]), quick ? 40 : 330); if (D.sid !== sid) return; D.vis[e.by]++; land(s); paint(); }
    D.vis[e.by] = Math.max(D.vis[e.by], e.to); const now = seen(e.by); if (now.length > sunkWas) { const s = now[now.length - 1]; stampSunk(bd, subName(D.s.sunk[e.by], D.s.sunk[e.by].indexOf(s))); await sleep(620); } else await sleep(140);
  }
  D.now = null; if (D.sid !== sid) return; D.busy = false; paint(); if (D.s && D.s.over) finish();
}
const seen = (k) => { const v = new Set(D.s.sh[k].slice(0, D.vis[k]).map((x) => x[0])); return D.s.sunk[k].filter((s) => cellsOf(s).every((c) => v.has(c))); };
const subName = (list, i) => { const l = list[i].l, nth = list.slice(0, i).filter((s) => s.l === l).length, all = SUBS.filter((s) => s[1] === l); return (all[nth] || all[0])[0]; };
function stampSunk(bd, n) { const b = $(bd === 'foe' ? '#bFoe' : '#bMine'); if (!b) return; const e = document.createElement('div'); e.className = 'sunk'; e.textContent = n + ' sunk'; b.append(e); setTimeout(() => e.remove(), 1700); tone(90, .3, 'square', .1, 50, .12); hiss(.12, .3, 900, .12); tone(180, 1.1, 'triangle', .12, 40, .2); }

/* ---- the charts ---- */
const hull = (w) => '<path d="M1.6 5C1.6 2.9 4 2.3 6 2.3H' + (w - 7) + 'C' + (w - 3) + ' 2.3 ' + (w - 1.4) + ' 4 ' + (w - 1.4) + ' 5S' + (w - 3) + ' 7.7 ' + (w - 7) + ' 7.7H6C4 7.7 1.6 7.1 1.6 5Z" fill="var(--ink)"/><rect x="' + (w / 2 - 3) + '" y="3.4" width="6" height="3.2" rx="1.5" fill="var(--bg)"/><path d="M' + (w - 9) + ' 5h3" stroke="var(--bg)" stroke-width=".7"/><path d="M1 2.6v4.8" stroke="var(--ink)" stroke-width="1"/>';
const sub = (s, o) => '<g' + (o ? ' opacity="' + o + '"' : '') + ' transform="translate(' + (10 + X(s.c) * 10) + ' ' + (10 + Y(s.c) * 10) + ')' + (s.d ? ' translate(10 0) rotate(90)' : '') + '">' + hull(s.l * 10) + '</g>';
const SOUND = '<g font-size="2.7" fill="var(--ink)" fill-opacity=".3" text-anchor="middle">' + [[13, 13, 7], [37, 22, 12], [71, 14, 9], [94, 33, 18], [22, 47, 15], [52, 58, 31], [83, 62, 26], [16, 78, 11], [44, 88, 22], [67, 96, 19], [101, 84, 8], [58, 33, 24]].map(([x, y, n]) => '<text x="' + x + '" y="' + y + '">' + n + '</text>').join('') + '</g><path d="M10 40C30 32 38 52 58 46S92 38 110 48M10 66C26 60 44 82 66 72S96 70 110 78" fill="none" stroke="var(--ink)" stroke-opacity=".16" stroke-width=".5"/>';
function boardSvg(o) {
  let h = '<svg viewBox="0 0 111 111" role="' + (o.id ? 'application' : 'img') + '"' + (o.id ? ' id="' + o.id + '" tabindex="0" aria-label="' + esc(o.label) + '"' : '') + '><rect x="10" y="10" width="100" height="100" fill="var(--card)" stroke="var(--ink)" stroke-width=".9"/>' + SOUND + '<path d="' + Array.from({ length: 9 }, (_, i) => 'M' + (20 + i * 10) + ' 10v100M10 ' + (20 + i * 10) + 'h100').join('') + '" stroke="var(--ink)" stroke-opacity=".28" stroke-width=".35"/>';
  for (let i = 0; i < 10; i++) h += '<text x="' + (15 + i * 10) + '" y="7.6" font-size="5" font-weight="700" text-anchor="middle" fill="var(--ink)">' + 'ABCDEFGHIJ'[i] + '</text><text x="5" y="' + (16.8 + i * 10) + '" font-size="5" font-weight="700" text-anchor="middle" fill="var(--ink)">' + (i + 1) + '</text>';
  (o.ships || []).forEach((s) => { h += sub(s); }); (o.ghost || []).forEach((s) => { h += sub(s, .4); });
  if (o.son) { const [c, k] = o.son, x = X(c), y = Y(c), bx = Math.min(106, 40 + (x - 1) * 10), by = Math.max(12, 10 + (y - 1) * 10), l = Math.max(10, 10 + (x - 1) * 10), t = Math.max(10, 10 + (y - 1) * 10), r = Math.min(110, 40 + (x - 1) * 10), b = Math.min(110, 40 + (y - 1) * 10); h += '<rect x="' + l + '" y="' + t + '" width="' + (r - l) + '" height="' + (b - t) + '" fill="none" stroke="var(--ink)" stroke-width="1" stroke-dasharray="2.4 1.6"/><circle cx="' + bx + '" cy="' + by + '" r="4.4" fill="var(--ink)"/><text x="' + bx + '" y="' + (by + 1.9) + '" font-size="5.4" font-weight="700" text-anchor="middle" fill="var(--bg)">' + k + '</text>'; }
  (o.shots || []).forEach(([c, r]) => { const x = 15 + X(c) * 10, y = 15 + Y(c) * 10; h += r ? '<path d="M' + (x - 3.2) + ' ' + (y - 3) + 'q3 2.4 6.600 6.200M' + (x + 3.2) + ' ' + (y - 3.2) + 'q-3.400 2.600-6.200 6.400" fill="none" stroke="var(--acc)" stroke-width="1.9" stroke-linecap="round"/>' : '<circle cx="' + x + '" cy="' + y + '" r="1.9" fill="none" stroke="var(--ink)" stroke-width=".8" opacity=".75"/>'; });
  (o.aim || []).forEach((c, i) => { const x = 15 + X(c) * 10, y = 15 + Y(c) * 10; h += '<circle cx="' + x + '" cy="' + y + '" r="3.4" fill="none" stroke="var(--acc)" stroke-width=".9"/><path d="M' + (x - 4.6) + ' ' + y + 'h9.200M' + x + ' ' + (y - 4.6) + 'v9.200" stroke="var(--acc)" stroke-width=".5"/>'; });
  if (o.id) h += '<g id="' + o.id + 'Cur"></g>';
  if (o.art) h += '<g fill="none" stroke="var(--ink)" stroke-width=".8">' + [0, 1, 2].map((i) => '<circle cx="75" cy="85" r="2"><animate attributeName="r" values="2;34" dur="4.2s" begin="' + i * 1.4 + 's" repeatCount="indefinite"/><animate attributeName="opacity" values=".7;0" dur="4.2s" begin="' + i * 1.4 + 's" repeatCount="indefinite"/></circle>').join('') + '</g>';
  return h + '</svg>';
}
const rectOf = (cs) => cs.map((c) => '<rect x="' + (10 + X(c) * 10) + '" y="' + (10 + Y(c) * 10) + '" width="10" height="10" fill="var(--acc)" fill-opacity=".18" stroke="var(--acc)" stroke-width=".8"/>').join('');
function aimAt(c) { const g = $('#foeCur'); if (!g) return; D.cur = c >= 0 ? c : D.cur; g.innerHTML = c < 0 || !canFire() ? '' : rectOf(D.tool === 's' ? box9(c) : D.tool === 'd' ? plus(c) : D.tool === 't0' ? lane(c, 0) : D.tool === 't1' ? lane(c, 1) : [c]); }
const canFire = () => { const s = D.s; return s && !D.wt && !s.over && s.turn === D.me && s.rdy[0] && s.rdy[1] && !D.busy && D.sent !== s.sid + ':' + s.n; };
const TI = { s: '<path d="M12 21V11M12 11a3 3 0 1 0-.01 0M5 14a9 9 0 0 1 14 0M8 17a5 5 0 0 1 8 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', t: '<path d="M2 12c3-4 9-4 13-4l4 4-4 4c-4 0-10 0-13-4zM19 8v8M22 7v10" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>', d: '<path d="M7 5h10v14H7zM7 9h10M7 15h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' };
const fleetList = (k) => { const dead = seen(k); return '<ul class="flt">' + SUBS.map(([n, l], i) => { const nth = SUBS.slice(0, i).filter((x) => x[1] === l).length, x = dead.filter((s) => s.l === l).length > nth; return '<li' + (x ? ' class="x"' : '') + '><svg viewBox="0 0 ' + l * 10 + ' 10" style="opacity:' + (x ? .35 : 1) + '">' + hull(l * 10) + '</svg>' + n + '</li>'; }).join('') + '</ul>'; };
function set(id, h) { const e = $(id); if (e && e._h !== h) { e._h = h; e.innerHTML = h; return true; } return false; }
function paint() {
  const s = D.s, sea = $('#sea'); if (!s || !sea) return; const me = D.me, foe = s.ps[1 - me], both = s.rdy[0] && s.rdy[1];
  if (!both) {
    if (D.mode !== 'place') { D.mode = 'place'; sea.innerHTML = '<div class="bd hero"><div class="bx" id="bPl"></div></div><div class="side" id="pSide"></div>'; }
    $('#turn').textContent = D.wt ? 'Placing submarines' : D.ready ? 'Waiting for ' + foe.n + '…' : 'Place your submarines'; if (D.wt) { set('#pSide', '<p>' + esc(s.ps[0].n) + ' and ' + esc(s.ps[1].n) + ' are setting up.</p>'); return; }
    set('#bPl', boardSvg({ id: 'place', label: 'Your chart. Drag a submarine to move it, tap to turn it.', ships: D.fleet }));
    set('#pSide', (D.ready ? '<p>Your fleet is set. The match starts when ' + esc(foe.n) + ' is ready.</p>' : '<p>Drag a submarine to move it. Tap it to turn it.</p><div class="row"><button class="bt go" type="button" data-act="rdy">Ready</button><button class="bt" type="button" data-act="shuf">Shuffle</button></div>') + '<ul class="flt">' + SUBS.map(([n, l]) => '<li><svg viewBox="0 0 ' + l * 10 + ' 10">' + hull(l * 10) + '</svg>' + n + '</li>').join('') + '</ul>'); return;
  }
  if (D.mode !== 'fire') { D.mode = 'fire'; sea.innerHTML = '<div class="bd hero" id="wFoe"><h2 id="hFoe"></h2><div class="bx" id="bFoe"><div id="sFoe" style="height:100%"></div><canvas id="fxFoe"></canvas></div><div class="tools" id="tools"></div></div><div class="side"><div class="bd"><h2 id="hMine"></h2><div class="bx" id="bMine"><div id="sMine" style="height:100%"></div><canvas id="fxMine"></canvas></div></div><div id="flts"></div></div>'; }
  const ok = canFire(), sal = s.mode === 'salvo', left = 5 - seen(1 - me).length;
  $('#turn').textContent = s.over && !D.busy ? D.wt ? s.ps[s.over.w].n + ' wins' : s.over.w === me ? 'You win' : foe.n + ' wins' : D.busy ? $('#turn').textContent : D.wt ? s.ps[s.turn].n + ' to fire' : s.turn === me ? sal ? 'Pick ' + plural(left, 'square') : D.tool === 's' ? 'Pick a spot to scan' : D.tool[0] === 't' ? D.tool === 't0' ? 'Pick a row' : 'Pick a column' : D.tool === 'd' ? 'Pick where it drops' : 'Your shot' : foe.n + ' is aiming…';
  $('#wFoe').classList.toggle('act', ok); set('#hFoe', '<span data-pid="' + esc(foe.id) + '">' + esc(foe.n) + '\'s waters</span>'); set('#hMine', '<span data-pid="' + esc(s.ps[me].id) + '">' + (D.wt ? esc(s.ps[me].n) + '\'s waters' : 'Your waters') + '</span>');
  const mineSunk = seen(1 - me), foeSunk = seen(me), open = s.lay && !D.busy && !D.rep;
  if (set('#sFoe', boardSvg({ id: 'foe', label: foe.n + "'s waters. Arrow keys move, Enter fires.", ships: foeSunk, ghost: open ? s.lay[1 - me].filter((x) => !foeSunk.some((y) => y.c === x.c && y.d === x.d)) : [], shots: s.sh[me].slice(0, D.vis[me]), son: D.sonv[me], aim: D.aim })) && D.key) $('#foe').focus();
  set('#sMine', boardSvg({ id: 'mine', label: 'Your waters', ships: D.wt ? open ? s.lay[me] : mineSunk : D.fleet, shots: s.sh[1 - me].slice(0, D.vis[1 - me]), son: D.sonv[1 - me] }));
  set('#flts', '<b>' + (D.wt ? 'Fleets' : 'Their fleet') + '</b>' + fleetList(me));
  set('#tools', D.wt || s.over ? '' : sal ? '<button class="bt go" type="button" data-act="salvo"' + (ok && D.aim.length === Math.min(left, 100 - s.sh[me].length) ? '' : ' disabled') + '>Fire ' + left + '</button><span class="net">One shot for each submarine you have left</span>' : s.mode === 'full' ? [['s', 'Sonar'], ['t', D.tool === 't1' ? 'Torpedo, column' : D.tool === 't0' ? 'Torpedo, row' : 'Torpedo'], ['d', 'Depth charge']].map(([k, n]) => '<button class="tl' + (s.ar[me][k] ? '' : ' used') + '" type="button" data-act="tool" data-t="' + k + '" aria-pressed="' + (D.tool[0] === k) + '"' + (ok && s.ar[me][k] ? '' : ' disabled') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + TI[k] + '</svg>' + n + '</button>').join('') : '');
  if (D.key || D.tool) aimAt(D.cur); else if (!ok) aimAt(-1);
}
function finish() {
  const s = D.s; if (!s || !s.over || D.done === s.sid) return; D.done = s.sid; const me = D.me, w = s.over.w === me, foe = s.ps[1 - me];
  if (!D.wt) { if (w) { [262, 392, 523].forEach((f, i) => tone(f, .5, 'triangle', .14, 0, i * .16)); tone(131, 1.2, 'sine', .2, 0, .48); if (foe.bot && GAME.lvl > ls.get('cap', -1)) { ls.set('cap', GAME.lvl); D.up = GAME.lvl < 4 ? CAPS[GAME.lvl + 1][0] : 'all'; } else D.up = ''; } else { D.up = ''; tone(196, 1.2, 'triangle', .14, 60); }
    if (R.st) report({ mode: foe.bot ? 'bot' : 'online', score: w ? 1 : 0, res: w ? 'win' : 'loss', lvl: ['easy', 'easy', 'mid', 'hard', 'top'][GAME.lvl], sunk: s.sunk[me].length }); }
  setTimeout(endCard, 700);
}
function endCard() { const s = D.s, b = $('#endBox'); if (!s || !s.over || !b || D.rep) return; const w = s.over.w === D.me, foe = s.ps[1 - D.me], sh = s.sh[D.me], hit = sh.filter((x) => x[1]).length, W = s.ps[s.over.w]; b.innerHTML = '<div class="end"><div role="dialog" aria-label="Match over"><span class="stp">' + (D.wt || w ? 'All sunk' : 'Lost at sea') + '</span><h2>' + (D.wt ? esc(W.n) + ' wins' : w ? 'You win' : 'You lost') + '</h2><p>' + (s.over.why === 'left' ? (D.wt ? 'The other player left.' : w ? esc(foe.n) + ' left the match.' : 'You were away too long.') : D.wt ? 'The whole fleet is on the bottom.' : w ? 'You sank all five of ' + esc(foe.n) + '\'s submarines.' : esc(foe.n) + ' sank your whole fleet.') + '</p>' + (D.wt ? '' : '<p>You hit ' + hit + ' of ' + plural(sh.length, 'shot') + (sh.length ? ', ' + Math.round(hit / sh.length * 100) + '%' : '') + '.</p>') + (D.up ? '<p><b>' + (D.up === 'all' ? 'You\'ve beaten every captain.' : 'The ' + D.up.toLowerCase() + ' will play you now.') + '</b></p>' : '') + tallyLine(s) + '<div class="row">' + endBtns() + (s.ord ? '<button class="bt" type="button" data-act="replay">Watch it back</button>' : '') + '</div></div></div>'; }
async function replay() { const s = D.s, sid = D.sid; if (!s.ord || D.rep) return; D.rep = true; $('#endBox').innerHTML = ''; D.vis = [0, 0]; paint(); await sleep(400); for (const k of s.ord) { if (D.sid !== sid || !D.s) return; const x = s.sh[k][D.vis[k]++], bd = k === D.me ? 'foe' : 'mine'; splash(bd, x[0], x[1]); x[1] ? hiss(.12, .2, 400) : tone(300, .05, 'sine', .05); paint(); await sleep(95); } await sleep(700); D.rep = false; D.vis = s.sh.map((x) => x.length); paint(); endCard(); }
const cellAt = (id, e) => { const v = $('#' + id); if (!v) return -1; const r = v.getBoundingClientRect(), k = 111 / Math.min(r.width, r.height), x = Math.floor(((e.clientX - r.left) * k - 10) / 10), y = Math.floor(((e.clientY - r.top) * k - 10) / 10); return at(x, y); };
function shoot(c) {
  const s = D.s; if (!canFire() || c < 0) return; const shot = (x) => s.sh[D.me].some((q) => q[0] === x);
  if (s.mode === 'salvo') { if (shot(c)) { toast('You already fired there'); return; } const i = D.aim.indexOf(c), n = 5 - s.sunk[1 - D.me].length; if (i >= 0) D.aim.splice(i, 1); else { if (D.aim.length >= n) D.aim.shift(); D.aim.push(c); } tone(420, .04, 'triangle', .06); paint(); return; }
  const send = (w) => { const u = D.sent = s.sid + ':' + s.n; act(w); if (!R.host) { $('#turn').textContent = 'Away…'; setTimeout(() => { if (D.sent === u) { D.sent = ''; paint(); } }, 6000); } };
  if (D.tool === 's') { D.tool = ''; send('s:' + s.n + ':' + c); return; } if (D.tool === 'd') { if (plus(c).every(shot)) { toast('Nothing left to hit there'); return; } D.tool = ''; send('d:' + s.n + ':' + c); return; } if (D.tool) { const d = +D.tool[1]; if (lane(c, d).every(shot)) { toast('Nothing left to hit there'); return; } D.tool = ''; send('t:' + s.n + ':' + c + ':' + d); return; }
  if (shot(c)) { toast('You already fired there'); return; } send('f:' + s.n + ':' + c);
}
document.addEventListener('pointerdown', (e) => {
  const v = e.target.closest && e.target.closest('svg[id]'); if (!v) return; const c = cellAt(v.id, e); D.key = false;
  if (v.id === 'foe') { D.cur = c < 0 ? D.cur : c; shoot(c); return; }
  if (v.id === 'place' && !D.ready && c >= 0) { const i = D.fleet.findIndex((s) => cellsOf(s).includes(c)); if (i >= 0) { e.preventDefault(); D.drag = { i, off: cellsOf(D.fleet[i]).indexOf(c), moved: false }; } }
});
document.addEventListener('pointermove', (e) => {
  if (D.s && D.mode === 'fire' && e.pointerType !== 'touch') { const o = e.target.closest && e.target.closest('#foe'); aimAt(o ? cellAt('foe', e) : -1); }
  const g = D.drag; if (!g) return; const c = cellAt('place', e); if (c < 0) return; const f = D.fleet[g.i], x = Math.max(0, Math.min(f.d ? 9 : 10 - f.l, X(c) - (f.d ? 0 : g.off))), y = Math.max(0, Math.min(f.d ? 10 - f.l : 9, Y(c) - (f.d ? g.off : 0))), n = { c: y * 10 + x, d: f.d, l: f.l }; if (n.c !== f.c && !clash(D.fleet, n, g.i)) { D.fleet[g.i] = n; g.moved = true; tone(240, .02, 'square', .03); paint(); }
});
document.addEventListener('pointerup', () => { const g = D.drag; D.drag = null; if (!g) return; if (!g.moved && !D.ready) { const f = D.fleet[g.i]; for (const sh of [0, 1, 2, 3, 4]) { const x = X(f.c), y = Y(f.c), n = { c: f.d ? y * 10 + Math.max(0, Math.min(x, 10 - f.l) - sh) : Math.max(0, Math.min(y, 10 - f.l) - sh) * 10 + x, d: f.d ? 0 : 1, l: f.l }; if (fits(n) && !clash(D.fleet, n, g.i)) { D.fleet[g.i] = n; tone(300, .06); paint(); return; } } toast('No room to turn there'); } });
document.addEventListener('keydown', (e) => { if (!e.target.closest || !e.target.closest('#foe')) return; const k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -10, ArrowDown: 10 }[e.key]; if (k) { D.key = true; e.preventDefault(); const n = D.cur + k; if (n >= 0 && n < 100 && (Math.abs(k) === 10 || Y(n) === Y(D.cur))) D.cur = n; aimAt(D.cur); } else if (e.key === 'Enter' || e.key === ' ') { D.key = true; e.preventDefault(); shoot(D.cur); } });
setInterval(() => { const c = $('#clk'), s = D.s; if (!c || !s) return; const el = (pnow() - D.at) / 1000, both = s.rdy[0] && s.rdy[1], n = Math.ceil(s.sec - el); c.textContent = s.over || D.busy ? '' : both ? Math.max(0, n) + 's' : D.ready || D.wt ? '' : Math.max(0, Math.ceil(72 - el)) + 's to place'; if (both && canFire() && n < 6 && n > 0 && D.tick !== s.n + ':' + n) { D.tick = s.n + ':' + n; tone(500, .04, 'square', .04); } if (!both && !D.ready && !D.wt && el > 71 && !R.host) { D.ready = true; act('L:' + enc(D.fleet)); paint(); } }, 300);
