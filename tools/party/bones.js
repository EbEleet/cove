/* ---------- Bones: dominoes on a folding table on the sidewalk ---------- */
/* a tile is a * 7 + b with a <= b. On the table it's left * 7 + right, the way it lies in the chain */
const PIP = (t) => Math.floor(t / 7) + t % 7, isDbl = (t) => Math.floor(t / 7) === t % 7, KEY = (t) => Math.min(Math.floor(t / 7), t % 7) * 7 + Math.max(Math.floor(t / 7), t % 7);
const ALL28 = () => { const L = []; for (let a = 0; a < 7; a++) for (let b = a; b < 7; b++) L.push(a * 7 + b); return L; };
const has = (t, v) => Math.floor(t / 7) === v || t % 7 === v, headOf = (c) => Math.floor(c[0] / 7), tailOf = (c) => c[c.length - 1] % 7;
const fits = (t, c) => !c.length ? ['r'] : [has(t, headOf(c)) && 'l', has(t, tailOf(c)) && 'r'].filter(Boolean);
const NAMET = (t) => Math.floor(t / 7) + ' and ' + t % 7;
/* what the open ends add up to: a double on an end counts both halves */
const endSum = (c) => { if (!c.length) return 0; if (c.length === 1) return PIP(c[0]); return (isDbl(c[0]) ? 2 : 1) * headOf(c) + (isDbl(c[c.length - 1]) ? 2 : 1) * tailOf(c); };
SC = ['#c8352b', '#2566c0', '#d18a00', '#2c8a4e'];
const GAME = Object.assign({}, TABLE, {
  g: 'dm', key: 'bones', secret: 1, pace: 1000, logo: 'Bones', tag: 'Dominoes on the sidewalk. Match an end, empty your hand, and count what everyone else is stuck with.', goText: 'Sit down',
  opts: [{ k: 'to', l: 'Play to', d: 50, v: [[30, '30'], [50, '50'], [100, '100']] }, { k: 'r', l: 'Rules', d: 0, v: [[0, 'Straight'], [1, 'Fives']] }],
  how: '<ul><li>Play a tile that matches either end of the line. If it fits both ends, pick the side on the table.</li><li>Nothing fits? Draw from the pile until something does. If the pile is empty, you knock and miss your turn.</li><li>First player out of tiles wins the round and scores every dot left in the other hands.</li><li>If nobody can move, the lowest hand wins the round.</li><li><b>Fives</b>: you also score right away when the two ends add up to 5, 10, 15 or 20. A double on an end counts both halves.</li><li>First to the target takes the table.</li></ul>',
  art() { const c = [11, 32, 30, 20, 48, 45, 25, 28, 5], L = layout(c, 4, 5), sp = span(L); return '<svg viewBox="0 0 420 420"><g transform="rotate(-7 210 210)"><rect x="34" y="44" width="352" height="336" rx="20" fill="#2a1512" opacity=".28"/><rect x="26" y="30" width="352" height="336" rx="20" fill="#e6e1d6"/><rect x="38" y="42" width="328" height="312" rx="12" fill="var(--felt)"/><g transform="translate(202 198) scale(' + Math.min(290 / sp.w, 270 / sp.h) / 40 + ') translate(' + -sp.cx * 40 + ' ' + -sp.cy * 40 + ')">' + L.map((q, i) => '<g transform="translate(' + q.x * 40 + ' ' + q.y * 40 + ') rotate(' + q.r + ')">' + tileIn(c[i]) + '</g>').join('') + '</g></g></svg>'; },
  hostStart(ps) { this.deal(ps, { sc: ps.map(() => 0), rd: 0, to: +R.opt.to || 50, r: +R.opt.r ? 1 : 0, last: -1 }); this.lay(); },
  value: (i) => H.sc[i],
  lay() {
    const n = H.ps.length, d = shuffle(ALL28()), each = n === 2 ? 7 : n === 3 ? 6 : 5; H.h = H.ps.map((_, i) => H.gone[i] ? [] : d.splice(0, each)); Object.assign(H, { yard: d, c: [], o: 0, ph: 'play', pass: 0, no: H.ps.map(() => []), log: null, res: null, stk: -1 }); H.rd++;
    let s = H.last; if (s < 0 || H.gone[s]) { let b = -1; H.h.forEach((h, i) => h.forEach((t) => { const v = (isDbl(t) ? 100 : 0) + PIP(t); if (v > b) { b = v; s = i; } })); } H.turn = s; H.n++; H.at = pnow() + 1700;
  },
  round() { this.lay(); push(); this.bot(); },
  got(i, a) { if (a[0] === 'p') this.play(i, +a[2], a[3]); else if (a[0] === 'd') this.draw(i); },
  can: (i) => H.h[i].some((t) => fits(t, H.c).length),
  play(i, t, side) {
    const at = H.h[i].indexOf(t), f = at < 0 ? [] : fits(t, H.c); if (!f.length) return; if (!f.includes(side)) side = f[0]; const a = Math.floor(t / 7), b = t % 7; let o = t;
    if (H.c.length) { const v = side === 'l' ? headOf(H.c) : tailOf(H.c); o = side === 'l' ? (b === v ? t : b * 7 + a) : (a === v ? t : b * 7 + a); }
    if (side === 'l') { H.c.unshift(o); H.o++; } else H.c.push(o); if (H.c.length === 1) H.o = 0;
    H.h[i].splice(at, 1); H.pass = 0; H.log = { i, t: '', k: KEY(t), side }; if (H.r) { const s = endSum(H.c); if (s && s % 5 === 0) { H.sc[i] += s; H.log.p = s; } }
    if (!H.h[i].length || H.sc[i] >= H.to) this.close(i, H.h[i].length ? 'points' : 'out'); else this.go(this.after(i));
  },
  draw(i) { if (this.can(i) || !H.yard.length) return; let k = 0; while (H.yard.length && !this.can(i)) { H.h[i].push(H.yard.pop()); k++; } H.log = { i, t: 'Drew ' + k, d: k }; this.go(i); },
  go(i) { this.moved(i); this.tick(); },
  /* nothing fits and nothing to draw: knock on the table, a beat later so people can see why */
  tick() { if (H.stk === H.n || H.yard.length || this.can(H.turn)) return; const n = H.stk = H.n, sid = H.sid; setTimeout(() => { if (!H || H.sid !== sid || H.n !== n || H.over || H.ph !== 'play') return; const i = H.turn; H.no[i] = [headOf(H.c), tailOf(H.c)].concat(H.no[i]); H.pass++; H.log = { i, t: 'Knocks', x: 1 }; if (H.pass >= H.ps.filter((_, k) => !H.gone[k]).length) this.close(-1, 'stuck'); else this.go(this.after(i)); }, 1300); },
  late(i) { if (this.can(i)) { const m = this.best(i, 0); H.log = null; this.play(i, m[0], m[1]); } else if (H.yard.length) this.draw(i); },
  close(w, why) {
    const tot = H.h.map((h) => h.reduce((a, t) => a + PIP(t), 0)), live = H.ps.map((_, i) => i).filter((i) => !H.gone[i]); if (w < 0) { const lo = Math.min(...live.map((i) => tot[i])), L = live.filter((i) => tot[i] === lo); w = L.length === 1 ? L[0] : -1; }
    let pts = w < 0 || why === 'points' ? 0 : live.reduce((a, i) => a + (i === w ? 0 : tot[i]), 0) - (why === 'stuck' ? tot[w] : 0); if (H.r) pts = Math.round(pts / 5) * 5; if (w >= 0) { H.sc[w] += pts; H.last = w; }
    H.res = { w, why, pts, tot, h: H.h.map((h) => h.slice()) }; H.ph = 'end'; H.wait = pnow() + 8000; H.think = -1; if (H.sc.some((v) => v >= H.to)) { this.finish(this.order((i) => H.sc[i] + (i === w ? .5 : 0))); return; } H.n++; push();
  },
  dropped(i) { H.yard = shuffle(H.yard.concat(H.h[i])); H.h[i] = []; },
  /* the best tile to play: heavy ones early, ends you still hold, and ends the next player just knocked on */
  best(i, lv) {
    const L = []; H.h[i].forEach((t) => fits(t, H.c).forEach((s) => L.push([t, s]))); if (!lv) return L[rnd(L.length)]; const nx = this.after(i), few = H.h[nx].length < 3, sc = ([t, s]) => {
      const a = Math.floor(t / 7), b = t % 7, v = H.c.length ? (s === 'l' ? headOf(H.c) : tailOf(H.c)) : a, out = a === v ? b : a, other = H.c.length ? (s === 'l' ? tailOf(H.c) : headOf(H.c)) : a, rest = H.h[i].filter((x) => x !== t), keep = (e) => rest.filter((x) => has(x, e)).length; let z = PIP(t) * (few ? 1.2 : .7) + (a === b ? 4 : 0) + keep(out) * 2.4 + keep(other) * .8;
      if (lv > 1) { [out, other].forEach((e) => { if (H.no[nx].includes(e)) z += 5; }); if (!rest.length) z += 99; }
      if (H.r) { const c = H.c.slice(), o = s === 'l' ? out * 7 + v : v * 7 + out; s === 'l' ? c.unshift(o) : c.push(o); const e = endSum(c); if (e && e % 5 === 0) z += e * (lv > 1 ? 1.6 : 1.1); } return z + Math.random(); };
    return L.map((m) => [sc(m), m]).sort((x, y) => y[0] - x[0])[0][1];
  },
  think(i) { if (!this.can(i)) { if (H.yard.length) this.draw(i); return; } const m = this.best(i, this.level()); this.play(i, m[0], m[1]); },
  pub: () => ({ c: H.c, o: H.o, nt: H.h.map((h) => h.length), y: H.yard.length, sc: H.sc, to: H.to, r: H.r, rd: H.rd, res: H.res }),
  tally: (s, i) => plural(s.sc[i], 'point'), endWait: 3600,
  html: () => '<div class="t">' + hud('<b class="net" id="rc"></b><b id="goal"></b>') + '<div class="seats" id="seats"></div><div class="mid" id="mid"><div class="tbl" id="tbl"><div class="ch" id="ch"></div><div class="res" id="res"></div></div></div><div class="ft"><div class="msg" id="msg" role="status"></div><div class="btm"><button class="yard" id="yard" type="button" data-act="draw"></button><div class="hand" id="hand" aria-label="Your tiles"></div></div></div></div><div id="over"></div>',
  fresh() { $('#ch').innerHTML = ''; D.pick = null; D.rd = 0; D.from = null; D.shown = ''; },
  clean() { D.pick = null; },
  paint(s, P, isNew) {
    if (!$('#ch')) return; const g = s.log || {}, mine = my(), next = P && P.rd !== s.rd; if (next || !P) { $('#ch').innerHTML = ''; D.pick = null; if (isNew) for (let i = 0; i < 7; i++) hiss(.05, .14, 1500 + rnd(900), i * .07); }
    seatRow(s, (i) => s.sc[i] + ' of ' + s.to + '<i class="tc" aria-label="' + plural(s.nt[i], 'tile') + '">' + '<u></u>'.repeat(Math.min(8, s.nt[i])) + (s.nt[i] > 8 ? '+' : '') + '</i>');
    $('#goal').textContent = s.r ? 'Fives' + (s.c.length ? '. Ends add up to ' + endSum(s.c) : '') : 'Round ' + s.rd;
    chain(s, isNew && P ? g : null); if (isNew && P) heard(s, g);
    const go = mine ? D.hand.filter((t) => fits(t, s.c).length) : [], y = $('#yard'), can = mine && !go.length && s.y > 0; if (D.pick != null && !go.includes(D.pick)) D.pick = null;
    y.disabled = !can; y.className = 'yard' + (can ? ' hot' : ''); y.setAttribute('aria-label', 'Draw. ' + plural(s.y, 'tile') + ' in the pile'); y.innerHTML = '<span class="bk"></span><b>' + s.y + '</b><small>' + (can ? 'Draw' : 'Pile') + '</small>';
    $('#msg').innerHTML = s.over || s.ph !== 'play' ? '' : D.wt ? esc(s.ps[s.turn].n) + '\'s turn' : mine ? (go.length ? D.pick != null ? 'Pick a side. <button class="bt sm" type="button" data-act="nopick">Cancel</button>' : s.c.length ? 'Your turn. Match a ' + headOf(s.c) + (headOf(s.c) === tailOf(s.c) ? '' : ' or a ' + tailOf(s.c)) : 'You start. Play any tile' : s.y ? 'Nothing fits. Draw from the pile' : 'Nothing fits, so you knock') : s.turn === D.me ? 'Playing…' : esc(s.ps[s.turn].n) + '\'s turn';
    const hd = $('#hand'), N = D.hand.length, w = Math.max(30, Math.min(innerWidth < 700 ? 44 : 54, innerHeight * .085, ((hd.parentElement.clientWidth || innerWidth) - 96) / Math.max(1, N) - 6)); hd.style.setProperty('--w', w + 'px');
    const was = D.shown ? D.shown.split('.') : []; hd.innerHTML = D.wt || s.ph !== 'play' ? '' : D.hand.map((t, i) => '<button type="button" class="tl' + (go.includes(t) ? ' ok' : '') + (D.pick === t ? ' up' : '') + (!was.includes(String(t)) && !calm ? ' in' : '') + '" style="animation-delay:' + (P && !next ? 0 : i * 60) + 'ms" data-act="tile" data-t="' + t + '" aria-label="' + NAMET(t) + '"' + (go.includes(t) ? '' : ' aria-disabled="true"') + '>' + tileSvg(t) + '</button>').join(''); D.shown = s.ph === 'play' ? D.hand.join('.') : '';
    const rs = $('#res'); rs.innerHTML = s.res && s.ph !== 'play' ? '<div class="rs"><h2>' + (s.res.w < 0 ? 'Tied, no points' : (s.res.why === 'stuck' ? 'Table\'s stuck. ' : s.res.why === 'points' ? '' : who(s, s.res.w) + vb(s.res.w, ' went out. ', ' went out. ')) + (s.res.why === 'points' ? who(s, s.res.w) + ' hit ' + s.to : who(s, s.res.w) + vb(s.res.w, ' get ', ' gets ') + s.res.pts)) + '</h2>' + s.ps.map((p, i) => p.gone ? '' : '<p><b>' + esc(p.n) + '</b><span>' + (s.res.h[i].length ? s.res.h[i].map((t) => '<i>' + tileSvg(t, 1) + '</i>').join('') : 'Out') + '</span><em>' + s.res.tot[i] + '</em></p>').join('') + (s.over ? '' : nextBtn()) + '</div>' : '';
  },
  sized() { D.lw = 0; },
  click(a, b) {
    if (a === 'solo') localGame(this.foes); else if (a === 'go') act('go'); else if (a === 'draw') send('d'); else if (a === 'nopick') { D.pick = null; this.paint(D.s, D.s, false); }
    else if (a === 'tile') { if (!my()) return; const t = +b.dataset.t, f = fits(t, D.s.c); if (!f.length) { shake(b, 3); return; } D.from = b.getBoundingClientRect(); const same = D.s.c.length && headOf(D.s.c) === tailOf(D.s.c); if (f.length > 1 && !(same && D.s.c.length === 1 && isDbl(D.s.c[0]))) { D.pick = D.pick === t ? null : t; tone(500, .03, 'square', .03); this.paint(D.s, D.s, false); return; } send('p:' + t + ':' + f[0]); D.pick = null; this.paint(D.s, D.s, false); }
    else if (a === 'side') { const t = D.pick; D.pick = null; send('p:' + t + ':' + b.dataset.s); this.paint(D.s, D.s, false); }
  }
});
/* ---------- drawing ---------- */
const DOTS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const pips = (v, x, y) => DOTS[v].map((k) => '<circle cx="' + (x + 10 + k % 3 * 10) + '" cy="' + (y + 10 + Math.floor(k / 3) * 10) + '" r="3.900"/>').join('');
/* one tile lying down, centered on 0,0: 80 by 40 */
const tileIn = (t) => '<rect x="-39" y="-17" width="78" height="38" rx="6" fill="#a89a7c"/><rect x="-39" y="-19" width="78" height="37" rx="6" fill="#fbf6e9"/><path d="M0-14V13" stroke="#a89a7c" stroke-width="1.800"/><circle r="2.600" cy="-.5" fill="#c79a3a"/><g fill="#1a1715">' + pips(Math.floor(t / 7), -40, -20.5) + pips(t % 7, 0, -20.5) + '</g>';
const tileSvg = (t, flat) => flat ? '<svg viewBox="-40 -20 80 42" aria-hidden="true">' + tileIn(t) + '</svg>' : '<svg viewBox="0 0 42 82" aria-hidden="true"><rect x="1" y="4" width="40" height="78" rx="7" fill="#a89a7c"/><rect x="1" y="1" width="40" height="78" rx="7" fill="#fbf6e9"/><path d="M6 40H36" stroke="#a89a7c" stroke-width="1.800"/><circle cx="21" cy="40" r="2.600" fill="#c79a3a"/><g fill="#1a1715">' + pips(Math.floor(t / 7), 1, 0) + pips(t % 7, 1, 40) + '</g></svg>';
/* where every tile lies, in halves of a tile. The first tile sits in the middle; the right side runs along and then turns down
   at the edge, the left side does the same going up. A double lies across the line */
function layout(c, o, half) {
  const out = [], first = c[o], d0 = isDbl(first), e = d0 ? .5 : 1; out[o] = { x: 0, y: 0, r: d0 ? 90 : 0 };
  const run = (list, s) => {
    let x = e * s, y = 0, dir = 0, turn = 0, low = 0, db = d0; /* dir 0 along the row (s says which way), 1 going down (or up) */ let h = s;
    list.forEach(([i, t]) => {
      const dbl = isDbl(t), len = dbl ? 1 : 2;
      if (!dir && Math.abs(x + h * len) > half && h * x > 0) { const cx = x - h * .5, k = db ? 1 : .5; x = cx; y += s * k; dir = 1; low = 0; }
      else if (dir && low >= 2 && !db) { y -= s * .5; h = -h; x += h * .5; dir = 0; turn++; }
      const ang = dir ? (s > 0 ? 90 : -90) : (h > 0 ? 0 : 180), px = dir ? x : x + h * len / 2, py = dir ? y + s * len / 2 : y;
      out[i] = { x: px, y: py, r: ang + (dbl ? 90 : 0) + (s < 0 ? 180 : 0) }; if (dir) { y += s * len; low += len; } else x += h * len; db = dbl;
    });
    return { x, y, dir, h, db, s, low };
  };
  out.R = run(c.map((t, i) => [i, t]).slice(o + 1), 1); out.L = run(c.map((t, i) => [i, t]).slice(0, o).reverse(), -1); return out;
}
const span = (L) => { let a = 9e9, b = -9e9, c = 9e9, d = -9e9; L.forEach((q) => { const v = Math.abs(q.r % 180) === 90, w = v ? .5 : 1, h = v ? 1 : .5; a = Math.min(a, q.x - w); b = Math.max(b, q.x + w); c = Math.min(c, q.y - h); d = Math.max(d, q.y + h); }); return { w: b - a, h: d - c, cx: (a + b) / 2, cy: (c + d) / 2 }; };
/* the line on the table. Each tile keeps its own element, so when the line gets long everything slides and shrinks together */
function chain(s, g) {
  const el = $('#ch'), box = $('#tbl'), W = box.clientWidth - 44, Hh = box.clientHeight - 40; if (!s.c.length) { el.innerHTML = '<p class="open">' + (s.ph === 'play' ? 'First tile goes here' : '') + '</p>'; return; }
  const op = el.querySelector('.open'); if (op) op.remove(); let c = s.c, o = s.o; const pick = D.pick != null ? D.pick : null, half = Math.max(5, Math.min(12, Math.round(W / Hh * 5.4)));
  const L = layout(c, o, half), ghosts = []; if (pick != null) ['l', 'r'].forEach((side) => { const v = side === 'l' ? headOf(c) : tailOf(c), a = Math.floor(pick / 7), b = pick % 7, out = a === v ? b : a, cc = side === 'l' ? [out * 7 + v].concat(c) : c.concat([v * 7 + out]), q = layout(cc, side === 'l' ? o + 1 : o, half)[side === 'l' ? 0 : cc.length - 1]; ghosts.push([side, q, cc[side === 'l' ? 0 : cc.length - 1]]); });
  const sp = span(L.concat(ghosts.map((q) => q[1]))), k = Math.min(W / sp.w, Hh / sp.h, innerWidth < 700 ? 44 : 58) / 40; el.style.transform = 'translate(-50%,-50%) scale(' + k.toFixed(3) + ') translate(' + (-sp.cx * 40).toFixed(1) + 'px,' + (-sp.cy * 40).toFixed(1) + 'px)';
  const seen = {}; c.forEach((t, i) => {
    const key = 'k' + KEY(t), q = L[i], tf = 'translate(' + (q.x * 40).toFixed(1) + 'px,' + (q.y * 40).toFixed(1) + 'px) rotate(' + q.r + 'deg)'; seen[key] = 1; let d = el.querySelector('[data-k="' + key + '"]'); if (!d) {
      d = document.createElement('div'); d.className = 'dm'; d.dataset.k = key; d.innerHTML = '<svg viewBox="-40 -22 80 44" role="img" aria-label="' + NAMET(t) + '">' + tileIn(t) + '</svg>'; el.append(d);
      if (g && g.k === KEY(t) && !calm) { const from = g.i === D.me && !D.wt && D.from || ($('.seat[data-i="' + g.i + '"]') || box).getBoundingClientRect(), r = box.getBoundingClientRect(), fx = ((from.left + from.width / 2 - r.left - r.width / 2) / k + sp.cx * 40).toFixed(1), fy = ((from.top + from.height / 2 - r.top - r.height / 2) / k + sp.cy * 40).toFixed(1); d.style.zIndex = 5; d.animate([{ transform: 'translate(' + fx + 'px,' + fy + 'px) rotate(' + (q.r - 60) + 'deg) scale(1.25)' }, { transform: tf + ' scale(1.3)', offset: .78, easing: 'ease-in' }, { transform: tf }], { duration: 420, easing: 'cubic-bezier(.3,.1,.3,1)' }).onfinish = () => { d.style.zIndex = ''; }; D.from = null; }
    } d.style.transform = tf; d.classList.toggle('new', !!g && g.k === KEY(t));
  }); el.querySelectorAll('.dm').forEach((d) => { if (!seen[d.dataset.k]) d.remove(); }); el.querySelectorAll('.gh').forEach((d) => d.remove());
  ghosts.forEach(([side, q, t]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gh'; b.dataset.act = 'side'; b.dataset.s = side; b.setAttribute('aria-label', side === 'l' ? 'Play on the left end' : 'Play on the right end'); b.innerHTML = '<svg viewBox="-40 -22 80 44">' + tileIn(t) + '</svg>'; b.style.transform = 'translate(' + q.x * 40 + 'px,' + q.y * 40 + 'px) rotate(' + q.r + 'deg)'; el.append(b); });
}
/* sounds and call-outs for what just happened */
function heard(s, g) {
  if (g.k != null) { const at = calm ? 0 : .3; hiss(.035, .5, 1900, at); tone(980, .03, 'square', .05, 500, at); hiss(.05, .3, 700, at + .02); if (g.p) setTimeout(() => D.s && D.s.sid === s.sid && flash('+' + g.p, who(s, g.i) + vb(g.i, ' make ', ' makes ') + g.p), calm ? 0 : 380); }
  else if (g.x) { [0, .16].forEach((t) => { tone(130, .09, 'triangle', .3, 70, t); hiss(.05, .4, 300, t); }); flash('Knock knock', who(s, g.i) + (g.i === D.me && !D.wt ? ' can\'t go' : ' can\'t go')); if (!calm) shake($('#tbl'), 3); }
  else if (g.d) for (let i = 0; i < Math.min(6, g.d); i++) hiss(.05, .2, 2300, i * .09);
}
