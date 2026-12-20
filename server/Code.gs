/**
 * PORTAL SPPG — Code.gs (satu-satunya berkas kode server)
 *
 * Semua isi SPPG (nama, divisi, jabatan, shift, relawan, akun, peran, hak akses,
 * aturan isian data diri) diatur dari aplikasi. Tidak ada nama SPPG atau ID
 * spreadsheet yang ditulis di kode ini.
 *
 * Bagian:
 *  1. Versi dan skema data
 *  2. Pintu API (doGet, doPost, daftar aksi)
 *  3. Lapisan data (baca, tambah, ubah, hapus lunak, kunci unik, audit)
 *  4. Akses (sandi, sesi, peran, hak)
 *  5. Penyiapan Awal
 *  6. Aksi umum (status, masuk, keluar, sesi, beranda)
 *  7. Data induk generik (divisi, jabatan, shift, instansi)
 *  8. Orang (relawan, staf, PIC), akun, peran
 *  9. Profil Saya dan ajuan perubahan data
 * 10. Pengaturan, WhatsApp, lupa sandi
 * 11. Pemeliharaan (kesehatan, cadangan, pemicu)
 * 12. Alat bantu
 */

// =====================================================================
// 1. VERSI DAN SKEMA DATA
// =====================================================================

var VERSI = '2026.12.20-1';
var VERSI_SKEMA = 1;
var ZONA_BAWAAN = 'Asia/Jakarta';

var META = ['sppg_id', 'dibuat_pada', 'dibuat_oleh', 'diubah_pada', 'diubah_oleh', 'dihapus'];

var MODUL = [
  { k: 'BERANDA', nama: 'Beranda' },
  { k: 'MENU', nama: 'Perencanaan Menu' },
  { k: 'JADWAL', nama: 'Jadwal' },
  { k: 'KEHADIRAN', nama: 'Kehadiran' },
  { k: 'UPAH', nama: 'Upah & Insentif' },
  { k: 'ORANG', nama: 'Orang' },
  { k: 'PENERIMA', nama: 'Penerima Manfaat' },
  { k: 'DOKUMEN', nama: 'Dokumen & Surat' },
  { k: 'GUDANG', nama: 'Gudang' },
  { k: 'PENILAIAN', nama: 'Penilaian' },
  { k: 'INFORMASI', nama: 'Informasi' },
  { k: 'PENGATURAN', nama: 'Pengaturan' }
];
var TINGKAT = { '': 0, LIHAT: 1, UBAH: 2, SETUJU: 3 };
var CAKUPAN = { '': 0, DIRI: 1, INSTANSI: 2, DIVISI: 2, SEMUA: 3 };

/*
 * Jenis kolom: t teks · tp teks panjang · n angka · d tanggal yyyy-MM-dd · j jam HH:mm
 * p pilihan · hp nomor HP · nik 16 angka · e email · u tautan · b ya/tidak · r rujukan (ref)
 */
var SKEMA = {
  PROFIL_SPPG: { awalan: 'SPPG', kolom: [
    { k: 'id' }, { k: 'nama', l: 'Nama SPPG', t: 't', w: 1 }, { k: 'nomor', l: 'Nomor/kode SPPG', t: 't' },
    { k: 'yayasan', l: 'Yayasan / mitra', t: 't' }, { k: 'alamat', l: 'Alamat', t: 'tp' },
    { k: 'desa', l: 'Desa/kelurahan', t: 't' }, { k: 'kecamatan', l: 'Kecamatan', t: 't' },
    { k: 'kabupaten', l: 'Kabupaten/kota', t: 't' }, { k: 'provinsi', l: 'Provinsi', t: 't' },
    { k: 'telepon', l: 'Telepon', t: 'hp' }, { k: 'email', l: 'Email', t: 'e' },
    { k: 'kepala_nama', l: 'Nama Kepala SPPG', t: 't' }, { k: 'logo_url', l: 'Tautan logo', t: 'u' },
    { k: 'warna', l: 'Warna utama', t: 't' }, { k: 'lat', l: 'Lintang dapur', t: 'n' },
    { k: 'lng', l: 'Bujur dapur', t: 'n' }, { k: 'radius_m', l: 'Radius absen (meter)', t: 'n' },
    { k: 'zona', l: 'Zona waktu', t: 't' }
  ]},
  PENGATURAN: { awalan: 'SET', kunciAlami: 'kunci', kolom: [
    { k: 'id' }, { k: 'kunci', t: 't', w: 1 }, { k: 'nilai', t: 'tp' }, { k: 'keterangan', t: 't' }
  ], unik: [['kunci']] },
  DIVISI: { awalan: 'DIV', modul: 'PENGATURAN', judul: 'Divisi', kolom: [
    { k: 'id' }, { k: 'nama', l: 'Nama divisi', t: 't', w: 1 }, { k: 'kode', l: 'Kode singkat', t: 't' },
    { k: 'urutan', l: 'Urutan', t: 'n' }, { k: 'tetap_masuk', l: 'Selalu masuk (tidak ikut libur giliran)', t: 'b' },
    { k: 'keterangan', l: 'Keterangan', t: 'tp' },
    { k: 'status', l: 'Status', t: 'p', p: ['AKTIF', 'NONAKTIF'], bawaan: 'AKTIF' }
  ], unik: [['nama']], tampil: ['nama', 'kode', 'urutan', 'status'] },
  JABATAN: { awalan: 'JAB', modul: 'PENGATURAN', judul: 'Jabatan', kolom: [
    { k: 'id' }, { k: 'nama', l: 'Nama jabatan', t: 't', w: 1 },
    { k: 'divisi_id', l: 'Divisi (kosong = semua divisi)', t: 'r', ref: 'DIVISI' },
    { k: 'urutan', l: 'Urutan', t: 'n' }, { k: 'keterangan', l: 'Keterangan', t: 'tp' },
    { k: 'status', l: 'Status', t: 'p', p: ['AKTIF', 'NONAKTIF'], bawaan: 'AKTIF' }
  ], unik: [['nama', 'divisi_id']], tampil: ['nama', 'divisi_id', 'status'] },
  SHIFT: { awalan: 'SHF', modul: 'PENGATURAN', judul: 'Shift', kolom: [
    { k: 'id' }, { k: 'nama', l: 'Nama shift', t: 't', w: 1 },
    { k: 'divisi_id', l: 'Divisi (kosong = semua divisi)', t: 'r', ref: 'DIVISI' },
    { k: 'jam_mulai', l: 'Jam mulai', t: 'j', w: 1 }, { k: 'jam_selesai', l: 'Jam selesai', t: 'j', w: 1 },
    { k: 'aturan_hari', l: 'Bila melewati tengah malam, dicatat pada', t: 'p',
      p: ['SELESAI', 'MULAI'], pl: ['Hari selesai (pagi)', 'Hari mulai'], bawaan: 'SELESAI' },
    { k: 'status', l: 'Status', t: 'p', p: ['AKTIF', 'NONAKTIF'], bawaan: 'AKTIF' }
  ], unik: [['nama', 'divisi_id']], tampil: ['nama', 'divisi_id', 'jam_mulai', 'jam_selesai', 'status'] },
  INSTANSI: { awalan: 'INS', modul: 'PENERIMA', judul: 'Instansi', kolom: [
    { k: 'id' }, { k: 'jenis', l: 'Jenis', t: 'p', p: ['SATDIK', 'POSYANDU'], pl: ['Satuan Pendidikan', 'Posyandu'], w: 1 },
    { k: 'jenjang', l: 'Jenjang', t: 'p', p: ['', 'PAUD_TK', 'SD_MI', 'SMP_MTS', 'SMA_SMK_MA', 'POSYANDU'],
      pl: ['-', 'PAUD/TK', 'SD/MI', 'SMP/MTs', 'SMA/SMK/MA', 'Posyandu'] },
    { k: 'nama', l: 'Nama instansi', t: 't', w: 1 }, { k: 'npsn', l: 'NPSN / kode', t: 't' },
    { k: 'alamat', l: 'Alamat', t: 'tp' }, { k: 'desa', l: 'Desa/kelurahan', t: 't' },
    { k: 'kecamatan', l: 'Kecamatan', t: 't' }, { k: 'jam_terima', l: 'Jam terima makan', t: 'j' },
    { k: 'lat', l: 'Lintang', t: 'n' }, { k: 'lng', l: 'Bujur', t: 'n' },
    { k: 'status', l: 'Status', t: 'p', p: ['AKTIF', 'NONAKTIF'], bawaan: 'AKTIF' }
  ], unik: [['nama']], tampil: ['nama', 'jenis', 'jenjang', 'desa', 'status'] },
  ORANG: { awalan: 'ORG', kolom: [
    { k: 'id' }, { k: 'nama', l: 'Nama lengkap', t: 't', w: 1 }, { k: 'panggilan', l: 'Nama panggilan', t: 't' },
    { k: 'nik', l: 'NIK', t: 'nik' }, { k: 'jk', l: 'Jenis kelamin', t: 'p', p: ['', 'L', 'P'], pl: ['-', 'Laki-laki', 'Perempuan'] },
    { k: 'tempat_lahir', l: 'Tempat lahir', t: 't' }, { k: 'tgl_lahir', l: 'Tanggal lahir', t: 'd' },
    { k: 'hp', l: 'Nomor HP / WhatsApp', t: 'hp' }, { k: 'email', l: 'Email', t: 'e' },
    { k: 'alamat', l: 'Alamat', t: 'tp' }, { k: 'rt_rw', l: 'RT/RW', t: 't' }, { k: 'desa', l: 'Desa/kelurahan', t: 't' },
    { k: 'kecamatan', l: 'Kecamatan', t: 't' }, { k: 'kabupaten', l: 'Kabupaten/kota', t: 't' },
    { k: 'darurat_nama', l: 'Kontak darurat: nama', t: 't' }, { k: 'darurat_hp', l: 'Kontak darurat: HP', t: 'hp' },
    { k: 'pendidikan', l: 'Pendidikan terakhir', t: 'p', p: ['', 'SD', 'SMP', 'SMA/SMK', 'D3', 'S1', 'S2', 'Lainnya'] },
    { k: 'keahlian', l: 'Keahlian / sertifikat', t: 'tp' },
    { k: 'bank', l: 'Bank', t: 't' }, { k: 'no_rekening', l: 'Nomor rekening', t: 't' },
    { k: 'nama_rekening', l: 'Nama pemilik rekening', t: 't' },
    { k: 'ukuran_seragam', l: 'Ukuran seragam', t: 'p', p: ['', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'] },
    { k: 'foto_url', l: 'Tautan foto', t: 'u' }
  ], unik: [['nik'], ['hp']] },
  RELAWAN: { awalan: 'REL', kolom: [
    { k: 'id' }, { k: 'orang_id', t: 'r', ref: 'ORANG', w: 1 },
    { k: 'divisi_id', l: 'Divisi', t: 'r', ref: 'DIVISI', w: 1 }, { k: 'jabatan_id', l: 'Jabatan', t: 'r', ref: 'JABATAN' },
    { k: 'tgl_mulai', l: 'Tanggal mulai', t: 'd' }, { k: 'tgl_selesai', l: 'Tanggal berhenti', t: 'd' },
    { k: 'status', l: 'Status', t: 'p', p: ['MENDAFTAR', 'DIPERIKSA', 'MENUNGGU_TTD', 'AKTIF', 'CUTI', 'BERHENTI'],
      pl: ['Mendaftar', 'Diperiksa', 'Menunggu tanda tangan', 'Aktif', 'Cuti panjang', 'Berhenti'], bawaan: 'AKTIF' },
    { k: 'catatan', l: 'Catatan', t: 'tp' }
  ], unik: [['orang_id']] },
  STAF: { awalan: 'STF', kolom: [
    { k: 'id' }, { k: 'orang_id', t: 'r', ref: 'ORANG', w: 1 },
    { k: 'jabatan_staf', l: 'Jabatan', t: 't', w: 1 }, { k: 'tgl_mulai', l: 'Tanggal mulai', t: 'd' },
    { k: 'status', l: 'Status', t: 'p', p: ['AKTIF', 'NONAKTIF'], bawaan: 'AKTIF' }
  ], unik: [['orang_id']] },
  PIC_INSTANSI: { awalan: 'PIC', kolom: [
    { k: 'id' }, { k: 'orang_id', t: 'r', ref: 'ORANG', w: 1 },
    { k: 'instansi_id', l: 'Instansi', t: 'r', ref: 'INSTANSI', w: 1 },
    { k: 'peran_pic', l: 'Peran di instansi', t: 'p', p: ['UTAMA', 'CADANGAN'], pl: ['PIC utama', 'PIC cadangan'], bawaan: 'UTAMA' },
    { k: 'tgl_mulai', l: 'Mulai', t: 'd' },
    { k: 'status', l: 'Status', t: 'p', p: ['AKTIF', 'NONAKTIF'], bawaan: 'AKTIF' }
  ], unik: [['orang_id', 'instansi_id']] },
  AKUN: { awalan: 'AKN', kolom: [
    { k: 'id' }, { k: 'orang_id', t: 'r', ref: 'ORANG', w: 1 }, { k: 'login', t: 't', w: 1 },
    { k: 'hash', t: 't' }, { k: 'garam', t: 't' },
    { k: 'status', t: 'p', p: ['AKTIF', 'NONAKTIF'], bawaan: 'AKTIF' },
    { k: 'harus_ganti', t: 'b' }, { k: 'gagal', t: 'n' }, { k: 'terkunci_sampai', t: 't' },
    { k: 'terakhir_masuk', t: 't' }
  ], unik: [['orang_id'], ['login']] },
  PERAN: { awalan: 'PRN', kolom: [
    { k: 'id' }, { k: 'kode', t: 't', w: 1 }, { k: 'nama', l: 'Nama peran', t: 't', w: 1 },
    { k: 'keterangan', l: 'Keterangan', t: 'tp' }, { k: 'bawaan', t: 'b' },
    { k: 'status', t: 'p', p: ['AKTIF', 'NONAKTIF'], bawaan: 'AKTIF' }
  ], unik: [['kode']] },
  HAK: { awalan: 'HAK', kolom: [
    { k: 'id' }, { k: 'peran_id', t: 'r', ref: 'PERAN', w: 1 }, { k: 'modul', t: 't', w: 1 },
    { k: 'tingkat', t: 'p', p: ['', 'LIHAT', 'UBAH', 'SETUJU'] },
    { k: 'cakupan', t: 'p', p: ['', 'DIRI', 'DIVISI', 'INSTANSI', 'SEMUA'] }
  ], unik: [['peran_id', 'modul']] },
  AKUN_PERAN: { awalan: 'AKP', kolom: [
    { k: 'id' }, { k: 'akun_id', t: 'r', ref: 'AKUN', w: 1 }, { k: 'peran_id', t: 'r', ref: 'PERAN', w: 1 }
  ], unik: [['akun_id', 'peran_id']] },
  SESI: { awalan: 'SES', kolom: [
    { k: 'id' }, { k: 'token_hash', t: 't' }, { k: 'akun_id', t: 't' }, { k: 'kedaluwarsa', t: 't' },
    { k: 'perangkat', t: 't' }, { k: 'aktif', t: 'b' }
  ], unik: [['token_hash']] },
  ATURAN_KOLOM: { awalan: 'ATK', kolom: [
    { k: 'id' }, { k: 'entitas', t: 't', w: 1 }, { k: 'kolom', t: 't', w: 1 },
    { k: 'wajib', t: 'b' }, { k: 'ubah_sendiri', t: 'p', p: ['YA', 'AJUAN', 'TIDAK'] }, { k: 'urutan', t: 'n' }
  ], unik: [['entitas', 'kolom']] },
  AJUAN_UBAH_DATA: { awalan: 'AJU', kolom: [
    { k: 'id' }, { k: 'orang_id', t: 't' }, { k: 'kolom', t: 't' }, { k: 'nilai_lama', t: 't' },
    { k: 'nilai_baru', t: 't' }, { k: 'alasan', t: 'tp' },
    { k: 'status', t: 'p', p: ['MENUNGGU', 'DISETUJUI', 'DITOLAK', 'DIBATALKAN'], bawaan: 'MENUNGGU' },
    { k: 'diputus_oleh', t: 't' }, { k: 'diputus_pada', t: 't' }, { k: 'catatan', t: 'tp' }
  ]},
  AUDIT: { awalan: 'AUD', tanpaMeta: true, kolom: [
    { k: 'id' }, { k: 'waktu', t: 't' }, { k: 'akun_id', t: 't' }, { k: 'aksi', t: 't' },
    { k: 'entitas', t: 't' }, { k: 'entitas_id', t: 't' }, { k: 'rincian', t: 'tp' }
  ]}
};

/* Peran bawaan dan hak bawaannya. Semua bisa diubah Admin di Pengaturan, kecuali
 * hak PENGATURAN milik ADMIN (dijaga supaya tidak ada yang terkunci di luar). */
var PERAN_BAWAAN = [
  { kode: 'ADMIN', nama: 'Admin', ket: 'Pengelola portal', hak: '*:UBAH:SEMUA' },
  { kode: 'KEPALA', nama: 'Kepala SPPG', ket: 'Pimpinan dapur; menyetujui',
    hak: 'BERANDA:LIHAT:SEMUA,MENU:SETUJU:SEMUA,JADWAL:SETUJU:SEMUA,KEHADIRAN:LIHAT:SEMUA,UPAH:SETUJU:SEMUA,ORANG:LIHAT:SEMUA,PENERIMA:LIHAT:SEMUA,DOKUMEN:SETUJU:SEMUA,GUDANG:SETUJU:SEMUA,PENILAIAN:SETUJU:SEMUA,INFORMASI:UBAH:SEMUA,PENGATURAN:LIHAT:SEMUA' },
  { kode: 'AHLI_GIZI', nama: 'Ahli Gizi', ket: 'Menu, gizi, bahan',
    hak: 'BERANDA:LIHAT:SEMUA,MENU:UBAH:SEMUA,PENERIMA:LIHAT:SEMUA,GUDANG:LIHAT:SEMUA,INFORMASI:LIHAT:SEMUA' },
  { kode: 'AKUNTAN', nama: 'Akuntan', ket: 'Upah, harga bahan, keuangan',
    hak: 'BERANDA:LIHAT:SEMUA,MENU:LIHAT:SEMUA,JADWAL:LIHAT:SEMUA,KEHADIRAN:LIHAT:SEMUA,UPAH:UBAH:SEMUA,ORANG:LIHAT:SEMUA,PENERIMA:LIHAT:SEMUA,DOKUMEN:LIHAT:SEMUA,GUDANG:LIHAT:SEMUA,INFORMASI:LIHAT:SEMUA' },
  { kode: 'CHEF', nama: 'Chef', ket: 'Kepala juru masak',
    hak: 'BERANDA:LIHAT:SEMUA,MENU:LIHAT:SEMUA,JADWAL:LIHAT:SEMUA,KEHADIRAN:LIHAT:SEMUA,PENERIMA:LIHAT:SEMUA,GUDANG:UBAH:DIRI,PENILAIAN:UBAH:DIVISI,INFORMASI:LIHAT:SEMUA' },
  { kode: 'KOORDINATOR', nama: 'Koordinator', ket: 'Kepala divisi',
    hak: 'BERANDA:LIHAT:DIVISI,JADWAL:UBAH:DIVISI,KEHADIRAN:UBAH:DIVISI,ORANG:LIHAT:DIVISI,GUDANG:UBAH:DIRI,PENILAIAN:UBAH:DIVISI,INFORMASI:LIHAT:SEMUA' },
  { kode: 'GUDANG', nama: 'Petugas Gudang', ket: 'Stok dan bahan',
    hak: 'BERANDA:LIHAT:DIRI,MENU:LIHAT:SEMUA,GUDANG:UBAH:SEMUA,INFORMASI:LIHAT:SEMUA' },
  { kode: 'RELAWAN', nama: 'Relawan', ket: 'Semua relawan',
    hak: 'BERANDA:LIHAT:DIRI,MENU:LIHAT:DIRI,JADWAL:LIHAT:DIRI,KEHADIRAN:LIHAT:DIRI,UPAH:LIHAT:DIRI,PENILAIAN:LIHAT:DIRI,INFORMASI:LIHAT:SEMUA' },
  { kode: 'PIC', nama: 'PIC', ket: 'Penanggung jawab sekolah / Posyandu',
    hak: 'BERANDA:LIHAT:INSTANSI,MENU:LIHAT:DIRI,UPAH:LIHAT:DIRI,PENERIMA:UBAH:INSTANSI,DOKUMEN:LIHAT:INSTANSI,PENILAIAN:UBAH:INSTANSI,INFORMASI:LIHAT:SEMUA' }
];

/* Aturan isian data diri bawaan: YA = ubah sendiri, AJUAN = lewat persetujuan, TIDAK = hanya Admin */
var ATURAN_KOLOM_BAWAAN = {
  nama: ['AJUAN', 1], panggilan: ['YA', 0], nik: ['AJUAN', 1], jk: ['AJUAN', 1], tempat_lahir: ['AJUAN', 1],
  tgl_lahir: ['AJUAN', 1], hp: ['AJUAN', 1], email: ['YA', 0], alamat: ['YA', 1], rt_rw: ['YA', 0],
  desa: ['YA', 1], kecamatan: ['YA', 1], kabupaten: ['YA', 0], darurat_nama: ['YA', 1], darurat_hp: ['YA', 1],
  pendidikan: ['YA', 0], keahlian: ['YA', 0], bank: ['AJUAN', 1], no_rekening: ['AJUAN', 1],
  nama_rekening: ['AJUAN', 1], ukuran_seragam: ['YA', 0], foto_url: ['YA', 0]
};

var PENGATURAN_BAWAAN = {
  JENDELA_BUKA_MENIT: ['60', 'Absen dibuka sekian menit sebelum shift'],
  TOLERANSI_TERLAMBAT_MENIT: ['15', 'Batas terlambat'],
  WA_AKTIF: ['TIDAK', 'Kirim pesan WhatsApp (YA/TIDAK)'],
  WA_URL: ['', 'Alamat gerbang WhatsApp (MPWA), diawali https://'],
  WA_PENGIRIM: ['', 'Nomor pengirim WhatsApp, format 62...'],
  WA_BATAS_HARIAN: ['200', 'Batas pesan WhatsApp per hari'],
  SESI_HARI: ['30', 'Lama masuk tetap berlaku (hari)']
};

// =====================================================================
// 2. PINTU API
// =====================================================================

var AKSI = {
  status:          { publik: 1, fn: aStatus },
  siapkan:         { publik: 1, fn: aSiapkan },
  masuk:           { publik: 1, fn: aMasuk },
  lupaMinta:       { publik: 1, fn: aLupaMinta },
  lupaSetel:       { publik: 1, fn: aLupaSetel },
  keluar:          { fn: aKeluar },
  sesi:            { fn: aSesi },
  gantiSandi:      { fn: aGantiSandi },
  beranda:         { modul: 'BERANDA', tingkat: 'LIHAT', fn: aBeranda },
  daftar:          { fn: aDaftar },
  simpan:          { fn: aSimpan },
  hapus:           { fn: aHapus },
  orangDaftar:     { modul: 'ORANG', tingkat: 'LIHAT', fn: aOrangDaftar },
  orangDetail:     { modul: 'ORANG', tingkat: 'LIHAT', fn: aOrangDetail },
  orangSimpan:     { modul: 'ORANG', tingkat: 'UBAH', fn: aOrangSimpan },
  akunBuat:        { modul: 'ORANG', tingkat: 'UBAH', fn: aAkunBuat },
  akunReset:       { modul: 'ORANG', tingkat: 'UBAH', fn: aAkunReset },
  akunStatus:      { modul: 'ORANG', tingkat: 'UBAH', fn: aAkunStatus },
  akunPeran:       { modul: 'PENGATURAN', tingkat: 'UBAH', fn: aAkunPeran },
  peranDaftar:     { modul: 'PENGATURAN', tingkat: 'LIHAT', fn: aPeranDaftar },
  peranSimpan:     { modul: 'PENGATURAN', tingkat: 'UBAH', fn: aPeranSimpan },
  hakSimpan:       { modul: 'PENGATURAN', tingkat: 'UBAH', fn: aHakSimpan },
  aturanKolom:     { modul: 'PENGATURAN', tingkat: 'LIHAT', fn: aAturanKolom },
  aturanKolomSimpan: { modul: 'PENGATURAN', tingkat: 'UBAH', fn: aAturanKolomSimpan },
  profilSaya:      { fn: aProfilSaya },
  profilSimpan:    { fn: aProfilSimpan },
  ajuanDaftar:     { modul: 'ORANG', tingkat: 'UBAH', fn: aAjuanDaftar },
  ajuanPutus:      { modul: 'ORANG', tingkat: 'UBAH', fn: aAjuanPutus },
  pengaturanBaca:  { modul: 'PENGATURAN', tingkat: 'LIHAT', fn: aPengaturanBaca },
  pengaturanSimpan:{ modul: 'PENGATURAN', tingkat: 'UBAH', fn: aPengaturanSimpan },
  rahasiaSimpan:   { modul: 'PENGATURAN', tingkat: 'UBAH', fn: aRahasiaSimpan },
  waUji:           { modul: 'PENGATURAN', tingkat: 'UBAH', fn: aWaUji },
  kesehatan:       { modul: 'PENGATURAN', tingkat: 'LIHAT', fn: aKesehatan }
};

function doGet() {
  return keluaran_({ ok: true, data: { aplikasi: 'Portal SPPG', versi: VERSI } });
}

function doPost(e) {
  var hasil;
  try {
    var masuk = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    hasil = { ok: true, data: jalankan_(masuk), versi: VERSI };
  } catch (err) {
    hasil = galatKeJawaban_(err);
  }
  return keluaran_(hasil);
}

/** Dipakai doPost dan uji: { aksi, token, data } → data jawaban. */
function jalankan_(masuk) {
  _memo = {};
  var def = AKSI[masuk.aksi];
  if (!def) throw galat_('AKSI', 'Permintaan tidak dikenal. Muat ulang aplikasi.');
  pastikanSkema_();
  var ctx = { akun: null, data: masuk.data || {} };
  if (!def.publik) {
    ctx = sesiDariToken_(masuk.token);
    ctx.data = masuk.data || {};
    if (def.modul) butuh_(ctx, def.modul, def.tingkat);
  }
  return def.fn(ctx.data, ctx);
}

function galat_(kode, pesan) {
  var e = new Error(pesan);
  e.kode = kode;
  return e;
}

function galatKeJawaban_(err) {
  if (err && err.kode) return { ok: false, kode: err.kode, pesan: err.message, versi: VERSI };
  console.error(err && err.stack ? err.stack : err);
  catatGalat_(err);
  return { ok: false, kode: 'SERVER', pesan: 'Ada kendala di server. Coba lagi sebentar; bila berulang, hubungi Admin.', versi: VERSI };
}

function keluaran_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// =====================================================================
// 3. LAPISAN DATA
// =====================================================================

var _memo = {};

function db_() {
  if (_memo.__db) return _memo.__db;
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('DB_ID');
  var ss = null;
  if (id) ss = SpreadsheetApp.openById(id);
  else {
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { ss = null; }
    if (!ss) throw galat_('DB', 'Portal belum dipasang. Admin perlu menjalankan fungsi pasangPortal sekali dari editor Apps Script.');
    props.setProperty('DB_ID', ss.getId());
  }
  _memo.__db = ss;
  return ss;
}

/**
 * JALANKAN SEKALI dari editor Apps Script (pilih pasangPortal → Run).
 * Membuat sendiri: folder "Portal SPPG" di Google Drive, spreadsheet database di dalamnya,
 * subfolder Cadangan dan Berkas, semua sheet, pemicu cadangan harian, dan kode Penyiapan Awal.
 * Aman dijalankan ulang: yang sudah ada tidak dibuat dua kali.
 */
function pasangPortal() {
  var props = PropertiesService.getScriptProperties();
  var folder = ambilFolder_('FOLDER_ID', 'Portal SPPG', null);
  if (!props.getProperty('DB_ID')) {
    var aktif = null;
    try { aktif = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    var ss = aktif || SpreadsheetApp.create('Portal SPPG - Database');
    if (!aktif) DriveApp.getFileById(ss.getId()).moveTo(folder);
    props.setProperty('DB_ID', ss.getId());
  }
  ambilFolder_('CADANGAN_ID', 'Cadangan', folder);
  ambilFolder_('BERKAS_ID', 'Berkas (foto & dokumen)', folder);
  _memo = {};
  pastikanSkema_(true);
  pasangPemicu();
  var siap = sudahDisiapkan_();
  var kode = siap ? '' : kodePenyiapan();
  Logger.log('==============================================');
  Logger.log('PORTAL SPPG TERPASANG (versi ' + VERSI + ')');
  Logger.log('Folder Drive  : ' + folder.getUrl());
  Logger.log('Spreadsheet   : ' + db_().getUrl());
  Logger.log(siap ? 'Portal sudah disiapkan sebelumnya. Kode tidak diperlukan.' : 'KODE PENYIAPAN : ' + kode);
  Logger.log('Langkah berikut: Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone > Deploy.');
  Logger.log('==============================================');
  return { folder: folder.getUrl(), spreadsheet: db_().getUrl(), kode: kode };
}

function ambilFolder_(kunciProp, nama, induk) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(kunciProp);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = induk ? induk.createFolder(nama) : DriveApp.createFolder(nama);
  props.setProperty(kunciProp, f.getId());
  return f;
}

function kolomSheet_(nama) {
  var s = SKEMA[nama];
  var k = s.kolom.map(function (c) { return c.k; });
  return s.tanpaMeta ? k : k.concat(META);
}

/** Membuat sheet yang belum ada dan menambah kolom yang kurang di ujung kanan. Hanya saat versi skema berubah. */
function pastikanSkema_(paksa) {
  var props = PropertiesService.getScriptProperties();
  if (!paksa && props.getProperty('VERSI_SKEMA') === String(VERSI_SKEMA)) return;
  denganKunci_(function () {
    var ss = db_();
    Object.keys(SKEMA).forEach(function (nama) {
      var kol = kolomSheet_(nama);
      var sh = ss.getSheetByName(nama);
      if (!sh) {
        sh = ss.insertSheet(nama);
        sh.getRange(1, 1, 1, kol.length).setValues([kol]).setFontWeight('bold');
        sh.setFrozenRows(1);
        sh.getRange(1, 1, Math.max(sh.getMaxRows(), 2), kol.length).setNumberFormat('@');
        return;
      }
      var lebar = Math.max(sh.getLastColumn(), 1);
      var ada = sh.getRange(1, 1, 1, lebar).getValues()[0].map(String);
      var kurang = kol.filter(function (k) { return ada.indexOf(k) < 0; });
      if (kurang.length) {
        sh.getRange(1, lebar + 1, 1, kurang.length).setValues([kurang]).setFontWeight('bold');
        sh.getRange(1, lebar + 1, sh.getMaxRows(), kurang.length).setNumberFormat('@');
      }
    });
    var awal = ss.getSheetByName('Sheet1') || ss.getSheetByName('Lembar1');
    if (awal && ss.getSheets().length > 1 && awal.getLastRow() === 0) ss.deleteSheet(awal);
    props.setProperty('VERSI_SKEMA', String(VERSI_SKEMA));
  });
}

/** Membaca sheet sebagai daftar objek (semua nilai teks). _r = nomor baris. Termasuk baris terhapus. */
function bacaSemua_(nama) {
  var kunci = 'T:' + nama;
  if (_memo[kunci]) return _memo[kunci];
  var sh = db_().getSheetByName(nama);
  if (!sh) throw galat_('DB', 'Sheet ' + nama + ' belum ada. Jalankan perbaikan skema di Pengaturan > Sistem.');
  var nilai = sh.getDataRange().getValues();
  var kepala = nilai[0].map(String);
  var baris = [];
  for (var i = 1; i < nilai.length; i++) {
    var r = nilai[i];
    if (r.join('') === '') continue;
    var o = { _r: i + 1 };
    for (var j = 0; j < kepala.length; j++) o[kepala[j]] = teks_(r[j]);
    baris.push(o);
  }
  _memo[kunci] = { kepala: kepala, baris: baris, sh: sh };
  return _memo[kunci];
}

/** Baris yang belum dihapus. */
function baca_(nama, saring) {
  var b = bacaSemua_(nama).baris.filter(function (o) { return !o.dihapus; });
  return saring ? b.filter(saring) : b;
}

function cari_(nama, id) {
  if (!id) return null;
  var b = baca_(nama);
  for (var i = 0; i < b.length; i++) if (b[i].id === id) return b[i];
  return null;
}

function teks_(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return Utilities.formatDate(v, zona_(), 'yyyy-MM-dd');
  return String(v);
}

function idBaru_(nama) {
  var awalan = SKEMA[nama].awalan;
  var props = PropertiesService.getScriptProperties();
  var kunci = 'NO_' + nama;
  var n = Number(props.getProperty(kunci) || 0);
  if (!n) {
    bacaSemua_(nama).baris.forEach(function (o) {
      var m = String(o.id || '').match(/(\d+)$/);
      if (m) n = Math.max(n, Number(m[1]));
    });
  }
  n += 1;
  props.setProperty(kunci, String(n));
  return awalan + '-' + ('0000' + n).slice(-Math.max(4, String(n).length));
}

/** Memeriksa dan merapikan nilai satu kolom menurut jenisnya. */
function rapikanNilai_(def, v) {
  if (v === null || v === undefined) v = '';
  if (typeof v === 'boolean') v = v ? 'YA' : '';
  v = String(v).trim();
  var label = def.l || def.k;
  if (v === '') {
    if (def.w) throw galat_('ISIAN', label + ' wajib diisi.');
    return '';
  }
  if (/^[=+@]/.test(v) || (/^-/.test(v) && !/^-\d+(\.\d+)?$/.test(v))) throw galat_('ISIAN', label + ' tidak boleh diawali tanda = + - @.');
  switch (def.t) {
    case 'n':
      v = v.replace(',', '.');
      if (!/^-?\d+(\.\d+)?$/.test(v)) throw galat_('ISIAN', label + ' harus berupa angka.');
      return v;
    case 'd':
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(new Date(v + 'T00:00:00').getTime())) throw galat_('ISIAN', label + ' harus tanggal yang benar.');
      return v;
    case 'j':
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw galat_('ISIAN', label + ' harus jam berbentuk 07:30.');
      return v;
    case 'p':
      if (def.p.indexOf(v) < 0) throw galat_('ISIAN', label + ' tidak ada dalam pilihan.');
      return v;
    case 'hp':
      var h = normalHp_(v);
      if (!h) throw galat_('ISIAN', label + ' tidak valid. Contoh: 081234567890.');
      return h;
    case 'nik':
      v = v.replace(/\D/g, '');
      if (v.length !== 16) throw galat_('ISIAN', label + ' harus 16 angka.');
      return v;
    case 'e':
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw galat_('ISIAN', label + ' tidak valid.');
      return v.toLowerCase();
    case 'u':
      if (!/^https:\/\//.test(v)) throw galat_('ISIAN', label + ' harus diawali https://');
      return v;
    case 'b':
      return /^(ya|true|1|y)$/i.test(v) ? 'YA' : '';
    case 'r':
      if (!cari_(def.ref, v)) throw galat_('ISIAN', label + ' tidak ditemukan.');
      return v;
    default:
      if (v.length > 2000) throw galat_('ISIAN', label + ' terlalu panjang.');
      return v;
  }
}

function defKolom_(nama, k) {
  var kol = SKEMA[nama].kolom;
  for (var i = 0; i < kol.length; i++) if (kol[i].k === k) return kol[i];
  return null;
}

function periksaUnik_(nama, obj, abaikanId) {
  var unik = SKEMA[nama].unik || [];
  if (!unik.length) return;
  var b = baca_(nama);
  unik.forEach(function (grup) {
    if (grup.some(function (k) { return !obj[k] && grup.length === 1; })) return;
    var bentrok = b.filter(function (o) {
      return o.id !== abaikanId && grup.every(function (k) { return String(o[k]).toLowerCase() === String(obj[k] || '').toLowerCase(); });
    })[0];
    if (bentrok) {
      var label = grup.map(function (k) { var d = defKolom_(nama, k); return (d && d.l) || k; }).join(' + ');
      throw galat_('GANDA', 'Sudah ada data dengan ' + label + ' yang sama.');
    }
  });
}

/** Menambah satu baris. data = nilai mentah; dirapikan dan diperiksa di sini. */
function tambah_(nama, data, ctx) {
  var s = SKEMA[nama];
  var obj = {};
  s.kolom.forEach(function (d) {
    if (d.k === 'id') return;
    var v = data[d.k];
    if ((v === undefined || v === '') && d.bawaan !== undefined) v = d.bawaan;
    obj[d.k] = rapikanNilai_(d, v);
  });
  periksaUnik_(nama, obj, null);
  obj.id = data.id && nama === 'PENGATURAN' ? data.id : idBaru_(nama);
  if (!s.tanpaMeta) {
    obj.sppg_id = 'SPPG-0001';
    obj.dibuat_pada = sekarang_();
    obj.dibuat_oleh = idAkun_(ctx);
    obj.diubah_pada = obj.dibuat_pada;
    obj.diubah_oleh = obj.dibuat_oleh;
    obj.dihapus = '';
  }
  tulisBaris_(nama, obj, null);
  if (nama !== 'AUDIT' && nama !== 'SESI') audit_(ctx, 'TAMBAH', nama, obj.id, saringRahasia_(obj));
  return obj;
}

/** Mengubah kolom yang dikirim saja. */
function ubah_(nama, id, patch, ctx, tanpaAudit) {
  var lama = cari_(nama, id);
  if (!lama) throw galat_('TIDAK_ADA', 'Data tidak ditemukan atau sudah dihapus.');
  var baru = {};
  Object.keys(lama).forEach(function (k) { baru[k] = lama[k]; });
  var berubah = {};
  Object.keys(patch).forEach(function (k) {
    var d = defKolom_(nama, k);
    if (!d || k === 'id') return;
    var v = rapikanNilai_(d, patch[k]);
    if (v !== lama[k]) { berubah[k] = [lama[k], v]; baru[k] = v; }
  });
  if (!Object.keys(berubah).length) return baru;
  periksaUnik_(nama, baru, id);
  if (!SKEMA[nama].tanpaMeta) { baru.diubah_pada = sekarang_(); baru.diubah_oleh = idAkun_(ctx); }
  tulisBaris_(nama, baru, lama._r);
  if (!tanpaAudit) audit_(ctx, 'UBAH', nama, id, saringRahasia_(berubah));
  return baru;
}

function hapusLunak_(nama, id, ctx) {
  var lama = cari_(nama, id);
  if (!lama) throw galat_('TIDAK_ADA', 'Data tidak ditemukan atau sudah dihapus.');
  lama.dihapus = sekarang_();
  lama.diubah_oleh = idAkun_(ctx);
  tulisBaris_(nama, lama, lama._r);
  audit_(ctx, 'HAPUS', nama, id, '');
  return true;
}

function tulisBaris_(nama, obj, nomorBaris) {
  var t = bacaSemua_(nama);
  var kepala = t.kepala;
  var baris = kepala.map(function (k) { return obj[k] === undefined ? '' : String(obj[k]); });
  var sh = t.sh;
  var r = nomorBaris || (sh.getLastRow() + 1);
  var rg = sh.getRange(r, 1, 1, kepala.length);
  rg.setNumberFormat('@');
  rg.setValues([baris]);
  var salinan = { _r: r };
  kepala.forEach(function (k, i) { salinan[k] = baris[i]; });
  if (nomorBaris) {
    for (var i = 0; i < t.baris.length; i++) if (t.baris[i]._r === nomorBaris) { t.baris[i] = salinan; break; }
  } else t.baris.push(salinan);
  return salinan;
}

function audit_(ctx, aksi, entitas, id, rincian) {
  try {
    var t = bacaSemua_('AUDIT');
    var obj = { id: 'AUD-' + new Date().getTime() + '-' + Math.floor(Math.random() * 1000), waktu: sekarang_(),
      akun_id: idAkun_(ctx), aksi: aksi, entitas: entitas, entitas_id: id || '',
      rincian: typeof rincian === 'string' ? rincian : JSON.stringify(rincian).slice(0, 4000) };
    var baris = t.kepala.map(function (k) { return obj[k] === undefined ? '' : String(obj[k]); });
    t.sh.appendRow(baris);
  } catch (e) { console.error('audit gagal', e); }
}

function saringRahasia_(o) {
  var r = {};
  Object.keys(o).forEach(function (k) {
    if (/^(hash|garam|token_hash|_r)$/.test(k)) return;
    r[k] = (k === 'nik' || k === 'no_rekening') && o[k] ? '***' : o[k];
  });
  return r;
}

function denganKunci_(fn) {
  var kunci = LockService.getScriptLock();
  if (!kunci.tryLock(20000)) throw galat_('SIBUK', 'Portal sedang sibuk. Coba lagi beberapa detik lagi.');
  try { return fn(); } finally { kunci.releaseLock(); }
}

// =====================================================================
// 4. AKSES
// =====================================================================

function hashSandi_(sandi, garam) {
  var h = garam + ':' + sandi;
  for (var i = 0; i < 200; i++) h = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h, Utilities.Charset.UTF_8));
  return h;
}

function hex_(bytes) {
  return bytes.map(function (b) { var v = (b < 0 ? b + 256 : b).toString(16); return v.length === 1 ? '0' + v : v; }).join('');
}

function acak_(n, huruf) {
  huruf = huruf || 'abcdefghjkmnpqrstuvwxyz23456789';
  var s = '';
  var u = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  for (var i = 0; i < n; i++) s += huruf.charAt(parseInt(u.substr((i * 2) % 60, 2), 16) % huruf.length);
  return s;
}

function sandiKuat_(s) {
  if (!s || String(s).length < 8) throw galat_('ISIAN', 'Kata sandi minimal 8 karakter.');
  if (!/\d/.test(s) || !/[a-zA-Z]/.test(s)) throw galat_('ISIAN', 'Kata sandi harus memuat huruf dan angka.');
  if (/^(12345678|password|sandi123|qwerty12)/i.test(s)) throw galat_('ISIAN', 'Kata sandi terlalu mudah ditebak.');
}

function setelSandi_(akun, sandi, harusGanti, ctx) {
  var garam = acak_(16);
  ubah_('AKUN', akun.id, { hash: hashSandi_(sandi, garam), garam: garam, harus_ganti: harusGanti ? 'YA' : '', gagal: '0', terkunci_sampai: '' }, ctx, true);
  audit_(ctx, harusGanti ? 'SANDI_SEMENTARA' : 'SANDI_DIGANTI', 'AKUN', akun.id, '');
}

function buatSesi_(akun, perangkat) {
  var token = acak_(40, 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789');
  var th = hashSandi_(token, 'sesi').slice(0, 40);
  var hari = Number(nilaiPengaturan_('SESI_HARI') || 30);
  var exp = new Date(new Date().getTime() + hari * 86400000);
  tambah_('SESI', { token_hash: th, akun_id: akun.id, kedaluwarsa: exp.toISOString(), perangkat: String(perangkat || '').slice(0, 120), aktif: 'YA' }, { akun: akun });
  CacheService.getScriptCache().put('s:' + th, JSON.stringify({ akun_id: akun.id, exp: exp.getTime() }), 21600);
  return token;
}

function sesiDariToken_(token) {
  if (!token) throw galat_('SESI', 'Silakan masuk terlebih dahulu.');
  var th = hashSandi_(String(token), 'sesi').slice(0, 40);
  var cache = CacheService.getScriptCache();
  var c = cache.get('s:' + th);
  var akunId = null;
  if (c) {
    var o = JSON.parse(c);
    if (o.exp > new Date().getTime()) akunId = o.akun_id;
  }
  if (!akunId) {
    var s = baca_('SESI', function (x) { return x.token_hash === th && x.aktif === 'YA'; })[0];
    if (!s || new Date(s.kedaluwarsa).getTime() < new Date().getTime()) throw galat_('SESI', 'Sesi Anda sudah berakhir. Silakan masuk lagi.');
    akunId = s.akun_id;
    cache.put('s:' + th, JSON.stringify({ akun_id: akunId, exp: new Date(s.kedaluwarsa).getTime() }), 21600);
  }
  var akun = cari_('AKUN', akunId);
  if (!akun || akun.status !== 'AKTIF') throw galat_('SESI', 'Akun Anda tidak aktif. Hubungi Admin.');
  var ctx = { akun: akun, tokenHash: th };
  lengkapiKonteks_(ctx);
  return ctx;
}

/** Mengisi orang, peran, hak, divisi dan instansi milik akun. */
function lengkapiKonteks_(ctx) {
  var akun = ctx.akun;
  ctx.orang = cari_('ORANG', akun.orang_id) || {};
  var peranIds = baca_('AKUN_PERAN', function (x) { return x.akun_id === akun.id; }).map(function (x) { return x.peran_id; });
  ctx.peran = baca_('PERAN', function (p) { return peranIds.indexOf(p.id) >= 0 && p.status === 'AKTIF'; });
  var kodePeran = ctx.peran.map(function (p) { return p.kode; });
  ctx.admin = kodePeran.indexOf('ADMIN') >= 0;
  var hak = {};
  MODUL.forEach(function (m) { hak[m.k] = { tingkat: '', cakupan: '' }; });
  var semuaHak = baca_('HAK');
  ctx.peran.forEach(function (p) {
    semuaHak.forEach(function (h) {
      if (h.peran_id !== p.id || !hak[h.modul]) return;
      var cur = hak[h.modul];
      if (TINGKAT[h.tingkat] > TINGKAT[cur.tingkat] || (TINGKAT[h.tingkat] === TINGKAT[cur.tingkat] && CAKUPAN[h.cakupan] > CAKUPAN[cur.cakupan])) {
        hak[h.modul] = { tingkat: h.tingkat, cakupan: h.cakupan || 'SEMUA' };
      }
    });
  });
  ctx.hak = hak;
  var rel = baca_('RELAWAN', function (r) { return r.orang_id === akun.orang_id; })[0];
  ctx.relawan = rel || null;
  ctx.divisiId = rel ? rel.divisi_id : '';
  ctx.instansiIds = baca_('PIC_INSTANSI', function (p) { return p.orang_id === akun.orang_id && p.status === 'AKTIF'; }).map(function (p) { return p.instansi_id; });
}

function butuh_(ctx, modul, tingkat) {
  var h = ctx.hak[modul];
  if (!h || TINGKAT[h.tingkat] < TINGKAT[tingkat || 'LIHAT']) throw galat_('AKSES', 'Anda tidak punya izin untuk ini.');
  return h;
}

function idAkun_(ctx) { return ctx && ctx.akun ? ctx.akun.id : 'SISTEM'; }

// =====================================================================
// 5. PENYIAPAN AWAL
// =====================================================================

/** Jalankan SEKALI dari editor Apps Script. Mencetak kode 6 huruf untuk layar Penyiapan Awal. */
function kodePenyiapan() {
  db_();
  pastikanSkema_(true);
  var kode = acak_(6, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
  PropertiesService.getScriptProperties().setProperty('KODE_PENYIAPAN', kode);
  Logger.log('Kode Penyiapan Awal: ' + kode + '  (masukkan di layar Penyiapan Awal portal; sekali pakai)');
  return kode;
}

function sudahDisiapkan_() {
  var admin = baca_('PERAN', function (p) { return p.kode === 'ADMIN'; })[0];
  if (!admin) return false;
  return baca_('AKUN_PERAN', function (x) { return x.peran_id === admin.id; }).length > 0;
}

function aSiapkan(d) {
  return denganKunci_(function () {
    _memo = { __db: _memo.__db };
    if (sudahDisiapkan_()) throw galat_('SUDAH', 'Portal sudah disiapkan. Silakan masuk.');
    var props = PropertiesService.getScriptProperties();
    var kode = props.getProperty('KODE_PENYIAPAN');
    if (!kode || String(d.kode || '').toUpperCase().trim() !== kode) throw galat_('KODE', 'Kode penyiapan salah. Jalankan fungsi kodePenyiapan di editor Apps Script untuk melihat kodenya.');
    var p = d.profil || {}, a = d.admin || {};
    if (!p.nama) throw galat_('ISIAN', 'Nama SPPG wajib diisi.');
    if (!a.nama || !a.hp) throw galat_('ISIAN', 'Nama dan nomor HP Admin wajib diisi.');
    sandiKuat_(a.sandi);
    var ctx = { akun: null };

    seedPeran_(ctx);
    seedPengaturan_(ctx);
    seedAturanKolom_(ctx);
    tambah_('PROFIL_SPPG', { nama: p.nama, kabupaten: p.kabupaten, alamat: p.alamat, kepala_nama: p.kepala_nama,
      radius_m: '100', zona: ZONA_BAWAAN }, ctx);

    (d.divisi || []).forEach(function (n, i) {
      if (String(n || '').trim()) tambah_('DIVISI', { nama: n, urutan: String(i + 1), status: 'AKTIF' }, ctx);
    });
    (d.shift || []).forEach(function (s) {
      if (s && s.nama && s.jam_mulai && s.jam_selesai) tambah_('SHIFT', { nama: s.nama, jam_mulai: s.jam_mulai, jam_selesai: s.jam_selesai, aturan_hari: 'SELESAI', status: 'AKTIF' }, ctx);
    });

    var orang = tambah_('ORANG', { nama: a.nama, hp: a.hp }, ctx);
    var akun = tambah_('AKUN', { orang_id: orang.id, login: orang.hp, status: 'AKTIF', gagal: '0' }, ctx);
    setelSandi_(akun, a.sandi, false, ctx);
    var peranAdmin = baca_('PERAN', function (x) { return x.kode === 'ADMIN'; })[0];
    tambah_('AKUN_PERAN', { akun_id: akun.id, peran_id: peranAdmin.id }, ctx);
    if (a.jabatan) tambah_('STAF', { orang_id: orang.id, jabatan_staf: a.jabatan, status: 'AKTIF' }, ctx);

    props.deleteProperty('KODE_PENYIAPAN');
    audit_({ akun: akun }, 'PENYIAPAN_AWAL', 'PROFIL_SPPG', '', { nama: p.nama });
    return { selesai: true, login: orang.hp };
  });
}

function seedPeran_(ctx) {
  PERAN_BAWAAN.forEach(function (pb) {
    var ada = baca_('PERAN', function (x) { return x.kode === pb.kode; })[0];
    var peran = ada || tambah_('PERAN', { kode: pb.kode, nama: pb.nama, keterangan: pb.ket, bawaan: 'YA', status: 'AKTIF' }, ctx);
    if (ada) return;
    var daftar = pb.hak === '*:UBAH:SEMUA'
      ? MODUL.map(function (m) { return m.k + ':' + (m.k === 'PENGATURAN' ? 'UBAH' : 'SETUJU') + ':SEMUA'; })
      : pb.hak.split(',');
    daftar.forEach(function (s) {
      var x = s.split(':');
      tambah_('HAK', { peran_id: peran.id, modul: x[0], tingkat: x[1], cakupan: x[2] }, ctx);
    });
  });
}

function seedPengaturan_(ctx) {
  Object.keys(PENGATURAN_BAWAAN).forEach(function (k) {
    if (!baca_('PENGATURAN', function (x) { return x.kunci === k; }).length) {
      tambah_('PENGATURAN', { kunci: k, nilai: PENGATURAN_BAWAAN[k][0], keterangan: PENGATURAN_BAWAAN[k][1] }, ctx);
    }
  });
}

function seedAturanKolom_(ctx) {
  var i = 0;
  Object.keys(ATURAN_KOLOM_BAWAAN).forEach(function (k) {
    i++;
    if (baca_('ATURAN_KOLOM', function (x) { return x.entitas === 'ORANG' && x.kolom === k; }).length) return;
    var a = ATURAN_KOLOM_BAWAAN[k];
    tambah_('ATURAN_KOLOM', { entitas: 'ORANG', kolom: k, ubah_sendiri: a[0], wajib: a[1] ? 'YA' : '', urutan: String(i) }, ctx);
  });
}

// =====================================================================
// 6. AKSI UMUM
// =====================================================================

function profilSppg_() {
  return baca_('PROFIL_SPPG')[0] || {};
}

function aStatus() {
  var siap = sudahDisiapkan_();
  var p = siap ? profilSppg_() : {};
  return { versi: VERSI, disiapkan: siap, nama: p.nama || '', logo: p.logo_url || '', warna: p.warna || '',
    lupaSandiAktif: siap && waAktif_() };
}

function aMasuk(d) {
  var login = String(d.login || '').trim();
  var sandi = String(d.sandi || '');
  if (!login || !sandi) throw galat_('ISIAN', 'Isi nomor HP (atau NIK) dan kata sandi.');
  return denganKunci_(function () {
    var akun = cariAkunLogin_(login);
    var salah = galat_('MASUK', 'Nomor HP/NIK atau kata sandi salah.');
    if (!akun) throw salah;
    if (akun.status !== 'AKTIF') throw galat_('MASUK', 'Akun ini tidak aktif. Hubungi Admin.');
    var kini = new Date().getTime();
    if (akun.terkunci_sampai && new Date(akun.terkunci_sampai).getTime() > kini) {
      throw galat_('TERKUNCI', 'Terlalu banyak percobaan. Coba lagi setelah ' + Utilities.formatDate(new Date(akun.terkunci_sampai), zona_(), 'HH:mm') + '.');
    }
    if (hashSandi_(sandi, akun.garam) !== akun.hash) {
      var g = Number(akun.gagal || 0) + 1;
      var patch = { gagal: String(g) };
      if (g >= 5) { patch.terkunci_sampai = new Date(kini + 15 * 60000).toISOString(); patch.gagal = '0'; }
      ubah_('AKUN', akun.id, patch, { akun: akun }, true);
      throw salah;
    }
    ubah_('AKUN', akun.id, { gagal: '0', terkunci_sampai: '', terakhir_masuk: sekarang_() }, { akun: akun }, true);
    var token = buatSesi_(akun, d.perangkat);
    audit_({ akun: akun }, 'MASUK', 'AKUN', akun.id, '');
    var ctx = { akun: cari_('AKUN', akun.id), tokenHash: '' };
    lengkapiKonteks_(ctx);
    return { token: token, sesi: ringkasSesi_(ctx) };
  });
}

function cariAkunLogin_(login) {
  var hp = normalHp_(login);
  var akun = null;
  if (hp) akun = baca_('AKUN', function (a) { return a.login === hp; })[0];
  if (!akun) {
    var nik = login.replace(/\D/g, '');
    if (nik.length === 16) {
      var o = baca_('ORANG', function (x) { return x.nik === nik; })[0];
      if (o) akun = baca_('AKUN', function (a) { return a.orang_id === o.id; })[0];
    }
  }
  return akun || null;
}

function aKeluar(d, ctx) {
  var s = baca_('SESI', function (x) { return x.token_hash === ctx.tokenHash; })[0];
  if (s) ubah_('SESI', s.id, { aktif: '' }, ctx, true);
  CacheService.getScriptCache().remove('s:' + ctx.tokenHash);
  return true;
}

function keluarkanSemuaSesi_(akunId, ctx, kecualiHash) {
  var cache = CacheService.getScriptCache();
  baca_('SESI', function (x) { return x.akun_id === akunId && x.aktif === 'YA' && x.token_hash !== kecualiHash; }).forEach(function (s) {
    ubah_('SESI', s.id, { aktif: '' }, ctx, true);
    cache.remove('s:' + s.token_hash);
  });
}

function aSesi(d, ctx) { return ringkasSesi_(ctx); }

function ringkasSesi_(ctx) {
  var p = profilSppg_();
  var menu = MODUL.filter(function (m) { return TINGKAT[ctx.hak[m.k].tingkat] > 0; }).map(function (m) {
    return { k: m.k, nama: m.nama, tingkat: ctx.hak[m.k].tingkat, cakupan: ctx.hak[m.k].cakupan };
  });
  return {
    akun: { id: ctx.akun.id, login: samarHp_(ctx.akun.login), harusGanti: ctx.akun.harus_ganti === 'YA' },
    orang: { id: ctx.orang.id, nama: ctx.orang.nama, panggilan: ctx.orang.panggilan, foto: ctx.orang.foto_url },
    peran: ctx.peran.map(function (x) { return { kode: x.kode, nama: x.nama }; }),
    admin: ctx.admin, hak: ctx.hak, menu: menu,
    sppg: { nama: p.nama, logo: p.logo_url, warna: p.warna, kabupaten: p.kabupaten },
    versi: VERSI
  };
}

function aGantiSandi(d, ctx) {
  if (hashSandi_(String(d.lama || ''), ctx.akun.garam) !== ctx.akun.hash) throw galat_('ISIAN', 'Kata sandi lama salah.');
  sandiKuat_(d.baru);
  return denganKunci_(function () {
    setelSandi_(ctx.akun, d.baru, false, ctx);
    keluarkanSemuaSesi_(ctx.akun.id, ctx, ctx.tokenHash);
    return true;
  });
}

function aBeranda(d, ctx) {
  var divisi = baca_('DIVISI', function (x) { return x.status === 'AKTIF'; });
  var rel = baca_('RELAWAN', function (x) { return x.status === 'AKTIF'; });
  var h = ctx.hak.BERANDA;
  var hasil = { sppg: profilSppg_().nama, tanggal: Utilities.formatDate(new Date(), zona_(), 'yyyy-MM-dd') };
  var kelengkapan = hitungKelengkapan_(ctx.orang);
  hasil.saya = { kelengkapan: kelengkapan };
  if (h.cakupan === 'SEMUA') {
    hasil.ringkas = {
      relawanAktif: rel.length,
      divisi: divisi.length,
      shift: baca_('SHIFT', function (x) { return x.status === 'AKTIF'; }).length,
      instansi: baca_('INSTANSI', function (x) { return x.status === 'AKTIF'; }).length,
      akunAktif: baca_('AKUN', function (x) { return x.status === 'AKTIF'; }).length
    };
    hasil.perDivisi = divisi.map(function (v) {
      return { nama: v.nama, jumlah: rel.filter(function (r) { return r.divisi_id === v.id; }).length };
    });
    var p = profilSppg_();
    hasil.penyiapan = [
      { k: 'profil', label: 'Lengkapi profil SPPG dan titik lokasi dapur', selesai: !!(p.alamat && p.lat && p.lng) },
      { k: 'divisi', label: 'Isi divisi', selesai: divisi.length > 0 },
      { k: 'jabatan', label: 'Isi jabatan', selesai: baca_('JABATAN').length > 0 },
      { k: 'shift', label: 'Isi shift', selesai: hasil.ringkas.shift > 0 },
      { k: 'relawan', label: 'Tambahkan relawan', selesai: rel.length > 0 },
      { k: 'instansi', label: 'Tambahkan instansi penerima manfaat', selesai: hasil.ringkas.instansi > 0 },
      { k: 'wa', label: 'Sambungkan WhatsApp untuk lupa sandi', selesai: waAktif_() }
    ];
    if (TINGKAT[ctx.hak.ORANG.tingkat] >= 2) hasil.ajuanMenunggu = baca_('AJUAN_UBAH_DATA', function (x) { return x.status === 'MENUNGGU'; }).length;
  } else if (h.cakupan === 'DIVISI' && ctx.divisiId) {
    var dv = cari_('DIVISI', ctx.divisiId) || {};
    hasil.divisiSaya = { nama: dv.nama, jumlah: rel.filter(function (r) { return r.divisi_id === ctx.divisiId; }).length };
  }
  return hasil;
}

// =====================================================================
// 7. DATA INDUK GENERIK
// =====================================================================

var ENTITAS_GENERIK = ['DIVISI', 'JABATAN', 'SHIFT', 'INSTANSI'];

function entitasGenerik_(nama) {
  if (ENTITAS_GENERIK.indexOf(nama) < 0) throw galat_('AKSES', 'Data ini tidak bisa diubah dari layar ini.');
  return SKEMA[nama];
}

/** Definisi kolom yang aman dikirim ke tampilan (untuk membangun formulir). */
function defUntukLayar_(nama) {
  var s = SKEMA[nama];
  return {
    entitas: nama, judul: s.judul || nama, tampil: s.tampil || [],
    kolom: s.kolom.filter(function (d) { return d.k !== 'id' && d.l; }).map(function (d) {
      return { k: d.k, l: d.l, t: d.t || 't', w: !!d.w, p: d.p || null, pl: d.pl || null, ref: d.ref || null, bawaan: d.bawaan || '' };
    })
  };
}

function pilihanRef_(nama) {
  return baca_(nama, function (x) { return !x.status || x.status === 'AKTIF'; }).map(function (x) { return { id: x.id, nama: x.nama }; });
}

function aDaftar(d, ctx) {
  var s = entitasGenerik_(d.entitas);
  butuh_(ctx, s.modul, 'LIHAT');
  var def = defUntukLayar_(d.entitas);
  var refs = {};
  def.kolom.forEach(function (k) { if (k.ref && !refs[k.ref]) refs[k.ref] = pilihanRef_(k.ref); });
  var baris = baca_(d.entitas).map(function (o) {
    var r = { id: o.id };
    def.kolom.forEach(function (k) { r[k.k] = o[k.k]; });
    return r;
  });
  baris.sort(function (a, b) { return (Number(a.urutan || 999) - Number(b.urutan || 999)) || String(a.nama).localeCompare(String(b.nama)); });
  return { def: def, baris: baris, refs: refs, bolehUbah: TINGKAT[ctx.hak[s.modul].tingkat] >= 2 };
}

function aSimpan(d, ctx) {
  var s = entitasGenerik_(d.entitas);
  butuh_(ctx, s.modul, 'UBAH');
  return denganKunci_(function () {
    var data = d.data || {};
    var bersih = {};
    s.kolom.forEach(function (k) { if (k.k !== 'id' && data[k.k] !== undefined) bersih[k.k] = data[k.k]; });
    return data.id ? ubah_(d.entitas, data.id, bersih, ctx) : tambah_(d.entitas, bersih, ctx);
  });
}

function aHapus(d, ctx) {
  var s = entitasGenerik_(d.entitas);
  butuh_(ctx, s.modul, 'UBAH');
  return denganKunci_(function () {
    var dipakai = rujukanKe_(d.entitas, d.id);
    if (dipakai) throw galat_('DIPAKAI', 'Tidak bisa dihapus karena masih dipakai oleh ' + dipakai + '. Ubah statusnya menjadi Nonaktif.');
    return hapusLunak_(d.entitas, d.id, ctx);
  });
}

/** Mengembalikan nama data lain yang masih merujuk id ini, atau kosong. */
function rujukanKe_(nama, id) {
  var hasil = '';
  Object.keys(SKEMA).some(function (lain) {
    return SKEMA[lain].kolom.some(function (k) {
      if (k.ref !== nama) return false;
      var n = baca_(lain, function (o) { return o[k.k] === id; }).length;
      if (n) hasil = n + ' data ' + (SKEMA[lain].judul || lain.toLowerCase());
      return n > 0;
    });
  });
  return hasil;
}

// =====================================================================
// 8. ORANG, AKUN, PERAN
// =====================================================================

var JENIS_ORANG = {
  RELAWAN: { sheet: 'RELAWAN', peranBawaan: 'RELAWAN' },
  STAF: { sheet: 'STAF', peranBawaan: '' },
  PIC: { sheet: 'PIC_INSTANSI', peranBawaan: 'PIC' }
};

function aOrangDaftar(d, ctx) {
  var jenis = JENIS_ORANG[d.jenis] ? d.jenis : 'RELAWAN';
  var sheet = JENIS_ORANG[jenis].sheet;
  var h = ctx.hak.ORANG;
  var semuaOrang = {};
  baca_('ORANG').forEach(function (o) { semuaOrang[o.id] = o; });
  var akunPer = {};
  baca_('AKUN').forEach(function (a) { akunPer[a.orang_id] = a; });
  var peranPer = {};
  var namaPeran = {};
  baca_('PERAN').forEach(function (p) { namaPeran[p.id] = p; });
  baca_('AKUN_PERAN').forEach(function (x) { if (namaPeran[x.peran_id]) (peranPer[x.akun_id] = peranPer[x.akun_id] || []).push(namaPeran[x.peran_id]); });
  var nama = function (ent, id) { var o = id && cari_(ent, id); return o ? o.nama : ''; };
  var lihatSensitif = h.cakupan === 'SEMUA';

  var baris = baca_(sheet).filter(function (x) {
    if (h.cakupan === 'DIVISI') return jenis === 'RELAWAN' && x.divisi_id === ctx.divisiId;
    if (h.cakupan === 'DIRI') return x.orang_id === ctx.akun.orang_id;
    return true;
  }).map(function (x) {
    var o = semuaOrang[x.orang_id] || {};
    var a = akunPer[x.orang_id];
    return {
      id: x.id, orang_id: x.orang_id, nama: o.nama, panggilan: o.panggilan,
      hp: lihatSensitif ? o.hp : samarHp_(o.hp), nik: lihatSensitif ? o.nik : (o.nik ? '••••' + o.nik.slice(-4) : ''),
      divisi_id: x.divisi_id || '', divisi: nama('DIVISI', x.divisi_id), jabatan_id: x.jabatan_id || '', jabatan: nama('JABATAN', x.jabatan_id) || x.jabatan_staf || '',
      instansi_id: x.instansi_id || '', instansi: nama('INSTANSI', x.instansi_id), peran_pic: x.peran_pic || '',
      tgl_mulai: x.tgl_mulai, status: x.status,
      akun: a ? { id: a.id, status: a.status, terakhir: a.terakhir_masuk, peran: (peranPer[a.id] || []).map(function (p) { return p.nama; }),
        peranKode: (peranPer[a.id] || []).map(function (p) { return p.kode; }) } : null,
      kelengkapan: hitungKelengkapan_(o).persen
    };
  });
  baris.sort(function (a, b) { return String(a.nama).localeCompare(String(b.nama)); });
  return {
    jenis: jenis, baris: baris,
    orangDef: defUntukLayar_('ORANG'), detailDef: defUntukLayar_(sheet),
    refs: { DIVISI: pilihanRef_('DIVISI'), JABATAN: pilihanRef_('JABATAN'), INSTANSI: pilihanRef_('INSTANSI') },
    peran: baca_('PERAN', function (p) { return p.status === 'AKTIF'; }).map(function (p) { return { id: p.id, kode: p.kode, nama: p.nama }; }),
    bolehUbah: TINGKAT[h.tingkat] >= 2 && h.cakupan === 'SEMUA'
  };
}

/** Data lengkap satu orang + baris relawan/staf/PIC untuk formulir ubah. Hanya pengelola. */
function aOrangDetail(d, ctx) {
  if (ctx.hak.ORANG.cakupan !== 'SEMUA') throw galat_('AKSES', 'Hanya pengelola yang bisa membuka data lengkap.');
  var jenis = JENIS_ORANG[d.jenis] ? d.jenis : 'RELAWAN';
  var o = cari_('ORANG', d.orang_id);
  if (!o) throw galat_('TIDAK_ADA', 'Data tidak ditemukan.');
  var det = d.id ? cari_(JENIS_ORANG[jenis].sheet, d.id) : null;
  var bersih = function (x, ent) { var r = { id: x.id }; SKEMA[ent].kolom.forEach(function (k) { if (k.k !== 'id') r[k.k] = x[k.k] || ''; }); return r; };
  return { orang: bersih(o, 'ORANG'), detail: det ? bersih(det, JENIS_ORANG[jenis].sheet) : null, kelengkapan: hitungKelengkapan_(o) };
}

/** Menambah/mengubah satu orang beserta data relawan/staf/PIC-nya. Data diri tidak pernah disalin. */
function aOrangSimpan(d, ctx) {
  if (ctx.hak.ORANG.cakupan !== 'SEMUA') throw galat_('AKSES', 'Hanya pengelola yang bisa mengubah data orang.');
  var jenis = JENIS_ORANG[d.jenis] ? d.jenis : 'RELAWAN';
  var sheet = JENIS_ORANG[jenis].sheet;
  return denganKunci_(function () {
    var o = d.orang || {};
    var orang;
    var bersihOrang = {};
    SKEMA.ORANG.kolom.forEach(function (k) { if (k.k !== 'id' && o[k.k] !== undefined) bersihOrang[k.k] = o[k.k]; });
    if (o.id) orang = ubah_('ORANG', o.id, bersihOrang, ctx);
    else {
      var hp = normalHp_(o.hp);
      var sudah = hp && baca_('ORANG', function (x) { return x.hp === hp; })[0];
      orang = sudah ? ubah_('ORANG', sudah.id, bersihOrang, ctx) : tambah_('ORANG', bersihOrang, ctx);
    }
    var det = d.detail || {};
    var bersih = {};
    SKEMA[sheet].kolom.forEach(function (k) { if (k.k !== 'id' && k.k !== 'orang_id' && det[k.k] !== undefined) bersih[k.k] = det[k.k]; });
    bersih.orang_id = orang.id;
    var detail;
    if (det.id) detail = ubah_(sheet, det.id, bersih, ctx);
    else {
      var ada = jenis !== 'PIC' && baca_(sheet, function (x) { return x.orang_id === orang.id; })[0];
      if (ada) throw galat_('GANDA', orang.nama + ' sudah terdaftar sebagai ' + jenis.toLowerCase() + '.');
      detail = tambah_(sheet, bersih, ctx);
    }
    var akun = baca_('AKUN', function (a) { return a.orang_id === orang.id; })[0];
    if (akun && orang.hp && akun.login !== orang.hp) ubah_('AKUN', akun.id, { login: orang.hp }, ctx);
    return { orang_id: orang.id, id: detail.id };
  });
}

/** Membuat akun untuk orang yang sudah ada. Sandi sementara ditampilkan sekali dan (bila aktif) dikirim lewat WhatsApp. */
function aAkunBuat(d, ctx) {
  if (ctx.hak.ORANG.cakupan !== 'SEMUA') throw galat_('AKSES', 'Hanya pengelola yang bisa membuat akun.');
  return denganKunci_(function () {
    var orang = cari_('ORANG', d.orang_id);
    if (!orang) throw galat_('TIDAK_ADA', 'Orang tidak ditemukan.');
    if (!orang.hp) throw galat_('ISIAN', 'Isi nomor HP ' + orang.nama + ' dulu. Nomor HP dipakai untuk masuk.');
    if (baca_('AKUN', function (a) { return a.orang_id === orang.id; }).length) throw galat_('GANDA', orang.nama + ' sudah punya akun.');
    var akun = tambah_('AKUN', { orang_id: orang.id, login: orang.hp, status: 'AKTIF', gagal: '0' }, ctx);
    var sandi = acak_(4, 'abcdefghjkmnpqrstuvwxyz') + acak_(4, '23456789');
    setelSandi_(akun, sandi, true, ctx);
    var peranKode = (d.peran && d.peran.length) ? d.peran : [];
    if (!peranKode.length) {
      if (baca_('RELAWAN', function (x) { return x.orang_id === orang.id; }).length) peranKode.push('RELAWAN');
      if (baca_('PIC_INSTANSI', function (x) { return x.orang_id === orang.id; }).length) peranKode.push('PIC');
    }
    aturPeran_(akun.id, peranKode, ctx);
    var terkirim = false;
    if (d.kirimWa && waAktif_()) {
      terkirim = kirimWa_(orang.hp, 'Akun ' + profilSppg_().nama + ' Anda sudah dibuat.\nMasuk dengan nomor HP ini dan kata sandi sementara: ' + sandi + '\nAnda akan diminta menggantinya saat pertama masuk.');
    }
    return { akun_id: akun.id, login: orang.hp, sandiSementara: sandi, terkirimWa: terkirim };
  });
}

function aAkunReset(d, ctx) {
  if (ctx.hak.ORANG.cakupan !== 'SEMUA') throw galat_('AKSES', 'Hanya pengelola yang bisa mengatur ulang sandi.');
  return denganKunci_(function () {
    var akun = cari_('AKUN', d.akun_id);
    if (!akun) throw galat_('TIDAK_ADA', 'Akun tidak ditemukan.');
    var target = { akun: akun };
    lengkapiKonteks_(target);
    if (target.admin && !ctx.admin) throw galat_('AKSES', 'Sandi akun Admin hanya bisa diatur ulang oleh Admin.');
    var sandi = acak_(4, 'abcdefghjkmnpqrstuvwxyz') + acak_(4, '23456789');
    setelSandi_(akun, sandi, true, ctx);
    keluarkanSemuaSesi_(akun.id, ctx, '');
    var terkirim = d.kirimWa && waAktif_() ? kirimWa_(akun.login, 'Kata sandi akun ' + profilSppg_().nama + ' Anda diatur ulang oleh pengelola.\nSandi sementara: ' + sandi) : false;
    return { sandiSementara: sandi, terkirimWa: terkirim };
  });
}

function aAkunStatus(d, ctx) {
  if (ctx.hak.ORANG.cakupan !== 'SEMUA') throw galat_('AKSES', 'Hanya pengelola yang bisa mengubah status akun.');
  if (d.akun_id === ctx.akun.id) throw galat_('ISIAN', 'Anda tidak bisa menonaktifkan akun Anda sendiri.');
  return denganKunci_(function () {
    var akun = ubah_('AKUN', d.akun_id, { status: d.status === 'AKTIF' ? 'AKTIF' : 'NONAKTIF' }, ctx);
    if (akun.status !== 'AKTIF') keluarkanSemuaSesi_(akun.id, ctx, '');
    return { status: akun.status };
  });
}

function aAkunPeran(d, ctx) {
  return denganKunci_(function () {
    if (!cari_('AKUN', d.akun_id)) throw galat_('TIDAK_ADA', 'Akun tidak ditemukan.');
    aturPeran_(d.akun_id, d.peran || [], ctx);
    return true;
  });
}

/** Menyamakan peran akun dengan daftar kode. Admin terakhir tidak bisa dicabut. */
function aturPeran_(akunId, kodeList, ctx) {
  var peranSemua = baca_('PERAN');
  var target = peranSemua.filter(function (p) { return kodeList.indexOf(p.kode) >= 0; }).map(function (p) { return p.id; });
  var adminId = (peranSemua.filter(function (p) { return p.kode === 'ADMIN'; })[0] || {}).id;
  var sekarang = baca_('AKUN_PERAN', function (x) { return x.akun_id === akunId; });
  sekarang.forEach(function (x) {
    if (target.indexOf(x.peran_id) >= 0) return;
    if (x.peran_id === adminId && baca_('AKUN_PERAN', function (y) { return y.peran_id === adminId; }).length <= 1) {
      throw galat_('ISIAN', 'Harus ada paling sedikit satu Admin.');
    }
    hapusLunak_('AKUN_PERAN', x.id, ctx);
  });
  target.forEach(function (pid) {
    if (!sekarang.some(function (x) { return x.peran_id === pid; })) tambah_('AKUN_PERAN', { akun_id: akunId, peran_id: pid }, ctx);
  });
}

function aPeranDaftar() {
  var peran = baca_('PERAN');
  var hak = baca_('HAK');
  var jumlah = {};
  baca_('AKUN_PERAN').forEach(function (x) { jumlah[x.peran_id] = (jumlah[x.peran_id] || 0) + 1; });
  return {
    modul: MODUL,
    peran: peran.map(function (p) {
      var m = {};
      hak.filter(function (h) { return h.peran_id === p.id; }).forEach(function (h) { m[h.modul] = { tingkat: h.tingkat, cakupan: h.cakupan }; });
      return { id: p.id, kode: p.kode, nama: p.nama, keterangan: p.keterangan, bawaan: p.bawaan === 'YA', status: p.status, hak: m, jumlahAkun: jumlah[p.id] || 0 };
    })
  };
}

function aPeranSimpan(d, ctx) {
  return denganKunci_(function () {
    if (d.id) {
      var lama = cari_('PERAN', d.id);
      if (!lama) throw galat_('TIDAK_ADA', 'Peran tidak ditemukan.');
      if (lama.kode === 'ADMIN' && d.status && d.status !== 'AKTIF') throw galat_('ISIAN', 'Peran Admin tidak bisa dinonaktifkan.');
      return ubah_('PERAN', d.id, { nama: d.nama, keterangan: d.keterangan, status: d.status || lama.status }, ctx);
    }
    var kode = String(d.nama || '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24);
    if (!kode) throw galat_('ISIAN', 'Nama peran wajib diisi.');
    return tambah_('PERAN', { kode: kode, nama: d.nama, keterangan: d.keterangan, bawaan: '', status: 'AKTIF' }, ctx);
  });
}

/** d = { peran_id, hak: { MODUL: { tingkat, cakupan } } } */
function aHakSimpan(d, ctx) {
  return denganKunci_(function () {
    var peran = cari_('PERAN', d.peran_id);
    if (!peran) throw galat_('TIDAK_ADA', 'Peran tidak ditemukan.');
    var ada = baca_('HAK', function (h) { return h.peran_id === peran.id; });
    MODUL.forEach(function (m) {
      var baru = (d.hak || {})[m.k];
      if (!baru) return;
      var t = baru.tingkat || '', c = t ? (baru.cakupan || 'SEMUA') : '';
      if (peran.kode === 'ADMIN' && m.k === 'PENGATURAN' && TINGKAT[t] < 2) throw galat_('ISIAN', 'Hak Pengaturan milik Admin tidak bisa dikurangi, supaya portal tidak terkunci.');
      var lama = ada.filter(function (h) { return h.modul === m.k; })[0];
      if (lama) ubah_('HAK', lama.id, { tingkat: t, cakupan: c }, ctx);
      else if (t) tambah_('HAK', { peran_id: peran.id, modul: m.k, tingkat: t, cakupan: c }, ctx);
    });
    CacheService.getScriptCache().remove('hak');
    return true;
  });
}

function aAturanKolom() {
  var aturan = baca_('ATURAN_KOLOM', function (x) { return x.entitas === 'ORANG'; });
  return defUntukLayar_('ORANG').kolom.map(function (k) {
    var a = aturan.filter(function (x) { return x.kolom === k.k; })[0] || {};
    return { id: a.id || '', kolom: k.k, label: k.l, ubah_sendiri: a.ubah_sendiri || 'TIDAK', wajib: a.wajib === 'YA' };
  });
}

function aAturanKolomSimpan(d, ctx) {
  return denganKunci_(function () {
    (d.aturan || []).forEach(function (a) {
      if (!defKolom_('ORANG', a.kolom)) return;
      var patch = { ubah_sendiri: a.ubah_sendiri, wajib: a.wajib ? 'YA' : '' };
      var ada = baca_('ATURAN_KOLOM', function (x) { return x.entitas === 'ORANG' && x.kolom === a.kolom; })[0];
      if (ada) ubah_('ATURAN_KOLOM', ada.id, patch, ctx);
      else tambah_('ATURAN_KOLOM', { entitas: 'ORANG', kolom: a.kolom, ubah_sendiri: a.ubah_sendiri, wajib: a.wajib ? 'YA' : '' }, ctx);
    });
    return aAturanKolom();
  });
}

// =====================================================================
// 9. PROFIL SAYA DAN AJUAN
// =====================================================================

function labelPilihan_(ent, k, v) {
  var d = defKolom_(ent, k);
  if (!d || !d.pl) return v;
  var i = d.p.indexOf(v);
  return i >= 0 ? d.pl[i] : v;
}

function hitungKelengkapan_(orang) {
  var wajib = baca_('ATURAN_KOLOM', function (x) { return x.entitas === 'ORANG' && x.wajib === 'YA'; }).map(function (x) { return x.kolom; });
  if (!wajib.length || !orang || !orang.id) return { terisi: 0, total: wajib.length, persen: 100, kurang: [] };
  var kurang = wajib.filter(function (k) { return !orang[k]; });
  return { terisi: wajib.length - kurang.length, total: wajib.length, persen: Math.round((wajib.length - kurang.length) * 100 / wajib.length),
    kurang: kurang.map(function (k) { var d = defKolom_('ORANG', k); return d ? d.l : k; }) };
}

function aProfilSaya(d, ctx) {
  var aturan = {};
  baca_('ATURAN_KOLOM', function (x) { return x.entitas === 'ORANG'; }).forEach(function (a) { aturan[a.kolom] = a; });
  var o = ctx.orang;
  var menunggu = baca_('AJUAN_UBAH_DATA', function (x) { return x.orang_id === o.id && x.status === 'MENUNGGU'; });
  var kolom = defUntukLayar_('ORANG').kolom.map(function (k) {
    var a = aturan[k.k] || {};
    var aj = menunggu.filter(function (x) { return x.kolom === k.k; })[0];
    return { k: k.k, l: k.l, t: k.t, p: k.p, pl: k.pl, nilai: o[k.k] || '', ubah: a.ubah_sendiri || 'TIDAK', wajib: a.wajib === 'YA',
      ajuan: aj ? { id: aj.id, nilai: aj.nilai_baru } : null };
  });
  var rel = ctx.relawan;
  var ringkas = [];
  if (rel) {
    ringkas.push({ l: 'Divisi', v: (cari_('DIVISI', rel.divisi_id) || {}).nama || '-' });
    ringkas.push({ l: 'Jabatan', v: (cari_('JABATAN', rel.jabatan_id) || {}).nama || '-' });
    ringkas.push({ l: 'Status', v: labelPilihan_('RELAWAN', 'status', rel.status) });
    ringkas.push({ l: 'Mulai', v: rel.tgl_mulai || '-' });
  }
  ringkas.push({ l: 'Peran', v: ctx.peran.map(function (p) { return p.nama; }).join(', ') });
  return { kolom: kolom, kelengkapan: hitungKelengkapan_(o), ringkas: ringkas };
}

/** d = { data: { kolom: nilai }, alasan } — kolom YA langsung disimpan, AJUAN menjadi ajuan. */
function aProfilSimpan(d, ctx) {
  return denganKunci_(function () {
    var aturan = {};
    baca_('ATURAN_KOLOM', function (x) { return x.entitas === 'ORANG'; }).forEach(function (a) { aturan[a.kolom] = a.ubah_sendiri; });
    var o = cari_('ORANG', ctx.akun.orang_id);
    var langsung = {}, ajuan = 0;
    Object.keys(d.data || {}).forEach(function (k) {
      var def = defKolom_('ORANG', k);
      if (!def || k === 'id') return;
      var v = rapikanNilai_({ k: k, l: def.l, t: def.t, p: def.p, ref: def.ref }, d.data[k]);
      if (v === (o[k] || '')) return;
      var a = aturan[k] || 'TIDAK';
      if (a === 'YA') langsung[k] = v;
      else if (a === 'AJUAN') {
        if (!String(d.alasan || '').trim()) throw galat_('ISIAN', 'Tulis alasan perubahan untuk ' + def.l + '.');
        if (k === 'hp' || k === 'nik') {
          var bentrok = baca_('ORANG', function (x) { return x[k] === v && x.id !== o.id; })[0];
          if (bentrok) throw galat_('GANDA', def.l + ' itu sudah dipakai orang lain.');
        }
        baca_('AJUAN_UBAH_DATA', function (x) { return x.orang_id === o.id && x.kolom === k && x.status === 'MENUNGGU'; }).forEach(function (x) {
          ubah_('AJUAN_UBAH_DATA', x.id, { status: 'DIBATALKAN' }, ctx, true);
        });
        tambah_('AJUAN_UBAH_DATA', { orang_id: o.id, kolom: k, nilai_lama: o[k] || '', nilai_baru: v, alasan: d.alasan, status: 'MENUNGGU' }, ctx);
        ajuan++;
      } else throw galat_('AKSES', def.l + ' hanya bisa diubah oleh pengelola.');
    });
    if (Object.keys(langsung).length) ubah_('ORANG', o.id, langsung, ctx);
    return { tersimpan: Object.keys(langsung).length, ajuan: ajuan };
  });
}

function aAjuanDaftar() {
  var orang = {};
  baca_('ORANG').forEach(function (o) { orang[o.id] = o.nama; });
  return baca_('AJUAN_UBAH_DATA', function (x) { return x.status === 'MENUNGGU'; }).map(function (x) {
    var d = defKolom_('ORANG', x.kolom) || {};
    var sens = x.kolom === 'nik' || x.kolom === 'no_rekening';
    return { id: x.id, orang: orang[x.orang_id] || x.orang_id, kolom: d.l || x.kolom,
      lama: sens && x.nilai_lama ? '••••' + x.nilai_lama.slice(-4) : x.nilai_lama, baru: x.nilai_baru, alasan: x.alasan, waktu: x.dibuat_pada };
  });
}

function aAjuanPutus(d, ctx) {
  if (ctx.hak.ORANG.cakupan !== 'SEMUA') throw galat_('AKSES', 'Hanya pengelola yang bisa memutuskan ajuan.');
  return denganKunci_(function () {
    var aj = cari_('AJUAN_UBAH_DATA', d.id);
    if (!aj || aj.status !== 'MENUNGGU') throw galat_('TIDAK_ADA', 'Ajuan tidak ditemukan atau sudah diputuskan.');
    if (d.setuju) {
      var patch = {}; patch[aj.kolom] = aj.nilai_baru;
      ubah_('ORANG', aj.orang_id, patch, ctx);
      if (aj.kolom === 'hp') {
        var akun = baca_('AKUN', function (a) { return a.orang_id === aj.orang_id; })[0];
        if (akun) ubah_('AKUN', akun.id, { login: normalHp_(aj.nilai_baru) }, ctx);
      }
    }
    ubah_('AJUAN_UBAH_DATA', aj.id, { status: d.setuju ? 'DISETUJUI' : 'DITOLAK', diputus_oleh: ctx.akun.id, diputus_pada: sekarang_(), catatan: d.catatan || '' }, ctx);
    return true;
  });
}

// =====================================================================
// 10. PENGATURAN, WHATSAPP, LUPA SANDI
// =====================================================================

function nilaiPengaturan_(kunci) {
  var b = baca_('PENGATURAN', function (x) { return x.kunci === kunci; })[0];
  if (b) return b.nilai;
  return PENGATURAN_BAWAAN[kunci] ? PENGATURAN_BAWAAN[kunci][0] : '';
}

function zona_() {
  try {
    var p = _memo['T:PROFIL_SPPG'] ? baca_('PROFIL_SPPG')[0] : null;
    return (p && p.zona) || ZONA_BAWAAN;
  } catch (e) { return ZONA_BAWAAN; }
}

function aPengaturanBaca() {
  var nilai = {};
  Object.keys(PENGATURAN_BAWAAN).forEach(function (k) { nilai[k] = { nilai: nilaiPengaturan_(k), keterangan: PENGATURAN_BAWAAN[k][1] }; });
  var p = profilSppg_();
  var profil = { id: p.id };
  defUntukLayar_('PROFIL_SPPG').kolom.forEach(function (k) { profil[k.k] = p[k.k] || ''; });
  return {
    profil: profil, profilDef: defUntukLayar_('PROFIL_SPPG'), nilai: nilai,
    wa: { aktif: waAktif_(), kunciTerisi: !!PropertiesService.getScriptProperties().getProperty('WA_KUNCI'),
      pengirim: samarHp_(nilaiPengaturan_('WA_PENGIRIM')), url: nilaiPengaturan_('WA_URL') },
    versi: VERSI
  };
}

function aPengaturanSimpan(d, ctx) {
  return denganKunci_(function () {
    if (d.profil) {
      var p = profilSppg_();
      var bersih = {};
      SKEMA.PROFIL_SPPG.kolom.forEach(function (k) { if (k.k !== 'id' && d.profil[k.k] !== undefined) bersih[k.k] = d.profil[k.k]; });
      if (p.id) ubah_('PROFIL_SPPG', p.id, bersih, ctx); else tambah_('PROFIL_SPPG', bersih, ctx);
    }
    Object.keys(d.nilai || {}).forEach(function (k) {
      if (!PENGATURAN_BAWAAN[k]) return;
      var v = String(d.nilai[k]).trim();
      if (k === 'WA_URL' && v && !/^https:\/\//.test(v)) throw galat_('ISIAN', 'Alamat gerbang WhatsApp harus diawali https://');
      if (k === 'WA_PENGIRIM' && v) { v = normalHp_(v); if (!v) throw galat_('ISIAN', 'Nomor pengirim WhatsApp tidak valid.'); }
      var ada = baca_('PENGATURAN', function (x) { return x.kunci === k; })[0];
      if (ada) ubah_('PENGATURAN', ada.id, { nilai: v }, ctx);
      else tambah_('PENGATURAN', { kunci: k, nilai: v, keterangan: PENGATURAN_BAWAAN[k][1] }, ctx);
    });
    return aPengaturanBaca();
  });
}

/** Rahasia hanya ditulis, tidak pernah dibaca kembali ke layar. */
function aRahasiaSimpan(d, ctx) {
  var props = PropertiesService.getScriptProperties();
  if (d.waKunci !== undefined) {
    var v = String(d.waKunci).trim();
    if (v) props.setProperty('WA_KUNCI', v); else props.deleteProperty('WA_KUNCI');
    audit_(ctx, 'RAHASIA', 'PENGATURAN', 'WA_KUNCI', v ? 'diisi' : 'dihapus');
  }
  return { kunciTerisi: !!props.getProperty('WA_KUNCI') };
}

function waAktif_() {
  try {
    return nilaiPengaturan_('WA_AKTIF') === 'YA' && !!nilaiPengaturan_('WA_URL') && !!nilaiPengaturan_('WA_PENGIRIM') &&
      !!PropertiesService.getScriptProperties().getProperty('WA_KUNCI');
  } catch (e) { return false; }
}

/** Mengirim pesan WhatsApp lewat gerbang MPWA. Mengembalikan true bila diterima gerbang. */
function kirimWa_(hp, pesan, abaikanSaklar) {
  var props = PropertiesService.getScriptProperties();
  var kunci = props.getProperty('WA_KUNCI');
  var url = nilaiPengaturan_('WA_URL');
  var pengirim = nilaiPengaturan_('WA_PENGIRIM');
  if (!kunci || !url || !pengirim) throw galat_('WA', 'WhatsApp belum disambungkan di Pengaturan.');
  if (!abaikanSaklar && nilaiPengaturan_('WA_AKTIF') !== 'YA') return false;
  var hari = Utilities.formatDate(new Date(), zona_(), 'yyyyMMdd');
  var hit = String(props.getProperty('WA_HITUNG') || '').split(':');
  var n = hit[0] === hari ? Number(hit[1] || 0) : 0;
  if (n >= Number(nilaiPengaturan_('WA_BATAS_HARIAN') || 200)) throw galat_('WA', 'Batas pesan WhatsApp hari ini sudah tercapai.');
  var tujuan = normalHp_(hp);
  if (!tujuan) throw galat_('ISIAN', 'Nomor tujuan tidak valid.');
  var res = UrlFetchApp.fetch(url.replace(/\/+$/, '') + '/send-message', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ api_key: kunci, sender: pengirim, number: tujuan, message: pesan })
  });
  props.setProperty('WA_HITUNG', hari + ':' + (n + 1));
  var kodeHttp = res.getResponseCode();
  var isi = {};
  try { isi = JSON.parse(res.getContentText()); } catch (e) {}
  if (kodeHttp >= 200 && kodeHttp < 300 && isi.status !== false) return true;
  throw galat_('WA', 'Gerbang WhatsApp menolak pesan (kode ' + kodeHttp + '). Periksa perangkat pengirim dan kunci.');
}

function aWaUji(d, ctx) {
  kirimWa_(d.hp, 'Uji kirim dari ' + profilSppg_().nama + ': sambungan WhatsApp berfungsi. Abaikan pesan ini.', true);
  audit_(ctx, 'WA_UJI', 'PENGATURAN', '', samarHp_(d.hp));
  return true;
}

var JAWABAN_LUPA = 'Bila nomor terdaftar, kode 6 angka dikirim ke WhatsApp nomor itu. Kode berlaku 5 menit.';

function aLupaMinta(d) {
  if (!waAktif_()) throw galat_('WA', 'Lupa sandi lewat WhatsApp belum aktif. Hubungi Admin untuk mengatur ulang sandi.');
  var hp = normalHp_(d.login);
  if (!hp) throw galat_('ISIAN', 'Masukkan nomor HP yang terdaftar.');
  var cache = CacheService.getScriptCache();
  var jejak = JSON.parse(cache.get('lj:' + hp) || '{"n":0,"t":0}');
  var kini = new Date().getTime();
  if (kini - jejak.t < 60000) throw galat_('TUNGGU', 'Tunggu 1 menit sebelum meminta kode lagi.');
  if (jejak.n >= 3) throw galat_('TUNGGU', 'Batas 3 kali per jam tercapai. Coba lagi nanti.');
  cache.put('lj:' + hp, JSON.stringify({ n: jejak.n + 1, t: kini }), 3600);
  var akun = cariAkunLogin_(hp);
  if (akun && akun.status === 'AKTIF') {
    var ctx = { akun: akun }; lengkapiKonteks_(ctx);
    if (!ctx.admin) {
      var kode = String(100000 + (parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 8), 16) % 900000));
      cache.put('otp:' + akun.id, JSON.stringify({ h: hashSandi_(kode, akun.id), c: 0 }), 300);
      try { kirimWa_(akun.login, 'Kode atur ulang sandi ' + profilSppg_().nama + ': ' + kode + '\nBerlaku 5 menit. Jangan berikan kode ini kepada siapa pun.'); }
      catch (e) { console.error('kirim OTP gagal', e); }
      audit_(ctx, 'LUPA_MINTA', 'AKUN', akun.id, samarHp_(hp));
    }
  }
  return { pesan: JAWABAN_LUPA };
}

function aLupaSetel(d) {
  var akun = cariAkunLogin_(String(d.login || ''));
  var salah = galat_('KODE', 'Kode salah atau sudah tidak berlaku.');
  if (!akun) throw salah;
  var cache = CacheService.getScriptCache();
  var o = JSON.parse(cache.get('otp:' + akun.id) || 'null');
  if (!o) throw salah;
  if (hashSandi_(String(d.kode || '').trim(), akun.id) !== o.h) {
    o.c += 1;
    if (o.c >= 5) cache.remove('otp:' + akun.id); else cache.put('otp:' + akun.id, JSON.stringify(o), 300);
    throw salah;
  }
  sandiKuat_(d.sandiBaru);
  return denganKunci_(function () {
    var ctx = { akun: akun };
    setelSandi_(akun, d.sandiBaru, false, ctx);
    keluarkanSemuaSesi_(akun.id, ctx, '');
    cache.remove('otp:' + akun.id);
    return { selesai: true };
  });
}

// =====================================================================
// 11. PEMELIHARAAN
// =====================================================================

function aKesehatan() {
  var ss = db_();
  var sheet = Object.keys(SKEMA).map(function (n) {
    var sh = ss.getSheetByName(n);
    return { nama: n, ada: !!sh, baris: sh ? Math.max(sh.getLastRow() - 1, 0) : 0 };
  });
  var sel = ss.getSheets().reduce(function (a, s) { return a + s.getMaxRows() * s.getMaxColumns(); }, 0);
  var props = PropertiesService.getScriptProperties();
  return {
    versi: VERSI, versiSkema: VERSI_SKEMA, sheet: sheet, sel: sel, batasSel: 10000000,
    cadanganTerakhir: props.getProperty('CADANGAN_TERAKHIR') || '', galatTerakhir: props.getProperty('GALAT_TERAKHIR') || '',
    pemicu: ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); }),
    wa: waAktif_()
  };
}

function catatGalat_(err) {
  try {
    PropertiesService.getScriptProperties().setProperty('GALAT_TERAKHIR', sekarang_() + ' ' + String(err && err.message || err).slice(0, 300));
  } catch (e) {}
}

/** Menyalin spreadsheet ke folder Cadangan setiap malam; menyimpan 14 salinan terakhir. */
function cadanganHarian() {
  var ss = db_();
  var nama = (profilSppg_().nama || 'Portal SPPG');
  var folder = ambilFolder_('CADANGAN_ID', 'Cadangan', ambilFolder_('FOLDER_ID', 'Portal SPPG', null));
  DriveApp.getFileById(ss.getId()).makeCopy(nama + ' ' + Utilities.formatDate(new Date(), zona_(), 'yyyy-MM-dd HHmm'), folder);
  var berkas = [];
  var f = folder.getFiles();
  while (f.hasNext()) berkas.push(f.next());
  berkas.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
  berkas.slice(14).forEach(function (x) { x.setTrashed(true); });
  PropertiesService.getScriptProperties().setProperty('CADANGAN_TERAKHIR', sekarang_());
}

/** Jalankan sekali dari editor setelah Penyiapan Awal: memasang cadangan harian 23.30. */
function pasangPemicu() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'cadanganHarian') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('cadanganHarian').timeBased().everyDays(1).atHour(23).nearMinute(30).inTimezone(ZONA_BAWAAN).create();
  Logger.log('Pemicu cadangan harian terpasang (23.30 WIB).');
  return true;
}

/** Perbaikan skema manual dari editor bila ada sheet yang terhapus. */
function perbaikiSkema() { pastikanSkema_(true); Logger.log('Skema diperiksa. Versi ' + VERSI_SKEMA); }

// =====================================================================
// 12. ALAT BANTU
// =====================================================================

function sekarang_() { return Utilities.formatDate(new Date(), zona_(), 'yyyy-MM-dd HH:mm:ss'); }

function normalHp_(v) {
  var d = String(v || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.indexOf('0') === 0) d = '62' + d.slice(1);
  else if (d.indexOf('8') === 0) d = '62' + d;
  if (d.indexOf('62') !== 0 || d.length < 10 || d.length > 15) return '';
  return d;
}

function samarHp_(hp) {
  hp = String(hp || '');
  return hp.length > 7 ? hp.slice(0, 5) + '****' + hp.slice(-3) : hp;
}
