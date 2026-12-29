/* Portal SPPG — dijalankan paling awal (dipindah dari skrip sebaris di index.html pada 1.42 supaya Content-Security-Policy bisa melarang skrip sebaris). */
/* Tampilan pengguna diterapkan sebelum halaman tampil (tanpa kedip). Dipakai juga oleh app.js. */
window.__WARNA_AKSEN = { biru: '#1e40af', hijau: '#15803d', toska: '#0f766e', ungu: '#6d28d9', merahmuda: '#be185d', merah: '#b91c1c', oranye: '#c2410c', cokelat: '#92400e', abu: '#475569' };
window.__tampilan = function () {
  var g = function (k) { try { return localStorage.getItem('sppg.' + k) || ''; } catch (e) { return ''; } };
  var r = document.documentElement, d = r.dataset, t = g('tema');
  if (t === 'terang' || t === 'krem') d.theme = 'light'; else if (t === 'gelap' || t === 'hitam') d.theme = 'dark'; else delete d.theme;
  d.varian = t === 'hitam' || t === 'krem' ? t : '';
  var h = g('huruf'); d.huruf = /^(kecil|besar|sangat)$/.test(h) ? h : 'biasa';
  d.jenis = g('jenis') || 'jakarta'; d.padat = g('padat') === 'ya' ? 'ya' : 'tidak';
  d.sudut = g('sudut') || 'bulat'; d.kontras = g('kontras') === 'tinggi' ? 'tinggi' : 'biasa';
  d.gerak = g('gerak') === 'kurangi' ? 'kurang' : 'normal';
  var a = window.__WARNA_AKSEN[g('aksen')] || (/^#[0-9a-f]{6}$/i.test(g('aksen')) ? g('aksen') : '');
  if (a) { d.aksen = '1'; r.style.setProperty('--utama', a); r.style.setProperty('--utama-gelap', 'color-mix(in srgb,' + a + ' 55%,#000)'); }
  else { delete d.aksen; r.style.removeProperty('--utama-gelap'); }
  r.lang = g('bahasa') === 'en' ? 'en' : 'id';
};
window.__tampilan();
try { (function () { var l = localStorage.getItem('sppg.logoApp'); if (!l) return; ['icon', 'apple-touch-icon'].forEach(function (rel) { var e = document.querySelector('link[rel="' + rel + '"]'); if (e) { e.removeAttribute('type'); e.href = l; } }); })(); } catch (e) {}
try { if (localStorage.getItem('sppg.bahasa') === 'en') document.write('<script src="bahasa-en.js?v=' + (document.currentScript && document.currentScript.src.split('v=')[1] || '') + '"><\/script>'); } catch (e) {}
