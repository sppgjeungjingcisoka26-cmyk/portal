/* Layar pembuka memakai logo aplikasi terakhir (logo SPPG, atau logo BGN bila belum ada) yang tersimpan di HP. */
  try { (function () { var l = localStorage.getItem('sppg.logoApp'); if (l) { var i = document.getElementById('awal_logo'); i.src = l; i.className = 'logo-app'; } })(); } catch (e) {}
