/* ---------- The league: every team, every game. Starts from this season's real rosters and stats, then ages, retires and drafts its way forward.
   Everything here comes out the same for the same seed and year, so a save only needs those two numbers. ---------- */
const hash = (...a) => { let h = 2166136261; a.join('|').split('').forEach((c) => { h = Math.imul(h ^ c.charCodeAt(0), 16777619); }); return h >>> 0; };
const jumble = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gauss = (r) => { let a = 0; for (let i = 0; i < 6; i++) a += r(); return (a - 3) / .707; };
const FN = 'Marcus,Jalen,Tyler,Andre,Malik,Isaiah,Devin,Cam,Trey,Darius,Xavier,Elijah,Jordan,Kobe,Micah,Noah,Mateo,Luka,Nikola,Amari,Zaire,Khalil,Jaylen,Terrence,Caleb,Josiah,Dante,Quincy,Rashad,Theo,Emeka,Kwame,Diego,Rafael,Mason,Cole,Hunter,Wyatt,Bryce,Silas,Omar,Yusuf,Kai,Roman,Damon,Reggie,Curtis,Vince,Leo,Ezra'.split(','), LN = 'Whitfield,Okafor,Hollis,Pruitt,Vance,Mbeki,Castellan,Rowe,Easton,Draper,Kincaid,Boateng,Lockhart,Salazar,Petrov,Whitaker,Nwosu,Bridgers,Teague,Ransom,Colvin,Marchetti,Diallo,Ferreira,Hargrove,Bellamy,Osei,Strickland,Mcrae,Dunmore,Voss,Kessler,Abara,Tillman,Gaines,Rutledge,Sorensen,Beaumont,Achebe,Winslow,Delacroix,Hawthorne,Mercer,Ibarra,Langford,Pickett,Quarles,Sturgis,Thorne,Yarborough'.split(',');
const nameOf = (r) => pick1(FN, r) + ' ' + pick1(LN, r);
/* one number for a player, on the same scale for everybody in the league */
const CURVE = [[40, 40], [60, 62], [68, 72], [80, 86], [88, 94], [93, 97], [99, 99]];
const ovOf = (r, pos) => { const w = WT[pos]; let a = 0, b = 0; r.forEach((v, i) => { if (v) { a += v * w[i]; b += w[i]; } }); if (!b) return 0; const x = a / b; let i = 1; while (i < CURVE.length - 1 && x > CURVE[i][0]) i++; const [x0, y0] = CURVE[i - 1], [x1, y1] = CURVE[i]; return Math.round(clamp(y0 + (x - x0) * (y1 - y0) / (x1 - x0), 40, 99) * 10) / 10; };
const QUOTA = { QB: 2, RB: 2, WR: 4, TE: 2, ED: 4, LB: 3, DB: 5 }, START = { QB: [1], RB: [1, .42], WR: [1, .9, .55, .2], TE: [1, .35], ED: [1, .9, .55, .35], LB: [1, .85, .4], DB: [1, 1, .8, .6, .35] }, PW = { QB: [.33], RB: [.07, .02], WR: [.09, .06, .03], TE: [.05], ED: [.08, .06, .03], LB: [.05, .03], DB: [.06, .04, .03] };
const TW = [.22, .18, .15, .12, .1, .08, .06, .05, .04], MINS = [35.5, 34.5, 33, 31, 29, 24, 20.5, 17, 13, 6], GAIN = { nba: .16, nfl: .125 };
function lgNew(sp, seed) {
  const L = { sp, seed, yr: 0, P: [], off: {}, id: 0 }; PL[sp].now.split('~').forEach((l) => { const x = l.split('|'), r = [...x[4]].map((c) => c.charCodeAt(0) - 8), st = x[5].split(',').map(Number), ps = sp === 'nba' ? [...x[2]] : [x[2]], b = ps.map((p) => [ovOf(r, p), p]).sort((a, z) => z[0] - a[0])[0]; let s = st; if (sp === 'nfl') { const g = st[st.length - 2]; s = st.slice(0, -2).map((v) => v * 17 / Math.max(4, g)); }
    let o = b[0]; if (sp === 'nba') o = clamp(o * .72 + (58 + st[0] * 1.05 + st[1] * .55 + st[2] * .9 + (st[3] + st[4]) * 2.2) * .28, 50, 98); L.P.push({ id: L.id++, n: x[1], t: x[0], p: b[1], a: +x[6], o: Math.round(o * 10) / 10, o0: o, st: s }); });
  const T = Object.keys(TMS[sp]); T.forEach((t) => { L.off[t] = 0; }); const s = {}; T.forEach((t) => { s[t] = strength(L, t); }); const m = avg(...Object.values(s)); T.forEach((t) => { const w = clamp(TMS[sp][t].w, .16, .84); L.off[t] = m + Math.log(w / (1 - w)) / GAIN[sp] * .92 - s[t]; }); return L;
}
const roster = (L, t) => L.P.filter((p) => p.t === t).sort((a, b) => b.o - a.o);
/* how good a team is. me = {t, o, p}: your player takes minutes from whoever he's better than */
function strength(L, t, me) {
  const R0 = roster(L, t).filter((p) => !me || !(me.out || []).includes(p.id)); let s = L.off[t] || 0;
  if (L.sp === 'nba') { const o = R0.map((p) => p.o); if (me && me.t === t && !me.hurt) { o.push(me.o); o.sort((a, b) => b - a); } TW.forEach((w, i) => { s += w * (o[i] || 58); }); return s; }
  for (const p in PW) { const o = R0.filter((q) => q.p === p).map((q) => q.o); if (me && me.t === t && me.p === p && !me.hurt) { o.push(me.o); o.sort((a, b) => b - a); } PW[p].forEach((w, i) => { s += w * (o[i] || 58); }); } if (me && me.t === t && !me.hurt && me.p !== 'QB') s += (me.o - 78) * .075; return s;
}
function growth(p, sp, r) { const late = p === 'QB' ? 6 : p === 'RB' ? -2 : 0; return (a) => { a -= late; return (a <= 21 ? 2.9 : a <= 23 ? 2 : a <= 25 ? .9 : a <= 29 ? .1 : a <= 32 ? -.9 : a <= 35 ? -2.1 : -3.6) + gauss(r) * 1.5; }; }
function lgNext(L) {
  const r = seeded(hash(L.seed, 'age', L.yr)), sp = L.sp; L.yr++; const s0 = {}; Object.keys(TMS[sp]).forEach((t) => { s0[t] = strength(L, t); L.off[t] = L.off[t] * .6 + gauss(r) * 1.1; });
  L.P = L.P.filter((p) => { p.a++; p.rk = 0; p.o = Math.round(clamp(p.o + growth(p.p, sp, r)(p.a), 45, 97.5) * 10) / 10; const end = p.a - (p.p === 'QB' ? 5 : p.p === 'RB' ? -4 : 0); return !(end >= 34 && r() < (end - 33) * .16 + (p.o < 72 ? .35 : 0)) && !(p.o < 58 && r() < .6); });
  /* free agency: some players trade places */
  for (let i = 0, n = Math.round(L.P.length * .07); i < n; i++) { const a = pick1(L.P, r), b = L.P.filter((q) => q.p === a.p && q.t !== a.t && Math.abs(q.o - a.o) < 7); if (b.length) { const q = pick1(b, r), t = q.t; q.t = a.t; a.t = t; } }
  /* the draft: the worst teams pick first */
  const T = Object.keys(TMS[sp]).sort((a, b) => s0[a] - s0[b]); L.draft = [];
  const add = (t, p, o, k) => { const q = { id: L.id++, n: nameOf(r), t, p, a: 19 + Math.floor(r() * 4) + (sp === 'nfl' ? 2 : 0), o, o0: o, rk: 1, pk: k }; q.st = genStats(sp, p, o, r); L.P.push(q); return q; };
  if (sp === 'nba') T.forEach((t, k) => { L.draft.push(add(t, pick1(['G', 'W', 'B'], r), Math.round((80 - k * .32 + gauss(r) * 2.6) * 10) / 10, k + 1)); while (roster(L, t).length < 10) add(t, pick1(['G', 'W', 'B'], r), 60 + r() * 7, 0).rk = 0; roster(L, t).slice(12).forEach((p) => { L.P.splice(L.P.indexOf(p), 1); }); });
  else { const need = (t) => Object.keys(QUOTA).map((p) => { const q = L.P.filter((x) => x.t === t && x.p === p); return [p, (q.length < QUOTA[p] ? 20 : 0) + 80 - (q.length ? Math.max(...q.map((x) => x.o)) : 50) + (p === 'QB' ? 6 : 0) + r() * 14]; }).sort((a, b) => b[1] - a[1])[0][0]; T.forEach((t, k) => { L.draft.push(add(t, need(t), Math.round((82 - k * .28 + gauss(r) * 2.4) * 10) / 10, k + 1)); }); T.forEach((t) => { for (const p in QUOTA) { let q = L.P.filter((x) => x.t === t && x.p === p).sort((a, b) => b.o - a.o); while (q.length < QUOTA[p]) q.push(add(t, p, 62 + r() * 9, 0)); q.slice(QUOTA[p] + 1).forEach((x) => { L.P.splice(L.P.indexOf(x), 1); }); } }); }
  return L;
}
const lgAt = (sp, seed, yr) => { const L = lgNew(sp, seed); while (L.yr < yr) lgNext(L); return L; };
/* a stat line for a made-up player who's this good */
function genStats(sp, p, o, r) {
  const g = (m, s) => Math.max(0, m + gauss(r) * s), x = (o - 60) / 36; if (sp === 'nba') { const b = p === 'B', gd = p === 'G'; return [g(6 + x * 19, 2), g(b ? 5 + x * 6 : 2.6 + x * 3, .8), g(gd ? 2.4 + x * 5 : 1 + x * 2.6, .8), g(.7 + x * .6, .2), g(b ? .8 + x * 1.2 : .3 + x * .3, .15), 0]; }
  return { QB: [g(2500 + x * 1700, 220), g(14 + x * 19, 3), g(14 - x * 6, 2), g(180, 150)], RB: [g(480 + x * 800, 110), g(3 + x * 8, 2), g(18 + x * 30, 9), g(130 + x * 270, 60)], WR: [g(38 + x * 55, 8), g(480 + x * 820, 90), g(2.5 + x * 7, 1.5)], TE: [g(30 + x * 50, 8), g(300 + x * 600, 80), g(2 + x * 6, 1.3)], ED: [g(3.5 + x * 9.5, 1.5), g(32 + x * 22, 8), g(1 + x * 2, .7)], LB: [g(75 + x * 55, 12), g(1.5 + x * 3, 1), g(.6 + x * 1.6, .6)], DB: [g(1 + x * 3.4, .9), g(5 + x * 8, 2), g(48 + x * 30, 9)] }[p];
}
/* what everyone else ends the season with (n = share of it played so far, 0 to 1) */
function seasonLine(L, p, share) {
  const r = seeded(hash(L.seed, L.yr, p.id)), k = clamp(1 + (p.o - p.o0) * (L.sp === 'nba' ? .026 : .022), .35, 1.5), st = p.st.map((v) => v * k * (1 + gauss(r) * (L.sp === 'nba' ? .055 : .1))); if (L.sp === 'nfl') { const inj = r() < .13 ? .45 + r() * .4 : 1, s = share == null ? 1 : share; return st.map((v) => v * inj * s * (s < 1 ? 1 + (r() - .5) * .3 * (1 - s) : 1)); } return share != null && share < 1 ? st.map((v) => Math.max(0, v * (1 + (r() - .5) * .22 / Math.sqrt(1 + share * 12)))) : st;
}
/* ---- who plays who, and when ---- */
const divOf = (sp, t) => Object.keys(DIVS[sp]).find((d) => DIVS[sp][d].split(' ').includes(t));
function schedule(L) {
  const r = seeded(hash(L.seed, 'sched', L.yr)), T = Object.keys(TMS[L.sp]);
  if (L.sp === 'nfl') { /* the real 2026 schedule, with teams changing places inside the same shape in later years */
    const map = {}; if (!L.yr) T.forEach((t) => { map[t] = t; }); else ['AFC', 'NFC'].forEach((c) => { const D0 = Object.keys(DIVS.nfl).filter((d) => d.startsWith(c)), D1 = jumble(D0.slice(), r); D0.forEach((d, i) => { const a = DIVS.nfl[d].split(' '), b = jumble(DIVS.nfl[D1[i]].split(' '), r); a.forEach((t, k) => { map[t] = b[k]; }); }); }); return SCHED.split('~').map((w) => w.split(',').map((g) => { const [a, h] = g.split('@'); return [map[h], map[a]]; })); }
  const G = [], E = T.filter((t) => !TMS.nba[t].k), W = T.filter((t) => TMS.nba[t].k), put = (a, b, n) => { for (let i = 0; i < n; i++) G.push(i % 2 ? [a, b] : [b, a]); }; E.forEach((a) => W.forEach((b) => put(a, b, 2)));
  [E, W].forEach((C0) => { C0.forEach((a, i) => C0.slice(i + 1).forEach((b) => { const da = divOf('nba', a), db = divOf('nba', b); if (da === db) { put(a, b, 4); return; } const x = DIVS.nba[da].split(' ').indexOf(a), y = DIVS.nba[db].split(' ').indexOf(b); put(...(r() < .5 ? [a, b] : [b, a]), (x + y) % 5 < 2 ? 3 : 4); })); }); jumble(G, r);
  const days = []; let left = G; while (left.length) { const busy = new Set(), day = [], rest = []; left.forEach((g) => { if (day.length < 13 && !busy.has(g[0]) && !busy.has(g[1])) { busy.add(g[0]); busy.add(g[1]); day.push(g); } else rest.push(g); }); days.push(day); left = rest; } return days;
}
const dayName = (sp, yr, i, n) => { const y = 2026 + yr, d = sp === 'nba' ? new Date(y, 9, 20 + Math.round(i * 174 / n)) : null; return d ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + d.getDate() : 'Week ' + (i + 1); };
const winP = (sp, a, b) => 1 / (1 + Math.exp(-((a - b) * GAIN[sp] + (sp === 'nba' ? .17 : .12))));   /* a is at home */
/* ---- the table, and who's in the playoffs ---- */
const pct = (x) => x[0] + x[1] ? x[0] / (x[0] + x[1]) : 0;
const table = (L, W, k) => Object.keys(TMS[L.sp]).filter((t) => k == null || TMS[L.sp][t].k === k).sort((a, b) => pct(W[b]) - pct(W[a]) || hash(L.seed, L.yr, a) - hash(L.seed, L.yr, b));
function seeds(L, W, k) { const t = table(L, W, k); if (L.sp === 'nba') return t.slice(0, 10); const win = Object.keys(DIVS.nfl).map((d) => t.find((x) => divOf('nfl', x) === d)).filter(Boolean).sort((a, b) => t.indexOf(a) - t.indexOf(b)); return win.concat(t.filter((x) => !win.includes(x)).slice(0, 3)); }
/* a believable final score; win = the first team won */
function score(sp, win, r) { if (sp === 'nba') { const lo = 96 + Math.floor(r() * 27), m = 1 + Math.floor(Math.abs(gauss(r)) * 10.5); return win ? [lo + m, lo] : [lo, lo + m]; } const hi = pick1([17, 20, 20, 23, 24, 24, 27, 27, 28, 30, 31, 34, 35, 38], r), lo = pick1([3, 6, 7, 10, 10, 13, 14, 16, 17, 17, 20, 21, 24, 27].filter((x) => x < hi), r); return win ? [hi, lo] : [lo, hi]; }
