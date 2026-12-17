import { Dumbbell, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { exerciseByKey } from '../../data/exercises';
import { exerciseArt, hasArt } from '../../lib/art';

/** Con "reducir movimiento" el maniquí queda quieto; el visor igual deja ver el movimiento a pedido. */
const stillPref = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Imagen del ejercicio. Con animación 3D: el maniquí sin fondo, quieto en miniatura y en movimiento
 * cuando se ve grande (`zoom` o `animate`). Si no, alterna inicio y fin. Con `zoom`, al tocarla se amplía.
 */
export function ExerciseImage({ refKey, className = '', zoom = false, animate, name }: { refKey?: string; className?: string; zoom?: boolean; animate?: boolean; name?: string }) {
  const [open, setOpen] = useState(false);
  const def = exerciseByKey(refKey);
  if (!def || def.noImage || !hasArt(def.key)) {
    return (
      <span className={`ex-anim flex items-center justify-center text-faint ${className}`} aria-hidden="true">
        <Dumbbell size={20} strokeWidth={1.5} />
      </span>
    );
  }
  const art = exerciseArt(def.key);
  const moving = (animate ?? zoom) && art.loop && !stillPref();
  const box = art.loop ? 'ex3d' : 'ex-anim';
  const inner = art.loop ? (
    <img src={moving ? art.loop : art.frames[0]} alt="" loading="lazy" decoding="async" />
  ) : (
    <>
      <img src={art.frames[0]} alt="" loading="lazy" decoding="async" />
      <img src={art.frames[1]} alt="" loading="lazy" decoding="async" />
    </>
  );
  if (!zoom) {
    return (
      <span className={`${box} block ${className}`} aria-hidden="true">
        {inner}
      </span>
    );
  }
  return (
    <>
      <button type="button" className={`${box} block ${className}`} onClick={(e) => { e.stopPropagation(); setOpen(true); }} aria-label={`Ampliar imagen de ${name ?? def.name}`}>
        {inner}
      </button>
      {open && <Lightbox refKey={def.key} title={name ?? def.name} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Visor a pantalla completa: inicio y fin, con zoom al tocar. */
export function Lightbox({ refKey, title, onClose }: { refKey: string; title: string; onClose: () => void }) {
  const art = exerciseArt(refKey);
  // Con animación: arranca mostrando el movimiento; Inicio y Fin quedan para mirar la postura quieta.
  const [frame, setFrame] = useState<0 | 1 | 2>(art.loop && !stillPref() ? 2 : 0);
  const src = frame === 2 && art.loop ? art.loop : art.frames[frame === 2 ? 0 : frame];
  const [zoomed, setZoomed] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') setFrame((f) => (f === 0 ? 1 : 0));
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return createPortal(
    <div className="fade-in fixed inset-0 z-[95] flex flex-col bg-[#0f0e0c]/95 text-white" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="flex items-center gap-3 px-4 pb-2 pt-[calc(0.75rem+var(--safe-top))]">
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</p>
        <button className="rounded-full p-2 text-white/80 hover:text-white" onClick={onClose} aria-label="Cerrar" autoFocus>
          <X size={20} />
        </button>
      </div>
      <div className="relative flex flex-1 items-center justify-center overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <img
          src={src}
          alt={`${title}: ${frame === 2 ? 'movimiento completo' : frame === 0 ? 'posición inicial' : 'posición final'}`}
          className="max-h-full max-w-full select-none transition-transform duration-300"
          style={zoomed ? { transform: 'scale(2.2)', transformOrigin: `${zoomed.x}% ${zoomed.y}%` } : undefined}
          onClick={(e) => {
            if (zoomed) return setZoomed(null);
            const r = e.currentTarget.getBoundingClientRect();
            setZoomed({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
          draggable={false}
        />
      </div>
      <div className="px-4 pb-[calc(1rem+var(--safe-bottom))] pt-3" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto flex max-w-xs rounded-full bg-white/10 p-1">
          {(art.loop ? ([['Inicio', 0], ['Movimiento', 2], ['Fin', 1]] as const) : ([['Inicio', 0], ['Fin', 1]] as const)).map(([l, i]) => (
            <button key={l} className={`flex-1 rounded-full py-2 text-sm font-semibold transition ${frame === i ? 'bg-white text-[#1c1a17]' : 'text-white/75'}`} onClick={() => { setFrame(i); setZoomed(null); }} aria-pressed={frame === i}>
              {l}
            </button>
          ))}
        </div>
        <p className="mt-3 text-center text-[11px] text-white/55">{art.credit} Tocá la imagen para acercar.</p>
      </div>
    </div>,
    document.body,
  );
}
