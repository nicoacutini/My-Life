import { useEffect, useRef, useState } from 'react';
import { heroArt } from '../lib/art';
import { useStore } from '../store';
import type { HeroLook } from '../lib/hero';

/** La estatua: flota, respira y se inclina con el celular (o con el mouse). */
export function Statue({ look, size = 'lg', onTap }: { look: HeroLook; size?: 'sm' | 'lg'; onTap?: () => void }) {
  const { isDark, state } = useStore();
  const figure = state.settings.hero.figure;
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [pop, setPop] = useState(false);

  useEffect(() => {
    if (size !== 'lg') return;
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      setTilt({ x: Math.max(-12, Math.min(12, e.gamma / 3)), y: Math.max(-10, Math.min(10, (e.beta - 45) / 4)) });
    };
    const onMouse = (e: MouseEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      setTilt({ x: dx * 14, y: dy * 10 });
    };
    window.addEventListener('deviceorientation', onOrient);
    window.addEventListener('mousemove', onMouse);
    return () => {
      window.removeEventListener('deviceorientation', onOrient);
      window.removeEventListener('mousemove', onMouse);
    };
  }, [size]);

  const dim = size === 'lg' ? 'h-[62vw] max-h-[420px] w-[46vw] max-w-[315px]' : 'h-24 w-[72px]';
  return (
    <div
      ref={ref}
      className={`statue-stage relative mx-auto ${dim}`}
      style={{ perspective: '900px' }}
      onClick={() => {
        setPop(true);
        setTimeout(() => setPop(false), 400);
        onTap?.();
      }}
    >
      <div className="statue-glow absolute inset-x-[10%] top-[8%] bottom-[8%] rounded-full" aria-hidden="true" />
      <div
        className={`statue-float relative h-full w-full ${pop ? 'statue-pop' : ''}`}
        style={{ transform: `rotateY(${tilt.x}deg) rotateX(${-tilt.y}deg)`, transition: 'transform 300ms ease-out', transformStyle: 'preserve-3d' }}
      >
        <img key={figure + look + (isDark ? 'n' : 'd')} src={heroArt(figure, look, isDark)} alt="" className="statue-img fade-in h-full w-full object-contain" draggable={false} />
      </div>
      <div className="statue-shadow absolute inset-x-[22%] -bottom-2 h-3 rounded-full" aria-hidden="true" />
    </div>
  );
}
