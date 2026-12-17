import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { HeroLook } from '../lib/hero';
import { useStore } from '../store';
import type { StatueScene } from './three/statueScene';

const B = import.meta.env.BASE_URL.replace(/\/$/, '');

function webgl(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * La estatua en 3D real: se gira con el dedo, flota y cambia de estado (oro, grietas) en vivo.
 * three.js se carga recién cuando hace falta; sin WebGL se muestra la estatua de siempre.
 */
export function Statue3D({ look, className = '', fallback, onTap }: { look: HeroLook; className?: string; fallback: ReactNode; onTap?: () => void }) {
  const { isDark } = useStore();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<StatueScene | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>(() => (webgl() ? 'loading' : 'failed'));
  const moved = useRef(0);

  useEffect(() => {
    if (state === 'failed' || !canvas.current) return;
    let alive = true;
    let io: IntersectionObserver | undefined;
    const el = canvas.current;
    const onResize = () => scene.current?.resize();
    const onVis = () => {
      if (document.visibilityState !== 'visible') scene.current?.stop();
    };
    import('./three/statueScene')
      .then(({ StatueScene }) => {
        if (!alive) return;
        const s = new StatueScene(el, `${B}/art/3d/busto.glb`, look, isDark);
        scene.current = s;
        return s.ready.then(() => {
          if (!alive) return;
          setState('ready');
          // Solo anima cuando se ve: ahorra batería.
          io = new IntersectionObserver(([e]) => (e.isIntersecting && document.visibilityState === 'visible' ? s.start() : s.stop()), { threshold: 0.05 });
          io.observe(el);
        });
      })
      .catch(() => alive && setState('failed'));
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      alive = false;
      io?.disconnect();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      scene.current?.dispose();
      scene.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => scene.current?.setLook(look), [look]);
  useEffect(() => scene.current?.setDark(isDark), [isDark]);

  if (state === 'failed') return <>{fallback}</>;
  return (
    <div className={`statue3d relative ${className}`}>
      <div className="statue3d-halo" aria-hidden="true" />
      <canvas
        ref={canvas}
        className={`relative h-full w-full touch-pan-y transition-opacity duration-700 ${state === 'ready' ? 'opacity-100' : 'opacity-0'}`}
        role="img"
        aria-label="Tu estatua en 3D. Deslizá para girarla."
        onPointerDown={(e) => {
          moved.current = 0;
          scene.current?.pointerDown(e.clientX);
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          moved.current += Math.abs(e.movementX);
          scene.current?.pointerMove(e.clientX);
        }}
        onPointerUp={() => {
          scene.current?.pointerUp();
          if (moved.current < 6) onTap?.();
        }}
        onPointerCancel={() => scene.current?.pointerUp()}
      />
      {state === 'loading' && <div className="statue3d-loading absolute inset-0" aria-hidden="true" />}
      <div className="statue3d-base" aria-hidden="true" />
    </div>
  );
}
