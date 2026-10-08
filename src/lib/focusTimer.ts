// Estado del temporizador de enfoque. Vive fuera del estado principal porque
// cambia cada segundo y debe sobrevivir a cambios de pantalla y recargas.
export type FocusMode = 'work' | 'break';

export interface TimerState {
  mode: FocusMode;
  running: boolean;
  /** Timestamp (ms) en que termina, si está corriendo. */
  endsAt?: number;
  /** Milisegundos restantes, si está en pausa. */
  remainingMs: number;
  totalMs: number;
  label?: string;
  taskId?: string;
  areaId?: string;
  cycles: number;
}

const KEY = 'my-life:focus-timer';

export function loadTimer(): TimerState | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as TimerState) : null;
  } catch {
    return null;
  }
}

export function saveTimer(t: TimerState | null) {
  try {
    if (t) localStorage.setItem(KEY, JSON.stringify(t));
    else localStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
}

export function remaining(t: TimerState, now = Date.now()): number {
  return t.running && t.endsAt ? Math.max(0, t.endsAt - now) : t.remainingMs;
}

export function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.25, 0.5].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g);
      g.connect(ctx.destination);
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.2);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.22);
    });
  } catch {
    /* sin audio */
  }
}

export function notify(title: string, body: string) {
  try {
    if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body });
  } catch {
    /* noop */
  }
}
