import { CalendarDays, CheckCircle2, ChevronDown, Flame, Pencil, Plus, Sprout, Target, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { QuoteCard } from '../components/QuoteCard';
import { WellbeingRow } from '../components/WellbeingRow';
import { HeroStage } from '../components/HeroStage';
import { HeroRecap } from '../components/HeroRecap';
import { GymCard } from '../components/GymCard';
import { DayComplete } from '../components/DayComplete';
import { useConfirm } from '../components/Confirm';
import { TaskForm } from '../components/forms';
import { AreaIcon, Checkbox, Empty, SectionTitle, Sheet } from '../components/ui';
import { eventsOn, minutesUntil } from '../lib/calendar';
import { daysUntil, formatLong, formatShort, todayISO, weekDates } from '../lib/dates';
import { isDueOn, streak, weekProgress } from '../lib/habits';
import { uid } from '../lib/id';
import { navigate } from '../lib/router';
import { useStore } from '../store';
import type { JournalEntry, Task } from '../types';

export function Today() {
  const { state, dispatch, areas, areaById, modules } = useStore();
  const { notify } = useConfirm();
  const today = todayISO();
  const week = weekDates(today, state.settings.weekStartsOn);
  const [taskSheet, setTaskSheet] = useState<Task | 'new' | null>(null);
  const [note, setNote] = useState('');
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5 | undefined>();
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [collapsedAreas, setCollapsedAreas] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? '[]') as string[]);
    } catch {
      return new Set();
    }
  });
  const toggleCollapsed = (id: string) => {
    const next = new Set(collapsedAreas);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCollapsedAreas(next);
    try {
      localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...next]));
    } catch {
      /* noop */
    }
  };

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
  const gymPlanned = state.gym.days.some((d) => d.weekday === new Date().getDay() && d.kind !== 'recovery');
  const gymFirst = state.gym.workouts.some((w) => !w.finishedAt) || (gymPlanned && !state.gym.workouts.some((w) => w.finishedAt && w.date === today));
  // Festejo: solo cuando el último hábito se cumple ahora (no al abrir la app con todo hecho).
  const [party, setParty] = useState(false);
  const prevDone = useRef(doneToday);
  useEffect(() => {
    if (habitsToday.length > 0 && doneToday === habitsToday.length && prevDone.current < habitsToday.length) setParty(true);
    prevDone.current = doneToday;
  }, [doneToday, habitsToday.length]);
  // Agrupados por área, en el orden de las áreas; dentro de cada grupo, pendientes primero.
  const habitGroups = areas
    .map((area) => ({ area, habits: habitsToday.filter((h) => h.areaId === area.id).sort((a, b) => Number(!!a.log[today]) - Number(!!b.log[today])) }))
    .filter((g) => g.habits.length > 0);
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
  const overdue = dueTasks.filter((t) => t.dueDate && t.dueDate < today).length;
  const summary = buildSummary({ events: todayEvents.length, habitsLeft: habitsToday.length - doneToday, dueToday: dueTasks.length - overdue, overdue, allDone: habitsToday.length > 0 && doneToday === habitsToday.length });

  return (
    <div>
      <p className="on-scene text-sm text-muted first-letter:uppercase">{formatLong(today)}</p>
      <h1 className="text-3xl">
        {greeting}{state.settings.name ? `, ${state.settings.name}` : ''}.
      </h1>
      <p className="on-scene mt-1.5 text-sm text-muted">{summary}</p>
      {modules.hero && <HeroStage />}
      {modules.quotes && <QuoteCard date={today} />}
      {/* El entrenamiento del día va primero cuando hay algo para hacer hoy. */}
      {modules.gym && gymFirst && <GymCard />}
      {modules.hero && <HeroRecap />}
      {modules.gym && !gymFirst && <GymCard />}
      {party && <DayComplete name={state.settings.name} onClose={() => setParty(false)} />}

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
            <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-sm text-muted">Sin eventos hoy. Un buen día para avanzar en lo tuyo.</p>
          ) : (
            <ul className="card divide-y divide-line">
              {todayEvents.map((ev) => {
                const mins = minutesUntil(ev, now);
                const soon = mins !== null && mins > 0 && mins <= 60;
                const past = mins !== null && mins < -60;
                return (
                  <li key={ev.id}>
                    <button className={`flex w-full items-center gap-3 px-4 py-2.5 ${past ? 'opacity-50' : ''}`} onClick={() => navigate({ page: 'agenda', date: today })}>
                      <span className="w-12 shrink-0 text-sm font-semibold tabular-nums">{ev.allDay ? 'Día' : ev.start}</span>
                      <span className="h-6 w-1 shrink-0 rounded-full" style={{ backgroundColor: 'var(--c-accent)' }} />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{ev.title}</span>
                      {soon && <span className="chip shrink-0 bg-warn-soft text-warn">en {mins} min</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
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
        <Empty icon={CheckCircle2} title="Nada pendiente" hint="Agregá una tarea con el botón de arriba." />
      ) : (
        <ul className="card divide-y divide-line">
          {[...dueTasks, ...otherTasks].map((t, i) => {
            const area = areaById(t.areaId);
            const late = t.dueDate && daysUntil(t.dueDate) < 0;
            return (
              <li key={t.id} className="rise flex items-center gap-3 px-3 py-2.5" style={{ '--i': i } as React.CSSProperties}>
                <Checkbox checked={t.done} onChange={() => dispatch({ type: 'TASK_TOGGLE', id: t.id })} label={t.title} />
                <button className="min-w-0 flex-1" onClick={() => setTaskSheet(t)}>
                  <p className="truncate text-[15px] font-medium">{t.title}</p>
                  <p className="text-xs text-muted">
                    {area ? (area.image ? area.name : `${area.icon} ${area.name}`) : 'Sin área'}
                    {t.dueDate && <span className={late ? ' font-semibold text-danger' : ''}> · {late ? 'Vencida' : t.dueDate === today ? 'Hoy' : formatShort(t.dueDate)}</span>}
                  </p>
                </button>
                {t.priority === 'high' && <span className="chip bg-danger-soft text-danger">Alta</span>}
                {modules.focus && (
                  <button className="rounded-full p-1.5 text-faint hover:bg-accent-soft hover:text-accent" onClick={() => navigate({ page: 'focus', taskId: t.id })} aria-label={`Enfocarme en ${t.title}`}>
                    <Target size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div data-tour="habits">
      <SectionTitle
        action={
          habitsToday.length > 0 ? (
            <span className="flex items-center gap-2 text-xs text-muted">
              <span className="relative h-5 w-5">
                <svg viewBox="0 0 36 36" className="h-5 w-5 -rotate-90">
                  <circle cx="18" cy="18" r="15.5" className="fill-none stroke-line" strokeWidth="5" />
                  <circle cx="18" cy="18" r="15.5" className="fill-none stroke-accent" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(doneToday / habitsToday.length) * 97.4} 100`} />
                </svg>
              </span>
              <span className="tabular-nums">{doneToday}/{habitsToday.length}</span>
              {modules.focus && focusMin > 0 && <span className="text-accent">· {focusMin}′ enfoque</span>}
            </span>
          ) : undefined
        }
      >
        Hábitos
      </SectionTitle>
      </div>
      {habitsToday.length === 0 ? (
        <Empty icon={Sprout} title="Sin hábitos para hoy" hint="Agregá hábitos desde cada área." />
      ) : (
        <ul className="space-y-2">
          {habitGroups.map((g, gi) => {
            const collapsed = collapsedAreas.has(g.area.id);
            const gDone = g.habits.filter((h) => h.log[today]).length;
            const allDone = gDone === g.habits.length;
            return (
              <li key={g.area.id} className={`card rise overflow-hidden transition-opacity ${allDone ? 'opacity-60' : ''}`} style={{ '--i': gi } as React.CSSProperties}>
                <button className="flex w-full items-center gap-3 px-3 py-2.5" onClick={() => toggleCollapsed(g.area.id)} aria-expanded={!collapsed}>
                  <AreaIcon icon={g.area.icon} image={g.area.image} color={g.area.color} size="sm" />
                  <span className="flex-1 text-sm font-semibold">{g.area.name}</span>
                  <span className="text-xs tabular-nums text-muted">{gDone}/{g.habits.length}</span>
                  <ChevronDown size={16} className={`text-faint transition-transform ${collapsed ? '-rotate-90' : ''}`} />
                </button>
                {!collapsed && (
                  <ul className="border-t border-line">
                    {g.habits.map((h) => {
                      const done = !!h.log[today];
                      const s = streak(h, today);
                      const wp = weekProgress(h, week);
                      return (
                        <li key={h.id} className="flex items-center gap-3 px-3 py-2">
                          <Checkbox checked={done} onChange={() => dispatch({ type: 'HABIT_TOGGLE', id: h.id, date: today })} label={h.title} />
                          <span className={`min-w-0 flex-1 truncate text-[15px] ${done ? 'text-muted line-through decoration-faint' : ''}`}>{h.title}</span>
                          {h.frequency.type === 'perWeek' && <span className="text-[11px] tabular-nums text-faint">{wp.done}/{wp.target} sem</span>}
                          {s > 1 && <span className="flex items-center gap-0.5 text-[11px] font-semibold text-warn"><Flame size={12} /> {s}</span>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <SectionTitle>Diario rápido</SectionTitle>
      <div className="card space-y-3 p-4">
        <p className="eyebrow">¿Cómo te sentís hoy?</p>
        <div className="flex items-end justify-between gap-1">
          {MOODS.map((label, i) => {
            const v = (i + 1) as 1 | 2 | 3 | 4 | 5;
            const on = mood === v;
            return (
              <button key={label} onClick={() => setMood(on ? undefined : v)} className="flex flex-1 flex-col items-center gap-1.5 py-1" aria-pressed={on} aria-label={label}>
                <span className={`block rounded-full transition-all ${on ? 'bg-accent' : 'bg-line'}`} style={{ width: 8 + i * 3, height: 8 + i * 3 }} />
                <span className={`text-[10px] font-semibold uppercase tracking-[0.1em] ${on ? 'text-accent' : 'text-faint'}`}>{label}</span>
              </button>
            );
          })}
        </div>
        <textarea className="input" rows={2} placeholder="Una línea sobre tu día" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="flex gap-2">
          {editing && (
            <button className="btn-ghost" onClick={() => { setEditing(null); setNote(''); setMood(undefined); }}>
              Cancelar
            </button>
          )}
          <button
            className="btn-primary flex-1"
            disabled={!note.trim() && !mood}
            onClick={() => {
              if (editing) dispatch({ type: 'JOURNAL_UPDATE', entry: { ...editing, mood, text: note.trim() } });
              else dispatch({ type: 'JOURNAL_ADD', entry: { id: uid(), date: today, kind: 'note', mood, text: note.trim(), createdAt: new Date().toISOString() } });
              setEditing(null);
              setNote('');
              setMood(undefined);
            }}
          >
            {editing ? 'Guardar cambios' : 'Guardar'}
          </button>
        </div>
        {journalToday.length > 0 && (
          <ul className="space-y-1 border-t border-line pt-3 text-sm">
            {journalToday.map((j) => (
              <li key={j.id} className={`flex items-center gap-2 rounded-lg px-1 py-0.5 ${editing?.id === j.id ? 'bg-accent-soft/50' : ''}`}>
                {j.mood && <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.1em] text-accent">{MOODS[j.mood - 1]}</span>}
                <span className="flex-1 text-ink/80">{j.text || 'Sin texto'}</span>
                <button className="p-1 text-muted hover:text-accent" onClick={() => { setEditing(j); setNote(j.text); setMood(j.mood); }} aria-label="Editar nota"><Pencil size={14} /></button>
                <button className="p-1 text-muted hover:text-danger" onClick={() => { dispatch({ type: 'JOURNAL_DELETE', id: j.id }); if (editing?.id === j.id) { setEditing(null); setNote(''); setMood(undefined); } notify('Nota borrada.', { label: 'Deshacer', onClick: () => dispatch({ type: 'JOURNAL_ADD', entry: j }) }); }} aria-label="Borrar nota"><Trash2 size={14} /></button>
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

const COLLAPSED_KEY = 'my-life:today-collapsed';
const MOODS = ['Pesado', 'Flojo', 'Neutro', 'Bien', 'Pleno'] as const;
const prio = (p: Task['priority']) => ({ low: 0, med: 1, high: 2 })[p];

/** Una línea que resume el día: "Tenés 2 reuniones, 3 hábitos pendientes y 1 tarea vencida." */
function buildSummary({ events, habitsLeft, dueToday, overdue, allDone }: { events: number; habitsLeft: number; dueToday: number; overdue: number; allDone: boolean }): string {
  const parts: string[] = [];
  if (events) parts.push(`${events} ${events === 1 ? 'evento' : 'eventos'}`);
  if (habitsLeft) parts.push(`${habitsLeft} ${habitsLeft === 1 ? 'hábito pendiente' : 'hábitos pendientes'}`);
  if (dueToday) parts.push(`${dueToday} ${dueToday === 1 ? 'tarea para hoy' : 'tareas para hoy'}`);
  if (overdue) parts.push(`${overdue} ${overdue === 1 ? 'tarea vencida' : 'tareas vencidas'}`);
  if (parts.length === 0) return allDone ? 'Todo lo de hoy está hecho. Buen trabajo.' : 'Día despejado. Nada pendiente por ahora.';
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`;
  return `Tenés ${list}.`;
}
