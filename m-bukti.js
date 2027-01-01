/* 1.50 — SIFOTO (foto bukti bertanda, mirip Timemark) & SIPINDAI (pemindai dokumen, mirip CamScanner),
 * plus halaman publik cek keaslian #/bukti/<kode>.
 * Foto & dokumen TIDAK diunggah: yang dikirim ke server hanya sidiknya (kode, waktu, lokasi, pengambil, SHA-256, dHash). */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  P.IKON.kamera = P.IKON.kamera || 'M4 8h3.2l1.8-2.6h6l1.8 2.6H20v11H4zM12 16.6a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2z';
  P.IKON.pindai = P.IKON.pindai || 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M7 12h10';
  var HURUF = '"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif';
  var ABJAD = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 32 huruf: tanpa I, O, 0, 1 agar tidak tertukar
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var POLA_KODE = /[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{2}/;
  function urlCek(kode) { return location.origin + location.pathname.replace(/[^/]*$/, '') + '#/bukti/' + (kode || ''); }

  // ---------------- dasar: waktu server, kode, sidik ----------------
  var siap = null, selisih = 0, selisihAda = false;
  function siapkan() {
    if (siap) return Promise.resolve(siap);
    return P.api('bukti', { aksi: 'siap' }).then(function (r) {
      siap = r; selisih = r.ms - Date.now(); selisihAda = true;
      try { localStorage.setItem('buktiSiap', JSON.stringify({ r: r, selisih: selisih })); } catch (e) {}
      return r;
    }, function (e) {
      if (e && e.kode === 'AKSES') throw e;
      var s = null; try { s = JSON.parse(localStorage.getItem('buktiSiap') || 'null'); } catch (x) {}
      if (!s) throw e;
      siap = s.r; selisih = s.selisih || 0; selisihAda = false; return siap;   // offline: memakai pengaturan terakhir, waktu dari HP
    });
  }
  function bagianWaktu(ms) {
    var f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', weekday: 'short' });
    var o = {}; f.formatToParts(new Date(ms)).forEach(function (p) { o[p.type] = p.value; });
    var iso = o.year + '-' + o.month + '-' + o.day + ' ' + o.hour + ':' + o.minute + ':' + o.second;
    var hr = new Date(o.year + '-' + o.month + '-' + o.day + 'T00:00:00Z').getUTCDay();
    return { iso: iso, jam: o.hour + ':' + o.minute, detik: o.second, hari: HARI[hr], tgl: Number(o.day) + ' ' + BULAN[Number(o.month) - 1] + ' ' + o.year };
  }
  function waktuKini() { var b = bagianWaktu(Date.now() + selisih); b.sumber = selisihAda ? 'SERVER' : 'HP'; return b; }
  function kodeBaru() {
    var b = new Uint8Array(10); crypto.getRandomValues(b);
    var s = Array.prototype.map.call(b, function (x) { return ABJAD[x % 32]; }).join('');
    return s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8);
  }
  function sha256Hex(blob) {
    return blob.arrayBuffer().then(function (ab) { return crypto.subtle.digest('SHA-256', ab); })
      .then(function (h) { return Array.prototype.map.call(new Uint8Array(h), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
  }
  /** Perkecil bertahap (setengah-setengah) supaya hasilnya rata dan stabil. */
  function perkecil(src, w, h) {
    var cw = src.width, ch = src.height, cur = src;
    while (cw / 2 >= w && ch / 2 >= h) {
      cw = Math.max(w, Math.round(cw / 2)); ch = Math.max(h, Math.round(ch / 2));
      var c = document.createElement('canvas'); c.width = cw; c.height = ch; var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, cw, ch); cur = c;
    }
    var o = document.createElement('canvas'); o.width = w; o.height = h; var y = o.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(cur, 0, 0, w, h);
    return o;
  }
  /** Hash persepsi dHash 64-bit (16 heksa): tetap mirip walau gambar dikompres ulang (WhatsApp) atau diperkecil. */
  function dhash(src) {
    var c = perkecil(src, 9, 8), d = c.getContext('2d').getImageData(0, 0, 9, 8).data, bit = '', hex = '';
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
      var i = (y * 9 + x) * 4, j = i + 4;
      bit += (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) > (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) ? '1' : '0';
    }
    for (var k = 0; k < 64; k += 4) hex += parseInt(bit.substr(k, 4), 2).toString(16);
    return hex;
  }
  function muatGambarBerkas(file) {
    return new Promise(function (ok, gagal) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { ok(im); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); };
      im.onerror = function () { gagal(new Error('Gambar tidak bisa dibuka.')); };
      im.src = u;
    });
  }
  function muatGambarUrl(u) {
    return new Promise(function (ok) { if (!u) return ok(null); var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = u; });
  }
  function keKanvas(src, maks) {
    var w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, k = Math.min(1, maks / Math.max(w, h));
    var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c;
  }
  function keBlob(cv, mime, mutu) { return new Promise(function (ok, gagal) { cv.toBlob(function (b) { b ? ok(b) : gagal(new Error('Gambar tidak bisa dibuat.')); }, mime || 'image/jpeg', mutu || 0.9); }); }
  function qrKanvas(teks) {
    return A.muatSkrip('lib/qrcode.js?v=1.4.4').then(function () {
      var q = window.qrcode(0, 'M'); q.addData(teks); q.make();
      var n = q.getModuleCount(), m = 4, s = 8, c = document.createElement('canvas'); c.width = c.height = (n + m * 2) * s;
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
      for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + m) * s, (r + m) * s, s, s);
      return c;
    });
  }
  function bungkus(c, teks, lebar, maksBaris) {
    var kata = String(teks || '').split(/\s+/).filter(Boolean), baris = [], b = '';
    kata.forEach(function (w) { var t = b ? b + ' ' + w : w; if (c.measureText(t).width > lebar && b) { baris.push(b); b = w; } else b = t; });
    if (b) baris.push(b);
    if (maksBaris && baris.length > maksBaris) { baris = baris.slice(0, maksBaris); var l = baris[maksBaris - 1]; while (l.length > 3 && c.measureText(l + '…').width > lebar) l = l.slice(0, -1); baris[maksBaris - 1] = l + '…'; }
    return baris;
  }
  function huruf(c, berat, px) { c.font = berat + ' ' + Math.round(px) + 'px ' + HURUF; }

  // ---------------- antrean offline ----------------
  function antrean() { try { return JSON.parse(localStorage.getItem('buktiAntre') || '[]'); } catch (e) { return []; } }
  function simpanAntrean(a) { try { localStorage.setItem('buktiAntre', JSON.stringify(a.slice(-100))); } catch (e) {} }
  function daftar(muatan) {
    return P.api('bukti', Object.assign({ aksi: 'daftar' }, muatan)).then(function (r) { return { ok: true, r: r }; }, function (e) {
      if (e && /JARINGAN|SERVER|SIBUK|TUNGGU/.test(e.kode || '') || !navigator.onLine) { var a = antrean(); a.push(muatan); simpanAntrean(a); return { ok: false, antre: true }; }
      return { ok: false, galat: e };
    });
  }
  function kirimAntrean() {
    var a = antrean(); if (!a.length || !navigator.onLine) return Promise.resolve(0);
    var sisa = [], n = 0;
    return a.reduce(function (p, m) {
      return p.then(function () { return P.api('bukti', Object.assign({ aksi: 'daftar' }, m)).then(function () { n++; }, function (e) { if (!(e && e.kode === 'GANDA')) sisa.push(m); }); });
    }, Promise.resolve()).then(function () { simpanAntrean(sisa); return n; });
  }

  // ---------------- lokasi ----------------
  var lok = { lat: null, lng: null, akurasi: null, alamat: '', wilayah: '', jaga: null, terakhirAlamat: null, ubah: null };
  function mulaiLokasi(onUbah) {
    lok.ubah = onUbah;
    if (!navigator.geolocation) { onUbah && onUbah('Lokasi tidak didukung peramban ini.'); return; }
    if (lok.jaga != null) { onUbah && onUbah(); return; }
    lok.jaga = navigator.geolocation.watchPosition(function (p) {
      var c = p.coords;
      if (lok.akurasi != null && c.accuracy > lok.akurasi * 1.5 && Date.now() - (lok.t || 0) < 60000) return; // abaikan titik yang jauh lebih kasar
      lok.lat = c.latitude; lok.lng = c.longitude; lok.akurasi = Math.round(c.accuracy); lok.t = Date.now();
      var jauh = !lok.terakhirAlamat || jarakM(lok.terakhirAlamat, lok) > 40;
      if (jauh && navigator.onLine) {
        lok.terakhirAlamat = { lat: lok.lat, lng: lok.lng };
        cariAlamat(lok.lat, lok.lng).then(function (h) { lok.alamat = h.lengkap || ''; lok.wilayah = h.wilayah || ''; lok.ubah && lok.ubah(); });
      }
      lok.ubah && lok.ubah();
    }, function (e) { lok.ubah && lok.ubah(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan lokasi untuk tanda alamat.' : 'Lokasi belum didapat.'); }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 });
  }
  function berhentiLokasi() { if (lok.jaga != null && navigator.geolocation) navigator.geolocation.clearWatch(lok.jaga); lok.jaga = null; lok.ubah = null; }
  function jarakM(a, b) {
    var R = 6371000, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lng - a.lng) * r;
    var x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
    return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  function cariAlamat(lat, lng) {
    return P.api('bukti', { aksi: 'alamat', lat: lat, lng: lng }).then(function (h) {
      if (h && h.lengkap) return h;
      return osm(lat, lng);
    }, function () { return osm(lat, lng); });
  }
  function osm(lat, lng) { // cadangan: OpenStreetMap Nominatim
    return fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=id&lat=' + lat + '&lon=' + lng)
      .then(function (r) { return r.json(); }).then(function (j) {
        var a = j.address || {};
        return { lengkap: String(j.display_name || '').replace(/,\s*Indonesia$/i, ''), wilayah: [a.village || a.suburb, a.city_district || a.county, a.city || a.regency || a.state_district].filter(Boolean).join(', ') };
      }).catch(function () { return { lengkap: '', wilayah: '' }; });
  }

  // ================= KAMERA LANGSUNG (dipakai SIFOTO & SIPINDAI) =================
  /** Layar kamera penuh: pratinjau video + kanvas lapisan (tanda/garis dokumen) + tombol jepret. */
  function bukaKamera(o) {
    var root = document.createElement('div'); root.className = 'kam'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', o.judul);
    root.innerHTML = '<div class="kam-layar"><video playsinline muted autoplay></video><canvas class="kam-ov"></canvas><div class="kam-kilat"></div><div class="kam-pesan" hidden></div></div>' +
      '<div class="kam-atas"><button class="kam-btn kam-x" aria-label="Tutup kamera">✕</button><b class="kam-judul">' + esc(o.judul) + '</b><span class="kam-atas-kanan">' + (o.atasKanan || '') + '</span></div>' +
      '<div class="kam-bawah">' + (o.bawah || '') + '<div class="kam-strip" aria-live="polite"></div>' +
      '<div class="kam-tb"><button class="kam-btn kam-ganti" aria-label="Ganti kamera depan/belakang">⟲</button><button class="kam-jepret" aria-label="Ambil foto"><span></span></button><button class="kam-btn kam-selesai">Selesai</button></div></div>';
    document.body.appendChild(root); document.body.classList.add('kam-buka');
    var video = root.querySelector('video'), ov = root.querySelector('.kam-ov'), stream = null, depan = false, jalan = true, tik = null, rect = { x: 0, y: 0, w: 0, h: 0 };
    var api = { root: root, video: video, ov: ov, strip: root.querySelector('.kam-strip'), rect: rect, pesan: function (t) { var p = root.querySelector('.kam-pesan'); p.hidden = !t; p.textContent = t || ''; } };
    function mulai() {
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { tutup(); o.gagal && o.gagal(new Error('Kamera langsung tidak didukung peramban ini.')); return; }
      navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: depan ? 'user' : { ideal: 'environment' }, width: { ideal: o.resolusi || 2560 }, height: { ideal: Math.round((o.resolusi || 2560) * 0.75) } } }).then(function (s) {
        if (!jalan) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
        stream = s; video.srcObject = s; var p = video.play(); if (p && p.catch) p.catch(function () {});
        try { var tr = s.getVideoTracks()[0], kap = tr.getCapabilities ? tr.getCapabilities() : {}; if (kap.focusMode && kap.focusMode.indexOf('continuous') >= 0) tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function () {}); } catch (e) {}
      }, function (e) { tutup(); o.gagal && o.gagal(e); });
    }
    function ukur() { // kotak gambar video yang tampil (object-fit: contain) → lapisan tepat di atasnya
      var L = root.querySelector('.kam-layar').getBoundingClientRect(), vw = video.videoWidth, vh = video.videoHeight;
      if (!vw || !vh) return false;
      var k = Math.min(L.width / vw, L.height / vh), w = vw * k, h = vh * k, x = (L.width - w) / 2, y = (L.height - h) / 2;
      if (Math.abs(w - rect.w) > 0.5 || Math.abs(h - rect.h) > 0.5) {
        rect.x = x; rect.y = y; rect.w = w; rect.h = h;
        var d = Math.min(2, window.devicePixelRatio || 1);
        ov.style.left = x + 'px'; ov.style.top = y + 'px'; ov.style.width = w + 'px'; ov.style.height = h + 'px';
        ov.width = Math.round(w * d); ov.height = Math.round(h * d);
      }
      return true;
    }
    function putar() { if (!jalan) return; if (ukur() && o.gambar) o.gambar(ov, video, api); }
    function bingkai() {
      var vw = video.videoWidth, vh = video.videoHeight;
      var cv = document.createElement('canvas'); cv.width = vw; cv.height = vh; var c = cv.getContext('2d');
      if (depan) { c.translate(vw, 0); c.scale(-1, 1); }
      c.drawImage(video, 0, 0, vw, vh); return cv;
    }
    function jepret() {
      var vw = video.videoWidth; if (!vw) return;
      var k = root.querySelector('.kam-kilat'); k.classList.remove('nyala'); void k.offsetWidth; k.classList.add('nyala');
      try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) {}
      // 1.50.4: bila peramban mendukung (Chrome Android), ambil foto resolusi penuh sensor — jauh lebih tajam dari bingkai video.
      var tr = stream && stream.getVideoTracks()[0];
      if (o.fotoPenuh && !depan && tr && window.ImageCapture && window.createImageBitmap) {
        var selesai = false, cad = bingkai(), wkt = setTimeout(function () { if (!selesai) { selesai = true; o.jepret && o.jepret(cad, api); } }, 3500);
        try {
          new window.ImageCapture(tr).takePhoto().then(function (b) { return createImageBitmap(b); }).then(function (bm) {
            if (selesai) return; selesai = true; clearTimeout(wkt);
            var cv = document.createElement('canvas'); cv.width = bm.width; cv.height = bm.height; cv.getContext('2d').drawImage(bm, 0, 0);
            o.jepret && o.jepret(cv.width >= cad.width ? cv : cad, api);
          }).catch(function () { if (!selesai) { selesai = true; clearTimeout(wkt); o.jepret && o.jepret(cad, api); } });
        } catch (e) { if (!selesai) { selesai = true; clearTimeout(wkt); o.jepret && o.jepret(cad, api); } }
        return;
      }
      o.jepret && o.jepret(bingkai(), api);
    }
    function tutup() {
      if (!jalan) return; jalan = false; clearInterval(tik);
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      window.removeEventListener('hashchange', tutup); root.remove(); document.body.classList.remove('kam-buka');
      o.tutup && o.tutup();
    }
    api.jepret = jepret; api.tutup = tutup; api.depan = function () { return depan; };
    api.ulang = function (res, penuh) { o.resolusi = res; o.fotoPenuh = penuh; mulai(); };   // 1.51: ganti mutu tanpa menutup kamera
    root.querySelector('.kam-x').onclick = tutup; root.querySelector('.kam-selesai').onclick = tutup; root.querySelector('.kam-jepret').onclick = jepret;
    root.querySelector('.kam-ganti').onclick = function () { depan = !depan; video.classList.toggle('cermin', depan); mulai(); };
    window.addEventListener('hashchange', tutup);
    tik = setInterval(putar, o.jeda || 250);
    mulai();
    return api;
  }
  function gambarMini(cv, lebar) { var k = lebar / cv.width, c = perkecil(cv, Math.round(cv.width * k), Math.round(cv.height * k)); return c.toDataURL('image/jpeg', 0.6); }

  // ================= GAYA FOTO (1.51): mutu ultra, ukuran, warna, efek =================
  var GAYA_BAWAAN = { terang: 0, kontras: 0, jenuh: 0, hangat: 0, efek: 'NORMAL', mutu: 'STANDAR', ukuran: 'ASLI' };
  var EFEK = [['NORMAL', 'Normal'], ['HALUS', 'Halus'], ['TAJAM', 'Tajam'], ['CERAH', 'Cerah'], ['HANGAT', 'Hangat'], ['HP', 'Hitam putih']];
  var UKURAN = [['ASLI', 'Asli (penuh)'], ['2560', '2560 px'], ['1920', '1920 px (Full HD)'], ['1280', '1280 px (WhatsApp)'], ['1080', '1080 px (kecil)']];
  function gayaFoto() { var g = {}; try { g = JSON.parse(localStorage.getItem('fotoGaya') || '{}'); } catch (e) {} return Object.assign({}, GAYA_BAWAAN, g); }
  function simpanGaya(g) { try { localStorage.setItem('fotoGaya', JSON.stringify(g)); } catch (e) {} }
  function disunting(g) { return !!(g.terang || g.kontras || g.jenuh || g.hangat || (g.efek && g.efek !== 'NORMAL')); }
  /** Nilai efektif (preset efek + penggeser). */
  function nilaiGaya(g) {
    var v = { terang: g.terang, kontras: g.kontras, jenuh: g.jenuh, hangat: g.hangat };
    if (g.efek === 'CERAH') { v.terang += 10; v.kontras += 8; v.jenuh += 12; }
    if (g.efek === 'HANGAT') { v.hangat += 25; v.jenuh += 6; }
    if (g.efek === 'HP') { v.jenuh = -100; v.kontras += 12; }
    if (g.efek === 'HALUS') { v.terang += 4; }
    return v;
  }
  function pratinjauGaya(video, g) {
    var v = nilaiGaya(g), f = 'brightness(' + (1 + v.terang / 100) + ') contrast(' + (1 + v.kontras / 100) + ') saturate(' + Math.max(0, 1 + v.jenuh / 100) + ')';
    if (v.hangat > 0) f += ' sepia(' + (v.hangat / 220) + ')'; else if (v.hangat < 0) f += ' hue-rotate(' + (v.hangat / 5) + 'deg)';
    if (g.efek === 'HALUS') f += ' blur(0.6px)'; if (g.efek === 'TAJAM') f += ' contrast(1.06)';
    video.style.filter = disunting(g) ? f : '';
  }
  /** Olah piksel: perkecil sesuai ukuran, lalu kecerahan/kontras/saturasi/kehangatan, lalu efek halus/tajam. */
  function olahFoto(cv, g) {
    var maks = g.ukuran && g.ukuran !== 'ASLI' ? Number(g.ukuran) : 0;
    if (maks && Math.max(cv.width, cv.height) > maks) { var k = maks / Math.max(cv.width, cv.height); cv = perkecil(cv, Math.round(cv.width * k), Math.round(cv.height * k)); }
    if (!disunting(g)) return cv;
    var w = cv.width, h = cv.height, x = cv.getContext('2d'), img = x.getImageData(0, 0, w, h), d = img.data, n = w * h, i, v = nilaiGaya(g);
    if (g.efek === 'HALUS') {   // kecantikan: haluskan bidang rata (kulit, dinding), tepi & detail tetap
      var kc = perkecil(cv, Math.max(8, Math.round(w / 7)), Math.max(8, Math.round(h / 7))), bc = document.createElement('canvas'); bc.width = w; bc.height = h;
      var bx = bc.getContext('2d'); bx.imageSmoothingQuality = 'high'; bx.drawImage(kc, 0, 0, w, h); var bd = bx.getImageData(0, 0, w, h).data;
      for (i = 0; i < n * 4; i += 4) {
        var df = Math.abs((d[i] + d[i + 1] + d[i + 2]) - (bd[i] + bd[i + 1] + bd[i + 2])) / 3, a = 0.62 * Math.max(0, 1 - df / 26);
        d[i] = d[i] * (1 - a) + bd[i] * a; d[i + 1] = d[i + 1] * (1 - a) + bd[i + 1] * a; d[i + 2] = d[i + 2] * (1 - a) + bd[i + 2] * a;
      }
    }
    var lut = new Uint8ClampedArray(256), cb = 1 + v.kontras / 100, tb = v.terang * 2.55;
    for (i = 0; i < 256; i++) lut[i] = (i - 128) * cb + 128 + tb;
    var sat = Math.max(0, 1 + v.jenuh / 100), hr = v.hangat * 0.5;
    for (i = 0; i < n * 4; i += 4) {
      var r = lut[d[i]], gg = lut[d[i + 1]], b = lut[d[i + 2]], l = r * 0.299 + gg * 0.587 + b * 0.114;
      r = l + (r - l) * sat; gg = l + (gg - l) * sat; b = l + (b - l) * sat;
      d[i] = r + hr; d[i + 1] = gg + hr * 0.25; d[i + 2] = b - hr;
    }
    if (g.efek === 'TAJAM') tajamkan(d, w, h, 0.8, Math.max(1, Math.round(Math.max(w, h) / 1400)));
    var out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').putImageData(img, 0, 0); return out;
  }
  /** Panel Gaya di kamera: efek, penggeser warna (pratinjau langsung), mutu & ukuran simpan. */
  function panelGaya(kam, onUbah) {
    var ada = kam.root.querySelector('.kam-panel'); if (ada) { ada.remove(); return; }
    var g = gayaFoto(), el = document.createElement('div'); el.className = 'kam-panel';
    var geser = function (k, label) { return '<label class="kp-geser"><span>' + label + ' <b id="kpv_' + k + '">' + g[k] + '</b></span><input type="range" min="-50" max="50" step="1" id="kp_' + k + '" value="' + g[k] + '"></label>'; };
    el.innerHTML = '<div class="kp-efek">' + EFEK.map(function (e) { return '<button class="kam-btn' + (g.efek === e[0] ? ' nyala' : '') + '" data-efek="' + e[0] + '">' + e[1] + '</button>'; }).join('') + '</div>' +
      geser('terang', 'Kecerahan') + geser('kontras', 'Kontras') + geser('jenuh', 'Warna') + geser('hangat', 'Hangat') +
      '<div class="kgp-baris"><label>Mutu <select id="kp_mutu"><option value="STANDAR"' + (g.mutu !== 'ULTRA' ? ' selected' : '') + '>Standar</option><option value="ULTRA"' + (g.mutu === 'ULTRA' ? ' selected' : '') + '>Ultra (resolusi penuh)</option></select></label>' +
      '<label>Ukuran <select id="kp_uk">' + UKURAN.map(function (u) { return '<option value="' + u[0] + '"' + (g.ukuran === u[0] ? ' selected' : '') + '>' + u[1] + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="kgp-baris"><button class="kam-btn" id="kp_reset">Atur ulang</button><button class="kam-btn nyala" id="kp_ok">Selesai</button></div>' +
      '<p class="kp-ket">Foto yang diberi warna/efek ditandai "disunting" pada tanda foto.</p>';
    kam.root.appendChild(el);
    var terap = function () { simpanGaya(g); pratinjauGaya(kam.video, g); kam.ubah = true; onUbah && onUbah(g); };
    $$('[data-efek]', el).forEach(function (b) { b.onclick = function () { g.efek = b.dataset.efek; $$('[data-efek]', el).forEach(function (z) { z.classList.toggle('nyala', z === b); }); terap(); }; });
    ['terang', 'kontras', 'jenuh', 'hangat'].forEach(function (k) { $('#kp_' + k, el).oninput = function () { g[k] = Number(this.value); $('#kpv_' + k, el).textContent = g[k]; terap(); }; });
    $('#kp_mutu', el).onchange = function () { g.mutu = this.value; terap(); if (kam.ulang) kam.ulang(g.mutu === 'ULTRA' ? 3840 : 2560, g.mutu === 'ULTRA'); P.toast(g.mutu === 'ULTRA' ? 'Mutu ultra: resolusi penuh, berkas lebih besar.' : 'Mutu standar.'); };
    $('#kp_uk', el).onchange = function () { g.ukuran = this.value; terap(); };
    $('#kp_reset', el).onclick = function () { var m = g.mutu, u = g.ukuran; g = Object.assign({}, GAYA_BAWAAN, { mutu: m, ukuran: u }); terap(); el.remove(); panelGaya(kam, onUbah); };
    $('#kp_ok', el).onclick = function () { el.remove(); };
  }
  function namaBerkasFoto(meta) {
    var w = meta.waktu.iso.replace(/[-:]/g, '').replace(' ', '-'), kat = String(meta.kategori || 'Foto').replace(/[^\w ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 24) || 'Foto';
    return w + '_' + kat + '_' + meta.kode + '.jpg';
  }
  /** Kolase: susun foto ke kolom (isi kolom terpendek dulu), kepala berisi merek, tanggal, jumlah. */
  function buatKolase(daftarFoto, s) {
    s = s || siap || {};
    return Promise.all(daftarFoto.map(function (x) { return muatGambarUrl(x.kanvas || x.mini); })).then(function (ims) {
      ims = ims.filter(Boolean); if (!ims.length) throw new Error('Belum ada foto.');
      var kol = ims.length <= 4 ? 2 : 3, W = 2160, gap = 16, lw = (W - gap * (kol + 1)) / kol, kepala = 150, tinggiKol = [];
      for (var c = 0; c < kol; c++) tinggiKol.push(kepala + gap);
      var posisi = ims.map(function (im) { var j = tinggiKol.indexOf(Math.min.apply(null, tinggiKol)), h = lw * im.naturalHeight / im.naturalWidth, p = { x: gap + j * (lw + gap), y: tinggiKol[j], h: h }; tinggiKol[j] += h + gap; return p; });
      var H = Math.max.apply(null, tinggiKol) + 40, k = Math.min(1, Math.sqrt(16000000 / (W * H)));
      var cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
      var x = cv.getContext('2d'); x.scale(k, k); x.fillStyle = '#eef1f5'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#0f2a5c'; x.fillRect(0, 0, W, kepala);
      x.fillStyle = '#f4b938'; x.fillRect(0, kepala - 8, W, 8);
      x.fillStyle = '#fff'; huruf(x, 800, 52); x.fillText((s.merk || 'SIFOTO'), 40, 70);
      huruf(x, 600, 34); x.fillStyle = 'rgba(255,255,255,.85)'; var wk = waktuKini(); x.fillText(wk.hari + ', ' + wk.tgl + ' · ' + ims.length + ' foto bertanda · SIFOTO', 40, 118);
      x.imageSmoothingQuality = 'high';
      ims.forEach(function (im, i) { var p = posisi[i]; x.fillStyle = '#fff'; x.fillRect(p.x - 4, p.y - 4, lw + 8, p.h + 8); x.drawImage(im, p.x, p.y, lw, p.h); });
      huruf(x, 600, 24); x.fillStyle = '#4b5563'; x.fillText('Kode keaslian tercetak di setiap foto · cek: ' + urlCek('').replace(/^https?:\/\//, ''), 40, H - 14);
      return keBlob(cv, 'image/jpeg', 0.9);
    });
  }

  // ================= SIFOTO =================
  var sesiFoto = [];   // foto yang diambil di sesi ini: { kode, blob, mini, st: 'proses'|'ok'|'antre'|'gagal', pesan }
  var antreProses = Promise.resolve();
  function vSifoto(main) {
    main.innerHTML = '<div class="kerangka"></div>';
    siapkan().then(function (s) {
      var opsi = (s.kategori || ['Lainnya']).map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('');
      main.innerHTML = A.kepalaHal('Foto bukti bertanda', 'Buka kamera: tanda waktu, alamat, koordinat, pengambil, dan kode keaslian langsung tampil di layar dan menempel pada setiap foto. Foto tidak disimpan di portal.',
          '<button class="btn" id="bk_riw">Riwayat</button>' + (s.admin ? '<button class="btn" id="bk_atur">Atur</button>' : '')) +
        '<div class="kartu"><div class="bk-lok" id="bk_lok" aria-live="polite">Mencari lokasi…</div>' +
        '<div class="kolom2"><label class="f"><span>Jenis foto</span><select id="bk_kat">' + opsi + '</select></label>' +
        '<label class="f"><span>Catatan (opsional)</span><input id="bk_cat" maxlength="160" placeholder="mis. Telur 30 kg, kondisi baik"></label></div>' +
        '<div class="baris"><button class="btn utama besar" id="bk_kamera">' + P.ikon('kamera') + ' Buka kamera</button>' +
        '<label class="btn">Dari galeri<input type="file" accept="image/*" multiple id="bk_gal" hidden></label></div>' +
        '<p class="mute kecil" style="margin:8px 0 0">Bisa memotret berkali-kali. Kode keaslian bisa dicek siapa saja di ' + esc(urlCek('').replace(/^https?:\/\//, '')) + '</p></div>' +
        '<div id="bk_hasil"></div><div id="bk_antre"></div>';
      var tulisLok = function (pesan) {
        var e = $('#bk_lok'); if (!e) return;
        if (typeof pesan === 'string') { e.innerHTML = '<span class="lencana kuning">' + esc(pesan) + '</span>'; return; }
        if (lok.lat == null) return;
        e.innerHTML = '<b>' + (lok.alamat ? esc(lok.alamat) : 'Alamat dicari…') + '</b><br><span class="mute kecil">' + lok.lat.toFixed(6) + ', ' + lok.lng.toFixed(6) + ' · akurasi ±' + lok.akurasi + ' m</span>';
      };
      mulaiLokasi(tulisLok);
      $('#bk_gal').onchange = function () { var fs = Array.prototype.slice.call(this.files || []); this.value = ''; fs.forEach(function (f) { antreProses = antreProses.then(function () { return muatGambarBerkas(f).then(function (im) { return prosesFoto(keKanvas(im, gayaFoto().mutu === 'ULTRA' ? 4096 : 2560), true, s); }); }).catch(function () {}); }); };
      $('#bk_kamera').onclick = function () { kameraFoto(s); };
      $('#bk_riw').onclick = function () { riwayat(false); };
      if ($('#bk_atur')) $('#bk_atur').onclick = function () { aturBukti('foto'); };
      daftarSesiFoto();
      kirimAntrean().then(function (n) { if (n) P.toast(n + ' foto yang tertunda sudah terdaftar.'); tulisAntre(); });
      tulisAntre();
    }, function (e) { main.innerHTML = '<div class="pesan galat">' + esc(e.pesan || 'SIFOTO tidak bisa dibuka.') + '</div>'; });
  }
  function kameraFoto(s) {
    var opsi = (s.kategori || ['Lainnya']).map(function (k) { return '<option' + (k === $('#bk_kat').value ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('');
    var logo = null; muatGambarUrl(s.logo).then(function (im) { logo = im; });
    qrKanvas('x');   // muat pustaka QR lebih dulu supaya jepretan pertama cepat
    var terakhir = 0;
    var gy = gayaFoto(), ultra = gy.mutu === 'ULTRA';
    var kam = bukaKamera({
      judul: 'SIFOTO', jeda: 250, resolusi: ultra ? 3840 : 2560, fotoPenuh: ultra,
      atasKanan: '<button class="kam-btn" id="kf_gaya" aria-label="Warna, efek, mutu">Gaya</button><span class="kam-hitung" id="kf_n">' + sesiFoto.length + '</span>',
      bawah: '<div class="kam-isian"><select id="kf_kat" aria-label="Jenis foto">' + opsi + '</select><input id="kf_cat" maxlength="160" placeholder="Catatan (opsional)" value="' + esc($('#bk_cat').value) + '"></div>',
      gambar: function (ov) { // tanda langsung di layar, diperbarui tiap detik
        var t = Math.floor(Date.now() / 1000); if (t === terakhir && !kam.ubah) return; terakhir = t; kam.ubah = false;
        var c = ov.getContext('2d'); c.clearRect(0, 0, ov.width, ov.height);
        gambarTanda(ov, metaFoto(s, '····-····-··', false), logo, null);
      },
      jepret: function (cv) {
        var meta = metaFoto(s, kodeBaru(), false);
        var item = { kode: meta.kode, st: 'proses', mini: gambarMini(cv, 160) }; sesiFoto.unshift(item); stripFoto(kam); daftarSesiFoto();
        antreProses = antreProses.then(function () { return stempel(cv, meta, logo, item, s); }).catch(function () {});
      },
      gagal: function (e) { P.toast((e && e.name === 'NotAllowedError' ? 'Izin kamera ditolak. ' : 'Kamera tidak bisa dibuka. ') + 'Memakai kamera bawaan HP.', true); kameraBawaan(s); },
      tutup: function () { daftarSesiFoto(); }
    });
    var ubah = function () { kam.ubah = true; $('#bk_kat').value = $('#kf_kat', kam.root).value; $('#bk_cat').value = $('#kf_cat', kam.root).value; };
    $('#kf_kat', kam.root).onchange = ubah; $('#kf_cat', kam.root).oninput = ubah;
    pratinjauGaya(kam.video, gy);
    $('#kf_gaya', kam.root).onclick = function () { panelGaya(kam); };
    stripFoto(kam);
  }
  function kameraBawaan(s) { // cadangan: kamera bawaan HP lewat input berkas
    var i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.capture = 'environment';
    i.onchange = function () { var f = i.files && i.files[0]; if (f) muatGambarBerkas(f).then(function (im) { prosesFoto(keKanvas(im, gayaFoto().mutu === 'ULTRA' ? 4096 : 2560), false, s); }); };
    i.click();
  }
  function metaFoto(s, kode, galeri) {
    return { kode: kode, waktu: waktuKini(), kategori: $('#bk_kat') ? $('#bk_kat').value : '', catatan: $('#bk_cat') ? $('#bk_cat').value.trim() : '', galeri: galeri, lok: Object.assign({}, lok), s: s };
  }
  function prosesFoto(cv, galeri, s) {
    var meta = metaFoto(s, kodeBaru(), galeri), item = { kode: meta.kode, st: 'proses', mini: gambarMini(cv, 160) };
    sesiFoto.unshift(item); daftarSesiFoto();
    return muatGambarUrl(s.logo).then(function (logo) { return stempel(cv, meta, logo, item, s); });
  }
  /** Tempel tanda final (dengan kode & QR), buat JPEG, catat sidik ke portal. */
  function stempel(cv, meta, logo, item, s) {
    var gy = gayaFoto();
    return Promise.all([qrKanvas(urlCek(meta.kode)), document.fonts ? document.fonts.ready : null]).then(function (a) {
      cv = olahFoto(cv, gy); meta.disunting = disunting(gy);    // 1.51: ukuran, warna & efek sebelum tanda ditempel
      gambarTanda(cv, meta, logo, a[0]);
      return keBlob(cv, 'image/jpeg', gy.mutu === 'ULTRA' ? 0.97 : 0.9);
    }).then(function (blob) {
      item.blob = blob; item.mini = gambarMini(cv, 240); item.kategori = meta.kategori; item.nama = namaBerkasFoto(meta); item.w = cv.width; item.h = cv.height; item.kanvas = (function () { var k = Math.min(1, 900 / Math.max(cv.width, cv.height)); return perkecil(cv, Math.round(cv.width * k), Math.round(cv.height * k)).toDataURL('image/jpeg', 0.85); })();
      if (s.simpanOtomatis) A.unduhBlob(item.nama, blob);
      return sha256Hex(blob).then(function (sha) {
        var dh = dhash(cv);
        return daftar({ kode: meta.kode, jenis: 'FOTO', kategori: meta.kategori, catatan: meta.catatan, judul: meta.galeri ? 'Dari galeri' : '', waktu: meta.waktu.iso, waktu_sumber: meta.waktu.sumber,
          lat: meta.lok.lat, lng: meta.lok.lng, akurasi: meta.lok.akurasi, alamat: meta.lok.alamat, wilayah: meta.lok.wilayah, halaman: 1, sha256: sha, dhash: dh, ukuran: blob.size });
      });
    }).then(function (d) {
      item.st = d.ok ? 'ok' : d.antre ? 'antre' : 'gagal'; item.pesan = d.galat && d.galat.pesan;
      daftarSesiFoto(); var kr = document.querySelector('.kam'); if (kr) stripFoto({ root: kr, strip: kr.querySelector('.kam-strip') }); tulisAntre();
    }, function (e) { item.st = 'gagal'; item.pesan = e.message || e.pesan; daftarSesiFoto(); });
  }
  function stripFoto(kam) {
    if (!kam.strip) return;
    kam.strip.innerHTML = sesiFoto.slice(0, 12).map(function (x) { return '<span class="kam-mini st-' + x.st + '"><img alt="" src="' + x.mini + '"></span>'; }).join('');
    var n = kam.root.querySelector('#kf_n'); if (n) n.textContent = sesiFoto.length;
  }
  function tulisAntre() {
    var e = $('#bk_antre'); if (!e) return; var n = antrean().length;
    e.innerHTML = n ? '<div class="pesan">' + n + ' foto/dokumen menunggu didaftarkan (offline). Otomatis dikirim saat ada internet. <button class="btn kecil" id="bk_kirim">Kirim sekarang</button></div>' : '';
    if (n) $('#bk_kirim').onclick = function () { kirimAntrean().then(function (k) { P.toast(k ? k + ' terdaftar.' : 'Belum bisa terkirim.'); tulisAntre(); }); };
  }
  function daftarSesiFoto() {
    var el = $('#bk_hasil'); if (!el) return;
    if (!sesiFoto.length) { el.innerHTML = ''; return; }
    var siap = sesiFoto.filter(function (x) { return x.blob; });
    el.innerHTML = '<div class="kartu"><div class="antara"><b>Foto sesi ini (' + sesiFoto.length + ')</b><button class="btn kecil" id="bk_kosong">Bersihkan</button></div>' +
      '<div class="bk-grid">' + sesiFoto.map(function (x, i) {
        var st = x.st === 'ok' ? '<span class="lencana hijau">Terdaftar</span>' : x.st === 'antre' ? '<span class="lencana kuning">Menunggu internet</span>' : x.st === 'gagal' ? '<span class="lencana merah">Gagal</span>' : '<span class="lencana">Memproses…</span>';
        return '<button class="bk-kotak" data-i="' + i + '"><img alt="Foto ' + esc(x.kode) + '" src="' + x.mini + '"><span class="kecil">' + esc(x.kode) + '</span>' + st + '</button>';
      }).join('') + '</div>' +
      '<div class="baris"><button class="btn utama" id="bk_bagi"' + (siap.length ? '' : ' disabled') + '>Bagikan semua (' + siap.length + ')</button><button class="btn" id="bk_simpan"' + (siap.length ? '' : ' disabled') + '>Simpan semua</button>' +
      '<button class="btn" id="bk_kolase"' + (siap.length > 1 ? '' : ' disabled') + '>Kolase (1 gambar)</button></div>' +
      '<p class="kecil mute" style="margin:6px 0 0">Nama berkas otomatis rapi: tanggal-jam_jenis_kode, jadi urut di galeri. Kolase menyusun semua foto jadi satu gambar untuk grup.</p></div>';
    $('#bk_kosong').onclick = function () { sesiFoto = []; daftarSesiFoto(); };
    $('#bk_bagi').onclick = function () {
      var fs = siap.map(function (x) { return new File([x.blob], x.nama || 'SIFOTO-' + x.kode + '.jpg', { type: 'image/jpeg' }); });
      var teks = siap.map(function (x) { return 'Kode ' + x.kode; }).join(', ') + '\nCek keaslian: ' + urlCek('');
      if (navigator.canShare && navigator.canShare({ files: fs })) navigator.share({ files: fs, text: teks }).catch(function () {});
      else { siap.forEach(function (x, i) { setTimeout(function () { A.unduhBlob(x.nama || 'SIFOTO-' + x.kode + '.jpg', x.blob); }, i * 400); }); P.toast('Foto diunduh. Bagikan dari galeri/berkas HP.'); }
    };
    $('#bk_simpan').onclick = function () { siap.forEach(function (x, i) { setTimeout(function () { A.unduhBlob(x.nama || 'SIFOTO-' + x.kode + '.jpg', x.blob); }, i * 400); }); };
    $('#bk_kolase').onclick = function () {
      var b = this; b.disabled = true;
      buatKolase(siap.slice().sort(function (a, c) { return String(a.kategori || '').localeCompare(String(c.kategori || '')); }), siap[0] && siap[0].s).then(function (blob) {
        b.disabled = false; var nama = 'SIFOTO-kolase-' + waktuKini().iso.replace(/[^\d]/g, '').slice(0, 12) + '.jpg';
        var u = URL.createObjectURL(blob), lb = P.lembar({ judul: 'Kolase ' + siap.length + ' foto', isi: '<img class="bk-pratinjau" alt="" src="' + u + '"><div class="baris"><button class="btn utama" id="kl_bagi">Bagikan</button><button class="btn" id="kl_simpan">Simpan</button></div>' });
        $('#kl_bagi', lb.root).onclick = function () { bagikan(blob, nama, siap.length + ' foto bertanda · kode keaslian tercetak di tiap foto · cek: ' + urlCek('')); };
        $('#kl_simpan', lb.root).onclick = function () { A.unduhBlob(nama, blob); };
      }, function (e) { b.disabled = false; P.toast(e.message || 'Kolase gagal.', true); });
    };
    $$('.bk-kotak', el).forEach(function (b) {
      b.onclick = function () {
        var x = sesiFoto[Number(b.dataset.i)]; if (!x || !x.blob) return;
        var u = URL.createObjectURL(x.blob), nama = x.nama || 'SIFOTO-' + x.kode + '.jpg';
        var lb = P.lembar({ judul: 'Foto ' + x.kode, isi: (x.pesan ? '<p class="pesan galat">' + esc(x.pesan) + '</p>' : '') + '<img class="bk-pratinjau" alt="" src="' + u + '">' +
          '<div class="baris"><button class="btn utama" id="lf_bagi">Bagikan</button><button class="btn" id="lf_simpan">Simpan</button><a class="btn" href="#/bukti/' + esc(x.kode) + '">Cek keaslian</a></div>' });
        $('#lf_bagi', lb.root).onclick = function () { bagikan(x.blob, nama, 'Kode keaslian ' + x.kode + ' — ' + urlCek(x.kode)); };
        $('#lf_simpan', lb.root).onclick = function () { A.unduhBlob(nama, x.blob); };
      };
    });
  }

  /** Tanda ala Timemark di bagian bawah foto: merek, jam besar, hari/tanggal, alamat, koordinat, jenis & catatan, pengambil, QR + kode. */
  function gambarTanda(cv, m, logo, qr) {
    var c = cv.getContext('2d'), W = cv.width, H = cv.height, u = Math.min(W, H) / 100, pad = 3 * u, terang = m.s.gaya === 'TERANG';
    var qrUk = 17 * u, lebarKiri = W - pad * 3 - qrUk;
    var warna = terang ? '#111827' : '#ffffff', lembut = terang ? '#374151' : 'rgba(255,255,255,.88)', aksen = '#f4b938';
    // susun baris dulu untuk menghitung tinggi pita
    var baris = [];
    var almt = m.s.alamat === 'TIDAK' ? '' : m.s.alamat === 'WILAYAH' ? (m.lok.wilayah || '') : (m.lok.alamat || m.lok.wilayah || '');
    huruf(c, 600, 2.7 * u); var bAl = almt ? bungkus(c, almt, lebarKiri, 2) : [];
    huruf(c, 600, 2.6 * u);
    var koordinat = m.lok.lat != null ? m.lok.lat.toFixed(6) + ', ' + m.lok.lng.toFixed(6) + '  ±' + m.lok.akurasi + ' m' : 'Lokasi tidak tersedia';
    var bCat = m.catatan ? bungkus(c, m.catatan, lebarKiri - 0, 2) : [];
    var siapa = 'Diambil: ' + (m.s.saya.panggilan || m.s.saya.nama || '-') + (m.s.saya.divisi ? ' · ' + m.s.saya.divisi : '') + (m.galeri ? ' · dari galeri' : '') + (m.disunting ? ' · disunting' : '');
    var hMerk = 6 * u, hJam = 9.5 * u, hAl = bAl.length * 3.5 * u, hKo = 3.4 * u, hKat = 4.4 * u + bCat.length * 3.4 * u, hSiapa = 3.4 * u;
    var tinggi = pad + hMerk + 1.5 * u + hJam + 1 * u + hAl + hKo + 1 * u + hKat + hSiapa + pad;
    tinggi = Math.max(tinggi, qrUk + 9 * u);
    var y0 = H - tinggi;
    // latar pita
    if (terang) { c.fillStyle = 'rgba(255,255,255,.93)'; c.fillRect(0, y0, W, tinggi); c.fillStyle = aksen; c.fillRect(0, y0, W, 0.5 * u); }
    else { var g = c.createLinearGradient(0, y0 - 6 * u, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.18, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,.72)'); c.fillStyle = g; c.fillRect(0, y0 - 6 * u, W, tinggi + 6 * u); }
    c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    var x = pad, y = y0 + pad;
    // merek
    var xm = x;
    if (logo) { var lh = hMerk, lw = lh * (logo.naturalWidth / logo.naturalHeight || 1); c.drawImage(logo, x, y, lw, lh); xm = x + lw + 1.5 * u; }
    huruf(c, 800, 3.2 * u); c.fillStyle = warna; c.fillText(m.s.merk, xm, y + hMerk * 0.7);
    y += hMerk + 1.5 * u;
    // jam besar | garis aksen | hari, tanggal
    huruf(c, 800, 9 * u); c.fillStyle = warna; c.fillText(m.waktu.jam, x, y + hJam * 0.82);
    var wj = c.measureText(m.waktu.jam).width;
    c.fillStyle = aksen; c.fillRect(x + wj + 2 * u, y + 1.2 * u, 0.7 * u, hJam - 1.6 * u);
    huruf(c, 700, 3.1 * u); c.fillStyle = warna; c.fillText(m.waktu.hari + (m.waktu.sumber === 'HP' ? ' · waktu HP' : ''), x + wj + 4.2 * u, y + 4 * u);
    huruf(c, 600, 2.9 * u); c.fillStyle = lembut; c.fillText(m.waktu.tgl + ' · ' + m.waktu.jam + ':' + m.waktu.detik + ' WIB', x + wj + 4.2 * u, y + 8 * u);
    y += hJam + 1 * u;
    // alamat & koordinat
    huruf(c, 600, 2.7 * u); c.fillStyle = warna; bAl.forEach(function (b) { y += 3.5 * u; c.fillText(b, x, y - 0.7 * u); });
    huruf(c, 600, 2.5 * u); c.fillStyle = lembut; y += hKo; c.fillText(koordinat, x, y - 0.7 * u);
    y += 1 * u;
    // jenis (pil) + catatan
    huruf(c, 800, 2.5 * u); var tk = String(m.kategori || '').toUpperCase(), wk = c.measureText(tk).width + 2.6 * u;
    c.fillStyle = aksen; bulat(c, x, y + 0.4 * u, wk, 3.6 * u, 1.8 * u); c.fill(); c.fillStyle = '#111827'; c.fillText(tk, x + 1.3 * u, y + 3.05 * u);
    y += 4.4 * u;
    huruf(c, 600, 2.6 * u); c.fillStyle = warna; bCat.forEach(function (b) { y += 3.4 * u; c.fillText(b, x, y - 0.6 * u); });
    huruf(c, 600, 2.4 * u); c.fillStyle = lembut; y += hSiapa; c.fillText(siapa, x, y - 0.6 * u);
    // QR + kode di kanan
    var xq = W - pad - qrUk, yq = H - pad - qrUk - 6 * u;
    c.fillStyle = '#fff'; bulat(c, xq - 0.8 * u, yq - 0.8 * u, qrUk + 1.6 * u, qrUk + 1.6 * u, 1.2 * u); c.fill();
    if (qr) { c.imageSmoothingEnabled = false; c.drawImage(qr, xq, yq, qrUk, qrUk); c.imageSmoothingEnabled = true; }
    else { c.fillStyle = '#9ca3af'; huruf(c, 800, 2.4 * u); c.textAlign = 'center'; c.fillText('QR', xq + qrUk / 2, yq + qrUk / 2 - 0.6 * u); huruf(c, 600, 1.7 * u); c.fillText('kode dibuat', xq + qrUk / 2, yq + qrUk / 2 + 2 * u); c.fillText('saat memotret', xq + qrUk / 2, yq + qrUk / 2 + 4.2 * u); c.textAlign = 'left'; }
    c.textAlign = 'right'; huruf(c, 800, 2.3 * u); c.fillStyle = warna; c.fillText(m.kode, xq + qrUk + 0.8 * u, H - pad - 2.6 * u);
    huruf(c, 600, 1.8 * u); c.fillStyle = lembut; c.fillText('Cek keaslian: pindai QR', xq + qrUk + 0.8 * u, H - pad + 0.2 * u);
    c.textAlign = 'left';
  }
  function bulat(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  function bagikan(blob, nama, teks) {
    var f = new File([blob], nama, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], text: teks }).catch(function () {});
    else { A.unduhBlob(nama, blob); P.toast('Berkas diunduh. Bagikan dari galeri/berkas HP.'); }
  }

  function riwayat(semua) {
    var lb = P.lembar({ judul: 'Riwayat SIFOTO & SIPINDAI', isi: '<div class="kerangka"></div>' });
    var muat = function (sm) {
      P.api('bukti', { aksi: 'riwayat', semua: sm ? 1 : 0, batas: 100 }).then(function (r) {
        var admin = siap && siap.admin;
        lb.bd.innerHTML = (admin ? '<label class="cek"><input type="checkbox" id="rw_semua"' + (sm ? ' checked' : '') + '> Tampilkan milik semua orang</label>' : '') +
          (r.daftar.length ? r.daftar.map(function (x) {
            return '<div class="bk-riw"><div><b>' + esc(x.kode) + '</b> ' + (x.status === 'DICABUT' ? '<span class="lencana merah">Dibatalkan</span>' : '') + '<br><span class="mute kecil">' + esc((x.jenis === 'DOKUMEN' ? 'Dokumen' : 'Foto') + ' · ' + (x.kategori || '') + ' · ' + x.waktu + (x.halaman > 1 ? ' · ' + x.halaman + ' hal' : '') + (sm ? ' · ' + x.nama : '')) + '</span>' +
              (x.judul || x.catatan ? '<br><span class="kecil">' + esc(x.judul || x.catatan) + '</span>' : '') + '</div><div class="baris"><a class="btn kecil" href="#/bukti/' + esc(x.kode) + '">Cek</a>' +
              (x.status !== 'DICABUT' && (x.milik || admin) ? '<button class="btn kecil" data-cabut="' + esc(x.kode) + '">Batalkan</button>' : '') + '</div></div>';
          }).join('') : '<p class="mute">Belum ada.</p>');
        var cb = $('#rw_semua', lb.root); if (cb) cb.onchange = function () { muat(cb.checked); };
        $$('[data-cabut]', lb.root).forEach(function (b) {
          b.onclick = function () {
            var kd = b.dataset.cabut;
            P.lembar({ judul: 'Batalkan kode ' + kd, isi: '<p class="mute">Kode yang dibatalkan tetap bisa dicek, tetapi tampil sebagai dibatalkan.</p><label class="f"><span>Alasan</span><input id="cb_alasan" maxlength="200" placeholder="mis. salah kirim, foto keliru"></label>',
              tombol: [{ label: 'Batal', klik: function (l) { l.tutup(); } }, { label: 'Batalkan kode', kelas: 'bahaya', klik: function (l) {
                var al = ($('#cb_alasan', l.root).value || '').trim(); if (al.length < 4) return P.toast('Tulis alasan pembatalan.', true);
                P.api('bukti', { aksi: 'cabut', kode: kd, alasan: al }).then(function () { l.tutup(); P.toast('Dibatalkan.'); muat(sm); }, P.galat);
              } }] });
          };
        });
      }, function (e) { lb.bd.innerHTML = '<div class="pesan galat">' + esc(e.pesan || '') + '</div>'; });
    };
    muat(semua);
  }

  // ================= SIPINDAI =================
  var FILTER = [['ASLI', 'Asli'], ['TINGKAT', 'Tingkatkan (tajam)'], ['ABU', 'Abu-abu'], ['HP', 'Hitam putih'], ['TINTA', 'Hapus tinta warna']];
  var FORMAT = [['PDF', 'PDF (satu berkas)'], ['JPG', 'JPG (gambar per halaman)'], ['PNG', 'PNG (gambar tajam, berkas besar)']];
  var KERTAS = [['A4', 'A4'], ['F4', 'F4 / Folio'], ['SESUAI', 'Sesuai gambar']];
  // 1.50.4: resolusi hasil. px = sisi panjang halaman diluruskan; s = piksel per mm halaman jadi; q = mutu JPEG.
  var MUTU = { STANDAR: { px: 1754, s: 6, q: 0.86, nama: 'Standar (±150 dpi)' }, TINGGI: { px: 2480, s: 8.5, q: 0.9, nama: 'Tinggi (±220 dpi)' }, SANGAT_TINGGI: { px: 3508, s: 11.8, q: 0.92, nama: 'Sangat tinggi (±300 dpi)' } };
  var halaman = [];   // { asal: canvas, sudut: [[x,y]×4], filter, hasil: canvas }
  var filterBawaan = 'TINGKAT', opsiP = null;
  function pilihan(id, daftar, nilai) { return '<select id="' + id + '">' + daftar.map(function (f) { return '<option value="' + f[0] + '"' + (f[0] === nilai ? ' selected' : '') + '>' + esc(f[1]) + '</option>'; }).join('') + '</select>'; }
  /** Pilihan pindai: bawaan dari pengaturan Admin, lalu pilihan terakhir pengguna di HP ini. */
  function opsiPindai(s) {
    var b = s.pindai || { tanda: 'PILIH_YA', format: 'PDF', mutu: 'TINGGI', filter: 'TINGKAT', kertas: 'A4' }, simpan = {};
    try { simpan = JSON.parse(localStorage.getItem('pindaiOpsi') || '{}'); } catch (e) {}
    var o = { gabung: simpan.gabung === true, format: simpan.format || b.format, kertas: simpan.kertas || b.kertas, filter: simpan.filter || b.filter, mutu: MUTU[b.mutu] ? b.mutu : 'TINGGI', aturTanda: b.tanda };
    o.bolehPilihTanda = /^PILIH/.test(b.tanda);
    o.tanda = b.tanda === 'SELALU' ? true : b.tanda === 'TIDAK' ? false : (typeof simpan.tanda === 'boolean' ? simpan.tanda : b.tanda === 'PILIH_YA');
    return o;
  }
  function simpanOpsi() { try { localStorage.setItem('pindaiOpsi', JSON.stringify({ gabung: opsiP.gabung, format: opsiP.format, kertas: opsiP.kertas, filter: opsiP.filter, tanda: opsiP.tanda })); } catch (e) {} }
  function vSipindai(main) {
    main.innerHTML = '<div class="kerangka"></div>';
    siapkan().then(function (s) {
      opsiP = opsiPindai(s); filterBawaan = opsiP.filter;
      var opsi = (s.kategori || ['Dokumen']).map(function (k) { return '<option' + (k === 'Dokumen' ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('');
      main.innerHTML = A.kepalaHal('Pindai dokumen', 'Arahkan kamera ke dokumen: garis tepi terdeteksi langsung dan foto diambil otomatis saat dokumen diam. Kemiringan diluruskan dan tulisan dipertajam, lalu simpan sebagai PDF atau gambar — dengan atau tanpa tanda keaslian. Dokumen tidak disimpan di portal.',
          '<button class="btn" id="pi_riw">Riwayat</button>' + (s.admin ? '<button class="btn" id="pi_atur">Atur</button>' : '')) +
        '<div class="kartu"><div class="baris"><button class="btn utama besar" id="pi_kamera">' + P.ikon('kamera') + ' Buka kamera</button>' +
        '<label class="btn">Kamera HP (paling tajam)<input type="file" accept="image/*" capture="environment" id="pi_hp" hidden></label>' +
        '<label class="btn">Dari galeri<input type="file" accept="image/*" multiple id="pi_gal" hidden></label></div>' +
        '<p class="kecil mute" style="margin:6px 0 0">Tulisan kurang tajam? Pakai <b>Kamera HP</b>: memakai aplikasi kamera bawaan (fokus otomatis, resolusi penuh), lalu tepi dokumen dicari otomatis.</p>' +
        '<label class="f" style="margin-top:10px"><span>Filter untuk halaman baru</span>' + pilihan('pi_fb', FILTER, filterBawaan) + '</label>' +
        '<div id="pi_hal" class="pi-hal"></div><button class="btn" id="pi_teks" hidden>' + P.ikon('dokumen') + ' Ambil teks semua halaman (OCR)</button></div>' +
        '<div class="kartu"><label class="f"><span>Judul dokumen</span><input id="pi_judul" maxlength="120" placeholder="mis. Nota pembelian gas 31 Des"></label>' +
        '<div class="kolom2"><label class="f"><span>Simpan sebagai</span>' + pilihan('pi_fmt', FORMAT, opsiP.format) + '</label>' +
        '<label class="f"><span>Ukuran kertas</span>' + pilihan('pi_uk', KERTAS, opsiP.kertas) + '</label></div>' +
        '<label class="f" id="pi_gabf"><span>Bila lebih dari satu halaman</span>' + pilihan('pi_gab', [['PISAH', 'Satu gambar per halaman'], ['GABUNG', 'Gabung jadi satu gambar (halaman disusun ke bawah)']], opsiP.gabung ? 'GABUNG' : 'PISAH') + '</label>' +
        (opsiP.bolehPilihTanda ? '<label class="cek"><input type="checkbox" id="pi_tanda"' + (opsiP.tanda ? ' checked' : '') + '> Pakai tanda keaslian (kaki berisi merek, pengambil, waktu, kode & QR)</label>'
          : '<p class="kecil mute">' + (opsiP.tanda ? 'Hasil selalu diberi tanda keaslian (diatur Admin).' : 'Hasil tanpa tanda keaslian (diatur Admin).') + '</p>') +
        '<div id="pi_tandaf"><div class="kolom2"><label class="f"><span>Jenis</span><select id="pi_kat">' + opsi + '</select></label>' +
        '<label class="f"><span>Catatan (opsional)</span><input id="pi_cat" maxlength="160"></label></div></div>' +
        '<p class="kecil mute" id="pi_mutu">Resolusi: ' + esc(MUTU[opsiP.mutu].nama) + '</p>' +
        '<button class="btn utama" id="pi_pdf" disabled>Buat hasil</button></div><div id="pi_hasil"></div><div id="bk_antre"></div>';
      mulaiLokasi(function () {});   // lokasi ikut dicatat di sidik dokumen (tidak tercetak di halaman)
      $('#pi_fb').onchange = function () { filterBawaan = opsiP.filter = this.value; simpanOpsi(); };
      function gabUi() { $('#pi_gabf').hidden = opsiP.format === 'PDF'; }
      $('#pi_fmt').onchange = function () { opsiP.format = this.value; simpanOpsi(); gabUi(); daftarHalaman(); };
      $('#pi_gab').onchange = function () { opsiP.gabung = this.value === 'GABUNG'; simpanOpsi(); daftarHalaman(); };
      gabUi();
      $('#pi_uk').onchange = function () { opsiP.kertas = this.value; simpanOpsi(); };
      function tandaUi() { $('#pi_tandaf').hidden = !opsiP.tanda; daftarHalaman(); }
      if ($('#pi_tanda')) $('#pi_tanda').onchange = function () { opsiP.tanda = this.checked; simpanOpsi(); tandaUi(); };
      tandaUi();
      $('#pi_gal').onchange = function () {
        var fs = Array.prototype.slice.call(this.files || []); this.value = '';
        fs.reduce(function (p, f) { return p.then(function () { return muatGambarBerkas(f).then(function (im) { return aturHalaman(keKanvas(im, 4000)); }); }); }, Promise.resolve());
      };
      $('#pi_hp').onchange = function () {
        var f = (this.files || [])[0]; this.value = ''; if (!f) return;
        muatGambarBerkas(f).then(function (im) {
          var cv = keKanvas(im, 4000), item = { asal: null, sudut: null, filter: filterBawaan, hasil: null, proses: true, mini: gambarMini(cv, 120) };
          halaman.push(item); daftarHalaman();
          setTimeout(function () { prosesHalaman(item, cv, null); daftarHalaman(); P.toast('Halaman ' + halaman.length + ' ditambahkan. Ketuk ✎ bila sudut perlu dibetulkan.'); }, 30);
        }, function (e) { P.toast(e.message, true); });
      };
      $('#pi_kamera').onclick = kameraDokumen;
      $('#pi_riw').onclick = function () { riwayat(false); };
      if ($('#pi_atur')) $('#pi_atur').onclick = function () { aturBukti('pindai'); };
      $('#pi_pdf').onclick = function () { buatHasil(s); };
      $('#pi_teks').onclick = function () { var h = halaman.filter(function (x) { return x.hasil; }); if (h.length) ambilTeks(h.map(function (x) { return x.hasil; }), 'Teks ' + h.length + ' halaman'); };
      daftarHalaman();
      kirimAntrean().then(function () { tulisAntre(); });
    }, function (e) { main.innerHTML = '<div class="pesan galat">' + esc(e.pesan || 'SIPINDAI tidak bisa dibuka.') + '</div>'; });
  }
  /** Cari sudut di resolusi ±900 px, luruskan sesuai resolusi pilihan, lalu saring. qAwal: sudut dari kamera langsung (cadangan). */
  function prosesHalaman(item, cv, qAwal) {
    var asal = keKanvas(cv, 4000), sk = asal.width / cv.width;
    var k2 = Math.min(1, 900 / Math.max(asal.width, asal.height)), kc = perkecil(asal, Math.round(asal.width * k2), Math.round(asal.height * k2)), d = deteksiDokumen(kc);
    var sudut = d.ok ? d.q.map(function (p) { return [p[0] / k2, p[1] / k2]; }) : qAwal ? qAwal.map(function (p) { return [p[0] * sk, p[1] * sk]; }) : sudutCadangan(asal);
    item.asal = asal; item.sudut = sudut; item.hasil = saring(luruskan(asal, sudut, pxMutu()), item.filter); item.proses = false;
  }
  function pxMutu() { return MUTU[(opsiP && opsiP.mutu) || 'TINGGI'].px; }
  /** Kamera dokumen: deteksi tepi langsung (±4×/detik), garis hijau saat stabil, jepret otomatis bila dokumen diam ±1 detik. */
  function kameraDokumen() {
    var oto = true, riwQ = [], tunggu = false, terakhirJepret = 0, q = null, ok = false, rasioV = 0;
    var kam = bukaKamera({
      judul: 'SIPINDAI', jeda: 220, resolusi: 3840, fotoPenuh: true,
      atasKanan: '<button class="kam-btn kam-oto nyala" id="kd_oto" aria-pressed="true">Otomatis</button><span class="kam-hitung" id="kd_n">' + halaman.length + '</span>',
      gambar: function (ov, video) {
        var vw = video.videoWidth, vh = video.videoHeight, k = Math.min(1, 420 / Math.max(vw, vh)); rasioV = vw / vh;
        var kecil = document.createElement('canvas'); kecil.width = Math.round(vw * k); kecil.height = Math.round(vh * k); kecil.getContext('2d').drawImage(video, 0, 0, kecil.width, kecil.height);
        var d = deteksiDokumen(kecil); ok = d.ok; q = d.ok ? d.q.map(function (p) { return [p[0] / kecil.width, p[1] / kecil.height]; }) : null;
        var c = ov.getContext('2d'), W = ov.width, H = ov.height; c.clearRect(0, 0, W, H);
        if (!q) { riwQ = []; tunggu = false; kam.pesan('Arahkan kamera ke dokumen · alas lebih gelap dari kertas'); return; }
        riwQ.push({ t: Date.now(), q: q }); riwQ = riwQ.filter(function (x) { return Date.now() - x.t < 1400; });
        var gerak = 0; riwQ.forEach(function (x) { x.q.forEach(function (p, i) { gerak = Math.max(gerak, Math.hypot(p[0] - q[i][0], p[1] - q[i][1])); }); });
        var diam = riwQ.length >= 4 && Date.now() - riwQ[0].t > 900 && gerak < 0.018;
        if (tunggu && gerak > 0.08) tunggu = false;     // dokumen diganti/digeser → boleh jepret otomatis lagi
        c.lineWidth = Math.max(3, W / 160); c.strokeStyle = diam ? '#22c55e' : '#f4b938'; c.fillStyle = diam ? 'rgba(34,197,94,.18)' : 'rgba(244,185,56,.14)';
        c.beginPath(); q.forEach(function (p, i) { i ? c.lineTo(p[0] * W, p[1] * H) : c.moveTo(p[0] * W, p[1] * H); }); c.closePath(); c.fill(); c.stroke();
        q.forEach(function (p) { c.beginPath(); c.arc(p[0] * W, p[1] * H, W / 70, 0, Math.PI * 2); c.fillStyle = c.strokeStyle; c.fill(); });
        kam.pesan(oto ? (tunggu ? 'Tersimpan. Ganti halaman berikutnya' : diam ? 'Tahan… memotret' : 'Tahan HP tetap diam') : 'Ketuk tombol untuk memotret');
        if (oto && diam && !tunggu && Date.now() - terakhirJepret > 1800) { tunggu = true; terakhirJepret = Date.now(); kam.jepret(); }
      },
      jepret: function (cv) {
        // sudut kamera langsung hanya dipakai sebagai cadangan bila bentuk foto sama dengan bingkai video
        var qAwal = q && Math.abs(cv.width / cv.height - rasioV) < 0.03 ? q.map(function (p) { return [p[0] * cv.width, p[1] * cv.height]; }) : null;
        var item = { asal: null, sudut: null, filter: filterBawaan, hasil: null, proses: true, mini: gambarMini(cv, 120) }; halaman.push(item);
        stripDok(kam); daftarHalaman();
        setTimeout(function () { prosesHalaman(item, cv, qAwal); stripDok(kam); daftarHalaman(); }, 30);
      },
      gagal: function (e) { P.toast((e && e.name === 'NotAllowedError' ? 'Izin kamera ditolak. ' : 'Kamera tidak bisa dibuka. ') + 'Pakai Kamera HP atau pilih foto dari galeri.', true); },
      tutup: function () { daftarHalaman(); }
    });
    $('#kd_oto', kam.root).onclick = function () { oto = !oto; this.classList.toggle('nyala', oto); this.setAttribute('aria-pressed', String(oto)); tunggu = false; };
    stripDok(kam);
  }
  function stripDok(kam) {
    if (!kam.strip) return;
    kam.strip.innerHTML = halaman.slice(-12).map(function (h) { return '<span class="kam-mini' + (h.proses ? ' st-proses' : ' st-ok') + '"><img alt="" src="' + (h.hasil ? gambarMini(h.hasil, 90) : h.mini) + '"></span>'; }).join('');
    var n = kam.root.querySelector('#kd_n'); if (n) n.textContent = halaman.length;
  }
  function daftarHalaman() {
    var el = $('#pi_hal'); if (!el) return;
    el.innerHTML = halaman.length ? halaman.map(function (h, i) {
      return '<div class="pi-kotak"><img alt="Halaman ' + (i + 1) + '" src="' + (h.hasil ? gambarMini(h.hasil, 360) : h.mini) + '"><div class="pi-ket"><b>' + (i + 1) + '</b> · ' + (h.proses ? 'memproses…' : esc(namaFilter(h.filter))) + '</div>' +
        '<div class="pi-tb"><button class="tombol-ikon" data-a="naik" data-i="' + i + '" aria-label="Naikkan">↑</button><button class="tombol-ikon" data-a="turun" data-i="' + i + '" aria-label="Turunkan">↓</button>' +
        '<button class="tombol-ikon" data-a="teks" data-i="' + i + '" aria-label="Ambil teks halaman ini" title="Ambil teks">T</button><button class="tombol-ikon" data-a="ubah" data-i="' + i + '" aria-label="Ubah sudut/filter">✎</button><button class="tombol-ikon" data-a="hapus" data-i="' + i + '" aria-label="Hapus">✕</button></div></div>';
    }).join('') : '<p class="mute">Belum ada halaman. Letakkan dokumen di alas yang lebih gelap supaya tepinya terdeteksi.</p>';
    $$('[data-a]', el).forEach(function (b) {
      b.onclick = function () {
        var i = Number(b.dataset.i), a = b.dataset.a; if (halaman[i] && halaman[i].proses) return;
        if (a === 'hapus') halaman.splice(i, 1);
        if (a === 'naik' && i > 0) halaman.splice(i - 1, 0, halaman.splice(i, 1)[0]);
        if (a === 'turun' && i < halaman.length - 1) halaman.splice(i + 1, 0, halaman.splice(i, 1)[0]);
        if (a === 'ubah') return aturHalaman(halaman[i].asal, i);
        if (a === 'teks') return ambilTeks([halaman[i].hasil], 'Teks halaman ' + (i + 1));
        daftarHalaman();
      };
    });
    var siapN = halaman.filter(function (h) { return !h.proses; }).length, t = $('#pi_pdf');
    if ($('#pi_teks')) $('#pi_teks').hidden = !siapN;
    if (t) {
      var fmt = opsiP ? opsiP.format : 'PDF', tanda = opsiP ? opsiP.tanda : true;
      t.disabled = !siapN || siapN < halaman.length;
      t.textContent = 'Buat ' + fmt + (tanda ? ' bertanda' : '') + (halaman.length ? ' (' + halaman.length + ' halaman' + (fmt !== 'PDF' && halaman.length > 1 ? (opsiP && opsiP.gabung ? ' → 1 gambar' : ' → ' + halaman.length + ' gambar') : '') + ')' : '');
    }
  }
  function namaFilter(k) { var f = FILTER.filter(function (x) { return x[0] === k; })[0]; return f ? f[1] : k; }

  /** 1.51: pindai teks (OCR) lewat Asisten AI portal — halaman dikirim satu per satu (diperkecil ±2000 px), gambar tidak disimpan. */
  function ambilTeks(kanvas, judul) {
    var lb = P.lembar({ judul: judul, isi: '<p class="mute kecil" id="ot_s">Membaca teks… (halaman 1/' + kanvas.length + ')</p><textarea id="ot_t" class="ot-teks" rows="14" placeholder="Teks muncul di sini"></textarea>' +
      '<div class="baris"><button class="btn utama" id="ot_salin" disabled>Salin</button><button class="btn" id="ot_bagi" disabled>Bagikan</button><button class="btn" id="ot_txt" disabled>Simpan .txt</button></div>' +
      '<p class="kecil mute">Dibaca oleh Asisten AI portal. Periksa kembali angka & nama penting sebelum dipakai.</p>' });
    var hasil = [], ta = $('#ot_t', lb.root), st = $('#ot_s', lb.root);
    var selesai = function () {
      st.textContent = 'Selesai · ' + kanvas.length + ' halaman. Teks bisa diedit sebelum disalin.';
      ['#ot_salin', '#ot_bagi', '#ot_txt'].forEach(function (id) { $(id, lb.root).disabled = false; });
    };
    kanvas.reduce(function (p, cv, i) {
      return p.then(function () {
        st.textContent = 'Membaca teks… (halaman ' + (i + 1) + '/' + kanvas.length + ')';
        var k = Math.min(1, 2000 / Math.max(cv.width, cv.height)), kc = k < 1 ? perkecil(cv, Math.round(cv.width * k), Math.round(cv.height * k)) : cv;
        return P.api('bukti', { aksi: 'teks', gambar: kc.toDataURL('image/jpeg', 0.85) }).then(function (r) {
          hasil.push((kanvas.length > 1 ? '— Halaman ' + (i + 1) + ' —\n' : '') + r.teks); ta.value = hasil.join('\n\n');
        });
      });
    }, Promise.resolve()).then(selesai, function (e) { st.innerHTML = '<span class="pesan galat">' + esc(e.pesan || e.message || 'Gagal membaca teks.') + '</span>'; if (hasil.length) selesai(); });
    $('#ot_salin', lb.root).onclick = function () {
      var t = ta.value; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { P.toast('Teks disalin.'); }, function () { ta.select(); document.execCommand('copy'); P.toast('Teks disalin.'); });
    };
    $('#ot_bagi', lb.root).onclick = function () { if (navigator.share) navigator.share({ text: ta.value }).catch(function () {}); else $('#ot_salin', lb.root).onclick(); };
    $('#ot_txt', lb.root).onclick = function () { A.unduhBlob('SIPINDAI-teks-' + waktuKini().iso.replace(/\D/g, '').slice(0, 12) + '.txt', new Blob([ta.value], { type: 'text/plain;charset=utf-8' })); };
  }

  /** Lembar pengatur: geser 4 sudut (dengan kaca pembesar) → luruskan → pilih filter → simpan halaman. */
  function aturHalaman(asal, indeks) {
    var sudut = indeks != null && halaman[indeks].sudut ? halaman[indeks].sudut.map(function (p) { return p.slice(); }) : autoSudut(asal);
    var filterKini = indeks != null ? halaman[indeks].filter : filterBawaan, lurus = null;
    var lb = P.lembar({ judul: indeks != null ? 'Ubah halaman ' + (indeks + 1) : 'Halaman baru', isi: '' });
    function langkahSudut() {
      lb.bd.innerHTML = '<p class="mute kecil" style="margin:0 0 6px">Geser titik ke empat sudut dokumen. Kaca pembesar muncul saat menggeser.</p><div class="pi-kanvas"><canvas id="pi_cv"></canvas></div>' +
        '<div class="baris"><button class="btn kecil" id="pi_oto">Deteksi ulang</button><button class="btn kecil" id="pi_full">Seluruh gambar</button><button class="btn kecil" id="pi_putar">Putar 90°</button></div>' +
        '<div class="baris"><button class="btn utama" id="pi_lurus">Luruskan</button></div>';
      var cv = $('#pi_cv', lb.root), lebar = Math.min(lb.bd.clientWidth || 340, 640), k = lebar / asal.width;
      cv.width = Math.round(asal.width * k); cv.height = Math.round(asal.height * k);
      var ctx = cv.getContext('2d'), seret = -1;
      function gambar() {
        ctx.drawImage(asal, 0, 0, cv.width, cv.height);
        ctx.fillStyle = 'rgba(30,64,175,.16)'; ctx.strokeStyle = '#f4b938'; ctx.lineWidth = 2;
        ctx.beginPath(); sudut.forEach(function (p, i) { var x = p[0] * k, y = p[1] * k; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill(); ctx.stroke();
        sudut.forEach(function (p, i) { ctx.beginPath(); ctx.arc(p[0] * k, p[1] * k, i === seret ? 6 : 10, 0, Math.PI * 2); ctx.fillStyle = i === seret ? 'rgba(244,185,56,.5)' : '#f4b938'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); });
        if (seret >= 0) { // kaca pembesar 4× di pojok yang jauh dari jari
          var p = sudut[seret], r = Math.min(70, cv.width / 5), zx = p[0] * k < cv.width / 2 ? cv.width - r - 8 : r + 8, zy = r + 8, z = 4;
          ctx.save(); ctx.beginPath(); ctx.arc(zx, zy, r, 0, Math.PI * 2); ctx.clip();
          var sw = (2 * r / z) / k; ctx.drawImage(asal, p[0] - sw / 2, p[1] - sw / 2, sw, sw, zx - r, zy - r, 2 * r, 2 * r);
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(zx - r, zy); ctx.lineTo(zx + r, zy); ctx.moveTo(zx, zy - r); ctx.lineTo(zx, zy + r); ctx.stroke();
          ctx.restore(); ctx.beginPath(); ctx.arc(zx, zy, r, 0, Math.PI * 2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
        }
      }
      function titik(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (cv.width / r.width) / k, (e.clientY - r.top) * (cv.height / r.height) / k]; }
      var awal = null;
      cv.addEventListener('pointerdown', function (e) {
        var t = titik(e), best = -1, bd = Infinity;
        sudut.forEach(function (p, i) { var d = Math.hypot(p[0] - t[0], p[1] - t[1]); if (d < bd) { bd = d; best = i; } });
        if (bd * k < 56) { seret = best; awal = { t: t, p: sudut[best].slice() }; cv.setPointerCapture(e.pointerId); e.preventDefault(); gambar(); }
      });
      cv.addEventListener('pointermove', function (e) { // geser relatif (titik tidak melompat ke bawah jari) supaya presisi
        if (seret < 0) return; var t = titik(e);
        sudut[seret] = [Math.max(0, Math.min(asal.width, awal.p[0] + t[0] - awal.t[0])), Math.max(0, Math.min(asal.height, awal.p[1] + t[1] - awal.t[1]))]; gambar(); e.preventDefault();
      });
      var lepas = function () { seret = -1; gambar(); }; cv.addEventListener('pointerup', lepas); cv.addEventListener('pointercancel', lepas);
      cv.style.touchAction = 'none';
      gambar();
      $('#pi_oto', lb.root).onclick = function () { sudut = autoSudut(asal); gambar(); };
      $('#pi_full', lb.root).onclick = function () { sudut = [[0, 0], [asal.width, 0], [asal.width, asal.height], [0, asal.height]]; gambar(); };
      $('#pi_putar', lb.root).onclick = function () { asal = putar90(asal); sudut = autoSudut(asal); langkahSudut(); };
      $('#pi_lurus', lb.root).onclick = function () { lurus = luruskan(asal, sudut, pxMutu()); langkahFilter(); };
    }
    function langkahFilter() {
      lb.bd.innerHTML = '<div class="pi-filter">' + FILTER.map(function (f) { return '<button class="btn kecil' + (f[0] === filterKini ? ' utama' : '') + '" data-f="' + f[0] + '">' + esc(f[1]) + '</button>'; }).join('') + '</div>' +
        '<div class="pi-kanvas"><canvas id="pi_pv"></canvas></div><p class="mute kecil" id="pi_fket"></p>' +
        '<div class="baris"><button class="btn" id="pi_balik">Atur sudut</button><button class="btn utama" id="pi_simpan">Simpan halaman</button></div>';
      var hasilF = null;
      function terapkan() {
        var pv = $('#pi_pv', lb.root); $('#pi_fket', lb.root).textContent = filterKini === 'TINTA' ? 'Menghapus tulisan/coretan berwarna (biru, merah, ungu, hijau). Tinta hitam tidak bisa dibedakan dari cetakan.' : filterKini === 'HP' ? 'Paling tajam untuk teks dan paling kecil ukurannya.' : '';
        setTimeout(function () {
          hasilF = saring(lurus, filterKini);
          var lb2 = Math.min(lb.bd.clientWidth || 340, 640), k = lb2 / hasilF.width; pv.width = Math.round(hasilF.width * k); pv.height = Math.round(hasilF.height * k);
          var x = pv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(hasilF, 0, 0, pv.width, pv.height);
        }, 20);
      }
      $$('[data-f]', lb.root).forEach(function (b) { b.onclick = function () { filterKini = b.dataset.f; $$('[data-f]', lb.root).forEach(function (z) { z.classList.toggle('utama', z === b); }); terapkan(); }; });
      $('#pi_balik', lb.root).onclick = langkahSudut;
      $('#pi_simpan', lb.root).onclick = function () {
        if (!hasilF) return;
        var h = { asal: asal, sudut: sudut, filter: filterKini, hasil: hasilF };
        if (indeks != null) halaman[indeks] = h; else halaman.push(h);
        lb.tutup(); daftarHalaman();
      };
      terapkan();
    }
    langkahSudut();
  }
  function putar90(src) { var c = document.createElement('canvas'); c.width = src.height; c.height = src.width; var x = c.getContext('2d'); x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(src, 0, 0); return c; }
  function sudutCadangan(src) { var W = src.width, H = src.height; return [[W * 0.04, H * 0.04], [W * 0.96, H * 0.04], [W * 0.96, H * 0.96], [W * 0.04, H * 0.96]]; }
  function autoSudut(src) {
    var k = Math.min(1, 900 / Math.max(src.width, src.height)), kc = k < 1 ? perkecil(src, Math.round(src.width * k), Math.round(src.height * k)) : src, d = deteksiDokumen(kc);
    return d.ok ? d.q.map(function (p) { return [p[0] / k, p[1] / k]; }) : sudutCadangan(src);
  }

  /** Deteksi dokumen (1.50.2): beberapa calon topeng — "keputihan" min(R,G,B) (kertas putih vs meja kayu/berwarna) dan
   *  kecerahan biasa — masing-masing diambang Otsu, lalu tiap wilayah terang besar diuji: selubung cembung → segi empat terluas.
   *  Dipilih calon yang paling berbentuk segi empat, paling sedikit menempel tepi gambar, dan cukup besar. */
  function deteksiDokumen(src) {
    var w = src.width, h = src.height, n = w * h, d = src.getContext('2d').getImageData(0, 0, w, h).data, i;
    var mn0 = new Float32Array(n), lu0 = new Float32Array(n);
    for (i = 0; i < n; i++) { var r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; mn0[i] = Math.min(r, g, b); lu0[i] = r * 0.299 + g * 0.587 + b * 0.114; }
    function ratakan(a) { // rata-rata 3×3
      var o = new Uint8Array(n);
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var s = 0, c = 0; for (var dy = -1; dy <= 1; dy++) { var yy = y + dy; if (yy < 0 || yy >= h) continue; for (var dx = -1; dx <= 1; dx++) { var xx = x + dx; if (xx < 0 || xx >= w) continue; s += a[yy * w + xx]; c++; } }
        o[y * w + x] = (s / c) | 0;
      }
      return o;
    }
    function otsu(g) {
      var hist = new Array(256).fill(0), t, tot = 0, sB = 0, wB = 0, maks = 0, amb = 128;
      for (i = 0; i < n; i++) hist[g[i]]++;
      for (t = 0; t < 256; t++) tot += t * hist[t];
      for (t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; var wF = n - wB; if (!wF) break; sB += t * hist[t]; var mB = sB / wB, mF = (tot - sB) / wF, bb = wB * wF * (mB - mF) * (mB - mF); if (bb > maks) { maks = bb; amb = t; } }
      return amb;
    }
    var silang = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); };
    var luasQ = function (a, b, c, e) { return Math.abs((a[0] * b[1] - b[0] * a[1]) + (b[0] * c[1] - c[0] * b[1]) + (c[0] * e[1] - e[0] * c[1]) + (e[0] * a[1] - a[0] * e[1])) / 2; };
    function segiEmpat(lab, id, luasW) {
      var tepi = [], sentuh = 0;
      for (var y = 0; y < h; y++) { var kiri = -1, kanan = -1; for (var x = 0; x < w; x++) if (lab[y * w + x] === id) { if (kiri < 0) kiri = x; kanan = x; }
        if (kiri >= 0) { tepi.push([kiri, y]); if (kanan !== kiri) tepi.push([kanan + 1, y]); if (kiri <= 1 || kanan >= w - 2 || y <= 1 || y >= h - 2) sentuh++; } }
      tepi.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      var bawah = [], atas = [], k;
      tepi.forEach(function (p) { while (bawah.length >= 2 && silang(bawah[bawah.length - 2], bawah[bawah.length - 1], p) <= 0) bawah.pop(); bawah.push(p); });
      for (k = tepi.length - 1; k >= 0; k--) { var p2 = tepi[k]; while (atas.length >= 2 && silang(atas[atas.length - 2], atas[atas.length - 1], p2) <= 0) atas.pop(); atas.push(p2); }
      var hull = bawah.slice(0, -1).concat(atas.slice(0, -1)), m = hull.length;
      if (m < 4) return null;
      var ix = [0, 0, 0, 0], f = [function (p) { return -(p[0] + p[1]); }, function (p) { return p[0] - p[1]; }, function (p) { return p[0] + p[1]; }, function (p) { return p[1] - p[0]; }];
      for (var j = 0; j < 4; j++) { var bb = -Infinity; for (k = 0; k < m; k++) { var fv = f[j](hull[k]); if (fv > bb) { bb = fv; ix[j] = k; } } }
      var L = luasQ(hull[ix[0]], hull[ix[1]], hull[ix[2]], hull[ix[3]]);
      for (var ulang = 0; ulang < 30; ulang++) {
        var baik = false;
        for (j = 0; j < 4; j++) for (k = 0; k < m; k++) {
          var coba = ix.slice(); coba[j] = k; if (new Set(coba).size < 4) continue;
          var l2 = luasQ(hull[coba[0]], hull[coba[1]], hull[coba[2]], hull[coba[3]]);
          if (l2 > L + 0.5) { var urut = coba.slice().sort(function (a, b) { return a - b; }), mulai = urut.indexOf(coba[0]);
            if ([0, 1, 2, 3].every(function (z) { return coba[z] === urut[(mulai + z) % 4]; })) { ix = coba; L = l2; baik = true; } }
        }
        if (!baik) break;
      }
      return { q: ix.map(function (z) { return hull[z].slice(); }), L: L, rasio: L / luasW, sentuh: sentuh / h };
    }
    var calon = [];
    [ratakan(mn0), ratakan(lu0)].forEach(function (g, ke) {
      var amb = otsu(g), lab = new Int32Array(n), tumpuk = new Int32Array(n), id = 0, luas = [];
      for (i = 0; i < n; i++) {
        if (lab[i] || g[i] <= amb) continue;
        id++; var sp = 0, l = 0; tumpuk[sp++] = i; lab[i] = id;
        while (sp) { var p = tumpuk[--sp]; l++; var px = p % w, py = (p / w) | 0;
          if (px > 0 && !lab[p - 1] && g[p - 1] > amb) { lab[p - 1] = id; tumpuk[sp++] = p - 1; }
          if (px < w - 1 && !lab[p + 1] && g[p + 1] > amb) { lab[p + 1] = id; tumpuk[sp++] = p + 1; }
          if (py > 0 && !lab[p - w] && g[p - w] > amb) { lab[p - w] = id; tumpuk[sp++] = p - w; }
          if (py < h - 1 && !lab[p + w] && g[p + w] > amb) { lab[p + w] = id; tumpuk[sp++] = p + w; } }
        luas.push([id, l]);
      }
      luas.sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3).forEach(function (z) {
        if (z[1] < n * 0.08 || z[1] > n * 0.96) return;
        var s = segiEmpat(lab, z[0], z[1]); if (!s) return;
        // nilai: bentuk segi empat (rasio≈1), tidak menempel tepi gambar, cukup besar; topeng "keputihan" sedikit diutamakan
        s.nilai = (1 - Math.min(1, Math.abs(1 - s.rasio) * 5)) - s.sentuh * 0.8 + Math.min(0.3, z[1] / n) + (ke === 0 ? 0.05 : 0);
        s.luas = z[1]; calon.push(s);
      });
    });
    if (!calon.length) return { ok: false, q: null, skor: 0 };
    calon.sort(function (a, b) { return b.nilai - a.nilai; });
    var t = calon[0];
    return { ok: t.rasio > 0.88 && t.rasio < 1.1 && t.L > n * 0.08 && t.sentuh < 0.5, q: t.q, skor: t.rasio, sentuh: t.sentuh };
  }
  /** Homografi: titik tujuan (persegi) → titik asal (segi empat). */
  function homografi(dst, src) {
    var M = [], v = [];
    for (var i = 0; i < 4; i++) {
      var x = dst[i][0], y = dst[i][1], X = src[i][0], Y = src[i][1];
      M.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); v.push(X);
      M.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); v.push(Y);
    }
    for (var c = 0; c < 8; c++) { // eliminasi Gauss dengan pivot
      var p = c; for (var r = c + 1; r < 8; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      var tm = M[c]; M[c] = M[p]; M[p] = tm; var tv = v[c]; v[c] = v[p]; v[p] = tv;
      for (r = 0; r < 8; r++) { if (r === c) continue; var f = M[r][c] / M[c][c]; if (!f) continue; for (var k = c; k < 8; k++) M[r][k] -= f * M[c][k]; v[r] -= f * v[c]; }
    }
    return v.map(function (z, i) { return z / M[i][i]; });
  }
  function luruskan(src, q, maks) {
    var d = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    var w = Math.max(d(q[0], q[1]), d(q[3], q[2])), h = Math.max(d(q[0], q[3]), d(q[1], q[2])), sk = Math.min(1.5, maks / Math.max(w, h));
    w = Math.max(50, Math.round(w * sk)); h = Math.max(50, Math.round(h * sk));
    var Hm = homografi([[0, 0], [w, 0], [w, h], [0, h]], q);
    var sd = src.getContext('2d').getImageData(0, 0, src.width, src.height).data, SW = src.width, SH = src.height;
    var out = document.createElement('canvas'); out.width = w; out.height = h;
    var oc = out.getContext('2d'), od = oc.createImageData(w, h), o = od.data;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var z = Hm[6] * x + Hm[7] * y + 1, sx = (Hm[0] * x + Hm[1] * y + Hm[2]) / z, sy = (Hm[3] * x + Hm[4] * y + Hm[5]) / z;
      var x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0, j = (y * w + x) * 4;
      if (x0 < 0 || y0 < 0 || x0 >= SW - 1 || y0 >= SH - 1) { o[j] = o[j + 1] = o[j + 2] = 255; o[j + 3] = 255; continue; }
      var i00 = (y0 * SW + x0) * 4, i10 = i00 + 4, i01 = i00 + SW * 4, i11 = i01 + 4;
      for (var c = 0; c < 3; c++) o[j + c] = (sd[i00 + c] * (1 - fx) + sd[i10 + c] * fx) * (1 - fy) + (sd[i01 + c] * (1 - fx) + sd[i11 + c] * fx) * fy;
      o[j + 3] = 255;
    }
    oc.putImageData(od, 0, 0); return out;
  }

  /** Pertajam (unsharp mask): tepi tulisan diperkuat — rata-rata kotak (2r+1)² dikurangkan dari piksel. */
  function tajamkan(d, w, h, kuat, r) {
    var n = w * h, tmp = new Float32Array(n), blur = new Float32Array(n), c, x, y, s, a, b;
    for (c = 0; c < 3; c++) {
      for (y = 0; y < h; y++) { // horizontal
        var o = y * w; s = 0;
        for (x = -r; x <= r; x++) s += d[(o + Math.min(w - 1, Math.max(0, x))) * 4 + c];
        for (x = 0; x < w; x++) { tmp[o + x] = s; a = Math.max(0, x - r); b = Math.min(w - 1, x + r + 1); s += d[(o + b) * 4 + c] - d[(o + a) * 4 + c]; }
      }
      var k = 1 / ((2 * r + 1) * (2 * r + 1));
      for (x = 0; x < w; x++) { // vertikal
        s = 0; for (y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (y = 0; y < h; y++) { blur[y * w + x] = s * k; a = Math.max(0, y - r); b = Math.min(h - 1, y + r + 1); s += tmp[b * w + x] - tmp[a * w + x]; }
      }
      for (var i = 0; i < n; i++) { var v = d[i * 4 + c]; d[i * 4 + c] = v + kuat * (v - blur[i]); }
    }
  }
  /** Filter: ASLI, TINGKAT (ratakan bayangan, putihkan kertas, pertegas & pertajam tulisan), ABU, HP (ambang adaptif Bradley), TINTA (hapus tinta berwarna). */
  function saring(src, jenis) {
    var w = src.width, h = src.height, out = document.createElement('canvas'); out.width = w; out.height = h;
    var oc = out.getContext('2d'); oc.drawImage(src, 0, 0);
    var img = oc.getImageData(0, 0, w, h), d = img.data, n = w * h, i, c, rT = Math.max(1, Math.round(Math.max(w, h) / 1400));
    if (jenis === 'ASLI') { tajamkan(d, w, h, 0.45, rT); oc.putImageData(img, 0, 0); return out; }   // 1.50.4: asli tetap sedikit dipertajam
    // latar (bayangan & warna kertas) dari gambar yang diperkecil lalu diperbesar → dibagi supaya kertas jadi putih rata
    var kecil = perkecil(src, Math.max(4, Math.round(w / 40)), Math.max(4, Math.round(h / 40)));
    var bgc = document.createElement('canvas'); bgc.width = w; bgc.height = h; var bx = bgc.getContext('2d'); bx.imageSmoothingQuality = 'high'; bx.drawImage(kecil, 0, 0, w, h);
    var bg = bx.getImageData(0, 0, w, h).data;
    for (i = 0; i < n * 4; i += 4) for (c = 0; c < 3; c++) d[i + c] = Math.min(255, d[i + c] * 255 / Math.max(40, bg[i + c] * 1.02));
    tajamkan(d, w, h, jenis === 'HP' ? 0.6 : 0.9, rT);
    if (jenis === 'TINTA') {
      for (i = 0; i < n * 4; i += 4) {
        var r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0;
        if (s > 0.28 && mx > 0.22 && (mx - mn) > 0.16) { d[i] = d[i + 1] = d[i + 2] = 255; }  // piksel berwarna (bukan hitam/abu) = tinta pulpen warna
      }
    }
    if (jenis === 'ABU' || jenis === 'HP') {
      var gr = new Uint8ClampedArray(n);
      for (i = 0; i < n; i++) gr[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
      if (jenis === 'HP') {
        var ii = new Float64Array((w + 1) * (h + 1)), s2 = Math.max(8, Math.round(w / 14)) >> 1, T = 0.13;
        for (var y = 1; y <= h; y++) { var rs = 0; for (var x = 1; x <= w; x++) { rs += gr[(y - 1) * w + x - 1]; ii[y * (w + 1) + x] = ii[(y - 1) * (w + 1) + x] + rs; } }
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
          var x1 = Math.max(0, x - s2), x2 = Math.min(w - 1, x + s2), y1 = Math.max(0, y - s2), y2 = Math.min(h - 1, y + s2), cnt = (x2 - x1 + 1) * (y2 - y1 + 1);
          var sum = ii[(y2 + 1) * (w + 1) + x2 + 1] - ii[y1 * (w + 1) + x2 + 1] - ii[(y2 + 1) * (w + 1) + x1] + ii[y1 * (w + 1) + x1];
          var v = gr[y * w + x] * cnt < sum * (1 - T) ? 0 : 255, j = (y * w + x) * 4; d[j] = d[j + 1] = d[j + 2] = v;
        }
      } else { var ku = kurvaDari(d, n); for (i = 0; i < n; i++) { var q = ku[gr[i]]; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = q; } }
    } else { // TINGKAT / TINTA: kertas putih bersih, tulisan lebih hitam (kurva), warna stempel tetap
      var kv = kurvaDari(d, n); for (i = 0; i < n * 4; i += 4) for (c = 0; c < 3; c++) d[i + c] = kv[d[i + c]];
    }
    oc.putImageData(img, 0, 0); return out;
  }
  /** Kurva tingkatkan (menyesuaikan gambar): ≥ 232 jadi putih; tinta tergelap (persentil 1,5%) ditarik ke hitam —
   *  foto yang agak buram/pucat jadi tegas, dokumen yang sudah tajam hampir tidak berubah. */
  function kurvaDari(d, n) {
    var hist = new Uint32Array(256), i, langkah = Math.max(1, Math.floor(n / 250000));
    for (i = 0; i < n; i += langkah) { var j = i * 4, l = (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0; hist[l < 0 ? 0 : l > 255 ? 255 : l]++; }
    var tot = 0; for (i = 0; i < 256; i++) tot += hist[i];
    var kum = 0, p = 0; for (i = 0; i < 256; i++) { kum += hist[i]; if (kum >= tot * 0.015) { p = i; break; } }
    var lo = Math.min(170, Math.max(0, p - 25)), t = new Uint8ClampedArray(256);
    for (var v = 0; v < 256; v++) t[v] = v >= 232 ? 255 : v <= lo ? 0 : Math.round(255 * Math.pow((v - lo) / (232 - lo), 1.35));
    return t;
  }

  /** Ukuran halaman (mm) untuk kertas & gambar. */
  function ukuranHalaman(h, uk, kakiMm, margMm) {
    var wmm = uk === 'F4' ? 215 : 210, hmm = uk === 'F4' ? 330 : 297;
    if (uk === 'SESUAI') hmm = Math.round((wmm - margMm * 2) * h.height / h.width) + kakiMm + margMm * 2;
    return [wmm, hmm];
  }
  /** Halaman tanpa tanda: Sesuai gambar = gambar apa adanya; A4/F4 = gambar di tengah kertas putih. */
  function susunPolos(h, m) {
    if (m.ukuran === 'SESUAI') return h;
    var s = m.s, marg = 5, uk = ukuranHalaman(h, m.ukuran, 0, marg), cv = document.createElement('canvas'); cv.width = Math.round(uk[0] * s); cv.height = Math.round(uk[1] * s);
    var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
    var aw = (uk[0] - marg * 2) * s, ah = (uk[1] - marg * 2) * s, k = Math.min(aw / h.width, ah / h.height), dw = h.width * k, dh = h.height * k;
    c.imageSmoothingQuality = 'high'; c.drawImage(h, marg * s + (aw - dw) / 2, marg * s + (ah - dh) / 2, dw, dh);
    return cv;
  }
  /** Susun halaman bertanda: gambar dokumen + kaki (SIPINDAI, merek, pengambil, waktu, kode, hal, QR). */
  function susunHalaman(h, i, n, m, qr, logo) {
    var s = m.s, kaki = 15, marg = 7, uk = ukuranHalaman(h, m.ukuran, kaki + 3, marg), wmm = uk[0], hmm = uk[1];
    var cv = document.createElement('canvas'); cv.width = Math.round(wmm * s); cv.height = Math.round(hmm * s);
    var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
    var aw = (wmm - marg * 2) * s, ah = (hmm - marg - kaki - 3) * s, k = Math.min(aw / h.width, ah / h.height), dw = h.width * k, dh = h.height * k;
    c.imageSmoothingQuality = 'high'; c.drawImage(h, marg * s + (aw - dw) / 2, marg * s + (ah - dh) / 2, dw, dh);
    var y0 = (hmm - kaki) * s;
    c.fillStyle = '#e5e7eb'; c.fillRect(marg * s, y0, (wmm - marg * 2) * s, 0.4 * s);
    var qrUk = 11 * s, xq = (wmm - marg) * s - qrUk;
    c.imageSmoothingEnabled = false; c.drawImage(qr, xq, y0 + 2 * s, qrUk, qrUk); c.imageSmoothingEnabled = true;
    var x = marg * s; if (logo) { var lh = 8 * s, lw = lh * (logo.naturalWidth / logo.naturalHeight || 1); c.drawImage(logo, x, y0 + 3 * s, lw, lh); x += lw + 2.5 * s; }
    c.fillStyle = '#111827'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    huruf(c, 800, 2.9 * s); c.fillText('Dipindai dengan SIPINDAI · ' + m.merk, x, y0 + 5.2 * s);
    huruf(c, 500, 2.5 * s); c.fillStyle = '#374151';
    c.fillText((m.siapa) + ' · ' + m.waktu.hari + ', ' + m.waktu.tgl + ' ' + m.waktu.jam + ' WIB' + (m.waktu.sumber === 'HP' ? ' (waktu HP)' : ''), x, y0 + 8.6 * s);
    huruf(c, 700, 2.5 * s); c.fillStyle = '#111827';
    c.fillText('Kode keaslian ' + m.kode + ' · Halaman ' + (i + 1) + '/' + n + ' · cek: ' + urlCek('').replace(/^https?:\/\//, ''), x, y0 + 12 * s);
    return cv;
  }
  /** 1.50.4: hasil PDF / JPG / PNG, dengan atau tanpa tanda keaslian. Tanpa tanda = tidak didaftarkan (tidak ada kode). */
  function buatHasil(s) {
    if (!halaman.length) return;
    var fmt = opsiP.format, tanda = opsiP.tanda, mt = MUTU[opsiP.mutu] || MUTU.TINGGI;
    var el = $('#pi_hasil'); el.innerHTML = '<div class="kartu"><div class="kerangka"></div><p class="mute">Menyusun ' + fmt + '…</p></div>';
    var kode = tanda ? kodeBaru() : '', w = waktuKini(), judul = $('#pi_judul').value.trim(), kat = $('#pi_kat').value, cat = $('#pi_cat').value.trim();
    var m = { kode: kode, waktu: w, merk: s.merk, ukuran: opsiP.kertas, s: mt.s, siapa: (s.saya.panggilan || s.saya.nama || '-') + (s.saya.divisi ? ' · ' + s.saya.divisi : '') };
    var dasar = (judul ? judul.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 40) : 'SIPINDAI') + (kode ? '-' + kode : '-' + w.iso.slice(0, 10) + '-' + w.iso.slice(11, 16).replace(':', ''));
    Promise.all([tanda ? qrKanvas(urlCek(kode)) : null, tanda ? muatGambarUrl(s.logo) : null, document.fonts ? document.fonts.ready : null]).then(function (a) {
      var kan = halaman.map(function (h, i) { return tanda ? susunHalaman(h.hasil, i, halaman.length, m, a[0], a[1]) : susunPolos(h.hasil, m); });
      var nHal = kan.length;
      if (fmt !== 'PDF' && opsiP.gabung && kan.length > 1) kan = [gabungGambar(kan)];   // 1.50.4: semua halaman jadi satu gambar panjang
      var mime = fmt === 'PNG' ? 'image/png' : 'image/jpeg';
      return Promise.all(kan.map(function (cv) { return keBlob(cv, mime, mt.q); })).then(function (blobs) {
        var berkas;
        if (fmt === 'PDF') {
          return Promise.all(blobs.map(function (b, i) { return b.arrayBuffer().then(function (ab) { return { data: new Uint8Array(ab), wpx: kan[i].width, hpx: kan[i].height, wmm: kan[i].width / mt.s, hmm: kan[i].height / mt.s }; }); }))
            .then(function (hs) { return [{ nama: dasar + '.pdf', blob: P.kartuAlat.pdfDari(hs) }]; });
        }
        berkas = blobs.map(function (b, i) { return { nama: dasar + (blobs.length > 1 ? '-hal' + (i + 1) : '') + '.' + fmt.toLowerCase(), blob: b }; });
        return berkas;
      }).then(function (berkas) {
        var total = berkas.reduce(function (t, b) { return t + b.blob.size; }, 0);
        var daftarkan = !tanda ? Promise.resolve(null) : Promise.all(berkas.map(function (b) { return sha256Hex(b.blob); })).then(function (shas) {
          return daftar({ kode: kode, jenis: 'DOKUMEN', kategori: kat, judul: judul, catatan: cat, waktu: w.iso, waktu_sumber: w.sumber, lat: lok.lat, lng: lok.lng, akurasi: lok.akurasi, alamat: lok.alamat, wilayah: lok.wilayah,
            halaman: nHal, sha256: shas.join(','), dhash: kan.map(dhash).join(','), ukuran: total });
        });
        return daftarkan.then(function (d) {
          var st = !tanda ? '<span class="lencana">Tanpa tanda</span>' : d.ok ? '<span class="lencana hijau">Terdaftar · ' + esc(kode) + '</span>' : d.antre ? '<span class="lencana kuning">Menunggu internet · ' + esc(kode) + '</span>' : '<span class="lencana merah">Gagal didaftarkan</span>';
          var banyak = berkas.length > 1;
          el.innerHTML = '<div class="kartu"><div class="antara"><b>' + esc(judul || 'Dokumen') + ' · ' + nHal + ' halaman · ' + fmt + (fmt !== 'PDF' && nHal > 1 ? (kan.length === 1 ? ' (1 gambar)' : ' (' + kan.length + ' gambar)') : '') + ' · ' + (total > 1048576 ? (total / 1048576).toFixed(1) + ' MB' : Math.round(total / 1024) + ' KB') + '</b>' + st + '</div>' + (d && d.galat ? '<p class="pesan galat">' + esc(d.galat.pesan || '') + '</p>' : '') +
            '<img class="bk-pratinjau" alt="Halaman pertama" src="' + gambarMini(kan[0], 720) + '">' +
            '<div class="baris"><button class="btn utama" id="pi_bagi">Bagikan' + (banyak ? ' ' + berkas.length + ' gambar' : '') + '</button><button class="btn" id="pi_unduh">Unduh' + (banyak ? ' semua' : '') + '</button>' +
            (tanda ? '<a class="btn" href="#/bukti/' + esc(kode) + '">Cek keaslian</a>' : '') + '</div></div>';
          $('#pi_unduh').onclick = function () { berkas.forEach(function (b, i) { setTimeout(function () { A.unduhBlob(b.nama, b.blob); }, i * 400); }); };
          $('#pi_bagi').onclick = function () { bagikanBanyak(berkas, (judul || kat) + (tanda ? '\nKode keaslian ' + kode + ' — ' + urlCek(kode) : '')); };
          tulisAntre();
        });
      });
    }).catch(function (e) { el.innerHTML = '<div class="pesan galat">' + esc(e.message || e.pesan || 'Hasil gagal dibuat.') + '</div>'; });
  }
  /** Susun halaman ke bawah jadi satu gambar (jarak abu-abu tipis). Luas dibatasi ±16 juta piksel supaya aman di iPhone. */
  function gabungGambar(kan) {
    var lebar = Math.max.apply(null, kan.map(function (c) { return c.width; })), jarak = Math.round(lebar * 0.012);
    var tinggi = kan.reduce(function (t, c) { return t + Math.round(c.height * lebar / c.width); }, 0) + jarak * (kan.length - 1);
    var k = Math.min(1, Math.sqrt(16000000 / (lebar * tinggi)));
    var out = document.createElement('canvas'); out.width = Math.round(lebar * k); out.height = Math.round(tinggi * k);
    var c = out.getContext('2d'); c.fillStyle = '#d1d5db'; c.fillRect(0, 0, out.width, out.height); c.imageSmoothingQuality = 'high';
    var y = 0; kan.forEach(function (cv) { var h = Math.round(cv.height * lebar / cv.width * k); c.drawImage(cv, 0, Math.round(y), out.width, h); y += h + jarak * k; });
    return out;
  }
  function bagikanBanyak(berkas, teks) {
    var fs = berkas.map(function (b) { return new File([b.blob], b.nama, { type: b.blob.type }); });
    if (navigator.canShare && navigator.canShare({ files: fs })) navigator.share({ files: fs, text: teks }).catch(function () {});
    else { berkas.forEach(function (b, i) { setTimeout(function () { A.unduhBlob(b.nama, b.blob); }, i * 400); }); P.toast('Berkas diunduh. Bagikan dari galeri/berkas HP.'); }
  }

  /** 1.50.4: lembar Atur (Admin) — semua pengaturan SIFOTO & SIPINDAI di satu tempat. */
  function aturBukti(fokus) {
    var s = siap || {}, v = s.atur || {};
    var pil = function (k, label, daftar, ket) { return '<label class="f"><span>' + esc(label) + '</span>' + pilihan('ab_' + k, daftar, String(v[k] || '').toUpperCase() || daftar[0][0]) + (ket ? '<small class="mute">' + esc(ket) + '</small>' : '') + '</label>'; };
    var tks = function (k, label, ph, ket) { return '<label class="f"><span>' + esc(label) + '</span><input id="ab_' + k + '" value="' + esc(v[k] || '') + '" placeholder="' + esc(ph || '') + '">' + (ket ? '<small class="mute">' + esc(ket) + '</small>' : '') + '</label>'; };
    var YT = [['YA', 'Ya'], ['TIDAK', 'Tidak']];
    var lb = P.lembar({ judul: 'Atur SIFOTO & SIPINDAI', isi:
      '<h3 class="ab-h" id="ab_umum">Umum (foto & dokumen)</h3>' +
      pil('BUKTI_AKTIF', 'Aktifkan SIFOTO & SIPINDAI', YT) +
      tks('BUKTI_MERK', 'Teks merek pada tanda', s.merk || 'nama SPPG', 'Kosong = nama SPPG.') +
      pil('BUKTI_LOGO', 'Logo SPPG pada tanda', [['YA', 'Tampilkan logo'], ['TIDAK', 'Teks merek saja']]) +
      tks('BUKTI_KATEGORI', 'Jenis foto/dokumen (pisahkan koma)', 'Barang masuk,Kendala,…') +
      tks('BUKTI_PERAN', 'Peran yang boleh memakai', 'kosong = semua akun aktif', 'Kode peran dipisah koma, mis. ADMIN,KEPALA,RELAWAN.') +
      '<h3 class="ab-h" id="ab_foto">SIFOTO · foto bukti</h3>' +
      pil('BUKTI_GAYA', 'Gaya pita tanda', [['GELAP', 'Gelap transparan'], ['TERANG', 'Putih']]) +
      pil('BUKTI_ALAMAT', 'Alamat pada tanda', [['LENGKAP', 'Lengkap'], ['WILAYAH', 'Desa/kecamatan saja'], ['TIDAK', 'Tidak ditampilkan']]) +
      pil('BUKTI_SIMPAN_OTOMATIS', 'Simpan setiap foto ke HP', [['TIDAK', 'Tidak — kumpulkan dulu, lalu Bagikan/Simpan semua'], ['YA', 'Ya — langsung unduh setiap jepret']]) +
      '<h3 class="ab-h" id="ab_pindai">SIPINDAI · pindai dokumen</h3>' +
      pil('BUKTI_PINDAI_TANDA', 'Tanda keaslian pada hasil', [['PILIH_YA', 'Bisa dipilih pengguna · bawaan pakai tanda'], ['PILIH_TIDAK', 'Bisa dipilih pengguna · bawaan tanpa tanda'], ['SELALU', 'Selalu pakai tanda'], ['TIDAK', 'Tidak pernah pakai tanda']], 'Tanpa tanda = hasil pindai biasa tanpa kode, tidak tercatat dan tidak bisa dicek keasliannya.') +
      pil('BUKTI_PINDAI_FORMAT', 'Format hasil bawaan', FORMAT, 'Pengguna tetap bisa memilih PDF, JPG, atau PNG.') +
      pil('BUKTI_PINDAI_MUTU', 'Resolusi hasil', [['TINGGI', MUTU.TINGGI.nama + ' · disarankan'], ['STANDAR', MUTU.STANDAR.nama + ' · berkas kecil'], ['SANGAT_TINGGI', MUTU.SANGAT_TINGGI.nama + ' · berkas besar']]) +
      pil('BUKTI_PINDAI_FILTER', 'Filter bawaan', FILTER) +
      pil('BUKTI_PINDAI_KERTAS', 'Ukuran kertas bawaan', KERTAS) +
      '<p class="kecil"><a href="#/pengaturan/lanjutan" id="ab_semua">Buka di Semua pengaturan</a></p>',
      tombol: [{ label: 'Batal', klik: function (l) { l.tutup(); } }, { label: 'Simpan', kelas: 'utama', klik: function (l, b) {
        var nilai = {};
        $$('[id^="ab_BUKTI_"]', l.root).forEach(function (x) { nilai[x.id.slice(3)] = x.value.trim(); });
        P.api('pengaturanSimpan', { nilai: nilai }).then(function () {
          l.tutup(); P.toast('Pengaturan SIFOTO & SIPINDAI tersimpan.');
          siap = null; try { localStorage.removeItem('pindaiOpsi'); } catch (e) {}
          var mn = document.querySelector('main'); if (mn && /#\/sipindai/.test(location.hash)) vSipindai(mn); else if (mn && /#\/sifoto/.test(location.hash)) vSifoto(mn);
        }, P.galat);
      } }] });
    var ab = $('#ab_semua', lb.root); if (ab) ab.onclick = function () { try { sessionStorage.setItem('plCari', 'SIFOTO'); } catch (e) {} lb.tutup(); };
    var f = $('#ab_' + (fokus || 'umum'), lb.root); if (f && f.scrollIntoView) setTimeout(function () { f.scrollIntoView({ block: 'start' }); }, 60);
  }

  // ================= CEK KEASLIAN (publik) =================
  P.PUBLIK.bukti = function (kode) {
    var bingkai = P.bingkaiPublik || function (x) { document.getElementById('app').innerHTML = '<main class="publik">' + x + '</main>'; };
    bingkai('<div class="kartu"><h1>Cek keaslian foto & dokumen</h1><p class="mute">Foto bertanda SIFOTO dan dokumen SIPINDAI punya kode keaslian (contoh: ABCD-EFGH-JK) dan QR di bagian bawahnya. Masukkan kodenya, atau unggah foto/PDF yang ingin dicek.</p>' +
      '<div class="baris"><input id="cb_k" placeholder="Kode keaslian" maxlength="14" value="' + esc(String(kode || '').toUpperCase()) + '" autocapitalize="characters"><button class="btn utama" id="cb_ok">Cek</button></div>' +
      '<label class="btn" style="margin-top:8px">Unggah foto atau PDF<input type="file" accept="image/*,application/pdf" id="cb_f" hidden></label>' +
      '<div id="cb_qr" hidden></div><div id="cb_h" style="margin-top:12px"></div></div>');
    var sidik = {};
    function cek() {
      var k = $('#cb_k').value.trim(); if (!k) return P.toast && P.toast('Masukkan kode keaslian.');
      $('#cb_h').innerHTML = '<div class="kerangka"></div>';
      P.api('cekBukti', Object.assign({ kode: k }, sidik)).then(tampil, function (e) { $('#cb_h').innerHTML = '<div class="pesan galat">' + esc(e.pesan || 'Gagal memeriksa.') + '</div>'; });
    }
    function tampil(r) {
      var h = $('#cb_h');
      if (!r.ada) { h.innerHTML = '<div class="pesan galat"><b>Kode tidak terdaftar.</b> Foto/dokumen ini tidak tercatat di ' + esc(r.sppg || 'portal') + '. Periksa kembali kodenya.</div>'; return; }
      var cocok = { PERSIS: ['sukses', 'Berkas ASLI — sama persis dengan yang didaftarkan.'], MIRIP: ['sukses', 'Gambar COCOK — sudah dikompres atau diperkecil (mis. terkirim lewat WhatsApp), isinya sama.'],
        RAGU: ['', 'Mirip sebagian. Periksa tanda waktu, nama, dan isi dengan teliti.'], BEDA: ['galat', 'Gambar TIDAK COCOK dengan catatan. Kemungkinan sudah diedit, atau bukan berkas aslinya.'] }[r.cocok];
      if (r.jenis === 'LAPORAN') {   // 1.51: laporan daftar periksa (SIPERIKSA)
        var kt = { TEPAT: 'Tepat waktu', TERLAMBAT: 'Terlambat', DI_LUAR_JADWAL: 'Di luar jadwal' }[r.ketepatan] || '';
        h.innerHTML = (r.status === 'DICABUT' ? '<div class="pesan galat"><b>Laporan ini sudah dibatalkan.</b> ' + esc(r.alasan_cabut || '') + '</div>' : '<div class="pesan sukses"><b>Laporan terdaftar</b> di ' + esc(r.sppg) + '.</div>') +
          (cocok ? '<div class="pesan ' + cocok[0] + '">' + esc(cocok[1]) + '</div>' : '<p class="mute kecil">Unggah foto atau gambar laporannya untuk memastikan tidak diubah.</p>') +
          A.tabel(['', ''], [['Kode', esc(r.kode)], ['Daftar periksa', esc(r.judul)], ['Waktu', esc(r.waktu + ' WIB' + (r.waktu_sumber === 'HP' ? ' (jam HP)' : ''))],
            r.slot ? ['Jadwal', esc(String(r.slot).slice(11, 16) + (kt ? ' · ' + kt : ''))] : ['Jadwal', esc(kt)], ['Petugas', esc(r.nama + (r.divisi ? ' · ' + r.divisi : ''))],
            ['Temuan', r.masalah ? '<b style="color:#b91c1c">' + r.masalah + '</b>' : 'Tidak ada'], r.catatan ? ['Catatan', esc(r.catatan)] : null].filter(Boolean)) +
          '<h3 style="margin:14px 0 6px">Isian</h3>' + A.tabel(['Langkah', 'Hasil'], (r.isian || []).map(function (i) {
            var v = i.jenis === 'FOTO' ? (i.foto || 0) + ' foto' : i.jenis === 'YATIDAK' ? (i.nilai === 'YA' ? 'Ya' : i.nilai === 'TIDAK' ? 'Tidak' : '—') : (i.nilai || '—');
            return [esc(i.judul), (i.masalah ? '<b style="color:#b91c1c">' + esc(v) + ' · temuan</b>' : esc(v))];
          }));
        return;
      }
      h.innerHTML = (r.status === 'DICABUT' ? '<div class="pesan galat"><b>Kode ini sudah dibatalkan.</b> ' + esc(r.alasan_cabut || '') + '</div>' : '<div class="pesan sukses"><b>Kode terdaftar</b> di ' + esc(r.sppg) + '.</div>') +
        (cocok ? '<div class="pesan ' + cocok[0] + '">' + esc(cocok[1]) + '</div>' : '<p class="mute kecil">Unggah foto/PDF-nya untuk memastikan isinya tidak diubah.</p>') +
        A.tabel(['', ''], [['Kode', esc(r.kode)], ['Jenis', esc((r.jenis === 'DOKUMEN' ? 'Dokumen (SIPINDAI)' : 'Foto (SIFOTO)') + (r.kategori ? ' · ' + r.kategori : ''))],
          r.judul ? ['Judul', esc(r.judul)] : null, ['Waktu', esc(r.waktu + ' WIB' + (r.waktu_sumber === 'HP' ? ' (jam HP, belum terverifikasi server)' : ''))],
          ['Pengambil', esc(r.nama + (r.divisi ? ' · ' + r.divisi : ''))], r.wilayah ? ['Wilayah', esc(r.wilayah)] : null, r.halaman > 1 ? ['Halaman', String(r.halaman)] : null,
          r.catatan ? ['Catatan', esc(r.catatan)] : null].filter(Boolean));
    }
    $('#cb_ok').onclick = function () { sidik = {}; cek(); };
    $('#cb_k').onkeydown = function (e) { if (e.key === 'Enter') { sidik = {}; cek(); } };
    $('#cb_f').onchange = function () {
      var f = this.files && this.files[0]; this.value = ''; if (!f) return;
      $('#cb_h').innerHTML = '<div class="kerangka"></div><p class="mute">Membaca berkas…</p>';
      var dariNama = (String(f.name).toUpperCase().match(POLA_KODE) || [])[0];
      sha256Hex(f).then(function (sha) {
        sidik = { sha256: sha };
        var pdf = /pdf/i.test(f.type) || /\.pdf$/i.test(f.name);
        var kanvas = pdf ? halamanPdf(f) : muatGambarBerkas(f).then(function (im) { return keKanvas(im, 2400); });
        return kanvas.then(function (cv) {
          sidik.dhash = dhash(cv);
          return bacaQr(cv).then(function (teks) {
            var k = (String(teks || '').toUpperCase().match(POLA_KODE) || [])[0] || dariNama;
            if (k) $('#cb_k').value = k;
            if (!$('#cb_k').value.trim()) { $('#cb_h').innerHTML = '<div class="pesan">QR tidak terbaca. Ketik kode keaslian yang tertera di bawah foto/dokumen, lalu ketuk Cek.</div>'; return; }
            cek();
          });
        });
      }).catch(function (e) { $('#cb_h').innerHTML = '<div class="pesan galat">' + esc(e.message || 'Berkas tidak bisa dibaca.') + '</div>'; });
    };
    if (kode) cek();
  };
  function halamanPdf(f) {
    return A.muatSkrip('lib/pdf.min.js').then(function () {
      var lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
      return f.arrayBuffer().then(function (ab) { return lib.getDocument({ data: ab }).promise; }).then(function (doc) { return doc.getPage(1); }).then(function (pg) {
        var vp = pg.getViewport({ scale: 1 }), sk = 1260 / vp.width; vp = pg.getViewport({ scale: sk });
        var cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
        return pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise.then(function () { return cv; });
      });
    });
  }
  function bacaQr(cv) {
    if ('BarcodeDetector' in window) {
      try { return new window.BarcodeDetector({ formats: ['qr_code'] }).detect(cv).then(function (r) { return r[0] ? r[0].rawValue : qrLib(cv); }, function () { return qrLib(cv); }); } catch (e) {}
    }
    return qrLib(cv);
  }
  function qrLib(cv) {
    return A.muatSkrip('lib/html5-qrcode.min.js').then(function () {
      return keBlob(cv, 'image/png').then(function (b) {
        var el = document.getElementById('cb_qr'); if (!el) return '';
        var f = new File([b], 'cek.png', { type: 'image/png' }), q = new window.Html5Qrcode('cb_qr');
        return q.scanFile(f, false).then(function (t) { try { q.clear(); } catch (e) {} return t; }, function () { try { q.clear(); } catch (e) {} return ''; });
      });
    }, function () { return ''; });
  }

  // ---------------- rute & Beranda ----------------
  P.RUTE.sifoto = vSifoto;
  P.RUTE.sipindai = vSipindai;
  window.addEventListener('hashchange', function () { if (!/^#\/(sifoto|sipindai|periksa)/.test(location.hash)) berhentiLokasi(); });
  window.addEventListener('online', function () { kirimAntrean(); });
  P.buktiAlat = { siapkan: siapkan, bukaKamera: bukaKamera, waktuKini: waktuKini, sha256Hex: sha256Hex, qrKanvas: qrKanvas, keBlob: keBlob, gambarMini: gambarMini, muatGambarUrl: muatGambarUrl,
    keKanvas: keKanvas, muatGambarBerkas: muatGambarBerkas, mulaiLokasi: mulaiLokasi, berhentiLokasi: berhentiLokasi, lokasi: function () { return Object.assign({}, lok); }, urlCek: urlCek,
    huruf: huruf, bungkus: bungkus, bulat: bulat, bagikan: bagikan, bagikanBanyak: bagikanBanyak, olahFoto: olahFoto, gayaFoto: gayaFoto, disunting: disunting, panelGaya: panelGaya, pratinjauGaya: pratinjauGaya,
    perkecil: perkecil, ambilTeks: ambilTeks, buatKolase: buatKolase,
    deteksiDokumen: deteksiDokumen, autoSudut: autoSudut, luruskan: luruskan, saring: saring, dhash: dhash, kodeBaru: kodeBaru, homografi: homografi, gambarTanda: gambarTanda, susunHalaman: susunHalaman };
})(window.Portal);
