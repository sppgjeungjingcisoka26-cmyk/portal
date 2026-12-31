/* Portal SPPG — Penerima Manfaat (porsi, BNBA, penerimaan PIC), Dokumen & tanda tangan digital, Informasi, halaman publik, impor data lama. */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;

  // ================= PENERIMA MANFAAT =================
  function vPenerima(main, sub) {
    var h = P.hak('PENERIMA'), pic = h.cakupan === 'INSTANSI';
    var tabs = pic ? [['penerimaan', 'Konfirmasi penerimaan'], ['bnba', 'Pendataan'], ['alergi', 'Alergi'], ['tahunajaran', 'Pendataan ulang'], ['porsi', 'Porsi'], ['libur', 'Libur & kegiatan'], ['ortu', 'Menu untuk orang tua']] :
      [['instansi', 'SPS & instansi'], ['porsi', 'Porsi'], ['bnba', 'Pendataan'], ['alergi', 'Alergi'], ['tahunajaran', 'Pendataan ulang'], ['distribusi', 'Distribusi'], ['penerimaan', 'Penerimaan'], ['libur', 'Libur instansi']];
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : tabs[0][0];
    main.innerHTML = P.tabHtml(tabs, sub, 'penerima') + '<div id="wadah"></div>';
    P.pasangTab(main);
    var w = $('#wadah');
    if (sub === 'libur') return A.vLiburInstansi(w);
    if (sub === 'ortu') return A.vMenuOrtu(w);
    if (sub === 'alergi') return P.RUTE.alergi(w);
    if (sub === 'tahunajaran') return P.RUTE.tahunajaran(w);
    ({ instansi: pInstansi, porsi: pPorsi, bnba: pBnba, distribusi: pDistribusi, penerimaan: pic ? pPenerimaanPic : pPenerimaanSemua })[sub](w);
  }

  // ---------- SPS & instansi (1.36): instansi dan jumlah penerima mengacu pada SPS aktif dari BGN ----------
  function ribuan(n) { return Number(n || 0).toLocaleString('id-ID'); }
  function pInstansi(w) {
    w.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
    P.api('sps', {}).then(function (r) {
      var s = r.aktif, ubah = r.bolehUbah;
      var lebih = r.kpm.filter(function (k) { return k.instansi_id && k.acuan > k.total_pm; });
      var tanpa = r.kpm.filter(function (k) { return !k.instansi_id || k.status_instansi !== 'AKTIF'; });
      var jmlS = r.kpm.filter(function (k) { return k.jenis === 'SATDIK'; }), jmlP = r.kpm.filter(function (k) { return k.jenis === 'POSYANDU'; });
      var jumlah = function (a) { return a.reduce(function (t, k) { return t + k.total_pm; }, 0); };
      var kepala = s ?
        '<div class="kartu sps-kartu"><div class="sps-atas"><span class="lencana hijau">SPS berlaku</span><span class="kecil mute">' + esc(P.tglIndo(s.tanggal)) + '</span></div>' +
          '<h2 class="sps-nama">' + esc(s.nama) + '</h2><p class="kecil mute sps-nomor">Nomor ' + esc(s.nomor) + (s.berlaku_mulai && s.berlaku_mulai !== s.tanggal ? ' · berlaku ' + esc(P.tglIndo(s.berlaku_mulai)) : '') + '</p>' +
          '<div class="sps-angka"><div><b>' + ribuan(s.total_pm) + '</b><span>penerima manfaat</span></div><div><b>' + jmlS.length + '</b><span>sekolah · ' + ribuan(jumlah(jmlS)) + ' PM</span></div><div><b>' + jmlP.length + '</b><span>Posyandu (3B) · ' + ribuan(jumlah(jmlP)) + ' PM</span></div></div>' +
          '<div class="ly-aksi">' + (ubah ? '<label class="btn utama"><input type="file" id="sps_f" accept="application/pdf,.pdf" hidden>' + 'Unggah SPS</label>' : '') +
            (s.berkas ? '<button class="btn" id="sps_pdf">' + P.ikon('dokumen') + ' Lihat surat</button>' : '') +
            '<button class="btn" id="sps_riw">Riwayat SPS (' + r.sps.length + ')</button></div>' +
          (s.catatan.length ? '<details class="sps-pokok"><summary>Pokok isi surat yang wajib diikuti</summary><ul>' + s.catatan.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></details>' : '') +
        '</div>' :
        '<div class="kartu sps-kartu kosong-sps"><h2 class="sps-nama">Belum ada SPS</h2><p class="kecil mute">Surat Penetapan KPM Sementara (SPS) dari BGN menetapkan instansi yang dilayani dan jumlah penerima manfaatnya. Unggah PDF suratnya: Portal membaca nomor, tanggal, dan lampiran KPM, lalu menjadikannya acuan instansi, pendataan, dan porsi.</p>' +
          (ubah ? '<div class="ly-aksi"><label class="btn utama"><input type="file" id="sps_f" accept="application/pdf,.pdf" hidden>' + 'Unggah SPS (PDF)</label><button class="btn" id="sps_manual">Isi manual</button></div>' : '') + '</div>';
      var peringatan = '';
      if (s && (lebih.length || r.luar.length || tanpa.length)) {
        var butir = lebih.map(function (k) { return '<li><b>' + esc(k.instansi) + '</b> acuan ' + ribuan(k.acuan) + ' &gt; SPS ' + ribuan(k.total_pm) + ' <span class="lencana merah">+' + ribuan(k.acuan - k.total_pm) + '</span></li>'; })
          .concat(tanpa.map(function (k) { return '<li><b>' + esc(k.nama_kpm) + '</b> ' + (k.instansi_id ? 'instansinya nonaktif' : 'belum dipasangkan ke instansi') + '</li>'; }))
          .concat(r.luar.map(function (x) { return '<li><b>' + esc(x.nama) + '</b> aktif tapi tidak ada di SPS</li>'; }));
        peringatan = '<details class="kartu sps-peringatan"' + (butir.length <= 3 ? ' open' : '') + '><summary><b>Perlu dicek (' + butir.length + ')</b>' + (lebih.length ? '<span class="kecil"> · ' + lebih.length + ' acuan porsi melebihi SPS</span>' : '') + '</summary>' +
          '<ul>' + butir.join('') + '</ul><p class="kecil mute">SPS melarang melayani KPM di luar lampiran atau melebihi jumlah yang ditetapkan. Sesuaikan acuan porsi di Pendataan (Jadikan acuan porsi) atau ketuk instansinya.</p></details>';
      }
      var daftar = s ? '<div class="ly-judul"><b>KPM menurut ' + esc(s.nama) + '</b><span class="kecil mute">Ketuk untuk melengkapi data instansi</span></div>' +
        [['SATDIK', 'Satuan pendidikan'], ['POSYANDU', 'Posyandu (ibu hamil, ibu menyusui, balita)']].map(function (g) {
          var b = r.kpm.filter(function (k) { return k.jenis === g[0]; });
          if (!b.length) return '';
          return '<p class="ly-grup">' + esc(g[1]) + '</p>' + b.map(function (k) {
            var lb = k.acuan > k.total_pm, bn = k.bnba;
            return '<button class="ly-ins' + (lb ? ' lebih' : '') + '" data-ins="' + esc(k.instansi_id) + '">' +
              '<span class="ly-ins-nama"><b>' + esc(k.instansi || k.nama_kpm) + '</b><span class="kecil mute">' + esc([k.no_identitas, k.alamat].filter(Boolean).join(' · ') || '—') + '</span></span>' +
              '<span class="ly-ins-angka"><b>' + ribuan(k.total_pm) + '</b><span>SPS</span></span>' +
              '<span class="ly-ins-info"><span>Acuan porsi <b>' + k.acuan_kecil + '/' + k.acuan_besar + '</b>' + (lb ? ' <span class="lencana merah">+' + ribuan(k.acuan - k.total_pm) + '</span>' : '') + '</span>' +
                '<span>BNBA <b>' + ribuan(bn) + '</b> / ' + ribuan(k.total_pm) + (bn > k.total_pm ? ' <span class="lencana merah">lebih</span>' : bn >= k.total_pm ? ' <span class="lencana hijau">lengkap</span>' : '') + '</span></span></button>';
          }).join('');
        }).join('') : '';
      w.innerHTML = kepala + peringatan + daftar +
        '<details class="kartu ly-lanjut" id="sps_kelola"' + (s ? '' : ' open') + '><summary><b>Kelola data instansi</b><span class="kecil mute">Tambah, ubah alamat, jam terima, titik lokasi, status</span></summary><div id="pi_g"></div>' +
        (ubah ? '<details class="ly-lain"><summary class="kecil">Pindahkan data instansi lama dari Excel</summary><p class="kecil mute">Kolom <code>nama</code> (wajib), <code>npsn</code>, <code>alamat</code>, <code>desa</code>, <code>kecamatan</code>, <code>acuan_kecil</code>, <code>acuan_besar</code>, <code>jam_terima</code>.</p>' +
          '<div class="baris"><input type="file" id="pi_f" accept=".xlsx,.xls,.csv"><button class="btn" id="pi_ok">Impor</button></div></details>' : '') + '</details>';
      var kelola = $('#sps_kelola', w), dimuat = false;
      var muatKelola = function (buka) { if (!dimuat) { dimuat = true; P.vGenerik($('#pi_g'), 'INSTANSI', 'Acuan porsi kecil/besar dipakai setiap hari operasional. PIC diatur di Orang › PIC.', buka ? { buka: buka } : undefined); } };
      if (kelola.open) muatKelola(); kelola.addEventListener('toggle', function () { if (kelola.open) muatKelola(); });
      $$('[data-ins]', w).forEach(function (b) { b.onclick = function () {
        if (!b.dataset.ins) return P.toast('KPM ini belum dipasangkan ke instansi. Unggah ulang SPS atau tambah instansinya di Kelola data instansi.', true);
        kelola.open = true; dimuat = false; muatKelola(b.dataset.ins); kelola.scrollIntoView({ behavior: 'smooth' });
      }; });
      var f = $('#sps_f', w); if (f) f.onchange = function () { var file = f.files[0]; f.value = ''; if (file) unggahSps(file, function () { pInstansi(w); }); };
      var mn = $('#sps_manual', w); if (mn) mn.onclick = function () { periksaSps({ nama: '', nomor: '', tanggal: A.tglLokal(), hal: '', catatan: [], kpm: [] }, null, function () { pInstansi(w); }); };
      var pdf = $('#sps_pdf', w); if (pdf) pdf.onclick = function () { P.sibuk(pdf, true); P.api('sps', { aksi: 'berkas', id: s.id }).then(function (b) { P.sibuk(pdf, false); A.unduhBase64(b.nama, b.mime, b.data); }, function (e) { P.sibuk(pdf, false); P.galat(e); }); };
      var rw = $('#sps_riw', w); if (rw) rw.onclick = function () { riwayatSps(r, function () { pInstansi(w); }); };
      var ok = $('#pi_ok', w); if (ok) ok.onclick = function () {
        var fl = $('#pi_f').files[0]; if (!fl) return P.toast('Pilih berkas Excel.', true);
        P.sibuk(ok, true);
        A.bacaExcel(fl).then(function (baris) { return P.api('imporInstansi', { baris: baris }); }).then(function (x) {
          P.sibuk(ok, false); P.toast(x.baru + ' instansi baru, ' + x.diperbarui + ' diperbarui' + (x.galat.length ? ', ' + x.galat.length + ' baris bermasalah' : '') + '.'); pInstansi(w);
        }, function (e) { P.sibuk(ok, false); P.galat(e); });
      };
    }, function (e) { P.gagalMuat(w, e, function () { pInstansi(w); }); });
  }
  function riwayatSps(r, segar) {
    var l = P.lembar({ judul: 'Riwayat SPS', isi: r.sps.length ? r.sps.map(function (s) {
      return '<div class="item sps-riw"><span class="t"><b>' + esc(s.nama) + '</b><span>' + esc(s.nomor) + ' · ' + esc(P.tglIndo(s.tanggal)) + ' · ' + s.jumlah + ' KPM · ' + ribuan(s.total_pm) + ' PM</span></span>' +
        (s.status === 'AKTIF' ? A.lencana('Berlaku', 'hijau') : A.lencana('Diganti', '')) +
        '<span class="baris">' + (s.berkas ? '<button class="btn kecil" data-pdf="' + esc(s.id) + '">PDF</button>' : '') +
        (r.bolehUbah && s.status !== 'AKTIF' ? '<button class="btn kecil" data-akt="' + esc(s.id) + '">Jadikan acuan</button><button class="btn kecil bahaya" data-hps="' + esc(s.id) + '">Hapus</button>' : '') + '</span></div>';
    }).join('') : '<p class="mute">Belum ada SPS.</p>', tombol: [{ label: 'Tutup', klik: function (x) { x.tutup(); } }] });
    $$('[data-pdf]', l.root).forEach(function (b) { b.onclick = function () { P.api('sps', { aksi: 'berkas', id: b.dataset.pdf }).then(function (x) { A.unduhBase64(x.nama, x.mime, x.data); }, P.galat); }; });
    $$('[data-akt]', l.root).forEach(function (b) { b.onclick = function () { P.sibuk(b, true); P.api('sps', { aksi: 'aktifkan', id: b.dataset.akt }).then(function () { l.tutup(); P.toast('SPS dijadikan acuan.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); }); }; });
    $$('[data-hps]', l.root).forEach(function (b) { b.onclick = function () {
      P.konfirmasi('Hapus SPS ini?', 'Catatan SPS dan daftar KPM-nya dipindah ke arsip terhapus. Instansi tidak berubah.', 'Hapus').then(function (y) {
        if (y) P.api('sps', { aksi: 'hapus', id: b.dataset.hps }).then(function () { l.tutup(); P.toast('SPS dihapus.'); segar(); }, P.galat);
      });
    }; });
  }
  function muatPdfjs() {
    return A.muatSkrip('lib/pdf.min.js?v=3.11.174').then(function () {
      var lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js?v=3.11.174'; return lib;
    });
  }
  function unggahSps(file, segar) {
    if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) return P.toast('Pilih berkas PDF surat SPS.', true);
    if (file.size > 5 * 1048576) return P.toast('Berkas terlalu besar (maks 5 MB).', true);
    P.toast('Membaca surat…');
    var berkas;
    A.bacaBerkas(file, { mb: 5 }).then(function (b) {
      berkas = b;
      return muatPdfjs();
    }).then(function (lib) {
      var bin = atob(berkas.data), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      return bacaSpsPdf(lib, u);
    }).then(function (surat) {
      if (!surat.kpm.length) P.toast('Lampiran KPM tidak terbaca otomatis. Periksa dan isi daftarnya di bawah.', true);
      periksaSps(surat, berkas, segar);
    }, function (e) { P.galat(e && e.pesan ? e : { pesan: 'Surat tidak terbaca: ' + ((e && e.message) || 'PDF rusak atau berupa gambar hasil pindai.') }); });
  }
  /** Lembar pemeriksaan sebelum SPS disimpan: Admin bisa membetulkan hasil baca dan memasangkan KPM ke instansi. */
  function periksaSps(surat, berkas, segar) {
    var kpm = surat.kpm.map(function (k) { return Object.assign({}, k); });
    var pra = null;
    var l = P.lembar({ judul: 'Periksa SPS sebelum disimpan', lebar: true, isi: '<div id="ps_isi"><div class="kerangka"></div></div>', tombol: [
      { label: 'Batal', klik: function (x) { x.tutup(); } },
      { label: 'Simpan & jadikan acuan', kelas: 'utama', klik: function (x, b) {
        baca();
        var kirim = { nama: $('#ps_nama', x.root).value.trim(), nomor: $('#ps_nomor', x.root).value.trim(), tanggal: $('#ps_tgl', x.root).value, berlaku_mulai: $('#ps_mulai', x.root).value,
          hal: surat.hal, catatan: surat.catatan || [], kpm: kpm };
        if (!kirim.nama) return P.toast('Isi nama SPS (mis. SPS 3 Revisi).', true);
        if (!kirim.nomor) return P.toast('Isi nomor surat.', true);
        var pasang = $$('[data-pas]', x.root).map(function (s) { return { i: Number(s.dataset.pas), instansi_id: s.value }; });
        var non = $$('[data-non]', x.root).filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
        P.sibuk(b, true);
        P.api('sps', { aksi: 'simpan', surat: kirim, pasang: pasang, nonaktif: non, berkas: berkas ? { nama: berkas.nama, data: berkas.data } : null }).then(function (h) {
          x.tutup();
          P.toast(kirim.nama + (h.aktif ? '' : ' (riwayat)') + ' tersimpan: ' + h.kpm + ' KPM, ' + ribuan(h.total) + ' PM' + (h.baru ? ', ' + h.baru + ' instansi baru' : '') + (h.nonaktif ? ', ' + h.nonaktif + ' instansi dinonaktifkan' : '') + '.');
          segar();
        }, function (e) { P.sibuk(b, false); P.galat(e); });
      } }] });
    function baca() {
      $$('[data-kb]', l.root).forEach(function (tr) {
        var i = Number(tr.dataset.kb), k = kpm[i]; if (!k) return;
        k.nama = $('[data-f=nama]', tr).value.trim(); k.total_pm = Number($('[data-f=total]', tr).value) || 0; k.jenis = $('[data-f=jenis]', tr).value;
      });
      kpm = kpm.filter(function (k) { return k.nama; });
    }
    function gambar() {
      var tot = kpm.reduce(function (a, k) { return a + (Number(k.total_pm) || 0); }, 0);
      var pilihan = function (i) {
        var p = pra && pra.kpm[i] || {}, nb = p.nama_baru || String(kpm[i].nama || '').toUpperCase();
        return '<select data-pas="' + i + '"><option value="">— tidak dipasangkan —</option><option value="BARU"' + (pra && !p.instansi_id ? ' selected' : '') + '>+ Instansi baru: ' + esc(nb) + '</option>' +
          (pra ? pra.instansi : []).map(function (x) { return '<option value="' + esc(x.id) + '"' + (p.instansi_id === x.id ? ' selected' : '') + '>' + esc(x.nama) + (x.status !== 'AKTIF' ? ' (nonaktif)' : '') + '</option>'; }).join('') + '</select>';
      };
      $('#ps_isi', l.root).innerHTML =
        (pra && pra.riwayat ? '<p class="sps-peringatan kecil">Surat ini lebih lama dari <b>' + esc(pra.riwayat.nama) + '</b> yang sedang berlaku, jadi disimpan sebagai <b>riwayat</b> saja: instansi dan acuan tidak diubah.</p>' : '') +
        (pra && pra.ada ? '<p class="sps-peringatan kecil">Nomor surat ini sudah tersimpan sebagai <b>' + esc(pra.ada.nama) + '</b>. Simpan akan ditolak; periksa nomornya.</p>' : '') +
        '<div class="grid2"><label class="f"><span>Nama SPS</span><input id="ps_nama" value="' + esc(surat.nama || '') + '" placeholder="mis. SPS 3 Revisi"></label>' +
        '<label class="f"><span>Nomor surat</span><input id="ps_nomor" value="' + esc(surat.nomor || '') + '"></label>' +
        '<label class="f"><span>Tanggal surat</span><input type="date" id="ps_tgl" value="' + esc(surat.tanggal || '') + '"></label>' +
        '<label class="f"><span>Berlaku mulai</span><input type="date" id="ps_mulai" value="' + esc(surat.berlaku_mulai || surat.tanggal || '') + '"></label></div>' +
        (surat.hal ? '<p class="kecil mute">Perihal: ' + esc(surat.hal) + '</p>' : '') +
        '<p class="ly-grup">Daftar KPM (' + kpm.length + ') · total <b>' + ribuan(tot) + '</b> PM</p>' +
        '<div class="ps-daftar">' + kpm.map(function (k, i) {
          var p = pra && pra.kpm[i];
          return '<div class="ps-baris" data-kb="' + i + '"><div class="ps-baris-atas"><input data-f="nama" value="' + esc(k.nama) + '" aria-label="Nama KPM"><input data-f="total" inputmode="numeric" value="' + (k.total_pm || 0) + '" aria-label="Jumlah PM">' +
            '<select data-f="jenis" aria-label="Jenis"><option value="SATDIK"' + (k.jenis !== 'POSYANDU' ? ' selected' : '') + '>Sekolah</option><option value="POSYANDU"' + (k.jenis === 'POSYANDU' ? ' selected' : '') + '>Posyandu</option></select>' +
            '<button class="btn kecil" data-del="' + i + '" aria-label="Hapus baris">✕</button></div>' +
            '<div class="ps-baris-bawah"><span class="kecil mute">' + esc([k.no_identitas, k.alamat].filter(Boolean).join(' · ')) + '</span>' + pilihan(i) +
            (p && p.isi.length ? '<span class="kecil">Akan melengkapi: ' + esc(p.isi.join(', ')) + '</span>' : '') + '</div></div>';
        }).join('') + '</div><button class="btn kecil" id="ps_tambah">+ Tambah baris</button>' +
        (pra && pra.luar.length ? '<div class="sps-peringatan"><b>Instansi aktif yang tidak ada di SPS ini</b><p class="kecil">SPS melarang melayani KPM di luar lampiran. Centang untuk dinonaktifkan (data dan riwayatnya tetap tersimpan).</p>' +
          pra.luar.map(function (x) { return '<label class="item centang"><input type="checkbox" data-non value="' + esc(x.id) + '" checked> ' + esc(x.nama) + '</label>'; }).join('') + '</div>' : '') +
        ((surat.catatan || []).length ? '<details class="sps-pokok" open><summary>Pokok isi surat</summary><ul>' + surat.catatan.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></details>' : '') +
        '<p class="kecil mute">Jumlah per KPM dipakai sebagai batas: Portal memberi tanda bila acuan porsi, BNBA, atau porsi harian melebihi SPS.</p>';
      $$('[data-del]', l.root).forEach(function (b) { b.onclick = function () { baca(); kpm.splice(Number(b.dataset.del), 1); periksa(); }; });
      $('#ps_tambah', l.root).onclick = function () { baca(); kpm.push({ jenis: 'SATDIK', nama: '', total_pm: 0, no_identitas: '', kecamatan: '', kelurahan: '', alamat: '' }); gambar(); };
      $$('[data-f=nama]', l.root).forEach(function (i) { i.onchange = function () { baca(); periksa(); }; });
    }
    function periksa() {
      if (!kpm.length) { pra = null; return gambar(); }
      P.api('sps', { aksi: 'pratinjau', surat: { nomor: ($('#ps_nomor', l.root) || {}).value || surat.nomor, tanggal: ($('#ps_tgl', l.root) || {}).value || surat.tanggal, kpm: kpm } }).then(function (h) { pra = h; gambar(); }, function () { pra = null; gambar(); });
    }
    periksa();
  }

  /* Pembaca Surat Penetapan KPM Sementara (SPS) dari PDF — dipakai di Portal (m-layanan) dan diuji di Node. */
  function bacaSpsHalaman(halaman) {
    // halaman: [{ teks: [{s, x, y, w}], tinggi }]
    function baris(items) {
      var b = [];
      items.slice().sort(function (a, c) { return c.y - a.y || a.x - c.x; }).forEach(function (it) {
        var g = b.filter(function (r) { return Math.abs(r.y - it.y) < 3; })[0];
        if (g) g.it.push(it); else b.push({ y: it.y, it: [it] });
      });
      b.forEach(function (r) { r.it.sort(function (a, c) { return a.x - c.x; }); r.s = r.it.map(function (i) { return i.s; }).join(' ').replace(/\s+/g, ' ').trim(); });
      return b;
    }
    var semua = halaman.map(function (h) { return baris(h.teks.filter(function (t) { return t.s.trim(); })); });
    var teks1 = semua[0].map(function (r) { return r.s; });
    var gab = teks1.join('\n');
    var hasil = { nomor: '', tanggal: '', hal: '', nama: '', urutan: 0, revisi: false, kpm: [], catatan: [] };
    var m = gab.match(/Nomor\s*:\s*(\S+)/); if (m) hasil.nomor = m[1];
    var BLN = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
    var mt = gab.match(/(\d{1,2})\s+(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+(\d{4})/i);
    if (mt) hasil.tanggal = mt[3] + '-' + ('0' + (BLN.indexOf(mt[2].toLowerCase()) + 1)).slice(-2) + '-' + ('0' + mt[1]).slice(-2);
    var iHal = teks1.findIndex(function (s) { return /^Hal\s*:/.test(s); });
    if (iHal >= 0) {
      var hal = [teks1[iHal].replace(/^Hal\s*:\s*/, '')];
      for (var i = iHal + 1; i < teks1.length && !/^Yth/.test(teks1[i]); i++) hal.push(teks1[i]);
      hasil.hal = hal.join(' ').replace(/\s+/g, ' ').trim();
    }
    var mn = hasil.hal.match(/Sementara\s*(?:\(SPS\)\s*)?(\d+)(\s+Revisi)?/i);
    if (mn) { hasil.urutan = Number(mn[1]); hasil.revisi = !!mn[2]; hasil.nama = 'SPS ' + mn[1] + (mn[2] ? ' Revisi' : ''); }
  var semuaTeks = semua.slice(0, 3).map(function (h) { return h.map(function (r) { return r.s; }).join(' '); }).join(' ');
  var mb = semuaTeks.match(/berlaku mulai tanggal\s+(\d{1,2})\s+(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+(\d{4})/i);
  if (mb) hasil.berlaku_mulai = mb[3] + '-' + ('0' + (BLN.indexOf(mb[2].toLowerCase()) + 1)).slice(-2) + '-' + ('0' + mb[1]).slice(-2);
    // Pokok isi surat yang perlu diingat (aturan, tanggal berlaku).
    var badan = semua.slice(0, 3).map(function (h) { return h.map(function (r) { return r.s; }).join(' '); }).join(' ');
    if (/tidak melayani KPM di luar/i.test(badan)) hasil.catatan.push('Tidak melayani KPM di luar lampiran, termasuk jumlah PM melebihi yang ditetapkan.');
    if (/menggantikan/i.test(badan)) hasil.catatan.push('Menggantikan SPS sebelumnya; sejak terbit seluruh pelaksanaan mengacu pada surat ini.');
    if (/validasi dari lurah|validasi lurah/i.test(badan)) hasil.catatan.push('BNBA 3B wajib diinput lengkap di SIPGN dengan validasi lurah/kepala desa.');
    if (/LPDH/.test(badan)) hasil.catatan.push('LPDH disampaikan tertib lewat erp-sipgn.bgn.go.id; top up ditangguhkan bila belum lengkap.');
    if (/Dapodik/i.test(badan)) hasil.catatan.push('Data satuan pendidikan dicocokkan dengan Dapodik/EMIS (NPSN/NSM, nama, alamat, jumlah PM riil).');
    if (/tidak dilayani oleh SPPG lain/i.test(badan)) hasil.catatan.push('KPM tidak boleh dilayani SPPG lain; kendala dilaporkan ke KPPG atau saluran_sppg@bgn.go.id.');

    semua.forEach(function (rb) {
      var iJudul = rb.findIndex(function (r) { return /^ALOKASI KELOMPOK PENERIMA MANFAAT/i.test(r.s); });
      if (iJudul < 0) return;
      var judul = rb[iJudul].s + ' ' + ((rb[iJudul + 1] || {}).s || '');
      var jenis = /3B|IBU HAMIL/i.test(judul) ? 'POSYANDU' : 'SATDIK';
      var semuaIt = []; rb.forEach(function (r) { r.it.forEach(function (it) { semuaIt.push(it); }); });
      function kepala(re) { return semuaIt.filter(function (it) { return re.test(it.s.trim()); }).sort(function (a, c) { return c.y - a.y; })[0]; }
      var hKec = kepala(/^KECAMATAN$/i), hKel = kepala(/^KELURAHAN$/i), hAl = kepala(/^ALAMAT/i), hTot = kepala(/^TOTAL/i), hNo = kepala(/^NO$/i);
      var hNama = semuaIt.filter(function (it) { return /^NAMA/i.test(it.s.trim()) && it.x < (hKec ? hKec.x : 1e9); }).sort(function (a, c) { return a.x - c.x; })[0];
      var hId = semuaIt.filter(function (it) { return /^(NPSN|NOMOR|IDENTITAS)/i.test(it.s.trim()) && it.x < (hNama ? hNama.x : 0); }).sort(function (a, c) { return a.x - c.x; })[0];
      if (!hKec || !hAl || !hTot || !hNo) return;
      var atasTabel = Math.min.apply(null, semuaIt.filter(function (it) { return /^(MANFAAT|SEKOLAH|IDENTITAS|SATUAN PENDIDIKAN|PENERIMA)$/i.test(it.s.trim()) || it === hTot || it === hKec; }).map(function (it) { return it.y; }));
      var bawahTabel = Math.max.apply(null, [-1].concat(rb.filter(function (r) { return r.y < atasTabel && /^(JUMLAH|\*|Deputi)/i.test(r.s); }).map(function (r) { return r.y; })));
      var isi = semuaIt.filter(function (it) { return it.y < atasTabel - 1 && it.y > bawahTabel + 1 && !/^JUMLAH$/i.test(it.s.trim()); });
      var batasNo = (hId || hNama).x - 8;
      var jangkar = isi.filter(function (it) { return it.x < batasNo && /^\d{1,3}$/.test(it.s.trim()); }).sort(function (a, c) { return c.y - a.y; });
      if (!jangkar.length) return;
      var kolom = [['id', hId ? hId.x - 8 : null], ['nama', hNama.x - 6], ['kec', hKec.x - 6], ['kel', hKel ? hKel.x - 6 : null], ['alamat', hAl.x - 6], ['total', hTot.x - 30]]
        .filter(function (k) { return k[1] !== null; });
      function namaKolom(x) { var n = 'no'; kolom.forEach(function (k) { if (x >= k[1]) n = k[0]; }); return n; }
      var rows = jangkar.map(function (j) { return { y: j.y, no: Number(j.s), it: [] }; });
      isi.forEach(function (it) {
        if (jangkar.indexOf(it) >= 0) return;
        var dekat = rows.slice().sort(function (a, c) { return Math.abs(a.y - it.y) - Math.abs(c.y - it.y); })[0];
        if (Math.abs(dekat.y - it.y) > 26) return;
        dekat.it.push(it);
      });
      rows.forEach(function (r) {
        var k = {};
        r.it.sort(function (a, c) { return c.y - a.y || a.x - c.x; }).forEach(function (it) { var n = namaKolom(it.x); (k[n] = k[n] || []).push(it.s.trim()); });
        var gab2 = function (n) { return (k[n] || []).join(' ').replace(/\s+/g, ' ').replace(/\s*-\s*$/, '-').replace(/-\s+/g, '-').trim(); };
        var tot = (k.total || []).join('').replace(/[^\d]/g, '');
        if (r.it.length === 0 || !tot) return;
        hasil.kpm.push({ no: r.no, jenis: jenis, no_identitas: gab2('id').replace(/\s/g, ''), nama: gab2('nama').replace(/\s+-/g, '-'),
          kecamatan: gab2('kec'), kelurahan: gab2('kel'), alamat: gab2('alamat'), total_pm: Number(tot) });
      });
    });
    hasil.total = hasil.kpm.reduce(function (a, x) { return a + x.total_pm; }, 0);
    return hasil;
  }
  function bacaSpsPdf(pdfjs, data) {
    return pdfjs.getDocument({ data: data, isEvalSupported: false }).promise.then(function (doc) {
      var tugas = [];
      for (var i = 1; i <= doc.numPages; i++) tugas.push(doc.getPage(i).then(function (pg) {
        return pg.getTextContent().then(function (tc) { return { teks: tc.items.map(function (t) { return { s: t.str, x: t.transform[4], y: t.transform[5], w: t.width }; }) }; });
      }));
      return Promise.all(tugas).then(bacaSpsHalaman);
    });
  }

  function pPorsi(w) {
    var mode = pPorsi.m || 'hari';
    w.innerHTML = '<div class="baris" style="margin-bottom:10px"><div class="segmen"><button class="btn kecil' + (mode === 'hari' ? ' utama' : '') + '" data-m="hari">Per hari</button><button class="btn kecil' + (mode === 'minggu' ? ' utama' : '') + '" data-m="minggu">Per minggu</button></div></div><div id="pp_w"></div>';
    $$('[data-m]', w).forEach(function (b) { b.onclick = function () { pPorsi.m = b.dataset.m; pPorsi(w); }; });
    (mode === 'hari' ? pPorsiHari : pPorsiMinggu)($('#pp_w'), w);
  }
  function akhirPekan(t) { var h = A.namaHari(t); return h === 'Sabtu' || h === 'Minggu'; }
  function hariKerja(t, arah) { var x = t; do { x = A.geser(x, arah); } while (akhirPekan(x)); return x; }
  /** Porsi satu hari: lihat dan ubah langsung per instansi (libur sekolah, ujian, kegiatan). */
  function pPorsiHari(w, induk) {
    var t = pPorsi.t || A.tglLokal();
    if (!pPorsi.t && akhirPekan(t)) t = hariKerja(t, 1);
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('porsiData', { dari: t, sampai: t }).then(function (r) {
      var h = r.hari[0] || {}, ubah = r.bolehUbah, ringkas = P.hak('PENERIMA').cakupan === 'INSTANSI' || r.instansi.length <= 3;
      var navHari = '<div class="pp-nav"><button class="btn" id="ph_k" aria-label="Hari sebelumnya">‹</button>' + A.pilihTanggal('ph_t', t) + '<button class="btn" id="ph_n" aria-label="Hari berikutnya">›</button></div>' +
        '<div class="pp-hari"><b>' + esc(A.namaHari(t)) + ', ' + esc(P.tglIndo(t)) + '</b>' + (h.buka ? A.lencana('Hari operasional', 'hijau') : A.lencana('Libur / tidak operasional', 'kuning')) + '</div>';
      if (ringkas) {
        // 1.34: PIC/instansi sedikit → kartu per instansi dengan angka besar, tanpa tabel lebar
        w.innerHTML = '<div class="kartu pp-kepala">' + navHari + '</div>' +
          r.instansi.map(function (x) {
            var p = x.hari[0] || { kecil: 0, besar: 0 }, beda = p.kecil !== x.acuan_kecil || p.besar !== x.acuan_besar;
            var angka = function (kunci, label, nil) { return '<label class="pp-angka"><span>' + label + '</span>' + (ubah ? '<input class="mini-in" data-k="' + kunci + '" inputmode="numeric" value="' + nil + '" aria-label="' + label + ' ' + esc(x.nama) + '">' : '<b>' + nil + '</b>') + '</label>'; };
            return '<div class="kartu pp-ins' + (beda ? ' beda' : '') + '" data-i="' + esc(x.id) + '" data-ak="' + x.acuan_kecil + '" data-ab="' + x.acuan_besar + '" data-k0="' + p.kecil + '" data-b0="' + p.besar + '">' +
              '<div class="pp-ins-atas"><b>' + esc(x.nama) + '</b>' + (beda ? A.lencana('Diubah dari acuan', 'kuning') : '') + '</div>' +
              '<div class="pp-angka2">' + angka('k', 'Porsi kecil', p.kecil) + angka('b', 'Porsi besar', p.besar) + '</div>' +
              '<p class="kecil mute">Acuan: ' + x.acuan_kecil + ' kecil · ' + x.acuan_besar + ' besar' + (p.keterangan ? ' · ' + esc(p.keterangan) : '') + '</p></div>';
          }).join('') +
          (r.instansi.length > 1 ? '<p class="kecil"><b>Total: <span id="ph_tk">' + h.kecil + '</span> kecil · <span id="ph_tb">' + h.besar + '</span> besar</b></p>' : '<span id="ph_tk" hidden></span><span id="ph_tb" hidden></span>') +
          (ubah ? '<div class="kartu"><label class="f"><span>Keterangan perubahan (opsional)</span><input id="ph_ket" placeholder="mis. libur sekolah, ujian, kegiatan"></label><div class="pp-tombol"><button class="btn" id="ph_nol">Libur hari ini (0)</button><button class="btn" id="ph_acuan">Kembali ke acuan</button><button class="btn utama" id="ph_s">Simpan</button></div><p class="kecil mute">Isi 0 dan 0 bila libur. Sabtu dan Minggu dilewati tombol ‹ ›.</p></div>' : '<p class="kecil mute">Sabtu dan Minggu dilewati tombol ‹ ›.</p>');
      } else {
        // 1.36: daftar ringkas per kelompok (sekolah / Posyandu) + batas SPS — tanpa tabel lebar
        var kuotaTot = r.sps ? r.instansi.reduce(function (a, x) { return a + (x.kuota || 0); }, 0) : 0;
        var baris = function (x) {
          var p = x.hari[0] || { kecil: 0, besar: 0 }, beda = p.kecil !== x.acuan_kecil || p.besar !== x.acuan_besar;
          var inp = function (k, nil, lb) { return ubah ? '<input class="mini-in" data-k="' + k + '" inputmode="numeric" value="' + nil + '" aria-label="' + lb + ' ' + esc(x.nama) + '">' : '<b class="pp-nil">' + nil + '</b>'; };
          return '<div class="pp-baris' + (beda ? ' beda' : '') + '" data-i="' + esc(x.id) + '" data-ak="' + x.acuan_kecil + '" data-ab="' + x.acuan_besar + '" data-k0="' + p.kecil + '" data-b0="' + p.besar + '" data-q="' + (x.kuota === null || x.kuota === undefined ? '' : x.kuota) + '">' +
            '<span class="pp-baris-nama"><b>' + esc(x.nama) + '</b><span class="kecil mute">acuan ' + x.acuan_kecil + '/' + x.acuan_besar + (r.sps ? ' · SPS ' + ribuan(x.kuota || 0) : '') + (p.keterangan ? ' · ' + esc(p.keterangan) : '') + '</span><span class="pp-lebih kecil" hidden></span></span>' +
            inp('k', p.kecil, x.jenis === 'POSYANDU' ? 'Balita' : 'Porsi kecil') + inp('b', p.besar, x.jenis === 'POSYANDU' ? 'Ibu hamil/menyusui' : 'Porsi besar') + '</div>';
        };
        var grup = [['SATDIK', 'Satuan pendidikan', 'Kecil', 'Besar'], ['POSYANDU', 'Posyandu', 'Balita', 'Ibu']].map(function (g) {
          var b = r.instansi.filter(function (x) { return (x.jenis === 'POSYANDU') === (g[0] === 'POSYANDU'); });
          return b.length ? '<div class="kartu pp-grup"><div class="pp-baris pp-kol"><span class="ly-grup" style="margin:0">' + g[1] + ' (' + b.length + ')</span><span>' + g[2] + '</span><span>' + g[3] + '</span></div>' + b.map(baris).join('') + '</div>' : '';
        }).join('');
        w.innerHTML = '<div class="kartu pp-kepala">' + navHari +
          '<div class="pp-total"><div><b id="ph_tk">' + h.kecil + '</b><span>porsi kecil</span></div><div><b id="ph_tb">' + h.besar + '</b><span>porsi besar</span></div><div><b id="ph_tt">' + ribuan(h.kecil + h.besar) + '</b><span>total' + (r.sps ? ' · ' + esc(r.sps.nama) + ' ' + ribuan(kuotaTot) : '') + '</span></div></div>' +
          '<p class="pp-sps kecil" id="ph_sps" hidden></p></div>' + grup +
          (ubah ? '<div class="kartu pp-simpan"><label class="f"><span>Keterangan perubahan (opsional)</span><input id="ph_ket" placeholder="mis. libur semester, ujian, kegiatan"></label><div class="pp-tombol"><button class="btn" id="ph_nol">Semua libur (0)</button><button class="btn" id="ph_acuan">Kembali ke acuan</button><button class="btn utama" id="ph_s">Simpan</button></div>' +
            '<p class="kecil mute">Isi 0 dan 0 bila instansi libur. Angka sama dengan acuan berarti normal. Sabtu dan Minggu dilewati tombol ‹ ›.</p></div>' : '<p class="kecil mute">Sabtu dan Minggu dilewati tombol ‹ ›.</p>');
        var cekSps = function () {
          var lebihN = 0, tot = 0;
          $$('.pp-baris[data-i]', w).forEach(function (rw) {
            var k = Number(($('[data-k=k]', rw) || {}).value || ($('.pp-nil', rw) || {}).textContent) || 0, bb = Number(($('[data-k=b]', rw) || {}).value || ($$('.pp-nil', rw)[1] || {}).textContent) || 0, q = rw.dataset.q;
            tot += k + bb;
            var ls = $('.pp-lebih', rw), lb = q !== '' && r.sps && k + bb > Number(q);
            rw.classList.toggle('lebih', !!lb); ls.hidden = !lb; if (lb) { ls.textContent = 'Melebihi SPS ' + (k + bb - Number(q)) + ' porsi'; lebihN++; }
          });
          var e = $('#ph_sps', w); if (!r.sps) return;
          var lebihTot = tot - kuotaTot;
          e.hidden = !(lebihN || lebihTot > 0);
          e.innerHTML = '⚠ ' + (lebihTot > 0 ? 'Total ' + ribuan(tot) + ' melebihi ' + esc(r.sps.nama) + ' (' + ribuan(kuotaTot) + ') sebanyak ' + ribuan(lebihTot) + ' porsi. ' : '') + (lebihN ? lebihN + ' instansi melebihi jumlah SPS-nya.' : '');
          var tt = $('#ph_tt', w); if (tt) tt.textContent = ribuan(tot);
        };
        cekSps(); $$('.mini-in', w).forEach(function (i) { i.addEventListener('input', cekSps); });
      }
      $('#ph_k').onclick = function () { pPorsi.t = hariKerja(t, -1); pPorsiHari(w, induk); };
      $('#ph_n').onclick = function () { pPorsi.t = hariKerja(t, 1); pPorsiHari(w, induk); };
      $('#ph_t').onchange = function () { pPorsi.t = this.value; pPorsiHari(w, induk); };
      if (!ubah) return;
      var total = function () { var k = 0, b = 0; $$('[data-i]', w).forEach(function (tr) { k += Number($('[data-k=k]', tr).value) || 0; b += Number($('[data-k=b]', tr).value) || 0; }); $('#ph_tk').textContent = k; $('#ph_tb').textContent = b; var tt = $('#ph_tt'); if (tt) tt.textContent = ribuan(k + b); };
      $$('.mini-in', w).forEach(function (i) { i.oninput = total; });
      $('#ph_nol').onclick = function () { $$('.mini-in', w).forEach(function (i) { i.value = 0; i.dispatchEvent(new Event('input')); }); total(); };
      $('#ph_acuan').onclick = function () { $$('[data-i]', w).forEach(function (tr) { $('[data-k=k]', tr).value = tr.dataset.ak; $('[data-k=b]', tr).value = tr.dataset.ab; $('[data-k=k]', tr).dispatchEvent(new Event('input')); }); total(); };
      $('#ph_s').onclick = function () {
        var b = this, grup = {};
        $$('[data-i]', w).forEach(function (tr) {
          var k = Number($('[data-k=k]', tr).value) || 0, bs = Number($('[data-k=b]', tr).value) || 0;
          if (String(k) === tr.dataset.k0 && String(bs) === tr.dataset.b0) return;
          var kembali = String(k) === tr.dataset.ak && String(bs) === tr.dataset.ab, kunci = kembali ? 'acuan' : k + '|' + bs;
          (grup[kunci] = grup[kunci] || []).push(tr.dataset.i);
        });
        var kunciL = Object.keys(grup);
        if (!kunciL.length) return P.toast('Tidak ada perubahan.');
        P.sibuk(b, true);
        kunciL.reduce(function (pr, kc) {
          return pr.then(function () {
            var kb = kc.split('|');
            return P.api('porsiSimpan', { instansi_ids: grup[kc], dari: t, sampai: t, porsi_kecil: kc === 'acuan' ? 0 : kb[0], porsi_besar: kc === 'acuan' ? 0 : kb[1], keterangan: $('#ph_ket').value, hapus: kc === 'acuan' });
          });
        }, Promise.resolve()).then(function () { P.toast('Porsi ' + P.tglIndo(t) + ' tersimpan.'); pPorsiHari(w, induk); }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
    }, function (e) { P.gagalMuat(w, e, function () { pPorsiHari(w, induk); }); });
  }
  function pPorsiMinggu(w, induk) {
    var dari = pPorsiMinggu.d || A.senin(A.tglLokal()), sampai = A.geser(dari, 6);
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('porsiData', { dari: dari, sampai: sampai }).then(function (r) {
      // Sabtu & Minggu disembunyikan bila tidak operasional.
      var idx = r.hari.map(function (h, i) { return i; }).filter(function (i) { return r.hari[i].buka || !akhirPekan(r.hari[i].tanggal); });
      var hari = idx.map(function (i) { return r.hari[i]; });
      if (P.hak('PENERIMA').cakupan === 'INSTANSI' && r.instansi.length === 1) {
        var x1 = r.instansi[0];
        w.innerHTML = '<div class="kartu pp-kepala"><div class="pp-nav"><button class="btn" id="pp_k" aria-label="Minggu sebelumnya">‹</button><b class="pp-rentang">' + P.tglIndo(dari) + ' – ' + P.tglIndo(sampai) + '</b><button class="btn" id="pp_n" aria-label="Minggu berikutnya">›</button></div>' +
          '<p class="kecil mute" style="margin:6px 0 0">' + esc(x1.nama) + ' · acuan ' + x1.acuan_kecil + ' kecil · ' + x1.acuan_besar + ' besar</p></div>' +
          '<div class="pp-minggu">' + idx.map(function (i) {
            var p = x1.hari[i], hb = r.hari[i].buka, beda = hb && (p.kecil !== x1.acuan_kecil || p.besar !== x1.acuan_besar);
            return '<button type="button" class="pp-hari-baris' + (hb ? '' : ' libur') + (beda ? ' beda' : '') + '" data-hr="' + r.hari[i].tanggal + '"><span><b>' + esc(A.namaHari(r.hari[i].tanggal)) + '</b><span class="kecil mute"> ' + esc(P.tglIndo(r.hari[i].tanggal)) + '</span></span>' +
              '<span>' + (hb ? '<b>' + p.kecil + '</b> kecil · <b>' + p.besar + '</b> besar' : A.lencana('Libur', 'kuning')) + '</span></button>';
          }).join('') + '</div><p class="kecil mute">Ketuk hari untuk mengubah porsinya (mis. libur sekolah, ujian).</p>';
        $('#pp_k').onclick = function () { pPorsiMinggu.d = A.geser(dari, -7); pPorsiMinggu(w, induk); };
        $('#pp_n').onclick = function () { pPorsiMinggu.d = A.geser(dari, 7); pPorsiMinggu(w, induk); };
        $$('[data-hr]', w).forEach(function (b) { b.onclick = function () { pPorsi.t = b.dataset.hr; pPorsi.m = 'hari'; pPorsi(induk); }; });
        return;
      }
      w.innerHTML = '<div class="kepala-hal"><div class="baris" style="gap:6px"><button class="btn kecil" id="pp_k">‹</button><b>' + P.tglIndo(dari) + ' – ' + P.tglIndo(sampai) + '</b><button class="btn kecil" id="pp_n">›</button></div>' +
        (r.bolehUbah ? '<div class="baris"><button class="btn" id="pp_libur">Ubah beberapa hari sekaligus</button><a class="btn" href="#/penerima/bnba">Acuan dari Pendataan</a></div>' : '') + '</div>' +
        '<p class="kecil mute">Porsi = acuan instansi pada hari operasional, kecuali yang diubah (libur sekolah, ujian, dll.). Sabtu/Minggu tidak ditampilkan bila libur. Ketuk nama hari untuk mengubah porsi hari itu.</p>' +
        '<div class="gulir"><table class="mx rapat"><thead><tr><th>Instansi</th>' + hari.map(function (h) { return '<th class="' + (h.buka ? '' : 'mute') + '"><button class="tautan" data-hr="' + h.tanggal + '">' + A.namaHari(h.tanggal).slice(0, 3) + '<br>' + Number(h.tanggal.slice(8)) + '</button></th>'; }).join('') + '</tr></thead><tbody>' +
        r.instansi.map(function (x) {
          return '<tr><td>' + esc(x.nama) + '<br><span class="kecil mute">acuan ' + x.acuan_kecil + '/' + x.acuan_besar + '</span></td>' + idx.map(function (i) {
            var p = x.hari[i], hb = r.hari[i].buka, beda = hb && (p.kecil !== x.acuan_kecil || p.besar !== x.acuan_besar);
            return '<td class="' + (beda ? 'beda' : '') + '">' + (hb ? p.kecil + '/' + p.besar : '–') + '</td>';
          }).join('') + '</tr>';
        }).join('') + '<tr class="sub"><td><b>Total (kecil/besar)</b></td>' + hari.map(function (h) { return '<td><b>' + (h.buka ? h.kecil + '/' + h.besar : 'Libur') + '</b></td>'; }).join('') + '</tr></tbody></table></div>';
      $('#pp_k').onclick = function () { pPorsiMinggu.d = A.geser(dari, -7); pPorsiMinggu(w, induk); };
      $('#pp_n').onclick = function () { pPorsiMinggu.d = A.geser(dari, 7); pPorsiMinggu(w, induk); };
      $$('[data-hr]', w).forEach(function (b) { b.onclick = function () { pPorsi.t = b.dataset.hr; pPorsi.m = 'hari'; pPorsi(induk); }; });
      var lb = $('#pp_libur'); if (lb) lb.onclick = function () {
        P.lembar({ judul: 'Ubah porsi beberapa hari', isi: '<p class="kecil mute">Untuk libur sekolah isi 0 dan 0. Pilih "Kembalikan ke acuan" untuk menghapus perubahan. Untuk satu hari saja, pakai tampilan Per hari.</p>' +
          '<div class="daftar" style="max-height:220px;overflow:auto">' + r.instansi.map(function (x) { return '<label class="item centang"><input type="checkbox" value="' + esc(x.id) + '"><span class="t"><b>' + esc(x.nama) + '</b></span></label>'; }).join('') + '</div>' +
          '<div class="baris">' + A.pilihTanggal('pl_d', dari, 'Dari') + A.pilihTanggal('pl_s', dari, 'Sampai') + '</div>' +
          '<div class="baris"><label class="f" style="flex:1"><span>Porsi kecil</span><input id="pl_k" inputmode="numeric" value="0"></label><label class="f" style="flex:1"><span>Porsi besar</span><input id="pl_b" inputmode="numeric" value="0"></label></div>' +
          '<label class="f"><span>Keterangan</span><input id="pl_ket" placeholder="mis. Libur semester"></label><label class="f centang"><input type="checkbox" id="pl_h"><span>Kembalikan ke acuan</span></label>',
          tombol: [{ label: 'Simpan', kelas: 'utama', klik: function (l, b) {
            var ids = $$('input[type=checkbox][value]:checked', l.root).map(function (c) { return c.value; });
            if (!ids.length) return P.toast('Pilih instansi.', true);
            P.sibuk(b, true);
            P.api('porsiSimpan', { instansi_ids: ids, dari: $('#pl_d', l.root).value, sampai: $('#pl_s', l.root).value, porsi_kecil: $('#pl_k', l.root).value, porsi_besar: $('#pl_b', l.root).value, keterangan: $('#pl_ket', l.root).value, hapus: $('#pl_h', l.root).checked })
              .then(function (x) { l.tutup(); P.toast(x.diubah + ' hari-instansi diperbarui.'); pPorsiMinggu(w, induk); }, function (e) { P.sibuk(b, false); P.galat(e); });
          } }] });
      };
    }, function (e) { P.gagalMuat(w, e, function () { pPorsiMinggu(w, induk); }); });
  }

  // ---------- BNBA ----------
  var KEPALA_SEKOLAH = ['nama_lengkap', 'tanggal_lahir', 'gender', 'nik', 'type', 'identity_code', 'kategori', 'sub_kategori'];
  var KEPALA_POS = KEPALA_SEKOLAH.concat(['hpht', 'nama_anak', 'type_identity_anak', 'identity_code_anak', 'tanggal_lahir_anak', 'nama_ibu', 'type_identity_ibu', 'identity_code_ibu']);
  // Sub-kategori resmi (lembar "subcategory" templat BNBA): [kode, kategori, nama]
  var SUBKAT = {"sekolah": [["ma09-kelas-10", "MA", "Kelas 10"], ["ma09-kelas-11", "MA", "Kelas 11"], ["ma09-kelas-12", "MA", "Kelas 12"], ["mak11-kelas-10", "MAK", "Kelas 10"], ["mak11-kelas-11", "MAK", "Kelas 11"], ["mak11-kelas-12", "MAK", "Kelas 12"], ["mak11-kelas-13", "MAK", "Kelas 13"], ["mi05-kelas-1", "MI", "Kelas 1"], ["mi05-kelas-2", "MI", "Kelas 2"], ["mi05-kelas-3", "MI", "Kelas 3"], ["mi05-kelas-4", "MI", "Kelas 4"], ["mi05-kelas-5", "MI", "Kelas 5"], ["mi05-kelas-6", "MI", "Kelas 6"], ["mts07-kelas-7", "MTS", "Kelas 7"], ["mts07-kelas-8", "MTS", "Kelas 8"], ["mts07-kelas-9", "MTS", "Kelas 9"], ["paud01-siswa", "PAUD", "Pelajar"], ["pes13-santri", "PES", "Santri"], ["PKBM17-siswa", "PKBM", "Pelajar"], ["ra03-siswa", "RA", "Pelajar"], ["sd04-kelas-1", "SD", "Kelas 1"], ["sd04-kelas-2", "SD", "Kelas 2"], ["sd04-kelas-3", "SD", "Kelas 3"], ["sd04-kelas-4", "SD", "Kelas 4"], ["sd04-kelas-5", "SD", "Kelas 5"], ["sd04-kelas-6", "SD", "Kelas 6"], ["sem14-siswa", "SEM", "Pelajar"], ["slb12-siswa", "SLB", "Pelajar"], ["sma08-kelas-10", "SMA", "Kelas 10"], ["sma08-kelas-11", "SMA", "Kelas 11"], ["sma08-kelas-12", "SMA", "Kelas 12"], ["smk10-kelas-10", "SMK", "Kelas 10"], ["smk10-kelas-11", "SMK", "Kelas 11"], ["smk10-kelas-12", "SMK", "Kelas 12"], ["smk10-kelas-13", "SMK", "Kelas 13"], ["smp06-kelas-7", "SMP", "Kelas 7"], ["smp06-kelas-8", "SMP", "Kelas 8"], ["smp06-kelas-9", "SMP", "Kelas 9"], ["tk02-siswa", "TK", "Pelajar"]], "posyandu": [["pos15-ibu-hamil", "POS", "Ibu Hamil"], ["pos15-ibu-menyusui", "POS", "Ibu Menyusui"], ["pos15-balita", "POS", "Balita"]]};
  var KOLOM_POS_EXCEL = { hpht: 11, nama_anak: 12, type_identity_anak: 13, identity_code_anak: 14, tanggal_lahir_anak: 15, nama_ibu: 16, type_identity_ibu: 17, identity_code_ibu: 18 };
  function teksGalat(g) { return esc(typeof g === 'string' ? g : 'Baris ' + g.baris + (g.nama ? ' (' + g.nama + ')' : '') + ': ' + g.pesan); }
  function ddmmyyyy(t) { return /^\d{4}-\d{2}-\d{2}$/.test(t || '') ? t.slice(8, 10) + '/' + t.slice(5, 7) + '/' + t.slice(0, 4) : (t || ''); }

  function pBnba(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('penerimaDaftar', {}).then(function (r) {
      if (!r.instansi.length) { w.innerHTML = P.kosong('Belum ada instansi', 'Tambahkan instansi dulu.'); return; }
      var iid = pBnba.i && r.instansi.some(function (x) { return x.id === pBnba.i; }) ? pBnba.i : (r.instansi.length === 1 ? r.instansi[0].id : '');
      if (!iid) {
        var semuaH = P.hak('PENERIMA').cakupan === 'SEMUA', spkBoleh = semuaH && P.bolehUbah('DOKUMEN');
        var f = pBnba.f || { j: '', q: '' };
        var totJ = r.instansi.reduce(function (a, x) { return a + (x.jumlah || 0); }, 0), totQ = r.sps ? r.instansi.reduce(function (a, x) { return a + (x.kuota || 0); }, 0) : 0;
        var selesai = r.instansi.filter(function (x) { return r.sps ? x.kuota && x.jumlah >= x.kuota : x.jumlah; }).length;
        w.innerHTML = '<div class="kartu pd-kepala"><div><h2 style="margin:0">Pendataan penerima manfaat</h2><p class="kecil mute" style="margin:4px 0 0">Data by name by address (BNBA) per instansi' + (r.sps ? ', dibandingkan dengan jumlah di ' + esc(r.sps.nama) : '') + '.</p></div>' +
          '<div class="pd-stats"><div class="pd-stat"><b>' + ribuan(totJ) + '</b><span>penerima terdata' + (r.sps ? ' dari ' + ribuan(totQ) : '') + '</span></div><div class="pd-stat"><b>' + selesai + '/' + r.instansi.length + '</b><span>instansi ' + (r.sps ? 'lengkap' : 'sudah mengisi') + '</span></div>' +
            '<div class="pd-stat"><b>' + r.instansi.filter(function (x) { return x.terbuka; }).length + '</b><span>pendataan dibuka</span></div></div>' +
          (r.bolehUbah && semuaH ? '<div class="pd-aksi"><button class="btn utama" id="pb_acuan">Jadikan acuan porsi</button><a class="btn" href="#/penerima/tahunajaran">Buka/kunci di Pendataan ulang</a></div>' : '') + '</div>' +
          '<div class="pd-saring"><div class="segmen" id="pb_js"><button class="btn kecil" data-j="">Semua</button><button class="btn kecil" data-j="SATDIK">Sekolah</button><button class="btn kecil" data-j="POSYANDU">Posyandu</button></div>' +
          '<input id="pb_q" type="search" placeholder="Cari instansi…"></div><p class="kecil mute" id="pb_n"></p><div id="pb_d" class="pd-daftar"></div>';
        $('#pb_q').value = f.q;
        var gambarDaftar = function () {
          $$('#pb_js [data-j]', w).forEach(function (b) { b.classList.toggle('utama', b.dataset.j === f.j); });
          var b = r.instansi.filter(function (x) { return (!f.j || x.jenis === f.j) && (!f.q || String(x.nama).toLowerCase().indexOf(f.q.toLowerCase()) >= 0); });
          var jml = b.reduce(function (a, x) { return a + (x.jumlah || 0); }, 0);
          $('#pb_n').textContent = b.length + ' instansi · ' + ribuan(jml) + ' penerima terdata';
          $('#pb_d').innerHTML = b.length ? b.map(function (x) {
            var beda = x.jumlah && (x.kecil !== x.acuan_kecil || x.besar !== x.acuan_besar), q = r.sps ? x.kuota || 0 : 0;
            var pr = q ? Math.min(100, Math.round(x.jumlah / q * 100)) : 0, lebih = q && x.jumlah > q;
            var pos = x.jenis === 'POSYANDU';
            return '<div class="kartu pd-ins' + (lebih ? ' lebih' : '') + '"><button class="pd-ins-atas" data-i="' + esc(x.id) + '"><span class="pd-ins-nama"><b>' + esc(x.nama) + '</b>' + lencanaPendataan(x) + '</span>' +
                '<span class="pd-ins-jml"><b>' + ribuan(x.jumlah) + '</b><span>' + (q ? 'dari ' + ribuan(q) : 'penerima') + '</span></span></button>' +
              (q ? '<div class="pd-bar' + (lebih ? ' lebih' : pr >= 100 ? ' penuh' : '') + '"><i style="width:' + pr + '%"></i></div>' : '') +
              '<p class="kecil mute pd-ins-ket">' + (pos ? 'Balita ' : 'Kecil ') + x.kecil + ' · ' + (pos ? 'Ibu ' : 'Besar ') + x.besar + ' · acuan porsi ' + x.acuan_kecil + '/' + x.acuan_besar +
                (beda ? ' ' + A.lencana('acuan beda dengan BNBA', 'kuning') : '') + (lebih ? ' ' + A.lencana('melebihi SPS ' + (x.jumlah - q), 'merah') : '') + '</p>' +
              '<div class="pd-ins-aksi"><button class="btn kecil utama" data-i="' + esc(x.id) + '">' + (r.bolehUbah ? 'Isi / lihat data' : 'Lihat data') + '</button>' +
                '<button class="btn kecil" data-x="' + esc(x.id) + '" data-pos="' + (pos ? 1 : '') + '"' + (x.jumlah ? '' : ' disabled') + '>Excel BNBA</button>' +
                '<button class="btn kecil" data-fm="' + esc(x.id) + '">Formulir PDF</button>' + (spkBoleh ? '<button class="btn kecil" data-spk="' + esc(x.id) + '">SPK</button>' : '') + '</div></div>';
          }).join('') : P.kosong('Tidak ada instansi yang cocok', 'Coba kata lain.');
          $$('[data-i]', w).forEach(function (bt) { bt.onclick = function () { pBnba.i = bt.dataset.i; pBnba(w); }; });
          $$('[data-x]', w).forEach(function (bt) { bt.onclick = function () { eksporBnba(bt, bt.dataset.x, !!bt.dataset.pos); }; });
          $$('[data-fm]', w).forEach(function (bt) { bt.onclick = function () { P.sibuk(bt, true); P.api('penerimaFormulir', { instansi_id: bt.dataset.fm }).then(function (fl) { P.sibuk(bt, false); A.unduhBase64(fl.nama, 'application/pdf', fl.data); }, function (e) { P.sibuk(bt, false); P.galat(e); }); }; });
          $$('[data-spk]', w).forEach(function (bt) { bt.onclick = function () { dBuat.pre = { jenis: 'PKS_PIC', instansi: bt.dataset.spk }; location.hash = '#/dokumen/buat'; }; });
        };
        $$('#pb_js [data-j]', w).forEach(function (b) { b.onclick = function () { f.j = b.dataset.j; pBnba.f = f; gambarDaftar(); }; });
        $('#pb_q').oninput = function () { f.q = this.value; pBnba.f = f; gambarDaftar(); };
        gambarDaftar();
        var ac = $('#pb_acuan'); if (ac) ac.onclick = function () { acuanBnba(ac, function () { pBnba(w); }); };
        return;
      }
      P.api('penerimaDaftar', { instansi_id: iid }).then(function (d) { bnbaInstansi(w, r, d, iid); }, function (e) { P.gagalMuat(w, e, function () { pBnba(w); }); });
    }, function (e) { P.gagalMuat(w, e, function () { pBnba(w); }); });
  }
  function lencanaPendataan(x) {
    if (x.terbuka) return A.lencana(x.pendataan === 'DIBUKA' ? 'Dibuka' + (x.pendataan_sampai ? ' s.d. ' + P.tglIndo(x.pendataan_sampai) : '') : 'Dibuka', 'hijau');
    return A.lencana('🔒 Dikunci', '');
  }
  /** Buka pendataan ulang / kunci: semua Posyandu, semua satuan pendidikan, semua, atau instansi terpilih. */
  function aturPendataan(status, instansi, satu, segar) {
    var buka = status === 'DIBUKA';
    var isi = '<p class="kecil mute">' + (buka ? 'Pendataan ulang: PIC bisa menambah, mengubah, dan menghapus data penerima (mis. balita yang sudah lewat usia, ibu yang sudah tidak menyusui, siswa yang lulus). Setelah selesai, kunci lagi.' :
      'Saat dikunci, PIC hanya bisa melihat data penerima. Admin tetap bisa mengubah.') + '</p>';
    if (!satu) isi += '<label class="f"><span>Untuk</span><select id="ap_j"><option value="POSYANDU">Semua Posyandu</option><option value="SATDIK">Semua satuan pendidikan</option><option value="SEMUA">Semua instansi</option><option value="PILIH">Pilih instansi…</option></select></label>' +
      '<div id="ap_pl" hidden class="daftar" style="max-height:220px;overflow:auto">' + instansi.map(function (x) { return '<label class="item centang"><input type="checkbox" value="' + esc(x.id) + '"><span class="t"><b>' + esc(x.nama) + '</b><span>' + (x.terbuka ? 'dibuka' : 'dikunci') + '</span></span></label>'; }).join('') + '</div>';
    if (buka) isi += '<div class="baris">' + A.pilihTanggal('ap_s', '', 'Dibuka sampai (opsional)') + '</div><label class="f"><span>Keterangan (opsional)</span><input id="ap_k" placeholder="mis. Pendataan ulang Januari 2027"></label>';
    P.lembar({ judul: buka ? 'Buka pendataan ulang' : 'Kunci pendataan', isi: isi, tombol: [{ label: buka ? 'Buka' : 'Kunci', kelas: 'utama', klik: function (l, b) {
      var d = { status: status };
      if (satu) d.instansi_ids = [satu];
      else if ($('#ap_j', l.root).value === 'PILIH') { d.instansi_ids = $$('#ap_pl input:checked', l.root).map(function (c) { return c.value; }); if (!d.instansi_ids.length) return P.toast('Pilih instansi.', true); }
      else d.jenis = $('#ap_j', l.root).value;
      if (buka) { d.sampai = $('#ap_s', l.root).value; d.keterangan = $('#ap_k', l.root).value; }
      P.sibuk(b, true);
      P.api('pendataanAtur', d).then(function (x) { l.tutup(); P.toast('Pendataan ' + (buka ? 'dibuka' : 'dikunci') + ' untuk ' + x.diubah + ' instansi.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
    } }] });
    var j = document.getElementById('ap_j'); if (j) j.onchange = function () { document.getElementById('ap_pl').hidden = j.value !== 'PILIH'; };
  }
  /** Tanda masa yang perlu dicek saat pendataan ulang (balita, ibu menyusui, ibu hamil, kelas akhir). */
  function bulanAntara(a, b) { if (!/^\d{4}-\d{2}-\d{2}/.test(a || '')) return null; var m = (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7)); if (b.slice(8, 10) < a.slice(8, 10)) m--; return m; }
  function cekMasa(x) {
    var kini = A.tglLokal(), sub = String(x.sub_kategori || '').toLowerCase(), m;
    if (/balita/.test(sub)) { m = bulanAntara(x.tanggal_lahir, kini); if (m !== null && m >= 60) return 'Usia ' + Math.floor(m / 12) + ' th, lewat usia balita'; }
    if (/menyusui/.test(sub)) { m = bulanAntara(x.tanggal_lahir_anak, kini); if (m !== null && m >= 24) return 'Anak sudah ' + m + ' bulan'; }
    if (/hamil/.test(sub)) { m = bulanAntara(x.hpht, kini); if (m !== null && m >= 10) return 'HPHT ' + m + ' bln lalu, kemungkinan sudah melahirkan'; }
    if (/(sd|mi)\d*-kelas-6|(smp|mts)\d*-kelas-9|(sma|ma|smk)\d*-kelas-12|mak\d*-kelas-13|smk\d*-kelas-13/.test(sub) && Number(kini.slice(5, 7)) >= 6 && Number(kini.slice(5, 7)) <= 8) return 'Kelas akhir: cek kelulusan';
    return '';
  }
  function acuanBnba(btn, segar, iid) {
    P.sibuk(btn, true);
    P.api('acuanDariBnba', { pratinjau: true, instansi_id: iid }).then(function (r) {
      P.sibuk(btn, false);
      var beda = r.filter(function (x) { return x.beda; });
      if (!beda.length) return P.toast('Acuan porsi sudah sama dengan BNBA.');
      P.lembar({ judul: 'Jadikan acuan porsi', isi: '<p class="kecil mute">Porsi kecil: PAUD/TK/RA, SD/MI kelas 1–3, dan balita. Selainnya porsi besar.</p>' +
        A.tabel(['Instansi', 'Sekarang', 'Dari BNBA'], beda.map(function (x) { return [esc(x.nama), x.lama.join('/'), '<b>' + x.baru.join('/') + '</b>']; })),
        tombol: [{ label: 'Terapkan', kelas: 'utama', klik: function (l, b) { P.sibuk(b, true); P.api('acuanDariBnba', { instansi_id: iid }).then(function () { l.tutup(); P.toast('Acuan porsi diperbarui.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); }); } }] });
    }, function (e) { P.sibuk(btn, false); P.galat(e); });
  }
  function bnbaInstansi(w, r, d, iid) {
    var ins = d.instansi.filter(function (x) { return x.id === iid; })[0] || {}, prof = d.profil || { terbuka: true };
    var pos = ins.jenis === 'POSYANDU', q = '';
    var semua = P.hak('PENERIMA').cakupan === 'SEMUA';
    // 1.34: tampilan ringkas & ramah HP — kartu ringkasan, satu tombol utama, daftar penerima berbentuk kartu.
    var statPd = function (l, v) { return '<div class="pd-stat"><b>' + v + '</b><span>' + esc(l) + '</span></div>'; };
    w.innerHTML = '<div class="kartu pd-kepala">' + (r.instansi.length > 1 ? '<button class="tautan" id="bi_kembali">‹ Semua instansi</button>' : '') +
      '<div class="pd-judul"><h2>' + esc(ins.nama) + '</h2>' + (prof.terbuka ? A.lencana(prof.pendataan === 'DIBUKA' ? 'Pendataan dibuka' : 'Bisa diisi', 'hijau') : A.lencana('Dikunci', '')) + '</div>' +
      '<div class="pd-stats">' + statPd('Penerima', d.baris.length) + statPd('Porsi kecil', ins.kecil || 0) + statPd('Porsi besar', ins.besar || 0) + '</div>' +
      (d.bolehUbah ? '<button class="btn utama penuh" id="bi_t">' + P.ikon('tambah') + ' Tambah penerima</button>' : '') +
      '<div class="pd-aksi3"><button class="btn" id="bi_x">Excel BNBA</button><button class="btn" id="bi_fm">Formulir PDF</button>' +
        (semua && P.bolehUbah('DOKUMEN') ? '<button class="btn" id="bi_spk">Buat SPK</button>' : '') + '</div>' +
        ((d.bolehUbah && semua) || d.pengelola ? '<div class="pd-aksi">' + (d.bolehUbah && semua ? '<label class="btn">Unggah Excel<input type="file" id="bi_f" accept=".xlsx,.xls" hidden></label><button class="btn" id="bi_a">Jadikan acuan</button>' : '') +
          (d.pengelola ? '<a class="btn" href="#/penerima/tahunajaran">Buka/kunci di Pendataan ulang</a>' : '') + '</div>' : '') +
      '<details class="pd-info"><summary class="kecil">Aturan pendataan & isi file unduhan</summary><ul class="kecil mute" style="padding-left:18px;margin:6px 0">' +
        (pos ? '<li>Balita: usia di bawah 5 tahun (0–59 bulan). NIK ibu harus NIK perempuan dan ibu minimal 12 tahun lebih tua.</li><li>Ibu hamil: perempuan 10–55 tahun, wajib HPHT, kehamilan tidak lebih dari 42 minggu.</li><li>Ibu menyusui: perempuan, wajib nama & tanggal lahir anak, anak di bawah 2 tahun.</li>' : '') +
        '<li>NIK harus cocok dengan tanggal lahir dan jenis kelamin.</li><li>Satu orang (NIK/NISN) hanya boleh terdata di satu instansi; data ganda ditolak beserta nama instansinya.</li></ul><p class="kecil mute">Excel BNBA = berkas impor BNBA (Import-3B) yang sudah terisi dari data di bawah. Formulir PDF = Formulir Pendataan PM format BGN (identitas, rekap, lampiran) siap cetak dan ditandatangani.' +
        (semua && d.profil && (!d.profil.npsn || !d.profil.tgl_mulai_mbg || !d.profil.lat) ? ' Lengkapi data instansi (ID/NPSN, tanggal mulai MBG, titik lokasi, jam terima) di tab Instansi agar formulir terisi penuh.' : '') + '</p></details></div>' +
      (prof.terbuka ? (prof.pendataan === 'DIBUKA' ? '<div class="pesan sukses">Pendataan ulang dibuka' + (prof.pendataan_sampai ? ' sampai ' + P.tglIndo(prof.pendataan_sampai) : '') + (prof.pendataan_ket ? ' · ' + esc(prof.pendataan_ket) : '') + '. Tambah yang baru, ubah, atau hapus yang sudah tidak berhak.</div>' : '') :
        '<div class="pesan info">Pendataan dikunci. ' + (d.pengelola ? 'PIC hanya bisa melihat data. Buka lewat Penerima manfaat › Pendataan ulang bila perlu diperbarui.' : 'Data hanya bisa dilihat. Pendataan akan dibuka lagi oleh Admin saat pendataan ulang.') + '</div>') +
      kartuInstansi(d, iid) +
      '<div class="cari pd-cari"><input id="bi_q" type="search" placeholder="Cari nama atau NIK…"><select id="bi_s" aria-label="Saring">' + saringanOpsi(d.baris) + '</select></div><div id="bi_d" class="pd-daftar"></div>';
    var sar = '';
    function cocokSaring(x) {
      if (!sar) return true;
      if (sar === 'P:KECIL' || sar === 'P:BESAR') return x.porsi === sar.slice(2);
      if (sar === 'TIDAK') return x.menerima !== 'YA';
      if (sar === 'CEK') return !!cekMasa(x);
      return namaSubkat(x.sub_kategori) === sar.slice(2);
    }
    function gambar() {
      var b = d.baris.filter(function (x) { return (!q || x.nama_lengkap.toLowerCase().indexOf(q) >= 0 || String(x.identity_code || '').indexOf(q) >= 0) && cocokSaring(x); });
      if (!b.length) { $('#bi_d').innerHTML = P.kosong(q ? 'Tidak ditemukan' : 'Belum ada penerima', q ? 'Coba nama lain.' : (semua ? 'Tambah penerima atau unggah Excel sesuai templat resmi.' : 'Tekan "Tambah penerima" untuk mulai mendata.')); return; }
      $('#bi_d').innerHTML = b.map(function (x) {
        var masa = cekMasa(x), samar = String(x.identity_code || '');   // 1.49.1: NIK utuh bagi Admin, pengelola, dan PIC instansinya (diatur server)
        var isi = '<span class="pd-nama"><b>' + esc(x.nama_lengkap) + '</b>' + A.lencana(x.porsi === 'KECIL' ? 'Porsi kecil' : 'Porsi besar', x.porsi === 'KECIL' ? 'biru' : '') + '</span>' +
          '<span class="kecil mute">' + esc(namaSubkat(x.sub_kategori)) + ' · ' + (x.gender === 'P' ? 'Perempuan' : 'Laki-laki') + ' · lahir ' + esc(P.tglIndo(x.tanggal_lahir)) + '</span>' +
          '<span class="kecil mute">' + esc((x.type || '').toUpperCase()) + ' ' + esc(samar) + '</span>' +
          (masa || x.menerima !== 'YA' ? '<span>' + (masa ? A.lencana(masa, 'kuning') : '') + (x.menerima === 'YA' ? '' : ' ' + A.lencana('tidak menerima')) + '</span>' : '');
        return d.bolehUbah ? '<button type="button" class="pd-item" data-p="' + esc(x.id) + '">' + isi + '<span class="pd-ubah" aria-hidden="true">›</span></button>' : '<div class="pd-item">' + isi + '</div>';
      }).join('');
      $$('[data-p]', w).forEach(function (e) { e.onclick = function () { formPenerima(d, iid, d.baris.filter(function (x) { return x.id === e.dataset.p; })[0], function () { pBnba(w); }); }; });
    }
    var kb = $('#bi_kembali'); if (kb) kb.onclick = function () { pBnba.i = ''; pBnba(w); };
    pasangKartuInstansi(w, d, iid, function () { pBnba(w); });
    $('#bi_q').oninput = function () { q = this.value.toLowerCase().trim(); gambar(); };
    $('#bi_s').onchange = function () { sar = this.value; gambar(); };
    var t = $('#bi_t'); if (t) t.onclick = function () { formPenerima(d, iid, null, function () { pBnba(w); }); };
    var a = $('#bi_a'); if (a) a.onclick = function () { acuanBnba(a, function () { pBnba(w); }, iid); };
    var f = $('#bi_f'); if (f) f.onchange = function () { imporBnba(f.files[0], iid, function () { pBnba(w); }); f.value = ''; };
    var x = $('#bi_x'); if (x) x.onclick = function () { eksporBnba(x, iid, pos); };
    var fm = $('#bi_fm'); if (fm) fm.onclick = function () { P.sibuk(fm, true); P.api('penerimaFormulir', { instansi_id: iid }).then(function (f) { P.sibuk(fm, false); A.unduhBase64(f.nama, 'application/pdf', f.data); }, function (e) { P.sibuk(fm, false); P.galat(e); }); };
    var spk = $('#bi_spk'); if (spk) spk.onclick = function () { dBuat.pre = { jenis: 'PKS_PIC', instansi: iid }; location.hash = '#/dokumen/buat'; };
    gambar();
  }
  /** 1.49.1: pilihan saringan daftar penerima: porsi, kategori yang ada (balita, ibu hamil, ibu menyusui, kelas), perlu dicek, tidak menerima. */
  function saringanOpsi(baris) {
    var kat = {}; baris.forEach(function (x) { var n = namaSubkat(x.sub_kategori); if (n) kat[n] = (kat[n] || 0) + 1; });
    var n = function (f) { return baris.filter(f).length; };
    var o = [['', 'Semua (' + baris.length + ')'], ['P:KECIL', 'Porsi kecil (' + n(function (x) { return x.porsi === 'KECIL'; }) + ')'], ['P:BESAR', 'Porsi besar (' + n(function (x) { return x.porsi !== 'KECIL'; }) + ')']];
    Object.keys(kat).sort().forEach(function (k) { o.push(['K:' + k, k + ' (' + kat[k] + ')']); });
    var cek = n(function (x) { return !!cekMasa(x); }), tdk = n(function (x) { return x.menerima !== 'YA'; });
    if (cek) o.push(['CEK', 'Perlu dicek (' + cek + ')']); if (tdk) o.push(['TIDAK', 'Tidak menerima (' + tdk + ')']);
    return o.map(function (x) { return '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>'; }).join('');
  }
  var JAB_KEPALA = ['KEPALA_SEKOLAH', 'KETUA_POSYANDU'];
  /** Kartu data instansi: bagian terkunci (diatur Admin / data BGN) dan bagian yang dilengkapi PIC. */
  function kartuInstansi(d, iid) {
    var f = d.profil; if (!f) return '';
    var pos = f.jenis === 'POSYANDU', saya = f.saya;
    var kunci = function (l, v) { return '<tr><td>' + esc(l) + '</td><td>' + (v ? esc(v) : '<span class="mute">belum diisi</span>') + '</td></tr>'; };
    var alamat = [f.alamat, f.desa ? 'Desa ' + f.desa : '', f.kecamatan ? 'Kec. ' + f.kecamatan : '', f.kabupaten].filter(Boolean).join(', ');
    var h = '<details class="kartu kartu-ins"' + (saya && !saya.jabatan ? ' open' : '') + '><summary><b>Data ' + (pos ? 'Posyandu' : 'sekolah') + '</b>' + (saya && !saya.jabatan ? ' ' + A.lencana('Lengkapi jabatan Anda', 'kuning') : '') + '</summary>' +
      '<p class="kecil mute">Bagian atas diatur Admin (tab Instansi). Bagian bawah dilengkapi PIC.</p><table class="isi-label">' +
      kunci(pos ? 'ID Posyandu' : 'NPSN', f.npsn) + kunci('Alamat', alamat) + kunci('Tanggal mulai MBG', f.tgl_mulai_mbg ? P.tglIndo(f.tgl_mulai_mbg) : '') + kunci('Titik lokasi', f.lat && f.lng ? f.lat + ', ' + f.lng : '') +
      '<tr><td>PIC</td><td>' + (f.pic.map(function (p) { return esc(p.nama) + (p.jabatan ? ' (' + esc(p.jabatan) + ')' : ''); }).join(', ') || '-') + '</td></tr></table>';
    if (saya || d.admin) {
      var jab = saya ? saya.jabatan : '', kep = JAB_KEPALA.indexOf(jab) >= 0;
      h += '<div class="garis-tipis"></div>' + (saya ? '<label class="f"><span class="wajib">Jabatan Anda di ' + (pos ? 'Posyandu' : 'sekolah') + '</span><select id="ki_j"><option value="">Pilih</option>' +
          f.jabatanPilihan.filter(function (o) { return pos ? ['KETUA_POSYANDU', 'KADER', 'LAINNYA'].indexOf(o[0]) >= 0 : ['KETUA_POSYANDU', 'KADER'].indexOf(o[0]) < 0; }).map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === jab ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>' : '') +
        '<label class="f" id="ki_kw"' + (kep ? ' hidden' : '') + '><span' + (pos ? '' : ' class="wajib"') + '>Nama ' + (pos ? 'ketua Posyandu' : 'kepala sekolah') + '</span><input id="ki_k" value="' + esc(f.kepala_nama) + '"></label>' +
        '<div class="baris"><label class="f" style="flex:1"><span>Telepon ' + (pos ? 'Posyandu' : 'sekolah') + '</span><input id="ki_t" inputmode="tel" value="' + esc(f.telepon) + '"></label>' +
        '<label class="f" style="flex:1"><span>Jam terima makanan</span><input id="ki_jt" type="time" value="' + esc(f.jam_terima) + '"></label></div><button class="btn utama" id="ki_s">Simpan data ' + (pos ? 'Posyandu' : 'sekolah') + '</button>';
    }
    return h + '</details>';
  }
  function pasangKartuInstansi(w, d, iid, segar) {
    var j = $('#ki_j', w), s = $('#ki_s', w);
    if (j) j.onchange = function () { $('#ki_kw', w).hidden = JAB_KEPALA.indexOf(j.value) >= 0; };
    if (s) s.onclick = function () {
      P.sibuk(s, true);
      P.api('instansiPicSimpan', { instansi_id: iid, jabatan: j ? j.value : '', kepala_nama: $('#ki_k', w).value, telepon: $('#ki_t', w).value, jam_terima: $('#ki_jt', w).value })
        .then(function () { P.toast('Data tersimpan.'); segar(); }, function (e) { P.sibuk(s, false); P.galat(e); });
    };
  }
  function bersihBaris(baris) {
    // Lewati baris petunjuk templat (baris 2) dan baris kosong.
    return baris.filter(function (b) { return b.nama_lengkap && !/^tuliskan|^klik/i.test(b.nama_lengkap); });
  }
  function imporBnba(file, iid, segar) {
    if (!file) return;
    A.bacaExcel(file, { tanggal: ['tanggal_lahir', 'hpht', 'tanggal_lahir_anak'] }).then(function (baris) {
      baris = bersihBaris(baris);
      if (!baris.length) throw { pesan: 'Tidak ada baris data. Pastikan memakai templat resmi dan kolom nama_lengkap terisi.' };
      return P.api('penerimaImpor', { instansi_id: iid, baris: baris, pratinjau: true }).then(function (r) {
        P.lembar({ judul: 'Pratinjau impor', isi: '<p>' + baris.length + ' baris terbaca: <b>' + r.baru + '</b> baru, <b>' + r.diperbarui + '</b> diperbarui.</p>' +
          '<p class="kecil mute">Setelah diimpor, pendataan instansi ini otomatis dikunci (PIC hanya melihat). Buka lagi saat pendataan ulang.</p>' +
          (r.galat.length ? '<div class="pesan galat">' + r.galat.length + ' baris bermasalah (dilewati):<br>' + r.galat.slice(0, 8).map(teksGalat).join('<br>') + (r.galat.length > 8 ? '<br>…' : '') + '</div>' : ''),
          tombol: [{ label: 'Impor', kelas: 'utama', klik: function (l, b) { P.sibuk(b, true); P.api('penerimaImpor', { instansi_id: iid, baris: baris }).then(function (h) { l.tutup(); P.toast(h.baru + ' baru, ' + h.diperbarui + ' diperbarui.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); }); } }] });
      });
    }).catch(P.galat);
  }
  function eksporBnba(btn, iid, pos) {
    P.sibuk(btn, true);
    Promise.all([P.api('penerimaEkspor', { instansi_id: iid }), A.xlsx(), fetch('data/templat-bnba-' + (pos ? 'posyandu' : 'sekolah') + '.xlsx').then(function (r) { return r.arrayBuffer(); })]).then(function (x) {
      var e = x[0], X = x[1], wb = X.read(x[2], { type: 'array', cellFormula: true, cellStyles: true });
      var sh = wb.Sheets[wb.SheetNames[0]];
      var kol = { nama_lengkap: 0, tanggal_lahir: 1, gender: 2, nik: 3, type: 4, identity_code: 5, kategori: 6, sub_kategori: 7 };
      if (pos) Object.keys(KOLOM_POS_EXCEL).forEach(function (k) { kol[k] = KOLOM_POS_EXCEL[k]; });
      e.baris.forEach(function (p, i) {
        Object.keys(kol).forEach(function (k) {
          var v = /tanggal|hpht/.test(k) ? ddmmyyyy(p[k]) : k === 'kategori' ? String(p[k] || '').toLowerCase() : (p[k] || '');
          if (v === '') return;
          sh[X.utils.encode_cell({ r: i + 2, c: kol[k] })] = { t: 's', v: String(v) };
        });
      });
      var rg = X.utils.decode_range(sh['!ref']); rg.e.r = Math.max(rg.e.r, e.baris.length + 1); sh['!ref'] = X.utils.encode_range(rg);
      var nm = String(e.instansi || '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (pos && !/^(POSYANDU|PYD)\b/.test(nm)) nm = 'POSYANDU-' + nm;
      X.writeFile(wb, 'Import-3B-' + nm + '-' + String(e.tanggal || A.tglLokal()).replace(/-/g, '') + '.xlsx');
      P.sibuk(btn, false);
    }).catch(function (er) { P.sibuk(btn, false); P.galat(er); });
  }
  function namaSubkat(kode) {
    var x = SUBKAT.sekolah.concat(SUBKAT.posyandu).filter(function (y) { return y[0].toLowerCase() === String(kode || '').toLowerCase(); })[0];
    return x ? (x[1] === 'POS' ? x[2] : x[1] + ' · ' + x[2]) : (kode || '-');
  }
  /** Formulir pendataan ramah: pilihan resmi (kategori, sub-kategori, jenis identitas) tanpa perlu melihat templat. */
  function formPenerima(d, iid, x, segar) {
    var ins = d.instansi.filter(function (y) { return y.id === iid; })[0] || {}, pos = ins.jenis === 'POSYANDU';
    var daftar = pos ? SUBKAT.posyandu : SUBKAT.sekolah, kat = [];
    daftar.forEach(function (y) { if (kat.indexOf(y[1]) < 0) kat.push(y[1]); });
    x = x || {};
    var kunci = false, dis = '';
    var katAwal = x.kategori ? String(x.kategori).toUpperCase() : (pos ? 'POS' : '');
    var opsi = function (arr, nilai, kosong) { return (kosong ? '<option value="">' + esc(kosong) + '</option>' : '') + arr.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(nilai || '').toLowerCase() === String(o[0]).toLowerCase() ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); };
    var isi = (x.id && cekMasa(x) ? '<div class="pesan info">Perlu dicek: ' + esc(cekMasa(x)) + '. Ubah kelompoknya, tandai "Menerima: Tidak", atau hapus bila sudah tidak berhak.</div>' : '') +
      '<label class="f"><span class="wajib">Nama lengkap (huruf kapital)' + (kunci ? ' 🔒' : '') + '</span><input id="pn_nama" value="' + esc(x.nama_lengkap || '') + '" style="text-transform:uppercase"' + dis + '></label>' +
      '<div class="baris"><label class="f" style="flex:1"><span class="wajib">Tanggal lahir' + (kunci ? ' 🔒' : '') + '</span><input type="date" id="pn_lahir" value="' + esc(x.tanggal_lahir || '') + '"' + dis + '></label>' +
      '<label class="f" style="flex:1"><span class="wajib">Jenis kelamin' + (kunci ? ' 🔒' : '') + '</span><select id="pn_jk"' + dis + '>' + opsi([['L', 'Laki-laki'], ['P', 'Perempuan']], x.gender, 'Pilih') + '</select></label></div>' +
      (pos ? '' : '<label class="f"><span class="wajib">Jenjang' + (kunci ? ' 🔒' : '') + '</span><select id="pn_kat"' + dis + '>' + opsi(kat.map(function (k) { return [k, k]; }), katAwal, 'Pilih jenjang') + '</select></label>') +
      '<label class="f"><span class="wajib">' + (pos ? 'Kelompok' : 'Kelas') + '</span><select id="pn_sub"></select></label>' +
      '<div class="baris"><label class="f" style="flex:1"><span class="wajib">Jenis identitas' + (kunci ? ' 🔒' : '') + '</span><select id="pn_tipe"' + dis + '>' + opsi(pos ? [['nik', 'NIK']] : [['nisn', 'NISN'], ['student-id', 'Nomor induk siswa']], x.type || (pos ? 'nik' : 'nisn')) + '</select></label>' +
      '<label class="f" style="flex:1"><span class="wajib">Nomor identitas' + (kunci ? ' 🔒' : '') + '</span><input id="pn_id" inputmode="numeric" value="' + esc(x.identity_code || '') + '"' + dis + '></label></div>' +
      (pos || kunci ? '' : '<label class="f"><span>NIK (bila ada, 16 angka)</span><input id="pn_nik" inputmode="numeric" maxlength="16" placeholder="' + (x.nik ? 'tersimpan' : '') + '"></label>') +

      (pos ? '<div id="pn_hamil" hidden><label class="f"><span class="wajib">HPHT (hari pertama haid terakhir)</span><input type="date" id="pn_hpht" value="' + esc(x.hpht || '') + '"></label></div>' +
        '<div id="pn_susui" hidden><label class="f"><span class="wajib">Nama anak</span><input id="pn_nanak" value="' + esc(x.nama_anak || '') + '" style="text-transform:uppercase"></label>' +
          '<div class="baris"><label class="f" style="flex:1"><span class="wajib">NIK anak</span><input id="pn_nikanak" inputmode="numeric" maxlength="16" value="' + esc(x.identity_code_anak || '') + '"></label>' +
          '<label class="f" style="flex:1"><span class="wajib">Tanggal lahir anak</span><input type="date" id="pn_lanak" value="' + esc(x.tanggal_lahir_anak || '') + '"></label></div></div>' +
        '<div id="pn_balita" hidden><label class="f"><span class="wajib">Nama ibu</span><input id="pn_nibu" value="' + esc(x.nama_ibu || '') + '" style="text-transform:uppercase"></label>' +
          '<label class="f"><span class="wajib">NIK ibu</span><input id="pn_nikibu" inputmode="numeric" maxlength="16" value="' + esc(x.identity_code_ibu || '') + '"></label></div>' : '') +
      '<label class="f"><span>Menerima makanan</span><select id="pn_terima">' + opsi([['YA', 'Ya'], ['TIDAK', 'Tidak']], x.menerima || 'YA') + '</select></label>';
    var l = P.lembar({ judul: x.id ? 'Ubah data penerima' : 'Tambah penerima', isi: isi,
      tombol: [x.id && !kunci ? { label: 'Hapus', kelas: 'bahaya', klik: function (l2) { P.konfirmasi('Hapus penerima?', x.nama_lengkap + ' dihapus dari data.', 'Hapus', true).then(function (ya) { if (!ya) return; P.api('penerimaHapus', { id: x.id }).then(function () { l2.tutup(); segar(); }, P.galat); }); } } : null,
        { label: 'Simpan', kelas: 'utama', klik: function (l2, b) {
          var q = function (id) { var e = $('#' + id, l2.root); return e ? e.value.trim() : ''; };
          var sub = q('pn_sub'), subObj = daftar.filter(function (y) { return y[0] === sub; })[0];
          var data = { instansi_id: iid, nama_lengkap: q('pn_nama').toUpperCase(), tanggal_lahir: q('pn_lahir'), gender: q('pn_jk'), type: q('pn_tipe'), identity_code: q('pn_id'),
            kategori: subObj ? subObj[1] : '', sub_kategori: sub, menerima: q('pn_terima') };
          if (x.id) data.id = x.id;
          if (!pos && q('pn_nik')) data.nik = q('pn_nik');
          if (pos) { data.nik = q('pn_id'); var jenisP = sub.replace(/^pos\d+-/, '');
            data.hpht = jenisP === 'ibu-hamil' ? q('pn_hpht') : '';
            data.nama_anak = jenisP === 'ibu-menyusui' ? q('pn_nanak').toUpperCase() : ''; data.type_identity_anak = jenisP === 'ibu-menyusui' ? 'nik' : ''; data.identity_code_anak = jenisP === 'ibu-menyusui' ? q('pn_nikanak') : ''; data.tanggal_lahir_anak = jenisP === 'ibu-menyusui' ? q('pn_lanak') : '';
            data.nama_ibu = jenisP === 'balita' ? q('pn_nibu').toUpperCase() : ''; data.type_identity_ibu = jenisP === 'balita' ? 'nik' : ''; data.identity_code_ibu = jenisP === 'balita' ? q('pn_nikibu') : ''; }
          if (!data.nama_lengkap || !data.tanggal_lahir || !data.gender || !sub || !data.identity_code) return P.galat({ pesan: 'Lengkapi isian bertanda bintang.' });
          P.sibuk(b, true);
          P.api('penerimaSimpan', { data: data }).then(function () { l2.tutup(); P.toast('Tersimpan.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
        } }].filter(Boolean) });
    var r = l.root || document;
    function isiSub() {
      var k = pos ? 'POS' : ($('#pn_kat', r) || {}).value || '';
      $('#pn_sub', r).innerHTML = opsi(daftar.filter(function (y) { return y[1] === k; }).map(function (y) { return [y[0], y[2]]; }), x.sub_kategori, k ? 'Pilih' : 'Pilih jenjang dulu');
      tampilPos();
    }
    function tampilPos() {
      if (!pos) return;
      var j = ($('#pn_sub', r).value || '').replace(/^pos\d+-/, '');
      $('#pn_hamil', r).hidden = j !== 'ibu-hamil'; $('#pn_susui', r).hidden = j !== 'ibu-menyusui'; $('#pn_balita', r).hidden = j !== 'balita';
    }
    if ($('#pn_kat', r)) $('#pn_kat', r).onchange = function () { x.sub_kategori = ''; isiSub(); };
    $('#pn_sub', r).onchange = tampilPos;
    isiSub();
  }

  // ---------- Penerimaan (PIC) ----------
  function pPenerimaanPic(w) {
    var t = pPenerimaanPic.t || A.tglLokal();
    w.innerHTML = '<div class="baris">' + A.pilihTanggal('pt_t', t) + '</div><div id="pt_h"><div class="kerangka"></div></div>';
    $('#pt_t').onchange = function () { pPenerimaanPic.t = this.value; pPenerimaanPic(w); };
    P.api('penerimaanSaya', { tanggal: t }).then(function (r) {
      var menu = r.menu ? Object.keys(r.menu.isi).map(function (k) { return r.menu.isi[k].nama; }).join(', ') : 'Menu belum disetujui';
      $('#pt_h').innerHTML = '<div class="kartu" style="margin-bottom:12px"><span class="mute kecil">Menu ' + P.tglIndo(t) + '</span><p style="margin:4px 0 0"><b>' + esc(menu) + '</b></p></div>' +
        r.instansi.map(function (x) {
          var p = x.penerimaan || {}, total = x.porsi.kecil + x.porsi.besar;
          return '<div class="kartu" data-i="' + esc(x.id) + '" style="margin-bottom:12px"><div class="baris antara"><b>' + esc(x.nama) + '</b>' + (x.penerimaan ? A.lencana('Sudah dikonfirmasi', 'hijau') : total ? A.lencana('Belum dikonfirmasi', 'kuning') : A.lencana('Tidak ada kiriman')) + '</div>' +
            '<p class="kecil mute">Seharusnya ' + x.porsi.kecil + ' kecil + ' + x.porsi.besar + ' besar · jam terima ' + esc(x.jam_terima || '-') + '</p>' + (total ? '<div class="baris">' +
            '<label class="f mini"><span>Jam tiba</span><input type="time" data-k="jam_terima" value="' + esc(p.jam_terima || '') + '"></label>' +
            '<label class="f mini"><span>Porsi kecil diterima</span><input inputmode="numeric" data-k="porsi_kecil" value="' + esc(p.porsi_kecil != null && p.porsi_kecil !== '' ? p.porsi_kecil : x.porsi.kecil) + '"></label>' +
            '<label class="f mini"><span>Porsi besar diterima</span><input inputmode="numeric" data-k="porsi_besar" value="' + esc(p.porsi_besar != null && p.porsi_besar !== '' ? p.porsi_besar : x.porsi.besar) + '"></label></div>' +
            '<div class="baris">' + pilihMini('kondisi', 'Kondisi', [['BAIK', 'Baik'], ['KURANG', 'Kurang'], ['RUSAK', 'Rusak/basi']], p.kondisi || 'BAIK') + pilihMini('rasa', 'Rasa', [['5', '5 Sangat enak'], ['4', '4 Enak'], ['3', '3 Biasa'], ['2', '2 Kurang'], ['1', '1 Tidak enak']], p.rasa || '4') +
            pilihMini('kebersihan', 'Kebersihan', [['5', '5'], ['4', '4'], ['3', '3'], ['2', '2'], ['1', '1']], p.kebersihan || '5') + pilihMini('sisa', 'Sisa makanan', [['', '-'], ['SEDIKIT', 'Sedikit'], ['SEPARUH', 'Separuh'], ['BANYAK', 'Banyak']], p.sisa || '') + '</div>' +
            '<div class="baris"><label class="f mini"><span>Ompreng dikembalikan</span><input inputmode="numeric" data-k="ompreng_kembali" value="' + esc(p.ompreng_kembali || '') + '"></label><label class="f mini"><span>Foto (opsional)</span><input type="file" accept="image/*" capture="environment" data-foto></label></div>' +
            '<label class="f"><span>Catatan</span><input data-k="catatan" value="' + esc(p.catatan || '') + '"></label><button class="btn utama penuh" data-s="' + esc(x.id) + '">' + (x.penerimaan ? 'Perbarui konfirmasi' : 'Konfirmasi diterima') + '</button>' : '') + '</div>';
        }).join('');
      $$('[data-s]', w).forEach(function (b) { b.onclick = function () {
        var k = b.closest('[data-i]'), d = { instansi_id: b.dataset.s, tanggal: t };
        $$('[data-k]', k).forEach(function (e) { d[e.dataset.k] = e.value; });
        var f = $('[data-foto]', k).files[0];
        P.sibuk(b, true);
        (f ? A.bacaBerkas(f, { sisi: 1024 }) : Promise.resolve(null)).then(function (ft) { if (ft) d.foto = ft.data; return P.api('penerimaanSimpan', d); })
          .then(function () { P.toast('Terima kasih, penerimaan tercatat.'); pPenerimaanPic(w); }, function (e) { P.sibuk(b, false); P.galat(e); });
      }; });
    }, function (e) { P.gagalMuat($('#pt_h'), e, function () { pPenerimaanPic(w); }); });
  }
  function pilihMini(k, label, daftar, nilai) { return '<label class="f mini"><span>' + esc(label) + '</span><select data-k="' + k + '">' + daftar.map(function (x) { return '<option value="' + x[0] + '"' + (String(x[0]) === String(nilai) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>'; }
  // ---------- Distribusi (1.36): jadwal ritase + cetak paket distribusi ----------
  function unduhFormulir(btn, data) {
    P.sibuk(btn, true);
    return P.api('formulirCetak', data).then(function (f) { P.sibuk(btn, false); A.unduhBase64(f.nama, 'application/pdf', f.data); }, function (e) { P.sibuk(btn, false); P.galat(e); });
  }
  function pDistribusi(w) {
    var t = pDistribusi.t || A.tglLokal();
    if (!pDistribusi.t && akhirPekan(t)) t = hariKerja(t, 1);
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('ritase', { tanggal: t }).then(function (r) {
      var ins = {}; r.instansi.forEach(function (x) { ins[x.id] = x; });
      var kirim = r.instansi.filter(function (x) { return x.kecil + x.besar > 0; });
      var total = kirim.reduce(function (a, x) { return a + x.kecil + x.besar; }, 0);
      var armada = []; r.ritase.forEach(function (x) { if (armada.indexOf(x.armada) < 0) armada.push(x.armada); });
      w.innerHTML = '<div class="kartu pp-kepala"><div class="pp-nav"><button class="btn" id="ds_k" aria-label="Hari sebelumnya">‹</button>' + A.pilihTanggal('ds_t', t) + '<button class="btn" id="ds_n" aria-label="Hari berikutnya">›</button></div>' +
        '<div class="pp-hari"><b>' + esc(A.namaHari(t)) + ', ' + esc(P.tglIndo(t)) + '</b>' + (r.buka ? A.lencana('Hari operasional', 'hijau') : A.lencana('Libur / tidak operasional', 'kuning')) + '</div>' +
        '<div class="pp-total"><div><b>' + kirim.length + '</b><span>instansi dikirim</span></div><div><b>' + ribuan(total) + '</b><span>porsi</span></div><div><b>' + armada.length + '</b><span>armada · ' + r.ritase.length + ' ritase</span></div></div>' +
        '<p class="ly-grup" style="margin:6px 0 0">Cetak (PDF ber-kop)</p><div class="ds-cetak">' +
          '<button class="btn utama" data-f="DISTRIBUSI">Paket distribusi lengkap<span>ritase + BAST & surat jalan + checklist organoleptik</span></button>' +
          '<button class="btn" data-f="RITASE">Jadwal ritase</button><button class="btn" data-f="BAST_SJ">BAST & surat jalan</button><button class="btn" data-f="ORGANOLEPTIK">Checklist organoleptik</button></div></div>' +
        (r.tanpa.length ? '<div class="kartu sps-peringatan"><b>Belum masuk ritase (' + r.tanpa.length + ')</b><p class="kecil" style="margin:4px 0 0">' + r.tanpa.map(function (id) { return esc((ins[id] || {}).nama || ''); }).join(', ') + '</p></div>' : '') +
        '<div class="ly-judul"><b>Jadwal ritase</b><span class="kecil mute">Pola tetap setiap hari. Jumlah porsi mengikuti porsi tanggal yang dipilih.</span></div>' +
        (armada.length ? armada.map(function (a) {
          var rs = r.ritase.filter(function (x) { return x.armada === a; });
          return '<div class="kartu ds-armada"><div class="ds-armada-atas"><b>' + esc(a) + '</b><span class="kecil mute">' + esc([rs[0].kendaraan, rs[0].kurir].filter(Boolean).join(' · ')) + '</span></div>' + rs.map(function (x) {
            var jml = x.instansi_ids.reduce(function (s, id) { var i = ins[id]; return s + (i ? i.kecil + i.besar : 0); }, 0);
            return '<button class="ds-rit" data-rit="' + esc(x.id) + '"><span class="ds-rit-no">' + x.ritase + '</span><span class="ds-rit-isi"><b>Berangkat ' + esc(x.jam_berangkat || '—') + (x.jam_ambil ? ' · ambil ' + esc(x.jam_ambil) : '') + '</b>' +
              '<span class="kecil mute">' + (x.instansi_ids.map(function (id) { var i = ins[id]; return i ? esc(i.nama) + ' (' + (i.kecil + i.besar) + ')' : ''; }).filter(Boolean).join(', ') || 'Belum ada instansi') + '</span></span><span class="ds-rit-jml"><b>' + ribuan(jml) + '</b><span>porsi</span></span></button>';
          }).join('') + '</div>';
        }).join('') : '<div class="kartu"><p class="mute" style="margin:0">Belum ada jadwal ritase. Tambahkan armada (mobil), kurir, nomor polisi, jam berangkat, dan instansi tujuan tiap ritase. Data ini mengisi surat jalan dan BAST otomatis.</p></div>') +
        (r.bolehUbah ? '<button class="btn" id="ds_tambah" style="margin-top:10px;width:100%">' + P.ikon('tambah') + ' Tambah ritase</button>' : '');
      var ke = function (tg) { pDistribusi.t = tg; pDistribusi(w); };
      $('#ds_k').onclick = function () { ke(hariKerja(t, -1)); }; $('#ds_n').onclick = function () { ke(hariKerja(t, 1)); }; $('#ds_t').onchange = function () { ke(this.value); };
      $$('[data-f]', w).forEach(function (b) { b.onclick = function () { unduhFormulir(b, { jenis: b.dataset.f, tanggal: t, organoleptik: b.dataset.f === 'DISTRIBUSI' }); }; });
      var form = function (x) {
        if (!r.bolehUbah) return;
        x = x || { armada: armada[armada.length - 1] || 'Mobil 1', ritase: 1, instansi_ids: [] };
        if (!x.id) { var sama = r.ritase.filter(function (y) { return y.armada === x.armada; }); x.ritase = sama.length + 1; if (sama[0]) { x.kendaraan = sama[0].kendaraan; x.kurir = sama[0].kurir; } }
        var dipakai = {}; r.ritase.forEach(function (y) { if (y.id !== x.id) y.instansi_ids.forEach(function (id) { dipakai[id] = y.armada + ' ritase ' + y.ritase; }); });
        var l = P.lembar({ judul: x.id ? 'Ubah ritase' : 'Tambah ritase', isi:
          '<div class="grid2"><label class="f"><span>Armada</span><input id="rt_a" value="' + esc(x.armada || '') + '" placeholder="mis. Mobil 1"></label><label class="f"><span>Ritase ke-</span><input id="rt_r" inputmode="numeric" value="' + esc(x.ritase || 1) + '"></label>' +
          '<label class="f"><span>Nomor polisi</span><input id="rt_p" value="' + esc(x.kendaraan || '') + '" placeholder="mis. A 1234 BC"></label><label class="f"><span>Kurir / sopir</span><input id="rt_k" value="' + esc(x.kurir || '') + '" placeholder="pisahkan dengan /"></label>' +
          '<label class="f"><span>Jam berangkat</span><input type="time" id="rt_jb" value="' + esc(x.jam_berangkat || '') + '"></label><label class="f"><span>Jam ambil ompreng</span><input type="time" id="rt_ja" value="' + esc(x.jam_ambil || '') + '"></label></div>' +
          '<p class="ly-grup">Instansi tujuan</p><div class="daftar ds-pilih">' + r.instansi.map(function (i) {
            return '<label class="item centang"><input type="checkbox" value="' + esc(i.id) + '"' + (x.instansi_ids.indexOf(i.id) >= 0 ? ' checked' : '') + '> <span class="t"><b>' + esc(i.nama) + '</b><span>' + (i.kecil + i.besar) + ' porsi' + (dipakai[i.id] ? ' · sekarang di ' + esc(dipakai[i.id]) : '') + '</span></span></label>';
          }).join('') + '</div><p class="kecil mute">Instansi yang dipindah ke ritase ini otomatis keluar dari ritase lain.</p>',
          tombol: (x.id ? [{ label: 'Hapus', kelas: 'bahaya', klik: function (y, b) { P.konfirmasi('Hapus ritase ini?', 'Instansinya menjadi "belum masuk ritase".', 'Hapus').then(function (ok) { if (ok) { P.sibuk(b, true); P.api('ritase', { aksi: 'hapus', id: x.id }).then(function () { y.tutup(); P.toast('Ritase dihapus.'); pDistribusi(w); }, function (e) { P.sibuk(b, false); P.galat(e); }); } }); } }] : [])
            .concat([{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Simpan', kelas: 'utama', klik: function (y, b) {
              var data = { armada: $('#rt_a', y.root).value, ritase: $('#rt_r', y.root).value, kendaraan: $('#rt_p', y.root).value, kurir: $('#rt_k', y.root).value, jam_berangkat: $('#rt_jb', y.root).value, jam_ambil: $('#rt_ja', y.root).value,
                instansi_ids: $$('.ds-pilih input:checked', y.root).map(function (c) { return c.value; }) };
              P.sibuk(b, true); P.api('ritase', { aksi: 'simpan', id: x.id || '', data: data }).then(function () { y.tutup(); P.toast('Ritase tersimpan.'); pDistribusi(w); }, function (e) { P.sibuk(b, false); P.galat(e); });
            } }]) });
      };
      $$('[data-rit]', w).forEach(function (b) { b.onclick = function () { form(r.ritase.filter(function (x) { return x.id === b.dataset.rit; })[0]); }; });
      var tb = $('#ds_tambah', w); if (tb) tb.onclick = function () { form(null); };
    }, function (e) { P.gagalMuat(w, e, function () { pDistribusi(w); }); });
  }

  // ---------- Formulir cetak (1.36): satu tempat untuk semua formulir operasional ----------
  var FORMULIR = [
    ['Distribusi', [['DISTRIBUSI', 'Paket distribusi harian', 'Jadwal ritase, BAST & surat jalan per instansi, dan checklist organoleptik untuk dibawa sopir.', 'PENERIMA', 'hari'],
      ['RITASE', 'Jadwal ritase', 'Armada, kurir, nomor polisi, jam berangkat & ambil, porsi per instansi.', 'PENERIMA', 'hari'],
      ['BAST_SJ', 'BAST & surat jalan', 'Satu halaman per instansi: berita acara penerimaan + surat jalan pengantaran/pengambilan.', 'PENERIMA', 'hari'],
      ['ORGANOLEPTIK', 'Checklist uji organoleptik', 'Satu halaman per instansi, nama makanan terisi dari menu hari itu.', 'PENERIMA', 'hari'],
      ['LABEL_OMPRENG', 'Label ompreng (ukuran KTP)', 'Label 85,6 × 54 mm, celah tengah untuk lakban: logo BGN & SPPG, alamat, jam batas konsumsi (jam berangkat ritase + batas di Pengaturan), tidak boleh dibawa pulang, kotak pengaduan dari Profil SPPG. 10 label per lembar A4/F4; satu lembar per jam batas — cetak berulang sesuai jumlah ompreng.', 'PENERIMA', 'ompreng'],
      ['LABEL', 'Label kemasan makanan', 'Label tempel: SPPG, tanggal & menu, kolom jam masak dan batas konsumsi, nomor & logo SLHS/Halal bila sertifikat berlaku.', 'PENERIMA', 'label']]],
    ['Dapur', [['PEMORSIAN', 'Monitoring sesi pemorsian', 'Sesi pemorsian dihitung dari porsi hari itu (kapasitas per sesi di Pengaturan).', 'JADWAL', 'hari'],
      ['KEBERSIHAN', 'Monitoring kebersihan mingguan', 'Ceklis Senin–Jumat dari catatan kebersihan harian di Mutu & keamanan pangan.', 'PENILAIAN', 'minggu']]],
    ['Gudang', [['GUDANG_MASUK', 'Form penerimaan barang', 'Barang masuk dari pemasok pada tanggal itu (jam, supplier, item, jumlah).', 'GUDANG', 'hari'],
      ['GUDANG_KELUAR', 'Form pengeluaran barang', 'Bon bahan keluar per divisi pada tanggal itu.', 'GUDANG', 'hari'],
      ['GUDANG_AMBIL', 'Form pengambilan barang', 'Pengambilan barang per orang dan divisi dalam rentang tanggal.', 'GUDANG', 'rentang']]],
    ['Insentif', [['INSENTIF_PIC', 'Daftar masuk & tanda terima insentif PIC', 'Kehadiran harian instansi (dari konfirmasi PIC) dan tanda terima insentif per periode.', 'UPAH', 'rentang']]]
  ];
  function bolehFormulir(modul) { var h = P.hak(modul), s = P.S.sesi || {}; return s.admin || (h.tingkat && h.cakupan !== 'DIRI' && h.cakupan !== 'INSTANSI'); }
  function dFormulir(w) {
    var t = A.tglLokal(), senin = A.senin(t);
    var grup = FORMULIR.map(function (g) { return [g[0], g[1].filter(function (f) { return bolehFormulir(f[3]) || (f[0] === 'KEBERSIHAN' && bolehFormulir('ORANG')); })]; }).filter(function (g) { return g[1].length; });
    var adaRentang = grup.some(function (g) { return g[1].some(function (f) { return f[4] === 'rentang'; }); });
    w.innerHTML = '<div class="kartu fm-kepala"><div><h2 style="margin:0">Formulir cetak</h2><p class="kecil mute" style="margin:4px 0 0">Formulir operasional terisi otomatis dari data Portal, siap dicetak (PDF ber-kop). Penanda tangan dari Pengaturan › Pejabat penanda tangan.</p></div>' +
      '<div class="grid2">' + A.pilihTanggal('fm_t', t, 'Tanggal (formulir harian)') + (adaRentang ? '<div class="grid2 fm-rentang">' + A.pilihTanggal('fm_d', A.geser(senin, -7), 'Periode dari') + A.pilihTanggal('fm_s', A.geser(senin, -3), 'sampai') + '</div>' : '') + '</div></div>' +
      (grup.length ? grup.map(function (g) {
        return '<p class="ly-grup">' + esc(g[0]) + '</p><div class="kartu fm-daftar">' + g[1].map(function (f) {
          return '<div class="fm-baris"><div class="fm-atas"><b>' + esc(f[1]) + '</b><span class="kecil mute">' + esc(f[2]) + '</span>' +
            '<span class="kecil fm-pakai">' + (f[4] === 'rentang' ? 'memakai periode' : f[4] === 'minggu' ? 'minggu dari tanggal' : f[4] === 'ompreng' ? 'jam dari ritase tanggal itu' : 'memakai tanggal') + '</span>' +
            (f[4] === 'ompreng' ? '<div class="fm-n"><select data-kertas aria-label="Kertas"><option value="A4">A4 · 10 label</option><option value="F4">F4 · 10 label</option></select><select data-warna aria-label="Warna"><option value="WARNA">Berwarna</option><option value="HITAM_PUTIH">Hitam putih</option></select><input data-lembar inputmode="numeric" value="1" aria-label="Lembar per jam" style="width:60px"><span class="kecil mute">lembar per jam</span></div>' : '') +
            (f[4] === 'label' ? '<label class="fm-n"><input data-n="' + f[0] + '" inputmode="numeric" value="' + (f[0] === 'LABEL_OMPRENG' ? '' : '24') + '" placeholder="per porsi" aria-label="Jumlah label"><span class="kecil mute">' + (f[0] === 'LABEL_OMPRENG' ? 'label per instansi (kosong = sesuai porsi)' : 'label per cetak') + '</span></label>' : '') + '</div>' +
            '<button class="btn kecil utama" data-fm="' + f[0] + '" data-mode="' + f[4] + '">PDF</button></div>';
        }).join('') + '</div>';
      }).join('') : P.kosong('Tidak ada formulir', 'Peran Anda belum punya akses ke formulir operasional.'));
    $$('[data-fm]', w).forEach(function (b) { b.onclick = function () {
      var j = b.dataset.fm, d = { jenis: j, organoleptik: j === 'DISTRIBUSI' };
      if (b.dataset.mode === 'rentang') { d.dari = $('#fm_d').value; d.sampai = $('#fm_s').value; } else d.tanggal = $('#fm_t').value;
      if (b.dataset.mode === 'label') d.jumlah = ($('[data-n="' + j + '"]', w) || {}).value || '';
      if (b.dataset.mode === 'ompreng') { d.kertas = $('[data-kertas]', w).value; d.warna = $('[data-warna]', w).value; d.lembar = $('[data-lembar]', w).value; }
      unduhFormulir(b, d);
    }; });
  }


  function pPenerimaanSemua(w) {
    var t = pPenerimaanSemua.t || A.tglLokal();
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('penerimaanSaya', { tanggal: t }).then(function (r) {
      var dikirim = r.instansi.filter(function (x) { return (x.porsi.kecil || 0) + (x.porsi.besar || 0) > 0; });
      var sudah = dikirim.filter(function (x) { return x.penerimaan; }), masalah = sudah.filter(function (x) { return x.penerimaan.kondisi && x.penerimaan.kondisi !== 'BAIK'; });
      var tKirim = dikirim.reduce(function (a, x) { return a + x.porsi.kecil + x.porsi.besar; }, 0);
      var tTerima = sudah.reduce(function (a, x) { return a + (Number(x.penerimaan.porsi_kecil) || 0) + (Number(x.penerimaan.porsi_besar) || 0); }, 0);
      var KON = { BAIK: ['Baik', 'hijau'], KURANG: ['Kurang', 'kuning'], RUSAK: ['Rusak', 'merah'] }, SISA = { SEDIKIT: 'sisa sedikit', SEPARUH: 'sisa separuh', BANYAK: 'sisa banyak' };
      w.innerHTML = '<div class="kartu pp-kepala"><div class="pp-nav"><button class="btn" id="pn_k" aria-label="Hari sebelumnya">‹</button>' + A.pilihTanggal('pn_t', t) + '<button class="btn" id="pn_n" aria-label="Hari berikutnya">›</button></div>' +
        '<div class="pp-hari"><b>' + esc(A.namaHari(t)) + ', ' + esc(P.tglIndo(t)) + '</b>' + (dikirim.length ? '' : A.lencana('Tidak ada pengiriman', 'kuning')) + '</div>' +
        '<div class="pp-total"><div><b>' + sudah.length + '/' + dikirim.length + '</b><span>instansi konfirmasi</span></div><div><b>' + ribuan(tTerima) + '</b><span>porsi diterima dari ' + ribuan(tKirim) + '</span></div><div><b>' + masalah.length + '</b><span>kondisi kurang/rusak</span></div></div>' +
        '<p class="kecil mute" style="margin:0">PIC tiap instansi mengonfirmasi dari HP-nya (menu Penerima manfaat). Hasilnya dasar insentif PIC dan indeks layanan.</p>' +
        '<div class="ly-aksi" style="margin-top:4px"><a class="btn" href="#/penilaian/layanan">Indeks layanan</a><a class="btn" href="#/dokumen/harian">BAST & surat jalan</a></div></div>' +
        (dikirim.length ? '<div class="pd-daftar" style="margin-top:12px">' + dikirim.map(function (x) {
          var k = x.penerimaan, kon = k && KON[k.kondisi];
          var diterima = k ? (Number(k.porsi_kecil) || 0) + (Number(k.porsi_besar) || 0) : 0, kurang = k && diterima < x.porsi.kecil + x.porsi.besar;
          return '<div class="kartu pn-ins' + (k ? (kon && k.kondisi !== 'BAIK' ? ' masalah' : ' ok') : '') + '"><div class="pd-ins-atas"><span class="pd-ins-nama"><b>' + esc(x.nama) + '</b>' +
              (k ? A.lencana('Diterima ' + (k.jam_terima || ''), 'hijau') : A.lencana('Belum konfirmasi', 'kuning')) + '</span>' +
              '<span class="pd-ins-jml"><b>' + (x.porsi.kecil + x.porsi.besar) + '</b><span>dikirim ' + x.porsi.kecil + '/' + x.porsi.besar + '</span></span></div>' +
            (k ? '<p class="kecil pn-ket">' + [kon ? 'Kondisi ' + A.lencana(kon[0], kon[1]) : '', 'diterima <b>' + diterima + '</b>' + (kurang ? ' ' + A.lencana('kurang ' + (x.porsi.kecil + x.porsi.besar - diterima), 'merah') : ''),
                k.rasa ? 'rasa ' + k.rasa + '/5' : '', k.kebersihan ? 'kebersihan ' + k.kebersihan + '/5' : '', SISA[k.sisa] || '', k.ompreng_kembali ? 'ompreng kembali ' + k.ompreng_kembali : ''].filter(Boolean).join(' · ') + '</p>' +
              (k.catatan ? '<p class="kecil mute pn-ket">“' + esc(k.catatan) + '”</p>' : '') : '<p class="kecil mute pn-ket">Jam terima biasa: ' + esc(x.jam_terima || '—') + '</p>') + '</div>';
        }).join('') + '</div>' : '');
      var ke = function (tg) { pPenerimaanSemua.t = tg; pPenerimaanSemua(w); };
      $('#pn_k').onclick = function () { ke(hariKerja(t, -1)); }; $('#pn_n').onclick = function () { ke(hariKerja(t, 1)); }; $('#pn_t').onchange = function () { ke(this.value); };
    }, function (e) { P.gagalMuat(w, e, function () { pPenerimaanSemua(w); }); });
  }

  // ================= DOKUMEN =================
  var JENIS_DOK = { BAST: 'BAST', SURAT_JALAN: 'Surat jalan', SURAT_KELUAR: 'Surat keluar', SURAT_MASUK: 'Surat masuk', PERNYATAAN_RELAWAN: 'Pernyataan relawan', PKS_RELAWAN: 'PKS relawan', PKS_PIC: 'SPK instansi', PAKLARING: 'Paklaring', SK_AKTIF: 'Surat keterangan aktif', SERTIFIKAT_RELAWAN: 'Sertifikat relawan', RAPOR_RELAWAN: 'Rapor relawan',
    BA_ORGANOLEPTIK: 'BA organoleptik', BA_TERIMA_BAHAN: 'BA penerimaan bahan', PENGESAHAN_UPAH: 'Pengesahan insentif', LAINNYA: 'Lainnya' };
  var STATUS_DOK = { DRAF: ['Draf', ''], MENUNGGU_TTD: ['Menunggu tanda tangan', 'kuning'], SELESAI: ['Selesai', 'hijau'], BATAL: ['Batal', 'merah'] };
  function vDokumen(main, sub) {
    var ubah = P.bolehUbah('DOKUMEN');
    var tabs = [['ttd', 'Perlu tanda tangan'], ['semua', 'Semua dokumen'], ['formulir', 'Formulir cetak']];
    if (ubah) tabs.push(['harian', 'BAST & surat jalan'], ['buat', 'Buat surat'], ['permintaan', 'Permintaan relawan'], ['masuk', 'Surat masuk'], ['template', 'Template']);
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : 'ttd';
    main.innerHTML = P.tabHtml(tabs, sub, 'dokumen') + '<div id="wadah"></div>';
    P.pasangTab(main);
    var w = $('#wadah');
    if (sub === 'template') return dTemplate(w);
    if (sub === 'permintaan') return P.alat.dPermintaan(w, lihatDok);
    ({ ttd: dTtd, semua: dSemua, formulir: dFormulir, harian: dHarian, buat: dBuat, masuk: dMasuk })[sub](w);
  }
  function dTemplate(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    Promise.all([P.api('daftar', { entitas: 'TEMPLATE_DOKUMEN' }), dataPenanda()]).then(function (x) {
      var r = x[0], dp = x[1];
      w.innerHTML = A.kepalaHal('Template dokumen', 'Isi dan susunan penanda tangan setiap jenis dokumen. Nomor surat otomatis memakai kode template.', '<button class="btn utama" id="tp_t">' + P.ikon('tambah') + ' Template</button>') +
        '<div class="daftar">' + r.baris.map(function (t) {
          return '<button class="item" data-t="' + esc(t.id) + '"><span class="inisial">' + P.ikon('dokumen') + '</span><span class="t"><b>' + esc(t.nama) + '</b><span>' + esc(String(t.penanda_tangan || '').split('|').filter(Boolean).map(function (z) { var a = z.split(':'); return a[0] + (a[1] ? ' (' + a[1].replace(/_/g, ' ').toLowerCase() + ')' : ''); }).join(' · ') || 'tanpa tanda tangan') + '</span></span>' + (t.status !== 'AKTIF' ? P.lencanaStatus(t.status) : '') + '</button>';
        }).join('') + '</div>';
      var ubah = function (t) {
        t = t || { jenis: 'LAINNYA', status: 'AKTIF', penanda_tangan: 'Hormat kami:KEPALA_SPPG' };
        var baris = String(t.penanda_tangan || '').split('|').filter(Boolean).map(function (z) { var a = z.split(':'); return { sebagai: a[0], kode: a[1] || '' }; });
        var kol = r.def.kolom.filter(function (k) { return k.k !== 'penanda_tangan'; });
        var l = P.lembar({ judul: t.id ? t.nama : 'Template baru', isi: kol.map(function (k) { return P.inputKolom(k, t[k.k], r.refs, { awalan: 'tp_' }); }).join('') +
          '<p class="kecil mute">Isian otomatis: {{nama}} {{nik}} {{alamat}} {{divisi}} {{jabatan}} {{instansi}} {{alamat_instansi}} {{sppg}} {{kepala}} {{tanggal_panjang}} {{hari}} {{porsi_kecil}} {{porsi_besar}} {{porsi_total}} {{menu}} {{perihal}} {{tujuan}} {{isi}} {{mulai}} {{selesai}}</p>' +
          '<h3>Penanda tangan</h3><div id="tp_ph"></div><button class="btn kecil" id="tp_tb">' + P.ikon('tambah') + ' Kolom tanda tangan</button>',
          tombol: [{ label: 'Simpan', kelas: 'utama', klik: function (lb, b) {
            baca();
            var data = P.bacaKolom(lb.root, kol, 'tp_'); if (t.id) data.id = t.id;
            data.penanda_tangan = baris.filter(function (x) { return x.sebagai; }).map(function (x) { return x.sebagai.replace(/[:|]/g, ' ') + ':' + x.kode; }).join('|');
            P.sibuk(b, true); P.api('simpan', { entitas: 'TEMPLATE_DOKUMEN', data: data }).then(function () { lb.tutup(); P.toast('Template tersimpan.'); dTemplate(w); }, function (e) { P.sibuk(b, false); P.galat(e); });
          } }] });
        var opsiKode = function (v) {
          return '<option value="">Dipilih saat membuat dokumen</option><optgroup label="Menurut jabatan">' + dp.pj.pejabat.map(function (p) { return '<option value="' + esc(p.kode) + '"' + (p.kode === v ? ' selected' : '') + '>' + esc(p.nama_jabatan) + '</option>'; }).join('') +
            '</optgroup><optgroup label="Menurut dokumen">' + dp.pj.khusus.map(function (p) { return '<option value="' + esc(p.kode) + '"' + (p.kode === v ? ' selected' : '') + '>' + esc(p.nama_jabatan) + '</option>'; }).join('') + '</optgroup>' +
            (v && !dp.pj.pejabat.concat(dp.pj.khusus).some(function (p) { return p.kode === v; }) ? '<option value="' + esc(v) + '" selected>' + esc(({ AKUNTAN: 'Pengawas Keuangan', AHLI_GIZI: 'Pengawas Gizi' })[v] || v) + '</option>' : '');
        };
        function baca() { $$('#tp_ph .baris-bahan', l.root).forEach(function (e) { var i = Number(e.dataset.i); baris[i] = { sebagai: $('[data-k=s]', e).value.trim(), kode: $('[data-k=k]', e).value }; }); }
        function gambar() {
          $('#tp_ph', l.root).innerHTML = baris.map(function (x, i) { return '<div class="baris-bahan ttd2" data-i="' + i + '"><input data-k="s" value="' + esc(x.sebagai) + '" placeholder="Sebagai"><select data-k="k">' + opsiKode(x.kode) + '</select><button class="tombol-ikon" data-h="' + i + '" aria-label="Hapus">' + P.ikon('x') + '</button></div>'; }).join('') || '<p class="kecil mute">Tanpa tanda tangan.</p>';
          $$('[data-h]', l.root).forEach(function (b) { b.onclick = function () { baca(); baris.splice(Number(b.dataset.h), 1); gambar(); }; });
        }
        $('#tp_tb', l.root).onclick = function () { baca(); baris.push({ sebagai: 'Mengetahui', kode: '' }); gambar(); };
        gambar();
      };
      $('#tp_t').onclick = function () { ubah(null); };
      $$('[data-t]', w).forEach(function (b) { b.onclick = function () { ubah(r.baris.filter(function (t) { return t.id === b.dataset.t; })[0]); }; });
    }, function (e) { P.gagalMuat(w, e, function () { dTemplate(w); }); });
  }

  function daftarDok(baris) {
    return '<div class="daftar">' + baris.map(function (x) {
      var st = STATUS_DOK[x.status] || [x.status, ''];
      var ttd = x.pihak.length ? x.pihak.filter(function (p) { return p.status === 'SUDAH'; }).length + '/' + x.pihak.length + ' ttd' : '';
      return '<button class="item" data-d="' + esc(x.id) + '"><span class="inisial">' + P.ikon('dokumen') + '</span><span class="t"><b>' + esc(x.judul || x.perihal || JENIS_DOK[x.jenis]) + '</b><span>' + esc([x.nomor, P.tglIndo(x.tanggal), x.instansi || x.orang || x.tujuan, ttd].filter(Boolean).join(' · ')) + '</span></span>' + A.lencana(st[0], st[1]) + '</button>';
    }).join('') + '</div>';
  }
  function pasangDok(w, segar) { $$('[data-d]', w).forEach(function (b) { b.onclick = function () { lihatDok(b.dataset.d, segar); }; }); }
  function dTtd(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('dokumenDaftar', {}).then(function (r) {
      w.innerHTML = r.perluTtd.length ? A.kepalaHal('Menunggu tanda tangan Anda', r.perluTtd.length + ' dokumen. Ketuk untuk membaca lalu menandatangani.') + daftarDok(r.perluTtd) : P.kosong('Tidak ada yang perlu ditandatangani', 'Dokumen yang meminta tanda tangan Anda akan muncul di sini.');
      pasangDok(w, function () { dTtd(w); });
    }, function (e) { P.gagalMuat(w, e, function () { dTtd(w); }); });
  }
  function dSemua(w) {
    var f = dSemua.f || { jenis: '', dari: A.geser(A.tglLokal(), -30), sampai: '' };
    w.innerHTML = '<div class="baris">' + A.pilihSelect('ds_j', 'Jenis', Object.keys(JENIS_DOK).map(function (k) { return [k, JENIS_DOK[k]]; }), f.jenis, 'Semua jenis') + A.pilihTanggal('ds_d', f.dari, 'Sejak') + '</div><div id="ds_h"><div class="kerangka"></div></div>';
    $('#ds_j').onchange = $('#ds_d').onchange = function () { dSemua.f = { jenis: $('#ds_j').value, dari: $('#ds_d').value }; dSemua(w); };
    P.api('dokumenDaftar', { jenis: f.jenis, dari: f.dari }).then(function (r) {
      $('#ds_h').innerHTML = r.baris.length ? daftarDok(r.baris) : P.kosong('Tidak ada dokumen', '');
      pasangDok(w, function () { dSemua(w); });
    }, function (e) { P.gagalMuat($('#ds_h'), e, function () { dSemua(w); }); });
  }
  function dHarian(w) {
    var t = dHarian.t || A.tglLokal();
    w.innerHTML = '<div class="kartu">' + A.kepalaHal('BAST & surat jalan harian', 'Satu BAST dan satu surat jalan per instansi yang menerima porsi pada tanggal itu. Isi porsi dan menu otomatis. Aman diulang — yang sudah ada tidak digandakan.') +
      '<div class="baris">' + A.pilihTanggal('dh_t', t) + '<button class="btn utama" id="dh_b" style="align-self:flex-end">Buat dokumen</button></div></div><div id="dh_h" style="margin-top:14px"></div>';
    $('#dh_t').onchange = function () { dHarian.t = this.value; dHarian(w); };
    function muat() {
      P.api('dokumenDaftar', { dari: t, sampai: t }).then(function (r) {
        var b = r.baris.filter(function (x) { return x.jenis === 'BAST' || x.jenis === 'SURAT_JALAN'; });
        $('#dh_h').innerHTML = b.length ? daftarDok(b) : '<p class="mute">Belum ada dokumen untuk tanggal ini.</p>';
        pasangDok(w, muat);
      }, P.galat);
    }
    $('#dh_b').onclick = function () {
      var b = this; P.sibuk(b, true);
      P.api('dokumenHarian', { tanggal: $('#dh_t').value }).then(function (r) { P.sibuk(b, false); P.toast(r.dibuat + ' dokumen dibuat' + (r.sudahAda ? ', ' + r.sudahAda + ' sudah ada' : '') + '.'); muat(); }, function (e) { P.sibuk(b, false); P.galat(e); });
    };
    muat();
  }

  var ORANG_CACHE = null;
  function semuaOrang() {
    if (ORANG_CACHE) return Promise.resolve(ORANG_CACHE);
    return P.api('orangPilihan').then(function (x) { ORANG_CACHE = x; setTimeout(function () { ORANG_CACHE = null; }, 120000); return x; });
  }
  var PJ_CACHE = null;
  function dataPenanda() {
    if (PJ_CACHE) return Promise.resolve(PJ_CACHE);
    return Promise.all([P.api('pejabatDaftar'), semuaOrang()]).then(function (x) { PJ_CACHE = { pj: x[0], org: x[1] }; setTimeout(function () { PJ_CACHE = null; }, 120000); return PJ_CACHE; });
  }
  /** Pilihan penanda tangan: menurut jabatan (k:KODE), orang tertentu (o:ID), atau nama manual (m:). */
  function opsiPenanda(d, nilai, tanpaKosong) {
    var pj = d.pj.pejabat.map(function (x) { return ['k:' + x.kode, x.nama_jabatan + (x.nama ? ' — ' + x.nama + (x.digital ? '' : ' (ttd basah)') : ' — belum diatur')]; });
    var kh = d.pj.khusus.map(function (x) { return ['k:' + x.kode, x.nama_jabatan]; });
    var og = function (label, a) { return '<optgroup label="' + esc(label) + '">' + a.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === nilai ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</optgroup>'; };
    return (tanpaKosong ? '' : '<option value="">' + (tanpaKosong === false ? 'Dipilih saat membuat dokumen' : 'Pilih penanda tangan') + '</option>') +
      og('Menurut jabatan', pj) + og('Menurut dokumen', kh) + og('Orang tertentu', d.org.map(function (o) { return ['o:' + o.id, o.nama + ' — ' + o.ket]; })) +
      '<option value="m:"' + (nilai === 'm:' ? ' selected' : '') + '>Tulis nama sendiri (tanpa akun)</option>';
  }
  function bacaPenanda(v, nama) {
    if (/^k:/.test(v)) return { kode: v.slice(2) };
    if (/^o:/.test(v)) return { orang_id: v.slice(2) };
    if (v === 'm:') return { nama: nama || '' };
    return null;
  }

  function opsiOrang(daftar, nilai) { return '<option value="">Pilih orang</option>' + daftar.map(function (o) { return '<option value="' + esc(o.id) + '"' + (o.id === nilai ? ' selected' : '') + '>' + esc(o.nama) + ' — ' + esc(o.ket) + '</option>'; }).join(''); }

  function dBuat(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    Promise.all([P.api('dokumenDaftar', { jenis: '__' }), dataPenanda(), P.api('daftar', { entitas: 'INSTANSI' })]).then(function (x) {
      var tpl = x[0].template.filter(function (t) { return ['BAST', 'SURAT_JALAN'].indexOf(t.jenis) < 0; }), dp = x[1], org = dp.org, ins = x[2].baris;
      var pihak = [];
      w.innerHTML = '<div class="kartu"><h2 style="margin-top:0">Buat surat / dokumen</h2>' + A.pilihSelect('db_t', 'Template', tpl, (tpl.filter(function (t) { return t.jenis === 'SURAT_KELUAR'; })[0] || {}).id) +
        A.pilihTanggal('db_tg', A.tglLokal()) +
        '<div id="db_umum"><label class="f"><span>Perihal</span><input id="db_p"></label><label class="f"><span>Kepada</span><input id="db_k" placeholder="mis. Kepala Desa Sukamaju"></label><label class="f"><span>Isi surat</span><textarea id="db_i" rows="6"></textarea></label></div>' +
        '<div id="db_org" hidden><label class="f"><span class="wajib">Orang (relawan / PIC)</span><select id="db_o">' + opsiOrang(org, '') + '</select></label></div>' +
        '<div id="db_ins" hidden>' + A.pilihSelect('db_in', 'Instansi', ins, '', 'Pilih instansi') + '</div>' +
        '<div id="db_p2" hidden class="kartu" style="margin:8px 0;padding:10px"><b>Pihak Kedua</b><p class="kecil mute" style="margin:2px 0 6px">Terisi otomatis dari instansi yang dipilih (kepala sekolah / ketua Posyandu, atau PIC). Bisa diubah.</p>' +
          '<select id="db_p2s" aria-label="Pihak kedua"></select><div class="baris"><label class="f" style="flex:1"><span>Nama</span><input id="db_p2n"></label><label class="f" style="flex:1"><span>Jabatan</span><input id="db_p2j" placeholder="mis. Kepala Sekolah, Guru, Kader"></label></div></div>' +
        '<div id="db_masa" hidden class="baris"><label class="f" style="flex:1"><span>Mulai kerja sama</span><input id="db_m" placeholder="1 Januari 2027"></label><label class="f" style="flex:1"><span>Selesai</span><input id="db_s" placeholder="31 Desember 2027"></label></div>' +
        '<h3>Penanda tangan</h3><p class="kecil mute">Pilih menurut jabatan (Kepala SPPG, Asisten Lapangan, Pengawas Gizi, Pengawas Keuangan, PIC, kepala sekolah), orang tertentu, atau tulis nama. Kosongkan untuk memakai susunan template.</p><div id="db_ph"></div><button class="btn kecil" id="db_tp">' + P.ikon('tambah') + ' Atur penanda tangan</button>' +
        '<h3>Lampiran</h3><input type="file" id="db_l" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"><p class="kecil mute">Maks. 5 MB per berkas. Lampiran bisa diunduh dari dokumen.</p>' +
        '<button class="btn utama penuh" id="db_ok" style="margin-top:12px">Buat dokumen</button></div>';
      function tplPilih() { return tpl.filter(function (t) { return t.id === $('#db_t').value; })[0] || {}; }
      function pilihanPihak2() {
        var i = ins.filter(function (x) { return x.id === $('#db_in').value; })[0];
        if (!i) { $('#db_p2s').innerHTML = '<option value="">Pilih instansi dulu</option>'; $('#db_p2n').value = $('#db_p2j').value = ''; return; }
        var pos = i.jenis === 'POSYANDU', op = [];
        if (i.kepala_nama) op.push({ nama: i.kepala_nama, jabatan: pos ? 'Ketua Posyandu' : 'Kepala Sekolah', id: '' });
        org.forEach(function (o) { (o.pic || []).forEach(function (pc) { if (pc.instansi_id === i.id) op[pc.utama ? 'unshift' : 'push']({ nama: o.nama, jabatan: pc.jabatan || 'PIC', id: o.id }); }); });
        if (i.kepala_nama && op[0] && op[0].id) op.sort(function (a, b) { return (a.id ? 1 : 0) - (b.id ? 1 : 0); });
        dBuat.p2 = op;
        $('#db_p2s').innerHTML = op.map(function (o, k) { return '<option value="' + k + '">' + esc(o.nama + ' — ' + o.jabatan) + '</option>'; }).join('') + '<option value="m">Tulis sendiri</option>';
        isiPihak2();
      }
      function isiPihak2() { var o = (dBuat.p2 || [])[$('#db_p2s').value]; $('#db_p2n').value = o ? o.nama : ''; $('#db_p2j').value = o ? o.jabatan : ''; }
      function sesuaikan() {
        var j = tplPilih().jenis;
        $('#db_org').hidden = ['PKS_RELAWAN', 'PERNYATAAN_RELAWAN'].indexOf(j) < 0;
        $('#db_ins').hidden = j !== 'PKS_PIC';
        $('#db_p2').hidden = j !== 'PKS_PIC';
        if (j === 'PKS_PIC') { pilihanPihak2(); if (!$('#db_s').value) $('#db_s').value = '31 Desember ' + ($('#db_tg').value || A.tglLokal()).slice(0, 4); $('#db_m').placeholder = 'kosongkan = tanggal mulai MBG instansi'; }
        $('#db_masa').hidden = ['PKS_RELAWAN', 'PKS_PIC'].indexOf(j) < 0;
        $('#db_umum').hidden = ['SURAT_KELUAR', 'LAINNYA'].indexOf(j) < 0;
        $('#db_ph').dataset.bawaan = tplPilih().penanda_tangan || '';
        gambarPihak();
      }
      function bacaPihak() { $$('#db_ph .baris-bahan').forEach(function (r) { var i = Number(r.dataset.i); pihak[i].sebagai = $('[data-k=sebagai]', r).value; pihak[i].pilih = $('[data-k=pilih]', r).value; pihak[i].teks = $('[data-k=teks]', r).value; }); }
      function gambarPihak() {
        $('#db_ph').innerHTML = pihak.length ? pihak.map(function (p, i) {
          return '<div class="baris-bahan ttd" data-i="' + i + '"><input data-k="sebagai" value="' + esc(p.sebagai) + '" placeholder="Sebagai (mis. Mengetahui)"><select data-k="pilih" aria-label="Penanda tangan">' + opsiPenanda(dp, p.pilih) + '</select>' +
            '<input data-k="teks" value="' + esc(p.teks || '') + '" placeholder="' + (p.pilih === 'm:' ? 'Nama lengkap' : 'Jabatan (opsional)') + '"><button class="tombol-ikon" data-h="' + i + '" aria-label="Hapus">' + P.ikon('x') + '</button></div>';
        }).join('') : '<p class="kecil">Susunan template: ' + esc(($('#db_ph').dataset.bawaan || '-').split('|').map(function (s) { return s.split(':')[0] + (s.split(':')[1] ? ' (' + s.split(':')[1].replace(/_/g, ' ').toLowerCase() + ')' : ''); }).join(', ')) + '</p>';
        $$('#db_ph [data-h]').forEach(function (b) { b.onclick = function () { bacaPihak(); pihak.splice(Number(b.dataset.h), 1); gambarPihak(); }; });
        $$('#db_ph [data-k=pilih]').forEach(function (s2) { s2.onchange = function () { bacaPihak(); gambarPihak(); }; });
      }
      $('#db_t').onchange = sesuaikan;
      $('#db_in').onchange = pilihanPihak2; $('#db_p2s').onchange = isiPihak2;
      if (dBuat.pre) { var pre = dBuat.pre; dBuat.pre = null; var tp = tpl.filter(function (t) { return t.jenis === pre.jenis; })[0]; if (tp) $('#db_t').value = tp.id; if (pre.instansi) $('#db_in').value = pre.instansi; }
      $('#db_tp').onclick = function () {
        bacaPihak();
        if (!pihak.length) ($('#db_ph').dataset.bawaan || '').split('|').filter(Boolean).forEach(function (x) { var a = x.split(':'); pihak.push({ sebagai: a[0], pilih: a[1] ? 'k:' + a[1] : '', teks: '' }); });
        else pihak.push({ sebagai: 'Mengetahui', pilih: '', teks: '' });
        gambarPihak();
      };
      $('#db_ok').onclick = function () {
        bacaPihak();
        var b = this, t = tplPilih(), fl = Array.prototype.slice.call($('#db_l').files || []);
        var pihakKirim = pihak.map(function (p) { var x = bacaPenanda(p.pilih, p.teks); if (!x) return null; x.sebagai = p.sebagai; if (p.pilih !== 'm:' && p.teks) x.jabatan = p.teks; return x; });
        if (pihakKirim.some(function (x) { return !x || (x.nama !== undefined && !x.nama); })) return P.toast('Lengkapi setiap penanda tangan (pilih, atau tulis nama).', true);
        if (!$('#db_org').hidden && !$('#db_o').value) return P.toast('Pilih orangnya.', true);
        if (!$('#db_ins').hidden && !$('#db_in').value) return P.toast('Pilih instansinya.', true);
        var p2 = !$('#db_p2').hidden ? (dBuat.p2 || [])[$('#db_p2s').value] : null;
        P.sibuk(b, true);
        fl.reduce(function (pr, f) { return pr.then(function (ids) { return A.bacaBerkas(f, { kecilkan: true, sisi: 1600 }).then(function (bk) { bk.tujuan = 'LAMPIRAN'; return P.api('berkasUnggah', bk); }).then(function (r) { return ids.concat([r.id]); }); }); }, Promise.resolve([]))
          .then(function (lamp) {
            return P.api('dokumenBuat', { template_id: t.id, jenis: t.jenis, tanggal: $('#db_tg').value, perihal: $('#db_p').value, tujuan: $('#db_k').value, isi: $('#db_i').value,
              orang_id: $('#db_org').hidden ? '' : $('#db_o').value, instansi_id: $('#db_ins').hidden ? '' : $('#db_in').value,
              data: { mulai: $('#db_m').value, selesai: $('#db_s').value, nama_pihak2: $('#db_p2').hidden ? '' : $('#db_p2n').value.trim(), jabatan_pihak2: $('#db_p2').hidden ? '' : $('#db_p2j').value.trim(),
                pihak2_orang_id: p2 && p2.id && p2.nama === $('#db_p2n').value.trim() ? p2.id : '' }, pihak: pihakKirim.length ? pihakKirim : null, lampiran: lamp });
          }).then(function (r) { P.toast('Dokumen dibuat.'); lihatDok(r.id, function () { location.hash = '#/dokumen/semua'; }); P.sibuk(b, false); }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
      sesuaikan();
    }, function (e) { P.gagalMuat(w, e, function () { dBuat(w); }); });
  }
  function dMasuk(w) {
    w.innerHTML = '<div class="kartu"><h2 style="margin-top:0">Catat surat masuk</h2>' + A.pilihTanggal('dm_t', A.tglLokal(), 'Tanggal diterima') +
      '<label class="f"><span>Nomor surat</span><input id="dm_n"></label><label class="f"><span class="wajib">Perihal</span><input id="dm_p"></label><label class="f"><span>Pengirim</span><input id="dm_k"></label>' +
      '<label class="f"><span>Ringkasan / disposisi</span><textarea id="dm_i"></textarea></label><span id="dm_dp"></span><label class="f"><span>Pindaian surat</span><input type="file" id="dm_f" accept="image/*,.pdf"></label>' +
      '<button class="btn utama penuh" id="dm_ok">Simpan</button></div><div id="dm_h" style="margin-top:14px"></div>';
    P.api('peranDaftar').then(function (r) { $('#dm_dp').innerHTML = A.pilihSelect('dm_d', 'Disposisi ke peran', r.peran.map(function (p) { return [p.kode, p.nama]; }), '', '— tidak ada —'); }, function () {});
    function muat() { P.api('dokumenDaftar', { arah: 'MASUK' }).then(function (r) { $('#dm_h').innerHTML = r.baris.length ? '<h3>Surat masuk</h3>' + daftarDok(r.baris) : ''; pasangDok(w, muat); }, P.galat); }
    $('#dm_ok').onclick = function () {
      var b = this, f = $('#dm_f').files[0]; P.sibuk(b, true);
      (f ? A.bacaBerkas(f, { sisi: 1800 }) : Promise.resolve(null)).then(function (bk) {
        return P.api('suratSimpan', { arah: 'MASUK', tanggal: $('#dm_t').value, nomor: $('#dm_n').value, perihal: $('#dm_p').value, pengirim: $('#dm_k').value, isi: $('#dm_i').value, disposisi_peran: $('#dm_d') ? $('#dm_d').value : '', berkas: bk });
      }).then(function () { P.toast('Surat masuk tercatat.'); dMasuk(w); }, function (e) { P.sibuk(b, false); P.galat(e); });
    };
    muat();
  }

  /** Isi dokumen bertanda sederhana — sama dengan server (uraiIsi_): **tebal**, "|Label|Nilai", "1. teks". */
  function uraiIsi(teks) {
    var blok = [];
    String(teks || '').replace(/\r/g, '').split('\n').forEach(function (l) {
      var m;
      if (/^#\|/.test(l)) { var g = l.slice(2).split('|'), ak = blok[blok.length - 1]; if (ak && ak.jenis === 'grid') ak.baris.push(g); else blok.push({ jenis: 'grid', baris: [g] }); return; }
      if (/^\|/.test(l)) { var c = l.slice(1).split('|'), b = { jenis: 'baris', label: c[0], nilai: c.slice(1).join('|') }, akhir = blok[blok.length - 1]; if (akhir && akhir.jenis === 'tabel') akhir.baris.push(b); else blok.push({ jenis: 'tabel', baris: [b] }); }
      else if ((m = l.match(/^(\d+)\.\s+(.*)$/))) blok.push({ jenis: 'no', no: m[1], teks: m[2] });
      else if (!l.trim()) blok.push({ jenis: 'jeda' });
      else blok.push({ jenis: 'p', teks: l });
    });
    return blok;
  }
  A.uraiIsi = uraiIsi;
  function isiHtml(teks) {
    var tebal = function (x) { return String(x || '').split('**').map(function (y, i) { return i % 2 ? '<b>' + esc(y) + '</b>' : esc(y); }).join(''); };
    return '<div class="isi-dok2">' + uraiIsi(teks).map(function (b) {
      if (b.jenis === 'grid') return '<div class="gulir"><table class="isi-grid">' + b.baris.map(function (r, i) { return '<tr>' + r.map(function (s, j) { var tag = i ? 'td' : 'th', kanan = i && j && /^[\d.,\sRp*-]+$/.test(s); return '<' + tag + (kanan ? ' style="text-align:right"' : '') + '>' + tebal(s) + '</' + tag + '>'; }).join('') + '</tr>'; }).join('') + '</table></div>';
      if (b.jenis === 'tabel') return '<table class="isi-label">' + b.baris.map(function (r) { return '<tr><td>' + tebal(r.label) + '</td><td>:</td><td>' + tebal(r.nilai) + '</td></tr>'; }).join('') + '</table>';
      if (b.jenis === 'no') return '<div class="isi-no"><span>' + esc(b.no) + '.</span><div>' + tebal(b.teks) + '</div></div>';
      if (b.jenis === 'jeda') return '<div class="isi-jeda"></div>';
      return '<p>' + tebal(b.teks) + '</p>';
    }).join('') + '</div>';
  }
  /** 1.48: dokumen sertifikat tampil berbentuk sertifikat (bingkai, nama besar), sama dengan PDF-nya. */
  function htmlSertifikat(v) {
    var d = v.dokumen, s = v.sppg, t = v.tampil || { verif: 'KODE', stempelMm: 40 };
    var b = String(d.isi || '').replace(/\r/g, '').split('\n'), i = 0, buka = '', nama = '';
    while (i < b.length && !b[i].trim()) i++;
    if (i < b.length && /^(diberikan|dianugerahkan|diserahkan)\s+kepada/i.test(b[i].trim())) { buka = b[i].trim(); i++; }
    while (i < b.length && !b[i].trim()) i++;
    if (buka && i < b.length) { nama = b[i].trim().replace(/\*\*/g, ''); i++; }
    var sub = String(d.judul || '').split('\n')[0].replace(/^\s*SERTIFIKAT\s*/i, '');
    return '<div class="sertifikat"><div class="srt-dalam"><div class="srt-atas">' + (s.logo ? '<img src="' + esc(s.logo) + '" alt="">' : '') + '<div><small>BADAN GIZI NASIONAL</small><b>' + esc(s.nama) + '</b>' + (s.yayasan ? '<small>' + esc(s.yayasan) + '</small>' : '') + '</div></div>' +
      '<div class="srt-judul">SERTIFIKAT</div>' + (sub ? '<div class="srt-sub">' + esc(sub.toUpperCase()) + '</div>' : '') + '<div class="srt-no">Nomor: ' + esc(d.nomor || '') + '</div>' +
      '<div class="srt-buka">' + esc(buka || 'Diberikan kepada') + '</div><div class="srt-nama">' + esc(nama) + '</div>' +
      '<div class="srt-isi">' + b.slice(i).join('\n').trim().split(/\n{2,}/).map(function (p) { return '<p>' + esc(p.replace(/\n/g, ' ')) + '</p>'; }).join('') + '</div>' +
      '<div class="srt-tgl">' + esc(d.tanggal_panjang || '') + '</div>' +
      '<div class="srt-ttd">' + v.pihak.map(function (p) { return '<div><div class="ttd-gbr">' + (p.stempel ? '<img class="ttd-stp" src="' + p.stempel + '" alt="Stempel" style="--stp:' + (t.stempelMm || 40) + '">' : '') + (p.gambar ? '<img src="' + p.gambar + '" alt="Tanda tangan">' : '') + '</div><b>' + esc(p.nama || '') + '</b><small>' + esc(p.jabatan || p.sebagai || '') + '</small></div>'; }).join('') + '</div>' +
      (d.kode && t.verif !== 'TIDAK' ? '<div class="dok-verif">' + ((t.verif === 'QR' || t.verif === 'KEDUANYA') && t.tautan ? '<span class="dok-qr" data-qr="' + esc(t.tautan) + '"></span>' : '') + '<p class="kecil mute">' + (t.verif === 'QR' && t.tautan ? 'Pindai untuk memeriksa keaslian' : 'Kode verifikasi: <b>' + esc(d.kode) + '</b>') + '</p></div>' : '') + '</div></div>';
  }
  function htmlDok(v) {
    if (/SERTIFIKAT/i.test(String(v.dokumen.jenis || '')) || /^\s*SERTIFIKAT\b/i.test(String(v.dokumen.judul || ''))) return htmlSertifikat(v);
    var d = v.dokumen, s = v.sppg, t = v.tampil || { verif: 'KODE', stempelMm: 40 };
    return '<div class="kertas">' + (v.kop ? '<div class="kop-dinamis">' + v.kop + '</div><div style="display:none">' : '') + '<div class="kop">' + (s.logo ? '<img src="' + esc(s.logo) + '" alt="">' : '') + '<div><b>' + esc(s.nama) + '</b><br><span>' + esc(s.alamat || '') + (s.telepon ? ' · ' + esc(P.hpTampil(s.telepon)) : '') + (s.id_sppg ? '<br>ID SPPG ' + esc(s.id_sppg) : '') + '</span></div></div>' + (v.kop ? '</div>' : '') +
      '<h3 class="judul-dok">' + String(d.judul || '').split('\n').map(function (j, i) { return i ? '<small>' + esc(j) + '</small>' : /\n/.test(d.judul) ? '<u>' + esc(j) + '</u>' : esc(j); }).join('') + '</h3>' + (d.nomor ? '<p class="no-dok">Nomor: ' + esc(d.nomor) + '</p>' : '') +
      (d.tujuan && d.arah === 'KELUAR' ? '<p>Kepada Yth. ' + esc(d.tujuan) + '</p>' : d.arah === 'MASUK' ? '<p>Dari: ' + esc(d.tujuan || '-') + '</p>' : '') +
      isiHtml(d.isi) + '<p style="text-align:right">' + esc(d.tanggal_panjang) + '</p>' +
      (v.pihak.length ? '<div class="ttd-baris">' + v.pihak.map(function (p) {
        return '<div class="ttd-kotak"><span>' + esc(p.sebagai) + '</span><div class="ttd-gbr">' + (p.stempel ? '<img class="ttd-stp" src="' + p.stempel + '" alt="Stempel" style="--stp:' + (t.stempelMm || 40) + '">' : '') + (p.gambar ? '<img src="' + p.gambar + '" alt="Tanda tangan">' : p.kode === 'PIHAK_KEDUA' ? '<span class="meterai">Meterai<br>Rp10.000</span>' : '') + '</div><b><u>' + esc(p.nama || '……………') + '</u></b><small>' + esc(p.jabatan || '') + '</small>' +
          (p.waktu && t.ketTtd ? '<small class="mute">' + (p.cara === 'BASAH' ? 'Ttd basah dicatat ' : 'Ditandatangani digital ') + esc(p.waktu) + '</small>' : '') +
          (p.berkas_id ? '<button class="tautan kecil" data-bk="' + esc(p.berkas_id) + '">Lihat pindaian</button>' : '') + '</div>';
      }).join('') + '</div>' : '') + (d.kode && t.verif !== 'TIDAK' ? '<div class="dok-verif">' + ((t.verif === 'QR' || t.verif === 'KEDUANYA') && t.tautan ? '<span class="dok-qr" data-qr="' + esc(t.tautan) + '"></span>' : '') +
        '<p class="kecil mute">' + (t.verif === 'QR' && t.tautan ? 'Pindai untuk memeriksa keaslian dokumen' : 'Kode verifikasi: <b>' + esc(d.kode) + '</b>') + '</p></div>' : '') + '</div>';
  }
  P.alat.lihatDok = function (id, segar) { lihatDok(id, segar); };
  function lihatDok(id, segar) {
    P.api('dokumenLihat', { id: id }).then(function (v) {
      var d = v.dokumen, saya = v.pihak.filter(function (p) { return p.saya && p.status === 'MENUNGGU'; })[0];
      var tombol = [];
      if (d.lampiran.length) tombol.push({ label: 'Lampiran (' + d.lampiran.length + ')', klik: function () { d.lampiran.forEach(function (x) { A.unduhBerkas(x); }); } });
      if (d.arah !== 'MASUK') tombol.push({ label: 'Unduh Word', klik: function (l, b) { P.sibuk(b, true); P.api('dokumenWord', { id: d.id }).then(function (f) { return A.unduhDocx(f); }).then(function () { P.sibuk(b, false); }, function (e) { P.sibuk(b, false); P.galat(e); }); } });
      if (d.arah !== 'MASUK') tombol.push({ label: 'Unduh PDF', klik: function (l, b) { P.sibuk(b, true); P.api('dokumenPdf', { id: d.id }).then(function (f) { P.sibuk(b, false); A.unduhBase64(f.nama, 'application/pdf', f.data); }, function (e) { P.sibuk(b, false); P.galat(e); }); } });
      if (v.bolehUbah && d.status !== 'BATAL') tombol.push({ label: v.pihak.some(function (p) { return p.status !== 'SUDAH' && !p.digital; }) ? 'Penanda tangan & ttd basah' : 'Atur penanda tangan', klik: function (l) { l.tutup(); aturPihak(v, segar); } });
      if (v.bolehUbah && d.status !== 'BATAL') tombol.push({ label: 'Batalkan', kelas: 'bahaya', klik: function (l) {
        P.lembar({ judul: 'Batalkan dokumen', isi: '<label class="f"><span class="wajib">Alasan</span><textarea id="bt_a"></textarea></label>', tombol: [{ label: 'Batalkan', kelas: 'utama bahaya', klik: function (l2, b) { P.sibuk(b, true); P.api('dokumenBatal', { id: d.id, alasan: $('#bt_a', l2.root).value }).then(function () { l2.tutup(); l.tutup(); segar && segar(); }, function (e) { P.sibuk(b, false); P.galat(e); }); } }] });
      } });
      if (saya && d.status === 'MENUNGGU_TTD') tombol.push({ label: 'Tanda tangani', kelas: 'utama', klik: function (l) { l.tutup(); tandaTangani(saya, d, segar); } });
      var lbd = P.lembar({ judul: JENIS_DOK[d.jenis] || 'Dokumen', isi: '<div class="baris antara" style="margin-bottom:8px">' + A.lencana((STATUS_DOK[d.status] || [d.status])[0], (STATUS_DOK[d.status] || [])[1]) + '<span class="kecil mute">' + v.pihak.filter(function (p) { return p.status === 'SUDAH'; }).length + ' dari ' + v.pihak.length + ' sudah tanda tangan</span></div>' + htmlDok(v), tombol: tombol });
      $$('[data-bk]', lbd.root).forEach(function (b) { b.onclick = function () { A.unduhBerkas(b.dataset.bk); }; });
      $$('[data-qr]', lbd.root).forEach(function (q) { A.qrSvg(q.dataset.qr, 84).then(function (svg) { q.innerHTML = svg; }); });
    }, P.galat);
  }
  function aturPihak(v, segar) {
    dataPenanda().then(function (dp) {
      var l = P.lembar({ judul: 'Penanda tangan', isi: '<p class="kecil mute">Ganti siapa yang menandatangani menurut jabatan, orang, atau nama. Yang tidak punya akun (mis. kepala sekolah, pengawas dari luar) menandatangani di kertas; catat dengan tombol "Sudah ttd basah".</p>' + v.pihak.map(function (p) {
        return '<div class="kartu" style="margin-bottom:8px"><div class="baris antara"><b>' + esc(p.sebagai) + '</b>' + A.lencana(p.status === 'SUDAH' ? (p.cara === 'BASAH' ? 'Ttd basah' : 'Ttd digital') : p.digital ? 'Menunggu (digital)' : 'Menunggu (ttd basah)', p.status === 'SUDAH' ? 'hijau' : 'kuning') + '</div>' +
          '<p class="kecil" style="margin:4px 0">' + esc(p.nama || '— belum ada nama —') + (p.jabatan ? ' · ' + esc(p.jabatan) : '') + '</p>' +
          (p.status === 'SUDAH' ? '' : '<select data-p="' + esc(p.id) + '">' + opsiPenanda(dp, '') + '</select><input data-t="' + esc(p.id) + '" placeholder="Jabatan (opsional) / nama bila tulis sendiri" style="margin-top:6px">' +
            '<div class="baris" style="margin-top:6px"><button class="btn kecil" data-s="' + esc(p.id) + '">Ganti</button>' + (!p.digital ? '<button class="btn kecil utama" data-b="' + esc(p.id) + '">Sudah ttd basah</button>' : '') + '<button class="btn kecil bahaya" data-hp="' + esc(p.id) + '">Hapus kolom</button></div>') + '</div>';
      }).join('') + '<h3>Tambah kolom</h3><input id="ap_sb" placeholder="Sebagai (mis. Mengetahui)"><select id="ap_o" style="margin-top:6px">' + opsiPenanda(dp, '') + '</select><input id="ap_j" placeholder="Jabatan (opsional) / nama bila tulis sendiri" style="margin-top:6px"><button class="btn kecil" id="ap_t" style="margin-top:6px">Tambah</button>',
        tombol: [{ label: 'Selesai', kelas: 'utama', klik: function (lb) { lb.tutup(); lihatDok(v.dokumen.id, segar); } }] });
      var ulang = function () { l.tutup(); PJ_CACHE = null; P.api('dokumenLihat', { id: v.dokumen.id }).then(function (v2) { aturPihak(v2, segar); }); };
      var kirim = function (d, b) { P.sibuk(b, true); d.dokumen_id = v.dokumen.id; P.api('dokumenPihak', d).then(function () { P.toast('Tersimpan.'); ulang(); }, function (e) { P.sibuk(b, false); P.galat(e); }); };
      var dariPilihan = function (pilih, teks) { var x = bacaPenanda(pilih, teks); if (x && pilih !== 'm:' && teks) x.jabatan = teks; return x; };
      $$('[data-s]', l.root).forEach(function (b) { b.onclick = function () {
        var x = dariPilihan($('[data-p="' + b.dataset.s + '"]', l.root).value, $('[data-t="' + b.dataset.s + '"]', l.root).value);
        if (!x) return P.toast('Pilih penanda tangan.', true); x.id = b.dataset.s; kirim(x, b);
      }; });
      $$('[data-hp]', l.root).forEach(function (b) { b.onclick = function () { kirim({ hapus_id: b.dataset.hp }, b); }; });
      $$('[data-b]', l.root).forEach(function (b) { b.onclick = function () {
        P.lembar({ judul: 'Catat tanda tangan basah', isi: '<p class="kecil">Pastikan dokumen cetak sudah ditandatangani. Lampirkan foto halaman bertanda tangan (disarankan).</p><input type="file" id="tb_f" accept="image/*" capture="environment">',
          tombol: [{ label: 'Catat', kelas: 'utama', klik: function (l2, b2) {
            var f = $('#tb_f', l2.root).files[0]; P.sibuk(b2, true);
            (f ? A.bacaBerkas(f, { sisi: 1600 }) : Promise.resolve(null)).then(function (bk) { return P.api('dokumenTtdBasah', { pihak_id: b.dataset.b, berkas: bk }); })
              .then(function (r) { l2.tutup(); P.toast(r.selesai ? 'Tercatat. Dokumen lengkap.' : 'Tercatat.'); ulang(); }, function (e) { P.sibuk(b2, false); P.galat(e); });
          } }] });
      }; });
      $('#ap_t', l.root).onclick = function () {
        var x = dariPilihan($('#ap_o', l.root).value, $('#ap_j', l.root).value);
        if (!x) return P.toast('Pilih penanda tangan.', true);
        x.sebagai = $('#ap_sb', l.root).value || 'Mengetahui'; kirim(x, this);
      };
    }, P.galat);
  }

  // ---------- tanda tangan digital ----------
  function padTtd(wadah) {
    wadah.innerHTML = '<canvas class="pad-ttd" width="600" height="220" aria-label="Area tanda tangan"></canvas><div class="baris antara"><span class="kecil mute">Tanda tangani dengan jari di kotak.</span><button class="tautan" type="button" data-bersih>Hapus</button></div>';
    var c = $('canvas', wadah), x = c.getContext('2d'), gambar = false, ada = false, akhir = null;
    x.lineWidth = 3.2; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#0b1f4d';
    function titik(e) { var r = c.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return [(t.clientX - r.left) * c.width / r.width, (t.clientY - r.top) * c.height / r.height]; }
    function mulai(e) { e.preventDefault(); gambar = true; akhir = titik(e); }
    function gerak(e) { if (!gambar) return; e.preventDefault(); var p = titik(e); x.beginPath(); x.moveTo(akhir[0], akhir[1]); x.lineTo(p[0], p[1]); x.stroke(); akhir = p; ada = true; }
    function henti() { gambar = false; }
    c.addEventListener('pointerdown', mulai); c.addEventListener('pointermove', gerak); window.addEventListener('pointerup', henti);
    c.style.touchAction = 'none';
    $('[data-bersih]', wadah).onclick = function () { x.clearRect(0, 0, c.width, c.height); ada = false; };
    return {
      kosong: function () { return !ada; },
      png: function () {
        // potong ke area bertinta supaya kecil
        var d = x.getImageData(0, 0, c.width, c.height).data, a = c.width, b = c.height, kn = 0, bw = 0;
        for (var yy = 0; yy < c.height; yy++) for (var xx = 0; xx < c.width; xx++) if (d[(yy * c.width + xx) * 4 + 3]) { a = Math.min(a, xx); b = Math.min(b, yy); kn = Math.max(kn, xx); bw = Math.max(bw, yy); }
        var o = document.createElement('canvas'), pad = 6; o.width = Math.max(10, kn - a + pad * 2); o.height = Math.max(10, bw - b + pad * 2);
        o.getContext('2d').drawImage(c, a - pad, b - pad, o.width, o.height, 0, 0, o.width, o.height);
        var s = o; if (o.width > 400) { s = document.createElement('canvas'); s.width = 400; s.height = Math.round(o.height * 400 / o.width); s.getContext('2d').drawImage(o, 0, 0, s.width, s.height); }
        return s.toDataURL('image/png');
      }
    };
  }
  function tandaTangani(pihak, d, segar) {
    P.api('ttdSaya').then(function (t) {
      var pad = null;
      var l = P.lembar({ judul: 'Tanda tangani', isi: '<p class="kecil">' + esc(d.judul) + '<br><span class="mute">' + esc(d.nomor || '') + ' · sebagai ' + esc(pihak.sebagai) + '</span></p>' +
        (t.ada ? '<div class="ttd-simpan"><img src="' + t.gambar + '" alt="Tanda tangan tersimpan"></div><button class="tautan kecil" id="tt_baru">Pakai tanda tangan baru</button><div id="tt_pad" hidden></div>' : '<div id="tt_pad"></div><label class="centang-kecil"><input type="checkbox" id="tt_sv" checked> Simpan untuk dokumen berikutnya</label>') +
        '<label class="f" style="margin-top:10px"><span class="wajib">Kata sandi Anda (konfirmasi)</span><input type="password" id="tt_s" autocomplete="current-password"></label><p class="kecil mute">Dengan menandatangani, Anda menyetujui isi dokumen. Waktu dan akun Anda tercatat.</p>',
        tombol: [{ label: 'Tanda tangani', kelas: 'utama', klik: function (lb, b) {
          var data = { pihak_id: pihak.id, sandi: $('#tt_s', lb.root).value };
          if (pad && !$('#tt_pad', lb.root).hidden) { if (pad.kosong()) return P.toast('Buat tanda tangan di kotak.', true); data.gambar = pad.png(); data.simpanTtd = !t.ada ? $('#tt_sv', lb.root).checked : true; }
          P.sibuk(b, true);
          P.api('dokumenTandaTangan', data).then(function (r) { lb.tutup(); P.toast(r.selesai ? 'Ditandatangani. Dokumen lengkap.' : 'Ditandatangani.'); lihatDok(d.id, segar); segar && segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
        } }] });
      if (!t.ada) pad = padTtd($('#tt_pad', l.root));
      var bb = $('#tt_baru', l.root); if (bb) bb.onclick = function () { $('#tt_pad', l.root).hidden = false; $('.ttd-simpan', l.root).hidden = true; bb.hidden = true; pad = padTtd($('#tt_pad', l.root)); };
    }, P.galat);
  }
  P.SAYA.push(function (main) {
    var w = $('#saya_ext', main); if (!w) return;
    w.innerHTML = '<div class="kartu" style="margin-top:14px"><h2>Tanda tangan digital</h2><p class="kecil mute">Dipakai saat Anda menandatangani BAST, PKS, dan surat. Setiap penandatanganan tetap meminta kata sandi.</p><div id="sy_t"><div class="kerangka"></div></div></div>';
    P.api('ttdSaya').then(function (t) {
      var pad = null;
      if (!$('#sy_t')) return; // halaman sudah berpindah
      $('#sy_t').innerHTML = (t.ada ? '<div class="ttd-simpan"><img src="' + t.gambar + '" alt="Tanda tangan Anda"></div>' : '<p class="mute">Belum ada.</p>') + '<button class="btn" id="sy_u">' + (t.ada ? 'Ganti' : 'Buat') + ' tanda tangan</button><div id="sy_p"></div>';
      $('#sy_u').onclick = function () {
        if (!pad) { pad = padTtd($('#sy_p')); this.textContent = 'Simpan tanda tangan'; return; }
        if (pad.kosong()) return P.toast('Buat tanda tangan di kotak.', true);
        var b = this; P.sibuk(b, true);
        P.api('ttdSaya', { gambar: pad.png() }).then(function () { P.toast('Tanda tangan tersimpan.'); P.SAYA[P.SAYA.length - 1](main); }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
    }, function () { $('#sy_t').innerHTML = ''; });
  });

  // ================= INFORMASI =================
  function vInformasi(main, sub) {
    var ubah = P.bolehUbah('INFORMASI');
    var tabs = [['pengumuman', 'Pengumuman']];
    if (ubah) tabs.push(['kelola', 'Kelola pengumuman'], ['pengaduan', 'Pengaduan'], ['website', 'Halaman publik']);
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : 'pengumuman';
    main.innerHTML = (tabs.length > 1 ? P.tabHtml(tabs, sub, 'informasi') : '') + '<div id="wadah"></div>';
    P.pasangTab(main);
    var w = $('#wadah');
    if (sub === 'kelola') { w.innerHTML = '<div id="if_rek"></div><div id="if_gen"></div>'; iRekomendasi($('#if_rek')); return P.vGenerik($('#if_gen'), 'PENGUMUMAN', 'Pilih sasaran: semua pengguna, relawan, PIC, pengelola, atau publik (tampil di halaman publik).'); }
    if (sub === 'pengaduan') return iPengaduan(w);
    if (sub === 'website') return iWebsite(w);
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('infoSaya').then(function (r) {
      w.innerHTML = r.pengumuman.length ? r.pengumuman.map(function (x) {
        return '<div class="kartu' + (x.penting ? ' sorot' : '') + '" style="margin-bottom:12px"><div class="baris antara"><b>' + esc(x.judul) + '</b><span class="kecil mute">' + P.tglIndo(x.tanggal) + '</span></div><p style="white-space:pre-wrap;margin:8px 0 0">' + esc(x.isi) + '</p></div>';
      }).join('') : P.kosong('Belum ada pengumuman', '');
    }, function (e) { P.gagalMuat(w, e, function () { vInformasi(main, sub); }); });
  }
  /** 1.40: rekomendasi pengumuman dari data kehadiran & PIC 14 hari terakhir. Nama hanya untuk tindak lanjut pengelola. */
  function iRekomendasi(w) {
    w.innerHTML = '<div class="kerangka" data-teks="Menyusun rekomendasi…"></div>';
    P.api('rekomendasiInfo').then(function (r) {
      if (!r.saran.length) { w.innerHTML = '<div class="pesan sukses">Tidak ada rekomendasi pengumuman: kehadiran dan konfirmasi PIC 14 hari terakhir baik.</div>'; return; }
      var SAS = { RELAWAN: 'Relawan', PIC: 'PIC', PENGELOLA: 'Pengelola' };
      w.innerHTML = '<h3 style="margin:0 0 8px">Rekomendasi pengumuman</h3><p class="kecil mute" style="margin:0 0 10px">Dari data ' + P.tglIndo(r.dari) + ' – ' + P.tglIndo(r.sampai) + '. Teks pengumuman tidak menyebut nama; daftar nama untuk ditindaklanjuti langsung.</p>' +
        r.saran.map(function (x, i) {
          return '<div class="kartu rek-kartu rek-' + x.warna + '"><div class="baris antara"><b>' + esc(x.judul) + '</b>' + A.lencana('Untuk ' + SAS[x.sasaran], x.warna) + '</div><p class="kecil" style="margin:6px 0">' + esc(x.alasan) + '</p>' +
            '<details><summary class="kecil">Lihat ' + x.nama.length + ' nama</summary><p class="kecil mute">' + esc(x.nama.join(', ')) + '</p></details>' +
            '<div class="baris" style="justify-content:flex-end;margin-top:8px"><button class="btn kecil utama" data-rek="' + i + '">Jadikan pengumuman</button></div></div>';
        }).join('');
      $$('[data-rek]', w).forEach(function (b) { b.onclick = function () {
        var x = r.saran[Number(b.dataset.rek)];
        P.lembar({ judul: 'Pengumuman baru', isi: '<label class="f"><span>Judul</span><input id="rk_j" value="' + esc(x.judul) + '"></label><label class="f"><span>Isi</span><textarea id="rk_i" rows="6">' + esc(x.isi) + '</textarea></label>' +
          A.pilihSelect('rk_s', 'Untuk', [['RELAWAN', 'Relawan'], ['PIC', 'PIC'], ['SEMUA', 'Semua pengguna'], ['PENGELOLA', 'Pengelola']], x.sasaran) +
          '<div class="baris">' + A.pilihTanggal('rk_m', A.tglLokal(), 'Tampil mulai') + A.pilihTanggal('rk_z', A.geser(A.tglLokal(), 7), 'Tampil sampai') + '</div>', tombol: [{ label: 'Terbitkan', kelas: 'utama', klik: function (l, bb) {
            P.sibuk(bb, true);
            P.api('simpan', { entitas: 'PENGUMUMAN', data: { judul: $('#rk_j', l.root).value, isi: $('#rk_i', l.root).value, sasaran: $('#rk_s', l.root).value, mulai: $('#rk_m', l.root).value, selesai: $('#rk_z', l.root).value, penting: x.jenis === 'ALFA' ? 'YA' : '', status: 'AKTIF' } })
              .then(function () { l.tutup(); P.toast('Pengumuman terbit.'); vInformasi(document.querySelector('main'), 'kelola'); }, function (e) { P.sibuk(bb, false); P.galat(e); });
          } }] });
      }; });
    }, function (e) { w.innerHTML = '<div class="pesan galat">' + esc(e.pesan || 'Rekomendasi gagal dimuat') + '</div>'; });
  }
  function iPengaduan(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('pengaduanDaftar').then(function (b) {
      var ST = { BARU: ['Baru', 'merah'], DIPROSES: ['Diproses', 'kuning'], SELESAI: ['Selesai', 'hijau'] };
      w.innerHTML = A.kepalaHal('Pengaduan publik', 'Masuk dari halaman publik tanpa akun. Tanggapi dan tandai selesai.') + (b.length ? b.map(function (x) {
        return '<div class="kartu" style="margin-bottom:10px"><div class="baris antara"><b>' + esc(x.nama || 'Tanpa nama') + '</b>' + A.lencana(ST[x.status][0], ST[x.status][1]) + '</div><p class="kecil mute">' + esc(x.id) + ' · ' + esc(x.waktu) + (x.kontak ? ' · ' + esc(x.kontak) : '') + '</p>' +
          '<p style="white-space:pre-wrap">' + esc(x.isi) + '</p>' + (x.tanggapan ? '<p class="kecil"><b>Tanggapan:</b> ' + esc(x.tanggapan) + '</p>' : '') + '<button class="btn kecil" data-a="' + esc(x.id) + '">Tanggapi</button></div>';
      }).join('') : P.kosong('Belum ada pengaduan', ''));
      $$('[data-a]', w).forEach(function (bt) { bt.onclick = function () {
        var x = b.filter(function (y) { return y.id === bt.dataset.a; })[0];
        P.lembar({ judul: 'Tanggapi ' + x.id, isi: '<label class="f"><span>Tanggapan / tindak lanjut</span><textarea id="tg_t">' + esc(x.tanggapan || '') + '</textarea></label>' + A.pilihSelect('tg_s', 'Status', [['DIPROSES', 'Diproses'], ['SELESAI', 'Selesai']], x.status === 'SELESAI' ? 'SELESAI' : 'DIPROSES'),
          tombol: [{ label: 'Simpan', kelas: 'utama', klik: function (l, bb) { P.sibuk(bb, true); P.api('pengaduanTanggapi', { id: x.id, tanggapan: $('#tg_t', l.root).value, status: $('#tg_s', l.root).value }).then(function () { l.tutup(); iPengaduan(w); }, function (e) { P.sibuk(bb, false); P.galat(e); }); } }] });
      }; });
    }, function (e) { P.gagalMuat(w, e, function () { iPengaduan(w); }); });
  }
  function dasarUrl() { return location.href.split('#')[0]; }
  function iWebsite(w) {
    var u = dasarUrl();
    w.innerHTML = '<div class="kartu"><h2 style="margin-top:0">Halaman publik</h2><p class="kecil mute">Bisa dibuka siapa saja tanpa akun. Bagikan ke orang tua, sekolah, dan desa.</p>' +
      [['#/info', 'Profil SPPG, menu minggu ini, pengumuman publik'], ['#/adu', 'Formulir pengaduan'], ['#/cek', 'Cek keaslian dokumen (kode verifikasi)']].map(function (x) {
        return '<div class="item"><span class="t"><b>' + esc(x[1]) + '</b><span>' + esc(u + x[0]) + '</span></span><button class="btn kecil" data-c="' + esc(u + x[0]) + '">Salin</button></div>';
      }).join('') + '</div>' + kartuPencarian();
    $$('[data-c]', w).forEach(function (b) { b.onclick = function () { salin(b.dataset.c, b); }; });
  }
  /** Teks yang dibaca Google (ada di index.html, dibuat saat pemasangan) dibandingkan dengan Profil SPPG. */
  function kartuPencarian() {
    var m = function (n) { var e = document.querySelector(n); return e ? e.getAttribute('content') || e.textContent || '' : ''; };
    var judul = (document.querySelector('meta[property="og:site_name"]') || {}).content || '', des = m('meta[name="description"]');
    var nama = String((P.S.status || {}).nama || ''), cocok = !nama || judul.toLowerCase().replace(/\s+/g, ' ') === nama.toLowerCase().replace(/\s+/g, ' ');
    var asal = location.origin + '/';
    return '<div class="kartu" style="margin-top:14px"><h2 style="margin-top:0">Pencarian Google</h2>' +
      '<dl class="ts-dl"><dt>Nama di Google</dt><dd>' + esc(judul || '—') + (cocok ? '' : ' ' + A.lencana('beda dengan Profil SPPG', 'kuning')) + '</dd><dt>Deskripsi</dt><dd class="kecil">' + esc(des || '—') + '</dd>' +
      '<dt>Peta situs</dt><dd><code>' + esc(asal + 'sitemap.xml') + '</code></dd></dl>' +
      (cocok ? '' : '<p class="kecil">Nama SPPG berubah sejak teks pencarian dibuat. Minta pengembang memperbarui bagian &lt;head&gt; di index.html.</p>') +
      '<ol class="kecil" style="padding-left:18px;margin:8px 0">' +
        '<li>Buka <b>search.google.com/search-console</b> dengan akun Google SPPG › <b>Tambahkan properti</b> › <b>Domain</b> › isi <code>' + esc(location.hostname) + '</code>.</li>' +
        '<li>Salin kode <b>TXT</b> yang diberikan Google › tempel sebagai record <b>TXT</b> (Host <code>@</code>) di DNS tempat membeli domain › kembali dan tekan <b>Verifikasi</b>.</li>' +
        '<li>Menu <b>Peta situs</b> › isi <code>sitemap.xml</code> › Kirim. Lalu <b>Pemeriksaan URL</b> › alamat utama › <b>Minta pengindeksan</b>.</li>' +
        '<li>Agar muncul di Google Maps, daftarkan dapur di <b>business.google.com</b> (Profil Bisnis) dengan alamat yang sama dan isi situs web dengan alamat portal.</li></ol>' +
      '<p class="kecil mute">Google biasanya butuh beberapa hari sampai 2 minggu untuk menampilkan situs baru.</p></div>';
  }
  function salin(t, b) { if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { if (b) b.textContent = 'Tersalin'; P.toast('Tautan disalin.'); }, function () { P.toast(t); }); else P.toast(t); }

  // ================= HALAMAN PUBLIK =================
  function T(s) { return P.t ? P.t(s) : s; }
  function bingkaiPublik(isi) {
    var st = P.S.status || {}, masuk = !!P.S.sesi;
    P.app.innerHTML = '<div class="publik"><header class="publik-atas">' + P.logoHtml({ nama: st.nama, logo: st.logo }) + '<b class="pub-nama">' + esc(st.nama || 'Portal SPPG') + '</b>' + (P.tombolBahasa ? '<span class="pub-bahasa">' + P.tombolBahasa('kecil') + '</span>' : '') + '<nav><a href="#/info">' + esc(T('Beranda')) + '</a><a href="#/adu">' + esc(T('Pengaduan')) + '</a><a href="#/cek">' + esc(T('Cek dokumen')) + '</a><a href="#/bantuan">' + esc(T('Bantuan')) + '</a>' +
      (masuk ? '<a href="#/beranda" class="pub-portal">Portal &rsaquo;</a>' : '<a href="#/" id="pub_masuk" class="pub-portal">' + esc(T('Masuk')) + '</a>') + '</nav></header><main class="publik-isi">' + isi + '</main>' +
      '<div class="publik-kaki">' + (P.S.pubSppg ? sosialIkon(P.S.pubSppg) : '') + (P.kakiHukum ? P.kakiHukum() : '') + '</div></div>';
    if (st.nama && !masuk) document.title = st.nama + ' · ' + T('Website resmi');
    var pm = $('#pub_masuk'); if (pm) pm.onclick = function (e) { e.preventDefault(); P.vMasuk(); };
  }
  // ---------- kontak & media sosial (dari Profil SPPG) ----------
  var IK_SOS = {
    telepon: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z',
    wa: 'M3 21l1.7-5A9 9 0 1 1 8 19.3zM8.5 8.8c.2-.5.6-.8 1-.8h.6l1 2.3-.7.9a6.5 6.5 0 0 0 2.6 2.5l.9-.7 2.2 1v.6c0 .5-.3.9-.8 1.1-2.7.9-7-3.3-6.8-6.9z',
    email: 'M3 5h18v14H3zM3 6l9 7 9-7',
    lokasi: 'M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    instagram: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17.5 6.5h.01',
    tiktok: 'M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.3 4.4 5 4.6',
    facebook: 'M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V10H6.5v3.5H9V21h3.5v-7.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z',
    youtube: 'M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1c.4-1.2.4-3.8.4-3.8s0-2.6-.4-3.8zM10 15V9l5 3z'
  };
  var NAMA_SOS = { instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', youtube: 'YouTube' };
  function ikSos(n) { return '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IK_SOS[n] + '"/></svg>'; }
  function telLink(hp) { var d = String(hp || '').replace(/\D/g, ''); return d ? 'tel:+' + (d.indexOf('0') === 0 ? '62' + d.slice(1) : d) : ''; }
  function sosialIkon(s) {
    var so = (s && s.sosial) || {};
    var k = Object.keys(NAMA_SOS).filter(function (x) { return so[x]; });
    return k.length ? '<div class="pub-sosial">' + k.map(function (x) { return '<a href="' + esc(so[x]) + '" target="_blank" rel="noopener" aria-label="' + NAMA_SOS[x] + '" title="' + NAMA_SOS[x] + '">' + ikSos(x) + '</a>'; }).join('') + '</div>' : '';
  }
  function kontakSppg(s) {
    var baris = [];
    if (s.alamat) baris.push('<li>' + ikSos('lokasi') + (s.peta ? '<a href="' + esc(s.peta) + '" target="_blank" rel="noopener">' + esc(s.alamat) + '</a>' : '<span>' + esc(s.alamat) + '</span>') + '</li>');
    if (s.telepon) baris.push('<li>' + ikSos('telepon') + '<a href="' + esc(telLink(s.telepon)) + '">' + esc(P.hpTampil(s.telepon)) + '</a></li>');
    if (s.email) baris.push('<li>' + ikSos('email') + '<a href="mailto:' + esc(s.email) + '">' + esc(s.email) + '</a></li>');
    var wa = s.wa ? '<a class="btn utama pub-wa" target="_blank" rel="noopener" href="https://wa.me/' + esc(s.wa) + '?text=' + encodeURIComponent('Halo ' + (s.nama || 'SPPG') + ', ') + '">' + ikSos('wa') + esc(T('Chat WhatsApp')) + '</a>' : '';
    return (baris.length ? '<ul class="pub-kontak-daftar">' + baris.join('') + '</ul>' : '<p class="kecil mute">' + esc(T('Telepon dan email belum diisi.')) + '</p>') + wa + sosialIkon(s);
  }
  P.sosialIkon = sosialIkon;
  P.bingkaiPublik = function (isi) { bingkaiPublik(isi); var k = $('.publik-kaki'); if (k) k.innerHTML = ''; };
  P.PUBLIK.info = function () {
    bingkaiPublik('<div class="kerangka"></div><div class="kerangka"></div>');
    P.api('publik').then(function (r) {
      var s = r.sppg; P.S.pubSppg = { sosial: s.sosial || {} };
      var kk = $('.publik-kaki'); if (kk && !kk.querySelector('.pub-sosial')) kk.insertAdjacentHTML('afterbegin', sosialIkon(s));
      var t = A.tglLokal(), pm = r.penerima || { satdik: 0, posyandu: 0, kelompok: {}, total: 0, daftar: [] };
      var tentang = r.tentang || {}, st = r.struktur || {}, hi = r.hariIni || { buka: true, menu: null };
      var rb = function (n) { return (Number(n) || 0).toLocaleString('id-ID'); };
      var logo = function (src, alt, kelas) { return src ? '<img class="' + (kelas || 'pub-logo') + '" src="' + esc(src) + '" alt="' + esc(alt) + '">' : '<span class="pub-logo pub-inisial">' + esc(P.inisial(alt)) + '</span>'; };
      var KOMP = { KARBO: 'Karbohidrat', HEWANI: 'Lauk hewani', NABATI: 'Lauk nabati', SAYUR: 'Sayur', BUAH: 'Buah', PELENGKAP: 'Pelengkap' };
      var isiMenu = function (m) { return '<ul class="pub-menu">' + Object.keys(m.isi).map(function (k) { return '<li><span class="mute">' + esc(KOMP[k] || k) + '</span><b>' + esc(m.isi[k].nama) + '</b></li>'; }).join('') + '</ul>'; };
      var gizi = function (m) { return m.besar ? '<div class="pub-gizi"><span><b>' + A.angka(m.besar.energi, 0) + '</b> kkal</span><span><b>' + A.angka(m.besar.protein) + '</b> g protein</span>' + (m.besar.lemak != null ? '<span><b>' + A.angka(m.besar.lemak) + '</b> g lemak</span>' : '') + (m.besar.karbo != null ? '<span><b>' + A.angka(m.besar.karbo) + '</b> g karbohidrat</span>' : '') + '<span class="mute">porsi besar</span></div>' : ''; };
      var orang = function (d) { return d.map(function (x) { return '<div class="pub-org"><span class="tl-inisial">' + P.inisial(x.nama) + '</span><div><b>' + esc(x.nama) + '</b><span>' + esc(x.jabatan) + '</span></div></div>'; }).join(''); };
      var URUT_KEL = ['Peserta didik', 'Guru', 'Tenaga kependidikan', 'Balita', 'Ibu hamil', 'Ibu menyusui'];
      var kelUrut = function (o) { return Object.keys(o || {}).sort(function (a, b) { var i = URUT_KEL.indexOf(a), j = URUT_KEL.indexOf(b); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); }); };
      var daftarIns = function (jenis) {
        var d = pm.daftar.filter(function (x) { return x.jenis === jenis; });
        if (!d.length) return '<p class="mute kecil">Belum ada data.</p>';
        return '<div class="pub-ins">' + d.map(function (x) {
          var rinci = kelUrut(x.rincian).map(function (k) { return '<span>' + esc(k) + ' <b>' + rb(x.rincian[k]) + '</b></span>'; }).join('');
          return '<div class="pub-ins-b"><div class="pub-ins-a"><div><b>' + esc(x.nama) + '</b><span class="mute kecil">' + esc([x.jenjang, x.desa ? 'Desa ' + x.desa : ''].filter(Boolean).join(' · ')) + '</span></div><div class="pub-ins-n"><b>' + rb(x.penerima) + '</b><span>penerima</span></div></div>' +
            '<div class="pub-rinci">' + (rinci || '') + '<span class="mute">Porsi kecil ' + rb(x.kecil) + ' · besar ' + rb(x.besar) + '</span></div></div>';
        }).join('') + '</div>';
      };
      var sumIns = function (jenis) { return pm.daftar.filter(function (x) { return x.jenis === jenis; }).reduce(function (a, x) { return a + x.penerima; }, 0); };
      var SEK = [['tentang', T('Tentang Kami')], ['penerima', T('Penerima Manfaat')], ['menu', T('Menu Hari Ini')], ['informasi', T('Informasi')], ['struktur', T('Struktur')]];

      $('.publik-isi').innerHTML =
        '<section class="kartu pahlawan pub-pahlawan"><div class="pub-logo-baris">' + logo(s.logoBgn, 'Badan Gizi Nasional') + (s.logoYayasan ? logo(s.logoYayasan, s.yayasan || 'Yayasan') : '') + logo(s.logo, s.nama) + '</div>' +
          '<span class="pub-label">' + esc(T('Program Makan Bergizi Gratis')) + '</span><h1>' + esc(s.nama) + '</h1><p>' + esc(s.alamat || '') + '</p>' +
          '<div class="angka4"><div><div class="angka">' + rb(r.porsiHariIni) + '</div><span class="mute">' + esc(T('porsi hari ini')) + '</span></div><div><div class="angka">' + rb(pm.satdik) + '</div><span class="mute">' + esc(T('satuan pendidikan')) + '</span></div><div><div class="angka">' + rb(pm.posyandu) + '</div><span class="mute">' + esc(T('Posyandu')) + '</span></div>' +
          (r.porsiBulanIni ? '<div><div class="angka">' + rb(r.porsiBulanIni) + '</div><span class="mute">' + esc(T('porsi bulan ini')) + '</span></div>' : '<div><div class="angka">' + rb(r.relawanAktif) + '</div><span class="mute">' + esc(T('relawan aktif')) + '</span></div>') + '</div></section>' +
        '<nav class="pub-sek-nav gulir">' + SEK.map(function (x) { return '<button data-ke="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</nav>' +

        // TENTANG KAMI
        '<section class="pub-sek" id="sek-tentang"><h2>' + esc(T('Tentang Kami')) + '</h2><div class="pub-tentang">' +
          '<article class="kartu"><div class="pub-tt-kepala">' + logo(s.logoBgn, 'Badan Gizi Nasional', 'pub-logo kecil') + '<div><span class="pub-label gelap">Naungan</span><h3>Badan Gizi Nasional</h3></div></div><p>' + esc(tentang.bgn || '') + '</p></article>' +
          (s.yayasan ? '<article class="kartu"><div class="pub-tt-kepala">' + logo(s.logoYayasan, s.yayasan, 'pub-logo kecil') + '<div><span class="pub-label gelap">Yayasan mitra</span><h3>' + esc(s.yayasan) + '</h3></div></div><p>' + esc(tentang.yayasan || '') + '</p></article>' : '') +
          '<article class="kartu"><div class="pub-tt-kepala">' + logo(s.logo, s.nama, 'pub-logo kecil') + '<div><span class="pub-label gelap">SPPG</span><h3>' + esc(s.nama) + '</h3></div></div><p>' + esc(tentang.sppg || '') + '</p>' + (s.kepala ? '<p class="kecil mute">Kepala SPPG: <b>' + esc(s.kepala) + '</b></p>' : '') + '</article>' +
        '</div>' + (P.legalPublik ? P.legalPublik(s.legal) : '') + '</section>' +

        // PENERIMA MANFAAT
        '<section class="pub-sek" id="sek-penerima"><h2>' + esc(T('Penerima Manfaat')) + '</h2>' +
          '<div class="pub-pm-ring"><div class="kartu"><span class="mute kecil">Satuan Pendidikan</span><div class="angka">' + rb(pm.satdik) + '</div><span class="kecil">' + rb(sumIns('SATDIK')) + ' penerima</span></div>' +
          '<div class="kartu"><span class="mute kecil">Posyandu</span><div class="angka">' + rb(pm.posyandu) + '</div><span class="kecil">' + rb(sumIns('POSYANDU')) + ' penerima</span></div>' +
          '<div class="kartu"><span class="mute kecil">Total penerima</span><div class="angka">' + rb(pm.total) + '</div><span class="kecil">' + rb(pm.satdik + pm.posyandu) + ' instansi</span></div></div>' +
          (kelUrut(pm.kelompok).length ? '<div class="pub-kel">' + kelUrut(pm.kelompok).map(function (k) { return '<span>' + esc(k) + ' <b>' + rb(pm.kelompok[k]) + '</b></span>'; }).join('') + '</div>' : '') +
          '<div class="pub-tab"><button class="aktif" data-tab="SATDIK">Satuan Pendidikan (' + pm.satdik + ')</button><button data-tab="POSYANDU">Posyandu (' + pm.posyandu + ')</button></div>' +
          '<div class="kartu" id="pub_ins">' + daftarIns('SATDIK') + '</div>' +
          '<p class="kecil mute">' + esc(T('Hanya jumlah yang ditampilkan; nama dan data pribadi penerima tidak dipublikasikan.')) + '</p></section>' +

        // MENU HARI INI
        '<section class="pub-sek" id="sek-menu"><h2>' + esc(T('Menu Hari Ini')) + '</h2><div class="kartu pub-hari-ini"><div class="baris antara"><b>' + esc(P.tglIndo(hi.tanggal || t)) + '</b>' + (hi.buka ? '<span class="lencana hijau">' + esc(T('Hari layanan')) + '</span>' : '<span class="lencana">' + esc(T('Libur')) + '</span>') + '</div>' +
          (hi.menu ? (hi.menu.nama ? '<p class="mute kecil" style="margin:4px 0 0">' + esc(hi.menu.nama) + '</p>' : '') + isiMenu(hi.menu) + gizi(hi.menu)
            : '<p class="pub-kosong">' + (hi.buka ? T('Menu hari ini belum diumumkan.') : 'Hari ini tidak ada layanan makan' + (hi.keterangan ? ' · ' + esc(hi.keterangan) : '') + '.') + '</p>') + '</div>' +
          (r.menu.length ? '<h3>' + esc(T('Menu minggu ini')) + '</h3><div class="grid">' + r.menu.map(function (m) {
            return '<div class="kartu' + (m.tanggal === t ? ' sorot' : '') + '"><b>' + esc(m.hari) + '</b> <span class="kecil mute">' + P.tglIndo(m.tanggal) + '</span><ul class="polos">' + Object.keys(m.isi).map(function (k) { return '<li>' + esc(m.isi[k].nama) + '</li>'; }).join('') + '</ul><span class="kecil mute">± ' + A.angka(m.besar.energi, 0) + ' kkal · protein ' + A.angka(m.besar.protein) + ' g (porsi besar)</span></div>';
          }).join('') + '</div>' : '') + '</section>' +

        // INFORMASI
        '<section class="pub-sek" id="sek-informasi"><h2>' + esc(T('Informasi')) + '</h2>' +
          (r.pengumuman.length ? r.pengumuman.map(function (x) { return '<div class="kartu pub-umum"><b>' + esc(x.judul) + '</b><p>' + esc(x.isi) + '</p></div>'; }).join('') : '<div class="kartu"><p class="mute" style="margin:0">' + esc(T('Belum ada pengumuman.')) + '</p></div>') +
          (r.teladan && r.teladan.daftar.length ? '<h3>Relawan teladan · ' + esc(r.teladan.nama) + '</h3><div class="kartu teladan"><div class="teladan-daftar">' + r.teladan.daftar.map(function (x) { return '<div><span class="tl-inisial">' + P.inisial(x.panggilan) + '</span><b>' + esc(x.panggilan) + '</b><span>' + esc(x.divisi) + '</span></div>'; }).join('') + '</div></div>' : '') +
          '<div class="pub-kontak"><div class="kartu"><b>' + esc(T('Kontak')) + '</b>' + kontakSppg(s) + '</div>' +
          '<div class="kartu"><b>' + esc(T('Pengaduan & saran')) + '</b><p class="kecil mute">' + esc(T('Sampaikan masukan langsung ke pengelola SPPG.')) + '</p><a class="btn utama" href="#/adu">' + esc(T('Kirim pengaduan')) + '</a></div>' +
          '<div class="kartu"><b>' + esc(T('Cek keaslian dokumen')) + '</b><p class="kecil mute">' + esc(T('Pindai QR pada slip atau surat dari SPPG ini.')) + '</p><a class="btn" href="#/cek">' + esc(T('Cek dokumen')) + '</a></div></div></section>' +

        // STRUKTUR: BGN → Yayasan | Mitra → Kepala SPPG → pimpinan → divisi + relawan
        '<section class="pub-sek" id="sek-struktur"><h2>' + esc(T('Struktur')) + '</h2><p class="mute kecil">' + esc(T('Dari naungan hingga divisi.')) + '</p><div class="hirarki">' +
          '<div class="tingkat"><div class="simpul naungan"><span class="pub-label">Naungan</span><div class="simpul-k">' + logo(s.logoBgn, 'BGN', 'pub-logo kecil') + '<b>Badan Gizi Nasional</b></div></div></div>' +
          ((st.yayasan || s.yayasan || st.mitra) ? '<div class="tingkat dua">' +
            ((st.yayasan || s.yayasan) ? '<div class="simpul mitra"><span class="pub-label">Yayasan</span><div class="simpul-k">' + logo(s.logoYayasan, st.yayasan || s.yayasan, 'pub-logo kecil') + '<b>' + esc(st.yayasan || s.yayasan) + '</b></div></div>' : '') +
            (st.mitra ? '<div class="simpul mitra"><span class="pub-label">Mitra</span><div class="simpul-k">' + logo(s.logoMitra, st.mitra, 'pub-logo kecil') + '<b>' + esc(st.mitra) + '</b></div></div>' : '') + '</div>' : '') +
          '<div class="tingkat"><div class="simpul sppg"><span class="pub-label">Kepala SPPG</span><div class="simpul-k">' + logo(s.logo, s.nama, 'pub-logo kecil') + '<div><b>' + esc((st.kepala || [])[0] || s.kepala || 'Belum diisi') + '</b><span class="mute kecil" style="display:block">' + esc(s.nama) + '</span></div></div></div></div>' +
          ((st.pimpinan || []).length ? '<div class="tingkat empat">' + st.pimpinan.map(function (x) {
            return '<div class="simpul pimpin"><span class="pub-label">' + esc(x.jabatan) + '</span>' + (x.nama.length ? x.nama.map(function (n) { return '<div class="pub-org"><span class="tl-inisial">' + P.inisial(n) + '</span><b>' + esc(n) + '</b></div>'; }).join('') : '<p class="mute kecil" style="margin:8px 0 0">Belum diisi</p>') + '</div>';
          }).join('') + '</div>' : '') +
          ((st.divisi || []).length ? '<div class="tingkat"><div class="simpul divisi"><span class="pub-label">' + esc(T('Divisi & relawan')) + '</span><p class="mute kecil" style="margin:6px 0 0">' + esc(T('Ketuk divisi untuk melihat nama-namanya.')) + '</p><div class="pub-div">' + st.divisi.map(function (x) {
            return '<details><summary><b>' + esc(x.nama) + '</b><span>' + x.jumlah + ' orang</span></summary><ul>' + (x.relawan || []).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></details>';
          }).join('') + '</div></div></div>' : '') +
        '</div></section>';

      $$('.pub-sek-nav button').forEach(function (b) { b.onclick = function () { var el = document.getElementById('sek-' + b.dataset.ke); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
      $$('.pub-tab button').forEach(function (b) { b.onclick = function () { $$('.pub-tab button').forEach(function (x) { x.classList.toggle('aktif', x === b); }); $('#pub_ins').innerHTML = daftarIns(b.dataset.tab); }; });
    }, function (e) { $('.publik-isi').innerHTML = '<div class="pesan galat">' + esc(e.pesan) + '</div>'; });
  };
  P.PUBLIK.adu = function () {
    bingkaiPublik('<div class="kartu"><h1>Pengaduan & saran</h1><p class="mute">Disampaikan langsung ke pengelola SPPG. Nama dan kontak boleh dikosongkan.</p><div id="ad_p"></div>' +
      '<label class="f"><span>Nama</span><input id="ad_n" maxlength="80"></label><label class="f"><span>Nomor HP / email</span><input id="ad_k" maxlength="80"></label>' +
      '<label class="f"><span class="wajib">Isi pengaduan</span><textarea id="ad_i" rows="6" maxlength="2000"></textarea></label><button class="btn utama penuh" id="ad_ok">Kirim</button></div>');
    $('#ad_ok').onclick = function () {
      var b = this; P.sibuk(b, true);
      P.api('pengaduanKirim', { nama: $('#ad_n').value, kontak: $('#ad_k').value, isi: $('#ad_i').value }).then(function (r) {
        $('.publik-isi').innerHTML = '<div class="kartu"><h1>Terima kasih</h1><p>Pengaduan Anda tercatat dengan nomor <b>' + esc(r.tiket) + '</b>. Simpan nomor ini bila ingin menanyakan tindak lanjutnya.</p><a class="btn" href="#/info">Kembali</a></div>';
      }, function (e) { P.sibuk(b, false); $('#ad_p').innerHTML = '<div class="pesan galat">' + esc(e.pesan) + '</div>'; });
    };
  };
  P.PUBLIK.cek = function (kode) {
    bingkaiPublik('<div class="kartu"><h1>Cek keaslian dokumen</h1><p class="mute">Masukkan kode verifikasi yang tercetak di bagian bawah dokumen.</p><div class="baris"><input id="ck_k" value="' + esc(kode || '') + '" autocapitalize="characters" style="flex:1" placeholder="mis. K7QH2M9XPA"><button class="btn utama" id="ck_ok">Periksa</button></div><div id="ck_h" style="margin-top:12px"></div></div>');
    function cek() {
      var k = $('#ck_k').value.trim(); if (!k) return;
      $('#ck_h').innerHTML = '<div class="kerangka"></div>';
      P.api('verifikasi', { kode: k }).then(function (r) {
        $('#ck_h').innerHTML = r.asli ? '<div class="pesan sukses"><b>Dokumen terdaftar</b> di ' + esc(r.sppg) + '.</div>' + A.tabel(['', ''], [['Judul', esc(r.judul)], ['Nomor', esc(r.nomor)], ['Tanggal', P.tglIndo(r.tanggal)], ['Status', esc((STATUS_DOK[r.status] || [r.status])[0])]].concat(r.penanda.map(function (p) { return [esc(p.sebagai), esc(p.nama) + (p.waktu ? ' · ditandatangani ' + esc(p.waktu) : ' · belum')]; })))
          : '<div class="pesan galat"><b>Kode tidak ditemukan.</b> Dokumen ini tidak tercatat di sistem.</div>';
      }, function (e) { $('#ck_h').innerHTML = '<div class="pesan galat">' + esc(e.pesan) + '</div>'; });
    }
    $('#ck_ok').onclick = cek; if (kode) cek();
  };
  P.PUBLIK.daftar = function (token) {
    bingkaiPublik('<div class="kerangka"></div>');
    P.api('daftarInfo', { t: token }).then(function (r) {
      var wajib = ['nama', 'hp', 'nik', 'jk', 'tgl_lahir', 'provinsi', 'kabupaten', 'kecamatan', 'desa', 'alamat'];
      var kolom = r.kolom.filter(function (k) { return wajib.indexOf(k.k) >= 0 || ['panggilan', 'tempat_lahir', 'rt_rw', 'kode_wilayah', 'pendidikan', 'darurat_nama', 'darurat_hp', 'ukuran_seragam'].indexOf(k.k) >= 0; });
      $('.publik-isi').innerHTML = '<form class="kartu" id="df" novalidate><h1>Pendaftaran relawan</h1><p class="mute">' + esc(r.sppg) + '. Isi data diri dengan benar sesuai KTP. Setelah diperiksa, Anda dihubungi untuk penandatanganan surat pernyataan dan PKS.</p><div id="df_p"></div>' +
        kolom.map(function (k) { var d = Object.assign({}, k); if (wajib.indexOf(k.k) >= 0) d.w = 1; return P.inputKolom(d, '', null, { awalan: 'df_' }); }).join('') +
        A.pilihSelect('df_div', 'Divisi yang diminati', r.divisi, '', 'Bebas') + '<label class="f"><span>Pesan / pengalaman</span><textarea id="df_m" maxlength="500"></textarea></label>' +
        (r.waAktif ? '<div class="baris"><button type="button" class="btn" id="df_kk">Kirim kode WhatsApp</button><input id="df_kode" inputmode="numeric" placeholder="Kode 6 angka" style="flex:1"></div>' : '') +
        '<label class="f centang"><input type="checkbox" id="df_s"><span>Saya menyatakan data ini benar dan bersedia menjaga kerahasiaan data penerima manfaat.</span></label><button class="btn utama penuh" id="df_ok">Daftar</button></form>';
      var kk = $('#df_kk'); if (kk) kk.onclick = function () { P.sibuk(kk, true); P.api('daftarKode', { t: token, hp: $('#df_hp').value }).then(function () { P.sibuk(kk, false); P.toast('Kode dikirim ke WhatsApp.'); }, function (e) { P.sibuk(kk, false); P.galat(e); }); };
      $('#df').onsubmit = function (e) {
        e.preventDefault();
        var o = P.bacaKolom($('#df'), kolom, 'df_'), kurang = wajib.filter(function (k) { return !o[k]; });
        if (kurang.length) { $('#df_p').innerHTML = '<div class="pesan galat">Lengkapi: ' + esc(kurang.map(function (k) { return (kolom.filter(function (x) { return x.k === k; })[0] || {}).l || k; }).join(', ')) + '.</div>'; window.scrollTo(0, 0); return; }
        if (!$('#df_s').checked) return P.toast('Centang pernyataan dulu.', true);
        var b = $('#df_ok'); P.sibuk(b, true);
        P.api('daftarKirim', { t: token, orang: o, divisi_id: $('#df_div').value, pesan: $('#df_m').value, kode: $('#df_kode') ? $('#df_kode').value : '' }).then(function () {
          $('.publik-isi').innerHTML = '<div class="kartu"><h1>Pendaftaran terkirim</h1><p>Terima kasih, ' + esc(o.nama) + '. Data Anda sedang diperiksa pengelola SPPG. Anda akan dihubungi lewat nomor ' + esc(o.hp) + '.</p></div>';
        }, function (er) { P.sibuk(b, false); $('#df_p').innerHTML = '<div class="pesan galat">' + esc(er.pesan) + '</div>'; window.scrollTo(0, 0); });
      };
    }, function (e) { $('.publik-isi').innerHTML = '<div class="kartu"><h1>Pendaftaran</h1><div class="pesan galat">' + esc(e.pesan) + '</div></div>'; });
  };

  // ================= ORANG: impor & pendaftaran =================
  P.ORANG.impor = ['Impor data lama', function (w) {
    w.innerHTML = '<div class="kartu"><h2 style="margin-top:0">Pindahkan data lama dari Excel</h2><p class="kecil mute">Satu baris satu orang. Orang yang nomor HP atau NIK-nya sudah ada akan diperbarui, tidak digandakan. Divisi dan jabatan yang belum ada dibuat otomatis.</p>' +
      A.pilihSelect('io_j', 'Jenis', [['RELAWAN', 'Relawan'], ['STAF', 'Staf'], ['PIC', 'PIC instansi']], 'RELAWAN') +
      '<div class="baris"><button class="btn" id="io_t">Unduh contoh kolom</button><input type="file" id="io_f" accept=".xlsx,.xls,.csv"></div><button class="btn utama penuh" id="io_p" style="margin-top:10px">Periksa</button><div id="io_h"></div></div>';
    var baris = null;
    $('#io_t').onclick = function () {
      var j = $('#io_j').value;
      var k = ['nama', 'panggilan', 'hp', 'nik', 'jk', 'tempat_lahir', 'tgl_lahir', 'provinsi', 'kabupaten', 'kecamatan', 'desa', 'alamat', 'rt_rw', 'bank', 'no_rekening', 'nama_rekening'].concat(j === 'RELAWAN' ? ['divisi', 'jabatan', 'tgl_mulai', 'status'] : j === 'STAF' ? ['jabatan'] : ['instansi', 'peran_pic']);
      A.tulisExcel('Contoh impor ' + j.toLowerCase() + '.xlsx', [{ nama: 'Data', kepala: k, baris: [k.map(function (x) { return { nama: 'Siti Aminah', hp: '081234567890', jk: 'P', tgl_lahir: '17/08/1995', divisi: 'Pengolahan', jabatan: j === 'STAF' ? 'Pengawas Gizi' : 'Juru Masak', instansi: 'SDN 1 Contoh', peran_pic: 'UTAMA', status: 'Aktif' }[x] || ''; })] }]).catch(P.galat);
    };
    $('#io_p').onclick = function () {
      var b = this, f = $('#io_f').files[0]; if (!f) return P.toast('Pilih berkas Excel.', true);
      P.sibuk(b, true);
      A.bacaExcel(f).then(function (x) { baris = x; return P.api('imporOrang', { jenis: $('#io_j').value, baris: x, pratinjau: true }); }).then(function (r) {
        P.sibuk(b, false);
        $('#io_h').innerHTML = '<div class="pesan info" style="margin-top:12px">' + baris.length + ' baris: <b>' + r.baru + '</b> baru, <b>' + r.diperbarui + '</b> diperbarui.' + (r.dibuat.length ? '<br>Akan dibuat: ' + esc(r.dibuat.join(', ')) : '') + '</div>' +
          (r.galat.length ? '<div class="pesan galat">' + r.galat.slice(0, 10).map(teksGalat).join('<br>') + '</div>' : '') + '<button class="btn utama penuh" id="io_ok">Impor sekarang</button>';
        $('#io_ok').onclick = function () { var b2 = this; P.sibuk(b2, true); P.api('imporOrang', { jenis: $('#io_j').value, baris: baris }).then(function (h) { P.toast(h.baru + ' baru, ' + h.diperbarui + ' diperbarui.'); location.hash = '#/orang/' + ($('#io_j').value === 'STAF' ? 'staf' : $('#io_j').value === 'PIC' ? 'pic' : 'relawan'); }, function (e) { P.sibuk(b2, false); P.galat(e); }); };
      }, function (e) { P.sibuk(b, false); P.galat(e); });
    };
  }];
  P.ORANG.daftar = ['Pendaftaran', function (w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('pengaturanBaca').then(function (p) {
      var tok = p.nilai.TOKEN_DAFTAR ? p.nilai.TOKEN_DAFTAR.nilai : '';
      var url = tok ? dasarUrl() + '#/daftar/' + tok : '';
      w.innerHTML = '<div class="kartu"><h2 style="margin-top:0">Tautan pendaftaran relawan</h2><p class="kecil mute">Calon relawan mengisi data diri sendiri (alamat dengan pilihan wilayah). Pendaftar muncul di Orang › Relawan dengan status <b>Mendaftar</b>. Langkah berikutnya: periksa data → buat akun → buat Surat Pernyataan dan PKS di Dokumen › Buat surat → setelah PKS ditandatangani kedua pihak, status otomatis Aktif.</p>' +
        (url ? '<div class="item"><span class="t"><b>Aktif</b><span>' + esc(url) + '</span></span></div><div id="dt_qr" class="qr-kotak kecil"></div><div class="baris"><button class="btn" id="dt_s">Salin</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent('Pendaftaran relawan ' + (P.S.sesi.sppg.nama || '') + ': ' + url) + '">Bagikan ke WhatsApp</a><button class="btn" id="dt_b">Buat tautan baru</button><button class="btn bahaya" id="dt_t">Tutup pendaftaran</button></div>'
          : '<p>Pendaftaran tertutup.</p><button class="btn utama" id="dt_b">Buka pendaftaran</button>') + '</div>';
      if (url) A.qrSvg(url, 180).then(function (s) { $('#dt_qr').innerHTML = s; });
      var ubah = function (tutup, b) { P.sibuk(b, true); P.api('daftarTautan', { tutup: tutup }).then(function () { P.ORANG.daftar[1](w); }, function (e) { P.sibuk(b, false); P.galat(e); }); };
      $('#dt_b').onclick = function () { ubah(false, this); };
      var tt = $('#dt_t'); if (tt) tt.onclick = function () { ubah(true, this); };
      var ss = $('#dt_s'); if (ss) ss.onclick = function () { salin(url, ss); };
    }, function (e) { P.gagalMuat(w, e, function () { P.ORANG.daftar[1](w); }); });
  }];

  // ================= PENGATURAN tambahan =================
  P.PENGATURAN.aturan = ['Aturan lain', function (w, ubah) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('pengaturanBaca').then(function (p) {
      var n = p.nilai, hk = String((n.HARI_KERJA || {}).nilai || '1,2,3,4,5').split(',');
      var dis = ubah ? '' : ' disabled';
      w.innerHTML = '<div class="kartu"><h2>Hari kerja bawaan</h2><p class="kecil mute">Hari dapur memasak. Tanggal tertentu diatur di Jadwal › Hari operasional.</p><div class="chip-daftar">' + [1, 2, 3, 4, 5, 6, 7].map(function (h) {
        return '<label class="chip"><input type="checkbox" data-hk="' + h + '"' + (hk.indexOf(String(h)) >= 0 ? ' checked' : '') + dis + '> ' + A.HARI[h] + '</label>';
      }).join('') + '</div></div>' +
        '<div class="kartu" style="margin-top:14px"><h2>Insentif</h2>' + A.pilihSelect('ar_tpm', 'Insentif relawan mengikuti jenjang jumlah PM', [['TIDAK', 'Tidak'], ['YA', 'Ya']], (n.TARIF_IKUT_PM || {}).nilai || 'TIDAK') +
        '<label class="f"><span>Pembulatan insentif harian (Rp)</span><input id="ar_bul" inputmode="numeric" value="' + esc((n.PEMBULATAN || {}).nilai || '') + '"' + dis + '></label>' +
        A.pilihSelect('ar_lk', 'Koordinator ikut libur giliran', [['TIDAK', 'Tidak'], ['YA', 'Ya']], (n.LIBUR_KOORDINATOR || {}).nilai || 'TIDAK') + '</div>' +
        '<div class="kartu" style="margin-top:14px"><h2>Penomoran surat</h2><label class="f"><span>Format nomor</span><input id="ar_fn" value="' + esc((n.FORMAT_NOMOR || {}).nilai || '') + '"' + dis + '><small>{no} urut per kode per tahun, {kode} kode template, {sppg} kode SPPG, {bulan} romawi, {tahun}.</small></label>' +
        '<label class="f"><span>Kode SPPG di nomor surat</span><input id="ar_ks" value="' + esc((n.KODE_SPPG_SURAT || {}).nilai || '') + '"' + dis + ' placeholder="mis. SPPG-JJG"></label></div>' +
        (ubah ? '<div class="baris" style="justify-content:flex-end;margin-top:14px"><button class="btn utama" id="ar_s">Simpan</button></div>' : '');
      if (!ubah) $$('select', w).forEach(function (s) { s.disabled = true; });
      var s = $('#ar_s'); if (s) s.onclick = function () {
        var hari = $$('[data-hk]', w).filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.hk; }).join(',');
        if (!hari) return P.toast('Pilih paling sedikit satu hari kerja.', true);
        P.sibuk(s, true);
        P.api('pengaturanSimpan', { nilai: { HARI_KERJA: hari, TARIF_IKUT_PM: $('#ar_tpm').value, PEMBULATAN: $('#ar_bul').value, LIBUR_KOORDINATOR: $('#ar_lk').value, FORMAT_NOMOR: $('#ar_fn').value, KODE_SPPG_SURAT: $('#ar_ks').value } })
          .then(function () { P.sibuk(s, false); P.toast('Aturan tersimpan.'); }, function (e) { P.sibuk(s, false); P.galat(e); });
      };
    }, function (e) { P.gagalMuat(w, e, function () { P.PENGATURAN.aturan[1](w, ubah); }); });
  }];

  // ================= PEJABAT, AKUN MASSAL, PINDAH DATA LAMA, LAB =================
  P.PENGATURAN.pejabat = ['Penanda tangan', function (w) {
    w.innerHTML = '<div id="pj_oto"><div class="kerangka"></div></div><div class="pesan info">Siapa yang menandatangani dokumen menurut jabatannya. Pilih <b>orang</b> yang punya akun (tanda tangan digital), atau tulis <b>nama manual</b> untuk pejabat tanpa akun (tanda tangan basah, dicatat Admin). PIC dan kepala sekolah diambil dari data instansi.</div><div id="pj_g"></div>';
    P.vGenerik($('#pj_g'), 'PEJABAT', 'Kode dipakai di template dokumen, mis. KEPALA_SPPG, ASLAP, AHLI_GIZI, AKUNTAN, PENGAWAS_KEUANGAN, PENGAWAS_GIZI.');
    ttdOtomatis($('#pj_oto'));
  }];
  /** 1.40: tanda tangan otomatis pejabat staf + stempel (BAST, surat jalan, formulir, dokumen). */
  function ttdOtomatis(w) {
    Promise.all([P.api('pejabatDaftar'), P.api('pengaturanBaca')]).then(function (x) {
      var pj = x[0].pejabat, n = x[1].nilai || {}, v = function (k) { return n[k] ? n[k].nilai : ''; }, admin = P.S.sesi.admin;
      var aktif = String(v('DOKUMEN_TTD_OTOMATIS') || 'YA').toUpperCase() !== 'TIDAK', stp = v('STEMPEL_GAMBAR'), pada = String(v('STEMPEL_PADA') || 'KEPALA_SPPG');
      var ket = String(v('DOKUMEN_KET_TTD') || 'TIDAK').toUpperCase() === 'YA', verif = String(v('DOKUMEN_VERIFIKASI') || 'OTOMATIS').toUpperCase(), mm = v('STEMPEL_UKURAN_MM') || '40';
      w.innerHTML = '<div class="kartu ttd-oto"><div class="baris antara"><div><h3 style="margin:0">Tanda tangan otomatis</h3><p class="kecil mute" style="margin:2px 0 0">BAST, surat jalan, formulir cetak, dan dokumen langsung bertanda tangan pejabat staf saat dibuat. PIC, kepala sekolah, dan driver tetap tanda tangan sendiri.</p></div>' +
        '<label class="saklar"><input type="checkbox" id="to_on"' + (aktif ? ' checked' : '') + (admin ? '' : ' disabled') + '><span></span></label></div>' +
        '<div class="ttd-oto-daftar">' + pj.map(function (p) {
          return '<div class="ttd-oto-b"><span class="t"><b>' + esc(p.nama_jabatan) + '</b><span>' + esc(p.nama || 'belum diatur') + '</span></span>' +
            (p.ttdAda ? A.lencana('Tanda tangan siap', 'hijau') : p.orang_id ? A.lencana('Belum ada tanda tangan', 'kuning') : A.lencana(p.nama ? 'Tanpa akun · basah' : 'Belum diatur', '')) +
            (admin && p.orang_id ? '<button class="btn kecil" data-pttd="' + esc(p.orang_id) + '" data-n="' + esc(p.nama) + '">' + (p.ttdAda ? 'Ganti' : 'Pasang') + '</button>' : '') + '</div>';
        }).join('') + '</div>' +
        '<div class="stempel-baris"><div class="stempel-pv">' + (stp ? '<img src="' + esc(stp) + '" alt="Stempel">' : '<span class="kecil mute">Belum ada stempel</span>') + '</div><div style="flex:1">' +
        '<b>Stempel SPPG</b><p class="kecil mute" style="margin:2px 0 6px">Foto stempel di kertas putih; latar putih dibuang otomatis. Dibubuhkan pada tanda tangan: <b>' + esc(pada) + '</b>. Bila foto tanda tangan pejabat sudah termasuk stempel, biarkan kosong.</p>' +
        (admin ? '<label class="btn kecil">' + (stp ? 'Ganti stempel' : 'Unggah stempel') + '<input type="file" accept="image/*" id="to_stp" hidden></label>' + (stp ? ' <button class="btn kecil" id="to_hps">Hapus</button>' : '') +
          '<label class="f" style="margin-top:8px"><span>Stempel pada pejabat</span><select id="to_pada">' + pj.map(function (p) { return '<option value="' + esc(p.kode) + '"' + (pada.split(',').indexOf(p.kode) >= 0 ? ' selected' : '') + '>' + esc(p.nama_jabatan) + '</option>'; }).join('') + '</select></label>' +
          '<label class="f" style="margin-top:8px"><span>Ukuran stempel (diameter, mm)</span><input type="number" id="to_mm" min="20" max="55" step="1" value="' + esc(mm) + '"><small class="mute">Stempel bulat dinas umumnya 38–40 mm.</small></label>' : '') + '</div></div>' +
        '<div class="ttd-oto-set"><h3 style="margin:14px 0 4px">Tampilan pada dokumen</h3>' +
        '<div class="baris antara"><div><b>Keterangan di bawah tanda tangan</b><p class="kecil mute" style="margin:2px 0 0">Tulisan “Ditandatangani digital …” atau “Tanda tangan basah dicatat …”. Matikan agar dokumen tampak seperti surat biasa.</p></div>' +
        '<label class="saklar"><input type="checkbox" id="to_ket"' + (ket ? ' checked' : '') + (admin ? '' : ' disabled') + '><span></span></label></div>' +
        '<label class="f" style="margin-top:10px"><span>Tanda keaslian di kaki dokumen</span><select id="to_verif"' + (admin ? '' : ' disabled') + '>' +
          [['OTOMATIS', 'Otomatis sesuai jenis dokumen (disarankan)'], ['KEDUANYA', 'Semua dokumen: kode + QR'], ['QR', 'Semua dokumen: QR saja'], ['KODE', 'Semua dokumen: kode saja'], ['TIDAK', 'Tidak ada']].map(function (o) { return '<option value="' + o[0] + '"' + (verif === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
          '</select><small class="mute">Otomatis: sertifikat, surat keterangan, PKS, surat keluar, pengajuan & pengesahan memakai QR + kode; BAST, surat jalan, dan berita acara cukup kode; rapor dan surat pernyataan relawan tanpa tanda keaslian. Tiap templat dokumen juga bisa diatur sendiri. QR dan kode bisa dicek siapa saja di halaman Cek dokumen' + (v('ALAMAT_PORTAL') ? '' : ' · isi dulu Alamat portal di Pengaturan › Sistem agar QR muncul') + '.</small></label></div></div>';
      var simpan = function (nilai, pesan, hd) { return P.api('pengaturanSimpan', hd ? { nilai: nilai, gambarHd: hd } : { nilai: nilai }).then(function () { P.toast(pesan); ttdOtomatis(w); }, P.galat); };
      if (!admin) return;
      $('#to_on', w).onchange = function () { simpan({ DOKUMEN_TTD_OTOMATIS: this.checked ? 'YA' : 'TIDAK' }, this.checked ? 'Tanda tangan otomatis aktif.' : 'Tanda tangan otomatis dimatikan.'); };
      $('#to_pada', w).onchange = function () { simpan({ STEMPEL_PADA: this.value }, 'Tersimpan.'); };
      $('#to_ket', w).onchange = function () { simpan({ DOKUMEN_KET_TTD: this.checked ? 'YA' : 'TIDAK' }, this.checked ? 'Keterangan tanda tangan ditampilkan.' : 'Keterangan tanda tangan disembunyikan.'); };
      $('#to_verif', w).onchange = function () { simpan({ DOKUMEN_VERIFIKASI: this.value }, 'Tanda keaslian dokumen tersimpan.'); };
      var mmI = $('#to_mm', w); if (mmI) mmI.onchange = function () { var n = Math.round(Number(this.value)); if (!(n >= 20 && n <= 55)) { P.toast('Isi 20–55 mm.', true); return; } simpan({ STEMPEL_UKURAN_MM: String(n) }, 'Ukuran stempel ' + n + ' mm tersimpan.'); };
      var hp = $('#to_hps', w); if (hp) hp.onclick = function () { simpan({ STEMPEL_GAMBAR: '' }, 'Stempel dihapus.'); };
      $('#to_stp', w).onchange = function () {
        var f = this.files[0]; if (!f) return;
        P.toast('Menyiapkan stempel…');
        Promise.all([A.gambarKeDataUrl(f, { jenis: 'ttd', maksSisi: 360, maksPanjang: 44000 }), A.stempelTajam(f, 720).catch(function () { return ''; })]).then(function (r) {
          simpan({ STEMPEL_GAMBAR: r[0] }, 'Stempel tersimpan' + (r[1] ? ' (versi tajam untuk cetak).' : '.'), r[1] ? { stempel: r[1] } : null);
        }, function (e) { P.toast(e.message, true); });
      };
      $$('[data-pttd]', w).forEach(function (b) { b.onclick = function () {
        var l = P.lembar({ judul: 'Tanda tangan · ' + b.dataset.n, isi: '<p class="kecil mute">Foto tanda tangan di kertas putih; latar putih dibuang otomatis. Dipakai untuk tanda tangan otomatis dokumen staf.</p><div class="ttd-simpan" id="pt_pv"><span class="mute">Pilih foto</span></div><label class="btn">Pilih foto<input type="file" accept="image/*" id="pt_f" hidden></label> <button class="btn utama" id="pt_s" disabled>Simpan</button>' });
        var baru = '';
        $('#pt_f', l.root).onchange = function () { var f = this.files[0]; if (!f) return; A.gambarKeDataUrl(f, { jenis: 'ttd', maksSisi: 420, maksPanjang: 44000 }).then(function (u) { baru = u; $('#pt_pv', l.root).innerHTML = '<img src="' + u + '" alt="Pratinjau">'; $('#pt_s', l.root).disabled = false; }, function (e) { P.toast(e.message, true); }); };
        $('#pt_s', l.root).onclick = function () { var bt = this; P.sibuk(bt, true); P.api('ttdOrang', { orang_id: b.dataset.pttd, gambar: baru }).then(function () { l.tutup(); P.toast('Tanda tangan tersimpan.'); ttdOtomatis(w); }, function (e) { P.sibuk(bt, false); P.galat(e); }); };
      }; });
    }, function (e) { w.innerHTML = '<div class="pesan galat">' + esc(e.pesan || 'Gagal memuat') + '</div>'; });
  }

  function unduhAkun(daftar, judul) {
    A.tulisExcel(judul + '.xlsx', [{ nama: 'Akun', kepala: ['Nama', 'Masuk dengan (HP)', 'Kata sandi sementara', 'Terkirim WA'], baris: daftar.map(function (x) { return [x.nama, P.hpTampil(x.login), x.sandi || '', x.terkirimWa ? 'Ya' : '']; }) }]).catch(P.galat);
  }
  function tabelAkun(daftar) {
    return '<div class="pesan sukses">' + daftar.length + ' akun dibuat. Kata sandi sementara hanya tampil sekali — unduh atau cetak sekarang. Saat pertama masuk, pengguna wajib menggantinya.</div>' +
      A.tabel(['Nama', 'Masuk dengan', 'Sandi sementara'], daftar.map(function (x) { return [esc(x.nama), esc(P.hpTampil(x.login)), '<code>' + esc(x.sandi || '') + '</code>']; }), { rapat: 1 }) +
      '<div class="baris" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-cetak>Cetak</button><button class="btn utama" data-xls>Unduh Excel</button></div>';
  }
  P.ORANG.akun = ['Akun massal', function (w) {
    w.innerHTML = '<div class="kartu"><h2 style="margin-top:0">Buat akun sekaligus</h2><p class="kecil mute">Untuk semua relawan, staf, dan PIC aktif yang punya nomor HP tetapi belum punya akun. Masuk dengan nomor HP; kata sandi sementara wajib diganti saat pertama masuk.</p>' +
      A.pilihSelect('am_j', 'Untuk', [['SEMUA', 'Semua'], ['RELAWAN', 'Relawan'], ['STAF', 'Staf'], ['PIC', 'PIC']], 'SEMUA') +
      (P.S.status && P.S.status.lupaSandiAktif ? '<label class="f centang"><input type="checkbox" id="am_wa" checked><span>Kirim kata sandi sementara lewat WhatsApp</span></label>' : '') +
      '<button class="btn utama penuh" id="am_p">Periksa</button><div id="am_h" style="margin-top:12px"></div></div>';
    $('#am_p').onclick = function () {
      var b = this; P.sibuk(b, true);
      P.api('akunMassal', { jenis: $('#am_j').value, pratinjau: true }).then(function (r) {
        P.sibuk(b, false);
        $('#am_h').innerHTML = '<p><b>' + r.dibuat.length + '</b> akun akan dibuat' + (r.dilewati.length ? ', <b>' + r.dilewati.length + '</b> dilewati' : '') + '.</p>' +
          (r.dilewati.length ? '<p class="kecil mute">Dilewati: ' + esc(r.dilewati.map(function (x) { return x.nama + ' (' + x.alasan + ')'; }).join(', ')) + '</p>' : '') +
          (r.dibuat.length ? '<button class="btn utama penuh" id="am_ok">Buat ' + r.dibuat.length + ' akun</button>' : '');
        var okb = $('#am_ok'); if (okb) okb.onclick = function () {
          P.sibuk(okb, true);
          P.api('akunMassal', { jenis: $('#am_j').value, kirimWa: $('#am_wa') ? $('#am_wa').checked : false }).then(function (h) {
            $('#am_h').innerHTML = tabelAkun(h.dibuat);
            $('[data-xls]', w).onclick = function () { unduhAkun(h.dibuat, 'Akun baru ' + A.tglLokal()); };
            $('[data-cetak]', w).onclick = function () { window.print(); };
          }, function (e) { P.sibuk(okb, false); P.galat(e); });
        };
      }, function (e) { P.sibuk(b, false); P.galat(e); });
    };
  }];

  var SHEET_LAMA = ['01_DATA_RELAWAN', '02_DATA_DIVISI', '48_MASTER_STAF', '35_SHIFT_DIVISI_DETAIL', '21_SHIFT_DIVISI', '31_MASTER_TARIF', '14_PERIODE_KERJA', '16_MASTER_LOKASI_SPPG', 'MASTER_INSTANSI', 'MASTER_PIC', 'PIC_INSTANSI'];
  function bacaLembarLama(files) {
    return A.xlsx().then(function (X) {
      return Promise.all(files.map(function (f) {
        return new Promise(function (ok, gagal) {
          var rd = new FileReader();
          rd.onload = function () {
            try {
              var wb = X.read(rd.result, { type: 'array', cellDates: true }), hasil = {};
              wb.SheetNames.forEach(function (n) {
                if (SHEET_LAMA.indexOf(n.trim()) < 0) return;
                hasil[n.trim()] = X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }).map(function (b) {
                  return b.map(function (v) {
                    if (v instanceof Date) return v.getFullYear() < 1901 ? ('0' + v.getHours()).slice(-2) + ':' + ('0' + v.getMinutes()).slice(-2) : A.tglLokal(v);
                    if (typeof v === 'number') return Math.abs(v) >= 1e9 || v % 1 === 0 ? v.toLocaleString('fullwide', { useGrouping: false, maximumFractionDigits: 0 }) : String(v);
                    return v;
                  });
                }).filter(function (b, i) { return i === 0 || b.some(function (v) { return String(v).trim(); }); });
              });
              ok(hasil);
            } catch (e) { gagal({ pesan: 'Berkas ' + f.name + ' tidak terbaca.' }); }
          };
          rd.onerror = function () { gagal({ pesan: 'Berkas tidak terbaca.' }); };
          rd.readAsArrayBuffer(f);
        });
      })).then(function (a) { return Object.assign.apply(null, [{}].concat(a)); });
    });
  }
  function ringkasLama(r) {
    var n = function (x) { return x ? x.baru + ' baru, ' + x.diperbarui + ' diperbarui' : '-'; };
    return A.tabel(['Data', 'Hasil'], [['Relawan', n(r.relawan)], ['Staf (Kepala SPPG, pengawas)', n(r.staf)], ['Instansi (sekolah & Posyandu)', n(r.instansi)], ['PIC', n(r.pic)],
      ['Divisi / shift / jabatan baru', r.divisi + ' / ' + r.shift + ' / ' + r.jabatan], ['Insentif jabatan', r.tarif], ['Pejabat penanda tangan', esc(r.pejabat.join(', ') || '-')], ['Lokasi dapur', r.lokasi ? 'ya' : '-'],
      ['Akun', r.akun ? r.akun.dibuat.length + ' dibuat' + (r.akun.dilewati.length ? ', ' + r.akun.dilewati.length + ' dilewati (' + esc(r.akun.dilewati.map(function (x) { return x.nama + ': ' + x.alasan; }).join('; ')) + ')' : '') : (r.akunAkanDibuat != null ? '± ' + r.akunAkanDibuat + ' akan dibuat' : '-')]], { rapat: 1 }) +
      (r.peringatan && r.peringatan.length ? '<div class="pesan galat kecil">' + r.peringatan.slice(0, 10).map(esc).join('<br>') + '</div>' : '');
  }
  function kartuPindahLama() {
    return '<div class="kartu" style="margin-top:14px" id="pl"><h2 style="margin-top:0">Pindahkan data dari portal lama</h2>' +
      '<p class="kecil mute">Relawan (divisi, jabatan, tarif, shift), staf (Kepala SPPG, pengawas), instansi sekolah & Posyandu, PIC dan penugasannya, serta lokasi dapur. Aman diulang: data yang sama diperbarui, tidak digandakan. Tidak mengubah portal lama.</p>' +
      '<h3>Cara 1 · Tautan spreadsheet</h3><label class="f"><span>Tautan "DATABASE PORTAL SPPG" lama</span><input id="pl_p" placeholder="https://docs.google.com/spreadsheets/d/…"></label>' +
      '<label class="f"><span>Tautan "DATABASE SIPANDU (BARU)"</span><input id="pl_s" placeholder="https://docs.google.com/spreadsheets/d/…"><small>Akun Google pemasang portal baru harus bisa membuka kedua spreadsheet.</small></label>' +
      '<h3>Cara 2 · Unggah Excel</h3><p class="kecil mute">Pilih berkas pindahan yang sudah disiapkan, atau unduh kedua spreadsheet lama (File › Download › Microsoft Excel) lalu pilih keduanya.</p><input type="file" id="pl_f" accept=".xlsx" multiple>' +
      '<label class="f centang" style="margin-top:12px"><input type="checkbox" id="pl_a" checked><span>Buatkan akun untuk semua (relawan, staf, PIC) setelah pindah</span></label>' +
      '<button class="btn utama penuh" id="pl_ok">Periksa dulu</button><div id="pl_h" style="margin-top:12px"></div></div>';
  }
  function pasangPindahLama(w) {
    var sumber = null;
    $('#pl_ok', w).onclick = function () {
      var b = this, files = Array.prototype.slice.call($('#pl_f', w).files || []);
      var p = $('#pl_p', w).value.trim(), sp = $('#pl_s', w).value.trim();
      if (!files.length && !p && !sp) return P.toast('Isi tautan atau pilih berkas Excel.', true);
      P.sibuk(b, true);
      (files.length ? bacaLembarLama(files).then(function (l) { return { lembar: l }; }) : Promise.resolve({ portal_id: p, sipandu_id: sp })).then(function (src) {
        sumber = src;
        return P.api('imporLama', Object.assign({ pratinjau: true }, src));
      }).then(function (r) {
        P.sibuk(b, false);
        $('#pl_h', w).innerHTML = '<p><b>Pratinjau</b> (belum ada yang disimpan):</p>' + ringkasLama(r) + '<button class="btn utama penuh" id="pl_go" style="margin-top:10px">Pindahkan sekarang</button>';
        $('#pl_go', w).onclick = function () {
          var g = this; P.sibuk(g, true); g.textContent = 'Memindahkan… (bisa 1–2 menit)';
          P.api('imporLama', Object.assign({ buatAkun: $('#pl_a', w).checked, kirimWa: false }, sumber)).then(function (h) {
            $('#pl_h', w).innerHTML = '<p><b>Selesai.</b></p>' + ringkasLama(h) + (h.akun && h.akun.dibuat.length ? tabelAkun(h.akun.dibuat) : '');
            var x = $('[data-xls]', w); if (x) x.onclick = function () { unduhAkun(h.akun.dibuat, 'Akun portal baru ' + A.tglLokal()); };
            var c = $('[data-cetak]', w); if (c) c.onclick = function () { window.print(); };
            PJ_CACHE = null; ORANG_CACHE = null;
          }, function (e) { P.sibuk(g, false); P.galat(e); });
        };
      }, function (e) { P.sibuk(b, false); P.galat(e); });
    };
  }
  var imporLamaAwal = P.ORANG.impor[1];
  P.ORANG.impor = ['Impor data lama', function (w) {
    imporLamaAwal(w);
    if (!P.S.sesi.admin) return;
    w.insertAdjacentHTML('afterbegin', kartuPindahLama().replace('style="margin-top:14px"', 'style="margin-bottom:14px"'));
    pasangPindahLama(w);
  }];

  P.PENGATURAN.lab = ['Lab uji', function (w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('labStatus').then(function (st) {
      var langkah = [
        ['Admin', 'Beranda, Jadwal (jadwal 15 hari sudah ada), Kehadiran › Pengajuan (izin & koreksi menunggu), Rekap, Insentif › Periode [UJI], Informasi, Pengaturan › Lab uji.'],
        ['Kepala SPPG', 'Setujui menu yang diajukan, periksa insentif & pengajuan biaya, lihat penilaian dan informasi.'],
        ['Pengawas Gizi', 'Perencanaan menu: lihat menu uji, ajukan; Pengawas Gizi meninjau sebelum Kepala menyetujui.'],
        ['Pengawas Keuangan', 'Insentif › Periode [UJI]: kunci rekap, periksa, lalu Kepala setujui; buat Pengajuan biaya; nota pemasok di Gudang.'],
        ['Administrasi / Asisten Lapangan', 'Atur jadwal (Tambah, Salin minggu lalu, Pilih), putuskan izin & koreksi, Dokumen › Formulir cetak (BAST, surat jalan, label ompreng).'],
        ['Koordinator', 'Lihat jadwal & kehadiran divisinya, ajukan koreksi untuk rekan, beri penilaian.'],
        ['Juru Utama Masak', 'Menu hari ini, kebutuhan bahan, catat bahan dipakai di Gudang.'],
        ['Relawan', 'Kartu absen (QR), Jadwal saya (7 hari lalu ada alfa/terlambat/lupa pulang), Ajukan izin/koreksi, Insentif saya, Pengumuman.'],
        ['Petugas Absen', 'Pindai kartu/QR relawan uji untuk absen masuk dan pulang.'],
        ['Pemasok', 'Pesanan bahan besok, unggah nota/invoice.'],
        ['PIC sekolah / Posyandu', 'Konfirmasi penerimaan hari ini (Posyandu kemarin sengaja belum), Pendataan penerima, Menu untuk orang tua, Insentif PIC.']
      ];
      w.innerHTML = '<div class="kartu"><h2 style="margin-top:0">Lab uji</h2><p class="kecil mute">Mengisi data uji untuk mencoba <b>semua peran dan alur</b> sebelum dipakai sungguhan: 16 akun (relawan 3 divisi, koordinator, Juru Utama Masak, Asisten Lapangan, Administrasi, Kepala SPPG, Pengawas Keuangan, Pengawas Gizi, petugas absen, pemasok, PIC SD, PIC Posyandu), SD dan Posyandu uji, jadwal 15 hari (7 hari lalu sampai 7 hari ke depan), absen 7 hari lalu (hadir, terlambat, alfa, lupa pulang, izin), izin & koreksi yang menunggu keputusan, periode insentif relawan dan PIC, menu (dari paket menu yang ada, hanya di tanggal yang belum bermenu), ritase, konfirmasi penerimaan, penilaian, pengumuman, pengaduan, pesanan bahan, nota dan barang masuk pemasok. Semua bernama <b>[UJI]</b>. Satu tombol menghapus semuanya, termasuk yang dibuat akun uji selama uji coba. Data asli tidak diubah.</p>' +
        (st.ada ? '<div class="pesan info">Data uji sedang ada (' + st.orang + ' orang' + (st.baris ? ', ' + st.baris + ' baris data' : '') + ').</div><button class="btn bahaya penuh" id="lab_h">Hapus semua data uji</button>' : '<button class="btn utama penuh" id="lab_i">Isi data uji</button><p class="kecil mute" style="margin-top:6px">Butuh ±1–2 menit.</p>') +
        '<div id="lab_r" style="margin-top:12px"></div>' +
        '<h3>Yang bisa dicoba per akun</h3><div class="tbl-wrap"><table class="tbl"><tr><th>Akun</th><th>Coba</th></tr>' + langkah.map(function (x) { return '<tr><td><b>' + x[0] + '</b></td><td class="kecil">' + x[1] + '</td></tr>'; }).join('') + '</table></div>' +
        '<p class="kecil mute">Masuk dengan akun uji di HP atau jendela penyamaran (incognito) supaya akun Admin tetap masuk. Akun uji wajib ganti sandi saat pertama masuk. Selesai uji: tekan <b>Hapus semua data uji</b>.</p></div>';
      var i = $('#lab_i'); if (i) i.onclick = function () {
        P.sibuk(i, true);
        P.api('labIsi', {}).then(function (r) {
          $('#lab_r').innerHTML = '<p>' + r.akun.length + ' akun · ' + r.jadwal + ' jadwal · ' + (r.absen || 0) + ' absen · ' + (r.menu || 0) + ' menu uji' + (r.menuAsli ? ' (+' + r.menuAsli + ' hari memakai menu asli)' : '') + ' · ' + r.periode + ' periode · ' + r.penerima + ' penerima contoh.</p>' + tabelAkun(r.akun.map(function (a) { return { nama: a.nama + (a.sebagai ? ' — ' + a.sebagai : ''), login: a.login, sandi: a.sandi }; }));
          $('[data-xls]', w).onclick = function () { unduhAkun(r.akun, 'Akun lab uji'); };
          $('[data-cetak]', w).onclick = function () { window.print(); };
          i.remove(); ORANG_CACHE = null;
        }, function (e) { P.sibuk(i, false); P.galat(e); });
      };
      var h = $('#lab_h'); if (h) h.onclick = function () {
        P.konfirmasi('Hapus semua data uji?', 'Semua orang, akun, jadwal, periode, instansi, penerima, serta absen/koreksi/pengajuan yang dibuat selama uji dihapus. Data asli tidak tersentuh.', 'Hapus', true).then(function (ya) {
          if (!ya) return; P.sibuk(h, true);
          P.api('labHapus', {}).then(function (r) { P.toast(r.dihapus + ' data uji dihapus.'); ORANG_CACHE = null; P.PENGATURAN.lab[1](w); }, function (e) { P.sibuk(h, false); P.galat(e); });
        });
      };
    }, function (e) { P.gagalMuat(w, e, function () { P.PENGATURAN.lab[1](w); }); });
  }, function () { return P.S.sesi && P.S.sesi.admin; }];

  // Rincian orang: buat surat pernyataan / PKS langsung
  P.DETAIL_ORANG.push(function (x, jenis) {
    if (!P.bolehUbah('DOKUMEN') || jenis === 'STAF') return [];
    var buat = function (jenisDok, l) {
      var d = { jenis: jenisDok, orang_id: x.orang_id };
      if (jenisDok === 'PKS_PIC') d.instansi_id = x.instansi_id;
      var t = new Date(); d.data = { mulai: P.tglIndo(A.tglLokal(t)), selesai: P.tglIndo(A.tglLokal(new Date(t.getFullYear(), 11, 31))) };
      P.api('dokumenBuat', d).then(function (r) { l.tutup(); lihatDok(r.id, function () {}); }, P.galat);
    };
    return jenis === 'PIC' ? [{ label: 'Buat PKS', klik: function (l) { buat('PKS_PIC', l); } }] :
      [{ label: 'Surat pernyataan', klik: function (l) { buat('PERNYATAAN_RELAWAN', l); } }, { label: 'Buat PKS', klik: function (l) { buat('PKS_RELAWAN', l); } }];
  });

  P.RUTE.penerima = vPenerima;
  P.RUTE.dokumen = vDokumen;
  P.RUTE.informasi = vInformasi;
})(window.Portal);
