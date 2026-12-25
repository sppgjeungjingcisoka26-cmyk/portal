/* Tangkapan layar tampilan tiap peran (HP 390 px) dengan data contoh. node uji/tampilan-peran.js */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { mulaiServer } = require('./server-uji');
const PORT = 8781, URL = 'http://localhost:' + PORT + '/';
const WAKTU = '2027-01-06T01:30:00Z'; // Rabu 6 Jan 2027, 08.30 WIB
const KELUAR = path.join(__dirname, 'ss', 'peran');
fs.mkdirSync(KELUAR, { recursive: true });

(async () => {
  const { srv, W } = await mulaiServer(PORT, { waktu: WAKTU });
  const P = W.panggil;
  const ok = (r, n) => { if (!r.ok) throw new Error(n + ': ' + JSON.stringify(r)); return r.data; };
  const kode = W.jalan('kodePenyiapan()');
  ok(P('siapkan', { kode, profil: { nama: 'SPPG Contoh Jeungjing' }, admin: { nama: 'Admin Contoh', hp: '081200000001', sandi: 'rahasia123' },
    divisi: ['Persiapan', 'Pengolahan', 'Pemorsian', 'Keamanan'], shift: [{ nama: 'Pagi', jam_mulai: '07:00', jam_selesai: '15:00' }] }), 'siapkan');
  const TA = ok(P('masuk', { login: '081200000001', sandi: 'rahasia123' }), 'masuk').token;
  const A = (a, d) => ok(P(a, d, TA), a);
  A('pengaturanSimpan', { profil: { lat: '-6.2', lng: '106.5', radius_m: '100', alamat: 'Kp. Kecok', desa: 'Jeungjing', kecamatan: 'Cisoka', kabupaten: 'Kabupaten Tangerang', provinsi: 'Banten', yayasan: 'Yayasan Contoh' } });
  const div = A('daftar', { entitas: 'DIVISI' }).baris, sh = A('daftar', { entitas: 'SHIFT' }).baris[0];
  div.forEach(d => A('simpan', { entitas: 'DIVISI', data: { id: d.id, shift_id: sh.id, kuota_libur: '1' } }));
  const jab = A('simpan', { entitas: 'JABATAN', data: { nama: 'Anggota' } });
  A('simpan', { entitas: 'TARIF', data: { jabatan_id: jab.id, berlaku_mulai: '2026-12-01', nominal: '125000' } });
  const sd = A('simpan', { entitas: 'INSTANSI', data: { jenis: 'SATDIK', jenjang: 'SD_MI', nama: 'SDN Jeungjing 1', acuan_kecil: '180', acuan_besar: '120', jam_terima: '09:30', status: 'AKTIF' } });
  A('simpan', { entitas: 'INSTANSI', data: { jenis: 'POSYANDU', jenjang: 'POSYANDU', nama: 'Posyandu Melati', acuan_kecil: '0', acuan_besar: '75', status: 'AKTIF' } });
  const akun = (jenis, nama, hp, detail, peran) => {
    const o = A('orangSimpan', { jenis, orang: { nama, hp }, detail });
    const ak = A('akunBuat', { orang_id: o.orang_id, peran });
    const t = ok(P('masuk', { login: hp, sandi: ak.sandiSementara }), 'm').token;
    ok(P('gantiSandi', { lama: ak.sandiSementara, baru: 'sandi' + hp.slice(-4) + 'ab' }, t), 'g');
    return { hp, sandi: 'sandi' + hp.slice(-4) + 'ab', orang_id: o.orang_id };
  };
  const rel = akun('RELAWAN', 'Rina Lestari', '085700000011', { divisi_id: div[1].id, jabatan_id: jab.id });
  akun('RELAWAN', 'Sari Wulandari', '085700000012', { divisi_id: div[1].id, jabatan_id: jab.id });
  akun('RELAWAN', 'Dedi Kurnia', '085700000013', { divisi_id: div[1].id, jabatan_id: jab.id });
  const koor = akun('RELAWAN', 'Budi Santoso', '085700000014', { divisi_id: div[1].id, jabatan_id: jab.id }, ['RELAWAN', 'KOORDINATOR']);
  const pic = akun('PIC', 'Ibu Wati (PIC)', '085700000021', { instansi_id: sd.id, peran_pic: 'UTAMA' });
  const staf = akun('STAF', 'Annisa Akuntan', '085700000031', { jabatan_staf: 'Akuntan' }, ['AKUNTAN']);
  const pm = A('simpan', { entitas: 'PEMASOK', data: { nama: 'CV Sayur Segar', hp: '085700000041', bahan_utama: 'Sayur, buah', status: 'AKTIF' } });
  const akP = A('pemasokAkun', { pemasok_id: pm.id, nama: 'Dedi Supriadi', hp: '085700000041' });
  const tP = ok(P('masuk', { login: '085700000041', sandi: akP.sandiSementara }), 'mp').token;
  ok(P('gantiSandi', { lama: akP.sandiSementara, baru: 'pemasok123' }, tP), 'gp');

  // Menu Jeungjing + siklus minggu ini, disetujui
  const jj = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'menu-jj-2026.json'), 'utf8'));
  jj.menu = jj.menu.filter(m => m.tanggal >= '2026-11-23'); // cukup sebagian untuk siklus
  A('imporMenuAwal', { data: jj });
  const pk = A('kalenderMenu', { dari: '2026-11-23', sampai: '2026-12-31' }).hari.filter(x => x.menu).map(x => x.menu.paket_id);
  const sk = A('siklusSimpan', { nama: 'Siklus contoh', mulai: '2027-01-04', paket: pk });
  A('siklusTerapkan', { id: sk.id, dari: '2027-01-04', sampai: '2027-01-15' });
  A('menuAjukan', { dari: '2027-01-04', sampai: '2027-01-15' }); A('menuPutus', { dari: '2027-01-04', sampai: '2027-01-15', setuju: true });
  // Jadwal minggu ini + absen sebagian
  A('jadwalBuat', { dari: '2027-01-04', sampai: '2027-01-15' });
  const per = A('simpan', { entitas: 'PERIODE', data: { nama: 'Periode Januari 2027', mulai: '2027-01-01', selesai: '2027-01-31', status: 'TERBUKA' } });

  const b = await chromium.launch();
  async function masuk(hp, sandi) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ['camera'] });
    const pg = await ctx.newPage();
    await pg.clock.setFixedTime(new Date(WAKTU));
    await pg.goto(URL + '#/masuk'); await pg.waitForSelector('#f_login');
    await pg.fill('#f_login', hp); await pg.fill('#f_sandi', sandi); await pg.click('#masuk');
    await pg.waitForSelector('main h1, main .kartu', { timeout: 15000 });
    await pg.waitForTimeout(1200);
    return pg;
  }
  async function foto(pg, hash, nama, tunggu) {
    if (hash) { await pg.goto(URL + hash); await pg.waitForTimeout(tunggu || 1800); }
    await pg.screenshot({ path: path.join(KELUAR, nama + '.png'), fullPage: false });
    console.log('  foto ' + nama);
  }
  const PERAN = [
    ['1-pic', pic, [['', 'beranda'], ['#/penerima', 'penerima'], ['#/menu', 'menu']]],
    ['2-koordinator', koor, [['', 'beranda'], ['#/kehadiran/papan', 'papan-divisi'], ['#/jadwal', 'jadwal-divisi']]],
    ['3-relawan', rel, [['', 'beranda'], ['#/kehadiran', 'kartu-absen'], ['#/upah', 'upah-saya']]],
    ['4-staf-akuntan', staf, [['', 'beranda'], ['#/upah/rekap', 'rekap-upah'], ['#/kehadiran/rekap', 'rekap-kehadiran']]],
    ['5-pemasok', { hp: '085700000041', sandi: 'pemasok123' }, [['', 'beranda'], ['#/gudang/pesanan', 'pesanan'], ['#/gudang/nota', 'nota']]]
  ];
  for (const [nm, o, hal] of PERAN) {
    console.log(nm);
    const pg = await masuk(o.hp, o.sandi);
    for (const [h, n] of hal) await foto(pg, h, nm + '-' + n, h === '#/gudang/pesanan' ? 3500 : 2000);
    await pg.context().close();
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
