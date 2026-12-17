import { describe, expect, it } from 'vitest';
import { guessExercise, parseRoutine } from './routineParse';

describe('pegar una rutina escrita', () => {
  const text = `Día 1 - Pecho y tríceps
Press banca 4x10 60kg
Aperturas 3 x 12 (desc 60s)
Tríceps polea 3 series de 15

MIERCOLES
Dominadas 4x máx
Sentadilla libre 4x8 80kg desc 2'
Cinta 20 min
Esto no es un ejercicio 123`;

  const { days, skipped } = parseRoutine(text);

  it('arma los días con sus títulos', () => {
    expect(days.map((d) => d.name)).toEqual(['Día 1 - Pecho y tríceps', 'Miercoles']);
  });

  it('entiende series, repeticiones, peso y descanso', () => {
    const [banca, aperturas, triceps] = days[0].exercises;
    expect(banca).toMatchObject({ ref: 'press-banca', sets: 4, reps: '10', weight: 60 });
    expect(aperturas).toMatchObject({ ref: 'aperturas', sets: 3, reps: '12', rest: 60 });
    expect(triceps).toMatchObject({ ref: 'triceps-polea', sets: 3, reps: '15' });
  });

  it('entiende "al máximo", descansos en minutos y cardio por tiempo', () => {
    const [dominadas, sentadilla, cinta] = days[1].exercises;
    expect(dominadas).toMatchObject({ ref: 'dominadas', sets: 4, reps: 'máx' });
    expect(sentadilla).toMatchObject({ ref: 'sentadilla', sets: 4, reps: '8', weight: 80, rest: 120 });
    expect(cinta).toMatchObject({ ref: 'cinta', sets: 1, reps: '20 min', rest: 0 });
  });

  it('avisa lo que no entendió', () => {
    expect(skipped).toEqual(['Esto no es un ejercicio 123']);
  });

  it('reconoce nombres comunes del gimnasio', () => {
    expect(guessExercise('Pecho plano')?.key).toBe('press-banca');
    expect(guessExercise('Serrucho')?.key).toBe('remo-mancuerna');
    expect(guessExercise('Camilla')?.key).toBe('camilla-isquios');
    expect(guessExercise('Algo raro')).toBeUndefined();
  });
});
