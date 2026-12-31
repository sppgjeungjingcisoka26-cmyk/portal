/* 1.49 — SIKERJA: penilaian kinerja relawan bulanan. Tab: Hasil saya (relawan), Menilai (Koordinator/Juru Utama Masak/Aslap),
 * Validasi & pengesahan (Aslap/Admin; Kepala baca saja). Kerahasiaan dijaga di server; layar ini tidak pernah menerima isian penilai lain. */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  P.IKON.kunci = P.IKON.kunci || 'M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11';
  P.IKON.bintang = P.IKON.bintang || 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z';
  var WARNA_KAT = { 'Sangat Baik': 'hijau', Baik: 'biru', Cukup: 'kuning', 'Perlu Pembinaan': 'kuning', 'Perlu Evaluasi Khusus': 'merah', 'Data belum memadai': '' };
  var ST_H = { PROSES: ['Menunggu penilaian', 'kuning'], BELUM_MEMADAI: ['Data belum memadai', ''], SIAP: ['Menunggu pengesahan', 'biru'], DIKEMBALIKAN: ['Dikembalikan', 'merah'], SAH: ['Sah', 'hijau'], KOREKSI: ['Dikoreksi', 'kuning'] };
  var ST_I = { BELUM: ['Belum', ''], DRAF: ['Draf', 'kuning'], KIRIM: ['Terkirim', 'hijau'], DIKEMBALIKAN: ['Dikembalikan', 'merah'] };
  var ST_P = { DIBUKA: ['Penilaian berjalan', 'biru'], DITUTUP: ['Menunggu pengesahan', 'kuning'], SAH: ['Selesai', 'hijau'] };
  var TANDA = { KURANG_PENILAI: 'Penilai belum lengkap', SERAGAM: 'Nilai seragam', SELISIH: 'Beda besar antarpenilai', BELUM_MEMADAI: 'Data belum memadai' };
  var lenc = function (peta, k) { var x = peta[k] || [k, '']; return A.lencana(x[0], x[1]); };
  var katL = function (k) { return A.lencana(k || '-', WARNA_KAT[k] || ''); };
  var angka = function (v) { return v === null || v === undefined || v === '' ? '–' : String(Math.round(v * 10) / 10).replace('.', ','); };
  var bulanLalu = function () { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); };

  function batang(kom) {
    return '<div class="kj-kom">' + kom.map(function (k) {
      var v = k.nilai === null || k.nilai === undefined ? null : k.nilai;
      return '<div class="kj-kb"><div class="baris antara"><span>' + esc(k.nama) + ' <i class="mute">' + k.bobot + '%</i></span><b>' + angka(v) + '</b></div>' +
        '<div class="kj-bar"><i style="width:' + (v === null ? 0 : Math.max(2, Math.min(100, v))) + '%"></i></div></div>';
    }).join('') + '</div>';
  }

  // ================= HASIL SAYA (relawan) =================
  A.kinerjaSaya = function (w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('kinerja', { aksi: 'saya' }).then(function (r) {
      var h = '<p class="kecil mute" style="margin-top:0">' + P.ikon('kunci') + ' Hanya Anda dan pengelola penilaian yang bisa melihat hasil ini. Identitas penilai tidak pernah ditampilkan. Hasil penilaian dipakai untuk pembinaan, pengembangan, dan apresiasi — tidak memotong insentif.</p>';
      if (r.hadirKini) {
        var k = r.hadirKini;
        h += '<div class="kartu" style="margin-bottom:12px"><div class="baris antara"><b>Kehadiran ' + esc(k.bulan) + '</b><span class="kecil mute">sampai kemarin · bukan nilai</span></div>' +
          '<div class="kj-ringkas"><div><b>' + k.hadir + '</b><span>Hadir</span></div><div><b>' + k.terlambat + '</b><span>Terlambat</span></div><div><b>' + k.alfa + '</b><span>Alfa</span></div><div><b>' + k.izin + '</b><span>Izin/sakit</span></div><div><b>' + k.lupaPulang + '</b><span>Lupa absen pulang</span></div></div></div>';
      }
      if (!r.baris.length) h += P.kosong('Belum ada hasil yang terbit', 'Hasil penilaian bulanan muncul di sini setelah disahkan dan diterbitkan Asisten Lapangan.');
      h += r.baris.map(function (x, i) {
        return '<div class="kartu kj-hasil" style="margin-bottom:12px"><div class="baris antara" style="align-items:flex-start"><div><span class="kecil mute">Penilaian kinerja</span><h3 style="margin:2px 0">' + esc(x.nama) + '</h3>' +
          (x.versi > 1 ? '<span class="kecil mute">Diperbarui (versi ' + x.versi + ')</span>' : '') + '</div><div style="text-align:right"><div class="angka" style="font-size:28px">' + angka(x.nilai) + '</div>' + katL(x.kategori) + '</div></div>' +
          batang(x.komponen) +
          '<div class="kj-umpan"><div><b>Yang sudah baik</b><p>' + esc(x.baik || '-') + '</p></div><div><b>Perlu ditingkatkan</b><p>' + esc(x.tingkatkan || '-') + '</p></div><div><b>Rekomendasi</b><p>' + esc(x.rekomendasi || '-') + '</p></div></div>' +
          (x.tanggapan ? '<div class="kj-tanggap"><b>Tanggapan Anda</b><p>' + esc(x.tanggapan) + '</p>' + (x.tanggapan_jawab ? '<b>Jawaban pengelola</b><p>' + esc(x.tanggapan_jawab) + '</p>' : '<p class="kecil mute">Menunggu jawaban.</p>') + '</div>' : '') +
          '<div class="baris" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn kecil" data-cetak="' + esc(x.bulan) + '">' + P.ikon('dokumen') + ' Laporan / PDF</button>' +
          (x.bolehTanggap ? '<button class="btn kecil" data-tanggap="' + i + '">Kirim tanggapan</button><span class="kecil mute" style="align-self:center">sampai ' + esc(P.tglIndo(x.batasTanggap)) + '</span>' : '') + '</div></div>';
      }).join('');
      w.innerHTML = h;
      $$('[data-cetak]', w).forEach(function (b) { b.onclick = function () { cetakLaporan(b.dataset.cetak); }; });
      $$('[data-tanggap]', w).forEach(function (b) {
        b.onclick = function () {
          var x = r.baris[Number(b.dataset.tanggap)];
          P.lembar({ judul: 'Tanggapan ' + x.nama, isi: '<p class="kecil mute" style="margin-top:0">Sampaikan klarifikasi atau keberatan Anda dengan sopan. Tanggapan dibaca Asisten Lapangan dan hanya bisa dikirim sekali.</p><label class="f"><span class="wajib">Tanggapan</span><textarea id="kj_tg" maxlength="1500"></textarea></label>' + tombolRapikan('kj_tg'),
            tombol: [{ label: 'Batal', klik: function (l) { l.tutup(); } }, { label: 'Kirim', kelas: 'utama', klik: function (l, btn) {
              P.sibuk(btn, true); P.api('kinerja', { aksi: 'tanggapan', bulan: x.bulan, teks: $('#kj_tg').value }).then(function () { l.tutup(); P.toast('Tanggapan terkirim.'); A.kinerjaSaya(w); }, function (e) { P.sibuk(btn, false); P.galat(e); });
            } }] });
          pasangRapikan();
        };
      });
    }, function (e) { P.gagalMuat(w, e, function () { A.kinerjaSaya(w); }); });
  };

  function cetakLaporan(bulan, orangId) {
    var jendela = window.open('', '_blank'); if (!jendela) return P.toast('Izinkan jendela baru untuk mencetak.', true);
    jendela.document.write('<p style="font-family:sans-serif">Menyiapkan laporan…</p>');
    P.api('kinerja', { aksi: 'laporan', bulan: bulan, orang_id: orangId }).then(function (r) {
      var x = r.hasil, id = r.identitas;
      jendela.document.open();
      jendela.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan kinerja ' + esc(id.nama) + ' ' + esc(x.nama) + '</title><style>' +
        '@page{size:A4;margin:16mm}body{font-family:Arial,sans-serif;font-size:10.5pt;color:#111;margin:0}h1{font-size:15pt;margin:0}h2{font-size:11.5pt;margin:16px 0 6px;border-bottom:1px solid #999;padding-bottom:3px}' +
        'table{width:100%;border-collapse:collapse}td,th{border:1px solid #bbb;padding:5px 7px;text-align:left;vertical-align:top}th{background:#eef2f7}.r{text-align:right}.mute{color:#555;font-size:9pt}.besar{font-size:22pt;font-weight:bold}' +
        '.kepala{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #1f3a6e;padding-bottom:8px}.kat{display:inline-block;padding:3px 10px;border-radius:12px;background:#eef2f7;font-weight:bold}</style></head><body>' +
        '<div class="kepala"><div><div class="mute">' + esc(r.sppg.nama || '') + '</div><h1>Laporan Penilaian Kinerja Relawan</h1><div>Periode ' + esc(x.nama) + (x.versi > 1 ? ' · versi ' + x.versi : '') + '</div></div>' +
        '<div style="text-align:right"><div class="besar">' + angka(x.nilai) + '</div><span class="kat">' + esc(x.kategori) + '</span></div></div>' +
        '<h2>Identitas</h2><table><tr><th style="width:30%">Nama</th><td>' + esc(id.nama) + '</td></tr><tr><th>Divisi</th><td>' + esc(id.divisi || '-') + '</td></tr><tr><th>Jabatan</th><td>' + esc(id.jabatan || '-') + '</td></tr></table>' +
        '<h2>Rincian komponen</h2><table><tr><th>Komponen</th><th class="r">Bobot</th><th class="r">Nilai (0–100)</th></tr>' + x.komponen.map(function (k) { return '<tr><td>' + esc(k.nama) + '</td><td class="r">' + k.bobot + '%</td><td class="r">' + angka(k.nilai) + '</td></tr>'; }).join('') +
        '<tr><th>Nilai akhir</th><th></th><th class="r">' + angka(x.nilai) + '</th></tr></table>' +
        '<h2>Umpan balik</h2><table><tr><th style="width:30%">Yang sudah baik</th><td>' + esc(x.baik || '-') + '</td></tr><tr><th>Perlu ditingkatkan</th><td>' + esc(x.tingkatkan || '-') + '</td></tr><tr><th>Rekomendasi pengembangan</th><td>' + esc(x.rekomendasi || '-') + '</td></tr></table>' +
        '<h2>Riwayat</h2><table><tr><th>Periode</th><th class="r">Nilai</th><th>Kategori</th></tr>' + r.riwayat.map(function (y) { return '<tr><td>' + esc(y.nama) + '</td><td class="r">' + angka(y.nilai) + '</td><td>' + esc(y.kategori) + '</td></tr>'; }).join('') + '</table>' +
        '<p class="mute" style="margin-top:16px">Kategori: 90–100 Sangat Baik · 80–89,99 Baik · 70–79,99 Cukup · 60–69,99 Perlu Pembinaan · di bawah 60 Perlu Evaluasi Khusus. Dokumen ini rahasia, hanya untuk relawan bersangkutan dan pengelola. ' +
        'Hasil penilaian dipakai untuk pembinaan, pengembangan kompetensi, apresiasi, dan pertimbangan penugasan; tidak otomatis memotong insentif.</p>' +
        '<script>setTimeout(function(){window.print()},400)<\/script></body></html>');
      jendela.document.close();
    }, function (e) { jendela.close(); P.galat(e); });
  }

  // ================= RAPIKAN DENGAN AI (dipakai ulang di semua kolom catatan) =================
  function tombolRapikan(idTeks, orangId, jenis) {
    return '<div class="baris" style="gap:8px;margin:-4px 0 10px"><button type="button" class="btn kecil kj-rapikan" data-t="' + idTeks + '" data-o="' + esc(orangId || '') + '" data-j="' + esc(jenis || '') + '">' + P.ikon('bintang') + ' Rapikan dengan AI</button>' +
      '<span class="kecil mute" style="align-self:center">Bahasa baku & sopan; Anda yang memutuskan dipakai atau tidak.</span></div><div class="kj-saran" id="' + idTeks + '_s" hidden></div>';
  }
  function pasangRapikan(akar) {
    $$('.kj-rapikan', akar || document).forEach(function (b) {
      if (b._ok) return; b._ok = 1;
      b.onclick = function () {
        var ta = $('#' + b.dataset.t), kotak = $('#' + b.dataset.t + '_s'); if (!ta) return;
        P.sibuk(b, true);
        P.api('kinerja', { aksi: 'rapikan', teks: ta.value, orang_id: b.dataset.o, jenis: b.dataset.j }).then(function (r) {
          P.sibuk(b, false); kotak.hidden = false;
          kotak.innerHTML = '<span class="kecil mute">Usulan AI — periksa sebelum dipakai</span><p>' + esc(r.teks) + '</p><div class="baris" style="gap:8px"><button type="button" class="btn kecil utama" data-pakai>Pakai</button><button type="button" class="btn kecil" data-batal>Batal</button></div>';
          $('[data-pakai]', kotak).onclick = function () { ta.value = r.teks; kotak.hidden = true; };
          $('[data-batal]', kotak).onclick = function () { kotak.hidden = true; };
        }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
    });
  }
  A.tombolRapikanAi = tombolRapikan; A.pasangRapikanAi = pasangRapikan;

  // ================= MENILAI (Koordinator, Juru Utama Masak, Aslap) =================
  A.kinerjaNilai = function (w, st) {
    var per = (st.periode || []).filter(function (p) { return p.status !== 'SAH'; });
    if (!per.length) { w.innerHTML = P.kosong('Belum ada periode penilaian', 'Asisten Lapangan membuka periode penilaian setiap akhir bulan. Anda akan diberi tahu.'); return; }
    var bulan = A.kinerjaNilai.b && per.some(function (p) { return p.bulan === A.kinerjaNilai.b; }) ? A.kinerjaNilai.b : (st.bulanTugas || per[0].bulan);
    w.innerHTML = '<div class="baris" style="gap:8px;flex-wrap:wrap"><label class="f mini"><span>Bulan</span><select id="kn_b">' + per.map(function (p) { return '<option value="' + p.bulan + '"' + (p.bulan === bulan ? ' selected' : '') + '>' + esc(p.nama) + '</option>'; }).join('') + '</select></label></div><div id="kn_w"><div class="kerangka"></div></div>';
    $('#kn_b').onchange = function () { A.kinerjaNilai.b = this.value; A.kinerjaNilai(w, st); };
    var ww = $('#kn_w');
    P.api('kinerja', { aksi: 'tugasSaya', bulan: bulan }).then(function (r) {
      var tugas = r.baris.filter(function (x) { return x.ditugaskan; }), lain = r.baris.filter(function (x) { return !x.ditugaskan; });
      var kirim = tugas.filter(function (x) { return x.status === 'KIRIM'; }).length;
      var item = function (x) {
        return '<button class="item" data-o="' + esc(x.orang_id) + '"' + (x.terkunci ? ' disabled' : '') + '><span class="inisial">' + P.inisial(x.nama) + '</span><span class="t"><b>' + esc(x.nama) + '</b><span class="kecil mute">' +
          esc([x.divisi, x.jabatan, x.lingkup === 'TEKNIS' ? 'penilaian teknis' : ''].filter(Boolean).join(' · ')) + '</span>' + (x.catatan_kembali ? '<span class="kecil merah-teks">Dikembalikan: ' + esc(x.catatan_kembali) + '</span>' : '') + '</span>' +
          (x.terkunci ? A.lencana('Sah', 'hijau') : lenc(ST_I, x.status)) + '</button>';
      };
      ww.innerHTML = '<div class="kartu" style="margin:10px 0"><div class="baris antara"><div><b>' + esc(r.nama) + '</b><div class="kecil mute">' + lenc(ST_P, r.status).replace('<span', '<span style="margin-right:6px"') + (r.batas_isi ? 'batas isi ' + esc(P.tglIndo(r.batas_isi)) : '') + '</div></div>' +
        '<div style="text-align:right"><div class="angka" style="font-size:22px">' + kirim + '/' + tugas.length + '</div><span class="kecil mute">terkirim</span></div></div>' +
        '<div class="kj-bar" style="margin-top:8px"><i style="width:' + (tugas.length ? Math.round(kirim / tugas.length * 100) : 0) + '%"></i></div></div>' +
        (tugas.length ? '<div class="daftar">' + tugas.map(item).join('') + '</div>' : P.kosong('Tidak ada tugas menilai', 'Anda tidak ditugaskan menilai siapa pun bulan ini.')) +
        (lain.length ? '<details style="margin-top:14px"><summary class="kecil"><b>Nilai relawan lain</b> (penilai tambahan, ' + lain.length + ')</summary><div class="daftar">' + lain.map(item).join('') + '</div></details>' : '') +
        '<p class="kecil mute" style="margin-top:12px">Isian Anda rahasia: relawan dan penilai lain tidak melihat nilai maupun catatan Anda. Relawan hanya menerima umpan balik gabungan yang sudah disetujui.</p>';
      $$('[data-o]', ww).forEach(function (b) { b.onclick = function () { formNilai(r.bulan, b.dataset.o, function () { A.kinerjaNilai(w, st); }, r.baris.map(function (x) { return x.orang_id; })); }; });
    }, function (e) { P.gagalMuat(ww, e, function () { A.kinerjaNilai(w, st); }); });
  };

  function formNilai(bulan, oid, selesai, urutan) {
    P.api('kinerja', { aksi: 'isianAmbil', bulan: bulan, orang_id: oid }).then(function (f) {
      var o = f.objek, b = f.bukti || {}, kh = b.kehadiran;
      var bukti = '<div class="kj-bukti"><b class="kecil">Bukti ' + esc(f.nama) + '</b><div class="kj-ringkas">' +
        (kh ? '<div><b>' + kh.hadir + '</b><span>Hadir</span></div><div><b>' + kh.terlambat + '</b><span>Terlambat</span></div><div><b>' + kh.alfa + '</b><span>Alfa</span></div><div><b>' + kh.izin + '</b><span>Izin/sakit</span></div><div><b>' + kh.lupaPulang + '</b><span>Lupa pulang</span></div>' : '<div><span>Belum ada data kehadiran</span></div>') +
        '<div><b>' + (b.tugas || 0) + '</b><span>Tugas harian</span></div><div><b>' + (b.ceklis || 0) + '</b><span>Ceklis</span></div><div><b>' + ((b.kendala || 0) + (b.insiden || 0)) + '</b><span>Laporan kendala</span></div></div>' +
        (b.otomatis && b.otomatis.length ? '<div class="kecil" style="margin:4px 0"><b>Nilai tambah otomatis:</b> ' + esc(b.otomatis.join('; ')) + '</div>' : '') + '<span class="kecil mute">Kehadiran dan nilai tambah otomatis dihitung sendiri oleh sistem; jangan dinilai ulang di sini.</span></div>';
      var skala = '<div class="kj-legenda kecil">' + [5, 4, 3, 2, 1].map(function (n) { return '<span><b>' + n + '</b> ' + esc(f.skala[n]) + '</span>'; }).join('') + '<span><b>TT</b> Tidak teramati (tidak dihitung)</span></div>';
      var grup = f.komponen.map(function (k) {
        var ind = f.indikator.filter(function (x) { return x.k === k.k; }); if (!ind.length) return '';
        return '<h3 class="kj-gk">' + esc(k.k + ' · ' + k.nama) + '</h3>' + ind.map(function (x) {
          var v = f.isi[x.id];
          return '<div class="kj-ind" data-id="' + esc(x.id) + '"><span>' + esc(x.teks) + '</span><div class="kj-skala">' + [1, 2, 3, 4, 5, 'TT'].map(function (n) {
            return '<button type="button" data-v="' + n + '" class="' + (String(v) === String(n) ? 'pilih' : '') + '"' + (f.bolehUbah ? '' : ' disabled') + '>' + n + '</button>';
          }).join('') + '</div></div>';
        }).join('');
      }).join('');
      var l = P.lembar({ judul: o.nama, isi: '<p class="kecil mute" style="margin-top:0">' + esc([o.divisi, o.jabatan, f.lingkup === 'TEKNIS' ? 'Anda menilai aspek teknis (Produktivitas & SOP)' : ''].filter(Boolean).join(' · ')) + '</p>' +
        (f.catatan_kembali && f.status === 'DIKEMBALIKAN' ? '<div class="kartu peringatan" style="margin-bottom:10px"><b>Dikembalikan pengelola:</b> ' + esc(f.catatan_kembali) + '</div>' : '') +
        (f.bolehUbah ? '' : '<div class="kartu" style="margin-bottom:10px">Penilaian bulan ini sudah ditutup atau disahkan. Isian hanya bisa dilihat.</div>') +
        bukti + skala + grup +
        '<label class="f" style="margin-top:12px"><span>Catatan internal (opsional)</span><textarea id="kn_c" maxlength="2000" placeholder="Contoh sikap atau kejadian yang mendukung nilai. Tidak dikirim apa adanya ke relawan."' + (f.bolehUbah ? '' : ' disabled') + '>' + esc(f.catatan || '') + '</textarea></label>' +
        (f.bolehUbah ? tombolRapikan('kn_c', oid) : ''),
        tombol: f.bolehUbah ? [{ label: 'Simpan draf', klik: function (y, btn) { simpan(y, btn, false); } }, { label: 'Kirim', kelas: 'utama', klik: function (y, btn) { simpan(y, btn, true); } }] : [{ label: 'Tutup', klik: function (y) { y.tutup(); } }] });
      $$('.kj-ind', l.root).forEach(function (r) {
        $$('[data-v]', r).forEach(function (bt) { bt.onclick = function () { $$('[data-v]', r).forEach(function (z) { z.classList.remove('pilih'); }); bt.classList.add('pilih'); r.classList.remove('kosong'); }; });
      });
      pasangRapikan(l.root);
      function simpan(y, btn, kirim) {
        var isi = {}, kosong = 0;
        $$('.kj-ind', l.root).forEach(function (r) { var p = $('.pilih', r); if (p) isi[r.dataset.id] = p.dataset.v === 'TT' ? 'TT' : Number(p.dataset.v); else { kosong++; if (kirim) r.classList.add('kosong'); } });
        if (kirim && kosong) { P.toast(kosong + ' indikator belum dipilih (pilih nilai atau TT).', true); var k1 = $('.kj-ind.kosong', l.root); if (k1) k1.scrollIntoView({ block: 'center' }); return; }
        P.sibuk(btn, true);
        P.api('kinerja', { aksi: 'isianSimpan', bulan: bulan, orang_id: oid, isi: isi, catatan: $('#kn_c').value, kirim: kirim }).then(function () {
          y.tutup(); P.toast(kirim ? 'Penilaian ' + o.nama + ' terkirim.' : 'Draf tersimpan.');
          if (selesai) selesai();
        }, function (e) { P.sibuk(btn, false); P.galat(e); });
      }
    }, P.galat);
  }

  // ================= VALIDASI & PENGESAHAN (Aslap/Admin) · HASIL (Kepala) =================
  A.kinerjaKelola = function (w, st) {
    var per = st.periode || [];
    var bulan = A.kinerjaKelola.b && per.some(function (p) { return p.bulan === A.kinerjaKelola.b; }) ? A.kinerjaKelola.b : (per[0] || {}).bulan;
    var atas = '<div class="baris" style="gap:8px;flex-wrap:wrap;align-items:flex-end">' + (per.length ? '<label class="f mini"><span>Bulan</span><select id="kk_b">' + per.map(function (p) { return '<option value="' + p.bulan + '"' + (p.bulan === bulan ? ' selected' : '') + '>' + esc(p.nama) + '</option>'; }).join('') + '</select></label>' : '') +
      (st.kelola ? '<button class="btn" id="kk_buka">' + P.ikon('tambah') + ' Buka bulan</button><button class="btn" id="kk_skema">Bobot & indikator</button>' : '') + '</div>';
    if (!bulan) { w.innerHTML = atas + P.kosong('Belum ada periode penilaian', st.kelola ? 'Buka periode untuk bulan yang akan dinilai. Penilai mendapat notifikasi.' : 'Belum ada hasil penilaian.'); pasangAtas(); return; }
    w.innerHTML = atas + '<div id="kk_w"><div class="kerangka"></div></div>';
    pasangAtas();
    $('#kk_b').onchange = function () { A.kinerjaKelola.b = this.value; A.kinerjaKelola(w, st); };
    var ww = $('#kk_w'), ulang = function () { P.api('kinerja', { aksi: 'status' }).then(function (s2) { A.kinerjaKelola(w, s2); }); };
    function pasangAtas() {
      var bb = $('#kk_buka'); if (bb) bb.onclick = function () { bukaBulan(ulang); };
      var bs = $('#kk_skema'); if (bs) bs.onclick = function () { aturSkema(); };
    }
    P.api('kinerja', { aksi: 'daftar', bulan: bulan }).then(function (r) {
      var p = r.periode, hit = {}; r.baris.forEach(function (x) { hit[x.status] = (hit[x.status] || 0) + 1; });
      var aksi = [];
      if (r.kelola) {
        if (p.status === 'DIBUKA') aksi.push(['hitung', 'Hitung sementara', ''], ['tutup', 'Tutup penilaian', 'utama']);
        if (p.status === 'DITUTUP') aksi.push(['hitung', 'Hitung ulang', ''], ['sahkan', 'Sahkan semua yang siap', 'utama'], ['bukaLagi', 'Buka lagi', '']);
        if (p.status !== 'DIBUKA' && (hit.BELUM_MEMADAI || 0) && !(hit.SIAP || 0) && !(hit.PROSES || 0)) aksi.push(['sahkanBelum', 'Sahkan "data belum memadai"', '']);
        if (hit.SAH && !p.terbit) aksi.push(['terbitkan', p.uji_coba ? 'Terbitkan (uji coba)' : 'Terbitkan ke relawan', 'utama']);
        if (p.terbit) aksi.push(['tarikTerbit', 'Tarik terbit', '']);
      }
      var h = '<div class="kartu" style="margin:10px 0"><div class="baris antara" style="align-items:flex-start;gap:8px"><div><b>' + esc(p.nama) + '</b> ' + lenc(ST_P, p.status) + (p.uji_coba ? ' ' + A.lencana('Uji coba', 'kuning') : '') + (p.terbit ? ' ' + A.lencana('Terbit', 'hijau') : '') +
        '<div class="kecil mute">Batas isi ' + esc(P.tglIndo(p.batas_isi)) + ' · target sah ' + esc(P.tglIndo(p.batas_sah)) + ' · skema versi ' + esc(p.skema_versi || '1') + '</div></div>' +
        (r.progres ? '<div style="text-align:right"><div class="angka" style="font-size:22px">' + r.progres.kirim + '/' + r.progres.harus + '</div><span class="kecil mute">isian terkirim</span></div>' : '') + '</div>' +
        (r.progres ? '<div class="kj-bar" style="margin-top:8px"><i style="width:' + (r.progres.harus ? Math.round(r.progres.kirim / r.progres.harus * 100) : 0) + '%"></i></div>' : '') +
        '<div class="kj-hit">' + Object.keys(ST_H).filter(function (k) { return hit[k]; }).map(function (k) { return lenc(ST_H, k).replace('</span>', ' · ' + hit[k] + '</span>'); }).join(' ') + '</div>' +
        (aksi.length ? '<div class="baris" style="gap:8px;flex-wrap:wrap;margin-top:10px">' + aksi.map(function (x) { return '<button class="btn ' + x[2] + '" data-a="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' : '') +
        (p.uji_coba && r.kelola ? '<p class="kecil mute" style="margin:8px 0 0">Bulan uji coba: hasil dihitung dan bisa disahkan, tetapi tidak diterbitkan ke relawan kecuali Anda memilih tetap terbitkan.</p>' : '') + '</div>';
      if (r.ringkas.length) h += '<details class="kartu" style="margin-bottom:10px"><summary><b>Ringkasan per divisi</b> <span class="kecil mute">(rata-rata hasil siap/sah)</span></summary><div class="gulir"><table class="mx rapat"><thead><tr><th>Divisi</th><th>Rata-rata</th><th>Kategori</th></tr></thead><tbody>' +
        r.ringkas.map(function (g) { return '<tr><td>' + esc(g.divisi) + '</td><td>' + angka(g.rata) + '</td><td class="kecil">' + Object.keys(g.kategori).map(function (k) { return esc(k) + ' ' + g.kategori[k]; }).join(' · ') + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
      h += r.baris.length ? '<div class="daftar">' + r.baris.map(function (x) {
        return '<button class="item" data-h="' + esc(x.id) + '"><span class="inisial">' + P.inisial(x.nama) + '</span><span class="t"><b>' + esc(x.nama) + '</b><span class="kecil mute">' + esc([x.divisi, x.penilai ? 'penilai ' + x.penilai : ''].filter(Boolean).join(' · ')) + '</span>' +
          (x.tanda.length || x.tanggapan ? '<span class="kj-tanda">' + x.tanda.map(function (t) { return A.lencana(TANDA[t] || t, t === 'BELUM_MEMADAI' ? '' : 'kuning'); }).join(' ') + (x.tanggapan ? ' ' + A.lencana('Tanggapan baru', 'merah') : '') + '</span>' : '') + '</span>' +
          '<span class="kj-kanan"><b>' + angka(x.nilai) + '</b>' + (x.nilai !== null ? katL(x.kategori) : '') + (r.kelola || x.nilai === null ? lenc(ST_H, x.status) : '') + '</span></button>';
      }).join('') + '</div>' : P.kosong('Belum ada hasil', r.kelola ? 'Tekan Hitung sementara untuk melihat hasil dari isian yang sudah terkirim.' : 'Belum ada hasil yang sah.');
      if (r.belum && r.belum.length) h += '<p class="kecil mute" style="margin-top:10px">Belum dihitung: ' + r.belum.map(function (x) { return esc(x.nama); }).join(', ') + '.</p>';
      h += '<p class="kecil mute" style="margin-top:12px">' + P.ikon('kunci') + ' Rahasia. Jangan membagikan nilai individu; penghargaan diumumkan tanpa nilai. Hasil tidak dipakai memotong insentif.</p>';
      ww.innerHTML = h;
      $$('[data-h]', ww).forEach(function (b) { b.onclick = function () { detail(b.dataset.h, ulang); }; });
      $$('[data-a]', ww).forEach(function (b) {
        b.onclick = function () {
          var a = b.dataset.a, d = { aksi: a, bulan: bulan };
          if (a === 'sahkan') { d.semua = true; }
          if (a === 'sahkanBelum') { d.aksi = 'sahkan'; d.semua = true; d.termasukBelum = true; }
          var lanjut = function (paksa) {
            if (paksa) d.paksa = true;
            P.sibuk(b, true);
            P.api('kinerja', d).then(function (x) {
              P.toast(a === 'sahkan' || a === 'sahkanBelum' ? x.disahkan + ' hasil disahkan.' : a === 'terbitkan' ? x.terbit + ' relawan diberi tahu hasilnya.' : a === 'tutup' ? 'Penilaian ditutup dan dihitung.' : 'Selesai.');
              ulang();
            }, function (e) { P.sibuk(b, false); P.galat(e); });
          };
          if (a === 'tutup') return P.konfirmasi('Tutup penilaian ' + p.nama + '?', 'Penilai tidak bisa mengubah isian lagi (kecuali dikembalikan). Hasil dihitung.', 'Tutup').then(function (y) { if (y) lanjut(); });
          if (a === 'terbitkan' && p.uji_coba) return P.konfirmasi('Terbitkan bulan uji coba?', p.nama + ' ditandai uji coba. Bila diterbitkan, relawan melihat hasilnya.', 'Tetap terbitkan', true).then(function (y) { if (y) lanjut(true); });
          if (a === 'terbitkan') return P.konfirmasi('Terbitkan hasil ' + p.nama + '?', 'Setiap relawan hanya melihat hasilnya sendiri dan mendapat notifikasi.', 'Terbitkan').then(function (y) { if (y) lanjut(); });
          if (a === 'sahkan') return P.konfirmasi('Sahkan semua yang siap?', 'Hasil yang sah tidak bisa diubah kecuali lewat Koreksi yang tercatat. Umpan balik yang masih kosong diisi otomatis dari nilai komponen.', 'Sahkan').then(function (y) { if (y) lanjut(); });
          lanjut();
        };
      });
    }, function (e) { P.gagalMuat(ww, e, function () { A.kinerjaKelola(w, st); }); });
  };

  function bukaBulan(selesai) {
    P.lembar({ judul: 'Buka periode penilaian', isi: '<label class="f"><span class="wajib">Bulan yang dinilai</span><input type="month" id="kb_b" value="' + bulanLalu() + '"></label>' +
      '<p class="kecil mute">Penilai (Koordinator, Juru Utama Masak, Asisten Lapangan) mendapat notifikasi dan batas isi tanggal ' + 'sesuai Pengaturan. Bulan pada setelan NILAI_UJI_COBA otomatis ditandai uji coba.</p>',
      tombol: [{ label: 'Batal', klik: function (l) { l.tutup(); } }, { label: 'Buka', kelas: 'utama', klik: function (l, btn) {
        P.sibuk(btn, true); P.api('kinerja', { aksi: 'buka', bulan: $('#kb_b').value }).then(function (r) {
          l.tutup(); A.kinerjaKelola.b = r.bulan; P.toast(r.objek + ' relawan dinilai oleh ' + r.penilai + ' penilai' + (r.uji_coba ? ' (uji coba)' : '') + '.'); selesai();
        }, function (e) { P.sibuk(btn, false); P.galat(e); });
      } }] });
  }

  function aturSkema() {
    P.api('kinerja', { aksi: 'skema' }).then(function (s) {
      var l = P.lembar({ judul: 'Bobot & indikator (versi ' + s.aktif.versi + ')', isi: '<p class="kecil mute" style="margin-top:0">Satu baris per indikator: <code>B | teks</code> (komponen B–F). Bagian: [Bobot], [Kategori], [Umum], [Koordinator], [Divisi: nama/alias]. Menyimpan membuat versi baru untuk periode yang dibuka sesudahnya; bulan yang sudah dibuka atau disahkan tidak berubah.</p>' +
        '<textarea id="ks_t" style="width:100%;min-height:340px;font-family:monospace;font-size:12px">' + esc(s.aktif.teks) + '</textarea>' +
        '<label class="f"><span>Catatan perubahan</span><input id="ks_c" maxlength="200"></label>' +
        '<details class="kecil"><summary>Riwayat versi (' + s.versi.length + ')</summary>' + s.versi.map(function (v) { return '<div>Versi ' + esc(v.versi) + ' · ' + esc(v.status) + ' · ' + esc(v.berlaku_mulai || '') + (v.catatan ? ' · ' + esc(v.catatan) : '') + '</div>'; }).join('') + '</details>',
        tombol: [{ label: 'Isi bawaan', klik: function () { $('#ks_t').value = s.bawaan; } }, { label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Simpan versi baru', kelas: 'utama', klik: function (y, btn) {
          P.sibuk(btn, true); P.api('kinerja', { aksi: 'skemaSimpan', teks: $('#ks_t').value, catatan: $('#ks_c').value }).then(function (r) { y.tutup(); P.toast(r.pesan); }, function (e) { P.sibuk(btn, false); P.galat(e); });
        } }] });
      return l;
    }, P.galat);
  }

  function detail(id, ulang) {
    P.api('kinerja', { aksi: 'detail', id: id }).then(function (x) {
      var kelola = x.kelola, id2 = x.identitas, bolehUmpan = kelola && x.status !== 'SAH';
      var kom = '<div class="gulir"><table class="mx rapat"><thead><tr><th>Komponen</th><th>Bobot</th><th>Nilai</th></tr></thead><tbody>' + x.komponen.map(function (k) {
        return '<tr><td>' + esc(k.nama) + '<div class="kecil mute">' + esc((k.sumber === 'OTOMATIS' ? 'Otomatis · ' : '') + (k.ket || '')) + '</div></td><td>' + (k.nonaktif ? '–' : k.bobot + '%') + '</td><td><b>' + angka(k.nilai) + '</b></td></tr>';
      }).join('') + '<tr><th>Nilai akhir</th><th></th><th>' + angka(x.nilai) + '</th></tr></tbody></table></div>';
      var pen = x.penilai.length ? '<h3 class="kj-gk">Sebaran penilai (' + x.penilai.length + ' dari ' + Math.max(1, x.penilaiHarus) + ')</h3>' + x.penilai.map(function (p) {
        return '<div class="kartu" style="margin:6px 0;padding:10px"><div class="baris antara"><b class="kecil">' + esc(p.label) + '</b>' + lenc(ST_I, p.status) + '</div><div class="kecil">' + Object.keys(p.nilai).sort().map(function (k) { return k + ' ' + p.nilai[k]; }).join(' · ') + '</div>' +
          (p.rendah.length ? '<div class="kecil merah-teks">Rendah: ' + esc(p.rendah.join('; ')) + '</div>' : '') + (p.tinggi.length ? '<div class="kecil" style="color:var(--hijau)">Tinggi: ' + esc(p.tinggi.slice(0, 4).join('; ')) + '</div>' : '') + '</div>';
      }).join('') : '';
      var cat = x.catatan.length ? '<h3 class="kj-gk">Catatan penilai (internal, tanpa nama)</h3><ul class="kecil">' + x.catatan.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' : '';
      var umpan = '<h3 class="kj-gk">Umpan balik untuk relawan</h3>' + (bolehUmpan ? '<div class="baris" style="gap:8px;flex-wrap:wrap;margin-bottom:8px"><button type="button" class="btn kecil" id="kd_oto">Susun otomatis</button><button type="button" class="btn kecil" id="kd_ai">' + P.ikon('bintang') + ' Susun dengan AI</button></div>' : '') +
        [['baik', 'Yang sudah baik'], ['tingkatkan', 'Perlu ditingkatkan'], ['rekomendasi', 'Rekomendasi pengembangan']].map(function (f) {
          return bolehUmpan ? '<label class="f"><span>' + f[1] + '</span><textarea id="kd_' + f[0] + '" maxlength="1500">' + esc(x.umpan[f[0]] || '') + '</textarea></label>' + tombolRapikan('kd_' + f[0], id2.orang_id, f[0] === 'rekomendasi' ? 'pembinaan' : '')
            : '<div class="kecil" style="margin:4px 0"><b>' + f[1] + ':</b> ' + esc(x.umpan[f[0]] || '-') + '</div>';
        }).join('') + (bolehUmpan ? '<p class="kecil mute">Kosong saat disahkan = diisi otomatis dari nilai komponen.</p>' : '');
      var tg = x.tanggapan.teks ? '<h3 class="kj-gk">Tanggapan relawan</h3><p>' + esc(x.tanggapan.teks) + '</p>' + (x.tanggapan.jawab ? '<p class="kecil"><b>Jawaban:</b> ' + esc(x.tanggapan.jawab) + '</p>' : kelola ? '<label class="f"><span>Jawaban</span><textarea id="kd_jw"></textarea></label><button class="btn kecil" id="kd_jwk">Kirim jawaban</button>' : '') : '';
      var riw = x.riwayat.length ? '<details class="kecil" style="margin-top:8px"><summary>Riwayat koreksi (' + x.riwayat.length + ')</summary>' + x.riwayat.map(function (r) { return '<div>Versi ' + r.versi + ': ' + angka(r.nilai === '' ? null : Number(r.nilai)) + ' ' + esc(r.kategori) + ' — ' + esc(r.alasan) + '</div>'; }).join('') + '</details>' : '';
      var tombol = [];
      if (kelola) {
        if (bolehUmpan) tombol.push({ label: 'Simpan umpan balik', klik: function (l, btn) { simpanUmpan(btn).then(function () { P.toast('Umpan balik tersimpan.'); }); } });
        if (['SIAP', 'KOREKSI', 'BELUM_MEMADAI'].indexOf(x.status) >= 0 && x.periodeStatus !== 'DIBUKA') tombol.push({ label: 'Sahkan', kelas: 'utama', klik: function (l, btn) {
          simpanUmpan(btn).then(function () { return P.api('kinerja', { aksi: 'sahkan', id: x.id }); }).then(function (r) { l.tutup(); P.toast(r.disahkan ? 'Disahkan.' : 'Tidak ada yang disahkan.'); ulang(); }, function (e) { P.sibuk(btn, false); P.galat(e); });
        } });
        if (x.status === 'SAH') tombol.push({ label: 'Koreksi', klik: function (l) { alasan('Koreksi hasil ' + id2.nama, 'Alasan koreksi (dicatat dan disimpan di riwayat)', function (t) { return P.api('kinerja', { aksi: 'koreksi', id: x.id, alasan: t }).then(function (r) { l.tutup(); P.toast(r.pesan); ulang(); }); }); } });
      }
      tombol.push({ label: 'Laporan', klik: function () { if (x.status === 'SAH') cetakLaporan(x.bulan, id2.orang_id); else P.toast('Laporan tersedia setelah disahkan.', true); } });
      var l = P.lembar({ judul: id2.nama + ' · ' + x.namaBulan, isi: '<div class="baris antara" style="align-items:flex-start"><div class="kecil mute">' + esc([id2.divisi, id2.jabatan].filter(Boolean).join(' · ')) + '<br>' + lenc(ST_H, x.status) + (x.versi > 1 ? ' versi ' + x.versi : '') + '</div>' +
        '<div style="text-align:right"><div class="angka" style="font-size:26px">' + angka(x.nilai) + '</div>' + katL(x.kategori) + '</div></div>' +
        (x.tanda.length ? '<div style="margin:8px 0">' + x.tanda.map(function (t) { return A.lencana(TANDA[t] || t, 'kuning'); }).join(' ') + '</div>' : '') + kom + pen + cat + umpan + tg + riw +
        (kelola && x.penilai.length && x.status !== 'SAH' ? '<div class="baris" style="gap:8px;flex-wrap:wrap;margin-top:12px"><button type="button" class="btn kecil" id="kd_kb">Kembalikan ke penilai</button><button type="button" class="btn kecil" id="kd_id">Buka identitas penilai</button></div>' :
          kelola && x.penilai.length ? '<div style="margin-top:12px"><button type="button" class="btn kecil" id="kd_id">Buka identitas penilai</button></div>' : ''),
        tombol: tombol });
      pasangRapikan(l.root);
      function simpanUmpan(btn) {
        if (!bolehUmpan) return Promise.resolve();
        if (btn) P.sibuk(btn, true);
        return P.api('kinerja', { aksi: 'umpanSimpan', id: x.id, baik: $('#kd_baik').value, tingkatkan: $('#kd_tingkatkan').value, rekomendasi: $('#kd_rekomendasi').value }).then(function (r) { if (btn) P.sibuk(btn, false); return r; }, function (e) { if (btn) P.sibuk(btn, false); throw e; });
      }
      var isiUmpan = function (u) { ['baik', 'tingkatkan', 'rekomendasi'].forEach(function (k) { if ($('#kd_' + k)) $('#kd_' + k).value = u[k] || ''; }); };
      var bo = $('#kd_oto'); if (bo) bo.onclick = function () { isiUmpan(x.umpanOtomatis); };
      var ba = $('#kd_ai'); if (ba) ba.onclick = function () { P.sibuk(ba, true); P.api('kinerja', { aksi: 'umpanAi', id: x.id }).then(function (u) { P.sibuk(ba, false); isiUmpan(u); P.toast('Draf AI dimasukkan. Periksa sebelum menyimpan.'); }, function (e) { P.sibuk(ba, false); P.galat(e); }); };
      var bj = $('#kd_jwk'); if (bj) bj.onclick = function () { P.sibuk(bj, true); P.api('kinerja', { aksi: 'tanggapanJawab', id: x.id, jawab: $('#kd_jw').value }).then(function () { l.tutup(); P.toast('Jawaban terkirim.'); ulang(); }, function (e) { P.sibuk(bj, false); P.galat(e); }); };
      var bk = $('#kd_kb'); if (bk) bk.onclick = function () {
        P.lembar({ judul: 'Kembalikan ke penilai', isi: '<label class="f"><span class="wajib">Penilai</span><select id="kb_p">' + x.penilai.map(function (p) { return '<option value="' + esc(p.isian_id) + '">' + esc(p.label) + '</option>'; }).join('') + '</select></label><label class="f"><span class="wajib">Alasan</span><textarea id="kb_a" placeholder="mis. nilai SOP berbeda jauh dengan penilai lain, mohon diperiksa"></textarea></label>',
          tombol: [{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Kembalikan', kelas: 'utama', klik: function (y, btn) {
            P.sibuk(btn, true); P.api('kinerja', { aksi: 'kembalikan', id: x.id, isian_id: $('#kb_p').value, alasan: $('#kb_a').value }).then(function () { y.tutup(); l.tutup(); P.toast('Dikembalikan; penilai diberi tahu.'); ulang(); }, function (e) { P.sibuk(btn, false); P.galat(e); });
          } }] });
      };
      var bi = $('#kd_id'); if (bi) bi.onclick = function () {
        alasan('Buka identitas penilai', 'Alasan (dicatat di audit; gunakan hanya bila perlu klarifikasi)', function (t) {
          return P.api('kinerja', { aksi: 'bukaPenilai', id: x.id, alasan: t }).then(function (r) {
            P.lembar({ judul: 'Identitas penilai', isi: '<p class="kecil mute" style="margin-top:0">Pembukaan ini tercatat. Jangan sampaikan kepada relawan yang dinilai.</p>' + r.penilai.map(function (p) { return '<div>Penilai ' + p.ke + ': <b>' + esc(p.nama) + '</b> <span class="kecil mute">' + esc(p.peran) + '</span></div>'; }).join(''), tombol: [{ label: 'Tutup', klik: function (y) { y.tutup(); } }] });
          });
        });
      };
    }, P.galat);
  }
  function alasan(judul, label, kirim) {
    P.lembar({ judul: judul, isi: '<label class="f"><span class="wajib">' + esc(label) + '</span><textarea id="al_t"></textarea></label>', tombol: [{ label: 'Batal', klik: function (l) { l.tutup(); } }, { label: 'Lanjut', kelas: 'utama', klik: function (l, btn) {
      P.sibuk(btn, true); kirim($('#al_t').value).then(function () { l.tutup(); }, function (e) { P.sibuk(btn, false); P.galat(e); });
    } }] });
  }
})(window.Portal);
