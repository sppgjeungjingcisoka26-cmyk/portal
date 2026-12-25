/* Tiruan Apps Script (Spreadsheet, Properties, Cache, Lock, Utilities, ...) untuk menjalankan Code.gs asli di Node. */
'use strict';
const fs = require('fs');
const vm = require('vm');
const crypto = require('crypto');

function buatDunia(opsi) {
  opsi = opsi || {};
  const log = [];
  const terkirim = [];
  let jam = opsi.waktu ? new Date(opsi.waktu).getTime() : Date.now();

  class Range {
    constructor(sh, r, c, nr, nc) { Object.assign(this, { sh, r, c, nr, nc }); }
    getValues() {
      const out = [];
      for (let i = 0; i < this.nr; i++) {
        const row = [];
        for (let j = 0; j < this.nc; j++) { const v = (this.sh.data[this.r - 1 + i] || [])[this.c - 1 + j]; row.push(v === undefined ? '' : v); }
        out.push(row);
      }
      return out;
    }
    setValues(v) {
      if (v.length !== this.nr || v[0].length !== this.nc) throw new Error('ukuran setValues salah ' + v.length + 'x' + v[0].length + ' vs ' + this.nr + 'x' + this.nc);
      for (let i = 0; i < this.nr; i++) {
        while (this.sh.data.length < this.r + i) this.sh.data.push([]);
        for (let j = 0; j < this.nc; j++) {
          const val = v[i][j];
          if (typeof val === 'string' && /^=/.test(val)) throw new Error('RUMUS TERTULIS: ' + val);
          this.sh.data[this.r - 1 + i][this.c - 1 + j] = val;
        }
      }
      this.sh.ss.tulis++;
      return this;
    }
    setNumberFormat() { return this; }
    setFontWeight() { return this; }
    setValue(v) { return this.setValues([[v]]); }
    setFormula(f) { this.sh.rumus[this.r + ',' + this.c] = f; return this; }
    setNotes(n) { this.sh.catatan = n; return this; }
    setDataValidation(v) { this.sh.validasi.push({ r: this.r, c: this.c, nr: this.nr, v }); return this; }
    clearDataValidations() { return this; }
    clearContent() { for (let i = 0; i < this.nr; i++) { const row = this.sh.data[this.r - 1 + i]; if (row) for (let j = 0; j < this.nc; j++) if (this.c - 1 + j < row.length) row[this.c - 1 + j] = ''; } return this; }
    applyRowBanding() { const b = rantai(); this.sh.band.push(b); return b; }
    protect() { const p = rantai({ getDescription: () => '' }); this.sh.lindung.push(p); return p; }
  }
  // Objek berantai untuk metode format yang tidak perlu ditiru (setFontColor, setBackground, ...).
  function rantai(isi) {
    const o = Object.assign({}, isi || {});
    const px = new Proxy(o, { get: (t, k) => (k in t ? t[k] : (k === 'build' ? () => ({ dibangun: true }) : (typeof k === 'string' ? () => px : undefined))) });
    return px;
  }
  function denganRantai(obj) {
    return new Proxy(obj, { get: (t, k, r) => (k in t ? Reflect.get(t, k, r) : (typeof k === 'string' && /^(set|remove|clear|insert|hide|show|auto)/.test(k) ? function () { return r; } : undefined)) });
  }
  class Sheet {
    constructor(ss, nama) { this.ss = ss; this.nama = nama; this.data = []; this.maxR = 1000; this.maxC = 26; this.rumus = {}; this.validasi = []; this.band = []; this.lindung = []; this.grafik = []; return denganRantai(this); }
    getName() { return this.nama; }
    getRange(r, c, nr, nc) {
      nr = nr || 1; nc = nc || 1;
      if (r + nr - 1 > this.getMaxRows()) throw new Error('Rentang di luar batas lembar ' + this.nama + ': baris ' + (r + nr - 1) + ' > ' + this.getMaxRows());
      return denganRantai(new Range(this, r, c, nr, nc));
    }
    insertRowsAfter(r, n) { this.maxR = this.getMaxRows() + n; }
    insertColumnsAfter(c, n) { this.maxC = this.getMaxColumns() + n; }
    deleteRows(r, n) { this.data.splice(r - 1, n); this.maxR = this.getMaxRows() - n; }
    deleteColumns(c, n) { this.data.forEach(row => row && row.splice(c - 1, n)); this.maxC = Math.max(this.getMaxColumns() - n, 1); }
    getCharts() { return this.grafik.slice(); }
    removeChart(g) { this.grafik = this.grafik.filter(x => x !== g); }
    insertChart(g) { this.grafik.push(g); }
    newChart() { return rantai(); }
    getBandings() { return this.band.map(b => ({ remove: () => { this.band = this.band.filter(x => x !== b); } })); }
    getProtections() { return this.lindung.map(p => ({ getDescription: () => 'Portal SPPG lama', remove: () => { this.lindung = this.lindung.filter(x => x !== p); } })); }
    clear() { this.data = []; this.rumus = {}; }
    getDataRange() { return new Range(this, 1, 1, Math.max(this.getLastRow(), 1), Math.max(this.getLastColumn(), 1)); }
    getLastRow() { for (let i = this.data.length; i > 0; i--) if ((this.data[i - 1] || []).some(v => v !== '' && v !== undefined)) return i; return 0; }
    getLastColumn() { return this.data.reduce((m, r) => { let n = 0; (r || []).forEach((v, i) => { if (v !== '' && v !== undefined) n = i + 1; }); return Math.max(m, n); }, 0); }
    getMaxRows() { return Math.max(this.maxR, this.data.length); }
    getMaxColumns() { return Math.max(this.maxC, this.getLastColumn()); }
    setFrozenRows() {}
    appendRow(row) { if (this.getLastRow() + 1 > this.getMaxRows()) this.maxR++; this.getRange(this.getLastRow() + 1, 1, 1, row.length).setValues([row]); }
  }
  class Spreadsheet {
    constructor(id) { this.id = id || 'SS-UJI'; this.sheets = [new Sheet(this, 'Sheet1')]; this.tulis = 0; daftarSS[this.id] = this; }
    getId() { return this.id; }
    getUrl() { return 'https://docs.google.com/spreadsheets/d/' + this.id; }
    getSheetByName(n) { return this.sheets.find(s => s.nama === n) || null; }
    insertSheet(n) { const s = new Sheet(this, n); this.sheets.push(s); return s; }
    getSheets() { return this.sheets.slice(); }
    deleteSheet(s) { this.sheets = this.sheets.filter(x => x !== s); }
    setSpreadsheetTimeZone(z) { this.zona = z; }
    setActiveSheet(s) { this.aktif = s; return s; }
    moveActiveSheet(pos) { const s = this.aktif; this.sheets = this.sheets.filter(x => x !== s); this.sheets.splice(pos - 1, 0, s); }
  }
  const daftarSS = {};
  const ss = new Spreadsheet();

  const props = {};
  const dibuat = [];
  const folder = {};
  const fileSim = {};
  const akses = {};
  let nf = 0;
  function folderBaru(nama, induk) {
    const id = 'F' + (++nf);
    const f = { id, nama, induk, berkas: [], getId: () => id,
      createFile: blob => { const fid = 'FILE' + (++nf); fileSim[fid] = blob; f.berkas.push({ n: blob.nama, t: Date.now(), id: fid, m: blob.mime || 'application/pdf' }); return { getId: () => fid, getUrl: () => 'https://drive.google.com/file/d/' + fid }; }, getUrl: () => 'https://drive.google.com/drive/folders/' + id,
      createFolder: n => folderBaru(n, f), getName: () => nama, addViewer: e => { (akses[id] = akses[id] || { lihat: [], ubah: [] }).lihat.push(e); }, addEditor: e => { (akses[id] = akses[id] || { lihat: [], ubah: [] }).ubah.push(e); }, getFiles: () => { let i = 0; return { hasNext: () => i < f.berkas.length, next: () => { const b = f.berkas[i++]; return { getId: () => b.id, getMimeType: () => b.m || 'application/pdf', getName: () => b.n, getDateCreated: () => b.t, setTrashed() {} }; } }; } };
    folder[id] = f; dibuat.push('FOLDER:' + nama + (induk ? '<' + induk.nama : ''));
    return f;
  }
  const cache = {};
  const ctx = {
    console: { log: (...a) => log.push(a.join(' ')), error: (...a) => log.push('ERR ' + a.map(x => x && x.stack || x).join(' ')) },
    Logger: { log: (s) => log.push(String(s)) },
    SpreadsheetApp: { getActiveSpreadsheet: () => (opsi.mandiri ? null : ss), openById: (id) => {
      if (opsi.lain && opsi.lain[id]) { const L = opsi.lain[id]; return { getSheets: () => Object.keys(L).map(n => ({ getName: () => n, getDataRange: () => ({ getValues: () => L[n] }) })) }; }
      if (opsi.lain && /^TOLAK/.test(id)) throw new Error('Access denied');
      return daftarSS[id] || ss;
    }, newDataValidation: () => rantai(), BandingTheme: { LIGHT_GREY: 'LG' }, ProtectionType: { RANGE: 'RANGE' }, create: (n) => { dibuat.push('SS:' + n); if (!props.DB_ID) { ss.nama = n; return ss; } const b = new Spreadsheet('SS-' + Object.keys(daftarSS).length); b.nama = n; return b; } },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; },
      getProperties: () => Object.assign({}, props) }) },
    CacheService: { getScriptCache: () => ({
      get: k => { const c = cache[k]; if (!c || c.exp < jam) return null; return c.v; },
      put: (k, v, s) => { cache[k] = { v: String(v), exp: jam + (s || 600) * 1000 }; },
      getAll: ks => { const o = {}; ks.forEach(k => { const c = cache[k]; if (c && c.exp >= jam) o[k] = c.v; }); return o; },
      putAll: (o, s) => { Object.keys(o).forEach(k => { cache[k] = { v: String(o[k]), exp: jam + (s || 600) * 1000 }; }); },
      remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256', MD5: 'md5' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (alg, s) => Array.from(crypto.createHash(alg || 'sha256').update(Array.isArray(s) ? Buffer.from(s.map(x => (x < 0 ? x + 256 : x))) : Buffer.from(String(s), 'utf8')).digest()).map(b => (b > 127 ? b - 256 : b)),
      getUuid: () => crypto.randomUUID(),
      computeHmacSha256Signature: (isi, kunci) => Array.from(crypto.createHmac('sha256', kunci).update(String(isi)).digest()).map(b => (b > 127 ? b - 256 : b)),
      base64Decode: s => Array.from(Buffer.from(s, 'base64')),
      base64Encode: b => Buffer.from(b.map ? b.map(x => (x < 0 ? x + 256 : x)) : b).toString('base64'),
      newBlob: (data, mime, nama) => { const blob = { data, mime, nama, getBytes: () => (typeof data === 'string' ? Array.from(Buffer.from(data)) : data), getDataAsString: () => (typeof data === 'string' ? data : Buffer.from(data.map(x => (x < 0 ? x + 256 : x))).toString('latin1')), getAs: m => ({ getBytes: () => Array.from(Buffer.from('%PDF-uji ' + String(typeof data === 'string' ? data.length : data.length))), mime: m }) }; return blob; },
      formatDate: (d, tz, f) => {
        const t = new Date(d.getTime() + 7 * 3600000);
        const p = n => String(n).padStart(2, '0');
        return f.replace('yyyy', t.getUTCFullYear()).replace('MM', p(t.getUTCMonth() + 1)).replace('dd', p(t.getUTCDate()))
          .replace('HH', p(t.getUTCHours())).replace('mm', p(t.getUTCMinutes())).replace('ss', p(t.getUTCSeconds()));
      }
    },
    ContentService: { createTextOutput: s => ({ isi: s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    UrlFetchApp: { fetch: (url, o) => { terkirim.push({ url, isi: JSON.parse(o.payload) }); const kode = opsi.waKode || 200; return { getResponseCode: () => kode, getContentText: () => JSON.stringify({ status: kode < 300 }) }; },
      fetchAll: (daftar) => daftar.map(o => { terkirim.push({ url: o.url, isi: JSON.parse(o.payload), auth: (o.headers || {}).Authorization }); const kode = /BURUK/.test(o.payload) ? 404 : (opsi.fcmKode || 200); return { getResponseCode: () => kode, getContentText: () => kode === 404 ? '{"error":{"message":"Requested entity was not found.","status":"NOT_FOUND"}}' : '{"name":"projects/x/messages/1"}' }; }) },
    Charts: { ChartType: { BAR: 'BAR', COLUMN: 'COLUMN', PIE: 'PIE', LINE: 'LINE' } },
    ScriptApp: { getOAuthToken: () => 'token-uji', getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => ({ timeBased() { return this; }, everyMinutes() { return this; }, everyDays() { return this; }, atHour() { return this; }, nearMinute() { return this; }, inTimezone() { return this; }, create() {} }) },
    Session: { getEffectiveUser: () => ({ getEmail: () => "portal@contoh.id" }) },
    DriveApp: {
      createFolder: n => folderBaru(n, null),
      getFolderById: id => { const f = folder[id]; if (f) return f; if (/^TOLAK/.test(id) || id.length < 20) throw new Error('tidak ada'); const b = folderBaru('Folder ' + id, null); folder[id] = b; return b; },
      getFileById: id => { const a = akses[id] = akses[id] || { lihat: [], ubah: [] }; return { getBlob: () => fileSim[id], moveTo: f => { dibuat.push('PINDAH:' + id + '>' + f.nama); }, makeCopy: (n, f) => { f.berkas.push({ n, t: Date.now() + f.berkas.length }); },
        getViewers: () => a.lihat.map(e => ({ getEmail: () => e })), getEditors: () => a.ubah.map(e => ({ getEmail: () => e })), addViewer: e => { a.lihat.push(e); }, addEditor: e => { a.ubah.push(e); } }; }
    }
  };
  // Waktu yang bisa dimajukan untuk uji kedaluwarsa
  const DateAsli = Date;
  class DateUji extends DateAsli {
    constructor(...a) { if (a.length) super(...a); else super(jam); }
    static now() { return jam; }
  }
  ctx.Date = DateUji;
  vm.createContext(ctx);
  const kode = fs.readFileSync(opsi.kode || process.env.GS || __dirname + '/../server/Code.gs', 'utf8');
  vm.runInContext(kode, ctx, { filename: 'Code.gs' });

  function panggil(aksi, data, token) {
    try { return { ok: true, data: vm.runInContext('jalankan_', ctx)({ aksi, data, token }) }; }
    catch (e) { if (e && e.kode) return { ok: false, kode: e.kode, pesan: e.message }; throw e; }
  }
  function doPost(body) { return JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).isi); }
  return { ctx, ss, daftarSS, akses, props, dibuat, folder, fileSim, cache, log, terkirim, panggil, doPost, maju: ms => { jam += ms; }, jalan: s => vm.runInContext(s, ctx) };
}

module.exports = { buatDunia };
