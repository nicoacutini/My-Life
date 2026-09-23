import { Minus, Plus } from 'lucide-react';
import { useStore } from '../store';
import type { WellbeingDay } from '../types';

/** Bienestar del día en una sola fila discreta: agua, sueño y energía. */
export function WellbeingRow({ date }: { date: string }) {
  const { state, dispatch } = useStore();
  const day = state.wellbeing[date] ?? {};
  const { waterGoal, sleepGoal } = state.settings.wellbeing;
  const set = (patch: Partial<WellbeingDay>) => dispatch({ type: 'WELLBEING_SET', date, patch });
  const water = day.water ?? 0;
  const sleep = day.sleep;
  return (
    <div className="card mt-2 grid grid-cols-3 divide-x divide-slate-100 p-2 dark:divide-slate-800">
      <div className="flex flex-col items-center px-1">
        <span className="text-[10px] font-semibold uppercase text-slate-500">💧 Agua</span>
        <div className="mt-1 flex items-center gap-1">
          <button className="rounded-full bg-slate-100 p-1 dark:bg-slate-800" onClick={() => set({ water: Math.max(0, water - 1) })} aria-label="Menos agua"><Minus size={12} /></button>
          <span className={`w-9 text-center text-sm font-bold tabular-nums ${water >= waterGoal ? 'text-cyan-600 dark:text-cyan-400' : ''}`}>{water}/{waterGoal}</span>
          <button className="rounded-full bg-cyan-100 p-1 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300" onClick={() => set({ water: water + 1 })} aria-label="Más agua"><Plus size={12} /></button>
        </div>
      </div>
      <div className="flex flex-col items-center px-1">
        <span className="text-[10px] font-semibold uppercase text-slate-500">😴 Sueño</span>
        <div className="mt-1 flex items-center gap-1">
          <button className="rounded-full bg-slate-100 p-1 dark:bg-slate-800" onClick={() => set({ sleep: Math.max(0, (sleep ?? sleepGoal) - 0.5) })} aria-label="Menos sueño"><Minus size={12} /></button>
          <span className={`w-9 text-center text-sm font-bold tabular-nums ${sleep !== undefined && sleep >= sleepGoal ? 'text-violet-600 dark:text-violet-400' : ''}`}>{sleep === undefined ? '–' : `${sleep}h`}</span>
          <button className="rounded-full bg-violet-100 p-1 text-violet-700 dark:bg-violet-950 dark:text-violet-300" onClick={() => set({ sleep: Math.min(16, (sleep ?? sleepGoal - 0.5) + 0.5) })} aria-label="Más sueño"><Plus size={12} /></button>
        </div>
      </div>
      <div className="flex flex-col items-center px-1">
        <span className="text-[10px] font-semibold uppercase text-slate-500">⚡ Energía</span>
        <div className="mt-1.5 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              onClick={() => set({ energy: n as 1 | 2 | 3 | 4 | 5 })}
              className={`h-4 w-3 rounded-sm transition ${day.energy && n <= day.energy ? 'bg-amber-400' : 'bg-slate-200 dark:bg-slate-700'}`}
              aria-label={`Energía ${n}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
