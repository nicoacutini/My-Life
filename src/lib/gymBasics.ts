// Lo mínimo de la rutina que necesita la pantalla Hoy (sin catálogo ni fichas, para cargar liviano).
import type { RoutineDay, Workout } from '../types';
import { dayOfWeek } from './dates';

export const WEEKDAY_LONG = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/** El día de la rutina que corresponde a una fecha: por día de la semana o, si no hay, el siguiente en la rotación. */
export function dayFor(days: RoutineDay[], workouts: Workout[], date: string): RoutineDay | undefined {
  if (!days.length) return undefined;
  if (days.some((d) => d.weekday !== undefined)) {
    return days.find((d) => d.weekday === dayOfWeek(date));
  }
  const last = workouts.filter((w) => w.finishedAt).sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))[0];
  const i = last ? days.findIndex((d) => d.id === last.dayId) : -1;
  return days[(i + 1) % days.length];
}

export function activeWorkout(workouts: Workout[]): Workout | undefined {
  return workouts.find((w) => !w.finishedAt);
}


/** Un entrenamiento nuevo para un día del plan: series vacías (nada se carga solo). */
export function newWorkout(day: RoutineDay, date: string, id: string): Workout {
  const sets: Workout['sets'] = {};
  day.exercises.forEach((ex) => {
    sets[ex.id] = Array.from({ length: ex.sets }, () => ({ done: false }));
  });
  return {
    id,
    date,
    dayId: day.id,
    dayName: day.name,
    sets,
    entries: day.exercises.map((e) => ({ exId: e.id, ref: e.ref, name: e.name, kind: e.kind })),
    startedAt: new Date().toISOString(),
    source: 'app',
  };
}
