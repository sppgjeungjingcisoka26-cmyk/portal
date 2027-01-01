/**
 * 1.51 — DAFTAR PERIKSA (ala Timemark): templat langkah (foto / teks / ya-tidak / angka / pilihan), jadwal patroli,
 * laporan satu kali kirim. Foto TIDAK disimpan di portal: yang dicatat hanya status, isian, catatan, dan sidik
 * (SHA-256 & dHash) foto/laporan supaya bisa dicek keasliannya lewat kode di #/bukti/<kode>. Dimuat setelah Code.gs.
 */
var JENIS_LANGKAH = ['FOTO', 'TEKS', 'YATIDAK', 'ANGKA', 'PILIH'];
var HARI_PERIKSA = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];

function daftarPeriksa151_() {
  skema_('TEMPLAT_PERIKSA', { awalan: 'TPR', kolom: [
    { k: 'id' }, { k: 'nama', t: 't', w: 1 }, { k: 'ikon', t: 't' }, { k: 'keterangan', t: 'tp', maks: 500 },
    { k: 'langkah', t: 'tp', maks: 20000 }, { k: 'peran', t: 't' }, { k: 'jadwal', t: 'tp', maks: 1000 }, { k: 'hari', t: 't' },
    { k: 'toleransi_menit', t: 'n' }, { k: 'pengingat', t: 'p', p: ['YA', 'TIDAK'], bawaan: 'YA' }, { k: 'urutan', t: 'n' },
    { k: 'status', t: 'p', p: ['AKTIF', 'NONAKTIF'], bawaan: 'AKTIF' }
  ] });
  skema_('LAPORAN_PERIKSA', { awalan: 'LPR', kolom: [
    { k: 'id' }, { k: 'kode', t: 't', w: 1 }, { k: 'templat_id', t: 't' }, { k: 'nama_templat', t: 't' },
    { k: 'orang_id', t: 't' }, { k: 'nama', t: 't' }, { k: 'divisi', t: 't' },
    { k: 'tanggal', t: 't' }, { k: 'waktu', t: 't' }, { k: 'waktu_sumber', t: 'p', p: ['SERVER', 'HP'], bawaan: 'SERVER' }, { k: 'mulai', t: 't' },
    { k: 'slot', t: 't' }, { k: 'ketepatan', t: 'p', p: ['TEPAT', 'TERLAMBAT', 'DI_LUAR_JADWAL'], bawaan: 'DI_LUAR_JADWAL' },
    { k: 'lat', t: 'n' }, { k: 'lng', t: 'n' }, { k: 'akurasi', t: 'n' }, { k: 'alamat', t: 'tp', maks: 300 },
    { k: 'isian', t: 'tp', maks: 20000 }, { k: 'jumlah_foto', t: 'n' }, { k: 'masalah', t: 'n' }, { k: 'catatan', t: 'tp', maks: 1000 },
    { k: 'sha256', t: 'tp', maks: 12000 }, { k: 'dhash', t: 'tp', maks: 4000 },
    { k: 'status', t: 'p', p: ['AKTIF', 'DICABUT'], bawaan: 'AKTIF' }, { k: 'alasan_cabut', t: 't' }
  ], unik: [['kode']] });
  ['TEMPLAT_PERIKSA', 'LAPORAN_PERIKSA'].forEach(function (t) { if (KELOMPOK_DB.OPERASIONAL.tabel.indexOf(t) < 0) KELOMPOK_DB.OPERASIONAL.tabel.push(t); });
  if (typeof KET_TABEL !== 'undefined') {
    KET_TABEL.TEMPLAT_PERIKSA = 'Daftar periksa · templat langkah (foto/teks/ya-tidak/angka/pilihan), peran pengisi, jadwal patroli.';
    KET_TABEL.LAPORAN_PERIKSA = 'Daftar periksa · laporan terkirim: status, isian, catatan, ketepatan jadwal, sidik foto (foto tidak disimpan).';
  }
  var B = PENGATURAN_BAWAAN;
  B.PERIKSA_AKTIF = ['YA', 'Daftar periksa · aktifkan daftar periksa & patroli terjadwal (YA/TIDAK)'];
  B.PERIKSA_TOLERANSI_MENIT = ['30', 'Daftar periksa · toleransi jadwal bawaan (menit sebelum/sesudah jam patroli dianggap tepat waktu)'];
  B.PERIKSA_INGATKAN_ADMIN = ['YA', 'Daftar periksa · beri tahu Admin bila patroli terjadwal terlewat (YA/TIDAK)'];
  AKSI.periksa = { modul: null, tingkat: null, fn: aPeriksa151, publik: 0 };
}

// ---------- dasar ----------
function aktifPeriksa151_() { return String(nilaiPengaturan_('PERIKSA_AKTIF') || 'YA').toUpperCase() !== 'TIDAK'; }
function langkahTemplat151_(t) { try { var a = JSON.parse(t.langkah || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function jadwalTemplat151_(t) {
  return String(t.jadwal || '').split(/[,;\s]+/).map(function (x) { var m = x.match(/^(\d{1,2})[:.](\d{2})$/); return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? ('0' + Number(m[1])).slice(-2) + ':' + m[2] : ''; })
    .filter(Boolean).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort();
}
function bolehIsiTemplat151_(t, ctx) {
  if (ctx.admin) return true;
  var p = String(t.peran || '').toUpperCase().split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  if (!p.length) return true;
  return (ctx.peran || []).some(function (x) { return p.indexOf(String(x.kode || x).toUpperCase()) >= 0; });
}
function hariBerlaku151_(t, tgl) {
  var h = String(t.hari || '').toUpperCase().split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  if (!h.length) return true;
  return h.indexOf(HARI_PERIKSA[new Date(tgl + 'T00:00:00Z').getUTCDay()]) >= 0;
}
function menitDari151_(w) { var d = new Date(String(w).replace(' ', 'T').slice(0, 16) + ':00Z'); return d.getTime() / 60000; }
function tolTemplat151_(t) { var x = Number(t.toleransi_menit); return isFinite(x) && x > 0 ? Math.min(180, x) : angka_(nilaiPengaturan_('PERIKSA_TOLERANSI_MENIT') || 30); }
function geserTgl151_(tgl, n) { var d = new Date(tgl + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

/** Slot jadwal sebuah templat pada satu tanggal, lengkap dengan laporan yang mengisinya dan statusnya saat ini. */
function slotHari151_(t, tgl, laporan, kini) {
  if (!hariBerlaku151_(t, tgl)) return [];
  var tol = tolTemplat151_(t), mk = menitDari151_(kini), dibuat = t.dibuat_pada ? menitDari151_(t.dibuat_pada) : 0;
  return jadwalTemplat151_(t).map(function (j) {
    var slot = tgl + ' ' + j, ms = menitDari151_(slot);
    var l = laporan.filter(function (x) { return x.templat_id === t.id && x.slot === slot && x.status !== 'DICABUT'; })[0];
    var st = l ? (l.ketepatan === 'TERLAMBAT' ? 'TERLAMBAT' : 'SELESAI') : mk < ms - tol ? 'NANTI' : mk <= ms + tol ? 'SEKARANG' : ms + tol < dibuat ? 'SEBELUM' : 'TERLEWAT';   // SEBELUM: jadwal sebelum templat dibuat, tidak dihitung
    return { slot: slot, jam: j, status: st, kode: l ? l.kode : '', nama: l ? l.nama : '', waktu: l ? String(l.waktu).slice(11, 16) : '', masalah: l ? Number(l.masalah) || 0 : 0 };
  });
}
/** Tentukan slot & ketepatan untuk laporan yang dikirim pada waktu w. */
function tentukanSlot151_(t, w) {
  var tgl = w.slice(0, 10), tol = tolTemplat151_(t), mw = menitDari151_(w);
  var sudah = baca_('LAPORAN_PERIKSA', function (x) { return x.templat_id === t.id && x.status !== 'DICABUT' && x.slot; }).map(function (x) { return x.slot; });
  var dibuat = t.dibuat_pada ? menitDari151_(t.dibuat_pada) : 0;
  var calon = [];
  [geserTgl151_(tgl, -1), tgl, geserTgl151_(tgl, 1)].forEach(function (d) {
    if (!hariBerlaku151_(t, d)) return;
    jadwalTemplat151_(t).forEach(function (j) { var s = d + ' ' + j, m = menitDari151_(s); if (sudah.indexOf(s) < 0 && m + tol >= dibuat) calon.push({ slot: s, m: m }); });
  });
  if (!calon.length) return { slot: '', ketepatan: 'DI_LUAR_JADWAL' };
  var tepat = calon.filter(function (c) { return Math.abs(mw - c.m) <= tol; }).sort(function (a, b) { return Math.abs(mw - a.m) - Math.abs(mw - b.m); })[0];
  if (tepat) return { slot: tepat.slot, ketepatan: 'TEPAT' };
  // terlambat: slot terakhir yang sudah lewat toleransi, paling lama 3 jam sesudahnya
  var telat = calon.filter(function (c) { return mw > c.m + tol && mw <= c.m + tol + 180; }).sort(function (a, b) { return b.m - a.m; })[0];
  if (telat) return { slot: telat.slot, ketepatan: 'TERLAMBAT' };
  return { slot: '', ketepatan: 'DI_LUAR_JADWAL' };
}
function templatRingkas151_(t) {
  return { id: t.id, nama: t.nama, ikon: t.ikon || '', keterangan: t.keterangan || '', langkah: langkahTemplat151_(t), peran: t.peran || '', jadwal: jadwalTemplat151_(t).join(','),
    hari: t.hari || '', toleransi_menit: Number(t.toleransi_menit) || '', pengingat: t.pengingat || 'YA', urutan: Number(t.urutan) || 0, status: t.status || 'AKTIF' };
}
function bersihkanLangkah151_(arr) {
  if (!Array.isArray(arr) || !arr.length) throw galat_('ISIAN', 'Tambahkan minimal satu langkah.');
  if (arr.length > 40) throw galat_('ISIAN', 'Paling banyak 40 langkah.');
  return arr.map(function (l, i) {
    var jenis = JENIS_LANGKAH.indexOf(String(l.jenis || '').toUpperCase()) >= 0 ? String(l.jenis).toUpperCase() : 'TEKS';
    var judul = String(l.judul || '').trim().slice(0, 80); if (!judul) throw galat_('ISIAN', 'Langkah ' + (i + 1) + ' belum diberi nama.');
    var o = { id: String(l.id || ('L' + (i + 1) + Math.random().toString(36).slice(2, 6))).replace(/[^\w-]/g, '').slice(0, 20), judul: judul, jenis: jenis, wajib: !!l.wajib };
    if (l.petunjuk) o.petunjuk = String(l.petunjuk).slice(0, 160);
    if (jenis === 'FOTO') { o.min = Math.max(1, Math.min(10, Number(l.min) || 1)); o.maks = Math.max(o.min, Math.min(20, Number(l.maks) || 6)); }
    if (jenis === 'ANGKA') { o.satuan = String(l.satuan || '').slice(0, 12); if (l.batasMin !== '' && l.batasMin != null && isFinite(Number(l.batasMin))) o.batasMin = Number(l.batasMin); if (l.batasMaks !== '' && l.batasMaks != null && isFinite(Number(l.batasMaks))) o.batasMaks = Number(l.batasMaks); }
    if (jenis === 'YATIDAK') { o.ya = String(l.ya || 'Ya').slice(0, 20); o.tidak = String(l.tidak || 'Tidak').slice(0, 20); o.masalahBila = l.masalahBila === 'YA' ? 'YA' : 'TIDAK'; }
    if (jenis === 'PILIH') { o.opsi = (Array.isArray(l.opsi) ? l.opsi : String(l.opsi || '').split(',')).map(function (x) { return String(x).trim().slice(0, 40); }).filter(Boolean).slice(0, 12); if (o.opsi.length < 2) throw galat_('ISIAN', 'Langkah "' + judul + '" butuh minimal 2 pilihan.'); }
    return o;
  });
}

// ---------- contoh templat ----------
var CONTOH_PERIKSA151 = [
  { nama: 'Patroli keamanan', ikon: 'perisai', keterangan: 'Foto setiap area sesuai jadwal; satu laporan untuk semua area.', peran: 'PETUGAS_ABSEN', jadwal: '06:00,08:00,10:00,12:00,14:00,16:00,18:00,20:00,22:00,00:00,02:00,04:00',
    langkah: [{ judul: 'Gerbang depan', jenis: 'FOTO', wajib: true }, { judul: 'Area dapur & produksi', jenis: 'FOTO', wajib: true }, { judul: 'Gudang & area belakang', jenis: 'FOTO', wajib: true },
      { judul: 'Semua area aman?', jenis: 'YATIDAK', wajib: true, ya: 'Aman', tidak: 'Ada masalah' }, { judul: 'Catatan', jenis: 'TEKS' }] },
  { nama: 'Sebelum & sesudah', ikon: 'kamera', keterangan: 'Bukti pekerjaan: kondisi sebelum dan sesudah dikerjakan.', peran: '', jadwal: '',
    langkah: [{ judul: 'Lokasi kerja', jenis: 'TEKS', wajib: true }, { judul: 'Sebelum', jenis: 'FOTO', wajib: true }, { judul: 'Sesudah', jenis: 'FOTO', wajib: true }, { judul: 'Catatan', jenis: 'TEKS' }] },
  { nama: 'Cek area kerja', ikon: 'gudang', keterangan: 'Kebersihan & kesiapan area sebelum/sesudah shift.', peran: '', jadwal: '',
    langkah: [{ judul: 'Area masak', jenis: 'FOTO', wajib: true }, { judul: 'Area cuci ompreng', jenis: 'FOTO', wajib: true }, { judul: 'Lantai & saluran bersih?', jenis: 'YATIDAK', wajib: true },
      { judul: 'Sampah sudah dibuang?', jenis: 'YATIDAK', wajib: true }, { judul: 'Suhu chiller', jenis: 'ANGKA', satuan: '°C', batasMaks: 5 }, { judul: 'Catatan', jenis: 'TEKS' }] },
  { nama: 'Penerimaan barang', ikon: 'gudang', keterangan: 'Cek barang datang dari pemasok.', peran: '', jadwal: '',
    langkah: [{ judul: 'Nama pemasok', jenis: 'TEKS', wajib: true }, { judul: 'Foto barang', jenis: 'FOTO', wajib: true, maks: 10 }, { judul: 'Foto nota / surat jalan', jenis: 'FOTO', wajib: true },
      { judul: 'Jumlah sesuai pesanan?', jenis: 'YATIDAK', wajib: true, ya: 'Sesuai', tidak: 'Tidak sesuai' }, { judul: 'Kondisi barang', jenis: 'PILIH', wajib: true, opsi: 'Baik,Sebagian rusak,Ditolak' },
      { judul: 'Suhu (bahan dingin)', jenis: 'ANGKA', satuan: '°C' }, { judul: 'Catatan', jenis: 'TEKS' }] },
  { nama: 'Servis peralatan', ikon: 'pengaturan', keterangan: 'Perbaikan/perawatan alat dapur.', peran: '', jadwal: '',
    langkah: [{ judul: 'Nama alat', jenis: 'TEKS', wajib: true }, { judul: 'Foto sebelum', jenis: 'FOTO', wajib: true }, { judul: 'Tindakan', jenis: 'TEKS', wajib: true },
      { judul: 'Foto sesudah', jenis: 'FOTO', wajib: true }, { judul: 'Alat berfungsi?', jenis: 'YATIDAK', wajib: true }] }
];

// ---------- aksi ----------
function aPeriksa151(d, ctx) {
  var aksi = d.aksi || 'daftar';
  if (!aktifPeriksa151_() && !ctx.admin) throw galat_('AKSES', 'Daftar periksa belum diaktifkan Admin.');
  if (typeof bolehBukti150_ === 'function' && !bolehBukti150_(ctx) && !ctx.admin) throw galat_('AKSES', 'Daftar periksa tidak aktif untuk akun Anda. Hubungi Admin.');
  var kini = typeof waktuDetik150_ === 'function' ? waktuDetik150_() : sekarang_(), tgl = kini.slice(0, 10);

  if (aksi === 'daftar') {
    var semua = baca_('TEMPLAT_PERIKSA').sort(function (a, b) { return (Number(a.urutan) || 0) - (Number(b.urutan) || 0) || String(a.nama).localeCompare(String(b.nama)); });
    var tampil = semua.filter(function (t) { return ctx.admin || (t.status !== 'NONAKTIF' && bolehIsiTemplat151_(t, ctx)); });
    var ids = {}; tampil.forEach(function (t) { ids[t.id] = 1; });
    var dari = geserTgl151_(tgl, -1);
    var lap = baca_('LAPORAN_PERIKSA', function (x) { return ids[x.templat_id] && String(x.tanggal) >= dari; });
    return {
      waktu: kini, admin: !!ctx.admin,
      templat: tampil.map(function (t) {
        var r = templatRingkas151_(t); r.slot = t.status === 'NONAKTIF' ? [] : slotHari151_(t, tgl, lap, kini);
        r.hariIni = lap.filter(function (x) { return x.templat_id === t.id && x.tanggal === tgl && x.status !== 'DICABUT'; }).length;
        r.boleh = bolehIsiTemplat151_(t, ctx);
        return r;
      }),
      peran: ctx.admin ? baca_('PERAN').map(function (p) { return { kode: p.kode, nama: p.nama }; }) : null
    };
  }
  if (aksi === 'templatSimpan') {
    if (!ctx.admin) throw galat_('AKSES', 'Hanya Admin yang boleh mengubah templat daftar periksa.');
    var t0 = d.templat || {}, nama = String(t0.nama || '').trim().slice(0, 80);
    if (!nama) throw galat_('ISIAN', 'Isi nama daftar periksa.');
    var data = { nama: nama, ikon: String(t0.ikon || '').slice(0, 20), keterangan: String(t0.keterangan || '').slice(0, 500), langkah: JSON.stringify(bersihkanLangkah151_(t0.langkah)),
      peran: String(t0.peran || '').toUpperCase().split(',').map(function (x) { return x.trim(); }).filter(Boolean).join(','),
      jadwal: jadwalTemplat151_({ jadwal: t0.jadwal }).join(','), hari: String(t0.hari || '').toUpperCase().split(',').map(function (x) { return x.trim(); }).filter(function (x) { return HARI_PERIKSA.indexOf(x) >= 0; }).join(','),
      toleransi_menit: Math.max(0, Math.min(180, Number(t0.toleransi_menit) || 0)) || '', pengingat: t0.pengingat === 'TIDAK' ? 'TIDAK' : 'YA',
      urutan: Number(t0.urutan) || 0, status: t0.status === 'NONAKTIF' ? 'NONAKTIF' : 'AKTIF' };
    var hasil = denganKunci_(function () {
      if (t0.id) { if (!cari_('TEMPLAT_PERIKSA', t0.id)) throw galat_('TIDAK_ADA', 'Templat tidak ditemukan.'); ubah_('TEMPLAT_PERIKSA', t0.id, data, ctx, true); return cari_('TEMPLAT_PERIKSA', t0.id); }
      return tambah_('TEMPLAT_PERIKSA', data, ctx, true);
    });
    if (data.jadwal) pastikanPemicuPeriksa151_();
    return templatRingkas151_(hasil);
  }
  if (aksi === 'templatHapus') {
    if (!ctx.admin) throw galat_('AKSES', 'Hanya Admin.');
    return denganKunci_(function () { if (!cari_('TEMPLAT_PERIKSA', d.id)) throw galat_('TIDAK_ADA', 'Templat tidak ditemukan.'); hapusLunak_('TEMPLAT_PERIKSA', d.id, ctx); return { ok: true }; });
  }
  if (aksi === 'contoh') {
    if (!ctx.admin) throw galat_('AKSES', 'Hanya Admin.');
    var pilih = (d.nama ? [d.nama] : CONTOH_PERIKSA151.map(function (c) { return c.nama; }));
    var dibuat = denganKunci_(function () {
      return CONTOH_PERIKSA151.filter(function (c) { return pilih.indexOf(c.nama) >= 0; }).map(function (c, i) {
        return templatRingkas151_(tambah_('TEMPLAT_PERIKSA', { nama: c.nama, ikon: c.ikon, keterangan: c.keterangan, langkah: JSON.stringify(bersihkanLangkah151_(c.langkah)), peran: c.peran,
          jadwal: d.denganJadwal === false ? '' : c.jadwal, hari: '', toleransi_menit: '', pengingat: 'YA', urutan: (i + 1) * 10, status: 'AKTIF' }, ctx, true));
      });
    });
    if (dibuat.some(function (t) { return t.jadwal; })) pastikanPemicuPeriksa151_();
    return { dibuat: dibuat };
  }
  if (aksi === 'kirim') return kirimLaporan151_(d, ctx, kini);
  if (aksi === 'sidik') {   // sidik gambar/PDF laporan yang dibuat di HP setelah laporan terkirim (paling lama 6 jam)
    var ks = String(d.kode || '').toUpperCase().trim(), lr = baca_('LAPORAN_PERIKSA', function (y) { return y.kode === ks; })[0];
    if (!lr) throw galat_('TIDAK_ADA', 'Laporan tidak ditemukan.');
    if (lr.orang_id !== ctx.orang.id) throw galat_('AKSES', 'Hanya pengirim laporan.');
    if (menitDari151_(kini) - menitDari151_(lr.waktu) > 360 && lr.waktu_sumber === 'SERVER') throw galat_('ISIAN', 'Sidik laporan hanya bisa ditambahkan sampai 6 jam setelah dikirim.');
    var sa = String(lr.sha256 || '').split(',').filter(Boolean), da = String(lr.dhash || '').split(',').filter(Boolean);
    (Array.isArray(d.sha256) ? d.sha256 : []).slice(0, 10).forEach(function (s) { s = String(s).toLowerCase(); if (/^[0-9a-f]{64}$/.test(s) && sa.indexOf(s) < 0) sa.push(s); });
    (Array.isArray(d.dhash) ? d.dhash : []).slice(0, 10).forEach(function (s) { s = String(s).toLowerCase(); if (/^[0-9a-f]{16}$/.test(s) && da.indexOf(s) < 0) da.push(s); });
    return denganKunci_(function () { ubah_('LAPORAN_PERIKSA', lr.id, { sha256: sa.slice(0, 180).join(','), dhash: da.slice(0, 200).join(',') }, ctx, true); return { ok: true }; });
  }
  if (aksi === 'riwayat') {
    var sm = ctx.admin && d.semua, tMin = String(d.dari || geserTgl151_(tgl, -30)), tMaks = String(d.sampai || tgl);
    var r = baca_('LAPORAN_PERIKSA', function (x) { return (sm || x.orang_id === ctx.orang.id) && String(x.tanggal) >= tMin && String(x.tanggal) <= tMaks && (!d.templat_id || x.templat_id === d.templat_id); })
      .sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; }).slice(0, Math.min(300, Number(d.batas) || 100));
    return { daftar: r.map(laporanRingkas151_) };
  }
  if (aksi === 'detail') {
    var k = String(d.kode || '').toUpperCase().trim(), x = baca_('LAPORAN_PERIKSA', function (y) { return y.kode === k; })[0];
    if (!x) throw galat_('TIDAK_ADA', 'Laporan tidak ditemukan.');
    var o = laporanRingkas151_(x); o.isian = isianLaporan151_(x); o.alamat = x.alamat; o.lat = ctx.admin ? x.lat : ''; o.lng = ctx.admin ? x.lng : '';
    return o;
  }
  if (aksi === 'rekap') {
    if (!ctx.admin) throw galat_('AKSES', 'Rekap untuk Admin.');
    var tg = /^\d{4}-\d{2}-\d{2}$/.test(String(d.tanggal || '')) ? d.tanggal : tgl;
    var ts = baca_('TEMPLAT_PERIKSA', function (t) { return t.status !== 'NONAKTIF'; });
    var lp = baca_('LAPORAN_PERIKSA', function (x) { return x.tanggal === tg || String(x.slot).slice(0, 10) === tg; });
    return { tanggal: tg, templat: ts.map(function (t) {
      var sl = slotHari151_(t, tg, lp, kini);
      return { id: t.id, nama: t.nama, slot: sl, laporan: lp.filter(function (x) { return x.templat_id === t.id && x.tanggal === tg; }).sort(function (a, b) { return a.waktu < b.waktu ? -1 : 1; }).map(laporanRingkas151_),
        ringkas: { jadwal: sl.length, selesai: sl.filter(function (s) { return s.status === 'SELESAI'; }).length, terlambat: sl.filter(function (s) { return s.status === 'TERLAMBAT'; }).length, terlewat: sl.filter(function (s) { return s.status === 'TERLEWAT'; }).length } };
    }) };
  }
  if (aksi === 'cabut') {
    var kk = String(d.kode || '').toUpperCase().trim(), row = baca_('LAPORAN_PERIKSA', function (y) { return y.kode === kk; })[0];
    if (!row) throw galat_('TIDAK_ADA', 'Laporan tidak ditemukan.');
    if (!ctx.admin && row.orang_id !== ctx.orang.id) throw galat_('AKSES', 'Hanya pengirim atau Admin.');
    if (String(d.alasan || '').trim().length < 4) throw galat_('ISIAN', 'Tulis alasan pembatalan.');
    return denganKunci_(function () { ubah_('LAPORAN_PERIKSA', row.id, { status: 'DICABUT', alasan_cabut: String(d.alasan).trim().slice(0, 200) }, ctx); return { ok: true }; });
  }
  throw galat_('ISIAN', 'Permintaan daftar periksa tidak dikenal.');
}

function laporanRingkas151_(x) {
  return { kode: x.kode, templat_id: x.templat_id, nama_templat: x.nama_templat, nama: x.nama, divisi: x.divisi, tanggal: x.tanggal, waktu: x.waktu, waktu_sumber: x.waktu_sumber,
    slot: x.slot, ketepatan: x.ketepatan, jumlah_foto: Number(x.jumlah_foto) || 0, masalah: Number(x.masalah) || 0, catatan: x.catatan || '', status: x.status || 'AKTIF', alasan_cabut: x.alasan_cabut || '' };
}
function isianLaporan151_(x) { try { return JSON.parse(x.isian || '[]'); } catch (e) { return []; } }

/** Simpan laporan: periksa langkah wajib, hitung masalah, tentukan slot jadwal. Foto hanya sidiknya. */
function kirimLaporan151_(d, ctx, kini) {
  var t = cari_('TEMPLAT_PERIKSA', d.templat_id);
  if (!t) throw galat_('TIDAK_ADA', 'Templat daftar periksa tidak ditemukan.');
  if (!bolehIsiTemplat151_(t, ctx)) throw galat_('AKSES', 'Anda tidak termasuk pengisi daftar periksa ini.');
  var kode = String(d.kode || '').toUpperCase().trim();
  if (!POLA_KODE_BUKTI.test(kode)) throw galat_('ISIAN', 'Kode laporan tidak valid.');
  var lama = baca_('LAPORAN_PERIKSA', function (x) { return x.kode === kode; })[0];
  if (lama) { if (lama.orang_id === ctx.orang.id) return { kode: kode, sudah: true, slot: lama.slot, ketepatan: lama.ketepatan }; throw galat_('GANDA', 'Kode sudah dipakai.'); }
  var langkah = langkahTemplat151_(t), masuk = Array.isArray(d.isian) ? d.isian : [], peta = {};
  masuk.forEach(function (x) { if (x && x.id) peta[x.id] = x; });
  var masalah = 0, foto = 0, shaL = [], dhL = [];
  var isian = langkah.map(function (l) {
    var x = peta[l.id] || {}, o = { id: l.id, judul: l.judul, jenis: l.jenis };
    if (l.jenis === 'FOTO') {
      var sh = (Array.isArray(x.sha256) ? x.sha256 : []).map(function (s) { return String(s).toLowerCase(); }).filter(function (s) { return /^[0-9a-f]{64}$/.test(s); }).slice(0, 20);
      var dh = (Array.isArray(x.dhash) ? x.dhash : []).map(function (s) { return String(s).toLowerCase(); }).filter(function (s) { return /^[0-9a-f]{16}$/.test(s); }).slice(0, 20);
      o.foto = Math.max(sh.length, dh.length); foto += o.foto; shaL = shaL.concat(sh); dhL = dhL.concat(dh);
      if (l.wajib && o.foto < (l.min || 1)) throw galat_('ISIAN', '"' + l.judul + '" butuh minimal ' + (l.min || 1) + ' foto.');
    } else {
      var v = x.nilai == null ? '' : String(x.nilai).trim().slice(0, 1000);
      if (l.jenis === 'ANGKA' && v !== '') { if (!isFinite(Number(v.replace(',', '.')))) throw galat_('ISIAN', '"' + l.judul + '" harus angka.'); v = String(Number(v.replace(',', '.'))); }
      if (l.jenis === 'YATIDAK' && v && v !== 'YA' && v !== 'TIDAK') v = '';
      if (l.jenis === 'PILIH' && v && (l.opsi || []).indexOf(v) < 0) v = '';
      if (l.wajib && v === '') throw galat_('ISIAN', '"' + l.judul + '" wajib diisi.');
      o.nilai = v;
      if (l.jenis === 'YATIDAK' && v && v === (l.masalahBila || 'TIDAK')) o.masalah = true;
      if (l.jenis === 'ANGKA' && v !== '' && ((l.batasMin != null && Number(v) < l.batasMin) || (l.batasMaks != null && Number(v) > l.batasMaks))) o.masalah = true;
      if (l.jenis === 'PILIH' && v && (l.opsi || []).indexOf(v) > 0 && /rusak|tolak|tidak|buruk|kotor|masalah/i.test(v)) o.masalah = true;
    }
    if (x.catatan) o.catatan = String(x.catatan).slice(0, 300);
    if (o.masalah) masalah++;
    return o;
  });
  // sidik berkas laporan (gambar/PDF) ikut dicatat supaya bisa dicek PERSIS
  (Array.isArray(d.shaLaporan) ? d.shaLaporan : []).forEach(function (s) { s = String(s).toLowerCase(); if (/^[0-9a-f]{64}$/.test(s)) shaL.push(s); });
  (Array.isArray(d.dhashLaporan) ? d.dhashLaporan : []).forEach(function (s) { s = String(s).toLowerCase(); if (/^[0-9a-f]{16}$/.test(s)) dhL.push(s); });
  var w = String(d.waktu || '').slice(0, 19), sumber = d.waktu_sumber === 'SERVER' ? 'SERVER' : 'HP';
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(w)) { w = kini; sumber = 'SERVER'; }
  if (sumber === 'SERVER' && Math.abs(menitDari151_(w) - menitDari151_(kini)) > 15) sumber = 'HP';
  if (menitDari151_(w) - menitDari151_(kini) > 5) { w = kini; sumber = 'SERVER'; }   // tidak boleh di masa depan
  var num = function (v, a, b) { v = Number(v); return isFinite(v) && v >= a && v <= b && v !== 0 ? v : ''; };
  return denganKunci_(function () {
    var sl = tentukanSlot151_(t, w);
    tambah_('LAPORAN_PERIKSA', { kode: kode, templat_id: t.id, nama_templat: t.nama, orang_id: ctx.orang.id || '', nama: ctx.orang.panggilan || ctx.orang.nama || '',
      divisi: typeof divisiOrang150_ === 'function' ? divisiOrang150_(ctx) : '', tanggal: w.slice(0, 10), waktu: w, waktu_sumber: sumber, mulai: String(d.mulai || '').slice(0, 19),
      slot: sl.slot, ketepatan: sl.ketepatan, lat: num(d.lat, -90, 90), lng: num(d.lng, -180, 180), akurasi: num(d.akurasi, 0, 100000), alamat: String(d.alamat || '').replace(/^[=+@\-\s]+/, '').slice(0, 300),
      isian: JSON.stringify(isian), jumlah_foto: foto, masalah: masalah, catatan: String(d.catatan || '').replace(/^[=+@\-\s]+/, '').slice(0, 1000),
      sha256: shaL.slice(0, 180).join(','), dhash: dhL.slice(0, 200).join(','), status: 'AKTIF' }, ctx, true);
    if (masalah) beritahu_(akunPeran_(['ADMIN']).filter(function (id) { return id !== ctx.akun.id; }),
      t.nama + ': ' + masalah + ' temuan', (ctx.orang.panggilan || ctx.orang.nama || '') + ' · ' + w.slice(11, 16) + ' · kode ' + kode, '#/periksa/laporan/' + kode);
    return { kode: kode, slot: sl.slot, ketepatan: sl.ketepatan, masalah: masalah, foto: foto };
  });
}

/** Cek keaslian (publik) untuk laporan daftar periksa. Tanpa koordinat. */
function cekLaporanPeriksa151_(kode, sha, dh) {
  var x = baca_('LAPORAN_PERIKSA', function (y) { return y.kode === kode; })[0];
  if (!x) return null;
  var h = { ada: true, kode: kode, sppg: profilSppg_().nama || '', jenis: 'LAPORAN', kategori: 'Daftar periksa', judul: x.nama_templat, catatan: x.catatan,
    nama: x.nama, divisi: x.divisi, waktu: x.waktu, waktu_sumber: x.waktu_sumber, wilayah: '', halaman: Number(x.jumlah_foto) || 0,
    slot: x.slot, ketepatan: x.ketepatan, masalah: Number(x.masalah) || 0,
    isian: isianLaporan151_(x).map(function (i) { return { judul: i.judul, jenis: i.jenis, nilai: i.nilai, foto: i.foto, masalah: !!i.masalah }; }),
    status: x.status, alasan_cabut: x.status === 'DICABUT' ? x.alasan_cabut : '' };
  if (/^[0-9a-f]{64}$/.test(sha) || /^[0-9a-f]{16}$/.test(dh)) {
    if (sha && String(x.sha256 || '').split(',').indexOf(sha) >= 0) { h.cocok = 'PERSIS'; h.jarak = 0; }
    else if (/^[0-9a-f]{16}$/.test(dh)) {
      var min = 64; String(x.dhash || '').split(',').forEach(function (s) { if (/^[0-9a-f]{16}$/.test(s)) min = Math.min(min, jarakHamming150_(s, dh)); });
      h.jarak = min; h.cocok = min <= 6 ? 'MIRIP' : min <= 12 ? 'RAGU' : 'BEDA';
    } else h.cocok = 'BEDA';
  }
  return h;
}

// ---------- pengingat patroli (pemicu 10 menit) ----------
function pastikanPemicuPeriksa151_() {
  try {
    if (ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'pengingatPeriksa'; })) return;
    ScriptApp.newTrigger('pengingatPeriksa').timeBased().everyMinutes(10).create();
  } catch (e) { console.warn('pemicu periksa: ' + e); }
}
/** Jam patroli tiba → ingatkan pengisi; lewat toleransi tanpa laporan → beri tahu Admin (sekali per slot). */
function pengingatPeriksa() {
  try {
    if (!aktifPeriksa151_()) return;
    var kini = sekarang_(), tgl = kini.slice(0, 10), mk = menitDari151_(kini), cache = CacheService.getScriptCache();
    var ts = baca_('TEMPLAT_PERIKSA', function (t) { return t.status !== 'NONAKTIF' && t.jadwal; }); if (!ts.length) return;
    var lap = baca_('LAPORAN_PERIKSA', function (x) { return String(x.tanggal) >= geserTgl151_(tgl, -1); });
    var admin = null;
    ts.forEach(function (t) {
      var tol = tolTemplat151_(t);
      [geserTgl151_(tgl, -1), tgl].forEach(function (d) {
        slotHari151_(t, d, lap, kini).forEach(function (s) {
          var ms = menitDari151_(s.slot);
          if (s.status === 'SEKARANG' && t.pengingat !== 'TIDAK' && mk >= ms - 5 && mk < ms + 10 && !cache.get('PRK1:' + t.id + s.slot)) {
            cache.put('PRK1:' + t.id + s.slot, '1', 21600);
            var peran = String(t.peran || '').split(',').filter(Boolean);
            var akun = (peran.length ? akunPeran_(peran) : []);
            if (akun.length) beritahu_(akun, t.nama + ' · ' + s.jam, 'Waktunya ' + t.nama.toLowerCase() + '. Buka Daftar periksa, isi semua langkah, lalu kirim laporan.', '#/periksa');
          }
          if (s.status === 'TERLEWAT' && mk >= ms + tol && mk < ms + tol + 30 && String(nilaiPengaturan_('PERIKSA_INGATKAN_ADMIN') || 'YA') !== 'TIDAK' && !cache.get('PRK2:' + t.id + s.slot)) {
            cache.put('PRK2:' + t.id + s.slot, '1', 21600);
            admin = admin || akunPeran_(['ADMIN']);
            beritahu_(admin, t.nama + ' ' + s.jam + ' terlewat', 'Belum ada laporan sampai ' + String(kini).slice(11, 16) + '.', '#/periksa/rekap');
          }
        });
      });
    });
  } catch (e) { console.warn('pengingatPeriksa: ' + e); }
}

if (typeof SIAP_INTI_ !== 'undefined' && SIAP_INTI_) daftarPeriksa151_();
else { globalThis.ANTRE_MODUL_ = globalThis.ANTRE_MODUL_ || []; globalThis.ANTRE_MODUL_.push(daftarPeriksa151_); }
