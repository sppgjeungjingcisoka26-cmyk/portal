/**
 * 1.49 — SIKERJA: Sistem Penilaian Kinerja Relawan (bulanan, rahasia, multi-penilai).
 *
 * Prinsip yang dijaga di server (bukan hanya di tampilan):
 *  - Asisten Lapangan & Juru Utama Masak bukan objek penilaian (setelan NILAI_BUKAN_OBJEK_*).
 *  - Penilai hanya membaca isiannya sendiri; relawan hanya membaca hasilnya sendiri yang sudah terbit.
 *  - Identitas penilai tidak pernah dikirim ke relawan; pengelola membukanya hanya dengan alasan (tercatat di AUDIT).
 *  - Nilai tidak dibaca modul insentif (tidak ada pemotongan otomatis).
 *  - Bulan yang sudah disahkan memakai versi skema (bobot & indikator) miliknya sendiri; koreksi tercatat.
 * Dimuat setelah Code.gs (pola ANTRE_MODUL_ di akhir berkas).
 */
var KOMPONEN_KINERJA = [
  ['A', 'Kehadiran dan ketepatan waktu', 25, 'OTOMATIS'],
  ['B', 'Produktivitas dan hasil kerja', 20, 'PENILAI'],
  ['C', 'Kepatuhan SOP dan keselamatan kerja', 20, 'PENILAI'],
  ['D', 'Kedisiplinan dan tanggung jawab', 10, 'PENILAI'],
  ['E', 'Kerja sama dan komunikasi', 10, 'PENILAI'],
  ['F', 'Inisiatif dan pengembangan diri', 10, 'PENILAI'],
  ['G', 'Kelengkapan profil dan data', 5, 'OTOMATIS']
];
var SKALA_KINERJA = { 5: 100, 4: 80, 3: 60, 2: 40, 1: 20 };
var LABEL_SKALA_KINERJA = { 5: 'Sangat Baik', 4: 'Baik', 3: 'Cukup', 2: 'Kurang', 1: 'Sangat Kurang' };
var KOMPONEN_PENILAI = ['B', 'C', 'D', 'E', 'F'];
var SARAN_KINERJA = {
  A: 'Jaga kehadiran sesuai jadwal dan datang sebelum shift dimulai; bila berhalangan, ajukan izin lewat Portal sebelum shift.',
  B: 'Ikuti pendampingan teknis dari Koordinator atau Juru Utama Masak agar hasil kerja lebih tepat dan efisien.',
  C: 'Pelajari kembali SOP divisi serta terapkan kebersihan, keamanan pangan, dan keselamatan kerja setiap hari.',
  D: 'Selesaikan tanggung jawab sesuai arahan, jaga fasilitas, dan biasakan absen pulang setelah selesai bekerja.',
  E: 'Tingkatkan koordinasi dan komunikasi dengan rekan satu tim serta terima arahan dengan terbuka.',
  F: 'Ambil inisiatif, misalnya melaporkan kendala lewat Portal, dan manfaatkan kesempatan untuk mempelajari hal baru.',
  G: 'Lengkapi data diri yang wajib di Profil Saya.'
};

/** Teks skema bawaan. Format: [Bobot] A=25,…  [Kategori] 90,80,70,60  [Umum]/[Koordinator]/[Divisi: nama/alias] baris "B | teks". */
function skemaKinerjaTeksBawaan_() {
  return [
    '[Bobot]', 'A=25, B=20, C=20, D=10, E=10, F=10, G=5',
    '[Kategori]', '90, 80, 70, 60',
    '[Umum]',
    'B | Menyelesaikan pekerjaan sesuai tugas', 'B | Ketepatan dan kualitas hasil kerja', 'B | Efisiensi dan ketepatan waktu kerja',
    'C | Mematuhi SOP divisi', 'C | Menjaga kebersihan dan keamanan pangan', 'C | Keselamatan kerja dan penggunaan alat sesuai prosedur',
    'D | Menjalankan arahan dan tanggung jawab', 'D | Menjaga fasilitas dan mematuhi aturan kerja', 'D | Berkoordinasi bila ada kendala',
    'E | Kerja sama tim', 'E | Komunikasi dan etika kerja', 'E | Menerima arahan dengan baik',
    'F | Inisiatif', 'F | Kemauan belajar dan beradaptasi', 'F | Kontribusi positif bagi tim',
    '[Koordinator]',
    'B | Pembagian tugas anggota', 'B | Pengawasan anggota divisi', 'B | Pengendalian kegiatan dan pencapaian target divisi',
    'D | Penyelesaian kendala divisi', 'D | Pelaporan kegiatan divisi', 'E | Koordinasi antardivisi',
    '[Divisi: Persiapan]', 'B | Pemilihan bahan', 'C | Pencucian bahan', 'B | Pemotongan sesuai standar', 'B | Ketepatan jumlah bahan', 'C | Kebersihan area persiapan',
    '[Divisi: Pengolahan/Masak]', 'B | Proses memasak', 'C | Kepatuhan resep', 'B | Kematangan masakan', 'B | Ketepatan waktu masak', 'B | Kualitas hasil masakan',
    '[Divisi: Pemorsian/Porsi]', 'B | Ketepatan porsi', 'B | Kesesuaian menu', 'C | Kebersihan saat pemorsian', 'B | Ketepatan jumlah ompreng', 'B | Kualitas penyajian',
    '[Divisi: Pencucian/Cuci]', 'C | Kebersihan ompreng', 'C | Proses pencucian', 'C | Pengeringan', 'B | Penyimpanan ompreng dan alat', 'C | Kebersihan area cuci',
    '[Divisi: Distribusi]', 'B | Ketepatan waktu pengantaran', 'B | Ketepatan tujuan', 'B | Kesesuaian jumlah distribusi', 'C | Kondisi makanan terjaga', 'B | Serah terima tertib',
    '[Divisi: Administrasi]', 'B | Ketepatan data', 'B | Pengelolaan dokumen', 'B | Pelaporan', 'B | Pengarsipan', 'C | Menjaga kerahasiaan informasi',
    '[Divisi: Kebersihan/Sanitasi]', 'C | Kebersihan lingkungan', 'C | Jadwal sanitasi dijalankan', 'C | Penggunaan bahan pembersih sesuai aturan', 'B | Pengawasan kebersihan', 'B | Dokumentasi kebersihan',
    '[Divisi: Keamanan]', 'C | Pengawasan akses', 'C | Keamanan fasilitas', 'B | Pencatatan kejadian', 'B | Pelaporan', 'C | Ketertiban lingkungan'
  ].join('\n');
}

/** Mengurai teks skema menjadi objek. Melempar galat ISIAN bila tidak sah. */
function uraiSkemaKinerja_(teks) {
  var s = { komponen: KOMPONEN_KINERJA.map(function (k) { return { k: k[0], nama: k[1], bobot: k[2], sumber: k[3] }; }), kategori: [90, 80, 70, 60], umum: [], koordinator: [], divisi: [] };
  var bagian = '', grup = null, no = { U: 0, K: 0 };
  String(teks || '').split(/\r?\n/).forEach(function (baris, i) {
    var b = baris.trim(); if (!b || b.charAt(0) === '#') return;
    var h = b.match(/^\[(.+)\]$/);
    if (h) {
      var nm = h[1].trim(), dv = nm.match(/^divisi\s*:\s*(.+)$/i);
      if (dv) { grup = { nama: dv[1].trim(), alias: dv[1].split('/').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean), indikator: [] }; s.divisi.push(grup); bagian = 'DIVISI'; }
      else bagian = nm.toUpperCase();
      return;
    }
    if (bagian === 'BOBOT') {
      b.split(/[,;]/).forEach(function (p) { var m = p.match(/([A-G])\s*=\s*(\d+(?:[.,]\d+)?)/i); if (m) s.komponen.forEach(function (k) { if (k.k === m[1].toUpperCase()) k.bobot = Number(m[2].replace(',', '.')); }); });
      return;
    }
    if (bagian === 'KATEGORI') { var a = b.split(/[,;]/).map(function (x) { return Number(String(x).trim().replace(',', '.')); }).filter(function (x) { return !isNaN(x); }); if (a.length === 4) s.kategori = a; return; }
    var m2 = b.match(/^([B-F])\s*\|\s*(.{3,})$/i);
    if (!m2) throw galat_('ISIAN', 'Baris ' + (i + 1) + ' tidak dikenali: "' + b.slice(0, 60) + '". Tulis "B | teks indikator" (komponen B–F).');
    var ind = { k: m2[1].toUpperCase(), teks: m2[2].trim().slice(0, 120) };
    if (bagian === 'UMUM') { ind.id = 'U' + (++no.U); s.umum.push(ind); }
    else if (bagian === 'KOORDINATOR') { ind.id = 'K' + (++no.K); s.koordinator.push(ind); }
    else if (bagian === 'DIVISI' && grup) { ind.id = 'D' + s.divisi.length + '_' + (grup.indikator.length + 1); grup.indikator.push(ind); }
    else throw galat_('ISIAN', 'Baris ' + (i + 1) + ' berada di luar bagian [Umum], [Koordinator], atau [Divisi: …].');
  });
  var total = s.komponen.reduce(function (t, k) { return t + (k.bobot || 0); }, 0);
  if (Math.abs(total - 100) > 0.01) throw galat_('ISIAN', 'Jumlah bobot harus 100 (sekarang ' + total + ').');
  if (!(s.kategori[0] > s.kategori[1] && s.kategori[1] > s.kategori[2] && s.kategori[2] > s.kategori[3])) throw galat_('ISIAN', 'Ambang kategori harus menurun, mis. 90, 80, 70, 60.');
  KOMPONEN_PENILAI.forEach(function (k) {
    if (!s.umum.some(function (x) { return x.k === k; })) throw galat_('ISIAN', 'Komponen ' + k + ' belum punya indikator di [Umum].');
  });
  return s;
}

function daftarKinerja149_() {
  skema_('NILAI_SKEMA', { awalan: 'NSK', kolom: [
    { k: 'id' }, { k: 'versi', t: 'n', w: 1 }, { k: 'berlaku_mulai', t: 't' }, { k: 'teks', t: 'tp', maks: 40000 },
    { k: 'status', t: 'p', p: ['AKTIF', 'ARSIP'], bawaan: 'AKTIF' }, { k: 'catatan', t: 't' }
  ]});
  skema_('NILAI_PERIODE', { awalan: 'NPR', kolom: [
    { k: 'id' }, { k: 'bulan', t: 't', w: 1 }, { k: 'skema_id', t: 't', w: 1 },
    { k: 'status', t: 'p', p: ['DIBUKA', 'DITUTUP', 'SAH'], bawaan: 'DIBUKA' }, { k: 'uji_coba', t: 'b' },
    { k: 'batas_isi', t: 'd' }, { k: 'batas_sah', t: 'd' }, { k: 'terbit', t: 'b' }, { k: 'terbit_pada', t: 't' },
    { k: 'disahkan_oleh', t: 't' }, { k: 'disahkan_pada', t: 't' }
  ], unik: [['bulan']] });
  skema_('NILAI_ISIAN', { awalan: 'NIS', kolom: [
    { k: 'id' }, { k: 'bulan', t: 't', w: 1 }, { k: 'orang_id', t: 't', w: 1 }, { k: 'penilai_id', t: 't', w: 1 },
    { k: 'peran', t: 'p', p: ['KOORDINATOR', 'ASLAP', 'CHEF'], w: 1 }, { k: 'lingkup', t: 'p', p: ['SEMUA', 'TEKNIS'], bawaan: 'SEMUA' },
    { k: 'isi', t: 'tp', maks: 6000 }, { k: 'catatan', t: 'tp', maks: 2000 },
    { k: 'status', t: 'p', p: ['DRAF', 'KIRIM', 'DIKEMBALIKAN'], bawaan: 'DRAF' }, { k: 'dikirim_pada', t: 't' }, { k: 'catatan_kembali', t: 'tp', maks: 1000 }
  ], unik: [['bulan', 'orang_id', 'penilai_id']] });
  skema_('NILAI_HASIL', { awalan: 'NHS', kolom: [
    { k: 'id' }, { k: 'bulan', t: 't', w: 1 }, { k: 'orang_id', t: 't', w: 1 }, { k: 'divisi_id', t: 't' }, { k: 'jabatan_id', t: 't' },
    { k: 'komponen', t: 'tp', maks: 4000 }, { k: 'nilai', t: 'n' }, { k: 'kategori', t: 't' },
    { k: 'status', t: 'p', p: ['PROSES', 'BELUM_MEMADAI', 'SIAP', 'DIKEMBALIKAN', 'SAH', 'KOREKSI'], bawaan: 'PROSES' },
    { k: 'tanda', t: 't' }, { k: 'penilai_n', t: 'n' }, { k: 'penilai_harus', t: 'n' },
    { k: 'baik', t: 'tp', maks: 1500 }, { k: 'tingkatkan', t: 'tp', maks: 1500 }, { k: 'rekomendasi', t: 'tp', maks: 2000 },
    { k: 'disahkan_oleh', t: 't' }, { k: 'disahkan_pada', t: 't' }, { k: 'versi', t: 'n' }, { k: 'riwayat', t: 'tp', maks: 20000 },
    { k: 'tanggapan', t: 'tp', maks: 1500 }, { k: 'tanggapan_pada', t: 't' }, { k: 'tanggapan_status', t: 'p', p: ['', 'BARU', 'DIJAWAB'] }, { k: 'tanggapan_jawab', t: 'tp', maks: 1500 }
  ], unik: [['bulan', 'orang_id']] });
  ['NILAI_PERIODE', 'NILAI_ISIAN', 'NILAI_HASIL'].forEach(function (t) { if (KELOMPOK_DB.OPERASIONAL.tabel.indexOf(t) < 0) KELOMPOK_DB.OPERASIONAL.tabel.push(t); });
  if (typeof KET_TABEL !== 'undefined') {
    KET_TABEL.NILAI_SKEMA = 'SIKERJA · versi bobot, kategori, dan indikator penilaian kinerja (bulan yang disahkan memakai versinya sendiri).';
    KET_TABEL.NILAI_PERIODE = 'SIKERJA · periode penilaian bulanan: status, uji coba, terbit.';
    KET_TABEL.NILAI_ISIAN = 'SIKERJA · isian per penilai (rahasia; hanya penilai sendiri dan pengesah).';
    KET_TABEL.NILAI_HASIL = 'SIKERJA · hasil per relawan per bulan: komponen, nilai akhir, kategori, umpan balik, tanggapan, riwayat koreksi.';
  }
  var B = PENGATURAN_BAWAAN;
  B.NILAI_KELOLA_PERAN = ['ASLAP', 'SIKERJA · peran yang memvalidasi, mengesahkan, dan menerbitkan hasil (Admin selalu boleh; pisahkan koma)'];
  B.NILAI_LIHAT_PERAN = ['KEPALA', 'SIKERJA · peran yang boleh melihat hasil yang sudah sah (baca saja; pisahkan koma)'];
  B.NILAI_TEKNIS_PERAN = ['CHEF', 'SIKERJA · peran penilai teknis (komponen Produktivitas & SOP) untuk divisi dapur'];
  B.NILAI_DIVISI_DAPUR = ['Persiapan,Pengolahan,Masak,Pemorsian,Porsi,Pencucian,Cuci', 'SIKERJA · nama divisi dapur yang juga dinilai penilai teknis (cocok sebagian; pisahkan koma)'];
  B.NILAI_BUKAN_OBJEK_PERAN = ['ASLAP,CHEF,KEPALA', 'SIKERJA · peran yang tidak dinilai (Asisten Lapangan, Juru Utama Masak, Kepala SPPG)'];
  B.NILAI_BUKAN_OBJEK_JABATAN = ['Asisten Lapangan,Juru Utama Masak,Kepala Juru Masak,Chef', 'SIKERJA · nama jabatan yang tidak dinilai (pisahkan koma)'];
  B.NILAI_MIN_HARI = ['8', 'SIKERJA · hari wajib minimal dalam sebulan; kurang dari ini hasil berstatus Data belum memadai'];
  B.NILAI_BATAS_ISI = ['3', 'SIKERJA · tanggal batas pengisian penilai pada bulan berikutnya'];
  B.NILAI_BATAS_SAH = ['7', 'SIKERJA · tanggal target pengesahan pada bulan berikutnya'];
  B.NILAI_TANGGAP_HARI = ['7', 'SIKERJA · berapa hari setelah terbit relawan boleh mengirim tanggapan'];
  B.NILAI_PROFIL_AKTIF = ['YA', 'SIKERJA · hitung komponen Kelengkapan profil (YA/TIDAK; bila TIDAK bobotnya dibagi ke komponen lain)'];
  B.NILAI_UJI_COBA = ['2027-01', 'SIKERJA · bulan uji coba (dihitung, tidak diterbitkan otomatis ke relawan; pisahkan koma)'];
  B.NILAI_OTOMATIS_DIVISI = ['YA', 'SIKERJA · nilai tambah otomatis per divisi dari data portal (ceklis kebersihan, tugas harian dapur, konfirmasi PIC untuk distribusi, laporan kendala/insiden). Hanya bisa menaikkan nilai (YA/TIDAK)'];
  B.NILAI_DIVISI_KEBERSIHAN = ['Kebersihan,Sanitasi', 'SIKERJA · nama divisi yang dinilai dari ceklis kebersihan (cocok sebagian)'];
  B.NILAI_DIVISI_DISTRIBUSI = ['Distribusi,Pengantaran', 'SIKERJA · nama divisi yang dinilai dari konfirmasi penerimaan PIC (cocok sebagian)'];
  B.BERANDA_TELADAN = ['TIDAK', 'Beranda & website · tampilkan kartu relawan teladan otomatis lama (YA/TIDAK). SIKERJA: penghargaan ditetapkan manusia, tanpa nilai'];
  AKSI.kinerja = { modul: null, tingkat: null, fn: aKinerja, publik: 0 };
}

// ---------------- Peran & akses ----------------
function kinerjaKelola_(ctx) { return !!ctx.admin || ctx.peran.some(function (p) { return daftarPeranSetel_('NILAI_KELOLA_PERAN', ['ASLAP']).indexOf(p.kode) >= 0; }); }
function kinerjaLihat_(ctx) { return kinerjaKelola_(ctx) || ctx.peran.some(function (p) { return daftarPeranSetel_('NILAI_LIHAT_PERAN', ['KEPALA']).indexOf(p.kode) >= 0; }); }

/** Peta orang_id → [kode peran] dari akun aktif. */
function peranPerOrang149_() {
  var kode = {}; baca_('PERAN', function (p) { return p.status === 'AKTIF'; }).forEach(function (p) { kode[p.id] = p.kode; });
  var akunOrang = {}; baca_('AKUN', function (a) { return a.status === 'AKTIF'; }).forEach(function (a) { akunOrang[a.id] = a.orang_id; });
  var hasil = {};
  baca_('AKUN_PERAN').forEach(function (x) { var o = akunOrang[x.akun_id], k = kode[x.peran_id]; if (o && k) (hasil[o] = hasil[o] || []).push(k); });
  return hasil;
}
function cocokDaftar149_(nama, daftar) { var n = String(nama || '').toLowerCase(); return !!n && daftar.some(function (x) { x = String(x).trim().toLowerCase(); return x && (n.indexOf(x) >= 0 || x.indexOf(n) >= 0); }); }

/** Relawan yang dinilai pada bulan itu (aktif, sudah mulai, bukan Aslap/Juru Utama Masak). */
function objekKinerja_(bulan, pr) {
  pr = pr || peranPerOrang149_();
  var rg = bulanRentang_(bulan), jab = peta_('JABATAN'), div = peta_('DIVISI');
  var bukanPeran = daftarPeranSetel_('NILAI_BUKAN_OBJEK_PERAN', ['ASLAP', 'CHEF', 'KEPALA']), bukanJab = daftarKoma_('NILAI_BUKAN_OBJEK_JABATAN');
  var seen = {};
  return baca_('RELAWAN', function (r) { return (r.status === 'AKTIF' || (r.status === 'BERHENTI' && r.tgl_selesai && r.tgl_selesai >= rg[0])) && (!r.tgl_mulai || r.tgl_mulai <= rg[1]); })
    .filter(function (r) {
      if (seen[r.orang_id]) return false; seen[r.orang_id] = 1;
      var pk = pr[r.orang_id] || [], jn = (jab[r.jabatan_id] || {}).nama || '';
      if (pk.some(function (k) { return bukanPeran.indexOf(k) >= 0; })) return false;
      if (bukanJab.length && bukanJab.some(function (x) { return String(x).trim().toLowerCase() === jn.trim().toLowerCase(); })) return false;
      return true;
    }).map(function (r) {
      var jn = (jab[r.jabatan_id] || {}).nama || '';
      return { orang_id: r.orang_id, nama: namaOrang_(r.orang_id), divisi_id: r.divisi_id, divisi: (div[r.divisi_id] || {}).nama || '', jabatan_id: r.jabatan_id, jabatan: jn,
        koordinator: /koordinator/i.test(jn) || (pr[r.orang_id] || []).indexOf('KOORDINATOR') >= 0 };
    }).sort(function (a, b) { return a.divisi.localeCompare(b.divisi) || a.nama.localeCompare(b.nama); });
}

/** Penugasan penilai otomatis: objek → [{penilai_id, peran, lingkup}]. Tidak pernah menilai diri sendiri. */
function penugasanKinerja_(bulan) {
  var pr = peranPerOrang149_(), ob = objekKinerja_(bulan, pr);
  var kelolaPeran = daftarPeranSetel_('NILAI_KELOLA_PERAN', ['ASLAP']), teknisPeran = daftarPeranSetel_('NILAI_TEKNIS_PERAN', ['CHEF']), dapur = daftarKoma_('NILAI_DIVISI_DAPUR');
  var aslap = Object.keys(pr).filter(function (o) { return pr[o].some(function (k) { return kelolaPeran.indexOf(k) >= 0; }); });
  var chef = Object.keys(pr).filter(function (o) { return pr[o].some(function (k) { return teknisPeran.indexOf(k) >= 0; }); });
  var koord = {}; ob.forEach(function (x) { if (x.koordinator) (koord[x.divisi_id] = koord[x.divisi_id] || []).push(x.orang_id); });
  var peta = {};
  ob.forEach(function (x) {
    var p = [], tambah = function (id, peran, lingkup) { if (id && id !== x.orang_id && !p.some(function (y) { return y.penilai_id === id; })) p.push({ penilai_id: id, peran: peran, lingkup: lingkup }); };
    var kd = (koord[x.divisi_id] || []).filter(function (id) { return id !== x.orang_id; });
    if (!x.koordinator && kd.length) kd.forEach(function (id) { tambah(id, 'KOORDINATOR', 'SEMUA'); });
    else aslap.forEach(function (id) { tambah(id, 'ASLAP', 'SEMUA'); });
    if (cocokDaftar149_(x.divisi, dapur)) chef.forEach(function (id) { tambah(id, 'CHEF', 'TEKNIS'); });
    peta[x.orang_id] = { objek: x, penilai: p };
  });
  return peta;
}

/** Indikator untuk satu objek sesuai lingkup penilai. */
function indikatorObjek_(sk, objek, lingkup) {
  var daftar = sk.umum.slice();
  if (objek.koordinator) daftar = daftar.concat(sk.koordinator);
  else {
    var g = sk.divisi.filter(function (gr) { return cocokDaftar149_(objek.divisi, gr.alias); })[0];
    if (g) daftar = daftar.concat(g.indikator);
  }
  if (lingkup === 'TEKNIS') daftar = daftar.filter(function (x) { return x.k === 'B' || x.k === 'C'; });
  return daftar;
}

// ---------------- Skema & periode ----------------
function skemaAktifKinerja_() {
  var a = baca_('NILAI_SKEMA', function (x) { return x.status === 'AKTIF'; }).sort(function (x, y) { return angka_(y.versi) - angka_(x.versi); })[0];
  if (a) return a;
  return tambah_('NILAI_SKEMA', { versi: '1', berlaku_mulai: hariIni_(), teks: skemaKinerjaTeksBawaan_(), status: 'AKTIF', catatan: 'Skema bawaan SIKERJA' }, { akun: null });
}
var _skemaKinerja = {};
function skemaKinerja_(id) {
  if (_skemaKinerja[id]) return _skemaKinerja[id];
  var r = cari_('NILAI_SKEMA', id); if (!r) throw galat_('TIDAK_ADA', 'Skema penilaian tidak ditemukan.');
  var s = uraiSkemaKinerja_(r.teks); s.id = r.id; s.versi = r.versi; _skemaKinerja[id] = s; return s;
}
function periodeKinerja_(bulan) { return baca_('NILAI_PERIODE', function (x) { return x.bulan === bulan; })[0] || null; }
function namaBulan149_(ym) { return BULAN_ID[Number(ym.slice(5, 7)) - 1] + ' ' + ym.slice(0, 4); }
function bulanSah149_(b) { if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(b || ''))) throw galat_('ISIAN', 'Bulan harus berformat YYYY-MM.'); return b; }
function tglBulanBerikut149_(ym, tgl) { var y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)) + 1; if (m > 12) { m = 1; y++; } var b = y + '-' + (m < 10 ? '0' : '') + m, n = Math.max(1, Math.min(28, angka_(tgl) || 1)); return b + '-' + (n < 10 ? '0' : '') + n; }

// ---------------- Perhitungan ----------------
function kategoriKinerja_(sk, nilai) {
  var t = sk.kategori, nm = ['Sangat Baik', 'Baik', 'Cukup', 'Perlu Pembinaan'];
  for (var i = 0; i < 4; i++) if (nilai >= t[i]) return nm[i];
  return 'Perlu Evaluasi Khusus';
}
/** Komponen A dari rekap kehadiran: hari wajib = hadir + terlambat + lupa pulang + alfa (izin, sakit, cuti, libur, batal tidak dihitung). */
function nilaiKehadiran149_(o) {
  var min = angka_(nilaiPengaturan_('NILAI_MIN_HARI') || 8);
  if (!o) return { nilai: null, ket: 'Tidak ada jadwal pada bulan ini' };
  var hadir = o.HADIR + o.TERLAMBAT + (o.LUPA_PULANG || 0), wajib = hadir + o.ALFA;
  var r = { hadir: hadir, wajib: wajib, terlambat: o.TERLAMBAT, alfa: o.ALFA, izin: o.IZIN + o.SAKIT + o.CUTI, libur: o.LIBUR_GILIRAN, lupaPulang: o.LUPA_PULANG || 0 };
  if (wajib < min) { r.nilai = null; r.ket = 'Hari wajib ' + wajib + ' (minimal ' + min + ')'; return r; }
  var tepat = hadir ? (hadir - o.TERLAMBAT) / hadir : 0;
  r.nilai = Math.round((70 * hadir / wajib + 30 * tepat) * 100) / 100;
  r.ket = 'Hadir ' + hadir + '/' + wajib + ' hari, terlambat ' + o.TERLAMBAT + ', alfa ' + o.ALFA;
  return r;
}
/** Indikator otomatis di komponen D: absen pulang tertib (0 lupa = 5 … ≥4 lupa = 1). */
function skorLupaPulang149_(n) { return n <= 0 ? 5 : n === 1 ? 4 : n === 2 ? 3 : n === 3 ? 2 : 1; }
function nilaiProfil149_(oid, aturan, ajuan) {
  var o = cari_('ORANG', oid) || {};
  if (!aturan.length) return { nilai: 100, ket: 'Tidak ada kolom wajib' };
  var isi = aturan.filter(function (k) { return String(o[k] || '').trim() || (ajuan[oid] && ajuan[oid][k]); });
  return { nilai: Math.round(100 * isi.length / aturan.length * 100) / 100, ket: isi.length + ' dari ' + aturan.length + ' data wajib lengkap (ajuan yang menunggu verifikasi dihitung lengkap)', kurang: aturan.filter(function (k) { return isi.indexOf(k) < 0; }) };
}
function bacaIsi149_(x) { try { return JSON.parse(x.isi || '{}') || {}; } catch (e) { return {}; } }

/**
 * 1.49.1: nilai tambah otomatis per divisi dari data portal. Setiap butir bernilai 4–5 (hanya dicatat bila buktinya cukup),
 * lalu dipakai hanya bila menaikkan komponen: nilai = maks(nilai penilai, 0,8 × nilai penilai + 0,2 × nilai otomatis).
 * Mengembalikan { B: [{teks, v}], C: [...] }.
 */
function otomatisDivisi149_(objek, bulan, rk, data) {
  var hasil = { B: [], C: [] };
  if (String(nilaiPengaturan_('NILAI_OTOMATIS_DIVISI') || 'YA').toUpperCase() === 'TIDAK' || !rk) return hasil;
  var hadirTgl = rk.hariBayar || [], hadir = hadirTgl.length; if (!hadir) return hasil;
  var oid = objek.orang_id, skor = function (r) { return r >= 0.9 ? 5 : r >= 0.7 ? 4 : 0; };
  // Semua divisi: melapor kendala/insiden (komponen SOP: pelaporan kondisi berisiko)
  var lapor = (data.kendala[oid] || 0) + (data.insiden[oid] || 0);
  if (lapor) hasil.C.push({ teks: 'Melaporkan kendala/insiden lewat Portal (' + lapor + '×)', v: lapor >= 2 ? 5 : 4 });
  if (cocokDaftar149_(objek.divisi, daftarKoma_('NILAI_DIVISI_KEBERSIHAN'))) {
    var hc = {}; (data.ceklis[oid] || []).forEach(function (t) { hc[t] = 1; });
    var n1 = hadirTgl.filter(function (t) { return hc[t]; }).length, v1 = skor(n1 / hadir);
    if (v1) hasil.C.push({ teks: 'Ceklis kebersihan diisi ' + n1 + ' dari ' + hadir + ' hari hadir', v: v1 });
  }
  if (cocokDaftar149_(objek.divisi, daftarKoma_('NILAI_DIVISI_DAPUR'))) {
    var ht = {}; (data.tugas[oid] || []).forEach(function (t) { ht[t] = 1; });
    var n2 = hadirTgl.filter(function (t) { return ht[t]; }).length, v2 = skor(n2 / hadir);
    if (v2) hasil.B.push({ teks: 'Menandai tugas harian selesai pada ' + n2 + ' dari ' + hadir + ' hari hadir', v: v2 });
  }
  if (cocokDaftar149_(objek.divisi, daftarKoma_('NILAI_DIVISI_DISTRIBUSI'))) {
    var kirim = [], baik = 0;
    hadirTgl.forEach(function (t) { (data.terima[t] || []).forEach(function (x) { kirim.push(x); if (x.baik) baik++; }); });
    var v3 = kirim.length >= 5 ? skor(baik / kirim.length) : 0;
    if (v3) hasil.B.push({ teks: 'Konfirmasi PIC: ' + baik + ' dari ' + kirim.length + ' kiriman tepat waktu & kondisi baik pada hari hadir', v: v3 });
  }
  return hasil;
}
/** Data bersama untuk nilai otomatis satu bulan (dibaca sekali). */
function dataOtomatis149_(bulan) {
  var rg = bulanRentang_(bulan), dlm = function (t) { t = String(t || '').slice(0, 10); return t >= rg[0] && t <= rg[1]; }, d = { kendala: {}, insiden: {}, ceklis: {}, tugas: {}, terima: {} };
  try { if (SKEMA.KENDALA) baca_('KENDALA', function (x) { return dlm(x.tanggal) && x.status !== 'BATAL'; }).forEach(function (x) { d.kendala[x.pelapor_id] = (d.kendala[x.pelapor_id] || 0) + 1; }); } catch (e) { diam_(e, 'oto.kendala'); }
  try { baca_('INSIDEN', function (x) { return dlm(x.tanggal); }).forEach(function (x) { d.insiden[x.pelapor_id] = (d.insiden[x.pelapor_id] || 0) + 1; }); } catch (e) { diam_(e, 'oto.insiden'); }
  try { baca_('INSPEKSI', function (x) { return x.jenis === 'KEBERSIHAN' && dlm(x.tanggal); }).forEach(function (x) { (d.ceklis[x.petugas_id] = d.ceklis[x.petugas_id] || []).push(String(x.tanggal).slice(0, 10)); }); } catch (e) { diam_(e, 'oto.ceklis'); }
  try {
    var ak = {}; baca_('AKUN').forEach(function (a) { ak[a.id] = a.orang_id; });
    baca_('TUGAS_SELESAI', function (x) { return dlm(x.tanggal); }).forEach(function (x) { var o = ak[x.oleh]; if (o) (d.tugas[o] = d.tugas[o] || []).push(String(x.tanggal).slice(0, 10)); });
  } catch (e) { diam_(e, 'oto.tugas'); }
  try {
    var ins = peta_('INSTANSI');
    baca_('PENERIMAAN', function (x) { return dlm(x.tanggal); }).forEach(function (x) {
      var j = (ins[x.instansi_id] || {}).jam_terima, tepat = !j || !x.jam_terima || String(x.jam_terima) <= String(j);
      (d.terima[String(x.tanggal).slice(0, 10)] = d.terima[String(x.tanggal).slice(0, 10)] || []).push({ baik: tepat && (x.kondisi || 'BAIK') === 'BAIK' });
    });
  } catch (e) { diam_(e, 'oto.terima'); }
  return d;
}

/** Menghitung satu objek dari isian terkirim + data otomatis. Tidak menulis. */
function hitungObjek149_(sk, objek, isian, rekap, profil, penilaiHarus, oto) {
  oto = oto || { B: [], C: [] };
  var ind = {}; [sk.umum, sk.koordinator].concat(sk.divisi.map(function (g) { return g.indikator; })).forEach(function (a) { a.forEach(function (x) { ind[x.id] = x; }); });
  var per = isian.map(function (x, i) {
    var isi = bacaIsi149_(x), kom = {}, n = {};
    Object.keys(isi).forEach(function (id) { var v = Number(isi[id]); if (!ind[id] || !(v >= 1 && v <= 5)) return; var k = ind[id].k; kom[k] = (kom[k] || 0) + SKALA_KINERJA[v]; n[k] = (n[k] || 0) + 1; });
    var nilai = {}; Object.keys(kom).forEach(function (k) { nilai[k] = Math.round(kom[k] / n[k] * 100) / 100; });
    var vals = Object.keys(isi).map(function (id) { return isi[id]; }).filter(function (v) { return v !== 'TT'; });
    return { ke: i + 1, peran: x.peran, lingkup: x.lingkup, nilai: nilai, jumlah: n, seragam: vals.length >= 5 && vals.every(function (v) { return v === vals[0]; }) };
  });
  var komponen = sk.komponen.map(function (k) {
    var r = { k: k.k, nama: k.nama, bobot: k.bobot, sumber: k.sumber, nilai: null, ket: '' };
    if (k.k === 'A') { var a = nilaiKehadiran149_(rekap); r.nilai = a.nilai; r.ket = a.ket; r.data = a; }
    else if (k.k === 'G') {
      if (String(nilaiPengaturan_('NILAI_PROFIL_AKTIF') || 'YA').toUpperCase() === 'TIDAK') { r.nonaktif = true; r.ket = 'Tidak dihitung (setelan)'; }
      else { r.nilai = profil.nilai; r.ket = profil.ket; }
    } else {
      var ada = per.filter(function (p) { return p.nilai[k.k] !== undefined; }), jml = per.reduce(function (t, p) { return t + (p.jumlah[k.k] || 0); }, 0);
      if (ada.length && jml >= 2) {
        r.nilai = Math.round(ada.reduce(function (t, p) { return t + p.nilai[k.k]; }, 0) / ada.length * 100) / 100;
        if (k.k === 'D' && rekap) { var lp = skorLupaPulang149_(rekap.LUPA_PULANG || 0); r.nilai = Math.round((0.8 * r.nilai + 0.2 * SKALA_KINERJA[lp]) * 100) / 100; r.ket = 'Termasuk absen pulang tertib (lupa pulang ' + (rekap.LUPA_PULANG || 0) + '×)'; }
        r.ket = (r.ket ? r.ket + ' · ' : '') + jml + ' indikator dari ' + ada.length + ' penilai';
        var ot = oto[k.k] || [];
        if (ot.length) {
          var vo = ot.reduce(function (t, x) { return t + SKALA_KINERJA[x.v]; }, 0) / ot.length, naik = Math.round((0.8 * r.nilai + 0.2 * vo) * 100) / 100;
          r.otomatis = ot.map(function (x) { return x.teks; });
          if (naik > r.nilai) { r.ket += ' · nilai tambah otomatis +' + Math.round((naik - r.nilai) * 100) / 100 + ' (' + r.otomatis.join('; ') + ')'; r.nilai = naik; }
          else r.ket += ' · bukti otomatis: ' + r.otomatis.join('; ');
        }
      } else r.ket = jml ? 'Indikator terisi kurang dari 2' : 'Belum dinilai';
    }
    return r;
  });
  var dihitung = komponen.filter(function (k) { return !k.nonaktif && k.bobot > 0; }), kurang = dihitung.filter(function (k) { return k.nilai === null; });
  var nilai = null, kategori = 'Data belum memadai';
  if (!kurang.length) {
    var w = dihitung.reduce(function (t, k) { return t + k.bobot; }, 0);
    nilai = Math.round(dihitung.reduce(function (t, k) { return t + k.nilai * k.bobot; }, 0) / w * 100) / 100;
    kategori = kategoriKinerja_(sk, nilai);
  }
  var tanda = [];
  if (isian.length < penilaiHarus) tanda.push('KURANG_PENILAI');
  if (per.some(function (p) { return p.seragam; })) tanda.push('SERAGAM');
  KOMPONEN_PENILAI.forEach(function (k) { var v = per.map(function (p) { return p.nilai[k]; }).filter(function (x) { return x !== undefined; }); if (v.length > 1 && Math.max.apply(null, v) - Math.min.apply(null, v) >= 40 && tanda.indexOf('SELISIH') < 0) tanda.push('SELISIH'); });
  return { komponen: komponen, nilai: nilai, kategori: kategori, kurang: kurang.map(function (k) { return k.k; }), per: per, tanda: tanda };
}

/** Umpan balik otomatis berbasis aturan (dipakai bila pengesah belum mengisi; bisa diganti atau dirapikan AI). */
function umpanOtomatis149_(komponen) {
  var ada = komponen.filter(function (k) { return k.nilai !== null && !k.nonaktif; });
  var baik = ada.filter(function (k) { return k.nilai >= 80; }).sort(function (a, b) { return b.nilai - a.nilai; }).slice(0, 3);
  var lemah = ada.filter(function (k) { return k.nilai < 70; }).sort(function (a, b) { return a.nilai - b.nilai; }).slice(0, 2);
  return {
    baik: baik.length ? baik.map(function (k) { return k.nama; }).join(', ') + ' sudah berjalan baik.' : 'Kinerja sudah berjalan sesuai tugas; terus pertahankan.',
    tingkatkan: lemah.length ? lemah.map(function (k) { return k.nama; }).join(' dan ') + ' perlu ditingkatkan.' : 'Tidak ada aspek yang menonjol untuk diperbaiki bulan ini.',
    rekomendasi: lemah.length ? lemah.map(function (k) { return SARAN_KINERJA[k.k]; }).join(' ') : 'Pertahankan kinerja yang sudah baik dan bantu rekan satu tim.'
  };
}

/** Menghitung ulang semua objek pada bulan itu. Hasil yang sudah SAH tidak diubah (kecuali status KOREKSI). */
function hitungBulanKinerja_(per, ctx) {
  var sk = skemaKinerja_(per.skema_id), tugas = penugasanKinerja_(per.bulan), ids = Object.keys(tugas);
  var rg = bulanRentang_(per.bulan), akhir = rg[1] < hariIni_() ? rg[1] : geserTgl_(hariIni_(), -1);
  var rekap = akhir >= rg[0] ? rekapHadir_(rg[0], akhir, ids) : {};
  var aturan = baca_('ATURAN_KOLOM', function (x) { return x.entitas === 'ORANG' && x.wajib === 'YA'; }).map(function (x) { return x.kolom; });
  var ajuan = {}; baca_('AJUAN_UBAH_DATA', function (x) { return x.status === 'MENUNGGU'; }).forEach(function (x) { (ajuan[x.orang_id] = ajuan[x.orang_id] || {})[x.kolom] = 1; });
  var semuaIsian = baca_('NILAI_ISIAN', function (x) { return x.bulan === per.bulan; }), hasilAda = {}, dataOto = dataOtomatis149_(per.bulan);
  baca_('NILAI_HASIL', function (x) { return x.bulan === per.bulan; }).forEach(function (x) { hasilAda[x.orang_id] = x; });
  var ringkas = { PROSES: 0, BELUM_MEMADAI: 0, SIAP: 0, DIKEMBALIKAN: 0, SAH: 0, KOREKSI: 0 };
  ids.forEach(function (oid) {
    var t = tugas[oid], lama = hasilAda[oid];
    if (lama && lama.status === 'SAH') { ringkas.SAH++; return; }
    var isian = semuaIsian.filter(function (x) { return x.orang_id === oid && x.status === 'KIRIM'; });
    var dikembalikan = semuaIsian.some(function (x) { return x.orang_id === oid && x.status === 'DIKEMBALIKAN'; });
    var penilaiHarus = Math.max(1, t.penilai.length);
    var h = hitungObjek149_(sk, t.objek, isian, rekap[oid], nilaiProfil149_(oid, aturan, ajuan), penilaiHarus, otomatisDivisi149_(t.objek, per.bulan, rekap[oid], dataOto));
    var status = lama && lama.status === 'KOREKSI' ? 'KOREKSI' : dikembalikan ? 'DIKEMBALIKAN' : (isian.length < penilaiHarus && per.status === 'DIBUKA') ? 'PROSES' : h.nilai === null ? 'BELUM_MEMADAI' : 'SIAP';
    if (lama && lama.status === 'KOREKSI' && h.nilai === null) h.tanda.push('BELUM_MEMADAI');
    var data = { divisi_id: t.objek.divisi_id, jabatan_id: t.objek.jabatan_id, komponen: JSON.stringify(h.komponen.map(function (k) { return { k: k.k, nama: k.nama, bobot: k.bobot, sumber: k.sumber, nilai: k.nilai, ket: k.ket, nonaktif: !!k.nonaktif, otomatis: k.otomatis || null }; })),
      nilai: h.nilai === null ? '' : String(h.nilai), kategori: h.kategori, status: status, tanda: h.tanda.join(','), penilai_n: String(isian.length), penilai_harus: String(penilaiHarus) };
    if (lama) ubah_('NILAI_HASIL', lama.id, data, ctx, true);
    else { data.bulan = per.bulan; data.orang_id = oid; data.versi = '1'; tambah_('NILAI_HASIL', data, ctx); }
    ringkas[status] = (ringkas[status] || 0) + 1;
  });
  return ringkas;
}

// ---------------- AI ----------------
/** Menghapus nama orang, NIK, dan nomor HP sebelum teks dikirim ke AI. */
function samarkanKinerja149_(teks, namaDaftar) {
  var t = String(teks || '');
  (namaDaftar || []).filter(Boolean).forEach(function (n) {
    String(n).split(/\s+/).filter(function (w) { return w.length >= 3; }).concat([n]).forEach(function (w) {
      t = t.replace(new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi'), 'Relawan');
    });
  });
  return t.replace(/\b\d{16}\b/g, '[NIK]').replace(/(\+62|62|0)8\d{7,12}\b/g, '[HP]').replace(/(Relawan\s+){2,}/g, 'Relawan ');
}
function aiKinerja149_(ctx, jenis, sistem, pesan) {
  var k = aiKonfig_();
  if (!k.aktif) throw galat_('AI', 'Asisten AI belum aktif. Isi manual atau pakai susunan otomatis.');
  jatahOrang_(ctx);
  var r = panggilAiTahan_(k, sistem, pesan);
  try { catatAiLog_({ akun_id: ctx.akun.id, jenis: jenis, spesialis: 'SDM', pertanyaan: pesan.slice(0, 1500), jawaban: r.teks.slice(0, 3000), penyedia: k.penyedia, model: r.model }); } catch (e) { diam_(e, 'kinerja.ailog'); }
  return r.teks;
}
var AI_RAPIKAN_KINERJA = 'Anda penyunting bahasa untuk catatan penilaian kinerja relawan dapur SPPG (program Makan Bergizi Gratis). ' +
  'Ubah catatan menjadi bahasa Indonesia baku yang sopan, objektif, dan membangun. Jangan menambah fakta, angka, nama, atau penilaian baru. ' +
  'Jangan menyebut siapa penilainya. Hindari kata yang merendahkan. Paling banyak 3 kalimat. Jawab hanya dengan teks hasil, tanpa pembuka atau tanda kutip.';

// ---------------- Aksi ----------------
function aKinerja(d, ctx) {
  d = d || {};
  var a = d.aksi || 'status', kelola = kinerjaKelola_(ctx), lihat = kinerjaLihat_(ctx);
  var oidSaya = ctx.akun.orang_id;

  if (a === 'status') {
    var per = baca_('NILAI_PERIODE').sort(function (x, y) { return x.bulan < y.bulan ? 1 : -1; });
    var terbuka = per.filter(function (p) { return p.status !== 'SAH'; }), tugasN = 0, bulanTugas = '';
    terbuka.forEach(function (p) { if (bulanTugas) return; var tg = penugasanKinerja_(p.bulan), n = Object.keys(tg).filter(function (o) { return tg[o].penilai.some(function (x) { return x.penilai_id === oidSaya; }); }).length; if (n) { tugasN = n; bulanTugas = p.bulan; } });
    var objek = !!ctx.relawan && Object.keys(penugasanKinerja_(hariIni_().slice(0, 7))).indexOf(oidSaya) >= 0;
    return { kelola: kelola, lihat: lihat, penilai: tugasN > 0 || kelola, tugas: tugasN, bulanTugas: bulanTugas, objek: objek || baca_('NILAI_HASIL', function (x) { return x.orang_id === oidSaya; }).length > 0,
      periode: (kelola || lihat || tugasN) ? per.map(function (p) { return { bulan: p.bulan, nama: namaBulan149_(p.bulan), status: p.status, uji_coba: p.uji_coba === 'YA', terbit: p.terbit === 'YA', batas_isi: p.batas_isi, batas_sah: p.batas_sah }; }) : [] };
  }

  // ---- Relawan: hasil miliknya sendiri yang sudah terbit ----
  if (a === 'saya') {
    var terbit = {}; baca_('NILAI_PERIODE', function (p) { return p.terbit === 'YA'; }).forEach(function (p) { terbit[p.bulan] = p; });
    var hariTanggap = angka_(nilaiPengaturan_('NILAI_TANGGAP_HARI') || 7);
    var baris = baca_('NILAI_HASIL', function (x) { return x.orang_id === oidSaya && x.status === 'SAH' && terbit[x.bulan]; })
      .sort(function (x, y) { return x.bulan < y.bulan ? 1 : -1; }).map(function (x) {
        var p = terbit[x.bulan], batas = geserTgl_(String(p.terbit_pada || '').slice(0, 10) || hariIni_(), hariTanggap);
        return hasilUntukRelawan149_(x, { bolehTanggap: !x.tanggapan && hariIni_() <= batas, batasTanggap: batas });
      });
    var kini = hariIni_().slice(0, 7), rg = bulanRentang_(kini), akhir = geserTgl_(hariIni_(), -1), hadirKini = null;
    if (akhir >= rg[0] && ctx.relawan) { var rk = rekapHadir_(rg[0], akhir, [oidSaya])[oidSaya]; if (rk) hadirKini = { bulan: namaBulan149_(kini), hadir: rk.HADIR + rk.TERLAMBAT + (rk.LUPA_PULANG || 0), terlambat: rk.TERLAMBAT, alfa: rk.ALFA, izin: rk.IZIN + rk.SAKIT + rk.CUTI, lupaPulang: rk.LUPA_PULANG || 0 }; }
    return { baris: baris, hadirKini: hadirKini, profil: identitas149_(oidSaya) };
  }
  if (a === 'tanggapan') {
    var hs = baca_('NILAI_HASIL', function (x) { return x.orang_id === oidSaya && x.bulan === d.bulan && x.status === 'SAH'; })[0];
    var pp = hs && periodeKinerja_(hs.bulan);
    if (!hs || !pp || pp.terbit !== 'YA') throw galat_('TIDAK_ADA', 'Hasil penilaian bulan itu belum terbit.');
    if (hs.tanggapan) throw galat_('GANDA', 'Tanggapan untuk bulan ini sudah dikirim.');
    var bt = geserTgl_(String(pp.terbit_pada || '').slice(0, 10) || hariIni_(), angka_(nilaiPengaturan_('NILAI_TANGGAP_HARI') || 7));
    if (hariIni_() > bt) throw galat_('ISIAN', 'Batas waktu tanggapan sudah lewat.');
    var tk = String(d.teks || '').trim(); if (tk.length < 10) throw galat_('ISIAN', 'Tulis tanggapan minimal 10 huruf.');
    denganKunci_(function () { ubah_('NILAI_HASIL', hs.id, { tanggapan: tk.slice(0, 1500), tanggapan_pada: sekarang_(), tanggapan_status: 'BARU' }, ctx); });
    try { beritahu_(akunPeran_(daftarPeranSetel_('NILAI_KELOLA_PERAN', ['ASLAP']).concat(['ADMIN'])), 'Tanggapan hasil penilaian', 'Ada tanggapan relawan atas hasil ' + namaBulan149_(hs.bulan) + '.', '#/penilaian/kelola'); } catch (e) { diam_(e, 'kinerja.tanggapan'); }
    return { terkirim: true };
  }
  if (a === 'laporan') {
    var oidL = d.orang_id || oidSaya;
    if (oidL !== oidSaya && !lihat) throw galat_('AKSES', 'Laporan hanya untuk relawan bersangkutan dan pengelola.');
    var hl = baca_('NILAI_HASIL', function (x) { return x.orang_id === oidL && x.bulan === d.bulan && x.status === 'SAH'; })[0];
    if (!hl) throw galat_('TIDAK_ADA', 'Hasil yang sudah sah tidak ditemukan.');
    var pl = periodeKinerja_(hl.bulan);
    if (oidL === oidSaya && !lihat && (!pl || pl.terbit !== 'YA')) throw galat_('TIDAK_ADA', 'Hasil belum terbit.');
    var riw = baca_('NILAI_HASIL', function (x) { return x.orang_id === oidL && x.status === 'SAH' && x.bulan <= hl.bulan; }).sort(function (x, y) { return x.bulan < y.bulan ? 1 : -1; }).slice(0, 6)
      .map(function (x) { return { bulan: x.bulan, nama: namaBulan149_(x.bulan), nilai: x.nilai === '' ? null : angka_(x.nilai), kategori: x.kategori }; });
    if (oidL !== oidSaya) audit_(ctx, 'LIHAT_LAPORAN_KINERJA', 'NILAI_HASIL', hl.id, { bulan: hl.bulan });
    return { identitas: identitas149_(oidL), hasil: hasilUntukRelawan149_(hl, {}), riwayat: riw, sppg: { nama: profilSppg_().nama } };
  }

  // ---- Penilai: tugas, ambil formulir, simpan ----
  if (a === 'tugasSaya') {
    var bl = bulanSah149_(d.bulan), pd = periodeKinerja_(bl); if (!pd) throw galat_('TIDAK_ADA', 'Periode penilaian ' + namaBulan149_(bl) + ' belum dibuka.');
    var tg2 = penugasanKinerja_(bl), isianSaya = {};
    baca_('NILAI_ISIAN', function (x) { return x.bulan === bl && x.penilai_id === oidSaya; }).forEach(function (x) { isianSaya[x.orang_id] = x; });
    var hasilSah = {}; baca_('NILAI_HASIL', function (x) { return x.bulan === bl; }).forEach(function (x) { hasilSah[x.orang_id] = x.status; });
    var baris2 = Object.keys(tg2).map(function (o) {
      var t = tg2[o], saya = t.penilai.filter(function (x) { return x.penilai_id === oidSaya; })[0];
      if (!saya && !(kelola && o !== oidSaya)) return null;
      var isi = isianSaya[o];
      return { orang_id: o, nama: t.objek.nama, divisi: t.objek.divisi, jabatan: t.objek.jabatan, koordinator: t.objek.koordinator, ditugaskan: !!saya, peran: saya ? saya.peran : 'ASLAP', lingkup: saya ? saya.lingkup : 'SEMUA',
        status: isi ? isi.status : 'BELUM', catatan_kembali: isi && isi.status === 'DIKEMBALIKAN' ? isi.catatan_kembali : '', terkunci: hasilSah[o] === 'SAH' };
    }).filter(Boolean);
    return { bulan: bl, nama: namaBulan149_(bl), status: pd.status, batas_isi: pd.batas_isi, baris: baris2, kelola: kelola };
  }
  if (a === 'isianAmbil' || a === 'isianSimpan') {
    var bl2 = bulanSah149_(d.bulan), p2 = periodeKinerja_(bl2); if (!p2) throw galat_('TIDAK_ADA', 'Periode belum dibuka.');
    if (d.orang_id === oidSaya) throw galat_('AKSES', 'Anda tidak dapat menilai diri sendiri.');
    var tg3 = penugasanKinerja_(bl2)[d.orang_id]; if (!tg3) throw galat_('AKSES', 'Relawan ini bukan objek penilaian bulan ini.');
    var tugasku = tg3.penilai.filter(function (x) { return x.penilai_id === oidSaya; })[0] || (kelola ? { penilai_id: oidSaya, peran: 'ASLAP', lingkup: 'SEMUA' } : null);
    if (!tugasku) throw galat_('AKSES', 'Anda tidak ditugaskan menilai relawan ini.');
    var sk3 = skemaKinerja_(p2.skema_id), ind3 = indikatorObjek_(sk3, tg3.objek, tugasku.lingkup);
    var ada3 = baca_('NILAI_ISIAN', function (x) { return x.bulan === bl2 && x.orang_id === d.orang_id && x.penilai_id === oidSaya; })[0];
    var hasil3 = baca_('NILAI_HASIL', function (x) { return x.bulan === bl2 && x.orang_id === d.orang_id; })[0];
    var bolehUbah = (hasil3 && hasil3.status === 'KOREKSI') || (p2.status === 'DIBUKA' && !(hasil3 && hasil3.status === 'SAH')) || (ada3 && ada3.status === 'DIKEMBALIKAN' && p2.status !== 'SAH');
    if (a === 'isianAmbil') {
      return { bulan: bl2, nama: namaBulan149_(bl2), objek: { orang_id: d.orang_id, nama: tg3.objek.nama, divisi: tg3.objek.divisi, jabatan: tg3.objek.jabatan, koordinator: tg3.objek.koordinator },
        peran: tugasku.peran, lingkup: tugasku.lingkup, komponen: sk3.komponen.filter(function (k) { return KOMPONEN_PENILAI.indexOf(k.k) >= 0; }).map(function (k) { return { k: k.k, nama: k.nama }; }),
        indikator: ind3, isi: ada3 ? bacaIsi149_(ada3) : {}, catatan: ada3 ? ada3.catatan : '', status: ada3 ? ada3.status : 'BELUM', catatan_kembali: ada3 ? ada3.catatan_kembali : '',
        bolehUbah: bolehUbah, bukti: buktiKinerja149_(d.orang_id, bl2), skala: LABEL_SKALA_KINERJA };
    }
    if (!bolehUbah) throw galat_('ISIAN', 'Penilaian bulan ini sudah ditutup atau disahkan.');
    var masuk = d.isi || {}, bersih = {}, ids3 = {}; ind3.forEach(function (x) { ids3[x.id] = 1; });
    Object.keys(masuk).forEach(function (id) {
      if (!ids3[id]) return; var v = masuk[id];
      if (v === 'TT' || v === '') { if (v === 'TT') bersih[id] = 'TT'; return; }
      v = Number(v); if (!(v >= 1 && v <= 5) || Math.round(v) !== v) throw galat_('ISIAN', 'Nilai indikator harus 1–5 atau Tidak teramati.');
      bersih[id] = v;
    });
    var kirim = d.kirim === true || d.kirim === 'YA';
    if (kirim) {
      var kosong = ind3.filter(function (x) { return bersih[x.id] === undefined; });
      if (kosong.length) throw galat_('ISIAN', kosong.length + ' indikator belum diisi. Pilih nilai atau "Tidak teramati".');
      if (!ind3.some(function (x) { return typeof bersih[x.id] === 'number'; })) throw galat_('ISIAN', 'Semua indikator "Tidak teramati". Bila Anda tidak mengamati relawan ini, beri tahu pengelola.');
    }
    var data3 = { isi: JSON.stringify(bersih), catatan: String(d.catatan || '').trim().slice(0, 2000), status: kirim ? 'KIRIM' : 'DRAF', peran: tugasku.peran, lingkup: tugasku.lingkup };
    if (kirim) { data3.dikirim_pada = sekarang_(); data3.catatan_kembali = ''; }
    var r3 = denganKunci_(function () {
      var x = baca_('NILAI_ISIAN', function (y) { return y.bulan === bl2 && y.orang_id === d.orang_id && y.penilai_id === oidSaya; })[0];
      if (x) return ubah_('NILAI_ISIAN', x.id, data3, ctx);
      data3.bulan = bl2; data3.orang_id = d.orang_id; data3.penilai_id = oidSaya; return tambah_('NILAI_ISIAN', data3, ctx);
    });
    if (kirim && hasil3 && (hasil3.status === 'DIKEMBALIKAN' || hasil3.status === 'KOREKSI')) { try { denganKunci_(function () { hitungBulanKinerja_(p2, ctx); }); } catch (e) { diam_(e, 'kinerja.hitungUlang'); } }
    return { id: r3.id, status: r3.status };
  }
  if (a === 'rapikan') {
    var teks = String(d.teks || '').trim();
    if (teks.length < 5) throw galat_('ISIAN', 'Tulis catatan dulu, minimal beberapa kata.');
    if (teks.length > 1500) throw galat_('ISIAN', 'Catatan terlalu panjang (maks 1500 huruf).');
    var nama = []; if (d.orang_id) nama.push(namaOrang_(d.orang_id)); nama.push(ctx.orang.nama);
    var jawab = aiKinerja149_(ctx, 'RAPIKAN', AI_RAPIKAN_KINERJA + (d.jenis === 'apresiasi' ? ' Nada: apresiatif dan hangat.' : d.jenis === 'pembinaan' ? ' Nada: suportif, berorientasi perbaikan.' : ''), 'Catatan:\n' + samarkanKinerja149_(teks, nama));
    return { teks: jawab.replace(/^["“]|["”]$/g, '').trim() };
  }

  // ---- Pengelola (Aslap/Admin) & peninjau (Kepala) ----
  if (!lihat) throw galat_('AKSES', 'Hanya pengelola penilaian.');
  if (a === 'daftar') {
    var bl4 = bulanSah149_(d.bulan), p4 = periodeKinerja_(bl4); if (!p4) throw galat_('TIDAK_ADA', 'Periode belum dibuka.');
    var div4 = peta_('DIVISI'), tg4 = kelola ? penugasanKinerja_(bl4) : {};
    var isian4 = kelola ? baca_('NILAI_ISIAN', function (x) { return x.bulan === bl4; }) : [];
    var baris4 = baca_('NILAI_HASIL', function (x) { return x.bulan === bl4 && (kelola || x.status === 'SAH'); }).map(function (x) {
      return { id: x.id, orang_id: x.orang_id, nama: namaOrang_(x.orang_id), divisi: (div4[x.divisi_id] || {}).nama || '', nilai: x.nilai === '' ? null : angka_(x.nilai), kategori: x.kategori, status: x.status,
        tanda: kelola ? String(x.tanda || '').split(',').filter(Boolean) : [], penilai: kelola ? isian4.filter(function (y) { return y.orang_id === x.orang_id && y.status === 'KIRIM'; }).length + '/' + ((tg4[x.orang_id] || { penilai: [] }).penilai.length || 1) : '',
        tanggapan: kelola && x.tanggapan_status === 'BARU' };
    }).sort(function (a2, b2) { return a2.divisi.localeCompare(b2.divisi) || a2.nama.localeCompare(b2.nama); });
    var belum = kelola ? Object.keys(tg4).filter(function (o) { return !baris4.some(function (b) { return b.orang_id === o; }); }).map(function (o) { return { orang_id: o, nama: tg4[o].objek.nama, divisi: tg4[o].objek.divisi }; }) : [];
    var progres = kelola ? (function () { var harus = 0, kirim2 = 0; Object.keys(tg4).forEach(function (o) { harus += tg4[o].penilai.length; kirim2 += isian4.filter(function (y) { return y.orang_id === o && y.status === 'KIRIM'; }).length; }); return { harus: harus, kirim: kirim2 }; })() : null;
    var perDiv = {}; baris4.filter(function (b) { return b.status === 'SAH' || b.status === 'SIAP'; }).forEach(function (b) { var k = b.divisi || 'Tanpa divisi'; var g = perDiv[k] = perDiv[k] || { divisi: k, n: 0, jumlah: 0, kategori: {} }; if (b.nilai !== null) { g.n++; g.jumlah += b.nilai; } g.kategori[b.kategori] = (g.kategori[b.kategori] || 0) + 1; });
    return { periode: { bulan: p4.bulan, nama: namaBulan149_(p4.bulan), status: p4.status, uji_coba: p4.uji_coba === 'YA', terbit: p4.terbit === 'YA', batas_isi: p4.batas_isi, batas_sah: p4.batas_sah, skema_versi: (cari_('NILAI_SKEMA', p4.skema_id) || {}).versi },
      baris: baris4, belum: belum, progres: progres, kelola: kelola,
      ringkas: Object.keys(perDiv).sort().map(function (k) { var g = perDiv[k]; return { divisi: g.divisi, jumlah: g.n, rata: g.n ? Math.round(g.jumlah / g.n * 10) / 10 : null, kategori: g.kategori }; }) };
  }
  if (a === 'detail') {
    var h5 = cari_('NILAI_HASIL', d.id); if (!h5 || (!kelola && h5.status !== 'SAH')) throw galat_('TIDAK_ADA', 'Hasil tidak ditemukan.');
    var p5 = periodeKinerja_(h5.bulan), sk5 = skemaKinerja_(p5.skema_id), isian5 = kelola ? baca_('NILAI_ISIAN', function (x) { return x.bulan === h5.bulan && x.orang_id === h5.orang_id && x.status !== 'DRAF'; }) : [];
    var ind5 = {}; [sk5.umum, sk5.koordinator].concat(sk5.divisi.map(function (g) { return g.indikator; })).forEach(function (a5) { a5.forEach(function (x) { ind5[x.id] = x; }); });
    var tg5 = kelola ? (penugasanKinerja_(h5.bulan)[h5.orang_id] || { penilai: [] }) : { penilai: [] };
    var penilai5 = kelola ? isian5.map(function (x, i) {
      var isi = bacaIsi149_(x), kom = {}, n = {};
      Object.keys(isi).forEach(function (id) { var v = Number(isi[id]); if (ind5[id] && v >= 1) { kom[ind5[id].k] = (kom[ind5[id].k] || 0) + SKALA_KINERJA[v]; n[ind5[id].k] = (n[ind5[id].k] || 0) + 1; } });
      var nilai = {}; Object.keys(kom).forEach(function (k) { nilai[k] = Math.round(kom[k] / n[k]); });
      var rendah = Object.keys(isi).filter(function (id) { return ind5[id] && Number(isi[id]) <= 2; }).map(function (id) { return ind5[id].teks; });
      var tinggi = Object.keys(isi).filter(function (id) { return ind5[id] && Number(isi[id]) === 5; }).map(function (id) { return ind5[id].teks; });
      return { ke: i + 1, label: 'Penilai ' + (i + 1) + ' · ' + ({ KOORDINATOR: 'Koordinator', ASLAP: 'Asisten Lapangan', CHEF: 'Penilai teknis' }[x.peran] || x.peran), status: x.status, nilai: nilai, rendah: rendah, tinggi: tinggi, isian_id: x.id };
    }) : [];
    var catatan5 = kelola ? isian5.map(function (x) { return String(x.catatan || '').trim(); }).filter(Boolean) : [];
    if (kelola && catatan5.length > 1) catatan5.sort();   // urutan diacak menurut abjad, tidak menurut penilai
    var umpan = { baik: h5.baik, tingkatkan: h5.tingkatkan, rekomendasi: h5.rekomendasi };
    var kom5 = []; try { kom5 = JSON.parse(h5.komponen || '[]'); } catch (e) { kom5 = []; }
    return { id: h5.id, bulan: h5.bulan, namaBulan: namaBulan149_(h5.bulan), identitas: identitas149_(h5.orang_id), status: h5.status, nilai: h5.nilai === '' ? null : angka_(h5.nilai), kategori: h5.kategori,
      komponen: kom5, tanda: kelola ? String(h5.tanda || '').split(',').filter(Boolean) : [], penilai: penilai5, penilaiHarus: tg5.penilai.length, catatan: catatan5,
      umpan: umpan, umpanOtomatis: umpanOtomatis149_(kom5), versi: angka_(h5.versi) || 1, riwayat: kelola ? (function () { try { return JSON.parse(h5.riwayat || '[]'); } catch (e) { return []; } })() : [],
      tanggapan: { teks: h5.tanggapan, pada: h5.tanggapan_pada, status: h5.tanggapan_status, jawab: h5.tanggapan_jawab }, periodeStatus: p5.status, kelola: kelola,
      disahkan: h5.disahkan_pada ? { pada: h5.disahkan_pada } : null };
  }
  if (!kelola) throw galat_('AKSES', 'Hanya Asisten Lapangan / Admin.');
  if (a === 'skema') {
    var ak = skemaAktifKinerja_();
    return { aktif: { id: ak.id, versi: ak.versi, teks: ak.teks, berlaku_mulai: ak.berlaku_mulai }, bawaan: skemaKinerjaTeksBawaan_(),
      versi: baca_('NILAI_SKEMA').map(function (x) { return { id: x.id, versi: x.versi, status: x.status, berlaku_mulai: x.berlaku_mulai, catatan: x.catatan }; }).sort(function (x, y) { return angka_(y.versi) - angka_(x.versi); }) };
  }
  if (a === 'skemaSimpan') {
    uraiSkemaKinerja_(d.teks);   // validasi dulu
    return denganKunci_(function () {
      var lama = skemaAktifKinerja_(), v = baca_('NILAI_SKEMA').reduce(function (m, x) { return Math.max(m, angka_(x.versi)); }, 0) + 1;
      if (String(lama.teks).trim() === String(d.teks).trim()) throw galat_('ISIAN', 'Tidak ada perubahan.');
      ubah_('NILAI_SKEMA', lama.id, { status: 'ARSIP' }, ctx);
      var baru = tambah_('NILAI_SKEMA', { versi: String(v), berlaku_mulai: hariIni_(), teks: String(d.teks).slice(0, 40000), status: 'AKTIF', catatan: String(d.catatan || '').slice(0, 200) }, ctx);
      audit_(ctx, 'SKEMA_KINERJA', 'NILAI_SKEMA', baru.id, { versi: v });
      return { id: baru.id, versi: v, pesan: 'Versi ' + v + ' aktif untuk periode yang dibuka setelah ini. Periode yang sudah dibuka tetap memakai versinya.' };
    });
  }
  if (a === 'buka') {
    var bl6 = bulanSah149_(d.bulan);
    if (bl6 > hariIni_().slice(0, 7)) throw galat_('ISIAN', 'Bulan itu belum dimulai.');
    return denganKunci_(function () {
      if (periodeKinerja_(bl6)) throw galat_('GANDA', 'Periode ' + namaBulan149_(bl6) + ' sudah dibuka.');
      var sk6 = skemaAktifKinerja_(), uji = daftarKoma_('NILAI_UJI_COBA').indexOf(bl6) >= 0 || d.uji_coba === true;
      var p6 = tambah_('NILAI_PERIODE', { bulan: bl6, skema_id: sk6.id, status: 'DIBUKA', uji_coba: uji ? 'YA' : '', batas_isi: tglBulanBerikut149_(bl6, nilaiPengaturan_('NILAI_BATAS_ISI') || 3), batas_sah: tglBulanBerikut149_(bl6, nilaiPengaturan_('NILAI_BATAS_SAH') || 7) }, ctx);
      audit_(ctx, 'BUKA_PERIODE_KINERJA', 'NILAI_PERIODE', p6.id, { bulan: bl6 });
      var tg6 = penugasanKinerja_(bl6), penilai6 = {}; Object.keys(tg6).forEach(function (o) { tg6[o].penilai.forEach(function (x) { penilai6[x.penilai_id] = 1; }); });
      try { beritahu_(akunOrang_(Object.keys(penilai6)), 'Penilaian kinerja ' + namaBulan149_(bl6), 'Silakan isi penilaian relawan paling lambat ' + tglPanjang_(p6.batas_isi) + '.', '#/penilaian/nilai'); } catch (e) { diam_(e, 'kinerja.buka'); }
      return { bulan: bl6, objek: Object.keys(tg6).length, penilai: Object.keys(penilai6).length, uji_coba: uji };
    });
  }
  var h8 = d.id ? cari_('NILAI_HASIL', d.id) : null;
  if (d.id && !h8) throw galat_('TIDAK_ADA', 'Hasil tidak ditemukan.');
  if (h8 && !d.bulan) d.bulan = h8.bulan;
  var p7 = periodeKinerja_(bulanSah149_(d.bulan)); if (!p7) throw galat_('TIDAK_ADA', 'Periode belum dibuka.');
  if (a === 'hitung') return denganKunci_(function () { return hitungBulanKinerja_(p7, ctx); });
  if (a === 'tutup') {
    if (p7.status !== 'DIBUKA') throw galat_('ISIAN', 'Periode sudah ditutup.');
    return denganKunci_(function () { ubah_('NILAI_PERIODE', p7.id, { status: 'DITUTUP' }, ctx); p7.status = 'DITUTUP'; audit_(ctx, 'TUTUP_PERIODE_KINERJA', 'NILAI_PERIODE', p7.id, {}); return hitungBulanKinerja_(p7, ctx); });
  }
  if (a === 'bukaLagi') {
    if (p7.status !== 'DITUTUP') throw galat_('ISIAN', 'Hanya periode yang ditutup (belum sah) yang bisa dibuka lagi.');
    return denganKunci_(function () { ubah_('NILAI_PERIODE', p7.id, { status: 'DIBUKA' }, ctx); return { status: 'DIBUKA' }; });
  }
  if (a === 'umpanSimpan') {
    if (!h8 || h8.status === 'SAH') throw galat_('ISIAN', 'Hasil yang sudah sah diubah lewat Koreksi.');
    return denganKunci_(function () { return ubah_('NILAI_HASIL', h8.id, { baik: String(d.baik || '').slice(0, 1500), tingkatkan: String(d.tingkatkan || '').slice(0, 1500), rekomendasi: String(d.rekomendasi || '').slice(0, 2000) }, ctx); }) && { tersimpan: true };
  }
  if (a === 'umpanAi') {
    if (!h8) throw galat_('TIDAK_ADA', 'Hasil tidak ditemukan.');
    var kom8 = JSON.parse(h8.komponen || '[]'), isian8 = baca_('NILAI_ISIAN', function (x) { return x.bulan === h8.bulan && x.orang_id === h8.orang_id && x.status === 'KIRIM'; });
    var sk8 = skemaKinerja_(periodeKinerja_(h8.bulan).skema_id), ind8 = {}; [sk8.umum, sk8.koordinator].concat(sk8.divisi.map(function (g) { return g.indikator; })).forEach(function (a8) { a8.forEach(function (x) { ind8[x.id] = x; }); });
    var rend = {}, ting = {}; isian8.forEach(function (x) { var isi = bacaIsi149_(x); Object.keys(isi).forEach(function (id) { if (!ind8[id]) return; if (Number(isi[id]) <= 2) rend[ind8[id].teks] = 1; if (Number(isi[id]) === 5) ting[ind8[id].teks] = 1; }); });
    var nm8 = namaOrang_(h8.orang_id), catat = isian8.map(function (x) { return samarkanKinerja149_(x.catatan, [nm8].concat(baca_('ORANG', function (o) { return o.id === x.penilai_id; }).map(function (o) { return o.nama; }))); }).filter(function (x) { return String(x).trim(); }).sort();
    var pesan8 = 'Data penilaian kinerja seorang relawan (nama disamarkan) untuk ' + namaBulan149_(h8.bulan) + ':\n' +
      kom8.filter(function (k) { return !k.nonaktif; }).map(function (k) { return '- ' + k.nama + ' (bobot ' + k.bobot + '%): ' + (k.nilai === null ? 'belum memadai' : k.nilai + '/100'); }).join('\n') +
      '\nNilai akhir: ' + (h8.nilai === '' ? 'belum memadai' : h8.nilai) + ' · kategori: ' + h8.kategori +
      '\nIndikator tertinggi: ' + (Object.keys(ting).slice(0, 6).join('; ') || '-') + '\nIndikator terendah: ' + (Object.keys(rend).slice(0, 6).join('; ') || '-') +
      '\nCatatan penilai (gabungan): ' + (catat.join(' | ') || '-') +
      '\nSusun umpan balik untuk relawan dalam JSON {"baik": "...", "tingkatkan": "...", "rekomendasi": "..."}. Masing-masing 1–2 kalimat baku, sopan, objektif, membangun, tanpa angka nilai, tanpa menyebut penilai.';
    var j8 = aiKinerja149_(ctx, 'UMPAN_KINERJA', AI_RAPIKAN_KINERJA.replace('Paling banyak 3 kalimat. Jawab hanya dengan teks hasil, tanpa pembuka atau tanda kutip.', 'Jawab hanya JSON yang diminta.'), pesan8);
    var o8 = null; try { o8 = JSON.parse(j8.slice(j8.indexOf('{'), j8.lastIndexOf('}') + 1)); } catch (e) { o8 = null; }
    if (!o8 || !o8.baik) throw galat_('AI', 'Jawaban AI tidak terbaca. Coba lagi atau pakai susunan otomatis.');
    return { baik: String(o8.baik).slice(0, 1500), tingkatkan: String(o8.tingkatkan || '').slice(0, 1500), rekomendasi: String(o8.rekomendasi || '').slice(0, 2000) };
  }
  if (a === 'kembalikan') {
    if (!h8 || h8.status === 'SAH') throw galat_('ISIAN', 'Hasil yang sudah sah tidak bisa dikembalikan; gunakan Koreksi.');
    var is9 = cari_('NILAI_ISIAN', d.isian_id); if (!is9 || is9.orang_id !== h8.orang_id || is9.bulan !== h8.bulan) throw galat_('TIDAK_ADA', 'Isian penilai tidak ditemukan.');
    var al9 = String(d.alasan || '').trim(); if (al9.length < 5) throw galat_('ISIAN', 'Tulis alasan pengembalian.');
    denganKunci_(function () { ubah_('NILAI_ISIAN', is9.id, { status: 'DIKEMBALIKAN', catatan_kembali: al9.slice(0, 1000) }, ctx); ubah_('NILAI_HASIL', h8.id, { status: 'DIKEMBALIKAN' }, ctx); audit_(ctx, 'KEMBALIKAN_ISIAN', 'NILAI_ISIAN', is9.id, { alasan: al9 }); });
    try { beritahu_(akunOrang_([is9.penilai_id]), 'Penilaian dikembalikan', 'Mohon periksa kembali penilaian ' + namaBulan149_(h8.bulan) + ': ' + al9.slice(0, 120), '#/penilaian/nilai'); } catch (e) { diam_(e, 'kinerja.kembali'); }
    return { dikembalikan: true };
  }
  if (a === 'bukaPenilai') {
    if (!h8) throw galat_('TIDAK_ADA', 'Hasil tidak ditemukan.');
    var al10 = String(d.alasan || '').trim(); if (al10.length < 10) throw galat_('ISIAN', 'Tulis alasan membuka identitas penilai (minimal 10 huruf). Tindakan ini dicatat.');
    var is10 = baca_('NILAI_ISIAN', function (x) { return x.bulan === h8.bulan && x.orang_id === h8.orang_id && x.status !== 'DRAF'; });
    audit_(ctx, 'BUKA_IDENTITAS_PENILAI', 'NILAI_HASIL', h8.id, { alasan: al10, bulan: h8.bulan });
    return { penilai: is10.map(function (x, i) { return { ke: i + 1, nama: namaOrang_(x.penilai_id), peran: x.peran, status: x.status }; }) };
  }
  if (a === 'sahkan') {
    var target = d.semua ? baca_('NILAI_HASIL', function (x) { return x.bulan === p7.bulan && (x.status === 'SIAP' || x.status === 'KOREKSI' || (d.termasukBelum && x.status === 'BELUM_MEMADAI')); })
      : (h8 ? [h8] : []);
    if (!target.length) throw galat_('ISIAN', 'Tidak ada hasil yang siap disahkan. Tutup penilaian lalu hitung ulang dulu.');
    if (p7.status === 'DIBUKA') throw galat_('ISIAN', 'Tutup penilaian bulan ini dulu sebelum mengesahkan.');
    var n11 = 0, lewati = 0;
    denganKunci_(function () {
      target.forEach(function (x) {
        if (['SIAP', 'KOREKSI', 'BELUM_MEMADAI'].indexOf(x.status) < 0) { lewati++; return; }
        if (x.status === 'KOREKSI' && x.nilai === '' && !d.termasukBelum) { lewati++; return; }
        var kom = JSON.parse(x.komponen || '[]'), u = umpanOtomatis149_(kom);
        ubah_('NILAI_HASIL', x.id, { status: 'SAH', disahkan_oleh: ctx.akun.orang_id, disahkan_pada: sekarang_(), baik: x.baik || u.baik, tingkatkan: x.tingkatkan || u.tingkatkan, rekomendasi: x.rekomendasi || u.rekomendasi }, ctx);
        n11++;
      });
      var sisa = baca_('NILAI_HASIL', function (x) { return x.bulan === p7.bulan && x.status !== 'SAH'; }).length;
      if (!sisa) ubah_('NILAI_PERIODE', p7.id, { status: 'SAH', disahkan_oleh: ctx.akun.orang_id, disahkan_pada: sekarang_() }, ctx);
      audit_(ctx, 'SAHKAN_KINERJA', 'NILAI_PERIODE', p7.id, { jumlah: n11 });
    });
    if (p7.terbit === 'YA' && n11) {
      try { beritahu_(akunOrang_(target.map(function (x) { return x.orang_id; })), 'Hasil penilaian diperbarui', 'Hasil penilaian ' + namaBulan149_(p7.bulan) + ' sudah diperbarui.', '#/penilaian/saya'); } catch (e) { diam_(e, 'kinerja.sahkan'); }
    }
    return { disahkan: n11, dilewati: lewati };
  }
  if (a === 'terbitkan') {
    if (p7.uji_coba === 'YA' && !d.paksa) throw galat_('ISIAN', namaBulan149_(p7.bulan) + ' adalah bulan uji coba. Hasilnya tidak diterbitkan ke relawan kecuali Anda memilih Tetap terbitkan.');
    var sah = baca_('NILAI_HASIL', function (x) { return x.bulan === p7.bulan && x.status === 'SAH'; });
    if (!sah.length) throw galat_('ISIAN', 'Belum ada hasil yang sah.');
    denganKunci_(function () { ubah_('NILAI_PERIODE', p7.id, { terbit: 'YA', terbit_pada: sekarang_() }, ctx); audit_(ctx, 'TERBIT_KINERJA', 'NILAI_PERIODE', p7.id, { jumlah: sah.length }); });
    try { beritahu_(akunOrang_(sah.map(function (x) { return x.orang_id; })), 'Hasil penilaian kinerja', 'Hasil penilaian ' + namaBulan149_(p7.bulan) + ' sudah bisa dilihat. Hanya Anda yang dapat melihat hasil Anda.', '#/penilaian/saya'); } catch (e) { diam_(e, 'kinerja.terbit'); }
    return { terbit: sah.length };
  }
  if (a === 'tarikTerbit') {
    denganKunci_(function () { ubah_('NILAI_PERIODE', p7.id, { terbit: '' }, ctx); audit_(ctx, 'TARIK_TERBIT_KINERJA', 'NILAI_PERIODE', p7.id, {}); });
    return { terbit: false };
  }
  if (a === 'koreksi') {
    if (!h8 || h8.status !== 'SAH') throw galat_('ISIAN', 'Koreksi hanya untuk hasil yang sudah sah.');
    var al12 = String(d.alasan || '').trim(); if (al12.length < 10) throw galat_('ISIAN', 'Tulis alasan koreksi (minimal 10 huruf). Riwayat koreksi disimpan.');
    denganKunci_(function () {
      var riw = []; try { riw = JSON.parse(h8.riwayat || '[]'); } catch (e) { riw = []; }
      riw.push({ versi: angka_(h8.versi) || 1, nilai: h8.nilai, kategori: h8.kategori, komponen: h8.komponen, baik: h8.baik, tingkatkan: h8.tingkatkan, rekomendasi: h8.rekomendasi, disahkan_pada: h8.disahkan_pada, alasan: al12, oleh: ctx.akun.orang_id, pada: sekarang_() });
      ubah_('NILAI_HASIL', h8.id, { status: 'KOREKSI', versi: String((angka_(h8.versi) || 1) + 1), riwayat: JSON.stringify(riw).slice(0, 20000) }, ctx);
      audit_(ctx, 'KOREKSI_KINERJA', 'NILAI_HASIL', h8.id, { alasan: al12, versi: (angka_(h8.versi) || 1) + 1 });
    });
    return { status: 'KOREKSI', pesan: 'Hasil dibuka untuk koreksi. Ubah isian (atau kembalikan ke penilai), hitung ulang, lalu sahkan lagi.' };
  }
  if (a === 'tanggapanJawab') {
    if (!h8 || !h8.tanggapan) throw galat_('TIDAK_ADA', 'Tanggapan tidak ditemukan.');
    var jw = String(d.jawab || '').trim(); if (jw.length < 5) throw galat_('ISIAN', 'Tulis jawaban.');
    denganKunci_(function () { ubah_('NILAI_HASIL', h8.id, { tanggapan_jawab: jw.slice(0, 1500), tanggapan_status: 'DIJAWAB' }, ctx); });
    try { beritahu_(akunOrang_([h8.orang_id]), 'Tanggapan Anda dijawab', 'Tanggapan atas hasil ' + namaBulan149_(h8.bulan) + ' sudah dijawab.', '#/penilaian/saya'); } catch (e) { diam_(e, 'kinerja.jawab'); }
    return { dijawab: true };
  }
  throw galat_('ISIAN', 'Aksi tidak dikenal.');
}

function identitas149_(oid) {
  var o = cari_('ORANG', oid) || {}, r = baca_('RELAWAN', function (x) { return x.orang_id === oid; })[0] || {};
  return { orang_id: oid, nama: o.nama || '', divisi: (cari_('DIVISI', r.divisi_id) || {}).nama || '', jabatan: (cari_('JABATAN', r.jabatan_id) || {}).nama || '' };
}
/** Bentuk hasil yang aman untuk relawan: tanpa isian mentah, tanpa penilai, tanpa tanda internal. */
function hasilUntukRelawan149_(x, tambah) {
  var kom = []; try { kom = JSON.parse(x.komponen || '[]'); } catch (e) { kom = []; }
  var r = { bulan: x.bulan, nama: namaBulan149_(x.bulan), nilai: x.nilai === '' ? null : angka_(x.nilai), kategori: x.kategori,
    komponen: kom.filter(function (k) { return !k.nonaktif; }).map(function (k) { return { k: k.k, nama: k.nama, bobot: k.bobot, nilai: k.nilai, sumber: k.sumber }; }),
    baik: x.baik, tingkatkan: x.tingkatkan, rekomendasi: x.rekomendasi, versi: angka_(x.versi) || 1,
    tanggapan: x.tanggapan || '', tanggapan_jawab: x.tanggapan_jawab || '' };
  Object.keys(tambah || {}).forEach(function (k) { r[k] = tambah[k]; });
  return r;
}
/** Bukti pendukung untuk penilai: kehadiran, tugas harian, ceklis kebersihan, kendala & insiden yang dilaporkan. */
function buktiKinerja149_(oid, bulan) {
  var rg = bulanRentang_(bulan), akhir = rg[1] < hariIni_() ? rg[1] : geserTgl_(hariIni_(), -1), b = {};
  try { var rk = akhir >= rg[0] ? rekapHadir_(rg[0], akhir, [oid])[oid] : null; b.kehadiran = rk ? { hadir: rk.HADIR + rk.TERLAMBAT + (rk.LUPA_PULANG || 0), terlambat: rk.TERLAMBAT, alfa: rk.ALFA, izin: rk.IZIN + rk.SAKIT + rk.CUTI, lupaPulang: rk.LUPA_PULANG || 0 } : null; } catch (e) { b.kehadiran = null; }
  var dlm = function (t) { t = String(t || '').slice(0, 10); return t >= rg[0] && t <= rg[1]; };
  try { var akun = baca_('AKUN', function (a) { return a.orang_id === oid; }).map(function (a) { return a.id; }); b.tugas = baca_('TUGAS_SELESAI', function (x) { return akun.indexOf(x.oleh) >= 0 && dlm(x.tanggal); }).length; } catch (e) { b.tugas = 0; }
  try { b.ceklis = baca_('INSPEKSI', function (x) { return x.jenis === 'KEBERSIHAN' && x.petugas_id === oid && dlm(x.tanggal); }).length; } catch (e) { b.ceklis = 0; }
  try { b.kendala = typeof SKEMA.KENDALA !== 'undefined' ? baca_('KENDALA', function (x) { return x.pelapor_id === oid && dlm(x.tanggal); }).length : 0; } catch (e) { b.kendala = 0; }
  try { b.insiden = baca_('INSIDEN', function (x) { return x.pelapor_id === oid && dlm(x.tanggal); }).length; } catch (e) { b.insiden = 0; }
  try {
    var ob = objekKinerja_(bulan).filter(function (x) { return x.orang_id === oid; })[0], rk2 = akhir >= rg[0] ? rekapHadir_(rg[0], akhir, [oid])[oid] : null;
    var ot = ob ? otomatisDivisi149_(ob, bulan, rk2, dataOtomatis149_(bulan)) : { B: [], C: [] };
    b.otomatis = ot.B.concat(ot.C).map(function (x) { return x.teks; });
  } catch (e) { b.otomatis = []; }
  return b;
}

if (typeof SIAP_INTI_ !== 'undefined' && SIAP_INTI_) daftarKinerja149_();
else { globalThis.ANTRE_MODUL_ = globalThis.ANTRE_MODUL_ || []; globalThis.ANTRE_MODUL_.push(daftarKinerja149_); }
