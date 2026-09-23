import type { CalendarEvent } from '../types';
import { dayOfWeek } from './dates';

/** ¿El evento (o alguna de sus repeticiones) ocurre en la fecha dada? */
export function occursOn(ev: CalendarEvent, iso: string): boolean {
  if (iso < ev.date) return false;
  if (ev.repeat === 'none') return iso === ev.date;
  if (ev.repeatUntil && iso > ev.repeatUntil) return false;
  switch (ev.repeat) {
    case 'daily':
      return true;
    case 'weekdays': {
      const d = dayOfWeek(iso);
      return d >= 1 && d <= 5;
    }
    case 'weekly':
      return dayOfWeek(iso) === dayOfWeek(ev.date);
  }
}

export function eventsOn(events: CalendarEvent[], iso: string): CalendarEvent[] {
  return events
    .filter((e) => occursOn(e, iso))
    .sort((a, b) => {
      if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
      return (a.start ?? '').localeCompare(b.start ?? '');
    });
}

export function describeRepeat(r: CalendarEvent['repeat']): string {
  return { none: 'No se repite', daily: 'Todos los días', weekdays: 'Lunes a viernes', weekly: 'Cada semana' }[r];
}

export function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function formatTime(hhmm?: string): string {
  return hhmm ?? '';
}

/** Minutos hasta el inicio del evento respecto de "ahora" (negativo si ya empezó). */
export function minutesUntil(ev: CalendarEvent, now: Date): number | null {
  if (ev.allDay || !ev.start) return null;
  return minutesOf(ev.start) - (now.getHours() * 60 + now.getMinutes());
}

/**
 * Punto de extensión para proveedores externos (Google Calendar, etc.).
 * Un proveedor devuelve eventos con source distinto de 'local'; la app los
 * mezcla con los locales y no permite editarlos desde acá.
 */
export interface CalendarProvider {
  id: CalendarEvent['source'];
  name: string;
  listEvents(fromISO: string, toISO: string): Promise<CalendarEvent[]>;
}
