/* Uji kartu petugas, alat RFID, dan tiga cara absen (aplikasi, pindai QR, kartu RFID) yang memakai satu jalur. node uji-kartu.js */
'use strict';
const { buatDunia } = require('./gas');
let lulus = 0, gagal = 0;
function cek(n, k, info) { if (k) { lulus++; console.log('  lulus  ' + n); } else { gagal++; console.log('  GAGAL  ' + n + (info !== undefined ? '  → ' + JSON.stringify(info).slice(0, 500) : '')); } }
function bagian(n) { console.log('\n' + n); }
const W = buatDunia({ waktu: '2026-12-21T00:30:00Z' }); // Senin 07.30 WIB
const P = W.panggil;
const ok = (r, n) => { if (!r.ok) console.log('  !! ' + n + ': ' + JSON.stringify(r)); return r.data; };
const kode = W.jalan('kodePenyiapan()');
ok(P('siapkan', { kode, profil: { nama: 'SPPG Uji Kartu' }, admin: { nama: 'Ani Admin', hp: '081200000001', sandi: 'rahasia123' } }), 'siapkan');
const TA = ok(P('masuk', { login: '081200000001', sandi: 'rahasia123' }), 'masuk').token;
const A = (aksi, data) => P(aksi, data, TA);
ok(A('pengaturanSimpan', { profil: { lat: '-6.2', lng: '106.5', radius_m: '100', telepon: '081234567890', desa: 'Jeungjing', kecamatan: 'Cisoka', kabupaten: 'Kab. Tangerang', alamat: 'Kp. Kecok RT 004/RW 001', kode_pos: '15730', provinsi: 'Banten' } }), 'profil');

const pagi = A('simpan', { entitas: 'SHIFT', data: { nama: 'Pagi', jam_mulai: '07:00', jam_selesai: '15:00' } }).data;
const div = A('simpan', { entitas: 'DIVISI', data: { nama: 'Pengolahan', shift_id: pagi.id } }).data;
const jab = A('simpan', { entitas: 'JABATAN', data: { nama: 'Juru Masak' } }).data;
const rel = {};
[['Budi Santoso', '085700000021'], ['Citra Lestari', '085700000022'], ['Eko Prasetyo', '085700000023']].forEach(x => {
  const o = A('orangSimpan', { jenis: 'RELAWAN', orang: { nama: x[0], hp: x[1] }, detail: { divisi_id: div.id, jabatan_id: jab.id } }).data;
  const ak = A('akunBuat', { orang_id: o.orang_id }).data;
  const m = P('masuk', { login: x[1], sandi: ak.sandiSementara }).data.token;
  P('gantiSandi', { lama: ak.sandiSementara, baru: 'baru' + x[1].slice(-4) + 'xy' }, m);
  rel[x[0].split(' ')[0]] = { orang_id: o.orang_id, token: P('masuk', { login: x[1], sandi: 'baru' + x[1].slice(-4) + 'xy' }).data.token };
});
const staf = A('orangSimpan', { jenis: 'STAF', orang: { nama: 'Dedi Staf', hp: '081300000031' }, detail: { jabatan_staf: 'Akuntan' } }).data;
const petugasO = A('orangSimpan', { jenis: 'STAF', orang: { nama: 'Pak Satpam', hp: '081300000020' }, detail: { jabatan_staf: 'Petugas absen' } }).data;
const petugasA = A('akunBuat', { orang_id: petugasO.orang_id, peran: ['PETUGAS_ABSEN'] }).data;
let TP = P('masuk', { login: '081300000020', sandi: petugasA.sandiSementara }).data.token;
P('gantiSandi', { lama: petugasA.sandiSementara, baru: 'petugas123' }, TP); TP = P('masuk', { login: '081300000020', sandi: 'petugas123' }).data.token;
ok(A('jadwalBuat', { dari: '2026-12-21', sampai: '2026-12-27' }), 'jadwal');

bagian('K. Pengaturan kartu (semua lewat Pengaturan)');
let r = A('pengaturanBaca');
cek('K1 kunci pengaturan kartu & RFID tersedia dengan nilai bawaan', r.ok && r.data.nilai.KARTU_GAYA.nilai === 'BERSIH' && r.data.nilai.KARTU_WARNA.nilai === 'UNGU' && r.data.nilai.RFID_AKTIF.nilai === 'TIDAK' && /\*masuk\*/.test(r.data.nilai.KARTU_PETUNJUK.nilai), r.data && r.data.nilai.KARTU_GAYA);
r = A('pengaturanSimpan', { nilai: { KARTU_WARNA: 'merah' } });
cek('K2 warna tidak valid ditolak', !r.ok && /Warna kartu/.test(r.pesan), r);
r = A('pengaturanSimpan', { nilai: { KARTU_GAYA: 'ANEH' } });
cek('K3 gaya tidak dikenal ditolak', !r.ok, r);
r = A('pengaturanSimpan', { nilai: { KARTU_LOGO_BGN: 'https://contoh/logo.png' } });
cek('K4 logo BGN harus gambar unggahan', !r.ok, r);
r = A('pengaturanSimpan', { nilai: { KARTU_WARNA: '#5B2A86', KARTU_GAYA: 'PENUH', KARTU_TAMPIL: 'FOTO,ID' } });
cek('K5 pengaturan sah tersimpan', r.ok && r.data.nilai.KARTU_GAYA.nilai === 'PENUH', r);

bagian('L. Data kartu (relawan + staf), cetak, blokir, ganti');
r = A('kartuData', {});
const kd = r.data;
cek('L1 kartu untuk relawan dan staf aktif (staf ikut bawaan)', r.ok && kd.kartu.filter(k => k.kategori === 'RELAWAN').length === 3 && kd.kartu.some(k => k.kategori === 'STAF' && k.nama === 'Dedi Staf'), r.ok ? kd.kartu.map(k => k.nama + ':' + k.kategori) : r);
const kBudi = kd.kartu.find(k => k.nama === 'Budi Santoso'), kDedi = kd.kartu.find(k => k.nama === 'Dedi Staf');
cek('L2 nomor ID memakai awalan Pengaturan (REL-/STF-)', /^REL-\d{4,}$/.test(kBudi.nomor) && /^STF-\d{4,}$/.test(kDedi.nomor), [kBudi.nomor, kDedi.nomor]);
cek('L3 isian kartu dari Pengaturan & Profil (gaya, warna, alamat singkat, logo BGN)', kd.atur.gaya === 'PENUH' && kd.atur.warna === '#5B2A86' && /Ds\. Jeungjing, Kec\. Cisoka/.test(kd.sppg.alamat_kartu) && /^data:image\/png/.test(kd.logo_bgn) && kd.atur.peringatan.length === 4, [kd.atur.gaya, kd.sppg.alamat_kartu]);
cek('L4 laporan: semua kartu belum dicetak & belum dipasang', kd.laporan.belumCetak === kd.kartu.length && kd.laporan.belumPasang === kd.kartu.length, kd.laporan);
r = A('kartuAksi', { aksi: 'cetak', orang_ids: kd.kartu.map(k => k.orang_id) });
cek('L5 cetak massal dicatat (kartu diterbitkan otomatis)', r.ok && r.data.dicatat === kd.kartu.length, r);
r = A('kartuData', {});
cek('L6 setelah cetak: status DISIAPKAN + tanggal cetak', r.data.kartu.every(k => k.kartu && k.kartu.status === 'DISIAPKAN' && k.kartu.dicetak_pada) && r.data.laporan.belumCetak === 0, r.data.laporan);
r = P('kartuData', { saya: true }, rel.Budi.token);
cek('L7 petugas melihat kartunya sendiri saja', r.ok && r.data.kartu.length === 1 && r.data.kartu[0].nama === 'Budi Santoso' && !r.data.laporan, r.ok ? r.data.kartu.length : r);
cek('L8 petugas tidak bisa melihat semua kartu', !P('kartuData', {}, rel.Budi.token).ok);
cek('L9 petugas tidak bisa memblokir kartu', !P('kartuAksi', { aksi: 'blokir', orang_id: rel.Citra.orang_id, alasan: 'iseng' }, rel.Budi.token).ok);

bagian('M. Absen pindai QR kartu + blokir');
r = P('absenPindai', { kode: kBudi.kode }, TP);
cek('M1 pindai QR kartu: MASUK tercatat (cara KARTU)', r.ok && r.data.jenis === 'MASUK', r);
cek('M1b catatan scan memakai cara KARTU', W.jalan("baca_('SCAN').filter(function(s){return s.cara==='KARTU'}).length") === 1);
const kCitra = A('kartuData', { orang_id: rel.Citra.orang_id }).data.kartu[0];
r = A('kartuAksi', { aksi: 'blokir', orang_id: rel.Citra.orang_id, alasan: '' });
cek('M2 blokir wajib alasan', !r.ok, r);
r = A('kartuAksi', { aksi: 'blokir', orang_id: rel.Citra.orang_id, alasan: 'Hilang di pasar' });
cek('M3 kartu diblokir', r.ok && r.data.status === 'DIBLOKIR', r);
r = P('absenPindai', { kode: kCitra.kode }, TP);
cek('M4 QR kartu yang diblokir ditolak dengan alasan', !r.ok && /diblokir \(Hilang di pasar\)/.test(r.pesan), r);
r = A('kartuAksi', { aksi: 'buka', kartu_id: A('kartuData', { orang_id: rel.Citra.orang_id }).data.kartu[0].kartu.id });
cek('M5 buka blokir', r.ok && r.data.status === 'DISIAPKAN', r);
r = A('kartuAksi', { aksi: 'ganti', orang_id: rel.Citra.orang_id, alasan: 'Rusak' });
cek('M6 ganti kartu: kartu ke-2, QR baru', r.ok && r.data.kartu_ke === 2 && /:K2:/.test(r.data.kode), r);
r = P('absenPindai', { kode: kCitra.kode }, TP);
cek('M7 QR kartu lama ditolak setelah diganti', !r.ok && /sudah diganti/.test(r.pesan), r);
r = A('kartuAksi', { aksi: 'riwayat', orang_id: rel.Citra.orang_id });
cek('M8 riwayat penerbitan: kartu lama DIGANTI + kartu baru DISIAPKAN', r.ok && r.data.length === 2 && r.data.some(x => x.status === 'DIGANTI' && x.alasan === 'Rusak') && r.data.some(x => x.status === 'DISIAPKAN' && x.kartu_ke === '2'), r.data);
r = A('kartuGanti', { orang_id: rel.Eko.orang_id });
cek('M9 tombol lama "ganti kartu" tetap bekerja', r.ok && r.data.kartu_ke === 2, r);

bagian('N. Alat absen RFID');
r = A('alatAbsen', { aksi: 'simpan', nama: 'Alat pos keamanan', lokasi: 'Pos depan' });
cek('N1 alat ditambahkan', r.ok && r.data.alat.length === 1, r);
const alatId = r.data.id;
let alat = A('alatAbsen', { aksi: 'kunci', id: alatId }).data;
cek('N2 kunci alat dibuat (ditampilkan sekali, disimpan teracak)', /^[0-9a-f]{24}$/.test(alat.kunci) && !W.jalan("JSON.stringify(baca_('PERANGKAT_ABSEN'))").includes(alat.kunci), alat);
const R = (data) => P('rfid', Object.assign({ perangkat: alatId, kunci: alat.kunci }, data));
r = P('rfid', { perangkat: alatId, kunci: 'salah', jenis: 'PING' });
cek('N3 kunci salah ditolak', !r.ok && r.kode === 'ALAT', r);
r = R({ jenis: 'PING', versi: '1.0.0', antrean: 0 });
cek('N4 ping alat: jam server + status RFID', r.ok && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(r.data.jam) && r.data.rfidAktif === false, r);
cek('N5 alat tercatat tersambung', A('alatAbsen', {}).data.alat[0].online === true && A('alatAbsen', {}).data.alat[0].versi === '1.0.0');
const UID_BUDI = '04A1B2C3', UID_CITRA = '0A0B0C0D', UID_ASING = 'DEADBEEF';
r = R({ uid: UID_BUDI });
cek('N6 RFID belum diaktifkan di Pengaturan → alat menolak sopan', r.ok && r.data.l1 === 'ABSEN KARTU' && r.data.bunyi === 3, r);
// pasangkan kartu lewat mode daftar
r = A('kartuAksi', { aksi: 'pasang', orang_id: rel.Budi.orang_id });
cek('N7 mode daftar dimulai di alat (2 menit)', r.ok && r.data.alat === 'Alat pos keamanan', r);
const kartuBudiId = r.data.kartu_id;
r = R({ jenis: 'PING' });
cek('N8 alat menampilkan mode daftar + nama', r.data.mode === 'DAFTAR' && r.data.l2 === 'BUDI SANTOSO', r.data);
r = R({ uid: '04:a1:b2:c3' });
cek('N9 tempel kartu → terpasang ke Budi (UID dinormalkan)', r.ok && r.data.l1 === 'KARTU TERPASANG' && r.data.daftar, r);
r = A('kartuAksi', { aksi: 'statusPasang', kartu_id: kartuBudiId });
cek('N10 portal melihat kartu terpasang & AKTIF', r.data.terpasang && r.data.status === 'AKTIF' && !r.data.menunggu, r.data);
A('kartuAksi', { aksi: 'pasang', orang_id: rel.Citra.orang_id });
r = R({ uid: UID_BUDI });
cek('N11 satu UID tidak boleh dipakai dua orang', r.data.l1 === 'SUDAH DIPAKAI' && /BUDI/.test(r.data.l2), r.data);
A('kartuAksi', { aksi: 'pasang', orang_id: rel.Citra.orang_id });
r = R({ uid: UID_CITRA });
cek('N12 kartu Citra (kartu ke-2) terpasang', r.data.l1 === 'KARTU TERPASANG', r.data);

bagian('O. Tiga cara absen, satu jalur');
ok(A('pengaturanSimpan', { nilai: { RFID_AKTIF: 'YA' } }), 'rfid aktif');
r = R({ uid: UID_BUDI });
cek('O1 Budi sudah masuk lewat QR → tempel kartu dalam jeda dianggap sama (bukan pulang)', r.ok && r.data.bunyi === 1 && r.data.ganda && r.data.jenis === 'MASUK', r.data);
r = R({ uid: UID_CITRA });
cek('O2 Citra masuk lewat kartu RFID', r.data.bunyi === 1 && r.data.jenis === 'MASUK' && /^MASUK 07:30/.test(r.data.l2) && r.data.l1 === 'CITRA LESTARI', r.data);
cek('O2b scan RFID mencatat alat', W.jalan("baca_('SCAN').filter(function(s){return s.cara==='RFID'})[0].perangkat_id") === alatId);
r = R({ uid: UID_ASING });
cek('O3 kartu tak dikenal ditolak & dicatat', r.data.l1 === 'KARTU BELUM' && W.jalan("baca_('SCAN_DITOLAK').filter(function(s){return /belum terdaftar/.test(s.alasan)}).length") === 1, r.data);
W.maju(3 * 3600000); // 10.30
r = R({ uid: UID_CITRA });
cek('O4 pulang terlalu awal lewat kartu → minta tempel lagi', r.data.l1 === 'PULANG AWAL?' && r.data.bunyi === 2, r.data);
r = R({ uid: UID_CITRA });
cek('O5 tempel kedua = yakin pulang', r.data.jenis === 'PULANG' && r.data.bunyi === 1, r.data);
W.maju(4 * 3600000 + 40 * 60000); // 15.10
r = P('absen', { lat: '-6.2001', lng: '106.5001', foto: 'data:image/jpeg;base64,AAAA', perangkat: 'hp-budi' }, rel.Budi.token);
cek('O6 Budi masuk lewat QR, pulang lewat aplikasi → satu shift utuh', r.ok && r.data.jenis === 'PULANG', r);
r = A('papanKehadiran', { tanggal: '2026-12-21' });
const st = n => r.data.baris.find(b => b.nama === n);
cek('O7 papan kehadiran membaca ketiga cara (Budi & Citra lengkap)', st('Budi Santoso').masukJam === '07:30' && st('Budi Santoso').pulangJam === '15:10' && st('Citra Lestari').pulangJam === '10:30', r.data.baris.map(b => b.nama + ' ' + b.masukJam + '-' + b.pulangJam + ' ' + b.statusAkhir));
W.maju(5 * 60000);
r = R({ uid: UID_BUDI });
cek('O8 tempel lagi setelah pulang (di luar jeda): ditolak dengan alasan singkat, tidak error', r.ok && r.data.bunyi === 3 && r.data.l1 === 'BUDI SANTOSO', r.data);

bagian('P. Jadwal rusak tidak membuat absen error');
W.maju(15 * 3600000 + 50 * 60000); // Selasa 07.00
W.jalan("(function(){var j=baca_('JADWAL').filter(function(j){return j.tanggal==='2026-12-22'});var e=j.filter(function(x){return x.orang_id==='"+rel.Eko.orang_id+"'})[0],b=j.filter(function(x){return x.orang_id==='"+rel.Budi.orang_id+"'})[0];ubah_('JADWAL',e.id,{mulai:'07:00',selesai:'15.00'},{akun:null},true);ubah_('JADWAL',b.id,{mulai:'',selesai:''},{akun:null},true);})()");
const idRusakJam = rel.Eko.orang_id, idKosong = rel.Budi.orang_id;
const kode1 = A('kartuData', { orang_id: idRusakJam }).data.kartu[0].kode;
r = P('absenPindai', { kode: kode1 }, TP);
cek('P1 jam jadwal tanpa tanggal ("07:00"/"15.00") tetap terbaca → MASUK', r.ok && r.data.jenis === 'MASUK', r);
const kode2 = A('kartuData', { orang_id: idKosong }).data.kartu[0].kode;
r = P('absenPindai', { kode: kode2 }, TP);
cek('P2 jadwal kosong dilewati → pesan jelas, bukan galat server', !r.ok && r.kode === 'ABSEN', r);
r = A('papanKehadiran', { tanggal: '2026-12-22' });
cek('P3 papan kehadiran tetap tampil walau ada jadwal rusak', r.ok && r.data.baris.length >= 3, r);
cek('P4 sel tanggal-jam dari Sheets tetap membawa jam', W.jalan("teks_(new Date('2026-12-22T00:05:00Z'))") === '2026-12-22 07:05' && W.jalan("teks_(new Date('2026-12-22T17:00:00Z'))") === '2026-12-23', W.jalan("teks_(new Date('2026-12-22T00:05:00Z'))"));

bagian('Q. Antrean offline alat');
const jamKini = W.jalan('jamKini_()');
const dulu = W.jalan("Utilities.formatDate(new Date(new Date().getTime() - 14*3600000), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm')");
r = R({ jenis: 'SINKRON', antrean: 0, antrean_isi: [{ uid: UID_CITRA, waktu: jamKini }, { uid: UID_CITRA, waktu: jamKini }, { uid: UID_BUDI, waktu: dulu }, { uid: UID_BUDI, waktu: '2099-01-01 07:00' }] });
cek('Q1 sinkron: kiriman ganda diterima tanpa dobel, lewat batas & masa depan ditolak', r.ok && r.data.diterima === 2 && r.data.ditolak === 2, r.data);
cek('Q2 absen offline tercatat dengan tanda tersinkron & jam alat', W.jalan("JSON.stringify(baca_('SCAN').filter(function(s){return s.cara==='RFID_TUNDA'}).map(function(s){return [s.tersinkron,s.waktu_alat]}))") === JSON.stringify([['YA', jamKini]]));
cek('Q3 yang lewat batas masuk daftar periksa Admin', W.jalan("baca_('SCAN_DITOLAK').filter(function(s){return /lewat batas/.test(s.alasan)}).length") === 1);
r = A('kartuData', {});
cek('Q4 laporan kartu menampilkan penolakan RFID', r.data.laporan.ditolak.length >= 3 && r.data.laporan.ditolak.some(x => /lewat batas/.test(x.alasan)), r.data.laporan.ditolak.map(x => x.alasan));

bagian('R. Kartu sementara & tarik');
r = A('kartuAksi', { aksi: 'sementara', orang_id: rel.Eko.orang_id, berlaku_sampai: '2026-12-23', alasan: 'Kartu tertinggal' });
cek('R1 kartu sementara dibuat', r.ok && r.data.jenis === 'SEMENTARA', r);
const tmp = r.data.id;
A('kartuAksi', { aksi: 'pasang', kartu_id: tmp });
r = R({ uid: 'AABBCCDD' });
cek('R2 kartu sementara dipasang', r.data.l1 === 'KARTU TERPASANG', r.data);
r = R({ uid: 'AABBCCDD' });
cek('R3 kartu sementara bisa absen', r.data.bunyi === 1 && r.data.l1 === 'EKO PRASETYO', r.data);
W.maju(2 * 86400000);
r = R({ uid: 'AABBCCDD' });
cek('R4 lewat tanggal berlaku → KEDALUWARSA', r.data.l2 === 'KARTU HABIS', r.data);
r = A('kartuAksi', { aksi: 'tarik', kartu_id: kartuBudiId, alasan: 'Berhenti' });
r = R({ uid: UID_BUDI });
cek('R5 kartu ditarik: UID dilepas, kartu bisa dipakai ulang', r.data.l1 === 'KARTU BELUM', r.data);
r = A('kartuAksi', { aksi: 'cetak', orang_ids: [rel.Budi.orang_id] });
cek('R6 setelah ditarik, kartu baru bisa diterbitkan', r.ok && r.data.dicatat === 1, r);

bagian('S. Alat mati → notifikasi Admin (tanpa galat)');
W.maju(3 * 3600000);
W.jalan('periksaAlatAbsen()');
cek('S1 pemeriksaan alat tercatat', !!W.jalan("baca_('PERANGKAT_ABSEN')[0].mati_diberitahu") && !W.props.GALAT_TERAKHIR, W.props.GALAT_TERAKHIR);
R({ jenis: 'PING' });
cek('S2 alat tersambung lagi → tanda mati dihapus', !W.jalan("baca_('PERANGKAT_ABSEN')[0].mati_diberitahu"));

bagian('T. Pembaruan database otomatis & bagian usang');
cek('T1 riwayat pembaruan struktur tercatat (lembar baru KARTU & PERANGKAT_ABSEN)', /KARTU/.test(W.props.RIWAYAT_SKEMA || '') && W.props.RAPI_PERLU === 'YA', (W.props.RIWAYAT_SKEMA || '').slice(0, 200));
W.jalan("(function(){var sh=db_().getSheetByName('PROFIL_SPPG');var lc=sh.getLastColumn();pastikanKolom_(sh,lc+1);sh.getRange(1,lc+1).setValue('kolom_lama');tambah_('PENGATURAN',{kunci:'KUNCI_LAMA',nilai:'x'},{akun:null});kosongkanCache();})()");
r = A('dbAksi', { aksi: 'usang' });
cek('T2 bagian usang terdeteksi (kolom kosong & pengaturan tanpa pemakai)', r.ok && r.data.kolom.some(k => k.kolom === 'kolom_lama' && !k.terisi) && r.data.pengaturan.indexOf('KUNCI_LAMA') >= 0, r.ok ? r.data : r);
r = A('dbAksi', { aksi: 'bersihkan' });
cek('T3 bersihkan: cadangan dulu, lalu yang aman dihapus', r.ok && r.data.dihapus.kolom.indexOf('PROFIL_SPPG.kolom_lama') >= 0 && r.data.dihapus.pengaturan.indexOf('KUNCI_LAMA') >= 0, r.ok ? r.data : r);
r = A('dbAksi', { aksi: 'usang' });
cek('T4 setelah dibersihkan tidak ada lagi', r.ok && !r.data.kolom.some(k => k.kolom === 'kolom_lama') && r.data.pengaturan.indexOf('KUNCI_LAMA') < 0, r.data);
W.jalan('cadanganHarian()');
cek('T5 pemicu malam merapikan otomatis lalu menghapus tanda', !W.props.RAPI_PERLU && !!W.props.RAPI_TERAKHIR && !W.props.GALAT_TERAKHIR, [W.props.RAPI_PERLU, W.props.GALAT_TERAKHIR]);
r = A('dbInfo');
cek('T6 halaman database memuat riwayat & versi struktur', r.ok && r.data.riwayat.length >= 1 && r.data.skema === 17 && r.data.rapiPerlu === false, r.ok ? [r.data.skema, r.data.rapiPerlu] : r);

bagian('U. Tahap 0: kesehatan alat, hitungan hadir, perintah jarak jauh, pembaruan program lewat Wi-Fi');
r = R({ jenis: 'PING', versi: '1.1', rssi: -61, uptime: 3600, heap: 182000, suhu: 47.6 });
cek('U1 ping membawa hitungan hadir untuk layar angka', r.ok && typeof r.data.hadir === 'number' && typeof r.data.total === 'number', r.data);
let al = A('alatAbsen', {}).data.alat[0];
cek('U2 kesehatan alat tersimpan (sinyal, lama menyala, memori, suhu chip)', al.rssi === -61 && al.menyala === 3600 && al.memori === 182000 && al.suhu === 48, al);
r = A('alatAbsen', { aksi: 'perintah', id: alatId, perintah: 'BUNYI' });
r = R({ jenis: 'PING' });
cek('U3 perintah jarak jauh sampai ke alat sekali', r.data.perintah === 'BUNYI' && !R({ jenis: 'PING' }).data.perintah, r.data);
cek('U4 perintah perbarui ditolak bila belum ada program', !A('alatAbsen', { aksi: 'perintah', id: alatId, perintah: 'PERBARUI' }).ok);
cek('U5 berkas bukan program ESP32 ditolak', !A('alatAbsen', { aksi: 'program', versi: '1.2', data: Buffer.from('bukan program').toString('base64') }).ok);
const bin = Buffer.alloc(130000); for (let i = 0; i < bin.length; i++) bin[i] = (i * 7) % 251; bin[0] = 0xE9;
const binKunci = Buffer.from(bin); binKunci.write('SIPRES-01 ALT-0001 kunci-asli', 5000, 'latin1');
cek('U5b program berisi kunci satu alat ditolak (harus program umum)', !A('alatAbsen', { aksi: 'program', versi: '1.2', data: binKunci.toString('base64') }).ok);
bin.write('SIPRES-01 ISI_ID_ALAT ISI_KUNCI_ALAT ISI_ALAMAT_API', 5000, 'latin1');
r = A('alatAbsen', { aksi: 'program', versi: '1.2', data: bin.toString('base64') });
cek('U6 program .bin diunggah (versi, ukuran, MD5)', r.ok && r.data.program.ukuran === 130000 && r.data.program.md5 === require('crypto').createHash('md5').update(bin).digest('hex'), r.ok ? r.data.program : r);
A('alatAbsen', { aksi: 'perintah', id: alatId, perintah: 'PERBARUI' });
r = R({ jenis: 'PING', versi: '1.1' });
cek('U7 alat menerima perintah perbarui + versi, ukuran, MD5', r.data.perintah === 'PERBARUI' && r.data.otaVersi === '1.2' && r.data.otaUkuran === 130000 && /^[0-9a-f]{32}$/.test(r.data.otaMd5), r.data);
let gabung = [], off = 0, akhir = false, putaran = 0;
while (!akhir && putaran++ < 20) { const p = R({ jenis: 'OTA', offset: off }).data; gabung.push(Buffer.from(p.b64, 'base64')); off += p.n; akhir = p.akhir; }
cek('U8 program diunduh alat per potongan dan utuh sama persis', Buffer.concat(gabung).equals(bin) && putaran === 6, [Buffer.concat(gabung).length, putaran]);
cek('U9 potongan program hanya untuk alat berkunci sah', !P('rfid', { perangkat: alatId, kunci: 'salah', jenis: 'OTA', offset: 0 }).ok);

bagian('V. Pembukaan cepat: website publik ikut di permintaan awal, logo tidak dikirim ulang');
const logoUji = 'data:image/png;base64,' + 'A'.repeat(5000);
let v1 = P('awal', { publik: 1, lh: [] });
cek('V1 awal tanpa akun + publik=1 membawa data website', v1.ok && v1.data.publik && v1.data.publik.sppg && Array.isArray(v1.data.publik.menu), Object.keys(v1.data || {}));
const rg = W.jalan("JSON.stringify(ringankanGambar_({ status: { logo: '" + logoUji + "' }, publik: { sppg: { logo: '" + logoUji + "', logoBgn: '' } } }, []))");
const g1 = JSON.parse(rg), h1 = Object.keys(g1.gambar || {})[0];
cek('V2 logo diganti sidik dan isinya dikirim sekali (dua tempat, satu isi)', h1 && g1.status.logo === 'gambar:' + h1 && g1.publik.sppg.logo === 'gambar:' + h1 && Object.keys(g1.gambar).length === 1 && g1.gambar[h1] === logoUji);
const g2 = JSON.parse(W.jalan("JSON.stringify(ringankanGambar_({ status: { logo: '" + logoUji + "' } }, ['" + h1 + "']))"));
cek('V3 HP yang sudah punya logo tidak dikirimi ulang', g2.status.logo === 'gambar:' + h1 && !g2.gambar);
cek('V4 awal dengan akun tidak membawa data website (tetap ringan)', !A('awal', { publik: 1, lh: [] }).data.publik);

console.log('\nHasil: ' + lulus + ' lulus, ' + gagal + ' gagal');
process.exit(gagal ? 1 : 0);
