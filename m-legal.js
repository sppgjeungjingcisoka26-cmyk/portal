/* Portal SPPG — Legalitas dapur (SLHS, halal, NIB, …), sertifikat petugas (keamanan pangan), pustaka SOP & juknis.
 * Pengelola: Pengaturan › Legalitas & SOP. Petugas: Profil Saya › Sertifikat & SOP. Website publik: lencana legalitas (tanpa nama petugas).
 * Tidak ada nama SPPG atau data orang di berkas ini; semua dari database. */
(function (P) {
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.A || {};
  var T = function (s) { return P.t ? P.t(s) : s; };
  var JENIS_L = [['SLHS', 'SLHS (Laik Higiene Sanitasi)'], ['HALAL', 'Sertifikat Halal'], ['NIB', 'NIB'], ['PIRT', 'PIRT'], ['LAINNYA', 'Lainnya']];
  var JENIS_D = [['SOP', 'SOP'], ['JUKNIS', 'Juknis'], ['PEDOMAN', 'Pedoman'], ['PERATURAN', 'Peraturan'], ['LAINNYA', 'Lainnya']];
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

  // ================= PENGATURAN › LEGALITAS & SOP =================
  P.PENGATURAN.legalitas = ['Legalitas & SOP', function (w, ubah, tabAwal) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('legal', {}).then(function (d) {
      if (!d.kelola) { w.innerHTML = P.kosong('Hanya untuk pengelola', 'Sertifikat Anda ada di Profil Saya.'); return; }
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

  function tabLisensi(w, d, ubah, segar) {
    w.innerHTML = (d.lisensi.length ? d.lisensi.map(function (x) {
      var s = ST[x.status] || ST.TETAP;
      return '<div class="kartu lg-item"><div class="baris antara" style="gap:8px;flex-wrap:wrap"><div><b>' + esc(x.nama) + '</b> ' + lenc(s[0], s[1]) + (x.publik === 'TIDAK' ? ' ' + lenc('tidak di website') : '') +
        '<div class="kecil mute">' + esc([x.nomor && 'No. ' + x.nomor, x.penerbit, x.terbit && 'terbit ' + tgl(x.terbit), x.berlaku_sampai && 'berlaku s.d. ' + tgl(x.berlaku_sampai) + ' (' + sisaTeks(x) + ')'].filter(Boolean).join(' · ')) + '</div></div>' +
        '<div class="baris">' + bukaTautan(x.tautan) + (ubah ? '<button class="btn kecil" data-ubah="' + esc(x.id) + '">Ubah</button>' : '') + '</div></div></div>';
    }).join('') : P.kosong('Belum ada lisensi', 'Tambahkan SLHS, sertifikat halal, NIB, atau izin lain beserta masa berlakunya.')) +
      (ubah ? '<div class="baris" style="margin-top:12px"><button class="btn utama" id="lg_tambah">+ Tambah lisensi</button></div>' : '');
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
          '<div class="kecil mute">' + esc([x.nomor, x.versi && 'versi ' + x.versi, x.berlaku && 'berlaku ' + tgl(x.berlaku), x.divisi_id ? 'divisi ' + (div[x.divisi_id] || '') : 'semua divisi'].filter(Boolean).join(' · ')) + '</div>' +
          (x.ringkas ? '<p class="kecil" style="margin:6px 0 0">' + esc(x.ringkas) + '</p>' : '') + '</div>' +
          '<div class="baris">' + bukaTautan(x.tautan, 'Buka') + (ubah ? '<button class="btn kecil" data-dok="' + esc(x.id) + '">Ubah</button>' : '') + '</div></div></div>';
      }).join('');
    }).join('') : P.kosong('Belum ada SOP atau juknis', 'Tambahkan tautan berkas (Drive/PDF). Petugas membacanya di Profil Saya.')) +
      (ubah ? '<div class="baris" style="margin-top:12px"><button class="btn utama" id="dk_tambah">+ Tambah SOP / juknis</button></div>' : '');
    var formD = function (x) {
      x = x || {};
      P.lembar({ judul: x.id ? 'Ubah dokumen' : 'Tambah SOP / juknis', isi:
        pilih('d_jenis', 'Jenis', JENIS_D, x.jenis || 'SOP') + isian('d_judul', 'Judul', x.judul, { wajib: 1, ph: 'Mis. SOP Pengolahan Makanan' }) +
        '<div class="baris" style="gap:10px">' + isian('d_nomor', 'Nomor', x.nomor) + isian('d_versi', 'Versi/revisi', x.versi) + '</div>' +
        isian('d_berlaku', 'Berlaku sejak', x.berlaku, { t: 'd' }) + isian('d_tautan', 'Tautan berkas', x.tautan, { t: 'u', wajib: 1, ph: 'https://drive.google.com/…' }) +
        pilih('d_divisi', 'Untuk divisi', d.divisi.map(function (v) { return [v.id, v.nama]; }), x.divisi_id || '', 'Semua divisi') +
        pilih('d_untuk', 'Siapa yang bisa membaca', [['SEMUA', 'Semua petugas'], ['PENGELOLA', 'Hanya pengelola']], x.untuk || 'SEMUA') +
        pilih('d_publik', 'Tampil di website publik', [['TIDAK', 'Tidak'], ['YA', 'Ya']], x.publik || 'TIDAK') +
        (x.id ? pilih('d_status', 'Status', [['AKTIF', 'Aktif'], ['ARSIP', 'Arsip (versi lama)']], x.status || 'AKTIF') : '') +
        isian('d_ringkas', 'Ringkasan (opsional)', x.ringkas, { t: 'tp' }),
        tombol: (x.id ? [{ label: 'Hapus', kelas: 'bahaya', klik: function (l2) { P.konfirmasi('Hapus dokumen ini?', '', 'Hapus').then(function (y) { if (y) P.api('legal', { aksi: 'hapusDokumen', id: x.id }).then(function () { l2.tutup(); segar('dokumen'); }, P.galat); }); } }] : []).concat([
          { label: 'Batal', klik: function (l2) { l2.tutup(); } },
          { label: 'Simpan', kelas: 'utama', klik: function (l2, b) {
            var r = l2.root;
            if (!nilai(r, 'd_judul') || !nilai(r, 'd_tautan')) return P.toast('Judul dan tautan wajib diisi.', true);
            P.sibuk(b, true);
            P.api('legal', { aksi: 'simpanDokumen', id: x.id, data: { jenis: nilai(r, 'd_jenis'), judul: nilai(r, 'd_judul'), nomor: nilai(r, 'd_nomor'), versi: nilai(r, 'd_versi'), berlaku: nilai(r, 'd_berlaku'), tautan: nilai(r, 'd_tautan'), divisi_id: nilai(r, 'd_divisi'), untuk: nilai(r, 'd_untuk'), publik: nilai(r, 'd_publik'), status: nilai(r, 'd_status') || 'AKTIF', ringkas: nilai(r, 'd_ringkas') } })
              .then(function () { l2.tutup(); P.toast('Dokumen tersimpan.'); segar('dokumen'); }, function (e) { P.sibuk(b, false); P.galat(e); });
          } }]) });
    };
    var bt = $('#dk_tambah', w); if (bt) bt.onclick = function () { formD(); };
    $$('[data-dok]', w).forEach(function (b) { b.onclick = function () { formD(d.dokumen.filter(function (x) { return x.id === b.dataset.dok; })[0]); }; });
  }

  // ================= PROFIL SAYA › SERTIFIKAT & SOP =================
  P.SAYA.push(function (main) {
    var k = document.createElement('div'); k.className = 'kartu'; k.style.marginTop = '14px'; k.id = 'saya_legal';
    k.innerHTML = '<h2>' + esc(T('Sertifikat & SOP')) + '</h2><div class="kerangka"></div>';
    main.appendChild(k);
    P.api('legal', { aksi: 'saya' }).then(function (d) {
      var s = d.sertifikat, dk = d.dokumen;
      k.innerHTML = '<h2>' + esc(T('Sertifikat & SOP')) + '</h2>' +
        (s.length ? s.map(function (x) { var st = ST[x.status] || ST.TETAP; return '<div class="item-ap"><div><b>' + esc(x.nama || 'Sertifikat') + '</b><span class="kecil mute">' + esc([x.nomor && 'No. ' + x.nomor, x.penerbit, x.selesai && tgl(x.selesai)].filter(Boolean).join(' · ')) + '</span></div>' + (x.status !== 'TETAP' ? lenc(st[0], st[1]) : '') + bukaTautan(x.tautan, 'Lihat') + '</div>'; }).join('')
          : '<p class="kecil mute">Belum ada sertifikat tercatat. Bila sudah punya sertifikat keamanan pangan, serahkan berkasnya ke Admin.</p>') +
        (dk.length ? '<h3 style="margin:14px 0 6px">' + esc(T('SOP & juknis')) + '</h3>' + dk.map(function (x) { return '<div class="item-ap"><div><b>' + esc(x.judul) + '</b><span class="kecil mute">' + esc([x.jenis, x.nomor, x.versi && 'versi ' + x.versi].filter(Boolean).join(' · ')) + '</span></div>' + bukaTautan(x.tautan, 'Baca') + '</div>'; }).join('') : '');
    }, function () { k.remove(); });
  });

  // ================= WEBSITE PUBLIK: lencana legalitas =================
  /** Dipanggil halaman publik (#/info) dengan r.sppg.legal; hanya jumlah petugas, tanpa nama. */
  P.legalPublik = function (lg) {
    if (!lg) return '';
    var ik = { SLHS: '🧼', HALAL: '☪️', NIB: '🏢', PIRT: '🏷️', LAINNYA: '📄' };
    var lis = lg.lisensi.filter(function (x) { return x.status !== 'HABIS'; });
    var kartu = lis.map(function (x) {
      return '<div class="kartu pub-legal"><span class="pub-legal-ik" aria-hidden="true">' + (ik[x.jenis] || '📄') + '</span><div><b>' + esc(x.nama) + '</b>' +
        '<span class="kecil mute">' + esc([x.nomor && 'No. ' + x.nomor, x.penerbit].filter(Boolean).join(' · ')) + '</span>' +
        (x.berlaku_sampai ? '<span class="kecil">Berlaku s.d. ' + esc(tgl(x.berlaku_sampai)) + '</span>' : '') + (x.tautan ? '<a class="kecil" href="' + esc(x.tautan) + '" target="_blank" rel="noopener">Lihat sertifikat</a>' : '') + '</div></div>';
    });
    if (lg.sertifikasi && lg.sertifikasi.bersertifikat) kartu.push('<div class="kartu pub-legal"><span class="pub-legal-ik" aria-hidden="true">🎓</span><div><b>' + lg.sertifikasi.bersertifikat + ' ' + esc(T('penjamah pangan bersertifikat')) + '</b><span class="kecil mute">' + esc(T('Kursus keamanan pangan siap saji')) + (lg.sertifikasi.total ? ' · ' + lg.sertifikasi.bersertifikat + ' dari ' + lg.sertifikasi.total + ' petugas' : '') + '</span></div></div>');
    var dok = (lg.dokumen || []).map(function (x) { return '<a class="pub-dok" href="' + esc(x.tautan) + '" target="_blank" rel="noopener"><b>' + esc(x.jenis) + '</b> ' + esc(x.judul) + '</a>'; }).join('');
    if (!kartu.length && !dok) return '';
    return '<h3>' + esc(T('Legalitas & keamanan pangan')) + '</h3><div class="pub-legal-grid">' + kartu.join('') + '</div>' + (dok ? '<div class="pub-dok-daftar">' + dok + '</div>' : '');
  };
})(window.Portal);
