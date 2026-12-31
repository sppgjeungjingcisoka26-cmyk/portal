/* Portal SPPG — Rapor kinerja relawan, relawan teladan, permintaan surat (paklaring, keterangan aktif, sertifikat). */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  var WARNA = { 'Sangat baik': 'hijau', Baik: 'biru', Cukup: 'kuning', 'Perlu pembinaan': 'merah' };
  var KOMP = [['kehadiran', 'Kehadiran', 30], ['ketepatan', 'Ketepatan waktu', 20], ['disiplin', 'Disiplin', 10], ['koordinator', 'Penilaian koordinator', 30], ['tugas', 'Tugas & ceklis', 10]];
  var SURAT = [['PAKLARING', 'Surat keterangan kerja (paklaring)', 'Untuk melamar kerja setelah selesai bertugas.'], ['SK_AKTIF', 'Surat keterangan aktif', 'Untuk bank, beasiswa, atau administrasi lain.'], ['SERTIFIKAT_RELAWAN', 'Sertifikat penghargaan', 'Tanda terima kasih atas pengabdian Anda.']];

  function cincin(skor, ukuran) {
    var u = ukuran || 92, r = u / 2 - 7, k = 2 * Math.PI * r, w = skor >= 85 ? 'var(--hijau)' : skor >= 70 ? 'var(--utama)' : skor >= 55 ? 'var(--kuning)' : 'var(--merah)';
    return '<svg class="cincin" viewBox="0 0 ' + u + ' ' + u + '" width="' + u + '" height="' + u + '" role="img" aria-label="Skor ' + skor + '"><circle cx="' + u / 2 + '" cy="' + u / 2 + '" r="' + r + '" fill="none" stroke="var(--lembut)" stroke-width="8"/>' +
      '<circle cx="' + u / 2 + '" cy="' + u / 2 + '" r="' + r + '" fill="none" stroke="' + w + '" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + (k * skor / 100).toFixed(1) + ' ' + k.toFixed(1) + '" transform="rotate(-90 ' + u / 2 + ' ' + u / 2 + ')"/>' +
      '<text x="50%" y="52%" text-anchor="middle" dominant-baseline="middle" font-size="' + Math.round(u / 3.4) + '" font-weight="800" fill="currentColor">' + skor + '</text></svg>';
  }
  function komponenHtml(x) {
    return KOMP.map(function (c) {
      var v = x.komponen[c[0]];
      return '<div class="komp"><div class="baris antara kecil"><span>' + c[1] + '</span><b>' + v + ' / ' + c[2] + '</b></div><div class="batang"><i style="width:' + Math.round(v * 100 / c[2]) + '%"></i></div></div>';
    }).join('');
  }

  /** Lembar rapor seseorang (relawan sendiri atau dari layar Penilaian). */
  function bukaRapor(orangId) {
    var l = P.lembar({ judul: 'Rapor kinerja', isi: '<div class="kerangka"></div><div class="kerangka"></div>' });
    P.api('raporRelawan', orangId ? { orang_id: orangId } : {}).then(function (r) {
      l.root.querySelector('h2').textContent = 'Rapor · ' + r.nama;
      var b = r.bulan[0], t = r.triwulan;
      l.bd.innerHTML = (b ? '<div class="rapor-kepala">' + cincin(b.skor) + '<div><span class="kecil mute">' + esc(b.nama) + '</span><div style="margin:2px 0 4px">' + A.lencana(b.kategori, WARNA[b.kategori]) +
          (b.tren !== null ? ' <span class="kecil ' + (b.tren >= 0 ? 'hijau-t' : 'merah-t') + '">' + (b.tren >= 0 ? '▲ ' : '▼ ') + Math.abs(b.tren) + ' dari bulan lalu</span>' : '') + '</div>' +
          '<span class="kecil mute">' + esc([r.divisi, r.jabatan].filter(Boolean).join(' · ')) + ' · hadir ' + b.hadir + ' dari ' + b.wajib + ' hari wajib' + (b.terlambat ? ' · terlambat ' + b.terlambat : '') + '</span></div></div>' +
          '<div class="kartu" style="margin-top:12px">' + komponenHtml(b) + '</div>' + (b.catatan ? '<p class="kecil" style="margin-top:10px"><b>Catatan koordinator:</b> ' + esc(b.catatan) + '</p>' : '')
        : P.kosong('Belum ada rapor', 'Rapor muncul setelah ada jadwal dan kehadiran.')) +
        (r.bulan.length > 1 ? '<h3 style="margin-top:16px">Enam bulan terakhir</h3><div class="tren-bulan">' + r.bulan.slice().reverse().map(function (x) {
          return '<div><i style="height:' + Math.max(6, x.skor) + '%" class="' + (WARNA[x.kategori] || '') + '"></i><b>' + x.skor + '</b><span>' + esc(x.nama.slice(0, 3)) + '</span></div>';
        }).join('') + '</div>' : '') +
        (t ? '<div class="kartu" style="margin-top:14px"><div class="baris antara"><div><b>' + esc(t.nama) + '</b><div class="kecil mute">Rapor triwulan menjadi dasar perpanjangan PKS dan paklaring.</div></div><div style="text-align:right"><div class="angka" style="font-size:24px">' + t.skor + '</div>' + A.lencana(t.kategori, WARNA[t.kategori]) + '</div></div>' +
          (r.bolehDokumen ? '<button class="btn" id="rp_dok" style="margin-top:10px">Buat rapor triwulan bertanda tangan</button>' : '') + '</div>' : '') +
        '<p class="kecil mute" style="margin-top:12px">Skor 0–100: kehadiran 30, ketepatan waktu 20, disiplin 10, penilaian koordinator 30, tugas dan ceklis 10. Kategori: ≥85 Sangat baik, ≥70 Baik, ≥55 Cukup.</p>';
      var db = $('#rp_dok', l.bd); if (db) db.onclick = function () {
        P.sibuk(db, true);
        P.api('raporDokumen', { orang_id: r.orang_id }).then(function (x) { l.tutup(); P.toast('Rapor dibuat. Menunggu tanda tangan Koordinator dan Kepala SPPG.'); A.lihatDok && A.lihatDok(x.id); }, function (e) { P.sibuk(db, false); P.galat(e); });
      };
    }, function (e) { l.bd.innerHTML = '<div class="pesan galat">' + esc(e.pesan) + '</div>'; });
  }

  function mintaSurat(selesai) {
    var l = P.lembar({ judul: 'Minta surat', isi: '<div class="daftar">' + SURAT.map(function (x, i) {
      return '<label class="item"><input type="radio" name="ms_j" value="' + x[0] + '"' + (i ? '' : ' checked') + ' style="width:22px;min-height:22px;flex:none"><span class="t"><b>' + esc(x[1]) + '</b><span>' + esc(x[2]) + '</span></span></label>';
    }).join('') + '</div><label class="f" style="margin-top:12px"><span>Keperluan</span><input id="ms_k" placeholder="Mis. pengajuan beasiswa anak"><small>Wajib untuk surat keterangan aktif.</small></label>' +
      '<p class="kecil mute">Admin memeriksa, Kepala SPPG menandatangani digital, lalu Anda bisa mengunduh PDF-nya di sini.</p>',
      tombol: [{ label: 'Batal', klik: function (x) { x.tutup(); } }, { label: 'Kirim permintaan', kelas: 'utama', klik: function (x, b) {
        P.sibuk(b, true);
        P.api('suratMinta', { jenis: ($('input[name=ms_j]:checked', x.root) || {}).value, keperluan: $('#ms_k', x.root).value }).then(function () { x.tutup(); P.toast('Permintaan terkirim ke Admin.'); selesai(); }, function (e) { P.sibuk(b, false); P.galat(e); });
      } }] });
    return l;
  }

  // ---------- Profil Saya: rapor dan surat ----------
  P.SAYA.push(function (main) {
    var w = $('#saya_rapor', main); if (!w || !P.S.sesi.relawan) return;
    w.innerHTML = '<div class="kartu" style="margin-top:14px"><div class="baris antara"><h2 style="margin:0">Rapor & surat</h2><button class="btn kecil" id="sr_r">Lihat rapor</button></div><div id="sr_isi"><div class="kerangka"></div></div></div>';
    $('#sr_r', w).onclick = function () { bukaRapor(); };
    function muat() {
      Promise.all([P.api('raporRelawan', {}), P.api('suratSaya', {})]).then(function (x) {
        var b = x[0].bulan[0], s = x[1];
        $('#sr_isi', w).innerHTML = (b ? '<div class="rapor-kepala" style="margin-top:10px">' + cincin(b.skor, 72) + '<div><b>' + esc(b.nama) + '</b><div>' + A.lencana(b.kategori, WARNA[b.kategori]) + '</div><span class="kecil mute">Hadir ' + b.hadir + ' dari ' + b.wajib + ' hari wajib</span></div></div>' : '<p class="mute kecil">Rapor muncul setelah ada jadwal.</p>') +
          '<h3 style="margin-top:14px">Surat saya</h3>' + (s.length ? '<div class="daftar">' + s.map(function (y) {
            var st = y.status === 'BARU' ? ['Diproses', 'kuning'] : y.status === 'DITOLAK' ? ['Ditolak', 'merah'] : y.dokStatus === 'SELESAI' ? ['Siap diunduh', 'hijau'] : ['Menunggu tanda tangan', 'biru'];
            return '<button class="item" ' + (y.dokumen_id ? 'data-dok="' + esc(y.dokumen_id) + '"' : 'disabled') + '><span class="inisial">' + P.ikon('dokumen') + '</span><span class="t"><b>' + esc(y.nama) + '</b><span>' + esc([y.nomor, y.keperluan, y.catatan].filter(Boolean).join(' · ') || P.tglIndo(String(y.waktu).slice(0, 10))) + '</span></span>' + A.lencana(st[0], st[1]) + '</button>';
          }).join('') + '</div>' : '<p class="mute kecil">Belum ada.</p>') + '<button class="btn" id="sr_m" style="margin-top:10px">' + P.ikon('tambah') + ' Minta surat</button>';
        $('#sr_m', w).onclick = function () { mintaSurat(muat); };
        $$('[data-dok]', w).forEach(function (e) { e.onclick = function () { A.lihatDok(e.dataset.dok, muat); }; });
      }, function () { $('#sr_isi', w).innerHTML = ''; });
    }
    muat();
  });

  // ---------- Beranda: rapor saya + relawan teladan ----------
  P.BERANDA.push(function (b) {
    setTimeout(function () {
      var tempat = $('#beranda_teladan'); if (!tempat) return;
      (b && b.teladan ? Promise.resolve(b.teladan) : P.api('relawanTeladan', {})).then(function (t) {
        if (!t.daftar.length) { tempat.remove(); return; }
        tempat.innerHTML = '<div class="kartu teladan"><div class="baris antara"><h2 style="margin:0">Relawan teladan</h2><span class="kecil mute">' + esc(t.nama) + '</span></div><div class="teladan-daftar">' + t.daftar.map(function (x) {
          return '<div>' + (x.foto ? '<img src="' + esc(x.foto) + '" alt="">' : '<span class="tl-inisial">' + P.inisial(x.nama) + '</span>') + '<b>' + esc(x.panggilan) + '</b><span>' + esc(x.divisi) + '</span><i>' + x.skor + '</i></div>';
        }).join('') + '</div></div>';
      }, function () { tempat.remove(); });
    }, 0);
    var h = '';
    if (P.S.sesi && P.S.sesi.relawan) h += '<button class="kartu kartu-rapor" id="beranda_rapor" style="margin-bottom:14px;width:100%;text-align:left;cursor:pointer;color:inherit;font:inherit"><div class="baris antara"><div><b>Penilaian kinerja saya</b><div class="kecil mute">Hasil bulanan yang sudah disahkan · hanya Anda yang melihat</div></div><span class="lencana biru">Lihat</span></div></button>';
    return h + '<div id="beranda_teladan" style="margin-bottom:14px"></div>';
  });
  P.AKSI = P.AKSI || {};
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#beranda_rapor')) location.hash = '#/penilaian/saya'; });   // 1.49: hasil resmi SIKERJA

  // ---------- Dokumen › Permintaan relawan ----------
  A.dPermintaan = function (w, lihatDok) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('suratDaftarRelawan', {}).then(function (d) {
      w.innerHTML = A.kepalaHal('Permintaan surat dari relawan', 'Surat diisi otomatis dari data relawan (masa kerja, hari hadir, keterangan kinerja dari rapor) lalu ditandatangani Kepala SPPG.', '<button class="btn" id="pm_b">' + P.ikon('tambah') + ' Buat untuk relawan</button>') +
        (d.length ? '<div class="daftar">' + d.map(function (x) {
          return '<div class="item"><span class="inisial">' + P.inisial(x.nama) + '</span><span class="t"><b>' + esc(x.nama) + '</b><span>' + esc(x.label + (x.keperluan ? ' · ' + x.keperluan : '') + ' · ' + P.tglIndo(String(x.waktu).slice(0, 10))) + '</span></span>' +
            (x.status === 'BARU' ? '<span class="baris" style="gap:6px;flex-wrap:nowrap"><button class="btn kecil bahaya" data-tolak="' + esc(x.id) + '">Tolak</button><button class="btn kecil utama" data-buat="' + esc(x.id) + '">Buat</button></span>'
              : x.dokumen_id ? '<button class="btn kecil" data-lihat="' + esc(x.dokumen_id) + '">Lihat</button>' : A.lencana('Ditolak', 'merah')) + '</div>';
        }).join('') + '</div>' : P.kosong('Belum ada permintaan', 'Relawan meminta surat dari Profil Saya.'));
      $$('[data-buat]', w).forEach(function (b) { b.onclick = function () { P.sibuk(b, true); P.api('suratBuatRelawan', { id: b.dataset.buat }).then(function (x) { P.toast('Surat dibuat, menunggu tanda tangan Kepala SPPG.'); A.dPermintaan(w, lihatDok); lihatDok(x.id); }, function (e) { P.sibuk(b, false); P.galat(e); }); }; });
      $$('[data-lihat]', w).forEach(function (b) { b.onclick = function () { lihatDok(b.dataset.lihat); }; });
      $$('[data-tolak]', w).forEach(function (b) { b.onclick = function () {
        P.lembar({ judul: 'Tolak permintaan', isi: '<label class="f"><span>Alasan</span><input id="pm_c"></label>', tombol: [{ label: 'Batal', klik: function (l) { l.tutup(); } }, { label: 'Tolak', kelas: 'utama bahaya', klik: function (l) {
          P.api('suratBuatRelawan', { id: b.dataset.tolak, tolak: true, catatan: $('#pm_c', l.root).value }).then(function () { l.tutup(); A.dPermintaan(w, lihatDok); }, P.galat);
        } }] });
      }; });
      $('#pm_b', w).onclick = function () {
        P.api('orangPilihan', {}).then(function (o) {
          var orang = (Array.isArray(o) ? o : (o.orang || [])).filter(function (x) { return x.relawan || /^Relawan/.test(x.ket || ''); });
          P.lembar({ judul: 'Buat surat untuk relawan', isi: '<label class="f"><span class="wajib">Relawan</span><select id="pb_o">' + orang.map(function (x) { return '<option value="' + esc(x.id || x.orang_id) + '">' + esc(x.nama) + '</option>'; }).join('') + '</select></label>' +
            '<label class="f"><span class="wajib">Jenis</span><select id="pb_j">' + SURAT.map(function (x) { return '<option value="' + x[0] + '">' + esc(x[1]) + '</option>'; }).join('') + '</select></label><label class="f"><span>Keperluan</span><input id="pb_k"></label>',
            tombol: [{ label: 'Batal', klik: function (l) { l.tutup(); } }, { label: 'Buat', kelas: 'utama', klik: function (l, bt) {
              P.sibuk(bt, true);
              P.api('suratBuatRelawan', { orang_id: $('#pb_o', l.root).value, jenis: $('#pb_j', l.root).value, keperluan: $('#pb_k', l.root).value }).then(function (x) { l.tutup(); lihatDok(x.id); A.dPermintaan(w, lihatDok); }, function (e) { P.sibuk(bt, false); P.galat(e); });
            } }] });
        }, P.galat);
      };
    }, function (e) { P.gagalMuat(w, e, function () { A.dPermintaan(w, lihatDok); }); });
  };

  // ---------- Admin: pasang gambar tanda tangan orang (dari kertas yang difoto) ----------
  P.DETAIL_ORANG.push(function (x) {
    if (!P.S.sesi.admin) return [];
    return [{ label: 'Tanda tangan', klik: function (l0) {
      l0.tutup();
      var l = P.lembar({ judul: 'Tanda tangan · ' + (x.nama || ''), isi: '<div class="kerangka"></div>' });
      P.api('ttdOrang', { orang_id: x.orang_id }).then(function (t) {
        var baru = '';
        l.bd.innerHTML = '<p class="kecil mute">Foto tanda tangan (boleh dengan cap) di kertas putih. Latar putih dibuang otomatis. Untuk pejabat staf (Kepala SPPG, ASLAP, dll.) tanda tangan ini otomatis terpasang di BAST, surat jalan, dan formulir bila tanda tangan otomatis aktif. Lainnya tertempel saat orangnya menandatangani dengan akun dan kata sandinya.</p>' +
          '<div class="ttd-simpan" id="to_pv">' + (t.ada ? '<img src="' + esc(t.gambar) + '" alt="Tanda tangan">' : '<span class="mute">Belum ada</span>') + '</div>' +
          '<label class="btn">Pilih foto tanda tangan<input type="file" accept="image/*" id="to_f" hidden></label> <button class="btn utama" id="to_s" disabled>Simpan</button>';
        $('#to_f', l.bd).onchange = function () {
          var f = this.files[0]; if (!f) return;
          A.gambarKeDataUrl(f, { jenis: 'ttd', maksSisi: 420, maksPanjang: 44000 }).then(function (u) { baru = u; $('#to_pv', l.bd).innerHTML = '<img src="' + u + '" alt="Pratinjau">'; $('#to_s', l.bd).disabled = false; }, function (e) { P.toast(e.message, true); });
        };
        $('#to_s', l.bd).onclick = function () {
          var b = this; P.sibuk(b, true);
          P.api('ttdOrang', { orang_id: x.orang_id, gambar: baru }).then(function () { l.tutup(); P.toast('Tanda tangan tersimpan.'); }, function (e) { P.sibuk(b, false); P.galat(e); });
        };
      }, function (e) { l.bd.innerHTML = '<div class="pesan galat">' + esc(e.pesan) + '</div>'; });
    } }];
  });

  A.bukaRapor = bukaRapor;
})(window.Portal);
