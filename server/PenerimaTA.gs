/**
 * 1.48 — Catatan alergi penerima manfaat dan pendataan ulang tahun ajaran baru.
 * Dimuat setelah Code.gs (pola ANTRE_MODUL_ di akhir berkas).
 */
var ALERGEN = [
  ['TELUR', 'Telur', /telur|telor|mayones|mayo\b|katsu|martabak|omlate|omelet|fuyunghai/i],
  ['SUSU', 'Susu & olahannya', /susu|keju|krimer|mentega|fla\b|vla\b|yogurt|butter|cream/i],
  ['KACANG', 'Kacang tanah', /kacang tanah|bumbu kacang|saus kacang|sauce kacang|selai kacang|gado|pecel|sambal kacang|sambel kacang|kacang bawang/i],
  ['KEDELAI', 'Kedelai (tahu, tempe, kecap)', /tahu|tempe|kecap|kedelai|edamame|tauco/i],
  ['IKAN', 'Ikan', /ikan|lele|nila|dori|tuna|tongkol|teri|bandeng|otak.otak/i],
  ['SEAFOOD', 'Udang & hasil laut', /udang|cumi|kerang|kepiting|rebon|terasi|saus tiram/i],
  ['GANDUM', 'Gandum / gluten', /terigu|roti|\bmi\b|mie|spaghetti|panir|pangsit|dimsum|lumpia|tepung bumbu|burger|hotdog|katsu|nugget/i],
  ['LAINNYA', 'Lainnya (tulis di catatan)', null]
];

function daftarPenerimaTA148_() {
  [{ k: 'alergi', l: 'Alergi', t: 't' }, { k: 'alergi_catatan', l: 'Catatan alergi', t: 't' },
   { k: 'ta_cek', l: 'Dikonfirmasi tahun ajaran', t: 't' }, { k: 'keluar_alasan', l: 'Alasan keluar', t: 't' }, { k: 'keluar_tanggal', l: 'Tanggal keluar', t: 'd' }]
    .forEach(function (k) { if (!SKEMA.PENERIMA.kolom.some(function (x) { return x.k === k.k; })) SKEMA.PENERIMA.kolom.push(k); });
  PENGATURAN_BAWAAN.TA_AKTIF = ['', 'Pendataan ulang · nama putaran yang berjalan (mis. Tahun ajaran 2027/2028); kosong = tidak ada putaran'];
  PENGATURAN_BAWAAN.TA_BATAS = ['', 'Pendataan ulang · batas tanggal PIC selesai mengonfirmasi penerima'];
  PENGATURAN_BAWAAN.TA_JENIS = ['', 'Pendataan ulang · instansi dalam putaran: SEMUA, SATDIK (sekolah), atau POSYANDU'];
  AKSI.alergi = { modul: null, tingkat: null, fn: aAlergi, publik: 0 };
  AKSI.tahunAjaran = { modul: null, tingkat: null, fn: aTahunAjaran, publik: 0 };
}

function kodeAlergi_(s) { return String(s || '').split(',').map(function (x) { return x.trim().toUpperCase(); }).filter(function (x) { return ALERGEN.some(function (a) { return a[0] === x; }); }); }
function namaAlergi_(kode) { var a = ALERGEN.filter(function (x) { return x[0] === kode; })[0]; return a ? a[1] : kode; }

/** Alergen yang dikandung menu pada satu tanggal: { KODE: ['Nama hidangan · bahan', ...] }. */
function alergenMenu_(tanggal) {
  var hasil = {};
  var mh = baca_('MENU_HARIAN', function (x) { return x.tanggal === tanggal && x.status !== 'DITOLAK'; })[0];
  if (!mh) return hasil;
  var H = peta_('HIDANGAN'), m = { isi: {} };
  baca_('PAKET_ISI', function (x) { return x.paket_id === mh.paket_id; }).forEach(function (x) { if (H[x.hidangan_id]) m.isi[x.komponen] = H[x.hidangan_id]; });
  var B = peta_('BAHAN'), resep = {};
  baca_('HIDANGAN_BAHAN').forEach(function (x) { (resep[x.hidangan_id] = resep[x.hidangan_id] || []).push(x.bahan_id); });
  Object.keys(m.isi).forEach(function (komp) {
    var h = m.isi[komp]; if (!h) return;
    var teks = [h.nama].concat((resep[h.id] || []).map(function (bid) { return (B[bid] || {}).nama || ''; }));
    ALERGEN.forEach(function (a) {
      if (!a[2]) return;
      var kena = teks.filter(function (t) { return a[2].test(t); });
      if (kena.length) (hasil[a[0]] = hasil[a[0]] || []).push(h.nama + (kena[0] !== h.nama ? ' (' + kena.filter(function (t) { return t !== h.nama; }).slice(0, 2).join(', ') + ')' : ''));
    });
  });
  return hasil;
}

/** d.aksi: definisi | daftar (instansi_id) | simpan | ringkas (tanggal) */
function aAlergi(d, ctx) {
  d = d || {};
  if (d.aksi === 'definisi') return { alergen: ALERGEN.map(function (a) { return { k: a[0], nama: a[1] }; }) };
  if (d.aksi === 'daftar') {
    bolehInstansi_(ctx, d.instansi_id, 'LIHAT');
    return { baris: baca_('PENERIMA', function (x) { return x.instansi_id === d.instansi_id; }).map(function (x) {
      return { id: x.id, nama: x.nama_lengkap, kategori: x.kategori, sub: x.sub_kategori, menerima: x.menerima === 'YA', alergi: kodeAlergi_(x.alergi), catatan: x.alergi_catatan || '' };
    }).sort(function (a, b) { return (b.alergi.length - a.alergi.length) || a.nama.localeCompare(b.nama); }), alergen: ALERGEN.map(function (a) { return { k: a[0], nama: a[1] }; }) };
  }
  if (d.aksi === 'simpan') {
    var p = cari_('PENERIMA', d.id); if (!p) throw galat_('TIDAK_ADA', 'Penerima tidak ditemukan.');
    bolehInstansi_(ctx, p.instansi_id, 'UBAH');
    var kode = kodeAlergi_(Array.isArray(d.alergi) ? d.alergi.join(',') : d.alergi);
    var cat = String(d.catatan || '').trim().slice(0, 200);
    if (kode.indexOf('LAINNYA') >= 0 && !cat) throw galat_('ISIAN', 'Tulis alergi lainnya di catatan.');
    denganKunci_(function () { ubah_('PENERIMA', p.id, { alergi: kode.join(','), alergi_catatan: cat }, ctx, true); audit_(ctx, 'ALERGI', 'PENERIMA', p.id, { jumlah: kode.length }); });
    return { id: p.id, alergi: kode, catatan: cat };
  }
  if (d.aksi === 'ringkas') {
    // Dapur (MENU/GUDANG) & pengelola penerima: per instansi, berapa yang alergi dan apakah menu hari itu mengandung alergennya.
    var bolehNama = TINGKAT[ctx.hak.PENERIMA.tingkat] >= 1;
    var dapur = (TINGKAT[ctx.hak.MENU.tingkat] >= 1 && ctx.hak.MENU.cakupan === 'SEMUA') || (TINGKAT[ctx.hak.GUDANG.tingkat] >= 1 && ctx.hak.GUDANG.cakupan === 'SEMUA');
    if (!bolehNama && !dapur) throw galat_('AKSES', 'Anda tidak punya izin untuk ini.');
    var tgl = /^\d{4}-\d{2}-\d{2}$/.test(d.tanggal || '') ? d.tanggal : hariIni_();
    var menu = alergenMenu_(tgl), ins = peta_('INSTANSI');
    var batasIns = ctx.hak.PENERIMA.cakupan === 'INSTANSI' ? ctx.instansiIds : null;
    var per = {};
    baca_('PENERIMA', function (x) { return x.alergi && x.menerima === 'YA' && (!batasIns || batasIns.indexOf(x.instansi_id) >= 0); }).forEach(function (x) {
      var kode = kodeAlergi_(x.alergi); if (!kode.length) return;
      var g = per[x.instansi_id] = per[x.instansi_id] || { instansi_id: x.instansi_id, instansi: (ins[x.instansi_id] || {}).nama || '', jumlah: 0, bentrok: 0, orang: [] };
      var bentrok = kode.filter(function (k) { return menu[k]; });
      g.jumlah++; if (bentrok.length) g.bentrok++;
      g.orang.push({ nama: bolehNama ? x.nama_lengkap : '', sub: x.sub_kategori, alergi: kode.map(namaAlergi_), catatan: x.alergi_catatan || '', bentrok: bentrok.map(function (k) { return namaAlergi_(k) + ': ' + menu[k].join(', '); }) });
    });
    var daftar = Object.keys(per).map(function (k) { return per[k]; }).sort(function (a, b) { return b.bentrok - a.bentrok || a.instansi.localeCompare(b.instansi); });
    return { tanggal: tgl, menuAlergen: Object.keys(menu).map(function (k) { return { k: k, nama: namaAlergi_(k), hidangan: menu[k] }; }), instansi: daftar,
      total: daftar.reduce(function (s, x) { return s + x.jumlah; }, 0), totalBentrok: daftar.reduce(function (s, x) { return s + x.bentrok; }, 0), bolehNama: bolehNama };
  }
  throw galat_('ISIAN', 'Aksi tidak dikenal.');
}

/** Sub-kategori kelas berikutnya; '' bila kelas akhir (calon lulus) atau bukan kelas bernomor. */
function kelasBerikut_(sub) {
  var m = String(sub || '').match(/^([a-z]+\d*)-kelas-(\d+)$/i); if (!m) return '';
  var kode = m[1] + '-kelas-' + (Number(m[2]) + 1);
  return BNBA_SUBKAT.some(function (x) { return x[0].toLowerCase() === kode.toLowerCase(); }) ? kode : '';
}
function namaKelas_(sub) { var x = BNBA_SUBKAT.filter(function (s) { return s[0].toLowerCase() === String(sub || '').toLowerCase(); })[0]; return x ? x[1] + ' ' + x[2] : (sub || ''); }
function siswaTA_(x) { return x.kategori !== 'GURU' && x.kategori !== 'TENDIK' && !/^pos/i.test(x.sub_kategori || '') && x.kategori !== 'POS' && x.kategori !== 'POSYANDU'; }

/** 1.49.1: saran pemeriksaan per penerima (Posyandu & kelas akhir). Tidak mengubah data. */
function saranUlang_(x) {
  var kini = hariIni_(), sub = String(x.sub_kategori || '').toLowerCase(), m;
  if (/balita/.test(sub)) { m = bulanAntara_(x.tanggal_lahir, kini); if (m !== null && m >= 60) return { kode: 'USIA_LEBIH', teks: 'Usia ' + Math.floor(m / 12) + ' th, lewat usia balita' }; }
  if (/menyusui/.test(sub)) { m = bulanAntara_(x.tanggal_lahir_anak, kini); if (m !== null && m >= 24) return { kode: 'SELESAI_MENYUSUI', teks: 'Anak sudah ' + m + ' bulan' }; }
  if (/hamil/.test(sub)) { m = bulanAntara_(x.hpht, kini); if (m !== null && m >= 10) return { kode: 'MELAHIRKAN', teks: 'HPHT ' + m + ' bln lalu: ubah ke ibu menyusui bila sudah melahirkan' }; }
  if (/-kelas-\d+$/.test(sub) && !kelasBerikut_(x.sub_kategori)) return { kode: 'LULUS', teks: 'Kelas akhir: calon lulus' };
  return null;
}
var ALASAN_KELUAR = [['LULUS', 'Lulus'], ['PINDAH', 'Pindah'], ['BERHENTI', 'Berhenti'], ['USIA_LEBIH', 'Lewat usia balita'], ['SELESAI_MENYUSUI', 'Selesai menyusui'], ['MENINGGAL', 'Meninggal'], ['LAINNYA', 'Lainnya']];
function jenisUlang_() { var j = String(nilaiPengaturan_('TA_JENIS') || 'SEMUA').toUpperCase(); return ['SATDIK', 'POSYANDU'].indexOf(j) >= 0 ? j : 'SEMUA'; }
function dalamPutaran_(ins, jenis) { return ins && ins.status === 'AKTIF' && (jenis === 'SEMUA' || ins.jenis === jenis); }
function namaKategoriUlang_(x) { return /^pos/i.test(x.sub_kategori || '') ? namaSubkat_('', x.sub_kategori) : namaKelas_(x.sub_kategori); }
/** Membuka/mengunci pendataan instansi dalam putaran (dipakai mulai & tutup). */
function aturPendataanPutaran_(jenis, status, sampai, ket, ctx) {
  var ins = baca_('INSTANSI', function (x) { return dalamPutaran_(x, jenis); });
  ins.forEach(function (x) { ubah_('INSTANSI', x.id, { pendataan: status, pendataan_sampai: status === 'DIBUKA' ? (sampai || '') : '', pendataan_ket: ket || '' }, ctx); });
  return ins;
}

/**
 * Pendataan ulang (1.48 tahun ajaran → 1.49.1 untuk semua instansi: sekolah & Posyandu).
 * Satu putaran: Admin memulai (label, jenis instansi, batas) → pendataan instansi itu DIBUKA → PIC menandai tiap penerima Tetap/Keluar
 * (siswa naik kelas otomatis; Posyandu diberi saran: lewat usia balita, selesai menyusui, sudah melahirkan) dan menambah yang baru →
 * Admin menutup → pendataan DIKUNCI. Data lama tidak dihapus: yang keluar hanya berhenti menerima (menerima kosong + alasan + tanggal).
 * d.aksi: status | mulai | daftar | tandai | tutup
 */
function aTahunAjaran(d, ctx) {
  d = d || {};
  var ta = String(nilaiPengaturan_('TA_AKTIF') || ''), batas = String(nilaiPengaturan_('TA_BATAS') || ''), jenis = jenisUlang_();
  var kelola = ctx.admin || (TINGKAT[ctx.hak.PENERIMA.tingkat] >= 2 && ctx.hak.PENERIMA.cakupan === 'SEMUA');
  if (!d.aksi || d.aksi === 'status') {
    if (TINGKAT[ctx.hak.PENERIMA.tingkat] < 1) throw galat_('AKSES', 'Anda tidak punya izin untuk ini.');
    var ins = baca_('INSTANSI', function (x) { return x.status === 'AKTIF' && (!ta || dalamPutaran_(x, jenis)) && (ctx.hak.PENERIMA.cakupan !== 'INSTANSI' || ctx.instansiIds.indexOf(x.id) >= 0); });
    var pen = baca_('PENERIMA');
    return { ta: ta, batas: batas, jenis: jenis, kelola: kelola, saran: saranTA_(), alasan: ALASAN_KELUAR.map(function (a) { return { k: a[0], nama: a[1] }; }), instansi: ins.map(function (i) {
      var s = pen.filter(function (x) { return x.instansi_id === i.id; }), aktif = s.filter(function (x) { return x.menerima === 'YA'; });
      return { id: i.id, nama: i.nama, jenisIns: i.jenis, aktif: aktif.length, siswa: aktif.length, sudah: ta ? s.filter(function (x) { return x.ta_cek === ta; }).length : 0,
        keluar: ta ? s.filter(function (x) { return x.ta_cek === ta && x.menerima !== 'YA'; }).length : 0,
        perlu: aktif.filter(function (x) { return saranUlang_(x); }).length, terbuka: pendataanTerbuka_(i), pendataan: i.pendataan || '',
        kelasAkhir: aktif.filter(function (x) { return /-kelas-\d+$/.test(x.sub_kategori || '') && !kelasBerikut_(x.sub_kategori); }).length };
    }).sort(function (a, b) { return a.jenisIns.localeCompare(b.jenisIns) || a.nama.localeCompare(b.nama); }) };
  }
  if (d.aksi === 'mulai') {
    if (!kelola) throw galat_('AKSES', 'Hanya Admin / pengelola penerima manfaat.');
    if (ta) throw galat_('GANDA', 'Masih ada putaran "' + ta + '". Tutup dulu sebelum memulai yang baru.');
    var t = String(d.ta || '').trim(); if (t.length < 4) throw galat_('ISIAN', 'Beri nama putaran, mis. "Tahun ajaran 2027/2028" atau "Posyandu Juli 2027".');
    if (d.batas && !/^\d{4}-\d{2}-\d{2}$/.test(d.batas)) throw galat_('ISIAN', 'Tanggal batas tidak valid.');
    var j = ['SATDIK', 'POSYANDU'].indexOf(String(d.jenis || '').toUpperCase()) >= 0 ? String(d.jenis).toUpperCase() : 'SEMUA';
    var dibuka = [];
    denganKunci_(function () {
      simpanPengaturanNilai148_('TA_AKTIF', t.slice(0, 60), ctx); simpanPengaturanNilai148_('TA_BATAS', d.batas || '', ctx); simpanPengaturanNilai148_('TA_JENIS', j, ctx);
      dibuka = aturPendataanPutaran_(j, 'DIBUKA', d.batas || '', t, ctx);
      audit_(ctx, 'PENDATAAN_ULANG_MULAI', 'INSTANSI', '', { putaran: t, jenis: j, instansi: dibuka.length, batas: d.batas || '' });
    });
    try {
      var ids = dibuka.map(function (x) { return x.id; });
      var pic = baca_('PIC_INSTANSI', function (p) { return p.status === 'AKTIF' && ids.indexOf(p.instansi_id) >= 0; }).map(function (p) { return p.orang_id; });
      beritahu_(akunOrang_(pic), 'Pendataan ulang: ' + t, 'Mohon tandai penerima yang masih berhak (Tetap) dan yang keluar, lalu tambahkan yang baru' + (d.batas ? ' paling lambat ' + tglPanjang_(d.batas) : '') + '.', '#/penerima/tahunajaran');
    } catch (e) { diam_(e, 'ulang.beritahu'); }
    return { ta: t, batas: d.batas || '', jenis: j, dibuka: dibuka.length };
  }
  if (d.aksi === 'daftar') {
    bolehInstansi_(ctx, d.instansi_id, 'LIHAT');
    var insD = cari_('INSTANSI', d.instansi_id) || {};
    return { ta: ta, batas: batas, posyandu: insD.jenis === 'POSYANDU', alasan: ALASAN_KELUAR.map(function (a) { return { k: a[0], nama: a[1] }; }),
      baris: baca_('PENERIMA', function (x) { return x.instansi_id === d.instansi_id; }).map(function (x) {
        var lanjut = siswaTA_(x) ? kelasBerikut_(x.sub_kategori) : '', sr = x.menerima === 'YA' ? saranUlang_(x) : null;
        return { id: x.id, nama: x.nama_lengkap, sub: x.sub_kategori, kelas: namaKategoriUlang_(x), kelasBaru: lanjut ? namaKelas_(lanjut) : '', kelasAkhir: !!(sr && sr.kode === 'LULUS'),
          saran: sr, menerima: x.menerima === 'YA', sudah: !!ta && x.ta_cek === ta, keluar_alasan: x.keluar_alasan || '' };
      }).sort(function (a, b) { return (b.saran ? 1 : 0) - (a.saran ? 1 : 0) || String(a.sub).localeCompare(String(b.sub)) || a.nama.localeCompare(b.nama); }) };
  }
  if (d.aksi === 'tandai') {
    if (!ta) throw galat_('ISIAN', 'Belum ada putaran pendataan ulang. Admin memulainya di Penerima manfaat › Pendataan ulang.');
    bolehInstansi_(ctx, d.instansi_id, 'UBAH');
    if (!dalamPutaran_(cari_('INSTANSI', d.instansi_id), jenis)) throw galat_('ISIAN', 'Instansi ini tidak termasuk putaran "' + ta + '".');
    var naik = d.naikKelas !== false, n = { tetap: 0, keluar: 0, naik: 0 };
    var semua = {}; baca_('PENERIMA', function (x) { return x.instansi_id === d.instansi_id; }).forEach(function (x) { semua[x.id] = x; });
    var kodeAl = ALASAN_KELUAR.map(function (a) { return a[0]; });
    denganKunci_(function () {
      (d.tetap || []).forEach(function (id) {
        var x = semua[id]; if (!x) return;
        var patch = { ta_cek: ta, menerima: 'YA', keluar_alasan: '', keluar_tanggal: '' };
        if (naik && x.ta_cek !== ta && siswaTA_(x)) { var lj = kelasBerikut_(x.sub_kategori); if (lj) { patch.sub_kategori = lj; n.naik++; } }
        ubah_('PENERIMA', id, patch, ctx, true); n.tetap++;
      });
      (d.keluar || []).forEach(function (k) {
        var x = semua[k.id]; if (!x) return;
        var al = kodeAl.indexOf(k.alasan) >= 0 ? k.alasan : 'LAINNYA';
        ubah_('PENERIMA', k.id, { ta_cek: ta, menerima: '', keluar_alasan: al, keluar_tanggal: hariIni_() }, ctx, true); n.keluar++;
      });
      audit_(ctx, 'PENDATAAN_ULANG', 'PENERIMA', d.instansi_id, { putaran: ta, tetap: n.tetap, keluar: n.keluar, naik: n.naik });
    });
    return n;
  }
  if (d.aksi === 'tutup') {
    if (!kelola) throw galat_('AKSES', 'Hanya Admin / pengelola penerima manfaat.');
    if (!ta) throw galat_('ISIAN', 'Tidak ada putaran yang berjalan.');
    var dalam = {}; baca_('INSTANSI', function (x) { return dalamPutaran_(x, jenis); }).forEach(function (x) { dalam[x.id] = 1; });
    var belum = baca_('PENERIMA', function (x) { return dalam[x.instansi_id] && x.menerima === 'YA' && x.ta_cek !== ta; });
    var nonaktif = 0, dikunci = 0;
    denganKunci_(function () {
      if (d.nonaktifkanBelum) belum.forEach(function (x) { ubah_('PENERIMA', x.id, { menerima: '', keluar_alasan: 'TIDAK_DIKONFIRMASI', keluar_tanggal: hariIni_() }, ctx, true); nonaktif++; });
      if (d.kunci !== false) dikunci = aturPendataanPutaran_(jenis, 'DIKUNCI', '', '', ctx).length;
      simpanPengaturanNilai148_('TA_AKTIF', '', ctx); simpanPengaturanNilai148_('TA_BATAS', '', ctx); simpanPengaturanNilai148_('TA_JENIS', '', ctx);
      audit_(ctx, 'PENDATAAN_ULANG_TUTUP', 'PENERIMA', '', { putaran: ta, belum: belum.length, nonaktif: nonaktif, dikunci: dikunci });
    });
    return { ta: ta, belum: belum.length, nonaktif: nonaktif, dikunci: dikunci };
  }
  throw galat_('ISIAN', 'Aksi tidak dikenal.');
}

/** Usulan tahun ajaran berikut: Juli ganti tahun ajaran. */
function saranTA_() { var t = hariIni_(), y = Number(t.slice(0, 4)), bln = Number(t.slice(5, 7)); var a = bln >= 5 ? y : y - 1; return a + '/' + (a + 1); }

function simpanPengaturanNilai148_(kunci, nilai, ctx) {
  var ada = baca_('PENGATURAN', function (x) { return x.kunci === kunci; })[0];
  if (ada) ubah_('PENGATURAN', ada.id, { nilai: nilai }, ctx);
  else tambah_('PENGATURAN', { kunci: kunci, nilai: nilai, keterangan: (PENGATURAN_BAWAAN[kunci] || ['', ''])[1] }, ctx);
  kosongkanCache();
}

if (typeof SIAP_INTI_ !== 'undefined' && SIAP_INTI_) daftarPenerimaTA148_();
else { globalThis.ANTRE_MODUL_ = globalThis.ANTRE_MODUL_ || []; globalThis.ANTRE_MODUL_.push(daftarPenerimaTA148_); }
