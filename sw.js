/* Portal SPPG — service worker: aplikasi bisa dipasang dan dibuka cepat.
 * Strategi "jaringan dulu": selalu memakai versi terbaru bila ada sinyal; simpanan hanya cadangan saat offline.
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
  if (u.origin !== self.location.origin || /versi\.json$/.test(u.pathname)) return; // API (Apps Script) dan pemeriksa versi tidak disimpan
  e.respondWith(fetch(req).then(function (r) {
    if (r && r.ok && r.type === 'basic') { var c = r.clone(); caches.open(CACHE).then(function (x) { x.put(req, c); }); }
    return r;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then(function (m) { return m || (req.mode === 'navigate' ? caches.match('./') : undefined); });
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
