/* ---------- Four Cans: line up four of your flavor in the vending machine ---------- */
/* the machine is 7 across and 6 up. A cell is row * 7 + column, and row 0 is the bottom */
SC = ['#e8701a', '#5f3fa8']; TURN = 20000;
const FLAV = ['Orange', 'Grape'], CO = 7, RO = 6, MID = [3, 2, 4, 1, 5, 0, 6];
const LINES4 = (() => { const L = []; for (let r = 0; r < RO; r++) for (let c = 0; c < CO; c++) [[0, 1], [1, 0], [1, 1], [1, -1]].forEach(([a, b]) => { const r3 = r + a * 3, c3 = c + b * 3; if (r3 < RO && c3 >= 0 && c3 < CO) L.push([0, 1, 2, 3].map((k) => (r + a * k) * CO + c + b * k)); }); return L; })();
const winsOf = (b, who) => { const out = new Set(); LINES4.forEach((l) => { if (l.every((k) => b[k] === who)) l.forEach((k) => out.add(k)); }); return [...out]; };
const rowOf = (b, c) => { for (let r = 0; r < RO; r++) if (b[r * CO + c] < 0) return r; return -1; };
const kickOut = (b, c) => { const g = b[c]; for (let r = 0; r < RO; r++) b[r * CO + c] = r < RO - 1 ? b[(r + 1) * CO + c] : -1; return g; }, kickBack = (b, c, g) => { for (let r = RO - 1; r > 0; r--) b[r * CO + c] = b[(r - 1) * CO + c]; b[c] = g; };
const has4 = (b, p, k) => { const r = Math.floor(k / CO), c = k % CO; for (const [a, d] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { let n = 1; for (const s of [1, -1]) for (let q = 1; q < 4; q++) { const y = r + a * q * s, x = c + d * q * s; if (y < 0 || y >= RO || x < 0 || x >= CO || b[y * CO + x] !== p) break; n++; } if (n > 3) return true; } return false; };
const GAME = Object.assign({}, TABLE, {
  g: 'fc', key: 'fourcans', max: 2, foes: 1, pace: 700, logo: 'Four Cans', tag: 'Drop your cans in the machine and line up four. You get one kick a round, and a kick changes everything.', goText: 'Drop a can',
  opts: [{ k: 'to', l: 'Play to', d: 2, v: [[1, '1 win'], [2, '2 wins'], [3, '3 wins']] }, { k: 'kk', l: 'Kicks', d: 1, v: [[1, 'On'], [0, 'Off']] }],
  how: '<ul><li>Take turns dropping a can into one of the seven columns. It falls to the lowest open spot.</li><li>Four of your cans in a row wins the round: across, up and down, or on a slant.</li><li><b>Kick the machine</b>: once a round, use your turn to knock the bottom can out of any column. Everything above it drops by one.</li><li>If a kick lines up four for both of you, the person who kicked gets the round.</li><li>If the machine fills up, nobody gets the round and the other player starts the next one.</li></ul>',
  art() { const b = Array(42).fill('.'), put = (t, o) => t.forEach((k) => { b[k] = o; }); put([1, 3, 9, 16, 11, 18, 24, 4], '0'); put([2, 10, 17, 5, 12, 0, 25], '1'); return '<svg viewBox="-40 -36 756 790"><g transform="rotate(4 340 350)">' + machine() + '<g>' + b.map((o, k) => o === '.' ? '' : '<g transform="translate(' + cellX(k % CO) + ' ' + cellY(Math.floor(k / CO)) + ')">' + can(+o) + '</g>').join('') + '</g>' + GLASS + '</g></svg>'; },
  hostStart(ps) { this.deal(ps, { w: ps.map(() => 0), to: +R.opt.to || 2, kk: +R.opt.kk ? 1 : 0, rd: 0, first: rnd(2) }); this.lay(); },
  value: (i) => H.w[i],
  lay() { Object.assign(H, { b: Array(CO * RO).fill(-1), k: [H.kk, H.kk], ph: 'play', log: null, res: null }); H.rd++; H.turn = H.first; H.first = 1 - H.first; H.n++; H.at = pnow() + 700; },
  round() { this.lay(); push(); this.bot(); },
  got(i, a) { const c = +a[2]; if (!(c >= 0 && c < CO)) return; if (a[0] === 'd') this.drop(i, c); else if (a[0] === 'x') this.kick(i, c); },
  drop(i, c) { const r = rowOf(H.b, c); if (r < 0) return; const k = r * CO + c; H.b[k] = i; H.log = { i, t: '', c, r }; this.check(i); },
  kick(i, c) { if (!H.k[i] || H.b[c] < 0) return; H.k[i] = 0; const g = kickOut(H.b, c); H.log = { i, t: '', c, x: 1, g }; this.check(i); },
  check(i) {
    let w = -1, cells = winsOf(H.b, i); if (cells.length) w = i; else { cells = winsOf(H.b, 1 - i); if (cells.length) w = 1 - i; } const full = H.b.every((v) => v >= 0);
    if (w >= 0 || (full && !H.k[1 - i])) { H.res = { w, cells }; H.ph = 'end'; H.wait = pnow() + 5200; H.think = -1; if (w >= 0) { H.w[w]++; if (H.w[w] >= H.to) { this.finish([w, 1 - w]); return; } } H.n++; push(); return; } this.moved(1 - i);
  },
  late(i) { const c = MID.filter((q) => rowOf(H.b, q) >= 0); if (c.length) this.drop(i, c[rnd(c.length)]); else this.kick(i, rnd(CO)); },
  /* ---- the computer: looks a few turns ahead ---- */
  think(i) {
    const lv = this.level(), b = H.b.slice(), deep = [2, 4, 7][lv], kk = H.k.slice(), W = [0, 1, 5, 22];
    const rate = (p) => { let v = 0; for (const l of LINES4) { let a = 0, d = 0; for (const k of l) { if (b[k] === p) a++; else if (b[k] >= 0) d++; } if (!d) v += W[a]; else if (!a) v -= W[d]; } return v; };
    const go = (p, d, al, be, top) => {
      let best = -1e9, mv = null, any = false; const order = top ? MID.slice().sort((x, y) => Math.abs(x - 3) - Math.abs(y - 3) + (Math.random() - .5)) : MID;
      for (const c of order) { const r = rowOf(b, c); if (r < 0) continue; any = true; const k = r * CO + c; b[k] = p; let v = has4(b, p, k) ? 1000 + d : d <= 1 ? rate(p) : -go(1 - p, d - 1, -be, -al)[0]; b[k] = -1; if (top && lv === 0) v += rnd(26); if (v > best) { best = v; mv = ['d', c]; } if (v > al) al = v; if (al >= be) return [best, mv]; }
      if (kk[p] && d >= deep - 2) for (const c of order) { if (b[c] < 0) continue; any = true; const g = kickOut(b, c); kk[p] = 0; let v = winsOf(b, p).length ? 1000 + d : winsOf(b, 1 - p).length ? -1000 - d : d <= 1 ? rate(p) : -go(1 - p, d - 1, -be, -al)[0]; kk[p] = 1; kickBack(b, c, g); if (top) v -= 14; if (v > best) { best = v; mv = ['k', c]; } if (v > al) al = v; if (al >= be) return [best, mv]; }
      return any ? [best, mv] : [0, mv];
    };
    if (lv === 0 && Math.random() < .25) { this.late(i); return; } const m = go(i, deep, -1e9, 1e9, 1)[1]; if (!m) this.late(i); else if (m[0] === 'd') this.drop(i, m[1]); else this.kick(i, m[1]);
  },
  pub: () => ({ b: H.b.map((v) => v < 0 ? '.' : v).join(''), k: H.k, w: H.w, to: H.to, kk: H.kk, rd: H.rd, res: H.res }),
  tally: (s, i) => plural(s.w[i], 'win'), endWait: 2300,
  html: () => '<div class="t">' + hud('<b class="net" id="rc"></b><b id="goal"></b>') + '<div class="seats" id="seats"></div><div class="mid" id="mid"><svg id="mc" class="mc" viewBox="0 0 676 706" preserveAspectRatio="xMidYMid meet"></svg></div><div class="ft"><div class="msg" id="msg" role="status"></div></div></div><div id="over"></div>',
  fresh() { D.kick = false; $('#mc').innerHTML = machine(1) + '<g id="cans"></g><g id="ghost"></g>' + GLASS + '<g id="cols">' + Array.from({ length: CO }, (_, c) => '<g class="col" data-act="col" data-c="' + c + '" role="button" tabindex="0" aria-label="Column ' + (c + 1) + '"><rect x="' + (30 + c * 88) + '" y="92" width="88" height="516" fill="#fff" opacity="0"/><g class="bo" transform="translate(' + cellX(c) + ' 634)">' + BOOT + '</g></g>').join('') + '</g>'; D.stack = null; },
  clean() { D.kick = false; D.stack = null; },
  paint(s, P, isNew) {
    if (!$('#cans')) return; const g = s.log || {}, mine = my(); if (!mine) D.kick = false; seatRow(s, (i) => FLAV[i] + '<i class="wn" aria-label="' + plural(s.w[i], 'win') + '">' + Array.from({ length: s.to }, (_, k) => '<svg viewBox="-34 -42 68 84" class="' + (k < s.w[i] ? '' : 'no') + '">' + can(i) + '</svg>').join('') + '</i>');
    $('#goal').textContent = s.to > 1 ? 'Round ' + s.rd + ', first to ' + s.to : ''; const m = $('#mc'), last = P && isNew && P.rd === s.rd && s.n === P.n + 1 ? g : null; this.stack(s, last, !!(P && P.rd !== s.rd)); m.classList.toggle('my', mine); m.classList.toggle('kick', !!D.kick); m.dataset.me = D.me;
    $$('.col').forEach((e) => { const c = +e.dataset.c, ok = mine && (D.kick ? s.b[c] !== '.' : s.b[(RO - 1) * CO + c] === '.'); e.classList.toggle('ok', ok); e.setAttribute('aria-disabled', !ok); }); if (!mine) $('#ghost').innerHTML = '';
    const kb = mine && s.k[D.me] ? '<button class="bt sm" type="button" data-act="kick" aria-pressed="' + !!D.kick + '">' + (D.kick ? 'Never mind' : 'Kick the machine') + '</button>' : '';
    const r = s.res; $('#msg').innerHTML = r && s.ph !== 'play' ? '<span>' + (r.w < 0 ? 'The machine is full. Nobody gets that one' : who(s, r.w) + vb(r.w, ' get ', ' gets ') + 'the round') + '</span>' + (s.over ? '' : nextBtn()) : s.over ? '' : D.wt || s.turn !== D.me ? esc(s.ps[s.turn].n) + '\'s turn' : (D.kick ? 'Pick a column to kick' : 'Your turn. Pick a column') + kb;
  },
  /* keeps one element per can, so they fall instead of just showing up */
  stack(s, g, swap) {
    const box = $('#cans'), want = [...s.b], el = (o) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'g'); e.setAttribute('class', 'can'); e.innerHTML = can(+o); box.append(e); return e; }, at = (e, c, r) => { e.style.transform = 'translate(' + cellX(c) + 'px,' + cellY(r) + 'px)'; };
    const fall = (e, c, r0, r1, wait) => { at(e, c, r1); if (calm) return; const y0 = r0 > 5 ? 40 : cellY(r0), y1 = cellY(r1), d = Math.sqrt((y1 - y0) / 500) * 420, X = cellX(c), tf = (y, q) => 'translate(' + X + 'px,' + y + 'px) rotate(' + (q || 0) + 'deg)'; e.animate([{ transform: tf(y0), easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: tf(y1), offset: .7, easing: 'ease-out' }, { transform: tf(y1 - Math.min(16, (y1 - y0) * .08), 2), offset: .85, easing: 'ease-in' }, { transform: tf(y1) }], { duration: d / .7, delay: wait || 0, fill: 'backwards' }); const t = ((wait || 0) + d) / 1000; tone(240 + rnd(40), .09, 'triangle', .22, 120, t); hiss(.05, .3, 2600, t); };
    if (D.stack && g && !swap) {
      if (g.x) { const col = D.stack[g.c], e = col.shift(); if (e) { if (calm) e.remove(); else { const X = cellX(g.c); e.animate([{ transform: 'translate(' + X + 'px,' + cellY(0) + 'px)' }, { transform: 'translate(' + X + 'px,640px) rotate(50deg)', offset: .5 }, { transform: 'translate(' + (X + (X > 338 ? -60 : 60)) + 'px,668px) rotate(92deg)', offset: .75, opacity: 1 }, { transform: 'translate(' + (X + (X > 338 ? -80 : 80)) + 'px,668px) rotate(96deg)', opacity: 0 }], { duration: 900, delay: 160 }).onfinish = () => e.remove(); } } col.forEach((q, r) => fall(q, g.c, r + 1, r, 330)); tone(90, .3, 'square', .16, 40); hiss(.2, .5, 240); if (!calm) $('#mc').animate([0, 1, 2, 3, 4, 5, 6].map((k) => ({ transform: k === 6 ? 'none' : 'translateX(' + (k % 2 ? -1 : 1) * (12 - k * 2) + 'px) rotate(' + (k % 2 ? -.6 : .6) + 'deg)' })), { duration: 420 }); flash('Kicked!', who(s, g.i) + vb(g.i, ' kick', ' kicks') + ' column ' + (g.c + 1)); }
      else if (g.r != null) { const e = el(g.i); D.stack[g.c].push(e); fall(e, g.c, 6, g.r); }
    }
    const ok = D.stack && D.stack.every((col, c) => { let n = 0; for (let r = 0; r < RO; r++) if (want[r * CO + c] !== '.') n++; return n === col.length; });
    if (!ok || swap) { if (swap && !calm) hiss(.5, .25, 900); $$('.can', box).forEach((e) => { if (!e.getAnimations().length || swap) e.remove(); }); D.stack = Array.from({ length: CO }, (_, c) => { const L = []; for (let r = 0; r < RO; r++) { const o = want[r * CO + c]; if (o !== '.') { const e = el(o); at(e, c, r); L.push(e); } } return L; }); }
    const w = s.res && s.ph !== 'play' ? s.res.cells : []; D.stack.forEach((col, c) => col.forEach((e, r) => { e.classList.toggle('dim', !!w.length && !w.includes(r * CO + c)); e.classList.toggle('win', w.includes(r * CO + c)); }));
  },
  click(a, b) {
    if (a === 'solo') localGame(1); else if (a === 'go') act('go'); else if (a === 'kick') { D.kick = !D.kick; $('#ghost').innerHTML = ''; tone(D.kick ? 160 : 300, .06, 'square', .06); this.paint(D.s, D.s, false); }
    else if (a === 'col') { if (!my() || !b.classList.contains('ok')) return; const k = D.kick; D.kick = false; $('#ghost').innerHTML = ''; send((k ? 'x:' : 'd:') + b.dataset.c); this.paint(D.s, D.s, false); }
  }
});
const cellX = (c) => 74 + c * 88, cellY = (r) => 566 - r * 84;
/* ---------- drawing ---------- */
const can = (o) => '<rect x="-27" y="-39" width="54" height="78" rx="7" fill="#b9c0c4"/><rect x="-30" y="-33" width="60" height="66" rx="5" fill="' + SC[o] + '"/>' + (o ? '<rect x="-30" y="-19" width="60" height="38" fill="#efe9ff"/><g fill="#7a55c7">' + [[-10, -7], [0, -7], [10, -7], [-5, 2], [5, 2], [0, 11]].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="6"/>').join('') + '</g><path d="M0-12q1-7 8-6" fill="none" stroke="#3f7f3a" stroke-width="3" stroke-linecap="round"/>'
  : '<circle r="22" fill="#fff4e2"/><circle r="18" fill="#f79a2b"/><circle r="15" fill="#ffc266"/><path d="M0-15V15M-13-7.500 13 7.500M-13 7.500 13-7.500" stroke="#fff4e2" stroke-width="2.600"/>') + '<rect x="-24" y="-33" width="7" height="66" fill="#fff" opacity=".38"/><rect x="20" y="-33" width="10" height="66" rx="4" fill="#000" opacity=".16"/><rect x="-22" y="-41" width="44" height="5" rx="2.500" fill="#e9edef"/>';
const BOOT = '<path d="M-13-17h13v16c0 3 3 5 8 6 7 1 10 4 10 9H-13z" fill="#1c1410"/><path d="M-15 14h35v5h-35z" fill="#d9a441"/>';
const GLASS = '<g pointer-events="none"><path d="M30 92H250L70 608H30Z" fill="#fff" opacity=".07"/><path d="M330 92H400L220 608H150Z" fill="#fff" opacity=".06"/><rect x="30" y="92" width="616" height="516" rx="10" fill="none" stroke="#0b3234" stroke-width="6"/></g>';
/* the machine itself: a sign, seven columns of coils, a coin slot and the tray */
function machine() {
  let g = '<rect x="6" y="20" width="670" height="686" rx="26" fill="#07282a" opacity=".35"/><rect x="0" y="0" width="676" height="700" rx="26" fill="#0f6a6e"/><rect x="0" y="0" width="676" height="700" rx="26" fill="none" stroke="#0b4c50" stroke-width="5"/><rect x="16" y="14" width="644" height="66" rx="16" fill="#ffe9bd"/><text x="338" y="65" font-size="50" text-anchor="middle" fill="#c33a1c" style="font-family:var(--fd)">Four Cans</text><rect x="30" y="92" width="616" height="516" rx="10" fill="#123f44"/>';
  for (let r = 0; r < RO; r++) { g += '<rect x="30" y="' + (cellY(r) + 40) + '" width="616" height="4" fill="#0b2d31"/>'; for (let c = 0; c < CO; c++) g += '<path d="M' + (cellX(c) - 26) + ' ' + (cellY(r) + 34) + 'c0-26 13-26 13 0c0-26 13-26 13 0c0-26 13-26 13 0c0-26 13-26 13 0" fill="none" stroke="#3a777a" stroke-width="3" stroke-linecap="round"/>'; } for (let c = 1; c < CO; c++) g += '<rect x="' + (30 + c * 88 - 1.5) + '" y="92" width="3" height="516" fill="#0b2d31"/>';
  return g + '<rect x="52" y="620" width="420" height="62" rx="12" fill="#0a2224"/><rect x="60" y="624" width="404" height="20" rx="6" fill="#1b5257"/><rect x="498" y="620" width="150" height="62" rx="12" fill="#0b4c50"/><rect x="516" y="634" width="8" height="32" rx="3" fill="#07282a"/><circle cx="548" cy="650" r="11" fill="#d9a441"/><g fill="#ffe9bd">' + [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => '<rect x="' + (578 + c * 20) + '" y="' + (629 + r * 16) + '" width="14" height="11" rx="2.500"/>')).join('') + '</g>';
}
/* your next can waits over the column you point at */
document.addEventListener('pointerover', (e) => { const c = e.target.closest && e.target.closest('.col'), g = $('#ghost'); if (!g) return; g.innerHTML = c && my() && !D.kick && c.classList.contains('ok') && e.pointerType === 'mouse' ? '<g opacity=".5" transform="translate(' + cellX(+c.dataset.c) + ' ' + cellY(rowOf([...D.s.b].map((v) => v === '.' ? -1 : 1), +c.dataset.c)) + ')">' + can(D.me) + '</g>' : ''; });
/* number keys 1 to 7 pick a column */
addEventListener('keydown', (e) => { if (R.scr === 'game' && /^[1-7]$/.test(e.key) && my()) { const b = $('.col[data-c="' + (e.key - 1) + '"]'); if (b) GAME.click('col', b); } });
