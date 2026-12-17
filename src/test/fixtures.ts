// Datos de prueba genéricos (no son de ninguna persona).
import { makeInitialState } from '../store';
import type { AppState } from '../types';
import type { TrainingFile } from '../lib/trainingImport';

export function baseState(): AppState {
  const s = makeInitialState();
  s.areas = [{ id: 'a-salud', name: 'Salud física', icon: '💪', color: '#000', order: 0, enabled: true, tag: 'salud' }];
  return s;
}

export function planFile(): TrainingFile {
  return {
    format: 'my-life/training',
    version: 1,
    plan: { id: 'plan-prueba', name: 'Plan de prueba', goals: ['Ganar fuerza.'], rules: [], excluded: ['elevaciones-frontales'] },
    stepsGoal: 10000,
    days: [
      {
        id: 'empuje', weekday: 1, name: 'Empuje', kind: 'training',
        exercises: [
          { id: 'empuje.press-banca', ref: 'press-banca', name: 'Press de banca', sets: 3, reps: '8-12', rest: 120, restMax: 180 },
          { id: 'empuje.elevaciones-laterales', ref: 'elevaciones-laterales', name: 'Vuelos laterales', sets: 4, reps: '12-15', rest: 60, restMax: 90 },
        ],
      },
      {
        id: 'piernas', weekday: 3, name: 'Piernas', kind: 'training',
        exercises: [
          { id: 'piernas.sillon-cuadriceps', ref: 'sillon-cuadriceps', name: 'Extensión de cuádriceps', sets: 3, reps: '12-15', superset: 'A', rest: 60, restMax: 90 },
          { id: 'piernas.camilla-isquios', ref: 'camilla-isquios', name: 'Curl femoral', sets: 3, reps: '10-12', superset: 'A', rest: 60, restMax: 90 },
        ],
      },
      { id: 'recuperacion', weekday: 0, name: 'Recuperación', kind: 'recovery', exercises: [{ id: 'recuperacion.caminata', ref: 'caminata', name: 'Caminata', sets: 1, reps: 'libre', kind: 'time' }] },
    ],
    workouts: [
      {
        id: 'w-2026-12-14', date: '2026-12-14', dayId: 'empuje', dayName: 'Empuje', pendingDetails: true,
        entries: [
          { exId: 'empuje.press-banca', ref: 'press-banca', name: 'Press de banca', status: 'unconfirmed', setsPending: true },
          { exId: 'empuje.elevaciones-laterales', ref: 'elevaciones-laterales', name: 'Vuelos laterales', status: 'done', sets: [{ done: true }, { done: true }, { done: true }, { done: true }] },
        ],
      },
    ],
    steps: { '2026-12-14': { goalMet: true } },
  };
}
