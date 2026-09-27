import { CalendarX2, ChevronLeft, ChevronRight, MapPin, Plus, RefreshCw, Repeat } from 'lucide-react';
import { googleProvider, syncRange } from '../lib/google';
import { useMemo, useState } from 'react';
import { EventForm } from '../components/forms';
import { AreaIcon, Checkbox, Empty, PageHeader, SectionTitle, Sheet } from '../components/ui';
import { describeRepeat, eventsOn, minutesUntil } from '../lib/calendar';
import { addDays, formatLong, formatShort, isToday, todayISO, weekDates, WEEKDAY_SHORT, dayOfWeek } from '../lib/dates';
import { useStore } from '../store';
import type { CalendarEvent } from '../types';

export function Agenda({ initialDate }: { initialDate?: string }) {
  const { state, dispatch, areas, areaById } = useStore();
  const today = todayISO();
  const [selected, setSelected] = useState(initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate) ? initialDate : today);
  const [sheet, setSheet] = useState<CalendarEvent | 'new' | null>(null);
  const week = weekDates(selected, state.settings.weekStartsOn);
  const dayEvents = eventsOn(state.events, selected);
  const dayTasks = state.tasks.filter((t) => t.dueDate === selected).sort((a, b) => Number(a.done) - Number(b.done));
  const now = new Date();

  const upcoming = useMemo(() => {
    const out: Array<{ date: string; ev: CalendarEvent }> = [];
    for (let i = 1; i <= 14 && out.length < 6; i++) {
      const d = addDays(today, i);
      eventsOn(state.events, d).forEach((ev) => out.length < 6 && out.push({ date: d, ev }));
    }
    return out;
  }, [state.events, today]);

  const busy = (d: string) => eventsOn(state.events, d).length > 0 || state.tasks.some((t) => t.dueDate === d && !t.done);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const google = state.settings.google;
  const resync = async () => {
    setSyncing(true);
    setSyncError(null);
    try {
      const [from, to] = syncRange();
      const events = await googleProvider(google.clientId).listEvents(from, to);
      dispatch({ type: 'EVENTS_REPLACE_SOURCE', source: 'google', events });
      dispatch({ type: 'SETTINGS', patch: { google: { ...google, lastSync: new Date().toISOString() } } });
    } catch (e) {
      setSyncError((e as Error).message);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Agenda"
        actions={
          <>
          {google.connected && (
            <button className="btn-ghost px-3 py-1.5 text-xs" onClick={resync} disabled={syncing} aria-label="Sincronizar Google Calendar">
              <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
            </button>
          )}
          <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setSheet('new')}>
            <Plus size={14} /> Evento
          </button>
          </>
        }
      />
      {syncError && <p className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-xs text-danger">{syncError}</p>}

      <div className="mt-3 flex items-center justify-between">
        <button className="rounded-full p-2 hover:bg-surface-2" onClick={() => setSelected(addDays(selected, -7))} aria-label="Semana anterior"><ChevronLeft size={18} /></button>
        <button className="text-sm font-semibold" onClick={() => setSelected(today)}>
          {formatShort(week[0])} – {formatShort(week[6])}
        </button>
        <button className="rounded-full p-2 hover:bg-surface-2" onClick={() => setSelected(addDays(selected, 7))} aria-label="Semana siguiente"><ChevronRight size={18} /></button>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1">
        {week.map((d) => {
          const sel = d === selected;
          return (
            <button
              key={d}
              onClick={() => setSelected(d)}
              className={`flex flex-col items-center rounded-2xl py-2 transition-colors ${sel ? 'bg-accent text-accent-ink' : isToday(d) ? 'bg-accent-soft' : 'hover:bg-surface-2'}`}
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70">{WEEKDAY_SHORT[dayOfWeek(d)]}</span>
              <span className="display text-lg">{Number(d.slice(8))}</span>
              <span className={`mt-0.5 h-1 w-1 rounded-full ${busy(d) ? (sel ? 'bg-accent-ink' : 'bg-accent') : 'bg-transparent'}`} />
            </button>
          );
        })}
      </div>

      <p className="eyebrow mt-5 capitalize">{isToday(selected) ? 'Hoy · ' : ''}{formatLong(selected)}</p>

      {dayEvents.length === 0 && dayTasks.length === 0 ? (
        <div className="mt-2">
          <Empty icon={CalendarX2} title="Nada agendado" hint="Agregá una reunión, un turno o un recordatorio." />
        </div>
      ) : (
        <ul className="mt-2 space-y-2">
          {dayEvents.map((ev) => {
            const area = areaById(ev.areaId);
            const mins = isToday(selected) ? minutesUntil(ev, now) : null;
            const soon = mins !== null && mins > 0 && mins <= 60;
            const past = mins !== null && mins < -(ev.end && ev.start ? 0 : 60) && (!ev.end || ev.end < `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
            return (
              <li key={ev.id} className="rise">
                <button className={`card flex w-full items-stretch gap-3 p-3 ${past ? 'opacity-50' : ''}`} onClick={() => ev.source === 'local' && setSheet(ev)}>
                  <div className="w-14 shrink-0 text-center">
                    {ev.allDay ? <span className="text-xs font-semibold text-muted">Todo el día</span> : (
                      <>
                        <div className="text-sm font-bold">{ev.start}</div>
                        {ev.end && <div className="text-xs text-muted">{ev.end}</div>}
                      </>
                    )}
                  </div>
                  <div className="w-1 shrink-0 rounded-full" style={{ backgroundColor: area?.color ?? 'var(--c-accent)' }} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{ev.title}</p>
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                      {area && <span className="inline-flex items-center gap-1"><AreaIcon icon={area.icon} image={area.image} color={area.color} size="xs" /> {area.name}</span>}
                      {ev.location && <span className="inline-flex items-center gap-0.5"><MapPin size={11} /> {ev.location}</span>}
                      {ev.repeat !== 'none' && <span className="inline-flex items-center gap-0.5"><Repeat size={11} /> {describeRepeat(ev.repeat)}</span>}
                      {ev.source === 'google' && <span className="chip bg-surface-2 text-muted">Google</span>}
                    </p>
                    {soon && <span className="chip mt-1 bg-warn-soft text-warn">En {mins} min</span>}
                  </div>
                </button>
              </li>
            );
          })}
          {dayTasks.map((t) => {
            const area = areaById(t.areaId);
            return (
              <li key={t.id} className={`card flex items-center gap-3 p-3 ${t.done ? 'opacity-50' : ''}`}>
                <div className="eyebrow w-14 shrink-0 text-center">Tarea</div>
                <Checkbox checked={t.done} onChange={() => dispatch({ type: 'TASK_TOGGLE', id: t.id })} color={area?.color ?? 'var(--c-muted)'} label={t.title} />
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-medium ${t.done ? 'line-through' : ''}`}>{t.title}</p>
                  {area && <p className="flex items-center justify-center gap-1 text-xs text-muted"><AreaIcon icon={area.icon} image={area.image} color={area.color} size="xs" /> {area.name}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {upcoming.length > 0 && (
        <>
          <SectionTitle>Próximos días</SectionTitle>
          <ul className="card divide-y divide-line">
            {upcoming.map(({ date, ev }) => (
              <li key={`${date}-${ev.id}`}>
                <button className="flex w-full items-center gap-3 px-4 py-2.5" onClick={() => setSelected(date)}>
                  <span className="w-16 shrink-0 text-xs font-semibold text-muted">{formatShort(date)}</span>
                  <span className="w-12 shrink-0 text-xs text-muted">{ev.allDay ? 'Día' : ev.start}</span>
                  <span className="truncate text-sm font-medium">{ev.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <Sheet open={sheet !== null} onClose={() => setSheet(null)} title={sheet === 'new' ? 'Nuevo evento' : 'Editar evento'}>
        {sheet !== null && (
          <EventForm
            initial={sheet === 'new' ? undefined : sheet}
            date={selected}
            areas={areas}
            onSave={(e) => { dispatch({ type: 'EVENT_UPSERT', event: e }); setSheet(null); }}
            onDelete={sheet !== 'new' ? () => { dispatch({ type: 'EVENT_DELETE', id: sheet.id }); setSheet(null); } : undefined}
          />
        )}
      </Sheet>
    </div>
  );
}
