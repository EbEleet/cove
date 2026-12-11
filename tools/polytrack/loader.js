/* PolyTrack loader for C0VE.
   The page C0VE's script serves for PolyTrack is this loader. It gets PolyTrack's files from C0VE's script in packs
   (kept in this browser after the first time), turns each file into a blob: address, and then writes PolyTrack's own
   page. Every way the game loads a file (fetch, XHR, <img>, <script>, <link>, audio, workers, modules, innerHTML) is
   pointed at those blob: addresses, so nothing comes from GitHub Pages. Elements keep the address the game gave them
   in data-pt-src / data-pt-href, and src/href reads and [src]/[href] selectors see that, so the game's own checks
   (like img[src*="import.svg"]) still work. Built by tools/build_polytrack.py, which fills in CFG. */
(function () {
  'use strict';
  var CFG = window.__PT_CFG; try { delete window.__PT_CFG; } catch (e) {}
  var BASE = CFG.base, BASEU = new URL(BASE);
  var FS = Object.create(null);          /* path -> { m: mime, d: data, b: base64?, u: blob address } */
  var LAZY = CFG.lazy || {};             /* path -> pack name, for packs that load when something asks for them */
  var MODS = Object.create(null);        /* module paths (they get an import map entry) */
  var PACKS = Object.create(null);       /* pack name -> Promise */
  var PI = Object.create(null); CFG.packs.forEach(function (p) { PI[p.n] = p; });
  var N = {
    fetch: window.fetch, Worker: window.Worker, Audio: window.Audio,
    getAttr: Element.prototype.getAttribute, setAttr: Element.prototype.setAttribute, hasAttr: Element.prototype.hasAttribute
  };
  var J = function (v) { return JSON.stringify(v).replace(/</g, '\\u003c'); };

  /* ---------- paths ---------- */
  function key(u) {
    var a;
    try { a = new URL(String(u), document.baseURI || BASE); } catch (e) { return null; }
    if (a.protocol === 'blob:') {
      /* some code builds "<folder of a blob: address>/file.ext": treat file.ext as a game file */
      var h = a.href, tail = h.slice(h.lastIndexOf('/') + 1).replace(/[?#].*$/, '');
      if (tail.indexOf('.') > 0 && !/^[0-9a-f]{8}-/.test(tail)) { try { a = new URL(tail, BASE); } catch (e) { return null; } }
      else return null;
    }
    if (a.origin !== BASEU.origin || a.pathname.indexOf(BASEU.pathname) !== 0) return null;
    var p = a.pathname.slice(BASEU.pathname.length);
    try { p = decodeURIComponent(p); } catch (e) {}
    if (!p || p.slice(-1) === '/') p += 'index.html';
    return p;
  }
  var abs = function (p) { return new URL(p, BASE).href; };
  var known = function (p) { return p != null && (FS[p] || LAZY[p]); };

  /* ---------- blobs ---------- */
  function blobOf(p) {
    var f = FS[p]; if (!f) return null;
    if (!f.u) {
      var data = f.d;
      if (f.b) { var bin = atob(data), n = bin.length, arr = new Uint8Array(n); for (var i = 0; i < n; i++) arr[i] = bin.charCodeAt(i); data = arr; }
      else if (f.m === 'text/css') data = cssFix(data, abs(p));
      f.u = URL.createObjectURL(new Blob([data], { type: f.m }));
      f.d = null;
    }
    return f.u;
  }
  function ready(p) {
    if (FS[p]) return Promise.resolve(true);
    if (LAZY[p]) return loadPack(LAZY[p]).then(function () { return !!FS[p]; }, function () { return false; });
    return Promise.resolve(false);
  }

  /* ---------- CSS: url() and @import go to blobs (or the full address), [src]/[href] selectors also match data-pt-* ---------- */
  function cssUrl(v, base) {
    v = String(v).trim();
    if (!v || /^(data|blob):/i.test(v) || v.charAt(0) === '#') return null;
    var a; try { a = new URL(v, base).href; } catch (e) { return null; }
    var p = key(a);
    if (p != null && FS[p]) return blobOf(p);
    if (p != null && LAZY[p]) loadPack(LAZY[p]);
    return a;
  }
  function cssFix(css, base) {
    css = String(css).replace(/url\(\s*(['"]?)([^'")]*)\1\s*\)/gi, function (m, q, v) { var u = cssUrl(v, base); return u ? 'url("' + u + '")' : m; });
    css = css.replace(/@import\s+(['"])([^'"]+)\1/gi, function (m, q, v) { var u = cssUrl(v, base); return u ? '@import url("' + u + '")' : m; });
    return selFix(css);
  }

  /* ---------- selectors ---------- */
  var SELC = new Map();
  function selFix(s) {
    s = String(s);
    if (s.indexOf('[src') < 0 && s.indexOf('[href') < 0) return s;
    var r = SELC.get(s);
    if (r == null) {
      r = s.replace(/\[\s*(src|href)(\s*(?:[~|^$*]?=\s*(?:"[^"]*"|'[^']*'|[^\]\s]+)\s*[iIsS]?\s*)?)\]/g,
        function (m, a, rest) { return ':is([' + a + (rest || '') + '],[data-pt-' + a + (rest || '') + '])'; });
      if (SELC.size > 2000) SELC.clear();
      SELC.set(s, r);
    }
    return r;
  }
  [Document.prototype, Element.prototype, DocumentFragment.prototype].forEach(function (proto) {
    ['querySelector', 'querySelectorAll'].forEach(function (k) {
      var f = proto[k]; if (!f) return;
      proto[k] = function (s) { return f.call(this, selFix(s)); };
    });
  });
  ['matches', 'closest', 'webkitMatchesSelector'].forEach(function (k) {
    var f = Element.prototype[k]; if (!f) return;
    Element.prototype[k] = function (s) { return f.call(this, selFix(s)); };
  });

  /* ---------- elements that load a file ---------- */
  var URLTAG = { IMG: 1, SCRIPT: 1, LINK: 1, AUDIO: 1, VIDEO: 1, SOURCE: 1 };
  function setUrl(el, attr, v, nativeSet) {
    var s = String(v), p = key(s);
    if (!known(p)) {
      if (N.hasAttr.call(el, 'data-pt-' + attr)) el.removeAttribute('data-pt-' + attr);
      return nativeSet ? nativeSet.call(el, s) : N.setAttr.call(el, attr, s);
    }
    N.setAttr.call(el, 'data-pt-' + attr, s);
    var apply = function () {
      if (N.getAttr.call(el, 'data-pt-' + attr) !== s) return;     /* changed again while waiting */
      var u = blobOf(p); if (!u) u = abs(p);
      if (nativeSet) nativeSet.call(el, u); else N.setAttr.call(el, attr, u);
    };
    if (FS[p]) apply(); else ready(p).then(apply);
  }
  function hookProp(proto, prop) {
    var d = proto && Object.getOwnPropertyDescriptor(proto, prop); if (!d || !d.set) return;
    Object.defineProperty(proto, prop, {
      configurable: true, enumerable: d.enumerable,
      get: function () { var v = N.getAttr.call(this, 'data-pt-' + prop); if (v != null) { try { return new URL(v, document.baseURI).href; } catch (e) { return v; } } return d.get.call(this); },
      set: function (v) { setUrl(this, prop, v, d.set); }
    });
  }
  hookProp(HTMLImageElement.prototype, 'src');
  hookProp(HTMLScriptElement.prototype, 'src');
  hookProp(HTMLLinkElement.prototype, 'href');
  hookProp(HTMLMediaElement.prototype, 'src');
  hookProp(HTMLSourceElement.prototype, 'src');
  Element.prototype.setAttribute = function (n, v) {
    var ln = String(n).toLowerCase();
    if ((ln === 'src' || ln === 'href') && URLTAG[this.tagName]) return setUrl(this, ln, v, null);
    if (ln === 'style' && /url\(/i.test(v)) v = cssFix(v, document.baseURI);
    return N.setAttr.call(this, n, v);
  };
  Element.prototype.getAttribute = function (n) {
    var ln = String(n).toLowerCase();
    if (ln === 'src' || ln === 'href') { var v = N.getAttr.call(this, 'data-pt-' + ln); if (v != null) return v; }
    return N.getAttr.apply(this, arguments);
  };
  window.Audio = function Audio(src) { var a = new N.Audio(); if (src !== undefined) a.src = src; return a; };
  window.Audio.prototype = N.Audio.prototype;

  /* ---------- HTML strings ---------- */
  var ENT = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };
  var unent = function (s) { return s.replace(/&(amp|quot|apos|lt|gt);/g, function (m, k) { return ENT[k]; }); };
  function htmlFix(h) {
    h = String(h);
    if (h.indexOf('src=') < 0 && h.indexOf('href=') < 0 && h.indexOf('url(') < 0) return h;
    h = h.replace(/(<(?:img|script|link|audio|video|source)\b[^>]*?\s)(src|href)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi, function (m, pre, a, v1, v2) {
      var v = v1 != null ? v1 : v2, p = key(unent(v));
      if (p == null || !FS[p]) return m;
      return pre + a + '="' + blobOf(p) + '" data-pt-' + a.toLowerCase() + '="' + v.replace(/"/g, '&quot;') + '"';
    });
    if (h.indexOf('url(') >= 0) h = h.replace(/url\(\s*(&quot;|['"]?)([^'")&]*)\1\s*\)/gi, function (m, q, v) { var u = cssUrl(v, document.baseURI); return u ? "url('" + u + "')" : m; });
    return h;
  }
  [['innerHTML', Element.prototype], ['outerHTML', Element.prototype]].forEach(function (x) {
    var d = Object.getOwnPropertyDescriptor(x[1], x[0]); if (!d || !d.set) return;
    Object.defineProperty(x[1], x[0], { configurable: true, enumerable: d.enumerable, get: d.get, set: function (v) { d.set.call(this, htmlFix(v)); } });
  });
  var iah = Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML = function (w, h) { return iah.call(this, w, htmlFix(h)); };
  var ccf = Range.prototype.createContextualFragment;
  Range.prototype.createContextualFragment = function (h) { return ccf.call(this, htmlFix(h)); };
  (function () {
    var C = CSSStyleDeclaration.prototype, sp = C.setProperty;
    C.setProperty = function (n, v, pr) { if (typeof v === 'string' && /url\(/i.test(v)) v = cssFix(v, document.baseURI); return sp.call(this, n, v, pr); };
    ['cssText', 'background', 'backgroundImage', 'borderImage', 'borderImageSource', 'listStyleImage', 'maskImage', 'webkitMaskImage', 'content', 'cursor'].forEach(function (k) {
      var d = Object.getOwnPropertyDescriptor(C, k); if (!d || !d.set) return;
      Object.defineProperty(C, k, { configurable: true, enumerable: d.enumerable, get: d.get,
        set: function (v) { d.set.call(this, typeof v === 'string' && /url\(/i.test(v) ? cssFix(v, document.baseURI) : v); } });
    });
  })();

  /* <style> text added by scripts (webpack's style-loader), and constructed stylesheets */
  (function () {
    var isStyle = function (n) { return n && n.nodeName === 'STYLE'; };
    var fixText = function (parent, child) { if (isStyle(parent) && child && child.nodeType === 3 && /url\(|\[(src|href)/i.test(child.data)) child.data = cssFix(child.data, document.baseURI); };
    var ac = Node.prototype.appendChild, ib = Node.prototype.insertBefore;
    Node.prototype.appendChild = function (c) { fixText(this, c); return ac.call(this, c); };
    Node.prototype.insertBefore = function (c, r) { fixText(this, c); return ib.call(this, c, r); };
    var tc = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
    Object.defineProperty(Node.prototype, 'textContent', { configurable: true, enumerable: tc.enumerable, get: tc.get,
      set: function (v) { tc.set.call(this, isStyle(this) && typeof v === 'string' ? cssFix(v, document.baseURI) : v); } });
    var S = window.CSSStyleSheet && CSSStyleSheet.prototype;
    if (S) {
      var ir = S.insertRule; S.insertRule = function (r, i) { return ir.call(this, cssFix(r, document.baseURI), i); };
      if (S.replaceSync) { var rs = S.replaceSync; S.replaceSync = function (t) { return rs.call(this, cssFix(t, document.baseURI)); }; }
      if (S.replace) { var rp = S.replace; S.replace = function (t) { return rp.call(this, cssFix(t, document.baseURI)); }; }
    }
  })();

  /* ---------- fetch and XHR ---------- */
  window.fetch = function (input, init) {
    var url = (typeof input === 'string' || input instanceof URL) ? String(input) : (input && input.url);
    var p = url ? key(url) : null;
    if (p == null) return N.fetch.apply(window, arguments);
    return ready(p).then(function (ok) {
      if (!ok) return new Response('Not found', { status: 404, statusText: 'Not Found' });
      return N.fetch.call(window, blobOf(p)).then(function (r) {
        try { Object.defineProperty(r, 'url', { value: abs(p) }); } catch (e) {}
        return r;
      });
    });
  };
  (function () {
    var X = XMLHttpRequest.prototype, open = X.open, send = X.send, srh = X.setRequestHeader;
    X.open = function (m, u) {
      var args = [].slice.call(arguments), p = key(u);
      this.__pt = null;
      if (p != null && FS[p]) args[1] = blobOf(p);
      else if (p != null && LAZY[p]) { this.__pt = { args: args, p: p, h: [] }; return; }
      return open.apply(this, args);
    };
    X.setRequestHeader = function (k, v) { if (this.__pt) { this.__pt.h.push([k, v]); return; } return srh.call(this, k, v); };
    X.send = function (b) {
      var x = this, d = x.__pt;
      if (!d) return send.apply(x, arguments);
      x.__pt = null;
      ready(d.p).then(function () {
        d.args[1] = blobOf(d.p) || abs(d.p);
        open.apply(x, d.args);
        d.h.forEach(function (h) { try { srh.call(x, h[0], h[1]); } catch (e) {} });
        send.call(x, b);
      });
    };
  })();

  /* ---------- workers: a small starter that points the worker's own fetch/importScripts/XHR at the blobs ---------- */
  function workerMap() {
    var m = {};
    for (var p in FS) if (/\.(js|wasm|json|glb|track|txt|data|bin)$/.test(p)) m[p] = blobOf(p);
    return m;
  }
  var WPRE = function (virt, m) {
    return '(function(){var B=' + J(virt) + ',BASE=' + J(BASE) + ',M=' + J(m) + ',L=self.location.href,D=L.slice(0,L.lastIndexOf("/")+1);' +
      'function fix(u){if(typeof u!=="string")return u;if(u.indexOf(D)===0&&u.slice(D.length).indexOf(".")>0)u=u.slice(D.length);' +
      'if(/^(blob:|data:)/.test(u))return u;var a;try{a=new URL(u,B).href}catch(e){return u}' +
      'if(a.indexOf(BASE)===0){var p=a.slice(BASE.length).replace(/[?#].*$/,"");try{p=decodeURIComponent(p)}catch(e){}if(M[p])return M[p]}return a}' +
      'var f=self.fetch;self.fetch=function(i,o){if(typeof i==="string"||i instanceof URL)i=fix(String(i));return f.call(self,i,o)};' +
      'var s=self.importScripts;self.importScripts=function(){return s.apply(self,[].map.call(arguments,function(x){return fix(String(x))}))};' +
      'if(self.XMLHttpRequest){var o=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){var a=[].slice.call(arguments);a[1]=fix(String(u));return o.apply(this,a)}}' +
      '})();';
  };
  function PTWorker(url, opts) {
    var p = key(url);
    if (p == null || !FS[p] || (opts && opts.type === 'module')) return new N.Worker(url, opts);
    var src = WPRE(abs(p), workerMap()) + 'importScripts(' + J(blobOf(p)) + ');';
    return new N.Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), opts);
  }
  PTWorker.prototype = N.Worker.prototype;
  window.Worker = PTWorker;

  /* ---------- modules: every module has an import map entry; computed import() goes through here ---------- */
  window.__ptImport = function (spec) {
    var s = String(spec), p = key(s);
    if (p != null && MODS[p]) return import(abs(p));
    if (p != null && LAZY[p]) return ready(p).then(function () { return import(blobOf(p)); });
    return import(s);
  };

  window.__ptFiles = function () { return { files: Object.keys(FS).length, packs: Object.keys(PACKS) }; };

  /* ---------- packs: this browser's copy first, then C0VE's script ---------- */
  var DBN = 'polytrack-c0ve-files', dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise(function (res) {
      try {
        var r = indexedDB.open(DBN, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('packs'); };
        r.onsuccess = function () { res(r.result); }; r.onerror = function () { res(null); }; r.onblocked = function () { res(null); };
      } catch (e) { res(null); }
    });
    return dbP;
  }
  function dbGet(k) { return db().then(function (d) { return d ? new Promise(function (res) { try { var q = d.transaction('packs').objectStore('packs').get(k); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { res(null); }; } catch (e) { res(null); } }) : null; }); }
  function dbPut(k, v) { return db().then(function (d) { if (!d) return; try { d.transaction('packs', 'readwrite').objectStore('packs').put(v, k); } catch (e) {} }); }
  function dbPrune() {
    return db().then(function (d) {
      if (!d) return;
      try { var st = d.transaction('packs', 'readwrite').objectStore('packs'), q = st.getAllKeys(); q.onsuccess = function () { (q.result || []).forEach(function (k) { if (!PI[k]) st.delete(k); }); }; } catch (e) {}
    });
  }
  function fromScript(n, h) {
    var G = null; try { G = window.parent && window.parent !== window && window.parent.COVE_GAS; } catch (e) {}
    if (!G || typeof G.ptPack !== 'function') return Promise.reject(new Error('no-cove'));
    var tries = 0;
    var go = function () {
      return G.ptPack(n, h).catch(function (e) {
        if (++tries >= 4) throw e;
        return new Promise(function (r) { setTimeout(r, 1500 * tries + Math.random() * 1500); }).then(go);
      });
    };
    return go();
  }
  function addPack(n, text) {
    var o = JSON.parse(text), f = o.f || {};
    for (var p in f) { if (!FS[p]) FS[p] = { m: f[p][0], d: f[p][1], b: !!f[p][2], u: null }; if (/\.mjs$/.test(p)) MODS[p] = 1; }
  }
  function loadPack(n, onBytes) {
    if (PACKS[n]) return PACKS[n];
    var info = PI[n];
    if (!info) return Promise.reject(new Error('no-pack ' + n));
    PACKS[n] = dbGet(n).then(function (hit) {
      if (hit && hit.h === info.h && typeof hit.t === 'string') return hit.t;
      return fromScript(n, info.h).then(function (t) { if (typeof t !== 'string' || !t) throw new Error('empty-pack'); dbPut(n, { h: info.h, t: t }); return t; });
    }).then(function (t) { addPack(n, t); if (onBytes) onBytes(info.s); return true; });
    PACKS[n].catch(function () { delete PACKS[n]; });
    return PACKS[n];
  }

  /* ---------- boot ---------- */
  var bar = document.getElementById('ptBar'), note = document.getElementById('ptNote');
  var core = CFG.packs.filter(function (p) { return p.c; }), total = core.reduce(function (a, p) { return a + p.s; }, 0), done = 0;
  var show = function () { if (bar) bar.style.width = Math.round(done / total * 100) + '%'; if (note) note.textContent = 'Loading PolyTrack… ' + Math.round(done / total * 100) + '%'; };
  /* one pack at a time: every player's request runs on the owner's account, which can only run so many at once */
  var chain = Promise.resolve();
  core.forEach(function (p) { chain = chain.then(function () { return loadPack(p.n, function (s) { done += s; show(); }); }); });
  chain.then(function () {
    var imap = { imports: {} };
    for (var p in MODS) imap.imports[abs(p)] = blobOf(p);
    var html = CFG.html.replace(/\{\{PT:([^}]+)\}\}/g, function (m, q) { return blobOf(q) || abs(q); }).replace('{{PTIMPORTMAP}}', J(imap));
    dbPrune();
    document.open(); document.write(html); document.close();
    /* anything that still points at a game file after being added some other way */
    var fixEl = function (el) {
      if (!el || el.nodeType !== 1) return;
      if (URLTAG[el.tagName]) ['src', 'href'].forEach(function (a) {
        var v = N.getAttr.call(el, a);
        if (v && !/^(blob|data):/.test(v) && !N.hasAttr.call(el, 'data-pt-' + a) && known(key(v))) setUrl(el, a, v, null);
      });
      var st = N.getAttr.call(el, 'style');
      if (st && /url\(/i.test(st) && st.indexOf('blob:') < 0) { var fx = cssFix(st, document.baseURI); if (fx !== st) N.setAttr.call(el, 'style', fx); }
    };
    new MutationObserver(function (recs) {
      recs.forEach(function (r) {
        if (r.type === 'attributes') fixEl(r.target);
        else r.addedNodes.forEach(function (n) { if (n.nodeType !== 1) return; fixEl(n); if (n.querySelectorAll) [].forEach.call(n.querySelectorAll('img,script,link,audio,video,source,[style]'), fixEl); });
      });
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'href', 'style'] });
    /* get the other packs ready while people are on the menu */
    setTimeout(function () {
      var rest = CFG.packs.filter(function (p) { return !p.c; }), c2 = Promise.resolve();
      rest.forEach(function (p) { c2 = c2.then(function () { return loadPack(p.n).catch(function () {}); }); });
    }, 15000);
  }, function (e) {
    if (note) note.textContent = 'PolyTrack\'s files didn\'t load. Check the Wi-Fi, then press Restart.';
    var f = document.getElementById('ptStartupFailure'); if (f) f.hidden = false;
    try { console.error('PolyTrack files', e); } catch (x) {}
  });
})();
