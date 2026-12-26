/*
  SIPRES — Sistem Presensi SPPG
  SMART ATTENDANCE DEVICE
  Model      : SIPRES-01
  Technology : RFID + QR CODE
  Version    : 1.3
  Designed, Developed & Assembled by Fatur Rizky Fahriansyah

  Perangkat : ESP32 DevKit V1 + RC522 + LCD 16x2 I2C + buzzer aktif
  Sambungan : (sama dengan Panduan Alat Absen Kartu RFID)
    RC522  SDA→D5  SCK→D18  MOSI→D23  MISO→D19  RST→D4  3.3V→3V3  GND→GND
    LCD    SDA→D21 SCL→D22  VCC→VIN(5V)  GND→GND
    Buzzer I/O→D25  VCC→3V3  GND→GND
    Layar angka TM1637 (opsional)  CLK→D26  DIO→D27  VCC→3V3  GND→GND

  Pustaka Arduino yang perlu dipasang (Library Manager):
    - MFRC522 (GithubCommunity)
    - LiquidCrystal I2C (Frank de Brabander)
    - TM1637 (Avishay Orpaz) — untuk layar angka 4 digit
  Board: "ESP32 Dev Module" (paket esp32 dari Espressif)

  SIAP PAKAI: bila diunduh dari Portal › Pengaturan › Alat absen › Buat kunci, ID alat,
  kunci, alamat Portal, dan (bila diisi di layar itu) Wi-Fi sudah terisi. Tinggal Upload.
  1.3 — semua diatur dari Portal tanpa membongkar kotak (Pengaturan › Alat absen › Perintah):
    ganti Wi-Fi, buka hotspot pengaturan, nyalakan ulang, kirim/hapus antrean, siaga/aktif,
    perbarui program. Bila Wi-Fi gagal >3 menit, hotspot "SIPRES-01-SETUP" menyala sendiri
    (sandinya tampil di layar) — buka http://192.168.4.1 dari HP. Tombol BOOT saat menyala
    tetap bisa dipakai. Kegagalan kirim dilaporkan ke Portal (kode HTTP) agar mudah dicek.
  Jangan bagikan file ini ke orang lain.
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
#include <Preferences.h>
#include <Update.h>
#include <TM1637Display.h>
#include "mbedtls/base64.h"

// ======== ISI DI SINI ========
const char* WIFI_NAMA  = "NAMA_WIFI_DAPUR";
const char* WIFI_SANDI = "KATA_SANDI_WIFI";
// ======== terisi otomatis dari Portal ========
const char* ID_ALAT     = "ISI_ID_ALAT";
const char* KUNCI_ALAT  = "ISI_KUNCI_ALAT";
const char* ALAMAT_API  = "ISI_ALAMAT_API";
// =============================================

const char* VERSI_PROGRAM = "1.3";
const char* MODEL_ALAT = "SIPRES-01";
#define PIN_SS     5
#define PIN_RST    4
#define PIN_BUZZER 25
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

unsigned long tPing = 0, tSinkron = 0, tLayar = 0, tReset = 0, tKartu = 0, tPesan = 0;
String uidTerakhir = "";
int jumlahAntrean = 0, hadirHariIni = -1, totalHariIni = 0;
bool jamSiap = false;
String galatKirim = "";            // kegagalan kirim terakhir; dilaporkan ke Portal pada kiriman berikutnya
bool siaga = false;                  // dari Portal: alat tidak menerima kartu (di luar jam / dimatikan)
String modeAngka = "JAM";            // isi layar angka: JAM atau HADIR (Pengaturan › Alat absen)
unsigned long tWifiPutus = 0;
WebServer* web = nullptr;           // hotspot pengaturan Wi-Fi (aktif bila tidak null)
unsigned long setupSampai = 0;

// ---------- identitas alat: disimpan di memori alat agar program umum (pembaruan lewat Wi-Fi) tetap mengenali alatnya ----------
String idAlat = "", kunciAlat = "", alamatApi = "";
void muatKredensial() {
  bool dariProgram = String(ID_ALAT).indexOf("ISI_") != 0 && String(KUNCI_ALAT).indexOf("ISI_") != 0;
  simpanan.begin("sipres", false);
  if (dariProgram) {
    simpanan.putString("id", ID_ALAT); simpanan.putString("kunci", KUNCI_ALAT);
    if (String(ALAMAT_API).indexOf("https://") == 0) simpanan.putString("api", ALAMAT_API);
  }
  idAlat = simpanan.getString("id", ""); kunciAlat = simpanan.getString("kunci", ""); alamatApi = simpanan.getString("api", "");
  simpanan.end();
}

// ---------- layar angka 4 digit (TM1637) ----------
const uint8_t K_IN[4]  = { 0x00, 0x30, 0x54, 0x00 };   // " In "
const uint8_t K_OUT[4] = { 0x3F, 0x1C, 0x78, 0x00 };   // "Out "
const uint8_t K_ERR[4] = { 0x00, 0x79, 0x50, 0x50 };   // " Err"
const uint8_t K_OFF[4] = { 0x00, 0x3F, 0x71, 0x71 };   // " OFF"
const uint8_t K_STRIP[4] = { 0x40, 0x40, 0x40, 0x40 }; // "----"
const uint8_t K_SIP[4] = { 0x6D, 0x30, 0x73, 0x50 };   // "SIPr"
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
void bunyi(int pola) {
  int n = pola <= 0 ? 0 : pola == 1 ? 1 : pola == 2 ? 2 : 3;
  int lama = pola == 1 ? 180 : 90;
  for (int i = 0; i < n; i++) { digitalWrite(PIN_BUZZER, HIGH); delay(lama); digitalWrite(PIN_BUZZER, LOW); delay(90); }
}
void pasangLcd() {
  byte alamat[2] = {0x27, 0x3F};
  for (int i = 0; i < 2; i++) {
    Wire.beginTransmission(alamat[i]);
    if (Wire.endTransmission() == 0) { lcd = new LiquidCrystal_I2C(alamat[i], 16, 2); break; }
  }
  if (!lcd) lcd = new LiquidCrystal_I2C(0x27, 16, 2);
  lcd->init(); lcd->backlight();
}

// ---------- waktu ----------
String jamSekarang(bool detik = false) {
  struct tm t;
  if (!getLocalTime(&t, 50)) return "";
  char b[24];
  strftime(b, sizeof(b), detik ? "%Y-%m-%d %H:%M:%S" : "%Y-%m-%d %H:%M", &t);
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
    // Apps Script menjawab POST dengan pengalihan 302 ke script.googleusercontent.com.
    // 1.3: pengalihan diikuti sendiri dengan GET (lebih andal daripada pengalihan otomatis HTTPClient).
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
  if (jumlahAntrean <= 0 || WiFi.status() != WL_CONNECTED) return;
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

// ---------- Wi-Fi: tersimpan di alat (diatur dari HP) atau dari program ----------
String wifiNama = "", wifiSandi = "";
void muatWifi() {
  bool dariProgram = String(WIFI_NAMA) != "NAMA_WIFI_DAPUR" && String(WIFI_NAMA).length() > 0;
  simpanan.begin("sipres", false);
  if (dariProgram && simpanan.getString("wprog", "") != String(WIFI_NAMA)) {
    simpanan.putString("ssid", WIFI_NAMA); simpanan.putString("pass", WIFI_SANDI); simpanan.putString("wprog", WIFI_NAMA);
  }
  wifiNama = simpanan.getString("ssid", ""); wifiSandi = simpanan.getString("pass", "");
  simpanan.end();
}
void sambungWifi(bool tunggu) {
  if (WiFi.status() == WL_CONNECTED) return;
  if (!web) WiFi.mode(WIFI_STA);
  WiFi.begin(wifiNama.c_str(), wifiSandi.c_str());
  if (!tunggu) return;
  tampil("MENYAMBUNG WIFI", wifiNama);
  unsigned long t0 = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t0 < 15000) delay(250);
}
String sandiSetup() { String k = kunciAlat; return k.length() >= 8 ? k.substring(k.length() - 8) : String("sipres01"); }
String htmlAman(const String& s) { String o; for (unsigned int i = 0; i < s.length(); i++) { char c = s[i]; if (c == '<') o += "&lt;"; else if (c == '>') o += "&gt;"; else if (c == '"') o += "&quot;"; else if (c == '&') o += "&amp;"; else o += c; } return o; }
/** Hotspot pengaturan Wi-Fi (1.3: tanpa menghentikan alat). HP tersambung ke SIPRES-01-SETUP lalu membuka 192.168.4.1.
 *  Menyala: tombol BOOT saat alat menyala, perintah Portal "Buka hotspot", atau otomatis bila Wi-Fi gagal >3 menit. */
void hentikanSetupWifi() {
  if (!web) return;
  web->stop(); delete web; web = nullptr;
  WiFi.softAPdisconnect(true); WiFi.mode(WIFI_STA);
  if (wifiNama.length()) WiFi.begin(wifiNama.c_str(), wifiSandi.c_str());
}
void mulaiSetupWifi(unsigned long lamaMs) {
  setupSampai = millis() + lamaMs;
  if (web) return;
  String namaAp = String(MODEL_ALAT) + "-SETUP";
  WiFi.mode(WIFI_AP_STA); WiFi.softAP(namaAp.c_str(), sandiSetup().c_str());
  if (wifiNama.length()) WiFi.begin(wifiNama.c_str(), wifiSandi.c_str());
  web = new WebServer(80);
  web->on("/", []() {
    int n = WiFi.scanNetworks();
    String daftar = "";
    for (int i = 0; i < n && i < 15; i++) daftar += "<option value=\"" + htmlAman(WiFi.SSID(i)) + "\">";
    web->send(200, "text/html", String("<!doctype html><meta name=viewport content='width=device-width'><title>") + MODEL_ALAT + "</title>"
      "<body style='font-family:sans-serif;max-width:420px;margin:24px auto;padding:0 16px;background:#1d1033;color:#fff'>"
      "<h2 style='letter-spacing:.15em'>SIPRES</h2><p>" + MODEL_ALAT + " &middot; Atur Wi-Fi dapur (2,4 GHz)</p><p style='opacity:.75'>Wi-Fi sekarang: " + htmlAman(wifiNama) + (WiFi.status() == WL_CONNECTED ? " (tersambung)" : " (belum tersambung)") + "</p>"
      "<form method=post action=/simpan><p>Nama Wi-Fi<br><input name=s list=w required style='width:100%;padding:10px'><datalist id=w>" + daftar + "</datalist></p>"
      "<p>Kata sandi Wi-Fi<br><input name=p type=password style='width:100%;padding:10px'></p>"
      "<button style='width:100%;padding:12px;background:#c9b3e3;border:0;font-weight:bold'>Simpan &amp; nyalakan ulang</button></form></body>");
  });
  web->on("/simpan", HTTP_POST, []() {
    String s = web->arg("s"), p = web->arg("p");
    if (s.length() < 1 || s.length() > 32 || p.length() > 63) { web->send(400, "text/plain", "Nama/sandi Wi-Fi tidak valid"); return; }
    simpanan.begin("sipres", false); simpanan.putString("ssid", s); simpanan.putString("pass", p); simpanan.end();
    web->send(200, "text/html", "<meta name=viewport content='width=device-width'><body style='font-family:sans-serif;padding:24px'>Tersimpan. Alat menyala ulang dan menyambung ke " + htmlAman(s) + ".</body>");
    tampil("WIFI TERSIMPAN", "MENYALA ULANG");
    bunyi(1); delay(1500); ESP.restart();
  });
  web->begin();
  tampil(namaAp, "SANDI " + sandiSetup()); bunyi(2); tPesan = millis();
}
/** Ganti Wi-Fi dari Portal: coba Wi-Fi baru 25 detik; bila gagal kembali ke Wi-Fi lama dan laporkan ke Portal. */
void gantiWifi(const String& nama, const String& sandi) {
  if (!nama.length()) return;
  String lamaN = wifiNama, lamaS = wifiSandi;
  tampil("GANTI WIFI", nama);
  WiFi.disconnect(); delay(300); WiFi.begin(nama.c_str(), sandi.c_str());
  unsigned long t0 = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t0 < 25000) delay(250);
  if (WiFi.status() == WL_CONNECTED) {
    simpanan.begin("sipres", false); simpanan.putString("ssid", nama); simpanan.putString("pass", sandi); simpanan.end();
    wifiNama = nama; wifiSandi = sandi; tampil("WIFI BARU OK", nama); bunyi(1);
  } else {
    WiFi.disconnect(); delay(300); WiFi.begin(lamaN.c_str(), lamaS.c_str());
    t0 = millis(); while (WiFi.status() != WL_CONNECTED && millis() - t0 < 20000) delay(250);
    galatKirim = "WIFI BARU GAGAL: " + nama; tampil("WIFI BARU GAGAL", "KEMBALI KE LAMA"); bunyi(3);
  }
  tPesan = millis();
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

void sinkron();
/** Perintah dari Portal: RESTART, BUNYI (uji), SINKRON, PERBARUI, HAPUS_ANTREAN, SETUP_WIFI, WIFI. */
void jalankanPerintah(const String& p, const String& jwb) {
  if (p == "RESTART") { tampil("PERINTAH PORTAL", "MENYALA ULANG"); bunyi(1); delay(1200); ESP.restart(); }
  else if (p == "BUNYI") { tampil("UJI BUNYI", "1x 2x 3x"); bunyi(1); delay(600); bunyi(2); delay(600); bunyi(3); angkaKata(K_IN); delay(700); angkaKata(K_OUT); delay(700); angkaKata(K_ERR); delay(700); tPesan = millis(); }
  else if (p == "SINKRON") { tSinkron = 0; sinkron(); }
  else if (p == "PERBARUI") { String v = ambil(jwb, "otaVersi"); long u = ambil(jwb, "otaUkuran").toInt(); if (v.length() && u > 0) otaPerbarui(v, u, ambil(jwb, "otaMd5")); }
  else if (p == "HAPUS_ANTREAN") { LittleFS.remove(BERKAS_ANTREAN); jumlahAntrean = 0; tampil("ANTREAN DIHAPUS", "PERINTAH PORTAL"); bunyi(1); tPesan = millis(); }
  else if (p == "SETUP_WIFI") mulaiSetupWifi(600000);
  else if (p == "WIFI") gantiWifi(ambil(jwb, "wifiNama"), ambil(jwb, "wifiSandi"));
}

void ping() {
  String jwb;
  String sehat = ",\"rssi\":" + String(WiFi.RSSI()) + ",\"uptime\":" + String(millis() / 1000) + ",\"heap\":" + String(ESP.getFreeHeap()) + ",\"suhu\":" + String(temperatureRead(), 1);
  if (!kirim("PING", sehat, jwb)) return;
  if (ambil(jwb, "ok") != "true") {
    if (ambil(jwb, "kode") == "ALAT") { tampil("ALAT TDK DIKENAL", "CEK ID & KUNCI"); angkaKata(K_ERR); bunyi(3); tPesan = millis(); }
    return;
  }
  if (!jamSiap) setelJamDari(ambil(jwb, "jam"));
  String h = ambil(jwb, "hadir"), t = ambil(jwb, "total");
  if (h.length()) { hadirHariIni = h.toInt(); totalHariIni = t.toInt(); }
  bool siagaBaru = ambil(jwb, "siaga") == "true";
  if (siagaBaru != siaga) { siaga = siagaBaru; if (lcd) { if (siaga) lcd->noBacklight(); else lcd->backlight(); } angka.setBrightness(siaga ? 0 : 5); layarA = ""; }
  String ma = ambil(jwb, "angka"); if (ma == "JAM" || ma == "HADIR") modeAngka = ma;
  if (ambil(jwb, "mode") == "DAFTAR") { tampil("MODE DAFTAR", bersih(ambil(jwb, "l2"))); tPesan = millis(); }
  String p = ambil(jwb, "perintah");
  if (p.length()) jalankanPerintah(p, jwb);
}

/** Layar menunggu (1.3, tanpa jam ganda):
 *  - Layar angka "JAM": jam besar di layar angka; LCD menampilkan jumlah hadir & status sambungan.
 *  - Layar angka "HADIR": jumlah hadir di layar angka; LCD menampilkan jam & status.
 *  Status: ONLINE, OFFLINE (Wi-Fi putus), SERVER? (Wi-Fi ada tapi Portal tidak menjawab), ANTRE n (absen menunggu terkirim). */
void layarDiam() {
  String w = jamSekarang();
  String jam = w.length() ? w.substring(11, 16) : "--:--";
  unsigned long dtk = millis() / 1000;
  bool online = WiFi.status() == WL_CONNECTED, server = online && galatKirim.length() == 0;
  if (siaga) { tampil("ALAT SIAGA", jam + " TUNGGU JAM"); angkaJam(dtk % 2 == 0); return; }
  if (web && (dtk % 10) < 4) { tampil(String(MODEL_ALAT) + "-SETUP", "SANDI " + sandiSetup()); return; }
  String status = !online ? "OFFLINE" : !server ? "SERVER?" : "ONLINE";
  if (jumlahAntrean > 0) status = "ANTRE " + String(jumlahAntrean) + (online ? (server ? "" : " ?") : " OFF");
  String hadir = hadirHariIni >= 0 && totalHariIni > 0 ? "HADIR " + String(hadirHariIni) + "/" + String(totalHariIni) : "";
  if (modeAngka == "HADIR") {
    tampil("TEMPEL KARTU", jam + " " + status);
    if (!online && (dtk % 10) >= 8) angkaKata(K_OFF); else angkaHadir();
  } else {
    bool giliranHadir = hadir.length() && (dtk % 10) < 5 && jumlahAntrean == 0 && server;
    tampil("TEMPEL KARTU", giliranHadir ? hadir : status);
    if (!online && (dtk % 10) >= 8) angkaKata(K_OFF); else angkaJam(dtk % 2 == 0);
  }
}

// ---------- kartu ditempel ----------
void prosesKartu(const String& uid) {
  tampil("MEMPROSES...", "JANGAN DIANGKAT");
  String jwb;
  if (kirim("ABSEN", ",\"uid\":\"" + uid + "\"", jwb)) {
    if (ambil(jwb, "ok") == "true") {
      if (!jamSiap) setelJamDari(ambil(jwb, "jam"));
      tampil(bersih(ambil(jwb, "l1")), bersih(ambil(jwb, "l2")));
      int b = ambil(jwb, "bunyi").toInt(); String j = ambil(jwb, "jenis");
      if (b == 3) angkaKata(K_ERR); else if (j == "MASUK") { angkaKata(K_IN); if (ambil(jwb, "ganda") != "true" && hadirHariIni >= 0) hadirHariIni++; } else if (j == "PULANG") angkaKata(K_OUT); else angkaKata(K_STRIP);
      bunyi(b);
    } else {
      tampil("DITOLAK PORTAL", bersih(ambil(jwb, "pesan")));
      angkaKata(K_ERR); bunyi(3);
    }
  } else if (simpanOffline(uid)) {
    tampil("TERSIMPAN", "OFFLINE " + jamSekarang().substring(11, 16));
    angkaKata(K_OFF); bunyi(2);
  } else {
    tampil("GAGAL KIRIM", jamSiap ? "MEMORI PENUH" : "JAM BELUM SIAP");
    angkaKata(K_ERR); bunyi(3);
  }
  tPesan = millis();
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_BUZZER, OUTPUT); digitalWrite(PIN_BUZZER, LOW);
  Wire.begin(21, 22);
  pasangLcd();
  angka.setBrightness(5); angkaKata(K_SIP);
  tampil("SIPRES", "SMART ATTENDANCE");
  delay(1500);
  tampil(String("MODEL ") + MODEL_ALAT, String("RFID+QR  V") + VERSI_PROGRAM);
  delay(1500);
  tampil("DESIGNED BY", "FATUR RIZKY F.");
  delay(1200);
  SPI.begin();
  rfid.PCD_Init();
  if (!LittleFS.begin(true)) Serial.println("LittleFS gagal");
  jumlahAntrean = hitungAntrean();
  configTzTime("WIB-7", "pool.ntp.org", "time.google.com");
  pinMode(PIN_BOOT, INPUT_PULLUP);
  muatKredensial();
  if (idAlat == "" || kunciAlat == "") { tampil("BELUM ADA KUNCI", "UNDUH DR PORTAL"); angkaKata(K_ERR); }
  muatWifi();
  if (digitalRead(PIN_BOOT) == LOW || wifiNama == "") mulaiSetupWifi(600000);
  if (wifiNama.length() && !web) {
    sambungWifi(true);
    if (WiFi.status() != WL_CONNECTED) { tampil("WIFI GAGAL", "COBA LAGI..."); WiFi.disconnect(); delay(500); sambungWifi(true); }
  }
  struct tm t; jamSiap = getLocalTime(&t, 5000);
  ping();
  bunyi(1);
  layarDiam();
}

void loop() {
  unsigned long kini = millis();
  if (web) { web->handleClient(); if ((long)(kini - setupSampai) > 0) hentikanSetupWifi(); }
  if (WiFi.status() != WL_CONNECTED) {
    if (!tWifiPutus) tWifiPutus = kini;
    if (!web && kini - tWifiPutus > 180000) mulaiSetupWifi(600000);   // Wi-Fi gagal >3 menit: buka hotspot pengaturan
    if (!web && kini - tPing > 20000) { sambungWifi(false); tPing = kini; }
  } else tWifiPutus = 0;
  if (!jamSiap) { struct tm t; if (getLocalTime(&t, 10)) jamSiap = true; }
  if (WiFi.status() == WL_CONNECTED && kini - tPing > 30000) { tPing = kini; ping(); }
  if (WiFi.status() == WL_CONNECTED && jumlahAntrean > 0 && kini - tSinkron > 30000) { tSinkron = kini; sinkron(); }
  if (kini - tReset > 600000) { tReset = kini; rfid.PCD_Init(); }

  if (!siaga && rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {
    String uid = "";
    for (byte i = 0; i < rfid.uid.size; i++) { if (rfid.uid.uidByte[i] < 0x10) uid += "0"; uid += String(rfid.uid.uidByte[i], HEX); }
    uid.toUpperCase();
    rfid.PICC_HaltA(); rfid.PCD_StopCrypto1();
    if (uid != uidTerakhir || kini - tKartu > 4000) { uidTerakhir = uid; tKartu = kini; prosesKartu(uid); }
  }
  if (tPesan && kini - tPesan > 3500) tPesan = 0;
  if (!tPesan && kini - tLayar > 500) { tLayar = kini; layarDiam(); }
  delay(30);
}
