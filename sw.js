/* Supaya halaman tetap terbuka saat sinyal hilang: ambil dari jaringan dulu, pakai salinan bila gagal atau lambat. */
const CACHE = 'asiik-13';
const SHELL = ['./', 'index.html', 'style.css?v=2', 'core.js?v=2', 'app.js?v=2', 'config.js?v=1', 'data.js?v=7', 'assets/logo.svg', 'tim.css?v=6', 'tim.js?v=6',
  'assets/tim/yantek-a-ramah.webp?v=6', 'assets/tim/pln-siaga.webp?v=6', 'assets/tim/k3-tegas.webp?v=6', 'assets/tim/yantek-b-ramah2.webp?v=6', 'assets/tim/yantek-b-bangga.webp?v=6',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(u))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('asiik-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !(u.origin === location.origin || u.hostname === 'unpkg.com')) return;
  if (u.origin === location.origin && !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), key = e.request.mode === 'navigate' ? u.origin + u.pathname : e.request;
    const net = fetch(e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' })).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
    const old = await c.match(key);
    if (!old) return net;
    net.catch(() => { });
    return Promise.race([net.catch(() => old), new Promise(r => setTimeout(() => r(old), 4000))]);
  })());
});
