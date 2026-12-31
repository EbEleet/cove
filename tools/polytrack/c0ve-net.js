/* C0VE PolyTrack multiplayer: invite codes and the C0VE relay, both through the Apps Script (ptNet in Code.gs).
   PolyTrack talks to its multiplayer server over a WebSocket; the mod's patch hands that socket to
   window.__coveSignalSocket (the build points it here), so invites are made and joined through the script.
   Players connect to each other directly when their network allows it. When it doesn't (school Wi-Fi often
   keeps devices apart), the game's data goes through the script instead: slower, but it works.
   Runs before PolyTrack's page is written, and only when C0VE's script is there. */
(function () {
  'use strict';
  var GAS = null;
  try { GAS = window.parent && window.parent !== window && window.parent.COVE_GAS; } catch (e) {}
  if (!GAS || typeof GAS.ptNet !== 'function') return;

  var VER = '0.6.3';
  var STUN = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
  var uid = function () { try { return crypto.randomUUID(); } catch (e) { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12) + '-' + Math.random().toString(36).slice(2, 12); } };
  var forceRelay = function () { try { return localStorage.getItem('cove-pt-relay') === '1'; } catch (e) { return false; } };
  var log = function () { try { console.info.apply(console, ['[C0VE net]'].concat([].slice.call(arguments))); } catch (e) {} };

  /* what a player reads when an invite can't be made or joined */
  var OLD = 'Multiplayer needs the newest C0VE script. Ask the site owner to update it.';
  var DOWN = 'C0VE isn\'t answering right now. Check your internet and try again.';
  /* PolyTrack's own box only says "Failed to create invite", so the reason goes under it */
  function why(text) {
    if (text !== OLD && text !== DOWN) return;
    /* the join screen waits up to a second before it shows its error, so look a few times */
    [30, 500, 1200, 2200].forEach(function (ms) {
      setTimeout(function () {
        [].forEach.call(document.querySelectorAll('.error-container, .error-message, .error-box'), function (b) {
          if (!b.textContent || b.querySelector('.c0ve-why')) return;
          var d = document.createElement('div'); d.className = 'c0ve-why'; d.textContent = text;
          d.style.cssText = 'margin:8px 0 0;max-width:460px;color:#fff;font-size:17px;line-height:1.35;white-space:normal';
          b.appendChild(d);
        });
      }, ms);
    });
  }
  /* a trip that never comes back (a laptop that slept, a dropped connection) counts as failed, so nothing waits forever */
  var TRIP_MS = 25000, WAIT_MS = 20000;
  function trip(req) {
    return new Promise(function (res, rej) {
      var t = setTimeout(function () { rej(new Error('no answer')); }, TRIP_MS);
      Promise.resolve(GAS.ptNet(req)).then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); });
    });
  }

  /* ---------- one trip to the script at a time, carrying every mailbox on this page ---------- */
  var NET = (function () {
    var eps = {}, ops = [], busy = false, timer = 0, last = 0, fails = 0;
    function delay() {
      var fast = false;
      for (var k in eps) if (eps[k].fast()) fast = true;
      return Math.max(0, (fast ? 260 : 2400) - (Date.now() - last));
    }
    function kick(now) {
      if (busy) return;
      clearTimeout(timer);
      if (!ops.length && !Object.keys(eps).length) return;
      timer = setTimeout(tick, now ? Math.max(0, 140 - (Date.now() - last)) : delay());
    }
    function take(e) {
      var out = [], size = 0;
      while (e.q.length && size < 60000 && out.length < 200) { var it = e.q.shift(); size += it[2] || 64; out.push(it); }
      return out;
    }
    function tick() {
      timer = 0;
      var list = [], o = [], keys = {};
      ops = ops.filter(function (x) { if (keys[x.k]) return true; keys[x.k] = 1; o.push(x); return false; });
      for (var k in eps) list.push(eps[k]);
      if (!list.length && !o.length) return;
      busy = true; last = Date.now();
      var req = { eps: list.map(function (e) { e.sent = take(e); return { sid: e.sid, h: e.host ? 1 : 0, peers: e.peers.slice(0, 24), seen: e.seen, send: e.sent.map(function (s) { return [s[0], s[1]]; }) }; }) };
      o.forEach(function (x) { req[x.k] = x.v; });
      trip(req).then(function (r) {
        fails = 0;
        r = r || {};
        o.forEach(function (x) { try { x.done(r[x.k] || { err: 'nothing came back' }); } catch (err) { setTimeout(function () { throw err; }); } });
        list.forEach(function (e, i) {
          var a = (r.eps || [])[i] || {};
          var took = Math.max(0, a.took | 0);
          if (eps[e.sid] === e) e.q = e.sent.slice(took).concat(e.q);
          e.sent = null;
          (a.got || []).forEach(function (g) {
            var from = g[0], seq = +g[1];
            if (!(seq > (e.seen[from] || 0))) return;
            e.seen[from] = seq;
            try { e.on(from, g[2]); } catch (err) { setTimeout(function () { throw err; }); }
          });
          if (a.j && e.joiners) e.joiners(a.j);
          if (a.gone && a.gone.length && e.gone) e.gone(a.gone);
        });
      }, function (err) {
        list.forEach(function (e) { if (e.sent) { e.q = e.sent.concat(e.q); e.sent = null; } });
        fails++;
        var m = String(err && err.message || err), old = /cove-fn/.test(m);
        log('trip failed', m);
        /* an invite being made or joined tries again for a while, then says what's wrong; an old script will never answer */
        o.forEach(function (x) {
          if (old || Date.now() - x.at > WAIT_MS) { try { x.done({ err: old ? OLD : DOWN }); } catch (e) {} } else ops.push(x);
        });
        if (old || fails > 12) {
          ops.splice(0).forEach(function (x) { try { x.done({ err: old ? OLD : DOWN }); } catch (e) {} });
          for (var k in eps) { try { eps[k].dead && eps[k].dead(); } catch (e) {} }
        }
      }).then(function () {
        busy = false;
        kick(ops.length > 0 || list.some(function (e) { return e.q.length; }));
      });
    }
    return {
      add: function (sid, o) {
        var e = { sid: sid, peers: [], q: [], seen: {}, host: false, on: function () {}, fast: function () { return true; } };
        for (var k in o) e[k] = o[k];
        eps[sid] = e; kick(true); return e;
      },
      del: function (sid) { delete eps[sid]; },
      send: function (sid, to, msg) {
        var e = eps[sid]; if (!e) return;
        var s = JSON.stringify(msg);
        e.q.push([to, msg, s.length]); kick(true);
      },
      op: function (k, v) { return new Promise(function (res) { ops.push({ k: k, v: v, done: res, at: Date.now() }); kick(true); }); },
      /* a last word as the page closes (best effort) */
      bye: function (sid, peers, msgs) {
        try { GAS.ptNet({ eps: [{ sid: sid, peers: peers, seen: {}, send: msgs }] }); } catch (e) {}
      },
      size: function (sid) { var e = eps[sid]; return e ? e.q.length : 0; },
      drop: function (sid, test) { var e = eps[sid]; if (e) e.q = e.q.filter(function (it) { return !test(it[1]); }); }
    };
  })();

  /* ---------- the invite server: what vps.kodub.com/multiplayer/host and /join did ---------- */
  function Signal(url) {
    var t = new EventTarget();
    var self = this;
    ['addEventListener', 'removeEventListener', 'dispatchEvent'].forEach(function (m) { self[m] = t[m].bind(t); });
    this.url = String(url || '');
    this.readyState = 0; this.bufferedAmount = 0; this.extensions = ''; this.protocol = ''; this.binaryType = 'blob';
    this.role = /\/multiplayer\/host/.test(this.url) ? 'host' : 'join';
    this.sid = uid();
    this.sessions = {};          /* host: session -> joiner's mailbox */
    this.hostSid = ''; this.session = '';
    this.joiners = 0;
    var me = this;
    setTimeout(function () { if (me.readyState !== 0) return; me.readyState = 1; me._emit('open', new Event('open')); }, 0);
  }
  Signal.CONNECTING = 0; Signal.OPEN = 1; Signal.CLOSING = 2; Signal.CLOSED = 3;
  Signal.prototype._emit = function (type, ev) {
    if ((type === 'message' || type === 'open') && this.readyState !== 1) return;
    try { if (typeof this['on' + type] === 'function') this['on' + type](ev); } catch (e) { setTimeout(function () { throw e; }); }
    this.dispatchEvent(ev);
  };
  Signal.prototype._msg = function (o) { this._emit('message', new MessageEvent('message', { data: JSON.stringify(o) })); };
  Signal.prototype._box = function () {
    var me = this;
    if (this.box) return;
    this.box = NET.add(this.sid, {
      host: this.role === 'host',
      peers: this.hostSid ? [this.hostSid] : [],
      fast: function () { return me.role === 'join' || Date.now() - me.joiners < 90000; },
      on: function (from, m) {
        if (me.readyState !== 1 || !m || typeof m !== 'object') return;
        if (me.role === 'host' && m.session) { me.sessions[m.session] = from; me.joiners = Date.now(); }
        me._msg(m);
      },
      joiners: function (list) {
        list.forEach(function (x) { if (!me.sessions[x[0]]) me.joiners = Date.now(); me.sessions[x[0]] = x[1]; });
      },
      dead: function () { me.close(1011, 'C0VE is not reachable'); }
    });
  };
  Signal.prototype.send = function (data) {
    if (this.readyState !== 1) throw new DOMException('WebSocket is not open', 'InvalidStateError');
    var p; try { p = JSON.parse(String(data)); } catch (e) { return; }
    if (!p || typeof p !== 'object') return;
    var me = this;
    if (p.type === 'ping') { setTimeout(function () { me._msg({ type: 'pong' }); }, 0); return; }
    if (this.role === 'host') {
      if (p.type === 'createInvite') {
        NET.op('host', { sid: this.sid, key: String(p.key || ''), nick: String(p.nickname || '') }).then(function (r) {
          if (me.readyState !== 1) return;
          if (!r || r.err) { me._msg({ type: 'error', error: String(r && r.err || 'ServerError') }); why(r && r.err); return; }
          me._box();
          me._msg({ type: 'createInvite', inviteCode: r.code, key: r.key, timeoutMilliseconds: r.ms, censoredNickname: r.nick || null });
        });
        return;
      }
      var to = p.session && this.sessions[p.session];
      if (to) NET.send(this.sid, to, p);
      return;
    }
    /* joining: the first message carries the invite code and the offer, the rest are ICE candidates */
    if (p.inviteCode != null && !this.session && !this.joining) {
      this.joining = true;
      var m = {
        type: 'joinInvite', offer: String(p.offer || ''), version: String(p.version || VER),
        mods: Array.isArray(p.mods) ? p.mods.filter(function (x) { return typeof x === 'string'; }).slice(0, 20) : [],
        isModsVanillaCompatible: p.isModsVanillaCompatible !== false,
        nickname: String(p.nickname || 'Guest'), countryCode: typeof p.countryCode === 'string' ? p.countryCode : null,
        carStyle: String(p.carStyle || ''), iceServers: iceList()
      };
      NET.op('join', { sid: this.sid, code: String(p.inviteCode), m: m }).then(function (r) {
        me.joining = false;
        if (me.readyState !== 1) return;
        if (!r || r.err) {
          me._msg({ type: 'error', error: r && r.err === 'ExpiredInvite' ? 'ExpiredInvite' : String(r && r.err || 'ServerError') });
          why(r && r.err);
          me.close(1000, 'Join failed');
          return;
        }
        me.hostSid = r.host; me.session = r.session;
        me._box();
        (me.held || []).forEach(function (x) { NET.send(me.sid, me.hostSid, Object.assign({}, x, { type: 'iceCandidate', session: me.session })); });
        me.held = null;
      });
      return;
    }
    if ('candidate' in p) {
      var c = { version: VER, candidate: p.candidate };
      if (!this.session) { (this.held = this.held || []).push(c); return; }
      NET.send(this.sid, this.hostSid, Object.assign(c, { type: 'iceCandidate', session: this.session }));
    }
  };
  Signal.prototype.close = function (code, reason) {
    if (this.readyState >= 2) return;
    this.readyState = 2;
    var me = this;
    if (this.role === 'host') { if (this.box) NET.op('unhost', { sid: this.sid }); }
    else if (this.session) NET.send(this.sid, this.hostSid, { version: VER, type: 'joinDisconnect', session: this.session });
    /* let the last messages go out, then stop checking this mailbox */
    setTimeout(function () { NET.del(me.sid); }, NET.size(this.sid) ? 2500 : 0);
    this.readyState = 3;
    this._emit('close', new CloseEvent('close', { code: code || 1000, reason: reason || '', wasClean: (code || 1000) === 1000 }));
  };
  function iceList() {
    var c = window.POLYTRACK_ICE_SERVERS || window.POLYTRACK_TURN_CONFIG;
    var l = Array.isArray(c) ? c : c && Array.isArray(c.iceServers) ? c.iceServers : [];
    l = l.filter(function (s) { return s && (typeof s.urls === 'string' || Array.isArray(s.urls)); }).map(function (s) { var o = { urls: s.urls }; if (typeof s.username === 'string') o.username = s.username; if (typeof s.credential === 'string') o.credential = s.credential; return o; });
    return l.length ? l : STUN.map(function (s) { return { urls: s.urls }; });
  }
  window.__coveSignalSocket = Signal;

  /* ---------- connections: direct first; if that doesn't connect, the C0VE relay ---------- */
  var Native = window.RTCPeerConnection;
  if (typeof Native !== 'function') return;
  var TAG = /\r?\na=x-c0ve-relay:([A-Za-z0-9-]{8,48})/;
  var tag = function (sdp, rid) { return String(sdp || '').replace(/\s+$/, '') + '\r\na=x-c0ve-relay:' + rid + '\r\n'; };
  var untag = function (sdp) { return String(sdp || '').replace(TAG, ''); };
  var b64 = function (u8) { var s = ''; for (var i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
  var unb64 = function (s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  var bytes = function (d) {
    if (d instanceof ArrayBuffer) return new Uint8Array(d);
    if (ArrayBuffer.isView(d)) return new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
    if (typeof d === 'string') return new TextEncoder().encode(d);
    throw new TypeError('Unsupported data');
  };
  var DECIDE_MS = 7000, GIVE_UP_MS = 30000;
  var live = new Set();

  function Channel(pc, label, o) {
    var t = new EventTarget(), self = this;
    ['addEventListener', 'removeEventListener', 'dispatchEvent'].forEach(function (m) { self[m] = t[m].bind(t); });
    this.pc = pc; this.label = String(label); this.id = o.id; this.ordered = o.ordered !== false;
    this.maxRetransmits = o.maxRetransmits == null ? null : o.maxRetransmits; this.negotiated = true; this.protocol = '';
    this.binaryType = 'arraybuffer'; this.readyState = 'connecting'; this.bufferedAmount = 0; this.bufferedAmountLowThreshold = 0;
    this.inner = null; this.held = [];
    try {
      this.inner = pc.inner.createDataChannel(label, o);
      this.inner.binaryType = 'arraybuffer';
      this.inner.addEventListener('message', function (e) { if (self.pc.mode === 'direct') self._data(e.data); else if (self.pc.mode === 'pending') self.held.push(e.data); });
      this.inner.addEventListener('open', function () { if (self.pc.mode === 'direct') self._open(); });
      this.inner.addEventListener('close', function () { if (self.pc.mode === 'direct') self._close(); });
    } catch (e) { this.inner = null; }
  }
  Channel.prototype._fire = function (type, ev) {
    try { if (typeof this['on' + type] === 'function') this['on' + type](ev); } catch (e) { setTimeout(function () { throw e; }); }
    this.dispatchEvent(ev);
  };
  Channel.prototype._open = function () { if (this.readyState !== 'connecting') return; this.readyState = 'open'; this._fire('open', new Event('open')); };
  Channel.prototype._close = function () { if (this.readyState === 'closed') return; this.readyState = 'closed'; this._fire('close', new Event('close')); };
  Channel.prototype._data = function (d) {
    if (this.readyState !== 'open') return;
    if (this.binaryType === 'arraybuffer' && !(d instanceof ArrayBuffer) && typeof d !== 'string') d = bytes(d).slice().buffer;
    this._fire('message', new MessageEvent('message', { data: d }));
  };
  Channel.prototype._direct = function () {
    var h = this.held; this.held = [];
    if (this.inner && this.inner.readyState === 'open') { this._open(); h.forEach(this._data, this); }
    else if (this.inner && (this.inner.readyState === 'closed' || this.inner.readyState === 'closing')) this._close();
  };
  Channel.prototype.send = function (d) {
    if (this.readyState !== 'open') throw new DOMException('RTCDataChannel.readyState is not \'open\'', 'InvalidStateError');
    if (this.pc.mode === 'direct') { this.inner.send(d); return; }
    var u = bytes(d);
    /* in the relay, a car update that can't go out right away is replaced by newer ones */
    if (!this.ordered && NET.size(this.pc.rid) > 60) NET.drop(this.pc.rid, function (m) { return Array.isArray(m) && m[0] === 1; });
    NET.send(this.pc.rid, this.pc.remote, [this.ordered ? 0 : 1, this.id, b64(u)]);
  };
  Channel.prototype.close = function () {
    if (this.readyState === 'closed') return;
    if (this.inner) try { this.inner.close(); } catch (e) {}
    this._close();
  };

  function Peer(cfg) {
    var t = new EventTarget(), self = this;
    ['addEventListener', 'removeEventListener', 'dispatchEvent'].forEach(function (m) { self[m] = t[m].bind(t); });
    this.inner = new Native(cfg || {});
    this.rid = uid(); this.remote = ''; this.mode = 'pending'; this.role = '';
    this.chans = {}; this.state = 'new'; this.ice = 'new'; this.timers = [];
    this.ctl = this.inner.createDataChannel('c0ve', { negotiated: true, id: 7 });
    this.ctl.onopen = function () { if (self.role === 'offer' && self.mode === 'pending' && self.remote && !forceRelay()) self._goDirect(true); };
    this.ctl.onmessage = function (e) { if (e.data === 'D' && self.role === 'answer' && self.mode === 'pending') self._goDirect(false); };
    this.onicecandidate = this.onconnectionstatechange = this.oniceconnectionstatechange = this.ondatachannel = null;
    this.endCand = false;
    this.inner.addEventListener('icecandidate', function (e) {
      if (self.mode === 'relay' || self.state === 'closed') return;
      self._cand(e.candidate);
    });
    var watch = function () {
      if (self.mode !== 'direct') { if (self.mode === 'pending') self._set('connecting', 'checking'); return; }
      self._set(self.inner.connectionState, self.inner.iceConnectionState);
    };
    this.inner.addEventListener('connectionstatechange', watch);
    this.inner.addEventListener('iceconnectionstatechange', watch);
    live.add(this);
  }
  Peer.generateCertificate = Native.generateCertificate;
  Peer.prototype._fire = Channel.prototype._fire;
  Peer.prototype._cand = function (c) {
    if (this.endCand) return;
    if (!c) this.endCand = true;
    var ev = new Event('icecandidate'); ev.candidate = c || null;
    this._fire('icecandidate', ev);
  };
  Peer.prototype._set = function (state, ice) {
    var a = state !== this.state, b = ice !== this.ice;
    this.state = state; this.ice = ice;
    if (b) this._fire('iceconnectionstatechange', new Event('iceconnectionstatechange'));
    if (a) this._fire('connectionstatechange', new Event('connectionstatechange'));
  };
  Object.defineProperties(Peer.prototype, {
    connectionState: { get: function () { return this.state; } },
    iceConnectionState: { get: function () { return this.ice; } },
    signalingState: { get: function () { return this.inner.signalingState; } },
    iceGatheringState: { get: function () { return this.inner.iceGatheringState; } },
    localDescription: { get: function () { return this.inner.localDescription; } },
    remoteDescription: { get: function () { return this.inner.remoteDescription; } },
    route: { get: function () { return this.mode; } }
  });
  Peer.prototype.createDataChannel = function (label, o) {
    o = o || {};
    var ch = new Channel(this, label, { negotiated: true, id: o.id | 0, ordered: o.ordered, maxRetransmits: o.maxRetransmits });
    this.chans[ch.id] = ch;
    return ch;
  };
  Peer.prototype.createOffer = function (o) {
    var me = this; this.role = 'offer';
    return this.inner.createOffer(o).then(function (d) { return { type: d.type, sdp: tag(d.sdp, me.rid) }; });
  };
  Peer.prototype.createAnswer = function (o) {
    var me = this; this.role = this.role || 'answer';
    return this.inner.createAnswer(o).then(function (d) { return { type: d.type, sdp: tag(d.sdp, me.rid) }; });
  };
  Peer.prototype.setLocalDescription = function (d) {
    var me = this;
    var p = d ? this.inner.setLocalDescription({ type: d.type, sdp: untag(d.sdp) }) : this.inner.setLocalDescription();
    return p.then(function () { if (me.role === 'answer' && me.remote) me._listen(); });
  };
  Peer.prototype.setRemoteDescription = function (d) {
    var me = this, m = TAG.exec(String(d && d.sdp || ''));
    if (m) this.remote = m[1];
    if (!this.role && d && d.type === 'offer') this.role = 'answer';
    return this.inner.setRemoteDescription({ type: d.type, sdp: untag(d.sdp) }).then(function () {
      if (me.role === 'offer' && me.remote) me._start();
    });
  };
  Peer.prototype.addIceCandidate = function (c) {
    if (this.mode === 'relay' || this.state === 'closed') return Promise.resolve();
    return this.inner.addIceCandidate(c);
  };
  Peer.prototype.getStats = function (s) { return this.mode === 'relay' ? Promise.resolve(new Map()) : this.inner.getStats(s); };
  Peer.prototype.getSenders = function () { return []; };
  Peer.prototype.getReceivers = function () { return []; };
  Peer.prototype.getTransceivers = function () { return []; };
  Peer.prototype.getConfiguration = function () { return this.inner.getConfiguration(); };
  Peer.prototype.restartIce = function () {};
  /* the side that made the offer (the player joining) decides: direct if the test channel opened in time, else the relay */
  Peer.prototype._start = function () {
    var me = this;
    this._set('connecting', 'checking');
    if (forceRelay()) { this._goRelay(true); return; }
    this.timers.push(setTimeout(function () { if (me.mode === 'pending') me._goRelay(true); }, DECIDE_MS));
  };
  /* the host's side waits to hear which way it went */
  Peer.prototype._listen = function () {
    var me = this;
    this._set('connecting', 'checking');
    this._box();
    this.timers.push(setTimeout(function () { if (me.mode === 'pending') me._end('failed'); }, GIVE_UP_MS));
  };
  Peer.prototype._box = function () {
    var me = this;
    if (this.boxed) return;
    this.boxed = true;
    NET.add(this.rid, {
      peers: [this.remote],
      on: function (from, m) { if (from === me.remote) me._relayIn(m); },
      gone: function (l) { if (me.mode === 'relay' && l.indexOf(me.remote) >= 0) me._end('disconnected'); },
      dead: function () { if (me.mode !== 'direct') me._end('failed'); }
    });
  };
  Peer.prototype._goDirect = function (decider) {
    if (this.mode !== 'pending') return;
    this.mode = 'direct';
    log('direct connection');
    if (decider) try { this.ctl.send('D'); } catch (e) {}
    if (this.boxed) { var rid = this.rid; setTimeout(function () { NET.del(rid); }, 1500); }
    this._set(this.inner.connectionState === 'connected' ? 'connected' : this.inner.connectionState, this.inner.iceConnectionState);
    for (var k in this.chans) this.chans[k]._direct();
  };
  Peer.prototype._goRelay = function (decider) {
    if (this.mode !== 'pending') return;
    this.mode = 'relay';
    log('using the C0VE relay');
    bye();
    this._box();
    if (decider) NET.send(this.rid, this.remote, ['R']);
    try { this.inner.close(); } catch (e) {}
    for (var k in this.chans) this.chans[k].held = [];
    var me = this;
    setTimeout(function () { me._cand(null); }, 0);
    this._set('connected', 'connected');
    for (var j in this.chans) this.chans[j]._open();
    /* the mod's connection panel reads this */
    try { window.__polytrackSelectedConnectionRoute = { route: 'public-relay', label: 'C0VE relay connected', localCandidateType: 'relay', remoteCandidateType: 'relay', protocol: 'C0VE', selectedAt: Date.now() }; } catch (e) {}
  };
  Peer.prototype._relayIn = function (m) {
    if (!Array.isArray(m)) return;
    if (m[0] === 'R') { if (this.mode === 'pending') this._goRelay(false); return; }
    if (m[0] === 'X') { this._end('disconnected'); return; }
    if (this.mode !== 'relay') return;
    var ch = this.chans[m[1] | 0];
    if (ch) ch._data(unb64(String(m[2] || '')));
  };
  Peer.prototype._end = function (how) {
    if (this.state === 'closed' || this.state === 'failed') return;
    this.timers.forEach(clearTimeout);
    try { this.inner.close(); } catch (e) {}
    NET.del(this.rid);
    live.delete(this);
    for (var k in this.chans) this.chans[k]._close();
    this._set(how, how === 'disconnected' ? 'disconnected' : how);
  };
  Peer.prototype.close = function () {
    if (this.state === 'closed') return;
    this.timers.forEach(clearTimeout);
    if (this.mode === 'relay' && this.remote) {
      NET.send(this.rid, this.remote, ['X']);
      var rid = this.rid; setTimeout(function () { NET.del(rid); }, 2500);
    } else NET.del(this.rid);
    try { this.inner.close(); } catch (e) {}
    live.delete(this);
    this.state = 'closed'; this.ice = 'closed';
    for (var k in this.chans) this.chans[k]._close();
  };
  window.RTCPeerConnection = Peer;
  /* added once a relay starts (writing PolyTrack's page clears listeners added before it) */
  var byeOn = false;
  function bye() {
    if (byeOn) return; byeOn = true;
    addEventListener('pagehide', function () {
      live.forEach(function (p) { if (p.mode === 'relay' && p.remote) NET.bye(p.rid, [p.remote], [[p.remote, ['X']]]); });
    });
  }
})();
