import { ArrowLeft, ChevronRight, Dumbbell, Flame, NotebookPen, Pencil, Plus, Repeat, SquareCheck, Target } from 'lucide-react';
import { stepsMet } from '../lib/trainingImport';
import { useState } from 'react';
import { AreaForm, GoalForm, HabitForm, TaskForm } from '../components/forms';
import { AreaIcon, Checkbox, Empty, ProgressBar, Sheet } from '../components/ui';
import { daysUntil, formatShort, lastNDays, todayISO, WEEKDAY_SHORT, dayOfWeek, weekDates } from '../lib/dates';
import { describeFrequency, isDueOn, streak } from '../lib/habits';
import { areaLoop } from '../lib/art';
import { navigate } from '../lib/router';
import { useConfirm } from '../components/Confirm';
import { useStore } from '../store';
import type { Goal, Habit, Task } from '../types';

type Tab = 'goals' | 'habits' | 'tasks' | 'journal';
type SheetState = { kind: 'area' } | { kind: 'goal'; item?: Goal } | { kind: 'habit'; item?: Habit } | { kind: 'task'; item?: Task } | null;

export function AreaDetail({ id }: { id: string }) {
  const { state, dispatch, areas, areaById, latestCheckIn } = useStore();
  const { ask } = useConfirm();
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
      <div className="card mt-3 p-4">
        <div className="flex flex-col items-center gap-2">
          <AreaIcon icon={area.icon} image={area.image} color={area.color} size={area.image ? '2xl' : 'xl'} float loop={areaLoop(area.image)} />
          <div>
            <h1 className="text-2xl">{area.name}</h1>
            {area.description && <p className="text-sm text-muted">{area.description}</p>}
          </div>
          <div className="flex items-baseline gap-1">
            <span className="display text-3xl text-accent">{score ?? '–'}</span>
            <span className="eyebrow">/ 10</span>
          </div>
        </div>
      </div>

      {state.settings.modules.gym && state.gym.days.length > 0 && (area.tag === 'salud' || state.habits.some((h) => h.areaId === area.id && h.id === state.gym.habitId)) && <TrainingCard />}

      <div className="seg mt-4 grid-cols-4">
        {TABS.map(([t, l, n]) => (
          <button key={t} onClick={() => setTab(t)} className={`seg-item text-xs ${tab === t ? 'seg-item-active' : ''}`}>
            {l} {n > 0 && <span className="opacity-60">({n})</span>}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {tab === 'goals' && (
          <>
            <AddBtn label="Nueva meta" onClick={() => setSheet({ kind: 'goal' })} />
            {goals.length === 0 ? <Empty icon={Target} title="Sin metas todavía" hint="¿Qué querés lograr en esta área?" /> : (
              <ul className="space-y-2">
                {goals.map((g) => {
                  const total = g.milestones.length;
                  const done = g.milestones.filter((m) => m.done).length;
                  const pct = g.status === 'done' ? 100 : total ? (done / total) * 100 : 0;
                  return (
                    <li key={g.id} className={`card p-4 ${g.status !== 'active' ? 'opacity-60' : ''}`}>
                      <button className="w-full" onClick={() => setSheet({ kind: 'goal', item: g })}>
                        <div className="flex items-start justify-between gap-2">
                          <p className={`font-semibold ${g.status === 'done' ? 'line-through decoration-faint' : ''}`}>{g.title}</p>
                          {g.targetDate && (
                            <span className="shrink-0 text-xs text-muted">
                              {daysUntil(g.targetDate) < 0 ? 'Vencida' : `${daysUntil(g.targetDate)} días`}
                            </span>
                          )}
                        </div>
                        {g.why && <p className="mt-1 text-sm text-muted">{g.why}</p>}
                      </button>
                      {total > 0 && (
                        <div className="mt-3 space-y-1.5">
                          <ProgressBar value={pct} />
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
            {habits.length === 0 ? <Empty icon={Repeat} title="Sin hábitos" hint="Los hábitos son las acciones chicas que mueven el área." /> : (
              <ul className="space-y-2">
                {habits.map((h) => {
                  const s = streak(h, today);
                  return (
                    <li key={h.id} className="card p-3">
                      <div className="flex items-center gap-3">
                        <Checkbox checked={!!h.log[today]} onChange={() => dispatch({ type: 'HABIT_TOGGLE', id: h.id, date: today })} label={h.title} />
                        <button className="flex-1" onClick={() => setSheet({ kind: 'habit', item: h })}>
                          <p className="font-medium">{h.title}</p>
                          <p className="text-xs text-muted">{describeFrequency(h.frequency)}</p>
                        </button>
                        {s > 0 && <span className="flex items-center gap-1 text-xs font-bold text-warn"><Flame size={14} /> {s}</span>}
                      </div>
                      <div className="mt-3 flex justify-between">
                        {last7.map((d) => {
                          const done = !!h.log[d];
                          const due = isDueOn(h, d);
                          return (
                            <button
                              key={d}
                              onClick={() => dispatch({ type: 'HABIT_TOGGLE', id: h.id, date: d })}
                              className={`flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold ${done ? 'text-white' : due ? 'bg-surface-2' : 'bg-transparent text-faint'}`}
                              style={done ? { backgroundColor: 'var(--c-accent)' } : undefined}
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
            {tasks.length === 0 ? <Empty icon={SquareCheck} title="Sin tareas" hint="Cosas concretas con fecha, ligadas a esta área." /> : (
              <ul className="space-y-2">
                {tasks.map((t) => (
                  <li key={t.id} className={`card flex items-center gap-3 p-3 ${t.done ? 'opacity-50' : ''}`}>
                    <Checkbox checked={t.done} onChange={() => dispatch({ type: 'TASK_TOGGLE', id: t.id })} label={t.title} />
                    <button className="flex-1" onClick={() => setSheet({ kind: 'task', item: t })}>
                      <p className={`font-medium ${t.done ? 'line-through' : ''}`}>{t.title}</p>
                      <p className="text-xs text-muted">
                        {t.dueDate ? formatShort(t.dueDate) : 'Sin fecha'}
                        {t.goalId && ` · ${state.goals.find((g) => g.id === t.goalId)?.title ?? ''}`}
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
          onDelete={async () => {
            if (await ask(`¿Eliminar "${area.name}" con sus metas y hábitos? Esta acción no se puede deshacer.`, { ok: 'Eliminar', danger: true })) {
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
            activeCount={state.habits.filter((h) => !h.archived).length}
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
    <button className="btn mb-3 w-full border border-dashed border-line text-muted hover:bg-surface-2" onClick={onClick}>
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
      {entries.length === 0 ? <Empty icon={NotebookPen} title="Sin notas" hint="Reflexiones, aprendizajes, ideas." /> : (
        <ul className="space-y-2">
          {entries.map((j) => (
            <li key={j.id} className="card p-3">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>{formatShort(j.date)}</span>
                <button className="text-danger" onClick={() => dispatch({ type: 'JOURNAL_DELETE', id: j.id })}>borrar</button>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm">{j.text}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}


/** En Salud: cómo viene el entrenamiento de la semana, con acceso a la Rutina. */
function TrainingCard() {
  const { state } = useStore();
  const week = weekDates(todayISO(), state.settings.weekStartsOn);
  const today = todayISO();
  const planned = week.filter((d) => state.gym.days.some((x) => x.weekday === dayOfWeek(d) && x.kind !== 'recovery'));
  const done = planned.filter((d) => state.gym.workouts.some((w) => w.finishedAt && w.date === d)).length;
  const steps = week.filter((d) => d <= today && stepsMet(state.gym.steps?.[d], state.gym.stepsGoal)).length;
  return (
    <button className="card mt-3 flex w-full items-center gap-3 p-3 text-left" onClick={() => navigate({ page: 'gym' })}>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><Dumbbell size={18} /></span>
      <span className="min-w-0 flex-1">
        <span className="eyebrow block">Entrenamiento de la semana</span>
        <span className="block text-sm">
          <span className="font-semibold">{done}</span> de {planned.length} sesiones{state.gym.stepsGoal ? ` · ${steps} ${steps === 1 ? 'día' : 'días'} con la meta de pasos` : ''}
        </span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-faint" />
    </button>
  );
}
