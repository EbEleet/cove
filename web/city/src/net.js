/* C0VE City: everyone else in the square. Each page posts where it has walked every second or two (cityNet in Code.gs) and gets
   the same from everyone in the lobby. Other cubes are played back a couple of seconds late, step for step, so they walk smoothly
   even though updates are far apart. Also: lobby chat, dapping up, dance circles, chalk tags on the ground and the lobby list. */
(function (C) {
  'use strict';
  const T = THREE, $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const N = C.net = { on: false, lob: 0, want: 0, tv: 0, ppl: new Map(), rtt: 400 };
  const now = () => Math.round(performance.now());
  let first0 = true, me, world, pts = [], wasMoving = false, lastPt = 0, em = ['', 0, ''], myEm = null, busy = false, timer = 0, fails = 0, join = true, look = true, say = '', wantLobs = false, lastSend = 0, mute = new Set(), first = true, hid = 0;

  /* ---------- where you've been ---------- */
  const add = (t) => { pts.push([t, +me.x.toFixed(2), +me.z.toFixed(2), me.running ? 1 : 0]); if (pts.length > 60) pts.splice(0, 20); };
  N.sample = function () {
    const t = now(), l = pts[pts.length - 1];
    if (me.moving && !wasMoving) { if (l && t - l[0] > 60) pts.push([t - 16, l[1], l[2], 0]); add(t); lastPt = t; if (N.ppl.size && t - lastSend > 700) soon(120); }
    else if (me.moving && t - lastPt >= 180) { add(t); lastPt = t; }
    else if (!me.moving && (wasMoving || (l && Math.hypot(l[1] - me.x, l[2] - me.z) > 0.05 && t - lastPt > 250))) { add(t); lastPt = t; }
    wasMoving = me.moving;
    /* sitting and dancing last until you get up; the rest are one-offs */
    const e = me.sit ? 'sit' : me.emote || ''; if (e !== myEm) { myEm = e; if (e !== 'dap') { em = [e, em[1] + 1, '']; if (e && N.ppl.size) soon(250); } }
  };

  /* ---------- talking to the script ---------- */
  function pace() {
    const n = N.ppl.size, away = C.B.where && C.B.where().game;
    if (away) return 15000; if (document.hidden) return 25000;
    if (!n) return me.still > 40 ? 9000 : 5000;
    const base = n < 4 ? 900 : n < 8 ? 1250 : n < 13 ? 1700 : 2300, slow = Math.max(0, N.rtt - 1200) * 0.7;
    return base + slow + (me.still > 60 ? 1200 : 0);
  }
  function soon(ms) { if (busy) { N.again = true; return; } clearTimeout(timer); timer = setTimeout(tick, ms); }
  N.soon = soon;
  async function tick() {
    clearTimeout(timer); if (busy) return; const w = C.B.where ? C.B.where() : { city: true, game: '' };
    if (!C.B.me().signedIn) { gone(); timer = setTimeout(tick, 4000); return; }
    /* on another tab of C0VE you leave the square after a little while */
    if (!w.city && !w.game) { if (N.on && ++hid > 2) { gone(); C.B.net({ bye: 1 }).catch(() => {}); } if (!N.on) { timer = setTimeout(tick, 2500); return; } } else hid = 0;
    busy = true; N.again = false; const t0 = now(); lastSend = t0; if (!pts.length) add(t0);
    let p = pts.filter((q) => q[0] > t0 - 6500); if (!p.length) p = [pts[pts.length - 1]];
    const o = { l: N.want || N.lob, s: t0, p: p, e: em, tv: N.tv }; if (join) o.j = 1; if (look) o.k = 1; if (w.game) o.w = w.game; if (say) { o.say = say; say = ''; } if (wantLobs) o.lobs = 1;
    const said = o.say;
    try {
      const r = await C.B.net(o); if (!r) throw new Error('none'); const t1 = now(); N.rtt = N.rtt * 0.7 + (t1 - t0) * 0.3; fails = 0;
      if (r.re) { join = true; busy = false; timer = setTimeout(tick, 300); return; }
      const came = join; join = look = false; if (o.lobs) { wantLobs = false; N.lobs = r.lobs || []; }
      if (N.want || came) { N.want = 0; if (N.lob !== r.l) { clearPeople(); first = true; } } N.lob = r.l;
      if (!N.on) { N.on = true; chatState(); }
      people(r.p || [], t1); if (r.tags) { N.tv = r.tags.v; tags(r.tags.t); }
      if (said) { if (r.err) refuse(r.err); else if (r.said) { C.ui.bubble({ me: true }, null, r.said, 6); line(C.B.me().tag || 'You', r.said, '', true); } }
      chip(); if (came && first0) { first0 = false; const n = N.ppl.size; C.ui.log(n ? n + (n === 1 ? ' other person is' : ' other people are') + ' here. Enter to talk.' : 'You\'re the first one here. Send a friend the invite.', 'Lobby ' + N.lob); }
      if (o.lobs && N.onLobs) N.onLobs();
    } catch (e) {
      const m = String(e && e.message || e); fails++; if (said) refuse('cove-net');
      if (/cove-full/.test(m)) { C.ui.toast(N.want ? 'Lobby ' + N.want + ' is full.' : 'Every lobby is full right now.'); N.want = 0; join = !N.lob; }
      else if (/cove-banned/.test(m) || (/not found|not a function|unknown|cove-fn|cove-api/i.test(m) && fails > 1)) { gone(); busy = false; $('#lobbyB').textContent = 'Just you'; return; }
      else if (fails > 2) { $('#lobbyB').textContent = 'Reconnecting'; join = true; if (fails > 6) clearPeople(); }
    }
    busy = false; timer = setTimeout(tick, N.again ? 350 : fails ? Math.min(30000, 1500 * Math.pow(1.7, fails)) : pace());
  }
  function gone() { if (!N.on && !N.ppl.size) return; N.on = false; join = true; clearPeople(); chatState(); chip(); }
  const WHY = { 'cove-toofast': 'Slow down a second.', 'cove-chat-link': 'Links don\'t go through in chat.', 'cove-chat-contact': 'Keep phone numbers, emails and other apps out of chat.', 'cove-muted': 'You can\'t chat right now.', 'cove-chat-self': 'That didn\'t go through. If something is wrong, please talk to someone you trust.' };
  function refuse(m) {
    if (C.B.why) { const w = C.B.why(m); if (w) { C.ui.toast(w); return; } }
    C.ui.toast(/cove-word:0/.test(m) ? 'Not that word. That\'s your one warning.' : /cove-word:|cove-timeout:/.test(m) ? 'You can\'t chat for ' + (+m.split(':')[1] || 1) + ' minutes.' : WHY[m] || 'That didn\'t send.');
  }

  /* ---------- the other cubes ---------- */
  function people(list, t1) {
    const here = new Set(), my = C.B.me(), bl = C.B.blocked ? C.B.blocked() : [];
    for (const r of list) {
      const i = r.i || {}, u = i.u; if (!u) continue; here.add(u); let p = N.ppl.get(u); const key = [i.av, i.g, i.lv, i.aw, i.adm, i.x].join('|');
      if (!p || (r.s < p.s - 500)) { const old = p; p = { u, pts: [], x: 0, z: 0, y: 0, dir: 0, spd: 0, seen: 0, need: 2600, em: null, seenC: old ? old.seenC : 0, isPl: true, av: old && old.av, tag: old && old.tag, key: old ? old.key : '' }; p.fresh = true; N.ppl.set(u, p); }
      if (key !== p.key) { p.key = key; const L = C.B.look ? C.B.look(i.av) : { icon: (i.av | 0) & 63, c1: '#f0ead4', c2: '#e2832f' }; p.look = L; p.g = i.g; p.lv = i.lv; p.adm = i.adm; if (!p.av) { p.av = C.actors.makeAvatar(Object.assign({ size: 0.86, seed: C.hash(u) % 9 }, L), false); p.av.root.userData.pl = p; C.scene.add(p.av.root); } else p.av.setLook(L); p.html = '<b>' + esc(i.g) + '</b>' + (i.adm ? '<em class="adm">Admin</em>' : '') + '<i>LV ' + (i.lv || 1) + '</i>'; label(p); }
      const off = t1 - (r.s + (r.a || 0)); p.off = p.off == null ? off : Math.min(p.off + 6, off);
      /* how far behind our picture of them had fallen just before this update: play back at least that late */
      if (p.s != null && ++p.seen > 2) { const stale = Math.min(9000, t1 - p.off - p.s) + 220; p.need = stale > p.need ? p.need + (stale - p.need) * 0.6 : p.need + (stale - p.need) * 0.1; p.need = Math.max(1200, Math.min(7000, p.need)); }
      p.s = r.s; const last = p.pts.length ? p.pts[p.pts.length - 1][0] : -1; for (const q of r.p || []) if (q[0] > last) p.pts.push(q); if (p.pts.length > 90) p.pts.splice(0, 40);
      if (p.fresh && p.pts.length) { const q = p.pts[p.pts.length - 1]; p.fresh = false; p.x = q[1]; p.z = q[2]; p.ct = null; if (!first && p.said !== 1) { C.ui.log('walked in', p.g); if (C.sound && C.sound.hey) C.sound.hey(); } p.said = 1; }
      if (r.w !== p.w) { p.w = r.w || ''; label(p); }
      if (r.e) { if (p.em && r.e[1] !== p.em[1]) act(p, r.e, my); else if (!p.em && (r.e[0] === 'sit' || r.e[0] === 'dance')) act(p, r.e, my); p.em = r.e; }
      const from = p.seenC; for (const m of r.c || []) if (m[0] > from) { p.seenC = m[0]; if (from || !first) if (!mute.has(u) && !bl.includes(u)) { C.ui.bubble(p, p.g, m[1], Math.min(9, 4 + m[1].length / 14)); line(p.g, m[1], u); if (C.sound && C.sound.pop) C.sound.pop(); } }
    }
    for (const [u, p] of N.ppl) if (!here.has(u)) { drop(p); N.ppl.delete(u); if (p.g) C.ui.log('left', p.g); }
    first = false;
  }
  const drop = (p) => { if (p.av) C.scene.remove(p.av.root); if (p.tag) p.tag.remove(); };
  function clearPeople() { for (const p of N.ppl.values()) drop(p); N.ppl.clear(); }
  function label(p) { if (!p.tag) { p.tag = document.createElement('div'); p.tag.className = 'ntag pl'; $('#tags').appendChild(p.tag); } const g = p.w && C.B.games().find((x) => x.code === p.w); p.tag.innerHTML = p.html + (p.w ? '<small>playing ' + esc(g ? g.title : 'a game') + '</small>' : ''); p.tag.style.setProperty('--k', p.look.c1); }
  /* what someone's doing right now */
  function act(p, e, my) {
    const k = e[0]; p.sit = k === 'sit'; p.emote = null;
    if (k === 'dap') { p.emote = 'dap'; p.et = 0; dapFrom(p, e[2]); return; }
    if (!k || k === 'sit') return; p.emote = k; p.et = 0; const t = C.ui.EMOTE_SAY[k]; if (t) C.ui.bubble(p, null, t, 2.2);
  }
  /* move one of them along the path they walked */
  function play(p, dt, t) {
    const q = p.pts; if (!q.length) return; const target = t - p.off - p.need; if (p.ct == null || Math.abs(target - p.ct) > 4500) p.ct = target; else p.ct += dt * 1000 * (1 + Math.max(-0.3, Math.min(0.4, (target - p.ct) / 1600)));
    while (q.length > 2 && q[1][0] <= p.ct) q.shift(); const a = q[0], b = q[1]; let x = a[1], z = a[2], mv = false, run = a[3];
    if (b && p.ct > a[0]) { const k = Math.min(1, (p.ct - a[0]) / Math.max(1, b[0] - a[0])), d = Math.hypot(b[1] - a[1], b[2] - a[2]), sp = d / Math.max(0.03, (b[0] - a[0]) / 1000); run = b[3]; if (sp > 16 || d > 5) { x = b[1]; z = b[2]; } else { x = a[1] + (b[1] - a[1]) * k; z = a[2] + (b[2] - a[2]) * k; if (sp > 0.35 && k < 1) { mv = true; p.dir = Math.atan2(b[1] - a[1], b[2] - a[2]); p.spd += (sp - p.spd) * Math.min(1, dt * 8); } } }
    /* ease over any jump between what we guessed and what they did */
    const ex = x - p.x, ez = z - p.z, d = Math.hypot(ex, ez); if (d > 4) { p.x = x; p.z = z; } else { const k = 1 - Math.exp(-dt * 16); p.x += ex * k; p.z += ez * k; }
    const i = world.I(Math.round(p.x), Math.round(p.z)), ey = world.elev[i] || 0; p.y += (ey - p.y) * Math.min(1, dt * 14);
    if (mv && (p.sit || (p.emote === 'dance'))) { p.sit = false; p.emote = null; } if (p.emote) { p.et += dt; if (p.et > (p.emote === 'dance' ? 40 : p.emote === 'dap' ? 0.9 : 2.4)) p.emote = null; }
    p.moving = mv; p.av.update(dt, { x: p.x, y: p.y, z: p.z, dir: p.dir, moving: mv, running: !!run && p.spd > 5.6, speed: p.spd, sit: p.sit && !mv, emote: mv ? null : p.emote, et: p.et || 0, hold: p.emote === 'dap' });
  }
  N.frame = function (dt) {
    N.sample(); const t = now(); let k = 0;
    for (const p of N.ppl.values()) {
      if (!p.av) continue; play(p, dt, t); const s = C.toScreen(p.x + 0.5, p.y + 1.18, p.z + 0.5), on = s.on && !C.ui.covered(); if (on !== p.tOn) { p.tOn = on; p.tag.classList.toggle('in', on); }
      if (on) p.tag.style.transform = 'translate(' + s.x.toFixed(0) + 'px,' + s.y.toFixed(0) + 'px)'; k++;
    }
    dances(dt); for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; if (f.t > 0.9) { f.el.remove(); fx.splice(i, 1); continue; } const s = C.toScreen(f.x, 0.75, f.z); f.el.style.transform = 'translate(' + s.x.toFixed(0) + 'px,' + s.y.toFixed(0) + 'px)'; }
  };
  /* the closest person, for the Space button */
  N.near = function () { let b = null, bd = 1.95; for (const p of N.ppl.values()) { if (p.w || p.moving) continue; const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < bd) { bd = d; b = p; } } return b; };
  N.pick = function (ray) { let b = null, bd = 0.62; const v = new T.Vector3(); for (const p of N.ppl.values()) { const d = ray.ray.distanceToPoint(v.set(p.x + 0.5, p.y + 0.5, p.z + 0.5)); if (d < bd) { bd = d; b = p; } } return b; };

  /* ---------- dap up: one person offers, the other answers within 15 seconds ---------- */
  const offers = new Map(), fx = [];
  N.dap = function (p) {
    const mine = C.B.me(); me.dir = Math.atan2(p.x - me.x, p.z - me.z); me.emote = 'dap'; me.et = 0; myEm = 'dap'; em = ['dap', em[1] + 1, p.u]; soon(60);
    const o = offers.get(p.u + '>me'); if (o && now() - o < 20000) { offers.delete(p.u + '>me'); setTimeout(() => clash({ x: me.x, z: me.z }, p), 160); C.ui.log('You dapped up ' + p.g, ''); }
    else { offers.set('me>' + p.u, now()); C.ui.bubble({ me: true }, null, 'Dap?', 2.4); }
  };
  function dapFrom(p, to) {
    const uid = C.B.uid ? C.B.uid() : ''; const mine = to === uid, q = mine ? { x: me.x, z: me.z } : N.ppl.get(to); if (!q) return; p.dir = Math.atan2(q.x - p.x, q.z - p.z);
    const a = p.u + '>' + (mine ? 'me' : to), b = (mine ? 'me' : to) + '>' + p.u;
    if (now() - (offers.get(b) || -1e9) < 20000) { offers.delete(b); setTimeout(() => clash(p, q), 160); if (mine) C.ui.log('You dapped up ' + p.g, ''); }
    else { offers.set(a, now()); if (mine) { C.ui.bubble(p, p.g, 'Dap?', 7); if (Math.hypot(p.x - me.x, p.z - me.z) < 3) C.ui.toast(p.g + ' wants to dap you up. Press Space.'); } }
  }
  function clash(a, b) {
    if (C.sound && C.sound.clap) C.sound.clap(); const el = document.createElement('div'); el.className = 'dapfx'; el.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 58 34 84 14 68 40 97 46 69 55 88 82 59 66 53 97 44 67 16 88 32 58 3 52 33 42 14 16 42 34Z"/></svg><b>DAP</b>'; $('#tags').appendChild(el); fx.push({ el, t: 0, x: (a.x + b.x) / 2 + 0.5, z: (a.z + b.z) / 2 + 0.5 });
  }

  /* ---------- a dance circle: two or more people dancing close together get a sheet of cardboard ---------- */
  let mat = null, matT = 0, dT = 0;
  function board() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d'); g.fillStyle = '#b08a58'; g.fillRect(6, 6, 244, 180); g.strokeStyle = 'rgba(70,45,20,.35)'; g.lineWidth = 2; for (let y = 12; y < 186; y += 7) { g.beginPath(); g.moveTo(6, y); g.lineTo(250, y); g.stroke(); }
    g.strokeStyle = 'rgba(60,38,18,.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 6); g.lineTo(128, 186); g.moveTo(6, 96); g.lineTo(250, 96); g.stroke(); g.fillStyle = 'rgba(214,190,140,.8)'; for (const [x, y, w, h] of [[2, 2, 46, 20], [208, 2, 46, 20], [2, 170, 46, 20], [208, 170, 46, 20]]) g.fillRect(x, y, w, h);
    g.save(); g.translate(128, 100); g.rotate(-0.08); g.font = '34px ' + C.actors.MARK; g.textAlign = 'center'; g.fillStyle = 'rgba(30,24,20,.55)'; g.fillText('THIS SIDE UP', 0, 10); g.restore();
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(4.2, 3.1), C.keepAlpha(C.texMat({ map: tx, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.renderOrder = 1; m.visible = false; C.scene.add(m); return m;
  }
  function dances(dt) {
    dT += dt; if (dT < 0.3) { if (mat && mat.visible) { const k = Math.min(1, dt * 7); mat.scale.x += ((matT > 0 ? 1 : 0.01) - mat.scale.x) * k; mat.scale.y = mat.scale.x; if (mat.scale.x < 0.03) mat.visible = false; } return; } matT -= dT; dT = 0;
    const d = [...N.ppl.values()].filter((p) => p.emote === 'dance'); if (me.emote === 'dance') d.push({ x: me.x, z: me.z });
    for (const a of d) { const g = d.filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < 3.2); if (g.length > 1) { let x = 0, z = 0; g.forEach((b) => { x += b.x; z += b.z; }); mat = mat || board(); if (!mat.visible) { mat.visible = true; mat.scale.set(0.05, 0.05, 1); mat.position.set(x / g.length + 0.5, 0.025, z / g.length + 0.5); mat.rotation.z = 0.1; if (C.sound && C.sound.paper) C.sound.paper(); } matT = 2.5; break; } }
  }

  /* ---------- your name on the ground, in chalk ---------- */
  const tagM = new Map(); let tagData = [];
  function drawTag(t) {
    const W = 512, H = 200, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), L = C.B.look ? C.B.look(t.av) : { c1: '#f0ead4', c2: '#e2832f' }, r = C.rng ? C.rng(C.hash(t.u + t.t)) : Math.random; let a = L.c1, b = L.c2; if (/^#(1|2)/.test(a)) a = '#f0ead4';
    const s = String(t.g || '?'); let fs = 118; const f = () => { g.font = fs + 'px ' + C.actors.MARK; }; f(); while (g.measureText(s).width > W * 0.84 && fs > 24) { fs *= 0.95; f(); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.save(); g.translate(W / 2, H / 2); g.rotate(-0.045);
    if (t.k === 0) { g.lineWidth = 7; g.strokeStyle = a; g.globalAlpha = 0.9; g.strokeText(s, 0, 0); }
    else if (t.k === 1) { g.lineWidth = 20; g.strokeStyle = b; g.strokeText(s, 0, 0); g.fillStyle = a; g.fillText(s, 0, 0); }
    else if (t.k === 2) { g.globalAlpha = 0.95; g.fillStyle = a; g.fillText(s, 0, 0); g.strokeStyle = a; g.lineWidth = 9; g.lineCap = 'round'; const w = g.measureText(s).width / 2; g.beginPath(); g.moveTo(-w, fs * 0.5); g.quadraticCurveTo(0, fs * 0.72, w + 14, fs * 0.42); g.stroke(); }
    else { g.fillStyle = b; g.fillText(s, 7, 8); g.fillStyle = a; g.fillText(s, 0, 0); g.lineWidth = 3; g.strokeStyle = 'rgba(20,18,14,.8)'; g.strokeText(s, 0, 0); }
    g.restore(); g.fillStyle = a; for (let i = 0; i < 46; i++) { const q = r() * Math.PI * 2, d = 0.3 + r() * 0.7; g.globalAlpha = 0.25 + r() * 0.5; g.beginPath(); g.arc(W / 2 + Math.cos(q) * W * 0.46 * d, H / 2 + Math.sin(q) * H * 0.42 * d, 0.8 + r() * 2.2, 0, 7); g.fill(); }
    /* the pavement shows through chalk */
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { g.globalAlpha = 0.2 + r() * 0.5; g.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 2); } return c;
  }
  function tags(list) {
    tagData = list || []; const keep = new Set(); for (const t of tagData) { const k = t.u + '|' + t.t; keep.add(k); if (tagM.has(k)) continue; if (!C.isOpen(Math.floor(t.x), Math.floor(t.z))) continue; const tx = new T.CanvasTexture(drawTag(t)); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(3.1, 1.21), C.keepAlpha(C.texMat({ map: tx, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }))); m.rotation.set(-Math.PI / 2, 0, t.a || 0); m.position.set(t.x, 0.014, t.z); m.receiveShadow = true; m.renderOrder = 1; C.scene.add(m); tagM.set(k, m); }
    for (const [k, m] of tagM) if (!keep.has(k)) { C.scene.remove(m); m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); tagM.delete(k); }
  }
  N.draw = tags;
  N.tag = async function () {
    if (!C.B.me().signedIn) { C.B.signin(); return; } const x = me.x + 0.5, z = me.z + 0.5 + 0.95, bad = [-1.4, -0.7, 0, 0.7, 1.4].some((d) => { const i = Math.floor(x + d), k = Math.floor(z); return !world.walkable(i, k) || world.trig[world.I(i, k)] >= 0 || !C.isOpen(i, k); });
    if (bad) { C.ui.toast('Needs more open ground. Step away from the booths.'); return; }
    const k = C.local.tagK = ((C.local.tagK | 0) + 1) % 4; C.saveLocal(); if (C.sound && C.sound.spray) C.sound.spray();
    try { const r = await C.B.tag({ x, z, a: Math.random() * 0.3 - 0.15, k }); N.tv = r.tags.v; tags(r.tags.t); C.ui.log(r.over ? 'You went over ' + (r.over === 1 ? 'a tag' : r.over + ' tags') : 'Your name is on the ground for everyone', ''); } catch (e) { const m = String(e && e.message || e); C.ui.toast(/toofast/.test(m) ? 'Let the paint dry. One every 20 seconds.' : /cove-/.test(m) ? 'You can\'t do that right now.' : 'That didn\'t work. Try again.'); }
  };

  /* ---------- chat, the lobby button and the list ---------- */
  const hist = [];
  function line(who, text, u, mine) {
    hist.push([who, text, u]); if (hist.length > 60) hist.shift(); const li = document.createElement('li'); li.innerHTML = (u ? '<button type="button" data-who="' + esc(u) + '">' + esc(who) + '</button> ' : '<b class="' + (mine ? 'mine' : '') + '">' + esc(who) + '</b> ') + '<span>' + esc(text) + '</span>'; C.ui.logEl(li);
  }
  function chatState() { const i = $('#chatIn'), ok = N.on; i.disabled = !ok; i.placeholder = ok ? 'Say something (Enter)' : C.B.me().signedIn ? 'Walking in…' : 'Make an account to talk'; $('#tagB').hidden = !ok; document.body.classList.toggle('live', ok); }
  function chip() { const n = N.ppl.size + 1; $('#lobbyB').innerHTML = N.on ? '<i class="dot"></i>Lobby ' + N.lob + ' <b>' + n + '</b>' : C.B.me().signedIn ? 'Walking in…' : 'Just you'; }
  N.say = function (s) { s = String(s || '').trim().slice(0, 120); if (!s) return; if (!N.on) { C.ui.toast('Not connected yet.'); return; } say = s; soon(20); };
  N.panel = function () {
    if (!C.B.me().signedIn) { C.B.signin(); return; } wantLobs = true; soon(20); draw(); N.onLobs = draw;
    function draw() {
      if (N.onLobs === draw && !document.querySelector('#panel .lob') && draw.up) return; draw.up = true;
      const L = N.lobs || [[N.lob, N.ppl.size + 1]], full = 20, ps = [...N.ppl.values()], next = L.reduce((m, l) => Math.max(m, l[0]), 0) + 1;
      C.ui.panel('Lobbies', '<div class="lob"><ul class="lob-l">' + L.map((l) => '<li' + (l[0] === N.lob ? ' class="me"' : '') + '><b>Lobby ' + l[0] + '</b><span class="bar"><i style="width:' + Math.min(100, l[1] / full * 100) + '%"></i></span><em>' + l[1] + ' of ' + full + '</em>' + (l[0] === N.lob ? '<span class="here">You\'re here</span>' : '<button type="button" class="chip" data-lob="' + l[0] + '"' + (l[1] >= full ? ' disabled' : '') + '>' + (l[1] >= full ? 'Full' : 'Walk over') + '</button>') + '</li>').join('') + (next <= 10 && L.some((l) => l[1] > 1) ? '<li><b>Lobby ' + next + '</b><span class="bar"></span><em>Empty</em><button type="button" class="chip" data-lob="' + next + '">Open it</button></li>' : '') + '</ul>' +
        '<h3>Here now</h3><ul class="lob-p">' + (ps.length ? ps.map((p) => '<li><span class="ic">' + (C.B.icon(p.look.icon, p.look.c1, p.look.c2) || '') + '</span><b>' + esc(p.g) + '</b><em>LV ' + (p.lv || 1) + (p.w ? ', in a game' : '') + '</em><button type="button" class="chip" data-who="' + esc(p.u) + '">Card</button><button type="button" class="chip" data-mute="' + esc(p.u) + '">' + (mute.has(p.u) ? 'Unmute' : 'Mute') + '</button><button type="button" class="chip" data-rep="' + esc(p.u) + '">Report</button></li>').join('') : '<li class="none">Just you so far.</li>') + '</ul></div>', '<button type="button" class="btn" data-inv>Invite friends</button>');
    }
  };
  document.addEventListener('click', async (e) => {
    const t = e.target; let b;
    if ((b = t.closest('[data-lob]'))) { N.want = +b.dataset.lob; join = true; first0 = true; C.ui.close(); C.ui.toast('Walking over to lobby ' + N.want); soon(10); return; }
    if ((b = t.closest('[data-who]'))) { C.ui.close(); C.B.card(b.dataset.who); return; }
    if ((b = t.closest('[data-mute]'))) { const u = b.dataset.mute; mute.has(u) ? mute.delete(u) : mute.add(u); b.textContent = mute.has(u) ? 'Unmute' : 'Mute'; return; }
    if ((b = t.closest('[data-rep]'))) { b.disabled = true; try { const ok = await C.B.report(b.dataset.rep); mute.add(b.dataset.rep); C.ui.toast(ok ? 'Reported. The admins see what they said, and you won\'t see their messages.' : 'They haven\'t said anything yet, so there\'s nothing to report. Muted them for you.'); } catch (x) { b.disabled = false; C.ui.toast('That didn\'t send. Try again.'); } return; }
    if (t.closest('[data-inv]')) { C.ui.close(); C.B.invite(N.lob); return; }
  });

  N.init = function () {
    /* starting or closing a game shows up for the others right away */
    let was = ''; setInterval(() => { const w = C.B.where ? C.B.where() : { city: true, game: '' }, k = w.game + '|' + w.city; if (k !== was) { was = k; if (N.on) soon(60); else if (w.city) soon(60); } }, 700);
    me = C.me; world = C.world; chatState(); chip(); $('#lobbyB').addEventListener('click', N.panel); $('#tagB').addEventListener('click', () => { N.tag(); $('#tagB').blur(); });
    const i = $('#chatIn'); i.maxLength = 120; i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') i.blur(); if (e.key === 'Enter') { const s = i.value; i.value = ''; if (s.trim()) N.say(s); i.blur(); C.renderer.domElement.focus && C.renderer.domElement.focus(); } }); i.addEventListener('focus', () => document.body.classList.add('talk')); i.addEventListener('blur', () => document.body.classList.remove('talk'));
    if (document.fonts && document.fonts.load) document.fonts.load('40px "Sedgwick Ave Display"', 'C0VE').then(() => { const l = tagData; tags([]); tags(l); }, () => {});
    if (C.B.lobby) { const l = C.B.lobby(); if (l) N.want = l; } timer = setTimeout(tick, 400);
    addEventListener('pagehide', () => { try { if (N.on) C.B.net({ bye: 1 }).catch(() => {}); } catch (e) {} }); document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(50); });
  };
  /* your cube, name or level changed */
  N.relook = () => { look = true; };
  /* the hub wants you in a certain lobby (a friend's invite) */
  N.go = (l) => { if (l && l !== N.lob) { N.want = l; join = true; first0 = true; soon(10); } };
  window.cityLobby = (l) => N.go(l);
})(window.CITY);
