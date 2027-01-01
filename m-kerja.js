/* Portal SPPG — Jadwal, Kehadiran (QR dipindai petugas), Insentif, Penilaian. */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  var STATUS_JADWAL = [['TERJADWAL', 'Terjadwal'], ['LIBUR_GILIRAN', 'Libur giliran'], ['IZIN', 'Izin'], ['SAKIT', 'Sakit'], ['CUTI', 'Cuti'], ['BATAL', 'Batal']];
  function jam(s) { return s ? String(s).slice(11, 16) : ''; }
  function sesi() { return P.S.sesi || {}; }
  // 1.50.3: cara absen yang dibuka Admin (server lama tanpa caraAbsen → anggap semua dibuka).
  function cara() { return sesi().caraAbsen || { rfid: true, qr: true, portal: true, pesan: '' }; }
  var NAMA_CARA = { rfid: ['RFID', 'Tempel kartu di alat absen', 'RFID_AKTIF'], qr: ['QR', 'Petugas memindai QR kartu', 'ABSEN_QR_AKTIF'], portal: ['Portal', 'Absen sendiri lewat aplikasi (lokasi + swafoto)', 'ABSEN_PORTAL_AKTIF'] };
  function pesanTutup(nama) {
    var c = cara(), lain = [];
    if (c.rfid) lain.push('tempel kartu di alat RFID');
    if (c.qr && nama !== 'qr') lain.push('pindai QR oleh petugas');
    if (c.portal && nama !== 'portal') lain.push('absen lewat aplikasi');
    return (nama === 'qr' ? 'Absen pindai QR' : 'Absen lewat aplikasi') + ' sedang ditutup Admin. ' + (lain.length ? 'Silakan ' + lain.join(' atau ') + '.' : 'Hubungi Admin.') + (c.pesan ? ' ' + c.pesan : '');
  }
  /** Panel Admin: buka/tutup cara absen dengan satu ketukan (mis. buka QR/Portal saat alat RFID gangguan). */
  function panelCara(el, ulang) {
    if (!el || !sesi().admin) return;
    var c = cara();
    el.innerHTML = '<div class="kartu cara-absen"><div class="baris antara"><b>Cara absen yang dibuka</b><span class="kecil mute">ketuk untuk buka/tutup</span></div>' +
      '<div class="ca-daftar">' + ['rfid', 'qr', 'portal'].map(function (k) {
        return '<button class="ca-tombol' + (c[k] ? ' nyala' : '') + '" data-ca="' + k + '" aria-pressed="' + !!c[k] + '"><b>' + NAMA_CARA[k][0] + '</b><span>' + (c[k] ? 'Dibuka' : 'Ditutup') + '</span><small>' + NAMA_CARA[k][1] + '</small></button>';
      }).join('') + '</div>' + (!c.rfid && !c.qr && !c.portal ? '<p class="pesan galat kecil">Semua cara absen ditutup — relawan tidak bisa absen.</p>' : '') + '</div>';
    $$('[data-ca]', el).forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.ca, buka = !cara()[k], nv = {};
        var sisa = ['rfid', 'qr', 'portal'].filter(function (x) { return x === k ? buka : cara()[x]; });
        P.konfirmasi((buka ? 'Buka' : 'Tutup') + ' absen ' + NAMA_CARA[k][0] + '?',
          buka ? NAMA_CARA[k][1] + ' bisa dipakai lagi mulai sekarang.' : (sisa.length ? 'Relawan masih bisa: ' + sisa.map(function (x) { return NAMA_CARA[x][0]; }).join(', ') + '.' : 'Semua cara absen akan tertutup — relawan tidak bisa absen sampai dibuka lagi.'),
          buka ? 'Buka' : 'Tutup', !buka && !sisa.length).then(function (ya) {
          if (!ya) return;
          nv[NAMA_CARA[k][2]] = buka ? 'YA' : 'TIDAK';
          b.disabled = true;
          P.api('pengaturanSimpan', { nilai: nv }).then(function () {
            var s = sesi(); s.caraAbsen = Object.assign({}, cara()); s.caraAbsen[k] = buka;
            P.toast('Absen ' + NAMA_CARA[k][0] + (buka ? ' dibuka.' : ' ditutup.'));
            panelCara(el, ulang); if (ulang) ulang();
          }, function (e) { b.disabled = false; P.toast(e.pesan, true); });
        });
      };
    });
  }

  // ================= JADWAL =================
  var mingguJadwal = null;
  function vJadwal(main, sub) {
    var h = P.hak('JADWAL');
    if (h.cakupan === 'DIRI') return vShiftSaya(main);
    var tabs = [['minggu', 'Jadwal minggu'], ['buat', 'Buat jadwal'], ['libur', 'Libur giliran'], ['hari', 'Hari operasional']];
    if (!P.bolehUbah('JADWAL')) tabs = tabs.slice(0, 1);
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : 'minggu';
    main.innerHTML = P.tabHtml(tabs, sub, 'jadwal') + '<div id="wadah"></div>';
    P.pasangTab(main);
    var w = $('#wadah');
    ({ minggu: jMinggu, buat: jBuat, libur: jLibur, hari: jHari })[sub](w);
  }

  function jMinggu(w) {
    mingguJadwal = mingguJadwal || A.awalMinggu(A.tglLokal()); // 1.46: pekan Minggu–Sabtu
    var dari = mingguJadwal, sampai = A.geser(dari, 6), fDiv = jMinggu.div || '';
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('jadwalDaftar', { dari: dari, sampai: sampai, divisi_id: fDiv }).then(function (r) {
      var hari = r.hari, pilih = {}, modePilih = false;
      var hr = jMinggu.hari && jMinggu.hari >= dari && jMinggu.hari <= sampai ? jMinggu.hari : (A.tglLokal() >= dari && A.tglLokal() <= sampai ? A.tglLokal() : dari);
      var HR3 = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
      // 1.40: satu baris navigasi minggu, pita 7 hari, daftar ringkas per divisi, pilih banyak untuk diubah sekaligus.
      w.innerHTML = '<div class="jm-nav"><button class="btn kecil" id="jm_k" aria-label="Minggu sebelumnya">‹</button><b>' + P.tglIndo(dari) + ' – ' + P.tglIndo(sampai) + '</b><button class="btn kecil" id="jm_n" aria-label="Minggu berikutnya">›</button></div>' +
        '<div class="jm-alat">' + A.pilihSelect('jm_div', 'Divisi', r.divisi, fDiv, 'Semua divisi') +
        (r.bolehUbah ? '<div class="jm-tombol"><button class="btn" id="jm_t">' + P.ikon('tambah') + ' Tambah</button><button class="btn" id="jm_s">Salin minggu lalu</button><button class="btn" id="jm_p">Pilih</button></div>' : '') + '</div>' +
        '<div class="jm-hari">' + hari.map(function (h) {
          var b = r.baris.filter(function (x) { return x.tanggal === h.tanggal; }), masuk = b.filter(function (x) { return x.status === 'TERJADWAL'; }).length, o = new Date(h.tanggal + 'T12:00:00');
          return '<button data-hr="' + h.tanggal + '" class="' + (h.tanggal === hr ? 'on ' : '') + (h.buka ? '' : 'libur') + (h.tanggal === A.tglLokal() ? ' kini' : '') + '"><span>' + HR3[o.getDay()] + '</span><b>' + o.getDate() + '</b><small>' + (h.buka || masuk ? masuk + ' org' : 'Libur') + '</small></button>';
        }).join('') + '</div><div id="jm_isi"></div><div id="jm_aksi" class="jm-aksi" hidden></div>';
      function isiHari() {
        var h = hari.filter(function (x) { return x.tanggal === hr; })[0] || {}, b = r.baris.filter(function (x) { return x.tanggal === hr; });
        var grup = {}; b.forEach(function (x) { (grup[x.divisi || 'Tanpa divisi'] = grup[x.divisi || 'Tanpa divisi'] || []).push(x); });
        var masuk = b.filter(function (x) { return x.status === 'TERJADWAL'; }).length;
        $('#jm_isi').innerHTML = '<div class="jm-kepala"><b>' + A.namaHari(hr) + ', ' + P.tglIndo(hr) + '</b>' + (h.buka === false ? A.lencana('Libur' + (h.keterangan ? ': ' + h.keterangan : '')) : '<span class="kecil mute">' + masuk + ' masuk · ' + (b.length - masuk) + ' tidak</span>') + '</div>' +
          (b.length ? Object.keys(grup).sort().map(function (g) {
            return '<div class="kartu jm-grup"><div class="jm-gj"><b>' + esc(g) + '</b><span class="kecil mute">' + grup[g].filter(function (x) { return x.status === 'TERJADWAL'; }).length + ' / ' + grup[g].length + '</span></div>' +
              grup[g].map(function (x) {
                return '<button class="jm-baris' + (pilih[x.id] ? ' dipilih' : '') + '" data-j="' + esc(x.id) + '">' + (modePilih ? '<i class="jm-cek">' + (pilih[x.id] ? '✓' : '') + '</i>' : '') +
                  '<span class="t"><b>' + esc(x.nama) + '</b><span>' + esc(x.shift) + ' ' + jam(x.mulai) + '–' + jam(x.selesai) + (x.catatan ? ' · ' + esc(x.catatan) : '') + '</span></span>' + A.lencanaHadir(x.status) + '</button>';
              }).join('') + '</div>';
          }).join('') : P.kosong(h.buka === false ? 'Hari libur' : 'Belum ada jadwal', h.buka === false ? 'Tidak ada yang dijadwalkan masuk.' : (r.bolehUbah ? 'Tekan Tambah, Salin minggu lalu, atau buka tab Buat jadwal.' : '')));
        $$('#jm_isi [data-j]').forEach(function (el) { el.onclick = function () {
          if (modePilih) { if (pilih[el.dataset.j]) delete pilih[el.dataset.j]; else pilih[el.dataset.j] = 1; isiHari(); aksi(); return; }
          if (r.bolehUbah) ubahJadwal(r, r.baris.filter(function (x) { return x.id === el.dataset.j; })[0], function () { jMinggu(w); });
        }; });
      }
      function aksi() {
        var n = Object.keys(pilih).length, el = $('#jm_aksi'); el.hidden = !modePilih;
        if (!modePilih) return;
        el.innerHTML = '<b>' + n + ' dipilih</b><button class="btn kecil" id="jm_sem">Semua hari ini</button><button class="btn kecil utama" id="jm_ubah"' + (n ? '' : ' disabled') + '>Ubah</button><button class="btn kecil" id="jm_x">Selesai</button>';
        $('#jm_sem').onclick = function () { r.baris.filter(function (x) { return x.tanggal === hr; }).forEach(function (x) { pilih[x.id] = 1; }); isiHari(); aksi(); };
        $('#jm_x').onclick = function () { modePilih = false; pilih = {}; isiHari(); aksi(); };
        $('#jm_ubah').onclick = function () {
          P.lembar({ judul: 'Ubah ' + n + ' jadwal', isi: A.pilihSelect('jx_st', 'Status', STATUS_JADWAL, '', '— tetap —') + A.pilihSelect('jx_sh', 'Shift', r.shift.map(function (s2) { return { id: s2.id, nama: s2.nama + ' ' + s2.jam }; }), '', '— tetap —') +
            '<label class="f"><span>Catatan (opsional)</span><input id="jx_c" placeholder="mis. lembur, pengganti"></label>', tombol: [{ label: 'Simpan', kelas: 'utama', klik: function (lb, b) {
              var d = { aksi: 'ubah', ids: Object.keys(pilih), status: $('#jx_st', lb.root).value, shift_id: $('#jx_sh', lb.root).value, catatan: $('#jx_c', lb.root).value };
              if (!d.status && !d.shift_id && !d.catatan) return P.toast('Pilih yang diubah.', true);
              P.sibuk(b, true); P.api('jadwalMassal', d).then(function (x) { lb.tutup(); P.toast(x.diubah + ' jadwal diubah' + (x.dilewati ? ', ' + x.dilewati + ' dilewati' : '') + '.'); jMinggu(w); }, function (e) { P.sibuk(b, false); P.galat(e); });
            } }] });
        };
      }
      isiHari();
      $$('[data-hr]', w).forEach(function (b) { b.onclick = function () { hr = jMinggu.hari = b.dataset.hr; $$('[data-hr]', w).forEach(function (x) { x.classList.toggle('on', x === b); }); isiHari(); }; });
      $('#jm_k').onclick = function () { mingguJadwal = A.geser(mingguJadwal, -7); jMinggu.hari = A.geser(hr, -7); jMinggu(w); };
      $('#jm_n').onclick = function () { mingguJadwal = A.geser(mingguJadwal, 7); jMinggu.hari = A.geser(hr, 7); jMinggu(w); };
      $('#jm_div').onchange = function () { jMinggu.div = this.value; jMinggu(w); };
      if (r.bolehUbah) {
        $('#jm_p').onclick = function () { modePilih = !modePilih; pilih = {}; isiHari(); aksi(); };
        $('#jm_t').onclick = function () { tambahBanyak(r, hr, function () { jMinggu(w); }); };
        $('#jm_s').onclick = function () {
          var src = A.geser(dari, -7), dv = $('#jm_div').value, btn = this;
          P.sibuk(btn, true);
          P.api('jadwalMassal', { aksi: 'salin', dari: src, ke: dari, divisi_id: dv, pratinjau: true }).then(function (x) {
            P.sibuk(btn, false);
            if (!x.dibuat) return P.toast('Tidak ada yang perlu disalin dari ' + P.tglIndo(src) + ' – ' + P.tglIndo(A.geser(src, 6)) + (x.dilewati ? ' (' + x.dilewati + ' sudah ada / hari libur)' : '') + '.');
            P.konfirmasi('Salin ' + x.dibuat + ' jadwal?', 'Dari minggu ' + P.tglIndo(src) + ' – ' + P.tglIndo(A.geser(src, 6)) + ' ke minggu ini' + (dv ? ' (divisi terpilih)' : '') + '. Yang sudah ada dan hari libur dilewati; izin/sakit/cuti disalin sebagai terjadwal.', 'Salin').then(function (y) {
              if (y) P.api('jadwalMassal', { aksi: 'salin', dari: src, ke: dari, divisi_id: dv }).then(function (z) { P.toast(z.dibuat + ' jadwal disalin.'); jMinggu(w); }, P.galat);
            });
          }, function (e) { P.sibuk(btn, false); P.galat(e); });
        };
      }
    }, function (e) { P.gagalMuat(w, e, function () { jMinggu(w); }); });
  }
  /** 1.40: tambah jadwal untuk banyak relawan dan banyak hari sekaligus. */
  function tambahBanyak(r, tgl, segar) {
    var l = P.lembar({ judul: 'Tambah jadwal', isi: '<div class="baris">' + A.pilihTanggal('tb_d', tgl, 'Dari') + A.pilihTanggal('tb_s', tgl, 'Sampai') + '</div>' +
      A.pilihSelect('tb_sh', 'Shift', r.shift.map(function (s) { return { id: s.id, nama: s.nama + ' ' + s.jam }; }), '', 'Pilih shift') +
      '<label class="f"><span>Cari relawan</span><input id="tb_q" type="search" placeholder="Ketik nama…"></label><div class="tb-daftar" id="tb_o">' +
      r.orang.map(function (o) { return '<label class="item centang"><input type="checkbox" value="' + esc(o.id) + '"><span class="t"><b>' + esc(o.nama) + '</b>' + (o.divisi ? '<span>' + esc(o.divisi) + '</span>' : '') + '</span></label>'; }).join('') + '</div>' +
      '<label class="item centang"><input type="checkbox" id="tb_l"><span class="t"><b>Termasuk hari libur</b><span>Biasanya hari libur dilewati</span></span></label>' +
      '<label class="f"><span>Catatan</span><input id="tb_c" placeholder="mis. lembur, pengganti"></label>', tombol: [{ label: 'Simpan', kelas: 'utama', klik: function (lb, b) {
        var ids = $$('#tb_o input:checked', lb.root).map(function (c) { return c.value; });
        if (!ids.length) return P.toast('Pilih relawan.', true);
        if (!$('#tb_sh', lb.root).value) return P.toast('Pilih shift.', true);
        P.sibuk(b, true);
        P.api('jadwalMassal', { aksi: 'tambah', orang_ids: ids, dari: $('#tb_d', lb.root).value, sampai: $('#tb_s', lb.root).value, shift_id: $('#tb_sh', lb.root).value, termasukLibur: $('#tb_l', lb.root).checked, catatan: $('#tb_c', lb.root).value })
          .then(function (x) { lb.tutup(); P.toast(x.dibuat + ' jadwal dibuat' + (x.dilewati ? ', ' + x.dilewati + ' dilewati (sudah ada/libur)' : '') + '.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
      } }] });
    $('#tb_q', l.root).oninput = function () { var q = this.value.toLowerCase(); $$('#tb_o label', l.root).forEach(function (x) { x.hidden = q && x.textContent.toLowerCase().indexOf(q) < 0; }); };
  }
  function ubahJadwal(r, x, segar) {
    var isi = x ? '<p><b>' + esc(x.nama) + '</b><br><span class="mute kecil">' + A.namaHari(x.tanggal) + ', ' + P.tglIndo(x.tanggal) + ' · ' + esc(x.divisi) + '</span></p>' +
      A.pilihSelect('uj_st', 'Status', STATUS_JADWAL, x.status) + A.pilihSelect('uj_sh', 'Shift', r.shift.map(function (s) { return { id: s.id, nama: s.nama + ' ' + s.jam }; }), '') +
      '<label class="f"><span>Catatan</span><input id="uj_c" value="' + esc(x.catatan || '') + '"></label>'
      : A.pilihSelect('uj_o', 'Relawan', r.orang, '', 'Pilih relawan') + A.pilihTanggal('uj_t', A.tglLokal()) + A.pilihSelect('uj_sh', 'Shift', r.shift.map(function (s) { return { id: s.id, nama: s.nama + ' ' + s.jam }; }), '') +
      '<label class="f"><span>Catatan</span><input id="uj_c" placeholder="mis. lembur, pengganti"></label>';
    var l = P.lembar({ judul: x ? 'Ubah jadwal' : 'Tambah jadwal', isi: isi, tombol: [{ label: 'Simpan', kelas: 'utama', klik: function (lb, b) {
      var d = x ? { id: x.id, status: $('#uj_st', lb.root).value, catatan: $('#uj_c', lb.root).value } : { orang_id: $('#uj_o', lb.root).value, tanggal: $('#uj_t', lb.root).value, shift_id: $('#uj_sh', lb.root).value, catatan: $('#uj_c', lb.root).value };
      if (x && $('#uj_sh', lb.root).dataset.ubah) d.shift_id = $('#uj_sh', lb.root).value;
      P.sibuk(b, true); P.api('jadwalUbah', d).then(function () { lb.tutup(); P.toast('Jadwal tersimpan.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
    } }] });
    if (x) { var sh = $('#uj_sh', l.root), cocok = r.shift.filter(function (s) { return s.nama === x.shift; })[0]; if (cocok) sh.value = cocok.id; sh.onchange = function () { sh.dataset.ubah = '1'; }; }
  }

  function jBuat(w) {
    var s = A.awalMinggu(A.geser(A.tglLokal(), 3));
    w.innerHTML = '<div class="kartu">' + A.kepalaHal('Buat jadwal otomatis', 'Dibuat dari shift tiap relawan (atau shift divisinya) pada hari operasional, pekan Minggu–Sabtu. Divisi bergilir (mis. Keamanan pagi/malam) otomatis bertukar shift tiap minggu. Yang sudah ada tidak digandakan; jadwal yang diubah manual tetap.') +
      '<div class="baris">' + A.pilihTanggal('jb_d', s, 'Dari') + A.pilihTanggal('jb_s', A.geser(s, 6), 'Sampai') + '<span id="jb_dv"></span></div>' +
      '<div class="baris" style="justify-content:flex-end"><button class="btn" id="jb_p">Pratinjau</button><button class="btn utama" id="jb_b">Buat jadwal</button></div><div id="jb_h"></div></div>';
    P.api('jadwalDaftar', { dari: s, sampai: s }).then(function (r) { $('#jb_dv').innerHTML = A.pilihSelect('jb_div', 'Divisi', r.divisi, '', 'Semua divisi'); });
    function jalan(pratinjau, b) {
      P.sibuk(b, true);
      P.api('jadwalBuat', { dari: $('#jb_d').value, sampai: $('#jb_s').value, divisi_id: $('#jb_div') ? $('#jb_div').value : '', pratinjau: pratinjau }).then(function (r) {
        P.sibuk(b, false);
        $('#jb_h').innerHTML = '<div class="pesan ' + (pratinjau ? 'info' : 'sukses') + '">' + (pratinjau ? 'Akan dibuat ' : 'Dibuat ') + '<b>' + r.dibuat + '</b> jadwal' + (r.sudahAda ? ', ' + r.sudahAda + ' sudah ada' : '') +
          (r.tanpaShift && r.tanpaShift.length ? '.<br>Belum punya shift (atur di Orang atau Divisi): ' + esc(r.tanpaShift.slice(0, 10).join(', ')) : '') + '</div>';
        if (!pratinjau) P.toast('Jadwal dibuat.');
      }, function (e) { P.sibuk(b, false); P.galat(e); });
    }
    $('#jb_p').onclick = function () { jalan(true, this); };
    $('#jb_b').onclick = function () { jalan(false, this); };
  }

  function jLibur(w) {
    var t = jLibur.t || A.geser(A.tglLokal(), 1);
    w.innerHTML = '<div class="baris">' + A.pilihTanggal('jl_t', t) + '</div><div id="jl_h"><div class="kerangka"></div></div>';
    $('#jl_t').onchange = function () { jLibur.t = this.value; jLibur(w); };
    P.api('liburRekomendasi', { tanggal: t }).then(function (r) {
      var adaUsul = r.divisi.some(function (d) { return d.usul.length; });
      if (!$('#jl_h')) return; // sudah pindah halaman
      $('#jl_h').innerHTML = '<p class="kecil mute">Usulan memilih yang paling lama tidak libur. Kuota per divisi diatur di Pengaturan › Divisi. ' + (r.porsi ? r.porsi + ' porsi hari itu.' : '') + '</p>' +
        r.divisi.map(function (d) {
          return '<div class="kartu" style="margin-bottom:10px"><div class="baris antara"><b>' + esc(d.divisi) + '</b><span class="kecil mute">' + (d.tetap_masuk ? 'Selalu masuk' : 'Kuota ' + d.kuota + ' · ' + d.masuk + ' terjadwal') + '</span></div>' +
            (d.sudahLibur.length ? '<p class="kecil">Sudah libur: ' + esc(d.sudahLibur.map(function (x) { return x.nama; }).join(', ')) + '</p>' : '') +
            d.usul.map(function (u) { return '<label class="item centang"><input type="checkbox" value="' + esc(u.id) + '" checked><span class="t"><b>' + esc(u.nama) + '</b><span>Terakhir libur: ' + esc(u.terakhirLibur === 'belum pernah' ? 'belum pernah' : P.tglIndo(u.terakhirLibur)) + '</span></span></label>'; }).join('') + '</div>';
        }).join('') + (adaUsul ? '<div class="baris" style="justify-content:flex-end"><button class="btn utama" id="jl_s">Tetapkan libur</button></div>' : '<p class="mute">Tidak ada usulan libur untuk tanggal ini.</p>');
      var s = $('#jl_s'); if (s) s.onclick = function () {
        var ids = $$('#jl_h input:checked').map(function (c) { return c.value; });
        P.sibuk(s, true); P.api('liburTetapkan', { jadwal_ids: ids }).then(function (x) { P.toast(x.diubah + ' orang libur giliran.'); jLibur(w); }, function (e) { P.sibuk(s, false); P.galat(e); });
      };
    }, function (e) { P.gagalMuat($('#jl_h'), e, function () { jLibur(w); }); });
  }

  function jHari(w) {
    var bln = jHari.b || A.tglLokal().slice(0, 8) + '01';
    var akhir = A.geser(A.geser(bln, 32).slice(0, 8) + '01', -1);
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('jadwalDaftar', { dari: bln, sampai: akhir }).then(function (r) {
      var pertama = new Date(bln + 'T12:00:00').getDay(); // 1.46: kalender diawali Minggu
      w.innerHTML = '<div class="kepala-hal"><div class="baris" style="gap:6px"><button class="btn kecil" id="jh_k">‹</button><b>' + P.tglIndo(bln).replace(/^1 /, '') + '</b><button class="btn kecil" id="jh_n">›</button></div></div>' +
        '<p class="kecil mute">Ketuk tanggal untuk menjadikan libur (mis. libur Natal) atau operasional. Saat libur, pilih divisi atau orang yang tetap masuk (mis. Keamanan); yang lain otomatis libur dan jadwalnya dibatalkan.</p>' +
        '<div class="kalender">' + ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(function (x) { return '<b>' + x + '</b>'; }).join('') + new Array(pertama + 1).join('<span></span>') +
        r.hari.map(function (h) { return '<button data-t="' + h.tanggal + '" class="' + (h.buka ? 'buka' : 'libur') + (h.diatur ? ' diatur' : '') + '" title="' + esc(h.keterangan) + '">' + Number(h.tanggal.slice(8)) + (h.keterangan ? '<i>' + esc(h.keterangan.slice(0, 10)) + '</i>' : '') + ((h.tetapDivisi || []).length || (h.tetapOrang || []).length ? '<i class="tetap">+' + ((h.tetapDivisi || []).map(function (id) { return ((r.divisi || []).filter(function (d0) { return d0.id === id; })[0] || {}).nama || ''; }).concat((h.tetapOrang || []).length ? [(h.tetapOrang || []).length + ' org'] : []).join(', ')) + '</i>' : '') + '</button>'; }).join('') + '</div>';
      $('#jh_k').onclick = function () { jHari.b = A.geser(bln, -1).slice(0, 8) + '01'; jHari(w); };
      $('#jh_n').onclick = function () { jHari.b = A.geser(bln, 32).slice(0, 8) + '01'; jHari(w); };
      $$('[data-t]', w).forEach(function (b) { b.onclick = function () {
        var h = r.hari.filter(function (x) { return x.tanggal === b.dataset.t; })[0];
        var tD = h.tetapDivisi || [], tO = h.tetapOrang || [];
        var lb = P.lembar({ judul: A.namaHari(h.tanggal) + ', ' + P.tglIndo(h.tanggal), isi: A.pilihSelect('ho_s', 'Status', [['OPERASIONAL', 'Operasional (masak)'], ['LIBUR', 'Libur'], ['BAWAAN', 'Ikuti hari kerja bawaan']], h.diatur ? (h.buka ? 'OPERASIONAL' : 'LIBUR') : 'BAWAAN') +
          '<label class="f"><span>Keterangan</span><input id="ho_k" value="' + esc(h.keterangan) + '" placeholder="mis. Libur Natal"></label>' + A.pilihTanggal('ho_sd', h.tanggal, 'Sampai tanggal') +
          '<div id="ho_tetap"><h3 style="margin:12px 0 4px">Tetap masuk saat libur</h3><p class="kecil mute">Yang lain libur dengan keterangan di atas. Yang dipilih di sini tetap dijadwalkan sesuai shift divisinya.</p>' +
            '<div class="pilih-tetap">' + (r.divisi || []).map(function (d0) { return '<label class="centang-kecil"><input type="checkbox" data-tdiv="' + esc(d0.id) + '"' + (tD.indexOf(d0.id) >= 0 ? ' checked' : '') + '> ' + esc(d0.nama) + '</label>'; }).join('') + '</div>' +
            '<details style="margin-top:8px"' + (tO.length ? ' open' : '') + '><summary class="kecil"><b>Orang tertentu</b> (selain divisi di atas)</summary><input id="ho_cari" type="search" placeholder="Cari nama…" style="margin:6px 0"><div class="pilih-tetap orang">' +
            (r.orang || []).slice().sort(function (a, b) { return String(a.nama).localeCompare(String(b.nama)); }).map(function (o) { return '<label class="centang-kecil" data-nama="' + esc(String(o.nama || '').toLowerCase()) + '"><input type="checkbox" data-torg="' + esc(o.id) + '"' + (tO.indexOf(o.id) >= 0 ? ' checked' : '') + '> ' + esc(o.nama) + '</label>'; }).join('') + '</div></details></div>',
          tombol: [{ label: 'Simpan', kelas: 'utama', klik: function (l, bt) {
            P.sibuk(bt, true);
            var st = $('#ho_s', l.root).value;
            P.api('hariOperasionalSimpan', { dari: h.tanggal, sampai: $('#ho_sd', l.root).value, status: st, keterangan: $('#ho_k', l.root).value,
              tetap_divisi: st === 'LIBUR' ? $$('[data-tdiv]:checked', l.root).map(function (c) { return c.dataset.tdiv; }) : [],
              tetap_orang: st === 'LIBUR' ? $$('[data-torg]:checked', l.root).map(function (c) { return c.dataset.torg; }) : [] })
              .then(function () { l.tutup(); P.toast(st === 'LIBUR' ? 'Hari libur tersimpan. Jadwal yang libur dibatalkan, yang tetap masuk dijadwalkan.' : 'Tersimpan.'); jHari(w); }, function (e) { P.sibuk(bt, false); P.galat(e); });
          } }] });
        // Server lama belum mengenal pengecualian: sembunyikan agar tidak menyangka Keamanan tetap masuk.
        var vs = String(P.S.versiServer || ''), serverBaru = !vs || /^\d{1,3}\./.test(vs) || vs >= '2026.12.21-7'; // versi bergaya 1.x.y = server baru
        if (!serverBaru) $('#ho_tetap', lb.root).innerHTML = '<p class="pesan info">Pilihan "tetap masuk saat libur" aktif setelah server portal diperbarui. Sementara ini, jangan simpan libur untuk tanggal yang masih ada petugas masuk.</p>';
        var atur = function () { $('#ho_tetap', lb.root).hidden = $('#ho_s', lb.root).value !== 'LIBUR'; };
        $('#ho_s', lb.root).onchange = atur; atur();
        $('#ho_cari', lb.root).oninput = function () { var q = this.value.toLowerCase(); $$('[data-nama]', lb.root).forEach(function (e) { e.hidden = q && e.dataset.nama.indexOf(q) < 0; }); };
      }; });
    }, function (e) { P.gagalMuat(w, e, function () { jHari(w); }); });
  }

  function vShiftSaya(main) {
    main.innerHTML = '<div class="kerangka"></div>';
    P.api('shiftSaya').then(function (r) {
      main.innerHTML = A.kepalaHal('Jadwal saya', '7 hari terakhir dan 14 hari ke depan. Absen keliru? Ketuk Ajukan koreksi.', '<a class="btn" href="#/kehadiran/pengajuan">Ajukan izin / tukar</a>') +
        '<div class="daftar">' + (r.jadwal.length ? r.jadwal.map(function (j) {
          var lewat = j.tanggal <= A.tglLokal();
          return '<div class="item"><span class="t"><b>' + A.namaHari(j.tanggal) + ', ' + P.tglIndo(j.tanggal) + '</b><span>' + esc(j.shift || '') + ' ' + jam(j.mulai) + '–' + jam(j.selesai) + (j.masuk ? ' · masuk ' + j.masuk : '') + (j.pulang ? ' · pulang ' + j.pulang : '') + '</span>' +
            (lewat && ['ALFA', 'LUPA_PULANG', 'TERLAMBAT'].indexOf(j.status) >= 0 ? '<button class="tautan kecil" data-kor="' + esc(j.id) + '">Ajukan koreksi</button>' : '') + '</span>' + A.lencanaHadir(j.status) + '</div>';
        }).join('') : P.kosong('Belum ada jadwal', 'Jadwal dibuat oleh Admin / Administrasi.')) + '</div>';
      $$('[data-kor]', main).forEach(function (bt) { bt.onclick = function () { var j = r.jadwal.filter(function (x) { return x.id === bt.dataset.kor; })[0]; koreksi({ id: j.id, nama: 'Absen saya', tanggal: j.tanggal, mulai: j.mulai, selesai: j.selesai, statusAkhir: j.status, masukJam: j.masuk, pulangJam: j.pulang }, function () { vShiftSaya(main); }, true); }; });
    }, function (e) { P.gagalMuat(main, e, function () { vShiftSaya(main); }); });
  }

  // ================= KEHADIRAN =================
  function vKehadiran(main, sub) {
    var s = sesi(), h = P.hak('KEHADIRAN'), kelola = h.cakupan !== 'DIRI' && (P.bolehUbah('KEHADIRAN') || h.cakupan === 'DIVISI'); // 1.40: koordinator melihat pengajuan divisinya
    var tabs = [];
    if (s.relawan) tabs.push(['kartusaya', 'Kartu absen'], ['saya', 'Jadwal & izin']);
    if (sub === 'qr') sub = 'kartusaya';
    if (s.petugas) tabs.push(['pindai', 'Pindai']);
    if (h.cakupan !== 'DIRI') tabs.push(['papan', 'Papan hari ini']);
    if (kelola) tabs.push(['pengajuan', 'Pengajuan']);
    if (h.cakupan !== 'DIRI') tabs.push(['rekap', 'Rekap']);
    if (kelola && h.cakupan === 'SEMUA') tabs.push(['kartu', 'Kartu petugas']);
    if (kelola && h.cakupan === 'SEMUA' && P.PENGATURAN.alat) tabs.push(['alat', 'Alat absen SIPRES']);
    if (s.relawan && !tabs.some(function (t) { return t[0] === 'pengajuan'; })) tabs.push(['pengajuan', 'Ajukan']);
    if (!tabs.length) tabs.push(['papan', 'Papan']);
    // 1.40.2: pengelola (bukan petugas absen murni) dibuka di Papan hari ini, bukan langsung kamera Pindai.
    var awal = tabs[0][0] === 'pindai' && kelola && tabs.some(function (t) { return t[0] === 'papan'; }) ? 'papan' : tabs[0][0];
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : awal;
    berhentiKamera(); berhentiQr();
    main.innerHTML = P.tabHtml(tabs, sub, 'kehadiran') + '<div id="wadah"></div>';
    P.pasangTab(main);
    var w = $('#wadah');
    if (sub === 'alat') return P.PENGATURAN.alat[1](w, P.bolehUbah('KEHADIRAN') || !!(s.admin));
    ({ kartusaya: kKartuSaya, qr: kQr, saya: vShiftSayaW, pindai: kPindai, papan: kPapan, pengajuan: kelola ? kPengajuan : kAjukan, rekap: kRekap, kartu: kKartu })[sub](w);
  }
  function vShiftSayaW(w) { vShiftSaya(w); }

  // ---------- QR saya (relawan) ----------
  var tQr = null;
  function berhentiQr() { if (tQr) { clearTimeout(tQr); tQr = null; } }
  function kQr(w) {
    w.innerHTML = '<div class="qr-saya kartu"><p class="mute" style="margin:0">Tunjukkan ke petugas absen</p><div id="qr_g" class="qr-kotak"><div class="kerangka" style="height:240px"></div></div>' +
      '<b id="qr_n" style="font-size:18px"></b><div class="batang tipis"><i id="qr_b"></i></div><p class="kecil mute" id="qr_s">Kode berganti otomatis, tangkapan layar tidak berlaku.</p></div>' +
      (!cara().qr ? '<p class="pesan info" style="margin-top:14px">' + esc(pesanTutup('qr')) + '</p>' : '') + (cara().portal ? '<div class="kartu" style="margin-top:14px"><b>Tidak ada petugas?</b><p class="kecil mute">Absen lewat aplikasi: harus berada di dapur (lokasi HP aktif) dan swafoto.</p><button class="btn penuh" id="qr_hp">' + P.ikon('lokasi') + ' Absen lewat aplikasi</button></div>' : '') +
      '<div id="qr_jd"></div>';
    if ($('#qr_hp')) $('#qr_hp').onclick = absenHp;
    function muat() {
      if (!document.body.contains(w) || !$('#qr_g')) return berhentiQr();
      P.api('qrSaya').then(function (r) {
        return A.qrSvg(r.kode, 240).then(function (svg) {
          if (!$('#qr_g')) return;
          $('#qr_g').innerHTML = svg; $('#qr_n').textContent = r.nama;
          var b = $('#qr_b'); b.style.transition = 'none'; b.style.width = (r.sisa / 30 * 100) + '%';
          requestAnimationFrame(function () { b.style.transition = 'width ' + r.sisa + 's linear'; b.style.width = '0%'; });
          berhentiQr(); tQr = setTimeout(muat, Math.max(2, r.sisa) * 1000 + 300);
        });
      }, function (e) { if ($('#qr_g')) $('#qr_g').innerHTML = '<p class="pesan galat">' + esc(e.pesan) + '</p>'; berhentiQr(); tQr = setTimeout(muat, 10000); });
    }
    muat();
    P.api('shiftSaya').then(function (r) {
      var t = A.tglLokal(), j = r.jadwal.filter(function (x) { return x.tanggal >= t; }).slice(0, 3);
      if ($('#qr_jd')) $('#qr_jd').innerHTML = j.length ? '<div class="kartu" style="margin-top:14px"><b>Shift terdekat</b>' + j.map(function (x) { return '<div class="baris antara kecil" style="margin-top:6px"><span>' + A.namaHari(x.tanggal) + ' ' + jam(x.mulai) + '–' + jam(x.selesai) + '</span>' + A.lencanaHadir(x.status) + '</div>'; }).join('') + '</div>' : '';
    }, function () {});
  }

  function kKartuSaya(w) {
    if (P.vKartuSaya) return P.vKartuSaya(w, sesi().relawan && cara().portal ? absenHp : null, function () {
      if (!cara().qr) { var pq = document.createElement('p'); pq.className = 'pesan info'; pq.textContent = pesanTutup('qr'); w.insertBefore(pq, w.firstChild); }
      if (!sesi().relawan) return;
      P.api('shiftSaya').then(function (sj) {
        var t = A.tglLokal(), j = sj.jadwal.filter(function (x) { return x.tanggal >= t; }).slice(0, 3);
        if ($('#qr_jd')) $('#qr_jd').innerHTML = j.length ? '<div class="kartu" style="margin-top:14px"><b>Shift terdekat</b>' + j.map(function (x) { return '<div class="baris antara kecil" style="margin-top:6px"><span>' + A.namaHari(x.tanggal) + ' ' + jam(x.mulai) + '–' + jam(x.selesai) + '</span>' + A.lencanaHadir(x.status) + '</div>'; }).join('') + '</div>' : '';
      }, function () {});
    });
    w.innerHTML = '<div class="kerangka" style="height:220px"></div>';
    P.api('kartuData', { saya: true }).then(function (r) {
      var k = r.kartu[0];
      if (!k) { w.innerHTML = P.kosong('Kartu belum tersedia', 'Hubungi Admin.'); return; }
      w.innerHTML = '<p class="mute kecil" style="text-align:center">Tunjukkan kartu cetak Anda ke petugas absen. Lupa membawa kartu? Tunjukkan kartu di layar ini — QR-nya sama.</p>' +
        '<div class="kartu-tunggal">' + A.kartuHtml(k, r.sppg, 'kq0') + '</div>' +
        '<p class="kecil mute" style="text-align:center">Naikkan kecerahan layar supaya mudah dipindai. Kartu hilang? Minta Admin mengganti kartu; kartu lama otomatis tidak berlaku.</p>' +
        (!cara().qr ? '<p class="pesan info" style="margin-top:14px">' + esc(pesanTutup('qr')) + '</p>' : '') + (cara().portal ? '<div class="kartu" style="margin-top:14px"><b>Tidak ada petugas?</b><p class="kecil mute">Absen lewat aplikasi: harus berada di dapur (lokasi HP aktif) dan swafoto.</p><button class="btn penuh" id="qr_hp">' + P.ikon('lokasi') + ' Absen lewat aplikasi</button></div>' : '') + '<div id="qr_jd"></div>';
      A.isiQrKartu([k], w);
      if ($('#qr_hp')) $('#qr_hp').onclick = absenHp;
      P.api('shiftSaya').then(function (sj) {
        var t = A.tglLokal(), j = sj.jadwal.filter(function (x) { return x.tanggal >= t; }).slice(0, 3);
        if ($('#qr_jd')) $('#qr_jd').innerHTML = j.length ? '<div class="kartu" style="margin-top:14px"><b>Shift terdekat</b>' + j.map(function (x) { return '<div class="baris antara kecil" style="margin-top:6px"><span>' + A.namaHari(x.tanggal) + ' ' + jam(x.mulai) + '–' + jam(x.selesai) + '</span>' + A.lencanaHadir(x.status) + '</div>'; }).join('') + '</div>' : '';
      }, function () {});
    }, function (e) { P.gagalMuat(w, e, function () { kKartuSaya(w); }); });
  }

  function idPerangkat() {
    var id = P.simpan.get('perangkat');
    if (!id) { id = 'hp-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); P.simpan.set('perangkat', id); }
    return id;
  }
  function absenHp(ev, paksa) {
    var foto = null, pos = null;
    var l = P.lembar({ judul: 'Absen lewat aplikasi', isi: '<div id="ah_s" class="pesan info">Membaca lokasi…</div>' +
      '<label class="btn penuh" style="margin:10px 0">' + P.ikon('saya') + ' Ambil swafoto<input type="file" accept="image/*" capture="user" id="ah_f" hidden></label><div id="ah_p"></div>',
      tombol: [{ label: 'Kirim absen', kelas: 'utama', klik: function (lb, b) {
        if (!pos) return P.toast('Lokasi belum terbaca.', true);
        if (!foto) return P.toast('Ambil swafoto dulu.', true);
        P.sibuk(b, true);
        P.api('absen', { lat: pos.coords.latitude, lng: pos.coords.longitude, akurasi: pos.coords.accuracy, foto: foto, perangkat: idPerangkat(), paksaPulang: !!paksa }).then(function (r) {
          if (r.perluKonfirmasi) { lb.tutup(); return P.konfirmasi('Pulang lebih awal?', r.pesan, 'Ya, pulang').then(function (ya) { if (ya) absenHp(null, true); }); }
          lb.tutup(); hasilBesar(r);
        }, function (e) { P.sibuk(b, false); P.galat(e); });
      } }] });
    if (!navigator.geolocation) $('#ah_s', l.root).textContent = 'HP ini tidak bisa membaca lokasi. Absen lewat petugas.';
    else navigator.geolocation.getCurrentPosition(function (p) { pos = p; var s = $('#ah_s', l.root); if (s) { s.className = 'pesan sukses'; s.textContent = 'Lokasi terbaca (akurasi ±' + Math.round(p.coords.accuracy) + ' m).'; } },
      function () { var s = $('#ah_s', l.root); if (s) { s.className = 'pesan galat'; s.textContent = 'Izin lokasi ditolak. Aktifkan lokasi lalu coba lagi, atau absen lewat petugas.'; } }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    $('#ah_f', l.root).onchange = function () {
      A.bacaBerkas(this.files[0], { sisi: 640 }).then(function (f) { foto = 'data:image/jpeg;base64,' + f.data; $('#ah_p', l.root).innerHTML = '<img src="' + foto + '" alt="Swafoto" class="pratinjau-foto">'; }, P.galat);
    };
  }
  function hasilBesar(r) {
    P.lembar({ judul: r.jenis === 'MASUK' ? 'Masuk tercatat' : 'Pulang tercatat', isi: '<div class="hasil-absen ' + (r.jenis === 'MASUK' ? 'masuk' : 'pulang') + '"><div class="jam">' + esc(r.waktu) + '</div><b>' + esc(r.nama) + '</b><p>' + esc(r.pesan) + '</p></div>',
      tombol: [{ label: 'Selesai', kelas: 'utama', klik: function (l) { l.tutup(); } }] });
  }

  // ---------- Pindai (petugas) ----------
  // Kartu cetak dipindai petugas. Tanpa sinyal: pindaian disimpan di HP petugas lalu dikirim otomatis (paling lama 12 jam).
  var pemindai = null, terakhir = { kode: '', t: 0 }, sibukPindai = false, kunciLayar = null;
  function berhentiKamera() {
    if (pemindai) { try { pemindai.stop().catch(function () {}); } catch (e) {} pemindai = null; }
    if (kunciLayar) { try { kunciLayar.release(); } catch (e) {} kunciLayar = null; }
  }
  function waktuLokal() { var d = new Date(); return A.tglLokal(d) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function antrean() { try { return JSON.parse(P.simpan.get('antrean_absen') || '[]'); } catch (e) { return []; } }
  function simpanAntrean(a) { P.simpan.set('antrean_absen', JSON.stringify(a.slice(-300))); }
  var kirimAntreanJalan = false;
  function kirimAntrean(selesai) {
    var a = antrean();
    if (!a.length || kirimAntreanJalan) return selesai && selesai(0);
    kirimAntreanJalan = true;
    var sisa = [], terkirim = 0;
    a.reduce(function (pr, x) {
      return pr.then(function () {
        return P.api('absenPindai', { kode: x.kode, waktu: x.waktu }).then(function () { terkirim++; }, function (e) { if (e.kode === 'JARINGAN') sisa.push(x); });
      });
    }, Promise.resolve()).then(function () { simpanAntrean(sisa.concat(antrean().slice(a.length))); kirimAntreanJalan = false; if (selesai) selesai(terkirim); });
  }
  window.addEventListener('online', function () { kirimAntrean(function (n) { if (n) P.toast(n + ' absen tertunda terkirim.'); }); });

  function kPindai(w) {
    var hitung = 0;
    if (!cara().qr) {
      w.innerHTML = '<div id="pd_ca"></div><div class="kartu" style="text-align:center;margin-top:12px">' + P.ikon('perisai') + '<h3 style="margin:6px 0">Pindai QR sedang ditutup</h3><p class="mute">' + esc(pesanTutup('qr')) + '</p>' +
        (antrean().length ? '<p class="pesan info">' + antrean().length + ' pindaian lama menunggu sinyal tetap akan dikirim.</p>' : '') + '</div>';
      panelCara($('#pd_ca'), function () { kPindai(w); });
      if (antrean().length) kirimAntrean(function () {});
      return;
    }
    w.innerHTML = '<div class="pindai"><div id="pd_kamera" class="kamera"></div><div id="pd_h" class="hasil-pindai"><p class="mute">Arahkan kamera ke QR kartu relawan.</p></div>' +
      '<div class="baris antara" style="margin-top:10px"><div class="baris"><button class="btn" id="pd_ganti">Ganti kamera</button><button class="btn" id="pd_manual">Ketik kode</button><button class="btn" id="pd_suara" aria-pressed="' + (P.simpan.get('pindaiSuara') !== 'tidak') + '">' + (P.simpan.get('pindaiSuara') === 'tidak' ? 'Suara: mati' : 'Suara: nyala') + '</button></div><span class="kecil mute" id="pd_n">0 dipindai</span></div>' +
      '<div id="pd_ant"></div><div id="pd_log" class="daftar" style="margin-top:12px"></div></div>';
    var kameraDepan = false;
    function tampilAntrean() {
      var n = antrean().length, el = $('#pd_ant'); if (!el) return;
      el.innerHTML = n ? '<div class="pesan info" style="margin-top:10px">' + n + ' pindaian menunggu sinyal. Terkirim otomatis saat internet kembali. <button class="tautan" id="pd_kirim">Kirim sekarang</button></div>' : '';
      var k = $('#pd_kirim'); if (k) k.onclick = function () { kirimAntrean(function (m) { P.toast(m ? m + ' terkirim.' : 'Belum ada sinyal.', !m); tampilAntrean(); }); };
    }
    function mulaiKamera() {
      berhentiKamera();
      try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { kunciLayar = l; }, function () {}); } catch (e) {}
      A.muatSkrip('lib/html5-qrcode.min.js?v=2.3.8').then(function () {
        if (!$('#pd_kamera')) return;
        pemindai = new window.Html5Qrcode('pd_kamera', { verbose: false });
        return pemindai.start({ facingMode: kameraDepan ? 'user' : 'environment' }, { fps: 12, qrbox: function (lw, lh) { var s = Math.floor(Math.min(lw, lh) * 0.72); return { width: s, height: s }; } }, function (k) { terbaca(k); }, function () {});
      }).catch(function (e) {
        if ($('#pd_kamera')) $('#pd_kamera').innerHTML = '<div class="pesan galat">Kamera tidak bisa dibuka. Izinkan akses kamera di peramban, atau pakai Ketik kode.' + (e && e.pesan ? '<br>' + esc(e.pesan) : '') + '</div>';
      });
    }
    function catatLog(nama, pesan, lab, warna) {
      var log = $('#pd_log'); if (log) log.insertAdjacentHTML('afterbegin', '<div class="item"><span class="t"><b>' + esc(nama) + '</b><span>' + esc(pesan) + '</span></span>' + A.lencana(lab, warna) + '</div>');
      hitung++; var n = $('#pd_n'); if (n) n.textContent = hitung + ' dipindai';
    }
    function terbaca(kode, paksa) {
      var kini = Date.now();
      if (sibukPindai || (kode === terakhir.kode && kini - terakhir.t < 6000 && !paksa)) return;
      terakhir = { kode: kode, t: kini }; sibukPindai = true;
      var h = $('#pd_h'), waktu = waktuLokal(); h.className = 'hasil-pindai proses'; h.innerHTML = '<b>Memeriksa…</b>';
      P.api('absenPindai', { kode: kode, paksaPulang: !!paksa }).then(function (r) {
        sibukPindai = false;
        if (r.perluKonfirmasi) {
          suara((r.sebut || r.nama || '') + ', pulang lebih awal? Konfirmasi di layar.', true);
          h.className = 'hasil-pindai tanya'; h.innerHTML = '<b>' + esc(r.nama || '') + '</b><p>' + esc(r.pesan) + '</p><div class="baris"><button class="btn" id="pd_tidak">Batal</button><button class="btn utama" id="pd_ya">Ya, pulang</button></div>';
          $('#pd_ya').onclick = function () { terbaca(kode, true); };
          $('#pd_tidak').onclick = function () { h.className = 'hasil-pindai'; h.innerHTML = '<p class="mute">Dibatalkan.</p>'; };
          return;
        }
        var nm = r.sebut || r.nama || '';
        suara(r.ganda ? nm + ', sudah absen.' : 'Absensi ' + (r.jenis === 'MASUK' ? 'masuk' : 'pulang') + ' berhasil. ' + nm + '.', true);
        h.className = 'hasil-pindai ok ' + (r.jenis === 'MASUK' ? 'masuk' : 'pulang');
        h.innerHTML = (r.foto ? '<img class="foto-pindai" src="' + esc(r.foto) + '" alt="Foto ' + esc(r.nama) + '">' : '') + '<div class="jam">' + esc(r.waktu) + '</div><b>' + esc(r.nama) + '</b><span class="kecil">' + esc(r.divisi || '') + '</span><p>' + esc(r.pesan) + '</p>';
        catatLog(r.nama, r.pesan, r.ganda ? 'Sudah' : r.jenis === 'MASUK' ? 'Masuk' : 'Pulang', r.jenis === 'MASUK' ? 'hijau' : 'biru');
      }, function (e) {
        sibukPindai = false;
        if (e.kode === 'JARINGAN' && /^SPPG:ORG-\d+:(K\d+:)?[0-9a-f]{8}$/.test(kode)) {
          var a = antrean(); a.push({ kode: kode, waktu: waktu }); simpanAntrean(a);
          suara('Absensi tersimpan. Dikirim saat ada sinyal.', true);
          h.className = 'hasil-pindai tanya'; h.innerHTML = '<div class="jam">' + esc(waktu.slice(11)) + '</div><b>Tersimpan di HP</b><p>Tidak ada sinyal. Absen dikirim otomatis saat internet kembali.</p>';
          catatLog('Kartu ' + kode.split(':')[1], 'menunggu sinyal · ' + waktu.slice(11), 'Tertunda', 'kuning');
          tampilAntrean(); return;
        }
        suara(e.kode === 'JARINGAN' || e.kode === 'SERVER' || e.kode === 'SIBUK' ? 'Absensi gagal. Coba lagi.' : 'Absensi ditolak.' + (e.sebut ? ' ' + e.sebut + '.' : ''), false);
        h.className = 'hasil-pindai gagal'; h.innerHTML = '<b>Ditolak</b><p>' + esc(e.pesan) + '</p>';
      });
    }
    $('#pd_ganti').onclick = function () { kameraDepan = !kameraDepan; mulaiKamera(); };
    w.addEventListener('pointerdown', bukaSuara);
    $('#pd_suara').onclick = function () {
      var mati = P.simpan.get('pindaiSuara') !== 'tidak'; P.simpan.set('pindaiSuara', mati ? 'tidak' : 'ya');
      this.textContent = mati ? 'Suara: mati' : 'Suara: nyala'; this.setAttribute('aria-pressed', String(!mati));
      if (!mati) { bukaSuara(); suara('Suara absensi menyala.', true); }
    };
    $('#pd_manual').onclick = function () {
      P.lembar({ judul: 'Ketik kode', isi: '<label class="f"><span>Kode di bawah QR kartu</span><input id="pm_k" autocapitalize="off" placeholder="SPPG:ORG-…"></label>', tombol: [{ label: 'Periksa', kelas: 'utama', klik: function (l) { var k = $('#pm_k', l.root).value.trim(); l.tutup(); if (k) terbaca(k); } }] });
    };
    tampilAntrean(); kirimAntrean(function (n) { if (n) P.toast(n + ' absen tertunda terkirim.'); tampilAntrean(); });
    mulaiKamera();
  }
  // 1.49.3: layar pindai bersuara (bahasa Indonesia) — "Absensi masuk berhasil. <nama panggilan>". Tanpa mesin suara → bunyi nada.
  var suaraSiap = false;
  function bukaSuara() { // peramban HP baru mengizinkan suara setelah layar disentuh
    if (suaraSiap || !window.speechSynthesis) return; suaraSiap = true;
    try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; window.speechSynthesis.speak(u); } catch (e) {}
  }
  function suaraId() {
    var v = (window.speechSynthesis && window.speechSynthesis.getVoices()) || [];
    return v.filter(function (x) { return /^id([-_]|$)/i.test(x.lang); })[0] || v.filter(function (x) { return /^(ms|jv|su)/i.test(x.lang); })[0] || null;
  }
  function suara(teks, ok) {
    try { if (navigator.vibrate) navigator.vibrate(ok ? 80 : [60, 60, 60]); } catch (e) {}
    if (P.simpan.get('pindaiSuara') === 'tidak' || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return bunyi(ok, true);
    try {
      var ss = window.speechSynthesis, u = new SpeechSynthesisUtterance(String(teks).replace(/\s+/g, ' ').trim());
      var v = suaraId(); if (v) u.voice = v; u.lang = v ? v.lang : 'id-ID'; u.rate = 1; u.pitch = 1; u.volume = 1;
      ss.cancel(); ss.speak(u);
    } catch (e) { bunyi(ok, true); }
  }
  if (window.speechSynthesis) { try { window.speechSynthesis.getVoices(); } catch (e) {} }
  var ctxAudio = null;
  function bunyi(ok, tanpaGetar) {
    if (!tanpaGetar) { try { if (navigator.vibrate) navigator.vibrate(ok ? 80 : [60, 60, 60]); } catch (e) {} }
    try {
      ctxAudio = ctxAudio || new (window.AudioContext || window.webkitAudioContext)();
      var o = ctxAudio.createOscillator(), g = ctxAudio.createGain();
      o.frequency.value = ok ? 880 : 220; g.gain.value = 0.08; o.connect(g); g.connect(ctxAudio.destination); o.start(); o.stop(ctxAudio.currentTime + (ok ? 0.12 : 0.35));
    } catch (e) {}
  }
  window.addEventListener('hashchange', function () { if (!/^#\/kehadiran\/pindai/.test(location.hash)) berhentiKamera(); if (!/^#\/kehadiran\/qr/.test(location.hash)) berhentiQr(); });

  // ---------- Papan ----------
  function kPapan(w) {
    var t = kPapan.t || A.tglLokal();
    w.innerHTML = '<div id="kp_ca"></div><div class="baris">' + A.pilihTanggal('kp_t', t) + '<button class="btn" id="kp_r" style="align-self:flex-end">Muat ulang</button></div><div id="kp_h"><div class="kerangka"></div></div>';
    panelCara($('#kp_ca'));
    $('#kp_t').onchange = function () { kPapan.t = this.value; kPapan(w); };
    $('#kp_r').onclick = function () { kPapan(w); };
    P.api('papanKehadiran', { tanggal: t }).then(function (r) {
      var urut = ['SEDANG_BEKERJA', 'HADIR', 'TERLAMBAT', 'BELUM_ABSEN', 'ALFA', 'LUPA_PULANG', 'IZIN', 'SAKIT', 'CUTI', 'LIBUR_GILIRAN', 'BATAL', 'TERJADWAL'];
      var q = '', fs = '';
      $('#kp_h').innerHTML = '<div class="chip-daftar" id="kp_c">' + urut.filter(function (s) { return r.ringkas[s]; }).map(function (s) {
        return '<button class="chip" data-s="' + s + '">' + esc((A.STATUS_HADIR[s] || [s.toLowerCase().replace(/_/g, ' ')])[0]) + ' <b>' + r.ringkas[s] + '</b></button>';
      }).join('') + '</div><div class="cari"><input id="kp_q" type="search" placeholder="Cari nama…"></div><div id="kp_d" class="daftar"></div>';
      function gambar() {
        var b = r.baris.filter(function (x) { return (!q || x.nama.toLowerCase().indexOf(q) >= 0) && (!fs || x.statusAkhir === fs); });
        $('#kp_d').innerHTML = b.length ? b.map(function (x) {
          return '<button class="item" data-j="' + esc(x.id) + '"><span class="t"><b>' + esc(x.nama) + '</b><span>' + esc(x.divisi) + ' · ' + jam(x.mulai) + '–' + jam(x.selesai) +
            (x.masukJam ? ' · masuk ' + esc(x.masukJam) : '') + (x.pulangJam ? ' · pulang ' + esc(x.pulangJam) : '') + (x.terlambat ? ' · telat ' + x.terlambat + ' mnt' : '') + (x.dikoreksi ? ' · dikoreksi' : '') + '</span></span>' + A.lencanaHadir(x.statusAkhir) + '</button>';
        }).join('') : P.kosong('Tidak ada jadwal', 'Buat jadwal di menu Jadwal.');
        if (r.bolehUbah) $$('#kp_d [data-j]').forEach(function (el) { el.onclick = function () { koreksi(r.baris.filter(function (x) { return x.id === el.dataset.j; })[0], function () { kPapan(w); }); }; });
      }
      $('#kp_q').oninput = function () { q = this.value.toLowerCase(); gambar(); };
      $$('#kp_c [data-s]').forEach(function (c) { c.onclick = function () { fs = fs === c.dataset.s ? '' : c.dataset.s; $$('#kp_c .chip').forEach(function (x) { x.classList.toggle('on', x.dataset.s === fs); }); gambar(); }; });
      gambar();
    }, function (e) { P.gagalMuat($('#kp_h'), e, function () { kPapan(w); }); });
  }
  function koreksi(x, segar, ajukan) {
    // 1.40: ajukan = true → koordinator/relawan hanya MENGAJUKAN; Admin/Administrasi yang memutuskan di Kehadiran › Pengajuan.
    P.lembar({ judul: ajukan ? 'Ajukan koreksi absen' : 'Koreksi kehadiran', isi: '<p><b>' + esc(x.nama) + '</b><br><span class="kecil mute">' + P.tglIndo(x.tanggal) + ' · ' + jam(x.mulai) + '–' + jam(x.selesai) + ' · sekarang: ' + esc((A.STATUS_HADIR[x.statusAkhir] || [x.statusAkhir])[0]) + '</span></p>' +
      A.pilihSelect('ko_s', 'Status yang benar', [['HADIR', 'Hadir'], ['TERLAMBAT', 'Terlambat'], ['ALFA', 'Alfa'], ['IZIN', 'Izin'], ['SAKIT', 'Sakit'], ['CUTI', 'Cuti']], 'HADIR') +
      '<div class="baris"><label class="f" style="flex:1"><span>Jam masuk</span><input type="time" id="ko_m" value="' + esc(x.masukJam || jam(x.mulai)) + '"></label><label class="f" style="flex:1"><span>Jam pulang</span><input type="time" id="ko_p" value="' + esc(x.pulangJam || jam(x.selesai)) + '"></label></div>' +
      '<label class="f"><span class="wajib">Alasan</span><textarea id="ko_a" placeholder="mis. HP mati, sudah dikonfirmasi Koordinator"></textarea></label>' +
      (ajukan ? '<p class="kecil mute">Pengajuan dikirim ke Admin/Administrasi untuk disetujui. Status absen berubah setelah disetujui.</p>' : ''),
      tombol: ajukan ? [{ label: 'Kirim pengajuan', kelas: 'utama', klik: function (l, b) {
          P.sibuk(b, true);
          P.api('pengajuanKirim', { jenis: 'KOREKSI', jadwal_id: x.id, status: $('#ko_s', l.root).value, jam_masuk: $('#ko_m', l.root).value, jam_pulang: $('#ko_p', l.root).value, alasan: $('#ko_a', l.root).value })
            .then(function () { l.tutup(); P.toast('Pengajuan koreksi terkirim.'); if (segar) segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
        } }] : [x.dikoreksi ? { label: 'Batalkan koreksi', klik: function (l, b) { P.sibuk(b, true); P.api('koreksiBatal', { jadwal_id: x.id }).then(function () { l.tutup(); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); }); } } : null,
        { label: 'Simpan koreksi', kelas: 'utama', klik: function (l, b) {
          P.sibuk(b, true);
          P.api('koreksiSimpan', { jadwal_id: x.id, status: $('#ko_s', l.root).value, jam_masuk: $('#ko_m', l.root).value, jam_pulang: $('#ko_p', l.root).value, alasan: $('#ko_a', l.root).value })
            .then(function () { l.tutup(); P.toast('Koreksi tersimpan dan tercatat di audit.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
        } }].filter(Boolean) });
  }

  // ---------- Pengajuan ----------
  var JENIS_AJU = [['IZIN', 'Izin'], ['SAKIT', 'Sakit'], ['CUTI', 'Cuti'], ['TUKAR', 'Tukar shift']], NAMA_AJU = { IZIN: 'Izin', SAKIT: 'Sakit', CUTI: 'Cuti', TUKAR: 'Tukar shift', KOREKSI: 'Koreksi absen' };
  function kAjukan(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('shiftSaya').then(function (r) {
      var t = A.geser(A.tglLokal(), 1);
      w.innerHTML = '<div class="kartu"><h2 style="margin-top:0">Ajukan izin, sakit, cuti, atau tukar shift</h2>' + A.pilihSelect('aj_j', 'Jenis', JENIS_AJU, 'IZIN') +
        '<div class="baris">' + A.pilihTanggal('aj_d', t, 'Dari') + A.pilihTanggal('aj_s', t, 'Sampai') + '</div><div id="aj_r" hidden>' + A.pilihSelect('aj_rk', 'Rekan pengganti', r.rekan, '', 'Pilih rekan satu divisi') + '</div>' +
        '<label class="f"><span class="wajib">Alasan</span><textarea id="aj_a"></textarea></label><label class="f"><span>Bukti (mis. surat dokter)</span><input type="file" id="aj_f" accept="image/*"></label>' +
        '<button class="btn utama penuh" id="aj_k">Kirim</button></div>' +
        '<h3>Pengajuan saya</h3><div class="daftar">' + (r.pengajuan.length ? r.pengajuan.map(function (p) {
          return '<div class="item"><span class="t"><b>' + esc(NAMA_AJU[p.jenis] || p.jenis) + ' · ' + P.tglIndo(p.dari) + (p.sampai !== p.dari ? ' – ' + P.tglIndo(p.sampai) : '') + '</b><span>' + esc(p.alasan) + (p.catatan ? ' · ' + esc(p.catatan) : '') + '</span></span>' +
            A.lencana({ MENUNGGU: 'Menunggu', DISETUJUI: 'Disetujui', DITOLAK: 'Ditolak' }[p.status] || p.status, { MENUNGGU: 'kuning', DISETUJUI: 'hijau', DITOLAK: 'merah' }[p.status]) + '</div>';
        }).join('') : '<p class="mute">Belum ada.</p>') + '</div>';
      $('#aj_j').onchange = function () { $('#aj_r').hidden = this.value !== 'TUKAR'; };
      $('#aj_k').onclick = function () {
        var b = this, f = $('#aj_f').files[0];
        P.sibuk(b, true);
        (f ? A.bacaBerkas(f) : Promise.resolve(null)).then(function (berkas) {
          return P.api('pengajuanKirim', { jenis: $('#aj_j').value, dari: $('#aj_d').value, sampai: $('#aj_s').value, alasan: $('#aj_a').value, rekan_id: $('#aj_rk').value, berkas: berkas });
        }).then(function () { P.toast('Pengajuan terkirim ke Koordinator.'); kAjukan(w); }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
    }, function (e) { P.gagalMuat(w, e, function () { kAjukan(w); }); });
  }
  function kPengajuan(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('pengajuanDaftar', { semua: kPengajuan.semua }).then(function (b) {
      var putus = P.bolehUbah('KEHADIRAN');
      w.innerHTML = A.kepalaHal('Pengajuan izin, tukar shift & koreksi absen', putus ? 'Disetujui → jadwal/absen hari itu otomatis berubah.' : 'Pengajuan divisi Anda. Diputuskan oleh Admin/Administrasi.', '<label class="centang-kecil"><input type="checkbox" id="pj_s"' + (kPengajuan.semua ? ' checked' : '') + '> tampilkan semua</label>') +
        (sesi().relawan ? '<p><a class="tautan" href="#/kehadiran/pengajuan" id="pj_saya">Ajukan untuk diri sendiri</a></p>' : '') +
        '<div class="daftar">' + (b.length ? b.map(function (p) {
          return '<div class="kartu"><div class="baris antara"><b>' + esc(p.nama) + '</b>' + A.lencana(NAMA_AJU[p.jenis] || p.jenis, p.jenis === 'KOREKSI' ? 'kuning' : 'biru') + '</div>' +
            '<p class="kecil" style="margin:6px 0">' + P.tglIndo(p.dari) + (p.sampai !== p.dari ? ' – ' + P.tglIndo(p.sampai) : '') + (p.rekan ? ' · diganti ' + esc(p.rekan) : '') +
            (p.jenis === 'KOREKSI' ? ' · usul: <b>' + esc((A.STATUS_HADIR[p.usul_status] || [p.usul_status])[0]) + '</b>' + (p.jam_masuk ? ' ' + esc(p.jam_masuk) : '') + (p.jam_pulang ? '–' + esc(p.jam_pulang) : '') + (p.oleh ? ' · diajukan ' + esc(p.oleh) : '') : '') + '<br>' + esc(p.alasan) + '</p>' +
            (p.berkas_id ? '<button class="tautan kecil" data-bk="' + esc(p.berkas_id) + '">Lihat bukti</button>' : '') +
            (p.status === 'MENUNGGU' && putus ? '<div class="baris"><button class="btn kecil" data-t="' + esc(p.id) + '">Tolak</button><button class="btn kecil utama" data-s="' + esc(p.id) + '">Setujui</button></div>' : A.lencana({ MENUNGGU: 'Menunggu', DISETUJUI: 'Disetujui', DITOLAK: 'Ditolak' }[p.status] || p.status, { MENUNGGU: 'kuning', DISETUJUI: 'hijau', DITOLAK: 'merah' }[p.status])) + '</div>';
        }).join('') : P.kosong('Tidak ada pengajuan menunggu', '')) + '</div>';
      $('#pj_s').onchange = function () { kPengajuan.semua = this.checked; kPengajuan(w); };
      var ps = $('#pj_saya'); if (ps) ps.onclick = function (e) { e.preventDefault(); kAjukan(w); };
      $$('[data-bk]', w).forEach(function (x) { x.onclick = function () { A.unduhBerkas(x.dataset.bk); }; });
      $$('[data-s],[data-t]', w).forEach(function (btn) { btn.onclick = function () {
        var setuju = !!btn.dataset.s; P.sibuk(btn, true);
        P.api('pengajuanPutus', { id: btn.dataset.s || btn.dataset.t, setuju: setuju }).then(function () { P.toast(setuju ? 'Disetujui, jadwal diperbarui.' : 'Ditolak.'); kPengajuan(w); }, function (e) { P.sibuk(btn, false); P.galat(e); });
      }; });
    }, function (e) { P.gagalMuat(w, e, function () { kPengajuan(w); }); });
  }

  // ---------- Rekap ----------
  // ---------- Rekap (1.32): harian & mingguan berbentuk tabel per hari; bulanan ringkasan ----------
  var HARI3 = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  var SEL = { HADIR: ['✓', 'h', 'Hadir'], TERLAMBAT: ['T', 't', 'Terlambat'], IZIN: ['I', 'i', 'Izin'], SAKIT: ['S', 's', 'Sakit'], ALFA: ['A', 'a', 'Alfa'], CUTI: ['C', 'c', 'Cuti'],
    LIBUR_GILIRAN: ['LP', 'lp', 'Libur pergiliran'], LUPA_PULANG: ['?', 't', 'Lupa pulang (perlu koreksi)'], SEDANG_BEKERJA: ['•', 'b', 'Sedang bekerja'], BELUM_ABSEN: ['·', 'b', 'Belum waktunya'],
    BELUM_MASUK: ['·', 'b', 'Belum waktunya'], BELUM_WAKTU: ['·', 'b', 'Belum waktunya'], TERJADWAL: ['·', 'b', 'Belum waktunya'], BATAL: ['', 'l', 'Batal'] };
  var LEGENDA = [['✓', 'h', 'Hadir'], ['T', 't', 'Terlambat'], ['I', 'i', 'Izin'], ['S', 's', 'Sakit'], ['A', 'a', 'Alfa'], ['C', 'c', 'Cuti'], ['·', 'b', 'Belum waktunya'], ['', 'l', 'Libur'], ['LP', 'lp', 'Libur pergiliran']];
  function tglObj(t) { var p = String(t).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function tglStr(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function rentangRekap(mode, mulai, sampai) {
    var d = tglObj(mulai || A.tglLokal());
    if (mode === 'hari') return { dari: tglStr(d), sampai: tglStr(d) };
    if (mode === 'minggu') { d.setDate(d.getDate() - d.getDay()); var e = new Date(d); e.setDate(e.getDate() + 6); return { dari: tglStr(d), sampai: tglStr(e) }; } // minggu diawali hari Minggu
    if (mode === 'bulan') { var a = new Date(d.getFullYear(), d.getMonth(), 1), z = new Date(d.getFullYear(), d.getMonth() + 1, 0); return { dari: tglStr(a), sampai: tglStr(z) }; }
    var s2 = sampai && sampai >= tglStr(d) ? sampai : tglStr(d); return { dari: tglStr(d), sampai: s2 };
  }
  function kRekap(w) {
    var st = kRekap.st = kRekap.st || { mode: 'minggu', mulai: A.tglLokal(), sampai: '' };
    var rg = rentangRekap(st.mode, st.mulai, st.sampai), hariN = Math.round((tglObj(rg.sampai) - tglObj(rg.dari)) / 864e5) + 1;
    var kisi = st.mode !== 'bulan' && hariN <= 16; // harian, mingguan, atau rentang pendek: tabel per hari
    var bolehKoreksi = P.bolehUbah('KEHADIRAN') && P.hak('KEHADIRAN').cakupan !== 'DIRI', bolehAjukan = !bolehKoreksi && P.hak('KEHADIRAN').cakupan !== 'DIRI';
    w.innerHTML = '<div class="alat-saring"><label class="f saring-pilih"><span class="sr">Jangka</span><select id="kr_j" aria-label="Jangka rekap">' +
      [['hari', 'Harian'], ['minggu', 'Mingguan'], ['bulan', 'Bulanan'], ['pilih', 'Pilih tanggal…']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === st.mode ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
      A.pilihTanggal('kr_m', st.mulai, st.mode === 'pilih' ? 'Dari' : 'Mulai') + (st.mode === 'pilih' ? A.pilihTanggal('kr_s', rg.sampai, 'Sampai') : '') +
      '<button class="btn kecil" id="kr_kini">Hari ini</button><span class="ag-rentang kecil mute">' + esc(rg.dari === rg.sampai ? P.tglIndo(rg.dari) : P.tglIndo(rg.dari) + ' – ' + P.tglIndo(rg.sampai)) + '</span></div>' +
      '<div id="kr_h" style="margin-top:12px"><div class="kerangka" data-teks="Menyusun rekap…"></div></div>';
    var ulang = function () { kRekap(w); };
    $('#kr_j').onchange = function () { st.mode = this.value; ulang(); };
    $('#kr_m').onchange = function () { st.mulai = this.value || A.tglLokal(); ulang(); };
    var ks = $('#kr_s'); if (ks) ks.onchange = function () { st.sampai = this.value; ulang(); };
    $('#kr_kini').onclick = function () { st.mulai = A.tglLokal(); st.sampai = ''; ulang(); };
    P.api('rekapKehadiran', { dari: rg.dari, sampai: rg.sampai, rinci: kisi ? 1 : 0 }).then(function (b) {
      var uang = b.some(function (x) { return x.insentif !== undefined; });
      var tanggal = [], d = tglObj(rg.dari), z = tglObj(rg.sampai);
      for (; d <= z; d.setDate(d.getDate() + 1)) tanggal.push(tglStr(d));
      if (kisi) { var dipakai = tanggal.filter(function (t) { return b.some(function (x) { return x.hari && x.hari[t]; }); }); if (dipakai.length) tanggal = dipakai; } // hari tanpa jadwal sama sekali (mis. Sabtu) tidak ditampilkan
      var divisi = {}; b.forEach(function (x) { if (x.divisi) divisi[x.divisi_id || x.divisi] = x.divisi; });
      var q = '', fDiv = '', fSt = '';
      var jml = function (k) { return b.reduce(function (a, x) { return a + (x[k] || 0); }, 0); };
      var terjadwal = function (x) { return x.jadwal - x.LIBUR_GILIRAN - (x.lain || 0); };
      // 1.40: satu kartu ringkasan rapi (tanpa legenda ikon); angka berwarna sesuai status.
      var kotak = function (n, l, kelas) { return '<div class="rk-kotak ' + kelas + '"><b>' + n + '</b><span>' + l + '</span></div>'; };
      var nWajib = b.reduce(function (a, x) { return a + terjadwal(x); }, 0), nHadir = jml('HADIR') + jml('TERLAMBAT');
      $('#kr_h').innerHTML = '<div class="kartu rk-ringkas">' +
        '<div class="rk-atas"><div><span class="kecil mute">' + esc(b.length + ' orang · ' + nWajib + ' hari wajib') + '</span><b class="rk-persen">' + (nWajib ? Math.round(nHadir / nWajib * 100) : 0) + '% hadir</b></div>' +
        (uang ? '<div class="ka"><span class="kecil mute">Total insentif</span><b class="rk-uang">' + A.rp(jml('insentif')) + '</b></div>' : '') + '</div>' +
        '<div class="rk-kisi">' + kotak(nHadir, 'Hadir', 'rk-h') + kotak(jml('TERLAMBAT'), 'Terlambat', 'rk-t') + kotak(jml('IZIN'), 'Izin', 'rk-i') + kotak(jml('SAKIT'), 'Sakit', 'rk-s') +
        kotak(jml('ALFA'), 'Alfa', 'rk-a') + kotak(jml('CUTI'), 'Cuti', 'rk-c') + kotak(jml('LIBUR_GILIRAN'), 'Libur giliran', 'rk-lp') + kotak(jml('LUPA_PULANG') || 0, 'Lupa pulang', 'rk-b') + '</div></div>' +
        '<div class="cari"><input id="kr_q" type="search" placeholder="Cari nama…" aria-label="Cari nama">' +
        '<select id="kr_dv" aria-label="Divisi"><option value="">Semua divisi</option>' + Object.keys(divisi).sort(function (a, c) { return divisi[a].localeCompare(divisi[c]); }).map(function (k) { return '<option value="' + esc(k) + '">' + esc(divisi[k]) + '</option>'; }).join('') + '</select>' +
        '<select id="kr_st" aria-label="Status"><option value="">Semua status</option>' + [['ALFA', 'Ada alfa'], ['TERLAMBAT', 'Ada terlambat'], ['IZIN', 'Ada izin'], ['SAKIT', 'Ada sakit'], ['CUTI', 'Ada cuti'], ['LUPA_PULANG', 'Lupa pulang']].map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select>' +
        '<button class="btn kecil" id="kr_x" title="Unduh Excel">⤓ Excel</button></div>' +
        (kisi && (bolehKoreksi || bolehAjukan) ? '<p class="kecil mute" style="margin:2px 0 8px">' + (bolehKoreksi ? 'Ketuk kotak hari untuk koreksi.' : 'Ketuk kotak hari untuk mengajukan koreksi.') + '</p>' : '') +
        '<div id="kr_t"></div>';
      function saring() {
        return b.filter(function (x) { return (!q || x.nama.toLowerCase().indexOf(q) >= 0) && (!fDiv || (x.divisi_id || x.divisi) === fDiv) && (!fSt || x[fSt] > 0); });
      }
      function gambar() {
        var rows = saring();
        if (!kisi) {
          var kep = ['No', 'Nama', 'Divisi', 'Jadwal', 'Hadir', 'Telat', 'Alfa', 'Izin/Sakit/Cuti', 'Libur', '%'].concat(uang ? ['Insentif/hari', 'Total insentif'] : []);
          var br = rows.map(function (x, i) {
            return [i + 1, '<b>' + esc(x.nama) + '</b>', esc(x.divisi), terjadwal(x), x.HADIR + x.TERLAMBAT, x.TERLAMBAT, x.ALFA ? '<b class="merah-teks">' + x.ALFA + '</b>' : 0, x.IZIN + x.SAKIT + x.CUTI, x.LIBUR_GILIRAN, '<b>' + x.persen + '%</b>']
              .concat(uang ? [x.tarif ? A.rp(x.tarif) : '<span class="lencana kuning">belum ada</span>', '<b>' + A.rp(x.insentif) + '</b>'] : []);
          });
          if (uang && rows.length) br.push({ attr: ' class="total"', sel: ['', '<b>Total</b>', '', '', '', '', '', '', '', '', '', '<b>' + A.rp(rows.reduce(function (a, x) { return a + (x.insentif || 0); }, 0)) + '</b>'] });
          $('#kr_t').innerHTML = A.tabel(kep, br, { kosong: 'Tidak ada jadwal pada rentang ini.' });
          return;
        }
        var th = '<tr><th class="rk-no">No</th><th class="rk-nama">Nama</th><th class="rk-div">Divisi</th>' + (uang ? '<th class="rk-rek">No. Rekening</th>' : '') +
          tanggal.map(function (t) { var o = tglObj(t); return '<th class="rk-hari">' + HARI3[o.getDay()] + '<small>' + o.getDate() + ' ' + P.tglIndo(t).split(' ')[1] + '</small></th>'; }).join('') +
          '<th class="ka">Hadir</th><th class="ka">Terjadwal</th>' + (uang ? '<th class="ka">Insentif /hari</th><th class="ka">Total insentif</th>' : '') + '</tr>';
        var tb = rows.map(function (x, i) {
          return '<tr><td class="rk-no">' + (i + 1) + '</td><td class="rk-nama"><b>' + esc(x.nama) + '</b><small class="rk-sub">' + esc(x.divisi || '') + '</small></td><td class="rk-div">' + esc(x.divisi) + '</td>' + (uang ? '<td class="rk-rek">' + esc(x.rekening || '–') + (x.bank ? '<small>' + esc(x.bank) + '</small>' : '') + '</td>' : '') +
            tanggal.map(function (t) {
              var c = x.hari && x.hari[t], m = c ? (SEL[c.s] || ['·', 'b', c.s]) : ['', 'l', 'Libur'];
              var judul = m[2] + (c && c.m ? ' · masuk ' + c.m : '') + (c && c.p ? ' · pulang ' + c.p : '') + (c && c.t ? ' · telat ' + c.t + ' mnt' : '') + (c && c.k ? ' · dikoreksi' : '');
              return '<td class="rk-sel rk-' + m[1] + (c && c.k ? ' rk-kor' : '') + (c && (bolehKoreksi || bolehAjukan) ? ' rk-klik' : '') + '"' + (c ? ' data-o="' + esc(x.orang_id) + '" data-t="' + t + '"' : '') + ' title="' + esc(judul) + '">' + esc(m[0]) + '</td>';
            }).join('') +
            '<td class="ka"><b>' + (x.HADIR + x.TERLAMBAT) + '</b></td><td class="ka">' + terjadwal(x) + '</td>' +
            (uang ? '<td class="ka">' + (x.tarif ? A.rp(x.tarif) : '<span class="lencana kuning">belum ada</span>') + '</td><td class="ka"><b>' + A.rp(x.insentif) + '</b></td>' : '') + '</tr>';
        }).join('');
        var kol = 3 + (uang ? 1 : 0) + tanggal.length;
        var kaki = uang && rows.length ? '<tr class="total"><td></td><td colspan="' + (kol - 1) + '"><b>Total</b></td><td class="ka"><b>' + rows.reduce(function (a, x) { return a + x.HADIR + x.TERLAMBAT; }, 0) + '</b></td><td class="ka">' + rows.reduce(function (a, x) { return a + terjadwal(x); }, 0) + '</td><td></td><td class="ka"><b>' + A.rp(rows.reduce(function (a, x) { return a + (x.insentif || 0); }, 0)) + '</b></td></tr>' : '';
        $('#kr_t').innerHTML = rows.length ? '<div class="gulir rk-gulir"><table class="mx rk-tabel"><thead>' + th + '</thead><tbody>' + tb + kaki + '</tbody></table></div>' : P.kosong('Tidak ada jadwal', 'Ubah jangka, tanggal, atau saringan.');
        if (bolehKoreksi || bolehAjukan) $$('#kr_t [data-o]').forEach(function (el) { el.onclick = function () {
          var x = b.filter(function (y) { return y.orang_id === el.dataset.o; })[0], c = x.hari[el.dataset.t];
          koreksi({ id: c.j, nama: x.nama, tanggal: el.dataset.t, mulai: c.mu, selesai: c.se, statusAkhir: c.s, masukJam: c.m, pulangJam: c.p, dikoreksi: !!c.k }, ulang, bolehAjukan);
        }; });
      }
      $('#kr_q').oninput = function () { q = this.value.toLowerCase(); gambar(); };
      $('#kr_dv').onchange = function () { fDiv = this.value; gambar(); };
      $('#kr_st').onchange = function () { fSt = this.value; gambar(); };
      $('#kr_x').onclick = function () {
        var rows = saring(), judul = 'Rekap kehadiran ' + (rg.dari === rg.sampai ? rg.dari : rg.dari + ' sd ' + rg.sampai);
        var kepala, baris;
        if (kisi) {
          kepala = ['No', 'Nama', 'Divisi'].concat(uang ? ['Bank', 'No. Rekening'] : [], tanggal.map(function (t) { var o = tglObj(t); return HARI3[o.getDay()] + ' ' + o.getDate() + ' ' + P.tglIndo(t).split(' ')[1]; }), ['Hadir', 'Terjadwal'], uang ? ['Insentif per hari', 'Total insentif'] : []);
          baris = rows.map(function (x, i) { return [i + 1, x.nama, x.divisi].concat(uang ? [x.bank || '', x.rekening || ''] : [], tanggal.map(function (t) { var c = x.hari && x.hari[t]; return c ? (SEL[c.s] || ['·'])[0] : ''; }), [x.HADIR + x.TERLAMBAT, terjadwal(x)], uang ? [x.tarif || 0, x.insentif || 0] : []); });
        } else {
          kepala = ['No', 'Nama', 'Divisi', 'Jadwal', 'Hadir', 'Terlambat', 'Alfa', 'Izin', 'Sakit', 'Cuti', 'Libur pergiliran', 'Persen hadir'].concat(uang ? ['Insentif per hari', 'Total insentif'] : []);
          baris = rows.map(function (x, i) { return [i + 1, x.nama, x.divisi, terjadwal(x), x.HADIR + x.TERLAMBAT, x.TERLAMBAT, x.ALFA, x.IZIN, x.SAKIT, x.CUTI, x.LIBUR_GILIRAN, x.persen].concat(uang ? [x.tarif || 0, x.insentif || 0] : []); });
        }
        if (uang && rows.length) { var tot = new Array(kepala.length).fill(''); tot[1] = 'TOTAL'; tot[kepala.length - 1] = rows.reduce(function (a, x) { return a + (x.insentif || 0); }, 0); baris.push(tot); }
        A.tulisExcel(judul + '.xlsx', [{ nama: 'Rekap', atas: [[judul.toUpperCase()], [P.S.sesi.sppg.nama || ''], ['Periode: ' + (rg.dari === rg.sampai ? P.tglIndo(rg.dari) : P.tglIndo(rg.dari) + ' – ' + P.tglIndo(rg.sampai))], []], kepala: kepala, baris: baris,
          bawah: kisi ? [[], ['Keterangan: ✓ Hadir · T Terlambat · I Izin · S Sakit · A Alfa · C Cuti · LP Libur pergiliran · (kosong) Libur · · Belum waktunya']] : [] }]);
      };
      gambar();
    }, function (e) { P.gagalMuat($('#kr_h'), e, function () { kRekap(w); }); });
  }

  // ---------- Kartu QR (cetak) ----------
  function kKartu(w) {
    if (P.vKartuPetugas) return P.vKartuPetugas(w);
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('kartuData', {}).then(function (r) {
      var fDiv = '', q = '', pilih = {};
      w.innerHTML = A.kepalaHal('Kartu identitas relawan', 'Dua sisi ukuran KTP (85,6 × 54 mm): depan foto dan identitas, belakang QR absen. Cetak, gunting, lipat atau tempel punggung ke punggung, lalu laminasi. Bila hilang, ganti kartu dari Orang › Relawan › Rincian; QR lama otomatis tidak berlaku.',
        '<div class="baris"><button class="btn" id="kk_semua">Pilih semua</button><button class="btn utama" id="kk_cetak">Cetak</button></div>') +
        '<div class="cari no-cetak"><input id="kk_q" type="search" placeholder="Cari nama…">' + '<select id="kk_d"><option value="">Semua divisi</option>' + r.divisi.map(function (d) { return '<option value="' + esc(d.id) + '">' + esc(d.nama) + '</option>'; }).join('') + '</select></div>' +
        '<p class="kecil mute no-cetak" id="kk_n"></p><div class="kartu-cetak" id="kk"></div>';
      function gambar() {
        var d = r.kartu.filter(function (k) { return (!fDiv || k.divisi_id === fDiv) && (!q || String(k.nama).toLowerCase().indexOf(q) >= 0); });
        var n = Object.keys(pilih).length;
        $('#kk_n').textContent = d.length + ' kartu' + (n ? ' · ' + n + ' dipilih (hanya yang dipilih dicetak)' : ' · tanpa pilihan, semua yang tampil dicetak');
        $('#kk').innerHTML = d.map(function (k, i) { return '<label class="kartu-pilih' + (n && !pilih[k.orang_id] ? ' tak-cetak' : '') + '"><input type="checkbox" class="no-cetak" data-o="' + esc(k.orang_id) + '"' + (pilih[k.orang_id] ? ' checked' : '') + '>' + A.kartuHtml(k, r.sppg, 'kq' + i) + '</label>'; }).join('');
        $$('[data-o]', w).forEach(function (c) { c.onchange = function () { if (c.checked) pilih[c.dataset.o] = 1; else delete pilih[c.dataset.o]; gambar(); }; });
        A.isiQrKartu(d, w);
      }
      $('#kk_q').oninput = function () { q = this.value.toLowerCase(); gambar(); };
      $('#kk_d').onchange = function () { fDiv = this.value; gambar(); };
      $('#kk_semua').onclick = function () { var semua = $$('[data-o]', w).every(function (c) { return c.checked; }); pilih = {}; if (!semua) $$('[data-o]', w).forEach(function (c) { pilih[c.dataset.o] = 1; }); gambar(); };
      $('#kk_cetak').onclick = function () { document.body.classList.add('cetak-kartu'); setTimeout(function () { window.print(); document.body.classList.remove('cetak-kartu'); }, 300); };
      gambar();
    }, function (e) { P.gagalMuat(w, e, function () { kKartu(w); }); });
  }
  // Rincian relawan: kartu, ganti kartu, atur ulang HP absen
  P.DETAIL_ORANG.push(function (x, jenis, segar) {
    if (jenis !== 'RELAWAN' || P.hak('ORANG').cakupan !== 'SEMUA') return [];
    return [
      { label: 'Kartu petugas', klik: function (l) {
        l.tutup();
        if (P.bukaKartuOrang) return P.bukaKartuOrang(x.orang_id);
        P.api('kartuData', { orang_id: x.orang_id }).then(function (r) {
          var k = r.kartu[0]; if (!k) return P.toast('Relawan belum aktif.', true);
          var lb = P.lembar({ judul: 'Kartu absen', isi: '<div class="kartu-tunggal">' + A.kartuHtml(k, r.sppg, 'kq0') + '</div>', tombol: [
            { label: 'Ganti kartu (hilang)', kelas: 'bahaya', klik: function (l2) {
              P.konfirmasi('Ganti kartu ' + k.nama + '?', 'Kartu lama langsung tidak berlaku. Cetak kartu baru setelah ini.', 'Ganti', true).then(function (ya) {
                if (!ya) return; P.api('kartuGanti', { orang_id: x.orang_id }).then(function () { l2.tutup(); P.toast('Kartu baru dibuat. Cetak sekarang.'); }, P.galat);
              });
            } },
            { label: 'Cetak', kelas: 'utama', klik: function () { document.body.classList.add('cetak-kartu'); setTimeout(function () { window.print(); document.body.classList.remove('cetak-kartu'); }, 300); } }] });
          A.isiQrKartu([k], lb.root);
        }, P.galat);
      } },
      { label: 'Atur ulang HP absen', klik: function (l) {
        P.api('perangkatReset', { orang_id: x.orang_id }).then(function () { l.tutup(); P.toast('HP absen diatur ulang. HP berikutnya yang dipakai absen akan terdaftar.'); }, P.galat);
      } }
    ];
  });

  // ================= PENILAIAN =================
  // 1.49: SIKERJA — Hasil saya (relawan), Menilai (penilai), Validasi & pengesahan (Aslap/Admin) / Hasil (Kepala), Layanan PIC. Penilaian lama dilebur ke SIKERJA.
  function vPenilaian(main, sub) {
    var h = P.hak('PENILAIAN');
    if (h.cakupan === 'INSTANSI') { location.hash = '#/penerima/penerimaan'; return; }
    main.innerHTML = '<div class="kerangka"></div>';
    P.api('kinerja', { aksi: 'status' }).then(function (st) {
      var tabs = [];
      if (st.objek) tabs.push(['saya', 'Hasil saya']);
      if (st.penilai) tabs.push(['nilai', 'Menilai' + (st.tugas ? ' (' + st.tugas + ')' : '')]);
      if (st.lihat) tabs.push(['kelola', st.kelola ? 'Validasi & pengesahan' : 'Hasil penilaian']);
      if (h.cakupan === 'SEMUA') tabs.push(['layanan', 'Layanan oleh PIC']);
      if (!tabs.length) { main.innerHTML = P.kosong('Penilaian kinerja', 'Belum ada penilaian untuk akun Anda.'); return; }
      sub = sub === 'relawan' ? tabs[0][0] : sub;
      sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : tabs[0][0];
      main.innerHTML = A.kepalaHal('Penilaian kinerja', 'Bulanan dan rahasia: relawan hanya melihat hasilnya sendiri, tanpa identitas penilai.') + (tabs.length > 1 ? P.tabHtml(tabs, sub, 'penilaian') : '') + '<div id="wadah"></div>';
      P.pasangTab(main);
      var w = $('#wadah');
      if (sub === 'layanan') return nLayanan(w);
      if (sub === 'saya') return A.kinerjaSaya(w, st);
      if (sub === 'nilai') return A.kinerjaNilai(w, st);
      return A.kinerjaKelola(w, st);
    }, function (e) { P.gagalMuat(main, e, function () { vPenilaian(main, sub); }); });
  }
  // 1.49: formulir penilaian lama (4 aspek) dihapus — dilebur ke SIKERJA (m-kinerja.js). Data lama tetap tersimpan di tabel PENILAIAN_RELAWAN.
  function nLayanan(w) {
    var r0 = nLayanan.r || { dari: A.geser(A.tglLokal(), -30), sampai: A.tglLokal() };
    w.innerHTML = '<div class="baris">' + A.pilihTanggal('nl_d', r0.dari, 'Dari') + A.pilihTanggal('nl_s', r0.sampai, 'Sampai') + '<button class="btn utama" id="nl_ok" style="align-self:flex-end">Tampilkan</button></div><div id="nl_h"><div class="kerangka"></div></div>';
    $('#nl_ok').onclick = function () { nLayanan.r = { dari: $('#nl_d').value, sampai: $('#nl_s').value }; nLayanan(w); };
    P.api('indeksLayanan', r0).then(function (r) {
      $('#nl_h').innerHTML = '<div class="kartu" style="margin-bottom:12px"><span class="mute">Indeks layanan SPPG</span><div class="angka">' + (r.indeks == null ? '-' : r.indeks) + '</div><span class="kecil mute">Dari konfirmasi penerimaan PIC: ketepatan waktu 30, kondisi 30, rasa 25, kebersihan 15.</span></div>' +
        A.tabel(['Instansi', 'Kiriman', 'Tepat waktu', 'Kondisi baik', 'Rasa', 'Bersih', 'Sisa banyak', 'Kurang porsi', 'Ompreng hilang', 'Skor'], r.baris.map(function (x) {
          return [esc(x.nama), x.kiriman, x.tepatPersen + '%', x.baikPersen + '%', x.rasa == null ? '-' : x.rasa, x.kebersihan == null ? '-' : x.kebersihan, x.sisaBanyak, x.kurangPorsi, x.omprengHilang, '<b>' + x.skor + '</b>'];
        }), { kosong: 'Belum ada konfirmasi penerimaan dari PIC pada rentang ini.' });
    }, function (e) { P.gagalMuat($('#nl_h'), e, function () { nLayanan(w); }); });
  }

  // ---------- Beranda ----------
  P.BERANDA.push(function (b) {
    var h = '';
    if (b.shiftHariIni) {
      h += '<div class="kartu sorot b-shift" style="margin-bottom:14px"><div class="baris antara"><h2 style="margin:0">Shift Anda</h2><a class="btn utama" href="#/kehadiran/kartusaya">Tampilkan kartu absen</a></div>' +
        (b.liburHariIni ? '<p class="libur-hari">Hari ini libur: <b>' + esc(b.liburHariIni) + '</b></p>' : '') +
        (b.shiftHariIni.length ? b.shiftHariIni.map(function (j) { return '<div class="baris antara" style="margin-top:8px"><span>' + A.namaHari(j.tanggal) + ' · ' + esc(j.shift || '') + ' ' + jam(j.mulai) + '–' + jam(j.selesai) + '</span>' + A.lencanaHadir(j.status) + '</div>'; }).join('') : (b.liburHariIni ? '' : '<p class="mute">Tidak ada shift hari ini dan besok.</p>')) + '</div>';
    }
    if (b.hadirHariIni && Object.keys(b.hadirHariIni).length) {
      var R = b.hadirHariIni;
      h += '<a class="kartu b-hadir" href="#/kehadiran/papan" style="display:block;text-decoration:none;color:inherit;margin-bottom:14px"><h2 style="margin-top:0">Kehadiran hari ini</h2><div class="angka4">' +
        [['Hadir', (R.HADIR || 0) + (R.TERLAMBAT || 0) + (R.SEDANG_BEKERJA || 0)], ['Terlambat', R.TERLAMBAT || 0], ['Belum absen', R.BELUM_ABSEN || 0], ['Alfa', R.ALFA || 0]].map(function (x) {
          return '<div><div class="angka" style="font-size:24px">' + x[1] + '</div><span class="kecil mute">' + x[0] + '</span></div>';
        }).join('') + '</div></a>';
    }
    if (P.S.sesi && P.S.sesi.petugas && !b.shiftHariIni) h += '<a class="kartu sorot b-pindai" href="#/kehadiran/pindai" style="display:block;text-decoration:none;color:inherit;margin-bottom:14px"><b>Buka layar pindai absen</b><p class="kecil mute" style="margin:4px 0 0">Pindai QR relawan saat masuk dan pulang.</p></a>';
    return h;
  });

  P.RUTE.jadwal = vJadwal;
  P.RUTE.kehadiran = vKehadiran;
  P.RUTE.penilaian = vPenilaian;
})(window.Portal);
