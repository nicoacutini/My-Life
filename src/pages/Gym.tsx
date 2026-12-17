import { CalendarCheck, Check, ChevronDown, ChevronUp, ClipboardPaste, Download, Dumbbell, FileJson, Pencil, Play, Plus, ShieldAlert, Target } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useConfirm } from '../components/Confirm';
import { DayForm, PasteForm } from '../components/gym/DayForm';
import { ExerciseDetail } from '../components/gym/ExerciseDetail';
import { ExerciseImage } from '../components/gym/ExerciseImage';
import { HistoryList, WorkoutEditor } from '../components/gym/History';
import { ImportForm } from '../components/gym/ImportForm';
import { Library } from '../components/gym/Library';
import { Progress } from '../components/gym/Progress';
import { Session } from '../components/gym/Session';
import { StepsCard } from '../components/gym/Tracking';
import { WorkoutSummary } from '../components/gym/Summary';
import { Empty, PageHeader, SectionTitle, Sheet } from '../components/ui';
import { dayOfWeek, todayISO } from '../lib/dates';
import { activeWorkout, dayFor, fmtRest, sideLabel, weekCompliance, WEEKDAY_LONG } from '../lib/gym';
import { newWorkout } from '../lib/gymBasics';
import { exerciseArt, hasArt } from '../lib/art';
import { exportTraining } from '../lib/trainingImport';
import { haptic } from '../lib/celebrate';
import { uid } from '../lib/id';
import { navigate, type GymTab } from '../lib/router';
import { useStore } from '../store';
import type { RoutineDay } from '../types';

const TABS: Array<[Exclude<GymTab, 'ejercicio'>, string]> = [
  ['hoy', 'Hoy'],
  ['historial', 'Historial'],
  ['progreso', 'Progreso'],
  ['biblioteca', 'Biblioteca'],
];

// En el gimnasio suele no haber señal: la primera vez que se abre la Rutina se bajan las imágenes
// de los ejercicios del plan, y el service worker las guarda para usarlas sin conexión.
let warmed = '';
function useWarmArt(refs: string[], todayRefs: string[] = []) {
  useEffect(() => {
    const key = refs.join(',') + '|' + todayRefs.join(',');
    if (!refs.length || warmed === key) return;
    warmed = key;
    const run = () => {
      // Cuadros quietos de toda la rutina; el movimiento 3D (más pesado), solo de lo que toca hoy.
      refs.filter(hasArt).forEach((r) => exerciseArt(r).frames.forEach((u) => fetch(u, { priority: 'low' } as RequestInit).catch(() => {})));
      todayRefs.filter(hasArt).forEach((r) => {
        const loop = exerciseArt(r).loop;
        if (loop) fetch(loop, { priority: 'low' } as RequestInit).catch(() => {});
      });
    };
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
    if (ric) ric(run);
    else setTimeout(run, 1500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refs.join(','), todayRefs.join(',')]);
}

export function Gym({ tab, id }: { tab: GymTab; id?: string }) {
  const { state } = useStore();
  const todayDay = dayFor(state.gym.days, state.gym.workouts, todayISO());
  useWarmArt(
    Array.from(new Set(state.gym.days.flatMap((d) => d.exercises.map((e) => e.ref).filter((r): r is string => !!r)))),
    (todayDay?.exercises ?? []).map((e) => e.ref).filter((r): r is string => !!r),
  );
  const [summary, setSummary] = useState<string | null>(null);
  const current = activeWorkout(state.gym.workouts);
  if (tab === 'ejercicio' && id) return <ExerciseDetail id={id} />;
  if (tab === 'historial' && id) return <WorkoutEditor id={id} />;
  if (tab === 'hoy' && current) return <Session workout={current} day={state.gym.days.find((d) => d.id === current.dayId)} onFinished={setSummary} />;
  return (
    <div>
      {summary && <WorkoutSummary id={summary} onClose={() => setSummary(null)} />}
      <PageHeader title="Rutina" subtitle={state.gym.plan?.name ?? 'Tu entrenamiento, serie por serie.'} />
      <div className="seg mt-4 grid-cols-4">
        {TABS.map(([t, l]) => (
          <button key={t} onClick={() => navigate({ page: 'gym', tab: t })} className={`seg-item text-xs ${tab === t ? 'seg-item-active' : ''}`} aria-pressed={tab === t}>
            {l}
          </button>
        ))}
      </div>
      {tab === 'hoy' && <TodayTab />}
      {tab === 'historial' && <HistoryList />}
      {tab === 'progreso' && <Progress />}
      {tab === 'biblioteca' && <Library />}
    </div>
  );
}

/** Lo que toca hoy, el plan de la semana y las herramientas para armarlo. */
function TodayTab() {
  const { state, dispatch } = useStore();
  const { ask, notify } = useConfirm();
  const { days, workouts, plan } = state.gym;
  const today = todayISO();
  const [editing, setEditing] = useState<RoutineDay | 'new' | null>(null);
  const [sheet, setSheet] = useState<'paste' | 'import' | null>(null);
  const [pick, setPick] = useState<string | undefined>();
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(false);
  const todays = dayFor(days, workouts, today);
  const chosen = days.find((d) => d.id === pick) ?? todays;
  const doneToday = workouts.find((w) => w.finishedAt && w.date === today && (!chosen || w.dayId === chosen.id));
  // Dos días en el mismo día de la semana (p. ej. una rutina pegada y otra importada): Hoy usa el primero.
  const clash = (() => {
    const seen = new Map<number, RoutineDay>();
    for (const d of days) {
      if (d.weekday === undefined) continue;
      const first = seen.get(d.weekday);
      if (first) return { first, second: d };
      seen.set(d.weekday, d);
    }
    return null;
  })();
  const sorted = days.slice().sort((a, b) => (a.weekday === undefined ? 99 : (a.weekday + 6) % 7) - (b.weekday === undefined ? 99 : (b.weekday + 6) % 7));
  const wc = weekCompliance(state.gym, today, state.settings.weekStartsOn, today);

  const doExport = () => {
    const blob = new Blob([JSON.stringify(exportTraining(state), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-life-entrenamiento-${today}.json`;
    // En Safari la descarga se cancela si el enlace no está en la página o se libera enseguida.
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    dispatch({ type: 'GYM_EXPORTED', at: new Date().toISOString() });
    notify('Plan e historial descargados. Ese archivo se puede volver a importar sin duplicar nada.');
  };
  // Sin cuenta, los datos viven solo en este teléfono: un aviso suave para guardar un respaldo.
  const sinceExport = workouts.filter((w) => w.finishedAt && w.source !== 'import' && (!state.gym.lastExportAt || w.finishedAt > state.gym.lastExportAt)).length;

  const start = (day: RoutineDay) => {
    dispatch({ type: 'GYM_WORKOUT_SAVE', workout: newWorkout(day, today, uid()) });
    haptic(20);
    window.scrollTo({ top: 0 });
  };

  if (!days.length) {
    return (
      <div className="mt-6">
        <Empty icon={Dumbbell} title="Armá tu rutina" hint="Importá tu plan (archivo JSON), pegá la rutina que tenés escrita o armala ejercicio por ejercicio." />
        <button className="btn-primary mt-4 w-full py-3" onClick={() => setSheet('import')}><FileJson size={16} /> Importar plan (JSON)</button>
        <button className="btn-ghost mt-2 w-full py-3" onClick={() => setSheet('paste')}><ClipboardPaste size={16} /> Pegar mi rutina</button>
        <button className="btn-ghost mt-2 w-full py-3" onClick={() => setEditing('new')}><Plus size={16} /> Armarla ejercicio por ejercicio</button>
        {sheets()}
      </div>
    );
  }

  return (
    <div className="pb-6">
      {chosen ? (
        <div className="card rise mt-5 overflow-hidden">
          {chosen.kind !== 'recovery' && (
            <div className="flex gap-1 overflow-hidden">
              {chosen.exercises.slice(0, 4).map((ex) => (
                <ExerciseImage key={ex.id} refKey={ex.ref} className="aspect-[3/2] flex-1" />
              ))}
            </div>
          )}
          <div className="p-4">
            <p className="eyebrow">{chosen.id === todays?.id ? `Hoy, ${WEEKDAY_LONG[dayOfWeek(today)].toLowerCase()}` : 'Elegiste'}</p>
            <h2 className="mt-1 text-2xl">
              {chosen.name}
              {chosen.provisional ? <span className="ml-2 align-middle text-xs font-normal text-muted">(provisional)</span> : null}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {chosen.kind === 'recovery'
                ? chosen.exercises.map((e) => e.name).join(' · ')
                : `${chosen.exercises.length} ejercicios · ${chosen.exercises.filter((e) => !e.hold).reduce((a, e) => a + e.sets, 0)} series${chosen.warmup ? ` · calentamiento ${chosen.warmup.minutes} min` : ''}`}
            </p>
            {chosen.exercises.some((e) => e.hold) && (
              <p className="mt-1 flex items-center gap-1 text-xs text-warn">
                <ShieldAlert size={12} /> {chosen.exercises.filter((e) => e.hold).map((e) => e.name).join(', ')}: en evaluación
              </p>
            )}
            {doneToday ? (
              <button className="btn-ghost mt-4 w-full py-3" onClick={() => navigate({ page: 'gym', tab: 'historial', id: doneToday.id })}>
                <Check size={16} /> Hecho hoy · ver o completar datos
              </button>
            ) : (
              <button className="btn-primary mt-4 w-full py-3" onClick={() => start(chosen)} disabled={chosen.exercises.length === 0}>
                <Play size={16} /> {chosen.kind === 'recovery' ? 'Registrar recuperación' : 'Empezar entrenamiento'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="card mt-5 p-4">
          <p className="eyebrow">Hoy, {WEEKDAY_LONG[dayOfWeek(today)].toLowerCase()}</p>
          <p className="mt-1">No hay sesión planificada. Si querés, elegí un día abajo.</p>
        </div>
      )}
      <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {sorted.map((d) => (
          <button key={d.id} onClick={() => setPick(d.id)} className={`chip shrink-0 px-3 py-1.5 ${d.id === chosen?.id ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`} aria-pressed={d.id === chosen?.id}>
            {d.weekday !== undefined ? `${WEEKDAY_LONG[d.weekday].slice(0, 3)} · ` : ''}
            {d.name}
          </button>
        ))}
      </div>

      {clash && (
        <div className="card mt-3 flex items-center gap-3 p-3 text-left" role="status">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warn-soft text-warn"><CalendarCheck size={18} /></span>
          <span className="min-w-0 flex-1 text-sm">
            <span className="block font-semibold">Dos días caen el {WEEKDAY_LONG[clash.first.weekday!].toLowerCase()}</span>
            <span className="block text-xs text-muted">Hoy se usa “{clash.first.name}”. Cambiale el día a “{clash.second.name}” o borralo.</span>
          </span>
          <button className="btn-ghost shrink-0 px-3 py-1.5 text-xs" onClick={() => setEditing(clash.second)}>Editar</button>
        </div>
      )}

      <StepsCard compact />

      {sinceExport >= 3 && (
        <div className="card mt-3 flex items-center gap-3 p-3 text-left">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warn-soft text-warn"><Download size={18} /></span>
          <span className="min-w-0 flex-1 text-sm">
            <span className="block font-semibold">Guardá un respaldo</span>
            <span className="block text-xs text-muted">{sinceExport} entrenamientos nuevos viven solo en este teléfono.</span>
          </span>
          <button className="btn-ghost shrink-0 px-3 py-1.5 text-xs" onClick={doExport}>Exportar</button>
        </div>
      )}

      {wc.total > 0 && (
        <button className="card mt-3 flex w-full items-center gap-3 p-3 text-left" onClick={() => navigate({ page: 'gym', tab: 'progreso' })}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><CalendarCheck size={18} /></span>
          <span className="min-w-0 flex-1">
            <span className="eyebrow block">Cumplimiento semanal</span>
            <span className="block text-sm"><span className="font-semibold">{wc.done}</span> de {wc.total} sesiones de fuerza</span>
          </span>
          <span className="flex gap-1" aria-hidden="true">
            {wc.planned.map((p) => <span key={p.date} className={`h-2 w-2 rounded-full ${p.done ? 'bg-accent' : p.future ? 'bg-line' : 'bg-warn/60'}`} />)}
          </span>
        </button>
      )}

      {plan && (
        <div className="card mt-3 overflow-hidden">
          <button className="flex w-full items-center gap-3 p-3 text-left" onClick={() => setGoalsOpen(!goalsOpen)} aria-expanded={goalsOpen}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><Target size={18} /></span>
            <span className="min-w-0 flex-1">
              <span className="eyebrow block">Objetivos del bloque</span>
              <span className="block truncate text-sm">{plan.goals.slice(0, 3).map((g) => g.replace(/\.$/, '')).join(' · ')}</span>
            </span>
            <ChevronDown size={16} className={`shrink-0 text-faint transition-transform ${goalsOpen ? 'rotate-180' : ''}`} />
          </button>
          {goalsOpen && (editingPlan ? (
            <form
              className="space-y-3 border-t border-line p-4 text-left text-sm"
              onSubmit={(ev) => {
                ev.preventDefault();
                const f = new FormData(ev.currentTarget);
                const lines = (k: string) => String(f.get(k) ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
                dispatch({ type: 'GYM_PLAN_PATCH', patch: { name: String(f.get('name') ?? '').trim() || plan.name, goals: lines('goals'), rules: lines('rules') } });
                setEditingPlan(false);
              }}
            >
              <label className="block"><span className="label">Nombre del bloque</span><input name="name" className="input text-left" defaultValue={plan.name} /></label>
              <label className="block"><span className="label">Objetivos (uno por línea)</span><textarea name="goals" rows={5} className="input text-left" defaultValue={plan.goals.join('\n')} /></label>
              <label className="block"><span className="label">Reglas (una por línea)</span><textarea name="rules" rows={4} className="input text-left" defaultValue={plan.rules.join('\n')} /></label>
              <div className="flex gap-2">
                <button type="button" className="btn-ghost flex-1" onClick={() => setEditingPlan(false)}>Cancelar</button>
                <button className="btn-primary flex-1">Guardar</button>
              </div>
            </form>
          ) : (
            <div className="space-y-3 border-t border-line p-4 text-left text-sm">
              <ul className="list-disc space-y-1 pl-5">{plan.goals.map((g) => <li key={g}>{g}</li>)}</ul>
              {plan.rules.length > 0 && (
                <div>
                  <p className="eyebrow mb-1">Reglas</p>
                  <ul className="list-disc space-y-1 pl-5 text-ink/85">{plan.rules.map((r) => <li key={r}>{r}</li>)}</ul>
                </div>
              )}
              <button className="btn-ghost w-full py-2 text-xs" onClick={() => setEditingPlan(true)}><Pencil size={13} /> Editar objetivos y reglas</button>
            </div>
          ))}
        </div>
      )}

      <SectionTitle
        action={
          <span className="flex gap-1.5">
            <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => setSheet('import')} aria-label="Importar plan"><FileJson size={14} /></button>
            <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => setSheet('paste')} aria-label="Pegar rutina"><ClipboardPaste size={14} /></button>
            <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setEditing('new')}><Plus size={14} /> Día</button>
          </span>
        }
      >
        Tu semana
      </SectionTitle>
      <ul className="space-y-2">
        {sorted.map((d, i) => (
          <li key={d.id} className="card rise overflow-hidden" style={{ '--i': i } as React.CSSProperties}>
            <DayRow day={d} onEdit={() => setEditing(d)} index={days.indexOf(d)} total={days.length} />
          </li>
        ))}
      </ul>
      <button className="btn-ghost mt-4 w-full py-2.5 text-xs" onClick={doExport}>
        <Download size={14} /> Exportar plan e historial (JSON)
      </button>
      {sheets()}
    </div>
  );

  function sheets() {
    return (
      <>
        <Sheet open={sheet === 'paste'} onClose={() => setSheet(null)} title="Pegar rutina">
          {sheet === 'paste' && (
            <PasteForm
              onSave={(list) => {
                list.forEach((day) => dispatch({ type: 'GYM_DAY_UPSERT', day }));
                setSheet(null);
                notify(`${list.length === 1 ? 'Se cargó 1 día' : `Se cargaron ${list.length} días`}. Revisá pesos y descansos cuando quieras.`);
              }}
            />
          )}
        </Sheet>
        <Sheet open={sheet === 'import'} onClose={() => setSheet(null)} title="Importar plan">
          {sheet === 'import' && <ImportForm onDone={(msg) => { setSheet(null); notify(msg); }} />}
        </Sheet>
        <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Nuevo día' : 'Editar día'}>
          {editing !== null && (
            <DayForm
              key={editing === 'new' ? 'new' : editing.id}
              initial={editing === 'new' ? undefined : editing}
              suggestedName={`Día ${String.fromCharCode(65 + days.length)}`}
              excluded={plan?.excluded}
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
      </>
    );
  }
}

function DayRow({ day, onEdit, index, total }: { day: RoutineDay; onEdit: () => void; index: number; total: number }) {
  const { dispatch } = useStore();
  const [open, setOpen] = useState(false);
  const cover = day.exercises.find((e) => e.ref && hasArt(e.ref));
  return (
    <>
      <div className="flex items-center gap-3 p-3">
        {day.weekday === undefined && (
          <div className="flex flex-col">
            <button className="p-0.5 text-faint disabled:opacity-30" disabled={index === 0} onClick={() => dispatch({ type: 'GYM_DAY_MOVE', id: day.id, dir: -1 })} aria-label="Subir"><ChevronUp size={14} /></button>
            <button className="p-0.5 text-faint disabled:opacity-30" disabled={index === total - 1} onClick={() => dispatch({ type: 'GYM_DAY_MOVE', id: day.id, dir: 1 })} aria-label="Bajar"><ChevronDown size={14} /></button>
          </div>
        )}
        <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
          {cover && <ExerciseImage refKey={cover.ref} className="h-12 w-[72px] shrink-0 rounded-lg" />}
          <span className="min-w-0 flex-1">
            {day.weekday !== undefined && <span className="eyebrow block">{WEEKDAY_LONG[day.weekday]}</span>}
            <span className="block truncate font-semibold">{day.name}{day.provisional ? ' · provisional' : ''}</span>
            <span className="block truncate text-xs text-muted">{day.exercises.length ? `${day.exercises.length} ${day.exercises.length === 1 ? 'ejercicio' : 'ejercicios'} · ${day.exercises.map((e) => e.name).join(' · ')}` : 'Sin ejercicios'}</span>
          </span>
          <ChevronDown size={15} className={`shrink-0 text-faint transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        <button className="rounded-full p-2 text-muted hover:text-accent" onClick={onEdit} aria-label={`Editar ${day.name}`}><Pencil size={15} /></button>
      </div>
      {open && (
        <ul className="divide-y divide-line border-t border-line">
          {day.exercises.map((e) => (
            <li key={e.id}>
              <button className="flex w-full items-center gap-3 px-3 py-2 text-left" onClick={() => navigate({ page: 'gym', tab: 'ejercicio', id: e.ref ?? `n:${e.name}` })}>
                <ExerciseImage refKey={e.ref} className="h-9 w-[54px] shrink-0 rounded-md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{e.name}</span>
                  <span className="block truncate text-[11px] text-muted">
                    {e.sets} × {e.reps}{sideLabel(e)} · {fmtRest(e)}{e.superset ? ` · superserie ${e.superset}${e.supersetOptional ? ' (opcional)' : ''}` : ''}
                  </span>
                </span>
                {e.hold && <ShieldAlert size={14} className="shrink-0 text-warn" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
