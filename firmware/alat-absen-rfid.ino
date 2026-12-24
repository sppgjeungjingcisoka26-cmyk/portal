/*
  SIPRES — Sistem Presensi SPPG
  SMART ATTENDANCE DEVICE
  Model      : SIPRES-01
  Technology : RFID + QR CODE
  Version    : 1.0
  Designed, Developed & Assembled by Fatur Rizky Fahriansyah

  Perangkat : ESP32 DevKit V1 + RC522 + LCD 16x2 I2C + buzzer aktif
  Sambungan : (sama dengan Panduan Alat Absen Kartu RFID)
    RC522  SDA→D5  SCK→D18  MOSI→D23  MISO→D19  RST→D4  3.3V→3V3  GND→GND
    LCD    SDA→D21 SCL→D22  VCC→VIN(5V)  GND→GND
    Buzzer I/O→D25  VCC→3V3  GND→GND

  Pustaka Arduino yang perlu dipasang (Library Manager):
    - MFRC522 (GithubCommunity)
    - LiquidCrystal I2C (Frank de Brabander)
  Board: "ESP32 Dev Module" (paket esp32 dari Espressif)

  YANG PERLU DIISI SENDIRI: nama & kata sandi Wi-Fi di bawah.
  ID alat, kunci alat, dan alamat Portal sudah terisi bila program ini diunduh dari
  Portal › Pengaturan › Alat absen › Buat kunci. Jangan bagikan file ini ke orang lain.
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

// ======== ISI DI SINI ========
const char* WIFI_NAMA  = "NAMA_WIFI_DAPUR";
const char* WIFI_SANDI = "KATA_SANDI_WIFI";
// ======== terisi otomatis dari Portal ========
const char* ID_ALAT     = "ISI_ID_ALAT";
const char* KUNCI_ALAT  = "ISI_KUNCI_ALAT";
const char* ALAMAT_API  = "ISI_ALAMAT_API";
// =============================================

const char* VERSI_PROGRAM = "1.0";
const char* MODEL_ALAT = "SIPRES-01";
#define PIN_SS     5
#define PIN_RST    4
#define PIN_BUZZER 25
#define BERKAS_ANTREAN "/antrean.txt"
#define MAKS_ANTREAN 3000

MFRC522 rfid(PIN_SS, PIN_RST);
LiquidCrystal_I2C* lcd = nullptr;

unsigned long tPing = 0, tSinkron = 0, tLayar = 0, tReset = 0, tKartu = 0, tPesan = 0;
String uidTerakhir = "";
int jumlahAntrean = 0;
bool jamSiap = false;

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
  if (WiFi.status() != WL_CONNECTED) return false;
  WiFiClientSecure klien; klien.setInsecure();
  HTTPClient http;
  http.setFollowRedirects(HTTPC_FORCE_FOLLOW_REDIRECTS);
  http.setTimeout(20000);
  if (!http.begin(klien, ALAMAT_API)) return false;
  http.addHeader("Content-Type", "text/plain;charset=utf-8");
  String badan = String("{\"aksi\":\"rfid\",\"data\":{\"perangkat\":\"") + ID_ALAT + "\",\"kunci\":\"" + KUNCI_ALAT + "\",\"jenis\":\"" + jenis +
                 "\",\"versi\":\"" + VERSI_PROGRAM + "\",\"antrean\":" + jumlahAntrean + isiTambahan + "}}";
  int kode = http.POST(badan);
  if (kode == 200) jawaban = http.getString();
  http.end();
  return kode == 200 && jawaban.indexOf("\"ok\"") >= 0;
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

// ---------- Wi-Fi ----------
void sambungWifi(bool tunggu) {
  if (WiFi.status() == WL_CONNECTED) return;
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_NAMA, WIFI_SANDI);
  if (!tunggu) return;
  tampil("MENYAMBUNG WIFI", WIFI_NAMA);
  unsigned long t0 = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t0 < 15000) delay(250);
}
void ping() {
  String jwb;
  if (!kirim("PING", "", jwb)) return;
  if (ambil(jwb, "ok") != "true") {
    if (ambil(jwb, "kode") == "ALAT") { tampil("ALAT TDK DIKENAL", "CEK ID & KUNCI"); bunyi(3); tPesan = millis(); }
    return;
  }
  if (!jamSiap) setelJamDari(ambil(jwb, "jam"));
  if (ambil(jwb, "mode") == "DAFTAR") { tampil("MODE DAFTAR", bersih(ambil(jwb, "l2"))); tPesan = millis(); }
}

void layarDiam() {
  String w = jamSekarang();
  String bawah = (w.length() ? w.substring(11, 16) : "--:--");
  bawah += WiFi.status() == WL_CONNECTED ? "   ONLINE" : "  OFFLINE";
  if (jumlahAntrean > 0) bawah = (w.length() ? w.substring(11, 16) : "--:--") + " ANTRE " + String(jumlahAntrean);
  tampil("TEMPEL KARTU", bawah);
}

// ---------- kartu ditempel ----------
void prosesKartu(const String& uid) {
  tampil("MEMPROSES...", "JANGAN DIANGKAT");
  String jwb;
  if (kirim("ABSEN", ",\"uid\":\"" + uid + "\"", jwb)) {
    if (ambil(jwb, "ok") == "true") {
      if (!jamSiap) setelJamDari(ambil(jwb, "jam"));
      tampil(bersih(ambil(jwb, "l1")), bersih(ambil(jwb, "l2")));
      bunyi(ambil(jwb, "bunyi").toInt());
    } else {
      tampil("DITOLAK PORTAL", bersih(ambil(jwb, "pesan")));
      bunyi(3);
    }
  } else if (simpanOffline(uid)) {
    tampil("TERSIMPAN", "OFFLINE " + jamSekarang().substring(11, 16));
    bunyi(2);
  } else {
    tampil("GAGAL KIRIM", jamSiap ? "MEMORI PENUH" : "JAM BELUM SIAP");
    bunyi(3);
  }
  tPesan = millis();
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_BUZZER, OUTPUT); digitalWrite(PIN_BUZZER, LOW);
  Wire.begin(21, 22);
  pasangLcd();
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
  sambungWifi(true);
  struct tm t; jamSiap = getLocalTime(&t, 5000);
  ping();
  bunyi(1);
  layarDiam();
}

void loop() {
  unsigned long kini = millis();
  if (WiFi.status() != WL_CONNECTED && kini - tPing > 20000) { sambungWifi(false); tPing = kini; }
  if (!jamSiap) { struct tm t; if (getLocalTime(&t, 10)) jamSiap = true; }
  if (WiFi.status() == WL_CONNECTED && kini - tPing > 60000) { tPing = kini; ping(); }
  if (WiFi.status() == WL_CONNECTED && jumlahAntrean > 0 && kini - tSinkron > 30000) { tSinkron = kini; sinkron(); }
  if (kini - tReset > 600000) { tReset = kini; rfid.PCD_Init(); }

  if (rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {
    String uid = "";
    for (byte i = 0; i < rfid.uid.size; i++) { if (rfid.uid.uidByte[i] < 0x10) uid += "0"; uid += String(rfid.uid.uidByte[i], HEX); }
    uid.toUpperCase();
    rfid.PICC_HaltA(); rfid.PCD_StopCrypto1();
    if (uid != uidTerakhir || kini - tKartu > 4000) { uidTerakhir = uid; tKartu = kini; prosesKartu(uid); }
  }
  if (tPesan && kini - tPesan > 3500) tPesan = 0;
  if (!tPesan && kini - tLayar > 1000) { tLayar = kini; layarDiam(); }
  delay(30);
}
