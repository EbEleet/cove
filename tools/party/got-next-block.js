/* ---------- One on one: the two players you built, 3 on 3 on a court, or drive for drive on a field.
   Each play, the one with the ball picks one of three and the other guesses which. ---------- */
/* t = name, g = what stops it, m = skills it leans on [slot, share], p = base chance, v = points (basketball) or [least, most] yards */
const HOOPS = [{ t: 'Shoot the three', g: 'Get a hand up', st: 'Stops the three', m: [[0, .75], [2, .25]], p: .4, v: 3 }, { t: 'Drive it', g: 'Protect the rim', st: 'Stops the drive', m: [[1, .5], [6, .2], [7, .15], [2, .15]], p: .54, v: 2 }, { t: 'Find the open man', g: 'Jump the pass', st: 'Stops the pass', m: [[3, .75], [2, .25]], p: .54, v: 2 }];
const PLAYS = {
  G: HOOPS, W: HOOPS, B: HOOPS,
  QB: [{ t: 'Quick pass', g: 'Sit on the short stuff', m: [[1, .5], [3, .3], [6, .2]], p: .66, v: [6, 13], k: 'pass' }, { t: 'Throw it deep', g: 'Two safeties deep', m: [[0, .35], [2, .45], [4, .2]], p: .36, v: [19, 40], k: 'pass' }, { t: 'Keep it and run', g: 'Spy the quarterback', m: [[5, .75], [4, .25]], p: .6, v: [4, 17], k: 'run' }],
  RB: [{ t: 'Up the middle', g: 'Stack the box', m: [[1, .5], [2, .5]], p: .68, v: [4, 12], k: 'run' }, { t: 'Bounce it outside', g: 'Set the edge', m: [[0, .45], [3, .3], [5, .25]], p: .42, v: [11, 36], k: 'run' }, { t: 'Screen pass', g: 'Watch the screen', m: [[4, .6], [3, .4]], p: .58, v: [6, 17], k: 'pass' }],
  WR: [{ t: 'Quick slant', g: 'Jump the slant', m: [[1, .35], [2, .4], [7, .25]], p: .66, v: [6, 13], k: 'pass' }, { t: 'Go deep', g: 'Help over the top', m: [[0, .35], [3, .5], [6, .15]], p: .36, v: [19, 40], k: 'pass' }, { t: 'Catch and run', g: 'Swarm the ball', m: [[4, .75], [0, .25]], p: .6, v: [4, 18], k: 'pass' }]
};
PLAYS.TE = PLAYS.WR; const mix = (r, m) => m.reduce((a, [i, w]) => a + r[i] * w, 0), TOP = 11, DRV = 3;
function blockStart() {
  const c = H.cf, ov = H.ps.map((p) => rated(rowOf(H.got[p.id]), c)), hoop = SP[c.pos][0] === 'nba'; H.ph = 'play'; clearTimeout(GAME.t1);
  H.m = { hoop, n: 0, off: ov[0] === ov[1] ? rnd(2) : ov[0] < ov[1] ? 0 : 1, sc: [0, 0], ph: 'call', pick: [null, null], last: null, at: pnow(), poss: 0, dn: 1, yd: 40 }; H.m.first = H.m.off; botCall();
}
const botCall = () => { H.ps.forEach((p) => { if (p.bot) p.due = pnow() + 900 + rnd(2200); }); };
const blockSnap = () => { const m = H.m; return { hoop: m.hoop, n: m.n, off: m.off, sc: m.sc, ph: m.ph, in: m.pick.map((x) => x == null ? 0 : 1), last: m.last, poss: m.poss, dn: m.dn, yd: m.yd, left: m.ph === 'call' ? Math.max(0, 12000 - (pnow() - m.at)) | 0 : 0 }; };
GAME.call = function (i, k, n) { const m = H.m; if (H.ph !== 'play' || !m || m.ph !== 'call' || n !== m.n || k > 2 || m.pick[i] != null) return; m.pick[i] = k; if (m.pick[0] != null && m.pick[1] != null) blockRun(); push(); };
function blockTick(t) {
  const m = H.m; if (!m) return; if (m.ph === 'res') { if (t - m.at > 6000) blockNext(); return; }
  let ch = false; H.ps.forEach((p, i) => { if (m.pick[i] == null && ((p.bot && t > p.due) || t - m.at > 12500)) { m.pick[i] = p.bot && i === m.off ? botPlay(i) : rnd(3); ch = true; } }); if (ch) { if (m.pick[0] != null && m.pick[1] != null) blockRun(); push(); }
}
/* a computer leans on what its player is good at */
function botPlay(i) { const r = rowOf(H.got[H.ps[i].id]), w = PLAYS[H.cf.pos].map((p) => Math.pow(Math.max(1, mix(r, p.m) - 55), 1.6)); let q = Math.random() * (w[0] + w[1] + w[2]); return q < w[0] ? 0 : q < w[0] + w[1] ? 1 : 2; }
function blockRun() {
  const m = H.m, o = m.off, d = 1 - o, a = m.pick[o], g = m.pick[d], play = PLAYS[H.cf.pos][a], ra = rowOf(H.got[H.ps[o].id]), rd = rowOf(H.got[H.ps[d].id]), A = H.ps[o].n, B = H.ps[d].n, hit = a === g, L = { n: m.n, o, a, g, pts: 0 };
  if (m.hoop) {
    const big = Math.max(...m.sc) >= TOP - 3, p = clamp(play.p + (mix(ra, play.m) - rd[5] * .6 - rd[6] * .2 - rd[8] * .2) * .007 + (hit ? -.24 : .1) + (big ? (ra[9] - rd[9]) * .003 : 0), .07, .93); L.ok = Math.random() < p;
    if (L.ok) { L.pts = play.v; L.t = [[A + ' lets it go from deep. Good!', A + ' for three. Nothing but net.'], [A + ' gets all the way to the rim.', A + ' goes right through the lane. Two.'], [A + ' finds the cutter for an easy two.', 'No look from ' + A + '. Two points.']][a][rnd(2)]; if (hit) L.t += ' ' + B + ' had it covered, too.'; }
    else { L.board = Math.random() < clamp(.24 + (ra[4] - rd[4]) * .006, .06, .5) && !m.again; L.t = hit ? [B + ' gets a hand in his face. Off the rim.', B + ' was waiting at the rim. Blocked!', B + ' reads the pass and picks it off.'][a] : ['Long. It rims out.', 'Layup rolls off.', 'The pass is there, the finish isn\'t.'][a]; if (hit && a === 2) L.board = false; if (L.board) L.t += ' ' + A + ' grabs the rebound!'; }
    m.sc[o] += L.pts; m.again = L.board; L.next = L.board ? o : d;
    const second = o !== m.first; if ((second && !L.board && Math.max(...m.sc) >= TOP && m.sc[0] !== m.sc[1]) || (second && m.sc[o] >= TOP && m.sc[o] > m.sc[d])) L.end = 1; else if (!second && m.sc[o] >= TOP && !L.board) L.t += ' ' + B + ' gets the last possession.';
  } else {
    const s = mix(ra, play.m), p = clamp(play.p + (s - 84) * .0085 + (hit ? -.3 : .1), .06, .95); L.yd0 = m.yd; L.k = play.k; L.ok = Math.random() < p; let gain = 0, turn = false;
    if (L.ok) { gain = Math.round(play.v[0] + Math.random() * (play.v[1] - play.v[0]) * (.55 + s / 220)); gain = Math.min(gain, m.yd); L.t = play.t + ': ' + (gain >= m.yd ? 'touchdown!' : A + ' picks up ' + gain + '.'); }
    else if (hit && a === 1 && Math.random() < .3) { turn = true; L.t = B + ' was sitting on it. ' + (play.k === 'pass' ? 'Intercepted!' : 'Fumble! ' + B + ' has it.'); } else { gain = hit && play.k === 'run' ? -rnd(4) : 0; L.t = hit ? B + ' called it. ' + (gain < 0 ? 'Loss of ' + -gain + '.' : 'Nothing there.') : play.k === 'pass' ? 'Just off his fingertips.' : 'No gain.'; }
    L.gain = gain; m.yd -= gain; if (m.yd <= 0) { L.pts = 7; turn = true; } else if (!turn && m.dn >= 3) { turn = true; const fg = Math.random() < clamp(1.08 - m.yd * .018, .05, .98); if (m.yd <= 45) { L.pts = fg ? 3 : 0; L.t += fg ? ' The kick is good from ' + (m.yd + 17) + '.' : ' The kick from ' + (m.yd + 17) + ' is no good.'; } }
    m.sc[o] += L.pts; L.yd = Math.max(0, m.yd); if (turn) { L.turn = 1; m.poss++; L.next = d; if (m.poss >= DRV * 2 && m.poss % 2 === 0 && m.sc[0] !== m.sc[1]) L.end = 1; } else { m.dn++; L.next = o; }
  }
  m.last = L; m.ph = 'res'; m.at = pnow(); const sid = H.sid, n = m.n; setTimeout(() => { if (H && H.sid === sid && H.m === m && m.n === n && m.ph === 'res' && !H.over) blockNext(); }, 3300);
}
function blockNext() { const m = H.m, L = m.last; if (L.end) { const w = m.sc[0] > m.sc[1] ? 0 : 1; H.over = { w, why: 'score' }; push(); return; } if (L.turn) { m.dn = 1; m.yd = 40; } m.off = L.next; m.n++; m.ph = 'call'; m.pick = [null, null]; m.at = pnow(); botCall(); push(); }

/* ---- drawing it ---- */
const BK = {};
function faceHtml(s) {
  const cf = s.cf, P = players(cf); return hud('<b class="stop">Both players are ready</b>', '') + '<div class="face">' + s.ps.map((p, i) => { const r = rowOf(s.got[p.id]), v = rated(r, cf); return '<section style="--k:' + HUES[i] + '" class="f' + i + '">' + figH(HUES[i], p.n, i ? 23 : 11, SP[cf.pos][0] === 'nba', { me: i === D.me && !D.wt }) + '<h2>' + esc(p.n) + '</h2><p class="ovr"><b>' + v.toFixed(1) + '</b><span>overall</span></p><ul>' + s.got[p.id].slice().sort((a, b) => b[2] - a[2]).slice(0, 4).map((g) => '<li><i class="g' + grade(g[2]) + '">' + grade(g[2]) + '</i>' + SK[cf.pos][g[0]] + '<small>' + esc(last(P.L[g[1]].n)) + '</small></li>').join('') + '</ul></section>'; }).join('<b class="vs">vs</b>') + '</div>';
}
function blockView(s) {
  const el = $('#gn'); if (!el) return; if (s.ph === 'face' || !s.m) { if (D.lay !== 'face' && s.ph === 'face') { stopStation(); D.lay = 'face'; el.innerHTML = faceHtml(s); figs(); [196, 247, 294].forEach((f, i) => tone(f, .5, 'sawtooth', .05, 0, i * .12)); } return; }
  const m = s.m, n0 = s.ps[0], n1 = s.ps[1];
  if (D.lay !== 'block') {
    stopStation(); D.lay = 'block'; BK.mine = -1; BK.st = -1; BK.key = ''; BK.L = null; BK.seen = m.last ? m.last.n - (m.ph === 'res' ? 1 : 0) : -1; BK.done = -1; scStop(); el.innerHTML = hud('<b class="stop">' + (m.hoop ? 'First to ' + TOP : DRV + ' drives each') + '</b><b class="tm" id="tm" hidden></b>', '') + '<div class="blk" id="blk"><div class="sc" id="sc"></div><p class="call" id="call" role="status"></p></div><div class="calls" id="calls"></div>'; scStart($('#blk'), { hoop: m.hoop, col: '#1d4fc4' });
  }
  D.end = m.left ? pnow() + m.left : 0; const L = m.last; if (L && m.ph === 'res' && L.n > BK.seen) { BK.seen = L.n; BK.L = L; BK.done = -1; blockAnim(s); }
  const shown = L && m.ph === 'res' && BK.done < L.n ? m.sc.map((x, i) => x - (i === L.o ? L.pts : 0)) : m.sc;
  $('#sc').innerHTML = [n0, n1].map((p, i) => '<span data-pid="' + esc(p.id) + '" class="' + (m.off === i ? 'ball' : '') + '" style="--k:' + HUES[i] + '"><b>' + esc(p.n) + '</b><em>' + shown[i] + '</em></span>').join('') + (m.hoop ? '' : '<small>' + (m.ph === 'res' && L.turn ? '' : ['', '1st', '2nd', '3rd'][m.dn] + ' down, ' + m.yd + ' yards to go. ') + 'Drive ' + Math.min(DRV, (m.poss - (m.ph === 'res' && L.turn ? 1 : 0) >> 1) + 1) + (m.poss >= DRV * 2 ? ', extra' : '') + '</small>');
  blockBtns(s); if (m.ph === 'call') { if (BK.st !== m.n) { BK.st = m.n; BK.L = null; SC.idle(sceneOf(s, null)); } }
  const c = $('#call'); if (m.ph === 'call') c.textContent = D.wt ? s.ps[m.off].n + ' has the ball' : m.in[D.me] ? 'Waiting for ' + s.ps[1 - D.me].n : m.off === D.me ? 'Your ball. What are you doing?' : s.ps[m.off].n + ' has the ball. What\'s coming?';
}
function blockBtns(s) {
  const m = s.m, el = $('#calls'), me = D.me, off = m.off === me, r = rowOf(s.got[s.ps[me].id]), P = PLAYS[s.cf.pos], key = [m.n, m.ph, m.in[me], BK.mine, s.over ? 1 : 0].join(); if (!el || key === BK.key && el.innerHTML) return; BK.key = key;
  if (D.wt) { el.innerHTML = ''; return; } const lock = m.ph !== 'call' || m.in[me] || BK.mine === m.n, L = m.ph === 'res' ? m.last : null;
  el.innerHTML = P.map((p, i) => { const v = mix(r, p.m), g = Math.round(v), them = L && (off ? L.g : L.a) === i, mine = L ? (off ? L.a : L.g) === i : BK.mine === m.n && BK.k === i; return '<button class="cl ' + (off ? 'of' : 'df') + (mine ? ' mine' : '') + (them ? ' them' : '') + '" type="button" data-act="call" data-i="' + i + '"' + (lock ? ' disabled' : '') + '>' + (off ? '<i class="g' + grade(g) + '">' + grade(g) + '</i>' : '<i class="g0">' + (i + 1) + '</i>') + '<span><b>' + (off ? p.t : p.g) + '</b><small>' + (off ? (m.hoop ? p.v + ' points' : p.v[0] + ' to ' + p.v[1] + ' yards') : p.st || 'Stops: ' + p.t.toLowerCase()) + '</small></span></button>'; }).join('');
}
function blockPick(i) { const s = D.s, m = s && s.m; if (!m || D.wt || s.over || m.ph !== 'call' || m.in[D.me] || BK.mine === m.n) return; BK.mine = m.n; BK.k = i; tone(360, .05, 'triangle', .1); blockBtns(s); act('m:' + i + ':' + m.n); }
/* signed out, you're just called You, so the verbs have to follow */
const youFix = (t) => t.replace(/\bYou (was|has|gets|goes|lets|finds|reads|grabs|picks|wins|runs)\b/g, (m, v) => 'You ' + ({ was: 'were', has: 'have', goes: 'go' }[v] || v.slice(0, -1)));
/* the play as the scene engine wants it */
function sceneOf(s, L) {
  const m = s.m, o = L ? L.o : m.off, team = (i) => [0, 1, 2, 3, 4, 5, 6].map((k) => { if (k) return kit(HUES[i], k + i * 3); const n = s.ps[i].n, me = i === D.me && !D.wt, h = hash(n); return { c: HUES[i], c2: '#fff', n: i ? 23 : 11, nm: last(n), s: SKINS[me ? ls.get('skin', 3) : h % 6], h: me ? ls.get('hair', 0) : (h >> 4) % 6 }; }), mine = D.wt ? '' : o === D.me ? 'o' : 'd', q = { O: team(o), D: team(1 - o), side: (L ? L.n : m.n) % 2 ? 1 : -1 };
  if (m.hoop) return bbPlay({ ...q, me: mine, ...(L ? { a: L.a, ok: L.ok, hit: L.a === L.g, board: L.board } : {}) }); const pos = s.cf.pos, who = { QB: 'qb', RB: 'rb' }[pos] || 'wr'; if (!L) return fbPlay({ ...q, who, me: mine === 'o', yd: m.yd });
  return fbPlay({ ...q, who, me: mine === 'o', yd: L.yd0, k: { QB: ['quick', 'deep', 'run'], RB: ['run', 'run', 'screen'] }[pos] ? { QB: ['quick', 'deep', 'run'], RB: ['run', 'run', 'screen'] }[pos][L.a] : ['quick', 'deep', 'screen'][L.a], wide: pos === 'RB' && L.a === 1, ok: L.ok, g: L.gain, td: L.pts === 7, hit: L.a === L.g, pick: !L.ok && L.turn && L.a === 1 && L.a === L.g });
}
function blockAnim(s) {
  const L = BK.L, hoop = s.m.hoop, c0 = $('#call'); if (c0) c0.textContent = ''; if (hoop) hiss(.05, .08, 900, .1); SC.play(sceneOf(s, L), hoop ? 1900 : L.a === 1 && s.cf.pos !== 'RB' ? 2500 : 2200, () => {}, () => {
    if (BK.L !== L || D.lay !== 'block') return; if (hoop) { L.ok ? (hiss(.24, .14, 5200), tone(520, .09, 'triangle', .1, 0, .04)) : tone(170, .16, 'square', .06, 90); } else L.pts === 7 ? [262, 330, 392].forEach((x, i) => tone(x, .3, 'triangle', .1, 0, i * .07)) : L.ok ? hiss(.1, .12, 700) : tone(150, .16, 'square', .05, 90);
    BK.done = L.n; const c = $('#call'); if (c) c.textContent = youFix(L.t); if (D.s && D.s.m) { const e = $$('#sc em'); D.s.m.sc.forEach((x, i) => { if (e[i]) { if (e[i].textContent !== String(x)) e[i].classList.add('up'); e[i].textContent = x; } }); }
  }, hoop ? .8 : .9);
}
/* ---- how it ended ---- */
function endMatch(s) {
  const w = s.over.w, me = D.wt ? -1 : D.me, won = w === me, wait = s.over.why === 'left' ? 0 : 500;
  if (D.done !== s.sid) { D.done = s.sid; if (!D.wt) { const hum = s.ps.filter((p) => !p.bot).length, pl = won ? 1 : 2; won ? [262, 330, 392, 523].forEach((f, i) => tone(f, .35, 'triangle', .12, 0, .2 + i * .12)) : tone(220, .6, 'triangle', .11, 110, .2); report({ mode: hum > 1 ? 'online' : 'bot', score: won ? 1 : 0, res: won ? 'win' : 'loss', place: pl, players: 2, humans: hum, ov: rated(rowOf(s.got[s.ps[me].id]), s.cf) }); } }
  if (D.endSid === s.sid && $('.fin')) { const t = $('.fin .tl'); if (t) t.innerHTML = tallyLine(s); return; } D.endSid = s.sid;
  setTimeout(() => {
    if (!D.s || D.s.sid !== s.sid || $('.fin')) return; const el = $('#gn'), cf = s.cf, P = players(cf), d = document.createElement('div'); d.className = 'fin';
    d.innerHTML = '<div class="finc"><h2>' + (won ? 'You win' : esc(s.ps[w].n) + ' wins') + '</h2><p>' + (s.over.why === 'left' ? esc(s.ps[1 - w].n) + ' left, so ' + (won ? 'you win' : esc(s.ps[w].n) + ' wins') + '.' : 'Final: ' + s.m.sc[w] + ' to ' + s.m.sc[1 - w] + '.') + '</p><div class="two">' + s.ps.map((p, i) => { const r = rowOf(s.got[p.id]), v = rated(r, cf); return '<section style="--k:' + HUES[i] + '"><h3>' + esc(p.n) + '<b>' + (v ? v.toFixed(1) : '') + '</b></h3><ul>' + s.got[p.id].slice().sort((a, b) => a[0] - b[0]).map((g) => '<li><i class="g' + grade(g[2]) + '">' + grade(g[2]) + '</i><span>' + SK[cf.pos][g[0]] + '</span><small>' + esc((P.L[g[1]].y ? P.L[g[1]].y + ' ' : '') + last(P.L[g[1]].n)) + (g[3] ? ', 8 lower' : '') + '</small></li>').join('') + '</ul></section>'; }).join('') + '</div><div class="tl">' + tallyLine(s) + '</div><div class="row">' + endBtns() + '</div></div>'; el && el.append(d);
  }, wait);
}
