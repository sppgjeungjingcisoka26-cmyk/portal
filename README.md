# Portal SPPG

Portal kerja dapur SPPG: menu dan gizi, relawan, jadwal, kehadiran, upah, penerima manfaat, dokumen, gudang.
Satu portal untuk SPPG mana pun. Nama SPPG, divisi, jabatan, shift, relawan, akun, peran, dan hak akses diatur dari aplikasi, bukan dari kode.

## Susunan
| Bagian | Isi |
| --- | --- |
| `index.html`, `app.js`, `style.css`, `manifest.json` | Tampilan (GitHub Pages) |
| `config.js` | Satu-satunya isian: alamat Web App Apps Script (`/exec`) |
| `server/Code.gs` | Satu-satunya berkas server (Google Apps Script) |
| `uji/` | Uji otomatis: Code.gs asli dijalankan di tiruan Apps Script |

## Pasang server (sekali)
1. Buka script.google.com → **Proyek baru**. Beri nama `Portal SPPG`.
2. Ganti isi `Code.gs` dengan isi `server/Code.gs`. Simpan.
3. Pilih fungsi `pasangPortal` → **Run** → izinkan akses. Fungsi ini membuat sendiri folder **Portal SPPG** di Google Drive, spreadsheet database, folder Cadangan dan Berkas, semua sheet, cadangan harian 23.30, dan **kode penyiapan** (lihat Execution log).
4. **Deploy → New deployment → Web app**. Execute as: *Me*. Who has access: *Anyone*. Salin alamat `/exec`.
5. Alamat `/exec` ditulis ke `config.js`.

## Pembaruan
- Server: tempel `Code.gs` baru → Deploy → Manage deployments → pensil → New version.
- Tampilan: berkas di repo ini; GitHub Pages terbit otomatis.

## Uji
`node uji/uji-server.js` (server). `node uji/uji-layar.js` (layar, butuh Playwright).

Versi 2026.12.20-1 · Tahap 1 Fondasi.
