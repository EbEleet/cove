/* C0VE City: the sound of the place, made on the fly (no audio files). A bed of city hum, and things you hear
   as you get near them: water, birds, trains, cars, crowds, sizzling food, fountains, and a boombox in the square */
(function (C) {
  'use strict';
  const S = C.sound = {}; let ac = null, out, wet, noiseB, brownB, on = false, L = {}, beat = null;
  S.hubOn = () => { try { return !(C.hub && C.hub.sound && C.hub.sound() === false); } catch (e) { return true; } };
  const wanted = () => { try { if (C.hub && C.hub.sound) { const h = C.hub.sound(); if (h === false) return false; } } catch (e) {} return C.settings.sound !== false; };
  S.on = () => on && wanted(); S.state = () => ac ? ac.state : 'none';
  function buf(sec, fn) { const b = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate), d = b.getChannelData(0); fn(d); return b; }
  function start() {
    if (ac || !wanted()) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch (e) { return; }
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.connect(ac.destination);
    out = ac.createGain(); out.gain.value = 0; out.connect(comp); out.gain.linearRampToValueAtTime(0.85, ac.currentTime + 2.5);
    noiseB = buf(3, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    brownB = buf(6, (d) => { let v = 0; for (let i = 0; i < d.length; i++) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.2; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[d.length - 4000 + i] * (1 - k); } });
    /* a short echo off the buildings */
    const ir = ac.createBuffer(2, ac.sampleRate * 1.3, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2) * (i < 700 ? 0.25 : 1); }
    const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = 0.22; wet.connect(cv); cv.connect(out);
    const loop = (b, type, f, q, g0) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = b; s.loop = true; s.loopEnd = b.duration - 0.1; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = g0 || 0; s.connect(fl); fl.connect(g); g.connect(p); p.connect(out); s.start(0, Math.random() * 2); return { s, f: fl, g: g.gain, p: p.pan }; };
    L.hum = loop(brownB, 'lowpass', 210, 0.4, 0.2); L.air = loop(noiseB, 'bandpass', 900, 0.4, 0.006); L.sea = loop(noiseB, 'lowpass', 620, 0.3); L.crowd = loop(noiseB, 'bandpass', 520, 1.6); L.crowd2 = loop(noiseB, 'bandpass', 1150, 2.2); L.fount = loop(noiseB, 'bandpass', 2700, 0.5); L.sizz = loop(noiseB, 'highpass', 5200, 0.6); L.car = loop(brownB, 'lowpass', 420, 0.7); L.tyre = loop(noiseB, 'bandpass', 1300, 0.6); L.rail = loop(brownB, 'lowpass', 160, 1.1); L.leaf = loop(noiseB, 'bandpass', 4200, 0.7);
    on = true; boombox();
  }
  /* silent while a game is open, another tab is up, the window is hidden or C0VE's own sound is off (the city stops drawing then, so this has its own clock) */
  const away = () => document.hidden || (C.isPaused && C.isPaused()) || C.B.playing() || !wanted();
  const kick = () => { if (away()) return; if (!ac) start(); else if (ac.state === 'suspended') ac.resume(); };
  setInterval(() => { if (!ac) return; const a = away(); if (a && ac.state === 'running') ac.suspend(); else if (!a && ac.state === 'suspended') ac.resume(); }, 400);
  ['pointerdown', 'keydown', 'touchend'].forEach((e) => addEventListener(e, kick, { passive: true }));
  S.set = (v) => { C.settings.sound = v; C.saveSettings(); if (v) kick(); };
  const to = (p, v, k) => p.setTargetAtTime(v, ac.currentTime, k || 0.25);
  function hit(o) {
    if (!S.on() || !ac) return; const t = ac.currentTime + (o.at || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = o.b || noiseB; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.d); f.Q.value = o.q || 0.8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v, t + (o.a || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.d); p.pan.value = o.pan || 0; s.connect(f); f.connect(g); g.connect(p); p.connect(out); if (o.wet) p.connect(wet); s.start(t, Math.random() * 2); s.stop(t + o.d + 0.05);
  }
  function tone(o) {
    if (!S.on() || !ac) return; const t = ac.currentTime + (o.at || 0), s = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(); s.type = o.w || 'sine'; s.frequency.setValueAtTime(o.f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + (o.fd || o.d)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v, t + (o.a || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.d); p.pan.value = o.pan || 0; s.connect(g); g.connect(p); p.connect(o.to || out); if (o.wet) p.connect(wet); s.start(t); s.stop(t + o.d + 0.05);
  }
  S.hit = hit; S.tone = tone;
  /* footsteps: what you hear depends on what you're walking on */
  S.step = function (run) {
    if (!S.on() || !ac) return; const G = C.G, i = C.world.I(Math.round(C.me.x), Math.round(C.me.z)), g = C.world.elev[i] > 0.5 ? 'hollow' : C.world.ground[i], v = (run ? 0.17 : 0.105) * (0.8 + Math.random() * 0.4), pan = (Math.random() - 0.5) * 0.2;
    if (g === 'hollow') { tone({ f: 190 + Math.random() * 30, f2: 95, d: 0.12, v: v * 1.1, wet: 1 }); hit({ f: 1500, d: 0.04, v: v * 0.5 }); }
    else if (g === G.GRASS) hit({ f: 1900 + Math.random() * 600, d: 0.13, v: v * 0.7, q: 0.5, a: 0.02, pan });
    else if (g === G.SAND) hit({ f: 900 + Math.random() * 200, d: 0.17, v: v * 0.8, q: 0.4, a: 0.03, pan });
    else if (g === G.WOOD) { tone({ f: 150 + Math.random() * 40, f2: 80, d: 0.11, v: v * 1.3, pan }); hit({ f: 700, d: 0.05, v: v * 0.8, pan }); }
    else if (g === G.MARBLE) { hit({ f: 2600, d: 0.05, v: v * 0.9, q: 1.4, pan, wet: 1 }); tone({ f: 320, f2: 160, d: 0.05, v: v * 0.5, wet: 1 }); }
    else { hit({ f: 1100 + Math.random() * 500, d: 0.06, v, q: 0.7, pan }); hit({ type: 'lowpass', f: 210, d: 0.07, v: v * 1.4, pan }); if (Math.random() < 0.5) hit({ f: 3400, d: 0.05, v: v * 0.22, a: 0.01, pan, at: 0.03 }); }
  };
  S.click = () => hit({ f: 1800, d: 0.03, v: 0.06, q: 2 });
  S.paper = () => { hit({ f: 2600, f2: 1300, d: 0.22, v: 0.13, q: 0.4, a: 0.03 }); hit({ f: 4200, d: 0.09, v: 0.07, q: 0.5, at: 0.09 }); };
  /* other players: a soft pop for a message, two notes when someone walks in, a clap for a dap, a spray can */
  S.pop = () => tone({ f: 620, d: 0.09, v: 0.05, w: 'triangle' });
  S.hey = () => { tone({ f: 494, d: 0.16, v: 0.045, w: 'triangle', wet: 1 }); tone({ f: 659, d: 0.24, v: 0.045, at: 0.09, w: 'triangle', wet: 1 }); };
  S.clap = () => { hit({ f: 1500, d: 0.05, v: 0.42, q: 0.8 }); hit({ f: 900, d: 0.12, v: 0.24, q: 0.6, at: 0.012 }); hit({ type: 'lowpass', f: 180, d: 0.13, v: 0.4 }); };
  S.spray = () => { [0, 0.07, 0.13].forEach((at) => hit({ f: 3100, d: 0.03, v: 0.12, q: 5, at })); hit({ f: 5200, f2: 4300, d: 0.75, v: 0.16, a: 0.05, q: 0.4, at: 0.28 }); };
  S.stamp = () => { hit({ type: 'lowpass', f: 260, d: 0.2, v: 0.6 }); hit({ f: 1500, d: 0.06, v: 0.2 }); [523, 659, 784].forEach((f, k) => tone({ f, d: 0.5, v: 0.05, at: 0.14 + k * 0.08, w: 'triangle', wet: 1 })); };
  S.doors = () => { tone({ f: 740, d: 0.5, v: 0.08, wet: 1 }); tone({ f: 587, d: 0.7, v: 0.08, at: 0.24, wet: 1 }); hit({ f: 700, f2: 250, d: 0.7, v: 0.16, a: 0.12, at: 0.5, q: 0.5 }); };
  S.flap = (x, z) => { const d = Math.hypot(x - C.me.x, z - C.me.z); if (d < 10) for (let k = 0; k < 5; k++) hit({ f: 1300, d: 0.05, v: 0.05 / (1 + d * 0.4), at: k * 0.065, q: 0.6, pan: Math.max(-0.8, Math.min(0.8, (x - C.me.x) / 8)) }); };
  /* the boombox: a slow, dusty beat. Written here, note by note */
  function boombox() {
    const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; g.gain.value = 0; f.connect(g); const p = ac.createStereoPanner(); g.connect(p); p.connect(out); g.connect(wet); beat = { g: g.gain, p: p.pan, f, next: ac.currentTime + 0.3, i: 0 };
    const n = (t, fr, d, v, w, a) => { const o = ac.createOscillator(), e = ac.createGain(); o.type = w; o.frequency.value = fr; o.detune.value = Math.sin(t * 2.1) * 9; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + (a || 0.008)); e.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(e); e.connect(f); o.start(t); o.stop(t + d + 0.02); return o; };
    const nz = (t, fr, d, v, type) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = noiseB; fl.type = type; fl.frequency.value = fr; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(fl); fl.connect(e); e.connect(f); s.start(t, Math.random()); s.stop(t + d + 0.02); };
    const M = (k) => 440 * Math.pow(2, (k - 69) / 12), CH = [[50, 65, 69, 72, 76], [43, 65, 69, 71, 76], [48, 64, 67, 71, 74], [45, 64, 67, 72, 76]], LEAD = [[4, 81], [7, 79], [10, 76], [20, 74], [23, 76], [26, 72], [36, 79], [39, 76], [42, 74], [46, 72], [54, 71], [58, 69]], st = 60 / 82 / 4;
    beat.tick = () => { while (beat.next < ac.currentTime + 0.3) { const i = beat.i, s = i % 16, bar = Math.floor(i / 16) % 4, t = beat.next + (s % 2 ? st * 0.24 : 0), c = CH[bar];
      if (s === 0 || s === 7 || s === 10) { const o = n(t, 118, 0.28, 0.85, 'sine', 0.002); o.frequency.exponentialRampToValueAtTime(42, t + 0.11); }
      if (s === 4 || s === 12) { nz(t, 1500, 0.17, 0.3, 'bandpass'); nz(t, 4200, 0.09, 0.14, 'highpass'); n(t, 185, 0.09, 0.2, 'triangle'); }
      if (s % 2 === 0) nz(t, 7600, s % 4 === 2 ? 0.07 : 0.03, 0.075, 'highpass');
      if (s === 0 || s === 6 || s === 10) n(t, M(c[0] - 12), s ? 0.32 : 0.6, 0.4, 'triangle', 0.012);
      if (s === 0 || s === 9) c.slice(1).forEach((k, q) => n(t + q * 0.013, M(k), s ? 0.85 : 1.9, 0.07, 'triangle', 0.02));
      if (Math.floor(i / 64) % 2) for (const [q, k] of LEAD) if (q === i % 64) n(t, M(k), 0.5, 0.085, 'sine', 0.01);
      if (Math.random() < 0.3) nz(t, 5000, 0.006, 0.03, 'highpass'); beat.next += st; beat.i++; } };
  }
  let slow = 0, bird = 2, far = 6, chime = 9, lastC = {};
  S.frame = function (dt, t, me) {
    if (!ac) return; const yes = S.on() && !document.hidden; if (yes !== lastC.on) { lastC.on = yes; to(out.gain, yes ? 0.85 : 0, 0.3); } if (!yes) return;
    if (beat) { if (ac.currentTime - beat.next > 1) beat.next = ac.currentTime + 0.1; beat.tick(); }
    slow -= dt; if (slow > 0) return; slow = 0.12;
    const W = C.world, near = (x, z, r) => Math.max(0, 1 - Math.hypot(x - me.x, z - me.z) / r), pan = (x) => Math.max(-0.75, Math.min(0.75, (x - me.x) / 12)), n = C.U.uNight.value;
    let sea = 0, sp = 0; for (let a = 0; a < 8; a++) for (const r of [2, 5, 9]) { const x = Math.round(me.x + Math.cos(a * 0.785) * r), z = Math.round(me.z + Math.sin(a * 0.785) * r); if (x < 0 || z < 0 || x >= C.W || z >= C.H || W.ground[W.I(x, z)] === 0) { sea += 0.14 / r; sp += Math.cos(a * 0.785) * 0.1; } }
    to(L.sea.g, sea * (0.42 + 0.3 * Math.sin(t * 0.72)) * 1.1, 0.5); to(L.sea.f.frequency, 460 + 360 * (0.5 + 0.5 * Math.sin(t * 0.72)), 0.4); to(L.sea.p, Math.max(-0.7, Math.min(0.7, sp)), 0.5);
    const d = W.distAt(Math.round(me.x), Math.round(me.z)), park = d === 'oak' || d === 'north'; to(L.hum.g, park ? 0.10 : d === 'cove' ? 0.12 : 0.21, 1); to(L.leaf.g, park ? 0.010 + 0.007 * Math.sin(t * 0.4) : 0.002, 0.8);
    const ppl = C.actors.crowd ? C.actors.crowd(me) : 0, mur = Math.min(1, ppl / 9) * (0.6 + 0.4 * Math.sin(t * 2.3) * Math.sin(t * 5.1)); to(L.crowd.g, mur * 0.036, 0.15); to(L.crowd2.g, mur * 0.018 * (0.5 + 0.5 * Math.sin(t * 7.7)), 0.08); to(L.crowd.f.frequency, 430 + 170 * Math.sin(t * 1.9), 0.1);
    let fo = 0, fp = 0; for (const f of W.fountains) { const k = near(f.x, f.z, 13); if (k > fo) { fo = k; fp = pan(f.x); } } to(L.fount.g, fo * fo * 0.055); to(L.fount.p, fp);
    let sz = 0, zp = 0; for (const s of W.stalls || []) { const k = near(s.x, s.z, 6); if (k > sz) { sz = k; zp = pan(s.x); } } to(L.sizz.g, sz * sz * 0.03 * (0.7 + 0.3 * Math.random())); to(L.sizz.p, zp);
    const cr = C.actors.nearCar ? C.actors.nearCar(me) : null; if (cr) { const k = Math.max(0, 1 - cr.d / 15); to(L.car.g, k * k * 0.5, 0.12); to(L.tyre.g, k * k * 0.045, 0.12); to(L.car.p, pan(cr.x), 0.12); to(L.tyre.p, pan(cr.x), 0.12); to(L.car.f.frequency, 260 + k * 260, 0.2); }
    const tr = C.actors.nearTrain ? C.actors.nearTrain(me) : null, tk = tr ? Math.max(0, 1 - tr.d / 34) * Math.min(1, tr.v / 3) : 0; to(L.rail.g, tk * tk * 1.6, 0.25); if (tr) to(L.rail.p, pan(tr.x), 0.3); if (tk > 0.12 && Math.random() < 0.16 + tk * 0.2) { hit({ f: 1900, d: 0.05, v: tk * 0.08, q: 3, pan: pan(tr.x), wet: 1 }); hit({ f: 1700, d: 0.05, v: tk * 0.07, q: 3, at: 0.09, pan: pan(tr.x) }); }
    if (beat && W.spots.boombox) { const b = W.spots.boombox, k = near(b.x, b.z, 26), hub = (() => { try { return C.hub && C.hub.music && C.hub.music(); } catch (e) { return false; } })(); to(beat.g, hub ? 0 : Math.pow(k, 1.7) * 0.3, 0.3); to(beat.p, pan(b.x), 0.3); to(beat.f.frequency, 700 + 3000 * k * k, 0.3); }
    bird -= 0.12; if (bird < 0) { if (sea > 0.12 && n < 0.95) { bird = 3 + Math.random() * 7; const p = Math.random() * 1.4 - 0.7; for (let q = 0; q < 2 + Math.random() * 3; q++) tone({ f: 1250, f2: 820, d: 0.3, v: 0.022, w: 'sawtooth', at: q * 0.36, pan: p, a: 0.05, wet: 1 }); } else if (n < 0.95 && (park || Math.random() < 0.35)) { bird = 1.4 + Math.random() * 5; const p = Math.random() * 1.6 - 0.8, f0 = 2300 + Math.random() * 1700; for (let q = 0; q < 2 + Math.random() * 4; q++) tone({ f: f0 * (1 + Math.random() * 0.2), f2: f0 * (0.8 + Math.random() * 0.5), d: 0.09, v: 0.016, at: q * 0.13, pan: p, wet: 1 }); } else if (n >= 0.95 && park) { bird = 0.6; for (let q = 0; q < 3; q++) tone({ f: 4300, d: 0.035, v: 0.008, at: q * 0.06, pan: 0.5, a: 0.01 }); } else bird = 2; }
    far -= 0.12; if (far < 0) { far = 9 + Math.random() * 16; const p = Math.random() * 1.6 - 0.8, r = Math.random(); if (park && r < 0.6) { for (let q = 0; q < 2; q++) tone({ f: 430, f2: 280, d: 0.16, v: 0.016, w: 'square', at: q * 0.32, pan: p, wet: 1 }); } else if (r < 0.5) { for (const f of [392, 494]) tone({ f, d: 0.26 + Math.random() * 0.3, v: 0.010, w: 'sawtooth', pan: p, a: 0.02, wet: 1 }); } else if (r < 0.8) { for (let q = 0; q < 5; q++) tone({ f: q % 2 ? 640 : 860, f2: q % 2 ? 860 : 640, d: 0.85, v: 0.0055, w: 'triangle', at: q * 0.8, pan: p, a: 0.1, wet: 1 }); } else hit({ type: 'lowpass', f: 300, d: 0.5, v: 0.12, pan: p, wet: 1 }); }
    if (d === 'station') { chime -= 0.12; if (chime < 0) { chime = 18 + Math.random() * 14; [784, 659, 523].forEach((f, q) => tone({ f, d: 0.9, v: 0.035, at: q * 0.34, wet: 1 })); } }
  };
})(window.CITY);
