/* ---------- Turf: paint the streets around a block and the block is yours ---------- */
/* streets are numbered: the ones running across first (row by row), then the ones running up and down */
SC = ['#e0452c', '#2f7bd9', '#f0b01e', '#3da05a']; TURN = 22000;
const INKC = ['#fff', '#fff', '#231b05', '#fff'], SIZES = { s: [5, 4], m: [7, 5], l: [9, 6] }, WORTH = [1, 2, 3];
const nh = (w, h) => w * (h + 1), ne = (w, h) => w * (h + 1) + h * (w + 1);
const sides = (w, h, b) => { const x = b % w, y = Math.floor(b / w), o = nh(w, h); return [y * w + x, (y + 1) * w + x, o + y * (w + 1) + x, o + y * (w + 1) + x + 1]; };
const near = (w, h, e) => { const o = nh(w, h), L = []; if (e < o) { const x = e % w, y = Math.floor(e / w); if (y > 0) L.push((y - 1) * w + x); if (y < h) L.push(y * w + x); } else { const q = e - o, x = q % (w + 1), y = Math.floor(q / (w + 1)); if (x > 0) L.push(y * w + x - 1); if (x < w) L.push(y * w + x); } return L; };
const GAME = Object.assign({}, TABLE, {
  g: 'tf', key: 'turf', pace: 620, logo: 'Turf', tag: 'Paint the streets. Close off a block and it\'s yours, then you go again.', goText: 'Start painting',
  opts: [{ k: 'map', l: 'Map', d: 'm', v: [['s', 'Small'], ['m', 'Medium'], ['l', 'Big']] }, { k: 'rl', l: 'Rollers', d: 1, v: [[1, 'On'], [0, 'Off']] }],
  how: '<ul><li>On your turn, paint one street.</li><li>Paint the last street around a block and the block is yours. <b>Then you go again.</b></li><li>Most blocks are worth 1. Corner stores are worth 2 and ball courts are worth 3.</li><li>Careful: painting the third side of a block hands it to the next player.</li><li><b>Roller</b>: once a match, paint two streets in one turn. Save it for when the safe streets run out.</li><li>When every block is taken, the most points wins. If that\'s a tie, more blocks wins.</li></ul>',
  art() { const w = 4, h = 4, cut = nh(w, h), s = { w, h, t: '0010020001000010', e: '', b: '' }, own = { 0: 0, 1: 0, 5: 1, 6: 1, 10: 2, 15: 3 }, E = Array(ne(w, h)).fill('.'); Object.entries(own).forEach(([b, o]) => sides(w, h, +b).forEach((e) => { if (E[e] === '.') E[e] = o; })); E[cut + 2] = 2; E[14] = 3; s.e = E.join(''); s.b = Array.from({ length: 16 }, (_, b) => own[b] == null ? '.' : own[b]).join(''); return '<svg viewBox="-30 -30 460 460"><g transform="rotate(-6 200 200)">' + mapArt(s, ['R', 'T', 'M', 'K']) + '</g></svg>'; },
  hostStart(ps) {
    const [w, h] = SIZES[R.opt.map] || SIZES.m, n = w * h, t = Array(n).fill(0), sp = shuffle([...Array(n).keys()]), b3 = Math.max(1, Math.round(n / 17)), b2 = Math.round(n / 7); sp.slice(0, b3).forEach((b) => { t[b] = 2; }); sp.slice(b3, b3 + b2).forEach((b) => { t[b] = 1; }); /* two players can't tie: the points always add up to an odd number */ if (t.reduce((a, q) => a + WORTH[q], 0) % 2 === 0) t[sp[b3 + b2]] = 1;
    this.deal(ps, { w, h, t: t.join(''), e: Array(ne(w, h)).fill(-1), b: Array(n).fill(-1), sc: ps.map(() => 0), rl: ps.map(() => +R.opt.rl ? 1 : 0), x: 0, sd: rnd(9999) }); H.turn = rnd(ps.length); H.at = pnow() + 900;
  },
  value: (i) => H.sc[i] + H.b.filter((o) => o === i).length / 100,
  got(i, a) { if (a[0] === 'e') this.play(i, +a[2]); else if (a[0] === 'r') this.roll(i); },
  roll(i) { if (!H.rl[i] || H.x) return; H.rl[i] = 0; H.x = 1; H.log = { i, t: 'Two streets', r: 1 }; this.moved(i); },
  play(i, e) {
    if (!(e >= 0 && e < H.e.length) || H.e[e] >= 0) return; H.e[e] = i; const got = near(H.w, H.h, e).filter((b) => H.b[b] < 0 && sides(H.w, H.h, b).every((q) => H.e[q] >= 0)); got.forEach((b) => { H.b[b] = i; H.sc[i] += WORTH[+H.t[b]]; });
    H.log = { i, t: '', e, b: got, p: got.reduce((a, b) => a + WORTH[+H.t[b]], 0) }; if (H.b.every((b) => b >= 0)) { this.finish(this.order((k) => this.value(k))); return; }
    if (got.length) this.moved(i); else if (H.x) { H.x = 0; this.moved(i); } else { this.moved(this.after(i)); }
  },
  after(i) { H.x = 0; return TABLE.after.call(this, i); },
  late(i) { this.play(i, this.pick(1)); },
  /* ---- the computer ---- */
  open: () => H.e.map((o, e) => o < 0 ? e : -1).filter((e) => e >= 0),
  cnt: (E, b) => sides(H.w, H.h, b).reduce((a, q) => a + (E[q] >= 0 ? 1 : 0), 0),
  /* what the next player could take in a row after street e is painted */
  gift(e) { const E = H.e.slice(), B = H.b.slice(); E[e] = 9; let v = 0, go = true; while (go) { go = false; for (let b = 0; b < B.length; b++) if (B[b] < 0) { const s = sides(H.w, H.h, b), n = s.filter((q) => E[q] < 0); if (n.length < 2) { n.forEach((q) => { E[q] = 9; }); B[b] = 9; v += WORTH[+H.t[b]]; go = true; } } } return v; },
  /* few streets left: play it out to the end */
  solve(open) {
    const n = open.length, at = new Map(open.map((e, k) => [e, k])), bl = H.b.map((o, b) => o < 0 ? b : -1).filter((b) => b >= 0).map((b) => [sides(H.w, H.h, b).reduce((m, q) => at.has(q) ? m | 1 << at.get(q) : m, 0), WORTH[+H.t[b]]]), memo = new Map();
    const go = (m) => { if (!m) return [0, -1]; const c = memo.get(m); if (c) return c; let best = -1e9, bk = -1; for (let k = 0; k < n; k++) if (m >> k & 1) { const r = m & ~(1 << k); let g = 0; bl.forEach(([q, v]) => { if (q >> k & 1 && !(q & r)) g += v; }); const v = g ? g + go(r)[0] : -go(r)[0]; if (v > best) { best = v; bk = k; } } const out = [best, bk]; memo.set(m, out); return out; };
    return open[go((1 << n) - 1)[1]];
  },
  pick(lv) {
    const open = this.open(), done = open.filter((e) => near(H.w, H.h, e).some((b) => H.b[b] < 0 && this.cnt(H.e, b) === 3)); if (lv === 0 && Math.random() < .35) return open[rnd(open.length)];
    if (lv > 1 && open.length <= 13 && !H.x) return this.solve(open); if (done.length) return done.sort((a, b) => near(H.w, H.h, b).filter((q) => this.cnt(H.e, q) === 3).length - near(H.w, H.h, a).filter((q) => this.cnt(H.e, q) === 3).length)[0];
    const safe = open.filter((e) => near(H.w, H.h, e).every((b) => this.cnt(H.e, b) < 2)); if (safe.length) return safe[rnd(safe.length)]; return shuffle(open).map((e) => [this.gift(e), e]).sort((a, b) => a[0] - b[0])[0][1];
  },
  think(i) { const lv = this.level(); if (lv && H.rl[i] && !H.x) { const open = this.open(), safe = open.filter((e) => near(H.w, H.h, e).every((b) => this.cnt(H.e, b) < 2)), any = open.some((e) => near(H.w, H.h, e).some((b) => H.b[b] < 0 && this.cnt(H.e, b) === 3)); if (safe.length === 2 && !any) { this.roll(i); return; } } this.play(i, this.pick(lv)); },
  pub: () => ({ w: H.w, h: H.h, t: H.t, e: H.e.map((o) => o < 0 ? '.' : o).join(''), b: H.b.map((o) => o < 0 ? '.' : o).join(''), sc: H.sc, rl: H.rl, x: H.x, sd: H.sd }),
  tally: (s, i) => plural(s.sc[i], 'point') + ', ' + plural([...s.b].filter((o) => +o === i && o !== '.').length, 'block'),
  html: () => '<div class="t">' + hud('<b class="net" id="rc"></b>') + '<div class="seats" id="seats"></div><div class="mid" id="mid"><svg id="map" class="map" preserveAspectRatio="xMidYMid meet"></svg></div><div class="ft"><div class="msg" id="msg" role="status"></div></div></div><div id="over"></div>',
  fresh(s) { const m = $('#map'); m.setAttribute('viewBox', '-22 -22 ' + (s.w * 100 + 44) + ' ' + (s.h * 100 + 44)); m.innerHTML = mapArt(s, s.ps.map((p) => p.n[0].toUpperCase()), 1); },
  paint(s, P, isNew) {
    if (!$('#map') || !$('#map').firstChild) return; const mine = my(), g = s.log || {}; seatRow(s, (i) => '<b class="pt">' + s.sc[i] + '</b> ' + (s.sc[i] === 1 ? 'point' : 'points') + (s.rl[i] ? '<i class="rl" title="Roller ready">' + ROLLER + '</i>' : ''));
    const m = $('#map'); m.style.setProperty('--me', SC[D.me % 4]); m.classList.toggle('my', mine);
    if (P && isNew) { const L = s.ps.map((p) => p.n[0].toUpperCase()); for (let e = 0; e < s.e.length; e++) if (s.e[e] !== '.' && P.e[e] === '.') { const h = m.querySelector('.hit[data-e="' + e + '"]'); if (h) h.remove(); m.querySelector('#pt').insertAdjacentHTML('beforeend', stroke(s, e, +s.e[e], 1)); hiss(.26, .2, 2700); hiss(.12, .12, 5200, .05); } [...s.b].forEach((o, b) => { if (o !== '.' && P.b[b] === '.') { m.querySelector('#cl').insertAdjacentHTML('beforeend', claim(s, b, +o, L[+o], 1)); hiss(.34, .24, 1900, .2); tone([392, 440, 523, 587][+o], .2, 'triangle', .12, 0, .24); } }); m.querySelectorAll('.lastp').forEach((q) => q.classList.remove('lastp')); const l = m.querySelector('.st[data-e="' + g.e + '"]'); if (l) l.classList.add('lastp'); if (g.r) flash('Roller', who(s, g.i) + vb(g.i, ' paint', ' paints') + ' two streets'); else if (g.p > 2) flash('+' + g.p, who(s, g.i)); }
    $('#msg').innerHTML = s.over ? '' : D.wt || s.turn !== D.me ? esc(s.ps[s.turn].n) + '\'s turn' : (s.x ? 'Two streets this turn' : g.i === D.me && g.b && g.b.length ? 'Yours. Go again' : 'Your turn. Paint a street') + (mine && s.rl[D.me] && !s.x ? '<button class="bt sm" type="button" data-act="roll">' + ROLLER + 'Use your roller</button>' : '');
  },
  click(a, b) { if (a === 'solo') localGame(this.foes); else if (a === 'edge') { if (my() && D.s.e[+b.dataset.e] === '.') { b.classList.add('go'); send('e:' + b.dataset.e); } } else if (a === 'roll') send('r'); }
});
const ROLLER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 3h15v6H3zM19 5h2.500v7H12v3h1.500v7h-4v-7H11v-5h8.500V7H19z"/></svg>';
/* ---------- the map, seen from above ---------- */
const rngOf = (n) => { let a = mix('turf', n) || 1; return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const ROOF = [['#a3563f', '#8d4633'], ['#b39a78', '#9a8160'], ['#8f8a80', '#777267'], ['#7d8a93', '#69767f'], ['#c2a878', '#a88e60'], ['#8a6f62', '#735a4e']];
const seedOf = (s) => (s.sd | 0) * 131 + s.w;
function roof(s, b) {
  const x = b % s.w * 100 + 14, y = Math.floor(b / s.w) * 100 + 14, t = +s.t[b], r = rngOf(seedOf(s) + b * 7), z = (d) => '<g transform="translate(' + x + ' ' + y + ')">' + d + '</g>', bx = (a, c, w, h, f, e) => '<rect x="' + a + '" y="' + c + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (e || '') + '/>', sh = 'rgba(0,0,0,.3)', num = (n, f, k) => '<g transform="translate(58 58)"><circle r="12" fill="' + f + '"/><text y="6" font-size="17" font-weight="700" text-anchor="middle" fill="' + k + '">' + n + '</text></g>';
  if (t === 2) return z(bx(0, 0, 72, 72, '#3f7f56') + bx(7, 7, 58, 58, '#c4633a') + '<g fill="none" stroke="#f6efe0" stroke-width="2.200"><path d="M7 7H65V65H7ZM7 36H65M26 7V20H46V7M26 65V52H46V65"/><circle cx="36" cy="36" r="8"/></g>' + num(3, '#f6efe0', '#1d1c1a'));
  if (t === 1) return z(bx(4, 5, 72, 72, sh) + bx(0, 0, 72, 72, '#d9c8a4') + bx(5, 5, 62, 44, '#bfae8b') + bx(12, 11, 20, 15, '#8b8f92') + bx(15, 14, 14, 9, '#6d7174') + '<g>' + [0, 1, 2, 3, 4, 5].map((k) => bx(k * 12, 52, 12, 20, k % 2 ? '#f6efe0' : '#b5382c')).join('') + '</g><path d="M0 72H72" stroke="#00000044" stroke-width="3"/>' + num(2, '#1d1c1a', '#f6efe0'));
  const [c, e] = ROOF[Math.floor(r() * ROOF.length)], two = r() < .45, L = [], v = r() < .5; if (two) { const c2 = ROOF[Math.floor(r() * ROOF.length)], a = 28 + Math.floor(r() * 14); L.push(bx(4, 5, 72, 72, sh)); L.push(v ? bx(0, 0, a, 72, e) + bx(3, 3, a - 6, 66, c) + bx(a, 0, 72 - a, 72, c2[1]) + bx(a + 3, 3, 66 - a, 66, c2[0]) : bx(0, 0, 72, a, e) + bx(3, 3, 66, a - 6, c) + bx(0, a, 72, 72 - a, c2[1]) + bx(3, a + 3, 66, 66 - a, c2[0])); } else L.push(bx(4, 5, 72, 72, sh) + bx(0, 0, 72, 72, e) + bx(4, 4, 64, 64, c));
  const spots = [[10, 10], [44, 10], [10, 44], [44, 44]].sort(() => r() - .5).slice(0, 2 + Math.floor(r() * 2)); spots.forEach(([a, d]) => { const k = r(); L.push(k < .3 ? '<ellipse cx="' + (a + 13) + '" cy="' + (d + 13) + '" rx="10" ry="10" fill="' + sh + '"/><circle cx="' + (a + 9) + '" cy="' + (d + 9) + '" r="10" fill="#6d4a33"/><circle cx="' + (a + 9) + '" cy="' + (d + 9) + '" r="4" fill="#8f6547"/><path d="M' + (a - 1) + ' ' + (d + 9) + 'h20M' + (a + 9) + ' ' + (d - 1) + 'v20" stroke="#50341f" stroke-width="1.500"/>' : k < .55 ? bx(a + 2, d + 2, 17, 13, sh) + bx(a, d, 17, 13, '#c9ccc9') + '<circle cx="' + (a + 8.5) + '" cy="' + (d + 6.5) + '" r="4.500" fill="#8a8f8e"/>' : k < .78 ? bx(a, d, 18, 16, '#8fb7c4') + '<path d="M' + (a + 6) + ' ' + d + 'v16M' + (a + 12) + ' ' + d + 'v16M' + a + ' ' + (d + 8) + 'h18" stroke="#e8efe9" stroke-width="1.500"/>' : bx(a, d, 18, 17, '#5b8a45') + '<circle cx="' + (a + 5) + '" cy="' + (d + 5) + '" r="3.500" fill="#7bb05c"/><circle cx="' + (a + 12) + '" cy="' + (d + 11) + '" r="4" fill="#467236"/>'); }); return z(L.join(''));
}
/* where a street starts and which way it runs */
const line = (s, e) => { const o = nh(s.w, s.h); if (e < o) return [e % s.w * 100, Math.floor(e / s.w) * 100, 1, 0]; const q = e - o; return [q % (s.w + 1) * 100, Math.floor(q / (s.w + 1)) * 100, 0, 1]; };
/* a street painted by hand: never quite straight, with a few drops beside it */
function stroke(s, e, o, now) {
  const [x, y, dx, dy] = line(s, e), r = rngOf(seedOf(s) * 3 + e * 13), j = () => (r() - .5) * 5, p = (t, k) => (x + dx * t + dy * k).toFixed(1) + ' ' + (y + dy * t + dx * k).toFixed(1), c = SC[o % 4], d = 'M' + p(4, j()) + 'C' + p(34, j() * 1.6) + ' ' + p(66, j() * 1.6) + ' ' + p(96, j()); let q = '';
  for (let k = 0; k < 5; k++) { const t = 10 + r() * 80, w = (r() < .5 ? -1 : 1) * (10 + r() * 4); q += '<circle cx="' + (x + dx * t + dy * w).toFixed(1) + '" cy="' + (y + dy * t + dx * w).toFixed(1) + '" r="' + (.8 + r() * 1.5).toFixed(1) + '" fill="' + c + '"/>'; }
  return '<g class="st' + (now ? ' now' : '') + '" data-e="' + e + '"><path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="13" stroke-linecap="round" pathLength="100"/><path d="' + d + '" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="3" stroke-linecap="round" pathLength="100"/>' + q + '</g>';
}
/* a block that's been taken: a coat of paint over the roof and a tag on top */
function claim(s, b, o, letter, now) {
  const x = b % s.w * 100 + 50, y = Math.floor(b / s.w) * 100 + 50, r = rngOf(seedOf(s) * 5 + b * 11), a = (r() - .5) * 26, c = SC[o % 4], v = WORTH[+s.t[b]];
  return '<g transform="translate(' + x + ' ' + y + ')"><g class="cl' + (now ? ' now' : '') + '"><rect x="-37" y="-37" width="74" height="74" rx="5" fill="' + c + '" opacity=".86"/><g transform="rotate(' + a.toFixed(1) + ')"><text y="19" font-size="56" text-anchor="middle" fill="' + INKC[o % 4] + '" class="tg">' + esc(letter) + '</text></g><path d="M' + (-14 + r() * 28).toFixed(1) + ' 20v' + (8 + r() * 9).toFixed(1) + '" stroke="' + INKC[o % 4] + '" stroke-width="2.600" stroke-linecap="round"/>' + (v > 1 ? '<text x="28" y="33" font-size="18" font-weight="700" text-anchor="middle" fill="' + INKC[o % 4] + '">' + v + '</text>' : '') + '</g></g>';
}
function mapArt(s, L, live) {
  const W = s.w * 100, Hh = s.h * 100; let g = '<rect x="-22" y="-22" width="' + (W + 44) + '" height="' + (Hh + 44) + '" rx="12" fill="#33353a"/>'; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) g += '<rect x="' + (x * 100 + 10) + '" y="' + (y * 100 + 10) + '" width="80" height="80" rx="4" fill="#b9b3a5"/>';
  let ds = ''; for (let y = 0; y <= s.h; y++) ds += 'M14 ' + y * 100 + 'H' + W; for (let x = 0; x <= s.w; x++) ds += 'M' + x * 100 + ' 14V' + Hh; g += '<path d="' + ds + '" stroke="#e8c65a" stroke-width="1.800" stroke-dasharray="9 9" fill="none" opacity=".8"/>';
  for (let b = 0; b < s.w * s.h; b++) g += roof(s, b); g += '<g id="' + (live ? 'cl' : '') + '">' + [...s.b].map((o, b) => o === '.' ? '' : claim(s, b, +o, L[+o])).join('') + '</g><g id="' + (live ? 'pt' : '') + '">' + [...s.e].map((o, e) => o === '.' ? '' : stroke(s, e, +o)).join('') + '</g>';
  for (let y = 0; y <= s.h; y++) for (let x = 0; x <= s.w; x++) g += '<circle cx="' + x * 100 + '" cy="' + y * 100 + '" r="8.500" fill="#23252a"/><circle cx="' + x * 100 + '" cy="' + y * 100 + '" r="5.500" fill="#f4efe4"/>';
  if (live) for (let e = 0; e < s.e.length; e++) if (s.e[e] === '.') { const [x, y, dx, dy] = line(s, e), P = [[x, y], [x + dx * 50 + dy * 44, y + dy * 50 + dx * 44], [x + dx * 100, y + dy * 100], [x + dx * 50 - dy * 44, y + dy * 50 - dx * 44]]; g += '<g class="hit" data-act="edge" data-e="' + e + '" role="button" tabindex="0" aria-label="Paint a street: ' + (dx ? 'across' : 'down') + ', row ' + (y / 100 + 1) + ', column ' + (x / 100 + 1) + '"><path d="M' + P.map((p) => p.join(' ')).join('L') + 'Z" fill="transparent"/><path class="pv" d="M' + (x + dx * 6) + ' ' + (y + dy * 6) + 'L' + (x + dx * 94) + ' ' + (y + dy * 94) + '" stroke-width="13" stroke-linecap="round"/></g>'; }
  return g;
}
