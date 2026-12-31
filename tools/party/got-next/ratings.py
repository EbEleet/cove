"""Works out every rating in Build a Player from public box scores and writes ../got-next-data.js.
  python3 tools/party/got-next/ratings.py <folder with the csv files>
The files are free, open data: nflverse (st<year>.csv, players.csv, combine.csv, ngsr.csv) and sportsdataverse (nba<year>.csv, nr2027.csv).
Each skill is how far a player stood above or below everyone at his position that season, on a 40 to 99 scale.
hand.py holds the ones box scores can't show (a handle, a throwing arm) and the legends from before the files start."""
import sys, re, json, os, warnings
sys.dont_write_bytecode = True
import numpy as np, pandas as pd
warnings.filterwarnings('ignore')
D = sys.argv[1] + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import hand
rd = lambda n, **k: pd.read_csv(D + n, low_memory=False, **k)
def z(s, w=None):
    s = s.astype(float); m, d = s.mean(), s.std(); return ((s - m) / (d or 1)).fillna(-.2).clip(-2.6, 3.2)
def scale(s, mid=70, step=11.5): return (mid + step * z(s)).round().clip(42, 99).astype(int)
key = lambda n: re.sub(r'[^a-z]', '', re.sub(r'\b(jr|sr|ii|iii|iv)\b\.?', '', str(n).lower()))

# ---------- basketball ----------
NT = {'GS': 'GSW', 'NO': 'NOP', 'NY': 'NYK', 'SA': 'SAS', 'UTAH': 'UTA', 'WSH': 'WAS', 'NJ': 'BKN', 'SEA': 'OKC', 'NOH': 'NOP', 'NOK': 'NOP', 'CHH': 'NOP', 'VAN': 'MEM', 'UTH': 'UTA', 'PHO': 'PHX', 'CHO': 'CHA', 'BRK': 'BKN'}
TID = {}
def nba_year(y, d=None):
    if d is None:
        d = rd('nba%d.csv' % y, usecols=['season_type', 'game_id', 'athlete_id', 'athlete_display_name', 'team_id', 'team_abbreviation', 'minutes', 'field_goals_made', 'field_goals_attempted', 'three_point_field_goals_made', 'three_point_field_goals_attempted', 'free_throws_made', 'free_throws_attempted', 'offensive_rebounds', 'defensive_rebounds', 'rebounds', 'assists', 'steals', 'blocks', 'turnovers', 'points', 'team_winner', 'athlete_position_abbreviation'])
        d = d[(d.season_type == 2) & (d.team_id < 31)]
    d = d[pd.to_numeric(d.minutes, errors='coerce').fillna(0) > 0]
    if 'w' not in d: d['w'] = 1.
    d.columns = [{'field_goals_made': 'fgm', 'field_goals_attempted': 'fga', 'three_point_field_goals_made': 'tpm', 'three_point_field_goals_attempted': 'tpa', 'free_throws_made': 'ftm', 'free_throws_attempted': 'fta', 'offensive_rebounds': 'orb', 'defensive_rebounds': 'drb', 'rebounds': 'reb', 'assists': 'ast', 'steals': 'stl', 'blocks': 'blk', 'turnovers': 'tov', 'points': 'pts', 'athlete_position_abbreviation': 'pos', 'athlete_display_name': 'name', 'athlete_id': 'id', 'minutes': 'min'}.get(c, c) for c in d.columns]
    st = ['min', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta', 'orb', 'drb', 'reb', 'ast', 'stl', 'blk', 'tov', 'pts']
    for c in st: d[c] = pd.to_numeric(d[c], errors='coerce').fillna(0) * d.w
    d['win'] = d.team_winner.astype(str).str.lower().eq('true') * d.w
    g = d.groupby(['id', 'team_id']).agg(name=('name', 'last'), pos=('pos', 'last'), g=('w', 'sum'), win=('win', 'sum'), **{c: (c, 'sum') for c in st}).reset_index()
    return g
def nba_rate(g, mn=20, mm=11):
    g = g[(g.g >= mn) & (g['min'] / g.g >= mm)].copy(); n = g.g; tp = g.pos.astype(str)
    g['ppg'] = g.pts / n; m36 = g['min'] / 36
    p3 = (g.tpm + 25 * .34) / (g.tpa + 25 / 1); p3 = (g.tpm + 60 * .345) / (g.tpa + 60); ft = (g.ftm + 20 * .75) / (g.fta + 20); p2 = (g.fgm - g.tpm + 40 * .5) / (g.fga - g.tpa + 40); ts = g.pts / (2 * (g.fga + .44 * g.fta) + 1)
    guard = tp.str.contains('G').astype(float); big = tp.eq('C') | tp.eq('PF') * .5
    g['sh'] = scale(.42 * z(np.sqrt(g.tpm / n)) + .33 * z(p3) + .3 * z(ft) + .15 * z(g.ppg) + .1 * z(ts))
    g['fi'] = scale(.5 * z(np.sqrt((g.fgm - g.tpm) / n)) + .3 * z(p2) + .35 * z(np.sqrt(g.fta / n)) + .1 * z(ts))
    g['ha'] = scale(.45 * z(np.sqrt(g.ast / m36)) + .4 * z(np.sqrt(g.ppg)) + .55 * z(guard) - .3 * z(big.astype(float)) - .1 * z(g.tov / m36))
    g['pa'] = scale(.95 * z(np.sqrt(g.ast / n)) + .2 * z((g.ast + 8) / (g.tov + 8)))
    g['re'] = scale(.8 * z(np.sqrt(g.reb / n)) + .25 * z(g.reb / m36))
    g['de'] = scale(.45 * z(np.sqrt(g.stl / n)) + .5 * z(np.sqrt(g.blk / n)) + .2 * z(np.sqrt(g.drb / n)) + .25 * z(g['min'] / n) + .15 * z(g.win / n))
    g['at'] = scale(.4 * z(np.sqrt(g.blk / m36)) + .3 * z(np.sqrt(g.stl / m36)) + .4 * z(np.sqrt(g.fta / m36)) + .25 * z(np.sqrt(g.orb / m36)) + .3 * z(guard) + .2 * z(g.ppg))
    g['cl'] = scale(.75 * z(np.sqrt(g.ppg)) + .35 * z(g.win / n) + .2 * z(ft) + .2 * z(g['min'] / n))
    g['val'] = g.pts / n + 1.1 * g.reb / n + 1.5 * g.ast / n + 2 * (g.stl + g.blk) / n + 4 * (g.win / n - .5)
    return g
NK = ['sh', 'fi', 'ha', 'pa', 're', 'de', 'at', 'cl']
R27 = rd('nr2027.csv'); R27['T'] = R27.team_abbreviation.replace(NT)
TEAMN = {r['T']: (r.team_display_name, r.team_color if isinstance(r.team_color, str) else '%06d' % int(r.team_color)) for _, r in R27.drop_duplicates('T').iterrows()}
tid = {int(r.team_id): r['T'] for _, r in R27.drop_duplicates('T').iterrows()}
def hgt(h):
    m = re.match(r"(\d+)' ?(\d+)", str(h)); return int(m[1]) * 12 + int(m[2]) if m else 78
a, b = nba_year(2026), nba_year(2027); b2 = b.copy()
for c in ['g', 'win', 'min', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta', 'orb', 'drb', 'reb', 'ast', 'stl', 'blk', 'tov', 'pts']: b2[c] = b2[c] * 2.2
cur = pd.concat([a, b2]).groupby('id').agg(name=('name', 'last'), pos=('pos', 'last'), **{c: (c, 'sum') for c in ['g', 'win', 'min', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta', 'orb', 'drb', 'reb', 'ast', 'stl', 'blk', 'tov', 'pts']}).reset_index()
cur = nba_rate(cur, 14, 10); ros = R27.set_index('athlete_id')
cur = cur[cur.id.isin(ros.index)]; cur['T'] = [ros.loc[i, 'T'] if not isinstance(ros.loc[i], pd.DataFrame) else ros.loc[i].iloc[0]['T'] for i in cur.id]; cur['h'] = [hgt(ros.loc[i, 'height']) for i in cur.id]; cur['pos'] = [ros.loc[i, 'position_abbreviation'] for i in cur.id]
def nba_pos(p, h, reb, ast=0):
    p = str(p); o = ''
    if 'G' in p: o += 'G'
    if ('F' in p and p != 'PF') or ('G' in p and h >= 78): o += 'W'
    if 'C' in p or p == 'PF' or ('F' in p and (h >= 81 or reb >= 7.4)): o += 'B'
    return o or 'W'
LV = {'S': 97, 'A': 90, 'B': 81, 'C': 72, 'D': 61, 'F': 48}
def fix(name, vals, table, year=None):
    h = table.get(key(name)); vals = list(vals)
    if h:
        for i, c in enumerate(h):
            if c != '.': vals[i] = LV[c] + (max(-3, min(3, vals[i] - {'S': 95, 'A': 90, 'B': 82, 'C': 72, 'D': 61, 'F': 50}[c])) if c != 'S' else (2 if vals[i] > 92 else 0))
    return [int(max(40, min(99, v))) for v in vals]
# inches to a size grade
def tall(h): return int(np.interp(h, [63, 69, 72, 74, 76, 78, 80, 82, 84, 86, 88], [40, 46, 56, 63, 70, 77, 83, 88, 93, 97, 99]))
def nba10(name, r, table, h, pos, legs=None):
    """the eight from the stats and hand.py, with legs split into speed and bounce, plus size"""
    v = fix(name, r, table); at = v[6]; g, b = 'G' in str(pos), 'B' in str(pos) or 'C' in str(pos); k = len(name) * 7 % 5 - 2; B = hand.BODY.get(key(name)); h = B[0] if B else h
    sp = at * .7 + np.interp(h, [71, 75, 79, 82, 86], [92, 84, 72, 60, 46]) * .3 + k; bo = at * .8 + 15 + (3 if b and not g else 0) - k; q = [sp, bo]
    for i, c in enumerate(legs or (B[1:] if B else '..')):
        if c != '.': q[i] = LV[c] + k * .8
    return [int(max(40, min(99, round(x)))) for x in v[:6] + q + [tall(h), v[7]]]
HT0 = {}
for y in (2025, 2026, 2027):
    for _, r0 in rd('nr%d.csv' % y).iterrows(): HT0[key(r0.full_name)] = hgt(r0.height)
st3 = lambda r: ','.join('%.1f' % (r[c] / r.g) for c in ('pts', 'reb', 'ast', 'stl', 'blk', 'min'))
out = {'nba': {'now': [], 'all': []}, 'nfl': {'now': [], 'all': []}}
AGE = {r0.athlete_id: int(r0.age) if r0.age == r0.age else 25 for _, r0 in R27.iterrows()}; ROOK = {r0.athlete_id for _, r0 in R27.iterrows() if r0.experience_years == 0}
for T, g in cur.groupby('T'):
    g = g.sort_values('val', ascending=False).head(10)
    for _, r in g.iterrows(): P = nba_pos(r.pos, r.h, r.reb / r.g); out['nba']['now'].append([T, r['name'], P, 0, nba10(r['name'], r[NK], {**hand.NBA, **hand.NBA_NOW}, r.h, P, hand.NOW_LEGS.get(key(r['name']))), st3(r), AGE.get(r.id, 26)])
past = []
for y in range(2002, 2028):
    g = nba_rate(nba_year(y), 40 if y < 2027 else 16, 20); g['y'] = y; g['T'] = [tid.get(int(t)) for t in g.team_id]; past.append(g)
past = pd.concat(past); past = past[past['T'].notna()]
best = past.sort_values('val', ascending=False).drop_duplicates(['id', 'T'])
HP = {}
for T, g in best.groupby('T'):
    leg = [l for l in hand.NBA_OLD if l[0] == T]; names = {key(l[1]) for l in leg}
    for l in leg: out['nba']['all'].append([T, l[1], l[2], l[3], nba10(l[1], [LV[c] + (i * 7 + len(l[1])) % 5 - 2 for i, c in enumerate(l[4])], {}, 78, l[2]), ''])
    g = g[~g['name'].map(key).isin(names)]; n = 0
    for _, r in g.head(13 - min(5, len(leg))).iterrows():
        h = hand.BODY[key(r['name'])][0] if key(r['name']) in hand.BODY else HT0.get(key(r['name']), 78); P = nba_pos(r.pos, h, r.reb / r.g); out['nba']['all'].append([T, r['name'], P, int(r.y), nba10(r['name'], r[NK], hand.NBA, h, P), st3(r)])

# ---------- football ----------
FT = {'STL': 'LA', 'SD': 'LAC', 'OAK': 'LV', 'SL': 'LA', 'ARZ': 'ARI', 'BLT': 'BAL', 'CLV': 'CLE', 'HST': 'HOU', 'LAR': 'LA', 'JAC': 'JAX'}
pl = rd('players.csv').drop_duplicates('gsis_id').set_index('gsis_id'); cb = rd('combine.csv').drop_duplicates('pfr_id').set_index('pfr_id')
sep = rd('ngsr.csv'); sep = sep[(sep.week == 0)].set_index(['player_gsis_id', 'season']).avg_separation; sep = sep[~sep.index.duplicated()]
TKL = lambda d: d.def_tackles_solo.fillna(0) + d.def_tackle_assists.fillna(0) + d.def_tackles_with_assist.fillna(0)
def phys(i):
    p = pl.loc[i] if i in pl.index else None; h = p.height if p is not None else np.nan; w = p.weight if p is not None else np.nan; c = cb.loc[p.pfr_id] if p is not None and isinstance(p.pfr_id, str) and p.pfr_id in cb.index else None
    return h, w, (c.forty if c is not None else np.nan)
def nfl_year(y):
    d = rd('st%s.csv' % (y if y < 2024 or y == 1 else str(y)[2:])); d = d[d.season_type.astype(str).str.contains('REG')].copy(); d['T'] = d.recent_team.replace(FT); P = d.position.astype(str); n = d.games.clip(lower=1); O = []
    ph = pd.DataFrame([phys(i) for i in d.player_id], columns=['ht', 'wt', 'ft'], index=d.index); d = d.join(ph); yr = float(d.games.max())
    k = min(1, yr / 16)
    q = d[(P == 'QB') & (d.attempts >= 150 * k)].copy(); m = q.games.clip(lower=1); at = q.attempts
    if len(q):
        cpo = q.passing_cpoe.astype(float); cp = q.completions / at; acc = z(cpo) if cpo.notna().mean() > .6 else z(cp); ypa = q.passing_yards / at; deep = q.passing_20 / at if 'passing_20' in q else ypa; age = q.passing_air_yards / at; age = age if (age > 0).mean() > .6 else ypa
        epa = q.passing_epa / at
        V = [.5 * z(age) + .6 * z(deep) + .3 * z(ypa), .8 * acc + .35 * z(cp), .7 * z(deep) + .35 * z(age) + .25 * z(q.passing_40 / at), -.8 * z((q.passing_interceptions + 3) / (at + 120)) + .35 * z(q.passing_tds / at), -.8 * z((q.sacks_suffered + 4) / (at + 100)) + .25 * z(epa), z(np.sqrt(q.rushing_yards.clip(lower=0) / m)), .8 * z(epa) + .35 * z(q.passing_first_downs / at), .7 * z(q.passing_epa.fillna(0) + q.rushing_epa.fillna(0)) + .4 * z(q.passing_tds)]
        V.append(.75 * z(q.ht) + .5 * z(q.wt)); ST = [q.passing_yards, q.passing_tds, q.passing_interceptions, q.rushing_yards]
        O.append(pack(q, 'QB', V, q.passing_epa.fillna(0) + q.rushing_epa.fillna(0) + q.passing_yards / 60, y, ST))
    r = d[P.isin(['RB', 'FB', 'HB']) & (d.carries >= 75 * k)].copy()
    if len(r):
        m = r.games; c = r.carries; ypc = (r.rushing_yards + 60 * 4.2) / (c + 60); sp = -r.ft.fillna(4.52)
        V = [.75 * z(sp) + .5 * z(r.rushing_20 / c), .5 * z(r.wt) + .45 * z(np.sqrt(r.rushing_tds)) + .35 * z(c / m), .6 * z(r.rushing_epa / c) + .6 * z(ypc), .55 * z(r.rushing_10 / c) + .3 * z(sp) - .2 * z(r.wt) + .35 * z(r.receiving_yards_after_catch / m), .8 * z(np.sqrt(r.receptions / m)) + .3 * z(np.sqrt(r.receiving_yards / m)), .7 * z(r.rushing_20) + .5 * z(r.rushing_40), -.7 * z((r.rushing_fumbles.fillna(0) + r.receiving_fumbles.fillna(0) + 1) / (c + 60)) + .3 * z(c), .8 * z(c) + .4 * z(r.games)]
        V.append(.95 * z(r.wt) + .25 * z(r.ht)); ST = [r.rushing_yards, r.rushing_tds, r.receptions, r.receiving_yards]
        O.append(pack(r, 'RB', V, (r.rushing_yards + r.receiving_yards) / 10 + 4 * (r.rushing_tds + r.receiving_tds), y, ST))
    for wp in ('WR', 'TE'):
        w = d[(P == wp) & (d.targets.fillna(d.receptions) >= (48 if wp == 'WR' else 30) * k)].copy()
        if not len(w): continue
        m = w.games; t = w.targets.clip(lower=1); s = pd.Series([sep.get((i, y), np.nan) for i in w.player_id], index=w.index); te = (w.position == 'TE').astype(float); air = w.receiving_air_yards / t; air = air if (air > 0).mean() > .6 else w.receiving_yards / w.receptions.clip(lower=1)
        V = [.85 * z(-w.ft.fillna(4.5 + .16 * te)) + .3 * z(w.receiving_40), .7 * z((w.receptions + 12) / (t + 20)) + .45 * z(np.sqrt(w.receptions / m)), .75 * z(np.sqrt(w.receiving_yards / m)) + .4 * z(w.receiving_first_downs / m), .5 * z(air) + .7 * z(w.receiving_20 / m) + .2 * z(w.receiving_40 / m), .75 * z(w.receiving_yards_after_catch / w.receptions.clip(lower=1)) + .4 * z(w.receiving_yards_after_catch / m), .95 * z(np.sqrt(w.receiving_tds)), .6 * z(w.ht) + .6 * z(w.wt), (.65 * z(s) if s.notna().mean() > .5 else 0) + .5 * z(w.receptions / t) + .45 * z(np.sqrt(w.targets / m))]
        V.append(.6 * z(w.wt) + .5 * z(w.ht) + .4 * z(np.sqrt(w.receiving_tds)) + .3 * z(w.receptions / t) if wp == 'WR' else 1.1 * z(w.wt) - .15 * z(w.targets / m)); ST = [w.receptions, w.receiving_yards, w.receiving_tds]
        O.append(pack(w, wp, V, w.receiving_yards / 10 + 5 * w.receiving_tds + w.receptions / 3, y, ST))
    if y == 1999 or True:
        tk = d.def_tackles_solo.fillna(0) + d.def_tackle_assists.fillna(0) * .5; lbs = P.isin(['OLB', 'LB', 'MLB', 'ILB'])
        for ep in ('ED', 'LB'):
            e = d[(lbs & (tk >= 52 * k) & (d.def_sacks < 11 * k)) if ep == 'LB' else (P.isin(['DE', 'DT', 'OLB', 'LB', 'NT', 'DL', 'MLB', 'ILB', 'EDGE']) & (d.def_sacks >= 3.5 * k) & ~(lbs & (tk >= 62 * k) & (d.def_sacks < 8 * k)))].copy()
            if not len(e): continue
            m = e.games; T0 = tk[e.index]; ff = e.def_fumbles_forced; pc = e.def_pass_defended.fillna(0) + 2 * e.def_interceptions.fillna(0)
            V = [z(np.sqrt(e.def_sacks)) * .85 + .3 * z(e.def_qb_hits / m), .75 * z(e.wt) + .3 * z(e.def_tackles_for_loss / m), .8 * z(-e.ft.fillna(4.78)) + .25 * z(e.def_sacks), .7 * z(np.sqrt(e.def_tackles_for_loss / m)) + .5 * z(T0 / m), .95 * z(np.sqrt(T0 / m)), .8 * z(np.sqrt(ff)) + .4 * z(np.sqrt(e.def_interceptions + e.def_fumble_recovery_opp if 'def_fumble_recovery_opp' in e else e.def_interceptions)), .55 * z(e.def_qb_hits / m) + .35 * z(e.games) + .4 * z(e.def_sacks if ep == 'ED' else T0), .75 * z(e.ht) + .45 * z(e.wt), .95 * z(np.sqrt(pc / m))]
            ST = [e.def_sacks, TKL(e), ff] if ep == 'ED' else [TKL(e), e.def_sacks, e.def_interceptions]
            O.append(pack(e, ep, V, e.def_sacks * 6 + e.def_tackles_for_loss * 2 + T0 / 5 + ff * 3 if ep == 'ED' else T0 + e.def_sacks * 5 + e.def_tackles_for_loss * 2 + pc * 2.5 + ff * 4, y, ST))
        b = d[P.isin(['CB', 'S', 'SS', 'FS', 'DB', 'SAF']) & (tk >= 28 * k)].copy()
        if len(b):
            m = b.games; T0 = tk[b.index]
            V = [.85 * z(np.sqrt(b.def_pass_defended / m)) + .25 * z(b.position.eq('CB').astype(float)), .95 * z(np.sqrt(b.def_interceptions)), .95 * z(np.sqrt(T0 / m)), .9 * z(-b.ft.fillna(4.5)), .65 * z(b.ht) + .5 * z(b.wt), .6 * z(np.sqrt(b.def_tackles_for_loss / m)) + .5 * z(T0 / m), .85 * z(np.sqrt(b.def_sacks)) + .3 * z(np.sqrt(b.def_qb_hits)), .6 * z(np.sqrt(b.def_fumbles_forced)) + .5 * z(np.sqrt(b.def_tds)) + .35 * z(np.sqrt(b.def_interception_yards.clip(lower=0)))]
            V.append(.5 * z(b.def_pass_defended / m) + .4 * z(b.def_interceptions) + .35 * z(b.def_tackles_for_loss) + .3 * z(b.games)); ST = [b.def_interceptions, b.def_pass_defended, TKL(b)]
            O.append(pack(b, 'DB', V, b.def_interceptions * 9 + b.def_pass_defended * 2.6 + T0 / 5 + b.def_sacks * 4 + b.def_fumbles_forced * 4 + b.def_tds * 5, y, ST))
    return pd.concat(O)
clip9 = lambda v: int(max(42, min(99, round(v))))
def pack(d, p, V, val, y, ST):
    o = pd.DataFrame({'id': d.player_id, 'name': d.player_display_name, 'T': d['T'], 'p': p, 'y': y, 'g': d.games, 'val': val})
    for i, v in enumerate(V): o['r%d' % i] = scale(v)
    o['st'] = [','.join('%g' % round(float(x), 1) for x in t) for t in zip(*[x.fillna(0) for x in ST])]
    return o
FK = ['r%d' % i for i in range(9)]; ally = pd.concat([nfl_year(y) for y in range(1999, 2027)])
HT = {'QB': hand.QB, 'RB': hand.RB, 'WR': hand.WR, 'TE': {k: v + '.' for k, v in hand.WR.items()}, 'ED': hand.ED, 'LB': hand.ED, 'DB': hand.DB}
HT['TE'].update({k: HT['TE'].get(k, '.' * 9)[:8] + v for k, v in hand.BLOCK.items()})
rk = {'QB': (2, 5), 'RB': (2, 5), 'WR': (4, 6), 'TE': (2, 4), 'ED': (4, 5), 'LB': (3, 4), 'DB': (5, 5)}
ro = rd('roster26.csv'); ro = ro[ro.week == ro.week.max()]; ro['T'] = ro.team.replace(FT); where = {r.gsis_id: r['T'] for _, r in ro.iterrows() if r.status in ('ACT', 'RES', 'INA')}; BORN = {r.gsis_id: (2026 - int(str(r.birth_date)[:4])) if str(r.birth_date)[:4].isdigit() else 26 for _, r in ro.iterrows()}
posb = lambda n, p: ('TE' if p == 'WR' and key(n) in hand.TE_OLD else 'LB' if p == 'ED' and key(n) in hand.LB_OLD else p)
body9 = {}
for _, r in pl.iterrows(): body9.setdefault(key(r.display_name), (r.height, r.weight, r.rookie_season))
SZ = {'QB': (75, 1.9, 218, 11), 'RB': (71, 1.8, 215, 13), 'WR': (73, 2.3, 201, 15), 'TE': (76.5, 1.3, 252, 9), 'ED': (75.5, 1.7, 272, 24), 'LB': (74, 1.5, 238, 9), 'DB': (71.5, 1.7, 198, 11)}
NOWP = {}
two = ally[ally.y >= 2025].copy(); two['s'] = two.val * np.where(two.y == 2026, 1.12, 1)      # the better of the last two seasons, leaning on this one
two = two.sort_values('s', ascending=False).drop_duplicates(['id', 'p'])
blend = {(r.id, r.p): r for _, r in ally[ally.y == 2026].iterrows()}
two['T'] = [where.get(i) for i in two.id]; two = two[two['T'].notna()]
for (T, p), g in two.groupby(['T', 'p']):
    for _, r in g.head(rk[p][0]).iterrows():
        v = [int(x) for x in r[FK]]; o = blend.get((r.id, p))
        if o is not None and r.y == 2025: v = [round((x * 1.1 + int(o[k]) * .9) / 2) for x, k in zip(v, FK)]
        out['nfl']['now'].append([T, r['name'], p, 0, fix(r['name'], v, {**HT[p], **{k: x for k, x in hand.NFL_NOW.items()}}), (lambda q: q.st + ',' + str(int(q.g)) + ',' + str(int(q.y) % 100))(o if o is not None and o.g >= 6 else r), BORN.get(r.id, 26)])
bst = ally.sort_values('val', ascending=False).drop_duplicates(['id', 'T', 'p'])
for (T, p), g in bst.groupby(['T', 'p']):
    leg = [l for l in hand.NFL_OLD if l[0] == T and posb(l[1], l[2]) == p]; names = {key(l[1]) for l in leg}
    for l in leg:
        v = [LV[c] + (i * 7 + len(l[1])) % 5 - 2 for i, c in enumerate(l[4])]; k = key(l[1]); H, Wt = hand.NFL_BODY.get(k) or body9.get(k, (None, None))[:2]; q = SZ[p]; sz = clip9(70 + 11 * (.6 * ((H or q[0]) - q[0]) / q[1] + .6 * ((Wt or q[2]) - q[2]) / q[3]))
        v.append(sz if p in ('QB', 'RB') else LV[hand.BLOCK.get(k, 'B')] if p == 'TE' else round((v[6] + v[1] + v[5]) / 3) if p == 'WR' else round((v[2] + v[5] * 2 + v[6]) / 4) - 4 if p in ('ED', 'LB') else round((v[0] + v[1] * 2 + v[5]) / 4)); out['nfl']['all'].append([T, l[1], p, l[3], [int(x) for x in v], ''])
    g = g[~g['name'].map(key).isin(names)]
    for _, r in g.head(max(2, rk[p][1] - len(leg))).iterrows(): out['nfl']['all'].append([T, r['name'], p, int(r.y), fix(r['name'], r[FK], HT[p]), r.st])

# ---------- how good each team has been this season, and the file ----------
def nba_win():
    g = b.groupby('team_id').agg(w=('win', 'sum'), n=('g', 'sum')); return {tid[int(i)]: round(float(r.w / r.n), 3) for i, r in g.iterrows()}
def nfl_win():
    try:
        s = rd('games.csv'); s = s[(s.season.isin([2025, 2026])) & s.result.notna() & (s.game_type == 'REG')]; o = {}
        for _, r in s.iterrows():
            w = 2 if r.season == 2026 else 1
            for t, x in ((r.home_team, r.result), (r.away_team, -r.result)): k = FT.get(t, t); q = o.setdefault(k, [0, 0]); q[0] += w * (1 if x > 0 else .5 if x == 0 else 0); q[1] += w
        return {k: round(v[0] / v[1], 3) for k, v in o.items()}
    except Exception as e: print('no games.csv', e); return {}
W, FW = nba_win(), nfl_win()
teams = {'nba': [[t, TEAMN[t][0], TEAMN[t][1], W.get(t, .5), int(t not in hand.EAST)] for t in sorted(TEAMN)], 'nfl': [[t, n, c, FW.get(t, .5), int(t not in hand.AFC)] for t, n, c in hand.NFL_TEAMS]}
line = lambda r: '|'.join([r[0], r[1], r[2], str(r[3])[2:] if r[3] else '', ''.join(chr(int(v) - 40 + 48) for v in r[4]), r[5]] + ([str(r[6])] if len(r) > 6 else []))
# this season's real football schedule, week by week: away@home
sch = rd('games.csv'); sch = sch[(sch.season == 2026) & (sch.game_type == 'REG')]; fx = lambda t: FT.get(t, t); SCH = '~'.join(','.join(fx(g.away_team) + '@' + fx(g.home_team) for g in sch[sch.week == w].itertuples()) for w in range(1, 19))
# all-time lists: hand.py's for careers that are over, the box scores' totals for the rest
def rec(k, more, n=22):
    L = {key(x.rsplit(' ', 1)[0]): [x.rsplit(' ', 1)[0], float(x.rsplit(' ', 1)[1])] for x in hand.RECORDS[k].split('|') if x}
    for a, v in more:
        if key(a) not in L: L[key(a)] = [a, float(v)]
    return [[a, int(v) if v == int(v) else v] for a, v in sorted(L.values(), key=lambda x: -x[1])[:n]]
if not os.path.exists(D + 'nbacar.json'):
    t = {}
    for y in range(2002, 2028):
        g = nba_year(y).groupby('id').agg(name=('name', 'last'), pts=('pts', 'sum'), reb=('reb', 'sum'), ast=('ast', 'sum'), g=('g', 'sum'))
        for i, x in g.iterrows(): o = t.setdefault(i, [x['name'], 0, 0, 0, 0, y, y]); o[0] = x['name']; o[1] += x.pts; o[2] += x.reb; o[3] += x.ast; o[4] += x.g; o[6] = y
    json.dump(list(t.values()), open(D + 'nbacar.json', 'w'), default=float)
car = [x for x in json.load(open(D + 'nbacar.json')) if x[5] >= 2003]; RC = {'pts': rec('pts', [(x[0], x[1]) for x in car]), 'reb': rec('reb', [(x[0], x[2]) for x in car]), 'ast': rec('ast', [(x[0], x[3]) for x in car])}
F = pd.concat([rd('st%s.csv' % (y if y < 2024 else str(y)[2:]), usecols=['player_id', 'player_display_name', 'position', 'passing_yards', 'passing_tds', 'rushing_yards', 'receiving_yards', 'receiving_tds', 'def_sacks', 'def_interceptions', 'def_tackles_solo', 'def_tackle_assists', 'def_tackles_with_assist']).assign(y=y) for y in range(1999, 2027)]); F['tk'] = TKL(F); first = F.groupby('player_id').y.min(); F = F[F.player_id.map(lambda i: first[i] >= 2000)]
tot = F.groupby('player_id').agg(n=('player_display_name', 'last'), **{c: (c, 'sum') for c in ['passing_yards', 'passing_tds', 'rushing_yards', 'receiving_yards', 'receiving_tds', 'def_sacks', 'def_interceptions', 'tk']})
for k, c in (('QByds', 'passing_yards'), ('QBtd', 'passing_tds'), ('RBrush', 'rushing_yards'), ('WRyds', 'receiving_yards'), ('WRtd', 'receiving_tds'), ('EDsacks', 'def_sacks'), ('DBint', 'def_interceptions'), ('LBtkl', 'tk')): RC[k] = rec(k, [(x.n, round(getattr(x, c), 1)) for x in tot.sort_values(c, ascending=False).head(30).itertuples()])
js = '/* made by tools/party/got-next/ratings.py from open box score data: edit hand.py there, not this. team|name|position|season|ratings, each one character (value minus 40, plus 48)|stats|age */\nconst TM = ' + json.dumps(teams, separators=(',', ':'), ensure_ascii=False) + ';\nconst DIVS = ' + json.dumps(hand.DIV, separators=(',', ':')) + ';\nconst SCHED = "' + SCH + '";\nconst RECS = ' + json.dumps(RC, separators=(',', ':'), ensure_ascii=False) + ';\nconst PL = {' + ','.join(s + ':{' + ','.join(k + ':' + json.dumps('\n'.join(line(r) for r in out[s][k]), ensure_ascii=False).replace('\\n', '~') for k in ('now', 'all')) + '}' for s in ('nba', 'nfl')) + '};\n'
open(os.path.join(HERE, '..', 'got-next-data.js'), 'w', encoding='utf-8').write(js); json.dump(out, open(D + 'out.json', 'w'))
print(len(js) // 1024, 'KB', {s: {k: len(v) for k, v in out[s].items()} for s in out}, 'weeks', SCH.count('~') + 1)
