import { Droplets, Minus, Moon, Plus, Zap } from 'lucide-react';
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
  const Stepper = ({ value, onDec, onInc, hit, dec, inc }: { value: string; onDec: () => void; onInc: () => void; hit: boolean; dec: string; inc: string }) => (
    <div className="mt-1 flex items-center gap-1">
      <button className="rounded-full p-1 text-muted hover:bg-surface-2" onClick={onDec} aria-label={dec}><Minus size={12} /></button>
      <span className={`w-9 text-center text-sm font-semibold tabular-nums ${hit ? 'text-accent' : ''}`}>{value}</span>
      <button className="rounded-full bg-surface-2 p-1 text-ink hover:bg-line" onClick={onInc} aria-label={inc}><Plus size={12} /></button>
    </div>
  );
  return (
    <div className="card mt-2 grid grid-cols-3 divide-x divide-line p-2">
      <div className="flex flex-col items-center px-1">
        <span className="eyebrow flex items-center gap-1"><Droplets size={11} /> Agua</span>
        <Stepper value={`${water}/${waterGoal}`} hit={water >= waterGoal} onDec={() => set({ water: Math.max(0, water - 1) })} onInc={() => set({ water: water + 1 })} dec="Menos agua" inc="Más agua" />
      </div>
      <div className="flex flex-col items-center px-1">
        <span className="eyebrow flex items-center gap-1"><Moon size={11} /> Sueño</span>
        <Stepper value={sleep === undefined ? '–' : `${sleep}h`} hit={sleep !== undefined && sleep >= sleepGoal} onDec={() => set({ sleep: Math.max(0, (sleep ?? sleepGoal) - 0.5) })} onInc={() => set({ sleep: Math.min(16, (sleep ?? sleepGoal - 0.5) + 0.5) })} dec="Menos sueño" inc="Más sueño" />
      </div>
      <div className="flex flex-col items-center px-1">
        <span className="eyebrow flex items-center gap-1"><Zap size={11} /> Energía</span>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              onClick={() => set({ energy: n as 1 | 2 | 3 | 4 | 5 })}
              className={`h-4 w-3 rounded-sm transition-colors ${day.energy && n <= day.energy ? 'bg-accent' : 'bg-surface-2'}`}
              aria-label={`Energía ${n}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
