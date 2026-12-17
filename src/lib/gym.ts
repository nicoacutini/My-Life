// Cálculos del entrenamiento: qué toca hoy, series efectivas, volumen, récords, cumplimiento.
// Las series de aproximación y los datos pendientes nunca suman: no se inventa nada.
import { EXERCISE_INFO } from '../data/exerciseInfo';
import type { ExerciseKind, GymState, RoutineDay, RoutineExercise, Workout, WorkoutEntry, WorkoutSet } from '../types';
import { dayOfWeek, weekDates } from './dates';

export { WEEKDAY_LONG, dayFor, activeWorkout } from './gymBasics';

/* ---------- Objetivos de una serie ---------- */

export interface Target {
  min?: number;
  max?: number;
  unit: 'reps' | 's' | 'free' | 'fail';
}

/** "8-12" → 8 a 12 reps · "45-60 s" → 45 a 60 s · "10 min" → 600 s · "máx" → al fallo. */
export function parseTarget(reps: string): Target {
  const t = reps.toLowerCase().trim();
  if (!t || /libre/.test(t)) return { unit: 'free' };
  if (/m[aá]x|fallo|amrap/.test(t)) return { unit: 'fail' };
  const nums = (t.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => Number(n.replace(',', '.')));
  const mult = /min/.test(t) ? 60 : 1;
  const unit = /\d\s*(s|seg|min|")/.test(t) || /min|seg/.test(t) ? 's' : 'reps';
  if (!nums.length) return { unit: 'free' };
  return { min: nums[0] * mult, max: (nums[1] ?? nums[0]) * mult, unit };
}

export function kindOf(ex: { kind?: ExerciseKind; ref?: string; reps?: string }): ExerciseKind {
  if (ex.kind) return ex.kind;
  const info = ex.ref ? EXERCISE_INFO[ex.ref] : undefined;
  if (info?.kind) return info.kind;
  return ex.reps && parseTarget(ex.reps).unit === 's' ? 'time' : 'reps';
}

/** Tipo de un ejercicio dentro de un entrenamiento: lo guardado, el del plan (con su objetivo) o el del catálogo. */
export function entryKind(e: Pick<WorkoutEntry, 'exId' | 'ref' | 'kind'>, day?: RoutineDay): ExerciseKind {
  const pe = day?.exercises.find((x) => x.id === e.exId);
  return kindOf({ kind: e.kind ?? pe?.kind, ref: e.ref ?? pe?.ref, reps: pe?.reps });
}

export const fmtClock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, '0')}`;

export function fmtRest(ex: Pick<RoutineExercise, 'rest' | 'restMax'>): string {
  if (!ex.rest) return 'Sin descanso fijo';
  return ex.restMax && ex.restMax !== ex.rest ? `${ex.rest}–${ex.restMax} s` : `${ex.rest} s`;
}

export function sideLabel(ex: Pick<RoutineExercise, 'unilateral'>): string {
  return ex.unilateral === 'brazo' ? ' por brazo' : ex.unilateral === 'pierna' ? ' por pierna' : ex.unilateral === 'lado' ? ' por lado' : '';
}

/* ---------- Series ---------- */

export const effective = (sets: WorkoutSet[] | undefined) => (sets ?? []).filter((s) => s.done && !s.warmup);

export function setVolume(s: WorkoutSet): number {
  return s.weight && s.reps ? s.weight * s.reps : 0;
}

/** 1RM estimado (Epley). Solo con peso y repeticiones reales. */
export function e1rm(s: WorkoutSet): number | undefined {
  if (!s.weight || !s.reps || s.reps > 15) return undefined;
  return Math.round(s.weight * (1 + s.reps / 30) * 10) / 10;
}

export function workoutVolume(w: Workout): number {
  return Object.values(w.sets).flat().filter((s) => s.done && !s.warmup).reduce((a, s) => a + setVolume(s), 0);
}

/** Ejercicios de un entrenamiento, en orden: la foto guardada o, si no hay, los del día del plan. */
export function entriesOf(w: Workout, day?: RoutineDay): WorkoutEntry[] {
  if (w.entries?.length) return w.entries;
  const list: WorkoutEntry[] = (day?.exercises ?? []).map((e) => ({ exId: e.id, ref: e.ref, name: e.name, kind: e.kind }));
  for (const id of Object.keys(w.sets)) if (!list.some((e) => e.exId === id)) list.push({ exId: id, name: 'Ejercicio' });
  return list;
}

/** ¿Faltan datos en este entrenamiento? (series sin peso o sin reps, o series desconocidas). */
export function pendingCount(w: Workout, day?: RoutineDay): number {
  let n = 0;
  for (const e of entriesOf(w, day)) {
    if (e.status === 'replaced' || e.status === 'skipped') continue;
    if (e.status === 'unconfirmed' || e.setsPending) n++;
    const sets = effective(w.sets[e.exId]);
    const time = entryKind(e, day) === 'time';
    n += sets.filter((s) => (time ? s.seconds === undefined : s.reps === undefined || (s.weight === undefined && !bodyweight(e.ref)))).length;
  }
  return n;
}

/** Ejercicios de peso corporal: no les falta "peso" si no se cargó lastre. */
export function bodyweight(ref?: string): boolean {
  const eq = ref ? EXERCISE_INFO[ref]?.equipment ?? '' : '';
  return /colchoneta|barra fija|paralelas|peso corporal|pared|apoyo|agarres paralelos|—/i.test(eq) && !/mancuerna|polea|máquina|smith|barra recta|barra z|barra y/i.test(eq);
}

/* ---------- Historial por ejercicio ---------- */

export interface ExerciseSession {
  workoutId: string;
  date: string;
  name: string;
  sets: WorkoutSet[];
  top?: WorkoutSet;
  best1rm?: number;
  volume: number;
  pending: boolean;
  status?: WorkoutEntry['status'];
}

/** Todas las veces que se hizo un ejercicio (por clave del catálogo, o por nombre si es propio). */
export function exerciseHistory(gym: GymState, key: string): ExerciseSession[] {
  const out: ExerciseSession[] = [];
  const byName = key.startsWith('n:') ? key.slice(2).toLowerCase() : null;
  for (const w of gym.workouts) {
    if (!w.finishedAt) continue;
    const day = gym.days.find((d) => d.id === w.dayId);
    for (const e of entriesOf(w, day)) {
      const match = byName ? !e.ref && e.name.toLowerCase() === byName : e.ref === key;
      if (!match || e.status === 'replaced') continue;
      const sets = effective(w.sets[e.exId]);
      const withData = sets.filter((s) => s.weight !== undefined && s.reps !== undefined);
      const top = withData.slice().sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0) || (b.reps ?? 0) - (a.reps ?? 0))[0];
      const best = Math.max(0, ...sets.map((s) => e1rm(s) ?? 0)) || undefined;
      out.push({
        workoutId: w.id,
        date: w.date,
        name: e.name,
        sets,
        top,
        best1rm: best,
        volume: sets.reduce((a, s) => a + setVolume(s), 0),
        pending: !!(e.setsPending || e.status === 'unconfirmed' || sets.some((s) => (entryKind(e, day) === 'time' ? s.seconds === undefined : s.reps === undefined))),
        status: e.status,
      });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/* ---------- Músculos ---------- */

export const MUSCLE_GROUPS: Array<{ group: string; muscles: string[] }> = [
  { group: 'Pecho', muscles: ['pecho', 'pecho superior'] },
  { group: 'Espalda', muscles: ['dorsal', 'espalda alta', 'trapecio', 'lumbar'] },
  { group: 'Hombros', muscles: ['deltoides lateral', 'deltoides posterior', 'deltoides anterior', 'hombros', 'manguito rotador'] },
  { group: 'Bíceps', muscles: ['bíceps', 'braquial', 'antebrazo'] },
  { group: 'Tríceps', muscles: ['tríceps'] },
  { group: 'Piernas', muscles: ['cuádriceps', 'isquiotibiales', 'glúteos', 'aductores', 'abductores', 'gemelos'] },
  { group: 'Core', muscles: ['abdomen', 'oblicuos', 'flexores de cadera'] },
];

export function groupOfMuscle(m: string): string | undefined {
  return MUSCLE_GROUPS.find((g) => g.muscles.includes(m))?.group;
}

/**
 * Series efectivas por músculo en un rango de fechas: cada serie cuenta 1 para los músculos
 * principales y 0,5 para los secundarios. Las series pendientes de cantidad no se pueden contar.
 */
export function muscleSets(gym: GymState, dates: Set<string>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const w of gym.workouts) {
    if (!w.finishedAt || !dates.has(w.date)) continue;
    const day = gym.days.find((d) => d.id === w.dayId);
    for (const e of entriesOf(w, day)) {
      if (e.status === 'replaced' || !e.ref) continue;
      const n = effective(w.sets[e.exId]).length;
      if (!n) continue;
      const info = EXERCISE_INFO[e.ref];
      if (!info) continue;
      info.primary.forEach((m) => (out[m] = (out[m] ?? 0) + n));
      info.secondary.forEach((m) => (out[m] = (out[m] ?? 0) + n * 0.5));
    }
  }
  return out;
}

export function groupSets(byMuscle: Record<string, number>): Array<{ group: string; sets: number }> {
  return MUSCLE_GROUPS.map((g) => ({ group: g.group, sets: g.muscles.reduce((a, m) => a + (byMuscle[m] ?? 0), 0) }));
}

/* ---------- Cumplimiento ---------- */

export interface WeekCompliance {
  dates: string[];
  planned: Array<{ date: string; day?: RoutineDay; done: boolean; future: boolean; hold: boolean }>;
  done: number;
  due: number;
  total: number;
}

/** Sesiones de fuerza planificadas en la semana y cuántas se hicieron (las recuperaciones no cuentan). */
export function weekCompliance(gym: GymState, anchor: string, weekStartsOn: 0 | 1, today: string): WeekCompliance {
  const dates = weekDates(anchor, weekStartsOn);
  const planned = dates
    .map((date) => {
      const day = gym.days.find((d) => d.weekday === dayOfWeek(date));
      const done = gym.workouts.some((w) => w.finishedAt && w.date === date && (!day || w.dayId === day.id));
      return { date, day, done, future: date > today, hold: false };
    })
    .filter((p) => p.day && p.day.kind !== 'recovery');
  const total = planned.length;
  const done = planned.filter((p) => p.done).length;
  const due = planned.filter((p) => !p.future).length;
  return { dates, planned, done, due, total };
}

export function weekVolume(gym: GymState, dates: string[]): number {
  const set = new Set(dates);
  return gym.workouts.filter((w) => w.finishedAt && set.has(w.date)).reduce((a, w) => a + workoutVolume(w), 0);
}

export function effectiveSetCount(gym: GymState, dates: string[]): number {
  const set = new Set(dates);
  return gym.workouts.filter((w) => w.finishedAt && set.has(w.date)).reduce((a, w) => a + Object.values(w.sets).reduce((b, s) => b + effective(s).length, 0), 0);
}

export const fmtKg = (n: number) => `${Math.round(n).toLocaleString('es-AR')} kg`;

/* ---------- Récords ---------- */

export interface Bests {
  weight?: number;
  e1rm?: number;
  seconds?: number;
  /** Más repeticiones logradas con cada peso. */
  repsAt: Record<string, number>;
}

/** Tus mejores marcas reales en un ejercicio, sin contar el entrenamiento indicado. */
export function bestsBefore(gym: GymState, ref: string, excludeWorkoutId?: string): Bests | undefined {
  const b: Bests = { repsAt: {} };
  let any = false;
  for (const h of exerciseHistory(gym, ref)) {
    if (h.workoutId === excludeWorkoutId) continue;
    for (const s of h.sets) {
      if (s.weight !== undefined && s.reps !== undefined) {
        any = true;
        b.weight = Math.max(b.weight ?? 0, s.weight);
        const e = e1rm(s);
        if (e) b.e1rm = Math.max(b.e1rm ?? 0, e);
        const k = String(s.weight);
        b.repsAt[k] = Math.max(b.repsAt[k] ?? 0, s.reps);
      }
      if (s.seconds) {
        any = true;
        b.seconds = Math.max(b.seconds ?? 0, s.seconds);
      }
    }
  }
  return any ? b : undefined;
}

/** Qué récord rompe una serie frente a tus marcas anteriores (sin marcas previas no hay récord). */
export function recordsOf(s: WorkoutSet, b?: Bests): string[] {
  if (!b || !s.done || s.warmup) return [];
  const out: string[] = [];
  if (s.weight !== undefined && s.reps !== undefined && s.weight > 0) {
    const prevReps = b.repsAt[String(s.weight)];
    if (b.weight !== undefined && s.weight > b.weight) out.push(`Peso máximo: ${s.weight} kg`);
    else if (prevReps !== undefined && s.reps > prevReps) out.push(`Más repeticiones con ${s.weight} kg: ${s.reps}`);
    const e = e1rm(s);
    if (!out.length && e && b.e1rm && e > b.e1rm) out.push(`1RM estimado: ${e} kg`);
  }
  if (s.seconds && b.seconds !== undefined && s.seconds > b.seconds) out.push(`Mejor tiempo: ${s.seconds} s`);
  return out;
}

/** Récords de un entrenamiento entero (uno por ejercicio y tipo, el mejor). */
export function workoutRecords(gym: GymState, w: Workout): Array<{ name: string; text: string }> {
  const out: Array<{ name: string; text: string }> = [];
  const day = gym.days.find((d) => d.id === w.dayId);
  for (const e of entriesOf(w, day)) {
    if (!e.ref || e.status === 'replaced') continue;
    const b = bestsBefore(gym, e.ref, w.id);
    // Por tipo de récord, el mejor valor del día.
    const best = new Map<string, { val: number; text: string }>();
    for (const t of effective(w.sets[e.exId]).flatMap((x) => recordsOf(x, b))) {
      const kind = t.split(':')[0].replace(/ con .*/, '');
      const val = Number((t.match(/([\d.]+)\D*$/) ?? [])[1] ?? 0);
      if (!best.has(kind) || val > best.get(kind)!.val) best.set(kind, { val, text: t });
    }
    best.forEach((v) => out.push({ name: e.name, text: v.text }));
  }
  return out;
}

/* ---------- Discos por lado ---------- */

const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];

/** ¿Se carga con discos en una barra olímpica de 20 kg? */
export function olympicBar(ref?: string): boolean {
  const eq = ref ? EXERCISE_INFO[ref]?.equipment ?? '' : '';
  return /^Barra( y|$)/.test(eq);
}

/** Discos por lado para llegar a un peso total con barra de 20 kg (lo más cercano por debajo). */
export function platesPerSide(total: number, bar = 20): { plates: number[]; rest: number } | null {
  if (!total || total < bar) return null;
  let side = (total - bar) / 2;
  const plates: number[] = [];
  for (const p of PLATES) {
    while (side >= p - 1e-9) {
      plates.push(p);
      side -= p;
    }
  }
  return { plates, rest: Math.round(side * 2 * 100) / 100 };
}

/* ---------- Sugerencia de progresión ---------- */

/**
 * Doble progresión con tu última sesión real: si todas las series efectivas llegaron al tope del
 * rango, subir el peso; si no, mismo peso y buscar una repetición más. Sin datos, sin sugerencia.
 */
export function progressionHint(last: WorkoutSet[] | undefined, reps: string, ref?: string): string | undefined {
  const t = parseTarget(reps);
  if (t.unit !== 'reps' || !t.max || !last) return undefined;
  const sets = last.filter((s) => !s.warmup && s.weight !== undefined && s.reps !== undefined);
  if (!sets.length || sets.length < last.filter((s) => !s.warmup).length) return undefined;
  const w = Math.max(...sets.map((s) => s.weight!));
  const fmt = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
  if (!w) return undefined;
  // Subir solo si TODAS las series efectivas llegaron al tope (no solo las del peso más alto).
  if (sets.every((s) => s.reps! >= t.max!)) {
    const eq = ref ? EXERCISE_INFO[ref]?.equipment ?? '' : '';
    const step = /mancuerna/i.test(eq) && !/barra/i.test(eq) ? 2 : 2.5;
    return `Llegaste al tope (${t.max}) en todas: probá ${fmt(w + step)} kg.`;
  }
  return `Mismo peso (${fmt(w)} kg) y buscá una repetición más por serie.`;
}
