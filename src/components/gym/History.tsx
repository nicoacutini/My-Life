import { ArrowLeft, CircleAlert, History as HistoryIcon, Plus, Trash2 } from 'lucide-react';
import { exerciseByKey } from '../../data/exercises';
import { formatLong, formatShort } from '../../lib/dates';
import { effective, entriesOf, fmtKg, kindOf, pendingCount, workoutVolume } from '../../lib/gym';
import { navigate } from '../../lib/router';
import { useStore } from '../../store';
import type { EntryStatus, Workout, WorkoutEntry, WorkoutSet } from '../../types';
import { useConfirm } from '../Confirm';
import { Empty } from '../ui';
import { ExerciseImage } from './ExerciseImage';

const STATUS: Record<EntryStatus, { label: string; cls: string }> = {
  done: { label: 'Hecho', cls: 'bg-accent-soft text-accent' },
  unconfirmed: { label: 'Por confirmar', cls: 'bg-warn-soft text-warn' },
  skipped: { label: 'Salteado', cls: 'bg-surface-2 text-muted' },
  replaced: { label: 'Reemplazado', cls: 'bg-surface-2 text-muted' },
};

/** Entrenamientos realizados, del más nuevo al más viejo. */
export function HistoryList() {
  const { state } = useStore();
  const list = state.gym.workouts.filter((w) => w.finishedAt).sort((a, b) => b.date.localeCompare(a.date) || (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''));
  if (!list.length) return <div className="mt-6"><Empty icon={HistoryIcon} title="Sin entrenamientos todavía" hint="Cuando termines uno, o importes tu historial, aparece acá." /></div>;
  return (
    <ul className="mt-4 space-y-2">
      {list.map((w, i) => {
        const day = state.gym.days.find((d) => d.id === w.dayId);
        const entries = entriesOf(w, day);
        const done = entries.filter((e) => e.status !== 'replaced' && (e.status === 'done' || effective(w.sets[e.exId]).length)).length;
        const sets = entries.reduce((a, e) => a + effective(w.sets[e.exId]).length, 0);
        const vol = workoutVolume(w);
        const pend = pendingCount(w, day);
        const mins = w.source === 'import' || w.durationUnknown ? null : Math.max(1, Math.round((Date.parse(w.finishedAt!) - Date.parse(w.startedAt)) / 60000));
        return (
          <li key={w.id} className="rise" style={{ '--i': i } as React.CSSProperties}>
            <button className="card flex w-full items-center gap-3 p-3 text-left" onClick={() => navigate({ page: 'gym', tab: 'historial', id: w.id })}>
              <span className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-surface-2 py-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">{formatShort(w.date).split(' ')[1]}</span>
                <span className="text-lg font-semibold leading-none">{formatShort(w.date).split(' ')[0]}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{w.dayName}</span>
                <span className="block truncate text-xs text-muted">
                  {done} {done === 1 ? 'ejercicio' : 'ejercicios'} · {sets} {sets === 1 ? 'serie' : 'series'}{vol ? ` · ${fmtKg(vol)}` : ''}{mins ? ` · ${mins} min` : ''}
                </span>
                {pend > 0 && <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-warn"><CircleAlert size={11} /> {pend} {pend === 1 ? 'dato pendiente' : 'datos pendientes'}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Un entrenamiento realizado: se puede completar lo que quedó pendiente. Lo vacío sigue vacío. */
export function WorkoutEditor({ id }: { id: string }) {
  const { state, dispatch } = useStore();
  const { ask, notify } = useConfirm();
  const w = state.gym.workouts.find((x) => x.id === id);
  if (!w) return <div className="mt-6"><Empty icon={HistoryIcon} title="No encontré ese entrenamiento" /></div>;
  const day = state.gym.days.find((d) => d.id === w.dayId);
  const entries = entriesOf(w, day);
  const save = (next: Workout) => {
    const pend = pendingCount(next, day);
    dispatch({ type: 'GYM_WORKOUT_SAVE', workout: { ...next, entries: next.entries ?? entries, pendingDetails: pend > 0 || undefined } });
  };
  const setSets = (exId: string, sets: WorkoutSet[]) => save({ ...w, entries, sets: { ...w.sets, [exId]: sets } });
  const patchEntry = (exId: string, p: Partial<WorkoutEntry>) => save({ ...w, entries: entries.map((e) => (e.exId === exId ? { ...e, ...p } : e)) });
  const pend = pendingCount(w, day);

  return (
    <div className="pb-10">
      <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => navigate({ page: 'gym', tab: 'historial' })}><ArrowLeft size={14} /> Historial</button>
      <p className="eyebrow mt-4 first-letter:uppercase">{formatLong(w.date)}</p>
      <h1 className="text-3xl">{w.dayName}</h1>
      <textarea className="input mt-2 text-left text-sm" rows={2} placeholder="Nota del entrenamiento" aria-label="Nota del entrenamiento" value={w.note ?? ''} onChange={(ev) => dispatch({ type: 'GYM_WORKOUT_SAVE', workout: { ...w, note: ev.target.value || undefined } })} />
      <p className="mt-1 text-xs text-muted">
        {w.source === 'import' ? 'Cargado desde tu registro: la hora y la duración no se conocen.' : w.durationUnknown ? 'Se cerró después: la duración no se registró.' : `De ${new Date(w.startedAt).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })} a ${new Date(w.finishedAt!).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}.`}
      </p>
      {pend > 0 && (
        <p className="mt-3 flex items-start gap-2 rounded-2xl bg-warn-soft/70 px-3 py-2.5 text-sm">
          <CircleAlert size={16} className="mt-0.5 shrink-0 text-warn" />
          <span>Quedan {pend} {pend === 1 ? 'dato' : 'datos'} por completar. Cargá lo que recuerdes; lo que no, dejalo vacío.</span>
        </p>
      )}

      <ul className="mt-4 space-y-3">
        {entries.map((e) => {
          const sets = w.sets[e.exId] ?? [];
          const kind = kindOf({ kind: e.kind, ref: e.ref });
          const st = e.status ?? (effective(sets).length ? 'done' : undefined);
          let n = 0;
          return (
            <li key={e.exId} className={`card p-3 ${e.status === 'replaced' ? 'opacity-60' : ''}`}>
              <div className="flex items-center gap-3">
                <ExerciseImage refKey={e.ref} name={e.name} zoom className="h-12 w-[72px] shrink-0 rounded-lg" />
                <button className="min-w-0 flex-1 text-left" onClick={() => navigate({ page: 'gym', tab: 'ejercicio', id: e.ref ?? `n:${e.name}` })}>
                  <span className="block truncate font-semibold">{e.name}</span>
                  <span className="mt-1 flex flex-wrap gap-1">
                    {st && <span className={`chip px-2 py-0.5 text-[10px] ${STATUS[st].cls}`}>{STATUS[st].label}</span>}
                    {e.setsPending && <span className="chip bg-warn-soft px-2 py-0.5 text-[10px] text-warn">Series pendientes</span>}
                    {e.replaces && <span className="chip bg-surface-2 px-2 py-0.5 text-[10px] text-muted">Reemplazó a {entries.find((x) => x.exId === e.replaces)?.name ?? 'otro'}</span>}
                  </span>
                </button>
              </div>
              {e.note && <p className="mt-2 text-xs text-muted">{e.note}</p>}
              {e.status !== 'replaced' && (
                <>
                  {sets.length > 0 && (
                    <div className={`mt-3 grid ${kind === 'time' ? 'grid-cols-[2rem_1fr_2rem]' : 'grid-cols-[2rem_1fr_1fr_3rem_2rem]'} items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-faint`}>
                      <span>Serie</span>
                      {kind === 'time' ? <span>Segundos</span> : <><span>Kg</span><span>Reps</span><span>RIR</span></>}
                      <span />
                    </div>
                  )}
                  {sets.map((s, i) => {
                    const label = s.warmup ? 'A' : String(++n);
                    const upd = (p: Partial<WorkoutSet>) => setSets(e.exId, sets.map((x, j) => (j === i ? { ...x, ...p } : x)));
                    return (
                      <div key={i} className={`mt-1.5 grid ${kind === 'time' ? 'grid-cols-[2rem_1fr_2rem]' : 'grid-cols-[2rem_1fr_1fr_3rem_2rem]'} items-center gap-1.5 ${s.warmup ? 'opacity-60' : ''}`}>
                        <span className="text-center text-sm font-semibold text-muted">{label}</span>
                        {kind === 'time' ? (
                          <input className="input px-1 py-2 text-center tabular-nums" inputMode="numeric" aria-label={`Segundos serie ${label}`} value={s.seconds ?? ''} placeholder="pendiente" onChange={(ev) => upd({ seconds: ev.target.value === '' ? undefined : Number(ev.target.value) || 0 })} />
                        ) : (
                          <>
                            <input className="input px-1 py-2 text-center tabular-nums" inputMode="decimal" aria-label={`Peso serie ${label}`} value={s.weight ?? ''} placeholder="pendiente" onChange={(ev) => upd({ weight: ev.target.value === '' ? undefined : Number(ev.target.value.replace(',', '.')) || 0 })} />
                            <input className="input px-1 py-2 text-center tabular-nums" inputMode="numeric" aria-label={`Repeticiones serie ${label}`} value={s.reps ?? ''} placeholder="pendiente" onChange={(ev) => upd({ reps: ev.target.value === '' ? undefined : Number(ev.target.value) || 0 })} />
                            <input className="input px-1 py-2 text-center tabular-nums" inputMode="numeric" aria-label={`RIR serie ${label}`} value={s.rir ?? ''} placeholder="—" onChange={(ev) => upd({ rir: ev.target.value === '' ? undefined : Math.max(0, Math.min(10, Number(ev.target.value) || 0)) })} />
                          </>
                        )}
                        <button className="flex h-8 w-8 items-center justify-center text-faint hover:text-danger" onClick={() => setSets(e.exId, sets.filter((_, j) => j !== i))} aria-label={`Quitar serie ${label}`}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    );
                  })}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setSets(e.exId, [...sets, { done: true }])}><Plus size={12} /> Serie</button>
                    {(['done', 'unconfirmed', 'skipped'] as const).map((k) => (
                      <button key={k} className={`chip px-2.5 py-1 text-[11px] ${st === k ? STATUS[k].cls : 'bg-surface-2 text-muted'}`} onClick={() => patchEntry(e.exId, { status: k })} aria-pressed={st === k}>
                        {STATUS[k].label}
                      </button>
                    ))}
                    {e.setsPending && sets.length > 0 && (
                      <button className="chip bg-surface-2 px-2.5 py-1 text-[11px] text-muted" onClick={() => patchEntry(e.exId, { setsPending: undefined })}>Ya están todas las series</button>
                    )}
                  </div>
                  {exerciseByKey(e.ref) === undefined && e.ref && <p className="mt-2 text-[11px] text-faint">Ejercicio fuera del catálogo.</p>}
                </>
              )}
            </li>
          );
        })}
      </ul>

      <button
        className="btn-ghost mt-6 w-full text-danger"
        onClick={async () => {
          if (!(await ask(`¿Borrar el entrenamiento del ${formatShort(w.date)}? No se puede deshacer después de salir.`, { ok: 'Borrar', danger: true }))) return;
          dispatch({ type: 'GYM_WORKOUT_DELETE', id: w.id });
          navigate({ page: 'gym', tab: 'historial' });
          notify('Entrenamiento borrado.', { label: 'Deshacer', onClick: () => dispatch({ type: 'GYM_WORKOUT_SAVE', workout: w }) });
        }}
      >
        <Trash2 size={14} /> Borrar entrenamiento
      </button>
    </div>
  );
}
