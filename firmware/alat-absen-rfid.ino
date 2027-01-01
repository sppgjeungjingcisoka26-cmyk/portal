/*
  SIPRES — Sistem Presensi SPPG
  SMART ATTENDANCE DEVICE · RFID + QR CODE
  Version    : 1.4
  Designed, Developed & Assembled by Fatur Rizky Fahriansyah

  SATU PROGRAM UNTUK SEMUA ALAT (SIPRES_PROGRAM_UMUM)
  - File ini tidak berisi Wi-Fi, ID, atau kunci alat. Aman disimpan & dipakai ulang.
  - Wi-Fi diatur dari HP: alat membuka hotspot SIPRES-xxxx TANPA SANDI; halaman pengaturan terbuka sendiri.
  - Alat dipasangkan ke Portal dengan KODE PASANG 6 angka yang tampil di layar
    (Portal › Pengaturan › Alat absen SIPRES › Tambah alat).
  - Semua tersimpan di memori alat: upload ulang program TIDAK menghapus Wi-Fi & pasangan.
  - Pembaruan berikutnya cukup dari Portal (Perintah › Perbarui program), tanpa kabel.

  Tombol BOOT (di papan ESP32, saat alat sudah menyala):
    tahan 3 detik lalu lepas   → buka hotspot pengaturan Wi-Fi (10 menit)
    tahan terus sampai 10 detik → LUPAKAN SEMUA (Wi-Fi & pasangan), mulai dari awal
    (jangan menahan BOOT saat mencolok listrik: ESP32 masuk mode upload)

  Sambungan (lihat Panduan Lengkap SIPRES untuk warna kabel):
    RC522  SDA→D5  SCK→D18  MOSI→D23  MISO→D19  RST→D4  3.3V→3V3  GND→GND
    LCD I2C SDA→D21 SCL→D22 VCC→5V(VIN)  GND→GND
    Buzzer aktif I/O→D25  VCC→3V3  GND→GND
    Layar angka TM1637  CLK→D26  DIO→D27  VCC→3V3  GND→GND

  Pustaka (Library Manager): MFRC522 (GithubCommunity), LiquidCrystal I2C (Frank de Brabander),
  TM1637 (Avishay Orpaz). Board: "ESP32 Dev Module" (paket esp32 oleh Espressif).
*/

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <LittleFS.h>
#include <time.h>
#include <sys/time.h>
#include <WebServer.h>
#include <DNSServer.h>
#include <Preferences.h>
#include <Update.h>
#include <TM1637Display.h>
#include "mbedtls/base64.h"

// Alamat Portal diisi otomatis saat diunduh dari Portal. Jangan diubah.
const char* ALAMAT_API = "ISI_ALAMAT_API";

const char* VERSI_PROGRAM = "1.4.10";
const char* PENANDA = "SIPRES_PROGRAM_UMUM";
#define PIN_SS     5
#define PIN_RST    4
#define PIN_BUZZER 25
#define PIN_DAYA_BUZZER 33   // sumber 3,3 V cadangan untuk VCC buzzer (bila pin 3V papan sudah terpakai semua)
#define PIN_BOOT   0
#define PIN_TM_CLK 26
#define PIN_TM_DIO 27
#define OTA_MAKS   24576
#define BERKAS_ANTREAN "/antrean.txt"
#define MAKS_ANTREAN 3000

MFRC522 rfid(PIN_SS, PIN_RST);
LiquidCrystal_I2C* lcd = nullptr;
TM1637Display angka(PIN_TM_CLK, PIN_TM_DIO);
Preferences simpanan;
WebServer* web = nullptr;            // hotspot pengaturan (aktif bila tidak null)
DNSServer* dns = nullptr;            // membuat halaman pengaturan terbuka sendiri di HP
unsigned long setupSampai = 0;
volatile int alasanWifi = 0;           // kode alasan putus terakhir dari ESP32 (diagnosis gagal sambung)
bool dayaRendah = false;               // pancaran Wi-Fi diturunkan (lebih stabil pada daya/antena lemah)
String pesanSetup = ""; unsigned long tPesanSetup = 0;
String pesan3 = "", pesan4 = "";   // layar kedua setelah tempel kartu
unsigned long lamaPesan = 5000;     // lama tiap layar keterangan (ms); diatur Portal: RFID_PESAN_DETIK
void aturLamaPesan(const String& jwb);
String cobaNama = "", cobaSandi = ""; bool cobaSambung = false; unsigned long tCobaSambung = 0;

unsigned long tPing = 0, tSinkron = 0, tLayar = 0, tReset = 0, tKartu = 0, tPesan = 0, tPasang = 0, tBoot = 0;
String uidTerakhir = "";
int jumlahAntrean = 0, hadirHariIni = -1, totalHariIni = 0;
// 1.4.10: layar bergiliran dari Portal (jadwal masuk/pulang terdekat & pengumuman). Format "baris1~baris2|...", maks 4 layar.
String infoA[4], infoB[4]; uint8_t jumlahInfo = 0;
bool jamSiap = false, siaga = false, buzzerRendah = false;
bool tidur = false, gelap = false;      // 1.4.9: tidur = tidak ada shift (dari Portal); gelap = layar mati & hemat daya
unsigned long tBangun = 0;             // kartu/tombol menyalakan layar sebentar saat tidur
String galatKirim = "", modeAngka = "JAM";
unsigned long tWifiPutus = 0;

// ---------- konfigurasi di memori alat ----------
String idAlat = "", kunciAlat = "", namaAlat = "", alamatApi = "", wifiNama = "", wifiSandi = "", kodePasang = "";
/** MAC dibaca dari chip (eFuse): selalu benar walau Wi-Fi belum menyala (WiFi.macAddress() bisa 00:00:.. saat awal). */
String macTeks() {
  uint64_t m = ESP.getEfuseMac(); char b[18];
  snprintf(b, sizeof(b), "%02X:%02X:%02X:%02X:%02X:%02X", (unsigned)(m & 0xFF), (unsigned)((m >> 8) & 0xFF), (unsigned)((m >> 16) & 0xFF),
           (unsigned)((m >> 24) & 0xFF), (unsigned)((m >> 32) & 0xFF), (unsigned)((m >> 40) & 0xFF));
  return String(b);
}
String namaHotspot() { String m = macTeks(); m.replace(":", ""); return "SIPRES-" + m.substring(8); }
void muatKonfigurasi() {
  simpanan.begin("sipres", false);
  if (String(ALAMAT_API).indexOf("https://") == 0) simpanan.putString("api", ALAMAT_API);
  idAlat = simpanan.getString("id", ""); kunciAlat = simpanan.getString("kunci", ""); namaAlat = simpanan.getString("nama", "");
  alamatApi = simpanan.getString("api", ""); wifiNama = simpanan.getString("ssid", ""); wifiSandi = simpanan.getString("pass", "");
  buzzerRendah = simpanan.getBool("bzr", false); dayaRendah = simpanan.getBool("txr", false);
  simpanan.end();
}
void simpanKunci(const String& k, const String& v) { simpanan.begin("sipres", false); simpanan.putString(k.c_str(), v); simpanan.end(); }
void lupakanSemua() { simpanan.begin("sipres", false); simpanan.clear(); simpanan.end(); LittleFS.remove(BERKAS_ANTREAN); }

// ---------- layar angka 4 digit (TM1637) ----------
const uint8_t K_IN[4]  = { 0x00, 0x30, 0x54, 0x00 };   // " In "
const uint8_t K_OUT[4] = { 0x3F, 0x1C, 0x78, 0x00 };   // "Out "
const uint8_t K_ERR[4] = { 0x00, 0x79, 0x50, 0x50 };   // " Err"
const uint8_t K_OFF[4] = { 0x00, 0x3F, 0x71, 0x71 };   // " OFF"
const uint8_t K_STRIP[4] = { 0x40, 0x40, 0x40, 0x40 }; // "----"
const uint8_t K_SIP[4] = { 0x6D, 0x30, 0x73, 0x50 };   // "SIPr"
const uint8_t K_SET[4] = { 0x6D, 0x79, 0x78, 0x73 };   // "SEtP"
const uint8_t K_PAS[4] = { 0x73, 0x77, 0x6D, 0x00 };   // "PAS "
void angkaKata(const uint8_t* k) { angka.setSegments(k, 4, 0); }
void angkaJam(bool titik) {
  struct tm t;
  if (!getLocalTime(&t, 10)) { angkaKata(K_STRIP); return; }
  angka.showNumberDecEx(t.tm_hour * 100 + t.tm_min, titik ? 0x40 : 0, true);
}
void angkaHadir() {
  if (hadirHariIni < 0) { angkaJam(true); return; }
  if (hadirHariIni <= 99 && totalHariIni <= 99) angka.showNumberDecEx(hadirHariIni * 100 + totalHariIni, 0x40, true);
  else angka.showNumberDec(hadirHariIni);
}

// ---------- layar & bunyi ----------
String layarA = "", layarB = "";
void tampil(const String& a, const String& b) {
  if (!lcd || (a == layarA && b == layarB)) return;
  layarA = a; layarB = b;
  lcd->clear();
  lcd->setCursor(0, 0); lcd->print(a.substring(0, 16));
  lcd->setCursor(0, 1); lcd->print(b.substring(0, 16));
}
// Ikon kecil di pojok kanan atas layar: sinyal = online, X = Wi-Fi putus, ! = Portal tidak menjawab.
byte IKON_ON[8]  = {0b00001, 0b00001, 0b00101, 0b00101, 0b10101, 0b10101, 0b10101, 0b00000};
byte IKON_OFF[8] = {0b00000, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b00000, 0b00000};
byte IKON_GAL[8] = {0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00000, 0b00100, 0b00000};
void siapkanIkon() { if (!lcd) return; lcd->createChar(0, IKON_ON); lcd->createChar(1, IKON_OFF); lcd->createChar(2, IKON_GAL); }
/** Layar diam: baris 1 = tanggal (15 huruf) + ikon status di pojok; baris 2 = teks. */
void tampilDiam(const String& a, uint8_t ikon, const String& b) {
  String kunci = a + "#" + String(ikon);
  if (!lcd || (kunci == layarA && b == layarB)) return;
  layarA = kunci; layarB = b;
  lcd->clear();
  lcd->setCursor(0, 0); lcd->print(a.substring(0, 15));
  lcd->setCursor(15, 0); lcd->write(ikon);
  lcd->setCursor(0, 1); lcd->print(b.substring(0, 16));
}
String tanggalLcd() {
  struct tm t;
  if (!getLocalTime(&t, 20)) return "TANGGAL BLM ADA";
  const char* H[7] = {"MIN", "SEN", "SEL", "RAB", "KAM", "JUM", "SAB"};
  const char* B[12] = {"JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP", "OKT", "NOV", "DES"};
  char b[20]; snprintf(b, sizeof(b), "%s %02d %s %04d", H[t.tm_wday], t.tm_mday, B[t.tm_mon], t.tm_year + 1900);
  return String(b);
}
void buzzer(bool nyala) { digitalWrite(PIN_BUZZER, (nyala != buzzerRendah) ? HIGH : LOW); }
/** Pola bunyi: 1 = MASUK (1 bip panjang) · 4 = PULANG (2 bip panjang) · 2 = perhatian/sudah tercatat (2 bip pendek)
 *  3 = ditolak (3 bip pendek) · 5 = kartu belum terdaftar (1 panjang + 3 pendek). Buzzer aktif hanya bisa bip, bukan suara. */
void bip(int ms) { buzzer(true); delay(ms); buzzer(false); delay(110); }
void bunyi(int pola) {
  if (pola <= 0) return;
  if (pola == 1) { bip(350); return; }
  if (pola == 4) { bip(250); bip(250); return; }
  if (pola == 2) { bip(90); bip(90); return; }
  if (pola == 5) { bip(400); bip(80); bip(80); bip(80); return; }
  bip(90); bip(90); bip(90);
}
void pasangLcd() {
  byte alamat[2] = {0x27, 0x3F};
  for (int i = 0; i < 2; i++) {
    Wire.beginTransmission(alamat[i]);
    if (Wire.endTransmission() == 0) { lcd = new LiquidCrystal_I2C(alamat[i], 16, 2); break; }
  }
  if (!lcd) lcd = new LiquidCrystal_I2C(0x27, 16, 2);
  lcd->init(); lcd->backlight();
  siapkanIkon();
}

// ---------- waktu ----------
String jamSekarang() {
  struct tm t;
  if (!getLocalTime(&t, 50)) return "";
  char b[24]; strftime(b, sizeof(b), "%Y-%m-%d %H:%M", &t);
  return String(b);
}
void setelJamDari(const String& s) { // "yyyy-MM-dd HH:mm:ss" dari Portal (WIB)
  if (s.length() < 19) return;
  struct tm t = {};
  t.tm_year = s.substring(0, 4).toInt() - 1900; t.tm_mon = s.substring(5, 7).toInt() - 1; t.tm_mday = s.substring(8, 10).toInt();
  t.tm_hour = s.substring(11, 13).toInt(); t.tm_min = s.substring(14, 16).toInt(); t.tm_sec = s.substring(17, 19).toInt();
  time_t e = mktime(&t);
  struct timeval tv = { e, 0 };
  settimeofday(&tv, nullptr);
  jamSiap = true;
}

// ---------- JSON sederhana ----------
String ambil(const String& json, const char* kunci) {
  String k = String("\"") + kunci + "\":";
  int i = json.indexOf(k);
  if (i < 0) return "";
  i += k.length();
  while (i < (int)json.length() && json[i] == ' ') i++;
  if (json[i] == '"') { int j = json.indexOf('"', i + 1); return j < 0 ? "" : json.substring(i + 1, j); }
  int j = i; while (j < (int)json.length() && json[j] != ',' && json[j] != '}') j++;
  return json.substring(i, j);
}
String bersih(const String& s) { String o; for (unsigned int i = 0; i < s.length(); i++) { char c = s[i]; if (c >= 32 && c < 127 && c != '"' && c != '\\') o += c; } return o; }

// ---------- kirim ke Portal ----------
bool kirim(const String& jenis, const String& isiTambahan, String& jawaban) {
  if (WiFi.status() != WL_CONNECTED) { galatKirim = "WIFI PUTUS"; return false; }
  if (alamatApi.length() < 10) { galatKirim = "ALAMAT PORTAL KOSONG"; return false; }
  unsigned long t0 = millis();
  String badan = String("{\"aksi\":\"rfid\",\"data\":{\"perangkat\":\"") + idAlat + "\",\"kunci\":\"" + kunciAlat + "\",\"jenis\":\"" + jenis +
                 "\",\"versi\":\"" + VERSI_PROGRAM + "\",\"antrean\":" + jumlahAntrean + ",\"galat\":\"" + bersih(galatKirim) + "\"" + isiTambahan + "}}";
  int kode = -1; String lokasi = ""; jawaban = "";
  {
    // Apps Script menjawab POST dengan pengalihan 302; pengalihan diikuti sendiri dengan GET.
    WiFiClientSecure klien; klien.setInsecure();
    HTTPClient http; http.setFollowRedirects(HTTPC_DISABLE_FOLLOW_REDIRECTS); http.setTimeout(25000);
    const char* kepala[] = { "Location" };
    if (!http.begin(klien, alamatApi)) { galatKirim = jenis + " BEGIN GAGAL"; return false; }
    http.collectHeaders(kepala, 1);
    http.addHeader("Content-Type", "text/plain;charset=utf-8");
    kode = http.POST(badan);
    lokasi = http.header("Location");
    if (kode == 200) jawaban = http.getString();
    http.end();
  }
  if ((kode == 301 || kode == 302 || kode == 303 || kode == 307) && lokasi.length()) {
    WiFiClientSecure k2; k2.setInsecure();
    HTTPClient h2; h2.setTimeout(25000); h2.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
    if (h2.begin(k2, lokasi)) { kode = h2.GET(); if (kode == 200) jawaban = h2.getString(); h2.end(); }
    else kode = -100;
  }
  bool ok = kode == 200 && jawaban.indexOf("\"ok\"") >= 0;
  Serial.printf("[%s] HTTP %d %lums %s\n", jenis.c_str(), kode, millis() - t0, jawaban.substring(0, 140).c_str());
  galatKirim = ok ? "" : jenis + " HTTP " + String(kode) + (kode < 0 ? " " + HTTPClient::errorToString(kode) : (kode == 200 ? " JAWABAN RUSAK" : ""));
  return ok;
}

// ---------- antrean offline ----------
int hitungAntrean() {
  File f = LittleFS.open(BERKAS_ANTREAN, "r"); if (!f) return 0;
  int n = 0; while (f.available()) { if (f.read() == '\n') n++; } f.close(); return n;
}
bool simpanOffline(const String& uid) {
  String w = jamSekarang();
  if (w == "" || jumlahAntrean >= MAKS_ANTREAN) return false;
  File f = LittleFS.open(BERKAS_ANTREAN, "a"); if (!f) return false;
  f.print(uid + "," + w + "\n"); f.close();
  jumlahAntrean++;
  return true;
}
void sinkron() {
  if (jumlahAntrean <= 0 || WiFi.status() != WL_CONNECTED || idAlat == "") return;
  File f = LittleFS.open(BERKAS_ANTREAN, "r"); if (!f) { jumlahAntrean = 0; return; }
  String isi = "", sisa = ""; int n = 0;
  while (f.available()) {
    String b = f.readStringUntil('\n'); b.trim(); if (b == "") continue;
    if (n < 20) { int k = b.indexOf(','); if (k > 0) { if (n) isi += ","; isi += "{\"uid\":\"" + b.substring(0, k) + "\",\"waktu\":\"" + b.substring(k + 1) + "\"}"; n++; } }
    else sisa += b + "\n";
  }
  f.close();
  if (!n) { LittleFS.remove(BERKAS_ANTREAN); jumlahAntrean = 0; return; }
  tampil("MENGIRIM", String(n) + " ABSEN OFFLINE");
  String jwb;
  if (kirim("SINKRON", ",\"antrean_isi\":[" + isi + "]", jwb) && ambil(jwb, "ok") == "true") {
    File g = LittleFS.open(BERKAS_ANTREAN, "w"); if (g) { g.print(sisa); g.close(); }
    jumlahAntrean = hitungAntrean();
    tampil(bersih(ambil(jwb, "l1")), bersih(ambil(jwb, "l2"))); bunyi(1); tPesan = millis();
  }
}

// ---------- Wi-Fi ----------
/** Arti kode alasan putus Wi-Fi ESP32, untuk ditampilkan di halaman hotspot. */
String teksAlasan(int r) {
  if (r == 15 || r == 204) return "Sandi salah (jabat tangan WPA gagal). Periksa huruf besar/kecil.";
  if (r == 2 || r == 202) return "Ditolak saat masuk: sandi salah atau jenis keamanan router tidak cocok.";
  if (r == 201) return "Wi-Fi tidak ditemukan dari posisi alat (mungkin hanya 5 GHz atau terlalu jauh).";
  if (r == 210 || r == 211) return "Jenis keamanan Wi-Fi tidak didukung (WPA3 saja).";
  if (r == 23) return "Wi-Fi ini memakai login akun (Enterprise/instansi), tidak bisa dipakai alat.";
  if (r == 203 || r == 205 || r == 4 || r == 5) return "Router menolak alat: perangkat penuh atau alamat MAC alat diblokir.";
  if (r == 200 || r == 0) return "Router tidak menjawab: sinyal putus-putus atau daya alat kurang.";
  return "Kode alasan " + String(r) + ".";
}
void aturDaya() { WiFi.setSleep(gelap); if (dayaRendah) WiFi.setTxPower(WIFI_POWER_8_5dBm); }
void sambungWifi(bool tunggu) {
  if (WiFi.status() == WL_CONNECTED || wifiNama == "") return;
  if (!web) WiFi.mode(WIFI_STA);
  WiFi.begin(wifiNama.c_str(), wifiSandi.c_str()); aturDaya();
  if (!tunggu) return;
  tampil("MENYAMBUNG WIFI", wifiNama);
  unsigned long t0 = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t0 < 15000) delay(250);
}
String htmlAman(const String& s) { String o; for (unsigned int i = 0; i < s.length(); i++) { char c = s[i]; if (c == '<') o += "&lt;"; else if (c == '>') o += "&gt;"; else if (c == '"') o += "&quot;"; else if (c == '&') o += "&amp;"; else o += c; } return o; }

/** Hotspot pengaturan: TANPA SANDI, halaman terbuka sendiri di HP (captive portal). Alat tetap bisa dipakai absen selama hotspot menyala. */
void hentikanSetupWifi() {
  if (!web) return;
  web->stop(); delete web; web = nullptr;
  if (dns) { dns->stop(); delete dns; dns = nullptr; }
  WiFi.softAPdisconnect(true); WiFi.mode(WIFI_STA);
  if (wifiNama.length()) { WiFi.begin(wifiNama.c_str(), wifiSandi.c_str()); aturDaya(); }
  layarA = "";
}
String halamanSetup(const String& pesan) {
  int n = WiFi.scanComplete(); if (n == WIFI_SCAN_FAILED) { WiFi.scanNetworks(true); n = 0; }
  String daftar = "";
  for (int i = 0; i < n && i < 20; i++) {
    String s = WiFi.SSID(i); if (!s.length() || daftar.indexOf(">" + htmlAman(s) + "<") >= 0) continue;
    int r = WiFi.RSSI(i); String bar = r >= -60 ? "&#9679;&#9679;&#9679;" : r >= -72 ? "&#9679;&#9679;&#9675;" : "&#9679;&#9675;&#9675;";
    daftar += "<button type=button class=w onclick=\"document.getElementById('s').value=this.dataset.s;document.getElementById('p').focus()\" data-s=\"" + htmlAman(s) + "\"><b>" + htmlAman(s) + "</b><span>" + bar + "</span></button>";
  }
  WiFi.scanNetworks(true); // segarkan daftar untuk muat ulang berikutnya
  String st = WiFi.status() == WL_CONNECTED ? "tersambung ke <b>" + htmlAman(wifiNama) + "</b>" : (wifiNama.length() ? "belum tersambung ke <b>" + htmlAman(wifiNama) + "</b>" : "belum diatur");
  return String("<!doctype html><html><head><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>SIPRES</title><style>")
    + "body{font-family:system-ui,sans-serif;margin:0;background:#1d1033;color:#fff}main{max-width:440px;margin:auto;padding:22px 18px}"
    + "h1{letter-spacing:.2em;margin:0}small{opacity:.7}.k{background:#2c1a4a;border-radius:14px;padding:14px;margin:14px 0}"
    + ".w{display:flex;justify-content:space-between;width:100%;padding:12px;margin:6px 0;border:0;border-radius:10px;background:#3b2563;color:#fff;font-size:16px;text-align:left}"
    + "input{width:100%;box-sizing:border-box;padding:12px;font-size:17px;border-radius:10px;border:0;margin:6px 0}"
    + ".b{width:100%;padding:14px;font-size:17px;font-weight:bold;border:0;border-radius:12px;background:#c9b3e3;color:#1d1033}.m{background:#2e7d32;padding:10px;border-radius:10px}.m.g{background:#b3261e}</style></head><body><main>"
    + "<h1>SIPRES</h1><small>" + htmlAman(namaAlat.length() ? namaAlat : namaHotspot()) + " &middot; program " + VERSI_PROGRAM + "</small>"
    + (pesan.length() ? String(pesan.startsWith("Gagal") || pesan.startsWith("Nama") ? "<p class='m g'>" : "<p class=m>") + pesan + "</p>" : "")
    + "<div class=k>Wi-Fi alat: " + st + "</div>"
    + "<form method=post action=/simpan><div class=k><b>1. Pilih Wi-Fi dapur (2,4 GHz)</b>" + (daftar.length() ? daftar : "<p><small>Mencari Wi-Fi&hellip; halaman dimuat ulang sendiri.</small></p><script>setTimeout(function(){if(!document.getElementById('s').value)location.reload()},5000)</script>")
    + "<input id=s name=s placeholder='atau ketik nama Wi-Fi' required maxlength=32 autocapitalize=off autocorrect=off spellcheck=false></div>"
    + "<div class=k><b>2. Kata sandi Wi-Fi</b><input id=p name=p type=password maxlength=63 placeholder='kosongkan bila Wi-Fi tanpa sandi' autocapitalize=off autocorrect=off spellcheck=false autocomplete=off>"
    + "<label><input type=checkbox style='width:auto' onclick=\"p.type=this.checked?'text':'password'\"> tampilkan sandi</label></div>"
    + "<button class=b>3. Simpan &amp; sambungkan</button></form>"
    + "<p><a href=/buzzer style='color:#c9b3e3'>Buzzer bunyi terus? Ketuk di sini</a> <small>(sekarang: " + String(buzzerRendah ? "low level trigger" : "biasa") + ")</small></p>"
    + "<p><small>ID alat: " + htmlAman(idAlat.length() ? idAlat : "belum dipasangkan") + " &middot; MAC " + macTeks() + "</small></p></main></body></html>";
}
void mulaiPasang(); void ping(); void mulaiSetupWifi(unsigned long lamaMs);
/** Menyambung ke Wi-Fi baru TANPA hotspot (mode Wi-Fi biasa). Gagal: hotspot dibuka lagi dengan alasannya. */
void sambungTanpaHotspot() {
  cobaSambung = false;
  String s = cobaNama, p = cobaSandi; cobaSandi = "";
  int n = WiFi.scanComplete(), sinyal = 0; bool terlihat = false;
  for (int i = 0; i < n; i++) if (WiFi.SSID(i) == s) { terlihat = true; sinyal = WiFi.RSSI(i); }
  if (web) { web->stop(); delete web; web = nullptr; }
  if (dns) { dns->stop(); delete dns; dns = nullptr; }
  WiFi.scanDelete(); WiFi.softAPdisconnect(true); WiFi.disconnect(); delay(300);
  WiFi.mode(WIFI_STA); delay(200);
  int coba = 0, st = WL_IDLE_STATUS, alasan = 0; bool lamaRendah = dayaRendah;
  while (coba < 2 && st != WL_CONNECTED) {
    dayaRendah = lamaRendah || coba == 1;
    alasanWifi = 0;
    tampil(coba ? "COBA LAGI (2)" : "MENYAMBUNG...", s);
    WiFi.begin(s.c_str(), p.c_str()); aturDaya();
    unsigned long t0 = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - t0 < 15000) delay(250);
    st = WiFi.status(); if (alasanWifi && alasanWifi != 8 && alasanWifi != 36) alasan = alasanWifi; coba++;
    if (st != WL_CONNECTED && coba < 2) { WiFi.disconnect(); delay(600); }
  }
  if (st == WL_CONNECTED) {
    simpanKunci("ssid", s); simpanKunci("pass", p); wifiNama = s; wifiSandi = p;
    simpanan.begin("sipres", false); simpanan.putBool("txr", dayaRendah); simpanan.end();
    int r = WiFi.RSSI();
    tampil("WIFI TERSAMBUNG", "SINYAL " + String(r) + " DBM"); bunyi(1); delay(2500);
    if (r < -78) { tampil("SINYAL LEMAH", "DEKATKAN ROUTER"); bunyi(2); delay(2500); }
    pesanSetup = ""; tWifiPutus = 0;
    if (idAlat == "" || kunciAlat == "") mulaiPasang(); else ping();
  } else {
    dayaRendah = lamaRendah;
    String sebab = (n > 0 && !terlihat) ? teksAlasan(201) : teksAlasan(alasan);
    String info = terlihat ? " Sinyal saat dipindai " + String(sinyal) + " dBm" + (sinyal < -78 ? " (sangat lemah)." : ".") : "";
    pesanSetup = "Gagal tersambung ke <b>" + htmlAman(s) + "</b> (dicoba tanpa hotspot). " + htmlAman(sebab) + info + " <small>(kode " + String(alasan) + ", status " + String(st) + ")</small>";
    tPesanSetup = millis();
    tampil("WIFI GAGAL", "KODE " + String(alasan)); bunyi(3); delay(2500);
    WiFi.disconnect(); delay(300);
    mulaiSetupWifi(600000);
  }
  tPesan = millis();
}
void mulaiSetupWifi(unsigned long lamaMs) {
  setupSampai = millis() + lamaMs;
  if (web) return;
  String ap = namaHotspot();
  bool tersambung = WiFi.status() == WL_CONNECTED;
  if (!tersambung) WiFi.disconnect();                 // Wi-Fi lama tidak dicoba terus selama hotspot menyala, agar hotspot stabil di HP
  WiFi.mode(WIFI_AP_STA); WiFi.softAP(ap.c_str());   // tanpa sandi
  delay(200);
  WiFi.scanNetworks(true);
  dns = new DNSServer(); dns->start(53, "*", WiFi.softAPIP());
  web = new WebServer(80);
  web->on("/buzzer", []() {
    buzzerRendah = !buzzerRendah; buzzer(false);
    simpanan.begin("sipres", false); simpanan.putBool("bzr", buzzerRendah); simpanan.end();
    pesanSetup = String("Jenis buzzer diubah ke <b>") + (buzzerRendah ? "low level trigger" : "biasa (high)") + "</b>. Bila masih bunyi terus, ketuk sekali lagi."; tPesanSetup = millis();
    web->sendHeader("Location", "/", true); web->send(302, "text/plain", "");
  });
  web->on("/", []() { web->send(200, "text/html", halamanSetup(millis() - tPesanSetup < 900000 ? pesanSetup : String(""))); });
  web->on("/simpan", HTTP_POST, []() {
    String s = web->arg("s"), p = web->arg("p"); s.trim();
    if (s.length() < 1 || s.length() > 32 || p.length() > 63) { web->send(200, "text/html", halamanSetup("Nama/sandi Wi-Fi tidak valid.")); return; }
    // Menyambung SAAT hotspot menyala sering gagal (kanal radio dipakai bergantian dengan HP). Maka: hotspot ditutup dulu,
    // alat menyambung dalam mode Wi-Fi biasa, lalu bila gagal hotspot dibuka lagi beserta alasannya.
    cobaNama = s; cobaSandi = p; cobaSambung = true; tCobaSambung = millis();
    web->send(200, "text/html", "<meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body style='font-family:sans-serif;padding:24px;background:#1d1033;color:#fff'><h2>Menyambung&hellip;</h2><p>Hotspot ditutup sebentar dan alat menyambung ke <b>" + htmlAman(s) + "</b> (&plusmn;30 detik). <b>Lihat layar alat.</b></p><p>&#10004; Berhasil: layar menampilkan WIFI TERSAMBUNG lalu KODE PASANG.<br>&#10008; Gagal: hotspot " + namaHotspot() + " muncul lagi. Sambungkan HP lagi untuk membaca alasannya.</p></body>");
    tampil("MENYAMBUNG...", s);
  });
  // HP memeriksa internet lewat alamat ini; semua diarahkan ke halaman pengaturan agar terbuka sendiri.
  web->onNotFound([]() { web->sendHeader("Location", String("http://") + WiFi.softAPIP().toString() + "/", true); web->send(302, "text/plain", ""); });
  web->begin();
  tampil("HOTSPOT: " + ap.substring(7), "TANPA SANDI"); angkaKata(K_SET); bunyi(2); tPesan = millis();
}
/** Ganti Wi-Fi dari Portal: coba 25 detik; bila gagal kembali ke Wi-Fi lama dan laporkan ke Portal. */
void gantiWifi(const String& nama, const String& sandi) {
  if (!nama.length()) return;
  String lamaN = wifiNama, lamaS = wifiSandi;
  tampil("GANTI WIFI", nama);
  WiFi.disconnect(); delay(300); WiFi.begin(nama.c_str(), sandi.c_str());
  unsigned long t0 = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t0 < 25000) delay(250);
  if (WiFi.status() == WL_CONNECTED) {
    simpanKunci("ssid", nama); simpanKunci("pass", sandi); wifiNama = nama; wifiSandi = sandi;
    tampil("WIFI BARU OK", nama); bunyi(1);
  } else {
    WiFi.disconnect(); delay(300); WiFi.begin(lamaN.c_str(), lamaS.c_str());
    t0 = millis(); while (WiFi.status() != WL_CONNECTED && millis() - t0 < 20000) delay(250);
    galatKirim = "WIFI BARU GAGAL: " + nama; tampil("WIFI BARU GAGAL", "KEMBALI KE LAMA"); bunyi(3);
  }
  tPesan = millis();
}

// ---------- pemasangan ke Portal dengan kode 6 angka ----------
void mulaiPasang() {
  if (kodePasang.length() != 6) { char b[8]; snprintf(b, sizeof(b), "%06ld", (long)random(0, 1000000)); kodePasang = String(b); }
  tPasang = 0;
}
void cekPasang() {
  if (kodePasang.length() != 6 || WiFi.status() != WL_CONNECTED) return;
  String jwb;
  if (!kirim("PASANG", ",\"kode\":\"" + kodePasang + "\",\"mac\":\"" + macTeks() + "\"", jwb)) return;
  if (ambil(jwb, "ulang") == "true") { kodePasang = ""; mulaiPasang(); return; }
  String id = ambil(jwb, "id"), k = ambil(jwb, "kunci");
  if (id.length() && k.length() >= 16) {
    idAlat = id; kunciAlat = k; namaAlat = bersih(ambil(jwb, "nama"));
    simpanKunci("id", id); simpanKunci("kunci", k); simpanKunci("nama", namaAlat);
    kodePasang = ""; galatKirim = "";
    if (!jamSiap) setelJamDari(ambil(jwb, "jam"));
    tampil("ALAT TERPASANG", namaAlat); angkaKata(K_SIP); bunyi(1); tPesan = millis();
    tPing = 0;
  }
}

// ---------- pembaruan program lewat Wi-Fi (dari Portal) ----------
static unsigned char bufOta[OTA_MAKS];
bool otaPerbarui(const String& versi, long ukuran, const String& md5) {
  if (ukuran <= 0 || !Update.begin(ukuran)) { tampil("GAGAL PERBARUI", "RUANG TDK CUKUP"); bunyi(3); tPesan = millis(); return false; }
  if (md5.length() == 32) Update.setMD5(md5.c_str());
  long off = 0; int gagal = 0;
  tampil("MEMPERBARUI", "V" + versi + " 0%");
  while (off < ukuran && gagal < 4) {
    String jwb;
    if (!kirim("OTA", ",\"offset\":" + String(off), jwb) || ambil(jwb, "ok") != "true") { gagal++; delay(2000); continue; }
    int a = jwb.indexOf("\"b64\":\""); if (a < 0) { gagal++; continue; } a += 7;
    int z = jwb.indexOf('"', a); if (z < 0) { gagal++; continue; }
    size_t n = 0;
    if (mbedtls_base64_decode(bufOta, sizeof(bufOta), &n, (const unsigned char*)jwb.c_str() + a, z - a) != 0 || n == 0) { gagal++; continue; }
    if (Update.write(bufOta, n) != n) { gagal = 4; break; }
    off += n; gagal = 0;
    int persen = (int)(off * 100 / ukuran);
    tampil("MEMPERBARUI", "V" + versi + " " + String(persen) + "% JGN CABUT");
    angka.showNumberDec(persen);
  }
  if (off >= ukuran && Update.end(true)) { tampil("PERBARUAN OK", "MENYALA ULANG"); angkaKata(K_SIP); bunyi(1); delay(1500); ESP.restart(); return true; }
  Update.abort();
  tampil("GAGAL PERBARUI", "PROGRAM LAMA OK"); angkaKata(K_ERR); bunyi(3); tPesan = millis();
  return false;
}

/** Perintah dari Portal: RESTART, BUNYI, SINKRON, PERBARUI, HAPUS_ANTREAN, SETUP_WIFI, WIFI. */
void jalankanPerintah(const String& p, const String& jwb) {
  if (p == "RESTART") { tampil("PERINTAH PORTAL", "MENYALA ULANG"); bunyi(1); delay(1200); ESP.restart(); }
  else if (p == "BUNYI") { tampil("UJI BUNYI", "MASUK PULANG.."); bunyi(1); delay(700); bunyi(4); delay(700); bunyi(2); delay(700); bunyi(3); delay(700); bunyi(5); angkaKata(K_IN); delay(700); angkaKata(K_OUT); delay(700); angkaKata(K_ERR); delay(700); tPesan = millis(); }
  else if (p == "SINKRON") { tSinkron = 0; sinkron(); }
  else if (p == "PERBARUI") { String v = ambil(jwb, "otaVersi"); long u = ambil(jwb, "otaUkuran").toInt(); if (v.length() && u > 0) otaPerbarui(v, u, ambil(jwb, "otaMd5")); }
  else if (p == "HAPUS_ANTREAN") { LittleFS.remove(BERKAS_ANTREAN); jumlahAntrean = 0; tampil("ANTREAN DIHAPUS", "PERINTAH PORTAL"); bunyi(1); tPesan = millis(); }
  else if (p == "SETUP_WIFI") mulaiSetupWifi(600000);
  else if (p == "WIFI") gantiWifi(ambil(jwb, "wifiNama"), ambil(jwb, "wifiSandi"));
}

void ping() {
  if (idAlat == "") return;
  String jwb;
  String sehat = ",\"rssi\":" + String(WiFi.RSSI()) + ",\"uptime\":" + String(millis() / 1000) + ",\"heap\":" + String(ESP.getFreeHeap()) + ",\"suhu\":" + String(temperatureRead(), 1);
  if (!kirim("PING", sehat, jwb)) return;
  if (ambil(jwb, "ok") != "true") {
    // Alat tidak dikenal (dihapus/kunci diganti di Portal): tampilkan KODE PASANG agar bisa dipasangkan ulang.
    if (ambil(jwb, "kode") == "ALAT") { mulaiPasang(); tampil("PASANG ULANG", "LIHAT KODE"); angkaKata(K_PAS); bunyi(3); tPesan = millis(); }
    return;
  }
  kodePasang = "";
  if (!jamSiap) setelJamDari(ambil(jwb, "jam"));
  String nm = bersih(ambil(jwb, "nama")); if (nm.length() && nm != namaAlat) { namaAlat = nm; simpanKunci("nama", nm); }
  bool bz = ambil(jwb, "buzzer") == "RENDAH";
  if (bz != buzzerRendah) { buzzerRendah = bz; buzzer(false); simpanan.begin("sipres", false); simpanan.putBool("bzr", bz); simpanan.end(); }
  String h = ambil(jwb, "hadir"), t = ambil(jwb, "total");
  if (h.length()) { hadirHariIni = h.toInt(); totalHariIni = t.toInt(); }
  { String li = ambil(jwb, "layarInfo"); jumlahInfo = 0;
    while (li.length() && jumlahInfo < 4) {
      int p = li.indexOf('|'); String sat = p < 0 ? li : li.substring(0, p); li = p < 0 ? "" : li.substring(p + 1);
      int q = sat.indexOf('~'); infoA[jumlahInfo] = bersih(q < 0 ? sat : sat.substring(0, q)); infoB[jumlahInfo] = bersih(q < 0 ? "" : sat.substring(q + 1));
      if (infoA[jumlahInfo].length() || infoB[jumlahInfo].length()) jumlahInfo++;
    } }
  bool siagaBaru = ambil(jwb, "siaga") == "true";
  if (siagaBaru != siaga) { siaga = siagaBaru; layarA = ""; }
  tidur = ambil(jwb, "tidur") == "true";
  aturLamaPesan(jwb);
  String ma = ambil(jwb, "angka"); if (ma == "JAM" || ma == "HADIR") modeAngka = ma;
  if (ambil(jwb, "mode") == "DAFTAR") { tampil("MODE DAFTAR", bersih(ambil(jwb, "l2"))); tPesan = millis(); }
  String p = ambil(jwb, "perintah");
  if (p.length()) jalankanPerintah(p, jwb);
}

/** Layar menunggu. Baris 2 bergantian setiap 5 detik bila ada beberapa hal yang perlu ditunjukkan. */
void layarDiam() {
  String w = jamSekarang(), jam = w.length() ? w.substring(11, 16) : "--:--";
  unsigned long dtk = millis() / 1000; bool giliran = (dtk / 5) % 2 == 0;
  bool online = WiFi.status() == WL_CONNECTED, server = online && galatKirim.length() == 0;
  if (web && (wifiNama == "" || (dtk % 12) < 6)) { String ap = namaHotspot(); tampil(giliran ? "HOTSPOT " + ap.substring(7) : "SAMBUNG DARI HP", giliran ? "TANPA SANDI" : "LALU PILIH WIFI"); angkaKata(K_SET); return; }
  if (wifiNama == "") { tampil("WIFI BLM DIATUR", "TAHAN BOOT 3 DTK"); angkaKata(K_SET); return; }
  if (kodePasang.length() == 6) {
    if (!online) { tampil("MENUNGGU WIFI", wifiNama); angkaKata(K_OFF); return; }
    tampil("KODE PASANG", kodePasang.substring(0, 3) + " " + kodePasang.substring(3) + (giliran ? "  KETIK" : "  DI PORTAL")); angkaKata(K_PAS); return;
  }
  if (siaga) { tampil("ALAT SIAGA", jam + " TUNGGU JAM"); return; }   // 1.4.10: layar padam, angka tidak ditulis ulang
  if (gelap) { tampil("ALAT TIDUR", jam + " HEMAT DAYA"); return; }
  // Baris 1: hari & tanggal + ikon status kecil di pojok. Baris 2 bergiliran: ajakan tempel kartu, jumlah hadir, antrean offline.
  uint8_t ikon = !online ? 1 : !server ? 2 : 0;
  String hadir = hadirHariIni >= 0 && totalHariIni > 0 ? "HADIR " + String(hadirHariIni) + " DARI " + String(totalHariIni) : "";
  int fase = (dtk / 4) % (3 + jumlahInfo);
  if (fase >= 3) {   // 1.4.10: layar info dari Portal (jadwal terdekat / pengumuman), 4 detik lalu bergantian
    tampil(infoA[fase - 3], infoB[fase - 3]);
    if (modeAngka == "HADIR") { if (!online && (dtk % 10) >= 8) angkaKata(K_OFF); else angkaHadir(); }
    else { if (!online && (dtk % 10) >= 8) angkaKata(K_OFF); else angkaJam(dtk % 2 == 0); }
    return;
  }
  String baris2 = ">> TEMPEL KARTU";
  if (fase == 1 && hadir.length()) baris2 = hadir;
  else if (fase == 2 && jumlahAntrean > 0) baris2 = "ANTRE " + String(jumlahAntrean) + " ABSEN";
  else if (fase == 2 && !online) baris2 = "WIFI PUTUS";
  else if (fase == 2 && !server) baris2 = "PORTAL GAGAL";
  tampilDiam(tanggalLcd(), ikon, baris2);
  if (modeAngka == "HADIR") { if (!online && (dtk % 10) >= 8) angkaKata(K_OFF); else angkaHadir(); }
  else { if (!online && (dtk % 10) >= 8) angkaKata(K_OFF); else angkaJam(dtk % 2 == 0); }
}

/** 1.4.9: mode gelap (siaga, atau tidur tanpa shift): lampu LCD mati, angka paling redup, Wi-Fi hemat daya, prosesor 80 MHz → alat dingin.
 *  Saat menyala prosesor 160 MHz (cukup untuk HTTPS, lebih dingin dari 240 MHz). */
void aturGelap(unsigned long kini) {
  bool g = siaga || (tidur && (long)(kini - tBangun) > 0 && !web && kodePasang.length() != 6 && wifiNama.length() > 0);
  if (g == gelap) return;
  gelap = g;
  // 1.4.10: saat tidur layar LCD dan layar angka benar-benar padam (sebelumnya angka hanya diredupkan sehingga tampak tetap hidup).
  if (lcd) { if (g) { lcd->noBacklight(); lcd->noDisplay(); } else { lcd->display(); lcd->backlight(); } }
  if (g) { angka.setBrightness(0, false); angka.clear(); } else angka.setBrightness(5, true);
  layarA = "";
  setCpuFrequencyMhz(g ? 80 : 160);
  WiFi.setSleep(g);
}

// ---------- kartu ditempel ----------
void aturLamaPesan(const String& jwb) {
  long d = ambil(jwb, "pesanDetik").toInt();
  if (d >= 2 && d <= 15) lamaPesan = d * 1000UL;
}

void prosesKartu(const String& uid) {
  if (idAlat == "") { tampil("ALAT BELUM", "DIPASANGKAN"); angkaKata(K_PAS); bunyi(3); tPesan = millis(); return; }
  tampil("MEMPROSES...", "JANGAN DIANGKAT");
  String jwb;
  if (kirim("ABSEN", ",\"uid\":\"" + uid + "\"", jwb)) {
    if (ambil(jwb, "ok") == "true") {
      if (!jamSiap) setelJamDari(ambil(jwb, "jam"));
      aturLamaPesan(jwb);
      tampil(bersih(ambil(jwb, "l1")), bersih(ambil(jwb, "l2")));
      pesan3 = bersih(ambil(jwb, "l3")); pesan4 = bersih(ambil(jwb, "l4"));
      int b = ambil(jwb, "bunyi").toInt(); String j = ambil(jwb, "jenis"); int pola = ambil(jwb, "pola").toInt();
      if (b == 3) angkaKata(K_ERR); else if (j == "MASUK") { angkaKata(K_IN); if (ambil(jwb, "ganda") != "true" && hadirHariIni >= 0) hadirHariIni++; } else if (j == "PULANG") angkaKata(K_OUT); else angkaKata(K_STRIP);
      bunyi(pola > 0 ? pola : b);
    } else {
      tampil("DITOLAK PORTAL", bersih(ambil(jwb, "pesan")));
      angkaKata(K_ERR); bunyi(3);
    }
  } else if (simpanOffline(uid)) {
    tampil("TERSIMPAN", "OFFLINE " + jamSekarang().substring(11, 16));
    pesan3 = "DIKIRIM OTOMATIS"; pesan4 = "SAAT WIFI ADA";
    angkaKata(K_OFF); bunyi(2);
  } else {
    tampil("GAGAL KIRIM", jamSiap ? "MEMORI PENUH" : "JAM BELUM SIAP");
    angkaKata(K_ERR); bunyi(3);
  }
  tPesan = millis();
}

/** Tombol BOOT (saat alat sudah menyala): tahan 3 detik lalu lepas → hotspot pengaturan;
 *  tahan terus sampai 10 detik → lupakan Wi-Fi & pasangan (mulai dari awal). */
void cekTombol(unsigned long kini) {
  if (digitalRead(PIN_BOOT) == LOW) {
    if (!tBoot) tBoot = kini;
    unsigned long lama = kini - tBoot;
    if (lama >= 10000) { lupakanSemua(); tampil("SEMUA DIHAPUS", "MULAI DARI AWAL"); bunyi(3); delay(2000); ESP.restart(); }
    if (lama >= 3000) { if (lama < 6000) tampil("LEPAS SEKARANG", "= BUKA HOTSPOT"); else tampil("AWAS HAPUS SEMUA", "DLM " + String((10000 - lama) / 1000 + 1) + " DTK! LEPAS"); tPesan = kini; }
  } else if (tBoot) {
    unsigned long lama = kini - tBoot; tBoot = 0;
    if (lama >= 3000 && lama < 10000) mulaiSetupWifi(600000);
    else if (lama >= 50 && lama < 3000) { tBangun = kini + 60000; aturGelap(kini); }   // tekan sebentar: bangunkan layar 1 menit
  }
}

void setup() {
  setCpuFrequencyMhz(160);
  Serial.begin(115200);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_BOOT, INPUT_PULLUP);
  Wire.begin(21, 22);
  pasangLcd();
  angka.setBrightness(5); angkaKata(K_SIP);
  if (!LittleFS.begin(true)) Serial.println("LittleFS gagal");
  muatKonfigurasi();
  WiFi.onEvent([](WiFiEvent_t e, WiFiEventInfo_t info) { alasanWifi = info.wifi_sta_disconnected.reason; }, ARDUINO_EVENT_WIFI_STA_DISCONNECTED);
  buzzer(false);
  pinMode(PIN_DAYA_BUZZER, OUTPUT); digitalWrite(PIN_DAYA_BUZZER, HIGH);   // VCC buzzer boleh dari D33
  Serial.printf("%s %s\n", PENANDA, VERSI_PROGRAM);
  tampil("SIPRES", "SMART ATTENDANCE"); delay(1200);
  tampil(namaAlat.length() ? namaAlat : namaHotspot(), String("RFID+QR  V") + VERSI_PROGRAM); delay(1200);
  tampil("DESIGNED BY", "FATUR RIZKY F."); delay(1000);
  SPI.begin();
  rfid.PCD_Init();
  jumlahAntrean = hitungAntrean();
  configTzTime("WIB-7", "pool.ntp.org", "time.google.com");
  if (wifiNama == "") mulaiSetupWifi(1800000);   // alat baru: hotspot menyala 30 menit
  else {
    sambungWifi(true);
    if (WiFi.status() != WL_CONNECTED) { tampil("WIFI GAGAL", "COBA LAGI..."); WiFi.disconnect(); delay(500); sambungWifi(true); }
  }
  struct tm t; jamSiap = getLocalTime(&t, 3000);
  if (idAlat == "" || kunciAlat == "") mulaiPasang();
  else ping();
  bunyi(1);
  layarDiam();
}

void loop() {
  unsigned long kini = millis();
  if (web) { if (dns) dns->processNextRequest(); web->handleClient(); if ((long)(kini - setupSampai) > 0) hentikanSetupWifi(); }
  if (cobaSambung && millis() - tCobaSambung > 1500) { sambungTanpaHotspot(); return; }
  cekTombol(kini);
  aturGelap(kini);
  if (WiFi.status() != WL_CONNECTED) {
    if (!tWifiPutus) tWifiPutus = kini;
    if (!web && wifiNama.length() && kini - tWifiPutus > 180000) mulaiSetupWifi(600000);   // Wi-Fi gagal >3 menit: buka hotspot
    if (!web && kini - tPing > 20000) { sambungWifi(false); tPing = kini; }
  } else tWifiPutus = 0;
  if (!jamSiap) { struct tm t; if (getLocalTime(&t, 10)) jamSiap = true; }
  if (kodePasang.length() == 6) { if (WiFi.status() == WL_CONNECTED && kini - tPasang > 5000) { tPasang = kini; cekPasang(); } }
  else if (WiFi.status() == WL_CONNECTED && kini - tPing > (gelap ? 60000UL : 30000UL)) { tPing = kini; ping(); }
  if (WiFi.status() == WL_CONNECTED && jumlahAntrean > 0 && kini - tSinkron > 30000) { tSinkron = kini; sinkron(); }
  if (kini - tReset > 600000) { tReset = kini; rfid.PCD_Init(); }

  if (!siaga && rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {
    String uid = "";
    for (byte i = 0; i < rfid.uid.size; i++) { if (rfid.uid.uidByte[i] < 0x10) uid += "0"; uid += String(rfid.uid.uidByte[i], HEX); }
    uid.toUpperCase();
    rfid.PICC_HaltA(); rfid.PCD_StopCrypto1();
    // 1.4.10: kartu yang sama diabaikan selama hasilnya masih tampil (kartu dibiarkan menempel / tergeser tidak menimpa layar).
    if (uid != uidTerakhir || (!tPesan && millis() - tKartu > 4000)) { uidTerakhir = uid; tBangun = kini + 60000 + lamaPesan * 2; aturGelap(kini); prosesKartu(uid); tKartu = millis(); }
  }
  // 1.4.8: tiap layar keterangan tampil selama lamaPesan (Portal › Aturan absen kartu). Kartu baru langsung menggantikan.
  if (tPesan && pesan3.length() && kini - tPesan > lamaPesan) { tampil(pesan3, pesan4); pesan3 = ""; pesan4 = ""; tPesan = kini; }
  if (tPesan && kini - tPesan > lamaPesan) tPesan = 0;
  if (!tPesan && kini - tLayar > (gelap ? 1000UL : 500UL)) { tLayar = kini; layarDiam(); }
  delay(gelap ? 50 : 20);
}
