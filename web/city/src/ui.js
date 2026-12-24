/* C0VE City: the HUD around the city and everything that opens on top of it */
(function (C) {
  'use strict';
  const T = THREE;
  const $ = (s) => document.querySelector(s), $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const U = C.ui = {};
  let world, open = null, posterSlot = -1, hoverEl, markerEl, lastDistrict = null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DNAME = {}; C.DISTRICTS.forEach((d) => { DNAME[d.id] = d.name; });

  /* ---------- small helpers ---------- */
  U.toast = function (msg, kind) {
    const el = document.createElement('div'); el.className = 'toast' + (kind ? ' ' + kind : ''); el.textContent = msg;
    $('#toasts').appendChild(el); setTimeout(() => el.classList.add('out'), 3200); setTimeout(() => el.remove(), 3700);
  };
  function log(text, who) {
    const li = document.createElement('li'); li.className = 'sys'; li.innerHTML = (who ? '<b>' + esc(who) + '</b> ' : '') + esc(text);
    logEl(li);
  }
  /* new lines fade after a while; clicking into the chat box brings the last 40 back */
  function logEl(li) { const ol = $('#chatLog'); ol.appendChild(li); while (ol.children.length > 40) ol.firstChild.remove(); ol.scrollTop = 1e6; setTimeout(() => li.classList.add('old'), 14000); }
  U.log = log; U.logEl = logEl; U.covered = () => !!open || C.inDeck();
  const project = (x, y, z) => C.toScreen(x, y, z);
  U.project = project;

  /* ---------- open / close: one thing on top at a time ---------- */
  function show(id) { if (open && open !== id) hide(open); open = id; const el = $('#' + id); el.hidden = false; requestAnimationFrame(() => el.classList.add('in')); const f = el.querySelector('[data-focus]') || el.querySelector('button'); if (f) setTimeout(() => f.focus({ preventScroll: true }), 30); }
  function hide(id) { const el = $('#' + (id || open)); if (!el) return; el.classList.remove('in'); const was = id || open; setTimeout(() => { if (open !== was) el.hidden = true; }, reduce ? 0 : 220); if (!id || id === open) open = null; if (was === 'poster') posterSlot = -1; C.renderer.domElement.focus && C.renderer.domElement.focus(); }
  U.blocking = () => !!open || C.inDeck() && false;
  U.posterOpen = () => open === 'poster';
  U.bigPoster = () => open === 'poster' && posterFull;
  U.close = () => { if (open) hide(open); };

  /* ---------- the HUD ---------- */
  function renderMe() {
    const m = C.B.me();
    const pct = m.need ? Math.round(100 * (m.have || 0) / m.need) : 0;
    $('#meB').innerHTML = '<span class="me-ic" style="--k1:' + esc(m.c1 || '#f0ead4') + '">' + (C.B.icon(m.icon || 0, m.c1, m.c2) || '') + '</span><span class="me-t"><b>' + esc(m.tag || 'Guest') + '</b><span class="me-lv">LV ' + (m.lv || 1) + '<i style="--p:' + pct + '%"></i></span></span><span class="me-c" title="Coins">' + (m.coins || 0).toLocaleString() + '</span>';
    $('#guestChip').hidden = !!m.signedIn;
  }
  let lookKey = '';
  U.refreshMe = () => { renderMe(); try { const m = C.B.me(), k = [m.icon, m.c1, m.c2].join(); if (k !== lookKey) { if (lookKey) { C.avatar.setLook(m); if (C.net) C.net.relook(); } lookKey = k; } $('#meTag').textContent = m.tag || 'You'; } catch (e) {} };
  function renderToday() {
    const gs = C.B.games(), g = gs.find((x) => x.code === C.B.gotd());
    $('#todayB').innerHTML = '<h2>Today</h2>' + (g ? '<p class="td-g"><span>Game of the day</span><b>' + esc(g.title) + '</b><em>2x XP today</em></p><button type="button" class="btn sm" data-walk="gotd">Walk to its booth</button>' : '<p>No game of the day yet.</p>') + (C.OPEN ? '<p class="td-q">More of the city opens soon.</p>' : '<p class="td-q">Fill your City Passport: ' + stampCount() + ' of ' + C.STAMPS.length + ' stamps.</p>');
    const key = 'cove-city-today', d = new Date().toDateString(); let seen = ''; try { seen = localStorage.getItem(key); } catch (e) {}
    $('#today').classList.toggle('folded', true);
    try { localStorage.setItem(key, d); } catch (e) {}
  }
  U.renderToday = renderToday;

  /* ---------- district names ---------- */
  U.district = function (id) {
    if (id === lastDistrict) return; lastDistrict = id;
    if (!DNAME[id] || id === 'mid') return;
    const el = $('#dist'); el.textContent = DNAME[id]; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
    const first = 'city:seen:' + id;
    if (!C.B.flag(first)) { C.B.flag(first, 1); const tip = TIPS[id]; if (tip && C.B.flag('city:tour')) setTimeout(() => U.pylonSay(tip, 7), 600); }
  };
  const TIPS = {
    champ: 'Champions Row: statues of every board\'s #1, the Court for tourneys, and the scoreboard wall.',
    penton: 'Penton Row: every store opens the Shop on its own shelf.',
    heard: 'Heardport: sit on a pier at the harbour for your passport.',
    north: 'North End: walk on the beach for your passport stamp.',
    arle: 'Arleston: the tallest tower has an observation deck. Walk in its door.',
    china: 'Chinatown: grab a stool at a food stall.',
    cove: 'The Cove: the lighthouse at the end of the jetty has the help desk.',
    station: 'Central Station: every subway line starts here.',
    oak: 'Oak Park: Prairie houses, Lake Street and the Conservatory in the park.'
  };

  /* ---------- the live feed (top centre) ---------- */
  const feedQ = []; let feedBusy = false, feedSeen = new Set();
  function feedPush(text) { if (!C.settings.feed) return; feedQ.push(text); if (!feedBusy) feedNext(); }
  function feedNext() {
    const t = feedQ.shift(); if (!t) { feedBusy = false; return; } feedBusy = true;
    const el = $('#feed'); el.textContent = t; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
    setTimeout(() => el.classList.remove('in'), 4000); setTimeout(feedNext, 10000);
  }
  U.feed = feedPush;
  async function pollFeed() {
    try {
      const items = await C.B.feed();
      const fresh = (items || []).filter((x) => x && x.id && !feedSeen.has(x.id));
      fresh.forEach((x) => feedSeen.add(x.id));
      if (pollFeed.started) fresh.slice(0, 3).reverse().forEach((x) => feedPush(x.text));
      C.actors.bigLines = (items || []).slice(0, 4).map((x) => x.short || x.text);
      pollFeed.started = true;
    } catch (e) {}
    setTimeout(pollFeed, 60000);
  }

  /* ---------- the poster that grows out of a booth ---------- */
  let posterFull = false;
  U.openPoster = function (slot, fromMat) {
    const b = world.booths[slot]; if (!b) return;
    const g = b.game; if (C.sound) C.sound.paper();
    posterSlot = slot;
    const el = $('#poster');
    if (!g) {
      el.innerHTML = '<div class="pp-paper empty"><div class="pp-tape"></div><h2>Coming soon</h2><p>This booth waits behind caution tape until a new game arrives.</p><button type="button" class="btn ghost" data-close>Close</button></div>';
    } else {
      const best = C.B.best(g.code), gotd = g.code === C.B.gotd();
      el.innerHTML = '<div class="pp-paper"><span class="pp-tape l"></span><span class="pp-tape r"></span>' +
        '<header class="pp-h"><span class="pp-cv">' + esc(g.code) + '</span><span class="pp-genre">' + esc(g.genre || '') + '</span></header>' +
        '<div class="pp-art">' + (g.shot ? '<img src="' + esc(g.shot) + '" alt="">' : '<div class="pp-motif ' + esc(g.motif || '') + '"></div>') + (gotd ? '<span class="pp-stk">2x XP today</span>' : '') + '</div>' +
        '<h2 class="pp-t" id="ppT">' + esc(g.title) + '</h2>' +
        '<p class="pp-d">' + esc(g.text || '') + '</p>' +
        '<div class="pp-row">' +
          '<button type="button" class="btn big" data-play="' + esc(g.code) + '" data-focus>Play</button>' +
          '<div class="pp-best">' + (best && best.v != null ? '<span>Your best</span><b>' + esc(String(best.v)) + (best.unit ? ' ' + esc(best.unit) : '') + '</b>' + (best.rank ? '<em>#' + esc(String(best.rank)) + ' on the board</em>' : '') : '<span>Your best</span><b>Not played yet</b>') + '</div>' +
        '</div>' +
        '<div class="pp-more"><button type="button" class="chip" data-chal>Challenge a friend</button><button type="button" class="chip" data-boards>See the board</button><button type="button" class="chip" data-close>Close <kbd>Esc</kbd></button></div>' +
      '</div>';
    }
    const p = project(b.mesh.position.x, b.mesh.position.y, b.mesh.position.z), box = $('#view').getBoundingClientRect();
    el.style.setProperty('--ox', ((p.x / box.width) * 100).toFixed(1) + '%'); el.style.setProperty('--oy', ((p.y / box.height) * 100).toFixed(1) + '%');
    posterFull = false; show('poster'); setTimeout(() => { if (open === 'poster') posterFull = true; }, 420);
    U.tourEvent('poster');
  };
  function posterClick(e) {
    const pl = e.target.closest('[data-play]');
    if (pl) { C.stamp('square'); hide('poster'); C.B.open(pl.dataset.play); return; }
    if (e.target.closest('[data-chal]')) { const g = $('#poster [data-play]'); hide('poster'); C.B.challenge(g ? g.dataset.play : ''); return; }
    if (e.target.closest('[data-boards]')) { hide('poster'); C.B.nav('boards'); return; }
    if (e.target.closest('[data-close]') || e.target === $('#poster')) hide('poster');
  }

  /* ---------- simple panels (stores, the Court, the lighthouse, lobbies...) ---------- */
  function panel(title, body, actions) {
    $('#panel').innerHTML = '<div class="pn-card"><h2 id="pnT">' + esc(title) + '</h2>' + body + '<div class="pn-a">' + (actions || '') + '<button type="button" class="btn ghost" data-close data-focus>Close</button></div></div>';
    show('panel');
  }
  U.panel = panel;

  /* ---------- the subway map and the ride ---------- */
  let rideFrom = null;
  U.openSubway = function (from) {
    rideFrom = from;
    const lines = C.LINES.map((ln) => '<li class="sb-line" style="--c:' + ln.col + '"><b>' + esc(ln.name) + (ln.loop ? ' <em>loop</em>' : '') + '</b><ol>' + ln.stops.map((s) => '<li><button type="button" class="sb-stop' + (s === from ? ' here' : '') + '" data-go="' + s + '"' + (s === from ? ' disabled' : '') + '>' + esc(C.STATIONS[s].name) + (s === from ? ' <em>you</em>' : '') + '</button></li>').join('') + '</ol></li>').join('');
    $('#subway').innerHTML = '<div class="sb-card"><header><h2 id="sbT">Subway</h2><p>You\'re at <b>' + esc(C.STATIONS[from].name) + '</b>. Pick a stop.</p></header><ul class="sb-lines">' + lines + '</ul>' +
      '<div class="pn-a"><button type="button" class="chip" data-home>Your house</button><button type="button" class="btn ghost" data-close>Stay here</button></div></div>';
    show('subway');
  };
  function route(a, b) {
    const on = (s) => C.LINES.filter((l) => l.stops.includes(s));
    for (const l of on(a)) if (l.stops.includes(b)) return [{ line: l, from: a, to: b }];
    const la = on(a)[0], lb = on(b)[0];
    return [{ line: la, from: a, to: 'central' }, { line: lb, from: 'central', to: b }];
  }
  function stopsBetween(l, a, b) {
    const i = l.stops.indexOf(a), j = l.stops.indexOf(b); if (i < 0 || j < 0) return 1;
    let d = Math.abs(i - j); if (l.loop) d = Math.min(d, l.stops.length - d); return Math.max(1, d);
  }
  function ride(to) {
    if (C.sound) C.sound.doors();
    const legs = route(rideFrom, to); hide('subway');
    const doors = $('#doors'); doors.hidden = false; doors.classList.remove('open'); void doors.offsetWidth; doors.classList.add('shut');
    const info = $('#rideInfo');
    let ms = 700;
    legs.forEach((leg, k) => {
      const n = stopsBetween(leg.line, leg.from, leg.to);
      setTimeout(() => { info.innerHTML = '<span class="ri-dot" style="--c:' + leg.line.col + '"></span><b>' + esc(leg.line.name) + ' line</b> to <b>' + esc(C.STATIONS[leg.to].name) + '</b>' + (legs.length > 1 && k === 0 ? '<em>change at Central Station</em>' : ''); info.classList.add('in'); }, ms);
      ms += Math.min(3600, 900 * n) + (k < legs.length - 1 ? 500 : 0);
      ridden(leg.line.id);
    });
    setTimeout(() => {
      info.classList.remove('in');
      const st = world.stations[to], x = to === 'central' ? 93 : st.x - 1, z = to === 'central' ? 127 : st.z + 1;
      const p = world.walkable(x, z) ? { x, z } : C.nearestWalk(x, z);
      C.teleport(p.x, p.z); doors.classList.remove('shut'); doors.classList.add('open');
      setTimeout(() => { doors.hidden = true; }, 700);
      U.district(world.distAt(p.x, p.z));
    }, ms + 300);
  }
  function ridden(id) {
    const got = new Set(C.local.lines || []); got.add(id); C.local.lines = Array.from(got); C.saveLocal();
    if (C.LINES.every((l) => got.has(l.id))) C.stamp('subway');
  }

  /* ---------- the city map ---------- */
  let mapCv = null;
  function drawMap() {
    const W = C.W, H = C.H, s = 4, cv = mapCv || (mapCv = document.createElement('canvas')); cv.width = W * s; cv.height = H * s;
    const g = cv.getContext('2d'), G = C.G;
    const pal = { 0: '#1d3a44', 1: '#3a3b3d', 2: '#8e8a82', 3: '#4d6a33', 4: '#d2b98a', 5: '#71675c', 6: '#a49c8d', 7: '#7d5838', 8: '#5a5049', 9: '#3b3a36', 10: '#a08f74', 11: '#cdc4b2', 12: '#8d4b39', 13: '#80796d' };
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const i = world.I(x, z); g.fillStyle = world.solid[i] && world.ground[i] !== G.WATER ? '#2a2724' : pal[world.ground[i]] || '#000'; g.fillRect(x * s, z * s, s, s); }
    C.DISTRICTS.forEach((d) => { if (d.id === 'mid') return; g.font = '600 22px ' + C.actors.FONT; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.75)'; const x = (d.x0 + d.x1 + 1) / 2 * s, z = (d.z0 + d.z1 + 1) / 2 * s; g.strokeText(d.name, x, z); g.fillStyle = '#f0ead4'; g.fillText(d.name, x, z); });
    Object.keys(world.stations).forEach((k) => { if (k === 'central') return; const st = world.stations[k]; g.fillStyle = '#f0ead4'; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.arc(st.x * s, st.z * s, 7, 0, 7); g.fill(); g.stroke(); });
    return cv;
  }
  U.openMap = function () {
    if (!mapCv) drawMap();
    $('#cmap').innerHTML = '<div class="mp-card"><header><h2 id="mpT">C0VE City</h2><p>Click anywhere to walk there. Dots are subway stops.</p></header><div class="mp-wrap"><canvas id="mapC" width="' + mapCv.width + '" height="' + mapCv.height + '"></canvas><span class="mp-me" id="mapMe"></span></div><div class="pn-a"><button type="button" class="btn ghost" data-close>Close <kbd>M</kbd></button></div></div>';
    $('#mapC').getContext('2d').drawImage(mapCv, 0, 0);
    const me = $('#mapMe'); me.style.left = ((C.me.x + 0.5) / C.W * 100) + '%'; me.style.top = ((C.me.z + 0.5) / C.H * 100) + '%';
    $('#mapC').addEventListener('click', (e) => { const r = e.target.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * C.W), z = Math.floor((e.clientY - r.top) / r.height * C.H); hide('cmap'); if (!C.walkTo(x, z)) U.toast('You can\'t walk there.'); });
    show('cmap');
  };

  /* ---------- the passport ---------- */
  function stampCount() { return C.STAMPS.filter((s) => C.B.flag('city:stamp:' + s.id)).length; }
  U.openPass = function () {
    const n = stampCount();
    $('#pass').innerHTML = '<div class="ps-card"><header><h2 id="psT">City Passport</h2><p>' + n + ' of ' + C.STAMPS.length + ' stamps. Each one is worth 10 XP; a full passport adds a sticker and 100 coins.</p></header><ol class="ps-grid">' +
      C.STAMPS.map((s, k) => { const got = C.B.flag('city:stamp:' + s.id); return '<li class="ps-s' + (got ? ' got' : '') + '" style="--r:' + ((k * 37) % 13 - 6) + 'deg"><span class="ps-ring">' + esc(s.name) + '</span><small>' + esc(s.how) + '</small></li>'; }).join('') +
      '</ol><div class="pn-a"><button type="button" class="btn ghost" data-close>Close <kbd>P</kbd></button></div></div>';
    show('pass');
  };
  C.stamp = function (id) {
    if (C.OPEN) return;   /* the passport starts when the rest of the city opens */
    if (C.B.flag('city:stamp:' + id)) return; if (C.sound) C.sound.stamp();
    C.B.flag('city:stamp:' + id, 1); C.B.xp(10);
    const s = C.STAMPS.find((x) => x.id === id);
    const el = $('#stampFx'); el.innerHTML = '<span>' + esc(s ? s.name : id) + '</span>'; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
    log('Passport stamp: ' + (s ? s.name : id) + ' (+10 XP)', 'C0VE');
    if (stampCount() === C.STAMPS.length) { C.B.coins(100); setTimeout(() => U.toast('Full passport: +100 coins and a sticker', 'big'), 1600); }
    renderToday(); setTimeout(renderMe, 400);
  };

  /* ---------- emotes ---------- */
  const EMOTES = [['wave', 'Wave'], ['sit', 'Sit'], ['dance', 'Dance'], ['jump', 'Jump'], ['cheer', 'Cheer'], ['laugh', 'Laugh'], ['think', 'Think'], ['heart', 'Heart']];
  U.openEmotes = function () {
    $('#emo').innerHTML = '<div class="em-wheel">' + EMOTES.map(([id, n], k) => '<button type="button" data-emote="' + id + '" style="--a:' + (k * 45 - 90) + 'deg"><span>' + n + '</span><kbd>' + (k + 1) + '</kbd></button>').join('') + '<button type="button" class="em-x" data-close aria-label="Close">E</button></div>';
    show('emo');
  };
  U.EMOTE_SAY = { wave: 'Hey!', cheer: 'Let\'s go!', laugh: 'Haha', think: 'Hmm…', heart: '<3' };
  function emote(id) {
    hide('emo');
    if (id === 'sit') {
      const x = Math.round(C.me.x), z = Math.round(C.me.z);
      for (let r = 0; r <= 2; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const i = world.I(x + dx, z + dz); if (world.seat[i] && world.walkable(x + dx, z + dz)) { C.walkTo(x + dx, z + dz, () => { C.me.sit = true; C.onSit(world.seat[i], x + dx, z + dz); }); return; } }
      C.me.sit = true; return;
    }
    C.me.emote = id; C.me.et = 0; C.me.sit = false;
    const label = U.EMOTE_SAY[id];
    if (label) U.bubble({ me: true }, null, label, 2.2);
  }

  /* ---------- speech bubbles and name tags (HTML over the canvas) ---------- */
  const bubbles = [];
  U.bubble = function (who, name, text, secs) {
    bubbles.forEach((b) => { if (b.who === who) b.t = 0; });
    const el = document.createElement('div'); el.className = 'bub'; el.innerHTML = (name ? '<b>' + esc(name) + '</b>' : '') + esc(text);
    $('#tags').appendChild(el); bubbles.push({ who, el, t: secs || 4 });
  };
  function whereOf(who) {
    if (who.me) return [C.me.x + 0.5, C.me.y + 1.05, C.me.z + 0.5];
    if (who.isPylon) return [who.x + 0.5, 1.4, who.z + 0.5];
    return [who.x + 0.5, (who.y || 0) + 1.05, who.z + 0.5];
  }

  /* ---------- TayPylon and the tour ---------- */
  let tour = 0;   /* 0 off, 1 walk, 2 poster, 3 tag, 4 done */
  U.pylonSay = (text, secs) => !C.actors.pylon ? U.toast(text) : U.bubble(C.actors.pylon, 'TayPylon', text, secs || 6);
  U.pylonTalk = function () {
    if (tour && tour < 4) { tourPrompt(); return; }
    const lines = ['Press M for the map. Every place in the city is on it.', 'Walk into a booth and its poster opens.', 'The subway gets you anywhere. Every line runs through Central Station.', 'Your City Passport is under P. Stamps are worth XP.'];
    U.pylonSay(lines[(U.pylonTalk.n = (U.pylonTalk.n || 0) + 1) % lines.length]);
  };
  function tourPrompt() {
    const steps = { 1: (C.PEOPLE ? 'Hi, I\'m TayPylon. ' : '') + (matchMedia('(pointer:coarse)').matches ? 'Drag anywhere to walk, or tap a spot.' : 'Walk with WASD, or hold the mouse where you want to go.'), 2: 'The games are the booths on both sides. Walk into one to open it. The glowing one is today\'s game of the day.', 3: '' };
    if (tour === 3) {
      const m = C.B.me();
      if (m.signedIn && m.tag) { U.pylonSay('Looking good, ' + m.tag + '. Your name shows over your head. Explore, and fill your passport!', 7); endTour(); return; }
      if (C.actors.pylon) U.pylonSay('Last step: make an account so your name shows up in the city.', 9);
      $('#tourBar').innerHTML = '<span>' + (C.actors.pylon ? 'Step 3 of 3' : 'Last step: make an account so your name shows up in the city.') + '</span><button type="button" class="btn sm" data-signin>Make an account</button><button type="button" class="chip" data-tskip>Skip</button>'; return;
    }
    if (C.actors.pylon) U.pylonSay(steps[tour], 9);
    $('#tourBar').innerHTML = '<span>' + (C.actors.pylon ? 'Step ' + tour + ' of 3' : steps[tour]) + '</span><button type="button" class="chip" data-tskip>Skip the tour</button>';
  }
  function startTour() { tour = 1; $('#tourBar').hidden = false; setTimeout(tourPrompt, 1400); }
  function endTour() { tour = 4; C.B.flag('city:tour', 1); $('#tourBar').hidden = true; }
  U.tourEvent = function (ev) {
    if (!tour || tour >= 4) return;
    if (tour === 1 && ev === 'walked') { tour = 2; tourPrompt(); }
    else if (tour === 2 && ev === 'poster') { tour = 3; setTimeout(tourPrompt, 600); }
  };
  U.replayTour = () => { C.B.flag('city:tour', 0); hide(); startTour(); };

  /* ---------- the observation deck ---------- */
  U.deck = (on) => { $('#deckN').hidden = !on; if (on) U.toast('Observation deck: the whole city. Click or press Esc to come down.'); };

  /* ---------- the menu, help and settings ---------- */
  U.openMenu = function () {
    const s = C.settings, q = s.q;
    $('#menu').innerHTML = '<div class="pn-card mn"><h2 id="mnT">C0VE City</h2>' +
      '<div class="mn-row"><span>Graphics</span><div class="seg">' + ['auto', 'high', 'medium', 'low'].map((k) => '<button type="button" data-q="' + k + '" aria-pressed="' + (q === k) + '">' + k[0].toUpperCase() + k.slice(1) + '</button>').join('') + '</div></div>' +
      '<div class="mn-row"><span>Time of day</span><div class="seg">' + [['day', 'Day'], ['evening', 'Golden hour'], ['night', 'Night'], ['real', 'Real time']].map(([k, n]) => '<button type="button" data-tod="' + k + '" aria-pressed="' + (s.tod === k) + '">' + n + '</button>').join('') + '</div></div>' +
      '<label class="mn-row"><span>City sounds</span><input type="checkbox" data-set="sound"' + (s.sound !== false ? ' checked' : '') + '></label>' +
      '<label class="mn-row"><span>Open posters when I stop at a booth</span><input type="checkbox" data-set="auto"' + (s.auto ? ' checked' : '') + '></label>' +
      '<label class="mn-row"><span>Live feed pop-ups</span><input type="checkbox" data-set="feed"' + (s.feed ? ' checked' : '') + '></label>' +
      '<div class="mn-btns"><button type="button" class="chip" data-tour>Replay the tour</button><button type="button" class="chip" data-help>Keys and help</button><button type="button" class="chip" data-classic>Classic view</button></div>' +
      '<p class="mn-note">' + (C.fps ? Math.round(C.fps) + ' fps · ' : '') + 'graphics: ' + C.quality() + '</p>' +
      '<div class="pn-a"><button type="button" class="btn ghost" data-close>Close</button></div></div>';
    show('menu');
  };
  U.openHelp = function () {
    panel('Keys and help', '<dl class="keys"><dt>Click or tap</dt><dd>Walk there</dd><dt>WASD or arrows</dt><dd>Walk</dd><dt>Hold and drag</dt><dd>Walk that way (far out to run)</dd><dt>Shift</dt><dd>Run</dd><dt>Scroll or pinch</dt><dd>Zoom</dd><dt>Space</dt><dd>Open the booth or door you\'re at, or dap up whoever is next to you</dd><dt>Enter</dt><dd>Say something to everyone in the lobby</dd><dt>T</dt><dd>Tag the ground with your name</dd><dt>E</dt><dd>Emotes (1 to 8 pick one)</dd>' + (C.OPEN ? '' : '<dt>M</dt><dd>City map</dd><dt>P</dt><dd>City Passport</dd>') + '<dt>Esc</dt><dd>Close what\'s open</dd><dt>?</dt><dd>This list</dd></dl>' +
      '<p class="pn-p">Be kind, keep personal info to yourself, and report anyone who isn\'t. Reports go to the C0VE admins.</p>',
      '<button type="button" class="chip" data-about>About C0VE</button>');
  };

  /* ---------- the key handler (main.js asks first) ---------- */
  U.talkNear = function () { let b = null, bd = 2.4; C.actors.npcs.concat(C.actors.pylon ? [C.actors.pylon] : []).forEach((o) => { const d = Math.hypot(o.x - C.me.x, o.z - C.me.z); if (d < bd) { bd = d; b = o; } }); if (!b) return false; C.me.dir = Math.atan2(b.x - C.me.x, b.z - C.me.z); C.me.still = 0; C.actors.talk(b); return true; };
  U.key = function (e) {
    if (e.key === ' ' && !open) { if (!useNow()) U.talkNear(); return true; }
    const k = e.key;
    if (k === 'Escape') { if (C.inDeck()) { C.leaveDeck(); return true; } if (open) { hide(open); return true; } return false; }
    if (open === 'emo' && /^[1-8]$/.test(k)) { emote(EMOTES[+k - 1][0]); return true; }
    if (open && open !== 'emo' && !/^[emp?]$/i.test(k)) return false;
    const l = k.toLowerCase();
    if (l === 'e') { open === 'emo' ? hide('emo') : U.openEmotes(); return true; }
    if (C.OPEN && (l === 'm' || l === 'p')) return true;
    if (l === 'm') { open === 'cmap' ? hide('cmap') : U.openMap(); return true; }
    if (l === 'p') { open === 'pass' ? hide('pass') : U.openPass(); return true; }
    if (k === '?') { U.openHelp(); return true; }
    if (k === 'Enter' && !open) { if ($('#chatIn').disabled) U.toast(C.B.me().signedIn ? 'Still walking in…' : 'Make an account to talk in the city.'); else $('#chatIn').focus(); return true; }
    if (l === 't' && !open) { C.net.tag(); return true; }
    if (l === 'f' && !open) { C.B.nav('online'); return true; }
    return false;
  };

  /* ---------- what you can use from where you stand: a button over the bottom row, and Space ---------- */
  let use = null;
  const USES = { booth: (t) => { const b = world.booths[t.slot]; return b && b.game ? 'Play ' + b.game.title : null; }, store: (t) => { const s = C.STORES.find((x) => x.id === t.store); return s ? 'Open the ' + s.name : null; }, subway: () => 'Take the subway', boards: () => 'See the leaderboards', court: () => 'Look at the Court', deck: () => 'Go up to the deck', gates: () => 'Lobbies', cork: () => 'Read the corkboard', dap: (t) => 'Dap up ' + t.who.g };
  function useHint() {
    let b = null, bd = 1.9; const mx = Math.round(C.me.x), mz = Math.round(C.me.z);
    if (!open && !C.inDeck()) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const x = mx + dx, z = mz + dz; if (x < 0 || z < 0 || x >= C.W || z >= C.H) continue; const t = world.trig[world.I(x, z)]; if (t < 0) continue; const tr = world.triggers[t], f = USES[tr.kind], d = Math.hypot(x - C.me.x, z - C.me.z); if (f && d < bd) { bd = d; b = tr; } }
    if (!b && !open && !C.inDeck() && C.net) { const p = C.net.near(); if (p) b = p.use || (p.use = { kind: 'dap', who: p }); }
    if (b !== use) { use = b; const el = $('#useB'), tx = b && USES[b.kind](b); el.hidden = !tx; if (tx) el.innerHTML = esc(tx) + ' <kbd>Space</kbd>'; else use = null; }
  }
  function useNow() { if (!use) return false; const t = use; if (t.kind === 'dap') { C.net.dap(t.who); return true; } if (t.kind === 'booth') { C.me.matDone = true; U.openPoster(t.slot, true); } else C.onTrigger(t, true, Math.round(C.me.x), Math.round(C.me.z)); return true; }

  /* ---------- signs to the main places, on the edge of the screen ---------- */
  let WAYS = null; const wayBox = () => $('#ways');
  function initWays() {
    const st = (id) => { const s = C.STATIONS[id]; return s; }, sb = world.triggers.find((t) => t.kind === 'boards'), store = world.stores[0];
    WAYS = [
      { name: 'Games', x: C.SQ.cx, z: C.SQ.z0 + 9, r: 13 },
      { name: 'Shops', x: 101, z: C.STATIONS.penton.z, r: 9, east: true },
      { name: 'Subway', x: st('central').x, z: st('central').z - 1, r: 6, near: true },
      { name: 'Leaderboards', x: 57, z: C.map(70, 68)[1], r: 11 },
      { name: 'Beach', x: 23, z: C.SQ.z0 + 12, r: 8 },
      { name: 'Chinatown', x: 104, z: C.map(130, 156)[1], r: 9, quiet: true }
    ].map((w) => { const el = document.createElement('button'); el.type = 'button'; el.className = 'way'; el.innerHTML = '<i></i>' + esc(w.name); el.addEventListener('click', () => { const p = C.nearestWalk(Math.round(w.tx || w.x), Math.round(w.tz || w.z)); if (p && !C.walkTo(p.x, p.z)) U.toast('You can\'t walk there from here. Try the subway.'); }); wayBox().appendChild(el); w.el = el; w.w = 0; return w; });
    U.goTo = (n) => { const w = WAYS.find((q) => q.name === n); if (w) w.el.click(); };
  }
  function ways() {
    if (!WAYS) initWays(); const vw = innerWidth, vh = innerHeight, busy = !!open || C.inDeck() || !!document.querySelector('.ride:not([hidden])'); wayBox().classList.toggle('busy', busy); if (busy) return;
    /* the subway sign points at the closest station */
    const sw = WAYS[2]; let bd = 1e9; for (const k in C.STATIONS) { const s = C.STATIONS[k], d = Math.hypot(s.x - C.me.x, s.z - C.me.z) - (k === 'central' ? 14 : 0); if (d < bd) { bd = d; sw.x = s.x; sw.z = s.z; } }
    /* the signpost already says all this while it's in view */
    const sp = world.spots.signpost, post = sp && Math.hypot(sp.x - C.me.x, sp.z - C.me.z) < 8.5;
    const L = 12, Tt = 62, Rr = vw - 12, B = vh - 112, me = C.toScreen(C.me.x + 0.5, 0.5, C.me.z + 0.5), put = [];
    for (const w of WAYS) {
      if (!w.w) w.w = w.el.offsetWidth; const d = Math.hypot(w.x - C.me.x, w.z - C.me.z), here = d < w.r || w.quiet || post || (w.east && lastDistrict === 'penton'); w.el.classList.toggle('here', here); if (here) continue;
      const q = C.toScreen(w.x + 0.5, 0.5, w.z + 0.5); let dx = q.x - me.x, dy = q.y - me.y; const hw = w.w / 2, x0 = L + hw, x1 = Rr - hw, y0 = Tt + 17, y1 = B - 17; let k = 1;
      if (dx > 0) k = Math.min(k, (x1 - me.x) / dx); if (dx < 0) k = Math.min(k, (x0 - me.x) / dx); if (dy > 0) k = Math.min(k, (y1 - me.y) / dy); if (dy < 0) k = Math.min(k, (y0 - me.y) / dy); k = Math.max(0, k);
      put.push({ w, x: me.x + dx * k, y: me.y + dy * k, a: Math.atan2(dy, dx), hw });
    }
    /* keep them off each other and off the HUD's corners */
    for (let n = 0; n < 6; n++) for (let i = 0; i < put.length; i++) for (let j = i + 1; j < put.length; j++) { const a = put[i], b = put[j], ox = a.hw + b.hw + 8 - Math.abs(a.x - b.x), oy = 42 - Math.abs(a.y - b.y); if (ox > 0 && oy > 0) { const side = a.x < L + a.hw + 4 || a.x > Rr - a.hw - 4; if (side) { const s = (a.y <= b.y ? -1 : 1) * oy / 2; a.y += s; b.y -= s; } else { const s = (a.x <= b.x ? -1 : 1) * ox / 2; a.x += s; b.x -= s; } } }
    for (const p of put) { const w = p.w; p.x = Math.max(L + p.hw, Math.min(Rr - p.hw, p.x)); p.y = Math.max(Tt + 17, Math.min(B - 17, p.y)); w.px = w.px == null ? p.x : w.px + (p.x - w.px) * 0.25; w.py = w.py == null ? p.y : w.py + (p.y - w.py) * 0.25; w.el.style.transform = 'translate(' + (w.px - p.hw).toFixed(1) + 'px,' + (w.py - 17).toFixed(1) + 'px)'; w.el.firstChild.style.transform = 'rotate(' + p.a.toFixed(2) + 'rad)'; }
  }

  /* ---------- hover outline and the click marker ---------- */
  U.hover = function (t, ok) { if (!hoverEl) return; hoverEl.visible = !!ok; if (ok) hoverEl.position.set(t.x + 0.5, (world.elev[world.I(t.x, t.z)] || 0) + 0.03, t.z + 0.5); };
  U.marker = function (t) { if (!markerEl) return; markerEl.visible = !!t; if (t) { markerEl.position.set(t.x + 0.5, (world.elev[world.I(t.x, t.z)] || 0) + 0.04, t.z + 0.5); markerEl.userData.t = 0; } };

  U.slowNote = () => panel('The city is running slowly', '<p class="pn-p">This device is struggling to draw the city. Classic view shows the regular C0VE homepage instead.</p>', '<button type="button" class="btn" data-classic>Switch to Classic view</button>');

  /* ---------- per frame: tags, bubbles, marker ---------- */
  let tagT = 0;
  let calm = 0, wasCalm = false;
  /* the name of each game under its poster, sharp at any zoom */
  let names = null;
  function boothNames() {
    if (!names) names = world.booths.map((b) => { if (!b.game) return null; const el = document.createElement('div'); el.className = 'gtag'; el.textContent = b.game.title; $('#tags').appendChild(el); return { b, el, on: null }; }).filter(Boolean);
    const off = !!open || C.inDeck(); for (const n of names) { const p = n.b.poster, q = off ? null : C.toScreen(p.x, 3.2, p.z + 0.25), on = !!q && !n.b.down && q.x > -80 && q.x < innerWidth + 80 && q.y > 0 && q.y < innerHeight + 30; if (on !== n.on) { n.on = on; n.el.style.display = on ? '' : 'none'; } if (on) n.el.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px)'; }
  }
  U.frame = function (dt) {
    if (C.SIGNS) ways(); boothNames();
    const tag = $('#meTag'), p = project(C.me.x + 0.5, C.me.y + 1.2, C.me.z + 0.5);
    tag.style.transform = 'translate(' + p.x.toFixed(0) + 'px,' + p.y.toFixed(0) + 'px)';
    for (let k = bubbles.length - 1; k >= 0; k--) {
      const b = bubbles[k]; b.t -= dt;
      if (b.t <= 0) { b.el.classList.add('out'); const el = b.el; setTimeout(() => el.remove(), 300); bubbles.splice(k, 1); continue; }
      const [x, y, z] = whereOf(b.who), q = project(x, y + (b.who.me ? 0.35 : b.who.isPl ? 0.62 : 0.1), z);
      b.el.style.transform = 'translate(' + q.x.toFixed(0) + 'px,' + q.y.toFixed(0) + 'px)'; b.el.style.opacity = q.on ? '' : '0';
    }
    /* the HUD steps back while you're walking around */
    calm = C.me.moving && !open ? calm + dt : Math.min(calm, 1.6) - dt * 2; const cm = calm > 1.6; if (cm !== wasCalm && (cm || calm < 0.4)) { wasCalm = cm; document.body.classList.toggle('calm', cm); } if (calm < 0) calm = 0;
    if (C.me.emote) { C.me.et += dt; if (C.me.et > (C.me.emote === 'dance' ? 40 : C.me.emote === 'dap' ? 0.9 : 2.4)) C.me.emote = null; }
    if (markerEl && markerEl.visible) { markerEl.userData.t += dt; markerEl.scale.setScalar(1 + 0.15 * Math.sin(markerEl.userData.t * 8)); if (!C.me.path.length) markerEl.visible = false; }
    tagT += dt;
    if (tagT > 0.25) {
      tagT = 0;
      /* npc names when you're close */
      C.actors.npcs.forEach((o) => { const d = Math.hypot(o.x - C.me.x, o.z - C.me.z); if (!o.tagEl) { o.tagEl = document.createElement('div'); o.tagEl.className = 'ntag'; o.tagEl.textContent = o.n.name; $('#tags').appendChild(o.tagEl); } o.near = d < 6; o.tagEl.classList.toggle('in', o.near); const cl = d < 2.2; if (cl !== o.close) { o.close = cl; o.tagEl.innerHTML = esc(o.n.name) + (cl ? ' <kbd>Space</kbd>' : ''); } });
      if (tour === 1 && (C.me.walked || 0) > 5) U.tourEvent('walked'); useHint();
    }
    C.actors.npcs.forEach((o) => { if (!o.near || !o.tagEl) return; const q = project(o.x + 0.5, (o.y || 0) + 1.12, o.z + 0.5); o.tagEl.style.transform = 'translate(' + q.x.toFixed(0) + 'px,' + q.y.toFixed(0) + 'px)'; });
  };

  /* ---------- init ---------- */
  U.init = function (w) {
    world = w;
    /* hover outline and click marker in the 3D scene */
    const ring = new T.Mesh(new T.RingGeometry(0.36, 0.5, 4, 1, Math.PI / 4), new T.MeshBasicMaterial({ color: 0xf0ead4, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.visible = false; C.scene.add(ring); hoverEl = ring;
    const mk = new T.Mesh(new T.RingGeometry(0.22, 0.38, 20), new T.MeshBasicMaterial({ color: 0xe2832f, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
    mk.rotation.x = -Math.PI / 2; mk.visible = false; mk.userData.t = 0; C.scene.add(mk); markerEl = mk;
    $('#meTag').textContent = C.B.me().tag || 'You';
    $('#useB').addEventListener('click', () => { useNow(); $('#useB').blur(); });
    if (C.OPEN) { $('#mapB').hidden = $('#passB').hidden = true; }
    renderMe(); renderToday();
    document.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('#poster')) { posterClick(e); return; }
      if (t.closest('[data-close]') || t.classList.contains('ov')) { hide(); return; }
      const go = t.closest('[data-go]'); if (go && open === 'subway') { ride(go.dataset.go); return; }
      if (t.closest('[data-home]')) { U.toast('Houses open in a later update.'); return; }
      const em = t.closest('[data-emote]'); if (em) { emote(em.dataset.emote); return; }
      const q = t.closest('[data-q]'); if (q) { C.setQuality(q.dataset.q); U.openMenu(); return; }
      const td = t.closest('[data-tod]'); if (td) { C.settings.tod = td.dataset.tod; C.saveSettings(); C.setTod(td.dataset.tod); U.openMenu(); return; }
      if (t.closest('[data-tour]')) { U.replayTour(); return; }
      if (t.closest('[data-help]')) { U.openHelp(); return; }
      if (t.closest('[data-classic]')) { hide(); C.B.classic('menu'); return; }
      if (t.closest('[data-about]')) { hide(); C.B.nav('about'); return; }
      if (t.closest('[data-signin]')) { C.B.signin(); return; }
      if (t.closest('[data-tskip]')) { endTour(); if (C.actors.pylon) U.pylonSay('No problem. Talk to me any time.', 4); return; }
      const sh = t.closest('[data-shop]'); if (sh) { hide(); C.B.shop(sh.dataset.shop); return; }
      const nv = t.closest('[data-nav]'); if (nv) { hide(); C.B.nav(nv.dataset.nav); return; }
      const wk = t.closest('[data-walk]'); if (wk && wk.dataset.walk === 'gotd' && C.actors.gotdBooth) { hide(); const b = C.actors.gotdBooth; C.walkTo(b.mat.x, b.mat.z, () => U.openPoster(world.booths.indexOf(b), true)); return; }
      if (t.closest('#todayTab')) { $('#today').classList.toggle('folded'); return; }
    });
    document.addEventListener('change', (e) => { const k = e.target.dataset && e.target.dataset.set; if (k) { C.settings[k] = e.target.checked; C.saveSettings(); } });
    $('#menuB').addEventListener('click', U.openMenu);
    const snd = () => { const on = C.settings.sound !== false && C.sound.hubOn(); $('#sndB').setAttribute('aria-pressed', on); $('#sndB').setAttribute('aria-label', on ? 'Turn city sounds off' : 'Turn city sounds on'); };
    $('#sndB').addEventListener('click', () => { const on = C.settings.sound !== false && C.sound.hubOn(); if (!on && !C.sound.hubOn()) { try { C.hub.soundOn(); } catch (e) {} } C.sound.set(!on); snd(); }); setInterval(snd, 1000); U.sndSync = snd; snd();
    $('#meB').addEventListener('click', () => C.B.nav('profile'));
    $('#emoB').addEventListener('click', U.openEmotes); $('#mapB').addEventListener('click', U.openMap); $('#passB').addEventListener('click', U.openPass);
    $('#guestChip').addEventListener('click', () => C.B.signin());
    log('Welcome to C0VE City. Press ? for keys.', 'C0VE');
    if (!C.B.flag('city:tour')) startTour();
    pollFeed();
    U.refreshMe(); setInterval(U.refreshMe, 15000);
    C.B.fame().then((l) => C.actors.fillStatues(l || [])).catch(() => {});
  };

  /* ---------- triggers (from main.js) ---------- */
  C.onTrigger = function (t, stopped, x, z) {
    const k = t.kind;
    if (k === 'subway') { if (stopped) U.openSubway(t.station); return; }
    if (k === 'beach') { C.stamp('north'); return; }
    if (k === 'fame') { C.stamp('champ'); return; }
    if (!stopped) return;
    if (k === 'booth') { if (C.me.clickArrive) { C.me.matDone = true; U.openPoster(t.slot, true); } return; }
    if (k === 'statue') { C.stamp('champ'); const st = C.actors.statues[t.k], d = st && st.info; U.bubble({ x: st.s.x - 0.5, z: st.s.z - 0.5, y: 0.9 }, d ? '#1 ' + (d.what || '') : 'Hall of Fame', d ? (d.tag || 'Someone') + (d.v != null ? ' · ' + d.v + (d.unit ? ' ' + d.unit : '') : '') : 'Take #1 on a board and your cube goes up here in bronze.', 5); return; }
    if (k === 'store') { C.stamp('penton'); const s = C.STORES.find((x) => x.id === t.store); panel(s.name, '<p class="pn-p">' + ({ icon: 'Cube icons for your player card and your avatar.', color: 'Kit colours.', glow: 'Glows and name styles.', frame: 'Card frames, backgrounds, chess boards and piece sets.', anim: 'Emotes and icon moves.', house: 'House parts arrive with houses in a later update. For now: everything in the Shop.', yard: 'Yard decor arrives with houses in a later update.', deal: 'One item a day at 40% off.' })[s.k] + '</p>', '<button type="button" class="btn" data-shop="' + s.k + '" data-focus>Open the Shop</button>'); return; }
    if (k === 'court') { panel('The Court', '<p class="pn-p">Tourneys get played here once the Compete tab opens. Until then, the boards are where the competition is.</p>', '<button type="button" class="btn" data-nav="boards" data-focus>Open the boards</button>'); return; }
    if (k === 'boards') { panel('Scoreboard wall', '<p class="pn-p">Every board, the top 100 and your own rank.</p>', '<button type="button" class="btn" data-nav="boards" data-focus>Open the boards</button>'); return; }
    if (k === 'departures') { C.stamp('station'); U.toast('Next trains are on the board. Walk down any platform\'s steps to ride.'); return; }
    if (k === 'gates') { C.net.panel(); return; }
    if (k === 'cork') { renderToday(); $('#today').classList.remove('folded'); U.toast('The corkboard: today\'s game, quests and news are in the Today note.'); return; }
    if (k === 'coin') { U.toast('You have ' + (C.B.me().coins || 0).toLocaleString() + ' coins.'); return; }
    if (k === 'light') { C.stamp('cove'); U.openHelp(); return; }
    if (k === 'ferry') { U.toast('The ferry is tied up. No sailings yet.'); return; }
    if (k === 'deck') { C.enterDeck(); return; }
    if (k === 'conservatory') { C.stamp('oak'); U.toast('The Conservatory: palms, ferns and a lot of glass.'); return; }
  };
  C.onSit = function (kind, x, z) {
    if (kind === 2) C.stamp('heard');
    if (kind === 3) C.stamp('china');
  };
})(window.CITY);
