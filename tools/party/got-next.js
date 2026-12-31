/* ---------- Build a Player: spin for a team, get one of its real players, and keep one thing he's great at.
   Ten picks make a basketball player, nine a football player. Then he has a whole career (got-next-career.js, in the league from
   got-next-league.js), or meets somebody else's player one on one (got-next-block.js). got-next-scene.js draws the court, the field and the people.
   Ratings are in got-next-data.js, made by got-next/ratings.py. ---------- */
const SP = { G: ['nba', 'Guard'], W: ['nba', 'Wing'], B: ['nba', 'Big'], QB: ['nfl', 'Quarterback', 'QB'], RB: ['nfl', 'Running back', 'RB'], WR: ['nfl', 'Receiver', 'WR'], TE: ['nfl', 'Tight end', 'TE'], ED: ['nfl', 'Pass rusher', 'Rusher'], LB: ['nfl', 'Linebacker', 'LB'], DB: ['nfl', 'Defensive back', 'DB'] };
const HOOP = ['Jump shot', 'Finishing', 'Handles', 'Passing', 'Rebounding', 'Defense', 'Speed', 'Bounce', 'Size', 'Clutch'], CATCH = ['Speed', 'Hands', 'Routes', 'Deep threat', 'After catch', 'Red zone', 'Size', 'Getting open'], FRONT = ['Pass rush', 'Power', 'Speed', 'Run stopping', 'Tackling', 'Takeaways', 'Motor', 'Size', 'Coverage'];
const SK = { G: HOOP, W: HOOP, B: HOOP, QB: ['Arm', 'Accuracy', 'Deep ball', 'Decisions', 'Pocket', 'Legs', 'Vision', 'Clutch', 'Size'], RB: ['Speed', 'Power', 'Vision', 'Moves', 'Hands', 'Burst', 'Ball security', 'Stamina', 'Size'], WR: CATCH.concat('Contested'), TE: CATCH.concat('Blocking'), ED: FRONT, LB: FRONT, DB: ['Coverage', 'Ball hawk', 'Tackling', 'Speed', 'Size', 'Run support', 'Blitzing', 'Big plays', 'Instincts'] };
const WT = { G: [17, 13, 15, 15, 4, 11, 8, 4, 4, 9], W: [15, 16, 8, 8, 10, 16, 6, 7, 5, 9], B: [7, 19, 3, 8, 17, 20, 3, 6, 10, 7], QB: [12, 17, 10, 14, 10, 8, 15, 10, 4], RB: [15, 12, 16, 14, 10, 11, 8, 8, 6], WR: [12, 15, 16, 11, 10, 9, 6, 13, 8], TE: [10, 16, 13, 8, 11, 11, 8, 10, 13], ED: [25, 12, 11, 13, 10, 8, 10, 6, 5], LB: [10, 8, 11, 17, 20, 8, 8, 5, 13], DB: [25, 14, 12, 13, 6, 9, 4, 8, 9] };
const pips = (w) => w >= 14 ? 3 : w >= 9 ? 2 : 1, stops = (cf) => SK[cf.pos].length;
const grade = (v) => v >= 95 ? 'S' : v >= 87 ? 'A' : v >= 78 ? 'B' : v >= 68 ? 'C' : v >= 56 ? 'D' : 'F';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick1 = (a, r) => a[Math.floor((r || Math.random)() * a.length)], comma = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
const seeded = (a) => () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const today = () => { const d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
/* teams: a = short name, city, nick, c = color, w = how much they've been winning, k = conference */
const TMS = {}; ['nba', 'nfl'].forEach((s) => { TMS[s] = {}; TM[s].forEach(([a, n, c, w, k]) => { const x = n.split(' '), nn = /Trail Blazers$/.test(n) ? 2 : 1; TMS[s][a] = { a, n, city: x.slice(0, -nn).join(' '), nick: x.slice(-nn).join(' '), c: lift('#' + c), w, k }; }); });
/* very dark or very light team colors get pulled toward the middle so names stay readable on them */
function lift(h) { let [r, g, b] = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16)); const l = (r * 3 + g * 6 + b) / 10; const k = l < 34 ? 34 - l : l > 175 ? 150 - l : 0; return '#' + [r, g, b].map((v) => Math.round(clamp(v + k, 0, 255)).toString(16).padStart(2, '0')).join(''); }
const POOL = {};
function players(cf) {
  const s = SP[cf.pos][0], k = s + cf.pool + cf.pos; if (POOL[k]) return POOL[k];
  const cur = s === 'nba' ? '27' : '26', L = (PL[s][cf.pool]).split('~').map((l, i) => { const x = l.split('|'); if (x[3] === cur) x[3] = ''; return { i, t: x[0], n: x[1], p: x[2], y: x[3] ? (x[3] > '40' ? '19' : '20') + x[3] : '', r: [...x[4]].map((c) => c.charCodeAt(0) - 8), st: x[5] || '' }; }), by = {};
  L.forEach((p) => { if (s === 'nba' ? p.p.includes(cf.pos) : p.p === cf.pos) (by[p.t] = by[p.t] || []).push(p.i); });
  const all = Object.values(by).flat().map((i) => L[i]), mean = [], sd = []; for (let i = 0; i < stops(cf); i++) { const m = all.reduce((a, p) => a + p.r[i], 0) / all.length; mean.push(m); sd.push(Math.sqrt(all.reduce((a, p) => a + (p.r[i] - m) ** 2, 0) / all.length)); }
  return POOL[k] = { L, by, mean, sd, teams: TMS[s] };
}
const rated = (r, cf) => ovOf(r, cf.pos);
const rowOf = (got) => { const r = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; (got || []).forEach((g) => { r[g[0]] = g[2]; }); return r; };
const last = (n) => { const x = n.replace(/ (Jr\.|Sr\.|II|III|IV)$/, '').split(' '); return x.length > 1 ? x.slice(1).join(' ') : n; };

let H = null; const D = { sid: 0, done: 0 };
const HUES = ['#1f5fc4', '#e8701a'];
const GAME = {
  g: 'gn', key: 'gotnext', max: 2, bots: true, min: 1, wait: 3, logo: 'Build a Player', botNames: () => 'CPU', tag: 'Spin a team, get a real player, and keep one of his skills. Build your own star and take him from draft night to the Hall of Fame.', soloName: 'Pick a position', soloFirst: true, lvl: 'mid',
  opts: [{ k: 'pos', l: 'Building', d: 'G', v: [['G', 'Guard'], ['W', 'Wing'], ['B', 'Big'], ['QB', 'QB'], ['RB', 'RB'], ['WR', 'WR'], ['TE', 'TE']] }, { k: 'pool', l: 'Players', d: 'all', v: [['now', 'This season'], ['all', 'All-time']] }, { k: 'hide', l: 'Grades', d: 'show', v: [['show', 'Shown'], ['hide', 'Names only']] }],
  how: '<ul><li>Every spin lands on a random team and one of its real players. Take <b>one</b> of his skills. It\'s yours for good, and that slot is full.</li><li>Grades run from S down to F. Three dots means the skill counts a lot for your position. This season\'s players make a tougher build than all-time ones.</li><li>Once per build you can spin a <b>new team</b>, and once you can get a <b>new player</b> from the same team.</li><li><b>Career:</b> your build is what he can become. Get drafted, train, sign contracts, chase rings, and pass real players on the all-time lists. The rosters, standings and schedule start out real.</li><li><b>Big plays</b> are yours: pick what to do, then stop the marker in the green. Better skills make the green wider. You can switch them off.</li><li><b>Online</b>, you both build from the same spins. If you pick the same skill, whoever has first pick gets it and the other gets it 8 points lower. First pick switches every round. Then your players face off, 3 on 3 on the court or drive for drive on the field.</li></ul><p class="net">The ratings are ours, worked out from open stats by nflverse and sportsdataverse. What happens in a career is made up. Build a Player isn\'t connected to the NBA, the NFL or any player.</p>',
  solo() {
    const p = ls.get('opt.pos', 'G'), b = ls.get('best', 0), d = ls.get('day', null), t = d && d.d === today() ? d : null, c0 = ls.get('career', null), c = c0 && c0.v === 2 ? c0 : null, o0 = ls.get('one', null), o1 = o0 && o0.v === 2 ? o0 : null, n0 = ls.get('today', null), n1 = !t && n0 && n0.v === 2 && n0.cf.day === today() ? n0 : null, b1 = (k) => '<button type="button" data-act="pos" data-v="' + k + '" aria-pressed="' + (k === p) + '">' + (SP[k][2] || SP[k][1]) + '</button>';
    return (b ? '<p class="best"><b>' + comma(b) + '</b> legacy points is your best career.</p>' : '')
      + '<div class="row"><span class="lb">Basketball</span><span class="chips">' + ['G', 'W', 'B'].map(b1).join('') + '</span></div><div class="row"><span class="lb">Football</span><span class="chips">' + ['QB', 'RB', 'WR', 'TE', 'ED', 'LB', 'DB'].map(b1).join('') + '</span></div>'
      + optList().slice(1).map((o) => seg('opt.' + o.k, o.l, o.v, optMine()[o.k])).join('')
      + '<div class="row">' + (c ? '<button class="bt go wide" type="button" data-act="cont">Continue ' + esc(c.nm) + ', ' + (c.n ? 'season ' + c.n : 'draft night') + '</button>' : '') + '<button class="bt' + (c ? '' : ' go wide') + '" type="button" data-act="build">' + (c ? 'New player' : 'Build a player') + '</button>' + (o1 ? '<button class="bt" type="button" data-act="cont" data-v="one">Finish ' + esc(o1.nm) + '\'s season</button>' : '') + '<button class="bt" type="button" data-act="day"' + (t ? ' disabled' : '') + '>' + (n1 ? 'Finish today\'s build' : 'Today\'s build') + (t ? ': ' + t.w + '-' + t.l + (t.r ? ', champs' : '') : '') + '</button><button class="bt" type="button" data-act="vs">Play the computer</button></div>';
  },
  set(k, v) { ls.set(k, v); }, art: () => menuWall(), menu() { figs(); },
  enter(m) { D.done = m && m.done || 0; D.sid = 0; D.s = null; }, mine: () => ({ done: D.done }), on: () => !!H, full: () => H, restore(o) { const t = pnow(); H = o; H.at = H.next = t; if (H.m) H.m.at = t; H.ps.forEach((p) => { if (p.bot) p.due = t + 3000; }); }, stop() { H = null; D.s = null; D.sid = 0; clearTimeout(this.t1); careerStop(); stopStation(); },
  fast: () => !!(D.s && (D.s.ph === 'play' || D.s.ph === 'pick')), won: (s) => s.ps.length > 1 && s.over && s.over.w >= 0 ? s.ps[s.over.w].id : '',
  idx: (id) => H ? H.ps.findIndex((p) => p.id === id) : -1,

  /* ---- the host's side ---- */
  hostStart(ps) {
    const o = R.opt, cf = { pos: SP[o.pos] ? o.pos : 'G', pool: o.pool === 'now' ? 'now' : 'all', hide: o.hide === 'hide' ? 1 : 0, day: o.day ? today() : 0 };
    H = { sid: Date.now(), cf, ps, n: 0, tk: rnd(ps.length), ph: 'pick', sp: 0, car: null, seen: [], got: {}, cur: {}, lp: {}, nx: {}, res: null, m: null, over: null, at: pnow(), left: 0 };
    ps.forEach((p) => { H.got[p.id] = []; H.lp[p.id] = H.nx[p.id] = cf.day ? 0 : 1; }); this.rng = cf.day ? seeded(cf.day * 7 + 3) : Math.random; this.ride('team');
  },
  ride(kind) {
    const P = players(H.cf), r = this.rng || Math.random, free = (t) => P.by[t].filter((i) => !H.seen.includes(i)); let t = H.car && H.car[0];
    if (kind !== 'same' || !free(t).length) { const ts = Object.keys(P.by).sort().filter((k) => k !== t && free(k).length); t = pick1(ts, r); }
    const L = free(t), w = L.map((x, i) => 1 / (1 + i * .22)); let q = r() * w.reduce((a, b) => a + b, 0), i = 0; while (i < L.length - 1 && (q -= w[i]) > 0) i++;
    H.seen.push(L[i]); H.car = [t, L[i], ++H.sp, kind]; H.ph = 'pick'; H.cur = {}; H.res = null; H.at = pnow(); H.lim = H.ps.length > 1 ? 24000 : 0;
    H.ps.forEach((p) => { if (p.bot) p.due = pnow() + 4200 + rnd(5200); });
  },
  hostAct(id, w) {
    if (!H || H.over) return; const i = this.idx(id); if (i < 0) return; const m = /^([tpnm]):(\d+)(?::(\d+))?$/.exec(w); if (!m) return;
    if (m[1] === 'm') { this.call(i, +m[2], +m[3]); return; }
    if (H.ph !== 'pick') return;
    if (m[1] === 't') { const s = +m[2]; if (+m[3] !== H.sp || s >= stops(H.cf) || H.cur[id] != null || H.got[id].some((g) => g[0] === s)) return; H.cur[id] = s; if (H.ps.every((p) => H.cur[p.id] != null)) this.land(); push(); return; }
    if (+m[2] !== H.sp || Object.keys(H.cur).length) return; const bank = m[1] === 'p' ? H.lp : H.nx; if (!bank[id]) return;
    if (m[1] === 'n') { const P = players(H.cf); if (!P.by[H.car[0]].some((k) => !H.seen.includes(k))) return; }
    bank[id] = 0; H.by = H.ps[i].n; this.ride(m[1] === 'p' ? 'team' : 'same'); push();
  },
  /* everyone has picked. Same skill: the token holder gets the real one */
  land() {
    const pl = players(H.cf).L[H.car[1]], same = H.ps.length > 1 && H.cur[H.ps[0].id] === H.cur[H.ps[1].id]; H.res = {};
    H.ps.forEach((p, i) => { const s = H.cur[p.id], worn = same && i !== H.tk ? 1 : 0; H.got[p.id].push([s, H.car[1], Math.max(40, pl.r[s] - worn * 8), worn]); H.res[p.id] = [s, worn]; });
    H.ph = 'show'; H.at = pnow(); H.n++; this.later(H.ps.length > 1 ? 2300 : calm ? 250 : 620, () => {
      if (H.ps.length > 1) H.tk = 1 - H.tk; if (H.n < stops(H.cf)) this.ride('team'); else if (H.ps.length < 2) H.ph = 'built'; else { H.ph = 'face'; H.at = pnow(); this.later(5200, () => { blockStart(); push(); }); } push();
    });
  },
  later(ms, f) { const sid = H.sid; clearTimeout(this.t1); this.t1 = setTimeout(() => { if (H && H.sid === sid && !H.over) f(); }, ms); H.next = pnow() + ms; },
  hostTick() {
    if (!H || H.over) return; const t = pnow();
    if (H.ph === 'pick') {
      let ch = false; H.ps.forEach((p) => { if (H.cur[p.id] == null && ((p.bot && t > p.due) || (H.lim && t - H.at > H.lim))) { H.cur[p.id] = this.smart(p.id, p.bot ? .7 : 0); ch = true; } });
      if (ch) { if (H.ps.every((p) => H.cur[p.id] != null)) this.land(); push(); }
    } else if (H.ph === 'show' || H.ph === 'face') { if (H.next && t > H.next + 2500) { H.next = 0; if (H.ph === 'show') { H.tk = 1 - H.tk; if (H.n < stops(H.cf)) this.ride('team'); else H.ph = 'face', H.next = t; } else blockStart(); push(); } }
    else if (H.ph === 'play') blockTick(t);
  },
  /* the best use of whoever came up: what's far above average, in a slot that counts */
  smart(id, noise) {
    const P = players(H.cf), pl = P.L[H.car[1]], w = WT[H.cf.pos], full = H.got[id].map((g) => g[0]); let b = -1e9, k = 0;
    for (let i = 0; i < w.length; i++) { if (full.includes(i)) continue; const v = w[i] * (pl.r[i] - P.mean[i] - .5 * P.sd[i]) + (Math.random() - .5) * 160 * (noise || 0); if (v > b) { b = v; k = i; } } return k;
  },
  hostRoster() { if (!H || H.over) return; const i = H.ps.findIndex((p) => !p.bot && !R.players.some((q) => q.id === p.id)); if (i >= 0) this.quit(i); },
  hostAway(id) { const i = this.idx(id); if (i >= 0 && H && !H.over) this.quit(i); },
  quit(i) { H.over = { w: 1 - i, why: 'left' }; push(); },
  hostGone() { const s = R.st; if (!s || s.over || s.ps.length < 2) return false; const i = s.ps.findIndex((p) => p.id === R.id); if (i < 0) return false; s.over = { w: i, why: 'left' }; return true; },
  snap: () => ({ sid: H.sid, cf: H.cf, ps: H.ps.map((p) => ({ id: p.id, n: p.n, bot: p.bot })), n: H.n, tk: H.tk, ph: H.ph, car: H.car, by: H.by, got: H.got, lk: Object.keys(H.cur), res: H.res, lp: H.lp, nx: H.nx, left: H.lim && H.ph === 'pick' ? Math.max(0, Math.round(H.lim - pnow() + H.at)) : 0, m: H.m && blockSnap(), over: H.over }),

  /* ---- everyone's side ---- */
  html: () => '<div class="gn" id="gn"></div>', mount() { D.key = ''; D.lay = ''; },
  view(s) {
    const first = !D.s || s.sid !== D.sid; D.s = s; D.wt = !s.ps.some((p) => p.id === R.id); D.me = D.wt ? 0 : s.ps.findIndex((p) => p.id === R.id);
    if (first) { D.sid = s.sid; D.arr = 0; D.key = ''; D.lay = ''; D.sawN = -1; D.lock = null; careerStop(); }
    D.end = s.left ? pnow() + s.left - (R.host ? 0 : Math.min(700, (R.lag || 500) * .5)) : 0;
    if (s.over) { blockView(s); endMatch(s); return; }
    if (s.ph === 'built') { if (D.lay !== 'career') { D.lay = 'career'; stopStation(); careerNew(s); } return; }
    if (s.ph === 'face' || s.ph === 'play') { blockView(s); return; }
    draftView(s);
  },
  click(a, b) {
    if (a === 'pos') { ls.set('opt.pos', b.dataset.v); tone(300, .03, 'square', .03); $$('[data-act=pos]').forEach((x) => x.setAttribute('aria-pressed', x === b)); const m = $('.menu .art'); if (m) { m.innerHTML = menuWall(); figs(); } return; }
    const o = { pos: ls.get('opt.pos', 'G'), day: 0 };
    if (a === 'build') localGame(0, o); else if (a === 'day') { const d = ls.get('day', null), n = ls.get('today', null); if (d && d.d === today()) return; if (n && n.v === 2 && n.cf.day === today()) { b.dataset.v = 'today'; careerClick('cont', b); } else localGame(0, dayOpt()); }
    else if (a === 'vs') { if (/ED|LB|DB/.test(o.pos)) { toast('One on one needs someone who gets the ball. Pick another position.'); return; } localGame(1, o); }
    else if (a === 'take') take(+b.dataset.i); else if (a === 'pass') { if (D.s && D.arr === D.s.car[2]) act('p:' + D.s.car[2]); } else if (a === 'other') { if (D.s && D.arr === D.s.car[2]) act('n:' + D.s.car[2]); }
    else if (a === 'call') blockPick(+b.dataset.i); else careerClick(a, b);
  }
};
/* one build a day, the same spins for everyone, basketball and football taking turns */
const dayOpt = () => { const n = Math.floor(Date.UTC(today() / 1e4 | 0, (today() / 100 | 0) % 100 - 1, today() % 100) / 864e5); return { pos: ['G', 'QB', 'W', 'WR', 'B', 'RB', 'G', 'ED', 'W', 'DB', 'B', 'TE', 'G', 'LB'][n % 14], pool: n % 3 ? 'all' : 'now', hide: 'show', day: 1 }; };

/* ---------- the pieces everything is made of ---------- */
/* one skill. A white tile is up for grabs, a colored one is yours */
const card = (o) => { const T = o.act ? 'button' : 'div', g = o.v ? grade(o.v) : ''; return '<' + T + (o.act ? ' type="button" data-act="take" data-i="' + o.i + '"' + (o.off ? ' disabled' : '') : '') + ' class="gc g' + (g || (o.q ? 'q' : '0')) + (o.own ? ' own' : '') + (o.cls ? ' ' + o.cls : '') + '"' + (o.lab ? ' aria-label="' + esc(o.lab) + '"' : '') + '><span class="gh">' + esc(o.t) + '</span><b class="gl">' + (o.v || (o.q ? '?' : '')) + '</b><span class="gf">' + (o.own ? '<span class="who">' + esc(o.own) + '</span>' : (o.w ? '<i class="pip" aria-hidden="true">' + '<u></u>'.repeat(o.w) + '</i>' : '') + (g ? '<em>' + g + '</em>' : '')) + '</span></' + T + '>'; };
/* a drawing of a player you made: figs() paints every one on the page */
const figH = (c, name, no, hoop, o) => { o = o || {}; const me = name === ME() || name === 'You' || o.me, h = hash(name); return '<canvas class="fg0 ' + (o.cls || '') + '" width="' + (o.w || 260) + '" height="' + (o.h || 330) + '" data-c="' + c + '" data-n="' + esc(name) + '" data-no="' + esc(no) + '" data-hoop="' + (hoop ? 1 : '') + '" data-s="' + (me ? ls.get('skin', 3) : h % 6) + '" data-h="' + (me ? ls.get('hair', 0) : (h >> 4) % 6) + '" data-p="' + (o.p || 'stand') + '" role="img" aria-label="' + esc(name) + '"></canvas>'; };
function figs() { $$('.fg0').forEach((c) => { if (c.dataset.done) return; c.dataset.done = 1; const d = c.dataset; posed(c, { c: d.c, c2: '#fff', n: d.no, nm: last(d.n), s: SKINS[+d.s], h: +d.h }, !!d.hoop, d.p, d.c); }); }
/* real players are only ever a jersey: team color, team letters, last name. Never a face */
const jersey = (T, nm, hoop) => '<svg viewBox="0 0 200 208" role="img" aria-label="' + esc(T ? T.n + ' jersey' : 'Jersey') + '"><g fill="' + (T ? T.c : '#c3cde0') + '" stroke="#fff" stroke-linejoin="round">'
  + (hoop ? '<path stroke-width="7" d="M56 12 80 8C84 36 116 36 120 8L144 12C141 46 150 64 170 76L167 200H33L30 76C50 64 59 46 56 12Z"/><path fill="none" stroke-width="3" d="M42 184H158" opacity=".7"/>'
    : '<path stroke-width="7" d="M66 14 84 9C92 24 108 24 116 9L134 14 188 46 174 96 152 88 154 200H46L48 88 26 96 12 46Z"/><path fill="none" stroke-width="5" d="M19 70 42 62M181 70 158 62M46 184H154" opacity=".8"/>') + '</g>'
  + (T ? '<g fill="#fff" text-anchor="middle" font-family="Rubik,Arial,sans-serif" font-weight="800"><text x="100" y="' + (hoop ? 78 : 66) + '" font-size="' + Math.min(20, 150 / Math.max(6, nm.length)).toFixed(1) + '">' + esc(nm.toUpperCase()) + '</text><text x="100" y="' + (hoop ? 144 : 134) + '" font-size="' + (T.a.length > 2 ? 50 : 60) + '">' + esc(T.a) + '</text></g>' : '') + '</svg>';
const menuWall = () => {
  const pos = SP[ls.get('opt.pos', 'G')] ? ls.get('opt.pos', 'G') : 'G', hoop = SP[pos][0] === 'nba', v = [97, 91, 84, 99, 88], nm = ls.get('nm', ME() || 'Your player');
  return '<div class="demo"><div class="dt"><p class="dov"><b>96</b>overall</p>' + figH('#1d4fc4', nm, ls.get('no', 7), hoop, { me: 1, w: 420, h: 540 }) + '</div><div class="db"><h3>' + esc(nm) + '</h3><p>' + SP[pos][1] + '</p><ul class="bars">' + v.map((x, i) => '<li class="g' + grade(x) + '"><span>' + SK[pos][i] + '</span><u style="--v:' + x + '%"></u><b>' + x + '</b></li>').join('') + '</ul></div></div>';
};

/* ---------- the draft: the spinner on top, then who you got, his skills, and your player so far ---------- */
/* what he really did that season */
const STN = { nba: ['pts', 'reb', 'ast'], QB: ['yds', 'TD', 'INT'], RB: ['yds', 'TD', 'catches'], WR: ['catches', 'yds', 'TD'], TE: ['catches', 'yds', 'TD'], ED: ['sacks', 'tackles', 'FF'], LB: ['tackles', 'sacks', 'INT'], DB: ['INT', 'broken up', 'tackles'] };
const statOf = (p, cf) => { if (!p.st) return ''; const v = p.st.split(','), h = SP[cf.pos][0] === 'nba'; return STN[h ? 'nba' : cf.pos].map((n, i) => '<span><b>' + (h ? v[i] : comma(v[i] % 1 ? v[i] * 1 : v[i])) + '</b> ' + n + '</span>').join('').replace(/(\d)\.0</g, h ? '$1.0<' : '$1<'); };
/* what a team was called back then: [last season under the old name, the name] */
const WAS = { nba: { BKN: [[1977, 'New York Nets'], [2012, 'New Jersey Nets']], OKC: [[2008, 'Seattle SuperSonics']], NOP: [[2002, 'Charlotte Hornets'], [2013, 'New Orleans Hornets']], CHA: [[2004, 'Charlotte Hornets'], [2014, 'Charlotte Bobcats']], MEM: [[2001, 'Vancouver Grizzlies']], WAS: [[1973, 'Baltimore Bullets'], [1997, 'Washington Bullets']], LAC: [[1978, 'Buffalo Braves'], [1984, 'San Diego Clippers']], GSW: [[1962, 'Philadelphia Warriors'], [1971, 'San Francisco Warriors']], ATL: [[1968, 'St. Louis Hawks']], SAC: [[1972, 'Cincinnati Royals'], [1975, 'Kansas City-Omaha Kings'], [1985, 'Kansas City Kings']], UTA: [[1979, 'New Orleans Jazz']] },
  nfl: { IND: [[1983, 'Baltimore Colts']], BAL: [[1983, 'Baltimore Colts']], LA: [[1994, 'Los Angeles Rams'], [2015, 'St. Louis Rams']], LAC: [[2016, 'San Diego Chargers']], LV: [[1981, 'Oakland Raiders'], [1994, 'Los Angeles Raiders'], [2019, 'Oakland Raiders']], TEN: [[1996, 'Houston Oilers'], [1998, 'Tennessee Oilers']], WAS: [[2021, 'Washington']], ARI: [[1987, 'St. Louis Cardinals'], [1993, 'Phoenix Cardinals']] } };
const oldName = (p, cf) => { const x = p.y && (WAS[SP[cf.pos][0]][p.t] || []).find((q) => +p.y <= q[0]); return x ? x[1] : players(cf).teams[p.t].n; };
const subOf = (p, cf) => (p.y ? p.y + ' ' : '') + oldName(p, cf) + (p.y || cf.pool === 'now' ? '' : ', this season');
function draftView(s) {
  const two = s.ps.length > 1, cf = s.cf, P = players(cf), me = s.ps[D.me], foe = two ? s.ps[1 - D.me] : null, app0 = $('#gn');
  if (D.lay !== 'draft') {
    D.lay = 'draft'; app0.innerHTML = hud('<b class="stop" id="stp"></b><b class="tm" id="tm" hidden></b>', '') + '<div class="top"><div class="reel" aria-hidden="true"><div class="strip" id="strip"></div></div><p class="note" id="note" role="status"></p></div><div class="wall"><section class="pcol"><div class="pc wait" id="pc"></div><div id="rsp"></div></section><div class="cards n' + stops(cf) + '" id="cards"></div><aside id="side"></aside></div>';
    stationStart(cf); D.sideH = D.rspH = '';
  }
  $('#stp').textContent = (cf.day ? 'Today\'s build. ' : '') + 'Pick ' + Math.min(stops(cf), s.n + (s.ph === 'show' ? 0 : 1)) + ' of ' + stops(cf);
  const sp = s.car[2];
  if (D.sp !== sp || D.spSid !== s.sid) {
    const was = D.spSid === s.sid ? D.car : null; D.sp = sp; D.spSid = s.sid; D.car = s.car; D.lock = null; D.arr = 0; const p = P.L[s.car[1]], kin = P.by[s.car[0]].map((i) => P.L[i].n);
    if (s.car[3] === 'same') note(two && s.by !== me.n ? s.by + ' asked for a new player' : ''); else if (s.by && was && s.n === D.sawN) note(two && s.by !== me.n ? s.by + ' asked for a new team' : ''); else note('');
    D.sawN = s.n; arrive(was && was[0], s.car[0], s.car[3], kin, () => { if (D.sp !== sp || !D.s || D.s.sid !== s.sid) return; D.arr = sp; pcard(P.teams[p.t], p, cf, 'in'); note(''); cards(true); side(); });
  }
  if (s.ph === 'show' && D.shown !== s.sid + ':' + s.n) { D.shown = s.sid + ':' + s.n; const r = s.res[me.id]; if (!D.wt) { tone(523, .09, 'triangle', .11); tone(784, .14, 'triangle', .1, 0, .07); if (r && r[1]) note('You both picked it. ' + foe.n + ' had first pick, so yours is 8 lower.'); else if (two && s.res[foe.id][1]) note('You both picked it. You had first pick, so ' + foe.n + '\'s is 8 lower.'); } D.lock = null; }
  cards(); side();
}
function note(t) { const e = $('#note'); if (e) e.textContent = t; }
function cards(fresh) {
  const s = D.s, el = $('#cards'); if (!el || !s) return; const cf = s.cf, P = players(cf), me = s.ps[D.me], got = s.got[me.id], p = P.L[s.car[1]], on = D.arr === s.car[2] && s.ph === 'pick', w = WT[cf.pos], lk = s.lk.includes(me.id) || D.lock != null;
  const key = [s.sid, s.car[2], on, got.length, lk, D.lock, s.ph].join(); if (key === D.key) return; D.key = key; const just = s.ph === 'show' ? got[got.length - 1][0] : -1;
  el.innerHTML = SK[cf.pos].map((t, i) => {
    const g = got.find((x) => x[0] === i); if (g) { const q = P.L[g[1]]; return card({ t, i, v: g[2], w: pips(w[i]), own: last(q.n) + (q.y ? ' \'' + q.y.slice(2) : ''), cls: (just === i ? 'just' : '') + (g[3] ? ' worn' : ''), lab: t + ': yours, ' + grade(g[2]) + ', from ' + q.n }); }
    return card({ t, i, v: on && !cf.hide ? p.r[i] : 0, q: on && cf.hide, w: pips(w[i]), act: !D.wt, off: !on || lk, cls: (on ? 'up' : '') + (D.lock === i ? ' lock' : ''), lab: t + (on && !cf.hide ? ', ' + grade(p.r[i]) + ', ' + p.r[i] : '') });
  }).join('');
}
function side() {
  const s = D.s, el = $('#side'); if (!el || !s) return; const cf = s.cf, two = s.ps.length > 1, me = s.ps[D.me], r = rowOf(s.got[me.id]), v = rated(r, cf), on = D.arr === s.car[2] && s.ph === 'pick' && !s.lk.length && D.lock == null, P = players(cf), more = P.by[s.car[0]].length > 1;
  const mini = (p) => { const g = rowOf(s.got[p.id]).slice(0, stops(cf)); return '<span class="mini">' + g.map((x, i) => '<i class="g' + (x ? grade(x) : '0') + '" title="' + SK[cf.pos][i] + '">' + (x ? grade(x) : '') + '</i>').join('') + '</span>'; };
  const row = (p, i) => '<div class="pr" data-pid="' + esc(p.id) + '" style="--k:' + HUES[i] + '"><b>' + esc(p.n) + '</b>' + (i === s.tk ? '<span class="token" title="Gets the skill if you both pick the same one">First pick</span>' : '') + '<em>' + (s.lk.includes(p.id) || (i === D.me && D.lock != null) ? 'Picked' : s.got[p.id].length ? rated(rowOf(s.got[p.id]), cf).toFixed(1) : '') + '</em>' + mini(p) + '</div>', n = s.got[me.id].length;
  const h = two ? '<div class="prs">' + s.ps.map(row).join('') + '</div>' : '<div class="far">' + figH(HUES[1], ls.get('nm', ME() || 'You'), ls.get('no', 7), SP[cf.pos][0] === 'nba', { me: 1 }) + '<p><b>' + (v ? v.toFixed(1) : '--') + '</b><span>' + (v ? 'overall so far' : SP[cf.pos][1]) + '</span></p><u style="--v:' + n / stops(cf) * 100 + '%"></u></div>';
  const q = D.wt ? '' : cf.day ? '<p class="net">Everyone gets the same players today, so there are no extra spins.</p>' : '<div class="pas"><button class="bt sm" type="button" data-act="pass"' + (on && s.lp[me.id] ? '' : ' disabled') + ' title="Spin again for a different team">' + (s.lp[me.id] ? 'New team' : 'Team used') + '</button><button class="bt sm" type="button" data-act="other"' + (on && s.nx[me.id] && more ? '' : ' disabled') + ' title="A different player from the same team">' + (s.nx[me.id] ? 'New player' : 'Player used') + '</button></div>';
  if (h !== D.sideH || !el.innerHTML) { D.sideH = h; el.innerHTML = h; figs(); } if (q !== D.rspH) { D.rspH = q; $('#rsp').innerHTML = q; }
}
function pcard(T, p, cf, cls, name) { const e = $('#pc'); if (!e) return; e.className = 'pc'; void e.offsetWidth; e.className = 'pc ' + (cls || ''); e.style.setProperty('--c', T ? T.c : '#c3cde0'); e.innerHTML = '<div class="pj">' + jersey(T, name || (p ? last(p.n) : ''), SP[cf.pos][0] === 'nba') + '</div><div class="pi"><h2>' + (p ? esc(p.n) : T ? esc(T.n) : 'Spinning') + '</h2><p>' + (p ? esc(subOf(p, cf)) : '&nbsp;') + '</p><div class="st0">' + (p ? statOf(p, cf) : STN[SP[cf.pos][0] === 'nba' ? 'nba' : cf.pos].map((n) => '<span><b>-</b> ' + n + '</span>').join('')) + '</div></div>'; }
function take(i) { const s = D.s; if (!s || i >= stops(s.cf) || D.wt || s.ph !== 'pick' || D.arr !== s.car[2] || D.lock != null || s.lk.includes(R.id) || s.got[s.ps[D.me].id].some((g) => g[0] === i)) return; D.lock = i; tone(420, .05, 'triangle', .1); cards(); side(); act('t:' + i + ':' + s.car[2]); }
document.addEventListener('keydown', (e) => { if (e.target.closest('input') || !/^[0-9]$/.test(e.key) || e.ctrlKey || e.metaKey || !D.s) return; if (D.s.ph === 'pick') take((+e.key + 9) % 10); else if (D.s.ph === 'play' && e.key > '0' && e.key < '4') blockPick(+e.key - 1); });
setInterval(() => { const e = $('#tm'); if (!e || !D.s) return; const t = D.end ? Math.ceil((D.end - pnow()) / 1000) : 0, on = D.end && t < 16 && !(D.s.lk && D.s.lk.includes(R.id)); e.hidden = !on; if (on) { const v = String(Math.max(0, t)); if (e.textContent !== v) { e.textContent = v; e.classList.toggle('low', t < 6); if (t < 6 && t > 0) tone(700, .04, 'square', .03); } } }, 200);

/* ---------- the spinner ---------- */
const ST = {}, TILES = 24;
function stationStart(cf) { stopStation(); ST.cf = cf; }
function stopStation() { ST.job = null; clearTimeout(ST.t); }
const tile = (T) => '<span class="rt" style="--c:' + T.c + '"><i>' + esc(T.a) + '</i><b>' + esc(T.nick) + '</b></span>';
/* it slides past a row of teams and stops on t, then runs through that team's players and stops on yours */
function arrive(from, t, kind, kin, done) {
  const cf = ST.cf, P = players(cf), all = Object.keys(P.by), el = $('#strip'), same = kind === 'same' && from === t && el.children.length, job = ST.job = {}, a = 3, z = a + TILES - 4, t0 = pnow(), T = same || calm ? 0 : 1500, R1 = calm || kin.length < 2 ? 0 : 520;
  const at = (i) => { el.style.transform = 'translateX(calc(var(--tw)*' + -(i + .5).toFixed(3) + '))'; };
  if (!same) { const L = []; for (let i = 0; i < z + 5; i++) { let k, n = 0; do k = pick1(all); while ((k === L[i - 1] || k === t) && n++ < 9); L.push(k); } if (from) L[a] = from; L[z] = t; el.className = 'strip'; el.innerHTML = L.map((k) => tile(P.teams[k])).join(''); at(calm ? z : a); pcard(null, null, cf, 'wait'); }
  const land = () => { at(z); el.className = 'strip set'; el.children[z].classList.add('hit'); }, fin = () => { ST.job = null; clearTimeout(ST.t); land(); tone(660, .1, 'triangle', .1); tone(880, .16, 'triangle', .09, 0, .08); done(); }; let tick = a, set = same ? 1 : 0, k0 = -1;
  if (calm) { fin(); return; }
  const f = () => {
    if (ST.job !== job || !el.isConnected) return; const n = pnow() - t0;
    if (n < T) { const x = a + (z - a) * (1 - Math.pow(1 - n / T, 3.1)); at(x); if (Math.round(x) !== tick) { tick = Math.round(x); tone(520, .018, 'square', .022); } requestAnimationFrame(f); return; }
    if (!set) { set = 1; land(); tone(440, .12, 'triangle', .1); }
    if (n < T + R1) { const k = Math.floor((n - T) / 65); if (k !== k0) { k0 = k; const nm = kin[k % kin.length], T0 = P.teams[t]; pcard(T0, null, cf, 'wait', last(nm)); const h = $('#pc h2'); if (h) h.textContent = nm; tone(700, .014, 'square', .018); } requestAnimationFrame(f); return; }
    fin();
  }; requestAnimationFrame(f); clearTimeout(ST.t); ST.t = setTimeout(() => { if (ST.job === job && el.isConnected) fin(); }, T + R1 + 900);
}
if (document.fonts && document.fonts.load) Promise.all(['800 40px Rubik', '500 20px Rubik'].map((f) => document.fonts.load(f))).then(() => { $$('.fg0').forEach((c) => { delete c.dataset.done; }); figs(); if (C) drawMe(); if (SC.on) { SC.bg = null; scSize(); } }).catch(() => {});
