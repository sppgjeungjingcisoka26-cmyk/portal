/* Portal SPPG — Anggaran harian: biaya per porsi BGN (bahan baku, sewa fasilitas, operasional) × PM harian + sampel,
 * dibandingkan realisasi (nota pemasok, insentif relawan & PIC, pengajuan biaya). Untuk Kepala SPPG, Pengawas Keuangan, Akuntan.
 * Semua angka dari database/Pengaturan; tidak ada nama SPPG atau data orang di berkas ini. */
(function (P) {
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  var rentang = null;
  var KOMP = [['bahan', 'Bahan baku', 'biru'], ['sewa', 'Sewa fasilitas', 'kuning'], ['operasional', 'Operasional', 'hijau']];
  function rp(n) { return A.rp(Math.round(n || 0)); }
  function angka(n) { return Number(n || 0).toLocaleString('id-ID'); }
  function tglLokal() { return A.tglLokal(); }

  P.vAnggaran = function (w) {
    var t = tglLokal();
    if (!rentang) rentang = { dari: t.slice(0, 8) + '01', sampai: t };
    w.innerHTML = '<div class="kepala-hal"><div><h2 style="margin:0">Anggaran harian</h2><p class="mute kecil">Anggaran = jumlah porsi (PM porsi kecil & besar' +
      ' + sampel) × biaya per porsi dari BGN, dipecah menjadi bahan baku, sewa fasilitas, dan operasional.</p></div></div>' +
      '<div class="baris" style="flex-wrap:wrap;gap:8px;align-items:flex-end"><button class="btn kecil" data-r="hari">Hari ini</button><button class="btn kecil" data-r="besok">Besok</button><button class="btn kecil" data-r="bulan">Bulan ini</button><button class="btn kecil" data-r="lalu">Bulan lalu</button><button class="btn kecil" data-r="minggu">Minggu ini</button>' +
      A.pilihTanggal('ag_d', rentang.dari, 'Dari') + A.pilihTanggal('ag_s', rentang.sampai, 'Sampai') + '<button class="btn utama" id="ag_ok">Tampilkan</button></div>' +
      '<div id="ag_isi" style="margin-top:12px"><div class="kerangka"></div></div><div id="ag_pagu" style="margin-top:18px"></div>';
    $$('[data-r]', w).forEach(function (b) { b.onclick = function () {
      var r = b.dataset.r, tt = tglLokal();
      if (r === 'hari') rentang = { dari: tt, sampai: tt };
      if (r === 'besok') { var bs = A.geser(tt, 1); rentang = { dari: bs, sampai: bs }; }
      if (r === 'bulan') rentang = { dari: tt.slice(0, 8) + '01', sampai: tt };
      if (r === 'minggu') rentang = { dari: A.senin(tt), sampai: tt };
      if (r === 'lalu') { var d = new Date(tt.slice(0, 8) + '01T00:00:00'); d.setDate(0); var akhir = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); rentang = { dari: akhir.slice(0, 8) + '01', sampai: akhir }; }
      P.vAnggaran(w);
    }; });
    $('#ag_ok', w).onclick = function () { var d1 = $('#ag_d', w).value, s1 = $('#ag_s', w).value; rentang = { dari: d1, sampai: s1 && s1 >= d1 ? s1 : d1 }; P.vAnggaran(w); };
    $('#ag_d', w).addEventListener('change', function () { var s1 = $('#ag_s', w); if (!s1.value || s1.value < this.value) s1.value = this.value; });
    var aktif = rentang.dari === rentang.sampai ? (rentang.dari === t ? 'hari' : rentang.dari === A.geser(t, 1) ? 'besok' : '') : rentang.dari === t.slice(0, 8) + '01' && rentang.sampai === t ? 'bulan' : '';
    $$('[data-r]', w).forEach(function (b) { b.classList.toggle('utama', b.dataset.r === aktif); });
    var isi = $('#ag_isi', w);
    P.api('anggaran', rentang).then(function (g) {
      var T = g.total, R = g.realisasi, totalReal = R.bahan + R.sewa + R.operasional;
      isi.innerHTML =
        '<div class="ag-ringkas">' +
        '<div class="kartu ag-angka"><span class="kecil mute">Total anggaran</span><b>' + rp(T.total) + '</b><span class="kecil mute">' + angka(T.porsi_dibiayai) + ' porsi dibiayai · ' + g.hari.length + ' hari</span></div>' +
        '<div class="kartu ag-angka"><span class="kecil mute">Realisasi tercatat</span><b>' + rp(totalReal) + '</b><span class="kecil mute">Sisa ' + rp(T.total - totalReal) + '</span></div>' +
        '<div class="kartu ag-angka"><span class="kecil mute">Penerima manfaat</span><b>' + angka(T.kecil + T.besar) + '</b><span class="kecil mute">kecil ' + angka(T.kecil) + ' · besar ' + angka(T.besar) + '</span></div>' +
        '<div class="kartu ag-angka"><span class="kecil mute">Sampel</span><b>' + angka(T.sampel_kecil + T.sampel_besar) + '</b><span class="kecil mute">' + (g.sampelDianggarkan ? 'ikut dianggarkan' : 'tidak dianggarkan') + '</span></div></div>' +
        '<div class="kartu"><h3 style="margin-top:0">Per komponen</h3>' + KOMP.map(function (k) {
          var ang = T[k[0]], re = R[k[0]] || 0, pr = ang ? Math.min(100, Math.round(re / ang * 100)) : 0, lebih = re > ang;
          return '<div class="ag-komp"><div class="baris antara"><b>' + k[1] + '</b><span>' + rp(re) + ' / ' + rp(ang) + '</span></div>' +
            '<div class="ag-bar"><span class="' + (lebih ? 'merah' : k[2]) + '" style="width:' + pr + '%"></span></div>' +
            '<div class="kecil mute">' + (lebih ? '<b style="color:var(--merah)">Melebihi ' + rp(re - ang) + '</b>' : 'Sisa ' + rp(ang - re)) + ' · ' + keterangan(k[0], g) + '</div></div>';
        }).join('') + '</div>' +
        kartuOps(g.operasional) +
        '<div class="kartu"><div class="baris antara" style="flex-wrap:wrap;gap:8px"><h3 style="margin:0">Rincian per hari</h3><button class="btn kecil" id="ag_xl">Unduh Excel</button></div>' +
        (g.hari.length ? '<div class="gulir"><table class="mx rapat"><thead><tr><th>Tanggal</th><th>PM kecil</th><th>PM besar</th><th>Sampel</th><th>Bahan baku</th><th>Sewa</th><th>Operasional</th><th>Total</th></tr></thead><tbody>' +
          g.hari.map(function (h) { return '<tr><td>' + esc(P.tglIndo(h.tanggal)) + '</td><td>' + angka(h.kecil) + '</td><td>' + angka(h.besar) + '</td><td>' + angka(h.sampel_kecil + h.sampel_besar) + '</td><td>' + rp(h.bahan) + '</td><td>' + rp(h.sewa) + '</td><td>' + rp(h.operasional) + '</td><td><b>' + rp(h.total) + '</b></td></tr>'; }).join('') +
          '</tbody><tfoot><tr><th>Jumlah</th><th>' + angka(T.kecil) + '</th><th>' + angka(T.besar) + '</th><th>' + angka(T.sampel_kecil + T.sampel_besar) + '</th><th>' + rp(T.bahan) + '</th><th>' + rp(T.sewa) + '</th><th>' + rp(T.operasional) + '</th><th>' + rp(T.total) + '</th></tr></tfoot></table></div>'
          : P.kosong('Tidak ada hari operasional', 'Pada rentang ini belum ada porsi. Periksa hari operasional dan acuan porsi instansi.')) + '</div>';
      $('#ag_xl', isi).onclick = function () {
        A.tulisExcel('Anggaran ' + g.dari + ' sd ' + g.sampai + '.xlsx', [{ nama: 'Anggaran', kepala: ['Tanggal', 'PM kecil', 'PM besar', 'Sampel kecil', 'Sampel besar', 'Porsi dibiayai', 'Bahan baku', 'Sewa fasilitas', 'Operasional', 'Total'], baris: [].concat(
          g.hari.map(function (h) { return [h.tanggal, h.kecil, h.besar, h.sampel_kecil, h.sampel_besar, h.porsi_dibiayai, h.bahan, h.sewa, h.operasional, h.total]; }),
          [['Jumlah', T.kecil, T.besar, T.sampel_kecil, T.sampel_besar, T.porsi_dibiayai, T.bahan, T.sewa, T.operasional, T.total], [], ['Realisasi', '', '', '', '', '', R.bahan, R.sewa, R.operasional, totalReal]]) }]);
      };
      kartuPagu($('#ag_pagu', w), g);
    }, function (e) { P.gagalMuat(isi, e, function () { P.vAnggaran(w); }); });
  };
  /** Operasional = insentif relawan + insentif PIC + pengadaan kebutuhan harian (sisa setelah insentif). */
  function kartuOps(o) {
    if (!o) return '';
    var kat = Object.keys(o.kebutuhanPerKategori || {});
    var baris = function (label, n, ket, tebal) { return '<tr><td>' + (tebal ? '<b>' + label + '</b>' : label) + (ket ? '<div class="kecil mute">' + ket + '</div>' : '') + '</td><td style="text-align:right;white-space:nowrap">' + (tebal ? '<b>' + rp(n) + '</b>' : rp(n)) + '</td></tr>'; };
    return '<div class="kartu"><h3 style="margin-top:0">Rincian ' + (o.komponen === 'sewa' ? 'sewa fasilitas' : 'operasional') + '</h3><table class="tabel ag-ops"><tbody>' +
      baris('Anggaran ' + (o.komponen === 'sewa' ? 'sewa' : 'operasional'), o.anggaran, '', true) +
      baris('− Insentif relawan', o.insentifRelawan, 'dari kehadiran × tarif (perkiraan sampai rekap disahkan)') +
      baris('− Insentif PIC', o.insentifPic, 'dari konfirmasi penerimaan × tarif insentif PIC') +
      baris('= Plafon kebutuhan harian', o.plafonKebutuhan, 'gas, air, listrik, Wi-Fi, bahan bakar, APD, label, ATK, BPJS, sabun, lap, kebersihan, dll.', true) +
      kat.map(function (k) { return baris('− ' + esc(k), o.kebutuhanPerKategori[k]); }).join('') +
      (kat.length ? '' : '<tr><td colspan="2" class="kecil mute">Belum ada pengajuan biaya kebutuhan harian yang disetujui pada rentang ini.</td></tr>') +
      baris('Sisa', o.sisa, '', true) + '</tbody></table>' +
      (o.plafonKebutuhan < 0 ? '<p class="kecil" style="color:var(--merah)"><b>Insentif melebihi anggaran operasional.</b> Periksa tarif atau jumlah PM.</p>' : '') +
      '<p class="kecil mute">Pembayaran kebutuhan harian ada yang harian, mingguan, atau bulanan, jadi tidak dihitung di muka: plafonnya adalah sisa operasional setelah insentif. Kategori diatur di Pengaturan › Semua pengaturan (Anggaran).</p></div>';
  }
  function keterangan(k, g) {
    var r = g.rincianRealisasi;
    if (k === 'bahan') return 'nota pemasok (' + r.nota + ')';
    var s = [];
    if (r.komponenInsentif === k) s.push('insentif relawan ' + rp(r.insentifRelawan) + ' + PIC ' + rp(r.insentifPic) + ' (perkiraan dari kehadiran & penerimaan)');
    if (r.pengajuan) s.push(r.pengajuan + ' pengajuan biaya disetujui');
    return s.join(' · ') || 'belum ada realisasi tercatat';
  }
  function kartuPagu(k, g) {
    var pg = g.pagu;
    k.innerHTML = '<div class="kartu"><h3 style="margin-top:0">Biaya per porsi (per ' + esc(P.tglIndo(g.sampai)) + ')</h3><div class="gulir"><table class="mx rapat"><thead><tr><th>Porsi</th><th>Bahan baku</th><th>Sewa fasilitas</th><th>Operasional</th><th>Total</th></tr></thead><tbody>' +
      [['KECIL', 'Porsi kecil'], ['BESAR', 'Porsi besar']].map(function (p) { var x = pg[p[0]]; return '<tr><td>' + p[1] + (x.dari ? '' : ' <span class="lencana">bawaan</span>') + '</td><td>' + rp(x.bahan) + '</td><td>' + rp(x.sewa) + '</td><td>' + rp(x.operasional) + '</td><td><b>' + rp(x.total) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div><p class="kecil mute">Ubah atau tambahkan biaya baru (berlaku mulai tanggal tertentu) di bawah. Bila tabel kosong, dipakai angka bawaan di Pengaturan › Semua pengaturan (Anggaran). Sampel organoleptik per instansi diatur di data instansi; bank sampel SPPG di Pengaturan.</p></div><div id="ag_pg_daftar"></div>';
    P.vGenerik($('#ag_pg_daftar', k), 'PAGU', 'Biaya per porsi dari BGN, dipecah per komponen. Baris terbaru yang sudah berlaku dipakai untuk menghitung anggaran.');
  }
})(window.Portal);
