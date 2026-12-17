import { ChevronDown, Flame, Pause, Play, Plus, Repeat2, ShieldAlert, SkipForward, Timer, Volume2, VolumeX, X } from 'lucide-react';
import { formatShort, todayISO } from '../../lib/dates';
import { useEffect, useMemo, useRef, useState } from 'react';
import { exerciseByKey } from '../../data/exercises';
import { EXERCISE_INFO } from '../../data/exerciseInfo';
import { burst, haptic } from '../../lib/celebrate';
import { bestsBefore, effective, entriesOf, entryKind, exerciseHistory, fmtClock, fmtRest, kindOf, olympicBar, parseTarget, pendingCount, platesPerSide, progressionHint, recordsOf, sideLabel } from '../../lib/gym';
import { uid } from '../../lib/id';
import { useWakeLock } from '../../lib/wakeLock';
import { chime, setSoundEnabled } from '../../lib/sound';
import { useStore } from '../../store';
import type { RoutineDay, RoutineExercise, Workout, WorkoutEntry, WorkoutSet } from '../../types';
import { useConfirm } from '../Confirm';
import { Sheet } from '../ui';
import { ExerciseImage } from './ExerciseImage';
import { NumberField } from './NumberField';
import { ExercisePicker } from './DayForm';

type Rest = { until: number; min: number; max?: number; label: string; next?: string; prev?: string };

export function Session({ workout, day, onFinished }: { workout: Workout; day?: RoutineDay; onFinished?: (id: string) => void }) {
  const { state, dispatch } = useStore();
  const { ask, notify } = useConfirm();
  const plan = state.gym.plan;
  const entries = entriesOf(workout, day);
  const planOf = (exId: string): RoutineExercise | undefined => day?.exercises.find((e) => e.id === exId);
  // Un reemplazo hereda el objetivo, el descanso y la superserie del ejercicio que reemplaza.
  const planEx = (exId: string): RoutineExercise | undefined => {
    const own = planOf(exId);
    if (own) return own;
    const rep = (workout.entries ?? []).find((x) => x.exId === exId)?.replaces;
    const base = rep ? planOf(rep) : undefined;
    return base ? { ...base, id: exId, hold: undefined } : undefined;
  };
  // Lo último guardado, para no pisar cambios hechos mientras se esperaba una confirmación.
  const latest = useRef(workout);
  latest.current = workout;
  const hintTimer = useRef<number | undefined>(undefined);
  const flash = (text: string, ms = 2800) => {
    window.clearTimeout(hintTimer.current);
    setHint(text);
    hintTimer.current = window.setTimeout(() => setHint(null), ms);
  };
  const [now, setNow] = useState(() => Date.now());
  const [rest, setRest] = useState<Rest | null>(null);
  const restFired = useRef(false);
  const celebrated = useRef(new Set<string>());
  // En el gimnasio la pantalla no se apaga mientras entrenás.
  useWakeLock(true);
  const soundOn = state.settings.sound !== false;
  useEffect(() => setSoundEnabled(soundOn), [soundOn]);
  const [open, setOpen] = useState<string | null>(() => entries.find((e) => !planEx(e.exId)?.hold && e.status !== 'replaced' && !(workout.sets[e.exId] ?? []).filter((s) => !s.warmup).every((s) => s.done))?.exId ?? null);
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [swap, setSwap] = useState<WorkoutEntry | 'add' | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  // Lo que hiciste la última vez en cada ejercicio (datos reales tuyos): sugerencia, nunca se carga solo.
  const lastByRef = useMemo(() => {
    const m: Record<string, WorkoutSet[]> = {};
    for (const e of entries) {
      if (!e.ref || m[e.ref]) continue;
      const hist = exerciseHistory({ ...state.gym, workouts: state.gym.workouts.filter((x) => x.id !== workout.id) }, e.ref).filter((h) => h.sets.some((x) => x.weight !== undefined || x.reps !== undefined || x.seconds !== undefined));
      if (hist.length) m[e.ref] = hist[hist.length - 1].sets;
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workout.id, entries.map((e) => e.ref).join()]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  const restLeft = rest ? Math.ceil((rest.until - now) / 1000) : 0;
  useEffect(() => {
    if (rest && restLeft <= 0 && !restFired.current) {
      restFired.current = true;
      haptic([90, 60, 90]);
      chime('rest');
      setRest(null);
    }
  }, [rest, restLeft]);

  const save = (w: Workout) => dispatch({ type: 'GYM_WORKOUT_SAVE', workout: w });
  const stale = (w: Workout) => w.date < todayISO() && Date.now() - Date.parse(w.startedAt) > 12 * 3600 * 1000;
  const counted = (e: WorkoutEntry) => e.status !== 'replaced' && e.status !== 'skipped' && (!planEx(e.exId)?.hold || unlocked.has(e.exId));
  const all = entries.filter(counted).flatMap((e) => (workout.sets[e.exId] ?? []).filter((s) => !s.warmup));
  const doneCount = all.filter((s) => s.done).length;
  const elapsed = Math.floor((now - new Date(workout.startedAt).getTime()) / 1000);

  const setSets = (exId: string, sets: WorkoutSet[]) => save({ ...workout, sets: { ...workout.sets, [exId]: sets } });
  const patchSet = (exId: string, i: number, p: Partial<WorkoutSet>) => setSets(exId, (workout.sets[exId] ?? []).map((s, j) => (j === i ? { ...s, ...p } : s)));
  const patchEntry = (exId: string, p: Partial<WorkoutEntry>) => save({ ...workout, entries: entries.map((e) => (e.exId === exId ? { ...e, ...p } : e)) });

  // Superseries: los ejercicios del día con la misma letra.
  const partnerOf = (exId: string): WorkoutEntry | undefined => {
    const ss = planEx(exId)?.superset;
    if (!ss) return undefined;
    const mates = entries.filter((e) => e.exId !== exId && planEx(e.exId)?.superset === ss && counted(e));
    return mates.find((e) => (workout.sets[e.exId] ?? []).some((x) => !x.warmup && !x.done)) ?? mates[0];
  };

  const startRest = (min: number, max: number | undefined, label: string, next?: string, prev?: string) => {
    if (!min) return;
    restFired.current = false;
    setRest({ until: Date.now() + min * 1000, min, max, label, next, prev });
  };

  /** Lo que hiciste la vez pasada en esa serie (dato real tuyo), para tenerlo a mano durante el descanso. */
  const lastSetText = (ref: string | undefined, idx: number): string | undefined => {
    const l = ref ? (lastByRef[ref] ?? []).filter((x) => !x.warmup) : [];
    const x = l[Math.min(idx, l.length - 1)];
    if (!x) return undefined;
    const kg = x.weight !== undefined ? `${String(x.weight).replace('.', ',')} kg` : '';
    const amount = x.seconds !== undefined ? `${x.seconds} s` : x.reps !== undefined ? `${x.reps} reps` : '';
    const txt = [kg, amount].filter(Boolean).join(' × ');
    return txt ? `La vez pasada: ${txt}` : undefined;
  };

  // Al pasar solo al siguiente ejercicio, la pantalla baja hasta él.
  const scrollTo = useRef<string | null>(null);
  const autoOpen = (exId: string | null) => {
    scrollTo.current = exId;
    setOpen(exId);
  };
  useEffect(() => {
    if (!open || scrollTo.current !== open) return;
    scrollTo.current = null;
    requestAnimationFrame(() => document.getElementById(`ex-${open}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [open]);

  const toggleSet = (e: WorkoutEntry, i: number, el: HTMLElement, extra?: Partial<WorkoutSet>) => {
    const sets = workout.sets[e.exId] ?? [];
    const s = sets[i];
    if (!s) return;
    patchSet(e.exId, i, { done: !s.done, ...extra });
    if (s.done || s.warmup) return;
    // Récord personal frente a tus marcas reales anteriores: se festeja una vez por ejercicio y tipo.
    const rec = e.ref ? recordsOf({ ...s, ...extra, done: true }, bestsBefore(state.gym, e.ref, workout.id)).filter((t) => !celebrated.current.has(e.exId + t.split(':')[0])) : [];
    if (rec.length) {
      rec.forEach((t) => celebrated.current.add(e.exId + t.split(':')[0]));
      burst(el, 30);
      haptic([40, 40, 40, 40, 120]);
      chime('record');
      flash(`Récord · ${rec[0]}`, 3200);
    } else burst(el, 14);
    const pe = planEx(e.exId);
    const partner = partnerOf(e.exId);
    const effIdx = sets.slice(0, i + 1).filter((x) => !x.warmup).length - 1;
    const pSets = partner ? (workout.sets[partner.exId] ?? []).filter((x) => !x.warmup) : [];
    // Con distinta cantidad de series (o una serie extra), la que sobra se hace como ejercicio suelto.
    if (partner && effIdx < pSets.length) {
      const pDone = pSets[effIdx]?.done;
      if (!pDone) {
        // Primera mitad de la superserie: sin descanso, directo al otro ejercicio.
        autoOpen(partner.exId);
        flash(rec.length ? `Récord · ${rec[0]} · Ahora ${partner.name}` : `Superserie: ahora ${partner.name}`, rec.length ? 3600 : 2600);
        return;
      }
      // Par completo: descanso y vuelta al primero de la superserie, si quedan series.
      const r = plan?.rest?.superset ?? [60, 90];
      const pair = [e, partner].sort((a, b) => entries.indexOf(a) - entries.indexOf(b));
      const left = pair.filter((x) => (workout.sets[x.exId] ?? []).filter((y, j) => !y.warmup && !(x.exId === e.exId && j === i)).some((y) => !y.done));
      if (left.length) {
        autoOpen(left[0].exId);
        startRest(r[0], r[1], 'Descanso de superserie', `Sigue: ${left[0].name}, serie ${effIdx + 2}`, lastSetText(left[0].ref, effIdx + 1));
      } else {
        const next = nextExercise([e.exId, partner.exId]);
        autoOpen(next?.exId ?? null);
        startRest(r[0], r[1], 'Descanso de superserie', next ? `Sigue: ${next.name}` : 'Último ejercicio terminado', next ? lastSetText(next.ref, 0) : undefined);
      }
      return;
    }
    const remaining = sets.filter((x, j) => j !== i && !x.warmup && !x.done);
    let nextLabel: string | undefined;
    let prevLabel: string | undefined;
    if (!remaining.length) {
      const next = nextExercise([e.exId]);
      autoOpen(next?.exId ?? null);
      nextLabel = next ? `Sigue: ${next.name}` : 'Último ejercicio terminado';
      prevLabel = next ? lastSetText(next.ref, 0) : undefined;
    } else {
      const nx = sets.find((x, j) => j > i && !x.warmup && !x.done) ?? remaining[0];
      nextLabel = `Sigue: serie ${effIdx + 2}${nx.weight ? ` · ${String(nx.weight).replace('.', ',')} kg` : ''}`;
      prevLabel = nx.weight ? undefined : lastSetText(e.ref, effIdx + 1);
    }
    startRest(pe?.rest ?? (entryKind(e, day) === 'time' ? 60 : 90), pe?.restMax, 'Descanso', nextLabel, prevLabel);
  };

  const nextExercise = (skip: string[]) =>
    entries.find((x) => !skip.includes(x.exId) && counted(x) && !(workout.sets[x.exId] ?? []).filter((y) => !y.warmup).every((y) => y.done));

  const addSet = (exId: string, warmup = false) => {
    const sets = workout.sets[exId] ?? [];
    const next: WorkoutSet = { done: false, ...(warmup ? { warmup: true } : {}) };
    setSets(exId, warmup ? [next, ...sets] : [...sets, next]);
  };
  const removeSet = (exId: string, i: number) => setSets(exId, (workout.sets[exId] ?? []).filter((_, j) => j !== i));

  const substitute = (target: WorkoutEntry, ref?: string, custom?: string) => {
    const def = exerciseByKey(ref);
    const tSets = workout.sets[target.exId] ?? [];
    const done = tSets.filter((x) => !x.warmup && x.done).length;
    const undone = tSets.filter((x) => !x.warmup && !x.done).length;
    // El reemplazo hace las series que faltaban; las ya hechas del original quedan y cuentan.
    const n = undone || (done ? 1 : planEx(target.exId)?.sets || 3);
    const id = uid();
    const name = def?.name ?? custom ?? 'Ejercicio';
    const ne: WorkoutEntry = { exId: id, ref: def?.key, name, kind: def ? kindOf({ ref: def.key }) : 'reps', replaces: target.exId };
    const note = `Cambiado por ${name} a mitad.`;
    const list = entries.flatMap((e) => (e.exId === target.exId ? [done ? { ...e, note: e.note ? `${e.note} ${note}` : note } : { ...e, status: 'replaced' as const }, ne] : [e]));
    const sets = { ...workout.sets, [id]: Array.from({ length: n }, () => ({ done: false })) };
    if (done) sets[target.exId] = tSets.filter((x) => x.warmup || x.done);
    save({ ...workout, entries: list, sets });
    setOpen(id);
  };
  // Regla del plan: lo que reproduce dolor o adormecimiento queda en evaluación (no cuenta para el cumplimiento).
  const reportDiscomfort = async (e: WorkoutEntry) => {
    const pe = planEx(e.exId);
    if (!(await ask(`¿${e.name} te dio dolor o adormecimiento? Queda "en evaluación" en tu plan: sigue ahí, pero no cuenta para el cumplimiento hasta que lo revises.`, { ok: 'Sí, marcar' }))) return;
    const w = latest.current; // puede haber cambiado mientras se confirmaba
    const note = `Reprodujo molestia (${formatShort(w.date)}).`;
    save({ ...w, entries: entriesOf(w, day).map((x) => (x.exId === e.exId ? { ...x, note: x.note ? `${x.note} ${note}` : note } : x)) });
    if (pe && day) {
      dispatch({ type: 'GYM_DAY_UPSERT', day: { ...day, exercises: day.exercises.map((x) => (x.id === pe.id ? { ...x, hold: `En evaluación: reprodujo dolor o adormecimiento el ${formatShort(workout.date)}.` } : x)) } });
    }
    setUnlocked(new Set([...unlocked].filter((id) => id !== e.exId)));
    notify(`${e.name} quedó en evaluación. Se quita desde Rutina → editar el día.`);
  };

  const addExtra = (ref?: string, custom?: string) => {
    const def = exerciseByKey(ref);
    const id = uid();
    const ne: WorkoutEntry = { exId: id, ref: def?.key, name: def?.name ?? custom ?? 'Ejercicio', kind: def ? kindOf({ ref: def.key }) : 'reps' };
    save({ ...workout, entries: [...entries, ne], sets: { ...workout.sets, [id]: Array.from({ length: 3 }, () => ({ done: false })) } });
    setOpen(id);
  };

  const finish = async () => {
    if (doneCount === 0) {
      if (await ask('¿Descartar el entrenamiento? No marcaste ninguna serie.', { ok: 'Descartar', danger: true })) dispatch({ type: 'GYM_WORKOUT_DELETE', id: workout.id });
      return;
    }
    if (doneCount < all.length && !(await ask(`Hiciste ${doneCount} de ${all.length} series. ¿Terminamos así?`, { ok: 'Terminar' }))) return;
    const w = latest.current; // lo último guardado, por si algo cambió mientras se confirmaba
    // Estado final de cada ejercicio: hecho si tiene alguna serie, si no, salteado (los reemplazados quedan como tales).
    const finalEntries = entriesOf(w, day).map((e) => (e.status === 'replaced' ? e : { ...e, status: effective(w.sets[e.exId]).length ? ('done' as const) : ('skipped' as const) }));
    // Mismo criterio que el Historial para decir si faltan datos.
    const pending = pendingCount({ ...w, entries: finalEntries }, day) > 0;
    // Si quedó abierto de otro día, la duración real no se conoce: no se inventa.
    const late = stale(w);
    save({ ...w, entries: finalEntries, pendingDetails: pending || undefined, ...(late ? { durationUnknown: true } : {}) });
    const end = late ? new Date(`${w.date}T23:59:00`).toISOString() : new Date().toISOString();
    dispatch({ type: 'GYM_WORKOUT_FINISH', id: w.id, finishedAt: end });
    if (onFinished) onFinished(w.id);
    else notify(`Entrenamiento guardado.${pending ? ' Quedan datos para completar en Historial.' : ' Tu estatua lo siente.'}`);
  };

  // Agrupa en bloques: un ejercicio suelto o una superserie (consecutivos con la misma letra).
  const blocks = useMemo(() => {
    const out: Array<{ ss?: string; optional?: boolean; items: WorkoutEntry[] }> = [];
    for (const e of entries) {
      if (e.status === 'replaced') continue;
      const ss = planEx(e.exId)?.superset;
      const last = out[out.length - 1];
      if (ss && last?.ss === ss) last.items.push(e);
      else out.push({ ss, optional: planEx(e.exId)?.supersetOptional, items: [e] });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workout.entries, day]);

  const replaced = entries.filter((e) => e.status === 'replaced');

  return (
    <div className="pb-20">
      <div className="glass sticky top-[calc(0.5rem+var(--safe-top))] z-30 rounded-[1.6rem] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">Entrenando</p>
          <h1 className="truncate text-3xl">{workout.dayName}</h1>
          <p className="mt-1 text-sm tabular-nums text-muted">
            {fmtClock(elapsed)} · {doneCount}/{all.length} series efectivas
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button className="rounded-full p-2 text-muted" onClick={() => dispatch({ type: 'SETTINGS', patch: { sound: !soundOn } })} aria-label={soundOn ? 'Silenciar avisos' : 'Activar sonido de avisos'} aria-pressed={soundOn}>
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button className="btn-primary px-4" onClick={finish}>Terminar</button>
        </div>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${all.length ? (doneCount / all.length) * 100 : 0}%` }} />
      </div>
      </div>

      {stale(workout) && (
        // Quedó abierto de otro día (por ejemplo, se cerró la app sin terminar).
        <div className="mt-4 rounded-2xl bg-warn-soft/70 p-3 text-left text-sm">
          <p>Este entrenamiento quedó abierto desde el {formatShort(workout.date)}.</p>
          <div className="mt-2 flex gap-2">
            <button className="btn-ghost flex-1 py-2 text-xs" onClick={async () => { if (await ask('¿Descartar este entrenamiento sin guardar?', { ok: 'Descartar', danger: true })) dispatch({ type: 'GYM_WORKOUT_DELETE', id: workout.id }); }}>Descartar</button>
            <button className="btn-primary flex-1 py-2 text-xs" onClick={finish}>Terminarlo con lo registrado</button>
          </div>
        </div>
      )}

      {day?.warmup && <Warmup day={day} done={!!workout.warmupDone} onDone={(v) => save({ ...workout, warmupDone: v })} />}

      <ul className="mt-4 space-y-3">
        {blocks.map((b, bi) =>
          b.ss ? (
            <li key={b.ss + bi} className="rounded-3xl border border-accent/40 p-2">
              <p className="eyebrow px-2 pb-1.5 pt-1">
                Superserie {b.ss}
                {b.optional ? ' · opcional' : ''} <span className="normal-case tracking-normal text-faint">· descanso después de ambos</span>
              </p>
              <ul className="space-y-2">
                {b.items.map((e) => (
                  <li key={e.exId}>{card(e)}</li>
                ))}
              </ul>
            </li>
          ) : (
            <li key={b.items[0].exId}>{card(b.items[0])}</li>
          ),
        )}
      </ul>

      {replaced.length > 0 && (
        <p className="mt-3 text-xs text-muted">Reemplazados hoy: {replaced.map((e) => e.name).join(' · ')}</p>
      )}

      <button className="btn-ghost mt-4 w-full" onClick={() => setSwap('add')}>
        <Plus size={14} /> Agregar ejercicio
      </button>

      <label className="mt-4 block text-left">
        <span className="label">Nota del entrenamiento (opcional)</span>
        <textarea className="input text-left" rows={2} placeholder="Cómo te sentiste, energía, molestias…" value={workout.note ?? ''} onChange={(ev) => save({ ...workout, note: ev.target.value || undefined })} />
      </label>

      {hint && (
        <div className="pointer-events-none fixed inset-x-0 top-[calc(1rem+var(--safe-top))] z-50 flex justify-center px-4">
          <p className="sheet-in rounded-full bg-ink px-4 py-2 text-sm text-surface shadow-lg">{hint}</p>
        </div>
      )}

      {rest && restLeft > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+var(--safe-bottom))] z-40 mx-auto flex max-w-md justify-start pl-4 pr-20">
          <div className="sheet-in pointer-events-auto flex items-center gap-2 rounded-full border border-line bg-surface/95 py-2 pl-4 pr-2 shadow-lg backdrop-blur">
            <Timer size={16} className="text-accent" />
            <span className="flex flex-col leading-tight">
              <span className="text-[11px] text-muted">{rest.label}{rest.max ? ` · ${rest.min}–${rest.max} s` : ''}</span>
              <span className="text-lg font-semibold tabular-nums">{fmtClock(restLeft)}</span>
              {rest.next && <span className="max-w-[9.5rem] truncate text-[11px] text-muted">{rest.next}</span>}
              {rest.prev && <span className="max-w-[9.5rem] truncate text-[11px] text-faint">{rest.prev}</span>}
            </span>
            <button className="chip shrink-0 whitespace-nowrap bg-surface-2 px-3 py-1 text-muted" onClick={() => setRest({ ...rest, until: rest.until + 30000 })}>+30 s</button>
            <button className="rounded-full p-1.5 text-muted" onClick={() => setRest(null)} aria-label="Saltar descanso"><X size={16} /></button>
          </div>
        </div>
      )}

      <Sheet open={swap !== null} onClose={() => setSwap(null)} title={swap === 'add' ? 'Agregar ejercicio' : 'Cambiar por hoy'}>
        {swap !== null && (
          <ExercisePicker
            preferred={swap !== 'add' ? [planEx(swap.exId)?.preferredAlt, ...(planEx(swap.exId)?.alternatives ?? [])].filter((x): x is string => !!x) : []}
            excluded={plan?.excluded ?? []}
            onPick={(def, custom) => {
              if (swap === 'add') addExtra(def?.key, custom);
              else substitute(swap, def?.key, custom);
              setSwap(null);
            }}
            onCancel={() => setSwap(null)}
          />
        )}
      </Sheet>
    </div>
  );

  function card(e: WorkoutEntry) {
    const pe = planEx(e.exId);
    const sets = workout.sets[e.exId] ?? [];
    const eff = sets.filter((s) => !s.warmup);
    const exDone = eff.length > 0 && eff.every((s) => s.done);
    const isOpen = open === e.exId;
    const def = exerciseByKey(e.ref);
    const info = e.ref ? EXERCISE_INFO[e.ref] : undefined;
    const kind = entryKind(e, day);
    const hold = !!pe?.hold && !unlocked.has(e.exId);
    const skipped = e.status === 'skipped';
    const target = pe ? `${pe.sets} × ${pe.reps}${sideLabel(pe)}` : `${eff.length} series`;
    const tgt = pe ? parseTarget(pe.reps) : { unit: 'free' as const };
    const last = e.ref ? lastByRef[e.ref] : undefined;
    const copyLast = () => {
      if (!last) return;
      let k = 0;
      setSets(e.exId, sets.map((s) => {
        if (s.warmup) return s;
        const l = last[Math.min(k++, last.length - 1)];
        return s.done ? s : { ...s, weight: s.weight ?? l?.weight, reps: s.reps ?? l?.reps, seconds: s.seconds ?? l?.seconds };
      }));
    };
    let effN = 0;
    return (
      <div id={`ex-${e.exId}`} className={`card scroll-mt-36 overflow-hidden transition-opacity ${(exDone || skipped) && !isOpen ? 'opacity-60' : ''} ${hold ? 'opacity-70' : ''}`}>
        <button className="flex w-full items-center gap-3 p-3 text-left" onClick={() => setOpen(isOpen ? null : e.exId)} aria-expanded={isOpen}>
          <ExerciseImage refKey={e.ref} className="h-12 w-[72px] shrink-0 rounded-lg" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{e.name}</span>
            <span className="block truncate text-xs text-muted">
              {target}
              {pe ? ` · ${fmtRest(pe)}` : ''} · {eff.filter((s) => s.done).length}/{eff.length}
            </span>
            {(hold || skipped || e.replaces) && (
              <span className="mt-1 flex flex-wrap gap-1">
                {hold && <span className="chip bg-warn-soft px-2 py-0.5 text-[10px] text-warn"><ShieldAlert size={10} /> En evaluación</span>}
                {skipped && <span className="chip bg-surface-2 px-2 py-0.5 text-[10px] text-muted">Salteado hoy</span>}
                {e.replaces && <span className="chip bg-accent-soft px-2 py-0.5 text-[10px] text-accent">Reemplazo</span>}
              </span>
            )}
          </span>
          <ChevronDown size={16} className={`shrink-0 text-faint transition-transform ${isOpen ? '' : '-rotate-90'}`} />
        </button>
        {isOpen && (
          <div className="border-t border-line p-3">
            {def && !def.noImage && <ExerciseImage refKey={e.ref} name={e.name} zoom className="aspect-[3/2] w-full rounded-xl" />}
            {(pe?.notes || info?.caution || def?.cue) && (
              <div className="mt-2 space-y-1 text-sm">
                {pe?.notes && <p className="text-ink/85">{pe.notes}</p>}
                {pe?.hold && <p className="text-warn">{pe.hold}</p>}
                {info?.caution && !pe?.hold && <p className="text-warn">{info.caution}</p>}
                {def?.cue && <p className="text-muted">{def.cue}</p>}
              </div>
            )}
            {hold ? (
              <div className="mt-3 rounded-2xl bg-warn-soft/60 p-3 text-sm">
                <p>Queda fuera del cumplimiento hasta que se evalúe.</p>
                <button className="btn-ghost mt-2 w-full py-2 text-xs" onClick={() => setUnlocked(new Set([...unlocked, e.exId]))}>Registrar igual hoy</button>
              </div>
            ) : (
              <>
                <div className={`mt-3 grid ${kind === 'time' ? 'grid-cols-[2rem_1fr_3rem_2.5rem]' : 'grid-cols-[2rem_1fr_1fr_3rem_2.5rem]'} items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-faint`}>
                  <span>Serie</span>
                  {kind === 'time' ? <span>Segundos{tgt.min ? ` (${tgt.min === tgt.max ? tgt.min : `${tgt.min}–${tgt.max}`})` : ''}</span> : (
                    <>
                      <span>Kg</span>
                      <span>Reps{pe?.unilateral ? sideLabel(pe).replace(' por', ' x') : ''}</span>
                    </>
                  )}
                  <span>{kind === 'time' ? '' : 'RIR'}</span>
                  <span />
                </div>
                {last && (
                  <div className="mt-2 rounded-xl bg-surface-2 px-3 py-1.5 text-xs text-muted">
                    <p className="flex items-center justify-between gap-2">
                      <span className="truncate">Última vez: {last.map((x) => (kind === 'time' ? `${x.seconds ?? '?'} s` : `${x.weight ?? '?'}×${x.reps ?? '?'}`)).join(' · ')}</span>
                      <button className="shrink-0 font-semibold text-accent" onClick={copyLast}>Copiar</button>
                    </p>
                    {pe && kind !== 'time' && progressionHint(last, pe.reps, e.ref) && <p className="mt-0.5 text-left text-ink/75">Sugerencia: {progressionHint(last, pe.reps, e.ref)}</p>}
                  </div>
                )}
                {sets.map((s, i) => {
                  const label = s.warmup ? 'A' : String(++effN);
                  const prev = s.warmup ? undefined : last?.[Math.min(effN - 1, (last?.length ?? 1) - 1)];
                  return (
                    <div key={i} className={`mt-1.5 grid ${kind === 'time' ? 'grid-cols-[2rem_1fr_3rem_2.5rem]' : 'grid-cols-[2rem_1fr_1fr_3rem_2.5rem]'} items-center gap-1.5 ${s.warmup ? 'opacity-60' : ''}`}>
                      <button className="text-center text-sm font-semibold tabular-nums text-muted" onClick={async () => { if (await ask(s.warmup ? '¿Quitar esta serie de aproximación?' : `¿Quitar la serie ${label}?`, { ok: 'Quitar', danger: true })) removeSet(e.exId, i); }} aria-label={s.warmup ? 'Serie de aproximación' : `Serie ${label}`} title={s.warmup ? 'Aproximación (no cuenta)' : undefined}>
                        {label}
                      </button>
                      {kind === 'time' ? (
                        <IsoTimer value={s.seconds} target={tgt} onChange={(sec) => patchSet(e.exId, i, { seconds: sec })} onDone={(sec, el) => { if (s.done) patchSet(e.exId, i, { seconds: sec }); else toggleSet(e, i, el, { seconds: sec }); }} />
                      ) : (
                        <>
                          <NumberField decimal max={999} className="input px-1 py-2 text-center tabular-nums" aria-label={`Peso serie ${label}`} value={s.weight} placeholder={prev?.weight !== undefined ? String(prev.weight).replace('.', ',') : pe?.weight ? String(pe.weight).replace('.', ',') : '—'} onChange={(v) => patchSet(e.exId, i, { weight: v })} />
                          <NumberField max={999} className="input px-1 py-2 text-center tabular-nums" aria-label={`Repeticiones serie ${label}`} value={s.reps} placeholder={prev?.reps !== undefined ? String(prev.reps) : pe?.reps && tgt.unit === 'reps' ? pe.reps : '—'} onChange={(v) => patchSet(e.exId, i, { reps: v })} />
                        </>
                      )}
                      {kind === 'time' ? <span /> : (
                        <NumberField max={10} className="input px-1 py-2 text-center tabular-nums" aria-label={`RIR serie ${label}`} value={s.rir} placeholder="—" onChange={(v) => patchSet(e.exId, i, { rir: v })} disabled={s.warmup} />
                      )}
                      <button
                        onClick={(ev) => toggleSet(e, i, ev.currentTarget)}
                        aria-pressed={s.done}
                        aria-label={`${s.warmup ? 'Aproximación' : `Serie ${label}`} hecha`}
                        className={`flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] transition-colors ${s.done ? (s.warmup ? 'border-faint bg-faint text-surface' : 'border-accent bg-accent text-accent-ink') : 'border-faint text-faint'}`}
                      >
                        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5}>
                          <path d="M5 10l4 4 6-8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    </div>
                  );
                })}
                {olympicBar(e.ref) && (() => {
                  // Discos por lado para la próxima serie con peso (barra olímpica de 20 kg).
                  const s = sets.find((x) => !x.done && x.weight) ?? sets.filter((x) => x.weight).slice(-1)[0];
                  const p = s?.weight ? platesPerSide(s.weight) : null;
                  if (!p) return null;
                  return (
                    <p className="mt-2 text-center text-xs text-muted">
                      {p.plates.length ? `${String(s!.weight).replace('.', ',')} kg = barra de 20 + ${p.plates.map((x) => String(x).replace('.', ',')).join(' + ')} por lado` : `${String(s!.weight).replace('.', ',')} kg = solo la barra`}
                      {p.rest ? ` (faltan ${String(p.rest).replace('.', ',')} kg)` : ''}
                    </p>
                  );
                })()}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button className="btn-ghost py-2 text-xs" onClick={() => addSet(e.exId, true)}><Flame size={13} /> Aproximación</button>
                  <button className="btn-ghost py-2 text-xs" onClick={() => addSet(e.exId)}><Plus size={13} /> Serie extra</button>
                  <button className="btn-ghost py-2 text-xs" onClick={() => setSwap(e)}><Repeat2 size={13} /> Sustituir</button>
                  <button className="btn-ghost py-2 text-xs" onClick={() => patchEntry(e.exId, { status: skipped ? undefined : 'skipped' })}><SkipForward size={13} /> {skipped ? 'Retomar' : 'Saltear hoy'}</button>
                </div>
                {pe && !pe.hold && (
                  <button className="mt-2 w-full text-xs text-warn underline-offset-2 hover:underline" onClick={() => reportDiscomfort(e)}>
                    Me dio dolor o adormecimiento
                  </button>
                )}
                {pe?.preferredAlt && !e.replaces && (
                  <button className="mt-2 w-full text-xs text-accent underline-offset-2 hover:underline" onClick={() => substitute(e, pe.preferredAlt)}>
                    Usar la variante preferida: {exerciseByKey(pe.preferredAlt)?.name}
                  </button>
                )}
                <p className="mt-2 text-[11px] text-faint">A = serie de aproximación: no cuenta como serie efectiva. Lo que dejes vacío queda pendiente.</p>
              </>
            )}
          </div>
        )}
      </div>
    );
  }
}

/** Calentamiento de 10 minutos: general, movilidad específica y series de aproximación. */
function Warmup({ day, done, onDone }: { day: RoutineDay; done: boolean; onDone: (v: boolean) => void }) {
  const w = day.warmup!;
  const [open, setOpen] = useState(!done);
  const [end, setEnd] = useState<number | null>(null);
  // Al pausar se guarda lo que faltaba (antes volvía a los 10 minutos).
  const [paused, setPaused] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!end) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [end]);
  const left = end ? Math.ceil((end - now) / 1000) : paused ?? w.minutes * 60;
  useEffect(() => {
    if (end && left <= 0) {
      haptic([90, 60, 90, 60, 120]);
      chime('done');
      setEnd(null);
      onDone(true);
      setOpen(false);
    }
  }, [end, left, onDone]);
  return (
    <div className={`card mt-4 overflow-hidden ${done ? 'opacity-70' : ''}`}>
      <button className="flex w-full items-center gap-3 p-3 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><Flame size={18} /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Calentamiento · {w.minutes} min</span>
          <span className="block text-xs text-muted">{done ? 'Hecho' : end ? `Quedan ${fmtClock(Math.max(0, left))}` : paused !== null ? `En pausa · quedan ${fmtClock(paused)}` : 'Antes de la primera serie efectiva'}</span>
        </span>
        <ChevronDown size={16} className={`shrink-0 text-faint transition-transform ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && (
        <div className="border-t border-line p-3 text-left text-sm">
          <ol className="space-y-2">
            <li><span className="font-semibold">1.</span> {w.general}.</li>
            <li><span className="font-semibold">2.</span> 3 min de movilidad y activación: {w.specific.join(', ').toLowerCase()}.</li>
            <li><span className="font-semibold">3.</span> {w.approach}</li>
          </ol>
          <div className="mt-3 flex gap-2">
            {!done && (
              <button className="btn-primary flex-1 py-2.5" onClick={() => { if (end) { setPaused(Math.max(0, left)); setEnd(null); } else { setNow(Date.now()); setEnd(Date.now() + left * 1000); setPaused(null); } }}>
                {end ? <><Pause size={14} /> Pausar</> : <><Play size={14} /> {left < w.minutes * 60 ? 'Seguir' : `Empezar ${w.minutes} min`}</>}
              </button>
            )}
            <button className="btn-ghost flex-1 py-2.5" onClick={() => { setEnd(null); onDone(!done); setOpen(done); }}>{done ? 'Desmarcar' : 'Listo'}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Temporizador para ejercicios por tiempo: cuenta hacia arriba y vibra al llegar al objetivo. */
function IsoTimer({ value, target, onChange, onDone }: { value?: number; target: { min?: number; max?: number; unit: string }; onChange: (s: number | undefined) => void; onDone: (s: number, el: HTMLElement) => void }) {
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const buzzed = useRef({ min: false, max: false });
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!start) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [start]);
  const sec = start ? Math.floor((now - start) / 1000) : undefined;
  useEffect(() => {
    if (sec === undefined) return;
    if (target.min && sec >= target.min && !buzzed.current.min) { buzzed.current.min = true; haptic([60, 40, 60]); chime('target'); }
    if (target.max && target.max !== target.min && sec >= target.max && !buzzed.current.max) { buzzed.current.max = true; haptic([120]); chime('done'); }
  }, [sec, target.min, target.max]);
  if (start) {
    const reached = target.min ? (sec ?? 0) >= target.min : false;
    return (
      <button ref={btn} className={`flex h-10 items-center justify-center gap-2 rounded-xl border-[1.5px] font-semibold tabular-nums ${reached ? 'border-accent text-accent' : 'border-line'}`} onClick={() => { const s = sec ?? 0; setStart(null); onDone(s, btn.current!); }} aria-label="Detener temporizador">
        <Pause size={14} /> {fmtClock(sec ?? 0)}
      </button>
    );
  }
  return (
    <div className="flex items-center gap-1">
      <NumberField max={7200} className="input min-w-0 flex-1 px-1 py-2 text-center tabular-nums" aria-label="Segundos" value={value} placeholder={target.min ? String(target.min) : '—'} onChange={onChange} />
      <button className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent" onClick={() => { buzzed.current = { min: false, max: false }; setNow(Date.now()); setStart(Date.now()); }} aria-label="Iniciar temporizador">
        <Play size={15} />
      </button>
    </div>
  );
}
