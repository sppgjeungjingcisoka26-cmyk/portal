/* Portal SPPG — Pengajuan biaya (pengadaan kebutuhan harian: gas, listrik, ATK, APD, kebersihan, dll.).
 * Nomor otomatis, rincian barang, terbilang, rekening tujuan, tanda tangan berjenjang memakai sistem dokumen (PDF berkop + QR).
 * Penanda tangan & urutannya diatur di Dokumen › Template "Pengajuan Biaya" dan Pengaturan › Penanda tangan. */
(function (P) {
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  var ST = { MENUNGGU: ['Menunggu tanda tangan', 'kuning'], DISETUJUI: ['Disetujui', 'hijau'], DITOLAK: ['Ditolak', 'merah'], DIBAYAR: ['Dibayar', 'biru'], BATAL: ['Batal', ''] };
  var saring = 'SEMUA';
  function rp(n) { return A.rp(Math.round(n || 0)); }
  function angkaId(s) { return Number(String(s == null ? '' : s).replace(/\./g, '').replace(',', '.')) || 0; }

  P.vPengajuan = function (w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('pengajuanBiaya', {}).then(function (d) {
      var baris = d.baris.filter(function (x) { return saring === 'SEMUA' || (saring === 'TTD' ? x.perluTtdSaya : x.status === saring); });
      var nTtd = d.baris.filter(function (x) { return x.perluTtdSaya; }).length;
      w.innerHTML = '<div class="kepala-hal"><div><h2 style="margin:0">Pengajuan biaya</h2><p class="mute kecil">Pengadaan kebutuhan harian (gas, air, listrik, Wi-Fi, BBM, APD, label, ATK, BPJS, kebersihan, dll.) dan keperluan lain. Nomor dibuat otomatis; penanda tangan mengikuti template "Pengajuan Biaya". Yang disetujui mengurangi sisa anggaran.</p></div>' +
        (d.bolehAjukan ? '<button class="btn utama" id="pb_baru">' + P.ikon('tambah') + ' Buat pengajuan</button>' : '') + '</div>' +
        '<div class="seg-tab" style="margin:0 0 12px">' + [['SEMUA', 'Semua'], ['TTD', 'Perlu tanda tangan saya' + (nTtd ? ' (' + nTtd + ')' : '')], ['MENUNGGU', 'Menunggu'], ['DISETUJUI', 'Disetujui'], ['DIBAYAR', 'Dibayar'], ['DITOLAK', 'Ditolak']].map(function (t) {
          return '<button class="btn kecil' + (t[0] === saring ? ' utama' : '') + '" data-f="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('') + '</div>' +
        (baris.length ? baris.map(function (x) { var s = ST[x.status] || [x.status, ''];
          return '<div class="kartu pb-item"><div class="baris antara" style="gap:8px;flex-wrap:wrap;align-items:flex-start"><div style="flex:1;min-width:200px"><b>' + esc(x.perihal) + '</b> ' + A.lencana(s[0], s[1]) +
            '<div class="kecil mute">' + esc(['No. ' + x.nomor, P.tglIndo(x.tanggal), x.kategori, x.pemohon].filter(Boolean).join(' · ')) + '</div>' +
            '<div class="pb-ttd">' + x.pihak.map(function (p) { return '<span class="' + (p.status === 'SUDAH' ? 'sudah' : '') + '">' + (p.status === 'SUDAH' ? '✓ ' : '') + esc(p.sebagai) + (p.nama ? ': ' + esc(p.nama) : '') + '</span>'; }).join('') + '</div>' +
            (x.alasan && x.status !== 'DIBAYAR' ? '<div class="kecil" style="color:var(--merah)">' + esc(x.alasan) + '</div>' : '') + (x.dibayar_pada ? '<div class="kecil mute">Dibayar ' + esc(P.tglIndo(x.dibayar_pada)) + '</div>' : '') + '</div>' +
            '<div style="text-align:right"><div class="pb-total">' + rp(x.total) + '</div><div class="baris" style="justify-content:flex-end;flex-wrap:wrap;margin-top:6px">' +
            '<button class="btn kecil" data-lihat="' + esc(x.dokumen_id) + '">' + (x.perluTtdSaya ? 'Lihat & tanda tangani' : 'Dokumen') + '</button>' +
            (x.status === 'MENUNGGU' && (x.perluTtdSaya || d.kelola) ? '<button class="btn kecil bahaya" data-tolak="' + esc(x.id) + '">Tolak</button>' : '') +
            (x.status === 'DISETUJUI' && d.kelola ? '<button class="btn kecil utama" data-bayar="' + esc(x.id) + '">Catat dibayar</button>' : '') +
            (d.bolehAjukan ? '<button class="btn kecil" data-salin="' + esc(x.id) + '">Salin</button>' : '') + '</div></div></div></div>';
        }).join('') : P.kosong(saring === 'SEMUA' ? 'Belum ada pengajuan biaya' : 'Tidak ada pengajuan', d.bolehAjukan ? 'Tekan Buat pengajuan untuk mengajukan pengadaan.' : ''));
      $$('[data-f]', w).forEach(function (b) { b.onclick = function () { saring = b.dataset.f; P.vPengajuan(w); }; });
      var nb = $('#pb_baru', w); if (nb) nb.onclick = function () { formPengajuan(d, null, w); };
      $$('[data-lihat]', w).forEach(function (b) { b.onclick = function () { P.alat.lihatDok(b.dataset.lihat, function () { P.vPengajuan(w); }); }; });
      $$('[data-salin]', w).forEach(function (b) { b.onclick = function () { formPengajuan(d, d.baris.filter(function (x) { return x.id === b.dataset.salin; })[0], w); }; });
      $$('[data-tolak]', w).forEach(function (b) { b.onclick = function () {
        P.lembar({ judul: 'Tolak pengajuan', isi: '<label class="f"><span class="wajib">Alasan</span><textarea id="pb_al"></textarea></label>', tombol: [{ label: 'Batal', klik: function (l) { l.tutup(); } }, { label: 'Tolak', kelas: 'utama bahaya', klik: function (l, t) {
          P.sibuk(t, true); P.api('pengajuanBiaya', { aksi: 'tolak', id: b.dataset.tolak, alasan: $('#pb_al', l.root).value }).then(function () { l.tutup(); P.toast('Pengajuan ditolak.'); P.vPengajuan(w); }, function (e) { P.sibuk(t, false); P.galat(e); });
        } }] });
      }; });
      $$('[data-bayar]', w).forEach(function (b) { b.onclick = function () {
        P.lembar({ judul: 'Catat pembayaran', isi: A.pilihTanggal('pb_tb', A.tglLokal(), 'Tanggal dibayar') + '<label class="f"><span>Tautan bukti transfer (opsional)</span><input id="pb_bk" type="url" placeholder="https://drive.google.com/…"></label>',
          tombol: [{ label: 'Batal', klik: function (l) { l.tutup(); } }, { label: 'Simpan', kelas: 'utama', klik: function (l, t) {
            P.sibuk(t, true); P.api('pengajuanBiaya', { aksi: 'bayar', id: b.dataset.bayar, tanggal: $('#pb_tb', l.root).value, bukti: $('#pb_bk', l.root).value }).then(function () { l.tutup(); P.toast('Pembayaran dicatat.'); P.vPengajuan(w); }, function (e) { P.sibuk(t, false); P.galat(e); });
          } }] });
      }; });
    }, function (e) { P.gagalMuat(w, e, function () { P.vPengajuan(w); }); });
  };

  function formPengajuan(d, asal, w) {
    var item = asal ? asal.item.map(function (i) { return { uraian: i.uraian, jumlah: i.jumlah, satuan: i.satuan, harga: i.harga }; }) : [{ uraian: '', jumlah: 1, satuan: '', harga: '' }];
    var l = P.lembar({ judul: asal ? 'Pengajuan baru (salinan)' : 'Pengajuan biaya baru', isi:
      '<div class="baris" style="gap:8px;flex-wrap:wrap">' + A.pilihTanggal('pf_t', A.tglLokal(), 'Tanggal') +
      '<label class="f" style="flex:2;min-width:200px"><span class="wajib">Perihal / keperluan</span><input id="pf_p" value="' + esc(asal ? asal.perihal : '') + '" placeholder="mis. Pembelian trash bag"></label></div>' +
      '<div class="baris" style="gap:8px;flex-wrap:wrap"><label class="f" style="flex:1"><span>Komponen anggaran</span><select id="pf_k">' + d.komponen.map(function (k) { return '<option value="' + k[0] + '"' + (k[0] === (asal ? asal.komponen : 'operasional') ? ' selected' : '') + '>' + esc(k[1]) + '</option>'; }).join('') + '</select></label>' +
      '<label class="f" style="flex:1"><span>Kategori</span><select id="pf_c"><option value="">—</option>' + d.kategori.map(function (k) { return '<option' + (asal && asal.kategori === k ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select></label></div>' +
      '<h3 style="margin:12px 0 6px">Rincian barang</h3><datalist id="pf_sat">' + d.satuan.map(function (s) { return '<option value="' + esc(s) + '">'; }).join('') + '</datalist><div id="pf_item"></div>' +
      '<button type="button" class="btn kecil" id="pf_tambah">+ Tambah barang</button><div class="pb-jumlah">Total <b id="pf_tot">Rp0</b></div>' +
      '<h3 style="margin:12px 0 6px">Rekening tujuan</h3><div class="baris" style="gap:8px;flex-wrap:wrap">' +
      '<label class="f" style="flex:1;min-width:120px"><span>Bank</span><input id="pf_rb" value="' + esc(asal ? asal.rek_bank : '') + '"></label>' +
      '<label class="f" style="flex:1;min-width:140px"><span>Nomor rekening</span><input id="pf_rn" inputmode="numeric" value="' + esc(asal ? asal.rek_nomor : '') + '"></label>' +
      '<label class="f" style="flex:1;min-width:160px"><span>Atas nama</span><input id="pf_ra" value="' + esc(asal ? asal.rek_nama : '') + '"></label></div>' +
      '<label class="f"><span>Catatan (opsional)</span><textarea id="pf_cat">' + esc(asal ? asal.catatan || '' : '') + '</textarea></label>' +
      '<p class="kecil mute">Alur tanda tangan: ' + esc(String(d.alur || '').split('|').map(function (x) { return x.split(':')[0]; }).join(' → ')) + '. Penanda tangan menerima pemberitahuan setelah pengajuan dibuat.</p>',
      tombol: [{ label: 'Batal', klik: function (x) { x.tutup(); } }, { label: 'Ajukan', kelas: 'utama', klik: function (x, b) {
        baca();
        var data = { tanggal: $('#pf_t', l.root).value, perihal: $('#pf_p', l.root).value, komponen: $('#pf_k', l.root).value, kategori: $('#pf_c', l.root).value,
          item: item.filter(function (i) { return String(i.uraian).trim(); }).map(function (i) { return { uraian: i.uraian, jumlah: angkaId(i.jumlah), satuan: i.satuan, harga: angkaId(i.harga) }; }),
          rek_bank: $('#pf_rb', l.root).value, rek_nomor: $('#pf_rn', l.root).value, rek_nama: $('#pf_ra', l.root).value, catatan: $('#pf_cat', l.root).value };
        P.sibuk(b, true);
        P.api('pengajuanBiaya', { aksi: 'buat', data: data }).then(function (r) { x.tutup(); P.toast('Pengajuan ' + r.nomor + ' dibuat (' + rp(r.total) + ').'); P.vPengajuan(w); }, function (e) { P.sibuk(b, false); P.galat(e); });
      } }] });
    l.root.querySelector('.lembar').classList.add('lembar-lebar');
    function baca() {
      $$('.pb-baris', l.root).forEach(function (r, i) { item[i] = { uraian: $('[data-u]', r).value, jumlah: $('[data-j]', r).value, satuan: $('[data-s]', r).value, harga: $('[data-h]', r).value }; });
    }
    function hitung() {
      baca();
      var tot = 0;
      $$('.pb-baris', l.root).forEach(function (r, i) { var sub = Math.round(angkaId(item[i].jumlah) * angkaId(item[i].harga)); tot += sub; $('[data-sub]', r).textContent = rp(sub); });
      $('#pf_tot', l.root).textContent = rp(tot);
    }
    function gambar() {
      $('#pf_item', l.root).innerHTML = item.map(function (i, n) {
        return '<div class="pb-baris"><input data-u placeholder="Uraian barang" value="' + esc(i.uraian) + '"><input data-j inputmode="decimal" placeholder="Jml" value="' + esc(i.jumlah) + '">' +
          '<input data-s list="pf_sat" placeholder="Satuan" value="' + esc(i.satuan) + '"><input data-h inputmode="numeric" placeholder="Harga satuan" value="' + esc(i.harga) + '">' +
          '<span data-sub class="pb-sub">Rp0</span><button type="button" class="tombol-ikon" data-hapus="' + n + '" aria-label="Hapus baris">×</button></div>';
      }).join('');
      $$('#pf_item input', l.root).forEach(function (e) { e.oninput = hitung; });
      $$('[data-hapus]', l.root).forEach(function (b) { b.onclick = function () { baca(); item.splice(Number(b.dataset.hapus), 1); if (!item.length) item.push({ uraian: '', jumlah: 1, satuan: '', harga: '' }); gambar(); }; });
      hitung();
    }
    $('#pf_tambah', l.root).onclick = function () { baca(); item.push({ uraian: '', jumlah: 1, satuan: '', harga: '' }); gambar(); var u = $$('[data-u]', l.root); u[u.length - 1].focus(); };
    gambar();
  }

  // Rute untuk peran tanpa menu Insentif (mis. Asisten Lapangan, Petugas Gudang, penanda tangan dari luar keuangan).
  P.RUTE.pengajuan = function (main) { main.innerHTML = '<div id="wadah"></div>'; P.vPengajuan($('#wadah')); };
  // Profil Saya: pintasan bila boleh mengajukan atau ada yang perlu ditandatangani.
  P.SAYA.push(function (main) {
    P.api('pengajuanBiaya', {}).then(function (d) {
      var ttd = d.baris.filter(function (x) { return x.perluTtdSaya; }).length;
      if (!d.bolehAjukan && !ttd) return;
      var k = document.createElement('div'); k.className = 'kartu'; k.style.marginTop = '14px'; k.id = 'saya_pengajuan';
      k.innerHTML = '<h2>' + esc(P.t ? P.t('Pengajuan biaya') : 'Pengajuan biaya') + '</h2><p class="kecil mute">' + (ttd ? '<b>' + ttd + ' pengajuan menunggu tanda tangan Anda.</b> ' : '') + 'Ajukan pengadaan kebutuhan harian dan pantau persetujuannya.</p><a class="btn' + (ttd ? ' utama' : '') + '" href="#/pengajuan">Buka pengajuan biaya</a>';
      main.appendChild(k);
    }, function () {});
  });
})(window.Portal);
