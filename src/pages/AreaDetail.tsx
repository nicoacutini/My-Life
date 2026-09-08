import { ArrowLeft, Flame, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { AreaForm, GoalForm, HabitForm, TaskForm } from '../components/forms';
import { Checkbox, Empty, ProgressBar, Sheet } from '../components/ui';
import { daysUntil, formatShort, lastNDays, todayISO, WEEKDAY_SHORT, dayOfWeek } from '../lib/dates';
import { describeFrequency, isDueOn, streak } from '../lib/habits';
import { navigate } from '../lib/router';
import { useStore } from '../store';
import type { Goal, Habit, Task } from '../types';

type Tab = 'goals' | 'habits' | 'tasks' | 'journal';
type SheetState = { kind: 'area' } | { kind: 'goal'; item?: Goal } | { kind: 'habit'; item?: Habit } | { kind: 'task'; item?: Task } | null;

export function AreaDetail({ id }: { id: string }) {
  const { state, dispatch, areas, areaById, latestCheckIn } = useStore();
  const area = areaById(id);
  const [tab, setTab] = useState<Tab>('goals');
  const [sheet, setSheet] = useState<SheetState>(null);
  const today = todayISO();
  const last7 = lastNDays(7);

  if (!area) {
    return (
      <div>
        <button className="btn-ghost" onClick={() => navigate({ page: 'areas' })}><ArrowLeft size={16} /> Volver</button>
        <p className="mt-6">Esta área ya no existe.</p>
      </div>
    );
  }

  const goals = state.goals.filter((g) => g.areaId === id).sort((a, b) => (a.status === 'active' ? -1 : 1) - (b.status === 'active' ? -1 : 1));
  const habits = state.habits.filter((h) => h.areaId === id && !h.archived);
  const tasks = state.tasks.filter((t) => t.areaId === id).sort((a, b) => Number(a.done) - Number(b.done) || (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'));
  const journal = state.journal.filter((j) => j.areaId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const score = latestCheckIn?.scores[id];

  const TABS: Array<[Tab, string, number]> = [
    ['goals', 'Metas', goals.filter((g) => g.status === 'active').length],
    ['habits', 'Hábitos', habits.length],
    ['tasks', 'Tareas', tasks.filter((t) => !t.done).length],
    ['journal', 'Diario', journal.length],
  ];

  return (
    <div>
      <div className="flex items-center justify-between">
        <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => navigate({ page: 'areas' })}><ArrowLeft size={14} /> Áreas</button>
        <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setSheet({ kind: 'area' })}><Pencil size={14} /> Editar área</button>
      </div>
      <div className="card mt-3 p-4" style={{ borderTop: `4px solid ${area.color}` }}>
        <div className="flex items-center gap-3">
          <span className="text-4xl">{area.icon}</span>
          <div className="flex-1">
            <h1 className="text-2xl font-black">{area.name}</h1>
            {area.description && <p className="text-sm text-slate-500 dark:text-slate-400">{area.description}</p>}
          </div>
          <div className="text-right">
            <div className="text-2xl font-black" style={{ color: area.color }}>{score ?? '–'}</div>
            <div className="text-[10px] uppercase text-slate-400">/ 10</div>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
        {TABS.map(([t, l, n]) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-lg py-2 text-xs font-semibold ${tab === t ? 'bg-white shadow dark:bg-slate-800' : 'text-slate-500'}`}>
            {l} {n > 0 && <span className="opacity-60">({n})</span>}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {tab === 'goals' && (
          <>
            <AddBtn label="Nueva meta" onClick={() => setSheet({ kind: 'goal' })} />
            {goals.length === 0 ? <Empty icon="🎯" title="Sin metas todavía" hint="¿Qué querés lograr en esta área?" /> : (
              <ul className="space-y-2">
                {goals.map((g) => {
                  const total = g.milestones.length;
                  const done = g.milestones.filter((m) => m.done).length;
                  const pct = g.status === 'done' ? 100 : total ? (done / total) * 100 : 0;
                  return (
                    <li key={g.id} className={`card p-4 ${g.status !== 'active' ? 'opacity-60' : ''}`}>
                      <button className="w-full text-left" onClick={() => setSheet({ kind: 'goal', item: g })}>
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold">{g.status === 'done' && '✅ '}{g.title}</p>
                          {g.targetDate && (
                            <span className="shrink-0 text-xs text-slate-500">
                              {daysUntil(g.targetDate) < 0 ? 'Vencida' : `${daysUntil(g.targetDate)} días`}
                            </span>
                          )}
                        </div>
                        {g.why && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{g.why}</p>}
                      </button>
                      {total > 0 && (
                        <div className="mt-3 space-y-1.5">
                          <ProgressBar value={pct} color={area.color} />
                          {g.milestones.map((m) => (
                            <label key={m.id} className="flex items-center gap-2 text-sm">
                              <input type="checkbox" checked={m.done} onChange={() => dispatch({ type: 'MILESTONE_TOGGLE', goalId: g.id, milestoneId: m.id })} className="h-4 w-4" />
                              <span className={m.done ? 'line-through opacity-60' : ''}>{m.title}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}

        {tab === 'habits' && (
          <>
            <AddBtn label="Nuevo hábito" onClick={() => setSheet({ kind: 'habit' })} />
            {habits.length === 0 ? <Empty icon="🔁" title="Sin hábitos" hint="Los hábitos son las acciones chicas que mueven el área." /> : (
              <ul className="space-y-2">
                {habits.map((h) => {
                  const s = streak(h, today);
                  return (
                    <li key={h.id} className="card p-3">
                      <div className="flex items-center gap-3">
                        <Checkbox checked={!!h.log[today]} onChange={() => dispatch({ type: 'HABIT_TOGGLE', id: h.id, date: today })} color={area.color} label={h.title} />
                        <button className="flex-1 text-left" onClick={() => setSheet({ kind: 'habit', item: h })}>
                          <p className="font-medium">{h.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{describeFrequency(h.frequency)}</p>
                        </button>
                        {s > 0 && <span className="flex items-center gap-1 text-xs font-bold text-orange-500"><Flame size={14} /> {s}</span>}
                      </div>
                      <div className="mt-3 flex justify-between">
                        {last7.map((d) => {
                          const done = !!h.log[d];
                          const due = isDueOn(h, d);
                          return (
                            <button
                              key={d}
                              onClick={() => dispatch({ type: 'HABIT_TOGGLE', id: h.id, date: d })}
                              className={`flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold ${done ? 'text-white' : due ? 'bg-slate-100 dark:bg-slate-800' : 'bg-transparent text-slate-300 dark:text-slate-700'}`}
                              style={done ? { backgroundColor: area.color } : undefined}
                              aria-label={`${h.title} ${d}`}
                            >
                              {WEEKDAY_SHORT[dayOfWeek(d)]}
                            </button>
                          );
                        })}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}

        {tab === 'tasks' && (
          <>
            <AddBtn label="Nueva tarea" onClick={() => setSheet({ kind: 'task' })} />
            {tasks.length === 0 ? <Empty icon="📝" title="Sin tareas" hint="Cosas concretas con fecha, ligadas a esta área." /> : (
              <ul className="space-y-2">
                {tasks.map((t) => (
                  <li key={t.id} className={`card flex items-center gap-3 p-3 ${t.done ? 'opacity-50' : ''}`}>
                    <Checkbox checked={t.done} onChange={() => dispatch({ type: 'TASK_TOGGLE', id: t.id })} color={area.color} label={t.title} />
                    <button className="flex-1 text-left" onClick={() => setSheet({ kind: 'task', item: t })}>
                      <p className={`font-medium ${t.done ? 'line-through' : ''}`}>{t.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t.dueDate ? formatShort(t.dueDate) : 'Sin fecha'}
                        {t.goalId && ` · 🎯 ${state.goals.find((g) => g.id === t.goalId)?.title ?? ''}`}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {tab === 'journal' && <AreaJournal areaId={id} />}
      </div>

      <Sheet open={sheet?.kind === 'area'} onClose={() => setSheet(null)} title="Editar área">
        <AreaForm
          initial={area}
          nextOrder={state.areas.length}
          onSave={(a) => { dispatch({ type: 'AREA_UPSERT', area: a }); setSheet(null); }}
          onDelete={() => {
            if (confirm(`¿Eliminar "${area.name}" con sus metas y hábitos? Esta acción no se puede deshacer.`)) {
              dispatch({ type: 'AREA_DELETE', id });
              navigate({ page: 'areas' });
            }
          }}
        />
      </Sheet>
      <Sheet open={sheet?.kind === 'goal'} onClose={() => setSheet(null)} title={sheet?.kind === 'goal' && sheet.item ? 'Editar meta' : 'Nueva meta'}>
        {sheet?.kind === 'goal' && (
          <GoalForm
            initial={sheet.item}
            areaId={id}
            areas={areas}
            onSave={(g) => { dispatch({ type: 'GOAL_UPSERT', goal: g }); setSheet(null); }}
            onDelete={sheet.item ? () => { dispatch({ type: 'GOAL_DELETE', id: sheet.item!.id }); setSheet(null); } : undefined}
          />
        )}
      </Sheet>
      <Sheet open={sheet?.kind === 'habit'} onClose={() => setSheet(null)} title={sheet?.kind === 'habit' && sheet.item ? 'Editar hábito' : 'Nuevo hábito'}>
        {sheet?.kind === 'habit' && (
          <HabitForm
            initial={sheet.item}
            areaId={id}
            areas={areas}
            onSave={(h) => { dispatch({ type: 'HABIT_UPSERT', habit: h }); setSheet(null); }}
            onDelete={sheet.item ? () => { dispatch({ type: 'HABIT_DELETE', id: sheet.item!.id }); setSheet(null); } : undefined}
          />
        )}
      </Sheet>
      <Sheet open={sheet?.kind === 'task'} onClose={() => setSheet(null)} title={sheet?.kind === 'task' && sheet.item ? 'Editar tarea' : 'Nueva tarea'}>
        {sheet?.kind === 'task' && (
          <TaskForm
            initial={sheet.item}
            areaId={id}
            areas={areas}
            goals={state.goals}
            onSave={(t) => { dispatch({ type: 'TASK_UPSERT', task: t }); setSheet(null); }}
            onDelete={sheet.item ? () => { dispatch({ type: 'TASK_DELETE', id: sheet.item!.id }); setSheet(null); } : undefined}
          />
        )}
      </Sheet>
    </div>
  );
}

function AddBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="btn-ghost mb-3 w-full border border-dashed border-slate-300 bg-transparent dark:border-slate-700" onClick={onClick}>
      <Plus size={16} /> {label}
    </button>
  );
}

function AreaJournal({ areaId }: { areaId: string }) {
  const { state, dispatch } = useStore();
  const [text, setText] = useState('');
  const entries = state.journal.filter((j) => j.areaId === areaId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="space-y-3">
      <div className="card space-y-2 p-3">
        <textarea className="input" rows={2} placeholder="Nota sobre esta área…" value={text} onChange={(e) => setText(e.target.value)} />
        <button
          className="btn-primary w-full"
          disabled={!text.trim()}
          onClick={() => {
            dispatch({ type: 'JOURNAL_ADD', entry: { id: crypto.randomUUID(), date: todayISO(), kind: 'note', areaId, text: text.trim(), createdAt: new Date().toISOString() } });
            setText('');
          }}
        >
          Guardar nota
        </button>
      </div>
      {entries.length === 0 ? <Empty icon="📓" title="Sin notas" hint="Reflexiones, aprendizajes, ideas." /> : (
        <ul className="space-y-2">
          {entries.map((j) => (
            <li key={j.id} className="card p-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{formatShort(j.date)}</span>
                <button className="text-rose-500" onClick={() => dispatch({ type: 'JOURNAL_DELETE', id: j.id })}>borrar</button>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm">{j.text}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
