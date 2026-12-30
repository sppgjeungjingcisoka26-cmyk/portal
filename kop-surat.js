/* Portal SPPG — Kop surat dinamis. Fungsi kopSurat sama persis dengan kopSurat_ di server/Code.gs (diuji identik).
 * Semua identitas datang dari Pengaturan › Profil SPPG; tampilan dari Pengaturan › Kop surat. Tidak ada identitas tertulis di sini. */
(function (P) {
  'use strict';
  // <KOP-SURAT>
  var KOP_BAWAAN = { aktif: true, logoBgn: true, logoSppg: true, logoYayasan: false, posisi: 'kiri-kanan', ukuranLogo: 24, ukuranJudul: 15, ukuranNama: 13,
    ukuranYayasan: 11, ukuranAlamat: 9, inggris: true, warna: '#0b1f4d', warnaTeks: '#111111', garis: 'tebal-tipis', tebalGaris: 1.5, jarakAtas: 0, jarakBawah: 5, huruf: 'Arial' };
  /** Membersihkan setelan kop: nilai di luar batas kembali ke bawaan. */
  function kopRapikan(s) {
    s = s || {}; var o = {}, B = KOP_BAWAAN;
    var angka = function (v, min, maks, b) { v = Number(v); return isNaN(v) ? b : Math.max(min, Math.min(maks, Math.round(v * 10) / 10)); };
    var warna = function (v, b) { return /^#[0-9a-fA-F]{6}$/.test(String(v || '')) ? String(v) : b; };
    var bool = function (v, b) { return v === undefined ? b : v === true || v === 'YA' || v === 'true'; };
    o.aktif = bool(s.aktif, B.aktif); o.logoBgn = bool(s.logoBgn, B.logoBgn); o.logoSppg = bool(s.logoSppg, B.logoSppg); o.logoYayasan = bool(s.logoYayasan, B.logoYayasan); o.inggris = bool(s.inggris, B.inggris);
    o.posisi = ['kiri-kanan', 'kiri', 'tengah'].indexOf(s.posisi) >= 0 ? s.posisi : B.posisi;
    o.ukuranLogo = angka(s.ukuranLogo, 14, 36, B.ukuranLogo); o.ukuranJudul = angka(s.ukuranJudul, 10, 22, B.ukuranJudul); o.ukuranNama = angka(s.ukuranNama, 9, 20, B.ukuranNama);
    o.ukuranYayasan = angka(s.ukuranYayasan, 8, 16, B.ukuranYayasan); o.ukuranAlamat = angka(s.ukuranAlamat, 7, 12, B.ukuranAlamat);
    o.warna = warna(s.warna, B.warna); o.warnaTeks = warna(s.warnaTeks, B.warnaTeks);
    o.garis = ['tebal-tipis', 'ganda', 'tunggal', 'tidak'].indexOf(s.garis) >= 0 ? s.garis : B.garis;
    o.tebalGaris = angka(s.tebalGaris, 0.5, 3, B.tebalGaris); o.jarakAtas = angka(s.jarakAtas, 0, 15, B.jarakAtas); o.jarakBawah = angka(s.jarakBawah, 0, 15, B.jarakBawah);
    o.huruf = ['Arial', 'Times New Roman', 'Calibri', 'Tahoma'].indexOf(s.huruf) >= 0 ? s.huruf : B.huruf;
    return o;
  }
  /** Alamat lengkap dari kolom profil tanpa mengulang bagian yang sudah tertulis di kolom Alamat. */
  function kopAlamat(p) {
    var a = String(p.alamat || '').replace(/\s+/g, ' ').trim(), kecil = a.toLowerCase(), bag = [];
    if (a) bag.push(a.replace(/[,.\s]+$/, ''));
    var tambah = function (v, awalan) { v = String(v || '').trim(); if (!v) return; var inti = v.replace(/^(desa|kelurahan|kecamatan|kabupaten|kota|provinsi)\s+/i, ''); if (kecil.indexOf(inti.toLowerCase()) >= 0) return; bag.push(/^(desa|kelurahan|kecamatan|kabupaten|kota|provinsi)\s/i.test(v) ? v : awalan + v); };
    tambah(p.desa, 'Desa '); tambah(p.kecamatan, 'Kecamatan '); tambah(p.kabupaten, ''); tambah(p.provinsi, 'Provinsi ');
    var hasil = bag.join(', ');
    if (p.kode_pos && hasil.indexOf(String(p.kode_pos)) < 0) hasil += ' ' + p.kode_pos;
    return hasil;
  }
  /** HTML kop surat (gaya sebaris, mm/pt, tabel) agar sama di layar, PDF, PNG, dan Word. p = profil SPPG, s = setelan, logoBgn = data URL. */
  function kopSurat(p, s, logoBgn) {
    p = p || {}; s = kopRapikan(s);
    var e = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var img = function (src, alt) { return src ? '<img src="' + e(src) + '" alt="' + e(alt) + '" width="' + Math.round(s.ukuranLogo * 3.78) + '" height="' + Math.round(s.ukuranLogo * 3.78) + '" style="width:' + s.ukuranLogo + 'mm;height:' + s.ukuranLogo + 'mm;object-fit:contain;display:inline-block;vertical-align:middle">' : ''; };
    var kiri = [], kanan = [];
    if (s.logoBgn && logoBgn) kiri.push(img(logoBgn, 'Logo Badan Gizi Nasional'));
    if (s.logoSppg && p.logo_url) (s.posisi === 'kiri-kanan' ? kanan : kiri).push(img(p.logo_url, 'Logo ' + (p.nama || 'SPPG')));
    if (s.logoYayasan && p.logo_yayasan_url) (s.posisi === 'kiri-kanan' ? kanan : kiri).push(img(p.logo_yayasan_url, 'Logo ' + (p.yayasan || 'yayasan')));
    var kontak = [p.telepon ? 'Telp. ' + String(p.telepon).replace(/^62/, '0') : '', p.email ? 'Email: ' + p.email : ''].filter(Boolean).join(' · ');
    var rata = s.posisi === 'kiri' ? 'left' : 'center';
    var teks = '<div style="font-family:' + s.huruf + ',Arial,sans-serif;color:' + s.warnaTeks + ';text-align:' + rata + ';line-height:1.25">' +
      '<div style="font-size:' + s.ukuranJudul + 'pt;font-weight:bold;letter-spacing:0.5pt;color:' + s.warna + '">BADAN GIZI NASIONAL</div>' +
      (s.inggris ? '<div style="font-size:' + Math.max(7, Math.round(s.ukuranJudul * 0.55 * 10) / 10) + 'pt;font-style:italic;letter-spacing:1pt;color:' + s.warna + '">NATIONAL NUTRITION AGENCY</div>' : '') +
      '<div style="font-size:' + s.ukuranNama + 'pt;font-weight:bold;margin-top:1mm;color:' + s.warna + '">' + e(String(p.nama || '').toUpperCase()) + '</div>' +
      (p.yayasan ? '<div style="font-size:' + s.ukuranYayasan + 'pt;font-weight:bold">' + e(p.yayasan) + '</div>' : '') +
      '<div style="font-size:' + s.ukuranAlamat + 'pt;margin-top:0.8mm">' + e(kopAlamat(p)) + '</div>' +
      (kontak ? '<div style="font-size:' + s.ukuranAlamat + 'pt">' + e(kontak) + '</div>' : '') + '</div>';
    var lebarLogo = (s.ukuranLogo + 4) + 'mm', tbl = '<table role="presentation" style="width:100%;border-collapse:collapse;margin-top:' + s.jarakAtas + 'mm"><tr>';
    if (s.posisi === 'tengah') tbl += '<td style="text-align:center;padding:0 0 2mm">' + kiri.concat(kanan).join('&nbsp;&nbsp;') + '</td></tr><tr><td style="padding:0">' + teks + '</td>';
    else if (s.posisi === 'kiri') tbl += (kiri.length ? '<td style="width:' + (kiri.length * (s.ukuranLogo + 3) + 2) + 'mm;vertical-align:middle;padding:0 3mm 0 0;white-space:nowrap">' + kiri.join('&nbsp;') + '</td>' : '') + '<td style="vertical-align:middle;padding:0">' + teks + '</td>';
    else tbl += '<td style="width:' + lebarLogo + ';vertical-align:middle;padding:0;text-align:left;white-space:nowrap">' + kiri.join('&nbsp;') + '</td><td style="vertical-align:middle;padding:0 2mm">' + teks + '</td><td style="width:' + (kanan.length > 1 ? (s.ukuranLogo * 2 + 6) + 'mm' : lebarLogo) + ';vertical-align:middle;padding:0;text-align:right;white-space:nowrap">' + kanan.join('&nbsp;') + '</td>';
    tbl += '</tr></table>';
    var t = s.tebalGaris, w = s.warna, garis = s.garis === 'tidak' ? '' :
      s.garis === 'tunggal' ? '<div style="border-top:' + t + 'pt solid ' + w + ';margin-top:2mm"></div>' :
      s.garis === 'ganda' ? '<div style="border-top:' + t + 'pt solid ' + w + ';margin-top:2mm;height:' + (t * 1.2) + 'pt;border-bottom:' + t + 'pt solid ' + w + '"></div>' :
      '<div style="border-top:' + (t * 2) + 'pt solid ' + w + ';margin-top:2mm;height:' + Math.max(1.5, t) + 'pt;border-bottom:' + Math.max(0.5, t / 2) + 'pt solid ' + w + '"></div>';
    return '<div class="kop-surat" style="margin-bottom:' + s.jarakBawah + 'mm">' + tbl + garis + '</div>';
  }
  /** Data identitas yang wajib ada agar kop lengkap. */
  function kopKurang(p) {
    return [['nama', 'Nama SPPG'], ['yayasan', 'Nama yayasan'], ['alamat', 'Alamat'], ['kabupaten', 'Kabupaten/kota'], ['provinsi', 'Provinsi']].filter(function (x) { return !String((p || {})[x[0]] || '').trim(); }).map(function (x) { return x[1]; });
  }
  // </KOP-SURAT>
  P.kop = { KOP_BAWAAN: KOP_BAWAAN, kopRapikan: kopRapikan, kopAlamat: kopAlamat, kopSurat: kopSurat, kopKurang: kopKurang };
})(window.Portal);

/* ---------- Layar Pengaturan › Kop surat, unduh PNG, cetak, dan Word ---------- */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat, K = P.kop;

  // ---------- Word (.docx asli: paragraf, tabel, gambar) — tanpa pustaka luar ----------
  var CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(d) { var c = 0xFFFFFFFF; for (var i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  /** ZIP tanpa kompresi (cukup untuk .docx). berkas = [{nama, data: Uint8Array}] */
  function zip(berkas) {
    var enc = new TextEncoder(), bag = [], pusat = [], ofs = 0;
    var u16 = function (v) { return [v & 255, (v >>> 8) & 255]; }, u32 = function (v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; };
    berkas.forEach(function (f) {
      var nm = enc.encode(f.nama), c = crc32(f.data), n = f.data.length;
      var lokal = [].concat([0x50, 0x4b, 3, 4], u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(n), u32(n), u16(nm.length), u16(0));
      bag.push(new Uint8Array(lokal), nm, f.data);
      pusat.push(new Uint8Array([].concat([0x50, 0x4b, 1, 2], u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(n), u32(n), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(ofs))), nm);
      ofs += lokal.length + nm.length + n;
    });
    var besarPusat = pusat.reduce(function (s, x) { return s + x.length; }, 0);
    bag = bag.concat(pusat, [new Uint8Array([].concat([0x50, 0x4b, 5, 6], u16(0), u16(0), u16(berkas.length), u16(berkas.length), u32(besarPusat), u32(ofs), u16(0)))]);
    return new Blob(bag, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  function ukuranGambar(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok({ w: i.naturalWidth || 1, h: i.naturalHeight || 1 }); }; i.onerror = function () { ok({ w: 1, h: 1 }); }; i.src = src; }); }
  function b64ke(data) { var s = atob(data), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }

  /** Membuat .docx dari bahan server (identitas, setelan kop, isi, penanda tangan). */
  A.unduhDocx = function (m) {
    var s = K.kopRapikan(m.setelan), p = m.profil || {}, d = m.dokumen || {}, gambar = [], tunggu = [];
    var x = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var hex = function (c) { return String(c || '#000000').replace('#', '').toUpperCase(); };
    var huruf = s.huruf;
    var run = function (t, o) {
      o = o || {};
      return '<w:r><w:rPr><w:rFonts w:ascii="' + huruf + '" w:hAnsi="' + huruf + '" w:cs="' + huruf + '"/>' + (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + (o.u ? '<w:u w:val="single"/>' : '') +
        (o.warna ? '<w:color w:val="' + hex(o.warna) + '"/>' : '') + (o.spasi ? '<w:spacing w:val="' + o.spasi + '"/>' : '') + '<w:sz w:val="' + Math.round((o.pt || 11) * 2) + '"/></w:rPr><w:t xml:space="preserve">' + x(t) + '</w:t></w:r>';
    };
    var para = function (isi, o) {
      o = o || {};
      return '<w:p><w:pPr><w:spacing w:before="' + (o.sebelum || 0) + '" w:after="' + (o.sesudah || 0) + '" w:line="' + (o.baris || 240) + '" w:lineRule="auto"/>' + (o.rata ? '<w:jc w:val="' + o.rata + '"/>' : '') + (o.bdr || '') + '</w:pPr>' + isi + '</w:p>';
    };
    // gambar: id diisi setelah ukuran asli terbaca
    var gbr = function (src, lebarMm, tinggiMm) {
      if (!src || !/^data:image\/(png|jpeg);base64,/.test(src)) return '';
      var g = { id: gambar.length + 1, src: src, jenis: /jpeg/.test(src) ? 'jpeg' : 'png', lebar: lebarMm, tinggi: tinggiMm };
      gambar.push(g); tunggu.push(ukuranGambar(src).then(function (u) { g.u = u; }));
      return '{{GBR' + g.id + '}}';
    };
    var tblTanpaGaris = '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>';
    var twip = function (mm) { return Math.round(mm * 56.7); }, lebarIsi = 174;
    var sel = function (lebarMm, isi, o) { o = o || {}; return '<w:tc><w:tcPr><w:tcW w:w="' + twip(lebarMm) + '" w:type="dxa"/><w:vAlign w:val="' + (o.vAlign || 'center') + '"/></w:tcPr>' + (isi || '<w:p/>') + '</w:tc>'; };
    // ----- kop -----
    var kop = '';
    if (s.aktif) {
      var kiri = [], kanan = [];
      if (s.logoBgn && m.logoBgn) kiri.push(gbr(m.logoBgn, s.ukuranLogo, s.ukuranLogo));
      if (s.logoSppg && p.logo_url) (s.posisi === 'kiri-kanan' ? kanan : kiri).push(gbr(p.logo_url, s.ukuranLogo, s.ukuranLogo));
      if (s.logoYayasan && p.logo_yayasan_url) (s.posisi === 'kiri-kanan' ? kanan : kiri).push(gbr(p.logo_yayasan_url, s.ukuranLogo, s.ukuranLogo));
      var rata = s.posisi === 'kiri' ? 'left' : 'center';
      var kontak = [p.telepon ? 'Telp. ' + String(p.telepon).replace(/^62/, '0') : '', p.email ? 'Email: ' + p.email : ''].filter(Boolean).join(' · ');
      var teks = para(run('BADAN GIZI NASIONAL', { b: 1, pt: s.ukuranJudul, warna: s.warna, spasi: 10 }), { rata: rata }) +
        (s.inggris ? para(run('NATIONAL NUTRITION AGENCY', { i: 1, pt: Math.max(7, Math.round(s.ukuranJudul * 0.55 * 10) / 10), warna: s.warna, spasi: 20 }), { rata: rata }) : '') +
        para(run(String(p.nama || '').toUpperCase(), { b: 1, pt: s.ukuranNama, warna: s.warna }), { rata: rata, sebelum: 40 }) +
        (p.yayasan ? para(run(p.yayasan, { b: 1, pt: s.ukuranYayasan, warna: s.warnaTeks }), { rata: rata }) : '') +
        para(run(K.kopAlamat(p), { pt: s.ukuranAlamat, warna: s.warnaTeks }), { rata: rata, sebelum: 30 }) +
        (kontak ? para(run(kontak, { pt: s.ukuranAlamat, warna: s.warnaTeks }), { rata: rata }) : '');
      var logoP = function (arr, r) { return arr.length ? para(arr.join('<w:r><w:t xml:space="preserve">  </w:t></w:r>'), { rata: r }) : '<w:p/>'; };
      var baris;
      if (s.posisi === 'tengah') baris = '<w:tr>' + sel(lebarIsi, logoP(kiri.concat(kanan), 'center')) + '</w:tr><w:tr>' + sel(lebarIsi, teks) + '</w:tr>';
      else if (s.posisi === 'kiri') { var lk = kiri.length ? kiri.length * (s.ukuranLogo + 3) + 2 : 0; baris = '<w:tr>' + (lk ? sel(lk, logoP(kiri, 'left')) : '') + sel(lebarIsi - lk, teks) + '</w:tr>'; }
      else { var ll = s.ukuranLogo + 4, lr = kanan.length > 1 ? s.ukuranLogo * 2 + 6 : ll; baris = '<w:tr>' + sel(ll, logoP(kiri, 'left')) + sel(lebarIsi - ll - lr, teks) + sel(lr, logoP(kanan, 'right')) + '</w:tr>'; }
      kop = '<w:tbl><w:tblPr><w:tblW w:w="' + twip(lebarIsi) + '" w:type="dxa"/><w:tblLayout w:type="fixed"/>' + tblTanpaGaris + '<w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr>' + baris + '</w:tbl>';
      var jenisGaris = { 'tebal-tipis': 'thickThinSmallGap', ganda: 'double', tunggal: 'single' }[s.garis];
      kop += para('', { sesudah: twip(s.jarakBawah), bdr: jenisGaris ? '<w:pBdr><w:bottom w:val="' + jenisGaris + '" w:sz="' + Math.min(96, Math.round(s.tebalGaris * (s.garis === 'tebal-tipis' ? 16 : 8))) + '" w:space="1" w:color="' + hex(s.warna) + '"/></w:pBdr>' : '' });
    } else {
      kop = para(run(p.nama, { b: 1, pt: 14 }), { rata: 'center' }) + para(run(K.kopAlamat(p), { pt: 9 }), { rata: 'center', sesudah: 200 });
    }
    // ----- isi -----
    var judulBaris = String(d.judul || '').split('\n'), banyak = judulBaris.length > 1;
    var tebalRun = function (t) { return String(t || '').split('**').map(function (y, i) { return y ? run(y, { pt: 11, b: i % 2 }) : ''; }).join('') || run('', { pt: 11 }); };
    var blokIsi = (A.uraiIsi ? A.uraiIsi(d.isi) : String(d.isi || '').split('\n').map(function (l) { return { jenis: 'p', teks: l }; })).map(function (bk) {
      if (bk.jenis === 'grid') { var nk = Math.max.apply(null, bk.baris.map(function (r) { return r.length; })), lb = Math.floor(lebarIsi / nk), garis = '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="444444"/><w:left w:val="single" w:sz="4" w:color="444444"/><w:bottom w:val="single" w:sz="4" w:color="444444"/><w:right w:val="single" w:sz="4" w:color="444444"/><w:insideH w:val="single" w:sz="4" w:color="444444"/><w:insideV w:val="single" w:sz="4" w:color="444444"/></w:tblBorders>';
        return '<w:tbl><w:tblPr><w:tblW w:w="' + twip(lebarIsi) + '" w:type="dxa"/>' + garis + '</w:tblPr>' + bk.baris.map(function (r, i) { return '<w:tr>' + r.map(function (s) { return sel(lb, para(i ? tebalRun(s) : run(String(s).replace(/\*\*/g, ''), { pt: 10, b: 1 }), {})); }).join('') + '</w:tr>'; }).join('') + '</w:tbl>' + para('', { sesudah: 60 }); }
      if (bk.jenis === 'tabel') return '<w:tbl><w:tblPr><w:tblW w:w="' + twip(lebarIsi) + '" w:type="dxa"/><w:tblLayout w:type="fixed"/>' + tblTanpaGaris + '<w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
        bk.baris.map(function (r) { return '<w:tr>' + sel(32, para(tebalRun(r.label), { baris: 300 }), { vAlign: 'top' }) + sel(5, para(run(':', { pt: 11 }), { baris: 300 }), { vAlign: 'top' }) + sel(lebarIsi - 37, para(tebalRun(r.nilai), { baris: 300 }), { vAlign: 'top' }) + '</w:tr>'; }).join('') + '</w:tbl>' + para('', { sesudah: 60 });
      if (bk.jenis === 'no') return '<w:p><w:pPr><w:spacing w:before="0" w:after="60" w:line="300" w:lineRule="auto"/><w:ind w:left="397" w:hanging="397"/><w:jc w:val="both"/></w:pPr>' + run(bk.no + '.\t', { pt: 11 }) + tebalRun(bk.teks) + '</w:p>';
      if (bk.jenis === 'jeda') return para('', { sesudah: 60 });
      return para(tebalRun(bk.teks), { sesudah: 60, baris: 300, rata: 'both' });
    }).join('');
    var isi = judulBaris.map(function (j, i) { return para(run(j, { b: 1, pt: i ? 11.5 : 13, u: banyak && !i }), { rata: 'center', sebelum: i ? 0 : 120 }); }).join('') + (d.nomor ? para(run('Nomor: ' + d.nomor, { pt: 11 }), { rata: 'center', sesudah: 200 }) : '') +
      (d.tujuan ? para(run('Kepada Yth. ' + d.tujuan, { pt: 11 }), { sesudah: 120 }) : '') + (d.perihal && d.jenis === 'SURAT_KELUAR' ? para(run('Perihal: ' + d.perihal, { pt: 11 }), { sesudah: 120 }) : '') +
      blokIsi +
      para(run((m.kota ? m.kota.trim() + ', ' : '') + (d.tanggal_panjang || ''), { pt: 11 }), { rata: 'right', sebelum: 240, sesudah: 120 });
    var ph = m.pihak || [];
    if (ph.length) {
      var lb = lebarIsi / ph.length;
      isi += '<w:tbl><w:tblPr><w:tblW w:w="' + twip(lebarIsi) + '" w:type="dxa"/><w:tblLayout w:type="fixed"/>' + tblTanpaGaris + '</w:tblPr><w:tr>' + ph.map(function (q) {
        return sel(lb, para(run(q.sebagai, { pt: 10.5 }), { rata: 'center' }) + para(q.gambar ? gbr(q.gambar, 0, 20) : q.kode === 'PIHAK_KEDUA' ? run('Meterai Rp10.000', { pt: 8, warna: '#888888' }) + '<w:r><w:br/></w:r>' + run(' ', { pt: 18 }) : run(' ', { pt: 30 }), { rata: 'center', sebelum: 60, sesudah: 60 }) +
          para(run(q.nama || '……………………', { b: 1, u: 1, pt: 11 }), { rata: 'center' }) + (q.jabatan ? para(run(q.jabatan, { pt: 9.5 }), { rata: 'center' }) : '') +
          (q.waktu && (m.tampil || {}).ketTtd ? para(run((q.cara === 'BASAH' ? 'Tanda tangan basah, dicatat ' : 'Ditandatangani digital ') + q.waktu, { pt: 8, warna: '#555555' }), { rata: 'center' }) : ''), { vAlign: 'top' });
      }).join('') + '</w:tr></w:tbl>';
    }
    var tv = m.tampil || { verif: 'KODE' };
    if (d.kode && tv.verif !== 'TIDAK') isi += para(run(tv.verif === 'QR' && tv.tautan ? 'Periksa keaslian: ' + tv.tautan : 'Kode verifikasi: ' + d.kode + (tv.tautan && tv.verif === 'KEDUANYA' ? ' · ' + tv.tautan : ''), { pt: 8, warna: '#555555' }), { sebelum: 360 });
    return Promise.all(tunggu).then(function () {
      var xml = kop + isi;
      gambar.forEach(function (g) {
        var lebar = g.lebar, tinggi = g.tinggi;
        if (!lebar) lebar = tinggi * g.u.w / g.u.h; else if (!tinggi) tinggi = lebar * g.u.h / g.u.w;
        else { var r = Math.min(lebar / g.u.w, tinggi / g.u.h); lebar = g.u.w * r; tinggi = g.u.h * r; }
        if (lebar > 60) { tinggi = tinggi * 60 / lebar; lebar = 60; }
        var cx = Math.round(lebar * 36000), cy = Math.round(tinggi * 36000);
        xml = xml.replace('{{GBR' + g.id + '}}', '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + g.id + '" name="Gambar ' + g.id + '"/>' +
          '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
          '<pic:nvPicPr><pic:cNvPr id="' + g.id + '" name="g' + g.id + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdG' + g.id + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
          '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>');
      });
      var dok = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>' +
        xml + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:right="1020" w:bottom="850" w:left="1020" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>';
      var enc = new TextEncoder();
      var berkas = [
        { nama: '[Content_Types].xml', data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>') },
        { nama: '_rels/.rels', data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>') },
        { nama: 'word/document.xml', data: enc.encode(dok) },
        { nama: 'word/_rels/document.xml.rels', data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          gambar.map(function (g) { return '<Relationship Id="rIdG' + g.id + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/g' + g.id + '.' + g.jenis + '"/>'; }).join('') + '</Relationships>') }
      ].concat(gambar.map(function (g) { return { nama: 'word/media/g' + g.id + '.' + g.jenis, data: b64ke(g.src.split(',')[1]) }; }));
      var blob = zip(berkas);
      if (A.unduhBlob) A.unduhBlob(m.nama || 'Dokumen.docx', blob);
      return blob;
    });
  };

  /** Kop sebagai PNG resolusi tinggi (300 dpi, lebar isi A4 17,4 cm). */
  function kopPng(html) {
    var lebarMm = 174, px = lebarMm * 96 / 25.4, skala = 300 / 96;
    var uji = document.createElement('div'); uji.style.cssText = 'position:absolute;left:-9999px;top:0;width:' + lebarMm + 'mm;background:#fff'; uji.innerHTML = html; document.body.appendChild(uji);
    var tinggi = Math.ceil(uji.getBoundingClientRect().height) + 4; uji.remove();
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + tinggi + '"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:' + lebarMm + 'mm;background:#fff">' +
      html.replace(/<img([^>]*)>/g, '<img$1/>').replace(/&nbsp;/g, '&#160;') + '</div></foreignObject></svg>';
    return new Promise(function (ok, gagal) {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'); c.width = Math.round(px * skala); c.height = Math.round(tinggi * skala);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.scale(skala, skala); x.drawImage(img, 0, 0);
        try { c.toBlob(function (b) { b ? ok(b) : gagal(new Error('Peramban tidak bisa membuat PNG.')); }, 'image/png'); } catch (e) { gagal(new Error('Peramban ini menolak membuat PNG dari kop. Coba di Chrome.')); }
      };
      img.onerror = function () { gagal(new Error('Kop gagal digambar.')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }

  function halamanA4(kop) {
    return '<div class="a4-halaman">' + kop + '<div class="a4-contoh"><p style="text-align:center;font-weight:bold;margin:6mm 0 1mm">SURAT PEMBERITAHUAN</p><p style="text-align:center;margin:0 0 5mm">Nomor: 001/SPPG/I/2027</p>' +
      [92, 100, 96, 100, 70].map(function (w) { return '<i style="width:' + w + '%"></i>'; }).join('') + '<br>' + [100, 88, 100, 60].map(function (w) { return '<i style="width:' + w + '%"></i>'; }).join('') + '</div></div>';
  }
  function cetakKop(kop) {
    var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; document.body.appendChild(f);
    var d = f.contentWindow.document;
    d.open(); d.write('<html><head><meta charset="utf-8"><title>Kop surat</title><style>@page{size:A4;margin:15mm 18mm}body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>' + kop + '</body></html>'); d.close();
    setTimeout(function () { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(function () { f.remove(); }, 2000); }, 400);
  }

  P.PENGATURAN.kop = ['Kop surat', function vKop(w) {
    w.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
    P.api('kopData', {}).then(function (r) {
      var s = K.kopRapikan(r.setelan), ubah = r.bolehUbah;
      var cek = function (k, l) { return '<label class="centang-kecil kop-centang"><input type="checkbox" data-k="' + k + '"' + (s[k] ? ' checked' : '') + (ubah ? '' : ' disabled') + '> ' + l + '</label>'; };
      var rentang = function (k, l, min, maks, langkah, satuan) { return '<label class="f mini kop-rentang"><span>' + l + ' <b data-nilai="' + k + '">' + s[k] + ' ' + satuan + '</b></span><input type="range" data-k="' + k + '" min="' + min + '" max="' + maks + '" step="' + langkah + '" value="' + s[k] + '"' + (ubah ? '' : ' disabled') + '></label>'; };
      var pilih = function (k, l, o) { return '<label class="f mini"><span>' + l + '</span><select data-k="' + k + '"' + (ubah ? '' : ' disabled') + '>' + o.map(function (x) { return '<option value="' + x[0] + '"' + (s[k] === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>'; };
      w.innerHTML = A.kepalaHal('Kop surat', 'Identitas diambil otomatis dari Profil SPPG (satu sumber data). Di sini hanya tampilannya yang diatur; perubahan berlaku untuk semua dokumen.') +
        (r.kurang.length ? '<div class="pesan galat">Identitas belum lengkap: ' + esc(r.kurang.join(', ')) + '. <a href="#/pengaturan/profil">Lengkapi di Profil SPPG</a>.</div>' : '') +
        '<div class="kop-tata"><div class="kartu kop-panel">' +
          '<div class="kop-identitas"><b>' + esc(r.profil.nama || '(nama SPPG kosong)') + '</b><span>' + esc(r.profil.yayasan || '(yayasan kosong)') + '</span><span>' + esc(r.alamatLengkap || '(alamat kosong)') + '</span><a href="#/pengaturan/profil" class="kecil">Ubah identitas di Profil SPPG</a></div>' +
          cek('aktif', 'Gunakan pada semua dokumen') +
          '<h3>Logo</h3>' + cek('logoBgn', 'Logo Badan Gizi Nasional') + cek('logoSppg', 'Logo SPPG' + (r.profil.logo_url ? '' : ' (belum diunggah)')) + cek('logoYayasan', 'Logo yayasan' + (r.profil.logo_yayasan_url ? '' : ' (belum diunggah)')) +
          pilih('posisi', 'Posisi logo', [['kiri-kanan', 'Kiri dan kanan'], ['kiri', 'Semua di kiri'], ['tengah', 'Tengah di atas teks']]) + rentang('ukuranLogo', 'Ukuran logo', 14, 36, 1, 'mm') +
          '<h3>Teks</h3>' + pilih('huruf', 'Jenis huruf', [['Arial', 'Arial'], ['Times New Roman', 'Times New Roman'], ['Calibri', 'Calibri'], ['Tahoma', 'Tahoma']]) + cek('inggris', 'Tampilkan "National Nutrition Agency"') +
          rentang('ukuranJudul', 'Badan Gizi Nasional', 10, 22, 0.5, 'pt') + rentang('ukuranNama', 'Nama SPPG', 9, 20, 0.5, 'pt') + rentang('ukuranYayasan', 'Nama yayasan', 8, 16, 0.5, 'pt') + rentang('ukuranAlamat', 'Alamat & kontak', 7, 12, 0.5, 'pt') +
          '<h3>Warna & garis</h3><div class="baris"><label class="f mini"><span>Warna utama</span><input type="color" data-k="warna" value="' + s.warna + '"' + (ubah ? '' : ' disabled') + '></label><label class="f mini"><span>Warna teks</span><input type="color" data-k="warnaTeks" value="' + s.warnaTeks + '"' + (ubah ? '' : ' disabled') + '></label></div>' +
          pilih('garis', 'Garis pembatas', [['tebal-tipis', 'Tebal + tipis'], ['ganda', 'Ganda'], ['tunggal', 'Tunggal'], ['tidak', 'Tanpa garis']]) + rentang('tebalGaris', 'Tebal garis', 0.5, 3, 0.25, 'pt') +
          '<h3>Jarak</h3>' + rentang('jarakAtas', 'Jarak atas', 0, 15, 1, 'mm') + rentang('jarakBawah', 'Jarak ke isi surat', 0, 15, 1, 'mm') +
          (ubah ? '<div class="baris" style="margin-top:12px"><button class="btn utama" id="kp_s">Simpan & gunakan</button><button class="btn" id="kp_r">Reset ke desain standar</button></div>' : '') +
        '</div><div class="kop-pratinjau"><div class="baris" style="margin-bottom:8px"><button class="btn kecil" id="kp_png">Unduh PNG (300 dpi)</button><button class="btn kecil" id="kp_cetak">Cetak kop</button><button class="btn kecil" id="kp_pdf">Contoh PDF</button><button class="btn kecil" id="kp_word">Contoh Word</button></div>' +
          '<div class="a4-bingkai" id="kp_pv"></div><p class="kecil mute">Pratinjau kertas A4 dengan data yang tersimpan sekarang. Yang dicetak, PDF, dan Word memakai kop yang sama.</p></div></div>';
      function baca() {
        $$('[data-k]', w).forEach(function (e) { s[e.dataset.k] = e.type === 'checkbox' ? e.checked : e.type === 'range' ? Number(e.value) : e.value; });
        s = K.kopRapikan(s);
        $$('[data-nilai]', w).forEach(function (b) { b.textContent = s[b.dataset.nilai] + ' ' + (/ukuranLogo|jarak/.test(b.dataset.nilai) ? 'mm' : 'pt'); });
      }
      function gambar() {
        var kop = K.kopSurat(r.profil, s, r.logoBgn), pv = $('#kp_pv', w);
        pv.innerHTML = halamanA4(kop);
        var hal = pv.firstChild, skala = Math.min(1, pv.clientWidth / hal.offsetWidth);
        hal.style.transform = 'scale(' + skala + ')'; pv.style.height = Math.ceil(hal.offsetHeight * skala) + 'px';
        return kop;
      }
      $$('[data-k]', w).forEach(function (e) { e.addEventListener('input', function () { baca(); gambar(); }); e.addEventListener('change', function () { baca(); gambar(); }); });
      gambar(); window.addEventListener('resize', function g() { if (!document.body.contains(w)) return window.removeEventListener('resize', g); gambar(); });
      $('#kp_png', w).onclick = function () { var b = this; P.sibuk(b, true); kopPng(K.kopSurat(r.profil, s, r.logoBgn)).then(function (blob) { P.sibuk(b, false); A.unduhBlob('Kop surat ' + (r.profil.nama || 'SPPG') + '.png', blob); }, function (e) { P.sibuk(b, false); P.toast(e.message, true); }); };
      $('#kp_cetak', w).onclick = function () { cetakKop(K.kopSurat(r.profil, s, r.logoBgn)); };
      // Contoh memakai kop yang TERSIMPAN (bukan yang sedang diatur) agar sama dengan dokumen sebenarnya.
      $('#kp_pdf', w).onclick = function () { var b = this; P.sibuk(b, true); P.api('kopContoh', { jenis: 'pdf' }).then(function (f) { P.sibuk(b, false); A.unduhBase64(f.nama, 'application/pdf', f.data); }, function (e) { P.sibuk(b, false); P.galat(e); }); };
      $('#kp_word', w).onclick = function () { var b = this; P.sibuk(b, true); P.api('kopContoh', { jenis: 'word' }).then(function (f) { return A.unduhDocx(f); }).then(function () { P.sibuk(b, false); }, function (e) { P.sibuk(b, false); P.galat(e); }); };
      var sb = $('#kp_s', w); if (sb) sb.onclick = function () { baca(); P.sibuk(sb, true); P.api('kopSimpan', { setelan: s }).then(function () { P.sibuk(sb, false); P.toast('Kop surat tersimpan dan dipakai di semua dokumen.'); }, function (e) { P.sibuk(sb, false); P.galat(e); }); };
      var rb = $('#kp_r', w); if (rb) rb.onclick = function () {
        P.konfirmasi('Reset kop surat?', 'Tampilan kembali ke desain standar. Identitas SPPG tidak berubah.', 'Reset').then(function (ya) { if (ya) P.api('kopSimpan', { reset: true }).then(function () { P.toast('Kop kembali ke desain standar.'); vKop(w); }, P.galat); });
      };
    }, function (e) { P.gagalMuat(w, e, function () { vKop(w); }); });
  }];
})(window.Portal);
