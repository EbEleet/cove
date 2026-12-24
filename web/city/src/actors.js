/* C0VE City: everything that moves or changes: the round little townspeople, TayPylon, trains, cars, boats,
   birds, fountains, the Ferris wheel, and the pixel signs and posters */
(function (C) {
  'use strict';
  const T = THREE, col = C.col, F = C.FACE, sh = C.shade;
  const A = C.actors = {};
  let scene, M, world;
  const npcs = [], cars = [], trains = [], boats = [], tick = [];
  const FONT = '"Saira Stencil One", "Black Ops One", Impact, "Arial Narrow", sans-serif', MARK = '"Sedgwick Ave Display", "Permanent Marker", "Saira Stencil One", Impact, sans-serif';
  A.FONT = FONT; A.MARK = MARK; const live = [];   /* canvases drawn again once the site's fonts arrive */
  const GLOSS = C.st(30), DARK = col('#25232e'), WHITE = col('#ffffff');
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  /* a mesh from a little builder function, in the toon material */
  function mk(fn, shadow) { const a = new C.Acc(); fn(a); const m = new T.Mesh(a.geometry(), M.dyn); m.castShadow = shadow !== false; m.receiveShadow = true; return m; }

  /* ---------- a tiny 3 x 5 font for plaques ---------- */
  const G3 = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101011', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100110101010', 7: '111001010010010', 8: '010101010101010', 9: '010101011001110', '.': '000000000000010', ',': '000000000010100', '-': '000000111000000', '#': '101111101111101', '!': '010010010000010', '/': '001001010100100', ':': '000010000010000', '%': '101001010100101', '+': '000010111010000', _: '000000000000111' };
  const w3 = (t) => { let w = 0; for (const c of String(t).toUpperCase()) w += c === ' ' ? 2 : G3[c] ? 4 : 0; return Math.max(0, w - 1); };
  function text3(g, t, x, y, c) { x = Math.round(x); y = Math.round(y); g.fillStyle = c; for (const ch of String(t).toUpperCase()) { if (ch === ' ') { x += 2; continue; } const s = G3[ch]; if (!s) continue; for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) if (s[r * 3 + k] === '1') g.fillRect(x + k, y + r, 1, 1); x += 4; } }
  const fit3 = (t, w) => { t = String(t); while (t.length > 1 && w3(t) > w) t = t.slice(0, -1); return t; };
  const mid = (g, t, cw, y, sc, c, s) => C.pixText(g, t, (cw - C.pixWidth(t, sc)) / 2, y, sc, c, s);
  const mid3 = (g, t, cw, y, c) => text3(g, t, (cw - w3(t)) / 2, y, c);

  /* ---------- the cubes: everyone in the city is their C0VE icon, a little cube that hops ---------- */
  const cubeG = (() => {
    /* a box with softly rounded edges; group 0 is the front and back (the icon), group 1 the other four sides */
    const n = 7, r = 0.075, h = 0.5, g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, nn = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3();
    for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); const e = (x) => { const s = Math.sign(x), a2 = Math.abs(x); return s * (a2 > 0.49 ? h : a2 > 0.35 ? h - r * 0.42 : a2 > 0.2 ? h - r : a2); }; v.set(e(v.x), e(v.y), e(v.z)); c.set(Math.max(-h + r, Math.min(h - r, v.x)), Math.max(-h + r, Math.min(h - r, v.y)), Math.max(-h + r, Math.min(h - r, v.z))); const d = v.clone().sub(c); if (d.lengthSq() > 1e-9) { d.normalize(); nn.setXYZ(k, d.x, d.y, d.z); v.copy(c).addScaledVector(d, r); } p.setXYZ(k, v.x, v.y, v.z); }
    /* lay the picture flat over each side, so it isn't stretched by the rounding */
    const uv = g.attributes.uv, per = p.count / 6; for (let k = 0; k < p.count; k++) { const f = Math.floor(k / per), x = p.getX(k), y = p.getY(k), z = p.getZ(k), q = f === 0 ? [-z, y] : f === 1 ? [z, y] : f === 2 ? [x, -z] : f === 3 ? [x, z] : f === 4 ? [x, y] : [-x, y]; uv.setXY(k, q[0] + 0.5, q[1] + 0.5); }
    const I = g.index.array, m = I.length / 6, o = [...I.slice(4 * m, 6 * m), ...I.slice(0, 4 * m)]; g.setIndex(o); g.clearGroups(); g.addGroup(0, 2 * m, 0); g.addGroup(2 * m, 4 * m, 1); g.setAttribute('aStyle', new T.BufferAttribute(new Float32Array(p.count * 4), 4)); g.translate(0, 0.5, 0); return g;
  })();
  const looks = {};
  function look(n, c1, c2, metal) {
    const key = [n, c1, c2, metal ? 1 : 0].join('|'); if (looks[key]) return looks[key]; const Z = 160;
    const tint = (g) => { if (!metal) return; g.globalCompositeOperation = 'saturation'; g.fillStyle = '#888'; g.fillRect(0, 0, Z, Z); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#e0a050'; g.fillRect(0, 0, Z, Z); g.globalCompositeOperation = 'source-over'; };
    const base = (g) => { g.fillStyle = '#111'; g.fillRect(0, 0, Z, Z); g.fillStyle = c1; const b = Z * 0.081; g.beginPath(); g.roundRect(b, b, Z - 2 * b, Z - 2 * b, Z * 0.03); g.fill(); };
    const side = C.canvasTex(Z, Z, (g) => { base(g); tint(g); }), front = C.canvasTex(Z, Z, (g) => { base(g); g.fillStyle = '#111'; g.fillRect(Z * 0.28, Z * 0.34, Z * 0.13, Z * 0.18); g.fillRect(Z * 0.59, Z * 0.34, Z * 0.13, Z * 0.18); g.fillStyle = c2; g.fillRect(Z * 0.26, Z * 0.64, Z * 0.48, Z * 0.09); tint(g); }), svg = C.B.icon(n, c1, c2);
    if (svg) { const im = new Image(); im.onload = () => { const g = front.userData.g, s = Z / 37 * 44; base(g); g.drawImage(im, -Z * 3.5 / 37, -Z * 3.5 / 37, s, s); tint(g); front.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg width="176" height="176" ')); }
    /* partly lit by itself, so the player's own colours stay true in the orange evening sun and readable at night */
    const mat = (t) => metal ? C.texMat({ map: t }) : C.texMat({ map: t, emissiveMap: t, color: 0xb0b0b0, emissive: 0x9a9a9a }); return looks[key] = [mat(front), mat(side)];
  }
  A.look = look;
  A.makeAvatar = function (who, isMe) {
    const root = new T.Group(), body = new T.Group(); root.add(body);
    const S = who.size || (isMe ? 0.88 : 0.8), cube = new T.Mesh(cubeG, look(who.icon || 0, who.c1 || '#f0ead4', who.c2 || '#e2832f', who.metal)); cube.castShadow = cube.receiveShadow = true; body.add(cube);
    let yaw = 0, ph = Math.random(), roll = 0, air = 0, lean = 0, spin = false, turn0 = 0, turn1 = 0;
    return {
      root, body,
      setLook(w) { cube.material = look(w.icon || 0, w.c1 || '#f0ead4', w.c2 || '#e2832f', who.metal); },
      update(dt, s) {
        const run = s.running != null ? s.running : !!s.run;
        root.position.set(s.x + 0.5, s.y, s.z + 0.5);
        /* it always shows you its face, turning a little towards where it's going */
        const dx = Math.sin(s.dir || 0), dz = Math.cos(s.dir || 0), want = s.moving || s.hold ? dx * 0.62 : 0; yaw += (want - yaw) * Math.min(1, dt * 10);
        let y = 0, sy = 1, rz = 0, rx = 0; if (s.emote !== 'dap') body.position.x = body.position.z = 0;
        const spd = s.speed || (run ? 7 : 4), tumble = s.moving && run && Math.abs(dx) > 0.35;
        if (s.moving) {
          /* one hop covers about a tile and a half, whatever the speed */
          const was = ph; ph += dt * Math.max(1.6, spd * 0.48 + 0.7); const land = Math.floor(ph) !== Math.floor(was); if (land && isMe && C.sound) C.sound.step(run);
          const u = ph % 1, h = Math.sin(u * Math.PI); y = h * (run ? 0.4 : 0.17 * Math.min(1, spd / 3)); sy = 1 + (h - 0.5) * (run ? 0.14 : 0.11); air = 1;
          /* running sideways it tumbles, a quarter turn a hop */
          if (tumble) { if (land || !spin) { turn0 = Math.round(roll); turn1 = turn0 - Math.sign(dx); spin = true; } const e = u * u * (3 - 2 * u); roll = turn0 + (turn1 - turn0) * e; } else { spin = false; roll += (Math.round(roll / 4) * 4 - roll) * Math.min(1, dt * 11); lean += (-dx * 0.13 - lean) * Math.min(1, dt * 9); rx = dz * 0.13 * h; }
        } else {
          spin = false; roll += (Math.round(roll / 4) * 4 - roll) * Math.min(1, dt * 11); lean += (0 - lean) * Math.min(1, dt * 12);
          if (air > 0) { air = Math.max(0, air - dt * 4.5); sy = 1 - Math.sin((1 - air) * Math.PI) * 0.1; } ph = 0; const b = Math.sin((performance.now() / 1000 + (who.seed || 0)) * 2.1); sy *= 1 + b * 0.012;
          if (s.sit) { sy = 0.88 + b * 0.012; }
        }
        rz = roll * Math.PI / 2 + (tumble ? 0 : lean);
        if (s.emote) {
          const e = s.emote, t = s.et;
          if (e === 'wave') rz = Math.sin(t * 11) * 0.24; else if (e === 'dance') { yaw = Math.sin(t * 6) * 0.9; y = Math.abs(Math.sin(t * 6)) * 0.22; rz = Math.sin(t * 6) * 0.2; sy = 1 + Math.cos(t * 12) * 0.08; }
          else if (e === 'jump' || e === 'cheer') { const u = (t % 0.85) / 0.62; if (u < 1) { y = Math.sin(u * Math.PI) * 1.05; rz = -u * Math.PI * (e === 'jump' ? 2 : 0); sy = 1.05; } else sy = 0.88; }
          else if (e === 'laugh') { sy = 1 + Math.sin(t * 24) * 0.06; rx = -0.12; } else if (e === 'think') rz = 0.16; else if (e === 'dap') { /* a step in, contact, a step back */ const q = Math.min(1, t / 0.7), h = Math.sin(q * Math.PI); body.position.x = dx * 0.42 * h; body.position.z = dz * 0.42 * h; y = h * 0.16; sy = 1 - (t > 0.24 && t < 0.4 ? 0.14 : 0); }
          else if (e === 'heart') { sy = 1 + Math.pow(Math.abs(Math.sin(t * 5)), 6) * 0.14; }
        } else if (s.pose === 'talk') { y = Math.abs(Math.sin(performance.now() / 1000 * 7)) * 0.07; sy = 1 + Math.sin(performance.now() / 1000 * 14) * 0.03; }
        const wide = 1 + (1 - sy) * 0.55; body.position.y = y; body.rotation.set(rx - 0.13, yaw, 0); cube.scale.set(S * wide, S * sy, S * wide);
        cube.position.set(0, 0, 0); cube.rotation.z = rz; if (rz) { const c = Math.cos(rz), q = Math.sin(rz), hh = S * sy / 2; cube.position.set(q * hh, hh - c * hh, 0); }
      }
    };
  };

  function makeNpc(n) {
    const av = A.makeAvatar({ icon: n.icon, c1: n.c1, c2: n.c2, seed: C.hash(n.name) % 9, size: 0.86 }, false);
    scene.add(av.root);
    const o = { n, av, x: n.x, z: n.z, y: world.elev[world.I(n.x, n.z)] || 0, line: 0, t: Math.random() * 6 };
    npcs.push(o); return o;
  }
  A.pickBooth = (ray) => { const h = ray.intersectObjects((world.booths || []).map((b) => b.paper).filter(Boolean), false)[0]; return h ? world.booths.find((b) => b.paper === h.object) : null; };
  A.pickPlank = (ray) => { const h = A.planks ? ray.intersectObjects(A.planks, false)[0] : null; return h ? h.object.userData.go : null; };
  A.pickNpc = function (ray) {
    let best = null, bd = 0.7;
    for (const o of npcs.concat(A.pylon ? [A.pylon] : [])) {
      const p = new T.Vector3(o.x + 0.5, o.y + 0.5, o.z + 0.5), d = ray.ray.distanceToPoint(p);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  };
  A.talk = function (o) {
    if (o === A.pylon) { C.ui.pylonTalk(); return; }
    const line = o.n.lines[o.line % o.n.lines.length]; o.line++; C.talkT = 5; C.talkWith = o;
    C.ui.bubble(o, o.n.name, line, 6);
  };
  A.npcs = npcs;
  /* people out for a stroll: they wander between nearby tiles */
  const strollers = [];
  /* townspeople use the same icons and paint players do */
  const KIT = ['#e8b923', '#e2832f', '#f0ead4', '#4b8df0', '#7cc46b', '#e24a3b', '#8a6cf0', '#3fc4b8', '#f2c230', '#9aa0a6', '#ff2e88', '#c8a046'], kit = (k) => ({ icon: (k * 11 + 3) % 35, c1: KIT[(k * 5 + 2) % 12], c2: KIT[(k * 5 + 2 + 3 + k % 5) % 12], seed: k % 17, size: 0.74 + (k % 5) * 0.025 });
  function makeStroller(x, z, k) {
    const av = A.makeAvatar(kit(k), false); scene.add(av.root);
    strollers.push({ av, x, z, hx: x, hz: z, tx: x, tz: z, wait: Math.random() * 3, dir: 0, sp: 1.25 + (k % 5) * 0.16, k });
  }
  /* small groups that stand around and talk */
  const groups = [], CHAT = [['yo you see that krillion score', 'bro got a 700 on the first try', 'no shot'], ['one more race', 'you said that an hour ago', 'this one counts'], ['where we eating', 'the cart by the square', 'say less'], ['who tagged the shutter on 97', 'nobody knows', 'it goes hard though'], ['the ferry ever leave?', 'never once'], ['meet at the wall', 'which wall', 'the one that says C0VE'], ['train in two minutes', 'we can make it', 'we cannot make it'], ['check the poster up there', 'game of the day huh'], ['new board just dropped', 'im cooked'], ['this corner got the best light', 'golden hour every day']];
  function makeGroup(x, z, n, k) {
    const g = { x, z, m: [], c: CHAT[k % CHAT.length], i: 0, t: 2 + Math.random() * 5 };
    for (let q = 0; q < n; q++) { const a = q / n * Math.PI * 2 + 0.5 + k, av = A.makeAvatar(kit(50 + k * 3 + q), false); scene.add(av.root); g.m.push({ av, x: x + Math.cos(a) * 0.74, z: z + Math.sin(a) * 0.66, y: 0, dir: Math.atan2(-Math.cos(a) * 0.74, -Math.sin(a) * 0.66), who: { x: x + Math.cos(a) * 0.74, z: z + Math.sin(a) * 0.66, y: 0 } }); }
    groups.push(g);
  }
  function chatter(g, dt, me) {
    const d = Math.hypot(me.x - g.x, me.z - g.z), on = d < 22; for (const p of g.m) p.av.root.visible = on; if (!on) return;
    g.t -= dt; if (g.t < 0) { g.i++; const end = g.i % (g.c.length + 1) === g.c.length; g.t = end ? 6 + Math.random() * 7 : 2.7; g.talk = end ? -1 : (g.i % g.m.length); if (!end && d < 7) C.ui.bubble(g.m[g.talk].who, null, g.c[g.i % (g.c.length + 1)], 2.5); }
    g.m.forEach((p, q) => p.av.update(dt, { x: p.x, z: p.z, y: 0, moving: false, hold: true, still: 0, dir: p.dir, pose: g.talk === q ? 'talk' : (q + g.i) % 3 === 0 ? 'cross' : null }));
  }
  function stroll(o, dt) {
    let moving = false;
    if (o.wait > 0) o.wait -= dt;
    else {
      const dx = o.tx - o.x, dz = o.tz - o.z, d = Math.hypot(dx, dz), sp = o.sp * dt;
      if (d <= sp) {
        o.x = o.tx; o.z = o.tz;
        const D = [[1, 0], [-1, 0], [0, 1], [0, -1]], go = [];
        for (const [a, b] of D) { const nx = o.x + a, nz = o.z + b; if (Math.abs(nx - o.hx) < 9 && Math.abs(nz - o.hz) < 5 && world.walkable(nx, nz) && !world.isRoad[world.I(nx, nz)] && world.elev[world.I(nx, nz)] < 0.2 && world.trig[world.I(nx, nz)] < 0) go.push([nx, nz, a, b]); }
        if (!go.length) { o.wait = 4; } else {
          const keep = go.find((g) => g[2] === o.lx && g[3] === o.lz);
          const g = keep && Math.random() < 0.86 ? keep : go[Math.floor(Math.random() * go.length)];
          o.tx = g[0]; o.tz = g[1]; o.lx = g[2]; o.lz = g[3]; if (Math.random() < 0.05) o.wait = 1 + Math.random() * 4;
        }
      } else { o.x += dx / d * sp; o.z += dz / d * sp; o.dir = Math.atan2(dx, dz); moving = true; }
    }
    o.av.update(dt, { x: o.x, z: o.z, y: 0, moving, still: 0.5, dir: o.dir, pose: !moving && o.wait > 1 ? 'phone' : null });
  }

  /* ---------- TayPylon: a traffic cone wrapped in caution tape ---------- */
  function makePylon(x, z) {
    const g = new T.Group(), OR = col('#ff7a1f'), YEL = col('#ffd23f'), BLK = col('#1d1b24');
    g.add(mk((a) => {
      a.bevel(-0.48, 0.06, -0.48, 0.48, 0.2, 0.48, 0.05, col('#33313d'));
      a.cyl(0, 0.18, 0, 0.4, 0.62, 0.29, 16, OR, GLOSS, false);
      a.cyl(0, 0.62, 0, 0.29, 0.8, 0.245, 16, WHITE, null, false);
      a.cyl(0, 0.8, 0, 0.245, 1.32, 0.11, 16, OR, GLOSS, false);
      a.dome(0, 1.32, 0, 0.11, OR, GLOSS);
      /* tape wound round the base */
      for (let k = 0; k < 16; k++) { const a0 = k / 16 * Math.PI * 2, a1 = (k + 1) / 16 * Math.PI * 2, r0 = 0.385, r1 = 0.355, y0 = 0.3 + Math.sin(a0) * 0.05, y1 = 0.3 + Math.sin(a1) * 0.05;
        a.quad([Math.cos(a1) * r0, y1, Math.sin(a1) * r0], [Math.cos(a0) * r0, y0, Math.sin(a0) * r0], [Math.cos(a0) * r1, y0 + 0.15, Math.sin(a0) * r1], [Math.cos(a1) * r1, y1 + 0.15, Math.sin(a1) * r1], null, k % 2 ? BLK : YEL); }
      a.quad([0.3, 0.12, 0.34], [0.42, 0.06, 0.38], [0.4, 0.3, 0.3], [0.28, 0.34, 0.26], null, YEL);
      for (const s of [-1, 1]) { a.ball(s * 0.2, 0.07, 0.44, 0.1, BLK, null, 0.7, 7, 5); a.ball(s * 0.12, 1.02, 0.17, 0.115, WHITE, null, 1.1, 9, 7); }
      a.box(-0.07, 0.7, 0.255, 0.07, 0.74, 0.28, BLK, null, F.ALL);
    }));
    const pup = new T.Group(); for (const s of [-1, 1]) { const p = mk((a) => a.ball(0, 0, 0, 0.055, BLK, null, 1.2, 6, 5), false); p.position.set(s * 0.12, 1.02, 0.275); pup.add(p); } g.add(pup);
    g.position.set(x + 0.5, 0, z + 0.5); g.scale.setScalar(0.86); scene.add(g);
    return { x, z, y: 0, g, pup, isPylon: true };
  }

  /* ---------- vehicles ---------- */
  function trainMesh(hex, n) {
    const c = col(hex), body = col('#eef0f2'), roof = col('#aeb8c4'), gl = new C.Acc();
    const g = new T.Group();
    g.add(mk((a) => {
      for (let k = 0; k < n; k++) {
        const z0 = k * 5.6, z1 = z0 + 5.4;
        a.bevel(-0.85, 0.3, z0, 0.85, 2.0, z1, 0.3, body, null, roof, C.st(23));
        a.box(-0.87, 0.62, z0 + 0.1, 0.87, 0.9, z1 + 0.02, c, null, F.SEEN | F.N);
        a.box(-0.7, 0.05, z0 + 0.4, 0.7, 0.32, z1 - 0.4, DARK, null, F.SEEN | F.N);
        for (let q = 0; q < 2; q++) a.bevel(-0.35, 2.0, z0 + 0.9 + q * 2.3, 0.35, 2.18, z0 + 2.1 + q * 2.3, 0.06, col('#8c96a4'));
        for (let q = 0; q < 4; q++) for (const s of [-1, 1]) gl.box(s > 0 ? 0.86 : -0.88, 1.05, z0 + 0.4 + q * 1.25, s > 0 ? 0.88 : -0.86, 1.5, z0 + 1.35 + q * 1.25, col('#9fdcff'), null, F.E | F.W | F.TOP);
        gl.box(-0.55, 1.05, z1 + 0.0, 0.55, 1.55, z1 + 0.03, col('#9fdcff'), null, F.S);
        for (const s of [-1, 1]) gl.ball(s * 0.55, 0.5, z1 + 0.02, 0.1, col('#fff2b0'), null, 1, 6, 4);
      }
    }));
    g.add(new T.Mesh(gl.geometry(), M.glow));
    return g;
  }
  /* trains slide in and out of tunnels: each needs its own copy of the materials with a clipping plane */
  function clipTo(obj, plane) {
    obj.traverse((o) => { if (!o.material) return; const src = o.material, m = src.clone(); m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = src.customProgramCacheKey; m.clippingPlanes = [plane]; m.shadowSide = src.shadowSide; o.material = m; });
  }
  const CARCOLS = ['#5a2418', '#2b2c2a', '#a39a86', '#565a3c', '#b86a24', '#3a4648', '#6b665a', '#7a3a22', '#20231f', '#8c8778'];
  function carMesh(k) {
    const kind = k % 7 === 3 ? 'taxi' : k % 9 === 5 ? 'van' : k % 11 === 7 ? 'bus' : 'car', c = col(kind === 'taxi' ? '#d98f1f' : kind === 'bus' ? '#8f897b' : CARCOLS[(k * 7) % CARCOLS.length]), glass = col('#161b1b'), trim = col('#1a1a17'), chrome = col('#a8a392'), gl = new C.Acc(), rd = new C.Acc();
    const L = kind === 'bus' ? 3.1 : kind === 'van' ? 1.75 : 1.62, W2 = kind === 'bus' ? 0.86 : kind === 'van' ? 0.74 : 0.68, wr = kind === 'bus' ? 0.31 : 0.265, wz = [-L * 0.62, L * 0.63], g = new T.Group();
    const key = kind + (kind === 'taxi' || kind === 'bus' ? '' : (k * 7) % CARCOLS.length), CM = A.carG || (A.carG = {}), got = CM[key]; if (got) { for (const o of got.children) { const m = new T.Mesh(o.geometry, o.material); m.position.copy(o.position); m.rotation.copy(o.rotation); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; g.add(m); } g.userData.len = L; return g; } CM[key] = g;
    g.add(mk((q) => {
      if (kind === 'bus') { q.skin([[-L, W2 * 0.94, 0.3, 1.86, 9], [-L + 0.1, W2, 0.26, 1.98, 12], [L - 0.12, W2, 0.26, 1.98, 12], [L, W2 * 0.94, 0.3, 1.9, 9]], 28, c, GLOSS, (i2, t) => (t > 0.02 && t < 0.48 ? sh(c, 1.15) : c)); q.box(-W2 - 0.012, 1.0, -L + 0.3, W2 + 0.012, 1.55, L - 0.25, glass, GLOSS, F.E | F.W); for (let z = -L + 0.3; z < L - 0.2; z += 0.72) q.box(-W2 - 0.016, 0.98, z - 0.03, W2 + 0.016, 1.57, z + 0.03, c, null, F.E | F.W); q.box(-W2 - 0.014, 0.52, -L + 0.2, W2 + 0.014, 0.66, L - 0.2, col('#d9701f'), null, F.E | F.W); for (const s of [1, -1]) q.box(-W2 * 0.86, 0.92, s > 0 ? L : -L - 0.015, W2 * 0.86, 1.62, s > 0 ? L + 0.015 : -L, glass, GLOSS, s > 0 ? F.S : F.N); for (let z = -2; z < 2.4; z += 1.5) q.bevel(-0.35, 1.97, z - 0.4, 0.35, 2.1, z + 0.4, 0.05, sh(c, 0.85)); }
      else if (kind === 'van') { q.skin([[-L, W2 * 0.9, 0.3, 1.5, 6], [-L + 0.08, W2, 0.24, 1.62, 8], [L * 0.38, W2, 0.24, 1.62, 8], [L * 0.62, W2 * 0.98, 0.24, 1.2, 6], [L * 0.86, W2 * 0.95, 0.25, 0.86, 5], [L, W2 * 0.86, 0.3, 0.7, 5]], 26, c, GLOSS); q.skin([[L * 0.36, W2 * 0.9, 0.95, 1.52, 7], [L * 0.62, W2 * 0.885, 0.9, 1.235, 6], [L * 0.72, W2 * 0.8, 0.88, 1.06, 5]], 18, glass, GLOSS); q.box(-W2 - 0.012, 1.02, L * 0.1, W2 + 0.012, 1.42, L * 0.36, glass, GLOSS, F.E | F.W); }
      else {
        q.skin([[-L, W2 * 0.84, 0.32, 0.66, 4], [-L + 0.09, W2 * 0.95, 0.24, 0.755, 5], [-L * 0.62, W2, 0.21, 0.80, 6], [0, W2, 0.2, 0.80, 7], [L * 0.45, W2, 0.21, 0.775, 6], [L * 0.78, W2 * 0.96, 0.23, 0.69, 5], [L - 0.07, W2 * 0.88, 0.25, 0.60, 4], [L, W2 * 0.76, 0.31, 0.52, 3.5]], 28, c, GLOSS);
        q.skin([[-L * 0.80, W2 * 0.72, 0.70, 0.80, 4], [-L * 0.60, W2 * 0.82, 0.72, 1.10, 5], [-L * 0.36, W2 * 0.84, 0.74, 1.205, 5.5], [L * 0.02, W2 * 0.84, 0.74, 1.215, 5.5], [L * 0.24, W2 * 0.83, 0.72, 1.09, 5], [L * 0.50, W2 * 0.78, 0.68, 0.80, 4]], 26, glass, GLOSS);
        q.skin([[-L * 0.56, W2 * 0.70, 1.105, 1.145, 4], [-L * 0.36, W2 * 0.76, 1.16, 1.222, 5], [L * 0.02, W2 * 0.76, 1.17, 1.232, 5], [L * 0.17, W2 * 0.72, 1.12, 1.165, 4]], 20, c, GLOSS);
        for (const s of [-1, 1]) { q.limb([s * W2 * 0.8, 1.14, -L * 0.17], [s * W2 * 0.86, 0.78, -L * 0.17], 0.024, 0.024, c); q.limb([s * W2 * 0.77, 1.12, L * 0.18], [s * W2 * 0.8, 0.78, L * 0.48], 0.024, 0.024, c); q.limb([s * W2 * 0.76, 1.12, -L * 0.52], [s * W2 * 0.74, 0.78, -L * 0.77], 0.026, 0.026, c); q.ball(s * (W2 + 0.05), 0.84, L * 0.4, 0.065, c, GLOSS, 0.8, 9, 6); q.box(s > 0 ? W2 - 0.002 : -W2 - 0.012, 0.60, -L * 0.24, s > 0 ? W2 + 0.012 : -W2 + 0.002, 0.625, -L * 0.12, chrome, null, F.ALL); }
        if (kind === 'taxi') { q.bevel(-0.2, 1.22, -0.36, 0.2, 1.38, -0.16, 0.04, col('#efe3c8')); for (let z = -L * 0.7; z < L * 0.7; z += 0.16) for (const s of [-1, 1]) q.box(s > 0 ? W2 : -W2 - 0.01, 0.46, z, s > 0 ? W2 + 0.01 : -W2, 0.54, z + 0.08, trim, null, F.E | F.W); }
      }
      for (const z of wz) for (const s of [-1, 1]) { q.cylX(s > 0 ? W2 - 0.19 : -W2 - 0.012, s > 0 ? W2 + 0.012 : -W2 + 0.19, wr, z, wr, 18, trim, null, sh(trim, 1.2)); q.cylX(s > 0 ? W2 - 0.1 : -W2 - 0.024, s > 0 ? W2 + 0.024 : -W2 + 0.1, wr, z, wr * 0.6, 12, chrome, GLOSS); for (let w = 0; w < 5; w++) { const an = w * 1.2566; q.limb([s * (W2 + 0.026), wr, z], [s * (W2 + 0.026), wr + Math.cos(an) * wr * 0.52, z + Math.sin(an) * wr * 0.52], 0.02, 0.016, sh(trim, 1.4)); } }
      for (const s of [1, -1]) { q.bevel(-W2 * 0.82, 0.27, s > 0 ? L - 0.02 : -L - 0.05, W2 * 0.82, 0.38, s > 0 ? L + 0.05 : -L + 0.02, 0.03, trim, null, null, null, F.ALL); q.box(-0.16, 0.39, s > 0 ? L + 0.012 : -L - 0.022, 0.16, 0.47, s > 0 ? L + 0.022 : -L - 0.012, col('#d9cba8'), null, F.S | F.N); }
    }));
    const hy = kind === 'bus' ? 0.6 : 0.5; for (const s of [-1, 1]) { gl.ball(s * W2 * 0.66, hy, L - 0.03, 0.085, C.col('#ffe6b0'), null, 0.72, 10, 7); rd.ball(s * W2 * 0.68, hy + 0.06, -L + 0.03, 0.075, C.col('#ff3a1c'), null, 0.6, 9, 6); }
    if (kind === 'taxi') gl.box(-0.16, 1.25, -0.159, 0.16, 1.35, -0.155, C.col('#ffd08a'), null, F.S);
    g.add(new T.Mesh(gl.geometry(), M.glow)); g.add(new T.Mesh(rd.geometry(), M.glow));
    const beam = new T.Mesh(A.beamG || (A.beamG = new T.PlaneGeometry(1.9, 3.4)), A.beamM || (A.beamM = C.addMat({ map: C.canvasTex(32, 64, (x) => { const gr = x.createRadialGradient(16, 60, 2, 16, 44, 40); gr.addColorStop(0, 'rgba(255,214,150,.75)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 64); }), opacity: 0.5 }))); beam.rotation.set(-Math.PI / 2, 0, Math.PI); beam.position.set(0, 0.03, L + 1.65); g.add(beam);
    g.userData.len = L; return g;
  }
  function boatMesh(hex, kind) {
    const c = col(hex), big = kind === 'ferry', L = big ? 4.2 : 1.7, w = big ? 1.5 : 0.62, h = big ? 0.8 : 0.42, deck = col('#d9a46a');
    return mk((a) => {
      /* the hull: a rounded bow at +z */
      const N = 9, top = [], bot = [];
      for (let k = 0; k <= N; k++) { const t = k / N * Math.PI, bx = Math.cos(t) * w, bz = L * 0.35 + Math.sin(t) * L * 0.65; top.push([bx, h, bz]); bot.push([bx * 0.72, -0.25, L * 0.3 + Math.sin(t) * L * 0.5]); }
      const T0 = [[w, h, -L], ...top, [-w, h, -L]], B0 = [[w * 0.72, -0.25, -L * 0.95], ...bot, [-w * 0.72, -0.25, -L * 0.95]];
      for (let k = 0; k < T0.length; k++) { const n = (k + 1) % T0.length; a.quad(B0[n], B0[k], T0[k], T0[n], null, c, GLOSS); const lift = (p, y) => [p[0], y, p[2]]; a.quad(lift(T0[n], h - 0.12), lift(T0[k], h - 0.12), lift(T0[k], h + 0.02), lift(T0[n], h + 0.02), null, WHITE); }
      const mid0 = [0, h - 0.04, 0]; for (let k = 0; k < T0.length; k++) { const n = (k + 1) % T0.length, p = [T0[k][0] * 0.92, h - 0.04, T0[k][2] * 0.96], q = [T0[n][0] * 0.92, h - 0.04, T0[n][2] * 0.96]; a.tri(mid0, q, p, [0, 1, 0], deck, C.st(22)); }
      if (kind === 'sail') { a.cyl(0, h, 0.1, 0.05, 3.4, 0.03, 6, col('#9a6a40')); a.tri([0, 3.2, 0.1], [0, 0.75, 0.15], [0, 0.75, -1.4], [1, 0, 0], WHITE); a.tri([0, 3.2, 0.1], [0, 0.75, -1.4], [0, 0.75, 0.15], [-1, 0, 0], WHITE); a.tri([0.01, 2.9, 0.2], [0.01, 0.8, 1.5], [0.01, 0.8, 0.22], [1, 0, 0], c); a.tri([-0.01, 2.9, 0.2], [-0.01, 0.8, 0.22], [-0.01, 0.8, 1.5], [-1, 0, 0], c); }
      else if (big) { a.bevel(-1.05, h, -L * 0.8, 1.05, 2.0, L * 0.3, 0.14, WHITE, null, col('#f4f0e6')); a.box(-1.07, 1.2, -L * 0.72, 1.07, 1.62, L * 0.24, col('#3f5f8f'), null, F.E | F.W | F.S | F.N); a.bevel(-0.75, 2.0, -L * 0.3, 0.75, 2.8, L * 0.22, 0.12, WHITE, null, c); a.box(-0.77, 2.25, -L * 0.24, 0.77, 2.55, L * 0.16, col('#3f5f8f'), null, F.ALL); a.cyl(0, 2.0, -L * 0.55, 0.36, 3.3, 0.32, 12, col('#e84a5f'), GLOSS); a.cyl(0, 3.0, -L * 0.55, 0.36, 3.2, 0.36, 12, WHITE, null, false); }
      else { a.bevel(-0.38, h, -0.7, 0.38, h + 0.75, 0.25, 0.1, WHITE, null, c); a.box(-0.39, h + 0.28, -0.6, 0.39, h + 0.56, 0.26, col('#3f5f8f'), null, F.ALL); }
      for (const s of [-1, 1]) a.torusZ(s * (w + 0.02), h - 0.1, -L * 0.4, 0.14, 0.05, 8, 4, col('#ff8a3d'));
    });
  }

  /* ---------- signs: stencil lettering on painted, scuffed boards ---------- */
  const scuff = (g, x, y, w, h, n, seed) => { const R = C.rng(seed || 5); for (let k = 0; k < n; k++) { g.fillStyle = R() < 0.6 ? 'rgba(20,16,10,' + (0.05 + R() * 0.12) + ')' : 'rgba(255,240,210,' + (0.03 + R() * 0.07) + ')'; const s = 1 + R() * R() * h * 0.12; g.fillRect(x + R() * w, y + R() * h, s * (1 + R() * 3), s * 0.6); } };
  function board(g, x, y, w, h, text, o) {
    o = o || {}; const r = Math.min(w, h) * 0.08; g.save(); g.beginPath(); g.roundRect(x + 1, y + 1, w - 2, h - 2, r); g.clip();
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(x, y, w, h); }
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = h * 0.05; g.beginPath(); g.roundRect(x + h * 0.08, y + h * 0.08, w - h * 0.16, h - h * 0.16, r * 0.7); g.stroke(); }
    let fs = h * (o.size || 0.62); const f = () => { g.font = fs + 'px ' + (o.font || FONT); }; f(); while (g.measureText(text).width > w * 0.86 && fs > 6) { fs *= 0.96; f(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; const cx = x + w / 2, cy = y + h / 2 + fs * 0.05;
    if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = h * 0.22; }
    if (o.shadow) { g.fillStyle = o.shadow; g.fillText(text, cx + fs * 0.05, cy + fs * 0.06); }
    g.fillStyle = o.fg || '#efe3c8'; g.fillText(text, cx, cy); if (o.glow) g.fillText(text, cx, cy); g.shadowBlur = 0; if (o.bg && !o.glow) scuff(g, x, y, w, h, w * h / 260, C.hash(text)); g.restore();
  }
  A.board = board;
  function signTex(text, w, h, o) {
    const px = 72, cw = Math.round(w * px), ch = Math.round(h * px), tex = C.canvasTex(cw, ch, (g) => board(g, 0, 0, cw, ch, text, o)); live.push(() => { const g = tex.userData.g; g.clearRect(0, 0, cw, ch); board(g, 0, 0, cw, ch, text, o); tex.needsUpdate = true; }); return tex;
  }
  A.sign = signTex;
  const place = (tex, s, w, h, glow, tilted) => C.sign(scene, tex, s.x, s.y, s.z, w, h, glow, tilted);

  const PW = 2.1, PH = 2.5;
  function paper(g, x, y, w, h, c, seed) { const R = C.rng(seed || 9); g.fillStyle = c; g.beginPath(); const e = 7, N = 14; g.moveTo(x, y + R() * e); for (let k = 1; k <= N; k++) g.lineTo(x + w * k / N, y + R() * e); for (let k = 1; k <= N; k++) g.lineTo(x + w - R() * e, y + h * k / N); for (let k = N - 1; k >= 0; k--) g.lineTo(x + w * k / N, y + h - R() * e); for (let k = N - 1; k > 0; k--) g.lineTo(x + R() * e, y + h * k / N); g.closePath(); g.fill(); }
  const strip = (g, x, y, w, r) => { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = 'rgba(222,208,160,.82)'; g.fillRect(-w / 2, -14, w, 28); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(-w / 2, -14, w, 8); g.restore(); };
  function drawPoster(g, cw, ch, game, img, gotd, bare) {
    g.clearRect(0, 0, cw, ch); const k = cw / 420;
    g.save(); g.scale(k, k); const W = 420, H = ch / k;
    if (!game) { g.fillStyle = '#23221c'; g.fillRect(10, 14, W - 20, H - 26); for (const [y, r] of [[H * 0.36, -0.14], [H * 0.62, 0.1]]) { g.save(); g.translate(W / 2, y); g.rotate(r); g.fillStyle = '#e2832f'; g.fillRect(-W, -30, W * 2, 60); g.fillStyle = '#17150f'; for (let q = -12; q < 12; q++) { g.beginPath(); g.moveTo(q * 46, 30); g.lineTo(q * 46 + 22, 30); g.lineTo(q * 46 + 52, -30); g.lineTo(q * 46 + 30, -30); g.fill(); } g.restore(); } g.fillStyle = '#efe3c8'; g.font = '46px ' + FONT; g.textAlign = 'center'; g.fillText('COMING SOON', W / 2, H * 0.52); g.restore(); return; }
    paper(g, 8, 12, W - 16, H - 22, '#e9ddc2', C.hash(game.code)); g.fillStyle = gotd ? '#e2832f' : ['#6e7340', '#17150f', '#e2832f'][C.hash(game.code) % 3]; g.fillRect(14, 20, W - 28, 34); g.fillStyle = '#efe3c8'; g.font = '21px ' + FONT; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(game.code || '', 26, 45); g.textAlign = 'right'; g.fillText('C0VE', W - 26, 45);
    const iy = 62, ih = H - 62 - 122; g.save(); g.beginPath(); g.rect(24, iy, W - 48, ih); g.clip(); g.fillStyle = '#2e3223'; g.fillRect(24, iy, W - 48, ih); if (img) { const r = Math.max((W - 48) / img.width, ih / img.height), w = img.width * r, h = img.height * r; g.drawImage(img, 24 + (W - 48 - w) / 2, iy + (ih - h) / 2, w, h); } g.restore(); g.strokeStyle = '#17150f'; g.lineWidth = 6; g.strokeRect(24, iy, W - 48, ih);
    g.fillStyle = '#17150f'; g.textAlign = 'left'; const ws = game.title.toUpperCase().split(' '); let L = [game.title.toUpperCase()], fs = 58; const f = () => { g.font = fs + 'px ' + FONT; }; f(); if (g.measureText(L[0]).width > W - 52 && ws.length > 1) { const m = Math.ceil(ws.length / 2); L = [ws.slice(0, m).join(' '), ws.slice(m).join(' ')]; fs = 48; f(); } while (Math.max(...L.map((l) => g.measureText(l).width)) > W - 52 && fs > 20) { fs -= 2; f(); }
    const y0 = iy + ih + (L.length > 1 ? fs * 0.98 : 74); if (!bare) L.forEach((l, q) => g.fillText(l, 26, y0 + q * fs * 0.95)); scuff(g, 10, 14, W - 20, H - 26, 160, C.hash(game.title));
    strip(g, 40, 20, 92, -0.6); strip(g, W - 40, 20, 92, 0.6);
    if (gotd) { g.save(); g.translate(W - 104, iy + ih - 18); g.rotate(-0.1); g.fillStyle = '#e2832f'; g.strokeStyle = '#17150f'; g.lineWidth = 5; g.beginPath(); g.roundRect(-88, -26, 176, 52, 8); g.fill(); g.stroke(); g.fillStyle = '#17150f'; g.font = '30px ' + FONT; g.textAlign = 'center'; g.fillText('2X XP TODAY', 0, 11); g.restore(); }
    g.restore();
  }
  A.drawPoster = drawPoster;

  A.init = function (sc, mats, w) {
    scene = sc; M = mats; world = w;
    const S = world.spots;
    /* --- booth posters: boards that lean back to face you --- */
    const games = C.B.games(), gotd = C.B.gotd();
    A.boothGames = world.booths.map((b, k) => games[k] || null);
    const pw = 420, ph = Math.round(420 * PH / PW), lean = Math.PI / 2 - C.PITCH;
    world.booths.forEach((b, k) => {
      const game = A.boothGames[k], p = b.poster, isG = !!game && game.code === gotd;
      const tex = C.canvasTex(pw, ph, (g) => drawPoster(g, pw, ph, game, null, isG, true)), draw = (img) => { drawPoster(tex.userData.g, pw, ph, game, img, isG, true); tex.needsUpdate = true; };
      live.push(() => draw(b.img || null)); if (game && game.shot) { const img = new Image(); img.onload = () => { b.img = img; draw(img); }; img.src = game.shot; }
      /* the poster hangs on a plywood board that leans back towards you, with a lamp over it */
      const g = new T.Group(); g.position.set(p.x, p.y + PH / 2 * 0.82, p.z); g.rotation.x = -lean * 0.45; scene.add(g);
      g.add(mk((q) => { q.bevel(-PW / 2 - 0.1, -PH / 2 - 0.1, -0.09, PW / 2 + 0.1, PH / 2 + 0.1, -0.01, 0.025, col(isG ? '#c9682a' : '#8a6a42'), C.st(22), null, null, F.ALL); for (const s of [-1, 1]) q.limb([s * 0.8, -PH / 2 - 1.2, -0.12], [s * 0.8, PH / 2, -0.1], 0.045, 0.045, col('#4d4a42')); q.limb([0, PH / 2 + 0.08, -0.06], [0, PH / 2 + 0.3, 0.32], 0.025, 0.025, DARK); q.cyl(0, PH / 2 + 0.2, 0.36, 0.17, PH / 2 + 0.32, 0.05, 12, DARK); }));
      const pm = new T.Mesh(new T.PlaneGeometry(PW, PH), new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); C.keepAlpha(pm.material); pm.position.z = 0.02; g.add(pm); b.paper = pm;
      const lm = new C.Acc(); lm.ball(0, PH / 2 + 0.19, 0.36, 0.075, C.col('#ffe0a8'), null, 1, 8, 6); g.add(new T.Mesh(lm.geometry(), M.glow));
      /* the poster folds down while you stand behind it, so it never covers you */
      let up = 1; tick.push((dt) => { const dz = p.z - C.me.z - 0.5, hide = Math.abs(C.me.x + 0.5 - p.x) < PW / 2 + 0.6 && dz > 0.3 && dz < (p.y + PH) * 1.12; if (up === (hide ? 0 : 1)) return; up += ((hide ? 0 : 1) - up) * Math.min(1, dt * 9); if (Math.abs(up - (hide ? 0 : 1)) < 0.01) up = hide ? 0 : 1; b.down = up < 0.5; g.visible = up > 0.03; g.scale.y = Math.max(0.03, up); g.position.y = p.y + PH / 2 * 0.82 * g.scale.y; });
      b.mesh = g; b.game = game; A.papers = (A.papers || []).concat(pm.material);
      if (isG) {
        const gm = C.addMat({ color: 0xff9a3a, opacity: 0.5 }), glow = new T.Mesh(new T.RingGeometry(0.62, 0.95, 40), gm); glow.rotation.x = -Math.PI / 2; glow.position.set(b.mat.x + 0.5, 0.05, b.mat.z + 0.5); scene.add(glow);
        const ar = mk((q) => { q.cyl(0, 0, 0, 0.02, 0.34, 0.26, 4, col('#e2832f'), GLOSS); }); ar.position.set(b.mat.x + 0.5, 2.2, b.mat.z + 0.5); scene.add(ar);
        tick.push((dt, t) => { gm.opacity = 0.3 + 0.22 * Math.sin(t * 2.4); glow.scale.setScalar(1 + 0.08 * Math.sin(t * 2.4)); ar.position.y = 2.1 + Math.sin(t * 2.4) * 0.12; ar.rotation.y = t; }); A.gotdBooth = b;
      }
    });
    /* --- store signs --- */
    world.stores.forEach((s) => {
      const neon = s.s.id === 'neon', lt = s.s.sign === '#f0ead4';
      place(signTex(s.s.name.toUpperCase(), s.sign.w, 0.95, neon ? { bg: '#14100f', fg: '#ff86c8', glow: '#ff2e88' } : { bg: lt ? '#e2d6b8' : C.streetHex(s.s.col), fg: lt ? '#17150f' : '#efe3c8', border: lt ? '#17150f' : '#efe3c8', shadow: lt ? null : '#17150f' }), s.sign, s.sign.w, 0.95, true);
    });
    /* --- named signs --- */
    [
      [S.hallSign, 'HALL OF FAME', 8, 1.1, { fg: '#5a4326', size: 0.8 }],
      [S.stationSign, 'CENTRAL STATION', 9, 1.1, { bg: '#2a2822', fg: '#efe3c8', border: '#e2832f' }, true],
      [S.courtSign, 'THE COURT', 4.2, 1.0, { bg: '#17150f', fg: '#ffb066', glow: '#ff7a1a' }, true],
      [S.marketSign, 'MARKET HALL', 5.2, 1.0, { bg: '#4d5232', fg: '#efe3c8', border: '#efe3c8' }, true],
      [S.gateSign, 'CHINATOWN', 4.2, 1.0, { bg: '#8a2a18', fg: '#ffc66a', border: '#ffc66a' }, true],
      [S.deckSign, 'OBSERVATION DECK', 5.6, 0.8, { bg: '#17150f', fg: '#ffd9a0', border: '#e2832f' }, true],
      [S.ferrySign, 'FERRY', 1.9, 0.7, { bg: '#33443f', fg: '#efe3c8', border: '#efe3c8' }, true],
      [S.conservatory, 'CONSERVATORY', 4.6, 0.8, { bg: '#4d5232', fg: '#efe3c8', border: '#efe3c8' }, true],
      [S.gates, 'LOBBIES', 2.4, 0.8, { bg: '#17150f', fg: '#ff9a4d', glow: '#ff7a1a' }, true]
    ].forEach(([s, t, w2, h, o, glow]) => { if (s) place(signTex(t, w2, h, o), s, w2, h, !!glow); });
    if (S.marquee) {
      place(signTex('NOW SHOWING: C0VE CITY', S.marquee.w, 0.94, { bg: '#efe3c8', fg: '#17150f' }), S.marquee, S.marquee.w, 0.94, true);
      const vw = 96, vh = 400, dv = (g) => { g.fillStyle = '#6a2214'; g.fillRect(0, 0, vw, vh); g.strokeStyle = '#ffc66a'; g.lineWidth = 6; g.strokeRect(6, 6, vw - 12, vh - 12); g.shadowColor = '#ff9a3a'; g.shadowBlur = 16; g.fillStyle = '#ffe6b0'; g.font = '78px ' + FONT; g.textAlign = 'center'; 'LAKE'.split('').forEach((c2, k) => g.fillText(c2, 48, 90 + k * 92)); g.shadowBlur = 0; }, vt = C.canvasTex(vw, vh, dv); live.push(() => { dv(vt.userData.g); vt.needsUpdate = true; });
      place(vt, S.theatre, S.theatre.w, S.theatre.h, true);
    }
    /* --- shop names, wheat-pasted posters and graffiti: one sheet, one mesh --- */
    {
      const SH = 2048, sheet = document.createElement('canvas'); sheet.width = sheet.height = SH; const g = sheet.getContext('2d'), names = ['CORNER DELI', 'RECORDS', 'SNEAKER LAB', 'NOODLES', 'BOOKS', 'BARBER', 'PIZZA', 'ARCADE', 'COFFEE', 'SKATE SHOP', 'LAUNDROMAT', 'THRIFT', 'BAGELS', 'CAMERA REPAIR', 'GROCERY', 'COMICS', 'DONUTS', 'HARDWARE', 'TACOS', 'PRINT SHOP', 'BIKES', 'FLOWERS', 'VINYL', 'DUMPLINGS', 'TATTOO', 'PAWN', 'KEYS CUT HERE', 'SUBS'];
      const tags = ['C0VE', 'KRILL', 'TAY', 'LAGOON', 'W', 'GG', 'PUFF', 'NO CAP', '97', 'C0VE', 'FLUX', 'LOCKED IN'], pals = [['#efe3c8', '#8a6a52'], ['#e2832f', '#a8452a'], ['#9aa05c', '#4d5232'], ['#d9cba8', '#e2832f']], bgs = [['#6e7340', '#efe3c8'], ['#17150f', '#e2832f'], ['#e2832f', '#17150f'], ['#efe3c8', '#17150f'], ['#8a2f1c', '#efe3c8'], ['#33443f', '#efe3c8']];
      const gl2 = C.B.games().filter((x) => x.shot), imgs = {}, uv = { s: [], p: [], g: [] };
      for (let k = 0; k < 28; k++) uv.s.push([(k % 4) * 512 + 2, Math.floor(k / 4) * 78 + 2, 508, 74]); for (let k = 0; k < 16; k++) uv.p.push([(k % 8) * 256 + 3, 552 + Math.floor(k / 8) * 330 + 3, 250, 322]); for (let k = 0; k < 12; k++) uv.g.push([(k % 4) * 512 + 4, 1216 + Math.floor(k / 4) * 268 + 4, 504, 258]);
      const drawAll = () => {
        g.clearRect(0, 0, SH, SH); names.forEach((n, k) => { const [x, y, w, h] = uv.s[k], [b, f] = bgs[(k * 5 + 1) % 6]; board(g, x, y, w, h, n, { bg: b, fg: f, border: k % 3 ? null : f, size: 0.68 }); });
        uv.p.forEach(([x, y, w, h], k) => { g.save(); g.translate(x, y); const gm = gl2.length ? gl2[k % gl2.length] : null; if (gm && k % 4 !== 3) { const c = document.createElement('canvas'); c.width = 250; c.height = 322; drawPoster(c.getContext('2d'), 250, 322, gm, imgs[gm.code] || null, false); g.drawImage(c, 0, 0); } else { const [b, f] = bgs[(k * 3) % 6]; paper(g, 6, 6, w - 12, h - 12, b, k + 3); g.fillStyle = f; g.textAlign = 'center'; g.font = '64px ' + MARK; g.save(); g.translate(w / 2, h * 0.42); g.rotate(-0.08); g.fillText('C0VE', 0, 0); g.restore(); g.font = '25px ' + FONT; ['EST. 2026', 'RACE TONIGHT', 'OPEN LATE', 'POST NO BILLS'].forEach((q, z) => { if (z === (k >> 2) % 4) g.fillText(q, w / 2, h * 0.66); }); g.fillStyle = f; g.fillRect(24, h * 0.76, w - 48, 8); scuff(g, 0, 0, w, h, 140, k + 7); strip(g, 26, 16, 60, -0.7); strip(g, w - 26, 16, 60, 0.7); } g.restore(); });
        uv.g.forEach(([x, y, w, h], k) => { const [hi, lo] = pals[k % 4], R = C.rng(k * 77 + 5), t = tags[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2, y + h * 0.5); for (let q = 0; q < 30; q++) { g.fillStyle = q % 3 ? 'rgba(200,120,60,.5)' : 'rgba(160,130,100,.45)'; g.beginPath(); g.arc((R() - 0.5) * w * 0.94, (R() - 0.5) * h * 0.8, 1.5 + R() * R() * 13, 0, 7); g.fill(); } g.rotate((R() - 0.5) * 0.12); let fs = 210; const f = () => { g.font = fs + 'px ' + MARK; }; f(); while (g.measureText(t).width > w * 0.84) { fs -= 6; f(); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(200,190,170,.85)'; g.lineWidth = fs * 0.24; g.strokeText(t, 0, 6); g.strokeStyle = '#14120d'; g.lineWidth = fs * 0.16; g.strokeText(t, 0, 6); const gr = g.createLinearGradient(0, -fs * 0.4, 0, fs * 0.4); gr.addColorStop(0, hi); gr.addColorStop(1, lo); g.fillStyle = gr; g.fillText(t, 0, 6); g.globalAlpha = 0.5; g.strokeStyle = '#fff6e0'; g.lineWidth = 3; g.strokeText(t, -3, 2); g.globalAlpha = 1; g.fillStyle = lo; for (let q = 0; q < 6; q++) { const dx = (R() - 0.5) * w * 0.6, dl = 20 + R() * h * 0.26; g.fillRect(dx, fs * 0.22, 4 + R() * 4, dl); g.beginPath(); g.arc(dx + 3, fs * 0.22 + dl, 5, 0, 7); g.fill(); } g.restore(); });
      };
      drawAll(); const tex = new T.CanvasTexture(sheet); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; const again = () => { drawAll(); tex.needsUpdate = true; }; live.push(again);
      let left = gl2.length; gl2.forEach((x) => { const im = new Image(); im.onload = () => { imgs[x.code] = im; if (--left === 0) again(); }; im.onerror = () => { if (--left === 0) again(); }; im.src = x.shot; });
      const V2 = [], N2 = [], UV = [], IX = []; let gk = 0, pk = 0;
      world.decals.forEach((d) => { const r = d.k === 's' ? uv.s[d.n % 28] : d.k === 'p' ? uv.p[(d.n != null ? d.n : pk++ * 5) % 16] : uv.g[(d.n != null ? d.n : gk++ * 5) % 12], n = V2.length / 3, x0 = d.x - d.w / 2, x1 = d.x + d.w / 2, u0 = r[0] / SH, u1 = (r[0] + r[2]) / SH, v1 = 1 - r[1] / SH, v0 = 1 - (r[1] + r[3]) / SH, tl = d.r || 0; if (d.flat) { V2.push(x0, d.y, d.z + d.h / 2, x1, d.y, d.z + d.h / 2, x1, d.y, d.z - d.h / 2, x0, d.y, d.z - d.h / 2); for (let q = 0; q < 4; q++) N2.push(0, 1, 0); } else { V2.push(x0, d.y - tl, d.z, x1, d.y + tl, d.z, x1, d.y + d.h + tl, d.z, x0, d.y + d.h - tl, d.z); for (let q = 0; q < 4; q++) N2.push(0, 0, 1); } UV.push(u0, v0, u1, v0, u1, v1, u0, v1); IX.push(n, n + 1, n + 2, n, n + 2, n + 3); });
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(V2, 3)); bg.setAttribute('normal', new T.Float32BufferAttribute(N2, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); bg.setAttribute('aStyle', new T.Float32BufferAttribute(new Float32Array(V2.length / 3 * 4), 4)); bg.setIndex(IX);
      const dm = new T.Mesh(bg, C.keepAlpha(C.texMat({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }))); dm.receiveShadow = true; dm.frustumCulled = false; dm.renderOrder = 1; scene.add(dm);
    }
    /* --- rooftop billboards: one mesh, with every picture on one sheet --- */
    if (world.billboards.length) {
      const bw = 40, bh = 30, N = 12, ICON = [
        ['#fff3a8', '#3d9ae8', 'up'], ['#5a34a8', '#ffe27a', 'cup'], ['#f05a8c', '#fff0a8', 'heart'], ['#fff3a8', '#3d9ae8', 'ring'], ['#2fae9a', '#fff6e2', 'fish'], ['#ff8a3d', '#fff6e2', 'C0VE'],
        ['#3d6ae0', '#ffe27a', 'bolt'], ['#ffd0e0', '#e84a5f', 'star'], ['#23304e', '#7cff9a', 'PLAY'], ['#b8f0d8', '#2a7a6a', 'cone'], ['#fff6e2', '#e84a5f', 'smile'], ['#8a5ad0', '#ffffff', 'note']];
      const sheet = C.canvasTex(bw * N, bh, (g) => { ICON.forEach(([bg, fg, k], q) => {
        const X = q * bw, R = (x, y, w2, h2, c) => { g.fillStyle = c; g.fillRect(X + x, y, w2, h2); }, disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1) R(cx + x, cy + y, 1, 1, c); };
        R(0, 0, bw, bh, '#2a2833'); R(1, 1, bw - 2, bh - 2, '#ffffff'); R(2, 2, bw - 4, bh - 4, bg); g.globalAlpha = 0.35; disc(20, 15, 11, '#ffffff'); g.globalAlpha = 1;
        const cx = 20, cy = 15;
        if (k === 'up') { for (let y = 0; y < 9; y++) R(cx - y, 6 + y, y * 2 + 1, 1, fg); R(cx - 3, 15, 7, 8, fg); }
        else if (k === 'cup') { R(cx - 6, 6, 13, 3, fg); for (let y = 0; y < 7; y++) R(cx - 6 + (y >> 1), 9 + y, 13 - (y >> 1) * 2, 1, fg); R(cx - 9, 7, 3, 5, fg); R(cx + 7, 7, 3, 5, fg); R(cx - 1, 16, 3, 5, fg); R(cx - 5, 21, 11, 3, fg); }
        else if (k === 'heart') { disc(cx - 4, 11, 4, fg); disc(cx + 4, 11, 4, fg); for (let y = 0; y < 10; y++) R(cx - 9 + y, 12 + y, 19 - y * 2, 1, fg); }
        else if (k === 'ring') { disc(cx, cy, 9, fg); disc(cx, cy, 4, bg); }
        else if (k === 'fish') { for (let x = -8; x <= 6; x++) { const h2 = Math.round(Math.sqrt(Math.max(0, 64 - (x + 1) * (x + 1))) * 0.7); R(cx + x, cy - h2, 1, h2 * 2 + 1, fg); } for (let x = 0; x < 6; x++) R(cx + 6 + x, cy - x, 1, x * 2 + 1, fg); R(cx - 5, cy - 2, 2, 2, bg); }
        else if (k === 'bolt') { for (let y = 0; y < 10; y++) R(cx + 2 - (y >> 1), 4 + y, 5, 1, fg); R(cx - 4, 13, 12, 3, fg); for (let y = 0; y < 10; y++) R(cx + 2 - (y >> 1) - 1, 15 + y, Math.max(1, 5 - (y >> 1)), 1, fg); }
        else if (k === 'star') { for (let y = -10; y <= 9; y++) for (let x = -10; x <= 10; x++) { const r = Math.hypot(x, y), t = Math.atan2(x, -y), m = Math.abs(((t / (Math.PI * 2 / 5)) % 1 + 1.5) % 1 - 0.5) * 2, lim = 10.5 - (10.5 - 4.4) * (1 - Math.abs(m - 0)) * 0 - 6 * (1 - Math.abs(1 - m)) * 0; const mm = Math.abs(((t + Math.PI / 5) % (Math.PI * 2 / 5) + Math.PI * 2 / 5) % (Math.PI * 2 / 5) - Math.PI / 5) / (Math.PI / 5); if (r <= 10.5 * (1 - mm) + 4.4 * mm) R(cx + x, cy + y, 1, 1, fg); } }
        else if (k === 'cone') { for (let y = 0; y < 10; y++) R(cx - 5 + (y >> 1), 15 + y, 11 - (y >> 1) * 2, 1, '#d49a52'); disc(cx - 3, 11, 5, '#ff9ec4'); disc(cx + 3, 11, 5, '#ffffff'); disc(cx, 7, 4, fg); }
        else if (k === 'smile') { disc(cx, cy, 10, fg); R(cx - 5, 11, 2, 4, bg); R(cx + 4, 11, 2, 4, bg); for (let x = -5; x <= 5; x++) R(cx + x, 18 + Math.round(3 - x * x / 9), 1, 2, bg); }
        else if (k === 'note') { R(cx - 2, 6, 2, 14, fg); R(cx + 7, 5, 2, 13, fg); R(cx - 2, 5, 11, 4, fg); disc(cx - 4, 20, 3, fg); disc(cx + 5, 18, 3, fg); }
        else { const sc = C.pixFit(k, bw - 6, 16, 2); C.pixText(g, k, X + (bw - C.pixWidth(k, sc)) / 2, Math.round((bh - 7 * sc) / 2), sc, fg, 'rgba(0,0,0,.3)'); }
      }); }, true);
      const P2 = [], UV = [], IX = [], cL = Math.cos(lean), sL = Math.sin(lean);
      world.billboards.forEach((b, q) => { const y1 = b.y + cL * b.h, z1 = b.z - sL * b.h, u0 = (b.k % N) / N, u1 = (b.k % N + 1) / N, n = q * 4; P2.push(b.x - b.w / 2, b.y, b.z, b.x + b.w / 2, b.y, b.z, b.x + b.w / 2, y1, z1, b.x - b.w / 2, y1, z1); UV.push(u0, 0, u1, 0, u1, 1, u0, 1); IX.push(n, n + 1, n + 2, n, n + 2, n + 3); });
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(P2, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); bg.setIndex(IX);
      const bm = new T.Mesh(bg, new T.MeshBasicMaterial({ map: sheet, toneMapped: false })); bm.frustumCulled = false; scene.add(bm); A.boards = bm;
    }
    /* --- the station clock shows the real time --- */
    if (S.clock) {
      const n = 96, tex = C.canvasTex(n, n, () => {});
      const m = C.sign(scene, tex, S.clock.x, S.clock.y - S.clock.r, S.clock.z + 0.06, S.clock.r * 2, S.clock.r * 2, false);
      let was = -1; const draw = () => { const d = new Date(), k = d.getHours() * 60 + d.getMinutes(); if (k === was) return; was = k; const g = tex.userData.g, c = n / 2; g.clearRect(0, 0, n, n);
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x + 0.5 - c, y + 0.5 - c); if (r < c) { g.fillStyle = r > c - 5 ? '#8a6a3a' : '#efe3c8'; g.fillRect(x, y, 1, 1); } }
        g.fillStyle = '#2a2833'; for (let q = 0; q < 12; q++) { const a = q / 12 * Math.PI * 2; g.fillRect(Math.round(c + Math.sin(a) * (c - 12) - 2), Math.round(c - Math.cos(a) * (c - 12) - 2), 4, 4); }
        const hand = (a, l, th, cc) => { g.fillStyle = cc; for (let s = 0; s <= l; s += 0.5) g.fillRect(Math.round(c + Math.sin(a) * s - th / 2), Math.round(c - Math.cos(a) * s - th / 2), th, th); };
        hand((d.getHours() % 12 + d.getMinutes() / 60) / 12 * Math.PI * 2, c * 0.45, 7, '#17150f'); hand(d.getMinutes() / 60 * Math.PI * 2, c * 0.68, 4, '#a8452a'); tex.needsUpdate = true; };
      draw(); let ct = 0; tick.push((dt) => { ct += dt; if (ct > 5) { ct = 0; draw(); } });
    }
    /* --- the coming soon sign where the square is closed off --- */
    [[S.soon, 6.8, 1.35]].forEach(([s, w2, h]) => { if (s) place(signTex('COMING SOON', w2, h, { bg: '#e2832f', fg: '#17150f', border: '#17150f' }), s, w2, h, true); });
    /* --- the signpost in the square: planks cut to a point, facing where they lead --- */
    if (S.signpost) {
      const s = S.signpost, pw = 3.3, ph2 = 0.66, plank = (text, way, bg, fg) => { const cw = 330, ch = 66, dr = (g) => { g.clearRect(0, 0, cw, ch); const l = way === 'l', q = way === 'l' || way === 'r'; g.beginPath(); if (!q) g.roundRect(3, 4, cw - 6, ch - 8, 5); else if (l) { g.moveTo(34, 4); g.lineTo(cw - 4, 4); g.lineTo(cw - 4, ch - 4); g.lineTo(34, ch - 4); g.lineTo(3, ch / 2); } else { g.moveTo(4, 4); g.lineTo(cw - 34, 4); g.lineTo(cw - 3, ch / 2); g.lineTo(cw - 34, ch - 4); g.lineTo(4, ch - 4); } g.closePath(); g.fillStyle = bg; g.fill(); g.save(); g.clip(); scuff(g, 0, 0, cw, ch, 60, C.hash(text)); g.restore(); g.lineWidth = 4; g.strokeStyle = '#17150f'; g.stroke();
        g.fillStyle = g.strokeStyle = fg; let fs = 50; g.font = fs + 'px ' + FONT; while (g.measureText(text).width > 250 && fs > 14) { fs -= 2; g.font = fs + 'px ' + FONT; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cw / 2 + (l ? 14 : way === 'r' ? -12 : -18), ch / 2 + 3);
        if (!q) { const x = cw - 34, y = ch / 2; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; g.beginPath(); if (way === 'd') { g.moveTo(x, y - 16); g.lineTo(x, y + 14); g.moveTo(x - 11, y + 4); g.lineTo(x, y + 15); g.lineTo(x + 11, y + 4); } else { g.moveTo(x, y + 16); g.lineTo(x, y - 14); g.moveTo(x - 11, y - 4); g.lineTo(x, y - 15); g.lineTo(x + 11, y - 4); } g.stroke(); } };
        const tex = C.canvasTex(cw, ch, dr); live.push(() => { dr(tex.userData.g); tex.needsUpdate = true; }); return tex; };
      A.planks = [['SHOPS', 'r', '#e2832f', '#17150f', 0.45, 'Shops'], ['CHINATOWN', 'r', '#a8452a', '#efe3c8', 0.45, 'Chinatown'], ['BEACH', 'l', '#33605e', '#efe3c8', -0.45, 'Beach'], ['BOARDS', 'l', '#efe3c8', '#17150f', -0.45, 'Leaderboards'], ['SUBWAY', 'd', '#4d5232', '#efe3c8', 0, 'Subway']].map(([t, w, bg, fg, dx, go], k) => { const m = C.sign(scene, plank(t, w, bg, fg), s.x + dx, s.y + 3.1 - k * 0.8, s.z + 0.012 * k, pw, ph2 * 1.16, true); m.userData.go = go; return m; });
    }
    /* --- the C0VE title: the picture's top part goes on the wall and the rest lies on the ground. It's stretched just
       enough that it has the homepage's exact proportions from this camera --- */
    if (S.title && C.TITLE) {
      const t = S.title, im = new Image(); im.onload = () => {
        const iw = im.width, ih = im.height, unit = t.w / iw, cut = Math.round(t.top * Math.cos(C.PITCH) / unit), part = (y, h) => C.canvasTex(iw, h, (g) => g.drawImage(im, 0, -y)), own = (m) => { m.material.emissiveMap = m.material.map; m.material.emissive.set(0x707070); m.material.color.set(0xa0a0a0); return m; };
        own(C.sign(scene, part(0, cut), t.x, 0, t.z, t.w, t.top, false));
        if (ih > cut) { const d = (ih - cut) * unit / Math.sin(C.PITCH), m = own(C.sign(scene, part(cut, ih - cut), t.x, 0, t.z, t.w, d, false)); m.rotation.x = -Math.PI / 2; m.position.set(t.x, 0.02, t.z + d / 2); m.updateMatrix(); }
      }; im.src = C.TITLE;
    }
    /* --- the mural: the C0VE logo, sprayed across Heardport's brick wall --- */
    if (S.mural) {
      const mw = 1400, mh = Math.round(1400 * S.mural.h / S.mural.w), dm = (g) => { const R = C.rng(42); g.clearRect(0, 0, mw, mh); g.save(); g.translate(mw / 2, mh * 0.5); for (let q = 0; q < 70; q++) { g.fillStyle = q % 3 ? 'rgba(196,140,96,.55)' : 'rgba(226,131,47,.5)'; g.beginPath(); g.arc((R() - 0.5) * mw * 0.9, (R() - 0.5) * mh * 0.86, 3 + R() * R() * 34, 0, 7); g.fill(); } g.rotate(-0.045); g.font = '430px ' + MARK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [w2, c2] of [[92, 'rgba(214,206,188,.95)'], [66, '#14120d']]) { g.strokeStyle = c2; g.lineWidth = w2; g.strokeText('C0VE', 0, 20); } const gr = g.createLinearGradient(0, -170, 0, 190); gr.addColorStop(0, '#fff6e0'); gr.addColorStop(0.45, '#d9c3a0'); gr.addColorStop(1, '#8a5a3c'); g.fillStyle = gr; g.fillText('C0VE', 0, 20); g.globalAlpha = 0.7; g.strokeStyle = '#fffaf0'; g.lineWidth = 7; g.strokeText('C0VE', -8, 10); g.globalAlpha = 1; for (let q = 0; q < 9; q++) { const x = (R() - 0.5) * mw * 0.62, l = 40 + R() * 130; g.fillStyle = q % 2 ? '#e2832f' : '#8a5a3c'; g.fillRect(x, 130, 8, l); g.beginPath(); g.arc(x + 4, 130 + l, 9, 0, 7); g.fill(); } g.restore(); }, tex = C.canvasTex(mw, mh, dm);
      live.push(() => { dm(tex.userData.g); tex.needsUpdate = true; }); place(tex, S.mural, S.mural.w, S.mural.h, false);
    }
    /* --- the big screen, departures board, scoreboards, corkboard --- */
    A.screens = {};
    const blank = (s) => { const [a, b] = C.signPx(s.w * (s.k || 1), s.h * (s.k || 1)); const tex = C.canvasTex(a, b, (g) => { g.fillStyle = '#0c1024'; g.fillRect(0, 0, a, b); }, true); place(tex, s, s.w, s.h, true); return tex; };
    if (S.bigScreen) A.screens.big = { tex: blank(S.bigScreen) };
    if (S.departures) A.screens.dep = { tex: blank(Object.assign({}, S.departures, { z: S.departures.z + 0.02 })) };
    A.screens.boards = (S.scoreboards || []).map(blank);
    if (S.cork) { const [a, b] = C.signPx(1.95, 1.35); place(C.canvasTex(a, b, (g) => { g.fillStyle = '#d9a46a'; g.fillRect(0, 0, a, b); [['#fff6e2', 2, 2], ['#ffd23f', 11, 1], ['#9fe3ff', 20, 3], ['#ff9ec4', 6, 7], ['#bff0c8', 16, 7]].forEach(([c, x, y]) => { g.fillStyle = c; g.fillRect(x, y, 7, 4); g.fillStyle = '#e84a5f'; g.fillRect(x + 3, y, 1, 1); g.fillStyle = '#2a283388'; g.fillRect(x + 1, y + 2, 5, 1); }); }, true), S.cork, 1.95, 1.35, false); }
    /* --- statues: bronze townspeople on round pedestals, with plaques --- */
    const bz = (hex) => hex;
    A.statues = world.statues.map((s) => {
      const av = A.makeAvatar({ icon: (s.k * 7 + 1) % 32, c1: '#d8c8a8', c2: '#a89878', metal: true, size: 1.05 }, false), m = av.root; av.update(0.01, { x: s.x - 0.5, z: s.z - 0.5, y: 0.95, dir: 0, still: 5 }); scene.add(m);
      const lt = C.canvasTex(264, 96, () => {}); C.sign(scene, lt, s.x, 0.3, s.z + 0.5, 1.05, 0.38, false);
      return { s, m, av, lt, info: null };
    });
    A.fillStatues([]);

    /* --- people --- */
    if (C.PEOPLE) {
    C.NPCS.forEach(makeNpc);
    const Q = C.SQ, old = (l) => l.map(([x, z, ...o]) => { const p = C.map(x, z); return [Math.floor(p[0]), Math.floor(p[1]), ...o]; });
    [[75, Q.z0 + 6], [85, Q.z0 + 12], [79, Q.z0 + 15], [90, Q.z0 + 10]].concat(old([[97, 116], [90, 119], [30, 60], [44, 65], [70, 64], [125, 92], [140, 91], [160, 91], [174, 90], [186, 92], [130, 69], [140, 66], [170, 67], [187, 56], [130, 157], [146, 157], [165, 157], [180, 157], [129, 124], [150, 111], [165, 125], [178, 131], [23, 90], [23, 110], [23, 140], [26, 155], [60, 196], [96, 197], [130, 196], [175, 200], [60, 180], [136, 181], [60, 34], [120, 34], [160, 14]])).forEach(([x, z], k) => { const p = C.nearestWalk ? null : { x, z }; let q = p; if (!world.walkable(x, z)) { q = null; for (let r = 1; r < 5 && !q; r++) for (let dz = -r; dz <= r && !q; dz++) for (let dx = -r; dx <= r; dx++) if (world.walkable(x + dx, z + dz)) { q = { x: x + dx, z: z + dz }; break; } } else q = { x, z }; if (q) makeStroller(q.x, q.z, k); });
    [[76, Q.z0 + 12, 3], [84, Q.z0 + 12, 2]].concat(old([[86, 108, 2], [101, 119, 3], [138, 92, 2], [168, 92, 3], [134, 67, 3], [102, 72, 2], [130, 156, 2], [163, 157, 3], [32, 62, 2], [47, 67, 3], [23, 101, 2], [23, 136, 3], [145, 126, 2], [178, 130, 3], [66, 124, 2], [97, 181, 3], [140, 197, 2]])).forEach(([x, z, n], k) => { if (world.walkable(x, z)) makeGroup(x + 0.5, z + 0.5, n, k); });
    A.pylon = makePylon(C.PYLON.x, C.PYLON.z);
    }
    /* --- trains --- */
    const yardClip = new T.Plane(new T.Vector3(0, 0, -1), 139.8);
    (world.tracks || []).forEach((tr, k) => { const ln = C.LINES.find((l) => l.id === tr.line), g = trainMesh(ln.col, 3); clipTo(g, yardClip); g.position.set(tr.x, 0, 144); scene.add(g); trains.push({ g, kind: 'yard', x: tr.x, t: k * 9 + 3, period: 46 }); });
    if (world.viaduct) { const v = world.viaduct, g = trainMesh('#2fae74', 3); g.position.set(v.x, v.y + 0.6, v.z0); scene.add(g); trains.push({ g, kind: 'viaduct', v, t: 0 }); }
    if (world.oakTrain) { const o = world.oakTrain, g = trainMesh('#3d7be0', 3); g.rotation.y = Math.PI / 2; clipTo(g, new T.Plane(new T.Vector3(1, 0, 0), -(o.x0 + 4))); g.position.set(o.x0 - 10, o.y, o.z); scene.add(g); trains.push({ g, kind: 'oak', o, t: 10 }); }
    /* --- cars --- */
    const lanes = [];
    C.VROADS.forEach((r) => { if (r.z1 - r.z0 < 40) return; lanes.push({ v: 1, a: r.x + 2.0, from: r.z0, to: r.z1 + 1, dir: 1 }); lanes.push({ v: 1, a: r.x + 4.0, from: r.z0, to: r.z1 + 1, dir: -1 }); });
    C.HROADS.forEach((r) => { if (r.x1 - r.x0 < 60) return; lanes.push({ v: 0, a: r.z + 4.0, from: r.x0, to: r.x1 + 1, dir: 1 }); lanes.push({ v: 0, a: r.z + 2.0, from: r.x0, to: r.x1 + 1, dir: -1 }); });
    let ck = 0;
    lanes.forEach((ln, li) => { const n = ln.to - ln.from > 120 ? 4 : 2; for (let k = 0; k < n; k++) { const g = carMesh(ck++); scene.add(g); cars.push({ g, ln, s: (ln.to - ln.from) * ((k / n + li * 0.13) % 1), sp: 4.2 + (li % 3) * 0.7 }); } });
    /* --- boats --- */
    (world.piers || []).forEach((p, k) => { const m = boatMesh(['#3d8ef0', '#e84a5f', '#2fae74', '#ffb020'][k], k % 2 ? 'sail' : 'motor'); m.position.set(p.x, -0.3, p.z); m.rotation.y = Math.PI / 2; scene.add(m); boats.push({ m, y0: -0.3, t: k * 1.7 }); });
    if (world.ferry) { const m = boatMesh('#2a6aa0', 'ferry'); m.position.set(world.ferry.x, -0.3, world.ferry.z); m.rotation.y = Math.PI / 2; scene.add(m); boats.push({ m, y0: -0.3, t: 0.4 }); }
    /* sailboats out on the water */
    [[8, 90, '#ff8a3d'], [6, 60, '#8a6cf0'], [161, 84, '#e84a5f'], [162, 126, '#3fc4b8'], [30, 5, '#ffd23f'], [96, 4, '#3d8ef0'], [54, 142.5, '#2fae74'], [18, 162, '#ff6f91']].forEach(([x, z, c], k) => { const m = boatMesh(c, 'sail'); m.position.set(x, -0.3, z); scene.add(m); boats.push({ m, y0: -0.3, t: k * 2.3, drift: { x, z, r: 3 + k % 3, w: 0.06 + (k % 3) * 0.02 } }); });
    /* --- the Ferris wheel --- */
    if (world.wheel) {
      const W0 = world.wheel, wh = new T.Group(); wh.position.set(W0.x, W0.y, W0.z); scene.add(wh);
      wh.add(mk((a) => { a.torusZ(0, 0, 0.35, W0.r, 0.09, 64, 6, col('#efe3c8')); a.torusZ(0, 0, -0.35, W0.r, 0.09, 64, 6, col('#efe3c8')); a.torusZ(0, 0, 0, W0.r * 0.55, 0.06, 44, 5, col('#c9682a')); a.ball(0, 0, 0.1, 0.6, col('#ffd23f'), GLOSS, 1, 10, 7);
        for (let k = 0; k < 10; k++) { const t = k / 10 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), px = -s * 0.07, py = c * 0.07; a.quad([px, py, 0.3], [-px, -py, 0.3], [c * W0.r - px, s * W0.r - py, 0.3], [c * W0.r + px, s * W0.r + py, 0.3], [0, 0, 1], WHITE); } }));
      const cabs = []; for (let k = 0; k < 10; k++) { const cb = mk((a) => { const c = col(['#a8452a', '#e2832f', '#4a5a5c', '#6e7340', '#c9a04a'][k % 5]); a.ball(0, -0.75, 0, 0.62, c, GLOSS, 0.85, 12, 7, 0.42, 1); a.dome(0, -0.35, 0, 0.62, mix(c, WHITE, 0.35), GLOSS, 0.6); a.cyl(0, -0.72, 0, 0.6, -0.35, 0.6, 12, col('#bfe8ff'), null, false); }); scene.add(cb); cabs.push(cb); }
      tick.push((dt, t) => { const r = t * 0.16; wh.rotation.z = r; cabs.forEach((cb, k) => { const a = r + k / 10 * Math.PI * 2; cb.position.set(W0.x + Math.cos(a) * W0.r, W0.y + Math.sin(a) * W0.r, W0.z); }); });
    }
    /* --- the lighthouse beam, at dusk and night --- */
    if (world.lighthouse) {
      const L = world.lighthouse, a = new C.Acc(); a.quad([0, 0, 0.2], [14, 0, 1.5], [14, 0, -1.5], [0, 0, -0.2], [0, 1, 0], WHITE);
      const beam = new T.Mesh(a.geometry(), C.addMat({ color: 0xffe9a0, side: T.DoubleSide, opacity: 0.3 })); beam.position.set(L.x, L.y, L.z); scene.add(beam); A.beam = beam;
      tick.push((dt, t) => { beam.rotation.y = t * 0.8; });
    }
    makeLife(); makeSteam();
    if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('40px "Saira Stencil One"', 'C0VE'), document.fonts.load('40px "Sedgwick Ave Display"', 'C0VE')]).then(() => { live.forEach((f) => f()); A.fillStatues(A.lastFame || []); }).catch(() => {});
    A.setNight(C.U.uNight.value);
    A.drawScreens(0);
  };

  A.setNight = function (n) {
    if (A.beamM) A.beamM.opacity = 0.55 * n; (A.papers || []).forEach((m) => m.color.setScalar(0.62 + 0.36 * n));
    if (A.beam) { A.beam.visible = n > 0.05; A.beam.material.opacity = 0.32 * n; }
  };

  /* steam from manholes, vents and food stalls */
  function makeSteam() {
    const tx = C.canvasTex(64, 64, (g) => { for (let k = 0; k < 9; k++) { const a = k * 0.7, x = 32 + Math.cos(a) * 11, y = 32 + Math.sin(a) * 9, gr = g.createRadialGradient(x, y, 1, x, y, 19); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); } }), geo = new T.PlaneGeometry(1, 1);
    world.steam.forEach((s, si) => { const N = s.n || 7, ps = []; for (let k = 0; k < N; k++) { const m = new T.Mesh(geo, C.keepAlpha(new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, color: s.c || 0xc9b9a0 }))); m.rotation.x = -(Math.PI / 2 - C.PITCH); m.renderOrder = 5; scene.add(m); ps.push(m); }
      tick.push((dt, t) => { const on = Math.abs(C.me.x - s.x) < 13 && Math.abs(C.me.z - s.z) < 13; ps.forEach((m, k) => { m.visible = on; if (!on) return; const u = (t * (s.v || 0.28) + k / N + si * 0.37) % 1; m.position.set(s.x + Math.sin(t * 0.7 + k * 2.1) * 0.16 * u + u * 0.55, (s.y || 0) + 0.12 + u * (s.hh || 2.1), s.z - u * 0.1); m.scale.setScalar((s.r || 0.5) * (0.6 + u * 2.1)); m.material.opacity = Math.sin(Math.min(1, u * 1.15) * Math.PI) * (s.o || 0.5); }); }); });
  }
  /* ---------- birds, butterflies, fountains, petals ---------- */
  function points(n, size, hex) {
    const g = new T.BufferGeometry(), p = new Float32Array(n * 3); g.setAttribute('position', new T.BufferAttribute(p, 3));
    const m = new T.Points(g, new T.PointsMaterial({ color: hex, size, sizeAttenuation: false })); m.frustumCulled = false; scene.add(m); return { m, p, g };
  }
  function makeLife() {
    const seen = (x, z, r) => Math.abs(x - C.me.x) < r && Math.abs(z - C.me.z) < r;
    /* fountains: arcs of pixel droplets */
    world.fountains.forEach((f) => {
      const n = f.big ? 90 : 36, P = points(n, 1, 0xf2fbff), ph = Array.from({ length: n }, (_, k) => k / n * 1.3), an = Array.from({ length: n }, (_, k) => k * 2.399);
      tick.push((dt, t) => { P.m.visible = seen(f.x, f.z, 30); if (!P.m.visible) return; for (let k = 0; k < n; k++) { const u = ((t * 0.9 + ph[k]) % 1.3) / 1.3, d = u * f.r * 0.78, a = an[k]; P.p[k * 3] = f.x + Math.cos(a) * d; P.p[k * 3 + 1] = f.y + (f.big ? 2.6 : 1.5) * u * (1 - u) * 2.2 - u * (f.y - 0.4); P.p[k * 3 + 2] = f.z + Math.sin(a) * d; } P.g.attributes.position.needsUpdate = true; });
    });
    /* petals under the cherry trees and over Chinatown */
    [[C.SQ.cx, C.SQ.z0 + 10, 9, 9, 40, 0xffc4d8], [112, 131, 11, 5, 44, 0xffb0cc], [143, 131, 12, 5, 44, 0xffb0cc], [80, 168, 24, 8, 40, 0xf2c14a]].forEach(([cx, cz, rx, rz, n, c]) => {
      const P = points(n, 1, c), o = Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random()]);
      tick.push((dt, t) => { P.m.visible = seen(cx, cz, 34); if (!P.m.visible) return; for (let k = 0; k < n; k++) { const u = (t * 0.07 + o[k][0]) % 1; P.p[k * 3] = cx + (o[k][1] * 2 - 1) * rx + Math.sin(t * 0.8 + k) * 0.7 + u * 3; P.p[k * 3 + 1] = 5.5 * (1 - u) + 0.05; P.p[k * 3 + 2] = cz + (o[k][2] * 2 - 1) * rz + Math.cos(t * 0.6 + k * 1.7) * 0.4; } P.g.attributes.position.needsUpdate = true; });
    });
    /* pigeons: they peck about, and take off when you get close */
    const pig = (hex) => { const g = new T.Group(); g.add(mk((a) => { const c = col(hex); a.ball(0, 0.18, 0, 0.17, c, null, 0.85, 9, 6); a.ball(0, 0.36, 0.13, 0.1, sh(c, 0.7), null, 1, 7, 5); a.box(-0.025, 0.33, 0.22, 0.025, 0.37, 0.3, col('#ffb020'), null, F.ALL); a.box(-0.07, 0.17, -0.3, 0.07, 0.21, -0.12, sh(c, 0.75), null, F.ALL); })); const w = []; for (const s of [-1, 1]) { const m = mk((a) => { a.quad([0, 0, 0.12], [s * 0.34, 0, 0.02], [s * 0.34, 0, -0.1], [0, 0, -0.12], [0, 1, 0], sh(col(hex), 1.15)); a.quad([0, 0, -0.12], [s * 0.34, 0, -0.1], [s * 0.34, 0, 0.02], [0, 0, 0.12], [0, 1, 0], sh(col(hex), 1.15)); }, false); m.position.set(s * 0.1, 0.25, 0); g.add(m); w.push(m); } g.userData.w = w; scene.add(g); return g; };
    const birds = []; const homes = [[77, C.SQ.z0 + 7], [84, C.SQ.z0 + 7], [80, C.SQ.z0 + 15], [76, C.SQ.z0 + 15]].concat([[34, 63], [44, 69], [136, 91], [172, 91], [133, 125]].map(([x, z]) => C.map(x, z)));
    for (let k = 0; k < 26; k++) { const h = homes[k % homes.length]; birds.push({ g: pig(['#aab4c4', '#8f9ab0', '#e8e4dc'][k % 3]), h, x: h[0] + Math.random() * 3, z: h[1] + Math.random() * 3, y: 0, s: 'walk', t: Math.random() * 3, d: Math.random() * 6 }); }
    tick.push((dt, t) => { for (const b of birds) {
      const near = Math.hypot(C.me.x + 0.5 - b.x, C.me.z + 0.5 - b.z); b.g.visible = near < 34; if (!b.g.visible) continue; b.t -= dt; const w = b.g.userData.w;
      if (b.s === 'walk') {
        if (near < 1.7) { b.s = 'fly'; if (C.sound) C.sound.flap(b.x, b.z); const h = b.h, a = Math.random() * 7; b.fx = b.x; b.fz = b.z; b.gx = h[0] + 1.5 + Math.cos(a) * 3.4; b.gz = h[1] + 1.5 + Math.sin(a) * 2.6; b.t = 0; b.d = Math.atan2(b.gx - b.x, b.gz - b.z); continue; }
        if (b.t < 0) { b.t = 0.4 + Math.random() * 2.2; b.mv = Math.random() < 0.5; if (b.mv) { b.d = Math.random() * 6.28; if (Math.hypot(b.x - b.h[0] - 1, b.z - b.h[1] - 1) > 3) b.d = Math.atan2(b.h[0] + 1 - b.x, b.h[1] + 1 - b.z); } }
        if (b.mv) { const nx = b.x + Math.sin(b.d) * dt * 0.8, nz = b.z + Math.cos(b.d) * dt * 0.8; if (world.walkable(Math.floor(nx), Math.floor(nz)) && world.elev[world.I(Math.floor(nx), Math.floor(nz))] < 0.2) { b.x = nx; b.z = nz; } }
        b.g.rotation.x = b.mv ? 0 : Math.max(0, Math.sin(t * 7 + b.h[0])) * 0.5; b.y = b.mv ? Math.abs(Math.sin(t * 14)) * 0.05 : 0; w[0].visible = w[1].visible = false;
      } else {
        b.ft = (b.ft || 0) + dt; const u = Math.min(1, b.ft / 1.6); b.x = b.fx + (b.gx - b.fx) * u; b.z = b.fz + (b.gz - b.fz) * u; b.y = Math.sin(u * Math.PI) * 3; b.g.rotation.x = 0; w[0].visible = w[1].visible = true; const fl = Math.sin(t * 34) * 0.9; w[0].rotation.z = -fl; w[1].rotation.z = fl;
        if (u >= 1) { b.s = 'walk'; b.ft = 0; b.y = 0; b.t = 0.5; }
      }
      b.g.scale.setScalar(0.62); b.g.position.set(b.x, b.y, b.z); b.g.rotation.y = b.d;
    } });
    /* gulls over the water, butterflies over the flowers */
    const gullG = () => { const g = new T.Group(), w = []; g.add(mk((a) => { a.ball(0, 0, 0, 0.16, WHITE, null, 0.8, 8, 5); a.ball(0, 0.05, 0.2, 0.09, WHITE, null, 1, 6, 4); a.box(-0.02, 0.02, 0.27, 0.02, 0.06, 0.36, col('#ffb020'), null, F.ALL); }, false)); for (const s of [-1, 1]) { const m = mk((a) => { for (const f of [1, -1]) { const q = [[0, 0, 0.14], [s * 0.6, 0.08, 0.02], [s * 0.6, 0.08, -0.1], [0, 0, -0.12]]; if (f * s < 0) q.reverse(); a.quad(q[0], q[1], q[2], q[3], [0, 1, 0], WHITE); const t0 = [[s * 0.6, 0.08, 0.02], [s * 0.95, 0, -0.1], [s * 0.6, 0.08, -0.1]]; if (f * s < 0) t0.reverse(); a.tri(t0[0], t0[1], t0[2], [0, 1, 0], col('#4a5060')); } }, false); g.add(m); w.push(m); } g.userData.w = w; scene.add(g); return g; };
    [[160, 49, 5], [159, 54, 7], [157, 44, 6], [12, 82, 6], [10, 102, 7], [18, 120, 5], [54, 8, 6], [122, 8, 7], [102, 143, 5]].forEach(([x, z, r], k) => { const g = gullG(); tick.push((dt, t) => { g.visible = seen(x, z, 40); if (!g.visible) return; const a = t * (0.35 + k % 3 * 0.06) + k * 1.3; g.position.set(x + Math.cos(a) * r, 5 + Math.sin(t * 0.7 + k) * 0.8 + k % 3, z + Math.sin(a) * r * 0.7); g.scale.setScalar(0.62); g.rotation.y = -a; const f = Math.sin(t * 6 + k) * 0.5; g.userData.w[0].rotation.z = -f; g.userData.w[1].rotation.z = f; }); });
    [[76, C.SQ.z0 + 14, '#ffd23f'], [84, C.SQ.z0 + 6, '#ff9ec4'], [121, 111, '#8ad8ff'], [57, 108, '#ffb020'], [56, 107, '#ff9ec4'], [77, 169, '#ffd23f'], [48, 168, '#8ad8ff'], [114, 168, '#ff9ec4'], [138, 173, '#ffd23f'], [36, 27, '#8ad8ff'], [88, 27, '#ff9ec4']].forEach(([x, z, c], k) => { const g = new T.Group(), w = []; for (const s of [-1, 1]) { const m = mk((a) => { const q = [[0, 0, 0.1], [s * 0.18, 0, 0.14], [s * 0.18, 0, -0.1], [0, 0, -0.08]]; if (s < 0) q.reverse(); a.quad(q[0], q[1], q[2], q[3], [0, 1, 0], col(c)); }, false); g.add(m); w.push(m); } scene.add(g); tick.push((dt, t) => { g.visible = seen(x, z, 30); if (!g.visible) return; const a = t * 0.8 + k * 2; g.position.set(x + Math.sin(a) * 1.8 + Math.sin(a * 2.7) * 0.5, 0.9 + Math.sin(t * 3 + k) * 0.3, z + Math.cos(a * 0.8) * 1.3); g.rotation.y = a; const f = Math.abs(Math.sin(t * 14 + k)) * 1.1; w[0].rotation.z = -f; w[1].rotation.z = f; }); });
  }

  /* statues and scoreboards from the boards' #1s: [{what, tag, v, unit, icon, c1, c2}] */
  A.fillStatues = function (list) {
    A.lastFame = list;
    (A.statues || []).forEach((st, k) => {
      const d = list[k] || null; st.info = d; if (d && d.icon != null) st.av.setLook({ icon: d.icon, c1: '#d8c8a8', c2: '#a89878' });
      const g = st.lt.userData.g; g.fillStyle = '#3a2f1e'; g.fillRect(0, 0, 264, 96); g.strokeStyle = '#c9a05a'; g.lineWidth = 5; g.strokeRect(4, 4, 256, 88); g.textAlign = 'center'; const L2 = [[d ? d.tag || '#1' : 'NO. 1', 36, 45, '#f0d8a0'], [d ? d.what || '' : 'STILL OPEN', 22, 78, '#c9a870']]; for (const [t, s0, y, c] of L2) { let fs = s0; g.font = fs + 'px ' + FONT; while (g.measureText(t).width > 236 && fs > 9) { fs--; g.font = fs + 'px ' + FONT; } g.fillStyle = c; g.fillText(t, 132, y); }
      st.lt.needsUpdate = true;
    });
    const bt = A.screens && A.screens.boards; if (!bt) return;
    bt.forEach((tex, k) => {
      const cv = tex.userData.cv, g = tex.userData.g, cw = cv.width, ch = cv.height, r = list[k];
      g.fillStyle = '#ff8a3d'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#101630'; g.fillRect(1, 1, cw - 2, ch - 2);
      if (!r) { mid(g, 'BOARD ' + (k + 1), cw, 5, 1, '#ff9a4d'); mid3(g, 'SIGN IN TO SEE', cw, 16, '#8a96b8'); mid3(g, 'THE CHAMPS', cw, 23, '#8a96b8'); }
      else { mid3(g, fit3(r.what || '', cw - 4), cw, 4, '#ff9a4d'); const t = (r.tag || '').slice(0, 9); if (C.pixWidth(t) < cw - 4) mid(g, t, cw, 12, 1, '#ffffff'); else mid3(g, fit3(r.tag || '', cw - 4), cw, 13, '#ffffff'); mid3(g, fit3((r.v != null ? String(r.v) : '') + (r.unit ? ' ' + r.unit : ''), cw - 4), cw, 23, '#ffd23f'); }
      tex.needsUpdate = true;
    });
  };

  /* the big screen and the departures board */
  let screenT = 0, screenN = 0;
  A.bigLines = [];
  A.drawScreens = function (t) {
    const S = A.screens; if (!S) return;
    if (S.big) {
      const cv = S.big.tex.userData.cv, g = S.big.tex.userData.g, cw = cv.width, ch = cv.height, games = C.B.games(), gd = games.find((x) => x.code === C.B.gotd());
      const msgs = [['GAME OF THE DAY', gd ? gd.title : 'C0VE', '#ff6f91'], ['WELCOME TO', 'C0VE CITY', '#3d8ef0']].concat(A.bigLines.map((l) => ['LIVE', l, '#2fae74']));
      const [a, b, c] = msgs[screenN % msgs.length];
      g.fillStyle = '#101630'; g.fillRect(0, 0, cw, ch); g.fillStyle = c; g.fillRect(0, 0, cw, 12); mid(g, a, cw, 3, 1, '#ffffff');
      const sc = C.pixFit(b, cw - 6, 16, 2);
      if (C.pixWidth(b, sc) <= cw - 6) mid(g, b, cw, sc === 2 ? 19 : 22, sc, '#fff6e2', '#4a5a9a');
      else { const ws = b.split(' '); let l1 = ''; while (ws.length && C.pixWidth(l1 + ' ' + ws[0]) <= cw - 6) l1 = (l1 + ' ' + ws.shift()).trim(); mid(g, l1, cw, 17, 1, '#fff6e2'); mid(g, ws.join(' '), cw, 27, 1, '#fff6e2'); }
      for (let x = -8; x < cw; x++) for (let y = 0; y < 6; y++) { g.fillStyle = (((x + y + screenN * 2) >> 2) & 1) ? '#1d1b24' : '#ffd23f'; g.fillRect(x, ch - 7 + y, 1, 1); }
      S.big.tex.needsUpdate = true;
    }
    if (S.dep) {
      const cv = S.dep.tex.userData.cv, g = S.dep.tex.userData.g, cw = cv.width, now = Date.now() / 1000;
      g.fillStyle = '#0e1426'; g.fillRect(0, 0, cw, cv.height); g.fillStyle = '#2f5a8a'; g.fillRect(0, 0, cw, 9);
      C.pixText(g, 'DEPARTURES', 3, 1, 1, '#ffffff'); const tm = new Date().toTimeString().slice(0, 5); C.pixText(g, tm, cw - 3 - C.pixWidth(tm), 1, 1, '#ffd23f');
      C.LINES.forEach((ln, k) => {
        const y = 10 + k * 8, last = ln.stops[ln.stops.length - 1], to = ln.loop ? 'CIRCLE LOOP' : C.STATIONS[last].name.toUpperCase();
        const left = 240 - Math.floor((Math.floor(now) + k * 37) % 240), m = Math.floor(left / 60);
        g.fillStyle = ln.col === '#1f3f78' ? '#5a86d8' : ln.col; g.fillRect(3, y + 1, 5, 5); g.fillRect(4, y, 3, 7);
        C.pixText(g, to.replace('HEARDPORT HARBOUR', 'HARBOUR'), 12, y, 1, '#e8edf8'); const s = m ? m + ' MIN' : 'NOW'; C.pixText(g, s, cw - 3 - C.pixWidth(s), y, 1, m ? '#ffd23f' : '#7cff9a');
      });
      S.dep.tex.needsUpdate = true;
    }
  };

  /* ---------- per frame ---------- */
  let depT = 0;
  A.crowd = (me) => { let n = 0; for (const o of strollers) if (Math.hypot(o.x - me.x, o.z - me.z) < 10) n++; for (const g of groups) if (Math.hypot(g.x - me.x, g.z - me.z) < 11) n += g.m.length; return n; };
  A.nearCar = (me) => { let b = null; for (const c of cars) { const p = c.g.position, d = Math.hypot(p.x - me.x, p.z - me.z); if (!c.stop && (!b || d < b.d)) b = { d, x: p.x }; } return b; };
  A.nearTrain = (me) => { let b = null; for (const t of trains) { const p = t.g.position, q = t.kind === 'oak' ? [Math.max(p.x, Math.min(p.x + 16, me.x)), p.z] : [p.x, Math.max(p.z, Math.min(p.z + 16, me.z))], d = Math.hypot(q[0] - me.x, q[1] - me.z); if (!b || d < b.d) b = { d, x: q[0], v: t.v || 0 }; } return b; };
  const ease = (x) => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  A.update = function (dt, t, me) {
    C.avatar.update(dt, me);
    for (const o of npcs) {
      const dx = me.x - o.x, dz = me.z - o.z, near = dx * dx + dz * dz < 9;
      o.av.root.visible = dx * dx + dz * dz < 500;
      if (o.av.root.visible) o.av.update(dt, { x: o.x, z: o.z, y: o.y, moving: false, still: near ? 0 : 5, dir: near ? Math.atan2(dx, dz) : 0, hold: near, pose: near ? (C.talkWith === o && C.talkT > 0 ? 'talk' : null) : null });
    }
    for (const o of strollers) { const d = Math.abs(me.x - o.x) + Math.abs(me.z - o.z); o.av.root.visible = d < 24; if (d < 46) stroll(o, dt); }
    for (const g of groups) chatter(g, dt, me);
    if (A.pylon) { const p = A.pylon, a = Math.atan2(me.x - p.x, me.z - p.z), d = Math.hypot(me.x - p.x, me.z - p.z); p.g.position.y = Math.abs(Math.sin(t * 2.6)) * 0.07; p.g.rotation.z = Math.sin(t * 2.6) * 0.05; p.g.rotation.y += ((d < 9 ? a * 0.6 : 0) - p.g.rotation.y) * Math.min(1, dt * 5); p.pup.position.x = Math.sin(t * 0.9) * 0.02; }
    for (const tr of trains) {
      tr.t += dt; const was = tr.kind === 'oak' ? tr.g.position.x : tr.g.position.z;
      if (tr.kind === 'yard') { const p = (tr.t % tr.period) / tr.period; let z; if (p < 0.22) z = 144 - 29 * ease(p / 0.22); else if (p < 0.6) z = 115; else if (p < 0.82) z = 115 + 29 * ease((p - 0.6) / 0.22); else z = 144; tr.g.position.z = z; tr.g.visible = z < 143.5; }
      else if (tr.kind === 'viaduct') { const L = tr.v.z1 - tr.v.z0 - 17, p = (tr.t % 40) / 40, u = p < 0.5 ? ease(p * 2) : 1 - ease((p - 0.5) * 2); tr.g.position.z = tr.v.z0 + L * u; }
      else if (tr.kind === 'oak') { const p = (tr.t % 36) / 36; let x; if (p < 0.25) x = tr.o.x0 - 18 + 31 * ease(p / 0.25); else if (p < 0.65) x = tr.o.x0 + 13; else if (p < 0.9) x = tr.o.x0 + 13 - 31 * ease((p - 0.65) / 0.25); else x = tr.o.x0 - 18; tr.g.position.x = x; }
      tr.v = Math.abs((tr.kind === 'oak' ? tr.g.position.x : tr.g.position.z) - was) / Math.max(0.001, dt);
    }
    for (const c of cars) {
      const ln = c.ln, len = ln.to - ln.from;
      const px = ln.v ? ln.a : ln.from + (ln.dir > 0 ? c.s : len - c.s), pz = ln.v ? ln.from + (ln.dir > 0 ? c.s : len - c.s) : ln.a;
      const rch = 1.4 + c.g.userData.len, ax = px + (ln.v ? 0 : ln.dir * rch), az = pz + (ln.v ? ln.dir * rch : 0);
      const blocked = Math.abs(me.x + 0.5 - ax) < 1.4 && Math.abs(me.z + 0.5 - az) < 1.4;
      c.stop = blocked; if (!blocked) c.s = (c.s + c.sp * dt) % len;
      c.g.visible = Math.abs(px - me.x) < 60 && Math.abs(pz - me.z) < 45 || C.inDeck();
      c.g.position.set(px, blocked ? 0 : Math.abs(Math.sin(t * 9 + c.sp * 7)) * 0.015, pz); c.g.rotation.y = ln.v ? (ln.dir > 0 ? 0 : Math.PI) : (ln.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    }
    for (const b of boats) { b.t += dt; b.m.position.y = b.y0 + Math.sin(b.t * 1.3) * 0.06; b.m.rotation.z = Math.sin(b.t * 0.9) * 0.05; if (b.drift) { const d = b.drift, a = b.t * d.w; b.m.position.x = d.x + Math.cos(a) * d.r; b.m.position.z = d.z + Math.sin(a) * d.r * 0.4; b.m.rotation.y = -a; } }
    for (const f of tick) f(dt, t);
    screenT += dt; depT += dt;
    if (screenT > 6) { screenT = 0; screenN++; A.drawScreens(t); } else if (depT > 1) { depT = 0; A.drawScreens(t); }
  };
})(window.CITY);
