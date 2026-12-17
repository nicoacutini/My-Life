import { describe, expect, it } from 'vitest';
import { baseState, planFile } from '../test/fixtures';
import { applyTrainingImport, exportTraining, parseTrainingFile } from './trainingImport';

describe('importar un plan', () => {
  it('agrega días, entrenamientos y pasos', () => {
    const { state, report } = applyTrainingImport(baseState(), planFile());
    expect(report).toMatchObject({ daysAdded: 3, workoutsAdded: 1, stepsAdded: 1 });
    expect(state.gym.days).toHaveLength(3);
    expect(state.gym.workouts).toHaveLength(1);
    expect(state.gym.stepsGoal).toBe(10000);
  });

  it('importar dos veces no duplica nada', () => {
    const once = applyTrainingImport(baseState(), planFile()).state;
    const { state, report } = applyTrainingImport(once, planFile());
    expect(report).toMatchObject({ daysAdded: 0, daysKept: 3, workoutsAdded: 0, workoutsKept: 1, stepsAdded: 0, stepsKept: 1 });
    expect(state.gym.days).toHaveLength(3);
    expect(state.gym.workouts).toHaveLength(1);
    expect(state.habits.filter((h) => h.title === 'Entrenar')).toHaveLength(1);
    expect(state.habits.filter((h) => /pasos/.test(h.title))).toHaveLength(1);
  });

  it('un entrenamiento con la misma fecha y día no se duplica aunque cambie el id', () => {
    const once = applyTrainingImport(baseState(), planFile()).state;
    const f = planFile();
    f.workouts![0].id = 'otro-id';
    const { report } = applyTrainingImport(once, f);
    expect(report.workoutsAdded).toBe(0);
  });

  it('no pisa un día que ya se editó en la app', () => {
    const once = applyTrainingImport(baseState(), planFile()).state;
    once.gym.days[0] = { ...once.gym.days[0], name: 'Empuje (editado)' };
    const { state } = applyTrainingImport(once, planFile());
    expect(state.gym.days[0].name).toBe('Empuje (editado)');
  });

  it('no inventa datos: lo que falta queda vacío y pendiente', () => {
    const { state } = applyTrainingImport(baseState(), planFile());
    const w = state.gym.workouts[0];
    expect(w.source).toBe('import');
    expect(w.pendingDetails).toBe(true);
    expect(w.sets['empuje.press-banca']).toBeUndefined();
    const vuelos = w.sets['empuje.elevaciones-laterales'];
    expect(vuelos).toHaveLength(4);
    vuelos.forEach((s) => {
      expect(s.weight).toBeUndefined();
      expect(s.reps).toBeUndefined();
    });
    // Meta de pasos cumplida, pero sin número: no se inventa la cantidad.
    expect(state.gym.steps?.['2026-12-14']).toEqual({ goalMet: true });
  });

  it('marca los hábitos con lo que ya pasó', () => {
    const { state } = applyTrainingImport(baseState(), planFile());
    const entrenar = state.habits.find((h) => h.title === 'Entrenar')!;
    expect(entrenar.log['2026-12-14']).toBe(true);
    // Veces por semana = días de fuerza (la recuperación no cuenta).
    expect(entrenar.frequency).toEqual({ type: 'perWeek', times: 2 });
    expect(state.habits.find((h) => /pasos/.test(h.title))!.log['2026-12-14']).toBe(true);
  });

  it('rechaza archivos que no son un plan', () => {
    expect(() => parseTrainingFile('{"hola": 1}')).toThrow(/No es un plan/);
    expect(() => parseTrainingFile('no es json')).toThrow(/JSON/);
  });
});

describe('exportar', () => {
  it('ida y vuelta: exportar e importar en otro dispositivo da lo mismo, sin duplicar', () => {
    const a = applyTrainingImport(baseState(), planFile()).state;
    a.gym.workouts[0].sets['empuje.elevaciones-laterales'][0] = { done: true, weight: 8, reps: 15, rir: 2 };
    const file = parseTrainingFile(JSON.stringify(exportTraining(a)));
    const b = applyTrainingImport(baseState(), file).state;
    expect(b.gym.days).toEqual(a.gym.days);
    expect(b.gym.workouts[0].sets).toEqual(a.gym.workouts[0].sets);
    expect(applyTrainingImport(b, file).report.workoutsAdded).toBe(0);
  });
});

describe('errores corregidos (revisión)', () => {
  it('reimportar no pisa el plan editado en la app', () => {
    const once = applyTrainingImport(baseState(), planFile()).state;
    once.gym.plan = { ...once.gym.plan!, goals: ['Editado en la app.'] };
    const { state, report } = applyTrainingImport(once, planFile());
    expect(state.gym.plan!.goals).toEqual(['Editado en la app.']);
    expect(report.planUpdated).toBe(false);
  });

  it('un archivo con valores de otro tipo no rompe nada', () => {
    const raw = JSON.parse(JSON.stringify(planFile()));
    raw.days[0].exercises[0].reps = 10;
    delete raw.days[0].exercises[1].sets;
    delete raw.plan.goals;
    const f = parseTrainingFile(JSON.stringify(raw));
    expect(f.days![0].exercises[0].reps).toBe('10');
    expect(f.days![0].exercises[1].sets).toBe(1);
    expect(f.plan!.goals).toEqual([]);
  });

  it('exportar entrenamientos viejos (sin lista de ejercicios) conserva el ejercicio; el origen se mantiene', () => {
    const a = applyTrainingImport(baseState(), planFile()).state;
    a.gym.workouts.push({ id: 'viejo', date: '2026-12-01', dayId: 'empuje', dayName: 'Empuje', sets: { 'empuje.press-banca': [{ done: true, weight: 60, reps: 10 }] }, startedAt: '2026-12-01T10:00:00.000Z', finishedAt: '2026-12-01T11:00:00.000Z', source: 'app' });
    const f = parseTrainingFile(JSON.stringify(exportTraining(a)));
    const b = applyTrainingImport(baseState(), f).state;
    const w = b.gym.workouts.find((x) => x.id === 'viejo')!;
    expect(w.entries![0].ref).toBe('press-banca');
    expect(w.source).toBe('app');
    expect(w.finishedAt).toBe('2026-12-01T11:00:00.000Z');
  });
});

describe('peso y cintura', () => {
  it('viajan en el respaldo y al reimportar no se duplican ni se pisan', () => {
    const s = applyTrainingImport(baseState(), planFile()).state;
    const withBody = { ...s, gym: { ...s.gym, body: { '2026-12-10': { weight: 81.5, waist: 89 } } } };
    const file = parseTrainingFile(JSON.stringify(exportTraining(withBody)));
    expect(file.body).toEqual({ '2026-12-10': { weight: 81.5, waist: 89 } });
    const other = { ...s, gym: { ...s.gym, body: { '2026-12-10': { weight: 80 } } } };
    const { state, report } = applyTrainingImport(other, file);
    expect(report).toMatchObject({ bodyAdded: 0, bodyKept: 1 });
    expect(state.gym.body?.['2026-12-10']).toEqual({ weight: 80 });
  });

  it('descarta valores imposibles o de otro tipo en lugar de inventar', () => {
    const f = parseTrainingFile(JSON.stringify({ format: 'my-life/training', version: 1, body: { '2026-12-01': { weight: '80' }, '2026-12-02': { weight: 5, waist: 88 }, 'ayer': { weight: 80 } } }));
    expect(f.body).toEqual({ '2026-12-02': { waist: 88 } });
  });
});
