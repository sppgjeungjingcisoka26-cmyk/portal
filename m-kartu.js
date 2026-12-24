/* Portal SPPG — Kartu petugas RFID + QR: penggambar kartu (canvas), file cetak PDF, poster, halaman kartu, Pengaturan kartu & alat absen. */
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

  // ---------- data kartu dari jawaban kartuData ----------
  function warnaKartu(atur, sppg, k) {
    var w = String(atur.warna || 'UNGU');
    if (/^#[0-9a-f]{6}$/i.test(w)) return w;
    if (w === 'SPPG' && /^#[0-9a-f]{6}$/i.test(sppg.warna || '')) return sppg.warna;
    if (w === 'DIVISI') return k.kategori === 'STAF' ? '#334155' : A.warnaDivisi(k.divisi);
    return UNGU;
  }
  /** Menyiapkan satu kartu: gambar, QR, warna. r = jawaban kartuData, k = satu petugas, ganti = {foto/logo data URL dari server}. */
  function siapkan(r, k, ganti) {
    ganti = ganti || {};
    return Promise.all([siapHuruf(), muatGambar(r.logo_bgn), muatGambar(ganti.logo || r.sppg.logo_url), A.tampil(r.atur, 'FOTO') ? muatGambar(ganti[k.orang_id] || k.foto) : null, qrMatriks(k.kode)])
      .then(function (x) { return { r: r, k: k, bgn: x[1], logo: x[2], foto: x[3], qr: x[4], warna: warnaKartu(r.atur, r.sppg, k) }; });
  }
  A.tampil = function (atur, b) { return !!(atur && atur.tampil && atur.tampil[b]); };

  // ---------- teks ----------
  function huruf(c, s, berat, ukPt, keluarga) { c.font = berat + ' ' + (ukPt * PT * s).toFixed(2) + 'px ' + (keluarga || HURUF); }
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

  /** Menggambar satu sisi kartu ke canvas baru. o: { pxmm, bleed (mm), bulat } */
  function gambarSisi(d, sisi, o) {
    o = o || {};
    var s = o.pxmm || 12, b = o.bleed || 0, cv = document.createElement('canvas');
    cv.width = Math.round((KW + 2 * b) * s); cv.height = Math.round((KH + 2 * b) * s);
    var c = cv.getContext('2d'), X = function (mm) { return (mm + b) * s; }, Y = X;
    c.textBaseline = 'alphabetic';
    if (o.bulat) { kotakBulat(c, 0, 0, cv.width, cv.height, 3.18 * s); c.clip(); }
    c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
    (sisi === 'belakang' ? belakang : depan)(c, d, s, X, Y, b, cv);
    return cv;
  }

  function depan(c, d, s, X, Y, b, cv) {
    var r = d.r, k = d.k, at = r.atur, sp = r.sppg, w = d.warna, gaya = at.gaya || 'BERSIH';
    // kepala
    if (gaya === 'PENUH') { c.fillStyle = w; c.fillRect(0, 0, cv.width, Y(14.6)); }
    if (gaya === 'PITA') { c.save(); c.fillStyle = w; c.beginPath(); c.moveTo(X(KW - 17), 0); c.lineTo(cv.width, 0); c.lineTo(cv.width, Y(17) ); c.closePath(); c.fill(); c.restore(); }
    var lg = 9.6, ly = 2.6;
    [[d.bgn, 3], [d.logo, KW - 3 - lg]].forEach(function (z, i) {
      if (gaya === 'PENUH' || (gaya === 'PITA' && i === 1)) { c.fillStyle = '#fff'; c.beginPath(); c.arc(X(z[1] + lg / 2), Y(ly + lg / 2), (lg / 2 + 0.5) * s, 0, Math.PI * 2); c.fill(); }
      if (z[0]) gambarContain(c, z[0], X(z[1] + 0.3), Y(ly + 0.3), (lg - 0.6) * s, (lg - 0.6) * s); else if (i === 1) logoKosong(c, X(z[1]), Y(ly), lg * s, s);
    });
    var tengah = X(KW / 2), terang = gaya === 'PENUH';
    huruf(c, s, 800, 6.4); c.fillStyle = terang ? '#fff' : '#262033'; teksSpasi(c, at.judul || 'BADAN GIZI NASIONAL', tengah, Y(6.3), 0.8 * s * PT * 1.1, 'tengah');
    var nmS = String(sp.nama || 'SPPG').toUpperCase(), ukS = 6;
    huruf(c, s, 800, ukS); while (c.measureText(nmS).width > 54 * s && ukS > 4.4) { ukS -= 0.2; huruf(c, s, 800, ukS); }
    c.fillStyle = terang ? '#fff' : w; c.textAlign = 'center'; c.fillText(nmS, tengah, Y(9.2));
    var k3 = [sp.yayasan, sp.id_sppg ? 'ID SPPG ' + sp.id_sppg : ''].filter(Boolean).join(' · ');
    if (k3) { var uk3 = 4.5; huruf(c, s, 500, uk3); while (c.measureText(k3).width > 56 * s && uk3 > 3.6) { uk3 -= 0.1; huruf(c, s, 500, uk3); } c.fillStyle = terang ? '#eadff7' : '#6b6478'; c.fillText(k3, tengah, Y(11.6)); }
    if (gaya !== 'PENUH') { var gr = c.createLinearGradient(X(3), 0, X(KW - 3), 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.15, w); gr.addColorStop(0.85, w); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.55; c.fillStyle = gr; c.fillRect(X(3), Y(14.2), (KW - 6) * s, 0.3 * s); c.globalAlpha = 1; }
    // badan
    var adaFoto = A.tampil(at, 'FOTO'), fx = 3.6, fy = 18, fw = 19.5, fh = 24.5, tx = adaFoto ? fx + fw + 3.4 : 5.5, lebarT = KW - tx - 3.2;
    if (adaFoto) {
      c.save(); kotakBulat(c, X(fx - 0.8), Y(fy - 0.8), (fw + 1.6) * s, (fh + 1.6) * s, 2.4 * s); c.fillStyle = w; c.fill();
      kotakBulat(c, X(fx - 0.5), Y(fy - 0.5), (fw + 1) * s, (fh + 1) * s, 2.1 * s); c.fillStyle = '#fff'; c.fill();
      kotakBulat(c, X(fx), Y(fy), fw * s, fh * s, 1.8 * s); c.clip();
      if (d.foto) gambarCover(c, d.foto, X(fx), Y(fy), fw * s, fh * s);
      else { c.fillStyle = '#ece6f4'; c.fillRect(X(fx), Y(fy), fw * s, fh * s); huruf(c, s, 800, 20); c.fillStyle = w; c.textAlign = 'center'; c.fillText(P.inisial(k.panggilan || k.nama), X(fx + fw / 2), Y(fy + fh / 2 + 2.6)); }
      c.restore();
    }
    var lbl = (at.label || {})[k.kategori] || k.kategori || 'RELAWAN';
    // nama: maks 2 baris, mengecil sendiri
    var nama = String(k.nama || '').toUpperCase(), ukN = 9.8, bN;
    for (; ukN >= 6.6; ukN -= 0.2) { huruf(c, s, 800, ukN); bN = pecahKaya(c, nama, lebarT * s, s, ukN, 800); if (bN.length <= 2) break; }
    var tingN = ukN * PT * 1.08, dv = A.tampil(at, 'DIVISI') && k.divisi ? k.divisi : '', jab = k.jabatan || (k.kategori === 'STAF' ? 'Staf' : 'Relawan');
    var tinggi = 4 + 1.4 + bN.length * tingN + 0.6 + 2.6 + (dv ? 2.3 : 0) + (A.tampil(at, 'ID') ? 3.2 : 0) + (A.tampil(at, 'BERLAKU') ? 2.4 : 0);
    var y = (adaFoto ? fy + fh / 2 : 30.5) - tinggi / 2;
    huruf(c, s, 800, 5); var pl = c.measureText(lbl).width + lbl.length * 0.55 * s + 3.6 * s;
    kotakBulat(c, X(tx), Y(y), pl, 3.2 * s, 1.6 * s); c.fillStyle = w; c.fill(); c.fillStyle = '#fff'; teksSpasi(c, lbl, X(tx) + 1.8 * s, Y(y + 2.3), 0.55 * s, 'kiri');
    if (A.tampil(at, 'STATUS')) { var sx = X(tx) + pl + 1.2 * s; huruf(c, s, 800, 4.4); var sw = c.measureText('AKTIF').width + 2.6 * s; kotakBulat(c, sx, Y(y + 0.2), sw, 2.8 * s, 1.4 * s); c.strokeStyle = '#16a34a'; c.lineWidth = 0.25 * s; c.stroke(); c.fillStyle = '#15803d'; c.textAlign = 'left'; c.fillText('AKTIF', sx + 1.3 * s, Y(y + 2.15)); }
    y += 3.2 + 1.4;
    bN.forEach(function (ln, i) { huruf(c, s, 800, ukN); c.fillStyle = '#1d1630'; c.textAlign = 'left'; c.fillText(ln.map(function (p) { return p.t; }).join('').trim(), X(tx), Y(y + tingN * (i + 1) - tingN * 0.18)); });
    y += bN.length * tingN + 0.6;
    huruf(c, s, 600, 6.4); c.fillStyle = '#3d3550'; var jb = jab; while (c.measureText(jb).width > lebarT * s && jb.length > 4) jb = jb.slice(0, -2) + '…'; c.fillText(jb, X(tx), Y(y + 2.2)); y += 2.6;
    if (dv) { huruf(c, s, 500, 5.6); c.fillStyle = '#7a7288'; c.fillText(dv, X(tx), Y(y + 2)); y += 2.3; }
    if (A.tampil(at, 'ID')) { huruf(c, s, 700, 4.2); c.fillStyle = '#8c839b'; var wId = teksSpasi(c, 'ID', X(tx), Y(y + 2.8), 0.4 * s, 'kiri'); huruf(c, s, 700, 6.2, MONO); c.fillStyle = '#2b2340'; c.fillText(k.nomor || '', X(tx) + wId + 1.4 * s, Y(y + 2.8)); y += 3.2; }
    if (A.tampil(at, 'BERLAKU')) { huruf(c, s, 500, 4.6); c.fillStyle = '#7a7288'; c.fillText(k.berlaku ? 'Berlaku s.d. ' + P.tglIndo(k.berlaku) : 'Berlaku selama aktif', X(tx), Y(y + 2.2)); }
    // pita bawah
    var ph = 6.4, py = KH - ph;
    c.fillStyle = gaya === 'PENUH' ? '#f3eef9' : w; c.fillRect(0, Y(py), cv.width, cv.height - Y(py));
    var tw = gaya === 'PENUH' ? w : '#fff';
    huruf(c, s, 800, 5); c.fillStyle = tw; teksSpasi(c, 'KARTU PETUGAS', X(3.8), Y(py + 4.05), 1 * s * PT * 1.4, 'kiri');
    var mt = at.metode === 'QR' ? 'QR' : 'RFID · QR'; huruf(c, s, 800, 5); var wm = teksSpasi(c, mt, X(KW - 3.8), Y(py + 4.05), 0.3 * s, 'kanan');
    if (at.metode !== 'QR') ikonRfid(c, X(KW - 3.8) - wm - 2.6 * s, Y(py + 3.2), 3.6 * s, tw);
  }

  function belakang(c, d, s, X, Y, b, cv) {
    var r = d.r, k = d.k, at = r.atur, sp = r.sppg, w = d.warna;
    var bf = 10.6, kiri = 3.4, lebarK = 51.6, atasBf = KH - bf;
    // QR
    var qw = 23.5, qx = KW - 3.4 - qw, qy = 3;
    kotakBulat(c, X(qx), Y(qy), qw * s, qw * s, 1.6 * s); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#e4dcef'; c.lineWidth = 0.3 * s; c.stroke();
    var n = d.qr.getModuleCount(), sel = (qw - 3.2) / n; c.fillStyle = '#000';
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) if (d.qr.isDark(i, j)) c.fillRect(X(qx + 1.6 + j * sel), Y(qy + 1.6 + i * sel), Math.ceil(sel * s * 100) / 100 + 0.4, Math.ceil(sel * s * 100) / 100 + 0.4);
    huruf(c, s, 800, 4.8); c.fillStyle = w; teksSpasi(c, 'QR CADANGAN', X(qx + qw / 2), Y(qy + qw + 2.4), 0.45 * s, 'tengah');
    huruf(c, s, 600, 4.6, MONO); c.fillStyle = '#4a4458'; c.textAlign = 'center'; c.fillText((k.nomor || '') + ' · kartu ' + (k.kartu_ke || 1), X(qx + qw / 2), Y(qy + qw + 4.5));
    // kiri: petunjuk + peringatan, huruf menyesuaikan agar muat
    var tinggiMaks = atasBf - 3 - 1.2, pet = at.petunjuk || [], per = at.peringatan || [], adaIkon = per.length > 0, uk = 5.9, susun;
    for (; uk >= 4.2; uk -= 0.1) {
      susun = pet.map(function (t) { return pecahKaya(c, t, (lebarK - 3.2) * s, s, uk); });
      var tb = susun.reduce(function (a, x) { return a + x.length; }, 0) * uk * PT * 1.28 + pet.length * 0.45;
      if (2.6 + tb + (adaIkon ? 2.2 + 2.4 + 11.5 : 0) <= tinggiMaks) break;
    }
    var y = 3;
    huruf(c, s, 800, 5.2); c.fillStyle = w; teksSpasi(c, 'PETUNJUK ABSENSI', X(kiri), Y(y + 1.9), 0.5 * s, 'kiri'); y += 2.8;
    var tl = uk * PT * 1.28;
    susun.forEach(function (bar, i) {
      huruf(c, s, 700, uk); c.fillStyle = '#2f2840'; c.textAlign = 'left'; c.fillText((i + 1) + '.', X(kiri), Y(y + tl * 0.82));
      tulisKaya(c, bar, X(kiri + 3), Y(y + tl * 0.82), tl * s, s, uk, '#2f2840', 500);
      y += bar.length * tl + 0.45;
    });
    if (adaIkon) {
      y += 1.6; huruf(c, s, 800, 5.2); c.fillStyle = '#b42318'; teksSpasi(c, at.peringatanJudul || 'PERHATIAN! WAJIB DIPATUHI', X(kiri), Y(y + 1.9), 0.45 * s, 'kiri'); y += 3.1;
      var kol = lebarK / Math.max(per.length, 1);
      per.forEach(function (p, i) {
        var cx = kiri + kol * i + kol / 2;
        c.fillStyle = '#fdecea'; c.beginPath(); c.arc(X(cx), Y(y + 3.5), 3.5 * s, 0, Math.PI * 2); c.fill();
        gambarIkon(c, p.ikon, X(cx), Y(y + 3.5), 4.4 * s, '#b42318', 1.9);
        var lb = String(p.teks || ''), ukl = 4.5; huruf(c, s, 700, ukl); while (c.measureText(lb).width > (kol - 0.6) * s && ukl > 3.4) { ukl -= 0.1; huruf(c, s, 700, ukl); }
        c.fillStyle = '#3d3550'; c.textAlign = 'center'; c.fillText(lb, X(cx), Y(y + 9));
      });
    }
    // pita kartu hilang
    c.fillStyle = '#f2f0f5'; c.fillRect(0, Y(atasBf), cv.width, cv.height - Y(atasBf)); c.fillStyle = w; c.fillRect(0, Y(atasBf), cv.width, 0.5 * s);
    var baris = isiTemplat(at.hilang, { nama_sppg: sp.nama || 'SPPG', telepon: sp.telepon ? P.hpTampil(sp.telepon) : '', alamat: sp.alamat_kartu || sp.alamat || '' });
    var ukh = 4.75, semua;
    for (; ukh >= 3.6; ukh -= 0.1) { semua = []; baris.forEach(function (t) { semua = semua.concat(pecahKaya(c, t, (KW - 6.8) * s, s, ukh)); }); if (semua.length * ukh * PT * 1.36 <= bf - 2.2) break; }
    var th = ukh * PT * 1.36, y0 = atasBf + 0.5 + (bf - 0.5 - semua.length * th) / 2 + th * 0.78;
    tulisKaya(c, semua, X(3.4), Y(y0), th * s, s, ukh, '#4a4458', 500);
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
  function tandaPotong(c, x, y, w, h, s, b) {
    c.strokeStyle = '#000'; c.lineWidth = Math.max(1, 0.15 * s); var g = (b + 1) * s, l = 3 * s;
    [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(function (p, i) {
      var sx = i % 2 ? 1 : -1, sy = i < 2 ? -1 : 1;
      c.beginPath(); c.moveTo(p[0] + sx * g, p[1]); c.lineTo(p[0] + sx * (g + l), p[1]); c.stroke();
      c.beginPath(); c.moveTo(p[0], p[1] + sy * g); c.lineTo(p[0], p[1] + sy * (g + l)); c.stroke();
    });
  }
  /** Membuat file cetak sesuai Pengaturan › Kartu › Cetak. kemajuan(n, total). */
  function buatFileCetak(r, daftar, kemajuan) {
    var ct = r.atur.cetak || {}, tata = ct.tata || 'PER_KARTU', halaman = [], ganti = {};
    var perluProxy = daftar.some(function (k) { return /^https:/.test(k.foto || ''); }) || /^https:/.test(r.sppg.logo_url || '');
    return (perluProxy ? P.api('kartuGambar', { orang_ids: daftar.map(function (k) { return k.orang_id; }) }).catch(function () { return {}; }) : Promise.resolve({})).then(function (g) {
      ganti = g || {};
      if (tata === 'PER_KARTU') {
        var b = Math.max(0, Math.min(5, Number(ct.bleed) || 0)), s = 11.82;
        return daftar.reduce(function (pr, k, i) {
          return pr.then(function () { return siapkan(r, k, ganti); }).then(function (d) {
            kemajuan && kemajuan(i + 1, daftar.length);
            return ['depan', 'belakang'].reduce(function (p2, sisi) { return p2.then(function () { var cv = gambarSisi(d, sisi, { pxmm: s, bleed: b }); return jpegDari(cv).then(function (j) { cv.width = 0; j.wmm = KW + 2 * b; j.hmm = KH + 2 * b; halaman.push(j); }); }); }, Promise.resolve());
          });
        }, Promise.resolve());
      }
      // lembar A4 (8 kartu atau kustom); belakang dicerminkan agar pas bolak-balik
      var ku = ct.kustom || [], b2 = tata === 'A4_8' ? Math.max(0, Math.min(5, Number(ct.bleed) || 0)) : 0;
      var kol = tata === 'A4_8' ? 2 : (ku[0] || 2), brs = tata === 'A4_8' ? 4 : (ku[1] || 5);
      var KWb = KW + 2 * b2, KHb = KH + 2 * b2, gx = tata === 'A4_8' ? 6 : (ku[4] || 0), gy = tata === 'A4_8' ? 6 : (ku[5] || 0);
      var kx = tata === 'A4_8' ? (210 - (kol * KWb + (kol - 1) * gx)) / 2 : (ku[2] || 0), ky = tata === 'A4_8' ? (297 - (brs * KHb + (brs - 1) * gy)) / 2 : (ku[3] || 0);
      var per = kol * brs, s2 = 11.82, lembar = [];
      for (var i0 = 0; i0 < daftar.length; i0 += per) lembar.push(daftar.slice(i0, i0 + per));
      return lembar.reduce(function (pr, isi, li) {
        return pr.then(function () { return Promise.all(isi.map(function (k) { return siapkan(r, k, ganti); })); }).then(function (ds) {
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
                if (tata === 'A4_8' && ct.tanda) tandaPotong(c, (x + b2) * s2, (y + b2) * s2, KW * s2, KH * s2, s2, b2);
              });
              return jpegDari(cv, 0.9).then(function (j) { cv.width = 0; j.wmm = 210; j.hmm = 297; halaman.push(j); });
            });
          }, Promise.resolve());
        });
      }, Promise.resolve());
    }).then(function () { return pdfDari(halaman); });
  }

  // ---------- poster A5 ----------
  function buatPoster(r) {
    var s = 8, W = 148, H = 210, at = r.atur, sp = r.sppg, w = warnaKartu(at, sp, {});
    return Promise.all([siapHuruf(), muatGambar(r.logo_bgn), muatGambar(sp.logo_url)]).then(function (g) {
      var cv = document.createElement('canvas'); cv.width = W * s; cv.height = H * s;
      var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
      c.fillStyle = w; c.fillRect(0, 0, cv.width, 34 * s);
      [[g[1], 10], [g[2], W - 30]].forEach(function (z) { c.fillStyle = '#fff'; c.beginPath(); c.arc((z[1] + 10) * s, 17 * s, 11 * s, 0, Math.PI * 2); c.fill(); if (z[0]) gambarContain(c, z[0], (z[1] + 1) * s, 8 * s, 18 * s, 18 * s); });
      c.fillStyle = '#fff'; c.textAlign = 'center'; huruf(c, s, 800, 11); c.fillText(at.judul || 'BADAN GIZI NASIONAL', W / 2 * s, 15 * s);
      huruf(c, s, 700, 9.5); var nm = String(sp.nama || '').toUpperCase(); while (c.measureText(nm).width > 84 * s) huruf(c, s, 700, parseFloat(c.font) / s / PT - 0.3); c.fillText(nm, W / 2 * s, 22 * s);
      var y = 46;
      huruf(c, s, 800, 15); c.fillStyle = w; c.fillText('PETUNJUK ABSENSI PETUGAS', W / 2 * s, y * s); y += 9;
      (at.poster.petunjuk || []).forEach(function (t, i) {
        c.fillStyle = w; c.beginPath(); c.arc(17 * s, (y - 1.6) * s, 4.2 * s, 0, Math.PI * 2); c.fill();
        huruf(c, s, 800, 11); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(String(i + 1), 17 * s, (y + 0.4) * s);
        var bar = pecahKaya(c, t, 104 * s, s, 12, 500); tulisKaya(c, bar, 25 * s, y * s, 12 * PT * 1.35 * s, s, 12, '#262033', 500);
        y += bar.length * 12 * PT * 1.35 + 5;
      });
      y += 4; c.fillStyle = '#fef2f2'; kotakBulat(c, 9 * s, y * s, (W - 18) * s, (H - y - 24) * s, 4 * s); c.fill();
      y += 10; huruf(c, s, 800, 14); c.fillStyle = '#b42318'; c.textAlign = 'center'; c.fillText(at.peringatanJudul || 'PERHATIAN! WAJIB DIPATUHI', W / 2 * s, y * s); y += 8;
      (at.poster.peringatan || []).forEach(function (p) {
        c.fillStyle = '#fde2df'; c.beginPath(); c.arc(21 * s, (y + 1) * s, 6 * s, 0, Math.PI * 2); c.fill(); gambarIkon(c, p.ikon, 21 * s, (y + 1) * s, 7.5 * s, '#b42318', 1.8);
        var bar = pecahKaya(c, p.teks, 96 * s, s, 11.5, 600); tulisKaya(c, bar, 31 * s, (y + 2.2 - (bar.length - 1) * 2.2) * s, 11.5 * PT * 1.3 * s, s, 11.5, '#3d3550', 600);
        y += 15;
      });
      c.fillStyle = '#f2f0f5'; c.fillRect(0, (H - 16) * s, cv.width, 16 * s);
      huruf(c, s, 600, 8.5); c.fillStyle = '#4a4458'; c.textAlign = 'center'; c.fillText((sp.nama || '') + (sp.telepon ? ' · ' + P.hpTampil(sp.telepon) : ''), W / 2 * s, (H - 9) * s);
      huruf(c, s, 500, 7); c.fillText(sp.alamat_kartu || '', W / 2 * s, (H - 4.5) * s);
      return jpegDari(cv, 0.92).then(function (j) { j.wmm = W; j.hmm = H; return pdfDari([j]); });
    });
  }

  // ---------- pratinjau ----------
  function pratinjau(wadah, r, k, pxmm) {
    wadah.innerHTML = '<div class="kp-sisi"><div class="kerangka" style="aspect-ratio:85.6/54"></div><div class="kerangka" style="aspect-ratio:85.6/54"></div></div>';
    return siapkan(r, k).then(function (d) {
      var g = ['depan', 'belakang'].map(function (s) { var cv = gambarSisi(d, s, { pxmm: pxmm || 10, bulat: true }); var u = cv.toDataURL('image/png'); cv.width = 0; return u; });
      wadah.innerHTML = '<div class="kp-sisi"><img src="' + g[0] + '" alt="Kartu sisi depan"><img src="' + g[1] + '" alt="Kartu sisi belakang (QR cadangan)"></div>';
    });
  }
  P.kartuPratinjau = pratinjau;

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
      w.innerHTML = A.kepalaHal('Kartu petugas', 'Satu kartu, dua cara absen: tempel kartu RFID di alat (utama) atau pindai QR di belakang kartu (cadangan). Tampilan, teks, dan tata letak cetak diatur di Pengaturan › Kartu petugas.',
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
    var tata = { PER_KARTU: 'per kartu (untuk percetakan kartu ID)', A4_8: 'lembar A4 isi 8 kartu', KUSTOM: 'tata letak kustom A4' }[r.atur.cetak.tata] || '';
    var l = P.lembar({ judul: 'Membuat file cetak', isi: '<p>' + daftar.length + ' kartu · ' + esc(tata) + '</p><div class="kp-bar"><i id="kc_bar"></i></div><p class="kecil mute" id="kc_t">Menyiapkan…</p>' });
    if (tombol) P.sibuk(tombol, true);
    buatFileCetak(r, daftar, function (n, t) { var b = $('#kc_bar', l.root); if (b) b.style.width = Math.round(n / t * 100) + '%'; var x = $('#kc_t', l.root); if (x) x.textContent = n + ' dari ' + t + ' kartu'; })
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
        (kt.status !== 'DIBLOKIR' ? '<button class="btn" data-a="pasang">' + (kt.terpasang ? 'Pasangkan ulang kartu RFID' : 'Pasangkan kartu RFID') + '</button>' : '') +
        (kt.status === 'DIBLOKIR' ? '<button class="btn" data-a="buka">Buka blokir</button>' : (k.kartu ? '<button class="btn bahaya" data-a="blokir">Blokir (hilang)</button>' : '')) +
        '<button class="btn" data-a="ganti">Terbitkan kartu baru</button>' +
        '<button class="btn" data-a="sementara">Kartu sementara</button>' +
        (kt.terpasang ? '<button class="btn" data-a="lepas">Lepas kartu RFID</button>' : '') +
        '<button class="btn" data-a="riwayat">Riwayat kartu</button>' +
      '</div>', tombol: tombol });
    pratinjau($('#kb_p', l.root), r, k, 10);
    function aksi(data, pesan) { return P.api('kartuAksi', data).then(function (x) { P.toast(pesan); l.tutup(); segar && segar(); return x; }, P.galat); }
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
      w.innerHTML = '<p class="mute kecil" style="text-align:center">' + (r.atur.metode === 'QR' ? 'Tunjukkan QR kartu ke petugas absen.' : 'Tempelkan kartu ke alat absen. Alat bermasalah atau kartu tertinggal? Tunjukkan QR di layar ini ke petugas — QR-nya sama dengan kartu cetak.') + '</p>' +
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

  // ---------- Pengaturan › Kartu petugas ----------
  var PERSIS = 'Tempelkan kartu pada perangkat RFID Reader saat melakukan absensi masuk dan pulang.\nApabila perangkat RFID mengalami gangguan, gunakan QR Code sebagai alternatif absensi.\nPastikan status absensi berhasil tercatat pada sistem.';
  var RINGKAS = 'Tempelkan kartu ke alat absen saat *masuk* & *pulang*.\nAlat bermasalah? Pindai *QR* di samping.\nPastikan muncul tanda *berhasil*.';
  P.PENGATURAN.kartu = ['Kartu petugas', function (w, ubah) {
    w.innerHTML = '<div class="kerangka"></div>';
    Promise.all([P.api('pengaturanBaca'), P.api('kartuData', { ringkas: true })]).then(function (x) {
      var p = x[0], r = x[1], n = p.nilai, v = function (k) { return (n[k] || {}).nilai || ''; }, dis = ubah ? '' : ' disabled';
      var contoh = r.kartu[0] || { orang_id: 'contoh', nama: 'Nama Petugas Contoh', kategori: 'RELAWAN', jabatan: 'Juru Masak', divisi: 'Pengolahan', nomor: 'REL-0001', kartu_ke: 1, kode: 'CONTOH KARTU - TIDAK BERLAKU' };
      var tampil = {}; v('KARTU_TAMPIL').split(',').forEach(function (t) { tampil[t.trim()] = 1; });
      var warna = v('KARTU_WARNA'), warnaPil = /^#/.test(warna) ? 'KODE' : warna;
      var ta = function (id, k, baris, ket) { return '<label class="f"><span>' + esc(ket) + '</span><textarea id="' + id + '" rows="' + baris + '"' + dis + '>' + esc(v(k)) + '</textarea></label>'; };
      w.innerHTML = '<div class="kp-atur"><div class="kp-atur-kiri">' +
        '<div class="kartu"><h2>Tampilan</h2>' +
          A.pilihSelect('ka_gaya', 'Gaya', [['BERSIH', 'Bersih (kepala putih)'], ['PENUH', 'Kepala penuh berwarna'], ['PITA', 'Pita sudut']], v('KARTU_GAYA')) +
          A.pilihSelect('ka_warna', 'Warna utama', [['UNGU', 'Ungu BGN'], ['SPPG', 'Warna SPPG (Profil)'], ['DIVISI', 'Warna per divisi'], ['KODE', 'Kode warna sendiri']], warnaPil) +
          '<label class="f" id="ka_kode_w"' + (warnaPil === 'KODE' ? '' : ' hidden') + '><span>Kode warna</span><input type="color" id="ka_kode" value="' + esc(/^#/.test(warna) ? warna : '#5b2a86') + '"' + dis + '></label>' +
          '<div class="chip-daftar">' + [['FOTO', 'Foto'], ['DIVISI', 'Divisi'], ['ID', 'ID petugas'], ['BERLAKU', 'Masa berlaku'], ['STATUS', 'Tulisan AKTIF']].map(function (t) { return '<label class="chip"><input type="checkbox" data-tp="' + t[0] + '"' + (tampil[t[0]] ? ' checked' : '') + dis + '> ' + t[1] + '</label>'; }).join('') + '</div>' +
          A.pilihSelect('ka_metode', 'Cara absen tertulis di kartu', [['RFID_QR', 'RFID · QR'], ['QR', 'QR saja']], v('KARTU_METODE')) +
          A.pilihSelect('ka_staf', 'Staf ikut mendapat kartu', [['YA', 'Ya'], ['TIDAK', 'Tidak']], v('KARTU_STAF')) +
          '<div class="baris"><label class="f" style="flex:1"><span>Label relawan | staf</span><input id="ka_label" value="' + esc(v('KARTU_LABEL')) + '"' + dis + '></label><label class="f" style="flex:1"><span>Awalan ID relawan | staf</span><input id="ka_awalan" value="' + esc(v('KARTU_AWALAN')) + '"' + dis + '></label></div>' +
          '<label class="f"><span>Judul instansi</span><input id="ka_judul" value="' + esc(v('KARTU_JUDUL')) + '"' + dis + '></label>' +
          '<div class="baris" style="align-items:center"><span class="logo-bulat ada-logo" style="margin:0;width:48px;height:48px"><img id="ka_bgn_pv" src="' + esc(v('KARTU_LOGO_BGN') || r.logo_bgn) + '" alt=""></span><div class="kecil mute" style="flex:1">Logo BGN: ' + (v('KARTU_LOGO_BGN') ? 'file unggahan' : 'logo resmi bawaan Portal') + '</div>' +
            (ubah ? '<label class="btn kecil">Ganti<input type="file" accept="image/png,image/jpeg" id="ka_bgn_f" hidden></label>' + (v('KARTU_LOGO_BGN') ? '<button class="btn kecil" id="ka_bgn_x">Pakai bawaan</button>' : '') : '') + '</div>' +
          '<p class="kecil mute">Nama SPPG, logo SPPG, ID SPPG, yayasan, telepon dan alamat diambil dari <a href="#/pengaturan/profil">Profil SPPG</a>' + (r.sppg.telepon ? '' : ' — <b class="teks-merah">telepon/WA belum diisi</b>') + '.</p></div>' +
        '<div class="kartu"><h2>Teks belakang kartu</h2>' +
          ta('ka_pet', 'KARTU_PETUNJUK', 3, 'Petunjuk absensi (satu baris = satu nomor; *kata* = tebal)') +
          '<div class="baris" style="margin:-4px 0 10px"><button class="btn kecil" id="ka_ringkas" type="button">Pakai versi ringkas</button><button class="btn kecil" id="ka_persis" type="button">Pakai teks persis</button></div>' +
          '<label class="f"><span>Judul peringatan</span><input id="ka_perj" value="' + esc(v('KARTU_PERINGATAN_JUDUL')) + '"' + dis + '></label>' +
          ta('ka_per', 'KARTU_PERINGATAN', 4, 'Peringatan berikon (ikon|label, maks. 4 baris)') +
          '<p class="kecil mute">Ikon: ' + Object.keys(IKON).map(function (i) { return '<code>' + i + '</code> ' + NAMA_IKON[i]; }).join(', ') + '</p>' +
          ta('ka_hil', 'KARTU_HILANG', 2, 'Kartu hilang ({nama_sppg} {telepon} {alamat})') +
          '<label class="f"><span>Alamat singkat (kosong = dari Profil)</span><input id="ka_alamat" value="' + esc(v('KARTU_ALAMAT')) + '" placeholder="' + esc(r.sppg.alamat_kartu) + '"' + dis + '></label></div>' +
        '<div class="kartu"><h2>Poster A5 di dekat alat</h2>' + ta('ka_ppet', 'KARTU_POSTER_PETUNJUK', 3, 'Petunjuk lengkap') + ta('ka_pper', 'KARTU_POSTER_PERINGATAN', 4, 'Peringatan lengkap (ikon|kalimat)') +
          '<button class="btn" id="ka_poster" type="button">Unduh poster (pratinjau)</button></div>' +
        '<div class="kartu"><h2>File cetak</h2>' +
          A.pilihSelect('ka_tata', 'Tata letak', [['PER_KARTU', 'Per kartu — untuk percetakan kartu ID (disarankan)'], ['A4_8', 'Lembar A4 isi 8 kartu + tanda potong'], ['KUSTOM', 'Kustom (baki printer inkjet PVC)']], v('KARTU_CETAK_TATA')) +
          '<div class="baris"><label class="f" style="flex:1"><span>Bleed (mm)</span><input id="ka_bleed" inputmode="decimal" value="' + esc(v('KARTU_CETAK_BLEED')) + '"' + dis + '></label>' + A.pilihSelect('ka_tanda', 'Tanda potong', [['YA', 'Ya'], ['TIDAK', 'Tidak']], v('KARTU_CETAK_TANDA')) + '</div>' +
          '<label class="f"><span>Kustom: kolom, baris, margin kiri, margin atas, jarak kolom, jarak baris (mm)</span><input id="ka_kustom" value="' + esc(v('KARTU_CETAK_KUSTOM')) + '"' + dis + '></label></div>' +
        (ubah ? '<div class="baris" style="justify-content:flex-end"><button class="btn utama" id="ka_s">Simpan pengaturan kartu</button></div>' : '') +
      '</div><div class="kp-atur-kanan"><div class="kartu kp-lengket"><h2>Pratinjau</h2>' + A.pilihSelect('ka_contoh', 'Contoh data', r.kartu.map(function (k) { return [k.orang_id, k.nama]; }), contoh.orang_id, r.kartu.length ? '' : 'Contoh') +
        '<div id="ka_pv"></div><p class="kecil mute">Pratinjau memakai data sungguhan. Yang tercetak sama persis dengan gambar ini.</p></div></div></div>';
      if (!ubah) $$('select', w).forEach(function (s) { s.disabled = true; });
      var sel = $('#ka_contoh'); sel.disabled = false;
      var logoBgn = v('KARTU_LOGO_BGN');
      function nilaiForm() {
        var tp = $$('[data-tp]', w).filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.tp; }).join(',');
        var wp = $('#ka_warna').value;
        return { KARTU_GAYA: $('#ka_gaya').value, KARTU_WARNA: wp === 'KODE' ? $('#ka_kode').value.toUpperCase() : wp, KARTU_TAMPIL: tp, KARTU_METODE: $('#ka_metode').value, KARTU_STAF: $('#ka_staf').value,
          KARTU_LABEL: $('#ka_label').value, KARTU_AWALAN: $('#ka_awalan').value, KARTU_JUDUL: $('#ka_judul').value, KARTU_LOGO_BGN: logoBgn,
          KARTU_PETUNJUK: $('#ka_pet').value, KARTU_PERINGATAN_JUDUL: $('#ka_perj').value, KARTU_PERINGATAN: $('#ka_per').value, KARTU_HILANG: $('#ka_hil').value, KARTU_ALAMAT: $('#ka_alamat').value,
          KARTU_POSTER_PETUNJUK: $('#ka_ppet').value, KARTU_POSTER_PERINGATAN: $('#ka_pper').value, KARTU_CETAK_TATA: $('#ka_tata').value, KARTU_CETAK_BLEED: $('#ka_bleed').value, KARTU_CETAK_TANDA: $('#ka_tanda').value, KARTU_CETAK_KUSTOM: $('#ka_kustom').value };
      }
      function baris(t) { return String(t || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
      function ikonB(t) { return baris(t).map(function (s) { var i = s.indexOf('|'); return i > 0 ? { ikon: s.slice(0, i).trim().toLowerCase(), teks: s.slice(i + 1).trim() } : { ikon: 'perisai', teks: s }; }); }
      function rDariForm() {
        var f = nilaiForm(), tp = {}; f.KARTU_TAMPIL.split(',').forEach(function (t) { if (t) tp[t] = 1; });
        var lb = f.KARTU_LABEL.split('|'), sp = Object.assign({}, r.sppg, { alamat_kartu: f.KARTU_ALAMAT || r.sppg.alamat_kartu });
        var at = Object.assign({}, r.atur, { gaya: f.KARTU_GAYA, warna: f.KARTU_WARNA, tampil: tp, label: { RELAWAN: lb[0] || 'RELAWAN', STAF: lb[1] || 'STAF' }, judul: f.KARTU_JUDUL, metode: f.KARTU_METODE,
          petunjuk: baris(f.KARTU_PETUNJUK), peringatanJudul: f.KARTU_PERINGATAN_JUDUL, peringatan: ikonB(f.KARTU_PERINGATAN).slice(0, 4), hilang: f.KARTU_HILANG,
          poster: { petunjuk: baris(f.KARTU_POSTER_PETUNJUK), peringatan: ikonB(f.KARTU_POSTER_PERINGATAN) } });
        var aw = f.KARTU_AWALAN.split('|');
        var k = Object.assign({}, r.kartu.filter(function (x) { return x.orang_id === sel.value; })[0] || contoh);
        k.nomor = (k.kategori === 'STAF' ? aw[1] || 'STF-' : aw[0] || 'REL-') + String(k.nomor || '').replace(/^[^0-9]*/, '');
        return Object.assign({}, r, { atur: at, sppg: sp, logo_bgn: logoBgn || r.logo_bgn, k: k });
      }
      var tunda;
      function gambarUlang() { clearTimeout(tunda); tunda = setTimeout(function () { var rr = rDariForm(); pratinjau($('#ka_pv'), rr, rr.k, 9); }, 250); }
      w.addEventListener('input', function (e) { if (e.target.closest('.kp-atur-kiri') || e.target === sel) gambarUlang(); });
      w.addEventListener('change', function (e) { if (e.target.id === 'ka_warna') $('#ka_kode_w').hidden = e.target.value !== 'KODE'; gambarUlang(); });
      $('#ka_ringkas').onclick = function () { $('#ka_pet').value = RINGKAS; gambarUlang(); };
      $('#ka_persis').onclick = function () { $('#ka_pet').value = PERSIS; gambarUlang(); P.toast('Teks persis dipakai. Huruf di kartu akan mengecil agar muat — periksa pratinjau.'); };
      var fb = $('#ka_bgn_f'); if (fb) fb.onchange = function () {
        var fl = this.files[0]; if (!fl) return;
        A.gambarKeDataUrl(fl, { maksSisi: 400, maksPanjang: 140000, jenis: 'logo' }).then(function (u) { logoBgn = u; $('#ka_bgn_pv').src = u; gambarUlang(); P.toast('Logo siap. Ketuk Simpan pengaturan kartu.'); }, function (e) { P.toast(e.message || 'Gambar tidak bisa dibaca.', true); });
      };
      var bx = $('#ka_bgn_x'); if (bx) bx.onclick = function () { logoBgn = ''; $('#ka_bgn_pv').src = r.logo_bgn; gambarUlang(); };
      $('#ka_poster').onclick = function () { var b = this, rr = rDariForm(); P.sibuk(b, true); buatPoster(rr).then(function (pdf) { P.sibuk(b, false); unduhPdf('Poster petunjuk absensi A5.pdf', pdf); }, function (e) { P.sibuk(b, false); P.galat(e); }); };
      var bs = $('#ka_s'); if (bs) bs.onclick = function () {
        P.sibuk(bs, true);
        P.api('pengaturanSimpan', { nilai: nilaiForm() }).then(function () { P.sibuk(bs, false); P.toast('Pengaturan kartu tersimpan. Kartu yang dicetak berikutnya memakai tampilan ini.'); }, function (e) { P.sibuk(bs, false); P.galat(e); });
      };
      gambarUlang();
    }, function (e) { P.gagalMuat(w, e, function () { P.PENGATURAN.kartu[1](w, ubah); }); });
  }, function () { var s = P.S.sesi || {}; return s.admin || (P.hak('ORANG').cakupan === 'SEMUA' && P.bolehUbah('ORANG')); }];

  // ---------- Identitas produk SIPRES & label alat ----------
  var SIPRES = { nama: 'SIPRES', sistem: 'Sistem Presensi SPPG', jenis: 'SMART ATTENDANCE DEVICE', teknologi: 'RFID + QR CODE', versi: '1.2', pembuat: 'Fatur Rizky Fahriansyah' };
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
  var UNGU_TUA = '#1d1033', UNGU_MID = '#4a2373', LILA = '#c9b3e3', LILA_MUDA = '#d8c7ee';
  var IK2 = {
    kartu: 'M3 6h18v12H3z M6 10h5 M6 14h7',
    layar: 'M3 5h18v11H3z M8 20h8 M12 16v4',
    wifi: 'M2 9a15 15 0 0 1 20 0 M5 12.5a10 10 0 0 1 14 0 M8.5 16a5 5 0 0 1 7 0 M12 19.5h.01',
    bunyi: 'M4 9v6h4l5 4V5L8 9z M16 9a4 4 0 0 1 0 6 M18.5 6.5a8 8 0 0 1 0 11',
    qr: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h2v2h-2z M18 14h2v2 M14 18h2v2 M18 18h2v2h-2',
    awan: 'M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 7 18z',
    petir: 'M13 2 4 14h7l-1 8 9-12h-7z'
  };
  function ikon2(c, nama, cx, cy, uk, warna, tebal) {
    var p = new Path2D(IK2[nama] || IKON[nama] || IKON.perisai), sk = uk / 24;
    c.save(); c.translate(cx - uk / 2, cy - uk / 2); c.scale(sk, sk); c.strokeStyle = warna; c.lineWidth = tebal || 1.8; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(p); c.restore();
  }
  function latarPanel(c, x, y, w, h) {
    var g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, UNGU_TUA); g.addColorStop(1, UNGU_MID); c.fillStyle = g; c.fillRect(x, y, w, h);
  }
  function garisTipis(c, x1, y1, x2, y2, s) { c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x1, y1, x2 - x1, Math.max(1, 0.25 * s)); }
  /** Menggambar satu sisi kotak. o: { s, P, L, T, model, sppg, logo, kabel } — ukuran dalam mm, (x,y) dalam px termasuk bleed. */
  function sisiKotak(c, jenis, X, Y, o) {
    var s = o.s, M = function (mm) { return mm * s; };
    var w = jenis === 'depan' || jenis === 'belakang' ? o.P : jenis === 'atas' || jenis === 'bawah' ? o.P : o.L;
    var h = jenis === 'depan' || jenis === 'belakang' ? o.L : o.T;
    var b = o.b || 0;
    latarPanel(c, X, Y, M(w + 2 * b), M(h + 2 * b));
    var x0 = X + M(b), y0 = Y + M(b), tx = function (mm) { return x0 + M(mm); }, ty = function (mm) { return y0 + M(mm); };
    c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    if (jenis === 'depan') {
      // kepala: logo + SIPRES + model
      var lg = 11;
      c.fillStyle = '#fff'; c.beginPath(); c.arc(tx(6 + lg / 2), ty(6 + lg / 2), M(lg / 2 + 0.4), 0, Math.PI * 2); c.fill();
      if (o.logo) gambarContain(c, o.logo, tx(6.6), ty(6.6), M(lg - 1.2), M(lg - 1.2));
      huruf(c, s, 800, 17); c.fillStyle = '#fff'; teksSpasi(c, 'SIPRES', tx(6 + lg + 3.5), ty(13.6), M(0.9), 'kiri');
      huruf(c, s, 700, 5.2); c.fillStyle = LILA_MUDA; teksSpasi(c, 'SMART ATTENDANCE DEVICE', tx(6 + lg + 3.6), ty(17.4), M(0.35), 'kiri');
      huruf(c, s, 800, 6.4); c.fillStyle = LILA; teksSpasi(c, o.model, tx(w - 6), ty(10.6), M(0.3), 'kanan');
      huruf(c, s, 500, 4.6); c.fillStyle = LILA_MUDA; c.textAlign = 'right'; c.fillText('RFID + QR CODE', tx(w - 6), ty(15.6)); c.textAlign = 'left';
      garisTipis(c, tx(6), ty(21), tx(w - 6), 0, s);
      // jendela layar (dibiarkan bening): bingkai + garis lubang
      var lx = 8, ly = 30, lw = 72, lh = 26;
      kotakBulat(c, tx(lx - 3), ty(ly - 3), M(lw + 6), M(lh + 6), M(2.5)); c.fillStyle = '#0b0614'; c.fill();
      c.fillStyle = '#ffffff'; c.fillRect(tx(lx), ty(ly), M(lw), M(lh));
      c.save(); c.setLineDash([M(1.2), M(0.8)]); c.strokeStyle = '#e0245e'; c.lineWidth = Math.max(1, M(0.25)); c.strokeRect(tx(lx), ty(ly), M(lw), M(lh)); c.restore();
      huruf(c, s, 700, 5); c.fillStyle = '#e0245e'; c.textAlign = 'center'; c.fillText('POTONG — JENDELA LAYAR BENING', tx(lx + lw / 2), ty(ly + lh / 2 + 0.8));
      huruf(c, s, 500, 3.8); c.fillStyle = '#9a8db0'; c.fillText(lw + ' × ' + lh + ' mm', tx(lx + lw / 2), ty(ly + lh / 2 + 4.4));
      if (o.angka) {
        // jendela layar angka 4 digit (TM1637) di bawah LCD
        var ax = lx, ay = ly + lh + 6, aw = 31, ah = 14;
        kotakBulat(c, tx(ax - 2), ty(ay - 2), M(aw + 4), M(ah + 4), M(2)); c.fillStyle = '#0b0614'; c.fill();
        c.fillStyle = '#ffffff'; c.fillRect(tx(ax), ty(ay), M(aw), M(ah));
        c.save(); c.setLineDash([M(1.2), M(0.8)]); c.strokeStyle = '#e0245e'; c.lineWidth = Math.max(1, M(0.25)); c.strokeRect(tx(ax), ty(ay), M(aw), M(ah)); c.restore();
        huruf(c, s, 700, 3.6); c.fillStyle = '#e0245e'; c.textAlign = 'center'; c.fillText('POTONG', tx(ax + aw / 2), ty(ay + ah / 2 - 0.2));
        huruf(c, s, 500, 3.2); c.fillStyle = '#9a8db0'; c.fillText(aw + ' × ' + ah + ' mm', tx(ax + aw / 2), ty(ay + ah / 2 + 3.4));
        c.textAlign = 'left'; huruf(c, s, 800, 5.4); c.fillStyle = '#fff'; teksSpasi(c, 'JAM · HADIR', tx(ax + aw + 5), ty(ay + 5.4), M(0.3), 'kiri');
        huruf(c, s, 500, 4.2); c.fillStyle = LILA_MUDA; c.fillText('In = masuk · Out = pulang · Err = ditolak', tx(ax + aw + 5), ty(ay + 10.4));
      } else { huruf(c, s, 700, 5); c.fillStyle = LILA_MUDA; teksSpasi(c, 'LAYAR STATUS', tx(lx + lw / 2), ty(ly + lh + 7), M(0.35), 'tengah'); }
      // zona tempel kartu (di atas modul RC522)
      var cx = w - 6 - Math.min(26, (w - lx - lw - 14) / 2), cy = ly + lh / 2 + 1, r = Math.min(23, (w - lx - lw - 16) / 2, (h - 32) / 2);
      [[r + 3.2, 'rgba(201,179,227,.18)'], [r, 'rgba(201,179,227,.32)']].forEach(function (z) { c.fillStyle = z[1]; c.beginPath(); c.arc(tx(cx), ty(cy), M(z[0]), 0, Math.PI * 2); c.fill(); });
      c.strokeStyle = '#fff'; c.lineWidth = M(0.6); c.beginPath(); c.arc(tx(cx), ty(cy), M(r - 2.5), 0, Math.PI * 2); c.stroke();
      ikonRfid(c, tx(cx - r * 0.28), ty(cy - r * 0.2), M(r * 0.95), '#fff');
      huruf(c, s, 800, 6.2); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText('TEMPEL KARTU', tx(cx), ty(cy + r * 0.48));
      huruf(c, s, 600, 4.4); c.fillStyle = LILA_MUDA; c.fillText('DI SINI', tx(cx), ty(cy + r * 0.48 + 3.4));
      // kaki: ikon langkah
      garisTipis(c, tx(6), ty(h - 13), tx(w - 6), 0, s);
      var langkah = [['kartu', 'Tempel kartu'], ['bunyi', 'Tunggu bip'], ['layar', 'Cek nama di layar'], ['qr', 'Gangguan? Pindai QR']], kol = (w - 12) / langkah.length;
      langkah.forEach(function (l, i) { var x = 6 + kol * i; ikon2(c, l[0], tx(x + 3.5), ty(h - 6.8), M(5), LILA, 1.8); huruf(c, s, 600, 4.6); c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(l[1], tx(x + 7.4), ty(h - 5.4)); });
      huruf(c, s, 500, 3.6); c.fillStyle = 'rgba(255,255,255,.6)'; c.textAlign = 'left'; c.fillText(String(o.sppg.nama || '').toUpperCase(), tx(6), ty(25.4));
    } else if (jenis === 'belakang') {
      var kiri = 6, kanan = w * 0.53;
      huruf(c, s, 800, 8); c.fillStyle = '#fff'; teksSpasi(c, 'PETUNJUK PENGGUNAAN', tx(kiri), ty(11), M(0.45), 'kiri');
      var pet = ['Tempelkan kartu petugas pada lingkaran di bagian depan.', 'Tunggu bunyi bip; nama dan MASUK/PULANG tampil di layar.', 'Bunyi 3× berarti ditolak — baca alasannya di layar.', 'Internet putus? Tetap tempel: absen tersimpan dan dikirim otomatis.', 'Alat mati? Pindai QR di belakang kartu melalui petugas absen.'];
      var y = 16.5;
      pet.forEach(function (t, i) {
        c.fillStyle = 'rgba(201,179,227,.35)'; c.beginPath(); c.arc(tx(kiri + 2.4), ty(y + 1.6), M(2.4), 0, Math.PI * 2); c.fill();
        huruf(c, s, 800, 5); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(String(i + 1), tx(kiri + 2.4), ty(y + 3.2)); c.textAlign = 'left';
        var bar = pecahKaya(c, t, M(kanan - kiri - 10), s, 5.2, 500); tulisKaya(c, bar, tx(kiri + 6.4), ty(y + 3.2), M(5.2 * PT * 1.3), s, 5.2, '#f1eaf9', 500);
        bar.forEach(function () {}); y += Math.max(6.4, bar.length * 5.2 * PT * 1.3 + 2.6);
      });
      y += 1; huruf(c, s, 800, 5.2); c.fillStyle = LILA; teksSpasi(c, 'ARTI BUNYI', tx(kiri), ty(y + 2), M(0.35), 'kiri');
      huruf(c, s, 500, 4.8); c.fillStyle = '#f1eaf9'; c.fillText('1× berhasil   ·   2× tempel lagi / tersimpan offline   ·   3× ditolak', tx(kiri), ty(y + 7));
      // kolom kanan: komposisi + papan nama
      c.fillStyle = 'rgba(255,255,255,.07)'; kotakBulat(c, tx(kanan), ty(5), M(w - kanan - 6), M(h - 22), M(2.5)); c.fill();
      huruf(c, s, 800, 6.4); c.fillStyle = '#fff'; teksSpasi(c, 'KOMPOSISI & SISTEM', tx(kanan + 4), ty(11), M(0.4), 'kiri');
      var kom = [['Pengendali', 'ESP32 DevKit V1 · Wi-Fi 2,4 GHz'], ['Pembaca kartu', 'RFID RC522 · 13,56 MHz · MIFARE S50'], ['Layar', o.angka ? 'LCD 16×2 I2C + angka 4 digit TM1637' : 'LCD 16×2 I2C'], ['Indikator', 'Buzzer aktif'], ['Daya', 'Adaptor 9V 1A'], ['Cadangan', 'QR Code di kartu petugas'], ['Sistem', 'SIPRES · Portal SPPG · simpan offline & sinkron otomatis']];
      var yk = 16;
      kom.forEach(function (k) {
        huruf(c, s, 700, 4.2); c.fillStyle = LILA; c.textAlign = 'left'; c.fillText(k[0].toUpperCase(), tx(kanan + 4), ty(yk + 2.4));
        var bar = pecahKaya(c, k[1], M(w - kanan - 6 - 30), s, 4.8, 600); tulisKaya(c, bar, tx(kanan + 27), ty(yk + 2.4), M(4.8 * PT * 1.3), s, 4.8, '#ffffff', 600);
        yk += Math.max(4.6, bar.length * 4.8 * PT * 1.3 + 2);
      });
      // papan nama bawah
      var py = h - 15;
      garisTipis(c, tx(kiri), ty(py - 2.5), tx(w - 6), 0, s);
      [['MODEL', o.model], ['TECHNOLOGY', 'RFID + QR CODE'], ['VERSION', o.versi]].forEach(function (z, i) {
        var x = kiri + i * 30; huruf(c, s, 700, 4); c.fillStyle = LILA; teksSpasi(c, z[0], tx(x), ty(py + 1.6), M(0.25), 'kiri');
        huruf(c, s, 800, 5.8); c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(z[1], tx(x), ty(py + 6.2));
      });
      huruf(c, s, 500, 4); c.fillStyle = LILA_MUDA; c.textAlign = 'right'; c.fillText('Designed, Developed & Assembled by', tx(w - 6), ty(py + 1.6));
      huruf(c, s, 800, 5.8); c.fillStyle = '#fff'; c.fillText(o.pembuat, tx(w - 6), ty(py + 6.2));
      huruf(c, s, 500, 3.8); c.fillStyle = 'rgba(255,255,255,.65)'; c.textAlign = 'left';
      c.fillText('Milik ' + (o.sppg.nama || 'SPPG') + ' · Jangan dibuka tanpa izin Admin' + (o.sppg.telepon ? ' · Gangguan: ' + P.hpTampil(o.sppg.telepon) : ''), tx(kiri), ty(h - 3.2));
    } else if (jenis === 'atas' || jenis === 'bawah') {
      var tengah = h / 2;
      huruf(c, s, 800, Math.min(18, h * 0.42 / PT * 0.62)); c.fillStyle = '#fff';
      var lebarJ = teksSpasi(c, 'SIPRES', tx(8), ty(tengah + 2.6), M(1), 'kiri');
      huruf(c, s, 700, 5.2); c.fillStyle = LILA_MUDA; c.fillText(jenis === 'atas' ? 'SMART ATTENDANCE DEVICE' : 'SISTEM PRESENSI SPPG', x0 + M(12) + lebarJ, ty(tengah - 0.6));
      huruf(c, s, 500, 4.6); c.fillStyle = LILA; c.fillText(jenis === 'atas' ? 'RFID + QR CODE · ' + o.model : 'Daya 9V 1A · jangan cabut saat jam absen', x0 + M(12) + lebarJ, ty(tengah + 4.4));
      if (jenis === 'bawah') {
        var kx = o.kabel === 'KIRI' ? 14 : o.kabel === 'KANAN' ? w - 14 : w / 2 + 40;
        c.save(); c.setLineDash([M(1), M(0.7)]); c.strokeStyle = '#e0245e'; c.lineWidth = Math.max(1, M(0.25)); c.beginPath(); c.arc(tx(kx), ty(tengah), M(5), 0, Math.PI * 2); c.stroke(); c.restore();
        huruf(c, s, 700, 3.6); c.fillStyle = '#e0245e'; c.textAlign = 'center'; c.fillText('LUBANG KABEL', tx(kx), ty(tengah + 8.4)); ikon2(c, 'petir', tx(kx), ty(tengah), M(5), LILA, 1.8);
      } else ikonRfid(c, tx(w - 16), ty(tengah), M(16), LILA);
    } else {
      // kiri / kanan
      var t2 = h / 2;
      c.fillStyle = 'rgba(201,179,227,.25)'; c.beginPath(); c.arc(tx(16), ty(t2), M(9), 0, Math.PI * 2); c.fill();
      ikon2(c, jenis === 'kiri' ? 'kartu' : 'wifi', tx(16), ty(t2), M(10), '#fff', 1.8);
      huruf(c, s, 800, 9); c.fillStyle = '#fff'; c.textAlign = 'left'; teksSpasi(c, 'SIPRES', tx(30), ty(t2 + 0.6), M(0.5), 'kiri');
      huruf(c, s, 600, 4.4); c.fillStyle = LILA_MUDA; c.fillText(jenis === 'kiri' ? 'TEMPEL · MASUK · PULANG' : 'ONLINE & OFFLINE', tx(30), ty(t2 + 5.6));
    }
    c.textAlign = 'left';
  }
  var SISI = [['depan', 'Depan (tutup)'], ['belakang', 'Belakang'], ['atas', 'Atas'], ['bawah', 'Bawah'], ['kiri', 'Kiri'], ['kanan', 'Kanan']];
  function ukuranSisi(j, o) { return j === 'depan' || j === 'belakang' ? [o.P, o.L] : j === 'atas' || j === 'bawah' ? [o.P, o.T] : [o.L, o.T]; }
  /** PDF stiker bungkus: halaman 1 = lembar A3 semua sisi + tanda potong; halaman berikutnya = tiap sisi ukuran asli (+bleed). */
  function buatStikerBungkus(a, sppg, opsi) {
    var o = { P: opsi.P || 200, L: opsi.L || 100, T: opsi.T || 50, b: 2, model: String(a.nama || 'SIPRES-01').toUpperCase(), versi: a.versi || SIPRES.versi, pembuat: SIPRES.pembuat, sppg: sppg || {}, kabel: opsi.kabel || 'TENGAH', angka: !!opsi.angka };
    return Promise.all([siapHuruf(), muatGambar(sppg && sppg.logo_url)]).then(function (g) {
      o.logo = g[1];
      var halaman = [];
      // lembar A3 lanskap
      var sA = 9.84, AW = 420, AH = 297, cv = document.createElement('canvas'); cv.width = Math.round(AW * sA); cv.height = Math.round(AH * sA);
      var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
      // kolom 1: depan & belakang mendatar; kolom 2: sisi lain diputar 90° supaya muat satu lembar
      var pos = { depan: [8, 14, 0], belakang: [8, 14 + o.L + 16, 0] }, xk = 8 + o.P + 4 + 14;
      [['atas', 0], ['bawah', 1], ['kiri', 2], ['kanan', 2]].forEach(function (z, i) {
        var u0 = ukuranSisi(z[0], o), lebarR = u0[1] + 4;
        if (z[0] === 'kanan') pos.kanan = [pos.kiri[0], pos.kiri[1] + o.L + 4 + 16, 1];
        else { pos[z[0]] = [xk, 14, 1]; xk += lebarR + 14; }
      });
      SISI.forEach(function (z) {
        var u = ukuranSisi(z[0], o), p = pos[z[0]], oo = Object.assign({}, o, { s: sA });
        var pw = (u[0] + 4) * sA, ph = (u[1] + 4) * sA;
        if (!p[2]) {
          sisiKotak(c, z[0], p[0] * sA, p[1] * sA, oo);
          tandaPotong(c, (p[0] + o.b) * sA, (p[1] + o.b) * sA, u[0] * sA, u[1] * sA, sA, o.b);
          c.fillStyle = '#555'; huruf(c, sA, 600, 7); c.textAlign = 'left'; c.fillText(z[1] + ' · ' + u[0] + ' × ' + u[1] + ' mm', (p[0] + o.b) * sA, (p[1] - 2) * sA);
        } else {
          var t = document.createElement('canvas'); t.width = Math.round(pw); t.height = Math.round(ph);
          sisiKotak(t.getContext('2d'), z[0], 0, 0, oo);
          c.save(); c.translate(p[0] * sA + ph, p[1] * sA); c.rotate(Math.PI / 2); c.drawImage(t, 0, 0); c.restore(); t.width = 0;
          tandaPotong(c, (p[0] + o.b) * sA, (p[1] + o.b) * sA, u[1] * sA, u[0] * sA, sA, o.b);
          c.fillStyle = '#555'; huruf(c, sA, 600, 7); c.textAlign = 'left'; c.fillText(z[1], (p[0] + o.b) * sA, (p[1] - 2) * sA);
          huruf(c, sA, 500, 6); c.fillText(u[0] + '×' + u[1], (p[0] + o.b) * sA, (p[1] + u[0] + 4 + 4.5) * sA);
        }
      });
      huruf(c, sA, 500, 7); c.fillStyle = '#777'; c.fillText('Stiker bungkus ' + o.model + ' · vinyl putih doff + laminasi doff · garis merah putus-putus = dilubangi · sisi kanan lembar diputar 90° · bleed 2 mm', 8 * sA, (AH - 6) * sA);
      return jpegDari(cv, 0.9).then(function (j) { cv.width = 0; j.wmm = AW; j.hmm = AH; halaman.push(j); })
        .then(function () {
          return SISI.reduce(function (pr, z) {
            return pr.then(function () {
              var u = ukuranSisi(z[0], o), s1 = 11.82, k = document.createElement('canvas'); k.width = Math.round((u[0] + 4) * s1); k.height = Math.round((u[1] + 4) * s1);
              sisiKotak(k.getContext('2d'), z[0], 0, 0, Object.assign({}, o, { s: s1 }));
              return jpegDari(k, 0.92).then(function (j) { k.width = 0; j.wmm = u[0] + 4; j.hmm = u[1] + 4; halaman.push(j); });
            });
          }, Promise.resolve());
        }).then(function () { return pdfDari(halaman); });
    });
  }
  P.kartuAlat && (P.kartuAlat.buatStikerBungkus = buatStikerBungkus);
  function dialogStiker(a, sppg) {
    var u = {}; try { u = JSON.parse(localStorage.getItem('sppg.kotakAlat') || '{}'); } catch (e) {}
    var l = P.lembar({ judul: 'Stiker bungkus ' + a.nama, isi: '<p class="kecil mute">Enam sisi kotak (depan, belakang, atas, bawah, kiri, kanan) dalam satu PDF: lembar A3 siap potong + tiap sisi ukuran asli. Ukur bagian luar kotak dalam milimeter.</p>' +
      '<div class="baris"><label class="f" style="flex:1"><span>Panjang</span><input id="sk_p" inputmode="numeric" value="' + esc(u.P || 200) + '"></label><label class="f" style="flex:1"><span>Lebar</span><input id="sk_l" inputmode="numeric" value="' + esc(u.L || 100) + '"></label><label class="f" style="flex:1"><span>Tinggi</span><input id="sk_t" inputmode="numeric" value="' + esc(u.T || 50) + '"></label></div>' +
      A.pilihSelect('sk_k', 'Lubang kabel di sisi bawah', [['KIRI', 'Kiri'], ['TENGAH', 'Tengah-kanan'], ['KANAN', 'Kanan']], u.kabel || 'TENGAH') +
      A.pilihSelect('sk_a', 'Layar angka 4 digit (TM1637)', [['YA', 'Ada — tambah jendela 31 × 14 mm di bawah LCD'], ['TIDAK', 'Tidak dipasang']], u.angka === false ? 'TIDAK' : 'YA') +
      '<p class="kecil mute">Sisi depan berisi jendela layar 72 × 26 mm (kiri), jendela layar angka 31 × 14 mm di bawahnya (bila dipasang), dan lingkaran tempel kartu (kanan) — pasang modulnya tepat di belakang posisi itu.</p>', tombol: [
      { label: 'Batal', klik: function (x) { x.tutup(); } },
      { label: 'Unduh PDF', kelas: 'utama', klik: function (x, bt) {
        var o = { P: Number($('#sk_p', x.root).value), L: Number($('#sk_l', x.root).value), T: Number($('#sk_t', x.root).value), kabel: $('#sk_k', x.root).value, angka: $('#sk_a', x.root).value === 'YA' };
        if (!(o.P >= 150 && o.P <= 260 && o.L >= 80 && o.L <= 140 && o.T >= 30 && o.T <= 90)) return P.toast('Ukuran di luar jangkauan (panjang 150–260, lebar 80–140, tinggi 30–90 mm).', true);
        if (o.angka && o.L < 90) return P.toast('Untuk jendela layar angka, lebar kotak minimal 90 mm (atau pilih "Tidak dipasang").', true);
        try { localStorage.setItem('sppg.kotakAlat', JSON.stringify(o)); } catch (e) {}
        P.sibuk(bt, true);
        buatStikerBungkus(a, sppg, o).then(function (pdf) { P.sibuk(bt, false); x.tutup(); unduhPdf('Stiker bungkus ' + a.nama + '.pdf', pdf); }, function (e) { P.sibuk(bt, false); P.galat(e); });
      } }] });
  }

  // ---------- Pengaturan › Alat absen ----------
  var NAMA_PERINTAH = { BUNYI: 'uji bunyi', SINKRON: 'kirim antrean', RESTART: 'nyalakan ulang', PERBARUI: 'perbarui program' };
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
        '<div class="kartu"><div class="baris antara"><h2 style="margin:0">Alat SIPRES</h2>' + (ubah ? '<button class="btn utama" id="al_t">' + P.ikon('tambah') + ' Tambah alat</button>' : '') + '</div>' +
        '<p class="kecil mute">Alat ESP32 + RC522 sesuai Panduan Alat Absen. Setiap alat punya ID dan kunci sendiri; kunci hanya ditampilkan sekali saat dibuat.</p>' +
        (d.alat.length ? d.alat.map(function (a) {
          return '<div class="kp-alat"><div><b>' + esc(a.nama) + '</b>' + (a.status !== 'AKTIF' ? ' ' + A.lencana('Nonaktif', '') : a.online ? ' ' + A.lencana('Tersambung', 'hijau') : ' ' + A.lencana(a.terakhir ? 'Tidak tersambung' : 'Belum pernah tersambung', 'merah')) + (a.mode ? ' ' + A.lencana('Mode daftar', 'biru') : '') +
            (a.perintah ? ' ' + A.lencana('Menunggu: ' + (NAMA_PERINTAH[a.perintah] || a.perintah), 'kuning') : '') +
            '<div class="kecil mute">' + esc([a.id, a.lokasi, a.terakhir && 'terakhir ' + a.terakhir.slice(5), a.versi && 'program ' + a.versi, a.antrean && a.antrean + ' antrean offline', !a.adaKunci && 'belum punya kunci'].filter(Boolean).join(' · ')) + '</div>' +
            (a.rssi !== null && a.rssi !== undefined ? '<div class="kp-sehat">' + sehatAlat(a) + '</div>' : '') + '</div>' +
            (ubah ? '<div class="baris">' + (a.status === 'AKTIF' && a.adaKunci ? '<button class="btn kecil" data-perintah="' + esc(a.id) + '">Perintah</button>' : '') + '<button class="btn kecil" data-stiker="' + esc(a.id) + '">Stiker bungkus</button><button class="btn kecil" data-label="' + esc(a.id) + '">Label alat</button><button class="btn kecil" data-kunci="' + esc(a.id) + '">' + (a.adaKunci ? 'Kunci baru' : 'Buat kunci') + '</button><button class="btn kecil" data-ubah="' + esc(a.id) + '">Ubah</button></div>' : '') + '</div>';
        }).join('') : P.kosong('Belum ada alat', 'Tambahkan alat, lalu buat kunci dan unduh programnya.')) + '</div>' +
        (ubah ? '<div class="kartu" style="margin-top:14px"><h2>Pembaruan program lewat Wi-Fi</h2>' +
          '<p class="kecil mute">Setelah alat memakai program 1.2 (pasang sekali lewat kabel USB), versi berikutnya cukup diunggah di sini lalu dikirim ke alat tanpa membuka kotak. Bila pembaruan gagal, alat tetap memakai program lama.</p>' +
          (d.program ? '<dl class="ts-dl"><dt>Program siap kirim</dt><dd>versi ' + esc(d.program.versi) + ' · ' + Math.round(d.program.ukuran / 1024) + ' KB</dd><dt>Diunggah</dt><dd>' + esc(String(d.program.waktu || '').slice(0, 16)) + '</dd></dl>' : '<p class="kecil">Belum ada program yang diunggah.</p>') +
          '<ol class="kecil" style="padding-left:18px;margin:8px 0">' +
            '<li>Unduh <b>Program umum</b> (tanpa ID & kunci alat, tanpa Wi-Fi).</li>' +
            '<li>Di Arduino IDE: buka file itu › <b>Sketch › Export Compiled Binary</b>. Ambil file <code>.bin</code> (bukan yang berakhiran bootloader/partitions/merged).</li>' +
            '<li>Unggah di sini, lalu buka <b>Perintah › Perbarui program</b> di tiap alat.</li></ol>' +
          '<div class="baris"><button class="btn" id="al_umum">Unduh program umum (.ino)</button><button class="btn utama" id="al_bin">Unggah program (.bin)</button></div></div>' : '') +
        '<div class="kartu" style="margin-top:14px"><h2>Aturan absen kartu</h2>' +
          A.pilihSelect('al_aktif', 'Absen dengan kartu RFID', [['TIDAK', 'Belum aktif (alat hanya untuk memasangkan kartu)'], ['YA', 'Aktif']], v('RFID_AKTIF')) +
          '<label class="f"><span>' + esc(n.ABSEN_JEDA_GANDA_MENIT.keterangan) + '</span><input id="al_jeda" inputmode="numeric" value="' + esc(v('ABSEN_JEDA_GANDA_MENIT')) + '"></label>' +
          '<label class="f"><span>' + esc(n.RFID_OFFLINE_MAKS_JAM.keterangan) + '</span><input id="al_off" inputmode="numeric" value="' + esc(v('RFID_OFFLINE_MAKS_JAM')) + '"></label>' +
          '<label class="f"><span>' + esc(n.RFID_ALAT_MATI_MENIT.keterangan) + '</span><input id="al_mati" inputmode="numeric" value="' + esc(v('RFID_ALAT_MATI_MENIT')) + '"></label>' +
          '<p class="kecil mute">Ketiga cara absen (aplikasi, pindai QR, kartu RFID) memakai jadwal dan aturan yang sama di Pengaturan › Profil SPPG › Aturan kerja.</p>' +
          (ubah ? '<div class="baris" style="justify-content:flex-end"><button class="btn utama" id="al_s">Simpan</button></div>' : '') + '</div>';
      if (!ubah) $$('input,select', w).forEach(function (s) { s.disabled = true; });
      function simpanAlat(a) {
        P.lembar({ judul: a ? 'Ubah alat' : 'Tambah alat', isi: P.fInput('al_n', 'Nama alat (model)', a ? a.nama : 'SIPRES-' + ('0' + (d.alat.length + 1)).slice(-2), { wajib: 1, ket: 'Generasi berikutnya: SIPRES-02, SIPRES-03, dan seterusnya.' }) + P.fInput('al_l', 'Lokasi', a ? a.lokasi : 'Pos keamanan') +
          (a ? A.pilihSelect('al_st', 'Status', [['AKTIF', 'Aktif'], ['NONAKTIF', 'Nonaktif']], a.status) : ''), tombol: [
          { label: 'Batal', klik: function (l) { l.tutup(); } },
          { label: 'Simpan', kelas: 'utama', klik: function (l, b) { P.sibuk(b, true); P.api('alatAbsen', { aksi: 'simpan', id: a ? a.id : '', nama: $('#f_al_n', l.root).value, lokasi: $('#f_al_l', l.root).value, status: a ? $('#al_st', l.root).value : 'AKTIF' }).then(function (h) { l.tutup(); if (!a) buatKunci(h.id, $('#f_al_n', l.root).value); else P.PENGATURAN.alat[1](w, ubah); }, function (e) { P.sibuk(b, false); P.galat(e); }); } }] });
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
              fetch('firmware/alat-absen-rfid.ino?v=' + (window.PORTAL_VERSI || Date.now())).then(function (q) { if (!q.ok) throw new Error('Program alat tidak ditemukan.'); return q.text(); }).then(function (t) {
                var c = function (s) { return String(s || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"'); };
                var wn = $('#f_wf_n', x.root).value.trim(), wp = $('#f_wf_p', x.root).value;
                t = t.replace('ISI_ID_ALAT', h.id).replace('ISI_KUNCI_ALAT', h.kunci).replace('ISI_ALAMAT_API', api).replace(/"SIPRES-01"/, '"' + c(String(nama).toUpperCase().slice(0, 20)) + '"');
                if (wn) t = t.replace('"NAMA_WIFI_DAPUR"', '"' + c(wn) + '"').replace('"KATA_SANDI_WIFI"', '"' + c(wp) + '"');
                A.unduhBlob('alat-absen-rfid.ino', new Blob([t], { type: 'text/plain' })); P.sibuk(b, false);
              }).catch(function (e) { P.sibuk(b, false); P.galat(e); });
            } }] });
        }, P.galat);
      }
      function ambilProgram() { return fetch('firmware/alat-absen-rfid.ino?v=' + (window.PORTAL_VERSI || Date.now())).then(function (q) { if (!q.ok) throw new Error('Program alat tidak ditemukan.'); return q.text(); }); }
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
      $$('[data-perintah]', w).forEach(function (b) { b.onclick = function () {
        var a = d.alat.filter(function (x) { return x.id === b.dataset.perintah; })[0];
        var bisaPerbarui = d.program && d.program.versi !== a.versi;
        var pil = [['BUNYI', 'Uji bunyi & layar', 'Alat berbunyi 1×, 2×, 3× dan menampilkan In/Out/Err — untuk memastikan alat yang benar.'],
          ['SINKRON', 'Kirim antrean offline sekarang', 'Absen yang tersimpan di alat langsung dikirim.'],
          ['RESTART', 'Nyalakan ulang', 'Alat menyala ulang (±10 detik). Absen yang tersimpan tidak hilang.'],
          ['PERBARUI', 'Perbarui program' + (d.program ? ' ke ' + d.program.versi : ''), !d.program ? 'Unggah program dulu di bagian Pembaruan program.' : !bisaPerbarui ? 'Alat sudah memakai versi ini.' : 'Alat mengunduh program lewat Wi-Fi (±1–3 menit), lalu menyala ulang. Jangan cabut daya selama layar menampilkan MEMPERBARUI.']];
        var l = P.lembar({ judul: 'Perintah ke ' + a.nama, isi: '<p class="kecil mute">Perintah diambil alat saat melapor ke Portal (paling lama ±30 detik bila alat tersambung).</p>' +
          pil.map(function (p) { var mati = p[0] === 'PERBARUI' && !bisaPerbarui; return '<button class="kp-perintah" data-p="' + p[0] + '"' + (mati ? ' disabled' : '') + '><b>' + esc(p[1]) + '</b><span>' + esc(p[2]) + '</span></button>'; }).join(''),
          tombol: [{ label: 'Tutup', klik: function (x) { x.tutup(); } }] });
        $$('[data-p]', l.root).forEach(function (tb) { tb.onclick = function () {
          var kirimP = function () { tb.disabled = true; P.api('alatAbsen', { aksi: 'perintah', id: a.id, perintah: tb.dataset.p }).then(function () { l.tutup(); P.toast('Perintah dikirim. Alat menjalankannya saat melapor berikutnya.'); P.PENGATURAN.alat[1](w, ubah); }, function (e) { tb.disabled = false; P.galat(e); }); };
          if (tb.dataset.p === 'PERBARUI') P.konfirmasi('Perbarui program ' + a.nama + '?', 'Lakukan di luar jam absen. Selama ±1–3 menit alat tidak bisa dipakai absen; petugas bisa pindai QR.', 'Perbarui').then(function (y) { if (y) kirimP(); });
          else kirimP();
        }; });
      }; });
      var bt = $('#al_t'); if (bt) bt.onclick = function () { simpanAlat(null); };
      $$('[data-kunci]', w).forEach(function (b) { b.onclick = function () { var a = d.alat.filter(function (x) { return x.id === b.dataset.kunci; })[0]; P.konfirmasi('Buat kunci baru?', 'Kunci lama langsung tidak berlaku; program alat harus diisi kunci baru.', 'Buat').then(function (y) { if (y) buatKunci(a.id, a.nama); }); }; });
      $$('[data-stiker]', w).forEach(function (b) { b.onclick = function () { dialogStiker(d.alat.filter(function (x) { return x.id === b.dataset.stiker; })[0], x[1].profil); }; });
      $$('[data-label]', w).forEach(function (b) { b.onclick = function () { var a = d.alat.filter(function (x) { return x.id === b.dataset.label; })[0]; P.sibuk(b, true); buatLabelAlat(a).then(function (pdf) { P.sibuk(b, false); unduhPdf('Label ' + a.nama + '.pdf', pdf); }, function (e) { P.sibuk(b, false); P.galat(e); }); }; });
      $$('[data-ubah]', w).forEach(function (b) { b.onclick = function () { simpanAlat(d.alat.filter(function (x) { return x.id === b.dataset.ubah; })[0]); }; });
      var bs = $('#al_s'); if (bs) bs.onclick = function () {
        P.sibuk(bs, true);
        P.api('pengaturanSimpan', { nilai: { RFID_AKTIF: $('#al_aktif').value, ABSEN_JEDA_GANDA_MENIT: $('#al_jeda').value, RFID_OFFLINE_MAKS_JAM: $('#al_off').value, RFID_ALAT_MATI_MENIT: $('#al_mati').value } })
          .then(function () { P.sibuk(bs, false); P.toast('Aturan absen kartu tersimpan.'); }, function (e) { P.sibuk(bs, false); P.galat(e); });
      };
    }, function (e) { P.gagalMuat(w, e, function () { P.PENGATURAN.alat[1](w, ubah); }); });
  }, function () { var s = P.S.sesi || {}; return s.admin || (P.hak('KEHADIRAN').cakupan === 'SEMUA' && P.bolehUbah('KEHADIRAN')); }];

  P.kartuAlat = { gambarSisi: gambarSisi, siapkan: siapkan, pdfDari: pdfDari, buatFileCetak: buatFileCetak, buatPoster: buatPoster, buatLabelAlat: buatLabelAlat };
})(window.Portal);
