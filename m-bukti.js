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

  // ================= SIFOTO =================
  function vSifoto(main) {
    main.innerHTML = '<div class="kerangka"></div>';
    siapkan().then(function (s) {
      var opsi = (s.kategori || ['Lainnya']).map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('');
      main.innerHTML = A.kepalaHal('Foto bukti bertanda', 'Tanda berisi waktu server, alamat, koordinat, pengambil, dan kode keaslian. Foto tidak disimpan di portal: simpan ke galeri atau bagikan langsung ke grup.', '<button class="btn" id="bk_riw">Riwayat</button>') +
        '<div class="kartu"><div class="bk-lok" id="bk_lok" aria-live="polite">Mencari lokasi…</div>' +
        '<label class="f"><span>Jenis foto</span><select id="bk_kat">' + opsi + '</select></label>' +
        '<label class="f"><span>Catatan (opsional)</span><textarea id="bk_cat" rows="2" maxlength="160" placeholder="mis. Telur 30 kg dari UD Kaya Rasa, kondisi baik"></textarea></label>' +
        '<div class="baris"><label class="btn utama">' + P.ikon('kamera') + ' Ambil foto<input type="file" accept="image/*" capture="environment" id="bk_kam" hidden></label>' +
        '<label class="btn">Dari galeri<input type="file" accept="image/*" id="bk_gal" hidden></label></div>' +
        '<p class="mute kecil" style="margin:8px 0 0">Kode keaslian bisa dicek siapa saja di ' + esc(urlCek('').replace(/^https?:\/\//, '')) + '</p></div>' +
        '<div id="bk_hasil"></div><div id="bk_antre"></div>';
      var tulisLok = function (pesan) {
        var e = $('#bk_lok'); if (!e) return berhentiLokasi();
        if (typeof pesan === 'string') { e.innerHTML = '<span class="lencana kuning">' + esc(pesan) + '</span>'; return; }
        if (lok.lat == null) return;
        e.innerHTML = '<b>' + (lok.alamat ? esc(lok.alamat) : 'Alamat dicari…') + '</b><br><span class="mute kecil">' + lok.lat.toFixed(6) + ', ' + lok.lng.toFixed(6) + ' · akurasi ±' + lok.akurasi + ' m</span>';
      };
      mulaiLokasi(tulisLok);
      var ambil = function (inp, galeri) { inp.onchange = function () { var f = inp.files && inp.files[0]; inp.value = ''; if (f) prosesFoto(f, galeri, s); }; };
      ambil($('#bk_kam'), false); ambil($('#bk_gal'), true);
      $('#bk_riw').onclick = function () { riwayat(false); };
      kirimAntrean().then(function (n) { if (n) P.toast(n + ' foto yang tertunda sudah terdaftar.'); tulisAntre(); });
      tulisAntre();
    }, function (e) { main.innerHTML = '<div class="pesan galat">' + esc(e.pesan || 'SIFOTO tidak bisa dibuka.') + '</div>'; });
  }
  function tulisAntre() {
    var e = $('#bk_antre'); if (!e) return; var n = antrean().length;
    e.innerHTML = n ? '<div class="pesan">' + n + ' foto/dokumen menunggu didaftarkan (offline). Otomatis dikirim saat ada internet. <button class="btn kecil" id="bk_kirim">Kirim sekarang</button></div>' : '';
    if (n) $('#bk_kirim').onclick = function () { kirimAntrean().then(function (k) { P.toast(k ? k + ' terdaftar.' : 'Belum bisa terkirim.'); tulisAntre(); }); };
  }

  function prosesFoto(file, galeri, s) {
    var hasil = $('#bk_hasil'); hasil.innerHTML = '<div class="kartu"><div class="kerangka"></div><p class="mute">Memberi tanda…</p></div>';
    var kode = kodeBaru(), w = waktuKini(), kat = $('#bk_kat').value, cat = $('#bk_cat').value.trim();
    var meta = { kode: kode, waktu: w, kategori: kat, catatan: cat, galeri: galeri, lok: Object.assign({}, lok), s: s };
    Promise.all([muatGambarBerkas(file), muatGambarUrl(s.logo), qrKanvas(urlCek(kode)), document.fonts ? document.fonts.ready : null]).then(function (a) {
      var cv = keKanvas(a[0], 2048);
      gambarTanda(cv, meta, a[1], a[2]);
      return keBlob(cv, 'image/jpeg', 0.9).then(function (blob) {
        return sha256Hex(blob).then(function (sha) {
          var muatan = { kode: kode, jenis: 'FOTO', kategori: kat, catatan: cat, judul: galeri ? 'Dari galeri' : '', waktu: w.iso, waktu_sumber: w.sumber,
            lat: lok.lat, lng: lok.lng, akurasi: lok.akurasi, alamat: lok.alamat, wilayah: lok.wilayah, halaman: 1, sha256: sha, dhash: dhash(cv), ukuran: blob.size };
          return daftar(muatan).then(function (d) { tampilHasilFoto(blob, kode, d, kat, cat); });
        });
      });
    }).catch(function (e) { hasil.innerHTML = '<div class="pesan galat">' + esc(e.message || e.pesan || 'Gagal memberi tanda.') + '</div>'; });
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
    var siapa = 'Diambil: ' + (m.s.saya.panggilan || m.s.saya.nama || '-') + (m.s.saya.divisi ? ' · ' + m.s.saya.divisi : '') + (m.galeri ? ' · dari galeri' : '');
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
    c.imageSmoothingEnabled = false; c.drawImage(qr, xq, yq, qrUk, qrUk); c.imageSmoothingEnabled = true;
    c.textAlign = 'right'; huruf(c, 800, 2.3 * u); c.fillStyle = warna; c.fillText(m.kode, xq + qrUk + 0.8 * u, H - pad - 2.6 * u);
    huruf(c, 600, 1.8 * u); c.fillStyle = lembut; c.fillText('Cek keaslian: pindai QR', xq + qrUk + 0.8 * u, H - pad + 0.2 * u);
    c.textAlign = 'left';
  }
  function bulat(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  function tampilHasilFoto(blob, kode, d, kat, cat) {
    var hasil = $('#bk_hasil'); if (!hasil) return;
    var u = URL.createObjectURL(blob), nama = 'SIFOTO-' + kode + '.jpg';
    var st = d.ok ? '<span class="lencana hijau">Terdaftar · ' + esc(kode) + '</span>' : d.antre ? '<span class="lencana kuning">Menunggu internet · ' + esc(kode) + '</span>' : '<span class="lencana merah">Gagal didaftarkan</span>';
    hasil.innerHTML = '<div class="kartu"><div class="antara"><b>Hasil foto</b>' + st + '</div>' + (d.galat ? '<p class="pesan galat">' + esc(d.galat.pesan || '') + '</p>' : '') +
      '<img class="bk-pratinjau" src="' + u + '" alt="Foto bertanda ' + esc(kode) + '">' +
      '<div class="baris"><button class="btn utama" id="bk_bagi">Bagikan</button><button class="btn" id="bk_simpan">Simpan ke galeri</button><a class="btn" href="#/bukti/' + esc(kode) + '">Cek keaslian</a></div></div>';
    $('#bk_simpan').onclick = function () { A.unduhBlob(nama, blob); };
    $('#bk_bagi').onclick = function () { bagikan(blob, nama, (kat || '') + (cat ? ': ' + cat : '') + '\nKode keaslian ' + kode + ' — ' + urlCek(kode)); };
    tulisAntre();
    hasil.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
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
  var FILTER = [['ASLI', 'Asli'], ['TINGKAT', 'Tingkatkan'], ['ABU', 'Abu-abu'], ['HP', 'Hitam putih'], ['TINTA', 'Hapus tinta warna']];
  var halaman = [];   // { src: canvas (sudah diluruskan), filter, hasil: canvas }
  function vSipindai(main) {
    main.innerHTML = '<div class="kerangka"></div>';
    siapkan().then(function (s) {
      var opsi = (s.kategori || ['Dokumen']).map(function (k) { return '<option' + (k === 'Dokumen' ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('');
      main.innerHTML = A.kepalaHal('Pindai dokumen', 'Foto dokumen, luruskan sudutnya, pilih filter, lalu gabungkan jadi PDF bertanda kode keaslian di kaki setiap halaman. Dokumen tidak disimpan di portal.', '<button class="btn" id="pi_riw">Riwayat</button>') +
        '<div class="kartu"><div class="baris"><label class="btn utama">' + P.ikon('kamera') + ' Foto halaman<input type="file" accept="image/*" capture="environment" id="pi_kam" hidden></label>' +
        '<label class="btn">Dari galeri<input type="file" accept="image/*" multiple id="pi_gal" hidden></label></div>' +
        '<div id="pi_hal" class="pi-hal"></div></div>' +
        '<div class="kartu"><label class="f"><span>Judul dokumen</span><input id="pi_judul" maxlength="120" placeholder="mis. Nota pembelian gas 31 Des"></label>' +
        '<div class="kolom2"><label class="f"><span>Jenis</span><select id="pi_kat">' + opsi + '</select></label>' +
        '<label class="f"><span>Ukuran kertas</span><select id="pi_uk"><option value="A4">A4</option><option value="F4">F4 / Folio</option><option value="SESUAI">Sesuai gambar</option></select></label></div>' +
        '<label class="f"><span>Catatan (opsional)</span><input id="pi_cat" maxlength="160"></label>' +
        '<button class="btn utama" id="pi_pdf" disabled>Buat PDF bertanda</button></div><div id="pi_hasil"></div><div id="bk_antre"></div>';
      halaman = [];
      mulaiLokasi(function () {});   // lokasi ikut dicatat di sidik dokumen (tidak tercetak di halaman)
      var masuk = function (inp) {
        inp.onchange = function () {
          var fs = Array.prototype.slice.call(inp.files || []); inp.value = '';
          fs.reduce(function (p, f) { return p.then(function () { return muatGambarBerkas(f).then(function (im) { return aturHalaman(keKanvas(im, 2400)); }); }); }, Promise.resolve());
        };
      };
      masuk($('#pi_kam')); masuk($('#pi_gal'));
      $('#pi_riw').onclick = function () { riwayat(false); };
      $('#pi_pdf').onclick = function () { buatPdf(s); };
      daftarHalaman();
      kirimAntrean().then(function () { tulisAntre(); });
    }, function (e) { main.innerHTML = '<div class="pesan galat">' + esc(e.pesan || 'SIPINDAI tidak bisa dibuka.') + '</div>'; });
  }
  function daftarHalaman() {
    var el = $('#pi_hal'); if (!el) return;
    el.innerHTML = halaman.length ? halaman.map(function (h, i) {
      return '<div class="pi-kotak"><img alt="Halaman ' + (i + 1) + '" src="' + h.hasil.toDataURL('image/jpeg', 0.5) + '"><div class="pi-ket"><b>' + (i + 1) + '</b> · ' + esc(namaFilter(h.filter)) + '</div>' +
        '<div class="pi-tb"><button class="tombol-ikon" data-a="naik" data-i="' + i + '" aria-label="Naikkan">↑</button><button class="tombol-ikon" data-a="turun" data-i="' + i + '" aria-label="Turunkan">↓</button>' +
        '<button class="tombol-ikon" data-a="ubah" data-i="' + i + '" aria-label="Ubah">✎</button><button class="tombol-ikon" data-a="hapus" data-i="' + i + '" aria-label="Hapus">✕</button></div></div>';
    }).join('') : '<p class="mute">Belum ada halaman. Foto dokumen di atas alas yang lebih gelap supaya sudutnya terdeteksi.</p>';
    $$('[data-a]', el).forEach(function (b) {
      b.onclick = function () {
        var i = Number(b.dataset.i), a = b.dataset.a;
        if (a === 'hapus') halaman.splice(i, 1);
        if (a === 'naik' && i > 0) halaman.splice(i - 1, 0, halaman.splice(i, 1)[0]);
        if (a === 'turun' && i < halaman.length - 1) halaman.splice(i + 1, 0, halaman.splice(i, 1)[0]);
        if (a === 'ubah') return aturHalaman(halaman[i].asal, i);
        daftarHalaman();
      };
    });
    var t = $('#pi_pdf'); if (t) { t.disabled = !halaman.length; t.textContent = halaman.length ? 'Buat PDF bertanda (' + halaman.length + ' halaman)' : 'Buat PDF bertanda'; }
  }
  function namaFilter(k) { var f = FILTER.filter(function (x) { return x[0] === k; })[0]; return f ? f[1] : k; }

  /** Lembar pengatur: geser 4 sudut → luruskan → pilih filter → simpan halaman. */
  function aturHalaman(asal, indeks) {
    var sudut = autoSudut(asal), filterKini = indeks != null ? halaman[indeks].filter : 'TINGKAT', lurus = null;
    var lb = P.lembar({ judul: indeks != null ? 'Ubah halaman ' + (indeks + 1) : 'Halaman baru', isi: '' });
    function langkahSudut() {
      lb.bd.innerHTML = '<p class="mute kecil" style="margin:0 0 6px">Geser titik kuning ke empat sudut dokumen.</p><div class="pi-kanvas"><canvas id="pi_cv"></canvas></div>' +
        '<div class="baris"><button class="btn kecil" id="pi_oto">Otomatis</button><button class="btn kecil" id="pi_full">Seluruh gambar</button><button class="btn kecil" id="pi_putar">Putar 90°</button></div>' +
        '<div class="baris"><button class="btn utama" id="pi_lurus">Luruskan</button></div>';
      var cv = $('#pi_cv', lb.root), lebar = Math.min(lb.bd.clientWidth || 340, 640), k = lebar / asal.width;
      cv.width = Math.round(asal.width * k); cv.height = Math.round(asal.height * k);
      var ctx = cv.getContext('2d'), seret = -1;
      function gambar() {
        ctx.drawImage(asal, 0, 0, cv.width, cv.height);
        ctx.fillStyle = 'rgba(30,64,175,.18)'; ctx.strokeStyle = '#f4b938'; ctx.lineWidth = 2.5;
        ctx.beginPath(); sudut.forEach(function (p, i) { var x = p[0] * k, y = p[1] * k; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill(); ctx.stroke();
        sudut.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0] * k, p[1] * k, 11, 0, Math.PI * 2); ctx.fillStyle = '#f4b938'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); });
      }
      function titik(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (cv.width / r.width) / k, (e.clientY - r.top) * (cv.height / r.height) / k]; }
      cv.addEventListener('pointerdown', function (e) {
        var t = titik(e), best = -1, bd = Infinity;
        sudut.forEach(function (p, i) { var d = Math.hypot(p[0] - t[0], p[1] - t[1]); if (d < bd) { bd = d; best = i; } });
        if (bd * k < 48) { seret = best; cv.setPointerCapture(e.pointerId); e.preventDefault(); }
      });
      cv.addEventListener('pointermove', function (e) { if (seret < 0) return; var t = titik(e); sudut[seret] = [Math.max(0, Math.min(asal.width, t[0])), Math.max(0, Math.min(asal.height, t[1]))]; gambar(); e.preventDefault(); });
      cv.addEventListener('pointerup', function () { seret = -1; });
      cv.style.touchAction = 'none';
      gambar();
      $('#pi_oto', lb.root).onclick = function () { sudut = autoSudut(asal); gambar(); };
      $('#pi_full', lb.root).onclick = function () { sudut = [[0, 0], [asal.width, 0], [asal.width, asal.height], [0, asal.height]]; gambar(); };
      $('#pi_putar', lb.root).onclick = function () { asal = putar90(asal); sudut = autoSudut(asal); langkahSudut(); };
      $('#pi_lurus', lb.root).onclick = function () { lurus = luruskan(asal, sudut, 1754); langkahFilter(); };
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
        var h = { asal: asal, filter: filterKini, hasil: hasilF };
        if (indeks != null) halaman[indeks] = h; else halaman.push(h);
        lb.tutup(); daftarHalaman();
      };
      terapkan();
    }
    langkahSudut();
  }
  function putar90(src) { var c = document.createElement('canvas'); c.width = src.height; c.height = src.width; var x = c.getContext('2d'); x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(src, 0, 0); return c; }

  /** Deteksi sudut sederhana: kertas = wilayah terang terbesar (ambang Otsu), sudut = titik ekstrem. */
  function autoSudut(src) {
    var W = src.width, H = src.height, k = Math.min(1, 360 / Math.max(W, H)), w = Math.max(8, Math.round(W * k)), h = Math.max(8, Math.round(H * k));
    var d = perkecil(src, w, h).getContext('2d').getImageData(0, 0, w, h).data, n = w * h, g = new Uint8Array(n), hist = new Array(256).fill(0);
    for (var i = 0; i < n; i++) { var v = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) | 0; g[i] = v; hist[v]++; }
    var tot = 0, sB = 0, wB = 0, maks = 0, amb = 128; for (var t = 0; t < 256; t++) tot += t * hist[t];
    for (t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; var wF = n - wB; if (!wF) break; sB += t * hist[t]; var mB = sB / wB, mF = (tot - sB) / wF, b = wB * wF * (mB - mF) * (mB - mF); if (b > maks) { maks = b; amb = t; } }
    var lab = new Int32Array(n), besar = 0, idBesar = 0, id = 0, tumpuk = new Int32Array(n);
    for (i = 0; i < n; i++) {
      if (lab[i] || g[i] <= amb) continue;
      id++; var sp = 0, luas = 0; tumpuk[sp++] = i; lab[i] = id;
      while (sp) { var p = tumpuk[--sp]; luas++; var x = p % w, y = (p / w) | 0;
        if (x > 0 && !lab[p - 1] && g[p - 1] > amb) { lab[p - 1] = id; tumpuk[sp++] = p - 1; }
        if (x < w - 1 && !lab[p + 1] && g[p + 1] > amb) { lab[p + 1] = id; tumpuk[sp++] = p + 1; }
        if (y > 0 && !lab[p - w] && g[p - w] > amb) { lab[p - w] = id; tumpuk[sp++] = p - w; }
        if (y < h - 1 && !lab[p + w] && g[p + w] > amb) { lab[p + w] = id; tumpuk[sp++] = p + w; } }
      if (luas > besar) { besar = luas; idBesar = id; }
    }
    var cad = [[W * 0.04, H * 0.04], [W * 0.96, H * 0.04], [W * 0.96, H * 0.96], [W * 0.04, H * 0.96]];
    if (besar < n * 0.15 || besar > n * 0.97) return cad;
    var tl = [0, 0, Infinity], tr = [0, 0, -Infinity], br = [0, 0, -Infinity], bl = [0, 0, -Infinity];
    for (i = 0; i < n; i++) {
      if (lab[i] !== idBesar) continue; var xx = i % w, yy = (i / w) | 0;
      if (xx + yy < tl[2]) tl = [xx, yy, xx + yy]; if (xx - yy > tr[2]) tr = [xx, yy, xx - yy];
      if (xx + yy > br[2]) br = [xx, yy, xx + yy]; if (yy - xx > bl[2]) bl = [xx, yy, yy - xx];
    }
    return [tl, tr, br, bl].map(function (q) { return [q[0] / k, q[1] / k]; });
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

  /** Filter: ASLI, TINGKAT (ratakan bayangan & putihkan kertas), ABU, HP (ambang adaptif Bradley), TINTA (hapus tinta berwarna). */
  function saring(src, jenis) {
    var w = src.width, h = src.height, out = document.createElement('canvas'); out.width = w; out.height = h;
    var oc = out.getContext('2d'); oc.drawImage(src, 0, 0);
    if (jenis === 'ASLI') return out;
    var img = oc.getImageData(0, 0, w, h), d = img.data, n = w * h, i;
    // latar (bayangan & warna kertas) dari gambar yang diperkecil lalu diperbesar → dibagi supaya kertas jadi putih rata
    var kecil = perkecil(src, Math.max(4, Math.round(w / 40)), Math.max(4, Math.round(h / 40)));
    var bgc = document.createElement('canvas'); bgc.width = w; bgc.height = h; var bx = bgc.getContext('2d'); bx.imageSmoothingQuality = 'high'; bx.drawImage(kecil, 0, 0, w, h);
    var bg = bx.getImageData(0, 0, w, h).data;
    for (i = 0; i < n * 4; i += 4) for (var c = 0; c < 3; c++) d[i + c] = Math.min(255, d[i + c] * 255 / Math.max(40, bg[i + c] * 1.02));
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
      } else for (i = 0; i < n; i++) { var q = Math.min(255, Math.max(0, (gr[i] - 20) * 1.12)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = q; }
    } else { // TINGKAT / TINTA: sedikit kontras
      for (i = 0; i < n * 4; i += 4) for (c = 0; c < 3; c++) d[i + c] = Math.min(255, Math.max(0, (d[i + c] - 128) * 1.12 + 136));
    }
    oc.putImageData(img, 0, 0); return out;
  }

  /** Susun halaman PDF: gambar dokumen + kaki bertanda (SIPINDAI, merek, pengambil, waktu, kode, hal, QR). */
  function susunHalaman(h, i, n, m, qr, logo) {
    var s = 6, kaki = 15, marg = 7, uk = m.ukuran;
    var wmm = uk === 'F4' ? 215 : 210, hmm = uk === 'F4' ? 330 : 297;
    if (uk === 'SESUAI') hmm = Math.round(wmm * h.height / h.width) + kaki + marg;
    var cv = document.createElement('canvas'); cv.width = wmm * s; cv.height = hmm * s;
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
  function buatPdf(s) {
    if (!halaman.length) return;
    var el = $('#pi_hasil'); el.innerHTML = '<div class="kartu"><div class="kerangka"></div><p class="mute">Menyusun PDF…</p></div>';
    var kode = kodeBaru(), w = waktuKini(), judul = $('#pi_judul').value.trim(), kat = $('#pi_kat').value, cat = $('#pi_cat').value.trim(), uk = $('#pi_uk').value;
    var m = { kode: kode, waktu: w, merk: s.merk, ukuran: uk, siapa: (s.saya.panggilan || s.saya.nama || '-') + (s.saya.divisi ? ' · ' + s.saya.divisi : '') };
    Promise.all([qrKanvas(urlCek(kode)), muatGambarUrl(s.logo), document.fonts ? document.fonts.ready : null]).then(function (a) {
      var kan = halaman.map(function (h, i) { return susunHalaman(h.hasil, i, halaman.length, m, a[0], a[1]); });
      var jp = kan.map(function (cv) {
        return keBlob(cv, 'image/jpeg', 0.85).then(function (b) { return b.arrayBuffer().then(function (ab) { return { data: new Uint8Array(ab), wpx: cv.width, hpx: cv.height, wmm: cv.width / 6, hmm: cv.height / 6 }; }); });
      });
      return Promise.all(jp).then(function (hs) {
        var pdf = P.kartuAlat.pdfDari(hs);
        return sha256Hex(pdf).then(function (sha) {
          var muatan = { kode: kode, jenis: 'DOKUMEN', kategori: kat, judul: judul, catatan: cat, waktu: w.iso, waktu_sumber: w.sumber, lat: lok.lat, lng: lok.lng, akurasi: lok.akurasi, alamat: lok.alamat, wilayah: lok.wilayah,
            halaman: kan.length, sha256: sha, dhash: kan.map(dhash).join(','), ukuran: pdf.size };
          return daftar(muatan).then(function (d) {
            var nama = 'SIPINDAI-' + kode + '.pdf';
            var st = d.ok ? '<span class="lencana hijau">Terdaftar · ' + esc(kode) + '</span>' : d.antre ? '<span class="lencana kuning">Menunggu internet · ' + esc(kode) + '</span>' : '<span class="lencana merah">Gagal didaftarkan</span>';
            el.innerHTML = '<div class="kartu"><div class="antara"><b>' + esc(judul || 'Dokumen') + ' · ' + kan.length + ' halaman · ' + Math.round(pdf.size / 1024) + ' KB</b>' + st + '</div>' + (d.galat ? '<p class="pesan galat">' + esc(d.galat.pesan || '') + '</p>' : '') +
              '<img class="bk-pratinjau" alt="Halaman pertama" src="' + kan[0].toDataURL('image/jpeg', 0.6) + '">' +
              '<div class="baris"><button class="btn utama" id="pi_bagi">Bagikan PDF</button><button class="btn" id="pi_unduh">Unduh PDF</button><a class="btn" href="#/bukti/' + esc(kode) + '">Cek keaslian</a></div></div>';
            $('#pi_unduh').onclick = function () { A.unduhBlob(nama, pdf); };
            $('#pi_bagi').onclick = function () { bagikan(pdf, nama, (judul || kat) + '\nKode keaslian ' + kode + ' — ' + urlCek(kode)); };
            tulisAntre();
          });
        });
      });
    }).catch(function (e) { el.innerHTML = '<div class="pesan galat">' + esc(e.message || e.pesan || 'PDF gagal dibuat.') + '</div>'; });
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
  window.addEventListener('hashchange', function () { if (!/^#\/(sifoto|sipindai)/.test(location.hash)) berhentiLokasi(); });
  window.addEventListener('online', function () { kirimAntrean(); });
  P.buktiAlat = { autoSudut: autoSudut, luruskan: luruskan, saring: saring, dhash: dhash, kodeBaru: kodeBaru, homografi: homografi, gambarTanda: gambarTanda, susunHalaman: susunHalaman };
})(window.Portal);
