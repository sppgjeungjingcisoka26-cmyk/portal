/*
  UJI ALAT SIPRES-01 (tanpa Wi-Fi, tanpa Portal, tanpa kunci alat)
  Untuk memastikan kabel benar sebelum memasang program utama.

  Sambungan (sama dengan program utama):
    RC522  SDA→D5  SCK→D18  MOSI→D23  MISO→D19  RST→D4  3.3V→3V3  GND→GND   (JANGAN ke 5V)
    LCD    SDA→D21 SCL→D22  VCC→VIN(5V)  GND→GND
    TM1637 CLK→D26 DIO→D27  VCC→3V3  GND→GND
    Buzzer I/O→D25 VCC→3V3  GND→GND   (boleh belum dipasang)

  Pustaka: MFRC522 (GithubCommunity), LiquidCrystal I2C (Frank de Brabander), TM1637 (Avishay Orpaz)
  Board: ESP32 Dev Module. Buka Serial Monitor 115200 untuk melihat hasil uji.
*/
#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <TM1637Display.h>

#define PIN_SS     5
#define PIN_RST    4
#define PIN_BUZZER 25
#define PIN_TM_CLK 26
#define PIN_TM_DIO 27

MFRC522 rfid(PIN_SS, PIN_RST);
LiquidCrystal_I2C* lcd = nullptr;
TM1637Display angka(PIN_TM_CLK, PIN_TM_DIO);
int jumlah = 0;

void bunyi(int n) {
  for (int i = 0; i < n; i++) { digitalWrite(PIN_BUZZER, HIGH); delay(80); digitalWrite(PIN_BUZZER, LOW); delay(80); }
}

void baris(int b, String t) {
  while (t.length() < 16) t += " ";
  lcd->setCursor(0, b); lcd->print(t.substring(0, 16));
}

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("\n=== UJI ALAT SIPRES-01 ===");
  pinMode(PIN_BUZZER, OUTPUT); digitalWrite(PIN_BUZZER, LOW);

  // 1. LCD: cari alamat I2C (umumnya 0x27 atau 0x3F)
  Wire.begin(21, 22);
  byte alamat[] = { 0x27, 0x3F };
  for (byte a : alamat) {
    Wire.beginTransmission(a);
    if (Wire.endTransmission() == 0) { lcd = new LiquidCrystal_I2C(a, 16, 2); Serial.printf("[OK] LCD ditemukan di alamat 0x%02X\n", a); break; }
  }
  if (!lcd) { Serial.println("[GAGAL] LCD tidak ditemukan: cek SDA→D21, SCL→D22, VCC→VIN, GND"); lcd = new LiquidCrystal_I2C(0x27, 16, 2); }
  lcd->init(); lcd->backlight();
  baris(0, "UJI ALAT SIPRES");
  baris(1, "Memeriksa...");

  // 2. Layar angka TM1637
  angka.setBrightness(5);
  angka.showNumberDec(8888, false);
  Serial.println("[CEK] Layar angka harus menampilkan 8888 lalu 0000");
  delay(800);
  angka.showNumberDec(0, true);

  // 3. RC522
  SPI.begin(18, 19, 23, PIN_SS);
  rfid.PCD_Init();
  delay(50);
  byte v = rfid.PCD_ReadRegister(MFRC522::VersionReg);
  if (v == 0x00 || v == 0xFF) {
    Serial.printf("[GAGAL] RC522 tidak menjawab (0x%02X): cek SDA→D5, SCK→D18, MOSI→D23, MISO→D19, RST→D4, 3.3V, GND\n", v);
    baris(1, "RC522 GAGAL!");
    bunyi(3);
  } else {
    Serial.printf("[OK] RC522 menjawab, versi chip 0x%02X\n", v);
    baris(1, "Tempel kartu...");
    bunyi(1);
  }
  Serial.println("Tempelkan kartu atau gantungan kunci RFID ke RC522.");
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) { delay(50); return; }
  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) { if (rfid.uid.uidByte[i] < 0x10) uid += "0"; uid += String(rfid.uid.uidByte[i], HEX); }
  uid.toUpperCase();
  jumlah++;
  Serial.printf("[KARTU %d] UID %s\n", jumlah, uid.c_str());
  baris(0, "Kartu ke-" + String(jumlah) + " OK");
  baris(1, uid);
  angka.showNumberDec(jumlah, false);
  bunyi(1);
  rfid.PICC_HaltA(); rfid.PCD_StopCrypto1();
  delay(1200);
}
