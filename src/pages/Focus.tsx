import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Empty, SectionTitle } from '../components/ui';
import { formatShort, lastNDays, todayISO } from '../lib/dates';
import { beep, loadTimer, notify, remaining, saveTimer, type TimerState } from '../lib/focusTimer';
import { uid } from '../lib/id';
import { useStore } from '../store';

function fmt(ms: number) {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function Focus({ taskId }: { taskId?: string }) {
  const { state, dispatch, areaById } = useStore();
  const { workMin, breakMin } = state.settings.focus;
  const today = todayISO();
  const pending = state.tasks.filter((t) => !t.done);
  const [timer, setTimer] = useState<TimerState | null>(() => loadTimer());
  const [now, setNow] = useState(Date.now());
  const [label, setLabel] = useState('');
  const [pickedTask, setPickedTask] = useState(taskId ?? '');
  const completing = useRef(false);

  useEffect(() => saveTimer(timer), [timer]);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  // Fin de ciclo
  useEffect(() => {
    if (!timer || !timer.running || remaining(timer, now) > 0 || completing.current) return;
    completing.current = true;
    beep();
    if (timer.mode === 'work') {
      const task = state.tasks.find((t) => t.id === timer.taskId);
      dispatch({ type: 'FOCUS_ADD', session: { id: uid(), date: today, minutes: Math.round(timer.totalMs / 60000), label: timer.label, taskId: timer.taskId, areaId: timer.areaId ?? task?.areaId, completedAt: new Date().toISOString() } });
      notify('¡Bloque terminado!', `Tomate ${breakMin} minutos de descanso.`);
      setTimer({ ...timer, mode: 'break', running: false, endsAt: undefined, remainingMs: breakMin * 60000, totalMs: breakMin * 60000, cycles: timer.cycles + 1 });
    } else {
      notify('Descanso terminado', 'Listo para otro bloque de enfoque.');
      setTimer({ ...timer, mode: 'work', running: false, endsAt: undefined, remainingMs: workMin * 60000, totalMs: workMin * 60000 });
    }
    setTimeout(() => (completing.current = false), 100);
  }, [timer, now, dispatch, today, breakMin, workMin, state.tasks]);

  const start = () => {
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => undefined);
    const task = state.tasks.find((t) => t.id === pickedTask);
    const total = workMin * 60000;
    setTimer({ mode: 'work', running: true, endsAt: Date.now() + total, remainingMs: total, totalMs: total, label: label.trim() || task?.title, taskId: task?.id, areaId: task?.areaId, cycles: 0 });
  };
  const toggle = () => {
    if (!timer) return;
    if (timer.running) setTimer({ ...timer, running: false, remainingMs: remaining(timer, now), endsAt: undefined });
    else setTimer({ ...timer, running: true, endsAt: Date.now() + timer.remainingMs });
  };
  const skip = () => {
    if (!timer) return;
    const total = (timer.mode === 'work' ? breakMin : workMin) * 60000;
    setTimer({ ...timer, mode: timer.mode === 'work' ? 'break' : 'work', running: false, endsAt: undefined, remainingMs: total, totalMs: total });
  };
  const stop = () => setTimer(null);

  const rem = timer ? Math.min(timer.totalMs, remaining(timer, now)) : 0;
  const pct = timer ? 1 - rem / timer.totalMs : 0;
  const todayMin = state.focusSessions.filter((s) => s.date === today).reduce((a, s) => a + s.minutes, 0);
  const week = lastNDays(7);
  const weekMin = state.focusSessions.filter((s) => week.includes(s.date)).reduce((a, s) => a + s.minutes, 0);
  const maxDay = Math.max(1, ...week.map((d) => state.focusSessions.filter((s) => s.date === d).reduce((a, s) => a + s.minutes, 0)));
  const recent = state.focusSessions.slice().sort((a, b) => b.completedAt.localeCompare(a.completedAt)).slice(0, 8);

  return (
    <div>
      <h1 className="text-2xl font-black">Modo enfoque</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Un bloque de {workMin} min sin distracciones, {breakMin} de pausa. Cambiá las duraciones en Ajustes.</p>

      {!timer ? (
        <div className="card mt-4 space-y-3 p-4">
          <div>
            <label className="label">¿En qué vas a trabajar?</label>
            {pending.length > 0 && (
              <select className="input mb-2" value={pickedTask} onChange={(e) => setPickedTask(e.target.value)}>
                <option value="">Elegir una tarea (opcional)</option>
                {pending.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>
            )}
            <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="O escribí algo: Estudiar cap. 3, Escribir propuesta…" />
          </div>
          <button className="btn-primary w-full py-3 text-base" onClick={start}><Play size={18} /> Empezar {workMin} min</button>
        </div>
      ) : (
        <div className="card mt-4 flex flex-col items-center p-6">
          <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${timer.mode === 'work' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'}`}>
            {timer.mode === 'work' ? 'Enfoque' : 'Descanso'}{timer.cycles > 0 && ` · ciclo ${timer.cycles + 1}`}
          </span>
          {timer.label && <p className="mt-2 max-w-full truncate text-center text-sm font-medium text-slate-600 dark:text-slate-300">{timer.label}</p>}
          <div className="relative mt-4 h-56 w-56">
            <svg viewBox="0 0 100 100" className="h-56 w-56 -rotate-90">
              <circle cx="50" cy="50" r="45" className="fill-none stroke-slate-200 dark:stroke-slate-800" strokeWidth="6" />
              <circle cx="50" cy="50" r="45" className={`fill-none ${timer.mode === 'work' ? 'stroke-indigo-500' : 'stroke-emerald-500'}`} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${pct * 282.7} 282.7`} />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-5xl font-black tabular-nums">{fmt(rem)}</div>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <button className="btn-ghost h-12 w-12 rounded-full p-0" onClick={stop} aria-label="Terminar"><RotateCcw size={20} /></button>
            <button className="btn-primary h-16 w-16 rounded-full p-0" onClick={toggle} aria-label={timer.running ? 'Pausar' : 'Continuar'}>
              {timer.running ? <Pause size={26} /> : <Play size={26} />}
            </button>
            <button className="btn-ghost h-12 w-12 rounded-full p-0" onClick={skip} aria-label="Saltar"><SkipForward size={20} /></button>
          </div>
        </div>
      )}

      <SectionTitle>Esta semana</SectionTitle>
      <div className="card p-4">
        <div className="flex justify-between text-sm">
          <span>Hoy: <strong>{todayMin} min</strong></span>
          <span>7 días: <strong>{weekMin} min</strong></span>
        </div>
        <div className="mt-3 flex h-16 items-end gap-1.5">
          {week.map((d) => {
            const m = state.focusSessions.filter((s) => s.date === d).reduce((a, s) => a + s.minutes, 0);
            return (
              <div key={d} className="flex flex-1 flex-col items-center gap-1">
                <div className="w-full rounded-t bg-indigo-500/80" style={{ height: `${Math.max(2, (m / maxDay) * 48)}px` }} title={`${m} min`} />
                <span className="text-[9px] text-slate-400">{formatShort(d).split(' ')[0]}</span>
              </div>
            );
          })}
        </div>
      </div>

      <SectionTitle>Últimos bloques</SectionTitle>
      {recent.length === 0 ? <Empty icon="🎯" title="Todavía no hay bloques" hint="Cada bloque terminado se registra acá." /> : (
        <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
          {recent.map((s) => {
            const area = areaById(s.areaId);
            return (
              <li key={s.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="w-14 shrink-0 text-xs text-slate-500">{formatShort(s.date)}</span>
                <span className="min-w-0 flex-1 truncate">{s.label ?? 'Bloque de enfoque'}{area && <span className="text-slate-400"> · {area.icon}</span>}</span>
                <span className="font-bold tabular-nums">{s.minutes} min</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
