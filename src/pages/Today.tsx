import { CalendarDays, Flame, Plus, Target } from 'lucide-react';
import { useMemo, useState } from 'react';
import { QuoteCard } from '../components/QuoteCard';
import { WellbeingRow } from '../components/WellbeingRow';
import { TaskForm } from '../components/forms';
import { Checkbox, Empty, SectionTitle, Sheet } from '../components/ui';
import { eventsOn, minutesUntil } from '../lib/calendar';
import { daysUntil, formatLong, formatShort, todayISO, weekDates } from '../lib/dates';
import { isDueOn, streak, weekProgress } from '../lib/habits';
import { uid } from '../lib/id';
import { navigate } from '../lib/router';
import { useStore } from '../store';
import type { Task } from '../types';

export function Today() {
  const { state, dispatch, areas, areaById, modules } = useStore();
  const today = todayISO();
  const week = weekDates(today, state.settings.weekStartsOn);
  const [taskSheet, setTaskSheet] = useState<Task | 'new' | null>(null);
  const [note, setNote] = useState('');
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5 | undefined>();

  const habitsToday = useMemo(() => {
    const enabledIds = new Set(areas.map((a) => a.id));
    return state.habits
      .filter((h) => !h.archived && enabledIds.has(h.areaId))
      .filter((h) => {
        if (h.frequency.type === 'perWeek') {
          const { done, target } = weekProgress(h, week);
          return done < target || h.log[today];
        }
        return isDueOn(h, today);
      });
  }, [state.habits, areas, today, week]);

  const doneToday = habitsToday.filter((h) => h.log[today]).length;
  const pendingTasks = state.tasks
    .filter((t) => !t.done)
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || prio(b.priority) - prio(a.priority));
  const dueTasks = pendingTasks.filter((t) => t.dueDate && t.dueDate <= today);
  const otherTasks = pendingTasks.filter((t) => !(t.dueDate && t.dueDate <= today)).slice(0, 5);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Buen día' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  const journalToday = state.journal.filter((j) => j.date === today && j.kind === 'note');
  const todayEvents = modules.calendar ? eventsOn(state.events, today) : [];
  const now = new Date();
  const focusMin = state.focusSessions.filter((s) => s.date === today).reduce((a, s) => a + s.minutes, 0);

  return (
    <div>
      <p className="text-sm capitalize text-slate-500 dark:text-slate-400">{formatLong(today)}</p>
      <h1 className="text-2xl font-black">
        {greeting}{state.settings.name ? `, ${state.settings.name}` : ''} 👋
      </h1>
      {modules.quotes && <QuoteCard date={today} />}

      <div className="card mt-4 flex items-center gap-4 p-4">
        <div className="relative h-16 w-16 shrink-0">
          <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
            <circle cx="18" cy="18" r="15.5" className="fill-none stroke-slate-200 dark:stroke-slate-800" strokeWidth="4" />
            <circle cx="18" cy="18" r="15.5" className="fill-none stroke-indigo-500" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${habitsToday.length ? (doneToday / habitsToday.length) * 97.4 : 0} 100`} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-sm font-bold">{doneToday}/{habitsToday.length}</span>
        </div>
        <div className="flex-1">
          <p className="font-bold">Hábitos de hoy</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {habitsToday.length === 0 ? 'Nada programado para hoy.' : doneToday === habitsToday.length ? '¡Todo hecho! 🎉' : `Te faltan ${habitsToday.length - doneToday}.`}
          </p>
        </div>
        {modules.focus && focusMin > 0 && (
          <div className="text-right">
            <div className="text-lg font-black text-indigo-600 dark:text-indigo-400">{focusMin}′</div>
            <div className="text-[10px] uppercase text-slate-400">enfoque</div>
          </div>
        )}
      </div>

      {modules.wellbeing && <WellbeingRow date={today} />}

      {modules.calendar && (
        <>
          <SectionTitle
            action={
              <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => navigate({ page: 'agenda' })}>
                <CalendarDays size={14} /> Agenda
              </button>
            }
          >
            Hoy en tu agenda
          </SectionTitle>
          {todayEvents.length === 0 ? (
            <p className="card px-4 py-3 text-sm text-slate-500 dark:text-slate-400">Sin eventos hoy. Un buen día para avanzar en lo tuyo.</p>
          ) : (
            <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
              {todayEvents.map((ev) => {
                const area = areaById(ev.areaId);
                const mins = minutesUntil(ev, now);
                const soon = mins !== null && mins > 0 && mins <= 60;
                const past = mins !== null && mins < -60;
                return (
                  <li key={ev.id}>
                    <button className={`flex w-full items-center gap-3 px-4 py-2.5 text-left ${past ? 'opacity-50' : ''}`} onClick={() => navigate({ page: 'agenda', date: today })}>
                      <span className="w-12 shrink-0 text-sm font-bold tabular-nums">{ev.allDay ? 'Día' : ev.start}</span>
                      <span className="h-6 w-1 shrink-0 rounded-full" style={{ backgroundColor: area?.color ?? '#6366f1' }} />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{ev.title}</span>
                      {soon && <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">en {mins} min</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <SectionTitle>Hábitos</SectionTitle>
      {habitsToday.length === 0 ? (
        <Empty icon="🌱" title="Sin hábitos para hoy" hint="Agregá hábitos desde cada área." />
      ) : (
        <ul className="space-y-2">
          {habitsToday.map((h) => {
            const area = areaById(h.areaId);
            const s = streak(h, today);
            const done = !!h.log[today];
            const wp = weekProgress(h, week);
            return (
              <li key={h.id} className={`card flex items-center gap-3 p-3 ${done ? 'opacity-70' : ''}`}>
                <Checkbox checked={done} onChange={() => dispatch({ type: 'HABIT_TOGGLE', id: h.id, date: today })} color={area?.color} label={h.title} />
                <button className="flex-1 text-left" onClick={() => area && navigate({ page: 'area', id: area.id })}>
                  <p className={`font-medium ${done ? 'line-through' : ''}`}>{h.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {area?.icon} {area?.name}
                    {h.frequency.type === 'perWeek' && ` · ${wp.done}/${wp.target} esta semana`}
                  </p>
                </button>
                {s > 0 && (
                  <span className="flex items-center gap-1 text-xs font-bold text-orange-500">
                    <Flame size={14} /> {s}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <SectionTitle
        action={
          <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setTaskSheet('new')}>
            <Plus size={14} /> Tarea
          </button>
        }
      >
        Tareas
      </SectionTitle>
      {dueTasks.length === 0 && otherTasks.length === 0 ? (
        <Empty icon="✅" title="Nada pendiente" hint="Agregá una tarea con el botón de arriba." />
      ) : (
        <ul className="space-y-2">
          {[...dueTasks, ...otherTasks].map((t) => {
            const area = areaById(t.areaId);
            const overdue = t.dueDate && daysUntil(t.dueDate) < 0;
            return (
              <li key={t.id} className="card flex items-center gap-3 p-3">
                <Checkbox checked={t.done} onChange={() => dispatch({ type: 'TASK_TOGGLE', id: t.id })} color={area?.color ?? '#64748b'} label={t.title} />
                <button className="min-w-0 flex-1 text-left" onClick={() => setTaskSheet(t)}>
                  <p className="truncate font-medium">{t.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {area ? `${area.icon} ${area.name}` : 'Sin área'}
                    {t.dueDate && <span className={overdue ? ' font-semibold text-rose-500' : ''}> · {overdue ? 'Vencida' : t.dueDate === today ? 'Hoy' : formatShort(t.dueDate)}</span>}
                  </p>
                </button>
                {t.priority === 'high' && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:bg-rose-950">ALTA</span>}
                {modules.focus && (
                  <button className="rounded-full p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950" onClick={() => navigate({ page: 'focus', taskId: t.id })} aria-label={`Enfocarme en ${t.title}`}>
                    <Target size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <SectionTitle>Diario rápido</SectionTitle>
      <div className="card space-y-3 p-4">
        <div className="flex justify-between">
          {(['😞', '😕', '😐', '🙂', '😄'] as const).map((e, i) => {
            const v = (i + 1) as 1 | 2 | 3 | 4 | 5;
            return (
              <button key={e} onClick={() => setMood(v)} className={`h-11 w-11 rounded-xl text-2xl transition ${mood === v ? 'bg-indigo-100 ring-2 ring-indigo-500 dark:bg-indigo-950' : 'bg-slate-100 dark:bg-slate-800'}`} aria-label={`Ánimo ${v}`}>
                {e}
              </button>
            );
          })}
        </div>
        <textarea className="input" rows={2} placeholder="¿Cómo estás hoy? ¿Qué pasó?" value={note} onChange={(e) => setNote(e.target.value)} />
        <button
          className="btn-primary w-full"
          disabled={!note.trim() && !mood}
          onClick={() => {
            dispatch({ type: 'JOURNAL_ADD', entry: { id: uid(), date: today, kind: 'note', mood, text: note.trim(), createdAt: new Date().toISOString() } });
            setNote('');
            setMood(undefined);
          }}
        >
          Guardar
        </button>
        {journalToday.length > 0 && (
          <ul className="space-y-1 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
            {journalToday.map((j) => (
              <li key={j.id} className="flex gap-2">
                <span>{j.mood ? ['😞', '😕', '😐', '🙂', '😄'][j.mood - 1] : '📝'}</span>
                <span className="flex-1 text-slate-600 dark:text-slate-300">{j.text || 'Sin texto'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Sheet open={taskSheet !== null} onClose={() => setTaskSheet(null)} title={taskSheet === 'new' ? 'Nueva tarea' : 'Editar tarea'}>
        <TaskForm
          initial={taskSheet && taskSheet !== 'new' ? taskSheet : undefined}
          areas={areas}
          goals={state.goals}
          onSave={(t) => { dispatch({ type: 'TASK_UPSERT', task: t }); setTaskSheet(null); }}
          onDelete={taskSheet && taskSheet !== 'new' ? () => { dispatch({ type: 'TASK_DELETE', id: taskSheet.id }); setTaskSheet(null); } : undefined}
        />
      </Sheet>
    </div>
  );
}

const prio = (p: Task['priority']) => ({ low: 0, med: 1, high: 2 })[p];
