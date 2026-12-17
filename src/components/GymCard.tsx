import { ChevronRight, Dumbbell } from 'lucide-react';
import { exerciseByKey } from '../data/exercises';
import { exerciseImg, hasArt } from '../lib/art';
import { todayISO } from '../lib/dates';
import { activeWorkout, dayFor } from '../lib/gymBasics';
import { navigate } from '../lib/router';
import { stepsMet } from '../lib/trainingImport';
import { useStore } from '../store';

/** Rutina en Hoy: lo que toca entrenar, el entrenamiento en curso o lo que ya hiciste, y los pasos. */
export function GymCard() {
  const { state } = useStore();
  const { days, workouts } = state.gym;
  const today = todayISO();
  const current = activeWorkout(workouts);
  const doneToday = workouts.find((w) => w.finishedAt && w.date === today);
  const todays = dayFor(days, workouts, today);
  const day = current ? days.find((d) => d.id === current.dayId) : todays;
  const thumbKey = day?.exercises.map((e) => exerciseByKey(e.ref)).find((d) => d && !d.noImage && hasArt(d.key))?.key;
  const goal = state.gym.stepsGoal;
  const steps = state.gym.steps?.[today];

  let eyebrow = 'Rutina';
  let title = 'Armá tu rutina del gimnasio';
  let line = 'Importá tu plan o armalo por días. Después entrenás serie por serie.';
  if (current) {
    const all = Object.values(current.sets).flat().filter((s) => !s.warmup);
    eyebrow = 'Entrenando ahora';
    title = current.dayName;
    line = `${all.filter((s) => s.done).length} de ${all.length} series. Seguí donde quedaste.`;
  } else if (doneToday) {
    eyebrow = 'Entrenaste hoy';
    title = doneToday.dayName;
    line = doneToday.pendingDetails ? 'Quedan datos para completar.' : 'Bien hecho.';
  } else if (todays) {
    eyebrow = todays.kind === 'recovery' ? 'Hoy toca recuperar' : 'Hoy te toca';
    title = todays.name;
    line =
      todays.kind === 'recovery'
        ? todays.exercises.map((e) => e.name).join(' · ')
        : `${todays.exercises.length} ejercicios · ${todays.exercises.filter((e) => !e.hold).reduce((a, e) => a + e.sets, 0)} series`;
  } else if (days.length) {
    title = 'Hoy no hay sesión planificada';
    line = 'Podés elegir otro día si querés entrenar igual.';
  }
  if (goal) line += ` · Pasos: ${steps?.steps !== undefined ? steps.steps.toLocaleString('es-AR') : stepsMet(steps, goal) ? 'meta cumplida' : 'sin registrar'}`;

  return (
    <button className={`card mt-3 flex w-full items-center gap-3 overflow-hidden p-0 text-left transition-colors hover:bg-surface-2/60 ${current ? 'border-accent/60' : ''}`} onClick={() => navigate({ page: 'gym' })}>
      {thumbKey && day?.kind !== 'recovery' ? (
        <span className="ex-anim block h-[76px] w-[92px] shrink-0">
          <img src={exerciseImg(thumbKey, 0)} alt="" loading="lazy" />
          <img src={exerciseImg(thumbKey, 1)} alt="" loading="lazy" />
        </span>
      ) : (
        <span className="ml-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <Dumbbell size={20} strokeWidth={1.8} />
        </span>
      )}
      <span className="min-w-0 flex-1 py-3">
        <span className="eyebrow block">{eyebrow}</span>
        <span className="block truncate font-semibold">{title}</span>
        <span className="block truncate text-xs text-muted">{line}</span>
      </span>
      <ChevronRight size={18} className="mr-3 shrink-0 text-faint" />
    </button>
  );
}
