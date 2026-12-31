/**
 * 1.48 — Dokumen jenis sertifikat dicetak berbentuk sertifikat (A4 mendatar, berbingkai, nama besar di tengah),
 * bukan berbentuk surat. Dipakai htmlDokumen_ dan tampilan dokumen di layar.
 */
function daftarSertifikat148_() {
  PENGATURAN_BAWAAN.SERTIFIKAT_WARNA = ['#1f3a6e', 'Sertifikat · warna utama bingkai dan judul (kode warna, mis. #1f3a6e)'];
  PENGATURAN_BAWAAN.SERTIFIKAT_AKSEN = ['#b8892b', 'Sertifikat · warna aksen garis emas (kode warna)'];
}

/** Dokumen dianggap sertifikat bila jenisnya mengandung SERTIFIKAT atau judulnya diawali "SERTIFIKAT". */
function adalahSertifikat_(dok) { return /SERTIFIKAT/i.test(String(dok && dok.jenis || '')) || /^\s*SERTIFIKAT\b/i.test(String(dok && dok.judul || '')); }

/** Memisahkan isi sertifikat: "Diberikan kepada / NAMA / uraian". */
function uraiSertifikat_(isi) {
  var baris = String(isi || '').replace(/\r/g, '').split('\n'), i = 0, pembuka = '', nama = '';
  while (i < baris.length && !baris[i].trim()) i++;
  if (i < baris.length && /^(diberikan|dianugerahkan|diserahkan)\s+kepada\b/i.test(baris[i].trim())) { pembuka = baris[i].trim(); i++; }
  while (i < baris.length && !baris[i].trim()) i++;
  if (pembuka && i < baris.length) { nama = baris[i].trim().replace(/\*\*/g, ''); i++; }
  return { pembuka: pembuka || 'Diberikan kepada', nama: nama, uraian: baris.slice(i).join('\n').trim() };
}

function warnaAman_(w, bawaan) { return /^#[0-9a-f]{3,8}$/i.test(String(w || '')) ? w : bawaan; }

function sertifikatHtml_(v) {
  var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var dok = v.dokumen, t = v.tampil || setelanDok_(dok.kode, dok.jenis), u = uraiSertifikat_(dok.isi);
  var W = warnaAman_(nilaiPengaturan_('SERTIFIKAT_WARNA'), '#1f3a6e'), G = warnaAman_(nilaiPengaturan_('SERTIFIKAT_AKSEN'), '#b8892b');
  var p = profilSppg_(), hd = {}; try { hd = ambilHd_(['logo-sppg', 'logo-yayasan', 'logo-bgn']); } catch (er) { diam_(er, 'sertifikat.logo'); }
  var kopS = setelanKop_();
  var logoKiri = kopS.logoBgn !== false ? (hd['logo-bgn'] || LOGO_BGN) : '';
  var logoKanan = kopS.logoSppg !== false ? (hd['logo-sppg'] || p.logo_url || '') : '';
  var logoYys = kopS.logoYayasan ? (hd['logo-yayasan'] || p.logo_yayasan_url || '') : '';
  var judul = String(dok.judul || 'SERTIFIKAT').trim().split('\n')[0], sub = judul.replace(/^\s*SERTIFIKAT\s*/i, '').trim();
  var ttd = (v.pihak || []).map(function (q) {
    return '<td style="width:' + Math.floor(100 / Math.max(v.pihak.length, 1)) + '%;text-align:center;vertical-align:bottom;padding:0 6mm">' +
      '<div style="height:24mm;white-space:nowrap">' + (q.gambar ? stempelHtml_(q.stempel, t.stempelMm, 24) + '<img src="' + q.gambar + '" style="height:22mm;vertical-align:middle">' : '') + '</div>' +
      '<div style="border-top:0.4mm solid ' + G + ';display:inline-block;min-width:55mm;padding-top:1.5mm"><b style="font-size:11pt">' + e(q.nama) + '</b><br><span style="font-size:9pt;color:#444">' + e(q.jabatan || q.sebagai) + '</span></div></td>';
  }).join('');
  var kota = String((v.sppg && v.sppg.alamat || '').split(',').slice(-2, -1)[0] || '').trim();
  var qr = '';
  if (t.verif !== 'TIDAK' && dok.kode) {
    var gbr = (t.verif === 'QR' || t.verif === 'KEDUANYA') && t.tautan ? qrGambar_(t.tautan, 3) : '';
    qr = '<table style="border-collapse:collapse"><tr>' + (gbr ? '<td style="padding-right:2mm"><img src="' + gbr + '" style="width:17mm;height:17mm"></td>' : '') +
      '<td style="font-size:7.5pt;color:#555;text-align:left;line-height:1.35">' + (t.verif !== 'QR' ? 'Kode verifikasi<br><b>' + e(dok.kode) + '</b>' : 'Pindai untuk<br>cek keaslian') + '</td></tr></table>';
  }
  var logo = function (src) { return src ? '<img src="' + e(src) + '" style="height:20mm;max-width:30mm">' : ''; };
  return '<html><head><meta charset="utf-8"><style>@page{size:A4 landscape;margin:0}body{margin:0;font-family:Georgia,"Times New Roman",serif;color:#1b1b1b}' +
    '.lembar{width:297mm;height:209mm;box-sizing:border-box;padding:8mm}.bingkai{height:100%;box-sizing:border-box;border:2.2mm solid ' + W + ';padding:1.6mm}' +
    '.dalam{height:100%;box-sizing:border-box;border:0.5mm solid ' + G + ';padding:6mm 16mm 5mm;text-align:center;position:relative}' +
    '.pita{font-family:Arial,sans-serif;letter-spacing:1.2mm;color:' + G + ';font-size:10pt;font-weight:bold}' +
    'p{margin:0 0 2.2mm;line-height:1.55}</style></head><body><div class="lembar"><div class="bingkai"><div class="dalam">' +
    '<table style="width:100%;border-collapse:collapse"><tr><td style="width:25%;text-align:left;vertical-align:middle">' + logo(logoKiri) + '</td>' +
    '<td style="text-align:center;vertical-align:middle;font-family:Arial,sans-serif"><div style="font-size:9pt;letter-spacing:0.6mm;color:#555">BADAN GIZI NASIONAL</div>' +
    '<div style="font-size:12pt;font-weight:bold;color:' + W + '">' + e(v.sppg && v.sppg.nama || '') + '</div>' + (v.sppg && v.sppg.yayasan ? '<div style="font-size:8.5pt;color:#555">' + e(v.sppg.yayasan) + '</div>' : '') + '</td>' +
    '<td style="width:25%;text-align:right;vertical-align:middle">' + logo(logoYys) + (logoYys && logoKanan ? '&nbsp;&nbsp;' : '') + logo(logoKanan) + '</td></tr></table>' +
    '<div style="margin-top:5mm;font-size:40pt;font-weight:bold;letter-spacing:3mm;color:' + W + ';line-height:1">SERTIFIKAT</div>' +
    (sub ? '<div class="pita" style="margin-top:2mm">' + e(sub.toUpperCase()) + '</div>' : '') +
    '<div style="font-family:Arial,sans-serif;font-size:9pt;color:#555;margin-top:2mm">Nomor: ' + e(dok.nomor) + '</div>' +
    '<div style="margin-top:6mm;font-size:12pt;font-style:italic">' + e(u.pembuka) + '</div>' +
    '<div style="margin:3mm auto 0;font-size:28pt;font-weight:bold;color:#111;display:inline-block;padding:0 8mm 1.5mm;border-bottom:0.6mm solid ' + G + '">' + e(u.nama || '') + '</div>' +
    '<div style="margin:5mm auto 0;max-width:210mm;font-size:12pt;text-align:center">' + String(u.uraian).split(/\n{2,}/).map(function (para) { return '<p>' + e(para.replace(/\n/g, ' ')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') + '</p>'; }).join('') + '</div>' +
    '<div style="font-family:Arial,sans-serif;font-size:10pt;margin-top:3mm">' + e(kota ? kota + ', ' : '') + e(dok.tanggal_panjang || '') + '</div>' +
    '<table style="width:100%;border-collapse:collapse;margin-top:1mm;font-family:Arial,sans-serif"><tr>' + ttd + '</tr></table>' +
    (qr ? '<div style="position:absolute;left:8mm;bottom:5mm">' + qr + '</div>' : '') +
    '</div></div></div></body></html>';
}

if (typeof SIAP_INTI_ !== 'undefined' && SIAP_INTI_) daftarSertifikat148_();
else { globalThis.ANTRE_MODUL_ = globalThis.ANTRE_MODUL_ || []; globalThis.ANTRE_MODUL_.push(daftarSertifikat148_); }
