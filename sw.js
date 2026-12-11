// Service worker: menyimpan aplikasi + data kitab di perangkat agar bisa dibuka offline.
const SHELL = 'bs-shell-v11';
const DATA  = 'bs-data-v1';           // diisi oleh halaman (lihat index.html), tidak dihapus saat update
const FILE_SHELL = ['./', './index.html', './manifest.webmanifest', './ikon-180.png', './ikon-192.png', './ikon-512.png', './ikon-maskable-512.png', './logo.png', './favicon.png', './rawi.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILE_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== SHELL && k !== DATA).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Data kitab: selalu dari penyimpanan dulu (data tidak berubah)
  if (url.pathname.includes('/data/')) {
    e.respondWith(caches.match(req, {ignoreSearch: true}).then(r => r || fetch(req)));
    return;
  }
  // Halaman & berkas aplikasi: langsung dari simpanan (cepat walau tanpa internet),
  // sambil diam-diam mengambil versi baru bila ada internet.
  e.respondWith(
    caches.match(req, {ignoreSearch: true}).then(simpan => {
      const segar = fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => null);
      if (simpan) { e.waitUntil(segar); return simpan; }
      return segar.then(r => r ||
        (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    })
  );
});
