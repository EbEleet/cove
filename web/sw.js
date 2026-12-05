/* C0VE offline support. Every request goes to the network first, so players always get the newest
   version when the Wi-Fi works; when it drops, the last copy saved here is used instead.
   The site, Hold the Lagoon and Krillion's backup copy are saved on the first visit, so both games can be played offline.
   Krillion's newest version comes from its GitHub repo through jsDelivr, and those files are saved too.
   Firebase's own database traffic is never touched. */
const CACHE = 'cove-v9';
const CORE = ['./', 'index.html', 'wall.css', 'wall.js', 'account.js', 'firebase-config.js', 'thumb.png',
  'games/krillion/index.html', 'games/krillion/shot.jpg', 'games/hold-the-lagoon/index.html', 'games/hold-the-lagoon/shot.jpg'];
/* the backup copy's files are read from its own index.html, so a new answer pack is picked up automatically */
const KR = 'games/krillion/game/';
async function krillionFiles() {
  try {
    const t = await (await fetch(KR + 'index.html', { cache: 'reload' })).text();
    return [KR + 'index.html', ...[...t.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => KR + m[1])];
  } catch (e) { return []; }
}
const SAVE = /^(fonts\.googleapis\.com|fonts\.gstatic\.com|www\.gstatic\.com|cdn\.jsdelivr\.net)$/;

self.addEventListener('install', e => {
  e.waitUntil(Promise.all([caches.open(CACHE), krillionFiles()]).then(([c, kr]) => Promise.all(CORE.concat(kr).map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cove-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const mine = u.origin === location.origin;
  if (!mine && !SAVE.test(u.hostname)) return;
  if (mine && u.pathname.endsWith('/sw.js')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const res = await fetch(r);
      if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const hit = await c.match(r, { ignoreSearch: mine }) || (r.mode === 'navigate' ? await c.match('index.html') : null);
      if (hit) return hit;
      throw err;
    }
  })());
});
