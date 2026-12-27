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
  /** Jangka waktu dari satu tanggal mulai: harian, mingguan (7 hari), 2 minggu (14 hari), bulanan (sampai sehari sebelum tanggal yang sama bulan depan), atau pilih sendiri. */
  function susunRentang(mode, dari, sampai) {
    dari = dari || tglLokal();
    if (mode === 'hari') return { mode: mode, dari: dari, sampai: dari };
    if (mode === 'minggu') return { mode: mode, dari: dari, sampai: A.geser(dari, 6) };
    if (mode === 'dua') return { mode: mode, dari: dari, sampai: A.geser(dari, 13) };
    if (mode === 'bulan') { var d = new Date(dari + 'T00:00:00'); d.setMonth(d.getMonth() + 1); d.setDate(d.getDate() - 1); var s = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); return { mode: mode, dari: dari, sampai: s }; }
    return { mode: 'pilih', dari: dari, sampai: sampai && sampai >= dari ? sampai : dari };
  }

  P.vAnggaran = function (w) {
    var t = tglLokal();
    if (!rentang) rentang = susunRentang('bulan', t.slice(0, 8) + '01');
    w.innerHTML = '<div class="kepala-hal"><div><h2 style="margin:0">Anggaran harian</h2><p class="mute kecil">Anggaran = jumlah porsi (PM porsi kecil & besar' +
      ' + sampel) × biaya per porsi dari BGN, dipecah menjadi bahan baku, sewa fasilitas, dan operasional.</p></div></div>' +
      '<div class="alat-saring"><label class="f saring-pilih"><span class="sr">Jangka</span><select id="ag_r" aria-label="Jangka waktu">' + [['hari', 'Harian'], ['minggu', 'Mingguan'], ['dua', '2 minggu'], ['bulan', 'Bulanan'], ['pilih', 'Pilih tanggal…']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === rentang.mode ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
      A.pilihTanggal('ag_d', rentang.dari, rentang.mode === 'pilih' ? 'Dari' : 'Mulai') + (rentang.mode === 'pilih' ? A.pilihTanggal('ag_s', rentang.sampai, 'Sampai') : '') +
      '<button class="btn kecil" id="ag_kini">Hari ini</button><span class="ag-rentang kecil mute">' + esc(rentang.dari === rentang.sampai ? P.tglIndo(rentang.dari) : P.tglIndo(rentang.dari) + ' – ' + P.tglIndo(rentang.sampai)) + '</span></div>' +
      '<div id="ag_isi" style="margin-top:12px"><div class="kerangka" data-teks="Menghitung anggaran…"></div></div><div id="ag_pagu" style="margin-top:18px"></div>';
    var terapkan = function (mode, dari, sampai) { rentang = susunRentang(mode, dari, sampai); P.vAnggaran(w); };
    $('#ag_r', w).onchange = function () { terapkan(this.value, $('#ag_d', w).value || tglLokal()); };
    $('#ag_d', w).addEventListener('change', function () { if (this.value) terapkan(rentang.mode, this.value, rentang.mode === 'pilih' ? $('#ag_s', w).value : ''); });
    var es = $('#ag_s', w); if (es) es.addEventListener('change', function () { if (this.value) terapkan('pilih', $('#ag_d', w).value, this.value); });
    $('#ag_kini', w).onclick = function () { terapkan('hari', tglLokal()); };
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
      '</tbody></table></div>' + (function () { var b = g.batasJuknis; if (!b) return ''; return '<p class="kecil" style="margin:8px 0 0">Batas Juknis pembiayaan BGN: bahan baku maks <b>' + rp(b.bahan) + '</b> dan operasional maks <b>' + rp(b.operasional) + '</b> per PM per hari (at cost, di luar gaji PLO Keuangan/Gizi).</p>' + (b.lebih.length ? '<p class="kecil" style="color:var(--merah);margin:4px 0 0"><b>Periksa:</b> ' + esc(b.lebih.join('; ')) + '.</p>' : ''); })() + '<p class="kecil mute">Ubah atau tambahkan biaya baru (berlaku mulai tanggal tertentu) di bawah. Bila tabel kosong, dipakai angka bawaan di Pengaturan › Semua pengaturan (Anggaran). Sampel organoleptik per instansi diatur di data instansi; bank sampel SPPG di Pengaturan.</p></div><div id="ag_pg_daftar"></div>';
    P.vGenerik($('#ag_pg_daftar', k), 'PAGU', 'Biaya per porsi dari BGN, dipecah per komponen. Baris terbaru yang sudah berlaku dipakai untuk menghitung anggaran.');
  }
})(window.Portal);
