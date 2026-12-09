import { DeviceBridge, DEFAULT_DURATIONS_MIN } from './services/deviceBridge.js';
import { TaskStore } from './services/taskStore.js';
import { getMascotState, renderMascotSvg } from './components/mascot.js';

const RING_CIRCUMFERENCE = 2 * Math.PI * 96; // r = 96
const THEME_STORAGE_KEY = 'focustune_theme_v1';

const bridge = new DeviceBridge();
const taskStore = new TaskStore();

// ---- DOM Elements ----
const elGreeting = document.getElementById('greetingText');
const elDailyMinutes = document.getElementById('dailyMinutesLabel');
const elConnBadge = document.getElementById('connectionBadge');
const elConnLabel = document.getElementById('connectionLabel');

const btnThemeToggle = document.getElementById('btnThemeToggle');
const iconSun = document.getElementById('iconSun');
const iconMoon = document.getElementById('iconMoon');

const elModeTabs = document.querySelectorAll('.mode-tab');
const btnToggleDurationPanel = document.getElementById('btnToggleDurationPanel');
const elDurationPanel = document.getElementById('durationPanel');
const inputFocusMin = document.getElementById('inputFocusMin');
const valFocusMin = document.getElementById('valFocusMin');
const btnResetDurations = document.getElementById('btnResetDurations');

const elActiveTaskName = document.getElementById('activeTaskName');
const elMascotSpeech = document.getElementById('mascotSpeech');
const elMascotContainer = document.getElementById('mascotContainer');
const elTimerRingFill = document.getElementById('timerRingFill');
const elTimerStatusPill = document.getElementById('timerStatusPill');
const elTimerDisplay = document.getElementById('timerDisplay');
const elSessionDots = document.getElementById('sessionDots');
const elSessionLabel = document.getElementById('sessionLabel');
const elAutoPauseBanner = document.getElementById('autoPauseBanner');

const btnToggleTimer = document.getElementById('btnToggleTimer');
const btnToggleTimerText = document.getElementById('btnToggleTimerText');
const iconPlay = document.getElementById('iconPlay');
const iconPause = document.getElementById('iconPause');
const btnResetTimer = document.getElementById('btnResetTimer');

// Tasks
const taskCounterBadge = document.getElementById('taskCounterBadge');
const addTaskForm = document.getElementById('addTaskForm');
const taskTitleInput = document.getElementById('taskTitleInput');
const btnSessionMinus = document.getElementById('btnSessionMinus');
const btnSessionPlus = document.getElementById('btnSessionPlus');
const targetSessionsValue = document.getElementById('targetSessionsValue');
const focusSessionMinutesNote = document.getElementById('focusSessionMinutesNote');
const taskList = document.getElementById('taskList');
const taskEmptyState = document.getElementById('taskEmptyState');

const toastContainer = document.getElementById('toastContainer');

// ---- Theme (Light / Dark Mode) ----
function applyTheme(theme) {
  const safeTheme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', safeTheme);
  iconSun.hidden = safeTheme !== 'dark';
  iconMoon.hidden = safeTheme === 'dark';
  try {
    localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
  } catch {
    // ignore
  }
}

function initTheme() {
  let saved = 'light';
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY) || 'light';
  } catch {
    saved = 'light';
  }
  applyTheme(saved);
}

btnThemeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

// ---- Utilities ----
function formatTime(sec) {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getGreetingByHour() {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi! Ayo mulai sesi fokus pertamamu.';
  if (h < 15) return 'Selamat siang! Tetap tenang dan fokus bertahap.';
  if (h < 19) return 'Selamat sore! Sedikit lagi target hari ini tercapai.';
  return 'Selamat malam! Jangan lupa pencahayaan meja yang cukup.';
}

function showToast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 3000);
}

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.5);
    });
  } catch {
    // ignore autoplay restriction
  }
}

// ---- Render Device State ----
let lastMascotMood = null;

function renderDeviceState(state) {
  const { timer, connectionStatus, durationsMin } = state;

  // Theme mode (Fokus / Istirahat)
  document.body.setAttribute('data-mode', timer.mode);

  // Sync dynamic focus session duration note in Task Manager
  if (durationsMin && focusSessionMinutesNote) {
    focusSessionMinutesNote.textContent = String(durationsMin.focus);
  }

  // Sync focus duration slider & filled track
  if (durationsMin) {
    syncSliderVisual(inputFocusMin, durationsMin.focus, valFocusMin, 'mnt');
  }

  // Connection badge (ringkas: hijau Terhubung / merah Menghubungkan...)
  elConnBadge.className = 'conn-badge';
  if (connectionStatus === 'connected') {
    elConnBadge.classList.add('conn-connected');
    elConnLabel.textContent = 'Terhubung ke FocusTune';
  } else {
    elConnBadge.classList.add('conn-connecting');
    elConnLabel.textContent = 'Menghubungkan...';
  }

  // Mode tabs
  elModeTabs.forEach((tab) => {
    const active = tab.dataset.mode === timer.mode;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  // Timer readout & ring
  elTimerDisplay.textContent = formatTime(timer.remainingSec);
  const progress = timer.totalSec > 0 ? 1 - timer.remainingSec / timer.totalSec : 0;
  elTimerRingFill.style.strokeDasharray = String(RING_CIRCUMFERENCE);
  elTimerRingFill.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - progress));

  if (timer.autoPaused) {
    elTimerStatusPill.textContent = 'Auto-Pause PIR';
  } else if (timer.isRunning) {
    elTimerStatusPill.textContent = timer.mode === 'focus' ? 'Sedang Fokus' : 'Sedang Istirahat';
  } else if (timer.remainingSec === 0) {
    elTimerStatusPill.textContent = 'Sesi Selesai!';
  } else if (timer.remainingSec < timer.totalSec) {
    elTimerStatusPill.textContent = 'Dijeda';
  } else {
    elTimerStatusPill.textContent = 'Siap Mulai';
  }

  // Session dots (1..4 baku)
  elSessionDots.innerHTML = '';
  for (let i = 1; i <= 4; i++) {
    const dot = document.createElement('span');
    dot.className = 'session-dot';
    if (i < timer.sessionIndex) dot.classList.add('is-done');
    else if (i === timer.sessionIndex) dot.classList.add('is-current');
    elSessionDots.appendChild(dot);
  }
  elSessionLabel.textContent = `Sesi ${timer.sessionIndex} dari 4`;

  // Auto-pause banner
  elAutoPauseBanner.hidden = !timer.autoPaused;

  // Toggle button state
  iconPlay.hidden = timer.isRunning;
  iconPause.hidden = !timer.isRunning;
  if (timer.isRunning) {
    btnToggleTimerText.textContent = 'Jeda';
  } else {
    btnToggleTimerText.textContent = timer.mode === 'focus' ? 'Mulai Fokus' : 'Mulai Istirahat';
  }

  // Mascot reactive update
  const mascotState = getMascotState(state);
  elMascotSpeech.textContent = mascotState.speech;
  if (mascotState.mood !== lastMascotMood) {
    lastMascotMood = mascotState.mood;
    elMascotContainer.innerHTML = renderMascotSvg(mascotState.mood);
  }
}

// ---- Render Tasks ----
function renderTasks(snap) {
  elDailyMinutes.textContent = `${snap.todayFocusMinutes} mnt hari ini`;
  taskCounterBadge.textContent = `${snap.doneCount} / ${snap.totalCount} Selesai`;
  elActiveTaskName.textContent = snap.activeTask
    ? snap.activeTask.title
    : 'Pilih atau tambah tugas di kanan';

  taskList.innerHTML = '';
  taskEmptyState.hidden = snap.tasks.length > 0;

  snap.tasks.forEach((task) => {
    const li = document.createElement('li');
    li.className = 'task-item';
    if (task.active && !task.done) li.classList.add('is-active');
    if (task.done) li.classList.add('is-done');

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'task-check';
    checkBtn.setAttribute('aria-label', task.done ? 'Tandai belum selesai' : 'Tandai selesai');
    checkBtn.innerHTML = task.done
      ? '<svg viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '';
    checkBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      taskStore.toggleDone(task.id);
    });

    const body = document.createElement('div');
    body.className = 'task-body';

    const title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = task.title;

    const sub = document.createElement('div');
    sub.className = 'task-sub';
    const sessSpan = document.createElement('span');
    sessSpan.textContent = `${task.completedSessions}/${task.targetSessions} sesi`;
    sub.appendChild(sessSpan);

    if (task.active && !task.done) {
      const activeTag = document.createElement('span');
      activeTag.className = 'task-active-tag';
      activeTag.textContent = 'Sedang Dikerjakan';
      sub.appendChild(activeTag);
    }

    body.appendChild(title);
    body.appendChild(sub);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'task-del';
    delBtn.setAttribute('aria-label', 'Hapus tugas');
    delBtn.innerHTML =
      '<svg viewBox="0 0 16 16" fill="none"><path d="M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      taskStore.deleteTask(task.id);
    });

    li.addEventListener('click', () => {
      if (!task.done) {
        taskStore.setActive(task.id);
      }
    });

    li.appendChild(checkBtn);
    li.appendChild(body);
    li.appendChild(delBtn);
    taskList.appendChild(li);
  });
}

// ---- Wire Events ----
initTheme();
elGreeting.textContent = getGreetingByHour();

elModeTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    bridge.sendCommand('timer_mode', tab.dataset.mode);
  });
});

function syncSliderVisual(inputEl, value, labelEl, unit) {
  if (!inputEl) return;
  inputEl.value = String(value);
  const min = Number(inputEl.min) || 0;
  const max = Number(inputEl.max) || 100;
  const pct = ((Number(value) - min) / (max - min)) * 100;
  inputEl.style.setProperty('--pct', `${Math.max(0, Math.min(100, pct))}%`);
  if (labelEl) {
    labelEl.textContent = `${value} ${unit}`;
  }
}

btnToggleDurationPanel.addEventListener('click', () => {
  const willOpen = elDurationPanel.hidden;
  elDurationPanel.hidden = !willOpen;
  btnToggleDurationPanel.setAttribute('aria-expanded', String(willOpen));
});

inputFocusMin.addEventListener('input', () => {
  bridge.updateFocusDuration(inputFocusMin.value);
});

btnResetDurations.addEventListener('click', () => {
  bridge.updateFocusDuration(DEFAULT_DURATIONS_MIN.focus);
  showToast('Durasi fokus dikembalikan ke 25 menit.');
});

btnToggleTimer.addEventListener('click', () => {
  const ok = bridge.sendCommand('timer_toggle');
  if (!ok) {
    showToast('Menunggu koneksi ke alat FocusTune (ESP32)...');
  }
});

btnResetTimer.addEventListener('click', () => {
  bridge.sendCommand('timer_reset');
});

// Stepper Target Sesi
let pendingTargetSessions = 1;
btnSessionMinus.addEventListener('click', () => {
  pendingTargetSessions = Math.max(1, pendingTargetSessions - 1);
  targetSessionsValue.textContent = String(pendingTargetSessions);
});
btnSessionPlus.addEventListener('click', () => {
  pendingTargetSessions = Math.min(8, pendingTargetSessions + 1);
  targetSessionsValue.textContent = String(pendingTargetSessions);
});

addTaskForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = taskTitleInput.value.trim();
  if (!title) return;
  taskStore.addTask(title, pendingTargetSessions);
  taskTitleInput.value = '';
  pendingTargetSessions = 1;
  targetSessionsValue.textContent = '1';
  showToast('Tugas ditambahkan ke daftar!');
});

// Session Complete Hook
bridge.onSessionComplete((completedMode) => {
  playGentleChime();
  if (completedMode === 'focus') {
    const focusMin = bridge.getSnapshot().durationsMin.focus;
    taskStore.recordCompletedFocusSession(focusMin);
    showToast(`Sesi fokus selesai! +${focusMin} menit tercatat. Yuk istirahat sebentar.`);
  } else {
    showToast('Waktu istirahat selesai! Siap lanjut fokus lagi?');
  }
});

bridge.subscribe(renderDeviceState);
taskStore.subscribe(renderTasks);
bridge.start();
