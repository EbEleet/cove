/* C0VE City: the map. Tiles are 1 world unit; x runs east, z runs south (north is -z). Everything that isn't land is
   water: the bay west, the river east, the sea north and south. */
window.CITY = window.CITY || {};
(function (C) {
  'use strict';
  /* The map was drawn on a 200 x 212 grid and then pulled closer together: every block gives up a few columns and rows
     that hold nothing important. world.js still builds most districts with the drawn ("old") numbers; C.map(x, z) turns
     those into real tiles. Everything below this block, and everything in the running game, is in real tiles. */
  const OW = 200, OH = 212, rng = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
  const COLS = [['w', 0, 15], ['A', 16, 53], ['r1', 54, 59], ['B', 60, 111], ['r2', 112, 117], ['C', 118, 149], ['r3', 150, 155], ['D', 156, 189], ['e', 190, 199]];
  const ROWS = [['n0', 0, 9], ['N', 10, 35], ['h1', 36, 41], ['M', 42, 71], ['h2', 72, 77], ['S', 78, 105], ['h3', 106, 111], ['T', 112, 139], ['h4', 140, 145], ['U', 146, 165], ['ch', 166, 171], ['O', 172, 187], ['P', 188, 211]];
  const bN = [60, 61, 62, 63, 78, 79, 80, 99, 101, 104, 107, 109], bT = [60, 61, 62, 63, 64, 65, 82, 83, 101, 102, 106, 107], bO = [61, 62, 63, 66, 68, 70, 78, 91, 93, 95, 97, 99];
  const XCUT = {
    A: { M: [16, 17, 18, 19, 20, 49], ch: rng(18, 23), O: rng(18, 23), P: rng(18, 23), '*': [31, 33, 35, 43, 46, 49] },
    B: { n0: bN, N: bN, h1: bN, M: bN, h2: bN, ch: rng(62, 73), O: bO, P: bO, '*': bT },
    C: { M: [123, 124, 125, 141, 142, 143, 144, 145], O: [130, 132, 137, 139, 141, 144, 146, 148], '*': [122, 124, 133, 135, 137, 142, 145, 148] },
    D: { M: [158, 160, 162, 169, 171, 173, 178, 180], O: [158, 160, 166, 168, 174, 176, 183, 185], P: [157, 158, 159, 160, 183, 184, 185, 186], '*': [161, 163, 165, 171, 172, 180, 185, 187] }
  };
  const ZCUT = {
    N: { '*': [15, 16, 28, 34] },
    M: { A: [44, 45, 61, 64, 65, 66], B: [44, 45, 61, 62, 63, 64], C: [43, 45, 47, 49, 51, 53], D: [44, 46, 48, 50, 59, 62], e: [44, 48, 50, 54, 56, 61], '*': rng(46, 51) },
    S: { w: rng(79, 86), A: [82, 84, 86, 88, 97, 99, 101, 103], '*': [78, 79, 80, 81, 94, 102, 103, 104] },
    T: { w: rng(113, 118), A: [114, 120, 122, 129, 133, 135], B: [125, 126, 127, 130, 131, 132], C: [115, 117, 119, 130, 132, 136], D: [118, 120, 122, 130, 135, 138], '*': rng(120, 125) },
    U: { A: [153, 154], '*': [150, 163] },
    P: { '*': [188, 205, 206] }
  };
  const mx = new Int16Array(OW * OH), mz = new Int16Array(OW * OH), cut = new Uint8Array(OW * OH);
  { let nz = 0; for (const [rn, r0, r1] of ROWS) { let nx = 0, dz = 0;
      for (const [cn, c0, c1] of COLS) {
        const xc = (XCUT[cn] || {})[rn] || (XCUT[cn] || {})['*'] || []; let kx = 0;
        for (let x = c0; x <= c1; x++) { const cx = xc.includes(x), zc = (cn === 'B' && rn === 'M' && x > 96 ? [46, 48, 50, 61, 63, 65] : (ZCUT[rn] || {})[cn] || (ZCUT[rn] || {})['*'] || []); let kz = 0;
          for (let z = r0; z <= r1; z++) { const cz = zc.includes(z), i = z * OW + x; mx[i] = nx + kx; mz[i] = nz + kz; cut[i] = (cx ? 1 : 0) | (cz ? 2 : 0); if (!cz) kz++; } dz = kz; if (!cx) kx++; }
        nx += kx; }
      nz += dz; C.W = nx; } C.H = nz; }
  C.OLD = { W: OW, H: OH, mx, mz, cut, LAND: { x0: 16, z0: 10, x1: 189, z1: 165 }, OAK: { x0: 40, z0: 172, x1: 189, z1: 207 } };
  /* an old spot in real tiles; one that was cut lands on the nearest tile that's left */
  C.map = (x, z) => { let X = Math.max(0, Math.min(OW - 1, Math.floor(x))), Z = Math.max(0, Math.min(OH - 1, Math.floor(z))); const fx = x - X, fz = z - Z; let i = Z * OW + X; return [mx[i] + (cut[i] & 1 ? 0 : fx), mz[i] + (cut[i] & 2 ? 0 : fz)]; };
  const lo = (x, z) => C.map(x, z), hi = (x, z) => { while (cut[z * OW + x] & 1) x--; while (cut[z * OW + x] & 2) z--; return C.map(x, z); };
  const rect = (o) => { const a = lo(o.x0, o.z0), b = hi(o.x1, o.z1); return Object.assign({}, o, { x0: a[0], z0: a[1], x1: b[0], z1: b[1] }); };
  const spot = (o) => { const a = C.map(o.x, o.z); return Object.assign({}, o, { x: a[0], z: a[1] }); };
  C.LAND = rect(C.OLD.LAND);
  /* Oak Park: across the water to the south, reached by the east avenue's bridge and the Uptown line */
  C.OAK = rect(C.OLD.OAK);

  /* ground types */
  C.G = { WATER: 0, ROAD: 1, WALK: 2, GRASS: 3, SAND: 4, COBBLE: 5, PLAZA: 6, WOOD: 7, BALLAST: 8, LOT: 9, GRAVEL: 10, MARBLE: 11, BRICK: 12, STONE: 13 };

  /* roads: 6 tiles wide (sidewalk, 4 lanes of road, sidewalk). Vertical ones by x, horizontal ones by z */
  C.VROADS = [
    { x: 54, z0: 18, z1: 165 },          /* west avenue: The Cove | the middle */
    { x: 91, z0: 18, z1: 77 },           /* the avenue north of the square */
    { x: 112, z0: 18, z1: 207 },         /* east avenue, over the bridge to Oak Park */
    { x: 150, z0: 18, z1: 165 },         /* far east avenue (the elevated train runs above it) */
    { x: 72, z0: 172, z1: 207 },         /* Oak Park's side streets */
    { x: 150, z0: 172, z1: 207 }
  ].map((r) => ({ x: lo(r.x, r.z0)[0], z0: lo(r.x, r.z0)[1], z1: hi(r.x, r.z1)[1] }));
  C.HROADS = [
    { z: 36, x0: 16, x1: 189 },          /* North End's south edge */
    { z: 72, x0: 16, x1: 189 },          /* north of the square */
    { z: 106, x0: 25, x1: 189 },         /* south of the square, in front of the station */
    { z: 140, x0: 25, x1: 53 },          /* through The Cove */
    { z: 140, x0: 112, x1: 189 },        /* Arleston | Chinatown */
    { z: 182, x0: 40, x1: 189 },         /* Oak Park: Lake Street */
    { z: 198, x0: 40, x1: 189 }          /* Oak Park: the avenue south of the houses */
  ].map((r) => ({ z: lo(r.x0, r.z)[1], x0: lo(r.x0, r.z)[0], x1: hi(r.x1, r.z)[0] }));

  /* districts (names show on screen as you walk in) */
  C.DISTRICTS = [
    { id: 'station', name: 'Central Station', x0: 60, z0: 112, x1: 111, z1: 165 },
    { id: 'champ', name: 'Champions Row', x0: 16, z0: 42, x1: 90, z1: 71 },
    { id: 'north', name: 'North End', x0: 16, z0: 10, x1: 189, z1: 35 },
    { id: 'heard', name: 'Heardport', x0: 97, z0: 42, x1: 197, z1: 71 },
    { id: 'penton', name: 'Penton Row', x0: 118, z0: 78, x1: 189, z1: 105 },
    { id: 'arle', name: 'Arleston', x0: 118, z0: 112, x1: 189, z1: 139 },
    { id: 'china', name: 'Chinatown', x0: 118, z0: 146, x1: 189, z1: 165 },
    { id: 'cove', name: 'The Cove', x0: 0, z0: 78, x1: 53, z1: 171 },
    { id: 'oak', name: 'Oak Park', x0: 40, z0: 166, x1: 189, z1: 211 },
    { id: 'mid', name: 'Midtown', x0: 54, z0: 72, x1: 117, z1: 111 }
  ].map(rect);

  /* Cove Square: 18 x 20 tiles, small enough that the title and most of the games are on screen from where
     you start. Booths run down both sides, facing in; PolyTrack gets the first one, then left, right, left, right.
     Two more spots by the south edge open up when there are more than 10 games */
  const Q = C.SQ = { x0: 71, z0: lo(80, 78)[1], x1: 88, z1: lo(80, 106)[1] - 1, cx: 80 };
  C.DISTRICTS.unshift({ id: 'square', name: 'Cove Square', x0: Q.x0, z0: Q.z0, x1: Q.x1, z1: Q.z1 });
  C.BOOTHS = [0, 1, 2, 3, 4].flatMap((k) => [{ x: Q.x0, z: Q.z0 + 1 + k * 4, w: 2, d: 3, face: 'e' }, { x: Q.x1 - 1, z: Q.z0 + 1 + k * 4, w: 2, d: 3, face: 'w' }])
    .concat([{ x: 76, z: Q.z1 - 2, w: 3, d: 2, face: 's' }, { x: 81, z: Q.z1 - 2, w: 3, d: 2, face: 's' }]);
  C.SPAWN = { x: 80, z: Q.z0 + 4 };              /* in the square, right in front of the C0VE title */
  /* The pre-release. OPEN is the part of the map you can walk in (everything else is behind tape and coming soon signs); make it bigger, or null for
     the whole city, as more opens. BLUR: put
     everything outside it out of focus. PEOPLE: townspeople and TayPylon. SIGNS: the signpost and the arrows on the screen edge */
  C.OPEN = { x0: Q.x0, z0: Q.z0, x1: Q.x1, z1: Q.z1 }; C.BLUR = false; C.PEOPLE = false; C.SIGNS = false;
  C.isOpen = (x, z) => !C.OPEN || (x >= C.OPEN.x0 && x <= C.OPEN.x1 && z >= C.OPEN.z0 && z <= C.OPEN.z1);
  C.PYLON = { x: 77, z: Q.z0 + 4 };

  /* the subway: five lines, every one through Central Station */
  C.STATIONS = {
    central: { name: 'Central Station', x: 93, z: 124, dist: 'station' },
    champ: { name: 'Champions Row', x: 50, z: 69, dist: 'champ' },
    north: { name: 'North End', x: 100, z: 33, dist: 'north' },
    penton: { name: 'Penton Row', x: 120, z: 92, dist: 'penton' },
    heard: { name: 'Heardport', x: 120, z: 69, dist: 'heard' },
    harbour: { name: 'Heardport Harbour', x: 184, z: 69, dist: 'heard' },
    china: { name: 'Chinatown', x: 120, z: 147, dist: 'china' },
    asouth: { name: 'Arleston South', x: 158, z: 137, dist: 'arle' },
    anorth: { name: 'Arleston North', x: 158, z: 113, dist: 'arle' },
    board: { name: 'Boardwalk', x: 26, z: 131, dist: 'cove' },
    light: { name: 'Lighthouse', x: 26, z: 93, dist: 'cove' },
    oak: { name: 'Oak Park', x: 105, z: 173, dist: 'oak' }
  };
  for (const k in C.STATIONS) C.STATIONS[k] = spot(C.STATIONS[k]);
  C.LINES = [
    { id: 'uptown', name: 'Uptown', col: '#3d7be0', stops: ['oak', 'central', 'champ', 'north'] },
    { id: 'harbour', name: 'Harbour', col: '#e2832f', stops: ['central', 'penton', 'heard', 'harbour'] },
    { id: 'eastern', name: 'Eastern', col: '#2fae74', stops: ['central', 'china', 'asouth', 'anorth'] },
    { id: 'bayside', name: 'Bayside', col: '#1f3f78', stops: ['central', 'board', 'light'] },
    { id: 'circle', name: 'Circle', col: '#d4507e', loop: true, stops: ['central', 'board', 'light', 'champ', 'heard', 'penton', 'anorth', 'asouth', 'china'] }
  ];

  /* Penton Row: every store opens the Shop on its own category */
  C.STORES = [
    { id: 'cube', name: 'Cube Shop', x: 100, w: 6, k: 'icon', col: '#e2832f', sign: '#1b1d14' },
    { id: 'paint', name: 'Paint Shop', x: 106, w: 6, k: 'color', col: '#4b8df0', sign: '#f0ead4' },
    { id: 'neon', name: 'Neon Shop', x: 112, w: 6, k: 'glow', col: '#ff2e88', sign: '#0b0b10' },
    { id: 'style', name: 'Style Shop', x: 118, w: 6, k: 'frame', col: '#8a6cf0', sign: '#f0ead4' },
    { id: 'emote', name: 'Emote Studio', x: 130, w: 7, k: 'anim', col: '#3fc4b8', sign: '#1b1d14' },
    { id: 'hard', name: 'Hardware Store', x: 137, w: 7, k: 'house', col: '#e24a3b', sign: '#f0ead4' },
    { id: 'garden', name: 'Garden Centre', x: 144, w: 7, k: 'yard', col: '#7cc46b', sign: '#1b1d14' },
    { id: 'bodega', name: 'Bodega', x: 151, w: 5, k: 'deal', col: '#f2c230', sign: '#1b1d14' }
  ];

  /* the City Passport: one stamp per place */
  C.STAMPS = [
    { id: 'square', name: 'Cove Square', how: 'Play any game from a booth' },
    { id: 'station', name: 'Central Station', how: 'Check the departures board' },
    { id: 'champ', name: 'Champions Row', how: 'Look at the Hall of Fame' },
    { id: 'penton', name: 'Penton Row', how: 'Walk into any store' },
    { id: 'heard', name: 'Heardport', how: 'Sit on the harbour piers' },
    { id: 'north', name: 'North End', how: 'Walk on the north beach' },
    { id: 'arle', name: 'Arleston', how: 'Ride up to the observation deck' },
    { id: 'china', name: 'Chinatown', how: 'Sit at a food stall' },
    { id: 'cove', name: 'The Cove', how: 'Climb the lighthouse' },
    { id: 'oak', name: 'Oak Park', how: 'Visit the Conservatory' },
    { id: 'subway', name: 'Subway', how: 'Ride every line once' }
  ];

  /* people around town to talk to */
  C.NPCS = [
    { x: 95, z: 119, icon: 8, c1: '#9aa0a6', c2: '#1f2f6b', name: 'Station master', lines: ['Every line runs through here, so you never need more than one change.', 'The departures board up front shows the next train on every line.'] },
    { x: 186, z: 62, icon: 7, c1: '#3fc4b8', c2: '#f0ead4', name: 'Dock hand', lines: ['Sit on the end of a pier for a while. Best view in Heardport.', 'The Harbour line drops you right by the boats.'] },
    { x: 21, z: 120, icon: 5, c1: '#f2c230', c2: '#e24a3b', name: 'Lifeguard', lines: ['The lighthouse up the beach has the help desk.', 'That ferry? Nobody knows where it goes. It has never left the pier.'] },
    { x: 64, z: 69, icon: 1, c1: '#e8b923', c2: '#7a1f2b', name: 'Court usher', lines: ['Tourneys get played in the Court once the Compete tab opens.', 'Walk up to a statue in the Hall of Fame to see whose it is.'] },
    { x: 136, z: 91, icon: 22, c1: '#ff2e88', c2: '#00b3ff', name: 'Window shopper', lines: ['Each store opens the Shop on its own shelf.', 'The Bodega has one thing cheaper every day.'] },
    { x: 166, z: 156, icon: 31, c1: '#e24a3b', c2: '#f2c230', name: 'Stall cook', lines: ['Grab a stool. Sitting here counts for your passport.', 'The Eastern line stops at the gate.'] },
    { x: 139, z: 13, icon: 9, c1: '#f0ead4', c2: '#4b8df0', name: 'Beach walker', lines: ['The beach runs the whole north shore.', 'North End has one subway stop, on its south edge.'] },
    { x: 100, z: 198, icon: 3, c1: '#c8a046', c2: '#3f6e56', name: 'Porch sitter', lines: ['The low houses with the long, flat roofs are Prairie style. Look how far the eaves reach out.', 'The Conservatory is the glass house at the east end of the park.'] }
  ].map(spot);

  /* game info used when the city runs on its own (in C0VE the hub sends the real list) */
  C.FALLBACK_GAMES = [
    { code: 'CV-009', title: 'PolyTrack Ranked', genre: 'Time trial racing', motif: 'ridge', text: 'Race official and community tracks, then submit your best times to C0VE Ranked Racing.' },
    { code: 'CV-001', title: 'Krillion', genre: 'Daily trivia', motif: 'deep', text: 'Seven prompts a day, one answer each. The rarer your answer, the more points you score and the deeper your sub sinks.' },
    { code: 'CV-005', title: 'Hold the Lagoon', genre: 'Tower defense', motif: 'arena', text: 'Build a reef of sea creatures and stop everything heading for the lagoon.' },
    { code: 'CV-007', title: 'Puffer Party', genre: 'Party, online', motif: 'deep', text: 'Name something that fits the prompt and toss the puffer before it pops.' },
    { code: 'CV-006', title: 'Levels', genre: 'Side-scroller', motif: 'ridge', text: 'Climb fifteen basement floors to the street, one cargo lift at a time.' },
    { code: 'CV-008', title: 'BombParty', genre: 'Word party, online', motif: 'arena', text: 'Type a word with the letters on the bomb before it goes off.' },
    { code: 'CV-012', title: 'Arena', genre: 'Top-down brawler', motif: 'arena', text: 'Pick one of four fighters and win two rounds against bots.' },
    { code: 'CV-011', title: 'Chess', genre: 'Board game, online', motif: 'ridge', text: 'Rated online games, four computer levels, or two players on one Chromebook.' },
    { code: 'CV-013', title: 'WorldGuessr', genre: 'Geo guessing, online', motif: 'ridge', text: 'Drop into Street View somewhere on Earth and pin where you are.' },
    { code: 'CV-010', title: 'Aura', genre: 'Bullet dodger', motif: 'deep', text: 'Graze bullets to gather aura.' }
  ];

  /* a seeded random number generator, so the city comes out the same every time */
  C.rng = function (seed) {
    let s = (seed >>> 0) || 1;
    return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000000) / 1000000; };
  };
  C.hash = function (str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
})(window.CITY);
