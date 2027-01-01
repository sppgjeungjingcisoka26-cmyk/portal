/* Portal SPPG — Kartu petugas RFID + QR: template desain (landscape/potret), penggambar kartu (canvas), file cetak PDF 600 dpi, poster, halaman kartu, editor desain & alat absen. */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  var UNGU = '#5b2a86', HURUF = '"Plus Jakarta Sans", system-ui, sans-serif', MONO = 'ui-monospace, Menlo, Consolas, monospace';
  var KW = 85.6, KH = 54, PT = 0.3528;
  var IKON = {
    apd: 'M4 15a8 8 0 0 1 16 0z M12 7V4 M3 15h18v2.5H3z M9 21h6',
    diri: 'M12 3a3 3 0 1 0 0.01 0z M6 21v-4a6 6 0 0 1 12 0v4',
    alat: 'M7 3v8 M5 3v5a2 2 0 0 0 4 0V3 M7 11v10 M17 21V3c-2.5 1.5-3 5-3 8h3',
    pangan: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z M8.5 12l2.5 2.5 4.5-5',
    tangan: 'M8 13V5.5a1.5 1.5 0 0 1 3 0V12 M11 11V4.5a1.5 1.5 0 0 1 3 0V12 M14 11.5V6a1.5 1.5 0 0 1 3 0v8c0 4-3 7-7 7-3 0-5-2-6.5-4.5L4 13a1.5 1.5 0 0 1 2.5-1.5L8 14',
    masker: 'M4 9c3-1 5-2 8-2s5 1 8 2v4c-2 3-5 5-8 5s-6-2-8-5z M4 10H2 M20 10h2 M8 11h8 M8 14h8',
    api: 'M12 22c4 0 7-3 7-7 0-4-3-6-4-9-1 2-2 3-3 3 0-2-1-4-3-6 0 4-4 6-4 12 0 4 3 7 7 7z',
    perisai: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z'
  };
  if (P.IKON) {
    P.IKON.tambah = P.IKON.tambah || 'M12 5v14M5 12h14';
    P.IKON.cetak = P.IKON.cetak || 'M7 9V3h10v6M7 18H4v-7h16v7h-3M7 14h10v7H7z';
    P.IKON.kartu = P.IKON.kartu || 'M3 6h18v12H3zM7 10h4M7 14h6M15 9.5a3 3 0 0 1 0 5M17.5 8a5.5 5.5 0 0 1 0 8';
  }
  var NAMA_IKON = { apd: 'APD', diri: 'Orang', alat: 'Alat makan', pangan: 'Perisai centang', tangan: 'Tangan', masker: 'Masker', api: 'Api', perisai: 'Perisai' };

  // ---------- gambar & huruf ----------
  var cacheGambar = {};
  function muatGambar(src) {
    if (!src) return Promise.resolve(null);
    if (cacheGambar[src] !== undefined) return Promise.resolve(cacheGambar[src]);
    return new Promise(function (ok) {
      var img = new Image();
      if (!/^data:/.test(src)) img.crossOrigin = 'anonymous';
      img.onload = function () { cacheGambar[src] = img; ok(img); };
      img.onerror = function () { cacheGambar[src] = null; ok(null); };
      img.src = src;
    });
  }
  var hurufSiap = null;
  function siapHuruf() {
    if (!hurufSiap) hurufSiap = (document.fonts && document.fonts.load ? Promise.all(['400', '600', '700', '800'].map(function (b) { return document.fonts.load(b + ' 20px "Plus Jakarta Sans"'); })) : Promise.resolve()).catch(function () {});
    return hurufSiap;
  }
  function qrMatriks(teks) {
    return A.muatSkrip('lib/qrcode.js?v=1.4.4').then(function () { var q = window.qrcode(0, 'M'); q.addData(teks); q.make(); return q; });
  }

  // ---------- template desain kartu (1.33) ----------
  var METODE = { RFID: 'RFID', QR: 'QR', PORTAL: 'PORTAL SPPG', RFID_QR: 'RFID · QR', SEMUA: 'RFID · QR · PORTAL' };
  var NAMA_METODE = { RFID: 'RFID saja', QR: 'QR Code saja', PORTAL: 'Portal SPPG saja', RFID_QR: 'RFID + QR', SEMUA: 'RFID + QR + Portal SPPG' };
  var PETUNJUK_METODE = {
    RFID: ['Tempelkan kartu ke alat absen saat *masuk* & *pulang*.', 'Tunggu bunyi *bip* dan nama Anda tampil di layar.', 'Kartu hanya untuk pemiliknya, *jangan dipinjamkan*.'],
    QR: ['Tunjukkan *QR* kartu ini ke petugas/kios absen saat *masuk* & *pulang*.', 'Tunggu sampai muncul tanda *berhasil*.', 'Kartu hanya untuk pemiliknya, *jangan dipinjamkan*.'],
    PORTAL: ['Masuk *Portal SPPG* dengan akun Anda.', 'Tekan *Absen* saat *masuk* & *pulang*; lokasi HP aktif di dapur.', 'Pastikan muncul tanda *berhasil*.'],
    RFID_QR: ['Tempelkan kartu ke alat absen saat *masuk* & *pulang*.', 'Bisa juga dengan memindai *QR* di samping.', 'Pastikan muncul tanda *berhasil*.'],
    SEMUA: ['Tempelkan kartu ke alat absen saat *masuk* & *pulang*.', 'Bisa juga dengan memindai *QR* di samping.', 'Atau absen langsung di aplikasi *Portal SPPG*.', 'Pastikan absensi tercatat *berhasil*.']
  };
  var PALET_BGN = { utama: '#5b2a86', sekunder: '#c9a227' };
  // 1.35: alamat SPPG sudah ada di depan kartu, jadi tidak diulang di belakang
  var HILANG_UMUM = '*Menemukan kartu ini?* Hubungi {telepon} atau antarkan ke {nama_sppg}.';
  var HILANG_PERSONAL = '*Kartu milik {nama}.* Bila ditemukan, hubungi {hp_pemilik} atau antarkan ke {nama_sppg}.';
  var TAMPIL_AWAL = { LOGO_BGN: 1, LOGO_SPPG: 1, INGGRIS: 0, SPPG_TENGAH: 1, YAYASAN: 1, ID_SPPG: 1, ALAMAT: 1, KONTAK: 1, FOTO: 1, PAS_FOTO: 1, JABATAN: 1, DIVISI: 1, ID: 1, BERLAKU: 1, STATUS: 0 };
  var PERINGATAN_AWAL = [{ ikon: 'apd', teks: 'APD lengkap' }, { ikon: 'diri', teks: 'Diri bersih' }, { ikon: 'alat', teks: 'Alat bersih' }, { ikon: 'pangan', teks: 'Higiene pangan' }];
  var GAYA_PRESET = {
    MINIMALIS: { kepala: 'PUTIH', ornamen: 'TANPA', bingkai: 'TANPA', sudut: 'BULAT' },
    FORMAL: { kepala: 'KOP', ornamen: 'GARIS', bingkai: 'TIPIS', sudut: 'TEGAS' },
    INSTITUSIONAL: { kepala: 'PENUH', ornamen: 'LENGKUNG', bingkai: 'TANPA', sudut: 'BULAT' }
  };
  function salin(o) { return JSON.parse(JSON.stringify(o)); }
  function warnaSah(x, cad) { return /^#[0-9a-f]{6}$/i.test(x || '') ? String(x).toLowerCase() : cad; }
  function pilihan(v, daftar, cad) { return daftar.indexOf(v) >= 0 ? v : cad; }
  function templatAwal(id, nama) {
    return { id: id || 'bawaan', nama: nama || 'Bawaan', orientasi: 'LANDSCAPE', kepala: 'KOP', sumberWarna: 'BGN',
      palet: { utama: PALET_BGN.utama, sekunder: PALET_BGN.sekunder, latar: '#ffffff', teks: '#1d1630', ornamen: PALET_BGN.utama }, ornamenIkut: true,
      sudut: 'BULAT', bingkai: 'TANPA', ornamen: 'TANPA', gaya: 'FORMAL', tampil: salin(TAMPIL_AWAL), ukuran: { foto: 'M', logo: 'M', nama: 'M' },
      metode: 'RFID_QR', petunjukOtomatis: true, petunjuk: [], peringatanJudul: 'PERHATIAN! WAJIB DIPATUHI', peringatan: salin(PERINGATAN_AWAL), hilang: { mode: 'PERSONAL', teks: '' } };
  }
  /** Melengkapi template (dari server/editor) dengan nilai bawaan; nilai tak dikenal diganti bawaan. */
  function normTemplat(t) {
    var a = templatAwal(), h = (t && t.hilang) || {};
    t = t || {};
    var o = { id: String(t.id || a.id).slice(0, 30), nama: String(t.nama || a.nama).slice(0, 60),
      orientasi: pilihan(t.orientasi, ['LANDSCAPE', 'POTRET'], 'LANDSCAPE'), kepala: pilihan(t.kepala, ['KOP', 'PUTIH', 'PENUH', 'PITA'], 'KOP'),
      sumberWarna: pilihan(t.sumberWarna, ['BGN', 'SPPG', 'DIVISI', 'KUSTOM'], 'BGN'), palet: {}, ornamenIkut: t.ornamenIkut !== false,
      sudut: pilihan(t.sudut, ['BULAT', 'TEGAS'], 'BULAT'), bingkai: pilihan(t.bingkai, ['TANPA', 'TIPIS', 'TEBAL'], 'TANPA'),
      ornamen: pilihan(t.ornamen, ['TANPA', 'GARIS', 'LENGKUNG', 'GEOMETRIS'], 'TANPA'), gaya: pilihan(t.gaya, ['MINIMALIS', 'FORMAL', 'INSTITUSIONAL', 'KUSTOM'], 'MINIMALIS'),
      tampil: {}, ukuran: {}, metode: pilihan(t.metode, Object.keys(METODE), 'RFID_QR'), petunjukOtomatis: t.petunjukOtomatis !== false,
      petunjuk: (Array.isArray(t.petunjuk) ? t.petunjuk : []).map(function (x) { return String(x).slice(0, 200); }).filter(Boolean).slice(0, 6),
      peringatanJudul: t.peringatanJudul != null && t.peringatanJudul !== '' ? String(t.peringatanJudul).slice(0, 60) : a.peringatanJudul,
      peringatan: (Array.isArray(t.peringatan) ? t.peringatan : a.peringatan).filter(function (p) { return p && String(p.teks || '').trim(); }).slice(0, 5)
        .map(function (p) { return { ikon: IKON[p.ikon] ? p.ikon : 'perisai', teks: String(p.teks).slice(0, 40) }; }),
      hilang: { mode: pilihan(h.mode, ['UMUM', 'PERSONAL'], 'PERSONAL'), teks: String(h.teks || '').slice(0, 400) } };
    Object.keys(a.palet).forEach(function (k) { o.palet[k] = warnaSah((t.palet || {})[k], a.palet[k]); });
    Object.keys(TAMPIL_AWAL).forEach(function (k) { o.tampil[k] = t.tampil && t.tampil[k] !== undefined ? (t.tampil[k] ? 1 : 0) : TAMPIL_AWAL[k]; });
    ['foto', 'logo', 'nama'].forEach(function (k) { o.ukuran[k] = pilihan((t.ukuran || {})[k], ['S', 'M', 'L'], 'M'); });
    return o;
  }
  function petunjukTemplat(t) {
    if (!t.petunjukOtomatis && t.petunjuk.length) return t.petunjuk;
    return PETUNJUK_METODE[t.metode].map(function (x) { return t.orientasi === 'POTRET' ? x.replace('di samping', 'di atas') : x; });
  }
  function adaQr(t) { return ['QR', 'RFID_QR', 'SEMUA'].indexOf(t.metode) >= 0; }
  function adaRfid(t) { return ['RFID', 'RFID_QR', 'SEMUA'].indexOf(t.metode) >= 0; }
  /** Template lama (server sebelum 1.33) → template baru, supaya kartu tetap tergambar sama. */
  function templatDariAtur(at) {
    var t = templatAwal(), w = String(at.warna || 'UNGU');
    t.kepala = 'KOP';
    t.sumberWarna = w === 'SPPG' ? 'SPPG' : w === 'DIVISI' ? 'DIVISI' : /^#/.test(w) ? 'KUSTOM' : 'BGN';
    if (/^#/.test(w)) t.palet.utama = w.toLowerCase();
    ['FOTO', 'DIVISI', 'ID', 'BERLAKU', 'STATUS'].forEach(function (k) { t.tampil[k] = at.tampil && at.tampil[k] ? 1 : 0; });
    t.metode = METODE[at.metode] ? at.metode : 'RFID_QR';
    if ((at.petunjuk || []).join(' ').indexOf('Portal') >= 0 && t.metode === 'RFID_QR') t.metode = 'SEMUA';
    if (at.peringatanJudul) t.peringatanJudul = at.peringatanJudul;
    if (at.peringatan && at.peringatan.length) t.peringatan = at.peringatan;
    return t;
  }
  /** Template yang dipakai: id tertentu, atau template bawaan (aktif) dari Pengaturan. */
  function templatDari(r, id) {
    var at = (r && r.atur) || {}, daftar = at.templat || [], cari = id || at.templatAktif;
    if (!daftar.length) return normTemplat(templatDariAtur(at));
    return normTemplat(daftar.filter(function (x) { return x && x.id === cari; })[0] || daftar[0]);
  }
  function paletKartu(t, sppg, k) {
    var p = salin(t.palet), u = p.utama;
    if (t.sumberWarna === 'BGN') u = PALET_BGN.utama;
    else if (t.sumberWarna === 'SPPG') u = warnaSah((sppg || {}).warna, PALET_BGN.utama);
    else if (t.sumberWarna === 'DIVISI') u = k && k.kategori === 'STAF' ? '#334155' : warnaSah(A.warnaDivisi((k && k.divisi) || ''), PALET_BGN.utama);
    p.utama = u; if (t.ornamenIkut) p.ornamen = u;
    return p;
  }
  function warnaKartu(atur, sppg, k) { return paletKartu(templatDari({ atur: atur }), sppg, k).utama; }
  /** Menyiapkan satu kartu: gambar, QR, warna. r = jawaban kartuData, k = satu petugas, ganti = {foto/logo resolusi tinggi}, t = template. */
  function siapkan(r, k, ganti, t) {
    ganti = ganti || {}; t = t || templatDari(r);
    var p = paletKartu(t, r.sppg, k);
    return Promise.all([siapHuruf(), t.tampil.LOGO_BGN ? muatGambar(ganti.bgn || r.logo_bgn) : null, t.tampil.LOGO_SPPG ? muatGambar(ganti.logo || r.sppg.logo_url) : null,
      t.tampil.FOTO ? muatGambar(ganti[k.orang_id] || k.foto) : null, adaQr(t) ? qrMatriks(k.kode || 'CONTOH') : null])
      .then(function (x) { return { r: r, k: k, t: t, bgn: x[1], logo: x[2], foto: x[3], qr: x[4], p: p, warna: p.utama }; });
  }
  A.tampil = function (atur, b) { return !!(atur && atur.tampil && atur.tampil[b]); };

  // ---------- teks ----------
  function huruf(c, s, berat, ukPt, keluarga) { var k = keluarga || HURUF, gaya = ''; if (/^italic /.test(k)) { gaya = 'italic '; k = k.slice(7); } c.font = gaya + berat + ' ' + (ukPt * PT * s).toFixed(2) + 'px ' + k; }
  function teksSpasi(c, t, x, y, spasi, rata) {
    t = String(t); var lebar = 0, i;
    for (i = 0; i < t.length; i++) lebar += c.measureText(t[i]).width + (i < t.length - 1 ? spasi : 0);
    var mulai = rata === 'tengah' ? x - lebar / 2 : rata === 'kanan' ? x - lebar : x;
    c.textAlign = 'left';
    for (i = 0; i < t.length; i++) { c.fillText(t[i], mulai, y); mulai += c.measureText(t[i]).width + spasi; }
    return lebar;
  }
  /** Teks kaya sederhana: *tebal*. Mengembalikan baris-baris potongan [{t, b}]. */
  function pecahKaya(c, teks, lebarMaks, s, ukPt, berat) {
    var pot = [], tebal = false;
    String(teks).split('*').forEach(function (bag, i) { if (i > 0) tebal = !tebal; bag.split(/(\s+)/).forEach(function (kata) { if (kata) pot.push({ t: kata, b: tebal }); }); });
    var baris = [[]], lebar = 0;
    pot.forEach(function (p) {
      huruf(c, s, p.b ? 700 : (berat || 500), ukPt);
      var w = c.measureText(p.t).width;
      if (/^\s+$/.test(p.t)) { if (baris[baris.length - 1].length) { baris[baris.length - 1].push(p); lebar += w; } return; }
      if (lebar + w > lebarMaks && baris[baris.length - 1].length) {
        var akhir = baris[baris.length - 1]; while (akhir.length && /^\s+$/.test(akhir[akhir.length - 1].t)) akhir.pop();
        baris.push([]); lebar = 0;
      }
      baris[baris.length - 1].push(p); lebar += w;
    });
    return baris;
  }
  function tulisKaya(c, baris, x, y, tinggiBaris, s, ukPt, warna, berat) {
    baris.forEach(function (b, i) {
      var xx = x;
      b.forEach(function (p) { huruf(c, s, p.b ? 700 : (berat || 500), ukPt); c.fillStyle = p.b ? '#1d1630' : warna; c.textAlign = 'left'; c.fillText(p.t, xx, y + i * tinggiBaris); xx += c.measureText(p.t).width; });
    });
  }
  function isiTemplat(t, d) {
    var s = String(t || '').replace(/\{(\w+)\}/g, function (_, k) { return d[k] || ''; });
    return s.split('\n').map(function (l) { return l.replace(/\s*·\s*(·\s*)+/g, ' · ').replace(/^\s*·\s*|\s*·\s*$/g, '').trim(); }).filter(Boolean);
  }

  // ---------- bentuk ----------
  function kotakBulat(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function gambarIkon(c, nama, cx, cy, ukuran, warna, tebal) {
    var p = new Path2D(IKON[nama] || IKON.perisai), sk = ukuran / 24;
    c.save(); c.translate(cx - ukuran / 2, cy - ukuran / 2); c.scale(sk, sk);
    c.strokeStyle = warna; c.lineWidth = tebal || 1.8; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(p); c.restore();
  }
  function ikonRfid(c, x, y, h, warna) {
    c.save(); c.strokeStyle = warna; c.fillStyle = warna; c.lineWidth = h * 0.09; c.lineCap = 'round';
    c.beginPath(); c.arc(x, y, h * 0.07, 0, Math.PI * 2); c.fill();
    [0.22, 0.37, 0.52].forEach(function (r) { c.beginPath(); c.arc(x, y, h * r, -Math.PI / 3.2, Math.PI / 3.2); c.stroke(); });
    c.restore();
  }
  function gambarCover(c, img, x, y, w, h) {
    var rs = img.width / img.height, rt = w / h, sw = img.width, sh = img.height, sx = 0, sy = 0;
    if (rs > rt) { sw = img.height * rt; sx = (img.width - sw) / 2; } else { sh = img.width / rt; sy = (img.height - sh) / 4; }
    c.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
  function gambarContain(c, img, x, y, w, h) {
    var sk = Math.min(w / img.width, h / img.height), ww = img.width * sk, hh = img.height * sk;
    c.drawImage(img, x + (w - ww) / 2, y + (h - hh) / 2, ww, hh);
  }
  function logoKosong(c, x, y, d, s) {
    c.save(); c.setLineDash([0.8 * s, 0.6 * s]); c.strokeStyle = '#a996c2'; c.lineWidth = 0.25 * s;
    c.beginPath(); c.arc(x + d / 2, y + d / 2, d / 2 - c.lineWidth, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    huruf(c, s, 700, 3.4); c.fillStyle = '#8a78a3'; c.textAlign = 'center'; c.fillText('LOGO', x + d / 2, y + d / 2 - 0.2 * s); c.fillText('SPPG', x + d / 2, y + d / 2 + 1.3 * s); c.restore();
  }

  // ---------- penggambar kartu (landscape & potret) ----------
  function ukuranKartu(t) { return t && t.orientasi === 'POTRET' ? [KH, KW] : [KW, KH]; }
  var UK_FOTO = { S: 0.86, M: 1, L: 1.14 }, UK_LOGO = { S: 8, M: 9.6, L: 11.2 }, UK_NAMA = { S: 8.6, M: 9.8, L: 11.2 };

  /** Menggambar satu sisi kartu ke canvas baru. o: { pxmm, bleed (mm), bulat, zonaChip } */
  function gambarSisi(d, sisi, o) {
    o = o || {};
    var t = d.t, uk = ukuranKartu(t), W = uk[0], H = uk[1];
    var s = o.pxmm || 12, b = o.bleed || 0, cv = document.createElement('canvas');
    cv.width = Math.round((W + 2 * b) * s); cv.height = Math.round((H + 2 * b) * s);
    var c = cv.getContext('2d'), X = function (mm) { return (mm + b) * s; };
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.textBaseline = 'alphabetic';
    if (o.bulat && t.sudut !== 'TEGAS') { kotakBulat(c, 0, 0, cv.width, cv.height, 3.18 * s); c.clip(); }
    c.fillStyle = d.p.latar; c.fillRect(0, 0, cv.width, cv.height);
    var g = { c: c, d: d, t: t, p: d.p, s: s, X: X, Y: X, b: b, cv: cv, W: W, H: H, potret: H > W };
    ornamenLatar(g);
    (sisi === 'belakang' ? belakang : depan)(g);
    bingkai(g);
    if (o.zonaChip) zonaChip(g);
    return cv;
  }
  function warnaTeks(g, a) { var c = g.c; c.fillStyle = g.p.teks; c.globalAlpha = a == null ? 1 : a; }
  function pulihAlpha(g) { g.c.globalAlpha = 1; }
  function ukurPas(g, teks, ukMaks, ukMin, lebarMm, berat, keluarga) {
    var uk = ukMaks; huruf(g.c, g.s, berat, uk, keluarga);
    while (g.c.measureText(teks).width > lebarMm * g.s && uk > ukMin) { uk -= 0.1; huruf(g.c, g.s, berat, uk, keluarga); }
    return uk;
  }
  function potongTeks(g, teks, lebarMm) { var x = String(teks || ''); while (x.length > 4 && g.c.measureText(x).width > lebarMm * g.s) x = x.slice(0, -2) + '…'; return x; }

  // ---------- ornamen, bingkai, zona chip ----------
  function ornamenLatar(g) {
    var c = g.c, s = g.s, X = g.X, Y = g.Y, W = g.W, H = g.H, o = g.p.ornamen, j = g.t.ornamen, m = Math.min(W, H);
    if (j === 'LENGKUNG') {
      c.save(); c.strokeStyle = o; c.fillStyle = o;
      c.globalAlpha = 0.07; c.lineWidth = 5 * s; c.beginPath(); c.arc(X(W + 4), Y(H * 0.62), m * 0.62 * s, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 0.13; c.lineWidth = 0.5 * s; c.beginPath(); c.arc(X(W + 4), Y(H * 0.62), (m * 0.62 + 4.2) * s, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 0.05; c.beginPath(); c.arc(X(-6), Y(H + 4), m * 0.45 * s, 0, Math.PI * 2); c.fill();
      c.restore();
    } else if (j === 'GEOMETRIS') {
      c.save(); c.strokeStyle = o; c.lineWidth = 0.25 * s; var r = 2.4, pusatY = H * (g.potret ? 0.62 : 0.7);
      for (var i = 0; i < 9; i++) for (var k = 0; k < 9; k++) {
        var cx = W - 1 - i * r * 1.5, cy = pusatY - 8 + k * r * 1.732 + (i % 2) * r * 0.866;
        var dx = W - cx, dy = cy - pusatY, jarak = Math.sqrt(dx * dx + dy * dy), a = 0.16 - jarak * 0.0085;
        if (a <= 0.012 || cy > H + r || cy < -r) continue;
        c.globalAlpha = a; c.beginPath();
        for (var q = 0; q < 6; q++) { var sd = Math.PI / 3 * q, px = X(cx + Math.cos(sd) * r * 0.92), py = Y(cy + Math.sin(sd) * r * 0.92); if (q) c.lineTo(px, py); else c.moveTo(px, py); }
        c.closePath(); c.stroke();
      }
      c.restore();
    }
  }
  function garisOrnamen(g, y) {
    if (g.t.ornamen !== 'GARIS') return;
    var c = g.c, s = g.s; c.save(); c.fillStyle = g.p.ornamen;
    c.fillRect(g.X(3), g.Y(y), (g.W - 6) * s, Math.max(1, 0.26 * s)); c.globalAlpha = 0.55; c.fillRect(g.X(3), g.Y(y + 0.65), (g.W - 6) * s, Math.max(1, 0.12 * s)); c.restore();
  }
  function bingkai(g) {
    if (g.t.bingkai === 'TANPA') return;
    var c = g.c, s = g.s, tb = g.t.bingkai === 'TEBAL' ? 0.8 : 0.35, m = 1.4 + tb / 2;
    c.save(); c.strokeStyle = g.p.ornamen; c.lineWidth = tb * s;
    kotakBulat(c, g.X(m), g.Y(m), (g.W - 2 * m) * s, (g.H - 2 * m) * s, (g.t.sudut === 'BULAT' ? 2.2 : 0.05) * s); c.stroke(); c.restore();
  }
  /** Panduan di editor saja (tidak ikut dicetak): area modul chip & lintasan antena di dalam kartu. */
  function zonaChip(g) {
    var c = g.c, s = g.s, X = g.X, Y = g.Y, W = g.W, H = g.H;
    c.save(); c.setLineDash([1.2 * s, 0.8 * s]); c.lineWidth = Math.max(1, 0.3 * s); c.strokeStyle = '#d85a30';
    kotakBulat(c, X(3), Y(3), (W - 6) * s, (H - 6) * s, 1.5 * s); c.stroke();
    var zx = g.potret ? W - 28.8 : 10.25, zy = g.potret ? 10.25 : 19.2, zw = g.potret ? 9.6 : 12.35, zh = g.potret ? 12.35 : 9.6;
    c.fillStyle = 'rgba(216,90,48,.12)'; kotakBulat(c, X(zx), Y(zy), zw * s, zh * s, 1 * s); c.fill(); c.stroke();
    c.setLineDash([]); huruf(c, s, 700, 3.6); c.fillStyle = '#b4441f'; c.textAlign = 'center';
    c.fillText('CHIP', X(zx + zw / 2), Y(zy + zh / 2 + 0.6)); c.textAlign = 'left'; c.fillText('ANTENA', X(4), Y(H - 4)); c.restore();
  }

  // ---------- kepala kartu ----------
  function logoKartu(g, img, x, y, lg, latarPutih, kosong) {
    var c = g.c, s = g.s, X = g.X, Y = g.Y;
    if (img) gambarLogo(c, img, X(x), Y(y), lg * s, lg * s); else if (kosong) logoKosong(c, X(x), Y(y), lg * s, s); // logo utuh, tanpa lapisan putih (1.34)
  }
  /** Menggambar kepala (logo, instansi, SPPG, yayasan/ID, alamat gaya kop). Mengembalikan tinggi kepala dalam mm. */
  /** Kepala gaya kop surat (1.34): logo utuh kiri-kanan; BADAN GIZI NASIONAL, National Nutrition Agency, SPPG, yayasan, alamat, telepon & email; garis ganda. */
  function kepalaKop(g) {
    var c = g.c, s = g.s, X = g.X, Y = g.Y, t = g.t, d = g.d, sp = d.r.sppg, at = d.r.atur || {}, W = g.W, p = g.p, tengah = X(W / 2);
    var adaB = !!t.tampil.LOGO_BGN, adaS = !!t.tampil.LOGO_SPPG, adaLogo = adaB || adaS, lg = UK_LOGO[t.ukuran.logo] + (g.potret ? 1 : 2.4);
    var judul = at.judul || 'BADAN GIZI NASIONAL', nmS = String(sp.nama || 'SPPG').toUpperCase();
    var k3 = [t.tampil.YAYASAN ? sp.yayasan : '', t.tampil.ID_SPPG && sp.id_sppg ? 'ID SPPG ' + sp.id_sppg : ''].filter(Boolean).join(' · ');
    var alamat = t.tampil.ALAMAT ? String(sp.alamat_kartu || sp.alamat || '') : '';
    var kontak = t.tampil.KONTAK ? [sp.telepon ? 'Telp. ' + P.hpTampil(sp.telepon) : '', sp.email ? 'Email: ' + sp.email : ''].filter(Boolean).join(' · ') : '';
    var baris = function (teks, uk, berat, warna, a, yy, miring) { huruf(c, s, berat, uk, miring ? 'italic ' + HURUF : HURUF); c.fillStyle = warna; c.globalAlpha = a; c.textAlign = 'center'; c.fillText(teks, tengah, Y(yy)); c.globalAlpha = 1; };
    var y, lebar, alamatB = [];
    if (!g.potret) {
      lebar = W - 2 * (3 + (adaLogo ? lg + 1.2 : 0));
      y = 3.9;
      ukurPas(g, judul, 6.2, 4.6, lebar, 800); c.fillStyle = p.teks; teksSpasi(c, judul, tengah, Y(y), 0.5 * s * PT, 'tengah');
      if (t.tampil.INGGRIS) { y += 2.0; huruf(c, s, 600, 3.9, 'italic ' + HURUF); c.fillStyle = p.utama; teksSpasi(c, 'NATIONAL NUTRITION AGENCY', tengah, Y(y), 0.35 * s * PT, 'tengah'); }
      y += 2.7; baris(nmS, ukurPas(g, nmS, 6.4, 4.4, lebar, 800), 800, p.utama, 1, y);
      if (k3) { y += 2.2; baris(k3, ukurPas(g, k3, 4.2, 3.3, lebar, 600), 600, p.teks, 0.8, y); }
      if (alamat) {
        var ukA = ukurPas(g, alamat, 3.9, 3.4, lebar, 500);
        if (c.measureText(alamat).width <= lebar * s) { y += 1.95; baris(alamat, ukA, 500, p.teks, 0.75, y); }
        else { alamatB = pecahKaya(c, alamat, lebar * s, s, 3.6, 500).slice(0, 2); alamatB.forEach(function (b) { y += 1.75; baris(b.map(function (q) { return q.t; }).join('').trim(), 3.6, 500, p.teks, 0.75, y); }); }
      }
      if (kontak) { y += 1.95; baris(kontak, ukurPas(g, kontak, 3.9, 3.3, lebar, 500), 500, p.teks, 0.75, y); }
      var tinggi = Math.max(y + 1.9, lg + 4);
      if (adaB) logoKartu(g, d.bgn, 3, (tinggi - 0.6 - lg) / 2, lg, false, false);
      if (adaS) logoKartu(g, d.logo, W - 3 - lg, (tinggi - 0.6 - lg) / 2, lg, false, true);
    } else {
      var lebarJ = W - 2 * (3 + (adaLogo ? lg + 0.8 : 0));
      if (adaB) logoKartu(g, d.bgn, 3, 2.6, lg, false, false);
      if (adaS) logoKartu(g, d.logo, W - 3 - lg, 2.6, lg, false, true);
      var tengahLogo = 2.6 + (adaLogo ? lg / 2 : 2);
      if (t.tampil.SPPG_TENGAH !== 0 && adaLogo) {
        // 1.40: "BADAN GIZI NASIONAL" lalu nama SPPG (≤ 2 baris) di tengah, di antara dua logo; tanpa baris bahasa Inggris.
        var ukJ = ukurPas(g, judul, 4.9, 3.2, lebarJ, 800), ukS = 4.6, bS;
        for (; ukS >= 3.0; ukS -= 0.2) { huruf(c, s, 800, ukS); bS = pecahKaya(c, nmS, lebarJ * s, s, ukS, 800); if (bS.length <= 2 && bS.every(function (b) { return c.measureText(b.map(function (q) { return q.t; }).join('').trim()).width <= lebarJ * s; })) break; }
        var tgS = ukS * PT * 1.05, tgJ = ukJ * PT * 1.05, totT = tgJ + 0.5 + bS.length * tgS, yy = tengahLogo - totT / 2 + tgJ * 0.78;
        huruf(c, s, 800, ukJ); c.fillStyle = p.teks; c.textAlign = 'center'; c.fillText(judul, tengah, Y(yy));
        yy += 0.5 + tgS * 0.2;
        bS.forEach(function (b) { yy += tgS * 0.9; baris(b.map(function (q) { return q.t; }).join('').trim(), ukS, 800, p.utama, 1, yy); });
        y = 2.6 + lg + 1.2; lebar = W - 6;
        if (k3) { y += 2.2; baris(k3, ukurPas(g, k3, 3.9, 3.0, lebar, 600), 600, p.teks, 0.8, y); }
        if (alamat) { alamatB = pecahKaya(c, alamat, lebar * s, s, 3.3, 500).slice(0, 2); alamatB.forEach(function (b) { y += 1.65; baris(b.map(function (q) { return q.t; }).join('').trim(), 3.3, 500, p.teks, 0.75, y); }); }
        if (kontak) { y += 1.75; baris(kontak, ukurPas(g, kontak, 3.5, 2.8, lebar, 500), 500, p.teks, 0.75, y); }
        tinggi = y + 1.8;
        c.fillStyle = p.utama; c.fillRect(X(3), Y(tinggi - 0.7), (W - 6) * s, 0.45 * s); c.fillRect(X(3), Y(tinggi), (W - 6) * s, 0.15 * s);
        return tinggi + 0.3;
      }
      ukurPas(g, judul, 5.6, 3.6, lebarJ, 800); c.fillStyle = p.teks; c.textAlign = 'center'; c.fillText(judul, tengah, Y(tengahLogo + (t.tampil.INGGRIS ? -0.2 : 0.7)));
      if (t.tampil.INGGRIS) { huruf(c, s, 600, Math.min(3.6, ukurPas(g, 'NATIONAL NUTRITION AGENCY', 3.6, 2.8, lebarJ, 600)), 'italic ' + HURUF); c.fillStyle = p.utama; c.fillText('NATIONAL NUTRITION AGENCY', tengah, Y(tengahLogo + 1.8)); }
      y = 2.6 + (adaLogo ? lg : 5) + 3.2; lebar = W - 6;
      baris(nmS, ukurPas(g, nmS, 6.6, 4.2, lebar, 800), 800, p.utama, 1, y);
      if (k3) { y += 2.3; baris(k3, ukurPas(g, k3, 4.2, 3.2, lebar, 600), 600, p.teks, 0.8, y); }
      if (alamat) { alamatB = pecahKaya(c, alamat, lebar * s, s, 3.6, 500).slice(0, 3); alamatB.forEach(function (b) { y += 1.8; baris(b.map(function (q) { return q.t; }).join('').trim(), 3.6, 500, p.teks, 0.75, y); }); }
      if (kontak) { y += 1.9; baris(kontak, ukurPas(g, kontak, 3.7, 3.0, lebar, 500), 500, p.teks, 0.75, y); }
      tinggi = y + 1.9;
    }
    c.fillStyle = p.utama; c.fillRect(X(3), Y(tinggi - 0.7), (W - 6) * s, 0.45 * s); c.fillRect(X(3), Y(tinggi), (W - 6) * s, 0.15 * s);
    return tinggi + 0.3;
  }
  function kepala(g) {
    if (g.t.kepala === 'KOP') return kepalaKop(g);
    var c = g.c, s = g.s, X = g.X, Y = g.Y, t = g.t, d = g.d, sp = d.r.sppg, at = d.r.atur || {}, W = g.W, p = g.p;
    var lg = UK_LOGO[t.ukuran.logo], penuh = t.kepala === 'PENUH', adaB = !!t.tampil.LOGO_BGN, adaS = !!t.tampil.LOGO_SPPG;
    var judul = at.judul || 'BADAN GIZI NASIONAL', nmS = String(sp.nama || 'SPPG').toUpperCase();
    var k3 = [t.tampil.YAYASAN ? sp.yayasan : '', t.tampil.ID_SPPG && sp.id_sppg ? 'ID SPPG ' + sp.id_sppg : ''].filter(Boolean).join(' · ');
    var alamat = t.tampil.ALAMAT ? String(sp.alamat_kartu || sp.alamat || '') : '';
    var cJudul = penuh ? '#fff' : p.teks, cNama = penuh ? '#fff' : p.utama, tengah = X(W / 2), tinggi, y, uk;
    var tulis = function (teks, warna, a, yy) { c.fillStyle = warna; c.globalAlpha = a; c.textAlign = 'center'; c.fillText(teks, tengah, Y(yy)); c.globalAlpha = 1; };
    if (!g.potret) {
      tinggi = Math.max(lg + 4.6, 9.2 + (k3 ? 2.4 : 0) + (alamat ? 2.3 : 0) + 3);
      if (penuh) { c.fillStyle = p.utama; c.fillRect(0, 0, g.cv.width, Y(tinggi)); }
      if (t.kepala === 'PITA') { c.fillStyle = p.utama; c.beginPath(); c.moveTo(X(W - 17), 0); c.lineTo(g.cv.width, 0); c.lineTo(g.cv.width, Y(17)); c.closePath(); c.fill(); }
      var ly = (tinggi - lg) / 2 - 0.2, lebarT = W - 2 * (3 + (adaB || adaS ? lg + 1.4 : 0));
      if (adaB) logoKartu(g, d.bgn, 3, ly, lg, penuh, false);
      if (adaS) logoKartu(g, d.logo, W - 3 - lg, ly, lg, penuh || t.kepala === 'PITA', true);
      var y0 = (tinggi - (9.2 + (k3 ? 2.4 : 0) + (alamat ? 2.3 : 0) - 3.4)) / 2 + 3.0;
      huruf(c, s, 800, 6.4); c.fillStyle = cJudul; teksSpasi(c, judul, tengah, Y(y0), 0.8 * s * PT * 1.1, 'tengah');
      uk = ukurPas(g, nmS, 6, 4.4, lebarT, 800); tulis(nmS, cNama, 1, y0 + 2.9); y = y0 + 2.9;
      if (k3) { ukurPas(g, k3, 4.5, 3.5, lebarT + 2, 500); y += 2.4; tulis(k3, penuh ? '#fff' : p.teks, penuh ? 0.85 : 0.62, y); }
      if (alamat) { ukurPas(g, alamat, 4.1, 3.2, lebarT + 2, 500); y += 2.3; tulis(potongTeks(g, alamat, lebarT + 2), penuh ? '#fff' : p.teks, penuh ? 0.85 : 0.62, y); }
    } else {
      var adaLogo = adaB || adaS, baris1 = 2.6 + (adaLogo ? lg : 3.4);
      var alamatB = [];
      if (alamat) { alamatB = pecahKaya(c, alamat, (W - 7) * s, s, 3.9, 500).slice(0, 2); }
      tinggi = baris1 + 3.6 + (k3 ? 2.5 : 0) + alamatB.length * 2.1 + 2.4;
      if (penuh) { c.fillStyle = p.utama; c.fillRect(0, 0, g.cv.width, Y(tinggi)); }
      if (t.kepala === 'PITA') { c.fillStyle = p.utama; c.beginPath(); c.moveTo(X(W - 13), 0); c.lineTo(g.cv.width, 0); c.lineTo(g.cv.width, Y(13)); c.closePath(); c.fill(); }
      if (adaB) logoKartu(g, d.bgn, 3, 2.6, lg, penuh, false);
      if (adaS) logoKartu(g, d.logo, W - 3 - lg, 2.6, lg, penuh || t.kepala === 'PITA', true);
      var lebarJ = W - 2 * (3 + (adaLogo ? lg + 1 : 0));
      ukurPas(g, judul, 6, 3.6, lebarJ, 800); c.fillStyle = cJudul; c.textAlign = 'center';
      c.fillText(judul, tengah, Y(adaLogo ? 2.6 + lg / 2 + 0.9 : 5));
      y = baris1 + 3.4; ukurPas(g, nmS, 6.8, 4.2, W - 6, 800); tulis(nmS, cNama, 1, y);
      if (k3) { ukurPas(g, k3, 4.5, 3.3, W - 6, 500); y += 2.5; tulis(k3, penuh ? '#fff' : p.teks, penuh ? 0.85 : 0.62, y); }
      alamatB.forEach(function (bar) { y += 2.1; huruf(c, s, 500, 3.9); tulis(bar.map(function (q) { return q.t; }).join('').trim(), penuh ? '#fff' : p.teks, penuh ? 0.85 : 0.62, y); });
    }
    if (!penuh) {
      var gr = c.createLinearGradient(X(3), 0, X(W - 3), 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.15, p.utama); gr.addColorStop(0.85, p.utama); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.55; c.fillStyle = gr; c.fillRect(X(3), Y(tinggi - 0.4), (W - 6) * s, 0.3 * s); c.globalAlpha = 1;
    } else if (p.sekunder !== p.utama) { c.fillStyle = p.sekunder; c.fillRect(0, Y(tinggi), g.cv.width, 0.6 * s); }
    return tinggi;
  }

  // ---------- badan depan ----------
  function fotoKartu(g, fx, fy, fw, fh) {
    var c = g.c, s = g.s, X = g.X, Y = g.Y, k = g.d.k, p = g.p, r = g.t.sudut === 'TEGAS' ? 0.5 : 1.8;
    c.save(); kotakBulat(c, X(fx - 0.8), Y(fy - 0.8), (fw + 1.6) * s, (fh + 1.6) * s, (r + 0.6) * s); c.fillStyle = p.utama; c.fill();
    kotakBulat(c, X(fx - 0.5), Y(fy - 0.5), (fw + 1) * s, (fh + 1) * s, (r + 0.3) * s); c.fillStyle = '#fff'; c.fill();
    kotakBulat(c, X(fx), Y(fy), fw * s, fh * s, r * s); c.clip();
    if (g.d.foto) gambarCover(c, g.d.foto, X(fx), Y(fy), fw * s, fh * s);
    else if (g.t.tampil.PAS_FOTO !== 0) { // 1.40: belum ada foto → kotak siap ditempel pas foto 3×4
      c.fillStyle = '#fff'; c.fillRect(X(fx), Y(fy), fw * s, fh * s);
      c.save(); c.strokeStyle = p.utama; c.globalAlpha = 0.55; c.lineWidth = 0.25 * s; c.setLineDash([0.9 * s, 0.7 * s]); c.strokeRect(X(fx + 0.8), Y(fy + 0.8), (fw - 1.6) * s, (fh - 1.6) * s); c.restore();
      c.fillStyle = p.utama; c.globalAlpha = 0.75; c.textAlign = 'center';
      var uk = Math.max(5, Math.min(9, fw * 0.36)), lh = uk * PT * 1.25;
      huruf(c, s, 800, uk); c.fillText('TEMPEL', X(fx + fw / 2), Y(fy + fh / 2 - lh * 0.6));
      huruf(c, s, 700, uk * 0.9); c.fillText('PAS FOTO', X(fx + fw / 2), Y(fy + fh / 2 + lh * 0.45));
      huruf(c, s, 800, uk * 1.1); c.fillText('3 × 4', X(fx + fw / 2), Y(fy + fh / 2 + lh * 1.55)); c.globalAlpha = 1; }
    else { c.fillStyle = '#fff'; c.fillRect(X(fx), Y(fy), fw * s, fh * s); c.globalAlpha = 0.13; c.fillStyle = p.utama; c.fillRect(X(fx), Y(fy), fw * s, fh * s); c.globalAlpha = 1;
      huruf(c, s, 800, Math.min(20, fw * 1.02)); c.fillStyle = p.utama; c.textAlign = 'center'; c.fillText(P.inisial(k.panggilan || k.nama || '?'), X(fx + fw / 2), Y(fy + fh / 2 + fw * 0.13)); }
    c.restore();
  }
  /** Mengukur blok identitas (label, nama ≤2 baris, jabatan, divisi, ID, berlaku). */
  function ukurBlok(g, lebar) {
    var c = g.c, s = g.s, t = g.t, k = g.d.k, at = g.d.r.atur || {};
    var nama = String(k.nama || '').toUpperCase(), ukN = UK_NAMA[t.ukuran.nama], bN;
    for (; ukN >= 6.2; ukN -= 0.2) { huruf(c, s, 800, ukN); bN = pecahKaya(c, nama, lebar * s, s, ukN, 800); if (bN.length <= 2) break; }
    var b = { lbl: (at.label || {})[k.kategori] || k.kategori || 'RELAWAN', bN: bN, ukN: ukN, tingN: ukN * PT * 1.08,
      jab: t.tampil.JABATAN ? (k.jabatan || (k.kategori === 'STAF' ? 'Staf' : 'Relawan')) : '', dv: t.tampil.DIVISI && k.divisi ? k.divisi : '', lebar: lebar };
    b.tinggi = 3.2 + 1.4 + bN.length * b.tingN + 0.6 + (b.jab ? 2.6 : 0) + (b.dv ? 2.3 : 0) + (t.tampil.ID ? 3.2 : 0) + (t.tampil.BERLAKU ? 2.4 : 0);
    return b;
  }
  function tulisBlok(g, b, x, y, tengah) {
    var c = g.c, s = g.s, X = g.X, Y = g.Y, t = g.t, k = g.d.k, p = g.p;
    huruf(c, s, 800, 5); var pl = c.measureText(b.lbl).width + b.lbl.length * 0.55 * s + 3.6 * s;
    var sw = 0; if (t.tampil.STATUS) { huruf(c, s, 800, 4.4); sw = c.measureText('AKTIF').width + 2.6 * s; }
    var lebarPil = pl + (sw ? sw + 1.2 * s : 0), px = tengah ? X(x) - lebarPil / 2 : X(x);
    kotakBulat(c, px, Y(y), pl, 3.2 * s, (t.sudut === 'TEGAS' ? 0.5 : 1.6) * s); c.fillStyle = p.utama; c.fill();
    huruf(c, s, 800, 5); c.fillStyle = '#fff'; teksSpasi(c, b.lbl, px + 1.8 * s, Y(y + 2.3), 0.55 * s, 'kiri');
    if (sw) { var sx = px + pl + 1.2 * s; huruf(c, s, 800, 4.4); kotakBulat(c, sx, Y(y + 0.2), sw, 2.8 * s, 1.4 * s); c.strokeStyle = '#16a34a'; c.lineWidth = 0.25 * s; c.stroke(); c.fillStyle = '#15803d'; c.textAlign = 'left'; c.fillText('AKTIF', sx + 1.3 * s, Y(y + 2.15)); }
    y += 3.2 + 1.4;
    var rata = tengah ? 'center' : 'left';
    b.bN.forEach(function (ln, i) { huruf(c, s, 800, b.ukN); warnaTeks(g, 1); c.textAlign = rata; c.fillText(ln.map(function (q) { return q.t; }).join('').trim(), X(x), Y(y + b.tingN * (i + 1) - b.tingN * 0.18)); });
    y += b.bN.length * b.tingN + 0.6;
    if (b.jab) { huruf(c, s, 600, 6.4); warnaTeks(g, 0.86); c.textAlign = rata; c.fillText(potongTeks(g, b.jab, b.lebar), X(x), Y(y + 2.2)); y += 2.6; }
    if (b.dv) { huruf(c, s, 500, 5.6); warnaTeks(g, 0.62); c.textAlign = rata; c.fillText(potongTeks(g, b.dv, b.lebar), X(x), Y(y + 2)); y += 2.3; }
    if (t.tampil.ID) {
      huruf(c, s, 700, 6.2, MONO); var wN = c.measureText(k.nomor || '').width; huruf(c, s, 700, 4.2); var wL = c.measureText('ID').width + 0.4 * s;
      var ix = tengah ? X(x) - (wL + 1.4 * s + wN) / 2 : X(x);
      c.fillStyle = p.sekunder !== '#ffffff' ? p.sekunder : p.teks; c.globalAlpha = 0.9; var wId = teksSpasi(c, 'ID', ix, Y(y + 2.8), 0.4 * s, 'kiri'); c.globalAlpha = 1;
      huruf(c, s, 700, 6.2, MONO); warnaTeks(g, 0.9); c.textAlign = 'left'; c.fillText(k.nomor || '', ix + wId + 1.4 * s, Y(y + 2.8)); y += 3.2;
    }
    if (t.tampil.BERLAKU) { huruf(c, s, 500, 4.6); warnaTeks(g, 0.62); c.textAlign = rata; c.fillText(k.berlaku ? 'Berlaku s.d. ' + P.tglIndo(k.berlaku) : 'Berlaku selama aktif', X(x), Y(y + 2.2)); }
    pulihAlpha(g);
  }
  function pitaBawah(g, py, ph) {
    var c = g.c, s = g.s, X = g.X, Y = g.Y, t = g.t, p = g.p, W = g.W, penuh = t.kepala === 'PENUH';
    if (penuh) { c.fillStyle = p.latar; c.fillRect(0, Y(py), g.cv.width, g.cv.height - Y(py)); c.globalAlpha = 0.1; c.fillStyle = p.utama; c.fillRect(0, Y(py), g.cv.width, g.cv.height - Y(py)); c.globalAlpha = 1; }
    else { c.fillStyle = p.utama; c.fillRect(0, Y(py), g.cv.width, g.cv.height - Y(py)); if (p.sekunder !== p.utama) { c.fillStyle = p.sekunder; c.fillRect(0, Y(py), g.cv.width, 0.5 * s); } }
    var tw = penuh ? p.utama : '#fff', mt = METODE[t.metode], uk = g.potret ? 4.4 : 5, rf = adaRfid(t);
    for (; uk > 3.4; uk -= 0.1) { huruf(c, s, 800, uk); var lebar = c.measureText('KARTU PETUGAS').width * 1.18 + c.measureText(mt).width + (rf ? 3.6 * s : 0); if (lebar < (W - 9) * s) break; }
    var by = py + ph / 2 + uk * PT * 0.36;
    huruf(c, s, 800, uk); c.fillStyle = tw; teksSpasi(c, 'KARTU PETUGAS', X(3.6), Y(by), uk * 0.2 * s * PT * 1.4, 'kiri');
    var wm = teksSpasi(c, mt, X(W - 3.6), Y(by), 0.3 * s, 'kanan');
    if (rf) ikonRfid(c, X(W - 3.6) - wm - 2.4 * s, Y(by - uk * PT * 0.35), (uk * 0.72) * s, tw);
  }
  function depan(g) {
    var t = g.t, W = g.W, H = g.H, adaFoto = !!t.tampil.FOTO;
    var kh = kepala(g); garisOrnamen(g, kh + 0.6);
    var ph = g.potret ? 7 : 6.4, py = H - ph, b;
    if (!g.potret) {
      var atas = kh + 3, bawah = py - 2.2, tersedia = bawah - atas;
      var fh = Math.min(24.5 * UK_FOTO[t.ukuran.foto], tersedia), fw = fh * 0.75, fx = 3.6, fy = atas + (tersedia - fh) / 2;
      var tx = adaFoto ? fx + fw + 3.4 : 5.5;
      b = ukurBlok(g, W - tx - 3.2);
      if (adaFoto) fotoKartu(g, fx, fy, fw, fh);
      tulisBlok(g, b, tx, Math.max(atas - 0.6, (adaFoto ? fy + fh / 2 : (atas + bawah) / 2) - b.tinggi / 2), false);
    } else {
      b = ukurBlok(g, W - (t.bingkai === 'TANPA' ? 6 : 8));
      var atas2 = kh + 3, bawah2 = py - 2.4, ruang = bawah2 - atas2;
      var fh2 = adaFoto ? Math.max(0, Math.min(31 * UK_FOTO[t.ukuran.foto], ruang - b.tinggi - 3)) : 0, fw2 = fh2 * 0.75;
      var total = (fh2 > 8 ? fh2 + 3 : 0) + b.tinggi, y = atas2 + Math.max(0, (ruang - total) / 2);
      if (fh2 > 8) { fotoKartu(g, (W - fw2) / 2, y, fw2, fh2); y += fh2 + 3; }
      tulisBlok(g, b, W / 2, y, true);
    }
    garisOrnamen(g, py - 1.7);
    pitaBawah(g, py, ph);
  }

  // ---------- belakang ----------
  function gambarQr(g, qx, qy, qw) {
    var c = g.c, s = g.s, X = g.X, Y = g.Y, q = g.d.qr;
    kotakBulat(c, X(qx), Y(qy), qw * s, qw * s, (g.t.sudut === 'TEGAS' ? 0.4 : 1.6) * s); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 0.3 * s; c.stroke();
    var n = q.getModuleCount(), sel = (qw - 3.2) / n; c.fillStyle = '#000';
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) if (q.isDark(i, j)) c.fillRect(X(qx + 1.6 + j * sel), Y(qy + 1.6 + i * sel), Math.ceil(sel * s * 100) / 100 + 0.4, Math.ceil(sel * s * 100) / 100 + 0.4);
  }
  function teksHilang(g) {
    var t = g.t, sp = g.d.r.sppg, k = g.d.k, personal = t.hilang.mode === 'PERSONAL';
    var tel = sp.telepon ? P.hpTampil(sp.telepon) : '';
    return isiTemplat(t.hilang.teks || (personal ? HILANG_PERSONAL : HILANG_UMUM), { nama_sppg: sp.nama || 'SPPG', telepon: tel, alamat: sp.alamat_kartu || sp.alamat || '',
      nama: k.nama || '', hp_pemilik: k.hp ? P.hpTampil(k.hp) : tel });
  }
  function pitaHilang(g, atas) {
    var c = g.c, s = g.s, X = g.X, Y = g.Y, W = g.W, H = g.H, p = g.p, bf = H - atas, baris = teksHilang(g), ukh = 4.75, semua;
    c.fillStyle = p.latar; c.fillRect(0, Y(atas), g.cv.width, g.cv.height - Y(atas));
    c.globalAlpha = 0.07; c.fillStyle = p.utama; c.fillRect(0, Y(atas), g.cv.width, g.cv.height - Y(atas)); c.globalAlpha = 1;
    c.fillStyle = p.utama; c.fillRect(0, Y(atas), g.cv.width, 0.5 * s);
    for (; ukh >= 3.4; ukh -= 0.1) { semua = []; baris.forEach(function (x) { semua = semua.concat(pecahKaya(c, x, (W - 6.8) * s, s, ukh)); }); if (semua.length * ukh * PT * 1.36 <= bf - 2.2) break; }
    var th = ukh * PT * 1.36, y0 = atas + 0.5 + (bf - 0.5 - semua.length * th) / 2 + th * 0.78;
    tulisKaya(c, semua, X(3.4), Y(y0), th * s, s, ukh, p.teks, 500);
  }
  /** Petunjuk bernomor + peringatan berikon di area (x, y, lebar, tinggiMaks). */
  function petunjukPeringatan(g, x, y, lebar, tinggiMaks, kolomMaks) {
    var c = g.c, s = g.s, X = g.X, Y = g.Y, t = g.t, p = g.p, pet = petunjukTemplat(t), per = t.peringatan, adaIkon = per.length > 0;
    var kol = Math.min(per.length, kolomMaks || 5) || 1, barisIkon = adaIkon ? Math.ceil(per.length / kol) : 0, uk = 5.0, susun, TB = 8.2; // 1.34: lebih kecil & ringkas
    for (; uk >= 3.6; uk -= 0.1) {
      susun = pet.map(function (x2) { return pecahKaya(c, x2, (lebar - 2.8) * s, s, uk); });
      var tb = susun.reduce(function (a, x2) { return a + x2.length; }, 0) * uk * PT * 1.26 + pet.length * 0.35;
      if (2.5 + tb + (adaIkon ? 1.3 + 2.7 + barisIkon * TB : 0) <= tinggiMaks) break;
    }
    huruf(c, s, 800, 4.5); c.fillStyle = p.utama; teksSpasi(c, 'PETUNJUK ABSENSI', X(x), Y(y + 1.7), 0.42 * s, 'kiri'); y += 2.5;
    var tl = uk * PT * 1.26;
    susun.forEach(function (bar, i) {
      huruf(c, s, 700, uk); c.fillStyle = p.teks; c.textAlign = 'left'; c.fillText((i + 1) + '.', X(x), Y(y + tl * 0.82));
      tulisKaya(c, bar, X(x + 2.7), Y(y + tl * 0.82), tl * s, s, uk, p.teks, 500);
      y += bar.length * tl + 0.35;
    });
    if (!adaIkon) return;
    y += 1.3; huruf(c, s, 800, 4.5); c.fillStyle = '#b42318'; teksSpasi(c, t.peringatanJudul || 'PERHATIAN! WAJIB DIPATUHI', X(x), Y(y + 1.7), 0.4 * s, 'kiri'); y += 2.7;
    var lk = lebar / kol;
    per.forEach(function (q, i) {
      var cc = i % kol, rr = Math.floor(i / kol), sisa = per.length - rr * kol, isi = Math.min(kol, sisa), geser = (kol - isi) * lk / 2;
      var cx = x + geser + lk * cc + lk / 2, cy = y + rr * TB + 2.7;
      c.fillStyle = '#fdecea'; c.beginPath(); c.arc(X(cx), Y(cy), 2.7 * s, 0, Math.PI * 2); c.fill();
      gambarIkon(c, q.ikon, X(cx), Y(cy), 3.4 * s, '#b42318', 1.9);
      var lb = String(q.teks || ''), ukl = 4.0; huruf(c, s, 700, ukl); while (c.measureText(lb).width > (lk - 0.6) * s && ukl > 3.1) { ukl -= 0.1; huruf(c, s, 700, ukl); }
      c.fillStyle = p.teks; c.globalAlpha = 0.85; c.textAlign = 'center'; c.fillText(lb, X(cx), Y(cy + 4.5)); c.globalAlpha = 1;
    });
  }
  function belakang(g) {
    var c = g.c, s = g.s, X = g.X, Y = g.Y, t = g.t, k = g.d.k, p = g.p, W = g.W, H = g.H, qr = adaQr(t) && g.d.qr;
    var judulQr = 'QR ABSENSI', nomor = (k.nomor || '') + ' · kartu ' + (k.kartu_ke || 1);
    if (!g.potret) {
      var bf = 10.6, atasBf = H - bf;
      if (qr) {
        var qw = 23.5, qx = W - 3.4 - qw, qy = 3;
        gambarQr(g, qx, qy, qw);
        huruf(c, s, 800, 4.8); c.fillStyle = p.utama; teksSpasi(c, judulQr, X(qx + qw / 2), Y(qy + qw + 2.4), 0.45 * s, 'tengah');
        huruf(c, s, 600, 4.6, MONO); warnaTeks(g, 0.8); c.textAlign = 'center'; c.fillText(nomor, X(qx + qw / 2), Y(qy + qw + 4.5)); pulihAlpha(g);
        petunjukPeringatan(g, 3.4, 3, 51.6, atasBf - 3 - 1.2, 5);
      } else {
        huruf(c, s, 600, 4.4, MONO); warnaTeks(g, 0.7); c.textAlign = 'right'; c.fillText(nomor, X(W - 3.4), Y(4.9)); pulihAlpha(g);
        petunjukPeringatan(g, 3.4, 3, W - 6.8, atasBf - 3 - 1.2, 5);
      }
      garisOrnamen(g, atasBf - 1.5);
      pitaHilang(g, atasBf);
    } else {
      var bf2 = 14, atas2 = H - bf2, y = 3.4;
      if (qr) {
        var qw2 = 25, qx2 = (W - qw2) / 2;
        gambarQr(g, qx2, y, qw2);
        huruf(c, s, 800, 4.8); c.fillStyle = p.utama; teksSpasi(c, judulQr, X(W / 2), Y(y + qw2 + 2.5), 0.45 * s, 'tengah');
        huruf(c, s, 600, 4.6, MONO); warnaTeks(g, 0.8); c.textAlign = 'center'; c.fillText(nomor, X(W / 2), Y(y + qw2 + 4.7)); pulihAlpha(g);
        y += qw2 + 7;
      } else { huruf(c, s, 600, 4.6, MONO); warnaTeks(g, 0.75); c.textAlign = 'center'; c.fillText(nomor, X(W / 2), Y(y + 1.8)); pulihAlpha(g); y += 4.4; }
      petunjukPeringatan(g, 3.4, y, W - 6.8, atas2 - y - 1.2, t.peringatan.length === 4 ? 4 : 3);
      garisOrnamen(g, atas2 - 1.5);
      pitaHilang(g, atas2);
    }
  }

  // ---------- PDF (gambar JPEG per halaman, tanpa pustaka) ----------
  function jpegDari(cv, mutu) {
    return new Promise(function (ok, gagal) { cv.toBlob(function (bl) { if (!bl) return gagal(new Error('Gambar tidak bisa dibuat.')); bl.arrayBuffer().then(function (ab) { ok({ data: new Uint8Array(ab), wpx: cv.width, hpx: cv.height }); }, gagal); }, 'image/jpeg', mutu || 0.92); });
  }
  function pdfDari(halaman) {
    var enc = new TextEncoder(), bag = [], off = [], pos = 0;
    function tulis(x) { var b = typeof x === 'string' ? enc.encode(x) : x; bag.push(b); pos += b.length; }
    function obj(id, isi) { off[id] = pos; tulis(id + ' 0 obj\n'); isi(); tulis('\nendobj\n'); }
    tulis('%PDF-1.4\n'); tulis(new Uint8Array([37, 226, 227, 207, 211, 10]));
    var n = halaman.length, kids = [];
    for (var i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
    obj(1, function () { tulis('<< /Type /Catalog /Pages 2 0 R >>'); });
    obj(2, function () { tulis('<< /Type /Pages /Count ' + n + ' /Kids [' + kids.join(' ') + '] >>'); });
    halaman.forEach(function (h, i) {
      var p = 3 + i * 3, w = (h.wmm * 72 / 25.4).toFixed(2), t = (h.hmm * 72 / 25.4).toFixed(2), isi = 'q ' + w + ' 0 0 ' + t + ' 0 0 cm /Im0 Do Q';
      obj(p, function () { tulis('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + w + ' ' + t + '] /Resources << /XObject << /Im0 ' + (p + 2) + ' 0 R >> >> /Contents ' + (p + 1) + ' 0 R >>'); });
      obj(p + 1, function () { tulis('<< /Length ' + isi.length + ' >>\nstream\n' + isi + '\nendstream'); });
      obj(p + 2, function () { tulis('<< /Type /XObject /Subtype /Image /Width ' + h.wpx + ' /Height ' + h.hpx + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + h.data.length + ' >>\nstream\n'); tulis(h.data); tulis('\nendstream'); });
    });
    var xref = pos, jml = 3 + n * 3;
    tulis('xref\n0 ' + jml + '\n0000000000 65535 f \n');
    for (var k = 1; k < jml; k++) tulis(('000000000' + off[k]).slice(-10) + ' 00000 n \n');
    tulis('trailer\n<< /Size ' + jml + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(bag, { type: 'application/pdf' });
  }
  /** 1.45.1: garis potong putus-putus abu-abu tepat di tepi kartu, supaya batas potong terlihat di kartu berlatar putih. */
  function garisPotongKartu(c, x, y, w, h, s) {
    c.save(); c.setLineDash([1.3 * s, 0.9 * s]); c.strokeStyle = '#8a93a6'; c.lineWidth = Math.max(1, 0.22 * s); c.strokeRect(x, y, w, h); c.restore();
  }
  function tandaPotong(c, x, y, w, h, s, b) {
    c.strokeStyle = '#000'; c.lineWidth = Math.max(1, 0.15 * s); var g = (b + 1) * s, l = 3 * s;
    [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(function (p, i) {
      var sx = i % 2 ? 1 : -1, sy = i < 2 ? -1 : 1;
      c.beginPath(); c.moveTo(p[0] + sx * g, p[1]); c.lineTo(p[0] + sx * (g + l), p[1]); c.stroke();
      c.beginPath(); c.moveTo(p[0], p[1] + sy * g); c.lineTo(p[0], p[1] + sy * (g + l)); c.stroke();
    });
  }
  /** Foto & logo resolusi tinggi untuk cetak (dari Drive Portal), diambil per 10 orang supaya jawaban server tidak terlalu besar. */
  function ambilGambarCetak(daftar) {
    var ids = daftar.map(function (k) { return k.orang_id; }).filter(function (x) { return x && x !== 'contoh' && x.charAt(0) !== '_'; }), potong = [], hasil = {};
    for (var i = 0; i < ids.length; i += 10) potong.push(ids.slice(i, i + 10));
    if (!potong.length) potong.push([]);
    return potong.reduce(function (pr, isi, n) {
      return pr.then(function () { return P.api('kartuGambar', { orang_ids: isi, logo: n === 0 }).then(function (g) { Object.assign(hasil, g || {}); }, function () {}); });
    }, Promise.resolve()).then(function () { return hasil; });
  }
  /** Membuat file cetak sesuai Pengaturan › Kartu › File cetak. t = template (kosong = template bawaan). kemajuan(n, total). */
  function buatFileCetak(r, daftar, kemajuan, t) {
    t = t || templatDari(r);
    var ct = r.atur.cetak || {}, tata = ct.tata || 'PER_KARTU', halaman = [], ganti = {}, uk = ukuranKartu(t), KWt = uk[0], KHt = uk[1];
    return ambilGambarCetak(daftar).then(function (g) {
      ganti = g || {};
      if (tata === 'PER_KARTU') {
        var b = Math.max(0, Math.min(5, Number(ct.bleed) || 0)), s = 23.62; // 600 dpi
        return daftar.reduce(function (pr, k, i) {
          return pr.then(function () { return siapkan(r, k, ganti, t); }).then(function (d) {
            kemajuan && kemajuan(i + 1, daftar.length);
            return ['depan', 'belakang'].reduce(function (p2, sisi) { return p2.then(function () { var cv = gambarSisi(d, sisi, { pxmm: s, bleed: b }); return jpegDari(cv, 0.95).then(function (j) { cv.width = 0; j.wmm = KWt + 2 * b; j.hmm = KHt + 2 * b; halaman.push(j); }); }); }, Promise.resolve());
          });
        }, Promise.resolve());
      }
      // lembar A4 (8 sisi landscape / 9 sisi potret, atau kustom)
      var ku = ct.kustom || [], b2 = tata === 'A4_8' ? Math.max(0, Math.min(5, Number(ct.bleed) || 0)) : 0, potret = KHt > KWt;
      var kol = tata === 'A4_8' ? (potret ? 3 : 2) : (ku[0] || 2), brs = tata === 'A4_8' ? (potret ? 3 : 4) : (ku[1] || 5);
      var KWb = KWt + 2 * b2, KHb = KHt + 2 * b2, gx = tata === 'A4_8' ? 6 : (ku[4] || 0), gy = tata === 'A4_8' ? 6 : (ku[5] || 0);
      var kx = tata === 'A4_8' ? (210 - (kol * KWb + (kol - 1) * gx)) / 2 : (ku[2] || 0), ky = tata === 'A4_8' ? (297 - (brs * KHb + (brs - 1) * gy)) / 2 : (ku[3] || 0);
      var per = kol * brs, s2 = 14, lembar = []; // ±355 dpi: tajam, tetap aman untuk memori HP
      // 1.44.1: BERDAMPINGAN (bawaan) = depan lalu belakang tiap kartu bersebelahan di lembar yang sama (cetak satu sisi);
      // BOLAK_BALIK = depan di halaman ganjil, belakang dicerminkan di halaman genap (cetak dua sisi).
      if (ct.susun !== 'BOLAK_BALIK') {
        var slot = per - (per % 2), perKartu = Math.max(1, slot / 2); // jumlah slot genap supaya pasangan tidak terpisah halaman
        for (var j0 = 0; j0 < daftar.length; j0 += perKartu) lembar.push(daftar.slice(j0, j0 + perKartu));
        return lembar.reduce(function (pr, isi, li) {
          return pr.then(function () { return Promise.all(isi.map(function (k) { return siapkan(r, k, ganti, t); })); }).then(function (ds) {
            kemajuan && kemajuan(Math.min((li + 1) * perKartu, daftar.length), daftar.length);
            var cv = document.createElement('canvas'); cv.width = Math.round(210 * s2); cv.height = Math.round(297 * s2);
            var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
            ds.forEach(function (d, n) {
              ['depan', 'belakang'].forEach(function (sisi, m) {
                var i = n * 2 + m, cc = i % kol, rr = Math.floor(i / kol), x = kx + cc * (KWb + gx), y = ky + rr * (KHb + gy);
                var kc = gambarSisi(d, sisi, { pxmm: s2, bleed: b2, bulat: !b2 });
                c.drawImage(kc, x * s2, y * s2); kc.width = 0;
                if (ct.tanda) { if (tata === 'A4_8') tandaPotong(c, (x + b2) * s2, (y + b2) * s2, KWt * s2, KHt * s2, s2, b2); garisPotongKartu(c, (x + b2) * s2, (y + b2) * s2, KWt * s2, KHt * s2, s2); }
              });
            });
            return jpegDari(cv, 0.93).then(function (j) { cv.width = 0; j.wmm = 210; j.hmm = 297; halaman.push(j); });
          });
        }, Promise.resolve());
      }
      for (var i0 = 0; i0 < daftar.length; i0 += per) lembar.push(daftar.slice(i0, i0 + per));
      return lembar.reduce(function (pr, isi, li) {
        return pr.then(function () { return Promise.all(isi.map(function (k) { return siapkan(r, k, ganti, t); })); }).then(function (ds) {
          kemajuan && kemajuan(Math.min((li + 1) * per, daftar.length), daftar.length);
          return ['depan', 'belakang'].reduce(function (p2, sisi) {
            return p2.then(function () {
              var cv = document.createElement('canvas'); cv.width = Math.round(210 * s2); cv.height = Math.round(297 * s2);
              var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
              ds.forEach(function (d, i) {
                var cc = i % kol, rr = Math.floor(i / kol), x = kx + cc * (KWb + gx), y = ky + rr * (KHb + gy);
                if (sisi === 'belakang') x = 210 - x - KWb;
                var kc = gambarSisi(d, sisi, { pxmm: s2, bleed: b2, bulat: !b2 });
                c.drawImage(kc, x * s2, y * s2); kc.width = 0;
                if (ct.tanda) { if (tata === 'A4_8') tandaPotong(c, (x + b2) * s2, (y + b2) * s2, KWt * s2, KHt * s2, s2, b2); garisPotongKartu(c, (x + b2) * s2, (y + b2) * s2, KWt * s2, KHt * s2, s2); }
              });
              return jpegDari(cv, 0.93).then(function (j) { cv.width = 0; j.wmm = 210; j.hmm = 297; halaman.push(j); });
            });
          }, Promise.resolve());
        });
      }, Promise.resolve());
    }).then(function () { return pdfDari(halaman); });
  }

  // ---------- poster A5 ----------
  // 1.49.2: desain baru — kop seperti kop surat (logo & identitas dari Pengaturan › Kop surat), pita judul biru tua + emas,
  // langkah bergambar, arti bunyi bip sesuai alat SIPRES, keterangan layar, kotak PERHATIAN berikon, kaki kontak.
  var BUNYI_POSTER = [
    { pola: 'P', warna: '#16a34a', judul: '1 bip panjang', arti: 'Absen MASUK tercatat', ket: 'Nama, jam masuk, dan tepat waktu/terlambat tampil di layar.' },
    { pola: 'PP', warna: '#2563eb', judul: '2 bip panjang', arti: 'Absen PULANG tercatat', ket: 'Lama kerja hari ini tampil di layar.' },
    { pola: 'pp', warna: '#d97706', judul: '2 bip pendek', arti: 'Perhatian, baca layar', ket: 'Sudah absen (tidak dobel), pulang awal, atau internet putus (absen tersimpan).' },
    { pola: 'ppp', warna: '#dc2626', judul: '3 bip pendek', arti: 'Absen ditolak', ket: 'Alasan tampil di layar; bila perlu hubungi Admin.' },
    { pola: 'Pppp', warna: '#7c3aed', judul: '1 panjang + 3 pendek', arti: 'Kartu belum terdaftar', ket: 'Serahkan kartu ke Admin untuk didaftarkan.' }
  ];
  var LAYAR_POSTER = [
    ['PULANG AWAL? TEMPEL LAGI', 'Tempel lagi dalam 90 detik bila memang pulang.'],
    ['SUDAH ABSEN', 'Absen sudah tercatat, tidak perlu diulang.'],
    ['TERSIMPAN OFFLINE', 'Dikirim otomatis saat Wi-Fi tersambung.'],
    ['ALAT SIAGA · DI LUAR JAM', 'Absen hanya bisa pada jam shift.']
  ];
  function ikonLangkah(t, i) {
    t = String(t || '').toLowerCase();
    if (/qr/.test(t)) return 'qr';
    if (/bip|bunyi/.test(t)) return 'bunyi';
    if (/status|berhasil|tercatat|layar|pastikan/.test(t)) return 'centang';
    if (/portal|aplikasi|hp\b/.test(t)) return 'layar';
    if (/tempel|kartu|rfid/.test(t)) return 'kartu';
    return ['kartu', 'bunyi', 'centang', 'layar', 'jam'][i % 5];
  }
  /** Pola bunyi digambar: P = bip panjang (batang), p = bip pendek (titik). Mengembalikan lebar px. */
  function polaBip(c, x, cy, s, pola, warna) {
    var xx = x, t = 2.6 * s;
    pola.split('').forEach(function (b) {
      c.fillStyle = warna;
      if (b === 'P') { kotakBulat(c, xx, cy - t / 2, 7.2 * s, t, t / 2); c.fill(); xx += 7.2 * s + 1.5 * s; }
      else { c.beginPath(); c.arc(xx + t / 2, cy, t / 2, 0, Math.PI * 2); c.fill(); xx += t + 1.5 * s; }
    });
    return xx - x - 1.5 * s;
  }
  /** Judul bagian: garis emas pendek + teks berspasi. */
  function judulBagian(c, s, x, y, teks, warna, garis) {
    c.fillStyle = garis || EMAS; kotakBulat(c, x, y - 3.2 * s, 1.4 * s, 4.2 * s, 0.7 * s); c.fill();
    huruf(c, s, 800, 9.6); c.fillStyle = warna || NAVY_TUA; teksSpasi(c, teks, x + 3.4 * s, y, 0.45 * s, 'kiri');
  }
  function buatPoster(r) {
    var s = 12, W = 148, H = 210, at = r.atur || {}, sp = r.sppg || {};
    var M = function (mm) { return mm * s; };
    var kop = P.api('kopData', {}).then(function (k) { return k; }, function () { return null; });
    var hd = P.api('kartuGambar', { orang_ids: [], logo: true }).then(function (g) { return g || {}; }, function () { return {}; });
    return Promise.all([siapHuruf(), kop, hd]).then(function (a) {
      var k = a[1] || {}, g = a[2] || {}, st = k.setelan || { logoBgn: true, logoSppg: true, logoYayasan: false, posisi: 'kiri-kanan', inggris: true, warna: '#0b1f4d' };
      var pf = k.profil || {}, warnaKop = /^#[0-9a-f]{6}$/i.test(st.warna || '') ? st.warna : '#0b1f4d';
      var sumber = [st.logoBgn ? (g.bgn || r.logo_bgn || k.logoBgn) : null, st.logoSppg ? (g.logo || sp.logo_url || pf.logo_url) : null, st.logoYayasan ? pf.logo_yayasan_url : null];
      return Promise.all(sumber.map(muatGambar)).then(function (lg) { return { k: k, st: st, pf: pf, warnaKop: warnaKop, lg: lg }; });
    }).then(function (o) {
      var cv = document.createElement('canvas'); cv.width = W * s; cv.height = H * s;
      var c = cv.getContext('2d'); c.textBaseline = 'alphabetic';
      c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
      var nama = String(sp.nama || o.pf.nama || 'SPPG'), yay = sp.yayasan || o.pf.yayasan || '', telp = sp.telepon || o.pf.telepon || '', email = sp.email || o.pf.email || '';
      var alamat = String(o.k.alamatLengkap || sp.alamat_kartu || sp.alamat || '').trim();

      // ===== 1. KOP (mengikuti kop surat) =====
      var kiri = [], kanan = [], dL = 19, yK = 5.5;
      if (o.lg[0]) kiri.push(o.lg[0]);
      [o.lg[1], o.lg[2]].forEach(function (im) { if (im) (o.st.posisi === 'kiri-kanan' ? kanan : kiri).push(im); });
      var lebarKiri = kiri.length ? kiri.length * dL + (kiri.length - 1) * 2 : 0, lebarKanan = kanan.length ? kanan.length * dL + (kanan.length - 1) * 2 : 0;
      kiri.forEach(function (im, i) { gambarLogo(c, im, M(8 + i * (dL + 2)), M(yK), M(dL), M(dL)); });
      kanan.forEach(function (im, i) { gambarLogo(c, im, M(W - 8 - lebarKanan + i * (dL + 2)), M(yK), M(dL), M(dL)); });
      var tepi = Math.max(lebarKiri, lebarKanan), xT0 = 8 + (tepi ? tepi + 3 : 0), xT1 = W - 8 - (tepi ? tepi + 3 : 0), lebarT = xT1 - xT0, cxT = (xT0 + xT1) / 2;
      var bk = [{ t: String(at.judul || 'BADAN GIZI NASIONAL').toUpperCase(), b: 800, mx: 12.5, mn: 9, w: o.warnaKop, sp: 0.35 }];
      if (o.st.inggris !== false) bk.push({ t: 'NATIONAL NUTRITION AGENCY', b: 600, mx: 6.6, mn: 5.6, w: o.warnaKop, sp: 0.6, f: 'italic ' + HURUF });
      bk.push({ t: nama.toUpperCase(), b: 800, mx: 10.5, mn: 7.2, w: o.warnaKop, jarak: 0.8 });
      if (yay) bk.push({ t: yay, b: 700, mx: 8.4, mn: 6.4, w: '#1f2937' });
      if (alamat) bk.push({ t: alamat, b: 500, mx: 6.4, mn: 5.6, w: '#374151', bungkus: 2 });
      var kontak = [telp ? 'Telp. ' + P.hpTampil(telp) : '', email ? 'Email: ' + email : ''].filter(Boolean).join(' · ');
      if (kontak) bk.push({ t: kontak, b: 500, mx: 6.4, mn: 5.6, w: '#374151' });
      var isiK = [];
      bk.forEach(function (z) {
        var uk = z.mx; huruf(c, s, z.b, uk, z.f);
        while (uk > z.mn && c.measureText(z.t).width + (z.sp ? z.t.length * z.sp * s : 0) > M(lebarT)) { uk -= 0.2; huruf(c, s, z.b, uk, z.f); }
        var pot = [z.t];
        if (z.bungkus && c.measureText(z.t).width > M(lebarT)) { // alamat: kecilkan sampai muat 2 baris, baru boleh 3 baris
          uk = z.mx; huruf(c, s, z.b, uk, z.f); pot = pecahPolos(c, z.t, M(lebarT));
          while (pot.length > z.bungkus && uk > 5.2) { uk -= 0.2; huruf(c, s, z.b, uk, z.f); pot = pecahPolos(c, z.t, M(lebarT)); }
          pot = pot.slice(0, z.bungkus + 1);
        }
        pot.forEach(function (t, j) { isiK.push({ t: t, uk: uk, z: z, tinggi: uk * PT * 1.3 + (j === 0 && z.jarak ? z.jarak : 0) }); });
      });
      var tinggiK = isiK.reduce(function (n, z) { return n + z.tinggi; }, 0), yy = yK + dL / 2 - tinggiK / 2;
      isiK.forEach(function (z) {
        yy += z.tinggi; huruf(c, s, z.z.b, z.uk, z.z.f); c.fillStyle = z.z.w;
        var t = z.t; while (c.measureText(t).width > M(lebarT) && t.length > 4) t = t.slice(0, -2) + '…';
        if (z.z.sp) teksSpasi(c, t, M(cxT), M(yy - z.tinggi * 0.24), z.z.sp * s, 'tengah');
        else { c.textAlign = 'center'; c.fillText(t, M(cxT), M(yy - z.tinggi * 0.24)); c.textAlign = 'left'; }
      });
      var yG = Math.max(yK + dL, yy) + 2;
      c.fillStyle = o.warnaKop; c.fillRect(M(8), M(yG), M(W - 16), M(0.9)); c.fillRect(M(8), M(yG + 1.4), M(W - 16), M(0.3));

      // ===== 2. PITA JUDUL =====
      var yJ = yG + 3.4, hJ = 17;
      c.save(); kotakBulat(c, M(8), M(yJ), M(W - 16), M(hJ), M(3.2)); c.clip(); latarPanel(c, M(8), M(yJ), M(W - 16), M(hJ), s); c.restore();
      c.fillStyle = EMAS; c.fillRect(M(8), M(yJ + hJ - 1.1), M(W - 16), M(1.1));
      var cxR = W - 8 - 13, cyR = yJ + hJ / 2;
      [[8.2, 'rgba(244,185,56,.16)'], [6.3, 'rgba(244,185,56,.28)']].forEach(function (z) { c.fillStyle = z[1]; c.beginPath(); c.arc(M(cxR), M(cyR), M(z[0]), 0, Math.PI * 2); c.fill(); });
      c.strokeStyle = EMAS; c.lineWidth = M(0.5); c.beginPath(); c.arc(M(cxR), M(cyR), M(6.3), 0, Math.PI * 2); c.stroke();
      ikonRfid(c, M(cxR - 2.4), M(cyR), M(8.6), '#fff');
      huruf(c, s, 700, 6.6); c.fillStyle = EMAS; teksSpasi(c, 'SIPRES · SISTEM PRESENSI SPPG', M(14), M(yJ + 5.2), M(0.45), 'kiri');
      pasHuruf(c, s, 'PETUNJUK ABSENSI', 800, 17, 13, M(W - 16 - 34)); c.fillStyle = '#fff'; c.fillText('PETUNJUK ABSENSI', M(14), M(yJ + 11.4));
      huruf(c, s, 700, 7.4); c.fillStyle = TEKS_LEMBUT; teksSpasi(c, 'PETUGAS & RELAWAN SPPG · TEMPEL KARTU, TUNGGU BIP', M(14), M(yJ + 14.6), M(0.3), 'kiri');

      // ===== 3. CARA ABSEN (langkah bergambar) =====
      var y = yJ + hJ + 5.8;
      judulBagian(c, s, M(8), M(y), 'CARA ABSEN');
      var pet = (at.poster && at.poster.petunjuk && at.poster.petunjuk.length ? at.poster.petunjuk : ['Tempelkan kartu pada alat absen saat masuk dan pulang.', 'Tunggu bunyi bip dan baca pesan di layar.', 'Alat bermasalah? Pindai QR Code kartu sebagai cadangan.']).slice(0, 4);
      var n = pet.length, gap = 3, kw = (W - 16 - gap * (n - 1)) / n, yL = y + 3.6, uk = n >= 4 ? 6.6 : 7.4, tb = uk * PT * 1.32;
      huruf(c, s, 600, uk);
      var barL = pet.map(function (t) { return pecahPolos(c, String(t).replace(/\*/g, ''), M(kw - 5)).slice(0, 6); });
      var maksB = barL.reduce(function (m, b) { return Math.max(m, b.length); }, 1), hL = 14.4 + maksB * tb + 2.4;
      pet.forEach(function (t, i) {
        var x = 8 + i * (kw + gap);
        kotakBulat(c, M(x), M(yL), M(kw), M(hL), M(2.6)); c.fillStyle = '#f2f6fd'; c.fill(); c.strokeStyle = '#d8e3f6'; c.lineWidth = M(0.25); c.stroke();
        var cx = x + kw / 2, cy = yL + 7;
        c.fillStyle = NAVY; c.beginPath(); c.arc(M(cx), M(cy), M(4.8), 0, Math.PI * 2); c.fill();
        ikon2(c, ikonLangkah(t, i), M(cx), M(cy), M(5.6), '#fff', 1.9);
        c.fillStyle = EMAS; c.beginPath(); c.arc(M(cx + 4), M(cy - 3.4), M(2.3), 0, Math.PI * 2); c.fill();
        huruf(c, s, 800, 7); c.fillStyle = NAVY_TUA; c.textAlign = 'center'; c.fillText(String(i + 1), M(cx + 4), M(cy - 2.3));
        huruf(c, s, 600, uk); c.fillStyle = '#1f2937';
        barL[i].forEach(function (b, j) { c.fillText(b, M(cx), M(yL + 15 + j * tb)); });
        c.textAlign = 'left';
        if (i < n - 1) { c.fillStyle = EMAS; c.beginPath(); var ax = x + kw + gap / 2, ay = cy; c.moveTo(M(ax - 1), M(ay - 1.6)); c.lineTo(M(ax + 1.1), M(ay)); c.lineTo(M(ax - 1), M(ay + 1.6)); c.closePath(); c.fill(); }
      });
      y = yL + hL + 5.6;

      // ===== 4. ARTI BUNYI BIP =====
      judulBagian(c, s, M(8), M(y), 'ARTI BUNYI BIP');
      (function () { // legenda: batang = bip panjang, titik = bip pendek
        huruf(c, s, 600, 6); var t1 = 'bip panjang', t2 = 'bip pendek', w2 = c.measureText(t2).width, w1 = c.measureText(t1).width, xr = M(W - 8);
        c.fillStyle = '#6b7280'; c.textAlign = 'right'; c.fillText(t2, xr, M(y)); var xd = xr - w2 - M(3.2); polaBip(c, xd, M(y - 0.9), s * 0.7, 'p', '#9ca3af');
        var x1 = xd - M(4); c.fillText(t1, x1, M(y)); polaBip(c, x1 - w1 - M(6.6), M(y - 0.9), s * 0.7, 'P', '#9ca3af'); c.textAlign = 'left';
      })();
      var yb = y + 2.6, hb = 7;
      BUNYI_POSTER.forEach(function (b, i) {
        var yr = yb + i * (hb + 0.9);
        kotakBulat(c, M(8), M(yr), M(W - 16), M(hb), M(2)); c.fillStyle = i % 2 ? '#ffffff' : '#f7f8fb'; c.fill(); c.strokeStyle = '#e5e7eb'; c.lineWidth = M(0.2); c.stroke();
        c.fillStyle = b.warna; kotakBulat(c, M(8), M(yr), M(1.6), M(hb), M(0.8)); c.fill();
        polaBip(c, M(12), M(yr + 2.7), s * 0.9, b.pola, b.warna); huruf(c, s, 700, 5.4); c.fillStyle = '#6b7280'; c.fillText(b.judul, M(12), M(yr + hb - 1));
        var xa = 45;
        huruf(c, s, 800, 7.2); c.fillStyle = '#111827'; c.fillText(b.arti, M(xa), M(yr + 3));
        pasHuruf(c, s, b.ket, 500, 6.1, 5.2, M(W - 8 - xa - 2)); c.fillStyle = '#4b5563'; c.fillText(b.ket, M(xa), M(yr + 5.9));
      });
      y = yb + BUNYI_POSTER.length * (hb + 0.9) + 5.4;

      // ===== 5. KETERANGAN LAYAR =====
      judulBagian(c, s, M(8), M(y), 'KETERANGAN LAYAR ALAT');
      var yk = y + 2.6, kolK = (W - 16 - 3) / 2, hk = 8;
      LAYAR_POSTER.forEach(function (z, i) {
        var kol = i % 2, br = Math.floor(i / 2), x = 8 + kol * (kolK + 3), yr = yk + br * (hk + 0.9);
        kotakBulat(c, M(x), M(yr), M(kolK), M(hk), M(1.8)); c.fillStyle = '#0c1d3f'; c.fill();
        huruf(c, s, 700, 6.2, MONO); c.fillStyle = '#9ef0c0'; var tl = z[0]; while (c.measureText(tl).width > M(kolK - 5) && tl.length > 4) tl = tl.slice(0, -2) + '…';
        c.fillText(tl, M(x + 2.4), M(yr + 3.4));
        pasHuruf(c, s, z[1], 500, 6, 5, M(kolK - 5)); c.fillStyle = TEKS_LEMBUT; c.fillText(z[1], M(x + 2.4), M(yr + 6.6));
      });
      y = yk + 2 * (hk + 0.9) + 2.6;

      // ===== 6. PERHATIAN =====
      var per = (at.poster && at.poster.peringatan && at.poster.peringatan.length ? at.poster.peringatan : [{ ikon: 'apd', teks: 'Gunakan APD lengkap.' }, { ikon: 'diri', teks: 'Jaga kebersihan diri.' }]).slice(0, 4);
      var kaki = 11, yP = y, hP = H - kaki - 4 - yP;
      kotakBulat(c, M(8), M(yP), M(W - 16), M(hP), M(3)); c.fillStyle = '#fff1f1'; c.fill(); c.strokeStyle = '#f3b7b7'; c.lineWidth = M(0.3); c.stroke();
      kotakBulat(c, M(8), M(yP), M(W - 16), M(8.4), M(3)); c.fillStyle = '#b42318'; c.fill(); c.fillRect(M(8), M(yP + 5), M(W - 16), M(3.4));
      // segitiga peringatan
      var tx0 = 14, ty0 = yP + 4.2; c.fillStyle = EMAS; c.beginPath(); c.moveTo(M(tx0), M(ty0 - 2.8)); c.lineTo(M(tx0 + 3.2), M(ty0 + 2.6)); c.lineTo(M(tx0 - 3.2), M(ty0 + 2.6)); c.closePath(); c.fill();
      huruf(c, s, 800, 6.4); c.fillStyle = '#7a1010'; c.textAlign = 'center'; c.fillText('!', M(tx0), M(ty0 + 2.1)); c.textAlign = 'left';
      huruf(c, s, 800, 9.4); c.fillStyle = '#fff'; teksSpasi(c, String(at.peringatanJudul || 'PERHATIAN! WAJIB DIPATUHI').toUpperCase(), M(19.5), M(yP + 5.6), M(0.4), 'kiri');
      var kolP = per.length > 2 ? 2 : 1, brsP = Math.ceil(per.length / kolP), lebP = (W - 16 - 6 - (kolP - 1) * 3) / kolP;
      var ruangP = hP - 8.4 - 2 - 6.4, hpI = Math.min(13, ruangP / brsP);
      per.forEach(function (p, i) {
        var kol = i % kolP, br = Math.floor(i / kolP), x = 11 + kol * (lebP + 3), yr = yP + 9.6 + br * hpI;
        var ri = Math.min(4.2, hpI / 2 - 0.5), cyI = yr + hpI / 2 - 0.6;
        c.fillStyle = '#fde2df'; c.beginPath(); c.arc(M(x + 4.4), M(cyI), M(ri), 0, Math.PI * 2); c.fill();
        gambarIkon(c, p.ikon, M(x + 4.4), M(cyI), M(ri * 1.3), '#b42318', 1.9);
        huruf(c, s, 600, 6.6); var bar = pecahPolos(c, String(p.teks || '').replace(/\*/g, ''), M(lebP - 11)).slice(0, 3), tbp = 6.6 * PT * 1.28;
        c.fillStyle = '#3f1d1d'; bar.forEach(function (b, j) { c.fillText(b, M(x + 10.4), M(yr + hpI / 2 - (bar.length - 1) * tbp / 2 + j * tbp + 1.2)); });
      });
      // pita larangan titip absen
      var yLr = yP + hP - 6.6;
      kotakBulat(c, M(11), M(yLr), M(W - 22), M(4.8), M(2.4)); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#f3b7b7'; c.lineWidth = M(0.25); c.stroke();
      ikon2(c, 'larang', M(14.4), M(yLr + 2.4), M(3.6), '#b42318', 2.2);
      var larang = 'Satu kartu untuk satu petugas · Dilarang meminjamkan kartu atau menitip absen';
      pasHuruf(c, s, larang, 700, 6.2, 5, M(W - 22 - 9)); c.fillStyle = '#7a1010'; c.fillText(larang, M(17.6), M(yLr + 3.35));

      // ===== 7. KAKI =====
      var yF = H - kaki;
      var gf = c.createLinearGradient(0, M(yF), M(W), M(H)); gf.addColorStop(0, NAVY_TUA); gf.addColorStop(1, NAVY); c.fillStyle = gf; c.fillRect(0, M(yF), M(W), M(kaki));
      c.fillStyle = EMAS; c.fillRect(0, M(yF), M(W), M(0.7));
      huruf(c, s, 800, 7.2); c.fillStyle = '#fff'; c.textAlign = 'left';
      var nm2 = nama.toUpperCase(); pasHuruf(c, s, nm2, 800, 7.2, 5.6, M(W - 16 - 30)); c.fillText(nm2, M(8), M(yF + 4.9));
      var gg = 'Lupa absen? Ajukan koreksi di Portal SPPG · Gangguan alat/kartu: hubungi Admin' + (telp ? ' ' + P.hpTampil(telp) : '');
      pasHuruf(c, s, gg, 500, 6, 5, M(W - 16 - 30)); c.fillStyle = TEKS_LEMBUT; c.fillText(gg, M(8), M(yF + 8.6));
      huruf(c, s, 800, 10); c.fillStyle = '#fff'; teksSpasi(c, 'SIPRES', M(W - 8), M(yF + 5.6), M(0.6), 'kanan');
      huruf(c, s, 600, 5); c.fillStyle = EMAS; teksSpasi(c, 'PORTAL SPPG', M(W - 8), M(yF + 8.8), M(0.35), 'kanan');
      return jpegDari(cv, 0.93).then(function (j) { j.wmm = W; j.hmm = H; return pdfDari([j]); });
    });
  }

  // ---------- pratinjau ----------
  function pratinjau(wadah, r, k, pxmm, t) {
    t = t || templatDari(r);
    var uk = ukuranKartu(t), rasio = uk[0] + '/' + uk[1], potret = uk[1] > uk[0];
    wadah.innerHTML = '<div class="kp-sisi' + (potret ? ' potret' : '') + '"><div class="kerangka" style="aspect-ratio:' + rasio + '"></div><div class="kerangka" style="aspect-ratio:' + rasio + '"></div></div>';
    return siapkan(r, k, null, t).then(function (d) {
      var g = ['depan', 'belakang'].map(function (s) { var cv = gambarSisi(d, s, { pxmm: pxmm || 10, bulat: true }); var u = cv.toDataURL('image/png'); cv.width = 0; return u; });
      wadah.innerHTML = '<div class="kp-sisi' + (potret ? ' potret' : '') + '"><img src="' + g[0] + '" alt="Kartu sisi depan"><img src="' + g[1] + '" alt="Kartu sisi belakang' + (adaQr(t) ? ' (QR absensi)' : '') + '"></div>';
    });
  }
  P.kartuPratinjau = pratinjau;
  P.kartuTemplat = { norm: normTemplat, awal: templatAwal, dari: templatDari };

  // ---------- Kehadiran › Kartu petugas ----------
  var STATUS_KARTU = { DISIAPKAN: ['Belum dipasang', 'kuning'], AKTIF: ['Aktif', 'hijau'], DIBLOKIR: ['Diblokir', 'merah'] };
  function lencanaKartu(k) {
    var h = [];
    if (!k.kartu) h.push(A.lencana('Belum diterbitkan', ''));
    else {
      var st = STATUS_KARTU[k.kartu.status] || [k.kartu.status, '']; h.push(A.lencana(st[0], st[1]));
      if (!k.kartu.dicetak_pada) h.push(A.lencana('Belum dicetak', 'kuning'));
    }
    if (k.sementara && k.sementara.length) h.push(A.lencana('Kartu sementara', 'biru'));
    return h.join(' ');
  }
  function unduhPdf(nama, blob) { A.unduhBlob(nama, blob); }

  function vKartuPetugas(w) {
    w.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
    P.api('kartuData', {}).then(function (r) {
      var f = { q: '', div: '', st: '' }, pilih = {}, lp = r.laporan || {};
      var alatInfo = (r.perangkat || []).filter(function (a) { return a.status === 'AKTIF'; });
      w.innerHTML = A.kepalaHal('Kartu petugas', 'Satu kartu untuk absen: tempel kartu RFID di alat atau pindai QR di belakang kartu. Tampilan, teks, dan tata letak cetak diatur di Pengaturan › Kartu petugas.',
        '<div class="baris"><a class="btn" href="#/pengaturan/kartu">' + P.ikon('pengaturan') + ' Atur kartu</a><button class="btn" id="kp_poster">Poster A5</button><button class="btn utama" id="kp_cetak">Unduh PDF cetak</button></div>') +
        '<div class="kp-ringkas">' +
          '<button class="kp-angka" data-st="BELUM_CETAK"><b>' + (lp.belumCetak || 0) + '</b><span>belum dicetak</span></button>' +
          '<button class="kp-angka" data-st="BELUM_PASANG"><b>' + (lp.belumPasang || 0) + '</b><span>belum dipasang ke alat</span></button>' +
          '<button class="kp-angka" data-st="DIBLOKIR"><b>' + (lp.diblokir || 0) + '</b><span>diblokir</span></button>' +
          '<a class="kp-angka' + ((lp.alatMati || []).length ? ' bahaya' : '') + '" href="#/pengaturan/alat"><b>' + alatInfo.filter(function (a) { return a.online; }).length + '/' + alatInfo.length + '</b><span>SIPRES tersambung' + (r.atur.rfidAktif ? '' : ' · RFID belum aktif') + '</span></a>' +
        '</div>' +
        ((lp.alatMati || []).length ? '<div class="kotak-info bahaya">Alat tidak tersambung: ' + esc(lp.alatMati.join(', ')) + '. Sementara pakai pindai QR.</div>' : '') +
        '<div class="cari"><input id="kp_q" type="search" placeholder="Cari nama atau ID…">' + A.pilihSelect('kp_d', 'Divisi', r.divisi.concat([{ id: '_STAF', nama: 'Staf' }]), '', 'Semua') +
        A.pilihSelect('kp_s', 'Status', [['BELUM_CETAK', 'Belum dicetak'], ['BELUM_PASANG', 'Belum dipasang'], ['AKTIF', 'Aktif'], ['DIBLOKIR', 'Diblokir']], '', 'Semua') + '</div>' +
        '<div class="baris antara kecil mute" style="margin:6px 0"><span id="kp_n"></span><button class="btn kecil" id="kp_semua">Pilih semua</button></div>' +
        '<div class="kp-daftar" id="kp_l"></div>' +
        (lp.ditolak && lp.ditolak.length ? '<details class="kartu" style="margin-top:14px"><summary><b>Penolakan di alat 7 hari terakhir (' + lp.ditolak.length + ')</b></summary>' +
          A.tabel(['Waktu', 'Nama', 'Alasan'], lp.ditolak.map(function (x) { return [esc(String(x.waktu).slice(5, 16)), esc(x.nama), esc(x.alasan)]; })) + '</details>' : '');
      function saring() {
        return r.kartu.filter(function (k) {
          if (f.q && (String(k.nama) + ' ' + k.nomor).toLowerCase().indexOf(f.q) < 0) return false;
          if (f.div === '_STAF' ? k.kategori !== 'STAF' : f.div && k.divisi_id !== f.div) return false;
          if (f.st === 'BELUM_CETAK') return !k.kartu || !k.kartu.dicetak_pada;
          if (f.st === 'BELUM_PASANG') return !k.kartu || !k.kartu.terpasang;
          if (f.st) return k.kartu && k.kartu.status === f.st;
          return true;
        });
      }
      function gambarDaftar() {
        var d = saring(), n = Object.keys(pilih).length;
        $('#kp_n').textContent = d.length + ' petugas' + (n ? ' · ' + n + ' dipilih untuk dicetak' : ' · tanpa pilihan, semua yang tampil ikut dicetak');
        $('#kp_l').innerHTML = d.length ? d.map(function (k) {
          return '<div class="kp-baris"><label class="kp-cek"><input type="checkbox" data-o="' + esc(k.orang_id) + '"' + (pilih[k.orang_id] ? ' checked' : '') + ' aria-label="Pilih ' + esc(k.nama) + '"></label>' +
            '<button class="kp-isi" data-buka="' + esc(k.orang_id) + '"><b>' + esc(k.nama) + '</b><span class="kecil mute">' + esc(k.nomor) + ' · ' + esc(k.kategori === 'STAF' ? (k.jabatan || 'Staf') : (k.divisi || '-')) + (k.kartu_ke > 1 ? ' · kartu ' + k.kartu_ke : '') + '</span><span>' + lencanaKartu(k) + '</span></button></div>';
        }).join('') : P.kosong('Tidak ada petugas', 'Ubah saringan atau tambahkan relawan/staf aktif.');
        $$('[data-o]', w).forEach(function (c) { c.onchange = function () { if (c.checked) pilih[c.dataset.o] = 1; else delete pilih[c.dataset.o]; gambarDaftar(); }; });
        $$('[data-buka]', w).forEach(function (b) { b.onclick = function () { bukaKartu(r, r.kartu.filter(function (k) { return k.orang_id === b.dataset.buka; })[0], function () { vKartuPetugas(w); }); }; });
      }
      $('#kp_q').oninput = function () { f.q = this.value.toLowerCase(); gambarDaftar(); };
      $('#kp_d').onchange = function () { f.div = this.value; gambarDaftar(); };
      $('#kp_s').onchange = function () { f.st = this.value; gambarDaftar(); };
      $$('[data-st]', w).forEach(function (b) { b.onclick = function () { f.st = b.dataset.st; $('#kp_s').value = f.st; gambarDaftar(); }; });
      $('#kp_semua').onclick = function () { var d = saring(), semua = d.every(function (k) { return pilih[k.orang_id]; }); pilih = {}; if (!semua) d.forEach(function (k) { pilih[k.orang_id] = 1; }); gambarDaftar(); };
      $('#kp_cetak').onclick = function () {
        var d = Object.keys(pilih).length ? r.kartu.filter(function (k) { return pilih[k.orang_id]; }) : saring();
        cetak(r, d, this, function () { vKartuPetugas(w); });
      };
      $('#kp_poster').onclick = function () { var b = this; P.sibuk(b, true); buatPoster(r).then(function (pdf) { P.sibuk(b, false); unduhPdf('Poster petunjuk absensi A5.pdf', pdf); }, function (e) { P.sibuk(b, false); P.galat(e); }); };
      gambarDaftar();
    }, function (e) { P.gagalMuat(w, e, function () { vKartuPetugas(w); }); });
  }
  P.vKartuPetugas = vKartuPetugas;

  function cetak(r, daftar, tombol, sesudah) {
    if (!daftar.length) return P.toast('Tidak ada kartu untuk dicetak.', true);
    var semua = (r.atur.templat || []).map(normTemplat);
    if (semua.length < 2) return jalankanCetak(r, daftar, tombol, sesudah, templatDari(r));
    P.lembar({ judul: 'Pilih template kartu', isi: A.pilihSelect('kc_tpl', 'Template', semua.map(function (t) { return [t.id, t.nama + ' · ' + (t.orientasi === 'POTRET' ? 'potret' : 'landscape')]; }), r.atur.templatAktif) +
      '<p class="kecil mute">' + daftar.length + ' kartu dibuat dengan template ini. Template bawaan diatur di Pengaturan › Kartu petugas.</p>', tombol: [
      { label: 'Batal', klik: function (x) { x.tutup(); } },
      { label: 'Buat PDF', kelas: 'utama', klik: function (x) { var id = $('#kc_tpl', x.root).value; x.tutup(); jalankanCetak(r, daftar, tombol, sesudah, templatDari(r, id)); } }] });
  }
  function jalankanCetak(r, daftar, tombol, sesudah, tpl) {
    var potret = tpl.orientasi === 'POTRET';
    var ber = r.atur.cetak.susun !== 'BOLAK_BALIK';
    var tata = { PER_KARTU: 'per kartu 600 dpi (untuk percetakan kartu ID)', A4_8: 'lembar A4 ' + (ber ? '4 kartu, depan & belakang berdampingan' : (potret ? 9 : 8) + ' kartu, bolak-balik'), KUSTOM: 'tata letak kustom A4' + (ber ? ', depan & belakang berdampingan' : ', bolak-balik') }[r.atur.cetak.tata] || '';
    var l = P.lembar({ judul: 'Membuat file cetak', isi: '<p>' + daftar.length + ' kartu · ' + esc(tpl.nama) + ' (' + (potret ? 'potret' : 'landscape') + ') · ' + esc(tata) + '</p><div class="kp-bar"><i id="kc_bar"></i></div><p class="kecil mute" id="kc_t">Menyiapkan foto & logo resolusi tinggi…</p>' });
    if (tombol) P.sibuk(tombol, true);
    buatFileCetak(r, daftar, function (n, t) { var b = $('#kc_bar', l.root); if (b) b.style.width = Math.round(n / t * 100) + '%'; var x = $('#kc_t', l.root); if (x) x.textContent = n + ' dari ' + t + ' kartu'; }, tpl)
      .then(function (pdf) {
        if (tombol) P.sibuk(tombol, false);
        var nama = 'Kartu petugas ' + (daftar.length === 1 ? daftar[0].nama : daftar.length + ' orang') + '.pdf';
        unduhPdf(nama, pdf);
        l.tutup();
        P.lembar({ judul: 'File cetak siap', isi: '<p>File <b>' + esc(nama) + '</b> sudah diunduh (' + Math.round(pdf.size / 1024) + ' KB).</p><p class="kecil mute">Sudah dikirim ke percetakan atau dicetak? Tandai supaya daftar “belum dicetak” berkurang.</p>', tombol: [
          { label: 'Nanti', klik: function (x) { x.tutup(); } },
          { label: 'Tandai sudah dicetak', kelas: 'utama', klik: function (x, b) { P.sibuk(b, true); P.api('kartuAksi', { aksi: 'cetak', orang_ids: daftar.map(function (k) { return k.orang_id; }) }).then(function () { x.tutup(); P.toast('Ditandai sudah dicetak.'); sesudah && sesudah(); }, function (e) { P.sibuk(b, false); P.galat(e); }); } }] });
      }, function (e) { if (tombol) P.sibuk(tombol, false); l.tutup(); P.galat(e); });
  }

  /** Lembar satu petugas: pratinjau dua sisi + semua tindakan kartu. */
  function bukaKartu(r, k, segar) {
    if (!k) return;
    var kt = k.kartu || {}, alat = (r.perangkat || []).filter(function (a) { return a.status === 'AKTIF'; });
    var tombol = [];
    var l = P.lembar({ judul: k.nama, isi: '<div id="kb_p"></div><div class="kecil mute" style="margin:8px 0">' + esc(k.nomor) + ' · kartu ke-' + k.kartu_ke + ' · ' + lencanaKartu(k) +
      (kt.dicetak_pada ? ' · dicetak ' + esc(P.tglIndo(kt.dicetak_pada.slice(0, 10))) : '') + (kt.alasan ? '<br>Catatan: ' + esc(kt.alasan) : '') + '</div>' +
      '<div class="kp-aksi">' +
        '<button class="btn" data-a="cetak">' + P.ikon('cetak') + ' Unduh PDF kartu ini</button>' +
        '<label class="btn">' + (k.foto ? 'Ganti pas foto' : 'Unggah pas foto 3×4') + '<input type="file" accept="image/*" data-pasfoto hidden></label>' +
        (kt.status !== 'DIBLOKIR' ? '<button class="btn" data-a="pasang">' + (kt.terpasang ? 'Pasangkan ulang kartu RFID' : 'Pasangkan kartu RFID') + '</button>' : '') +
        (kt.status === 'DIBLOKIR' ? '<button class="btn" data-a="buka">Buka blokir</button>' : (k.kartu ? '<button class="btn bahaya" data-a="blokir">Blokir (hilang)</button>' : '')) +
        '<button class="btn" data-a="ganti">Terbitkan kartu baru</button>' +
        '<button class="btn" data-a="sementara">Kartu sementara</button>' +
        (kt.terpasang ? '<button class="btn" data-a="lepas">Lepas kartu RFID</button>' : '') +
        '<button class="btn" data-a="riwayat">Riwayat kartu</button>' +
      '</div>', tombol: tombol });
    pratinjau($('#kb_p', l.root), r, k, 10);
    function aksi(data, pesan) { return P.api('kartuAksi', data).then(function (x) { P.toast(pesan); l.tutup(); segar && segar(); return x; }, P.galat); }
    // 1.40: pas foto 3×4 untuk petugas yang belum punya foto profil (foto tajam disimpan untuk cetak kartu).
    $('[data-pasfoto]', l.root).onchange = function () {
      var f = this.files && this.files[0]; if (!f || !P.fotoPotong) return;
      P.toast('Menyiapkan pas foto…');
      Promise.all([P.fotoPotong(f, 320), P.fotoPotong(f, 1200, { maks: 3000000, q: 0.9, rasio: 0.75 }).catch(function () { return ''; })]).then(function (x) {
        return P.api('fotoProfil', { orang_id: k.orang_id, foto: x[0], asli: x[1] });
      }).then(function () { P.toast('Pas foto tersimpan.'); l.tutup(); P.bukaKartuOrang ? P.bukaKartuOrang(k.orang_id) : (segar && segar()); }, function (e) { P.galat(e && e.pesan ? e : { pesan: 'Foto tidak bisa dibaca. Coba foto lain.' }); });
    };
    $$('[data-a]', l.root).forEach(function (b) {
      b.onclick = function () {
        var a = b.dataset.a;
        if (a === 'cetak') return cetak(r, [k], b, segar);
        if (a === 'pasang') return mulaiPasang({ orang_id: k.orang_id, kartu_id: kt.id }, k.nama, alat, segar, l);
        if (a === 'buka') return aksi({ aksi: 'buka', kartu_id: kt.id }, 'Blokir dibuka.');
        if (a === 'lepas') return P.konfirmasi('Lepas kartu RFID?', 'Kartu fisik tidak lagi dikenali alat sampai dipasangkan ulang. QR tetap berlaku.', 'Lepas').then(function (y) { if (y) aksi({ aksi: 'lepas', kartu_id: kt.id }, 'Kartu RFID dilepas.'); });
        if (a === 'blokir' || a === 'ganti') {
          var judul = a === 'blokir' ? 'Blokir kartu ' + k.nama : 'Terbitkan kartu baru';
          var ket = a === 'blokir' ? 'Kartu langsung ditolak di alat RFID dan saat QR-nya dipindai. Bisa dibuka lagi bila kartu ditemukan.' : 'Kartu lama (QR & RFID) langsung tidak berlaku. Cetak dan pasangkan kartu baru setelah ini.';
          return P.lembar({ judul: judul, isi: '<p class="kecil mute">' + esc(ket) + '</p>' + P.fInput('kb_al', 'Alasan', a === 'blokir' ? 'Hilang' : 'Rusak', { wajib: 1 }), tombol: [
            { label: 'Batal', klik: function (x) { x.tutup(); } },
            { label: a === 'blokir' ? 'Blokir' : 'Terbitkan', kelas: 'utama bahaya', klik: function (x, bt) { P.sibuk(bt, true); P.api('kartuAksi', { aksi: a, orang_id: k.orang_id, kartu_id: kt.id, alasan: $('#f_kb_al', x.root).value }).then(function () { x.tutup(); l.tutup(); P.toast(a === 'blokir' ? 'Kartu diblokir.' : 'Kartu baru diterbitkan. Cetak sekarang.'); segar && segar(); }, function (e) { P.sibuk(bt, false); P.galat(e); }); } }] });
        }
        if (a === 'sementara') {
          return P.lembar({ judul: 'Kartu sementara', isi: '<p class="kecil mute">Untuk petugas yang kartunya tertinggal/hilang: pasangkan kartu RFID kosong cadangan, berlaku sampai tanggal yang dipilih. Kartu utama tetap berlaku.</p>' +
            '<label class="f"><span>Berlaku sampai</span><input type="date" id="kb_smp" value="' + A.geser(A.tglLokal(), 3) + '" min="' + A.tglLokal() + '"></label>' + P.fInput('kb_sal', 'Alasan', 'Kartu tertinggal'), tombol: [
            { label: 'Batal', klik: function (x) { x.tutup(); } },
            { label: 'Buat & pasangkan', kelas: 'utama', klik: function (x, bt) { P.sibuk(bt, true); P.api('kartuAksi', { aksi: 'sementara', orang_id: k.orang_id, berlaku_sampai: $('#kb_smp', x.root).value, alasan: $('#f_kb_sal', x.root).value }).then(function (kk) { x.tutup(); mulaiPasang({ kartu_id: kk.id }, k.nama + ' (sementara)', alat, segar, l); }, function (e) { P.sibuk(bt, false); P.galat(e); }); } }] });
        }
        if (a === 'riwayat') {
          return P.api('kartuAksi', { aksi: 'riwayat', orang_id: k.orang_id }).then(function (rw) {
            P.lembar({ judul: 'Riwayat kartu ' + k.nama, isi: rw.length ? A.tabel(['Kartu', 'Status', 'Tanggal', 'Keterangan'], rw.map(function (x) {
              return [esc(x.jenis === 'SEMENTARA' ? 'Sementara ' + x.nomor : x.nomor + ' · ke-' + x.kartu_ke), esc(x.status.charAt(0) + x.status.slice(1).toLowerCase()) + (x.terpasang ? ' · RFID' : ''),
                esc([x.dibuat_pada && 'terbit ' + x.dibuat_pada.slice(0, 10), x.dicetak_pada && 'cetak ' + x.dicetak_pada.slice(0, 10), x.dipasang_pada && 'pasang ' + x.dipasang_pada.slice(0, 10), x.diblokir_pada && 'blokir ' + x.diblokir_pada.slice(0, 10), x.berlaku_sampai && 's.d. ' + x.berlaku_sampai].filter(Boolean).join(' · ')),
                esc([x.alasan, x.oleh && 'oleh ' + x.oleh].filter(Boolean).join(' · '))];
            })) : P.kosong('Belum ada riwayat', 'Kartu diterbitkan saat pertama dicetak atau dipasangkan.') });
          }, P.galat);
        }
      };
    });
  }

  /** Mode daftar: alat menunggu tempelan kartu 2 menit; layar memantau sampai terpasang. */
  function mulaiPasang(data, nama, alat, segar, induk) {
    if (!alat.length) return P.konfirmasi('Belum ada alat absen', 'Tambahkan alat dulu di Pengaturan › Alat absen.', 'Buka').then(function (y) { if (y) location.hash = '#/pengaturan/alat'; });
    function jalan(perangkatId) {
      P.api('kartuAksi', Object.assign({ aksi: 'pasang', perangkat_id: perangkatId }, data)).then(function (x) {
        var sisa = 120, t, berhenti = false;
        var l = P.lembar({ judul: 'Tempelkan kartu ' + nama, isi: '<div class="kp-tunggu"><div class="kp-gelombang">' + P.ikon('kartu') + '</div><p>Tempelkan kartu RFID kosong ke <b>' + esc(x.alat) + '</b> sekarang.</p><p class="kecil mute" id="kt_s">Menunggu… 120 detik</p>' +
          (x.online ? '' : '<p class="kotak-info bahaya kecil">Alat ini belum tersambung beberapa saat terakhir. Pastikan alat menyala dan ada Wi-Fi.</p>') + '</div>', tombol: [{ label: 'Batal', klik: function (q) { berhenti = true; clearInterval(t); P.api('kartuAksi', { aksi: 'batalPasang' }).catch(function () {}); q.tutup(); } }] });
        var kartuId = x.kartu_id;
        t = setInterval(function () {
          sisa -= 3; var e = $('#kt_s', l.root); if (e) e.textContent = 'Menunggu… ' + Math.max(0, sisa) + ' detik';
          if (!document.body.contains(l.root)) { clearInterval(t); return; }
          P.api('kartuAksi', { aksi: 'statusPasang', kartu_id: kartuId }).then(function (st) {
            if (berhenti) return;
            if (st.terpasang) { clearInterval(t); l.tutup(); if (induk) induk.tutup(); P.toast('Kartu ' + nama + ' terpasang. Siap dipakai absen.'); segar && segar(); }
            else if (st.pesan) { clearInterval(t); e && (e.textContent = st.pesan + ' Ulangi dengan kartu lain.'); }
            else if (!st.menunggu || sisa <= 0) { clearInterval(t); if (e) e.textContent = 'Waktu habis. Coba lagi.'; }
          }, function () {});
        }, 3000);
      }, P.galat);
    }
    if (alat.length === 1) return jalan(alat[0].id);
    P.lembar({ judul: 'Pilih alat', isi: alat.map(function (a) { return '<button class="btn penuh" style="margin-bottom:8px" data-al="' + esc(a.id) + '">' + esc(a.nama) + (a.online ? '' : ' (tidak tersambung)') + '</button>'; }).join('') })
      .root.querySelectorAll('[data-al]').forEach(function (b) { b.onclick = function () { b.closest('.selubung').remove(); jalan(b.dataset.al); }; });
  }

  // ---------- Kartu saya (relawan/staf) ----------
  P.vKartuSaya = function (w, absenHp, sesudah) {
    w.innerHTML = '<div class="kerangka" style="height:220px"></div>';
    P.api('kartuData', { saya: true }).then(function (r) {
      var k = r.kartu[0];
      if (!k) { w.innerHTML = P.kosong('Kartu belum tersedia', 'Hubungi Admin.'); return; }
      w.innerHTML = '<p class="mute kecil" style="text-align:center">' + ({ QR: 'Tunjukkan QR kartu ke petugas absen.', RFID: 'Tempelkan kartu ke alat absen saat masuk dan pulang.', PORTAL: 'Absen lewat Portal SPPG dengan akun Anda; kartu ini tanda pengenal petugas.' }[templatDari(r).metode] || 'Tempelkan kartu ke alat absen, atau tunjukkan QR di layar ini ke petugas — QR-nya sama dengan kartu cetak.') + '</p>' +
        '<div class="kp-saya" id="ks_p"></div>' +
        '<p class="kecil mute" style="text-align:center">Naikkan kecerahan layar supaya mudah dipindai. Kartu hilang? Segera lapor Admin agar kartu diblokir.</p>' +
        (absenHp ? '<div class="kartu" style="margin-top:14px"><b>Tidak ada alat atau petugas?</b><p class="kecil mute">Absen lewat aplikasi: harus berada di dapur (lokasi HP aktif) dan swafoto.</p><button class="btn penuh" id="qr_hp">' + P.ikon('lokasi') + ' Absen lewat aplikasi</button></div>' : '') + '<div id="qr_jd"></div>';
      pratinjau($('#ks_p'), r, k, 11);
      if (absenHp) $('#qr_hp').onclick = absenHp;
      if (sesudah) sesudah();
    }, function (e) { P.gagalMuat(w, e, function () { P.vKartuSaya(w, absenHp, sesudah); }); });
  };
  P.bukaKartuOrang = function (orangId) {
    P.api('kartuData', { orang_id: orangId }).then(function (r) {
      var k = r.kartu[0]; if (!k) return P.toast('Bukan petugas aktif.', true);
      bukaKartu(r, k);
    }, P.galat);
  };

  // ---------- Pengaturan › Kartu petugas: editor desain visual (1.33) ----------
  var CONTOH = {
    _REL: { orang_id: '_REL', nama: 'Nama Relawan Contoh', panggilan: 'Contoh', kategori: 'RELAWAN', jabatan: 'Petugas', divisi: 'Pengolahan', nomor: 'REL-0001', kartu_ke: 1, kode: 'CONTOH KARTU - TIDAK BERLAKU', hp: '' },
    _STF: { orang_id: '_STF', nama: 'Nama Staf Contoh', panggilan: 'Contoh', kategori: 'STAF', jabatan: 'Pengawas Gizi', divisi: '', nomor: 'STF-0001', kartu_ke: 1, kode: 'CONTOH KARTU - TIDAK BERLAKU', hp: '' }
  };
  function seg(jalur, opsi, nilai, dis) {
    return '<div class="seg-tab ke-seg" data-seg="' + jalur + '" role="group">' + opsi.map(function (o) {
      var aktif = o[0] === nilai; return '<button type="button" class="btn kecil' + (aktif ? ' utama' : '') + '" data-v="' + esc(o[0]) + '" aria-pressed="' + aktif + '"' + dis + '>' + esc(o[1]) + '</button>';
    }).join('') + '</div>';
  }
  function bagian(judul, isi, buka) { return '<details class="kartu ke-bag"' + (buka ? ' open' : '') + '><summary><b>' + esc(judul) + '</b></summary><div class="ke-isi">' + isi + '</div></details>'; }
  function idBaru(daftar) { var n = daftar.length + 1, id; do { id = 'tpl' + n++; } while (daftar.some(function (t) { return t.id === id; })); return id; }
  function ambilJalur(o, jalur) { return jalur.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function aturJalur(o, jalur, v) { var k = jalur.split('.'), a = o; for (var i = 0; i < k.length - 1; i++) a = a[k[i]]; a[k[k.length - 1]] = v; }

  P.PENGATURAN.kartu = ['Kartu petugas', function (w, ubah) {
    w.innerHTML = '<div class="kerangka"></div>';
    Promise.all([P.api('pengaturanBaca'), P.api('kartuData', { ringkas: true })]).then(function (x) {
      var p = x[0], r = x[1], n = p.nilai, v = function (k) { return (n[k] || {}).nilai || ''; }, dis = ubah ? '' : ' disabled';
      var daftar = ((r.atur.templat && r.atur.templat.length) ? r.atur.templat : [templatDariAtur(r.atur)]).map(normTemplat);
      var aktifId = daftar.some(function (t) { return t.id === r.atur.templatAktif; }) ? r.atur.templatAktif : daftar[0].id;
      var cur = daftar.filter(function (t) { return t.id === aktifId; })[0], sisi = 'depan', zona = false, contohId = (r.kartu.filter(function (k) { return k.kategori === 'RELAWAN'; })[0] || {}).orang_id || '_REL';
      var logoBgn = v('KARTU_LOGO_BGN'), logoBgnHd, berubah = false;
      var ta = function (id, k, baris, ket) { return '<label class="f"><span>' + esc(ket) + '</span><textarea id="' + id + '" rows="' + baris + '"' + dis + '>' + esc(v(k)) + '</textarea></label>'; };
      var cek = function (jalur, label) { return '<label class="chip"><input type="checkbox" data-t="' + jalur + '"' + dis + '> ' + esc(label) + '</label>'; };
      var warnaIn = function (k, label) { return '<label class="ke-warna"><input type="color" data-t="palet.' + k + '"' + dis + '><span>' + esc(label) + '</span></label>'; };
      w.innerHTML = '<div class="ke">' +
        '<div class="ke-kiri"><div class="kartu ke-pv kp-lengket">' +
          '<div class="ke-alat">' + seg('_sisi', [['depan', 'Depan'], ['belakang', 'Belakang']], 'depan', '') +
            A.pilihSelect('ka_contoh', 'Contoh data', [['_REL', 'Contoh relawan'], ['_STF', 'Contoh staf']].concat(r.kartu.map(function (k) { return [k.orang_id, k.nama + ' (' + (k.kategori === 'STAF' ? 'staf' : 'relawan') + ')']; })), contohId) + '</div>' +
          '<div id="ka_pv" class="ke-kanvas"></div>' +
          '<div class="ke-bawah"><label class="kecil mute ke-zona" title="Panduan posisi chip & antena RFID; tidak ikut dicetak"><input type="checkbox" id="ka_zona"> Zona chip & antena</label>' +
          '<span class="kecil mute ke-info" id="ka_info"></span></div></div></div>' +
        '<div class="ke-kanan">' +
          '<div class="kartu ke-templat"><div class="baris" style="align-items:flex-end;gap:8px;flex-wrap:wrap"><div style="flex:1 1 180px">' + A.pilihSelect('ka_tpl', 'Template', [], '') + '</div>' +
            (ubah ? '<button class="btn kecil" id="ka_tb" type="button">' + P.ikon('tambah') + ' Salin jadi baru</button><button class="btn kecil" id="ka_tn" type="button">Ganti nama</button><button class="btn kecil" id="ka_th" type="button">Hapus</button>' : '') + '</div>' +
            '<div class="baris" style="margin-top:8px;align-items:center;gap:8px;flex-wrap:wrap"><span id="ka_tst" class="kecil"></span>' + (ubah ? '<button class="btn kecil" id="ka_ta" type="button">Jadikan bawaan cetak</button>' : '') + '</div></div>' +
          bagian('Orientasi, kepala & gaya', '<span class="ke-lbl">Orientasi kartu</span>' + seg('orientasi', [['LANDSCAPE', 'Landscape (mendatar)'], ['POTRET', 'Potret (tegak)']], '', dis) +
            '<span class="ke-lbl">Kepala kartu</span>' + seg('kepala', [['KOP', 'Kop surat'], ['PUTIH', 'Kepala putih'], ['PENUH', 'Penuh berwarna'], ['PITA', 'Pita sudut']], '', dis) +
            '<span class="ke-lbl">Gaya cepat</span>' + seg('gaya', [['MINIMALIS', 'Minimalis'], ['FORMAL', 'Formal'], ['INSTITUSIONAL', 'Institusional']], '', dis) +
            '<p class="kecil mute">Kop surat: logo kiri-kanan, Badan Gizi Nasional, National Nutrition Agency, SPPG, yayasan, alamat, telepon & email, garis ganda. Gaya cepat mengatur kepala, ornamen, bingkai, dan sudut sekaligus.</p>', true) +
          bagian('Warna', '<span class="ke-lbl">Warna utama</span>' + seg('sumberWarna', [['BGN', 'Identitas BGN'], ['SPPG', 'Identitas SPPG'], ['DIVISI', 'Per divisi'], ['KUSTOM', 'Kustom']], '', dis) +
            '<div class="ke-palet">' + warnaIn('utama', 'Utama') + warnaIn('sekunder', 'Sekunder') + warnaIn('latar', 'Latar') + warnaIn('teks', 'Teks') + warnaIn('ornamen', 'Ornamen') + '</div>' +
            '<label class="chip"><input type="checkbox" data-t="ornamenIkut"' + dis + '> Ornamen & bingkai ikut warna utama</label>' +
            '<p class="kecil mute" id="ka_wket"></p>') +
          bagian('Bentuk & ornamen', '<span class="ke-lbl">Sudut</span>' + seg('sudut', [['BULAT', 'Membulat'], ['TEGAS', 'Tegas']], '', dis) +
            '<span class="ke-lbl">Bingkai</span>' + seg('bingkai', [['TANPA', 'Tanpa'], ['TIPIS', 'Tipis'], ['TEBAL', 'Tebal']], '', dis) +
            '<span class="ke-lbl">Ornamen</span>' + seg('ornamen', [['TANPA', 'Tanpa'], ['GARIS', 'Garis pembatas'], ['LENGKUNG', 'Lengkungan'], ['GEOMETRIS', 'Geometris']], '', dis) +
            '<p class="kecil mute">Hindari tinta/foil metalik dan stiker berlapis logam: dapat mengganggu pembacaan RFID 13,56 MHz.</p>') +
          bagian('Elemen kartu', '<span class="ke-lbl">Kepala</span><div class="chip-daftar">' + cek('tampil.LOGO_BGN', 'Logo BGN') + cek('tampil.LOGO_SPPG', 'Logo SPPG') + cek('tampil.SPPG_TENGAH', 'Nama SPPG di antara logo') + cek('tampil.INGGRIS', 'National Nutrition Agency') + cek('tampil.YAYASAN', 'Nama yayasan') + cek('tampil.ID_SPPG', 'ID SPPG') + cek('tampil.ALAMAT', 'Alamat SPPG') + cek('tampil.KONTAK', 'Telepon & email') + '</div>' +
            '<span class="ke-lbl">Identitas petugas</span><div class="chip-daftar">' + cek('tampil.FOTO', 'Foto') + cek('tampil.PAS_FOTO', 'Kotak tempel pas foto 3×4 bila belum ada foto') + cek('tampil.JABATAN', 'Jabatan') + cek('tampil.DIVISI', 'Divisi') + cek('tampil.ID', 'ID petugas') + cek('tampil.BERLAKU', 'Masa berlaku') + cek('tampil.STATUS', 'Tulisan AKTIF') + '</div>' +
            '<p class="kecil mute">Nama lengkap selalu tampil. Foto, nama, jabatan, divisi, dan ID diambil dari data petugas di Portal.</p>' +
            '<span class="ke-lbl">Ukuran foto</span>' + seg('ukuran.foto', [['S', 'Kecil'], ['M', 'Sedang'], ['L', 'Besar']], '', dis) +
            '<span class="ke-lbl">Ukuran logo</span>' + seg('ukuran.logo', [['S', 'Kecil'], ['M', 'Sedang'], ['L', 'Besar']], '', dis) +
            '<span class="ke-lbl">Ukuran nama</span>' + seg('ukuran.nama', [['S', 'Kecil'], ['M', 'Sedang'], ['L', 'Besar']], '', dis)) +
          bagian('Metode absensi', '<span class="ke-lbl">Yang tertulis di kartu</span>' + seg('metode', Object.keys(NAMA_METODE).map(function (m) { return [m, NAMA_METODE[m]]; }), '', dis) +
            '<p class="kecil mute">Hanya mengubah tulisan & petunjuk di kartu. Cara absen yang berlaku tetap diatur di Pengaturan › Alat absen dan Aturan kerja; QR selalu terhubung ke SIPRES.</p>') +
          bagian('Belakang kartu', '<label class="chip"><input type="checkbox" data-t="petunjukOtomatis"' + dis + '> Petunjuk absensi otomatis sesuai metode</label>' +
            '<label class="f"><span>Petunjuk absensi (satu baris = satu nomor; *kata* = tebal)</span><textarea id="ka_pet" rows="3"' + dis + '></textarea></label>' +
            '<label class="f"><span>Judul peringatan</span><input data-t="peringatanJudul"' + dis + '></label>' +
            '<span class="ke-lbl">Peringatan berikon (maks. 5)</span><div id="ka_per" class="ke-per"></div>' + (ubah ? '<button class="btn kecil" id="ka_per_t" type="button">' + P.ikon('tambah') + ' Tambah peringatan</button>' : '') +
            '<span class="ke-lbl">Kartu hilang/ditemukan</span>' + seg('hilang.mode', [['UMUM', 'Informasi umum SPPG'], ['PERSONAL', 'Informasi pemilik']], '', dis) +
            '<p class="kotak-info bahaya kecil" id="ka_hp_info" hidden>Mode pemilik mencetak nama & nomor HP pribadi petugas di kartu. Pastikan petugas setuju. Bila HP kosong, dipakai telepon SPPG.</p>' +
            '<label class="f"><span>Teks kartu hilang (kosong = teks bawaan). Isian: {nama_sppg} {telepon} {alamat} {nama} {hp_pemilik}</span><textarea data-t="hilang.teks" rows="2"' + dis + '></textarea></label>') +
          bagian('Identitas & kategori (semua template)',
            '<div class="baris"><label class="f" style="flex:1"><span>Label relawan | staf</span><input id="ka_label" value="' + esc(v('KARTU_LABEL')) + '"' + dis + '></label><label class="f" style="flex:1"><span>Awalan ID relawan | staf</span><input id="ka_awalan" value="' + esc(v('KARTU_AWALAN')) + '"' + dis + '></label></div>' +
            '<p class="kecil mute">Nomor ID dibuat otomatis, unik, dan terpisah: REL-0001, REL-0002… untuk relawan; STF-0001… untuk staf.</p>' +
            A.pilihSelect('ka_staf', 'Staf ikut mendapat kartu', [['YA', 'Ya'], ['TIDAK', 'Tidak']], v('KARTU_STAF')) +
            '<label class="f"><span>Judul instansi</span><input id="ka_judul" value="' + esc(v('KARTU_JUDUL')) + '"' + dis + '></label>' +
            '<div class="baris" style="align-items:center"><span class="logo-bulat ada-logo" style="margin:0;width:48px;height:48px"><img id="ka_bgn_pv" src="' + esc(logoBgn || r.logo_bgn) + '" alt=""></span><div class="kecil mute" style="flex:1" id="ka_bgn_t">Logo BGN: ' + (logoBgn ? 'file unggahan' : 'logo resmi bawaan Portal') + '</div>' +
              (ubah ? '<label class="btn kecil">Ganti<input type="file" accept="image/png,image/jpeg,image/webp" id="ka_bgn_f" hidden></label>' + (logoBgn ? '<button class="btn kecil" id="ka_bgn_x" type="button">Pakai bawaan</button>' : '') : '') + '</div>' +
            '<label class="f"><span>Alamat singkat (kosong = dari Profil)</span><input id="ka_alamat" value="' + esc(v('KARTU_ALAMAT')) + '" placeholder="' + esc(r.sppg.alamat_kartu) + '"' + dis + '></label>' +
            '<p class="kecil mute">Nama SPPG, logo SPPG, ID SPPG, yayasan, telepon dan alamat diambil dari <a href="#/pengaturan/profil">Profil SPPG</a>' + (r.sppg.telepon ? '' : ' — <b class="teks-merah">telepon/WA belum diisi</b>') + '. Unggah ulang logo di Profil agar versi tajam (resolusi tinggi) tersimpan.</p>') +
          bagian('Poster A5 di dekat alat', ta('ka_ppet', 'KARTU_POSTER_PETUNJUK', 3, 'Petunjuk lengkap') + ta('ka_pper', 'KARTU_POSTER_PERINGATAN', 4, 'Peringatan lengkap (ikon|kalimat)') +
            '<button class="btn" id="ka_poster" type="button">Unduh poster (pratinjau)</button>') +
          bagian('File cetak', A.pilihSelect('ka_tata', 'Tata letak', [['PER_KARTU', 'Per kartu — untuk percetakan kartu ID (disarankan)'], ['A4_8', 'Lembar A4 + tanda potong (8 landscape / 9 potret)'], ['KUSTOM', 'Kustom (baki printer inkjet PVC)']], v('KARTU_CETAK_TATA')) +
            '<div class="baris"><label class="f" style="flex:1"><span>Bleed (mm)</span><input id="ka_bleed" inputmode="decimal" value="' + esc(v('KARTU_CETAK_BLEED')) + '"' + dis + '></label>' + A.pilihSelect('ka_tanda', 'Tanda potong', [['YA', 'Ya'], ['TIDAK', 'Tidak']], v('KARTU_CETAK_TANDA')) + '</div>' +
            A.pilihSelect('ka_susun', 'Susunan sisi di lembar A4', [['BERDAMPINGAN', 'Berdampingan — depan & belakang tiap kartu bersebelahan (cetak satu sisi)'], ['BOLAK_BALIK', 'Bolak-balik — depan halaman 1, belakang halaman 2 (cetak dua sisi)']], v('KARTU_CETAK_SUSUN') || 'BERDAMPINGAN') +
            '<label class="f"><span>Kustom: kolom, baris, margin kiri, margin atas, jarak kolom, jarak baris (mm)</span><input id="ka_kustom" value="' + esc(v('KARTU_CETAK_KUSTOM')) + '"' + dis + '></label>' +
            '<p class="kecil mute">Ukuran CR80 85,6 × 54 mm per sisi. File per kartu dibuat 600 dpi.</p>') +
          (ubah ? '<div class="ke-simpan"><button class="btn" id="ka_reset" type="button">Kembalikan ke awal</button><button class="btn utama" id="ka_s" type="button">Simpan</button></div>' : '') +
        '</div></div>';
      if (!ubah) $$('select', w).forEach(function (s) { if (['ka_contoh', 'ka_tpl'].indexOf(s.id) < 0) s.disabled = true; });

      // ----- isi form dari template yang sedang diedit -----
      function isiDaftarTemplat() {
        $('#ka_tpl').innerHTML = daftar.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === cur.id ? ' selected' : '') + '>' + esc(t.nama) + (t.id === aktifId ? ' · dipakai cetak' : '') + '</option>'; }).join('');
        $('#ka_tst').innerHTML = cur.id === aktifId ? A.lencana('Dipakai saat cetak', 'hijau') : A.lencana('Template lain', '');
        var ta2 = $('#ka_ta'); if (ta2) ta2.hidden = cur.id === aktifId;
        var th = $('#ka_th'); if (th) th.disabled = daftar.length < 2;
      }
      function isiForm() {
        isiDaftarTemplat();
        $$('[data-seg]', w).forEach(function (sg) { var j = sg.dataset.seg; if (j === '_sisi') return; var nil = ambilJalur(cur, j); $$('button', sg).forEach(function (b) { var a = b.dataset.v === nil; b.classList.toggle('utama', a); b.setAttribute('aria-pressed', a); }); });
        $$('[data-t]', w).forEach(function (e) { var nil = ambilJalur(cur, e.dataset.t); if (e.type === 'checkbox') e.checked = !!nil; else e.value = nil == null ? '' : nil; });
        var pal = paletKartu(cur, r.sppg, kartuContoh());
        $$('[data-t="palet.utama"]', w).forEach(function (e) { e.value = pal.utama; e.disabled = !ubah || cur.sumberWarna !== 'KUSTOM'; });
        $$('[data-t="palet.ornamen"]', w).forEach(function (e) { if (cur.ornamenIkut) e.value = pal.utama; e.disabled = !ubah || cur.ornamenIkut; });
        $('#ka_wket').textContent = { BGN: 'Ungu identitas BGN dengan aksen emas.', SPPG: 'Mengikuti warna utama di Profil SPPG' + (r.sppg.warna ? '.' : ' (belum diisi, sementara ungu BGN).'), DIVISI: 'Warna mengikuti divisi petugas; staf berwarna abu tua.', KUSTOM: 'Pilih warna utama sendiri.' }[cur.sumberWarna];
        var pet = $('#ka_pet'); pet.value = petunjukTemplat(cur).join('\n'); pet.disabled = !ubah || cur.petunjukOtomatis;
        $('#ka_hp_info').hidden = cur.hilang.mode !== 'PERSONAL';
        $$('[data-t="hilang.teks"]', w).forEach(function (e) { e.placeholder = cur.hilang.mode === 'PERSONAL' ? HILANG_PERSONAL : HILANG_UMUM; });
        isiPeringatan();
      }
      function isiPeringatan() {
        var opsiIkon = Object.keys(IKON).map(function (i) { return [i, NAMA_IKON[i]]; });
        $('#ka_per').innerHTML = cur.peringatan.map(function (q, i) {
          return '<div class="ke-per-baris" data-i="' + i + '"><select data-pi="ikon" aria-label="Ikon peringatan ' + (i + 1) + '"' + dis + '>' + opsiIkon.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === q.ikon ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' +
            '<input data-pi="teks" maxlength="40" value="' + esc(q.teks) + '" aria-label="Teks peringatan ' + (i + 1) + '"' + dis + '>' +
            (ubah ? '<button type="button" class="btn kecil" data-pa="naik" aria-label="Naikkan"' + (i ? '' : ' disabled') + '>↑</button><button type="button" class="btn kecil" data-pa="turun" aria-label="Turunkan"' + (i < cur.peringatan.length - 1 ? '' : ' disabled') + '>↓</button><button type="button" class="btn kecil" data-pa="hapus" aria-label="Hapus">✕</button>' : '') + '</div>';
        }).join('') || '<p class="kecil mute">Tidak ada peringatan; bagian peringatan tidak tampil di kartu.</p>';
        var tb = $('#ka_per_t'); if (tb) tb.disabled = cur.peringatan.length >= 5;
      }
      function kartuContoh() {
        var aw = $('#ka_awalan') ? $('#ka_awalan').value.split('|') : ['REL-', 'STF-'];
        var k = Object.assign({}, CONTOH[contohId] || r.kartu.filter(function (x) { return x.orang_id === contohId; })[0] || CONTOH._REL);
        k.nomor = (k.kategori === 'STAF' ? aw[1] || 'STF-' : aw[0] || 'REL-') + String(k.nomor || '0001').replace(/^[^0-9]*/, '');
        return k;
      }
      function rUntukPratinjau() {
        var lb = $('#ka_label').value.split('|'), sp = Object.assign({}, r.sppg, { alamat_kartu: $('#ka_alamat').value || r.sppg.alamat_kartu });
        var at = Object.assign({}, r.atur, { label: { RELAWAN: lb[0] || 'RELAWAN', STAF: lb[1] || 'STAF' }, judul: $('#ka_judul').value, templat: daftar, templatAktif: aktifId,
          poster: { petunjuk: baris($('#ka_ppet').value), peringatan: ikonB($('#ka_pper').value) } });
        return Object.assign({}, r, { atur: at, sppg: sp, logo_bgn: logoBgn || r.logo_bgn });
      }
      function baris(t) { return String(t || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
      function ikonB(t) { return baris(t).map(function (s) { var i = s.indexOf('|'); return i > 0 ? { ikon: s.slice(0, i).trim().toLowerCase(), teks: s.slice(i + 1).trim() } : { ikon: 'perisai', teks: s }; }); }
      var tunda, nomorGambar = 0;
      function gambarUlang() {
        clearTimeout(tunda);
        tunda = setTimeout(function () {
          var no = ++nomorGambar, rr = rUntukPratinjau(), k = kartuContoh(), uk = ukuranKartu(cur);
          siapkan(rr, k, logoBgnHd ? { bgn: logoBgnHd } : null, normTemplat(cur)).then(function (d) {
            if (no !== nomorGambar) return;
            var cv = gambarSisi(d, sisi, { pxmm: 10, bulat: true, zonaChip: zona }), u = cv.toDataURL('image/png'); cv.width = 0;
            $('#ka_pv').innerHTML = '<img class="' + (uk[1] > uk[0] ? 'potret' : '') + '" src="' + u + '" alt="Pratinjau kartu sisi ' + sisi + '">';
            $('#ka_info').textContent = (uk[1] > uk[0] ? 'Potret 54 × 85,6 mm' : 'Landscape 85,6 × 54 mm') + ' · ' + NAMA_METODE[cur.metode] + ' · sama dengan hasil cetak';
          });
        }, 180);
      }
      function tandai() { berubah = true; gambarUlang(); }

      // ----- interaksi -----
      w.addEventListener('click', function (e) {
        var b = e.target.closest('[data-seg] button'); if (!b || b.disabled) return;
        var j = b.closest('[data-seg]').dataset.seg, nil = b.dataset.v;
        if (j === '_sisi') { sisi = nil; $$('button', b.parentNode).forEach(function (x) { var a = x === b; x.classList.toggle('utama', a); x.setAttribute('aria-pressed', a); }); return gambarUlang(); }
        aturJalur(cur, j, nil);
        if (j === 'gaya' && GAYA_PRESET[nil]) Object.assign(cur, GAYA_PRESET[nil]);
        if (/^(kepala|ornamen|bingkai|sudut)$/.test(j)) cur.gaya = 'KUSTOM';
        if (j === 'sumberWarna' && nil === 'BGN') { cur.palet.sekunder = PALET_BGN.sekunder; }
        if (j === 'metode' && !cur.petunjukOtomatis) P.toast('Petunjuk ditulis manual. Centang "otomatis" agar mengikuti metode.');
        isiForm(); tandai();
      });
      w.addEventListener('input', function (e) {
        var el = e.target;
        if (el.dataset.t) { aturJalur(cur, el.dataset.t, el.type === 'checkbox' ? (el.checked ? 1 : 0) : el.value); if (el.dataset.t === 'ornamenIkut' || el.dataset.t === 'petunjukOtomatis') { cur[el.dataset.t] = el.checked; isiForm(); } if (el.dataset.t === 'palet.utama') cur.sumberWarna = 'KUSTOM'; return tandai(); }
        if (el.id === 'ka_pet') { cur.petunjuk = baris(el.value).slice(0, 6); return tandai(); }
        if (el.dataset.pi) { var i = +el.closest('[data-i]').dataset.i; cur.peringatan[i][el.dataset.pi] = el.value; return tandai(); }
        if (el.closest('.ke-kanan')) tandai();
      });
      w.addEventListener('change', function (e) {
        var el = e.target;
        if (el.dataset.pi) { var i = +el.closest('[data-i]').dataset.i; cur.peringatan[i][el.dataset.pi] = el.value; return tandai(); }
        if (el.dataset.t && el.type === 'checkbox') return; // sudah ditangani 'input'
        if (el.id === 'ka_contoh') { contohId = el.value; return gambarUlang(); }
        if (el.id === 'ka_zona') { zona = el.checked; return gambarUlang(); }
        if (el.id === 'ka_tpl') { cur = daftar.filter(function (t) { return t.id === el.value; })[0] || cur; isiForm(); return gambarUlang(); }
        if (el.closest('.ke-kanan')) tandai();
      });
      $('#ka_per').addEventListener('click', function (e) {
        var b = e.target.closest('[data-pa]'); if (!b) return;
        var i = +b.closest('[data-i]').dataset.i, a = b.dataset.pa, pr = cur.peringatan;
        if (a === 'hapus') pr.splice(i, 1);
        if (a === 'naik' && i > 0) pr.splice(i - 1, 0, pr.splice(i, 1)[0]);
        if (a === 'turun' && i < pr.length - 1) pr.splice(i + 1, 0, pr.splice(i, 1)[0]);
        isiPeringatan(); tandai();
      });
      var bt = $('#ka_per_t'); if (bt) bt.onclick = function () { if (cur.peringatan.length < 5) { cur.peringatan.push({ ikon: 'perisai', teks: 'Peringatan baru' }); isiPeringatan(); tandai(); } };
      var tb2 = $('#ka_tb'); if (tb2) tb2.onclick = function () {
        if (daftar.length >= 12) return P.toast('Maksimal 12 template.', true);
        var t = salin(cur); t.id = idBaru(daftar); t.nama = (cur.nama + ' (salinan)').slice(0, 60); daftar.push(t); cur = t; isiForm(); tandai();
        P.toast('Template baru dibuat dari "' + cur.nama.replace(' (salinan)', '') + '". Ubah lalu Simpan.');
      };
      var tn = $('#ka_tn'); if (tn) tn.onclick = function () {
        var l = P.lembar({ judul: 'Ganti nama template', isi: P.fInput('kt_n', 'Nama template', cur.nama, { wajib: 1 }), tombol: [{ label: 'Batal', klik: function (x2) { x2.tutup(); } },
          { label: 'Pakai', kelas: 'utama', klik: function (x2) { var nm = $('#f_kt_n', x2.root).value.trim().slice(0, 60); if (!nm) return P.toast('Nama wajib diisi.', true); cur.nama = nm; x2.tutup(); isiDaftarTemplat(); berubah = true; } }] });
        return l;
      };
      var th2 = $('#ka_th'); if (th2) th2.onclick = function () {
        if (daftar.length < 2) return;
        P.konfirmasi('Hapus template "' + cur.nama + '"?', 'Kartu yang sudah dicetak tidak berubah. Perubahan baru berlaku setelah Simpan.', 'Hapus', true).then(function (y) {
          if (!y) return; daftar = daftar.filter(function (t) { return t !== cur; }); if (aktifId === cur.id) aktifId = daftar[0].id; cur = daftar[0]; isiForm(); tandai();
        });
      };
      var tA = $('#ka_ta'); if (tA) tA.onclick = function () { aktifId = cur.id; isiDaftarTemplat(); berubah = true; P.toast('"' + cur.nama + '" jadi template bawaan cetak setelah Simpan.'); };
      var rs = $('#ka_reset'); if (rs) rs.onclick = function () {
        P.konfirmasi('Kembalikan "' + cur.nama + '" ke desain awal?', 'Warna, elemen, ornamen, metode, dan teks belakang template ini kembali ke bawaan. Berlaku setelah Simpan.', 'Kembalikan').then(function (y) {
          if (!y) return; var t = templatAwal(cur.id, cur.nama), i = daftar.indexOf(cur); daftar[i] = t; cur = t; isiForm(); tandai();
        });
      };
      var fb = $('#ka_bgn_f'); if (fb) fb.onchange = function () {
        var fl = this.files[0]; if (!fl) return;
        Promise.all([A.gambarKeDataUrl(fl, { maksSisi: 400, maksPanjang: 45000, jenis: 'logo' }), A.gambarHd(fl, 768)]).then(function (h) {
          logoBgn = h[0]; logoBgnHd = h[1]; $('#ka_bgn_pv').src = h[0]; $('#ka_bgn_t').textContent = 'Logo BGN: file unggahan (versi tajam disimpan)'; tandai(); P.toast('Logo siap. Ketuk Simpan.');
        }, function (e) { P.toast(e.message || 'Gambar tidak bisa dibaca.', true); });
      };
      var bx = $('#ka_bgn_x'); if (bx) bx.onclick = function () { logoBgn = ''; logoBgnHd = ''; $('#ka_bgn_pv').src = r.logo_bgn; $('#ka_bgn_t').textContent = 'Logo BGN: logo resmi bawaan Portal'; tandai(); };
      $('#ka_poster').onclick = function () { var b = this, rr = rUntukPratinjau(); P.sibuk(b, true); buatPoster(rr).then(function (pdf) { P.sibuk(b, false); unduhPdf('Poster petunjuk absensi A5.pdf', pdf); }, function (e) { P.sibuk(b, false); P.galat(e); }); };
      var bs = $('#ka_s'); if (bs) bs.onclick = function () {
        var akt = daftar.filter(function (t) { return t.id === aktifId; })[0] || daftar[0];
        var nilai = { KARTU_TEMPLAT: JSON.stringify(daftar.map(normTemplat)), KARTU_TEMPLAT_AKTIF: aktifId,
          // kunci lama tetap diisi dari template bawaan supaya fitur & laporan lama tetap konsisten
          KARTU_GAYA: { KOP: 'BERSIH', PUTIH: 'BERSIH', PENUH: 'PENUH', PITA: 'PITA' }[akt.kepala], KARTU_WARNA: { BGN: 'UNGU', SPPG: 'SPPG', DIVISI: 'DIVISI' }[akt.sumberWarna] || akt.palet.utama.toUpperCase(),
          KARTU_TAMPIL: ['FOTO', 'DIVISI', 'ID', 'BERLAKU', 'STATUS'].filter(function (k) { return akt.tampil[k]; }).join(','), KARTU_METODE: akt.metode, KARTU_PERINGATAN_JUDUL: akt.peringatanJudul,
          KARTU_PERINGATAN: akt.peringatan.map(function (q) { return q.ikon + '|' + q.teks; }).join('\n') || 'perisai|Patuhi aturan dapur',
          KARTU_STAF: $('#ka_staf').value, KARTU_LABEL: $('#ka_label').value, KARTU_AWALAN: $('#ka_awalan').value, KARTU_JUDUL: $('#ka_judul').value, KARTU_LOGO_BGN: logoBgn, KARTU_ALAMAT: $('#ka_alamat').value,
          KARTU_POSTER_PETUNJUK: $('#ka_ppet').value, KARTU_POSTER_PERINGATAN: $('#ka_pper').value, KARTU_CETAK_TATA: $('#ka_tata').value, KARTU_CETAK_BLEED: $('#ka_bleed').value, KARTU_CETAK_TANDA: $('#ka_tanda').value, KARTU_CETAK_SUSUN: $('#ka_susun').value, KARTU_CETAK_KUSTOM: $('#ka_kustom').value };
        if (!akt.petunjukOtomatis && akt.petunjuk.length) nilai.KARTU_PETUNJUK = akt.petunjuk.join('\n');
        var kirim = { nilai: nilai }; if (logoBgnHd !== undefined) kirim.gambarHd = { logo_bgn: logoBgnHd || '' };
        P.sibuk(bs, true);
        P.api('pengaturanSimpan', kirim).then(function () { P.sibuk(bs, false); berubah = false; logoBgnHd = undefined; P.toast('Desain kartu tersimpan. Kartu yang dicetak berikutnya memakai template ini.'); }, function (e) { P.sibuk(bs, false); P.galat(e); });
      };
      isiForm(); gambarUlang();
    }, function (e) { P.gagalMuat(w, e, function () { P.PENGATURAN.kartu[1](w, ubah); }); });
  }, function () { var s = P.S.sesi || {}; return s.admin || (P.hak('ORANG').cakupan === 'SEMUA' && P.bolehUbah('ORANG')); }];

  // ---------- Identitas produk SIPRES & label alat ----------
  var SIPRES = { nama: 'SIPRES', sistem: 'Sistem Presensi SPPG', jenis: 'SMART ATTENDANCE DEVICE', teknologi: 'RFID + QR CODE', versi: '1.4.10', pembuat: 'Fatur Rizky Fahriansyah' };
  P.SIPRES = SIPRES;
  /** Label nama alat 80 × 50 mm untuk ditempel di kotak alat. */
  function buatLabelAlat(a) {
    var s = 14, W = 80, H = 50;
    return siapHuruf().then(function () {
      var cv = document.createElement('canvas'); cv.width = W * s; cv.height = H * s;
      var c = cv.getContext('2d');
      var g = c.createLinearGradient(0, 0, cv.width, cv.height); g.addColorStop(0, '#1d1033'); g.addColorStop(1, '#4a2373'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.3 * s; kotakBulat(c, 2 * s, 2 * s, (W - 4) * s, (H - 4) * s, 2.5 * s); c.stroke();
      ikonRfid(c, (W - 11) * s, 10.5 * s, 9 * s, '#c9b3e3');
      c.fillStyle = '#fff'; huruf(c, s, 800, 22); teksSpasi(c, SIPRES.nama, 6 * s, 14 * s, 1.1 * s, 'kiri');
      huruf(c, s, 700, 6.2); c.fillStyle = '#d8c7ee'; teksSpasi(c, SIPRES.jenis, 6 * s, 18.6 * s, 0.45 * s, 'kiri');
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(6 * s, 21.2 * s, (W - 12) * s, 0.25 * s);
      [['MODEL', String(a.nama || 'SIPRES-01').toUpperCase()], ['TECHNOLOGY', SIPRES.teknologi], ['VERSION', a.versi || SIPRES.versi]].forEach(function (b, i) {
        var y = 26.4 + i * 4.6;
        huruf(c, s, 700, 5.6); c.fillStyle = '#bba6d6'; teksSpasi(c, b[0], 6 * s, y * s, 0.35 * s, 'kiri');
        huruf(c, s, 800, 7.6); c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(b[1], 27 * s, y * s);
      });
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(6 * s, 38.4 * s, (W - 12) * s, 0.25 * s);
      huruf(c, s, 500, 5.2); c.fillStyle = '#d8c7ee'; c.textAlign = 'left'; c.fillText('Designed, Developed & Assembled by', 6 * s, 42.2 * s);
      huruf(c, s, 800, 7.4); c.fillStyle = '#fff'; c.fillText(SIPRES.pembuat, 6 * s, 45.6 * s);
      return jpegDari(cv, 0.95).then(function (j) { j.wmm = W; j.hmm = H; return pdfDari([j]); });
    });
  }

  // ---------- Stiker bungkus kotak alat (6 sisi) ----------
  // 1.44: desain baru — biru tua BGN + aksen emas, dua logo, panduan bergambar, arti bunyi berwarna, perawatan, QR Portal.
  var NAVY_TUA = '#081634', NAVY = '#13357a', BIRU_MUDA = '#a9c8ff', TEKS_LEMBUT = '#dbe7ff', EMAS = '#f4b938', MERAH_POTONG = '#e0245e';
  var IK2 = {
    kartu: 'M3 6h18v12H3z M6 10h5 M6 14h7',
    layar: 'M3 5h18v11H3z M8 20h8 M12 16v4',
    wifi: 'M2 9a15 15 0 0 1 20 0 M5 12.5a10 10 0 0 1 14 0 M8.5 16a5 5 0 0 1 7 0 M12 19.5h.01',
    bunyi: 'M4 9v6h4l5 4V5L8 9z M16 9a4 4 0 0 1 0 6 M18.5 6.5a8 8 0 0 1 0 11',
    qr: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h2v2h-2z M18 14h2v2 M14 18h2v2 M18 18h2v2h-2',
    awan: 'M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 7 18z',
    petir: 'M13 2 4 14h7l-1 8 9-12h-7z',
    tetes: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
    larang: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M5.6 5.6l12.8 12.8',
    steker: 'M9 2v5 M15 2v5 M6 7h12v4a6 6 0 0 1-12 0z M12 17v5',
    lap: 'M4 7h16v11H4z M4 11h16 M8 7V4h8v3',
    matahari: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4',
    centang: 'M5 12l5 5L20 7',
    jam: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3 2'
  };
  function ikon2(c, nama, cx, cy, uk, warna, tebal) {
    var p = new Path2D(IK2[nama] || IKON[nama] || IKON.perisai), sk = uk / 24;
    c.save(); c.translate(cx - uk / 2, cy - uk / 2); c.scale(sk, sk); c.strokeStyle = warna; c.lineWidth = tebal || 1.8; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(p); c.restore();
  }
  /** Latar biru tua bergradasi + pola garis miring halus di pojok + garis emas tipis di tepi atas. */
  function latarPanel(c, x, y, w, h, s) {
    var g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, NAVY_TUA); g.addColorStop(1, NAVY); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.strokeStyle = 'rgba(255,255,255,.045)'; c.lineWidth = Math.max(1, 1.6 * s);
    for (var k = -h; k < w * 0.45; k += 5 * s) { c.beginPath(); c.moveTo(x + w - k, y); c.lineTo(x + w - k - h, y + h); c.stroke(); }
    var rg = c.createRadialGradient(x + w * 0.85, y + h * 0.1, 0, x + w * 0.85, y + h * 0.1, Math.max(w, h) * 0.6); rg.addColorStop(0, 'rgba(120,170,255,.18)'); rg.addColorStop(1, 'rgba(120,170,255,0)');
    c.fillStyle = rg; c.fillRect(x, y, w, h);
    c.restore();
  }
  function garisTipis(c, x1, y1, x2, y2, s, warna) { c.fillStyle = warna || 'rgba(255,255,255,.2)'; c.fillRect(x1, y1, x2 - x1, Math.max(1, 0.25 * s)); }
  /** 1.45: logo bulat dengan sudut putih (stempel di atas latar putih) dipotong melingkar supaya tampil penuh tanpa tepi putih. */
  function sudutPutih(img) {
    if (!img) return false;
    if (img.__putih !== undefined) return img.__putih;
    try {
      var k = document.createElement('canvas'); k.width = k.height = 24; var x = k.getContext('2d'); x.drawImage(img, 0, 0, 24, 24);
      var d = x.getImageData(0, 0, 24, 24).data;
      img.__putih = [0, 23, 24 * 23, 24 * 24 - 1].every(function (i) { var p = i * 4; return d[p + 3] > 200 && d[p] > 225 && d[p + 1] > 225 && d[p + 2] > 225; });
    } catch (e) { img.__putih = false; }
    return img.__putih;
  }
  /** Logo utuh tanpa lapisan putih. Sudut putih logo bulat disembunyikan dengan potongan lingkaran. */
  function gambarLogo(c, img, x, y, w, h) {
    if (!img) return;
    if (!sudutPutih(img)) return gambarContain(c, img, x, y, w, h);
    var d = Math.min(w, h);
    c.save(); c.beginPath(); c.arc(x + w / 2, y + h / 2, d / 2 * 0.985, 0, Math.PI * 2); c.clip(); gambarContain(c, img, x, y, w, h); c.restore();
  }
  function chipBunyi(c, x, y, w, h, s, warna, judul, isi) {
    kotakBulat(c, x, y, w, h, h / 2); c.fillStyle = 'rgba(255,255,255,.08)'; c.fill(); c.strokeStyle = warna; c.lineWidth = Math.max(1, 0.35 * s); c.stroke();
    c.fillStyle = warna; c.beginPath(); c.arc(x + h / 2, y + h / 2, h * 0.28, 0, Math.PI * 2); c.fill();
    huruf(c, s, 800, 7.2); c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(judul, x + h * 0.92, y + h * 0.66);
    var lj = c.measureText(judul).width; huruf(c, s, 600, 6.6); c.fillStyle = TEKS_LEMBUT; c.fillText(isi, x + h * 0.92 + lj + 1.2 * s, y + h * 0.66);
  }
  function jendela(c, x, y, w, h, s, label, ukuran) {
    kotakBulat(c, x - 3 * s, y - 3 * s, w + 6 * s, h + 6 * s, 2.5 * s); c.fillStyle = '#040b1c'; c.fill();
    c.strokeStyle = 'rgba(244,185,56,.6)'; c.lineWidth = Math.max(1, 0.35 * s); c.stroke();
    c.fillStyle = '#ffffff'; c.fillRect(x, y, w, h);
    c.save(); c.setLineDash([1.4 * s, 0.9 * s]); c.strokeStyle = MERAH_POTONG; c.lineWidth = Math.max(1, 0.3 * s); c.strokeRect(x, y, w, h); c.restore();
    huruf(c, s, 800, h > 20 * s ? 7.2 : 6); c.fillStyle = MERAH_POTONG; c.textAlign = 'center'; c.fillText(label, x + w / 2, y + h / 2 + 0.4 * s);
    huruf(c, s, 600, 5.8); c.fillStyle = '#7a86a3'; c.fillText(ukuran, x + w / 2, y + h / 2 + 3.9 * s); c.textAlign = 'left';
  }
  /** Ukuran huruf terbesar (pt) di antara maks..min yang muat dalam lebar px; huruf sudah dipasang. */
  function pasHuruf(c, s, teks, berat, maks, min, lebarPx) {
    var uk = maks; huruf(c, s, berat, uk);
    while (uk > min && c.measureText(teks).width > lebarPx) { uk = Math.max(min, uk - 0.2); huruf(c, s, berat, uk); }
    return uk;
  }
  /** Pecah teks polos menjadi baris-baris yang muat lebarPx (huruf harus sudah dipasang). */
  function pecahPolos(c, teks, lebarPx) {
    var kata = String(teks || '').split(/\s+/).filter(Boolean), baris = [], kini = '';
    kata.forEach(function (k) { var coba = kini ? kini + ' ' + k : k; if (kini && c.measureText(coba).width > lebarPx) { baris.push(kini); kini = k; } else kini = coba; });
    if (kini) baris.push(kini);
    return baris;
  }
  /** Lubang kabel/colokan: lingkaran merah putus-putus + ikon steker. */
  function lubangKabel(c, cx, cy, r, s) {
    c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
    c.save(); c.setLineDash([1.2 * s, 0.8 * s]); c.strokeStyle = MERAH_POTONG; c.lineWidth = Math.max(1, 0.35 * s); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke(); c.restore();
    ikon2(c, 'steker', cx, cy - 0.6 * s, r * 0.9, MERAH_POTONG, 1.8);
    huruf(c, s, 800, 5.2); c.fillStyle = MERAH_POTONG; c.textAlign = 'center'; c.fillText('LUBANG KABEL', cx, cy + r + 2.6 * s); c.textAlign = 'left';
  }
  /** Kop stiker (1.45): logo BGN & SPPG penuh, Badan Gizi Nasional, nama SPPG, yayasan · ID, alamat, telepon · email; kanan: SIPRES + model. Tinggi pita H mm. */
  function kopStiker(c, x0, y0, w, H, o, s) {
    var M = function (mm) { return mm * s; }, tx = function (mm) { return x0 + M(mm); }, ty = function (mm) { return y0 + M(mm); }, sp = o.sppg || {};
    var d = Math.min(H - 6, 19), yl = (H - d) / 2;
    gambarLogo(c, o.bgn, tx(5), ty(yl), M(d), M(d));
    gambarLogo(c, o.logo, tx(5 + d + 2.4), ty(yl), M(d), M(d));
    var xT = 5 + 2 * d + 2.4 + 4, wR = w >= 170 ? 44 : 0, lebar = w - xT - wR - (wR ? 5 : 5);
    var baris = [];
    baris.push({ t: String(o.judul || 'BADAN GIZI NASIONAL').toUpperCase(), b: 800, maks: 7.6, min: 6.4, w: EMAS, sp: 0.35 });
    baris.push({ t: String(sp.nama || 'SPPG').toUpperCase(), b: 800, maks: 10.5, min: 7.4, w: '#fff' });
    var k3 = [sp.yayasan, sp.id_sppg ? 'ID SPPG ' + sp.id_sppg : ''].filter(Boolean).join(' · ');
    if (k3) baris.push({ t: k3, b: 600, maks: 6.8, min: 6, w: TEKS_LEMBUT });
    var alamat = String(sp.alamat_kartu || sp.alamat || '').trim();
    if (alamat) baris.push({ t: alamat, b: 500, maks: 6.4, min: 6, w: TEKS_LEMBUT, bungkus: 2 });
    var kontak = [sp.telepon ? 'Telp. ' + P.hpTampil(sp.telepon) : '', sp.email ? 'Email: ' + sp.email : ''].filter(Boolean).join(' · ');
    if (kontak) baris.push({ t: kontak, b: 500, maks: 6.4, min: 6, w: TEKS_LEMBUT });
    // susun baris (alamat boleh 2 baris bila tidak muat di 6 pt)
    var isi = [];
    baris.forEach(function (z) {
      var uk = pasHuruf(c, s, z.t, z.b, z.maks, z.min, M(lebar));
      var pot = c.measureText(z.t).width > M(lebar) && z.bungkus ? pecahPolos(c, z.t, M(lebar)).slice(0, z.bungkus) : [z.t];
      pot.forEach(function (t) { isi.push({ t: t, uk: uk, b: z.b, w: z.w, sp: z.sp, tinggi: uk * PT * 1.28 }); });
    });
    var total = isi.reduce(function (n, z) { return n + z.tinggi; }, 0), y = (H - total) / 2;
    isi.forEach(function (z) {
      y += z.tinggi; huruf(c, s, z.b, z.uk); c.fillStyle = z.w; c.textAlign = 'left';
      var t = z.t; while (c.measureText(t).width > M(lebar) && t.length > 4) t = t.slice(0, -2) + '…';
      if (z.sp) teksSpasi(c, t, tx(xT), ty(y - z.tinggi * 0.22), M(z.sp), 'kiri'); else c.fillText(t, tx(xT), ty(y - z.tinggi * 0.22));
    });
    if (wR) {
      var xr = w - 5;
      c.fillStyle = 'rgba(244,185,56,.55)'; c.fillRect(tx(w - wR - 2), ty(4), Math.max(1, M(0.3)), M(H - 8));
      huruf(c, s, 800, Math.min(17, H * 0.62)); c.fillStyle = '#fff'; teksSpasi(c, 'SIPRES', tx(xr), ty(H * 0.47), M(0.8), 'kanan');
      huruf(c, s, 700, 5.8); c.fillStyle = EMAS; teksSpasi(c, 'SISTEM PRESENSI SPPG', tx(xr), ty(H * 0.47 + 4.2), M(0.25), 'kanan');
      huruf(c, s, 800, 7.2); c.fillStyle = BIRU_MUDA; c.textAlign = 'right'; c.fillText(o.model, tx(xr), ty(H * 0.47 + 9.4)); c.textAlign = 'left';
    }
    garisTipis(c, tx(5), ty(H), tx(w - 5), 0, s, 'rgba(244,185,56,.6)');
  }
  /** Menggambar satu sisi kotak. o: { s, P, L, T, b, model, versi, pembuat, sppg, logo, bgn, qr, kabel, angka } — ukuran mm, (X,Y) px termasuk bleed. */
  function sisiKotak(c, jenis, X, Y, o) {
    var s = o.s, M = function (mm) { return mm * s; };
    var u = ukuranSisi(jenis, o), w = u[0], h = u[1], b = o.b || 0;
    latarPanel(c, X, Y, M(w + 2 * b), M(h + 2 * b), s);
    var x0 = X + M(b), y0 = Y + M(b), tx = function (mm) { return x0 + M(mm); }, ty = function (mm) { return y0 + M(mm); };
    c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    var namaSppg = String(o.sppg.nama || 'SPPG').toUpperCase(), KOP = 27, kabel = String(o.kabel || 'BELAKANG_KIRI');
    if (jenis === 'depan') {
      kopStiker(c, x0, y0, w, KOP, o, s);
      var yA = KOP + 5, yB = h - 16;
      var lx = 8, ly = yA + 1, lw = 72, lh = 26;
      jendela(c, tx(lx), ty(ly), M(lw), M(lh), s, 'POTONG · JENDELA LAYAR', lw + ' × ' + lh + ' mm');
      if (o.angka) {
        var ax = lx, ay = ly + lh + 5.5, aw = 31, ah = 14;
        jendela(c, tx(ax), ty(ay), M(aw), M(ah), s, 'POTONG', aw + ' × ' + ah + ' mm');
        huruf(c, s, 800, 7.6); c.fillStyle = '#fff'; teksSpasi(c, 'JAM · HADIR', tx(ax + aw + 5), ty(ay + 5), M(0.3), 'kiri');
        huruf(c, s, 600, 6.4); c.fillStyle = TEKS_LEMBUT; c.fillText('In masuk · Out pulang', tx(ax + aw + 5), ty(ay + 9.4)); c.fillText('Err ditolak · OFF offline', tx(ax + aw + 5), ty(ay + 12.6));
      } else { huruf(c, s, 800, 7.4); c.fillStyle = BIRU_MUDA; teksSpasi(c, 'LAYAR STATUS', tx(lx + lw / 2), ty(ly + lh + 8), M(0.35), 'tengah'); }
      // zona tempel kartu
      var ruangX = w - 6 - (lx + lw + 10), r = Math.max(14, Math.min(25, (yB - yA - 4) / 2, ruangX / 2 - 2)), cx = w - 6 - r - 4, cy = (yA + yB) / 2;
      [[r + 3.6, 'rgba(169,200,255,.10)'], [r + 1.4, 'rgba(169,200,255,.18)'], [r - 1, 'rgba(8,22,52,.55)']].forEach(function (z) { c.fillStyle = z[1]; c.beginPath(); c.arc(tx(cx), ty(cy), M(z[0]), 0, Math.PI * 2); c.fill(); });
      c.strokeStyle = EMAS; c.lineWidth = M(0.7); c.beginPath(); c.arc(tx(cx), ty(cy), M(r - 1.6), 0, Math.PI * 2); c.stroke();
      c.save(); c.setLineDash([M(0.6), M(1.2)]); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = M(0.35); c.beginPath(); c.arc(tx(cx), ty(cy), M(r + 1.4), 0, Math.PI * 2); c.stroke(); c.restore();
      ikonRfid(c, tx(cx - r * 0.3), ty(cy - r * 0.26), M(r * 0.9), '#fff');
      huruf(c, s, 800, 8.6); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText('TEMPEL KARTU', tx(cx), ty(cy + r * 0.44));
      huruf(c, s, 800, 7); c.fillStyle = EMAS; c.fillText('DI SINI', tx(cx), ty(cy + r * 0.44 + 4.2)); c.textAlign = 'left';
      // kaki: 4 langkah bernomor
      garisTipis(c, tx(6), ty(h - 14.5), tx(w - 6), 0, s);
      var langkah = [['kartu', 'Tempel kartu'], ['bunyi', 'Tunggu bip'], ['layar', 'Cek nama di layar'], ['qr', 'Gangguan? Pindai QR']], kol = (w - 12) / langkah.length;
      langkah.forEach(function (l, i) {
        var x = 6 + kol * i, ly2 = h - 7.4;
        c.fillStyle = 'rgba(244,185,56,.18)'; c.beginPath(); c.arc(tx(x + 4), ty(ly2), M(4), 0, Math.PI * 2); c.fill();
        ikon2(c, l[0], tx(x + 4), ty(ly2), M(5), EMAS, 1.8);
        huruf(c, s, 700, 5.6); c.fillStyle = BIRU_MUDA; c.fillText('LANGKAH ' + (i + 1), tx(x + 9.6), ty(ly2 - 1.4));
        pasHuruf(c, s, l[1], 800, 7.4, 6.2, M(kol - 11)); c.fillStyle = '#fff'; c.fillText(l[1], tx(x + 9.6), ty(ly2 + 2.8));
      });
    } else if (jenis === 'belakang') {
      kopStiker(c, x0, y0, w, KOP, o, s);
      var kiri = 6, kanan = w * 0.53, yT = KOP + 6;
      // kolom kiri: petunjuk + arti bunyi
      huruf(c, s, 800, 8.4); c.fillStyle = '#fff'; teksSpasi(c, 'PETUNJUK PENGGUNAAN', tx(kiri), ty(yT), M(0.4), 'kiri');
      garisTipis(c, tx(kiri), ty(yT + 1.6), tx(kiri + 28), 0, s, EMAS);
      var pet = ['Tempelkan kartu petugas pada lingkaran di bagian depan.', 'Tunggu bunyi bip; nama dan MASUK/PULANG tampil di layar.', 'Internet putus? Tetap tempel; absen tersimpan dan dikirim otomatis.', 'Alat mati? Minta petugas absen memindai QR di kartu Anda.'];
      var y = yT + 4.4, tb = 6.8 * PT * 1.25;
      pet.forEach(function (t, i) {
        huruf(c, s, 600, 6.8); var bar = pecahPolos(c, t, M(kanan - kiri - 11));
        c.fillStyle = EMAS; c.beginPath(); c.arc(tx(kiri + 2.4), ty(y + 1.7), M(2.4), 0, Math.PI * 2); c.fill();
        huruf(c, s, 800, 6.6); c.fillStyle = NAVY_TUA; c.textAlign = 'center'; c.fillText(String(i + 1), tx(kiri + 2.4), ty(y + 2.8)); c.textAlign = 'left';
        huruf(c, s, 600, 6.8); c.fillStyle = TEKS_LEMBUT; bar.forEach(function (t2, j) { c.fillText(t2, tx(kiri + 6.6), ty(y + 2.9 + j * tb)); });
        y += bar.length * tb + 1.5;
      });
      var yBun = Math.min(y + 2.6, h - 30);
      huruf(c, s, 800, 7); c.fillStyle = EMAS; teksSpasi(c, 'ARTI BUNYI', tx(kiri), ty(yBun + 2), M(0.35), 'kiri');
      var cw = (kanan - kiri - 4) / 3;
      chipBunyi(c, tx(kiri), ty(yBun + 3.8), M(cw - 1.6), M(7.6), s, '#3ecf8e', '1×', 'berhasil');
      chipBunyi(c, tx(kiri + cw), ty(yBun + 3.8), M(cw - 1.6), M(7.6), s, EMAS, '2×', 'ulangi');
      chipBunyi(c, tx(kiri + cw * 2), ty(yBun + 3.8), M(cw - 1.6), M(7.6), s, '#ff5a6e', '3×', 'ditolak');
      // kolom kanan: komposisi + QR + aturan
      var kotakB = h - 18;
      c.fillStyle = 'rgba(255,255,255,.07)'; kotakBulat(c, tx(kanan), ty(KOP + 2.5), M(w - kanan - 6), M(kotakB - KOP - 2.5), M(2.5)); c.fill();
      huruf(c, s, 800, 7.4); c.fillStyle = '#fff'; teksSpasi(c, 'KOMPOSISI & SISTEM', tx(kanan + 3.5), ty(yT), M(0.35), 'kiri');
      var qw = o.qr ? 19 : 0, lebarKom = w - kanan - 6 - 7 - (qw ? qw + 4 : 0);
      var kom = [['Pengendali', 'ESP32 · Wi-Fi 2,4 GHz'], ['Pembaca', 'RFID RC522 13,56 MHz'], ['Layar', o.angka ? 'LCD 16×2 + angka 4 digit' : 'LCD 16×2'], ['Daya', 'Adaptor 9V 1A'], ['Sistem', 'Portal SPPG · offline & sinkron']];
      var yk = yT + 4.6, tk = 6.4 * PT * 1.22;
      kom.forEach(function (k) {
        huruf(c, s, 700, 5.6); c.fillStyle = BIRU_MUDA; c.fillText(k[0].toUpperCase(), tx(kanan + 3.5), ty(yk + 2.2));
        huruf(c, s, 700, 6.4); c.fillStyle = '#fff'; var bar = pecahPolos(c, k[1], M(lebarKom - 19));
        bar.forEach(function (t2, j) { c.fillText(t2, tx(kanan + 22), ty(yk + 2.2 + j * tk)); });
        yk += Math.max(4, bar.length * tk + 1.4);
      });
      if (o.qr) {
        var qx = w - 6 - 3.5 - qw, qy = yT - 2.6;
        kotakBulat(c, tx(qx - 1), ty(qy - 1), M(qw + 2), M(qw + 2), M(1.6)); c.fillStyle = '#fff'; c.fill();
        var n = o.qr.getModuleCount(), sel = qw / n; c.fillStyle = '#081634';
        for (var qi = 0; qi < n; qi++) for (var qj = 0; qj < n; qj++) if (o.qr.isDark(qi, qj)) c.fillRect(tx(qx + qj * sel), ty(qy + qi * sel), Math.ceil(M(sel)) + 0.5, Math.ceil(M(sel)) + 0.5);
        huruf(c, s, 800, 5.6); c.fillStyle = EMAS; c.textAlign = 'center'; c.fillText('PORTAL SPPG', tx(qx + qw / 2), ty(qy + qw + 3.6)); c.textAlign = 'left';
      }
      var aturan = ['Satu kartu untuk satu petugas; dilarang titip absen.', 'Kartu hilang/rusak? Segera lapor Admin.', 'Tidak bisa absen? Minta petugas memindai QR kartu.'], ya = Math.max(yk + 1.2, o.qr ? yT + qw + 3.2 : 0);
      huruf(c, s, 600, 6.2); var bA = []; aturan.forEach(function (t) { pecahPolos(c, '• ' + t, M(w - kanan - 16)).forEach(function (x) { bA.push(x); }); });
      var ta = 6.2 * PT * 1.25, tinggiA = 6.4 + bA.length * ta + 1.6;
      if (ya + tinggiA <= kotakB - 1.5) {
        c.fillStyle = 'rgba(244,185,56,.13)'; kotakBulat(c, tx(kanan + 2.5), ty(ya), M(w - kanan - 11), M(tinggiA), M(2)); c.fill();
        huruf(c, s, 800, 6.4); c.fillStyle = EMAS; c.fillText('ATURAN PAKAI', tx(kanan + 5), ty(ya + 4.4));
        huruf(c, s, 600, 6.2); c.fillStyle = TEKS_LEMBUT; bA.forEach(function (t2, j) { c.fillText(t2, tx(kanan + 5), ty(ya + 8.4 + j * ta)); });
      }
      // papan nama bawah (menghindari lubang kabel)
      var lubangKiri = kabel === 'BELAKANG_KIRI', lubangKanan = kabel === 'BELAKANG_KANAN', ax0 = lubangKiri ? 24 : kiri, ax1 = lubangKanan ? w - 24 : w - 6, py = h - 13;
      garisTipis(c, tx(kiri), ty(py - 2.6), tx(w - 6), 0, s, 'rgba(244,185,56,.5)');
      [['MODEL', o.model], ['TEKNOLOGI', 'RFID + QR'], ['VERSI', o.versi]].forEach(function (z, i) {
        var x = ax0 + i * 30; huruf(c, s, 700, 5.6); c.fillStyle = BIRU_MUDA; teksSpasi(c, z[0], tx(x), ty(py + 1.8), M(0.25), 'kiri');
        huruf(c, s, 800, 7.8); c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(z[1], tx(x), ty(py + 6.2));
      });
      huruf(c, s, 600, 5.6); c.fillStyle = BIRU_MUDA; c.textAlign = 'right'; c.fillText('Designed, Developed & Assembled by', tx(ax1), ty(py + 1.8));
      huruf(c, s, 800, 7.4); c.fillStyle = '#fff'; c.fillText(o.pembuat, tx(ax1), ty(py + 6.2));
      var milik = 'Milik ' + (o.sppg.nama || 'SPPG') + ' · Jangan dibuka tanpa izin Admin' + (o.sppg.telepon ? ' · Gangguan: ' + P.hpTampil(o.sppg.telepon) : '');
      pasHuruf(c, s, milik, 600, 6, 5.2, M(ax1 - ax0)); c.fillStyle = 'rgba(255,255,255,.72)'; c.textAlign = lubangKanan ? 'right' : 'left'; c.fillText(milik, lubangKanan ? tx(ax1) : tx(ax0), ty(h - 2.6)); c.textAlign = 'left';
      if (lubangKiri) lubangKabel(c, tx(12), ty(h - 11), M(5.5), s);
      if (lubangKanan) lubangKabel(c, tx(w - 12), ty(h - 11), M(5.5), s);
    } else if (jenis === 'atas') {
      var d = Math.min(h - 14, 22), yl = (h - d) / 2;
      gambarLogo(c, o.bgn, tx(6), ty(yl), M(d), M(d)); gambarLogo(c, o.logo, tx(6 + d + 2.6), ty(yl), M(d), M(d));
      var xs = 6 + 2 * d + 2.6 + 5, ukS = Math.min(19, h * 0.5);
      huruf(c, s, 800, ukS); c.fillStyle = '#fff'; var lebarJ = teksSpasi(c, 'SIPRES', tx(xs), ty(h / 2 + ukS * PT * 0.36), M(0.9), 'kiri');
      var lebarIkon = 20, xt = xs + lebarJ / s + 5, ruangT = w - 6 - 3 * lebarIkon - 3 - xt;
      // teks kanan logo: SISTEM PRESENSI SPPG · nama SPPG (boleh 2 baris) · model
      var bt = [];
      pasHuruf(c, s, 'SISTEM PRESENSI SPPG', 800, 8, 6.2, M(ruangT)); bt.push({ t: 'SISTEM PRESENSI SPPG', f: c.font, w: '#fff', h: 3.6 });
      huruf(c, s, 700, 6.6); pecahPolos(c, namaSppg, M(ruangT)).slice(0, 2).forEach(function (t2) { bt.push({ t: t2, f: c.font, w: TEKS_LEMBUT, h: 3.1 }); });
      huruf(c, s, 800, 6.6); bt.push({ t: o.model, f: c.font, w: BIRU_MUDA, h: 3.3 });
      var tinggiT = bt.reduce(function (n, z) { return n + z.h; }, 0), yT2 = h / 2 - tinggiT / 2;
      c.fillStyle = EMAS; c.fillRect(tx(xt - 2.6), ty(yT2 - 0.4), Math.max(1, M(0.5)), M(tinggiT + 1));
      bt.forEach(function (z) { yT2 += z.h; c.font = z.f; c.fillStyle = z.w; c.fillText(z.t, tx(xt), ty(yT2 - 0.7)); });
      [['tetes', 'Jauhkan air'], ['matahari', 'Hindari panas'], ['larang', 'Jangan dibuka']].forEach(function (z, i) {
        var ix = w - 6 - (2 - i) * lebarIkon - lebarIkon / 2; c.fillStyle = 'rgba(244,185,56,.16)'; c.beginPath(); c.arc(tx(ix), ty(h / 2 - 3), M(4.8), 0, Math.PI * 2); c.fill();
        ikon2(c, z[0], tx(ix), ty(h / 2 - 3), M(5.8), EMAS, 1.8); pasHuruf(c, s, z[1], 700, 6, 5.4, M(lebarIkon - 1)); c.fillStyle = TEKS_LEMBUT; c.textAlign = 'center'; c.fillText(z[1], tx(ix), ty(h / 2 + 6.8)); c.textAlign = 'left';
      });
    } else if (jenis === 'bawah') {
      // arti layar & angka (+ lubang kabel bila di sisi bawah)
      var posK = kabel === 'BAWAH_KIRI' ? 14 : kabel === 'BAWAH_KANAN' ? w - 14 : kabel === 'BAWAH_TENGAH' ? w / 2 : 0;
      var g0 = posK && posK < 30 ? 28 : 6, g1 = posK && posK > w - 30 ? w - 28 : w - 6, tengahG = posK === w / 2;
      var lebarG = g1 - g0, kiriW = tengahG ? lebarG / 2 - 12 : lebarG * 0.58, kananX = tengahG ? g0 + lebarG / 2 + 12 : g0 + kiriW + 6;
      var yt = Math.max(8, h / 2 - 15);
      huruf(c, s, 800, 7.4); c.fillStyle = '#fff'; teksSpasi(c, 'ARTI LAYAR', tx(g0), ty(yt), M(0.35), 'kiri');
      var lay = [['#3ecf8e', 'MASUK / PULANG', 'absen tercatat'], ['#a9c8ff', 'TERSIMPAN', 'internet putus, dikirim nanti'], ['#ff5a6e', 'DITOLAK', 'baca alasannya di layar'], ['#f4b938', 'ALAT TIDUR', 'tidak ada shift, layar redup']];
      var kolL = kiriW / 2;
      lay.forEach(function (z, i) {
        var xx = g0 + (i % 2) * kolL, yy = yt + 5.6 + Math.floor(i / 2) * 9;
        c.fillStyle = z[0]; c.fillRect(tx(xx), ty(yy - 3), M(1.3), M(7.4));
        pasHuruf(c, s, z[1], 800, 6.8, 5.8, M(kolL - 5)); c.fillStyle = '#fff'; c.fillText(z[1], tx(xx + 3), ty(yy));
        pasHuruf(c, s, z[2], 600, 6.2, 5.4, M(kolL - 5)); c.fillStyle = TEKS_LEMBUT; c.fillText(z[2], tx(xx + 3), ty(yy + 3.6));
      });
      if (o.angka) {
        huruf(c, s, 800, 7.4); c.fillStyle = '#fff'; teksSpasi(c, 'LAYAR ANGKA', tx(kananX), ty(yt), M(0.35), 'kiri');
        [['In', 'masuk'], ['Out', 'pulang'], ['Err', 'ditolak'], ['OFF', 'offline']].forEach(function (z, i) {
          var xx = kananX + (i % 2) * ((g1 - kananX) / 2), yy = yt + 6.4 + Math.floor(i / 2) * 9;
          huruf(c, s, 800, 8.4); c.fillStyle = EMAS; c.fillText(z[0], tx(xx), ty(yy + 0.6)); var lz = c.measureText(z[0]).width;
          huruf(c, s, 600, 6.4); c.fillStyle = TEKS_LEMBUT; c.fillText(z[1], tx(xx) + lz + M(1.6), ty(yy + 0.6));
        });
      }
      huruf(c, s, 600, 6.2); c.fillStyle = 'rgba(255,255,255,.75)'; var dy = Math.min(h - 4, yt + 27);
      var daya = 'DAYA: Adaptor 9V 1A · jangan dicabut saat jam absen'; pasHuruf(c, s, daya, 600, 6.4, 5.4, M(lebarG)); c.fillText(daya, tx(g0), ty(dy));
      if (posK) lubangKabel(c, tx(posK), ty(h / 2 - 2), M(5.5), s);
    } else {
      // kiri: cara absen · kanan: perawatan
      var kiriSisi = jenis === 'kiri';
      huruf(c, s, 800, 8); c.fillStyle = '#fff'; teksSpasi(c, kiriSisi ? 'CARA ABSEN' : 'PERAWATAN ALAT', tx(6), ty(9.4), M(0.4), 'kiri');
      garisTipis(c, tx(6), ty(11.2), tx(26), 0, s, EMAS);
      var isi = kiriSisi ? [['kartu', 'Masuk', 'Tempel kartu saat datang'], ['jam', 'Pulang', 'Tempel lagi saat pulang'], ['wifi', 'Offline', 'Tetap tercatat, dikirim nanti']]
        : [['tetes', 'Kering', 'Jauhkan dari air & uap masak'], ['steker', 'Daya', 'Jangan cabut adaptor saat absen'], ['lap', 'Bersih', 'Lap dengan kain kering']];
      var kw = (w - 12) / 3, yy0 = 14.5;
      isi.forEach(function (z, i) {
        var x = 6 + kw * i;
        c.fillStyle = 'rgba(255,255,255,.07)'; kotakBulat(c, tx(x), ty(yy0), M(kw - 2), M(h - yy0 - 3.5), M(2)); c.fill();
        c.fillStyle = 'rgba(244,185,56,.18)'; c.beginPath(); c.arc(tx(x + 6), ty(yy0 + 6.6), M(4.3), 0, Math.PI * 2); c.fill();
        ikon2(c, z[0], tx(x + 6), ty(yy0 + 6.6), M(5.2), EMAS, 1.8);
        huruf(c, s, 800, 7.4); c.fillStyle = '#fff'; c.fillText(z[1], tx(x + 12), ty(yy0 + 8.6));
        huruf(c, s, 600, 6.4); c.fillStyle = TEKS_LEMBUT; var bar = pecahPolos(c, z[2], M(kw - 7));
        bar.slice(0, 3).forEach(function (t2, j) { c.fillText(t2, tx(x + 2.6), ty(yy0 + 16.6 + j * 6.4 * PT * 1.25)); });
      });
    }
    c.textAlign = 'left';
  }
  var SISI = [['depan', 'Depan (tutup)'], ['belakang', 'Belakang'], ['atas', 'Atas'], ['bawah', 'Bawah'], ['kiri', 'Kiri'], ['kanan', 'Kanan']];
  function ukuranSisi(j, o) { return j === 'depan' || j === 'belakang' ? [o.P, o.L] : j === 'atas' || j === 'bawah' ? [o.P, o.T] : [o.L, o.T]; }
  /** 1.45: susun sisi-sisi ke halaman A4 lanskap, ukuran asli 100%, margin aman 10 mm (printer rumah tidak memotong). */
  function tataA4(o) {
    var AW = 297, AH = 210, MG = 10, GAP = 7, LBL = 5, hal = [], kini = null, xK, yK, tinggiRak;
    function baru() { kini = []; hal.push(kini); xK = MG; yK = MG; tinggiRak = 0; }
    baru();
    // urutan tumpuk: tiap sisi besar berpasangan dengan sisi panjang-tipis di bawahnya
    ['depan', 'atas', 'belakang', 'bawah', 'kiri', 'kanan'].map(function (j) { return SISI.filter(function (z) { return z[0] === j; })[0]; }).forEach(function (z) {
      var u = ukuranSisi(z[0], o), bw = u[0] + 2 * o.b, bh = u[1] + 2 * o.b + LBL;
      if (xK + bw > AW - MG && xK > MG) { xK = MG; yK += tinggiRak + GAP; tinggiRak = 0; }
      if (yK + bh > AH - MG - 8 && kini.length) { baru(); }
      kini.push({ jenis: z[0], label: z[1], x: xK, y: yK + LBL, u: u });
      xK += bw + GAP; tinggiRak = Math.max(tinggiRak, bh);
    });
    return { AW: AW, AH: AH, hal: hal };
  }
  function penggaris(c, x, y, s) {
    c.fillStyle = '#222'; c.fillRect(x, y, 100 * s, Math.max(1, 0.3 * s));
    for (var i = 0; i <= 100; i += 10) c.fillRect(x + i * s, y - (i % 50 ? 1.2 : 2.2) * s, Math.max(1, 0.25 * s), (i % 50 ? 1.2 : 2.2) * s);
    huruf(c, s, 600, 6.4); c.textAlign = 'left'; c.fillText('100 mm — ukur setelah cetak: harus tepat 10 cm', x + 103 * s, y + 0.6 * s);
  }
  /** PDF stiker bungkus. Kertas A4 (bawaan): sisi-sisi disusun di halaman A4 ukuran asli. A3: lembar A3 + tiap sisi ukuran asli (untuk percetakan). */
  function buatStikerBungkus(a, sppg, opsi) {
    var o = { P: opsi.P || 200, L: opsi.L || 100, T: opsi.T || 50, b: 2, model: String(a.nama || 'SIPRES-01').toUpperCase(), versi: a.versi || SIPRES.versi, pembuat: SIPRES.pembuat, sppg: sppg || {}, kabel: opsi.kabel || 'BELAKANG_KIRI', angka: !!opsi.angka, judul: opsi.judul };
    var bgnSrc = ''; try { bgnSrc = (JSON.parse(P.simpan.get('logoBgn') || '{}') || {}).logo || ''; } catch (e) { bgnSrc = ''; }
    o.url = location.origin + location.pathname.replace(/index\.html$/, '');
    return Promise.all([siapHuruf(), muatGambar(sppg && sppg.logo_url), bgnSrc ? muatGambar(bgnSrc) : Promise.resolve(null), qrMatriks(o.url).catch(function () { return null; })]).then(function (g) {
      o.logo = g[1]; o.bgn = g[2]; o.qr = g[3];
      var halaman = [];
      if (opsi.kertas !== 'A3') {
        var t = tataA4(o), sA = 15.75; // ±400 dpi: tulisan tajam
        return t.hal.reduce(function (pr, isi, hi) {
          return pr.then(function () {
            var cv = document.createElement('canvas'); cv.width = Math.round(t.AW * sA); cv.height = Math.round(t.AH * sA);
            var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
            isi.forEach(function (z) {
              sisiKotak(c, z.jenis, z.x * sA, z.y * sA, Object.assign({}, o, { s: sA }));
              tandaPotong(c, (z.x + o.b) * sA, (z.y + o.b) * sA, z.u[0] * sA, z.u[1] * sA, sA, o.b);
              c.fillStyle = '#333'; huruf(c, sA, 700, 7.4); c.textAlign = 'left'; c.fillText(z.label.toUpperCase() + '  ·  ' + z.u[0] + ' × ' + z.u[1] + ' mm  ·  ↑ bagian atas', (z.x + o.b + 6) * sA, (z.y - 1.2) * sA);
            });
            penggaris(c, 10 * sA, (t.AH - 6) * sA, sA);
            huruf(c, sA, 500, 6.2); c.fillStyle = '#666'; c.textAlign = 'right';
            c.fillText('Stiker ' + o.model + ' · hal. ' + (hi + 1) + '/' + t.hal.length + ' · cetak A4 ukuran asli (100% / Actual size) · potong di tanda sudut · garis merah = dilubangi', (t.AW - 10) * sA, (t.AH - 5.4) * sA);
            c.textAlign = 'left';
            return jpegDari(cv, 0.95).then(function (j) { cv.width = 0; j.wmm = t.AW; j.hmm = t.AH; halaman.push(j); });
          });
        }, Promise.resolve()).then(function () { return pdfDari(halaman); });
      }
      // lembar A3 lanskap (percetakan)
      var sA3 = 9.84, AW = 420, AH = 297, cv = document.createElement('canvas'); cv.width = Math.round(AW * sA3); cv.height = Math.round(AH * sA3);
      var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
      var pos = { depan: [8, 14, 0], belakang: [8, 14 + o.L + 16, 0] }, xk = 8 + o.P + 4 + 14;
      [['atas', 0], ['bawah', 1], ['kiri', 2], ['kanan', 2]].forEach(function (z) {
        var u0 = ukuranSisi(z[0], o), lebarR = u0[1] + 4;
        if (z[0] === 'kanan') pos.kanan = [pos.kiri[0], pos.kiri[1] + o.L + 4 + 16, 1];
        else { pos[z[0]] = [xk, 14, 1]; xk += lebarR + 14; }
      });
      SISI.forEach(function (z) {
        var u = ukuranSisi(z[0], o), p = pos[z[0]], oo = Object.assign({}, o, { s: sA3 });
        var pw = (u[0] + 4) * sA3, ph = (u[1] + 4) * sA3;
        if (!p[2]) {
          sisiKotak(c, z[0], p[0] * sA3, p[1] * sA3, oo);
          tandaPotong(c, (p[0] + o.b) * sA3, (p[1] + o.b) * sA3, u[0] * sA3, u[1] * sA3, sA3, o.b);
          c.fillStyle = '#555'; huruf(c, sA3, 600, 7); c.textAlign = 'left'; c.fillText(z[1] + ' · ' + u[0] + ' × ' + u[1] + ' mm', (p[0] + o.b) * sA3, (p[1] - 2) * sA3);
        } else {
          var tk = document.createElement('canvas'); tk.width = Math.round(pw); tk.height = Math.round(ph);
          sisiKotak(tk.getContext('2d'), z[0], 0, 0, oo);
          c.save(); c.translate(p[0] * sA3 + ph, p[1] * sA3); c.rotate(Math.PI / 2); c.drawImage(tk, 0, 0); c.restore(); tk.width = 0;
          tandaPotong(c, (p[0] + o.b) * sA3, (p[1] + o.b) * sA3, u[1] * sA3, u[0] * sA3, sA3, o.b);
          c.fillStyle = '#555'; huruf(c, sA3, 600, 7); c.textAlign = 'left'; c.fillText(z[1], (p[0] + o.b) * sA3, (p[1] - 2) * sA3);
          huruf(c, sA3, 500, 6); c.fillText(u[0] + '×' + u[1], (p[0] + o.b) * sA3, (p[1] + u[0] + 4 + 4.5) * sA3);
        }
      });
      huruf(c, sA3, 500, 7); c.fillStyle = '#777'; c.fillText('Stiker bungkus ' + o.model + ' · lembar A3 untuk percetakan · garis merah putus-putus = dilubangi · sisi kanan lembar diputar 90° · bleed 2 mm', 8 * sA3, (AH - 6) * sA3);
      return jpegDari(cv, 0.92).then(function (j) { cv.width = 0; j.wmm = AW; j.hmm = AH; halaman.push(j); })
        .then(function () {
          return SISI.reduce(function (pr, z) {
            return pr.then(function () {
              var u = ukuranSisi(z[0], o), s1 = 15.75, k = document.createElement('canvas'); k.width = Math.round((u[0] + 4) * s1); k.height = Math.round((u[1] + 4) * s1);
              sisiKotak(k.getContext('2d'), z[0], 0, 0, Object.assign({}, o, { s: s1 }));
              return jpegDari(k, 0.95).then(function (j) { k.width = 0; j.wmm = u[0] + 4; j.hmm = u[1] + 4; halaman.push(j); });
            });
          }, Promise.resolve());
        }).then(function () { return pdfDari(halaman); });
    });
  }
  /** Profil SPPG (Pengaturan) → data kop stiker. */
  function sppgKop(p, alamatAtur) {
    p = p || {};
    var al = alamatAtur || [p.alamat, p.desa ? 'Ds. ' + p.desa : '', p.kecamatan ? 'Kec. ' + p.kecamatan : '', p.kabupaten, [p.provinsi, p.kode_pos].filter(Boolean).join(' ')].filter(function (x) { return String(x || '').trim(); }).join(', ');
    return { nama: p.nama || '', yayasan: p.yayasan || '', id_sppg: p.nomor || p.id_sppg || '', telepon: p.telepon || '', email: p.email || '', alamat_kartu: al, logo_url: p.logo_url || '' };
  }
  function dialogStiker(a, sppg, alamatAtur) {
    var u = {}; try { u = JSON.parse(localStorage.getItem('sppg.kotakAlat') || '{}'); } catch (e) {}
    if (!/^(BELAKANG|BAWAH)_/.test(u.kabel || '')) u.kabel = 'BELAKANG_KIRI';
    var data = sppgKop(sppg, alamatAtur);
    var l = P.lembar({ judul: 'Stiker bungkus ' + a.nama, isi: '<p class="kecil mute">Enam sisi kotak (depan, belakang, atas, bawah, kiri, kanan) dengan kop SPPG. Ukur bagian <b>luar</b> kotak dalam milimeter.</p>' +
      '<div class="baris"><label class="f" style="flex:1"><span>Panjang</span><input id="sk_p" inputmode="numeric" value="' + esc(u.P || 200) + '"></label><label class="f" style="flex:1"><span>Lebar</span><input id="sk_l" inputmode="numeric" value="' + esc(u.L || 100) + '"></label><label class="f" style="flex:1"><span>Tinggi</span><input id="sk_t" inputmode="numeric" value="' + esc(u.T || 50) + '"></label></div>' +
      A.pilihSelect('sk_kr', 'Kertas', [['A4', 'A4 — printer sendiri (kertas stiker A4), ukuran asli'], ['A3', 'A3 — untuk percetakan']], u.kertas === 'A3' ? 'A3' : 'A4') +
      A.pilihSelect('sk_k', 'Lubang kabel / colokan', [['BELAKANG_KIRI', 'Belakang — kiri bawah'], ['BELAKANG_KANAN', 'Belakang — kanan bawah'], ['BAWAH_KIRI', 'Sisi bawah — kiri'], ['BAWAH_TENGAH', 'Sisi bawah — tengah'], ['BAWAH_KANAN', 'Sisi bawah — kanan']], u.kabel) +
      A.pilihSelect('sk_a', 'Layar angka 4 digit (TM1637)', [['YA', 'Ada — tambah jendela 31 × 14 mm di bawah LCD'], ['TIDAK', 'Tidak dipasang']], u.angka === false ? 'TIDAK' : 'YA') +
      (data.nama && data.alamat_kartu ? '' : '<p class="kecil teks-merah">Lengkapi nama, yayasan, nomor ID, alamat, telepon & email di <a href="#/pengaturan/profil">Profil SPPG</a> supaya kop stiker lengkap.</p>') +
      '<p class="kecil mute">Cetak dengan setelan <b>Ukuran asli / Actual size (100%)</b>, jangan "Fit". Ukur penggaris 100 mm di bawah halaman untuk memastikan ukurannya pas.</p>', tombol: [
      { label: 'Batal', klik: function (x) { x.tutup(); } },
      { label: 'Unduh PDF', kelas: 'utama', klik: function (x, bt) {
        var o = { P: Number($('#sk_p', x.root).value), L: Number($('#sk_l', x.root).value), T: Number($('#sk_t', x.root).value), kabel: $('#sk_k', x.root).value, angka: $('#sk_a', x.root).value === 'YA', kertas: $('#sk_kr', x.root).value };
        if (!(o.P >= 170 && o.P <= 260 && o.L >= 95 && o.L <= 140 && o.T >= 35 && o.T <= 90)) return P.toast('Ukuran di luar jangkauan (panjang 170–260, lebar 95–140, tinggi 35–90 mm).', true);
        if (o.angka && o.L < 100) return P.toast('Untuk jendela layar angka, lebar kotak minimal 100 mm (atau pilih "Tidak dipasang").', true);
        try { localStorage.setItem('sppg.kotakAlat', JSON.stringify(o)); } catch (e) {}
        P.sibuk(bt, true);
        buatStikerBungkus(a, data, o).then(function (pdf) { P.sibuk(bt, false); x.tutup(); unduhPdf('Stiker bungkus ' + a.nama + '.pdf', pdf); }, function (e) { P.sibuk(bt, false); P.galat(e); });
      } }] });
  }

  // ---------- Pengaturan › Alat absen ----------
  /** 1.39.1: bandingkan versi program "1.4.8" > "1.4.7". */
  function versiBaru(a, b) { var x = String(a || '0').split('.'), y = String(b || '0').split('.'); for (var i = 0; i < 3; i++) { var d = (+x[i] || 0) - (+y[i] || 0); if (d) return d > 0; } return false; }
  /** Program .bin hasil kompilasi Portal (firmware/SIPRES.bin) dipakai untuk pembaruan lewat Wi-Fi tanpa Arduino IDE. */
  function siapkanProgramWeb(sudah) {
    return fetch('firmware/program.json?' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('Info program tidak ditemukan.'); return r.json(); }).then(function (pj) {
      if (sudah && sudah.versi === pj.versi && sudah.md5 === pj.md5) return sudah;
      return fetch('firmware/' + pj.berkas + '?' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('Program ' + pj.versi + ' belum ada di website.'); return r.blob(); }).then(function (bl) {
        if (bl.size !== pj.ukuran) throw new Error('Unduhan program tidak lengkap. Coba lagi.');
        return new Promise(function (ok, gagal) { var fr = new FileReader(); fr.onload = function () { ok(String(fr.result)); }; fr.onerror = function () { gagal(new Error('Program tidak bisa dibaca.')); }; fr.readAsDataURL(bl); });
      }).then(function (data) { return P.api('alatAbsen', { aksi: 'program', versi: pj.versi, data: data }).then(function (h) { return h.program; }); });
    });
  }
  var NAMA_PERINTAH = { BUNYI: 'uji bunyi', SINKRON: 'kirim antrean', RESTART: 'nyalakan ulang', PERBARUI: 'perbarui program', HAPUS_ANTREAN: 'hapus antrean', SETUP_WIFI: 'buka hotspot Wi-Fi', WIFI: 'ganti Wi-Fi' };
  /** Arti kode kegagalan kirim yang dilaporkan alat (1.3). */
  function artiGalat(g) {
    g = String(g || '');
    if (/WIFI BARU GAGAL/.test(g)) return 'Wi-Fi baru tidak bisa dipakai (nama/sandi salah atau 5 GHz); alat kembali ke Wi-Fi lama.';
    if (/HTTP -11|timeout/i.test(g)) return 'Portal terlambat menjawab (sinyal lemah atau internet lambat).';
    if (/HTTP -1\b|connection refused/i.test(g)) return 'Tidak bisa menghubungi Portal (internet Wi-Fi putus).';
    if (/HTTP 302|HTTP 30\d/.test(g)) return 'Pengalihan Portal tidak bisa diikuti; perbarui program alat ke 1.3.';
    if (/HTTP 4\d\d|HTTP 5\d\d/.test(g)) return 'Portal menolak/galat sementara; coba lagi atau hubungi pengembang.';
    if (/WIFI PUTUS/.test(g)) return 'Wi-Fi alat terputus.';
    return '';
  }
  /** Status alat dalam bahasa sehari-hari: [judul, kelas warna, penjelasan]. */
  function statusAlat(a) {
    if (a.status !== 'AKTIF') return ['Nonaktif', 'abu', 'Alat tidak dipakai. Ubah statusnya bila ingin dipakai lagi.'];
    if (!a.adaKunci) return ['Belum dipasangkan', 'kuning', 'Nyalakan alat, atur Wi-Fi dari HP (hotspot SIPRES-xxxx tanpa sandi), lalu ketuk Pasangkan dan ketik KODE PASANG di layar alat.'];
    if (!a.terakhir) return ['Belum pernah tersambung', 'merah', 'Pastikan alat menyala dan Wi-Fi 2,4 GHz benar. Bila Wi-Fi salah, alat membuka hotspot SIPRES-xxxx (tanpa sandi) sendiri setelah 3 menit.'];
    if (!a.online) return ['Tidak tersambung', 'merah', 'Terakhir melapor ' + String(a.terakhir).slice(5) + '. Periksa daya listrik dan Wi-Fi alat. Relawan tetap bisa absen: tempelan disimpan di alat lalu dikirim saat tersambung.'];
    if (a.siaga || a.siagaJam) return ['Siaga', 'abu', a.siaga ? 'Alat dimatikan dari Portal: tidak menerima kartu. Ketuk Aktifkan alat untuk menyalakan.' : 'Di luar jam aktif alat; alat menyala lagi otomatis pada jam aktif.'];
    if (a.tidur && !a.galat && !a.antrean && !a.mode) return ['Tidur (hemat daya)', 'abu', 'Tidak ada shift berjalan: layar mati dan alat mendingin. Kartu tetap terbaca — tempelkan saja, layar menyala lagi. Alat bangun otomatis menjelang shift.'];
    if (a.galat) return ['Tersambung, tapi kiriman gagal', 'merah', artiGalat(a.galat) || 'Alat tidak berhasil membaca jawaban Portal.'];
    if (a.antrean) return ['Ada ' + a.antrean + ' absen menunggu terkirim', 'kuning', 'Ketuk Kirim antrean. Bila itu tempelan uji coba (kartu belum terdaftar), buang lewat Perintah lain › Hapus antrean.'];
    if (a.mode) return ['Menunggu kartu dipasangkan', 'biru', 'Tempelkan kartu yang akan dipasangkan ke alat sekarang.'];
    return ['Siap dipakai', 'hijau', 'Alat tersambung dan menerima kartu.'];
  }
  function sehatAlat(a) {
    var r = a.rssi, sinyal = r >= -60 ? ['Kuat', 'hijau'] : r >= -72 ? ['Sedang', 'kuning'] : ['Lemah', 'merah'];
    var dtk = a.menyala || 0, lama = dtk >= 86400 ? Math.floor(dtk / 86400) + ' hari' : dtk >= 3600 ? Math.floor(dtk / 3600) + ' jam' : Math.max(1, Math.floor(dtk / 60)) + ' menit';
    return '<span title="' + r + ' dBm">📶 Sinyal <b class="w-' + sinyal[1] + '">' + sinyal[0] + '</b></span><span>⏱ Menyala ' + lama + '</span>' +
      (a.suhu !== null && a.suhu !== undefined ? '<span>🌡 Chip ' + a.suhu + '°C</span>' : '') + (a.memori ? '<span>💾 ' + Math.round(a.memori / 1024) + ' KB bebas</span>' : '');
  }
  P.PENGATURAN.alat = ['Alat absen SIPRES', function (w, ubah) {
    w.innerHTML = '<div class="kerangka"></div>';
    Promise.all([P.api('alatAbsen', { aksi: 'daftar' }), P.api('pengaturanBaca')]).then(function (x) {
      var d = x[0], n = x[1].nilai, v = function (k) { return (n[k] || {}).nilai || ''; };
      w.innerHTML = '<div class="sipres-id"><div><b>SIPRES</b><span>Sistem Presensi SPPG · Smart Attendance Device</span></div>' +
        '<dl><dt>Teknologi</dt><dd>RFID + QR Code</dd><dt>Versi program</dt><dd>' + esc(SIPRES.versi) + '</dd><dt>Alat terdaftar</dt><dd>' + d.alat.filter(function (a) { return a.status === 'AKTIF'; }).length + '</dd></dl>' +
        '<small>Designed, Developed &amp; Assembled by <b>' + esc(SIPRES.pembuat) + '</b></small></div>' +
        '<div class="kartu al-program"><div><b>Program alat SIPRES ' + esc(SIPRES.versi) + '</b><span class="kecil mute">Satu file untuk semua alat dan semua pembaruan. Tidak berisi Wi-Fi atau kunci, jadi aman disimpan. Simpan di folder Arduino <code>SIPRES</code> dengan nama <code>SIPRES.ino</code>.</span></div>' +
          '<div class="ly-aksi" style="margin-top:8px"><button class="btn utama" id="al_umum2">Unduh program SIPRES.ino</button><a class="btn" href="firmware/Panduan-Lengkap-SIPRES.pdf" target="_blank" rel="noopener">Panduan lengkap (PDF)</a></div></div>' +
        '<div class="kartu"><div class="baris antara"><h2 style="margin:0">Alat SIPRES</h2>' + (ubah ? '<button class="btn utama" id="al_t">' + P.ikon('tambah') + ' Tambah alat</button>' : '') + '</div>' +
        '<p class="kecil mute">Tambah alat dengan <b>KODE PASANG</b> 6 angka yang tampil di layar alat setelah Wi-Fi-nya tersambung. Tidak perlu mengetik kunci.</p>' +
        (d.alat.length ? d.alat.map(function (a) {
          // 1.35: status dengan bahasa sehari-hari + tombol tindakan yang jelas
          var st = statusAlat(a), lama = !a.versi || Number(a.versi) < 1.3;
          return '<div class="al-kartu ' + st[1] + '"><div class="al-atas"><div><b class="al-nama">' + esc(a.nama) + '</b><span class="kecil mute">' + esc([a.lokasi, a.versi && 'program ' + a.versi].filter(Boolean).join(' · ')) + '</span></div>' +
            (ubah ? '<button class="btn kecil" data-ubah="' + esc(a.id) + '">Ubah</button>' : '') + '</div>' +
            '<div class="al-status"><span class="al-titik"></span><div><b>' + esc(st[0]) + '</b><span class="kecil">' + esc(st[2]) + '</span></div></div>' +
            (a.perintah ? '<p class="kecil al-tunggu">⏳ Menunggu alat menjalankan: <b>' + esc(NAMA_PERINTAH[a.perintah] || a.perintah) + '</b> (±30 detik bila tersambung)</p>' : '') +
            (a.galat ? '<details class="al-galat"><summary class="kecil">Detail kegagalan kirim' + (a.galatPada ? ' · ' + esc(a.galatPada.slice(5)) : '') + '</summary><p class="kecil"><code>' + esc(a.galat) + '</code></p></details>' : '') +
            (a.rssi !== null && a.rssi !== undefined ? '<div class="kp-sehat">' + sehatAlat(a) + (a.terakhir ? '<span>🕑 Lapor ' + esc(a.terakhir.slice(11, 16)) + '</span>' : '') + '</div>' : '') +
            (ubah && a.status === 'AKTIF' && !lama && a.adaKunci && a.versi && versiBaru(SIPRES.versi, a.versi) ? '<div class="kotak-info kecil">Program baru <b>' + esc(SIPRES.versi) + '</b> tersedia (alat ini ' + esc(a.versi) + '). Bisa dikirim lewat Wi-Fi, tanpa kabel dan tanpa Arduino.<div class="baris" style="margin-top:6px"><button class="btn utama kecil" data-ota="' + esc(a.id) + '">⤓ Perbarui lewat Wi-Fi ke ' + esc(SIPRES.versi) + '</button></div></div>' : '') +
            (ubah && a.status === 'AKTIF' && lama && a.adaKunci ? '<div class="kotak-info kecil">Alat masih memakai program ' + esc(a.versi || 'lama') + '. Upload <b>SIPRES.ino</b> (1.4) sekali lewat kabel USB; Wi-Fi dan pasangan alat tetap tersimpan. Setelah itu pembaruan lewat Wi-Fi.</div>' : '') +
            (ubah && a.status === 'AKTIF' ? '<div class="al-aksi">' +
              (a.adaKunci ? '<button class="btn" data-cepat="SIAGA" data-a="' + esc(a.id) + '">' + (a.siaga ? '▶ Aktifkan alat' : '⏸ Matikan alat') + '</button>' +
                '<button class="btn" data-cepat="WIFI" data-a="' + esc(a.id) + '">📶 Ganti Wi-Fi</button>' +
                (a.antrean ? '<button class="btn" data-cepat="SINKRON" data-a="' + esc(a.id) + '">⤴ Kirim ' + a.antrean + ' antrean</button>' : '') +
                '<a class="btn" href="#/kehadiran/kartu">🪪 Pasangkan kartu</a>' +
                '<button class="btn" data-perintah="' + esc(a.id) + '">⋯ Perintah lain</button>' : '') +
              (!a.adaKunci ? '<button class="btn utama" data-pasang="' + esc(a.id) + '">🔗 Pasangkan dengan kode</button>' : '') + '</div>' : '') +
            (ubah ? '<details class="al-lain"><summary class="kecil">Cetak stiker/label · pasang ulang</summary><div class="baris"><button class="btn kecil" data-stiker="' + esc(a.id) + '">Stiker bungkus</button><button class="btn kecil" data-label="' + esc(a.id) + '">Label alat</button>' + '<button class="btn kecil" data-pasang="' + esc(a.id) + '">Pasang ulang (kode)</button>' + '<button class="btn kecil merah" data-hapusalat="' + esc(a.id) + '">Hapus alat</button>' + '</div></details>' : '') + '</div>';
        }).join('') : P.kosong('Belum ada alat', 'Upload SIPRES.ino ke alat, atur Wi-Fi dari HP, lalu Tambah alat dengan KODE PASANG di layarnya.')) + '</div>' +
        '<details class="kartu al-langkah" style="margin-top:14px"' + (d.alat.some(function (a) { return a.versi; }) ? '' : ' open') + '><summary><b>Cara memasang alat (5 langkah)</b></summary><ol class="kecil" style="padding-left:18px;margin:8px 0">' +
          '<li><b>Unduh program SIPRES.ino</b> (sekali), upload ke ESP32 lewat kabel USB di Arduino IDE. Langkah lengkap ada di Panduan.</li>' +
          '<li>Layar alat menampilkan <b>HOTSPOT xxxx · TANPA SANDI</b>. Dari HP, sambungkan ke Wi-Fi <b>SIPRES-xxxx</b>; halaman pengaturan terbuka sendiri (atau buka 192.168.4.1). Pilih Wi-Fi dapur (2,4 GHz), isi sandi, Simpan.</li>' +
          '<li>Layar alat menampilkan <b>KODE PASANG</b> 6 angka. Di sini ketuk <b>Tambah alat</b>, isi nama & lokasi, ketik kodenya. Dalam ±10 detik layar menampilkan ALAT TERPASANG.</li>' +
          '<li><b>Pasangkan kartu</b> tiap relawan: Kehadiran › Kartu petugas › pilih nama › Pasangkan kartu RFID, lalu tempel kartu saat layar alat menampilkan MODE DAFTAR.</li>' +
          '<li>Ubah <b>Absen dengan kartu RFID</b> menjadi Aktif di bawah. Wi-Fi diganti kapan saja lewat tombol Ganti Wi-Fi; tombol BOOT ditahan 3 detik juga membuka hotspot.</li></ol></details>' +
        (ubah ? '<details class="kartu" style="margin-top:14px"><summary><b>Lanjutan: pembaruan program lewat Wi-Fi</b></summary>' +
          '<p class="kecil mute">Portal menyediakan program siap kirim setiap ada versi baru. Cukup tekan <b>Perbarui lewat Wi-Fi</b> di kartu alat: Portal menyiapkan programnya, alat mengunduh sendiri (±1–3 menit) lalu menyala ulang. Tanpa kabel, tanpa Arduino IDE. Bila gagal, alat tetap memakai program lama. Cara di bawah hanya untuk program buatan sendiri.</p>' +
          (d.program ? '<dl class="ts-dl"><dt>Program siap kirim</dt><dd>versi ' + esc(d.program.versi) + ' · ' + Math.round(d.program.ukuran / 1024) + ' KB</dd><dt>Diunggah</dt><dd>' + esc(String(d.program.waktu || '').slice(0, 16)) + '</dd></dl>' : '<p class="kecil">Belum ada program yang diunggah.</p>') +
          '<ol class="kecil" style="padding-left:18px;margin:8px 0">' +
            '<li>Unduh <b>SIPRES.ino</b> terbaru (tombol di atas), buka di Arduino IDE (folder SIPRES).</li>' +
            '<li>Di Arduino IDE: buka file itu › <b>Sketch › Export Compiled Binary</b>. Ambil file <code>.bin</code> (bukan yang berakhiran bootloader/partitions/merged).</li>' +
            '<li>Unggah di sini, lalu buka <b>Perintah › Perbarui program</b> di tiap alat.</li></ol>' +
          '<div class="baris"><button class="btn utama" id="al_web">Siapkan program ' + esc(SIPRES.versi) + ' dari Portal</button><button class="btn" id="al_bin">Unggah program sendiri (.bin)</button></div></details>' : '') +
        '<div class="kartu" style="margin-top:14px"><h2>Aturan absen kartu</h2>' +
          A.pilihSelect('al_aktif', 'Absen dengan kartu RFID', [['TIDAK', 'Belum aktif (alat hanya untuk memasangkan kartu)'], ['YA', 'Aktif']], v('RFID_AKTIF')) +
          (n.ABSEN_QR_AKTIF ? A.pilihSelect('al_qr', 'Absen pindai QR oleh petugas', [['YA', 'Dibuka'], ['TIDAK', 'Ditutup (buka saat alat RFID gangguan)']], v('ABSEN_QR_AKTIF') || 'YA') : '') +
          (n.ABSEN_PORTAL_AKTIF ? A.pilihSelect('al_portal', 'Absen sendiri lewat aplikasi (lokasi + swafoto)', [['YA', 'Dibuka'], ['TIDAK', 'Ditutup (buka saat alat RFID gangguan)']], v('ABSEN_PORTAL_AKTIF') || 'YA') : '') +
          '<label class="f"><span>' + esc(n.ABSEN_JEDA_GANDA_MENIT.keterangan) + '</span><input id="al_jeda" inputmode="numeric" value="' + esc(v('ABSEN_JEDA_GANDA_MENIT')) + '"></label>' +
          (n.ABSEN_BATAS_MASUK_JAM ? '<label class="f"><span>' + esc(n.ABSEN_BATAS_MASUK_JAM.keterangan) + '</span><input id="al_batas" inputmode="decimal" value="' + esc(v('ABSEN_BATAS_MASUK_JAM')) + '"></label>' : '') +
          (n.ABSEN_PULANG_MIN_JAM ? '<label class="f"><span>' + esc(n.ABSEN_PULANG_MIN_JAM.keterangan) + '</span><input id="al_pmin" inputmode="decimal" value="' + esc(v('ABSEN_PULANG_MIN_JAM')) + '"></label>' : '') +
          (n.ABSEN_JEDA_SETELAH_PULANG_JAM ? '<label class="f"><span>' + esc(n.ABSEN_JEDA_SETELAH_PULANG_JAM.keterangan) + '</span><input id="al_pjeda" inputmode="decimal" value="' + esc(v('ABSEN_JEDA_SETELAH_PULANG_JAM')) + '"></label>' : '') +
          '<label class="f"><span>' + esc(n.RFID_OFFLINE_MAKS_JAM.keterangan) + '</span><input id="al_off" inputmode="numeric" value="' + esc(v('RFID_OFFLINE_MAKS_JAM')) + '"></label>' +
          '<label class="f"><span>' + esc(n.RFID_ALAT_MATI_MENIT.keterangan) + '</span><input id="al_mati" inputmode="numeric" value="' + esc(v('RFID_ALAT_MATI_MENIT')) + '"></label>' +
          (n.RFID_PESAN_DETIK ? '<label class="f"><span>' + esc(n.RFID_PESAN_DETIK.keterangan) + '</span><input id="al_pesan" inputmode="numeric" value="' + esc(v('RFID_PESAN_DETIK') || '5') + '"></label>' : '') +
          (n.RFID_INFO_JADWAL_MENIT ? '<label class="f"><span>' + esc(n.RFID_INFO_JADWAL_MENIT.keterangan) + '</span><input id="al_ijadwal" inputmode="numeric" value="' + esc(v('RFID_INFO_JADWAL_MENIT') || '60') + '"></label>' : '') +
          (n.RFID_PENGUMUMAN ? '<label class="f"><span>' + esc(n.RFID_PENGUMUMAN.keterangan) + '</span><input id="al_info" maxlength="90" placeholder="mis. BUTUH 2 TABUNG GAS, LAPOR GUDANG" value="' + esc(v('RFID_PENGUMUMAN')) + '"></label>' +
            '<label class="f"><span>' + esc(n.RFID_PENGUMUMAN_SAMPAI.keterangan) + '</span><input id="al_info_sampai" type="datetime-local" value="' + esc(String(v('RFID_PENGUMUMAN_SAMPAI') || '').replace(' ', 'T').slice(0, 16)) + '"></label>' : '') +
          (n.RFID_TIDUR ? A.pilihSelect('al_tidur', 'Tidur saat tidak ada shift (alat tidak panas)', [['OTOMATIS', 'Otomatis mengikuti Jadwal: layar mati & hemat daya di antara shift, kartu tetap terbaca'], ['TIDAK', 'Tidak: selalu menyala 24 jam']], v('RFID_TIDUR') || 'OTOMATIS') +
            '<label class="f"><span>' + esc(n.RFID_TIDUR_JEDA_MENIT.keterangan) + '</span><input id="al_tjeda" inputmode="numeric" value="' + esc(v('RFID_TIDUR_JEDA_MENIT') || '60') + '"></label>' : '') +
          '<label class="f"><span>' + esc((n.RFID_JAM_AKTIF || {}).keterangan || 'Jam alat aktif') + '</span><input id="al_jam" placeholder="mis. 04:00-20:00" value="' + esc(v('RFID_JAM_AKTIF')) + '"></label>' +
          A.pilihSelect('al_bz', 'Jenis modul buzzer', [['TINGGI', 'Biasa: bunyi saat sinyal HIGH'], ['RENDAH', 'Low level trigger: bunyi saat sinyal LOW (pilih ini bila buzzer berbunyi terus)']], v('RFID_BUZZER') || 'TINGGI') +
          A.pilihSelect('al_angka', 'Layar angka 4 digit menampilkan', [['JAM', 'Jam besar (LCD menampilkan jumlah hadir & status)'], ['HADIR', 'Jumlah hadir hari ini (LCD menampilkan jam & status)']], v('RFID_LAYAR_ANGKA') || 'JAM') +
          '<p class="kecil mute">Ketiga cara absen (aplikasi, pindai QR, kartu RFID) memakai jadwal dan aturan yang sama di Pengaturan › Profil SPPG › Aturan kerja.</p>' +
          (ubah ? '<div class="baris" style="justify-content:flex-end"><button class="btn utama" id="al_s">Simpan</button></div>' : '') + '</div>';
      if (!ubah) $$('input,select', w).forEach(function (s) { s.disabled = true; });
      function simpanAlat(a) {
        if (!a) return pasangAlat(null);
        P.lembar({ judul: 'Ubah alat', isi: P.fInput('al_n', 'Nama alat (model)', a.nama, { wajib: 1 }) + P.fInput('al_l', 'Lokasi', a.lokasi) +
          A.pilihSelect('al_st', 'Status', [['AKTIF', 'Aktif'], ['NONAKTIF', 'Nonaktif']], a.status), tombol: [
          { label: 'Batal', klik: function (l) { l.tutup(); } },
          { label: 'Simpan', kelas: 'utama', klik: function (l, b) { P.sibuk(b, true); P.api('alatAbsen', { aksi: 'simpan', id: a.id, nama: $('#f_al_n', l.root).value, lokasi: $('#f_al_l', l.root).value, status: $('#al_st', l.root).value }).then(function () { l.tutup(); P.PENGATURAN.alat[1](w, ubah); }, function (e) { P.sibuk(b, false); P.galat(e); }); } }] });
      }
      /** 1.37: pasangkan alat dengan KODE PASANG di layarnya (alat baru: a = null; pasang ulang: a = alat). */
      function pasangAlat(a) {
        var l = P.lembar({ judul: a ? 'Pasang ulang ' + a.nama : 'Tambah alat', isi:
          (a ? '' : P.fInput('al_n', 'Nama alat', 'SIPRES-' + ('0' + (d.alat.length + 1)).slice(-2), { wajib: 1, ket: 'Ditampilkan di layar alat. Alat berikutnya: SIPRES-02, SIPRES-03, dst.' }) + P.fInput('al_l', 'Lokasi', 'Pos keamanan')) +
          '<label class="f"><span class="wajib">KODE PASANG di layar alat</span><input id="al_kode" inputmode="numeric" maxlength="7" placeholder="contoh: 482 913" autocomplete="off" style="font-size:24px;letter-spacing:.2em;text-align:center"></label>' +
          '<div class="kotak-info kecil">Belum ada kode di layar? Pastikan alat memakai program <b>SIPRES.ino 1.4</b> dan Wi-Fi-nya sudah diatur (layar menampilkan <b>KODE PASANG</b>). ' + (a ? 'Pasang ulang dipakai bila layar alat ini menampilkan KODE PASANG (mis. setelah di-reset atau kuncinya hilang). Kunci lama otomatis tidak berlaku.' : '') + '</div>',
          tombol: [{ label: 'Batal', klik: function (x) { x.tutup(); } }, { label: 'Pasangkan', kelas: 'utama', klik: function (x, b) {
            var kode = $('#al_kode', x.root).value.replace(/\D/g, '');
            if (kode.length !== 6) return P.toast('Ketik 6 angka kode dari layar alat.', true);
            P.sibuk(b, true);
            P.api('alatAbsen', { aksi: 'pasang', kode: kode, id: a ? a.id : '', nama: a ? '' : $('#f_al_n', x.root).value, lokasi: a ? '' : $('#f_al_l', x.root).value }).then(function () {
              x.tutup(); P.toast('Terpasang. Dalam ±10 detik layar alat menampilkan ALAT TERPASANG.'); setTimeout(function () { P.PENGATURAN.alat[1](w, ubah); }, 1500);
            }, function (e) { P.sibuk(b, false); P.galat(e); });
          } }] });
        setTimeout(function () { var k = $('#al_kode', l.root); if (k && a) k.focus(); }, 300);
      }
      function buatKunci(id, nama) {
        P.api('alatAbsen', { aksi: 'kunci', id: id }).then(function (h) {
          var api = (window.PORTAL_CONFIG || {}).API_URL || '';
          var l = P.lembar({ judul: 'Kunci alat ' + nama, isi: '<p>Kunci ini <b>hanya ditampilkan sekarang</b>. Unduh program yang sudah berisi ID & kunci, atau salin ke program alat.</p>' +
            '<div class="kp-kode"><div><span>ID alat</span><code>' + esc(h.id) + '</code></div><div><span>Kunci</span><code>' + esc(h.kunci) + '</code></div></div>' +
            '<h3 style="margin:14px 0 6px">Wi-Fi dapur (opsional)</h3>' + P.fInput('wf_n', 'Nama Wi-Fi (2,4 GHz)', '') + P.fInput('wf_p', 'Kata sandi Wi-Fi', '', { t: 'sandi' }) +
            '<p class="kecil mute">Diisi → program langsung siap di-Upload tanpa diedit. Wi-Fi hanya dimasukkan ke file di perangkat ini: <b>tidak dikirim ke server dan tidak disimpan di Portal</b>. Dikosongkan → atur Wi-Fi dari HP lewat hotspot alat <b>' + esc(nama) + '-SETUP</b> saat pertama menyala.</p>', tombol: [
            { label: 'Tutup', klik: function (x) { x.tutup(); P.PENGATURAN.alat[1](w, ubah); } },
            { label: 'Unduh program alat (.ino)', kelas: 'utama', klik: function (x, b) {
              P.sibuk(b, true);
              fetch('firmware/alat-absen-rfid.ino?t=' + Date.now(), { cache: 'no-store' }).then(function (q) { if (!q.ok) throw new Error('Program alat tidak ditemukan.'); return q.text(); }).then(function (t) {
                var c = function (s) { return String(s || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"'); };
                var wn = $('#f_wf_n', x.root).value.trim(), wp = $('#f_wf_p', x.root).value;
                t = t.replace('ISI_ID_ALAT', h.id).replace('ISI_KUNCI_ALAT', h.kunci).replace('ISI_ALAMAT_API', api).replace(/"SIPRES-01"/, '"' + c(String(nama).toUpperCase().slice(0, 20)) + '"');
                if (wn) t = t.replace('"NAMA_WIFI_DAPUR"', '"' + c(wn) + '"').replace('"KATA_SANDI_WIFI"', '"' + c(wp) + '"');
                A.unduhBlob('alat-absen-rfid.ino', new Blob([t], { type: 'text/plain' })); P.sibuk(b, false);
              }).catch(function (e) { P.sibuk(b, false); P.galat(e); });
            } }] });
        }, P.galat);
      }
      function ambilProgram() { return fetch('firmware/alat-absen-rfid.ino?t=' + Date.now(), { cache: 'no-store' }).then(function (q) { if (!q.ok) throw new Error('Program alat tidak ditemukan.'); return q.text(); }); }
      var bu2 = $('#al_umum2'); if (bu2) bu2.onclick = function () {
        P.sibuk(bu2, true);
        ambilProgram().then(function (t) {
          t = t.replace('ISI_ALAMAT_API', (window.PORTAL_CONFIG || {}).API_URL || 'ISI_ALAMAT_API');
          A.unduhBlob('SIPRES.ino', new Blob([t], { type: 'text/plain' })); P.sibuk(bu2, false);
          P.toast('SIPRES.ino terunduh. Simpan di Dokumen › Arduino › SIPRES (ganti file lama bila ada).');
        }).catch(function (e) { P.sibuk(bu2, false); P.galat(e); });
      };
      $$('[data-pasang]', w).forEach(function (b) { b.onclick = function () { pasangAlat(d.alat.filter(function (x) { return x.id === b.dataset.pasang; })[0]); }; });
      $$('[data-hapusalat]', w).forEach(function (b) { b.onclick = function () {
        var a = d.alat.filter(function (x) { return x.id === b.dataset.hapusalat; })[0]; if (!a) return;
        P.konfirmasi('Hapus alat ' + a.nama + '?', 'Kunci alat dicabut sehingga alat langsung ditolak Portal, perintah yang tertunda dibuang, dan alat hilang dari daftar. Riwayat absen tetap tersimpan, dan alat bisa dipulihkan dari arsip. Untuk memakai alatnya lagi: Tambah alat dengan KODE PASANG.', 'Hapus').then(function (y) {
          if (!y) return; P.sibuk(b, true);
          P.api('alatAbsen', { aksi: 'hapus', id: a.id }).then(function () { P.toast('Alat ' + a.nama + ' dihapus.'); P.PENGATURAN.alat[1](w, ubah); }, function (e) { P.sibuk(b, false); P.galat(e); });
        });
      }; });
      var bu = $('#al_umum'); if (bu) bu.onclick = function () {
        P.sibuk(bu, true);
        ambilProgram().then(function (t) {
          t = t.replace('ISI_ALAMAT_API', (window.PORTAL_CONFIG || {}).API_URL || 'ISI_ALAMAT_API');
          A.unduhBlob('sipres-program-umum.ino', new Blob([t], { type: 'text/plain' })); P.sibuk(bu, false);
        }).catch(function (e) { P.sibuk(bu, false); P.galat(e); });
      };
      var bb = $('#al_bin'); if (bb) bb.onclick = function () {
        var l = P.lembar({ judul: 'Unggah program alat', isi: P.fInput('pg_v', 'Versi program', SIPRES.versi, { wajib: 1, ket: 'Sama dengan VERSI_PROGRAM di dalam file, mis. 1.2 atau 1.3.' }) +
          '<label class="f"><span>File program (.bin)</span><input id="pg_f" type="file" accept=".bin,application/octet-stream"></label>' +
          '<p class="kecil mute">Hanya program umum SIPRES yang diterima. File disimpan di Drive Portal (folder "Program alat SIPRES").</p>', tombol: [
          { label: 'Batal', klik: function (x) { x.tutup(); } },
          { label: 'Unggah', kelas: 'utama', klik: function (x, b2) {
            var fl = $('#pg_f', x.root).files[0], ver = $('#f_pg_v', x.root).value.trim();
            if (!fl) return P.toast('Pilih file .bin dulu.', true);
            if (fl.size < 100000 || fl.size > 1900000) return P.toast('Ukuran file tidak wajar untuk program ESP32.', true);
            P.sibuk(b2, true);
            var r = new FileReader();
            r.onload = function () { P.api('alatAbsen', { aksi: 'program', versi: ver, data: String(r.result) }).then(function () { x.tutup(); P.toast('Program ' + ver + ' siap dikirim ke alat.'); P.PENGATURAN.alat[1](w, ubah); }, function (e) { P.sibuk(b2, false); P.galat(e); }); };
            r.onerror = function () { P.sibuk(b2, false); P.toast('File tidak bisa dibaca.', true); };
            r.readAsDataURL(fl);
          } }] });
      };
      var bw = $('#al_web'); if (bw) bw.onclick = function () { P.sibuk(bw, true); siapkanProgramWeb(d.program).then(function (pg) { P.toast('Program ' + pg.versi + ' siap dikirim ke alat.'); P.PENGATURAN.alat[1](w, ubah); }, function (e) { P.sibuk(bw, false); P.galat(e); }); };
      $$('[data-ota]', w).forEach(function (b) { b.onclick = function () {
        var a = d.alat.filter(function (x) { return x.id === b.dataset.ota; })[0];
        P.konfirmasi('Perbarui ' + a.nama + ' ke ' + SIPRES.versi + '?', 'Lakukan di luar jam absen. Alat mengunduh program lewat Wi-Fi ±1–3 menit (layar MEMPERBARUI … %), lalu menyala ulang sendiri. Jangan cabut daya selama itu. Bila gagal, alat tetap memakai program lama.', 'Perbarui').then(function (y) {
          if (!y) return;
          P.sibuk(b, true);
          siapkanProgramWeb(d.program).then(function () { return P.api('alatAbsen', { aksi: 'perintah', id: a.id, perintah: 'PERBARUI' }); })
            .then(function () { P.toast('Perintah dikirim. Dalam ±30 detik layar alat menampilkan MEMPERBARUI.'); P.PENGATURAN.alat[1](w, ubah); }, function (e) { P.sibuk(b, false); P.galat(e); });
        });
      }; });
      $$('[data-cepat]', w).forEach(function (b) { b.onclick = function () { bukaPerintah(b.dataset.a, b.dataset.cepat); }; });
      function bukaPerintah(idAlat, langsung) { var tombolP = w.querySelector('[data-perintah="' + idAlat + '"]'); if (tombolP) { tombolP.dataset.langsung = langsung || ''; tombolP.click(); } }
      $$('[data-perintah]', w).forEach(function (b) { b.onclick = function () {
        var a = d.alat.filter(function (x) { return x.id === b.dataset.perintah; })[0];
        var bisaPerbarui = d.program && d.program.versi !== a.versi;
        var lama = !a.versi || Number(a.versi) < 1.3;
        var pil = [['SIAGA', a.siaga ? 'Aktifkan alat lagi' : 'Matikan alat (siaga)', a.siaga ? 'Alat kembali menerima kartu.' : 'Alat tetap tersambung tetapi tidak menerima kartu dan layarnya redup; bisa diaktifkan lagi dari sini kapan saja.'],
          ['WIFI', 'Ganti Wi-Fi', 'Isi nama & sandi Wi-Fi baru. Alat mencobanya; bila gagal, alat kembali ke Wi-Fi lama dan melapor ke sini.' + (lama ? ' (perlu program 1.3)' : '')],
          ['SETUP_WIFI', 'Buka hotspot pengaturan Wi-Fi', 'Alat menyalakan hotspot SIPRES-xxxx (tanpa sandi; nama lengkapnya tampil di layar) selama 10 menit. Sambungkan HP, halaman pengaturan terbuka sendiri (atau buka 192.168.4.1).' + (lama ? ' (perlu program 1.3)' : '')],
          ['BUNYI', 'Uji bunyi & layar', 'Alat berbunyi 1×, 2×, 3× dan menampilkan In/Out/Err — untuk memastikan alat yang benar. Arti bunyi: 1 panjang = masuk, 2 panjang = pulang, 2 pendek = sudah tercatat/perhatian, 3 pendek = ditolak, 1 panjang + 3 pendek = kartu belum terdaftar.'],
          ['SINKRON', 'Kirim antrean offline sekarang', 'Absen yang tersimpan di alat langsung dikirim.'],
          ['HAPUS_ANTREAN', 'Hapus antrean offline', 'Membuang absen yang tersimpan di alat dan belum terkirim (mis. tempelan uji coba). Tidak bisa dibatalkan.' + (lama ? ' (perlu program 1.3)' : '')],
          ['RESTART', 'Nyalakan ulang', 'Alat menyala ulang (±10 detik). Absen yang tersimpan tidak hilang.'],
          ['PERBARUI', 'Perbarui program' + (d.program ? ' ke ' + d.program.versi : ''), !d.program ? 'Unggah program dulu di bagian Pembaruan program.' : !bisaPerbarui ? 'Alat sudah memakai versi ini.' : 'Alat mengunduh program lewat Wi-Fi (±1–3 menit), lalu menyala ulang. Jangan cabut daya selama layar menampilkan MEMPERBARUI.']];
        var l = P.lembar({ judul: 'Perintah ke ' + a.nama, isi: '<p class="kecil mute">Perintah diambil alat saat melapor ke Portal (paling lama ±30 detik bila alat tersambung).</p>' +
          pil.map(function (p) { var mati = p[0] === 'PERBARUI' && !bisaPerbarui; return '<button class="kp-perintah" data-p="' + p[0] + '"' + (mati ? ' disabled' : '') + '><b>' + esc(p[1]) + '</b><span>' + esc(p[2]) + '</span></button>'; }).join(''),
          tombol: [{ label: 'Tutup', klik: function (x) { x.tutup(); } }] });
        $$('[data-p]', l.root).forEach(function (tb) { tb.onclick = function () {
          var kirimP = function (tambahan) { tb.disabled = true; P.api('alatAbsen', Object.assign({ aksi: 'perintah', id: a.id, perintah: tb.dataset.p }, tambahan || {})).then(function () { l.tutup(); P.toast('Perintah dikirim. Alat menjalankannya saat melapor berikutnya (±30 detik).'); P.PENGATURAN.alat[1](w, ubah); }, function (e) { tb.disabled = false; P.galat(e); }); };
          if (tb.dataset.p === 'SIAGA') { tb.disabled = true; return P.api('alatAbsen', { aksi: 'siaga', id: a.id, siaga: !a.siaga }).then(function () { l.tutup(); P.toast(a.siaga ? 'Alat diaktifkan lagi.' : 'Alat disiagakan. Berlaku saat alat melapor berikutnya.'); P.PENGATURAN.alat[1](w, ubah); }, function (e) { tb.disabled = false; P.galat(e); }); }
          if (tb.dataset.p === 'WIFI') return P.lembar({ judul: 'Ganti Wi-Fi ' + a.nama, isi: P.fInput('gw_n', 'Nama Wi-Fi (2,4 GHz)', '', { wajib: 1 }) + P.fInput('gw_p', 'Kata sandi Wi-Fi', '', { t: 'sandi' }) +
              '<p class="kecil mute">Nama & sandi dikirim sekali ke alat lalu langsung dihapus dari Portal. Bila Wi-Fi baru gagal, alat kembali ke Wi-Fi lama.</p>', tombol: [
              { label: 'Batal', klik: function (x2) { x2.tutup(); } },
              { label: 'Kirim ke alat', kelas: 'utama', klik: function (x2) { var wn = $('#f_gw_n', x2.root).value.trim(); if (!wn) return P.toast('Isi nama Wi-Fi.', true); x2.tutup(); kirimP({ wifi_nama: wn, wifi_sandi: $('#f_gw_p', x2.root).value }); } }] });
          if (tb.dataset.p === 'HAPUS_ANTREAN') return P.konfirmasi('Hapus antrean offline ' + a.nama + '?', 'Absen yang belum terkirim di alat dibuang dan tidak bisa dikembalikan.', 'Hapus', true).then(function (y) { if (y) kirimP(); });
          if (tb.dataset.p === 'PERBARUI') P.konfirmasi('Perbarui program ' + a.nama + '?', 'Lakukan di luar jam absen. Selama ±1–3 menit alat tidak bisa dipakai absen; petugas bisa pindai QR.', 'Perbarui').then(function (y) { if (y) kirimP(); });
          else kirimP();
        }; });
        var lgs = b.dataset.langsung; b.dataset.langsung = ''; if (lgs) { var t2 = l.root.querySelector('[data-p="' + lgs + '"]'); if (t2) { if (lgs === 'WIFI' || lgs === 'SIAGA' || lgs === 'SINKRON') l.root.style.visibility = 'hidden'; t2.click(); if (lgs !== 'SIAGA' && lgs !== 'SINKRON') l.tutup(); } }
      }; });
      var bt = $('#al_t'); if (bt) bt.onclick = function () { simpanAlat(null); };
      $$('[data-kunci]', w).forEach(function (b) { b.onclick = function () { var a = d.alat.filter(function (x) { return x.id === b.dataset.kunci; })[0]; P.konfirmasi('Buat kunci baru?', 'Kunci lama langsung tidak berlaku; program alat harus diisi kunci baru.', 'Buat').then(function (y) { if (y) buatKunci(a.id, a.nama); }); }; });
      $$('[data-stiker]', w).forEach(function (b) { b.onclick = function () { dialogStiker(d.alat.filter(function (x) { return x.id === b.dataset.stiker; })[0], x[1].profil, v('KARTU_ALAMAT')); }; });
      $$('[data-label]', w).forEach(function (b) { b.onclick = function () { var a = d.alat.filter(function (x) { return x.id === b.dataset.label; })[0]; P.sibuk(b, true); buatLabelAlat(a).then(function (pdf) { P.sibuk(b, false); unduhPdf('Label ' + a.nama + '.pdf', pdf); }, function (e) { P.sibuk(b, false); P.galat(e); }); }; });
      $$('[data-ubah]', w).forEach(function (b) { b.onclick = function () { simpanAlat(d.alat.filter(function (x) { return x.id === b.dataset.ubah; })[0]); }; });
      var bs = $('#al_s'); if (bs) bs.onclick = function () {
        P.sibuk(bs, true);
        P.api('pengaturanSimpan', { nilai: Object.assign($('#al_qr') ? { ABSEN_QR_AKTIF: $('#al_qr').value, ABSEN_PORTAL_AKTIF: $('#al_portal').value } : {}, { RFID_AKTIF: $('#al_aktif').value, ABSEN_JEDA_GANDA_MENIT: $('#al_jeda').value, ABSEN_PULANG_MIN_JAM: $('#al_pmin') ? $('#al_pmin').value : undefined, ABSEN_BATAS_MASUK_JAM: $('#al_batas') ? $('#al_batas').value : undefined, ABSEN_JEDA_SETELAH_PULANG_JAM: $('#al_pjeda') ? $('#al_pjeda').value : undefined, RFID_OFFLINE_MAKS_JAM: $('#al_off').value, RFID_ALAT_MATI_MENIT: $('#al_mati').value, RFID_JAM_AKTIF: $('#al_jam').value.trim(), RFID_LAYAR_ANGKA: $('#al_angka').value, RFID_BUZZER: $('#al_bz').value, RFID_PESAN_DETIK: $('#al_pesan') ? $('#al_pesan').value : undefined, RFID_TIDUR: $('#al_tidur') ? $('#al_tidur').value : undefined, RFID_TIDUR_JEDA_MENIT: $('#al_tjeda') ? $('#al_tjeda').value : undefined, RFID_INFO_JADWAL_MENIT: $('#al_ijadwal') ? $('#al_ijadwal').value : undefined, RFID_PENGUMUMAN: $('#al_info') ? $('#al_info').value.trim().slice(0, 90) : undefined, RFID_PENGUMUMAN_SAMPAI: $('#al_info_sampai') ? $('#al_info_sampai').value.replace('T', ' ') : undefined }) })
          .then(function () { P.sibuk(bs, false); P.toast('Aturan absen kartu tersimpan.'); if (P.S.sesi && $('#al_qr')) P.S.sesi.caraAbsen = Object.assign({}, P.S.sesi.caraAbsen, { rfid: $('#al_aktif').value === 'YA', qr: $('#al_qr').value === 'YA', portal: $('#al_portal').value === 'YA' }); }, function (e) { P.sibuk(bs, false); P.galat(e); });
      };
    }, function (e) { P.gagalMuat(w, e, function () { P.PENGATURAN.alat[1](w, ubah); }); });
  }, function () { var s = P.S.sesi || {}; return s.admin || (P.hak('KEHADIRAN').cakupan === 'SEMUA' && P.bolehUbah('KEHADIRAN')); }];

  P.kartuAlat = { gambarSisi: gambarSisi, siapkan: siapkan, pdfDari: pdfDari, buatFileCetak: buatFileCetak, buatPoster: buatPoster, buatLabelAlat: buatLabelAlat, buatStikerBungkus: buatStikerBungkus, sisiStiker: sisiKotak };
})(window.Portal);
