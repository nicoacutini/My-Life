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
    return <p className="text-center text-sm text-muted">Necesitás al menos 3 áreas activas para ver la rueda.</p>;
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
        <polygon key={lvl} points={areas.map((_, i) => pt(i, (lvl / 10) * R).join(',')).join(' ')} className="fill-none stroke-line" strokeWidth={1} />
      ))}
      {areas.map((a, i) => {
        const [x, y] = pt(i, R);
        return <line key={a.id} x1={c} y1={c} x2={x} y2={y} className="stroke-line" strokeWidth={1} />;
      })}
      {previous && <polygon points={poly(previous)} className="fill-faint/15 stroke-faint" strokeWidth={1.5} strokeDasharray="4 3" />}
      <polygon points={poly(scores)} fill="var(--c-accent)" fillOpacity={0.16} stroke="var(--c-accent)" strokeWidth={2} strokeLinejoin="round" />
      {areas.map((a, i) => {
        const [x, y] = pt(i, ((scores[a.id] ?? 0) / 10) * R);
        return <circle key={a.id} cx={x} cy={y} r={4} fill="var(--c-accent)" stroke="var(--c-surface)" strokeWidth={1.5} />;
      })}
      {areas.map((a, i) => {
        const [x, y] = pt(i, R + 20);
        return (
          <text key={a.id} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={15}>
            {a.icon}
          </text>
        );
      })}
    </svg>
  );
}
