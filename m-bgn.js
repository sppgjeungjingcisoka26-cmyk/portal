/* Portal SPPG — Tugas aplikasi BGN (1.38): tautan aplikasi resmi BGN per peran (SIPGN, AKSIS, MPM, PM, PoP, Core Connect,
 * Tauwascare, SDMO, Radar MBG), ceklis "sudah diisi" per hari/bulan, ringkasan untuk Kepala SPPG, dan pengingat notifikasi.
 * Daftar tugas, peran, jadwal, dan jam diatur Admin di Pengaturan › Tugas aplikasi BGN. Tidak ada data orang di berkas ini. */
(function (P) {
  var esc = P.esc, $ = P.$, $$ = P.$$;
  var JADWAL = { HARI_OPERASIONAL: 'hari operasional', SETIAP_HARI: 'setiap hari', MINGGUAN: 'mingguan', BULANAN: 'bulanan' };
  function jam(t) { return String(t || '').replace(':', '.'); }
  function waktuTugas(t) {
    var j = t.jam_mulai || t.jam_selesai ? (t.jam_mulai ? jam(t.jam_mulai) : '') + '–' + (t.jam_selesai ? jam(t.jam_selesai) : '') : '';
    return [JADWAL[t.jadwal] || '', j].filter(Boolean).join(' · ');
  }
  function lencana(t) {
    if (t.status === 'SELESAI') return '<span class="lencana hijau">Selesai' + (t.waktu ? ' ' + esc(jam(t.waktu)) : '') + (t.oleh && !t.per_orang ? ' · ' + esc(String(t.oleh).split(' ')[0]) : '') + '</span>';
    if (t.status === 'BELUM_BUKA') return '<span class="lencana">Dibuka ' + esc(jam(t.jam_mulai)) + '</span>';
    if (t.status === 'TERLEWAT') return '<span class="lencana merah">Lewat batas ' + esc(jam(t.jam_selesai)) + '</span>';
    return '<span class="lencana kuning">Belum' + (t.jam_selesai ? ' · batas ' + esc(jam(t.jam_selesai)) : '') + '</span>';
  }
  function baris(t, ringkas) {
    var ket = ringkas ? (t.jam_mulai || t.jam_selesai ? 'Pukul ' + jam(t.jam_mulai) + '–' + jam(t.jam_selesai) : t.jadwal === 'BULANAN' ? 'Sekali sebulan' : '') : [waktuTugas(t), t.keterangan].filter(Boolean).join(' · ');
    return '<div class="tbg-baris" data-id="' + esc(t.id) + '"><div class="tbg-teks"><b>' + esc(t.nama) + '</b> ' + lencana(t) +
      (ket ? '<span class="kecil mute">' + esc(ket) + '</span>' : '') + '</div><div class="tbg-aksi">' +
      (t.tautan ? '<a class="btn kecil" href="' + esc(t.tautan) + '" target="_blank" rel="noopener">Buka</a>' : '') +
      (t.bolehTandai ? (t.status === 'SELESAI' ? '<button class="btn kecil" data-tbg="batal">Batal</button>' : '<button class="btn kecil utama" data-tbg="tandai">✓ Sudah diisi</button>') : '') +
      '</div></div>';
  }
  function ringkas(daftar) { var n = daftar.filter(function (t) { return t.status === 'SELESAI'; }).length; return n + ' dari ' + daftar.length + ' selesai'; }
  /** Pasang tombol tandai/batal pada wadah; setelah berhasil gambar ulang daftar. */
  function pasang(wadah, semua, gambar) {
    $$('[data-tbg]', wadah).forEach(function (b) {
      b.onclick = function () {
        var id = b.closest('[data-id]').dataset.id;
        P.sibuk(b, true);
        P.api('tugasBgn', { aksi: b.dataset.tbg, id: id, semua: semua }).then(function (r) { gambar(r.tugas); }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
    });
  }

  // ================= BERANDA: aplikasi BGN hari ini (hanya tugas peran sendiri) =================
  P.BERANDA.push(function (b) {
    var d = (b.tugasBgn || []).filter(function (t) { return t.milik; });
    if (!d.length) return '';
    setTimeout(function () {
      var k = document.getElementById('kartu_tbg'); if (!k) return;
      var gambar = function (daftar) {
        daftar = daftar.filter(function (t) { return t.milik; });
        $('.tbg-daftar', k).innerHTML = daftar.map(function (t) { return baris(t, true); }).join('');
        $('.tbg-jumlah', k).textContent = ringkas(daftar);
        pasang(k, false, gambar);
      };
      pasang(k, false, gambar);
    }, 0);
    return '<div class="kartu" id="kartu_tbg" style="margin-bottom:14px"><div class="baris antara"><h2 style="margin:0">Aplikasi BGN hari ini</h2><span class="kecil mute tbg-jumlah">' + ringkas(d) + '</span></div>' +
      '<p class="kecil mute" style="margin:4px 0 8px">Buka aplikasinya, isi, lalu tandai <b>Sudah diisi</b> supaya tidak diingatkan.</p><div class="tbg-daftar">' + d.map(function (t) { return baris(t, true); }).join('') + '</div></div>';
  });

  // ================= PENGATURAN › TUGAS APLIKASI BGN =================
  P.PENGATURAN.tugasbgn = ['Tugas aplikasi BGN', function (w, ubah, tabAwal) {
    var tab = tabAwal || w.dataset.tab || 'hari';
    var segar = function (t) { w.dataset.tab = t; P.PENGATURAN.tugasbgn[1](w, ubah, t); };
    w.innerHTML = '<div class="kartu"><h2 style="margin:0">Tugas aplikasi BGN</h2><p class="kecil mute" style="margin:4px 0 0">Aplikasi resmi BGN yang wajib diisi per peran. Yang bertugas melihatnya di Beranda, menandai <b>Sudah diisi</b>, dan mendapat notifikasi bila belum. Jam pengingat diatur di Semua pengaturan › Tugas aplikasi BGN.</p></div>' +
      '<div class="seg-tab" style="margin:14px 0">' + [['hari', 'Hari ini'], ['riwayat', 'Riwayat 14 hari'], ['daftar', 'Daftar tugas']].map(function (t) {
        return '<button class="btn kecil' + (t[0] === tab ? ' utama' : '') + '" data-tab="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('') + '</div><div id="tbg_isi"><div class="kerangka"></div></div>';
    $$('[data-tab]', w).forEach(function (b) { b.onclick = function () { segar(b.dataset.tab); }; });
    var isi = $('#tbg_isi', w);
    if (tab === 'daftar') {
      P.api('tugasBgn', {}).then(function () {
        isi.innerHTML = '<div class="kartu"><div id="tbg_g"></div></div>';
        P.vGenerik($('#tbg_g', isi), 'TUGAS_BGN', 'Kode peran: KEPALA (Kepala SPPG), AKUNTAN (PLO Keuangan), AHLI_GIZI (PLO Gizi), ASLAP, KOORDINATOR, PIC, ADMIN. Pilih "Diisi tiap orang = YA" bila setiap orang mengisi sendiri (mis. PIC).');
      }, P.galat);
      return;
    }
    if (tab === 'riwayat') {
      P.api('tugasBgn', { aksi: 'riwayat' }).then(function (r) {
        var kepala = r.hari.map(function (h) { var d = new Date(h + 'T00:00:00'); return '<th style="text-align:center">' + ['Mg', 'Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb'][d.getDay()] + '<br>' + d.getDate() + '</th>'; }).join('');
        var simbol = { Y: '<span style="color:var(--hijau)">✓</span>', N: '<span style="color:var(--merah)">✗</span>', '?': '<span class="mute">·</span>', '': '' };
        isi.innerHTML = '<div class="kartu" style="overflow-x:auto"><table class="tabel tbg-riwayat"><thead><tr><th>Tugas</th>' + kepala + '</tr></thead><tbody>' +
          r.tugas.map(function (t) { return '<tr><td>' + esc(t.nama) + '</td>' + t.sel.map(function (s) { return '<td style="text-align:center">' + simbol[s] + '</td>'; }).join('') + '</tr>'; }).join('') +
          '</tbody></table><p class="kecil mute">✓ ditandai selesai · ✗ tidak ditandai · kosong = tidak berlaku hari itu (libur, atau bulanan sudah selesai di hari lain).</p></div>';
      }, function (e) { P.gagalMuat(isi, e, function () { segar('riwayat'); }); });
      return;
    }
    P.api('tugasBgn', { semua: true }).then(function (r) {
      var gambar = function (daftar) {
        isi.innerHTML = '<div class="kartu"><div class="baris antara"><b>' + esc(P.tglIndo(r.tanggal)) + '</b><span class="kecil mute">' + ringkas(daftar) + '</span></div>' +
          (daftar.length ? daftar.map(function (t) { return baris(t).replace('</b> ', '</b> <span class="kecil mute">' + esc(t.peran.join(', ')) + '</span> '); }).join('')
            : '<p class="kecil mute">Tidak ada tugas hari ini.</p>') + '</div>';
        pasang(isi, true, gambar);
      };
      gambar(r.tugas);
    }, function (e) { P.gagalMuat(isi, e, function () { segar('hari'); }); });
  }, function () { var s = P.S.sesi; return s && (s.admin || (s.peran || []).some(function (p) { return p.kode === 'KEPALA'; })); }];
})(window.Portal);
