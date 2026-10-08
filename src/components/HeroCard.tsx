import { ChevronRight, Coins, Heart, Sparkles } from 'lucide-react';
import { heroLook, levelFor, todaySummary } from '../lib/hero';
import { navigate } from '../lib/router';
import { useStore } from '../store';
import { Statue } from './Statue';

/** Tarjeta compacta del personaje en Hoy: cómo está, qué le falta hoy. */
export function HeroCard() {
  const { state } = useStore();
  const hero = state.hero;
  if (!hero) return null;
  const { done, total, pendingMandatory } = todaySummary(state);
  const name = state.settings.name || 'Artista';
  const nick = state.settings.hero.nickname;
  const dead = hero.status === 'dead';
  const line = dead
    ? `Rota. Misión de regreso: ${hero.revival?.progress ?? 0}/${hero.revival?.required ?? 7} días perfectos.`
    : pendingMandatory.length
      ? `Te falta cumplir algo en ${pendingMandatory.map((s) => s.area.name).join(' y ')}.`
      : total === 0
        ? 'Sin misiones hoy. Agregá hábitos o tareas para que gane oro.'
        : done === total
          ? 'Todo cumplido. Hoy gana oro y vida.'
          : `${done} de ${total} misiones. Seguí así.`;
  return (
    <button data-tour="hero" className="card mt-4 flex w-full items-center gap-3 p-3 transition-colors hover:bg-surface-2/60" onClick={() => navigate({ page: 'hero' })}>
      <Statue look={heroLook(hero)} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">
          {name}
          {nick && <span className="font-normal text-muted"> «{nick}»</span>}
        </span>
        <span className="mt-0.5 flex items-center justify-center gap-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1"><Heart size={12} className={dead ? 'text-danger' : hero.hp < 35 ? 'text-warn' : 'text-accent'} /> {hero.hp}</span>
          <span className="inline-flex items-center gap-1"><Sparkles size={12} /> Nv {levelFor(hero.xp)}</span>
          <span className="inline-flex items-center gap-1"><Coins size={12} /> {hero.gold}</span>
        </span>
        <span className={`mt-1 block text-xs ${pendingMandatory.length || dead ? 'text-warn' : 'text-muted'}`}>{line}</span>
      </span>
      <ChevronRight size={18} className="text-faint" />
    </button>
  );
}
