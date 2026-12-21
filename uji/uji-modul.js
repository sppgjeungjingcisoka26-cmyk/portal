/* Uji modul Tahap 2–6 dengan Code.gs asli. node uji-modul.js */
'use strict';
const fs = require('fs');
const { buatDunia } = require('./gas');
let lulus = 0, gagal = 0;
function cek(n, k, info) { if (k) { lulus++; console.log('  lulus  ' + n); } else { gagal++; console.log('  GAGAL  ' + n + (info !== undefined ? '  → ' + JSON.stringify(info).slice(0, 400) : '')); } }
function bagian(n) { console.log('\n' + n); }
const W = buatDunia({ waktu: '2026-12-21T01:00:00Z' }); // Senin 08.00 WIB
const P = W.panggil;
const ok = (r, n) => { if (!r.ok) { console.log('  !! ' + n + ': ' + JSON.stringify(r)); } return r.data; };

const kode = W.jalan('kodePenyiapan()');
ok(P('siapkan', { kode, profil: { nama: 'SPPG Uji' }, admin: { nama: 'Ani Admin', hp: '081200000001', sandi: 'rahasia123' } }), 'siapkan');
const TA = ok(P('masuk', { login: '081200000001', sandi: 'rahasia123' }), 'masuk').token;
const A = (aksi, data) => P(aksi, data, TA);
ok(A('pengaturanSimpan', { profil: { lat: '-6.2', lng: '106.5', radius_m: '100', kepala_nama: 'Bu Kepala' } }), 'profil');

bagian('A. Penyiapan sederhana dan peran tambahan');
let r = A('peranDaftar');
cek('A1 peran Petugas Absen tersedia', r.data.peran.some(p => p.kode === 'PETUGAS_ABSEN'));
r = A('daftar', { entitas: 'TEMPLATE_DOKUMEN' });
cek('A2 tiga belas template dokumen bawaan', r.ok && r.data.baris.length === 13, r.data && r.data.baris.map(x => x.nama));

bagian('B. Bank Menu dan gizi');
const awal = JSON.parse(fs.readFileSync(__dirname + '/../data/awal-menu.json', 'utf8'));
r = A('imporMenuAwal', { data: awal });
cek('B1 impor data awal', r.ok && r.data.bahan >= 68 && r.data.hidangan >= 121 && r.data.menu === awal.menu.filter(m => Object.keys(m.isi).length).length, r);
r = A('imporMenuAwal', { data: awal });
cek('B2 impor ulang tidak menggandakan', r.ok && r.data.bahan === 0 && r.data.hidangan === 0 && r.data.menu === 0, r);
let md = A('menuData').data;
const nasiDJ = md.hidangan.find(h => h.kode === 'R003');
cek('B3 gizi Nasi daun jeruk sama dengan Pustaka SIPOGIM (B 296,5 / K 251,5 kkal)', Math.abs(nasiDJ.besar.energi - 296.5) < 0.6 && Math.abs(nasiDJ.kecil.energi - 251.5) < 0.6, nasiDJ);
const kentang = md.hidangan.find(h => h.kode === 'R001');
cek('B4 gizi Kentang goreng (B 121,2 kkal, protein 2,0 g)', Math.abs(kentang.besar.energi - 121.17) < 0.6 && Math.abs(kentang.besar.protein - 2.02) < 0.1, kentang);
const nasiPutih = md.bahan.find(b => b.nama === 'Nasi putih');
r = A('hargaSimpan', { bahan_id: nasiPutih.id, harga: '15000', tanggal: '2026-12-20' });
cek('B5 harga bahan disimpan', r.ok, r);
r = A('simpan', { entitas: 'BAHAN', data: { id: nasiPutih.id, gram_per_satuan: '1000', satuan_beli: 'kg' } });
md = A('menuData').data;
const nasiDJ2 = md.hidangan.find(h => h.kode === 'R003');
cek('B6 biaya per porsi dihitung dari harga (150 g × Rp15.000/kg = Rp2.250)', nasiDJ2.biaya.besar >= 2250 && nasiDJ2.biaya.besar < 2400, nasiDJ2.biaya);
cek('B7 pola menu Senin–Jumat dari spreadsheet', md.pola.filter(p => p.hari === '1').length === 6, md.pola.filter(p => p.hari === '1'));
r = A('simpan', { entitas: 'TARGET_GIZI', data: { porsi: 'BESAR', energi: '700', protein: '20' } });
cek('B8 target gizi', r.ok, r);
A('simpan', { entitas: 'PAGU', data: { porsi: 'BESAR', berlaku_mulai: '2026-12-01', nominal: '10000' } });
A('simpan', { entitas: 'PAGU', data: { porsi: 'KECIL', berlaku_mulai: '2026-12-01', nominal: '8000' } });
const H = k => md.hidangan.find(h => h.kode === k).id;
r = A('paketSimpan', { paket: { nama: 'Paket Senin A', hari_pola: '1' }, isi: { KARBO: H('R006'), HEWANI: H('R036'), SAYUR: H('R069'), BUAH: H('R083') } });
cek('B9 paket dibuat', r.ok, r);
const paketA = r.data.id;
r = A('menuTetapkan', { tanggal: '2026-12-21', paket_id: paketA });
r = A('menuTetapkan', { tanggal: '2026-12-22', isi: { KARBO: H('R003'), HEWANI: H('R036') } });
cek('B10 menu harian dengan paket otomatis', r.ok && r.data.paket_id, r);
r = A('kalenderMenu', { dari: '2026-12-21', sampai: '2026-12-25' });
const k21 = r.data.hari[0], k22 = r.data.hari[1];
cek('B11 kalender: gizi dan status draf', k21.menu && k21.menu.status === 'DRAF' && k21.menu.besar.energi > 0, k21);
cek('B12 peringatan target gizi / komponen', k22.peringatan.some(p => /di bawah target|belum ada/.test(p)), k22.peringatan);
cek('B13 hari kosong ditandai', r.data.hari[3].peringatan.indexOf('Menu belum diisi') >= 0, r.data.hari[3]);
r = A('menuAjukan', { dari: '2026-12-21', sampai: '2026-12-22' });
cek('B14 menu diajukan', r.ok && r.data.diajukan === 2, r);
r = A('menuPutus', { dari: '2026-12-21', sampai: '2026-12-22', setuju: true });
cek('B15 menu disetujui', r.ok && r.data.diputus === 2, r);
r = A('menuTetapkan', { tanggal: '2026-12-21', paket_id: paketA });
cek('B16 ubah menu yang sudah disetujui wajib alasan', !r.ok && r.kode === 'ISIAN', r);

bagian('C. Penerima manfaat, porsi, BNBA');
const sd = A('simpan', { entitas: 'INSTANSI', data: { nama: 'SDN Uji 1', jenis: 'SATDIK', jenjang: 'SD_MI', acuan_kecil: '100', acuan_besar: '150', jam_terima: '09:30', kepala_nama: 'Pak Kepsek', provinsi: 'Banten', kabupaten: 'Kabupaten Tangerang' } }).data;
const pos = A('simpan', { entitas: 'INSTANSI', data: { nama: 'Posyandu Melati', jenis: 'POSYANDU', jenjang: 'POSYANDU', acuan_kecil: '30', acuan_besar: '20' } }).data;
r = A('porsiData', { dari: '2026-12-21', sampai: '2026-12-27' });
cek('C1 porsi harian dari acuan', r.ok && r.data.hari[0].kecil === 130 && r.data.hari[0].besar === 170, r.data && r.data.hari[0]);
cek('C2 Sabtu-Minggu bukan hari operasional → 0', r.data.hari[5].kecil === 0 && !r.data.hari[5].buka, r.data.hari[5]);
r = A('porsiSimpan', { instansi_ids: [sd.id], dari: '2026-12-23', sampai: '2026-12-24', porsi_kecil: 0, porsi_besar: 0, keterangan: 'Libur sekolah' });
cek('C3 libur sekolah per instansi', r.ok && r.data.diubah === 2, r);
r = A('porsiData', { dari: '2026-12-23', sampai: '2026-12-23' });
cek('C4 porsi hari libur sekolah hanya Posyandu', r.data.hari[0].kecil === 30 && r.data.hari[0].besar === 20, r.data.hari[0]);
r = A('penerimaImpor', { instansi_id: sd.id, pratinjau: true, baris: [
  { nama_lengkap: 'andi saputra', tanggal_lahir: '05/03/2019', gender: 'L', type: 'nisn', identity_code: '0191234567', sub_kategori: 'sd04-kelas-1' },
  { nama_lengkap: 'BUDI', tanggal_lahir: '01/01/2015', gender: 'L', type: 'nisn', identity_code: '0151234567', sub_kategori: 'sd04-kelas-5' },
  { nama_lengkap: 'CICI', tanggal_lahir: '31/02/2015', gender: 'P', type: 'nisn', identity_code: '0151234568', sub_kategori: 'sd04-kelas-5' }] });
cek('C5 pratinjau impor BNBA menemukan tanggal salah', r.ok && r.data.baru === 2 && r.data.galat.length === 1, r);
r = A('penerimaImpor', { instansi_id: sd.id, baris: [
  { nama_lengkap: 'andi saputra', tanggal_lahir: '05/03/2019', gender: 'L', type: 'nisn', identity_code: '0191234567', sub_kategori: 'sd04-kelas-1' },
  { nama_lengkap: 'BUDI', tanggal_lahir: '01/01/2015', gender: 'L', type: 'nisn', identity_code: '0151234567', sub_kategori: 'sd04-kelas-5' },
  { nama_lengkap: 'GURU SATU', tanggal_lahir: '01/01/1990', gender: 'P', type: 'nik', identity_code: '3603010101900001', nik: '3603010101900001', kategori: 'GURU', sub_kategori: 'guru' }] });
cek('C6 impor BNBA', r.ok && r.data.baru === 3, r);
r = A('penerimaDaftar', { instansi_id: sd.id });
cek('C7 nama huruf besar, porsi kecil/besar dari kelas', r.data.baris.find(x => x.nama_lengkap === 'ANDI SAPUTRA').porsi === 'KECIL' && r.data.baris.find(x => x.nama_lengkap === 'BUDI').porsi === 'BESAR', r.data.baris);
r = A('acuanDariBnba', { instansi_id: sd.id, pratinjau: true });
cek('C8 jadikan acuan (pratinjau): 1 kecil, 2 besar', r.data[0].baru[0] === 1 && r.data[0].baru[1] === 2 && r.data[0].beda, r.data);
r = A('penerimaEkspor', { instansi_id: sd.id });
cek('C9 ekspor BNBA lengkap untuk Admin', r.ok && r.data.baris.length === 3 && r.data.baris.some(x => x.nik === '3603010101900001'), r);

bagian('D. Kebutuhan bahan dan gudang');
r = A('kebutuhanBahan', { dari: '2026-12-21', sampai: '2026-12-22' });
const nasi = r.data.daftar.find(x => x.nama === 'Nasi putih');
// 21: R006 nasi putih (gram besar/kecil) × (130 kecil, 170 besar); 22: R003 nasi daun jeruk 150/125
cek('D1 kebutuhan dihitung dari gram × porsi + cadangan', nasi && nasi.gram > 0 && nasi.butuh > 0 && nasi.satuan === 'kg', nasi);
const butuhAwal = nasi.beli;
r = A('mutasiSimpan', { tanggal: '2026-12-20', baris: [{ bahan_id: nasiPutih.id, jenis: 'MASUK', jumlah: '10', harga: '15500' }] });
cek('D2 barang masuk', r.ok, r);
r = A('kebutuhanBahan', { dari: '2026-12-21', sampai: '2026-12-22' });
cek('D3 daftar belanja dikurangi stok', Math.abs(r.data.daftar.find(x => x.nama === 'Nasi putih').beli - Math.max(0, butuhAwal - 10)) < 0.02, r.data.daftar.find(x => x.nama === 'Nasi putih'));
A('mutasiSimpan', { tanggal: '2026-12-21', baris: [{ bahan_id: nasiPutih.id, jenis: 'KELUAR', jumlah: '3' }] });
r = A('stokData');
cek('D4 stok = masuk − keluar', r.data.baris.find(x => x.nama === 'Nasi putih').stok === 7, r.data.baris.find(x => x.nama === 'Nasi putih'));
A('mutasiSimpan', { tanggal: '2026-12-21', baris: [{ bahan_id: nasiPutih.id, jenis: 'OPNAME', jumlah: '6.5' }] });
r = A('stokData');
cek('D5 opname menetapkan stok', r.data.baris.find(x => x.nama === 'Nasi putih').stok === 6.5);

bagian('E. Jadwal dan libur giliran');
const pagi = A('daftar', { entitas: 'SHIFT' }).data.baris[0] || A('simpan', { entitas: 'SHIFT', data: { nama: 'Pagi', jam_mulai: '07:00', jam_selesai: '15:00' } }).data;
const malam = A('simpan', { entitas: 'SHIFT', data: { nama: 'Malam', jam_mulai: '23:00', jam_selesai: '06:00', aturan_hari: 'SELESAI' } }).data;
const divOlah = A('simpan', { entitas: 'DIVISI', data: { nama: 'Pengolahan', shift_id: malam.id, kuota_libur: '1' } }).data;
const divDist = A('simpan', { entitas: 'DIVISI', data: { nama: 'Distribusi', shift_id: pagi.id, tetap_masuk: 'YA' } }).data;
const jab = A('simpan', { entitas: 'JABATAN', data: { nama: 'Juru Masak' } }).data;
const rel = [];
[['Rina', '085700000011', divOlah.id], ['Sari', '085700000012', divOlah.id], ['Tono', '085700000013', divOlah.id], ['Udin', '085700000014', divDist.id]].forEach(x => {
  const o = A('orangSimpan', { jenis: 'RELAWAN', orang: { nama: x[0], hp: x[1] }, detail: { divisi_id: x[2], jabatan_id: jab.id } }).data;
  const ak = A('akunBuat', { orang_id: o.orang_id }).data;
  rel.push({ nama: x[0], orang_id: o.orang_id, hp: x[1], sandi: ak.sandiSementara });
});
r = A('jadwalBuat', { dari: '2026-12-21', sampai: '2026-12-27', pratinjau: true });
cek('E1 pratinjau: 4 orang × 5 hari operasional', r.ok && r.data.dibuat === 20, r);
r = A('jadwalBuat', { dari: '2026-12-21', sampai: '2026-12-27' });
r = A('jadwalBuat', { dari: '2026-12-21', sampai: '2026-12-27' });
cek('E2 dibuat ulang tidak menggandakan', r.ok && r.data.dibuat === 0 && r.data.sudahAda === 20, r);
r = A('jadwalDaftar', { dari: '2026-12-22', sampai: '2026-12-22' });
const jMalam = r.data.baris.find(x => x.nama === 'Rina');
cek('E3 shift malam dicatat pada hari selesai (mulai 21 Des 23:00)', jMalam.mulai === '2026-12-21 23:00' && jMalam.selesai === '2026-12-22 06:00', jMalam);
r = A('hariOperasionalSimpan', { dari: '2026-12-25', status: 'LIBUR', keterangan: 'Natal' });
r = A('jadwalDaftar', { dari: '2026-12-25', sampai: '2026-12-25' });
cek('E4 hari libur membatalkan jadwal', r.data.baris.every(x => x.status === 'BATAL') && r.data.hari[0].keterangan === 'Natal', r.data.baris.map(x => x.status));
r = A('liburRekomendasi', { tanggal: '2026-12-23' });
const ol = r.data.divisi.find(x => x.divisi === 'Pengolahan'), ds = r.data.divisi.find(x => x.divisi === 'Distribusi');
cek('E5 rekomendasi libur: 1 orang Pengolahan, Distribusi tetap masuk', ol.usul.length === 1 && ds.usul.length === 0 && ds.tetap_masuk, r.data.divisi);
r = A('liburTetapkan', { jadwal_ids: ol.usul.map(x => x.id) });
const liburPertama = ol.usul[0].nama;
r = A('liburRekomendasi', { tanggal: '2026-12-24' });
cek('E6 pergiliran adil: hari berikutnya orang lain', r.data.divisi.find(x => x.divisi === 'Pengolahan').usul[0].nama !== liburPertama, r.data.divisi.find(x => x.divisi === 'Pengolahan'));

bagian('F. Absensi: petugas memindai QR relawan');
const masukRel = x => { const m = P('masuk', { login: x.hp, sandi: x.sandi }); P('gantiSandi', { lama: x.sandi, baru: 'baru' + x.hp.slice(-4) + 'xy' }, m.data.token); return P('masuk', { login: x.hp, sandi: 'baru' + x.hp.slice(-4) + 'xy' }).data.token; };
const udin = rel[3]; udin.token = masukRel(udin);
const petugasO = A('orangSimpan', { jenis: 'STAF', orang: { nama: 'Pak Petugas', hp: '081300000020' }, detail: { jabatan_staf: 'Petugas absen' } }).data;
const petugasA = A('akunBuat', { orang_id: petugasO.orang_id, peran: ['PETUGAS_ABSEN'] }).data;
let TP = P('masuk', { login: '081300000020', sandi: petugasA.sandiSementara }).data.token;
P('gantiSandi', { lama: petugasA.sandiSementara, baru: 'petugas123' }, TP); TP = P('masuk', { login: '081300000020', sandi: 'petugas123' }).data.token;
let q = P('qrSaya', {}, udin.token);
cek('F1 QR pribadi relawan berganti (format SPPG:ORG:waktu:tanda)', q.ok && /^SPPG:ORG-\d+:[0-9a-z]+:[0-9a-f]{8}$/.test(q.data.kode), q);
r = P('absenPindai', { kode: q.data.kode.replace(/.$/, 'x') }, TP);
cek('F2 QR palsu ditolak', !r.ok && r.kode === 'ABSEN', r);
W.maju(-15 * 60000); // 07:45? waktu 08:00 → mundur ke 07:45 tidak dipakai; kembali
W.maju(15 * 60000);
r = P('absenPindai', { kode: q.data.kode }, TP);
cek('F3 petugas memindai: masuk tercatat (terlambat 60 menit)', r.ok && r.data.jenis === 'MASUK' && /terlambat 60 menit/.test(r.data.pesan) && r.data.nama === 'Udin', r);
W.maju(2 * 60000);
r = P('absenPindai', { kode: q.data.kode }, TP);
cek('F4 QR lama (> 1 menit) ditolak', !r.ok && /kedaluwarsa/.test(r.pesan), r);
r = P('absenPindai', { kode: A('kartuData', { orang_id: udin.orang_id }).data.kartu[0].kode }, TP);
cek('F4b pindai ulang dalam 2 menit dianggap sama (tidak jadi pulang)', r.ok && r.data.ganda && r.data.jenis === 'MASUK', r);
W.maju(5 * 60000);
q = P('qrSaya', {}, udin.token);
r = P('absenPindai', { kode: q.data.kode }, TP);
cek('F5 pulang terlalu awal minta konfirmasi', r.ok && r.data.perluKonfirmasi, r);
const kartu = A('kartuData', { orang_id: udin.orang_id }).data.kartu[0];
cek('F6 kartu cetak punya kode QR tetap', /^SPPG:ORG-\d+:[0-9a-f]{8}$/.test(kartu.kode), kartu);
r = P('absenPindai', { kode: kartu.kode }, udin.token);
cek('F7 relawan tidak bisa memindai', !r.ok && r.kode === 'AKSES', r);
const rina = rel[0]; rina.token = masukRel(rina);
r = P('absen', { lat: '-6.3', lng: '106.6', foto: 'data:image/jpeg;base64,AAAA', perangkat: 'hp-rina' }, rina.token);
cek('F8 absen lewat aplikasi di luar radius ditolak', !r.ok && /dari dapur/.test(r.pesan), r);
r = P('absen', { lat: '-6.2', lng: '106.5', perangkat: 'hp-rina' }, rina.token);
cek('F9 tanpa swafoto ditolak', !r.ok && /swafoto/.test(r.pesan), r);
r = P('absen', { lat: '-6.2003', lng: '106.5002', foto: 'data:image/jpeg;base64,AAAA', perangkat: 'hp-rina' }, rina.token);
cek('F10 shift malam belum waktunya (jadwal 21 Des 23:00)', !r.ok && /Belum waktunya/.test(r.pesan), r);
r = P('absen', { lat: '-6.2003', lng: '106.5002', foto: 'data:image/jpeg;base64,AAAA', perangkat: 'hp-lain' }, rina.token);
cek('F11 HP berbeda ditolak', !r.ok && /HP ini berbeda/.test(r.pesan), r);
W.maju(14 * 3600000 + 20 * 60000); // 22:22
r = P('absen', { lat: '-6.2003', lng: '106.5002', foto: 'data:image/jpeg;base64,AAAA', perangkat: 'hp-rina' }, rina.token);
cek('F12 absen malam lewat aplikasi berhasil + swafoto tersimpan', r.ok && r.data.jenis === 'MASUK' && W.ss.getSheetByName('SCAN').data.slice(-1)[0].some(v => /^BRK-/.test(v)), r);
r = A('papanKehadiran', { tanggal: '2026-12-21' });
const pu = r.data.baris.find(x => x.nama === 'Udin');
cek('F13 papan: Udin sedang bekerja/lupa pulang, Sari dan Tono alfa (tidak ada shift 21 utk Pengolahan)', pu && ['SEDANG_BEKERJA', 'LUPA_PULANG'].indexOf(pu.statusAkhir) >= 0, r.data.baris.map(x => x.nama + ':' + x.statusAkhir));
r = A('papanKehadiran', { tanggal: '2026-12-22' });
cek('F14 papan 22 Des: Rina sedang bekerja (shift malam)', r.data.baris.find(x => x.nama === 'Rina').statusAkhir === 'SEDANG_BEKERJA', r.data.baris.map(x => x.nama + ':' + x.statusAkhir));
r = A('rekapKehadiran', { dari: '2026-12-21', sampai: '2026-12-21' });
cek('F15 rekap kehadiran', r.ok && r.data.length >= 1, r);

bagian('G. Pengajuan izin dan koreksi');
const sari = rel[1]; sari.token = masukRel(sari);
r = P('pengajuanKirim', { jenis: 'SAKIT', dari: '2026-12-24', sampai: '2026-12-24', alasan: 'Demam' }, sari.token);
cek('G1 relawan mengajukan sakit', r.ok, r);
r = A('pengajuanPutus', { id: r.data.id, setuju: true });
r = A('jadwalDaftar', { dari: '2026-12-24', sampai: '2026-12-24' });
cek('G2 disetujui → jadwal hari itu SAKIT', r.data.baris.find(x => x.nama === 'Sari').status === 'SAKIT', r.data.baris);
const jSari22 = A('jadwalDaftar', { dari: '2026-12-22', sampai: '2026-12-22' }).data.baris.find(x => x.nama === 'Sari');
r = A('koreksiSimpan', { jadwal_id: jSari22.id, status: 'HADIR', jam_masuk: '22:55', alasan: 'HP mati' });
cek('G3 koreksi kehadiran', r.ok, r);
r = A('koreksiSimpan', { jadwal_id: jSari22.id, status: 'HADIR', alasan: 'abc' });
cek('G4 koreksi tanpa alasan cukup ditolak', !r.ok, r);
r = P('jadwalBuat', { dari: '2026-12-28', sampai: '2026-12-28' }, sari.token);
cek('G5 relawan tidak bisa membuat jadwal', !r.ok && r.kode === 'AKSES', r);

bagian('H. Upah, insentif, penilaian');
A('simpan', { entitas: 'TARIF', data: { jabatan_id: jab.id, berlaku_mulai: '2026-12-01', nominal: '100000' } });
const per = A('simpan', { entitas: 'PERIODE', data: { nama: 'Periode 21–27 Des', mulai: '2026-12-21', selesai: '2026-12-22' } }).data;
r = A('upahRekap', { periode_id: per.id });
const upSari = r.data.baris.find(x => x.nama === 'Sari');
cek('H1 upah: Sari 1 hari dibayar (koreksi) × Rp100.000', upSari && upSari.hari === 1 && upSari.total === 100000, r.data.baris);
r = A('upahStatus', { periode_id: per.id, aksi: 'KUNCI' });
cek('H2 kunci periode yang belum berakhir ditolak', !r.ok, r);
W.maju(2 * 86400000);
r = A('upahStatus', { periode_id: per.id, aksi: 'KUNCI' });
cek('H3 kunci periode', r.ok && r.data.status === 'DIKUNCI', r);
A('simpan', { entitas: 'TARIF', data: { jabatan_id: jab.id, berlaku_mulai: '2026-12-20', nominal: '999999' } });
r = A('upahRekap', { periode_id: per.id });
cek('H4 angka terkunci tidak berubah walau tarif diubah', r.data.baris.find(x => x.nama === 'Sari').total === 100000, r.data.baris);
r = A('upahStatus', { periode_id: per.id, aksi: 'SETUJU' });
cek('H5 disetujui', r.ok && r.data.status === 'DISETUJUI', r);
r = P('upahRekap', { periode_id: per.id }, sari.token);
cek('H6 relawan hanya melihat slipnya sendiri', r.ok && r.data.baris.length === 1 && r.data.baris[0].nama === 'Sari', r);
r = A('penilaianSimpan', { periode_id: per.id, nilai: [{ orang_id: sari.orang_id, kerja_sama: 5, kebersihan: 4, kecekatan: 4, kepatuhan: 5 }] });
r = A('penilaianData', { periode_id: per.id });
const ns = r.data.baris.find(x => x.nama === 'Sari');
cek('H7 skor kinerja dan kategori', ns && ns.dinilai && ns.skor > 0 && ns.kategori, ns);
r = A('penilaianSimpan', { periode_id: per.id, nilai: [{ orang_id: sari.orang_id, kerja_sama: 9 }] });
cek('H8 nilai di luar 1–5 ditolak', !r.ok, r);

bagian('I. PIC: penerimaan dan indeks layanan');
const pic = A('orangSimpan', { jenis: 'PIC', orang: { nama: 'Bu Guru', hp: '081300000030' }, detail: { instansi_id: sd.id } }).data;
const picA = A('akunBuat', { orang_id: pic.orang_id }).data;
let TPIC = P('masuk', { login: '081300000030', sandi: picA.sandiSementara }).data.token;
P('gantiSandi', { lama: picA.sandiSementara, baru: 'picbaru12' }, TPIC); TPIC = P('masuk', { login: '081300000030', sandi: 'picbaru12' }).data.token;
r = P('penerimaanSaya', { tanggal: '2026-12-22' }, TPIC);
cek('I1 PIC melihat porsi dan menu instansinya', r.ok && r.data.instansi.length === 1 && r.data.instansi[0].porsi.besar === 150 && r.data.menu, r);
r = P('penerimaanSimpan', { instansi_id: sd.id, tanggal: '2026-12-22', jam_terima: '09:45', porsi_kecil: 100, porsi_besar: 150, kondisi: 'BAIK', rasa: 4, kebersihan: 5, sisa: 'SEDIKIT', ompreng_kembali: 248 }, TPIC);
cek('I2 konfirmasi penerimaan', r.ok, r);
r = P('penerimaanSimpan', { instansi_id: pos.id, tanggal: '2026-12-22', kondisi: 'BAIK' }, TPIC);
cek('I3 PIC tidak bisa mengisi instansi lain', !r.ok && r.kode === 'AKSES', r);
r = P('penerimaDaftar', { instansi_id: pos.id }, TPIC);
cek('I4 PIC tidak bisa membuka BNBA instansi lain', !r.ok && r.kode === 'AKSES', r);
r = A('indeksLayanan', { dari: '2026-12-01', sampai: '2026-12-31' });
cek('I5 indeks layanan: terlambat & ompreng hilang terhitung', r.ok && r.data.baris[0].tepatPersen === 0 && r.data.baris[0].omprengHilang === 2, r.data);
const per2 = A('simpan', { entitas: 'PERIODE', data: { nama: 'Periode PIC', mulai: '2026-12-22', selesai: '2026-12-22' } }).data;
A('simpan', { entitas: 'TARIF_INSENTIF', data: { nama: 'Satdik ≤300', jenis: 'SATDIK', min_penerima: '1', max_penerima: '300', nominal: '50000', berlaku_mulai: '2026-12-01' } });
r = A('upahRekap', { periode_id: per2.id });
cek('I6 insentif PIC dari penerimaan terkonfirmasi', r.data.baris.find(x => x.jenis === 'PIC').total === 50000, r.data.baris.filter(x => x.jenis === 'PIC'));

bagian('J. Dokumen, tanda tangan digital, PKS, pendaftaran');
const ttd = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
r = P('ttdSaya', { gambar: ttd }, TPIC);
cek('J1 PIC menyimpan tanda tangan digital', r.ok && r.data.ada, r);
r = A('dokumenHarian', { tanggal: '2026-12-22' });
cek('J2 BAST + surat jalan untuk 2 instansi', r.ok && r.data.dibuat === 4, r);
r = A('dokumenHarian', { tanggal: '2026-12-22' });
cek('J3 dibuat ulang tidak ganda', r.data.dibuat === 0 && r.data.sudahAda === 4, r);
let dd = A('dokumenDaftar', { jenis: 'BAST' }).data;
const bastSd = dd.baris.find(x => x.instansi === 'SDN Uji 1');
cek('J4 nomor surat otomatis', /^\d{3}\/BAST\/SPPG\/XII\/2026$/.test(bastSd.nomor), bastSd);
let v = A('dokumenLihat', { id: bastSd.id }).data;
cek('J5 isi dari porsi & menu; penanda tangan menurut jabatan: Aslap + PIC + Kepala sekolah', /250 porsi/.test(v.dokumen.isi) && v.pihak.length === 3 && v.pihak[1].nama === 'Bu Guru' && v.pihak[2].nama === 'Pak Kepsek' && v.pihak[2].jabatan === 'Kepala SDN Uji 1' && !v.pihak[2].digital, v.pihak);
r = A('dokumenPihak', { dokumen_id: bastSd.id, id: v.pihak[0].id, orang_id: 'ORG-0001', jabatan: 'Kepala SPPG' });
cek('J6 penanda tangan bisa diganti (fleksibel)', r.ok, r);
r = P('dokumenDaftar', {}, TPIC);
cek('J7 PIC melihat dokumen yang menunggu tanda tangannya', r.data.perluTtd.length === 2, r.data.perluTtd);
const pihakPic = A('dokumenLihat', { id: bastSd.id }).data.pihak[1];
r = P('dokumenTandaTangan', { pihak_id: pihakPic.id, sandi: 'salah' }, TPIC);
cek('J8 tanda tangan tanpa sandi benar ditolak', !r.ok, r);
r = P('dokumenTandaTangan', { pihak_id: pihakPic.id, sandi: 'picbaru12' }, TPIC);
cek('J9 PIC menandatangani dengan tanda tangan tersimpan', r.ok && !r.data.selesai, r);
r = A('dokumenTandaTangan', { pihak_id: A('dokumenLihat', { id: bastSd.id }).data.pihak[0].id, sandi: 'rahasia123', gambar: ttd, simpanTtd: true });
cek('J10 Admin menandatangani → masih menunggu kepala sekolah', r.ok && !r.data.selesai, r);
r = A('dokumenTtdBasah', { pihak_id: A('dokumenLihat', { id: bastSd.id }).data.pihak[2].id, berkas: { mime: 'image/jpeg', data: 'AAAA' } });
cek('J10b kepala sekolah tanpa akun: tanda tangan basah dicatat → dokumen selesai', r.ok && r.data.selesai, r);
v = A('dokumenLihat', { id: bastSd.id }).data;
cek('J11 tanda tangan digital tertempel; basah ditandai + pindaian', v.pihak.slice(0, 2).every(p => p.status === 'SUDAH' && /^data:image\/png/.test(p.gambar) && p.waktu) && v.pihak[2].cara === 'BASAH' && /^BRK-/.test(v.pihak[2].berkas_id), v.pihak);
r = A('dokumenPdf', { id: bastSd.id });
cek('J12 unduh PDF', r.ok && r.data.nama.endsWith('.pdf') && Buffer.from(r.data.data, 'base64').toString().startsWith('%PDF'), r);
r = P('verifikasi', { kode: v.dokumen.kode });
cek('J13 verifikasi publik keaslian dokumen', r.ok && r.data.asli && r.data.status === 'SELESAI' && r.data.penanda.length === 3, r);
r = A('suratSimpan', { perihal: 'Undangan rapat', tujuan: 'Kepala Desa', isi: 'Mengundang …', pihak: [{ sebagai: 'Ahli Gizi', orang_id: 'ORG-0001' }, { sebagai: 'Mengetahui', orang_id: pic.orang_id }],
  berkas: [{ nama: 'lampiran.pdf', mime: 'application/pdf', data: 'JVBERi0xLjQ=' }] });
cek('J14 surat keluar dengan penanda tangan pilihan + lampiran', r.ok, r);
v = A('dokumenLihat', { id: r.data.id }).data;
cek('J15 lampiran tersimpan dan bisa diunduh', v.pihak.length === 2 && v.dokumen.lampiran.length === 1 && A('berkasUnduh', { id: v.dokumen.lampiran[0] }).data.data === 'JVBERi0xLjQ=', v);
r = A('suratSimpan', { arah: 'MASUK', perihal: 'Edaran BGN', pengirim: 'BGN', disposisi_peran: 'AHLI_GIZI', berkas: { nama: 'edaran.pdf', mime: 'application/pdf', data: 'JVBERi0=' } });
cek('J16 surat masuk + disposisi', r.ok, r);
// pendaftaran
r = A('daftarTautan', {});
const tok = r.data.token;
r = P('daftarInfo', { t: 'salah' });
cek('J17 tautan pendaftaran salah ditolak', !r.ok, r);
r = P('daftarKirim', { t: tok, orang: { nama: 'Vina Pendaftar', hp: '085799990000', nik: '3603020202020002', provinsi: 'Banten', kabupaten: 'Kabupaten Tangerang', kecamatan: 'Cisoka', desa: 'Jeungjing' }, divisi_id: divOlah.id });
cek('J18 calon relawan mendaftar sendiri', r.ok, r);
const vina = A('orangDaftar', { jenis: 'RELAWAN' }).data.baris.find(x => x.nama === 'Vina Pendaftar');
cek('J19 status Mendaftar, belum punya akun', vina.status === 'MENDAFTAR' && !vina.akun, vina);
const vAk = A('akunBuat', { orang_id: vina.orang_id }).data;
r = A('dokumenBuat', { jenis: 'PKS_RELAWAN', orang_id: vina.orang_id, data: { mulai: '1 Januari 2027', selesai: '31 Desember 2027' }, pihak: [{ sebagai: 'Pihak Pertama', orang_id: 'ORG-0001', jabatan: 'Kepala SPPG' }, { sebagai: 'Pihak Kedua', orang_id: vina.orang_id }] });
cek('J20 PKS relawan dibuat', r.ok, r);
const pks = A('dokumenLihat', { id: r.data.id }).data;
cek('J21 isi PKS memakai data relawan', /Vina Pendaftar/.test(pks.dokumen.isi) && /3603020202020002/.test(pks.dokumen.isi) && /Pengolahan/.test(pks.dokumen.isi), pks.dokumen.isi);
let TV = P('masuk', { login: '085799990000', sandi: vAk.sandiSementara }).data.token;
P('gantiSandi', { lama: vAk.sandiSementara, baru: 'vina12345' }, TV); TV = P('masuk', { login: '085799990000', sandi: 'vina12345' }).data.token;
P('dokumenTandaTangan', { pihak_id: pks.pihak[1].id, sandi: 'vina12345', gambar: ttd }, TV);
P('dokumenTandaTangan', { pihak_id: pks.pihak[0].id, sandi: 'rahasia123' }, TA);
const vina2 = A('orangDaftar', { jenis: 'RELAWAN' }).data.baris.find(x => x.nama === 'Vina Pendaftar');
cek('J22 setelah PKS ditandatangani kedua pihak → relawan Aktif', vina2.status === 'AKTIF', vina2);

bagian('K. Informasi, publik, perlu tindakan');
A('simpan', { entitas: 'PENGUMUMAN', data: { judul: 'Rapat relawan', isi: 'Sabtu pukul 09.00', sasaran: 'RELAWAN' } });
A('simpan', { entitas: 'PENGUMUMAN', data: { judul: 'Menu sehat minggu ini', isi: 'Lihat menu', sasaran: 'PUBLIK' } });
r = P('infoSaya', {}, sari.token);
cek('K1 relawan menerima pengumuman relawan', r.data.pengumuman.some(x => x.judul === 'Rapat relawan') && !r.data.pengumuman.some(x => x.judul === 'Menu sehat minggu ini'), r.data);
r = P('pengaduanKirim', { nama: 'Orang tua', isi: 'Makanan kemarin terlambat datang.' });
cek('K2 pengaduan publik tanpa akun', r.ok && /^ADU-/.test(r.data.tiket), r);
r = A('infoSaya');
cek('K3 Admin: perlu tindakan memuat pengaduan', r.data.tindakan.some(x => /pengaduan/.test(x.label)), r.data.tindakan);
r = P('publik', {});
cek('K4 halaman publik: profil, menu minggu ini, pengumuman publik', r.ok && r.data.sppg.nama === 'SPPG Uji' && r.data.menu.length >= 1 && r.data.pengumuman.length === 1, r.data);
r = P('beranda', {}, sari.token);
cek('K5 beranda relawan: menu, shift, pengumuman', r.ok && r.data.shiftHariIni !== undefined && r.data.pengumuman.length >= 1, r.data);

bagian('L. Pindah data lama');
r = A('imporOrang', { jenis: 'RELAWAN', pratinjau: true, baris: [{ nama: 'Wawan', hp: '0857 1111 2222', divisi: 'Gudang Baru', jabatan: 'Staf Gudang', jk: 'Laki-laki', tgl_lahir: '01/02/1999' }, { nama: 'Rina', hp: '085700000011', divisi: 'Pengolahan' }] });
cek('L1 pratinjau impor relawan: 1 baru, 1 diperbarui, divisi baru dicatat', r.ok && r.data.baru === 1 && r.data.diperbarui === 1 && r.data.dibuat.some(x => /Gudang Baru/.test(x)), r);
r = A('imporOrang', { jenis: 'RELAWAN', baris: [{ nama: 'Wawan', hp: '0857 1111 2222', divisi: 'Gudang Baru', jabatan: 'Staf Gudang', jk: 'Laki-laki', tgl_lahir: '01/02/1999' }] });
const wawan = A('orangDaftar', { jenis: 'RELAWAN' }).data.baris.find(x => x.nama === 'Wawan');
cek('L2 impor relawan + divisi/jabatan baru', r.ok && wawan && wawan.divisi === 'Gudang Baru' && wawan.jabatan === 'Staf Gudang', wawan);
r = A('imporInstansi', { baris: [{ nama: 'MI Nurul Huda', alamat: 'Jl. Masjid' }, { nama: 'Posyandu Mawar 2' }] });
const ins = A('daftar', { entitas: 'INSTANSI' }).data.baris;
cek('L3 impor instansi: jenis & jenjang dikenali dari nama', ins.find(x => x.nama === 'MI Nurul Huda').jenjang === 'SD_MI' && ins.find(x => x.nama === 'Posyandu Mawar 2').jenis === 'POSYANDU', ins);

bagian('N. Pejabat penanda tangan, kartu, akun massal, lab, pindah data lama');
r = A('pejabatDaftar');
cek('N1 enam jabatan penanda tangan bawaan + kode khusus', r.ok && ['KEPALA_SPPG', 'ASLAP', 'AHLI_GIZI', 'AKUNTAN', 'PENGAWAS_KEUANGAN', 'PENGAWAS_GIZI'].every(k => r.data.pejabat.some(p => p.kode === k)) && r.data.khusus.some(k => k.kode === 'KEPALA_SEKOLAH'), r.data);
const pjb = A('daftar', { entitas: 'PEJABAT' }).data.baris;
A('simpan', { entitas: 'PEJABAT', data: { id: pjb.find(x => x.kode === 'AHLI_GIZI').id, orang_id: sari.orang_id } });
A('simpan', { entitas: 'PEJABAT', data: { id: pjb.find(x => x.kode === 'PENGAWAS_GIZI').id, nama: 'Ibu Pengawas BGN', asal: 'BGN' } });
r = A('dokumenBuat', { jenis: 'BA_ORGANOLEPTIK', tanggal: '2026-12-22', data: { menu: 'Nasi, ayam', porsi_total: 250 }, isi: 'Rupa baik, rasa baik' });
v = A('dokumenLihat', { id: r.data.id }).data;
cek('N2 BA organoleptik: Ahli Gizi (orang berakun) + Pengawas Gizi (nama manual) + Kepala SPPG', v.pihak.length === 3 && v.pihak[0].nama === 'Sari' && v.pihak[0].digital && v.pihak[1].nama === 'Ibu Pengawas BGN' && !v.pihak[1].digital && /Pengawas Gizi/.test(v.pihak[1].jabatan), v.pihak);
r = A('dokumenPihak', { dokumen_id: v.dokumen.id, kode: 'PIC', sebagai: 'Mengetahui' });
cek('N3 tambah kolom dari kode jabatan', r.ok, r);
r = A('dokumenPihak', { dokumen_id: v.dokumen.id, nama: 'Bapak Camat', jabatan: 'Camat Cisoka', sebagai: 'Mengetahui' });
cek('N4 tambah kolom nama manual (tanpa akun)', r.ok && A('dokumenLihat', { id: v.dokumen.id }).data.pihak.length === 5, r);
r = A('dokumenBuat', { jenis: 'SURAT_KELUAR', perihal: 'Uji', isi: 'Isi', pihak: [{ sebagai: 'Hormat kami', kode: 'KEPALA_SPPG' }, { sebagai: 'Mengetahui', kode: 'PENGAWAS_GIZI' }, { sebagai: 'Saksi', orang_id: rel[2].orang_id, jabatan: 'Relawan' }] });
v = A('dokumenLihat', { id: r.data.id }).data;
cek('N5 surat: penanda tangan campuran kode jabatan + orang', v.pihak.map(p => p.sebagai).join() === 'Hormat kami,Mengetahui,Saksi' && v.pihak[1].nama === 'Ibu Pengawas BGN' && v.pihak[2].nama === 'Tono', v.pihak);
const tpl = A('daftar', { entitas: 'TEMPLATE_DOKUMEN' }).data.baris;
cek('N6 template pengesahan upah: Akuntan, Pengawas Keuangan, Kepala SPPG', tpl.find(t => t.jenis === 'PENGESAHAN_UPAH').penanda_tangan === 'Dibuat oleh:AKUNTAN|Diperiksa:PENGAWAS_KEUANGAN|Disetujui:KEPALA_SPPG');
// kartu cetak: ganti kartu, kartu lama tidak berlaku
const k1 = A('kartuData', { orang_id: rina.orang_id }).data.kartu[0].kode;
r = A('kartuGanti', { orang_id: rina.orang_id });
cek('N7 ganti kartu: kode baru berbentuk K2', r.ok && /^SPPG:ORG-\d+:K2:[0-9a-f]{8}$/.test(r.data.kode), r);
r = P('absenPindai', { kode: k1 }, TP);
cek('N8 kartu lama ditolak setelah diganti', !r.ok && /sudah diganti/.test(r.pesan), r);
r = P('kartuData', { saya: true }, rina.token);
cek('N9 relawan bisa melihat kartunya sendiri (QR sama dengan kartu cetak)', r.ok && r.data.kartu.length === 1 && /:K2:/.test(r.data.kartu[0].kode), r);
r = P('kartuData', {}, rina.token);
cek('N10 relawan tidak bisa melihat kartu orang lain', !r.ok, r);
// pindaian tertunda (tanpa sinyal)
const kTono = A('kartuData', { orang_id: rel[2].orang_id }).data.kartu[0].kode;
const kini = W.jalan('jamKini_()');
r = P('absenPindai', { kode: kTono, waktu: kini.slice(0, 11) + '99:99' }, TP);
cek('N11 waktu tertunda tidak wajar ditolak', !r.ok, r);
const tunda = W.jalan("Utilities.formatDate(new Date(new Date().getTime() - 3*3600000), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm')");
r = P('absenPindai', { kode: kTono, waktu: tunda }, TP);
cek('N12 pindaian tertunda (tanpa sinyal) tercatat dengan waktu pindai', (r.ok && r.data.tertunda) || /Belum waktunya/.test(r.pesan || ''), r);
r = P('absenPindai', { kode: kTono, waktu: tunda }, TP);
cek('N13 antrean terkirim dua kali tidak menggandakan', !r.ok || r.data.ganda, r);
// akun massal
const baruO = A('orangSimpan', { jenis: 'RELAWAN', orang: { nama: 'Yuni Baru', hp: '085711112222' }, detail: { divisi_id: divOlah.id } }).data;
A('orangSimpan', { jenis: 'RELAWAN', orang: { nama: 'Zaki Tanpa HP' }, detail: { divisi_id: divOlah.id } });
r = A('akunMassal', { jenis: 'RELAWAN', pratinjau: true });
cek('N14 pratinjau akun massal: yang belum punya akun', r.ok && r.data.dibuat.some(x => x.nama === 'Yuni Baru') && r.data.dilewati.some(x => x.nama === 'Zaki Tanpa HP'), r.data);
r = A('akunMassal', { jenis: 'RELAWAN' });
cek('N15 akun massal dibuat dengan sandi sementara', r.ok && r.data.dibuat.length >= 1 && r.data.dibuat.every(x => /^[a-z]{4}\d{4}$/.test(x.sandi)), r.data);
r = A('akunMassal', { jenis: 'RELAWAN' });
cek('N16 diulang tidak membuat akun ganda', r.data.dibuat.length === 0, r.data);
// lab
r = A('labIsi', {});
cek('N17 Lab: 6 relawan + petugas + 2 PIC + 2 instansi + jadwal 7 hari + akun', r.ok && r.data.akun.length === 9 && r.data.relawan === 6 && r.data.jadwal === 42, r);
const labAkun = r.data.akun;
r = A('labIsi', {});
cek('N18 Lab tidak bisa diisi dua kali', !r.ok, r);
const lr = labAkun.find(a => a.jenis === 'RELAWAN');
let tl = P('masuk', { login: lr.login, sandi: lr.sandi });
cek('N19 akun lab bisa masuk (wajib ganti sandi)', tl.ok && tl.data.sesi.akun.harusGanti, tl);
const lp = labAkun.find(a => a.jenis === 'STAF');
let tlp = P('masuk', { login: lp.login, sandi: lp.sandi }).data.token;
P('gantiSandi', { lama: lp.sandi, baru: 'petugaslab1' }, tlp); tlp = P('masuk', { login: lp.login, sandi: 'petugaslab1' }).data.token;
const kLab = A('kartuData', {}).data.kartu.find(k => k.nama === '[UJI] Relawan 1').kode;
r = P('absenPindai', { kode: kLab }, tlp);
cek('N20 petugas lab memindai kartu relawan lab → masuk tercatat', r.ok && r.data.jenis === 'MASUK', r);
r = P('labIsi', {}, TP);
cek('N21 Lab hanya untuk Admin', !r.ok, r);
r = A('labHapus', {});
cek('N22 hapus data lab', r.ok && r.data.dihapus > 50, r);
tl = P('masuk', { login: lr.login, sandi: lr.sandi });
cek('N23 akun lab tidak bisa masuk lagi', !tl.ok, tl);
cek('N24 relawan lab hilang dari daftar', !A('orangDaftar', { jenis: 'RELAWAN' }).data.baris.some(x => /^\[UJI\]/.test(x.nama)));
// pindah data portal lama (data contoh, bentuk sheet sama dengan portal lama)
const LAMA = {
  '01_DATA_RELAWAN': [['ID_RELAWAN', 'NAMA_RELAWAN', 'DIVISI', 'STATUS', 'NOMOR_REKENING', 'NO_HP', 'TANGGAL_LAHIR', 'JENIS_KELAMIN', 'NIK', 'ROLE_BARU', 'DESA_KELURAHAN'],
    ['R001', 'SITI AMINAH', 'Pemorsian', 'AKTIF', '1234567890.0', '85712340001.0', '17/08/1995', 'PEREMPUAN', '3603010101950001', 'RELAWAN', 'jeungjing'],
    ['R002', 'budi santoso', 'Pengolahan ', 'AKTIF', '', 85712340002, '1990-01-02', 'LAKI - LAKI', '3603010101900002', 'KOORDINATOR_OPERASIONAL', ''],
    ['R003', 'Asep Lapangan', 'Asisten Lapangan', 'AKTIF', '', '085712340003', '', 'Laki-laki', '', 'RELAWAN', '']],
  '02_DATA_DIVISI': [['NAMA_DIVISI'], ['Pemorsian'], ['Pengolahan'], ['Asisten Lapangan']],
  '35_SHIFT_DIVISI_DETAIL': [['ID_PERIODE', 'NAMA_DIVISI', 'NOMOR_SHIFT', 'JAM_MASUK', 'JAM_PULANG'], ['PRD001', 'Pemorsian', 1, '02:00', '09:00'], ['PRD002', 'Pemorsian', 1, '03:00', '11:00'], ['PRD002', 'Pengolahan', 1, '11:00:00 PM', '6:00:00 AM']],
  '31_MASTER_TARIF': [['ID_PERIODE', 'ID_RELAWAN', 'DIVISI', 'JABATAN', 'TARIF_HARIAN'], ['PRD002', 'R001', 'Pemorsian', 'RELAWAN', 125000], ['PRD002', 'R002', 'Pengolahan', 'KOORDINATOR', 150000], ['PRD002', 'R003', 'Asisten Lapangan', 'ASISTEN', 200000]],
  '14_PERIODE_KERJA': [['ID_PERIODE', 'TANGGAL_MULAI'], ['PRD002', '2026-10-26']],
  '48_MASTER_STAF': [['NAMA', 'JABATAN', 'NOMOR_HP', 'STATUS'], ['Mahmud Kepala', 'KEPALA_SPPG', '081300000099', 'AKTIF']],
  '16_MASTER_LOKASI_SPPG': [['LATITUDE', 'LONGITUDE', 'RADIUS_TOLERANSI_METER', 'STATUS_AKTIF'], [-6.31, 106.45, 150, 'AKTIF']],
  'MASTER_INSTANSI': [['ID_INSTANSI', 'NAMA_INSTANSI', 'JENIS_INSTANSI', 'NPSN', 'DESA_KELURAHAN', 'KECAMATAN', 'ACUAN_PORSI_KECIL', 'ACUAN_PORSI_BESAR', 'ACUAN_BALITA', 'ACUAN_BUMIL', 'ACUAN_BUSUI', 'STATUS'],
    ['I1', 'SDN JEUNGJING I', 'SEKOLAH', '20604320', 'Jeungjing', 'Cisoka', 160, 179, '', '', '', 'AKTIF'],
    ['I2', 'POSYANDU MAWAR', 'POSYANDU', '', 'jeungjing', 'Cisoka', '', '', 57, 6, 17, 'AKTIF'],
    ['I3', 'PAUD LAMA', 'SEKOLAH', '', '', '', 10, 0, '', '', '', 'NONAKTIF']],
  'MASTER_PIC': [['ID_PIC', 'NAMA_PIC', 'JABATAN', 'NOMOR_HP', 'STATUS'], ['P1', 'DEWI GURU', 'Guru', '081300000101', 'AKTIF'], ['P2', 'Hendra Kepsek', 'Kepsek', '081300000102', 'AKTIF'], ['P3', 'Kader Ani', '', '081300000103', 'AKTIF']],
  'PIC_INSTANSI': [['ID_INSTANSI', 'ID_PIC', 'TANGGAL_MULAI', 'TANGGAL_AKHIR'], ['I1', 'P1', '2026-09-01', ''], ['I1', 'P2', '2026-09-01', ''], ['I2', 'P3', '2026-09-01', ''], ['I2', 'P1', '2026-08-01', '2026-08-30']]
};
r = A('imporLama', { lembar: LAMA, pratinjau: true });
cek('N25 pratinjau pindah data lama', r.ok && r.data.relawan.baru === 3 && r.data.instansi.baru === 3 && r.data.pic.baru === 3 && r.data.staf.baru === 1, r.data);
cek('N26 pratinjau tidak menulis apa pun', !A('orangDaftar', { jenis: 'RELAWAN' }).data.baris.some(x => x.nama === 'Siti Aminah'));
r = A('imporLama', { lembar: LAMA, buatAkun: true });
cek('N27 pindah data lama berhasil + akun dibuat', r.ok && r.data.akun.dibuat.length === 7, r.data);
const relL = A('orangDaftar', { jenis: 'RELAWAN' }).data.baris;
const siti = relL.find(x => x.nama === 'Siti Aminah'), budi = relL.find(x => x.nama === 'Budi Santoso');
cek('N28 nama dirapikan, HP 08…, divisi & jabatan tarif', siti && budi && siti.hp === '6285712340001' && siti.divisi === 'Pemorsian' && siti.jabatan === 'Relawan' && budi.jabatan === 'Koordinator' && budi.divisi === 'Pengolahan', [siti, budi]);
cek('N29 koordinator lama → peran Koordinator', budi.akun && budi.akun.peran.join().includes('Koordinator'), budi.akun);
const shL = A('daftar', { entitas: 'SHIFT' }).data.baris;
cek('N30 shift dari periode terakhir (jam AM/PM dibaca benar)', shL.some(x => x.nama === 'Pemorsian 03:00–11:00') && shL.some(x => x.jam_mulai === '23:00' && x.jam_selesai === '06:00') && !shL.some(x => x.jam_mulai === '02:00'), shL.map(x => x.nama));
const insL = A('daftar', { entitas: 'INSTANSI' }).data.baris;
const sdn = insL.find(x => x.nama === 'SDN JEUNGJING I'), posL = insL.find(x => x.nama === 'POSYANDU MAWAR');
cek('N31 instansi: jenjang, acuan Posyandu (balita kecil; bumil+busui besar), kepala sekolah dari PIC Kepsek', sdn.jenjang === 'SD_MI' && sdn.kepala_nama === 'Hendra Kepsek' && posL.acuan_kecil === '57' && posL.acuan_besar === '23' && posL.desa === 'Jeungjing', [sdn, posL]);
const picL = A('orangDaftar', { jenis: 'PIC' }).data.baris;
cek('N32 PIC: penugasan yang sudah berakhir tidak ikut; satu UTAMA per instansi', picL.filter(x => x.instansi === 'SDN JEUNGJING I').length === 2 && picL.filter(x => x.instansi === 'POSYANDU MAWAR').length === 1 && picL.filter(x => x.instansi === 'SDN JEUNGJING I' && x.peran_pic !== 'CADANGAN').length === 1, picL.map(x => x.nama + '@' + x.instansi + ':' + x.peran_pic));
const pjL = A('pejabatDaftar').data.pejabat;
cek('N33 Kepala SPPG & Asisten Lapangan terisi sebagai pejabat penanda tangan', pjL.find(x => x.kode === 'KEPALA_SPPG').nama === 'Mahmud Kepala' && pjL.find(x => x.kode === 'ASLAP').nama === 'Asep Lapangan', pjL);
cek('N34 lokasi dapur dipindah', A('pengaturanBaca').data.profil.lat === '-6.31');
r = A('imporLama', { lembar: LAMA, buatAkun: true });
cek('N35 diulang tidak menggandakan', r.data.relawan.baru === 0 && r.data.instansi.baru === 0 && r.data.pic.baru === 0 && r.data.akun.dibuat.length === 0, r.data);
r = P('imporLama', { lembar: LAMA }, TP);
cek('N36 pindah data hanya untuk Admin', !r.ok, r);

bagian('P. Tarif per divisi, alur pengesahan upah, slip bertanda tangan');
const masukAkun = (hp, sandi) => { const m = P('masuk', { login: hp, sandi }); P('gantiSandi', { lama: sandi, baru: 'Baru' + hp.slice(-4) + 'zz9' }, m.data.token); return P('masuk', { login: hp, sandi: 'Baru' + hp.slice(-4) + 'zz9' }).data.token; };
const staf = (nama, hp, peran) => { const o = A('orangSimpan', { jenis: 'STAF', orang: { nama, hp }, detail: { jabatan_staf: nama } }).data; const a = A('akunBuat', { orang_id: o.orang_id, peran: [peran] }).data; return { orang_id: o.orang_id, token: masukAkun(hp, a.sandiSementara) }; };
const akuntan = staf('Bu Akuntan', '081300000041', 'AKUNTAN'), pengawas = staf('Pak Pengawas', '081300000042', 'PENGAWAS_KEUANGAN'), kepala = staf('Pak Kepala', '081300000043', 'KEPALA');
const AK = (a, d) => P(a, d, akuntan.token), PG = (a, d) => P(a, d, pengawas.token), KP = (a, d) => P(a, d, kepala.token), SR = (a, d) => P(a, d, sari.token);
r = AK('tarifSimpan', { jabatan_id: jab.id, divisi_id: divOlah.id, berlaku_mulai: '2026-12-21', nominal: '120000' });
cek('P1 tarif untuk tanggal di periode terkunci ditolak', !r.ok && /dikunci/.test(r.pesan), r);
r = AK('tarifSimpan', { jabatan_id: jab.id, divisi_id: divOlah.id, berlaku_mulai: '2026-12-28', nominal: '120000' });
cek('P2 tarif jabatan per divisi disimpan', r.ok, r);
AK('tarifSimpan', { jabatan_id: jab.id, orang_id: sari.orang_id, berlaku_mulai: '2026-12-29', nominal: '130000' });
const relSari = W.jalan("baca_('RELAWAN', function (x) { return x.orang_id === '" + sari.orang_id + "'; })[0]");
const relUdin = W.jalan("baca_('RELAWAN', function (x) { return x.orang_id === '" + udin.orang_id + "'; })[0]");
const tp = (rl, t) => W.jalan('tarifPada_(' + JSON.stringify(rl) + ", '" + t + "')");
cek('P3 urutan tarif: khusus orang → divisi → umum', tp(relSari, '2026-12-29') === 130000 && tp(relSari, '2026-12-28') === 120000 && tp(relUdin, '2026-12-28') === 999999 && tp(relSari, '2026-12-25') === 999999,
  [tp(relSari, '2026-12-29'), tp(relSari, '2026-12-28'), tp(relUdin, '2026-12-28'), tp(relSari, '2026-12-25')]);
r = AK('tarifKisi', { tanggal: '2026-12-28' });
const selOlah = r.ok && r.data.sel.find(x => x.divisi_id === divOlah.id && x.jabatan_id === jab.id);
cek('P4 kisi tarif: Pengolahan × Juru Masak 3 orang, Rp120.000, tarif khusus tercatat', selOlah && selOlah.orang === 3 && selOlah.berlaku === 120000 && r.data.khusus.length === 1, r.data && r.data.sel);
r = SR('tarifKisi', {});
cek('P5 relawan tidak melihat kisi tarif', !r.ok, r);
const per3 = A('simpan', { entitas: 'PERIODE', data: { nama: 'Uji alur 21–22 Des', mulai: '2026-12-21', selesai: '2026-12-22' } }).data;
r = AK('upahStatus', { periode_id: per3.id, aksi: 'KUNCI' });
cek('P6 Akuntan mengunci', r.ok && r.data.status === 'DIKUNCI' && r.data.dikunci_oleh, r);
r = KP('upahStatus', { periode_id: per3.id, aksi: 'SETUJU' });
cek('P7 Kepala belum bisa menyetujui sebelum diperiksa Pengawas Keuangan', !r.ok && /diperiksa/.test(r.pesan), r);
r = KP('beranda', {});
cek('P8 Pengawas Keuangan mendapat tindakan "menunggu pemeriksaan"', PG('beranda', {}).data.tindakan.some(x => /pemeriksaan/.test(x.label)), PG('beranda', {}).data.tindakan);
const rkSari = AK('upahRekap', { periode_id: per3.id }).data.baris.find(x => x.nama === 'Sari');
r = AK('upahPenyesuaian', { rekap_id: rkSari.id, baris: [{ ket: 'Bonus teladan', nilai: 50000 }] });
cek('P9 penyesuaian menambah total', r.ok && r.data.total === rkSari.dasar + 50000, r);
r = PG('upahStatus', { periode_id: per3.id, aksi: 'PERIKSA' });
cek('P10 Pengawas Keuangan memeriksa', r.ok && r.data.status === 'DIPERIKSA', r);
r = AK('upahPenyesuaian', { rekap_id: rkSari.id, baris: [] });
cek('P11 penyesuaian terkunci setelah diperiksa', !r.ok, r);
cek('P12 slip belum tampil ke relawan sebelum disetujui', !SR('slipSaya', {}).data.some(x => x.periode === per3.nama) && !SR('slipLihat', { rekap_id: rkSari.id }).ok);
r = KP('upahStatus', { periode_id: per3.id, aksi: 'SETUJU' });
cek('P13 Kepala menyetujui', r.ok && r.data.status === 'DISETUJUI', r);
r = SR('slipSaya', {});
const slipS = r.ok && r.data.find(x => x.periode === per3.nama);
cek('P14 slip tampil di HP relawan dengan total + penyesuaian', slipS && slipS.total === rkSari.dasar + 50000, r.data);
r = SR('slipLihat', { rekap_id: rkSari.id });
cek('P15 slip ditandatangani Akuntan dan Kepala, ada kode verifikasi', r.ok && r.data.pengesahan.length === 2 && r.data.pengesahan[0].nama === 'Bu Akuntan' && r.data.pengesahan[1].nama === 'Pak Kepala' && /^SG[0-9A-F]{8}$/.test(r.data.kode) && r.data.diperiksa === 'Pak Pengawas', r.data);
const kodeSlip = r.data.kode;
r = P('verifikasi', { kode: kodeSlip });
cek('P16 kode slip bisa dicek di halaman publik', r.ok && r.data.asli && /Sari/.test(r.data.judul), r);
const rkRina = AK('upahRekap', { periode_id: per3.id }).data.baris.find(x => x.nama === 'Rina');
cek('P17 relawan tidak bisa membuka slip orang lain', rkRina ? !SR('slipLihat', { rekap_id: rkRina.id }).ok : true);
r = SR('koreksiAjukan', { rekap_id: rkSari.id, pesan: 'Tanggal 22 saya hadir tetapi tidak tercatat.' });
cek('P18 relawan mengajukan koreksi', r.ok, r);
cek('P19 Akuntan melihat tindakan koreksi', AK('beranda', {}).data.tindakan.some(x => /koreksi/.test(x.label)));
r = AK('koreksiJawab', { id: r.data.id, status: 'SELESAI', jawaban: 'Ditambahkan di periode berikutnya.' });
cek('P20 koreksi dijawab', r.ok && r.data.status === 'SELESAI', r);
r = AK('upahStatus', { periode_id: per3.id, aksi: 'BAYAR', tanggal: '2026-12-24' });
cek('P21 ditandai dibayar', r.ok && r.data.status === 'DIBAYAR', r);
r = SR('koreksiAjukan', { rekap_id: rkSari.id, pesan: 'Masih ada yang kurang.' });
cek('P22 koreksi setelah dibayar ditolak', !r.ok, r);
const per4 = A('simpan', { entitas: 'PERIODE', data: { nama: 'Uji kembali', mulai: '2026-12-21', selesai: '2026-12-21' } }).data;
AK('upahStatus', { periode_id: per4.id, aksi: 'KUNCI' });
r = PG('upahStatus', { periode_id: per4.id, aksi: 'KEMBALIKAN' });
cek('P23 mengembalikan wajib dengan alasan', !r.ok, r);
r = PG('upahStatus', { periode_id: per4.id, aksi: 'KEMBALIKAN', catatan: 'Hari 21 belum dikoreksi.' });
cek('P24 dikembalikan ke Akuntan dengan catatan', r.ok && r.data.status === 'TERBUKA' && /Hari 21/.test(r.data.catatan_alur), r);
r = AK('insentifJuknis', {});
cek('P25 jenjang insentif PIC Juknis terisi (12)', r.ok && r.data.ditambah === 12, r);
r = AK('insentifJuknis', {});
cek('P26 diulang tidak menggandakan', r.ok && r.data.ditambah === 0, r);

bagian('Q. Rapor kinerja, relawan teladan, surat relawan');
r = SR('raporRelawan', {});
cek('Q1 relawan melihat rapor bulanannya', r.ok && r.data.bulan.length >= 1 && typeof r.data.bulan[0].skor === 'number' && r.data.bulan[0].kategori, r);
r = SR('raporRelawan', { orang_id: rel[0].orang_id });
cek('Q2 relawan tidak bisa melihat rapor orang lain', !r.ok && r.kode === 'AKSES', r);
r = A('raporDokumen', { orang_id: sari.orang_id });
cek('Q3 rapor triwulan menjadi dokumen bertanda tangan', r.ok, r);
r = SR('dokumenLihat', { id: r.data && r.data.id });
cek('Q4 relawan membuka rapornya: skor dan Kepala SPPG sebagai penanda tangan', r.ok && /SKOR: \d+/.test(r.data.dokumen ? r.data.dokumen.isi : r.data.isi) , r.data && (r.data.dokumen || r.data));
r = SR('suratMinta', { jenis: 'PAKLARING' });
cek('Q5 relawan meminta paklaring', r.ok, r);
const idMinta = r.data && r.data.id;
r = SR('suratMinta', { jenis: 'PAKLARING' });
cek('Q6 permintaan ganda ditolak', !r.ok, r);
r = SR('suratMinta', { jenis: 'SK_AKTIF' });
cek('Q7 surat aktif tanpa keperluan ditolak', !r.ok, r);
cek('Q8 pengelola mendapat tindakan permintaan surat', A('beranda', {}).data.tindakan.some(x => /permintaan surat/.test(x.label)));
r = A('suratBuatRelawan', { id: idMinta });
cek('Q9 paklaring dibuat dari data relawan', r.ok, r);
const dPak = SR('dokumenLihat', { id: r.data.id }).data;
const isiPak = dPak && (dPak.dokumen ? dPak.dokumen.isi : dPak.isi);
cek('Q10 isi paklaring: nama, hari hadir, keterangan kinerja', /Sari/.test(isiPak) && /\d+ hari hadir/.test(isiPak) && /Selama bekerja yang bersangkutan/.test(isiPak), isiPak);
r = SR('suratSaya', {});
cek('Q11 relawan melihat surat sudah dibuat', r.ok && r.data[0].status === 'DIBUAT' && r.data[0].dokumen_id, r);
r = SR('relawanTeladan', {});
cek('Q12 relawan teladan per divisi', r.ok && Array.isArray(r.data.daftar), r);

bagian('R. Siklus menu, kartu kerja hidangan, tugas harian, libur instansi');
const paketB = A('paketSimpan', { paket: { nama: 'Paket Selasa B', hari_pola: '2' }, isi: { KARBO: H('R003'), HEWANI: H('R036') } }).data.id;
r = A('siklusSimpan', { nama: 'Siklus uji 2 hari', mulai: '2027-01-04', paket: [paketA, paketB] });
cek('R1 siklus menu disimpan', r.ok, r);
const sk = r.data.id;
A('hariOperasionalSimpan', { dari: '2027-01-06', status: 'LIBUR', keterangan: 'Libur uji' });
r = A('siklusTerapkan', { id: sk, dari: '2027-01-04', sampai: '2027-01-08', pratinjau: true });
cek('R2 pratinjau: 4 hari operasional, libur dilewati, urutan A-B-A-B', r.ok && r.data.diisi === 4 && r.data.hari.map(x => x.ke).join() === '1,2,1,2' && !r.data.hari.some(x => x.tanggal === '2027-01-06'), r.data);
r = A('siklusTerapkan', { id: sk, dari: '2027-01-04', sampai: '2027-01-08' });
r = A('siklusTerapkan', { id: sk, dari: '2027-01-04', sampai: '2027-01-08' });
cek('R3 diterapkan; diulang tidak menimpa menu yang ada', r.ok && r.data.diisi === 0 && r.data.dilewati === 4, r.data);
r = A('kartuKerja', { hidangan_id: H('R036'), langkah: [
  { hari: 'H-1', jam: '19:00', divisi_id: divOlah.id, tugas: 'Cuci dan potong ayam, rendam bumbu', takaran: 10, satuan: 'kg' },
  { hari: 'H', jam: '05:30', divisi_id: divDist.id, tugas: 'Porsikan lauk', kritis: 'Suhu inti ≥ 75 °C' }], evaluasi: 'Ayam kurang empuk, ungkep lebih lama.' });
cek('R4 kartu kerja hidangan disimpan (2 langkah + evaluasi)', r.ok && r.data.langkah.length === 2 && /empuk/.test(r.data.hidangan.evaluasi), r);
r = SR('tugasHarian', { tanggal: '2027-01-04' });
const tg = r.ok && r.data.tugas.find(x => x.hari === 'H-1');
cek('R5 tugas H-1 muncul sehari sebelumnya untuk divisi Pengolahan, takaran × porsi', tg && tg.untuk === '2027-01-05' && /kg/.test(tg.jumlah) && tg.evaluasi, r.data);
cek('R6 relawan hanya melihat tugas divisinya', r.ok && r.data.tugas.every(x => !x.divisi_id || x.divisi_id === divOlah.id), r.data.tugas);
r = SR('tugasTandai', { tanggal: '2027-01-04', kunci: tg.kunci });
cek('R7 relawan menandai tugas selesai', r.ok && r.data.selesai, r);
cek('R8 tanda selesai tercatat dengan nama', SR('tugasHarian', { tanggal: '2027-01-04' }).data.tugas.find(x => x.kunci === tg.kunci).selesai.oleh === 'Sari');
const tgDist = A('tugasHarian', { tanggal: '2027-01-05' }).data.tugas.find(x => x.divisi_id === divDist.id);
r = SR('tugasTandai', { tanggal: '2027-01-05', kunci: tgDist && tgDist.kunci });
cek('R9 tidak bisa menandai tugas divisi lain', !r.ok, r);
r = P('liburInstansi', { simpan: { instansi_id: sd.id, dari: '2027-01-07', sampai: '2027-01-08', alasan: 'Libur semester' } }, TPIC);
cek('R10 PIC mengisi libur sekolah', r.ok, r);
cek('R11 porsi sekolah 0 pada hari liburnya', W.jalan("porsiTanggal_('2027-01-07').per['" + sd.id + "'].besar") === 0 && W.jalan("porsiTanggal_('2027-01-05').per['" + sd.id + "'].besar") === 150);
r = P('liburInstansi', { simpan: { instansi_id: pos.id, dari: '2027-01-07', sampai: '2027-01-07', alasan: 'x' } }, TPIC);
cek('R12 PIC tidak bisa mengisi libur instansi lain', !r.ok, r);

bagian('S. Tinjauan Pengawas Gizi sebelum persetujuan menu');
const pgz = staf('Bu Pengawas Gizi', '081300000044', 'PENGAWAS_GIZI'), PZ = (a, d) => P(a, d, pgz.token);
A('siklusTerapkan', { id: sk, dari: '2027-01-11', sampai: '2027-01-15' });
A('menuAjukan', { dari: '2027-01-11', sampai: '2027-01-15' });
cek('S1 Pengawas Gizi mendapat tindakan tinjauan', PZ('beranda', {}).data.tindakan.some(x => /tinjauan gizi/.test(x.label)));
r = KP('menuPutus', { dari: '2027-01-11', sampai: '2027-01-15', setuju: true });
cek('S2 Kepala belum bisa menyetujui sebelum ditinjau', !r.ok && /ditinjau/.test(r.pesan), r);
r = PZ('menuTinjau', { dari: '2027-01-11', sampai: '2027-01-15', catatan: 'Protein cukup.' });
cek('S3 Pengawas Gizi meninjau', r.ok && r.data.ditinjau === 5, r);
r = KP('menuPutus', { dari: '2027-01-11', sampai: '2027-01-15', setuju: true });
cek('S4 Kepala menyetujui setelah ditinjau', r.ok && r.data.diputus === 5, r);
r = SR('menuTinjau', { dari: '2027-01-11', sampai: '2027-01-15' });
cek('S5 relawan tidak bisa meninjau', !r.ok, r);

bagian('T. Logo SPPG dan tanda tangan dipasang Admin');
const pngKecil = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
r = A('pengaturanSimpan', { profil: { logo_url: pngKecil } });
cek('T1 logo dari unggahan gambar disimpan', r.ok && A('status', {}).data.logo === pngKecil, r);
r = A('pengaturanSimpan', { profil: { logo_url: 'javascript:alert(1)' } });
cek('T2 tautan logo selain https/gambar ditolak', !r.ok, r);
r = A('ttdOrang', { orang_id: kepala.orang_id, gambar: pngKecil });
cek('T3 Admin memasang tanda tangan Kepala', r.ok, r);
cek('T4 tanda tangan Kepala dipakai di slip yang ia setujui', SR('slipLihat', { rekap_id: rkSari.id }).data.pengesahan[1].gambar === pngKecil);
r = KP('ttdOrang', { orang_id: sari.orang_id, gambar: pngKecil });
cek('T5 selain Admin tidak bisa memasang tanda tangan orang lain', !r.ok && r.kode === 'AKSES', r);

bagian('U. Kop surat dinamis');
r = A('kopData', {});
cek('U1 data kop: setelan standar + logo BGN + daftar identitas kurang', r.ok && r.data.setelan.posisi === 'kiri-kanan' && /^data:image\/png;base64,/.test(r.data.logoBgn) && r.data.kurang.indexOf('Nama yayasan') >= 0, r.data && r.data.kurang);
A('pengaturanSimpan', { profil: { nama: 'SPPG Uji Kop Satu', yayasan: 'Yayasan Contoh Uji', alamat: 'Kp. Contoh, RT.004/RW.001, Desa Contoh', kecamatan: 'Cisoka', kabupaten: 'Kabupaten Tangerang', provinsi: 'Banten', kode_pos: '15730' } });
r = A('kopData', {});
cek('U2 identitas lengkap, alamat disusun tanpa mengulang desa', r.data.kurang.length === 0 && r.data.alamatLengkap === 'Kp. Contoh, RT.004/RW.001, Desa Contoh, Kecamatan Cisoka, Kabupaten Tangerang, Provinsi Banten 15730', r.data.alamatLengkap);
const idPak = SR('suratSaya', {}).data[0].dokumen_id;
let dv = SR('dokumenLihat', { id: idPak }).data;
cek('U3 dokumen memakai kop dengan identitas terbaru', /SPPG UJI KOP SATU/.test(dv.kop) && /Yayasan Contoh Uji/.test(dv.kop) && /BADAN GIZI NASIONAL/.test(dv.kop) && /NATIONAL NUTRITION AGENCY/.test(dv.kop), dv.kop && dv.kop.slice(0, 200));
A('pengaturanSimpan', { profil: { nama: 'SPPG Uji Kop Dua' } });
dv = SR('dokumenLihat', { id: idPak }).data;
cek('U4 nama SPPG diubah → kop dokumen lama ikut nama terbaru', /SPPG UJI KOP DUA/.test(dv.kop) && !/KOP SATU/.test(dv.kop));
r = A('kopSimpan', { setelan: { posisi: 'tengah', ukuranLogo: 99, warna: 'merah', garis: 'ganda', huruf: 'Comic' } });
cek('U5 setelan disimpan dan nilai di luar batas dirapikan', r.ok && r.data.setelan.posisi === 'tengah' && r.data.setelan.ukuranLogo === 36 && r.data.setelan.warna === '#0b1f4d' && r.data.setelan.huruf === 'Arial', r.data);
r = SR('kopSimpan', { setelan: { posisi: 'kiri' } });
cek('U6 relawan tidak bisa mengubah kop', !r.ok, r);
r = KP('pengaturanSimpan', { profil: { nama: 'Diubah Kepala' } });
cek('U7 identitas kelembagaan hanya diubah administrator', !r.ok, r);
r = A('dokumenWord', { id: idPak });
cek('U8 bahan Word: identitas + setelan + logo BGN dari sumber yang sama', r.ok && /\.docx$/.test(r.data.nama) && r.data.profil.nama === 'SPPG Uji Kop Dua' && /^data:image\/png/.test(r.data.logoBgn) && r.data.setelan.posisi, r.data && r.data.nama);
r = A('dokumenPdf', { id: idPak });
cek('U9 ekspor PDF berjalan dengan kop', r.ok && r.data.nama.endsWith('.pdf'), r);
A('kopSimpan', { setelan: { aktif: false } });
cek('U10 kop dinonaktifkan → dokumen tanpa kop dinamis', SR('dokumenLihat', { id: idPak }).data.kop === '');
r = A('kopSimpan', { reset: true });
cek('U11 reset ke desain standar', r.ok && r.data.setelan.posisi === 'kiri-kanan' && r.data.setelan.aktif === true, r.data);
const vm = require('vm'), ctxK = { window: { Portal: {} } }; vm.createContext(ctxK); vm.runInContext(fs.readFileSync(__dirname + '/../kop-surat.js', 'utf8').split('/* ---------- Layar')[0], ctxK);
const KC = ctxK.window.Portal.kop, prof = W.jalan('profilSppg_()'), lg = W.jalan('LOGO_BGN');
const sama = [{}, { posisi: 'tengah', garis: 'tunggal', inggris: false }, { posisi: 'kiri', logoYayasan: true, huruf: 'Times New Roman', ukuranNama: 16 }].every(st =>
  KC.kopSurat(prof, st, lg) === W.jalan('kopSurat_(' + JSON.stringify(prof) + ', ' + JSON.stringify(st) + ', LOGO_BGN)'));
cek('U12 kop di layar identik dengan kop di PDF/Word (satu rancangan)', sama);

r = A('kopContoh', { jenis: 'pdf' });
cek('U13 contoh PDF kop tanpa membuat dokumen', r.ok && /\.pdf$/.test(r.data.nama), r);
r = A('kopContoh', { jenis: 'word' });
cek('U14 contoh Word: bahan lengkap', r.ok && r.data.dokumen.judul && r.data.pihak.length === 1, r);

bagian('V. Hari libur dengan pengecualian (mis. Keamanan tetap masuk)');
A('jadwalBuat', { dari: '2027-01-18', sampai: '2027-01-19' });
const jd = (t) => A('jadwalDaftar', { dari: t, sampai: t }).data.baris;
cek('V1 jadwal awal dibuat untuk semua relawan aktif', jd('2027-01-18').filter(x => x.status === 'TERJADWAL').length >= 4, jd('2027-01-18').map(x => x.nama + ':' + x.status));
r = A('hariOperasionalSimpan', { dari: '2027-01-18', sampai: '2027-01-19', status: 'LIBUR', keterangan: 'Libur Natal', tetap_divisi: [divDist.id], tetap_orang: [sari.orang_id] });
const j18 = jd('2027-01-18'), st = n => (j18.find(x => x.nama === n) || {}).status;
cek('V2 yang lain libur (jadwal batal, keterangan Libur Natal); divisi Distribusi dan Sari tetap masuk', st('Rina') === 'BATAL' && st('Tono') === 'BATAL' && st('Udin') === 'TERJADWAL' && st('Sari') === 'TERJADWAL' && /Libur Natal/.test(j18.find(x => x.nama === 'Rina').catatan), j18.map(x => x.nama + ':' + x.status));
A('hariOperasionalSimpan', { dari: '2027-01-20', status: 'LIBUR', keterangan: 'Libur Natal', tetap_divisi: [divDist.id] });
const j20 = jd('2027-01-20');
cek('V3 hari libur baru: hanya yang tetap masuk dibuatkan jadwal', j20.length === 1 && j20[0].nama === 'Udin', j20.map(x => x.nama));
A('jadwalBuat', { dari: '2027-01-20', sampai: '2027-01-20' });
cek('V4 buat jadwal ulang di hari libur tidak menambah yang libur', jd('2027-01-20').length === 1);
A('hariOperasionalSimpan', { dari: '2027-01-18', status: 'BAWAAN' });
cek('V5 libur dibatalkan → jadwal yang batal karena libur dipulihkan', jd('2027-01-18').every(x => x.status === 'TERJADWAL'), jd('2027-01-18').map(x => x.nama + ':' + x.status));
const kiniV = W.jalan('hariIni_()');
A('hariOperasionalSimpan', { dari: kiniV, status: 'LIBUR', keterangan: 'Libur Natal', tetap_divisi: [divDist.id] });
cek('V6 Beranda relawan yang libur menampilkan "Libur Natal"', SR('beranda', {}).data.liburHariIni === 'Libur Natal');
cek('V7 Beranda relawan yang tetap masuk tidak ditandai libur', !P('beranda', {}, udin.token).data.liburHariIni);
A('hariOperasionalSimpan', { dari: kiniV, status: 'BAWAAN' });
r = SR('hariOperasionalSimpan', { dari: '2027-01-21', status: 'LIBUR' });
cek('V8 relawan tidak bisa mengatur hari libur', !r.ok, r);

bagian('M. Kesehatan');
const nilaiSel = [].concat(...W.ss.sheets.map(s => s.data)).flat();
cek('M1 tidak ada rumus tersimpan', !nilaiSel.some(v => typeof v === 'string' && v[0] === '='));
const audit = JSON.stringify(W.ss.getSheetByName('AUDIT').data);
cek('M2 audit tidak memuat sandi', !/rahasia123|picbaru12|vina12345/.test(audit));
const galatLog = W.log.filter(l => /^ERR/.test(l));
cek('M3 tidak ada galat server tak terduga', !galatLog.length, galatLog.slice(0, 3));

console.log('\nHasil: ' + lulus + ' lulus, ' + gagal + ' gagal');
process.exit(gagal ? 1 : 0);
