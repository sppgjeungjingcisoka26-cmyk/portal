/* Portal SPPG — Insentif (relawan & PIC): tarif divisi × jabatan, alur pengesahan (Pengawas Keuangan → Kepala), slip bertanda tangan. */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;

  // ---------- alat ----------
  var SATUAN = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function terbilang(n) {
    n = Math.floor(Math.abs(Number(n) || 0));
    if (n < 12) return SATUAN[n];
    if (n < 20) return terbilang(n - 10) + ' belas';
    if (n < 100) return terbilang(Math.floor(n / 10)) + ' puluh' + (n % 10 ? ' ' + terbilang(n % 10) : '');
    if (n < 200) return 'seratus' + (n % 100 ? ' ' + terbilang(n % 100) : '');
    if (n < 1000) return terbilang(Math.floor(n / 100)) + ' ratus' + (n % 100 ? ' ' + terbilang(n % 100) : '');
    if (n < 2000) return 'seribu' + (n % 1000 ? ' ' + terbilang(n % 1000) : '');
    if (n < 1e6) return terbilang(Math.floor(n / 1000)) + ' ribu' + (n % 1000 ? ' ' + terbilang(n % 1000) : '');
    if (n < 1e9) return terbilang(Math.floor(n / 1e6)) + ' juta' + (n % 1e6 ? ' ' + terbilang(n % 1e6) : '');
    return terbilang(Math.floor(n / 1e9)) + ' miliar' + (n % 1e9 ? ' ' + terbilang(n % 1e9) : '');
  }
  function rupiahKata(n) { var t = terbilang(n); return t ? t.charAt(0).toUpperCase() + t.slice(1) + ' rupiah' : 'Nol rupiah'; }
  var STATUS_PER = { TERBUKA: ['Terbuka', 'biru'], DIKUNCI: ['Dikunci Pengawas Keuangan', 'kuning'], DIPERIKSA: ['Diperiksa', 'kuning'], DISETUJUI: ['Disetujui', 'hijau'], DIBAYAR: ['Dibayar', 'hijau'] };
  function lencanaPer(st) { var x = STATUS_PER[st] || [st, '']; return A.lencana(x[0], x[1]); }
  function final(st) { return st === 'DISETUJUI' || st === 'DIBAYAR'; }
  function urlCek(kode) { return location.origin + location.pathname + '#/cek/' + kode; }
  function tglPendek(t) { return A.namaHari(t).slice(0, 3) + ', ' + P.tglIndo(t).replace(/ \d{4}$/, ''); }
  function senin(t) { var s = A.senin(t); return s < t ? A.geser(s, 7) : s; }

  // ================= RUTE =================
  function vUpah(main, sub) {
    var h = P.hak('UPAH');
    if (h.cakupan !== 'SEMUA') { main.innerHTML = '<div id="wadah"></div>'; return uSaya($('#wadah')); }
    var tabs = [['anggaran', 'Anggaran'], ['pengajuan', 'Pengajuan biaya'], ['rekap', 'Rekap & slip'], ['tarif', 'Insentif relawan'], ['insentif', 'Insentif PIC'], ['pita', 'Jenjang PM'], ['periode', 'Periode']];
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : 'rekap';
    main.innerHTML = P.tabHtml(tabs, sub, 'upah') + '<div id="wadah"></div>';
    P.pasangTab(main);
    var w = $('#wadah');
    if (sub === 'anggaran' && P.vAnggaran) return P.vAnggaran(w);
    if (sub === 'pengajuan' && P.vPengajuan) return P.vPengajuan(w);
    if (sub === 'tarif') return uTarif(w);
    if (sub === 'pita') {
      w.innerHTML = '<div class="kartu" id="pt_kartu" style="margin-bottom:14px"><div class="kerangka"></div></div><div id="pt_daftar"></div>';
      P.api('pengaturanBaca').then(function (p) {
        var aktif = ((p.nilai.TARIF_IKUT_PM || {}).nilai || 'TIDAK') === 'YA', ubah = P.hak('UPAH').tingkat === 'UBAH' || P.hak('UPAH').tingkat === 'SETUJU' || P.S.sesi.admin;
        $('#pt_kartu').innerHTML = '<div class="baris antara" style="flex-wrap:wrap;gap:10px"><div style="flex:1;min-width:220px"><h2 style="margin:0">Jenjang PM untuk insentif relawan</h2><p class="kecil mute" style="margin:4px 0 0">Seperti insentif PIC yang memakai jenjang jumlah penerima, insentif relawan bisa mengikuti <b>jenjang jumlah PM</b> hari itu: tarif jabatan × persen jenjang (mis. ≤1.000 PM = 80%, 1.001–3.000 PM = 100%). Bila tidak diaktifkan, tarif selalu 100%.</p></div>' +
          '<label class="chip" style="align-self:center"><input type="checkbox" id="pt_aktif"' + (aktif ? ' checked' : '') + (ubah ? '' : ' disabled') + '> ' + (aktif ? 'Aktif' : 'Tidak aktif') + '</label></div>';
        var c = $('#pt_aktif'); if (c && ubah) c.onchange = function () {
          var nilai = c.checked ? 'YA' : 'TIDAK'; c.disabled = true;
          P.api('pengaturanSimpan', { nilai: { TARIF_IKUT_PM: nilai } }).then(function () { c.disabled = false; c.parentNode.lastChild.textContent = ' ' + (c.checked ? 'Aktif' : 'Tidak aktif'); P.toast(c.checked ? 'Jenjang PM diaktifkan untuk insentif relawan.' : 'Jenjang PM dimatikan; tarif 100%.'); }, function (e) { c.disabled = false; c.checked = !c.checked; P.galat(e); });
        };
      }, function () { $('#pt_kartu').remove(); });
      return P.vGenerik($('#pt_daftar'), 'PITA_PM', 'Daftar jenjang PM dan persen tarifnya. Berlaku hanya bila jenjang PM diaktifkan di atas.');
    }
    if (sub === 'insentif') return uInsentif(w);
    if (sub === 'periode') {
      w.innerHTML = '<div class="kartu" style="margin-bottom:14px"><h2 style="margin-top:0">Buat periode pembayaran</h2><p class="kecil mute" style="margin:0 0 10px">Relawan & sewa: mingguan · PIC: dua mingguan. Alur: dikunci Pengawas Keuangan → disetujui Kepala → dibayar.</p>' +
        '<div class="baris" style="flex-wrap:wrap;gap:8px">' + A.pilihSelect('pr_jenis', 'Untuk', [['RELAWAN', 'Insentif relawan'], ['PIC', 'Insentif PIC'], ['SEWA', 'Sewa fasilitas'], ['SEMUA', 'Relawan & PIC sekaligus']], 'RELAWAN') +
        A.pilihSelect('pr_j', 'Siklus', [['MINGGU', 'Per minggu'], ['DUA_MINGGU', 'Per dua minggu'], ['BULAN', 'Per bulan']], 'MINGGU') +
        A.pilihTanggal('pr_m', A.tglLokal(), 'Mulai dari') + '<label class="f mini"><span>Jumlah periode</span><input id="pr_n" inputmode="numeric" value="4"></label>' +
        '<button class="btn utama" id="pr_buat" style="align-self:flex-end">Buat periode</button></div><p class="kecil mute" id="pr_contoh" style="margin:6px 0 0"></p></div><div id="pr_daftar"></div>';
      P.vGenerik($('#pr_daftar'), 'PERIODE', 'Daftar periode semua jenis.');
      var siklus = { RELAWAN: 'MINGGU', PIC: 'DUA_MINGGU', SEWA: 'MINGGU', SEMUA: 'BULAN' }, hariMulai = 1;
      P.api('pengaturanBaca').then(function (p) { var n = p.nilai || {}; ['RELAWAN', 'PIC', 'SEWA'].forEach(function (j) { if (n['PERIODE_' + j]) siklus[j] = n['PERIODE_' + j].nilai; }); hariMulai = Number((n.PERIODE_HARI_MULAI || {}).nilai) || 1; $('#pr_j').value = siklus[$('#pr_jenis').value]; contoh(); }, function () {});
      var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      var NAMA_J = { RELAWAN: 'Relawan', PIC: 'PIC', SEWA: 'Sewa', SEMUA: 'Periode' };
      var pendek = function (t) { return Number(t.slice(8, 10)) + ' ' + BLN[Number(t.slice(5, 7)) - 1].slice(0, 3) + ' ' + t.slice(0, 4); };
      function susun() {
        var jenis = $('#pr_jenis').value, sk = $('#pr_j').value, n = Math.max(1, Math.min(26, Number($('#pr_n').value) || 1)), t0 = $('#pr_m').value || A.tglLokal(), daftar = [];
        if (sk === 'BULAN') {
          for (var i = 0; i < n; i++) {
            var y = Number(t0.slice(0, 4)), mo = Number(t0.slice(5, 7)) - 1 + i; y += Math.floor(mo / 12); mo = mo % 12;
            var mm = String(mo + 1).padStart(2, '0'), akhir = new Date(y, mo + 1, 0).getDate();
            daftar.push({ nama: NAMA_J[jenis] + ' · ' + BLN[mo] + ' ' + y, mulai: y + '-' + mm + '-01', selesai: y + '-' + mm + '-' + String(akhir).padStart(2, '0') });
          }
        } else {
          var d = new Date(t0 + 'T00:00:00'), hariIni = d.getDay() || 7, mundur = (hariIni - hariMulai + 7) % 7;
          var mulai = A.geser(t0, -mundur), panjang = sk === 'MINGGU' ? 7 : 14;
          for (var k = 0; k < n; k++) { var a = A.geser(mulai, k * panjang), b2 = A.geser(a, panjang - 1); daftar.push({ nama: NAMA_J[jenis] + ' · ' + pendek(a) + ' – ' + pendek(b2), mulai: a, selesai: b2 }); }
        }
        return daftar.map(function (x) { x.jenis = jenis; return x; });
      }
      function contoh() { var d = susun(); $('#pr_contoh').textContent = d.length ? 'Contoh: ' + d[0].nama + (d.length > 1 ? ', ' + d[1].nama + (d.length > 2 ? ', …' : '') : '') : ''; }
      $('#pr_jenis').onchange = function () { $('#pr_j').value = siklus[this.value]; contoh(); };
      ['pr_j', 'pr_m', 'pr_n'].forEach(function (id) { $('#' + id).addEventListener('change', contoh); $('#' + id).addEventListener('input', contoh); });
      contoh();
      $('#pr_buat').onclick = function () {
        var b = this, daftar = susun();
        P.sibuk(b, true);
        var hasil = { ok: 0, lewat: 0 };
        daftar.reduce(function (pr, x) { return pr.then(function () { return P.api('simpan', { entitas: 'PERIODE', data: { nama: x.nama, jenis: x.jenis, mulai: x.mulai, selesai: x.selesai, status: 'TERBUKA' } }).then(function () { hasil.ok++; }, function () { hasil.lewat++; }); }); }, Promise.resolve())
          .then(function () { P.sibuk(b, false); P.toast(hasil.ok + ' periode dibuat' + (hasil.lewat ? ', ' + hasil.lewat + ' sudah ada' : '') + '.'); P.vGenerik($('#pr_daftar'), 'PERIODE', 'Daftar periode semua jenis.'); });
      };
      return;
    }
    uRekap(w);
  }

  // ================= SLIP SAYA (relawan, PIC) =================
  function uSaya(w) {
    w.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
    Promise.all([P.api('slipSaya', {}), P.api('daftar', { entitas: 'PERIODE' }).catch(function () { return { baris: [] }; })]).then(function (x) {
      var jenisSaya = P.S.sesi && P.S.sesi.relawan ? 'RELAWAN' : 'PIC';
      var slip = x[0], per = (x[1].baris || []).filter(function (p) { return p.status === 'TERBUKA' && ['SEMUA', '', undefined, jenisSaya].indexOf(p.jenis) >= 0; }).sort(function (a, b) { return a.mulai < b.mulai ? 1 : -1; });
      var kini = A.tglLokal(), jalan = per.filter(function (p) { return p.mulai <= kini; })[0] || per[0];
      w.innerHTML = '<div class="kepala-hal"><div><h1 style="margin:0">Insentif saya</h1><p class="mute kecil">Slip tampil di sini setelah disahkan Pengawas Keuangan dan Kepala SPPG.</p></div></div>' +
        (jalan ? '<div class="kartu kartu-perkiraan" id="us_jalan"><div class="kerangka"></div></div>' : '') +
        '<h2>Slip</h2><div class="daftar">' + (slip.length ? slip.map(function (s, i) {
          return '<button class="item slip-item" data-i="' + i + '"><span class="inisial">' + P.ikon('upah') + '</span><span class="t"><b>' + esc(s.periode) + '</b><span>' + P.tglIndo(s.mulai) + ' – ' + P.tglIndo(s.selesai) + ' · ' + s.hari + ' hari' + (s.jenis === 'PIC' ? ' · insentif PIC' : '') + '</span></span>' +
            '<span style="text-align:right"><b class="angka-kecil">' + A.rp(s.total) + '</b><br>' + lencanaPer(s.status) + '</span></button>';
        }).join('') : P.kosong('Belum ada slip', 'Slip pertama muncul setelah rekap periode disetujui Kepala SPPG.')) + '</div>';
      $$('[data-i]', w).forEach(function (b) { b.onclick = function () { bukaSlip(slip[Number(b.dataset.i)].id, true); }; });
      if (jalan) P.api('upahRekap', { periode_id: jalan.id }).then(function (r) {
        var x0 = r.baris[0], el = $('#us_jalan', w); if (!el) return;
        el.innerHTML = '<div class="baris antara"><div><span class="mute kecil">Perkiraan periode berjalan</span><div><b>' + esc(jalan.nama) + '</b></div><span class="kecil mute">' + P.tglIndo(jalan.mulai) + ' – ' + P.tglIndo(jalan.selesai) + '</span></div>' +
          '<div style="text-align:right"><div class="angka">' + A.rp(x0 ? x0.total : 0) + '</div><span class="kecil mute">' + (x0 ? x0.hari : 0) + ' hari dibayar</span></div></div>' +
          (x0 && x0.ringkas ? '<div class="chip-baris">' + [['Hadir', x0.ringkas.hadir], ['Terlambat', x0.ringkas.terlambat], ['Alfa', x0.ringkas.alfa], ['Izin/sakit', x0.ringkas.izin], ['Libur giliran', x0.ringkas.libur]].map(function (c) { return '<span class="chip"><b>' + c[1] + '</b> ' + c[0] + '</span>'; }).join('') + '</div>' : '') +
          (x0 && (x0.rincian || []).length ? '<details style="margin-top:8px"><summary class="kecil">Rincian per hari (' + x0.rincian.length + ')</summary><div class="tbl-wrap"><table class="tbl"><tr><th>Tanggal</th>' + (jenisSaya === 'PIC' ? '<th>Penerima</th>' : '<th>Tarif</th>') + '<th>Nilai</th></tr>' +
            x0.rincian.map(function (d) { return '<tr><td>' + esc(tglPendek(d.tanggal)) + '</td><td>' + (jenisSaya === 'PIC' ? (d.penerima || 0) : A.rp(d.tarif) + (d.persen && d.persen !== 100 ? ' × ' + d.persen + '%' : '')) + '</td><td>' + A.rp(d.nilai) + '</td></tr>'; }).join('') + '</table></div></details>' : '') +
          '<p class="kecil mute" style="margin:8px 0 0">Belum final: angka bisa berubah sampai rekap dikunci dan disahkan.' + (jenisSaya === 'PIC' ? ' Insentif PIC dihitung dari hari yang sudah dikonfirmasi di menu Penerima Manfaat.' : '') + '</p>';
      }, function () { var el = $('#us_jalan', w); if (el) el.remove(); });
    }, function (e) { P.gagalMuat(w, e, function () { uSaya(w); }); });
  }

  // ================= SLIP (tampil, cetak, koreksi) =================
  function bukaSlip(rekapId, milik) {
    var l = P.lembar({ judul: 'Slip', isi: '<div class="kerangka"></div><div class="kerangka"></div>' });
    l.root.classList.add('lembar-slip');
    P.api('slipLihat', { rekap_id: rekapId }).then(function (s) { isiSlip(l, s, milik, rekapId); }, function (e) { l.bd.innerHTML = '<div class="pesan galat">' + esc(e.pesan) + '</div>'; });
  }
  function slipHtml(s) {
    var pic = s.jenis === 'PIC', adaPersen = (s.rincian || []).some(function (z) { return z.persen !== undefined && Number(z.persen) !== 100; });
    var kol = pic ? ['Tanggal', 'Penerima', 'Insentif'] : adaPersen ? ['Tanggal', 'Insentif dasar', '%', 'Nilai'] : ['Tanggal', 'Insentif harian', 'Nilai'];
    var baris = (s.rincian || []).map(function (z) {
      return pic ? [tglPendek(z.tanggal), z.penerima, A.rp(z.nilai)] : adaPersen ? [tglPendek(z.tanggal), A.rp(z.tarif), z.persen + '%', A.rp(z.nilai)] : [tglPendek(z.tanggal), A.rp(z.tarif), A.rp(z.nilai)];
    });
    var st = s.periode.status, akhir = final(st);
    return '<div class="slip-cetak">' +
      '<div class="slip-kop">' + P.logoHtml({ nama: s.sppg.nama, logo: s.sppg.logo }) + '<div><b>' + esc(s.sppg.nama) + '</b><small>' + esc(s.sppg.alamat || '') + '</small></div>' +
        '<div class="slip-status ' + (akhir ? 'ok' : '') + '">' + (st === 'DIBAYAR' ? 'DIBAYAR ' + esc(P.tglIndo(s.periode.dibayar)) : akhir ? 'DISAHKAN' : 'BELUM FINAL') + '</div></div>' +
      '<div class="slip-judul"><h2>' + (pic ? 'SLIP INSENTIF PIC' : 'SLIP UPAH RELAWAN') + '</h2><span>' + esc(s.nomor) + '</span></div>' +
      '<div class="slip-id">' +
        [['Nama', s.orang.nama], pic ? ['Instansi', s.orang.instansi] : ['Divisi · jabatan', [s.orang.divisi, s.orang.jabatan].filter(Boolean).join(' · ')], ['Periode', P.tglIndo(s.periode.mulai) + ' – ' + P.tglIndo(s.periode.selesai)],
          ['Rekening', s.orang.rekening ? [s.orang.bank, s.orang.rekening, s.orang.atasNama ? 'a.n. ' + s.orang.atasNama : ''].filter(Boolean).join(' ') : '-']]
          .map(function (x) { return '<div><span>' + esc(x[0]) + '</span><b>' + esc(x[1] || '-') + '</b></div>'; }).join('') + '</div>' +
      (s.ringkas ? '<div class="chip-baris">' + [['Jadwal', s.ringkas.jadwal], ['Hadir', s.ringkas.hadir], ['Terlambat', s.ringkas.terlambat], ['Alfa', s.ringkas.alfa], ['Izin/sakit', s.ringkas.izin], ['Libur', s.ringkas.libur]].map(function (c) { return '<span class="chip"><b>' + c[1] + '</b> ' + c[0] + '</span>'; }).join('') + '</div>' : '') +
      A.tabel(kol, baris, { rapat: 1, kosong: 'Tidak ada hari dibayar.' }) +
      '<div class="slip-jumlah">' +
        '<div class="baris antara"><span>Jumlah ' + 'insentif' + ' (' + s.hari + ' hari)</span><b>' + A.rp(s.dasar) + '</b></div>' +
        (s.penyesuaian || []).map(function (p) { return '<div class="baris antara"><span>' + esc(p.ket) + '</span><b>' + (p.nilai < 0 ? '− ' + A.rp(-p.nilai) : '+ ' + A.rp(p.nilai)) + '</b></div>'; }).join('') +
        '<div class="baris antara slip-total"><span>Total diterima</span><b>' + A.rp(s.total) + '</b></div><div class="slip-kata">' + esc(rupiahKata(s.total)) + '</div></div>' +
      (akhir ? '<div class="slip-ttd">' + s.pengesahan.map(function (t) {
          return '<div><span>' + esc(t.sebagai) + '</span>' + (t.gambar ? '<img src="' + esc(t.gambar) + '" alt="Tanda tangan ' + esc(t.nama) + '">' : '<i class="ttd-kosong">ditandatangani digital</i>') + '<b>' + esc(t.nama) + '</b></div>';
        }).join('') + '</div>' + (s.diperiksa ? '<p class="kecil mute" style="text-align:center;margin:6px 0 0">Diperiksa oleh Pengawas Keuangan: ' + esc(s.diperiksa) + '</p>' : '') : '<p class="pesan info">Slip ini belum disahkan. Tanda tangan dan kode keaslian muncul setelah disetujui Kepala SPPG.</p>') +
      (akhir && s.kode ? '<div class="slip-qr"><div id="slip_qr"></div><div><b>Cek keaslian</b><span>Pindai QR atau buka halaman Cek dokumen dan masukkan kode</span><code>' + esc(s.kode) + '</code></div></div>' : '') +
      '</div>';
  }
  function isiSlip(l, s, milik, rekapId) {
    l.root.querySelector('h2').textContent = (s.jenis === 'PIC' ? 'Slip insentif PIC · ' : 'Slip insentif · ') + s.periode.nama;
    var kor = (s.koreksi || []).map(function (k) { return '<div class="kartu" style="margin-top:10px"><div class="baris antara"><b class="kecil">Koreksi diajukan ' + esc(P.tglIndo(String(k.waktu).slice(0, 10))) + '</b>' + A.lencana({ BARU: 'Menunggu', SELESAI: 'Selesai', DITOLAK: 'Ditolak' }[k.status] || k.status, k.status === 'BARU' ? 'kuning' : k.status === 'SELESAI' ? 'hijau' : 'merah') + '</div><p class="kecil" style="margin:6px 0 0">' + esc(k.pesan) + '</p>' + (k.jawaban ? '<p class="kecil mute" style="margin:4px 0 0">Jawaban: ' + esc(k.jawaban) + '</p>' : '') + '</div>'; }).join('');
    l.bd.innerHTML = slipHtml(s) + kor + '<div class="baris no-cetak" style="justify-content:flex-end;margin-top:12px">' +
      (milik && s.periode.status !== 'DIBAYAR' ? '<button class="btn" id="sl_kor">Ajukan koreksi</button>' : '') + '<button class="btn utama" id="sl_cetak">Cetak / simpan PDF</button></div>';
    if (s.kode) A.qrSvg(urlCek(s.kode), 120).then(function (q) { var e = $('#slip_qr', l.bd); if (e) e.innerHTML = q; });
    $('#sl_cetak', l.bd).onclick = function () { document.body.classList.add('cetak-slip'); setTimeout(function () { window.print(); document.body.classList.remove('cetak-slip'); }, 60); };
    var kb = $('#sl_kor', l.bd); if (kb) kb.onclick = function () {
      var k = P.lembar({ judul: 'Ajukan koreksi slip', isi: '<p class="kecil mute">Tulis apa yang perlu diperiksa Pengawas Keuangan, mis. tanggal hadir yang belum tercatat.</p><label class="f"><span class="wajib">Pesan</span><textarea id="kr_p" maxlength="500"></textarea></label>',
        tombol: [{ label: 'Batal', klik: function (x) { x.tutup(); } }, { label: 'Kirim', kelas: 'utama', klik: function (x, b) {
          P.sibuk(b, true);
          P.api('koreksiAjukan', { rekap_id: rekapId, pesan: $('#kr_p', x.root).value }).then(function () { x.tutup(); l.tutup(); P.toast('Koreksi terkirim ke Pengawas Keuangan.'); }, function (e) { P.sibuk(b, false); P.galat(e); });
        } }] });
      setTimeout(function () { var t = $('#kr_p', k.root); if (t) t.focus(); }, 50);
    };
  }
  /** Slip pratinjau untuk periode yang masih terbuka (dihitung, belum tersimpan). */
  function slipPratinjau(p, x) {
    var l = P.lembar({ judul: 'Slip ' + x.nama + ' · pratinjau', isi: '' });
    l.root.classList.add('lembar-slip');
    var s = { sppg: { nama: (P.S.sesi.sppg || {}).nama, alamat: '', logo: (P.S.sesi.sppg || {}).logo_url }, nomor: 'Pratinjau', kode: '', periode: { nama: p.nama, mulai: p.mulai, selesai: p.selesai, status: p.status },
      orang: { nama: x.nama, instansi: x.instansi || '', divisi: '', jabatan: '' }, jenis: x.jenis, hari: x.hari, rincian: x.rincian, ringkas: x.ringkas, dasar: x.dasar !== undefined ? x.dasar : x.total, penyesuaian: x.penyesuaian || [], total: x.total, pengesahan: [] };
    l.bd.innerHTML = slipHtml(s);
  }

  // ================= REKAP (pengelola) =================
  function uRekap(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('daftar', { entitas: 'PERIODE' }).then(function (pr) {
      var per = pr.baris.slice().sort(function (a, b) { return a.mulai < b.mulai ? 1 : -1; });
      if (!per.length) {
        w.innerHTML = P.kosong('Belum ada periode', 'Buat periode dulu, mis. dua minggu kerja.', '<button class="btn utama" id="ur_np">Buat periode</button>');
        $('#ur_np').onclick = function () { A.tombolTambahPeriode(function (id) { uRekap.p = id; uRekap(w); }); };
        return;
      }
      var JN = { SEMUA: 'Relawan & PIC', RELAWAN: 'Relawan', PIC: 'PIC', SEWA: 'Sewa fasilitas' }, jenisAda = ['SEMUA_J'].concat(['RELAWAN', 'PIC', 'SEWA', 'SEMUA'].filter(function (j) { return per.some(function (x) { return (x.jenis || 'SEMUA') === j; }); }));
      if (!uRekap.j || jenisAda.indexOf(uRekap.j) < 0) uRekap.j = 'SEMUA_J';
      var perJ = per.filter(function (x) { return uRekap.j === 'SEMUA_J' || (x.jenis || 'SEMUA') === uRekap.j; });
      var kini = A.tglLokal(), bukanSewa = function (x) { return uRekap.j !== 'SEMUA_J' || (x.jenis || 'SEMUA') !== 'SEWA'; },
        bawaan = perJ.filter(function (x) { return x.mulai <= kini && x.selesai >= kini && bukanSewa(x); })[0] || perJ.filter(function (x) { return x.selesai < kini && bukanSewa(x); })[0] || perJ[0];
      var pid = uRekap.p && perJ.some(function (x) { return x.id === uRekap.p; }) ? uRekap.p : bawaan.id;
      w.innerHTML = '<div class="baris" style="flex-wrap:wrap">' + (jenisAda.length > 2 ? A.pilihSelect('ur_j', 'Jenis', jenisAda.map(function (j) { return [j, j === 'SEMUA_J' ? 'Semua jenis' : JN[j]]; }), uRekap.j) : '') +
        A.pilihSelect('ur_p', 'Periode', perJ.map(function (x) { return { id: x.id, nama: x.nama + ' · ' + (STATUS_PER[x.status] || [x.status])[0] }; }), pid) +
        '<button class="btn" id="ur_np" style="align-self:flex-end">' + P.ikon('tambah') + ' Periode</button></div><div id="ur_h"><div class="kerangka"></div></div>';
      $('#ur_p').onchange = function () { uRekap.p = this.value; uRekap(w); };
      var uj = $('#ur_j'); if (uj) uj.onchange = function () { uRekap.j = this.value; uRekap.p = null; uRekap(w); };
      $('#ur_np').onclick = function () { A.tombolTambahPeriode(function (id) { uRekap.p = id; uRekap(w); }); };
      P.api('upahRekap', { periode_id: pid }).then(function (r) { gambarRekap($('#ur_h'), r, function () { uRekap(w); }); }, function (e) { P.gagalMuat($('#ur_h'), e, function () { uRekap(w); }); });
    }, function (e) { P.gagalMuat(w, e, function () { uRekap(w); }); });
  }

  function alurHtml(p, perluPeriksa) {
    var a = p.alur || {}, st = p.status;
    var urut = ['TERBUKA', 'DIKUNCI', 'DIPERIKSA', 'DISETUJUI', 'DIBAYAR'], i = urut.indexOf(st);
    var langkah = [['Dikunci Pengawas Keuangan', a.dikunci, 1]];
    if (perluPeriksa || (a.diperiksa && a.diperiksa[0])) langkah.push(['Diperiksa Pengawas Keuangan', a.diperiksa, 2]);
    langkah.push(['Disetujui Kepala SPPG', a.disetujui, 3], ['Dibayar', [a.dibayar ? P.tglIndo(a.dibayar) : '', ''], 4]);
    return '<ol class="alur">' + langkah.map(function (x) {
      var selesai = i >= x[2], kini = i === x[2] - 1 || (x[2] === 3 && !perluPeriksa && i === 1);
      return '<li class="' + (selesai ? 'ok' : kini ? 'kini' : '') + '"><i>' + (selesai ? '✓' : '') + '</i><div><b>' + esc(x[0]) + '</b>' + (selesai && x[1] && x[1][0] ? '<span>' + esc(x[1][0]) + (x[1][1] ? ' · ' + esc(P.tglIndo(String(x[1][1]).slice(0, 10))) : '') + '</span>' : kini ? '<span>Menunggu</span>' : '') + '</div></li>';
    }).join('') + '</ol>';
  }

  function gambarRekap(h, r, segar) {
    var p = r.periode, st = p.status, admin = P.S.sesi.admin;
    var tombol = [];
    if (st === 'TERBUKA' && r.bolehKunci) tombol.push(['KUNCI', 'Kunci rekap', 'utama']);
    if (st === 'DIKUNCI' && r.bolehPeriksa && r.perluPeriksa) tombol.push(['PERIKSA', 'Tandai sudah diperiksa', 'utama'], ['KEMBALIKAN', 'Kembalikan', '']);
    if (st === 'DIKUNCI' && r.bolehSetuju && !r.perluPeriksa) tombol.push(['SETUJU', 'Setujui', 'utama'], ['KEMBALIKAN', 'Kembalikan', '']);
    if (st === 'DIKUNCI' && r.bolehSetuju && r.perluPeriksa && !r.bolehPeriksa) tombol.push(['KEMBALIKAN', 'Kembalikan', '']);
    if (st === 'DIPERIKSA' && r.bolehSetuju) tombol.push(['SETUJU', 'Setujui', 'utama'], ['KEMBALIKAN', 'Kembalikan', '']);
    if (st === 'DISETUJUI' && r.bolehKunci) tombol.push(['BAYAR', 'Tandai sudah dibayar', 'utama']);
    if (admin && (st === 'DIKUNCI' || st === 'DIPERIKSA') && !tombol.some(function (t) { return t[0] === 'KEMBALIKAN'; })) tombol.push(['BUKA', 'Buka kembali', '']);
    var rel = r.baris.filter(function (x) { return x.jenis === 'RELAWAN'; }), pic = r.baris.filter(function (x) { return x.jenis === 'PIC'; });
    var tRel = rel.reduce(function (s, x) { return s + x.total; }, 0), tPic = pic.reduce(function (s, x) { return s + x.total; }, 0);
    var korBaru = (r.koreksi || []).filter(function (k) { return k.status === 'BARU'; });
    var barisTabel = function (daftar, pakaiInstansi) {
      return daftar.map(function (x, i) {
        var adj = (x.penyesuaian || []).reduce(function (s2, y) { return s2 + y.nilai; }, 0);
        return [esc(x.nama) + (x.tanpaTarif ? ' ' + A.lencana('tarif belum ada', 'merah') : ''), pakaiInstansi ? esc(x.instansi || '') : null, x.hari,
          '<b>' + A.rp(x.total) + '</b>' + (adj ? '<br><span class="kecil ' + (adj < 0 ? 'merah-t' : 'hijau-t') + '">' + (adj < 0 ? '−' : '+') + A.rp(Math.abs(adj)).replace('Rp', 'Rp ') + '</span>' : ''),
          '<span class="baris" style="gap:4px;flex-wrap:nowrap">' + (r.bolehSesuai && x.id ? '<button class="btn kecil" data-sesuai="' + esc(x.id) + '">± Ubah</button>' : '') + '<button class="btn kecil" data-slip="' + (pakaiInstansi ? 'p' : 'r') + i + '">Slip</button></span>'].filter(function (v) { return v !== null; });
      });
    };
    h.innerHTML = '<div class="kartu rekap-kepala"><div class="baris antara"><div><b style="font-size:17px">' + esc(p.nama) + '</b> ' + lencanaPer(st) + '<div class="kecil mute">' + P.tglIndo(p.mulai) + ' – ' + P.tglIndo(p.selesai) +
      (st === 'TERBUKA' ? ' · angka masih bisa berubah sampai dikunci' : ' · angka terkunci') + '</div></div><div style="text-align:right"><div class="angka">' + A.rp(r.total) + '</div><span class="kecil mute">Relawan ' + A.rp(tRel) + ' · PIC ' + A.rp(tPic) + '</span></div></div>' +
      alurHtml(p, r.perluPeriksa) +
      (p.catatan ? '<div class="pesan ' + (st === 'TERBUKA' ? 'galat' : 'info') + '" style="margin-top:10px">' + esc(p.catatan) + '</div>' : '') +
      '<div class="baris" style="justify-content:flex-end;margin-top:10px">' + tombol.map(function (t) { return '<button class="btn ' + t[2] + '" data-a="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('') +
      (st !== 'TERBUKA' && P.bolehUbah('DOKUMEN') ? '<button class="btn" id="ur_sah">Lembar pengesahan</button>' : '') + '<button class="btn" id="ur_x">Unduh Excel</button></div></div>' +
      (r.koreksi && r.koreksi.length ? '<div class="kartu sorot" style="margin-top:12px"><h3 style="margin-top:0">Pengajuan koreksi slip ' + (korBaru.length ? A.lencana(korBaru.length + ' baru', 'kuning') : '') + '</h3>' + r.koreksi.map(function (k) {
        return '<div class="baris antara" style="padding:8px 0;border-top:1px solid var(--garis)"><div><b>' + esc(k.nama) + '</b><div class="kecil">' + esc(k.pesan) + '</div>' + (k.jawaban ? '<div class="kecil mute">Jawaban: ' + esc(k.jawaban) + '</div>' : '') + '</div>' +
          (k.status === 'BARU' && r.bolehKunci ? '<button class="btn kecil" data-kor="' + esc(k.id) + '">Jawab</button>' : A.lencana({ SELESAI: 'Selesai', DITOLAK: 'Ditolak', BARU: 'Menunggu' }[k.status], k.status === 'SELESAI' ? 'hijau' : k.status === 'BARU' ? 'kuning' : 'merah')) + '</div>';
      }).join('') + '</div>' : '') +
      (rel.length ? '<h3>Relawan · ' + rel.length + ' orang</h3>' + A.tabel(['Nama', 'Hari', 'Total', ''], barisTabel(rel, false)) : '') +
      (pic.length ? '<h3>Insentif PIC · ' + pic.length + ' orang</h3>' + A.tabel(['Nama', 'Instansi', 'Hari', 'Total', ''], barisTabel(pic, true)) : '') +
      (r.baris.length ? '' : P.kosong('Belum ada data', 'Kehadiran dan penerimaan pada periode ini akan muncul di sini.'));

    $$('[data-a]', h).forEach(function (b) { b.onclick = function () { ubahStatus(p, b.dataset.a, b, segar, r); }; });
    $$('[data-slip]', h).forEach(function (b) { b.onclick = function () {
      var k = b.dataset.slip, x = (k[0] === 'p' ? pic : rel)[Number(k.slice(1))];
      if (x.id) bukaSlip(x.id, false); else slipPratinjau(p, x);
    }; });
    $$('[data-sesuai]', h).forEach(function (b) { b.onclick = function () { editPenyesuaian(r.baris.filter(function (x) { return x.id === b.dataset.sesuai; })[0], segar); }; });
    $$('[data-kor]', h).forEach(function (b) { b.onclick = function () { jawabKoreksi(b.dataset.kor, segar); }; });
    var sah = $('#ur_sah', h); if (sah) sah.onclick = function () {
      P.sibuk(sah, true);
      P.api('dokumenBuat', { jenis: 'PENGESAHAN_UPAH', tanggal: A.tglLokal(), perihal: 'Pengesahan ' + p.nama, data: { periode: p.nama, periode_tanggal: P.tglIndo(p.mulai) + ' – ' + P.tglIndo(p.selesai),
        jumlah_relawan: rel.length, total_relawan: A.rp(tRel), jumlah_pic: pic.length, total_pic: A.rp(tPic), total: A.rp(r.total) } })
        .then(function () { P.sibuk(sah, false); P.toast('Lembar pengesahan dibuat di Dokumen.'); location.hash = '#/dokumen/semua'; }, function (e) { P.sibuk(sah, false); P.galat(e); });
    };
    $('#ur_x', h).onclick = function () {
      A.tulisExcel('Rekap insentif ' + p.nama + '.xlsx', [
        { nama: 'Ringkas', kepala: ['Jenis', 'Nama', 'Instansi', 'Hari', 'Jumlah', 'Penyesuaian', 'Total'], baris: r.baris.map(function (y) { var adj = (y.penyesuaian || []).reduce(function (s2, z) { return s2 + z.nilai; }, 0); return [y.jenis, y.nama, y.instansi || '', y.hari, y.total - adj, adj, y.total]; }) },
        { nama: 'Rincian', kepala: ['Jenis', 'Nama', 'Tanggal', 'Insentif dasar/Penerima', 'Persen', 'Nilai'], baris: [].concat.apply([], r.baris.map(function (y) { return (y.rincian || []).map(function (z) { return [y.jenis, y.nama, z.tanggal, z.tarif !== undefined ? z.tarif : z.penerima, z.persen !== undefined ? z.persen : '', z.nilai]; }); })) }
      ]).catch(P.galat);
    };
  }

  function ubahStatus(p, aksi, b, segar, r) {
    var info = {
      KUNCI: ['Kunci rekap?', 'Angka dibekukan lalu dikirim ke ' + (r.perluPeriksa ? 'Pengawas Keuangan untuk diperiksa' : 'Kepala SPPG untuk disetujui') + '. Perubahan kehadiran setelah ini tidak mengubah rekap.'],
      PERIKSA: ['Tandai sudah diperiksa?', 'Rekap diteruskan ke Kepala SPPG untuk disetujui.'],
      SETUJU: ['Setujui rekap?', 'Rekap menjadi final. Slip bertanda tangan langsung tampil di HP setiap relawan dan PIC.'],
      BAYAR: ['Tandai sudah dibayar?', 'Status slip berubah menjadi Dibayar.'],
      BUKA: ['Buka kembali?', 'Rekap dibuka lagi dan dihitung ulang dari data terbaru.']
    }[aksi];
    if (aksi === 'KEMBALIKAN' || aksi === 'BAYAR') {
      var l = P.lembar({ judul: aksi === 'BAYAR' ? 'Tandai sudah dibayar' : 'Kembalikan ke Pengawas Keuangan', isi: aksi === 'BAYAR' ? A.pilihTanggal('st_t', A.tglLokal(), 'Tanggal transfer') :
          '<p class="kecil mute">Rekap dibuka lagi supaya Pengawas Keuangan memperbaiki. Tulis alasannya.</p><label class="f"><span class="wajib">Alasan</span><textarea id="st_c" maxlength="300"></textarea></label>',
        tombol: [{ label: 'Batal', klik: function (x) { x.tutup(); } }, { label: aksi === 'BAYAR' ? 'Simpan' : 'Kembalikan', kelas: 'utama', klik: function (x, bt) {
          P.sibuk(bt, true);
          P.api('upahStatus', { periode_id: p.id, aksi: aksi, tanggal: aksi === 'BAYAR' ? $('#st_t', x.root).value : '', catatan: aksi === 'KEMBALIKAN' ? $('#st_c', x.root).value : '' })
            .then(function () { x.tutup(); P.toast('Status rekap diperbarui.'); segar(); }, function (e) { P.sibuk(bt, false); P.galat(e); });
        } }] });
      return l;
    }
    P.konfirmasi(info[0], info[1], 'Ya').then(function (ya) {
      if (!ya) return; P.sibuk(b, true);
      P.api('upahStatus', { periode_id: p.id, aksi: aksi }).then(function () { P.toast('Status rekap diperbarui.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
    });
  }

  function editPenyesuaian(x, segar) {
    var baris = (x.penyesuaian || []).slice();
    var l = P.lembar({ judul: 'Tambahan / potongan · ' + x.nama, isi: '', tombol: [
      { label: 'Batal', klik: function (k) { k.tutup(); } },
      { label: 'Simpan', kelas: 'utama', klik: function (k, b) {
        baca(); P.sibuk(b, true);
        P.api('upahPenyesuaian', { rekap_id: x.id, baris: baris }).then(function () { k.tutup(); P.toast('Slip diperbarui.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
      } }] });
    function baca() { baris = $$('.sesuai-baris', l.bd).map(function (e) { return { ket: $('[data-k]', e).value, nilai: Number(String($('[data-n]', e).value).replace(/[^\d-]/g, '')) || 0 }; }).filter(function (y) { return y.ket || y.nilai; }); }
    function gambar() {
      l.bd.innerHTML = '<p class="kecil mute">Jumlah dari kehadiran: <b>' + A.rp(x.dasar) + '</b>. Isi nilai negatif untuk potongan (mis. -20000 kasbon).</p>' +
        baris.concat([{ ket: '', nilai: '' }]).map(function (y) { return '<div class="baris sesuai-baris" style="flex-wrap:nowrap;margin-bottom:6px"><input data-k placeholder="Keterangan, mis. Lembur 2 jam" value="' + esc(y.ket) + '" style="flex:2"><input data-n inputmode="numeric" placeholder="Nilai" value="' + esc(y.nilai) + '" style="flex:1"></div>'; }).join('') +
        '<button class="btn kecil" id="ps_t">+ Baris</button>';
      $('#ps_t', l.bd).onclick = function () { baca(); baris.push({ ket: '', nilai: '' }); gambar(); };
    }
    gambar();
  }

  function jawabKoreksi(id, segar) {
    P.lembar({ judul: 'Jawab koreksi', isi: '<label class="f"><span>Jawaban untuk relawan</span><textarea id="jk_j" maxlength="500" placeholder="Mis. Sudah ditambahkan pada periode berikutnya."></textarea></label>', tombol: [
      { label: 'Tolak', kelas: 'bahaya', klik: function (k, b) { kirim(k, b, 'DITOLAK'); } },
      { label: 'Selesai', kelas: 'utama', klik: function (k, b) { kirim(k, b, 'SELESAI'); } }] });
    function kirim(k, b, st) { P.sibuk(b, true); P.api('koreksiJawab', { id: id, status: st, jawaban: $('#jk_j', k.root).value }).then(function () { k.tutup(); P.toast('Jawaban tersimpan.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); }); }
  }

  // ================= TARIF (kisi divisi × jabatan) =================
  // ===== 1.44: Insentif relawan per jenjang PM × jabatan =====
  function rentangPm(j) { var f = function (n) { return Number(n).toLocaleString('id-ID'); }; return j.pm_max == null ? '≥ ' + f(j.pm_min) : f(j.pm_min) + '–' + f(j.pm_max); }
  function uTarif(w) {
    var t = uTarif.t || A.tglLokal();
    w.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
    P.api('tarifJenjangData', { tanggal: t }).then(function (r) {
      var J = r.jenjang, ubah = r.bolehUbah;
      var html = A.kepalaHal('Insentif relawan', 'Insentif per hari hadir menurut jenjang jumlah Penerima Manfaat (PM) dan jabatan. Perubahan berlaku mulai tanggalnya; rekap yang sudah dikunci tidak berubah.',
          ubah ? '<button class="btn utama" id="tj_tambah">' + P.ikon('tambah') + ' Jabatan</button>' : '') +
        '<div class="baris">' + A.pilihTanggal('tj_t', t, 'Tarif pada tanggal') + '</div>' +
        // Jenjang PM
        '<div class="kartu" style="margin-bottom:14px"><div class="baris antara" style="gap:8px;flex-wrap:wrap"><h2 style="margin:0">Jenjang PM</h2>' + (ubah ? '<button class="btn kecil" id="tj_jt">' + P.ikon('tambah') + ' Jenjang</button>' : '') + '</div>' +
        (J.length ? '<div class="gulir" style="margin-top:8px"><table class="mx tabel-jenjang"><thead><tr><th>Jenjang</th><th class="ka">Jumlah PM</th>' + (ubah ? '<th></th>' : '') + '</tr></thead><tbody>' + J.map(function (j) {
          return '<tr><td><b>' + esc(j.nama) + '</b></td><td class="ka">' + esc(rentangPm(j)) + '</td>' + (ubah ? '<td class="ka"><button class="btn kecil" data-jj="' + esc(j.id) + '" aria-label="Ubah jenjang ' + esc(j.nama) + '">Ubah</button></td>' : '') + '</tr>';
        }).join('') + '</tbody></table></div>' : '<p class="kecil mute">Belum ada jenjang PM.</p>') + '</div>' +
        // Tarif per jabatan × jenjang
        '<div class="kartu" style="margin-bottom:14px"><h2 style="margin-top:0">Tarif insentif per hari</h2>' +
        (r.kategori.length && J.length ? '<div class="gulir"><table class="mx tabel-insentif"><thead><tr><th>Jabatan/Kategori</th>' + J.map(function (j) { return '<th class="ka">' + esc(j.nama) + '</th>'; }).join('') + '</tr></thead><tbody>' + r.kategori.map(function (k) {
          return '<tr class="' + (ubah ? 'tj-klik' : '') + '"' + (ubah ? ' tabindex="0" data-k="' + esc(k.id) + '"' : '') + '><td><b>' + esc(k.nama) + '</b>' + (k.jabatan.length ? '<small>' + esc(k.jabatan.join(', ')) + '</small>' : (ubah ? '<small class="kuning-teks">Belum dipasangkan ke jabatan</small>' : '')) + '</td>' +
            J.map(function (j) { var x = k.tarif[j.id], a = k.akan[j.id]; return '<td class="ka tarif-angka">' + (x ? A.rp(x.nominal) : '<span class="mute">–</span>') + (a ? '<small>' + A.rp(a.nominal) + ' mulai ' + P.tglIndo(a.mulai) + '</small>' : '') + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>' +
          // tampilan HP: satu kartu per jabatan, kelima jenjang terlihat sekaligus
          '<div class="tj-kartu">' + r.kategori.map(function (k) {
            return '<div class="tj-satu' + (ubah ? ' tj-klik' : '') + '"' + (ubah ? ' role="button" tabindex="0" data-k="' + esc(k.id) + '"' : '') + '><div class="tj-judul"><b>' + esc(k.nama) + '</b>' + (k.jabatan.length ? '<small>' + esc(k.jabatan.join(', ')) + '</small>' : (ubah ? '<small class="kuning-teks">Belum dipasangkan ke jabatan</small>' : '')) + '</div><div class="tj-nilai">' +
              J.map(function (j) { var x = k.tarif[j.id], a = k.akan[j.id]; return '<div><span>' + esc(j.nama) + '</span><b>' + (x ? A.rp(x.nominal) : '–') + '</b>' + (a ? '<small>' + A.rp(a.nominal) + ' mulai ' + P.tglIndo(a.mulai) + '</small>' : '') + '</div>'; }).join('') + '</div></div>';
          }).join('') + '</div>' +
          (ubah ? '<p class="kecil mute" style="margin:8px 0 0">Ketuk baris atau kartu untuk mengubah tarif dan jabatan yang memakainya.</p>' : '') :
          P.kosong('Belum ada tarif insentif', ubah ? 'Isi tarif standar SPPG (jenjang I–V, 6 jabatan) atau tambahkan sendiri.' : 'Pengelola insentif belum mengisi tarif.', ubah ? '<button class="btn utama" id="tj_std">Isi tarif standar SPPG</button>' : '')) + '</div>' +
        '<details class="kartu tj-lain"><summary><b>Tarif lain per jabatan & tarif khusus orang</b><span class="kecil mute"> · dipakai bila jabatan belum masuk tabel di atas</span></summary><div id="tj_lama" style="margin-top:10px"></div></details>';
      w.innerHTML = html;
      $('#tj_t').onchange = function () { uTarif.t = this.value; uTarif(w); };
      var ulang = function () { uTarif(w); };
      var tb = $('#tj_tambah'); if (tb) tb.onclick = function () { formKategori(r, null, ulang); };
      $$('[data-k]', w).forEach(function (tr) { tr.onclick = function () { formKategori(r, r.kategori.filter(function (k) { return k.id === tr.dataset.k; })[0], ulang); }; tr.onkeydown = function (e) { if (e.key === 'Enter') tr.onclick(); }; });
      var jt = $('#tj_jt'); if (jt) jt.onclick = function () { formJenjang(null, ulang); };
      $$('[data-jj]', w).forEach(function (b) { b.onclick = function () { formJenjang(J.filter(function (j) { return j.id === b.dataset.jj; })[0], ulang); }; });
      var sd = $('#tj_std'); if (sd) sd.onclick = function () { P.sibuk(sd, true); P.api('tarifJenjangStandar', {}).then(function () { P.toast('Tarif standar terisi. Periksa pasangan jabatannya.'); ulang(); }, function (e) { P.sibuk(sd, false); P.galat(e); }); };
      var lain = $('.tj-lain', w); lain.addEventListener('toggle', function () { if (lain.open && !lain.dataset.isi) { lain.dataset.isi = 1; uTarifLama($('#tj_lama', w)); } });
    }, function (e) { P.gagalMuat(w, e, function () { uTarif(w); }); });
  }
  function angkaRp(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
  function formKategori(r, k, selesai) {
    k = k || { nama: '', urutan: '', jabatan_ids: [], tarif: {} };
    var J = r.jenjang;
    var l = P.lembar({ judul: k.id ? 'Ubah tarif ' + k.nama : 'Tambah jabatan/kategori', isi:
      '<label class="f"><span class="wajib">Jabatan/kategori</span><input id="tk_n" value="' + esc(k.nama) + '" placeholder="Mis. Petugas Umum"></label>' +
      '<div class="tk-nominal">' + J.map(function (j) { var x = k.tarif[j.id]; return '<label class="f"><span>Jenjang ' + esc(j.nama) + ' <small class="mute">(' + esc(rentangPm(j)) + ' PM)</small></span><input data-pita="' + esc(j.id) + '" inputmode="numeric" placeholder="Rp" value="' + (x ? Number(x.nominal).toLocaleString('id-ID') : '') + '"></label>'; }).join('') + '</div>' +
      A.pilihTanggal('tk_m', A.tglLokal(), 'Berlaku mulai') +
      '<div class="f"><span>Jabatan yang memakai tarif ini</span><div class="tk-jabatan">' + r.jabatan.map(function (j) {
        var milik = k.jabatan_ids.indexOf(j.id) >= 0;
        return '<label class="chip"><input type="checkbox" value="' + esc(j.id) + '"' + (milik ? ' checked' : '') + '> ' + esc(j.nama) + (j.kategori && !milik ? ' <small class="mute">(' + esc(j.kategori) + ')</small>' : '') + '</label>';
      }).join('') + '</div><small class="mute">Satu jabatan hanya di satu baris. Jabatan yang dipilih di sini dilepas dari baris lain.</small></div>' +
      '<label class="f"><span>Urutan tampil (opsional)</span><input id="tk_u" inputmode="numeric" value="' + esc(k.urutan) + '"></label>' +
      '<label class="f"><span>Catatan perubahan (opsional)</span><input id="tk_c" placeholder="Mis. penyesuaian Januari 2027"></label>',
      tombol: [k.id ? { label: 'Hapus', kelas: 'bahaya', klik: function (x) { P.konfirmasi('Hapus ' + k.nama + '?', 'Baris ini tidak dipakai lagi. Riwayat tarif lama tetap tersimpan untuk rekap yang sudah ada.', 'Hapus', true).then(function (ya) { if (ya) P.api('kategoriInsentifHapus', { id: k.id }).then(function () { x.tutup(); P.toast('Dihapus.'); selesai(); }, P.galat); }); } } : null,
        { label: 'Batal', klik: function (x) { x.tutup(); } },
        { label: 'Simpan', kelas: 'utama', klik: function (x, b) {
          var nominal = {}; $$('[data-pita]', x.root).forEach(function (i) { nominal[i.dataset.pita] = angkaRp(i.value); });
          P.sibuk(b, true);
          P.api('tarifJenjangSimpan', { id: k.id || '', nama: $('#tk_n', x.root).value.trim(), urutan: $('#tk_u', x.root).value.trim(), berlaku_mulai: $('#tk_m', x.root).value, catatan: $('#tk_c', x.root).value,
            jabatan_ids: $$('.tk-jabatan input:checked', x.root).map(function (c) { return c.value; }), nominal: nominal })
            .then(function (h) { x.tutup(); P.toast(h.berubah ? 'Tarif tersimpan.' : 'Tersimpan (tarif tidak berubah).'); selesai(); }, function (e) { P.sibuk(b, false); P.galat(e); });
        } }].filter(Boolean) });
    $$('[data-pita]', l.root).forEach(function (i) { i.onblur = function () { var v = angkaRp(i.value); i.value = v ? Number(v).toLocaleString('id-ID') : ''; }; });
  }
  function formJenjang(j, selesai) {
    j = j || { nama: '', pm_min: '', pm_max: '' };
    P.lembar({ judul: j.id ? 'Ubah jenjang ' + j.nama : 'Tambah jenjang PM', isi:
      '<label class="f"><span class="wajib">Nama jenjang</span><input id="jj_n" value="' + esc(j.nama) + '" placeholder="Mis. VI"></label>' +
      '<div class="baris" style="gap:8px"><label class="f" style="flex:1"><span class="wajib">Jumlah PM dari</span><input id="jj_a" inputmode="numeric" value="' + esc(j.pm_min) + '"></label><label class="f" style="flex:1"><span>Sampai (kosong = ke atas)</span><input id="jj_b" inputmode="numeric" value="' + esc(j.pm_max == null ? '' : j.pm_max) + '"></label></div>',
      tombol: [j.id ? { label: 'Hapus', kelas: 'bahaya', klik: function (x) { P.konfirmasi('Hapus jenjang ' + j.nama + '?', 'Tarif pada jenjang ini tidak dipakai lagi.', 'Hapus', true).then(function (ya) { if (ya) P.api('jenjangHapus', { id: j.id }).then(function () { x.tutup(); selesai(); }, P.galat); }); } } : null,
        { label: 'Batal', klik: function (x) { x.tutup(); } },
        { label: 'Simpan', kelas: 'utama', klik: function (x, b) { P.sibuk(b, true); P.api('jenjangSimpan', { id: j.id || '', nama: $('#jj_n', x.root).value.trim(), pm_min: angkaRp($('#jj_a', x.root).value), pm_max: angkaRp($('#jj_b', x.root).value) }).then(function () { x.tutup(); P.toast('Jenjang tersimpan.'); selesai(); }, function (e) { P.sibuk(b, false); P.galat(e); }); } }].filter(Boolean) });
  }

  function uTarifLama(w) {
    var t = uTarifLama.t || A.tglLokal();
    w.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
    P.api('tarifKisi', { tanggal: t }).then(function (r) {
      var nJ = function (id) { return (r.jabatan.filter(function (j) { return j.id === id; })[0] || {}).nama || '-'; };
      var kel = r.divisi.concat([{ id: '', nama: 'Semua divisi (tarif umum)' }]).map(function (d) { return { d: d, sel: r.sel.filter(function (c) { return c.divisi_id === d.id; }) }; }).filter(function (g) { return g.sel.length; });
      w.innerHTML = A.kepalaHal('Insentif per hari hadir', 'Insentif dicari berurutan: insentif khusus orang → jabatan di divisinya → jabatan untuk semua divisi. Perubahan berlaku mulai tanggalnya; rekap lama tidak berubah.',
          r.bolehUbah ? '<button class="btn utama" id="tf_tambah">' + P.ikon('tambah') + ' Insentif</button>' : '') +
        '<div class="baris">' + A.pilihTanggal('tf_t', t, 'Insentif pada tanggal') + '</div>' +
        (r.tanpaTarif.length ? '<div class="pesan galat">' + r.tanpaTarif.length + ' relawan aktif belum punya insentif: ' + esc(r.tanpaTarif.slice(0, 6).map(function (x) { return x.nama + ' (' + (x.jabatan || 'tanpa jabatan') + ')'; }).join(', ')) + (r.tanpaTarif.length > 6 ? ', …' : '') + '</div>' : '') +
        '<div class="cari"><input id="tf_q" type="search" placeholder="Cari divisi atau jabatan…" aria-label="Cari"></div>' +
        (kel.length ? '<div class="kisi-tarif gulir"><table class="mx tabel-tarif"><thead><tr><th>Jabatan</th><th class="ka">Orang</th><th class="ka">Insentif / hari</th></tr></thead>' + kel.map(function (g) {
          return '<tbody data-g><tr class="tt-grup"><th colspan="3">' + esc(g.d.nama) + '</th></tr>' + g.sel.map(function (c) {
            return '<tr class="tarif-sel" tabindex="0" data-d="' + esc(g.d.id) + '" data-j="' + esc(c.jabatan_id) + '" data-q="' + esc((g.d.nama + ' ' + nJ(c.jabatan_id)).toLowerCase()) + '"><td><b>' + esc(nJ(c.jabatan_id)) + '</b>' + (c.dariUmum ? '<small>ikut tarif umum</small>' : '') + '</td>' +
              '<td class="ka">' + (c.orang || '<span class="mute">–</span>') + '</td><td class="ka tarif-angka">' + (c.berlaku ? A.rp(c.berlaku) : '<i class="mute">belum ada</i>') + (c.akan ? '<small>' + A.rp(c.akan.nominal) + ' mulai ' + P.tglIndo(c.akan.mulai) + '</small>' : '') + '</td></tr>';
          }).join('') + '</tbody>';
        }).join('') + '</table></div>' : P.kosong('Belum ada insentif', r.bolehUbah ? 'Tambahkan dengan tombol tambah.' : '')) +
        '<h3>Insentif khusus orang</h3>' + (r.khusus.length ? '<div class="gulir"><table class="mx tabel-tarif"><thead><tr><th>Nama</th><th>Jabatan</th><th>Mulai</th><th class="ka">Insentif / hari</th>' + (r.bolehUbah ? '<th></th>' : '') + '</tr></thead><tbody>' + r.khusus.map(function (k) {
          return '<tr><td><b>' + esc(k.nama) + '</b>' + (k.catatan ? '<small>' + esc(k.catatan) + '</small>' : '') + '</td><td>' + esc(nJ(k.jabatan_id)) + '</td><td>' + P.tglIndo(k.mulai) + '</td><td class="ka tarif-angka">' + A.rp(k.nominal) + '</td>' +
            (r.bolehUbah ? '<td class="ka"><button class="tombol-ikon" data-hk="' + esc(k.id) + '" aria-label="Hapus">' + P.ikon('x') + '</button></td>' : '') + '</tr>';
        }).join('') + '</tbody></table></div>' : '<p class="kecil mute">Belum ada. Pakai untuk orang dengan tarif berbeda dari jabatannya (mis. masa percobaan).</p>') +
        (r.bolehUbah ? '<button class="btn" id="tf_khusus" style="margin-top:8px">' + P.ikon('tambah') + ' Insentif khusus orang</button>' : '');
      $('#tf_t').onchange = function () { uTarifLama.t = this.value; uTarifLama(w); };
      $('#tf_q').oninput = function () {
        var q = this.value.toLowerCase().trim();
        $$('tbody[data-g]', w).forEach(function (tb) { var ada = 0; $$('.tarif-sel', tb).forEach(function (tr) { var ok = !q || tr.dataset.q.indexOf(q) >= 0; tr.style.display = ok ? '' : 'none'; ada += ok; }); tb.style.display = ada ? '' : 'none'; });
      };
      $$('.tarif-sel', w).forEach(function (b) { b.onkeydown = function (e) { if (e.key === 'Enter') b.onclick(); }; b.onclick = function () {
        var c = r.sel.filter(function (x) { return x.divisi_id === b.dataset.d && x.jabatan_id === b.dataset.j; })[0];
        formTarif(r, { divisi_id: b.dataset.d, jabatan_id: b.dataset.j, nominal: c.berlaku || '', riwayat: c.riwayat }, function () { uTarifLama(w); });
      }; });
      var tb = $('#tf_tambah'); if (tb) tb.onclick = function () { formTarif(r, {}, function () { uTarifLama(w); }); };
      var kb = $('#tf_khusus'); if (kb) kb.onclick = function () { formTarif(r, { khusus: true }, function () { uTarifLama(w); }); };
      $$('[data-hk]', w).forEach(function (b) { b.onclick = function () {
        P.konfirmasi('Hapus tarif khusus?', 'Orang ini kembali memakai tarif jabatannya.', 'Hapus', true).then(function (ya) { if (ya) P.api('tarifHapus', { id: b.dataset.hk }).then(function () { P.toast('Dihapus.'); uTarifLama(w); }, P.galat); });
      }; });
    }, function (e) { P.gagalMuat(w, e, function () { uTarifLama(w); }); });
  }

  function formTarif(r, o, selesai) {
    var mulai = senin(A.tglLokal());
    var opsiDiv = '<option value="">Semua divisi</option>' + r.divisi.map(function (d) { return '<option value="' + esc(d.id) + '"' + (d.id === o.divisi_id ? ' selected' : '') + '>' + esc(d.nama) + '</option>'; }).join('');
    var opsiJab = r.jabatan.map(function (j) { return '<option value="' + esc(j.id) + '"' + (j.id === o.jabatan_id ? ' selected' : '') + '>' + esc(j.nama) + '</option>'; }).join('');
    var opsiOrang = r.relawan.map(function (x) { return '<option value="' + esc(x.orang_id) + '" data-j="' + esc(x.jabatan_id || '') + '">' + esc(x.nama) + '</option>'; }).join('');
    var tetap = o.jabatan_id && o.divisi_id !== undefined && !o.khusus;
    var l = P.lembar({ judul: o.khusus ? 'Insentif khusus orang' : tetap ? 'Ubah tarif' : 'Tambah tarif', isi:
      (o.khusus ? '<label class="f"><span class="wajib">Orang</span><select id="tf_o">' + opsiOrang + '</select></label>' : '') +
      '<label class="f"><span class="wajib">Jabatan</span><select id="tf_j"' + (tetap ? ' disabled' : '') + '>' + opsiJab + '</select></label>' +
      (o.khusus ? '' : '<label class="f"><span>Divisi</span><select id="tf_d"' + (tetap ? ' disabled' : '') + '>' + opsiDiv + '</select></label>') +
      '<label class="f"><span class="wajib">Insentif per hari hadir (Rp)</span><input id="tf_n" inputmode="numeric" value="' + esc(o.nominal || '') + '"></label>' +
      A.pilihTanggal('tf_m', mulai, 'Berlaku mulai') +
      '<label class="f"><span>Catatan</span><input id="tf_c" placeholder="Mis. kenaikan Januari 2027"></label>' +
      (o.riwayat && o.riwayat.length ? '<h3>Riwayat</h3>' + A.tabel(['Mulai', 'Insentif'], o.riwayat.map(function (x) { return [P.tglIndo(x.mulai), A.rp(x.nominal)]; }), { rapat: 1 }) : ''),
      tombol: [{ label: 'Batal', klik: function (k) { k.tutup(); } }, { label: 'Simpan', kelas: 'utama', klik: function (k, b) {
        P.sibuk(b, true);
        P.api('tarifSimpan', { jabatan_id: $('#tf_j', k.root).value, divisi_id: o.khusus ? '' : $('#tf_d', k.root).value, orang_id: o.khusus ? $('#tf_o', k.root).value : '',
          nominal: String($('#tf_n', k.root).value).replace(/\D/g, ''), berlaku_mulai: $('#tf_m', k.root).value, catatan: $('#tf_c', k.root).value })
          .then(function () { k.tutup(); P.toast('Insentif tersimpan.'); selesai(); }, function (e) { P.sibuk(b, false); P.galat(e); });
      } }] });
    var so = $('#tf_o', l.root); if (so) { var samakan = function () { var j = so.selectedOptions[0] && so.selectedOptions[0].dataset.j; if (j) $('#tf_j', l.root).value = j; }; so.onchange = samakan; samakan(); }
  }

  // ================= INSENTIF PIC =================
  function uInsentif(w) {
    w.innerHTML = '<div id="in_atas"></div><div id="in_daftar"></div>';
    P.vGenerik($('#in_daftar', w), 'TARIF_INSENTIF', 'Insentif PIC per hari penerimaan yang dikonfirmasi, menurut jenis instansi dan jumlah penerima.');
    if (P.bolehUbah('UPAH')) {
      $('#in_atas', w).innerHTML = '<div class="kartu" style="margin-bottom:12px"><div class="baris antara"><div><b>Jenjang insentif sesuai Juknis</b><div class="kecil mute">Satuan pendidikan Rp20.000–200.000 menurut jumlah siswa; Posyandu Rp60.000–700.000 menurut PM 3B. Hanya menambah yang belum ada.</div></div><button class="btn" id="in_j">Isi jenjang Juknis</button></div></div>';
      $('#in_j', w).onclick = function () {
        var b = this; P.sibuk(b, true);
        P.api('insentifJuknis', {}).then(function (r) { P.toast(r.ditambah ? r.ditambah + ' jenjang ditambahkan.' : 'Semua jenjang sudah ada.'); uInsentif(w); }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
    }
  }

  P.RUTE.upah = vUpah;
  P.alat.bukaSlip = bukaSlip;
  P.alat.terbilang = rupiahKata;
})(window.Portal);
