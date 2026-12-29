/* Portal SPPG 1.43 — SIPANDAI (Sistem Informasi Pendamping AI): Tanya (8 spesialis), draf dokumen, riwayat & memori, usulan menu,
 * aturan otomatis, riset web, pengetahuan SOP, dan ikhtisar pemakaian untuk Admin. Semua data diambil server sesuai hak penanya;
 * jawaban AI ditampilkan sebagai teks biasa (di-escape). Tidak ada nama SPPG atau kunci di berkas ini. */
(function (P) {
  'use strict';
  var esc = P.esc, $ = P.$, $$ = P.$$, A = P.alat;
  var ST = null;
  function status(segar) { return ST && !segar ? Promise.resolve(ST) : P.api('sipandai', { aksi: 'status' }).then(function (s) { ST = s; return s; }); }
  // Markdown sederhana dari AI (judul, tebal, daftar) → HTML aman; teks sudah di-escape lebih dulu
  function teks(t) {
    var h = esc(t).replace(/\[(Data Portal|Dokumen internal[^\]]*|Pengetahuan umum AI|Web|Lampiran)\]/g, '<span class="ai-label">$1</span>');
    h = h.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/^#{1,4} +(.+)$/gm, '<b>$1</b>');
    h = h.replace(/^[ \t]*[-*•] +(.+)$/gm, '<li>$1</li>').replace(/(?:<li>.*<\/li>\n?)+/g, function (m) { return '<ul>' + m.replace(/\n/g, '') + '</ul>'; });
    return '<div class="ai-teks">' + h.replace(/\n{2,}/g, '<br><br>').replace(/\n/g, '<br>').replace(/<br>(<ul>)|(<\/ul>)<br>/g, '$1$2') + '</div>';
  }
  function halamanAsal() { return (sessionStorage.getItem('sip.asal') || '').replace(/^#\//, ''); }

  // ================= RUTE #/sipandai =================
  function vSipandai(main, sub) {
    main.innerHTML = '<div class="kerangka"></div>';
    status(true).then(function (s) {
      if (!s.aktif) { main.innerHTML = P.kosong('SIPANDAI belum aktif', P.S.sesi.admin ? 'Pilih penyedia dan isi kunci API di Pengaturan › Asisten AI.' : 'Admin perlu mengaktifkannya di Pengaturan.', P.S.sesi.admin ? '<a class="btn utama" href="#/pengaturan/ai">Atur asisten AI</a>' : ''); return; }
      if (!s.spesialis.length) { main.innerHTML = P.kosong('SIPANDAI belum dibuka untuk peran Anda', 'Hubungi Admin.'); return; }
      var tabs = [['tanya', 'Tanya']];
      if (!s.petugas) tabs.push(['draf', 'Buat draf']);
      if (s.usulMenu) tabs.push(['usulan', 'Usulan menu']);
      if (s.lihatOtomatis) tabs.push(['otomatis', 'Otomatis']);
      if (s.riset) tabs.push(['riset', 'Riset web']);
      tabs.push(['riwayat', 'Riwayat & memori']);
      if (s.pengetahuan) tabs.push(['pengetahuan', 'Pengetahuan']);
      sub = tabs.some(function (t) { return t[0] === sub; }) ? sub : 'tanya';
      main.innerHTML = '<div class="pg-judul"><h1>SIPANDAI</h1><p class="mute kecil">Pendamping AI Portal. Membaca data sesuai hak Anda, tidak bisa mengubah data, dan bisa keliru — periksa sebelum dipakai.</p></div>' + P.tabHtml(tabs, sub, 'sipandai') + '<div id="wadah"></div>';
      P.pasangTab(main);
      var w = $('#wadah');
      ({ tanya: vTanya, draf: vDraf, usulan: vUsulan, otomatis: vOtomatis, riset: vRiset, riwayat: vRiwayat, pengetahuan: vPengetahuan })[sub](w, s);
    }, function (e) { P.gagalMuat(main, e, function () { vSipandai(main, sub); }); });
  }
  P.RUTE.sipandai = vSipandai;

  // ----- Tanya (percakapan) -----
  var SESI = null;
  function pesanJawaban(r, el) {
    var d = document.createElement('div'); d.className = 'sip-jawab';
    d.innerHTML = '<div class="kecil mute sip-asal"><span>' + esc(r.namaSpesialis || 'SIPANDAI') + '</span><span>' + esc(r.model || '') + '</span></div>' + teks(r.teks) +
      '<div class="sip-sumber">' + (r.sumber || []).map(function (x) { return '<span class="chip kecil">' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<div class="baris" style="gap:6px;flex-wrap:wrap;margin-top:6px"><button class="btn kecil" data-u="1">Membantu</button><button class="btn kecil" data-u="-1">Kurang tepat</button><button class="btn kecil" data-salin="1">Salin</button></div>';
    el.appendChild(d);
    $$('[data-u]', d).forEach(function (b) { b.onclick = function () {
      var nilai = Number(b.dataset.u), kirim = function (kor) { P.api('sipandai', { aksi: 'umpan', log_id: r.log_id, nilai: nilai, koreksi: kor || '' }).then(function () { $$('[data-u]', d).forEach(function (x) { x.disabled = true; }); P.toast('Terima kasih, umpan balik tersimpan.'); }, P.galat); };
      if (nilai > 0) return kirim('');
      var l = P.lembar({ judul: 'Apa yang kurang tepat?', isi: '<label class="f"><span>Koreksi (opsional; dibaca Admin untuk memperbaiki SIPANDAI)</span><textarea id="sip_kor"></textarea></label>',
        tombol: [{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Kirim', kelas: 'utama', klik: function (y) { kirim($('#sip_kor').value); y.tutup(); } }] });
      return l;
    }; });
    $('[data-salin]', d).onclick = function () { try { navigator.clipboard.writeText(r.teks).then(function () { P.toast('Jawaban disalin.'); }); } catch (e) { P.toast('Salin manual dari layar.'); } };
    return d;
  }
  // ----- Kotak tanya bergaya aplikasi AI: [+] lampiran · ketik · spesialis · mikrofon · kirim -----
  var SVG = function (d, kelas) { return '<svg class="' + (kelas || 'sip-svg') + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>'; };
  var IK = { tambah: 'M12 5v14M5 12h14', mik: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM19 11a7 7 0 0 1-14 0M12 18v3', kirim: 'M12 19V5M5 12l7-7 7 7', henti: 'M7 7h10v10H7z',
    berkas: 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5', tutup: 'M6 6l12 12M18 6L6 18', turun: 'M6 9l6 6 6-6', baru: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z' };
  var TERIMA = 'image/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt';
  var MAKS = 5 * 1024 * 1024;
  function bacaBase64(file) { return new Promise(function (ok, gagal) { var r = new FileReader(); r.onload = function () { ok(String(r.result).replace(/^data:[^,]*,/, '')); }; r.onerror = function () { gagal(new Error('Berkas tidak bisa dibaca.')); }; r.readAsDataURL(file); }); }
  // Foto diperkecil ke JPEG ≤ 1600 px sebelum dikirim: hemat kuota data dan token, HEIC dari iPhone ikut menjadi JPEG.
  function kecilkanFoto(file) {
    return new Promise(function (ok) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var sk = Math.min(1, 1600 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
        cv.width = Math.round(img.width * sk); cv.height = Math.round(img.height * sk); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url); var d = cv.toDataURL('image/jpeg', 0.82);
        ok({ nama: file.name.replace(/\.[^.]+$/, '') + '.jpg', mime: 'image/jpeg', data: d.replace(/^data:[^,]*,/, ''), pratinjau: d });
      };
      img.onerror = function () { URL.revokeObjectURL(url); ok(null); };
      img.src = url;
    });
  }
  function kotakTanya(w, s, opsi) {
    opsi = opsi || {};
    var sp = s.spesialis.map(function (x) { return '<option value="' + esc(x.k) + '">' + esc(x.nama) + '</option>'; }).join('');
    var tbl = opsi.tombol || 'Kirim';
    w.innerHTML = '<div class="kartu sip-chat"><div id="sip_log" class="sip-log">' + (opsi.sapa ? '<p class="kecil mute">' + esc(opsi.sapa) + '</p>' : '') + '</div>' +
      '<div class="sip-komposer"><div class="sip-lampir" id="sip_lampir" hidden></div>' +
      '<textarea id="sip_q" rows="1" enterkeyhint="send" placeholder="' + esc(opsi.placeholder || 'Tanya SIPANDAI…') + '"></textarea>' +
      '<div class="sip-alat"><button type="button" class="sip-ikon" id="sip_tambah" aria-label="Lampirkan foto atau dokumen" title="Lampirkan foto atau dokumen">' + SVG(IK.tambah) + '</button>' +
      '<input type="file" id="sip_berkas" accept="' + TERIMA + '" hidden><span class="sip-sela"></span>' +
      '<label class="sip-pilih" title="Pilih spesialis"><select id="sip_sp" aria-label="Pilih spesialis"><option value="">Otomatis</option>' + sp + '</select>' + SVG(IK.turun, 'sip-panah') + '</label>' +
      '<button type="button" class="sip-ikon" id="sip_mik" aria-label="Bicara" title="Bicara" hidden>' + SVG(IK.mik) + '</button>' +
      '<button type="button" class="sip-kirim" id="sip_kirim" aria-label="' + esc(tbl) + '" title="' + esc(tbl) + '" disabled>' + SVG(IK.kirim) + '</button></div></div>' +
      '<div class="sip-bawah"><button type="button" class="sip-teks" id="sip_baru">' + SVG(IK.baru) + '<span>Percakapan baru</span></button><span class="kecil mute" id="sip_info"></span></div></div>';
    var log = $('#sip_log', w), q = $('#sip_q', w), b = $('#sip_kirim', w), lampir = $('#sip_lampir', w), inp = $('#sip_berkas', w), mik = $('#sip_mik', w), berkas = null;
    var segar = function () { b.disabled = b.classList.contains('sibuk') || (q.value.trim().length < 3 && !berkas); q.style.height = 'auto'; q.style.height = Math.min(q.scrollHeight, 160) + 'px'; };
    var tampilLampiran = function () {
      if (!berkas) { lampir.hidden = true; lampir.innerHTML = ''; segar(); return; }
      lampir.hidden = false;
      lampir.innerHTML = '<span class="sip-lampir-isi">' + (berkas.pratinjau ? '<img src="' + berkas.pratinjau + '" alt="">' : SVG(IK.berkas)) + '<span class="sip-lampir-nama">' + esc(berkas.nama) + '</span>' +
        '<button type="button" class="sip-ikon kecil" id="sip_buang" aria-label="Hapus lampiran" title="Hapus lampiran">' + SVG(IK.tutup) + '</button></span>' +
        '<span class="kecil mute">Lampiran dikirim ke penyedia AI apa adanya. Jangan unggah KTP, NIK, atau data penerima manfaat.</span>';
      $('#sip_buang', w).onclick = function () { berkas = null; inp.value = ''; tampilLampiran(); };
      segar();
    };
    $('#sip_tambah', w).onclick = function () { inp.click(); };
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var foto = /^image\//.test(f.type);
      (foto ? kecilkanFoto(f) : Promise.resolve(null)).then(function (hasil) {
        if (hasil) return hasil;
        if (f.size > MAKS) throw new Error('Lampiran terlalu besar (maksimal 5 MB).');
        return bacaBase64(f).then(function (d) { return { nama: f.name, mime: f.type || '', data: d }; });
      }).then(function (x) { if (x.data.length > MAKS * 4 / 3) throw new Error('Lampiran terlalu besar (maksimal 5 MB).'); berkas = x; tampilLampiran(); q.focus(); }, function (e) { inp.value = ''; P.toast(e.message || 'Lampiran gagal dibaca.'); });
    };
    // Suara → teks memakai fitur bawaan peramban (bila tersedia)
    var Rek = window.SpeechRecognition || window.webkitSpeechRecognition, rek = null;
    if (Rek) {
      mik.hidden = false;
      mik.onclick = function () {
        if (rek) { rek.stop(); return; }
        try {
          rek = new Rek(); rek.lang = P.bahasa && P.bahasa() === 'en' ? 'en-US' : 'id-ID'; rek.interimResults = true; rek.continuous = false;
          var awal = q.value ? q.value.replace(/\s*$/, ' ') : '';
          rek.onresult = function (e) { var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; q.value = awal + t; segar(); };
          rek.onerror = function (e) { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') P.toast('Izinkan mikrofon di pengaturan peramban untuk bertanya dengan suara.'); };
          rek.onend = function () { rek = null; mik.classList.remove('rekam'); mik.innerHTML = SVG(IK.mik); mik.setAttribute('aria-label', 'Bicara'); q.focus(); };
          rek.start(); mik.classList.add('rekam'); mik.innerHTML = SVG(IK.henti); mik.setAttribute('aria-label', 'Berhenti merekam');
        } catch (e) { rek = null; P.toast('Masukan suara tidak tersedia di peramban ini.'); }
      };
    }
    $('#sip_baru', w).onclick = function () { SESI = null; log.innerHTML = ''; berkas = null; inp.value = ''; tampilLampiran(); q.focus(); };
    var kirim = function () {
      var t = q.value.trim(); if (t.length < 3 && berkas) t = 'Jelaskan lampiran ini.'; if (t.length < 3 || b.classList.contains('sibuk')) return;
      var pilih = $('#sip_sp', w).value, lamp = berkas;
      $$('.sip-saran', log).forEach(function (z) { z.remove(); });
      var u = document.createElement('div'); u.className = 'sip-tanya';
      u.innerHTML = (lamp ? '<span class="sip-tanya-lampir">' + (lamp.pratinjau ? '<img src="' + lamp.pratinjau + '" alt="">' : SVG(IK.berkas)) + '<span>' + esc(lamp.nama) + '</span></span>' : '') + '<span class="sip-tanya-teks"></span>';
      u.lastChild.textContent = t; log.appendChild(u);
      q.value = ''; berkas = null; inp.value = ''; tampilLampiran();
      var tunggu = document.createElement('div'); tunggu.className = 'sip-tunggu'; tunggu.innerHTML = '<span></span><span></span><span></span>'; tunggu.setAttribute('aria-label', 'SIPANDAI sedang membaca data'); log.appendChild(tunggu); tunggu.scrollIntoView({ block: 'nearest' });
      b.classList.add('sibuk'); segar();
      var kirimData = { aksi: opsi.aksi || 'tanya', pertanyaan: t, spesialis: pilih, halaman: halamanAsal(), sesi: SESI, bahasa: P.bahasa ? P.bahasa() : 'id' };
      if (lamp) kirimData.berkas = { nama: lamp.nama, mime: lamp.mime, data: lamp.data };
      P.api('sipandai', Object.assign(kirimData, opsi.tambah ? opsi.tambah() : {})).then(function (r) {
        b.classList.remove('sibuk'); segar(); tunggu.remove(); SESI = r.sesi; var el = pesanJawaban(r, log); if (opsi.setelah) opsi.setelah(r, el); el.scrollIntoView({ block: 'nearest' });
      }, function (e) { b.classList.remove('sibuk'); segar(); tunggu.remove(); P.galat(e); });
    };
    b.onclick = kirim;
    q.oninput = segar;
    q.onkeydown = function (e) {
      var layarSentuh = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      if (e.key === 'Enter' && ((!layarSentuh && !e.shiftKey) || e.ctrlKey || e.metaKey)) { e.preventDefault(); kirim(); }
    };
    var awal = sessionStorage.getItem('sip.q'); if (awal) { sessionStorage.removeItem('sip.q'); q.value = awal; }
    segar();
    return { kirim: kirim };
  }
  function vTanya(w, s) {
    var contoh = s.petugas ? ['Jadwal saya minggu ini apa saja?', 'Berapa perkiraan insentif saya periode ini?', 'Kapan saya terakhir terlambat?'] :
      ['Apa yang harus saya bereskan minggu ini?', 'Divisi mana yang paling sering alfa bulan ini?', 'Bahan apa yang perlu dibeli untuk 3 hari ke depan?', 'Menu mana yang proteinnya di bawah target?', 'Instansi mana yang belum konfirmasi penerimaan?', 'Apa isi SOP pencucian ompreng?'];
    var k = kotakTanya(w, s, {}), log = $('#sip_log', w);
    // Saran pertanyaan di dalam percakapan kosong; hilang setelah pertanyaan pertama
    var x = document.createElement('div'); x.className = 'sip-saran';
    x.innerHTML = '<div class="sip-sapa"><b>Halo' + (function () { var o = (P.S.sesi && P.S.sesi.orang) || {}, n = o.panggilan || String(o.nama || '').split(' ')[0]; return n ? ', ' + esc(n) : ''; })() + '</b><span class="kecil mute">Tanyakan data dapur, lampirkan foto atau dokumen, atau pilih spesialis di sebelah tombol kirim.</span></div>' +
      contoh.slice(0, 4).map(function (c) { return '<button type="button" class="sip-saran-btn" data-contoh="' + esc(c) + '">' + esc(c) + '</button>'; }).join('');
    log.appendChild(x);
    $$('[data-contoh]', x).forEach(function (bt) { bt.onclick = function () { $('#sip_q', w).value = bt.dataset.contoh; k.kirim(); }; });
  }
  // ----- Buat draf -----
  function vDraf(w, s) {
    var bentuk = [['SURAT', 'Surat keluar'], ['NOTULEN', 'Notulen rapat'], ['LAPORAN', 'Laporan naratif'], ['PENGUMUMAN', 'Pengumuman']];
    var pilih = document.createElement('div'); pilih.className = 'baris'; pilih.style.cssText = 'gap:8px;flex-wrap:wrap;margin-bottom:10px';
    pilih.innerHTML = A.pilihSelect('sip_bentuk', 'Jenis draf', bentuk, 'SURAT');
    var isi = document.createElement('div'); w.innerHTML = ''; w.appendChild(pilih); w.appendChild(isi);
    kotakTanya(isi, s, { aksi: 'draf', tombol: 'Buat draf', placeholder: 'Mis.: surat ke kepala SD … tentang perubahan jam antar mulai 6 Januari', sapa: 'Draf memakai data Portal bila relevan. Periksa dan sunting sebelum dipakai; AI tidak menandatangani atau mengirim apa pun.',
      tambah: function () { return { bentuk: $('#sip_bentuk').value }; },
      setelah: function (r, el) {
        if ($('#sip_bentuk').value !== 'SURAT' || !s.suratKeluar) return;
        var b = document.createElement('button'); b.className = 'btn kecil utama'; b.textContent = 'Jadikan draf surat keluar'; b.style.marginTop = '6px'; el.appendChild(b);
        b.onclick = function () {
          var per = (/^Perihal:\s*(.+)$/m.exec(r.teks) || [])[1] || '';
          var l = P.lembar({ judul: 'Draf surat keluar', isi: P.fInput('sk_p', 'Perihal', per, { wajib: 1 }) + P.fInput('sk_t', 'Tujuan (Yth. …)', '', { wajib: 1 }) + P.fInput('sk_i', 'Isi surat', r.teks.replace(/^Perihal:.*\n?/m, '').trim(), { t: 'tp' }) +
            '<p class="kecil mute">Surat masuk ke Dokumen & Surat sebagai dokumen baru, lalu mengikuti alur tanda tangan biasa.</p>',
            tombol: [{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Buat surat', kelas: 'utama', klik: function (y, bt) {
              P.sibuk(bt, true); P.api('suratSimpan', { perihal: $('#f_sk_p').value.trim(), tujuan: $('#f_sk_t').value.trim(), isi: $('#f_sk_i').value, tanggal: A.tglLokal() })
                .then(function () { y.tutup(); P.toast('Draf surat dibuat. Lanjutkan di Dokumen & Surat.'); }, function (e) { P.sibuk(bt, false); P.galat(e); });
            } }] });
          return l;
        };
      } });
  }
  // ----- Usulan menu -----
  function vUsulan(w, s) {
    w.innerHTML = '<div class="kartu" style="margin-bottom:14px"><h2 style="margin-top:0">Usulan menu dari Bank Menu</h2><p class="kecil mute" style="margin:0 0 8px">SIPANDAI memilih hidangan yang sudah ada di Bank Menu (gizi & biaya dihitung Portal), menghindari pengulangan, dan memperhatikan rasa & sisa dari PIC. Menu yang diterapkan berstatus draf dan tetap melalui persetujuan biasa.</p>' +
      '<div class="baris" style="gap:8px;flex-wrap:wrap">' + A.pilihTanggal('us_d', '', 'Dari (kosong = Senin depan)') + A.pilihTanggal('us_s', '', 'Sampai (kosong = Jumat)') + '</div>' +
      '<label class="f"><span>Catatan untuk SIPANDAI (opsional)</span><input id="us_c" placeholder="mis. kurangi gorengan, tambah ikan"></label><button class="btn utama" id="us_buat">Buat usulan</button></div><div id="us_daftar"><div class="kerangka"></div></div>';
    var muat = function () { P.api('sipandai', { aksi: 'usulan' }).then(function (r) {
      $('#us_daftar', w).innerHTML = r.baris.length ? r.baris.map(function (u) {
        return '<div class="kartu lg-item"><div class="baris antara" style="gap:8px;flex-wrap:wrap"><b>' + esc(u.judul) + '</b>' + A.lencana(u.status === 'BARU' ? 'Baru' : u.status === 'DITERAPKAN' ? 'Diterapkan' : 'Ditolak', u.status === 'BARU' ? 'kuning' : u.status === 'DITERAPKAN' ? 'hijau' : '') + '</div>' +
          u.hari.map(function (h) { return '<div style="margin:8px 0"><b class="kecil">' + esc(A.namaHari(h.tanggal) + ', ' + P.tglIndo(h.tanggal)) + '</b><div class="kecil">' + esc(h.nama.join(' · ')) + '</div>' + (h.alasan ? '<div class="kecil mute">' + esc(h.alasan) + '</div>' : '') + '</div>'; }).join('') +
          (u.catatanAi ? '<p class="kecil mute">' + esc(u.catatanAi) + '</p>' : '') + (u.catatan ? '<p class="kecil">' + esc(u.catatan) + '</p>' : '') +
          (u.status === 'BARU' && r.bolehTerapkan ? '<div class="baris" style="gap:8px"><button class="btn utama kecil" data-terap="' + esc(u.id) + '">Terapkan sebagai draf menu</button><button class="btn kecil" data-tolak="' + esc(u.id) + '">Tolak</button></div>' : '') + '</div>';
      }).join('') : P.kosong('Belum ada usulan', 'Tekan Buat usulan untuk menyusun menu minggu depan.');
      $$('[data-terap]', w).forEach(function (b) { b.onclick = function () { P.konfirmasi('Terapkan usulan?', 'Menu pada tanggal-tanggal ini diisi sebagai DRAF (menu yang sudah disetujui tidak diubah). Pengawas Gizi tetap mengajukan dan Kepala menyetujui seperti biasa.', 'Terapkan').then(function (y) { if (!y) return; P.sibuk(b, true); P.api('sipandai', { aksi: 'terapkan', id: b.dataset.terap }).then(function (h) { P.toast(h.diterapkan.length + ' hari diterapkan' + (h.dilewati.length ? ', ' + h.dilewati.length + ' dilewati' : '') + '.'); muat(); }, function (e) { P.sibuk(b, false); P.galat(e); }); }); }; });
      $$('[data-tolak]', w).forEach(function (b) { b.onclick = function () { P.api('sipandai', { aksi: 'terapkan', id: b.dataset.tolak, tolak: true }).then(muat, P.galat); }; });
    }, function (e) { P.gagalMuat($('#us_daftar', w), e, muat); }); };
    $('#us_buat', w).onclick = function () { var b = this; P.sibuk(b, true); P.api('sipandai', { aksi: 'usulMenu', dari: $('#us_d', w).value, sampai: $('#us_s', w).value, catatan: $('#us_c', w).value }).then(function () { P.sibuk(b, false); muat(); }, function (e) { P.sibuk(b, false); P.galat(e); }); };
    muat();
  }
  // ----- Otomatis -----
  var JADWAL = [['HARIAN', 'Setiap hari'], ['MINGGUAN', 'Setiap minggu'], ['BULANAN', 'Setiap bulan']];
  function vOtomatis(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('sipandai', { aksi: 'otomatis' }).then(function (o) {
      w.innerHTML = '<div class="kartu" style="margin-bottom:14px"><div class="baris antara" style="gap:8px;flex-wrap:wrap"><h2 style="margin:0">Aturan otomatis</h2>' + (o.bolehUbah ? '<button class="btn utama kecil" id="ot_baru">' + P.ikon('tambah') + ' Aturan baru</button>' : '') + '</div>' +
        '<p class="kecil mute" style="margin:6px 0 8px">SIPANDAI menjalankan perintah terjadwal memakai hak pembuat aturan, lalu mengirim ringkasannya ke HP penerima. ' + (o.sakelar === 'YA' ? 'Sakelar otomatis: hidup.' : '<b>Sakelar otomatis mati</b> (Pengaturan › Semua pengaturan › AI_OTOMATIS).') + '</p>' +
        (o.aturan.length ? o.aturan.map(function (a) {
          var j = (JADWAL.filter(function (x) { return x[0] === a.jadwal; })[0] || [0, a.jadwal])[1] + (a.jadwal === 'MINGGUAN' ? ' (' + (A.HARI[Number(a.hari)] || '-') + ')' : a.jadwal === 'BULANAN' ? ' (tgl ' + a.hari + ')' : '') + ' ' + a.jam;
          return '<div class="lg-item" style="padding:8px 0;border-top:1px solid var(--garis)"><div class="baris antara" style="gap:6px;flex-wrap:wrap"><b>' + esc(a.nama) + '</b>' + A.lencana(a.aktif === 'YA' ? 'aktif' : 'mati', a.aktif === 'YA' ? 'hijau' : '') + '</div>' +
            '<div class="kecil mute">' + esc(j + ' · ' + a.spesialis + ' · ke ' + a.penerima + (a.terakhir ? ' · terakhir ' + a.terakhir.slice(5, 16) : '')) + '</div><div class="kecil">' + esc(a.perintah) + '</div>' +
            (o.bolehUbah ? '<div class="baris" style="gap:6px;margin-top:6px"><button class="btn kecil" data-jalan="' + esc(a.id) + '">Jalankan sekarang</button><button class="btn kecil" data-ubah="' + esc(a.id) + '">Ubah</button><button class="btn kecil" data-hapus="' + esc(a.id) + '">Hapus</button></div>' : '') + '</div>';
        }).join('') : '<p class="kecil mute">Belum ada aturan. Contoh: "Setiap Senin 06.30, ringkas kesiapan minggu ini untuk Kepala SPPG".</p>') + '</div>' +
        '<div class="kartu"><h2 style="margin-top:0">Hasil otomatis terakhir</h2>' + (o.laporan.length ? o.laporan.map(function (x) { return '<details style="margin:6px 0"><summary class="kecil"><b>' + esc(x.waktu.slice(5, 16)) + '</b> · ' + esc(x.pertanyaan.slice(0, 80)) + '</summary>' + teks(x.jawaban) + '</details>'; }).join('') : '<p class="kecil mute">Belum ada.</p>') + '</div>';
      var form = function (a) {
        a = a || { jadwal: 'MINGGUAN', hari: '1', jam: '06:30', spesialis: 'MANAJEMEN', penerima: 'KEPALA', aktif: 'YA' };
        var pen = String(a.penerima || '').split(',');
        P.lembar({ judul: a.id ? 'Ubah aturan' : 'Aturan otomatis baru', isi: P.fInput('ot_n', 'Nama', a.nama || '', { wajib: 1 }) +
          '<div class="baris" style="gap:8px;flex-wrap:wrap">' + A.pilihSelect('ot_j', 'Jadwal', JADWAL, a.jadwal) + '<label class="f mini"><span>Hari (1=Senin…7) / tanggal</span><input id="ot_h" value="' + esc(a.hari || '') + '" inputmode="numeric"></label><label class="f mini"><span>Jam</span><input type="time" id="ot_jam" value="' + esc(a.jam || '06:30') + '"></label></div>' +
          A.pilihSelect('ot_s', 'Spesialis', o.spesialis.map(function (x) { return [x.k, x.nama]; }), a.spesialis) + P.fInput('ot_p', 'Perintah untuk SIPANDAI', a.perintah || '', { t: 'tp', wajib: 1 }) +
          '<div class="f"><span>Penerima notifikasi</span><div class="baris" style="gap:6px;flex-wrap:wrap">' + o.peran.map(function (x) { return '<label class="chip"><input type="checkbox" data-pen="' + esc(x.k) + '"' + (pen.indexOf(x.k) >= 0 ? ' checked' : '') + '> ' + esc(x.nama) + '</label>'; }).join('') + '</div></div>' +
          A.pilihSelect('ot_a', 'Status', [['YA', 'Aktif'], ['TIDAK', 'Mati']], a.aktif),
          tombol: [{ label: 'Batal', klik: function (y) { y.tutup(); } }, { label: 'Simpan', kelas: 'utama', klik: function (y, b) {
            P.sibuk(b, true); P.api('sipandai', { aksi: 'aturanSimpan', id: a.id, nama: $('#f_ot_n').value, jadwal: $('#ot_j').value, hari: $('#ot_h').value, jam: $('#ot_jam').value, spesialis: $('#ot_s').value, perintah: $('#f_ot_p').value,
              penerima: $$('[data-pen]').filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.pen; }).join(','), aktif: $('#ot_a').value }).then(function () { y.tutup(); vOtomatis(w); }, function (e) { P.sibuk(b, false); P.galat(e); });
          } }] });
      };
      var bb = $('#ot_baru', w); if (bb) bb.onclick = function () { form(null); };
      $$('[data-ubah]', w).forEach(function (b) { b.onclick = function () { form(o.aturan.filter(function (x) { return x.id === b.dataset.ubah; })[0]); }; });
      $$('[data-hapus]', w).forEach(function (b) { b.onclick = function () { P.konfirmasi('Hapus aturan?', 'Aturan tidak dijalankan lagi.', 'Hapus', true).then(function (y) { if (y) P.api('sipandai', { aksi: 'aturanHapus', id: b.dataset.hapus }).then(function () { vOtomatis(w); }, P.galat); }); }; });
      $$('[data-jalan]', w).forEach(function (b) { b.onclick = function () { P.sibuk(b, true); P.api('sipandai', { aksi: 'aturanJalan', id: b.dataset.jalan }).then(function () { P.toast('Dijalankan; ringkasan dikirim ke penerima.'); vOtomatis(w); }, function (e) { P.sibuk(b, false); P.galat(e); }); }; });
    }, function (e) { P.gagalMuat(w, e, function () { vOtomatis(w); }); });
  }
  // ----- Riset web -----
  function vRiset(w) {
    w.innerHTML = '<div class="kartu"><h2 style="margin-top:0">Riset web</h2><p class="kecil mute" style="margin:0 0 8px">Mencari di internet lewat penyedia AI. Yang dikirim hanya pertanyaan Anda — tanpa data Portal. Periksa tautan sumbernya.</p>' +
      '<textarea id="rs_q" rows="2" placeholder="Mis.: aturan terbaru BGN tentang standar ompreng / harga rata-rata telur di Banten bulan ini"></textarea><button class="btn utama" id="rs_kirim" style="margin-top:8px">Cari</button><div id="rs_h"></div></div>';
    $('#rs_kirim', w).onclick = function () {
      var b = this, q = $('#rs_q', w).value.trim(); if (q.length < 5) return; P.sibuk(b, true);
      P.api('sipandai', { aksi: 'riset', pertanyaan: q }).then(function (r) {
        P.sibuk(b, false);
        $('#rs_h', w).innerHTML = '<div style="margin-top:12px">' + teks('[Web] ' + r.teks) + '</div>' + (r.sumber.length ? '<p class="kecil" style="margin:8px 0 4px"><b>Sumber</b></p><ul class="kecil">' + r.sumber.map(function (x) { return '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.judul) + '</a></li>'; }).join('') + '</ul>' : '<p class="kecil mute">Penyedia tidak mengirim tautan sumber; perlakukan jawaban sebagai belum terverifikasi.</p>');
      }, function (e) { P.sibuk(b, false); P.galat(e); });
    };
  }
  // ----- Riwayat & memori -----
  function vRiwayat(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('sipandai', { aksi: 'riwayat' }).then(function (r) {
      w.innerHTML = '<div class="kartu" style="margin-bottom:14px"><h2 style="margin-top:0">Memori saya</h2><p class="kecil mute" style="margin:0 0 8px">Hal yang selalu diingat SIPANDAI saat menjawab Anda (mis. "laporan pakai format yayasan"). Hanya Anda yang melihatnya. Jangan simpan NIK atau nomor HP.</p>' +
        (r.memori.length ? r.memori.map(function (m) { return '<div class="baris antara" style="gap:8px;padding:6px 0;border-top:1px solid var(--garis)"><span>' + esc(m.isi) + '<br><span class="kecil mute">sampai ' + esc(P.tglIndo(m.sampai)) + '</span></span><button class="btn kecil" data-lupa="' + esc(m.id) + '">Hapus</button></div>'; }).join('') : '') +
        '<div class="baris" style="gap:8px;margin-top:8px"><input id="mm_i" style="flex:1;min-width:0" placeholder="Tambah memori"><button class="btn" id="mm_t">Simpan</button></div></div>' +
        '<div class="kartu"><h2 style="margin-top:0">Riwayat</h2>' + (r.baris.length ? r.baris.map(function (x) { return '<details style="margin:6px 0"><summary class="kecil"><b>' + esc(String(x.waktu).slice(5, 16)) + '</b> · ' + esc(x.jenis + ' · ' + x.spesialis) + ' · ' + esc(String(x.pertanyaan).slice(0, 90)) + (x.umpan ? ' · ' + esc(x.umpan.toLowerCase()) : '') + '</summary>' + teks(x.jenis === 'USULAN' ? 'Usulan menu (lihat tab Usulan menu).' : x.jawaban) + '</details>'; }).join('') : '<p class="kecil mute">Belum ada.</p>') + '</div>';
      $('#mm_t', w).onclick = function () { var b = this; P.sibuk(b, true); P.api('sipandai', { aksi: 'ingat', isi: $('#mm_i', w).value }).then(function () { vRiwayat(w); }, function (e) { P.sibuk(b, false); P.galat(e); }); };
      $$('[data-lupa]', w).forEach(function (b) { b.onclick = function () { P.api('sipandai', { aksi: 'lupa', id: b.dataset.lupa }).then(function () { vRiwayat(w); }, P.galat); }; });
    }, function (e) { P.gagalMuat(w, e, function () { vRiwayat(w); }); });
  }
  // ----- Pengetahuan (Admin) -----
  function vPengetahuan(w) {
    w.innerHTML = '<div class="kerangka"></div>';
    P.api('sipandai', { aksi: 'pengetahuan' }).then(function (p) {
      w.innerHTML = '<div class="kartu"><h2 style="margin-top:0">Pengetahuan SOP & Juknis</h2><p class="kecil mute" style="margin:0 0 8px">SIPANDAI membaca teks dokumen di pustaka SOP (Mutu & Legalitas) supaya bisa menjawab "apa isi SOP …". Google Docs dibaca langsung; PDF dan Word dibaca lewat OCR Google Drive (salinan sementara langsung dihapus).</p>' +
        '<div class="angka4"><div><span class="kecil mute">Dokumen aktif</span><div class="angka">' + p.dokumen + '</div></div><div><span class="kecil mute">Sudah diindeks</span><div class="angka">' + p.terindeks + '</div></div><div><span class="kecil mute">Potongan teks</span><div class="angka">' + p.potongan + '</div></div><div><span class="kecil mute">Terakhir</span><div>' + esc(p.terakhir || '—') + '</div></div></div>' +
        '<div class="baris" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn utama" id="pg_i">Indeks dokumen baru</button><button class="btn" id="pg_u">Indeks ulang semua</button></div><div id="pg_h" class="kecil" style="margin-top:8px"></div></div>';
      var jalan = function (ulang, b) {
        P.sibuk(b, true); var gagal = [], total = 0;
        var satu = function (u) { return P.api('sipandai', { aksi: 'indeks', ulang: u }).then(function (r) { total += r.diindeks; gagal = gagal.concat(r.gagal); $('#pg_h', w).textContent = total + ' dokumen diindeks, sisa ' + r.sisa + '…'; return r.sisa > 0 && r.diindeks + r.gagal.length > 0 ? satu(false) : r; }); };
        satu(ulang).then(function () { P.sibuk(b, false); P.toast(total + ' dokumen diindeks.'); vPengetahuan(w); if (gagal.length) setTimeout(function () { var h = $('#pg_h', w); if (h) h.textContent = 'Tidak terbaca: ' + gagal.join('; '); }, 300); }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
      $('#pg_i', w).onclick = function () { jalan(false, this); };
      $('#pg_u', w).onclick = function () { var b = this; P.konfirmasi('Indeks ulang semua?', 'Indeks lama dihapus lalu semua dokumen dibaca ulang (beberapa menit).', 'Indeks ulang').then(function (y) { if (y) jalan(true, b); }); };
    }, function (e) { P.gagalMuat(w, e, function () { vPengetahuan(w); }); });
  }

  // ================= Tombol "Tanya SIPANDAI" di setiap halaman =================
  function tombolMengambang() {
    var ada = document.getElementById('sip_fab'), r = location.hash.replace(/^#\/?/, '').split('/')[0] || 'beranda';
    if (P.S.sesi && !ST && !tombolMengambang.coba) { tombolMengambang.coba = 1; status().then(tombolMengambang, function () {}); return; }
    if (!P.S.sesi || !ST || !ST.aktif || !ST.spesialis.length || r === 'sipandai' || r === 'masuk' || r === 'pengaturan') { if (ada) ada.remove(); return; }
    if (ada) return;
    var b = document.createElement('button'); b.id = 'sip_fab'; b.className = 'sip-fab'; b.type = 'button'; b.setAttribute('aria-label', 'Tanya SIPANDAI'); b.textContent = 'Tanya SIPANDAI';
    b.onclick = function () { sessionStorage.setItem('sip.asal', location.hash); location.hash = '#/sipandai/tanya'; };
    document.body.appendChild(b);
  }
  window.addEventListener('hashchange', function () { if (!/^#\/sipandai/.test(location.hash)) sessionStorage.setItem('sip.asal', location.hash); setTimeout(tombolMengambang, 50); });
  P.BERANDA.push(function (b) {
    if (!b.ai) return '';
    status(true).then(function () { tombolMengambang(); }, function () {});
    return '<a class="kartu" href="#/sipandai" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit;margin-bottom:14px">' + P.ikon('informasi') + '<div><b>Tanya SIPANDAI</b><div class="kecil mute">Tanya data dapur dengan bahasa sehari-hari, buat draf, usulan menu</div></div></a>';
  });

  // ================= Pengaturan › Asisten AI: ikhtisar & umpan balik (Admin) =================
  var asal = P.PENGATURAN.ai;
  if (asal) P.PENGATURAN.ai = [asal[0], function (w) {
    // Halaman dasar (m-laporan) menulis ulang wadahnya sendiri secara asinkron → beri wadah terpisah
    if (w.id === 'ai_dasar') return asal[1](w);
    w.innerHTML = '<div id="ai_dasar"></div><div id="ai_ikhtisar"></div>';
    asal[1](w.firstChild);
    var tambah = w.lastChild;
    Promise.all([P.api('sipandai', { aksi: 'ikhtisar' }), P.api('pengaturanBaca')]).then(function (x) {
      var k = x[0], nl = x[1].nilai || {}, v = function (kk, d) { return (nl[kk] || {}).nilai || d || ''; };
      tambah.innerHTML = '<div class="kartu" style="margin-top:14px"><h2 style="margin-top:0">Pemakaian ' + esc(k.bulan) + '</h2><div class="angka4"><div><span class="kecil mute">Permintaan</span><div class="angka">' + k.jumlah + '</div></div><div><span class="kecil mute">Token masuk/keluar</span><div>' + A.angka(k.tokenMasuk, 0) + ' / ' + A.angka(k.tokenKeluar, 0) + '</div></div>' +
        '<div><span class="kecil mute">Perkiraan biaya</span><div class="angka" style="font-size:20px">' + A.rp(k.biaya) + '</div><span class="kecil mute">' + (k.batasBiaya ? 'batas ' + A.rp(k.batasBiaya) : 'tanpa batas') + '</span></div><div><span class="kecil mute">Dinilai membantu</span><div class="angka">' + k.baik + '</div></div></div>' +
        '<p class="kecil mute">' + esc(Object.keys(k.perSpesialis).map(function (s) { return s + ' ' + k.perSpesialis[s].jumlah; }).join(' · ')) + '</p>' +
        '<h3>Kuota & biaya</h3><div class="baris" style="gap:8px;flex-wrap:wrap">' +
        ['AI_BATAS_PER_ORANG|Per pengelola/hari', 'AI_BATAS_PETUGAS|Per relawan/PIC/hari', 'AI_BATAS_BIAYA_BULAN|Batas biaya/bulan (Rp)', 'AI_HARGA_MASUK|Rp per 1 jt token masuk', 'AI_HARGA_KELUAR|Rp per 1 jt token keluar'].map(function (s) { var p = s.split('|'); return '<label class="f mini"><span>' + esc(p[1]) + '</span><input data-set="' + p[0] + '" inputmode="numeric" value="' + esc(v(p[0], '')) + '"></label>'; }).join('') +
        A.pilihSelect('ai_pt', 'Petugas boleh bertanya (relawan, PIC, pemasok, petugas absen)', [['YA', 'Ya'], ['TIDAK', 'Tidak']], v('AI_UNTUK_PETUGAS', 'YA')) + A.pilihSelect('ai_ot', 'Aturan otomatis', [['YA', 'Hidup'], ['TIDAK', 'Mati']], v('AI_OTOMATIS', 'YA')) + A.pilihSelect('ai_rs', 'Riset web', [['YA', 'Boleh'], ['TIDAK', 'Mati']], v('AI_RISET', 'YA')) + '</div>' +
        '<label class="f"><span>Aturan tambahan untuk SIPANDAI (satu per baris)</span><textarea id="ai_at" rows="3">' + esc(k.aturanTambahan) + '</textarea></label><button class="btn utama" id="ai_simpan2">Simpan kuota & aturan</button>' +
        (k.kurang.length ? '<h3>Jawaban yang dinilai kurang tepat</h3>' + k.kurang.map(function (x) { return '<details style="margin:6px 0"><summary class="kecil">' + esc(x.waktu.slice(5, 16) + ' · ' + x.spesialis + ' · ' + x.pertanyaan.slice(0, 80)) + '</summary><p class="kecil">' + esc(x.jawaban) + '</p>' + (x.koreksi ? '<p class="kecil"><b>Koreksi:</b> ' + esc(x.koreksi) + '</p><button class="btn kecil" data-jadikan="' + esc(x.koreksi) + '">Jadikan aturan tambahan</button>' : '') + '</details>'; }).join('') : '') + '</div>';
      $$('[data-jadikan]', tambah).forEach(function (b) { b.onclick = function () { var t = $('#ai_at', tambah); t.value = (t.value ? t.value + '\n' : '') + b.dataset.jadikan; t.focus(); }; });
      $('#ai_simpan2', tambah).onclick = function () {
        var b = this, nilai = { AI_ATURAN_TAMBAHAN: $('#ai_at', tambah).value.trim(), AI_UNTUK_PETUGAS: $('#ai_pt').value, AI_OTOMATIS: $('#ai_ot').value, AI_RISET: $('#ai_rs').value };
        $$('[data-set]', tambah).forEach(function (i) { nilai[i.dataset.set] = String(i.value).replace(/\D/g, '') || '0'; });
        P.sibuk(b, true); P.api('pengaturanSimpan', { nilai: nilai }).then(function () { P.sibuk(b, false); P.toast('Tersimpan.'); }, function (e) { P.sibuk(b, false); P.galat(e); });
      };
    }, function () { tambah.remove(); });
  }, asal[2]];
})(window.Portal);
