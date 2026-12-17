import { useEffect, useState } from 'react';
import { haptic } from '../lib/celebrate';

const LINES = ['Hoy esculpiste en serio.', 'Así se talla una vida.', 'Constancia: el oro de verdad.', 'Un día más en la obra.', 'Lo que hacés, te hace.'];

/** Festejo cuando se completan todas las misiones del día: polvo de oro y una línea corta. */
export function DayComplete({ name, onClose }: { name: string; onClose: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const [line] = useState(() => LINES[new Date().getDate() % LINES.length]);
  const [dust] = useState(() =>
    Array.from({ length: 36 }, () => ({ left: Math.random() * 100, x: (Math.random() - 0.5) * 80, t: 2.2 + Math.random() * 1.8, d: Math.random() * 0.9, s: 3 + Math.random() * 4 })),
  );
  const close = () => {
    setLeaving(true);
    setTimeout(onClose, 400);
  };
  useEffect(() => {
    haptic([40, 60, 40, 60, 90]);
    const t = setTimeout(close, 3400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className={`day-done ${leaving ? 'leaving' : ''}`} onClick={close} role="status" aria-live="polite">
      <div className="dust" aria-hidden="true">
        {dust.map((p, i) => (
          <span key={i} style={{ left: `${p.left}%`, width: p.s, height: p.s, '--x': `${p.x}px`, '--t': `${p.t}s`, '--d': `${p.d}s` } as React.CSSProperties} />
        ))}
      </div>
      <div className="day-done-card px-8 text-center">
        <p className="eyebrow">Día completo</p>
        {name && <p className="display mt-3 text-2xl text-muted">{name},</p>}
        <p className="display mt-1 text-4xl leading-tight">{line}</p>
        <div className="mx-auto mt-5 h-px w-12 bg-accent/70" />
        <p className="mt-4 text-sm text-muted">Tu estatua suma oro esta noche.</p>
      </div>
    </div>
  );
}
