# FocusTune Web

Aplikasi *companion dashboard* untuk perangkat IoT belajar **FocusTune (ESP32)** dengan tampilan bersih, unisex (biru), mendukung **Tema Terang/Gelap**, pengaturan **Durasi Fokus**, penyimpanan **Daftar Tugas** di `localStorage`, serta sinkronisasi otomatis WebSocket ke ESP32.

## Pembagian Tugas Web vs Alat (Anti-Kedobel)
- **Alat FocusTune (ESP32)**: Menjalankan timer, menampilkan kondisi 4 sensor meja (DHT22, LDR, MQ-135, PIR) di layar dashboard alat, memicu *auto-pause* PIR, serta mengatur musik & volume DFPlayer Mini lewat tombol fisik dan rotary encoder.
- **FocusTune Web**: Pusat manajemen **Daftar Tugas** (`localStorage`), pengaturan **Durasi Fokus**, dan sinkronisasi **Timer Pomodoro** bersama maskot reaktif **Tuni**.

## Cara Menjalankan
```powershell
python -m http.server 4173
```
Buka `http://localhost:4173` di browser (atau unggah langsung ke LittleFS ESP32).

## Sinkronisasi Wi-Fi WebSocket (`ws://<host>/ws`)
Web otomatis terhubung ke `ws://<host-halaman>/ws` saat diakses dari ESP32 (atau `ws://192.168.4.1/ws` saat dibuka di komputer lokal; bisa ditimpa lewat `?host=192.168.x.x`).

- **ESP32 → Web (`state`)**:
  ```json
  {
    "type": "state",
    "timer": { "mode": "focus", "remainingSec": 1482, "totalSec": 1500, "isRunning": true, "sessionIndex": 1, "autoPaused": false }
  }
  ```
- **Web → ESP32 (`cmd`)**:
  - `{"type":"cmd","action":"get_state"}`
  - `{"type":"cmd","action":"timer_toggle"}`
  - `{"type":"cmd","action":"timer_reset"}`
  - `{"type":"cmd","action":"timer_mode","value":"focus|short_break|long_break"}`
  - `{"type":"cmd","action":"timer_durations","value":{"focus":25,"short_break":5,"long_break":15}}`
