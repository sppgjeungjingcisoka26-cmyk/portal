/* Portal SPPG — service worker: aplikasi bisa dipasang dan dibuka cepat.
 * Berkas aplikasi berversi (?v=) diambil dari simpanan HP (langsung tampil); halaman utama tetap dicek ke jaringan
 * (maks. 3 detik) agar versi baru cepat sampai. Data portal (Apps Script) tidak pernah disimpan di sini.
 * Notifikasi Firebase memakai service worker ini (konfigurasi dikirim lewat parameter ?fb=, diatur Admin di Pengaturan). */
var PARAM = new URL(self.location.href).searchParams;
var CACHE = 'portal-' + (PARAM.get('v') || '0');

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(['./', 'manifest.json', 'ikon-192.png']).catch(function () {}); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (x) { return x.indexOf('portal-') === 0 && x !== CACHE; }).map(function (x) { return caches.delete(x); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (u.origin !== self.location.origin || /versi\.json$/.test(u.pathname) || /sw\.js$/.test(u.pathname) || /\/firmware\//.test(u.pathname)) return; // API (Apps Script), pemeriksa versi, dan program alat (firmware) tidak disimpan
  var simpanKe = function (r) { if (r && r.ok && r.type === 'basic') { var c = r.clone(); caches.open(CACHE).then(function (x) { x.put(req, c); }); } return r; };
  // 1) Berkas berversi & pustaka: simpanan dulu (cepat), jaringan bila belum ada.
  if (u.searchParams.has('v') || /\/lib\/|\.(png|woff2|svg|ico)$/.test(u.pathname)) {
    e.respondWith(caches.match(req).then(function (m) { return m || fetch(req).then(simpanKe); }));
    return;
  }
  // 2) Halaman utama: jaringan dulu (maks. 3 detik), lalu simpanan.
  if (req.mode === 'navigate') {
    e.respondWith(new Promise(function (ok) {
      var selesai = false, cadangan = function () { if (selesai) return; caches.match(req, { ignoreSearch: true }).then(function (m) { if (selesai) return; if (m) { selesai = true; ok(m); } }); };
      var t = setTimeout(cadangan, 3000);
      fetch(req).then(function (r) { clearTimeout(t); simpanKe(r); if (!selesai) { selesai = true; ok(r); } }, function () {
        clearTimeout(t); caches.match(req, { ignoreSearch: true }).then(function (m) { if (!selesai) { selesai = true; ok(m || caches.match('./')); } });
      });
    }));
    return;
  }
  // 3) Lainnya: simpanan langsung, diperbarui diam-diam.
  e.respondWith(caches.match(req).then(function (m) {
    var jar = fetch(req).then(simpanKe).catch(function () { return m; });
    return m || jar;
  }));
});

// Klik notifikasi: buka portal pada halaman terkait.
self.addEventListener('notificationclick', function (e) {
  var d = e.notification.data || {};
  if (d.FCM_MSG) return; // ditangani Firebase (fcm_options.link)
  e.notification.close();
  var url = d.url || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (ws) {
    for (var i = 0; i < ws.length; i++) { if ('focus' in ws[i]) { if (ws[i].navigate) ws[i].navigate(url).catch(function () {}); return ws[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});

// Notifikasi Firebase (bila Admin sudah mengatur Firebase).
var FB = PARAM.get('fb');
if (FB) {
  try {
    importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
    firebase.initializeApp(JSON.parse(FB));
    firebase.messaging().onBackgroundMessage(function (p) {
      // Pesan berisi "notification" sudah ditampilkan otomatis oleh Firebase; pesan data saja ditampilkan di sini.
      if (p.notification) return;
      var d = p.data || {};
      return self.registration.showNotification(d.judul || d.sppg || 'Portal SPPG', { body: d.isi || '', icon: 'ikon-192.png', badge: 'ikon-96.png', data: { url: d.url || './' } });
    });
  } catch (e) { /* Firebase gagal dimuat: aplikasi tetap berjalan tanpa notifikasi */ }
}
