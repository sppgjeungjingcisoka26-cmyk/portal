/* Portal SPPG — Siklus menu berputar, kartu kerja hidangan (Juru Utama Masak), tugas harian, libur instansi, menu untuk orang tua. */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  var HARI = [['H-2', 'H-2 (dua hari sebelum)'], ['H-1', 'H-1 (sehari sebelum)'], ['H', 'Hari masak']];

  // ================= SIKLUS MENU =================
  A.vSiklus = function vSiklus(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('siklusDaftar', {}).then(function (r) {
      w.innerHTML = A.kepalaHal('Siklus menu', 'Siklus = urutan menu yang diulang-ulang (mis. 11 minggu). Tekan "Isi kalender menu", pilih tanggal mulai dan akhir (mis. 6 Jan – 31 Mar 2027); portal mengisi tab Kalender hari demi hari, melewati hari libur, dan tidak menimpa hari yang sudah berisi menu. Setiap hari tetap draf sampai disetujui.',
        r.boleh ? '<button class="btn utama" id="sk_b">' + P.ikon('tambah') + ' Siklus</button>' : '') +
        (r.siklus.length ? '<div class="daftar">' + r.siklus.map(function (x, i) {
          return '<div class="kartu"><div class="baris antara"><div><b>' + esc(x.nama) + '</b> ' + A.lencana(x.paket.length + ' hari', 'biru') + '<div class="kecil mute">Hari ke-1 jatuh pada ' + P.tglIndo(x.mulai) + ' · ' + x.paket.length + ' hari layanan lalu berulang</div></div>' +
            (r.boleh ? '<span class="baris" style="gap:6px"><button class="btn kecil" data-ubah="' + i + '">Ubah</button><button class="btn kecil utama" data-terap="' + i + '">Terapkan ke kalender</button></span>' : '') + '</div>' +
            '<ol class="siklus-urut">' + x.namaPaket.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ol></div>';
        }).join('') + '</div>' : P.kosong('Belum ada siklus', 'Buat paket menu dulu, lalu susun urutannya di sini.'));
      var b = $('#sk_b', w); if (b) b.onclick = function () { formSiklus(r, null); };
      $$('[data-ubah]', w).forEach(function (e) { e.onclick = function () { formSiklus(r, r.siklus[Number(e.dataset.ubah)]); }; });
      $$('[data-terap]', w).forEach(function (e) { e.onclick = function () { terapkan(r.siklus[Number(e.dataset.terap)]); }; });
    }, function (e) { P.gagalMuat(w, e, function () { vSiklus(w); }); });
    function formSiklus(r, x) {
      var urut = x ? x.paket.slice() : [];
      var l = P.lembar({ judul: x ? 'Ubah siklus' : 'Siklus baru', isi: '', tombol: [{ label: 'Batal', klik: function (k) { k.tutup(); } }, { label: 'Simpan', kelas: 'utama', klik: function (k, bt) {
        P.sibuk(bt, true);
        P.api('siklusSimpan', { id: x ? x.id : '', nama: $('#sf_n', k.root).value, mulai: $('#sf_m', k.root).value, paket: urut }).then(function () { k.tutup(); P.toast('Siklus tersimpan.'); vSiklus(w); }, function (e) { P.sibuk(bt, false); P.galat(e); });
      } }] });
      var nama = function (id) { return (r.paket.filter(function (p) { return p.id === id; })[0] || {}).nama || id; };
      function gambar() {
        var n = $('#sf_n', l.bd) ? $('#sf_n', l.bd).value : (x ? x.nama : ''), m = $('#sf_m', l.bd) ? $('#sf_m', l.bd).value : (x ? x.mulai : A.senin(A.geser(A.tglLokal(), 7)));
        l.bd.innerHTML = '<label class="f"><span class="wajib">Nama</span><input id="sf_n" value="' + esc(n) + '" placeholder="Mis. Siklus Semester Genap 2027"></label>' + A.pilihTanggal('sf_m', m, 'Hari ke-1 siklus') +
          '<h3>Urutan hari (' + urut.length + ')</h3><ol class="siklus-edit">' + urut.map(function (id, i) {
            return '<li><span>' + esc(nama(id)) + '</span><button class="tombol-ikon" data-naik="' + i + '" aria-label="Naik">↑</button><button class="tombol-ikon" data-hapus="' + i + '" aria-label="Hapus">' + P.ikon('x') + '</button></li>';
          }).join('') + '</ol><div class="baris" style="flex-wrap:nowrap"><select id="sf_p">' + r.paket.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.nama) + '</option>'; }).join('') + '</select><button class="btn" id="sf_t">Tambah</button></div>';
        $('#sf_t', l.bd).onclick = function () { urut.push($('#sf_p', l.bd).value); gambar(); };
        $$('[data-hapus]', l.bd).forEach(function (e) { e.onclick = function () { urut.splice(Number(e.dataset.hapus), 1); gambar(); }; });
        $$('[data-naik]', l.bd).forEach(function (e) { e.onclick = function () { var i = Number(e.dataset.naik); if (i > 0) { var t = urut[i]; urut[i] = urut[i - 1]; urut[i - 1] = t; gambar(); } }; });
      }
      gambar();
    }
    function terapkan(x) {
      var dari = A.senin(A.geser(A.tglLokal(), 7)), sampai = A.geser(dari, 27);
      var l = P.lembar({ judul: 'Isi kalender menu', isi: '<p class="kecil mute" style="margin-top:0">Pilih rentang tanggal di kalender menu yang akan diisi dari siklus "' + esc(x.nama) + '". Hasilnya bisa dilihat dan diubah di tab Kalender.</p><div class="baris">' + A.pilihTanggal('st_d', dari, 'Dari') + A.pilihTanggal('st_s', sampai, 'Sampai') + '<button class="btn" id="st_p" style="align-self:flex-end">Pratinjau</button></div><div id="st_h"></div>',
        tombol: [{ label: 'Batal', klik: function (k) { k.tutup(); } }, { label: 'Terapkan', kelas: 'utama', klik: function (k, bt) {
          P.sibuk(bt, true);
          P.api('siklusTerapkan', { id: x.id, dari: $('#st_d', k.root).value, sampai: $('#st_s', k.root).value }).then(function (h) { k.tutup(); P.toast(h.diisi + ' hari diisi sebagai draf, ' + h.dilewati + ' hari sudah punya menu.'); location.hash = '#/menu/kalender'; }, function (e) { P.sibuk(bt, false); P.galat(e); });
        } }] });
      function pratinjau() {
        $('#st_h', l.bd).innerHTML = '<div class="kerangka"></div>';
        P.api('siklusTerapkan', { id: x.id, dari: $('#st_d', l.bd).value, sampai: $('#st_s', l.bd).value, pratinjau: true }).then(function (h) {
          $('#st_h', l.bd).innerHTML = '<p class="kecil">' + h.diisi + ' hari akan diisi · ' + h.dilewati + ' hari sudah berisi menu (tidak diubah). Hari libur dilewati.</p>' +
            A.tabel(['Tanggal', 'Hari ke', 'Paket'], h.hari.map(function (y) { return [A.namaHari(y.tanggal).slice(0, 3) + ', ' + P.tglIndo(y.tanggal), y.ke, esc(y.paket)]; }), { rapat: 1 });
        }, function (e) { $('#st_h', l.bd).innerHTML = '<div class="pesan galat">' + esc(e.pesan) + '</div>'; });
      }
      $('#st_p', l.bd).onclick = pratinjau; pratinjau();
    }
  };

  // ================= KARTU KERJA HIDANGAN =================
  A.vKartuKerjaDaftar = function vKKD(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('menuData', {}).then(function (md) {
      var q = '';
      w.innerHTML = A.kepalaHal('Kartu kerja hidangan', 'Juru Utama Masak menulis sekali langkah kerja tiap hidangan per divisi. Saat hidangan itu dijadwalkan, tugas harian dibuat otomatis untuk setiap divisi dengan takaran sesuai porsi.') +
        '<div class="cari"><input id="kk_q" type="search" placeholder="Cari hidangan…"></div><div class="daftar" id="kk_d"></div>';
      function gambar() {
        $('#kk_d', w).innerHTML = md.hidangan.filter(function (h) { return !q || h.nama.toLowerCase().indexOf(q) >= 0; }).slice(0, 80).map(function (h) {
          return '<button class="item" data-h="' + esc(h.id) + '"><span class="inisial">' + P.ikon('menu') + '</span><span class="t"><b>' + esc(h.nama) + '</b><span>' + esc(h.komponen_nama || h.komponen || '') + '</span></span></button>';
        }).join('') || P.kosong('Tidak ada yang cocok', '');
        $$('[data-h]', w).forEach(function (b) { b.onclick = function () { A.kartuKerja(b.dataset.h); }; });
      }
      $('#kk_q', w).oninput = function () { q = this.value.toLowerCase(); gambar(); };
      gambar();
    }, function (e) { P.gagalMuat(w, e, function () { vKKD(w); }); });
  };
  A.kartuKerja = function (hid) {
    var l = P.lembar({ judul: 'Kartu kerja', isi: '<div class="kerangka"></div>' });
    P.api('kartuKerja', { hidangan_id: hid }).then(function (r) {
      var langkah = r.langkah.length ? r.langkah : [{ hari: 'H', jam: '', divisi_id: '', tugas: '' }];
      l.root.querySelector('h2').textContent = 'Kartu kerja · ' + r.hidangan.nama;
      var opsiDiv = function (v) { return '<option value="">Semua divisi</option>' + r.divisi.map(function (d) { return '<option value="' + esc(d.id) + '"' + (d.id === v ? ' selected' : '') + '>' + esc(d.nama) + '</option>'; }).join(''); };
      function baca() { langkah = $$('.kk-langkah', l.bd).map(function (e) { var o = {}; $$('[data-k]', e).forEach(function (i) { o[i.dataset.k] = i.value; }); return o; }); }
      function gambar() {
        l.bd.innerHTML = (r.boleh ? '' : '<p class="pesan info">Hanya Juru Utama Masak / Pengawas Gizi yang bisa mengubah.</p>') +
          langkah.map(function (x, i) {
            return '<div class="kartu kk-langkah"><div class="baris" style="flex-wrap:nowrap"><b>' + (i + 1) + '</b><select data-k="hari">' + HARI.map(function (h) { return '<option value="' + h[0] + '"' + (h[0] === x.hari ? ' selected' : '') + '>' + h[1] + '</option>'; }).join('') + '</select>' +
              '<input data-k="jam" type="time" value="' + esc(x.jam || '') + '" style="max-width:120px"></div>' +
              '<select data-k="divisi_id" style="margin-top:6px">' + opsiDiv(x.divisi_id) + '</select>' +
              '<input data-k="tugas" placeholder="Tugas, mis. Cuci dan potong ayam, rendam bumbu" value="' + esc(x.tugas || '') + '" style="margin-top:6px">' +
              '<div class="baris" style="margin-top:6px;flex-wrap:nowrap"><input data-k="takaran" inputmode="decimal" placeholder="Takaran per 100 porsi" value="' + esc(x.takaran || '') + '"><input data-k="satuan" placeholder="Satuan (kg, liter…)" value="' + esc(x.satuan || '') + '" style="max-width:130px"></div>' +
              '<input data-k="kritis" placeholder="Titik kritis (opsional), mis. suhu inti ≥ 75 °C" value="' + esc(x.kritis || '') + '" style="margin-top:6px"></div>';
          }).join('') + (r.boleh ? '<button class="btn" id="kk_t">+ Langkah</button>' : '') +
          '<label class="f" style="margin-top:12px"><span>Catatan evaluasi (muncul lagi saat hidangan ini berputar)</span><textarea id="kk_e" placeholder="Mis. ayam kurang empuk, ungkep 15 menit lebih lama">' + esc(r.hidangan.evaluasi) + '</textarea></label>';
        var t = $('#kk_t', l.bd); if (t) t.onclick = function () { baca(); langkah.push({ hari: 'H', tugas: '' }); gambar(); };
      }
      gambar();
      if (r.boleh) {
        var kk = document.createElement('div'); kk.className = 'kk';
        kk.innerHTML = '<button class="btn utama">Simpan kartu kerja</button>'; l.root.querySelector('.lembar').appendChild(kk);
        kk.firstChild.onclick = function () {
          baca(); var b = this; P.sibuk(b, true);
          P.api('kartuKerja', { hidangan_id: hid, langkah: langkah, evaluasi: $('#kk_e', l.bd).value }).then(function () { l.tutup(); P.toast('Kartu kerja tersimpan.'); }, function (e) { P.sibuk(b, false); P.galat(e); });
        };
      }
    }, function (e) { l.bd.innerHTML = '<div class="pesan galat">' + esc(e.pesan) + '</div>'; });
  };

  // ================= TUGAS HARI INI (Beranda) =================
  function gambarTugas(tempat, r) {
    if (!r.tugas.length) { tempat.remove(); return; }
    var sisa = r.tugas.filter(function (x) { return !x.selesai; }).length;
    tempat.innerHTML = '<div class="kartu tugas-hari"><div class="baris antara"><h2 style="margin:0">Tugas dapur hari ini</h2>' + A.lencana(sisa ? sisa + ' belum' : 'Semua selesai', sisa ? 'kuning' : 'hijau') + '</div>' +
      r.tugas.map(function (x) {
        return '<label class="tugas' + (x.selesai ? ' ok' : '') + '"><input type="checkbox" data-k="' + esc(x.kunci) + '"' + (x.selesai ? ' checked' : '') + '><span><b>' + esc(x.tugas) + '</b>' +
          '<small>' + esc([x.jam, x.divisi, x.hidangan + (x.hari !== 'H' ? ' (untuk ' + P.tglIndo(x.untuk) + ')' : ''), x.jumlah].filter(Boolean).join(' · ')) + '</small>' +
          (x.kritis ? '<small class="kritis">⚠ ' + esc(x.kritis) + '</small>' : '') + (x.evaluasi && x.hari === 'H' ? '<small class="evaluasi">Catatan: ' + esc(x.evaluasi) + '</small>' : '') +
          (x.selesai ? '<small class="oleh">✓ ' + esc(x.selesai.oleh) + ' ' + esc(x.selesai.waktu) + '</small>' : '') + '</span></label>';
      }).join('') + '</div>';
    $$('[data-k]', tempat).forEach(function (c) { c.onchange = function () {
      c.disabled = true;
      P.api('tugasTandai', { tanggal: r.tanggal, kunci: c.dataset.k, batal: !c.checked }).then(function () { return P.api('tugasHarian', {}); }).then(function (x) { gambarTugas(tempat, x); }, function (e) { c.disabled = false; c.checked = !c.checked; P.galat(e); });
    }; });
  }
  P.BERANDA.push(function (b) {
    setTimeout(function () { var t = $('#beranda_tugas'); if (t) (b && b.tugasHarian ? Promise.resolve(b.tugasHarian) : P.api('tugasHarian', {})).then(function (r) { gambarTugas(t, r); }, function () { t.remove(); }); }, 0);
    return '<div id="beranda_tugas" style="margin-bottom:14px"></div>';
  });

  // ================= LIBUR INSTANSI =================
  A.vLiburInstansi = function vLI(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('liburInstansi', {}).then(function (r) {
      w.innerHTML = A.kepalaHal('Libur dan kegiatan instansi', 'Isi libur semester, ujian, study tour, atau hari Posyandu tidak buka. Porsi hari itu otomatis 0 dan dapur tidak memasak untuk instansi tersebut.',
        P.bolehUbah('PENERIMA') ? '<button class="btn utama" id="li_t">' + P.ikon('tambah') + ' Libur</button>' : '') +
        (r.libur.length ? '<div class="daftar">' + r.libur.map(function (x) {
          return '<div class="item"><span class="inisial">' + P.ikon('jadwal') + '</span><span class="t"><b>' + esc(x.alasan) + '</b><span>' + esc(x.instansi) + ' · ' + P.tglIndo(x.dari) + (x.sampai !== x.dari ? ' – ' + P.tglIndo(x.sampai) : '') + '</span></span>' +
            (P.bolehUbah('PENERIMA') ? '<button class="tombol-ikon" data-h="' + esc(x.id) + '" aria-label="Hapus">' + P.ikon('x') + '</button>' : '') + '</div>';
        }).join('') + '</div>' : P.kosong('Belum ada libur tercatat', 'Libur nasional diatur dapur di Jadwal › Hari operasional.'));
      var t = $('#li_t', w); if (t) t.onclick = function () {
        P.lembar({ judul: 'Tambah libur instansi', isi: '<label class="f"><span class="wajib">Instansi</span><select id="lf_i">' + r.instansi.map(function (i) { return '<option value="' + esc(i.id) + '">' + esc(i.nama) + '</option>'; }).join('') + '</select></label>' +
          '<div class="baris">' + A.pilihTanggal('lf_d', A.tglLokal(), 'Dari') + A.pilihTanggal('lf_s', A.tglLokal(), 'Sampai') + '</div><label class="f"><span class="wajib">Alasan</span><input id="lf_a" placeholder="Libur semester, ujian, study tour…"></label>',
          tombol: [{ label: 'Batal', klik: function (l) { l.tutup(); } }, { label: 'Simpan', kelas: 'utama', klik: function (l, b) {
            P.sibuk(b, true);
            P.api('liburInstansi', { simpan: { instansi_id: $('#lf_i', l.root).value, dari: $('#lf_d', l.root).value, sampai: $('#lf_s', l.root).value, alasan: $('#lf_a', l.root).value } }).then(function () { l.tutup(); P.toast('Libur tersimpan. Porsi hari itu menjadi 0.'); vLI(w); }, function (e) { P.sibuk(b, false); P.galat(e); });
          } }] });
      };
      $$('[data-h]', w).forEach(function (b) { b.onclick = function () { P.api('liburInstansi', { hapus: b.dataset.h }).then(function () { vLI(w); }, P.galat); }; });
    }, function (e) { P.gagalMuat(w, e, function () { vLI(w); }); });
  };

  // ================= MENU UNTUK ORANG TUA (PIC) =================
  A.vMenuOrtu = function vMO(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('publik', {}).then(function (p) {
      var hari = (p.menu || []).filter(function (x) { return x.isi; });
      var teks = '*Menu Makan Bergizi Gratis minggu ini*\n' + ((p.sppg && p.sppg.nama) || '') + '\n\n' + hari.map(function (x) {
        return '*' + A.namaHari(x.tanggal) + ', ' + P.tglIndo(x.tanggal) + '*\n' + (Array.isArray(x.isi) ? x.isi : Object.keys(x.isi).map(function (k) { return x.isi[k].nama || x.isi[k]; })).map(function (n) { return '• ' + (n.nama || n); }).join('\n') +
          (x.besar && x.besar.energi ? '\nEnergi ±' + Math.round(x.besar.energi) + ' kkal · protein ' + Math.round(x.besar.protein) + ' g' : '');
      }).join('\n\n') + '\n\nSemoga sehat selalu 🙏';
      w.innerHTML = A.kepalaHal('Menu untuk orang tua', 'Bagikan menu minggu ini ke grup WhatsApp kelas atau Posyandu.') +
        (hari.length ? '<div class="kartu"><pre class="teks-bagi">' + esc(teks) + '</pre><div class="baris" style="justify-content:flex-end"><button class="btn" id="mo_s">Salin</button><a class="btn utama" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(teks) + '">Kirim ke WhatsApp</a></div></div>'
          : P.kosong('Menu minggu ini belum disetujui', 'Menu tampil di sini setelah disetujui Kepala SPPG.'));
      var s = $('#mo_s', w); if (s) s.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(teks) : Promise.reject()).then(function () { P.toast('Teks disalin.'); }, function () { P.toast('Salin manual dari kotak di atas.', true); }); };
    }, function (e) { P.gagalMuat(w, e, function () { vMO(w); }); });
  };
})(window.Portal);
