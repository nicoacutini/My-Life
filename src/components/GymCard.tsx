import { ChevronRight, Dumbbell } from 'lucide-react';
import { exerciseByKey } from '../data/exercises';
import { exerciseImg } from '../lib/art';
import { todayISO } from '../lib/dates';
import { navigate } from '../lib/router';
import { activeWorkout, nextDay } from '../pages/Gym';
import { useStore } from '../store';

/** Rutina en Hoy: lo que toca entrenar, el entrenamiento en curso o lo que ya hiciste. */
export function GymCard() {
  const { state } = useStore();
  const { days, workouts } = state.gym;
  const today = todayISO();
  const current = activeWorkout(workouts);
  const doneToday = workouts.find((w) => w.finishedAt && w.date === today);
  const next = nextDay(days, workouts);
  const day = current ? days.find((d) => d.id === current.dayId) : next;
  const thumbKey = day?.exercises.map((e) => exerciseByKey(e.ref)).find((d) => d && !d.noImage)?.key;

  let eyebrow = 'Rutina';
  let title = 'Armá tu rutina del gimnasio';
  let line = 'Días, ejercicios, series y pesos. Después entrenás serie por serie.';
  if (current) {
    const all = Object.values(current.sets).flat();
    eyebrow = 'Entrenando ahora';
    title = current.dayName;
    line = `${all.filter((s) => s.done).length} de ${all.length} series. Seguí donde quedaste.`;
  } else if (doneToday) {
    eyebrow = 'Entrenaste hoy';
    title = doneToday.dayName;
    line = next ? `Bien hecho. La próxima: ${next.name}.` : 'Bien hecho.';
  } else if (next) {
    eyebrow = 'Hoy te toca';
    title = next.name;
    line = `${next.exercises.length} ejercicios · ${next.exercises.reduce((a, e) => a + e.sets, 0)} series`;
  }

  return (
    <button className={`card mt-3 flex w-full items-center gap-3 overflow-hidden p-0 text-left transition-colors hover:bg-surface-2/60 ${current ? 'border-accent/60' : ''}`} onClick={() => navigate({ page: 'gym' })}>
      {thumbKey ? (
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
