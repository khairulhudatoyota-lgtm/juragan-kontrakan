/* Juragan Kontrakan service worker — v45
   - Precache inti (wajib ada) + aset opsional (boleh belum diupload).
   - HTML & manifest: network-first (update cepat), cadangan dari cache saat offline.
   - three.min.js, ikon, model GLB & tekstur: cache-first (hemat kuota).
   - Cache versi lama dihapus saat aktivasi. */
const VER = 'juragan-v48';
const CORE = ['./', 'index.html', 'three.min.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];
const OPTIONAL = ['assets/asset-manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VER);
    await c.addAll(CORE);
    await Promise.all(OPTIONAL.map(u => c.add(u).catch(() => null)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('juragan-') && k !== VER).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

const isStatic = url => /\.(glb|gltf|bin|ktx2|png|jpg|jpeg|webp)$/i.test(url.pathname) || url.pathname.endsWith('three.min.js');

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (isStatic(url)) {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) { const c = await caches.open(VER); c.put(req, res.clone()); }
      return res;
    })());
    return;
  }

  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res && res.ok) { const c = await caches.open(VER); c.put(req, res.clone()); }
      return res;
    } catch (err) {
      const hit = await caches.match(req);
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('index.html');
      throw err;
    }
  })());
});
