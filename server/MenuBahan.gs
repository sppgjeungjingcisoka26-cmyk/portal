/**
 * 1.48 — Menu & bahan: kebutuhan bahan yang diisi sendiri, gabung bahan/hidangan kembar, pemeriksa mutu data bahan.
 * Berkas ini dimuat setelah Code.gs (lihat pola ANTRE_MODUL_ di akhir berkas).
 */

/** Kebutuhan bahan yang diisi sendiri untuk satu hari atau satu rentang (mis. satu minggu).
 *  mode GANTI: angka ini dipakai menggantikan hitungan otomatis bahan tersebut pada rentang yang sama.
 *  mode TAMBAH: ditambahkan ke hitungan otomatis (mis. bahan yang tidak ada di resep). */
function daftarMenuBahan148_() {
  skema_('KEBUTUHAN_MANUAL', { awalan: 'KBM', kolom: [
    { k: 'id' }, { k: 'dari', t: 'd', w: 1 }, { k: 'sampai', t: 'd', w: 1 }, { k: 'bahan_id', t: 'r', ref: 'BAHAN', w: 1 },
    { k: 'jumlah', t: 'n', w: 1 }, { k: 'mode', t: 'p', p: ['GANTI', 'TAMBAH'], bawaan: 'GANTI' }, { k: 'catatan', t: 't' }
  ], unik: [['dari', 'sampai', 'bahan_id']] });
  if (TABEL_MENU.indexOf('KEBUTUHAN_MANUAL') < 0) TABEL_MENU.push('KEBUTUHAN_MANUAL');
  var A = function (nama, modul, tingkat, fn) { AKSI[nama] = { modul: modul, tingkat: tingkat, fn: fn, publik: 0 }; };
  A('kebutuhanManual', null, null, aKebutuhanManual);
  A('bahanGabung', 'MENU', 'UBAH', aBahanGabung);
  A('hidanganGabung', 'MENU', 'UBAH', aHidanganGabung);
  A('bahanPeriksa', 'MENU', 'LIHAT', aBahanPeriksa);
}

function bolehKebutuhan_(ctx, ubah) {
  var t = ubah ? 2 : 1;
  return ctx.admin || TINGKAT[ctx.hak.MENU.tingkat] >= t || TINGKAT[ctx.hak.GUDANG.tingkat] >= t;
}

/** Baris manual yang berlaku tepat untuk rentang dari–sampai (rentang manual berada di dalam rentang yang dihitung). */
function kebutuhanManualRentang_(dari, sampai) {
  return baca_('KEBUTUHAN_MANUAL', function (x) { return x.dari >= dari && x.sampai <= sampai; });
}

/** Dipanggil aKebutuhanBahan: menerapkan isian sendiri ke daftar belanja. */
function terapkanKebutuhanManual_(daftar, dari, sampai, K, stok) {
  var manual = kebutuhanManualRentang_(dari, sampai);
  if (!manual.length) return daftar;
  var per = {}; daftar.forEach(function (x) { per[x.bahan_id] = x; });
  var kumpul = {};
  manual.forEach(function (m) { (kumpul[m.bahan_id] = kumpul[m.bahan_id] || []).push(m); });
  Object.keys(kumpul).forEach(function (bid) {
    var b = K.bahan[bid]; if (!b) return;
    var x = per[bid];
    if (!x) {
      x = { bahan_id: bid, nama: b.nama, kelompok: b.kelompok, satuan: b.satuan_beli, gram: 0, butuh: 0, stok: stok[bid] ? stok[bid].stok : 0, beli: 0, harga: null, biaya: null, otomatis: 0 };
      var h = K.harga[bid]; if (h) x.harga = angka_(h.harga);
      daftar.push(x); per[bid] = x;
    }
    if (x.otomatis === undefined) x.otomatis = x.butuh;
    var ganti = kumpul[bid].filter(function (m) { return m.mode !== 'TAMBAH'; });
    var tambah = kumpul[bid].filter(function (m) { return m.mode === 'TAMBAH'; });
    var butuh = ganti.length ? ganti.reduce(function (s, m) { return s + angka_(m.jumlah); }, 0) : x.otomatis;
    butuh += tambah.reduce(function (s, m) { return s + angka_(m.jumlah); }, 0);
    x.butuh = Math.round(butuh * 100) / 100;
    x.beli = Math.max(0, Math.ceil((x.butuh - (x.stok || 0)) * 100) / 100);
    x.biaya = x.harga != null ? Math.round(x.beli * x.harga) : null;
    x.manual = kumpul[bid].map(function (m) { return { id: m.id, dari: m.dari, sampai: m.sampai, jumlah: angka_(m.jumlah), mode: m.mode || 'GANTI', catatan: m.catatan }; });
  });
  return daftar.sort(function (a, b) { return (a.kelompok || '').localeCompare(b.kelompok || '') || a.nama.localeCompare(b.nama); });
}

/** d.aksi: daftar | simpan | hapus | salin */
function aKebutuhanManual(d, ctx) {
  d = d || {};
  if (!bolehKebutuhan_(ctx, d.aksi && d.aksi !== 'daftar')) throw galat_('AKSES', 'Anda tidak punya izin untuk ini.');
  var tglOk = function (t) { return /^\d{4}-\d{2}-\d{2}$/.test(t || ''); };
  if (!d.aksi || d.aksi === 'daftar') {
    var dari = tglOk(d.dari) ? d.dari : hariIni_(), sampai = tglOk(d.sampai) ? d.sampai : geserTgl_(dari, 6), B = peta_('BAHAN');
    return { baris: baca_('KEBUTUHAN_MANUAL', function (x) { return x.sampai >= dari && x.dari <= sampai; }).map(function (x) {
      var b = B[x.bahan_id] || {}; return { id: x.id, dari: x.dari, sampai: x.sampai, bahan_id: x.bahan_id, nama: b.nama || '(bahan dihapus)', satuan: b.satuan_beli || '', jumlah: angka_(x.jumlah), mode: x.mode || 'GANTI', catatan: x.catatan };
    }) };
  }
  if (d.aksi === 'simpan') {
    var rows = Array.isArray(d.baris) ? d.baris : [d];
    if (rows.length > 300) throw galat_('ISIAN', 'Paling banyak 300 bahan sekali simpan.');
    return denganKunci_(function () {
      var hasil = [];
      rows.forEach(function (r) {
        if (!tglOk(r.dari) || !tglOk(r.sampai) || r.sampai < r.dari) throw galat_('ISIAN', 'Tanggal tidak valid.');
        if (rentang_(r.dari, r.sampai).length > 31) throw galat_('ISIAN', 'Rentang paling panjang 31 hari.');
        var b = cari_('BAHAN', r.bahan_id); if (!b) throw galat_('ISIAN', 'Bahan tidak dikenal.');
        var lama = baca_('KEBUTUHAN_MANUAL', function (x) { return x.dari === r.dari && x.sampai === r.sampai && x.bahan_id === r.bahan_id; })[0];
        var kosong = r.jumlah === '' || r.jumlah === null || r.jumlah === undefined;
        if (kosong) { if (lama) hapusLunak_('KEBUTUHAN_MANUAL', lama.id, ctx); hasil.push({ bahan_id: r.bahan_id, hapus: 1 }); return; }
        var j = angka_(r.jumlah); if (j < 0 || j > 1e7) throw galat_('ISIAN', 'Jumlah tidak masuk akal untuk ' + b.nama + '.');
        var isi = { dari: r.dari, sampai: r.sampai, bahan_id: r.bahan_id, jumlah: String(Math.round(j * 1000) / 1000), mode: r.mode === 'TAMBAH' ? 'TAMBAH' : 'GANTI', catatan: String(r.catatan || '').slice(0, 200) };
        var x = lama ? ubah_('KEBUTUHAN_MANUAL', lama.id, isi, ctx) : tambah_('KEBUTUHAN_MANUAL', isi, ctx);
        hasil.push({ id: x.id, bahan_id: r.bahan_id });
      });
      return { baris: hasil };
    });
  }
  if (d.aksi === 'hapus') { denganKunci_(function () { hapusLunak_('KEBUTUHAN_MANUAL', d.id, ctx); }); return { ok: 1 }; }
  if (d.aksi === 'kosongkan') {
    if (!tglOk(d.dari) || !tglOk(d.sampai)) throw galat_('ISIAN', 'Tanggal tidak valid.');
    var n = 0;
    denganKunci_(function () { baca_('KEBUTUHAN_MANUAL', function (x) { return x.dari === d.dari && x.sampai === d.sampai; }).forEach(function (x) { hapusLunak_('KEBUTUHAN_MANUAL', x.id, ctx); n++; }); });
    return { dihapus: n };
  }
  throw galat_('ISIAN', 'Aksi tidak dikenal.');
}

/** Menggabungkan bahan kembar: semua resep, harga, stok, pesanan, dan isian kebutuhan dipindah ke bahan tujuan; bahan asal dinonaktifkan. */
function aBahanGabung(d, ctx) {
  var dari = cari_('BAHAN', d.dari), ke = cari_('BAHAN', d.ke);
  if (!dari || !ke) throw galat_('ISIAN', 'Bahan tidak ditemukan.');
  if (dari.id === ke.id) throw galat_('ISIAN', 'Pilih dua bahan yang berbeda.');
  if (ke.status === 'NONAKTIF') throw galat_('ISIAN', 'Bahan tujuan sudah nonaktif.');
  var rasio = (angka_(dari.gram_per_satuan) || 1000) / (angka_(ke.gram_per_satuan) || 1000); // jumlah satuan beli asal → satuan beli tujuan
  return denganKunci_(function () {
    var n = { resep: 0, harga: 0, stok: 0, pesanan: 0, manual: 0 };
    var resepKe = {}; baca_('HIDANGAN_BAHAN', function (x) { return x.bahan_id === ke.id; }).forEach(function (x) { resepKe[x.hidangan_id] = x; });
    baca_('HIDANGAN_BAHAN', function (x) { return x.bahan_id === dari.id; }).forEach(function (x) {
      var ada = resepKe[x.hidangan_id];
      if (ada) { ubah_('HIDANGAN_BAHAN', ada.id, { gram_kecil: String(angka_(ada.gram_kecil) + angka_(x.gram_kecil)), gram_besar: String(angka_(ada.gram_besar) + angka_(x.gram_besar)) }, ctx, true); hapusLunak_('HIDANGAN_BAHAN', x.id, ctx); }
      else ubah_('HIDANGAN_BAHAN', x.id, { bahan_id: ke.id }, ctx, true);
      n.resep++;
    });
    baca_('HARGA_BAHAN', function (x) { return x.bahan_id === dari.id; }).forEach(function (x) { ubah_('HARGA_BAHAN', x.id, { bahan_id: ke.id, harga: String(Math.round(angka_(x.harga) / (rasio || 1))) }, ctx, true); n.harga++; });
    baca_('MUTASI_STOK', function (x) { return x.bahan_id === dari.id; }).forEach(function (x) { ubah_('MUTASI_STOK', x.id, { bahan_id: ke.id, jumlah: String(Math.round(angka_(x.jumlah) * rasio * 1000) / 1000) }, ctx, true); n.stok++; });
    baca_('PESANAN_BAHAN', function (x) { return x.bahan_id === dari.id; }).forEach(function (x) {
      var dup = baca_('PESANAN_BAHAN', function (y) { return y.bahan_id === ke.id && y.tanggal === x.tanggal; })[0], j = angka_(x.jumlah) * rasio;
      if (dup) { ubah_('PESANAN_BAHAN', dup.id, { jumlah: String(Math.round((angka_(dup.jumlah) + j) * 1000) / 1000) }, ctx, true); hapusLunak_('PESANAN_BAHAN', x.id, ctx); }
      else ubah_('PESANAN_BAHAN', x.id, { bahan_id: ke.id, jumlah: String(Math.round(j * 1000) / 1000) }, ctx, true);
      n.pesanan++;
    });
    baca_('KEBUTUHAN_MANUAL', function (x) { return x.bahan_id === dari.id; }).forEach(function (x) {
      var dup = baca_('KEBUTUHAN_MANUAL', function (y) { return y.bahan_id === ke.id && y.dari === x.dari && y.sampai === x.sampai; })[0];
      if (dup) hapusLunak_('KEBUTUHAN_MANUAL', x.id, ctx); else ubah_('KEBUTUHAN_MANUAL', x.id, { bahan_id: ke.id, jumlah: String(angka_(x.jumlah) * rasio) }, ctx, true);
      n.manual++;
    });
    var isiKe = {};
    ['kelompok', 'energi', 'protein', 'lemak', 'karbo', 'serat', 'stok_min', 'sumber'].forEach(function (k) { if ((ke[k] === '' || ke[k] === undefined) && dari[k] !== '' && dari[k] !== undefined) isiKe[k] = dari[k]; });
    if (Object.keys(isiKe).length) ubah_('BAHAN', ke.id, isiKe, ctx);
    ubah_('BAHAN', dari.id, { status: 'NONAKTIF', catatan: ('Digabung ke ' + ke.nama + ' (' + ke.id + ') ' + sekarang_() + '. ' + (dari.catatan || '')).slice(0, 2000) }, ctx);
    kosongkanCache();
    return { dari: dari.id, ke: ke.id, pindah: n };
  });
}

/** Menggabungkan hidangan kembar (nama berbeda ejaan): paket, kalender, dan kartu kerja dipindah; hidangan asal dinonaktifkan. */
function aHidanganGabung(d, ctx) {
  var dari = cari_('HIDANGAN', d.dari), ke = cari_('HIDANGAN', d.ke);
  if (!dari || !ke) throw galat_('ISIAN', 'Hidangan tidak ditemukan.');
  if (dari.id === ke.id) throw galat_('ISIAN', 'Pilih dua hidangan yang berbeda.');
  return denganKunci_(function () {
    var n = { paket: 0, tugas: 0, resep: 0 };
    baca_('PAKET_ISI', function (x) { return x.hidangan_id === dari.id; }).forEach(function (x) { ubah_('PAKET_ISI', x.id, { hidangan_id: ke.id }, ctx, true); n.paket++; });
    baca_('TUGAS_HIDANGAN', function (x) { return x.hidangan_id === dari.id; }).forEach(function (x) { ubah_('TUGAS_HIDANGAN', x.id, { hidangan_id: ke.id }, ctx, true); n.tugas++; });
    // Resep tujuan kosong → pakai resep asal.
    var resepKe = baca_('HIDANGAN_BAHAN', function (x) { return x.hidangan_id === ke.id; });
    if (!resepKe.length) baca_('HIDANGAN_BAHAN', function (x) { return x.hidangan_id === dari.id; }).forEach(function (x) { ubah_('HIDANGAN_BAHAN', x.id, { hidangan_id: ke.id }, ctx, true); n.resep++; });
    var isiKe = {}; ['cara', 'catatan'].forEach(function (k) { if (!ke[k] && dari[k]) isiKe[k] = dari[k]; });
    if (Object.keys(isiKe).length) ubah_('HIDANGAN', ke.id, isiKe, ctx);
    ubah_('HIDANGAN', dari.id, { status: 'NONAKTIF', catatan: ('Digabung ke ' + ke.nama + ' (' + ke.id + ') ' + sekarang_() + '. ' + (dari.catatan || '')).slice(0, 2000) }, ctx);
    kosongkanCache();
    return { dari: dari.id, ke: ke.id, pindah: n };
  });
}

/** Normalisasi nama untuk mencari kembar: huruf kecil, tanpa tanda baca, ejaan umum disamakan. */
function normalNama148_(s) {
  return String(s || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/chiken/g, 'chicken').replace(/telor/g, 'telur').replace(/sauce|saos|sc\b/g, 'saus')
    .replace(/sambel/g, 'sambal').replace(/krispi|krispy|crispy/g, 'crispy').replace(/cah\b|ca'\s*|ca\b/g, 'tumis ').replace(/wotel/g, 'wortel').replace(/kol\b/g, 'kubis')
    .replace(/coselaw|coseslaw/g, 'coleslaw').replace(/vagetable|vegatable|vegetables/g, 'vegetable').replace(/black ?pa?pe?r/g, 'blackpepper').replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Pemeriksa mutu data bahan & bank menu (hanya membaca): gizi kosong/tidak wajar, kelompok kosong, kemungkinan kembar, hidangan tanpa bahan. */
function aBahanPeriksa(d, ctx) {
  var B = baca_('BAHAN', function (x) { return x.status !== 'NONAKTIF'; }), H = baca_('HIDANGAN', function (x) { return x.status !== 'NONAKTIF'; });
  var pakai = {}; baca_('HIDANGAN_BAHAN').forEach(function (x) { pakai[x.bahan_id] = (pakai[x.bahan_id] || 0) + 1; });
  var resep = {}; baca_('HIDANGAN_BAHAN').forEach(function (x) { resep[x.hidangan_id] = (resep[x.hidangan_id] || 0) + 1; });
  var masalah = [];
  B.forEach(function (b) {
    var e = angka_(b.energi), p = angka_(b.protein), l = angka_(b.lemak), k = angka_(b.karbo);
    var catat = function (jenis, ket) { masalah.push({ jenis: jenis, id: b.id, nama: b.nama, ket: ket, dipakai: pakai[b.id] || 0 }); };
    if (!b.kelompok) catat('KELOMPOK', 'Kelompok belum diisi');
    if (e > 950) catat('GIZI', 'Energi ' + e + ' kkal per 100 g tidak mungkin (maks. ±900)');
    else if (p + l + k > 101) catat('GIZI', 'Protein + lemak + karbohidrat melebihi 100 g per 100 g');
    else if (!e && !/garam|air\b|cuka|pewarna|baking|soda/i.test(b.nama)) catat('GIZI', 'Gizi belum diisi');
    if (/^air\b/i.test(b.nama) && e > 0) catat('GIZI', 'Air seharusnya 0 kkal');
    if (b.satuan_beli !== 'kg' && b.satuan_beli !== 'liter' && angka_(b.gram_per_satuan) >= 1000 && /pcs|butir|lembar|ekor/.test(b.satuan_beli)) catat('SATUAN', 'Berat per ' + b.satuan_beli + ' ' + b.gram_per_satuan + ' g, periksa');
  });
  // Kembar bahan (hanya yang jelas sama): nama sama setelah dinormalkan, salah satu bagian "a / b" sama dengan nama lain,
  // atau berbeda hanya karena kata keterangan umum (putih, segar, biasa, lokal, sapi untuk bakso). "Beras" ≠ "Tepung beras", "Jeruk" ≠ "Daun jeruk".
  var KET = ['putih', 'segar', 'biasa', 'lokal', 'kupas', 'curah'];
  var alias = function (nama) {
    var dasar = String(nama || '').toLowerCase().replace(/\(.*?\)/g, ' ');
    var bagian = [dasar, String(nama || '').toLowerCase().replace(/[()]/g, ' ')].concat(dasar.indexOf('/') >= 0 ? dasar.split('/') : []);
    var hasil = [];
    bagian.forEach(function (b) {
      var n = normalNama148_(b); if (!n) return;
      hasil.push(n);
      var tanpa = n.split(' ').filter(function (k) { return KET.indexOf(k) < 0; }).join(' ');
      if (tanpa && tanpa !== n) hasil.push(tanpa);
      if (/^bakso sapi$/.test(n)) hasil.push('bakso');
    });
    return hasil;
  };
  var al = B.map(function (b) { return alias(b.nama); });
  var induk = B.map(function (b, i) { return i; });
  var akar = function (i) { while (induk[i] !== i) { induk[i] = induk[induk[i]]; i = induk[i]; } return i; };
  var peta = {};
  al.forEach(function (daftar, i) { daftar.forEach(function (n) { if (peta[n] !== undefined) induk[akar(i)] = akar(peta[n]); else peta[n] = i; }); });
  var grup = {}; B.forEach(function (b, i) { (grup[akar(i)] = grup[akar(i)] || []).push(b); });
  var kembarB = Object.keys(grup).filter(function (k) { return grup[k].length > 1; }).map(function (k) { return grup[k].map(function (b) { return { id: b.id, nama: b.nama, dipakai: pakai[b.id] || 0 }; }); });
  var kelompokH = {};
  H.forEach(function (h) { var n = h.komponen + '|' + normalNama148_(h.nama); (kelompokH[n] = kelompokH[n] || []).push(h); });
  var kembarH = Object.keys(kelompokH).filter(function (k) { return kelompokH[k].length > 1; }).map(function (k) { return kelompokH[k].map(function (h) { return { id: h.id, nama: h.nama, bahan: resep[h.id] || 0 }; }); });
  return { masalah: masalah, kembarBahan: kembarB, kembarHidangan: kembarH,
    tanpaBahan: H.filter(function (h) { return !resep[h.id]; }).map(function (h) { return { id: h.id, nama: h.nama, komponen: h.komponen }; }),
    jumlah: { bahan: B.length, hidangan: H.length } };
}

if (typeof SIAP_INTI_ !== 'undefined' && SIAP_INTI_) daftarMenuBahan148_();
else { globalThis.ANTRE_MODUL_ = globalThis.ANTRE_MODUL_ || []; globalThis.ANTRE_MODUL_.push(daftarMenuBahan148_); }
