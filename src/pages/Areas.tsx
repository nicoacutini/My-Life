import { ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { AreaForm } from '../components/forms';
import { Empty, ProgressBar, Sheet } from '../components/ui';
import { todayISO, weekDates } from '../lib/dates';
import { weekProgress } from '../lib/habits';
import { navigate } from '../lib/router';
import { useStore } from '../store';

export function Areas() {
  const { state, dispatch, areas, latestCheckIn } = useStore();
  const [open, setOpen] = useState(false);
  const week = weekDates(todayISO(), state.settings.weekStartsOn);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">Áreas de tu vida</h1>
        <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setOpen(true)}>
          <Plus size={14} /> Área
        </button>
      </div>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Tocá un área para ver sus metas, hábitos y tareas.</p>

      {areas.length === 0 ? (
        <div className="mt-6">
          <Empty icon="🧩" title="Todavía no hay áreas" hint="Creá la primera con el botón de arriba o elegí una plantilla en Ajustes." />
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {areas.map((a) => {
            const habits = state.habits.filter((h) => h.areaId === a.id && !h.archived);
            const goals = state.goals.filter((g) => g.areaId === a.id && g.status === 'active');
            const tasks = state.tasks.filter((t) => t.areaId === a.id && !t.done);
            const wp = habits.reduce((acc, h) => { const p = weekProgress(h, week); return { done: acc.done + p.done, target: acc.target + p.target }; }, { done: 0, target: 0 });
            const pct = wp.target ? (wp.done / wp.target) * 100 : 0;
            const score = latestCheckIn?.scores[a.id];
            return (
              <li key={a.id}>
                <button className="card flex w-full items-center gap-3 p-4 text-left" onClick={() => navigate({ page: 'area', id: a.id })}>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl" style={{ backgroundColor: `${a.color}22` }}>{a.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between">
                      <span className="truncate font-bold">{a.name}</span>
                      {score !== undefined && <span className="ml-2 text-sm font-bold" style={{ color: a.color }}>{score}/10</span>}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                      {goals.length} meta{goals.length !== 1 && 's'} · {habits.length} hábito{habits.length !== 1 && 's'} · {tasks.length} tarea{tasks.length !== 1 && 's'}
                    </span>
                    {habits.length > 0 && (
                      <span className="mt-2 block">
                        <ProgressBar value={pct} color={a.color} />
                      </span>
                    )}
                  </span>
                  <ChevronRight size={18} className="text-slate-400" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Nueva área">
        <AreaForm nextOrder={state.areas.length} onSave={(a) => { dispatch({ type: 'AREA_UPSERT', area: a }); setOpen(false); }} />
      </Sheet>
    </div>
  );
}
