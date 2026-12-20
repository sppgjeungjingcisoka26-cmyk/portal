/* Uji layar ujung ke ujung (Chromium). node uji-layar.js */
'use strict';
const { chromium } = require('playwright');
const { mulaiServer } = require('./server-uji');
const PORT = 8771, URL = 'http://localhost:' + PORT + '/';
let lulus = 0, gagal = 0;
function cek(n, k, info) { if (k) { lulus++; console.log('  lulus  ' + n); } else { gagal++; console.log('  GAGAL  ' + n + (info ? '  → ' + String(info).slice(0, 200) : '')); } }

async function lebarBerlebih(pg) {
  return pg.evaluate(() => {
    const w = innerWidth;
    return [...document.querySelectorAll('body *')].filter(e => {
      if (e.closest('.gulir,.tab,.selubung')) return false;
      const r = e.getBoundingClientRect(); return r.width && r.right > w + 1;
    }).slice(0, 5).map(e => e.tagName + '.' + e.className);
  });
}

(async () => {
  const { srv, W } = await mulaiServer(PORT);
  const b = await chromium.launch();
  const galatJs = [];
  const hp = await b.newPage({ viewport: { width: 360, height: 760 }, isMobile: true, hasTouch: true });
  hp.on('pageerror', e => galatJs.push('hp: ' + e.message));

  console.log('A. Penyiapan Awal (HP 360 px)');
  await hp.goto(URL);
  await hp.waitForSelector('text=Penyiapan Awal');
  cek('A1 portal baru membuka Penyiapan Awal', true);
  await hp.screenshot({ path: __dirname + '/ss/01-penyiapan-hp.png' });
  const kode = W.jalan('kodePenyiapan()');
  cek('A2 penyiapan cukup satu layar (tanpa alamat/ID SPPG)', !(await hp.isVisible('#f_kabupaten')) && !(await hp.isVisible('#lanjut')));
  await hp.fill('#f_kode', kode);
  await hp.fill('#f_nama', 'SPPG Sukamaju');
  await hp.fill('#f_a_nama', 'Rudi Admin');
  await hp.fill('#f_a_hp', '081211110000');
  await hp.fill('#f_a_sandi', 'kuat12345');
  await hp.fill('#f_a_sandi2', 'kuat12346');
  await hp.click('#ok');
  cek('A3 sandi berbeda ditolak di layar', await hp.isVisible('text=Kedua kata sandi tidak sama'));
  await hp.fill('#f_a_sandi', 'kuat12345'); await hp.fill('#f_a_sandi2', 'kuat12345');
  await hp.screenshot({ path: __dirname + '/ss/02-penyiapan-isi-hp.png' });
  await hp.click('#ok');
  await hp.waitForSelector('text=Masuk untuk melanjutkan');
  cek('A4 selesai penyiapan → layar masuk bernama SPPG', await hp.isVisible('h1:has-text("SPPG Sukamaju")'));
  cek('A5 HP admin terisi otomatis', (await hp.inputValue('#f_login')) === '081211110000');
  await hp.screenshot({ path: __dirname + '/ss/03-masuk-hp.png' });

  console.log('B. Masuk dan Beranda Admin');
  await hp.fill('#f_sandi', 'salahsalah1'); await hp.click('#masuk');
  await hp.waitForSelector('.pesan.galat');
  cek('B1 sandi salah: pesan jelas', await hp.isVisible('text=Nomor HP/NIK atau kata sandi salah'));
  await hp.fill('#f_sandi', 'kuat12345'); await hp.click('#masuk');
  await hp.waitForSelector('text=Penyiapan portal');
  cek('B2 Beranda admin dengan daftar penyiapan', true);
  cek('B3 bilah bawah tampil di HP', await hp.isVisible('nav.bawah'));
  cek('B4 tidak ada elemen melebar 360px (Beranda)', !(await lebarBerlebih(hp)).length, await lebarBerlebih(hp));
  await hp.screenshot({ path: __dirname + '/ss/04-beranda-hp.png', fullPage: true });

  console.log('C. Pengaturan dari layar');
  await hp.goto(URL + '#/pengaturan/jabatan');
  await hp.waitForSelector('text=Belum ada jabatan');
  await hp.click('#gt');
  await hp.fill('#k_nama', 'Juru Masak');
  await hp.selectOption('#k_divisi_id', { label: 'Pengolahan' });
  await hp.click('.kk >> text=Simpan');
  await hp.waitForSelector('.item:has-text("Juru Masak")');
  cek('C1 jabatan ditambah dari layar', await hp.isVisible('.item:has-text("Pengolahan")'));
  await hp.goto(URL + '#/pengaturan/divisi');
  await hp.waitForSelector('.item:has-text("Kebersihan")');
  await hp.click('#gt'); await hp.fill('#k_nama', 'kebersihan'); await hp.click('.kk >> text=Simpan');
  await hp.waitForSelector('.toast.galat');
  cek('C2 divisi ganda: pesan galat', (await hp.textContent('.toast')).indexOf('sama') >= 0);
  await hp.click('[data-tutup]');
  await hp.goto(URL + '#/pengaturan/profil');
  await hp.waitForSelector('#p_nama');
  await hp.fill('#p_alamat', 'Jl. Contoh No. 1');
  await hp.fill('#p_warna', '#0f766e');
  await hp.click('#ps');
  await hp.waitForSelector('text=Pengaturan tersimpan');
  const warna = await hp.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--utama').trim());
  cek('C3 warna utama berubah dari Pengaturan', warna === '#0f766e', warna);
  await hp.goto(URL + '#/pengaturan/peran');
  await hp.waitForSelector('.item:has-text("Koordinator")');
  await hp.click('.item:has-text("Koordinator")');
  cek('C4 matriks hak akses per peran', (await hp.locator('table.mx tbody tr').count()) === 12);
  await hp.screenshot({ path: __dirname + '/ss/05-hak-hp.png' });
  await hp.click('[data-tutup]');
  await hp.goto(URL + '#/pengaturan/isian');
  await hp.waitForSelector('table.mx');
  cek('C5 aturan isian data diri tampil', (await hp.locator('table.mx tbody tr').count()) >= 20);
  cek('C6 tidak ada elemen melebar (Pengaturan)', !(await lebarBerlebih(hp)).length, await lebarBerlebih(hp));

  console.log('D. Relawan dan akun');
  await hp.goto(URL + '#/orang/relawan');
  await hp.waitForSelector('#ot');
  await hp.click('#ot');
  await hp.fill('#o_nama', 'Siti Relawan');
  await hp.fill('#o_hp', '085811112222');
  await hp.selectOption('#d_divisi_id', { label: 'Pengolahan' });
  await hp.selectOption('#d_jabatan_id', { label: 'Juru Masak' });
  await hp.screenshot({ path: __dirname + '/ss/06-tambah-relawan-hp.png' });
  await hp.click('.kk >> text=Simpan');
  await hp.waitForSelector('.sandi-tampil');
  const sandi = (await hp.textContent('.sandi-tampil')).trim();
  cek('D1 akun langsung dibuat, sandi sementara tampil sekali', /^[a-z]{4}\d{4}$/.test(sandi), sandi);
  await hp.click('.kk >> text=Selesai');
  await hp.waitForSelector('.item:has-text("Siti Relawan")');
  cek('D2 relawan tampil dengan divisi & jabatan', await hp.isVisible('.item:has-text("Pengolahan · Juru Masak")'));
  cek('D3 lencana kelengkapan data', await hp.isVisible('.item:has-text("Siti Relawan") .lencana.kuning'));
  await hp.screenshot({ path: __dirname + '/ss/07-relawan-hp.png' });

  console.log('E. Relawan masuk pertama kali');
  const rel = await b.newPage({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  rel.on('pageerror', e => galatJs.push('rel: ' + e.message));
  await rel.goto(URL);
  await rel.waitForSelector('#f_login');
  await rel.fill('#f_login', '085811112222'); await rel.fill('#f_sandi', sandi); await rel.click('#masuk');
  await rel.waitForSelector('text=Buat kata sandi Anda');
  cek('E1 wajib ganti sandi sementara', true);
  await rel.fill('#f_lama', sandi); await rel.fill('#f_baru', 'sitibaru12'); await rel.fill('#f_baru2', 'sitibaru12'); await rel.click('#ok');
  await rel.waitForSelector('text=Lengkapi data diri Anda');
  cek('E2 Beranda relawan mengingatkan kelengkapan data', true);
  const menuRel = await rel.locator('nav.bawah a, nav.bawah button').allTextContents();
  cek('E3 relawan tidak melihat Pengaturan/Orang', !menuRel.join(' ').match(/Pengaturan|Orang/), menuRel.join(','));
  await rel.goto(URL + '#/pengaturan/profil');
  await rel.waitForTimeout(300);
  cek('E4 alamat Pengaturan dialihkan ke Beranda', /#\/beranda/.test(rel.url()), rel.url());
  await rel.screenshot({ path: __dirname + '/ss/08-beranda-relawan.png', fullPage: true });

  console.log('F. Profil Saya');
  await rel.goto(URL + '#/saya');
  await rel.waitForSelector('#s_simpan');
  cek('F1 NIK bertanda lewat persetujuan', await rel.isVisible('label:has-text("NIK") .kunci-ikon:has-text("lewat persetujuan")'));
  await rel.fill('#s_panggilan', 'Siti');
  await rel.fill('#s_nik', '3603020202020002');
  cek('F2 kolom alasan muncul saat kolom terkunci diubah', await rel.isVisible('#s_alasan'));
  await rel.fill('#s_alasan', 'NIK belum diisi');
  await rel.click('#s_simpan');
  await rel.waitForSelector('text=menunggu persetujuan');
  cek('F3 simpan: langsung + ajuan', true);
  await rel.waitForSelector('#s_simpan');
  cek('F4 ajuan tampil menunggu', await rel.isVisible('label:has-text("NIK") .kunci-ikon:has-text("menunggu")'));
  cek('F5 tidak ada elemen melebar 390px (Profil)', !(await lebarBerlebih(rel)).length, await lebarBerlebih(rel));
  await rel.screenshot({ path: __dirname + '/ss/09-profil-hp.png', fullPage: true });

  console.log('G. Admin memutuskan ajuan (komputer 1280 px)');
  const pc = await b.newPage({ viewport: { width: 1280, height: 820 } });
  pc.on('pageerror', e => galatJs.push('pc: ' + e.message));
  await pc.goto(URL);
  await pc.fill('#f_login', '081211110000'); await pc.fill('#f_sandi', 'kuat12345'); await pc.click('#masuk');
  await pc.waitForSelector('text=Perlu tindakan: ajuan perubahan data');
  cek('G1 Beranda admin: kartu Perlu tindakan', true);
  cek('G2 menu samping tampil di komputer', await pc.isVisible('nav.samping') && !(await pc.isVisible('nav.bawah')));
  await pc.screenshot({ path: __dirname + '/ss/10-beranda-komputer.png' });
  await pc.click('text=Perlu tindakan: ajuan perubahan data');
  await pc.waitForSelector('[data-s]');
  await pc.click('[data-s]');
  await pc.waitForSelector('text=Tidak ada ajuan');
  cek('G3 ajuan disetujui', true);
  await pc.goto(URL + '#/orang/relawan');
  await pc.waitForSelector('.item:has-text("Siti Relawan")');
  await pc.click('.item:has-text("Siti Relawan")');
  await pc.waitForSelector('text=Atur peran');
  await pc.click('.kk >> text=Atur peran');
  await pc.check('input[value="KOORDINATOR"]');
  await pc.click('.kk >> text=Simpan');
  await pc.waitForSelector('text=Peran disimpan');
  cek('G4 peran Koordinator ditambahkan dari layar', true);
  await pc.screenshot({ path: __dirname + '/ss/11-relawan-komputer.png' });

  console.log('H. Akhir');
  cek('H1 tidak ada galat JavaScript', !galatJs.length, galatJs.join(' | '));
  await b.close(); srv.close();
  console.log('\nHasil: ' + lulus + ' lulus, ' + gagal + ' gagal');
  process.exit(gagal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
