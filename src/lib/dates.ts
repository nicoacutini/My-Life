export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISO(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const todayISO = () => toISODate(new Date());

export function addDays(iso: string, n: number): string {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export const dayOfWeek = (iso: string) => parseISO(iso).getDay();

/** Las 7 fechas de la semana que contiene `anchor`. */
export function weekDates(anchor: string, weekStartsOn: 0 | 1): string[] {
  const dow = dayOfWeek(anchor);
  const offset = (dow - weekStartsOn + 7) % 7;
  const start = addDays(anchor, -offset);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function lastNDays(n: number, end = todayISO()): string[] {
  return Array.from({ length: n }, (_, i) => addDays(end, -(n - 1 - i)));
}

export function formatLong(iso: string): string {
  return parseISO(iso).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function formatShort(iso: string): string {
  return parseISO(iso).toLocaleDateString('es', { day: 'numeric', month: 'short' });
}

export function daysUntil(iso: string, from = todayISO()): number {
  return Math.round((parseISO(iso).getTime() - parseISO(from).getTime()) / 86400000);
}

export const WEEKDAY_SHORT = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
