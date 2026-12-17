// Gráficos chicos y sobrios: una serie en oro (validado para croma y contraste en día y noche),
// grilla de una línea, tooltip al tocar o pasar el puntero y tabla como alternativa.
import { useId, useMemo, useRef, useState } from 'react';

const W = 320;

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * p;
}

const fmt = (v: number) => (v >= 10000 ? `${Math.round(v / 1000)}K` : Math.round(v * 10) / 10).toLocaleString('es-AR');

export interface Point {
  label: string;
  value: number;
  /** Texto extra para el tooltip y la tabla. */
  note?: string;
}

/** Línea de progresión (una serie). */
export function LineChart({ points, unit, height = 150, label }: { points: Point[]; unit: string; height?: number; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const gid = useId();
  const pad = { l: 34, r: 14, t: 14, b: 22 };
  const H = height;
  const vals = points.map((p) => p.value);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  // Escala ajustada a los datos (sin arrancar en 0): una mejora de 2,5 kg o de 1 kg de peso corporal se tiene que ver.
  const span = Math.max(hi - lo, Math.max(1, hi * 0.02));
  const step = niceMax(span / 2);
  const yMin = Math.max(0, Math.floor((lo - span * 0.15) / step) * step);
  const yMax = Math.ceil((hi + span * 0.15) / step) * step;
  const x = (i: number) => (points.length === 1 ? (pad.l + W - pad.r) / 2 : pad.l + (i * (W - pad.l - pad.r)) / (points.length - 1));
  const y = (v: number) => pad.t + (1 - (v - yMin) / (yMax - yMin || 1)) * (H - pad.t - pad.b);
  const ticks = [yMin, (yMin + yMax) / 2, yMax];
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const area = `${path} L${x(points.length - 1).toFixed(1)},${H - pad.b} L${x(0).toFixed(1)},${H - pad.b} Z`;
  const last = points.length - 1;

  const onMove = (clientX: number) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return;
    const px = ((clientX - r.left) / r.width) * W;
    let best = 0;
    points.forEach((_, i) => {
      if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    });
    setHover(best);
  };

  if (!points.length) return null;
  const h = hover !== null ? points[hover] : null;
  return (
    <figure className="m-0">
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full touch-pan-y"
          role="img"
          aria-label={`${label}: ${points.map((p) => `${p.label} ${fmt(p.value)} ${unit}`).join(', ')}`}
          onPointerMove={(e) => onMove(e.clientX)}
          onPointerDown={(e) => onMove(e.clientX)}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--c-chart)" stopOpacity="0.14" />
              <stop offset="1" stopColor="var(--c-chart)" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {ticks.map((t, i) => (
            <g key={i}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--c-line)" strokeWidth={1} />
              <text x={pad.l - 6} y={y(t) + 3.5} textAnchor="end" fontSize="9.5" fill="var(--c-muted)" className="tabular-nums">{fmt(t)}</text>
            </g>
          ))}
          {points.length > 1 && <path d={area} fill={`url(#${gid})`} />}
          {points.length > 1 && <path d={path} fill="none" stroke="var(--c-chart)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
          {h !== null && hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="var(--c-faint)" strokeWidth={1} />}
          {points.map((p, i) => (
            <circle key={i} cx={x(i)} cy={y(p.value)} r={i === last || i === hover ? 4.5 : 3} fill="var(--c-chart)" stroke="var(--c-surface)" strokeWidth={2} />
          ))}
          <text x={x(0)} y={H - 6} fontSize="9.5" fill="var(--c-muted)" textAnchor={points.length === 1 ? 'middle' : 'start'}>{points[0].label}</text>
          {points.length > 1 && <text x={x(last)} y={H - 6} fontSize="9.5" fill="var(--c-muted)" textAnchor="end">{points[last].label}</text>}
          {hover === null && (
            <text
              x={Math.min(x(last), W - pad.r) - 6}
              // Si la línea baja hacia el último punto, la etiqueta va debajo para no taparla.
              y={last > 0 && points[last - 1].value > points[last].value && y(points[last].value) + 18 < H - pad.b ? y(points[last].value) + 17 : y(points[last].value) - 9}
              fontSize="11"
              fontWeight={600}
              fill="var(--c-ink)"
              stroke="var(--c-surface)"
              strokeWidth={3}
              paintOrder="stroke"
              textAnchor="end"
            >
              {fmt(points[last].value)} {unit}
            </text>
          )}
        </svg>
        {h && hover !== null && (
          <div className="pointer-events-none absolute top-0 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs shadow-md" style={{ left: `${Math.min(70, Math.max(0, (x(hover) / W) * 100 - 15))}%` }}>
            <p className="font-semibold tabular-nums">{fmt(h.value)} {unit}</p>
            <p className="text-muted">{h.label}{h.note ? ` · ${h.note}` : ''}</p>
          </div>
        )}
      </div>
      <TableToggle open={table} onToggle={() => setTable(!table)} />
      {table && <DataTable rows={points} unit={unit} />}
    </figure>
  );
}

/** Columnas (una serie), con línea de meta opcional. */
export function ColumnChart({ bars, unit, goal, goalLabel, height = 140, label }: { bars: Point[]; unit: string; goal?: number; goalLabel?: string; height?: number; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const pad = { l: 34, r: 10, t: 16, b: 22 };
  const H = height;
  const max = niceMax(Math.max(goal ?? 0, ...bars.map((b) => b.value)) * 1.05);
  const band = (W - pad.l - pad.r) / Math.max(1, bars.length);
  const bw = Math.min(24, band * 0.62);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const base = H - pad.b;
  const h = hover !== null ? bars[hover] : null;
  return (
    <figure className="m-0">
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`${label}: ${bars.map((b) => `${b.label} ${fmt(b.value)}`).join(', ')}`} onPointerLeave={() => setHover(null)}>
          {[0, max / 2, max].map((t, i) => (
            <g key={i}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--c-line)" strokeWidth={1} />
              <text x={pad.l - 6} y={y(t) + 3.5} textAnchor="end" fontSize="9.5" fill="var(--c-muted)">{fmt(t)}</text>
            </g>
          ))}
          {bars.map((b, i) => {
            const cx = pad.l + band * i + band / 2;
            const top = y(b.value);
            const r = Math.min(4, (base - top) / 2);
            const d = b.value > 0 ? `M${cx - bw / 2},${base} L${cx - bw / 2},${top + r} Q${cx - bw / 2},${top} ${cx - bw / 2 + r},${top} L${cx + bw / 2 - r},${top} Q${cx + bw / 2},${top} ${cx + bw / 2},${top + r} L${cx + bw / 2},${base} Z` : '';
            return (
              <g key={i} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
                <rect x={cx - band / 2} y={pad.t} width={band} height={base - pad.t} fill="transparent" />
                {d && <path d={d} fill="var(--c-chart)" opacity={hover === null || hover === i ? 1 : 0.55} />}
                <text x={cx} y={H - 6} fontSize="9.5" fill="var(--c-muted)" textAnchor="middle">{b.label}</text>
              </g>
            );
          })}
          {goal !== undefined && (
            <g>
              <line x1={pad.l} x2={W - pad.r} y1={y(goal)} y2={y(goal)} stroke="var(--c-muted)" strokeWidth={1.5} strokeDasharray="6 4" />
              <text x={W - pad.r} y={y(goal) - 4} fontSize="9.5" fill="var(--c-muted)" textAnchor="end">{goalLabel ?? 'Meta'} {fmt(goal)}</text>
            </g>
          )}
        </svg>
        {h && hover !== null && (
          <div className="pointer-events-none absolute top-0 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs shadow-md" style={{ left: `${Math.min(68, Math.max(0, ((pad.l + band * hover) / W) * 100 - 10))}%` }}>
            <p className="font-semibold tabular-nums">{h.value ? `${fmt(h.value)} ${unit}` : 'Sin dato'}</p>
            <p className="text-muted">{h.note ?? h.label}</p>
          </div>
        )}
      </div>
      <TableToggle open={table} onToggle={() => setTable(!table)} />
      {table && <DataTable rows={bars} unit={unit} />}
    </figure>
  );
}

/** Barras horizontales con el valor en la punta (cada fila es una categoría). */
export function BarList({ rows, unit, max: forcedMax }: { rows: Array<{ label: string; value: number; note?: string }>; unit: string; max?: number }) {
  const max = forcedMax ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[6.5rem_1fr] items-center gap-3">
          <span className="truncate text-sm text-ink/85" title={r.note}>{r.label}</span>
          <span className="flex items-center gap-2">
            <span className="h-[10px] rounded-r-[4px] bg-[var(--c-chart)]" style={{ width: `${Math.max(r.value ? 2 : 0, (r.value / max) * 78)}%` }} />
            <span className="shrink-0 text-xs font-semibold tabular-nums">{fmt(r.value)}{unit ? ` ${unit}` : ''}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function TableToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button className="mt-1 text-[11px] text-muted underline-offset-2 hover:underline" onClick={onToggle} aria-expanded={open}>
      {open ? 'Ocultar tabla' : 'Ver como tabla'}
    </button>
  );
}

function DataTable({ rows, unit }: { rows: Point[]; unit: string }) {
  const r = useMemo(() => rows.slice().reverse(), [rows]);
  return (
    <table className="mt-2 w-full text-left text-xs">
      <tbody className="divide-y divide-line">
        {r.map((p, i) => (
          <tr key={i}>
            <td className="py-1.5 text-muted">{p.label}</td>
            <td className="py-1.5 text-right font-semibold tabular-nums">{p.value ? `${fmt(p.value)} ${unit}` : '—'}</td>
            {p.note !== undefined && <td className="py-1.5 pl-3 text-muted">{p.note}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Constancia: una celda por día (filas = días de la semana, columnas = semanas). Un tono, de claro a intenso. */
export function Heatmap({ weeks, label }: { weeks: Array<Array<{ date: string; level: 0 | 1 | 2 | 3; note: string } | null>>; label: string }) {
  const [hover, setHover] = useState<{ note: string; date: string } | null>(null);
  const [table, setTable] = useState(false);
  const rows = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const fill = ['var(--c-line)', 'var(--c-heat-1)', 'var(--c-heat-2)', 'var(--c-heat-3)'];
  const days = weeks.flat().filter((d): d is NonNullable<typeof d> => !!d);
  return (
    <figure className="m-0">
      <div className="flex gap-2" role="img" aria-label={`${label}: ${days.filter((d) => d.level).length} días entrenados en ${weeks.length} semanas`}>
        <div className="grid grid-rows-7 gap-[3px] pt-[1px] text-[9px] leading-[16px] text-muted">
          {rows.map((r) => <span key={r} className="h-4">{r}</span>)}
        </div>
        <div className="flex flex-1 justify-between gap-[3px]" onPointerLeave={() => setHover(null)}>
          {weeks.map((w, i) => (
            <div key={i} className="grid grid-rows-7 gap-[3px]">
              {w.map((d, j) =>
                d ? (
                  <span
                    key={j}
                    className="block h-4 w-4 rounded-[4px] outline-offset-1"
                    style={{ background: fill[d.level], outline: hover?.date === d.date ? '2px solid var(--c-ink)' : undefined }}
                    onPointerEnter={() => setHover(d)}
                    onPointerDown={() => setHover(d)}
                  />
                ) : (
                  <span key={j} className="block h-4 w-4" />
                ),
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
        <span>{hover ? <><span className="font-semibold text-ink">{hover.note}</span> · {hover.date}</> : 'Tocá un día para ver el detalle'}</span>
        <span className="flex items-center gap-1">
          Menos {fill.map((f, i) => <span key={i} className="inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: f }} />)} Más
        </span>
      </div>
      <TableToggle open={table} onToggle={() => setTable(!table)} />
      {table && (
        <table className="mt-2 w-full text-left text-xs">
          <tbody className="divide-y divide-line">
            {days.filter((d) => d.level).reverse().map((d) => (
              <tr key={d.date}>
                <td className="py-1.5 text-muted">{d.date}</td>
                <td className="py-1.5 text-right">{d.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </figure>
  );
}
