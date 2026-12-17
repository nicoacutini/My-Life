import { Check, ChevronRight, Dumbbell, Footprints, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { exerciseByKey } from '../data/exercises';
import { exerciseImg, hasArt } from '../lib/art';
import { haptic } from '../lib/celebrate';
import { todayISO } from '../lib/dates';
import { activeWorkout, dayFor, newWorkout } from '../lib/gymBasics';
import { uid } from '../lib/id';
import { navigate } from '../lib/router';
import { stepsMet } from '../lib/trainingImport';
import { useStore } from '../store';

/** Entrenamiento del día en Hoy: imágenes, botón para empezar directo y los pasos. */
export function GymCard() {
  const { state, dispatch } = useStore();
  const { days, workouts } = state.gym;
  const today = todayISO();
  const current = activeWorkout(workouts);
  const todays = dayFor(days, workouts, today);
  const doneToday = workouts.find((w) => w.finishedAt && w.date === today && (!todays || w.dayId === todays.id));
  const day = current ? days.find((d) => d.id === current.dayId) : todays;
  const thumbs = (day?.kind !== 'recovery' ? day?.exercises ?? [] : [])
    .map((e) => exerciseByKey(e.ref))
    .filter((d): d is NonNullable<typeof d> => !!d && !d.noImage && hasArt(d.key))
    .slice(0, 3);

  let eyebrow = 'Rutina';
  let title = 'Armá tu rutina del gimnasio';
  let line = 'Importá tu plan o armalo por días. Después entrenás serie por serie.';
  let action: { label: string; icon: typeof Play; run: () => void } | null = { label: 'Armar mi rutina', icon: Dumbbell, run: () => navigate({ page: 'gym' }) };
  if (current) {
    const all = Object.values(current.sets).flat().filter((s) => !s.warmup);
    eyebrow = 'Entrenando ahora';
    title = current.dayName;
    line = `${all.filter((s) => s.done).length} de ${all.length} series hechas.`;
    action = { label: 'Seguir entrenando', icon: Play, run: () => navigate({ page: 'gym' }) };
  } else if (doneToday) {
    eyebrow = 'Entrenaste hoy';
    title = doneToday.dayName;
    line = doneToday.pendingDetails ? 'Quedan datos para completar.' : 'Bien hecho. Tu estatua lo siente.';
    action = { label: doneToday.pendingDetails ? 'Completar datos' : 'Ver el entrenamiento', icon: Check, run: () => navigate({ page: 'gym', tab: 'historial', id: doneToday.id }) };
  } else if (todays) {
    eyebrow = todays.kind === 'recovery' ? 'Hoy toca recuperar' : 'Hoy te toca';
    title = todays.name;
    const series = todays.exercises.filter((e) => !e.hold).reduce((a, e) => a + e.sets, 0);
    line = todays.kind === 'recovery' ? todays.exercises.map((e) => e.name).join(' · ') : `${todays.exercises.length} ejercicios · ${series} series${todays.warmup ? ` · ${todays.warmup.minutes} min de calentamiento` : ''}`;
    action = {
      label: todays.kind === 'recovery' ? 'Registrar recuperación' : 'Empezar entrenamiento',
      icon: Play,
      run: () => {
        dispatch({ type: 'GYM_WORKOUT_SAVE', workout: newWorkout(todays, today, uid()) });
        haptic(20);
        navigate({ page: 'gym' });
      },
    };
  } else if (days.length) {
    title = 'Hoy no hay sesión planificada';
    line = 'Si querés entrenar igual, elegí un día en Rutina.';
    action = { label: 'Ver la rutina', icon: ChevronRight, run: () => navigate({ page: 'gym' }) };
  }

  return (
    <div className={`card mt-3 overflow-hidden ${current ? 'border-accent/60' : ''}`}>
      {thumbs.length > 0 && (
        <button className="flex w-full gap-1 overflow-hidden" onClick={() => navigate({ page: 'gym' })} aria-label={`Ver ${title}`}>
          {thumbs.map((d) => (
            <span key={d.key} className="ex-anim block aspect-[3/2] flex-1">
              <img src={exerciseImg(d.key, 0)} alt="" loading="lazy" />
              <img src={exerciseImg(d.key, 1)} alt="" loading="lazy" />
            </span>
          ))}
        </button>
      )}
      <div className="p-4">
        <p className="eyebrow">{eyebrow}</p>
        <p className="display mt-1 text-2xl leading-tight">{title}</p>
        <p className="mt-1 text-sm text-muted">{line}</p>
        {action && (
          <button className={`${doneToday && !current ? 'btn-ghost' : 'btn-primary'} mt-3 w-full py-3`} onClick={action.run}>
            <action.icon size={16} /> {action.label}
          </button>
        )}
      </div>
      {state.gym.stepsGoal && <StepsRow />}
    </div>
  );
}

/** Pasos del día en una fila: número o "meta cumplida". */
function StepsRow() {
  const { state, dispatch } = useStore();
  const today = todayISO();
  const goal = state.gym.stepsGoal ?? 10000;
  const v = state.gym.steps?.[today];
  const [draft, setDraft] = useState(v?.steps !== undefined ? String(v.steps) : '');
  useEffect(() => setDraft(v?.steps !== undefined ? String(v.steps) : ''), [v?.steps]);
  const met = stepsMet(v, goal);
  const pct = Math.min(100, ((v?.steps ?? (met ? goal : 0)) / goal) * 100);
  const commit = (raw: string) => {
    const n = raw.trim() === '' ? undefined : Math.max(0, Math.round(Number(raw.replace(/\D/g, '')) || 0));
    if (n === v?.steps) return;
    dispatch({ type: 'GYM_STEPS_SET', date: today, value: { steps: n, goalMet: n !== undefined ? undefined : v?.goalMet } });
    if (n !== undefined && n >= goal && !met) haptic([30, 40, 60]);
  };
  return (
    <div className="border-t border-line px-4 py-3">
      <div className="flex items-center gap-3">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${met ? 'bg-accent text-accent-ink' : 'bg-accent-soft text-accent'}`}>
          {met ? <Check size={15} /> : <Footprints size={15} />}
        </span>
        <span className="min-w-0 flex-1 text-left text-sm">
          {v?.steps !== undefined ? (
            <><span className="font-semibold tabular-nums">{v.steps.toLocaleString('es-AR')}</span> <span className="text-muted">de {goal.toLocaleString('es-AR')} pasos</span></>
          ) : met ? (
            <span>Meta de pasos cumplida</span>
          ) : (
            <span className="text-muted">Pasos de hoy · meta {goal.toLocaleString('es-AR')}</span>
          )}
        </span>
        <input
          className="input w-24 px-2 py-1.5 text-center tabular-nums"
          inputMode="numeric"
          aria-label="Pasos de hoy"
          placeholder="Pasos"
          value={draft}
          onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ''))}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-[var(--c-chart)] transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
