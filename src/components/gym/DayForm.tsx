import { ChevronDown, ChevronUp, Plus, Repeat2, Search, ShieldAlert, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EXERCISE_GROUPS, exerciseByKey, searchExercises, type ExerciseDef, type ExerciseGroup } from '../../data/exercises';
import { EXERCISE_INFO } from '../../data/exerciseInfo';
import { WEEKDAY_LONG } from '../../lib/gym';
import { uid } from '../../lib/id';
import { parseRoutine } from '../../lib/routineParse';
import type { RoutineDay, RoutineExercise } from '../../types';
import { ExerciseImage } from './ExerciseImage';
import { NumberField } from './NumberField';

/* ---------- Editor de un día ---------- */

export function DayForm({ initial, suggestedName, excluded = [], onSave, onDelete }: { initial?: RoutineDay; suggestedName: string; excluded?: string[]; onSave: (d: RoutineDay) => void; onDelete?: () => void }) {
  const [name, setName] = useState(initial?.name ?? suggestedName);
  const [weekday, setWeekday] = useState<number | undefined>(initial?.weekday);
  const [exs, setExs] = useState<RoutineExercise[]>(initial?.exercises ?? []);
  const [picking, setPicking] = useState<'add' | string | null>(exs.length === 0 ? 'add' : null);
  const [more, setMore] = useState<string | null>(null);

  const patch = (id: string, p: Partial<RoutineExercise>) => setExs(exs.map((e) => (e.id === id ? { ...e, ...p } : e)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= exs.length) return;
    const next = exs.slice();
    [next[i], next[j]] = [next[j], next[i]];
    setExs(next);
  };
  const pick = (def?: ExerciseDef, custom?: string) => {
    const info = def ? EXERCISE_INFO[def.key] : undefined;
    if (picking && picking !== 'add') {
      // Sustituir en el plan: cambia el ejercicio y conserva series, repeticiones y descanso.
      patch(picking, { ref: def?.key, name: def?.name ?? custom ?? 'Ejercicio', kind: info?.kind });
    } else {
      const time = info?.kind === 'time';
      const compound = info?.compound;
      // Cardio por tiempo: un bloque de 20 min; isométricos: 3 × 30 s.
      const cardio = time && def?.group === 'Cardio';
      setExs([...exs, { id: uid(), ref: def?.key, name: def?.name ?? custom ?? 'Ejercicio', sets: cardio ? 1 : 3, reps: cardio ? '20 min' : time ? '30 s' : compound ? '8-12' : '12-15', rest: compound ? 120 : 60, restMax: compound ? 180 : 90, kind: info?.kind }]);
    }
    setPicking(null);
  };

  if (picking) return <ExercisePicker excluded={excluded} onPick={pick} onCancel={exs.length ? () => setPicking(null) : undefined} />;

  return (
    <form
      className="space-y-4 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ ...(initial ?? {}), id: initial?.id ?? uid(), name: name.trim() || suggestedName, weekday, exercises: exs });
      }}
    >
      <div>
        <label className="label">Nombre del día</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Empuje A" />
      </div>
      <div>
        <label className="label">Día de la semana</label>
        <div className="flex flex-wrap gap-1.5">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <button key={d} type="button" onClick={() => setWeekday(weekday === d ? undefined : d)} className={`chip px-3 py-1.5 ${weekday === d ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`} aria-pressed={weekday === d}>
              {WEEKDAY_LONG[d].slice(0, 3)}
            </button>
          ))}
        </div>
      </div>
      <ul className="space-y-2">
        {exs.map((ex, i) => {
          const open = more === ex.id;
          return (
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
              {(ex.superset || ex.hold || ex.unilateral) && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {ex.superset && <span className="chip bg-accent-soft px-2 py-0.5 text-[10px] text-accent">Superserie {ex.superset}{ex.supersetOptional ? ' (opcional)' : ''}</span>}
                  {ex.unilateral && <span className="chip bg-surface-2 px-2 py-0.5 text-[10px] text-muted">Por {ex.unilateral}</span>}
                  {ex.hold && <span className="chip bg-warn-soft px-2 py-0.5 text-[10px] text-warn"><ShieldAlert size={10} /> En evaluación</span>}
                </div>
              )}
              <div className="mt-2 grid grid-cols-4 gap-2">
                <Field label="Series">
                  <input className="input px-2 py-1.5 text-center" inputMode="numeric" value={ex.sets} onChange={(e) => patch(ex.id, { sets: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })} />
                </Field>
                <Field label={ex.kind === 'time' ? 'Tiempo' : 'Reps'}>
                  <input className="input px-2 py-1.5 text-center" value={ex.reps} onChange={(e) => patch(ex.id, { reps: e.target.value })} />
                </Field>
                <Field label="Kg">
                  <NumberField decimal max={999} className="input px-2 py-1.5 text-center" value={ex.weight} placeholder="—" onChange={(v) => patch(ex.id, { weight: v })} />
                </Field>
                <Field label="Desc. s">
                  <input className="input px-2 py-1.5 text-center" inputMode="numeric" value={ex.rest ?? ''} placeholder="90" onChange={(e) => patch(ex.id, { rest: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value) || 0) })} />
                </Field>
              </div>
              <button type="button" className="mt-2 flex w-full items-center justify-center gap-1 text-xs text-muted" onClick={() => setMore(open ? null : ex.id)} aria-expanded={open}>
                {open ? 'Menos opciones' : 'Más opciones'} <ChevronDown size={12} className={open ? 'rotate-180' : ''} />
              </button>
              {open && (
                <div className="mt-2 space-y-3 border-t border-line pt-3">
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Descanso máx. (s)">
                      <input className="input px-2 py-1.5 text-center" inputMode="numeric" value={ex.restMax ?? ''} placeholder="—" onChange={(e) => patch(ex.id, { restMax: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value) || 0) })} />
                    </Field>
                    <Field label="Superserie (letra)">
                      <input className="input px-2 py-1.5 text-center uppercase" maxLength={2} value={ex.superset ?? ''} placeholder="—" onChange={(e) => patch(ex.id, { superset: e.target.value.trim().toUpperCase() || undefined })} />
                    </Field>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {([undefined, 'brazo', 'pierna', 'lado'] as const).map((u) => (
                      <button key={u ?? 'no'} type="button" onClick={() => patch(ex.id, { unilateral: u })} className={`chip px-3 py-1 ${ex.unilateral === u ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`}>
                        {u ? `Por ${u}` : 'Bilateral'}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['reps', 'time'] as const).map((k) => (
                      <button key={k} type="button" onClick={() => patch(ex.id, { kind: k })} className={`chip px-3 py-1 ${(ex.kind ?? 'reps') === k ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`}>
                        {k === 'reps' ? 'Por repeticiones' : 'Por tiempo'}
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="h-5 w-5" checked={!!ex.hold} onChange={(e) => patch(ex.id, { hold: e.target.checked ? 'En evaluación: reproduce dolor o molestia.' : undefined })} />
                    En evaluación (no cuenta para el cumplimiento)
                  </label>
                  <Field label="Notas">
                    <input className="input px-2 py-1.5 text-left" value={ex.notes ?? ''} placeholder="Variante, agarre, recordatorio…" onChange={(e) => patch(ex.id, { notes: e.target.value || undefined })} />
                  </Field>
                  <button type="button" className="btn-ghost w-full py-2 text-xs" onClick={() => setPicking(ex.id)}><Repeat2 size={13} /> Sustituir por otro ejercicio</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <button type="button" className="btn-ghost w-full" onClick={() => setPicking('add')}>
        <Plus size={14} /> Agregar ejercicio
      </button>
      <div className="flex gap-2 pt-2">
        {onDelete && (
          <button type="button" className="btn-danger" onClick={onDelete} aria-label="Borrar día">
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

/* ---------- Elegir un ejercicio ---------- */

export function ExercisePicker({ onPick, onCancel, preferred = [], excluded = [] }: { onPick: (def?: ExerciseDef, custom?: string) => void; onCancel?: () => void; preferred?: string[]; excluded?: string[] }) {
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<ExerciseGroup | null>(null);
  const list = useMemo(() => searchExercises(q).filter((e) => (!group || e.group === group) && !excluded.includes(e.key)), [q, group, excluded]);
  const pref = preferred.map((k) => exerciseByKey(k)).filter((d): d is ExerciseDef => !!d);
  return (
    <div className="text-left">
      {pref.length > 0 && !q && (
        <div className="mb-4">
          <p className="eyebrow mb-2">Variantes del plan</p>
          <ul className="grid grid-cols-2 gap-2">
            {pref.map((e) => <Tile key={e.key} e={e} onPick={onPick} />)}
          </ul>
        </div>
      )}
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
        <input className="input pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar: sentadilla, jalón, remo…" autoFocus={!pref.length} />
      </div>
      <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {EXERCISE_GROUPS.map((g) => (
          <button key={g} onClick={() => setGroup(group === g ? null : g)} className={`chip shrink-0 px-3 py-1 ${group === g ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`} aria-pressed={group === g}>
            {g}
          </button>
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {list.map((e) => <Tile key={e.key} e={e} onPick={onPick} />)}
      </ul>
      {excluded.length > 0 && <p className="mt-3 text-xs text-muted">No se muestran los ejercicios excluidos de este bloque (aislamiento del deltoides anterior).</p>}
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

function Tile({ e, onPick }: { e: ExerciseDef; onPick: (def?: ExerciseDef) => void }) {
  return (
    <li>
      <button className="w-full overflow-hidden rounded-xl border border-line text-left transition hover:border-accent" onClick={() => onPick(e)}>
        <ExerciseImage refKey={e.key} className="aspect-[3/2] w-full" />
        <span className="block px-2 py-1.5">
          <span className="block truncate text-[13px] font-semibold">{e.name}</span>
          <span className="block text-[11px] text-muted">{e.group}</span>
        </span>
      </button>
    </li>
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

export function PasteForm({ onSave }: { onSave: (days: RoutineDay[]) => void }) {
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
