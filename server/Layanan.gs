/**
 * 1.48 — Lapor kendala operasional dan pengajuan barang ke gudang.
 * Dimuat setelah Code.gs (pola ANTRE_MODUL_ di akhir berkas).
 */
var KATEGORI_KENDALA = [['ALAT_DAPUR', 'Alat dapur rusak / kurang'], ['LISTRIK_AIR_GAS', 'Listrik, air, atau gas'], ['BANGUNAN', 'Bangunan & fasilitas'],
  ['KENDARAAN', 'Kendaraan distribusi'], ['BAHAN', 'Bahan kurang / tidak sesuai'], ['SDM', 'Petugas kurang / berhalangan'], ['PORTAL', 'Portal, alat absen, atau HP'], ['LAINNYA', 'Lainnya']];

function daftarLayanan148_() {
  skema_('KENDALA', { awalan: 'KDL', kolom: [
    { k: 'id' }, { k: 'nomor', t: 't' }, { k: 'tanggal', t: 'd', w: 1 }, { k: 'jam', t: 'j' },
    { k: 'kategori', t: 'p', p: KATEGORI_KENDALA.map(function (x) { return x[0]; }), w: 1 },
    { k: 'tingkat', t: 'p', p: ['RINGAN', 'SEDANG', 'BERAT'], bawaan: 'RINGAN' }, { k: 'divisi_id', t: 't' }, { k: 'lokasi', t: 't' },
    { k: 'uraian', t: 'tp', maks: 3000 }, { k: 'foto_id', t: 't' }, { k: 'pelapor_id', t: 't' },
    { k: 'status', t: 'p', p: ['BARU', 'DITANGANI', 'SELESAI', 'BATAL'], bawaan: 'BARU' },
    { k: 'tindak_lanjut', t: 'tp', maks: 3000 }, { k: 'ditangani_oleh', t: 't' }, { k: 'selesai_pada', t: 't' }
  ]});
  skema_('PENGAJUAN_BARANG', { awalan: 'PJB', kolom: [
    { k: 'id' }, { k: 'nomor', t: 't' }, { k: 'tanggal', t: 'd', w: 1 }, { k: 'perlu_tanggal', t: 'd' }, { k: 'pemohon_id', t: 't', w: 1 }, { k: 'divisi_id', t: 't' },
    { k: 'bahan_id', t: 't' }, { k: 'nama_barang', t: 't', w: 1 }, { k: 'jumlah', t: 'n', w: 1 }, { k: 'satuan', t: 't' }, { k: 'alasan', t: 'tp', maks: 1000 },
    { k: 'status', t: 'p', p: ['DIAJUKAN', 'DISETUJUI', 'DITOLAK', 'DISERAHKAN', 'BATAL'], bawaan: 'DIAJUKAN' },
    { k: 'jumlah_disetujui', t: 'n' }, { k: 'catatan', t: 'tp', maks: 1000 }, { k: 'diputus_oleh', t: 't' }, { k: 'diputus_pada', t: 't' }, { k: 'mutasi_id', t: 't' }
  ]});
  ['KENDALA', 'PENGAJUAN_BARANG'].forEach(function (t) { if (KELOMPOK_DB.OPERASIONAL.tabel.indexOf(t) < 0) KELOMPOK_DB.OPERASIONAL.tabel.push(t); });
  PENGATURAN_BAWAAN.KENDALA_KABARI = ['ADMIN,ASLAP,KEPALA', 'Lapor kendala · peran yang diberi notifikasi dan bisa menindaklanjuti (pisahkan koma)'];
  PENGATURAN_BAWAAN.BARANG_KABARI = ['ADMIN,ASLAP', 'Pengajuan barang · peran yang diberi notifikasi dan bisa menyetujui, selain pengelola gudang (pisahkan koma)'];
  AKSI.kendala = { modul: null, tingkat: null, fn: aKendala, publik: 0 };
  AKSI.pengajuanBarang = { modul: null, tingkat: null, fn: aPengajuanBarang, publik: 0 };
}

function peranDalam148_(ctx, kunci, bawaan) {
  var daftar = daftarPeranSetel_(kunci, bawaan);
  return ctx.admin || ctx.peran.some(function (p) { return daftar.indexOf(p.kode) >= 0; });
}
function nomorUrut148_(tabel, awalan, tgl) {
  var a = awalan + '-' + tgl.slice(0, 7).replace('-', '') + '-';
  return a + ('00' + (baca_(tabel, function (x) { return String(x.nomor || '').indexOf(a) === 0; }).length + 1)).slice(-3);
}
function namaKategoriKendala_(k) { var x = KATEGORI_KENDALA.filter(function (j) { return j[0] === k; })[0]; return x ? x[1] : k; }

function barisKendala_(x, P) {
  var o = P.org[x.pelapor_id], dv = P.div[x.divisi_id];
  return { id: x.id, nomor: x.nomor, tanggal: x.tanggal, jam: x.jam, kategori: x.kategori, kategoriNama: namaKategoriKendala_(x.kategori), tingkat: x.tingkat,
    divisi: dv ? dv.nama : '', lokasi: x.lokasi, uraian: x.uraian, adaFoto: !!x.foto_id, pelapor: o ? o.nama : '', pelapor_id: x.pelapor_id, status: x.status,
    tindak_lanjut: x.tindak_lanjut, ditangani_oleh: x.ditangani_oleh, selesai_pada: x.selesai_pada, dibuat_pada: x.dibuat_pada };
}

/** d.aksi: definisi | lapor | saya | daftar | tindak | foto */
function aKendala(d, ctx) {
  d = d || {};
  var kelola = peranDalam148_(ctx, 'KENDALA_KABARI', ['ADMIN', 'ASLAP', 'KEPALA']);
  var P = function () { return { org: peta_('ORANG'), div: peta_('DIVISI') }; };
  if (d.aksi === 'definisi') return { kategori: KATEGORI_KENDALA.map(function (x) { return { k: x[0], nama: x[1] }; }), kelola: kelola, divisi: baca_('DIVISI', function (x) { return x.status !== 'NONAKTIF'; }).map(function (x) { return { id: x.id, nama: x.nama }; }), divisiSaya: ctx.divisiId || '' };
  if (d.aksi === 'lapor') {
    var kat = String(d.kategori || ''), ur = String(d.uraian || '').trim();
    if (!KATEGORI_KENDALA.some(function (x) { return x[0] === kat; })) throw galat_('ISIAN', 'Pilih jenis kendala.');
    if (ur.length < 8) throw galat_('ISIAN', 'Ceritakan kendalanya (minimal 8 huruf).');
    var tgl = hariIni_(), tk = ['RINGAN', 'SEDANG', 'BERAT'].indexOf(d.tingkat) >= 0 ? d.tingkat : 'RINGAN';
    var x = denganKunci_(function () {
      var isi = { nomor: nomorUrut148_('KENDALA', 'KDL', tgl), tanggal: tgl, jam: jamKini_().slice(11, 16), kategori: kat, tingkat: tk, divisi_id: d.divisi_id || ctx.divisiId || '',
        lokasi: String(d.lokasi || '').slice(0, 120), uraian: ur.slice(0, 3000), pelapor_id: ctx.akun.orang_id, status: 'BARU' };
      if (d.foto) isi.foto_id = simpanBerkas_({ nama: 'kendala-' + tgl + '-' + jamKini_().replace(/\D/g, '').slice(-4) + '.jpg', mime: 'image/jpeg', data: d.foto, tujuan: 'KENDALA' }, ctx).id;
      return tambah_('KENDALA', isi, ctx);
    });
    try { beritahu_(akunPeran_(daftarPeranSetel_('KENDALA_KABARI', ['ADMIN', 'ASLAP', 'KEPALA'])).filter(function (a) { return a !== ctx.akun.id; }), (tk === 'BERAT' ? 'SEGERA · ' : '') + 'Kendala: ' + namaKategoriKendala_(kat), x.nomor + ' · ' + ur.slice(0, 120), '#/kendala'); } catch (e) { diam_(e, 'kendala.beritahu'); }
    return { id: x.id, nomor: x.nomor };
  }
  if (d.aksi === 'saya') { var ps = P(); return { baris: baca_('KENDALA', function (x) { return x.pelapor_id === ctx.akun.orang_id; }).sort(function (a, b) { return (b.tanggal + b.jam).localeCompare(a.tanggal + a.jam); }).slice(0, 30).map(function (x) { return barisKendala_(x, ps); }) }; }
  if (d.aksi === 'foto') {
    var xf = cari_('KENDALA', d.id); if (!xf || !xf.foto_id) throw galat_('TIDAK_ADA', 'Foto tidak ada.');
    if (!kelola && xf.pelapor_id !== ctx.akun.orang_id) throw galat_('AKSES', 'Anda tidak bisa membuka foto ini.');
    var bf = cari_('BERKAS', xf.foto_id); if (!bf) throw galat_('TIDAK_ADA', 'Foto tidak ada.');
    return { nama: bf.nama, mime: bf.mime, data: Utilities.base64Encode(DriveApp.getFileById(bf.drive_id).getBlob().getBytes()) };
  }
  // Koordinator melihat kendala divisinya; pengelola melihat semua.
  var koordinator = !!(ctx.relawan && ctx.hak.KEHADIRAN && ctx.hak.KEHADIRAN.cakupan === 'DIVISI');
  if (!kelola && !koordinator) throw galat_('AKSES', 'Daftar kendala untuk pengelola dan koordinator.');
  if (!d.aksi || d.aksi === 'daftar') {
    var dari = d.dari || geserTgl_(hariIni_(), -60), pd = P();
    var semua = baca_('KENDALA', function (x) { return x.tanggal >= dari && (kelola || x.divisi_id === ctx.divisiId); }).sort(function (a, b) { return (b.tanggal + b.jam).localeCompare(a.tanggal + a.jam); });
    var hitung = { BARU: 0, DITANGANI: 0, SELESAI: 0, BATAL: 0 }; semua.forEach(function (x) { hitung[x.status] = (hitung[x.status] || 0) + 1; });
    return { baris: semua.map(function (x) { return barisKendala_(x, pd); }), hitung: hitung, kelola: kelola };
  }
  if (!kelola) throw galat_('AKSES', 'Hanya pengelola yang bisa menindaklanjuti.');
  if (d.aksi === 'tindak') {
    var lama = cari_('KENDALA', d.id); if (!lama) throw galat_('TIDAK_ADA', 'Kendala tidak ditemukan.');
    var st = ['BARU', 'DITANGANI', 'SELESAI', 'BATAL'].indexOf(d.status) >= 0 ? d.status : lama.status;
    var tl = String(d.tindak_lanjut === undefined ? lama.tindak_lanjut : d.tindak_lanjut).slice(0, 3000);
    if (st === 'SELESAI' && !tl.trim()) throw galat_('ISIAN', 'Tulis tindak lanjutnya sebelum menandai selesai.');
    var baru = denganKunci_(function () { return ubah_('KENDALA', lama.id, { status: st, tindak_lanjut: tl, ditangani_oleh: namaOrang_(ctx.akun.orang_id), selesai_pada: st === 'SELESAI' ? (lama.selesai_pada || sekarang_()) : '' }, ctx); });
    if (st !== lama.status) try { beritahu_(akunOrang_([lama.pelapor_id]).filter(function (a) { return a !== ctx.akun.id; }), 'Kendala ' + lama.nomor, 'Status: ' + ({ DITANGANI: 'sedang ditangani', SELESAI: 'selesai', BATAL: 'dibatalkan', BARU: 'baru' }[st] || st) + (tl ? ' · ' + tl.slice(0, 100) : ''), '#/saya'); } catch (e) { diam_(e, 'kendala.kabar'); }
    return barisKendala_(baru, P());
  }
  throw galat_('ISIAN', 'Aksi tidak dikenal.');
}

function kelolaBarang148_(ctx) {
  return ctx.admin || (TINGKAT[ctx.hak.GUDANG.tingkat] >= 2 && ctx.hak.GUDANG.cakupan === 'SEMUA') || peranDalam148_(ctx, 'BARANG_KABARI', ['ADMIN', 'ASLAP']);
}
function barisBarang_(x, P) {
  var o = P.org[x.pemohon_id], dv = P.div[x.divisi_id], b = P.bhn[x.bahan_id];
  return { id: x.id, nomor: x.nomor, tanggal: x.tanggal, perlu_tanggal: x.perlu_tanggal, pemohon: o ? o.nama : '', pemohon_id: x.pemohon_id, divisi: dv ? dv.nama : '',
    bahan_id: x.bahan_id, nama_barang: x.nama_barang || (b ? b.nama : ''), jumlah: angka_(x.jumlah), satuan: x.satuan || (b ? b.satuan_beli : ''), alasan: x.alasan,
    status: x.status, jumlah_disetujui: x.jumlah_disetujui === '' ? null : angka_(x.jumlah_disetujui), catatan: x.catatan, diputus_oleh: x.diputus_oleh, diputus_pada: x.diputus_pada,
    stok: P.stok && x.bahan_id && P.stok[x.bahan_id] ? P.stok[x.bahan_id].stok : null };
}

/** d.aksi: definisi | ajukan | saya | daftar | putus | serahkan | batal */
function aPengajuanBarang(d, ctx) {
  d = d || {};
  var kelola = kelolaBarang148_(ctx);
  var P = function (stok) { return { org: peta_('ORANG'), div: peta_('DIVISI'), bhn: peta_('BAHAN'), stok: stok ? stokSemua_() : null }; };
  if (d.aksi === 'definisi') {
    return { kelola: kelola, divisiSaya: ctx.divisiId || '', divisi: baca_('DIVISI', function (x) { return x.status !== 'NONAKTIF'; }).map(function (x) { return { id: x.id, nama: x.nama }; }),
      bahan: baca_('BAHAN', function (x) { return x.status !== 'NONAKTIF'; }).map(function (b) { return { id: b.id, nama: b.nama, satuan: b.satuan_beli }; }).sort(function (a, b) { return a.nama.localeCompare(b.nama); }) };
  }
  if (d.aksi === 'ajukan') {
    var b = d.bahan_id ? cari_('BAHAN', d.bahan_id) : null;
    var nama = String(d.nama_barang || (b ? b.nama : '')).trim(), j = angka_(d.jumlah);
    if (!nama) throw galat_('ISIAN', 'Tulis nama barang atau pilih dari daftar bahan.');
    if (!(j > 0) || j > 100000) throw galat_('ISIAN', 'Isi jumlah yang dibutuhkan.');
    var tgl = hariIni_(), perlu = /^\d{4}-\d{2}-\d{2}$/.test(d.perlu_tanggal || '') ? d.perlu_tanggal : tgl;
    if (perlu < tgl) throw galat_('ISIAN', 'Tanggal dibutuhkan tidak boleh lewat.');
    var x = denganKunci_(function () {
      return tambah_('PENGAJUAN_BARANG', { nomor: nomorUrut148_('PENGAJUAN_BARANG', 'PJB', tgl), tanggal: tgl, perlu_tanggal: perlu, pemohon_id: ctx.akun.orang_id,
        divisi_id: d.divisi_id || ctx.divisiId || '', bahan_id: b ? b.id : '', nama_barang: nama.slice(0, 120), jumlah: String(j), satuan: String(d.satuan || (b ? b.satuan_beli : '')).slice(0, 20),
        alasan: String(d.alasan || '').slice(0, 1000), status: 'DIAJUKAN' }, ctx);
    });
    try {
      var tuju = akunPeran_(daftarPeranSetel_('BARANG_KABARI', ['ADMIN', 'ASLAP'])).filter(function (a) { return a !== ctx.akun.id; });
      beritahu_(tuju, 'Pengajuan barang ' + x.nomor, namaOrang_(ctx.akun.orang_id) + ': ' + nama + ' ' + j + ' ' + (x.satuan || ''), '#/gudang/pengajuan');
    } catch (e) { diam_(e, 'barang.beritahu'); }
    return { id: x.id, nomor: x.nomor };
  }
  if (d.aksi === 'saya') { var ps = P(false); return { baris: baca_('PENGAJUAN_BARANG', function (x) { return x.pemohon_id === ctx.akun.orang_id; }).sort(function (a, b) { return b.nomor.localeCompare(a.nomor); }).slice(0, 30).map(function (x) { return barisBarang_(x, ps); }) }; }
  if (d.aksi === 'batal') {
    var xb = cari_('PENGAJUAN_BARANG', d.id); if (!xb) throw galat_('TIDAK_ADA', 'Pengajuan tidak ditemukan.');
    if (xb.pemohon_id !== ctx.akun.orang_id && !kelola) throw galat_('AKSES', 'Hanya pemohon yang bisa membatalkan.');
    if (xb.status !== 'DIAJUKAN') throw galat_('ISIAN', 'Pengajuan sudah diproses.');
    denganKunci_(function () { ubah_('PENGAJUAN_BARANG', xb.id, { status: 'BATAL' }, ctx); }); return { ok: 1 };
  }
  var koor = !!(ctx.relawan && ctx.hak.KEHADIRAN && ctx.hak.KEHADIRAN.cakupan === 'DIVISI');
  if (!kelola && !koor) throw galat_('AKSES', 'Daftar pengajuan untuk pengelola gudang dan koordinator.');
  if (!d.aksi || d.aksi === 'daftar') {
    var dari = d.dari || geserTgl_(hariIni_(), -30), pd = P(true);
    var semua = baca_('PENGAJUAN_BARANG', function (x) { return (x.tanggal >= dari || x.status === 'DIAJUKAN' || x.status === 'DISETUJUI') && (kelola || x.divisi_id === ctx.divisiId); })
      .sort(function (a, b) { return b.nomor.localeCompare(a.nomor); });
    var hitung = {}; semua.forEach(function (x) { hitung[x.status] = (hitung[x.status] || 0) + 1; });
    return { baris: semua.map(function (x) { return barisBarang_(x, pd); }), hitung: hitung, kelola: kelola };
  }
  if (!kelola) throw galat_('AKSES', 'Hanya pengelola gudang yang bisa memproses.');
  var lama = cari_('PENGAJUAN_BARANG', d.id); if (!lama) throw galat_('TIDAK_ADA', 'Pengajuan tidak ditemukan.');
  if (d.aksi === 'putus') {
    if (lama.status !== 'DIAJUKAN') throw galat_('ISIAN', 'Pengajuan sudah diputus.');
    var setuju = d.setuju === true || d.setuju === 'YA';
    var js = d.jumlah_disetujui === undefined || d.jumlah_disetujui === '' ? angka_(lama.jumlah) : angka_(d.jumlah_disetujui);
    if (setuju && !(js > 0)) throw galat_('ISIAN', 'Isi jumlah yang disetujui.');
    if (!setuju && !String(d.catatan || '').trim()) throw galat_('ISIAN', 'Tulis alasan penolakan.');
    var r = denganKunci_(function () { return ubah_('PENGAJUAN_BARANG', lama.id, { status: setuju ? 'DISETUJUI' : 'DITOLAK', jumlah_disetujui: setuju ? String(js) : '', catatan: String(d.catatan || '').slice(0, 1000), diputus_oleh: namaOrang_(ctx.akun.orang_id), diputus_pada: sekarang_() }, ctx); });
    try { beritahu_(akunOrang_([lama.pemohon_id]), 'Pengajuan barang ' + lama.nomor, setuju ? 'Disetujui ' + js + ' ' + (lama.satuan || '') + '. Ambil di gudang.' : 'Ditolak: ' + String(d.catatan || '').slice(0, 100), '#/saya'); } catch (e) { diam_(e, 'barang.putus'); }
    return barisBarang_(r, P(false));
  }
  if (d.aksi === 'serahkan') {
    if (lama.status !== 'DISETUJUI') throw galat_('ISIAN', 'Setujui dulu sebelum diserahkan.');
    var jml = angka_(lama.jumlah_disetujui || lama.jumlah);
    var hasil = denganKunci_(function () {
      var mut = '';
      if (lama.bahan_id) mut = tambah_('MUTASI_STOK', { bahan_id: lama.bahan_id, tanggal: hariIni_(), jenis: 'KELUAR', jumlah: String(jml), jam: jamKini_().slice(11, 16),
        pengambil: namaOrang_(lama.pemohon_id), divisi_id: lama.divisi_id || '', catatan: 'Pengajuan ' + lama.nomor }, ctx).id;
      return ubah_('PENGAJUAN_BARANG', lama.id, { status: 'DISERAHKAN', mutasi_id: mut }, ctx);
    });
    return barisBarang_(hasil, P(false));
  }
  throw galat_('ISIAN', 'Aksi tidak dikenal.');
}

if (typeof SIAP_INTI_ !== 'undefined' && SIAP_INTI_) daftarLayanan148_();
else { globalThis.ANTRE_MODUL_ = globalThis.ANTRE_MODUL_ || []; globalThis.ANTRE_MODUL_.push(daftarLayanan148_); }
