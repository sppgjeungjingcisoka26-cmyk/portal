/* Portal SPPG — Legalitas dapur (SLHS, halal, NIB, …), sertifikat petugas (keamanan pangan), pustaka SOP & juknis.
 * Pengelola: Pengaturan › Legalitas & SOP. Petugas: Profil Saya › Sertifikat saya (+ SOP khusus divisinya, dilipat). Website publik: lencana legalitas (tanpa nama petugas).
 * Tidak ada nama SPPG atau data orang di berkas ini; semua dari database. */
(function (P) {
  var esc = P.esc, $ = P.$, $$ = P.$$;
  var T = function (s) { return P.t ? P.t(s) : s; };
  var JENIS_L = [['SLHS', 'SLHS (Laik Higiene Sanitasi)'], ['HALAL', 'Sertifikat Halal'], ['NIB', 'NIB'], ['PIRT', 'PIRT'], ['LAINNYA', 'Lainnya']];
  var JENIS_D = [['SOP', 'SOP'], ['JUKNIS', 'Juknis'], ['PEDOMAN', 'Pedoman'], ['PERATURAN', 'Peraturan'], ['POSTER', 'Poster & stiker'], ['FORMULIR', 'Formulir & ceklis'], ['LAINNYA', 'Lainnya']];
  var JENIS_S = [['KEAMANAN_PANGAN', 'Keamanan pangan'], ['PELATIHAN', 'Pelatihan lain'], ['LAINNYA', 'Lainnya']];
  var ST = { BERLAKU: ['Berlaku', 'hijau'], SEGERA: ['Segera habis', 'kuning'], HABIS: ['Habis berlaku', 'merah'], TETAP: ['Tanpa masa berlaku', ''] };

  function tgl(t) { return t ? P.tglIndo(t) : '—'; }
  function lenc(teks, w) { return '<span class="lencana ' + (w || '') + '">' + esc(teks) + '</span>'; }
  function pilih(id, label, daftar, nilai, kosong) {
    return '<label class="f"><span>' + esc(label) + '</span><select id="' + id + '">' + (kosong ? '<option value="">' + esc(kosong) + '</option>' : '') +
      daftar.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === nilai ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>';
  }
  function isian(id, label, nilai, o) {
    o = o || {};
    var tipe = o.t === 'd' ? 'date' : o.t === 'u' ? 'url' : 'text';
    var el = o.t === 'tp' ? '<textarea id="' + id + '">' + esc(nilai || '') + '</textarea>' : '<input id="' + id + '" type="' + tipe + '" value="' + esc(nilai || '') + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>';
    return '<label class="f"><span class="' + (o.wajib ? 'wajib' : '') + '">' + esc(label) + '</span>' + el + (o.ket ? '<small>' + esc(o.ket) + '</small>' : '') + '</label>';
  }
  function nilai(root, id) { var e = $('#' + id, root); return e ? e.value.trim() : ''; }
  function sisaTeks(x) { return x.sisa === null || x.sisa === undefined ? '' : x.sisa < 0 ? 'lewat ' + (-x.sisa) + ' hari' : 'sisa ' + x.sisa + ' hari'; }
  function bukaTautan(u, teks) { return u ? '<a class="btn kecil" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(teks || 'Buka berkas') + '</a>' : ''; }
  function ukuranTeks(b) { return !b ? '' : b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  /** Tombol buka dokumen: berkas lewat Portal (tetap privat) atau tautan biasa. */
  function tombolDok(x, teks) { return x.berkas ? '<button class="btn kecil" data-buka="' + esc(x.id) + '">' + esc(teks || 'Buka') + '</button>' : bukaTautan(x.tautan, teks || 'Buka'); }
  function pasangBuka(root) {
    $$('[data-buka]', root).forEach(function (b) { b.onclick = function () {
      P.sibuk(b, true);
      P.api('legal', { aksi: 'berkas', id: b.dataset.buka }).then(function (r) { P.sibuk(b, false); P.alat.unduhBase64(r.nama, r.mime, r.data); }, function (e) { P.sibuk(b, false); P.galat(e); });
    }; });
  }
  P.pasangBukaDok = pasangBuka;
  /** Label QR untuk ditempel di dinding: memindai membuka dokumen di Portal. */
  function labelQr(x) {
    var url = location.href.split('#')[0] + '#/dok/' + x.id;
    var l = P.lembar({ judul: 'QR tempel', isi: '<div class="lg-qr"><div id="qr_isi" class="kerangka" style="width:220px;height:220px"></div><b>' + esc(x.judul) + '</b><span class="kecil mute">' + esc([x.jenis, x.nomor].filter(Boolean).join(' · ')) + '</span><span class="kecil mute">Pindai untuk membuka dokumen' + (x.publik === 'YA' ? '' : ' (petugas masuk dulu ke Portal)') + '</span></div>',
      tombol: [{ label: 'Tutup', klik: function (y) { y.tutup(); } }, { label: 'Cetak label', kelas: 'utama', klik: function () {
        var svg = $('#qr_isi svg', l.root); if (!svg) return;
        var w = window.open('', '_blank'); if (!w) return P.toast('Izinkan jendela baru untuk mencetak.', true);
        w.document.write('<!doctype html><title>QR ' + esc(x.judul) + '</title><style>@page{size:A6;margin:8mm}body{font-family:sans-serif;text-align:center;margin:0}svg{width:70mm;height:70mm}h1{font-size:15pt;margin:4mm 0 1mm}p{font-size:10pt;color:#555;margin:0}</style>' +
          svg.outerHTML + '<h1>' + esc(x.judul) + '</h1><p>' + esc([x.jenis, x.nomor].filter(Boolean).join(' · ')) + '</p><p style="margin-top:2mm">Pindai untuk membaca</p><script>setTimeout(function(){print()},300)<\/script>');
        w.document.close();
      } }] });
    P.alat.qrSvg(url, 220).then(function (s) { var q = $('#qr_isi', l.root); q.className = ''; q.innerHTML = s; }, function () { $('#qr_isi', l.root).textContent = url; });
  }

  // ================= PENGATURAN › LEGALITAS & SOP =================
  P.PENGATURAN.legalitas = ['Legalitas & SOP', function (w, ubah, tabAwal) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('legal', {}).then(function (d) {
      if (!d.kelola && !d.lihat) { w.innerHTML = P.kosong('Hanya untuk pengelola', 'Sertifikat Anda ada di Profil Saya.'); return; }
      if (!d.kelola) ubah = false;
      var tab = tabAwal || w.dataset.tab || 'lisensi';
      var segar = function (t) { w.dataset.tab = t || tab; P.PENGATURAN.legalitas[1](w, ubah, t || tab); };
      var r = d.ringkas, segera = d.lisensi.filter(function (x) { return x.status === 'SEGERA' || x.status === 'HABIS'; }).length;
      w.innerHTML = '<div class="kartu"><div class="baris antara" style="flex-wrap:wrap;gap:10px"><div><h2 style="margin:0">Legalitas, sertifikat & SOP</h2>' +
        '<p class="kecil mute" style="margin:4px 0 0">Lisensi dapur dan jumlah petugas bersertifikat tampil di website publik' + (d.bawaan.publik ? '' : ' (sedang dimatikan)') + '. Admin diingatkan ' + d.bawaan.ingat + ' hari sebelum masa berlaku habis.</p></div></div>' +
        '<div class="angka4" style="margin-top:12px"><div><span class="kecil mute">Lisensi dapur</span><div><b>' + d.lisensi.length + '</b>' + (segera ? ' ' + lenc(segera + ' perlu perhatian', 'kuning') : '') + '</div></div>' +
        '<div><span class="kecil mute">Petugas bersertifikat</span><div><b>' + r.bersertifikat + ' / ' + r.total + '</b></div></div>' +
        '<div><span class="kecil mute">SOP & juknis</span><div><b>' + d.dokumen.filter(function (x) { return x.status !== 'ARSIP'; }).length + '</b></div></div></div></div>' +
        '<div class="seg-tab" style="margin:14px 0">' + [['lisensi', 'Lisensi dapur'], ['sertifikat', 'Sertifikat petugas'], ['dokumen', 'SOP & juknis']].map(function (t) {
          return '<button class="btn kecil' + (t[0] === tab ? ' utama' : '') + '" data-tab="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('') + '</div><div id="lg_isi"></div>';
      $$('[data-tab]', w).forEach(function (b) { b.onclick = function () { segar(b.dataset.tab); }; });
      var isi = $('#lg_isi', w);
      if (tab === 'lisensi') return tabLisensi(isi, d, ubah, segar);
      if (tab === 'sertifikat') return tabSertifikat(isi, d, ubah, segar);
      return tabDokumen(isi, d, ubah, segar);
    }, function (e) { P.gagalMuat(w, e, function () { P.PENGATURAN.legalitas[1](w, ubah, tabAwal); }); });
  }, function () { var s = P.S.sesi; return s && (s.admin || (s.hak.ORANG && s.hak.ORANG.cakupan === 'SEMUA')); }];

  /** Latar polos (hitam/putih) yang menyambung ke tepi gambar dibuat transparan — untuk logo yang dikirim sebagai JPEG berlatar hitam. */
  function hapusLatar(file) {
    return new Promise(function (ok, gagal) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var sk = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * sk), h = Math.round(img.naturalHeight * sk);
        var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
        var d = x.getImageData(0, 0, w, h), a = d.data;
        var sudut = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].map(function (p) { var i = (p[1] * w + p[0]) * 4; return [a[i], a[i + 1], a[i + 2], a[i + 3]]; });
        var acu = sudut[0], polos = sudut.every(function (s) { return s[3] > 200 && Math.abs(s[0] - acu[0]) + Math.abs(s[1] - acu[1]) + Math.abs(s[2] - acu[2]) < 60; });
        var gelap = acu[0] + acu[1] + acu[2] < 120, terang = acu[0] + acu[1] + acu[2] > 690;
        if (!polos || !(gelap || terang) || acu[3] < 200) return c.toBlob(function (b) { ok(new File([b], 'logo.png', { type: 'image/png' })); }, 'image/png');
        var mirip = function (i) { var s = a[i] + a[i + 1] + a[i + 2]; return gelap ? s < 150 : s > 660; };
        var tanda = new Uint8Array(w * h), tumpuk = [];
        for (var i = 0; i < w; i++) { tumpuk.push(i, (h - 1) * w + i); } for (var j = 0; j < h; j++) { tumpuk.push(j * w, j * w + w - 1); }
        while (tumpuk.length) {
          var k = tumpuk.pop(); if (tanda[k] || !mirip(k * 4)) continue; tanda[k] = 1; a[k * 4 + 3] = 0;
          var px = k % w, py = (k - px) / w;
          if (px > 0) tumpuk.push(k - 1); if (px < w - 1) tumpuk.push(k + 1); if (py > 0) tumpuk.push(k - w); if (py < h - 1) tumpuk.push(k + w);
        }
        x.putImageData(d, 0, 0);
        c.toBlob(function (b) { ok(new File([b], 'logo.png', { type: 'image/png' })); }, 'image/png');
      };
      img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak bisa dibaca.')); };
      img.src = url;
    });
  }
  function kartuLogo(d, segar) {
    var slot = [['HALAL', 'Logo Halal Indonesia'], ['SLHS', 'Logo SLHS']];
    var berlaku = function (j) { return d.lisensi.some(function (x) { return x.jenis === j && x.status !== 'HABIS'; }); };
    return '<div class="kartu lg-logo"><b>Logo sertifikat</b><p class="kecil mute" style="margin:4px 0 10px">Dipakai di website publik dan label kemasan makanan. Logo hanya tampil selama sertifikatnya tercatat dan masih berlaku; otomatis hilang saat kedaluwarsa.</p><div class="lg-logo-grid">' +
      slot.map(function (s) {
        var u = (d.logo || {})[s[0]];
        return '<div class="lg-logo-slot"><span class="lg-logo-pv">' + (u ? '<img src="' + esc(u) + '" alt="">' : '<span class="kecil mute">belum ada</span>') + '</span><div><b>' + esc(s[1]) + '</b><span class="kecil">' + (berlaku(s[0]) ? lenc('sertifikat berlaku', 'hijau') : lenc('sertifikat belum dicatat / habis', 'kuning')) + '</span>' +
          (d.logoBoleh ? '<div class="baris" style="margin-top:6px"><label class="btn kecil"><input type="file" accept="image/*" data-logo="' + s[0] + '" hidden>' + (u ? 'Ganti' : 'Unggah') + '</label>' + (u ? '<button class="btn kecil" data-logo-hapus="' + s[0] + '">Hapus</button>' : '') + '</div>' : '') + '</div></div>';
      }).join('') + '</div></div>';
  }
  function pasangLogo(w, segar) {
    $$('[data-logo]', w).forEach(function (inp) { inp.onchange = function () {
      var f = inp.files[0], j = inp.dataset.logo; if (!f) return;
      P.toast('Menyiapkan logo…');
      hapusLatar(f).then(function (png) {
        return Promise.all([P.alat.gambarKeDataUrl(png, { maksSisi: 240, maksPanjang: 45000, jenis: 'logo' }), P.alat.gambarHd(png, 768)]);
      }).then(function (h) {
        var nilai = {}, hd = {}; nilai['LOGO_' + j] = h[0]; hd['logo_' + j.toLowerCase()] = h[1];
        return P.api('pengaturanSimpan', { nilai: nilai, gambarHd: hd });
      }).then(function () { P.toast('Logo tersimpan.'); segar('lisensi'); }, P.galat);
    }; });
    $$('[data-logo-hapus]', w).forEach(function (b) { b.onclick = function () {
      var j = b.dataset.logoHapus, nilai = {}, hd = {}; nilai['LOGO_' + j] = ''; hd['logo_' + j.toLowerCase()] = '';
      P.api('pengaturanSimpan', { nilai: nilai, gambarHd: hd }).then(function () { P.toast('Logo dihapus.'); segar('lisensi'); }, P.galat);
    }; });
  }
  function tabLisensi(w, d, ubah, segar) {
    w.innerHTML = kartuLogo(d, segar) + (d.lisensi.length ? d.lisensi.map(function (x) {
      var s = ST[x.status] || ST.TETAP;
      return '<div class="kartu lg-item"><div class="baris antara" style="gap:8px;flex-wrap:wrap"><div><b>' + esc(x.nama) + '</b> ' + lenc(s[0], s[1]) + (x.publik === 'TIDAK' ? ' ' + lenc('tidak di website') : '') +
        '<div class="kecil mute">' + esc([x.nomor && 'No. ' + x.nomor, x.penerbit, x.terbit && 'terbit ' + tgl(x.terbit), x.berlaku_sampai && 'berlaku s.d. ' + tgl(x.berlaku_sampai) + ' (' + sisaTeks(x) + ')'].filter(Boolean).join(' · ')) + '</div></div>' +
        '<div class="baris">' + bukaTautan(x.tautan) + (ubah ? '<button class="btn kecil" data-ubah="' + esc(x.id) + '">Ubah</button>' : '') + '</div></div></div>';
    }).join('') : P.kosong('Belum ada lisensi', 'Tambahkan SLHS, sertifikat halal, NIB, atau izin lain beserta masa berlakunya.')) +
      (ubah ? '<div class="baris" style="margin-top:12px"><button class="btn utama" id="lg_tambah">+ Tambah lisensi</button></div>' : '');
    pasangLogo(w, segar);
    var form = function (x) {
      x = x || {};
      var l = P.lembar({ judul: x.id ? 'Ubah lisensi' : 'Tambah lisensi', isi:
        pilih('l_jenis', 'Jenis', JENIS_L, x.jenis || 'SLHS') + isian('l_nama', 'Nama tampil (kosong = otomatis)', x.id && x.nama !== (JENIS_L.filter(function (j) { return j[0] === x.jenis; })[0] || [])[1] ? x.nama : '', { ph: 'Mis. Sertifikat Laik Higiene Sanitasi' }) +
        isian('l_nomor', 'Nomor', x.nomor) + isian('l_penerbit', 'Penerbit', x.penerbit, { ph: 'Mis. Dinas Kesehatan / BPJPH' }) +
        '<div class="baris" style="gap:10px">' + isian('l_terbit', 'Tanggal terbit', x.terbit, { t: 'd' }) + isian('l_sampai', 'Berlaku sampai', x.berlaku_sampai, { t: 'd', ket: 'Kosongkan bila tanpa masa berlaku.' }) + '</div>' +
        isian('l_tautan', 'Tautan berkas (Drive)', x.tautan, { t: 'u', ph: 'https://drive.google.com/…' }) +
        pilih('l_publik', 'Tampil di website publik', [['YA', 'Ya (nama, nomor, masa berlaku)'], ['TIDAK', 'Tidak']], x.publik || 'YA') +
        pilih('l_berkas', 'Pengunjung boleh membuka berkas', [['TIDAK', 'Tidak (disarankan)'], ['YA', 'Ya']], x.tampil_berkas || 'TIDAK') + isian('l_cat', 'Catatan', x.catatan),
        tombol: (x.id ? [{ label: 'Hapus', kelas: 'bahaya', klik: function (l2) { P.konfirmasi('Hapus lisensi ini?', 'Data dihapus dari daftar (masih tercatat di riwayat perubahan).', 'Hapus').then(function (y) { if (y) P.api('legal', { aksi: 'hapusLisensi', id: x.id }).then(function () { l2.tutup(); segar('lisensi'); }, P.galat); }); } }] : []).concat([
          { label: 'Batal', klik: function (l2) { l2.tutup(); } },
          { label: 'Simpan', kelas: 'utama', klik: function (l2, b) {
            var r = l2.root;
            P.sibuk(b, true);
            P.api('legal', { aksi: 'simpanLisensi', id: x.id, data: { jenis: nilai(r, 'l_jenis'), nama: nilai(r, 'l_nama'), nomor: nilai(r, 'l_nomor'), penerbit: nilai(r, 'l_penerbit'), terbit: nilai(r, 'l_terbit'), berlaku_sampai: nilai(r, 'l_sampai'), tautan: nilai(r, 'l_tautan'), publik: nilai(r, 'l_publik'), tampil_berkas: nilai(r, 'l_berkas'), catatan: nilai(r, 'l_cat') } })
              .then(function () { l2.tutup(); P.toast('Lisensi tersimpan.'); segar('lisensi'); }, function (e) { P.sibuk(b, false); P.galat(e); });
          } }]) });
      return l;
    };
    var bt = $('#lg_tambah', w); if (bt) bt.onclick = function () { form(); };
    $$('[data-ubah]', w).forEach(function (b) { b.onclick = function () { form(d.lisensi.filter(function (x) { return x.id === b.dataset.ubah; })[0]); }; });
  }

  function tabSertifikat(w, d, ubah, segar) {
    var peta = {}; d.sertifikat.forEach(function (s) { peta[s.id] = s; });
    var belum = d.petugas.filter(function (p) { return !p.sertifikat.length; });
    var tampil = w.dataset.saring === 'belum' ? belum : d.petugas;
    w.innerHTML = '<div class="kartu"><div class="baris antara" style="flex-wrap:wrap;gap:8px"><div><b>' + d.ringkas.bersertifikat + ' dari ' + d.ringkas.total + ' petugas aktif</b> bersertifikat keamanan pangan' +
      '<div class="kecil mute">Nama petugas tidak pernah tampil di website; publik hanya melihat jumlahnya.</div></div>' +
      (ubah ? '<div class="baris"><button class="btn" id="sr_impor">Impor dari folder Drive</button><button class="btn utama" id="sr_tambah">+ Tambah</button></div>' : '') + '</div>' +
      '<div class="baris" style="margin-top:10px;gap:6px"><button class="btn kecil' + (w.dataset.saring !== 'belum' ? ' utama' : '') + '" data-saring="">Semua (' + d.petugas.length + ')</button><button class="btn kecil' + (w.dataset.saring === 'belum' ? ' utama' : '') + '" data-saring="belum">Belum bersertifikat (' + belum.length + ')</button></div></div>' +
      '<div class="daftar" style="margin-top:10px">' + (tampil.length ? tampil.map(function (p) {
        var s = p.sertifikat.map(function (id) { return peta[id]; }).filter(Boolean);
        return '<div class="item lg-orang"><span class="inisial">' + esc(P.inisial(p.nama)) + '</span><span class="t"><b>' + esc(p.nama) + '</b><span>' + esc(p.jenis) +
          (s.length ? ' · ' + s.map(function (x) { return (x.nomor ? 'No. ' + x.nomor : 'tanpa nomor') + (x.selesai ? ' · ' + tgl(x.selesai) : ''); }).join('; ') : '') + '</span></span>' +
          (s.length ? lenc('Bersertifikat', 'hijau') : lenc('Belum', 'kuning')) +
          (s.length && s[0].tautan ? '<a class="btn kecil" target="_blank" rel="noopener" href="' + esc(s[0].tautan) + '">Lihat</a>' : '') +
          (ubah ? '<button class="btn kecil" data-sr="' + esc(p.orang_id) + '">' + (s.length ? 'Ubah' : 'Isi') + '</button>' : '') + '</div>';
      }).join('') : P.kosong('Semua petugas sudah bersertifikat', '')) + '</div>';
    $$('[data-saring]', w).forEach(function (b) { b.onclick = function () { w.dataset.saring = b.dataset.saring; tabSertifikat(w, d, ubah, segar); }; });
    var formS = function (orangId, x) {
      x = x || {};
      var l = P.lembar({ judul: x.id ? 'Ubah sertifikat' : 'Tambah sertifikat', isi:
        pilih('s_orang', 'Petugas', d.petugas.map(function (p) { return [p.orang_id, p.nama + ' (' + p.jenis + ')']; }), x.orang_id || orangId || '', 'Pilih petugas') +
        pilih('s_jenis', 'Jenis', JENIS_S, x.jenis || 'KEAMANAN_PANGAN') + isian('s_nama', 'Nama pelatihan', x.nama || d.bawaan.nama) + isian('s_nomor', 'Nomor sertifikat', x.nomor) +
        isian('s_penerbit', 'Penerbit', x.penerbit || d.bawaan.penerbit) +
        '<div class="baris" style="gap:10px">' + isian('s_mulai', 'Mulai', x.mulai, { t: 'd' }) + isian('s_selesai', 'Selesai', x.selesai, { t: 'd' }) + '</div>' +
        isian('s_sampai', 'Berlaku sampai (bila ada)', x.berlaku_sampai, { t: 'd' }) + isian('s_tautan', 'Tautan berkas (Drive)', x.tautan, { t: 'u' }),
        tombol: (x.id ? [{ label: 'Hapus', kelas: 'bahaya', klik: function (l2) { P.konfirmasi('Hapus sertifikat ini?', '', 'Hapus').then(function (y) { if (y) P.api('legal', { aksi: 'hapusSertifikat', id: x.id }).then(function () { l2.tutup(); segar('sertifikat'); }, P.galat); }); } }] : []).concat([
          { label: 'Batal', klik: function (l2) { l2.tutup(); } },
          { label: 'Simpan', kelas: 'utama', klik: function (l2, b) {
            var r = l2.root; P.sibuk(b, true);
            P.api('legal', { aksi: 'simpanSertifikat', id: x.id, data: { orang_id: nilai(r, 's_orang'), jenis: nilai(r, 's_jenis'), nama: nilai(r, 's_nama'), nomor: nilai(r, 's_nomor'), penerbit: nilai(r, 's_penerbit'), mulai: nilai(r, 's_mulai'), selesai: nilai(r, 's_selesai'), berlaku_sampai: nilai(r, 's_sampai'), tautan: nilai(r, 's_tautan') } })
              .then(function () { l2.tutup(); P.toast('Sertifikat tersimpan.'); segar('sertifikat'); }, function (e) { P.sibuk(b, false); P.galat(e); });
          } }]) });
      return l;
    };
    var bt = $('#sr_tambah', w); if (bt) bt.onclick = function () { formS(); };
    $$('[data-sr]', w).forEach(function (b) { b.onclick = function () {
      var p = d.petugas.filter(function (x) { return x.orang_id === b.dataset.sr; })[0];
      formS(p.orang_id, p.sertifikat.length ? peta[p.sertifikat[0]] : null);
    }; });
    var bi = $('#sr_impor', w); if (bi) bi.onclick = function () { dialogImpor(d, segar); };
  }

  /** Impor: folder Drive (nama berkas = nama petugas) + opsional tempel baris "nama;nomor;mulai;selesai". */
  function dialogImpor(d, segar) {
    var l = P.lembar({ judul: 'Impor sertifikat petugas', isi:
      '<p class="kecil mute">Nama setiap berkas di folder harus sama dengan nama petugas di Portal (mis. <i>NAMA LENGKAP.pdf</i>). Folder perlu bisa dibuka oleh akun Google Portal.</p>' +
      isian('i_folder', 'Tautan folder Google Drive', '', { t: 'u', ph: 'https://drive.google.com/drive/folders/…' }) +
      isian('i_baris', 'Nomor & tanggal (opsional, satu petugas per baris)', '', { t: 'tp', ket: 'Format: Nama;Nomor;Mulai;Selesai — tanggal yyyy-mm-dd. Bisa ditempel dari Excel (kolom dipisah tab).' }) +
      '<div id="i_hasil"></div>',
      tombol: [{ label: 'Batal', klik: function (x) { x.tutup(); } },
        { label: 'Periksa', klik: function (x, b) { jalan(x, b, true); } },
        { label: 'Impor', kelas: 'utama', klik: function (x, b) { jalan(x, b, false); } }] });
    function baris(r) {
      return nilai(r, 'i_baris').split(/\n+/).map(function (s) { var k = s.split(/\t|;/).map(function (v) { return v.trim(); }); return k[0] ? { nama: k[0], nomor: k[1] || '', mulai: tglIso(k[2]), selesai: tglIso(k[3]) } : null; }).filter(Boolean);
    }
    function tglIso(v) { v = String(v || '').trim(); var m = v.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/); if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''; }
    function jalan(x, b, pratinjau) {
      var r = x.root, f = nilai(r, 'i_folder'), br = baris(r);
      if (!f && !br.length) return P.toast('Isi tautan folder atau baris data.', true);
      P.sibuk(b, true);
      P.api('legal', { aksi: 'impor', folder: f, baris: br, pratinjau: pratinjau }).then(function (h) {
        P.sibuk(b, false);
        var c = h.cocok.map(function (y) { return typeof y === 'string' ? y : y.nama; });
        $('#i_hasil', r).innerHTML = '<div class="kartu" style="margin-top:10px"><b>' + (pratinjau ? 'Hasil pemeriksaan' : 'Impor selesai') + '</b>' +
          (pratinjau ? '' : '<p class="kecil">' + h.baru + ' baru · ' + h.diperbarui + ' diperbarui</p>') +
          '<p class="kecil"><b>' + c.length + ' cocok:</b> ' + esc(c.join(', ') || '—') + '</p>' +
          (h.tidakCocok.length ? '<p class="kecil"><b style="color:var(--kuning,#b45309)">' + h.tidakCocok.length + ' tidak dikenali</b> (samakan nama berkas dengan nama petugas, lalu impor ulang): ' + esc(h.tidakCocok.join(', ')) + '</p>' : '') + '</div>';
        if (!pratinjau) { P.toast('Sertifikat diimpor.'); setTimeout(function () { x.tutup(); segar('sertifikat'); }, 1800); }
      }, function (e) { P.sibuk(b, false); P.galat(e); });
    }
    return l;
  }

  function tabDokumen(w, d, ubah, segar) {
    var div = {}; d.divisi.forEach(function (x) { div[x.id] = x.nama; });
    var grup = {}; d.dokumen.forEach(function (x) { (grup[x.jenis] = grup[x.jenis] || []).push(x); });
    w.innerHTML = (d.dokumen.length ? JENIS_D.filter(function (j) { return grup[j[0]]; }).map(function (j) {
      return '<h3 style="margin:14px 0 8px">' + esc(j[1]) + '</h3>' + grup[j[0]].map(function (x) {
        return '<div class="kartu lg-item"><div class="baris antara" style="gap:8px;flex-wrap:wrap"><div><b>' + esc(x.judul) + '</b>' + (x.status === 'ARSIP' ? ' ' + lenc('arsip') : '') + (x.publik === 'YA' ? ' ' + lenc('di website', 'hijau') : '') + (x.untuk === 'PENGELOLA' ? ' ' + lenc('pengelola') : '') +
          '<div class="kecil mute">' + esc([x.nomor, x.versi && 'versi ' + x.versi, x.berlaku && 'berlaku ' + tgl(x.berlaku), x.divisi_id ? 'divisi ' + (div[x.divisi_id] || '') : 'semua divisi', x.berkas ? 'berkas ' + ukuranTeks(x.ukuran) : ''].filter(Boolean).join(' · ')) + '</div>' +
          (x.ringkas ? '<p class="kecil" style="margin:6px 0 0">' + esc(x.ringkas) + '</p>' : '') + '</div>' +
          '<div class="baris">' + tombolDok(x) + '<button class="btn kecil" data-qr="' + esc(x.id) + '" title="QR untuk ditempel">QR</button>' + (ubah ? '<button class="btn kecil" data-dok="' + esc(x.id) + '">Ubah</button>' : '') + '</div></div></div>';
      }).join('');
    }).join('') : P.kosong('Belum ada SOP atau juknis', 'Tambahkan tautan berkas (Drive/PDF). Petugas membacanya di Profil Saya.')) +
      (ubah ? '<div class="baris" style="margin-top:12px;flex-wrap:wrap"><button class="btn utama" id="dk_unggah">Unggah berkas</button><button class="btn" id="dk_folder">Impor dari folder Drive</button><button class="btn" id="dk_tambah">+ Tambah tautan</button>' +
        '<input type="file" id="dk_file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/*" hidden></div><p class="kecil mute">Berkas yang diunggah disimpan di Drive Portal dan dibuka lewat Portal, jadi tidak perlu dibagikan ke siapa pun. Jenis & judul ditebak dari nama berkas, bisa diubah setelahnya.</p>' : '');
    var formD = function (x) {
      x = x || {};
      P.lembar({ judul: x.id ? 'Ubah dokumen' : 'Tambah SOP / juknis', isi:
        pilih('d_jenis', 'Jenis', JENIS_D, x.jenis || 'SOP') + isian('d_judul', 'Judul', x.judul, { wajib: 1, ph: 'Mis. SOP Pengolahan Makanan' }) +
        '<div class="baris" style="gap:10px">' + isian('d_nomor', 'Nomor', x.nomor) + isian('d_versi', 'Versi/revisi', x.versi) + '</div>' +
        isian('d_berlaku', 'Berlaku sejak', x.berlaku, { t: 'd' }) + (x.berkas ? '<p class="kecil mute">Berkas tersimpan di Portal (' + esc(ukuranTeks(x.ukuran)) + ').</p>' : isian('d_tautan', 'Tautan berkas', x.tautan, { t: 'u', wajib: 1, ph: 'https://drive.google.com/…' })) +
        pilih('d_divisi', 'Untuk divisi', d.divisi.map(function (v) { return [v.id, v.nama]; }), x.divisi_id || '', 'Semua divisi') +
        pilih('d_untuk', 'Siapa yang bisa membaca', [['SEMUA', 'Semua petugas'], ['PENGELOLA', 'Hanya pengelola']], x.untuk || 'SEMUA') +
        pilih('d_publik', 'Tampil di website publik', [['TIDAK', 'Tidak'], ['YA', 'Ya']], x.publik || 'TIDAK') +
        (x.id ? pilih('d_status', 'Status', [['AKTIF', 'Aktif'], ['ARSIP', 'Arsip (versi lama)']], x.status || 'AKTIF') : '') +
        isian('d_ringkas', 'Ringkasan (opsional)', x.ringkas, { t: 'tp' }),
        tombol: (x.id ? [{ label: 'Hapus', kelas: 'bahaya', klik: function (l2) { P.konfirmasi('Hapus dokumen ini?', '', 'Hapus').then(function (y) { if (y) P.api('legal', { aksi: 'hapusDokumen', id: x.id }).then(function () { l2.tutup(); segar('dokumen'); }, P.galat); }); } }] : []).concat([
          { label: 'Batal', klik: function (l2) { l2.tutup(); } },
          { label: 'Simpan', kelas: 'utama', klik: function (l2, b) {
            var r = l2.root;
            if (!nilai(r, 'd_judul') || (!x.berkas && !nilai(r, 'd_tautan'))) return P.toast('Judul dan tautan wajib diisi.', true);
            P.sibuk(b, true);
            P.api('legal', { aksi: 'simpanDokumen', id: x.id, data: { jenis: nilai(r, 'd_jenis'), judul: nilai(r, 'd_judul'), nomor: nilai(r, 'd_nomor'), versi: nilai(r, 'd_versi'), berlaku: nilai(r, 'd_berlaku'), tautan: x.berkas ? (x.tautan || '') : nilai(r, 'd_tautan'), divisi_id: nilai(r, 'd_divisi'), untuk: nilai(r, 'd_untuk'), publik: nilai(r, 'd_publik'), status: nilai(r, 'd_status') || 'AKTIF', ringkas: nilai(r, 'd_ringkas') } })
              .then(function () { l2.tutup(); P.toast('Dokumen tersimpan.'); segar('dokumen'); }, function (e) { P.sibuk(b, false); P.galat(e); });
          } }]) });
    };
    var bt = $('#dk_tambah', w); if (bt) bt.onclick = function () { formD(); };
    pasangBuka(w);
    $$('[data-qr]', w).forEach(function (b) { b.onclick = function () { labelQr(d.dokumen.filter(function (x) { return x.id === b.dataset.qr; })[0]); }; });
    var bu = $('#dk_unggah', w), fi = $('#dk_file', w);
    if (bu) { bu.onclick = function () { fi.click(); }; fi.onchange = function () { unggahBanyak(Array.prototype.slice.call(fi.files), segar); fi.value = ''; }; }
    var bf = $('#dk_folder', w); if (bf) bf.onclick = function () { imporFolderDok(segar); };
    $$('[data-dok]', w).forEach(function (b) { b.onclick = function () { formD(d.dokumen.filter(function (x) { return x.id === b.dataset.dok; })[0]); }; });
  }

  /** Unggah beberapa berkas sekaligus, satu per satu (aman untuk sinyal HP). */
  function unggahBanyak(files, segar) {
    if (!files.length) return;
    var besar = files.filter(function (f) { return f.size > 35 * 1024 * 1024; });
    if (besar.length) P.toast(besar.length + ' berkas > 35 MB dilewati (unggah ke Drive lalu pakai Impor dari folder).', true);
    files = files.filter(function (f) { return f.size <= 35 * 1024 * 1024; });
    var l = P.lembar({ judul: 'Mengunggah ' + files.length + ' berkas', isi: '<div id="ug_daftar" class="daftar">' + files.map(function (f, i) { return '<div class="item-ap"><div><b>' + esc(f.name) + '</b><span class="kecil mute">' + ukuranTeks(f.size) + '</span></div><span id="ug_' + i + '" class="lencana">menunggu</span></div>'; }).join('') + '</div>',
      tombol: [{ label: 'Tutup', klik: function (x) { x.tutup(); segar('dokumen'); } }] });
    var i = 0, ok = 0;
    (function satu() {
      if (i >= files.length) { P.toast(ok + ' berkas masuk Pustaka.'); return; }
      var f = files[i], tanda = $('#ug_' + i, l.root), r = new FileReader();
      tanda.textContent = 'mengunggah…';
      r.onload = function () {
        P.api('legal', { aksi: 'unggahDokumen', nama: f.name, mime: f.type || '', data: String(r.result) }).then(function (h) { ok++; tanda.textContent = h.jenis; tanda.className = 'lencana hijau'; i++; satu(); },
          function (e) { tanda.textContent = 'gagal'; tanda.className = 'lencana merah'; tanda.title = e.pesan || ''; i++; satu(); });
      };
      r.onerror = function () { tanda.textContent = 'tak terbaca'; i++; satu(); };
      r.readAsDataURL(f);
    })();
  }
  function imporFolderDok(segar) {
    P.lembar({ judul: 'Impor dari folder Drive', isi: '<p class="kecil mute">Semua PDF, gambar, Word/Excel/PowerPoint dan dokumen Google di folder (termasuk subfolder) masuk Pustaka. Folder harus bisa dibuka akun Google Portal. Berkas yang sudah ada dilewati.</p>' +
      isian('fd_folder', 'Tautan folder Google Drive', '', { t: 'u', ph: 'https://drive.google.com/drive/folders/…' }) + '<div id="fd_hasil"></div>',
      tombol: [{ label: 'Batal', klik: function (x) { x.tutup(); } }, { label: 'Periksa', klik: function (x, b) { jalan(x, b, true); } }, { label: 'Impor', kelas: 'utama', klik: function (x, b) { jalan(x, b, false); } }] });
    function jalan(x, b, pratinjau) {
      var f = nilai(x.root, 'fd_folder'); if (!f) return P.toast('Isi tautan folder.', true);
      P.sibuk(b, true);
      P.api('legal', { aksi: 'imporDokumen', folder: f, pratinjau: pratinjau }).then(function (h) {
        P.sibuk(b, false);
        $('#fd_hasil', x.root).innerHTML = '<div class="kartu" style="margin-top:10px"><b>' + (pratinjau ? h.baru.length + ' berkas akan masuk' : h.baru.length + ' berkas masuk') + '</b>' + (h.lewat ? ' · ' + h.lewat + ' sudah ada' : '') +
          '<ul class="kecil" style="margin:6px 0 0;padding-left:18px">' + h.baru.slice(0, 40).map(function (y) { return '<li>' + esc(y.jenis) + ' — ' + esc(y.judul) + '</li>'; }).join('') + '</ul></div>';
        if (!pratinjau) setTimeout(function () { x.tutup(); segar('dokumen'); }, 1800);
      }, function (e) { P.sibuk(b, false); P.galat(e); });
    }
  }

  // ================= HALAMAN DOKUMEN (#/dok/<id>, dari QR tempel atau website) =================
  P.PUBLIK.dok = function (id) {
    var masuk = !!P.S.sesi;
    var bingkai = P.S.sesi ? function (h) { P.app.querySelector('main') ? (P.app.querySelector('main').innerHTML = h) : (P.app.innerHTML = h); } : function (h) { P.bingkaiPublik(h); };
    bingkai('<div class="kartu"><div class="kerangka"></div></div>');
    P.api('dokPublik', { id: id }).then(function (x) {
      var bisa = x.publik || masuk;
      bingkai('<article class="kartu lg-dok"><span class="pub-label gelap">' + esc(x.jenis) + '</span><h1 style="margin:6px 0">' + esc(x.judul) + '</h1>' +
        '<p class="kecil mute">' + esc([x.nomor && 'No. ' + x.nomor, x.versi && 'versi ' + x.versi].filter(Boolean).join(' · ')) + '</p>' + (x.ringkas ? '<p>' + esc(x.ringkas) + '</p>' : '') +
        (bisa ? (x.berkas ? '<button class="btn utama" id="dk_buka">Buka dokumen</button>' : (x.tautan ? '<a class="btn utama" href="' + esc(x.tautan) + '" target="_blank" rel="noopener">Buka dokumen</a>' : ''))
          : '<p>Dokumen ini untuk petugas SPPG.</p><a class="btn utama" href="#/masuk">Masuk untuk membaca</a>') + '</article>');
      var b = $('#dk_buka'); if (b) b.onclick = function () {
        P.sibuk(b, true);
        (masuk ? P.api('legal', { aksi: 'berkas', id: x.id }) : P.api('dokPublik', { id: x.id, isi: 1 }).then(function (y) { return y.isi; })).then(function (r) { P.sibuk(b, false); P.alat.unduhBase64(r.nama, r.mime, r.data); }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
    }, function (e) { bingkai('<div class="kartu"><p>' + esc(e.pesan || 'Dokumen tidak ditemukan.') + '</p></div>'); });
  };

  // ================= PROFIL SAYA › SERTIFIKAT SAYA =================
  // 1.48.2: hanya yang terkait akun. Kartu tidak tampil bila kosong; SOP divisi dilipat supaya tidak memakan tempat.
  P.SAYA.push(function (main) {
    var k = document.createElement('div'); k.className = 'kartu'; k.style.marginTop = '14px'; k.id = 'saya_legal'; k.hidden = true;
    main.appendChild(k);
    P.api('legal', { aksi: 'saya' }).then(function (d) {
      var s = d.sertifikat || [], dk = d.dokumen || [];
      if (!s.length && !dk.length) { k.remove(); return; }
      k.innerHTML = (s.length ? '<h2>' + esc(T('Sertifikat saya')) + '</h2>' + s.map(function (x) { var st = ST[x.status] || ST.TETAP; return '<div class="item-ap"><div><b>' + esc(x.nama || 'Sertifikat') + '</b><span class="kecil mute">' + esc([x.nomor && 'No. ' + x.nomor, x.penerbit, x.selesai && tgl(x.selesai)].filter(Boolean).join(' · ')) + '</span></div>' + (x.status !== 'TETAP' ? lenc(st[0], st[1]) : '') + bukaTautan(x.tautan, 'Lihat') + '</div>'; }).join('') : '') +
        (dk.length ? '<details' + (s.length ? ' style="margin-top:10px"' : '') + '><summary><b>' + esc(T('SOP divisi saya')) + '</b> <span class="kecil mute">(' + dk.length + ')</span></summary>' + dk.map(function (x) { return '<div class="item-ap"><div><b>' + esc(x.judul) + '</b><span class="kecil mute">' + esc([x.jenis, x.nomor, x.versi && 'versi ' + x.versi].filter(Boolean).join(' · ')) + '</span></div>' + tombolDok(x, 'Baca') + '</div>'; }).join('') + '</details>' : '');
      k.hidden = false;
      pasangBuka(k);
    }, function () { k.remove(); });
  });

  // ================= WEBSITE PUBLIK: lencana legalitas =================
  /** Dipanggil halaman publik (#/info) dengan r.sppg.legal; hanya jumlah petugas, tanpa nama. */
  P.legalPublik = function (lg) {
    if (!lg) return '';
    var ik = { SLHS: '🧼', HALAL: '☪️', NIB: '🏢', PIRT: '🏷️', LAINNYA: '📄' };
    var lis = lg.lisensi.filter(function (x) { return x.status !== 'HABIS'; });
    var kartu = lis.map(function (x) {
      return '<div class="kartu pub-legal"><span class="pub-legal-ik" aria-hidden="true">' + (x.logo ? '<img src="' + esc(x.logo) + '" alt="" class="pub-legal-logo">' : (ik[x.jenis] || '📄')) + '</span><div><b>' + esc(x.nama) + '</b>' +
        '<span class="kecil mute">' + esc([x.nomor && 'No. ' + x.nomor, x.penerbit].filter(Boolean).join(' · ')) + '</span>' +
        (x.berlaku_sampai ? '<span class="kecil">Berlaku s.d. ' + esc(tgl(x.berlaku_sampai)) + '</span>' : '') + (x.tautan ? '<a class="kecil" href="' + esc(x.tautan) + '" target="_blank" rel="noopener">Lihat sertifikat</a>' : '') + '</div></div>';
    });
    if (lg.sertifikasi && lg.sertifikasi.bersertifikat) kartu.push('<div class="kartu pub-legal"><span class="pub-legal-ik" aria-hidden="true">🎓</span><div><b>' + lg.sertifikasi.bersertifikat + ' ' + esc(T('penjamah pangan bersertifikat')) + '</b><span class="kecil mute">' + esc(T('Kursus keamanan pangan siap saji')) + (lg.sertifikasi.total ? ' · ' + lg.sertifikasi.bersertifikat + ' dari ' + lg.sertifikasi.total + ' petugas' : '') + '</span></div></div>');
    var dok = (lg.dokumen || []).map(function (x) { var u = x.tautan && !x.berkas ? x.tautan : '#/dok/' + x.id; return '<a class="pub-dok" href="' + esc(u) + '"' + (/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : '') + '><b>' + esc(x.jenis) + '</b> ' + esc(x.judul) + '</a>'; }).join('');
    if (!kartu.length && !dok) return '';
    return '<h3>' + esc(T('Legalitas & keamanan pangan')) + '</h3><div class="pub-legal-grid">' + kartu.join('') + '</div>' + (dok ? '<div class="pub-dok-daftar">' + dok + '</div>' : '');
  };
})(window.Portal);
