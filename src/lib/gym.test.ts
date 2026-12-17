import { describe, expect, it } from 'vitest';
import { baseState, planFile } from '../test/fixtures';
import { applyTrainingImport } from './trainingImport';
import { bestsBefore, effective, parseTarget, pendingCount, platesPerSide, progressionHint, recordsOf, weekCompliance } from './gym';
import type { Workout } from '../types';

describe('objetivos de una serie', () => {
  it('lee repeticiones, tiempos, minutos, al máximo y libre', () => {
    expect(parseTarget('8-12')).toEqual({ min: 8, max: 12, unit: 'reps' });
    expect(parseTarget('45-60 s')).toEqual({ min: 45, max: 60, unit: 's' });
    expect(parseTarget('10 min')).toEqual({ min: 600, max: 600, unit: 's' });
    expect(parseTarget('máx').unit).toBe('fail');
    expect(parseTarget('libre').unit).toBe('free');
  });
});

describe('series efectivas', () => {
  it('las de aproximación y las no hechas no cuentan', () => {
    expect(effective([{ done: true, warmup: true }, { done: true }, { done: false }])).toHaveLength(1);
  });
});

describe('discos por lado', () => {
  it('con barra de 20 kg', () => {
    expect(platesPerSide(60)).toEqual({ plates: [20], rest: 0 });
    expect(platesPerSide(85)).toEqual({ plates: [25, 5, 2.5], rest: 0 });
    expect(platesPerSide(20)).toEqual({ plates: [], rest: 0 });
    expect(platesPerSide(15)).toBeNull();
  });
});

describe('récords', () => {
  const s0 = applyTrainingImport(baseState(), planFile()).state;
  const done = (sets: Workout['sets'], id: string, date: string): Workout => ({ id, date, dayId: 'empuje', dayName: 'Empuje', sets, startedAt: date + 'T10:00:00', finishedAt: date + 'T11:00:00' });
  const gym = { ...s0.gym, workouts: [...s0.gym.workouts, done({ 'empuje.press-banca': [{ done: true, weight: 60, reps: 10 }, { done: true, weight: 60, reps: 8 }] }, 'w1', '2026-12-07')] };

  it('sin marcas previas reales no hay récord', () => {
    expect(recordsOf({ done: true, weight: 100, reps: 5 }, bestsBefore(gym, 'elevaciones-laterales'))).toEqual([]);
  });
  it('más peso o más repeticiones con el mismo peso', () => {
    const b = bestsBefore(gym, 'press-banca');
    expect(recordsOf({ done: true, weight: 62.5, reps: 8 }, b)).toEqual(['Peso máximo: 62.5 kg']);
    expect(recordsOf({ done: true, weight: 60, reps: 11 }, b)).toEqual(['Más repeticiones con 60 kg: 11']);
    expect(recordsOf({ done: true, weight: 55, reps: 10 }, b)).toEqual([]);
    expect(recordsOf({ done: true, weight: 70, reps: 5, warmup: true }, b)).toEqual([]);
  });
});

describe('pendientes y cumplimiento', () => {
  const s = applyTrainingImport(baseState(), planFile()).state;
  it('cuenta los datos que faltan sin inventarlos', () => {
    // Press: por confirmar (1) · Vuelos: 4 series sin peso ni repeticiones (4).
    expect(pendingCount(s.gym.workouts[0], s.gym.days[0])).toBe(5);
  });
  it('sesiones de fuerza de la semana (la recuperación no cuenta)', () => {
    const wc = weekCompliance(s.gym, '2026-12-16', 1, '2026-12-16');
    expect(wc.total).toBe(2);
    expect(wc.done).toBe(1);
  });
});

describe('sugerencia de progresión', () => {
  it('si llegaste al tope en todas, subir el peso (2,5 kg barra, 2 kg mancuernas)', () => {
    const last = [{ done: true, weight: 60, reps: 12 }, { done: true, weight: 60, reps: 12 }];
    expect(progressionHint(last, '8-12', 'press-banca')).toBe('Llegaste al tope (12) en todas: probá 62,5 kg.');
    expect(progressionHint(last, '8-12', 'press-inclinado-mancuernas')).toBe('Llegaste al tope (12) en todas: probá 62 kg.');
  });
  it('si no, mismo peso y una repetición más', () => {
    expect(progressionHint([{ done: true, weight: 60, reps: 12 }, { done: true, weight: 60, reps: 10 }], '8-12', 'press-banca')).toBe('Mismo peso (60 kg) y buscá una repetición más por serie.');
  });
  it('sin datos completos no sugiere nada (no se inventa)', () => {
    expect(progressionHint([{ done: true, weight: 60 }, { done: true, weight: 60, reps: 12 }], '8-12', 'press-banca')).toBeUndefined();
    expect(progressionHint(undefined, '8-12')).toBeUndefined();
    expect(progressionHint([{ done: true, seconds: 40 }], '45-60 s')).toBeUndefined();
  });
});

describe('errores corregidos (revisión)', () => {
  it('la sugerencia solo sube el peso si todas las series llegaron al tope', () => {
    const last = [{ done: true, weight: 60, reps: 12 }, { done: true, weight: 60, reps: 8 }, { done: true, weight: 62.5, reps: 12 }];
    expect(progressionHint(last, '8-12', 'press-banca')).toBe('Mismo peso (62,5 kg) y buscá una repetición más por serie.');
  });

  it('un ejercicio por tiempo con los segundos cargados no queda pendiente', () => {
    const day = { id: 'd', name: 'D', exercises: [{ id: 'd.plancha', name: 'Plancha', sets: 2, reps: '45 s' }] };
    const w: Workout = { id: 'w', date: '2026-12-17', dayId: 'd', dayName: 'D', sets: { 'd.plancha': [{ done: true, seconds: 45 }, { done: true, seconds: 50 }] }, startedAt: '', finishedAt: '' };
    expect(pendingCount(w, day)).toBe(0);
  });

  it('un ejercicio de cardio por repeticiones (burpees) no pide segundos', () => {
    const day = { id: 'd', name: 'D', exercises: [{ id: 'd.burpees', ref: 'burpees', name: 'Burpees', sets: 1, reps: '15' }] };
    const w: Workout = { id: 'w', date: '2026-12-17', dayId: 'd', dayName: 'D', sets: { 'd.burpees': [{ done: true, reps: 15 }] }, startedAt: '', finishedAt: '' };
    expect(pendingCount(w, day)).toBe(0);
  });
});
