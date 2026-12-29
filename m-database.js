/* Pengaturan › Database (Admin): daftar spreadsheet database, folder Google Drive, kerapian, cadangan, arsip otomatis, akses staf. */
(function () {
  'use strict';
  var P = window.Portal; if (!P) return;
  var esc = P.esc, $ = P.$, api = P.api, toast = P.toast, galat = P.galat, sibuk = P.sibuk;

  var IKON_DB = { UTAMA: '🗂️', MENU: '🥗', PENERIMA: '👶', OPERASIONAL: '🗓️', ARSIP: '📦' };
  var IKON_DRIVE = { INDUK: '📁', DB: '🗄️', ARSIP: '📦', CADANGAN: '🛟', BERKAS: '🖼️', NOTA: '🧾' };

  function angka(n) { return Number(n || 0).toLocaleString('id-ID'); }
  function saranHtml(s) {
    if (!s || !s.length) return '<span class="kecil mute">Hanya Admin</span>';
    return s.map(function (x) { return '<span class="lencana">' + esc(x.nama) + ' · ' + (x.tingkat === 'ubah' ? 'ubah' : 'lihat') + '</span>'; }).join(' ');
  }

  function kartuDb(x, i) {
    var persen = x.persen || 0, warnaBatang = persen > 70 ? 'var(--merah)' : persen > 40 ? 'var(--kuning)' : x.warna;
    var baris = (x.lembar || []).reduce(function (a, l) { return a + (l.baris || 0); }, 0);
    var aksesNyata = x.akses ? (x.akses.ubah.length + x.akses.lihat.length) : 0;
    var h = '<div class="kartu kartu-db" style="border-top:4px solid ' + esc(x.warna) + '">' +
      '<div class="baris antara"><h2 style="margin:0">' + (IKON_DB[x.kunci] || '🗂️') + ' ' + esc(x.nama) + '</h2>' +
      (x.belum ? '<span class="lencana kuning">Masih di Database Utama</span>' : '<span class="lencana hijau">Terpisah</span>') + '</div>' +
      '<p class="kecil mute" style="margin:6px 0 10px">' + esc(x.isi) + '</p>';
    if (!x.belum) {
      h += '<div class="baris antara kecil"><span>' + angka(baris) + ' baris data · ' + (x.lembar || []).length + ' lembar</span><b>' + persen + '%</b></div>' +
        '<div class="batang" style="margin:4px 0 10px"><i style="width:' + Math.max(1, Math.min(100, persen)) + '%;background:' + warnaBatang + '"></i></div>';
    }
    h += '<details class="kecil" style="margin-bottom:10px"><summary>Lembar di dalamnya</summary><div class="db-lembar">' + (x.lembar || []).map(function (l) {
      return '<span>' + esc(l.nama) + (l.baris === null ? '' : ' <b>' + angka(l.baris) + '</b>') + '</span>';
    }).join('') + '</div></details>' +
      '<div class="kecil" style="margin-bottom:10px"><span class="mute">Saran akses staf:</span> ' + saranHtml(x.saran) +
      (aksesNyata ? '<br><span class="mute">Sudah dibagikan ke ' + aksesNyata + ' orang</span>' : '') + '</div><div class="baris" style="flex-wrap:wrap;gap:6px">';
    if (x.belum) h += '<button class="btn utama" data-db="pisah" data-i="' + i + '">Pisahkan sekarang</button>';
    else {
      h += '<a class="btn utama" target="_blank" rel="noopener" href="' + esc(x.url) + '">Buka spreadsheet</a>' +
        '<button class="btn" data-db="rapikan" data-i="' + i + '">Rapikan</button>' +
        (x.saran && x.saran.length ? '<button class="btn" data-db="bagikan" data-i="' + i + '">Bagikan sesuai saran</button>' : '');
    }
    return h + '</div></div>';
  }

  function vDatabase(w) {
    w.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
    api('dbInfo').then(function (d) {
      var dbTerpisah = d.db.filter(function (x) { return !x.belum; });
      var hasilArsip = Object.keys(d.arsip.hasil || {}).map(function (k) { return k + ' ' + d.arsip.hasil[k]; }).join(', ');
      w.innerHTML =
        '<div class="pesan info">Database portal dibagi menurut isinya agar cepat dan mudah dibuka. Semua tetap tersambung: portal membaca dan menulis ke spreadsheet yang tepat secara otomatis. ' +
          'Ubah data sebaiknya lewat portal; bila mengubah langsung di spreadsheet, tekan <b>Segarkan data</b> agar langsung tampil.</div>' +
        '<div class="kartu" style="margin-top:14px"><div class="baris antara"><h2 style="margin:0">Spreadsheet</h2><span class="kecil mute">' + dbTerpisah.length + ' dari ' + d.db.length + ' terpisah</span></div>' +
          '<div class="baris" style="flex-wrap:wrap;gap:6px;margin-top:10px">' +
          '<button class="btn" data-db="segarkan">Segarkan data</button><button class="btn" data-db="cadangkan">Cadangkan sekarang</button>' +
          '<button class="btn" data-db="arsipkan">Arsipkan sekarang</button><button class="btn" data-db="rampingkan">Rampingkan sel kosong</button><button class="btn" data-db="rapikanSemua">Rapikan semua</button></div>' +
          '<p class="kecil mute" style="margin:10px 0 0">Cadangan terakhir: <b>' + esc(d.cadanganTerakhir || 'belum ada') + '</b> · Dirapikan: <b>' + esc(d.rapiTerakhir || 'belum') + '</b></p></div>' +
        '<div class="kartu" style="margin-top:14px"><div class="baris antara"><h2 style="margin:0">🔄 Pembaruan otomatis</h2>' +
          (d.rapiPerlu ? '<span class="lencana kuning">Dirapikan otomatis malam ini</span>' : '<span class="lencana hijau">Sudah rapi</span>') + '</div>' +
          '<p class="kecil mute" style="margin:6px 0 10px">Setiap ada pembaruan portal, lembar dan kolom baru ditambahkan otomatis ke database yang tepat, lalu semua database dirapikan otomatis tiap malam setelah cadangan (catatan judul, pilihan, perlindungan kolom sistem, Petunjuk, Ringkasan). Data tidak pernah dihapus otomatis.</p>' +
          '<div class="kecil">Struktur database versi <b>' + esc(d.skema) + '</b> · portal server <b>' + esc(d.versi) + '</b></div>' +
          ((d.riwayat || []).length ? '<details class="kecil" style="margin-top:8px"><summary>Riwayat pembaruan (' + d.riwayat.length + ')</summary><div class="daftar" style="margin-top:8px">' + d.riwayat.map(function (r) {
            var kol = Object.keys(r.kolom || {}).map(function (t) { return t + ': ' + r.kolom[t].join(', '); });
            return '<div><b>' + esc(r.waktu) + '</b> · versi ' + esc(r.versi) + ' (struktur ' + esc(r.skema) + ')<br>' + (r.tabel && r.tabel.length ? 'Lembar baru: ' + esc(r.tabel.join(', ')) + '<br>' : '') + (kol.length ? 'Kolom baru — ' + esc(kol.join(' · ')) : (r.tabel && r.tabel.length ? '' : 'Tanpa perubahan struktur')) + '</div>';
          }).join('') + '</div></details>' : '') +
          '<div class="baris" style="gap:6px;margin-top:10px"><button class="btn" data-db="usang">Periksa bagian usang</button></div></div>' +
        '<div class="grid-db">' + d.db.map(kartuDb).join('') + '</div>' +
        '<div class="kartu" style="margin-top:14px"><h2>📦 Arsip otomatis</h2><p class="kecil mute" style="margin:0 0 8px">Tiap malam setelah cadangan (23.30): presensi, jadwal, izin & koreksi lebih dari 90 hari (yang periode insentifnya sudah disahkan), konfirmasi penerimaan lebih dari 90 hari, dokumen selesai/batal dan catatan perubahan lebih dari 180 hari dipindah ke spreadsheet <b>Arsip &lt;tahun&gt;</b>. ' +
          'Data arsip tetap bisa dilihat: buka tanggal lama di jadwal/rekap, atau cek keaslian dokumen. Arsip hanya dibaca, tidak bisa diubah.</p>' +
          '<p class="kecil" style="margin:0">Terakhir: <b>' + esc(d.arsip.terakhir || 'belum pernah') + '</b>' + (hasilArsip ? ' · dipindah: ' + esc(hasilArsip) : '') + '</p></div>' +
        '<div class="kartu" style="margin-top:14px"><h2>Folder Google Drive</h2><p class="kecil mute" style="margin:0 0 10px">Berkas (foto, lampiran, cadangan, nota) disimpan di Google Drive, terpisah dari spreadsheet.</p>' +
          '<div class="daftar-drive">' + d.drive.map(function (f, i) {
            return '<div class="item-drive"><span class="ikon-drive">' + (IKON_DRIVE[f.kunci] || '📁') + '</span><div style="flex:1;min-width:0"><b>' + esc(f.nama) + '</b><div class="kecil mute">' + esc(f.isi) + '</div>' +
              '<div class="kecil" style="margin-top:4px">' + saranHtml(f.saran) + '</div></div>' +
              '<div class="baris" style="gap:6px;flex-wrap:wrap;justify-content:flex-end"><a class="btn kecil" target="_blank" rel="noopener" href="' + esc(f.url) + '">Buka</a>' +
              (f.saran && f.saran.length ? '<button class="btn kecil" data-db="bagikanFolder" data-f="' + esc(f.kunci) + '">Bagikan</button>' : '') + '</div></div>';
          }).join('') + '</div></div>' +
        '<div class="kartu" style="margin-top:14px"><h2>Siapa yang boleh membuka</h2><p class="kecil mute" style="margin:0">Admin pemilik semua database. Staf hanya diberi akses <b>lihat</b> ke database yang dibutuhkan pekerjaannya (lihat saran di tiap kartu); perubahan tetap lewat portal agar tercatat. ' +
          'Database Penerima berisi NIK anak dan ibu, jadi hanya Admin (dan Kepala SPPG untuk dilihat). Cadangan dan Berkas hanya Admin. Tombol Bagikan memakai email di data diri staf; staf tanpa email akan disebutkan.</p></div>';
      w.querySelectorAll('[data-db]').forEach(function (b) {
        b.onclick = function () { jalankan(b, d, w); };
      });
    }, function (e) { P.gagalMuat(w, e, function () { vDatabase(w); }); });
  }

  function rapikanBerulang(isi, b) {
    return api('dbAksi', isi).then(function (h) {
      if (h && h.lanjut) { b.textContent = 'Merapikan… ' + h.selesai + '/' + h.total; return rapikanBerulang(isi, b); }
      return h;
    });
  }

  function jalankan(b, d, w) {
    var a = b.dataset.db, x = d.db[b.dataset.i];
    var tanya = {
      pisah: x && x.kunci === 'AUDIT' ? ['Pasang susunan 5 database?', 'Portal mencadangkan semua database dulu, lalu memindahkan AUDIT dan LOG_GALAT dari Database Operasional ke Database Audit & Arsip yang baru, serta SPS, SPS_KPM, dan RITASE ke Database Penerima Manfaat. Jumlah baris dicek; lembar lama tidak dihapus, hanya disembunyikan. Butuh ±1–3 menit; sebaiknya tidak ada yang mengisi data.', 'Pasang'] : x && ['Pisahkan ' + x.nama + '?', 'Portal membuat cadangan dulu, lalu memindahkan lembar ' + (x.lembar || []).map(function (l) { return l.nama; }).join(', ') + ' ke spreadsheet baru. Selama beberapa menit sebaiknya tidak ada yang mengisi data.', 'Pisahkan'],
      arsipkan: ['Arsipkan sekarang?', 'Data lama dipindah ke spreadsheet Arsip per tahun (cadangan malam tetap berjalan). Proses ini aman diulang.', 'Arsipkan'],
      rampingkan: ['Rampingkan?', 'Baris dan kolom kosong di ujung tiap lembar dibuang (disisakan 200 baris). Isi data tidak berubah.', 'Rampingkan'],
      bagikan: x && ['Bagikan ' + x.nama + '?', 'Akses lihat diberikan ke: ' + (x.saran || []).map(function (s) { return s.nama; }).join(', ') + '. Google akan mengirim email pemberitahuan ke mereka.', 'Bagikan'],
      bagikanFolder: ['Bagikan folder?', 'Akses lihat diberikan sesuai saran. Google akan mengirim email pemberitahuan ke mereka.', 'Bagikan']
    }[a];
    if (a === 'usang') {
      sibuk(b, true);
      return api('dbAksi', { aksi: 'usang' }).then(function (u) {
        sibuk(b, false);
        var aman = u.kolom.filter(function (k) { return !k.terisi; }).length + u.pengaturan.length;
        var isi = '<p class="kecil mute">Bagian yang tidak lagi dipakai portal versi ini.</p>' +
          '<h3>Kolom usang</h3>' + (u.kolom.length ? '<ul class="kecil">' + u.kolom.map(function (k) { return '<li>' + esc(k.db + ' › ' + k.lembar + ' › ' + k.kolom) + (k.terisi ? ' — <b>berisi ' + k.terisi + ' data, dibiarkan</b>' : ' — kosong, aman dihapus') + '</li>'; }).join('') + '</ul>' : '<p class="kecil">Tidak ada.</p>') +
          '<h3>Pengaturan tanpa pemakai</h3>' + (u.pengaturan.length ? '<p class="kecil">' + esc(u.pengaturan.join(', ')) + '</p>' : '<p class="kecil">Tidak ada.</p>') +
          '<h3>Lembar asing / ganda</h3>' + (u.lembar.length ? '<ul class="kecil">' + u.lembar.map(function (l) { return '<li>' + esc(l.db + ' › ' + l.lembar) + (l.ganda ? ' (salinan lama setelah dipisah)' : '') + ' — dibiarkan, periksa manual</li>'; }).join('') + '</ul>' : '<p class="kecil">Tidak ada.</p>');
        P.lembar({ judul: 'Bagian usang', isi: isi, tombol: aman ? [{ label: 'Tutup', klik: function (l) { l.tutup(); } }, { label: 'Bersihkan ' + aman + ' bagian aman', kelas: 'utama', klik: function (l, bt) {
          P.konfirmasi('Bersihkan bagian usang?', 'Portal membuat cadangan semua database dulu, lalu menghapus kolom usang yang kosong dan pengaturan tanpa pemakai. Kolom yang berisi data dan lembar asing tidak disentuh.', 'Bersihkan').then(function (ya) {
            if (!ya) return; sibuk(bt, true);
            api('dbAksi', { aksi: 'bersihkan' }).then(function (h) { l.tutup(); toast('Dibersihkan: ' + (h.dihapus.kolom.length + h.dihapus.pengaturan.length) + ' bagian. Cadangan sudah dibuat.'); vDatabase(w); }, function (e) { sibuk(bt, false); galat(e); });
          });
        } }] : [{ label: 'Tutup', klik: function (l) { l.tutup(); } }] });
      }, function (e) { sibuk(b, false); galat(e); });
    }
    var mulai = tanya ? P.konfirmasi(tanya[0], tanya[1], tanya[2]) : Promise.resolve(true);
    mulai.then(function (ya) {
      if (!ya) return;
      sibuk(b, true);
      var kerja;
      if (a === 'rapikanSemua') {
        var urut = d.db.filter(function (y) { return !y.belum; });
        kerja = urut.reduce(function (p, y) { return p.then(function () { b.textContent = 'Merapikan ' + y.nama + '…'; return rapikanBerulang({ aksi: 'rapikan', kelompok: y.kunci, tahun: y.tahun }, b); }); }, Promise.resolve()).then(function () { return api('dbAksi', { aksi: 'tandaiRapi' }).catch(function () {}); }).then(function () { return { pesan: 'Semua database dirapikan.' }; });
      } else if (a === 'rapikan') kerja = rapikanBerulang({ aksi: 'rapikan', kelompok: x.kunci, tahun: x.tahun }, b);
      else if (a === 'pisah') kerja = api('dbAksi', { aksi: 'pisah', kelompok: x.kunci });
      else if (a === 'bagikan') kerja = api('dbAksi', { aksi: 'bagikan', kelompok: x.kunci, tahun: x.tahun });
      else if (a === 'bagikanFolder') kerja = api('dbAksi', { aksi: 'bagikan', folder: b.dataset.f });
      else kerja = api('dbAksi', { aksi: a });
      kerja.then(function (h) {
        sibuk(b, false);
        if (a === 'bagikan' || a === 'bagikanFolder') {
          P.lembar({ judul: 'Hasil berbagi', isi: '<p>Dibagikan (lihat): ' + (h.dibagikan.length ? esc(h.dibagikan.join(', ')) : '—') + '</p>' +
            (h.tanpaEmail.length ? '<p class="kecil">Belum bisa (email belum diisi di data diri): ' + esc(h.tanpaEmail.join(', ')) + '</p>' : ''), tombol: [{ label: 'Tutup', klik: function (l) { l.tutup(); } }] });
        } else if (a === 'arsipkan') {
          var n = Object.keys(h.hasil || {}).map(function (k) { return k + ' ' + h.hasil[k]; });
          toast(n.length ? 'Diarsipkan: ' + n.join(', ') : 'Belum ada data yang perlu diarsipkan.');
        } else if (a === 'rampingkan') {
          var hemat = Object.keys(h.sel || {}).reduce(function (s, k) { return s + (h.sel[k].sebelum - h.sel[k].sesudah); }, 0);
          toast('Dirampingkan: ' + angka(hemat) + ' sel kosong dibuang.');
        } else toast((h && h.pesan) || (a === 'pisah' ? x.nama + ' sudah terpisah.' : a === 'rapikan' ? x.nama + ' dirapikan.' : 'Selesai.'));
        if (a !== 'segarkan' && a !== 'cadangkan') vDatabase(w);
      }, function (e) { sibuk(b, false); galat(e); });
    });
  }

  P.PENGATURAN.database = ['Database', vDatabase, function () { return P.S.sesi && P.S.sesi.admin; }];
})();
