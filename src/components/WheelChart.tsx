import type { Area } from '../types';

interface Props {
  areas: Area[];
  scores: Record<string, number>;
  previous?: Record<string, number>;
  size?: number;
}

/** Rueda de la vida: gráfico radar en SVG puro. */
export function WheelChart({ areas, scores, previous, size = 300 }: Props) {
  const n = areas.length;
  if (n < 3) {
    return <p className="text-center text-sm text-slate-500">Necesitás al menos 3 áreas activas para ver la rueda.</p>;
  }
  const c = size / 2;
  const R = size / 2 - 34;
  const angle = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const pt = (i: number, r: number) => [c + Math.cos(angle(i)) * r, c + Math.sin(angle(i)) * r] as const;
  const poly = (vals: Record<string, number>) =>
    areas.map((a, i) => pt(i, ((vals[a.id] ?? 0) / 10) * R).join(',')).join(' ');

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto w-full max-w-[340px]" role="img" aria-label="Rueda de la vida">
      {[2, 4, 6, 8, 10].map((lvl) => (
        <polygon
          key={lvl}
          points={areas.map((_, i) => pt(i, (lvl / 10) * R).join(',')).join(' ')}
          className="fill-none stroke-slate-200 dark:stroke-slate-800"
          strokeWidth={1}
        />
      ))}
      {areas.map((a, i) => {
        const [x, y] = pt(i, R);
        return <line key={a.id} x1={c} y1={c} x2={x} y2={y} className="stroke-slate-200 dark:stroke-slate-800" strokeWidth={1} />;
      })}
      {previous && <polygon points={poly(previous)} className="fill-slate-400/20 stroke-slate-400" strokeWidth={1.5} strokeDasharray="4 3" />}
      <polygon points={poly(scores)} fill="rgba(99,102,241,0.25)" stroke="#6366f1" strokeWidth={2.5} strokeLinejoin="round" />
      {areas.map((a, i) => {
        const [x, y] = pt(i, ((scores[a.id] ?? 0) / 10) * R);
        return <circle key={a.id} cx={x} cy={y} r={4} fill={a.color} stroke="white" strokeWidth={1.5} />;
      })}
      {areas.map((a, i) => {
        const [x, y] = pt(i, R + 20);
        return (
          <text key={a.id} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={16}>
            {a.icon}
          </text>
        );
      })}
    </svg>
  );
}
