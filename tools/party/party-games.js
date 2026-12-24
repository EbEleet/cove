/* Party Games: six games on one page. The front is a brownstone on the night of the block party, with a game going on in every
   window. Each game is a function in DEF (put there by build_party.py) that runs once, the first time it's needed. */
const NAMES = { dm: 'Bones', cc: 'Crosstown', nc: 'No Cap', tf: 'Turf', bs: 'Deep Six', fc: 'Four Cans' }, SEATS = { dm: '2 to 4 players', cc: '2 to 4 players', nc: '2 to 6 players', tf: '2 to 4 players', bs: '2 players', fc: '2 players' };
const SAY1 = { dm: 'Dominoes', cc: 'Crazy eights on the subway', nc: 'Bluffing with bottle caps', tf: 'Paint the block', bs: 'Submarine hunt', fc: 'Four in a row, with kicks' };
const FRONT = { g: '', key: 'party', max: 6, opts: [], on: () => false, stop() {}, click() {}, fast: () => false }, MADE = {}, SC0 = SC, TURN0 = TURN;
const wonAt = (k) => { let n = 0; ['on', 'bot'].forEach((m) => { try { n += (JSON.parse(localStorage.getItem(k + '.rec.' + m) || '[0]')[0] | 0); } catch (e) {} }); return n; };
const KEYS = { dm: 'bones', cc: 'crosstown', nc: 'nocap', tf: 'turf', bs: 'deepsix', fc: 'fourcans' };
Object.assign(PICK, {
  first: 'dm', has: (gm) => !!DEF[gm], name: (gm) => NAMES[gm] || 'Party Games',
  use(gm) {
    if (!gm) GAME = FRONT; else { if (!MADE[gm]) { SC = SC0; TURN = TURN0; const G = DEF[gm](); MADE[gm] = { G, SC, TURN }; } GAME = MADE[gm].G; SC = MADE[gm].SC; TURN = MADE[gm].TURN; }
    $$('style[data-gs]').forEach((e) => { e.media = e.dataset.gs.split(' ').includes(gm || 'front') ? 'all' : 'not all'; }); document.title = gm ? NAMES[gm] : 'Party Games'; D.s = null; app.scrollTop = 0;
  },
  open(gm) { const m = R.msg; this.use(gm); R.msg = ''; go('menu'); if (m && !ME()) status(m); listRooms(); const b = gm ? $('.allg') : null; if (b) b.focus({ preventScroll: true }); tone(gm ? 392 : 330, .07, 'triangle', .08); },
  home() {
    const bulbs = Array.from({ length: 15 }, (_, i) => { const x = 14 + i * 98, y = 10 + Math.sin((i % 5) / 4 * Math.PI) * 26; return '<g transform="translate(' + x + ' ' + y.toFixed(1) + ')"><path d="M-3-3h6v7h-6z" fill="#2a1712"/><circle class="bu" style="--d:' + (i * .37 % 2.6).toFixed(2) + 's" cy="11" r="7.500"/></g>'; }).join('');
    const wire = [0, 1, 2].map((k) => { const x = 14 + k * 490; return 'M' + x + ' 8Q' + (x + 196) + ' 62 ' + (x + 392) + ' 8t98 0'; }).join('');
    app.innerHTML = '<div class="hse"><svg class="wire" viewBox="0 0 1400 60" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="' + wire + '" fill="none" stroke="#2a1712" stroke-width="3"/>' + bulbs + '</svg>'
      + '<header class="sheet"><i></i><i></i><h1>Party Games</h1></header>'
      + '<div class="wins">' + Object.keys(NAMES).map((gm) => { const n = wonAt(KEYS[gm]); return '<button class="win" type="button" data-act="game" data-gm="' + gm + '"><span class="fr"><img src="' + COVERS[gm] + '" alt=""><span class="shd"></span></span><b class="f-' + gm + '">' + NAMES[gm] + '</b><small>' + SAY1[gm] + '<br>' + SEATS[gm] + (n ? ', ' + plural(n, 'win') : '') + '</small></button>'; }).join('') + '</div>'
      + '<section class="bz" aria-label="Party room"><span class="gr" aria-hidden="true"></span><h2>Party room</h2><p>One code for up to six people. Stay together, keep score, and switch games between rounds.</p>'
      + (PARTY ? '<button class="bt go" type="button" data-act="priv">Open a room</button><form class="code" id="cf"><input id="ci" maxlength="6" placeholder="Room code" aria-label="Room code" autocomplete="off" spellcheck="false"><button class="bt" type="submit">Buzz in</button></form><p class="stat" id="stat" role="status">' + esc(R.msg || (ME() ? '' : 'Sign in to C0VE to play online.')) + '</p><h3>Open now</h3><ul class="rooms" id="rooms">' + roomRows() + '</ul>' : '<p class="stat">Open this in C0VE to play online. You can play the computer in any window.</p>') + '</section></div>';
  },
  /* the waiting room: who's here with their wins, and which game is next. The host picks; everyone else can ask for one */
  lobby() {
    const n = R.players.length, asks = {}; Object.entries(R.votes).forEach(([id, gm]) => { const p = R.players.find((q) => q.id === id); if (p && !p.host) (asks[gm] = asks[gm] || []).push(p.n); });
    const seat = (p, i) => { const w = R.tally[p.id] | 0; return '<li><i class="bl">' + esc(p.n[0].toUpperCase()) + '</i><span>' + esc(p.n) + '<small>' + [p.id === R.id ? 'You' : '', p.host ? 'Host' : '', p.bot ? 'Computer' : ''].filter(Boolean).join(', ') + '</small></span>' + (w ? '<b title="Wins in this room">' + plural(w, 'win') + '</b>' : '') + '</li>'; };
    const L = R.players.concat(Array.from({ length: Math.max(0, Math.min(R.bots, GAME.max - n)) }, (_, i) => ({ id: 'b' + i, n: botName(i), bot: 1 })));
    const set = R.host ? optRows() : optList().map((o) => { const x = o.v.find((q) => q[0] === R.opt[o.k]); return x ? '<div class="row"><span class="lb">' + o.l + '</span><b>' + x[1] + '</b></div>' : ''; }).join('');
    app.innerHTML = '<div class="lob pg"><header><h1>' + (R.cfg.pub === false ? 'Party room' : 'Waiting room') + '</h1><p>Code <span class="big">' + esc(R.code) + '</span></p></header>'
      + '<h2>' + (R.host ? 'Pick the next game' : 'Up next: ' + NAMES[GAME.g]) + '</h2><div class="pks">' + Object.keys(NAMES).map((gm) => '<button type="button" data-act="gm" data-gm="' + gm + '" aria-pressed="' + (gm === GAME.g) + '"><img src="' + COVERS[gm] + '" alt=""><b>' + NAMES[gm] + '</b><small>' + (asks[gm] ? esc(asks[gm].slice(0, 2).join(', ')) + (asks[gm].length > 2 ? ' and ' + (asks[gm].length - 2) + ' more' : '') + (asks[gm].length > 1 ? ' want this' : ' wants this') : SEATS[gm]) + '</small></button>').join('') + '</div>'
      + (R.host ? '' : '<p class="net">Tap a game to ask the host for it.</p>')
      + '<ul class="ppl">' + L.map(seat).join('') + (n < (R.cfg.pub === false ? 6 : GAME.max) ? '<li class="inv">' + (R.cfg.pub === false ? 'Send the code to let more people in' : 'Anyone can join') + '</li>' : '') + '</ul>'
      + (n > GAME.max ? '<p class="net">' + NAMES[GAME.g] + ' seats ' + GAME.max + '. The winner stays on and whoever has waited longest goes next. Everyone else watches.</p>' : '') + (set ? '<div class="opts">' + set + '</div>' : '')
      + '<p class="stat" role="status">' + (R.cd ? '<b class="dep">Starting in ' + R.cd + '</b>' : R.host ? '' : 'Waiting for the host to start.') + '</p><div class="row">'
      + (R.host ? '<button class="bt go" type="button" data-act="start"' + (n + R.bots < 2 ? ' disabled' : '') + '>Start ' + NAMES[GAME.g] + '</button>' + (GAME.bots && n < GAME.max ? '<button class="bt" type="button" data-act="bot"' + (n + R.bots >= GAME.max ? ' disabled' : '') + '>Add computer</button>' + (R.bots ? '<button class="bt" type="button" data-act="unbot">Remove one</button>' : '') : '') : '') + '<button class="bt" type="button" data-act="leave">Leave</button></div></div>';
  }
});
PICK.use('');
