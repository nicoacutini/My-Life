import { useState } from 'react';
import { AREA_COLORS, AREA_ICONS } from '../data/templates';
import { WEEKDAY_SHORT } from '../lib/dates';
import { uid } from '../lib/id';
import type { Area, Goal, Habit, HabitFrequency, Priority, Task } from '../types';

const now = () => new Date().toISOString();

export function AreaForm({ initial, nextOrder, onSave, onDelete }: { initial?: Area; nextOrder: number; onSave: (a: Area) => void; onDelete?: () => void }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [icon, setIcon] = useState(initial?.icon ?? AREA_ICONS[0]);
  const [color, setColor] = useState(initial?.color ?? AREA_COLORS[3]);
  const [description, setDescription] = useState(initial?.description ?? '');
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onSave({ id: initial?.id ?? uid(), name: name.trim(), icon, color, description: description.trim() || undefined, order: initial?.order ?? nextOrder, enabled: initial?.enabled ?? true });
      }}
    >
      <div>
        <label className="label">Nombre</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Salud, Finanzas, Música…" autoFocus />
      </div>
      <div>
        <label className="label">Ícono</label>
        <div className="flex flex-wrap gap-2">
          {AREA_ICONS.map((i) => (
            <button type="button" key={i} onClick={() => setIcon(i)} className={`h-10 w-10 rounded-xl text-xl ${icon === i ? 'bg-indigo-100 ring-2 ring-indigo-500 dark:bg-indigo-950' : 'bg-slate-100 dark:bg-slate-800'}`}>
              {i}
            </button>
          ))}
          <input className="input w-20 text-center text-xl" value={icon} onChange={(e) => setIcon(e.target.value.slice(0, 4))} aria-label="Emoji personalizado" />
        </div>
      </div>
      <div>
        <label className="label">Color</label>
        <div className="flex flex-wrap gap-2">
          {AREA_COLORS.map((c) => (
            <button type="button" key={c} onClick={() => setColor(c)} className={`h-9 w-9 rounded-full ${color === c ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900' : ''}`} style={{ backgroundColor: c }} aria-label={c} />
          ))}
        </div>
      </div>
      <div>
        <label className="label">Qué incluye (opcional)</label>
        <textarea className="input" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ej: cuerpo, energía, sueño y alimentación" />
      </div>
      <div className="flex gap-2">
        {onDelete && (
          <button type="button" className="btn-danger" onClick={onDelete}>
            Eliminar
          </button>
        )}
        <button type="submit" className="btn-primary flex-1">
          Guardar
        </button>
      </div>
    </form>
  );
}

export function HabitForm({ initial, areaId, areas, onSave, onDelete }: { initial?: Habit; areaId?: string; areas: Area[]; onSave: (h: Habit) => void; onDelete?: () => void }) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [area, setArea] = useState(initial?.areaId ?? areaId ?? areas[0]?.id ?? '');
  const [freqType, setFreqType] = useState<HabitFrequency['type']>(initial?.frequency.type ?? 'daily');
  const [days, setDays] = useState<number[]>(initial?.frequency.type === 'weekdays' ? initial.frequency.days : [1, 2, 3, 4, 5]);
  const [times, setTimes] = useState(initial?.frequency.type === 'perWeek' ? initial.frequency.times : 3);

  const frequency: HabitFrequency = freqType === 'daily' ? { type: 'daily' } : freqType === 'weekdays' ? { type: 'weekdays', days } : { type: 'perWeek', times };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim() || !area) return;
        if (freqType === 'weekdays' && days.length === 0) return;
        onSave({ id: initial?.id ?? uid(), areaId: area, title: title.trim(), frequency, log: initial?.log ?? {}, createdAt: initial?.createdAt ?? now() });
      }}
    >
      <div>
        <label className="label">Hábito</label>
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Caminar 30 minutos" autoFocus />
      </div>
      <div>
        <label className="label">Área</label>
        <select className="input" value={area} onChange={(e) => setArea(e.target.value)}>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.icon} {a.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Frecuencia</label>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ['daily', 'Diario'],
              ['weekdays', 'Días fijos'],
              ['perWeek', 'X por semana'],
            ] as const
          ).map(([t, l]) => (
            <button type="button" key={t} onClick={() => setFreqType(t)} className={freqType === t ? 'btn-primary' : 'btn-ghost'}>
              {l}
            </button>
          ))}
        </div>
        {freqType === 'weekdays' && (
          <div className="mt-3 flex justify-between">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <button
                type="button"
                key={d}
                onClick={() => setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]))}
                className={`h-10 w-10 rounded-full text-sm font-bold ${days.includes(d) ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
              >
                {WEEKDAY_SHORT[d]}
              </button>
            ))}
          </div>
        )}
        {freqType === 'perWeek' && (
          <div className="mt-3 flex items-center gap-3">
            <input type="range" min={1} max={7} value={times} onChange={(e) => setTimes(Number(e.target.value))} className="flex-1" />
            <span className="w-24 text-sm font-semibold">{times} veces/sem</span>
          </div>
        )}
      </div>
      <div className="flex gap-2">
        {onDelete && (
          <button type="button" className="btn-danger" onClick={onDelete}>
            Eliminar
          </button>
        )}
        <button type="submit" className="btn-primary flex-1">
          Guardar
        </button>
      </div>
    </form>
  );
}

export function GoalForm({ initial, areaId, areas, onSave, onDelete }: { initial?: Goal; areaId?: string; areas: Area[]; onSave: (g: Goal) => void; onDelete?: () => void }) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [area, setArea] = useState(initial?.areaId ?? areaId ?? areas[0]?.id ?? '');
  const [why, setWhy] = useState(initial?.why ?? '');
  const [targetDate, setTargetDate] = useState(initial?.targetDate ?? '');
  const [status, setStatus] = useState<Goal['status']>(initial?.status ?? 'active');
  const [milestones, setMilestones] = useState(initial?.milestones ?? []);
  const [newMs, setNewMs] = useState('');

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim() || !area) return;
        onSave({ id: initial?.id ?? uid(), areaId: area, title: title.trim(), why: why.trim() || undefined, targetDate: targetDate || undefined, status, milestones, createdAt: initial?.createdAt ?? now() });
      }}
    >
      <div>
        <label className="label">Meta</label>
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Correr 10K en noviembre" autoFocus />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Área</label>
          <select className="input" value={area} onChange={(e) => setArea(e.target.value)}>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.icon} {a.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Fecha objetivo</label>
          <input type="date" className="input" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label">Por qué importa</label>
        <textarea className="input" rows={2} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Tu motivación real" />
      </div>
      <div>
        <label className="label">Hitos</label>
        <ul className="space-y-1">
          {milestones.map((m) => (
            <li key={m.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={m.done} onChange={() => setMilestones((ms) => ms.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)))} />
              <span className={`flex-1 ${m.done ? 'line-through opacity-60' : ''}`}>{m.title}</span>
              <button type="button" className="text-xs text-rose-500" onClick={() => setMilestones((ms) => ms.filter((x) => x.id !== m.id))}>
                quitar
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex gap-2">
          <input className="input" value={newMs} onChange={(e) => setNewMs(e.target.value)} placeholder="Agregar hito" onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (newMs.trim()) { setMilestones((ms) => [...ms, { id: uid(), title: newMs.trim(), done: false }]); setNewMs(''); }
            }
          }} />
          <button type="button" className="btn-ghost" onClick={() => { if (newMs.trim()) { setMilestones((ms) => [...ms, { id: uid(), title: newMs.trim(), done: false }]); setNewMs(''); } }}>
            +
          </button>
        </div>
      </div>
      {initial && (
        <div>
          <label className="label">Estado</label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['active', 'Activa'],
                ['paused', 'Pausada'],
                ['done', 'Lograda'],
              ] as const
            ).map(([s, l]) => (
              <button type="button" key={s} onClick={() => setStatus(s)} className={status === s ? 'btn-primary' : 'btn-ghost'}>
                {l}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex gap-2">
        {onDelete && (
          <button type="button" className="btn-danger" onClick={onDelete}>
            Eliminar
          </button>
        )}
        <button type="submit" className="btn-primary flex-1">
          Guardar
        </button>
      </div>
    </form>
  );
}

export function TaskForm({ initial, areaId, goalId, areas, goals, onSave, onDelete }: { initial?: Task; areaId?: string; goalId?: string; areas: Area[]; goals: Goal[]; onSave: (t: Task) => void; onDelete?: () => void }) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [area, setArea] = useState(initial?.areaId ?? areaId ?? '');
  const [goal, setGoal] = useState(initial?.goalId ?? goalId ?? '');
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? '');
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? 'med');
  const areaGoals = goals.filter((g) => g.status === 'active' && (!area || g.areaId === area));

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        onSave({ id: initial?.id ?? uid(), title: title.trim(), areaId: area || undefined, goalId: goal || undefined, dueDate: dueDate || undefined, priority, done: initial?.done ?? false, createdAt: initial?.createdAt ?? now() });
      }}
    >
      <div>
        <label className="label">Tarea</label>
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Sacar turno con el médico" autoFocus />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Área</label>
          <select className="input" value={area} onChange={(e) => { setArea(e.target.value); setGoal(''); }}>
            <option value="">Sin área</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.icon} {a.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Vence</label>
          <input type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
      </div>
      {areaGoals.length > 0 && (
        <div>
          <label className="label">Meta relacionada</label>
          <select className="input" value={goal} onChange={(e) => setGoal(e.target.value)}>
            <option value="">Ninguna</option>
            {areaGoals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label className="label">Prioridad</label>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ['low', 'Baja'],
              ['med', 'Media'],
              ['high', 'Alta'],
            ] as const
          ).map(([p, l]) => (
            <button type="button" key={p} onClick={() => setPriority(p)} className={priority === p ? 'btn-primary' : 'btn-ghost'}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        {onDelete && (
          <button type="button" className="btn-danger" onClick={onDelete}>
            Eliminar
          </button>
        )}
        <button type="submit" className="btn-primary flex-1">
          Guardar
        </button>
      </div>
    </form>
  );
}
