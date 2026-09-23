import { navigate } from '../lib/router';
import { Review } from './Review';
import { Wheel } from './Wheel';

export function Progress({ tab }: { tab: 'wheel' | 'review' }) {
  return (
    <div>
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
        {(
          [
            ['wheel', 'Rueda de la vida'],
            ['review', 'Revisión semanal'],
          ] as const
        ).map(([t, l]) => (
          <button key={t} onClick={() => navigate({ page: 'progress', tab: t })} className={`rounded-lg py-2 text-sm font-semibold ${tab === t ? 'bg-white shadow dark:bg-slate-800' : 'text-slate-500'}`}>
            {l}
          </button>
        ))}
      </div>
      {tab === 'wheel' ? <Wheel /> : <Review />}
    </div>
  );
}
