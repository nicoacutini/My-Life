import type { Habit, HabitFrequency } from '../types';
import { addDays, dayOfWeek } from './dates';

export function isDueOn(habit: Habit, iso: string): boolean {
  const f = habit.frequency;
  if (f.type === 'daily') return true;
  if (f.type === 'weekdays') return f.days.includes(dayOfWeek(iso));
  return true; // perWeek: cualquier día sirve
}

export function weeklyTarget(f: HabitFrequency): number {
  if (f.type === 'daily') return 7;
  if (f.type === 'weekdays') return f.days.length;
  return f.times;
}

export function weekProgress(habit: Habit, week: string[]): { done: number; target: number } {
  const done = week.filter((d) => habit.log[d]).length;
  return { done, target: weeklyTarget(habit.frequency) };
}

/** Racha: días consecutivos (contando solo los días en que el hábito corresponde). */
export function streak(habit: Habit, today: string): number {
  let count = 0;
  let cursor = today;
  // Si hoy corresponde y aún no se hizo, no rompe la racha: empezamos desde ayer.
  if (isDueOn(habit, cursor) && !habit.log[cursor]) cursor = addDays(cursor, -1);
  for (let i = 0; i < 365; i++) {
    if (habit.frequency.type === 'perWeek') {
      if (habit.log[cursor]) count++;
      else if (i > 0 || cursor !== today) break;
    } else if (isDueOn(habit, cursor)) {
      if (habit.log[cursor]) count++;
      else break;
    }
    cursor = addDays(cursor, -1);
  }
  return count;
}

export function describeFrequency(f: HabitFrequency): string {
  if (f.type === 'daily') return 'Todos los días';
  if (f.type === 'perWeek') return `${f.times}x por semana`;
  const names = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  if (f.days.length === 7) return 'Todos los días';
  return f.days
    .slice()
    .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
    .map((d) => names[d])
    .join(', ');
}
