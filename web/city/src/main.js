/* C0VE City: renderer, camera, the player, walking, triggers and the link to the C0VE hub */
(function (C) {
  'use strict';
  const T = THREE;
  const $ = (s) => document.querySelector(s);

  /* ---------- the hub (C0VE) or a stand-in when the city runs on its own ---------- */
  const HUB = (() => { try { return parent !== window && parent.COVE_CITY ? parent.COVE_CITY : null; } catch (e) { return null; } })();
  const LS = 'cove-city-v1';
  const local = (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; } })();
  const saveLocal = () => { try { localStorage.setItem(LS, JSON.stringify(local)); } catch (e) {} };
  C.hub = HUB;
  C.B = {
    games: () => { try { const g = HUB && HUB.games(); if (g && g.length) return g; } catch (e) {} return C.FALLBACK_GAMES; },
    me: () => { try { if (HUB) return HUB.me(); } catch (e) {} return { tag: local.tag || 'You', lv: 1, have: 0, need: 40, coins: 0, signedIn: false, icon: 1, c1: '#e2832f', c2: '#f0ead4' }; },
    icon: (n, c1, c2) => { try { if (HUB && HUB.icon) return HUB.icon(n, c1, c2); } catch (e) {} return C.ICONS ? C.ICONS(n, c1 || '#f0ead4', c2 || '#e2832f') : null; },
    open: (code) => { try { if (HUB) return HUB.open(code); } catch (e) {} C.ui.toast('In C0VE this opens ' + ((C.B.games().find(g => g.code === code) || {}).title || 'the game') + '.'); },
    nav: (tab) => { try { if (HUB) return HUB.nav(tab); } catch (e) {} C.ui.toast('In C0VE this opens the ' + tab + ' tab.'); },
    shop: (k) => { try { if (HUB) return HUB.shop(k); } catch (e) {} C.ui.toast('In C0VE this opens the Shop.'); },
    gotd: () => { try { if (HUB) return HUB.gotd(); } catch (e) {} const g = C.B.games(); return g.length ? g[new Date().getDate() % g.length].code : ''; },
    best: (code) => { try { if (HUB && HUB.best) return HUB.best(code); } catch (e) {} return null; },
    fame: () => { try { if (HUB && HUB.fame) return HUB.fame(); } catch (e) {} return Promise.resolve([]); },
    feed: () => { try { if (HUB && HUB.feed) return HUB.feed(); } catch (e) {} return Promise.resolve([]); },
    flag: (k, v) => {
      try { if (HUB && HUB.flag) return HUB.flag(k, v); } catch (e) {}
      local.flags = local.flags || {}; if (v === undefined) return !!local.flags[k]; local.flags[k] = v ? 1 : 0; saveLocal(); return !!v;
    },
    xp: (n) => { try { if (HUB && HUB.xp) HUB.xp(n); } catch (e) {} },
    coins: (n) => { try { if (HUB && HUB.coins) HUB.coins(n); } catch (e) {} },
    signin: () => { try { if (HUB && HUB.signin) return HUB.signin(); } catch (e) {} C.ui.toast('In C0VE this opens the sign-in popup.'); },
    classic: (why) => { try { if (HUB && HUB.classic) return HUB.classic(why); } catch (e) {} C.ui.toast('In C0VE this switches back to the Classic view.'); },
    /* other players (net.js). With no hub there's nobody to talk to */
    net: (o) => { try { if (HUB && HUB.net) return HUB.net(o); } catch (e) {} return Promise.reject(new Error('cove-api')); },
    tag: (o) => { try { if (HUB && HUB.tagGround) return HUB.tagGround(o); } catch (e) {} return Promise.reject(new Error('cove-api')); },
    report: (u) => { try { if (HUB && HUB.report) return HUB.report(u); } catch (e) {} return Promise.reject(new Error('cove-api')); },
    look: (av) => { try { if (HUB && HUB.look) return HUB.look(av); } catch (e) {} return { icon: (av | 0) & 63, c1: '#f0ead4', c2: '#e2832f' }; },
    card: (u) => { try { if (HUB && HUB.card) return HUB.card(u); } catch (e) {} },
    invite: (l) => { try { if (HUB && HUB.invite) return HUB.invite(l); } catch (e) {} C.ui.toast('In C0VE this sends friends an invite.'); },
    blocked: () => { try { if (HUB && HUB.blocked) return HUB.blocked(); } catch (e) {} return []; },
    uid: () => { try { if (HUB && HUB.uid) return HUB.uid(); } catch (e) {} return ''; },
    why: (m) => { try { if (HUB && HUB.why) return HUB.why(m); } catch (e) {} return ''; },
    challenge: (code) => { try { if (HUB && HUB.challenge) return HUB.challenge(code); } catch (e) {} C.ui.toast('In C0VE this sends a friend a challenge.'); },
    lobby: () => { try { if (HUB && HUB.lobby) return HUB.lobby(); } catch (e) {} return 0; },
    where: () => { try { if (HUB && HUB.where) return HUB.where(); } catch (e) {} return { city: true, game: '' }; },
    playing: () => { try { return !!(HUB && HUB.playing && HUB.playing()); } catch (e) { return false; } }
  };
  C.settings = Object.assign({ q: 'auto', auto: true, feed: true, tod: 'evening', sound: true }, local.settings || {});
  C.saveSettings = () => { local.settings = C.settings; saveLocal(); };
  C.local = local; C.saveLocal = saveLocal;

  /* ---------- renderer ---------- */
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false }); if (!renderer.capabilities.isWebGL2) throw new Error('webgl2'); }
  catch (e) { document.body.classList.add('nogl'); C.B.classic('nogl'); return; }
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.localClippingEnabled = true;
  $('#view').appendChild(renderer.domElement);
  C.renderer = renderer;
  const pipe = new C.Pipe(renderer);

  /* quality: shadow map size and how big a pixel is (low = bigger pixels, less work) */
  const QL = { high: { sh: 2048, big: 0, fx: true }, medium: { sh: 1024, big: 0, fx: true }, low: { sh: 1024, big: 1, fx: false } };
  let Q = C.settings.q === 'auto' ? 'high' : C.settings.q;
  C.quality = () => Q;

  const scene = new T.Scene(); C.scene = scene;
  const M = C.makeMaterials(); C.M = M;

  /* the sun only drives the shadow map; the materials light themselves (see gfx.js) */
  const sun = new T.DirectionalLight(0xffffff, 1); scene.add(sun); scene.add(sun.target);
  const SH = 24;    /* half the shadow box, in tiles */
  function setShadows() {
    const q = QL[Q];
    renderer.shadowMap.enabled = q.sh > 0; sun.castShadow = q.sh > 0;
    if (q.sh) {
      sun.shadow.mapSize.set(q.sh, q.sh);
      const s = sun.shadow.camera; s.left = -SH; s.right = SH; s.top = SH; s.bottom = -SH; s.near = 1; s.far = 260; s.updateProjectionMatrix();
      sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 1;
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    scene.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
    resize();
  }

  /* ---------- time of day ---------- */
  const TOD = {
    day: { sun: [-0.52, 0.74, 0.44], sc: [0.98, 0.88, 0.70], amb: [0.40, 0.42, 0.44], ag: [0.26, 0.25, 0.22], night: 0.12, lamp: 0.0, glow: 0.8, cloud: 1, wet: 0.35, hi: [0.34, 0.46, 0.56], lo: [0.74, 0.68, 0.54], haze: [0.62, 0.60, 0.48, 0.2], bloom: 0.4, exp: 1.4, out: [0.34, 0.31, 0.28] },
    evening: { sun: [-0.86, 0.46, 0.42], sc: [1.10, 0.56, 0.24], amb: [0.25, 0.25, 0.29], ag: [0.17, 0.145, 0.13], night: 0.72, lamp: 0.78, glow: 1.2, cloud: 0.5, wet: 1, hi: [0.17, 0.19, 0.25], lo: [0.92, 0.42, 0.16], haze: [0.34, 0.19, 0.11, 0.24], bloom: 0.62, exp: 1.5, out: [0.30, 0.25, 0.24] },
    night: { sun: [-0.4, 0.8, 0.4], sc: [0.13, 0.17, 0.24], amb: [0.085, 0.10, 0.145], ag: [0.06, 0.06, 0.07], night: 1, lamp: 1.25, glow: 1.45, cloud: 0.2, wet: 1, hi: [0.035, 0.05, 0.08], lo: [0.17, 0.13, 0.10], haze: [0.05, 0.055, 0.06, 0.55], bloom: 0.8, exp: 2.0, out: [0.24, 0.23, 0.26] }
  };
  C.setTod = function (k) {
    if (k === 'real') { const h = new Date().getHours() + new Date().getMinutes() / 60; k = h >= 7.5 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'evening' : 'night'; }
    const t = TOD[k] || TOD.evening, U = C.U, set = (u, a) => u.value.setRGB(a[0], a[1], a[2], T.LinearSRGBColorSpace), P = pipe.post.uniforms;
    U.uSun.value.set(t.sun[0], t.sun[1], t.sun[2]).normalize(); set(U.uSunCol, t.sc); set(U.uAmb, t.amb); set(U.uAmbG, t.ag); set(U.uSkyHi, t.hi); set(U.uSkyLo, t.lo);
    U.uNight.value = t.night; U.uLampK.value = t.lamp; U.uGlowK.value = t.glow; U.uCloudK.value = t.cloud; U.uWet.value = t.wet;
    set(P.uOut, t.out); P.uHaze.value.set(...t.haze); P.uGlow.value = t.bloom; P.uExp.value = t.exp;
    C.todNow = k;
    if (C.actors && C.actors.setNight) C.actors.setNight(t.night);
  };

  /* ---------- the world ---------- */
  const t0 = performance.now();
  const world = C.buildWorld(scene, M, { shadows: true }); C.world = world;
  C.buildTime = Math.round(performance.now() - t0);

  /* ---------- camera: fixed angle, facing north, low over the street, snapped to the pixel grid ---------- */
  const PITCH = C.PITCH, DIST = 120, cP = Math.cos(PITCH), sP = Math.sin(PITCH);
  const cam = new T.OrthographicCamera(-10, 10, 10, -10, 1, 300); C.cam = cam;
  const VIEW = [15, 11.4, 8], WIDE = [23, 18.3, 12];   /* how many tiles of height you see, and the fewest across: far, normal, close */
  let zoomI = 1, px = 36, pxGoal = 36, deck = 0, push = 0;
  const zoomPx = () => Math.max(8, Math.round(Math.min(lh / VIEW[zoomI], lw / (WIDE[zoomI] * (devW / dpr < 560 ? 0.74 : 1)))));
  const camT = new T.Vector3(C.SPAWN.x + 0.5, 0, C.SPAWN.z - 4);
  let intro = 1, S = 2, devW = 1, devH = 1, lw = 2, lh = 2, fx = 0, fy = 0, dpr = 1;
  function resize() {
    const el = $('#view'), w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
    const v = renderer.getDrawingBufferSize(new T.Vector2()); devW = v.x; devH = v.y;
    S = deck ? 1 : Math.max(2, Math.min(6, Math.round(devH / 470))) + QL[Q].big;
    lw = Math.ceil(devW / S) + 2; lh = Math.ceil(devH / S) + 2; lw += lw % 2; lh += lh % 2;
    pipe.setSize(lw, lh); pipe.fx = QL[Q].fx; C.U.uRes.value.set(lw, lh); pxGoal = zoomPx(); if (!deck && !intro) px = pxGoal;
    applyView();
  }
  function applyView() {
    if (deck) px = Math.max(1.5, Math.min((lh - 4) / 128, lw / 170));
    C.U.uPx.value = px;
    const hw = lw / 2 / px, hh = lh / 2 / px;
    cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
  }
  const up = new T.Vector3(0, 1, 0), lX = new T.Vector3(), lY = new T.Vector3(), lZ = new T.Vector3(), tmp = new T.Vector3();
  function placeCam() {
    /* snap the camera to whole pixels; the leftover fraction slides the final image instead */
    const X = camT.x, Y = camT.y * cP - camT.z * sP;
    const Xs = Math.round(X * px) / px, Ys = Math.round(Y * px) / px;
    fx = (X - Xs) * px; fy = (Y - Ys) * px; pipe.post.uniforms.uShift.value.set(Math.round(Xs * px), Math.round(Ys * px));
    const tx = camT.x + (Xs - X), ty = camT.y + (Ys - Y) * cP, tz = camT.z - (Ys - Y) * sP;
    cam.position.set(tx, ty + sP * DIST, tz + cP * DIST); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(); pipe.place(cam, sP, cP);
    /* the sun's shadow box follows, snapped to its own texels so shadow edges don't crawl */
    if (sun.castShadow) {
      const d = C.U.uSun.value; lZ.copy(d); lX.crossVectors(up, lZ).normalize(); lY.crossVectors(lZ, lX);
      tmp.set(tx, 0, tz - 4); const step = (2 * SH) / sun.shadow.mapSize.x;
      const a = tmp.dot(lX), b = tmp.dot(lY), da = Math.round(a / step) * step - a, db = Math.round(b / step) * step - b;
      tmp.addScaledVector(lX, da).addScaledVector(lY, db);
      sun.target.position.copy(tmp); sun.position.copy(tmp).addScaledVector(d, 120);
      sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    }
  }
  C.setZoom = (i) => { zoomI = Math.max(0, Math.min(2, i)); pxGoal = zoomPx(); };
  C.zoomStep = (d) => C.setZoom(zoomI + d);

  /* screen (CSS pixels) <-> the low-resolution view */
  C.toNdc = function (cx, cy, out) {
    const r = renderer.domElement.getBoundingClientRect();
    const sx = (cx - r.left) * dpr, sy = (r.height - (cy - r.top)) * dpr;
    const qx = (sx - devW / 2) / S + lw / 2 + fx, qy = (sy - devH / 2) / S + lh / 2 + fy;
    return (out || new T.Vector2()).set(qx / lw * 2 - 1, qy / lh * 2 - 1);
  };
  const pv = new T.Vector3();
  C.toScreen = function (x, y, z) {
    pv.set(x, y, z).project(cam);
    const r = renderer.domElement.getBoundingClientRect();
    const qx = (pv.x + 1) / 2 * lw, qy = (pv.y + 1) / 2 * lh;
    const sx = (qx - lw / 2 - fx) * S + devW / 2, sy = (qy - lh / 2 - fy) * S + devH / 2;
    return { x: sx / dpr, y: r.height - sy / dpr, on: pv.z < 1 && pv.x > -1.2 && pv.x < 1.2 && pv.y > -1.2 && pv.y < 1.2 };
  };

  /* ---------- the player ---------- */
  const W = C.W, H = C.H, I = world.I;
  const me = C.me = { x: C.SPAWN.x, z: C.SPAWN.z, y: 0, path: [], tile: -1, still: 0, sit: false, dir: 0, run: false, emote: null, et: 0, vx: 0, vz: 0, sp: 0, far: 0, settled: true };
  C.actors.init(scene, M, world);
  const avatar = C.actors.makeAvatar(C.B.me(), true); scene.add(avatar.root); C.avatar = avatar;

  /* A* over the tile grid, 8 directions, no cutting corners past walls */
  function findPath(sx, sz, tx, tz, maxN) {
    if (!world.walkable(tx, tz)) return null;
    const N = W * H, start = I(sx, sz), goal = I(tx, tz);
    if (start === goal) return [];
    const g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const heap = [], hpush = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const hpop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const hh = (i) => { const x = i % W, z = (i / W) | 0, dx = Math.abs(x - tx), dz = Math.abs(z - tz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    g[start] = 0; hpush(start, hh(start)); let n = 0;
    const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    while (heap.length) {
      const [, i] = hpop(); if (closed[i]) continue; closed[i] = 1;
      if (i === goal) break; if (++n > (maxN || 60000)) return null;
      const x = i % W, z = (i / W) | 0;
      for (const [dx, dz, c] of DIRS) {
        const nx = x + dx, nz = z + dz; if (!world.walkable(nx, nz)) continue;
        if (dx && dz && (!world.walkable(x + dx, z) || !world.walkable(x, z + dz))) continue;
        const j = I(nx, nz), eh = Math.abs(world.elev[j] - world.elev[i]) > 0.5 ? 0.6 : 0, ng = g[i] + c + eh;
        if (ng < g[j]) { g[j] = ng; from[j] = i; hpush(j, ng + hh(j)); }
      }
    }
    if (from[goal] < 0) return null;
    const out = []; for (let i = goal; i !== start; i = from[i]) out.push(i); out.reverse();
    return out.map((i) => ({ x: i % W, z: (i / W) | 0 }));
  }
  /* the nearest walkable tile to (x, z), searching outward */
  function nearestWalk(x, z) {
    for (let r = 0; r < 6; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; if (world.walkable(x + dx, z + dz)) return { x: x + dx, z: z + dz };
    }
    return null;
  }
  /* can a cube stand with its middle at (x, z)? R is half its footprint */
  const R0 = 0.3, free = (x, z) => { const x0 = Math.floor(x + 0.5 - R0), x1 = Math.floor(x + 0.5 + R0), z0 = Math.floor(z + 0.5 - R0), z1 = Math.floor(z + 0.5 + R0); return world.walkable(x0, z0) && world.walkable(x1, z0) && world.walkable(x0, z1) && world.walkable(x1, z1); };
  const clear = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2); for (let k = 1; k <= n; k++) if (!free(ax + (bx - ax) * k / n, az + (bz - az) * k / n)) return false; return true; };
  /* straighten a tile path: keep only the corners you can't walk past in a straight line */
  function smooth(p) {
    const out = []; let x = me.x, z = me.z, i = 0;
    while (i < p.length) { let j = Math.min(p.length - 1, i + 26); while (j > i && !clear(x, z, p[j].x, p[j].z)) j--; out.push(p[j]); x = p[j].x; z = p[j].z; i = j + 1; }
    return out;
  }
  C.walkTo = function (tx, tz, then) {
    const sx = Math.round(me.x), sz = Math.round(me.z);
    let tgt = { x: tx, z: tz };
    if (!world.walkable(tx, tz)) {
      const d = world.door[I(tx, tz)];
      if (d >= 0 && d < W * H) tgt = { x: d % W, z: (d / W) | 0 }; else tgt = nearestWalk(tx, tz);
      if (!tgt) return false;
    }
    const p = findPath(sx, sz, tgt.x, tgt.z);
    if (!p) { C.ui.marker(null); return false; }
    me.path = p.length ? smooth(p) : [{ x: tgt.x, z: tgt.z }]; me.far = p.length; me.then = then || null; me.sit = false; me.emote = null; me.clickArrive = !!(world.door[I(tx, tz)] >= 0);
    C.ui.marker(tgt);
    return true;
  };
  C.teleport = function (x, z) { const w = nearestWalk(x, z); if (w) { x = w.x; z = w.z; } me.x = x; me.z = z; me.path = []; me.vx = me.vz = me.sp = 0; me.settled = false; me.tile = -1; me.sit = false; camT.set(x + 0.5, world.elev[I(x, z)], z + 0.5 - 1.55); leadX = leadZ = 0; };

  /* ---------- input ---------- */
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  const pickMeshes = () => world.meshes.filter((m) => m.userData.kind === 'solid' || m.userData.kind === 'ground');
  function tileAt(cx, cy, deep) {
    C.toNdc(cx, cy, ndc);
    ray.setFromCamera(ndc, cam);
    if (deep) {
      const pl = C.net && C.net.pick(ray); if (pl) return { pl }; const npc = C.actors.pickNpc(ray); if (npc) return { npc };
      const hit = ray.intersectObjects(pickMeshes(), false)[0];
      if (hit) { const p = hit.point.clone().addScaledVector(hit.face.normal, -0.05); return { x: Math.floor(p.x), z: Math.floor(p.z) }; }
    }
    const t = (0 - ray.ray.origin.y) / ray.ray.direction.y; const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
    return { x: Math.floor(p.x), z: Math.floor(p.z) };
  }
  const cv = renderer.domElement;
  /* a quick click or tap walks there. Holding steers: with a mouse you walk towards the pointer, on a touch screen you
     drag from wherever your finger is, like a joystick (all the way out runs) */
  let down = null; const steer = { on: false, x: 0, z: 0, run: false }, fingers = new Set();
  const stick = $('#stick'), nub = $('#stickN');
  function endSteer() { steer.on = false; steer.x = steer.z = 0; steer.run = false; if (stick) stick.hidden = true; }
  function aim() {
    if (!down || !steer.on) return;
    if (down.touch) { let dx = down.nx - down.x, dy = down.ny - down.y; const d = Math.hypot(dx, dy), k = Math.min(1, d / 52); if (d > 52) { down.x += dx * (1 - 52 / d); down.y += dy * (1 - 52 / d); dx *= 52 / d; dy *= 52 / d; } stick.style.transform = 'translate(' + down.x + 'px,' + down.y + 'px)'; nub.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; const q = d < 9 ? 0 : 0.45 + 0.55 * k; steer.x = d ? dx / Math.min(d, 52) * q : 0; steer.z = d ? dy / Math.min(d, 52) * q : 0; steer.run = d > 46; }
    else { const s = C.toScreen(me.x + 0.5, me.y + 0.45, me.z + 0.5), rc = cv.getBoundingClientRect(), dx = down.nx - rc.left - s.x, dy = (down.ny - rc.top - s.y) / Math.sin(C.PITCH), d = Math.hypot(dx, dy); if (d < 22) { steer.x = steer.z = 0; } else { steer.x = dx / d; steer.z = dy / d; } steer.run = d > Math.min(rc.width, rc.height) * 0.36; }
  }
  cv.addEventListener('pointerdown', (e) => {
    try { window.focus(); } catch (err) {} fingers.add(e.pointerId); if (fingers.size > 1) { down = null; endSteer(); return; }
    if (e.button) return; down = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, nx: e.clientX, ny: e.clientY, t: performance.now(), touch: e.pointerType !== 'mouse' }; try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  });
  cv.addEventListener('pointermove', (e) => { if (!down || e.pointerId !== down.id) return; down.nx = e.clientX; down.ny = e.clientY; if (!steer.on && Math.hypot(down.nx - down.sx, down.ny - down.sy) > 11 && !C.ui.blocking() && !deck) startSteer(); });
  function startSteer() { steer.on = true; if (down.touch && stick) stick.hidden = false; aim(); }
  const lift = (e) => {
    fingers.delete(e.pointerId); if (!down || e.pointerId !== down.id) return; const was = steer.on, d = down; down = null; endSteer(); if (was || e.type !== 'pointerup') return;
    if (C.ui.blocking()) return; if (deck) { C.leaveDeck(); return; }
    C.toNdc(d.nx, d.ny, ndc); ray.setFromCamera(ndc, cam); const pl = C.actors.pickPlank(ray); if (pl) { C.ui.goTo(pl); return; }
    const bo = C.actors.pickBooth(ray); if (bo) { if (C.walkTo(bo.mat.x, bo.mat.z)) me.clickArrive = true; return; }
    const t = tileAt(d.nx, d.ny, true);
    if (t.pl) { C.B.card(t.pl.u); return; }
    if (t.npc) { const n = t.npc; C.walkTo(Math.round(n.x), Math.round(n.z) + 1, () => C.actors.talk(n)); C.ui.tourEvent('walk'); return; }
    if (!C.isOpen(t.x, t.z)) closed();
    if (C.walkTo(t.x, t.z)) C.ui.tourEvent('walk');
  };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  /* keys only reach the city while it has the keyboard, so take it when the mouse comes over (unless you're typing) */
  cv.addEventListener('pointerenter', () => { try { const a = parent.document.activeElement; if (a && /INPUT|TEXTAREA/.test(a.tagName)) return; } catch (e) {} if (!document.hasFocus()) try { window.focus(); } catch (e) {} });
  cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !C.ui.blocking() && !deck) { const t = tileAt(e.clientX, e.clientY, false); C.ui.hover(t, world.walkable(t.x, t.z)); } });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); if (deck) return; C.zoomStep(e.deltaY > 0 ? -1 : 1); }, { passive: false });
  /* pinch to zoom */
  let pinch0 = 0;
  cv.addEventListener('touchstart', (e) => { if (e.touches.length === 2) pinch0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }, { passive: true });
  cv.addEventListener('touchmove', (e) => { if (e.touches.length === 2 && pinch0) { const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (Math.abs(d - pinch0) > 60) { C.zoomStep(d < pinch0 ? -1 : 1); pinch0 = d; } } }, { passive: true });

  const keys = new Set();
  addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (C.ui.key(e)) { e.preventDefault(); return; }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); e.preventDefault(); if (deck) C.leaveDeck(); }
    if (k === 'shift') { me.run = true; return; }
    if (k === '=' || k === '+') C.zoomStep(1); if (k === '-') C.zoomStep(-1);
  });
  addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); if (e.key === 'Shift') me.run = false; });
  addEventListener('blur', () => { keys.clear(); me.run = false; down = null; fingers.clear(); endSteer(); });

  /* ---------- moving ---------- */
  const SPEED = 5, RUN = 8.6;
  let closedT = -1e9; const closed = () => { const n = performance.now(); if (n - closedT > 7000) { closedT = n; C.ui.toast('The rest of C0VE City opens soon.'); } };
  let lastDist = null, standT = 0, bumpT = 0, bumped = false;
  /* which way you're steering, as a direction with a length of 0 to 1 */
  function input() {
    let dx = 0, dz = 0;
    if (keys.has('w') || keys.has('arrowup')) dz -= 1; if (keys.has('s') || keys.has('arrowdown')) dz += 1;
    if (keys.has('a') || keys.has('arrowleft')) dx -= 1; if (keys.has('d') || keys.has('arrowright')) dx += 1;
    if (dx || dz) { const l = Math.hypot(dx, dz); return [dx / l, dz / l, me.run]; }
    if (down && !steer.on && !C.ui.blocking() && !deck && performance.now() - down.t > 230) startSteer();
    if (steer.on) { aim(); if (steer.x || steer.z) return [steer.x, steer.z, me.run || steer.run]; }
    return null;
  }
  /* move by (dx, dz), sliding along whatever is in the way and slipping round corners */
  function slide(dx, dz) {
    const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.2) || 1; let hit = null; dx /= n; dz /= n;
    for (let k = 0; k < n; k++) {
      if (dx) { if (free(me.x + dx, me.z)) me.x += dx; else { hit = [Math.sign(dx), 0]; if (Math.abs(dz) < Math.abs(dx) * 0.5) for (const s of [0.42, -0.42]) if (free(me.x + dx, me.z + s) && free(me.x, me.z + Math.sign(s) * Math.abs(dx) * 0.8)) { me.z += Math.sign(s) * Math.abs(dx) * 0.8; hit = null; break; } } }
      if (dz) { if (free(me.x, me.z + dz)) me.z += dz; else { hit = [0, Math.sign(dz)]; if (Math.abs(dx) < Math.abs(dz) * 0.5) for (const s of [0.42, -0.42]) if (free(me.x + s, me.z + dz) && free(me.x + Math.sign(s) * Math.abs(dz) * 0.8, me.z)) { me.x += Math.sign(s) * Math.abs(dz) * 0.8; hit = null; break; } } }
    }
    return hit;
  }
  function step(dt) {
    const busy = C.ui.blocking() || deck, q = busy ? null : input(), x0 = me.x, z0 = me.z; let hit = null;
    if (q) {
      if (me.path.length) { me.path = []; me.then = null; C.ui.marker(null); } me.clickArrive = false;
      if (me.sit || me.emote) { me.sit = false; me.emote = null; } C.ui.tourEvent('walk');
      const v = q[2] ? RUN : SPEED, k = 1 - Math.exp(-dt * 13); me.vx += (q[0] * v - me.vx) * k; me.vz += (q[1] * v - me.vz) * k; me.running = !!q[2];
      hit = slide(me.vx * dt, me.vz * dt);
    } else if (me.path.length && !busy) {
      /* follow the path at an even speed, easing in and out; long walks turn into a run */
      let left = 0, px0 = me.x, pz0 = me.z; for (const p of me.path) { left += Math.hypot(p.x - px0, p.z - pz0); px0 = p.x; pz0 = p.z; }
      me.running = me.run || me.far > 15; const v = (me.running ? RUN : SPEED) * Math.max(0.35, Math.min(1, left / 0.9)); me.sp = Math.hypot(me.vx, me.vz); me.sp += (v - me.sp) * (1 - Math.exp(-dt * 11));
      let go = me.sp * dt; while (go > 0 && me.path.length) { const p = me.path[0], dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); if (d <= go) { me.x = p.x; me.z = p.z; go -= d; me.path.shift(); } else { me.x += dx / d * go; me.z += dz / d * go; go = 0; } }
      if (dt > 0) { me.vx = (me.x - x0) / dt; me.vz = (me.z - z0) / dt; } if (!me.path.length) me.vx = me.vz = 0;
    } else if (me.vx || me.vz) { const k = Math.exp(-dt * 20); me.vx *= k; me.vz *= k; if (Math.hypot(me.vx, me.vz) < 0.25) me.vx = me.vz = 0; else slide(me.vx * dt, me.vz * dt); }
    const gone = Math.hypot(me.x - x0, me.z - z0), moving = gone > 0.0004 || !!(me.path.length && !busy);
    if (gone > 0.002) { const want = Math.atan2(me.x - x0, me.z - z0); me.dir = want; me.walked = (me.walked || 0) + gone; } else if (q && hit) me.dir = Math.atan2(q[0], q[1]);
    me.speed = dt > 0 ? gone / dt : 0; me.moving = moving && gone > 0.0004;
    const tx = Math.round(me.x), tz = Math.round(me.z), here = I(tx, tz);
    if (me.tile !== here) arrive(tx, tz);
    if (me.moving || q) { me.still = 0; standT = 0; me.settled = false; } else { me.still += dt; standT += dt; }
    if (!me.settled && !me.path.length && !q && standT > 0.12) { me.settled = true; stopped(tx, tz); }
    if (hit && q && !C.isOpen(Math.round(me.x) + hit[0], Math.round(me.z) + hit[1])) closed();
    /* walking into a door, a booth or a statue uses it */
    if (hit && q) { const fx = Math.floor(me.x + 0.5 + hit[0] * (R0 + 0.25)), fz = Math.floor(me.z + 0.5 + hit[1] * (R0 + 0.25)), dr = fx >= 0 && fz >= 0 && fx < W && fz < H ? world.door[I(fx, fz)] : -1; if (dr >= 0 && world.trig[dr] >= 0) { bumpT += dt; if (bumpT > 0.3 && !bumped) { bumped = true; keys.clear(); down = null; endSteer(); me.clickArrive = true; C.onTrigger(world.triggers[world.trig[dr]], true, dr % W, (dr / W) | 0); me.clickArrive = false; } } else bumpT = 0; } else if (!q) { bumpT = 0; bumped = false; }
    const ty = world.elev[here] || 0; me.y += (ty - me.y) * Math.min(1, dt * 14);
    if (!me.moving && world.seat[here] && !me.sit && me.still > 0.7 && !me.emote && !busy) { me.sit = true; C.onSit(world.seat[here], tx, tz); }
    if (me.sit) { const k = Math.min(1, dt * 10); me.x += (tx - me.x) * k; me.z += (tz - me.z) * k; }
    if (!me.moving && me.settled && standT > 0.3) { const t = world.trig[here]; if (t >= 0 && world.triggers[t].kind === 'booth' && !C.ui.posterOpen() && !me.matDone && (C.settings.auto || me.clickArrive)) { me.matDone = true; C.ui.openPoster(world.triggers[t].slot, true); } }
  }
  /* a new tile under you, and coming to a stop */
  function arrive(x, z) {
    const i = I(x, z); me.tile = i; me.matDone = false;
    const d = world.distAt(x, z); if (d !== lastDist) { lastDist = d; C.ui.district(d); }
    const t = world.trig[i]; if (t >= 0) C.onTrigger(world.triggers[t], false, x, z);
  }
  function stopped(x, z) {
    const t = world.trig[I(x, z)]; if (t >= 0) C.onTrigger(world.triggers[t], true, x, z);
    if (me.then) { const f = me.then; me.then = null; f(); }
  }
  C.findPath = findPath; C.nearestWalk = nearestWalk;

  /* ---------- the observation deck: the whole city from above ---------- */
  C.enterDeck = function () { deck = 1; resize(); C.ui.deck(true); C.stamp('arle'); };
  C.leaveDeck = function () { if (!deck) return; deck = 0; resize(); px = zoomPx(); applyView(); C.ui.deck(false); };
  C.inDeck = () => !!deck;

  /* ---------- the loop ---------- */
  let last = performance.now(), fpsN = 0, fpsT = 0, slow = 0, paused = false, leadX = 0, leadZ = 0, cutK = 0;
  C.isPaused = () => paused; C.pause = (p) => { paused = !!p; };
  const sp3 = new T.Vector3();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (paused || document.hidden || C.B.playing() || C.ui.bigPoster()) { return; }
    const t = now / 1000;
    C.U.uTime.value = t; C.U.uCloud.value.set(t * 0.006, t * 0.0025);
    step(dt);
    /* the camera leans the way you're heading, drops in close when you stop to sit, read or talk, and eases out when you run */
    const lk = 1 - Math.exp(-dt * (me.moving ? 2.2 : 1.6));
    leadX += (me.vx * 0.26 - leadX) * lk; leadZ += (me.vz * 0.22 - leadZ) * lk;
    const sway = deck ? 0 : 1, near = me.sit || C.ui.posterOpen() || (C.talkT || 0) > 0; C.talkT = Math.max(0, (C.talkT || 0) - dt);
    push += ((near ? 1.22 : me.moving && me.running ? 0.95 : 1) - push) * Math.min(1, dt * 1.8);
    const fxw = deck ? 86 : me.x + 0.5 + leadX + Math.sin(t * 0.31) * 0.07 * sway, fzw = deck ? 92 : me.z + 0.5 - 1.55 + leadZ + Math.sin(t * 0.23 + 1.3) * 0.05 * sway, fyw = deck ? 0 : me.y;
    const k = 1 - Math.exp(-dt * (deck ? 2.5 : 9));
    camT.x += (fxw - camT.x) * k; camT.z += (fzw - camT.z) * k; camT.y += (fyw - camT.y) * k;
    if (!deck) {
      if (intro > 0) { intro = Math.max(0, intro - dt * 0.34); const e = intro * intro * (3 - 2 * intro); px = pxGoal * (1 - e) + pxGoal * 0.3 * e; applyView(); if (!intro) push = 1; }
      else { const want = pxGoal * push, w2 = Math.abs(push - 1) < 0.004 ? pxGoal : want; if (Math.abs(px - w2) > 0.02) { px += (w2 - px) * Math.min(1, dt * 7); if (Math.abs(px - w2) < 0.06) px = w2; applyView(); } }
    }
    placeCam();
    C.actors.update(dt, t, me); if (C.net) C.net.frame(dt);
    /* the cutaway follows the player on screen */
    sp3.set(me.x + 0.5, me.y + 0.5, me.z + 0.5).project(cam);
    const vz = tmp.set(me.x + 0.5, me.y + 0.6, me.z + 0.5).applyMatrix4(cam.matrixWorldInverse).z;
    /* open a window through whatever stands between you and the camera, only while something does */
    let hid = 0; { const cx = Math.floor(me.x + 0.5), cz = Math.floor(me.z + 0.5), tp = sP / cP; for (let dz = 1; dz < 13 && hid < 1; dz++) for (let dx = -1; dx <= 1; dx++) { const x = cx + dx, z = cz + dz; if (x < 0 || z >= H || x >= W) continue; if (world.tall[I(x, z)] > tp * (dz - 0.15) + (dx ? 0.8 : 0.25) + me.y) { hid = 1; break; } } }
    cutK += (hid - cutK) * Math.min(1, dt * 6); C.U.uCut.value.set(sp3.x, sp3.y, -vz, deck || cutK < 0.03 ? 0 : 2.7 * cutK * px / (lh / 2));
    pipe.render(scene, cam, S, fx, fy, devW, devH);
    C.ui.frame(dt); if (C.sound) C.sound.frame(dt, t, me);
    /* watch the frame rate: drop quality on Auto, offer Classic view if it stays very slow */
    fpsN++; fpsT += dt;
    if (fpsT > 2) {
      const fps = fpsN / fpsT; fpsN = 0; fpsT = 0; C.fps = fps;
      if (C.settings.q === 'auto' && fps < 27 && Q !== 'low' && !intro) { Q = Q === 'high' ? 'medium' : 'low'; setShadows(); }
      if (Q === 'low' && fps < 20) { slow += 2; if (slow >= 10) { slow = -60; C.ui.slowNote(); } } else slow = Math.max(0, slow - 2);
    }
  }
  C.pipeInfo = () => ({ calls: pipe.calls, tris: pipe.tris, w: lw, h: lh });
  C.setQuality = (q) => { C.settings.q = q; C.saveSettings(); Q = q === 'auto' ? 'high' : q; setShadows(); };
  /* draws one frame now (tests and screenshots) */
  C.renderNow = () => { placeCam(); pipe.render(scene, cam, S, fx, fy, devW, devH); };
  C.setCam = (x, z, p) => { camT.set(x, 0, z); if (p) { px = pxGoal = p; } intro = 0; applyView(); placeCam(); };

  /* ---------- go ---------- */
  addEventListener('resize', resize);
  C.setTod(C.settings.tod);
  C.ui.init(world);
  setShadows(); resize();
  C.teleport(C.SPAWN.x, C.SPAWN.z);
  camT.z -= 6;
  /* people come in at slightly different spots, so a full lobby isn't a pile */
  { const w = nearestWalk(C.SPAWN.x + Math.round(Math.random() * 6 - 3), C.SPAWN.z + Math.round(Math.random() * 3)); if (w && C.isOpen(w.x, w.z) && world.trig[I(w.x, w.z)] < 0) { me.x = w.x; me.z = w.z; } }
  me.settled = true; arrive(me.x, me.z); if (C.net) C.net.init();
  requestAnimationFrame(frame);
  document.body.classList.add('ready');
  window.cityPause = C.pause;
  window.cityGo = (x, z) => C.teleport(x, z);
})(window.CITY);
