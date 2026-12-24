/* C0VE City: builds the tile grid (what you can walk on, what's a trigger) and every static model in the city */
(function (C) {
  'use strict';
  const T = THREE, G = C.G, F = C.FACE, st = C.st, sh = C.shade;
  let col = C.col;
  const W = C.W, H = C.H;

  /* a solid of revolution: prof = [[radius, y], ...] from bottom to top */
  C.Acc.prototype.lathe = function (x, y, z, prof, n, cl, st0, cols) {
    st0 = st0 || C.ST0;
    n = Math.max(8, Math.min(28, Math.round(10 + Math.max(...prof.map((p) => p[0])) * 11)));
    for (let j = 0; j < prof.length - 1; j++) {
      const [ra, ya] = prof[j], [rb, yb] = prof[j + 1], c = cols ? cols[j % cols.length] : cl, dr = rb - ra, dy = yb - ya, L = Math.hypot(dr, dy) || 1, ny = -dr / L, nr = dy / L;
      this.grid(n, 1, (i, q) => { const a = -i / n * Math.PI * 2, cc = Math.cos(a), s = Math.sin(a), r = q ? rb : ra; return [x + cc * r, y + (q ? yb : ya), z + s * r, cc * nr, ny, s * nr]; }, c, st0);
    }
  };
  /* a ring lying in the x-y plane (facing south), centre (x, y, z) */
  C.Acc.prototype.torusZ = function (x, y, z, R, r, n, m, cl, st0) {
    st0 = st0 || C.ST0;
    const P = (u, v) => { const cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v); return [[x + (R + r * cv) * cu, y + (R + r * cv) * su, z + r * sv], [cv * cu, cv * su, sv]]; };
    this.grid(n, m, (i, j) => { const [p, q] = P(i / n * Math.PI * 2, j / m * Math.PI * 2); return [p[0], p[1], p[2], q[0], q[1], q[2]]; }, cl, st0);
  };

  /* C0VE's street palette: rust, ochre, orange, olive, cream and slate. Any colour is pulled towards it */
  const raw = C.col;
  function street(hex) {
    if (typeof hex !== 'string') return raw(hex); const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, gg = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), d = mx - mn;
    let l = (mx + mn) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, hh = !d ? 40 : mx === r ? ((gg - b) / d + 6) % 6 * 60 : mx === gg ? ((b - r) / d + 2) * 60 : ((r - gg) / d + 4) * 60;
    const to = (t, k) => { let q = t - hh; if (q > 180) q -= 360; if (q < -180) q += 360; hh = (hh + q * k + 360) % 360; };
    if (hh >= 325 || hh < 18) { to(11, 0.8); s *= 0.72; l *= 0.72; } else if (hh < 46) { to(29, 0.4); s *= 0.86; l *= 0.84; } else if (hh < 72) { to(42, 0.7); s *= 0.76; l *= 0.80; }
    else if (hh < 185) { to(76, 0.72); s *= 0.52; l *= 0.68; } else if (hh < 262) { to(196, 0.4); s *= 0.34; l *= 0.66; } else { to(18, 0.72); s *= 0.42; l *= 0.68; }
    if (l > 0.72) l = 0.72 + (l - 0.72) * 0.45;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }, h1 = hh / 360, hx = (v) => ('0' + Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16)).slice(-2);
    return raw('#' + hx(f(h1 + 1 / 3)) + hx(f(h1)) + hx(f(h1 - 1 / 3)));
  }
  C.street = street; col = street;
  C.streetHex = (h) => { const c = street(h), q = new T.Color().setRGB(c[0], c[1], c[2]); return '#' + q.getHexString(); };
  const GCOL = {};
  [[G.ROAD, '#454440'], [G.WALK, '#a39d8d'], [G.GRASS, '#6a7434'], [G.SAND, '#d2b27c'], [G.COBBLE, '#857a69'], [G.PLAZA, '#a0977f'], [G.WOOD, '#94683e'], [G.BALLAST, '#6d655a'], [G.LOT, '#45433c'], [G.GRAVEL, '#a89a7c'], [G.MARBLE, '#d8cbae'], [G.BRICK, '#86583f'], [G.STONE, '#989080'], [14, '#a08256'], [15, '#5f7a4a']].forEach(([k, c]) => { GCOL[k] = raw(c); });
  C.GCOL = GCOL;

  C.buildWorld = function (scene, M, opts) {
    const R = C.rng(20261221);
    const rr = (a, b) => a + R() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1)), pick = (a) => a[Math.floor(R() * a.length)];
    const NN = W * H + 1; /* one spare tile at the end: writes to tiles that were cut land there */
    const ground = new Uint8Array(NN), solid = new Uint8Array(NN), elev = new Float32Array(NN);
    const trig = new Int16Array(NN).fill(-1), seat = new Uint8Array(NN), door = new Int32Array(NN).fill(-1), wood = new Uint8Array(NN);
    /* which numbers the code below is written in.
         REAL: real tiles. OLD: the drawn 200 x 212 map, squeezed by C.map. ROWS: real x, old z (one row rule for a whole
         street). MOVE: everything shifted by the same amount.
       Shapes are never stretched: each one moves with the tile it stands on, and is left out if that tile was cut */
    const REAL = 1, OLD = 0, ROWS = 2, MOVE = 3, O0 = C.OLD; let mode = REAL, rowX = 0, mvX = 0, mvZ = 0;
    const at = (x, z) => {
      if (mode === REAL) return [0, 0, 0]; if (mode === MOVE) return [mvX, mvZ, 0];
      const X = Math.max(0, Math.min(O0.W - 1, Math.floor(mode === ROWS ? rowX : x))), Z = Math.max(0, Math.min(O0.H - 1, Math.floor(z))), i = Z * O0.W + X;
      return [mode === ROWS ? 0 : O0.mx[i] - X, O0.mz[i] - Z, mode === ROWS ? O0.cut[i] & 2 : O0.cut[i]];
    };
    const NI = (x, z) => z * W + x, inReal = (x, z) => x >= 0 && z >= 0 && x < W && z < H;
    const I = (x, z) => { if (mode === REAL) return z * W + x; const m = at(x, z), X = x + m[0], Z = z + m[1]; return m[2] || !inReal(X, Z) ? W * H : Z * W + X; };
    const inMap = (x, z) => mode === REAL ? inReal(x, z) : x >= 0 && z >= 0 && x < O0.W && z < O0.H;
    /* run some code in real tiles */
    const real = (f) => { const m = mode; mode = REAL; try { return f(); } finally { mode = m; } };
    /* a spot in real tiles (cut ones land on the nearest tile that's left), and a span's left and right ends */
    const pt = (x, z) => { if (mode === REAL) return [x, z]; const m = at(x, z), X = Math.floor(x), Z = Math.floor(z); return [(mode === ROWS || !(m[2] & 1) ? x : X) + m[0], (m[2] & 2 ? Z : z) + m[1]]; };
    const ptEnd = (x, z) => { if (mode === REAL) return [x, z]; const m = at(x - 1e-4, z - 1e-4), X = Math.ceil(x - 1e-4) - 1, Z = Math.ceil(z - 1e-4) - 1; return [(mode === ROWS || !(m[2] & 1) ? x : X) + m[0], (m[2] & 2 ? Z : z) + m[1]]; };
    const P = (o) => { const p = pt(o.x, o.z), q = Object.assign({}, o, { x: p[0], z: p[1] }); return q; };
    /* wrap a prop: it goes where its tile went (ix, iz: which arguments are x and z) */
    const rig = (f, ix, iz) => (...a) => { if (mode === REAL) return f(...a); const m = at(a[ix], a[iz]); if (m[2]) return; a[ix] += m[0]; a[iz] += m[1]; return real(() => f(...a)); };
    /* wrap something long that runs from x0 to x1 */
    const span = (f, iz) => (...a) => { if (mode === REAL) return f(...a); const p = pt(a[0], a[iz]), q = ptEnd(a[1], a[iz]); if (q[0] - p[0] < 0.4 || at(a[0], a[iz])[2] & 2) return; a[0] = p[0]; a[1] = q[0]; a[iz] = p[1]; return real(() => f(...a)); };
    /* wrap a rectangle x0, z0, x1, z1 (whole: the last two are tiles, not edges) */
    const area = (f, whole) => (...a) => { if (mode === REAL) return f(...a); const e = whole ? 1 : 0, p = pt(a[0], a[1]), q = ptEnd(a[2] + e, a[3] + e); a[0] = p[0]; a[1] = p[1]; a[2] = q[0] - e; a[3] = q[1] - e; if (q[0] - p[0] < (whole ? 2 : 0.2) || q[1] - p[1] < (whole ? 1 : 0.2)) return whole ? { X0: p[0], X1: q[0], Z0: p[1], Z1: q[1], none: true } : undefined; return real(() => f(...a)); };
    const line = (f) => (a, b, ...o) => { if (mode === REAL) return f(a, b, ...o); const p = pt(a[0], a[2]), q = pt(b[0], b[2]); return real(() => f([p[0], a[1], p[1]], [q[0], b[1], q[1]], ...o)); };
    const triggers = [];
    const chunks = new C.Chunks(), NUL = new C.Acc();
    const A = (k, x, z) => { const m = at(x, z); if (m[2]) { NUL.count = 0; NUL.i.length = 0; return NUL; } const a = chunks.acc(k, x + m[0], z + m[1]); a.ox = m[0]; a.oz = m[1]; return a; };
    const world = { ground, solid, elev, trig, seat, door, triggers, I: NI, signs: [], spots: new Proxy({}, { set(t, k, v) { t[k] = Array.isArray(v) ? v : P(v); return true; } }), booths: [], statues: [], stations: {}, dyn: {}, lamps: [], lines: [], bulbs: [], fountains: [], flags: [], birds: [], billboards: [], vents: [] };

    const setG = (x0, z0, x1, z1, g) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (inMap(x, z)) ground[I(x, z)] = g; };
    const block = (x0, z0, x1, z1) => { for (let z = Math.floor(z0); z <= Math.floor(z1); z++) for (let x = Math.floor(x0); x <= Math.floor(x1); x++) if (inMap(x, z)) solid[I(x, z)] = 1; };
    const addTrig = (o, x0, z0, x1, z1) => { const id = triggers.length; o.id = id; o.rect = [x0, z0, x1, z1]; triggers.push(o); for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (inMap(x, z)) trig[I(x, z)] = id; return o; };
    const setDoor = (x0, z0, x1, z1, tx, tz) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (inMap(x, z)) door[I(x, z)] = I(tx, tz); };
    const distAt = (x, z) => { for (const d of C.DISTRICTS) if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) return d.id; return 'mid'; };
    world.distAt = distAt;

    const S = (x, z) => A('solid', x, z), GL = (x, z) => A('glow', x, z), PT = (x, z) => A('paint', x, z);
    const DARK = raw('#24231d'), METAL = col('#4a5060'), POLE = col('#5d6472'), WHITE = raw('#e6dcc4'), CREAM = raw('#dccfae');
    const LEAF = ['#7d8a34', '#8c9438', '#6c7c30', '#a08f34', '#5f7230'].map(raw), TRUNK = col('#7a5232'), LAMPC = raw('#ffc266');
    const S_LEAF = st(20, 1, 1, 0), S_TILE = st(21), S_WOOD = st(22), S_MET = st(23), S_SHING = st(24), S_FLAT = st(25), S_GLASSR = st(26), S_STONE = st(27), S_RIB = st(28), S_CLOTH = st(29), S_GLOSS = st(30), S_GLOW = st(31), S_HEDGE = st(32), S_TAR = st(33), S_POOL = st(36);
    const leafSt = () => st(20, 1, 1, R() * 50);

    /* how tall things stand on each tile, so the camera knows when something hides you */
    const tall = world.tall = new Float32Array(NN); const tallAt = (x0, z0, x1, z1, h) => { for (let z = Math.floor(z0); z <= z1; z++) for (let x = Math.floor(x0); x <= x1; x++) if (inMap(x, z)) tall[I(x, z)] = Math.max(tall[I(x, z)], h); };
    const LM = new C.LightMap(3); world.decals = []; world.steam = []; world.sfx = [];
    const glowAt = (x, z, hex, r, k, sx) => { const m = at(x, z); if (!m[2]) LM.add(x + m[0], z + m[1], hex, r, k, sx); };
    /* ---------------- ground plan ---------------- */
    const L = C.OLD.LAND; mode = OLD;
    setG(L.x0, L.z0, L.x1, L.z1, G.WALK);
    setG(L.x0, 10, L.x1, 15, G.SAND); setG(L.x0, 16, L.x1, 17, G.WALK); setG(L.x0, 18, L.x1, 35, G.GRASS);
    setG(16, 78, 21, 165, G.SAND); setG(22, 78, 24, 165, G.WOOD); for (let z = 78; z <= 165; z++) for (let x = 22; x <= 24; x++) wood[I(x, z)] = 1;
    mode = REAL; const isRoad = new Uint8Array(NN);
    const roadV = new Int8Array(NN).fill(-1), roadH = new Int8Array(NN).fill(-1);
    C.VROADS.forEach((r) => { for (let z = r.z0; z <= r.z1; z++) for (let o = 0; o < 6; o++) { const x = r.x + o, i = I(x, z); ground[i] = o === 0 || o === 5 ? G.WALK : G.ROAD; roadV[i] = o; if (o && o < 5) isRoad[i] = 1; } });
    C.HROADS.forEach((r) => { for (let x = r.x0; x <= r.x1; x++) for (let o = 0; o < 6; o++) { const z = r.z + o, i = I(x, z); if (roadV[i] >= 1 && roadV[i] <= 4) { roadH[i] = o; continue; } ground[i] = o === 0 || o === 5 ? (isRoad[i] ? G.ROAD : G.WALK) : G.ROAD; roadH[i] = o; if (o && o < 5) isRoad[i] = 1; } });
    mode = OLD; for (let z = 42; z <= 71; z++) for (let x = 97; x <= 189; x++) { const i = I(x, z); if (ground[i] === G.ROAD) ground[i] = G.COBBLE; } mode = REAL;
    world.isRoad = isRoad;
    const onRoad = (x, z) => inMap(x, z) && isRoad[I(x, z)];

    /* ---------------- road paint: lane lines, curbs, crosswalks, manholes ---------------- */
    const paint = (x0, z0, x1, z1, c) => PT(x0, z0).flat(x0, z0, x1, z1, 0.012, c);
    const PWHITE = raw('#b9b3a2'), PYEL = raw('#c98a2a'), CURB = raw('#8f897b'), CURBD = raw('#4e4b44');
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const i = I(x, z), ov = roadV[i], oh = roadH[i];
      if (!isRoad[i] || ground[i] === G.COBBLE) continue;
      const crossV = ov >= 1 && ov <= 4, crossH = oh >= 1 && oh <= 4;
      if (crossV && crossH) { if ((x * 7 + z * 3) % 23 === 0) PT(x, z).disc(x + 0.5, 0.013, z + 0.5, 0.3, 10, col('#4a4e5a')); continue; }
      if (crossV) {
        if (ov === 3) { paint(x - 0.1, z, x - 0.04, z + 1, PYEL); paint(x + 0.04, z, x + 0.1, z + 1, PYEL); }
        if ((ov === 2 || ov === 4) && z % 3) paint(x - 0.05, z + 0.15, x + 0.05, z + 0.85, PWHITE);
        if (ov === 1) { paint(x, z, x + 0.14, z + 1, CURB); paint(x + 0.14, z, x + 0.2, z + 1, CURBD); }
        if (ov === 4) { paint(x + 0.8, z, x + 0.86, z + 1, CURBD); paint(x + 0.86, z, x + 1, z + 1, CURB); }
        const nh = (dz) => { const j = I(x, z + dz); return inMap(x, z + dz) && roadH[j] >= 1 && roadH[j] <= 4; };
        if (nh(1) || nh(-1)) for (let s = 0; s < 3; s++) paint(x + 0.1 + s * 0.3, z + 0.12, x + 0.26 + s * 0.3, z + 0.88, PWHITE);
        else if (ov === 2 && z % 13 === 5) PT(x, z).disc(x + 0.5, 0.013, z + 0.5, 0.28, 10, col('#4a4e5a'));
      } else if (crossH) {
        if (oh === 3) { paint(x, z - 0.1, x + 1, z - 0.04, PYEL); paint(x, z + 0.04, x + 1, z + 0.1, PYEL); }
        if ((oh === 2 || oh === 4) && x % 3) paint(x + 0.15, z - 0.05, x + 0.85, z + 0.05, PWHITE);
        if (oh === 1) { paint(x, z, x + 1, z + 0.14, CURB); paint(x, z + 0.14, x + 1, z + 0.2, CURBD); }
        if (oh === 4) { paint(x, z + 0.8, x + 1, z + 0.86, CURBD); paint(x, z + 0.86, x + 1, z + 1, CURB); }
        const nv = (dx) => { const j = I(x + dx, z); return inMap(x + dx, z) && roadV[j] >= 1 && roadV[j] <= 4; };
        if (nv(1) || nv(-1)) for (let s = 0; s < 3; s++) paint(x + 0.12, z + 0.1 + s * 0.3, x + 0.88, z + 0.26 + s * 0.3, PWHITE);
        else if (oh === 2 && x % 13 === 5) PT(x, z).disc(x + 0.5, 0.013, z + 0.5, 0.28, 10, col('#4a4e5a'));
      }
    }

    /* ---------------- props ---------------- */
    function lamp(x, z, h, kind) {
      h = h || 3.2; const c = kind === 'iron' ? col('#2e3440') : col('#3c5a52');
      S(x, z).cyl(x, 0, z, 0.13, 0.25, 0.1, 8, c);
      S(x, z).cyl(x, 0.25, z, 0.06, h - 0.3, 0.05, 6, c, null, false);
      if (kind === 'double') {
        S(x, z).box(x - 0.55, h - 0.34, z - 0.04, x + 0.55, h - 0.26, z + 0.04, c, null, F.ALL);
        for (const dx of [-0.5, 0.5]) { GL(x, z).ball(x + dx, h - 0.5, z, 0.16, LAMPC, null, 1.1, 8, 5); S(x, z).cyl(x + dx, h - 0.36, z, 0.17, h - 0.26, 0.05, 8, c); }
        world.lamps.push(x, z); glowAt(x, z + 0.3, '#ffb26a', 4.8, 0.8);
        return;
      }
      S(x, z).cyl(x, h - 0.32, z, 0.08, h - 0.22, 0.12, 8, c);
      GL(x, z).ball(x, h, z, 0.2, LAMPC, null, 1.15, 8, 6);
      S(x, z).cyl(x, h + 0.16, z, 0.22, h + 0.3, 0.02, 8, c);
      world.lamps.push(x, z); glowAt(x, z + 0.3, '#ffb26a', 4.6, 0.72);
    }
    let tree = function (x, z, s, kind) {
      s = (s || 1) * (kind === 'palm' ? 1.12 : 1.28);
      if (kind === 'palm') {
        let px = x, pz = z, py = 0; const h = 4.4 * s, lean = rr(-0.5, 0.5), segs = 6;
        for (let k = 0; k < segs; k++) { const nx = x + lean * Math.pow((k + 1) / segs, 2), ny = (k + 1) / segs * h; S(x, z).cyl(px, py, pz, 0.15 * s - k * 0.008, ny, 0.14 * s - k * 0.008, 6, k % 2 ? col('#a07a4e') : col('#8e6a42')); px = nx; py = ny; }
        const fr = ['#6c7c30', '#7d8a34', '#59692c', '#8c8a3a'].map(raw);
        for (let k = 0; k < 13; k++) {
          const a = k * 2.39996, up2 = 0.75 - (k / 13) * 0.95, Lf = (1.75 + (k % 3) * 0.12) * s, dx = Math.cos(a), dz = Math.sin(a), c = fr[k % 4], N0 = 6, Q = (t) => { const r = Lf * t * (1 - 0.18 * t), y = py + (up2 * t * 1.15 - 1.25 * t * t) * s; return [px + dx * r, y, pz + dz * r]; }, wd = (t) => 0.20 * s * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9)) + 0.015;
          for (let q = 0; q < N0; q++) { const t0 = q / N0, t1 = (q + 1) / N0, A0 = Q(t0), B0 = Q(t1), w0 = wd(t0), w1 = wd(t1); for (const e of [-1, 1]) { const a1 = [A0[0] - dz * w0 * e, A0[1] - w0 * 0.55, A0[2] + dx * w0 * e], b1 = [B0[0] - dz * w1 * e, B0[1] - w1 * 0.55, B0[2] + dx * w1 * e], cc = e > 0 ? c : sh(c, 0.82); if (e > 0) { S(x, z).quad(A0, a1, b1, B0, null, cc, S_CLOTH); S(x, z).quad(B0, b1, a1, A0, null, sh(cc, 0.6), S_CLOTH); } else { S(x, z).quad(A0, B0, b1, a1, null, cc, S_CLOTH); S(x, z).quad(a1, b1, B0, A0, null, sh(cc, 0.6), S_CLOTH); } } }
        }
        for (let k = 0; k < 4; k++) S(x, z).ball(px + Math.cos(k * 1.7) * 0.14, py - 0.13, pz + Math.sin(k * 1.7) * 0.14, 0.095 * s, raw('#6a4a26'), S_WOOD, 1, 6, 4);
        return;
      }
      if (kind === 'pine') {
        S(x, z).cyl(x, 0, z, 0.12 * s, 0.7 * s, 0.1 * s, 6, TRUNK);
        const c = col(pick(['#2f7a44', '#357f48', '#2a6e40']));
        for (let k = 0; k < 3; k++) S(x, z).cyl(x, (0.5 + k * 0.75) * s, z, (1.0 - k * 0.25) * s, (1.7 + k * 0.75) * s, 0.02, 9, sh(c, 1 + k * 0.06), S_LEAF, false);
        return;
      }
      const tall = kind === 'elm' ? 1.5 : 1;
      { const top = 1.35 * s * tall, bn = [rr(-0.05, 0.05), top * 0.55, rr(-0.05, 0.05)], bark = raw('#5a4330'); S(x, z).limb([x, 0, z], [x + bn[0], bn[1], z + bn[2]], 0.15 * s, 0.115 * s, bark, S_WOOD); for (let k = 0; k < 4; k++) { const a = k * 1.7 + R(), q = 0.42 * s; S(x, z).limb([x + bn[0], bn[1], z + bn[2]], [x + Math.cos(a) * q, top + rr(0, 0.35) * s, z + Math.sin(a) * q], 0.085 * s, 0.04 * s, bark, S_WOOD); } }
      let c = pick(LEAF);
      if (kind === 'cherry') c = raw(pick(['#c9803a', '#b8632e', '#d29a48']));
      if (kind === 'gold') c = raw(pick(['#c98a2a', '#b8702a']));
      S(x, z).blob(x, (1.95 + (tall - 1) * 1.7) * s, z, 1.06 * s * (kind === 'elm' ? 1.35 : 1), c, leafSt(), Math.floor(R() * 999));
    }
    const tree0 = tree; tree = function (x, z, s, kind) { tree0(x, z, s, kind); const r = 0.9 * (s || 1); if (kind !== 'palm') tallAt(x - r, z - r, x + r, z + r, (kind === 'elm' ? 5.6 : 3.7) * (s || 1)); };
    function bush(x, z, s, c) { S(x, z).blob(x, 0.32 * (s || 1), z, 0.42 * (s || 1), c || pick(LEAF), leafSt(), Math.floor(R() * 999)); }
    function flowers(x0, z0, x1, z1) {
      PT(x0, z0).flat(x0, z0, x1, z1, 0.014, col('#6b4a30'));
      const FC = ['#ff6f91', '#ffd23f', '#ffffff', '#b07cff', '#ff8c42'].map(col);
      for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.34) for (let z = z0 + 0.2; z < z1 - 0.1; z += 0.34) {
        S(x, z).ball(x + rr(-0.06, 0.06), 0.16, z + rr(-0.06, 0.06), 0.11, LEAF[1], null, 0.8, 6, 4);
        S(x, z).ball(x + rr(-0.06, 0.06), 0.27, z + rr(-0.06, 0.06), 0.075, pick(FC), null, 1, 5, 3);
      }
    }
    function bench(x, z) {
      const c = col('#b87a46'), iron = col('#3a3f4a');
      for (let k = 0; k < 3; k++) S(x, z).box(x + 0.1, 0.31, z + 0.3 + k * 0.15, x + 0.9, 0.36, z + 0.42 + k * 0.15, c, S_WOOD, F.SEEN | F.B);
      for (let k = 0; k < 2; k++) S(x, z).box(x + 0.1, 0.42 + k * 0.14, z + 0.2, x + 0.9, 0.53 + k * 0.14, z + 0.26, c, S_WOOD, F.SEEN | F.N);
      for (const lx of [0.14, 0.8]) { S(x, z).box(x + lx, 0, z + 0.25, x + lx + 0.07, 0.32, z + 0.7, iron, null, F.ALL); S(x, z).box(x + lx, 0.32, z + 0.18, x + lx + 0.07, 0.7, z + 0.26, iron, null, F.ALL); }
      seat[I(Math.floor(x), Math.floor(z))] = 1;
    }
    function planter(x, z, w, d, kind) {
      const cx = x + w / 2, cz = z + d / 2, r = Math.min(w, d) / 2 - 0.05;
      S(cx, cz).lathe(cx, 0, cz, [[r, 0], [r * 1.02, 0.42], [r * 0.95, 0.5]], 14, col('#c9b8a0'), S_STONE);
      S(cx, cz).disc(cx, 0.46, cz, r * 0.92, 14, col('#5a3e2a'));
      block(x, z, x + w - 1, z + d - 1);
      if (kind === 'flowers') { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; S(cx, cz).ball(cx + Math.cos(a) * r * 0.55, 0.6, cz + Math.sin(a) * r * 0.55, 0.16, LEAF[k % 5], null, 0.8, 6, 4); S(cx, cz).ball(cx + Math.cos(a) * r * 0.55, 0.74, cz + Math.sin(a) * r * 0.55, 0.09, col(['#ff6f91', '#ffd23f', '#ffffff', '#b07cff'][k % 4]), null, 1, 5, 3); } }
      else if (kind === 'bush') bush(cx, cz, r * 1.6);
      else tree(cx, cz, 0.85 * Math.min(1.2, r + 0.4), kind);
    }
    function hedge(x0, z0, x1, z1, h) { S(x0, z0).bevel(x0, 0, z0, x1, h || 0.75, z1, 0.14, col('#3f8f3c'), S_HEDGE, null, null, F.SEEN | F.N); }
    function umbrella(x, z, c1, c2, h) {
      h = h || 2.1; S(x, z).cyl(x, 0, z, 0.045, h, 0.045, 5, WHITE);
      const n = 10, a1 = col(c1), a2 = col(c2 || '#ffffff');
      for (let k = 0; k < n; k++) { const t0 = k / n * Math.PI * 2, t1 = (k + 1) / n * Math.PI * 2, r = 1.05;
        S(x, z).tri([x, h + 0.42, z], [x + Math.cos(t1) * r, h - 0.05, z + Math.sin(t1) * r], [x + Math.cos(t0) * r, h - 0.05, z + Math.sin(t0) * r], null, k % 2 ? a1 : a2, S_CLOTH); }
      S(x, z).ball(x, h + 0.45, z, 0.06, WHITE, null, 1, 5, 3);
    }
    function crate(x, z, h) { const c = col(pick(['#c08a54', '#b07a46', '#a86e3e'])); h = h || 0.8; S(x, z).box(x + 0.1, 0, z + 0.1, x + 0.9, h, z + 0.9, c, S_WOOD, F.SEEN | F.N, sh(c, 1.08), S_WOOD); }
    function barrel(x, z, c) { c = col(c || pick(['#3a6ea8', '#b8443a', '#6a8a3a', '#8a6a4a'])); S(x, z).lathe(x, 0, z, [[0.24, 0], [0.29, 0.18], [0.3, 0.3], [0.29, 0.42], [0.24, 0.6]], 10, c, null, [c, sh(c, 0.7), c, sh(c, 0.7)]); S(x, z).disc(x, 0.6, z, 0.24, 10, sh(c, 1.1)); }
    function bollard(x, z) { S(x, z).cyl(x, 0, z, 0.1, 0.5, 0.1, 8, col('#3a3f4a')); S(x, z).dome(x, 0.5, z, 0.1, col('#3a3f4a')); }
    function hydrant(x, z) { const c = col('#d63c3c'); S(x, z).lathe(x, 0, z, [[0.16, 0], [0.16, 0.08], [0.12, 0.1], [0.12, 0.45], [0.15, 0.5], [0.1, 0.62], [0.02, 0.66]], 10, c); S(x, z).ball(x + 0.14, 0.32, z, 0.06, c, null, 1, 6, 4); S(x, z).ball(x - 0.14, 0.32, z, 0.06, c, null, 1, 6, 4); }
    function trash(x, z) { const c = col('#3d6b52'); S(x, z).lathe(x, 0, z, [[0.24, 0], [0.27, 0.7], [0.29, 0.74]], 10, c, S_RIB); S(x, z).dome(x, 0.74, z, 0.29, sh(c, 1.1), null, 0.4); }
    function vending(x, z, c) {
      c = col(c || pick(['#e84a5f', '#3a8ee6', '#f2f2f2', '#ffb020']));
      S(x, z).bevel(x + 0.1, 0, z + 0.3, x + 0.9, 1.3, z + 0.85, 0.06, c, null, sh(c, 1.1));
      GL(x, z).box(x + 0.18, 0.52, z + 0.86, x + 0.82, 1.18, z + 0.87, raw('#cfe9ff'), null, F.S);
      for (let k = 0; k < 4; k++) GL(x, z).box(x + 0.22 + k * 0.15, 0.8, z + 0.875, x + 0.3 + k * 0.15, 0.98, z + 0.88, raw(['#ff5a5a', '#5aff9a', '#ffd25a', '#5ab4ff'][k]), null, F.S);
      S(x, z).box(x + 0.25, 0.25, z + 0.86, x + 0.75, 0.45, z + 0.88, DARK, null, F.S);
      block(x, z, x, z);
    }
    function mailbox(x, z) { const c = col('#3a6ad0'); S(x, z).box(x - 0.04, 0, z - 0.04, x + 0.04, 0.5, z + 0.04, DARK, null, F.ALL); S(x, z).bevel(x - 0.2, 0.5, z - 0.16, x + 0.2, 1.0, z + 0.16, 0.08, c, null, sh(c, 1.1)); }
    function bikes(x, z, n) { for (let k = 0; k < n; k++) { const bx = x + k * 0.35, c = col(pick(['#e84a5f', '#3a8ee6', '#ffb020', '#2fae74'])); S(bx, z).torusZ(bx, 0.22, z + 0.2, 0.18, 0.03, 10, 4, DARK); S(bx, z).torusZ(bx, 0.22, z + 0.75, 0.18, 0.03, 10, 4, DARK); S(bx, z).box(bx - 0.02, 0.22, z + 0.2, bx + 0.02, 0.5, z + 0.75, c, null, F.ALL); } }
    /* utility poles and the wires between them */
    function pole(x, z, h) { h = h || 5.2; S(x, z).cyl(x, 0, z, 0.1, h, 0.08, 6, col('#8a7058')); S(x, z).box(x - 0.55, h - 0.5, z - 0.05, x + 0.55, h - 0.38, z + 0.05, col('#6a5846'), null, F.ALL); for (const dx of [-0.45, 0.45]) S(x, z).cyl(x + dx, h - 0.38, z, 0.04, h - 0.25, 0.04, 5, WHITE); S(x, z).cyl(x + 0.12, h - 1.3, z + 0.1, 0.16, h - 0.75, 0.16, 8, col('#7a8088')); block(x, z, x, z); return [x, h - 0.28, z]; }
    function wire(a, b, sag, bulbs) {
      const n = 10; let prev = a;
      for (let k = 1; k <= n; k++) { const t = k / n, small = Array.isArray(bulbs), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t]; world.lines.push(prev[0], prev[1], prev[2], p[0], p[1], p[2]); prev = p;
        if (bulbs && k < n && (!small || k % 2 === 0)) world.bulbs.push(p[0], p[1] - 0.12, p[2], bulbs === true ? k % 4 : bulbs[(k >> 1) % bulbs.length]); }
    }
    function trafficLight(x, z, dir) {
      const c = col('#3a3f4a'), h = 3.6, ax = dir === 'e' ? 1.6 : -1.6;
      S(x, z).cyl(x, 0, z, 0.08, h, 0.07, 6, c);
      S(x, z).box(Math.min(x, x + ax), h - 0.12, z - 0.04, Math.max(x, x + ax), h, z + 0.04, c, null, F.ALL);
      const bx = x + ax * 0.85;
      S(x, z).bevel(bx - 0.14, h - 0.85, z - 0.12, bx + 0.14, h - 0.05, z + 0.12, 0.05, col('#f2c33a'));
      [['#ff4a3a', 0.65], ['#ffcc3a', 0.42], ['#5aff7a', 0.19]].forEach(([cc, y]) => GL(x, z).ball(bx, h - 0.85 + y, z + 0.12, 0.07, raw(cc), null, 1, 6, 4));
      block(x, z, x, z);
    }
    function ac(x, y, z) { const c = col('#d8dcdf'); S(x, z).bevel(x, y, z, x + 0.9, y + 0.55, z + 0.7, 0.06, c, null, sh(c, 1.04)); S(x, z).disc(x + 0.45, y + 0.56, z + 0.35, 0.24, 10, col('#8a9098')); S(x, z).box(x + 0.42, y + 0.565, z + 0.12, x + 0.48, y + 0.58, z + 0.58, col('#5a6068'), null, F.TOP); }
    function tank(x, y, z, r) {
      r = r || 0.85; for (const [lx, lz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) S(x, z).box(x + lx * r - 0.05, y, z + lz * r - 0.05, x + lx * r + 0.05, y + 1.2, z + lz * r + 0.05, DARK, null, F.ALL);
      S(x, z).cyl(x, y + 1.2, z, r, y + 2.6, r, 12, col('#a8784a'), S_WOOD); S(x, z).cyl(x, y + 2.6, z, r + 0.08, y + 3.3, 0.06, 12, col('#6a5242'), S_SHING);
      S(x, z).cyl(x, y + 1.6, z, r + 0.02, y + 1.68, r + 0.02, 12, DARK, null, false); S(x, z).cyl(x, y + 2.2, z, r + 0.02, y + 2.28, r + 0.02, 12, DARK, null, false);
    }
    function vines(x0, x1, z, y) { for (let x = x0 + rr(0.2, 1); x < x1 - 0.3; x += rr(1.2, 3.2)) { const n = ri(1, 3); for (let k = 0; k < n; k++) S(x, z).ball(x + rr(-0.2, 0.2), y - k * 0.32 - rr(0, 0.2), z + 0.08, rr(0.16, 0.26), pick(LEAF), leafSt(), 1, 6, 4); } }
    function awning(x0, x1, z, y, c1, c2, depth) {
      depth = depth || 0.9; const a = col(c1), b = col(c2 || '#ffffff'), n = Math.max(2, Math.round((x1 - x0) / 0.45));
      for (let k = 0; k < n; k++) { const xa = x0 + (x1 - x0) * k / n, xb = x0 + (x1 - x0) * (k + 1) / n, c = k % 2 ? a : b;
        S(xa, z).quad([xa, y - 0.5, z + depth], [xb, y - 0.5, z + depth], [xb, y, z + 0.02], [xa, y, z + 0.02], null, c, S_CLOTH);
        S(xa, z).quad([xa, y - 0.78, z + depth], [xb, y - 0.78, z + depth], [xb, y - 0.5, z + depth], [xa, y - 0.5, z + depth], [0, 0, 1], c, S_CLOTH);
        S(xa, z).ball((xa + xb) / 2, y - 0.8, z + depth, (xb - xa) / 2, c, null, 0.5, 6, 3, 0.5, 1);
      }
    }
    function fireEscape(x0, x1, z, h) {
      const c = col('#2e3038'); for (let y = 2.6; y < h - 0.8; y += 1.6) { S(x0, z).box(x0, y, z, x1, y + 0.08, z + 0.7, c, null, F.SEEN | F.B); for (let x = x0; x <= x1; x += 0.25) S(x, z).box(x, y + 0.08, z + 0.66, x + 0.04, y + 0.6, z + 0.7, c, null, F.S | F.TOP); S(x0, z).box(x0, y + 0.56, z + 0.66, x1, y + 0.62, z + 0.7, c, null, F.SEEN); S(x0, z).quad([x0 + 0.2, y + 0.08, z + 0.5], [x0 + 0.7, y + 0.08, z + 0.5], [x0 + 1.4, y + 1.6, z + 0.5], [x0 + 0.9, y + 1.6, z + 0.5], [0, 0, 1], c); }
    }
    function sculpture(kind, x, y, z, s) {
      s = s || 1;
      const G2 = (c) => col(c);
      if (kind === 'cube') { const c = G2('#e2832f'); S(x, z).bevel(x - 1.1 * s, y, z - 1.1 * s, x + 1.1 * s, y + 2.2 * s, z + 1.1 * s, 0.3 * s, c, S_GLOSS, sh(c, 1.12), S_GLOSS, F.SEEN | F.N);
        for (const dx of [-0.45, 0.45]) { S(x, z).box(x + dx * s - 0.14 * s, y + 1.2 * s, z + 1.1 * s, x + dx * s + 0.14 * s, y + 1.6 * s, z + 1.12 * s, DARK, null, F.S); }
        S(x, z).box(x - 0.4 * s, y + 0.6 * s, z + 1.1 * s, x + 0.4 * s, y + 0.75 * s, z + 1.12 * s, DARK, null, F.S); }
      else if (kind === 'paint') { const c = G2('#d8dde3'); S(x, z).lathe(x, y, z, [[1.0 * s, 0], [1.1 * s, 1.8 * s], [1.15 * s, 1.85 * s]], 16, c, S_MET);
        S(x, z).disc(x, y + 1.82 * s, z, 1.08 * s, 16, G2('#3d8ef0'));
        for (let k = 0; k < 5; k++) { const a = 0.3 + k * 0.5; S(x, z).cyl(x + Math.cos(a) * 1.08 * s, y + 0.6 * s + k * 0.12, z + Math.sin(a) * 1.08 * s, 0.12 * s, y + 1.85 * s, 0.14 * s, 6, G2('#3d8ef0')); S(x, z).ball(x + Math.cos(a) * 1.08 * s, y + 0.6 * s + k * 0.12, z + Math.sin(a) * 1.08 * s, 0.13 * s, G2('#3d8ef0'), S_GLOSS, 1, 6, 4); }
        S(x, z).torusZ(x, y + 2.3 * s, z, 0.9 * s, 0.05 * s, 14, 4, METAL); }
      else if (kind === 'ring') { S(x, z).torusZ(x, y + 1.5 * s, z, 1.2 * s, 0.2 * s, 32, 10, raw('#ff4a9a'), S_GLOW); S(x, z).torusZ(x, y + 1.5 * s, z, 0.7 * s, 0.09 * s, 28, 8, raw('#ff9a3a'), S_GLOW); glowAt(x, z + 1.5, '#ff4a9a', 5, 0.5); GL(x, z).ball(x, y + 1.5 * s, z, 0.25 * s, G2('#ffd2f0')); S(x, z).box(x - 0.1, y, z - 0.1, x + 0.1, y + 0.3 * s, z + 0.1, METAL, null, F.ALL); }
      else if (kind === 'crown') { const c = G2('#f2c33a'); S(x, z).cyl(x, y, z, 1.0 * s, y + 0.8 * s, 1.1 * s, 16, c, S_GLOSS, false); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; S(x, z).cyl(x + Math.cos(a) * 1.05 * s, y + 0.8 * s, z + Math.sin(a) * 1.05 * s, 0.25 * s, y + 1.4 * s, 0.02, 6, c, S_GLOSS); S(x, z).ball(x + Math.cos(a) * 1.05 * s, y + 1.45 * s, z + Math.sin(a) * 1.05 * s, 0.13 * s, G2(['#e84a5f', '#3d8ef0', '#2fae74'][k % 3]), S_GLOSS, 1, 6, 4); } S(x, z).disc(x, y + 0.5 * s, z, 1.0 * s, 16, sh(c, 0.7)); }
      else if (kind === 'star') { const c = G2('#3fc4b8'); for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + k / 5 * Math.PI * 2, a2 = a + Math.PI / 5; S(x, z).tri([x, y + 1.4 * s, z + 0.25], [x + Math.cos(a) * 1.3 * s, y + 1.4 * s + Math.sin(a) * 1.3 * s, z], [x + Math.cos(a2) * 0.55 * s, y + 1.4 * s + Math.sin(a2) * 0.55 * s, z], null, c, S_GLOSS); S(x, z).tri([x, y + 1.4 * s, z + 0.25], [x + Math.cos(a - Math.PI / 5) * 0.55 * s, y + 1.4 * s + Math.sin(a - Math.PI / 5) * 0.55 * s, z], [x + Math.cos(a) * 1.3 * s, y + 1.4 * s + Math.sin(a) * 1.3 * s, z], null, sh(c, 0.85), S_GLOSS); } S(x, z).box(x - 0.08, y, z - 0.08, x + 0.08, y + 0.3 * s, z + 0.08, METAL, null, F.ALL); }
      else if (kind === 'hammer') { S(x, z).box(x - 0.15 * s, y, z - 0.15 * s, x + 0.15 * s, y + 2.4 * s, z + 0.15 * s, G2('#c08a54'), S_WOOD, F.SEEN | F.N); S(x, z).bevel(x - 1.0 * s, y + 2.2 * s, z - 0.35 * s, x + 0.9 * s, y + 2.9 * s, z + 0.35 * s, 0.12 * s, G2('#8a96a6'), S_GLOSS); }
      else if (kind === 'flower') { const c = G2('#ffcf3a'); S(x, z).cyl(x, y, z, 0.1 * s, y + 1.6 * s, 0.1 * s, 6, G2('#3f8f3c')); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; S(x, z).ball(x + Math.cos(a) * 0.8 * s, y + 2.2 * s + Math.sin(a) * 0.8 * s, z, 0.42 * s, c, null, 0.6, 8, 5); } S(x, z).ball(x, y + 2.2 * s, z + 0.15, 0.55 * s, G2('#7a4a24'), null, 0.7, 10, 6); S(x, z).ball(x - 0.5 * s, y + 1.0 * s, z, 0.35 * s, LEAF[0], null, 0.5, 8, 4); }
      else if (kind === 'cat') { const c = G2('#f0a24a'), w2 = G2('#fff4e2'); S(x, z).ball(x, y + 1.2 * s, z, 1.2 * s, c, S_GLOSS, 0.9, 14, 9); S(x, z).ball(x, y + 0.95 * s, z + 0.85 * s, 0.6 * s, w2, null, 0.7, 10, 6);
        for (const dx of [-0.75, 0.75]) { S(x, z).cyl(x + dx * s, y + 1.9 * s, z, 0.42 * s, y + 2.8 * s, 0.02, 4, c); S(x, z).ball(x + dx * 0.55 * s, y + 1.45 * s, z + 1.0 * s, 0.17 * s, DARK, null, 1.3, 6, 4); }
        S(x, z).ball(x, y + 1.12 * s, z + 1.3 * s, 0.1 * s, G2('#e86a8a'), null, 0.8, 6, 4);
        for (const k of [-1, 1]) for (const dy of [0, 0.12]) world.lines.push(x + k * 0.35 * s, y + 1.0 * s + dy, z + 1.3 * s, x + k * 1.2 * s, y + 1.05 * s + dy * 2, z + 1.2 * s); }
      else if (kind === 'puffer') { const c = G2('#ffd23f'); S(x, z).ball(x, y + 1.3 * s, z, 1.25 * s, c, S_GLOSS, 0.92, 14, 9);
        for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, b = (k % 2 ? 0.6 : 1.2); const nx = Math.cos(a) * Math.sin(b), ny = Math.cos(b), nz = Math.sin(a) * Math.sin(b); S(x, z).cyl(x + nx * 1.15 * s, y + 1.3 * s + ny * 1.15 * s, z + nz * 1.15 * s, 0.09 * s, y + 1.3 * s + ny * 1.5 * s, 0.01, 4, G2('#e0a020')); }
        for (const dx of [-0.42, 0.42]) { S(x, z).ball(x + dx * s, y + 1.55 * s, z + 1.0 * s, 0.24 * s, WHITE, null, 1, 8, 5); S(x, z).ball(x + dx * s, y + 1.55 * s, z + 1.2 * s, 0.11 * s, DARK, null, 1, 6, 4); }
        S(x, z).torusZ(x, y + 1.0 * s, z + 1.18 * s, 0.16 * s, 0.06 * s, 10, 4, G2('#e86a4a')); S(x, z).ball(x + 1.3 * s, y + 1.3 * s, z, 0.4 * s, G2('#ffb020'), null, 0.4, 8, 5); }
      else if (kind === 'dumpling') { const c = G2('#f6eedc'); S(x, z).ball(x, y + 0.2 * s, z, 1.3 * s, c, S_GLOSS, 0.62, 16, 8, 0, 0.55); for (let k = 0; k < 7; k++) S(x, z).ball(x - 0.75 * s + k * 0.25 * s, y + 0.95 * s, z + 0.05, 0.2 * s, sh(c, 0.97), S_GLOSS, 1.4, 6, 4); S(x, z).ball(x - 0.5 * s, y + 0.55 * s, z + 1.05 * s, 0.1 * s, DARK, null, 1, 6, 4); S(x, z).ball(x + 0.5 * s, y + 0.55 * s, z + 1.05 * s, 0.1 * s, DARK, null, 1, 6, 4); S(x, z).ball(x, y + 0.35 * s, z + 1.15 * s, 0.08 * s, G2('#e86a8a'), null, 1, 6, 4); }
      else if (kind === 'cone') { S(x, z).cyl(x, y, z, 0.05, y + 2.2 * s, 0.75 * s, 12, G2('#d49a52'), S_TILE, false); S(x, z).ball(x, y + 2.5 * s, z, 0.85 * s, G2('#ff9ec4'), S_GLOSS, 0.9, 12, 8); S(x, z).ball(x + 0.1, y + 3.3 * s, z, 0.62 * s, G2('#fff1c8'), S_GLOSS, 0.9, 10, 7); S(x, z).ball(x, y + 3.95 * s, z + 0.2, 0.2 * s, G2('#e8344a'), S_GLOSS, 1, 6, 4); }
      else if (kind === 'beachball') { const pr = []; for (let k = 0; k <= 8; k++) { const a = Math.PI - k / 8 * Math.PI; pr.push([Math.sin(a) * 1.0 * s, (1 + Math.cos(a)) * s]); } S(x, z).lathe(x, y, z, pr, 12, null, S_GLOSS, [WHITE, G2('#e84a5f'), WHITE, G2('#3d8ef0'), WHITE, G2('#ffd23f'), WHITE, G2('#2fae74')]); }
      else if (kind === 'trophy') { const c = G2('#f2c33a'); S(x, z).lathe(x, y, z, [[0.9 * s, 0], [0.9 * s, 0.4 * s], [0.4 * s, 0.5 * s], [0.18 * s, 0.9 * s], [0.25 * s, 1.3 * s], [0.9 * s, 1.6 * s], [1.15 * s, 2.6 * s], [1.05 * s, 2.7 * s], [0.6 * s, 2.0 * s]], 16, c, S_GLOSS); for (const dx of [-1, 1]) S(x, z).torusZ(x + dx * 1.2 * s, y + 2.1 * s, z, 0.35 * s, 0.09 * s, 10, 4, c); }
      else if (kind === 'sub') { const c = G2('#ffcf3a'); S(x, z).ball(x, y + 0.9 * s, z, 0.9 * s, c, S_GLOSS, 0.85, 12, 8); S(x, z).cyl(x - 0.9 * s, y + 0.9 * s, z, 0.5 * s, y + 0.9 * s, 0.5 * s, 10, c); S(x, z).box(x - 2.2 * s, y + 0.5 * s, z - 0.6 * s, x - 0.6 * s, y + 1.3 * s, z + 0.6 * s, c, S_GLOSS, F.SEEN | F.N);
        S(x, z).bevel(x - 1.6 * s, y + 1.3 * s, z - 0.3 * s, x - 0.9 * s, y + 2.0 * s, z + 0.3 * s, 0.1 * s, sh(c, 0.92), S_GLOSS); for (let k = 0; k < 3; k++) { S(x, z).torusZ(x - 1.9 * s + k * 0.55 * s, y + 0.9 * s, z + 0.6 * s, 0.17 * s, 0.05 * s, 10, 4, METAL); GL(x, z).box(x - 2.0 * s + k * 0.55 * s, y + 0.8 * s, z + 0.61 * s, x - 1.8 * s + k * 0.55 * s, y + 1.0 * s, z + 0.62 * s, raw('#9fe3ff'), null, F.S); }
        S(x, z).cyl(x - 2.3 * s, y + 0.9 * s, z, 0.1, y + 0.9 * s, 0.1, 6, DARK); for (const a of [0, 2.1, 4.2]) S(x, z).box(x - 2.45 * s, y + 0.9 * s + Math.cos(a) * 0.1, z - 0.05, x - 2.35 * s, y + 0.9 * s + Math.cos(a) * 0.5 * s, z + 0.05, METAL, null, F.ALL); }
      else if (kind === 'globe') { S(x, z).cyl(x, y, z, 0.6 * s, y + 0.4 * s, 0.25 * s, 12, METAL); S(x, z).ball(x, y + 1.7 * s, z, 1.2 * s, G2('#3d8ef0'), S_GLOSS, 1, 14, 9); for (let k = 0; k < 4; k++) S(x, z).ball(x + Math.cos(k * 1.7) * 0.7 * s, y + 1.9 * s + Math.sin(k * 2.3) * 0.5 * s, z + 0.6 * s, 0.38 * s, G2('#4caa42'), null, 0.5, 8, 4); S(x, z).torusZ(x, y + 1.7 * s, z, 1.45 * s, 0.06 * s, 24, 4, G2('#f2c33a')); }
    }
    function cafe(x, z, c) {
      S(x, z).cyl(x + 0.5, 0, z + 0.5, 0.05, 0.47, 0.05, 6, WHITE); S(x, z).cyl(x + 0.5, 0.47, z + 0.5, 0.33, 0.52, 0.33, 12, WHITE);
      for (const [dx, dz] of [[-0.42, 0.1], [0.42, 0.1]]) { S(x, z).cyl(x + 0.5 + dx, 0, z + 0.5 + dz, 0.04, 0.26, 0.04, 5, METAL); S(x, z).cyl(x + 0.5 + dx, 0.26, z + 0.5 + dz, 0.17, 0.32, 0.17, 9, col(c)); }
      S(x, z).ball(x + 0.44, 0.57, z + 0.55, 0.05, col('#e8734a'), null, 1.1, 6, 4); umbrellaAt(x + 0.5, 0.42, z + 0.42, 0.85, c); block(x, z, x, z); tallAt(x, z, x, z, 1.7);
    }
    function pot(x, z, fl) { S(x, z).lathe(x, 0, z, [[0.17, 0], [0.25, 0.32], [0.27, 0.36]], 9, col('#c8694a')); S(x, z).blob(x, 0.52, z, 0.26, pick(LEAF), leafSt(), Math.floor(R() * 99)); if (fl) for (let k = 0; k < 4; k++) S(x, z).ball(x + Math.cos(k * 1.6) * 0.16, 0.7, z + Math.sin(k * 1.6) * 0.14, 0.07, col(fl), null, 1, 5, 3); }
    function busStop(x, z) {
      const c = col('#3f5a8a'); for (const dx of [0.05, 2.85]) S(x, z).box(x + dx, 0, z + 0.1, x + dx + 0.1, 2.0, z + 0.2, c, null, F.ALL);
      S(x, z).box(x + 0.15, 0.35, z + 0.12, x + 2.85, 1.75, z + 0.16, col('#bfe4f2'), S_GLASSR, F.S | F.N); S(x, z).vaultX(x - 0.1, x + 3.1, 1.95, z - 0.25, z + 1.05, 6, col('#ff8a3d'), S_RIB, col('#ff8a3d'));
      S(x, z).box(x + 0.4, 0.38, z + 0.3, x + 2.0, 0.46, z + 0.62, col('#c89058'), S_WOOD); GL(x, z).box(x + 2.2, 0.5, z + 0.18, x + 2.75, 1.55, z + 0.2, raw('#ffe08a'), null, F.S); block(x, z, x + 2, z);
    }
    function aboard(x, z, c) { S(x, z).quad([x - 0.26, 0, z + 0.2], [x + 0.26, 0, z + 0.2], [x + 0.26, 0.72, z], [x - 0.26, 0.72, z], null, col(c)); S(x, z).quad([x - 0.19, 0.12, z + 0.175], [x + 0.19, 0.12, z + 0.175], [x + 0.19, 0.6, z + 0.045], [x - 0.19, 0.6, z + 0.045], null, col('#2c3a34')); for (let k = 0; k < 3; k++) S(x, z).box(x - 0.13, 0.22 + k * 0.12, z + 0.16 - k * 0.03, x + 0.13 - k * 0.05, 0.26 + k * 0.12, z + 0.17 - k * 0.03, WHITE, null, F.S); }
    /* little flags on a string */
    function bunting(a, b, sag) { const n = Math.max(4, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.6)), FC = ['#e2832f', '#efe3c8', '#6e7340', '#2a2822', '#c9682a', '#d9cba8']; wire(a, b, sag); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, z = a[2] + (b[2] - a[2]) * t; S(x, z).tri([x - 0.2, y, z], [x, y - 0.5, z + 0.05], [x + 0.2, y, z], [0, 0.3, 0.95], col(FC[k % 6]), S_CLOTH); } }
    function tape(a, b, sag, olive) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(6, Math.round(len / 0.16)), A1 = raw(olive ? '#6e7340' : '#e2832f'), B1 = raw(olive ? '#e8dfc6' : '#17150f'), P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t], hh = 0.13;
      for (let k = 0; k < n; k++) { const p = P(k / n), q = P((k + 1) / n), s = 0.07, c = k % 2 ? A1 : B1, w1 = Math.sin(k * 0.9) * 0.02; S(p[0], p[2]).quad([p[0], p[1] - hh / 2, p[2] + w1], [q[0], q[1] - hh / 2, q[2] + w1], [q[0] + s, q[1] + hh / 2, q[2]], [p[0] + s, p[1] + hh / 2, p[2]], [0, 0.35, 0.94], c, S_CLOTH); }
    }
    function cone(x, z, s) { s = s || 0.7; const o1 = raw('#e8641c'); S(x, z).bevel(x - 0.27 * s, 0, z - 0.27 * s, x + 0.27 * s, 0.07 * s, z + 0.27 * s, 0.03 * s, DARK); S(x, z).lathe(x, 0.06 * s, z, [[0.21 * s, 0], [0.15 * s, 0.3 * s], [0.11 * s, 0.5 * s], [0.035 * s, 0.86 * s], [0.02 * s, 0.88 * s]], 14, o1, S_GLOSS, [o1, WHITE, o1, o1]); }
    function barricade(x, z, w) { const wd = raw('#c9b99a'); for (const dx of [0.1, w - 0.1]) { S(x, z).limb([x + dx, 0, z + 0.22], [x + dx, 0.95, z], 0.035, 0.035, raw('#7a5636')); S(x, z).limb([x + dx, 0, z - 0.22], [x + dx, 0.95, z], 0.035, 0.035, raw('#7a5636')); } for (const y of [0.42, 0.74]) { const n = Math.round(w / 0.24); for (let k = 0; k < n; k++) { const xa = x + w * k / n, xb = x + w * (k + 1) / n, c = k % 2 ? raw('#e2832f') : WHITE; S(x, z).quad([xa, y, z + 0.13], [xb, y, z + 0.13], [xb + 0.08, y + 0.2, z + 0.1], [xa + 0.08, y + 0.2, z + 0.1], null, c); S(x, z).quad([xa + 0.08, y + 0.2, z + 0.1], [xb + 0.08, y + 0.2, z + 0.1], [xb + 0.08, y + 0.2, z + 0.06], [xa + 0.08, y + 0.2, z + 0.06], null, wd); } } GL(x, z).ball(x + 0.14, 1.06, z, 0.09, raw('#ffb020')); }
    function trashBags(x, z, n) { for (let k = 0; k < n; k++) { const a = x + rr(-0.35, 0.35) + k * 0.3, b = z + rr(-0.1, 0.15), r = rr(0.17, 0.25), c = raw(pick(['#1d1c18', '#24231d', '#2f2e26'])); S(a, b).ball(a, r * 0.72, b, r, c, S_GLOSS, 0.85, 10, 7); S(a, b).cyl(a, r * 1.35, b, 0.05, r * 1.7, 0.09, 7, c); } }
    function boxes(x, z) { const c = raw('#a37a4a'); S(x, z).box(x, 0, z, x + 0.62, 0.42, z + 0.44, c, null, F.SEEN | F.N, sh(c, 1.12)); S(x, z).box(x, 0.2, z + 0.441, x + 0.62, 0.25, z + 0.445, raw('#d9c49a'), null, F.S); S(x, z).box(x + 0.08, 0.42, z + 0.04, x + 0.5, 0.74, z + 0.4, sh(c, 0.9), null, F.SEEN | F.N, sh(c, 1.02)); }
    world.lamp = lamp; world.tree = tree;

    /* ---------------- buildings ---------------- */
    const ROOFC = ['#8b8577', '#726d62', '#9a9282', '#615d54', '#837a68', '#a59b86'];
    const ACC = ['#4f63c8', '#8a5ad0', '#e85a9a', '#3aa89a', '#e8863a', '#5a9ae0', '#c8485a', '#6ab04a'];
    const LINEN = ['#ffffff', '#ffb3c1', '#a8d8ff', '#fff1a8', '#b8f0d8', '#e0c8ff'];
    function billboard(x, y, z, bw, bh, k) {
      const c = col('#4a4c5e');
      for (const s of [-1, 1]) S(x, z).box(x + s * bw * 0.36 - 0.06, y, z - 0.5, x + s * bw * 0.36 + 0.06, y + bh * 0.62, z - 0.38, c, null, F.SEEN | F.N);
      world.billboards.push({ x, y: y + 0.35, z, w: bw, h: bh, k: k == null ? Math.floor(R() * 12) : k });
    }
    const ROOFKIT = {
      ac: (x, y, z) => { ac(x + 0.1, y, z + 0.1); if (R() < 0.6) ac(x + 1.05, y, z + 0.2); },
      fan: (x, y, z) => { const c = col('#f4f5f8'); S(x, z).bevel(x + 0.1, y, z + 0.1, x + 1.6, y + 0.6, z + 1.4, 0.1, c, null, c); S(x, z).cyl(x + 0.85, y + 0.6, z + 0.75, 0.52, y + 0.72, 0.52, 14, col('#c4cad4'), null, true, col('#5d6578')); for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.4; S(x, z).tri([x + 0.85, y + 0.735, z + 0.75], [x + 0.85 + Math.cos(a - 0.4) * 0.45, y + 0.735, z + 0.75 + Math.sin(a - 0.4) * 0.45], [x + 0.85 + Math.cos(a + 0.35) * 0.45, y + 0.735, z + 0.75 + Math.sin(a + 0.35) * 0.45].map((v) => v), [0, 1, 0], col('#aab2c2')); S(x, z).tri([x + 0.85, y + 0.735, z + 0.75], [x + 0.85 + Math.cos(a + 0.35) * 0.45, y + 0.735, z + 0.75 + Math.sin(a + 0.35) * 0.45], [x + 0.85 + Math.cos(a - 0.4) * 0.45, y + 0.735, z + 0.75 + Math.sin(a - 0.4) * 0.45], [0, 1, 0], col('#aab2c2')); } },
      vent: (x, y, z) => { const c = col('#ffffff'); S(x, z).bevel(x + 0.15, y, z + 0.15, x + 1.6, y + 0.22, z + 1.35, 0.06, c, null, c); for (let k = 0; k < 4; k++) S(x, z).box(x + 0.35, y + 0.22, z + 0.36 + k * 0.24, x + 1.4, y + 0.23, z + 0.45 + k * 0.24, col('#8a90a8'), null, F.TOP); },
      hut: (x, y, z) => { const c = col(pick(ACC)), b = col('#e8e6ee'); S(x, z).box(x + 0.1, y, z + 0.1, x + 1.8, y + 1.15, z + 1.4, b, null, F.SEEN); S(x, z).quad([x, y + 1.1, z + 1.6], [x + 1.9, y + 1.1, z + 1.6], [x + 1.9, y + 1.45, z], [x, y + 1.45, z], null, c, S_RIB); S(x, z).box(x, y + 1.0, z + 1.58, x + 1.9, y + 1.12, z + 1.62, sh(c, 0.75), null, F.S); S(x, z).box(x + 0.35, y, z + 1.4, x + 0.85, y + 0.85, z + 1.42, col('#5a6078'), null, F.S); S(x, z).box(x + 1.1, y + 0.4, z + 1.4, x + 1.55, y + 0.8, z + 1.42, col('#9ccbe8'), null, F.S); },
      solar: (x, y, z) => { for (let k = 0; k < 2; k++) { const z0 = z + 0.1 + k * 0.75; S(x, z).quad([x + 0.1, y + 0.12, z0 + 0.62], [x + 1.8, y + 0.12, z0 + 0.62], [x + 1.8, y + 0.42, z0 + 0.05], [x + 0.1, y + 0.42, z0 + 0.05], null, col('#2f4a9a'), S_GLASSR); } },
      garden: (x, y, z) => { S(x, z).box(x + 0.1, y, z + 0.2, x + 1.8, y + 0.28, z + 1.3, col('#b07a46'), S_WOOD, F.SEEN, col('#5a3e2a')); for (let k = 0; k < 4; k++) bushAt(x + 0.4 + k * 0.38, y + 0.2, z + 0.5 + (k % 2) * 0.45, 0.24 + R() * 0.1); },
      sky: (x, y, z) => { S(x, z).frustum(x + 0.1, y, z + 0.2, x + 1.7, y + 0.4, z + 1.3, 0.18, 0.18, col('#ffffff'), null, col('#8fc8e8'), S_GLASSR); },
      dish: (x, y, z) => { S(x, z).cyl(x + 0.6, y, z + 0.8, 0.06, y + 0.6, 0.06, 6, METAL); S(x, z).lathe(x + 0.6, y + 0.55, z + 0.8, [[0.08, 0], [0.42, 0.18], [0.5, 0.34]], 12, col('#ffffff')); S(x, z).disc(x + 0.6, y + 0.8, z + 0.8, 0.42, 12, col('#cfd6e2')); S(x, z).ball(x + 0.6, y + 1.0, z + 0.8, 0.07, col('#e85a5a'), null, 1, 6, 4); },
      pipes: (x, y, z) => { for (let k = 0; k < 3; k++) { const px = x + 0.35 + k * 0.5, h = 0.35 + R() * 0.4; S(px, z).cyl(px, y, z + 0.7, 0.13, y + h, 0.13, 8, col('#b4bccb')); S(px, z).cyl(px, y + h, z + 0.7, 0.21, y + h + 0.14, 0.06, 8, col('#8a93a6')); } },
      laundry: (x, y, z) => { for (const dx of [0.05, 1.8]) S(x, z).cyl(x + dx, y, z + 0.7, 0.045, y + 1.3, 0.045, 5, WHITE); world.lines.push(x + 0.05, y + 1.25, z + 0.7, x + 1.8, y + 1.25, z + 0.7); for (let k = 0; k < 4; k++) { const c = col(pick(LINEN)), x0 = x + 0.18 + k * 0.4, l = 0.45 + R() * 0.3; S(x, z).quad([x0, y + 1.22 - l, z + 0.78], [x0 + 0.32, y + 1.22 - l, z + 0.78], [x0 + 0.32, y + 1.22, z + 0.72], [x0, y + 1.22, z + 0.72], null, c, S_CLOTH); } },
      terrace: (x, y, z) => { S(x, z).box(x, y, z, x + 1.9, y + 0.06, z + 1.6, col('#c89058'), S_WOOD, F.TOP | F.S); umbrellaAt(x + 0.95, y, z + 0.8, 0.75, pick(['#e84a5f', '#3d8ef0', '#ffb020', '#2fae74'])); for (const dx of [0.35, 1.5]) S(x, z).cyl(x + dx, y, z + 1.0, 0.16, y + 0.32, 0.16, 8, WHITE); },
      pool: (x, y, z) => { S(x, z).bevel(x, y, z, x + 1.9, y + 0.2, z + 1.5, 0.06, WHITE); S(x, z).flat(x + 0.18, z + 0.18, x + 1.72, z + 1.32, y + 0.21, raw('#3a8a88'), S_POOL); },
      tank: (x, y, z) => tank(x + 0.95, y, z + 0.8, 0.72),
      plate: (x, y, z) => { const c = col(pick(ACC)); S(x, z).box(x + 0.05, y, z + 0.05, x + 1.85, y + 0.12, z + 1.5, c, S_RIB, F.SEEN, c, S_RIB); },
      ball: (x, y, z) => { const c = pick(['#ff9ec4', '#a8e67a', '#fff1c8', '#8ad8ff']); S(x, z).cyl(x + 0.9, y, z + 0.8, 0.07, y + 1.7, 0.07, 6, col('#6a5038')); [0.55, 1.1, 1.65].forEach((dy, k) => S(x, z).ball(x + 0.9, y + dy, z + 0.8, 0.33, col([c, '#fff6e2', '#a8e67a'][k]), S_GLOSS, 0.95, 10, 7)); }
    };
    const KITS = {
      city: ['ac', 'fan', 'vent', 'hut', 'solar', 'garden', 'sky', 'dish', 'pipes', 'laundry', 'terrace', 'plate', 'ac', 'vent', 'fan'],
      loft: ['ac', 'pipes', 'tank', 'hut', 'sky', 'fan', 'vent', 'garden', 'plate', 'ac'],
      beach: ['pool', 'terrace', 'garden', 'ac', 'terrace', 'solar', 'sky', 'hut', 'ball', 'vent'],
      china: ['laundry', 'garden', 'ac', 'hut', 'ball', 'pipes', 'dish', 'plate', 'terrace'],
      tower: ['ac', 'fan', 'vent', 'garden', 'solar', 'sky', 'fan', 'ac', 'terrace'],
      town: ['ac', 'garden', 'sky', 'vent', 'pipes', 'terrace', 'hut']
    };
    function umbrellaAt(x, y, z, r, c1) { S(x, z).cyl(x, y, z, 0.035, y + 1.25, 0.035, 5, WHITE); const n = 10, a1 = col(c1); for (let k = 0; k < n; k++) { const t0 = k / n * Math.PI * 2, t1 = (k + 1) / n * Math.PI * 2; S(x, z).tri([x, y + 1.5, z], [x + Math.cos(t1) * r, y + 1.15, z + Math.sin(t1) * r], [x + Math.cos(t0) * r, y + 1.15, z + Math.sin(t0) * r], null, k % 2 ? a1 : WHITE, S_CLOTH); } }
    /* fills a roof: a loose grid of things, a sign or two along the front edge, and plants on the rim */
    function rooftop(X0, Z0, X1, Z1, h, kit, full) {
      const w = X1 - X0, d = Z1 - Z0; if (w < 2 || d < 1.6) return;
      const K = KITS[kit] || KITS.city, nx = Math.max(1, Math.floor(w / 2.15)), nz = Math.max(1, Math.floor(d / 1.9)), cx = w / nx, cz = d / nz;
      let last = -1;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        if (R() < (full ? 0.08 : 0.22)) continue; let t = Math.floor(R() * K.length); if (t === last) t = (t + 1) % K.length; last = t;
        if (K[t] === 'tank' && (nx < 2 || R() < 0.4)) continue;
        ROOFKIT[K[t]](X0 + i * cx + Math.max(0, cx - 1.95) / 2, h, Z0 + j * cz + Math.max(0, cz - 1.65) / 2);
      }
      for (let x = X0 + 0.3; x < X1 - 0.2; x += rr(0.7, 2.4)) if (R() < 0.45) bushAt(x, h + 0.05, Z1 + 0.12, 0.17 + R() * 0.08);
    }
    function bushAt(x, y, z, r) { S(x, z).blob(x, y + r * 0.7, z, r, pick(LEAF), leafSt(), Math.floor(R() * 999)); }
    const wst = (style, fh, cw, X0, w0, h, seed) => {
      fh = Math.max(fh, { 1: 1.9, 3: 1.95, 4: 1.9, 7: 1.8, 9: 1.95, 5: 1.95, 11: 1.95, 2: 1.95 }[style] || fh); const two = style === 4 || style === 1 || style === 7, base = two ? 2.3 : 0, n = Math.max(1, Math.round(w0 / (two ? cw * 2 : cw))), c2 = w0 / (two ? n * 2 : n);
      const f = Math.max(0.6, (h - 0.24 - base)) / Math.max(1, Math.round((h - 0.24 - base) / fh));
      const org = ((X0 / (two ? c2 * 2 : c2)) % 1 + 1) % 1; return st(style, f, c2, Math.floor(seed) + Math.min(0.9990, org));
    };
    /* light caps along the ridges and hips of a roof */
    function ridges(kind, x0, z0, x1, z1, y, h, ov, lift, c) {
      const cc = mixc(c, [1, 1, 1], 0.28), wd = 0.2, ht = 0.09; x0 -= ov; z0 -= ov; x1 += ov; z1 += ov; lift = lift || 0; const zm = (z0 + z1) / 2, xm = (x0 + x1) / 2;
      const B = (a, b) => S(a[0], a[2]).bar(a, b, wd, ht, cc);
      if (kind === 'x') { B([x0, y + h, zm], [x1, y + h, zm]); B([x0 + 0.1, y, z1], [x0 + 0.1, y + h, zm]); B([x1 - 0.1, y, z1], [x1 - 0.1, y + h, zm]); }
      else if (kind === 'z') { B([xm, y + h, z1], [xm, y + h, z0]); B([x0, y, z1 - 0.1], [xm, y + h, z1 - 0.1]); B([xm, y + h, z1 - 0.1], [x1, y, z1 - 0.1]); }
      else {
        const w0 = x1 - x0, d0 = z1 - z0; let r0, r1; if (w0 >= d0) { r0 = [x0 + d0 / 2, y + h, zm]; r1 = [x1 - d0 / 2, y + h, zm]; } else { r0 = [xm, y + h, z0 + w0 / 2]; r1 = [xm, y + h, z1 - w0 / 2]; }
        if (Math.hypot(r1[0] - r0[0], r1[2] - r0[2]) > 0.2) B(r0, r1);
        const a = [x0, y + lift, z1], b = [x1, y + lift, z1], c2 = [x1, y + lift, z0], e = [x0, y + lift, z0];
        if (w0 >= d0) { B(a, r0); B(e, r0); B(b, r1); B(c2, r1); } else { B(e, r0); B(c2, r0); B(a, r1); B(b, r1); }
        if (lift) for (const p of [a, b]) S(p[0], p[2]).ball(p[0], p[1] + 0.1, p[2], 0.13, col('#ffd23f'), S_GLOSS, 1, 6, 4);
      }
    }
    const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    function parapet(X0, Z0, X1, Z1, h, c) {
      const t = 0.16, ph = 0.28;
      S(X0, Z0).box(X0, h, Z1 - t, X1, h + ph, Z1, c, null, F.SEEN);
      S(X0, Z0).box(X0, h, Z0, X0 + t, h + ph, Z1 - t, c, null, F.SEEN);
      S(X0, Z0).box(X1 - t, h, Z0, X1, h + ph, Z1 - t, c, null, F.SEEN);
      S(X0, Z0).box(X0 + t, h, Z0, X1 - t, h + ph, Z0 + t, c, null, F.SEEN);
    }
    const NAMES = 28; let nameK = 0;
    function facade(X0, X1, Z1, h, style, s, c, o) {
      const cw = s[2], fh = s[1], two = style === 4 || style === 1 || style === 7, base = two ? 2.3 : 0, W0 = X1 - X0, z = Z1, n = Math.round(W0 / cw), rows = Math.max(0, Math.round((h - 0.24 - base) / fh));
      const lt = style === 7 ? raw('#7a2c1c') : mixc(c, raw('#c9b99a'), 0.55), iron = raw('#2a2a25');
      if (two) {
        const B = cw * 2, bays = Math.round(W0 / B), solidShop = o.shops === false;
        for (let k = 0; k < bays; k++) {
          const a = X0 + k * B, r = R();
          if (r < (o.shut == null ? 0.26 : o.shut) || solidShop) {
            const sc = raw(pick(['#565a3c', '#6b675c', '#4d4a42', '#7a4a2a', '#5c6146'])); S(a, z).box(a + 0.12, 0, z, a + B - 0.12, 1.8, z + 0.04, sc, st(35), F.S); S(a, z).bevel(a + 0.08, 1.74, z, a + B - 0.08, 1.97, z + 0.16, 0.05, sh(sc, 1.2), S_MET); S(a, z).box(a + 0.1, 0, z, a + 0.16, 1.8, z + 0.07, iron, null, F.SEEN); S(a, z).box(a + B - 0.16, 0, z, a + B - 0.1, 1.8, z + 0.07, iron, null, F.SEEN);
            if (R() < 0.85) world.decals.push({ x: a + B / 2, y: 0.14 + R() * 0.12, z: z + 0.055, w: Math.min(B - 0.4, 2.7), h: 1.4, k: 'g' });
          } else {
            glowAt(a + B / 2, z + 0.75, style === 7 ? '#ff9a5a' : '#ffc080', 2.3, 0.4, 1.1);
            if (R() < 0.3) { S(a, z).box(a + 0.1, 0, z, a + B - 0.1, 0.1, z + 0.3, raw('#8a8474'), S_STONE); }
            if (R() < 0.35) pot(a + B * (R() < 0.5 ? 0.1 : 0.9), z + 0.3, null);
          }
          S(a, z).box(a - 0.09, 0, z, a + 0.09, 2.3, z + 0.09, mixc(c, raw('#c9b99a'), 0.3), style === 1 ? null : S_STONE, F.SEEN);
          if (R() < 0.55) { const gx = a + B / 2; S(gx, z).limb([gx, 2.42, z], [gx, 2.6, z + 0.24], 0.022, 0.022, iron); S(gx, z).limb([gx, 2.6, z + 0.24], [gx, 2.46, z + 0.36], 0.022, 0.022, iron); S(gx, z).cyl(gx, 2.35, z + 0.38, 0.14, 2.47, 0.05, 10, iron); GL(gx, z).ball(gx, 2.35, z + 0.38, 0.055, raw('#ffd9a0')); }
        }
        S(X0, z).box(X1 - 0.09, 0, z, X1 + 0.02, 2.3, z + 0.09, mixc(c, raw('#c9b99a'), 0.3), null, F.SEEN);
        S(X0, z).bevel(X0 - 0.03, 2.24, z - 0.02, X1 + 0.03, 2.38, z + 0.16, 0.05, lt, null, null, null, F.SEEN | F.B);
        if (o.name !== false && W0 > 2.4) { const bw = Math.min(W0 - 0.5, 3.4), cx = X0 + W0 / 2, y = o.awning ? 2.42 : 1.96; S(cx, z).bevel(cx - bw / 2 - 0.05, y - 0.03, z + 0.02, cx + bw / 2 + 0.05, y + bw * 0.14 + 0.04, z + 0.15, 0.03, raw('#1f1e19')); world.decals.push({ x: cx, y, z: z + 0.165, w: bw, h: bw * 0.14, k: 's', n: nameK++ % NAMES }); }
      }
      if ([1, 4, 9, 5, 11, 7, 3].includes(style) && !(o.plain)) for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
        const hs = style === 5 || style === 11, ww = style === 3 ? cw - 0.1 : hs ? Math.min(0.52, cw * 0.44) : style === 7 ? Math.min(cw * 0.6, 0.7) : Math.min(cw * 0.6, 0.84), wy = base + j * fh + fh * (style === 3 ? 0.32 : hs ? 0.2 : 0.25), wh = fh * (style === 3 ? 0.5 : hs ? 0.6 : 0.56), cx = X0 + (i + 0.5) * cw, q = ww / 2 + 0.08;
        S(cx, z).box(cx - q, wy - 0.075, z, cx + q, wy, z + 0.11, lt, null, F.SEEN); S(cx, z).box(cx - q, wy + wh + 0.05, z, cx + q, wy + wh + 0.15, z + 0.06, lt, null, F.SEEN | F.B);
        const r = j === 0 && two ? 1 : R(); if (r < 0.10 && style !== 3) { const ac0 = raw('#8f897b'); S(cx, z).bevel(cx - 0.27, wy, z, cx + 0.27, wy + 0.34, z + 0.3, 0.03, ac0, null, sh(ac0, 1.1)); S(cx, z).box(cx - 0.22, wy + 0.05, z + 0.301, cx + 0.22, wy + 0.29, z + 0.305, raw('#4d4a42'), st(35), F.S); }
        else if (r < 0.22) { S(cx, z).box(cx - q + 0.02, wy - 0.02, z + 0.04, cx + q - 0.02, wy + 0.13, z + 0.26, raw('#7a4a2a'), S_WOOD); for (let k = 0; k < 4; k++) S(cx, z).ball(cx - q + 0.14 + k * (2 * q - 0.28) / 3, wy + 0.17, z + 0.16, 0.115, pick(LEAF), leafSt(), 0.9, 7, 5); if (R() < 0.6) for (let k = 0; k < 4; k++) S(cx, z).ball(cx - q + 0.12 + k * (2 * q - 0.24) / 3, wy + 0.24, z + 0.21, 0.04, raw(pick(['#e2832f', '#d9cba8', '#b8443a'])), null, 1, 5, 4); }
      }
      if (h > 2.6 && o.cornice !== false) for (let x = X0 + 0.12; x < X1; x += 0.3) S(x, z).box(x, h - 0.38, z, x + 0.12, h - 0.2, z + 0.1, lt, null, F.SEEN | F.B);
      if (h > 3 && R() < 0.6) { const px = R() < 0.5 ? X0 + 0.16 : X1 - 0.16; S(px, z).cyl(px, 0.1, z + 0.08, 0.05, h - 0.3, 0.05, 6, raw('#4d4a42'), null, false); }
    }
    function bldg(x0, z0, x1, z1, h, o) {
      o = o || {};
      const c = col(o.color || '#c8bca8'), roofC = col(o.roofColor || pick(ROOFC));
      { const sy = o.style || 3, B0 = sy === 4 || sy === 1 || sy === 7 ? 2.3 : sy === 3 || sy === 9 || sy === 5 || sy === 11 ? 0 : null; if (B0 != null && !o.keep) { const f = sy === 7 ? 1.8 : 1.95; h = B0 + Math.max(B0 ? 0 : 1, Math.round((h - 0.3 - B0) / f)) * f + 0.34; } }
      block(x0, z0, x1, z1); setG(x0, z0, x1, z1, G.LOT); tallAt(x0, z0, x1, z1, h + (o.roof && o.roof !== 'flat' && o.roof !== 'none' ? 1.1 : 0.3));
      const ins = o.inset || 0, X0 = x0 + ins, Z0 = z0 + ins, X1 = x1 + 1 - ins, Z1 = z1 + 1 - ins;
      const s = wst(o.style || 3, o.fh || 1.3, o.cw || 1.375, X0, X1 - X0, h, o.seed != null ? o.seed : R() * 100);
      const roof = o.roof || (h > 4.5 ? 'flat' : pick(['flat', 'gable', 'hip']));
      S(X0, Z0).box(X0, o.y0 || 0, Z0, X1, h, Z1, c, s, F.SEEN, roofC, roof === 'flat' ? S_FLAT : S_TAR);
      facade(X0, X1, Z1, h, o.style || 3, s, c, o);
      /* a cornice: a lighter ledge at the top */
      if (o.cornice !== false && h > 2.6 && !o.round) {
        const cc = mixc(c, raw('#c9b99a'), 0.5);
        S(X0, Z0).bevel(X0 - 0.1, h - 0.2, Z1 - 0.02, X1 + 0.1, h + 0.04, Z1 + 0.24, 0.07, cc, null, null, null, F.SEEN | F.B);
      }
      const rc = col(o.roofTiles || pick(['#c4583c', '#4a5878', '#5b6e5a', '#8a5a44', '#3e4a6a']));
      if (roof === 'flat') { if (o.parapet !== false && h > 1.8) parapet(X0, Z0, X1, Z1, h, mixc(c, [1, 1, 1], 0.18)); if (o.top !== 'none') rooftop(X0 + 0.25, Z0 + 0.25, X1 - 0.25, Z1 - 0.3, h, o.kit, o.full); if (o.bill && X1 - X0 > 2.6) { const n = Math.max(1, Math.floor((X1 - X0) / 3.4)); for (let k = 0; k < n; k++) billboard(X0 + (X1 - X0) * (k + 0.5) / n, h, Z1 - 0.15, 2.5, 1.9); } }
      else if (roof === 'gable') { const rh = Math.min(2.2, (Z1 - Z0) * 0.42); S(X0, Z0).gableX(X0 - 0.25, h, Z0 - 0.3, X1 + 0.25, Z1 + 0.3, rh, rc, o.roofSt || S_TILE, c, s); ridges('x', X0 + 0.05, Z0, X1 - 0.05, Z1, h, rh, 0.3, 0, rc); }
      else if (roof === 'gableZ') { const rh = Math.min(2.6, (X1 - X0) * 0.5); S(X0, Z0).gableZ(X0 - 0.25, h, Z0 - 0.2, X1 + 0.25, Z1 + 0.3, rh, rc, o.roofSt || S_TILE, c, s); ridges('z', X0, Z0, X1, Z1 + 0.05, h, rh, 0.25, 0, rc); }
      else if (roof === 'hip') { const rh = Math.min(1.8, (Math.min(X1 - X0, Z1 - Z0)) * 0.38); S(X0, Z0).hip(X0, Z0, X1, Z1, h, rh, 0.3, rc, o.roofSt || S_TILE); ridges('h', X0, Z0, X1, Z1, h, rh, 0.3, 0, rc); }
      else if (roof === 'pagoda') {
        /* two tiers: a wide lower roof, a small upper room and its own roof, corners turned up */
        const iw = (X1 - X0) * 0.2, id = (Z1 - Z0) * 0.24, rh = 1.0, h2 = h + 1.35, ux0 = X0 + iw, ux1 = X1 - iw, uz0 = Z0 + id, uz1 = Z1 - id;
        S(X0, Z0).hip(X0, Z0, X1, Z1, h, rh + 0.5, 0.4, rc, S_TILE, 0.35); ridges('h', X0, Z0, X1, Z1, h, rh + 0.5, 0.4, 0.35, rc);
        S(X0, Z0).box(ux0, h + 0.3, uz0, ux1, h2 + 0.05, uz1, mixc(c, [1, 1, 1], 0.25), wst(7, 0.9, 0.9, ux0, ux1 - ux0, 2, 5), F.S | F.E | F.W); GL(X0, Z0).box(ux0 + 0.3, h + 0.95, uz1 + 0.01, ux1 - 0.3, h + 1.2, uz1 + 0.02, raw('#ffd98a'), null, F.S);
        S(X0, Z0).hip(ux0, uz0, ux1, uz1, h2, 1.1, 0.45, rc, S_TILE, 0.35); ridges('h', ux0, uz0, ux1, uz1, h2, 1.1, 0.45, 0.35, rc);
        S(X0, Z0).lathe((X0 + X1) / 2, h2 + 1.1, (Z0 + Z1) / 2, [[0.16, 0], [0.24, 0.18], [0.1, 0.32], [0.18, 0.48], [0.02, 0.8]], 8, col('#ffd23f'), S_GLOSS);
      }
      else if (roof === 'saw') { const n = Math.max(1, Math.round((Z1 - Z0) / 2.4)), dz = (Z1 - Z0) / n; for (let k = 0; k < n; k++) { const za = Z0 + k * dz, zb = za + dz; S(X0, Z0).quad([X0 - 0.1, h + 1.1, zb], [X1 + 0.1, h + 1.1, zb], [X1 + 0.1, h + 0.05, za], [X0 - 0.1, h + 0.05, za], null, col(k % 2 ? '#8fa2b8' : '#9db0c6'), S_MET); S(X0, Z0).box(X0, h, zb - 0.03, X1, h + 1.1, zb, col('#cfe6f2'), wst(2, 1.1, 0.9, X0, X1 - X0, 1.3, 3), F.S); S(X0, Z0).bar([X0 - 0.1, h + 1.1, zb], [X1 + 0.1, h + 1.1, zb], 0.16, 0.08, col('#e4ebf2')); } }
      if (o.awning) awning(X0 + 0.15, X1 - 0.15, Z1, 2.36, pick(['#e2832f', '#6e7340', '#2a2822', '#a8452a', '#e2832f']), '#efe3c8', 0.8);
      if (o.vines || (o.vines !== false && R() < 0.3 && h > 3)) vines(X0, X1, Z1 + 0.05, h - 0.1);
      if (o.door) setDoor(x0, z0, x1, z1, o.door[0], o.door[1]);
      return { x0, z0, x1, z1, h, X0, Z0, X1, Z1 };
    }
    /* a tower on a podium; round: a cylinder tower */
    function tower(x0, z0, x1, z1, h, o) {
      h = Math.round(4 + h * 0.42); tallAt(x0 + 1, z0, x1 - 1, z1 - 1, h + 0.5); const ph = o.podium ? Math.max(2.64, o.podium) : 2.64, kit = o.kit || 'tower';
      bldg(x0, z0, x1, z1, ph, { keep: 1, name: o.name, style: 4, color: o.podiumColor || '#e6dfd0', top: 'none', fh: 1.7, cw: 1, roof: 'flat', vines: true, awning: o.awning });
      const ins = Math.min(x1 - x0, z1 - z0) > 9 ? 1.6 : 1, tx0 = x0 + ins, tz0 = z0 + 0.4, tx1 = x1 + 1 - ins, tz1 = z1 + 1 - ins - 0.6;
      const c = col(o.color), rf = col(o.roof || pick(ROOFC)), hi = mixc(c, [1, 1, 1], 0.45);
      for (let x = x0 + 0.7; x < x1 + 0.6; x += 1.1) bushAt(x, ph, z1 + 0.35, 0.3);
      if (o.round) {
        const r = Math.min(tx1 - tx0, tz1 - tz0) / 2, cx = (tx0 + tx1) / 2, cz = tz1 - r;
        S(cx, cz).cyl(cx, ph, cz, r, h, r, 28, c, st(o.style || 2, (h - ph) / Math.max(1, Math.round((h - ph) / 1.95)), 0.95, 7), true, rf, S_FLAT);
        for (let y = ph + 1.95; y < h - 0.4; y += 1.95) S(cx, cz).cyl(cx, y, cz, r + 0.12, y + 0.16, r + 0.12, 28, hi, null, false);
        S(cx, cz).cyl(cx, h, cz, r + 0.14, h + 0.3, r + 0.14, 28, hi, null, false);
        if (o.dome) { S(cx, cz).dome(cx, h + 0.1, cz, r * 0.8, col(o.dome), S_GLOSS, 0.75); S(cx, cz).cyl(cx, h, cz, r * 0.84, h + 0.4, r * 0.84, 24, WHITE); S(cx, cz).lathe(cx, h + r * 0.68, cz, [[0.3, 0], [0.3, 0.6], [0.45, 0.65], [0.02, 1.3]], 10, col('#ffd23f'), S_GLOSS); }
        else { rooftop(cx - r * 0.62, cz - r * 0.62, cx + r * 0.62, cz + r * 0.6, h + 0.02, kit, true); S(cx, cz).ring(cx, h + 0.02, cz, r * 0.9, r * 1.0, 28, [col('#c2c8d4')]); }
        if (o.mast) { S(cx, cz).cyl(cx, h, cz, 0.1, h + o.mast, 0.03, 5, WHITE); GL(cx, cz).ball(cx, h + o.mast, cz, 0.18, raw('#ff4040')); }
        return h;
      }
      const s = wst(o.style || 2, o.fh || 1.1, o.cw || 1, tx0, tx1 - tx0, h, R() * 100);
      S(tx0, tz0).box(tx0, ph, tz0, tx1, h, tz1, c, s, F.SEEN, rf, S_FLAT);
      for (const x of [tx0, tx1]) S(tx0, tz0).box(x - 0.14, ph, tz1 - 0.02, x + 0.14, h, tz1 + 0.12, hi, null, F.S | F.E | F.W);
      S(tx0, tz0).bevel(tx0 - 0.16, h - 0.25, tz1 - 0.05, tx1 + 0.16, h + 0.12, tz1 + 0.2, 0.06, hi, null, null, null, F.SEEN | F.B);
      if (o.setback) { const sb = 1.3; for (let x = tx0 + 0.5; x < tx1; x += 1.2) bushAt(x, h, tz1 - 0.5, 0.3); S(tx0, tz0).box(tx0 + sb, h, tz0 + 0.2, tx1 - sb, h + 2.6, tz1 - sb, c, wst(2, 1.1, 1, tx0 + sb, tx1 - tx0 - 2 * sb, 2.6, 9), F.SEEN, rf, S_FLAT); h += 2.6; parapet(tx0 + sb, tz0 + 0.2, tx1 - sb, tz1 - sb, h, hi); rooftop(tx0 + sb + 0.2, tz0 + 0.4, tx1 - sb - 0.2, tz1 - sb - 0.3, h, kit, true); }
      else { parapet(tx0, tz0, tx1, tz1, h, hi); if (!o.sculpt) rooftop(tx0 + 0.3, tz0 + 0.3, tx1 - 0.3, tz1 - 0.4, h, kit, true); }
      if (o.crown) GL(tx0, tz0).box(tx0 + 0.4, h - 0.12, tz1 + 0.21, tx1 - 0.4, h - 0.02, tz1 + 0.22, raw(o.crown), null, F.S);
      if (o.mast) { S(tx0, tz0).cyl((tx0 + tx1) / 2, h, tz0 + 1.2, 0.1, h + o.mast * 0.6, 0.03, 5, WHITE); GL(tx0, tz0).ball((tx0 + tx1) / 2, h + o.mast * 0.6, tz0 + 1.2, 0.18, raw('#ff4040')); }
      if (o.sculpt) sculpture(o.sculpt, (tx0 + tx1) / 2, h, (tz0 + tz1) / 2, o.sculptS || 1.6);
      return h;
    }
    /* every prop below can be placed with old or real numbers */
    lamp = rig(lamp, 0, 1); tree = rig(tree, 0, 1); bush = rig(bush, 0, 1); bench = rig(bench, 0, 1); planter = rig(planter, 0, 1); umbrella = rig(umbrella, 0, 1); crate = rig(crate, 0, 1); barrel = rig(barrel, 0, 1); vending = rig(vending, 0, 1); bikes = rig(bikes, 0, 1); cafe = rig(cafe, 0, 1); pot = rig(pot, 0, 1); busStop = rig(busStop, 0, 1); cone = rig(cone, 0, 1); barricade = rig(barricade, 0, 1); trashBags = rig(trashBags, 0, 1); boxes = rig(boxes, 0, 1); trash = rig(trash, 0, 1); mailbox = rig(mailbox, 0, 1); hydrant = rig(hydrant, 0, 1); aboard = rig(aboard, 0, 1);
    bushAt = rig(bushAt, 0, 2); sculpture = rig(sculpture, 1, 3); flowers = area(flowers, true); hedge = area(hedge); bldg = area(bldg, true); tower = area(tower, true); awning = span(awning, 2); fireEscape = span(fireEscape, 2); bunting = line(bunting); tape = line(tape); wire = line(wire);

    /* ================= Cove Square ================= */
    const SQ = C.SQ, QX = SQ.cx, QZ = SQ.z0;
    setG(SQ.x0, SQ.z0, SQ.x1, SQ.z1, G.PLAZA); setG(SQ.x1 + 1, SQ.z0, 93, SQ.z1, G.WALK); setG(54, SQ.z0, SQ.x0 - 1, SQ.z1, G.WALK);
    /* the C0VE title from the homepage, on a dark brick wall. It runs a little down onto the ground, like its drips */
    { const X0 = QX - 5.5, X1 = QX + 5.5, z0 = QZ + 1.1, z1 = QZ + 1.8, hh = 5.9, cc = raw('#4b4a3c'), cap = raw('#6b6a50');
      block(QX - 6, QZ + 1, QX + 5, QZ + 1); tallAt(QX - 6, QZ + 1, QX + 5, QZ + 1, hh);
      S(QX, QZ + 1).box(X0, 0, z0, X1, hh, z1, cc, st(13), F.SEEN | F.N); S(QX, QZ + 1).bevel(X0 - 0.12, hh, z0 - 0.1, X1 + 0.12, hh + 0.2, z1 + 0.1, 0.05, cap, S_STONE);
      for (const lx of [QX - 3, QX, QX + 3]) glowAt(lx, z1 + 0.5, '#ffd9a8', 3.8, 0.3);
      world.spots.title = { x: QX, z: z1 + 0.012, w: 7.9, top: 5.75 };
    }
    /* booths: market stalls with round awnings */
    world.booths = C.BOOTHS.slice(0, Math.max(10, Math.min(C.BOOTHS.length, C.B && C.B.games ? C.B.games().length : 10))).map((b, k) => {
      const bx = b.x, bz = b.z, w = b.w, d = b.d, front = b.face;
      block(bx, bz, bx + w - 1, bz + d - 1); if (front === 's') tallAt(bx, bz, bx + w - 1, bz + d - 1, 3);
      const AW = [['#e84a5f', '#fff4dc'], ['#3d8ef0', '#fff4dc'], ['#2fae74', '#fff4dc'], ['#ffb020', '#fff4dc'], ['#8a6cf0', '#fff4dc'], ['#ff8a3d', '#fff4dc']][k % 6];
      const woodC = col('#b5783e'), topC = col('#d9a46a');
      S(bx, bz).box(bx + 0.12, 0, bz + 0.12, bx + w - 0.12, 0.72, bz + d - 0.12, woodC, S_WOOD, F.SEEN | F.N, topC, S_WOOD);
      /* goods on the counter */
      for (let g = 0; g < 4; g++) { const gx = front === 's' ? bx + 0.45 + g * (w - 0.9) / 3 : bx + w / 2 + (g % 2 - 0.5) * 0.6, gz = front === 's' ? bz + d - 0.4 : bz + 0.45 + g * (d - 0.9) / 3; S(gx, gz).ball(gx, 0.80, gz, 0.1, col(pick(['#ff6f61', '#ffd23f', '#7ad65a', '#5ab4ff', '#ff9ec4'])), S_GLOSS, 0.9, 6, 4); }
      /* posts and a curved awning */
      const a1 = col(AW[0]), a2 = col(AW[1]);
      if (front === 's') {
        for (const px of [bx + 0.15, bx + w - 0.25]) S(px, bz).box(px, 0, bz + d + 0.25, px + 0.1, 2.45, bz + d + 0.35, DARK, null, F.ALL);
        const n = w * 2; for (let s2 = 0; s2 < n; s2++) { const xa = bx - 0.1 + (w + 0.2) * s2 / n, xb = bx - 0.1 + (w + 0.2) * (s2 + 1) / n; for (let j = 0; j < 4; j++) { const t0 = j / 4 * Math.PI / 2, t1 = (j + 1) / 4 * Math.PI / 2; const zA = bz + 0.2 + Math.sin(t0) * (d + 0.3), yA = 2.4 + Math.cos(t0) * 0.6, zB = bz + 0.2 + Math.sin(t1) * (d + 0.3), yB = 2.4 + Math.cos(t1) * 0.6; S(xa, bz).quad([xa, yB, zB], [xb, yB, zB], [xb, yA, zA], [xa, yA, zA], null, s2 % 2 ? a1 : a2, S_CLOTH); } }
      } else {
        const ex = front === 'w' ? -1 : 1, edge = front === 'w' ? bx - 0.3 : bx + w + 0.3;
        for (const pz of [bz + 0.15, bz + d - 0.25]) S(edge, pz).box(edge - 0.05, 0, pz, edge + 0.05, 2.45, pz + 0.1, DARK, null, F.ALL);
        const back = front === 'w' ? bx + w - 0.1 : bx + 0.1, n = d * 2;
        for (let s2 = 0; s2 < n; s2++) { const za = bz - 0.1 + (d + 0.2) * s2 / n, zb = bz - 0.1 + (d + 0.2) * (s2 + 1) / n; for (let j = 0; j < 4; j++) { const t0 = j / 4 * Math.PI / 2, t1 = (j + 1) / 4 * Math.PI / 2; const xA = back + ex * Math.sin(t0) * (w + 0.4), yA = 2.4 + Math.cos(t0) * 0.6, xB = back + ex * Math.sin(t1) * (w + 0.4), yB = 2.4 + Math.cos(t1) * 0.6;
          if (ex > 0) S(bx, za).quad([xA, yA, za], [xA, yA, zb], [xB, yB, zb], [xB, yB, za], null, s2 % 2 ? a1 : a2, S_CLOTH); else S(bx, za).quad([xB, yB, za], [xB, yB, zb], [xA, yA, zb], [xA, yA, za], null, s2 % 2 ? a1 : a2, S_CLOTH); } }
      }
      const mat = front === 's' ? [bx, bz + d, bx + w - 1, bz + d] : front === 'w' ? [bx - 1, bz, bx - 1, bz + d - 1] : [bx + w, bz, bx + w, bz + d - 1];
      PT(mat[0], mat[1]).flat(mat[0] + 0.1, mat[1] + 0.1, mat[2] + 0.9, mat[3] + 0.9, 0.013, col(AW[0]));
      PT(mat[0], mat[1]).flat(mat[0] + 0.22, mat[1] + 0.22, mat[2] + 0.78, mat[3] + 0.78, 0.014, sh(col(AW[0]), 0.8));
      const t = addTrig({ kind: 'booth', slot: k }, mat[0], mat[1], mat[2], mat[3]);
      const mx = Math.round((mat[0] + mat[2]) / 2), mz = Math.round((mat[1] + mat[3]) / 2);
      setDoor(bx, bz, bx + w - 1, bz + d - 1, mx, mz);
      const poster = { x: bx + w / 2, y: 3.42, z: bz + d * 0.5 }; glowAt(bx + w / 2, bz + d + (front === 's' ? 0.6 : 0), '#ffc07a', 2.6, 0.7);
      return { b, trig: t, mat: { x: mx, z: mz }, poster, light: [bx + w / 2, bz + d / 2], col: AW[0] };
    });
    const row = world.booths.length > 10;   /* booths along the south edge take the corkboard's and the cart's places */
    for (const dx of row ? [-3.5, 3.5] : [-4.5, 4.5]) lamp(QX + dx, QZ + (row ? 17.4 : 16.6), 3.3, 'double');
    [[QX - 4, QZ + 14], [QX - 3, QZ + 14], [QX + 2, QZ + 14], [QX + 3, QZ + 14]].forEach(([x, z]) => bench(x, z));
    [[QX - 5.3, QZ + 5.6], [QX + 5.3, QZ + 5.6], [QX - 5.3, QZ + 13.4], [QX + 5.3, QZ + 13.4]].forEach(([x, z], k) => pot(x, z, ['#ff6f91', '#ffd23f', '#ffffff'][k % 3]));
    /* caution tape where the square is closed off for now */
    if (C.OPEN) { const post = (x, z) => { S(x, z).cyl(x, 0, z, 0.05, 1.0, 0.045, 8, raw('#e2832f')); S(x, z).lathe(x, 0, z, [[0.22, 0], [0.22, 0.05], [0.07, 0.09]], 12, DARK); };
      const run = (a, b, z, n) => { for (let k = 0; k <= n; k++) { const x = a + (b - a) * k / n; post(x, z); if (k < n) { const x2 = a + (b - a) * (k + 1) / n; tape([x, 0.9, z], [x2, 0.9, z], 0.1); tape([x, 0.5, z], [x2, 0.5, z], 0.08); } } };
      run(SQ.x0 + 0.1, SQ.x1 + 0.9, SQ.z1 + 0.92, 5); run(SQ.x0 + 0.1, QX - 5.7, QZ + 0.2, 1); run(QX + 5.7, SQ.x1 + 0.9, QZ + 0.2, 1);
      for (const dx of [-3.2, 3.2]) S(QX + dx, SQ.z1).cyl(QX + dx, 0, SQ.z1 + 0.86, 0.07, 2.1, 0.06, 8, raw('#5a4330'), S_WOOD);
      world.spots.soon = { x: QX, y: 0.75, z: SQ.z1 + 0.97 }; }
    /* festoon lights around the edge */
    const fest = [[SQ.x0 - 0.2, QZ - 0.4], [QX, QZ - 0.4], [SQ.x1 + 1.2, QZ - 0.4], [SQ.x1 + 1.2, QZ + 9.6], [SQ.x1 + 1.2, SQ.z1 + 0.7], [SQ.x0 - 0.2, SQ.z1 + 0.7], [SQ.x0 - 0.2, QZ + 9.6]];
    fest.forEach(([x, z]) => { S(x, z).cyl(x, 0, z, 0.07, 4.2, 0.06, 6, col('#3a3f4a')); S(x, z).ball(x, 4.25, z, 0.1, col('#3a3f4a'), null, 1, 6, 4); });
    for (let k = 0; k < fest.length; k++) { const a = fest[k], b = fest[(k + 1) % fest.length]; wire([a[0], 4.15, a[1]], [b[0], 4.15, b[1]], 0.7, ['#ffd25a', '#ff6f91', '#6fd6ff', '#9bff7a']); }
    /* the corkboard and the food cart, by the station side */
    if (!row) { const cx = QX - 5, cz = SQ.z1 - 2; block(cx, cz, cx + 1, cz); for (const dx of [0.1, 1.78]) S(cx, cz).box(cx + dx, 0, cz + 0.6, cx + dx + 0.12, 1.6, cz + 0.72, col('#7a5232'), null, F.ALL);
      S(cx, cz).box(cx, 0.9, cz + 0.55, cx + 2, 2.3, cz + 0.65, col('#c08a54'), S_WOOD); S(cx, cz).gableX(cx - 0.1, 2.3, cz + 0.3, cx + 2.1, cz + 0.9, 0.35, col('#c4583c'), S_TILE);
      world.spots.cork = { x: cx + 1, y: 0.95, z: cz + 0.67 }; addTrig({ kind: 'cork' }, cx, cz + 1, cx + 1, cz + 1); setDoor(cx, cz, cx + 1, cz, cx + 1, cz + 1); }
    if (!row) { const cx = QX + 3, cz = SQ.z1 - 2; block(cx, cz, cx + 1, cz); S(cx, cz).bevel(cx + 0.1, 0.3, cz + 0.15, cx + 1.9, 1.15, cz + 0.85, 0.1, col('#e84a5f'), null, col('#fff4dc'));
      for (const dx of [0.4, 1.6]) S(cx, cz).torusZ(cx + dx, 0.25, cz + 0.86, 0.2, 0.06, 10, 4, DARK); umbrella(cx + 1, cz + 0.5, '#ffd23f', '#fff4dc', 2.2); world.cart = { x: cx + 1, z: cz + 0.6 }; }
    /* the signpost: one plank per place, each pointing the way (actors.js paints them) */
    if (C.SIGNS) { const px = QX + 4.4, pz = QZ + 4.75; S(px, pz).cyl(px, 0, pz, 0.1, 5.5, 0.08, 9, raw('#5a4330'), S_WOOD); S(px, pz).lathe(px, 5.5, pz, [[0.1, 0], [0.15, 0.05], [0.12, 0.2], [0.02, 0.3]], 10, raw('#e2832f'), S_GLOSS); S(px, pz).lathe(px, 0, pz, [[0.3, 0], [0.3, 0.14], [0.14, 0.24]], 12, raw('#8a8474'), S_STONE); solid[I(Math.floor(px), Math.floor(pz))] = 1; world.spots.signpost = { x: px, y: 1.45, z: pz + 0.12 }; glowAt(px, pz + 0.8, '#ffc07a', 2.8, 0.5); }
    vending(91, QZ + 6, '#e84a5f'); vending(91, QZ + 7, '#3a8ee6'); trash(90.6, QZ + 9.5); mailbox(90.6, QZ + 13.5);

    /* ================= Central Station ================= */
    mode = OLD;
    setG(60, 112, 111, 165, G.WALK);
    setG(84, 112, 103, 113, G.STONE);
    setG(77, 117, 110, 132, G.MARBLE);
    const STONEC = '#efe2c6';
    /* a low colonnade on the north side so the square shows when you arrive; corner pavilions with domes */
    for (const px of [76, 108]) { bldg(px, 114, px + 3, 116, 6.5, { style: 6, color: STONEC, fh: 3.2, cw: 2, top: 'none', vines: false }); S(px + 2, 115.5).dome(px + 2, 6.75, 115.5, 1.6, col('#5aa890'), S_GLOSS, 1.1); S(px + 2, 115.5).cyl(px + 2, 8.4, 115.5, 0.06, 9.2, 0.02, 5, col('#f2c33a')); }
    bldg(80, 114, 87, 115, 3.2, { style: 6, color: STONEC, fh: 3.2, cw: 2, top: 'none', parapet: false, vines: false });
    bldg(100, 114, 107, 115, 3.2, { style: 6, color: STONEC, fh: 3.2, cw: 2, top: 'none', parapet: false, vines: false });
    S(88, 114).bevel(87.6, 2.3, 113.6, 100.4, 2.85, 115, 0.08, col('#f6ecd6'), null, col('#efe2c6'));
    for (let x = 88; x <= 100; x += 2) S(x, 114).lathe(x, 0, 113.9, [[0.3, 0], [0.3, 0.15], [0.22, 0.25], [0.2, 2.1], [0.28, 2.3]], 10, col('#f6ecd6'), S_STONE);
    world.spots.stationSign = { x: 94, y: 3.0, z: 115.05 };
    tallAt(87, 113, 100, 114, 2.85); tallAt(92, 114, 95, 114, 5.9);
    /* the clock over the colonnade */
    S(94, 114).bevel(92.7, 2.85, 114.2, 95.3, 3.95, 114.9, 0.15, col('#f6ecd6'), S_STONE);
    S(94, 114).lathe(94, 3.95, 114.4, [[0.5, 0], [0.4, 0.12], [0.27, 0.38], [0.34, 0.52]], 18, col('#f6ecd6'), S_STONE);
    S(94, 114).torusZ(94, 5.1, 114.6, 0.84, 0.12, 24, 6, col('#f2c33a'), S_GLOSS);
    world.spots.clock = { x: 94, y: 5.1, z: 114.62, r: 0.8 };
    /* the hall: walls and arched steel ribs, open so you can see in */
    bldg(76, 117, 76, 133, 7, { style: 6, color: STONEC, fh: 3.5, cw: 2, top: 'none', parapet: false, vines: false, cornice: false });
    bldg(111, 117, 111, 133, 7, { style: 6, color: STONEC, fh: 3.5, cw: 2, top: 'none', parapet: false, vines: false, cornice: false });
    bldg(77, 133, 110, 133, 6, { style: 6, color: STONEC, fh: 3, cw: 2, top: 'none', parapet: false, vines: false, cornice: false });
    for (const z of [118.5, 125.5]) bunting([77.2, 6.6, z], [94, 6.9, z], 1.4), bunting([94, 6.9, z], [110.8, 6.6, z], 1.4);
    for (const x of [79, 109]) for (const z of [122, 131]) planter(x, z, 1, 1, 'round');
    /* the departures board stands in the middle of the hall */
    world.spots.departures = { x: 94, y: 1.85, z: 121.32, w: 7.2, h: 3.8, k: 1.42 };
    for (const lx of [90.25, 97.5]) S(lx, 121).box(lx, 0, 121, lx + 0.25, 5.7, 121.25, METAL, null, F.ALL);
    S(90, 121).bevel(90.2, 1.72, 120.9, 97.8, 5.8, 121.3, 0.1, DARK); tallAt(90, 121, 97, 121, 5.8);
    solid[I(90, 121)] = 1; solid[I(97, 121)] = 1;
    addTrig({ kind: 'departures' }, 90, 122, 97, 123);
    /* lobby gates kiosk */
    block(79, 118, 81, 119); S(79, 118).bevel(79.1, 0, 118.1, 81.9, 1.25, 119.9, 0.12, col('#3d4c6e'), null, col('#6a7aa0'));
    GL(79, 118).box(79.3, 1.25, 119.6, 81.7, 2.15, 119.7, raw('#ff8a3d'), null, F.S);
    world.spots.gates = { x: 80.5, y: 1.3, z: 119.72 };
    addTrig({ kind: 'gates' }, 79, 120, 81, 120); setDoor(79, 118, 81, 119, 80, 120);
    world.stations.central = { stairs: [] };
    C.LINES.forEach((ln, k) => {
      const sx = 79 + k * 6, sz = 128;
      setG(sx, sz, sx + 2, sz + 1, G.STONE);
      PT(sx, sz).flat(sx + 0.1, sz + 0.1, sx + 2.9, sz + 1.9, 0.014, col('#1e2230'));
      for (let s = 0; s < 5; s++) PT(sx, sz).flat(sx + 0.2, sz + 0.25 + s * 0.32, sx + 2.8, sz + 0.37 + s * 0.32, 0.016, col('#4a5064'));
      S(sx, sz).box(sx, 0, sz, sx + 0.12, 0.9, sz + 2, col(ln.col), null, F.SEEN); S(sx, sz).box(sx + 2.88, 0, sz, sx + 3, 0.9, sz + 2, col(ln.col), null, F.SEEN);
      S(sx, sz).cyl(sx + 1.5, 0, sz - 0.35, 0.07, 2.6, 0.06, 6, METAL);
      GL(sx, sz).ball(sx + 1.5, 2.95, sz - 0.35, 0.38, raw(ln.col), null, 1, 10, 6);
      addTrig({ kind: 'subway', station: 'central', line: ln.id }, sx, sz, sx + 2, sz + 1);
      world.stations.central.stairs.push(P({ x: sx + 1.5, z: sz + 1, line: ln.id }));
    });
    for (let x = 84; x <= 104; x += 6) lamp(x + 0.5, 124.5, 3.6, 'iron');
    [[83, 123], [84, 123], [103, 123], [104, 123]].forEach(([x, z]) => bench(x, z));
    for (const [x, z] of [[86, 126], [101, 126]]) planter(x, z, 1, 1, 'bush');
    /* west of the hall */
    bldg(60, 112, 66, 121, 5, { style: 4, color: '#f0b8a0', fh: 1.4, roof: 'flat', awning: '#3aa89a', bill: 1 });
    bldg(68, 112, 75, 121, 6, { style: 4, color: '#a8c4e0', fh: 1.4, roof: 'flat', awning: '#e84a5f' });
    setG(60, 123, 75, 133, G.GRASS); tree(63, 126); tree(70, 128, 1.1); tree(65, 131); tree(73, 125, 0.9, 'cherry'); bench(67, 125); bench(68, 125); flowers(61, 129, 63, 130);
    /* the train yard: tracks and platforms, south of the hall */
    mode = REAL; setG(54, 111, 93, 139, G.BALLAST); block(54, 111, 93, 139);
    world.tracks = [];
    for (let k = 0; k < 5; k++) {
      const tx = 58.4 + k * 7.6;
      for (let z = 111; z < 140; z += 1) S(tx, z).box(tx - 1, 0, z + 0.3, tx + 1, 0.06, z + 0.55, col('#7a5a3c'), S_WOOD, F.TOP | F.S);
      for (const off of [-0.7, 0.7]) S(tx, 125).box(tx + off - 0.06, 0, 111, tx + off + 0.06, 0.14, 139.9, col('#b8c0c8'), null, F.TOP | F.S);
      world.tracks.push({ x: tx, line: C.LINES[k].id });
      if (k < 4) { const px = tx + 2.1; S(px, 125).box(px, 0, 113, px + 3.4, 0.45, 136, col('#d8d0c0'), null, F.SEEN, col('#e6dfd0'), S_STONE); S(px, 125).box(px, 0.45, 113, px + 0.2, 0.47, 136, col('#f2c33a'), null, F.TOP); S(px, 125).box(px + 3.2, 0.45, 113, px + 3.4, 0.47, 136, col('#f2c33a'), null, F.TOP);
        for (let z = 116; z < 136; z += 6) S(px, z).cyl(px + 1.7, 0.45, z, 0.1, 3.4, 0.1, 6, METAL);
        S(px, 125).gableZ(px - 0.3, 3.3, 113.5, px + 3.7, 135.5, 0.9, col('#6a9ac0'), S_MET); }
    }
    S(54, 139).box(54, 0, 138.6, 94, 3.5, 139.9, col('#b8ad9c'), S_STONE);
    for (let k = 0; k < 5; k++) { const tx = 58.4 + k * 7.6; S(tx, 139).box(tx - 1.6, 0, 139.92, tx + 1.6, 2.8, 139.95, col('#121420'), null, F.S); S(tx, 139).torusZ(tx, 2.4, 139.96, 1.6, 0.18, 14, 4, col('#d8cdb8'), S_STONE); }

    /* ================= Champions Row ================= */
    mode = OLD; setG(16, 42, 53, 71, G.PLAZA); setG(60, 42, 90, 71, G.PLAZA);
    /* the Hall of Fame: columns, a pediment and a green dome with a trophy on top */
    bldg(24, 44, 45, 55, 8, { style: 6, color: '#f2e6cc', fh: 4, cw: 2.4, top: 'none', vines: false });
    for (let x = 25; x <= 44.5; x += 2.375) S(x, 56).lathe(x + 0.5, 0, 56.6, [[0.45, 0], [0.45, 0.25], [0.34, 0.35], [0.3, 6.2], [0.42, 6.5]], 12, col('#fbf3e2'), S_STONE);
    S(35, 55).box(24, 6.5, 56, 46, 8, 57.2, col('#f6ecd6'), S_STONE, F.SEEN, col('#e8dcc2'));
    S(35, 57).tri([24, 8, 57.2], [46, 8, 57.2], [35, 10.6, 57.2], [0, 0, 1], col('#fbf3e2'));
    S(35, 55).quad([24, 8, 57.2], [46, 8, 57.2], [46, 10.6, 50], [24, 10.6, 50], null, col('#5a6a8a'), S_TILE);
    S(35, 50).cyl(35, 8, 50, 4.2, 10.4, 4.2, 20, col('#f2e6cc'), st(6, 2.4, 1.6, 3), false);
    S(35, 50).dome(35, 10.4, 50, 4.4, col('#5aa890'), S_GLOSS, 0.85);
    sculpture('trophy', 35, 14.1, 50, 0.9);
    block(24, 56, 45, 56);
    setG(25, 57, 44, 58, G.STONE);
    world.spots.hallSign = { x: 35, y: 6.6, z: 57.25 };
    world.statues = [];
    for (let k = 0; k < 11; k++) {
      const row = k < 6 ? 0 : 1, n = row ? k - 6 : k, sx = row ? [24, 28, 32, 41, 45][n] : [22, 26, 30, 39, 43, 47][n], sz = row ? 67 : 62;
      block(sx, sz, sx, sz);
      S(sx, sz).lathe(sx + 0.5, 0, sz + 0.5, [[0.48, 0], [0.48, 0.2], [0.38, 0.28], [0.36, 0.78], [0.46, 0.86], [0.46, 0.95]], 12, col('#e8dfcf'), S_STONE);
      world.statues.push(P({ x: sx + 0.5, z: sz + 0.5, k }));
      addTrig({ kind: 'statue', k }, sx - 1, sz + 1, sx + 1, sz + 1);
      setDoor(sx, sz, sx, sz, sx, sz + 1);
      flowers(sx - 1, sz, sx, sz + 1);
    }
    addTrig({ kind: 'fame' }, 24, 59, 45, 60);
    PT(34, 57).flat(33, 57.3, 37, 72, 0.0125, col('#ffd98a')); PT(34, 57).flat(33.2, 57.3, 36.8, 72, 0.013, col('#d83a4a'));
    for (let x = 17; x < 53; x += 5.2) if (Math.abs(x + 1.5 - 35) > 4) hedge(x, 64.4, x + 3, 64.9, 0.6); for (const x of [32.6, 37.4]) for (const z of [60, 63, 69]) { S(x, z).lathe(x, 0, z, [[0.18, 0], [0.05, 0.1], [0.05, 0.8], [0.12, 0.9], [0.02, 1.0]], 8, col('#ffd23f'), S_GLOSS); }
    [[18, 60], [51, 60]].forEach(([x, z]) => planter(x, z, 2, 2, 'round'));
    for (let x = 20; x <= 50; x += 6) lamp(x + 0.5, 70.6, 3.4, 'double');
    /* the Court: a round arena with a ribbed dome */
    block(64, 46, 77, 58);
    S(70, 52).cyl(70.5, 0, 52.5, 6.6, 6.6, 6.6, 28, col('#3d4c6e'), st(2, 1.65, 1.2, 11), false);
    S(70, 52).cyl(70.5, 6.6, 52.5, 6.75, 7.2, 6.75, 28, col('#ff8a3d'), S_GLOW, false);
    S(70, 52).dome(70.5, 7.2, 52.5, 6.75, col('#e4e8f0'), S_MET, 0.45);
    S(70, 52).cyl(70.5, 9.9, 52.5, 1.1, 10.6, 0.9, 14, col('#ff8a3d'), S_GLOSS);
    S(69, 59).bevel(68.4, 0, 58.4, 72.6, 3.5, 59.6, 0.15, col('#3d4c6e'), null, col('#ff8a3d'));
    GL(69, 59).box(69.1, 0.05, 59.61, 71.9, 2.6, 59.65, raw('#a8662e'), null, F.S);
    world.spots.courtSign = { x: 70.5, y: 3.55, z: 59.4 };
    addTrig({ kind: 'court' }, 69, 60, 71, 60); setDoor(64, 46, 77, 59, 70, 60); block(68, 59, 72, 59);
    /* scoreboard wall */
    block(64, 66, 77, 66); S(70, 66).bevel(64, 0, 66.3, 78, 4.4, 66.7, 0.12, col('#2e3446'), null, col('#4a5470'));
    world.spots.scoreboards = [];
    for (let k = 0; k < 4; k++) world.spots.scoreboards.push(P({ x: 65.75 + k * 3.5, y: 0.6, z: 66.72, w: 3.2, h: 3.5 }));
    addTrig({ kind: 'boards' }, 64, 67, 77, 67); setDoor(64, 66, 77, 66, 70, 67);
    /* the corner building with the big screen */
    bldg(81, 61, 90, 70, 10.4, { style: 3, color: '#7a8cc0', fh: 1.4, cw: 1.375, roof: 'flat' }); bldg(81, 48, 85, 59, 5, { style: 4, color: '#f2c8a0', roof: 'flat', awning: '#8a6cf0' }); bldg(86, 48, 90, 59, 6, { style: 4, color: '#b8dcc8', roof: 'flat', awning: '#ff8a3d', bill: 1 });
    world.spots.bigScreen = { x: 85.5, y: 4.2, z: 71.04, w: 8.4, h: 5.4 };
    S(81, 70).bevel(80.8, 3.9, 70.85, 90.2, 9.9, 71.02, 0.1, DARK);
    for (const [a, b, h2, c2] of [[60, 64, 3, '#f0b8a0'], [65, 70, 4, '#b8dcc8'], [71, 75, 3, '#f2dca0'], [76, 79, 4, '#c8b8e8']]) bldg(a, 42, b, 43, h2, { style: 4, color: c2, roof: 'flat' });
    { let x = 16; const cs = ['#f0b8a0', '#a8c4e0', '#f2dca0', '#b8dcc8', '#e8c8e0', '#f6e8d0']; let k = 0; while (x <= 53) { const wd = Math.min(54 - x, ri(5, 7)); bldg(x, 42, x + wd - 1, 43, 3 + (k % 2), { style: 4, color: cs[k % 6], roof: 'flat', awning: ACC[k++ % 8] }); x += wd; } }
    /* subway stairs: a railing, a round sign on a post */
    const stairs0 = (id, x, z) => {
      setG(x, z, x + 1, z + 1, G.STONE); for (const [a, b] of [[x, z], [x + 1, z], [x, z + 1], [x + 1, z + 1]]) solid[I(a, b)] = 0;
      PT(x, z).flat(x + 0.1, z + 0.1, x + 1.9, z + 1.9, 0.014, col('#1e2230'));
      for (let k = 0; k < 4; k++) PT(x, z).flat(x + 0.2, z + 0.3 + k * 0.38, x + 1.8, z + 0.44 + k * 0.38, 0.016, col('#4a5064'));
      const g = col('#2f6a4a');
      S(x, z).box(x, 0, z, x + 0.1, 0.9, z + 2, g, null, F.SEEN); S(x, z).box(x + 1.9, 0, z, x + 2, 0.9, z + 2, g, null, F.SEEN);
      S(x, z).box(x, 0, z - 0.1, x + 2, 0.9, z, g, null, F.SEEN);
      S(x, z).cyl(x - 0.1, 0, z - 0.2, 0.06, 2.8, 0.05, 6, METAL);
      GL(x, z).ball(x - 0.1, 3.1, z - 0.2, 0.34, raw('#7cff9a'), null, 1, 10, 6);
      world.stations[id] = { x: x + 1, z: z + 1, sign: { x: x + 1, y: 2.95, z: z - 0.1 } };
      addTrig({ kind: 'subway', station: id }, x, z, x + 1, z + 1);
    };
    const stairs = rig(stairs0, 1, 2);
    stairs('champ', 50, 68);

    /* ================= North End ================= */
    mode = ROWS; rowX = 20;
    for (let x = 16; x <= 152; x += 8) umbrella(x + 2 + R() * 4, 12 + R() * 2, pick(['#e84a5f', '#ffd23f', '#3d8ef0', '#2fae74', '#ff8a3d']), '#fff4dc', 1.9);
    for (let x = 20; x <= 152; x += 7) { const tx = x + R() * 3, tz = 11 + R() * 3; PT(tx, tz).flat(tx, tz, tx + 0.8, tz + 1.6, 0.013, col(pick(['#e84a5f', '#3d8ef0', '#ffd23f', '#3fc4b8', '#ff9ec4']))); for (let q = 0; q < 4; q++) PT(tx, tz).flat(tx, tz + 0.12 + q * 0.4, tx + 0.8, tz + 0.24 + q * 0.4, 0.014, WHITE); PT(tx, tz).flat(tx, tz + 0.5, tx + 0.8, tz + 0.65, 0.014, col('#ffffff')); }
    for (let x = 30; x <= 150; x += 37) sculpture('beachball', x + rr(0, 4), 0, 13.5, 0.4);
    S(60, 12).bevel(60, 0, 12, 61.2, 2.6, 13.2, 0.15, col('#ffffff'), null, col('#e84a5f'));
    for (let x = 18; x <= 154; x += 12) lamp(x + 0.5, 17.3, 3.0, 'iron');
    addTrig({ kind: 'beach' }, 16, 10, 155, 14);
    const lotSegs = [[16, 47], [54, 77], [84, 93], [100, 123], [130, 155]];
    lotSegs.forEach(([a, b]) => {
      const n = Math.max(1, Math.round((b - a + 1) / 14)), lw = (b - a + 1) / n;
      for (let k = 0; k < n; k++) {
        const x0 = Math.round(a + k * lw), x1 = Math.round(a + (k + 1) * lw) - 1;
        hedge(x0 + 0.1, 18.1, x1 + 0.9, 18.5); hedge(x0 + 0.1, 18.5, x0 + 0.5, 35.5); hedge(x1 + 0.5, 18.5, x1 + 0.9, 35.5);
        const mid = Math.round((x0 + x1) / 2);
        hedge(x0 + 0.1, 35.5, mid - 1.1, 35.9); hedge(mid + 2.1, 35.5, x1 + 0.9, 35.9);
        setG(mid - 1, 27, mid + 1, 35, G.GRAVEL);
        block(x0, 18, x1, 18);
        const hw = Math.min(11, x1 - x0 - 3), hx0 = mid - Math.floor(hw / 2), hx1 = hx0 + hw - 1, hz0 = 20, hz1 = 25;
        const kind = pick(['brick', 'stone', 'modern', 'stone']);
        if (kind === 'modern') {
          bldg(hx0, hz0, hx1, hz1, 3.2, { style: 2, color: '#f4f2ec', roofColor: '#e6e2d8', fh: 1.6, cw: 1.2, top: 'none', roof: 'flat', vines: true });
          S(hx0, hz0).box(hx0 + 2, 3.2, hz0 + 1, hx1 - 1, 5.6, hz1 + 1, col('#f4f2ec'), st(2, 1.2, 1.2, R() * 9), F.SEEN, col('#e6e2d8'), S_FLAT);
          bushAt(hx0 + 0.6, 3.2, hz0 + 1.5, 0.4); bushAt(hx1 + 0.3, 3.2, hz1, 0.35);
        } else {
          const c = kind === 'brick' ? pick(['#c46a4a', '#b45a40', '#cf7a52']) : pick(['#f2e6cc', '#e8dcc0', '#f6eedc']);
          bldg(hx0, hz0, hx1, hz1, 4.2, { style: kind === 'brick' ? 9 : 5, color: c, fh: 1.4, cw: 1.6, top: 'none', roof: R() < 0.5 ? 'hip' : 'gable', roofTiles: pick(['#4a5878', '#3e4a6a', '#5b6e5a']), roofSt: S_SHING, vines: R() < 0.5 });
          { const pz = hz1 + 1, cr = raw('#e6dcc4'), dr = raw(pick(['#8a2f1c', '#565a3c', '#2a2822', '#a8652a'])); S(mid, pz).box(mid - 1, 0, pz, mid + 2, 0.16, pz + 1.0, raw('#a89a7c'), S_STONE); S(mid, pz).box(mid - 0.6, 0, pz + 1.0, mid + 1.6, 0.08, pz + 1.25, raw('#a89a7c'), S_STONE);
            S(mid, pz).box(mid - 0.12, 0.16, pz, mid + 1.12, 2.12, pz + 0.08, cr); S(mid, pz).bevel(mid + 0.06, 0.16, pz, mid + 0.94, 1.95, pz + 0.13, 0.02, dr, S_GLOSS); for (const [px2, py2] of [[0.16, 0.32], [0.55, 0.32], [0.16, 1.05], [0.55, 1.05]]) S(mid, pz).bevel(mid + px2, py2, pz + 0.1, mid + px2 + 0.29, py2 + (py2 > 1 ? 0.7 : 0.55), pz + 0.155, 0.02, sh(dr, 1.25), S_GLOSS); S(mid, pz).ball(mid + 0.84, 0.98, pz + 0.17, 0.035, raw('#d9a04a'), S_GLOSS); GL(mid, pz).box(mid + 0.1, 1.98, pz + 0.085, mid + 0.9, 2.08, pz + 0.09, raw('#c98a3a'), null, F.S);
            for (const dx of [-0.78, 1.78]) S(mid, pz).lathe(mid + dx, 0.16, pz + 0.8, [[0.14, 0], [0.14, 0.1], [0.1, 0.16], [0.085, 2.0], [0.13, 2.1], [0.15, 2.24]], 12, cr); for (const dx of [-0.42, 1.42]) { S(mid, pz).cyl(mid + dx, 1.5, pz + 0.12, 0.07, 1.72, 0.09, 8, DARK); GL(mid, pz).ball(mid + dx, 1.56, pz + 0.17, 0.07, raw('#ffc266')); pot(mid + dx, pz + 0.45, null); } glowAt(mid + 0.5, pz + 0.8, '#ffc080', 2.8, 0.6); }
          S(mid, hz1).hip(mid - 1.1, hz1 + 0.9, mid + 2.1, hz1 + 1.9, 2.4, 0.5, 0.15, col('#4a5878'), S_SHING);
          for (const cx of [hx0 + 0.8, hx1 + 0.2]) S(cx, hz0).box(cx - 0.3, 4.2, hz0 + 1.6, cx + 0.3, 6.6, hz0 + 2.2, col('#b45a40'), S_STONE);
        }
        const px = R() < 0.5 ? x0 + 2 : x1 - 5;
        if (x1 - x0 > 12) { setG(px, 29, px + 3, 32, G.STONE); block(px, 29, px + 3, 32); S(px, 29).bevel(px + 0.1, 0, 29.1, px + 3.9, 0.22, 32.9, 0.06, col('#f0ece4')); S(px, 29).flat(px + 0.3, 29.3, px + 3.7, 32.7, 0.23, raw('#2f7f80'), S_POOL); umbrella(px + 0.3, 33.6, '#ff9ec4', '#fff4dc', 1.8); }
        tree(x0 + 1.5, 33.5, 1.1, R() < 0.3 ? 'pine' : 'round'); tree(x1 - 0.5, 22, 1.2); bush(x0 + 2.5, 27, 1); bush(x1 - 1.5, 30, 0.9);
        flowers(mid - 2, 33, mid - 1, 34); flowers(mid + 2, 33, mid + 3, 34);
      }
    });
    stairs('north', 86, 32);

    /* ================= Heardport ================= */
    mode = OLD;
    bldg(97, 59, 111, 70, 6.4, { style: 13, color: '#b8604a', roof: 'flat', kit: 'loft', full: true, vines: false }); bldg(97, 44, 103, 57, 5, { style: 1, color: '#9a5a48', cw: 1.5, roof: 'flat', kit: 'loft', awning: '#2fae74' }); bldg(105, 44, 111, 57, 4, { style: 1, color: '#d88a5a', cw: 1.5, roof: 'flat', kit: 'loft', awning: '#3d8ef0' }); cafe(98, 58, '#2fae74'); cafe(101, 58, '#2fae74'); cafe(107, 58, '#3d8ef0');
    { const a = pt(97, 70), b = ptEnd(112, 71); real(() => { world.spots.mural = { x: (a[0] + b[0]) / 2, y: 0.3, z: b[1] + 0.03, w: b[0] - a[0] - 1, h: (b[0] - a[0] - 1) * 0.42 }; }); }
    setG(118, 42, 149, 71, G.COBBLE);
    const hp = (x0, z0, x1, z1, h, o) => { const b = bldg(x0, z0, x1, z1, h, Object.assign({ fh: 1.4, cw: 1.5, roof: 'flat', kit: 'loft', full: true }, o)); if (o.fe && !b.none) real(() => fireEscape(b.X0 + 1, b.X0 + 3.4, b.Z1, h)); return b; };
    hp(118, 42, 125, 52, 5, { style: 1, color: '#c25a42', top: 'tank', fe: 1 }); hp(127, 42, 136, 52, 6, { style: 1, color: '#9a4a3a', fe: 1 }); hp(138, 42, 149, 52, 4, { style: 8, color: '#7a8a96', cw: 3, roof: 'saw' });
    hp(118, 55, 122, 65, 7, { style: 1, color: '#b8573e', top: 'tank' });
    /* the market hall: a long shed with a barrel roof and string lights in front */
    bldg(127, 56, 139, 64, 4.5, { style: 8, color: '#5f8a7a', cw: 3, top: 'none', roof: 'none', parapet: false, cornice: false });
    for (let k = 0; k < 6; k++) { const xa = 126.8 + k * 2.3, up = k % 2; S(xa, 56).vaultX(xa, xa + 2.3, 4.5, 55.6, 65.4, 14, col(up ? '#f4ead2' : '#3aa08a'), S_RIB); }
    for (let k = 0; k <= 6; k++) for (let q = 0; q < 10; q++) { const a0 = q / 10 * Math.PI, a1 = (q + 1) / 10 * Math.PI, xx = 126.8 + k * 2.3; S(xx, 56).bar([xx, 4.5 + Math.sin(a0) * 4.9, 60.5 + Math.cos(a0) * 4.9], [xx, 4.5 + Math.sin(a1) * 4.9, 60.5 + Math.cos(a1) * 4.9], 0.2, 0.1, col('#2c6a5e')); }
    for (let x = 128; x < 139; x += 4.6) { S(x, 60).frustum(x, 9.2, 59.7, x + 2.2, 10.0, 61.3, 0.2, 0.2, col('#ffffff'), null, col('#8fc8e8'), S_GLASSR); }
    awning(127, 140.4, 65.05, 2.4, '#3aa08a', '#f4ead2', 1.0); for (const [x, c] of [[128, '#ff8a3d'], [131, '#e84a5f'], [135, '#7ac85a'], [138, '#ffd23f']]) { S(x, 66).box(x, 0, 66.1, x + 1.9, 0.62, 66.9, col('#b07a46'), S_WOOD); for (let q = 0; q < 10; q++) S(x, 66).ball(x + 0.2 + (q % 5) * 0.37, 0.7, 66.3 + (q > 4 ? 0.33 : 0), 0.16, col(c), S_GLOSS, 1, 7, 5); block(x, 66, x + 1, 66); }
    world.spots.marketSign = { x: 133.6, y: 2.5, z: 65.6 };
    hp(146, 55, 149, 65, 5, { style: 1, color: '#c46a4a' });
    stairs('heard', 120, 68);
    for (let x = 124; x <= 146; x += 7) lamp(x + 0.5, 70.6, 2.8, 'iron');
    [[124, 67], [125, 67], [141, 67]].forEach(([x, z]) => crate(x, z, 0.7 + R() * 0.6)); barrel(126.5, 67.5); barrel(142.6, 67.6, '#3a6ea8');
    for (let x = 127; x <= 135; x += 4) wire([x, 3.9, 65.6], [x + 4.4, 3.9, 65.6], 0.4, ['#ffe08a']);
    setG(156, 42, 189, 71, G.COBBLE); setG(186, 42, 189, 71, G.WOOD);
    for (let z = 42; z <= 71; z++) for (let x = 186; x <= 189; x++) wood[I(x, z)] = 1;
    hp(156, 42, 166, 54, 6, { style: 1, color: '#c25a42', top: 'tank', fe: 1 }); hp(168, 42, 184, 52, 4, { style: 8, color: '#6a7c8a', cw: 3, roof: 'saw' });
    hp(156, 57, 163, 66, 5, { style: 1, color: '#9a4a3a', fe: 1 }); hp(166, 56, 181, 64, 3.5, { style: 8, color: '#c8a46a', cw: 2.5, roof: 'gable', roofTiles: '#8a96a6', roofSt: S_MET });
    sculpture('sub', 176, 4.6, 60, 1.1);
    stairs('harbour', 182, 68);
    world.piers = [];
    [46, 52, 58, 64].forEach((pz) => {
      setG(190, pz, 196, pz + 1, G.WOOD);
      for (let x = 190; x <= 196; x++) { wood[I(x, pz)] = 1; wood[I(x, pz + 1)] = 1; }
      for (let x = 190; x <= 196; x += 2) for (const zz of [pz + 0.1, pz + 1.9]) S(x, pz).cyl(x + 0.2, -0.9, zz, 0.12, 0.16, 0.12, 6, col('#6a5038'), S_WOOD);
      seat[I(196, pz)] = 2; seat[I(196, pz + 1)] = 2;
      world.piers.push(P({ x: 193, z: pz + 1.9 })); world.piers[world.piers.length - 1].z += 1.3;
      S(196, pz).lathe(196.7, 0, pz + 0.3, [[0.14, 0], [0.14, 0.35], [0.2, 0.45], [0.06, 0.5]], 8, DARK);
    });
    addTrig({ kind: 'pierend' }, 195, 46, 196, 65);
    for (let z = 44; z <= 70; z += 3) { if (R() < 0.5) crate(187 + (z % 2), z, 0.6 + R() * 0.8); else barrel(187.5 + (z % 2), z + 0.5); }
    for (let z = 44; z <= 70; z += 8) lamp(186.3, z + 0.5, 3.0, 'iron');
    /* a harbour crane */
    { const q = pt(188.5, 49.5); mode = MOVE; mvX = q[0] - 188.5; mvZ = q[1] - 49.5; }
    { const cx = 188.5, cz = 49.5; S(cx, cz).box(cx - 0.5, 0, cz - 0.5, cx + 0.5, 6, cz + 0.5, col('#f2c33a'), S_MET, F.SEEN | F.N); S(cx, cz).box(cx - 4, 6, cz - 0.3, cx + 6, 6.6, cz + 0.3, col('#f2c33a'), S_MET, F.SEEN | F.N | F.B); S(cx, cz).bevel(cx - 1, 5.2, cz - 0.7, cx + 1, 6.6, cz + 0.7, 0.15, col('#e84a5f'));  S(cx, cz).box(cx + 4.7, 2.1, cz - 0.3, cx + 5.3, 2.5, cz + 0.3, DARK, null, F.ALL); block(188, 49, 189, 50); }
    mode = OLD; { const q = pt(188.5, 49.5); real(() => wire([q[0] + 5, 6, q[1]], [q[0] + 5, 2.5, q[1]], 0)); }
    /* the elevated train over the far east avenue */
    mode = MOVE; mvX = 124 - 150; mvZ = 0; world.viaduct = { x: 126.9, z0: 36, z1: 118, y: 6.2 }; tallAt(150, 36, 155, 118, 8.6);
    for (let z = 36; z <= 118; z += 6) {
      for (const px of [150.35, 155.65]) { S(px, z).box(px - 0.22, 0, z, px + 0.22, 6.2, z + 0.44, col('#5a6a7a'), null, F.SEEN | F.N); S(px, z).quad([px - 0.22, 5.4, z + 0.44], [px + 0.22, 5.4, z + 0.44], [px + 0.22, 6.2, z + 0.44], [px - 0.22, 6.2, z + 0.44], [0, 0, 1], col('#4a5a6a')); }
      solid[I(150, z)] = 1; solid[I(155, z)] = 1;
      S(152, z).vaultX(150.1, 155.9, 5.3, z - 0.2, z + 0.64, 4, col('#5a6a7a'));
    }
    S(152, 76).box(150.1, 6.2, 36, 155.9, 6.75, 118.4, col('#6a7a8a'), S_MET, F.SEEN | F.N | F.B, col('#a39a8e'), S_TAR);
    for (let z = 36.3; z < 118; z += 0.8) S(152, z).box(151.9, 6.75, z, 154, 6.81, z + 0.32, col('#7a5a3c'), S_WOOD, F.TOP | F.S);
    for (let z = 38; z < 118; z += 7) for (const x of [150.35, 155.5]) { S(x, z).cyl(x, 6.75, z, 0.05, 8.3, 0.05, 5, col('#3f5a6a')); GL(x, z).ball(x, 8.4, z, 0.15, LAMPC, null, 1, 7, 5); }
    for (const off of [-0.7, 0.7]) S(152, 76).box(152.95 + off - 0.05, 6.75, 36, 152.95 + off + 0.05, 6.87, 118.4, col('#c8d0d8'), null, F.TOP | F.S);
    for (const ex of [150.1, 155.8]) S(152, 76).box(ex, 6.75, 36, ex + 0.1, 7.2, 118.4, col('#5a6a7a'), null, F.SEEN);

    /* ================= Penton Row ================= */
    mode = ROWS; rowX = 135;
    setG(100, 78, 123, 105, G.WALK); setG(130, 78, 155, 105, G.WALK); setG(100, 89, 123, 93, G.PLAZA); setG(130, 89, 155, 93, G.PLAZA);
    const SCULPT = { cube: 'cube', paint: 'paint', neon: 'ring', style: 'crown', emote: 'star', hard: 'hammer', garden: 'flower', bodega: 'cat' };
    world.stores = C.STORES.map((s) => {
      const x0 = s.x, x1 = s.x + s.w - 1, h = 4 + (C.hash(s.id) % 3) * 1.4;
      const b = bldg(x0, 79, x1, 88, h, { style: 4, color: s.col, fh: 1.4, cw: 1.375, top: 'none', roof: 'flat', awning: s.col, awning2: '#ffffff', vines: false, name: false });
      S(x0, 85).cyl(x0 + s.w / 2, h, 85.4, 2.3, h + 0.3, 2.2, 24, WHITE, null, true, col('#e6e2ee')); sculpture(SCULPT[s.id], x0 + s.w / 2, h + 0.3, 85.4, s.id === 'bodega' ? 1.35 : 1.5); for (let x = x0 + 0.5; x < x1 + 0.8; x += 0.9) bushAt(x, h + 0.05, 88.6, 0.24);
      const dx = x0 + Math.floor(s.w / 2);
      addTrig({ kind: 'store', store: s.id }, dx - 1, 89, dx, 89);
      setDoor(x0, 79, x1, 88, dx, 89);
      return { s, x: x0 + s.w / 2, sign: P({ x: x0 + s.w / 2, y: 2.44, z: 89.16, w: s.w - 0.7 }) };
    });
    for (const [a, b] of [[100, 123], [130, 155]]) { let x = a + 1; while (x <= b - 3) { const w = Math.min(b - x, ri(4, 6)); bldg(x, 97, x + w - 1, 101, 2.4, { style: 4, color: pick(['#f2e6cc', '#cfe0e8', '#f6d9d2', '#e0eccf', '#efe3cf']), fh: 1.35, cw: 1.375, roof: R() < 0.45 ? 'flat' : R() < 0.5 ? 'gable' : 'hip', parapet: true, kit: 'town', awning: pick(['#e84a5f', '#3d8ef0', '#2fae74', '#ffb020']) }); x += w + 2; if (x <= b - 2) tree(x - 1, 99.5, 0.9, R() < 0.3 ? 'cherry' : 'round'); } }
    for (let x = 105; x <= 121; x += 6) planter(x, 91, 1, 1, 'flowers');
    for (let x = 133; x <= 154; x += 7) planter(x, 91, 1, 1, 'bush');
    for (const x of [101, 107, 113, 119, 131, 138, 145, 152]) lamp(x + 0.5, 93.6, 3.0, 'double');
    [[109, 93], [110, 93], [134, 93], [135, 93], [147, 93], [148, 93]].forEach(([x, z]) => bench(x, z));
    block(121, 90, 121, 90); S(121, 90).bevel(121.12, 0, 90.2, 121.88, 1.75, 90.8, 0.12, col('#ffd23f'), null, col('#2c2a33'));
    GL(121, 90).box(121.3, 1.0, 90.81, 121.7, 1.45, 90.84, raw('#ffeaa0'), null, F.S);
    world.spots.coin = { x: 121.5, y: 1.0, z: 90.86 };
    addTrig({ kind: 'coin' }, 121, 91, 121, 91); setDoor(121, 90, 121, 90, 121, 91);
    for (const x of [104, 111, 117, 132, 140, 142, 150]) cafe(x, 95, ACC[x % 8]);
    for (let x = 101; x <= 154; x += 2.3) if (!(x > 123 && x < 131) && R() < 0.55) pot(x + 0.2, 89.95, pick(['#ff6f91', '#ffd23f', '#ffffff', null]));
    bikes(101.5, 95.2, 4); bikes(144.5, 95.2, 3);
    stairs('penton', 102, 91);

    /* ================= Arleston ================= */
    mode = OLD;
    setG(118, 112, 149, 139, G.PLAZA); setG(156, 112, 189, 139, G.PLAZA);
    tower(119, 113, 128, 122, 30, { color: '#4a90b8', crown: '#9fe3ff', mast: 4, round: true });
    tower(131, 113, 139, 121, 22, { color: '#9ab4c8', style: 3, fh: 1.1, cw: 0.9 });
    tower(141, 113, 149, 124, 30, { color: '#3a6a90', setback: 5, crown: '#ffd9a0' });
    tower(119, 127, 127, 138, 18, { color: '#b8c8d8', style: 3, fh: 1.1, cw: 0.9, sculpt: 'globe', sculptS: 1.5 });
    tower(130, 128, 140, 138, 26, { color: '#4aa08a', round: true, dome: '#e4f0ec' });
    setG(142, 128, 148, 136, G.GRASS); tree(144, 131); tree(147, 134, 0.9, 'cherry'); tree(143, 135, 1.1); bench(145, 129); bench(146, 129); flowers(142, 133, 144, 134);
    tower(158, 115, 167, 124, 24, { color: '#6a88b8' });
    const obsH = tower(170, 116, 182, 128, 38, { color: '#2a5a80', setback: 7, crown: '#ffffff', mast: 7, podium: 4, name: false });
    world.spots.deck = { x: 176, z: 129, h: obsH };
    GL(175, 128).box(174.4, 0.1, 129.02, 177.6, 2.8, 129.06, raw('#a8662e'), null, F.S);
    world.spots.deckSign = { x: 176, y: 2.75, z: 129.35 };
    addTrig({ kind: 'deck' }, 175, 129, 176, 129); setDoor(170, 116, 182, 128, 175, 129);
    tower(158, 128, 166, 138, 20, { color: '#c8b8a8', style: 3, fh: 1.2, cw: 1, round: true });
    tower(184, 114, 189, 124, 16, { color: '#5a8aa8' });
    tower(184, 128, 189, 138, 28, { color: '#3a4e7a', crown: '#ff9fd0' });
    for (let x = 120; x <= 186; x += 8) lamp(x + 0.5, 125.5, 3.4, 'double');
    [[129, 125], [157, 126], [168, 133]].forEach(([x, z]) => {
      S(x, z).lathe(x, 0, z, [[1.45, 0], [1.5, 0.4], [1.3, 0.45]], 18, col('#e0d6c4'), S_STONE);
      S(x, z).disc(x, 0.36, z, 1.3, 22, raw('#2f6f6c'), S_POOL);
      S(x, z).lathe(x, 0.3, z, [[0.25, 0], [0.18, 0.6], [0.6, 0.75], [0.55, 0.85], [0.12, 0.95], [0.1, 1.3]], 10, col('#efe6d4'), S_STONE);
      block(Math.floor(x - 1), Math.floor(z - 1), Math.floor(x), Math.floor(z)); world.fountains.push(P({ x, y: 1.35, z, r: 1.2 }));
    });
    for (const [x, z] of [[136, 125], [164, 126], [180, 132]]) planter(x, z, 1, 1, 'round');
    stairs('anorth', 157, 112); stairs('asouth', 157, 136);

    /* ================= Chinatown ================= */
    mode = ROWS; rowX = 135;
    setG(100, 146, 123, 165, G.BRICK); setG(130, 146, 155, 165, G.BRICK);
    for (const [a, b] of [[105, 123], [130, 155]]) {
      let x = a; while (x <= b) { const w = Math.min(b - x + 1, ri(4, 6)), CT = ['#c9b48a', '#8a5a3c', '#6e7340', '#b88a4a', '#5a5046', '#a3452c'], h = x < 112 ? 3 : ri(3, 5), dump = x <= 110 && x + w > 110;
        if (dump) bldg(x, 146, x + w - 1, 153, 3, { style: 7, color: '#f0dcb4', fh: 1.2, cw: 1, roof: 'flat', top: 'none', vines: true }); else bldg(x, 146, x + w - 1, 153, h, { style: 7, color: CT[(x * 7) % 6], fh: 1.2, cw: 1, roof: R() < 0.55 ? 'pagoda' : 'flat', kit: 'china', full: true, bill: R() < 0.5, roofTiles: pick(['#4a9a78', '#b8452a', '#3a5a6a', '#c98a3a']), vines: true });
        S(x, 154).box(x - 0.05, 2.6, 153.95, x + w + 0.05, 2.75, 154.7, col(pick(['#c43a2e', '#2f7a5a'])), null, F.SEEN | F.B);
        GL(x, 154).box(x + 0.3, 1.8, 154.0, x + 0.62, 3.8, 154.06, raw(pick(['#ff4a3a', '#ffcf3a', '#ff6a2a'])), null, F.S);
        x += w; }
      x = a; while (x <= b) { const w = Math.min(b - x + 1, ri(4, 6)); bldg(x, 159, x + w - 1, 165, 2.2 + R(), { style: 7, color: pick(['#f0dcb4', '#d8584a', '#c8a888', '#e8b84a']), fh: 1.2, cw: 1, roof: R() < 0.6 ? 'pagoda' : 'flat', kit: 'china', full: true, roofTiles: pick(['#3f9a78', '#d8503a', '#3a6a9a', '#7a5aa8']), vines: false }); x += w; }
      /* lantern strings over the alley */
      for (let lx = a + 1; lx <= b - 2; lx += 4) wire([lx, 4.2, 154.3], [lx + 1.5, 4.2, 158.8], 0.5, ['#ff3a2a', '#ff3a2a', '#ffcf3a']);
      for (let lx = a + 2; lx <= b - 3; lx += 4) wire([lx, 4.0, 154.3], [lx + 3, 4.0, 154.3], 0.35, ['#ff3a2a']);
    }
    setG(100, 146, 104, 153, G.BRICK);
    stairs('china', 101, 146);
    /* the gate over the far east avenue: red posts, a green beam and a curved roof */
    for (const gx of [124, 129]) { S(gx, 146).cyl(gx + 0.5, 0, 146.5, 0.32, 5.6, 0.28, 10, col('#d03a2e'), S_GLOSS); S(gx, 146).cyl(gx + 0.5, 0, 146.5, 0.45, 0.4, 0.4, 10, col('#3a3a3a')); solid[I(gx, 146)] = 1; }
    S(124, 146).box(123.4, 5.4, 145.9, 130.6, 5.9, 147.1, col('#d03a2e'), S_GLOSS);
    S(124, 146).box(123.0, 5.9, 145.7, 131.0, 6.15, 147.3, col('#2f7a5a'));
    S(124, 146).hip(123.2, 145.7, 130.8, 147.3, 6.15, 0.9, 0.5, col('#e8b84a'), S_TILE, 0.4);
    world.spots.gateSign = { x: 127, y: 3.9, z: 147.3 };
    world.stalls = [];
    for (const sx of [107, 113, 119, 133, 140, 147, 152]) {
      block(sx, 155, sx + 1, 155);
      S(sx, 155).box(sx + 0.05, 0, 155.1, sx + 1.95, 0.74, 155.9, col('#8a4a2a'), S_WOOD, F.SEEN | F.N, col('#f0e2c4'));
      awning(sx - 0.1, sx + 2.1, 155.1, 2.3, '#d03a2e', '#ffd23f', 1.0);
      for (let k = 0; k < 3; k++) S(sx, 155).lathe(sx + 0.4 + k * 0.6, 0.74, 155.5, [[0.18, 0], [0.22, 0.12], [0.2, 0.22]], 8, col('#e8d8b8'));
      for (const xx of [sx, sx + 1]) { S(xx, 156).lathe(xx + 0.5, 0, 156.5, [[0.07, 0], [0.07, 0.34], [0.2, 0.38], [0.2, 0.45]], 10, col('#c43a2e')); seat[I(xx, 156)] = 3; }
      world.stalls.push(P({ x: sx + 1, z: 155.5 }));
    }
    addTrig({ kind: 'stools' }, 100, 156, 155, 156);
    for (let x = 103; x <= 154; x += 10) lamp(x + 0.5, 157.6, 3.0, 'iron');
    { /* the parade dragon: a long cloth body with gold bands and a gold belly, held up on poles over the alley */
      const N = 120, P = (t) => [131.5 + t * 21, 4.35 + Math.sin(t * 15) * 0.55, 155.7 + Math.sin(t * 9.5) * 1.0], RD = (t) => 0.07 + 0.23 * Math.sin(Math.min(1, 0.06 + t * 1.5) * Math.PI / 2);
      const fr = (t) => { const a = P(t - 0.004), b = P(t + 0.004), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]); d[0] /= l; d[1] /= l; d[2] /= l; const q = Math.hypot(d[2], d[0]), s = [-d[2] / q, 0, d[0] / q], u = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]]; return { p: P(t), s, u }; };
      const hide = raw('#b3301c'), hide2 = raw('#d9622a'), gold = raw('#e0a83c'), belly = raw('#e8c67a');
      for (let k = 0; k < N; k++) {
        const t0 = k / N, t1 = (k + 1) / N, A0 = fr(t0), A1 = fr(t1), band = k % 6 === 5, r0 = RD(t0) * (band ? 1.07 : 1), r1 = RD(t1) * (band ? 1.07 : 1), c = S(A0.p[0], A0.p[2]);
        const arc = (n, a, b, cl, sty) => c.grid(n, 1, (i, j) => { const g = a + (b - a) * i / n, cs = Math.cos(g), sn = Math.sin(g), f = j ? A1 : A0, r = j ? r1 : r0, m = [f.s[0] * cs + f.u[0] * sn, f.s[1] * cs + f.u[1] * sn, f.s[2] * cs + f.u[2] * sn]; return [f.p[0] + m[0] * r, f.p[1] + m[1] * r, f.p[2] + m[2] * r, m[0], m[1], m[2]]; }, cl, sty);
        arc(9, Math.PI * 0.9, Math.PI * 2.1, band ? gold : k % 6 < 3 ? hide : hide2, S_CLOTH); arc(5, Math.PI * 0.1, Math.PI * 0.9, belly, S_CLOTH);
        if (k % 2 === 0) { const f = fr(t0 + 0.5 / N), r = RD(t0), h = 0.09 + r * 0.45; c.cyl(f.p[0], f.p[1] + r * 0.92, f.p[2], r * 0.24, f.p[1] + r * 0.92 + h, 0.004, 4, gold); }
      }
      const h = P(1), x = h[0] + 0.12, y = h[1] + 0.1, z = h[2] + 0.16;
      for (let k = 0; k < 13; k++) { const a = -0.5 + k / 12 * (Math.PI + 1), q = 0.74 + (k % 2) * 0.14, cx = Math.cos(a), sy = Math.sin(a); S(x, z).limb([x + cx * 0.28, y + sy * 0.28, z - 0.14], [x + cx * q, y + sy * q, z - 0.26], 0.11, 0.02, k % 2 ? gold : hide2, S_CLOTH); }
      S(x, z).ball(x, y, z, 0.42, hide, S_GLOSS, 0.88, 14, 9); S(x, z).ball(x, y - 0.13, z + 0.32, 0.27, hide2, S_GLOSS, 0.72, 12, 8); S(x, z).ball(x, y - 0.31, z + 0.22, 0.24, gold, null, 0.5, 11, 6);
      for (const s of [-1, 1]) {
        S(x, z).ball(x + s * 0.19, y + 0.17, z + 0.3, 0.125, raw('#fff2d0'), S_GLOSS, 1, 9, 7); S(x, z).ball(x + s * 0.19, y + 0.155, z + 0.395, 0.062, raw('#14110c'), S_GLOSS, 1, 7, 5); S(x, z).limb([x + s * 0.05, y + 0.27, z + 0.36], [x + s * 0.34, y + 0.35, z + 0.3], 0.05, 0.03, gold);
        S(x, z).limb([x + s * 0.17, y + 0.3, z - 0.02], [x + s * 0.3, y + 0.62, z - 0.12], 0.055, 0.04, gold); S(x, z).limb([x + s * 0.3, y + 0.62, z - 0.12], [x + s * 0.46, y + 0.78, z - 0.2], 0.04, 0.012, gold);
        S(x, z).ball(x + s * 0.09, y - 0.07, z + 0.56, 0.05, raw('#7a1c10'), null, 1, 6, 4); S(x, z).limb([x + s * 0.2, y - 0.14, z + 0.48], [x + s * 0.55, y - 0.3, z + 0.52], 0.026, 0.01, gold); S(x, z).cyl(x + s * 0.12, y - 0.3, z + 0.5, 0.002, y - 0.2, 0.03, 5, raw('#fff2d0'));
      }
      for (const t of [0.06, 0.29, 0.52, 0.75, 0.97]) { const p = P(t); S(p[0], p[2]).cyl(p[0], 0, p[2], 0.035, p[1] - RD(t) * 0.8, 0.035, 6, raw('#8a5a30'), S_WOOD); }
    }
    sculpture('dumpling', 110, 3.1, 149.8, 1.15);

    /* ================= The Cove ================= */
    mode = OLD;
    setG(25, 78, 27, 165, G.WALK);
    const PASTEL = ['#ff9fb4', '#8ee0c0', '#ffc48a', '#ffe488', '#8cc8f8', '#c8a8f4', '#ffd8c4'];
    const coveTowers = [[28, 79, 38, 90, 22], [41, 80, 53, 92, 28], [28, 94, 37, 104, 16], [40, 95, 53, 104, 24],
      [28, 113, 39, 124, 26], [42, 113, 53, 122, 18], [29, 127, 37, 138, 14], [40, 126, 53, 138, 24], [28, 147, 40, 156, 20], [43, 146, 53, 158, 28], [28, 159, 40, 163, 12]];
    coveTowers.forEach(([a, b, c, d, h], k) => tower(a, b, c, d, h, { color: pick(PASTEL), style: k % 3 === 1 ? 3 : 2, fh: 1.0, cw: k % 3 === 1 ? 1.0 : 0.8, crown: pick(['#9fe3ff', '#ffd9a0', '#ffffff']), roof: '#f4f2ec', podium: 2, podiumColor: '#fff4dc', kit: 'beach', awning: pick(['#ff9ec4', '#3fc4b8', '#ffb020', '#3d8ef0']), round: k === 1 || k === 4 || k === 6 || k === 9, dome: k === 6 ? '#ff9ec4' : null }));
    for (let z = 80; z <= 164; z += 5) tree(26.5, z + 0.5, 1.0, 'palm');
    for (let z = 82; z <= 164; z += 9) { umbrella(18 + R() * 2.5, z + R() * 3, pick(['#e84a5f', '#ffd23f', '#3fc4b8', '#ff8a3d']), '#fff4dc'); { const tx = 17 + R(), tz = z + 1.5; PT(17, z).flat(tx, tz, tx + 0.85, tz + 1.7, 0.013, col(pick(['#3d8ef0', '#e84a5f', '#ffd23f']))); for (let q = 0; q < 4; q++) PT(17, z).flat(tx, tz + 0.15 + q * 0.42, tx + 0.85, tz + 0.28 + q * 0.42, 0.014, WHITE); } }
    for (let z = 84; z <= 164; z += 10) bench(25, z);
    for (let z = 79; z <= 164; z += 8) lamp(24.6, z + 0.5, 3.0, 'iron');
    block(19, 117, 19, 117); S(19, 117).box(18.9, 1.6, 116.9, 20.1, 1.75, 118.1, col('#ffffff')); S(19, 117).hip(18.9, 116.9, 20.1, 118.1, 2.7, 0.5, 0.1, col('#e84a5f'));
    for (const [lx, lz] of [[19.1, 117.1], [19.8, 117.1], [19.1, 117.8], [19.8, 117.8]]) S(lx, lz).box(lx, 0, lz, lx + 0.1, 2.7, lz + 0.1, col('#ffffff'), null, F.ALL);
    /* the lighthouse jetty */
    setG(6, 92, 15, 94, G.STONE); setG(2, 90, 6, 96, G.STONE);
    block(2, 91, 5, 95);
    const LH = [3.6, 93];
    S(3, 93).lathe(LH[0], 0, LH[1], [[1.7, 0], [1.6, 2], [1.48, 4], [1.36, 6], [1.24, 8], [1.12, 10], [1.0, 12]], 16, null, null, [col('#e84a3a'), col('#ffffff')]);
    S(3, 93).cyl(LH[0], 12, LH[1], 1.25, 12.3, 1.25, 16, DARK);
    GL(3, 93).cyl(LH[0], 12.3, LH[1], 0.75, 13.5, 0.75, 12, raw('#fff2b0'));
    S(3, 93).dome(LH[0], 13.5, LH[1], 0.95, col('#e84a3a'), S_GLOSS, 1.1);
    world.lighthouse = P({ x: LH[0], y: 12.9, z: LH[1] });
    addTrig({ kind: 'light' }, 6, 92, 7, 94);
    setDoor(2, 91, 5, 95, 6, 93);
    for (let x = 8; x <= 14; x += 3) lamp(x + 0.5, 94.6, 2.4, 'iron');
    /* the ferry pier */
    setG(8, 127, 15, 128, G.WOOD); for (let x = 8; x <= 15; x++) { wood[I(x, 127)] = 1; wood[I(x, 128)] = 1; }
    world.ferry = P({ x: 5, z: 131 });
    addTrig({ kind: 'ferry' }, 8, 127, 9, 128);
    block(16, 125, 16, 125); S(16, 125).bevel(16.05, 0, 125.1, 16.95, 2.2, 125.9, 0.1, col('#2a6aa0'), null, col('#ffffff'));
    world.spots.ferrySign = { x: 16.5, y: 2.25, z: 125.8 };
    /* an ice cream stand and a ferris wheel on the beach */
    block(18, 140, 20, 141); S(18, 140).bevel(18.1, 0, 140.1, 20.9, 1.2, 141.9, 0.15, col('#ffb3c1'), null, col('#fff4dc')); awning(18, 21, 141.9, 2.4, '#ff9ec4', '#fff4dc', 0.7); sculpture('cone', 19.5, 1.2, 141, 0.55);
    world.wheel = P({ x: 19.5, y: 7.2, z: 151.5, r: 5.6 });
    for (const dx of [-0.6, 0.6]) { S(19.5, 151).box(19.5 + dx - 0.1, 0, 150.6, 19.5 + dx + 0.1, 7.2, 151.0, col('#f4f2ec'), null, F.ALL); S(19.5, 151).quad([19.5 + dx - 3, 0, 151], [19.5 + dx - 2.6, 0, 151], [19.5 + dx + 0.1, 7.2, 151], [19.5 + dx - 0.1, 7.2, 151], [0, 0, 1], col('#f4f2ec')); S(19.5, 151).quad([19.5 + dx + 2.6, 0, 151], [19.5 + dx + 3, 0, 151], [19.5 + dx + 0.1, 7.2, 151], [19.5 + dx - 0.1, 7.2, 151], [0, 0, 1], col('#f4f2ec')); }
    block(17, 150, 22, 151);
    stairs('light', 26, 92); stairs('board', 26, 130);

    /* ================= Oak Park (across the bridge, south) ================= */
    const O = C.OLD.OAK;
    const setGS = (x0, z0, x1, z1, g) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = I(x, z); if (inMap(x, z) && roadV[i] < 0 && roadH[i] < 0) ground[i] = g; } };
    setGS(O.x0, O.z0, O.x1, O.z1, G.WALK);
    /* the bridge over the channel: an arch and railings */
    for (let z = 166; z <= 171; z++) { S(112, z).box(111.9, 0, z, 112.06, 1.0, z + 1, col('#4a7a8a'), null, F.SEEN); S(117, z).box(117.94, 0, z, 118.1, 1.0, z + 1, col('#4a7a8a'), null, F.SEEN); }
    S(112, 166).box(112, -0.6, 166, 118, 0, 172, col('#8a96a6'), S_STONE, F.S | F.W | F.E);
    for (const bx of [112.6, 117.4]) { S(bx, 168).cyl(bx, 0, 168.5, 0.08, 4.2, 0.06, 6, col('#4a7a8a')); GL(bx, 168).ball(bx, 4.3, 168.5, 0.18, LAMPC); const lp = pt(bx, 168.5); world.lamps.push(lp[0], lp[1]); }
    const onRoadX = (x) => (x >= 70 && x <= 79) || (x >= 110 && x <= 119) || (x >= 148 && x <= 157);
    for (let x = 92; x <= 110; x += 3) for (const z of [167.2, 170.4]) S(x, z).box(x, -0.5, z, x + 0.35, 3.2, z + 0.35, col('#5a6a7a'), null, F.SEEN | F.N);
    S(92, 167).box(91.6, 3.2, 166.8, 110.8, 3.6, 171.2, col('#6a7a8a'), null, F.SEEN, col('#d8d0c0'), S_STONE);
    S(92, 167).box(84, 3.2, 168.2, 91.6, 3.5, 169.8, col('#6a7a8a'));
    for (const off of [-0.6, 0.6]) S(100, 168).box(80, 3.6, 169.0 + off - 0.05, 111, 3.7, 169.0 + off + 0.05, col('#c8d0d8'), null, F.TOP | F.S);
    S(94, 167).vaultX(94, 109, 5.6, 166.8, 168.8, 6, col('#3f8a6a'), S_MET);
    for (let x = 95; x <= 108; x += 4) S(x, 167).box(x, 3.6, 167.0, x + 0.12, 5.6, 167.12, METAL, null, F.ALL);
    S(104, 171).box(103.6, 0, 171.0, 106.4, 3.4, 171.4, col('#5a6a7a'));
    { const a = pt(80, 169); world.oakTrain = { x0: a[0], x1: a[0] + 30, z: a[1], y: 3.7 }; }
    const lakeShop = (x0, x1, h) => bldg(x0, 172, x1, 180, h, { style: 4, color: pick(['#c87a5a', '#d89a6e', '#b86a4e', '#e8c898', '#a8846a']), fh: 1.4, cw: 1.375, top: 'none', roof: 'flat', awning: R() < 0.6 ? pick(['#2f7a5a', '#c43a2e', '#3d6ad0', '#e2832f']) : null });
    [[40, 47, 3], [48, 55, 4], [56, 63, 3], [64, 71, 4], [92, 101, 3], [106, 111, 4], [129, 135, 3], [136, 142, 4], [143, 149, 3], [156, 163, 4], [164, 171, 3], [172, 180, 4], [181, 189, 3]].forEach(([a, b, h]) => lakeShop(a, b, h));
    stairs('oak', 103, 172);
    for (let x = 44; x <= 188; x += 9) { if (onRoadX(x)) continue; lamp(x + 0.5, 181.6, 3.0, 'iron'); }
    /* the concrete temple */
    const CONC = col('#c8c0ae');
    bldg(80, 173, 89, 180, 6, { style: 12, color: '#c8c0ae', top: 'none', roof: 'flat', parapet: false, cornice: false, vines: false });
    S(80, 173).box(79.5, 6, 172.5, 90.5, 6.35, 181.5, sh(CONC, 0.92), S_STONE);
    S(80, 173).box(81.5, 6.35, 174.5, 88.5, 7.4, 179.5, CONC, st(12, 1, 1, 3));
    S(80, 173).box(81.0, 7.4, 174.0, 89.0, 7.7, 180.0, sh(CONC, 0.92), S_STONE);
    GL(80, 173).box(80.6, 4.3, 181.02, 89.4, 5.2, 181.06, raw('#8f5a26'), null, F.S);
    for (let k = 0; k < 4; k++) S(80, 181).box(80.6 + k * 2.6, 0, 181.0, 81.4 + k * 2.6, 4.3, 181.25, sh(CONC, 1.05), st(12, 1, 1, 7));
    setDoor(80, 173, 89, 180, 85, 181);
    /* the theatre with its marquee and tall sign */
    bldg(118, 172, 128, 180, 6, { style: 1, color: '#b8573e', fh: 1.6, cw: 1.6, top: 'none', roof: 'flat' });
    S(118, 180).bevel(119, 2.6, 180.9, 127.6, 3.6, 182.4, 0.1, col('#2c2a33'));
    GL(118, 180).box(119.1, 2.55, 182.4, 127.5, 2.62, 182.45, raw('#ffe9a0'), null, F.S | F.TOP);
    for (let x = 119.3; x < 127.5; x += 0.45) GL(x, 182).ball(x, 3.62, 182.35, 0.06, raw('#ffe9a0'), null, 1, 5, 3);
    world.spots.marquee = { x: 123.3, y: 2.65, z: 182.46, w: 8.2, h: 0.92 };
    world.spots.theatre = { x: 120.4, y: 3.8, z: 181.1, w: 1.2, h: 5.0 };
    setDoor(118, 172, 128, 180, 123, 181);
    /* houses: Prairie and Victorian, on lawns, facing south */
    setGS(O.x0, 188, O.x1, 197, G.GRASS); setGS(O.x0, 204, O.x1, 207, G.GRASS);
    const prairie = (x0, x1, big) => {
      const hx0 = x0 + 1, hx1 = x1 - 1, hz0 = 189, hz1 = big ? 194 : 193;
      const c = pick(['#e8c898', '#d8b07e', '#f0d8ae', '#c8966a']);
      bldg(hx0, hz0, hx1, hz1, 2.5, { style: 10, color: c, fh: 2.5, cw: 0.55, top: 'none', roof: 'none', parapet: false, cornice: false, vines: false });
      S(hx0, hz0).hip(hx0, hz0, hx1 + 1, hz1 + 1, 2.5, 0.55, 0.9, col('#6a5a52'), S_SHING);
      const ux0 = hx0 + 1.5, ux1 = hx1 - (big ? 2.5 : 1.5);
      S(ux0, hz0).box(ux0, 2.5, hz0 + 1, ux1, 4.6, hz1, col(c), st(10, 2.1, 0.55, R() * 9), F.SEEN);
      S(ux0, hz0).hip(ux0, hz0 + 1, ux1, hz1, 4.6, 0.5, 0.8, col('#6a5a52'), S_SHING);
      const cx = (ux0 + ux1) / 2;
      S(cx, hz0).box(cx - 0.6, 4.6, hz0 + 2.2, cx + 0.6, 5.8, hz0 + 3.2, col('#9a6a4e'), S_STONE);
      if (big) { S(hx1, hz0).cyl(hx1 - 1.2, 0, hz1 - 0.2, 1.4, 3.0, 1.4, 12, col(c), st(10, 3.0, 0.55, 2)); S(hx1, hz0).cyl(hx1 - 1.2, 3.0, hz1 - 0.2, 1.9, 3.6, 0.3, 12, col('#6a5a52'), S_SHING); }
      S(hx0, hz1).lathe(hx0 + 0.6, 0, hz1 + 1.6, [[0.25, 0], [0.3, 0.5], [0.45, 0.62], [0.42, 0.7]], 10, col('#b8ad9c'), S_STONE); bushAt(hx0 + 0.6, 0.6, hz1 + 1.6, 0.3);
      setGS(Math.round(cx), hz1 + 1, Math.round(cx), 197, G.WALK);
      for (let x = hx0; x < hx1; x += 1.5) if (Math.abs(x - cx) > 1) bush(x + 0.4, hz1 + 1.4, 0.8);
    };
    const victorian = (x0, x1) => {
      const hx0 = x0 + 1, hx1 = x1 - 1, hz0 = 189, hz1 = 193;
      const c = pick(['#7aa8d8', '#b08ad8', '#f2c85a', '#7ac89a', '#e87a6a', '#f6ead6', '#ff9ec4']);
      bldg(hx0, hz0, hx1, hz1, 4.4, { style: 11, color: c, fh: 1.5, cw: 1.2, top: 'none', roof: 'gableZ', roofTiles: '#4a4a5a', roofSt: S_SHING, cornice: false, vines: false });
      S(hx0, hz1).cyl(hx0 + 0.9, 0, hz1 + 0.6, 1.0, 5.6, 1.0, 12, col(c), st(11, 1.5, 0.7, 4)); S(hx0, hz1).cyl(hx0 + 0.9, 5.6, hz1 + 0.6, 1.2, 7.9, 0.02, 12, col('#4a4a5a'), S_SHING); S(hx0, hz1).ball(hx0 + 0.9, 7.95, hz1 + 0.6, 0.1, col('#f2c33a'), null, 1, 6, 4);
      S(hx0, hz1).box(hx0 + 2, 2.2, hz1 + 1, hx1 + 1, 2.4, hz1 + 2.2, col('#ffffff'));
      S(hx0, hz1).box(hx0 + 2, 2.4, hz1 + 1, hx1 + 1, 2.45, hz1 + 2.2, col('#4a4a5a'), S_SHING, F.TOP);
      for (let px = hx0 + 2.1; px <= hx1 + 0.9; px += 1.2) S(px, hz1).cyl(px, 0, hz1 + 2.05, 0.07, 2.2, 0.07, 6, col('#ffffff'));
      for (let px = hx0 + 2.1; px <= hx1 + 0.9; px += 0.3) S(px, hz1).box(px, 0, hz1 + 2.1, px + 0.06, 0.6, hz1 + 2.16, col('#ffffff'), null, F.SEEN);
      S(hx0, hz1).box(hx0 + 2, 0.55, hz1 + 2.1, hx1 + 1, 0.62, hz1 + 2.18, col('#ffffff'), null, F.SEEN);
      setGS(Math.round((hx0 + hx1) / 2) + 1, hz1 + 1, Math.round((hx0 + hx1) / 2) + 1, 197, G.WALK);
      for (let x = x0; x <= x1; x += 0.35) S(x, 197).box(x, 0, 196.85, x + 0.08, 0.55, 196.93, col('#ffffff'), null, F.SEEN);
      S(x0, 197).box(x0, 0.35, 196.84, x1 + 0.3, 0.42, 196.94, col('#ffffff'), null, F.SEEN);
    };
    mode = ROWS; rowX = 135;
    for (const [a, b] of [[34, 59], [100, 123]]) { let x = a; while (x <= b) { const w = Math.min(b - x + 1, ri(8, 10)); if (w >= 7) (R() < 0.55 ? prairie : victorian)(x, x + w - 1, false); x += w; } }
    victorian(66, 73); prairie(75, 85, true); world.spots.prairie = { x: 80, z: 195 }; victorian(86, 93); mode = OLD;
    /* the park and the glass conservatory, with a dome */
    bldg(163, 189, 178, 194, 2.6, { style: 2, color: '#e6f6f0', fh: 0.8, cw: 0.5, top: 'none', roof: 'none', parapet: false, cornice: false, vines: false });
    S(163, 189).vaultX(162.9, 179.1, 2.6, 188.9, 195.1, 10, col('#cfeee6'), S_GLASSR);
    S(170.5, 192).cyl(170.5, 2.6, 192, 2.6, 4.2, 2.6, 18, col('#e6f6f0'), st(2, 0.8, 0.5, 4), false);
    S(170.5, 192).dome(170.5, 4.2, 192, 2.7, col('#cfeee6'), S_GLASSR, 0.9);
    S(170.5, 192).ball(170.5, 6.75, 192, 0.18, col('#f2c33a'), S_GLOSS, 1, 6, 4);
    S(168, 195).box(168, 0, 195, 173, 3.0, 196, col('#e6f6f0'), st(2, 0.8, 0.5, 4), F.SEEN, col('#cfeee6'), S_GLASSR);
    S(168, 195).gableX(167.8, 3.0, 194.6, 173.2, 196.4, 1.2, col('#cfeee6'), S_GLASSR);
    block(168, 195, 172, 195);
    GL(170, 196).box(169.6, 0.05, 196.02, 171.4, 2.2, 196.06, raw('#8a7a3a'), null, F.S);
    world.spots.conservatory = { x: 170.5, y: 2.35, z: 196.5 };
    addTrig({ kind: 'conservatory' }, 170, 197, 171, 197); setDoor(163, 189, 178, 195, 170, 197);
    for (let x = 157; x <= 188; x += 6) { if (x > 160 && x < 181) continue; tree(x + 0.5, 191.5, 1.1); }
    flowers(164, 197, 168, 197.9); flowers(173, 197, 177, 197.9);
    for (let x = 42; x <= 188; x += 5) { if (onRoadX(x)) continue; tree(x + 0.5, 187.4, 1.0, 'elm'); tree(x + 0.5, 204.6, 1.0, R() < 0.25 ? 'gold' : 'elm'); }
    for (let x = 46; x <= 186; x += 12) { if (onRoadX(x)) continue; bench(x, 206); }

    /* ================= the middle (beside the square) ================= */
    mode = REAL;
    { const M0 = QZ; [[54, 0, 61, 5, 5, 4, '#f2c8a0', '#3d8ef0'], [63, 0, 69, 5, 6.5, 4, '#a8c4e0', null, 1], [54, 7, 60, 11, 6, 1, '#b8604a'], [62, 7, 69, 11, 4.5, 4, '#c8b8e8', '#e85a9a'], [54, 14, 61, 19, 5.5, 4, '#b8dcc8', '#e84a5f'], [63, 14, 69, 19, 7, 3, '#f0b8a0', null, 1]].forEach(([a, b, c2, d, h, s, c, aw, bill]) => bldg(a, M0 + b, c2, M0 + d, h, { style: s, color: c, roof: 'flat', full: true, awning: aw, bill, kit: s === 1 ? 'loft' : undefined })); }
    sculpture('puffer', 57.6, 6.3, QZ + 16.8, 1.0); cafe(55, QZ + 12, '#e84a5f'); cafe(59, QZ + 12, '#ffb020'); cafe(64, QZ + 12, '#3d8ef0'); cafe(67, QZ + 12, '#2fae74');
    for (let z = QZ + 2; z <= QZ + 18; z += 5) tree(92.4, z + 0.5, 0.95, z % 2 ? 'round' : 'cherry');
    mode = OLD; busStop(84, 111); busStop(121, 77); busStop(126, 111); busStop(68, 111); busStop(159, 145); busStop(30, 77);

    /* ================= street life: tape, cones, boxes, steam, posters ================= */
    { /* the boombox on its crate, by the title wall */
      mode = REAL; const bx = QX - 5.4, bz = QZ + 4.1, y = 0.5; crate(bx - 0.5, bz - 0.5, 0.5); S(bx, bz).bevel(bx - 0.44, y, bz - 0.14, bx + 0.44, y + 0.5, bz + 0.14, 0.05, raw('#2a2822'), S_GLOSS); S(bx, bz).limb([bx - 0.3, y + 0.5, bz], [bx - 0.3, y + 0.62, bz], 0.02, 0.02, METAL); S(bx, bz).limb([bx + 0.3, y + 0.5, bz], [bx + 0.3, y + 0.62, bz], 0.02, 0.02, METAL); S(bx, bz).limb([bx - 0.3, y + 0.62, bz], [bx + 0.3, y + 0.62, bz], 0.025, 0.025, METAL);
      for (const s of [-1, 1]) { S(bx, bz).torusZ(bx + s * 0.27, y + 0.24, bz + 0.15, 0.14, 0.022, 24, 6, raw('#e2832f'), S_GLOSS); S(bx, bz).ball(bx + s * 0.27, y + 0.24, bz + 0.135, 0.11, raw('#4d4a42'), null, 1, 12, 8); } S(bx, bz).box(bx - 0.1, y + 0.1, bz + 0.141, bx + 0.1, y + 0.26, bz + 0.15, raw('#6e7340'), null, F.S); GL(bx, bz).box(bx - 0.1, y + 0.34, bz + 0.141, bx + 0.1, y + 0.42, bz + 0.15, raw('#ffb04d'), null, F.S);
      block(bx - 0.5, bz - 0.5, bx - 0.5, bz + 0.3); world.spots.boombox = { x: bx, z: bz };
    }
    const wallP = (x, y, z, ww, hh, k, n) => { if (at(x, z)[2]) return; const q = P({ x, z }); x = q.x; z = q.z; world.decals.push({ x, y, z, w: ww, h: hh, k, n, r: (R() - 0.5) * 0.04 }); };
    /* TayPylon's corner is a tiny work site */
    if (C.PEOPLE) { const p = C.PYLON; [[p.x - 0.55, p.z + 0.95], [p.x + 1.45, p.z + 1.05]].forEach(([x, z]) => cone(x, z, 0.62)); }
    /* taped-off corners, and long runs of caution tape */
    mode = OLD; tape([112.4, 1.2, 74.6], [117.2, 1.15, 74.6], 0.12); [[112.6, 74.4], [114.8, 74.4], [117, 74.4]].forEach(([x, z]) => cone(x, z, 0.75));
    [[103.6, 58.4], [126.2, 53.4], [137.2, 53.6], [149.4, 65.9], [118.4, 53.8], [157, 55.4], [167.2, 55], [117.6, 95.6], [150.2, 144.8], [121.6, 154.6], [59.4, 93.6], [79.4, 77.2]].forEach(([x, z], k) => { if (k % 2) trashBags(x, z, 2 + k % 3); else { boxes(x, z); if (k % 4 === 0) trashBags(x + 0.9, z + 0.25, 2); } });
    /* steam: manholes, vents, the food stalls, the cart */
    [[56.4, 74.5], [93.5, 74.4], [114.5, 90.5], [114.5, 126.4], [56.4, 100.5], [93.4, 58.6], [152.5, 108.8], [74.5, 184.5]].forEach(([x, z]) => { PT(x, z).disc(x, 0.014, z, 0.36, 18, raw('#2f2e2a')); world.steam.push(P({ x, z, r: 0.62, hh: 2.6, n: 8, o: 0.55 })); });
    world.stalls.forEach((s) => world.steam.push({ x: s.x, z: s.z, y: 1.2, r: 0.3, hh: 1.3, n: 5, v: 0.5, o: 0.42, c: 0xffd9a8 })); if (world.cart) world.steam.push({ x: world.cart.x, z: world.cart.z, y: 1.2, r: 0.24, hh: 1.1, n: 4, v: 0.5, o: 0.4 });
    /* posters pasted on blank walls, low and slightly crooked */
    [[81.4, 0.3, 71.05], [90.1, 0.32, 71.05], [97.5, 0.3, 71.05], [98.4, 0.28, 71.05], [110.8, 0.3, 71.05], [87.7, 0.34, 116.03], [101, 0.34, 116.03], [83, 0.32, 116.03], [106, 0.32, 116.03]].forEach(([x, y, z]) => wallP(x, y, z, 0.78, 1.0, 'p'));
    for (let x = 64.6; x < 78; x += 0.98) if (R() < 0.8) wallP(x, 3.35 + R() * 0.1, 66.72, 0.72, 0.92, 'p');
    for (const [x, z, n] of [[78.6, 134.03, 0], [84, 134.03, 4], [90.5, 134.03, 7], [97.5, 134.03, 2], [104, 134.03, 9]]) wallP(x + 2, 0.4, z, 3.4, 1.7, 'g', n);

    /* ================= street furniture everywhere ================= */
    mode = REAL;
    /* lamps along the avenues */
    C.VROADS.forEach((r) => { for (let z = r.z0 + 2; z <= r.z1; z += 8) { const zz = z + 0.5; if (!solid[I(r.x, z)] && !onRoad(r.x, z)) lamp(r.x + 0.25, zz, 3.4, 'iron'); if (!solid[I(r.x + 5, z)] && !onRoad(r.x + 5, z)) lamp(r.x + 5.75, zz, 3.4, 'iron'); } });
    /* traffic lights at the big crossings, poles with wires along the cross streets */
    C.VROADS.forEach((v) => C.HROADS.forEach((h) => {
      if (h.z < v.z0 - 1 || h.z > v.z1 || v.x < h.x0 - 1 || v.x > h.x1) return;
      const a = [v.x - 0.4, h.z - 0.4], b = [v.x + 6.4, h.z + 6.4];
      if (inMap(Math.floor(a[0]), Math.floor(a[1])) && ground[I(Math.floor(a[0]), Math.floor(a[1]))] === G.WALK && !solid[I(Math.floor(a[0]), Math.floor(a[1]))]) trafficLight(a[0], a[1], 'e');
      if (inMap(Math.floor(b[0]), Math.floor(b[1])) && ground[I(Math.floor(b[0]), Math.floor(b[1]))] === G.WALK && !solid[I(Math.floor(b[0]), Math.floor(b[1]))]) trafficLight(b[0], b[1], 'w');
    }));
    C.HROADS.forEach((r) => {
      let prev = null;
      for (let x = r.x0 + 4; x <= r.x1 - 2; x += 9) {
        const z = r.z + 0.3, i = I(x, Math.floor(z)); if (!inMap(x, Math.floor(z)) || solid[i] || isRoad[i] || ground[i] !== G.WALK) { prev = null; continue; }
        const top = pole(x + 0.5, z, 5.2);
        if (prev && x - prev[0] < 12) { wire([prev[0] - 0.45, prev[1], prev[2]], [top[0] - 0.45, top[1], top[2]], 0.5); wire([prev[0] + 0.45, prev[1], prev[2]], [top[0] + 0.45, top[1], top[2]], 0.55); }
        if ((x / 9 | 0) % 3 === 0 && inMap(x, r.z + 5) && !solid[I(x, r.z + 5)]) wire([top[0], top[1], top[2]], [x + 2.5, 3.2, r.z + 5.6], 0.4);
        prev = top;
      }
    });
    /* hydrants, bins and mailboxes on corners */
    for (let k = 0; k < 160; k++) {
      const x = ri(18, W - 12), z = ri(12, H - 6), i = I(x, z);
      if (ground[i] !== G.WALK || solid[i] || trig[i] >= 0 || isRoad[i]) continue;
      const nearRoad = onRoad(x + 1, z) || onRoad(x - 1, z) || onRoad(x, z + 1) || onRoad(x, z - 1);
      if (!nearRoad) continue;
      const kind = R(); if (kind < 0.4) hydrant(x + 0.5, z + 0.5); else if (kind < 0.7) trash(x + 0.5, z + 0.5); else if (kind < 0.85) mailbox(x + 0.5, z + 0.5); else bollard(x + 0.5, z + 0.5);
      solid[i] = 1;
    }
    world.ground = ground;

    /* ---------------- water edges: quay walls on the south side of the land ---------------- */
    const QUAY = col('#9a9488'), SANDE = col('#e0c68e');
    for (let z = 0; z < H - 1; z++) for (let x = 0; x < W; x++) {
      const i = I(x, z), g = ground[i]; if (g === G.WATER) continue;
      if (ground[I(x, z + 1)] === G.WATER) A('solid', x, z).box(x, -0.55, z + 0.98, x + 1, 0, z + 1, g === G.SAND ? SANDE : QUAY, g === G.SAND ? null : S_STONE, F.S);
    }

    /* ---------------- the ground mesh, merged in runs per row ---------------- */
    for (let z = 0; z < H; z++) {
      let x = 0;
      while (x < W) {
        const g = ground[I(x, z)]; if (g === G.WATER) { x++; continue; }
        let x1 = x; while (x1 + 1 < W && ground[I(x1 + 1, z)] === g && ((x1 + 1) % 32) !== 0) x1++;
        A('ground', x, z).flat(x, z, x1 + 1, z + 1, 0, GCOL[g] || GCOL[G.WALK], [g, g === G.WOOD ? (x >= 156 || x < 16 || (x >= 152 && z >= 38 && z <= 61) ? 0 : 1) : 0, 0, 0]);
        x = x1 + 1;
      }
    }
    /* the water: one big plane under everything, with a map of how far each spot is from land */
    const dist = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) dist[i] = ground[i] === G.WATER ? 99 : 0;
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const i = I(x, z); if (!dist[i]) continue; let d = dist[i]; if (x) d = Math.min(d, dist[i - 1] + 1); if (z) d = Math.min(d, dist[i - W] + 1); if (x && z) d = Math.min(d, dist[i - W - 1] + 1.414); if (z && x < W - 1) d = Math.min(d, dist[i - W + 1] + 1.414); dist[i] = d; }
    for (let z = H - 1; z >= 0; z--) for (let x = W - 1; x >= 0; x--) { const i = I(x, z); if (!dist[i]) continue; let d = dist[i]; if (x < W - 1) d = Math.min(d, dist[i + 1] + 1); if (z < H - 1) d = Math.min(d, dist[i + W] + 1); if (x < W - 1 && z < H - 1) d = Math.min(d, dist[i + W + 1] + 1.414); if (z < H - 1 && x) d = Math.min(d, dist[i + W - 1] + 1.414); dist[i] = d; }
    const sd = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) sd[i] = Math.round(Math.min(8, dist[i]) / 8 * 255);
    const shore = new T.DataTexture(sd, W, H, T.RedFormat, T.UnsignedByteType);
    shore.magFilter = T.LinearFilter; shore.minFilter = T.LinearFilter; shore.flipY = false; shore.needsUpdate = true;
    M.water.uniforms.tShore.value = shore;
    const water = new T.Mesh(new T.PlaneGeometry(W + 400, H + 400), M.water);
    water.rotation.x = -Math.PI / 2; water.position.set(W / 2, -0.42, H / 2); water.matrixAutoUpdate = false; water.updateMatrix(); scene.add(water);
    world.water = water;

    /* wires: one set of 1-pixel lines */
    if (world.lines.length) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(world.lines, 3));
      const ln = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x23222c })); ln.matrixAutoUpdate = false; scene.add(ln); world.wireMesh = ln;
    }
    /* bulbs on the wires */
    const BULB = ['#ffc266', '#ffb04d', '#ffd9a0', '#ffc266'];
    for (let k = 0; k < world.bulbs.length; k += 4) {
      const x = world.bulbs[k], y = world.bulbs[k + 1], z = world.bulbs[k + 2], c = world.bulbs[k + 3], big = c === '#ff3a2a' || c === '#ffcf3a';
      if (big) { const lc = raw(c === '#ff3a2a' ? '#a82410' : '#b8741c'); A('solid', x, z).ball(x, y - 0.04, z, 0.13, lc, S_GLOW, 1.12, -10, -7); A('solid', x, z).cyl(x, y + 0.09, z, 0.06, y + 0.12, 0.06, 8, DARK); A('solid', x, z).cyl(x, y - 0.2, z, 0.05, y - 0.17, 0.05, 8, raw('#d9a04a')); A('solid', x, z).box(x - 0.008, y - 0.3, z, x + 0.008, y - 0.19, z + 0.01, raw('#d9a04a'), null, F.S); }
      else A('glow', x, z).ball(x, y, z, 0.06, raw(BULB[k / 4 % 4 | 0]), null, 1.15, -7, -5);
    }

    for (let k = 0; k < world.bulbs.length; k += 4) glowAt(world.bulbs[k], world.bulbs[k + 2] + 0.3, world.bulbs[k + 3] === '#ff3a2a' ? '#ff9a5a' : '#ffc080', 1.7, 0.09);
    C.U.tLight.value = LM.texture();
    world.meshes = chunks.build(scene, M, opts.shadows);
    world.walkable = (x, z) => C.isOpen(x, z) && inMap(x, z) && !solid[I(x, z)] && ground[I(x, z)] !== G.WATER;
    return world;
  };
})(window.CITY);
