import { useEffect, useRef, useState } from 'react';
import { heroArt } from '../lib/art';
import { useStore } from '../store';
import type { HeroLook } from '../lib/hero';

type Effect = 'none' | 'gold' | 'crack';
const effectFor = (from: HeroLook, to: HeroLook): Effect => {
  if (to === 'cracked' || to === 'broken') return 'crack';
  if (to === 'gold1' || to === 'gold2' || from === 'broken' || from === 'cracked') return 'gold';
  return 'none';
};

/** La estatua: flota, respira, se inclina con el celular y cambia de estado a la vista. */
export function Statue({ look, size = 'lg', onTap }: { look: HeroLook; size?: 'sm' | 'lg'; onTap?: () => void }) {
  const { isDark, state } = useStore();
  const figure = state.settings.hero.figure;
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [pop, setPop] = useState(false);
  const [shown, setShown] = useState<HeroLook>(look);
  const [prev, setPrev] = useState<HeroLook | null>(null);
  const [effect, setEffect] = useState<Effect>('none');

  // Cambio de estado: la imagen anterior se desvanece, la nueva entra con brillo de oro o sacudida.
  useEffect(() => {
    if (look === shown) return;
    setPrev(shown);
    setEffect(effectFor(shown, look));
    setShown(look);
    const t = setTimeout(() => {
      setPrev(null);
      setEffect('none');
    }, 1400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [look]);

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
        className={`statue-float relative h-full w-full ${pop ? 'statue-pop' : ''} ${effect === 'crack' ? 'statue-shake' : ''}`}
        style={{ transform: `rotateY(${tilt.x}deg) rotateX(${-tilt.y}deg)`, transition: 'transform 300ms ease-out', transformStyle: 'preserve-3d' }}
      >
        {prev && <img src={heroArt(figure, prev, isDark)} alt="" className="statue-img statue-out absolute inset-0 h-full w-full object-contain" draggable={false} />}
        <img key={figure + shown + (isDark ? 'n' : 'd')} src={heroArt(figure, shown, isDark)} alt="" className={`statue-img h-full w-full object-contain ${prev ? 'statue-in' : ''}`} draggable={false} />
        {effect === 'gold' && <div className="statue-shimmer absolute inset-0" aria-hidden="true" />}
        {effect === 'crack' && <div className="statue-flash absolute inset-0" aria-hidden="true" />}
      </div>
      <div className="statue-shadow absolute inset-x-[22%] -bottom-2 h-3 rounded-full" aria-hidden="true" />
    </div>
  );
}
