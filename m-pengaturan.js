/* Portal SPPG — Pengaturan › Semua pengaturan: setiap acuan (anggaran, gizi, mutu, legalitas, kartu, …) dapat diubah di satu tempat,
 * dikelompokkan dari awalan keterangannya ("Anggaran · …"). Server hanya menerima kunci yang memang ada di daftar pengaturan. */
(function (P) {
  var esc = P.esc, $ = P.$, $$ = P.$$;
  var buka = {};
  P.PENGATURAN.lanjutan = ['Semua pengaturan', function (w, ubah) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('pengaturanBaca').then(function (p) {
      var grup = {}, urut = [];
      Object.keys(p.nilai).forEach(function (k) {
        var ket = String(p.nilai[k].keterangan || k), i = ket.indexOf(' · '), g = i > 0 ? ket.slice(0, i) : 'Umum', label = i > 0 ? ket.slice(i + 3) : ket;
        if (!grup[g]) { grup[g] = []; urut.push(g); }
        grup[g].push({ k: k, label: label, nilai: p.nilai[k].nilai == null ? '' : String(p.nilai[k].nilai) });
      });
      urut.sort(function (a, b) { return a === 'Umum' ? 1 : b === 'Umum' ? -1 : a.localeCompare(b); });
      var bidang = function (x) {
        var v = x.nilai, id = 'pl_' + x.k, dis = ubah ? '' : ' disabled';
        var el = /^(YA|TIDAK)$/.test(v) ? '<select id="' + id + '" data-k="' + x.k + '"' + dis + '><option' + (v === 'YA' ? ' selected' : '') + '>YA</option><option' + (v === 'TIDAK' ? ' selected' : '') + '>TIDAK</option></select>'
          : v.indexOf('\n') >= 0 || v.length > 70 ? '<textarea id="' + id + '" data-k="' + x.k + '" rows="' + Math.min(10, Math.max(3, v.split('\n').length + 1)) + '"' + dis + '>' + esc(v) + '</textarea>'
          : '<input id="' + id + '" data-k="' + x.k + '" value="' + esc(v) + '"' + dis + '>';
        return '<label class="f pl-bidang" data-cari="' + esc((x.label + ' ' + x.k + ' ' + v).toLowerCase()) + '"><span>' + esc(x.label) + '</span>' + el + '<small class="mute">' + esc(x.k) + '</small></label>';
      };
      w.innerHTML = '<div class="kartu"><p class="kecil mute" style="margin:0 0 8px">Semua angka dan aturan portal. Ubah seperlunya lalu tekan <b>Simpan</b> di kelompok itu. Perubahan berlaku untuk perhitungan berikutnya; data lama tidak diubah.</p>' +
        '<input id="pl_cari" type="search" placeholder="Cari, mis. sampel, golongan, porsi, kartu…" aria-label="Cari pengaturan"></div>' +
        urut.map(function (g) {
          return '<details class="kartu pl-grup" data-g="' + esc(g) + '"' + (buka[g] ? ' open' : '') + '><summary><b>' + esc(g) + '</b> <span class="lencana">' + grup[g].length + '</span></summary>' +
            grup[g].map(bidang).join('') + (ubah ? '<div class="baris" style="justify-content:flex-end"><button class="btn utama kecil" data-simpan="' + esc(g) + '">Simpan ' + esc(g.toLowerCase()) + '</button></div>' : '') + '</details>';
        }).join('');
      $$('.pl-grup', w).forEach(function (d) { d.addEventListener('toggle', function () { buka[d.dataset.g] = d.open; }); });
      $('#pl_cari', w).oninput = function () {
        var q = this.value.trim().toLowerCase();
        $$('.pl-grup', w).forEach(function (d) {
          var cocok = 0;
          $$('.pl-bidang', d).forEach(function (b) { var ok = !q || b.dataset.cari.indexOf(q) >= 0 || d.dataset.g.toLowerCase().indexOf(q) >= 0; b.style.display = ok ? '' : 'none'; if (ok) cocok++; });
          d.style.display = cocok ? '' : 'none'; if (q && cocok) d.open = true;
        });
      };
      try { var qc = sessionStorage.getItem('plCari'); if (qc) { sessionStorage.removeItem('plCari'); $('#pl_cari', w).value = qc; $('#pl_cari', w).oninput(); } } catch (e) {} // 1.50.1: tautan langsung dari halaman lain
      $$('[data-simpan]', w).forEach(function (b) { b.onclick = function () {
        var g = b.dataset.simpan, nilai = {}, n = 0;
        grup[g].forEach(function (x) { var e = $('[data-k="' + x.k + '"]', w); if (e && e.value !== x.nilai) { nilai[x.k] = e.value; n++; } });
        if (!n) return P.toast('Tidak ada yang berubah.');
        P.sibuk(b, true);
        P.api('pengaturanSimpan', { nilai: nilai }).then(function () { P.sibuk(b, false); P.toast(n + ' pengaturan tersimpan.'); grup[g].forEach(function (x) { if (nilai[x.k] !== undefined) x.nilai = nilai[x.k]; }); }, function (e) { P.sibuk(b, false); P.galat(e); });
      }; });
    }, function (e) { P.gagalMuat(w, e, function () { P.PENGATURAN.lanjutan[1](w, ubah); }); });
  }, function () { var s = P.S.sesi; return s && (s.admin || (s.hak.PENGATURAN && s.hak.PENGATURAN.tingkat)); }];

  /** Bagan struktur (kelompok → divisi → sub-divisi → jabatan) + tombol menerapkan struktur standar dari Pengaturan. */
  P.kartuStruktur = function (wadah, segar, ubah) {
    var k = document.createElement('div'); k.className = 'kartu st-kartu'; k.innerHTML = '<div class="kerangka"></div>';
    var kp = $('.kepala-hal', wadah); wadah.insertBefore(k, kp);
    P.api('struktur', {}).then(function (d) {
      var anak = {}, akar = [];
      d.bagan.forEach(function (x) { if (x.induk_id && d.bagan.some(function (y) { return y.id === x.induk_id; })) (anak[x.induk_id] = anak[x.induk_id] || []).push(x); else akar.push(x); });
      var kel = {}, urutKel = [];
      akar.forEach(function (x) { var g = x.kelompok || 'Tanpa kelompok'; if (!kel[g]) { kel[g] = []; urutKel.push(g); } kel[g].push(x); });
      var simpul = function (x) {
        return '<div class="st-div"><div class="st-nama"><b>' + esc(x.nama) + '</b>' + (x.relawan ? ' <span class="lencana">' + x.relawan + ' orang</span>' : '') + '</div>' +
          (x.jabatan.length ? '<div class="st-jab">' + x.jabatan.map(function (j) { return '<span class="' + (j.klasifikasi === 'STAF_BGN' ? 'bgn' : '') + '">' + esc(j.nama) + (j.relawan ? ' · ' + j.relawan : '') + '</span>'; }).join('') + '</div>' : '') +
          ((anak[x.id] || []).length ? '<div class="st-anak">' + anak[x.id].map(simpul).join('') + '</div>' : '') + '</div>';
      };
      k.innerHTML = '<div class="baris antara" style="flex-wrap:wrap;gap:8px"><div><h2 style="margin:0">Bagan struktur</h2><p class="kecil mute" style="margin:4px 0 0">Kelompok → divisi → jabatan. Jabatan bertanda biru adalah Staf BGN; lainnya relawan.</p></div>' +
        (ubah ? '<button class="btn" id="st_std">Terapkan struktur standar</button>' : '') + '</div>' +
        (d.bagan.length ? '<div class="st-kisi">' + urutKel.map(function (g) { return '<div class="st-kel"><h3>' + esc(g) + '</h3>' + kel[g].map(simpul).join('') + '</div>'; }).join('') + '</div>' : P.kosong('Belum ada divisi', 'Tekan Terapkan struktur standar untuk membuat divisi dan jabatan sekaligus.')) +
        (d.umum.length ? '<p class="kecil mute" style="margin-top:8px">Jabatan untuk semua divisi: ' + d.umum.map(function (j) { return esc(j.nama); }).join(', ') + '</p>' : '');
      var b = $('#st_std', k); if (b) b.onclick = function () {
        P.sibuk(b, true);
        P.api('struktur', { aksi: 'pratinjau' }).then(function (p) {
          P.sibuk(b, false);
          var daftar = function (judul, arr, w) { return arr.length ? '<p class="kecil"><b>' + judul + ' (' + arr.length + '):</b> ' + arr.map(function (x) { return '<span class="lencana ' + (w || '') + '">' + esc(x) + '</span>'; }).join(' ') + '</p>' : ''; };
          P.lembar({ judul: 'Struktur standar', isi: '<p class="kecil mute">Struktur diambil dari Pengaturan › Semua pengaturan › Organisasi (STRUKTUR_STANDAR). Yang sudah ada tidak diubah namanya dan tidak dihapus; hanya yang belum ada ditambahkan, dan divisi lama dilengkapi kelompok/induknya bila masih kosong.</p>' +
            daftar('Divisi baru', p.divisiBaru, 'hijau') + daftar('Divisi dilengkapi', p.divisiDilengkapi, 'kuning') + daftar('Jabatan baru', p.jabatanBaru, 'hijau') + daftar('Sudah ada', p.divisiAda.concat(p.jabatanAda)) +
            (p.divisiBaru.length + p.divisiDilengkapi.length + p.jabatanBaru.length ? '' : '<p><b>Struktur sudah lengkap.</b></p>'),
            tombol: [{ label: 'Tutup', klik: function (l) { l.tutup(); } }].concat(p.divisiBaru.length + p.divisiDilengkapi.length + p.jabatanBaru.length ? [{ label: 'Terapkan', kelas: 'utama', klik: function (l, t) {
              P.sibuk(t, true); P.api('struktur', { aksi: 'terapkan' }).then(function (h) { l.tutup(); P.toast(h.divisiBaru.length + ' divisi dan ' + h.jabatanBaru.length + ' jabatan ditambahkan.'); segar(); }, function (e) { P.sibuk(t, false); P.galat(e); });
            } }] : []) });
        }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
    }, function () { k.remove(); });
  };
})(window.Portal);
