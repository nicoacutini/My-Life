import { useState } from 'react';
import { WheelChart } from '../components/WheelChart';
import { Empty, SectionTitle } from '../components/ui';
import { formatShort, todayISO } from '../lib/dates';
import { uid } from '../lib/id';
import { useStore } from '../store';

export function Wheel() {
  const { state, dispatch, areas, latestCheckIn } = useStore();
  const history = state.checkIns.slice().sort((a, b) => b.date.localeCompare(a.date));
  const previous = history[1];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');

  const startEdit = () => {
    const base: Record<string, number> = {};
    areas.forEach((a) => (base[a.id] = latestCheckIn?.scores[a.id] ?? 5));
    setDraft(base);
    setNote('');
    setEditing(true);
  };

  const scores = editing ? draft : (latestCheckIn?.scores ?? {});
  const values = areas.map((a) => scores[a.id]).filter((v): v is number => typeof v === 'number');
  const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  const weakest = areas.slice().sort((a, b) => (scores[a.id] ?? 0) - (scores[b.id] ?? 0))[0];

  return (
    <div>
      <h1 className="text-2xl font-black">Rueda de la vida</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Puntuá cada área del 1 al 10 según cómo te sentís hoy. Hacelo cada 2-4 semanas para ver tu evolución.</p>

      <div className="card mt-4 p-4">
        <WheelChart areas={areas} scores={scores} previous={!editing && previous ? previous.scores : undefined} />
        {latestCheckIn && !editing && (
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span>Último check-in: {formatShort(latestCheckIn.date)}</span>
            {previous && <span className="flex items-center gap-1"><span className="inline-block h-2 w-4 border-t-2 border-dashed border-slate-400" /> anterior ({formatShort(previous.date)})</span>}
          </div>
        )}
        {values.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
              <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{avg.toFixed(1)}</div>
              <div className="text-[10px] uppercase text-slate-500">Promedio</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
              <div className="text-2xl">{weakest?.icon}</div>
              <div className="text-[10px] uppercase text-slate-500">Para atender: {weakest?.name}</div>
            </div>
          </div>
        )}
      </div>

      {!editing ? (
        <button className="btn-primary mt-4 w-full py-3" onClick={startEdit} disabled={areas.length < 3}>
          {latestCheckIn ? 'Nuevo check-in' : 'Hacer mi primer check-in'}
        </button>
      ) : (
        <div className="card mt-4 space-y-4 p-4">
          {areas.map((a) => (
            <div key={a.id}>
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">{a.icon} {a.name}</span>
                <span className="font-bold" style={{ color: a.color }}>{draft[a.id]}</span>
              </div>
              <input type="range" min={1} max={10} value={draft[a.id]} onChange={(e) => setDraft({ ...draft, [a.id]: Number(e.target.value) })} className="w-full" style={{ accentColor: a.color }} />
            </div>
          ))}
          <textarea className="input" rows={2} placeholder="Nota opcional: ¿qué explica estos números?" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => setEditing(false)}>Cancelar</button>
            <button
              className="btn-primary flex-1"
              onClick={() => {
                dispatch({ type: 'CHECKIN_ADD', checkIn: { id: uid(), date: todayISO(), scores: draft, note: note.trim() || undefined } });
                setEditing(false);
              }}
            >
              Guardar check-in
            </button>
          </div>
        </div>
      )}

      <SectionTitle>Historial</SectionTitle>
      {history.length === 0 ? <Empty icon="📈" title="Sin check-ins" hint="Tu primer check-in es la línea de base." /> : (
        <ul className="space-y-2">
          {history.map((c, i) => {
            const vals = Object.values(c.scores);
            const a = vals.reduce((x, y) => x + y, 0) / (vals.length || 1);
            const prev = history[i + 1];
            const pv = prev ? Object.values(prev.scores) : [];
            const pa = pv.length ? pv.reduce((x, y) => x + y, 0) / pv.length : undefined;
            const delta = pa !== undefined ? a - pa : undefined;
            return (
              <li key={c.id} className="card flex items-center gap-3 p-3">
                <div className="flex-1">
                  <p className="font-semibold">{formatShort(c.date)}</p>
                  {c.note && <p className="text-xs text-slate-500 dark:text-slate-400">{c.note}</p>}
                </div>
                <div className="text-right">
                  <div className="font-black">{a.toFixed(1)}</div>
                  {delta !== undefined && <div className={`text-xs font-semibold ${delta >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{delta >= 0 ? '+' : ''}{delta.toFixed(1)}</div>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
