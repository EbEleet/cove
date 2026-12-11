/* C0VE board: after a finished race, C0VE sends back that track's top times and your place,
   and this shows them full screen over the game. Only runs when PolyTrack is open inside C0VE.
   This is C0VE's copy (tools/polytrack/c0ve-overlay.js in the C0VE repo); tools/build_polytrack.py packs it
   in place of the one in POLYTRACKC0VE. */
(function () {
  'use strict';
  if (window.parent === window) return;
  var box = null, lastFocus = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var time = function (ms) {
    ms = Math.max(0, Math.round(+ms || 0));
    var m = Math.floor(ms / 60000), s = Math.floor(ms % 60000 / 1000), r = ms % 1000;
    return m + ':' + (s < 10 ? '0' : '') + s + '.' + ('00' + r).slice(-3);
  };
  var gap = function (ms) { return ms > 0 ? '+' + (ms / 1000).toFixed(3) : ''; };
  var num = function (n) { return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var trackName = function () {
    var el = document.querySelector('.track-info-ui');
    var t = el && el.innerText ? el.innerText.split('\n').map(function (x) { return x.trim(); }).filter(Boolean)[0] : '';
    return t && t.length <= 40 ? t : 'This track';
  };
  function style() {
    var s = document.createElement('style');
    s.textContent =
      '#c0veBoard{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;padding:24px;box-sizing:border-box;' +
      'background:radial-gradient(ellipse at 50% 40%,rgba(30,45,91,.86),rgba(6,10,26,.95));font-family:ForcedSquare,system-ui,sans-serif;color:#eaf4ff;animation:c0veFade .2s ease both}' +
      '#c0veBoard[hidden]{display:none}' +
      '@keyframes c0veFade{from{opacity:0}to{opacity:1}}@keyframes c0veUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}' +
      '#c0veBoard .card{width:min(620px,100%);max-height:100%;overflow:auto;box-sizing:border-box;padding:26px 30px 28px;background:rgba(22,33,70,.96);border-left:6px solid #86c9ff;' +
      'clip-path:polygon(0 0,100% 0,100% calc(100% - 22px),calc(100% - 22px) 100%,0 100%);box-shadow:0 18px 60px rgba(0,0,0,.5);animation:c0veUp .26s ease .05s both}' +
      '#c0veBoard .kick{font-size:14px;letter-spacing:2px;color:#9ad0ff}' +
      '#c0veBoard h2{margin:4px 0 14px;font-size:clamp(26px,4.5vw,40px);font-weight:400;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '#c0veBoard .res{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;margin-bottom:18px}' +
      '#c0veBoard .res b{font-weight:400;font-size:clamp(30px,6vw,52px);color:#ffc963;font-variant-numeric:tabular-nums}' +
      '#c0veBoard .res.pb b{color:#7dffa8}' +
      '#c0veBoard .res span{font-size:22px;color:#cfe3ff}' +
      '#c0veBoard .xp{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline;margin:-6px 0 16px;font-size:15px;color:#cfe3ff}#c0veBoard .xp b{font-weight:400;font-size:22px;color:#ffc963}' +
      '#c0veBoard ol{list-style:none;margin:0;padding:0}' +
      '#c0veBoard li{display:grid;grid-template-columns:42px 1fr auto auto;gap:12px;padding:6px 12px;font-size:19px;border-top:1px solid rgba(154,208,255,.18);font-variant-numeric:tabular-nums}' +
      '#c0veBoard li .g{color:rgba(207,227,255,.55);font-size:15px;align-self:center}' +
      '#c0veBoard .wr{display:inline-block;margin:0 0 12px;padding:4px 12px 3px;font-size:18px;letter-spacing:2px;color:#1d1400;background:linear-gradient(90deg,#ffe28a,#ffc963,#ffe28a);clip-path:polygon(0 0,100% 0,calc(100% - 8px) 100%,0 100%);animation:c0veUp .3s ease .1s both}' +
      '#c0veBoard .stats{display:flex;flex-wrap:wrap;gap:6px 18px;margin:-8px 0 16px;font-size:16px;color:#cfe3ff}#c0veBoard .stats b{font-weight:400;color:#fff}' +
      '#c0veBoard li:first-child{border-top:0}' +
      '#c0veBoard li .p{color:#9ad0ff}#c0veBoard li:first-child .p{color:#ffc963}' +
      '#c0veBoard li.me{background:rgba(134,201,255,.2);color:#fff}' +
      '#c0veBoard li.open{color:rgba(207,227,255,.38)}#c0veBoard li.open .p{color:rgba(154,208,255,.4)}' +
      '#c0veBoard li .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '#c0veBoard li.gap{display:block;text-align:center;color:#9ad0ff;padding:3px}' +
      '#c0veBoard .note{font-size:20px;color:#cfe3ff;line-height:1.45;margin:0 0 6px}' +
      '#c0veBoard .acts{display:flex;gap:12px;margin-top:22px;flex-wrap:wrap}' +
      '#c0veBoard .acts button{all:unset;cursor:pointer;box-sizing:border-box;min-height:48px;padding:0 24px 0 18px;display:inline-flex;align-items:center;font-size:20px;' +
      'background:#2b4590;color:#fff;border-left:4px solid #86c9ff;clip-path:polygon(0 0,100% 0,calc(100% - 10px) 100%,0 100%)}' +
      '#c0veBoard .acts button:hover{background:#3656ad}' +
      '#c0veBoard .acts button:focus-visible{outline:3px solid #ffc963;outline-offset:2px}' +
      '#c0veBoard .hint{margin-top:12px;font-size:14px;color:#9ad0ff}' +
      '@media (prefers-reduced-motion:reduce){#c0veBoard,#c0veBoard .card{animation:none}}';
    document.head.appendChild(s);
  }
  function show(html) {
    if (!box) {
      style();
      box = document.createElement('section');
      box.id = 'c0veBoard'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'C0VE board');
      document.body.appendChild(box);
      box.addEventListener('click', function (e) { if (e.target.closest('[data-x]') || e.target === box) hide(); });
    }
    if (box.hidden !== false) lastFocus = document.activeElement;
    box.innerHTML = '<div class="card">' + html +
      '<div class="acts"><button type="button" data-x>Race again</button></div><div class="hint">Enter, R or Esc closes this · every track\'s board is in C0VE under Leaderboards, PolyTrack Ranked</div></div>';
    box.hidden = false;
    var b = box.querySelector('[data-x]'); if (b) b.focus();
  }
  function hide() {
    if (!box || box.hidden) return;
    box.hidden = true;
    try { if (lastFocus && lastFocus !== document.body && lastFocus.focus) lastFocus.focus(); else document.activeElement.blur(); } catch (e) {}
  }
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) return;
    var d = e.data; if (!d || d.type !== 'cove:race-board') return;
    var head = '<div class="kick">C0VE BOARD' + (d.kind ? ' · ' + esc(String(d.kind).toUpperCase()) + ' TRACK' : '') + '</div><h2>' + esc(d.name || trackName()) + '</h2>';
    if (!d.signedIn) { show(head + '<p class="note">Sign in to C0VE to put your ' + esc(time(d.ms)) + ' on the board.</p>'); return; }
    if (d.error) { show(head + '<p class="note">' + esc(d.error) + '</p>'); return; }
    var mine = d.mine, total = d.total || 0, rows = d.rows || [];
    var flag = d.took ? '<div class="wr">' + (d.oldWr ? 'NEW TRACK RECORD' : 'FIRST TIME ON THE BOARD · RECORD') + '</div>' : '';
    var big = d.took ? time(d.best) : d.improved ? 'New best! ' + time(d.best) : time(d.ms);
    var sub = d.took && d.oldWr ? 'old record ' + time(d.oldWr) : d.improved && d.previous ? 'was ' + time(d.previous) : (!d.improved && mine ? 'your best ' + time(mine.ms) : '');
    var stats = mine ? '<div class="stats"><span><b>#' + mine.place + '</b> of ' + total + (total === 1 ? ' racer' : ' racers') + '</span>' +
      (mine.gap > 0 ? '<span><b>' + gap(mine.gap) + '</b> behind the record</span>' : '<span><b>You hold the record</b></span>') +
      (d.pts ? '<span><b>' + num(d.pts) + '</b> racing points</span>' : '') + '</div>' : '';
    var list = rows.map(function (r) {
      return '<li' + (r.me ? ' class="me"' : '') + '><span class="p">' + r.place + '</span><span class="n">' + esc(r.name) + '</span><span class="g">' + gap(r.gap) + '</span><span>' + time(r.ms) + '</span></li>';
    }).join('');
    /* always ten places, so open spots show too */
    for (var i = rows.length; i < 10; i++) list += '<li class="open"><span class="p">' + (i + 1) + '</span><span class="n">Open spot</span><span class="g"></span><span>-:--.---</span></li>';
    if (mine && !rows.some(function (r) { return r.me; })) {
      list += '<li class="gap">…</li><li class="me"><span class="p">' + mine.place + '</span><span class="n">You</span><span class="g">' + gap(mine.gap) + '</span><span>' + time(mine.ms) + '</span></li>';
    }
    var xp = d.xp > 0 ? '<div class="xp"><b>+' + d.xp + ' XP</b>' + (d.xpLines || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '';
    show(head + flag + '<div class="res' + (d.improved ? ' pb' : '') + '"><b>' + esc(big) + '</b><span>' + esc(sub) + '</span></div>' + stats + xp + '<ol>' + list + '</ol>');
  });
  /* Enter, R or Esc closes it and hands the keys back to the game */
  window.addEventListener('keydown', function (e) {
    if (!box || box.hidden) return;
    if (/^(KeyR|Enter|Escape|NumpadEnter)$/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); hide(); }
  }, true);
})();
