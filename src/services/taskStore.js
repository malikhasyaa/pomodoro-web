/**
 * TaskStore — Penyimpanan daftar tugas & statistik fokus harian di localStorage browser
 * agar tidak membebani memori flash/RAM ESP32.
 */

const TASKS_KEY = 'focustune_tasks_v1';
const STATS_KEY = 'focustune_daily_stats_v1';

const DEFAULT_TASKS = [
  {
    id: 'demo-1',
    title: 'Ringkas catatan Bab 3 IPA',
    targetSessions: 2,
    completedSessions: 1,
    done: false,
    active: true,
    createdAt: Date.now() - 3600000,
  },
  {
    id: 'demo-2',
    title: 'Latihan 10 soal Matematika',
    targetSessions: 2,
    completedSessions: 0,
    done: false,
    active: false,
    createdAt: Date.now() - 1800000,
  },
  {
    id: 'demo-3',
    title: 'Rapikan meja & siapkan buku',
    targetSessions: 1,
    completedSessions: 1,
    done: true,
    active: false,
    createdAt: Date.now() - 7200000,
  },
];

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export class TaskStore {
  constructor() {
    this.tasks = this._loadTasks();
    this.stats = this._loadStats();
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => this.listeners.delete(fn);
  }

  getSnapshot() {
    const activeTask = this.tasks.find((t) => t.active && !t.done) || null;
    const doneCount = this.tasks.filter((t) => t.done).length;
    return {
      tasks: this.tasks.map((t) => ({ ...t })),
      activeTask: activeTask ? { ...activeTask } : null,
      doneCount,
      totalCount: this.tasks.length,
      todayFocusMinutes: this.stats.focusMinutes,
    };
  }

  addTask(title, targetSessions = 1) {
    const clean = title.trim();
    if (!clean) return;
    const hasActive = this.tasks.some((t) => t.active && !t.done);
    const newTask = {
      id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: clean,
      targetSessions: Math.max(1, Math.min(8, Number(targetSessions) || 1)),
      completedSessions: 0,
      done: false,
      active: !hasActive,
      createdAt: Date.now(),
    };
    this.tasks.unshift(newTask);
    this._persistAndEmit();
  }

  toggleDone(id) {
    const task = this.tasks.find((t) => t.id === id);
    if (!task) return;
    task.done = !task.done;
    if (task.done && task.active) {
      task.active = false;
      const next = this.tasks.find((t) => !t.done);
      if (next) next.active = true;
    }
    this._persistAndEmit();
  }

  setActive(id) {
    const target = this.tasks.find((t) => t.id === id);
    if (!target || target.done) return;
    this.tasks.forEach((t) => {
      t.active = t.id === id;
    });
    this._persistAndEmit();
  }

  deleteTask(id) {
    const idx = this.tasks.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const wasActive = this.tasks[idx].active;
    this.tasks.splice(idx, 1);
    if (wasActive) {
      const next = this.tasks.find((t) => !t.done);
      if (next) next.active = true;
    }
    this._persistAndEmit();
  }

  recordCompletedFocusSession(minutes = 25) {
    const today = getTodayKey();
    if (this.stats.date !== today) {
      this.stats = { date: today, focusMinutes: 0 };
    }
    this.stats.focusMinutes += minutes;

    const active = this.tasks.find((t) => t.active && !t.done);
    if (active) {
      active.completedSessions += 1;
    }
    this._persistStats();
    this._persistAndEmit();
  }

  _loadTasks() {
    try {
      const raw = localStorage.getItem(TASKS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_TASKS.map((t) => ({ ...t }));
  }

  _loadStats() {
    const today = getTodayKey();
    try {
      const raw = localStorage.getItem(STATS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.date === today) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return { date: today, focusMinutes: 25 };
  }

  _persistStats() {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(this.stats));
    } catch {
      // ignore
    }
  }

  _persistAndEmit() {
    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify(this.tasks));
    } catch {
      // ignore
    }
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }
}
