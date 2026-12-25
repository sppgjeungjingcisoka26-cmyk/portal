/* Audit tampilan: semua halaman publik & aplikasi di beberapa lebar layar — elemen melebar dan teks bertumpuk. node audit-tampilan.js [simpan-gambar] */
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { mulaiServer } = require('./server-uji');
const PORT = 8779, URL = 'http://localhost:' + PORT + '/';
const WAKTU = '2026-12-21T01:00:00Z';
const SIMPAN = process.argv[2] === 'gambar';
const dir = path.join(__dirname, 'ss', 'audit'); if (SIMPAN) fs.mkdirSync(dir, { recursive: true });

async function periksa(pg) {
  return pg.evaluate(() => {
    const tampak = e => { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const lebar = [...document.querySelectorAll('body *')].filter(e => {
      if (e.closest('.gulir,.tab,.selubung,.kamera,.chip-gulir,.publik-atas nav,.kp-ringkas')) return false;
      const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && tampak(e);
    }).slice(0, 6).map(e => e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0] + ' →' + Math.round(e.getBoundingClientRect().right));
    // elemen pemilik teks langsung
    const teks = [...document.querySelectorAll('body *')].filter(e => {
      if (!tampak(e) || e.closest('.selubung,svg,canvas,.kerangka')) return false;
      if (e.closest('details:not([open])') && !e.closest('summary')) return false;
      for (let x = e; x && x !== document.body; x = x.parentElement) { const p = getComputedStyle(x).position; if (p === 'fixed' || p === 'sticky') return false; }
      return [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
    }).map(e => {
      const rg = document.createRange(); let r = null;
      [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).forEach(n => { rg.selectNodeContents(n); const b = rg.getBoundingClientRect(); if (!b.width) return; r = r ? { l: Math.min(r.l, b.left), t: Math.min(r.t, b.top), r: Math.max(r.r, b.right), b: Math.max(r.b, b.bottom) } : { l: b.left, t: b.top, r: b.right, b: b.bottom }; });
      return { e, r };
    }).filter(x => x.r);
    const tumpuk = [];
    for (let i = 0; i < teks.length; i++) for (let j = i + 1; j < teks.length; j++) {
      const a = teks[i], b = teks[j];
      if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
      const x = Math.min(a.r.r, b.r.r) - Math.max(a.r.l, b.r.l), y = Math.min(a.r.b, b.r.b) - Math.max(a.r.t, b.r.t);
      if (x > 3 && y > 3) tumpuk.push(a.e.textContent.trim().slice(0, 30) + ' ⟷ ' + b.e.textContent.trim().slice(0, 30));
      if (tumpuk.length > 6) break;
    }
    return { lebar, tumpuk };
  });
}

(async () => {
  const { srv, W } = await mulaiServer(PORT, { waktu: WAKTU });
  const P = W.panggil, ok = (r, n) => { if (!r.ok) throw new Error(n + ': ' + JSON.stringify(r)); return r.data; };
  const kode = W.jalan('kodePenyiapan()');
  ok(P('siapkan', { kode, profil: { nama: 'SPPG Tangerang Cisoka Jeungjing' }, admin: { nama: 'Fatur Rizky Fahriansyah', hp: '081200000001', sandi: 'rahasia123' },
    divisi: ['Pengolahan', 'Distribusi'], shift: [{ nama: 'Pagi', jam_mulai: '07:00', jam_selesai: '15:00' }] }), 'siapkan');
  const TA = ok(P('masuk', { login: '081200000001', sandi: 'rahasia123' }), 'masuk').token;
  const A = (a, d) => ok(P(a, d, TA), a);
  A('pengaturanSimpan', { profil: { alamat: 'Kp. Kecok, RT.004/RW.001', desa: 'Jeungjing', kecamatan: 'Cisoka', kabupaten: 'Kabupaten Tangerang', provinsi: 'Banten', telepon: '081234567890', yayasan: 'Yayasan Aria Wangsakara School' } });
  const div = A('daftar', { entitas: 'DIVISI' }).baris, sh = A('daftar', { entitas: 'SHIFT' }).baris[0];
  A('simpan', { entitas: 'DIVISI', data: { id: div[0].id, shift_id: sh.id } });
  const jab = A('simpan', { entitas: 'JABATAN', data: { nama: 'Juru Masak' } });
  ['Rina Marlina Sari Dewi Kusumawati', 'Sari', 'Tono Prasetyo'].forEach((n, i) => A('orangSimpan', { jenis: 'RELAWAN', orang: { nama: n, hp: '08570000001' + i }, detail: { divisi_id: div[0].id, jabatan_id: jab.id } }));
  A('jadwalBuat', { dari: '2026-12-21', sampai: '2026-12-27' });
  A('alatAbsen', { aksi: 'simpan', nama: 'Alat pos keamanan', lokasi: 'Pos depan' });

  const b = await chromium.launch();
  const LEBAR = [[360, 740, 1], [390, 844, 1], [768, 1024, 1], [1280, 860, 0]];
  const PUBLIK = ['#/info', '#/adu', '#/cek', '#/bantuan', '#/syarat', '#/privasi'];
  const APP = ['#/beranda', '#/kehadiran/kartu', '#/kehadiran/papan', '#/kehadiran/rekap', '#/jadwal/minggu', '#/orang', '#/menu', '#/upah', '#/penerima', '#/dokumen', '#/informasi', '#/gudang',
    '#/pengaturan/profil', '#/pengaturan/kartu', '#/pengaturan/alat', '#/pengaturan/tampilan', '#/pengaturan/sistem', '#/pengaturan/database', '#/saya'];
  let masalah = 0;
  for (const [w, h, hp] of LEBAR) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: !!hp, hasTouch: !!hp, timezoneId: 'Asia/Jakarta' });
    const pg = await ctx.newPage();
    await pg.clock.setFixedTime(new Date(WAKTU));
    pg.on('pageerror', e => console.log('  GALAT JS ' + w + ' ' + pg.url() + ': ' + e.message));
    const lapor = async (nama) => {
      await pg.waitForTimeout(700);
      const r = await periksa(pg);
      if (r.lebar.length || r.tumpuk.length) { masalah++; console.log('  ' + w + 'px ' + nama + (r.lebar.length ? '\n     melebar: ' + r.lebar.join(' | ') : '') + (r.tumpuk.length ? '\n     tumpuk: ' + r.tumpuk.join(' | ') : '')); }
      if (SIMPAN) await pg.screenshot({ path: path.join(dir, w + '-' + nama.replace(/[#/]+/g, '_') + '.png'), fullPage: true });
    };
    for (const u of PUBLIK) { await pg.goto(URL + u); await pg.waitForSelector('.publik-isi'); await pg.waitForTimeout(400); await lapor(u); }
    await pg.goto(URL + '#/masuk'); await pg.waitForSelector('#f_login'); await lapor('masuk');
    await pg.fill('#f_login', '081200000001'); await pg.fill('#f_sandi', 'rahasia123'); await pg.click('#masuk'); await pg.waitForSelector('main h1');
    for (const u of APP) { await pg.goto(URL + u); await pg.waitForTimeout(900); await lapor(u); }
    await ctx.close();
  }
  console.log('\nHalaman bermasalah: ' + masalah);
  await b.close(); srv.close();
})();
