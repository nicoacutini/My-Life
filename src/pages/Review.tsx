import { LayoutGrid } from 'lucide-react';
import { useState } from 'react';
import { Empty, ProgressBar, SectionTitle } from '../components/ui';
import { addDays, formatShort, todayISO, weekDates } from '../lib/dates';
import { weekProgress } from '../lib/habits';
import { uid } from '../lib/id';
import { formatMoney } from '../lib/money';
import { stepsMet } from '../lib/trainingImport';
import { useStore } from '../store';

const PROMPTS = [
  { key: 'wins', label: '¿Qué salió bien esta semana?', placeholder: 'Logros, momentos, cosas que valen la pena reconocer.' },
  { key: 'lessons', label: '¿Qué no funcionó y qué aprendiste?', placeholder: 'Sin culpa. Solo datos para ajustar.' },
  { key: 'focus', label: '¿Cuál es tu foco para la próxima semana?', placeholder: 'Una o dos cosas. Menos es más.' },
];

export function Review() {
  const { state, dispatch, areas, modules } = useStore();
  const today = todayISO();
  const [offset, setOffset] = useState(0);
  const anchor = addDays(today, offset * 7);
  const week = weekDates(anchor, state.settings.weekStartsOn);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const enabledIds = new Set(areas.map((a) => a.id));
  const habits = state.habits.filter((h) => !h.archived && enabledIds.has(h.areaId));
  const totals = habits.reduce((acc, h) => { const p = weekProgress(h, week); return { done: acc.done + p.done, target: acc.target + p.target }; }, { done: 0, target: 0 });
  const tasksDone = state.tasks.filter((t) => t.done && t.dueDate && week.includes(t.dueDate)).length;
  const tasksOverdue = state.tasks.filter((t) => !t.done && t.dueDate && t.dueDate < today).length;
  const moods = state.journal.filter((j) => j.mood && week.includes(j.date)).map((j) => j.mood!);
  const avgMood = moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : undefined;
  const reviews = state.journal.filter((j) => j.kind === 'review').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const focusMin = state.focusSessions.filter((f) => week.includes(f.date)).reduce((a, f) => a + f.minutes, 0);
  const wbDays = week.map((d) => state.wellbeing[d]).filter(Boolean);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : undefined);
  const avgWater = avg(wbDays.map((d) => d.water).filter((x): x is number => typeof x === 'number'));
  const avgSleep = avg(wbDays.map((d) => d.sleep).filter((x): x is number => typeof x === 'number'));
  const weekTx = state.transactions.filter((t) => week.includes(t.date));
  const weekBalance = weekTx.reduce((a, t) => a + (t.type === 'income' ? t.amount : -t.amount), 0);
  const weekExpense = weekTx.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
  const heroWeek = (state.hero?.log ?? []).filter((e) => week.includes(e.date));
  // Rutina de la semana: sesiones hechas sobre las planificadas, series efectivas y pasos.
  const gymWeek = state.gym.workouts.filter((w) => w.finishedAt && week.includes(w.date));
  const gymDone = new Set(gymWeek.filter((w) => state.gym.days.find((d) => d.id === w.dayId)?.kind !== 'recovery').map((w) => w.date + w.dayId)).size;
  const gymPlanned = week.filter((d) => state.gym.days.some((x) => x.weekday === new Date(d + 'T12:00').getDay() && x.kind !== 'recovery')).length;
  const gymSets = gymWeek.reduce((a, w) => a + Object.values(w.sets).flat().filter((s) => s.done && !s.warmup).length, 0);
  const stepDays = week.filter((d) => stepsMet(state.gym.steps?.[d], state.gym.stepsGoal)).length;
  const heroGold = heroWeek.reduce((a, e) => a + e.goldDelta, 0);
  const heroHp = heroWeek.reduce((a, e) => a + e.hpDelta, 0);
  const perfectDays = heroWeek.filter((e) => e.total > 0 && e.done === e.total).length;
  const extras: Array<{ value: string; label: string }> = [
    ...(modules.hero && state.hero ? [{ value: `+${heroGold}`, label: 'Oro' }, { value: `${perfectDays}`, label: 'Días completos' }, { value: `${heroHp > 0 ? '+' : ''}${heroHp}`, label: 'Vida' }] : []),
    ...(modules.focus ? [{ value: `${focusMin}′`, label: 'Enfoque' }] : []),
    ...(modules.gym ? [{ value: `${gymDone}/${gymPlanned || '–'}`, label: 'Entrenamientos' }, { value: `${gymSets}`, label: 'Series efectivas' }, ...(state.gym.stepsGoal ? [{ value: `${stepDays}/7`, label: 'Días con pasos' }] : [])] : []),
    ...(modules.wellbeing ? [{ value: avgWater !== undefined ? `${avgWater.toFixed(1)} 💧` : '–', label: 'Agua/día' }, { value: avgSleep !== undefined ? `${avgSleep.toFixed(1)}h` : '–', label: 'Sueño/día' }] : []),
    ...(modules.finance ? [{ value: formatMoney(weekExpense, state.settings.finance.currency, true), label: 'Gastado' }, { value: formatMoney(weekBalance, state.settings.finance.currency, true), label: 'Balance' }] : []),
  ];
  const alreadyReviewed = reviews.some((r) => week.includes(r.date));

  const save = () => {
    const text = PROMPTS.map((p) => `**${p.label}**\n${answers[p.key]?.trim() || '—'}`).join('\n\n');
    dispatch({ type: 'JOURNAL_ADD', entry: { id: uid(), date: today, kind: 'review', text, createdAt: new Date().toISOString() } });
    setAnswers({});
  };

  return (
    <div>
      <h1 className="text-2xl">Revisión semanal</h1>
      <p className="mt-1 text-sm text-muted">Diez minutos por semana para mirar el mapa completo y ajustar el rumbo.</p>

      <div className="mt-4 flex items-center justify-between">
        <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setOffset(offset - 1)}>← Anterior</button>
        <span className="text-sm font-semibold">{formatShort(week[0])} – {formatShort(week[6])}</span>
        <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setOffset(offset + 1)} disabled={offset >= 0}>Siguiente →</button>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <Stat value={totals.target ? `${Math.round((totals.done / totals.target) * 100)}%` : '–'} label="Hábitos" />
        <Stat value={String(tasksDone)} label="Tareas hechas" />
        <Stat value={avgMood ? ['Pesado', 'Flojo', 'Neutro', 'Bien', 'Pleno'][Math.round(avgMood) - 1] : '–'} label="Ánimo" />
      </div>
      {extras.length > 0 && (
        <div className={`mt-2 grid gap-2 text-center ${extras.length >= 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {extras.map((e) => <Stat key={e.label} value={e.value} label={e.label} />)}
        </div>
      )}
      {tasksOverdue > 0 && offset === 0 && (
        <p className="mt-2 rounded-xl bg-warn-soft px-3 py-2 text-xs font-medium text-warn">
          Tenés {tasksOverdue} tarea{tasksOverdue > 1 && 's'} vencida{tasksOverdue > 1 && 's'}. Reprogramala{tasksOverdue > 1 && 's'} o eliminala{tasksOverdue > 1 && 's'} para arrancar limpio.
        </p>
      )}

      <SectionTitle>Por área</SectionTitle>
      {areas.length === 0 ? <Empty icon={LayoutGrid} title="Sin áreas" /> : (
        <ul className="card divide-y divide-line">
          {areas.map((a) => {
            const hs = habits.filter((h) => h.areaId === a.id);
            const p = hs.reduce((acc, h) => { const w = weekProgress(h, week); return { done: acc.done + w.done, target: acc.target + w.target }; }, { done: 0, target: 0 });
            const pct = p.target ? (p.done / p.target) * 100 : 0;
            return (
              <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                <span className="text-xl">{a.icon}</span>
                <div className="flex-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold">{a.name}</span>
                    <span className="text-muted">{hs.length ? `${p.done}/${p.target}` : 'sin hábitos'}</span>
                  </div>
                  {hs.length > 0 && <div className="mt-1"><ProgressBar value={pct} color={a.color} /></div>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {offset === 0 && (
        <>
          <SectionTitle>Reflexión</SectionTitle>
          {alreadyReviewed ? (
            <div className="card p-4 text-sm text-ink/80">Ya hiciste la revisión de esta semana. Podés verla abajo.</div>
          ) : (
            <div className="card space-y-4 p-4">
              {PROMPTS.map((p) => (
                <div key={p.key}>
                  <label className="mb-1 block text-sm font-semibold">{p.label}</label>
                  <textarea className="input" rows={3} placeholder={p.placeholder} value={answers[p.key] ?? ''} onChange={(e) => setAnswers({ ...answers, [p.key]: e.target.value })} />
                </div>
              ))}
              <button className="btn-primary w-full" onClick={save} disabled={!PROMPTS.some((p) => answers[p.key]?.trim())}>
                Guardar revisión
              </button>
            </div>
          )}
        </>
      )}

      {reviews.length > 0 && (
        <>
          <SectionTitle>Revisiones anteriores</SectionTitle>
          <ul className="space-y-2">
            {reviews.map((r) => (
              <li key={r.id} className="card p-4">
                <p className="mb-2 text-xs font-semibold text-muted">{formatShort(r.date)}</p>
                {r.text.split('\n\n').map((block, i) => {
                  const [q, ...rest] = block.split('\n');
                  return (
                    <div key={i} className="mb-2">
                      <p className="text-xs font-bold text-muted">{q.replace(/\*\*/g, '')}</p>
                      <p className="whitespace-pre-wrap text-sm">{rest.join('\n')}</p>
                    </div>
                  );
                })}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="card p-3">
      <div className="display truncate text-2xl tabular-nums">{value}</div>
      <div className="eyebrow mt-0.5">{label}</div>
    </div>
  );
}
