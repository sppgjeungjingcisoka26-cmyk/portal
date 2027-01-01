/* Portal SPPG — alat bersama untuk modul: wilayah bertingkat, berkas, Excel, QR, tanggal, rupiah. */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$;

  // ---------- tanggal ----------
  function tglLokal(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function geser(t, n) { var d = new Date(t + 'T12:00:00'); d.setDate(d.getDate() + n); return tglLokal(d); }
  function senin(t) { var d = new Date(t + 'T12:00:00'), k = d.getDay() || 7; return geser(t, 1 - k); }
  /** 1.46: awal pekan jadwal & kehadiran = hari Minggu. */
  function awalMinggu(t) { var d = new Date(t + 'T12:00:00'); return geser(t, -d.getDay()); }
  var HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  function namaHari(t) { var k = new Date(t + 'T12:00:00').getDay() || 7; return HARI[k]; }
  function rp(n) { return n == null || n === '' ? '-' : 'Rp' + Math.round(Number(n)).toLocaleString('id-ID'); }
  function angka(n, d) { return n == null || n === '' ? '-' : Number(n).toLocaleString('id-ID', { maximumFractionDigits: d == null ? 1 : d }); }

  // ---------- pemuat pustaka (hanya saat dibutuhkan) ----------
  var dimuat = {};
  function muatSkrip(src) {
    if (!dimuat[src]) dimuat[src] = new Promise(function (ok, gagal) {
      var s = document.createElement('script'); s.src = src; s.onload = ok;
      s.onerror = function () { delete dimuat[src]; gagal({ pesan: 'Pustaka tidak termuat. Periksa internet lalu coba lagi.' }); };
      document.head.appendChild(s);
    });
    return dimuat[src];
  }
  function muatJson(url) {
    if (!dimuat[url]) dimuat[url] = fetch(url).then(function (r) { if (!r.ok) throw { pesan: 'Data tidak termuat (' + r.status + ').' }; return r.json(); })
      .catch(function (e) { delete dimuat[url]; throw e.pesan ? e : { pesan: 'Data tidak termuat. Periksa internet.' }; });
    return dimuat[url];
  }

  // ---------- wilayah bertingkat (provinsi → kabupaten → kecamatan → desa) ----------
  var URUT = ['provinsi', 'kabupaten', 'kecamatan', 'desa'];
  function wadahGrup(el) { return el.closest('.lembar, form, main, .panel-masuk') || document; }
  function selGrup(el, k) { return $('#' + el.dataset.grup + k, wadahGrup(el)); }
  function isiPilihan(sel, daftar, nilai, label) {
    var ada = daftar.some(function (x) { return x[1] === nilai; });
    sel.innerHTML = '<option value="">Pilih ' + label + '</option>' + (nilai && !ada ? '<option value="' + esc(nilai) + '" selected>' + esc(nilai) + ' (tulisan lama)</option>' : '') +
      daftar.map(function (x) { return '<option value="' + esc(x[1]) + '" data-kode="' + esc(x[0]) + '"' + (x[1] === nilai ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('');
  }
  function kodeTerpilih(sel) { var o = sel && sel.options[sel.selectedIndex]; return o ? o.dataset.kode || '' : ''; }
  function anak(el) {
    var i = URUT.indexOf(el.dataset.wil), prov = selGrup(el, 'provinsi');
    var kp = kodeTerpilih(prov);
    if (i === 0) return muatJson('data/wilayah/provinsi.json');
    if (!kp) return Promise.resolve([]);
    return muatJson('data/wilayah/' + kp + '.json').then(function (kab) {
      if (i === 1) return kab.map(function (x) { return [x[0], x[1]]; });
      var k1 = kab.filter(function (x) { return x[0] === kodeTerpilih(selGrup(el, 'kabupaten')); })[0];
      if (!k1) return [];
      if (i === 2) return k1[2].map(function (x) { return [x[0], x[1]]; });
      var k2 = k1[2].filter(function (x) { return x[0] === kodeTerpilih(selGrup(el, 'kecamatan')); })[0];
      return k2 ? k2[2] : [];
    });
  }
  function segarkan(el) {
    var nilai = el.dataset.awal !== undefined ? el.dataset.awal : el.value;
    delete el.dataset.awal;
    return anak(el).then(function (d) {
      isiPilihan(el, d, nilai, { provinsi: 'provinsi', kabupaten: 'kabupaten/kota', kecamatan: 'kecamatan', desa: 'desa/kelurahan' }[el.dataset.wil]);
      var kw = selGrup(el, 'kode_wilayah'); if (kw && el.dataset.wil === 'desa' && kodeTerpilih(el)) kw.value = kodeTerpilih(el);
    });
  }
  function pasangWilayah(el) {
    if (el.dataset.wilSiap) return; el.dataset.wilSiap = '1'; el.dataset.awal = el.value;
    var i = URUT.indexOf(el.dataset.wil);
    // tunggu tingkat di atasnya selesai dulu supaya kode terpilih benar
    var atas = i > 0 ? selGrup(el, URUT[i - 1]) : null;
    var mulai = atas && atas._wil ? atas._wil : Promise.resolve();
    el._wil = mulai.then(function () { return segarkan(el); }).catch(function () {});
    el.addEventListener('change', function () {
      var rantai = Promise.resolve();
      URUT.slice(i + 1).forEach(function (k) {
        var s = selGrup(el, k); if (!s) return;
        s.value = ''; rantai = rantai.then(function () { return segarkan(s); });
      });
      var kw = selGrup(el, 'kode_wilayah'); if (kw) kw.value = el.dataset.wil === 'desa' ? kodeTerpilih(el) : '';
    });
  }
  new MutationObserver(function () { $$('select[data-wil]:not([data-wil-siap])').forEach(pasangWilayah); })
    .observe(document.body, { childList: true, subtree: true });

  // ---------- berkas ----------
  function bacaBerkas(file, opsi) {
    opsi = opsi || {};
    return new Promise(function (ok, gagal) {
      if (!file) return gagal({ pesan: 'Pilih berkas dulu.' });
      var batas = (opsi.mb || 5) * 1048576;
      if (/^image\//.test(file.type) && opsi.kecilkan !== false) return kecilkanGambar(file, opsi.sisi || 1280).then(ok, gagal);
      if (file.size > batas) return gagal({ pesan: 'Berkas terlalu besar (maks ' + (opsi.mb || 5) + ' MB).' });
      var r = new FileReader();
      r.onload = function () { ok({ nama: file.name, mime: file.type || 'application/octet-stream', data: String(r.result).split(',')[1] }); };
      r.onerror = function () { gagal({ pesan: 'Berkas tidak terbaca.' }); };
      r.readAsDataURL(file);
    });
  }
  function kecilkanGambar(file, sisi) {
    return new Promise(function (ok, gagal) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, sisi / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        ok({ nama: file.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.8).split(',')[1] });
      };
      img.onerror = function () { gagal({ pesan: 'Gambar tidak terbaca.' }); };
      img.src = url;
    });
  }
  function unduhBase64(nama, mime, b64) {
    var bin = atob(b64), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    unduhBlob(nama, new Blob([u], { type: mime }));
  }
  function unduhBlob(nama, blob) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function unduhBerkas(id) {
    return P.api('berkasUnduh', { id: id }).then(function (b) { unduhBase64(b.nama, b.mime, b.data); }, P.galat);
  }

  // ---------- Excel ----------
  function xlsx() { return muatSkrip('lib/xlsx.mini.min.js?v=0.18.5').then(function () { return window.XLSX; }); }
  /** Membaca lembar pertama (atau bernama) menjadi daftar objek; kepala di baris `kepala` (1 = baris pertama). */
  function bacaExcel(file, opsi) {
    opsi = opsi || {};
    return xlsx().then(function (X) {
      return new Promise(function (ok, gagal) {
        var r = new FileReader();
        r.onload = function () {
          try {
            var wb = X.read(r.result, { type: 'array', cellDates: false, raw: false });
            var sh = wb.Sheets[opsi.lembar && wb.Sheets[opsi.lembar] ? opsi.lembar : wb.SheetNames[0]];
            // opsi.tanggal = daftar kolom tanggal: dibaca dari nilai asli sel (nomor seri) → YYYY-MM-DD, agar tidak bergantung format tampilan (m/d/yy).
            var aoa = X.utils.sheet_to_json(sh, { header: 1, raw: !!opsi.tanggal, defval: '' });
            var kepala = (aoa[0] || []).map(function (k) { return String(k).trim().toLowerCase().replace(/\s+/g, '_').replace(/[^\w]/g, ''); });
            var seri = function (n) { var t = new Date(Math.round((n - 25569) * 86400000)); return t.getUTCFullYear() + '-' + ('0' + (t.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + t.getUTCDate()).slice(-2); };
            var teks = function (k, v) {
              if (typeof v === 'number') return opsi.tanggal && opsi.tanggal.indexOf(k) >= 0 && v > 1000 && v < 80000 ? seri(v) : (Number.isInteger(v) ? v.toFixed(0) : String(v));
              return String(v == null ? '' : v).trim();
            };
            var baris = aoa.slice(1 + (opsi.lewati || 0)).filter(function (b) { return b.some(function (v) { return String(v).trim(); }); }).map(function (b) {
              var o = {}; kepala.forEach(function (k, i) { if (k) o[k] = teks(k, b[i]); }); return o;
            });
            ok(baris);
          } catch (e) { gagal({ pesan: 'Berkas Excel tidak terbaca. Simpan sebagai .xlsx lalu coba lagi.' }); }
        };
        r.onerror = function () { gagal({ pesan: 'Berkas tidak terbaca.' }); };
        r.readAsArrayBuffer(file);
      });
    });
  }
  /** Menulis daftar lembar: [{nama, kepala:[...], baris:[[...]]}] */
  function tulisExcel(namaBerkas, lembar) {
    return xlsx().then(function (X) {
      var wb = X.utils.book_new();
      lembar.forEach(function (l) {
        var atas = l.atas || [], sh = X.utils.aoa_to_sheet(atas.concat([l.kepala], l.baris, l.bawah || []));
        sh['!cols'] = l.kepala.map(function (k, i) { var maks = Math.max.apply(null, [String(k).length].concat(l.baris.map(function (b) { return String(b[i] == null ? '' : b[i]).length; }))); return { wch: Math.max(6, Math.min(40, maks + 2)) }; });
        if (atas.length) sh['!merges'] = atas.map(function (b, i) { return b.length === 1 ? { s: { r: i, c: 0 }, e: { r: i, c: Math.max(0, l.kepala.length - 1) } } : null; }).filter(Boolean);
        X.utils.book_append_sheet(wb, sh, l.nama.slice(0, 31));
      });
      X.writeFile(wb, namaBerkas);
    });
  }

  // ---------- QR ----------
  function qrSvg(teks, ukuran) {
    return muatSkrip('lib/qrcode.js?v=1.4.4').then(function () {
      var q = window.qrcode(0, 'M'); q.addData(teks); q.make();
      var n = q.getModuleCount(), sel = (ukuran || 220) / (n + 8), d = '';
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + ((c + 4) * sel).toFixed(2) + ' ' + ((r + 4) * sel).toFixed(2) + 'h' + sel.toFixed(2) + 'v' + sel.toFixed(2) + 'h-' + sel.toFixed(2) + 'z';
      var u = (ukuran || 220);
      return '<svg viewBox="0 0 ' + u + ' ' + u + '" width="' + u + '" height="' + u + '" role="img" aria-label="Kode QR"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
    });
  }

  // ---------- potongan tampilan ----------
  function tabel(kepala, baris, opsi) {
    opsi = opsi || {};
    // 1.40: di HP (≤ 700 px) tabel berubah jadi kartu per baris; label kolom ikut tampil (data-l). opsi.tetap = tetap tabel.
    var hpKartu = false; // 1.40: tabel tetap tabel dan bisa digeser ke samping (permintaan Admin)
    return '<div class="gulir' + (hpKartu ? ' gulir-hp' : '') + '"><table class="mx' + (opsi.rapat ? ' rapat' : '') + (hpKartu ? ' hp-kartu' : '') + '"><thead><tr>' + kepala.map(function (k) { return '<th>' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (baris.length ? baris.map(function (b) { return '<tr' + (b.attr || '') + '>' + (b.sel || b).map(function (v, i) { var l = kepala[i] == null ? '' : String(kepala[i]); return '<td' + (hpKartu && l && !/^no\.?$/i.test(l) ? ' data-l="' + esc(l) + '"' : '') + (hpKartu && /^no\.?$/i.test(l) ? ' class="hp-no"' : '') + '>' + (v == null ? '' : v) + '</td>'; }).join('') + '</tr>'; }).join('') :
        '<tr><td colspan="' + kepala.length + '" class="mute">' + esc(opsi.kosong || 'Belum ada data.') + '</td></tr>') + '</tbody></table></div>';
  }
  function kepalaHal(judul, ket, kanan) {
    return '<div class="kepala-hal"><div><h2 style="margin:0">' + esc(judul) + '</h2>' + (ket ? '<p class="mute kecil">' + esc(ket) + '</p>' : '') + '</div>' + (kanan || '') + '</div>';
  }
  function pilihTanggal(id, nilai, label) { return '<label class="f mini"><span>' + esc(label || 'Tanggal') + '</span><input type="date" id="' + id + '" value="' + esc(nilai) + '"></label>'; }
  function pilihSelect(id, label, daftar, nilai, kosong) {
    return '<label class="f mini"><span>' + esc(label) + '</span><select id="' + id + '">' + (kosong ? '<option value="">' + esc(kosong) + '</option>' : '') +
      daftar.map(function (x) { var v = x.id !== undefined ? x.id : x[0], n = x.nama !== undefined ? x.nama : x[1]; return '<option value="' + esc(v) + '"' + (v === nilai ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></label>';
  }
  function lencana(teks, warna) { return '<span class="lencana ' + (warna || '') + '">' + esc(teks) + '</span>'; }
  var STATUS_HADIR = {
    HADIR: ['Hadir', 'hijau'], TERLAMBAT: ['Terlambat', 'kuning'], ALFA: ['Alfa', 'merah'], SEDANG_BEKERJA: ['Sedang bekerja', 'biru'], LUPA_PULANG: ['Lupa pulang', 'kuning'],
    BELUM_MASUK: ['Belum masuk', ''], BELUM_ABSEN: ['Belum absen', ''], BELUM_WAKTU: ['Belum waktunya', ''], IZIN: ['Izin', 'biru'], SAKIT: ['Sakit', 'biru'], CUTI: ['Cuti', 'biru'], LIBUR_GILIRAN: ['Libur giliran', ''],
    BATAL: ['Batal', ''], TERJADWAL: ['Terjadwal', ''], PULANG_AWAL: ['Pulang awal', 'kuning']
  };
  function lencanaHadir(s) { var x = STATUS_HADIR[s] || [s ? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ') : '-', '']; return lencana(x[0], x[1]); }
  /** Pilihan periode; memanggil kembali(id). */
  function pilihPeriode(w, kembali, ubah) {
    return P.api('daftar', { entitas: 'PERIODE' }).then(function (r) {
      var per = r.baris.slice().sort(function (a, b) { return a.mulai < b.mulai ? 1 : -1; });
      return { daftar: per, def: r.def, bolehUbah: r.bolehUbah };
    });
  }
  function tombolTambahPeriode(sesudah) {
    var t = tglLokal(), awal = t.slice(0, 8) + '01';
    P.lembar({ judul: 'Periode baru', isi: '<p class="kecil mute">Periode dipakai untuk rekap insentif dan penilaian, mis. per bulan atau per dua minggu.</p>' +
      P.fInput('pn', 'Nama', 'Periode ' + ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][Number(t.slice(5, 7)) - 1] + ' ' + t.slice(0, 4), { wajib: 1 }) +
      '<div class="baris"><label class="f" style="flex:1"><span>Mulai</span><input type="date" id="pm" value="' + awal + '"></label><label class="f" style="flex:1"><span>Selesai</span><input type="date" id="ps" value="' + geser(geser(awal.slice(0, 5) + ('0' + (Number(awal.slice(5, 7)) % 12 + 1)).slice(-2) + '-01', 0), -1) + '"></label></div>',
      tombol: [{ label: 'Simpan', kelas: 'utama', klik: function (l, b) {
        P.sibuk(b, true);
        P.api('simpan', { entitas: 'PERIODE', data: { nama: $('#f_pn', l.root).value, mulai: $('#pm', l.root).value, selesai: $('#ps', l.root).value, status: 'TERBUKA' } })
          .then(function (x) { l.tutup(); P.toast('Periode dibuat.'); sesudah(x.id); }, function (e) { P.sibuk(b, false); P.galat(e); });
      } }] });
  }

  // ---------- kartu absen (cetak & di HP): QR tetap milik relawan ----------
  var WARNA_DIVISI = ['#1e40af', '#15803d', '#b45309', '#7c3aed', '#be123c', '#0e7490', '#4d7c0f', '#c2410c'];
  var WARNA_TETAP = { persiapan: '#15803d', pengolahan: '#c2410c', pemorsian: '#1e40af', pencucian: '#0e7490', 'cuci ompreng': '#0e7490', distribusi: '#7c3aed', driver: '#7c3aed', 'asisten driver': '#7c3aed',
    kebersihan: '#4d7c0f', keamanan: '#334155', 'asisten lapangan': '#0b1f4d', admin: '#4338ca', gudang: '#a16207', 'petugas logistik': '#a16207' };
  function warnaDivisi(n) { var t = WARNA_TETAP[String(n || '').toLowerCase()]; if (t) return t; var h = 0; String(n || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 997; }); return WARNA_DIVISI[h % WARNA_DIVISI.length]; }
  /** Kartu identitas dua sisi (ukuran KTP): depan = foto & identitas, belakang = QR absen & aturan. */
  function kartuHtml(k, sppg, idQr) {
    sppg = sppg || {};
    var w = warnaDivisi(k.divisi), tglP = function (t) { return t ? P.tglIndo(t) : ''; };
    var depan = '<div class="kartu-qr kid-depan" style="--div:' + w + '"><div class="kid-pita"></div>' +
      '<div class="kq-atas">' + P.logoHtml({ nama: sppg.nama, logo: sppg.logo_url }) + '<div><b>' + esc(sppg.nama || '') + '</b><small>' + esc(sppg.yayasan || (sppg.id_sppg ? 'ID ' + sppg.id_sppg : 'Satuan Pelayanan Pemenuhan Gizi')) + '</small></div></div>' +
      '<div class="kid-isi">' + (k.foto ? '<img class="kid-foto" src="' + esc(k.foto) + '" alt="">' : '<div class="kid-foto kid-inisial">' + P.inisial(k.panggilan || k.nama) + '</div>') +
      '<div class="kid-teks"><div class="kq-nama">' + esc(k.nama) + '</div><div class="kid-jab">' + esc(k.jabatan || 'Relawan') + '</div><div class="kid-div">' + esc(k.divisi || '') + '</div>' +
      '<div class="kid-no">' + esc(k.nomor || '') + (k.kartu_ke > 1 ? ' · kartu ' + k.kartu_ke : '') + '</div></div></div>' +
      '<div class="kid-bawah"><span>RELAWAN</span><span>' + (k.berlaku ? 'Berlaku s.d. ' + esc(tglP(k.berlaku)) : k.sejak ? 'Sejak ' + esc(tglP(k.sejak)) : 'Berlaku selama aktif') + '</span></div></div>';
    var belakang = '<div class="kartu-qr kid-belakang" style="--div:' + w + '"><div class="kq-qr" id="' + idQr + '"></div>' +
      '<div class="kid-aturan"><b>Kartu absen ' + esc(sppg.nama || '') + '</b><ol><li>Tunjukkan QR ini ke petugas saat masuk dan pulang.</li><li>Pakai APD dan jaga kebersihan dapur.</li><li>Jaga kerahasiaan data penerima manfaat.</li></ol>' +
      '<small>Bila menemukan kartu ini, hubungi ' + esc(sppg.telepon ? P.hpTampil(sppg.telepon) : 'SPPG') + (sppg.alamat ? ' · ' + esc(sppg.alamat) : '') + '</small></div></div>';
    return '<div class="kartu-pasang">' + depan + belakang + '</div>';
  }
  function isiQrKartu(daftar, root) {
    return daftar.reduce(function (p, k, i) { return p.then(function () { return qrSvg(k.kode, 180).then(function (s) { var e = (root || document).querySelector('#kq' + i); if (e) e.innerHTML = s; }); }); }, Promise.resolve());
  }

  // ---------- Beranda: aksi cepat sesuai hak ----------
  P.BERANDA.push(function () {
    var s = P.S.sesi || {}, h = function (k) { return (s.hak || {})[k] || {}; }, ubah = function (k) { return /UBAH|SETUJU/.test(h(k).tingkat || ''); };
    var a = [];
    if (s.petugas) a.push(['#/kehadiran/pindai', 'kehadiran', 'Pindai absen']);
    if (s.relawan) a.push(['#/kehadiran/kartusaya', 'kehadiran', 'Kartu absen saya']);
    if (s.pic) a.push(['#/penerima/penerimaan', 'penerima', 'Konfirmasi penerimaan']);
    if (s.periksa) a.push(['#/periksa', 'periksa', 'Daftar periksa']); // 1.51
    if (s.bukti) { a.push(['#/sifoto', 'kamera', 'Foto bukti']); a.push(['#/sipindai', 'pindai', 'Pindai dokumen']); } // 1.50
    if (h('MENU').cakupan === 'SEMUA' && h('MENU').tingkat) a.push(['#/menu/kalender', 'menu', ubah('MENU') ? 'Rencana menu' : 'Menu minggu ini']);
    if (h('MENU').tingkat && /CHEF|AHLI_GIZI|ADMIN/.test((s.peran || []).map(function (p) { return p.kode; }).join())) a.push(['#/menu/hariini', 'menu', 'Menu & resep hari ini']);
    if (ubah('JADWAL') && h('JADWAL').cakupan !== 'DIRI') a.push(['#/jadwal/minggu', 'jadwal', 'Jadwal minggu ini']);
    if (h('KEHADIRAN').cakupan && h('KEHADIRAN').cakupan !== 'DIRI') a.push(['#/kehadiran/papan', 'kehadiran', 'Papan kehadiran']);
    if (ubah('DOKUMEN')) a.push(['#/dokumen/harian', 'dokumen', 'BAST & surat jalan']);
    if (h('UPAH').cakupan === 'SEMUA' && h('UPAH').tingkat) a.push(['#/upah/rekap', 'upah', 'Rekap upah']);
    if (ubah('GUDANG')) a.push(['#/gudang/catat', 'gudang', 'Catat barang']);
    if (ubah('GUDANG')) a.push(['#/gudang/pengajuan', 'gudang', 'Pengajuan barang']);
    if (s.admin || /KEPALA|ASLAP/.test((s.peran || []).map(function (p) { return p.kode; }).join())) a.push(['#/kendala', 'informasi', 'Kendala operasional']);
    if (!a.length) return '';
    return '<div class="aksi-cepat">' + a.slice(0, 8).map(function (x) { return '<a href="' + x[0] + '">' + P.ikon(x[1]) + '<span>' + esc(x[2]) + '</span></a>'; }).join('') + '</div>';
  });

  /** Membaca berkas gambar menjadi data URL kecil. jenis 'ttd': latar putih dibuat transparan dan dipotong rapat (PNG);
   *  'logo': persegi maksSisi (PNG bila muat, selain itu JPEG). Berkas yang sudah cukup kecil dipakai apa adanya. */
  /** Versi resolusi tinggi untuk disimpan di Drive Portal (1.33): sisi terpanjang ≤ maks px; PNG bila sumbernya
   *  PNG/WebP/GIF (transparansi logo terjaga), selain itu JPEG kualitas 0,92. */
  function gambarHd(f, maks) {
    return new Promise(function (ok, gagal) {
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        try {
          var sk = Math.min(1, (maks || 1024) / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * sk)); c.height = Math.max(1, Math.round(img.naturalHeight * sk));
          var x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
          var png = /png|webp|gif/.test(f.type || '');
          if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
          x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
          ok(c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.92));
        } catch (e) { gagal(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak bisa dibaca.')); };
      img.src = url;
    });
  }
  /** 1.47.1: stempel resolusi tinggi untuk cetak ukuran asli — latar putih jadi transparan, warna tinta dipertahankan. */
  function stempelTajam(f, maks) {
    return new Promise(function (ok, gagal) {
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        try {
          var sk = Math.min(1, (maks || 900) / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * sk)); c.height = Math.max(1, Math.round(img.naturalHeight * sk));
          var x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
          x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
          var d = x.getImageData(0, 0, c.width, c.height), p = d.data, x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
          for (var i = 0; i < p.length; i += 4) {
            var r = p[i], g = p[i + 1], b = p[i + 2], a0 = p[i + 3] / 255, w = Math.min(r, g, b) / 255;
            var al = Math.max(0, Math.min(1, (1 - w) * 1.35)) * a0;
            if (al < 0.06) { p[i + 3] = 0; continue; }
            p[i] = Math.max(0, Math.round(255 - (255 - r) / Math.max(al, 0.01))); p[i + 1] = Math.max(0, Math.round(255 - (255 - g) / Math.max(al, 0.01))); p[i + 2] = Math.max(0, Math.round(255 - (255 - b) / Math.max(al, 0.01)));
            p[i + 3] = Math.round(al * 255);
            var px = (i / 4) % c.width, py = Math.floor(i / 4 / c.width);
            if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
          }
          if (x1 < 0) return gagal(new Error('Stempel kosong.'));
          x.putImageData(d, 0, 0);
          var s = Math.max(x1 - x0, y1 - y0) + 1, o = document.createElement('canvas'); o.width = o.height = s;
          o.getContext('2d').drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, Math.round((s - (x1 - x0 + 1)) / 2), Math.round((s - (y1 - y0 + 1)) / 2), x1 - x0 + 1, y1 - y0 + 1);
          ok(o.toDataURL('image/png'));
        } catch (e) { gagal(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak bisa dibaca.')); };
      img.src = url;
    });
  }
  function gambarKeDataUrl(f, o) {
    o = o || {};
    return new Promise(function (ok, gagal) {
      var r = new FileReader();
      r.onerror = function () { gagal(new Error('Berkas tidak bisa dibaca.')); };
      r.onload = function () {
        var asli = String(r.result);
        if ((o.jenis === 'ttd' ? /^data:image\/png;/ : /^data:image\/(png|jpeg|webp);/).test(asli) && asli.length <= o.maksPanjang) return ok(asli);
        var img = new Image();
        img.onerror = function () { gagal(new Error('Gambar tidak bisa dibaca.')); };
        img.onload = function () {
          var w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'), x = c.getContext('2d');
          if (o.jenis === 'ttd') {
            c.width = w; c.height = h; x.drawImage(img, 0, 0);
            var d = x.getImageData(0, 0, w, h), a = d.data, x0 = w, y0 = h, x1 = 0, y1 = 0;
            for (var i = 0; i < a.length; i += 4) {
              var l = (a[i] + a[i + 1] + a[i + 2]) / 3, al = Math.max(0, Math.min(1, (235 - l) / 120));
              a[i + 3] = Math.round(al * 255);
              if (al > 0.1) { var px = (i / 4) % w, py = Math.floor(i / 4 / w); if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
            }
            if (x1 <= x0) return gagal(new Error('Tanda tangan tidak terlihat. Pakai foto di kertas putih.'));
            x.putImageData(d, 0, 0);
            var cw = x1 - x0 + 20, ch = y1 - y0 + 20, lebar = Math.min(o.maksSisi || 420, cw), hasil;
            for (var k = 0; k < 6; k++) {
              var c2 = document.createElement('canvas'); c2.width = lebar; c2.height = Math.round(ch * lebar / cw);
              c2.getContext('2d').drawImage(c, x0 - 10, y0 - 10, cw, ch, 0, 0, c2.width, c2.height);
              hasil = c2.toDataURL('image/png'); if (hasil.length <= o.maksPanjang) return ok(hasil);
              lebar = Math.round(lebar * 0.8);
            }
            return gagal(new Error('Gambar terlalu besar. Potong lebih rapat lalu coba lagi.'));
          }
          var sisi = Math.min(o.maksSisi || 320, Math.max(w, h)), s2 = sisi / Math.max(w, h);
          c.width = Math.round(w * s2); c.height = Math.round(h * s2); x.drawImage(img, 0, 0, c.width, c.height);
          var png = c.toDataURL('image/png'); if (png.length <= o.maksPanjang) return ok(png);
          for (var q = 0.9; q > 0.4; q -= 0.1) { var j = c.toDataURL('image/jpeg', q); if (j.length <= o.maksPanjang) return ok(j); }
          gagal(new Error('Gambar terlalu besar.'));
        };
        img.src = asli;
      };
      r.readAsDataURL(f);
    });
  }

  P.alat = {
    gambarKeDataUrl: gambarKeDataUrl, gambarHd: gambarHd, stempelTajam: stempelTajam,
    tglLokal: tglLokal, geser: geser, senin: senin, awalMinggu: awalMinggu, namaHari: namaHari, HARI: HARI, rp: rp, angka: angka, muatSkrip: muatSkrip, muatJson: muatJson,
    bacaBerkas: bacaBerkas, unduhBase64: unduhBase64, unduhBlob: unduhBlob, unduhBerkas: unduhBerkas, bacaExcel: bacaExcel, tulisExcel: tulisExcel, xlsx: xlsx,
    qrSvg: qrSvg, tabel: tabel, kepalaHal: kepalaHal, pilihTanggal: pilihTanggal, pilihSelect: pilihSelect, lencana: lencana, lencanaHadir: lencanaHadir,
    STATUS_HADIR: STATUS_HADIR, pilihPeriode: pilihPeriode, tombolTambahPeriode: tombolTambahPeriode, kartuHtml: kartuHtml, isiQrKartu: isiQrKartu, warnaDivisi: warnaDivisi
  };
})(window.Portal);
