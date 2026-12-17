import { ChevronDown, ChevronUp, ClipboardPaste, Dumbbell, History, Pencil, Play, Plus, Search, Timer, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useConfirm } from '../components/Confirm';
import { Empty, PageHeader, SectionTitle, Sheet } from '../components/ui';
import { EXERCISE_GROUPS, exerciseByKey, searchExercises, type ExerciseDef, type ExerciseGroup } from '../data/exercises';
import { exerciseImg } from '../lib/art';
import { burst, haptic } from '../lib/celebrate';
import { formatShort, todayISO } from '../lib/dates';
import { parseRoutine } from '../lib/routineParse';
import { uid } from '../lib/id';
import { useStore } from '../store';
import type { RoutineDay, RoutineExercise, Workout, WorkoutSet } from '../types';

/* ---------- Utilidades ---------- */

/** El día que toca: el siguiente al último entrenamiento terminado. */
export function nextDay(days: RoutineDay[], workouts: Workout[]): RoutineDay | undefined {
  if (!days.length) return undefined;
  const last = workouts.filter((w) => w.finishedAt).sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))[0];
  const i = last ? days.findIndex((d) => d.id === last.dayId) : -1;
  return days[(i + 1) % days.length];
}

export function activeWorkout(workouts: Workout[]): Workout | undefined {
  return workouts.find((w) => !w.finishedAt);
}

const firstNum = (reps: string) => {
  const m = reps.match(/\d+/);
  return m ? Number(m[0]) : undefined;
};

/** Lo último que hiciste en ese ejercicio, para precargar peso y repeticiones. */
function lastSets(workouts: Workout[], exId: string): WorkoutSet[] | undefined {
  const done = workouts.filter((w) => w.finishedAt && w.sets[exId]?.some((s) => s.done)).sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''));
  return done[0]?.sets[exId];
}

function volume(w: Workout): number {
  return Object.values(w.sets).flat().filter((s) => s.done).reduce((a, s) => a + (s.weight ?? 0) * (s.reps ?? 0), 0);
}

function minutesBetween(a: string, b: string): number {
  return Math.max(1, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000));
}

const fmtClock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.max(0, sec % 60)).padStart(2, '0')}`;

/* ---------- Imagen animada del ejercicio ---------- */

export function ExerciseImage({ refKey, className = '' }: { refKey?: string; className?: string }) {
  const def = exerciseByKey(refKey);
  if (!def || def.noImage) {
    return (
      <span className={`ex-anim flex items-center justify-center text-faint ${className}`} aria-hidden="true">
        <Dumbbell size={20} strokeWidth={1.5} />
      </span>
    );
  }
  return (
    <span className={`ex-anim block ${className}`} aria-hidden="true">
      <img src={exerciseImg(def.key, 0)} alt="" loading="lazy" decoding="async" />
      <img src={exerciseImg(def.key, 1)} alt="" loading="lazy" decoding="async" />
    </span>
  );
}

/* ---------- Página ---------- */

export function Gym() {
  const { state, dispatch } = useStore();
  const { ask, notify } = useConfirm();
  const { days, workouts } = state.gym;
  const [editing, setEditing] = useState<RoutineDay | 'new' | null>(null);
  const [pasting, setPasting] = useState(false);
  const current = activeWorkout(workouts);
  const suggested = nextDay(days, workouts);
  const [pick, setPick] = useState<string | undefined>();
  const chosen = days.find((d) => d.id === pick) ?? suggested;
  const history = workouts.filter((w) => w.finishedAt).sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? '')).slice(0, 8);

  const start = (day: RoutineDay) => {
    const sets: Workout['sets'] = {};
    day.exercises.forEach((ex) => {
      const prev = lastSets(workouts, ex.id);
      sets[ex.id] = Array.from({ length: ex.sets }, (_, i) => ({
        weight: prev?.[i]?.weight ?? prev?.[prev.length - 1]?.weight ?? ex.weight,
        reps: prev?.[i]?.reps ?? firstNum(ex.reps),
        done: false,
      }));
    });
    dispatch({ type: 'GYM_WORKOUT_SAVE', workout: { id: uid(), date: todayISO(), dayId: day.id, dayName: day.name, sets, startedAt: new Date().toISOString() } });
    haptic(20);
    window.scrollTo({ top: 0 });
  };

  if (current) return <Session workout={current} day={days.find((d) => d.id === current.dayId)} />;

  return (
    <div>
      <PageHeader
        title="Rutina"
        subtitle="Tu entrenamiento, serie por serie."
        actions={
          days.length > 0 ? (
            <div className="flex gap-1.5">
              <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setPasting(true)} aria-label="Pegar rutina">
                <ClipboardPaste size={14} />
              </button>
              <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setEditing('new')}>
                <Plus size={14} /> Día
              </button>
            </div>
          ) : undefined
        }
      />

      {days.length === 0 ? (
        <div className="mt-6">
          <Empty icon={Dumbbell} title="Armá tu rutina" hint="Un día por cada entrenamiento (por ejemplo: Pecho y tríceps, Espalda y bíceps, Piernas). Elegí los ejercicios, las series y el peso." />
          <button className="btn-primary mt-4 w-full py-3" onClick={() => setPasting(true)}>
            <ClipboardPaste size={16} /> Pegar mi rutina
          </button>
          <button className="btn-ghost mt-2 w-full py-3" onClick={() => setEditing('new')}>
            <Plus size={16} /> Armarla ejercicio por ejercicio
          </button>
          <p className="mt-3 text-center text-xs text-muted">Si la tenés escrita (notas, WhatsApp, lo que te pasó tu profe), pegala tal cual: la app arma los días y busca cada ejercicio.</p>
        </div>
      ) : (
        <>
          {chosen && (
            <div className="card rise mt-5 overflow-hidden">
              <div className="flex gap-1 overflow-hidden">
                {chosen.exercises.slice(0, 4).map((ex) => (
                  <ExerciseImage key={ex.id} refKey={ex.ref} className="aspect-[3/2] flex-1" />
                ))}
              </div>
              <div className="p-4">
                <p className="eyebrow">{chosen.id === suggested?.id ? 'Hoy te toca' : 'Elegiste'}</p>
                <h2 className="mt-1 text-2xl">{chosen.name}</h2>
                <p className="mt-1 text-sm text-muted">
                  {chosen.exercises.length} ejercicios · {chosen.exercises.reduce((a, e) => a + e.sets, 0)} series
                </p>
                {days.length > 1 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {days.map((d) => (
                      <button key={d.id} onClick={() => setPick(d.id)} className={`chip px-3 py-1 ${d.id === chosen.id ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`} aria-pressed={d.id === chosen.id}>
                        {d.name}
                      </button>
                    ))}
                  </div>
                )}
                <button className="btn-primary mt-4 w-full py-3" onClick={() => start(chosen)} disabled={chosen.exercises.length === 0}>
                  <Play size={16} /> Empezar entrenamiento
                </button>
              </div>
            </div>
          )}

          <SectionTitle>Tus días</SectionTitle>
          <ul className="space-y-2">
            {days.map((d, i) => (
              <li key={d.id} className="card rise flex items-center gap-3 p-3" style={{ '--i': i } as React.CSSProperties}>
                <div className="flex flex-col">
                  <button className="p-0.5 text-faint disabled:opacity-30" disabled={i === 0} onClick={() => dispatch({ type: 'GYM_DAY_MOVE', id: d.id, dir: -1 })} aria-label="Subir"><ChevronUp size={14} /></button>
                  <button className="p-0.5 text-faint disabled:opacity-30" disabled={i === days.length - 1} onClick={() => dispatch({ type: 'GYM_DAY_MOVE', id: d.id, dir: 1 })} aria-label="Bajar"><ChevronDown size={14} /></button>
                </div>
                <button className="min-w-0 flex-1 text-left" onClick={() => setEditing(d)}>
                  <p className="truncate font-semibold">{d.name}</p>
                  <p className="truncate text-xs text-muted">{d.exercises.map((e) => e.name).join(' · ') || 'Sin ejercicios'}</p>
                </button>
                <button className="rounded-full p-2 text-muted hover:text-accent" onClick={() => setEditing(d)} aria-label={`Editar ${d.name}`}><Pencil size={15} /></button>
              </li>
            ))}
          </ul>

          {history.length > 0 && (
            <>
              <SectionTitle>Últimos entrenamientos</SectionTitle>
              <ul className="card divide-y divide-line">
                {history.map((w) => {
                  const done = Object.values(w.sets).flat().filter((s) => s.done).length;
                  const vol = volume(w);
                  return (
                    <li key={w.id} className="flex items-center gap-3 px-4 py-2.5">
                      <History size={15} className="shrink-0 text-faint" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{w.dayName}</span>
                        <span className="block text-xs text-muted">
                          {formatShort(w.date)} · {done} series · {minutesBetween(w.startedAt, w.finishedAt!)} min{vol > 0 ? ` · ${Math.round(vol).toLocaleString('es-AR')} kg` : ''}
                        </span>
                      </span>
                      <button
                        className="p-1.5 text-faint hover:text-danger"
                        aria-label="Borrar entrenamiento"
                        onClick={() => {
                          dispatch({ type: 'GYM_WORKOUT_DELETE', id: w.id });
                          notify('Entrenamiento borrado.', { label: 'Deshacer', onClick: () => dispatch({ type: 'GYM_WORKOUT_SAVE', workout: w }) });
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </>
      )}

      <Sheet open={pasting} onClose={() => setPasting(false)} title="Pegar rutina">
        {pasting && (
          <PasteForm
            onSave={(list) => {
              list.forEach((day) => dispatch({ type: 'GYM_DAY_UPSERT', day }));
              setPasting(false);
              notify(`${list.length === 1 ? 'Se cargó 1 día' : `Se cargaron ${list.length} días`}. Revisá pesos y descansos cuando quieras.`);
            }}
          />
        )}
      </Sheet>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Nuevo día' : 'Editar día'}>
        {editing !== null && (
          <DayForm
            key={editing === 'new' ? 'new' : editing.id}
            initial={editing === 'new' ? undefined : editing}
            suggestedName={`Día ${String.fromCharCode(65 + days.length)}`}
            onSave={(day) => {
              dispatch({ type: 'GYM_DAY_UPSERT', day });
              setEditing(null);
            }}
            onDelete={
              editing !== 'new'
                ? async () => {
                    if (await ask(`¿Borrar "${editing.name}"? Los entrenamientos que ya hiciste quedan en el historial.`, { ok: 'Borrar', danger: true })) {
                      dispatch({ type: 'GYM_DAY_DELETE', id: editing.id });
                      setEditing(null);
                    }
                  }
                : undefined
            }
          />
        )}
      </Sheet>
    </div>
  );
}

/* ---------- Entrenamiento en curso ---------- */

function Session({ workout, day }: { workout: Workout; day?: RoutineDay }) {
  const { dispatch } = useStore();
  const { ask, notify } = useConfirm();
  const [rest, setRest] = useState<{ until: number; total: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState<string | null>(() => day?.exercises.find((e) => !(workout.sets[e.id] ?? []).every((s) => s.done))?.id ?? null);
  const restFired = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const restLeft = rest ? Math.ceil((rest.until - now) / 1000) : 0;
  useEffect(() => {
    if (rest && restLeft <= 0 && !restFired.current) {
      restFired.current = true;
      haptic([80, 60, 80]);
      setRest(null);
    }
  }, [rest, restLeft]);

  const exercises = day?.exercises ?? [];
  const all = exercises.flatMap((e) => workout.sets[e.id] ?? []);
  const doneCount = all.filter((s) => s.done).length;
  const elapsed = Math.floor((now - new Date(workout.startedAt).getTime()) / 1000);

  const update = (exId: string, i: number, patch: Partial<WorkoutSet>) => {
    const sets = { ...workout.sets, [exId]: (workout.sets[exId] ?? []).map((s, j) => (j === i ? { ...s, ...patch } : s)) };
    dispatch({ type: 'GYM_WORKOUT_SAVE', workout: { ...workout, sets } });
  };

  const toggleSet = (ex: RoutineExercise, i: number, el: HTMLElement) => {
    const s = workout.sets[ex.id]?.[i];
    if (!s) return;
    update(ex.id, i, { done: !s.done });
    if (!s.done) {
      burst(el, 14);
      const list = workout.sets[ex.id] ?? [];
      const last = list.every((x, j) => j === i || x.done);
      if (last) {
        // Ejercicio completo: pasa al siguiente sin descanso largo.
        const next = exercises.find((e) => e.id !== ex.id && !(workout.sets[e.id] ?? []).every((x) => x.done));
        setOpen(next?.id ?? null);
      }
      const secs = ex.rest ?? 90;
      if (secs > 0) {
        restFired.current = false;
        setRest({ until: Date.now() + secs * 1000, total: secs });
      }
    }
  };

  const addSet = (exId: string) => {
    const list = workout.sets[exId] ?? [];
    const last = list[list.length - 1];
    dispatch({ type: 'GYM_WORKOUT_SAVE', workout: { ...workout, sets: { ...workout.sets, [exId]: [...list, { weight: last?.weight, reps: last?.reps, done: false }] } } });
  };

  const finish = async () => {
    if (doneCount === 0) {
      if (await ask('¿Descartar el entrenamiento? No marcaste ninguna serie.', { ok: 'Descartar', danger: true })) {
        dispatch({ type: 'GYM_WORKOUT_DELETE', id: workout.id });
      }
      return;
    }
    if (doneCount < all.length && !(await ask(`Hiciste ${doneCount} de ${all.length} series. ¿Terminamos así?`, { ok: 'Terminar' }))) return;
    const end = new Date().toISOString();
    dispatch({ type: 'GYM_WORKOUT_FINISH', id: workout.id, finishedAt: end });
    haptic([30, 50, 30, 50, 60]);
    const vol = volume({ ...workout });
    notify(`Entrenamiento completo · ${minutesBetween(workout.startedAt, end)} min${vol > 0 ? ` · ${Math.round(vol).toLocaleString('es-AR')} kg movidos` : ''}. Tu estatua lo siente.`);
  };

  return (
    <div className="pb-16">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">Entrenando</p>
          <h1 className="truncate text-3xl">{workout.dayName}</h1>
          <p className="mt-1 text-sm tabular-nums text-muted">
            {fmtClock(elapsed)} · {doneCount}/{all.length} series
          </p>
        </div>
        <button className="btn-primary shrink-0 px-4" onClick={finish}>Terminar</button>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${all.length ? (doneCount / all.length) * 100 : 0}%` }} />
      </div>

      {!day && <p className="mt-6 text-sm text-muted">Este día de la rutina ya no existe. Podés terminar o descartar el entrenamiento.</p>}

      <ul className="mt-5 space-y-3">
        {exercises.map((ex, xi) => {
          const sets = workout.sets[ex.id] ?? [];
          const exDone = sets.length > 0 && sets.every((s) => s.done);
          const isOpen = open === ex.id;
          const def = exerciseByKey(ex.ref);
          return (
            <li key={ex.id} className={`card rise overflow-hidden transition-opacity ${exDone && !isOpen ? 'opacity-60' : ''}`} style={{ '--i': xi } as React.CSSProperties}>
              <button className="flex w-full items-center gap-3 p-3 text-left" onClick={() => setOpen(isOpen ? null : ex.id)} aria-expanded={isOpen}>
                <ExerciseImage refKey={ex.ref} className="h-12 w-[72px] shrink-0 rounded-lg" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{ex.name}</span>
                  <span className="block text-xs text-muted">
                    {ex.sets} × {ex.reps}{ex.weight ? ` · ${ex.weight} kg` : ''} · {sets.filter((s) => s.done).length}/{sets.length}
                  </span>
                </span>
                <ChevronDown size={16} className={`shrink-0 text-faint transition-transform ${isOpen ? '' : '-rotate-90'}`} />
              </button>
              {isOpen && (
                <div className="border-t border-line p-3">
                  {def && <ExerciseImage refKey={ex.ref} className="aspect-[3/2] w-full rounded-xl" />}
                  {(def?.cue || ex.notes) && <p className="mt-2 text-sm text-ink/80">{ex.notes || def?.cue}</p>}
                  <div className="mt-3 grid grid-cols-[2rem_1fr_1fr_2.5rem] items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-faint">
                    <span>Serie</span>
                    <span>Kg</span>
                    <span>Reps</span>
                    <span />
                  </div>
                  {sets.map((s, i) => (
                    <div key={i} className="mt-1.5 grid grid-cols-[2rem_1fr_1fr_2.5rem] items-center gap-2">
                      <span className="text-center text-sm font-semibold tabular-nums text-muted">{i + 1}</span>
                      <input className="input py-2 text-center tabular-nums" inputMode="decimal" aria-label={`Peso serie ${i + 1}`} value={s.weight ?? ''} placeholder="—" onChange={(e) => update(ex.id, i, { weight: e.target.value === '' ? undefined : Number(e.target.value.replace(',', '.')) || 0 })} />
                      <input className="input py-2 text-center tabular-nums" inputMode="numeric" aria-label={`Repeticiones serie ${i + 1}`} value={s.reps ?? ''} placeholder="—" onChange={(e) => update(ex.id, i, { reps: e.target.value === '' ? undefined : Number(e.target.value) || 0 })} />
                      <button
                        onClick={(e) => toggleSet(ex, i, e.currentTarget)}
                        aria-pressed={s.done}
                        aria-label={`Serie ${i + 1} hecha`}
                        className={`flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] transition-colors ${s.done ? 'border-accent bg-accent text-accent-ink' : 'border-faint text-faint'}`}
                      >
                        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5}>
                          <path d="M5 10l4 4 6-8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    </div>
                  ))}
                  <button className="btn-ghost mt-3 w-full py-2 text-xs" onClick={() => addSet(ex.id)}>
                    <Plus size={13} /> Serie extra
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {rest && restLeft > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+var(--safe-bottom))] z-40 mx-auto flex max-w-md justify-start pl-4 pr-20">
          <div className="sheet-in pointer-events-auto flex items-center gap-2.5 rounded-full border border-line bg-surface/95 py-2 pl-4 pr-2 shadow-lg backdrop-blur">
            <Timer size={16} className="text-accent" />
            <span className="text-sm">Descanso</span>
            <span className="min-w-[3.2rem] text-lg font-semibold tabular-nums">{fmtClock(restLeft)}</span>
            <button className="chip bg-surface-2 px-3 py-1 text-muted" onClick={() => setRest({ ...rest, until: rest.until + 30000, total: rest.total + 30 })}>+30 s</button>
            <button className="rounded-full p-1.5 text-muted" onClick={() => setRest(null)} aria-label="Saltar descanso"><X size={16} /></button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Pegar una rutina escrita ---------- */

const PASTE_EXAMPLE = `Día 1 - Pecho y tríceps
Press banca 4x10 60kg
Press inclinado mancuernas 3x12
Tríceps polea 3x15 desc 60s

Día 2 - Piernas
Sentadilla 4x8 80kg
Prensa 3x12
Camilla 3x12`;

function PasteForm({ onSave }: { onSave: (days: RoutineDay[]) => void }) {
  const [text, setText] = useState('');
  const parsed = useMemo(() => parseRoutine(text), [text]);
  return (
    <div className="space-y-3 text-left">
      <textarea className="input min-h-[180px] font-mono text-[13px] leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} placeholder={PASTE_EXAMPLE} autoFocus />
      {text.trim() && (
        <div className="space-y-2">
          <p className="eyebrow">Así queda</p>
          {parsed.days.length === 0 && <p className="text-sm text-muted">Todavía no reconozco ejercicios. Probá con el formato del ejemplo: nombre y series × repeticiones (4x10).</p>}
          {parsed.days.map((d) => (
            <div key={d.id} className="rounded-2xl border border-line p-3">
              <p className="font-semibold">{d.name}</p>
              <ul className="mt-2 space-y-1.5">
                {d.exercises.map((ex) => (
                  <li key={ex.id} className="flex items-center gap-2.5">
                    <ExerciseImage refKey={ex.ref} className="h-8 w-12 shrink-0 rounded-md" />
                    <span className="min-w-0 flex-1 truncate text-sm">{ex.name}</span>
                    <span className="shrink-0 text-xs tabular-nums text-muted">
                      {ex.sets}×{ex.reps}{ex.weight ? ` · ${ex.weight} kg` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {parsed.skipped.length > 0 && <p className="text-xs text-muted">No entendí: {parsed.skipped.slice(0, 4).join(' · ')}{parsed.skipped.length > 4 ? '…' : ''}</p>}
        </div>
      )}
      <button className="btn-primary w-full py-3" disabled={parsed.days.length === 0} onClick={() => onSave(parsed.days)}>
        {parsed.days.length > 1 ? `Cargar ${parsed.days.length} días` : 'Cargar rutina'}
      </button>
    </div>
  );
}

/* ---------- Editor de un día ---------- */

function DayForm({ initial, suggestedName, onSave, onDelete }: { initial?: RoutineDay; suggestedName: string; onSave: (d: RoutineDay) => void; onDelete?: () => void }) {
  const [name, setName] = useState(initial?.name ?? suggestedName);
  const [exs, setExs] = useState<RoutineExercise[]>(initial?.exercises ?? []);
  const [picking, setPicking] = useState(exs.length === 0);

  const patch = (id: string, p: Partial<RoutineExercise>) => setExs(exs.map((e) => (e.id === id ? { ...e, ...p } : e)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= exs.length) return;
    const next = exs.slice();
    [next[i], next[j]] = [next[j], next[i]];
    setExs(next);
  };
  const add = (def?: ExerciseDef, custom?: string) => {
    const cardio = def?.group === 'Cardio';
    setExs([...exs, { id: uid(), ref: def?.key, name: def?.name ?? custom ?? 'Ejercicio', sets: cardio ? 1 : 3, reps: cardio ? '20 min' : def?.group === 'Core' ? '15' : '10', rest: cardio ? 0 : 90 }]);
    setPicking(false);
  };

  if (picking) return <ExercisePicker onPick={add} onCancel={exs.length ? () => setPicking(false) : undefined} />;

  return (
    <form
      className="space-y-4 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ id: initial?.id ?? uid(), name: name.trim() || suggestedName, exercises: exs });
      }}
    >
      <div>
        <label className="label">Nombre del día</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Pecho y tríceps" />
      </div>
      <ul className="space-y-2">
        {exs.map((ex, i) => (
          <li key={ex.id} className="rounded-2xl border border-line p-3">
            <div className="flex items-center gap-3">
              <ExerciseImage refKey={ex.ref} className="h-10 w-[60px] shrink-0 rounded-lg" />
              <input className="min-w-0 flex-1 bg-transparent font-semibold outline-none" value={ex.name} onChange={(e) => patch(ex.id, { name: e.target.value })} aria-label="Nombre del ejercicio" />
              <div className="flex shrink-0 items-center">
                <button type="button" className="p-1 text-faint disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Subir"><ChevronUp size={15} /></button>
                <button type="button" className="p-1 text-faint disabled:opacity-30" disabled={i === exs.length - 1} onClick={() => move(i, 1)} aria-label="Bajar"><ChevronDown size={15} /></button>
                <button type="button" className="p-1 text-faint hover:text-danger" onClick={() => setExs(exs.filter((x) => x.id !== ex.id))} aria-label={`Quitar ${ex.name}`}><X size={15} /></button>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-2">
              <Field label="Series">
                <input className="input px-2 py-1.5 text-center" inputMode="numeric" value={ex.sets} onChange={(e) => patch(ex.id, { sets: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })} />
              </Field>
              <Field label="Reps">
                <input className="input px-2 py-1.5 text-center" value={ex.reps} onChange={(e) => patch(ex.id, { reps: e.target.value })} />
              </Field>
              <Field label="Kg">
                <input className="input px-2 py-1.5 text-center" inputMode="decimal" value={ex.weight ?? ''} placeholder="—" onChange={(e) => patch(ex.id, { weight: e.target.value === '' ? undefined : Number(e.target.value.replace(',', '.')) || 0 })} />
              </Field>
              <Field label="Desc. s">
                <input className="input px-2 py-1.5 text-center" inputMode="numeric" value={ex.rest ?? ''} placeholder="90" onChange={(e) => patch(ex.id, { rest: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value) || 0) })} />
              </Field>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="btn-ghost w-full" onClick={() => setPicking(true)}>
        <Plus size={14} /> Agregar ejercicio
      </button>
      <div className="flex gap-2 pt-2">
        {onDelete && (
          <button type="button" className="btn-danger" onClick={onDelete}>
            <Trash2 size={14} />
          </button>
        )}
        <button className="btn-primary flex-1 py-3" disabled={exs.length === 0}>Guardar</button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-center text-[10px] font-semibold uppercase tracking-[0.1em] text-faint">{label}</span>
      {children}
    </label>
  );
}

function ExercisePicker({ onPick, onCancel }: { onPick: (def?: ExerciseDef, custom?: string) => void; onCancel?: () => void }) {
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<ExerciseGroup | null>(null);
  const list = useMemo(() => searchExercises(q).filter((e) => !group || e.group === group), [q, group]);
  return (
    <div className="text-left">
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
        <input className="input pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar: sentadilla, jalón, remo…" autoFocus />
      </div>
      <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {EXERCISE_GROUPS.map((g) => (
          <button key={g} onClick={() => setGroup(group === g ? null : g)} className={`chip shrink-0 px-3 py-1 ${group === g ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`} aria-pressed={group === g}>
            {g}
          </button>
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {list.map((e) => (
          <li key={e.key}>
            <button className="w-full overflow-hidden rounded-xl border border-line text-left transition hover:border-accent" onClick={() => onPick(e)}>
              <ExerciseImage refKey={e.key} className="aspect-[3/2] w-full" />
              <span className="block px-2 py-1.5">
                <span className="block truncate text-[13px] font-semibold">{e.name}</span>
                <span className="block text-[11px] text-muted">{e.group}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {q.trim() && (
        <button className="btn-ghost mt-3 w-full" onClick={() => onPick(undefined, q.trim())}>
          <Plus size={14} /> Usar “{q.trim()}” como ejercicio propio
        </button>
      )}
      {list.length === 0 && !q.trim() && <p className="mt-4 text-sm text-muted">Sin resultados.</p>}
      {onCancel && (
        <button className="btn-ghost mt-3 w-full" onClick={onCancel}>
          Volver
        </button>
      )}
    </div>
  );
}
