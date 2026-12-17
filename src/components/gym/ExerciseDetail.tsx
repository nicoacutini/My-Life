import { ArrowLeft, CircleAlert, ShieldAlert } from 'lucide-react';
import { EXERCISES, exerciseByKey } from '../../data/exercises';
import { navigate } from '../../lib/router';
import { EXERCISE_INFO } from '../../data/exerciseInfo';
import { exerciseArt } from '../../lib/art';
import { formatShort } from '../../lib/dates';
import { exerciseHistory, fmtRest, kindOf, sideLabel, WEEKDAY_LONG } from '../../lib/gym';
import { useStore } from '../../store';
import { ColumnChart, LineChart } from './Charts';
import { ExerciseImage } from './ExerciseImage';

export function ExerciseDetail({ id }: { id: string }) {
  const { state } = useStore();
  const custom = id.startsWith('n:');
  const def = custom ? undefined : exerciseByKey(id);
  const info = custom ? undefined : EXERCISE_INFO[id];
  const name = def?.name ?? id.slice(2);
  const kind = kindOf({ ref: def?.key });
  const inPlan = state.gym.days.flatMap((d) => d.exercises.filter((e) => (custom ? !e.ref && e.name === name : e.ref === id)).map((e) => ({ d, e })));
  const sessions = exerciseHistory(state.gym, id);
  const withLoad = sessions.filter((s) => s.top?.weight);
  const withTime = sessions.filter((s) => s.sets.some((x) => x.seconds));
  const pendingSessions = sessions.filter((s) => s.pending).length;
  // Alternativas: mismo músculo principal, sin los excluidos del bloque; primero las del mismo grupo.
  const excluded = new Set(state.gym.plan?.excluded ?? []);
  const similar = info
    ? EXERCISES.filter((x) => x.key !== id && !excluded.has(x.key) && EXERCISE_INFO[x.key]?.primary.some((m) => info.primary.includes(m)))
        .sort((a, b) => Number(b.group === def?.group) - Number(a.group === def?.group))
        .slice(0, 6)
    : [];

  return (
    <div className="pb-10">
      <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => history.back()}><ArrowLeft size={14} /> Volver</button>
      <p className="eyebrow mt-4">{def?.group ?? 'Ejercicio propio'}</p>
      <h1 className="text-3xl leading-tight">{inPlan[0]?.e.name ?? name}</h1>
      {info?.en && <p className="text-sm italic text-muted">{info.en}</p>}

      {def && !def.noImage && (
        <>
          <ExerciseImage refKey={def.key} name={name} zoom className="mt-4 aspect-[3/2] w-full rounded-2xl" />
          <p className="mt-1.5 text-[11px] text-faint">{exerciseArt(def.key).credit} Tocá para ampliar.</p>
        </>
      )}

      {info && (
        <div className="card mt-4 space-y-3 p-4 text-left text-sm">
          <div>
            <p className="eyebrow mb-1.5">Músculos</p>
            <div className="flex flex-wrap gap-1.5">
              {info.primary.map((m) => <span key={m} className="chip bg-accent-soft px-2.5 py-1 text-accent">{m}</span>)}
              {info.secondary.map((m) => <span key={m} className="chip bg-surface-2 px-2.5 py-1 text-muted">{m}</span>)}
            </div>
            <p className="mt-1 text-[11px] text-faint">Dorado: principales · gris: secundarios.</p>
          </div>
          <div>
            <p className="eyebrow mb-1">Equipamiento</p>
            <p>{info.equipment}</p>
          </div>
          {(info.steps?.length || def?.cue) && (
            <div>
              <p className="eyebrow mb-1">Cómo se hace</p>
              {info.steps?.length ? (
                <ol className="list-decimal space-y-1 pl-5">
                  {info.steps.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              ) : (
                <p>{def?.cue}</p>
              )}
            </div>
          )}
          {info.caution && <p className="flex items-start gap-2 text-warn"><ShieldAlert size={15} className="mt-0.5 shrink-0" /> {info.caution}</p>}
        </div>
      )}

      {inPlan.length > 0 && (
        <div className="card mt-3 p-4 text-left text-sm">
          <p className="eyebrow mb-2">En tu rutina</p>
          <ul className="space-y-2">
            {inPlan.map(({ d, e }) => (
              <li key={e.id}>
                <p className="font-semibold">{d.weekday !== undefined ? `${WEEKDAY_LONG[d.weekday]} · ` : ''}{d.name}</p>
                <p className="text-muted">
                  {e.sets} × {e.reps}{sideLabel(e)} · descanso {fmtRest(e)}{e.superset ? ` · superserie ${e.superset}` : ''}
                </p>
                {e.notes && <p className="text-muted">{e.notes}</p>}
                {e.hold && <p className="text-warn">{e.hold}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <h2 className="mt-6 text-xl">Progresión</h2>
      {kind === 'time' ? (
        withTime.length ? (
          <div className="card mt-2 p-3">
            <p className="mb-1 text-xs text-muted">Mejor tiempo por sesión</p>
            <LineChart label={`Mejor tiempo de ${name}`} unit="s" points={withTime.map((s) => ({ label: formatShort(s.date), value: Math.max(...s.sets.map((x) => x.seconds ?? 0)) }))} />
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted">Todavía no hay tiempos registrados.</p>
        )
      ) : withLoad.length ? (
        <>
          <div className="card mt-2 p-3">
            <p className="mb-1 text-xs text-muted">Carga máxima por sesión</p>
            <LineChart label={`Carga máxima de ${name}`} unit="kg" points={withLoad.map((s) => ({ label: formatShort(s.date), value: s.top!.weight!, note: `${s.top!.reps ?? '?'} reps` }))} />
          </div>
          <div className="card mt-3 p-3">
            <p className="mb-1 text-xs text-muted">Volumen por sesión (kg × reps, solo series efectivas)</p>
            <ColumnChart label={`Volumen de ${name}`} unit="kg" bars={withLoad.map((s) => ({ label: formatShort(s.date), value: s.volume }))} />
          </div>
        </>
      ) : (
        <p className="mt-2 text-sm text-muted">Todavía no hay cargas registradas. Aparecen cuando anotes peso y repeticiones.</p>
      )}
      {pendingSessions > 0 && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-warn"><CircleAlert size={13} /> {pendingSessions} {pendingSessions === 1 ? 'sesión tiene' : 'sesiones tienen'} datos pendientes: no entran al gráfico hasta completarlos.</p>
      )}

      {similar.length > 0 && (
        <>
          <h2 className="mt-6 text-xl">Para el mismo músculo</h2>
          <p className="text-xs text-muted">Alternativas si la máquina está ocupada o querés variar.</p>
          <ul className="mt-2 grid grid-cols-2 gap-2">
            {similar.map((x) => (
              <li key={x.key}>
                <button className="w-full overflow-hidden rounded-xl border border-line text-left" onClick={() => navigate({ page: 'gym', tab: 'ejercicio', id: x.key })}>
                  <ExerciseImage refKey={x.key} className="aspect-[3/2] w-full" />
                  <span className="block truncate px-2 py-1.5 text-[13px] font-semibold">{x.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {sessions.length > 0 && (
        <>
          <h2 className="mt-6 text-xl">Historial de cargas</h2>
          <ul className="card mt-2 divide-y divide-line">
            {sessions.slice().reverse().map((s) => (
              <li key={s.workoutId + s.name} className="px-4 py-2.5 text-sm">
                <p className="flex items-center justify-between gap-2">
                  <span className="font-medium">{formatShort(s.date)}</span>
                  {s.pending && <span className="chip bg-warn-soft px-2 py-0.5 text-[10px] text-warn">Pendiente</span>}
                </p>
                <p className="text-xs tabular-nums text-muted">
                  {s.sets.length
                    ? s.sets.map((x) => (kind === 'time' ? `${x.seconds ?? '?'} s` : `${x.weight ?? '?'} kg × ${x.reps ?? '?'}${x.rir !== undefined ? ` (RIR ${x.rir})` : ''}`)).join(' · ')
                    : 'Series sin registrar'}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
