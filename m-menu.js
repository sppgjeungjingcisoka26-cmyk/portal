/* Portal SPPG — Perencanaan Menu dan Gudang. */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  var KOMP = [['KARBO', 'Karbohidrat'], ['HEWANI', 'Lauk hewani'], ['NABATI', 'Lauk nabati'], ['SAYUR', 'Sayur'], ['BUAH', 'Buah'], ['PELENGKAP', 'Pelengkap']];
  var namaKomp = function (k) { var x = KOMP.filter(function (y) { return y[0] === k; })[0]; return x ? x[1] : k; };
  var STATUS_MENU = { DRAF: ['Draf', ''], DIAJUKAN: ['Diajukan', 'kuning'], DISETUJUI: ['Disetujui', 'hijau'], DITOLAK: ['Ditolak', 'merah'] };
  var MD = null; // cache menuData
  function menuData(segar) { if (MD && !segar) return Promise.resolve(MD); return P.api('menuData').then(function (d) { MD = d; return d; }); }
  function gizi(g) { return g ? A.angka(g.energi, 0) + ' kkal · P ' + A.angka(g.protein) + ' g' : '-'; }
  /** Kandungan gizi porsi kecil dan porsi besar berdampingan (energi, protein, lemak, karbohidrat, serat). */
  function tabelGizi(m) {
    if (!m || !m.kecil || !m.besar) return '';
    var Z = [['energi', 'Energi', 'kkal', 0], ['protein', 'Protein', 'g', 1], ['lemak', 'Lemak', 'g', 1], ['karbo', 'Karbohidrat', 'g', 1], ['serat', 'Serat', 'g', 1]];
    return '<table class="gizi-kb"><thead><tr><th>Kandungan gizi</th><th>Porsi kecil</th><th>Porsi besar</th></tr></thead><tbody>' + Z.map(function (z) {
      return '<tr><td>' + z[1] + '</td><td>' + A.angka(m.kecil[z[0]] || 0, z[3]) + ' ' + z[2] + '</td><td>' + A.angka(m.besar[z[0]] || 0, z[3]) + ' ' + z[2] + '</td></tr>';
    }).join('') + '</tbody></table>';
  }

  // ================= PERENCANAAN MENU =================
  function vMenu(main, sub) {
    var h = P.hak('MENU');
    if (h.cakupan === 'DIRI') return vMenuSaya(main);
    var tabs = [['kalender', 'Kalender'], ['siklus', 'Siklus'], ['kerja', 'Kartu kerja'], ['bank', 'Bank Menu'], ['paket', 'Paket'], ['bahan', 'Bahan'], ['belanja', 'Kebutuhan & belanja'], ['hariini', 'Hari ini'], ['aturan', 'Target & pola']];
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : 'kalender';
    main.innerHTML = P.tabHtml(tabs, sub, 'menu') + (P.bolehUbah('MENU') ? alurMenuHtml(sub) : '') + '<div id="wadah"></div>';
    P.pasangTab(main);
    var w = $('#wadah');
    var al = $('#alur_menu'); if (al) al.addEventListener('toggle', function () { try { localStorage.setItem('alurMenuTutup', al.open ? '' : '1'); } catch (e) { /* abaikan */ } });
    if (sub === 'siklus') return A.vSiklus(w);
    if (sub === 'kerja') return A.vKartuKerjaDaftar(w);
    ({ kalender: vKalender, bank: vBank, paket: vPaket, bahan: vBahan, belanja: vBelanja, hariini: vHariIni, aturan: vAturan })[sub](w);
  }

  /** 1.48: alur perencanaan menu dalam 6 langkah; langkah halaman ini disorot. */
  function alurMenuHtml(sub) {
    var L = [['bahan', 'Bahan', 'satuan beli, gizi per 100 g, harga'], ['bank', 'Bank menu', 'hidangan = bahan + gram porsi kecil/besar'], ['paket', 'Paket', '6 komponen jadi menu sehari'],
      ['kalender', 'Kalender', 'paket di tanggal → ajukan → disetujui'], ['belanja', 'Kebutuhan', 'gram × porsi + cadangan − stok; bisa diisi sendiri'], ['gudang', 'Gudang', 'pesan, terima, catat keluar']];
    var tutup = false; try { tutup = localStorage.getItem('alurMenuTutup') === '1'; } catch (e) { /* abaikan */ }
    return '<details class="kartu alur-menu" id="alur_menu"' + (tutup ? '' : ' open') + '><summary><b>Alur menu</b> <span class="kecil mute">6 langkah dari bahan sampai belanja</span></summary><div class="alur-langkah">' +
      L.map(function (x, i) { return '<a href="#/' + (x[0] === 'gudang' ? 'gudang' : 'menu/' + x[0]) + '" class="' + (x[0] === sub ? 'on' : '') + '"><i>' + (i + 1) + '</i><b>' + esc(x[1]) + '</b><span>' + esc(x[2]) + '</span></a>'; }).join('') + '</div></details>';
  }

  /** 1.48: pemeriksa data bahan & bank menu — gizi tidak wajar, kembar, hidangan tanpa bahan; gabungkan kembar. */
  function lembarPeriksa(jenis, segar) {
    P.api('bahanPeriksa', {}).then(function (r) {
      var isi = '';
      if (jenis === 'bahan') {
        isi += '<p class="kecil mute" style="margin-top:0">' + r.jumlah.bahan + ' bahan aktif. Gabungkan nama kembar: semua resep, harga, stok, dan pesanan pindah ke bahan yang dipilih; yang lain dinonaktifkan (tidak dihapus).</p>';
        isi += '<h3>Kemungkinan kembar (' + r.kembarBahan.length + ')</h3>' + (r.kembarBahan.length ? r.kembarBahan.map(function (g, i) { return grupGabung('b' + i, g, function (x) { return x.dipakai + ' resep'; }); }).join('') : '<p class="kecil mute">Tidak ada.</p>');
        isi += '<h3>Perlu diperiksa (' + r.masalah.length + ')</h3>' + (r.masalah.length ? A.tabel(['Bahan', 'Masalah', 'Dipakai'], r.masalah.map(function (m) { return [esc(m.nama), esc(m.ket), m.dipakai + ' resep']; })) : '<p class="kecil mute">Tidak ada.</p>');
      } else {
        isi += '<p class="kecil mute" style="margin-top:0">' + r.jumlah.hidangan + ' hidangan aktif. Menggabungkan memindah paket, kalender, dan kartu kerja ke hidangan yang dipilih; yang lain dinonaktifkan.</p>';
        isi += '<h3>Belum ada bahan (' + r.tanpaBahan.length + ')</h3>' + (r.tanpaBahan.length ? '<div class="baris" style="flex-wrap:wrap;gap:6px">' + r.tanpaBahan.map(function (h) { return '<button class="chip" data-edit="' + esc(h.id) + '">' + esc(h.nama) + '</button>'; }).join('') + '</div>' : '<p class="kecil mute">Semua hidangan sudah punya bahan.</p>');
        isi += '<h3>Kemungkinan kembar (' + r.kembarHidangan.length + ')</h3>' + (r.kembarHidangan.length ? r.kembarHidangan.map(function (g, i) { return grupGabung('h' + i, g, function (x) { return x.bahan + ' bahan'; }); }).join('') : '<p class="kecil mute">Tidak ada.</p>');
      }
      var l = P.lembar({ judul: jenis === 'bahan' ? 'Periksa data bahan' : 'Periksa bank menu', isi: isi, tombol: [{ label: 'Tutup', klik: function (y) { y.tutup(); segar(); } }] });
      $$('[data-gabung]', l.root).forEach(function (b) { b.onclick = function () {
        var grup = b.dataset.gabung, ke = ($('input[name="g_' + grup + '"]:checked', l.root) || {}).value;
        if (!ke) { P.toast('Pilih nama yang dipakai.', true); return; }
        var dari = $$('[data-anggota="' + grup + '"]', l.root).map(function (x) { return x.value; }).filter(function (v) { return v !== ke; });
        P.sibuk(b, true);
        dari.reduce(function (pr, id) { return pr.then(function () { return P.api(jenis === 'bahan' ? 'bahanGabung' : 'hidanganGabung', { dari: id, ke: ke }); }); }, Promise.resolve())
          .then(function () { b.closest('.grup-gabung').innerHTML = '<p class="kecil" style="color:#2e7d32">Digabung.</p>'; MD = null; }, function (e) { P.sibuk(b, false); P.galat(e); });
      }; });
      $$('[data-edit]', l.root).forEach(function (b) { b.onclick = function () { l.tutup(); menuData(true).then(function (md) { editHidangan(md, md.hidangan.filter(function (h) { return h.id === b.dataset.edit; })[0], function () { MD = null; segar(); }); }); }; });
    }, P.galat);
  }
  function grupGabung(kode, g, ket) {
    var utama = g.slice().sort(function (a, b) { return (b.dipakai || b.bahan || 0) - (a.dipakai || a.bahan || 0); })[0];
    return '<div class="kartu grup-gabung" style="margin:6px 0;padding:10px">' + g.map(function (x) {
      return '<label class="baris" style="gap:8px;padding:3px 0"><input type="radio" name="g_' + kode + '" value="' + esc(x.id) + '"' + (x === utama ? ' checked' : '') + '><input type="hidden" data-anggota="' + kode + '" value="' + esc(x.id) + '"> ' + esc(x.nama) + ' <span class="kecil mute">' + esc(ket(x)) + '</span></label>';
    }).join('') + '<button class="btn kecil" data-gabung="' + kode + '" style="margin-top:4px">Gabungkan ke yang dipilih</button></div>';
  }

  function vMenuSaya(main) {
    var t = A.tglLokal(), dari = A.senin(t);
    main.innerHTML = '<div class="kerangka"></div>';
    P.api('kalenderMenu', { dari: dari, sampai: A.geser(dari, 6) }).then(function (k) {
      main.innerHTML = A.kepalaHal('Menu minggu ini', 'Menu yang sudah disetujui.') + '<div class="grid">' + k.hari.filter(function (x) { return x.menu; }).map(function (x) {
        return '<div class="kartu' + (x.tanggal === t ? ' sorot' : '') + '"><b>' + A.namaHari(x.tanggal) + '</b> <span class="mute kecil">' + P.tglIndo(x.tanggal) + '</span>' +
          '<ul class="polos">' + Object.keys(x.menu.isi).map(function (kk) { return '<li>' + esc(x.menu.isi[kk].nama) + '</li>'; }).join('') + '</ul>' +
          (x.menu.besar && x.menu.besar.energi ? '<details class="gizi-lipat"' + (x.tanggal === t ? ' open' : '') + '><summary>Kandungan gizi · ±' + Math.round(x.menu.besar.energi) + ' kkal porsi besar</summary>' + tabelGizi(x.menu) + '</details>' : tabelGizi(x.menu)) + '</div>';
      }).join('') + '</div>' + (k.hari.some(function (x) { return x.menu; }) ? '' : P.kosong('Menu belum tersedia', 'Menu tampil setelah disetujui Kepala SPPG.'));
    }, function (e) { P.gagalMuat(main, e, function () { vMenuSaya(main); }); });
  }

  // ---------- kalender ----------
  var mingguMenu = null;
  function vKalender(w) {
    mingguMenu = mingguMenu || A.senin(A.geser(A.tglLokal(), 2));
    var dari = mingguMenu, sampai = A.geser(dari, 6);
    w.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
    Promise.all([P.api('kalenderMenu', { dari: dari, sampai: sampai }), menuData()]).then(function (x) {
      var k = x[0], md = x[1];
      var hari = k.hari.filter(function (h) { return h.buka || h.menu; });
      var adaDraf = k.hari.some(function (h) { return h.menu && (h.menu.status === 'DRAF' || h.menu.status === 'DITOLAK'); });
      var adaAjuan = k.hari.some(function (h) { return h.menu && h.menu.status === 'DIAJUKAN'; });
      var kosongBuka = k.hari.filter(function (h) { return h.buka && !h.menu; });
      w.innerHTML = '<div class="kepala-hal"><div class="baris" style="gap:6px"><button class="btn kecil" id="km_kiri" aria-label="Minggu sebelumnya">‹</button><b>' + P.tglIndo(dari) + ' – ' + P.tglIndo(sampai) + '</b><button class="btn kecil" id="km_kanan" aria-label="Minggu berikutnya">›</button></div>' +
        '<div class="baris">' + (k.bolehUbah && kosongBuka.length && md.paket.length ? '<button class="btn" id="km_auto">Isi otomatis (' + kosongBuka.length + ')</button>' : '') +
        (k.bolehUbah && adaDraf ? '<button class="btn utama" id="km_ajukan">Ajukan minggu ini</button>' : '') +
        (k.bolehTinjau && k.hari.some(function (h) { return h.menu && h.menu.status === 'DIAJUKAN' && !h.menu.ditinjau; }) ? '<button class="btn" id="km_tk">Kembalikan ke penyusun menu</button><button class="btn utama" id="km_tinjau">Tandai sudah ditinjau</button>' : '') +
        (k.bolehSetuju && adaAjuan ? '<button class="btn" id="km_tolak">Kembalikan</button><button class="btn utama" id="km_setuju">Setujui</button>' : '') + '</div></div>' +
        (k.perluTinjau && adaAjuan ? '<p class="kecil mute">Alur menu: penyusun menu mengajukan → Pengawas Gizi meninjau → Kepala SPPG menyetujui.</p>' : '') +
        (md.hidangan.length ? '' : '<div class="pesan info">Bank Menu masih kosong. Buka tab <b>Bank Menu</b> lalu ketuk <b>Impor data awal</b>.</div>') +
        '<div class="grid">' + (hari.length ? hari.map(function (h) { return kartuHari(h, k); }).join('') : P.kosong('Tidak ada hari operasional', 'Atur hari operasional di Jadwal.')) + '</div>';
      $('#km_kiri').onclick = function () { mingguMenu = A.geser(mingguMenu, -7); vKalender(w); };
      $('#km_kanan').onclick = function () { mingguMenu = A.geser(mingguMenu, 7); vKalender(w); };
      $$('[data-hari]', w).forEach(function (b) { b.onclick = function () { pilihMenuHari(k.hari.filter(function (h) { return h.tanggal === b.dataset.hari; })[0], md, function () { vKalender(w); }); }; });
      var aj = $('#km_ajukan'); if (aj) aj.onclick = function () { P.sibuk(aj, true); P.api('menuAjukan', { dari: dari, sampai: sampai }).then(function (r) { P.toast(r.diajukan + ' hari diajukan ke Kepala SPPG.'); vKalender(w); }, function (e) { P.sibuk(aj, false); P.galat(e); }); };
      var tj = $('#km_tinjau'); if (tj) tj.onclick = function () { P.sibuk(tj, true); P.api('menuTinjau', { dari: dari, sampai: sampai }).then(function (r) { P.toast(r.ditinjau + ' hari ditinjau, diteruskan ke Kepala SPPG.'); vKalender(w); }, function (e) { P.sibuk(tj, false); P.galat(e); }); };
      var tk = $('#km_tk'); if (tk) tk.onclick = function () {
        P.lembar({ judul: 'Kembalikan ke penyusun menu', isi: '<label class="f"><span class="wajib">Catatan gizi</span><textarea id="tk_c" placeholder="Mis. protein Selasa di bawah target, ganti lauk."></textarea></label>', tombol: [{ label: 'Batal', klik: function (l) { l.tutup(); } }, { label: 'Kembalikan', kelas: 'utama', klik: function (l, b) {
          P.sibuk(b, true); P.api('menuTinjau', { dari: dari, sampai: sampai, kembalikan: true, catatan: $('#tk_c', l.root).value }).then(function () { l.tutup(); P.toast('Menu dikembalikan dengan catatan.'); vKalender(w); }, function (e) { P.sibuk(b, false); P.galat(e); });
        } }] });
      };
      var st = $('#km_setuju'); if (st) st.onclick = function () { P.sibuk(st, true); P.api('menuPutus', { dari: dari, sampai: sampai, setuju: true }).then(function (r) { P.toast(r.diputus + ' hari disetujui.'); vKalender(w); }, function (e) { P.sibuk(st, false); P.galat(e); }); };
      var tl = $('#km_tolak'); if (tl) tl.onclick = function () {
        P.lembar({ judul: 'Kembalikan menu', isi: '<label class="f"><span class="wajib">Catatan untuk penyusun menu</span><textarea id="kt_c"></textarea></label>', tombol: [{ label: 'Kembalikan', kelas: 'utama', klik: function (l, b) {
          P.sibuk(b, true); P.api('menuPutus', { dari: dari, sampai: sampai, setuju: false, catatan: $('#kt_c', l.root).value }).then(function () { l.tutup(); P.toast('Menu dikembalikan.'); vKalender(w); }, function (e) { P.sibuk(b, false); P.galat(e); });
        } }] });
      };
      var au = $('#km_auto'); if (au) au.onclick = function () { isiOtomatis(kosongBuka, md, au, function () { vKalender(w); }); };
    }, function (e) { P.gagalMuat(w, e, function () { vKalender(w); }); });
  }

  function kartuHari(h, k) {
    var m = h.menu, st = m ? STATUS_MENU[m.status] || [m.status, ''] : null;
    var s = '<div class="kartu hari-menu' + (h.tanggal === A.tglLokal() ? ' sorot' : '') + '"><div class="baris antara"><div><b>' + A.namaHari(h.tanggal) + '</b> <span class="mute kecil">' + P.tglIndo(h.tanggal) + '</span></div>' +
      (st ? A.lencana(st[0], st[1]) : h.buka ? '' : A.lencana('Libur', '')) + '</div>' +
      '<div class="kecil mute">' + (h.buka ? h.porsi.kecil + ' kecil · ' + h.porsi.besar + ' besar' : esc(h.keterangan || 'Tidak operasional')) + '</div>';
    if (m) {
      s += '<ul class="polos">' + KOMP.filter(function (x) { return m.isi[x[0]]; }).map(function (x) { return '<li><span class="mute kecil">' + x[1] + '</span><br>' + esc(m.isi[x[0]].nama) + '</li>'; }).join('') + '</ul>' +
        '<div class="gizi2"><div><span class="kecil mute">Kecil</span><b>' + A.angka(m.kecil.energi, 0) + '</b><span class="kecil">kkal · P ' + A.angka(m.kecil.protein) + '</span></div><div><span class="kecil mute">Besar</span><b>' + A.angka(m.besar.energi, 0) + '</b><span class="kecil">kkal · P ' + A.angka(m.besar.protein) + '</span></div></div>' +
        (m.biaya.besar ? '<div class="kecil mute">Bahan ' + A.rp(m.biaya.kecil) + ' / ' + A.rp(m.biaya.besar) + ' per porsi' + (h.biayaTotal ? ' · total ' + A.rp(h.biayaTotal) : '') + '</div>' : '');
    }
    if (h.peringatan.length) s += '<div class="peringatan">' + h.peringatan.slice(0, 4).map(function (p) { return '<div>⚠ ' + esc(p) + '</div>'; }).join('') + (h.peringatan.length > 4 ? '<div>… ' + (h.peringatan.length - 4) + ' lagi</div>' : '') + '</div>';
    if (m && m.catatan) s += '<div class="kecil mute">Catatan: ' + esc(m.catatan) + '</div>';
    if (k.bolehUbah) s += '<button class="btn penuh kecil" data-hari="' + h.tanggal + '">' + (m ? 'Ubah menu' : 'Pilih menu') + '</button>';
    return s + '</div>';
  }

  function hitungLokal(md, isi) {
    var t = { kecil: { energi: 0, protein: 0 }, besar: { energi: 0, protein: 0 }, biaya: { kecil: 0, besar: 0 } };
    Object.keys(isi).forEach(function (k) {
      var h = md.hidangan.filter(function (x) { return x.id === isi[k]; })[0]; if (!h) return;
      ['kecil', 'besar'].forEach(function (p) { t[p].energi += h[p].energi; t[p].protein += h[p].protein; t.biaya[p] += h.biaya[p]; });
    });
    return t;
  }
  function pilihHidanganHtml(md, isi, awalan) {
    return KOMP.map(function (x) {
      var daftar = md.hidangan.filter(function (h) { return h.komponen === x[0] && h.status !== 'NONAKTIF'; });
      return '<label class="f"><span>' + x[1] + '</span><select id="' + awalan + x[0] + '"><option value="">— tidak ada —</option>' + daftar.map(function (h) {
        return '<option value="' + esc(h.id) + '"' + (isi[x[0]] === h.id ? ' selected' : '') + '>' + esc(h.nama) + ' · ' + A.angka(h.besar.energi, 0) + ' kkal' + (h.terakhir ? ' · terakhir ' + P.tglIndo(h.terakhir) : '') + '</option>';
      }).join('') + '</select></label>';
    }).join('');
  }
  function bacaIsi(root, awalan) { var o = {}; KOMP.forEach(function (x) { var v = $('#' + awalan + x[0], root).value; if (v) o[x[0]] = v; }); return o; }
  function ringkasLokal(md, isi) {
    var t = hitungLokal(md, isi), pg = md.pagu || {}, tg = md.target || {};
    var cek = function (p) { var g = tg[p.toUpperCase()]; return g && Number(g.energi) && t[p].energi < Number(g.energi) ? ' <span class="merah-teks">di bawah target ' + g.energi + '</span>' : ''; };
    return '<div class="gizi2"><div><span class="kecil mute">Porsi kecil</span><b>' + A.angka(t.kecil.energi, 0) + ' kkal</b><span class="kecil">P ' + A.angka(t.kecil.protein) + ' g · ' + A.rp(t.biaya.kecil) + (pg.KECIL ? ' / pagu ' + A.rp(pg.KECIL) : '') + cek('kecil') + '</span></div>' +
      '<div><span class="kecil mute">Porsi besar</span><b>' + A.angka(t.besar.energi, 0) + ' kkal</b><span class="kecil">P ' + A.angka(t.besar.protein) + ' g · ' + A.rp(t.biaya.besar) + (pg.BESAR ? ' / pagu ' + A.rp(pg.BESAR) : '') + cek('besar') + '</span></div></div>';
  }

  function pilihMenuHari(h, md, segar) {
    var m = h.menu, isiAwal = {};
    if (m) Object.keys(m.isi).forEach(function (k) { isiAwal[k] = m.isi[k].id; });
    var hk = String(new Date(h.tanggal + 'T12:00:00').getDay() || 7);
    var paket = md.paket.slice().sort(function (a, b) { return (b.hari_pola === hk) - (a.hari_pola === hk) || a.nama.localeCompare(b.nama); });
    var isi = '<p class="kecil mute">' + A.namaHari(h.tanggal) + ', ' + P.tglIndo(h.tanggal) + '. Pilih paket jadi, atau susun per komponen.</p>' +
      '<label class="f"><span>Paket</span><select id="pm_paket"><option value="">— susun sendiri —</option>' + paket.map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (m && m.paket_id === p.id ? ' selected' : '') + '>' + esc(p.nama) + (p.hari_pola === hk ? ' ★' : '') + ' · ' + A.angka(p.besar.energi, 0) + ' kkal</option>';
      }).join('') + '</select><small>★ = paket untuk hari ini dalam pola.</small></label>' +
      '<div id="pm_isi">' + pilihHidanganHtml(md, isiAwal, 'pm_') + '</div><div id="pm_ring"></div>' +
      (m && m.status === 'DISETUJUI' ? '<label class="f"><span class="wajib">Alasan perubahan</span><textarea id="pm_alasan" placeholder="Menu sudah disetujui; perubahan perlu alasan dan diajukan ulang."></textarea></label>' : '');
    var l = P.lembar({ judul: 'Menu ' + A.namaHari(h.tanggal), isi: isi, tombol: [
      m ? { label: 'Kosongkan', kelas: 'bahaya', klik: function (lb, b) { P.sibuk(b, true); P.api('menuTetapkan', { tanggal: h.tanggal, hapus: true }).then(function () { lb.tutup(); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); }); } } : null,
      { label: 'Simpan', kelas: 'utama', klik: function (lb, b) {
        var pk = $('#pm_paket', lb.root).value, isiBaru = bacaIsi(lb.root, 'pm_');
        var dat = { tanggal: h.tanggal, alasan: $('#pm_alasan', lb.root) ? $('#pm_alasan', lb.root).value : '' };
        var sama = pk && JSON.stringify(isiBaru) === JSON.stringify(isiDariPaket(md, pk));
        if (sama) dat.paket_id = pk; else { if (!Object.keys(isiBaru).length) return P.toast('Pilih paling sedikit satu hidangan.', true); dat.isi = isiBaru; }
        P.sibuk(b, true);
        P.api('menuTetapkan', dat).then(function () { lb.tutup(); P.toast('Menu tersimpan sebagai draf.'); MD = null; segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
      } }].filter(Boolean) });
    var ring = function () { $('#pm_ring', l.root).innerHTML = ringkasLokal(md, bacaIsi(l.root, 'pm_')); };
    $('#pm_paket', l.root).onchange = function () {
      var isiP = this.value ? isiDariPaket(md, this.value) : {};
      KOMP.forEach(function (x) { $('#pm_' + x[0], l.root).value = isiP[x[0]] || ''; }); ring();
    };
    $$('#pm_isi select', l.root).forEach(function (s) { s.onchange = ring; });
    ring();
  }
  function isiDariPaket(md, id) { var p = md.paket.filter(function (x) { return x.id === id; })[0], o = {}; if (p) Object.keys(p.isi).forEach(function (k) { o[k] = p.isi[k].id; }); return o; }

  function isiOtomatis(hari, md, tombol, segar) {
    // paket yang cocok dengan hari pola, paling lama tidak dipakai
    var pakai = {};
    md.hidangan.forEach(function (h) { pakai[h.id] = h.terakhir || ''; });
    var skorPaket = function (p) { return Object.keys(p.isi).map(function (k) { return pakai[p.isi[k].id] || ''; }).sort().reverse()[0] || ''; };
    P.konfirmasi('Isi menu otomatis?', 'Hari yang masih kosong (' + hari.length + ') diisi dengan paket yang sesuai pola hari dan paling lama tidak dipakai. Hasilnya draf dan bisa diubah.', 'Isi').then(function (ya) {
      if (!ya) return;
      P.sibuk(tombol, true);
      var dipakai = {}, rantai = Promise.resolve();
      hari.forEach(function (h) {
        var hk = String(new Date(h.tanggal + 'T12:00:00').getDay() || 7);
        var calon = md.paket.filter(function (p) { return !dipakai[p.id] && (p.hari_pola === hk || !p.hari_pola); })
          .sort(function (a, b) { return (b.hari_pola === hk) - (a.hari_pola === hk) || skorPaket(a).localeCompare(skorPaket(b)); })[0];
        if (!calon) return;
        dipakai[calon.id] = 1;
        rantai = rantai.then(function () { return P.api('menuTetapkan', { tanggal: h.tanggal, paket_id: calon.id }); });
      });
      rantai.then(function () { P.toast('Menu terisi. Periksa lalu ajukan.'); MD = null; segar(); }, function (e) { P.sibuk(tombol, false); P.galat(e); segar(); });
    });
  }

  // ---------- bank menu (hidangan) ----------
  function vBank(w) {
    w.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
    menuData(true).then(function (md) {
      var q = '', fk = '';
      w.innerHTML = A.kepalaHal('Bank Menu', md.hidangan.length + ' hidangan. Gizi dihitung otomatis dari bahan dan gram per porsi.',
        '<div class="baris">' + (md.bolehUbah ? '<button class="btn" id="bk_periksa">Periksa & rapikan</button><button class="btn" id="bk_impor">Impor data awal</button><button class="btn utama" id="bk_tambah">' + P.ikon('tambah') + ' Hidangan</button>' : '') + '</div>') +
        '<div class="cari"><input id="bk_q" type="search" placeholder="Cari hidangan…" aria-label="Cari"><select id="bk_k" aria-label="Komponen"><option value="">Semua komponen</option>' + KOMP.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('') + '</select></div>' +
        '<div class="daftar" id="bk_d"></div>';
      function gambar() {
        var d = md.hidangan.filter(function (h) { return (!q || h.nama.toLowerCase().indexOf(q) >= 0 || (h.kode || '').toLowerCase() === q) && (!fk || h.komponen === fk); });
        $('#bk_d').innerHTML = d.length ? d.map(function (h) {
          return '<button class="item" data-h="' + esc(h.id) + '"><span class="inisial">' + esc((h.kode || '').slice(-3) || P.inisial(h.nama)) + '</span><span class="t"><b>' + esc(h.nama) + '</b><span>' + namaKomp(h.komponen) + ' · B ' + gizi(h.besar) + ' · K ' + A.angka(h.kecil.energi, 0) + ' kkal' + (h.biaya.besar ? ' · ' + A.rp(h.biaya.besar) : '') + '</span></span>' +
            (h.status_cek === 'PERLU_CEK' ? A.lencana('Perlu dicek', 'kuning') : !h.lengkap ? A.lencana('Bahan belum lengkap', 'merah') : h.status_cek === 'SUDAH_CEK' ? A.lencana('Dicek', 'hijau') : '') + '</button>';
        }).join('') : P.kosong(md.hidangan.length ? 'Tidak ada yang cocok' : 'Bank Menu kosong', md.hidangan.length ? '' : 'Ketuk Impor data awal untuk memakai 120+ hidangan siap pakai.');
        $$('[data-h]', w).forEach(function (b) { b.onclick = function () { editHidangan(md, md.hidangan.filter(function (h) { return h.id === b.dataset.h; })[0], function () { MD = null; vBank(w); }); }; });
      }
      $('#bk_q').oninput = function () { q = this.value.toLowerCase().trim(); gambar(); };
      $('#bk_k').onchange = function () { fk = this.value; gambar(); };
      var t = $('#bk_tambah'); if (t) t.onclick = function () { editHidangan(md, null, function () { MD = null; vBank(w); }); };
      var im = $('#bk_impor'); if (im) im.onclick = function () { imporAwal(im, function () { MD = null; vBank(w); }); };
      var pk = $('#bk_periksa'); if (pk) pk.onclick = function () { lembarPeriksa('hidangan', function () { MD = null; vBank(w); }); };
      gambar();
    }, function (e) { P.gagalMuat(w, e, function () { vBank(w); }); });
  }

  function imporAwal(btn, segar) {
    P.konfirmasi('Impor data awal Bank Menu?', 'Menambahkan 68 bahan dengan nilai gizi, 120+ hidangan dengan gram porsi kecil/besar, pola menu Senin–Jumat, dan siklus menu 2026 sebagai draf. Data yang sudah ada tidak digandakan.', 'Impor').then(function (ya) {
      if (!ya) return;
      P.sibuk(btn, true);
      A.muatJson('data/awal-menu.json').then(function (data) { return P.api('imporMenuAwal', { data: data }); }).then(function (r) {
        P.toast('Ditambahkan: ' + r.bahan + ' bahan, ' + r.hidangan + ' hidangan, ' + r.menu + ' hari menu.'); segar();
      }, function (e) { P.sibuk(btn, false); P.galat(e); });
    });
  }

  function editHidangan(md, h, segar) {
    h = h || { bahan: [], komponen: 'HEWANI', status_cek: 'DRAF', status: 'AKTIF' };
    var baris = h.bahan.map(function (b) { return { bahan_id: b.bahan_id, gram_kecil: b.gram_kecil, gram_besar: b.gram_besar }; });
    var opsiBahan = md.bahan.map(function (b) { return '<option value="' + esc(b.id) + '">' + esc(b.nama) + '</option>'; }).join('');
    function barisHtml(b, i) {
      return '<div class="baris-bahan" data-i="' + i + '"><select data-k="bahan_id" aria-label="Bahan"><option value="">Pilih bahan</option>' + opsiBahan.replace('value="' + esc(b.bahan_id) + '"', 'value="' + esc(b.bahan_id) + '" selected') + '</select>' +
        '<input data-k="gram_kecil" inputmode="decimal" value="' + esc(b.gram_kecil) + '" aria-label="Gram porsi kecil" placeholder="g kecil">' +
        '<input data-k="gram_besar" inputmode="decimal" value="' + esc(b.gram_besar) + '" aria-label="Gram porsi besar" placeholder="g besar">' +
        (md.bolehUbah ? '<button class="tombol-ikon" data-hapus="' + i + '" aria-label="Hapus bahan">' + P.ikon('x') + '</button>' : '') + '</div>';
    }
    var kunci = !md.bolehUbah;
    var l = P.lembar({ judul: h.id ? h.nama : 'Hidangan baru', isi:
      '<label class="f"><span class="wajib">Nama hidangan</span><input id="eh_nama" value="' + esc(h.nama || '') + '"' + (kunci ? ' disabled' : '') + '></label>' +
      '<div class="baris"><label class="f" style="flex:1"><span>Komponen</span><select id="eh_komp"' + (kunci ? ' disabled' : '') + '>' + KOMP.map(function (x) { return '<option value="' + x[0] + '"' + (h.komponen === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="f" style="flex:1"><span>Pemeriksaan gizi</span><select id="eh_cek"' + (kunci ? ' disabled' : '') + '>' + [['DRAF', 'Draf'], ['PERLU_CEK', 'Perlu dicek'], ['SUDAH_CEK', 'Sudah dicek']].map(function (x) { return '<option value="' + x[0] + '"' + (h.status_cek === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label></div>' +
      '<h3>Bahan per porsi (gram bersih)</h3><div class="kepala-bahan kecil mute"><span>Bahan</span><span>Kecil</span><span>Besar</span></div><div id="eh_b"></div>' +
      (md.bolehUbah ? '<button class="btn kecil" id="eh_tb">' + P.ikon('tambah') + ' Bahan</button>' : '') + '<div id="eh_g" style="margin-top:12px"></div>' +
      '<label class="f"><span>Cara olah singkat</span><textarea id="eh_cara"' + (kunci ? ' disabled' : '') + '>' + esc(h.cara || '') + '</textarea></label>' +
      '<label class="f"><span>Status</span><select id="eh_st"' + (kunci ? ' disabled' : '') + '><option value="AKTIF">Aktif</option><option value="NONAKTIF"' + (h.status === 'NONAKTIF' ? ' selected' : '') + '>Nonaktif (tidak tampil di pilihan)</option></select></label>',
      tombol: md.bolehUbah ? [{ label: 'Simpan', kelas: 'utama', klik: function (lb, b) {
        baca();
        P.sibuk(b, true);
        P.api('hidanganSimpan', { hidangan: { id: h.id, nama: $('#eh_nama', l.root).value, komponen: $('#eh_komp', l.root).value, status_cek: $('#eh_cek', l.root).value, cara: $('#eh_cara', l.root).value, status: $('#eh_st', l.root).value, kode: h.kode },
          bahan: baris.filter(function (x) { return x.bahan_id; }) }).then(function () { lb.tutup(); P.toast('Hidangan tersimpan.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
      } }] : [] });
    function baca() { $$('.baris-bahan', l.root).forEach(function (r) { var i = Number(r.dataset.i); $$('[data-k]', r).forEach(function (e) { baris[i][e.dataset.k] = e.value; }); }); }
    function hitung() {
      baca();
      var t = { kecil: { energi: 0, protein: 0, lemak: 0, karbo: 0 }, besar: { energi: 0, protein: 0, lemak: 0, karbo: 0 } };
      baris.forEach(function (x) {
        var b = md.bahan.filter(function (y) { return y.id === x.bahan_id; })[0]; if (!b) return;
        ['kecil', 'besar'].forEach(function (p) { var g = Number(String(x['gram_' + p]).replace(',', '.')) || 0; ['energi', 'protein', 'lemak', 'karbo'].forEach(function (z) { t[p][z] += (Number(b[z]) || 0) * g / 100; }); });
      });
      $('#eh_g', l.root).innerHTML = '<div class="gizi2">' + ['kecil', 'besar'].map(function (p) {
        return '<div><span class="kecil mute">Porsi ' + p + '</span><b>' + A.angka(t[p].energi, 0) + ' kkal</b><span class="kecil">P ' + A.angka(t[p].protein) + ' · L ' + A.angka(t[p].lemak) + ' · KH ' + A.angka(t[p].karbo) + ' g</span></div>';
      }).join('') + '</div>';
    }
    function gambar() {
      $('#eh_b', l.root).innerHTML = baris.map(barisHtml).join('') || '<p class="kecil mute">Belum ada bahan.</p>';
      $$('#eh_b input, #eh_b select', l.root).forEach(function (e) { e.addEventListener('input', hitung); e.addEventListener('change', hitung); if (kunci) e.disabled = true; });
      $$('[data-hapus]', l.root).forEach(function (x) { x.onclick = function () { baca(); baris.splice(Number(x.dataset.hapus), 1); gambar(); }; });
      hitung();
    }
    var tb = $('#eh_tb', l.root); if (tb) tb.onclick = function () { baca(); baris.push({ bahan_id: '', gram_kecil: '', gram_besar: '' }); gambar(); };
    gambar();
  }

  // ---------- paket ----------
  var saringPaket = { q: '', h: '' };
  function vPaket(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    menuData(true).then(function (md) {
      w.innerHTML = A.kepalaHal('Paket menu', 'Kombinasi hidangan siap pakai, mis. Paket Senin A. Dipakai di kalender dan isi otomatis.',
        md.bolehUbah ? '<button class="btn utama" id="pk_t">' + P.ikon('tambah') + ' Paket</button>' : '') +
        '<div class="cari"><input id="pk_q" type="search" placeholder="Cari nama paket atau hidangan…" value="' + esc(saringPaket.q) + '">' +
        '<select id="pk_h" aria-label="Hari"><option value="">Semua paket</option>' + ['1', '2', '3', '4', '5', '6'].map(function (x) { return '<option value="' + x + '"' + (saringPaket.h === x ? ' selected' : '') + '>' + A.HARI[x] + '</option>'; }).join('') + '</select></div>' +
        '<p class="kecil mute" id="pk_n"></p><div class="grid" id="pk_g"></div>';
      var semua = md.paket;
      var gambarPaket = function () {
        var q = saringPaket.q.toLowerCase();
        var d = semua.filter(function (p) {
          var teks = (p.nama + ' ' + Object.keys(p.isi).map(function (k) { return p.isi[k].nama; }).join(' ')).toLowerCase();
          var hariCocok = !saringPaket.h || p.hari_pola === saringPaket.h || (p.hari_pola === '' && new RegExp('\\b' + A.HARI[saringPaket.h], 'i').test(p.nama));
          return (!q || teks.indexOf(q) >= 0) && hariCocok;
        });
        $('#pk_n').textContent = d.length + ' dari ' + semua.length + ' paket';
        $('#pk_g').innerHTML = (d.length ? d.map(function (p) {
          return '<button class="kartu kiri" data-p="' + esc(p.id) + '"><div class="baris antara"><b>' + esc(p.nama) + '</b>' + (p.hari_pola ? A.lencana(A.HARI[p.hari_pola], 'biru') : '') + '</div>' +
            '<ul class="polos kecil">' + KOMP.filter(function (x) { return p.isi[x[0]]; }).map(function (x) { return '<li>' + esc(p.isi[x[0]].nama) + '</li>'; }).join('') + '</ul>' +
            '<span class="kecil mute">B ' + gizi(p.besar) + ' · ' + A.rp(p.biaya.besar) + '</span></button>';
        }).join('') : P.kosong(semua.length ? 'Tidak ada paket yang cocok' : 'Belum ada paket', semua.length ? 'Ubah kata kunci atau pilihan hari.' : 'Paket dibuat otomatis saat Anda memilih menu di kalender, atau tambahkan di sini.'));
        $$('[data-p]', w).forEach(function (b) { b.onclick = function () { editPaket(md, md.paket.filter(function (p) { return p.id === b.dataset.p; })[0], function () { MD = null; vPaket(w); }); }; });
      };
      $('#pk_q').oninput = function () { saringPaket.q = this.value; gambarPaket(); };
      $('#pk_h').onchange = function () { saringPaket.h = this.value; gambarPaket(); };
      gambarPaket();
      var t = $('#pk_t'); if (t) t.onclick = function () { editPaket(md, null, function () { MD = null; vPaket(w); }); };
    }, function (e) { P.gagalMuat(w, e, function () { vPaket(w); }); });
  }
  function editPaket(md, p, segar) {
    p = p || { isi: {}, hari_pola: '' };
    var isiAwal = {}; Object.keys(p.isi).forEach(function (k) { isiAwal[k] = p.isi[k].id; });
    var l = P.lembar({ judul: p.id ? p.nama : 'Paket baru', isi:
      '<label class="f"><span class="wajib">Nama paket</span><input id="ep_n" value="' + esc(p.nama || '') + '"></label>' +
      '<div class="baris"><label class="f" style="flex:1"><span>Untuk hari</span><select id="ep_h">' + ['', '1', '2', '3', '4', '5', '6'].map(function (x) { return '<option value="' + x + '"' + (p.hari_pola === x ? ' selected' : '') + '>' + (x ? A.HARI[x] : 'Bebas') + '</option>'; }).join('') + '</select></label>' +
      '<label class="f" style="flex:1"><span>Tema</span><input id="ep_t" value="' + esc(p.tema || '') + '" placeholder="mis. Nusantara"></label></div>' +
      pilihHidanganHtml(md, isiAwal, 'ep_') + '<div id="ep_r"></div>',
      tombol: md.bolehUbah ? [p.id ? { label: 'Nonaktifkan', kelas: 'bahaya', klik: function (lb, b) {
        P.sibuk(b, true); P.api('paketSimpan', { paket: { id: p.id, status: 'NONAKTIF' }, isi: isiAwal }).then(function () { lb.tutup(); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
      } } : null, { label: 'Simpan', kelas: 'utama', klik: function (lb, b) {
        P.sibuk(b, true);
        P.api('paketSimpan', { paket: { id: p.id, nama: $('#ep_n', l.root).value, hari_pola: $('#ep_h', l.root).value, tema: $('#ep_t', l.root).value, status: 'AKTIF' }, isi: bacaIsi(l.root, 'ep_') })
          .then(function () { lb.tutup(); P.toast('Paket tersimpan.'); segar(); }, function (e) { P.sibuk(b, false); P.galat(e); });
      } }].filter(Boolean) : [] });
    var ring = function () { $('#ep_r', l.root).innerHTML = ringkasLokal(md, bacaIsi(l.root, 'ep_')); };
    $$('select[id^="ep_"]', l.root).forEach(function (s) { s.addEventListener('change', ring); });
    ring();
  }

  // ---------- bahan ----------
  function vBahan(w) {
    P.vGenerik(w, 'BAHAN', 'Nilai gizi per 100 g bahan bersih (TKPI). Harga dicatat di Gudang › Harga.', { petunjuk: 'Isi berat bersih per satuan beli supaya kebutuhan belanja bisa dihitung, mis. 1 kg = 1000 g; 1 butir telur = 55 g.',
      setelahForm: function (l, baris, r) { if (r.bolehUbah) cariTkpiDiForm(l, baris); },
      setelahDaftar: function (wadah, r, segar) {
        if (!r.bolehUbah) return;
        var kosongGizi = r.baris.filter(function (b) { return b.status !== 'NONAKTIF' && !(Number(b.energi) > 0); });
        var k = document.createElement('div'); k.className = 'kartu'; k.style.margin = '0 0 12px';
        k.innerHTML = '<div class="baris antara" style="gap:8px;flex-wrap:wrap"><div><b>Isi gizi dari TKPI</b><div class="kecil mute">' + (kosongGizi.length ? kosongGizi.length + ' bahan belum punya nilai gizi.' : 'Semua bahan sudah punya nilai gizi.') + ' Data Tabel Komposisi Pangan Indonesia 2020 (1.145 bahan).</div></div>' +
          '<button class="btn" id="tk_massal">' + (kosongGizi.length ? 'Lengkapi otomatis' : 'Cocokkan ulang semua') + '</button></div>';
        var kp = $('.kepala-hal', wadah); kp.parentNode.insertBefore(k, kp.nextSibling);
        $('#tk_massal', k).onclick = function () { lengkapiTkpi(kosongGizi.length ? kosongGizi : r.baris.filter(function (b) { return b.status !== 'NONAKTIF'; }), segar); };
        var k2 = document.createElement('div'); k2.className = 'kartu'; k2.style.margin = '0 0 12px';
        k2.innerHTML = '<div class="baris antara" style="gap:8px;flex-wrap:wrap"><div><b>Periksa & rapikan bahan</b><div class="kecil mute">Cari nama kembar, gizi yang tidak wajar, dan kelompok yang kosong.</div></div><button class="btn" id="bh_periksa">Periksa</button></div>';
        k.parentNode.insertBefore(k2, k.nextSibling);
        $('#bh_periksa', k2).onclick = function () { lembarPeriksa('bahan', segar); };
      } });
  }
  // ---- TKPI 2020: rujukan gizi bahan (berkas statis data/tkpi-2020.json, data publik Kemenkes) ----
  var TKPI = null;
  function tkpi() { return TKPI ? Promise.resolve(TKPI) : fetch('data/tkpi-2020.json').then(function (r) { if (!r.ok) throw new Error('Data TKPI tidak termuat'); return r.json(); }).then(function (d) { TKPI = d; d.data.forEach(function (x) { x.t = tokenTkpi(x[1]); }); return d; }); }
  var ABAIKAN = { segar: 1, mentah: 1, ras: 0, dan: 1, the: 1, atau: 1 };
  function tokenTkpi(s) { return String(s || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(function (w) { return w && w.length > 1 && !ABAIKAN[w]; }); }
  /** Skor kemiripan nama bahan dengan nama TKPI (kata sama, kata pertama sama, bentuk segar/mentah diutamakan). */
  function skorTkpi(t, x) {
    if (!t.length) return 0;
    var sama = t.filter(function (w) { return x.t.indexOf(w) >= 0 || x.t.some(function (y) { return y.length > 3 && w.length > 3 && (y.indexOf(w) === 0 || w.indexOf(y) === 0); }); }).length;
    if (!sama) return 0;
    var s = sama / Math.max(t.length, x.t.length) + (x.t[0] === t[0] ? 0.3 : 0) + sama / t.length * 0.5;
    if (/segar|mentah/i.test(x[1])) s += 0.15;
    if (/goreng|rebus|kukus|bakar|masak|kaleng|instan|tepung|kering/i.test(x[1]) && !t.some(function (w) { return /goreng|rebus|kukus|bakar|masak|kaleng|instan|tepung|kering/.test(w); })) s -= 0.2;
    return s;
  }
  function cariTkpi(D, q, n) { var t = tokenTkpi(q); return D.data.map(function (x) { return [skorTkpi(t, x), x]; }).filter(function (y) { return y[0] > 0.45; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, n || 8).map(function (y) { return y[1]; }); }
  function giziTeks(x) { return A.angka(x[3], 0) + ' kkal · P ' + A.angka(x[4] || 0) + ' · L ' + A.angka(x[5] || 0) + ' · KH ' + A.angka(x[6] || 0) + (x[7] !== null ? ' · serat ' + A.angka(x[7]) : ''); }
  function cariTkpiDiForm(l, baris) {
    var kotak = document.createElement('div'); kotak.className = 'tkpi-cari';
    kotak.innerHTML = '<label class="f"><span>Cari di TKPI 2020 (isi gizi otomatis)</span><input id="tk_q" type="search" placeholder="mis. telur ayam, beras putih, tempe" value="' + esc(baris ? baris.nama : '') + '"></label><div id="tk_h" class="tkpi-hasil"></div>';
    l.bd.insertBefore(kotak, l.bd.firstChild);
    var isi = function (x) {
      [['energi', 3], ['protein', 4], ['lemak', 5], ['karbo', 6], ['serat', 7]].forEach(function (z) { var e = $('#k_' + z[0], l.root); if (e) e.value = x[z[1]] === null ? '0' : x[z[1]]; });
      var s = $('#k_sumber', l.root); if (s) s.value = 'TKPI 2020 · ' + x[0] + ' ' + x[1];
      var nm = $('#k_nama', l.root); if (nm && !nm.value) nm.value = x[1].replace(/,\s*(segar|mentah)$/i, '');
      $('#tk_h', l.root).innerHTML = '<p class="kecil" style="color:var(--hijau)">✓ Gizi diisi dari ' + esc(x[1]) + ' (per 100 g, BDD ' + (x[2] || 100) + '%).</p>';
    };
    var jalan = function () {
      var q = $('#tk_q', l.root).value; if (q.trim().length < 3) { $('#tk_h', l.root).innerHTML = ''; return; }
      tkpi().then(function (D) {
        var h = cariTkpi(D, q, 6);
        $('#tk_h', l.root).innerHTML = h.length ? h.map(function (x, i) { return '<button type="button" class="tkpi-opsi" data-i="' + i + '"><b>' + esc(x[1]) + '</b><span class="kecil mute">' + esc(giziTeks(x)) + '</span></button>'; }).join('') : '<p class="kecil mute">Tidak ditemukan. Coba kata lain.</p>';
        $$('.tkpi-opsi', l.root).forEach(function (b) { b.onclick = function () { isi(h[Number(b.dataset.i)]); }; });
      }, function (e) { $('#tk_h', l.root).innerHTML = '<p class="kecil mute">' + esc(e.message) + '</p>'; });
    };
    var tunda; $('#tk_q', l.root).oninput = function () { clearTimeout(tunda); tunda = setTimeout(jalan, 250); };
    if (baris && !(Number(baris.energi) > 0)) jalan();
  }
  /** Pratinjau pencocokan massal: Admin bisa mengganti pilihan atau melewati bahan sebelum menyimpan. */
  function lengkapiTkpi(daftar, segar) {
    var l = P.lembar({ judul: 'Lengkapi gizi dari TKPI', isi: '<div class="kerangka"></div>', tombol: [{ label: 'Batal', klik: function (x) { x.tutup(); } }] });
    tkpi().then(function (D) {
      var usul = daftar.map(function (b) { return { b: b, opsi: cariTkpi(D, b.nama, 5) }; });
      l.bd.innerHTML = '<p class="kecil mute">Periksa pasangan di bawah. Hapus centang bila tidak cocok, atau pilih alternatif. Nilai per 100 g bahan bersih; sumber dicatat di tiap bahan.</p>' + usul.map(function (u, i) {
        return '<div class="tkpi-baris"><label class="baris" style="gap:8px;align-items:flex-start"><input type="checkbox" data-c="' + i + '"' + (u.opsi.length ? ' checked' : ' disabled') + ' style="width:20px;min-height:0;margin-top:3px"><span style="flex:1"><b>' + esc(u.b.nama) + '</b>' +
          (u.opsi.length ? '<select data-s="' + i + '">' + u.opsi.map(function (x, j) { return '<option value="' + j + '">' + esc(x[1] + ' — ' + giziTeks(x)) + '</option>'; }).join('') + '</select>' : '<span class="kecil mute"> — tidak ditemukan, isi manual</span>') + '</span></label></div>';
      }).join('');
      var kk = document.createElement('div'); kk.className = 'kk';
      kk.innerHTML = '<button class="btn">Batal</button><button class="btn utama">Simpan gizi</button>';
      $('.kk', l.root).replaceWith(kk);
      kk.firstChild.onclick = function () { l.tutup(); };
      kk.lastChild.onclick = function () {
        var baris = usul.map(function (u, i) {
          var c = $('[data-c="' + i + '"]', l.root); if (!c.checked || !u.opsi.length) return null;
          var x = u.opsi[Number($('[data-s="' + i + '"]', l.root).value)];
          return { id: u.b.id, kode: x[0], nama: x[1], energi: x[3], protein: x[4] || 0, lemak: x[5] || 0, karbo: x[6] || 0, serat: x[7] || 0 };
        }).filter(Boolean);
        if (!baris.length) return P.toast('Tidak ada yang dipilih.', true);
        P.sibuk(kk.lastChild, true);
        P.api('acuanGizi', { aksi: 'giziBahan', baris: baris }).then(function (r) { l.tutup(); P.toast(r.diperbarui + ' bahan diperbarui dari TKPI.'); MD = null; segar(); }, function (e) { P.sibuk(kk.lastChild, false); P.galat(e); });
      };
    }, function (e) { l.bd.innerHTML = '<p>' + esc(e.message) + '</p>'; });
  }

  // ---------- kebutuhan bahan & belanja ----------
  var rentangBelanja = null;
  function vBelanja(w) {
    if (!rentangBelanja) { var bsk = A.geser(A.tglLokal(), 1); rentangBelanja = { dari: bsk, sampai: bsk }; }
    w.innerHTML = '<p class="kecil mute" style="margin:0 0 8px">Kebutuhan bahan = takaran per porsi × jumlah porsi kecil dan besar pada hari itu. Pilih <b>satu hari</b> (tanggal "Dari" dan "Sampai" sama) untuk kebutuhan per hari, atau beberapa hari sekaligus untuk belanja gabungan — rincian tiap hari tetap ada di bawah.</p>' +
      '<div class="baris"><button class="btn" id="kb_1">Besok</button><button class="btn" id="kb_7">Minggu depan</button></div><div class="baris">' + A.pilihTanggal('kb_d', rentangBelanja.dari, 'Dari') + A.pilihTanggal('kb_s', rentangBelanja.sampai, 'Sampai') + '<button class="btn utama" id="kb_ok" style="align-self:flex-end">Hitung</button></div><div id="kb_h"><div class="kerangka"></div></div>';
    $('#kb_ok').onclick = function () { rentangBelanja = { dari: $('#kb_d').value, sampai: $('#kb_s').value }; vBelanja(w); };
    $('#kb_1').onclick = function () { var b1 = A.geser(A.tglLokal(), 1); rentangBelanja = { dari: b1, sampai: b1 }; vBelanja(w); };
    $('#kb_7').onclick = function () { var sn = A.geser(A.senin(A.tglLokal()), 7); rentangBelanja = { dari: sn, sampai: A.geser(sn, 4) }; vBelanja(w); };
    var h = $('#kb_h');
    P.api('kebutuhanBahan', rentangBelanja).then(function (k) {
      if (!k.daftar.length) { h.innerHTML = P.kosong('Belum ada kebutuhan', 'Pastikan menu dan porsi pada rentang ini sudah terisi.'); return; }
      var kel = '', baris = [];
      k.daftar.forEach(function (x) {
        if (x.kelompok !== kel) { kel = x.kelompok; baris.push({ attr: ' class="sub"', sel: ['<b>' + esc(kel || 'Lainnya') + '</b>', '', '', '', ''] }); }
        baris.push([esc(x.nama) + (x.manual ? ' ' + A.lencana('diisi sendiri', 'biru') : ''), A.angka(x.butuh, 2) + ' ' + esc(x.satuan) + (x.manual && x.otomatis !== x.butuh ? '<div class="kecil mute">otomatis ' + A.angka(x.otomatis || 0, 2) + '</div>' : ''), A.angka(x.stok, 2), '<b>' + A.angka(x.beli, 2) + '</b> ' + esc(x.satuan), x.biaya == null ? '<span class="mute kecil">harga belum ada</span>' : A.rp(x.biaya)]);
      });
      h.innerHTML = '<div class="kartu"><div class="baris antara"><div><b>Daftar belanja</b><div class="kecil mute">' + P.tglIndo(k.dari) + ' – ' + P.tglIndo(k.sampai) + ' · ' + k.perHari.length + ' hari masak · sudah termasuk cadangan dan dikurangi stok</div></div>' +
        '<div class="baris"><span class="angka" style="font-size:20px">' + A.rp(k.totalBiaya) + '</span>' + (k.bolehUbah ? '<button class="btn" id="kb_isi">Isi sendiri</button>' : '') + '<button class="btn" id="kb_x">Unduh Excel</button></div></div>' +
        A.tabel(['Bahan', 'Kebutuhan', 'Stok', 'Beli', 'Perkiraan biaya'], baris) + '</div>' +
        '<h3>Rincian per hari</h3>' + k.perHari.map(function (d) {
          return '<details class="kartu"><summary><b>' + A.namaHari(d.tanggal) + ', ' + P.tglIndo(d.tanggal) + '</b> <span class="kecil mute">' + d.porsi.kecil + ' kecil · ' + d.porsi.besar + ' besar</span> ' + A.lencana((STATUS_MENU[d.status] || [d.status])[0], (STATUS_MENU[d.status] || [])[1]) + '</summary>' +
            d.hidangan.map(function (x) { return '<p class="kecil" style="margin:8px 0 2px"><b>' + esc(x.nama) + '</b></p>' + x.bahan.map(function (b) { return '<div class="baris antara kecil"><span>' + esc(b.nama) + ' <span class="mute">(' + b.gram_kecil + '/' + b.gram_besar + ' g)</span></span><b>' + A.angka(b.total_gram / 1000, 2) + ' kg</b></div>'; }).join(''); }).join('') + '</details>';
        }).join('');
      var kbi = $('#kb_isi'); if (kbi) kbi.onclick = function () { isiSendiri(k, function () { vBelanja(w); }); };
      $('#kb_x').onclick = function () {
        A.tulisExcel('Belanja ' + k.dari + ' sd ' + k.sampai + '.xlsx', [
          { nama: 'Belanja', kepala: ['Kelompok', 'Bahan', 'Satuan', 'Kebutuhan', 'Stok', 'Beli', 'Harga satuan', 'Perkiraan biaya'], baris: k.daftar.map(function (x) { return [x.kelompok, x.nama, x.satuan, x.butuh, x.stok, x.beli, x.harga || '', x.biaya || '']; }) },
          { nama: 'Per hari', kepala: ['Tanggal', 'Hidangan', 'Bahan', 'Gram kecil', 'Gram besar', 'Total (g)'], baris: [].concat.apply([], k.perHari.map(function (d) { return [].concat.apply([], d.hidangan.map(function (x) { return x.bahan.map(function (b) { return [d.tanggal, x.nama, b.nama, b.gram_kecil, b.gram_besar, b.total_gram]; }); })); })) }
        ]).catch(P.galat);
      };
    }, function (e) { P.gagalMuat(h, e, function () { vBelanja(w); }); });
  }

  /** 1.48: kebutuhan bahan diisi sendiri untuk rentang yang dipilih (satu hari atau satu minggu). Kosongkan = kembali ke hitungan otomatis. */
  function isiSendiri(k, selesai) {
    menuData().then(function (md) {
      var bahan = md.bahan.filter(function (b) { return b.status !== 'NONAKTIF'; }).sort(function (a, b) { return a.nama.localeCompare(b.nama); });
      var baris = k.daftar.map(function (x) { var g = (x.manual || []).filter(function (m) { return m.dari === k.dari && m.sampai === k.sampai && m.mode !== 'TAMBAH'; })[0]; return { bahan_id: x.bahan_id, nama: x.nama, satuan: x.satuan, otomatis: x.otomatis != null ? x.otomatis : x.butuh, nilai: g ? g.jumlah : '' }; });
      var barisHtml = function (r) { return '<div class="baris antara" style="gap:8px;padding:5px 0;border-bottom:1px solid var(--garis,#eee)" data-b="' + esc(r.bahan_id) + '"><span>' + esc(r.nama) + '<br><span class="kecil mute">otomatis ' + A.angka(r.otomatis, 2) + ' ' + esc(r.satuan) + '</span></span>' +
        '<span class="baris" style="gap:4px"><input inputmode="decimal" style="width:90px" placeholder="otomatis" value="' + esc(r.nilai) + '"><span class="kecil">' + esc(r.satuan) + '</span></span></div>'; };
      var l = P.lembar({ judul: 'Isi kebutuhan sendiri', isi: '<p class="kecil mute" style="margin-top:0">' + P.tglIndo(k.dari) + (k.sampai !== k.dari ? ' – ' + P.tglIndo(k.sampai) : '') + '. Isi jumlah total untuk rentang ini (dalam satuan beli). Biarkan kosong untuk memakai hitungan otomatis dari resep.</p>' +
        '<div id="is_d">' + baris.map(barisHtml).join('') + '</div>' +
        '<div class="baris" style="gap:6px;margin-top:10px"><input id="is_cari" list="is_list" placeholder="Tambah bahan lain…" style="flex:1"><datalist id="is_list">' + bahan.map(function (b) { return '<option value="' + esc(b.nama) + '">' + esc(b.satuan_beli) + '</option>'; }).join('') + '</datalist><button class="btn" id="is_tb">Tambah</button></div>',
        tombol: [{ label: 'Kosongkan semua', klik: function (y, b) { P.konfirmasi('Kosongkan isian sendiri?', 'Semua isian sendiri pada rentang ini dihapus dan kembali ke hitungan otomatis.', 'Kosongkan', true).then(function (ya) { if (!ya) return; P.sibuk(b, true); P.api('kebutuhanManual', { aksi: 'kosongkan', dari: k.dari, sampai: k.sampai }).then(function () { y.tutup(); P.toast('Kembali ke hitungan otomatis.'); selesai(); }, function (e) { P.sibuk(b, false); P.galat(e); }); }); } },
          { label: 'Simpan', kelas: 'utama', klik: function (y, b) {
            var kirim = [];
            $$('[data-b]', y.root).forEach(function (el) {
              var id = el.dataset.b, v = $('input', el).value.trim().replace(',', '.'), lama = baris.filter(function (r) { return r.bahan_id === id; })[0];
              if (v === String(lama ? lama.nilai : '')) return;
              kirim.push({ dari: k.dari, sampai: k.sampai, bahan_id: id, jumlah: v, mode: 'GANTI' });
            });
            if (!kirim.length) { y.tutup(); return; }
            P.sibuk(b, true); P.api('kebutuhanManual', { aksi: 'simpan', baris: kirim }).then(function () { y.tutup(); P.toast('Kebutuhan tersimpan.'); selesai(); }, function (e) { P.sibuk(b, false); P.galat(e); });
          } }] });
      $('#is_tb', l.root).onclick = function () {
        var n = $('#is_cari', l.root).value.trim().toLowerCase(), b = bahan.filter(function (x) { return x.nama.toLowerCase() === n; })[0];
        if (!b) { P.toast('Pilih bahan dari daftar.', true); return; }
        if ($('[data-b="' + b.id + '"]', l.root)) { $('[data-b="' + b.id + '"] input', l.root).focus(); return; }
        var r = { bahan_id: b.id, nama: b.nama, satuan: b.satuan_beli, otomatis: 0, nilai: '' }; baris.push(r);
        $('#is_d', l.root).insertAdjacentHTML('beforeend', barisHtml(r)); $('#is_cari', l.root).value = ''; $('[data-b="' + b.id + '"] input', l.root).focus();
      };
    }, P.galat);
  }

  // ---------- hari ini (chef) ----------
  function vHariIni(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('menuHariIni').then(function (r) {
      var m = r.menu;
      setTimeout(function () { var al = $('#hi_al'); if (al && P.kartuAlergi) P.kartuAlergi(al, r.tanggal); }, 0);
      if (!m) { w.innerHTML = P.kosong('Belum ada menu disetujui untuk hari ini', 'Menu tampil di sini setelah disetujui Kepala SPPG.'); return; }
      w.innerHTML = A.kepalaHal('Menu ' + A.namaHari(r.tanggal) + ', ' + P.tglIndo(r.tanggal), m.porsi ? m.porsi.kecil + ' porsi kecil · ' + m.porsi.besar + ' porsi besar' : '',
        '<div class="baris">' + (P.bolehUbah('DOKUMEN') ? '<button class="btn" id="hi_bauo">BA uji organoleptik</button>' : '') + '<button class="btn" data-cetak="1">Cetak</button></div>') + '<div id="hi_al" style="margin-bottom:12px"></div>' +
        (m.resep || Object.keys(m.isi).map(function (k) { return { komponen: k, nama: m.isi[k].nama, bahan: [] }; })).map(function (x) {
          return '<div class="kartu" style="margin-bottom:12px"><div class="baris antara"><b>' + esc(x.nama) + '</b>' + A.lencana(namaKomp(x.komponen)) + '</div>' +
            (x.bahan.length ? A.tabel(['Bahan', 'Per porsi kecil/besar', 'Total masak'], x.bahan.map(function (b) { return [esc(b.nama), b.gram_kecil + ' / ' + b.gram_besar + ' g', '<b>' + A.angka(b.total_kg, 2) + ' kg</b>']; }), { rapat: 1 }) : '') +
            (x.cara ? '<p class="kecil" style="white-space:pre-wrap">' + esc(x.cara) + '</p>' : '') + '</div>';
        }).join('') + (r.besok ? '<div class="kartu"><b>Besok:</b> ' + esc(Object.keys(r.besok.isi).map(function (k) { return r.besok.isi[k].nama; }).join(', ')) + '</div>' : '');
      $$('[data-cetak]').forEach(function (c) { c.onclick = function () { window.print(); }; });
      var ba = $('#hi_bauo'); if (ba) ba.onclick = function () {
        P.lembar({ judul: 'BA uji organoleptik', isi: '<p class="kecil mute">Ditandatangani Pengawas Gizi dan Kepala SPPG (atur orangnya di Pengaturan › Pejabat penanda tangan).</p><label class="f"><span>Hasil uji (rupa, aroma, rasa, tekstur)</span><textarea id="ba_i">Rupa, aroma, rasa, dan tekstur baik.</textarea></label>',
          tombol: [{ label: 'Buat', kelas: 'utama', klik: function (l, b) {
            P.sibuk(b, true);
            P.api('dokumenBuat', { jenis: 'BA_ORGANOLEPTIK', tanggal: r.tanggal, isi: $('#ba_i', l.root).value, data: { menu: Object.keys(m.isi).map(function (k) { return m.isi[k].nama; }).join(', '),
              porsi_kecil: m.porsi ? m.porsi.kecil : '', porsi_besar: m.porsi ? m.porsi.besar : '', porsi_total: m.porsi ? m.porsi.kecil + m.porsi.besar : '' } })
              .then(function () { l.tutup(); P.toast('BA uji organoleptik dibuat. Buka Dokumen untuk menandatangani.'); }, function (e) { P.sibuk(b, false); P.galat(e); });
          } }] });
      };
    }, function (e) { P.gagalMuat(w, e, function () { vHariIni(w); }); });
  }

  // ---------- target, pagu, pola ----------

  /** Acuan AKG (Permenkes 28/2019) → usulan target gizi per porsi. Angka & kelompok diatur di Pengaturan › Semua pengaturan (Acuan gizi). */
  function kartuAkg(k, w) {
    k.innerHTML = '<div class="kerangka"></div>';
    P.api('acuanGizi', {}).then(function (g) {
      var Z = [['energi', 'Energi', 'kkal', 0], ['protein', 'Protein', 'g', 1], ['lemak', 'Lemak', 'g', 1], ['karbo', 'Karbo', 'g', 1], ['serat', 'Serat', 'g', 1]];
      var baris = function (ps, label) {
        var u = g.usulan[ps], t = g.target[ps] || {};
        if (!u) return '<tr><td>' + label + '</td><td colspan="5" class="kecil mute">Pilih kelompok di Pengaturan › Semua pengaturan</td></tr>';
        return '<tr><td><b>' + label + '</b><div class="kecil mute">' + esc(u.kelompok.join(', ')) + '</div></td>' + Z.map(function (z) {
          var beda = t[z[0]] !== undefined && Math.abs(Number(t[z[0]]) - u[z[0]]) > 0.05;
          return '<td>' + A.angka(u[z[0]], z[3]) + (beda ? '<div class="kecil mute">kini ' + A.angka(Number(t[z[0]]), z[3]) + '</div>' : '') + '</td>'; }).join('') + '</tr>';
      };
      k.innerHTML = '<div class="kartu">' + A.kepalaHal('Acuan AKG', 'Usulan target = rata-rata AKG harian kelompok penerima × ' + g.persen + '% (porsi makan). Periksa bersama Pengawas Gizi sebelum diterapkan.') +
        '<div class="gulir"><table class="mx rapat"><thead><tr><th>Porsi</th>' + Z.map(function (z) { return '<th>' + z[1] + ' (' + z[2] + ')</th>'; }).join('') + '</tr></thead><tbody>' + baris('KECIL', 'Porsi kecil') + baris('BESAR', 'Porsi besar') + '</tbody></table></div>' +
        '<details style="margin-top:8px"><summary class="kecil">AKG harian per kelompok sasaran</summary><div class="gulir"><table class="mx rapat"><thead><tr><th>Kelompok</th>' + Z.map(function (z) { return '<th>' + z[1] + '</th>'; }).join('') + '</tr></thead><tbody>' +
        g.akg.map(function (a) { return '<tr><td>' + esc(a.nama) + '</td>' + Z.map(function (z) { return '<td>' + A.angka(a[z[0]], z[3]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></details>' +
        '<div class="baris" style="margin-top:10px"><button class="btn utama" id="akg_ok">Terapkan ke target gizi</button></div></div>';
      $('#akg_ok', k).onclick = function () {
        var b = this;
        P.konfirmasi('Terapkan acuan AKG?', 'Target gizi porsi kecil dan besar akan diganti dengan usulan di atas.', 'Terapkan').then(function (y) {
          if (!y) return; P.sibuk(b, true);
          P.api('acuanGizi', { aksi: 'terapkanAkg' }).then(function () { P.toast('Target gizi diperbarui dari AKG.'); MD = null; vAturan(w); }, function (e) { P.sibuk(b, false); P.galat(e); });
        });
      };
    }, function () { k.innerHTML = ''; });
  }
  function vAturan(w) {
    w.innerHTML = '<div id="at_pola"><div class="kerangka"></div></div><div id="at_akg" style="margin-top:18px"></div><div id="at_t" style="margin-top:18px"></div><div id="at_p" style="margin-top:18px"></div>';
    kartuAkg($('#at_akg'), w);
    P.vGenerik($('#at_t'), 'TARGET_GIZI', 'Target gizi = batas MINIMAL kandungan gizi satu porsi (energi, protein, dst.) yang diisi Pengawas Gizi sesuai pedoman BGN. Gizi tiap menu memang berbeda; target ini hanya alat cek: kalender memberi tanda bila satu hari menu berada di bawah target. Isi satu baris untuk porsi kecil dan satu untuk porsi besar.');
    P.vGenerik($('#at_p'), 'PAGU', 'Pagu bahan = batas BIAYA bahan makanan per porsi (Rp), mis. sesuai anggaran BGN untuk porsi kecil dan porsi besar. Dipakai untuk mengecek apakah perkiraan biaya bahan menu masih di bawah anggaran. Berlaku mulai tanggal yang diisi.');
    menuData(true).then(function (md) {
      var pola = {}; md.pola.forEach(function (x) { pola[x.hari + x.komponen] = x; });
      var hari = ['1', '2', '3', '4', '5', '6'];
      $('#at_pola').innerHTML = '<div class="kartu">' + A.kepalaHal('Pola menu mingguan', 'Komponen wajib per hari dan saran isiannya (mis. Senin: protein ayam).') +
        '<div class="gulir"><table class="mx rapat"><thead><tr><th>Komponen</th>' + hari.map(function (h) { return '<th>' + A.HARI[h] + '</th>'; }).join('') + '</tr></thead><tbody>' + KOMP.map(function (k) {
          return '<tr><td>' + k[1] + '</td>' + hari.map(function (h) { var x = pola[h + k[0]] || {};
            return '<td><label class="centang-kecil"><input type="checkbox" data-w="' + h + k[0] + '"' + (x.wajib ? ' checked' : '') + (md.bolehUbah ? '' : ' disabled') + '> wajib</label><input data-s="' + h + k[0] + '" value="' + esc(x.saran || '') + '" placeholder="saran" class="mini"' + (md.bolehUbah ? '' : ' disabled') + '></td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>' + (md.bolehUbah ? '<div class="baris" style="justify-content:flex-end;margin-top:10px"><button class="btn utama" id="at_s">Simpan pola</button></div>' : '') + '</div>';
      var s = $('#at_s'); if (s) s.onclick = function () {
        var data = []; hari.forEach(function (h) { KOMP.forEach(function (k) { data.push({ hari: h, komponen: k[0], wajib: $('[data-w="' + h + k[0] + '"]').checked, saran: $('[data-s="' + h + k[0] + '"]').value }); }); });
        P.sibuk(s, true); P.api('polaSimpan', { pola: data }).then(function () { P.sibuk(s, false); MD = null; P.toast('Pola tersimpan.'); }, function (e) { P.sibuk(s, false); P.galat(e); });
      };
    }, function (e) { P.gagalMuat($('#at_pola'), e, function () { vAturan(w); }); });
  }

  // ================= GUDANG =================
  function vGudang(main, sub) {
    var pemasok = !!(P.S.sesi && P.S.sesi.pemasok);
    var tabs = pemasok ? [['pesanan', 'Pesanan bahan'], ['nota', 'Invoice & nota']]
      : [['stok', 'Stok'], ['catat', 'Catat keluar-masuk'], ['pesanan', 'Pesanan'], ['nota', 'Nota pemasok'], ['riwayat', 'Riwayat'], ['harga', 'Harga'], ['pemasok', 'Pemasok'], ['pengajuan', 'Pengajuan barang']];
    sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : tabs[0][0];
    if (pemasok) main.innerHTML = P.tabHtml(tabs, sub, 'gudang') + '<div id="wadah"></div>';
    else {
      // 1.40: Gudang ditampilkan sebagai alur berwarna (urutan kerja), bukan deretan tab.
      var ALUR = [['pesanan', 'Pesan', 'Pesan bahan ke pemasok sesuai kebutuhan menu', 'gd-1'], ['nota', 'Terima', 'Barang datang: cocokkan nota/invoice pemasok', 'gd-2'],
        ['catat', 'Catat', 'Catat barang masuk ke gudang dan bon keluar ke divisi', 'gd-3'], ['stok', 'Stok', 'Sisa stok, yang menipis dan hampir kedaluwarsa', 'gd-4'], ['riwayat', 'Riwayat', 'Semua mutasi masuk-keluar', 'gd-5']];
      var ini = ALUR.filter(function (x) { return x[0] === sub; })[0];
      main.innerHTML = '<div class="gd-alur kartu"><div class="gd-judul"><b>Alur gudang</b><span>' + esc(ini ? ini[2] : (sub === 'harga' ? 'Harga bahan terakhir per pemasok' : 'Data pemasok dan akun pemasok')) + '</span></div>' +
        '<div class="gd-langkah">' + ALUR.map(function (x, i) { return '<button class="' + x[3] + (x[0] === sub ? ' on' : '') + '" data-ke="#/gudang/' + x[0] + '"><i>' + (i + 1) + '</i><span>' + esc(x[1]) + '</span></button>'; }).join('') + '</div>' +
        '<div class="gd-data"><span class="kecil mute">Data:</span><button class="chip' + (sub === 'pengajuan' ? ' on' : '') + '" data-ke="#/gudang/pengajuan">Pengajuan barang</button><button class="chip' + (sub === 'harga' ? ' on' : '') + '" data-ke="#/gudang/harga">Harga bahan</button><button class="chip' + (sub === 'pemasok' ? ' on' : '') + '" data-ke="#/gudang/pemasok">Pemasok</button></div></div><div id="wadah"></div>';
    }
    P.pasangTab(main);
    var w = $('#wadah');
    if (sub === 'pesanan') return gPesanan(w);
    if (sub === 'nota') return gNota(w);
    if (sub === 'pengajuan') return P.gPengajuanBarang(w);
    if (sub === 'pemasok') { w.innerHTML = '<div id="pm_akun"></div><div id="pm_daftar"></div>'; gAkunPemasok($('#pm_akun')); return P.vGenerik($('#pm_daftar'), 'PEMASOK', 'Pemasok bahan dan nomor kontaknya.'); }
    w.innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
    P.api('stokData', { semua: sub === 'harga' || sub === 'catat' }).then(function (s) {
      ({ stok: gStok, catat: gCatat, riwayat: gRiwayat, harga: gHarga })[sub](w, s);
    }, function (e) { P.gagalMuat(w, e, function () { vGudang(main, sub); }); });
  }
  // ---------- Pesanan bahan per hari (dilihat pemasok) ----------
  var rentangPesanan = null;
  function gPesanan(w) {
    var t = A.tglLokal();
    rentangPesanan = rentangPesanan || { dari: t, sampai: A.geser(t, 6) };
    w.innerHTML = '<div class="kartu tanpa-cetak"><div class="baris">' + A.pilihTanggal('ps_dari', rentangPesanan.dari, 'Dari') + A.pilihTanggal('ps_sampai', rentangPesanan.sampai, 'Sampai') +
      '<button class="btn utama" id="ps_ok">Tampilkan</button><button class="btn" id="ps_minggu">Minggu depan</button><button class="btn" id="ps_cetak">Cetak</button></div></div><div id="ps_isi"><div class="kerangka"></div></div>';
    var ke = 0;
    function muat() {
      rentangPesanan = { dari: $('#ps_dari').value, sampai: $('#ps_sampai').value };
      var saya = ++ke;
      $('#ps_isi').innerHTML = '<div class="kerangka"></div><div class="kerangka"></div>';
      P.api('pesananBahan', rentangPesanan).then(function (r) { if (saya === ke && $('#ps_isi')) gambarPesanan($('#ps_isi'), r); }, function (e) { if (saya === ke && $('#ps_isi')) P.gagalMuat($('#ps_isi'), e, muat); });
    }
    $('#ps_ok').onclick = muat;
    $('#ps_minggu').onclick = function () { var sn = A.geser(A.senin(t), 7); $('#ps_dari').value = sn; $('#ps_sampai').value = A.geser(sn, 4); muat(); };
    $('#ps_cetak').onclick = function () { window.print(); };
    muat();
  }
  function gambarPesanan(w, r) {
    if (!r.hari.length) { w.innerHTML = P.kosong('Belum ada menu pada rentang ini', 'Pesanan bahan muncul setelah menu harian ditetapkan oleh Pengawas Gizi.'); return; }
    var stMenu = { DRAF: ['Rencana (belum disetujui)', 'kuning'], DIAJUKAN: ['Diajukan', 'kuning'], DISETUJUI: ['Menu disetujui', 'hijau'] };
    var jml = function (v) { return A.angka(v, 2); };
    var h = '<div class="kartu pesan-kepala"><b>Pesanan bahan ' + esc(r.sppg || '') + '</b><span class="kecil mute">' + esc(P.tglIndo(r.dari)) + ' – ' + esc(P.tglIndo(r.sampai)) + (r.pemasok ? ' · untuk ' + esc(r.pemasok) : '') +
      '</span><p class="kecil mute" style="margin:6px 0 0">Kebutuhan dihitung dari menu × jumlah porsi kecil dan besar hari itu (sudah termasuk cadangan). "Dipesan" adalah jumlah yang diminta SPPG.</p></div>';
    h += r.hari.map(function (d) {
      var st = stMenu[d.status] || [d.status, ''];
      return '<div class="kartu hari-pesan" data-t="' + esc(d.tanggal) + '"><div class="baris antara"><div><b>' + esc(d.hari) + ', ' + esc(P.tglIndo(d.tanggal)) + '</b>' +
        '<div class="kecil mute">Porsi kecil ' + d.porsi.kecil.toLocaleString('id-ID') + ' · besar ' + d.porsi.besar.toLocaleString('id-ID') + '</div></div>' + A.lencana(st[0], st[1]) + '</div>' +
        '<div class="hid-pesan">' + d.hidangan.map(function (x) { return '<span><small>' + esc(namaKomp(x.komponen)) + '</small>' + esc(x.nama) + '</span>'; }).join('') + '</div>' +
        A.tabel(['Bahan', 'Satuan', 'Kebutuhan', 'Dipesan', 'Untuk'], d.bahan.map(function (b) {
          var ps = b.pesan === null ? jml(b.butuh) : jml(b.pesan);
          return [esc(b.nama) + (b.catatan ? '<div class="kecil mute">' + esc(b.catatan) + '</div>' : ''), esc(b.satuan), jml(b.butuh),
            r.kelola ? '<input class="in-pesan" inputmode="decimal" data-b="' + esc(b.bahan_id) + '" value="' + (b.pesan === null ? '' : esc(String(b.pesan))) + '" placeholder="' + jml(b.butuh) + '">' : '<b>' + ps + '</b>',
            '<span class="kecil mute">' + esc(b.untuk.join(', ')) + '</span>'];
        }), { rapat: true, kosong: 'Resep hidangan hari ini belum punya bahan.' }) +
        (r.kelola ? '<div class="baris tanpa-cetak" style="justify-content:flex-end;margin-top:8px"><span class="kecil mute">Kosongkan "Dipesan" bila sama dengan kebutuhan.</span><button class="btn simpan-pesan">Simpan pesanan</button></div>' : '') + '</div>';
    }).join('');
    h += '<div class="kartu"><h2>Total ' + esc(P.tglIndo(r.dari)) + ' – ' + esc(P.tglIndo(r.sampai)) + '</h2>' + A.tabel(['Bahan', 'Satuan', 'Kebutuhan', 'Dipesan'], r.total.map(function (b) {
      return [esc(b.nama), esc(b.satuan), jml(b.butuh), '<b>' + jml(b.pesan) + '</b>'];
    }), { rapat: true }) + '</div>';
    w.innerHTML = h;
    $$('.simpan-pesan', w).forEach(function (btn) {
      btn.onclick = function () {
        var kartu = btn.closest('.hari-pesan'), b = this;
        var baris = $$('.in-pesan', kartu).map(function (i) { return { bahan_id: i.dataset.b, jumlah: i.value.trim() === '' ? '' : Number(i.value.replace(',', '.')) }; });
        P.sibuk(b, true);
        P.api('pesananSimpan', { tanggal: kartu.dataset.t, baris: baris }).then(function () { P.sibuk(b, false); P.toast('Pesanan tersimpan.'); }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
    });
  }

  // ---------- Invoice & nota pemasok (disimpan di folder Google Drive) ----------
  var ST_NOTA = { BARU: ['Baru', 'biru'], DIPERIKSA: ['Diperiksa', 'hijau'], DITOLAK: ['Ditolak', 'merah'] };
  function gNota(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('notaDaftar', {}).then(function (r) {
      var form = '<div class="kartu"><h2>Unggah invoice / nota</h2><p class="kecil mute">Foto atau PDF. Berkas langsung tersimpan di folder Google Drive SPPG.</p>' +
        (r.semua ? A.pilihSelect('nt_pm', 'Pemasok', r.pemasok, '', 'Pilih pemasok') : '') +
        '<div class="baris">' + A.pilihTanggal('nt_t', A.tglLokal(), 'Tanggal nota') + '<label class="f mini"><span>Nomor invoice/nota</span><input id="nt_no" placeholder="mis. INV/2027/001"></label>' +
        '<label class="f mini"><span>Nominal (Rp)</span><input id="nt_rp" inputmode="numeric" placeholder="opsional"></label></div>' +
        '<label class="f"><span>Keterangan</span><input id="nt_ket" placeholder="mis. Sayur & buah 6–8 Januari"></label>' +
        '<label class="f"><span class="wajib">Berkas</span><input id="nt_f" type="file" accept="image/*,application/pdf"></label>' +
        '<div class="baris" style="justify-content:flex-end"><button class="btn utama" id="nt_kirim">Unggah</button></div></div>';
      var daftar = '<div class="kartu"><div class="baris antara"><h2 style="margin:0">' + (r.semua ? 'Semua nota pemasok' : 'Nota saya') + '</h2>' +
        (r.folder ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(r.folder) + '">Buka folder Drive</a>' : '') + '</div>' +
        A.tabel((r.semua ? ['Tanggal', 'Pemasok'] : ['Tanggal']).concat(['Nomor', 'Nominal', 'Status', 'Berkas']).concat(r.periksa ? [''] : []), r.baris.map(function (x) {
          var st = ST_NOTA[x.status] || [x.status, ''];
          return [esc(P.tglIndo(x.tanggal))].concat(r.semua ? [esc(x.pemasok)] : []).concat([esc(x.nomor || '-') + (x.keterangan ? '<div class="kecil mute">' + esc(x.keterangan) + '</div>' : ''),
            x.nominal ? A.rp(x.nominal) : '-', A.lencana(st[0], st[1]) + (x.catatan_periksa ? '<div class="kecil mute">' + esc(x.catatan_periksa) + '</div>' : ''),
            x.url ? '<a target="_blank" rel="noopener" href="' + esc(x.url) + '">Lihat</a>' : '-'])
            .concat(r.periksa ? ['<button class="btn kecil nt-ok" data-id="' + esc(x.id) + '">Sesuai</button> <button class="btn kecil nt-tolak" data-id="' + esc(x.id) + '">Tolak</button>'] : []);
        }), { rapat: true, kosong: 'Belum ada nota.' }) + '</div>';
      w.innerHTML = form + daftar;
      $('#nt_kirim').onclick = function () {
        var b = this, f = $('#nt_f').files[0];
        if (!f) return P.galat({ pesan: 'Pilih foto atau PDF nota.' });
        P.sibuk(b, true);
        var baca = /^image\//.test(f.type) ? A.gambarKeDataUrl(f, { maksSisi: 2000, maksPanjang: 2500000 }).then(function (d) { return { data: d, mime: d.slice(5, d.indexOf(';')) }; })
          : new Promise(function (ok, gagal) { if (f.type !== 'application/pdf') return gagal(new Error('Berkas harus foto atau PDF.')); if (f.size > 7000000) return gagal(new Error('PDF terlalu besar (maks. 7 MB).'));
              var rd = new FileReader(); rd.onload = function () { ok({ data: String(rd.result), mime: 'application/pdf' }); }; rd.onerror = function () { gagal(new Error('Berkas tidak bisa dibaca.')); }; rd.readAsDataURL(f); });
        baca.then(function (x) {
          return P.api('notaUnggah', { pemasok_id: r.semua ? $('#nt_pm').value : '', tanggal: $('#nt_t').value, nomor: $('#nt_no').value, nominal: $('#nt_rp').value.replace(/\D/g, ''),
            keterangan: $('#nt_ket').value, berkas: { nama: f.name, mime: x.mime, data: x.data } });
        }).then(function () { P.toast('Nota terunggah ke Google Drive.'); gNota(w); }, function (e) { P.sibuk(b, false); P.galat({ pesan: e.pesan || e.message }); });
      };
      var putus = function (status) { return function () {
        var id = this.dataset.id, cat = status === 'DITOLAK' ? prompt('Alasan ditolak:') : '';
        if (status === 'DITOLAK' && cat === null) return;
        P.api('notaPeriksa', { id: id, status: status, catatan: cat || '' }).then(function () { P.toast('Status nota diperbarui.'); gNota(w); }, P.galat);
      }; };
      $$('.nt-ok', w).forEach(function (x) { x.onclick = putus('DIPERIKSA'); });
      $$('.nt-tolak', w).forEach(function (x) { x.onclick = putus('DITOLAK'); });
    }, function (e) { P.gagalMuat(w, e, function () { gNota(w); }); });
  }

  /** Admin: akun masuk untuk pemasok supaya bisa melihat pesanan dan mengunggah nota. */
  function gAkunPemasok(w) {
    if (P.hak('ORANG').cakupan !== 'SEMUA') return;
    P.api('daftar', { entitas: 'PEMASOK' }).then(function (r) {
      var pm = r.baris.filter(function (x) { return x.status === 'AKTIF'; });
      if (!pm.length) return;
      w.innerHTML = '<div class="kartu"><h2>Akun pemasok</h2><p class="kecil mute">Pemasok masuk dengan nomor HP untuk melihat pesanan bahan per hari dan mengunggah invoice/nota.</p><div class="baris">' +
        A.pilihSelect('pa_pm', 'Pemasok', pm.map(function (x) { return [x.id, x.nama]; }), pm[0].id) +
        '<label class="f mini"><span>Nama kontak</span><input id="pa_nama"></label><label class="f mini"><span>Nomor HP</span><input id="pa_hp" inputmode="tel"></label>' +
        '<button class="btn utama" id="pa_buat">Buat akun</button></div></div>';
      var isi = function () { var x = pm.filter(function (y) { return y.id === $('#pa_pm').value; })[0] || {}; $('#pa_hp').value = x.hp || ''; $('#pa_nama').value = x.nama || ''; };
      $('#pa_pm').onchange = isi; isi();
      $('#pa_buat').onclick = function () {
        var b = this; P.sibuk(b, true);
        P.api('pemasokAkun', { pemasok_id: $('#pa_pm').value, nama: $('#pa_nama').value, hp: $('#pa_hp').value }).then(function (h) {
          P.sibuk(b, false);
          P.lembar({ judul: 'Akun pemasok dibuat', isi: '<p>Masuk dengan nomor HP <b>' + esc(P.hpTampil(h.login)) + '</b> dan kata sandi sementara:</p><p style="font-size:24px;font-weight:800;letter-spacing:.08em">' + esc(h.sandiSementara) +
            '</p><p class="kecil mute">Sampaikan langsung ke pemasok. Kata sandi ini wajib diganti saat pertama masuk.</p>' });
        }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
    }, function () {});
  }

  function gStok(w, s) {
    var q = '';
    var tipis = s.baris.filter(function (x) { return x.menipis; }).length, ked = s.baris.filter(function (x) { return x.hampirKedaluwarsa; }).length;
    w.innerHTML = '<div class="angka4" style="margin-bottom:12px"><div class="kartu"><div class="angka">' + s.baris.length + '</div><span class="mute">Bahan tercatat</span></div><div class="kartu"><div class="angka">' + tipis + '</div><span class="mute">Menipis</span></div><div class="kartu"><div class="angka">' + ked + '</div><span class="mute">Hampir kedaluwarsa</span></div></div>' +
      '<div class="cari"><input id="gs_q" type="search" placeholder="Cari bahan…" aria-label="Cari"></div><div id="gs_t"></div>';
    function gambar() {
      $('#gs_t').innerHTML = A.tabel(['Bahan', 'Stok', 'Minimum', 'Terakhir', 'Keterangan'], s.baris.filter(function (x) { return !q || x.nama.toLowerCase().indexOf(q) >= 0; }).map(function (x) {
        return [esc(x.nama), '<b>' + A.angka(x.stok, 2) + '</b> ' + esc(x.satuan), x.stok_min ? A.angka(x.stok_min, 2) : '-', P.tglIndo(x.terakhir), (x.menipis ? A.lencana('Menipis', 'kuning') : '') + (x.hampirKedaluwarsa ? A.lencana('Kedaluwarsa ' + P.tglIndo(x.kedaluwarsa), 'merah') : '')];
      }), { kosong: 'Belum ada catatan stok. Catat barang masuk di tab Catat keluar-masuk.' });
    }
    $('#gs_q').oninput = function () { q = this.value.toLowerCase(); gambar(); };
    gambar();
  }
  function gCatat(w, s) {
    var diri = P.hak('GUDANG').cakupan === 'DIRI';
    var jenis = diri ? [['KELUAR', 'Bon bahan keluar']] : [['MASUK', 'Barang masuk (terima)'], ['KELUAR', 'Bon bahan keluar'], ['RETUR', 'Retur ke pemasok'], ['OPNAME', 'Hitung stok (opname)']];
    var rows = [{ bahan_id: '', jumlah: '', harga: '', kedaluwarsa: '' }];
    var opsi = s.bahan.map(function (b) { return '<option value="' + esc(b.id) + '">' + esc(b.nama) + ' (' + esc(b.satuan) + ')</option>'; }).join('');
    w.innerHTML = '<div class="kartu"><div class="baris">' + A.pilihSelect('gc_j', 'Jenis', jenis, jenis[0][0]) + A.pilihTanggal('gc_t', A.tglLokal()) +
      (diri ? '' : A.pilihSelect('gc_p', 'Pemasok', s.pemasok, '', '— tanpa pemasok —')) + '<label class="f mini"><span>Jam</span><input type="time" id="gc_jam" value="' + new Date().toTimeString().slice(0, 5) + '"></label></div>' +
      '<div class="baris" id="gc_ambil"><label class="f mini" style="flex:1"><span>Diambil oleh</span><input id="gc_nm" value="' + esc(s.saya || '') + '"></label>' + A.pilihSelect('gc_dv', 'Divisi', s.divisi || [], '', '— pilih divisi —') + '</div><div id="gc_r"></div><button class="btn kecil" id="gc_tb">' + P.ikon('tambah') + ' Baris</button>' +
      '<label class="f" style="margin-top:10px"><span>Catatan</span><input id="gc_c" placeholder="mis. nomor nota"></label><div class="baris" style="justify-content:flex-end"><button class="btn utama" id="gc_s">Simpan</button></div></div>';
    function baca() { $$('#gc_r .baris-bahan').forEach(function (r) { var i = Number(r.dataset.i); $$('[data-k]', r).forEach(function (e) { rows[i][e.dataset.k] = e.value; }); }); }
    function gambar() {
      var j = $('#gc_j').value;
      $('#gc_ambil').hidden = j !== 'KELUAR';
      $('#gc_r').innerHTML = rows.map(function (r, i) {
        return '<div class="baris-bahan gc-baris' + (j === 'MASUK' ? ' gc-masuk' : '') + '" data-i="' + i + '"><select data-k="bahan_id" aria-label="Bahan"><option value="">Pilih bahan</option>' + opsi.replace('value="' + esc(r.bahan_id) + '"', 'value="' + esc(r.bahan_id) + '" selected') + '</select>' +
          '<input data-k="jumlah" inputmode="decimal" placeholder="' + (j === 'OPNAME' ? 'stok nyata' : 'jumlah') + '" value="' + esc(r.jumlah) + '" aria-label="Jumlah">' +
          (j === 'MASUK' ? '<input data-k="harga" inputmode="numeric" placeholder="harga/satuan" title="Harga per satuan" value="' + esc(r.harga) + '" aria-label="Harga per satuan"><label class="gc-ked"><span>Kedaluwarsa</span><input data-k="kedaluwarsa" type="date" value="' + esc(r.kedaluwarsa) + '" aria-label="Kedaluwarsa"></label>' : '') +
          '<button class="tombol-ikon" data-h="' + i + '" aria-label="Hapus baris">' + P.ikon('x') + '</button></div>';
      }).join('');
      $$('[data-h]', w).forEach(function (b) { b.onclick = function () { baca(); rows.splice(Number(b.dataset.h), 1); if (!rows.length) rows.push({}); gambar(); }; });
    }
    $('#gc_j').onchange = function () { baca(); gambar(); };
    $('#gc_tb').onclick = function () { baca(); rows.push({ bahan_id: '', jumlah: '' }); gambar(); };
    $('#gc_s').onclick = function () {
      baca();
      var b = this, j = $('#gc_j').value, p = $('#gc_p') ? $('#gc_p').value : '';
      var ambil = j === 'KELUAR', data = rows.filter(function (r) { return r.bahan_id && r.jumlah !== ''; }).map(function (r) { return { bahan_id: r.bahan_id, jenis: j, jumlah: r.jumlah, harga: r.harga, kedaluwarsa: r.kedaluwarsa, pemasok_id: p, catatan: $('#gc_c').value, jam: $('#gc_jam').value, pengambil: ambil ? $('#gc_nm').value : '', divisi_id: ambil ? $('#gc_dv').value : '' }; });
      if (!data.length) return P.toast('Isi bahan dan jumlah.', true);
      P.sibuk(b, true);
      P.api('mutasiSimpan', { tanggal: $('#gc_t').value, baris: data }).then(function (r) { P.toast(r.disimpan + ' baris tersimpan.'); location.hash = '#/gudang/stok'; }, function (e) { P.sibuk(b, false); P.galat(e); });
    };
    gambar();
  }
  function gRiwayat(w, s) {
    var J = { MASUK: ['Masuk', 'hijau'], KELUAR: ['Keluar', ''], RETUR: ['Retur', 'kuning'], OPNAME: ['Opname', 'biru'] };
    w.innerHTML = A.tabel(['Tanggal', 'Bahan', 'Jenis', 'Jumlah', 'Catatan'], s.mutasi.map(function (m) { return [P.tglIndo(m.tanggal), esc(m.bahan), A.lencana((J[m.jenis] || [m.jenis])[0], (J[m.jenis] || [])[1]), A.angka(m.jumlah, 2), esc(m.catatan || '')]; }), { kosong: 'Belum ada catatan.' });
  }
  function gHarga(w, s) {
    menuData(true).then(function (md) {
      var q = '';
      w.innerHTML = A.kepalaHal('Harga bahan', 'Harga terakhir per satuan beli. Dipakai untuk biaya per porsi dan perkiraan belanja. Harga dari barang masuk tercatat otomatis.') +
        '<div class="cari"><input id="gh_q" type="search" placeholder="Cari bahan…"></div><div class="daftar" id="gh_d"></div>';
      function gambar() {
        $('#gh_d').innerHTML = md.bahan.filter(function (b) { return !q || b.nama.toLowerCase().indexOf(q) >= 0; }).map(function (b) {
          return '<button class="item" data-b="' + esc(b.id) + '"><span class="t"><b>' + esc(b.nama) + '</b><span>per ' + esc(b.satuan_beli) + (b.harga_tanggal ? ' · ' + P.tglIndo(b.harga_tanggal) : '') + '</span></span><b>' + (b.harga == null ? '<span class="lencana kuning">belum ada</span>' : A.rp(b.harga)) + '</b></button>';
        }).join('');
        $$('[data-b]', w).forEach(function (x) { x.onclick = function () {
          var b = md.bahan.filter(function (y) { return y.id === x.dataset.b; })[0];
          P.lembar({ judul: 'Harga ' + b.nama, isi: '<label class="f"><span>Harga per ' + esc(b.satuan_beli) + ' (Rp)</span><input id="hh_h" inputmode="numeric" value="' + esc(b.harga || '') + '"></label>' + A.pilihTanggal('hh_t', A.tglLokal(), 'Berlaku tanggal') + A.pilihSelect('hh_p', 'Pemasok', s.pemasok, '', '—'),
            tombol: [{ label: 'Simpan', kelas: 'utama', klik: function (l, bt) { P.sibuk(bt, true); P.api('hargaSimpan', { bahan_id: b.id, harga: $('#hh_h', l.root).value, tanggal: $('#hh_t', l.root).value, pemasok_id: $('#hh_p', l.root).value }).then(function () { l.tutup(); MD = null; gHarga(w, s); P.toast('Harga tersimpan.'); }, function (e) { P.sibuk(bt, false); P.galat(e); }); } }] });
        }; });
      }
      $('#gh_q').oninput = function () { q = this.value.toLowerCase(); gambar(); };
      gambar();
    }, function (e) { P.gagalMuat(w, e, function () { gHarga(w, s); }); });
  }

  // ---------- Beranda: menu hari ini ----------
  P.BERANDA.push(function (b) {
    if (!b.menu) return '';
    return '<div class="kartu b-menu" style="margin-bottom:14px"><div class="baris antara"><h2 style="margin:0">Menu hari ini</h2><span class="kecil mute">' + (b.porsi ? b.porsi.kecil + ' kecil · ' + b.porsi.besar + ' besar' : '') + '</span></div>' +
      '<p style="margin:8px 0 4px">' + esc(Object.keys(b.menu.isi).map(function (k) { return b.menu.isi[k].nama; }).join(' · ')) + '</p>' + (P.hak('MENU').tingkat ? tabelGizi(b.menu) : '') + '</div>';
  });

  P.RUTE.menu = vMenu;
  P.RUTE.gudang = vGudang;
})(window.Portal);
