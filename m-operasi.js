/* 1.48 — Lapor kendala, pengajuan barang, alergi penerima manfaat, pendataan ulang tahun ajaran, panduan singkat per peran. */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  var hariIni = function () { return A.tglLokal(); };
  var tgl = function (t) { return t ? P.tglIndo(t) : '-'; };
  var ST_K = { BARU: ['Baru', 'merah'], DITANGANI: ['Ditangani', 'kuning'], SELESAI: ['Selesai', 'hijau'], BATAL: ['Batal', ''] };
  var ST_B = { DIAJUKAN: ['Diajukan', 'kuning'], DISETUJUI: ['Disetujui', 'biru'], DITOLAK: ['Ditolak', 'merah'], DISERAHKAN: ['Diserahkan', 'hijau'], BATAL: ['Batal', ''] };
  var TK = { RINGAN: ['Ringan', ''], SEDANG: ['Sedang', 'kuning'], BERAT: ['Berat', 'merah'] };
  var lenc = function (peta, k) { var x = peta[k] || [k, '']; return A.lencana(x[0], x[1]); };

  // ================= LAPOR KENDALA =================
  function formKendala(selesai) {
    P.api('kendala', { aksi: 'definisi' }).then(function (D) {
      P.lembar({ judul: 'Lapor kendala', isi:
        '<p class="kecil mute" style="margin-top:0">Untuk masalah operasional: alat rusak, listrik/air/gas, kendaraan, bahan kurang, petugas kurang, atau portal/alat absen. Masalah keamanan pangan (makanan basi, keracunan) laporkan sebagai <b>insiden</b>.</p>' +
        '<label class="f"><span class="wajib">Jenis kendala</span><select id="kd_k"><option value="">Pilih…</option>' + D.kategori.map(function (x) { return '<option value="' + esc(x.k) + '">' + esc(x.nama) + '</option>'; }).join('') + '</select></label>' +
        '<div class="baris" style="gap:8px;flex-wrap:wrap"><label class="f mini"><span>Seberapa mengganggu?</span><select id="kd_t"><option value="RINGAN">Ringan</option><option value="SEDANG">Sedang (memperlambat kerja)</option><option value="BERAT">Berat (produksi/distribusi terhenti)</option></select></label>' +
        '<label class="f mini"><span>Divisi</span><select id="kd_d"><option value="">—</option>' + D.divisi.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === D.divisiSaya ? ' selected' : '') + '>' + esc(x.nama) + '</option>'; }).join('') + '</select></label></div>' +
        '<label class="f"><span>Lokasi / alat</span><input id="kd_l" placeholder="mis. kompor nomor 2, freezer gudang"></label>' +
        '<label class="f"><span class="wajib">Apa kendalanya?</span><textarea id="kd_u" placeholder="Apa yang terjadi, sejak kapan, apa yang sudah dicoba"></textarea></label>' +
        '<label class="f"><span>Foto (opsional)</span><input type="file" id="kd_f" accept="image/*" capture="environment"></label>',
        tombol: [{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Kirim', kelas: 'utama', klik: function (y, btn) {
          var fl = $('#kd_f').files[0]; P.sibuk(btn, true);
          (fl ? A.bacaBerkas(fl, { sisi: 1280 }) : Promise.resolve(null)).then(function (ft) {
            return P.api('kendala', { aksi: 'lapor', kategori: $('#kd_k').value, tingkat: $('#kd_t').value, divisi_id: $('#kd_d').value, lokasi: $('#kd_l').value, uraian: $('#kd_u').value, foto: ft ? ft.data : '' });
          }).then(function (r) { y.tutup(); P.toast('Kendala ' + r.nomor + ' terkirim ke pengelola.'); if (selesai) selesai(); }, function (e) { P.sibuk(btn, false); P.galat(e); });
        } }] });
    }, P.galat);
  }
  function barisKendala(x, tombol) {
    return '<div class="kartu" style="margin:8px 0"><div class="baris antara" style="align-items:flex-start;gap:8px"><div><b>' + esc(x.kategoriNama) + '</b> ' + lenc(ST_K, x.status) + ' ' + lenc(TK, x.tingkat) +
      '<div class="kecil mute">' + esc([x.nomor, tgl(x.tanggal) + (x.jam ? ' ' + x.jam : ''), x.divisi, x.lokasi, x.pelapor ? 'oleh ' + x.pelapor : ''].filter(Boolean).join(' · ')) + '</div>' +
      '<p style="margin:6px 0 0">' + esc(x.uraian) + '</p>' + (x.tindak_lanjut ? '<p class="kecil" style="margin:6px 0 0"><b>Tindak lanjut:</b> ' + esc(x.tindak_lanjut) + (x.ditangani_oleh ? ' <span class="mute">(' + esc(x.ditangani_oleh) + ')</span>' : '') + '</p>' : '') +
      '</div>' + (tombol || '') + '</div></div>';
  }
  function vKendala(main) {
    main.innerHTML = A.kepalaHal('Kendala operasional', 'Laporan alat, fasilitas, kendaraan, bahan, dan petugas dari semua divisi.', '<button class="btn utama" id="kd_baru">Lapor kendala</button>') + '<div id="kd_w"><div class="kerangka"></div></div>';
    $('#kd_baru').onclick = function () { formKendala(function () { vKendala(main); }); };
    var w = $('#kd_w');
    P.api('kendala', { aksi: 'daftar' }).then(function (d) {
      var h = d.hitung, saring = 'BUKA';
      var gambar = function () {
        var rows = d.baris.filter(function (x) { return saring === 'SEMUA' || (saring === 'BUKA' ? (x.status === 'BARU' || x.status === 'DITANGANI') : x.status === saring); });
        $('#kd_isi').innerHTML = rows.length ? rows.map(function (x) { return barisKendala(x, d.kelola ? '<button class="btn kecil" data-kd="' + esc(x.id) + '">Tindak lanjut</button>' : ''); }).join('') : P.kosong('Tidak ada kendala', saring === 'BUKA' ? 'Semua kendala sudah ditangani.' : 'Tidak ada data pada saringan ini.');
        $$('[data-kd]', w).forEach(function (b) { b.onclick = function () { tindakKendala(d.baris.filter(function (x) { return x.id === b.dataset.kd; })[0], function () { vKendala(main); }); }; });
      };
      w.innerHTML = '<div class="baris" style="gap:6px;flex-wrap:wrap;margin:6px 0 10px">' + [['BUKA', 'Belum selesai (' + ((h.BARU || 0) + (h.DITANGANI || 0)) + ')'], ['SELESAI', 'Selesai (' + (h.SELESAI || 0) + ')'], ['SEMUA', 'Semua']].map(function (s, i) { return '<button class="chip' + (i ? '' : ' on') + '" data-sr="' + s[0] + '">' + esc(s[1]) + '</button>'; }).join('') + '</div><div id="kd_isi"></div>';
      $$('[data-sr]', w).forEach(function (b) { b.onclick = function () { saring = b.dataset.sr; $$('[data-sr]', w).forEach(function (c) { c.classList.toggle('on', c === b); }); gambar(); }; });
      gambar();
    }, function (e) { P.gagalMuat(w, e, function () { vKendala(main); }); });
  }
  function tindakKendala(x, selesai) {
    var l = P.lembar({ judul: 'Kendala ' + x.nomor, isi: barisKendala(x) + (x.adaFoto ? '<button class="btn kecil" id="kd_ft">Lihat foto</button><div id="kd_ftw"></div>' : '') +
      '<label class="f"><span>Status</span><select id="kd_st">' + ['BARU', 'DITANGANI', 'SELESAI', 'BATAL'].map(function (s) { return '<option value="' + s + '"' + (s === x.status ? ' selected' : '') + '>' + ST_K[s][0] + '</option>'; }).join('') + '</select></label>' +
      '<label class="f"><span>Tindak lanjut</span><textarea id="kd_tl" placeholder="Apa yang dilakukan, siapa, kapan">' + esc(x.tindak_lanjut || '') + '</textarea></label><p class="kecil mute">Pelapor diberi tahu saat status berubah.</p>',
      tombol: [{ label: 'Tutup', klik: function (y) { y.tutup(); } }, { label: 'Simpan', kelas: 'utama', klik: function (y, btn) {
        P.sibuk(btn, true); P.api('kendala', { aksi: 'tindak', id: x.id, status: $('#kd_st').value, tindak_lanjut: $('#kd_tl').value }).then(function () { y.tutup(); P.toast('Tersimpan.'); selesai(); }, function (e) { P.sibuk(btn, false); P.galat(e); });
      } }] });
    var f = $('#kd_ft', l.root); if (f) f.onclick = function () { P.sibuk(f, true); P.api('kendala', { aksi: 'foto', id: x.id }).then(function (b) { f.remove(); $('#kd_ftw', l.root).innerHTML = '<img alt="Foto kendala" style="max-width:100%;border-radius:8px" src="data:' + esc(b.mime || 'image/jpeg') + ';base64,' + b.data + '">'; }, function (e) { P.sibuk(f, false); P.galat(e); }); };
  }

  // ================= PENGAJUAN BARANG =================
  function formBarang(selesai) {
    P.api('pengajuanBarang', { aksi: 'definisi' }).then(function (D) {
      var l = P.lembar({ judul: 'Ajukan barang ke gudang', isi:
        '<p class="kecil mute" style="margin-top:0">Pilih dari daftar bahan gudang. Bila barangnya tidak ada di daftar (mis. sabun, plastik), tulis namanya sendiri.</p>' +
        '<label class="f"><span>Bahan / barang gudang</span><input id="pb_cari" list="pb_list" placeholder="Ketik nama, mis. minyak goreng"><datalist id="pb_list">' + D.bahan.map(function (b) { return '<option value="' + esc(b.nama) + '">' + esc(b.satuan) + '</option>'; }).join('') + '</datalist></label>' +
        '<div class="baris" style="gap:8px;flex-wrap:wrap"><label class="f mini"><span class="wajib">Jumlah</span><input id="pb_j" inputmode="decimal"></label><label class="f mini"><span>Satuan</span><input id="pb_s" placeholder="kg, liter, pcs…"></label>' +
        '<label class="f mini"><span>Dibutuhkan tanggal</span><input type="date" id="pb_t" value="' + hariIni() + '" min="' + hariIni() + '"></label></div>' +
        '<label class="f mini"><span>Divisi</span><select id="pb_d"><option value="">—</option>' + D.divisi.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === D.divisiSaya ? ' selected' : '') + '>' + esc(x.nama) + '</option>'; }).join('') + '</select></label>' +
        '<label class="f"><span>Untuk apa?</span><textarea id="pb_a" placeholder="mis. tambahan minyak untuk menu ayam goreng"></textarea></label>',
        tombol: [{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Ajukan', kelas: 'utama', klik: function (y, btn) {
          var nama = $('#pb_cari').value.trim(), b = D.bahan.filter(function (x) { return x.nama.toLowerCase() === nama.toLowerCase(); })[0];
          P.sibuk(btn, true);
          P.api('pengajuanBarang', { aksi: 'ajukan', bahan_id: b ? b.id : '', nama_barang: nama, jumlah: $('#pb_j').value, satuan: $('#pb_s').value || (b ? b.satuan : ''), perlu_tanggal: $('#pb_t').value, divisi_id: $('#pb_d').value, alasan: $('#pb_a').value })
            .then(function (r) { y.tutup(); P.toast('Pengajuan ' + r.nomor + ' terkirim.'); if (selesai) selesai(); }, function (e) { P.sibuk(btn, false); P.galat(e); });
        } }] });
      $('#pb_cari', l.root).oninput = function () { var b = D.bahan.filter(function (x) { return x.nama.toLowerCase() === this.value.trim().toLowerCase(); }, this)[0]; if (b) $('#pb_s', l.root).value = b.satuan; };
    }, P.galat);
  }
  function barisBarang(x, tombol) {
    return '<div class="kartu" style="margin:8px 0"><div class="baris antara" style="align-items:flex-start;gap:8px"><div><b>' + esc(x.nama_barang) + '</b> · ' + A.angka(x.jumlah, 2) + ' ' + esc(x.satuan || '') + ' ' + lenc(ST_B, x.status) +
      '<div class="kecil mute">' + esc([x.nomor, 'diajukan ' + tgl(x.tanggal), x.perlu_tanggal && x.perlu_tanggal !== x.tanggal ? 'perlu ' + tgl(x.perlu_tanggal) : '', x.pemohon, x.divisi].filter(Boolean).join(' · ')) + '</div>' +
      (x.alasan ? '<p class="kecil" style="margin:4px 0 0">' + esc(x.alasan) + '</p>' : '') +
      (x.stok != null ? '<p class="kecil" style="margin:4px 0 0">Stok gudang: <b>' + A.angka(x.stok, 2) + ' ' + esc(x.satuan || '') + '</b>' + (x.stok < x.jumlah ? ' <span class="lencana merah">kurang</span>' : '') + '</p>' : '') +
      (x.jumlah_disetujui != null && x.status !== 'DIAJUKAN' ? '<p class="kecil" style="margin:4px 0 0">Disetujui: ' + A.angka(x.jumlah_disetujui, 2) + ' ' + esc(x.satuan || '') + (x.diputus_oleh ? ' oleh ' + esc(x.diputus_oleh) : '') + '</p>' : '') +
      (x.catatan ? '<p class="kecil" style="margin:4px 0 0"><b>Catatan:</b> ' + esc(x.catatan) + '</p>' : '') + '</div>' + (tombol || '') + '</div></div>';
  }
  /** Tab Gudang › Pengajuan */
  P.gPengajuanBarang = function (w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('pengajuanBarang', { aksi: 'daftar' }).then(function (d) {
      var buka = d.baris.filter(function (x) { return x.status === 'DIAJUKAN' || x.status === 'DISETUJUI'; }), lain = d.baris.filter(function (x) { return buka.indexOf(x) < 0; });
      w.innerHTML = '<div class="baris antara" style="margin-bottom:8px"><div class="kecil mute">Permintaan barang dari divisi. Setujui, lalu tekan <b>Serahkan</b> saat barang diambil — stok gudang otomatis berkurang.</div><button class="btn" id="pb_baru">Ajukan</button></div>' +
        '<h3>Perlu diproses (' + buka.length + ')</h3>' + (buka.length ? buka.map(function (x) {
          return barisBarang(x, d.kelola ? (x.status === 'DIAJUKAN' ? '<div class="baris" style="gap:6px"><button class="btn kecil" data-tolak="' + esc(x.id) + '">Tolak</button><button class="btn kecil utama" data-setuju="' + esc(x.id) + '">Setujui</button></div>' : '<button class="btn kecil utama" data-serah="' + esc(x.id) + '">Serahkan</button>') : '');
        }).join('') : P.kosong('Tidak ada pengajuan', 'Semua pengajuan sudah diproses.')) +
        (lain.length ? '<details style="margin-top:12px"><summary><b>Riwayat 30 hari (' + lain.length + ')</b></summary>' + lain.map(function (x) { return barisBarang(x); }).join('') + '</details>' : '');
      var ulang = function () { P.gPengajuanBarang(w); };
      $('#pb_baru', w).onclick = function () { formBarang(ulang); };
      var cari = function (id) { return d.baris.filter(function (x) { return x.id === id; })[0]; };
      $$('[data-setuju]', w).forEach(function (b) { b.onclick = function () {
        var x = cari(b.dataset.setuju);
        P.lembar({ judul: 'Setujui ' + x.nomor, isi: barisBarang(x) + '<label class="f mini"><span>Jumlah disetujui (' + esc(x.satuan || '') + ')</span><input id="pb_js" inputmode="decimal" value="' + esc(x.jumlah) + '"></label><label class="f"><span>Catatan (opsional)</span><input id="pb_c"></label>',
          tombol: [{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Setujui', kelas: 'utama', klik: function (y, bt) { P.sibuk(bt, true); P.api('pengajuanBarang', { aksi: 'putus', id: x.id, setuju: true, jumlah_disetujui: $('#pb_js').value, catatan: $('#pb_c').value }).then(function () { y.tutup(); P.toast('Disetujui. Pemohon diberi tahu.'); ulang(); }, function (e) { P.sibuk(bt, false); P.galat(e); }); } }] });
      }; });
      $$('[data-tolak]', w).forEach(function (b) { b.onclick = function () {
        var x = cari(b.dataset.tolak);
        P.lembar({ judul: 'Tolak ' + x.nomor, isi: '<label class="f"><span class="wajib">Alasan</span><textarea id="pb_c"></textarea></label>',
          tombol: [{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Tolak', kelas: 'utama bahaya', klik: function (y, bt) { P.sibuk(bt, true); P.api('pengajuanBarang', { aksi: 'putus', id: x.id, setuju: false, catatan: $('#pb_c').value }).then(function () { y.tutup(); P.toast('Ditolak.'); ulang(); }, function (e) { P.sibuk(bt, false); P.galat(e); }); } }] });
      }; });
      $$('[data-serah]', w).forEach(function (b) { b.onclick = function () {
        var x = cari(b.dataset.serah);
        P.konfirmasi('Serahkan barang?', x.nama_barang + ' ' + (x.jumlah_disetujui != null ? x.jumlah_disetujui : x.jumlah) + ' ' + (x.satuan || '') + ' diserahkan ke ' + (x.pemohon || 'pemohon') + '.' + (x.bahan_id ? ' Stok gudang dikurangi otomatis.' : ''), 'Serahkan').then(function (ya) {
          if (ya) P.api('pengajuanBarang', { aksi: 'serahkan', id: x.id }).then(function () { P.toast('Diserahkan.'); ulang(); }, P.galat);
        });
      }; });
    }, function (e) { P.gagalMuat(w, e, function () { P.gPengajuanBarang(w); }); });
  };

  P.SAYA.push(function (main) {
    if (!P.S.sesi || P.S.sesi.pemasok) return;
    var k = document.createElement('a'); k.className = 'kartu'; k.href = '#/panduan'; k.style.cssText = 'display:block;margin-top:14px;text-decoration:none;color:inherit';
    k.innerHTML = '<b>Panduan singkat peran Anda</b><div class="kecil mute">Satu halaman: apa yang dikerjakan di portal dan setiap hari.</div>';
    main.appendChild(k);
  });
  // ================= PROFIL SAYA: kartu kendala & pengajuan barang =================
  P.SAYA.push(function (main) {
    var s = P.S.sesi; if (!s || s.pemasok) return;
    var pic = (s.peran || []).every(function (p) { return p.kode === 'PIC'; }) && (s.peran || []).length;
    var k = document.createElement('div'); k.className = 'kartu'; k.style.marginTop = '14px'; k.id = 'saya_kendala';
    k.innerHTML = '<h2>Kendala & kebutuhan barang</h2><p class="kecil mute">Alat rusak, listrik mati, bahan kurang, atau butuh barang dari gudang? Sampaikan di sini supaya cepat ditangani.</p>' +
      '<div class="baris" style="gap:8px;flex-wrap:wrap"><button class="btn utama" id="sk_k">Lapor kendala</button>' + (pic ? '' : '<button class="btn" id="sk_b">Ajukan barang</button>') + '</div><div id="sk_w"></div>';
    main.appendChild(k);
    var muat = function () {
      Promise.all([P.api('kendala', { aksi: 'saya' }), pic ? Promise.resolve({ baris: [] }) : P.api('pengajuanBarang', { aksi: 'saya' })]).then(function (r) {
        var kd = r[0].baris.slice(0, 5), pb = r[1].baris.slice(0, 5);
        $('#sk_w', k).innerHTML = (kd.length ? '<h3 style="margin:14px 0 6px">Kendala saya</h3>' + kd.map(function (x) { return barisKendala(x); }).join('') : '') +
          (pb.length ? '<h3 style="margin:14px 0 6px">Pengajuan barang saya</h3>' + pb.map(function (x) { return barisBarang(x, x.status === 'DIAJUKAN' ? '<button class="btn kecil" data-btl="' + esc(x.id) + '">Batalkan</button>' : ''); }).join('') : '');
        $$('[data-btl]', k).forEach(function (b) { b.onclick = function () { P.api('pengajuanBarang', { aksi: 'batal', id: b.dataset.btl }).then(function () { P.toast('Dibatalkan.'); muat(); }, P.galat); }; });
      }, function () {});
    };
    $('#sk_k', k).onclick = function () { formKendala(muat); };
    var bb = $('#sk_b', k); if (bb) bb.onclick = function () { formBarang(muat); };
    muat();
  });

  // ================= ALERGI PENERIMA MANFAAT =================
  function vAlergi(main) {
    main.innerHTML = A.kepalaHal('Alergi penerima manfaat', 'Catat alergi tiap penerima. Dapur melihat siapa yang perlu menu pengganti bila menu hari itu mengandung alergennya.') +
      '<div id="al_ring"></div><div class="kartu" style="margin-top:12px"><label class="f"><span>Instansi</span><select id="al_ins"><option value="">Pilih instansi…</option></select></label><input id="al_q" placeholder="Cari nama…" style="margin-top:6px;display:none"><div id="al_w"></div></div>';
    kartuAlergi($('#al_ring'), hariIni());
    P.api('penerimaDaftar', {}).then(function (r) {
      var ins = (r.instansi || r.ringkas || []).map(function (x) { return { id: x.id || x.instansi_id, nama: x.nama }; });
      $('#al_ins').innerHTML = '<option value="">Pilih instansi…</option>' + ins.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.nama) + '</option>'; }).join('');
      if (ins.length === 1) { $('#al_ins').value = ins[0].id; muatDaftar(); }
    }, function () {});
    $('#al_ins').onchange = muatDaftar;
    function muatDaftar() {
      var iid = $('#al_ins').value, w = $('#al_w'); if (!iid) { w.innerHTML = ''; return; }
      w.innerHTML = '<div class="kerangka"></div>';
      P.api('alergi', { aksi: 'daftar', instansi_id: iid }).then(function (d) {
        var q = $('#al_q'); q.style.display = ''; q.value = '';
        var nama = function (k) { var a = d.alergen.filter(function (x) { return x.k === k; })[0]; return a ? a.nama : k; };
        var gambar = function () {
          var cari = q.value.trim().toLowerCase(), rows = d.baris.filter(function (x) { return !cari || x.nama.toLowerCase().indexOf(cari) >= 0; });
          var ada = d.baris.filter(function (x) { return x.alergi.length; }).length;
          w.innerHTML = '<p class="kecil mute">' + d.baris.length + ' penerima · <b>' + ada + '</b> punya catatan alergi. Ketuk nama untuk mengubah.</p>' +
            rows.slice(0, 300).map(function (x) {
              return '<button class="baris antara al-baris" data-p="' + esc(x.id) + '" style="width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--garis,#eee);padding:8px 2px;cursor:pointer"><span>' + esc(x.nama) + (x.menerima ? '' : ' <span class="lencana">tidak menerima</span>') +
                '<br><span class="kecil mute">' + esc(x.sub || x.kategori || '') + '</span></span><span>' + (x.alergi.length ? x.alergi.map(function (k) { return A.lencana(nama(k), 'merah'); }).join(' ') : '<span class="kecil mute">—</span>') + '</span></button>';
            }).join('') + (rows.length > 300 ? '<p class="kecil mute">Tampil 300 pertama; cari nama untuk mempersempit.</p>' : '');
          $$('[data-p]', w).forEach(function (b) { b.onclick = function () { ubahAlergi(d.baris.filter(function (x) { return x.id === b.dataset.p; })[0], d.alergen, function (baru) { var x = d.baris.filter(function (y) { return y.id === baru.id; })[0]; x.alergi = baru.alergi; x.catatan = baru.catatan; gambar(); kartuAlergi($('#al_ring'), hariIni()); }); }; });
        };
        q.oninput = gambar; gambar();
      }, function (e) { P.gagalMuat(w, e, muatDaftar); });
    }
  }
  function ubahAlergi(x, alergen, selesai) {
    P.lembar({ judul: 'Alergi · ' + x.nama, isi: '<p class="kecil mute" style="margin-top:0">Centang semua yang membuatnya alergi. Kosongkan semua bila tidak ada.</p>' +
      alergen.map(function (a) { return '<label class="baris" style="gap:8px;padding:6px 0"><input type="checkbox" value="' + esc(a.k) + '"' + (x.alergi.indexOf(a.k) >= 0 ? ' checked' : '') + '> ' + esc(a.nama) + '</label>'; }).join('') +
      '<label class="f"><span>Catatan (mis. alergi udang berat, ganti lauk dengan telur)</span><input id="al_c" value="' + esc(x.catatan || '') + '"></label>',
      tombol: [{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Simpan', kelas: 'utama', klik: function (y, btn) {
        var pilih = $$('input[type=checkbox]:checked', y.root).map(function (c) { return c.value; });
        P.sibuk(btn, true); P.api('alergi', { aksi: 'simpan', id: x.id, alergi: pilih, catatan: $('#al_c').value }).then(function (r) { y.tutup(); P.toast('Tersimpan.'); selesai(r); }, function (e) { P.sibuk(btn, false); P.galat(e); });
      } }] });
  }
  /** Kartu ringkas alergi untuk satu tanggal (dipakai di halaman Alergi dan Menu hari ini). */
  function kartuAlergi(w, tanggal) {
    if (!w) return;
    P.api('alergi', { aksi: 'ringkas', tanggal: tanggal }).then(function (r) {
      if (!r.total) { w.innerHTML = '<div class="kartu kecil mute">Belum ada penerima dengan catatan alergi.</div>'; return; }
      w.innerHTML = '<div class="kartu' + (r.totalBentrok ? ' peringatan' : '') + '"><div class="baris antara"><b>Alergi · ' + esc(P.tglIndo(r.tanggal)) + '</b><span class="kecil">' + r.total + ' penerima alergi' + (r.totalBentrok ? ' · <b style="color:#b3261e">' + r.totalBentrok + ' perlu menu pengganti</b>' : '') + '</span></div>' +
        (r.menuAlergen.length ? '<p class="kecil" style="margin:6px 0">Menu hari itu mengandung: ' + r.menuAlergen.map(function (m) { return '<b>' + esc(m.nama) + '</b> (' + esc(m.hidangan.join(', ')) + ')'; }).join('; ') + '</p>' : '<p class="kecil mute" style="margin:6px 0">Menu hari itu belum ada atau tidak mengandung alergen umum.</p>') +
        r.instansi.map(function (g) {
          return '<details' + (g.bentrok ? ' open' : '') + ' style="margin-top:6px"><summary><b>' + esc(g.instansi) + '</b> · ' + g.jumlah + ' alergi' + (g.bentrok ? ' · <span style="color:#b3261e">' + g.bentrok + ' bentrok menu</span>' : '') + '</summary>' +
            g.orang.map(function (o) { return '<div class="kecil" style="padding:4px 0;border-bottom:1px dashed var(--garis,#eee)">' + (o.nama ? '<b>' + esc(o.nama) + '</b> · ' : '') + esc(o.alergi.join(', ')) + (o.catatan ? ' · ' + esc(o.catatan) : '') + (o.bentrok.length ? '<br><span style="color:#b3261e">⚠ ' + esc(o.bentrok.join(' · ')) + '</span>' : '') + '</div>'; }).join('') + '</details>';
        }).join('') + '</div>';
    }, function () { w.innerHTML = ''; });
  }
  P.kartuAlergi = kartuAlergi;

  // ================= PENDATAAN ULANG TAHUN AJARAN =================
  // 1.49.1: Pendataan ulang untuk semua instansi (sekolah & Posyandu). Buka/kunci pendataan diatur dari sini.
  var JENIS_ULANG = [['SEMUA', 'Semua instansi'], ['SATDIK', 'Sekolah saja'], ['POSYANDU', 'Posyandu saja']];
  function vTahunAjaran(main) {
    main.innerHTML = A.kepalaHal('Pendataan ulang', 'Memastikan penerima masih berhak: siswa naik kelas atau lulus, balita lewat usia, ibu selesai menyusui atau sudah melahirkan. Data lama tidak dihapus.') + '<div id="ta_w"><div class="kerangka"></div></div>';
    var w = $('#ta_w');
    P.api('tahunAjaran', { aksi: 'status' }).then(function (s) {
      var aktif = !!s.ta, jn = (JENIS_ULANG.filter(function (x) { return x[0] === s.jenis; })[0] || JENIS_ULANG[0])[1];
      var html = '<div class="kartu">' + (aktif ? '<b>Putaran berjalan: ' + esc(s.ta) + '</b><div class="kecil mute">' + esc(jn) + ' · pendataan dibuka' + (s.batas ? ' sampai ' + esc(P.tglIndo(s.batas)) : '') + '</div>'
        : '<b>Belum ada putaran pendataan ulang.</b><div class="kecil mute">Sekolah: menjelang tahun ajaran baru (Juni–Juli). Posyandu: berkala, mis. tiap 3–6 bulan. Pendataan semua instansi dalam putaran dibuka otomatis, lalu dikunci lagi saat putaran ditutup.</div>');
      if (s.kelola) html += '<div class="baris" style="gap:8px;margin-top:10px;flex-wrap:wrap">' + (aktif ? '<button class="btn" id="ta_tutup">Tutup putaran & kunci pendataan</button>' : '<button class="btn utama" id="ta_mulai">Mulai pendataan ulang</button>') + '</div>';
      html += '<ol class="kecil" style="margin:10px 0 0 18px;padding:0"><li>PIC membuka instansinya di bawah ini.</li><li>Tandai <b>Tetap</b> (siswa otomatis naik kelas) atau <b>Keluar</b> beserta alasannya. Yang perlu dicek diberi tanda kuning.</li><li>Ibu hamil yang sudah melahirkan: ubah datanya menjadi Ibu Menyusui di Pendataan. Penerima baru ditambahkan lewat Pendataan.</li></ol></div>';
      html += s.instansi.map(function (i) {
        var total = i.aktif + i.keluar, pct = total ? Math.round(i.sudah / total * 100) : 0;
        return '<div class="kartu" style="margin-top:8px"><div class="baris antara" style="gap:8px"><div><b>' + esc(i.nama) + '</b> ' + A.lencana(i.jenisIns === 'POSYANDU' ? 'Posyandu' : 'Sekolah', '') + ' ' + A.lencana(i.terbuka ? 'Dibuka' : 'Dikunci', i.terbuka ? 'hijau' : '') +
          '<div class="kecil mute">' + i.aktif + ' menerima' + (i.perlu ? ' · <span style="color:var(--kuning)">' + i.perlu + ' perlu dicek</span>' : '') + (aktif ? ' · ' + i.sudah + ' sudah dikonfirmasi, ' + i.keluar + ' keluar' : '') + '</div>' +
          (aktif ? '<div class="kj-bar" style="margin-top:6px"><i style="width:' + pct + '%;background:var(--hijau)"></i></div>' : '') + '</div>' +
          (aktif ? '<button class="btn kecil utama" data-ins="' + esc(i.id) + '">Konfirmasi</button>' : '') + '</div></div>';
      }).join('');
      w.innerHTML = html;
      var m = $('#ta_mulai', w); if (m) m.onclick = function () {
        P.lembar({ judul: 'Mulai pendataan ulang', isi: '<label class="f"><span class="wajib">Untuk</span><select id="ta_j">' + JENIS_ULANG.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('') + '</select></label>' +
          '<label class="f"><span class="wajib">Nama putaran</span><input id="ta_t" value="Tahun ajaran ' + esc(s.saran) + '" maxlength="60"></label><label class="f mini"><span>Batas konfirmasi PIC</span><input type="date" id="ta_b"></label>' +
          '<p class="kecil mute">Pendataan instansi yang dipilih langsung <b>dibuka</b> sampai tanggal batas, dan PIC-nya diberi notifikasi.</p>',
          tombol: [{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Mulai', kelas: 'utama', klik: function (y, b) { P.sibuk(b, true); P.api('tahunAjaran', { aksi: 'mulai', jenis: $('#ta_j').value, ta: $('#ta_t').value, batas: $('#ta_b').value }).then(function (r) { y.tutup(); P.toast('Putaran dimulai; pendataan ' + r.dibuka + ' instansi dibuka.'); vTahunAjaran(main); }, function (e) { P.sibuk(b, false); P.galat(e); }); } }] });
        var jsel = $('#ta_j'); jsel.onchange = function () { var t = $('#ta_t'); if (jsel.value === 'POSYANDU' && /^Tahun ajaran/.test(t.value)) t.value = 'Posyandu ' + new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }); else if (jsel.value !== 'POSYANDU' && /^Posyandu/.test(t.value)) t.value = 'Tahun ajaran ' + s.saran; };
      };
      var t = $('#ta_tutup', w); if (t) t.onclick = function () {
        P.lembar({ judul: 'Tutup putaran ' + s.ta, isi: '<p>Pendataan instansi dalam putaran akan <b>dikunci</b>. Penerima yang belum dikonfirmasi PIC:</p><label class="baris" style="gap:8px"><input type="radio" name="ta_n" value="0" checked> Biarkan tetap menerima</label><label class="baris" style="gap:8px"><input type="radio" name="ta_n" value="1"> Tandai tidak menerima (tidak dikonfirmasi)</label>',
          tombol: [{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Tutup & kunci', kelas: 'utama', klik: function (y, b) { var n = $('input[name=ta_n]:checked', y.root).value === '1'; P.sibuk(b, true); P.api('tahunAjaran', { aksi: 'tutup', nonaktifkanBelum: n }).then(function (r) { y.tutup(); P.toast('Putaran ditutup, ' + r.dikunci + ' instansi dikunci. ' + r.belum + ' belum dikonfirmasi' + (n ? ', ' + r.nonaktif + ' ditandai tidak menerima.' : '.')); vTahunAjaran(main); }, function (e) { P.sibuk(b, false); P.galat(e); }); } }] });
      };
      $$('[data-ins]', w).forEach(function (b) { b.onclick = function () { konfirmasiTA(b.dataset.ins, s.instansi.filter(function (i) { return i.id === b.dataset.ins; })[0].nama, function () { vTahunAjaran(main); }); }; });
    }, function (e) { P.gagalMuat(w, e, function () { vTahunAjaran(main); }); });
  }
  function konfirmasiTA(iid, nama, selesai) {
    P.api('tahunAjaran', { aksi: 'daftar', instansi_id: iid }).then(function (d) {
      var opsiKeluar = d.alasan.filter(function (a) { return d.posyandu ? a.k !== 'LULUS' : ['USIA_LEBIH', 'SELESAI_MENYUSUI'].indexOf(a.k) < 0; });
      var l = P.lembar({ judul: nama + ' · ' + d.ta, isi: '<p class="kecil mute" style="margin-top:0">Pilih untuk tiap penerima. <b>Tetap</b> = masih berhak' + (d.posyandu ? '' : ' (siswa naik kelas otomatis)') + '. Tanda kuning = perlu dicek.' + (d.posyandu ? ' Ibu hamil yang sudah melahirkan: pilih Tetap lalu ubah datanya menjadi Ibu Menyusui di Pendataan.' : '') + '</p>' +
        '<div class="baris" style="gap:6px;flex-wrap:wrap;margin-bottom:6px"><button class="chip" id="ta_semua">Yang belum = Tetap</button><button class="chip" id="ta_saran">Ikuti saran</button></div>' +
        d.baris.map(function (x) {
          var nilai = x.sudah ? (x.menerima ? 'TETAP' : (x.keluar_alasan || 'LAINNYA')) : '';
          var saranK = x.saran && ['USIA_LEBIH', 'SELESAI_MENYUSUI', 'LULUS'].indexOf(x.saran.kode) >= 0 ? x.saran.kode : x.saran ? 'TETAP' : '';
          return '<div class="baris antara" style="gap:6px;padding:6px 0;border-bottom:1px solid var(--garis)"><span><b>' + esc(x.nama) + '</b>' + (x.menerima ? '' : ' ' + A.lencana('tidak menerima', '')) + '<br><span class="kecil mute">' + esc(x.kelas) + (x.kelasBaru ? ' → ' + esc(x.kelasBaru) : '') + '</span>' +
            (x.saran ? '<br><span class="kecil" style="color:var(--kuning)">' + esc(x.saran.teks) + '</span>' : '') + '</span>' +
            '<select data-s="' + esc(x.id) + '" data-saran="' + saranK + '"><option value="">Belum</option><option value="TETAP"' + (nilai === 'TETAP' ? ' selected' : '') + '>Tetap</option>' +
            opsiKeluar.map(function (a) { return '<option value="' + a.k + '"' + (nilai === a.k ? ' selected' : '') + '>Keluar: ' + esc(a.nama) + '</option>'; }).join('') + '</select></div>';
        }).join(''),
        tombol: [{ label: 'Tutup', klik: function (y) { y.tutup(); } }, { label: 'Ubah data di Pendataan', klik: function (y) { y.tutup(); location.hash = '#/penerima/bnba'; } }, { label: 'Simpan', kelas: 'utama', klik: function (y, b) {
          var tetap = [], keluar = [];
          $$('[data-s]', y.root).forEach(function (s) { var x = d.baris.filter(function (r) { return r.id === s.dataset.s; })[0]; if (!s.value || (x.sudah && ((s.value === 'TETAP') === x.menerima) && (s.value === 'TETAP' || s.value === x.keluar_alasan))) return; if (s.value === 'TETAP') tetap.push(s.dataset.s); else keluar.push({ id: s.dataset.s, alasan: s.value }); });
          if (!tetap.length && !keluar.length) { y.tutup(); return; }
          P.sibuk(b, true); P.api('tahunAjaran', { aksi: 'tandai', instansi_id: iid, tetap: tetap, keluar: keluar }).then(function (r) { y.tutup(); P.toast(r.tetap + ' tetap' + (r.naik ? ' (' + r.naik + ' naik kelas)' : '') + ', ' + r.keluar + ' keluar.'); selesai(); }, function (e) { P.sibuk(b, false); P.galat(e); });
        } }] });
      $('#ta_semua', l.root).onclick = function () { $$('[data-s]', l.root).forEach(function (s) { if (!s.value) s.value = 'TETAP'; }); };
      $('#ta_saran', l.root).onclick = function () { $$('[data-s]', l.root).forEach(function (s) { if (s.dataset.saran) s.value = s.dataset.saran; }); };
    }, P.galat);
  }

  // ================= PANDUAN SINGKAT PER PERAN =================
  var PANDUAN = [
    { k: ['ADMIN'], judul: 'Admin', tugas: ['Isi data dasar di Pengaturan: profil SPPG, kop surat, penanda tangan, stempel, periode.', 'Tambah orang (relawan, staf, PIC) dan beri peran di menu Orang.', 'Pantau kartu Kesiapan operasional di Beranda sampai semuanya hijau.', 'Cadangan otomatis tiap malam; cek Pengaturan › Sistem bila ada peringatan.', 'Setiap pembaruan portal: baca Catatan rilis di Pengaturan › Aplikasi.'], harian: ['Buka Beranda: tindak lanjuti "Perlu tindakan".', 'Setujui izin/tukar shift dan koreksi absen.'] },
    { k: ['KEPALA'], judul: 'Kepala SPPG', tugas: ['Menyetujui menu yang diajukan Pengawas Gizi (Perencanaan Menu › Kalender).', 'Menyetujui rekap insentif dan pengajuan biaya.', 'Menandatangani dokumen (otomatis bila tanda tangan digital aktif).', 'Memantau insiden keamanan pangan dan kendala operasional.'], harian: ['Beranda: kehadiran, porsi, kendala, insiden hari ini.', 'Grafik & laporan untuk ringkasan bulanan.'] },
    { k: ['ASLAP'], judul: 'Asisten Lapangan', tugas: ['Mengatur jadwal & shift relawan (Jadwal).', 'Memastikan distribusi dan ritase berjalan; BAST & surat jalan otomatis bertanda tangan.', 'Menindaklanjuti lapor kendala dan menyetujui pengajuan barang.'], harian: ['Pagi: papan kehadiran, siapa belum absen.', 'Siang: konfirmasi penerimaan dari PIC.', 'Sore: kendala & pengajuan barang terbuka.'] },
    { k: ['AHLI_GIZI', 'PENGAWAS_GIZI'], judul: 'Pengawas Gizi', tugas: ['Lengkapi Bahan (satuan, gizi) dan Bank menu (bahan + gram porsi kecil/besar).', 'Susun Paket harian dan isi Kalender, lalu Ajukan ke Kepala.', 'Periksa Kebutuhan bahan; bila hitungan otomatis kurang pas, isi sendiri jumlahnya.', 'Cek kartu Alergi: penerima yang perlu menu pengganti.'], harian: ['Menu besok sudah disetujui?', 'Penilaian rasa & sisa makanan dari PIC.'] },
    { k: ['AKUNTAN', 'PENGAWAS_KEUANGAN'], judul: 'Pengawas Keuangan', tugas: ['Mengolah insentif relawan & PIC per periode, lalu mengunci rekap.', 'Memeriksa nota pemasok dan buku kas.', 'Menyusun pengajuan biaya ke yayasan.'], harian: ['Nota baru dari pemasok.', 'Kas masuk/keluar hari ini.'] },
    { k: ['CHEF'], judul: 'Juru Utama Masak', tugas: ['Buka Perencanaan Menu › Hari ini: resep, takaran total, kartu kerja per divisi.', 'Lihat kartu Alergi untuk menu pengganti.', 'Ajukan barang ke gudang bila bahan kurang.'], harian: ['H-1: cek bahan datang sesuai pesanan.', 'Hari H: ikuti kartu kerja dan suhu penyajian.'] },
    { k: ['KOORDINATOR'], judul: 'Koordinator divisi', tugas: ['Memantau kehadiran anggota divisi dan mengajukan koreksi.', 'Membagi tugas harian; ceklis kebersihan.', 'Lapor kendala dan ajukan barang untuk divisi.'], harian: ['Pagi: siapa belum hadir.', 'Akhir shift: semua sudah absen pulang.'] },
    { k: ['RELAWAN'], judul: 'Relawan', tugas: ['Absen masuk & pulang dengan kartu di alat SIPRES (atau tunjukkan kartu di HP).', 'Lihat jadwal di Profil Saya; ajukan izin/tukar shift dari sana.', 'Perkiraan insentif tampil di Beranda.', 'Lapor kendala atau insiden dari Profil Saya.'], harian: ['Datang sesuai jadwal; batas absen masuk 2 jam dari jam mulai.', 'Absen pulang paling cepat 5 jam setelah jam mulai.'] },
    { k: ['ADMINISTRASI'], judul: 'Administrasi', tugas: ['Membuat dan mengarsipkan surat & dokumen (Dokumen & Surat).', 'Mendata PIC dan instansi.', 'Membantu Admin mengurus izin dan koreksi.'], harian: ['Dokumen yang menunggu tanda tangan.'] },
    { k: ['GUDANG'], judul: 'Petugas Gudang', tugas: ['Catat barang masuk (sesuai nota) dan keluar ke divisi.', 'Proses Pengajuan barang: setujui, lalu Serahkan — stok berkurang otomatis.', 'Opname stok berkala; perhatikan stok minimum dan kedaluwarsa.'], harian: ['Pagi: pesanan yang datang hari ini.', 'Sore: stok menipis.'] },
    { k: ['PIC'], judul: 'PIC sekolah / Posyandu', tugas: ['Data penerima (BNBA) di menu Pendataan; catat alergi siswa.', 'Konfirmasi makanan diterima setiap hari (jumlah, kondisi, foto).', 'Pendataan ulang: konfirmasi penerima tetap / keluar (siswa naik kelas, balita lewat usia, ibu selesai menyusui).', 'Insentif PIC tampil di menu Insentif.'], harian: ['Setelah makanan tiba: tekan Diterima.', 'Ada keluhan atau makanan rusak: laporkan insiden.'] },
    { k: ['PEMASOK'], judul: 'Pemasok', tugas: ['Lihat pesanan bahan per hari di Gudang › Pesanan.', 'Unggah invoice/nota setelah mengirim.'], harian: ['Cek pesanan untuk besok.'] }
  ];
  function vPanduan(main) {
    var saya = (P.S.sesi && P.S.sesi.peran || []).map(function (p) { return p.kode; });
    if (P.S.sesi && P.S.sesi.admin && saya.indexOf('ADMIN') < 0) saya.push('ADMIN');
    var urut = PANDUAN.slice().sort(function (a, b) { var sa = a.k.some(function (k) { return saya.indexOf(k) >= 0; }) ? 0 : 1, sb = b.k.some(function (k) { return saya.indexOf(k) >= 0; }) ? 0 : 1; return sa - sb; });
    main.innerHTML = A.kepalaHal('Panduan singkat per peran', 'Satu halaman untuk tiap peran. Peran Anda tampil paling atas. Bisa dicetak dan ditempel.', '<button class="btn" id="pd_cetak">Cetak</button>') +
      '<div class="panduan-grid">' + urut.map(function (g) {
        var milik = g.k.some(function (k) { return saya.indexOf(k) >= 0; });
        return '<section class="kartu panduan' + (milik ? ' milik' : '') + '"><h2 style="margin:0 0 6px">' + esc(g.judul) + (milik ? ' <span class="lencana hijau">peran Anda</span>' : '') + '</h2>' +
          '<h3 style="margin:8px 0 4px;font-size:14px">Tugas di portal</h3><ol style="margin:0 0 0 18px;padding:0">' + g.tugas.map(function (t) { return '<li style="margin:3px 0">' + esc(t) + '</li>'; }).join('') + '</ol>' +
          '<h3 style="margin:10px 0 4px;font-size:14px">Setiap hari</h3><ul style="margin:0 0 0 18px;padding:0">' + g.harian.map(function (t) { return '<li style="margin:3px 0">' + esc(t) + '</li>'; }).join('') + '</ul>' +
          '<p class="kecil mute" style="margin:10px 0 0">Bingung? Tanya di Bantuan (ikon ?) atau SIPANDAI, atau hubungi Admin.</p></section>';
      }).join('') + '</div>';
    $('#pd_cetak').onclick = function () { window.print(); };
  }

  P.RUTE.kendala = vKendala;
  P.RUTE.alergi = vAlergi;
  P.RUTE.tahunajaran = vTahunAjaran;
  P.RUTE.panduan = vPanduan;
  P.laporKendala = formKendala;
  P.ajukanBarang = formBarang;
})(window.Portal);
