/* Portal SPPG — Jadwal, Kehadiran (QR dipindai petugas), Upah & Insentif, Penilaian. */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  var STATUS_JADWAL = [['TERJADWAL', 'Terjadwal'], ['LIBUR_GILIRAN', 'Libur giliran'], ['IZIN', 'Izin'], ['SAKIT', 'Sakit'], ['CUTI', 'Cuti'], ['BATAL', 'Batal']];
  function jam(s) { return s ? String(s).slice(11, 16) : ''; }
  function sesi() { return P.S.sesi || {}; }

  // ================= JADWAL =================
  var mingguJadwal = null;
  function vJadwal(main, sub) {
    var h = P.hak('JADWAL');
    if (h.cakupan === 'DIRI') return vShiftSaya(main);
    var tabs = [['minggu', 'Jadwal minggu'], ['buat', 'Buat jadwal'], ['libur', 'Libur giliran'], ['hari', 'Hari operasional'], ['periode', 'Periode']];
    if (!P.bolehUbah('JADWAL')) tabs = tabs.slice(0, 1);
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : 'minggu';
    main.innerHTML = P.tabHtml(tabs, sub, 'jadwal') + '<div id="wadah"></div>';
    P.pasangTab(main);
    var w = $('#wadah');
    if (sub === 'periode') return P.vGenerik(w, 'PERIODE', 'Periode untuk rekap upah dan penilaian (mis. per bulan).');
    ({ minggu: jMinggu, buat: jBuat, libur: jLibur, hari: jHari })[sub](w);
  }

  function jMinggu(w) {
    mingguJadwal = mingguJadwal || A.senin(A.tglLokal());
    var dari = mingguJadwal, sampai = A.geser(dari, 6), fDiv = jMinggu.div || '';
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('jadwalDaftar', { dari: dari, sampai: sampai, divisi_id: fDiv }).then(function (r) {
      var hari = r.hari;
      w.innerHTML = '<div class="kepala-hal"><div class="baris" style="gap:6px"><button class="btn kecil" id="jm_k">‹</button><b>' + P.tglIndo(dari) + ' – ' + P.tglIndo(sampai) + '</b><button class="btn kecil" id="jm_n">›</button></div>' +
        '<div class="baris">' + A.pilihSelect('jm_div', 'Divisi', r.divisi, fDiv, 'Semua divisi') + (r.bolehUbah ? '<button class="btn" id="jm_t" style="align-self:flex-end">' + P.ikon('tambah') + ' Tambah</button>' : '') + '</div></div>' +
        (r.baris.length ? '' : P.kosong('Jadwal minggu ini belum dibuat', 'Buka tab Buat jadwal untuk membuatnya otomatis dari shift divisi.')) +
        hari.map(function (h) {
          var b = r.baris.filter(function (x) { return x.tanggal === h.tanggal; });
          if (!b.length && h.buka) return '';
          var masuk = b.filter(function (x) { return x.status === 'TERJADWAL'; }).length;
          return '<details class="kartu" ' + (h.tanggal === A.tglLokal() ? 'open' : '') + '><summary><b>' + A.namaHari(h.tanggal) + ', ' + P.tglIndo(h.tanggal) + '</b> ' +
            (h.buka ? '<span class="kecil mute">' + masuk + ' masuk · ' + (b.length - masuk) + ' tidak</span>' : A.lencana('Libur' + (h.keterangan ? ': ' + h.keterangan : ''))) + '</summary>' +
            '<div class="daftar">' + b.map(function (x) {
              return '<button class="item" data-j="' + esc(x.id) + '"><span class="t"><b>' + esc(x.nama) + '</b><span>' + esc(x.divisi) + ' · ' + esc(x.shift) + ' ' + jam(x.mulai) + '–' + jam(x.selesai) + (x.catatan ? ' · ' + esc(x.catatan) : '') + '</span></span>' + A.lencanaHadir(x.status) + '</button>';
            }).join('') + '</div></details>';
        }).join('');
      $('#jm_k').onclick = function () { mingguJadwal = A.geser(mingguJadwal, -7); jMinggu(w); };
      $('#jm_n').onclick = function () { mingguJadwal = A.geser(mingguJadwal, 7); jMinggu(w); };
      $('#jm_div').onchange = function () { jMinggu.div = this.value; jMinggu(w); };
      if (r.bolehUbah) {
        $$('[data-j]', w).forEach(function (el) { el.onclick = function () { ubahJadwal(r, r.baris.filter(function (x) { return x.id === el.dataset.j; })[0], function () { jMinggu(w); }); }; });
        $('#jm_t').onclick = function () { ubahJadwal(r, null, function () { jMinggu(w); }); };
      }
    }, function (e) { P.gagalMuat(w, e, function () { jMinggu(w); }); });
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
    var s = A.senin(A.geser(A.tglLokal(), 3));
    w.innerHTML = '<div class="kartu">' + A.kepalaHal('Buat jadwal otomatis', 'Dibuat dari shift tiap relawan (atau shift divisinya) pada hari operasional. Yang sudah ada tidak digandakan; jadwal yang diubah manual tetap.') +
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
      var pertama = (new Date(bln + 'T12:00:00').getDay() || 7) - 1;
      w.innerHTML = '<div class="kepala-hal"><div class="baris" style="gap:6px"><button class="btn kecil" id="jh_k">‹</button><b>' + P.tglIndo(bln).replace(/^1 /, '') + '</b><button class="btn kecil" id="jh_n">›</button></div></div>' +
        '<p class="kecil mute">Ketuk tanggal untuk menjadikan libur (mis. tanggal merah, libur sekolah) atau operasional. Jadwal di hari libur otomatis dibatalkan.</p>' +
        '<div class="kalender">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (x) { return '<b>' + x + '</b>'; }).join('') + new Array(pertama + 1).join('<span></span>') +
        r.hari.map(function (h) { return '<button data-t="' + h.tanggal + '" class="' + (h.buka ? 'buka' : 'libur') + (h.diatur ? ' diatur' : '') + '" title="' + esc(h.keterangan) + '">' + Number(h.tanggal.slice(8)) + (h.keterangan ? '<i>' + esc(h.keterangan.slice(0, 10)) + '</i>' : '') + '</button>'; }).join('') + '</div>';
      $('#jh_k').onclick = function () { jHari.b = A.geser(bln, -1).slice(0, 8) + '01'; jHari(w); };
      $('#jh_n').onclick = function () { jHari.b = A.geser(bln, 32).slice(0, 8) + '01'; jHari(w); };
      $$('[data-t]', w).forEach(function (b) { b.onclick = function () {
        var h = r.hari.filter(function (x) { return x.tanggal === b.dataset.t; })[0];
        P.lembar({ judul: A.namaHari(h.tanggal) + ', ' + P.tglIndo(h.tanggal), isi: A.pilihSelect('ho_s', 'Status', [['OPERASIONAL', 'Operasional (masak)'], ['LIBUR', 'Libur'], ['BAWAAN', 'Ikuti hari kerja bawaan']], h.diatur ? (h.buka ? 'OPERASIONAL' : 'LIBUR') : 'BAWAAN') +
          '<label class="f"><span>Keterangan</span><input id="ho_k" value="' + esc(h.keterangan) + '" placeholder="mis. Libur Natal"></label>' + A.pilihTanggal('ho_sd', h.tanggal, 'Sampai tanggal'),
          tombol: [{ label: 'Simpan', kelas: 'utama', klik: function (l, bt) { P.sibuk(bt, true); P.api('hariOperasionalSimpan', { dari: h.tanggal, sampai: $('#ho_sd', l.root).value, status: $('#ho_s', l.root).value, keterangan: $('#ho_k', l.root).value }).then(function () { l.tutup(); jHari(w); }, function (e) { P.sibuk(bt, false); P.galat(e); }); } }] });
      }; });
    }, function (e) { P.gagalMuat(w, e, function () { jHari(w); }); });
  }

  function vShiftSaya(main) {
    main.innerHTML = '<div class="kerangka"></div>';
    P.api('shiftSaya').then(function (r) {
      main.innerHTML = A.kepalaHal('Jadwal saya', '14 hari ke depan.', '<a class="btn" href="#/kehadiran/pengajuan">Ajukan izin / tukar</a>') +
        '<div class="daftar">' + (r.jadwal.length ? r.jadwal.map(function (j) {
          return '<div class="item"><span class="t"><b>' + A.namaHari(j.tanggal) + ', ' + P.tglIndo(j.tanggal) + '</b><span>' + esc(j.shift || '') + ' ' + jam(j.mulai) + '–' + jam(j.selesai) + (j.masuk ? ' · masuk ' + j.masuk : '') + (j.pulang ? ' · pulang ' + j.pulang : '') + '</span></span>' + A.lencanaHadir(j.status) + '</div>';
        }).join('') : P.kosong('Belum ada jadwal', 'Jadwal dibuat oleh Koordinator.')) + '</div>';
    }, function (e) { P.gagalMuat(main, e, function () { vShiftSaya(main); }); });
  }

  // ================= KEHADIRAN =================
  function vKehadiran(main, sub) {
    var s = sesi(), h = P.hak('KEHADIRAN'), kelola = h.cakupan !== 'DIRI' && P.bolehUbah('KEHADIRAN');
    var tabs = [];
    if (s.relawan) tabs.push(['kartusaya', 'Kartu absen'], ['saya', 'Jadwal & izin']);
    if (sub === 'qr') sub = 'kartusaya';
    if (s.petugas) tabs.push(['pindai', 'Pindai']);
    if (h.cakupan !== 'DIRI') tabs.push(['papan', 'Papan hari ini']);
    if (kelola) tabs.push(['pengajuan', 'Pengajuan']);
    if (h.cakupan !== 'DIRI') tabs.push(['rekap', 'Rekap']);
    if (kelola && h.cakupan === 'SEMUA') tabs.push(['kartu', 'Kartu QR']);
    if (s.relawan && !tabs.some(function (t) { return t[0] === 'pengajuan'; })) tabs.push(['pengajuan', 'Ajukan']);
    if (!tabs.length) tabs.push(['papan', 'Papan']);
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : tabs[0][0];
    berhentiKamera(); berhentiQr();
    main.innerHTML = P.tabHtml(tabs, sub, 'kehadiran') + '<div id="wadah"></div>';
    P.pasangTab(main);
    var w = $('#wadah');
    ({ kartusaya: kKartuSaya, qr: kQr, saya: vShiftSayaW, pindai: kPindai, papan: kPapan, pengajuan: kelola ? kPengajuan : kAjukan, rekap: kRekap, kartu: kKartu })[sub](w);
  }
  function vShiftSayaW(w) { vShiftSaya(w); }

  // ---------- QR saya (relawan) ----------
  var tQr = null;
  function berhentiQr() { if (tQr) { clearTimeout(tQr); tQr = null; } }
  function kQr(w) {
    w.innerHTML = '<div class="qr-saya kartu"><p class="mute" style="margin:0">Tunjukkan ke petugas absen</p><div id="qr_g" class="qr-kotak"><div class="kerangka" style="height:240px"></div></div>' +
      '<b id="qr_n" style="font-size:18px"></b><div class="batang tipis"><i id="qr_b"></i></div><p class="kecil mute" id="qr_s">Kode berganti otomatis, tangkapan layar tidak berlaku.</p></div>' +
      '<div class="kartu" style="margin-top:14px"><b>Tidak ada petugas?</b><p class="kecil mute">Absen lewat aplikasi: harus berada di dapur (lokasi HP aktif) dan swafoto.</p><button class="btn penuh" id="qr_hp">' + P.ikon('lokasi') + ' Absen lewat aplikasi</button></div>' +
      '<div id="qr_jd"></div>';
    $('#qr_hp').onclick = absenHp;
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
    w.innerHTML = '<div class="kerangka" style="height:220px"></div>';
    P.api('kartuData', { saya: true }).then(function (r) {
      var k = r.kartu[0];
      if (!k) { w.innerHTML = P.kosong('Kartu belum tersedia', 'Hubungi Admin.'); return; }
      w.innerHTML = '<p class="mute kecil" style="text-align:center">Tunjukkan kartu cetak Anda ke petugas absen. Lupa membawa kartu? Tunjukkan kartu di layar ini — QR-nya sama.</p>' +
        '<div class="kartu-tunggal">' + A.kartuHtml(k, r.sppg, 'kq0') + '</div>' +
        '<p class="kecil mute" style="text-align:center">Naikkan kecerahan layar supaya mudah dipindai. Kartu hilang? Minta Admin mengganti kartu; kartu lama otomatis tidak berlaku.</p>' +
        '<div class="kartu" style="margin-top:14px"><b>Tidak ada petugas?</b><p class="kecil mute">Absen lewat aplikasi: harus berada di dapur (lokasi HP aktif) dan swafoto.</p><button class="btn penuh" id="qr_hp">' + P.ikon('lokasi') + ' Absen lewat aplikasi</button></div><div id="qr_jd"></div>';
      A.isiQrKartu([k], w);
      $('#qr_hp').onclick = absenHp;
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
    w.innerHTML = '<div class="pindai"><div id="pd_kamera" class="kamera"></div><div id="pd_h" class="hasil-pindai"><p class="mute">Arahkan kamera ke QR kartu relawan.</p></div>' +
      '<div class="baris antara" style="margin-top:10px"><div class="baris"><button class="btn" id="pd_ganti">Ganti kamera</button><button class="btn" id="pd_manual">Ketik kode</button></div><span class="kecil mute" id="pd_n">0 dipindai</span></div>' +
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
          h.className = 'hasil-pindai tanya'; h.innerHTML = '<b>' + esc(r.nama || '') + '</b><p>' + esc(r.pesan) + '</p><div class="baris"><button class="btn" id="pd_tidak">Batal</button><button class="btn utama" id="pd_ya">Ya, pulang</button></div>';
          $('#pd_ya').onclick = function () { terbaca(kode, true); };
          $('#pd_tidak').onclick = function () { h.className = 'hasil-pindai'; h.innerHTML = '<p class="mute">Dibatalkan.</p>'; };
          return;
        }
        h.className = 'hasil-pindai ok ' + (r.jenis === 'MASUK' ? 'masuk' : 'pulang');
        h.innerHTML = (r.foto ? '<img class="foto-pindai" src="' + esc(r.foto) + '" alt="Foto ' + esc(r.nama) + '">' : '') + '<div class="jam">' + esc(r.waktu) + '</div><b>' + esc(r.nama) + '</b><span class="kecil">' + esc(r.divisi || '') + '</span><p>' + esc(r.pesan) + '</p>';
        bunyi(true);
        catatLog(r.nama, r.pesan, r.ganda ? 'Sudah' : r.jenis === 'MASUK' ? 'Masuk' : 'Pulang', r.jenis === 'MASUK' ? 'hijau' : 'biru');
      }, function (e) {
        sibukPindai = false;
        if (e.kode === 'JARINGAN' && /^SPPG:ORG-\d+:(K\d+:)?[0-9a-f]{8}$/.test(kode)) {
          var a = antrean(); a.push({ kode: kode, waktu: waktu }); simpanAntrean(a);
          bunyi(true);
          h.className = 'hasil-pindai tanya'; h.innerHTML = '<div class="jam">' + esc(waktu.slice(11)) + '</div><b>Tersimpan di HP</b><p>Tidak ada sinyal. Absen dikirim otomatis saat internet kembali.</p>';
          catatLog('Kartu ' + kode.split(':')[1], 'menunggu sinyal · ' + waktu.slice(11), 'Tertunda', 'kuning');
          tampilAntrean(); return;
        }
        bunyi(false);
        h.className = 'hasil-pindai gagal'; h.innerHTML = '<b>Ditolak</b><p>' + esc(e.pesan) + '</p>';
      });
    }
    $('#pd_ganti').onclick = function () { kameraDepan = !kameraDepan; mulaiKamera(); };
    $('#pd_manual').onclick = function () {
      P.lembar({ judul: 'Ketik kode', isi: '<label class="f"><span>Kode di bawah QR kartu</span><input id="pm_k" autocapitalize="off" placeholder="SPPG:ORG-…"></label>', tombol: [{ label: 'Periksa', kelas: 'utama', klik: function (l) { var k = $('#pm_k', l.root).value.trim(); l.tutup(); if (k) terbaca(k); } }] });
    };
    tampilAntrean(); kirimAntrean(function (n) { if (n) P.toast(n + ' absen tertunda terkirim.'); tampilAntrean(); });
    mulaiKamera();
  }
  var ctxAudio = null;
  function bunyi(ok) {
    try { if (navigator.vibrate) navigator.vibrate(ok ? 80 : [60, 60, 60]); } catch (e) {}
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
    w.innerHTML = '<div class="baris">' + A.pilihTanggal('kp_t', t) + '<button class="btn" id="kp_r" style="align-self:flex-end">Muat ulang</button></div><div id="kp_h"><div class="kerangka"></div></div>';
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
  function koreksi(x, segar) {
    P.lembar({ judul: 'Koreksi kehadiran', isi: '<p><b>' + esc(x.nama) + '</b><br><span class="kecil mute">' + P.tglIndo(x.tanggal) + ' · ' + jam(x.mulai) + '–' + jam(x.selesai) + ' · sekarang: ' + esc((A.STATUS_HADIR[x.statusAkhir] || [x.statusAkhir])[0]) + '</span></p>' +
      A.pilihSelect('ko_s', 'Status yang benar', [['HADIR', 'Hadir'], ['TERLAMBAT', 'Terlambat'], ['ALFA', 'Alfa'], ['IZIN', 'Izin'], ['SAKIT', 'Sakit'], ['CUTI', 'Cuti']], 'HADIR') +
      '<div class="baris"><label class="f" style="flex:1"><span>Jam masuk</span><input type="time" id="ko_m" value="' + esc(x.masukJam || jam(x.mulai)) + '"></label><label class="f" style="flex:1"><span>Jam pulang</span><input type="time" id="ko_p" value="' + esc(x.pulangJam || jam(x.selesai)) + '"></label></div>' +
      '<label class="f"><span class="wajib">Alasan</span><textarea id="ko_a" placeholder="mis. HP mati, sudah dikonfirmasi Koordinator"></textarea></label>',
      tombol: [x.dikoreksi ? { label: 'Batalkan koreksi', klik: function (l, b) { P.sibuk(b, true); P.api('koreksiBatal', { jadwal_id: x.id }).then(function () { l.tutup(); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); }); } } : null,
        { label: 'Simpan koreksi', kelas: 'utama', klik: function (l, b) {
          P.sibuk(b, true);
          P.api('koreksiSimpan', { jadwal_id: x.id, status: $('#ko_s', l.root).value, jam_masuk: $('#ko_m', l.root).value, jam_pulang: $('#ko_p', l.root).value, alasan: $('#ko_a', l.root).value })
            .then(function () { l.tutup(); P.toast('Koreksi tersimpan dan tercatat di audit.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
        } }].filter(Boolean) });
  }

  // ---------- Pengajuan ----------
  var JENIS_AJU = [['IZIN', 'Izin'], ['SAKIT', 'Sakit'], ['CUTI', 'Cuti'], ['TUKAR', 'Tukar shift']];
  function kAjukan(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('shiftSaya').then(function (r) {
      var t = A.geser(A.tglLokal(), 1);
      w.innerHTML = '<div class="kartu"><h2 style="margin-top:0">Ajukan izin, sakit, cuti, atau tukar shift</h2>' + A.pilihSelect('aj_j', 'Jenis', JENIS_AJU, 'IZIN') +
        '<div class="baris">' + A.pilihTanggal('aj_d', t, 'Dari') + A.pilihTanggal('aj_s', t, 'Sampai') + '</div><div id="aj_r" hidden>' + A.pilihSelect('aj_rk', 'Rekan pengganti', r.rekan, '', 'Pilih rekan satu divisi') + '</div>' +
        '<label class="f"><span class="wajib">Alasan</span><textarea id="aj_a"></textarea></label><label class="f"><span>Bukti (mis. surat dokter)</span><input type="file" id="aj_f" accept="image/*"></label>' +
        '<button class="btn utama penuh" id="aj_k">Kirim</button></div>' +
        '<h3>Pengajuan saya</h3><div class="daftar">' + (r.pengajuan.length ? r.pengajuan.map(function (p) {
          return '<div class="item"><span class="t"><b>' + esc((JENIS_AJU.filter(function (x) { return x[0] === p.jenis; })[0] || [0, p.jenis])[1]) + ' · ' + P.tglIndo(p.dari) + (p.sampai !== p.dari ? ' – ' + P.tglIndo(p.sampai) : '') + '</b><span>' + esc(p.alasan) + (p.catatan ? ' · ' + esc(p.catatan) : '') + '</span></span>' +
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
      w.innerHTML = A.kepalaHal('Pengajuan izin & tukar shift', 'Disetujui → jadwal hari itu otomatis berubah.', '<label class="centang-kecil"><input type="checkbox" id="pj_s"' + (kPengajuan.semua ? ' checked' : '') + '> tampilkan semua</label>') +
        (sesi().relawan ? '<p><a class="tautan" href="#/kehadiran/pengajuan" id="pj_saya">Ajukan untuk diri sendiri</a></p>' : '') +
        '<div class="daftar">' + (b.length ? b.map(function (p) {
          return '<div class="kartu"><div class="baris antara"><b>' + esc(p.nama) + '</b>' + A.lencana((JENIS_AJU.filter(function (x) { return x[0] === p.jenis; })[0] || [0, p.jenis])[1], 'biru') + '</div>' +
            '<p class="kecil" style="margin:6px 0">' + P.tglIndo(p.dari) + (p.sampai !== p.dari ? ' – ' + P.tglIndo(p.sampai) : '') + (p.rekan ? ' · diganti ' + esc(p.rekan) : '') + '<br>' + esc(p.alasan) + '</p>' +
            (p.berkas_id ? '<button class="tautan kecil" data-bk="' + esc(p.berkas_id) + '">Lihat bukti</button>' : '') +
            (p.status === 'MENUNGGU' ? '<div class="baris"><button class="btn kecil" data-t="' + esc(p.id) + '">Tolak</button><button class="btn kecil utama" data-s="' + esc(p.id) + '">Setujui</button></div>' : A.lencana(p.status)) + '</div>';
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
  function kRekap(w) {
    var r0 = kRekap.r || { dari: A.tglLokal().slice(0, 8) + '01', sampai: A.tglLokal() };
    w.innerHTML = '<div class="baris">' + A.pilihTanggal('kr_d', r0.dari, 'Dari') + A.pilihTanggal('kr_s', r0.sampai, 'Sampai') + '<button class="btn utama" id="kr_ok" style="align-self:flex-end">Tampilkan</button></div><div id="kr_h"><div class="kerangka"></div></div>';
    $('#kr_ok').onclick = function () { kRekap.r = { dari: $('#kr_d').value, sampai: $('#kr_s').value }; kRekap(w); };
    P.api('rekapKehadiran', r0).then(function (b) {
      var K = ['HADIR', 'TERLAMBAT', 'ALFA', 'IZIN', 'SAKIT', 'CUTI', 'LIBUR_GILIRAN', 'LUPA_PULANG'];
      $('#kr_h').innerHTML = '<div class="baris" style="justify-content:flex-end;margin-bottom:8px"><button class="btn" id="kr_x">Unduh Excel</button></div>' +
        A.tabel(['Nama', 'Divisi', 'Jadwal', 'Hadir', 'Telat', 'Alfa', 'Izin/Sakit/Cuti', 'Libur', 'Lupa pulang', '%'], b.map(function (x) {
          return [esc(x.nama), esc(x.divisi), x.jadwal, x.HADIR, x.TERLAMBAT, x.ALFA ? '<b class="merah-teks">' + x.ALFA + '</b>' : 0, x.IZIN + x.SAKIT + x.CUTI, x.LIBUR_GILIRAN, x.LUPA_PULANG, '<b>' + x.persen + '%</b>'];
        }), { kosong: 'Tidak ada jadwal pada rentang ini.' });
      $('#kr_x').onclick = function () { A.tulisExcel('Rekap kehadiran ' + r0.dari + ' sd ' + r0.sampai + '.xlsx', [{ nama: 'Rekap', kepala: ['Nama', 'Divisi', 'Jadwal'].concat(K, ['Persen hadir']), baris: b.map(function (x) { return [x.nama, x.divisi, x.jadwal].concat(K.map(function (k) { return x[k]; }), [x.persen]); }) }]).catch(P.galat); };
    }, function (e) { P.gagalMuat($('#kr_h'), e, function () { kRekap(w); }); });
  }

  // ---------- Kartu QR (cetak) ----------
  function kKartu(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('kartuData', {}).then(function (r) {
      var fDiv = '', q = '', pilih = {};
      w.innerHTML = A.kepalaHal('Kartu absen relawan', 'Ukuran kartu KTP (85,6 × 54 mm). Cetak, gunting, laminasi. QR kartu tetap; bila hilang, ganti kartu dari Orang › Relawan › Rincian.',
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
      { label: 'Kartu absen', klik: function (l) {
        l.tutup();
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

  // ================= UPAH =================
  function vUpah(main, sub) {
    var h = P.hak('UPAH');
    if (h.cakupan === 'DIRI') { main.innerHTML = '<div id="wadah"></div>'; return uRekap($('#wadah'), true); }
    var tabs = [['rekap', 'Rekap & slip'], ['tarif', 'Tarif jabatan'], ['pita', 'Pita jumlah PM'], ['insentif', 'Insentif PIC'], ['periode', 'Periode']];
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : 'rekap';
    main.innerHTML = P.tabHtml(tabs, sub, 'upah') + '<div id="wadah"></div>';
    P.pasangTab(main);
    var w = $('#wadah');
    if (sub === 'tarif') return P.vGenerik(w, 'TARIF', 'Tarif per hari hadir untuk tiap jabatan. Tarif baru berlaku mulai tanggalnya; tarif lama tetap dipakai untuk hari sebelumnya.');
    if (sub === 'pita') return P.vGenerik(w, 'PITA_PM', 'Persen tarif menurut jumlah penerima manfaat (PM) hari itu, mis. ≤1.000 PM = 80%. Kosongkan bila tarif tidak mengikuti PM.');
    if (sub === 'insentif') return P.vGenerik(w, 'TARIF_INSENTIF', 'Insentif PIC per hari penerimaan yang dikonfirmasi, menurut jenis instansi dan jumlah penerima.');
    if (sub === 'periode') return P.vGenerik(w, 'PERIODE', 'Periode rekap (mis. per bulan). Dikunci Akuntan lalu disetujui Kepala.');
    uRekap(w, false);
  }
  var STATUS_PER = { TERBUKA: ['Terbuka', 'biru'], DIKUNCI: ['Dikunci', 'kuning'], DISETUJUI: ['Disetujui', 'hijau'] };
  function uRekap(w, diri) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('daftar', { entitas: 'PERIODE' }).then(function (pr) {
      var per = pr.baris.slice().sort(function (a, b) { return a.mulai < b.mulai ? 1 : -1; });
      if (!per.length) { w.innerHTML = P.kosong('Belum ada periode', diri ? 'Slip tampil setelah periode dibuat.' : 'Buat periode dulu, mis. Desember 2026.', diri ? '' : '<button class="btn utama" id="ur_np">Buat periode</button>'); var np = $('#ur_np'); if (np) np.onclick = function () { A.tombolTambahPeriode(function (id) { uRekap.p = id; uRekap(w, diri); }); }; return; }
      var pid = uRekap.p && per.some(function (x) { return x.id === uRekap.p; }) ? uRekap.p : per[0].id;
      w.innerHTML = '<div class="baris">' + A.pilihSelect('ur_p', 'Periode', per.map(function (x) { return { id: x.id, nama: x.nama + ' (' + (STATUS_PER[x.status] || [x.status])[0] + ')' }; }), pid) + (diri ? '' : '<button class="btn" id="ur_np" style="align-self:flex-end">' + P.ikon('tambah') + ' Periode</button>') + '</div><div id="ur_h"><div class="kerangka"></div></div>';
      $('#ur_p').onchange = function () { uRekap.p = this.value; uRekap(w, diri); };
      var np2 = $('#ur_np'); if (np2) np2.onclick = function () { A.tombolTambahPeriode(function (id) { uRekap.p = id; uRekap(w, diri); }); };
      P.api('upahRekap', { periode_id: pid }).then(function (r) { gambarRekap($('#ur_h'), r, diri, function () { uRekap(w, diri); }); }, function (e) { P.gagalMuat($('#ur_h'), e, function () { uRekap(w, diri); }); });
    }, function (e) { P.gagalMuat(w, e, function () { uRekap(w, diri); }); });
  }
  function gambarRekap(h, r, diri, segar) {
    var p = r.periode, st = STATUS_PER[p.status] || [p.status, ''];
    var tombol = '';
    if (r.bolehKunci && p.status === 'TERBUKA') tombol += '<button class="btn utama" data-a="KUNCI">Kunci rekap</button>';
    if (r.bolehSetuju && p.status === 'DIKUNCI') tombol += '<button class="btn utama" data-a="SETUJU">Setujui</button>';
    if (P.S.sesi.admin && p.status === 'DIKUNCI') tombol += '<button class="btn" data-a="BUKA">Buka kembali</button>';
    if (!diri && p.status !== 'TERBUKA' && P.bolehUbah('DOKUMEN')) tombol += '<button class="btn" id="ur_sah">Lembar pengesahan</button>';
    var rel = r.baris.filter(function (x) { return x.jenis === 'RELAWAN'; }), pic = r.baris.filter(function (x) { return x.jenis === 'PIC'; });
    h.innerHTML = '<div class="kartu"><div class="baris antara"><div><b>' + esc(p.nama) + '</b> ' + A.lencana(st[0], st[1]) + '<div class="kecil mute">' + P.tglIndo(p.mulai) + ' – ' + P.tglIndo(p.selesai) +
      (p.status === 'TERBUKA' ? ' · angka masih bisa berubah sampai dikunci' : ' · angka terkunci') + '</div></div><div class="angka" style="font-size:22px">' + A.rp(r.total) + '</div></div>' +
      '<div class="baris" style="justify-content:flex-end;margin-top:8px">' + tombol + (diri ? '' : '<button class="btn" id="ur_x">Unduh Excel</button>') + '</div></div>' +
      (rel.length ? '<h3>Relawan</h3>' + A.tabel(['Nama', 'Hari dibayar', 'Total', ''], rel.map(function (x, i) {
        return [esc(x.nama) + (x.tanpaTarif ? ' ' + A.lencana('tarif belum ada', 'merah') : ''), x.hari, '<b>' + A.rp(x.total) + '</b>', '<button class="tautan" data-r="' + i + '">Slip</button>'];
      })) : '') +
      (pic.length ? '<h3>Insentif PIC</h3>' + A.tabel(['Nama', 'Instansi', 'Hari', 'Total', ''], pic.map(function (x, i) { return [esc(x.nama), esc(x.instansi || ''), x.hari, '<b>' + A.rp(x.total) + '</b>', '<button class="tautan" data-pc="' + i + '">Slip</button>']; })) : '') +
      (r.baris.length ? '' : P.kosong('Belum ada data', 'Kehadiran dan penerimaan pada periode ini akan muncul di sini.'));
    $$('[data-a]', h).forEach(function (b) { b.onclick = function () {
      var aksi = b.dataset.a, pesan = { KUNCI: 'Angka dibekukan dan dikirim ke Kepala SPPG untuk disetujui. Perubahan kehadiran setelah ini tidak mengubah rekap.', SETUJU: 'Rekap disetujui dan menjadi final.', BUKA: 'Rekap dibuka lagi dan dihitung ulang dari data terbaru.' }[aksi];
      P.konfirmasi({ KUNCI: 'Kunci rekap?', SETUJU: 'Setujui rekap?', BUKA: 'Buka kembali?' }[aksi], pesan, 'Ya').then(function (ya) {
        if (!ya) return; P.sibuk(b, true);
        P.api('upahStatus', { periode_id: p.id, aksi: aksi }).then(function () { P.toast('Status periode diperbarui.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
      });
    }; });
    $$('[data-r]', h).forEach(function (b) { b.onclick = function () { slip(p, rel[Number(b.dataset.r)]); }; });
    var sah = $('#ur_sah', h); if (sah) sah.onclick = function () {
      var tr = rel.reduce(function (s2, x) { return s2 + x.total; }, 0), tp = pic.reduce(function (s2, x) { return s2 + x.total; }, 0);
      P.sibuk(sah, true);
      P.api('dokumenBuat', { jenis: 'PENGESAHAN_UPAH', tanggal: A.tglLokal(), perihal: 'Pengesahan ' + p.nama, data: { periode: p.nama, periode_tanggal: P.tglIndo(p.mulai) + ' – ' + P.tglIndo(p.selesai),
        jumlah_relawan: rel.length, total_relawan: A.rp(tr), jumlah_pic: pic.length, total_pic: A.rp(tp), total: A.rp(r.total) } })
        .then(function () { P.sibuk(sah, false); P.toast('Lembar pengesahan dibuat. Ditandatangani Akuntan, Pengawas Keuangan, dan Kepala SPPG di Dokumen.'); location.hash = '#/dokumen/semua'; }, function (e) { P.sibuk(sah, false); P.galat(e); });
    };
    $$('[data-pc]', h).forEach(function (b) { b.onclick = function () { slip(p, pic[Number(b.dataset.pc)]); }; });
    var x = $('#ur_x'); if (x) x.onclick = function () {
      A.tulisExcel('Rekap upah ' + p.nama + '.xlsx', [
        { nama: 'Ringkas', kepala: ['Jenis', 'Nama', 'Instansi', 'Hari', 'Total'], baris: r.baris.map(function (y) { return [y.jenis, y.nama, y.instansi || '', y.hari, y.total]; }) },
        { nama: 'Rincian', kepala: ['Jenis', 'Nama', 'Tanggal', 'Tarif/Penerima', 'Persen', 'Nilai'], baris: [].concat.apply([], r.baris.map(function (y) { return (y.rincian || []).map(function (z) { return [y.jenis, y.nama, z.tanggal, z.tarif !== undefined ? z.tarif : z.penerima, z.persen !== undefined ? z.persen : '', z.nilai]; }); })) }
      ]).catch(P.galat);
    };
  }
  function slip(p, x) {
    var ring = x.ringkas ? '<div class="kecil mute">Jadwal ' + x.ringkas.jadwal + ' · hadir ' + x.ringkas.hadir + ' · terlambat ' + x.ringkas.terlambat + ' · alfa ' + x.ringkas.alfa + ' · izin/sakit/cuti ' + x.ringkas.izin + ' · libur ' + x.ringkas.libur + '</div>' : '';
    P.lembar({ judul: 'Slip ' + x.nama, isi: '<div class="slip"><b>' + esc(P.S.sesi.sppg.nama) + '</b><div class="kecil mute">' + esc(p.nama) + ' · ' + P.tglIndo(p.mulai) + ' – ' + P.tglIndo(p.selesai) + '</div>' +
      '<h3 style="margin:10px 0 4px">' + esc(x.nama) + (x.instansi ? ' · PIC ' + esc(x.instansi) : '') + '</h3>' + ring +
      A.tabel(x.jenis === 'PIC' ? ['Tanggal', 'Penerima', 'Insentif'] : ['Tanggal', 'Tarif', '%', 'Nilai'], (x.rincian || []).map(function (z) { return x.jenis === 'PIC' ? [P.tglIndo(z.tanggal), z.penerima, A.rp(z.nilai)] : [P.tglIndo(z.tanggal), A.rp(z.tarif), z.persen + '%', A.rp(z.nilai)]; }), { rapat: 1 }) +
      '<div class="baris antara" style="margin-top:10px"><b>Total</b><b style="font-size:20px">' + A.rp(x.total) + '</b></div>' + (p.status !== 'DISETUJUI' ? '<p class="kecil mute">Status: ' + esc((STATUS_PER[p.status] || [p.status])[0]) + ' — belum final.</p>' : '') + '</div>',
      tombol: [{ label: 'Cetak', klik: function () { window.print(); } }, { label: 'Tutup', kelas: 'utama', klik: function (l) { l.tutup(); } }] });
  }

  // ================= PENILAIAN =================
  function vPenilaian(main, sub) {
    var h = P.hak('PENILAIAN');
    if (h.cakupan === 'INSTANSI') { location.hash = '#/penerima/penerimaan'; return; }
    var tabs = [['relawan', 'Kinerja relawan']];
    if (h.cakupan === 'SEMUA') tabs.push(['layanan', 'Penilaian layanan oleh PIC']);
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : 'relawan';
    main.innerHTML = (tabs.length > 1 ? P.tabHtml(tabs, sub, 'penilaian') : '') + '<div id="wadah"></div>';
    P.pasangTab(main);
    var w = $('#wadah');
    if (sub === 'layanan') return nLayanan(w);
    nRelawan(w);
  }
  var ASPEK = [['kerja_sama', 'Kerja sama'], ['kebersihan', 'Kebersihan'], ['kecekatan', 'Kecekatan'], ['kepatuhan', 'Kepatuhan SOP']];
  function nRelawan(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('daftar', { entitas: 'PERIODE' }).then(function (pr) {
      var per = pr.baris.slice().sort(function (a, b) { return a.mulai < b.mulai ? 1 : -1; });
      if (!per.length) { w.innerHTML = P.kosong('Belum ada periode', 'Penilaian dibuat per periode. Buat periode di Jadwal › Periode.'); return; }
      var pid = nRelawan.p || per[0].id;
      w.innerHTML = '<div class="baris">' + A.pilihSelect('nr_p', 'Periode', per, pid) + '</div><div id="nr_h"><div class="kerangka"></div></div>';
      $('#nr_p').onchange = function () { nRelawan.p = this.value; nRelawan(w); };
      P.api('penilaianData', { periode_id: pid }).then(function (r) {
        var WARNA = { 'Sangat baik': 'hijau', Baik: 'biru', Cukup: 'kuning', 'Perlu pembinaan': 'merah' };
        $('#nr_h').innerHTML = '<p class="kecil mute">Skor 0–100: kehadiran 30, nilai Koordinator 30, ketepatan waktu 20, disiplin (alfa/lupa pulang) 10, dasar 10. Nilai 1–5 per aspek.</p>' +
          '<div class="daftar">' + (r.baris.length ? r.baris.map(function (x) {
            return '<div class="kartu" data-o="' + esc(x.orang_id) + '"><div class="baris antara"><div><b>' + esc(x.nama) + '</b><div class="kecil mute">' + esc(x.divisi) + ' · hadir ' + x.hadirPersen + '% · tepat ' + x.tepatPersen + '%' + (x.alfa ? ' · alfa ' + x.alfa : '') + '</div></div>' +
              '<div style="text-align:right"><div class="angka" style="font-size:22px">' + x.skor + '</div>' + A.lencana(x.kategori, WARNA[x.kategori]) + '</div></div>' +
              (r.bolehNilai ? '<div class="nilai-aspek">' + ASPEK.map(function (a) {
                return '<label><span class="kecil">' + a[1] + '</span><select data-a="' + a[0] + '"><option value="">-</option>' + [1, 2, 3, 4, 5].map(function (n) { return '<option' + (String(x.nilai[a[0]]) === String(n) ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>';
              }).join('') + '</div><input data-a="catatan" class="mini" placeholder="Catatan (opsional)" value="' + esc(x.nilai.catatan) + '">' : (x.nilai.catatan ? '<p class="kecil">' + esc(x.nilai.catatan) + '</p>' : '')) + '</div>';
          }).join('') : P.kosong('Belum ada data', 'Kehadiran pada periode ini belum ada.')) + '</div>' +
          (r.bolehNilai && r.baris.length ? '<div class="baris" style="justify-content:flex-end;margin-top:12px"><button class="btn utama" id="nr_s">Simpan nilai</button></div>' : '');
        var s = $('#nr_s'); if (s) s.onclick = function () {
          var nilai = $$('#nr_h [data-o]').map(function (k) { var o = { orang_id: k.dataset.o }; $$('[data-a]', k).forEach(function (e) { o[e.dataset.a] = e.value; }); return o; });
          P.sibuk(s, true); P.api('penilaianSimpan', { periode_id: pid, nilai: nilai }).then(function () { P.toast('Nilai tersimpan.'); nRelawan(w); }, function (e) { P.sibuk(s, false); P.galat(e); });
        };
      }, function (e) { P.gagalMuat($('#nr_h'), e, function () { nRelawan(w); }); });
    }, function (e) { P.gagalMuat(w, e, function () { nRelawan(w); }); });
  }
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
      h += '<div class="kartu sorot" style="margin-bottom:14px"><div class="baris antara"><h2 style="margin:0">Shift Anda</h2><a class="btn utama" href="#/kehadiran/kartusaya">Tampilkan kartu absen</a></div>' +
        (b.shiftHariIni.length ? b.shiftHariIni.map(function (j) { return '<div class="baris antara" style="margin-top:8px"><span>' + A.namaHari(j.tanggal) + ' · ' + esc(j.shift || '') + ' ' + jam(j.mulai) + '–' + jam(j.selesai) + '</span>' + A.lencanaHadir(j.status) + '</div>'; }).join('') : '<p class="mute">Tidak ada shift hari ini dan besok.</p>') + '</div>';
    }
    if (b.hadirHariIni && Object.keys(b.hadirHariIni).length) {
      var R = b.hadirHariIni;
      h += '<a class="kartu" href="#/kehadiran/papan" style="display:block;text-decoration:none;color:inherit;margin-bottom:14px"><h2 style="margin-top:0">Kehadiran hari ini</h2><div class="angka4">' +
        [['Hadir', (R.HADIR || 0) + (R.TERLAMBAT || 0) + (R.SEDANG_BEKERJA || 0)], ['Terlambat', R.TERLAMBAT || 0], ['Belum absen', R.BELUM_ABSEN || 0], ['Alfa', R.ALFA || 0]].map(function (x) {
          return '<div><div class="angka" style="font-size:24px">' + x[1] + '</div><span class="kecil mute">' + x[0] + '</span></div>';
        }).join('') + '</div></a>';
    }
    if (P.S.sesi && P.S.sesi.petugas && !b.shiftHariIni) h += '<a class="kartu sorot" href="#/kehadiran/pindai" style="display:block;text-decoration:none;color:inherit;margin-bottom:14px"><b>Buka layar pindai absen</b><p class="kecil mute" style="margin:4px 0 0">Pindai QR relawan saat masuk dan pulang.</p></a>';
    return h;
  });

  P.RUTE.jadwal = vJadwal;
  P.RUTE.kehadiran = vKehadiran;
  P.RUTE.upah = vUpah;
  P.RUTE.penilaian = vPenilaian;
})(window.Portal);
