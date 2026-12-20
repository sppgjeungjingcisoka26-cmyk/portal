/* Server lokal: menyajikan situs + menjawab /api dengan Code.gs asli di tiruan Apps Script. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { buatDunia } = require('./gas');

function mulaiServer(port, opsi) {
  const W = buatDunia(opsi || {});
  const akar = fs.existsSync(path.join(__dirname, '..', 'situs')) ? path.join(__dirname, '..', 'situs') : path.join(__dirname, '..');
  const tipe = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.svg': 'image/svg+xml' };
  const srv = http.createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/api') {
      let b = '';
      req.on('data', c => { b += c; });
      req.on('end', () => {
        let j;
        try { j = W.doPost(JSON.parse(b)); } catch (e) { j = { ok: false, kode: 'X', pesan: String(e) }; }
        setTimeout(() => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(j)); }, 30);
      });
      return;
    }
    const u = decodeURIComponent(req.url.split('?')[0]);
    if (u === '/config.js') { res.writeHead(200, { 'Content-Type': 'application/javascript' }); return res.end("window.PORTAL_CONFIG={API_URL:'/api'};"); }
    const f = path.join(akar, u === '/' ? 'index.html' : u);
    if (!f.startsWith(akar) || !fs.existsSync(f)) { res.writeHead(404); return res.end('tidak ada'); }
    res.writeHead(200, { 'Content-Type': tipe[path.extname(f)] || 'text/plain' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(ok => srv.listen(port, () => ok({ srv, W })));
}
module.exports = { mulaiServer };
