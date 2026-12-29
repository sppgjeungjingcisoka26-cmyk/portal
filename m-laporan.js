/* Portal SPPG 1.42 — Grafik per peran, laporan bulanan, buku kas, asisten AI, kartu "perlu ditindaklanjuti", perkiraan insentif berjalan,
 * dan uji teknis (izin berbagi Drive, beban absen, pemulihan cadangan). Semua angka dari server; tidak ada nama SPPG atau data orang di berkas ini. */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  var WARNA = ['var(--utama)', '#f59e0b', '#64748b', '#16a34a'];
  var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  function namaBulan(b) { return BLN[Number(b.slice(5, 7)) - 1] + ' ' + b.slice(0, 4); }
  function bulanIni() { return A.tglLokal().slice(0, 7); }
  function rp(n) { return A.rp(n); }
  function angka(n, d) { return n == null ? '—' : A.angka(n, d); }
  function teksAi(t) { return '<div class="ai-teks">' + esc(t).replace(/\n/g, '<br>') + '</div>'; }

  // ================= GRAFIK SVG (tanpa pustaka) =================
  function singkat(n) { n = Number(n) || 0; var a = Math.abs(n); return a >= 1e9 ? A.angka(n / 1e9, 1) + 'M' : a >= 1e6 ? A.angka(n / 1e6, 1) + 'jt' : a >= 1e3 ? A.angka(n / 1e3, 1) + 'rb' : A.angka(n, 1); }
  function grafikSvg(g, hari) {
    var L = 640, T = 230, kiri = 46, bawah = 26, atas = 12, kanan = 8, lw = L - kiri - kanan, th = T - atas - bawah;
    if (g.jenis === 'mendatar') {
      var tinggi = g.butir.length * 26 + 10, maksH = Math.max(100, Math.max.apply(null, g.butir.map(function (x) { return x.nilai; })));
      return '<svg class="grafik" viewBox="0 0 ' + L + ' ' + tinggi + '" role="img" aria-label="' + esc(g.judul) + '">' + g.butir.map(function (x, i) {
        var y = 6 + i * 26, w = Math.max(2, Math.round((Math.min(x.nilai, maksH) / maksH) * (L - 250))), warna = x.nilai <= 100 ? '#dc2626' : x.nilai <= 150 ? '#f59e0b' : '#16a34a';
        return '<text x="0" y="' + (y + 14) + '" class="g-lbl">' + esc(String(x.label).slice(0, 22)) + '</text><rect x="160" y="' + (y + 3) + '" width="' + w + '" height="15" rx="3" fill="' + warna + '"></rect>' +
          '<text x="' + (166 + w) + '" y="' + (y + 15) + '" class="g-lbl">' + esc(x.ket) + '</text>';
      }).join('') + '<line x1="' + (160 + Math.round(100 / maksH * (L - 250))) + '" y1="0" x2="' + (160 + Math.round(100 / maksH * (L - 250))) + '" y2="' + tinggi + '" class="g-garis-min"></line></svg>';
    }
    var semua = []; g.seri.forEach(function (s) { s.nilai.forEach(function (v) { if (v != null) semua.push(Number(v)); }); });
    var maks = g.maks || Math.max(1, Math.max.apply(null, semua.concat([0]))); if (g.satuan === '%') maks = 100;
    var n = hari.length, x = function (i) { return kiri + (n === 1 ? lw / 2 : i * lw / (n - 1)); }, y = function (v) { return atas + th - (v / maks) * th; };
    var h = '<svg class="grafik" viewBox="0 0 ' + L + ' ' + T + '" role="img" aria-label="' + esc(g.judul) + '">';
    [0, 0.5, 1].forEach(function (f) { var yy = atas + th - f * th; h += '<line x1="' + kiri + '" x2="' + (L - kanan) + '" y1="' + yy + '" y2="' + yy + '" class="g-sumbu"></line><text x="' + (kiri - 6) + '" y="' + (yy + 4) + '" text-anchor="end" class="g-lbl">' + esc(singkat(maks * f)) + '</text>'; });
    var langkah = Math.max(1, Math.ceil(n / 7));
    hari.forEach(function (t, i) { if (i % langkah === 0 || i === n - 1) h += '<text x="' + x(i) + '" y="' + (T - 6) + '" text-anchor="middle" class="g-lbl">' + Number(t.slice(8, 10)) + '/' + Number(t.slice(5, 7)) + '</text>'; });
    if (g.jenis === 'batang') {
      var lebarGrup = lw / n * 0.8, lb = Math.max(1.5, lebarGrup / g.seri.length);
      g.seri.forEach(function (s, si) { s.nilai.forEach(function (v, i) { if (!v) return; var xx = kiri + i * lw / n + (lw / n - lebarGrup) / 2 + si * lb; h += '<rect x="' + xx.toFixed(1) + '" y="' + y(v).toFixed(1) + '" width="' + (lb - 0.6).toFixed(1) + '" height="' + (atas + th - y(v)).toFixed(1) + '" fill="' + WARNA[si % 4] + '"><title>' + esc(s.nama + ' ' + hari[i] + ': ' + A.angka(v, 1)) + '</title></rect>'; }); });
    } else {
      g.seri.forEach(function (s, si) {
        var d = '', titik = '';
        s.nilai.forEach(function (v, i) { if (v == null) { d += ' '; return; } d += (d.trim() && d.slice(-1) !== ' ' ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); titik += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="2.6" fill="' + WARNA[si % 4] + '"><title>' + esc(hari[i] + ': ' + A.angka(v, 1) + (g.satuan === '%' ? '%' : '')) + '</title></circle>'; });
        h += '<path d="' + d.replace(/ +/g, ' ').trim() + '" fill="none" stroke="' + WARNA[si % 4] + '" stroke-width="2.2" stroke-linejoin="round"></path>' + titik;
      });
    }
    return h + '</svg>';
  }
  function kartuGrafik(g, hari) {
    var legenda = g.seri && g.seri.length > 1 ? '<div class="g-legenda">' + g.seri.map(function (s, i) { return '<span><i style="background:' + WARNA[i % 4] + '"></i>' + esc(s.nama) + '</span>'; }).join('') + '</div>' : '';
    var kosong = g.seri ? !g.seri.some(function (s) { return s.nilai.some(function (v) { return v != null && (g.jenis === 'garis' || v !== 0); }); }) : !g.butir.length;
    return '<div class="kartu" style="margin-bottom:14px"><h2 style="margin:0 0 4px">' + esc(g.judul) + '</h2>' + (g.catatan ? '<p class="kecil mute" style="margin:0 0 6px">' + esc(g.catatan) + '</p>' : '') +
      (kosong ? '<p class="kecil mute">Belum ada data pada rentang ini.</p>' : legenda + grafikSvg(g, hari)) + '</div>';
  }

  // ================= RUTE #/laporan =================
  function tabTersedia() {
    var s = P.S.sesi, h = s.hak || {}, t = [['grafik', 'Grafik']];
    var kelola = s.admin || (h.BERANDA && h.BERANDA.cakupan === 'SEMUA'), uang = s.admin || (h.UPAH && h.UPAH.cakupan === 'SEMUA');
    if (kelola) t.push(['bulanan', 'Laporan bulanan']);
    if (uang) t.push(['kas', 'Buku kas']);
    if (kelola || (h.MENU && (h.MENU.tingkat === 'UBAH' || h.MENU.tingkat === 'SETUJU'))) t.push(['ai', 'SIPANDAI']);
    return t;
  }
  function vLaporan(main, sub) {
    var tabs = tabTersedia(); sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : 'grafik';
    main.innerHTML = '<div class="pg-judul"><h1>Grafik & laporan</h1><p class="mute kecil">Angka diambil langsung dari data portal, sesuai hak akses Anda.</p></div>' + (tabs.length > 1 ? P.tabHtml(tabs, sub, 'laporan') : '') + '<div id="wadah"></div>';
    P.pasangTab(main);
    var w = $('#wadah');
    if (sub === 'bulanan') return vBulanan(w);
    if (sub === 'kas') return vKas(w);
    if (sub === 'ai') { location.hash = '#/sipandai'; return; }
    return vGrafik(w);
  }
  P.RUTE.laporan = vLaporan;

  function vGrafik(w, n) {
    n = n || Number(w.dataset.hari || 30);
    w.innerHTML = '<div class="baris" style="gap:8px;margin-bottom:12px;flex-wrap:wrap">' + [14, 30, 60].map(function (x) { return '<button class="btn kecil' + (x === n ? ' utama' : '') + '" data-hr="' + x + '">' + x + ' hari</button>'; }).join('') + '</div><div id="gr_isi"><div class="kerangka"></div><div class="kerangka"></div></div>';
    $$('[data-hr]', w).forEach(function (b) { b.onclick = function () { w.dataset.hari = b.dataset.hr; vGrafik(w, Number(b.dataset.hr)); }; });
    P.api('grafik', { hari: n }).then(function (g) {
      $('#gr_isi', w).innerHTML = g.bagian.length ? g.bagian.map(function (b) { return kartuGrafik(b, g.hari); }).join('') : P.kosong('Belum ada grafik untuk peran Anda', 'Grafik muncul sesuai menu yang bisa Anda buka.');
      // 1.44: "Relawan aktif per divisi" (dulu di Beranda) — dari data Beranda yang sudah tersimpan
      P.api('beranda').then(function (b) {
        var d = b.perDivisi || []; if (!d.length || !$('#gr_isi', w)) return;
        var maks = Math.max.apply(null, d.map(function (x) { return x.jumlah; }).concat([1])), el = document.createElement('div');
        el.className = 'kartu'; el.style.marginBottom = '14px';
        el.innerHTML = '<h2 style="margin-top:0">Relawan aktif per divisi</h2>' + d.map(function (x) { return '<div style="margin:10px 0"><div class="baris antara kecil"><span>' + esc(x.nama) + '</span><b>' + x.jumlah + '</b></div><div class="batang"><i style="width:' + Math.round(x.jumlah * 100 / maks) + '%"></i></div></div>'; }).join('');
        $('#gr_isi', w).appendChild(el);
      }, function () {});
    }, function (e) { P.gagalMuat($('#gr_isi', w), e, function () { vGrafik(w, n); }); });
  }

  // ----- Laporan bulanan -----
  function vBulanan(w, bulan) {
    bulan = bulan || w.dataset.bulan || bulanIni();
    w.innerHTML = '<div class="baris" style="gap:8px;flex-wrap:wrap;margin-bottom:12px"><label class="f mini"><span>Bulan</span><input type="month" id="lb_bln" value="' + esc(bulan) + '" max="' + bulanIni() + '"></label>' +
      '<button class="btn" id="lb_xl" style="align-self:flex-end">Unduh Excel</button><button class="btn" id="lb_cetak" style="align-self:flex-end">Cetak / PDF</button>' +
      '<button class="btn" id="lb_ai" style="align-self:flex-end;display:none">Ringkas dengan AI</button></div><div id="lb_isi"><div class="kerangka"></div><div class="kerangka"></div></div>';
    $('#lb_bln', w).onchange = function () { if (this.value) { w.dataset.bulan = this.value; vBulanan(w, this.value); } };
    $('#lb_cetak', w).onclick = function () { window.print(); };
    P.api('ai', { aksi: 'status' }).then(function (s) { if (s.aktif) $('#lb_ai', w).style.display = ''; }, function () {});
    P.api('laporanBulanan', { bulan: bulan }).then(function (L) {
      var o = L.operasional, k = L.kehadiran, m = L.mutu || {}, u = L.keuangan, lay = L.layanan || {};
      var blok = function (judul, isi) { return '<div class="kartu" style="margin-bottom:14px"><h2 style="margin-top:0">' + esc(judul) + '</h2>' + isi + '</div>'; };
      var angka4 = function (d) { return '<div class="angka4">' + d.map(function (x) { return '<div><span class="kecil mute">' + esc(x[0]) + '</span><div class="angka" style="font-size:22px">' + x[1] + '</div>' + (x[2] ? '<span class="kecil mute">' + x[2] + '</span>' : '') + '</div>'; }).join('') + '</div>'; };
      $('#lb_isi', w).innerHTML = '<div class="kartu cetak-kop" style="margin-bottom:14px"><h2 style="margin:0">Laporan bulanan ' + esc(namaBulan(L.bulan)) + '</h2><p class="kecil mute" style="margin:4px 0 0">' + esc(L.sppg || '') + ' · data ' + esc(P.tglIndo(L.dari)) + ' – ' + esc(P.tglIndo(L.sampai)) + ' · dibuat ' + esc(L.dibuat) + '</p></div>' +
        blok('Operasional & porsi', angka4([['Hari operasional', o.hariOperasional], ['Menu disetujui', o.menuDisetujui + ' hari'], ['Porsi direncanakan', angka(o.porsiRencana, 0)], ['Porsi dikonfirmasi PIC', angka(o.porsiDiterima, 0), o.persenTersalur != null ? angka(o.persenTersalur) + '% dari rencana' : '']]) +
          (L.instansi.length ? '<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><tr><th>Instansi</th><th>Rencana</th><th>Dikonfirmasi</th><th>Hari konfirmasi</th></tr>' + L.instansi.map(function (x) { return '<tr><td>' + esc(x.nama) + '</td><td>' + angka(x.rencana, 0) + '</td><td>' + angka(x.diterima, 0) + '</td><td>' + x.konfirmasi + ' / ' + x.hariPorsi + '</td></tr>'; }).join('') + '</table></div>' : '')) +
        blok('Kehadiran relawan', angka4([['Persen hadir', k.persen != null ? angka(k.persen) + '%' : '—'], ['Jadwal kerja', angka(k.jadwal, 0)], ['Terlambat', angka(k.terlambat, 0)], ['Alfa', angka(k.alfa, 0), 'izin/sakit/cuti ' + angka(k.izin, 0)]]) + '<p class="kecil mute" style="margin:8px 0 0">Dihitung sampai kemarin; libur giliran tidak dihitung.</p>') +
        blok('Layanan & mutu', angka4([['Indeks layanan', lay.indeks != null ? lay.indeks : '—', 'dari penilaian PIC'], ['Skor kebersihan', m.kebersihan != null ? angka(m.kebersihan) + '%' : '—'], ['Insiden', angka(m.insiden || 0, 0), (m.insidenSelesai || 0) + ' selesai · ' + (m.insidenBerat || 0) + ' berat'], ['Sampah tercatat', angka(m.sampahKg || 0) + ' kg']]) +
          (m.slhs ? '<p class="kecil mute" style="margin:8px 0 0">Skor inspeksi SLHS terakhir ' + angka(m.slhs.skor) + ' (' + esc(P.tglIndo(m.slhs.tanggal)) + ').</p>' : '') +
          ((lay.terendah || []).length ? '<p class="kecil" style="margin:8px 0 0">Skor layanan terendah: ' + lay.terendah.map(function (x) { return esc(x.nama) + ' ' + x.skor; }).join(', ') + '</p>' : '')) +
        (u ? blok('Keuangan', angka4([['Anggaran (biaya per porsi)', rp(u.anggaran.total)], ['Realisasi', rp(u.totalRealisasi), 'bahan ' + rp(u.realisasi.bahan) + ' · operasional ' + rp(u.realisasi.operasional)], ['Biaya per porsi nyata', u.biayaPerPorsi != null ? rp(u.biayaPerPorsi) : '—'], ['Saldo kas akhir', rp(u.kas.saldoAkhir), 'masuk ' + rp(u.kas.masuk) + ' · keluar ' + rp(u.kas.keluar)]]) +
          '<p class="kecil mute" style="margin:8px 0 0">Insentif relawan ' + rp(u.insentifRelawan) + ' dan PIC ' + rp(u.insentifPic) + ' adalah perkiraan dari kehadiran & penerimaan sampai rekap disahkan.</p>') : '') +
        '<div id="lb_ringkas"></div>';
      $('#lb_xl', w).onclick = function () {
        var baris = [['Hari operasional', o.hariOperasional], ['Menu disetujui (hari)', o.menuDisetujui], ['Porsi direncanakan', o.porsiRencana], ['Porsi dikonfirmasi PIC', o.porsiDiterima], ['Persen tersalur', o.persenTersalur],
          ['Persen hadir relawan', k.persen], ['Jadwal kerja', k.jadwal], ['Terlambat', k.terlambat], ['Alfa', k.alfa], ['Izin/sakit/cuti', k.izin], ['Indeks layanan', lay.indeks], ['Skor kebersihan rata-rata', m.kebersihan],
          ['Insiden', m.insiden], ['Insiden selesai', m.insidenSelesai], ['Sampah (kg)', m.sampahKg]];
        if (u) baris = baris.concat([['Anggaran (Rp)', u.anggaran.total], ['Realisasi (Rp)', u.totalRealisasi], ['Biaya per porsi nyata (Rp)', u.biayaPerPorsi], ['Saldo kas awal', u.kas.saldoAwal], ['Kas masuk', u.kas.masuk], ['Kas keluar', u.kas.keluar], ['Saldo kas akhir', u.kas.saldoAkhir]]);
        A.tulisExcel('Laporan bulanan ' + L.bulan + '.xlsx', [{ nama: 'Ringkasan', atas: [['Laporan bulanan ' + namaBulan(L.bulan)], [(L.sppg || '') + ' · ' + L.dari + ' s.d. ' + L.sampai]], kepala: ['Ukuran', 'Nilai'], baris: baris },
          { nama: 'Instansi', kepala: ['Instansi', 'Jenis', 'Rencana porsi', 'Dikonfirmasi', 'Hari konfirmasi', 'Hari berporsi'], baris: L.instansi.map(function (x) { return [x.nama, x.jenis, x.rencana, x.diterima, x.konfirmasi, x.hariPorsi]; }) }]).catch(P.galat);
      };
      $('#lb_ai', w).onclick = function () {
        var b = this; P.sibuk(b, true);
        P.api('ai', { aksi: 'ringkasLaporan', bulan: L.bulan }).then(function (r) { P.sibuk(b, false); $('#lb_ringkas', w).innerHTML = '<div class="kartu" style="margin-bottom:14px"><h2 style="margin-top:0">Ringkasan asisten AI</h2>' + teksAi(r.teks) + '<p class="kecil mute" style="margin:8px 0 0">Dibuat ' + esc(r.penyedia) + ' (' + esc(r.model) + ') dari angka di atas. Periksa kembali sebelum dikirim.</p></div>'; }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
    }, function (e) { P.gagalMuat($('#lb_isi', w), e, function () { vBulanan(w, bulan); }); });
  }

  // ----- Buku kas -----
  var KOMP = [['dana', 'Dana masuk'], ['bahan', 'Bahan baku'], ['sewa', 'Sewa'], ['operasional', 'Operasional'], ['lainnya', 'Lainnya']];
  function namaKomp(k) { var x = KOMP.filter(function (y) { return y[0] === k; })[0]; return x ? x[1] : k; }
  function vKas(w, bulan) {
    bulan = bulan || w.dataset.bulan || bulanIni();
    w.innerHTML = '<div class="baris" style="gap:8px;flex-wrap:wrap;margin-bottom:12px"><label class="f mini"><span>Bulan</span><input type="month" id="ks_bln" value="' + esc(bulan) + '"></label>' +
      '<button class="btn utama" id="ks_tambah" style="align-self:flex-end;display:none">' + P.ikon('tambah') + ' Catat transaksi</button><button class="btn" id="ks_xl" style="align-self:flex-end">Unduh Excel</button></div><div id="ks_isi"><div class="kerangka"></div></div>';
    $('#ks_bln', w).onchange = function () { if (this.value) { w.dataset.bulan = this.value; vKas(w, this.value); } };
    P.api('kas', { bulan: bulan }).then(function (K) {
      if (K.bolehUbah) { $('#ks_tambah', w).style.display = ''; $('#ks_tambah', w).onclick = function () { formKas(null, K, function () { vKas(w, bulan); }); }; }
      var komp = ['bahan', 'sewa', 'operasional'];
      $('#ks_isi', w).innerHTML = '<div class="angka4" style="margin-bottom:14px">' + [['Saldo awal', K.saldoAwal], ['Masuk', K.masuk], ['Keluar', K.keluar], ['Saldo akhir', K.saldoAkhir]].map(function (x) { return '<div class="kartu"><span class="kecil mute">' + x[0] + '</span><div class="angka" style="font-size:20px">' + rp(x[1]) + '</div></div>'; }).join('') + '</div>' +
        '<div class="kartu" style="margin-bottom:14px"><h2 style="margin-top:0">Realisasi anggaran ' + esc(namaBulan(K.bulan)) + '</h2><p class="kecil mute" style="margin:0 0 8px">Anggaran = biaya per porsi × porsi dibiayai sebulan. Realisasi = kas keluar per komponen.</p>' +
        komp.map(function (k) { var ang = K.anggaran[k] || 0, pakai = K.perKomponen[k] || 0, pr = ang ? Math.round(pakai * 100 / ang) : 0; return '<div style="margin:10px 0"><div class="baris antara kecil"><span>' + namaKomp(k) + '</span><b>' + rp(pakai) + ' / ' + rp(ang) + (ang ? ' · ' + pr + '%' : '') + '</b></div><div class="batang"><i style="width:' + Math.min(100, pr) + '%' + (pr > 100 ? ';background:var(--merah)' : '') + '"></i></div></div>'; }).join('') + '</div>' +
        (K.belumTercatat.length && K.bolehUbah ? '<div class="kartu sorot" style="margin-bottom:14px"><h2 style="margin-top:0">Belum masuk buku kas</h2><p class="kecil mute" style="margin:0 0 8px">Pengajuan biaya yang sudah dibayar dicentang otomatis. Nota pemasok tidak dicentang supaya tidak tercatat dua kali bila sudah dibayar lewat pengajuan.</p>' +
          K.belumTercatat.map(function (x) { return '<label class="cek"><input type="checkbox" data-tarik="' + esc(x.id) + '"' + (x.saran ? ' checked' : '') + '><span>' + esc(P.tglIndo(x.tanggal)) + ' · ' + esc(x.jenis) + ' · ' + esc(x.uraian) + ' · <b>' + rp(x.nominal) + '</b></span></label>'; }).join('') +
          '<button class="btn utama" id="ks_tarik" style="margin-top:8px">Masukkan yang dicentang</button></div>' : '') +
        (K.baris.length ? '<div class="kartu"><h2 style="margin-top:0">Transaksi</h2>' + K.baris.map(function (x) {
          return '<div class="kas-baris"><div class="kb-isi"><b>' + esc(x.uraian) + '</b><div class="kecil mute">' + esc([P.tglIndo(x.tanggal), namaKomp(x.komponen), x.kategori].filter(Boolean).join(' · ')) + '</div>' +
            (x.bukti ? '<a class="kecil" href="' + esc(x.bukti) + '" target="_blank" rel="noopener">Lihat bukti</a> ' : '') + (K.bolehUbah ? '<button class="btn kecil" data-ubah="' + esc(x.id) + '" style="margin-top:4px">Ubah</button>' : '') + '</div>' +
            '<div class="kb-angka"><div class="' + (x.jenis === 'MASUK' ? 'kb-masuk">+' : 'kb-keluar">−') + rp(x.nominal) + '</div><div class="kecil mute">saldo ' + rp(x.saldo) + '</div></div></div>';
        }).join('') + '</div>' : P.kosong('Belum ada transaksi bulan ini', K.bolehUbah ? 'Catat dana masuk dan pengeluaran, atau masukkan pengajuan yang sudah dibayar.' : ''));
      var bt = $('#ks_tarik', w); if (bt) bt.onclick = function () {
        var pilih = $$('[data-tarik]', w).filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.tarik; }); if (!pilih.length) return P.toast('Belum ada yang dicentang.');
        P.sibuk(bt, true); P.api('kas', { aksi: 'tarik', pilih: pilih }).then(function (r) { P.toast(r.ditambah + ' transaksi masuk buku kas.'); vKas(w, bulan); }, function (e) { P.sibuk(bt, false); P.galat(e); });
      };
      $$('[data-ubah]', w).forEach(function (b) { b.onclick = function () { formKas(K.baris.filter(function (x) { return x.id === b.dataset.ubah; })[0], K, function () { vKas(w, bulan); }); }; });
      $('#ks_xl', w).onclick = function () {
        A.tulisExcel('Buku kas ' + K.bulan + '.xlsx', [{ nama: 'Buku kas', atas: [['Buku kas ' + namaBulan(K.bulan)], ['Saldo awal ' + K.saldoAwal + ' · saldo akhir ' + K.saldoAkhir]], kepala: ['Tanggal', 'Uraian', 'Kategori', 'Komponen', 'Masuk', 'Keluar', 'Saldo', 'Sumber', 'Bukti'],
          baris: K.baris.map(function (x) { return [x.tanggal, x.uraian, x.kategori, namaKomp(x.komponen), x.jenis === 'MASUK' ? x.nominal : '', x.jenis === 'KELUAR' ? x.nominal : '', x.saldo, x.sumber, x.bukti]; }) },
          { nama: 'Realisasi', kepala: ['Komponen', 'Anggaran', 'Realisasi', 'Persen'], baris: komp.map(function (k) { var a = K.anggaran[k] || 0, p = K.perKomponen[k] || 0; return [namaKomp(k), a, p, a ? Math.round(p * 100 / a) : '']; }) }]).catch(P.galat);
      };
    }, function (e) { P.gagalMuat($('#ks_isi', w), e, function () { vKas(w, bulan); }); });
  }
  function formKas(x, K, selesai) {
    x = x || { tanggal: A.tglLokal(), jenis: 'KELUAR', komponen: 'operasional' };
    var l = P.lembar({ judul: x.id ? 'Ubah transaksi' : 'Catat transaksi', isi:
      '<div class="baris" style="gap:8px;flex-wrap:wrap">' + A.pilihTanggal('kf_t', x.tanggal, 'Tanggal') + A.pilihSelect('kf_j', 'Jenis', [['KELUAR', 'Keluar'], ['MASUK', 'Masuk']], x.jenis) + A.pilihSelect('kf_k', 'Komponen', KOMP, x.komponen) + '</div>' +
      A.pilihSelect('kf_kat', 'Kategori', [['', '—']].concat(K.kategori.map(function (k) { return [k, k]; })), x.kategori || '') +
      P.fInput('kf_u', 'Uraian', x.uraian || '', { wajib: 1 }) + P.fInput('kf_n', 'Nominal (Rp)', x.nominal || '', { wajib: 1 }) + P.fInput('kf_b', 'Tautan bukti (opsional, https)', x.bukti || '') + P.fInput('kf_c', 'Catatan', x.catatan || '', { t: 'tp' }),
      tombol: (x.id ? [{ label: 'Hapus', kelas: 'bahaya', klik: function (lb) { P.konfirmasi('Hapus transaksi?', 'Transaksi ditandai terhapus dan bisa dilihat Admin di catatan perubahan.', 'Hapus', true).then(function (y) { if (!y) return; P.api('kas', { aksi: 'hapus', id: x.id }).then(function () { lb.tutup(); selesai(); }, P.galat); }); } }] : [])
        .concat([{ label: 'Simpan', kelas: 'utama', klik: function (lb, btn) {
          P.api('kas', { aksi: 'simpan', id: x.id, tanggal: $('#kf_t').value, jenis: $('#kf_j').value, komponen: $('#kf_k').value, kategori: $('#kf_kat').value, uraian: $('#f_kf_u').value, nominal: String($('#f_kf_n').value).replace(/\D/g, ''), bukti: $('#f_kf_b').value.trim(), catatan: $('#f_kf_c').value })
            .then(function () { lb.tutup(); P.toast('Tersimpan.'); selesai(); }, P.galat);
        } }]) });
    return l;
  }

  // ----- Asisten AI -----
  function vAi(w) {
    var s = P.S.sesi, h = s.hak || {}, kelola = s.admin || (h.BERANDA && h.BERANDA.cakupan === 'SEMUA'), menu = s.admin || (h.MENU && (h.MENU.tingkat === 'UBAH' || h.MENU.tingkat === 'SETUJU' || (h.MENU.cakupan === 'SEMUA' && (s.peran || []).some(function (p) { return p.kode === 'KEPALA'; }))));
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('ai', { aksi: 'status' }).then(function (st) {
      if (!st.aktif) { w.innerHTML = P.kosong('Asisten AI belum aktif', s.admin ? 'Pilih penyedia dan isi kunci API di Pengaturan › Asisten AI.' : 'Admin perlu mengaktifkannya di Pengaturan.', s.admin ? '<a class="btn utama" href="#/pengaturan/ai">Atur asisten AI</a>' : ''); return; }
      w.innerHTML = '<div class="kartu" style="margin-bottom:14px"><p class="kecil mute" style="margin:0">Memakai ' + esc(st.penyedia === 'CLAUDE' ? 'Claude (Anthropic)' : 'Gemini (Google)') + ' · ' + esc(st.model) + '. Yang dikirim hanya angka ringkas dan nama menu, tanpa nama orang, NIK, atau nomor HP. Saran AI bisa keliru; keputusan tetap di tangan pengelola.</p></div>' +
        (kelola ? '<div class="kartu" style="margin-bottom:14px"><h2 style="margin-top:0">Ringkasan laporan bulanan</h2><div class="baris" style="gap:8px;flex-wrap:wrap"><label class="f mini"><span>Bulan</span><input type="month" id="ai_bln" value="' + bulanIni() + '" max="' + bulanIni() + '"></label><button class="btn utama" id="ai_lap" style="align-self:flex-end">Buat ringkasan</button></div><div id="ai_lap_h"></div></div>' : '') +
        (menu ? '<div class="kartu" style="margin-bottom:14px"><h2 style="margin-top:0">Saran menu minggu depan</h2><p class="kecil mute" style="margin:0 0 8px">Melihat menu 4 minggu terakhir, gizi dibanding target, sisa makanan, dan nilai rasa dari PIC.</p><button class="btn utama" id="ai_menu">Minta saran</button><div id="ai_menu_h"></div></div>' : '');
      var jalan = function (btn, aksi, data, el) { P.sibuk(btn, true); P.api('ai', Object.assign({ aksi: aksi }, data)).then(function (r) { P.sibuk(btn, false); el.innerHTML = '<div style="margin-top:12px">' + teksAi(r.teks) + '</div><p class="kecil mute" style="margin:8px 0 0">' + esc(r.model) + ' · periksa kembali sebelum dipakai.</p>'; }, function (e) { P.sibuk(btn, false); P.galat(e); }); };
      var bl = $('#ai_lap', w); if (bl) bl.onclick = function () { jalan(bl, 'ringkasLaporan', { bulan: $('#ai_bln', w).value }, $('#ai_lap_h', w)); };
      var bm = $('#ai_menu', w); if (bm) bm.onclick = function () { jalan(bm, 'saranMenu', {}, $('#ai_menu_h', w)); };
    }, function (e) { P.gagalMuat(w, e, function () { vAi(w); }); });
  }

  // ================= PENGATURAN › ASISTEN AI (Admin) =================
  P.PENGATURAN.ai = ['Asisten AI', function (w) {
    w.innerHTML = '<div class="kerangka"></div>';
    Promise.all([P.api('ai', { aksi: 'status' }), P.api('pengaturanBaca')]).then(function (x) {
      var st = x[0], nl = x[1].nilai || {}, v = function (k, d) { return (nl[k] || {}).nilai || d || ''; };
      w.innerHTML = '<div class="kartu" style="margin-bottom:14px"><h2 style="margin-top:0">Asisten AI</h2><p class="kecil mute" style="margin:0 0 10px">Membantu meringkas laporan bulanan dan memberi saran menu. Data yang dikirim ke penyedia AI hanya angka ringkas dan nama menu — tidak ada nama orang, NIK, atau nomor HP. ' +
        'Kunci API disimpan di Script Properties (tidak tersimpan di spreadsheet, tidak tampil lagi setelah disimpan).</p>' +
        A.pilihSelect('ai_p', 'Penyedia', [['MATI', 'Mati'], ['GEMINI', 'Gemini (Google AI Studio)'], ['CLAUDE', 'Claude (Anthropic)']], v('AI_PENYEDIA', 'MATI')) +
        P.fInput('ai_mg', 'Model Gemini', v('AI_MODEL_GEMINI', 'gemini-flash-latest'), { ket: 'Nama model dari AI Studio. Tombol Uji mencoba model cadangan bila nama ini ditolak.' }) +
        P.fInput('ai_mc', 'Model Claude', v('AI_MODEL_CLAUDE', 'claude-haiku-5-5')) + P.fInput('ai_bt', 'Batas permintaan per hari', v('AI_BATAS_HARIAN', '30')) +
        '<button class="btn utama" id="ai_simpan">Simpan pengaturan</button></div>' +
        '<div class="kartu" style="margin-bottom:14px"><h2 style="margin-top:0">Kunci API</h2>' +
        '<p class="kecil">Gemini: ' + (st.kunciGemini ? '<span class="lencana hijau">terisi</span>' : '<span class="lencana">belum</span>') + ' · Claude: ' + (st.kunciClaude ? '<span class="lencana hijau">terisi</span>' : '<span class="lencana">belum</span>') + '</p>' +
        A.pilihSelect('ai_kp', 'Kunci untuk', [['GEMINI', 'Gemini'], ['CLAUDE', 'Claude']], v('AI_PENYEDIA') === 'CLAUDE' ? 'CLAUDE' : 'GEMINI') +
        '<label class="f"><span>Tempel kunci API</span><input id="ai_k" type="password" autocomplete="off" spellcheck="false" placeholder="Kunci baru (kosongkan lalu simpan untuk menghapus)"></label>' +
        '<div class="baris" style="gap:8px;flex-wrap:wrap"><button class="btn" id="ai_ks">Simpan kunci</button><button class="btn" id="ai_uji">Uji koneksi</button></div><div id="ai_hasil" class="kecil" style="margin-top:8px"></div>' +
        '<p class="kecil mute" style="margin:10px 0 0">Jangan kirim kunci lewat chat atau WhatsApp. Bila kunci pernah terlihat orang lain, hapus di AI Studio / Console penyedia lalu buat kunci baru.</p></div>';
      $('#ai_simpan', w).onclick = function () { var b = this; P.sibuk(b, true); P.api('pengaturanSimpan', { nilai: { AI_PENYEDIA: $('#ai_p').value, AI_MODEL_GEMINI: $('#f_ai_mg').value.trim(), AI_MODEL_CLAUDE: $('#f_ai_mc').value.trim(), AI_BATAS_HARIAN: String($('#f_ai_bt').value).replace(/\D/g, '') || '30' } }).then(function () { P.sibuk(b, false); P.toast('Pengaturan asisten AI tersimpan.'); }, function (e) { P.sibuk(b, false); P.galat(e); }); };
      $('#ai_ks', w).onclick = function () { var b = this, k = $('#ai_k', w); P.sibuk(b, true); P.api('ai', { aksi: 'kunci', penyedia: $('#ai_kp').value, kunci: k.value.trim() }).then(function () { k.value = ''; P.sibuk(b, false); P.toast('Kunci tersimpan.'); P.PENGATURAN.ai[1](w); }, function (e) { P.sibuk(b, false); P.galat(e); }); };
      $('#ai_uji', w).onclick = function () { var b = this; P.sibuk(b, true); $('#ai_hasil', w).textContent = 'Menghubungi penyedia…'; P.api('ai', { aksi: 'uji' }).then(function (r) { P.sibuk(b, false); $('#ai_hasil', w).innerHTML = '<span class="lencana hijau">Tersambung</span> model ' + esc(r.model) + ' — "' + esc(r.teks) + '"'; }, function (e) { P.sibuk(b, false); $('#ai_hasil', w).innerHTML = '<span class="lencana merah">Gagal</span> ' + esc(e.pesan || ''); }); };
    }, function (e) { P.gagalMuat(w, e, function () { P.PENGATURAN.ai[1](w); }); });
  }, function () { return !!(P.S.sesi && P.S.sesi.admin); }];

  // ================= BERANDA =================
  P.BERANDA.unshift(function (b) {
    var d = b.perhatian || []; if (!d.length) return '';
    return '<div class="kartu perhatian" style="margin-bottom:14px"><div class="baris antara"><h2 style="margin:0">Perlu ditindaklanjuti hari ini</h2><span class="lencana ' + (d.some(function (x) { return x.warna === 'merah'; }) ? 'merah' : 'kuning') + '">' + d.length + '</span></div>' +
      d.map(function (x) { return '<a class="cek ks-' + (x.warna === 'merah' ? 'merah' : 'kuning') + '" href="' + esc(x.ke) + '"><span class="ks-titik"></span><span><b>' + x.jumlah + '</b> ' + esc(x.label) + (x.rinci.length ? '<br><span class="kecil mute">' + esc(x.rinci.join(' · ')) + (x.jumlah > x.rinci.length ? ' · …' : '') + '</span>' : '') + '</span></a>'; }).join('') + '</div>';
  });
  P.BERANDA.push(function (b) {
    var j = b.insentifJalan; if (!j) return '';
    if (!j.periode) return '';
    var bk = j.belumKonfirmasi || [];
    return '<a class="kartu b-insentif" href="#/upah" style="display:block;text-decoration:none;color:inherit;margin-bottom:14px"><div class="baris antara"><div><span class="kecil mute">Perkiraan insentif ' + (j.jenis === 'PIC' ? 'PIC' : '') + ' periode berjalan</span><div><b>' + esc(j.periode.nama) + '</b></div><span class="kecil mute">' + esc(P.tglIndo(j.periode.mulai)) + ' – ' + esc(P.tglIndo(j.periode.selesai)) + '</span></div>' +
      '<div style="text-align:right"><div class="angka" style="font-size:22px">' + rp(j.total) + '</div><span class="kecil mute">' + j.hari + ' hari ' + (j.jenis === 'PIC' ? 'terkonfirmasi' : 'dibayar') + '</span></div></div>' +
      (j.picCadangan ? '<p class="kecil mute" style="margin:8px 0 0">Insentif PIC dihitung untuk PIC utama instansi.</p>' : '') +
      (bk.length ? '<p class="kecil" style="margin:8px 0 0;color:var(--kuning-tua,#92400e)">' + bk.length + ' hari belum dikonfirmasi (' + bk.slice(-4).map(function (t) { return Number(t.slice(8, 10)) + '/' + Number(t.slice(5, 7)); }).join(', ') + '). Konfirmasi di menu Penerima Manfaat supaya terhitung.</p>' : '') +
      '<p class="kecil mute" style="margin:8px 0 0">Angka sementara; yang dibayar mengikuti slip setelah disahkan.</p></a>';
  });
  P.BERANDA.push(function (b) {
    if (P.S.sesi && P.S.sesi.pemasok) return '';
    return '<a class="kartu b-tautan" href="#/laporan" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit;margin-bottom:14px">' + P.ikon('penilaian') + '<div><b>Grafik & laporan</b><div class="kecil mute">Tren kehadiran, porsi, stok, biaya' + (b.ai ? ', dan asisten AI' : '') + '</div></div></a>';
  });

  // ================= PENGATURAN › SISTEM: uji teknis (dipanggil app.js) =================
  P.ujiTeknis = function (el, k) {
    if (!el || !P.S.sesi.admin) return;
    var cb = k.cekBerbagi, up = k.ujiPulih;
    el.innerHTML = '<div class="kartu" style="margin-top:14px"><h2 style="margin-top:0">Keamanan & ketahanan</h2>' +
      '<div class="cek"><span class="ks-titik ' + (cb ? (cb.merah ? 'merah' : cb.kuning ? 'kuning' : 'hijau') : '') + '"></span><span><b>Izin berbagi Drive</b><br><span class="kecil mute">' + (cb ? 'Diperiksa ' + esc(cb.waktu) + ': ' + cb.merah + ' terbuka untuk umum, ' + cb.kuning + ' dibagikan ke orang lain.' : 'Belum pernah diperiksa.') + '</span></span><button class="btn kecil" id="tk_b">Periksa</button></div><div id="tk_b_h"></div>' +
      '<div class="cek"><span class="ks-titik ' + (up ? (up.aman ? 'hijau' : 'merah') : '') + '"></span><span><b>Uji pemulihan cadangan</b><br><span class="kecil mute">' + (up ? 'Diuji ' + esc(up.waktu) + ' · ' + (up.aman ? 'semua cadangan terbuka dan lengkap' : 'ada cadangan bermasalah') + ' · ' + up.detik + ' dtk' : 'Belum pernah diuji. Cadangan dibuka dan dibandingkan dengan data sekarang; tidak ada yang diubah.') + '</span></span><button class="btn kecil" id="tk_p">Uji</button></div><div id="tk_p_h"></div>' +
      '<div class="cek"><span class="ks-titik"></span><span><b>Uji beban absen</b><br><span class="kecil mute">Mengirim absen tiruan serentak (lembar UJI_BEBAN, bukan data absen) untuk melihat apakah portal sanggup di jam absen pagi. Jalankan saat sepi.</span></span>' +
      '<select id="tk_n" aria-label="Jumlah serentak"><option>10</option><option selected>30</option><option>50</option></select><button class="btn kecil" id="tk_u">Mulai</button></div><div id="tk_u_h"></div>' +
      ((k.logGalat || []).length ? '<details style="margin-top:10px"><summary><b>Log galat terbaru</b> <span class="kecil mute">(' + k.logGalat.length + ')</span></summary><div class="tbl-wrap"><table class="tbl"><tr><th>Waktu</th><th>Aksi</th><th>Kode</th><th>Pesan</th></tr>' + k.logGalat.map(function (x) { return '<tr><td>' + esc(String(x.waktu).slice(5, 16)) + '</td><td>' + esc(x.aksi) + '</td><td>' + esc(x.kode) + '</td><td>' + esc(x.pesan) + '</td></tr>'; }).join('') + '</table></div></details>' : '') + '</div>';
    $('#tk_b', el).onclick = function () {
      var b = this; P.sibuk(b, true);
      P.api('cekBerbagi', {}).then(function (r) {
        P.sibuk(b, false);
        $('#tk_b_h', el).innerHTML = '<div class="tbl-wrap"><table class="tbl"><tr><th>Berkas/folder</th><th>Akses</th><th>Dibagikan ke</th></tr>' + r.butir.map(function (x) {
          return '<tr><td><span class="lencana ' + (x.status === 'merah' ? 'merah' : x.status === 'kuning' ? 'kuning' : x.status === 'hijau' ? 'hijau' : '') + '">' + ({ merah: 'umum', kuning: 'dibagikan', hijau: 'privat', abu: '?' })[x.status] + '</span> ' + (x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.nama) + '</a>' : esc(x.nama)) + '</td><td>' + esc(x.akses || x.galat || '') + '</td><td class="kecil">' + esc((x.penyunting || []).map(function (e) { return e + ' (ubah)'; }).concat((x.pembaca || []).map(function (e) { return e + ' (lihat)'; })).join(', ')) + '</td></tr>';
        }).join('') + '</table></div><p class="kecil mute">Pemilik: ' + esc(r.pemilik) + '. Yang terbuka untuk umum sebaiknya diubah ke "Dibatasi" di Google Drive › Bagikan.</p>';
      }, function (e) { P.sibuk(b, false); P.galat(e); });
    };
    $('#tk_p', el).onclick = function () {
      var b = this; P.sibuk(b, true);
      P.api('ujiPulih', {}).then(function (r) {
        P.sibuk(b, false);
        $('#tk_p_h', el).innerHTML = '<div class="tbl-wrap"><table class="tbl"><tr><th>Database</th><th>Cadangan</th><th>Lembar</th><th>Baris sejak cadangan</th><th>Hasil</th></tr>' + r.hasil.map(function (x) {
          return '<tr><td>' + esc(x.nama) + '</td><td class="kecil">' + esc(x.dibuat || '—') + '</td><td>' + (x.lembar != null ? x.lembar : '—') + '</td><td>' + (x.selisihBaris != null ? '+' + x.selisihBaris : '—') + '</td><td>' + (x.aman ? '<span class="lencana hijau">siap dipulihkan</span>' : '<span class="lencana merah">periksa</span> ' + esc(x.pesan || ((x.lembarKurang || []).length ? 'lembar hilang: ' + x.lembarKurang.join(', ') : ''))) + '</td></tr>';
        }).join('') + '</table></div><p class="kecil mute">Cara memulihkan: buka folder Cadangan, buat salinan berkas cadangan, lalu tempel ID salinan di Script Properties (DB_ID / DB_*_ID) — lakukan bersama Admin teknis.</p>';
      }, function (e) { P.sibuk(b, false); P.galat(e); });
    };
    $('#tk_u', el).onclick = function () {
      var b = this, n = Number($('#tk_n', el).value), h = $('#tk_u_h', el);
      P.konfirmasi('Uji beban ' + n + ' absen serentak?', 'Portal menerima ' + n + ' penyimpanan tiruan sekaligus. Selama ±1 menit pengguna lain bisa merasa lambat. Data absen tidak disentuh.', 'Mulai').then(function (y) {
        if (!y) return; P.sibuk(b, true); h.innerHTML = '<p class="kecil mute">Mengirim ' + n + ' permintaan…</p>';
        var hasil = [], mulai = Date.now();
        Promise.all(Array.apply(null, Array(n)).map(function (_, i) { var t0 = Date.now(); return P.api('ujiBeban', { ke: i + 1 }).then(function (r) { hasil.push({ ok: 1, total: Date.now() - t0, tunggu: r.tunggu, tahan: r.tahan }); }, function (e) { hasil.push({ ok: 0, total: Date.now() - t0, pesan: e.pesan || '' }); }); })).then(function () {
          P.sibuk(b, false); P.api('ujiBeban', { aksi: 'bersih' }).catch(function () {});
          var ok = hasil.filter(function (x) { return x.ok; }), tot = ok.map(function (x) { return x.total; }).sort(function (a, c) { return a - c; });
          var p95 = tot.length ? tot[Math.min(tot.length - 1, Math.floor(tot.length * 0.95))] : 0, dt = function (ms) { return (ms / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' dtk'; };
          var gagal = hasil.filter(function (x) { return !x.ok; });
          h.innerHTML = '<p class="kecil">' + ok.length + ' dari ' + n + ' berhasil dalam ' + dt(Date.now() - mulai) + '. Waktu sampai tersimpan: tercepat ' + dt(tot[0] || 0) + ', 95% di bawah ' + dt(p95) + ', terlama ' + dt(tot[tot.length - 1] || 0) +
            '. Antre terlama ' + dt(Math.max.apply(null, ok.map(function (x) { return x.tunggu; }).concat([0]))) + '.' + (gagal.length ? ' <b style="color:var(--merah)">' + gagal.length + ' gagal</b>: ' + esc(gagal[0].pesan) : '') + '</p>' +
            '<p class="kecil mute">' + (gagal.length || p95 > 15000 ? 'Jam absen pagi berisiko sibuk. Sarankan absen bergelombang per divisi, atau pakai alat kartu yang mengantre sendiri.' : 'Portal sanggup menampung ' + n + ' absen serentak.') + '</p>';
        });
      });
    };
  };
})(window.Portal);
