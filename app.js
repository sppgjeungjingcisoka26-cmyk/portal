/* Portal SPPG — tampilan (satu halaman). Semua isi datang dari server; tidak ada nama SPPG di sini. */
(function () {
  'use strict';
  var VERSI = '1.51.0';
  /** Catatan pembaruan (tampil di Pengaturan › Sistem › Tentang sistem). Tambahkan baris baru di atas setiap rilis. */
  var RILIS = [
    ['1.51.0', '1 Jan 2027', ['SIPERIKSA (Daftar periksa): templat langkah foto bertanda / teks / ya-tidak / angka / pilihan; petugas mengisi lalu kirim SATU laporan yang dibagikan ke grup sebagai 1 gambar, PDF, atau link. Foto tetap di HP; portal mencatat status, isian, dan sidiknya (bisa dicek keasliannya).', 'Patroli terjadwal: jam patroli per templat (mis. tiap 2 jam), pengingat ke petugas, pemberitahuan ke Admin bila terlewat, rekap harian tepat/terlambat/terlewat. Temuan (jawaban Tidak, angka di luar batas, barang rusak) langsung diberitahukan ke Admin.', '5 contoh siap pakai: patroli keamanan, sebelum & sesudah, cek area kerja, penerimaan barang, servis peralatan. Templat hanya diubah Admin.', 'SIFOTO: tombol Gaya di kamera — mutu ultra (resolusi penuh), ukuran simpan, kecerahan/kontras/warna/hangat, efek Halus/Tajam/Cerah/Hangat/Hitam putih (foto ditandai "disunting"); kolase 1 gambar; nama berkas rapi otomatis.', 'SIPINDAI: pindai teks (OCR) lewat Asisten AI — teks bisa diedit, disalin, dibagikan, atau disimpan .txt.']],
    ['1.50.4', '1 Jan 2027', ['SIPINDAI lebih tajam: resolusi hasil naik (bawaan ±220 dpi, bisa ±300 dpi), tulisan dipertajam dan kontras menyesuaikan foto (foto agak pucat/buram jadi tegas), kamera langsung meminta resolusi tertinggi dan — bila peramban mendukung — memotret dengan resolusi penuh sensor.', 'Tombol baru "Kamera HP (paling tajam)": memakai aplikasi kamera bawaan HP (fokus otomatis, resolusi penuh), lalu tepi dokumen dicari otomatis.', 'Simpan sebagai PDF, JPG, atau PNG. Untuk JPG/PNG lebih dari satu halaman: pilih satu gambar per halaman, atau gabung semua halaman jadi satu gambar panjang. Tanda keaslian bisa dipakai atau tidak (tanpa tanda = hasil pindai biasa, tidak tercatat).', 'Tombol Atur (Admin) di SIFOTO dan SIPINDAI kini membuka lembar pengaturan langsung: merek, logo, jenis, peran, gaya pita, alamat, simpan otomatis, serta tanda, format, resolusi, filter, dan kertas bawaan SIPINDAI.']],
    ['1.50.3', '1 Jan 2027', ['Cara absen bisa dibuka/ditutup Admin: di Kehadiran › Papan hari ini ada panel RFID · QR · Portal — ketuk untuk membuka atau menutup (mis. QR dan Portal dibuka hanya saat alat RFID gangguan). Saat ditutup, layar Pindai dan tombol Absen lewat aplikasi disembunyikan, server ikut menolak, dan relawan diberi tahu cara yang masih dibuka.', 'Pengaturan baru: ABSEN_QR_AKTIF, ABSEN_PORTAL_AKTIF, dan ABSEN_TUTUP_PESAN (pesan tambahan), juga tersedia di Alat absen SIPRES › Aturan absen kartu.']],
    ['1.50.2', '1 Jan 2027', ['SIPINDAI: deteksi tepi dokumen lebih tepat di meja kayu/berwarna dan bila ada kertas lain di sekitarnya — portal kini menilai "keputihan" kertas (bukan hanya terang-gelap), menguji beberapa calon wilayah, dan memilih yang paling berbentuk lembar kertas serta tidak menempel tepi gambar.']],
    ['1.50.1', '1 Jan 2027', ['SIFOTO kini memakai **kamera langsung**: tanda waktu, alamat, koordinat, jenis, catatan, dan pengambil sudah tampil di layar sebelum memotret (seperti Timemark). Bisa memotret berkali-kali tanpa menunggu; setiap foto langsung diberi kode & QR lalu dikumpulkan untuk Bagikan semua / Simpan semua. Jenis & catatan bisa diganti dari layar kamera.',
      'SIPINDAI kini memakai **kamera langsung** dengan garis tepi dokumen terdeteksi saat itu juga (kuning → hijau saat stabil) dan **jepret otomatis** ketika dokumen diam ±1 detik; halaman langsung diluruskan dan diberi filter. Deteksi sudut baru (segi empat terluas) lebih presisi: galat ±0,2% diagonal pada uji miring/perspektif. Saat menggeser sudut manual muncul kaca pembesar 4× dan titik digeser relatif (tidak melompat ke bawah jari).',
      'Tombol **Atur** (Admin) di SIFOTO/SIPINDAI langsung membuka Pengaturan › Semua pengaturan › kelompok SIFOTO & SIPINDAI. Setelan baru: simpan otomatis setiap foto ke HP (BUKTI_SIMPAN_OTOMATIS).']],
    ['1.50.0', '31 Des 2026', ['**SIFOTO — foto bukti bertanda** (mirip Timemark): foto diberi tanda waktu server, hari & tanggal, alamat, koordinat, jenis foto, catatan, nama & divisi pengambil, kode keaslian, dan QR. Foto tidak disimpan di portal: simpan ke galeri atau bagikan langsung ke grup. Merek/logo, gaya pita, alamat, dan jenis foto diatur di Pengaturan.',
      '**SIPINDAI — pemindai dokumen** (mirip CamScanner): foto halaman, sudut terdeteksi otomatis lalu bisa digeser, kemiringan diluruskan, filter Asli / Tingkatkan / Abu-abu / Hitam putih / Hapus tinta warna, gabung banyak halaman jadi satu PDF (A4, F4, atau sesuai gambar) dengan tanda SIPINDAI, kode keaslian, dan QR di kaki setiap halaman.',
      '**Cek keaslian** di website (#/bukti/kode): ketik kode, pindai QR, atau unggah foto/PDF. Hasilnya: asli sama persis, cocok (sudah dikompres WhatsApp), mirip sebagian, atau tidak cocok. Pengambil atau Admin bisa membatalkan kode (tetap tercatat). Tanpa internet foto tetap bisa diambil; kodenya didaftarkan otomatis saat online.',
      '**Nama sistem tampil di atas halaman** tiap menu: SIPRES (Kehadiran), SIKERJA (Penilaian), SIPOGIM (Perencanaan Menu), SIJADWAL (Jadwal), SIDANA (Insentif), SIMSDM (Orang), SIPANDU (Penerima Manfaat), SIPENDOK (Dokumen), SIRAGA (Gudang), SIPIKA (Informasi), SIPANDAI (Asisten AI), SIFOTO, SIPINDAI. Nama menu tetap nama biasa; daftar nama bisa diubah di Pengaturan › NAMA_SISTEM.',
      'Layar pindai QR bersuara (bahasa Indonesia) menggantikan bunyi nada: "Absensi masuk/pulang berhasil", "sudah absen", "Absensi ditolak", "Absensi gagal", lalu nama panggilan dari Profil (bila kosong, nama terdaftar). Tombol Suara nyala/mati di layar pindai.',
      'Program alat SIPRES 1.4.10: kartu yang sama tidak dibaca ulang selama hasil tap masih tampil (layar tidak lagi langsung tertimpa), dan saat tidur layar LCD serta layar angka benar-benar padam. Perbarui lewat Pengaturan › Alat absen › Perbarui program.',
      'Layar alat saat menunggu bergantian (4 detik) menampilkan jadwal MASUK/PULANG terdekat, mis. "MASUK PERSIAPAN · 22:00 (30 MNT)", dan pengumuman singkat yang diketik Admin di Pengaturan › Alat absen (bisa diberi batas tampil). Perlu program alat 1.4.10.',
      'Pesan absen ditolak kini mengarahkan ke Admin (pembuat jadwal), bukan Koordinator: "Jadwal belum ada · Hubungi Admin", termasuk di layar alat dan poster.']],
    ['1.49.2', '31 Des 2026', ['Poster petunjuk absensi A5 didesain ulang: kop mengikuti Pengaturan › Kop surat (logo BGN, SPPG, dan yayasan bila diaktifkan di kop), pita judul SIPRES, langkah absen bergambar, arti bunyi bip sesuai alat (1 panjang masuk, 2 panjang pulang, 2 pendek perhatian, 3 pendek ditolak, 1 panjang + 3 pendek kartu belum terdaftar), keterangan layar alat, kotak PERHATIAN berikon, dan kontak gangguan.',
      'Perbaikan: tabel SIKERJA (NILAI_SKEMA, NILAI_PERIODE, NILAI_ISIAN, NILAI_HASIL) dan kolom baru Pendataan ulang kini dibuat otomatis di database (sebelumnya tampil "hilang" di Pengaturan › Sistem).']],
    ['1.49.1', '31 Des 2026', ['SIKERJA: nilai tambah otomatis per divisi dari data portal — ceklis kebersihan (Kebersihan/Sanitasi), tugas harian selesai (divisi dapur), konfirmasi PIC tepat waktu & kondisi baik (Distribusi), dan melapor kendala/insiden (semua divisi). Hanya bisa menaikkan nilai; tampil di panel bukti penilai. Setelan NILAI_OTOMATIS_DIVISI.',
      'Pendataan ulang (dulu Tahun ajaran) kini untuk sekolah dan Posyandu: Admin memilih instansinya, pendataan otomatis dibuka sampai batas lalu dikunci saat putaran ditutup. Saran otomatis: balita lewat 5 tahun, anak ibu menyusui ≥ 24 bulan, ibu hamil yang kemungkinan sudah melahirkan, siswa kelas akhir. Alasan keluar lebih lengkap. Data lama tidak dihapus.',
      'Pendataan: tombol Excel BNBA, Formulir PDF, dan Buat SPK sejajar tiga; saringan di samping kotak cari (porsi kecil/besar, balita, ibu hamil, ibu menyusui, kelas, perlu dicek, tidak menerima); cari juga dengan NIK; NIK tampil utuh bagi Admin, pengelola, dan PIC instansinya.',
      'Keamanan: peran & hak akses hanya bisa diubah Admin (Kepala SPPG dan peran lain tidak lagi melihat menu Peran); saat membuat akun, selain Admin hanya boleh memberi peran Relawan, PIC, atau Pemasok.']],
    ['1.49.0', '31 Des 2026', ['SIKERJA — penilaian kinerja relawan bulanan yang rahasia di menu Penilaian (judul halaman: SIKERJA): tab Hasil saya (relawan), Menilai (Koordinator, Juru Utama Masak, Asisten Lapangan), dan Validasi & pengesahan (Asisten Lapangan/Admin). Penilaian lama (4 aspek) dihapus dari tampilan karena tujuannya sama.',
      'Tujuh komponen berbobot: Kehadiran 25% (otomatis dari absensi), Produktivitas 20%, SOP & keselamatan 20%, Kedisiplinan 10%, Kerja sama 10%, Inisiatif 10%, Kelengkapan profil 5% (otomatis). Skala 1–5 per indikator, pilihan Tidak teramati, indikator khusus per divisi dan untuk Koordinator.',
      'Beberapa penilai per relawan tanpa saling timpa: Koordinator menilai anggotanya, Juru Utama Masak menilai aspek teknis divisi dapur, Asisten Lapangan menilai Koordinator. Asisten Lapangan, Juru Utama Masak, dan Kepala SPPG bukan objek; tidak ada yang menilai dirinya sendiri.',
      'Alur bulanan: buka periode → isi → tutup & hitung → tanda otomatis (penilai belum lengkap, nilai seragam, beda besar) → kembalikan ke penilai bila perlu → sahkan oleh Asisten Lapangan → terbitkan. Data kurang = Data belum memadai, bukan nilai rendah. Januari 2027 bulan uji coba.',
      'Kerahasiaan di server: relawan hanya menerima hasil sendiri tanpa penilai; penilai hanya melihat isiannya; membuka identitas penilai wajib beralasan dan tercatat di audit. Administrasi & Pengawas Gizi tidak lagi melihat nilai relawan.',
      'Asisten AI: tombol Rapikan dengan AI di catatan (bahasa baku; nama, NIK, HP dibuang dulu) dan Susun umpan balik dengan AI dari gabungan catatan penilai. Juga ada susunan otomatis tanpa AI.',
      'Laporan individu siap cetak/PDF, riwayat 6 bulan, tanggapan relawan dalam 7 hari, koreksi bertanda versi dengan riwayat, versi bobot & indikator yang tidak berlaku surut.',
      'Perbaikan kerahasiaan: kartu teladan otomatis berbasis skor di Beranda & website dimatikan (setelan BERANDA_TELADAN), catatan koordinator tidak lagi tampil mentah di rapor relawan, formulir penilaian lama tidak dipakai lagi. Nilai tidak dipakai modul insentif.']],
    ['1.48.2', '31 Des 2026', ['Profil Saya lebih ringkas: kartu Sertifikat & SOP diganti "Sertifikat saya" yang hanya memuat sertifikat milik akun sendiri. SOP yang tampil hanya yang ditujukan khusus ke divisi Anda, dilipat. Kartu tidak muncul bila kosong. SOP umum dan poster tetap di Pustaka SOP.']],
    ['1.48.1', '31 Des 2026', ['Periksa data bahan: usulan nama kembar kini hanya yang benar-benar sama (mis. "Ayam fillet (dada)" dan "Ayam fillet dada", "Tahu" dan "Tahu putih", "Margarin / mentega" dan "Mentega"). Bahan berbeda seperti Beras dan Tepung beras, atau Jeruk dan Daun jeruk, tidak lagi diusulkan untuk digabung.']],
    ['1.48', '31 Des 2026', ['Perencanaan Menu: kotak **Alur menu** 6 langkah (bahan → bank menu → paket → kalender → kebutuhan → gudang).', 'Kebutuhan & belanja: tombol **Isi sendiri** — jumlah bahan untuk satu hari atau satu minggu bisa diisi/diganti sendiri, termasuk bahan yang tidak ada di resep; angka otomatis tetap tampil sebagai pembanding.', 'Bahan › Periksa dan Bank Menu › Periksa & rapikan: mencari nama kembar, gizi tidak wajar, kelompok kosong, dan hidangan tanpa bahan; **Gabungkan** memindah resep, harga, stok, pesanan, paket, dan kalender. Satuan beli bertambah (gram, ml, ekor, lembar, papan, pack, karton, jeriken, renceng).', '**Lapor kendala** (alat, listrik/air/gas, kendaraan, bahan, petugas, portal) dari Profil Saya; pengelola menindaklanjuti di halaman Kendala operasional.', '**Pengajuan barang** ke gudang: diajukan petugas, disetujui, lalu Serahkan — stok gudang berkurang otomatis (Gudang › Pengajuan barang).', '**Alergi penerima manfaat**: dicatat per penerima; dapur melihat siapa yang perlu menu pengganti bila menu hari itu mengandung alergennya.', '**Pendataan ulang tahun ajaran**: Admin membuka putaran, PIC menandai siswa tetap (otomatis naik kelas) atau lulus/pindah.', 'Sertifikat kini **berbentuk sertifikat** (A4 mendatar, berbingkai, nama besar), bukan surat.', '**Panduan singkat per peran** (Profil Saya › Panduan), bisa dicetak.', 'Perbaikan kecil: grafik tidak terlalu tinggi di layar komputer; halaman alat SIPRES tidak lagi ungu.', 'Server mulai dipecah ke beberapa berkas (MenuBahan, Layanan, PenerimaTA, Sertifikat) supaya lebih mudah dirawat.']],
    ['1.47.1', '31 Des 2026', ['Stempel tidak lagi pecah/buram saat dicetak: waktu mengunggah stempel, portal ikut menyimpan versi resolusi tinggi (latar putih otomatis jadi transparan) yang dipakai untuk PDF dokumen dan formulir cetak. Tampilan di layar tetap memakai versi ringan. Unggah ulang stempel sekali di Pengaturan › Penanda tangan agar versi tajam terbentuk.']],
    ['1.47', '30 Des 2026', ['Penanda tangan: Pengawas Gizi dan Pengawas Keuangan kini masing-masing hanya satu (baris kembar lama dinonaktifkan; template lama yang memakai kode Ahli Gizi/Akuntan tetap mengarah ke Pengawas yang sama).', 'Pengaturan › Penanda tangan › Tampilan pada dokumen: keterangan “Ditandatangani digital” di bawah tanda tangan bisa disembunyikan (bawaan: disembunyikan), tanda keaslian di kaki dokumen bisa dipilih — kode verifikasi + QR, QR saja, kode saja, atau tidak ada. QR mengarah ke halaman Cek dokumen.', 'Stempel kini dicetak ukuran asli (bawaan diameter 40 mm, bisa diatur 20–55 mm) dan ikut muncul di PDF dokumen, menumpang di kiri tanda tangan seperti stempel basah.', 'Kaki dokumen tidak lagi menampilkan status internal (mis. MENUNGGU_TTD).']],
    ['1.46', '30 Des 2026', ['Pekan jadwal dan rekap kehadiran dimulai hari Minggu (Minggu–Sabtu), termasuk kalender hari operasional; periode bayar insentif baru juga mulai hari Minggu.', 'Aturan absen: absen masuk diterima sampai 2 jam setelah jam mulai jadwal (lewat dari itu ditolak "Batas absen masuk sudah lewat"); jam pulang selalu mengikuti jadwal dan tidak bergeser walau masuk terlambat; absen pulang paling cepat 5 jam setelah jam mulai jadwal. Semua bisa diatur di Pengaturan › Alat absen SIPRES.', 'Layar alat lebih jelas: SEDANG BEKERJA + jam pulang jadwal, SUDAH ABSEN, TERLAMBAT x MNT, BATAS MASUK LEWAT; keterangan tampil 8 detik per layar.', 'Shift bergilir mingguan per divisi (mis. Keamanan pagi 07.00–19.00 dan malam 19.00–07.00 bertukar tiap minggu) lewat Buat jadwal maupun Salin minggu lalu; divisi bisa diatur tetap masuk di hari libur & akhir pekan.', 'Tambah shift: jam selesai terisi otomatis dari lama kerja (8 jam, atau 12 jam untuk Keamanan).']],
    ['1.45', '30 Des 2026', ['Stiker bungkus alat SIPRES diperbarui: sisi-sisi kotak disusun di lembar A4 ukuran asli (3 halaman, margin aman sehingga tidak terpotong di printer rumah), tulisan jauh lebih besar dan tajam (±400 dpi), penggaris 100 mm untuk cek skala, dan kertas A3 tetap bisa dipilih untuk percetakan.', 'Kop SPPG di sisi depan dan belakang stiker: logo BGN & SPPG penuh, Badan Gizi Nasional, nama SPPG, yayasan, ID SPPG, alamat, telepon & email, serta SIPRES.', 'Pilihan lubang kabel/colokan: belakang kiri bawah, belakang kanan bawah, atau sisi bawah (kiri/tengah/kanan). Keterangan stiker diperbarui: arti layar (termasuk ALAT TIDUR), layar angka (In/Out/Err/OFF), dan aturan pakai.', 'Logo tampil penuh tanpa lingkaran/latar putih di halaman masuk, kepala portal, kartu petugas, poster, dan stiker.', 'Cetak kartu petugas di lembar A4: tiap kartu kini diberi garis potong putus-putus abu-abu tepat di tepinya, jadi batas potong terlihat jelas walau kartu berlatar putih (ikut setelan Tanda potong).']],
    ['1.44.1', '30 Des 2026', ['Cetak massal kartu petugas: di lembar A4, sisi depan dan belakang tiap kartu kini dicetak berdampingan (4 kartu per lembar), jadi cukup cetak satu sisi lalu potong dan lipat/laminasi. Susunan lama (depan halaman 1, belakang halaman 2 untuk cetak bolak-balik) tetap bisa dipilih di Pengaturan › Kartu petugas › File cetak.', 'Perbaikan: pembaruan database diulang otomatis bila terputus, kartu pengetahuan SIPANDAI semuanya bisa dicari menurut makna, dan baris tarif insentif yang dihapus bisa dibuat lagi dengan nama yang sama.']],
    ['1.44', '30 Des 2026', ['Insentif relawan: tab Insentif relawan kini memuat tabel jenjang PM (I 1.000–1.499 sampai V 3.000 ke atas) dan tarif per hari untuk tiap jabatan dalam Rupiah. Pengelola insentif dapat menambah, mengubah, dan menghapus jenjang maupun baris tarif; perubahan berlaku mulai tanggal yang dipilih dan langsung dipakai rekap kehadiran, sedangkan rekap yang sudah dikunci tidak berubah.', 'Pengetahuan SIPANDAI (KIE): kartu pengetahuan dengan sumber, bidang, status, versi, masa berlaku, dan hak akses. Hanya kartu yang disetujui penyetuju bidangnya (Pengawas Gizi, Pengawas Keuangan, Aslap, Administrasi, Kepala SPPG) yang dipakai SIPANDAI, dan jawaban menyebut nomornya, mis. [KIE-0001].', 'Sumber pengetahuan: tulis kartu, unggah dokumen (PDF, Word, Excel, CSV, foto — diambil otomatis menjadi usulan dengan kutipan), "Usulkan jadi pengetahuan" dari jawaban SIPANDAI, koreksi "Kurang tepat", hasil riset web (sementara), dan memori. Kepala SPPG dan Admin boleh menulis kebijakan langsung.', 'Pemeriksaan otomatis: sumber wajib, duplikat, kemiripan/pertentangan, data pribadi, kalimat perintah tersembunyi, opini; pemeriksaan AI atas permintaan penyetuju. Versi lama tidak dihapus (Digantikan), riwayat tersimpan.', 'Pencarian: kata kunci + sinonim lokal + pencarian makna (embedding Gemini), hak disaring sebelum AI. Dashboard: kesehatan pencarian, pertanyaan tanpa rujukan, kartu terpakai/tidak terpakai, antrean per bidang.', 'Pemeliharaan harian: kartu lewat masa berlaku jadi Kedaluwarsa, pengingat tinjau ulang, riwayat tanya-jawab disimpan 12 bulan, usulan ditolak 6 bulan.', 'Halaman langsung tampil: menu yang pernah dibuka menampilkan data terakhir lalu diperbarui diam-diam; menyimpan data tidak lagi menghapus simpanan halaman lain.', 'Beranda dirapikan: urutan tetap (sapaan, yang perlu ditindaklanjuti, pintasan, kehadiran, tugas, menu, insentif), tautan Grafik & SIPANDAI berdampingan, Penyiapan portal dilipat, "Relawan per divisi" pindah ke Grafik & laporan.', 'Kartu petugas yang berhenti/nonaktif ditarik otomatis dan RFID-nya dilepas (bisa dimatikan: KARTU_LEPAS_OTOMATIS).', 'Stiker bungkus alat SIPRES didesain ulang: biru tua BGN dengan aksen emas, dua logo, langkah bergambar, arti bunyi & layar, perawatan, aturan pakai, dan QR Portal.', 'Kesiapan operasional hanya menghitung penanda tangan yang benar-benar dipakai dokumen (Ketua Yayasan tidak lagi muncul).']],
    ['1.43.1', '30 Des 2026', ['SIPANDAI: akses diperketat. Petugas Absen kini hanya bisa menanyakan data dirinya dan kehadiran (tanpa draf, riset web, dan data operasional). Akun pemasok hanya bisa menanyakan data dirinya, walau akunnya belum ditautkan ke data pemasok. Sakelar "Petugas boleh bertanya" berlaku untuk relawan, PIC, pemasok, dan petugas absen.', 'Pengetahuan SOP: dokumen yang ditandai khusus Pengelola, dokumen divisi lain, dan dokumen yang sudah diarsipkan tidak lagi dipakai SIPANDAI untuk menjawab petugas.', 'Kotak tanya SIPANDAI baru seperti aplikasi AI: tombol + untuk melampirkan foto atau dokumen (PDF, Word, Excel, CSV), pilihan spesialis di sebelah tombol kirim, mikrofon untuk bertanya dengan suara, dan saran pertanyaan. Nama spesialis kini berbahasa Indonesia (AI Gizi, AI Keuangan, …) dan otomatis berbahasa Inggris bila tampilan English; jawaban mengikuti bahasa tampilan.']],
    ['1.43', '30 Des 2026', ['SIPANDAI (Tahap 2–4): tombol "Tanya SIPANDAI" di setiap halaman; tanya-jawab bahasa sehari-hari dengan 8 spesialis (manajemen, gizi, keuangan, gudang, SDM, operasional, distribusi, mutu) yang membaca data sesuai hak penanya; setiap jawaban mencantumkan sumber. Relawan dan PIC bisa menanyakan jadwal, kehadiran, dan insentifnya sendiri.', 'Nama orang tidak pernah dikirim ke penyedia AI: AI hanya melihat kode, nama dikembalikan di server.', 'Buat draf surat/notulen/laporan/pengumuman (surat bisa langsung dijadikan draf surat keluar); usulan menu dari Bank Menu yang bisa diterapkan sebagai draf; memori pengguna; umpan balik "Membantu/Kurang tepat" yang dibaca Admin.', 'Pengetahuan SOP: Admin mengindeks pustaka SOP & Juknis (Google Docs dibaca langsung, PDF lewat OCR) supaya isinya bisa ditanyakan.', 'Aturan otomatis terjadwal (harian/mingguan/bulanan) dari Kepala/Admin dengan sakelar mati; riset web dengan tautan sumber.', 'Kendali biaya: batas per orang per hari, batas biaya bulanan, perkiraan biaya dari token, ikhtisar pemakaian di Pengaturan › Asisten AI.', 'Satu istilah: Ahli Gizi menjadi Pengawas Gizi dan Akuntan menjadi Pengawas Keuangan (orang yang sama). Nama di data lama diganti otomatis; formulir dan dokumen hanya memuat satu kolom tanda tangan untuk orang yang sama, dan notifikasi insentif/nota/menu kini sampai ke akun Pengawas.', 'Asisten AI otomatis mencoba ulang dan pindah ke model cadangan bila penyedia sedang sibuk; grafik tidak lagi terlalu besar di layar komputer.']],
    ['1.42', '30 Des 2026', ['Laporan insiden keamanan pangan: semua petugas dan PIC bisa melapor dari Profil Saya (dengan foto); pengelola langsung diberi notifikasi dan menindaklanjuti di Mutu & keamanan pangan › Insiden (akar masalah, tindakan perbaikan, pencegahan).', 'Pengingat otomatis ke HP: relawan belum absen setelah shift mulai (koordinator menerima ringkasan), PIC belum konfirmasi penerimaan, bahan di bawah stok minimum, dan nota pemasok yang belum diunggah. Kartu Beranda "Perlu ditindaklanjuti hari ini" untuk pengelola.', 'Perkiraan insentif periode berjalan di Beranda relawan dan PIC, termasuk hari yang belum dikonfirmasi PIC; rincian per hari di menu Insentif.', 'Menu baru Grafik & laporan: grafik per peran (kehadiran, porsi, stok, biaya, kebersihan, nilai rasa), laporan bulanan satu klik (Excel/cetak), dan buku kas dengan realisasi anggaran per komponen.', 'Asisten AI (Tahap 1 SIPANDAI): ringkasan laporan bulanan dan saran menu minggu depan memakai Gemini atau Claude. Mati sampai Admin mengisi kunci di Pengaturan › Asisten AI; hanya angka ringkas yang dikirim, tanpa data pribadi.', 'Keamanan: sesi pengelola 7 hari, Content-Security-Policy, pemeriksaan izin berbagi Drive, uji pemulihan cadangan, uji beban absen, dan log galat di Pengaturan › Sistem. Galat yang dulu tertelan kini tercatat.', 'Pemasangan server bisa dilakukan dari GitHub (Actions › Pasang server) setelah Admin mengisi kunci akses sekali.']],
    ['1.41', '30 Des 2026', ['Beranda pengelola punya kartu Kesiapan operasional: peringatan bila 7 hari ke depan jadwal belum lengkap, periode insentif belum ada, menu belum ada atau belum disetujui, ritase kosong, penanda tangan belum diisi, alat absen mati, atau data uji masih ada.', 'Beranda lebih cepat: semua isinya diambil dalam satu permintaan; server dipanaskan tiap 10 menit pada jam kerja.', 'Susunan 5 database: Database Audit & Arsip baru untuk catatan perubahan dan catatan galat; SPS dan ritase pindah ke Database Penerima Manfaat. Dipasang Admin dari Pengaturan › Database (dicadangkan dulu, lembar lama tidak dihapus).', 'Spreadsheet: kolom status berwarna (hijau selesai, biru proses, kuning menunggu, merah bermasalah, abu-abu tidak aktif) dan baris terhapus abu-abu; arti warna ada di lembar Petunjuk.', 'Pengaturan › Sistem menampilkan antrean tulis per jam (lama menunggu dan menyimpan) untuk memantau jam absen ramai.', 'Tampilan HP: tombol pintasan tunggal lebar penuh; kandungan gizi di Menu minggu ini dapat dilipat; Beranda pemasok dan petugas absen tanpa tabel gizi; persen hadir di Penilaian dihitung sampai kemarin.']],
    ['1.40.2', '29 Des 2026', ['Lab uji lengkap: 16 akun untuk semua peran (termasuk Administrasi, Pengawas Keuangan, Pengawas Gizi, dan pemasok), jadwal 15 hari, absen 7 hari lalu (hadir, terlambat, alfa, lupa pulang, izin), izin & koreksi menunggu, periode insentif relawan dan PIC, menu, ritase, konfirmasi penerimaan, penilaian, pengumuman, pengaduan, pesanan, nota, dan barang masuk. Semua terhapus dengan satu tombol, termasuk absen uji.', 'Pengawas Keuangan bisa membuka Insentif dan Pengawas Gizi bisa membuka Penilaian (sebelumnya muncul "tidak punya izin").', 'Kepala SPPG bisa melihat Mutu & keamanan pangan serta Legalitas & SOP (hanya lihat).', 'Kehadiran untuk pengelola dibuka di Papan hari ini, bukan langsung kamera Pindai.']],
    ['1.40.1', '29 Des 2026', ['Label ompreng baru: logo BGN & SPPG, nama dan alamat SPPG, jam batas konsumsi besar, ikon tidak boleh dibawa pulang & segera dikonsumsi, kotak pengaduan berisi telepon, WhatsApp, email, website, dan media sosial dari Profil SPPG. Tanpa tanggal dan nama penerima, jadi bisa dicetak ulang.', 'Pilih kertas A4 atau F4 di Formulir cetak: keduanya muat 10 label per lembar; satu lembar per jam batas konsumsi.', 'BAST & surat jalan: kop surat dari Pengaturan tampil lagi di bagian Surat Jalan; jarak tanda tangan dan nama dirapikan.', 'Label bisa berwarna atau hitam putih (untuk difotokopi banyak).', 'Alat absen SIPRES 1.4.9 bisa tidur: saat tidak ada shift menurut Jadwal, layar mati, Wi-Fi hemat daya, dan prosesor diperlambat supaya alat tidak panas; bangun sendiri menjelang shift. Kartu tetap terbaca saat tidur. Atur di Alat absen › Aturan absen kartu. Perbarui alat lewat Wi-Fi dari kartu alat.']],
    ['1.40', '29 Des 2026', ['Tampilan HP lebih ringkas: pilihan jangka, tanggal, dan Hari ini sebaris; kotak cari lalu divisi, status, dan Excel sebaris; tombol jadwal sebaris; tab dan tabel cukup digeser ke samping; kotak angka seimbang; halaman masuk dan navigasi Pengaturan rapi.',
      'Rekap kehadiran: satu kartu ringkasan (persen hadir, total insentif, Hadir/Terlambat/Izin/Sakit/Alfa/Cuti/Libur giliran/Lupa pulang) tanpa legenda ikon; di HP kolom divisi & rekening disembunyikan.',
      'Jadwal fleksibel: pita 7 hari, daftar per divisi, Tambah untuk banyak orang dan hari, Salin minggu lalu, Pilih untuk mengubah banyak jadwal sekaligus.',
      'Hak akses: jadwal dibuat Admin dan peran baru Administrasi. Koordinator hanya melihat divisinya dan mengajukan koreksi; relawan mengajukan koreksi untuk dirinya; Admin/Administrasi yang memutuskan.',
      'Tanda tangan otomatis: BAST, surat jalan, formulir, dan dokumen langsung bertanda tangan pejabat staf (ASLAP, Kepala SPPG, dll.) + stempel SPPG. Diatur di Pengaturan › Penanda tangan.',
      'BAST & surat jalan mengikuti format SPPG: nomor {kode}/BAST/P{periode}-{urut}/{tgl}-{bulan}-{tahun}, tabel menu per komponen, kop surat dari Pengaturan, tanda tangan ASLAP & Kepala SPPG (dengan stempel) otomatis.',
      'Label ompreng ukuran KTP (85,6 × 54 mm), celah tengah untuk lakban, berwarna & berikon: logo BGN & SPPG, alamat, jam batas konsumsi, tidak boleh dibawa pulang, kotak pengaduan dari Profil SPPG. 10 label per lembar A4/F4. Dokumen › Formulir cetak.',
      'Gudang menjadi alur berwarna: Pesan → Terima → Catat → Stok → Riwayat; isian bahan rapi di HP.',
      'Kartu petugas: BADAN GIZI NASIONAL dan nama SPPG di antara dua logo, tanpa bahasa Inggris (bisa diatur), foto 3×4, unggah pas foto oleh Admin, kotak TEMPEL PAS FOTO bila belum ada foto.',
      'Penilaian: ringkasan periode (rata-rata, sebaran kategori, rata-rata per divisi, teladan, perlu pembinaan). Informasi: rekomendasi pengumuman untuk relawan dan PIC dari data 14 hari.']],
    ['1.39.1', '29 Des 2026', ['Pembaruan program alat lewat Wi-Fi tanpa Arduino: Portal menyediakan program siap kirim. Di kartu alat muncul tombol "Perbarui lewat Wi-Fi ke 1.4.8"; alat mengunduh sendiri ±1–3 menit lalu menyala ulang.',
      'Lama keterangan di layar alat setelah tempel kartu bisa diatur (Aturan absen kartu › Lama tiap layar keterangan, bawaan 5 detik per layar, 2 layar). Kartu berikutnya tetap bisa langsung ditempel.',
      'Program alat SIPRES 1.4.8.']],
    ['1.39', '28 Des 2026', ['Tempel ulang dalam 5 menit dianggap sama (layar: SDH MASUK 06:58), tidak dibaca pulang.',
      'Absen pulang baru diterima 3 jam setelah masuk; sebelum itu layar menampilkan jam masuk dan "PULANG MULAI 09:58", tidak dicatat.',
      'Setelah absen pulang, tempelan dalam 4 jam tidak dibaca sebagai masuk shift/hari berikutnya (layar: SDH PULANG).',
      'Shift dengan pilihan baru "Kerja malam untuk hari operasional berikutnya": Persiapan Minggu 19.00 tercatat sebagai absen Senin. Jadwal ke depan otomatis menyesuaikan saat aturan shift diubah.',
      'Layar alat (program 1.4.7): pesan tampil dalam dua layar (mis. MASUK 06:58 → TEPAT WAKTU / SHIFT S/D 15:00; PULANG → KERJA 8J 04M); layar diam menampilkan hari dan tanggal, ajakan tempel kartu, jumlah hadir, dan ikon kecil status di pojok.',
      'Bunyi berbeda: 1 panjang masuk, 2 panjang pulang, 2 pendek sudah tercatat, 3 pendek ditolak, 1 panjang + 3 pendek kartu belum terdaftar.',
      'Ketiga jeda (tempel ulang, pulang paling cepat, setelah pulang) bisa diatur di Alat absen SIPRES › Aturan absen kartu.']],
    ['1.38.1', '27 Des 2026', ['Tombol Hapus alat di Alat absen SIPRES (Cetak stiker/label · pasang ulang): kunci dicabut, perintah tertunda dibuang, alat hilang dari daftar; riwayat absen tetap dan bisa dipulihkan dari arsip.']],
    ['1.38', '27 Des 2026', ['Program alat SIPRES 1.4.6: Wi-Fi baru disambungkan setelah hotspot ditutup (mode Wi-Fi biasa, lebih andal), bila gagal hotspot muncul lagi beserta alasannya; menyambung Wi-Fi lebih andal (menunggu pencarian selesai, percobaan kedua dengan pancaran diturunkan dan diingat bila berhasil), sandi tidak diubah huruf besar oleh HP, dan alasan gagal dibaca langsung dari ESP32 (sandi salah, Wi-Fi tidak terlihat, WPA3, Wi-Fi login instansi, MAC diblokir) beserta kodenya; kekuatan sinyal ditampilkan saat tersambung dan diberi peringatan bila lemah; layar tidak lagi bergantian dengan pesan BOOT selama hotspot menyala; nama hotspot selalu sama dengan layar (dulu bisa muncul SIPRES-0000 saat alat baru menyala); peringatan jelas sebelum tombol BOOT menghapus semua; VCC buzzer boleh dari pin D33 (3,3 V cadangan) dan jenis buzzer bisa diganti dari halaman hotspot.',
      'Tugas aplikasi BGN: tautan resmi per peran (Presensi Portal BGN, SIPHR, SCM, Menu Planner, AKSIS, MPM, PM/Organoleptik, LPDH, PoP, Radar MBG, Core Connect, Tauwascare, SDMO) tampil di Beranda yang bertugas, dengan tombol Buka dan Sudah diisi.',
      'Pengingat notifikasi Portal bagi yang belum menandai: 2 jam sebelum batas jam (mis. Core Connect menu 16.00, konten kreatif 20.00), tugas lain pukul 13.00, tugas bulanan mulai tanggal 25.',
      'Pengaturan › Tugas aplikasi BGN: status hari ini, riwayat 14 hari, dan daftar tugas yang bisa diubah (peran, jadwal, jam, diisi tiap orang atau cukup satu).',
      'Pustaka SOP & juknis diisi dari folder resmi: 8 bab SOP (perencanaan sampai limbah, 42 SOP), SOP BGN, Juknis & pedoman, FNCA, dan 18 poster MBG.',
      'Batas Juknis pembiayaan di Anggaran: bahan baku maks Rp10.000 dan operasional maks Rp3.000 per PM per hari, dengan peringatan bila biaya per porsi melebihi.']],
    ['1.37', '27 Des 2026', ['Alat SIPRES 1.4: cukup SATU program SIPRES.ino untuk semua alat dan semua pembaruan; file tidak berisi Wi-Fi atau kunci, jadi aman diunduh berkali-kali.',
      'Pasang alat dengan KODE PASANG 6 angka yang tampil di layar alat: Alat absen SIPRES › Tambah alat › ketik kode › Pasangkan. Tidak ada lagi Buat kunci atau program per alat.',
      'Hotspot pengaturan Wi-Fi SIPRES-xxxx tanpa sandi dengan halaman yang terbuka sendiri di HP: pilih Wi-Fi dari daftar, isi sandi, alat mencoba dan memberi tahu berhasil/gagal. Menggantikan SIPRES-01-SETUP bersandi.',
      'Wi-Fi, pasangan, dan setelan buzzer tersimpan di memori alat: upload ulang program tidak menghapusnya. Tombol BOOT: tahan 3 detik = hotspot, 10 detik = mulai dari awal.',
      'Setelan Jenis modul buzzer (biasa / low level trigger) untuk buzzer yang berbunyi terus.',
      'Halaman Alat absen SIPRES kini juga ada di Kehadiran (Admin), dengan tombol Unduh program SIPRES.ino dan Panduan lengkap (PDF: bahan, warna kabel, kotak akrilik, stiker, Arduino, layar, perintah, masalah umum).',
      'Pratinjau SPS lama kini langsung dikenali sebagai riwayat (tanggal & nomor surat ikut dikirim), dan tanggal berlaku mulai dibaca dari surat.']],
    ['1.36', '27 Des 2026', ['SPS jadi acuan: unggah PDF Surat Penetapan KPM Sementara (SPS) dari BGN; Portal membaca nomor, tanggal, pokok isi surat, dan lampiran KPM (sekolah & Posyandu) lalu memasangkannya ke instansi',
      'Data instansi yang kosong (NPSN, alamat, kecamatan, desa) dilengkapi dari SPS; KPM baru bisa langsung dibuat jadi instansi; instansi aktif di luar SPS bisa dinonaktifkan sekaligus; riwayat SPS 1, 2, 3 tersimpan beserta PDF-nya',
      'Peringatan bila acuan porsi, BNBA, atau porsi harian melebihi jumlah di SPS (SPS melarang melayani melebihi yang ditetapkan)',
      'Menu Penerima manfaat dirapikan: SPS & instansi (kartu per KPM), Porsi (daftar ringkas per sekolah/Posyandu + total vs SPS), Pendataan (kartu dengan kemajuan terhadap SPS), Penerimaan (konfirmasi PIC per hari)',
      'Tab Distribusi: jadwal ritase (armada, nomor polisi, kurir, jam berangkat & ambil ompreng, instansi tujuan); nomor polisi & kurir ikut ke BAST dan surat jalan',
      'Formulir cetak (Dokumen › Formulir cetak), terisi otomatis & ber-kop: paket distribusi (ritase + BAST & surat jalan + checklist organoleptik), monitoring sesi pemorsian, monitoring kebersihan mingguan, form penerimaan/pengeluaran/pengambilan barang, daftar masuk & tanda terima insentif PIC, label kemasan makanan',
      'Gudang: catatan barang mencatat jam, nama pengambil, dan divisi (untuk form pengambilan barang)',
      'Kebersihan: satu ketukan memakai daftar area & item dari Formulir Monitoring Kebersihan SPPG',
      'Logo Halal Indonesia & SLHS di Legalitas: latar hitam/putih otomatis dihapus; tampil di website dan label kemasan hanya selama sertifikatnya tercatat dan berlaku',
      'Perbaikan: logo yang diunggah di Pengaturan tidak lagi gagal disimpan karena "terlalu panjang"',
      'SPS lama (mis. SPS 1 dan 2) bisa diunggah kapan saja sebagai riwayat tanpa mengubah instansi; hanya SPS terbaru yang menjadi acuan']],
    ['1.35', '27 Des 2026', ['Pendataan mengikuti aturan template BNBA: balita di bawah 5 tahun; ibu hamil wajib HPHT dan tidak lebih dari 42 minggu; ibu menyusui wajib data anak di bawah 2 tahun; ibu harus perempuan 10–55 tahun',
      'NIK ibu harus logis terhadap balita (NIK perempuan, ibu minimal 12 tahun lebih tua, tidak sama dengan NIK balita); NIK anak tidak sama dengan NIK ibu',
      'Data ganda ditolak: NIK/NISN yang sudah terdata di Posyandu/sekolah lain, lengkap dengan nama & instansinya',
      'Belakang kartu: "Kartu milik …, bila ditemukan hubungi … atau antarkan ke SPPG" tanpa mengulang alamat (sudah ada di depan)',
      'SIPRES 1.3 diatur dari Portal tanpa membongkar kotak: ganti Wi-Fi, buka hotspot pengaturan, matikan (siaga)/aktifkan, kirim atau hapus antrean, nyalakan ulang, perbarui program',
      'Alat membuka hotspot pengaturan sendiri bila Wi-Fi gagal lebih dari 3 menit; jam aktif alat bisa diatur (di luar jam alat siaga)',
      'Pengiriman alat ke Portal lebih andal (pengalihan diikuti sendiri, batas waktu 25 detik) dan kegagalan kirim dilaporkan ke Portal beserta artinya',
      'Tidak ada jam ganda: layar angka 4 digit menampilkan jam besar (atau jumlah hadir, bisa dipilih) dan LCD menampilkan jumlah hadir & status sambungan']],
    ['1.34', '27 Des 2026', ['Kartu petugas bergaya kop surat: logo BGN & SPPG utuh di kiri-kanan (tanpa lapisan putih), Badan Gizi Nasional, National Nutrition Agency, nama SPPG, yayasan, alamat, telepon & email, garis ganda, lalu identitas petugas lengkap',
      'Belakang kartu lebih ringkas: petunjuk absensi & peringatan berukuran kecil; tulisan "QR Absensi" (bukan cadangan/alternatif); kartu hilang: "Kartu milik …, bila ditemukan hubungi … atau kembalikan ke SPPG, alamat"',
      'NIK wajib cocok dengan tanggal lahir (digit 7–12 = DDMMYY, perempuan +40) dan jenis kelamin, untuk data orang dan penerima manfaat (termasuk NIK anak)',
      'PIC: halaman Pendataan dan Porsi dibuat ringkas — ringkasan angka, satu tombol Tambah penerima, daftar penerima berbentuk kartu, porsi per hari dengan angka besar, porsi per minggu berupa daftar hari',
      'Tombol tambah kini bertulisan "Tambah" di samping ikonnya; inisial di daftar tidak lagi memakai angka/kurung',
      'Lab uji per peran: relawan biasa, koordinator, Juru Utama Masak, Asisten Lapangan, Kepala SPPG, Pengawas Keuangan, Pengawas Gizi, petugas absen, PIC sekolah & Posyandu, lengkap dengan jadwal 7 hari, periode uji, dan penerima contoh; satu tombol menghapus semuanya termasuk data yang dibuat selama uji']],
    ['1.33', '27 Des 2026', ['Editor desain kartu petugas: pratinjau langsung sisi depan/belakang, contoh relawan, staf, atau petugas sungguhan, dan zona chip & antena (tidak ikut dicetak)',
      'Kartu bisa landscape (mendatar) atau potret (tegak); file cetak A4 otomatis 8 kartu landscape atau 9 kartu potret',
      'Banyak template kartu: salin, ganti nama, hapus, jadikan bawaan cetak, kembalikan ke awal; template dipilih saat membuat PDF',
      'Warna: identitas BGN, identitas SPPG, per divisi, atau kustom, dengan warna sekunder, latar, teks, dan ornamen',
      'Bentuk & ornamen: sudut membulat/tegas, bingkai tipis/tebal, garis pembatas, lengkungan, geometris; gaya cepat Minimalis, Formal, Institusional',
      'Elemen kartu bisa ditampilkan/disembunyikan (logo, yayasan, ID SPPG, alamat gaya kop, foto, jabatan, divisi, ID, masa berlaku) dan ukuran foto/logo/nama diatur',
      'Metode absensi di kartu: RFID, QR, Portal SPPG, RFID + QR, atau ketiganya; petunjuk di belakang kartu menyesuaikan otomatis',
      'Peringatan berikon diatur dari daftar (ikon, teks, urutan, maks. 5); kartu hilang: informasi umum SPPG atau informasi pemilik',
      'Logo dan foto lebih tajam: versi resolusi tinggi disimpan privat di Drive Portal dan dipakai saat foto dilihat besar, cetak kartu (PDF 600 dpi), dan kop surat PDF; unggah ulang logo/foto agar versi tajam tersimpan']],
    ['1.32', '26 Des 2026', ['Profil Saya khusus data diri: unggah foto profil (tampil di kanan atas menggantikan inisial), ketuk foto untuk melihatnya besar',
      'Ketuk foto/inisial di kanan atas langsung membuka Profil Saya',
      'Pengaturan untuk semua orang: Akun & keamanan (kata sandi, sidik jari/Face ID, perangkat terhubung), Notifikasi (nada & getar), Tampilan & bahasa, Aplikasi di HP ini, Bantuan & informasi; tombol Keluar di paling bawah',
      'Pengaturan sistem SPPG dipisah di bawahnya dan hanya tampil untuk pengelola',
      'Pintasan Pengajuan biaya di Profil Saya dihapus (tetap di menu Insentif dan notifikasi)',
      'Foto profil bisa diunggah dari galeri atau diambil langsung dengan kamera; tampil bulat di kepala aplikasi dan beranda',
      'Rekap kehadiran baru: pilih Harian, Mingguan (diawali hari Minggu), Bulanan, atau Pilih tanggal; tabel per hari berisi No, Nama, Divisi, No. Rekening, status tiap hari, Hadir, Terjadwal, Insentif/hari, dan Total insentif; unduh Excel dengan format yang sama',
      'Koreksi absen langsung dari rekap: ketuk kotak hari untuk mengubah status/jam beserta alasan; tanda titik menandai absen yang sudah dikoreksi']],
    ['1.31', '26 Des 2026', ['Kepala halaman ringkas: tombol Tambah kini berupa ikon di samping kolom cari, dan setiap daftar punya kolom cari',
      'Judul tidak diulang: di halaman Pengaturan cukup satu judul dan catatannya di atas (Divisi, Jabatan, Shift, Peran, Isian data diri)',
      'Struktur standar baru: Staf BGN (Pimpinan SPPG, Pengawas Gizi, Pengawas Keuangan), Pengelola Operasional, Pengelola Operasional (Admin, Pengawas Lapangan, Head Chef), Operasional Produksi, Operasional, dan Distribusi (Pengemudi, Asisten Pengemudi)',
      'Logo aplikasi memakai logo SPPG dari Pengaturan (juga ikon di tab peramban dan layar utama HP); bila belum diunggah, memakai logo BGN',
      'Pengajuan biaya cukup tiga tanda tangan: diajukan, diperiksa Pengawas Keuangan, disetujui Kepala SPPG (kolom Ketua Yayasan dihapus)']],
    ['1.30', '26 Des 2026', ['Tampilan disegarkan: kontrol lebih ringkas, dropdown berpanah, kolom cari dan saringan dalam satu baris, tanggal tidak lagi meluber di HP',
      'Anggaran: pilihan rentang (hari ini, besok, minggu ini, bulan ini, bulan lalu, pilih tanggal) dalam satu dropdown dan langsung tampil tanpa tombol',
      'Gerak halus: halaman, kartu, dan daftar muncul bertahap; tombol memantul saat ditekan; tab aktif otomatis terlihat; mengikuti pengaturan "kurangi gerakan" di HP',
      'Daftar orang lebih padat: lencana status sebaris di bawah nama',
      'Istilah "Tarif relawan" diganti "Insentif relawan" di seluruh portal']],
    ['1.29', '25 Des 2026', ['Periode pembayaran per jenis: insentif relawan mingguan, insentif PIC dua mingguan, sewa fasilitas mingguan (siklus & hari mulai minggu diatur di Pengaturan)',
      'Rekap sewa fasilitas per periode (porsi dibiayai × sewa per porsi) mengikuti alur pengesahan yang sama dan tercatat sebagai realisasi sewa di Anggaran',
      'Jenjang PM untuk insentif relawan bisa diaktifkan/dimatikan langsung di tab Jenjang PM']],
    ['1.28', '25 Des 2026', ['Pengaturan dirapikan: beranda kartu berikon per kelompok (Identitas, Organisasi, Keuangan, Operasional, Mutu & legalitas, Sistem) dengan pencarian',
      'Setiap halaman pengaturan punya kepala yang sama dan pintasan ke halaman sekelompok',
      'Halaman baru "Semua pengaturan": semua angka dan aturan (anggaran, sampel, gizi, mutu, legalitas, kartu, dll.) bisa diubah per kelompok',
      'Struktur organisasi: bagan kelompok → divisi → jabatan di Pengaturan › Divisi, klasifikasi Staf BGN/Relawan, dan tombol menerapkan struktur standar (21 jabatan) tanpa menghapus data lama']],
    ['1.27', '25 Des 2026', ['Pengajuan biaya: nomor otomatis (mis. 04/IX/2026), rincian barang dengan subtotal, terbilang, rekening tujuan, dan tanda tangan berjenjang (pemohon → Pengawas Keuangan → Kepala SPPG → Yayasan) dalam PDF berkop',
      'Status pengajuan: menunggu, disetujui, ditolak dengan alasan, dibayar; tombol Salin untuk pengajuan rutin',
      'Pengajuan yang disetujui langsung mengurangi plafon kebutuhan harian per kategori di halaman Anggaran',
      'Dokumen kini mendukung tabel berkolom (rincian barang) di tampilan, PDF, dan Word']],
    ['1.26', '25 Des 2026', ['Gizi bahan dari TKPI 2020 (1.145 bahan): cari saat menambah bahan, atau lengkapi semua bahan yang belum bergizi sekaligus dengan pratinjau',
      'Acuan AKG per kelompok sasaran (PAUD, SD, SMP, SMA, ibu hamil/menyusui, balita) menjadi usulan target gizi porsi kecil & besar; angka dan persen porsi makan diatur di Pengaturan',
      'Istilah "Upah" diganti "Insentif" (relawan & PIC) di seluruh portal',
      'Anggaran harian: PM porsi kecil/besar + sampel (bank sampel SPPG & uji organoleptik per instansi) × biaya per porsi BGN, dipecah bahan baku, sewa fasilitas, dan operasional',
      'Operasional dirinci: insentif relawan, insentif PIC, dan sisanya plafon kebutuhan harian (gas, listrik, ATK, APD, BPJS, kebersihan, dll.)']],
    ['1.25', '25 Des 2026', ['Mutu & keamanan pangan: inspeksi mandiri SLHS dari checklist resmi BGN (golongan A/B/C) dengan skor langsung, daftar temuan, dan cetak',
      'Audit HACCP: grade A/B/C dihitung otomatis dari temuan major/minor, lengkap dengan perkiraan insentif per porsi dan jadwal monev',
      'Ceklis kebersihan harian dan logbook sampah per jenis (kg) yang diisi petugas kebersihan dari Profil Saya; semua tugas, jenis sampah, dan batas diatur di Pengaturan']],
    ['1.24', '25 Des 2026', ['Pustaka SOP: unggah banyak berkas sekaligus atau impor seluruh folder Drive (jenis & judul dikenali dari nama berkas: SOP, juknis, pedoman, poster, formulir)',
      'Berkas dibuka lewat Portal sehingga tidak perlu dibagikan; QR tempel per dokumen untuk ditempel di dinding dapur']],
    ['1.23', '25 Des 2026', ['Legalitas dapur (SLHS, halal, NIB, PIRT) dengan masa berlaku dan pengingat ke Admin; tampil sebagai lencana di website publik',
      'Sertifikat keamanan pangan petugas: impor dari folder Drive (nama berkas = nama petugas), status per petugas, website hanya menampilkan jumlah',
      'Pustaka SOP & juknis per divisi: dibaca petugas di Profil Saya, bisa ditampilkan di website']],
    ['1.22', '25 Des 2026', ['Website publik: kontak lengkap (alamat ke Google Maps, telepon, email), tombol Chat WhatsApp, dan ikon Instagram, TikTok, Facebook, YouTube',
      'Diatur di Pengaturan › Profil SPPG (kolom Website · WhatsApp/Instagram/TikTok/Facebook/YouTube); hanya tautan resmi tiap layanan yang diterima']],
    ['1.21', '25 Des 2026', ['Domain sendiri didukung; alamat utama tanpa akun langsung membuka website publik (tombol Masuk di kanan atas)',
      'Pembukaan lebih cepat: website publik ikut di permintaan pertama, logo disimpan di HP dan tidak dikirim ulang, layar pembuka tampil seketika',
      'Siap ditemukan di Google: judul, deskripsi, peta situs, robots.txt, dan panduan Search Console di Pengaturan › Website publik']],
    ['1.20', '25 Des 2026', ['SIPRES program 1.2: layar angka 4 digit TM1637 (jam, jumlah hadir, In/Out/Err) dan jendela 31 × 14 mm di stiker bungkus',
      'Kesehatan alat di Pengaturan (sinyal Wi-Fi, lama menyala, memori, suhu chip) dan perintah jarak jauh: uji bunyi, kirim antrean, nyalakan ulang',
      'Pembaruan program alat lewat Wi-Fi dari Portal (program umum tanpa kunci, diperiksa MD5, gagal = program lama tetap jalan)',
      '1.20.1: uji notifikasi yang gagal karena izin Firebase kini menampilkan langkah menyetujui izin, bukan galat merah']],
    ['1.19', '25 Des 2026', ['Wi-Fi alat diisi langsung saat mengunduh program (tidak dikirim ke server); Wi-Fi alat bisa diganti dari HP lewat hotspot SIPRES-01-SETUP',
      'Pembaruan database otomatis: riwayat perubahan, dirapikan tiap malam, periksa & bersihkan bagian usang (cadangan dulu)', 'Halaman Tentang sistem + catatan pembaruan; Bantuan & kebijakan memuat kartu petugas dan SIPRES']],
    ['1.18', '25 Des 2026', ['Kartu petugas RFID + QR: desain dari Pengaturan, cetak PDF, blokir, ganti, kartu sementara, riwayat', 'Alat absen SIPRES-01: pasangkan kartu, absen offline, notifikasi alat mati, stiker bungkus & label alat',
      'Tiga cara absen (kartu, QR, aplikasi) memakai satu jalur; jadwal yang datanya rusak tidak lagi membuat absen gagal', 'Lonceng notifikasi, menu Lainnya baru, logo BGN & ID SPPG di kepala aplikasi, kredit di kaki semua halaman']],
    ['1.17', '25 Des 2026', ['Pengaturan tampilan & bahasa aplikasi, notifikasi lengkap, portal lebih cepat dibuka']],
    ['1.16', '24 Des 2026', ['Database dipisah menjadi 5 spreadsheet, dirapikan, arsip otomatis tiap malam']]
  ];
  var API = (window.PORTAL_CONFIG || {}).API_URL || '';
  var S = { token: null, sesi: null, status: null };
  var app = document.getElementById('app');

  // ---------- alat dasar ----------
  var simpan = {
    get: function (k) { try { return localStorage.getItem('sppg.' + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('sppg.' + k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem('sppg.' + k); } catch (e) {} }
  };
  /** Terjemahan (kamus di m-aplikasi.js). */
  function t(s) { return window.Portal && window.Portal.t ? window.Portal.t(s) : s; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  /** Inisial dari kata yang diawali huruf saja: "[UJI] Shift 00:00" → "US", "Keamanan 07:00–19:00" → "K" (1.34). */
  function inisial(n) {
    var kata = String(n || '').replace(/[\[\]()]/g, ' ').split(/\s+/).filter(function (x) { return /^[A-Za-z\u00C0-\u024F]/.test(x); });
    return esc((kata.length ? kata : ['?']).slice(0, 2).map(function (x) { return x.charAt(0); }).join('').toUpperCase());
  }
  function tglIndo(s) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(s || '')) return s || '';
    var b = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return Number(s.slice(8, 10)) + ' ' + b[Number(s.slice(5, 7)) - 1] + ' ' + s.slice(0, 4);
  }
  function hpTampil(h) { h = String(h || ''); return h.indexOf('62') === 0 ? '0' + h.slice(2) : h; }

  var BACA = /^(status|awal|sesi|beranda|daftar|publik|infoSaya|shiftSaya|ttdSaya|kesehatan|profilSaya|aturanKolom|pengaturanBaca|peranDaftar|kalenderMenu|menuHariIni|kebutuhanBahan|papanKehadiran|rekapKehadiran|upahRekap|indeksLayanan|penerimaanSaya|orangPilihan|pejabatDaftar|labStatus|.*(Data|Daftar|Lihat|Saya))$/;
  // 1.44: permintaan baca lain (nama aksi tanpa pola di atas, atau aksi ber-sub "aksi: daftar/data/status/…") ikut disimpan,
  // supaya membuka Mutu, Legalitas, Laporan, SIPANDAI, dsb. tidak lagi menghapus simpanan halaman lain.
  var BACA_LAIN = /^(anggaran|grafik|laporanBulanan|dbInfo|insentifJuknis|liburRekomendasi|raporRelawan|rekomendasiInfo|merek)$/;
  var BACA_SUB = /^(data|daftar|definisi|saya|status|riwayat|harian|slhs|ikhtisar|otomatis|pengetahuan|usulan|lihat|ringkas|antrean|kartu|cari|dasbor)$/;
  function bacaan(aksi, data) { return BACA.test(aksi) || BACA_LAIN.test(aksi) || !!(data && typeof data.aksi === 'string' && BACA_SUB.test(data.aksi)); }
  // Data yang selalu harus segar dari server (tidak disimpan di HP).
  var TANPA_SIMPAN = /^(kesehatan|labStatus|kartuData|ttdSaya)$/;
  function tanpaSimpan(aksi, data) { return TANPA_SIMPAN.test(aksi) || !!(data && /^(statusPasang)$/.test(data.aksi || '')); }

  // ---------- simpanan cepat di HP ----------
  // Layar langsung diisi dari data terakhir, lalu diperbarui diam-diam dari server.
  var SEGAR_MS = 20000, MAKS_SIMPAN = 1800000;
  var C = (function () { try { return JSON.parse(localStorage.getItem('sppg.cache') || '{}') || {}; } catch (e) { return {}; } })();
  var tSimpanC;
  function simpanC() {
    clearTimeout(tSimpanC);
    tSimpanC = setTimeout(function () {
      try {
        var k = Object.keys(C).sort(function (a, b) { return C[b].t - C[a].t; }), teks;
        while (true) { teks = JSON.stringify(C); if (teks.length < MAKS_SIMPAN || !k.length) break; delete C[k.pop()]; }
        localStorage.setItem('sppg.cache', teks);
      } catch (e) { try { localStorage.removeItem('sppg.cache'); } catch (x) {} }
    }, 400);
  }
  function kunciC(aksi, data) { if (data && data.lh) { data = Object.assign({}, data); delete data.lh; } return aksi + '|' + JSON.stringify(data || {}); }
  // Logo besar disimpan sekali di HP; server mengirim "gambar:<sidik>" dan isinya hanya bila HP belum punya.
  var GAMBAR = (function () { try { return JSON.parse(localStorage.getItem('sppg.gambar') || '{}') || {}; } catch (e) { return {}; } })();
  function pulihGambar(v) {
    if (!v || typeof v !== 'object') return v;
    if (v.gambar) {
      if (Object.keys(GAMBAR).length > 8) GAMBAR = {};
      Object.keys(v.gambar).forEach(function (h) { GAMBAR[h] = v.gambar[h]; });
      try { localStorage.setItem('sppg.gambar', JSON.stringify(GAMBAR)); } catch (e) {}
      delete v.gambar;
    }
    (function jalan(o) {
      Object.keys(o).forEach(function (k) {
        var x = o[k];
        if (typeof x === 'string' && x.indexOf('gambar:') === 0) o[k] = GAMBAR[x.slice(7)] || '';
        else if (x && typeof x === 'object') jalan(x);
      });
    })(v);
    return v;
  }
  function salin(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
  function isiC(aksi, data, v) { if (!tanpaSimpan(aksi, data)) { C[kunciC(aksi, data)] = { t: Date.now(), v: v }; simpanC(); } }
  function kosongkanC(semua) {
    Object.keys(C).forEach(function (k) { if (semua || !/^(status|awal)\|/.test(k)) delete C[k]; });
    simpanC();
  }
  // 1.44: setelah menyimpan, simpanan TIDAK dihapus (agar pindah halaman tetap langsung tampil), hanya ditandai lama.
  // Bacaan dalam 10 detik setelah menyimpan diambil dari server dulu, supaya hasil simpanan langsung terlihat.
  var tulisAkhir = (function () { try { return Number(localStorage.getItem('sppg.tulis') || 0); } catch (e) { return 0; } })();
  function tandaiLama() { tulisAkhir = Date.now(); try { localStorage.setItem('sppg.tulis', String(tulisAkhir)); } catch (e) {} Object.keys(C).forEach(function (k) { if (!/^(status|awal)\|/.test(k)) C[k].t = 0; }); simpanC(); }
  var tSegar, ruteSaatMinta;
  /** Data baru dari server berbeda dari yang tampil: gambar ulang layar bila aman (tidak sedang mengisi/memindai). */
  function segarkanLayar() {
    clearTimeout(tSegar);
    tSegar = setTimeout(function () {
      if (!S.sesi || location.hash !== ruteSaatMinta) return;
      if ($('.selubung') || $('video') || $('[data-tanpa-segar]')) return;
      var a = document.activeElement;
      if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
      var y = window.scrollY, r = document.documentElement;
      r.classList.add('tanpa-anim');
      jalur(true);
      window.scrollTo(0, y);
      setTimeout(function () { r.classList.remove('tanpa-anim'); }, 500);
    }, 250);
  }

  function api(aksi, data, ulang, saatBaru) {
    var baca = bacaan(aksi, data);
    if (baca && !ulang) {
      var e = tanpaSimpan(aksi, data) ? null : C[kunciC(aksi, data)];
      if (e && Date.now() - e.t < SEGAR_MS) return Promise.resolve(salin(e.v));
      var p = apiJaringan(aksi, data).then(function (v) { isiC(aksi, data, v); return v; });
      if (e && Date.now() - tulisAkhir < 10000) return p.catch(function () { return salin(e.v); });
      // Data yang ditandai lama karena ada penyimpanan: tunggu server sebentar (1,2 dtk); bila lambat, tampilkan simpanan lalu segarkan.
      if (e && e.t === 0) {
        ruteSaatMinta = location.hash;
        var tampil = false;
        return Promise.race([p.then(function (v) { tampil = true; return v; }), new Promise(function (ok) { setTimeout(ok, 1200); }).then(function () {
          if (tampil) return null;
          p.then(function (v) { if (JSON.stringify(v) !== JSON.stringify(e.v)) (saatBaru || segarkanLayar)(v); }, function () {});
          return salin(e.v);
        })]).then(function (v) { return v === null ? p : v; });
      }
      if (e) {
        ruteSaatMinta = location.hash;
        p.then(function (v) { if (JSON.stringify(v) !== JSON.stringify(e.v)) (saatBaru || segarkanLayar)(v); }, function () {});
        return Promise.resolve(salin(e.v));
      }
      return p;
    }
    if (baca) return apiJaringan(aksi, data).then(function (v) { isiC(aksi, data, v); return v; });
    return api1(aksi, data).then(function (v) { if (!/^(laporCsp)$/.test(aksi)) tandaiLama(); return v; });
  }
  function apiJaringan(aksi, data, ulang) {
    return api1(aksi, data).catch(function (e) {
      // Sinyal lemah: permintaan baca diulang sekali secara otomatis.
      if (e && e.kode === 'JARINGAN' && !ulang) return new Promise(function (ok) { setTimeout(ok, 1200); }).then(function () { return apiJaringan(aksi, data, true); });
      throw e;
    });
  }
  function api1(aksi, data) {
    return fetch(API, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ aksi: aksi, token: S.token, data: data || {}, versi: VERSI })
    }).then(function (r) { return r.json(); }, function () {
      throw { kode: 'JARINGAN', pesan: 'Tidak dapat terhubung ke server. Periksa internet Anda lalu coba lagi.' };
    }).then(function (j) {
      if (j.versi) S.versiServer = j.versi;
      if (!j.ok) {
        if (j.kode === 'SESI' && aksi !== 'masuk') { keluarLokal(); toast(j.pesan, true); }
        throw j;
      }
      return j.data;
    }, function (e) { if (e && e.pesan) throw e; throw { kode: 'JARINGAN', pesan: 'Jawaban server tidak terbaca. Coba lagi.' }; });
  }

  var tToast;
  function toast(pesan, galat) {
    var t = $('.toast'); if (t) t.remove();
    t = document.createElement('div');
    t.className = 'toast' + (galat ? ' galat' : '');
    t.setAttribute('role', galat ? 'alert' : 'status');
    t.textContent = pesan;
    document.body.appendChild(t);
    clearTimeout(tToast);
    tToast = setTimeout(function () { t.remove(); }, galat ? 6000 : 3000);
  }
  function galat(e) { toast((e && e.pesan) || 'Terjadi kendala. Coba lagi.', true); }

  function sibuk(btn, on) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.textContent; btn.textContent = 'Memproses…'; btn.disabled = true; }
    else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
  }

  /** Lembar (modal). opsi: judul, isi (html), tombol: [{label, kelas, klik(lembar)}] */
  function lembar(opsi) {
    var sel = document.createElement('div');
    sel.className = 'selubung';
    sel.innerHTML = '<div class="lembar" role="dialog" aria-modal="true" aria-label="' + esc(opsi.judul) + '">' +
      '<div class="kp"><h2 style="margin:0">' + esc(opsi.judul) + '</h2><button class="tombol-ikon" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div>' +
      '<div class="bd">' + (opsi.isi || '') + '</div>' +
      (opsi.tombol && opsi.tombol.length ? '<div class="kk">' + opsi.tombol.map(function (b, i) { return '<button class="btn ' + (b.kelas || '') + '" data-i="' + i + '">' + esc(b.label) + '</button>'; }).join('') + '</div>' : '') +
      '</div>';
    document.body.appendChild(sel);
    var obj = {
      root: sel, bd: $('.bd', sel),
      tutup: function () { sel.remove(); document.removeEventListener('keydown', esc_); }
    };
    function esc_(e) { if (e.key === 'Escape') obj.tutup(); }
    document.addEventListener('keydown', esc_);
    sel.addEventListener('click', function (e) {
      if (e.target === sel || e.target.closest('[data-tutup]')) return obj.tutup();
      var b = e.target.closest('.kk [data-i]');
      if (b) opsi.tombol[Number(b.dataset.i)].klik(obj, b);
    });
    var f = $('input,select,textarea', sel); if (f && window.innerWidth > 900) f.focus();
    return obj;
  }

  function konfirmasi(judul, pesan, labelYa, bahaya) {
    return new Promise(function (ok) {
      lembar({ judul: judul, isi: '<p>' + esc(pesan) + '</p>', tombol: [
        { label: 'Batal', klik: function (l) { l.tutup(); ok(false); } },
        { label: labelYa || 'Ya', kelas: bahaya ? 'utama bahaya' : 'utama', klik: function (l) { l.tutup(); ok(true); } }
      ] });
    });
  }

  var IKON = {
    beranda: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
    menu: 'M4 3v8a3 3 0 0 0 3 3v7M7 3v6M10 3v8a3 3 0 0 1-3 3M17 21V3c-2 1-3 4-3 8h3',
    jadwal: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4',
    kehadiran: 'M9 12l2 2 4-4M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
    upah: 'M3 7h18v12H3zM3 11h18M16 15h2',
    orang: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3',
    penerima: 'M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6',
    dokumen: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h6M9 17h6',
    gudang: 'M3 8l9-5 9 5v12H3zM3 8l9 5 9-5M12 13v8',
    penilaian: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z',
    informasi: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4',
    pengaturan: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.1V4a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    saya: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM3 22a9 9 0 0 1 18 0',
    lainnya: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    palet: 'M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4-4 4h-2a2 2 0 0 0-1.4 3.4A1.6 1.6 0 0 1 12 22zM7.5 11.5h.01M10.5 7.5h.01M15.5 7.5h.01M17.5 11.5h.01',
    bantuan: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5M12 17.5h.01',
    syarat: 'M6 2h9l5 5v15H6zM14 2v6h6M9 12h6M9 16h6M9 8h2',
    perisai: 'M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10zM9 12l2 2 4-4',
    lonceng: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0',
    ponsel: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
    kamera: 'M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    x: 'M6 6l12 12M18 6 6 18', tambah: 'M12 5v14M5 12h14', keluar: 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3',
    lokasi: 'M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', mata: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'
  };
  function ikon(n) { return '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (IKON[n] || IKON.lainnya) + '"/></svg>'; }

  // ---------- tampilan pengguna ----------
  function terapkanPreferensi() {
    // Logika yang sama dipakai di <head> index.html (sebelum halaman tampil, tanpa kedip).
    if (window.__tampilan) return window.__tampilan();
    var r = document.documentElement;
    var tema = simpan.get('tema'); if (tema === 'terang' || tema === 'gelap') r.dataset.theme = tema === 'terang' ? 'light' : 'dark'; else delete r.dataset.theme;
  }
  function terapkanMerk(sppg) {
    if (!sppg) return;
    var w = String(sppg.warna || '');
    S.warnaSppg = /^#[0-9a-f]{6}$/i.test(w) ? w : S.warnaSppg;
    if (/^#[0-9a-f]{6}$/i.test(w) && !document.documentElement.dataset.aksen) document.documentElement.style.setProperty('--utama', w);
    if (sppg.nama) document.title = sppg.nama + ' · Portal';
    pasangIkonApp(sppg.logo);
    if (!sppg.logo) logoBgn(function (src) { pasangIkonApp(src); });
  }
  /* Ikon aplikasi (tab peramban & layar utama iPhone): logo SPPG dari Pengaturan; bila belum ada, logo BGN. */
  function pasangIkonApp(src) {
    if (!src) return;
    if (simpan.get('logoApp') !== src) simpan.set('logoApp', src);
    ['icon', 'apple-touch-icon'].forEach(function (rel) {
      var ic = document.querySelector('link[rel="' + rel + '"]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: rel }));
      if (ic.getAttribute('href') !== src) { ic.removeAttribute('type'); ic.href = src; }
    });
  }
  function logoBgnTersimpan() { try { return (JSON.parse(simpan.get('logoBgn') || '{}') || {}).logo || ''; } catch (e) { return ''; } }
  /* Logo aplikasi: logo SPPG dari Pengaturan; bila belum diunggah, logo Badan Gizi Nasional. */
  function logoHtml(sppg) {
    sppg = sppg || {};
    if (sppg.logo) return '<div class="logo-bulat ada-logo"><img src="' + esc(sppg.logo) + '" alt=""></div>';
    var bgn = logoBgnTersimpan();
    if (!bgn) setTimeout(function () { logoBgn(function (src) { $$('.logo-bulat.lg-bgn:not(.terisi)').forEach(function (el) { el.classList.add('terisi'); el.innerHTML = '<img src="' + esc(src) + '" alt="Badan Gizi Nasional">'; }); }); }, 0);
    return '<div class="logo-bulat ada-logo lg-bgn' + (bgn ? ' terisi' : '') + '">' + (bgn ? '<img src="' + esc(bgn) + '" alt="Badan Gizi Nasional">' : '') + '</div>';
  }

  // ---------- mulai ----------
  /* 1.42 (K1): Content-Security-Policy di index.html. Pelanggaran dilaporkan ke server (maks. sekali per sumber per buka) supaya Admin tahu bila ada yang terblokir. */
  var cspTerlapor = {};
  document.addEventListener('securitypolicyviolation', function (e) {
    var k = (e.violatedDirective || '') + '|' + (e.blockedURI || '');
    if (cspTerlapor[k] || Object.keys(cspTerlapor).length > 5) return; cspTerlapor[k] = 1;
    try { api('laporCsp', { diblokir: String(e.blockedURI || '').slice(0, 200), arahan: e.violatedDirective, halaman: location.hash.slice(0, 40) }).catch(function () {}); } catch (x) { /* pelaporan tidak boleh mengganggu */ }
  });
  function mulai() {
    terapkanPreferensi();
    if (!API || /TEMPEL/.test(API)) {
      app.innerHTML = '<div class="layar-tengah"><div class="panel-masuk"><h1>Portal belum tersambung</h1><p>Isi alamat Web App Apps Script di berkas <b>config.js</b>, lalu muat ulang halaman ini.</p></div></div>';
      return;
    }
    S.token = simpan.get('token');
    // Alamat utama tanpa akun membuka website publik; tombol Masuk ada di website.
    if (!S.token && !location.hash.replace(/^#\/?/, '') && PUBLIK.info) history.replaceState(null, '', '#/info');
    var pub = halamanPublik();
    var tokenAwal = S.token, situs = !S.token && /^#\/info/.test(location.hash);
    var dataAwal = { t: S.token ? S.token.slice(-8) : '', lh: Object.keys(GAMBAR) };
    if (situs) dataAwal.publik = 1;
    api('awal', dataAwal, false, function (a) {
      // Data pembuka terbaru dari server (setelah layar tampil dari simpanan).
      a = pulihGambar(a);
      if (a.publik) {
        var lama = C[kunciC('publik', {})];
        isiC('publik', {}, a.publik);
        if (!S.sesi && /^#\/info/.test(location.hash) && PUBLIK.info && (!lama || JSON.stringify(lama.v) !== JSON.stringify(a.publik))) PUBLIK.info();
      }
      if (S.token !== tokenAwal) return; // sudah masuk/keluar sejak permintaan dikirim
      if (S.token && !a.sesi) return keluarLokal();
      if (a.beranda) isiC('beranda', {}, a.beranda);
      if (a.sesi && S.sesi) { S.sesi = a.sesi; terapkanMerk(a.sesi.sppg); }
      ruteSaatMinta = location.hash;
      segarkanLayar();
    }).then(function (a) {
      a = pulihGambar(a);
      if (a.publik) isiC('publik', {}, a.publik); // pembaruan datang lewat awal (saatBaru di atas), tanpa permintaan kedua
      var st = a.status;
      S.status = st; terapkanMerk(st);
      if (!st.disiapkan) return vPenyiapan();
      if (pub && !S.token) return pub();
      if (!S.token) return vMasuk();
      if (!a.sesi) { if (pub) { S.token = null; simpan.del('token'); return pub(); } keluarLokal(); return; }
      if (a.beranda) isiC('beranda', {}, a.beranda);
      setSesi(a.sesi);
    }, function (e) {
      // Server versi lama (belum diperbarui): pakai jalur lama status → sesi.
      if (e && e.kode === 'AKSI') return api('status').then(function (st) {
        S.status = st; terapkanMerk(st);
        if (!st.disiapkan) return vPenyiapan();
        if (pub) return pub();
        if (!S.token) return vMasuk();
        return api('sesi').then(function (s) { setSesi(s); }, function () { vMasuk(); });
      });
      app.innerHTML = '<div class="layar-tengah"><div class="panel-masuk"><h1>Tidak dapat terhubung</h1><p>' + esc(e.pesan) + '</p><button class="btn utama penuh" id="ulang">Coba lagi</button></div></div>';
      $('#ulang').onclick = mulai;
    });
  }

  function setSesi(s) {
    S.sesi = s; terapkanMerk(s.sppg);
    if (s.akun.harusGanti) return vGantiWajib();
    if (!location.hash) location.hash = '#/beranda'; else jalur();
  }

  function keluarLokal() { S.token = null; S.sesi = null; simpan.del('token'); kosongkanC(true); vMasuk(); }

  // ---------- penyiapan awal ----------
  var DIVISI_CONTOH = ['Persiapan', 'Pengolahan', 'Pemorsian', 'Distribusi', 'Cuci Ompreng', 'Kebersihan'];
  /** Penyiapan awal satu layar: kode, nama SPPG, akun Admin. Sisanya diisi nanti dari Beranda. */
  function vPenyiapan() {
    app.innerHTML = '<div class="layar-tengah"><form class="panel-masuk lebar" id="fp" novalidate>' +
      '<h1>Penyiapan Awal</h1><p class="mute">Cukup tiga hal. Alamat, ID SPPG, divisi, shift, dan lainnya diisi nanti dari Beranda.</p><div id="psn"></div>' +
      fInput('kode', 'Kode penyiapan', '', { wajib: 1, ket: 'Kode 6 huruf di Execution log setelah menjalankan pasangPortal.' }) +
      fInput('nama', 'Nama SPPG', '', { wajib: 1, ket: 'Contoh: SPPG Desa Sukamaju' }) +
      '<h2 style="margin-top:8px">Akun Admin</h2>' +
      fInput('a_nama', 'Nama lengkap', '', { wajib: 1 }) +
      fInput('a_hp', 'Nomor HP (dipakai untuk masuk)', '', { wajib: 1, t: 'hp' }) +
      fInput('a_sandi', 'Kata sandi', '', { wajib: 1, t: 'sandi', ket: 'Minimal 8 karakter, berisi huruf dan angka.' }) +
      fInput('a_sandi2', 'Ulangi kata sandi', '', { wajib: 1, t: 'sandi' }) +
      '<label class="f centang"><input type="checkbox" id="contoh" checked><span>Isi divisi dan shift contoh (bisa diubah nanti)</span></label>' +
      '<button class="btn utama penuh" id="ok">Selesai dan simpan</button></form></div>';
    $('#fp').onsubmit = function (e) {
      e.preventDefault();
      var v = function (id) { return $('#f_' + id).value.trim(); };
      var salah = function (p) { $('#psn').innerHTML = '<div class="pesan galat" role="alert">' + esc(p) + '</div>'; window.scrollTo(0, 0); };
      if (!v('kode') || !v('nama')) return salah('Isi kode penyiapan dan nama SPPG.');
      if (!v('a_nama') || !v('a_hp')) return salah('Isi nama dan nomor HP Admin.');
      var sandi = $('#f_a_sandi').value;
      if (sandi.length < 8 || !/\d/.test(sandi) || !/[a-z]/i.test(sandi)) return salah('Kata sandi minimal 8 karakter, berisi huruf dan angka.');
      if (sandi !== $('#f_a_sandi2').value) return salah('Kedua kata sandi tidak sama.');
      var contoh = $('#contoh').checked, b = $('#ok'); sibuk(b, true);
      api('siapkan', { kode: v('kode'), profil: { nama: v('nama') }, admin: { nama: v('a_nama'), hp: v('a_hp'), sandi: sandi },
        divisi: contoh ? DIVISI_CONTOH : [], shift: contoh ? [{ nama: 'Pagi', jam_mulai: '07:00', jam_selesai: '15:00' }] : [] }).then(function (r) {
        toast('Portal siap. Silakan masuk.');
        S.status.disiapkan = true; S.status.nama = v('nama');
        vMasuk(hpTampil(r.login));
      }, function (er) { sibuk(b, false); salah(er.pesan); });
    };
  }

  /** Isian sederhana untuk layar masuk dan penyiapan. */
  function fInput(id, label, nilai, o) {
    o = o || {};
    var tipe = o.t === 'sandi' ? 'password' : o.t === 'hp' ? 'tel' : 'text';
    var input = o.t === 'tp' ? '<textarea id="f_' + id + '">' + esc(nilai) + '</textarea>'
      : '<input id="f_' + id + '" type="' + tipe + '" value="' + esc(nilai) + '"' + (o.t === 'hp' ? ' inputmode="tel" autocomplete="tel"' : '') +
        (o.t === 'sandi' ? ' autocomplete="new-password"' : '') + (o.ac ? ' autocomplete="' + o.ac + '"' : '') + '>';
    return '<label class="f"><span class="' + (o.wajib ? 'wajib' : '') + '">' + esc(label) + '</span>' + input + (o.ket ? '<small>' + esc(o.ket) + '</small>' : '') + '</label>';
  }

  /** Kredit pembuat di kaki semua halaman: tahun dan versi mengikuti sistem. */
  function kredit() {
    var th = new Date().getFullYear(); try { var ts = (S.status && S.status.tanggal) || ''; if (/^\d{4}/.test(ts)) th = Number(ts.slice(0, 4)); } catch (e) {}
    return '<footer class="kredit"><span>Developed &amp; Designed by <b>Fatur Rizky Fahriansyah</b></span><span>Copyright &copy; ' + th + '. All Rights Reserved. &middot; V.' + esc(VERSI) + '</span></footer>';
  }

  // ---------- masuk, lupa sandi, ganti sandi ----------
  // Logo BGN untuk halaman masuk: diambil sekali lalu disimpan di peramban.
  function logoBgn(cb) {
    var v = simpan.get('logoBgn');
    if (v) { try { var o = JSON.parse(v); if (o && o.logo) return cb(o.logo); } catch (e) {} }
    api('merek', {}).then(function (r) { if (r && r.logoBgn) { simpan.set('logoBgn', JSON.stringify({ logo: r.logoBgn })); cb(r.logoBgn); } }, function () {});
  }
  var SVG_WA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.6-.3Z"/></svg>';
  var SVG_TEL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg>';

  function kerangkaMasuk(isi) {
    var st = S.status || {};
    var lg = function (src, alt, id) { return '<div class="masuk-logo"' + (id ? ' id="' + id + '"' : '') + '>' + (src ? '<img src="' + esc(src) + '" alt="' + esc(alt) + '">' : '<span>' + esc(inisial(alt)) + '</span>') + '</div>'; };
    app.innerHTML = '<div class="layar-masuk"><aside class="masuk-merek">' +
      '<div class="masuk-logo-baris">' + lg('', 'BGN', 'lg_bgn') + (st.logo ? lg(st.logo, st.nama || 'SPPG') : '') + '</div>' +
      '<span class="masuk-label">' + esc(t('Program Makan Bergizi Gratis')) + '</span>' +
      '<h1>' + esc(st.nama || 'Portal SPPG') + '</h1>' +
      '<p>' + esc(t('Portal kerja relawan dan pengelola: jadwal, kehadiran, menu, penerima manfaat, insentif, dan dokumen dalam satu tempat.')) + '</p>' +
      '<a class="masuk-web" href="#/info">' + esc(t('Lihat website SPPG')) + ' &rsaquo;</a></aside>' +
      '<main class="masuk-isi"><div class="masuk-kartu">' + isi + '</div><p class="masuk-kaki">' + esc(t('Badan Gizi Nasional')) + ' · ' + esc(st.nama || 'SPPG') + '</p>' +
      '<p class="masuk-tautan"><a href="#/syarat">' + esc(t('Syarat & Ketentuan')) + '</a><a href="#/privasi">' + esc(t('Kebijakan Privasi')) + '</a><a href="#/bantuan">' + esc(t('Bantuan')) + '</a>' + (window.Portal.tombolBahasa ? window.Portal.tombolBahasa() : '') + '</p>' + kredit() + '</main></div>';
    logoBgn(function (src) { var el = $('#lg_bgn'); if (el) el.innerHTML = '<img src="' + esc(src) + '" alt="Badan Gizi Nasional">'; });
  }

  function vMasuk(loginAwal) {
    if (!/^#\/masuk/.test(location.hash)) history.replaceState(null, '', location.href.split('#')[0] + '#/masuk');
    kerangkaMasuk('<form id="fm" novalidate><h2>' + esc(t('Masuk')) + '</h2><p class="mute">' + esc(t('Gunakan nomor HP dan kata sandi akun Anda.')) + '</p>' +
      '<div id="psn"></div>' +
      '<label class="f"><span>' + esc(t('Nomor HP')) + '</span><div class="masuk-input"><span class="masuk-awal">' + SVG_TEL + '</span><input id="f_login" inputmode="tel" autocomplete="username" placeholder="08xx xxxx xxxx" value="' + esc(loginAwal || '') + '"></div><small>' + esc(t('Bisa juga memakai NIK.')) + '</small></label>' +
      '<label class="f"><span>' + esc(t('Kata sandi')) + '</span><div class="masuk-input"><input id="f_sandi" type="password" autocomplete="current-password" placeholder="' + esc(t('Kata sandi')) + '"><button type="button" class="tombol-ikon" id="lihat" aria-label="Tampilkan sandi">' + ikon('mata') + '</button></div></label>' +
      '<div class="masuk-lupa"><button type="button" class="tautan" id="lupa">' + esc(t('Lupa kata sandi?')) + '</button></div>' +
      '<button class="btn utama penuh besar" id="masuk">' + esc(t('Masuk')) + '</button><div id="bio_masuk"></div></form>');
    var berhasil = function (r) { kosongkanC(true); S.token = r.token; simpan.set('token', r.token); setSesi(r.sesi); };
    (window.Portal.MASUK || []).forEach(function (f) { try { f(berhasil); } catch (e) {} });
    $('#lihat').onclick = function () { var i = $('#f_sandi'); i.type = i.type === 'password' ? 'text' : 'password'; };
    $('#lupa').onclick = function () { vLupa($('#f_login').value); };
    $('#fm').onsubmit = function (e) {
      e.preventDefault();
      var b = $('#masuk'); sibuk(b, true);
      api('masuk', { login: $('#f_login').value, sandi: $('#f_sandi').value, perangkat: navigator.userAgent.slice(0, 100) }).then(berhasil, function (er) { sibuk(b, false); $('#psn').innerHTML = '<div class="pesan galat" role="alert">' + esc(er.pesan) + '</div>'; });
    };
    if (!loginAwal) $('#f_login').focus(); else $('#f_sandi').focus();
  }

  /** Lupa sandi: hubungi Admin (WhatsApp/telepon); bila WhatsApp server aktif, bisa juga minta kode sendiri. */
  function vLupa(loginAwal) {
    var st = S.status || {}, login = loginAwal || '', tahap = 0, adm = st.kontakAdmin;
    function waAdmin() {
      var teks = 'Halo ' + (adm ? adm.nama : 'Admin') + ', saya lupa kata sandi Portal ' + (st.nama || 'SPPG') + '.' + (login ? ' Nomor HP akun saya: ' + login + '.' : '') + ' Mohon dibantu atur ulang. Terima kasih.';
      return 'https://wa.me/' + adm.hp + '?text=' + encodeURIComponent(teks);
    }
    function gambar(pesan) {
      var h = '<h2>Lupa kata sandi</h2>';
      if (tahap === 0) {
        h += '<p class="mute">' + (st.lupaCara === 'OTOMATIS' ? 'Kode atur ulang dikirim otomatis ke WhatsApp nomor Anda.' : st.lupaSandiAktif ? 'Hubungi Admin, atau minta kode atur ulang otomatis ke WhatsApp Anda.' : 'Admin SPPG akan mengatur ulang kata sandi Anda dan memberi kata sandi sementara.') + '</p>' +
          '<label class="f"><span>Nomor HP akun Anda</span><div class="masuk-input"><span class="masuk-awal">' + SVG_TEL + '</span><input id="f_login" inputmode="tel" placeholder="08xx xxxx xxxx" value="' + esc(login) + '"></div></label>' +
          (st.lupaCara === 'OTOMATIS' ? '' : adm ? '<div class="masuk-admin"><div class="masuk-admin-k"><span class="tl-inisial">' + esc(inisial(adm.nama)) + '</span><div><b>' + esc(adm.nama) + '</b><span>Admin SPPG</span></div></div>' +
              '<a class="btn wa penuh" id="ke_wa" target="_blank" rel="noopener" href="#">' + SVG_WA + ' WhatsApp Admin</a>' +
              '<a class="btn penuh" href="tel:+' + esc(adm.hp) + '">' + SVG_TEL + ' Telepon Admin</a></div>'
            : '<div class="pesan info">Hubungi Admin SPPG secara langsung untuk mengatur ulang kata sandi.</div>') +
          (st.lupaSandiAktif ? (st.lupaCara === 'OTOMATIS' ? '' : '<div class="masuk-atau"><span>atau</span></div>') + '<button class="btn ' + (st.lupaCara === 'OTOMATIS' ? 'utama ' : '') + 'penuh" id="kode">Kirim kode ke WhatsApp saya</button>' : '');
      } else if (tahap === 1) {
        h += '<p class="mute">Kode 6 angka akan dikirim ke WhatsApp nomor Anda.</p><div id="psn"></div>' + fInput('login', 'Nomor HP terdaftar', login, { t: 'hp' }) + '<button class="btn utama penuh" id="ok">Kirim kode</button>';
      } else {
        h += '<div class="pesan info">' + esc(pesan || '') + '</div><div id="psn"></div>' + fInput('kode', 'Kode dari WhatsApp', '', { ac: 'one-time-code' }) +
          fInput('baru', 'Kata sandi baru', '', { t: 'sandi', ket: 'Minimal 8 karakter, berisi huruf dan angka.' }) + fInput('baru2', 'Ulangi kata sandi baru', '', { t: 'sandi' }) + '<button class="btn utama penuh" id="ok">Simpan kata sandi</button>';
      }
      h += '<p style="text-align:center;margin:16px 0 0"><button class="tautan" id="balik">&lsaquo; Kembali ke halaman masuk</button></p>';
      kerangkaMasuk(h);
      $('#balik').onclick = function () { vMasuk(login); };
      if (tahap === 0) {
        var inp = $('#f_login'), wa = $('#ke_wa');
        var segarWa = function () { login = inp.value.trim(); if (wa) wa.href = waAdmin(); };
        inp.oninput = segarWa; segarWa();
        if ($('#kode')) $('#kode').onclick = function () { login = inp.value.trim(); tahap = 1; gambar(); };
        return;
      }
      $('#ok').onclick = function () {
        var b = this; sibuk(b, true);
        var salah = function (e) { sibuk(b, false); $('#psn').innerHTML = '<div class="pesan galat" role="alert">' + esc(e.pesan) + '</div>'; };
        if (tahap === 1) {
          login = $('#f_login').value;
          api('lupaMinta', { login: login }).then(function (r) { tahap = 2; gambar(r.pesan); }, salah);
        } else {
          if ($('#f_baru').value !== $('#f_baru2').value) return salah({ pesan: 'Kedua kata sandi tidak sama.' });
          api('lupaSetel', { login: login, kode: $('#f_kode').value, sandiBaru: $('#f_baru').value }).then(function () {
            toast('Kata sandi diganti. Silakan masuk.'); vMasuk(login);
          }, salah);
        }
      };
    }
    if (adm && st.lupaCara) gambar();
    else {
      kerangkaMasuk('<div class="kerangka"></div><div class="kerangka"></div>');
      api('status', {}).then(function (r) { S.status = Object.assign(S.status || {}, r); st = S.status; adm = st.kontakAdmin; gambar(); }, function () { gambar(); });
    }
  }

  function vGantiWajib() {
    app.innerHTML = '<div class="layar-tengah"><div class="panel-masuk"><h1>Buat kata sandi Anda</h1><p class="mute">Anda masuk dengan kata sandi sementara. Ganti dengan kata sandi milik Anda sendiri.</p><div id="psn"></div>' +
      fInput('lama', 'Kata sandi sementara', '', { t: 'sandi' }) + fInput('baru', 'Kata sandi baru', '', { t: 'sandi', ket: 'Minimal 8 karakter, berisi huruf dan angka.' }) +
      fInput('baru2', 'Ulangi kata sandi baru', '', { t: 'sandi' }) + '<button class="btn utama penuh" id="ok">Simpan</button>' +
      '<p style="text-align:center;margin:14px 0 0"><button class="tautan" id="keluar">Keluar</button></p></div></div>';
    $('#keluar').onclick = function () { api('keluar').catch(function () {}); keluarLokal(); };
    $('#ok').onclick = function () {
      var b = this;
      if ($('#f_baru').value !== $('#f_baru2').value) { $('#psn').innerHTML = '<div class="pesan galat">Kedua kata sandi tidak sama.</div>'; return; }
      sibuk(b, true);
      api('gantiSandi', { lama: $('#f_lama').value, baru: $('#f_baru').value }).then(function () { return api('sesi'); }).then(function (s) {
        toast('Kata sandi tersimpan.'); location.hash = '#/beranda'; setSesi(s);
      }, function (e) { sibuk(b, false); $('#psn').innerHTML = '<div class="pesan galat">' + esc(e.pesan) + '</div>'; });
    };
  }

  // ---------- kerangka aplikasi ----------
  var RUTE = {
    beranda: vBeranda, menu: segera, jadwal: segera, kehadiran: segera, upah: segera, orang: vOrang, penerima: vPenerima,
    dokumen: segera, gudang: segera, penilaian: segera, informasi: segera, pengaturan: vPengaturan, saya: function (main, sub) { if (sub === 'tampilan') { location.hash = '#/pengaturan/tampilan'; return; } vSaya(main); }
  };
  /** Halaman tanpa masuk: #/daftar/<token>, #/cek/<kode>, #/info, #/adu */
  var PUBLIK = { masuk: function () { if (S.sesi) { location.hash = '#/beranda'; return; } vMasuk(); } };
  function halamanPublik() {
    var bag = location.hash.replace(/^#\/?/, '').split('/');
    var f = PUBLIK[bag[0]];
    return f ? function () { f(bag.slice(1).join('/')); } : null;
  }
  var SEGERA = {
    menu: ['Perencanaan Menu', 'Tahap 2', 'Bank Menu, paket Senin–Jumat, gizi porsi kecil dan besar, kebutuhan bahan, dan daftar belanja.'],
    jadwal: ['Jadwal', 'Tahap 4', 'Periode, kalender operasional, pola shift per divisi, pembuatan jadwal otomatis, dan libur giliran.'],
    kehadiran: ['Kehadiran', 'Tahap 4', 'Petugas memindai QR relawan, papan hari ini, izin, koreksi, dan rekap.'],
    upah: ['Insentif', 'Tahap 5', 'Tarif bertanggal berlaku, standar jenjang PM, insentif PIC, kunci periode, dan slip.'],
    dokumen: ['Dokumen & Surat', 'Tahap 6', 'BAST, surat jalan, surat keluar-masuk, PKS relawan dan PIC, nomor otomatis, dan arsip.'],
    gudang: ['Gudang', 'Tahap 6', 'Stok, terima barang, bon bahan, opname, retur, dan pemasok.'],
    penilaian: ['Penilaian', 'Tahap 5', 'Penilaian kinerja relawan bulanan (SIKERJA) dan penilaian layanan SPPG oleh PIC.'],
    informasi: ['Informasi', 'Tahap 6', 'Pengumuman, notifikasi, pengaduan publik, dan website.']
  };
  /** 1.50: "kehadiran=SIPRES|Sistem Presensi Relawan;..." dari Pengaturan › NAMA_SISTEM → "SIPRES · Sistem Presensi Relawan". */
  function namaSistem(r) {
    var peta = String((S.sesi && S.sesi.namaSistem) || '').split(';'), h = '';
    peta.forEach(function (x) { var p = x.split('='); if (p.length > 1 && p[0].trim().toLowerCase() === r) { var q = p.slice(1).join('=').split('|'); h = q[0].trim() + (q[1] ? ' · ' + q[1].trim() : ''); } });
    return h;
  }
  function modulDariRute(r) { return r === 'saya' ? 'SAYA' : r.toUpperCase(); }
  function namaModul(k) { var m = (S.sesi.menu || []).filter(function (x) { return x.k === k; })[0]; return m ? m.nama : (k === 'SAYA' ? 'Profil Saya' : k); }
  function bolehLihat(r) { if (r === 'sifoto' || r === 'sipindai') return !!S.sesi.bukti; if (r === 'periksa') return !!S.sesi.periksa; return r === 'saya' || r === 'pengajuan' || r === 'pengaturan' || r === 'laporan' || r === 'sipandai' || r === 'kendala' || r === 'panduan' || ((r === 'alergi' || r === 'tahunajaran') && hak('PENERIMA').tingkat) || (S.sesi.menu || []).some(function (m) { return m.k === r.toUpperCase(); }); }
  function hak(k) { return (S.sesi.hak || {})[k] || { tingkat: '', cakupan: '' }; }
  function bolehUbah(k) { var h = hak(k); return (h.tingkat === 'UBAH' || h.tingkat === 'SETUJU'); }

  function jalur() {
    if (!S.sesi) return;
    var bag = location.hash.replace(/^#\/?/, '').split('/');
    var r = bag[0] || 'beranda', sub = bag[1] || '';
    if (!RUTE[r] && PUBLIK[r]) { PUBLIK[r](bag.slice(1).join('/')); return; } // S&K, privasi, bantuan, website juga bisa dibuka setelah masuk
    if (!RUTE[r] || !bolehLihat(r)) { location.hash = '#/beranda'; return; }
    $$('.selubung').forEach(function (e) { e.remove(); }); // lembar yang masih terbuka ditutup saat pindah halaman
    kerangka(r);
    var main = $('main');
    var sis = namaSistem(r); if (sis) main.setAttribute('data-sistem', sis); else main.removeAttribute('data-sistem'); // 1.50: nama sistem di atas halaman
    main.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div><div class="kerangka"></div>';
    RUTE[r](main, sub, r);
    window.scrollTo(0, 0);
  }

  function kerangka(aktif) {
    var s = S.sesi;
    var menu = s.menu.map(function (m) { return { r: m.k.toLowerCase(), nama: t(m.nama) }; });
    if (!menu.some(function (m) { return m.r === 'pengaturan'; })) menu.push({ r: 'pengaturan', nama: t('Pengaturan') }); // pengaturan pribadi untuk semua orang
    var samping = menu.map(function (m) { return '<a href="#/' + m.r + '" class="' + (m.r === aktif ? 'aktif' : '') + '">' + ikon(m.r) + esc(m.nama) + '</a>'; }).join('');
    // Bilah bawah sesuai peran: yang paling sering dipakai lebih dulu.
    var urut = s.admin ? null : s.relawan ? ['beranda', 'kehadiran', 'jadwal', 'upah'] : s.pic ? ['beranda', 'penerima', 'menu', 'upah'] : null;
    var utama = urut ? urut.map(function (k) { return menu.filter(function (m) { return m.r === k; })[0]; }).filter(Boolean) : [];
    menu.forEach(function (m) { if (utama.length < 4 && utama.indexOf(m) < 0) utama.push(m); });
    var bawah = utama.map(function (m) { return '<a href="#/' + m.r + '" class="' + (m.r === aktif ? 'aktif' : '') + '">' + ikon(m.r) + '<span>' + esc(m.nama.split(' ')[0]) + '</span></a>'; }).join('') +
      '<button id="lainnya" class="' + (utama.some(function (m) { return m.r === aktif; }) ? '' : 'aktif') + '">' + ikon('lainnya') + '<span>' + esc(t('Lainnya')) + '</span></button>';
    var judul = aktif === 'saya' ? t('Profil Saya') : t(namaModul(aktif.toUpperCase()));
    var idSppg = s.sppg.nomor ? 'ID SPPG: ' + s.sppg.nomor : (s.sppg.kabupaten || '');
    var duaLogo = '<span class="lg-duo">' + logoHtml(s.sppg) + '</span>';
    app.innerHTML = '<div class="app"><nav class="samping" aria-label="Menu utama"><div class="merk">' + duaLogo + '<div><b>' + esc(s.sppg.nama || 'Portal SPPG') + '</b><small>' + esc(idSppg) + '</small></div></div>' + samping +
      '<a href="#/saya" class="' + (aktif === 'saya' ? 'aktif' : '') + '">' + ikon('saya') + esc(t('Profil Saya')) + '</a></nav>' +
      '<div class="isi"><header class="atas"><div class="atas-kiri"><a class="merk-hp" href="#/beranda" aria-label="Beranda">' + duaLogo + '<span class="merk-t"><b>' + esc(s.sppg.nama || 'Portal SPPG') + '</b><small>' + esc(idSppg) + '</small></span></a><span class="judul">' + esc(judul) + '</span></div>' +
      '<div class="atas-kanan"><button class="lonceng" id="lonceng" aria-label="' + esc(t('Notifikasi')) + '">' + ikon('lonceng') + '<i class="titik" hidden></i></button>' +
      '<button class="avatar" id="akunku" aria-label="Profil Saya">' + (s.orang.foto ? '<img src="' + esc(s.orang.foto) + '" alt="">' : inisial(s.orang.panggilan || s.orang.nama)) + '</button></div></header>' +
      '<main id="main"></main>' + kredit() + '</div><nav class="bawah" aria-label="Menu bawah">' + bawah + '</nav></div>';
    $('#akunku').onclick = function () { location.hash = '#/saya'; };
    $('#lonceng').onclick = bukaLonceng;
    isiLonceng();
    $('#lainnya').onclick = function () {
      var isi = '<div class="menu-semua"><div class="ms-merk">' + duaLogo + '<div><b>' + esc(s.sppg.nama || 'Portal SPPG') + '</b><small>' + esc(idSppg) + '</small></div></div><nav>' +
        menu.map(function (m) { return '<a href="#/' + m.r + '" class="' + (m.r === aktif ? 'aktif' : '') + '">' + ikon(m.r) + '<span>' + esc(m.nama) + '</span></a>'; }).join('') +
        '<a href="#/saya" class="' + (aktif === 'saya' ? 'aktif' : '') + '">' + ikon('saya') + '<span>' + esc(t('Profil Saya')) + '</span></a>' +
        '</nav>' + kredit() + '</div>';
      var l = lembar({ judul: t('Semua menu'), isi: isi });
      $('.lembar', l.root).classList.add('lembar-menu');
      $$('a', l.root).forEach(function (a) { a.addEventListener('click', function () { l.tutup(); }); });
    };
  }

  // ---------- lonceng notifikasi: perlu tindakan + pengumuman ----------
  function pengumumanDibaca() { try { return JSON.parse(simpan.get('pgmDibaca') || '[]'); } catch (e) { return []; } }
  function isiLonceng(data, segar) {
    var tampil = function (r) {
      var b = $('#lonceng'); if (!b || !r) return;
      var dibaca = pengumumanDibaca(), n = (r.tindakan || []).reduce(function (x, a) { return x + (Number(a.jumlah) || 0); }, 0) + (r.pengumuman || []).filter(function (p) { return dibaca.indexOf(p.id) < 0; }).length;
      var t0 = $('.titik', b); t0.hidden = !n; t0.textContent = n > 99 ? '99+' : n;
      var lalu = S.notifN; S.notifN = n; // nada & getar saat jumlah notifikasi bertambah ketika aplikasi terbuka
      if (lalu != null && n > lalu && window.Portal.putarNada) window.Portal.putarNada();
      b.setAttribute('aria-label', t('Notifikasi') + (n ? ' (' + n + ')' : ''));
    };
    if (data) return tampil(data);
    api('infoSaya', {}, !!segar).then(tampil, function () {});
    if (!S.cekNotif) S.cekNotif = setInterval(function () { if (S.sesi && document.visibilityState === 'visible' && $('#lonceng')) isiLonceng(null, true); }, 180000); // cek tiap 3 menit saat aplikasi terbuka
  }
  function bukaLonceng() {
    var l = lembar({ judul: t('Notifikasi'), isi: '<div class="kerangka"></div>' });
    api('infoSaya').then(function (r) {
      var dibaca = pengumumanDibaca(), td = r.tindakan || [], pg = r.pengumuman || [];
      var h = '<div class="notif-daftar">';
      h += '<h3>' + esc(t('Perlu tindakan')) + '</h3>' + (td.length ? td.map(function (a) { return '<a class="notif-item" href="' + esc(a.ke) + '"><span class="notif-angka">' + esc(a.jumlah) + '</span><span>' + esc(t(a.label)) + '</span><span class="mute">›</span></a>'; }).join('') : '<p class="mute kecil">' + esc(t('Tidak ada yang perlu ditindaklanjuti.')) + '</p>');
      h += '<h3>' + esc(t('Pengumuman')) + '</h3>' + (pg.length ? pg.slice(0, 8).map(function (p) { return '<div class="notif-item pgm' + (dibaca.indexOf(p.id) < 0 ? ' baru' : '') + '"><span class="notif-titik"></span><span><b>' + esc(p.judul) + '</b><span class="kecil mute">' + esc(tglIndo(p.tanggal)) + (p.penting ? ' · ' + esc(t('Penting')) : '') + '</span><span class="kecil">' + esc(String(p.isi || '').slice(0, 220)) + '</span></span></div>'; }).join('') : '<p class="mute kecil">' + esc(t('Belum ada pengumuman.')) + '</p>');
      h += '<a class="btn penuh" href="#/saya" style="margin-top:12px">' + esc(t('Atur notifikasi di HP ini')) + '</a></div>';
      l.bd.innerHTML = h;
      $$('a', l.root).forEach(function (a) { a.addEventListener('click', function () { l.tutup(); }); });
      simpan.set('pgmDibaca', JSON.stringify(pg.map(function (p) { return p.id; }).concat(dibaca).slice(0, 200)));
      isiLonceng(r);
    }, function (e) { l.bd.innerHTML = '<p class="mute">' + esc(e.pesan || 'Notifikasi belum bisa dimuat.') + '</p>'; });
  }

  function segera(main, sub, r) {
    var x = SEGERA[r] || [r, '', ''];
    main.innerHTML = '<div class="kartu kosong"><b>' + esc(x[0]) + ' dibangun di ' + esc(x[1]) + '</b><p>' + esc(x[2]) + '</p><p class="kecil">Struktur hak akses dan menunya sudah siap, jadi modul ini akan muncul di tempat yang sama tanpa perlu mengatur ulang.</p></div>';
  }

  function tabHtml(daftar, aktif, dasar) {
    return '<div class="tab" role="tablist">' + daftar.map(function (t) {
      return '<button role="tab" aria-selected="' + (t[0] === aktif) + '" class="' + (t[0] === aktif ? 'on' : '') + '" data-ke="#/' + dasar + '/' + t[0] + '">' + esc(t[1]) + '</button>';
    }).join('') + '</div>';
  }
  function pasangTab(root) {
    $$('[data-ke]', root).forEach(function (b) { b.onclick = function () { location.hash = b.dataset.ke; }; });
    // Tab aktif digeser ke tengah agar terlihat di layar sempit.
    $$('.tab', root).forEach(function (t) { var on = $('button.on', t); if (on && t.scrollWidth > t.clientWidth) t.scrollLeft = Math.max(0, on.offsetLeft - (t.clientWidth - on.offsetWidth) / 2); });
  }
  function kosong(judul, ket, tombol) { return '<div class="kartu kosong"><b>' + esc(judul) + '</b><p>' + esc(ket || '') + '</p>' + (tombol || '') + '</div>'; }
  function gagalMuat(main, e, ulang) {
    main.innerHTML = '<div class="kartu kosong"><b>Data belum bisa dimuat</b><p>' + esc(e.pesan) + '</p><button class="btn utama" id="ulang">Coba lagi</button></div>';
    $('#ulang').onclick = ulang;
  }

  // ---------- beranda ----------
  /** 1.44: urutan Beranda tetap, apa pun urutan modul menambahkan kartunya:
   *  sapaan → shift saya → yang perlu ditindaklanjuti → pintasan → kehadiran → tugas → menu → insentif → tautan → angka → data diri → penyiapan. */
  var URUT_BERANDA = [['.sapa', 10], ['.b-shift', 12], ['.perhatian', 20], ['.b-tindakan', 21], ['.b-ajuan', 22], ['.kesiapan', 23], ['.aksi-cepat', 30], ['.b-pindai', 31], ['.b-hadir', 32],
    ['#beranda_tugas', 34], ['#kartu_tbg', 35], ['.b-menu', 40], ['.kartu-rapor', 44], ['.b-insentif', 45], ['.b-tautan', 50], ['#beranda_teladan', 60], ['.b-ringkas', 70], ['.b-divisi', 70], ['.b-lengkapi', 80], ['.b-penyiapan', 85]];
  function susunBeranda(main) {
    var anak = Array.prototype.slice.call(main.children), nilai = function (el) { for (var i = 0; i < URUT_BERANDA.length; i++) if (el.matches(URUT_BERANDA[i][0])) return URUT_BERANDA[i][1]; return 55; };
    anak.map(function (el, i) { return { el: el, n: nilai(el), i: i }; }).sort(function (a, b) { return a.n - b.n || a.i - b.i; }).forEach(function (x) { main.appendChild(x.el); });
    // Tautan kecil (Grafik & laporan, Tanya SIPANDAI) dijajar dua kolom
    var t = $$('.b-tautan', main); if (t.length > 1) { var g = document.createElement('div'); g.className = 'b-tautan-grup'; t[0].parentNode.insertBefore(g, t[0]); t.forEach(function (x) { g.appendChild(x); }); }
  }
  function vBeranda(main) {
    api('beranda').then(function (b) {
      var jam = new Date().getHours();
      var salam = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam';
      var s = S.sesi, h = '';
      var hariN = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][new Date(b.tanggal + 'T00:00:00').getDay()] || '';
      h += '<div class="sapa"><div><span class="sapa-tgl">' + esc(hariN) + ', ' + esc(tglIndo(b.tanggal)) + '</span><h1>' + salam + ', ' + esc(s.orang.panggilan || String(s.orang.nama || '').split(' ')[0]) + '</h1>' +
        '<p>' + esc(b.sppg || '') + ' · ' + esc(s.peran.map(function (p) { return p.nama; }).slice(0, 2).join(', ')) + '</p></div>' +
        (s.orang.foto ? '<img class="sapa-foto" src="' + esc(s.orang.foto) + '" alt="">' : '<span class="sapa-foto">' + inisial(s.orang.panggilan || s.orang.nama) + '</span>') + '</div>';
      var kl = b.saya && b.saya.kelengkapan;
      if (kl && kl.total && kl.persen < 100 && !s.pemasok) {
        h += '<a class="kartu b-lengkapi" href="#/saya" style="display:block;text-decoration:none;color:inherit;margin-bottom:14px"><div class="baris antara"><b>Lengkapi data diri Anda</b><span class="lencana kuning">' + kl.terisi + ' dari ' + kl.total + '</span></div>' +
          '<div class="batang" style="margin:10px 0 6px"><i style="width:' + kl.persen + '%"></i></div><span class="kecil mute">Belum diisi: ' + esc(kl.kurang.slice(0, 4).join(', ')) + (kl.kurang.length > 4 ? ', …' : '') + '</span></a>';
      }
      if (b.tindakan && b.tindakan.length) {
        h += '<div class="kartu sorot b-tindakan" style="margin-bottom:14px"><h2 style="margin-top:0">Perlu tindakan</h2>' + b.tindakan.map(function (x) {
          return '<a class="cek" href="' + esc(x.ke) + '"><span class="lencana kuning">' + x.jumlah + '</span><span>' + esc(x.label) + '</span></a>';
        }).join('') + '</div>';
      }
      if (b.kesiapan && b.kesiapan.butir && b.kesiapan.butir.length) {
        // 1.41: kesiapan operasional 7 hari ke depan (pengelola)
        var K = b.kesiapan.butir, mslh = K.filter(function (x) { return x.status !== 'ok'; }), ok = K.length - mslh.length;
        h += '<div class="kartu kesiapan" style="margin-bottom:14px"><div class="baris antara"><h2 style="margin:0">Kesiapan operasional</h2><span class="lencana ' + (mslh.some(function (x) { return x.status === 'merah'; }) ? 'merah' : mslh.length ? 'kuning' : 'hijau') + '">' + (mslh.length ? mslh.length + ' perlu dibereskan' : 'Siap') + '</span></div>' +
          '<p class="kecil mute" style="margin:4px 0 6px">7 hari ke depan · ' + b.kesiapan.hari + ' hari operasional</p>' +
          (mslh.length ? mslh : K).map(function (x) { return '<a class="cek ks-' + x.status + '" href="' + esc(x.ke) + '"><span class="ks-titik"></span><span>' + esc(x.label) + '</span></a>'; }).join('') +
          (mslh.length && ok ? '<p class="kecil mute" style="margin:6px 0 0">' + ok + ' hal lain sudah siap.</p>' : '') + '</div>';
      }
      (window.Portal.BERANDA || []).forEach(function (f) { h += f(b) || ''; });
      if (b.ringkas) {
        var R = b.ringkas;
        h += '<div class="angka4 b-ringkas" style="margin-bottom:14px">' + [['Relawan aktif', R.relawanAktif, '#/orang/relawan'], ['Divisi', R.divisi, '#/pengaturan/divisi'], ['Shift', R.shift, '#/pengaturan/shift'], ['Instansi aktif', R.instansi, '#/penerima/instansi']].map(function (x) {
          return '<a class="kartu" href="' + x[2] + '" style="text-decoration:none;color:inherit"><div class="angka">' + esc(x[1]) + '</div><span class="mute">' + esc(x[0]) + '</span></a>';
        }).join('') + '</div>';
        if (b.ajuanMenunggu) h += '<a class="kartu b-ajuan" href="#/orang/ajuan" style="display:block;text-decoration:none;color:inherit;margin-bottom:14px"><div class="baris antara"><b>Perlu tindakan: ajuan perubahan data</b><span class="lencana kuning">' + b.ajuanMenunggu + ' menunggu</span></div></a>';
        var belum = b.penyiapan.filter(function (x) { return !x.selesai; }).length;
        var tujuan = { profil: '#/pengaturan/profil', divisi: '#/pengaturan/divisi', jabatan: '#/pengaturan/jabatan', shift: '#/pengaturan/shift', relawan: '#/orang/relawan', instansi: '#/penerima/instansi', wa: '#/pengaturan/wa', tarif: '#/upah/tarif', menu: '#/menu/bank' };
        if (belum) {
          // 1.44: dilipat — cukup satu baris kemajuan; rincian dibuka bila perlu
          h += '<details class="kartu b-penyiapan" style="margin-bottom:14px"><summary class="baris antara"><b>Penyiapan portal</b><span class="lencana">' + (b.penyiapan.length - belum) + ' dari ' + b.penyiapan.length + '</span></summary>' +
            '<div class="batang" style="margin:10px 0 4px"><i style="width:' + Math.round((b.penyiapan.length - belum) * 100 / b.penyiapan.length) + '%"></i></div>' +
            b.penyiapan.map(function (x) { return '<a class="cek" href="' + tujuan[x.k] + '" style="text-decoration:none;color:inherit"><span class="bul ' + (x.selesai ? 'ya' : '') + '">' + (x.selesai ? '✓' : '') + '</span><span>' + esc(x.label) + '</span></a>'; }).join('') + '</details>';
        }
        // 1.44: "Relawan aktif per divisi" dipindah ke Grafik & laporan (Beranda hanya yang perlu dilihat hari ini)
      } else if (b.divisiSaya) {
        h += '<div class="kartu b-divisi"><span class="mute">Divisi Anda</span><div class="angka">' + esc(b.divisiSaya.nama || '-') + '</div><span>' + b.divisiSaya.jumlah + ' relawan aktif</span></div>';
      } else {
        h += '<div class="grid">' + S.sesi.menu.filter(function (m) { return m.k !== 'BERANDA'; }).map(function (m) {
          return '<a class="kartu" href="#/' + m.k.toLowerCase() + '" style="text-decoration:none;color:inherit"><div class="baris">' + ikon(m.k.toLowerCase()) + '<b>' + esc(m.nama) + '</b></div></a>';
        }).join('') + '</div>';
      }
      main.innerHTML = h;
      susunBeranda(main);
      $$('[data-aksi]', main).forEach(function (x) { var f = window.Portal.AKSI && window.Portal.AKSI[x.dataset.aksi]; if (f) x.onclick = function (ev) { ev.preventDefault(); f(x); }; });
    }, function (e) { gagalMuat(main, e, function () { vBeranda(main); }); });
  }

  // ---------- formulir dari definisi kolom ----------
  function labelPilihan(def, v) {
    if (def.t === 'r') return v;
    if (def.pl && def.p) { var i = def.p.indexOf(v); if (i >= 0) return def.pl[i]; }
    return v;
  }
  function inputKolom(def, nilai, refs, opsi) {
    opsi = opsi || {};
    var id = (opsi.awalan || 'k_') + def.k, v = nilai == null ? '' : String(nilai), dis = opsi.kunci ? ' disabled' : '';
    if (!v && def.bawaan) v = def.bawaan;
    var el;
    if (WILAYAH.indexOf(def.k) >= 0) {
      el = '<select id="' + id + '" data-wil="' + def.k + '" data-grup="' + (opsi.awalan || 'k_') + '"' + dis + '><option value="' + esc(v) + '">' + esc(v || 'Pilih ' + def.l.toLowerCase()) + '</option></select>';
      return '<label class="f"><span class="' + (def.w ? 'wajib' : '') + '">' + esc(def.l) + (opsi.catatan ? ' <span class="kunci-ikon">' + esc(opsi.catatan) + '</span>' : '') + '</span>' + el + '</label>';
    }
    if (def.k === 'kode_wilayah') return '<input type="hidden" id="' + id + '" value="' + esc(v) + '">';
    if (def.t === 'p') el = '<select id="' + id + '"' + dis + '>' + def.p.map(function (p, i) { return '<option value="' + esc(p) + '"' + (p === v ? ' selected' : '') + '>' + esc(def.pl ? def.pl[i] : (p || '-')) + '</option>'; }).join('') + '</select>';
    else if (def.t === 'r') el = '<select id="' + id + '"' + dis + '><option value="">-</option>' + ((refs && refs[def.ref]) || []).map(function (o) { return '<option value="' + esc(o.id) + '"' + (o.id === v ? ' selected' : '') + '>' + esc(o.nama) + '</option>'; }).join('') + '</select>';
    else if (def.t === 'b') el = '<select id="' + id + '"' + dis + '><option value="">Tidak</option><option value="YA"' + (v === 'YA' ? ' selected' : '') + '>Ya</option></select>';
    else if (def.t === 'tp') el = '<textarea id="' + id + '"' + dis + '>' + esc(v) + '</textarea>';
    else {
      var tipe = { d: 'date', j: 'time', e: 'email', u: 'url', hp: 'tel' }[def.t] || 'text';
      var im = { n: 'decimal', nik: 'numeric', hp: 'tel' }[def.t];
      if (def.t === 'hp') v = hpTampil(v);
      el = '<input id="' + id + '" type="' + tipe + '" value="' + esc(v) + '"' + (im ? ' inputmode="' + im + '"' : '') + (def.t === 'nik' ? ' maxlength="16"' : '') + dis + '>';
    }
    return '<label class="f"><span class="' + (def.w ? 'wajib' : '') + '">' + esc(def.l) + (opsi.catatan ? ' <span class="kunci-ikon">' + esc(opsi.catatan) + '</span>' : '') + '</span>' + el + (opsi.ket ? '<small>' + esc(opsi.ket) + '</small>' : '') + '</label>';
  }
  var WILAYAH = ['provinsi', 'kabupaten', 'kecamatan', 'desa'];
  function bacaKolom(root, kolom, awalan) {
    var o = {};
    kolom.forEach(function (d) { var e = $('#' + (awalan || 'k_') + d.k, root); if (e && !e.disabled) o[d.k] = e.value.trim(); });
    return o;
  }
  function namaRef(refs, ent, id) { var o = ((refs || {})[ent] || []).filter(function (x) { return x.id === id; })[0]; return o ? o.nama : ''; }
  function lencanaStatus(s) {
    var w = { AKTIF: 'hijau', MENDAFTAR: 'biru', DIPERIKSA: 'biru', MENUNGGU_TTD: 'kuning', CUTI: 'kuning', NONAKTIF: '', BERHENTI: 'merah' }[s];
    var t = { MENUNGGU_TTD: 'Menunggu tanda tangan', CUTI: 'Cuti panjang' }[s] || (s ? s.charAt(0) + s.slice(1).toLowerCase() : '');
    return s ? '<span class="lencana ' + (w || '') + '">' + esc(t) + '</span>' : '';
  }

  /** Daftar + formulir umum untuk Divisi, Jabatan, Shift, Instansi. */
  function vGenerik(wadah, entitas, ket, opsiG) {
    opsiG = opsiG || {};
    wadah.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
    api('daftar', { entitas: entitas }).then(function (r) {
      var def = r.def, q = '';
      function gambar() {
        var baris = r.baris.filter(function (b) { return !q || JSON.stringify(b).toLowerCase().indexOf(q) >= 0; });
        var kunciJudul = def.tampil.indexOf('nama') >= 0 ? 'nama' : def.tampil.indexOf('judul') >= 0 ? 'judul' : def.tampil[0];
        var sub = def.tampil.filter(function (k) { return k !== kunciJudul && k !== 'status'; });
        var nilaiTampil = function (b, k) { var d = def.kolom.filter(function (x) { return x.k === k; })[0]; if (!d || !b[k]) return ''; return d.t === 'r' ? namaRef(r.refs, d.ref, b[k]) : d.t === 'n' && /nominal|harga/.test(k) ? 'Rp' + Number(b[k]).toLocaleString('id-ID') : d.t === 'd' ? tglIndo(b[k]) : labelPilihan(d, b[k]); };
        $('#gd', wadah).innerHTML = baris.length ? baris.map(function (b) {
          b = Object.assign({}, b, { nama: nilaiTampil(b, kunciJudul) || b.nama });
          var info = sub.map(function (k) {
            return nilaiTampil(b, k);
          }).filter(Boolean).join(' · ');
          return '<button class="item" data-id="' + esc(b.id) + '"><span class="inisial">' + inisial(b.nama) + '</span><span class="t"><b>' + esc(b.nama) + '</b><span>' + esc(info || '—') + '</span></span>' + lencanaStatus(b.status) + '</button>';
        }).join('') : kosong(q ? 'Tidak ada yang cocok' : 'Belum ada ' + def.judul.toLowerCase(), q ? 'Coba kata lain.' : (r.bolehUbah ? 'Tambahkan yang pertama.' : ''));
        $$('#gd [data-id]', wadah).forEach(function (b) { b.onclick = function () { form(r.baris.filter(function (x) { return x.id === b.dataset.id; })[0]); }; });
      }
      function form(baris) {
        if (!r.bolehUbah && !baris) return;
        var l = lembar({
          judul: (baris ? 'Ubah ' : 'Tambah ') + def.judul.toLowerCase(),
          isi: (opsiG.petunjuk ? '<p class="kecil mute">' + esc(opsiG.petunjuk) + '</p>' : '') + def.kolom.map(function (d) { return inputKolom(d, baris ? baris[d.k] : (opsiG.awal || {})[d.k], r.refs, { kunci: !r.bolehUbah }); }).join(''),
          tombol: (r.bolehUbah ? [
            baris ? { label: 'Hapus', kelas: 'bahaya', klik: function (lb) {
              konfirmasi('Hapus ' + def.judul.toLowerCase() + '?', 'Data "' + (baris.nama || baris.judul || 'ini') + '" disembunyikan dari daftar. Bila masih dipakai, ubah statusnya menjadi Nonaktif.', 'Hapus', true).then(function (ya) {
                if (!ya) return;
                api('hapus', { entitas: entitas, id: baris.id }).then(function () { lb.tutup(); toast('Dihapus.'); vGenerik(wadah, entitas, ket, opsiG); }, galat);
              });
            } } : null,
            { label: 'Simpan', kelas: 'utama', klik: function (lb, btn) {
              var data = bacaKolom(lb.root, def.kolom); if (baris) data.id = baris.id;
              sibuk(btn, true);
              api('simpan', { entitas: entitas, data: data }).then(function () { lb.tutup(); toast('Tersimpan.'); vGenerik(wadah, entitas, ket, opsiG); }, function (e) { sibuk(btn, false); galat(e); });
            } }
          ] : [{ label: 'Tutup', klik: function (lb) { lb.tutup(); } }]).filter(Boolean)
        });
        if (opsiG.setelahForm) opsiG.setelahForm(l, baris, r);
      }
      wadah.innerHTML = '<div class="kepala-hal"><div><h2 style="margin:0">' + esc(def.judul) + '</h2><p class="mute kecil">' + esc(ket || '') + '</p></div>' +
        (r.bolehUbah ? '<button class="btn utama" id="gt">' + ikon('tambah') + ' Tambah</button>' : '') + '</div>' +
        (r.baris.length > 6 ? '<div class="cari"><input id="gq" type="search" placeholder="Cari…" aria-label="Cari"></div>' : '') + '<div class="daftar" id="gd"></div>';
      var gt = $('#gt', wadah); if (gt) gt.onclick = function () { form(null); };
      var gq = $('#gq', wadah); if (gq) gq.oninput = function () { q = gq.value.toLowerCase(); gambar(); };
      gambar();
      if (opsiG.buka) { var bk = r.baris.filter(function (x) { return x.id === opsiG.buka; })[0]; if (bk) form(bk); }
      if (opsiG.setelahDaftar) opsiG.setelahDaftar(wadah, r, function () { vGenerik(wadah, entitas, ket, opsiG); });
    }, function (e) { gagalMuat(wadah, e, function () { vGenerik(wadah, entitas, ket, opsiG); }); });
  }

  // ---------- orang ----------
  var ESENSIAL = ['nama', 'panggilan', 'hp', 'nik', 'jk', 'tgl_lahir', 'alamat', 'desa'];
  function vOrang(main, sub) {
    var kelola = hak('ORANG').cakupan === 'SEMUA';
    var tabs = [['relawan', 'Relawan'], ['staf', 'Staf'], ['pic', 'PIC']];
    if (kelola && bolehUbah('ORANG')) tabs.push(['ajuan', 'Ajuan data']);
    var ext = window.Portal.ORANG || {};
    if (kelola) Object.keys(ext).forEach(function (k) { if (!ext[k][2] || ext[k][2]()) tabs.push([k, ext[k][0]]); });
    if (!kelola) tabs = [['relawan', 'Relawan divisi']];
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : 'relawan';
    main.innerHTML = tabHtml(tabs, sub, 'orang') + '<div id="wadah"></div>';
    pasangTab(main);
    var w = $('#wadah');
    if (sub === 'ajuan') return vAjuan(w);
    if (ext[sub]) return ext[sub][1](w);
    vDaftarOrang(w, sub.toUpperCase());
  }

  function vDaftarOrang(w, jenis) {
    w.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
    api('orangDaftar', { jenis: jenis }).then(function (r) {
      var q = '', fDiv = '', fStat = jenis === 'RELAWAN' ? 'AKTIF' : '';
      var judul = { RELAWAN: 'Relawan', STAF: 'Staf', PIC: 'PIC instansi' }[jenis];
      var ket = { RELAWAN: 'Data diri disimpan sekali; relawan bisa melengkapinya sendiri dari Profil Saya.', STAF: 'Kepala SPPG, Pengawas Gizi, Pengawas Keuangan, dan staf lain.', PIC: 'Penanggung jawab sekolah dan Posyandu.' }[jenis];
      w.innerHTML = '<div class="kepala-hal"><div><h2 style="margin:0">' + judul + '</h2><p class="mute kecil">' + ket + '</p></div>' +
        (r.bolehUbah ? '<button class="btn utama" id="ot">' + ikon('tambah') + ' Tambah</button>' : '') + '</div>' +
        '<div class="cari"><input id="oq" type="search" placeholder="Cari nama atau HP…" aria-label="Cari">' +
        (jenis === 'RELAWAN' ? '<select id="odiv" aria-label="Divisi"><option value="">Divisi</option>' + r.refs.DIVISI.map(function (d) { return '<option value="' + esc(d.id) + '">' + esc(d.nama) + '</option>'; }).join('') + '</select>' : '') +
        '<select id="ost" aria-label="Status"><option value="">Status</option>' + ['AKTIF', 'MENDAFTAR', 'CUTI', 'BERHENTI', 'NONAKTIF'].map(function (s) { return '<option' + (s === fStat ? ' selected' : '') + ' value="' + s + '">' + s.charAt(0) + s.slice(1).toLowerCase() + '</option>'; }).join('') + '</select></div>' +
        '<p class="kecil mute" id="ojml"></p><div class="daftar" id="od"></div>';
      function gambar() {
        var b = r.baris.filter(function (x) {
          return (!q || (String(x.nama) + ' ' + x.hp + ' ' + x.panggilan).toLowerCase().indexOf(q) >= 0) && (!fDiv || x.divisi_id === fDiv) && (!fStat || x.status === fStat);
        });
        $('#ojml').textContent = b.length + ' orang';
        $('#od').innerHTML = b.length ? b.map(function (x) {
          var info = jenis === 'PIC' ? [x.instansi, x.peran_pic === 'CADANGAN' ? 'cadangan' : ''] : [x.divisi, x.jabatan];
          info.push(hpTampil(x.hp));
          return '<button class="item" data-i="' + esc(x.id) + '"><span class="inisial">' + inisial(x.nama) + '</span><span class="t"><b>' + esc(x.nama) + '</b><span>' + esc(info.filter(Boolean).join(' · ')) + '</span></span>' +
            '<span class="item-lencana">' + lencanaStatus(x.status) +
            (x.akun ? (x.akun.status === 'AKTIF' ? '' : '<span class="lencana merah">Akun nonaktif</span>') : '<span class="lencana">Belum ada akun</span>') +
            (x.kelengkapan < 100 ? '<span class="lencana kuning">Data ' + x.kelengkapan + '%</span>' : '') + '</span></button>';
        }).join('') : kosong(r.baris.length ? 'Tidak ada yang cocok' : 'Belum ada data', r.baris.length ? 'Ubah pencarian atau saringan.' : (r.bolehUbah ? 'Tambahkan dengan tombol Tambah.' : ''));
        $$('#od [data-i]').forEach(function (el) { el.onclick = function () { detailOrang(r, jenis, r.baris.filter(function (x) { return x.id === el.dataset.i; })[0], function () { vDaftarOrang(w, jenis); }); }; });
      }
      $('#oq').oninput = function () { q = this.value.toLowerCase(); gambar(); };
      var od = $('#odiv'); if (od) od.onchange = function () { fDiv = this.value; gambar(); };
      $('#ost').onchange = function () { fStat = this.value; gambar(); };
      var ot = $('#ot'); if (ot) ot.onclick = function () { formOrang(r, jenis, null, function () { vDaftarOrang(w, jenis); }); };
      gambar();
    }, function (e) { gagalMuat(w, e, function () { vDaftarOrang(w, jenis); }); });
  }

  function detailOrang(r, jenis, x, segar) {
    var a = x.akun;
    var isi = '<div class="baris" style="margin-bottom:12px"><span class="inisial" style="width:52px;height:52px;border-radius:14px;background:var(--lembut);display:grid;place-items:center;font-weight:700;color:var(--utama)">' + inisial(x.nama) + '</span><div><b style="font-size:18px">' + esc(x.nama) + '</b><div class="mute kecil">' + esc(hpTampil(x.hp)) + (x.nik ? ' · NIK ' + esc(x.nik) : '') + '</div></div></div>' +
      '<div class="kartu" style="margin-bottom:12px"><div class="baris antara kecil"><span class="mute">' + (jenis === 'PIC' ? 'Instansi' : 'Divisi') + '</span><b>' + esc(jenis === 'PIC' ? x.instansi : (x.divisi || '-')) + '</b></div>' +
      '<div class="baris antara kecil"><span class="mute">Jabatan</span><b>' + esc(x.jabatan || (x.peran_pic === 'CADANGAN' ? 'PIC cadangan' : jenis === 'PIC' ? 'PIC utama' : '-')) + '</b></div>' +
      '<div class="baris antara kecil"><span class="mute">Status</span>' + lencanaStatus(x.status) + '</div>' +
      '<div class="baris antara kecil"><span class="mute">Kelengkapan data</span><b>' + x.kelengkapan + '%</b></div></div>' +
      '<div class="kartu"><b>Akun</b>' + (a ? '<p class="kecil" style="margin:6px 0 0">' + esc(a.status === 'AKTIF' ? 'Aktif' : 'Nonaktif') + ' · Peran: ' + esc(a.peran.join(', ') || '-') + '<br><span class="mute">Terakhir masuk: ' + esc(a.terakhir || 'belum pernah') + '</span></p>' : '<p class="kecil mute" style="margin:6px 0 0">Belum punya akun. Buat akun supaya bisa masuk ke portal.</p>') + '</div>';
    var tombol = [];
    if (r.bolehUbah) {
      tombol.push({ label: 'Ubah data', klik: function (l) { l.tutup(); formOrang(r, jenis, x, segar); } });
      if (!a) tombol.push({ label: 'Buat akun', kelas: 'utama', klik: function (l) { l.tutup(); buatAkun(x, segar); } });
      else {
        tombol.push({ label: 'Atur ulang sandi', klik: function (l) {
          konfirmasi('Atur ulang kata sandi?', x.nama + ' akan keluar dari semua perangkat dan masuk dengan kata sandi sementara.', 'Atur ulang').then(function (ya) {
            if (!ya) return;
            api('akunReset', { akun_id: a.id, kirimWa: S.status && S.status.lupaSandiAktif }).then(function (h) { l.tutup(); tampilSandi(x, h); }, galat);
          });
        } });
        tombol.push({ label: a.status === 'AKTIF' ? 'Nonaktifkan akun' : 'Aktifkan akun', kelas: a.status === 'AKTIF' ? 'bahaya' : '', klik: function (l) {
          api('akunStatus', { akun_id: a.id, status: a.status === 'AKTIF' ? 'NONAKTIF' : 'AKTIF' }).then(function () { l.tutup(); toast('Status akun diubah.'); segar(); }, galat);
        } });
        if (S.sesi && S.sesi.admin) tombol.push({ label: 'Atur peran', klik: function (l) { l.tutup(); aturPeran(r, x, segar); } });
      }
      (window.Portal.DETAIL_ORANG || []).forEach(function (f) { (f(x, jenis, segar) || []).forEach(function (t) { tombol.push(t); }); });
    }
    lembar({ judul: 'Rincian', isi: isi, tombol: tombol });
  }

  function formOrang(r, jenis, x, segar) {
    var muat = x ? api('orangDetail', { jenis: jenis, orang_id: x.orang_id, id: x.id }) : Promise.resolve({ orang: {}, detail: null });
    muat.then(function (d) {
      var o = d.orang, det = d.detail || {};
      var es = r.orangDef.kolom.filter(function (k) { return ESENSIAL.indexOf(k.k) >= 0; });
      var lain = r.orangDef.kolom.filter(function (k) { return ESENSIAL.indexOf(k.k) < 0 && k.k !== 'foto_url'; }); // foto diunggah sendiri dari Profil Saya
      var detKol = r.detailDef.kolom;
      var isi = '<h3 style="margin-top:0">Data diri</h3>' + es.map(function (k) { return inputKolom(k, o[k.k], null, { awalan: 'o_' }); }).join('') +
        '<details style="margin-bottom:12px"><summary class="tautan" style="list-style:none;cursor:pointer">Tampilkan isian lengkap (' + lain.length + ')</summary>' +
        lain.map(function (k) { return inputKolom(k, o[k.k], null, { awalan: 'o_' }); }).join('') + '</details>' +
        '<h3>' + { RELAWAN: 'Data relawan', STAF: 'Data staf', PIC: 'Penugasan PIC' }[jenis] + '</h3>' +
        detKol.map(function (k) { return inputKolom(k, det[k.k], r.refs, { awalan: 'd_' }); }).join('') +
        (!x ? '<label class="f" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="buatakun" checked style="width:22px;min-height:22px"><span style="margin:0">Buatkan akun sekarang (masuk dengan nomor HP)</span></label>' : '');
      lembar({ judul: x ? 'Ubah ' + (o.nama || '') : 'Tambah ' + { RELAWAN: 'relawan', STAF: 'staf', PIC: 'PIC' }[jenis], isi: isi, tombol: [
        { label: 'Batal', klik: function (l) { l.tutup(); } },
        { label: 'Simpan', kelas: 'utama', klik: function (l, btn) {
          var orang = bacaKolom(l.root, r.orangDef.kolom.filter(function (k) { return k.k !== 'foto_url'; }), 'o_'); if (o.id) orang.id = o.id;
          var detail = bacaKolom(l.root, detKol, 'd_'); if (det.id) detail.id = det.id;
          var akun = !x && $('#buatakun', l.root) && $('#buatakun', l.root).checked;
          sibuk(btn, true);
          api('orangSimpan', { jenis: jenis, orang: orang, detail: detail }).then(function (h) {
            l.tutup(); toast('Tersimpan.');
            if (akun) return api('akunBuat', { orang_id: h.orang_id, kirimWa: S.status && S.status.lupaSandiAktif }).then(function (s) { tampilSandi({ nama: orang.nama }, s); segar(); }, function (e) { galat(e); segar(); });
            segar();
          }, function (e) { sibuk(btn, false); galat(e); });
        } }
      ] });
    }, galat);
  }

  function buatAkun(x, segar) {
    api('akunBuat', { orang_id: x.orang_id, kirimWa: S.status && S.status.lupaSandiAktif }).then(function (s) { tampilSandi(x, s); segar(); }, galat);
  }

  function tampilSandi(x, s) {
    lembar({ judul: 'Kata sandi sementara', isi: '<p>Berikan kepada <b>' + esc(x.nama) + '</b>. Kata sandi ini hanya tampil sekali dan harus diganti saat pertama masuk.</p>' +
      '<p class="kecil mute">Masuk dengan nomor HP: ' + esc(hpTampil(s.login || x.hp)) + '</p><div class="sandi-tampil">' + esc(s.sandiSementara) + '</div>' +
      (s.terkirimWa ? '<p class="pesan info">Sudah dikirim juga lewat WhatsApp.</p>' : ''), tombol: [
      { label: 'Salin', klik: function (l, b) { if (navigator.clipboard) navigator.clipboard.writeText(s.sandiSementara).then(function () { b.textContent = 'Tersalin'; }, function () {}); } },
      { label: 'Selesai', kelas: 'utama', klik: function (l) { l.tutup(); } }] });
  }

  function aturPeran(r, x, segar) {
    var punya = (x.akun && x.akun.peranKode) || [];
    lembar({ judul: 'Peran ' + x.nama, isi: '<p class="kecil mute">Menu yang tampil mengikuti gabungan semua peran yang dicentang.</p>' + r.peran.map(function (p) {
      return '<label class="item" style="cursor:pointer"><input type="checkbox" value="' + esc(p.kode) + '"' + (punya.indexOf(p.kode) >= 0 ? ' checked' : '') + ' style="width:22px;min-height:22px"><span class="t"><b>' + esc(p.nama) + '</b></span></label>';
    }).join(''), tombol: [{ label: 'Simpan', kelas: 'utama', klik: function (l, btn) {
      var pilih = $$('input:checked', l.root).map(function (c) { return c.value; });
      sibuk(btn, true);
      api('akunPeran', { akun_id: x.akun.id, peran: pilih }).then(function () { l.tutup(); toast('Peran disimpan.'); segar(); }, function (e) { sibuk(btn, false); galat(e); });
    } }] });
  }

  function vAjuan(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    api('ajuanDaftar').then(function (b) {
      w.innerHTML = '<div class="kepala-hal"><div><h2 style="margin:0">Ajuan perubahan data</h2><p class="mute kecil">Perubahan data yang terkunci (nama, NIK, HP, rekening) menunggu persetujuan.</p></div></div>' +
        (b.length ? '<div class="daftar">' + b.map(function (x) {
          return '<div class="kartu"><div class="baris antara"><b>' + esc(x.orang) + '</b><span class="kecil mute">' + esc(x.waktu) + '</span></div>' +
            '<p class="kecil" style="margin:8px 0">' + esc(x.kolom) + ': <s class="mute">' + esc(x.lama || '(kosong)') + '</s> → <b>' + esc(x.baru) + '</b></p>' +
            '<p class="kecil mute">Alasan: ' + esc(x.alasan) + '</p><div class="baris"><button class="btn kecil" data-t="' + esc(x.id) + '">Tolak</button><button class="btn kecil utama" data-s="' + esc(x.id) + '">Setujui</button></div></div>';
        }).join('') + '</div>' : kosong('Tidak ada ajuan', 'Semua perubahan data sudah diputuskan.'));
      $$('[data-s],[data-t]', w).forEach(function (btn) {
        btn.onclick = function () {
          var setuju = !!btn.dataset.s; sibuk(btn, true);
          api('ajuanPutus', { id: btn.dataset.s || btn.dataset.t, setuju: setuju }).then(function () { toast(setuju ? 'Disetujui.' : 'Ditolak.'); vAjuan(w); }, function (e) { sibuk(btn, false); galat(e); });
        };
      });
    }, function (e) { gagalMuat(w, e, function () { vAjuan(w); }); });
  }

  // ---------- penerima manfaat ----------
  function vPenerima(main, sub) {
    var tabs = [['instansi', 'Instansi'], ['porsi', 'Porsi harian'], ['bnba', 'Pendataan BNBA']];
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : 'instansi';
    main.innerHTML = tabHtml(tabs, sub, 'penerima') + '<div id="wadah"></div>';
    pasangTab(main);
    var w = $('#wadah');
    if (sub === 'instansi') return vGenerik(w, 'INSTANSI', 'Satuan pendidikan dan Posyandu yang dilayani. PIC diatur di Orang › PIC.');
    w.innerHTML = kosong(sub === 'porsi' ? 'Porsi harian dibangun di Tahap 3' : 'Pendataan BNBA dibangun di Tahap 3', 'Instansi yang Anda isi sekarang langsung dipakai di sana.');
  }

  // ---------- pengaturan ----------
  /* Beranda Pengaturan: kartu berikon per kelompok. Halaman tambahan dari modul (P.PENGATURAN) otomatis masuk kelompoknya, atau "Lainnya". */
  var GRUP_PENGATURAN = [
    ['Identitas SPPG', 'Siapa SPPG ini dan bagaimana tampil di dokumen dan website.', [
      ['profil', 'Nama, alamat, logo, kontak & media sosial, lokasi dapur', 'beranda'], ['kop', 'Kop surat untuk semua dokumen dan PDF', 'dokumen'],
      ['aplikasi', 'Website publik, S&K, privasi, bantuan, aplikasi HP', 'informasi']]],
    ['Organisasi & akses', 'Struktur dapur, peran pengguna, dan siapa yang menandatangani.', [
      ['divisi', 'Divisi relawan dan aturan liburnya', 'orang'], ['jabatan', 'Jabatan relawan (dasar insentif)', 'penilaian'], ['shift', 'Jam kerja per shift', 'jadwal'],
      ['peran', 'Peran pengguna dan hak tiap menu', 'perisai'], ['isian', 'Kolom data diri yang boleh diubah sendiri', 'syarat'], ['pejabat', 'Kepala SPPG, Pengawas Keuangan, Yayasan, dll.', 'dokumen']]],
    ['Keuangan', 'Pintasan ke anggaran, pengajuan biaya, dan tarif insentif.', [
      ['#/upah/anggaran', 'Anggaran & biaya per porsi', 'Biaya per porsi BGN, PM + sampel, rincian operasional', 'upah', 'UPAH'], ['#/upah/pengajuan', 'Pengajuan biaya', 'Pengadaan kebutuhan harian dengan tanda tangan berjenjang', 'dokumen', 'UPAH'],
      ['#/upah/tarif', 'Insentif relawan & PIC', 'Insentif relawan per jabatan, jenjang PM, insentif PIC', 'penilaian', 'UPAH'], ['#/laporan/kas', 'Buku kas', 'Dana masuk, pengeluaran, dan realisasi anggaran per bulan', 'upah', 'UPAH'], ['#/laporan/bulanan', 'Laporan bulanan', 'Porsi, kehadiran, layanan, mutu, dan keuangan sebulan', 'dokumen', 'BERANDA']]],
    ['Operasional', 'Absensi, kartu, hari kerja, dan pesan otomatis.', [
      ['alat', 'Alat absen kartu, Wi-Fi, pembaruan program', 'kehadiran'], ['tugasbgn', 'Tautan aplikasi BGN per peran, ceklis harian, pengingat', 'dokumen'], ['kartu', 'Desain & cetak kartu petugas', 'orang'], ['aturan', 'Hari kerja, insentif, penomoran surat', 'jadwal'], ['wa', 'Gerbang WhatsApp', 'lonceng']]],
    ['Mutu & legalitas', 'Izin dapur, sertifikat, SOP, keamanan pangan, dan uji lab.', [
      ['legalitas', 'SLHS, halal, sertifikat petugas, pustaka SOP', 'perisai'], ['mutu', 'Inspeksi SLHS, grade HACCP, ceklis kebersihan, sampah', 'penilaian'], ['lab', 'Hasil uji laboratorium', 'gudang']]],
    ['Sistem', 'Semua angka & aturan, kesehatan sistem, dan database.', [
      ['lanjutan', 'Semua pengaturan per kelompok (anggaran, gizi, mutu, legalitas, …)', 'pengaturan'], ['sistem', 'Versi, domain, cadangan, kesehatan, uji keamanan', 'informasi'], ['ai', 'Asisten AI: penyedia, model, kunci API, batas harian', 'penilaian'], ['database', 'Pembaruan, arsip, dan pembersihan data', 'gudang']]]
  ];
  var NAMA_INTI = { profil: 'Profil SPPG', divisi: 'Divisi', jabatan: 'Jabatan', shift: 'Shift', peran: 'Peran & hak akses', isian: 'Isian data diri', wa: 'WhatsApp', sistem: 'Sistem' };
  /* Pengaturan pribadi (1.32): untuk semua orang, apa pun perannya. Pengaturan sistem SPPG hanya untuk pemegang hak Pengaturan. */
  var GRUP_PRIBADI = ['Akun & aplikasi', 'Untuk akun Anda sendiri dan HP yang sedang dipakai.', [
    ['akun', 'Kata sandi, sidik jari / Face ID, perangkat yang terhubung', 'perisai'], ['notifikasi', 'Notifikasi di HP, nada & getar, notifikasi uji', 'lonceng'],
    ['tampilan', 'Tema, warna, ukuran huruf, bahasa', 'palet'], ['hp', 'Pasang aplikasi, versi, muat ulang', 'ponsel'], ['bantuan', 'Bantuan & FAQ, syarat & ketentuan, kebijakan privasi', 'bantuan']]];
  var NAMA_PRIBADI = { akun: 'Akun & keamanan', notifikasi: 'Notifikasi', tampilan: 'Tampilan & bahasa', hp: 'Aplikasi di HP ini', bantuan: 'Bantuan & informasi' };
  function punyaSistem() { return !!(S.sesi && (S.sesi.admin || (S.sesi.menu || []).some(function (m) { return m.k === 'PENGATURAN'; }))); }
  function halamanPengaturan() {
    var ext = window.Portal.PENGATURAN || {}, ada = {};
    if (!punyaSistem()) return ada;
    Object.keys(NAMA_INTI).forEach(function (k) { ada[k] = NAMA_INTI[k]; });
    Object.keys(ext).forEach(function (k) { if (!ext[k][2] || ext[k][2]()) ada[k] = ext[k][0]; });
    if (!(S.sesi && S.sesi.admin)) delete ada.peran;   // 1.49.1: peran & hak akses hanya Admin pusat
    return ada;
  }
  function berandaPengaturan(main) {
    var ada = halamanPengaturan(), dipakai = {};
    var kartu = function (href, judul, ket, ik) { return '<a class="pg-kartu" href="' + href + '"><span class="pg-ikon">' + ikon(ik || 'pengaturan') + '</span><span class="pg-t"><b>' + esc(t(judul)) + '</b><small>' + esc(t(ket)) + '</small></span></a>'; };
    var grup = GRUP_PENGATURAN.map(function (g) {
      var isi = g[2].map(function (x) {
        if (x[0].charAt(0) === '#') return hak(x[4]).cakupan === 'SEMUA' ? kartu(x[0], x[1], x[2], x[3]) : '';
        if (!ada[x[0]]) return ''; dipakai[x[0]] = 1;
        return kartu('#/pengaturan/' + x[0], ada[x[0]], x[1], x[2]);
      }).join('');
      return isi ? '<section class="pg-grup"><h2>' + esc(t(g[0])) + '</h2><p class="kecil mute">' + esc(t(g[1])) + '</p><div class="pg-kisi">' + isi + '</div></section>' : '';
    }).join('');
    var lain = Object.keys(ada).filter(function (k) { return !dipakai[k]; });
    if (lain.length) grup += '<section class="pg-grup"><h2>' + esc(t('Lainnya')) + '</h2><div class="pg-kisi">' + lain.map(function (k) { return kartu('#/pengaturan/' + k, ada[k], '', 'pengaturan'); }).join('') + '</div></section>';
    var sistem = punyaSistem();
    var pribadi = '<section class="pg-grup"><h2>' + esc(t(GRUP_PRIBADI[0])) + '</h2><p class="kecil mute">' + esc(t(GRUP_PRIBADI[1])) + '</p><div class="pg-kisi">' +
      GRUP_PRIBADI[2].map(function (x) { return kartu('#/pengaturan/' + x[0], NAMA_PRIBADI[x[0]], x[1], x[2]); }).join('') + '</div></section>';
    grup = pribadi + (sistem && grup ? '<div class="pg-bagian"><h2>' + esc(t('Pengaturan sistem SPPG')) + '</h2><p class="kecil mute">' + esc(t('Hanya untuk pengelola. Berlaku untuk semua pengguna portal.')) + '</p></div>' + grup : '') +
      '<div class="pg-keluar"><button class="btn bahaya penuh" id="pg_keluar">' + ikon('keluar') + ' ' + esc(t('Keluar')) + '</button><p class="kecil mute">' + esc(t('Masuk sebagai')) + ' ' + esc(S.sesi.orang.nama || '') + ' · ' + esc(t('Versi')) + ' ' + VERSI + '</p></div>';
    main.innerHTML = '<div class="pg-kepala-utama"><div><h1 style="margin:0">' + esc(t('Pengaturan')) + '</h1><p class="mute kecil" style="margin:4px 0 0">' + esc(t(sistem ? 'Akun dan aplikasi Anda di atas; pengaturan sistem SPPG di bawahnya.' : 'Akun, notifikasi, tampilan, dan bantuan.')) + '</p></div>' +
      '<input id="pg_cari" type="search" placeholder="' + esc(t('Cari pengaturan…')) + '" aria-label="Cari pengaturan"></div>' + grup;
    $('#pg_keluar', main).onclick = function () { konfirmasi(t('Keluar dari portal?'), t('Anda perlu masuk lagi dengan nomor HP dan kata sandi (atau sidik jari/Face ID).'), t('Keluar'), true).then(function (ya) { if (ya) { api('keluar').catch(function () {}); keluarLokal(); } }); };
    $('#pg_cari', main).oninput = function () {
      var q = this.value.toLowerCase();
      $$('.pg-kartu', main).forEach(function (k) { k.style.display = !q || k.textContent.toLowerCase().indexOf(q) >= 0 ? '' : 'none'; });
      $$('.pg-grup', main).forEach(function (g) { g.style.display = $$('.pg-kartu', g).some(function (k) { return k.style.display !== 'none'; }) ? '' : 'none'; });
    };
  }
  /** Halaman pengaturan pribadi: akun & keamanan, notifikasi, tampilan, aplikasi HP, bantuan. */
  function vPengaturanPribadi(main, sub) {
    var P = window.Portal, info = GRUP_PRIBADI[2].filter(function (y) { return y[0] === sub; })[0];
    main.innerHTML = '<div class="pg-kepala"><a class="btn kecil pg-kembali" href="#/pengaturan" aria-label="' + esc(t('Kembali ke Pengaturan')) + '">' + ikon('pengaturan') + '<span>' + esc(t('Pengaturan')) + '</span></a>' +
      '<div class="pg-judul"><h1>' + esc(t(NAMA_PRIBADI[sub])) + '</h1><p class="mute kecil">' + esc(t(info[1])) + '</p></div></div>' +
      '<div class="pg-saudara gulir">' + GRUP_PRIBADI[2].map(function (y) { return '<a href="#/pengaturan/' + y[0] + '" class="' + (y[0] === sub ? 'on' : '') + '">' + esc(t(NAMA_PRIBADI[y[0]])) + '</a>'; }).join('') + '</div><div id="wadah"></div>';
    var w = $('#wadah');
    if (sub === 'tampilan') return P.vTampilan ? P.vTampilan(w, true) : null;
    if (sub === 'akun') {
      w.innerHTML = '<div class="kartu"><h2>' + esc(t('Kata sandi')) + '</h2>' + fInput('lama', t('Kata sandi sekarang'), '', { t: 'sandi' }) + fInput('baru', t('Kata sandi baru'), '', { t: 'sandi', ket: 'Minimal 8 karakter, berisi huruf dan angka. Perangkat lain akan dikeluarkan.' }) +
        '<div class="baris" style="justify-content:flex-end"><button class="btn" id="s_sandi">' + esc(t('Ganti kata sandi')) + '</button></div></div>' +
        '<div class="kartu" style="margin-top:14px"><h2>' + esc(t('Masuk & perangkat')) + '</h2><div id="pp_ap"><div class="kerangka"></div></div></div>';
      $('#s_sandi').onclick = function () {
        var b = this; sibuk(b, true);
        api('gantiSandi', { lama: $('#f_lama').value, baru: $('#f_baru').value }).then(function () { sibuk(b, false); $('#f_lama').value = ''; $('#f_baru').value = ''; toast('Kata sandi diganti. Perangkat lain sudah dikeluarkan.'); }, function (e) { sibuk(b, false); galat(e); });
      };
      if (P.kartuAplikasi) P.kartuAplikasi($('#pp_ap'), 'akun');
      return;
    }
    if (sub === 'notifikasi') {
      w.innerHTML = '<div class="kartu"><h2>' + esc(t('Izin notifikasi')) + '</h2><div id="pp_nt"><div class="kerangka"></div></div></div>' +
        '<div class="kartu" style="margin-top:14px"><h2>' + esc(t('Nada & getar')) + '</h2><div id="pp_nd"></div></div>';
      if (P.kartuAplikasi) P.kartuAplikasi($('#pp_nt'), 'notif');
      if (P.kartuNada) P.kartuNada($('#pp_nd'));
      return;
    }
    if (sub === 'hp') {
      w.innerHTML = '<div class="kartu"><h2>' + esc(t('Aplikasi di HP ini')) + '</h2><div id="pp_hp"><div class="kerangka"></div></div></div>';
      if (P.kartuAplikasi) P.kartuAplikasi($('#pp_hp'), 'hp');
      return;
    }
    if (sub === 'bantuan') {
      w.innerHTML = '<div class="kartu"><div class="daftar">' +
        [['#/bantuan', 'bantuan', 'Bantuan & FAQ', 'Cara pakai dan pertanyaan umum'], ['#/syarat', 'syarat', 'Syarat & Ketentuan', 'Aturan penggunaan portal'], ['#/privasi', 'perisai', 'Kebijakan Privasi', 'Data yang disimpan dan cara melindunginya']].map(function (x) {
          return '<a class="item" href="' + x[0] + '">' + ikon(x[1]) + '<span class="t"><b>' + esc(t(x[2])) + '</b><span>' + esc(t(x[3])) + '</span></span></a>';
        }).join('') + '</div><p class="kecil mute" style="margin:10px 0 0">' + esc(t('Versi')) + ' ' + VERSI + '</p></div>';
    }
  }
  function vPengaturan(main, sub) {
    var ubah = bolehUbah('PENGATURAN');
    if (NAMA_PRIBADI[sub]) return vPengaturanPribadi(main, sub);
    var ext = window.Portal.PENGATURAN || {}, ada = halamanPengaturan();
    if (sub && !ada[sub]) history.replaceState(null, '', '#/pengaturan'); // halaman sistem tanpa hak → kembali ke Pengaturan
    if (!sub || !ada[sub]) return berandaPengaturan(main);
    var g = GRUP_PENGATURAN.filter(function (x) { return x[2].some(function (y) { return y[0] === sub; }); })[0];
    var info = g ? g[2].filter(function (y) { return y[0] === sub; })[0] : null;
    var saudara = g ? g[2].filter(function (y) { return y[0].charAt(0) !== '#' && ada[y[0]]; }) : [];
    main.innerHTML = '<div class="pg-kepala"><a class="btn kecil pg-kembali" href="#/pengaturan" aria-label="' + esc(t('Kembali ke Pengaturan')) + '">' + ikon('pengaturan') + '<span>' + esc(t('Pengaturan')) + '</span></a>' +
      '<div class="pg-judul"><h1>' + esc(t(ada[sub])) + '</h1>' + (info ? '<p class="mute kecil">' + esc(t(info[1])) + '</p>' : '') + '</div></div>' +
      (saudara.length > 1 ? '<div class="pg-saudara gulir">' + saudara.map(function (y) { return '<a href="#/pengaturan/' + y[0] + '" class="' + (y[0] === sub ? 'on' : '') + '">' + esc(t(ada[y[0]])) + '</a>'; }).join('') + '</div>' : '') +
      '<div id="wadah"></div>';
    var w = $('#wadah');
    if (ext[sub]) return ext[sub][1](w, ubah);
    if (sub === 'divisi') return vGenerik(w, 'DIVISI', 'Nama divisi bebas. Divisi "selalu masuk" tidak ikut libur giliran. Isi "Di bawah divisi" bila perlu susunan bertingkat.', { setelahDaftar: function (wd, r, segar) { if (window.Portal.kartuStruktur) window.Portal.kartuStruktur(wd, segar, ubah); } });
    if (sub === 'jabatan') return vGenerik(w, 'JABATAN', 'Jabatan menentukan tarif insentif relawan. Kosongkan divisi bila berlaku untuk semua divisi.');
    if (sub === 'shift') return vGenerik(w, 'SHIFT', 'Shift yang melewati tengah malam dicatat sesuai aturan hari yang dipilih. Jam selesai terisi otomatis dari lama kerja (umumnya 8 jam, Keamanan 12 jam).', { setelahForm: function (l) {
      // 1.46: isi jam selesai otomatis = jam mulai + lama kerja (bisa diubah)
      var m = $('#k_jam_mulai', l.root), s = $('#k_jam_selesai', l.root); if (!m || !s) return;
      m.insertAdjacentHTML('afterend', '<div class="baris" style="gap:6px;margin:6px 0 2px" id="k_lama"><span class="kecil mute">Lama kerja:</span>' + [8, 12].map(function (x) { return '<button type="button" class="btn kecil" data-lama="' + x + '">' + x + ' jam</button>'; }).join('') + '</div>');
      var lama = s.value ? 0 : 8;
      if (!s.value) api('pengaturanBaca').then(function (p) { var n = Number((((p || {}).nilai || {}).JADWAL_LAMA_KERJA_JAM || {}).nilai); if (n > 0 && lama === 8) lama = n; }, function () {});
      function hitung() { var p = String(m.value || '').match(/^(\d{1,2})[:.](\d{2})/); if (!p || !lama) return; var t = (Number(p[1]) * 60 + Number(p[2]) + lama * 60) % 1440; s.value = ('0' + Math.floor(t / 60)).slice(-2) + ':' + ('0' + t % 60).slice(-2); }
      m.addEventListener('change', hitung); m.addEventListener('input', hitung);
      $$('[data-lama]', l.root).forEach(function (b) { b.onclick = function () { lama = Number(b.dataset.lama); hitung(); }; });
    } });
    if (sub === 'peran') return vPeran(w, ubah);
    if (sub === 'isian') return vIsian(w, ubah);
    if (sub === 'sistem') return vSistem(w);
    w.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
    api('pengaturanBaca').then(function (p) {
      if (sub === 'wa') return vWa(w, p, ubah);
      var def = p.profilDef.kolom;
      var lokasi = ['lat', 'lng', 'radius_m'];
      w.innerHTML = '<div class="kartu"><h2>Profil SPPG</h2><p class="kecil mute">Tampil di semua layar, dokumen, dan website.</p>' +
        def.filter(function (k) { return lokasi.indexOf(k.k) < 0 && k.k !== 'zona'; }).map(function (k) { return inputKolom(k, p.profil[k.k], null, { awalan: 'p_', kunci: !ubah }); }).join('') + '</div>' +
        '<div class="kartu" style="margin-top:14px"><h2>Lokasi dapur</h2><p class="kecil mute">Dipakai untuk memeriksa absen. Buka halaman ini di dapur lalu ketuk tombol di bawah.</p>' +
        (ubah ? '<button class="btn" id="lok" style="margin-bottom:12px">' + ikon('lokasi') + ' Pakai lokasi saya sekarang</button>' : '') +
        def.filter(function (k) { return lokasi.indexOf(k.k) >= 0; }).map(function (k) { return inputKolom(k, p.profil[k.k], null, { awalan: 'p_', kunci: !ubah }); }).join('') + '</div>' +
        '<div class="kartu" style="margin-top:14px"><h2>Aturan kerja</h2>' + ['JENDELA_BUKA_MENIT', 'TOLERANSI_TERLAMBAT_MENIT', 'SESI_HARI'].map(function (k) {
          return '<label class="f"><span>' + esc(p.nilai[k].keterangan) + '</span><input id="n_' + k + '" inputmode="numeric" value="' + esc(p.nilai[k].nilai) + '"' + (ubah ? '' : ' disabled') + '></label>';
        }).join('') + '</div>' + (ubah ? '<div class="baris" style="margin-top:14px;justify-content:flex-end"><button class="btn utama" id="ps">Simpan pengaturan</button></div>' : '');
      var logoHd = {}; // versi tajam logo (1.33), dikirim bersama Simpan
      [['p_logo_yayasan_url', 'Unggah logo yayasan', 'logo_yayasan']].forEach(function (x) {
        var inp = $('#' + x[0], w); if (!inp || !ubah) return;
        var id = x[0] + '_f';
        inp.insertAdjacentHTML('afterend', '<div class="baris" style="margin-top:8px"><span class="logo-bulat ada-logo" id="' + x[0] + '_pv" style="margin:0;width:56px;height:56px">' + (inp.value ? '<img src="' + esc(inp.value) + '" alt="">' : '') + '</span><label class="btn kecil">' + x[1] + '<input type="file" accept="image/*" id="' + id + '" hidden></label></div>');
        $('#' + id, w).onchange = function () {
          var f = this.files[0]; if (!f) return;
          window.Portal.alat.gambarKeDataUrl(f, { maksSisi: 320, maksPanjang: 58000, jenis: 'logo' }).then(function (u) { inp.value = u; $('#' + x[0] + '_pv', w).innerHTML = '<img src="' + u + '" alt="">'; toast('Logo siap. Ketuk Simpan pengaturan.'); }, function (e) { toast(e.message || 'Gambar tidak bisa dibaca.', true); });
          window.Portal.alat.gambarHd(f, 768).then(function (u) { logoHd[x[2]] = u; }, function () {});
        };
      });
      var inLogo = $('#p_logo_url', w);
      if (inLogo && ubah) {
        inLogo.insertAdjacentHTML('afterend', '<div class="baris" style="margin-top:8px"><span class="logo-bulat ada-logo" id="lg_pv" style="margin:0;width:56px;height:56px">' + (p.profil.logo_url ? '<img src="' + esc(p.profil.logo_url) + '" alt="">' : '') + '</span><label class="btn kecil">Unggah logo<input type="file" accept="image/*" id="lg_f" hidden></label></div>');
        $('#lg_f', w).onchange = function () {
          var f = this.files[0]; if (!f) return;
          window.Portal.alat.gambarHd(f, 768).then(function (u) { logoHd.logo_sppg = u; }, function () {});
          window.Portal.alat.gambarKeDataUrl(f, { maksSisi: 320, maksPanjang: 58000, jenis: 'logo' }).then(function (u) {
            inLogo.value = u; $('#lg_pv', w).innerHTML = '<img src="' + u + '" alt="">'; toast('Logo siap. Ketuk Simpan pengaturan.');
          }, function (e) { toast(e.message || 'Gambar tidak bisa dibaca.', true); });
        };
      }
      var lok = $('#lok');
      if (lok) lok.onclick = function () {
        if (!navigator.geolocation) return toast('Perangkat ini tidak bisa membaca lokasi.', true);
        lok.textContent = 'Membaca lokasi…';
        navigator.geolocation.getCurrentPosition(function (pos) {
          $('#p_lat').value = pos.coords.latitude.toFixed(6); $('#p_lng').value = pos.coords.longitude.toFixed(6);
          lok.textContent = 'Lokasi terisi (akurasi ±' + Math.round(pos.coords.accuracy) + ' m)';
        }, function () { lok.textContent = 'Pakai lokasi saya sekarang'; toast('Izin lokasi ditolak atau tidak tersedia.', true); }, { enableHighAccuracy: true, timeout: 15000 });
      };
      var ps = $('#ps');
      if (ps) ps.onclick = function () {
        var profil = bacaKolom(w, def, 'p_');
        var nilai = {}; ['JENDELA_BUKA_MENIT', 'TOLERANSI_TERLAMBAT_MENIT', 'SESI_HARI'].forEach(function (k) { nilai[k] = $('#n_' + k).value; });
        sibuk(ps, true);
        var kirim = { profil: profil, nilai: nilai }; if (Object.keys(logoHd).length) kirim.gambarHd = logoHd;
        api('pengaturanSimpan', kirim).then(function (r) {
          sibuk(ps, false); toast('Pengaturan tersimpan.'); logoHd = {};
          S.sesi.sppg.nama = r.profil.nama; S.sesi.sppg.logo = r.profil.logo_url; S.sesi.sppg.warna = r.profil.warna; S.sesi.sppg.kabupaten = r.profil.kabupaten; S.sesi.sppg.nomor = r.profil.nomor;
          terapkanMerk(S.sesi.sppg); jalur();
        }, function (e) { sibuk(ps, false); galat(e); });
      };
    }, function (e) { gagalMuat(w, e, function () { vPengaturan(main, sub); }); });
  }

  var TINGKAT_L = [['', '—'], ['LIHAT', 'Lihat'], ['UBAH', 'Ubah'], ['SETUJU', 'Setujui']];
  var CAKUPAN_L = [['SEMUA', 'Semua'], ['DIVISI', 'Divisinya'], ['INSTANSI', 'Instansinya'], ['DIRI', 'Miliknya']];
  function vPeran(w, ubah) {
    w.innerHTML = '<div class="kerangka"></div>';
    api('peranDaftar').then(function (r) {
      w.innerHTML = '<div class="kepala-hal"><div><h2 style="margin:0">Peran & hak akses</h2><p class="mute kecil">Hak diperiksa di server untuk setiap permintaan. Ketuk peran untuk mengubah haknya.</p></div>' +
        (ubah ? '<button class="btn utama" id="pt">' + ikon('tambah') + ' Peran baru</button>' : '') + '</div><div class="daftar">' + r.peran.map(function (p) {
          var n = Object.keys(p.hak).filter(function (k) { return p.hak[k].tingkat; }).length;
          return '<button class="item" data-p="' + esc(p.id) + '"><span class="inisial">' + inisial(p.nama) + '</span><span class="t"><b>' + esc(p.nama) + '</b><span>' + esc(p.keterangan || '') + ' · ' + n + ' menu · ' + p.jumlahAkun + ' akun</span></span>' + (p.status !== 'AKTIF' ? lencanaStatus(p.status) : '') + '</button>';
        }).join('') + '</div>';
      $$('[data-p]', w).forEach(function (b) {
        b.onclick = function () {
          var p = r.peran.filter(function (x) { return x.id === b.dataset.p; })[0];
          var isi = '<p class="kecil mute">' + esc(p.keterangan || '') + '</p><div class="gulir"><table class="mx"><thead><tr><th>Menu</th><th>Boleh</th><th>Cakupan</th></tr></thead><tbody>' + r.modul.map(function (m) {
            var h = p.hak[m.k] || {};
            return '<tr><td>' + esc(m.nama) + '</td><td><select data-t="' + m.k + '"' + (ubah ? '' : ' disabled') + '>' + TINGKAT_L.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === (h.tingkat || '') ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></td>' +
              '<td><select data-c="' + m.k + '"' + (ubah ? '' : ' disabled') + '>' + CAKUPAN_L.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === (h.cakupan || 'SEMUA') ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></td></tr>';
          }).join('') + '</tbody></table></div>';
          lembar({ judul: p.nama, isi: isi, tombol: ubah ? [{ label: 'Simpan hak', kelas: 'utama', klik: function (l, btn) {
            var hk = {};
            r.modul.forEach(function (m) { hk[m.k] = { tingkat: $('[data-t="' + m.k + '"]', l.root).value, cakupan: $('[data-c="' + m.k + '"]', l.root).value }; });
            sibuk(btn, true);
            api('hakSimpan', { peran_id: p.id, hak: hk }).then(function () { l.tutup(); toast('Hak akses disimpan. Berlaku saat pengguna memuat ulang.'); vPeran(w, ubah); }, function (e) { sibuk(btn, false); galat(e); });
          } }] : [] });
        };
      });
      var pt = $('#pt', w);
      if (pt) pt.onclick = function () {
        lembar({ judul: 'Peran baru', isi: fInput('pn', 'Nama peran', '', { wajib: 1, ket: 'Contoh: Juru Masak, Sopir' }) + fInput('pk', 'Keterangan', ''), tombol: [{ label: 'Simpan', kelas: 'utama', klik: function (l, btn) {
          sibuk(btn, true);
          api('peranSimpan', { nama: $('#f_pn', l.root).value, keterangan: $('#f_pk', l.root).value }).then(function () { l.tutup(); toast('Peran dibuat. Atur haknya.'); vPeran(w, ubah); }, function (e) { sibuk(btn, false); galat(e); });
        } }] });
      };
    }, function (e) { gagalMuat(w, e, function () { vPeran(w, ubah); }); });
  }

  function vIsian(w, ubah) {
    w.innerHTML = '<div class="kerangka"></div>';
    api('aturanKolom').then(function (rows) {
      var opsi = [['YA', 'Diubah sendiri'], ['AJUAN', 'Lewat persetujuan'], ['TIDAK', 'Hanya pengelola']];
      w.innerHTML = '<div class="kepala-hal"><div><h2 style="margin:0">Isian data diri</h2><p class="mute kecil">Atur kolom mana yang diisi sendiri oleh relawan dan PIC, mana yang lewat persetujuan, dan mana yang wajib.</p></div></div>' +
        '<div class="kartu gulir"><table class="mx"><thead><tr><th>Data</th><th>Siapa yang mengubah</th><th>Wajib</th></tr></thead><tbody>' + rows.map(function (x) {
          return '<tr><td>' + esc(x.label) + '</td><td><select data-u="' + esc(x.kolom) + '"' + (ubah ? '' : ' disabled') + '>' + opsi.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === x.ubah_sendiri ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></td>' +
            '<td><input type="checkbox" data-w="' + esc(x.kolom) + '"' + (x.wajib ? ' checked' : '') + (ubah ? '' : ' disabled') + ' style="width:22px;min-height:22px" aria-label="Wajib ' + esc(x.label) + '"></td></tr>';
        }).join('') + '</tbody></table></div>' + (ubah ? '<div class="baris" style="margin-top:14px;justify-content:flex-end"><button class="btn utama" id="is">Simpan</button></div>' : '');
      var is = $('#is', w);
      if (is) is.onclick = function () {
        var aturan = rows.map(function (x) { return { kolom: x.kolom, ubah_sendiri: $('[data-u="' + x.kolom + '"]', w).value, wajib: $('[data-w="' + x.kolom + '"]', w).checked }; });
        sibuk(is, true);
        api('aturanKolomSimpan', { aturan: aturan }).then(function () { sibuk(is, false); toast('Aturan isian disimpan.'); }, function (e) { sibuk(is, false); galat(e); });
      };
    }, function (e) { gagalMuat(w, e, function () { vIsian(w, ubah); }); });
  }

  function vWa(w, p, ubah) {
    var n = p.nilai;
    w.innerHTML = '<div class="kartu"><div class="baris antara"><h2 style="margin:0">WhatsApp</h2>' + (p.wa.aktif ? '<span class="lencana hijau">Hidup</span>' : '<span class="lencana">Mati</span>') + '</div>' +
      '<p class="kecil mute">Dipakai untuk kode lupa sandi, kirim sandi sementara, dan pengingat. Kunci API disimpan di server dan tidak pernah tampil lagi.</p>' +
      '<label class="f"><span>Alamat gerbang (MPWA)</span><input id="w_url" value="' + esc(n.WA_URL.nilai) + '" placeholder="https://…"' + (ubah ? '' : ' disabled') + '></label>' +
      '<label class="f"><span>Nomor pengirim</span><input id="w_peng" inputmode="tel" value="' + esc(hpTampil(n.WA_PENGIRIM.nilai)) + '"' + (ubah ? '' : ' disabled') + '></label>' +
      '<label class="f"><span>Kunci API ' + (p.wa.kunciTerisi ? '<span class="lencana hijau">terisi</span>' : '<span class="lencana kuning">kosong</span>') + '</span><input id="w_kunci" type="password" autocomplete="off" placeholder="' + (p.wa.kunciTerisi ? 'Isi hanya untuk mengganti' : 'Tempel kunci API') + '"' + (ubah ? '' : ' disabled') + '></label>' +
      '<label class="f"><span>Batas pesan per hari</span><input id="w_batas" inputmode="numeric" value="' + esc(n.WA_BATAS_HARIAN.nilai) + '"' + (ubah ? '' : ' disabled') + '></label>' +
      '<label class="f"><span>Cara lupa kata sandi</span><select id="w_lupa"' + (ubah ? '' : ' disabled') + '>' + [['KEDUANYA', 'Keduanya: hubungi Admin atau kode otomatis'], ['OTOMATIS', 'Otomatis: kode lewat WhatsApp (MPWA)'], ['ADMIN', 'Hubungi Admin saja']].map(function (o) { return '<option value="' + o[0] + '"' + ((n.LUPA_SANDI_CARA ? n.LUPA_SANDI_CARA.nilai : 'KEDUANYA') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select><small>Otomatis hanya berjalan bila WhatsApp tersambung dan saklar Hidup; bila tidak, pengguna diarahkan menghubungi Admin. Saat Admin mengatur ulang sandi, sandi sementara bisa langsung dikirim ke WhatsApp pengguna.</small></label>' +
      '<label class="f"><span>Saklar</span><select id="w_aktif"' + (ubah ? '' : ' disabled') + '><option value="TIDAK">Mati</option><option value="YA"' + (n.WA_AKTIF.nilai === 'YA' ? ' selected' : '') + '>Hidup</option></select><small>Nyalakan setelah uji kirim berhasil.</small></label>' +
      (ubah ? '<div class="baris" style="justify-content:flex-end"><button class="btn utama" id="w_simpan">Simpan</button></div>' : '') + '</div>' +
      (ubah ? '<div class="kartu" style="margin-top:14px"><h2>Uji kirim</h2><p class="kecil mute">Kirim pesan uji ke nomor Anda sendiri. Bisa dilakukan saat saklar masih mati.</p><div class="baris"><input id="w_uji" inputmode="tel" placeholder="08…" style="flex:1"><button class="btn" id="w_kirim">Kirim</button></div></div>' : '');
    if (!ubah) return;
    $('#w_simpan').onclick = function () {
      var b = this; sibuk(b, true);
      var kunci = $('#w_kunci').value.trim();
      var langkah = kunci ? api('rahasiaSimpan', { waKunci: kunci }) : Promise.resolve();
      langkah.then(function () {
        return api('pengaturanSimpan', { nilai: { WA_URL: $('#w_url').value, WA_PENGIRIM: $('#w_peng').value, WA_BATAS_HARIAN: $('#w_batas').value, WA_AKTIF: $('#w_aktif').value, LUPA_SANDI_CARA: $('#w_lupa').value } });
      }).then(function (r) { sibuk(b, false); toast('Tersimpan.'); S.status.lupaSandiAktif = r.wa.aktif && $('#w_lupa').value !== 'ADMIN'; S.status.lupaCara = r.wa.aktif ? $('#w_lupa').value : 'ADMIN'; vWa(w, r, ubah); }, function (e) { sibuk(b, false); galat(e); });
    };
    $('#w_kirim').onclick = function () {
      var b = this; sibuk(b, true);
      api('waUji', { hp: $('#w_uji').value }).then(function () { sibuk(b, false); toast('Pesan uji terkirim. Periksa WhatsApp Anda.'); }, function (e) { sibuk(b, false); galat(e); });
    };
  }

  function tentangSistem(k) {
    return '<div class="kartu tentang-sistem" style="margin-top:14px"><h2>Tentang sistem</h2>' +
      '<dl class="ts-dl"><dt>Portal SPPG (aplikasi)</dt><dd>V.' + esc(VERSI) + '</dd><dt>Server</dt><dd>V.' + esc(k.versi) + (k.rilis ? ' · ' + esc(k.rilis) : '') + '</dd>' +
      '<dt>Sistem presensi</dt><dd>SIPRES · RFID + QR Code · aplikasi HP</dd><dt>Alat absen</dt><dd id="ts_alat">…</dd><dt>Data</dt><dd>Google Sheets (5 database + arsip) · Google Drive</dd></dl>' +
      '<p class="baris-tautan kecil"><a href="#/bantuan">Bantuan & FAQ</a><a href="#/syarat">Syarat & Ketentuan</a><a href="#/privasi">Kebijakan Privasi</a>' + (window.Portal.PENGATURAN.database ? '<a href="#/pengaturan/database">Database</a>' : '') + (window.Portal.PENGATURAN.alat ? '<a href="#/pengaturan/alat">Alat absen</a>' : '') + '</p>' +
      '<details class="kecil"><summary><b>Catatan pembaruan</b></summary>' + RILIS.map(function (r) { return '<div style="margin-top:8px"><b>V.' + esc(r[0]) + '</b> <span class="mute">· ' + esc(r[1]) + '</span><ul style="margin:4px 0 0">' + r[2].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</details>' +
      kredit() + '</div>';
  }
  function vSistem(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    api('kesehatan').then(function (k) {
      var persen = Math.min(100, Math.round(k.sel * 100 / k.batasSel));
      w.innerHTML = '<div class="grid"><div class="kartu"><span class="mute">Versi</span><div class="angka" style="font-size:22px">' + esc(k.versi) + '</div><span class="kecil mute">Server ' + esc(k.versi) + (k.rilis ? ' · rilis ' + esc(k.rilis) : '') + ' · aplikasi ' + VERSI + (k.versi !== VERSI ? ' · <b style="color:var(--kuning)">berbeda</b>' : '') + '</span></div>' +
        '<div class="kartu"><span class="mute">Ukuran Database Utama</span><div class="angka" style="font-size:22px">' + persen + '%</div><div class="batang"><i style="width:' + persen + '%"></i></div><span class="kecil mute">' + k.sel.toLocaleString('id-ID') + ' dari 10 juta sel</span></div>' +
        '<div class="kartu"><span class="mute">Cadangan terakhir</span><div style="font-weight:700;margin:6px 0">' + esc(k.cadanganTerakhir || 'Belum ada') + '</div><span class="kecil mute">' + (k.pemicu.indexOf('cadanganHarian') >= 0 ? 'Cadangan harian terpasang' : 'Jalankan pasangPemicu di editor') + '</span></div>' +
        '<div class="kartu"><span class="mute">WhatsApp</span><div style="font-weight:700;margin:6px 0">' + (k.wa ? 'Hidup' : 'Mati') + '</div></div></div>' +
        (k.galatTerakhir ? '<div class="pesan galat" style="margin-top:14px">Galat terakhir: ' + esc(k.galatTerakhir) + '</div>' : '') + tentangSistem(k) +
        // 1.41: antrean tulis (kunci) per jam: dasar pengukuran beban jam absen
        '<div class="kartu" style="margin-top:14px"><h2 style="margin-top:0">Antrean tulis per jam</h2><p class="kecil mute" style="margin:0 0 8px">Setiap penyimpanan (absen, jadwal, dll.) menunggu giliran. Tunggu lebih dari 20 detik = pesan "Portal sedang sibuk". Data 6 jam terakhir.</p>' +
          ((k.antreanTulis || []).length ? '<div class="tbl-wrap"><table class="tbl"><tr><th>Jam</th><th>Simpan</th><th>Tunggu rata-rata</th><th>Tunggu terlama</th><th>Lama simpan rata-rata</th><th>Terlama</th><th>Sibuk</th></tr>' + k.antreanTulis.map(function (x) {
            var dt = function (ms) { return (ms / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' dtk'; };
            return '<tr><td>' + esc(x.jam.slice(11)) + '</td><td>' + x.tulis + '</td><td>' + dt(x.tungguRata) + '</td><td>' + dt(x.tungguMaks) + '</td><td>' + dt(x.tahanRata) + '</td><td>' + dt(x.tahanMaks) + '</td><td>' + (x.sibuk ? '<b style="color:var(--merah)">' + x.sibuk + '</b>' : '0') + '</td></tr>';
          }).join('') + '</table></div>' : '<p class="kecil mute">Belum ada data.</p>') + '</div><div id="ts_uji"></div>' +
        '<div class="kartu" style="margin-top:14px"><h2>Alamat portal (domain)</h2><p class="kecil mute" style="margin:0 0 10px">Sekarang dibuka di <b>' + esc(location.origin + location.pathname) + '</b>. Domain sendiri dipasang di pengaturan DNS tempat membeli domain dan di GitHub Pages; setelah aktif, tulis alamatnya di sini agar ikut di pesan WhatsApp (akun baru, sandi sementara). Tautan QR dan dokumen otomatis mengikuti alamat yang sedang dipakai.</p>' +
          '<div class="baris"><input id="dm_url" style="flex:1;min-width:220px" placeholder="https://portal.namadomain.id" value="' + esc(k.alamatPortal || '') + '"><button class="btn" id="dm_simpan">Simpan</button></div></div>' +
        '<div class="kartu" style="margin-top:14px"><h2>Database</h2><p class="kecil mute" style="margin:0 0 10px">' + (k.database || []).map(function (x) { return esc(x.nama) + ' ' + Math.round(x.sel * 1000 / k.batasSel) / 10 + '%'; }).join(' · ') + '</p>' +
          (window.Portal.PENGATURAN.database ? '<a class="btn" href="#/pengaturan/database">Kelola database</a>' : '') + '</div>' +
        '<div class="kartu gulir" style="margin-top:14px"><h2>Isi database</h2><table class="mx"><thead><tr><th>Sheet</th><th>Baris</th></tr></thead><tbody>' + k.sheet.map(function (s) {
          return '<tr><td>' + esc(s.nama) + (s.ada ? '' : ' <span class="lencana merah">hilang</span>') + (s.db && s.db !== 'UTAMA' ? ' <span class="lencana">' + esc(s.db.toLowerCase()) + '</span>' : '') + '</td><td>' + s.baris + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      api('alatAbsen', { aksi: 'daftar' }).then(function (d) { var el = $('#ts_alat'); if (el) el.textContent = d.alat.length ? d.alat.map(function (a) { return a.nama + (a.versi ? ' · program ' + a.versi : '') + (a.status !== 'AKTIF' ? ' (nonaktif)' : a.online ? ' · tersambung' : ' · tidak tersambung'); }).join('; ') : 'Belum ada alat terdaftar'; }, function () { var el = $('#ts_alat'); if (el) el.textContent = '—'; });
      if (window.Portal.ujiTeknis) window.Portal.ujiTeknis($('#ts_uji'), k);
      $('#dm_simpan').onclick = function () { var b = this; sibuk(b, true); api('pengaturanSimpan', { nilai: { ALAMAT_PORTAL: $('#dm_url').value.trim().replace(/\/+$/, '') } }).then(function () { sibuk(b, false); toast('Alamat portal tersimpan.'); }, function (e) { sibuk(b, false); galat(e); }); };
    }, function (e) { gagalMuat(w, e, function () { vSistem(w); }); });
  }

  // ---------- profil saya ----------
  /** Memotong gambar menjadi persegi (tengah) berukuran sisi px, JPEG; kualitas diturunkan sampai muat di satu sel spreadsheet. */
  function fotoPersegi(file, sisi, o) {
    o = o || {}; var maks = o.maks || 45000;
    return new Promise(function (ok, gagal) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          // o.rasio (lebar/tinggi, mis. 0.75 = pas foto 3×4): potong tegak, sedikit ke atas agar kepala tidak terpotong.
          var R = o.rasio || 1, iw = img.naturalWidth, ih = img.naturalHeight, cw = Math.min(iw, ih * R), ch = cw / R;
          var x = (iw - cw) / 2, y = Math.max(0, (ih - ch) * (R < 1 ? 0.3 : 0.5));
          if (o.maks) sisi = Math.min(sisi, Math.round(ch)); // versi tajam: tidak diperbesar melebihi foto aslinya
          var c = document.createElement('canvas'); c.height = sisi; c.width = Math.round(sisi * R); var g = c.getContext('2d');
          g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
          g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, x, y, cw, ch, 0, 0, c.width, c.height);
          var q = o.q || 0.85, data = c.toDataURL('image/jpeg', q);
          while (data.length > maks && q > 0.35) { q -= 0.1; data = c.toDataURL('image/jpeg', q); }
          URL.revokeObjectURL(url); data.length > maks ? gagal() : ok(data);
        } catch (e) { gagal(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); gagal(); };
      img.src = url;
    });
  }
  function vSaya(main) {
    api('profilSaya').then(function (p) {
      var kl = p.kelengkapan;
      var ubahLabel = { YA: '', AJUAN: 'lewat persetujuan', TIDAK: 'dikunci' };
      var foto = S.sesi.orang.foto || '';
      var h = '<div class="kartu profil-kepala" style="margin-bottom:14px"><div class="baris" style="gap:14px;align-items:center">' +
        '<button type="button" class="profil-foto" id="s_foto" aria-label="' + esc(t(foto ? 'Lihat foto profil' : 'Unggah foto profil')) + '">' + (foto ? '<img src="' + esc(foto) + '" alt="">' : '<span>' + inisial(S.sesi.orang.panggilan || S.sesi.orang.nama) + '</span>') + '<i>' + ikon('kamera') + '</i></button>' +
        '<div style="min-width:0"><h1 style="margin:0">' + esc(S.sesi.orang.nama) + '</h1><span class="mute kecil">' + esc(hpTampil(S.sesi.akun.login)) + '</span>' +
        '<div class="baris" style="gap:6px;margin-top:8px;flex-wrap:wrap"><label class="btn kecil">' + esc(t(foto ? 'Ganti foto' : 'Unggah foto')) + '<input type="file" id="s_foto_f" accept="image/*" hidden></label>' +
          '<label class="btn kecil">' + ikon('kamera') + ' ' + esc(t('Ambil foto')) + '<input type="file" id="s_foto_k" accept="image/*" capture="user" hidden></label>' + (foto ? '<button class="btn kecil" id="s_foto_h">' + esc(t('Hapus foto')) + '</button>' : '') + '</div></div></div>' +
        '<div class="angka4" style="margin-top:12px">' + p.ringkas.map(function (x) { return '<div><span class="kecil mute">' + esc(x.l) + '</span><div><b>' + esc(x.v) + '</b></div></div>'; }).join('') + '</div>' +
        (kl.total ? '<div style="margin-top:12px"><div class="baris antara kecil"><span>Kelengkapan data</span><b>' + kl.terisi + ' dari ' + kl.total + '</b></div><div class="batang" style="margin-top:6px"><i style="width:' + kl.persen + '%"></i></div></div>' : '') + '</div>';
      p.kolom = p.kolom.filter(function (k) { return k.k !== 'foto_url'; }); // foto diatur lewat tombol di atas
      h += '<div class="kartu"><h2>' + esc(t('Data diri')) + '</h2><p class="kecil mute">Kolom bertanda "lewat persetujuan" dikirim ke pengelola dulu sebelum berubah.</p>' + p.kolom.map(function (k) {
        var cat = ubahLabel[k.ubah] + (k.ajuan ? ' · menunggu: ' + (k.t === 'hp' ? hpTampil(k.ajuan.nilai) : k.ajuan.nilai) : '');
        return inputKolom({ k: k.k, l: k.l, t: k.t, p: k.p, pl: k.pl, w: k.wajib }, k.nilai, null, { awalan: 's_', kunci: k.ubah === 'TIDAK', catatan: cat });
      }).join('') + '<label class="f" id="alasanw" hidden><span class="wajib">Alasan perubahan</span><textarea id="s_alasan" placeholder="Mis. ganti nomor HP, salah ketik NIK"></textarea></label>' +
        '<div class="baris" style="justify-content:flex-end"><button class="btn utama" id="s_simpan">' + esc(t('Simpan data diri')) + '</button></div></div>';
      h += '<div id="saya_rapor"></div><div id="saya_ext"></div>' +
        '<a class="kartu item-tampilan" href="#/pengaturan" style="margin-top:14px"><span class="ikon-tampilan">' + ikon('pengaturan') + '</span><span class="t"><b>' + esc(t('Pengaturan')) + '</b><span class="kecil mute">' + esc(t('Kata sandi, notifikasi, tampilan, bantuan, dan keluar')) + '</span></span><span class="mute">›</span></a>';
      main.innerHTML = h;
      var asal = {}; p.kolom.forEach(function (k) { asal[k.k] = k; });
      function periksaAlasan() {
        var perlu = p.kolom.some(function (k) { var e = $('#s_' + k.k); return k.ubah === 'AJUAN' && e && e.value.trim() !== (k.t === 'hp' ? hpTampil(k.nilai) : k.nilai); });
        $('#alasanw').hidden = !perlu;
      }
      $$('[id^="s_"]', main).forEach(function (e) { e.addEventListener('input', periksaAlasan); e.addEventListener('change', periksaAlasan); });
      $('#s_simpan').onclick = function () {
        var b = this, data = {};
        p.kolom.forEach(function (k) { if (k.ubah === 'TIDAK') return; var e = $('#s_' + k.k); var v = e.value.trim(); if (v !== (k.t === 'hp' ? hpTampil(k.nilai) : k.nilai)) data[k.k] = v; });
        if (!Object.keys(data).length) return toast('Tidak ada yang berubah.');
        sibuk(b, true);
        api('profilSimpan', { data: data, alasan: $('#s_alasan').value }).then(function (r) {
          toast(r.ajuan ? 'Tersimpan. ' + r.ajuan + ' perubahan menunggu persetujuan.' : 'Data diri tersimpan.'); vSaya(main);
        }, function (e) { sibuk(b, false); galat(e); });
      };
      // Foto profil (1.33): persegi kecil 320 px untuk tampilan cepat + versi tajam 1080 px disimpan privat di Drive Portal
      // (dipakai saat foto dilihat besar dan saat kartu dicetak). Ketuk foto untuk melihatnya besar.
      var simpanFoto = function (data, b, asli) {
        if (b) sibuk(b, true);
        return api('fotoProfil', { foto: data, asli: asli || '' }).then(function (r) {
          S.sesi.orang.foto = r.foto || ''; toast(t(r.foto ? 'Foto profil tersimpan.' : 'Foto profil dihapus.'));
          var av = $('#akunku'); if (av) av.innerHTML = r.foto ? '<img src="' + esc(r.foto) + '" alt="">' : inisial(S.sesi.orang.panggilan || S.sesi.orang.nama);
          vSaya(main);
        }, function (e) { if (b) sibuk(b, false); galat(e); });
      };
      $('#s_foto_k').onchange = $('#s_foto_f').onchange = function () {
        var f = this.files && this.files[0]; if (!f) return;
        if (!/^image\//.test(f.type)) return galat({ pesan: t('Pilih berkas gambar (JPG/PNG).') });
        toast(t('Menyiapkan foto…'));
        Promise.all([fotoPersegi(f, 320), fotoPersegi(f, 1080, { maks: 3000000, q: 0.9 }).catch(function () { return ''; })]).then(function (x) { simpanFoto(x[0], null, x[1]); }, function () { galat({ pesan: t('Foto tidak bisa dibaca. Coba foto lain.') }); });
      };
      var fh = $('#s_foto_h'); if (fh) fh.onclick = function () { konfirmasi(t('Hapus foto profil?'), t('Kepala aplikasi kembali menampilkan inisial nama.'), t('Hapus'), true).then(function (ya) { if (ya) simpanFoto('', fh); }); };
      $('#s_foto').onclick = function () {
        if (!foto) return $('#s_foto_f').click();
        var lb = lembar({ judul: S.sesi.orang.nama, isi: '<div class="foto-tinjau"><img id="s_foto_besar" src="' + esc(foto) + '" alt="' + esc(t('Foto profil')) + '"></div><p class="kecil mute" style="text-align:center;margin:10px 0 0">' + esc(t('Foto disimpan persegi; di kepala aplikasi dan beranda tampil bulat.')) + '</p>' });
        api('fotoAsli', {}).then(function (h) { var im = lb && lb.root && $('#s_foto_besar', lb.root); if (h && h.foto && im) im.src = h.foto; }, function () {});
      };
      (window.Portal.SAYA || []).forEach(function (f) { f(main); });
    }, function (e) { gagalMuat(main, e, function () { vSaya(main); }); });
  }
  function pilihSederhana(k, label, opsi) {
    var v = simpan.get(k) || '';
    return '<label class="f"><span>' + esc(label) + '</span><select data-pref="' + k + '">' + opsi.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>';
  }

  window.addEventListener('hashchange', function () {
    if (!S.sesi) { var pub = halamanPublik(); if (pub && S.status) return pub(); if (S.status && S.status.disiapkan) return S.token ? mulai() : vMasuk(); return; }
    jalur();
  });

  // ---------- untuk berkas modul ----------
  window.Portal = {
    S: S, VERSI: VERSI, api: api, MASUK: [], esc: esc, $: $, $$: $$, inisial: inisial, tglIndo: tglIndo, hpTampil: hpTampil, toast: toast, galat: galat, sibuk: sibuk,
    lembar: lembar, konfirmasi: konfirmasi, kredit: kredit, ikon: ikon, IKON: IKON, fInput: fInput, tabHtml: tabHtml, pasangTab: pasangTab, kosong: kosong, gagalMuat: gagalMuat,
    inputKolom: inputKolom, bacaKolom: bacaKolom, vGenerik: vGenerik, labelPilihan: labelPilihan, namaRef: namaRef, lencanaStatus: lencanaStatus,
    hak: hak, bolehUbah: bolehUbah, jalur: jalur, RUTE: RUTE, PUBLIK: PUBLIK, logoHtml: logoHtml, terapkanMerk: terapkanMerk, vMasuk: function (x) { vMasuk(x); },
    simpan: simpan, app: app, BERANDA: [], SAYA: [], PENGATURAN: {}, ORANG: {}, AKSI: {}, DETAIL_ORANG: [], fotoPotong: fotoPersegi
  };
  /* Kepala halaman ringkas (1.31): tombol tambah berikon pindah ke samping kotak cari (dibuatkan kotak cari bila belum ada),
     dan judul yang sama dengan judul halaman Pengaturan tidak diulang — catatannya naik ke kepala halaman. */
  function samaJudul(a, b) { a = String(a || '').trim().toLowerCase(); b = String(b || '').trim().toLowerCase(); return !!a && !!b && (a === b || a.indexOf(b) >= 0 || b.indexOf(a) >= 0); }
  function rapikanKepala() {
    $$('.kepala-hal:not([data-rapi])').forEach(function (kh) {
      kh.setAttribute('data-rapi', '1');
      if (kh.closest('.lembar')) return;
      var tb = [].filter.call(kh.querySelectorAll('.btn.utama'), function (b) { return b.innerHTML.indexOf(IKON.tambah) >= 0; })[0];
      var cari = null, daftar = null, s = kh.nextElementSibling;
      while (s) {
        if (s.classList.contains('cari')) { cari = s; break; }
        if (s.classList.contains('daftar')) { daftar = s; break; }
        if (s.classList.contains('kepala-hal') || s.classList.contains('kartu')) break;
        s = s.nextElementSibling;
      }
      if (tb) {
        var label = tb.textContent.replace(/\s+/g, ' ').trim() || t('Tambah');
        [].slice.call(tb.childNodes).forEach(function (n) { if (n.nodeType === 3) tb.removeChild(n); });
        var sp = document.createElement('span'); sp.textContent = t('Tambah'); tb.appendChild(sp); // 1.34: ikon + tulisan "Tambah" agar mudah dipahami
        tb.classList.add('cari-tambah'); tb.title = label; tb.setAttribute('aria-label', label);
        if (!cari && daftar) {
          cari = document.createElement('div'); cari.className = 'cari';
          var inp = document.createElement('input'); inp.type = 'search'; inp.placeholder = t('Cari…'); inp.setAttribute('aria-label', t('Cari'));
          inp.oninput = function () { var q = inp.value.toLowerCase(); [].forEach.call(daftar.children, function (it) { it.style.display = !q || it.textContent.toLowerCase().indexOf(q) >= 0 ? '' : 'none'; }); };
          cari.appendChild(inp); daftar.parentNode.insertBefore(cari, daftar);
        }
        if (cari) { var ci = cari.querySelector('input'); cari.insertBefore(tb, ci ? ci.nextSibling : cari.firstChild); }
      }
      var pj = document.querySelector('main .pg-judul'), h = kh.querySelector('h1,h2');
      if (pj && h && kh.closest('#wadah') && samaJudul(h.textContent, (pj.querySelector('h1') || {}).textContent)) {
        var p = kh.querySelector('p'), pt = pj.querySelector('p');
        if (p && p.textContent.trim()) { if (!pt) { pt = document.createElement('p'); pt.className = 'mute kecil'; pj.appendChild(pt); } pt.textContent = p.textContent; }
        var blok = h.parentNode !== kh ? h.parentNode : null;
        if (blok) blok.parentNode.removeChild(blok); else { h.parentNode.removeChild(h); if (p) p.parentNode.removeChild(p); }
        kh.classList.add('kh-tanpa-judul');
      }
      if (!kh.textContent.trim() && !kh.querySelector('button,a,input,select,label')) kh.classList.add('kh-kosong');
    });
  }
  document.addEventListener('DOMContentLoaded', function () {
    try { new MutationObserver(rapikanKepala).observe(document.body, { childList: true, subtree: true }); } catch (e) { /* peramban lama: tampilan biasa */ }
  });
  document.addEventListener('DOMContentLoaded', mulai);
})();
