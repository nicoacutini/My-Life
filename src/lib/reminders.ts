// Recordatorios locales. Limitación honesta: una PWA no puede programar avisos
// con la app cerrada; esto funciona mientras la app está abierta o en segundo
// plano reciente. Para avisos garantizados hace falta la versión nativa.
import { useEffect } from 'react';
import type { AppState } from '../types';
import { eventsOn, minutesOf } from './calendar';
import { dayOfWeek, todayISO } from './dates';
import { todaySummary } from './hero';
import { dayFor } from './gymBasics';

const FIRED_KEY = 'my-life:reminders-fired';

function fired(): Record<string, true> {
  try {
    return JSON.parse(localStorage.getItem(FIRED_KEY) ?? '{}');
  } catch {
    return {};
  }
}
function markFired(key: string) {
  try {
    const f = fired();
    f[key] = true;
    // Mantener chico: solo claves de hoy
    const today = todayISO();
    Object.keys(f).forEach((k) => !k.startsWith(today) && delete f[k]);
    localStorage.setItem(FIRED_KEY, JSON.stringify(f));
  } catch {
    /* noop */
  }
}

export async function ensurePermission(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  return (await Notification.requestPermission()) === 'granted';
}

export async function showNotification(title: string, body: string, tag: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, { body, tag, icon: '/icon-192.png' });
    else new Notification(title, { body, tag });
  } catch {
    /* noop */
  }
}

export function buildMorningBody(state: AppState): string {
  const today = todayISO();
  const events = eventsOn(state.events, today).length;
  const tasks = state.tasks.filter((t) => !t.done && t.dueDate && t.dueDate <= today).length;
  const habits = state.habits.filter((h) => !h.archived).length;
  const parts = [];
  if (events) parts.push(`${events} evento${events > 1 ? 's' : ''}`);
  if (tasks) parts.push(`${tasks} tarea${tasks > 1 ? 's' : ''}`);
  if (habits) parts.push(`${habits} hábito${habits > 1 ? 's' : ''}`);
  // Rutina: qué toca entrenar hoy.
  const gym = state.settings.modules.gym ? dayFor(state.gym.days, state.gym.workouts, today) : undefined;
  const train = gym ? (gym.kind === 'recovery' ? ` Hoy toca recuperar: ${gym.name.toLowerCase()}.` : ` Hoy te toca ${gym.name}.`) : '';
  return parts.length ? `Hoy: ${parts.join(', ')}.${train}` : train.trim() || 'Día despejado. Buen momento para avanzar en lo tuyo.';
}

export function useReminders(state: AppState) {
  const r = state.settings.reminders;
  const enabled = r.morning || r.events || r.weeklyReview || r.evening;
  useEffect(() => {
    if (!enabled) return;
    const tick = () => {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const now = new Date();
      const today = todayISO();
      const mins = now.getHours() * 60 + now.getMinutes();
      const f = fired();
      if (r.morning && mins >= minutesOf(r.morningTime) && mins < minutesOf(r.morningTime) + 90 && !f[`${today}:morning`]) {
        markFired(`${today}:morning`);
        showNotification('Tu día', buildMorningBody(state), 'morning');
      }
      if (r.events) {
        eventsOn(state.events, today).forEach((ev) => {
          if (ev.allDay || !ev.start) return;
          const diff = minutesOf(ev.start) - mins;
          const key = `${today}:ev:${ev.id}`;
          if (diff <= r.eventsMinutes && diff > -5 && !f[key]) {
            markFired(key);
            showNotification(ev.title, diff > 0 ? `Empieza en ${diff} min${ev.location ? ` · ${ev.location}` : ''}` : 'Está empezando ahora', key);
          }
        });
      }
      if (r.evening && state.settings.modules.hero && mins >= minutesOf(r.eveningTime) && mins < minutesOf(r.eveningTime) + 120 && !f[`${today}:evening`]) {
        const { pendingMandatory } = todaySummary(state);
        if (pendingMandatory.length) {
          markFired(`${today}:evening`);
          showNotification('Tu estatua está en riesgo', `Te falta cumplir algo en ${pendingMandatory.map((s) => s.area.name).join(' y ')} antes de que cierre el día.`, 'evening');
        }
      }
      if (r.weeklyReview && dayOfWeek(today) === 0 && mins >= 18 * 60 && mins < 22 * 60 && !f[`${today}:review`]) {
        const done = state.journal.some((j) => j.kind === 'review' && j.date === today);
        if (!done) {
          markFired(`${today}:review`);
          showNotification('Revisión semanal', 'Diez minutos para mirar cómo fue la semana y elegir el foco de la próxima.', 'review');
        }
      }
    };
    tick();
    const id = setInterval(tick, 60000);
    const onVis = () => document.visibilityState === 'visible' && tick();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [enabled, r, state]);
}
