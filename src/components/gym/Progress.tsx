import { Check, ChevronRight, Minus } from 'lucide-react';
import { useState } from 'react';
import { exerciseByKey } from '../../data/exercises';
import { addDays, formatMonth, formatShort, monthKey, shiftMonth, todayISO, weekDates } from '../../lib/dates';
import { effective, effectiveSetCount, exerciseHistory, fmtKg, groupSets, MUSCLE_GROUPS, muscleSets, weekCompliance, weekVolume, WEEKDAY_LONG } from '../../lib/gym';
import { navigate } from '../../lib/router';
import { stepsMet } from '../../lib/trainingImport';
import { useStore } from '../../store';
import { BarList, ColumnChart, Heatmap } from './Charts';
import { BodyCard, Photos, StepsChart } from './Tracking';

export function Progress() {
  const { state } = useStore();
  const gym = state.gym;
  const today = todayISO();
  const ws = state.settings.weekStartsOn;
  const [weekOffset, setWeekOffset] = useState(0);
  const anchor = addDays(today, weekOffset * 7);
  const wc = weekCompliance(gym, anchor, ws, today);
  const week = new Set(wc.dates);
  const byMuscle = muscleSets(gym, week);
  const groups = groupSets(byMuscle);
  const [detail, setDetail] = useState(false);
  const goalMuscles = ['pecho superior', 'deltoides lateral', 'deltoides posterior'];

  // Mapa de constancia: 12 semanas, de lunes a domingo.
  const heat = Array.from({ length: 12 }, (_, i) => weekDates(addDays(today, -7 * (11 - i)), 1)).map((w) =>
    w.map((date) => {
      if (date > today) return null;
      const ws = gym.workouts.filter((x) => x.finishedAt && x.date === date);
      if (!ws.length) return { date: formatShort(date), level: 0 as const, note: 'Sin entrenamiento' };
      const n = ws.reduce((a, x) => a + Object.values(x.sets).reduce((b, ss) => b + effective(ss).length, 0), 0);
      const level = (n >= 20 ? 3 : n >= 10 ? 2 : 1) as 1 | 2 | 3;
      return { date: formatShort(date), level, note: n ? `${ws.map((x) => x.dayName).join(' + ')} · ${n} series` : `${ws.map((x) => x.dayName).join(' + ')} · series pendientes` };
    }),
  );

  // Últimas 8 semanas.
  const weeks = Array.from({ length: 8 }, (_, i) => weekDates(addDays(today, -7 * (7 - i)), ws));
  // Mes actual y anterior.
  const mk = monthKey(today);
  const monthStats = (key: string) => {
    const dates = gym.workouts.filter((w) => w.finishedAt && monthKey(w.date) === key).map((w) => w.date);
    const all = Array.from(new Set(dates));
    const stepDays = Object.entries(gym.steps ?? {}).filter(([d, v]) => monthKey(d) === key && stepsMet(v, gym.stepsGoal)).length;
    return { sessions: dates.length, sets: effectiveSetCount(gym, all), volume: weekVolume(gym, all), stepDays };
  };
  const cur = monthStats(mk);
  const prev = monthStats(shiftMonth(mk, -1));

  // Ejercicios con historial, en el orden del plan.
  const order = gym.days.flatMap((d) => d.exercises.map((e) => e.ref).filter((r): r is string => !!r));
  const refs = Array.from(new Set([...order, ...gym.workouts.flatMap((w) => (w.entries ?? []).map((e) => e.ref).filter((r): r is string => !!r))]));
  const tracked = refs
    .map((ref) => ({ ref, hist: exerciseHistory(gym, ref) }))
    .filter((x) => x.hist.length > 0);

  return (
    <div className="pb-8">
      {/* Semana */}
      <div className="mt-5 flex items-center justify-between">
        <h2 className="text-xl">{weekOffset === 0 ? 'Esta semana' : weekOffset === -1 ? 'Semana pasada' : `Semana del ${formatShort(wc.dates[0])}`}</h2>
        <div className="flex gap-1">
          <button className="btn-ghost px-2.5 py-1 text-xs" onClick={() => setWeekOffset(weekOffset - 1)} aria-label="Semana anterior">‹</button>
          <button className="btn-ghost px-2.5 py-1 text-xs" disabled={weekOffset >= 0} onClick={() => setWeekOffset(weekOffset + 1)} aria-label="Semana siguiente">›</button>
        </div>
      </div>
      <div className="card mt-2 p-4">
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-semibold">{wc.done}</span>
          <span className="text-sm text-muted">de {wc.total} sesiones de fuerza{weekOffset === 0 && wc.due < wc.total ? ` (${wc.due} hasta hoy)` : ''}</span>
        </div>
        <ul className="mt-3 grid grid-cols-7 gap-1 text-center">
          {wc.dates.map((d) => {
            const p = wc.planned.find((x) => x.date === d);
            const rec = gym.days.find((x) => x.weekday === new Date(d + 'T12:00').getDay() && x.kind === 'recovery');
            return (
              <li key={d} className="flex flex-col items-center gap-1">
                <span className="text-[10px] font-semibold uppercase text-faint">{WEEKDAY_LONG[new Date(d + 'T12:00').getDay()].slice(0, 2)}</span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full border ${p?.done ? 'border-accent bg-accent text-accent-ink' : p && !p.future ? 'border-warn/60 text-warn' : 'border-line text-faint'}`}
                  title={p ? `${p.day?.name}${p.done ? ': hecho' : p.future ? ': falta' : ': no registrado'}` : rec ? 'Recuperación activa' : 'Sin sesión'}
                >
                  {p?.done ? <Check size={14} /> : p ? <span className="text-[10px]">{p.day?.name.split(' ').map((w) => w[0]).join('')}</span> : <Minus size={12} />}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Stat label="Series efectivas" value={String(effectiveSetCount(gym, wc.dates))} />
          <Stat label="Volumen" value={weekVolume(gym, wc.dates) ? fmtKg(weekVolume(gym, wc.dates)) : '—'} />
          <Stat label="Días con pasos" value={`${wc.dates.filter((d) => stepsMet(gym.steps?.[d], gym.stepsGoal)).length}/7`} />
        </div>
      </div>

      {/* Constancia */}
      <h2 className="mt-6 text-xl">Constancia</h2>
      <p className="text-xs text-muted">Últimas 12 semanas. Más intenso = más series efectivas ese día.</p>
      <div className="card mt-2 p-4">
        <Heatmap label="Días entrenados" weeks={heat} />
      </div>

      {/* Volumen por grupo muscular */}
      <h2 className="mt-6 text-xl">Volumen por grupo muscular</h2>
      <p className="text-xs text-muted">Series efectivas de la semana: 1 por músculo principal y 0,5 por secundario. Las series pendientes de cantidad no se pueden contar.</p>
      <div className="card mt-2 p-4">
        <BarList unit="series" rows={groups.map((g) => ({ label: g.group, value: Math.round(g.sets * 10) / 10 }))} />
        <div className="mt-4 border-t border-line pt-3">
          <p className="eyebrow mb-2">Tus prioridades</p>
          <BarList unit="series" rows={goalMuscles.map((m) => ({ label: m[0].toUpperCase() + m.slice(1), value: Math.round((byMuscle[m] ?? 0) * 10) / 10 }))} />
        </div>
        <button className="mt-3 text-xs text-muted underline-offset-2 hover:underline" onClick={() => setDetail(!detail)} aria-expanded={detail}>
          {detail ? 'Ocultar detalle por músculo' : 'Ver detalle por músculo'}
        </button>
        {detail && (
          <div className="mt-3 space-y-3">
            {MUSCLE_GROUPS.map((g) => (
              <div key={g.group}>
                <p className="mb-1 text-xs font-semibold text-muted">{g.group}</p>
                <BarList unit="" rows={g.muscles.filter((m) => byMuscle[m]).map((m) => ({ label: m, value: Math.round(byMuscle[m] * 10) / 10 }))} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Evolución semanal */}
      <h2 className="mt-6 text-xl">Evolución</h2>
      <div className="card mt-2 p-3">
        <p className="mb-1 text-xs text-muted">Series efectivas por semana</p>
        <ColumnChart label="Series efectivas por semana" unit="series" bars={weeks.map((w) => ({ label: formatShort(w[0]).split(' ')[0] + '/' + (Number(w[0].slice(5, 7))), value: effectiveSetCount(gym, w), note: `Semana del ${formatShort(w[0])}` }))} />
      </div>
      <div className="card mt-3 p-3">
        <p className="mb-1 text-xs text-muted">Volumen por semana (kg × reps)</p>
        <ColumnChart label="Volumen por semana" unit="kg" bars={weeks.map((w) => ({ label: formatShort(w[0]).split(' ')[0] + '/' + (Number(w[0].slice(5, 7))), value: Math.round(weekVolume(gym, w)), note: `Semana del ${formatShort(w[0])}` }))} />
      </div>

      {/* Mes */}
      <h2 className="mt-6 text-xl first-letter:uppercase">{formatMonth(mk)}</h2>
      <div className="card mt-2 grid grid-cols-2 gap-3 p-4">
        <Stat label="Entrenamientos" value={String(cur.sessions)} delta={cur.sessions - prev.sessions} />
        <Stat label="Series efectivas" value={String(cur.sets)} delta={cur.sets - prev.sets} />
        <Stat label="Volumen" value={cur.volume ? fmtKg(cur.volume) : '—'} />
        <Stat label="Días con meta de pasos" value={String(cur.stepDays)} delta={cur.stepDays - prev.stepDays} />
      </div>
      <p className="mt-1 text-[11px] text-faint">Comparado con {formatMonth(shiftMonth(mk, -1))}.</p>

      {/* Pasos */}
      <h2 className="mt-6 text-xl">Pasos</h2>
      <div className="mt-2"><StepsChart /></div>

      {/* Progresión por ejercicio */}
      <h2 className="mt-6 text-xl">Progresión por ejercicio</h2>
      {tracked.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Aparece cuando registres entrenamientos.</p>
      ) : (
        <ul className="card mt-2 divide-y divide-line">
          {tracked.map(({ ref, hist }) => {
            const withLoad = hist.filter((h) => h.top?.weight);
            const lastTop = withLoad[withLoad.length - 1]?.top;
            const firstTop = withLoad[0]?.top;
            const diff = lastTop && firstTop && withLoad.length > 1 ? (lastTop.weight ?? 0) - (firstTop.weight ?? 0) : null;
            return (
              <li key={ref}>
                <button className="flex w-full items-center gap-3 px-4 py-2.5 text-left" onClick={() => navigate({ page: 'gym', tab: 'ejercicio', id: ref })}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{exerciseByKey(ref)?.name ?? ref}</span>
                    <span className="block text-xs text-muted">
                      {hist.length} {hist.length === 1 ? 'sesión' : 'sesiones'}
                      {lastTop ? ` · mejor reciente ${lastTop.weight} kg × ${lastTop.reps ?? '?'}` : ' · sin cargas registradas'}
                      {diff ? ` · ${diff > 0 ? '+' : ''}${diff} kg` : ''}
                    </span>
                  </span>
                  <ChevronRight size={16} className="text-faint" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Fotos */}
      <h2 className="mt-6 text-xl">Peso y cintura</h2>
      <div className="mt-2"><BodyCard /></div>

      <h2 className="mt-6 text-xl">Fotos de evolución</h2>
      <div className="mt-2"><Photos /></div>
    </div>
  );
}

function Stat({ label, value, delta }: { label: string; value: string; delta?: number }) {
  return (
    <div>
      <p className="text-xl font-semibold">{value}</p>
      <p className="text-[11px] text-muted">{label}</p>
      {delta !== undefined && delta !== 0 && <p className="text-[11px] text-muted">{delta > 0 ? '▲' : '▼'} {Math.abs(delta)} vs. mes anterior</p>}
    </div>
  );
}
