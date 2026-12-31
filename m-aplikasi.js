/* Portal SPPG — Aplikasi: bahasa (ID/EN), halaman Syarat & Ketentuan, Kebijakan Privasi, Bantuan/FAQ,
 * aplikasi terpasang (PWA) + pembaruan otomatis, masuk dengan sidik jari/Face ID, notifikasi Firebase.
 * Tidak ada nama SPPG atau kunci di berkas ini: identitas dari Profil SPPG, konfigurasi Firebase dari Pengaturan. */
(function (P) {
  var LANGKAH_IZIN = 'buka editor Apps Script (script.google.com, proyek Portal SPPG) di komputer › di kotak fungsi sebelah tombol Debug pilih <b>izinkanAkses</b> › tekan <b>Jalankan</b> › <b>Tinjau izin</b> › pilih akun SPPG › <b>Izinkan</b>. Tidak perlu Terapkan ulang.';
  /** Galat notifikasi uji: izin Firebase belum disetujui ditampilkan sebagai langkah, bukan galat merah. */
  function galatNotif(e, en) {
    var pesan = String((e && e.pesan) || '');
    if (!(e && e.kode === 'FCM' && /scope|izin|401|403|PERMISSION/i.test(pesan))) return P.galat(e);
    var admin = (P.S.sesi || {}).admin;
    P.lembar({ judul: en ? 'Notification permission not approved yet' : 'Izin notifikasi belum disetujui',
      isi: '<p>' + (en ? 'Firebase is set up, but the Google account that owns the portal has not yet approved the "Firebase Cloud Messaging" permission. This is done once.' : 'Firebase sudah terhubung, tetapi akun Google pemilik portal belum menyetujui izin "Firebase Cloud Messaging". Cukup sekali.') + '</p>' +
        (admin ? '<ol class="langkah"><li>' + LANGKAH_IZIN.split(' › ').join('</li><li>') + '</li></ol><p class="kecil mute">' + (en ? 'Then press "Send test notification" again.' : 'Sesudah itu tekan lagi "Kirim notifikasi uji".') + '</p>'
          : '<p class="kecil mute">' + (en ? 'Please tell the Admin.' : 'Mohon sampaikan ke Admin.') + '</p>') +
        '<details><summary class="kecil">' + (en ? 'Technical detail' : 'Detail teknis') + '</summary><p class="kecil mute">' + P.esc(pesan) + '</p></details>',
      tombol: [{ label: en ? 'Close' : 'Tutup', klik: function (x) { x.tutup(); } }] });
  }
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$;

  // ================= BAHASA =================
  P.bahasa = function () { return P.simpan.get('bahasa') === 'en' ? 'en' : 'id'; };
  /** Kamus Indonesia → English. Teks yang tidak ada di kamus tetap bahasa Indonesia. */
  P.KAMUS = {
    // menu utama
    'Beranda': 'Home', 'Perencanaan Menu': 'Menu Planning', 'Jadwal': 'Schedule', 'Kehadiran': 'Attendance', 'Upah & Insentif': 'Incentives', 'Insentif': 'Incentives', 'Insentif saya': 'My incentives', 'Anggaran': 'Budget',
    'Orang': 'People', 'Penerima Manfaat': 'Beneficiaries', 'Dokumen & Surat': 'Documents & Letters', 'Gudang': 'Warehouse', 'Pesanan & Nota': 'Orders & Invoices',
    'Penilaian': 'Evaluation', 'Informasi': 'Information', 'Pengaturan': 'Settings', 'Profil Saya': 'My Profile', 'Lainnya': 'More', 'Semua menu': 'All menus',
    'Keluar': 'Sign out', 'Akun saya': 'My account',
    // halaman masuk
    'Masuk': 'Sign in', 'Gunakan nomor HP dan kata sandi akun Anda.': 'Use your phone number and account password.', 'Nomor HP': 'Phone number',
    'Bisa juga memakai NIK.': 'You can also use your NIK (ID number).', 'Kata sandi': 'Password', 'Lupa kata sandi?': 'Forgot password?',
    'Program Makan Bergizi Gratis': 'Free Nutritious Meals Program',
    'Portal kerja relawan dan pengelola: jadwal, kehadiran, menu, penerima manfaat, insentif, dan dokumen dalam satu tempat.': 'Workspace for volunteers and managers: schedules, attendance, menus, beneficiaries, wages, and documents in one place.',
    'Lihat website SPPG': 'View SPPG website', 'Badan Gizi Nasional': 'National Nutrition Agency',
    'Masuk dengan sidik jari / Face ID': 'Sign in with fingerprint / Face ID', 'atau': 'or',
    'Syarat & Ketentuan': 'Terms of Use', 'Kebijakan Privasi': 'Privacy Policy', 'Bantuan': 'Help', 'Bantuan & FAQ': 'Help & FAQ',
    // website publik
    'Pengaduan': 'Complaints', 'Cek dokumen': 'Verify document', 'Tentang Kami': 'About Us', 'Menu Hari Ini': 'Today\'s Menu', 'Struktur': 'Structure',
    'porsi hari ini': 'portions today', 'satuan pendidikan': 'schools', 'Posyandu': 'Posyandu (health posts)', 'porsi bulan ini': 'portions this month', 'relawan aktif': 'active volunteers',
    'Naungan': 'Under', 'Yayasan mitra': 'Partner foundation', 'Satuan Pendidikan': 'Schools', 'Total penerima': 'Total beneficiaries', 'penerima': 'beneficiaries', 'instansi': 'institutions',
    'Hanya jumlah yang ditampilkan; nama dan data pribadi penerima tidak dipublikasikan.': 'Only totals are shown; names and personal data of beneficiaries are never published.',
    'Hari layanan': 'Service day', 'Libur': 'Holiday', 'Menu hari ini belum diumumkan.': 'Today\'s menu has not been announced yet.', 'Menu minggu ini': 'This week\'s menu',
    'Belum ada pengumuman.': 'No announcements yet.', 'Kontak': 'Contact', 'Pengaduan & saran': 'Complaints & suggestions', 'Sampaikan masukan langsung ke pengelola SPPG.': 'Send feedback directly to the SPPG management.',
    'Kirim pengaduan': 'Send a complaint', 'Cek keaslian dokumen': 'Verify a document', 'Pindai QR pada slip atau surat dari SPPG ini.': 'Scan the QR code on a slip or letter from this SPPG.',
    'Dari naungan hingga divisi.': 'From the parent agency down to each division.', 'Kepala SPPG': 'Head of SPPG', 'Divisi & relawan': 'Divisions & volunteers',
    'Ketuk divisi untuk melihat nama-namanya.': 'Tap a division to see its members.', 'Belum diisi': 'Not filled in yet', 'Belum ada data.': 'No data yet.', 'porsi besar': 'large portion',
    'Telepon dan email belum diisi.': 'Phone and email not set yet.',
    // profil & aplikasi
    'Data diri': 'Personal data', 'Tampilan': 'Display', 'Tema': 'Theme', 'Ukuran huruf': 'Text size', 'Animasi': 'Animation', 'Bahasa': 'Language',
    'Mengikuti HP': 'Follow phone', 'Terang': 'Light', 'Gelap': 'Dark', 'Biasa': 'Normal', 'Besar': 'Large', 'Normal': 'Normal', 'Kurangi': 'Reduce',
    'Simpan data diri': 'Save personal data', 'Ganti kata sandi': 'Change password', 'Kata sandi sekarang': 'Current password', 'Kata sandi baru': 'New password',
    'Aplikasi di HP ini': 'App on this phone', 'Pasang aplikasi': 'Install app', 'Sudah terpasang sebagai aplikasi': 'Installed as an app',
    'Akun & aplikasi': 'Account & app', 'Akun & keamanan': 'Account & security', 'Bantuan & informasi': 'Help & information', 'Pengaturan sistem SPPG': 'SPPG system settings',
    'Hanya untuk pengelola. Berlaku untuk semua pengguna portal.': 'Managers only. Applies to every portal user.', 'Untuk akun Anda sendiri dan HP yang sedang dipakai.': 'For your own account and this phone.',
    'Akun, notifikasi, tampilan, dan bantuan.': 'Account, notifications, display, and help.', 'Akun dan aplikasi Anda di atas; pengaturan sistem SPPG di bawahnya.': 'Your account and app above; SPPG system settings below.',
    'Unggah foto': 'Upload photo', 'Ambil foto': 'Take photo', 'Ganti foto': 'Change photo', 'Hapus foto': 'Remove photo', 'Foto profil tersimpan.': 'Profile photo saved.', 'Foto profil dihapus.': 'Profile photo removed.',
    'Keluar dari portal?': 'Sign out of the portal?', 'Nada & getar': 'Tone & vibration', 'Notifikasi di HP': 'Phone notifications', 'Masuk & perangkat': 'Sign-in & devices', 'Masuk sebagai': 'Signed in as',
    'Kata sandi, notifikasi, tampilan, bantuan, dan keluar': 'Password, notifications, display, help, and sign out', 'Tanpa suara': 'Silent', 'Bawaan': 'Default', 'Lonceng': 'Bell', 'Ketukan': 'Tap', 'Naik': 'Rising',
    'Getar saat ada notifikasi (HP Android)': 'Vibrate on new notifications (Android)', 'Muat ulang': 'Reload', 'Putuskan': 'Disconnect',
    'Aktifkan sidik jari / Face ID': 'Enable fingerprint / Face ID', 'Matikan sidik jari / Face ID': 'Turn off fingerprint / Face ID',
    'Aktifkan notifikasi': 'Enable notifications', 'Matikan notifikasi': 'Turn off notifications', 'Kirim notifikasi uji': 'Send test notification',
    'Perangkat yang terhubung': 'Connected devices', 'Cabut': 'Remove', 'Versi': 'Version', 'Muat ulang': 'Reload', 'Versi baru tersedia.': 'A new version is available.',
    'Kembali': 'Back', 'Berlaku sejak': 'Effective from', 'Butuh bantuan?': 'Need help?', 'Hubungi Admin lewat WhatsApp': 'Contact Admin on WhatsApp',
    'Pertanyaan yang sering diajukan': 'Frequently asked questions'
  };
  // Kamus lengkap (bahasa-en.js) dimuat di <head> hanya bila bahasa aplikasi = English.
  var KAMUS_PENUH = P.KAMUS;
  if (P.bahasa() === 'en' && window.KAMUS_EN) { KAMUS_PENUH = {}; Object.keys(window.KAMUS_EN).forEach(function (k) { KAMUS_PENUH[k] = window.KAMUS_EN[k]; }); Object.keys(P.KAMUS).forEach(function (k) { KAMUS_PENUH[k] = P.KAMUS[k]; }); }
  var POLA = window.POLA_EN || [];
  var BULAN = { Jan: 'Jan', Feb: 'Feb', Mar: 'Mar', Apr: 'Apr', Mei: 'May', Jun: 'Jun', Jul: 'Jul', Agu: 'Aug', Sep: 'Sep', Okt: 'Oct', Nov: 'Nov', Des: 'Dec',
    Januari: 'January', Februari: 'February', Maret: 'March', April: 'April', Juni: 'June', Juli: 'July', Agustus: 'August', September: 'September', Oktober: 'October', November: 'November', Desember: 'December' };
  var HARI = { Senin: 'Monday', Selasa: 'Tuesday', Rabu: 'Wednesday', Kamis: 'Thursday', Jumat: 'Friday', Sabtu: 'Saturday', Minggu: 'Sunday' };
  /** Terjemahan satu teks utuh: kamus, lalu pola (angka, sapaan), lalu tanggal. null bila tidak dikenal. */
  function terjemah(k) {
    if (KAMUS_PENUH[k]) return KAMUS_PENUH[k];
    for (var i = 0; i < POLA.length; i++) if (POLA[i][0].test(k)) return k.replace(POLA[i][0], POLA[i][1]);
    var tg = k.replace(/\b(\d{1,2}) (Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des|Januari|Februari|Maret|April|Juni|Juli|Agustus|September|Oktober|November|Desember|Mei)\b/g, function (m, d, b) { return d + ' ' + BULAN[b]; })
      .replace(/\b(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu)(?=,| \d)/g, function (m, h) { return HARI[h]; });
    return tg !== k ? tg : null;
  }
  P.t = function (s) { return P.bahasa() === 'en' ? (terjemah(s) || s) : s; };
  if (P.bahasa() === 'en') {
    // Seluruh tampilan diterjemahkan otomatis: teks, placeholder, judul tombol. Data yang diketik orang tidak tersentuh (kecuali cocok persis dengan kamus).
    var LEWATI = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, PRE: 1, NOSCRIPT: 1 };
    var ATR = ['placeholder', 'title', 'aria-label'];
    var teksNode = function (n) {
      var v = n.nodeValue, k = v && v.trim(); if (!k || k.length > 400 || !/[A-Za-z]/.test(k)) return;
      var p = n.parentNode; if (!p || LEWATI[p.nodeName] || (p.closest && p.closest('[translate=no],.no-tr,[contenteditable=true]'))) return;
      // Potongan kalimat (diapit teks tebal/tautan) tidak diterjemahkan sendiri agar tidak tercampur dua bahasa.
      var sb = n.nextSibling, sp = n.previousSibling;
      if (sp && /^[a-z(·,.;]/.test(k)) return;
      if (sb && sb.nodeType === 1 && /^(B|STRONG|A|I|EM|SPAN)$/.test(sb.nodeName) && !/[:.!?)]$/.test(k) && /\s/.test(k)) return;
      var tr = terjemah(k); if (tr && tr !== k) n.nodeValue = v.replace(k, tr);
    };
    var elemen = function (el) {
      if (LEWATI[el.nodeName] || (el.closest && el.closest('[translate=no],.no-tr'))) return;
      ATR.forEach(function (a) { var v = el.getAttribute && el.getAttribute(a); if (v) { var tr = terjemah(v.trim()); if (tr && tr !== v) el.setAttribute(a, tr); } });
      if (el.nodeName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value) { var tv = terjemah(el.value); if (tv) el.value = tv; }
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), x;
      while ((x = w.nextNode())) { if (x.nodeType === 3) teksNode(x); else ATR.forEach(function (a) { var v = x.getAttribute(a); if (v) { var tr = terjemah(v.trim()); if (tr && tr !== v) x.setAttribute(a, tr); } }); }
    };
    P.terjemahDom = elemen;
    var mulaiAmati = function () {
      elemen(document.body);
      new MutationObserver(function (ms) {
        ms.forEach(function (m) {
          if (m.type === 'characterData') return teksNode(m.target);
          if (m.type === 'attributes') { var v = m.target.getAttribute(m.attributeName), tr = v && terjemah(v.trim()); if (tr && tr !== v) m.target.setAttribute(m.attributeName, tr); return; }
          m.addedNodes.forEach(function (n) { if (n.nodeType === 3) teksNode(n); else if (n.nodeType === 1) elemen(n); });
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR });
    };
    if (document.body) mulaiAmati(); else document.addEventListener('DOMContentLoaded', mulaiAmati);
  }
  P.gantiBahasa = function (b) { if (b === 'en') P.simpan.set('bahasa', 'en'); else P.simpan.del('bahasa'); location.reload(); };
  function tombolBahasa(kelas) {
    var b = P.bahasa();
    return '<span class="pilih-bahasa ' + (kelas || '') + '" role="group" aria-label="Bahasa / Language"><button type="button" data-bhs="id" class="' + (b === 'id' ? 'aktif' : '') + '">ID</button><button type="button" data-bhs="en" class="' + (b === 'en' ? 'aktif' : '') + '">EN</button></span>';
  }
  P.tombolBahasa = tombolBahasa;
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-bhs]'); if (b && b.dataset.bhs !== P.bahasa()) P.gantiBahasa(b.dataset.bhs); });
  document.documentElement.lang = P.bahasa();

  // ================= HALAMAN S&K, PRIVASI, BANTUAN =================
  var HAL = {};
  HAL.syarat = {
    id: '## Tentang portal\nPortal SPPG adalah aplikasi kerja {sppg} untuk Program Makan Bergizi Gratis (MBG) di bawah Badan Gizi Nasional: jadwal, kehadiran, menu, penerima manfaat, insentif, gudang, serta dokumen. Halaman publik dapat dibuka siapa saja; fitur lainnya hanya untuk pengguna yang diberi akun. Dengan memakai portal, Anda menyetujui ketentuan ini.\n' +
      '## Akun\n- Akun dibuat oleh Admin {sppg} untuk relawan, staf, PIC sekolah/Posyandu, dan pemasok. Satu akun untuk satu orang.\n- Jaga kerahasiaan kata sandi. Jangan meminjamkan akun, atau HP yang sudah masuk, kepada orang lain.\n- Masuk dengan sidik jari/Face ID hanya untuk HP pribadi Anda.\n- Segera hubungi Admin bila akun dipakai orang lain atau HP hilang. Admin dapat mengeluarkan sesi dan mencabut perangkat.\n' +
      '## Kewajiban pengguna\n- Mengisi data dengan benar dan memperbaruinya bila berubah.\n- Relawan melakukan presensi sendiri dengan kartu QR miliknya; menitipkan presensi kepada orang lain tidak diperbolehkan.\n- PIC mendata penerima manfaat sesuai keadaan sebenarnya, mengonfirmasi penerimaan makanan, dan menjaga alat makan sesuai Surat Perjanjian Kerja Sama (SPK).\n- Menjaga kerahasiaan data penerima manfaat, terutama NIK dan data anak, dan hanya memakainya untuk keperluan program.\n' +
      '## Yang tidak diperbolehkan\n- Memasukkan data palsu, atau data orang lain tanpa hak.\n- Menyalin, menyebarkan, atau menjual data pribadi dari portal.\n- Mencoba membuka bagian yang bukan hak Anda, mengganggu, atau merusak sistem.\n' +
      '## Kartu petugas dan presensi\n- Kartu petugas (RFID + QR) adalah milik {sppg}, berlaku selama Anda bertugas, dan wajib dikembalikan saat berhenti.\n- Kartu tidak boleh dipinjamkan. Menempelkan atau memindai kartu orang lain (titip absen) termasuk pelanggaran.\n- Kartu hilang atau rusak wajib segera dilaporkan kepada Admin agar diblokir dan diganti.\n- Alat absen SIPRES tidak boleh dibuka, dipindahkan, atau dicabut dayanya tanpa izin Admin.\n- Presensi lewat aplikasi wajib dilakukan di lokasi dapur dengan swafoto asli.\n' +
      '## Dokumen dan tanda tangan\nDokumen dari portal memiliki nomor dan kode verifikasi yang dapat diperiksa di halaman Cek dokumen. Tanda tangan digital di portal menandakan persetujuan pengguna yang masuk dengan akunnya sendiri. Pejabat staf SPPG (mis. Kepala SPPG, Asisten Lapangan, pengawas gizi, pengawas keuangan) dapat menyimpan tanda tangannya untuk dibubuhkan otomatis — beserta stempel SPPG — pada BAST, surat jalan, formulir, dan dokumen yang dibuat atas nama jabatannya; setiap pembubuhan tercatat di audit dan fitur ini dapat dimatikan Admin. Dokumen yang memerlukan meterai atau tanda tangan basah tetap mengikuti ketentuan yang berlaku.\n' +
      '## Insentif\nAngka insentif relawan dan PIC dihitung dari kehadiran dan tarif yang berlaku, lalu disahkan oleh pejabat yang berwenang. Bila ada perbedaan, yang berlaku adalah rekap yang sudah disahkan.\n' +
      '## Layanan dan pembaruan\nKami berusaha agar portal selalu dapat dipakai, tetapi bisa terjadi gangguan atau pemeliharaan. Portal diperbarui berkala dan pembaruan berlaku otomatis tanpa perlu memasang ulang aplikasi.\n' +
      '## Pelanggaran\nPelanggaran dapat mengakibatkan akun dinonaktifkan dan ditindaklanjuti sesuai aturan program dan hukum yang berlaku.\n' +
      '## Hukum yang berlaku\nKetentuan ini tunduk pada hukum Negara Republik Indonesia. Perselisihan diselesaikan lebih dulu secara musyawarah.\n' +
      '## Kontak\n{kontak}',
    en: '## About the portal\nThe SPPG Portal is the work application of {sppg} for the Free Nutritious Meals Program (MBG) under the National Nutrition Agency (BGN): schedules, attendance, menus, beneficiaries, wages and incentives, warehouse, and documents. Public pages are open to everyone; other features are only for users who have been given an account. By using the portal you agree to these terms.\n' +
      '## Accounts\n- Accounts are created by the {sppg} Admin for volunteers, staff, school/Posyandu PICs, and suppliers. One account per person.\n- Keep your password secret. Do not lend your account, or a phone that is signed in, to anyone else.\n- Use fingerprint/Face ID sign-in only on your own phone.\n- Contact the Admin immediately if someone else uses your account or your phone is lost. The Admin can sign out sessions and remove devices.\n' +
      '## Your obligations\n- Enter correct data and update it when it changes.\n- Volunteers record their own attendance with their own QR card; asking someone else to check in for you is not allowed.\n- PICs register beneficiaries according to actual conditions, confirm meal deliveries, and look after meal containers as set out in the cooperation agreement (SPK).\n- Keep beneficiaries\' data confidential, especially ID numbers and children\'s data, and use it only for the program.\n' +
      '## Not allowed\n- Entering false data, or someone else\'s data without the right to do so.\n- Copying, sharing, or selling personal data from the portal.\n- Trying to open areas you are not authorised to use, or disrupting or damaging the system.\n' +
      '## Staff card and attendance\n- The staff card (RFID + QR) belongs to {sppg}, is valid while you serve, and must be returned when you leave.\n- Cards must not be lent. Tapping or scanning someone else\'s card (proxy attendance) is a violation.\n- Lost or damaged cards must be reported to the Admin immediately so they can be blocked and replaced.\n- The SIPRES attendance device must not be opened, moved, or unplugged without the Admin\'s permission.\n- App check-in must be done at the kitchen with a genuine selfie.\n' +
      '## Documents and signatures\nDocuments from the portal carry a number and a verification code that can be checked on the Verify document page. A digital signature in the portal indicates the approval of the user signed in with their own account. Documents that require a duty stamp or a wet signature still follow the applicable rules.\n' +
      '## Wages and incentives\nWages and incentives are calculated from attendance and the applicable rates, then approved by the authorised official. If there is a difference, the approved summary prevails.\n' +
      '## Service and updates\nWe aim to keep the portal available, but outages or maintenance may occur. The portal is updated regularly and updates apply automatically without reinstalling the app.\n' +
      '## Violations\nViolations may lead to the account being deactivated and followed up under program rules and applicable law.\n' +
      '## Governing law\nThese terms are governed by the laws of the Republic of Indonesia. Disputes are first settled by deliberation.\n' +
      '## Contact\n{kontak}'
  };
  HAL.privasi = {
    id: '## Ringkasan\n{sppg} ("kami") mengelola Portal SPPG untuk menjalankan Program Makan Bergizi Gratis di bawah Badan Gizi Nasional (BGN). Kebijakan ini menjelaskan data pribadi yang kami kumpulkan, tujuan pemakaiannya, cara melindunginya, dan hak Anda, dengan mengacu pada Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.\n' +
      '## Data yang kami kumpulkan\n- **Relawan, staf, PIC, dan pemasok:** nama, NIK, jenis kelamin, tempat dan tanggal lahir, nomor HP, email, alamat, kontak darurat, pendidikan dan keahlian, rekening bank untuk pembayaran, foto dan tanda tangan (bila diunggah), jadwal, catatan kehadiran (waktu tempel kartu RFID, pindai QR, atau absen lewat aplikasi beserta lokasi & swafoto), nomor kartu petugas dan UID chip kartu, serta penilaian kinerja.\n- **Penerima manfaat** (peserta didik, balita, ibu hamil, ibu menyusui): nama, NIK atau NISN, tanggal lahir, jenis kelamin, kelas atau kelompok, HPHT untuk ibu hamil, serta nama, NIK, dan tanggal lahir anak atau ibu/wali. Bila diisi, juga **catatan alergi makanan** (data kesehatan) dan status keluar (lulus/pindah) saat pendataan ulang tahun ajaran. Data ini diisi oleh PIC sekolah/Posyandu atau berasal dari data program BGN.\n- **Data teknis:** token masuk, jenis perangkat, kunci perangkat untuk sidik jari/Face ID, token notifikasi, dan catatan aktivitas (audit) untuk keamanan.\n' +
      '## Untuk apa data dipakai\n- Menyalurkan makanan bergizi tepat sasaran dan menghitung porsi.\n- Mencegah reaksi alergi: dapur melihat penerima yang perlu menu pengganti bila menu hari itu mengandung alergennya.\n- Menyusun dan melaporkan data penerima manfaat (BNBA) kepada BGN.\n- Mengatur jadwal, kehadiran, dan insentif relawan serta PIC.\n- Membuat dokumen resmi (SPK, BAST, surat) dan memeriksa keasliannya.\n- Mengirim pemberitahuan terkait tugas Anda melalui WhatsApp atau notifikasi aplikasi.\n- Menjaga keamanan akun dan mencegah penyalahgunaan.\n' +
      '## Dasar pemrosesan\nPelaksanaan program pemerintah (MBG), kewajiban pelaporan kepada BGN, pelaksanaan perjanjian dengan relawan, PIC, dan pemasok, serta persetujuan Anda untuk fitur pilihan (notifikasi, sidik jari/Face ID). Data anak diproses untuk kepentingan program dan diisi oleh orang tua/wali, sekolah, atau Posyandu.\n' +
      '## Siapa yang dapat melihat\n- Akses dibatasi menurut peran: relawan melihat datanya sendiri, PIC hanya instansinya, pengelola sesuai tugasnya.\n- NIK ditampilkan tersamar, kecuali bagi Admin dan PIC instansi terkait.\n- Catatan alergi hanya dilihat PIC instansinya, pengelola penerima manfaat, dan dapur (Pengawas Gizi, Juru Utama Masak, gudang) untuk menyiapkan menu pengganti; tidak tampil di website.\n- Kartu petugas mencetak nama, foto, jabatan, divisi, dan ID petugas. Nomor HP pribadi hanya tercetak bila Admin memilih mode kartu hilang "informasi pemilik"; bawaannya hanya telepon dan alamat SPPG.\n- Data dibagikan kepada BGN dan instansi pemerintah terkait sesuai kewajiban program. Kami tidak menjual atau menyewakan data pribadi.\n- Website publik hanya menampilkan jumlah, bukan nama atau data pribadi penerima.\n' +
      '## Penyimpanan dan keamanan\nData disimpan di layanan Google (Google Sheets dan Google Drive) milik {sppg} dan diakses lewat sambungan terenkripsi (HTTPS). Foto profil dan logo versi resolusi tinggi disimpan sebagai file privat di Google Drive Portal (tidak dibuka untuk umum) dan hanya dipakai untuk tampilan besar, kartu petugas, serta dokumen resmi. Kata sandi disimpan dalam bentuk acak (hash), perubahan data dicatat, dan cadangan dibuat setiap hari. Tidak ada sistem yang sepenuhnya bebas risiko; bila terjadi kegagalan pelindungan data, kami memberi tahu pihak yang terdampak sesuai ketentuan.\n' +
      '## Lama penyimpanan\nData disimpan selama diperlukan untuk program serta kewajiban pelaporan dan arsip, lalu dihapus atau dianonimkan. Data penerima manfaat diperbarui setiap pendataan ulang.\n' +
      '## Hak Anda\nAnda berhak mengetahui, mengakses, memperbaiki, dan memperbarui data Anda (lewat Profil Saya, PIC, atau Admin); meminta penghapusan atau pembatasan pemrosesan sesuai ketentuan; dan menarik persetujuan fitur pilihan kapan saja.\n' +
      '## Perangkat dan peramban\nPortal menyimpan token masuk, pilihan bahasa dan tampilan, serta kunci sidik jari/Face ID di perangkat Anda. Portal tidak memakai iklan atau pelacak pihak ketiga. Bila Anda mengaktifkan notifikasi, pemberitahuan dikirim melalui Firebase Cloud Messaging (Google).\n' +
      '## Alat absen SIPRES\nAlat absen kartu (SIPRES) hanya membaca UID chip kartu dan mengirimkannya ke portal bersama waktu tempel. Alat tidak menyimpan nama atau data diri; bila internet putus, alat menyimpan sementara UID dan jam tempel sampai terkirim, lalu menghapusnya. Untuk pemeliharaan, alat juga melaporkan kondisi teknisnya (kekuatan sinyal Wi-Fi, lama menyala, sisa memori, suhu chip) — bukan data pribadi. Saat dipasangkan, alat mengirim kode pasang dan alamat MAC perangkatnya (bukan data pribadi); kode berlaku 15 menit dan kunci alat dikirim sekali lalu disimpan Portal dalam bentuk acak (hash). Sandi Wi-Fi diisi lewat hotspot alat dan hanya tersimpan di alat itu. Kartu yang hilang dapat diblokir kapan saja.\n## Tugas aplikasi BGN\nPortal hanya menyimpan tautan aplikasi BGN dan catatan siapa yang menandai tugas sudah diisi beserta waktunya. Portal tidak menyimpan akun, kata sandi, atau isi laporan di aplikasi BGN.\n## Sertifikat petugas\nNomor, tanggal, dan berkas sertifikat (mis. keamanan pangan) disimpan untuk keperluan legalitas dapur dan hanya dapat dilihat pemiliknya serta pengelola. Website publik hanya menampilkan jumlah petugas bersertifikat, tanpa nama.\n## SPS dan formulir cetak\nPDF SPS dari BGN disimpan di Drive Portal dan hanya dibuka pengelola penerima manfaat; isinya data instansi (bukan data pribadi). Formulir tanda terima insentif PIC memuat nomor rekening PIC; nomor lengkap hanya tercetak untuk pengelola keuangan (selain itu disamarkan) dan setiap pencetakan tercatat di catatan aktivitas.\n## Pengajuan biaya\nPengajuan biaya menyimpan nama pemohon, rincian barang, dan rekening tujuan pembayaran. Data ini hanya dilihat pemohon, penanda tangan, dan pengelola keuangan, serta tercantum pada dokumen pengajuan yang ditandatangani.\n## Ceklis kebersihan & inspeksi\nCeklis kebersihan, logbook sampah, inspeksi mandiri SLHS, dan hasil audit HACCP menyimpan nama petugas yang mengisi beserta waktunya, untuk pengawasan mutu dapur. Data ini hanya dilihat pengelola dan tidak tampil di website publik.\n' +
      '## Asisten AI dan laporan insiden\nBila Admin mengaktifkan Asisten AI, portal mengirim **hanya angka ringkas dan nama menu** (mis. jumlah porsi, persen hadir, skor rasa) ke penyedia AI yang dipilih Admin (Google Gemini atau Anthropic Claude) untuk membuat ringkasan atau saran. Nama orang, NIK, nomor HP, alamat, rekening, dan data penerima manfaat tidak dikirim; bila jawaban perlu menyebut orang, AI hanya melihat kode (O1, O2) dan nama dikembalikan di server sesuai hak penanya. SIPANDAI hanya membaca data yang boleh dilihat penanya dan tidak bisa mengubah data. Memori SIPANDAI (preferensi kerja yang Anda simpan) hanya terlihat oleh Anda dan bisa dihapus kapan saja. Riset web hanya mengirim pertanyaan, tanpa data Portal. Foto atau dokumen yang Anda lampirkan saat bertanya dikirim ke penyedia AI apa adanya untuk pertanyaan itu saja dan tidak disimpan Portal; jangan melampirkan KTP, NIK, atau data penerima manfaat. Masukan suara diubah menjadi teks oleh fitur peramban atau ponsel Anda, bukan oleh Portal. Pengetahuan SIPANDAI (kartu aturan dan prosedur) tidak boleh berisi data pribadi; usulan yang memuat NIK, nomor HP, atau rekening ditolak otomatis. Dokumen yang diunggah ke Pengetahuan disimpan di Drive SPPG dan isinya dikirim ke penyedia AI untuk diringkas menjadi usulan kartu. Riwayat tanya-jawab SIPANDAI disimpan 12 bulan, usulan pengetahuan yang ditolak 6 bulan, lalu dihapus otomatis; riwayat perubahan pengetahuan yang disetujui disimpan selama SPPG beroperasi. Kunci layanan AI disimpan di server dan tidak pernah tampil di perangkat. Setiap pemakaian dicatat. Laporan insiden keamanan pangan (beserta foto bila dilampirkan) hanya dapat dilihat pelapor dan pengelola mutu & keamanan pangan.\n' +
      '## Kontak\nPertanyaan, permintaan, atau keluhan tentang data pribadi: {kontak}. Anda juga dapat memakai halaman Pengaduan.\n' +
      '## Perubahan\nKebijakan ini dapat diperbarui. Versi terbaru selalu ada di halaman ini.',
    en: '## Summary\n{sppg} ("we") runs the SPPG Portal to carry out the Free Nutritious Meals Program under the National Nutrition Agency (BGN). This policy explains what personal data we collect, why, how we protect it, and your rights, with reference to Indonesian Law No. 27 of 2022 on Personal Data Protection.\n' +
      '## Data we collect\n- **Volunteers, staff, PICs, and suppliers:** name, ID number (NIK), sex, place and date of birth, phone number, email, address, emergency contact, education and skills, bank account for payments, photo and signature (if uploaded), schedules, attendance records (RFID card tap, QR scan, or app check-in with location & selfie), staff card number and card chip UID, and performance evaluations.\n- **Beneficiaries** (students, toddlers, pregnant and breastfeeding mothers): name, NIK or student number (NISN), date of birth, sex, class or group, last menstrual period date for pregnant mothers, and the name, NIK, and date of birth of the child or mother/guardian. This data is entered by the school/Posyandu PIC or comes from BGN program data.\n- **Technical data:** sign-in tokens, device type, device keys for fingerprint/Face ID, notification tokens, and activity logs (audit) for security.\n' +
      '## How we use data\n- Delivering nutritious meals to the right people and calculating portions.\n- Compiling and reporting beneficiary data (BNBA) to BGN.\n- Managing schedules, attendance, wages, and incentives for volunteers and PICs.\n- Creating official documents (agreements, handover reports, letters) and verifying them.\n- Sending notices about your tasks via WhatsApp or app notifications.\n- Keeping accounts secure and preventing misuse.\n' +
      '## Legal basis\nCarrying out a government program (MBG), reporting obligations to BGN, performing agreements with volunteers, PICs, and suppliers, and your consent for optional features (notifications, fingerprint/Face ID). Children\'s data is processed for the program and entered by parents/guardians, schools, or Posyandu.\n' +
      '## Who can see it\n- Access is limited by role: volunteers see their own data, PICs only their institution, managers according to their duties.\n- ID numbers are masked except for the Admin and the PIC of the institution concerned.\n- Data is shared with BGN and relevant government bodies as required by the program. We never sell or rent personal data.\n- The public website shows only totals, never beneficiaries\' names or personal data.\n' +
      '## Storage and security\nData is stored in Google services (Google Sheets and Google Drive) owned by {sppg} and accessed over encrypted connections (HTTPS). Passwords are stored hashed, data changes are logged, and backups are made daily. No system is completely risk-free; if a personal data breach occurs we will notify those affected as required.\n' +
      '## Retention\nData is kept as long as needed for the program and reporting/archiving obligations, then deleted or anonymised. Beneficiary data is refreshed at every re-registration.\n' +
      '## Your rights\nYou may know, access, correct, and update your data (via My Profile, the PIC, or the Admin); request deletion or restriction of processing as permitted; and withdraw consent for optional features at any time.\n' +
      '## Devices and browser\nThe portal stores a sign-in token, language and display choices, and the fingerprint/Face ID key on your device. It uses no advertising or third-party trackers. If you enable notifications, they are delivered through Firebase Cloud Messaging (Google).\n' +
      '## SIPRES attendance device\nThe card attendance device (SIPRES) only reads the card chip UID and sends it to the portal with the tap time. It stores no names or personal data; if the internet is down it temporarily keeps the UID and tap time until they are sent, then deletes them. For maintenance the device also reports technical health (Wi-Fi signal, uptime, free memory, chip temperature) — no personal data. Lost cards can be blocked at any time.\n## Staff certificates\nCertificate numbers, dates and files (e.g. food safety) are kept for kitchen compliance and are visible only to their owner and managers. The public website shows only the number of certified staff, never names.\n## Expense requests\nExpense requests store the name of the requester, item details and the destination bank account. Only the requester, signers and finance managers can see them; they also appear on the signed request document.\n## Cleaning checklists & inspections\nCleaning checklists, the waste log, SLHS self-inspections and HACCP audit results store the name of the person who filled them in and when, for kitchen quality oversight. Only managers can see them and they never appear on the public website.\n' +
      '## AI assistant and incident reports\nIf the Admin turns on the AI assistant, the portal sends **only summary figures and menu names** (e.g. portion counts, attendance rates, taste scores) to the AI provider chosen by the Admin (Google Gemini or Anthropic Claude) to produce summaries or suggestions. Names, ID numbers, phone numbers, addresses, bank accounts, and beneficiary data are not sent; when an answer must refer to a person, the AI only sees a code (O1, O2) and the server restores the name according to the asker\'s access. SIPANDAI only reads data the asker may see and cannot change data. SIPANDAI memory (work preferences you save) is visible only to you and can be deleted at any time. Web research sends only the question, without portal data. Photos or documents you attach to a question are sent to the AI provider as they are, for that question only, and are not stored by the portal; do not attach ID cards, national ID numbers, or beneficiary data. Voice input is converted to text by your browser or phone, not by the portal. SIPANDAI knowledge cards (rules and procedures) must not contain personal data; proposals containing ID numbers, phone numbers, or bank accounts are rejected automatically. Documents uploaded to Knowledge are stored in the SPPG Drive and their content is sent to the AI provider to be summarised into proposed cards. SIPANDAI question-and-answer history is kept for 12 months and rejected knowledge proposals for 6 months, then deleted automatically; the change history of approved knowledge is kept while the SPPG operates. The AI service key is stored on the server and never shown on devices. Every use is logged. Food-safety incident reports (and attached photos) are visible only to the reporter and the food-safety managers.\n' +
      '## Contact\nQuestions, requests, or complaints about personal data: {kontak}. You can also use the Complaints page.\n' +
      '## Changes\nThis policy may be updated. The latest version is always on this page.'
  };
  HAL.bantuan = {
    id: '## Masuk dan akun\n### Di mana mengganti kata sandi, notifikasi, tampilan, atau keluar?\nSemua ada di menu Pengaturan: Akun & keamanan (kata sandi, sidik jari/Face ID, perangkat yang terhubung), Notifikasi (izin, nada & getar), Tampilan & bahasa, Aplikasi di HP ini, serta Bantuan & informasi. Tombol Keluar ada di paling bawah halaman Pengaturan. Profil Saya hanya berisi data diri.\n### Bagaimana mengoreksi absen yang salah?\nPengelola kehadiran (Admin, Asisten Lapangan, Koordinator sesuai hak) membuka Kehadiran › Rekap (atau Papan hari ini), lalu mengetuk kotak hari orang tersebut. Pilih status yang benar (Hadir, Terlambat, Alfa, Izin, Sakit, Cuti), isi jam masuk/pulang dan alasan, lalu Simpan koreksi. Koreksi tercatat di audit, ditandai titik biru di rekap, dan langsung ikut menghitung insentif. Salah koreksi? Ketuk lagi lalu Batalkan koreksi. Relawan yang merasa absennya salah meminta koreksi lewat Koordinator, atau lewat tombol Ajukan koreksi di slip insentif.\n### Bagaimana memasang foto profil?\nKetuk foto/inisial di kanan atas untuk membuka Profil Saya, lalu Unggah foto. Foto dipotong persegi dan diperkecil otomatis. Ketuk foto untuk melihatnya besar; Ganti atau Hapus foto kapan saja.\n### Bagaimana cara masuk?\nGunakan nomor HP (atau NIK) dan kata sandi dari Admin. Saat pertama masuk Anda diminta mengganti kata sandi.\n### Saya lupa kata sandi\nTekan "Lupa kata sandi?" di halaman masuk, lalu hubungi Admin lewat WhatsApp. Admin memberi kata sandi sementara.\n### Bagaimana masuk dengan sidik jari atau Face ID?\nMasuk sekali dengan kata sandi, buka Pengaturan › Akun & keamanan › Aktifkan sidik jari / Face ID. Berikutnya cukup tekan "Masuk dengan sidik jari / Face ID". Fitur ini berlaku per HP.\n' +
      '## Aplikasi di HP\n### Bagaimana memasang aplikasi?\nBuka Pengaturan › Aplikasi di HP ini › Pasang aplikasi. Di iPhone: buka portal di Safari, tekan tombol Bagikan, lalu Tambah ke Layar Utama.\n### Apakah harus mengunduh ulang setiap ada pembaruan?\nTidak. Aplikasi selalu memakai versi terbaru. Bila ada versi baru saat aplikasi sedang terbuka, muncul tombol Muat ulang.\n### Bagaimana menyalakan notifikasi?\nPengaturan › Akun & keamanan › Aktifkan notifikasi, lalu izinkan. Bisa dimatikan kapan saja.\n### Apa itu ikon lonceng?\nLonceng di samping foto profil berisi hal yang perlu Anda tindak lanjuti dan pengumuman terbaru. Angka merah = jumlah yang belum dibaca.\n### Bagaimana mengganti bahasa?\nPilih ID atau EN di halaman masuk, website, atau Profil Saya.\n' +
      '## Relawan\n### Bagaimana presensi?\nAda tiga cara, hasilnya sama: (1) tempel kartu petugas di alat SIPRES, (2) tunjukkan QR di belakang kartu ke petugas keamanan, atau (3) absen lewat aplikasi di dapur (lokasi + swafoto). Masuk dengan satu cara dan pulang dengan cara lain tetap terhitung satu shift.\n### Kapan absen masuk dan pulang diterima?\nAbsen masuk dibuka 1 jam sebelum jadwal dan diterima sampai 2 jam setelah jam mulai (lewat toleransi dicatat Terlambat). Lewat batas itu ditolak dengan pesan \"Batas absen masuk sudah lewat\"; hubungi Koordinator untuk koreksi. Jam pulang selalu mengikuti jadwal dan tidak bergeser walau masuk terlambat. Absen pulang paling cepat 5 jam setelah jam mulai jadwal; sebelum itu tempelan hanya menampilkan \"Sedang bekerja\" dan jam pulang jadwal. Semua angka ini bisa diubah Admin di Pengaturan › Alat absen SIPRES › Aturan absen.\n### Bagaimana jadwal Keamanan dua shift bergilir?\nDi Pengaturan › Divisi › Keamanan isi Shift bawaan (mis. 07.00–19.00), Bergilir mingguan dengan shift (mis. 19.00–07.00, dicatat di hari mulai), tanggal Minggu awal giliran, dan centang Tetap masuk di hari libur. Petugas yang shift-nya pagi/malam di minggu itu otomatis bertukar setiap minggu saat Buat jadwal atau Salin minggu lalu. Pekan jadwal dan rekap dimulai hari Minggu.\n### Di mana melihat jadwal dan insentif?\nMenu Jadwal untuk shift; menu Insentif untuk rekap dan slip yang sudah disahkan.\n' +
      '## SPS, distribusi & formulir cetak\n### Apa itu SPS dan bagaimana memasukkannya?\nSPS (Surat Penetapan Kelompok Penerima Manfaat Sementara) dari BGN menetapkan instansi yang dilayani dan jumlah penerima manfaat per instansi. Buka Penerima manfaat › SPS & instansi › Unggah SPS, pilih PDF suratnya. Portal membaca nomor, tanggal, pokok isi surat, dan daftar KPM; periksa pasangan setiap KPM dengan instansi (atau buat instansi baru), centang instansi lama yang tidak ada di SPS untuk dinonaktifkan, lalu Simpan & jadikan acuan. SPS sebelumnya tersimpan di Riwayat SPS. Bila PDF tidak terbaca (hasil pindai), tekan Isi manual.\n### Kenapa muncul tanda merah melebihi SPS?\nSPS melarang melayani lebih dari jumlah yang ditetapkan. Portal memberi tanda bila acuan porsi, jumlah BNBA, atau porsi harian suatu instansi melebihi angka SPS-nya. Ini peringatan; data tetap bisa disimpan. Sesuaikan acuan porsi lewat Pendataan › Jadikan acuan porsi atau di data instansi.\n### Bagaimana mengatur jadwal ritase?\nPenerima manfaat › Distribusi › Tambah ritase: isi armada (mis. Mobil 1), nomor polisi, kurir, ritase ke-, jam berangkat dan jam ambil ompreng, lalu centang instansi tujuan. Jadwal ini pola tetap; jumlah porsi mengikuti porsi tanggal yang dipilih. Nomor polisi dan kurir otomatis masuk ke BAST dan surat jalan.\n### Di mana mencetak formulir operasional?\nDokumen › Formulir cetak: paket distribusi harian (jadwal ritase, BAST & surat jalan per instansi, checklist organoleptik), label kemasan makanan, monitoring sesi pemorsian, monitoring kebersihan mingguan, form penerimaan/pengeluaran/pengambilan barang, serta daftar masuk & tanda terima insentif PIC. Semua terisi otomatis dari data Portal dan memakai kop SPPG. Nama penanda tangan diatur di Pengaturan › Pejabat penanda tangan; kapasitas sesi pemorsian di Pengaturan › Semua pengaturan.\n### Kapan logo Halal dan SLHS tampil?\nUnggah logonya di Pengaturan › Legalitas & SOP › Lisensi dapur (latar hitam/putih dihapus otomatis). Logo hanya tampil di website dan label kemasan selama sertifikat Halal/SLHS tercatat di Lisensi dapur dan belum habis berlaku; saat kedaluwarsa logo otomatis tidak dipakai.\n' +
      '## Kartu petugas & alat SIPRES\n### Apa aturan pendataan Posyandu?\nBalita harus di bawah 5 tahun. Ibu hamil: perempuan 10–55 tahun, wajib HPHT, kehamilan tidak lebih dari 42 minggu (bila sudah melahirkan ubah menjadi Ibu Menyusui). Ibu menyusui: wajib nama dan tanggal lahir anak, anak di bawah 2 tahun. NIK ibu balita harus NIK perempuan dan ibu minimal 12 tahun lebih tua. Satu orang hanya boleh terdata di satu instansi; bila NIK/NISN sudah ada di Posyandu atau sekolah lain, Portal menolak dan menyebut instansinya.\n### Bagaimana mengatur alat SIPRES tanpa membuka kotak?\nBuka Pengaturan › Alat absen › Perintah pada alatnya: Ganti Wi-Fi, Buka hotspot pengaturan Wi-Fi, Matikan (siaga) / Aktifkan, Kirim atau Hapus antrean offline, Nyalakan ulang, Perbarui program. Perintah dijalankan alat dalam ±30 detik. Bila Wi-Fi alat gagal lebih dari 3 menit, alat membuka hotspot SIPRES-xxxx sendiri tanpa sandi (namanya tampil di layar); sambungkan HP, pilih Wi-Fi, isi sandinya. Jam aktif alat dan isi layar angka (jam atau jumlah hadir) diatur di bagian Aturan absen kartu.\n### Program alat yang mana yang dipakai?\nCukup satu file: SIPRES.ino dari Pengaturan › Alat absen SIPRES › Unduh program SIPRES.ino. File yang sama dipakai untuk semua alat dan tidak berisi Wi-Fi atau kunci. Upload lewat kabel USB cukup sekali saat memasang alat baru (jangan aktifkan Erase All Flash, agar Wi-Fi dan pasangan alat tetap tersimpan). Pembaruan berikutnya lewat Wi-Fi dari Portal, tanpa kabel dan tanpa Arduino. Panduan lengkap (kabel, kotak akrilik, layar, perintah) ada di tombol Panduan lengkap di halaman yang sama.\n### Bagaimana memasang alat baru?\nUpload SIPRES.ino, nyalakan alat. Di HP sambungkan ke Wi-Fi SIPRES-xxxx (tanpa sandi), pilih Wi-Fi dapur dan isi sandinya. Setelah tersambung, layar alat menampilkan KODE PASANG 6 angka. Buka Alat absen SIPRES › Tambah alat, isi nama dan kode itu, tekan Pasangkan. Layar berubah menjadi ALAT TERPASANG lalu TEMPEL KARTU.\n### Buzzer alat berbunyi terus\nModul buzzer jenis low level trigger. Buka Alat absen SIPRES › Aturan absen kartu › Jenis modul buzzer = Low level trigger, lalu Simpan.\n### Di mana tautan aplikasi BGN (SIPGN, PoP, Core Connect, Tauwascare)?\nDi Beranda, kartu Aplikasi BGN hari ini, sesuai peran Anda: Kepala SPPG, PLO Keuangan (Pengawas Keuangan), PLO Gizi (Pengawas Gizi), Aslap, Koordinator, atau PIC. Tekan Buka untuk membuka aplikasinya, isi di sana, lalu tekan Sudah diisi. Yang belum ditandai mendapat notifikasi: 2 jam sebelum batas (mis. Core Connect menu pukul 16.00), tugas bulanan mulai tanggal 25. Admin dan Kepala SPPG melihat status semua tugas dan riwayat 14 hari di Pengaturan › Tugas aplikasi BGN, dan bisa mengubah daftar, peran, dan jamnya.\n### Berapa batas biaya per porsi dari BGN?\nMenurut Juknis pembiayaan: bahan baku maksimal Rp10.000 dan operasional maksimal Rp3.000 per penerima manfaat per hari (at cost, di luar gaji PLO Keuangan/Gizi). Anggaran memberi peringatan bila biaya per porsi melebihi. Batas ini bisa diubah di Semua pengaturan › Anggaran.\n### Kenapa tempel kartu kedua tidak dicatat pulang?\nTempelan ulang dalam 5 menit dianggap sama. Absen pulang baru diterima 3 jam setelah masuk; sebelum itu layar alat menampilkan jam masuk dan jam pulang paling cepat. Setelah pulang, tempelan dalam 4 jam tidak dibaca sebagai masuk berikutnya. Angka-angka ini diatur Admin di Alat absen SIPRES › Aturan absen kartu. Pulang lebih cepat karena alasan khusus dicatat Koordinator lewat Koreksi kehadiran.\n### Shift Persiapan masuk malam sebelum hari operasional, tercatat hari apa?\nBuka Pengaturan › Shift, pilih shift itu, isi \"Absen shift ini dicatat pada\" = Kerja malam untuk hari operasional berikutnya. Contoh: Persiapan Minggu 19.00–23.30 tercatat sebagai kehadiran Senin. Shift lintas tengah malam (Pengolahan 23.00–06.00) dengan pilihan Hari selesai juga tercatat Senin.\n### Kenapa NIK ditolak saat mengisi data?\nNIK 16 angka memuat tanggal lahir: angka ke-7 sampai ke-12 adalah tanggal-bulan-tahun lahir (DDMMYY); untuk perempuan tanggalnya ditambah 40. Portal menolak NIK yang tidak cocok dengan tanggal lahir atau jenis kelamin yang diisi. Periksa lagi NIK di KK/KTP dan tanggal lahirnya.\n### Apa itu Menu untuk orang tua?\nHalaman bagi PIC sekolah/Posyandu untuk membagikan menu Makan Bergizi Gratis minggu ini (hidangan dan perkiraan energi/protein per hari) ke grup WhatsApp kelas atau Posyandu. Tekan Salin atau Kirim ke WhatsApp.\n### Bagaimana mencoba portal tanpa mengganggu data asli?\nAdmin membuka Pengaturan › Lab uji › Isi data uji (±1–2 menit). Portal membuat 16 akun [UJI] untuk semua peran (relawan, koordinator, Juru Utama Masak, Asisten Lapangan, Administrasi, Kepala SPPG, Pengawas Keuangan, Pengawas Gizi, petugas absen, pemasok, PIC sekolah, PIC Posyandu), jadwal 15 hari, absen 7 hari lalu, izin dan koreksi yang menunggu, periode insentif, menu, ritase, konfirmasi penerimaan, penilaian, pengumuman, pengaduan, dan data gudang. Masuk dengan akun uji di HP lain atau jendela penyamaran. Setelah selesai, tekan Hapus semua data uji; semua data uji dan yang dibuat selama uji ikut terhapus. Data asli tidak diubah.\n### Bagaimana mengatur desain kartu petugas?\nAdmin membuka Pengaturan › Kartu petugas. Pratinjau di atas langsung berubah saat orientasi (landscape/potret), kepala, warna, ornamen, elemen, metode absensi, atau teks belakang diubah. Simpan sebagai template; template bisa disalin, diganti nama, dijadikan bawaan cetak, atau dikembalikan ke awal. Saat membuat PDF di Kehadiran › Kartu petugas, pilih template yang dipakai.\n### Kenapa logo atau foto di kartu/PDF terlihat buram?\nLogo dan foto yang diunggah sebelum versi 1.33 hanya tersimpan versi kecil. Unggah ulang logo di Pengaturan › Profil SPPG (dan logo BGN di Pengaturan › Kartu petugas bila diganti), serta foto di Profil Saya; versi tajamnya disimpan otomatis dan dipakai saat cetak kartu (600 dpi) dan kop surat PDF.\n### Bagaimana absen dengan kartu?\nTempelkan kartu rata ke lingkaran "Tempel kartu" di alat sampai berbunyi. Layar menampilkan nama dan MASUK/PULANG beserta jam.\n### Apa arti bunyi alat?\nSatu bunyi panjang: masuk berhasil. Dua bunyi panjang: pulang berhasil. Dua bunyi pendek: sudah tercatat, belum waktunya pulang, atau absen tersimpan karena internet putus. Tiga bunyi pendek: ditolak — baca alasannya di layar. Satu panjang lalu tiga pendek: kartu belum terdaftar.\n### Internet di alat putus, bagaimana?\nTetap tempel kartu. Absen disimpan di alat dan dikirim otomatis saat internet kembali, dengan jam saat Anda menempel.\n### Kartu saya hilang atau tertinggal\nSegera lapor Admin. Kartu hilang diblokir lalu diganti kartu baru; kartu tertinggal bisa diberi kartu sementara. Sementara itu pakai QR di menu Kehadiran › Kartu absen atau absen lewat aplikasi.\n### Mengapa ditolak "Tidak ada jadwal" atau "Shift 13:00"?\nJadwal Anda hari itu belum dibuat, atau absen dibuka 60 menit sebelum shift. Hubungi Koordinator.\n### Di mana melihat sertifikat dan SOP?\nProfil Saya › Sertifikat saya: hanya sertifikat milik Anda, ditambah SOP yang ditujukan khusus ke divisi Anda (dilipat). Kartu tidak muncul bila keduanya kosong. SOP umum dan poster tetap ada di Pustaka SOP dan bisa ditanyakan ke Sipandai. Admin mengelolanya di Pengaturan › Legalitas & SOP.\n### Bagaimana mengisi ceklis kebersihan dan logbook sampah?\nPetugas kebersihan membuka Profil Saya › Ceklis kebersihan, mencentang tugas yang sudah selesai, menimbang sampah per jenis (kg), lalu Simpan. Bisa diisi ulang di hari yang sama untuk memperbaiki. Divisi pengisi, daftar tugas, dan jenis sampah diatur Admin di Pengaturan › Semua pengaturan.\n### Bagaimana mengatur divisi dan jabatan sesuai struktur SPPG?\nPengaturan › Divisi menampilkan bagan struktur. Tekan Terapkan struktur standar untuk menambahkan kelompok Staf BGN (Pimpinan SPPG, Pengawas Gizi, Pengawas Keuangan), Pengelola Operasional (Admin, Pengawas Lapangan, Head Chef), Operasional Produksi (Persiapan, Pengolahan, Pemorsian), Operasional (Pencucian, Keamanan, Kebersihan), dan Distribusi (Pengemudi, Asisten Pengemudi) beserta jabatan koordinator/petugasnya. Data yang sudah ada tidak dihapus. Daftar standarnya bisa diubah di Pengaturan › Semua pengaturan › Organisasi.\n### Bagaimana membuat pengajuan biaya?\nMenu Insentif › Pengajuan biaya › Buat pengajuan: isi perihal, kategori (mis. Gas, ATK, kebersihan), rincian barang, dan rekening tujuan. Nomor dibuat otomatis. Penanda tangan (Pengawas Keuangan memeriksa, Kepala SPPG menyetujui) mendapat pemberitahuan dan menandatangani dari Dokumen; yang tidak punya akun ditandai tanda tangan basah. Setelah disetujui, Pengawas Keuangan mencatat pembayaran. Urutan penanda tangan diatur di Dokumen › Template › Pengajuan Biaya.\n### Kapan insentif dan sewa dibayar?\nSetiap jenis punya periode sendiri: insentif relawan dan sewa fasilitas per minggu, insentif PIC per dua minggu. Buat periodenya di Insentif › Periode (pilih Untuk dan Siklus), lalu rekap tiap periode dikunci Pengawas Keuangan, disetujui Kepala SPPG, dan dicatat dibayar. Siklus bisa diubah di Pengaturan › Semua pengaturan › Periode bayar.\n### Dari mana angka anggaran harian?\nMenu Insentif › Anggaran: jumlah porsi kecil dan besar hari itu ditambah sampel (bank sampel SPPG dan sampel uji organoleptik per instansi), dikali biaya per porsi dari BGN (bahan baku, sewa fasilitas, operasional). Operasional dipakai dulu untuk insentif relawan dan PIC; sisanya menjadi plafon kebutuhan harian seperti gas, listrik, ATK, dan kebersihan. Biaya per porsi diubah di tabel di bawah halaman itu, sampel per instansi di data instansi.\n### Bagaimana mengisi gizi bahan dengan cepat?\nPerencanaan Menu › Bahan › Lengkapi otomatis mencocokkan nama bahan dengan Tabel Komposisi Pangan Indonesia (TKPI) 2020; periksa pasangannya lalu Simpan. Saat menambah satu bahan, ketik namanya di kotak Cari di TKPI. Target gizi bisa diisi dari Acuan AKG di tab Target & pola.\n### Apa itu inspeksi mandiri SLHS dan grade HACCP?\nInspeksi mandiri memakai checklist resmi SLHS (Lampiran II pedoman sertifikasi BGN): semua butir dianggap sesuai, tandai yang tidak sesuai, skor dihitung otomatis dengan rumus 100 − (total bobot tidak sesuai ÷ pembagi golongan × 100). Grade HACCP A/B/C dihitung dari jumlah temuan major dan minor hasil audit. Keduanya ada di Pengaturan › Mutu & keamanan pangan.\n### Alamat website SPPG apa?\nBuka alamat portal (lihat Pengaturan › Website publik). Tanpa akun langsung tampil website publik; tombol Masuk ada di kanan atas. Di Google cari nama SPPG, mis. \"SPPG\" diikuti nama desa dan kecamatan.\n### Angka di layar kecil alat itu apa?\nLayar angka 4 digit menampilkan jam (titik dua berkedip) dan bergantian jumlah hadir, mis. 32:45 = 32 dari 45 petugas terjadwal sudah masuk. Setelah tempel muncul In (masuk), Out (pulang), atau Err (ditolak); OFF berarti alat sedang tidak tersambung internet.\n### Bagaimana memperbarui program alat tanpa kabel?\nBila ada versi baru, kartu alat di Pengaturan › Alat absen SIPRES menampilkan tombol Perbarui lewat Wi-Fi. Tekan di luar jam absen. Portal menyiapkan programnya, alat mengunduh sendiri ±1–3 menit (layar MEMPERBARUI … %), lalu menyala ulang. Tidak perlu membuka kotak, kabel USB, atau Arduino IDE. Bila gagal, alat tetap memakai program lama.\n### Keterangan di layar alat terlalu cepat hilang\nAtur di Alat absen SIPRES › Aturan absen kartu › Lama tiap layar keterangan (2–15 detik, bawaan 5). Keterangan tampil dua layar, jadi totalnya dua kali angka itu. Kartu berikutnya tetap bisa langsung ditempel; layar langsung berganti. Berlaku untuk alat dengan program 1.4.8 ke atas.\n### Siapa yang membuat jadwal dan mengoreksi absen?\nAdmin dan peran Administrasi membuat/mengubah jadwal (Jadwal › Jadwal minggu: Tambah untuk banyak orang dan hari, Salin minggu lalu, Pilih untuk mengubah banyak jadwal sekaligus) dan memutuskan koreksi. Koordinator melihat jadwal, kehadiran, dan pengajuan divisinya; untuk mengoreksi, ketuk kotak hari di Kehadiran › Rekap lalu Ajukan koreksi. Relawan mengajukan koreksi untuk dirinya dari Jadwal saya (Ajukan koreksi pada hari alfa/terlambat/lupa pulang).\n### Kenapa BAST dan surat jalan sudah bertanda tangan?\nTanda tangan otomatis: saat BAST, surat jalan, formulir, atau dokumen dibuat, tanda tangan pejabat staf yang sudah tersimpan (Kepala SPPG, Asisten Lapangan, Pengawas Gizi, Pengawas Keuangan) langsung terpasang, ditambah stempel pada Kepala SPPG. PIC, kepala sekolah, dan driver tetap menandatangani sendiri. Admin mengatur dan mengunggah tanda tangan/stempel di Pengaturan › Penanda tangan, serta bisa mematikannya.\n### Kartu petugas belum ada fotonya\nBuka kartu orangnya (Kehadiran › Kartu petugas atau Orang › Rincian › Kartu petugas) lalu Unggah pas foto 3×4. Bila tetap tanpa foto, kartu tercetak dengan kotak TEMPEL PAS FOTO 3 × 4 untuk ditempel pas foto cetak. Nama SPPG di antara dua logo dan baris bahasa Inggris diatur di Pengaturan › Kartu petugas › Elemen kartu.\n### Dari mana rekomendasi pengumuman?\nInformasi › Kelola pengumuman menyusun saran dari data 14 hari: relawan sering alfa, terlambat, lupa absen pulang, relawan teladan, PIC yang belum konfirmasi penerimaan, dan pendataan BNBA yang belum sesuai SPS. Tekan Jadikan pengumuman, periksa teksnya, lalu Terbitkan. Teks pengumuman tidak menyebut nama.\n### Bagaimana melaporkan insiden keamanan pangan?\nBuka Profil Saya › Insiden keamanan pangan › Laporkan insiden. Pilih jenis (dugaan keracunan, benda asing, makanan basi, alergi, keluhan, kecelakaan kerja, dll.), ceritakan kejadiannya, dan lampirkan foto bila ada. Kepala SPPG, Pengawas Gizi, ASLAP, dan Admin langsung diberi notifikasi. Pengelola menindaklanjuti di Pengaturan › Mutu & keamanan pangan › Insiden; insiden baru bisa ditutup setelah akar masalah dan tindakan perbaikan diisi. Bila ada yang sakit, utamakan pertolongan dan hubungi fasilitas kesehatan.\n### Apa itu kartu "Perlu ditindaklanjuti hari ini"?\nKartu di Beranda pengelola yang menghitung: relawan yang belum absen padahal shift sudah mulai, instansi yang belum konfirmasi penerimaan (setelah jam pengingat PIC), bahan di bawah stok minimum, pemasok yang belum mengunggah nota, dan insiden yang belum selesai. Isi kartu mengikuti hak Anda. Pengingat yang sama dikirim otomatis ke HP petugas terkait (sekali per kejadian) bila notifikasi diaktifkan; jam dan penerimanya diatur di Pengaturan › Semua pengaturan › Pengingat otomatis.\n### Di mana melihat perkiraan insentif saya?\nDi Beranda (kartu Perkiraan insentif periode berjalan) dan menu Insentif. Relawan: dari hari hadir × tarif. PIC: dari hari yang sudah dikonfirmasi di menu Penerima Manfaat; hari yang belum dikonfirmasi ditampilkan supaya bisa segera dikonfirmasi. Angka ini sementara; yang dibayar mengikuti slip yang sudah disahkan.\n### Apa isi menu Grafik & laporan?\nGrafik 14/30/60 hari sesuai hak Anda (kehadiran, porsi, stok, biaya, kebersihan, nilai rasa), Laporan bulanan satu klik (bisa diunduh Excel atau dicetak/PDF), Buku kas dengan realisasi anggaran per komponen, dan Asisten AI bila sudah diaktifkan Admin.\n### Apa itu SIPANDAI dan apa saja yang bisa ditanyakan?\nSIPANDAI (Sistem Informasi Pendamping AI) adalah asisten di Portal: tekan tombol \"Tanya SIPANDAI\" di pojok layar atau buka kartu SIPANDAI di Beranda. Ada 8 spesialis (Management, Nutrition, Finance, Inventory, HR, Operations, Distribution, Compliance) yang dipilih otomatis dari pertanyaan dan halaman asal; relawan dan PIC hanya bisa menanyakan data dirinya (jadwal, kehadiran, insentif, penerimaan instansinya). Fitur lain: Buat draf (surat, notulen, laporan, pengumuman; surat bisa langsung dijadikan draf surat keluar), Usulan menu dari Bank Menu (diterapkan sebagai draf), Aturan otomatis terjadwal (Kepala/Admin), Riset web dengan tautan sumber, Riwayat & memori, dan Pengetahuan SOP (Admin mengindeks pustaka SOP supaya isinya bisa ditanyakan). Di kotak tanya: tombol + untuk melampirkan foto atau dokumen (PDF, Word, Excel, CSV; maks. 5 MB), pilihan spesialis di sebelah tombol kirim, dan mikrofon untuk bertanya dengan suara (bila peramban mendukung). Setiap jawaban mencantumkan sumbernya; tekan \"Kurang tepat\" bila keliru supaya Admin bisa memperbaiki aturan SIPANDAI.\n### Bagaimana mencetak stiker bungkus alat SIPRES?\nPengaturan › Alat absen SIPRES › Cetak stiker. Isi ukuran luar kotak, pilih kertas A4 dan posisi lubang kabel, lalu Unduh PDF. Cetak dengan setelan Ukuran asli / Actual size (100%), bukan Fit, jenis kertas Photo Paper Glossy, kualitas tinggi. Ukur penggaris 100 mm di bawah halaman: harus tepat 10 cm. Potong di tanda sudut; garis merah putus-putus dilubangi.\n### Bagaimana tarif insentif relawan ditentukan?\nTarif per hari hadir mengikuti jenjang jumlah Penerima Manfaat (PM) pada hari itu dan jabatan relawan. Tabelnya ada di Insentif › Insentif relawan. Pengelola insentif dapat menambah atau mengubah jenjang dan tarif; perubahan berlaku mulai tanggal yang dipilih, dan rekap yang sudah dikunci tidak berubah.\n### Apa itu Pengetahuan SIPANDAI (KIE)?\nKumpulan kartu pengetahuan SPPG: aturan, prosedur, kebijakan, dan pelajaran operasional, masing-masing dengan sumber, bidang, status, dan masa berlaku. Buka SIPANDAI › Pengetahuan. Semua pengguna bisa mencari kartu yang terbuka untuknya. Pengelola bisa menulis kartu, mengunggah dokumen (diambil otomatis menjadi usulan), atau menekan \"Usulkan jadi pengetahuan\" di jawaban SIPANDAI. Usulan baru dipakai SIPANDAI setelah disetujui penyetuju bidangnya (Gizi & mutu: Pengawas Gizi; Keuangan: Pengawas Keuangan; Gudang, operasional, distribusi: Aslap; SDM: Administrasi; Kebijakan: Kepala SPPG; Kepala SPPG dan Admin sebagai cadangan). Jawaban yang memakai kartu menyebut nomornya, mis. [KIE-0001]; ketuk nomor itu untuk melihat isi dan sumbernya.\n### Apa yang dikirim Asisten AI ke Google/Anthropic?\nHanya angka ringkas dan nama menu. Nama orang, NIK, nomor HP, alamat, rekening, dan data penerima manfaat tidak dikirim. Kunci API diisi Admin di Pengaturan › Asisten AI, disimpan di server, dan tidak tampil lagi. Jangan mengirim kunci API lewat chat atau WhatsApp. Saran AI bisa keliru; keputusan tetap di tangan pengelola.\n### Mengapa saya diminta masuk lagi setelah 7 hari?\nSejak 1.42, akun pengelola (Admin, Kepala, Pengawas Keuangan, Pengawas Gizi, Administrasi, dan ASLAP) masuk ulang tiap 7 hari demi keamanan; relawan dan PIC tetap 30 hari. Masuk dengan sidik jari/Face ID membuat langkah ini cepat. Lama sesi diatur di Pengaturan (SESI_HARI_PENGELOLA).\n### Apa itu kartu Kesiapan operasional?\nKartu di Beranda Admin, Kepala SPPG, Asisten Lapangan, dan Administrasi yang memeriksa 7 hari ke depan: jadwal hari operasional (lengkap bila minimal separuh relawan aktif terjadwal), periode insentif relawan dan PIC yang mencakup hari ini, menu ada dan disetujui, ritase distribusi, penanda tangan, alat absen tersambung, dan data uji yang belum dihapus. Titik hijau = siap, kuning = perlu diperhatikan, merah = harus dibereskan. Ketuk barisnya untuk langsung ke halaman yang perlu diisi.\n### Ada berapa database dan apa isinya?\nLima spreadsheet: Database Utama (data induk, akun, pengaturan), Database Menu (bahan, resep, menu), Database Penerima Manfaat (BNBA, porsi, penerimaan, SPS, ritase), Database Operasional (jadwal, absen, izin, insentif, gudang, dokumen), dan Database Audit & Arsip (catatan perubahan dan galat). Data lama di atas 90 hari pindah ke Arsip per tahun. Setiap berkas punya lembar Petunjuk (arti kolom dan warna) dan Ringkasan (angka dan grafik). Semua dicadangkan tiap malam pukul 23.30.\n### Alat absen panas karena menyala 24 jam\nSejak program 1.4.9 alat tidur sendiri saat tidak ada shift menurut Jadwal: layar mati, angka paling redup, Wi-Fi hemat daya, dan prosesor diperlambat, sehingga alat tetap dingin. Alat bangun otomatis 60 menit sebelum shift mulai dan tetap menyala 60 menit sesudah shift selesai (bisa diubah). Saat tidur kartu tetap terbaca: tempelkan saja, layar menyala lagi 1 menit; tekan sebentar tombol BOOT juga menyalakan layar. Atur di Alat absen SIPRES › Aturan absen kartu. Pasang juga alat di tempat berangin, jangan di dalam kotak tertutup rapat atau terkena matahari langsung.\n### Label ompreng berapa per lembar?\nLabel ukuran KTP (85,6 × 54 mm) muat 10 per lembar, baik A4 maupun F4. Buka Dokumen › Formulir cetak › Label ompreng, pilih kertas, berwarna atau hitam putih, dan jumlah lembar per jam batas konsumsi. Untuk ratusan ompreng, cetak 1 lembar hitam putih lalu fotokopi sesuai kebutuhan (jumlah ompreng ÷ 10). Kotak pengaduan diambil dari Profil SPPG › Kontak & media sosial.\n### Layar alat menampilkan MEMPERBARUI\nAdmin sedang memperbarui program alat lewat Wi-Fi (±1–3 menit). Jangan cabut daya; sementara itu absen dengan QR atau aplikasi.\n' +
      '## PIC sekolah dan Posyandu\n### Bagaimana mendata penerima manfaat?\nPenerima Manfaat › Pendataan › Tambah penerima. Pilih kelas atau kelompok; isian menyesuaikan.\n### Mengapa data tidak bisa diubah?\nPendataan sedang dikunci, jadi data hanya bisa dilihat. Admin membuka pendataan ulang bila ada perubahan, misalnya balita yang sudah lewat usia atau siswa yang lulus.\n### Bagaimana mengunduh formulir dan Excel?\nDi Pendataan: Unduh formulir (PDF) untuk ditandatangani, dan Unduh Excel untuk berkas impor BNBA.\n### Bagaimana konfirmasi penerimaan makanan?\nPenerima Manfaat › Konfirmasi penerimaan, isi jam tiba dan jumlah porsi, lalu simpan.\n' +
      '## Lainnya\n### Bagaimana memeriksa keaslian dokumen?\nBuka Cek dokumen, lalu masukkan kode verifikasi di bagian bawah dokumen atau pindai QR-nya.\n### Bagaimana alur perencanaan menu?\n1) **Bahan**: satuan beli, gizi per 100 g, harga. 2) **Bank menu**: hidangan berisi bahan + gram porsi kecil/besar. 3) **Paket**: 6 komponen jadi menu sehari. 4) **Kalender**: paket di tanggal, diajukan Pengawas Gizi, disetujui Kepala. 5) **Kebutuhan & belanja**: gram × jumlah porsi + cadangan − stok. 6) **Gudang**: pesan, terima, catat keluar. Kotak "Alur menu" di atas halaman Perencanaan Menu menunjukkan langkah mana yang sedang dibuka.\n### Hitungan kebutuhan bahan kurang pas, bisa diisi sendiri?\nBisa. Di Perencanaan Menu › Kebutuhan & belanja, pilih satu hari atau satu minggu, lalu ketuk **Isi sendiri**. Isi jumlah total (satuan beli) untuk bahan yang ingin diganti, atau tambah bahan yang tidak ada di resep. Kosongkan untuk kembali ke hitungan otomatis. Daftar belanja dan Excel memakai angka isian sendiri; angka otomatis tetap ditampilkan sebagai pembanding.\n### Ada nama bahan atau hidangan kembar, bagaimana merapikannya?\nBuka Bahan › **Periksa** atau Bank Menu › **Periksa & rapikan**. Portal menampilkan kemungkinan kembar, gizi yang tidak wajar, dan hidangan tanpa bahan. Pilih nama yang dipakai lalu **Gabungkan**: resep, harga, stok, pesanan, paket, dan kalender ikut pindah; yang lain dinonaktifkan (tidak dihapus).\n### Bagaimana melapor kendala atau meminta barang ke gudang?\nDi Profil Saya › Kendala & kebutuhan barang. **Lapor kendala** untuk alat rusak, listrik/air/gas, kendaraan, bahan, atau petugas kurang (pengelola langsung diberi tahu). **Ajukan barang** untuk meminta barang dari gudang; petugas gudang menyetujui lalu menekan Serahkan, dan stok berkurang otomatis. Masalah keamanan pangan tetap dilaporkan sebagai insiden.\n### Bagaimana mencatat alergi penerima manfaat?\nPenerima Manfaat › **Alergi**: pilih instansi, ketuk nama, centang alerginya (telur, susu, kacang, kedelai, ikan, udang & hasil laut, gandum, atau lainnya). Di menu Hari ini dan halaman Alergi, dapur melihat siapa yang perlu menu pengganti bila menu hari itu mengandung alergennya.\n### Bagaimana pendataan ulang setiap tahun ajaran baru?\nAdmin membuka Penerima Manfaat › **Tahun ajaran** › Mulai pendataan ulang (mis. 2027/2028) dan memberi batas tanggal. PIC tiap sekolah menandai siswa **Tetap** (otomatis naik kelas) atau **Lulus/Pindah/Berhenti**; siswa baru ditambahkan lewat Pendataan seperti biasa. Saat ditutup, siswa yang belum dikonfirmasi boleh tetap menerima atau ditandai tidak menerima.\n### Sertifikat kok berbentuk surat?\nSejak 1.48, dokumen berjudul atau berjenis sertifikat dicetak berbentuk sertifikat: A4 mendatar, berbingkai, nama besar di tengah, tanda tangan, stempel, dan QR keaslian. Warna bingkai bisa diatur di pengaturan SERTIFIKAT_WARNA dan SERTIFIKAT_AKSEN.\n### Di mana panduan singkat untuk tiap peran?\nProfil Saya › **Panduan singkat peran Anda** (atau buka #/panduan). Satu halaman per peran: tugas di portal dan yang dikerjakan setiap hari. Bisa dicetak dan ditempel.\n### Bagaimana mengatur tanda tangan, QR, dan stempel di dokumen?\nBuka Pengaturan › Penanda tangan › Tampilan pada dokumen. Keterangan “Ditandatangani digital” di bawah tanda tangan bisa dimatikan (bawaan mati). Tanda keaslian di kaki dokumen bisa dipilih: kode verifikasi + QR, QR saja, kode saja, atau tidak ada. Ukuran stempel diatur dalam mm (stempel bulat dinas umumnya 38–40 mm). Logo kop (BGN, SPPG, yayasan) dipilih di Pengaturan › Kop surat.\n### Ke mana menyampaikan keluhan atau saran?\nHalaman Pengaduan (tanpa akun), atau hubungi Admin.',
    en: '## Signing in\n### How do I sign in?\nUse your phone number (or NIK) and the password from the Admin. On first sign-in you will be asked to change your password.\n### I forgot my password\nTap "Forgot password?" on the sign-in page and contact the Admin on WhatsApp. The Admin will give you a temporary password.\n### How do I sign in with fingerprint or Face ID?\nSign in once with your password, open My Profile › App on this phone › Enable fingerprint / Face ID. Next time just tap "Sign in with fingerprint / Face ID". This works per phone.\n' +
      '## App on your phone\n### How do I install the app?\nOpen My Profile › App on this phone › Install app. On iPhone: open the portal in Safari, tap Share, then Add to Home Screen.\n### Do I have to download again for every update?\nNo. The app always uses the latest version. If a new version arrives while the app is open, a Reload button appears.\n### How do I turn on notifications?\nMy Profile › App on this phone › Enable notifications, then allow. You can turn them off at any time.\n### What is the bell icon?\nThe bell next to your profile photo lists things that need your action and the latest announcements. The red number shows how many are unread.\n### How do I change the language?\nChoose ID or EN on the sign-in page, the website, or My Profile.\n' +
      '## Volunteers\n### How do I record attendance?\nThere are three ways with the same result: (1) tap your staff card on the SIPRES device, (2) show the QR on the back of the card to the security officer, or (3) check in with the app at the kitchen (location + selfie). Checking in one way and out another still counts as one shift.\n### Where are my schedule and wages?\nThe Schedule menu for shifts; Wages & Incentives for approved summaries and slips.\n' +
      '## Staff card & SIPRES device\n### How do I check in with my card?\nHold the card flat on the "Tap card" circle until it beeps. The screen shows your name and IN/OUT with the time.\n### What do the beeps mean?\nOne long beep: success. Two short beeps: attention (e.g. tap again to leave early, or saved offline). Three short beeps: rejected — read the reason on the screen.\n### The device has no internet\nKeep tapping. The attendance is stored on the device and sent automatically when the internet returns, with the time you tapped.\n### My card is lost or left at home\nTell the Admin right away. A lost card is blocked and replaced; a forgotten card can get a temporary card. Meanwhile use the QR in Attendance › My card or check in with the app.\n### Why "No schedule" or "Shift 13:00"?\nYour schedule for the day has not been created, or check-in opens 60 minutes before the shift. Contact your Coordinator.\n### Where can I see certificates and SOPs?\nMy Profile › Certificates & SOPs: your food safety certificate and the SOPs/technical guidelines for your division. The Admin manages them in Settings › Legal & SOP.\n### What is the SPPG website address?\nOpen the portal address (see Settings › Public website). Without an account the public website opens; the Sign in button is at the top right. On Google search for the SPPG name, e.g. \"SPPG\" followed by the village and district.\n### What is the small number display?\nThe 4-digit display shows the time (blinking colon) and alternates with the attendance count, e.g. 32:45 = 32 of 45 scheduled staff have checked in. After a tap it shows In, Out or Err (rejected); OFF means the device is offline.\n### The device shows UPDATING\nThe Admin is updating the device program over Wi-Fi (about 1–3 minutes). Do not unplug it; meanwhile use the QR or the app.\n' +
      '## School and Posyandu PICs\n### How do I register beneficiaries?\nBeneficiaries › Registration › Add beneficiary. Choose the class or group; the form adapts.\n### Why can\'t I edit the data?\nRegistration is locked, so data can only be viewed. The Admin opens re-registration when changes are needed, for example toddlers who have aged out or students who graduated.\n### How do I download the form and Excel file?\nIn Registration: Download form (PDF) to be signed, and Download Excel for the BNBA import file.\n### How do I confirm a meal delivery?\nBeneficiaries › Confirm delivery, enter the arrival time and number of portions, then save.\n' +
      '## Other\n### How do I verify a document?\nOpen Verify document and enter the verification code printed at the bottom of the document, or scan its QR code.\n### Where can I send complaints or suggestions?\nThe Complaints page (no account needed), or contact the Admin.'
  };
  HAL.judul = { syarat: 'Syarat & Ketentuan', privasi: 'Kebijakan Privasi', bantuan: 'Bantuan & FAQ' };
  P.HALAMAN_BAWAAN = HAL;

  /** Teks bertanda sederhana: ## judul, ### pertanyaan (FAQ, bisa dibuka), - butir, **tebal**. */
  function teksHalaman(md, faq) {
    var tebal = function (s) { return String(s || '').split('**').map(function (y, i) { return i % 2 ? '<b>' + esc(y) + '</b>' : esc(y); }).join(''); };
    var h = '', daftar = false, tanya = null;
    var tutupDaftar = function () { if (daftar) { h += '</ul>'; daftar = false; } };
    var tutupTanya = function () { if (tanya !== null) { h += '</div></details>'; tanya = null; } };
    String(md || '').replace(/\r/g, '').split('\n').forEach(function (l) {
      if (/^## /.test(l)) { tutupDaftar(); tutupTanya(); h += '<h2>' + tebal(l.slice(3)) + '</h2>'; }
      else if (/^### /.test(l)) { tutupDaftar(); tutupTanya(); if (faq) { tanya = l; h += '<details class="faq"><summary>' + tebal(l.slice(4)) + '</summary><div>'; } else h += '<h3>' + tebal(l.slice(4)) + '</h3>'; }
      else if (/^[-•] /.test(l)) { if (!daftar) { h += '<ul>'; daftar = true; } h += '<li>' + tebal(l.slice(2)) + '</li>'; }
      else if (l.trim()) { tutupDaftar(); h += '<p>' + tebal(l) + '</p>'; }
      else tutupDaftar();
    });
    tutupDaftar(); tutupTanya();
    return h;
  }
  P.teksHalaman = teksHalaman;

  function halaman(jenis) {
    var b = P.bahasa(), T = P.t;
    bingkai('<div class="kerangka"></div><div class="kerangka"></div>');
    P.api('halaman', { jenis: jenis, bahasa: b }).then(function (r) {
      var adm = r.kontakAdmin, s = r.sppg || {};
      var kontak = [s.nama, s.alamat, s.telepon ? 'Telp. ' + P.hpTampil(s.telepon) : '', s.email, adm ? 'Admin: ' + adm.nama + ' (WhatsApp ' + P.hpTampil(adm.hp) + ')' : ''].filter(Boolean).join(' · ');
      var md = (r.teks || HAL[jenis][b] || HAL[jenis].id).replace(/\{sppg\}/g, s.nama || 'SPPG').replace(/\{kontak\}/g, kontak).replace(/\{yayasan\}/g, s.yayasan || '');
      var h = '<article class="kartu halaman-hukum"><h1>' + esc(T(HAL.judul[jenis])) + '</h1>' + (r.tanggal && jenis !== 'bantuan' ? '<p class="mute kecil">' + esc(T('Berlaku sejak')) + ' ' + esc(P.tglIndo(r.tanggal)) + '</p>' : '') + teksHalaman(md, jenis === 'bantuan') + '</article>';
      if (jenis === 'bantuan') h = '<div class="kartu bantuan-kontak"><h2 style="margin-top:0">' + esc(T('Butuh bantuan?')) + '</h2>' +
        (adm ? '<a class="btn utama" target="_blank" rel="noopener" href="https://wa.me/' + esc(adm.hp) + '?text=' + encodeURIComponent((b === 'en' ? 'Hello ' : 'Halo ') + adm.nama + ', ' + (b === 'en' ? 'I need help with the ' : 'saya butuh bantuan tentang Portal ') + (s.nama || 'SPPG') + '.') + '">' + esc(T('Hubungi Admin lewat WhatsApp')) + '</a>' : '') +
        '<a class="btn" href="#/adu">' + esc(T('Pengaduan')) + '</a><a class="btn" href="#/cek">' + esc(T('Cek dokumen')) + '</a></div>' + h.replace('<h1>' + esc(T(HAL.judul.bantuan)) + '</h1>', '<h1>' + esc(T('Pertanyaan yang sering diajukan')) + '</h1>');
      var wi = $('.publik-isi'); if (wi) wi.innerHTML = h + kakiHukum(); // halaman sudah ditinggalkan → abaikan
    }, function () {
      // Tetap tampil walau server tidak terjangkau.
      var wg = $('.publik-isi'); if (wg) wg.innerHTML = '<article class="kartu halaman-hukum"><h1>' + esc(T(HAL.judul[jenis])) + '</h1>' + teksHalaman((HAL[jenis][b] || HAL[jenis].id).replace(/\{sppg\}/g, (P.S.status || {}).nama || 'SPPG').replace(/\{kontak\}/g, 'Admin SPPG').replace(/\{yayasan\}/g, ''), jenis === 'bantuan') + '</article>' + kakiHukum();
    });
  }
  function kakiHukum() {
    var T = P.t;
    return '<footer class="kaki-hukum"><a href="#/syarat">' + esc(T('Syarat & Ketentuan')) + '</a><a href="#/privasi">' + esc(T('Kebijakan Privasi')) + '</a><a href="#/bantuan">' + esc(T('Bantuan')) + '</a>' + tombolBahasa() + '</footer>' + (P.kredit ? P.kredit() : '');
  }
  P.kakiHukum = kakiHukum;
  /** Bingkai halaman publik; bila sudah masuk, tombol kembali ke portal. */
  function bingkai(isi) {
    if (P.bingkaiPublik) return P.bingkaiPublik(isi);
    P.app.innerHTML = '<div class="publik"><main class="publik-isi">' + isi + '</main></div>';
  }
  ['syarat', 'privasi', 'bantuan'].forEach(function (j) { P.PUBLIK[j] = function () { halaman(j); }; });

  // ================= APLIKASI TERPASANG (PWA) =================
  var tawaranPasang = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); tawaranPasang = e; segarkanKartu(); });
  window.addEventListener('appinstalled', function () { tawaranPasang = null; P.toast(P.t('Sudah terpasang sebagai aplikasi')); segarkanKartu(); });
  function terpasang() { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; }
  function iPhone() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  P.pasangAplikasi = function () {
    if (tawaranPasang) { tawaranPasang.prompt(); tawaranPasang.userChoice.then(function () { tawaranPasang = null; segarkanKartu(); }); return; }
    var en = P.bahasa() === 'en';
    P.lembar({ judul: P.t('Pasang aplikasi'), isi: iPhone() ?
      '<ol class="langkah"><li>' + (en ? 'Open this portal in <b>Safari</b>.' : 'Buka portal ini di <b>Safari</b>.') + '</li><li>' + (en ? 'Tap the <b>Share</b> button (square with arrow).' : 'Tekan tombol <b>Bagikan</b> (kotak dengan panah ke atas).') + '</li><li>' + (en ? 'Choose <b>Add to Home Screen</b>, then <b>Add</b>.' : 'Pilih <b>Tambah ke Layar Utama</b>, lalu <b>Tambah</b>.') + '</li></ol>' :
      '<ol class="langkah"><li>' + (en ? 'Open this portal in <b>Chrome</b>.' : 'Buka portal ini di <b>Chrome</b>.') + '</li><li>' + (en ? 'Tap the <b>⋮</b> menu at the top right.' : 'Tekan menu <b>⋮</b> di kanan atas.') + '</li><li>' + (en ? 'Choose <b>Install app</b> or <b>Add to Home screen</b>.' : 'Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.') + '</li></ol>' +
      '<p class="kecil mute">' + (en ? 'Updates install automatically; you never need to download again.' : 'Pembaruan masuk otomatis; tidak perlu mengunduh ulang.') + '</p>' });
  };

  /** Service worker: aplikasi bisa dipasang & dibuka cepat; Firebase memakai service worker yang sama. */
  var swDaftar = null;
  function daftarSW() {
    if (!('serviceWorker' in navigator) || location.protocol !== 'https:' && location.hostname !== 'localhost') return Promise.resolve(null);
    if (swDaftar) return swDaftar;
    var fb = (P.S.status || {}).firebase;
    var url = 'sw.js?v=' + encodeURIComponent(P.VERSI) + (fb ? '&fb=' + encodeURIComponent(JSON.stringify(fb.config)) : '');
    swDaftar = navigator.serviceWorker.register(url, { scope: './' }).catch(function () { return null; });
    return swDaftar;
  }
  P.daftarSW = daftarSW;

  /** Pembaruan otomatis: periksa versi.json saat dibuka, kembali dari latar, dan tiap 15 menit. */
  var spandukTampil = false;
  function periksaVersi() {
    if (spandukTampil || !window.fetch) return;
    fetch('versi.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
      if (!v || !v.versi || bandingVersi(v.versi, P.VERSI) <= 0) return;
      spandukTampil = true;
      var d = document.createElement('div');
      d.className = 'spanduk-versi'; d.setAttribute('role', 'status');
      d.innerHTML = '<span>' + esc(P.t('Versi baru tersedia.')) + (v.catatan ? ' <span class="mute">' + esc(v.catatan) + '</span>' : '') + '</span><button class="btn kecil utama" id="sv_muat">' + esc(P.t('Muat ulang')) + '</button>';
      document.body.appendChild(d);
      $('#sv_muat').onclick = function () { muatUlangBersih(); };
      if (v.wajib) setTimeout(muatUlangBersih, 4000);
    }).catch(function () {});
  }
  /** Bandingkan nomor versi seperti 2026.12.24-10 dan 2026.12.24-9 secara angka. */
  function bandingVersi(a, b) {
    var x = String(a).split(/\D+/).map(Number), y = String(b).split(/\D+/).map(Number);
    for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
    return 0;
  }
  P.bandingVersi = bandingVersi;
  function muatUlangBersih() {
    var lanjut = function () { location.reload(); };
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update().then(lanjut, lanjut); else lanjut(); }, lanjut); else lanjut();
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') periksaVersi(); });
  setInterval(periksaVersi, 15 * 60000);
  window.addEventListener('load', function () { setTimeout(function () { daftarSW(); periksaVersi(); }, 2500); });

  // ================= SIDIK JARI / FACE ID =================
  function b64u(buf) { var s = ''; new Uint8Array(buf).forEach(function (b) { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function dariB64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function acakBytes(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return a; }
  function bioData() { try { return JSON.parse(P.simpan.get('bio') || 'null'); } catch (e) { return null; } }
  P.bioBisa = function () {
    if (!window.PublicKeyCredential || !PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) return Promise.resolve(false);
    return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(function () { return false; });
  };
  function namaPerangkat() {
    var u = navigator.userAgent, m = u.match(/\(([^)]+)\)/), x = m ? m[1].split(';').map(function (y) { return y.trim(); }) : [];
    var hp = x.filter(function (y) { return !/^(Linux|U|wv|K|Mobile|Android \d.*|X11)$/i.test(y) && !/^Android/.test(y); })[0] || '';
    return ((/iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'Perangkat') + (hp && !/iPhone|iPad|Windows|Macintosh/.test(hp) ? ' ' + hp : '')).slice(0, 60);
  }
  P.bioAktifkan = function () {
    var s = P.S.sesi;
    return navigator.credentials.create({ publicKey: {
      challenge: acakBytes(32), rp: { name: 'Portal SPPG', id: location.hostname },
      user: { id: acakBytes(16), name: s.akun.login || s.orang.nama, displayName: s.orang.nama },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000, attestation: 'none'
    } }).then(function (c) {
      var cred = b64u(c.rawId), nama = namaPerangkat();
      return P.api('bioDaftar', { cred_id: cred, nama: nama }).then(function (r) {
        P.simpan.set('bio', JSON.stringify({ cred: cred, rahasia: r.rahasia, id: r.id, nama: s.orang.panggilan || s.orang.nama, login: s.akun.login }));
        return r;
      });
    });
  };
  P.bioMatikan = function () {
    var b = bioData(); P.simpan.del('bio');
    return b && b.id ? P.api('perangkatHapus', { id: b.id }).catch(function () {}) : Promise.resolve();
  };
  /** Dipanggil dari halaman masuk. */
  P.bioMasuk = function () {
    var b = bioData(); if (!b) return Promise.reject({ pesan: P.bahasa() === 'en' ? 'Fingerprint/Face ID is not enabled on this phone.' : 'Sidik jari/Face ID belum diaktifkan di HP ini.' });
    return navigator.credentials.get({ publicKey: { challenge: acakBytes(32), rpId: location.hostname, allowCredentials: [{ type: 'public-key', id: dariB64u(b.cred), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } })
      .then(function () { return P.api('bioMasuk', { cred_id: b.cred, rahasia: b.rahasia, perangkat: namaPerangkat() }); })
      .catch(function (e) {
        if (e && e.kode === 'MASUK') P.simpan.del('bio');
        throw e && e.pesan ? e : { pesan: P.bahasa() === 'en' ? 'Verification was cancelled or failed. Sign in with your password.' : 'Verifikasi dibatalkan atau gagal. Masuk dengan kata sandi.' };
      });
  };
  P.MASUK = P.MASUK || [];
  P.MASUK.push(function (selesai) {
    var b = bioData(), wadah = $('#bio_masuk');
    if (!wadah) return;
    if (!b) { wadah.innerHTML = ''; return; }
    P.bioBisa().then(function (ok) {
      if (!ok) return;
      wadah.innerHTML = '<div class="atau"><span>' + esc(P.t('atau')) + '</span></div><button type="button" class="btn penuh besar bio-tombol" id="bio_b">' + SIDIK + ' ' + esc(P.t('Masuk dengan sidik jari / Face ID')) + '</button>' +
        '<p class="kecil mute" style="text-align:center;margin:6px 0 0">' + esc(b.nama || '') + '</p>';
      $('#bio_b').onclick = function () {
        var t = this; P.sibuk(t, true);
        P.bioMasuk().then(function (r) { selesai(r); }, function (e) { P.sibuk(t, false); var p = $('#psn'); if (p) p.innerHTML = '<div class="pesan galat" role="alert">' + esc(e.pesan) + '</div>'; if (!bioData()) wadah.innerHTML = ''; });
      };
    });
  });
  var SIDIK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 11c0 3.5-1 6.5-3 9"/><path d="M8.5 7.5A5 5 0 0 1 17 11c0 2.5-.4 4.9-1.2 7"/><path d="M5 9.5A8 8 0 0 1 19.5 8"/><path d="M5.5 15c.4-1.3.5-2.6.5-4a6 6 0 0 1 .7-2.8"/><path d="M12 15.5c-.3 1.6-.9 3.1-1.7 4.5"/><path d="M14.7 14c-.1 2.4-.6 4.6-1.5 6.5"/></svg>';

  // ================= NOTIFIKASI (FIREBASE) =================
  var fbMuat = null;
  function muatFirebase() {
    if (fbMuat) return fbMuat;
    var muat = function (src) { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { gagal({ pesan: 'Gagal memuat Firebase.' }); }; document.head.appendChild(s); }); };
    var v = '10.12.2';
    fbMuat = muat('https://www.gstatic.com/firebasejs/' + v + '/firebase-app-compat.js').then(function () { return muat('https://www.gstatic.com/firebasejs/' + v + '/firebase-messaging-compat.js'); }).then(function () {
      var fb = (P.S.status || {}).firebase;
      if (!window.firebase.apps.length) window.firebase.initializeApp(fb.config);
      var m = window.firebase.messaging();
      m.onMessage(function (p) {
        var n = p.notification || {}, url = (p.data || {}).url || '';
        P.toast((n.title ? n.title + ': ' : '') + (n.body || ''));
        if (Notification.permission === 'granted') daftarSW().then(function (reg) { if (reg) reg.showNotification(n.title || 'Portal SPPG', { body: n.body || '', icon: 'ikon-192.png', badge: 'ikon-96.png', data: { url: url } }); });
      });
      return m;
    });
    return fbMuat;
  }
  P.notifBisa = function () { return !!((P.S.status || {}).firebase && 'Notification' in window && 'serviceWorker' in navigator && window.PushManager); };
  P.notifAktif = function () { return P.simpan.get('notif') === 'ya' && window.Notification && Notification.permission === 'granted'; };
  P.notifAktifkan = function () {
    var fb = P.S.status.firebase;
    return Notification.requestPermission().then(function (izin) {
      if (izin !== 'granted') throw { pesan: P.bahasa() === 'en' ? 'Notification permission was not granted. Allow it in the browser/phone settings.' : 'Izin notifikasi tidak diberikan. Izinkan di pengaturan peramban/HP.' };
      return Promise.all([muatFirebase(), daftarSW()]);
    }).then(function (x) {
      if (!x[1]) throw { pesan: 'Service worker tidak aktif.' };
      return x[0].getToken({ vapidKey: fb.vapid, serviceWorkerRegistration: x[1] });
    }).then(function (token) {
      if (!token) throw { pesan: 'Token notifikasi tidak didapat.' };
      P.simpan.set('notif', 'ya'); P.simpan.set('notif_token', token);
      return P.api('notifDaftar', { token: token, nama: namaPerangkat(), asal: location.href.split('#')[0] });
    });
  };
  P.notifMatikan = function () {
    var token = P.simpan.get('notif_token'); P.simpan.del('notif'); P.simpan.del('notif_token');
    var hapus = P.api('notifHapus', { token: token || '' }).catch(function () {});
    if (!(P.S.status || {}).firebase) return hapus;
    return muatFirebase().then(function (m) { return m.deleteToken().catch(function () {}); }, function () {}).then(function () { return hapus; });
  };
  // Perbarui token diam-diam saat aplikasi dibuka (token bisa berganti).
  window.addEventListener('load', function () { setTimeout(function () { if (P.S.sesi && P.notifBisa() && P.notifAktif()) P.notifAktifkan().catch(function () {}); }, 6000); });

  // ================= PENGATURAN PRIBADI: akun, notifikasi, aplikasi di HP ini (1.32) =================
  var kartuWadah = null, kartuBagian = 'akun';
  function segarkanKartu() { if (kartuWadah && document.body.contains(kartuWadah)) gambarKartu(kartuWadah, kartuBagian); }
  function gambarKartu(w, bagian) {
    kartuWadah = w; kartuBagian = bagian;
    var T = P.t, en = P.bahasa() === 'en', bio = bioData(), fb = P.notifBisa();
    P.bioBisa().then(function (bioOk) {
      var h = '';
      if (bagian === 'akun') h = '<div class="item-ap"><div><b>' + (en ? 'Fingerprint / Face ID' : 'Sidik jari / Face ID') + '</b><span class="kecil mute">' + (bioOk ? (bio ? (en ? 'On. Sign in without a password on this phone.' : 'Aktif. Masuk tanpa kata sandi di HP ini.') : (en ? 'Sign in with your fingerprint or face on this phone.' : 'Masuk memakai sidik jari atau wajah di HP ini.')) : (en ? 'Not available on this device/browser.' : 'Tidak tersedia di perangkat/peramban ini.')) + '</span></div>' +
          (bioOk ? '<button class="btn' + (bio ? '' : ' utama') + '" id="ap_bio">' + esc(T(bio ? 'Matikan sidik jari / Face ID' : 'Aktifkan sidik jari / Face ID')) + '</button>' : '') + '</div><div id="ap_prk"></div>';
      if (bagian === 'notif') h = '<div class="item-ap"><div><b>' + (en ? 'Push notifications' : 'Notifikasi di HP') + '</b><span class="kecil mute">' + (fb ? (P.notifAktif() ? (en ? 'On for this phone.' : 'Aktif di HP ini.') : (en ? 'Get notices about tasks, signatures, slips, and announcements.' : 'Terima pemberitahuan tugas, tanda tangan, slip, dan pengumuman.')) : (en ? 'Not set up by the Admin yet.' : 'Belum diatur Admin (Pengaturan › Aplikasi).')) + '</span></div>' +
          (fb ? '<div class="baris" style="gap:6px">' + (P.notifAktif() ? '<button class="btn" id="ap_uji">' + esc(T('Kirim notifikasi uji')) + '</button><button class="btn" id="ap_notif">' + esc(T('Matikan notifikasi')) + '</button>' : '<button class="btn utama" id="ap_notif">' + esc(T('Aktifkan notifikasi')) + '</button>') + '</div>' : '') + '</div>';
      if (bagian === 'hp') h = '<div class="item-ap"><div><b>' + esc(terpasang() ? T('Sudah terpasang sebagai aplikasi') : T('Pasang aplikasi')) + '</b><span class="kecil mute">' + (en ? 'Opens like a normal app. Updates arrive automatically; no need to download again.' : 'Terbuka seperti aplikasi biasa. Pembaruan masuk otomatis, tidak perlu unduh ulang.') + '</span></div>' +
          (terpasang() ? '<span class="lencana hijau">✓</span>' : '<button class="btn utama" id="ap_pasang">' + esc(T('Pasang aplikasi')) + '</button>') + '</div>' +
        '<div class="item-ap"><div><b>' + esc(T('Versi')) + ' ' + esc(P.VERSI) + '</b><span class="kecil mute">' + (en ? 'Server ' : 'Server ') + esc(P.S.versiServer || '-') + '</span></div><button class="btn" id="ap_muat">' + esc(T('Muat ulang')) + '</button></div>';
      w.innerHTML = h;
      var ps = $('#ap_pasang', w); if (ps) ps.onclick = P.pasangAplikasi;
      var mu = $('#ap_muat', w); if (mu) mu.onclick = function () { location.reload(); };
      var bb = $('#ap_bio', w); if (bb) bb.onclick = function () {
        P.sibuk(bb, true);
        (bio ? P.bioMatikan() : P.bioAktifkan()).then(function () { P.toast(bio ? (en ? 'Turned off.' : 'Dimatikan.') : (en ? 'Enabled. Next time sign in with your fingerprint/Face ID.' : 'Aktif. Lain kali masuk dengan sidik jari/Face ID.')); gambarKartu(w, bagian); },
          function (e) { P.sibuk(bb, false); P.galat(e && e.pesan ? e : { pesan: (en ? 'Could not enable: ' : 'Tidak bisa diaktifkan: ') + (e && e.message || e) }); });
      };
      var nb = $('#ap_notif', w); if (nb) nb.onclick = function () {
        P.sibuk(nb, true);
        (P.notifAktif() ? P.notifMatikan() : P.notifAktifkan()).then(function () { gambarKartu(w, bagian); }, function (e) { P.sibuk(nb, false); P.galat(e && e.pesan ? e : { pesan: String(e && e.message || e) }); });
      };
      var ub = $('#ap_uji', w); if (ub) ub.onclick = function () { P.sibuk(ub, true); P.api('notifUji').then(function () { P.sibuk(ub, false); P.toast(en ? 'Sent. Check your phone.' : 'Terkirim. Periksa HP Anda.'); }, function (e) { P.sibuk(ub, false); P.galat(e); }); };
      if (bagian === 'akun') P.api('perangkatSaya').then(function (d) {
        var el = $('#ap_prk', w); if (!el) return;
        el.innerHTML = '<h3 style="margin:14px 0 6px">' + esc(T('Perangkat yang terhubung')) + '</h3>' + (d.length ? '<div class="daftar">' + d.map(function (x) {
          return '<div class="item"><span class="t"><b>' + esc(x.nama || '-') + '</b><span>' + (x.jenis === 'BIO' ? (en ? 'Fingerprint/Face ID' : 'Sidik jari/Face ID') : (en ? 'Notifications' : 'Notifikasi')) + (x.terakhir ? ' · ' + esc(x.terakhir) : '') + '</span></span><button class="btn kecil" data-cabut="' + esc(x.id) + '">' + esc(T('Putuskan')) + '</button></div>';
        }).join('') + '</div>' : '<p class="kecil mute">' + (en ? 'No devices yet.' : 'Belum ada perangkat (sidik jari atau notifikasi) yang terhubung.') + '</p>');
        $$('[data-cabut]', el).forEach(function (b) { b.onclick = function () { P.sibuk(b, true); P.api('perangkatHapus', { id: b.dataset.cabut }).then(function () { var bd = bioData(); if (bd && bd.id === b.dataset.cabut) P.simpan.del('bio'); gambarKartu(w, bagian); }, function (e) { P.sibuk(b, false); P.galat(e); }); }; });
      }, function () {});
    });
  }
  P.kartuAplikasi = gambarKartu;

  // ================= NADA & GETAR NOTIFIKASI DALAM APLIKASI (1.32) =================
  // Bunyi saat ada notifikasi baru ketika aplikasi sedang dibuka. Nada notifikasi HP (saat aplikasi tertutup) mengikuti pengaturan HP.
  var NADA = { bawaan: ['Bawaan', [[880, 0, .12], [1320, .13, .18]]], lonceng: ['Lonceng', [[1046, 0, .5], [1568, 0, .5]]], ketuk: ['Ketukan', [[660, 0, .06], [660, .12, .06]]], naik: ['Naik', [[523, 0, .1], [659, .1, .1], [784, .2, .16]]], senyap: ['Tanpa suara', []] };
  var ctxAudio = null;
  P.nadaPilihan = function () { return Object.keys(NADA).map(function (k) { return [k, NADA[k][0]]; }); };
  P.nadaAktif = function () { var v = P.simpan.get('nada'); return NADA[v] ? v : 'bawaan'; };
  P.putarNada = function (jenis, paksa) {
    jenis = jenis || P.nadaAktif();
    if (P.simpan.get('getar') !== 'tidak' && navigator.vibrate) { try { navigator.vibrate(jenis === 'senyap' && !paksa ? 0 : [80, 60, 80]); } catch (e) {} }
    var n = NADA[jenis]; if (!n || !n[1].length) return;
    try {
      ctxAudio = ctxAudio || new (window.AudioContext || window.webkitAudioContext)();
      if (ctxAudio.state === 'suspended') ctxAudio.resume();
      var t0 = ctxAudio.currentTime + .02;
      n[1].forEach(function (x) {
        var o = ctxAudio.createOscillator(), g = ctxAudio.createGain();
        o.type = jenis === 'lonceng' ? 'triangle' : 'sine'; o.frequency.value = x[0];
        g.gain.setValueAtTime(0.0001, t0 + x[1]); g.gain.exponentialRampToValueAtTime(0.25, t0 + x[1] + .015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + x[1] + x[2]);
        o.connect(g); g.connect(ctxAudio.destination); o.start(t0 + x[1]); o.stop(t0 + x[1] + x[2] + .05);
      });
    } catch (e) {}
  };
  P.kartuNada = function (w) {
    var T = P.t, akt = P.nadaAktif(), getar = P.simpan.get('getar') !== 'tidak';
    w.innerHTML = '<p class="kecil mute" style="margin:0 0 10px">' + esc(T('Bunyi saat ada notifikasi baru ketika aplikasi sedang dibuka. Saat aplikasi tertutup, nada notifikasi mengikuti pengaturan suara HP.')) + '</p>' +
      '<div class="tp-pilih nada-pilih">' + P.nadaPilihan().map(function (x) { return '<button type="button" data-nada="' + x[0] + '" class="' + (x[0] === akt ? 'on' : '') + '">' + esc(T(x[1])) + '</button>'; }).join('') + '</div>' +
      '<label class="f centang" style="margin-top:12px"><input type="checkbox" id="nd_getar"' + (getar ? ' checked' : '') + '><span>' + esc(T('Getar saat ada notifikasi (HP Android)')) + '</span></label>';
    $$('[data-nada]', w).forEach(function (b) { b.onclick = function () { P.simpan.set('nada', b.dataset.nada); $$('[data-nada]', w).forEach(function (x) { x.classList.toggle('on', x === b); }); P.putarNada(b.dataset.nada, true); }; });
    $('#nd_getar', w).onchange = function () { P.simpan.set('getar', this.checked ? 'ya' : 'tidak'); if (this.checked) P.putarNada('senyap', true); };
  };

  // ================= PENGATURAN › APLIKASI (Admin) =================
  P.PENGATURAN.aplikasi = ['Aplikasi & halaman', function (w, ubah) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('pengaturanBaca').then(function (p) {
      var nilai = {}; Object.keys(p.nilai || {}).forEach(function (k) { nilai[k] = p.nilai[k].nilai; });
      var fb = (P.S.status || {}).firebase;
      var ta = function (k, label, ket, baris) { return '<label class="f"><span>' + esc(label) + '</span><textarea id="pa_' + k + '" rows="' + (baris || 6) + '"' + (ubah ? '' : ' disabled') + ' placeholder="' + esc(ket || '') + '">' + esc(nilai[k] || '') + '</textarea></label>'; };
      w.innerHTML =
        '<div class="kartu"><h2 style="margin-top:0">Aplikasi di HP</h2><p class="kecil mute">Pengguna memasang portal sebagai aplikasi dari <b>Pengaturan › Akun & keamanan › Pasang aplikasi</b> (Android: Chrome; iPhone: Safari › Bagikan › Tambah ke Layar Utama). ' +
          'Pembaruan tampilan masuk otomatis: aplikasi memeriksa versi saat dibuka dan tiap 15 menit, lalu menampilkan tombol <b>Muat ulang</b>. Tidak perlu mengunduh ulang.</p>' +
          '<div class="baris"><button class="btn utama" id="pa_pasang">Pasang di HP ini</button><a class="btn" href="#/pengaturan/hp">Buka Aplikasi di HP ini</a></div><p class="kecil mute">Versi tampilan ' + esc(P.VERSI) + ' · server ' + esc((P.S.status || {}).versi || '-') + '</p></div>' +

        '<div class="kartu" style="margin-top:14px"><h2 style="margin-top:0">Notifikasi (Firebase)</h2>' +
          '<p>' + (fb ? '<span class="lencana hijau">Terhubung</span> Proyek <b>' + esc(fb.config.projectId) + '</b>. Pengguna mengaktifkan notifikasi di Pengaturan › Notifikasi.' : '<span class="lencana kuning">Belum diatur</span> Notifikasi masuk ke HP walau aplikasi tertutup setelah langkah berikut selesai.') + '</p>' +
          '<details' + (fb ? '' : ' open') + '><summary><b>Langkah membuat proyek Firebase (sekali saja)</b></summary><ol class="langkah">' +
            '<li>Buka <a href="https://console.firebase.google.com/" target="_blank" rel="noopener">console.firebase.google.com</a> dengan akun Google SPPG, tekan <b>Create a project</b> (Google Analytics boleh dimatikan).</li>' +
            '<li>Di halaman proyek, tekan ikon <b>&lt;/&gt; Web</b>, beri nama aplikasi (mis. Portal), tekan <b>Register app</b>. Salin isi <code>firebaseConfig = { … }</code> ke kotak <b>Konfigurasi web</b> di bawah.</li>' +
            '<li><b>Project settings › Cloud Messaging › Web Push certificates › Generate key pair</b>. Salin kuncinya ke kotak <b>Kunci VAPID</b>.</li>' +
            '<li>Tekan <b>Simpan</b>, lalu di Pengaturan › Notifikasi tekan <b>Aktifkan notifikasi</b> dan <b>Kirim notifikasi uji</b>.</li>' +
            '<li>Bila uji gagal dengan pesan izin ("insufficient authentication scopes", 401/403): pemilik akun Google SPPG menyetujui izin sekali — ' + LANGKAH_IZIN + '</li></ol></details>' +
          ta('FIREBASE_CONFIG', 'Konfigurasi web (firebaseConfig)', '{ apiKey: "...", authDomain: "...", projectId: "...", storageBucket: "...", messagingSenderId: "...", appId: "..." }', 5) +
          '<label class="f"><span>Kunci VAPID (Web Push certificate)</span><input id="pa_FIREBASE_VAPID" value="' + esc(nilai.FIREBASE_VAPID || '') + '"' + (ubah ? '' : ' disabled') + '></label>' +
          (ubah ? '<button class="btn utama" id="pa_fb">Simpan Firebase</button>' : '') + '</div>' +

        '<div class="kartu" style="margin-top:14px"><h2 style="margin-top:0">Halaman Syarat & Ketentuan, Kebijakan Privasi, Bantuan</h2>' +
          '<p class="kecil mute">Halaman publik: <a href="#/syarat">Syarat & Ketentuan</a> · <a href="#/privasi">Kebijakan Privasi</a> · <a href="#/bantuan">Bantuan & FAQ</a>. Tautannya ada di halaman masuk, website, dan Profil Saya. ' +
          'Kosongkan kotak untuk memakai teks bawaan (sudah lengkap, menyesuaikan nama dan kontak SPPG). Tanda: <code>## Judul</code>, <code>### Pertanyaan</code> (FAQ), <code>- butir</code>, <code>**tebal**</code>, <code>{sppg}</code>, <code>{kontak}</code>. Sebaiknya diperiksa yayasan/BGN sebelum diumumkan.</p>' +
          '<label class="f"><span>Tanggal berlaku</span><input type="date" id="pa_HALAMAN_TANGGAL" value="' + esc(nilai.HALAMAN_TANGGAL || '') + '"' + (ubah ? '' : ' disabled') + '></label>' +
          [['HALAMAN_SYARAT', 'Syarat & Ketentuan'], ['HALAMAN_PRIVASI', 'Kebijakan Privasi'], ['HALAMAN_BANTUAN', 'Bantuan & FAQ']].map(function (x) {
            var jenis = { HALAMAN_SYARAT: 'syarat', HALAMAN_PRIVASI: 'privasi', HALAMAN_BANTUAN: 'bantuan' }[x[0]];
            return '<details style="margin:8px 0"><summary><b>' + x[1] + '</b> ' + (nilai[x[0]] ? '<span class="lencana">diubah</span>' : '<span class="kecil mute">teks bawaan</span>') + '</summary>' +
              ta(x[0], 'Bahasa Indonesia', 'Kosong = teks bawaan', 10) + ta(x[0] + '_EN', 'English', 'Empty = default text', 6) +
              (ubah ? '<button class="btn kecil" data-salin="' + x[0] + '" data-j="' + jenis + '">Isi dengan teks bawaan untuk diubah</button>' : '') + '</details>';
          }).join('') + (ubah ? '<button class="btn utama" id="pa_hal">Simpan halaman</button>' : '') + '</div>';
      $('#pa_pasang').onclick = P.pasangAplikasi;
      if (!ubah) return;
      $$('[data-salin]', w).forEach(function (b) { b.onclick = function () { $('#pa_' + b.dataset.salin, w).value = HAL[b.dataset.j].id; $('#pa_' + b.dataset.salin + '_EN', w).value = HAL[b.dataset.j].en; }; });
      var simpanNilai = function (kunci, tombol, pesan) {
        var n = {}; kunci.forEach(function (k) { var e = $('#pa_' + k, w); if (e) n[k] = e.value; });
        P.sibuk(tombol, true);
        P.api('pengaturanSimpan', { nilai: n }).then(function () { P.sibuk(tombol, false); P.toast(pesan); return P.api('status'); }).then(function (st) { if (st) P.S.status = st; }, function (e) { P.sibuk(tombol, false); P.galat(e); });
      };
      $('#pa_fb').onclick = function () {
        var t = $('#pa_FIREBASE_CONFIG', w).value;
        if (t && !/projectId/.test(t)) return P.toast('Tempel seluruh isi firebaseConfig (berisi apiKey, projectId, messagingSenderId, appId).', true);
        simpanNilai(['FIREBASE_CONFIG', 'FIREBASE_VAPID'], this, 'Firebase tersimpan. Muat ulang aplikasi, lalu aktifkan notifikasi di Pengaturan › Notifikasi.');
      };
      $('#pa_hal').onclick = function () { simpanNilai(['HALAMAN_TANGGAL', 'HALAMAN_SYARAT', 'HALAMAN_SYARAT_EN', 'HALAMAN_PRIVASI', 'HALAMAN_PRIVASI_EN', 'HALAMAN_BANTUAN', 'HALAMAN_BANTUAN_EN'], this, 'Halaman tersimpan.'); };
    }, function (e) { P.gagalMuat(w, e, function () { P.PENGATURAN.aplikasi[1](w, ubah); }); });
  }, function () { return P.S.sesi && P.S.sesi.admin; }];
})(window.Portal);
