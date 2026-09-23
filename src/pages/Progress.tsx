import { navigate } from '../lib/router';
import { Review } from './Review';
import { Wheel } from './Wheel';

export function Progress({ tab }: { tab: 'wheel' | 'review' }) {
  return (
    <div>
      <div className="seg mb-4 grid-cols-2">
        {(
          [
            ['wheel', 'Rueda de la vida'],
            ['review', 'Revisión semanal'],
          ] as const
        ).map(([t, l]) => (
          <button key={t} onClick={() => navigate({ page: 'progress', tab: t })} className={`seg-item ${tab === t ? 'seg-item-active' : ''}`}>
            {l}
          </button>
        ))}
      </div>
      {tab === 'wheel' ? <Wheel /> : <Review />}
    </div>
  );
}
