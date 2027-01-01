/* 1.51 — SIPERIKSA: daftar periksa & patroli terjadwal (ala Timemark).
 * Petugas mengisi langkah (foto bertanda / teks / ya-tidak / angka / pilihan), lalu mengirim SATU laporan.
 * Foto tetap di HP: laporan dibagikan ke grup sebagai 1 gambar / PDF / foto-fotonya; portal hanya mencatat status, isian, dan sidik. */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  var BA = function () { return P.buktiAlat; };
  P.IKON.periksa = P.IKON.periksa || 'M9 6h11M9 12h11M9 18h11M3.5 6l1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17';
  var JENIS = { FOTO: ['Foto', 'kamera'], TEKS: ['Teks', 'dokumen'], YATIDAK: ['Ya / Tidak', 'periksa'], ANGKA: ['Angka', 'upah'], PILIH: ['Pilihan', 'menu'] };
  var IKON_T = [['periksa', 'Daftar'], ['perisai', 'Keamanan'], ['kamera', 'Foto'], ['gudang', 'Gudang'], ['pengaturan', 'Alat'], ['lonceng', 'Lainnya']];
  var HARI = [['SEN', 'Sen'], ['SEL', 'Sel'], ['RAB', 'Rab'], ['KAM', 'Kam'], ['JUM', 'Jum'], ['SAB', 'Sab'], ['MIN', 'Min']];
  var STATUS_SLOT = { SELESAI: '✓', TERLAMBAT: '⏱', SEKARANG: '●', TERLEWAT: '✕', NANTI: '', SEBELUM: '' };
  var KETEPATAN = { TEPAT: ['hijau', 'Tepat waktu'], TERLAMBAT: ['kuning', 'Terlambat'], DI_LUAR_JADWAL: ['', 'Di luar jadwal'] };
  var data = null, isiAktif = {};

  function muatDaftar(paksa) { if (data && !paksa) return Promise.resolve(data); return P.api('periksa', { aksi: 'daftar' }).then(function (r) { data = r; return r; }); }
  function argUrl() { var b = location.hash.replace(/^#\/?/, '').split('/'); return b[2] ? decodeURIComponent(b[2]) : ''; }
  function jam(w) { return String(w || '').slice(11, 16); }

  // ================= HALAMAN UTAMA =================
  function vPeriksa(main, sub) {
    var arg = argUrl();
    if (sub === 'isi' && arg) return vIsi(main, arg);
    if (sub === 'laporan' && arg) return vLaporan(main, arg);
    if (sub === 'templat' && arg) return vEditor(main, arg);
    muatDaftar(true).then(function (r) {
      var tabs = [['tugas', 'Tugas'], ['riwayat', 'Riwayat']];
      if (r.admin) tabs.push(['rekap', 'Rekap'], ['templat', 'Templat']);
      if (!tabs.some(function (t) { return t[0] === sub; })) sub = 'tugas';
      main.innerHTML = A.kepalaHal('Daftar periksa', 'Isi langkah demi langkah (foto bertanda, isian, ya/tidak), lalu kirim satu laporan. Foto tetap di HP dan dibagikan ke grup; portal mencatat status & sidiknya.') +
        P.tabHtml(tabs, sub, 'periksa') + '<div id="pr_w"></div>';
      P.pasangTab(main);
      var w = main.querySelector('#pr_w'); if (w) ({ tugas: kTugas, riwayat: kRiwayat, rekap: kRekap, templat: kTemplat })[sub](w, r);
    }, function (e) { P.gagalMuat(main, e, function () { vPeriksa(main, sub); }); });
  }

  function chipSlot(s) { return '<span class="pr-chip ' + s.status + '" title="' + esc(s.status.toLowerCase() + (s.nama ? ' · ' + s.nama + ' ' + s.waktu : '')) + '">' + (STATUS_SLOT[s.status] ? STATUS_SLOT[s.status] + ' ' : '') + esc(s.jam) + '</span>'; }
  function kTugas(w, r) {
    var t = r.templat.filter(function (x) { return x.status !== 'NONAKTIF' && x.boleh; });
    if (!t.length) {
      w.innerHTML = r.admin ? P.kosong('Belum ada daftar periksa', 'Mulai dari contoh (patroli keamanan, sebelum & sesudah, cek area kerja, penerimaan barang, servis alat) lalu sesuaikan.', '<button class="btn utama" id="pr_contoh">Pakai contoh</button> <a class="btn" href="#/periksa/templat/baru">Buat dari awal</a>')
        : P.kosong('Belum ada tugas', 'Admin belum membuat daftar periksa untuk Anda.');
      if ($('#pr_contoh')) $('#pr_contoh').onclick = function () { pakaiContoh(); };
      return;
    }
    var sekarang = [];
    t.forEach(function (x) { (x.slot || []).forEach(function (s) { if (s.status === 'SEKARANG') sekarang.push(x.nama + ' ' + s.jam); }); });
    w.innerHTML = (sekarang.length ? '<div class="pesan info"><b>Waktunya sekarang:</b> ' + esc(sekarang.join(', ')) + '</div>' : '') +
      t.map(function (x) {
        var sl = x.slot || [], berikut = sl.filter(function (s) { return s.status === 'SEKARANG' || s.status === 'NANTI'; })[0];
        return '<div class="kartu pr-kartu"><div class="pr-kepala"><span class="pr-ikon">' + P.ikon(x.ikon || 'periksa') + '</span><div style="flex:1;min-width:0"><b>' + esc(x.nama) + '</b>' +
          '<div class="kecil mute">' + x.langkah.length + ' langkah' + (sl.length ? ' · ' + sl.length + ' jadwal hari ini' : '') + (x.hariIni ? ' · ' + x.hariIni + ' laporan hari ini' : '') + '</div></div>' +
          '<a class="btn utama" href="#/periksa/isi/' + esc(x.id) + '">' + (berikut && berikut.status === 'SEKARANG' ? 'Isi ' + esc(berikut.jam) : 'Isi') + '</a></div>' +
          (x.keterangan ? '<p class="kecil mute" style="margin:8px 0 0">' + esc(x.keterangan) + '</p>' : '') +
          (sl.length ? '<div class="pr-slot">' + sl.map(chipSlot).join('') + '</div>' : '') + '</div>';
      }).join('') + '<div id="pr_antre"></div>';
    tulisAntre();
  }
  function pakaiContoh() {
    P.api('periksa', { aksi: 'contoh' }).then(function (h) { P.toast(h.dibuat.length + ' daftar periksa dibuat. Sesuaikan di tab Templat.'); if (location.hash === '#/periksa/templat') vPeriksa($('main'), 'templat'); else location.hash = '#/periksa/templat'; }, P.galat);
  }

  // ================= MENGISI =================
  function vIsi(main, id) {
    main.innerHTML = '<div class="kerangka"></div>';
    Promise.all([muatDaftar(), BA().siapkan()]).then(function (a) {
      var t = a[0].templat.filter(function (x) { return x.id === id; })[0], s = a[1];
      if (!t) { main.innerHTML = P.kosong('Daftar periksa tidak ditemukan', 'Mungkin sudah dinonaktifkan.', '<a class="btn" href="#/periksa">Kembali</a>'); return; }
      var st = isiAktif[id];
      if (!st || st.terkirim) st = isiAktif[id] = { kode: kodeBaru(), mulai: BA().waktuKini().iso, isi: {}, catatan: '' };
      t.langkah.forEach(function (l) { if (!st.isi[l.id]) st.isi[l.id] = { foto: [], nilai: '' }; });
      gambarIsi(main, t, s, st);
    }, function (e) { P.gagalMuat(main, e, function () { vIsi(main, id); }); });
  }
  function kodeBaru() { return P.buktiAlat.kodeBaru(); }
  function selesaiLangkah(l, x) {
    if (l.jenis === 'FOTO') return x.foto.length >= (l.min || 1);
    return String(x.nilai || '') !== '';
  }
  function masalahLangkah(l, x) {
    if (l.jenis === 'YATIDAK') return x.nilai && x.nilai === (l.masalahBila || 'TIDAK');
    if (l.jenis === 'ANGKA' && x.nilai !== '') { var v = Number(String(x.nilai).replace(',', '.')); return (l.batasMin != null && v < l.batasMin) || (l.batasMaks != null && v > l.batasMaks); }
    if (l.jenis === 'PILIH') return x.nilai && (l.opsi || []).indexOf(x.nilai) > 0 && /rusak|tolak|tidak|buruk|kotor|masalah/i.test(x.nilai);
    return false;
  }
  function gambarIsi(main, t, s, st) {
    var sl = (t.slot || []).filter(function (x) { return x.status === 'SEKARANG'; })[0];
    main.innerHTML = '<div class="kepala-hal"><div><a class="tautan kecil" href="#/periksa">‹ Daftar periksa</a><h2 style="margin:4px 0 0">' + esc(t.nama) + '</h2>' +
      '<p class="mute kecil">' + esc((s.saya.panggilan || s.saya.nama) + (s.saya.divisi ? ' · ' + s.saya.divisi : '')) + ' · kode ' + esc(st.kode) + (sl ? ' · jadwal ' + esc(sl.jam) : '') + '</p></div></div>' +
      '<div class="kartu"><div class="bk-lok" id="pi_lok">Mencari lokasi…</div></div>' +
      '<div class="kartu" id="pr_langkah"></div>' +
      '<div class="kartu"><label class="f"><span>Catatan laporan (opsional)</span><textarea id="pr_cat" rows="2" maxlength="1000" placeholder="mis. semua area aman, lampu gudang mati">' + esc(st.catatan) + '</textarea></label></div>' +
      '<div class="pr-bilah"><button class="btn utama penuh besar" id="pr_kirim"></button></div><div id="pr_hasil"></div>';
    BA().mulaiLokasi(function (pesan) {
      var e = $('#pi_lok'); if (!e) return; var L = BA().lokasi();
      if (typeof pesan === 'string') { e.innerHTML = '<span class="lencana kuning">' + esc(pesan) + '</span>'; return; }
      if (L.lat == null) return;
      e.innerHTML = '<b>' + esc(L.alamat || 'Alamat dicari…') + '</b><br><span class="mute kecil">' + L.lat.toFixed(6) + ', ' + L.lng.toFixed(6) + ' · ±' + L.akurasi + ' m</span>';
    });
    $('#pr_cat').oninput = function () { st.catatan = this.value; };
    gambarLangkah(t, s, st);
    $('#pr_kirim').onclick = function () { kirim(t, s, st); };
  }
  function gambarLangkah(t, s, st) {
    var el = $('#pr_langkah'); if (!el) return;
    el.innerHTML = t.langkah.map(function (l, i) {
      var x = st.isi[l.id], ok = selesaiLangkah(l, x), ms = masalahLangkah(l, x), isi = '';
      if (l.jenis === 'FOTO') isi = '<div class="pr-foto">' + x.foto.map(function (f, j) { return '<img alt="" src="' + f.mini + '" data-lihat="' + l.id + ':' + j + '">'; }).join('') +
        (x.foto.length < (l.maks || 6) ? '<button class="pr-tambah" data-foto="' + l.id + '" aria-label="Ambil foto ' + esc(l.judul) + '">+</button>' : '') + '</div>' +
        '<div class="kecil mute" style="margin-top:4px">' + x.foto.length + (l.min > 1 ? ' / min ' + l.min : '') + ' foto · <button class="tautan kecil" data-gal="' + l.id + '">dari galeri</button></div>';
      if (l.jenis === 'TEKS') isi = '<textarea data-nilai="' + l.id + '" rows="2" maxlength="1000" placeholder="' + esc(l.petunjuk || 'Tulis di sini') + '">' + esc(x.nilai) + '</textarea>';
      if (l.jenis === 'ANGKA') isi = '<div class="baris" style="align-items:center"><input data-nilai="' + l.id + '" inputmode="decimal" value="' + esc(x.nilai) + '" style="max-width:140px" placeholder="0">' + (l.satuan ? '<span>' + esc(l.satuan) + '</span>' : '') +
        (l.batasMin != null || l.batasMaks != null ? '<span class="kecil mute">batas ' + (l.batasMin != null ? l.batasMin : '…') + '–' + (l.batasMaks != null ? l.batasMaks : '…') + '</span>' : '') + '</div>';
      if (l.jenis === 'YATIDAK') isi = '<div class="pr-yt"><button class="btn' + (x.nilai === 'YA' ? (l.masalahBila === 'YA' ? ' pilih-tidak' : ' pilih-ya') : '') + '" data-yt="' + l.id + ':YA">' + esc(l.ya || 'Ya') + '</button>' +
        '<button class="btn' + (x.nilai === 'TIDAK' ? (l.masalahBila === 'YA' ? ' pilih-ya' : ' pilih-tidak') : '') + '" data-yt="' + l.id + ':TIDAK">' + esc(l.tidak || 'Tidak') + '</button></div>';
      if (l.jenis === 'PILIH') isi = '<div class="pr-yt" style="flex-wrap:wrap">' + (l.opsi || []).map(function (o, k) { return '<button class="btn kecil' + (x.nilai === o ? (masalahLangkah(l, { nilai: o }) ? ' pilih-tidak' : ' pilih-ya') : '') + '" data-pilih="' + l.id + ':' + k + '">' + esc(o) + '</button>'; }).join('') + '</div>';
      return '<div class="pr-langkah' + (ms ? ' masalah' : ok ? ' ok' : '') + '"><span class="pr-no">' + (ms ? '!' : ok ? '✓' : (i + 1)) + '</span><div class="pr-isi"><b>' + esc(l.judul) + (l.wajib ? '<span class="wajib"></span>' : '') + '</b>' +
        '<div class="kecil mute">' + esc(JENIS[l.jenis][0]) + (ms ? ' · <span style="color:#dc2626;font-weight:700">temuan</span>' : '') + '</div>' + isi + '</div></div>';
    }).join('');
    $$('[data-nilai]', el).forEach(function (i) {
      i.oninput = function () { st.isi[i.dataset.nilai].nilai = i.value; perbaruiTombol(t, st); };
      i.onchange = function () { gambarLangkah(t, s, st); };
    });
    $$('[data-yt]', el).forEach(function (b) { b.onclick = function () { var p = b.dataset.yt.split(':'); st.isi[p[0]].nilai = st.isi[p[0]].nilai === p[1] ? '' : p[1]; gambarLangkah(t, s, st); }; });
    $$('[data-pilih]', el).forEach(function (b) { b.onclick = function () { var p = b.dataset.pilih.split(':'), l = t.langkah.filter(function (z) { return z.id === p[0]; })[0], o = l.opsi[Number(p[1])]; st.isi[p[0]].nilai = st.isi[p[0]].nilai === o ? '' : o; gambarLangkah(t, s, st); }; });
    $$('[data-foto]', el).forEach(function (b) { b.onclick = function () { kameraLangkah(t, s, st, t.langkah.filter(function (z) { return z.id === b.dataset.foto; })[0]); }; });
    $$('[data-gal]', el).forEach(function (b) {
      b.onclick = function () {
        var l = t.langkah.filter(function (z) { return z.id === b.dataset.gal; })[0], inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true;
        inp.onchange = function () {
          Array.prototype.slice.call(inp.files || []).slice(0, (l.maks || 6) - st.isi[l.id].foto.length).reduce(function (p, f) {
            return p.then(function () { return BA().muatGambarBerkas(f).then(function (im) { return fotoLangkah(BA().keKanvas(im, BA().gayaFoto().mutu === 'ULTRA' ? 4096 : 2560), t, s, st, l, true); }); });
          }, Promise.resolve()).then(function () { gambarLangkah(t, s, st); });
        };
        inp.click();
      };
    });
    $$('[data-lihat]', el).forEach(function (im) {
      im.onclick = function () {
        var p = im.dataset.lihat.split(':'), f = st.isi[p[0]].foto[Number(p[1])], u = URL.createObjectURL(f.blob);
        var lb = P.lembar({ judul: 'Foto', isi: '<img class="bk-pratinjau" alt="" src="' + u + '">', tombol: [{ label: 'Hapus foto', kelas: 'bahaya', klik: function (l) { st.isi[p[0]].foto.splice(Number(p[1]), 1); l.tutup(); gambarLangkah(t, s, st); } }, { label: 'Tutup', klik: function (l) { l.tutup(); } }] });
        void lb;
      };
    });
    perbaruiTombol(t, st);
  }
  function perbaruiTombol(t, st) {
    var b = $('#pr_kirim'); if (!b) return;
    var wajib = t.langkah.filter(function (l) { return l.wajib; }), beres = wajib.filter(function (l) { return selesaiLangkah(l, st.isi[l.id]); }).length;
    var total = t.langkah.filter(function (l) { return selesaiLangkah(l, st.isi[l.id]); }).length;
    b.disabled = beres < wajib.length || st.mengirim;
    b.textContent = st.mengirim ? 'Mengirim…' : beres < wajib.length ? 'Lengkapi langkah wajib (' + beres + '/' + wajib.length + ')' : 'Kirim laporan (' + total + '/' + t.langkah.length + ' langkah)';
  }
  function metaLangkah(t, s, st, l, galeri) {
    return { kode: st.kode, waktu: BA().waktuKini(), kategori: t.nama, catatan: l.judul + (st.isi[l.id].foto.length ? ' · foto ' + (st.isi[l.id].foto.length + 1) : ''), galeri: galeri, lok: BA().lokasi(), s: s };
  }
  /** Tempel tanda (kode laporan + QR) pada foto langkah, simpan di memori HP + sidiknya. */
  function fotoLangkah(cv, t, s, st, l, galeri) {
    var gy = BA().gayaFoto(), meta = metaLangkah(t, s, st, l, galeri);
    return Promise.all([BA().qrKanvas(BA().urlCek(st.kode)), BA().muatGambarUrl(s.logo), document.fonts ? document.fonts.ready : null]).then(function (a) {
      cv = BA().olahFoto(cv, gy); meta.disunting = BA().disunting(gy);
      BA().gambarTanda(cv, meta, a[1], a[0]);
      return BA().keBlob(cv, 'image/jpeg', gy.mutu === 'ULTRA' ? 0.97 : 0.9).then(function (blob) {
        return BA().sha256Hex(blob).then(function (sha) {
          var k = Math.min(1, 900 / Math.max(cv.width, cv.height));
          st.isi[l.id].foto.push({ blob: blob, sha: sha, dh: BA().dhash(cv), mini: BA().gambarMini(cv, 200), kanvas: BA().perkecil(cv, Math.round(cv.width * k), Math.round(cv.height * k)).toDataURL('image/jpeg', 0.85),
            nama: meta.waktu.iso.replace(/[-:]/g, '').replace(' ', '-') + '_' + String(l.judul).replace(/[^\w ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 24) + '_' + st.kode + '.jpg' });
        });
      });
    });
  }
  function kameraLangkah(t, s, st, l) {
    var gy = BA().gayaFoto(), ultra = gy.mutu === 'ULTRA', logo = null, qr = null, terakhir = 0, antre = Promise.resolve();
    BA().muatGambarUrl(s.logo).then(function (im) { logo = im; });
    BA().qrKanvas(BA().urlCek(st.kode)).then(function (q) { qr = q; });
    var hitung = function () { return st.isi[l.id].foto.length; };
    var kam = BA().bukaKamera({
      judul: l.judul, jeda: 250, resolusi: ultra ? 3840 : 2560, fotoPenuh: ultra,
      atasKanan: '<button class="kam-btn" id="kl_gaya">Gaya</button><span class="kam-hitung" id="kl_n">' + hitung() + '/' + (l.maks || 6) + '</span>',
      gambar: function (ov) {
        var d = Math.floor(Date.now() / 1000); if (d === terakhir && !kam.ubah) return; terakhir = d; kam.ubah = false;
        ov.getContext('2d').clearRect(0, 0, ov.width, ov.height); BA().gambarTanda(ov, metaLangkah(t, s, st, l, false), logo, qr);
      },
      jepret: function (cv) {
        if (hitung() >= (l.maks || 6)) { P.toast('Sudah ' + (l.maks || 6) + ' foto untuk langkah ini.'); return; }
        var sem = { mini: BA().gambarMini(cv, 120) };
        kam.strip.insertAdjacentHTML('afterbegin', '<span class="kam-mini st-proses"><img alt="" src="' + sem.mini + '"></span>');
        antre = antre.then(function () { return fotoLangkah(cv, t, s, st, l, false); }).then(function () {
          var n = kam.root.querySelector('#kl_n'); if (n) n.textContent = hitung() + '/' + (l.maks || 6);
          var m = kam.strip.querySelector('.st-proses'); if (m) { m.classList.remove('st-proses'); m.classList.add('st-ok'); }
          kam.ubah = true;
          if (hitung() >= (l.maks || 6)) setTimeout(function () { kam.tutup(); }, 400);
        }, function (e) { P.toast(e.message || 'Foto gagal diproses.', true); });
      },
      gagal: function () { P.toast('Kamera tidak bisa dibuka. Pakai "dari galeri".', true); },
      tutup: function () { antre.then(function () { gambarLangkah(t, s, st); }); }
    });
    BA().pratinjauGaya(kam.video, gy);
    $('#kl_gaya', kam.root).onclick = function () { BA().panelGaya(kam); };
  }

  // ---------- kirim & laporan ----------
  function antreKirim() { try { return JSON.parse(localStorage.getItem('periksaAntre') || '[]'); } catch (e) { return []; } }
  function simpanAntre(a) { try { localStorage.setItem('periksaAntre', JSON.stringify(a.slice(-50))); } catch (e) {} }
  function kirimAntre() {
    var a = antreKirim(); if (!a.length || !navigator.onLine) return Promise.resolve(0);
    var sisa = [], n = 0;
    return a.reduce(function (p, m) { return p.then(function () { return P.api('periksa', m).then(function () { n++; }, function (e) { if (!(e && /GANDA|ISIAN|AKSES|TIDAK_ADA/.test(e.kode || ''))) sisa.push(m); }); }); }, Promise.resolve())
      .then(function () { simpanAntre(sisa); return n; });
  }
  function tulisAntre() {
    var e = $('#pr_antre'); if (!e) return; var n = antreKirim().length;
    e.innerHTML = n ? '<div class="pesan">' + n + ' laporan menunggu internet. <button class="btn kecil" id="pr_kirimantre">Kirim sekarang</button></div>' : '';
    if (n) $('#pr_kirimantre').onclick = function () { kirimAntre().then(function (k) { P.toast(k ? k + ' laporan terkirim.' : 'Belum bisa terkirim.'); tulisAntre(); }); };
  }
  function kirim(t, s, st) {
    st.mengirim = true; perbaruiTombol(t, st);
    var w = BA().waktuKini(), L = BA().lokasi();
    var muatan = { aksi: 'kirim', templat_id: t.id, kode: st.kode, mulai: st.mulai, waktu: w.iso, waktu_sumber: w.sumber, lat: L.lat, lng: L.lng, akurasi: L.akurasi, alamat: L.alamat || L.wilayah || '', catatan: st.catatan,
      isian: t.langkah.map(function (l) { var x = st.isi[l.id]; return l.jenis === 'FOTO' ? { id: l.id, sha256: x.foto.map(function (f) { return f.sha; }), dhash: x.foto.map(function (f) { return f.dh; }) } : { id: l.id, nilai: x.nilai }; }) };
    P.api('periksa', muatan).then(function (h) { return { ok: true, h: h }; }, function (e) {
      if (e && /JARINGAN|SERVER|SIBUK|TUNGGU/.test(e.kode || '') || !navigator.onLine) { var a = antreKirim(); a.push(muatan); simpanAntre(a); return { ok: false, antre: true }; }
      throw e;
    }).then(function (hasil) {
      st.terkirim = true; st.mengirim = false; data = null;
      var info = hasil.ok ? hasil.h : { kode: st.kode, slot: '', ketepatan: '', masalah: t.langkah.filter(function (l) { return masalahLangkah(l, st.isi[l.id]); }).length };
      return gambarLaporan(t, s, st, w, info).then(function (cv) {
        return BA().keBlob(cv, 'image/jpeg', 0.9).then(function (blob) {
          var sid = BA().sha256Hex(blob).then(function (sha) { if (hasil.ok) return P.api('periksa', { aksi: 'sidik', kode: st.kode, sha256: [sha], dhash: [BA().dhash(cv)] }).catch(function () {}); });
          return sid.then(function () { tampilHasil(t, st, info, hasil, cv, blob, w); });
        });
      });
    }).catch(function (e) { st.mengirim = false; perbaruiTombol(t, st); P.galat(e); });
  }
  function semuaFoto(t, st) { var a = []; t.langkah.forEach(function (l) { if (l.jenis === 'FOTO') st.isi[l.id].foto.forEach(function (f) { a.push(f); }); }); return a; }
  function tampilHasil(t, st, info, hasil, cv, blob, w) {
    var el = $('#pr_hasil'); if (!el) return;
    var foto = semuaFoto(t, st), kt = KETEPATAN[info.ketepatan] || null, namaL = 'Laporan-' + String(t.nama).replace(/[^\w ]+/g, '').trim().replace(/\s+/g, '-') + '-' + st.kode;
    $('#pr_kirim').closest('.pr-bilah').remove(); $('#pr_langkah').closest('.kartu').hidden = true; $('#pr_cat').closest('.kartu').hidden = true;
    var teks = t.nama + (info.slot ? ' ' + jam(info.slot) : '') + ' · ' + w.tgl + ' ' + w.jam + ' WIB\n' + foto.length + ' foto · ' + (info.masalah ? info.masalah + ' temuan' : 'tanpa temuan') + (st.catatan ? '\n' + st.catatan : '') + '\nCek laporan: ' + BA().urlCek(st.kode);
    el.innerHTML = '<div class="kartu"><div class="antara"><b>Laporan ' + esc(st.kode) + '</b>' +
      (hasil.ok ? '<span class="lencana hijau">Terkirim</span>' : '<span class="lencana kuning">Menunggu internet</span>') + '</div>' +
      '<p class="kecil">' + (info.slot ? 'Jadwal ' + esc(jam(info.slot)) + ' · ' : '') + (kt ? '<span class="lencana ' + kt[0] + '">' + kt[1] + '</span> ' : '') + (info.masalah ? '<span class="lencana merah">' + info.masalah + ' temuan</span>' : '<span class="lencana hijau">Tanpa temuan</span>') + '</p>' +
      '<img class="bk-pratinjau" alt="Laporan" src="' + BA().gambarMini(cv, 900) + '">' +
      '<div class="baris"><button class="btn utama" id="ph_bagi">Bagikan laporan (1 gambar)</button><button class="btn" id="ph_semua">Laporan + ' + foto.length + ' foto</button></div>' +
      '<div class="baris"><button class="btn" id="ph_pdf">PDF</button><button class="btn" id="ph_teks">Kirim link saja</button><button class="btn" id="ph_simpan">Simpan ke HP</button></div>' +
      '<p class="kecil mute">Foto tidak diunggah ke portal. Bagikan ke grup sekarang; siapa pun bisa mengecek keasliannya lewat kode atau QR.</p>' +
      '<div class="baris"><a class="btn" href="#/periksa">Selesai</a><button class="btn" id="ph_lagi">Isi lagi</button></div></div>';
    var berkasLap = new File([blob], namaL + '.jpg', { type: 'image/jpeg' });
    $('#ph_bagi').onclick = function () { BA().bagikan(blob, namaL + '.jpg', teks); };
    $('#ph_semua').onclick = function () { BA().bagikanBanyak([{ nama: berkasLap.name, blob: blob }].concat(foto.map(function (f) { return { nama: f.nama, blob: f.blob }; })), teks); };
    $('#ph_teks').onclick = function () { if (navigator.share) navigator.share({ text: teks }).catch(function () {}); else { (navigator.clipboard ? navigator.clipboard.writeText(teks) : Promise.reject()).then(function () { P.toast('Teks laporan disalin.'); }, function () {}); } };
    $('#ph_simpan').onclick = function () { [{ nama: berkasLap.name, blob: blob }].concat(foto.map(function (f) { return { nama: f.nama, blob: f.blob }; })).forEach(function (b, i) { setTimeout(function () { A.unduhBlob(b.nama, b.blob); }, i * 400); }); };
    $('#ph_pdf').onclick = function () {
      var b = this; b.disabled = true;
      buatPdf(cv, foto).then(function (pdf) { b.disabled = false; BA().bagikan(pdf, namaL + '.pdf', teks); }, function (e) { b.disabled = false; P.toast(e.message, true); });
    };
    $('#ph_lagi').onclick = function () { delete isiAktif[t.id]; vIsi($('main'), t.id); };
    window.scrollTo(0, 0);
  }
  function buatPdf(cv, foto) {
    var bahan = [cv];
    return Promise.all(foto.map(function (f) { return BA().muatGambarUrl(URL.createObjectURL(f.blob)); })).then(function (ims) {
      ims.forEach(function (im) { if (im) { var c = document.createElement('canvas'), k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight)); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); bahan.push(c); } });
      return Promise.all(bahan.map(function (c) { return BA().keBlob(c, 'image/jpeg', 0.88).then(function (b) { return b.arrayBuffer().then(function (ab) { return { data: new Uint8Array(ab), wpx: c.width, hpx: c.height, wmm: 210, hmm: 210 * c.height / c.width }; }); }); }));
    }).then(function (hs) { return P.kartuAlat.pdfDari(hs); });
  }
  /** Laporan 1 gambar: kepala (merek, judul, petugas, waktu, jadwal, lokasi), tiap langkah + foto kecil, kaki (kode, QR, ringkasan). */
  function gambarLaporan(t, s, st, w, info) {
    var H_ = BA().huruf, fotoSemua = [];
    t.langkah.forEach(function (l) { if (l.jenis === 'FOTO') st.isi[l.id].foto.forEach(function (f) { fotoSemua.push(f); }); });
    return Promise.all([BA().muatGambarUrl(s.logo), BA().qrKanvas(BA().urlCek(st.kode)), document.fonts ? document.fonts.ready : null].concat(fotoSemua.map(function (f) { return BA().muatGambarUrl(f.kanvas); }))).then(function (a) {
      var logo = a[0], qr = a[1], ims = a.slice(3), ke = 0, W = 1080, pad = 40, kol = fotoSemua.length <= 4 ? 2 : 3, gap = 12, sel = (W - pad * 2 - 64 - gap * (kol - 1)) / kol, selH = sel * 0.75;
      // tinggi sel mengikuti bentuk foto terbanyak (potret/lanskap) supaya tanda di bawah foto tetap terbaca
      var potret = ims.filter(function (im) { return im && im.naturalHeight > im.naturalWidth; }).length; if (potret > ims.length / 2) selH = sel * 4 / 3;
      var L = BA().lokasi(), alamat = L.alamat || L.wilayah || '';
      var uk = document.createElement('canvas').getContext('2d');
      // hitung tinggi
      var baris = t.langkah.map(function (l) {
        var x = st.isi[l.id], teks = l.jenis === 'FOTO' ? '' : l.jenis === 'YATIDAK' ? (x.nilai === 'YA' ? (l.ya || 'Ya') : x.nilai === 'TIDAK' ? (l.tidak || 'Tidak') : '—') : l.jenis === 'ANGKA' ? (x.nilai !== '' ? x.nilai + (l.satuan ? ' ' + l.satuan : '') : '—') : (x.nilai || '—');
        H_(uk, 500, 28); var bt = teks ? BA().bungkus(uk, teks, W - pad * 2 - 80, 6) : [];
        var nf = l.jenis === 'FOTO' ? x.foto.length : 0, hf = nf ? Math.ceil(nf / kol) * (selH + gap) : 0;
        return { l: l, x: x, bt: bt, nf: nf, h: 60 + bt.length * 38 + hf + 18, masalah: masalahLangkah(l, x) };
      });
      var H_kep = 250 + (alamat ? 40 : 0), H_kaki = 230, H = H_kep + baris.reduce(function (s2, b) { return s2 + b.h; }, 0) + H_kaki + 20;
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d');
      c.fillStyle = '#f3f5f9'; c.fillRect(0, 0, W, H);
      // kepala
      c.fillStyle = '#0f2a5c'; c.fillRect(0, 0, W, H_kep); c.fillStyle = '#f4b938'; c.fillRect(0, H_kep - 8, W, 8);
      var x0 = pad; if (logo) { var lh = 56, lw = lh * (logo.naturalWidth / logo.naturalHeight || 1); c.drawImage(logo, pad, 34, lw, lh); x0 = pad + lw + 16; }
      c.fillStyle = 'rgba(255,255,255,.85)'; H_(c, 700, 26); c.fillText((s.merk || '') + ' · SIPERIKSA', x0, 72);
      c.fillStyle = '#fff'; H_(c, 800, 50); c.fillText(t.nama, pad, 150);
      H_(c, 600, 28); c.fillStyle = 'rgba(255,255,255,.9)';
      c.fillText((s.saya.panggilan || s.saya.nama || '-') + (s.saya.divisi ? ' · ' + s.saya.divisi : '') + ' · ' + w.hari + ', ' + w.tgl + ' ' + w.jam + ' WIB' + (w.sumber === 'HP' ? ' (jam HP)' : ''), pad, 196);
      var kt = KETEPATAN[info.ketepatan], lab = (info.slot ? 'Jadwal ' + jam(info.slot) + (kt ? ' · ' + kt[1] : '') : kt ? kt[1] : '') + (info.masalah ? '   ' + info.masalah + ' temuan' : '   Tanpa temuan');
      H_(c, 800, 26); c.fillStyle = info.masalah ? '#fecaca' : '#bbf7d0'; c.fillText(lab.trim(), pad, 234);
      if (alamat) { H_(c, 500, 24); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText(BA().bungkus(c, alamat, W - pad * 2, 1)[0] || '', pad, 272); }
      // langkah
      var y = H_kep + 10;
      baris.forEach(function (b, i) {
        c.fillStyle = '#fff'; BA().bulat(c, pad - 14, y, W - pad * 2 + 28, b.h - 8, 18); c.fill();
        c.fillStyle = b.masalah ? '#fee2e2' : (selesaiLangkah(b.l, b.x) ? '#dcfce7' : '#e5e7eb'); c.beginPath(); c.arc(pad + 22, y + 34, 22, 0, Math.PI * 2); c.fill();
        c.fillStyle = b.masalah ? '#991b1b' : (selesaiLangkah(b.l, b.x) ? '#166534' : '#6b7280'); H_(c, 800, 24); c.textAlign = 'center'; c.fillText(b.masalah ? '!' : selesaiLangkah(b.l, b.x) ? '✓' : String(i + 1), pad + 22, y + 43); c.textAlign = 'left';
        c.fillStyle = '#111827'; H_(c, 800, 30); c.fillText(b.l.judul, pad + 64, y + 44);
        if (b.nf) { H_(c, 600, 22); c.fillStyle = '#6b7280'; c.textAlign = 'right'; c.fillText(b.nf + ' foto', W - pad, y + 42); c.textAlign = 'left'; }
        var yy = y + 60;
        H_(c, 500, 28); c.fillStyle = b.masalah ? '#b91c1c' : '#374151'; b.bt.forEach(function (ln) { yy += 36; c.fillText(ln, pad + 64, yy - 8); });
        for (var k = 0; k < b.nf; k++) {
          var im = ims[ke++]; if (!im) continue;
          var cx = pad + 64 + (k % kol) * (sel + gap), cy = yy + Math.floor(k / kol) * (selH + gap);
          var kk = Math.min(sel / im.naturalWidth, selH / im.naturalHeight), dw = im.naturalWidth * kk, dh = im.naturalHeight * kk;
          c.fillStyle = '#e5e7eb'; BA().bulat(c, cx, cy, sel, selH, 12); c.fill();
          c.save(); BA().bulat(c, cx, cy, sel, selH, 12); c.clip(); c.drawImage(im, cx + (sel - dw) / 2, cy + (selH - dh) / 2, dw, dh); c.restore();
        }
        y += b.h;
      });
      // kaki
      var yk = H - H_kaki; c.fillStyle = '#fff'; c.fillRect(0, yk, W, H_kaki); c.fillStyle = '#e5e7eb'; c.fillRect(0, yk, W, 2);
      c.imageSmoothingEnabled = false; c.drawImage(qr, W - pad - 170, yk + 30, 170, 170); c.imageSmoothingEnabled = true;
      c.fillStyle = '#111827'; H_(c, 800, 34); c.fillText('Kode laporan ' + st.kode, pad, yk + 76);
      H_(c, 500, 24); c.fillStyle = '#4b5563';
      c.fillText(fotoSemua.length + ' foto · ' + t.langkah.length + ' langkah · foto asli ada di HP pengirim', pad, yk + 116);
      c.fillText('Cek keaslian: ' + BA().urlCek(st.kode).replace(/^https?:\/\//, ''), pad, yk + 152);
      if (st.catatan) { H_(c, 600, 24); c.fillStyle = '#111827'; c.fillText('Catatan: ' + (BA().bungkus(c, st.catatan, W - pad * 2 - 200, 1)[0] || ''), pad, yk + 190); }
      var k2 = Math.min(1, Math.sqrt(16000000 / (W * H)));
      if (k2 < 1) return BA().perkecil(cv, Math.round(W * k2), Math.round(H * k2));
      return cv;
    });
  }

  // ================= RIWAYAT & DETAIL =================
  function kRiwayat(w, r) {
    var semua = false;
    function muat() {
      w.innerHTML = (r.admin ? '<label class="cek"><input type="checkbox" id="pr_semua"' + (semua ? ' checked' : '') + '> Tampilkan laporan semua orang</label>' : '') + '<div class="kerangka"></div>';
      if ($('#pr_semua')) $('#pr_semua').onchange = function () { semua = this.checked; muat(); };
      P.api('periksa', { aksi: 'riwayat', semua: semua ? 1 : 0 }).then(function (h) {
        var k = w.querySelector('.kerangka'); if (!k) return;
        k.outerHTML = h.daftar.length ? '<div class="daftar">' + h.daftar.map(barisLaporan).join('') + '</div>' : P.kosong('Belum ada laporan', 'Laporan yang Anda kirim muncul di sini.');
      }, function (e) { P.gagalMuat(w, e, muat); });
    }
    muat();
  }
  function barisLaporan(x) {
    var kt = KETEPATAN[x.ketepatan] || ['', ''];
    return '<a class="item" href="#/periksa/laporan/' + esc(x.kode) + '"><span class="t"><b>' + esc(x.nama_templat) + (x.slot ? ' · ' + esc(jam(x.slot)) : '') + '</b><span>' + esc(P.tglIndo(x.tanggal) + ' ' + jam(x.waktu) + ' · ' + x.nama + ' · ' + x.jumlah_foto + ' foto · ' + x.kode) + '</span></span>' +
      (x.status === 'DICABUT' ? '<span class="lencana merah">Dibatalkan</span>' : x.masalah ? '<span class="lencana merah">' + x.masalah + ' temuan</span>' : '<span class="lencana ' + kt[0] + '">' + esc(kt[1]) + '</span>') + '</a>';
  }
  function vLaporan(main, kode) {
    main.innerHTML = '<div class="kerangka"></div>';
    P.api('periksa', { aksi: 'detail', kode: kode }).then(function (x) {
      var kt = KETEPATAN[x.ketepatan] || ['', ''], url = BA().urlCek(x.kode);
      main.innerHTML = '<div class="kepala-hal"><div><a class="tautan kecil" href="#/periksa/riwayat">‹ Riwayat</a><h2 style="margin:4px 0 0">' + esc(x.nama_templat) + '</h2><p class="mute kecil">' + esc(x.nama + (x.divisi ? ' · ' + x.divisi : '') + ' · ' + P.tglIndo(x.tanggal) + ' ' + jam(x.waktu) + ' WIB' + (x.waktu_sumber === 'HP' ? ' (jam HP)' : '') + ' · kode ' + x.kode) + '</p></div></div>' +
        (x.status === 'DICABUT' ? '<div class="pesan galat">Laporan dibatalkan: ' + esc(x.alasan_cabut) + '</div>' : '') +
        '<div class="kartu"><p>' + (x.slot ? 'Jadwal <b>' + esc(jam(x.slot)) + '</b> · ' : '') + '<span class="lencana ' + kt[0] + '">' + esc(kt[1]) + '</span> ' + (x.masalah ? '<span class="lencana merah">' + x.masalah + ' temuan</span>' : '<span class="lencana hijau">Tanpa temuan</span>') + '</p>' +
        (x.alamat ? '<p class="kecil mute">' + esc(x.alamat) + '</p>' : '') +
        x.isian.map(function (i, n) {
          var v = i.jenis === 'FOTO' ? (i.foto || 0) + ' foto (ada di HP pengirim / grup)' : i.jenis === 'YATIDAK' ? (i.nilai === 'YA' ? 'Ya' : i.nilai === 'TIDAK' ? 'Tidak' : '—') : (i.nilai || '—');
          return '<div class="pr-langkah' + (i.masalah ? ' masalah' : ' ok') + '"><span class="pr-no">' + (i.masalah ? '!' : (n + 1)) + '</span><div class="pr-isi"><b>' + esc(i.judul) + '</b><div>' + esc(v) + '</div></div></div>';
        }).join('') + (x.catatan ? '<p><b>Catatan:</b> ' + esc(x.catatan) + '</p>' : '') + '</div>' +
        '<div class="baris"><a class="btn" href="#/bukti/' + esc(x.kode) + '">Cek keaslian</a><button class="btn" id="lp_bagi">Bagikan link</button>' + (x.status !== 'DICABUT' ? '<button class="btn" id="lp_cabut">Batalkan</button>' : '') + '</div>';
      $('#lp_bagi').onclick = function () { var tk = x.nama_templat + ' · ' + x.kode + '\n' + url; if (navigator.share) navigator.share({ text: tk }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(tk).then(function () { P.toast('Link disalin.'); }); };
      if ($('#lp_cabut')) $('#lp_cabut').onclick = function () {
        P.lembar({ judul: 'Batalkan laporan ' + x.kode, isi: '<label class="f"><span>Alasan</span><input id="lc_a" maxlength="200" placeholder="mis. salah templat"></label>', tombol: [{ label: 'Batal', klik: function (l) { l.tutup(); } }, { label: 'Batalkan laporan', kelas: 'bahaya', klik: function (l) {
          P.api('periksa', { aksi: 'cabut', kode: x.kode, alasan: $('#lc_a', l.root).value }).then(function () { l.tutup(); P.toast('Dibatalkan.'); vLaporan(main, kode); }, P.galat);
        } }] });
      };
    }, function (e) { P.gagalMuat(main, e, function () { vLaporan(main, kode); }); });
  }

  // ================= REKAP (Admin) =================
  function kRekap(w) {
    var tgl = kRekap.t || A.tglLokal();
    w.innerHTML = '<div class="baris">' + A.pilihTanggal('pr_tgl', tgl) + '</div><div id="pr_rk"><div class="kerangka"></div></div>';
    $('#pr_tgl').onchange = function () { kRekap.t = this.value; kRekap(w); };
    P.api('periksa', { aksi: 'rekap', tanggal: tgl }).then(function (r) {
      $('#pr_rk').innerHTML = r.templat.length ? r.templat.map(function (t) {
        var rk = t.ringkas, luar = t.laporan.filter(function (x) { return !x.slot; });
        return '<div class="kartu"><div class="antara"><b>' + esc(t.nama) + '</b>' + (rk.jadwal ? '<span class="kecil">' + rk.selesai + '/' + rk.jadwal + ' tepat · ' + rk.terlambat + ' terlambat · <b style="color:#b91c1c">' + rk.terlewat + ' terlewat</b></span>' : '<span class="kecil mute">' + t.laporan.length + ' laporan</span>') + '</div>' +
          (t.slot.length ? '<div class="pr-slot">' + t.slot.map(chipSlot).join('') + '</div>' +
            '<table class="tabel pr-rekap" style="margin-top:10px"><thead><tr><th>Jam</th><th>Status</th><th>Petugas</th><th>Temuan</th></tr></thead><tbody>' + t.slot.map(function (s) {
              return '<tr><td>' + esc(s.jam) + '</td><td>' + esc({ SELESAI: 'Tepat', TERLAMBAT: 'Terlambat', SEKARANG: 'Sedang berjalan', TERLEWAT: 'Terlewat', NANTI: 'Belum waktunya', SEBELUM: 'Sebelum daftar dibuat' }[s.status]) + '</td><td>' + (s.kode ? '<a href="#/periksa/laporan/' + esc(s.kode) + '">' + esc(s.nama + ' ' + s.waktu) + '</a>' : '—') + '</td><td>' + (s.masalah ? '<b style="color:#b91c1c">' + s.masalah + '</b>' : s.kode ? '0' : '') + '</td></tr>';
            }).join('') + '</tbody></table>' : '') +
          (luar.length || !t.slot.length ? '<div class="daftar" style="margin-top:8px">' + (t.slot.length ? luar : t.laporan).map(barisLaporan).join('') + '</div>' : '') + '</div>';
      }).join('') : P.kosong('Belum ada templat aktif', '');
    }, function (e) { P.gagalMuat($('#pr_rk'), e, function () { kRekap(w); }); });
  }

  // ================= TEMPLAT (Admin) =================
  function kTemplat(w, r) {
    w.innerHTML = '<div class="baris"><a class="btn utama" href="#/periksa/templat/baru">+ Daftar periksa baru</a>' + (r.templat.length ? '' : '<button class="btn" id="pr_contoh2">Pakai 5 contoh</button>') + '</div>' +
      '<div class="daftar" style="margin-top:10px">' + r.templat.map(function (t) {
        return '<a class="item" href="#/periksa/templat/' + esc(t.id) + '"><span class="pr-ikon">' + P.ikon(t.ikon || 'periksa') + '</span><span class="t"><b>' + esc(t.nama) + '</b><span>' + t.langkah.length + ' langkah' +
          (t.jadwal ? ' · ' + t.jadwal.split(',').length + ' jadwal/hari' : '') + (t.peran ? ' · ' + esc(t.peran) : ' · semua pengguna') + '</span></span>' + (t.status === 'NONAKTIF' ? '<span class="lencana">Nonaktif</span>' : '<span class="lencana hijau">Aktif</span>') + '</a>';
      }).join('') + '</div>';
    if ($('#pr_contoh2')) $('#pr_contoh2').onclick = pakaiContoh;
  }
  var CONTOH_NAMA = ['Patroli keamanan', 'Sebelum & sesudah', 'Cek area kerja', 'Penerimaan barang', 'Servis peralatan'];
  function vEditor(main, id) {
    main.innerHTML = '<div class="kerangka"></div>';
    muatDaftar().then(function (r) {
      if (!r.admin) { location.hash = '#/periksa'; return; }
      if (id === 'baru') {   // pilih titik awal seperti "Mulai dengan templat"
        main.innerHTML = '<div class="kepala-hal"><div><a class="tautan kecil" href="#/periksa/templat">‹ Templat</a><h2 style="margin:4px 0 0">Mulai dengan templat</h2></div></div><div class="daftar">' +
          CONTOH_NAMA.map(function (n) { return '<button class="item" data-contoh="' + esc(n) + '"><span class="t"><b>' + esc(n) + '</b><span>Contoh siap pakai, bisa diubah</span></span></button>'; }).join('') +
          '<button class="item" id="pe_kosong"><span class="t"><b style="color:var(--utama,#1e40af)">+ Buat dari awal</b></span></button></div>';
        $$('[data-contoh]', main).forEach(function (b) { b.onclick = function () { P.api('periksa', { aksi: 'contoh', nama: b.dataset.contoh }).then(function (h) { data = null; location.hash = '#/periksa/templat/' + h.dibuat[0].id; }, P.galat); }; });
        $('#pe_kosong').onclick = function () { editor(main, r, { nama: '', ikon: 'periksa', keterangan: '', langkah: [], peran: '', jadwal: '', hari: '', toleransi_menit: '', pengingat: 'YA', status: 'AKTIF' }); };
        return;
      }
      var t = r.templat.filter(function (x) { return x.id === id; })[0];
      if (!t) { main.innerHTML = P.kosong('Templat tidak ditemukan', '', '<a class="btn" href="#/periksa/templat">Kembali</a>'); return; }
      editor(main, r, JSON.parse(JSON.stringify(t)));
    }, function (e) { P.gagalMuat(main, e, function () { vEditor(main, id); }); });
  }
  function editor(main, r, t) {
    var jadwal = String(t.jadwal || '').split(',').filter(Boolean), hari = String(t.hari || '').split(',').filter(Boolean), peran = String(t.peran || '').split(',').filter(Boolean);
    function gambar() {
      main.innerHTML = '<div class="kepala-hal"><div><a class="tautan kecil" href="#/periksa/templat">‹ Templat</a><h2 style="margin:4px 0 0">Editor daftar periksa</h2></div></div>' +
        '<div class="kartu"><label class="f"><span>Nama daftar periksa</span><input id="pe_nama" maxlength="80" value="' + esc(t.nama) + '" placeholder="mis. Patroli keamanan"></label>' +
        '<label class="f"><span>Keterangan</span><input id="pe_ket" maxlength="500" value="' + esc(t.keterangan) + '"></label>' +
        '<label class="f"><span>Ikon</span><select id="pe_ikon">' + IKON_T.map(function (k) { return '<option value="' + k[0] + '"' + (t.ikon === k[0] ? ' selected' : '') + '>' + k[1] + '</option>'; }).join('') + '</select></label></div>' +
        '<h3>Langkah (' + t.langkah.length + ')</h3><div class="kartu" id="pe_langkah">' + t.langkah.map(function (l, i) {
          return '<div class="pr-edit"><span class="pr-ikon">' + P.ikon(JENIS[l.jenis][1]) + '</span><div class="pr-isi"><b>' + esc(l.judul) + (l.wajib ? '<span class="wajib"></span>' : '') + '</b><small>' + esc(JENIS[l.jenis][0] + (l.jenis === 'FOTO' ? ' · ' + (l.min || 1) + '–' + (l.maks || 6) + ' foto' : l.jenis === 'PILIH' ? ' · ' + (l.opsi || []).join(', ') : l.satuan ? ' · ' + l.satuan : '')) + '</small></div>' +
            '<button class="tombol-ikon" data-menu="' + i + '" aria-label="Pilihan langkah ' + esc(l.judul) + '">⋯</button></div>';
        }).join('') + '<button class="btn" id="pe_tambah" style="margin-top:10px">+ Tambahkan langkah</button></div>' +
        '<h3>Siapa yang mengisi</h3><div class="kartu"><p class="kecil mute" style="margin-top:0">Kosongkan semua = semua akun yang boleh memakai SIFOTO.</p><div class="chip-daftar">' +
          (r.peran || []).map(function (p) { return '<label class="cek" style="margin-right:10px"><input type="checkbox" data-peran="' + esc(p.kode) + '"' + (peran.indexOf(p.kode) >= 0 ? ' checked' : '') + '> ' + esc(p.nama) + '</label>'; }).join('') + '</div></div>' +
        '<h3>Jadwal (opsional)</h3><div class="kartu"><p class="kecil mute" style="margin-top:0">Untuk patroli/cek rutin. Pengisi diingatkan saat jam tiba; Admin diberi tahu bila terlewat.</p>' +
          '<div class="pr-slot" id="pe_jam">' + jadwal.map(function (j, i) { return '<span class="pr-chip">' + esc(j) + ' <button class="tautan" data-hj="' + i + '" aria-label="Hapus jam">✕</button></span>'; }).join('') + (jadwal.length ? '' : '<span class="kecil mute">Belum ada jadwal — bisa diisi kapan saja.</span>') + '</div>' +
          '<div class="baris" style="margin-top:8px;align-items:flex-end"><label class="f mini"><span>Tambah jam</span><input type="time" id="pe_j1"></label><button class="btn" id="pe_jt">Tambah</button></div>' +
          '<div class="baris" style="align-items:flex-end"><label class="f mini"><span>Setiap</span><select id="pe_tiap">' + [1, 2, 3, 4, 6, 8, 12].map(function (n) { return '<option value="' + n + '"' + (n === 2 ? ' selected' : '') + '>' + n + ' jam</option>'; }).join('') + '</select></label>' +
          '<label class="f mini"><span>Mulai</span><input type="time" id="pe_dari" value="06:00"></label><label class="f mini"><span>Sampai</span><input type="time" id="pe_sampai" value="22:00"></label><button class="btn" id="pe_isi">Isi jadwal</button></div>' +
          '<div class="chip-daftar" style="margin-top:8px"><span class="kecil mute" style="margin-right:6px">Hari:</span>' + HARI.map(function (h) { return '<label class="cek" style="margin-right:8px"><input type="checkbox" data-hari="' + h[0] + '"' + (hari.indexOf(h[0]) >= 0 ? ' checked' : '') + '> ' + h[1] + '</label>'; }).join('') + '<span class="kecil mute">(kosong = setiap hari)</span></div>' +
          '<div class="kolom2"><label class="f"><span>Toleransi (menit)</span><input id="pe_tol" inputmode="numeric" value="' + esc(t.toleransi_menit || '') + '" placeholder="bawaan 30"></label>' +
          '<label class="f"><span>Pengingat ke pengisi</span><select id="pe_ing"><option value="YA">Ya</option><option value="TIDAK"' + (t.pengingat === 'TIDAK' ? ' selected' : '') + '>Tidak</option></select></label></div></div>' +
        '<div class="kartu"><label class="f"><span>Status</span><select id="pe_st"><option value="AKTIF">Aktif</option><option value="NONAKTIF"' + (t.status === 'NONAKTIF' ? ' selected' : '') + '>Nonaktif</option></select></label></div>' +
        '<div class="pr-bilah baris"><button class="btn utama besar" id="pe_simpan" style="flex:1">Terbitkan</button>' + (t.id ? '<button class="btn" id="pe_hapus">Hapus</button>' : '') + '</div>';
      var baca = function () { t.nama = $('#pe_nama').value; t.keterangan = $('#pe_ket').value; t.ikon = $('#pe_ikon').value; t.toleransi_menit = $('#pe_tol').value; t.pengingat = $('#pe_ing').value; t.status = $('#pe_st').value;
        peran = $$('[data-peran]', main).filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.peran; }); hari = $$('[data-hari]', main).filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.hari; }); };
      $$('[data-menu]', main).forEach(function (b) {
        b.onclick = function () {
          baca(); var i = Number(b.dataset.menu), n = t.langkah.length;
          var mn = P.lembar({ judul: t.langkah[i].judul, isi: '<div class="daftar">' + [['ubah', 'Ubah langkah'], i > 0 ? ['naik', 'Pindah ke atas'] : null, i < n - 1 ? ['turun', 'Pindah ke bawah'] : null, ['salin', 'Gandakan'], ['hapus', 'Hapus langkah']].filter(Boolean)
            .map(function (o) { return '<button class="item" data-o="' + o[0] + '"><span class="t"><b' + (o[0] === 'hapus' ? ' style="color:#b91c1c"' : '') + '>' + o[1] + '</b></span></button>'; }).join('') + '</div>' });
          $$('[data-o]', mn.root).forEach(function (x) {
            x.onclick = function () {
              var o = x.dataset.o; mn.tutup();
              if (o === 'ubah') return lembarLangkah(t.langkah[i], function (l) { t.langkah[i] = l; gambar(); });
              if (o === 'naik') t.langkah.splice(i - 1, 0, t.langkah.splice(i, 1)[0]);
              if (o === 'turun') t.langkah.splice(i + 1, 0, t.langkah.splice(i, 1)[0]);
              if (o === 'salin') { var c = JSON.parse(JSON.stringify(t.langkah[i])); delete c.id; c.judul = c.judul + ' (2)'; t.langkah.splice(i + 1, 0, c); }
              if (o === 'hapus') t.langkah.splice(i, 1);
              gambar();
            };
          });
        };
      });
      $('#pe_tambah').onclick = function () { baca(); lembarLangkah(null, function (l) { t.langkah.push(l); gambar(); }); };
      $$('[data-hj]', main).forEach(function (b) { b.onclick = function () { baca(); jadwal.splice(Number(b.dataset.hj), 1); gambar(); }; });
      $('#pe_jt').onclick = function () { baca(); var v = $('#pe_j1').value; if (v && jadwal.indexOf(v) < 0) { jadwal.push(v); jadwal.sort(); } gambar(); };
      $('#pe_isi').onclick = function () {
        baca(); var n = Number($('#pe_tiap').value), a = $('#pe_dari').value.split(':').map(Number), b2 = $('#pe_sampai').value.split(':').map(Number), m = a[0] * 60 + a[1], akhir = b2[0] * 60 + b2[1];
        if (akhir <= m) akhir += 1440; jadwal = [];
        for (; m <= akhir && jadwal.length < 48; m += n * 60) { var mm = m % 1440; jadwal.push(('0' + Math.floor(mm / 60)).slice(-2) + ':' + ('0' + (mm % 60)).slice(-2)); }
        jadwal = jadwal.filter(function (x, i, z) { return z.indexOf(x) === i; }).sort(); gambar();
      };
      $('#pe_simpan').onclick = function () {
        baca(); var bt = this; bt.disabled = true;
        P.api('periksa', { aksi: 'templatSimpan', templat: { id: t.id, nama: t.nama, ikon: t.ikon, keterangan: t.keterangan, langkah: t.langkah, peran: peran.join(','), jadwal: jadwal.join(','), hari: hari.join(','), toleransi_menit: t.toleransi_menit, pengingat: t.pengingat, status: t.status, urutan: t.urutan } })
          .then(function () { data = null; P.toast('Daftar periksa diterbitkan.'); location.hash = '#/periksa/templat'; }, function (e) { bt.disabled = false; P.galat(e); });
      };
      if ($('#pe_hapus')) $('#pe_hapus').onclick = function () {
        P.konfirmasi('Hapus daftar periksa?', 'Laporan yang sudah terkirim tetap tersimpan.', 'Hapus', true).then(function (ya) { if (ya) P.api('periksa', { aksi: 'templatHapus', id: t.id }).then(function () { data = null; location.hash = '#/periksa/templat'; }, P.galat); });
      };
    }
    gambar();
  }
  function lembarLangkah(l0, simpan) {
    var l = l0 ? JSON.parse(JSON.stringify(l0)) : { judul: '', jenis: 'FOTO', wajib: true };
    var lb = P.lembar({ judul: l0 ? 'Ubah langkah' : 'Tambahkan langkah', isi: '', tombol: [{ label: 'Batal', klik: function (x) { x.tutup(); } }, { label: 'Simpan', kelas: 'utama', klik: function (x) {
      baca(); if (!l.judul.trim()) return P.toast('Isi nama langkah.', true);
      if (l.jenis === 'PILIH' && (l.opsi || []).length < 2) return P.toast('Isi minimal 2 pilihan, dipisah koma.', true);
      x.tutup(); simpan(l);
    } }] });
    function baca() {
      var v = function (id) { var e = $('#' + id, lb.root); return e ? e.value : ''; };
      l.judul = v('pl_judul'); l.wajib = !!($('#pl_wajib', lb.root) || {}).checked; l.petunjuk = v('pl_pet');
      if (l.jenis === 'FOTO') { l.min = Number(v('pl_min')) || 1; l.maks = Number(v('pl_maks')) || 6; }
      if (l.jenis === 'ANGKA') { l.satuan = v('pl_sat'); l.batasMin = v('pl_bmin') === '' ? null : Number(v('pl_bmin')); l.batasMaks = v('pl_bmaks') === '' ? null : Number(v('pl_bmaks')); }
      if (l.jenis === 'YATIDAK') { l.ya = v('pl_ya') || 'Ya'; l.tidak = v('pl_tidak') || 'Tidak'; l.masalahBila = v('pl_mb') || 'TIDAK'; }
      if (l.jenis === 'PILIH') l.opsi = v('pl_opsi').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    }
    function gambar() {
      lb.bd.innerHTML = '<div class="pr-jenis">' + Object.keys(JENIS).map(function (k) { return '<button class="' + (l.jenis === k ? 'nyala' : '') + '" data-j="' + k + '">' + P.ikon(JENIS[k][1]) + '<br>' + JENIS[k][0] + '</button>'; }).join('') + '</div>' +
        '<label class="f"><span>Nama langkah</span><input id="pl_judul" maxlength="80" value="' + esc(l.judul) + '" placeholder="mis. Area 1, Sebelum, Suhu chiller"></label>' +
        '<label class="cek"><input type="checkbox" id="pl_wajib"' + (l.wajib ? ' checked' : '') + '> Wajib diisi</label>' +
        (l.jenis === 'FOTO' ? '<div class="kolom2"><label class="f"><span>Minimal foto</span><input id="pl_min" inputmode="numeric" value="' + (l.min || 1) + '"></label><label class="f"><span>Maksimal foto</span><input id="pl_maks" inputmode="numeric" value="' + (l.maks || 6) + '"></label></div>' : '') +
        (l.jenis === 'ANGKA' ? '<div class="kolom2"><label class="f"><span>Satuan</span><input id="pl_sat" maxlength="12" value="' + esc(l.satuan || '') + '" placeholder="°C, kg, pcs"></label><span></span>' +
          '<label class="f"><span>Batas bawah (opsional)</span><input id="pl_bmin" inputmode="decimal" value="' + (l.batasMin != null ? l.batasMin : '') + '"></label><label class="f"><span>Batas atas (opsional)</span><input id="pl_bmaks" inputmode="decimal" value="' + (l.batasMaks != null ? l.batasMaks : '') + '"></label></div><p class="kecil mute">Di luar batas dihitung temuan.</p>' : '') +
        (l.jenis === 'YATIDAK' ? '<div class="kolom2"><label class="f"><span>Tulisan tombol "Ya"</span><input id="pl_ya" maxlength="20" value="' + esc(l.ya || 'Ya') + '"></label><label class="f"><span>Tulisan tombol "Tidak"</span><input id="pl_tidak" maxlength="20" value="' + esc(l.tidak || 'Tidak') + '"></label></div>' +
          '<label class="f"><span>Dihitung temuan bila dijawab</span><select id="pl_mb"><option value="TIDAK">Tidak</option><option value="YA"' + (l.masalahBila === 'YA' ? ' selected' : '') + '>Ya</option></select></label>' : '') +
        (l.jenis === 'PILIH' ? '<label class="f"><span>Pilihan (pisahkan koma; pilihan pertama = normal)</span><input id="pl_opsi" value="' + esc((l.opsi || []).join(', ')) + '" placeholder="Baik, Sebagian rusak, Ditolak"></label>' : '') +
        '<label class="f"><span>Petunjuk (opsional)</span><input id="pl_pet" maxlength="160" value="' + esc(l.petunjuk || '') + '"></label>';
      $$('[data-j]', lb.root).forEach(function (b) { b.onclick = function () { baca(); l.jenis = b.dataset.j; gambar(); }; });
    }
    gambar();
  }

  // ---------------- rute ----------------
  P.RUTE.periksa = vPeriksa;
  window.addEventListener('online', function () { kirimAntre().then(function (n) { if (n) P.toast(n + ' laporan tertunda terkirim.'); }); });
  P.periksaAlat = { gambarLaporan: gambarLaporan, masalahLangkah: masalahLangkah };
})(window.Portal);
