// Importar un plan de entrenamiento (rutina, historial y pasos) desde un archivo JSON.
// Reglas: no se duplica nada (ids estables y una sesión por fecha y día), lo que ya está en la app
// no se pisa, y los datos que el archivo no trae quedan pendientes: no se inventan.
import type { AppState, BodyLog, Habit, RoutineDay, StepsDay, TrainingPlan, Workout, WorkoutEntry, WorkoutSet } from '../types';
import { uid } from './id';

export interface TrainingFile {
  format: 'my-life/training';
  version: 1;
  plan?: TrainingPlan;
  stepsGoal?: number;
  days?: RoutineDay[];
  workouts?: Array<Omit<Workout, 'sets' | 'startedAt' | 'entries'> & { startedAt?: string; entries: Array<WorkoutEntry & { sets?: WorkoutSet[] }> }>;
  steps?: Record<string, StepsDay>;
  /** Peso (kg) y cintura (cm) por fecha. */
  body?: Record<string, BodyLog>;
}

export interface ImportReport {
  daysAdded: number;
  daysKept: number;
  workoutsAdded: number;
  workoutsKept: number;
  stepsAdded: number;
  stepsKept: number;
  bodyAdded: number;
  bodyKept: number;
  planUpdated: boolean;
}

export function parseTrainingFile(text: string): TrainingFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  const f = data as Partial<TrainingFile>;
  if (!f || f.format !== 'my-life/training' || f.version !== 1) throw new Error('No es un plan de entrenamiento de My Life.');
  if (f.days && !Array.isArray(f.days)) throw new Error('El plan tiene un formato inesperado (días).');
  if (f.workouts && !Array.isArray(f.workouts)) throw new Error('El plan tiene un formato inesperado (entrenamientos).');
  for (const d of f.days ?? []) {
    if (!d.id || !d.name || !Array.isArray(d.exercises)) throw new Error('Hay un día sin id, nombre o ejercicios.');
    // Tolerar valores con otro tipo (por ejemplo "reps": 10) en lugar de romper la pantalla después.
    d.name = String(d.name);
    d.exercises = d.exercises
      .filter((e) => e && e.id)
      .map((e) => ({ ...e, name: String(e.name ?? 'Ejercicio'), reps: String(e.reps ?? ''), sets: Math.max(1, Math.min(12, Math.round(Number(e.sets) || 1))) }));
  }
  if (f.plan) {
    f.plan = { ...f.plan, id: String(f.plan.id ?? 'plan'), name: String(f.plan.name ?? 'Mi plan'), goals: Array.isArray(f.plan.goals) ? f.plan.goals.map(String) : [], rules: Array.isArray(f.plan.rules) ? f.plan.rules.map(String) : [] };
  }
  if (f.body) {
    const body: Record<string, BodyLog> = {};
    const num = (x: unknown, lo: number, hi: number) => (typeof x === 'number' && x >= lo && x <= hi ? Math.round(x * 10) / 10 : undefined);
    for (const [date, v] of Object.entries(f.body ?? {})) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !v) continue;
      const weight = num(v.weight, 20, 400);
      const waist = num(v.waist, 30, 250);
      if (weight !== undefined || waist !== undefined) body[date] = { ...(weight !== undefined ? { weight } : {}), ...(waist !== undefined ? { waist } : {}) };
    }
    f.body = body;
  }
  for (const w of f.workouts ?? []) {
    if (!w.id || !/^\d{4}-\d{2}-\d{2}$/.test(w.date) || !w.dayId || !Array.isArray(w.entries)) throw new Error('Hay un entrenamiento sin id, fecha o día.');
  }
  return f as TrainingFile;
}

function salud(state: AppState) {
  const enabled = state.areas.filter((a) => a.enabled).sort((a, b) => a.order - b.order);
  return enabled.find((a) => a.tag === 'salud' || /salud|cuerpo|f[ií]sic/i.test(a.name)) ?? enabled[0];
}

export function applyTrainingImport(state: AppState, f: TrainingFile): { state: AppState; report: ImportReport } {
  const report: ImportReport = { daysAdded: 0, daysKept: 0, workoutsAdded: 0, workoutsKept: 0, stepsAdded: 0, stepsKept: 0, bodyAdded: 0, bodyKept: 0, planUpdated: false };
  const gym = { ...state.gym };

  // El plan solo se pone si no hay uno o es otro bloque (otro id): lo editado en la app no se pisa.
  if (f.plan && (!gym.plan || gym.plan.id !== f.plan.id)) {
    gym.plan = { ...f.plan, importedAt: new Date().toISOString() };
    report.planUpdated = true;
  }
  if (f.stepsGoal && !gym.stepsGoal) gym.stepsGoal = f.stepsGoal;

  // Días: por id. Si ya existe, queda el de la app (puede tener cambios hechos a mano).
  const days = gym.days.slice();
  for (const d of f.days ?? []) {
    if (days.some((x) => x.id === d.id)) report.daysKept++;
    else {
      days.push(d);
      report.daysAdded++;
    }
  }
  gym.days = days;

  // Entrenamientos: por id y, además, uno solo por fecha y día de la rutina.
  const workouts = gym.workouts.slice();
  for (const w of f.workouts ?? []) {
    if (workouts.some((x) => x.id === w.id || (x.date === w.date && x.dayId === w.dayId))) {
      report.workoutsKept++;
      continue;
    }
    const sets: Workout['sets'] = {};
    const entries: WorkoutEntry[] = w.entries.map(({ sets: s, ...e }) => {
      if (s && s.length) sets[e.exId] = s.map((x) => ({ ...x, done: x.done !== false }));
      return e;
    });
    const at = new Date(`${w.date}T00:00:00`).toISOString();
    workouts.push({ ...w, entries, sets, startedAt: w.startedAt ?? at, finishedAt: w.finishedAt ?? at, source: w.source ?? 'import' });
    report.workoutsAdded++;
  }
  gym.workouts = workouts;

  // Pasos: solo días que la app todavía no tiene.
  const steps = { ...(gym.steps ?? {}) };
  for (const [date, v] of Object.entries(f.steps ?? {})) {
    if (steps[date]) report.stepsKept++;
    else {
      steps[date] = v;
      report.stepsAdded++;
    }
  }
  gym.steps = steps;

  // Medidas: igual que los pasos, solo fechas nuevas.
  if (f.body) {
    const body = { ...(gym.body ?? {}) };
    for (const [date, v] of Object.entries(f.body)) {
      if (body[date]) report.bodyKept++;
      else {
        body[date] = v;
        report.bodyAdded++;
      }
    }
    gym.body = body;
  }

  let next: AppState = { ...state, gym };
  next = linkHabits(next, state.gym.days);
  return { state: next, report };
}

/**
 * Hábitos del juego ligados al entrenamiento: "Entrenar" (veces por semana = días de fuerza)
 * y la meta de pasos (diaria). Se marcan solos con lo que ya pasó. Si la persona borró uno, no se recrea.
 */
export function linkHabits(state: AppState, prevDays?: RoutineDay[]): AppState {
  let habits = state.habits;
  const gym = { ...state.gym };
  const area = salud(state);
  const now = new Date().toISOString();
  const strength = (days: RoutineDay[]) => days.filter((d) => d.kind !== 'recovery').length;
  const training = strength(gym.days);
  // Las veces por semana siguen a la rutina solo si todavía coincidían con ella: si la persona las cambió a mano, se respetan.
  const prevTraining = prevDays ? strength(prevDays) : undefined;
  // (createdAt va en UTC como el resto; el juego lo compara en hora local.)

  if (training && !gym.habitId && area) {
    const h: Habit = { id: uid(), areaId: area.id, title: 'Entrenar', frequency: { type: 'perWeek', times: Math.min(7, training) }, log: {}, createdAt: now };
    habits = [...habits, h];
    gym.habitId = h.id;
  }
  if (gym.habitId) {
    const doneDates = gym.workouts.filter((w) => w.finishedAt).map((w) => w.date);
    habits = habits.map((h) => {
      if (h.id !== gym.habitId) return h;
      const log = { ...h.log };
      doneDates.forEach((d) => (log[d] = true));
      const follows = h.frequency.type === 'perWeek' && training && prevTraining !== undefined && h.frequency.times === Math.min(7, prevTraining);
      return { ...h, log, frequency: follows ? { type: 'perWeek', times: Math.min(7, training) } : h.frequency };
    });
  }

  if (gym.stepsGoal && !gym.stepsHabitId && area) {
    const existing = habits.find((h) => !h.archived && /pasos/i.test(h.title));
    if (existing) gym.stepsHabitId = existing.id;
    else {
      const h: Habit = { id: uid(), areaId: area.id, title: `${gym.stepsGoal.toLocaleString('es-AR')} pasos`, frequency: { type: 'daily' }, log: {}, createdAt: now };
      habits = [...habits, h];
      gym.stepsHabitId = h.id;
    }
  }
  if (gym.stepsHabitId) {
    const met = Object.entries(gym.steps ?? {}).filter(([, v]) => stepsMet(v, gym.stepsGoal)).map(([d]) => d);
    habits = habits.map((h) => {
      if (h.id !== gym.stepsHabitId) return h;
      const log = { ...h.log };
      met.forEach((d) => (log[d] = true));
      return { ...h, log };
    });
  }
  return { ...state, habits, gym };
}

export function stepsMet(v: StepsDay | undefined, goal?: number): boolean {
  if (!v) return false;
  if (v.goalMet) return true;
  return !!goal && (v.steps ?? 0) >= goal;
}

/** Plan, rutina, historial y pasos en el mismo formato que se importa (ida y vuelta sin duplicar). */
export function exportTraining(state: AppState): TrainingFile {
  const g = state.gym;
  return {
    format: 'my-life/training',
    version: 1,
    ...(g.plan ? { plan: g.plan } : {}),
    ...(g.stepsGoal ? { stepsGoal: g.stepsGoal } : {}),
    days: g.days,
    workouts: g.workouts
      .filter((w) => w.finishedAt)
      .map(({ sets, entries, ...w }) => {
        const planEx = (exId: string) => g.days.flatMap((d) => d.exercises).find((e) => e.id === exId);
        const list = entries?.length
          ? entries
          : Object.keys(sets).map((exId) => {
              const pe = planEx(exId);
              return { exId, ref: pe?.ref, name: pe?.name ?? 'Ejercicio', ...(pe?.kind ? { kind: pe.kind } : {}) };
            });
        return { ...w, entries: list.map((e) => ({ ...e, ...(sets[e.exId]?.length ? { sets: sets[e.exId] } : {}) })) };
      }),
    steps: g.steps ?? {},
    ...(g.body && Object.keys(g.body).length ? { body: g.body } : {}),
  };
}
