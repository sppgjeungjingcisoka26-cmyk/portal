/* Portal SPPG — Mutu & keamanan pangan: inspeksi mandiri SLHS (Lampiran II Kep. Kepala BGN 52.2/2025), audit HACCP (grade A/B/C),
 * ceklis kebersihan harian, dan logbook sampah. Pengelola: Pengaturan › Mutu & keamanan pangan. Petugas kebersihan: Profil Saya.
 * Semua batas, tugas, jenis sampah, dan golongan diatur di Pengaturan. Tidak ada nama SPPG atau data orang di berkas ini. */
(function (P) {
  var esc = P.esc, $ = P.$, $$ = P.$$;
  var DEF = null;
  function definisi() { return DEF ? Promise.resolve(DEF) : P.api('mutu', { aksi: 'definisi' }).then(function (d) { DEF = d; return d; }); }
  function tgl(t) { return t ? P.tglIndo(t) : '—'; }
  function lenc(teks, w) { return '<span class="lencana ' + (w || '') + '">' + esc(teks) + '</span>'; }
  function rp(n) { return 'Rp' + Math.round(n || 0).toLocaleString('id-ID'); }
  function warnaSkor(s, target) { return s === null || s === undefined ? '' : s >= target ? 'hijau' : s >= target - 10 ? 'kuning' : 'merah'; }
  var WARNA_GRADE = { A: 'hijau', B: 'kuning', C: 'merah' };
  function kunci(i) { return 'S' + ('00' + (i + 1)).slice(-3); }
  function hariIni() { var d = new Date(Date.now() + 7 * 3600000); return d.toISOString().slice(0, 10); }

  // ================= PENGATURAN › MUTU & KEAMANAN PANGAN =================
  P.PENGATURAN.mutu = ['Mutu & keamanan pangan', function (w, ubah, tabAwal) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('mutu', {}).then(function (d) {
      var tab = tabAwal || w.dataset.tab || 'ringkas';
      var segar = function (t) { w.dataset.tab = t || tab; P.PENGATURAN.mutu[1](w, ubah, t || tab); };
      var akhir = d.slhs[0];
      w.innerHTML = '<div class="kartu"><h2 style="margin:0">Mutu & keamanan pangan</h2>' +
        '<p class="kecil mute" style="margin:4px 0 0">Inspeksi mandiri memakai checklist SLHS golongan ' + esc(d.golongan) + ' (Lampiran II pedoman BGN). Target skor ' + d.target + '. Golongan, target, batas grade, tugas kebersihan, dan jenis sampah diatur di Pengaturan › Semua pengaturan.</p>' +
        '<div class="angka4" style="margin-top:12px">' +
        '<div><span class="kecil mute">Skor SLHS terakhir</span><div>' + (akhir ? '<b>' + Number(akhir.skor).toLocaleString('id-ID') + '</b> ' + lenc(tgl(akhir.tanggal), warnaSkor(akhir.skor, d.target)) : '<b>—</b>') + '</div></div>' +
        '<div><span class="kecil mute">Grade HACCP</span><div>' + (d.grade ? '<b>' + esc(d.grade.grade) + '</b> ' + lenc('monev ' + d.grade.monev + '×/tahun', WARNA_GRADE[d.grade.grade]) : '<b>—</b>') + '</div></div>' +
        '<div><span class="kecil mute">Ceklis kebersihan (30 hari)</span><div><b>' + rerataKeb(d.kebersihan) + '</b></div></div>' +
        '<div><span class="kecil mute">Sampah tercatat</span><div><b>' + totalSampah(d.sampah.perJenis).toLocaleString('id-ID') + ' kg</b></div></div></div></div>' +
        '<div class="seg-tab" style="margin:14px 0">' + [['ringkas', 'Ringkasan'], ['insiden', 'Insiden'], ['slhs', 'Inspeksi SLHS'], ['haccp', 'Audit HACCP'], ['bersih', 'Kebersihan & sampah']].map(function (t) {
          return '<button class="btn kecil' + (t[0] === tab ? ' utama' : '') + '" data-tab="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('') + '</div><div id="mt_isi"></div>';
      $$('[data-tab]', w).forEach(function (b) { b.onclick = function () { segar(b.dataset.tab); }; });
      var isi = $('#mt_isi', w);
      if (tab === 'slhs') return tabSlhs(isi, d, ubah, segar);
      if (tab === 'haccp') return tabHaccp(isi, d, ubah, segar);
      if (tab === 'bersih') return tabBersih(isi, d, segar);
      if (tab === 'insiden') return tabInsiden(isi, segar);
      return tabRingkas(isi, d);
    }, function (e) { P.gagalMuat(w, e, function () { P.PENGATURAN.mutu[1](w, ubah, tabAwal); }); });
  }, function () { var s = P.S.sesi; return s && (s.admin || (s.hak.ORANG && s.hak.ORANG.cakupan === 'SEMUA')); }];

  function rerataKeb(k) { if (!k.length) return '—'; return Math.round(k.reduce(function (a, x) { return a + (Number(x.skor) || 0); }, 0) / k.length) + '%'; }
  function totalSampah(pj) { var t = 0; Object.keys(pj || {}).forEach(function (k) { t += pj[k]; }); return Math.round(t * 10) / 10; }

  function tabRingkas(w, d) {
    var g = d.grade, pj = d.sampah.perJenis;
    w.innerHTML = '<div class="kartu"><h3 style="margin-top:0">Grade & insentif</h3>' +
      (g ? '<p>Grade terakhir <b>' + esc(g.grade) + '</b> — insentif ' + rp(g.insentif) + ' per porsi, monitoring & evaluasi BGN ' + g.monev + '× setahun.' +
        (g.porsiBulan ? ' Perkiraan insentif bulan ini: <b>' + rp(g.estimasi) + '</b> (' + g.porsiBulan.toLocaleString('id-ID') + ' porsi).' : '') + '</p>'
        : '<p class="kecil mute">Belum ada hasil audit HACCP. Catat di tab Audit HACCP setelah audit lembaga sertifikasi.</p>') +
      '<p class="kecil mute">Aturan grade (Tabel 5.1 pedoman): A bila tanpa temuan major dan minor ≤ 5; B bila major ≤ 2 dan minor ≤ 10; selain itu C. Batas ini bisa diubah di Pengaturan bila pedoman diperbarui.</p></div>' +
      '<div class="kartu"><h3 style="margin-top:0">Sampah ' + tgl(d.sampah.dari) + ' – ' + tgl(d.sampah.sampai) + '</h3>' +
      (Object.keys(pj).length ? '<table class="tabel"><tbody>' + Object.keys(pj).map(function (k) { return '<tr><td>' + esc(k) + '</td><td style="text-align:right"><b>' + pj[k].toLocaleString('id-ID') + '</b> kg</td></tr>'; }).join('') +
        '</tbody></table><p class="kecil mute">' + d.sampah.hari + ' hari tercatat. Rata-rata ' + (d.sampah.hari ? Math.round(totalSampah(pj) / d.sampah.hari * 10) / 10 : 0) + ' kg per hari.</p>'
        : '<p class="kecil mute">Belum ada catatan sampah. Petugas kebersihan mengisi dari Profil Saya.</p>') + '</div>';
  }

  // ---------- Inspeksi SLHS ----------
  function tabSlhs(w, d, ubah, segar) {
    w.innerHTML = '<div class="baris" style="gap:8px;margin-bottom:10px">' + (ubah ? '<button class="btn utama" id="mt_mulai">Mulai inspeksi mandiri</button>' : '') + '</div>' +
      (d.slhs.length ? d.slhs.map(function (x) {
        return '<div class="kartu lg-item"><div class="baris antara" style="gap:8px;flex-wrap:wrap"><div><b>' + tgl(x.tanggal) + '</b> ' + lenc('Skor ' + Number(x.skor).toLocaleString('id-ID'), warnaSkor(x.skor, d.target)) + ' ' + lenc('Gol. ' + x.golongan) +
          '<div class="kecil mute">' + esc([x.temuan + ' butir tidak sesuai', x.petugas].filter(Boolean).join(' · ')) + '</div></div>' +
          '<div class="baris"><button class="btn kecil" data-lihat="' + esc(x.id) + '">Temuan</button>' + (ubah ? '<button class="btn kecil" data-ulang="' + esc(x.id) + '">Ubah</button><button class="btn kecil" data-hapus="' + esc(x.id) + '">Hapus</button>' : '') + '</div></div></div>';
      }).join('') : P.kosong('Belum ada inspeksi', 'Lakukan inspeksi mandiri sebelum Dinas Kesehatan datang, agar temuan bisa diperbaiki lebih dulu.'));
    var m = $('#mt_mulai', w); if (m) m.onclick = function () { formSlhs(null, segar); };
    $$('[data-lihat]', w).forEach(function (b) { b.onclick = function () { lihatSlhs(b.dataset.lihat); }; });
    $$('[data-ulang]', w).forEach(function (b) { b.onclick = function () { P.api('mutu', { aksi: 'slhs', id: b.dataset.ulang }).then(function (x) { formSlhs(x, segar); }, P.galat); }; });
    $$('[data-hapus]', w).forEach(function (b) { b.onclick = function () { hapus(b.dataset.hapus, segar); }; });
  }
  function hapus(id, segar) {
    P.konfirmasi('Hapus catatan?', 'Catatan dipindah ke arsip terhapus dan bisa dipulihkan Admin.', 'Hapus', true).then(function (y) {
      if (y) P.api('mutu', { aksi: 'hapus', id: id }).then(function () { P.toast('Dihapus.'); segar(); }, P.galat);
    });
  }

  /** Formulir inspeksi: semua butir dianggap sesuai, petugas menandai yang tidak sesuai. Skor dihitung langsung. */
  function formSlhs(lama, segar) {
    definisi().then(function (D) {
      var C = D.slhs, gol = (lama && lama.golongan) || D.golongan, tidak = {}, catatanButir = (lama && lama.data.catatanButir) || {};
      ((lama && lama.data.tidakSesuai) || []).forEach(function (k) { tidak[k] = 1; });
      var lab = (lama && lama.data.lab) || [];
      var l = P.lembar({ judul: lama ? 'Ubah inspeksi SLHS' : 'Inspeksi mandiri SLHS', isi:
        '<div class="mt-kepala"><div class="baris" style="gap:8px;flex-wrap:wrap"><label class="f" style="margin:0"><span>Tanggal</span><input type="date" id="si_t" value="' + esc((lama && lama.tanggal) || hariIni()) + '"></label>' +
        '<label class="f" style="margin:0"><span>Golongan</span><select id="si_g">' + ['A', 'B', 'C'].map(function (g) { return '<option' + (g === gol ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></label></div>' +
        '<div class="mt-skor"><span class="kecil mute">Skor</span><b id="si_skor">100</b><span class="kecil" id="si_n"></span></div></div>' +
        '<p class="kecil mute">Semua butir dianggap <b>sesuai</b>. Ketuk butir yang <b>tidak sesuai</b> (berubah merah). Butir yang tidak berlaku untuk golongan ini disembunyikan. Sumber: ' + esc(C.sumber) + '.</p>' +
        '<div id="si_daftar"></div>' +
        '<h3>Persyaratan laboratorium</h3>' + C.lab.map(function (t, i) { return '<label class="baris" style="gap:8px;margin:6px 0"><input type="checkbox" data-lab="' + i + '"' + (lab.indexOf(i) >= 0 ? ' checked' : '') + '> <span>' + esc(t) + '</span></label>'; }).join('') +
        '<label class="f"><span>Catatan & rencana perbaikan</span><textarea id="si_cat">' + esc((lama && lama.catatan) || '') + '</textarea></label>',
        tombol: [{ label: 'Batal', klik: function (x) { x.tutup(); } }, { label: 'Simpan inspeksi', kelas: 'utama', klik: function (x, b) {
          var data = { aksi: 'simpanSlhs', id: lama ? lama.id : '', tanggal: $('#si_t', l.root).value, golongan: gol, tidakSesuai: Object.keys(tidak).filter(function (k) { return tidak[k]; }),
            lab: $$('[data-lab]', l.root).filter(function (c) { return c.checked; }).map(function (c) { return Number(c.dataset.lab); }), catatan: $('#si_cat', l.root).value, catatanButir: catatanButir };
          P.sibuk(b, true);
          P.api('mutu', data).then(function (r) { x.tutup(); P.toast('Tersimpan. Skor ' + Number(r.skor).toLocaleString('id-ID') + ' (' + r.butir + ' butir tidak sesuai).'); segar('slhs'); }, function (e) { P.sibuk(b, false); P.galat(e); });
        } }] });
      l.root.querySelector('.lembar').classList.add('lembar-lebar');
      function gambar() {
        var gi = 'ABC'.indexOf(gol), html = '', bag = -1, sek = -1, sub = -1, ind = -1;
        C.item.forEach(function (it, i) {
          var bobot = it[6 + gi]; if (bobot < 0) return;
          if (it[0] !== bag) { bag = it[0]; sek = -1; html += '<h3 class="mt-bag">' + esc(C.bag[bag]) + '</h3>'; }
          if (it[1] !== sek) { sek = it[1]; sub = -1; ind = -1; html += '<h4 class="mt-seksi">' + esc(C.seksi[sek]) + '</h4>'; }
          if (it[2] !== sub) { sub = it[2]; ind = -1; if (C.sub[sub]) html += '<div class="mt-sub">' + esc(C.sub[sub]) + '</div>'; }
          if (it[4] !== ind) { ind = it[4]; if (C.induk[ind]) html += '<div class="mt-induk">' + esc(C.induk[ind]) + '</div>'; }
          var k = kunci(i);
          html += '<button type="button" class="mt-butir' + (tidak[k] ? ' tidak' : '') + '" data-k="' + k + '"><span class="mt-no">' + esc(it[3]) + '</span><span class="mt-teks">' + esc(it[5]) + '</span><span class="mt-bobot" title="Bobot">' + bobot + '</span></button>';
        });
        $('#si_daftar', l.root).innerHTML = html;
        $$('.mt-butir', l.root).forEach(function (b) { b.onclick = function () { tidak[b.dataset.k] = !tidak[b.dataset.k]; b.classList.toggle('tidak', !!tidak[b.dataset.k]); hitung(); }; });
        hitung();
      }
      function hitung() {
        var gi = 'ABC'.indexOf(gol), total = 0, n = 0;
        C.item.forEach(function (it, i) { var b = it[6 + gi]; if (b > 0 && tidak[kunci(i)]) { total += b; n++; } });
        var skor = Math.round((100 - total / C.pembagi[gi] * 100) * 10) / 10;
        $('#si_skor', l.root).textContent = skor.toLocaleString('id-ID');
        $('#si_n', l.root).textContent = n ? n + ' tidak sesuai (−' + total + ')' : 'semua sesuai';
      }
      $('#si_g', l.root).onchange = function () { gol = this.value; gambar(); };
      gambar();
    }, P.galat);
  }

  function lihatSlhs(id) {
    Promise.all([definisi(), P.api('mutu', { aksi: 'slhs', id: id })]).then(function (h) {
      var C = h[0].slhs, x = h[1], gi = 'ABC'.indexOf(x.golongan), daftar = [];
      (x.data.tidakSesuai || []).forEach(function (k) { var i = Number(k.slice(1)) - 1, it = C.item[i]; if (it && it[6 + gi] > 0) daftar.push(it); });
      var labKurang = C.lab.filter(function (t, i) { return (x.data.lab || []).indexOf(i) < 0; });
      var isi = '<p><b>Skor ' + Number(x.skor).toLocaleString('id-ID') + '</b> · golongan ' + esc(x.golongan) + ' · ' + tgl(x.tanggal) + (x.petugas ? ' · ' + esc(x.petugas) : '') + '</p>' +
        (daftar.length ? '<ol class="mt-temuan">' + daftar.map(function (it) {
          return '<li><span class="kecil mute">' + esc([C.bag[it[0]], C.seksi[it[1]], C.sub[it[2]]].filter(Boolean).join(' › ')) + '</span><br>' + esc((C.induk[it[4]] ? C.induk[it[4]] + ': ' : '') + it[5]) + ' <b>(bobot ' + it[6 + gi] + ')</b></li>'; }).join('') + '</ol>'
          : '<p>Semua butir sesuai.</p>') +
        (labKurang.length ? '<p class="kecil"><b>Belum ada hasil lab:</b> ' + esc(labKurang.join('; ')) + '</p>' : '') +
        (x.catatan ? '<p class="kecil"><b>Catatan:</b> ' + esc(x.catatan) + '</p>' : '');
      P.lembar({ judul: 'Temuan inspeksi', isi: isi, tombol: [{ label: 'Tutup', klik: function (l) { l.tutup(); } }, { label: 'Cetak', kelas: 'utama', klik: function () {
        var w = window.open('', '_blank'); if (!w) return P.toast('Izinkan jendela baru untuk mencetak.', true);
        var nama = (P.S.sesi && P.S.sesi.sppg && P.S.sesi.sppg.nama) || '';
        w.document.write('<!doctype html><title>Temuan inspeksi SLHS</title><style>body{font-family:sans-serif;font-size:11pt;margin:16mm}h1{font-size:15pt;margin:0}li{margin:6px 0}.mute{color:#666;font-size:9pt}</style><h1>Temuan inspeksi mandiri SLHS</h1><p>' + esc(nama) + '</p>' +
          isi.replace(/class="kecil mute"/g, 'class="mute"') + '<script>setTimeout(function(){print()},300)<\/script>');
        w.document.close();
      } }] });
    }, P.galat);
  }

  // ---------- Audit HACCP ----------
  function tabHaccp(w, d, ubah, segar) {
    w.innerHTML = '<div class="baris" style="gap:8px;margin-bottom:10px">' + (ubah ? '<button class="btn utama" id="mt_haccp">+ Catat hasil audit</button>' : '') + '</div>' +
      (d.haccp.length ? d.haccp.map(function (x) {
        return '<div class="kartu lg-item"><div class="baris antara" style="gap:8px;flex-wrap:wrap"><div><b>' + tgl(x.tanggal) + '</b> ' + lenc('Grade ' + x.grade, WARNA_GRADE[x.grade]) +
          '<div class="kecil mute">' + esc(['Major ' + x.major, 'Minor ' + x.minor, x.lembaga, x.catatan].filter(Boolean).join(' · ')) + '</div></div>' +
          '<div class="baris">' + (x.tautan ? '<a class="btn kecil" href="' + esc(x.tautan) + '" target="_blank" rel="noopener">Laporan</a>' : '') + (ubah ? '<button class="btn kecil" data-ubah="' + esc(x.id) + '">Ubah</button><button class="btn kecil" data-hapus="' + esc(x.id) + '">Hapus</button>' : '') + '</div></div></div>';
      }).join('') : P.kosong('Belum ada hasil audit', 'Catat jumlah temuan major dan minor dari laporan audit HACCP; grade dihitung otomatis.'));
    var b = $('#mt_haccp', w); if (b) b.onclick = function () { formHaccp(null, segar); };
    $$('[data-ubah]', w).forEach(function (t) { t.onclick = function () { formHaccp(d.haccp.filter(function (x) { return x.id === t.dataset.ubah; })[0], segar); }; });
    $$('[data-hapus]', w).forEach(function (t) { t.onclick = function () { hapus(t.dataset.hapus, segar); }; });
  }
  function formHaccp(x, segar) {
    x = x || {};
    var l = P.lembar({ judul: x.id ? 'Ubah hasil audit HACCP' : 'Hasil audit HACCP', isi:
      '<label class="f"><span class="wajib">Tanggal audit</span><input type="date" id="ha_t" value="' + esc(x.tanggal || hariIni()) + '"></label>' +
      '<div class="baris" style="gap:8px"><label class="f" style="flex:1"><span class="wajib">Temuan major</span><input type="number" min="0" id="ha_mj" value="' + (x.major || 0) + '"></label>' +
      '<label class="f" style="flex:1"><span class="wajib">Temuan minor</span><input type="number" min="0" id="ha_mn" value="' + (x.minor || 0) + '"></label></div>' +
      '<label class="f"><span>Lembaga/auditor</span><input id="ha_l" value="' + esc(x.lembaga || '') + '"></label>' +
      '<label class="f"><span>Tautan laporan</span><input type="url" id="ha_u" value="' + esc(x.tautan || '') + '" placeholder="https://drive.google.com/…"></label>' +
      '<label class="f"><span>Catatan</span><textarea id="ha_c">' + esc(x.catatan || '') + '</textarea></label>',
      tombol: [{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Simpan', kelas: 'utama', klik: function (y, b) {
        P.sibuk(b, true);
        P.api('mutu', { aksi: 'simpanHaccp', id: x.id || '', tanggal: $('#ha_t', l.root).value, major: $('#ha_mj', l.root).value, minor: $('#ha_mn', l.root).value, lembaga: $('#ha_l', l.root).value, tautan: $('#ha_u', l.root).value, catatan: $('#ha_c', l.root).value })
          .then(function (r) { y.tutup(); P.toast('Tersimpan. Grade ' + r.grade + '.'); segar('haccp'); }, function (e) { P.sibuk(b, false); P.galat(e); });
      } }] });
  }

  // ---------- Kebersihan & sampah ----------
  function tabBersih(w, d, segar) {
    var adm = (P.S.sesi || {}).admin;
    w.innerHTML = '<div class="baris" style="gap:8px;margin-bottom:10px"><button class="btn utama" id="mt_isi_hari">Isi ceklis & sampah hari ini</button><a class="btn" href="#/dokumen/formulir">Cetak monitoring mingguan</a>' +
      (adm ? '<button class="btn" id="mt_pola">Pakai daftar formulir SPPG</button>' : '') + '</div>' +
      (d.kebersihan.length ? '<div class="kartu"><table class="tabel"><thead><tr><th>Tanggal</th><th>Waktu</th><th>Selesai</th><th>Petugas</th></tr></thead><tbody>' + d.kebersihan.map(function (x) {
        return '<tr><td>' + tgl(x.tanggal) + '</td><td>' + esc(x.shift) + '</td><td>' + lenc(x.skor + '%', x.skor >= 100 ? 'hijau' : x.skor >= 75 ? 'kuning' : 'merah') + '</td><td>' + esc(x.petugas || '') + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : P.kosong('Belum ada ceklis', 'Petugas kebersihan mengisi dari Profil Saya setiap selesai bertugas. Divisi pengisi diatur di Pengaturan › Semua pengaturan.'));
    $('#mt_isi_hari', w).onclick = function () { formHarian(function () { segar('bersih'); }); };
    var pola = $('#mt_pola', w); if (pola) pola.onclick = function () {
      P.konfirmasi('Ganti daftar tugas kebersihan?', 'Daftar tugas harian diganti dengan area & item dari Formulir Monitoring Kebersihan SPPG (Kantor, Gudang kering/basah, Area persiapan/pengolahan/pemorsian/cuci, Loading, Toilet, Halaman). Catatan yang sudah tersimpan tidak berubah. Daftar bisa diubah lagi di Pengaturan › Semua pengaturan.', 'Ganti').then(function (y) {
        if (y) P.api('pengaturanSimpan', { nilai: { CEKLIS_KEBERSIHAN: POLA_FORMULIR_KEBERSIHAN } }).then(function () { P.toast('Daftar tugas kebersihan diperbarui.'); segar('bersih'); }, P.galat);
      });
    };
  }
  /** Area & item dari Formulir Monitoring Kebersihan SPPG (1.36). */
  var POLA_FORMULIR_KEBERSIHAN = ['Kantor|Sapu dan pel lantai', 'Kantor|Meja & kursi rapi, bersih', 'Kantor|Kaca bersih', 'Kantor|Kamar mandi: sikat dan cuci ember', 'Kantor|Tempat sampah dikosongkan',
    'Gudang kering|Sapu dan pel lantai', 'Gudang kering|Kaca bersih', 'Gudang basah|Sapu dan pel lantai', 'Area persiapan|Sapu dan pel lantai', 'Area persiapan|Lap dan bersihkan meja',
    'Area pengolahan|Sapu dan pel lantai', 'Area pengolahan|Lap dan bersihkan meja', 'Area pengolahan|Tempat sampah dikosongkan', 'Area pemorsian|Sapu dan pel lantai', 'Area pemorsian|Lap dan bersihkan meja',
    'Area cuci|Sapu dan pel lantai', 'Area cuci|Area cuci ompreng bersih', 'Area cuci|Saluran air bersih', 'Loading barang|Sapu dan pel lantai (bersihkan berkala)', 'Loading barang|Buang sampah',
    'Toilet|Kloset disikat dan dibersihkan', 'Toilet|Lantai bersih & kering', 'Toilet|Kaca pintu dilap', 'Halaman depan|Sampah disapu & dibersihkan', 'Halaman samping|Sampah disapu & dibersihkan',
    'Halaman samping|Area bersih dari daun/sampah', 'Halaman samping|Sandal dirapikan ke tempatnya', 'Halaman belakang|Sampah disapu & dibersihkan', 'Halaman belakang|Area bersih dari daun/sampah', 'Halaman belakang|Bersihkan pintu belakang'].join('\n');

  /** Ceklis kebersihan harian + logbook sampah (petugas kebersihan atau pengelola). */
  function formHarian(selesai) {
    P.api('mutu', { aksi: 'harian' }).then(function (H) {
      var shift = H.shift[0] || '', area = {};
      function ceklisShift(s) { return H.ceklis.filter(function (x) { return x.shift === s; })[0]; }
      H.tugas.forEach(function (t) { (area[t.area] = area[t.area] || []).push(t); });
      var smp = {}; H.sampah.forEach(function (x) { smp[x.jenis] = x; });
      var l = P.lembar({ judul: 'Ceklis kebersihan · ' + tgl(H.tanggal), isi:
        (H.shift.length > 1 ? '<div class="seg-tab" id="hk_shift">' + H.shift.map(function (s) { return '<button class="btn kecil" data-s="' + esc(s) + '">' + esc(s) + (ceklisShift(s) ? ' ✓' : '') + '</button>'; }).join('') + '</div>' : '') +
        '<div id="hk_tugas"></div>' +
        '<h3>Logbook sampah hari ini</h3><p class="kecil mute">Timbang per jenis lalu isi beratnya (kg). Kosongkan bila tidak ada.</p>' +
        H.sampahJenis.map(function (j, i) { var x = smp[j] || {};
          return '<div class="baris" style="gap:8px;align-items:flex-end;flex-wrap:wrap"><label class="f" style="flex:1;min-width:120px"><span>' + esc(j) + ' (kg)</span><input inputmode="decimal" data-kg="' + i + '" value="' + (x.berat_kg !== undefined ? x.berat_kg : '') + '"></label>' +
            '<label class="f" style="flex:2;min-width:160px"><span>Tujuan</span><select data-tj="' + i + '"><option value="">—</option>' + H.sampahTujuan.map(function (t) { return '<option' + (t === x.tujuan ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></label></div>'; }).join('') +
        '<label class="f"><span>Catatan (mis. temuan hama, tempat sampah rusak)</span><textarea id="hk_cat"></textarea></label>',
        tombol: [{ label: 'Tutup', klik: function (y) { y.tutup(); } }, { label: 'Simpan', kelas: 'utama', klik: function (y, b) {
          var pilihan = $$('[data-t]', l.root).filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.t; });
          var baris = H.sampahJenis.map(function (j, i) { var v = $('[data-kg="' + i + '"]', l.root).value.trim(); return v === '' ? null : { jenis: j, berat_kg: v, tujuan: $('[data-tj="' + i + '"]', l.root).value }; }).filter(Boolean);
          P.sibuk(b, true);
          P.api('mutu', { aksi: 'simpanKebersihan', shift: shift, selesai: pilihan, catatan: $('#hk_cat', l.root).value })
            .then(function (r) { return baris.length ? P.api('mutu', { aksi: 'simpanSampah', baris: baris }).then(function () { return r; }) : r; })
            .then(function (r) { y.tutup(); P.toast('Ceklis ' + shift + ' tersimpan (' + r.skor + '% selesai).'); if (selesai) selesai(); }, function (e) { P.sibuk(b, false); P.galat(e); });
        } }] });
      function gambar() {
        var c = ceklisShift(shift), sudah = {}; ((c && c.data.selesai) || []).forEach(function (k) { sudah[k] = 1; });
        if (c) $('#hk_cat', l.root).value = c.catatan || '';
        $$('#hk_shift [data-s]', l.root).forEach(function (b) { b.classList.toggle('utama', b.dataset.s === shift); });
        $('#hk_tugas', l.root).innerHTML = Object.keys(area).map(function (a) {
          return '<h4 class="mt-seksi">' + esc(a) + '</h4>' + area[a].map(function (t) { return '<label class="mt-cek"><input type="checkbox" data-t="' + esc(t.k) + '"' + (sudah[t.k] ? ' checked' : '') + '> <span>' + esc(t.teks) + '</span></label>'; }).join(''); }).join('');
      }
      $$('#hk_shift [data-s]', l.root).forEach(function (b) { b.onclick = function () { shift = b.dataset.s; gambar(); }; });
      gambar();
    }, P.galat);
  }


  // ================= INSIDEN KEAMANAN PANGAN (1.42) =================
  var TINGKAT_W = { RINGAN: '', SEDANG: 'kuning', BERAT: 'merah' }, STATUS_W = { DILAPORKAN: ['Dilaporkan', 'kuning'], DITANGANI: ['Ditangani', 'biru'], SELESAI: ['Selesai', 'hijau'], BATAL: ['Batal', ''] };
  var LOKASI = [['DAPUR', 'Dapur'], ['GUDANG', 'Gudang'], ['DISTRIBUSI', 'Perjalanan distribusi'], ['INSTANSI', 'Sekolah/Posyandu'], ['LAINNYA', 'Lainnya']];
  function lencStatus(st) { var x = STATUS_W[st] || [st, '']; return lenc(x[0], x[1]); }
  function barisInsiden(x, tombol) {
    return '<div class="kartu lg-item"><div class="baris antara" style="gap:8px;flex-wrap:wrap"><div><b>' + esc(x.nomor) + '</b> ' + lencStatus(x.status) + ' ' + lenc(x.tingkat.charAt(0) + x.tingkat.slice(1).toLowerCase(), TINGKAT_W[x.tingkat]) +
      '<div>' + esc(x.jenisNama) + '</div><div class="kecil mute">' + esc([tgl(x.tanggal) + (x.jam ? ' ' + x.jam : ''), x.instansi, x.terdampak ? x.terdampak + ' terdampak' : '', x.pelapor ? 'dilaporkan ' + x.pelapor : ''].filter(Boolean).join(' · ')) + '</div></div>' +
      '<div class="baris">' + (tombol || '') + '</div></div></div>';
  }
  function tabInsiden(w, segar) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('insiden', { aksi: 'daftar' }).then(function (d) {
      var h = d.hitung;
      w.innerHTML = '<div class="baris" style="gap:8px;margin-bottom:10px;flex-wrap:wrap"><button class="btn utama" id="in_lapor">Laporkan insiden</button><span class="kecil mute" style="align-self:center">90 hari terakhir: ' + (h.DILAPORKAN || 0) + ' baru · ' + (h.DITANGANI || 0) + ' ditangani · ' + (h.SELESAI || 0) + ' selesai</span></div>' +
        (d.baris.length ? d.baris.map(function (x) { return barisInsiden(x, '<button class="btn kecil" data-buka="' + esc(x.id) + '">' + (d.kelola && x.status !== 'SELESAI' ? 'Tindak lanjut' : 'Lihat') + '</button>'); }).join('')
          : P.kosong('Belum ada insiden', 'Semua petugas dan PIC bisa melapor dari Profil Saya. Laporan berat langsung diberitahukan ke Kepala SPPG.'));
      $('#in_lapor', w).onclick = function () { formLapor(function () { segar('insiden'); }); };
      $$('[data-buka]', w).forEach(function (b) { b.onclick = function () { bukaInsiden(d.baris.filter(function (x) { return x.id === b.dataset.buka; })[0], d.kelola, function () { segar('insiden'); }); }; });
    }, function (e) { P.gagalMuat(w, e, function () { tabInsiden(w, segar); }); });
  }
  function bukaInsiden(x, kelola, selesai) {
    var t = function (label, v) { return v ? '<p style="margin:6px 0"><span class="kecil mute">' + esc(label) + '</span><br>' + esc(v).replace(/\n/g, '<br>') + '</p>' : ''; };
    var isi = '<p>' + lencStatus(x.status) + ' ' + lenc(x.tingkat, TINGKAT_W[x.tingkat]) + ' <b>' + esc(x.jenisNama) + '</b></p>' +
      '<p class="kecil mute">' + esc([tgl(x.tanggal) + (x.jam ? ' ' + x.jam : ''), (LOKASI.filter(function (l) { return l[0] === x.lokasi; })[0] || [0, x.lokasi])[1], x.instansi, x.menu ? 'menu: ' + x.menu : '', x.terdampak ? x.terdampak + ' orang terdampak' : '', x.sampel ? 'sampel disimpan: ' + x.sampel.toLowerCase() : '', 'pelapor: ' + (x.pelapor || '-')].filter(Boolean).join(' · ')) + '</p>' +
      t('Kejadian', x.uraian) + t('Tindakan segera', x.tindakan_segera) + (x.adaFoto ? '<button class="btn kecil" id="in_foto">Lihat foto</button><div id="in_foto_w"></div>' : '');
    if (kelola) isi += '<hr><label class="f"><span>Status</span><select id="in_st">' + ['DILAPORKAN', 'DITANGANI', 'SELESAI', 'BATAL'].map(function (s) { return '<option value="' + s + '"' + (s === x.status ? ' selected' : '') + '>' + STATUS_W[s][0] + '</option>'; }).join('') + '</select></label>' +
      '<label class="f"><span>Tingkat</span><select id="in_tk">' + ['RINGAN', 'SEDANG', 'BERAT'].map(function (s) { return '<option' + (s === x.tingkat ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
      '<label class="f"><span>Akar masalah</span><textarea id="in_ak">' + esc(x.akar_masalah || '') + '</textarea></label><label class="f"><span>Tindakan perbaikan</span><textarea id="in_tp">' + esc(x.tindakan_perbaikan || '') + '</textarea></label>' +
      '<label class="f"><span>Pencegahan berikutnya</span><textarea id="in_pc">' + esc(x.pencegahan || '') + '</textarea></label><label class="f"><span>Dilaporkan ke (Puskesmas, Dinkes, BGN…)</span><input id="in_ke" value="' + esc(x.dilaporkan_ke || '') + '"></label>' +
      '<p class="kecil mute">Untuk menutup (Selesai), isi akar masalah dan tindakan perbaikan. Pelapor diberi tahu saat status berubah.</p>';
    else isi += t('Akar masalah', x.akar_masalah) + t('Tindakan perbaikan', x.tindakan_perbaikan) + t('Pencegahan', x.pencegahan) + t('Dilaporkan ke', x.dilaporkan_ke);
    var l = P.lembar({ judul: 'Insiden ' + x.nomor, isi: isi, tombol: kelola ? [{ label: 'Tutup', klik: function (y) { y.tutup(); } }, { label: 'Simpan', kelas: 'utama', klik: function (y) {
      P.api('insiden', { aksi: 'tindak', id: x.id, status: $('#in_st').value, tingkat: $('#in_tk').value, akar_masalah: $('#in_ak').value, tindakan_perbaikan: $('#in_tp').value, pencegahan: $('#in_pc').value, dilaporkan_ke: $('#in_ke').value })
        .then(function () { y.tutup(); P.toast('Tindak lanjut tersimpan.'); selesai(); }, P.galat);
    } }] : [{ label: 'Tutup', klik: function (y) { y.tutup(); } }] });
    var f = $('#in_foto', l.root); if (f) f.onclick = function () { P.sibuk(f, true); P.api('insiden', { aksi: 'foto', id: x.id }).then(function (b) { f.remove(); $('#in_foto_w', l.root).innerHTML = '<img alt="Foto insiden" style="max-width:100%;border-radius:8px" src="data:' + esc(b.mime || 'image/jpeg') + ';base64,' + b.data + '">'; }, function (e) { P.sibuk(f, false); P.galat(e); }); };
  }
  /** Formulir lapor insiden: untuk semua petugas, PIC, dan pengelola. */
  function formLapor(selesai) {
    P.api('insiden', { aksi: 'definisi' }).then(function (D) {
      var l = P.lembar({ judul: 'Laporkan insiden keamanan pangan', isi:
        '<p class="kecil mute" style="margin-top:0">Bila ada yang sakit, utamakan pertolongan dan hubungi Puskesmas/fasilitas kesehatan terdekat. Simpan sisa makanan dan sampel bila ada.</p>' +
        '<label class="f"><span class="wajib">Jenis kejadian</span><select id="il_j"><option value="">Pilih…</option>' + D.jenis.map(function (j) { return '<option value="' + esc(j.k) + '">' + esc(j.nama) + '</option>'; }).join('') + '</select></label>' +
        '<div class="baris" style="gap:8px;flex-wrap:wrap"><label class="f mini"><span>Tanggal</span><input type="date" id="il_t" value="' + hariIni() + '" max="' + hariIni() + '"></label><label class="f mini"><span>Jam</span><input type="time" id="il_jam"></label>' +
        '<label class="f mini"><span>Tingkat</span><select id="il_tk"><option value="RINGAN">Ringan</option><option value="SEDANG">Sedang</option><option value="BERAT">Berat (ada korban / banyak terdampak)</option></select></label></div>' +
        '<div class="baris" style="gap:8px;flex-wrap:wrap"><label class="f mini"><span>Lokasi</span><select id="il_l">' + LOKASI.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('') + '</select></label>' +
        '<label class="f mini"><span>Instansi (bila di sekolah/Posyandu)</span><select id="il_i"><option value="">—</option>' + D.instansi.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.nama) + '</option>'; }).join('') + '</select></label></div>' +
        '<label class="f"><span>Menu terkait</span><input id="il_m" value="' + esc(D.menuHariIni || '') + '"></label><label class="f mini"><span>Jumlah orang terdampak</span><input id="il_n" inputmode="numeric" value="0"></label>' +
        '<label class="f"><span class="wajib">Apa yang terjadi?</span><textarea id="il_u" placeholder="Kapan, di mana, apa yang ditemukan, siapa yang terdampak"></textarea></label>' +
        '<label class="f"><span>Tindakan yang sudah dilakukan</span><textarea id="il_ts"></textarea></label>' +
        '<label class="f mini"><span>Sampel/sisa makanan disimpan?</span><select id="il_s"><option value="">—</option><option value="YA">Ya</option><option value="TIDAK">Tidak</option></select></label>' +
        '<label class="f"><span>Foto (opsional)</span><input type="file" id="il_f" accept="image/*" capture="environment"></label>',
        tombol: [{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Kirim laporan', kelas: 'utama', klik: function (y, btn) {
          var fl = $('#il_f').files[0]; P.sibuk(btn, true);
          (fl ? P.alat.bacaBerkas(fl, { sisi: 1280 }) : Promise.resolve(null)).then(function (ft) {
            return P.api('insiden', { aksi: 'lapor', jenis: $('#il_j').value, tanggal: $('#il_t').value, jam: $('#il_jam').value, tingkat: $('#il_tk').value, lokasi: $('#il_l').value, instansi_id: $('#il_i').value,
              menu: $('#il_m').value, terdampak: $('#il_n').value, uraian: $('#il_u').value, tindakan_segera: $('#il_ts').value, sampel: $('#il_s').value, foto: ft ? ft.data : '' });
          }).then(function (r) { y.tutup(); P.toast('Laporan ' + r.nomor + ' terkirim ke pengelola.'); if (selesai) selesai(); }, function (e) { P.sibuk(btn, false); P.galat(e); });
        } }] });
      if (D.pic && D.instansi.length === 1) { $('#il_i', l.root).value = D.instansi[0].id; $('#il_l', l.root).value = 'INSTANSI'; }
    }, P.galat);
  }
  P.laporInsiden = formLapor;
  P.SAYA.push(function (main) {
    var s = P.S.sesi; if (!s || s.pemasok) return;
    var k = document.createElement('div'); k.className = 'kartu'; k.style.marginTop = '14px'; k.id = 'saya_insiden';
    k.innerHTML = '<h2>Insiden keamanan pangan</h2><p class="kecil mute">Temukan makanan basi, benda asing, keluhan sakit setelah makan, atau kecelakaan di dapur? Laporkan di sini; pengelola langsung diberi tahu.</p>' +
      '<button class="btn utama" id="si_lapor">Laporkan insiden</button><div id="si_daftar"></div>';
    main.appendChild(k);
    var muat = function () { P.api('insiden', { aksi: 'saya' }).then(function (r) { $('#si_daftar', k).innerHTML = r.baris.length ? '<h3 style="margin:14px 0 6px">Laporan saya</h3>' + r.baris.slice(0, 5).map(function (x) { return barisInsiden(x, ''); }).join('') : ''; }, function () {}); };
    $('#si_lapor', k).onclick = function () { formLapor(muat); };
    muat();
  });

  // ================= PROFIL SAYA: petugas kebersihan =================
  P.SAYA.push(function (main) {
    var s = P.S.sesi; if (!s || !s.relawan || s.admin) return;
    P.api('mutu', { aksi: 'harian' }).then(function (H) {
      var k = document.createElement('div'); k.className = 'kartu'; k.style.marginTop = '14px'; k.id = 'saya_mutu';
      var sudah = H.ceklis.map(function (x) { return x.shift + ' ' + x.skor + '%'; });
      k.innerHTML = '<h2>' + esc(P.t ? P.t('Ceklis kebersihan') : 'Ceklis kebersihan') + '</h2><p class="kecil mute">' + (sudah.length ? 'Hari ini: ' + esc(sudah.join(' · ')) : 'Hari ini belum diisi.') + '</p>' +
        '<button class="btn utama" id="sm_isi">Isi ceklis & sampah</button>';
      main.appendChild(k);
      $('#sm_isi', k).onclick = function () { formHarian(function () { $('.kecil', k).textContent = 'Tersimpan. Terima kasih!'; }); };
    }, function () { /* bukan petugas kebersihan: kartu tidak ditampilkan */ });
  });
})(window.Portal);
