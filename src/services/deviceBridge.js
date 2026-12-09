/**
 * DeviceBridge — Koneksi otomatis WebSocket langsung ke ESP32 (Single Source of Truth)
 * Tanpa mode simulasi: web otomatis menghubungkan ke ws://<host>/ws saat halaman dibuka
 * dan melakukan auto-reconnect jika koneksi terputus.
 */

export const DEFAULT_DURATIONS_MIN = {
  focus: 25,
  short_break: 5,
  long_break: 15,
};

const DURATIONS_STORAGE_KEY = 'focustune_durations_min_v1';

function loadSavedDurations() {
  try {
    const raw = localStorage.getItem(DURATIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        focus: clampInt(parsed.focus, 5, 90, DEFAULT_DURATIONS_MIN.focus),
        short_break: DEFAULT_DURATIONS_MIN.short_break,
        long_break: DEFAULT_DURATIONS_MIN.long_break,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_DURATIONS_MIN };
}

function saveDurations(durations) {
  try {
    localStorage.setItem(DURATIONS_STORAGE_KEY, JSON.stringify(durations));
  } catch {
    // ignore storage errors
  }
}

function clampInt(val, min, max, fallback) {
  const n = parseInt(val, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function resolveEspHost() {
  const params = new URLSearchParams(window.location.search);
  const queryHost = params.get('host');
  if (queryHost) {
    return queryHost.trim().replace(/^ws:\/\//i, '').replace(/\/ws$/i, '');
  }

  // Jika web diakses langsung dari LittleFS ESP32, gunakan host halaman saat ini
  const host = window.location.host;
  if (
    host &&
    !host.startsWith('localhost') &&
    !host.startsWith('127.0.0.1') &&
    !host.startsWith('[::1]')
  ) {
    return host;
  }

  // Default IP AP / lokal ESP32 saat dibuka dari komputer pengembangan
  return '192.168.4.1';
}

export class DeviceBridge {
  constructor() {
    this.espHost = resolveEspHost();
    this.durationsMin = loadSavedDurations();

    this.ws = null;
    this.reconnectTimer = null;

    this.listeners = new Set();
    this.sessionCompleteListeners = new Set();

    // Canonical state yang disinkronkan dari ESP32
    const focusSec = this.durationsMin.focus * 60;
    this.state = {
      connectionStatus: 'connecting', // 'connected' | 'connecting'
      espHost: this.espHost,
      durationsMin: { ...this.durationsMin },
      timer: {
        mode: 'focus',
        remainingSec: focusSec,
        totalSec: focusSec,
        isRunning: false,
        sessionIndex: 1,
        autoPaused: false,
      },
    };
  }

  start() {
    this._connectWs();
    this._emit();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => this.listeners.delete(fn);
  }

  onSessionComplete(fn) {
    this.sessionCompleteListeners.add(fn);
    return () => this.sessionCompleteListeners.delete(fn);
  }

  getSnapshot() {
    return {
      ...this.state,
      durationsMin: { ...this.state.durationsMin },
      timer: { ...this.state.timer },
    };
  }

  _emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  _emitSessionComplete(completedMode) {
    this.sessionCompleteListeners.forEach((fn) => fn(completedMode));
  }

  _connectWs() {
    this._clearReconnect();
    this.state.connectionStatus = 'connecting';
    this._emit();

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const socket = new WebSocket(`${protocol}://${this.espHost}/ws`);
      this.ws = socket;

      socket.onopen = () => {
        if (this.ws !== socket) return;
        this.state.connectionStatus = 'connected';
        this._emit();
        // Minta state terbaru & sinkronkan pengaturan durasi pilihan pengguna
        this._sendRaw({ type: 'cmd', action: 'get_state' });
        this._sendRaw({
          type: 'cmd',
          action: 'timer_durations',
          value: { ...this.durationsMin },
        });
      };

      socket.onmessage = (event) => {
        if (this.ws !== socket) return;
        try {
          const msg = JSON.parse(event.data);
          this._handleEspMessage(msg);
        } catch {
          // Abaikan pesan yang tidak valid
        }
      };

      socket.onerror = () => {
        if (this.ws !== socket) return;
        this.state.connectionStatus = 'connecting';
        this._emit();
      };

      socket.onclose = () => {
        if (this.ws !== socket) return;
        this.ws = null;
        this.state.connectionStatus = 'connecting';
        this._emit();
        this.reconnectTimer = setTimeout(() => this._connectWs(), 3500);
      };
    } catch {
      this.state.connectionStatus = 'connecting';
      this._emit();
      this.reconnectTimer = setTimeout(() => this._connectWs(), 3500);
    }
  }

  _clearReconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  _sendRaw(payload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }

  _handleEspMessage(msg) {
    if (msg.type === 'state') {
      const prevRemaining = this.state.timer.remainingSec;
      const prevMode = this.state.timer.mode;

      if (msg.timer) {
        this.state.timer = { ...this.state.timer, ...msg.timer };
      }
      if (msg.durationsMin) {
        this.durationsMin = {
          focus: clampInt(msg.durationsMin.focus, 5, 90, this.durationsMin.focus),
          short_break: DEFAULT_DURATIONS_MIN.short_break,
          long_break: DEFAULT_DURATIONS_MIN.long_break,
        };
        this.state.durationsMin = { ...this.durationsMin };
        saveDurations(this.durationsMin);
      }

      this._emit();

      if (prevRemaining > 0 && this.state.timer.remainingSec === 0 && !this.state.timer.isRunning) {
        this._emitSessionComplete(prevMode);
      }
    } else if (msg.type === 'event' && msg.event === 'session_complete') {
      this._emitSessionComplete(msg.mode || this.state.timer.mode);
    }
  }

  // ---- Perintah Timer & Pengaturan Durasi ----

  updateFocusDuration(focusMinutes) {
    this.durationsMin = {
      focus: clampInt(focusMinutes, 5, 90, this.durationsMin.focus),
      short_break: DEFAULT_DURATIONS_MIN.short_break,
      long_break: DEFAULT_DURATIONS_MIN.long_break,
    };
    this.state.durationsMin = { ...this.durationsMin };
    saveDurations(this.durationsMin);

    // Perbarui tampilan timer saat sedang tidak berjalan agar langsung terasa responsif
    if (!this.state.timer.isRunning) {
      const sec = (this.durationsMin[this.state.timer.mode] || this.durationsMin.focus) * 60;
      this.state.timer.totalSec = sec;
      this.state.timer.remainingSec = sec;
    }

    const sent = this._sendRaw({
      type: 'cmd',
      action: 'timer_durations',
      value: { ...this.durationsMin },
    });

    this._emit();
    return sent;
  }

  sendCommand(action, value = null) {
    // Perbarui tampilan mode lokal saat belum berjalan agar tab tetap responsif
    if (action === 'timer_mode' && this.durationsMin[value]) {
      const sec = this.durationsMin[value] * 60;
      this.state.timer.mode = value;
      this.state.timer.isRunning = false;
      this.state.timer.autoPaused = false;
      this.state.timer.totalSec = sec;
      this.state.timer.remainingSec = sec;
      this._emit();
    } else if (action === 'timer_reset') {
      const sec = (this.durationsMin[this.state.timer.mode] || this.durationsMin.focus) * 60;
      this.state.timer.isRunning = false;
      this.state.timer.autoPaused = false;
      this.state.timer.totalSec = sec;
      this.state.timer.remainingSec = sec;
      this._emit();
    }

    const payload = value !== null ? { type: 'cmd', action, value } : { type: 'cmd', action };
    return this._sendRaw(payload);
  }
}
