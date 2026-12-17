import { describe, expect, it } from 'vitest';
import { baseState, planFile } from '../test/fixtures';
import { reducer } from './index';

const imported = () => reducer(baseState(), { type: 'GYM_IMPORT', file: planFile() });
const stepsHabit = (s: ReturnType<typeof imported>) => s.habits.find((h) => h.id === s.gym.stepsHabitId)!;

describe('pasos y el hábito de pasos', () => {
  it('llegar a la meta marca el hábito y bajar de la meta lo desmarca', () => {
    let s = imported();
    s = reducer(s, { type: 'GYM_STEPS_SET', date: '2026-12-17', value: { steps: 10400 } });
    expect(stepsHabit(s).log['2026-12-17']).toBe(true);
    s = reducer(s, { type: 'GYM_STEPS_SET', date: '2026-12-17', value: { steps: 6000 } });
    expect(stepsHabit(s).log['2026-12-17']).toBeUndefined();
    expect(s.gym.steps?.['2026-12-17']).toEqual({ steps: 6000 });
  });

  it('"meta cumplida" sin número también cuenta', () => {
    const s = reducer(imported(), { type: 'GYM_STEPS_SET', date: '2026-12-18', value: { goalMet: true } });
    expect(stepsHabit(s).log['2026-12-18']).toBe(true);
  });

  it('cambiar la meta renombra el hábito', () => {
    const s = reducer(imported(), { type: 'GYM_STEPS_GOAL', goal: 8000 });
    expect(s.gym.stepsGoal).toBe(8000);
    expect(stepsHabit(s).title).toBe('8.000 pasos');
  });
});

describe('entrenamientos y el hábito "Entrenar"', () => {
  it('terminar un entrenamiento cumple el hábito ese día', () => {
    let s = imported();
    const day = s.gym.days[0];
    s = reducer(s, { type: 'GYM_WORKOUT_SAVE', workout: { id: 'w-hoy', date: '2026-12-21', dayId: day.id, dayName: day.name, sets: {}, startedAt: '2026-12-21T10:00:00' } });
    s = reducer(s, { type: 'GYM_WORKOUT_FINISH', id: 'w-hoy', finishedAt: '2026-12-21T11:00:00' });
    expect(s.habits.find((h) => h.id === s.gym.habitId)!.log['2026-12-21']).toBe(true);
  });

  it('sumar un día de fuerza actualiza las veces por semana', () => {
    const s = reducer(imported(), { type: 'GYM_DAY_UPSERT', day: { id: 'extra', name: 'Extra', weekday: 5, exercises: [] } });
    expect(s.habits.find((h) => h.id === s.gym.habitId)!.frequency).toEqual({ type: 'perWeek', times: 3 });
  });

  it('si las veces por semana se editaron a mano, no se pisan', () => {
    let s = imported();
    s = { ...s, habits: s.habits.map((h) => (h.id === s.gym.habitId ? { ...h, frequency: { type: 'perWeek' as const, times: 5 } } : h)) };
    s = reducer(s, { type: 'GYM_DAY_UPSERT', day: { id: 'extra', name: 'Extra', weekday: 5, exercises: [] } });
    s = reducer(s, { type: 'GYM_DAY_DELETE', id: 'extra' });
    expect(s.habits.find((h) => h.id === s.gym.habitId)!.frequency).toEqual({ type: 'perWeek', times: 5 });
  });

  it('editar objetivos y reglas del bloque', () => {
    const s = reducer(imported(), { type: 'GYM_PLAN_PATCH', patch: { goals: ['Uno.'], rules: [] } });
    expect(s.gym.plan).toMatchObject({ id: 'plan-prueba', goals: ['Uno.'], rules: [] });
  });
});

describe('peso y cintura', () => {
  it('se guarda lo anotado y vaciar ambos borra el día', () => {
    let s = reducer(imported(), { type: 'GYM_BODY_SET', date: '2026-12-17', value: { weight: 80.6 } });
    s = reducer(s, { type: 'GYM_BODY_SET', date: '2026-12-17', value: { weight: 80.6, waist: 88 } });
    expect(s.gym.body?.['2026-12-17']).toEqual({ weight: 80.6, waist: 88 });
    s = reducer(s, { type: 'GYM_BODY_SET', date: '2026-12-17', value: {} });
    expect(s.gym.body?.['2026-12-17']).toBeUndefined();
  });
});

describe('borrar un entrenamiento', () => {
  it('desmarca "Entrenar" ese día si era el único', () => {
    let s = imported();
    const day = s.gym.days[0];
    s = reducer(s, { type: 'GYM_WORKOUT_SAVE', workout: { id: 'w-x', date: '2026-12-22', dayId: day.id, dayName: day.name, sets: {}, startedAt: '2026-12-22T10:00:00' } });
    s = reducer(s, { type: 'GYM_WORKOUT_FINISH', id: 'w-x', finishedAt: '2026-12-22T11:00:00' });
    expect(s.habits.find((h) => h.id === s.gym.habitId)!.log['2026-12-22']).toBe(true);
    s = reducer(s, { type: 'GYM_WORKOUT_DELETE', id: 'w-x' });
    expect(s.habits.find((h) => h.id === s.gym.habitId)!.log['2026-12-22']).toBeUndefined();
  });
});
