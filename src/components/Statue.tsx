import { useEffect, useRef, useState } from 'react';
import { heroArt } from '../lib/art';
import { useStore } from '../store';
import type { HeroLook } from '../lib/hero';

const SHOP_ART = (id: string, dark: boolean) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/art/shop/${id}-${dark ? 'night' : 'day'}.jpg`;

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
  const equipped = size === 'lg' ? (state.hero?.equipped ?? []) : [];
  const has = (id: string) => equipped.includes(id);
  const name = state.settings.name;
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
      if (!r || r.bottom < 0 || r.top > window.innerHeight) return;
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      setTilt({ x: Math.max(-10, Math.min(10, dx * 14)), y: Math.max(-8, Math.min(8, dy * 10)) });
    };
    window.addEventListener('deviceorientation', onOrient);
    window.addEventListener('mousemove', onMouse);
    return () => {
      window.removeEventListener('deviceorientation', onOrient);
      window.removeEventListener('mousemove', onMouse);
    };
  }, [size]);

  const dim = size === 'lg' ? 'h-[62vw] max-h-[420px] w-[46vw] max-w-[315px]' : 'h-24 w-[72px]';
  // Espacio extra debajo cuando hay pedestal o nombre grabado, que sobresalen del escenario.
  const below = has('pedestal') ? 'mb-16' : has('nombre') ? 'mb-9' : '';
  const above = has('columnas') ? 'mt-8' : '';
  return (
    <div
      ref={ref}
      className={`statue-stage relative mx-auto ${dim} ${above} ${below}`}
      onClick={() => {
        setPop(true);
        setTimeout(() => setPop(false), 400);
        onTap?.();
      }}
    >
      {has('columnas') && <img src={SHOP_ART('columnas', isDark)} alt="" className="acc-blend acc-columns absolute inset-x-[-15%] top-[-16%] h-[128%] w-[130%] max-w-none object-contain" aria-hidden="true" />}
      <div className={`statue-glow absolute inset-x-[10%] top-[8%] bottom-[8%] rounded-full ${has('aura') ? 'statue-glow-strong' : ''}`} aria-hidden="true" />
      {has('particulas') && (
        <div className="acc-dust absolute inset-0" aria-hidden="true">
          {Array.from({ length: 18 }).map((_, i) => (
            <span key={i} style={{ left: `${6 + ((i * 37) % 88)}%`, animationDelay: `${(i * 0.55) % 6}s`, animationDuration: `${6 + (i % 4)}s` }} />
          ))}
        </div>
      )}
      {has('pedestal') && <img src={SHOP_ART('pedestal', isDark)} alt="" className="acc-blend acc-pedestal absolute inset-x-[-6%] bottom-[-23%] w-[112%] max-w-none" aria-hidden="true" />}
      <div
        className={`statue-float relative h-full w-full ${pop ? 'statue-pop' : ''} ${effect === 'crack' ? 'statue-shake' : ''}`}
        style={{ transform: `perspective(900px) rotateY(${tilt.x}deg) rotateX(${-tilt.y}deg)`, transition: 'transform 300ms ease-out' }}
      >
        {prev && <img src={heroArt(figure, prev, isDark)} alt="" className="statue-img statue-out absolute inset-0 h-full w-full object-contain" draggable={false} />}
        <img key={figure + shown + (isDark ? 'n' : 'd')} src={heroArt(figure, shown, isDark)} alt="" className={`statue-img h-full w-full object-contain ${prev ? 'statue-in' : ''}`} draggable={false} />
        {effect === 'gold' && <div className="statue-shimmer absolute inset-0" aria-hidden="true" />}
        {effect === 'crack' && <div className="statue-flash absolute inset-0" aria-hidden="true" />}
      </div>
      {!has('pedestal') && <div className="statue-shadow absolute inset-x-[22%] -bottom-2 h-3 rounded-full" aria-hidden="true" />}
      {has('nombre') && name && (
        <p className={`acc-name display absolute truncate text-center text-accent ${has('pedestal') ? 'inset-x-[14%] bottom-[-13%] text-base tracking-[0.16em]' : 'inset-x-0 -bottom-9 text-lg tracking-[0.2em]'}`}>{name.toUpperCase()}</p>
      )}
    </div>
  );
}
