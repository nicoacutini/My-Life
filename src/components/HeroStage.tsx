import { ChevronRight, Coins, Heart, Sparkles } from 'lucide-react';
import { heroLook, levelFor, todaySummary } from '../lib/hero';
import { navigate } from '../lib/router';
import { useStore } from '../store';
import { Statue } from './Statue';
import { Statue3D } from './Statue3D';

/** El centro de Hoy: tu estatua en 3D flotando en el templo, con vida, nivel y oro. */
export function HeroStage() {
  const { state } = useStore();
  const hero = state.hero;
  if (!hero) return null;
  const look = heroLook(hero);
  const { done, total, pendingMandatory } = todaySummary(state);
  const dead = hero.status === 'dead';
  const late = new Date().getHours() >= 18;
  const line = dead
    ? `Rota. Regreso: ${hero.revival?.progress ?? 0}/${hero.revival?.required ?? 7} días perfectos.`
    : pendingMandatory.length
      ? `${late ? 'En riesgo: ' : ''}falta ${pendingMandatory.map((s) => s.area.name).join(' y ')}${late ? ' antes del cierre' : ''}.`
      : hero.hp < 35
        ? 'Agrietada. Un día completo le devuelve vida.'
        : total === 0
          ? 'Sin misiones hoy.'
          : done === total
            ? 'Todo cumplido. Hoy gana oro.'
            : `${done} de ${total} misiones.`;
  const open = () => navigate({ page: 'hero' });
  const fallback = <Statue look={look} onTap={open} />;
  return (
    <section data-tour="hero" className="relative -mx-4 mt-1 flex flex-col items-center">
      {state.settings.hero.figure === 'him' ? <Statue3D look={look} className="h-[min(64vw,270px)] w-full max-w-md" fallback={fallback} onTap={open} /> : <div className="mt-2">{fallback}</div>}
      <button className="glass relative z-10 -mt-5 flex flex-col items-center rounded-[1.4rem] px-5 py-2 text-xs" onClick={open} aria-label="Ver tu personaje">
        <span className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1"><Heart size={13} className={dead ? 'text-danger' : hero.hp < 35 ? 'text-warn' : 'text-accent'} /> <span className="tabular-nums font-semibold">{hero.hp}</span></span>
          <span className="inline-flex items-center gap-1"><Sparkles size={13} className="text-accent" /> Nv <span className="font-semibold">{levelFor(hero.xp)}</span></span>
          <span className="inline-flex items-center gap-1"><Coins size={13} className="text-accent" /> <span className="tabular-nums font-semibold">{hero.gold}</span></span>
          <ChevronRight size={15} className="-mr-2 text-faint" />
        </span>
        <span className={`mt-0.5 text-[11px] ${pendingMandatory.length || dead ? 'text-warn' : 'text-muted'}`}>{line}</span>
      </button>
    </section>
  );
}
