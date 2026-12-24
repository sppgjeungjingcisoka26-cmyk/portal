/* Portal SPPG — Tampilan & bahasa (per pengguna, tersimpan di HP ini): tema, warna aksen, ukuran & jenis huruf,
 * kepadatan, sudut, kontras, animasi, dan bahasa aplikasi (Indonesia / English). Dibuka dari Profil Saya atau Pengaturan. */
(function (P) {
  'use strict';
  if (!P) return;
  var esc = P.esc, $ = P.$, $$ = P.$$, T = function (s) { return P.t ? P.t(s) : s; };

  var TEMA = [
    ['', 'Ikuti HP', 'linear-gradient(135deg,#f7f5f0 50%,#0e1116 50%)', '#888'],
    ['terang', 'Terang', '#f7f5f0', '#ffffff'],
    ['gelap', 'Gelap', '#0e1116', '#161a21'],
    ['hitam', 'Hitam pekat', '#000000', '#0b0b0c'],
    ['krem', 'Krem', '#f3ead6', '#fbf6ea']
  ];
  var AKSEN = [['', 'Warna SPPG'], ['biru', 'Biru'], ['hijau', 'Hijau'], ['toska', 'Toska'], ['ungu', 'Ungu'], ['merahmuda', 'Merah muda'], ['merah', 'Merah'], ['oranye', 'Oranye'], ['cokelat', 'Cokelat'], ['abu', 'Abu-abu']];
  var PILIHAN = [
    ['huruf', 'Ukuran huruf', [['kecil', 'Kecil'], ['', 'Biasa'], ['besar', 'Besar'], ['sangat', 'Sangat besar']]],
    ['jenis', 'Jenis huruf', [['', 'Modern'], ['sistem', 'Bawaan HP'], ['serif', 'Klasik'], ['baca', 'Mudah dibaca']]],
    ['padat', 'Kepadatan', [['', 'Lega'], ['ya', 'Rapat']]],
    ['sudut', 'Sudut', [['', 'Bulat'], ['sedang', 'Sedang'], ['tajam', 'Tajam']]],
    ['kontras', 'Kontras', [['', 'Biasa'], ['tinggi', 'Tinggi']]],
    ['gerak', 'Animasi', [['', 'Normal'], ['kurangi', 'Kurangi']]]
  ];

  function ambil(k) { return P.simpan.get(k) || ''; }
  function atur(k, v) {
    if (v) P.simpan.set(k, v); else P.simpan.del(k);
    terapkan();
  }
  /** Terapkan semua pilihan tampilan sekarang (logika di index.html), lalu kembalikan warna SPPG bila aksen kosong. */
  function terapkan() {
    if (window.__tampilan) window.__tampilan();
    var r = document.documentElement;
    if (!r.dataset.aksen) { var w = P.S && P.S.warnaSppg; if (w) r.style.setProperty('--utama', w); else r.style.removeProperty('--utama'); }
    var meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = getComputedStyle(r).getPropertyValue('--utama-gelap').trim() || '#0b1f4d';
  }
  P.terapkanTampilan = terapkan;

  function tombol(k, nilai, label, isi) {
    return '<button type="button" data-tp="' + k + '" data-v="' + esc(nilai) + '" class="' + (ambil(k) === nilai ? 'on' : '') + '" aria-pressed="' + (ambil(k) === nilai) + '">' + (isi || '') + esc(T(label)) + '</button>';
  }

  P.vTampilan = function (w, diPengaturan) {
    var warnaSppg = (P.S && P.S.warnaSppg) || '#1e40af';
    var bhs = ambil('bahasa') === 'en' ? 'en' : 'id';
    w.innerHTML =
      (diPengaturan ? '' : '<a class="tautan kecil" href="#/saya">‹ ' + esc(T('Profil Saya')) + '</a>') +
      '<div class="kartu" style="margin-top:10px"><h2>' + esc(T('Bahasa aplikasi')) + '</h2><p class="kecil mute" style="margin:0 0 10px">' + esc(T('Menu, tombol, judul, dan pesan portal memakai bahasa ini. Data yang diketik orang (nama, catatan) tidak diterjemahkan.')) + '</p>' +
        '<div class="tp-pilih">' + '<button type="button" data-bhs="id" class="' + (bhs === 'id' ? 'on' : '') + '">🇮🇩 Bahasa Indonesia</button><button type="button" data-bhs="en" class="' + (bhs === 'en' ? 'on' : '') + '">🇬🇧 English</button></div></div>' +
      '<div class="kartu" style="margin-top:14px"><h2>' + esc(T('Tampilan')) + '</h2><p class="kecil mute" style="margin:0 0 14px">' + esc(T('Berlaku untuk HP/komputer ini saja. Perubahan langsung terlihat.')) + '</p>' +
        '<div class="tp-grup"><b>' + esc(T('Tema')) + '</b><div class="tp-pilih tp-tema">' + TEMA.map(function (x) {
          return tombol('tema', x[0], x[1], '<span class="mini" style="background:' + x[2] + '"><i style="background:' + (x[0] === '' ? 'transparent' : 'color-mix(in srgb,var(--utama) 80%,#000)') + '"></i><span style="background:' + x[3] + '"></span></span>');
        }).join('') + '</div></div>' +
        '<div class="tp-grup"><b>' + esc(T('Warna aksen')) + '</b><div class="tp-pilih tp-warna">' + AKSEN.map(function (x) {
          var c = x[0] ? window.__WARNA_AKSEN[x[0]] : warnaSppg;
          return '<button type="button" data-tp="aksen" data-v="' + x[0] + '" class="' + (ambil('aksen') === x[0] ? 'on' : '') + '" title="' + esc(T(x[1])) + '" aria-label="' + esc(T(x[1])) + '"><i style="background:' + c + (x[0] ? '' : ';outline:2px dashed #fff;outline-offset:-6px') + '"></i></button>';
        }).join('') + '</div><p class="kecil mute" style="margin:6px 0 0">' + esc(T('Lingkaran pertama = warna resmi SPPG.')) + '</p></div>' +
        PILIHAN.map(function (g) {
          return '<div class="tp-grup"><b>' + esc(T(g[1])) + '</b><div class="tp-pilih">' + g[2].map(function (o) { return tombol(g[0], o[0], o[1]); }).join('') + '</div></div>';
        }).join('') +
        '<div class="tp-grup"><b>' + esc(T('Pratinjau')) + '</b><div class="tp-pratinjau"><div class="baris antara"><b>' + esc(T('Jadwal saya')) + '</b><span class="lencana hijau">' + esc(T('Hadir')) + '</span></div>' +
          '<p class="kecil mute" style="margin:6px 0 10px">' + esc(T('Contoh teks kecil seperti keterangan di bawah judul.')) + '</p><div class="baris" style="gap:8px;flex-wrap:wrap"><button class="btn utama" type="button">' + esc(T('Simpan')) + '</button><button class="btn" type="button">' + esc(T('Batal')) + '</button></div></div></div>' +
        '<div class="baris" style="justify-content:flex-end"><button class="btn" type="button" id="tp_reset">' + esc(T('Kembalikan semua ke bawaan')) + '</button></div></div>';
    $$('[data-tp]', w).forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.tp, v = b.dataset.v;
        atur(k, v);
        $$('[data-tp="' + k + '"]', w).forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      };
    });
    // Tombol bahasa ditangani P.gantiBahasa (m-aplikasi.js) lewat atribut data-bhs: halaman dimuat ulang dengan kamus bahasa itu.
    $('#tp_reset').onclick = function () {
      ['tema', 'aksen', 'huruf', 'jenis', 'padat', 'sudut', 'kontras', 'gerak'].forEach(function (k) { P.simpan.del(k); });
      terapkan(); P.vTampilan(w, diPengaturan); P.toast(T('Tampilan kembali ke bawaan.'));
    };
  };
  terapkan();
})(window.Portal);
