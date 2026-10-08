import { Coins, Heart, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatShort } from '../lib/dates';
import { LOOK_LABEL, heroLook } from '../lib/hero';
import { useStore } from '../store';
import { Sheet } from './ui';
import { Statue } from './Statue';

const SEEN_KEY = 'my-life:hero-seen';

/** Al abrir la app después de un cierre de día: qué pasó con la estatua mientras no estabas. */
export function HeroRecap() {
  const { state, areaById } = useStore();
  const hero = state.hero;
  const [open, setOpen] = useState(false);
  const [since, setSince] = useState<string | null>(null);

  useEffect(() => {
    if (!hero) return;
    let seen: string | null = null;
    try {
      seen = localStorage.getItem(SEEN_KEY);
    } catch {
      /* noop */
    }
    if (!seen) {
      try {
        localStorage.setItem(SEEN_KEY, hero.lastClosed);
      } catch {
        /* noop */
      }
      return;
    }
    if (hero.lastClosed > seen && hero.log.some((e) => e.date > seen!)) {
      setSince(seen);
      setOpen(true);
    }
  }, [hero]);

  if (!hero || !since) return null;
  const events = hero.log.filter((e) => e.date > since).slice(-7);
  const hp = events.reduce((a, e) => a + e.hpDelta, 0);
  const gold = events.reduce((a, e) => a + e.goldDelta, 0);
  const xp = events.reduce((a, e) => a + e.xpDelta, 0);
  const dead = hero.status === 'dead';
  const close = () => {
    try {
      localStorage.setItem(SEEN_KEY, hero.lastClosed);
    } catch {
      /* noop */
    }
    setOpen(false);
  };
  const title = dead ? 'La estatua se rompió' : hp < 0 ? 'La estatua se resintió' : gold > 0 ? 'La estatua ganó oro' : 'Mientras no estabas';
  return (
    <Sheet open={open} onClose={close} title={title}>
      <div className="flex flex-col items-center">
        <Statue look={heroLook(hero)} size="sm" />
        <p className="eyebrow mt-2">{LOOK_LABEL[heroLook(hero)]}</p>
        <div className="mt-3 flex gap-5 text-sm">
          <span className={`inline-flex items-center gap-1 ${hp < 0 ? 'text-danger' : hp > 0 ? 'text-accent' : 'text-muted'}`}><Heart size={14} /> {hp > 0 ? '+' : ''}{hp}</span>
          <span className="inline-flex items-center gap-1 text-accent"><Coins size={14} /> +{gold}</span>
          <span className="inline-flex items-center gap-1 text-muted"><Sparkles size={14} /> +{xp}</span>
        </div>
      </div>
      <ul className="mt-4 divide-y divide-line text-sm">
        {events.map((e) => (
          <li key={e.date} className="flex items-center gap-3 py-2">
            <span className="w-16 shrink-0 text-xs text-muted">{formatShort(e.date)}</span>
            <span className="min-w-0 flex-1">
              <span className="block">{e.done}/{e.total} misiones{e.note ? ` · ${e.note}` : ''}</span>
              {e.failedAreaIds.length > 0 && <span className="block text-xs text-warn">{e.failedAreaIds.map((id) => areaById(id)?.name).filter(Boolean).join(', ')}</span>}
            </span>
            <span className={`shrink-0 text-xs tabular-nums ${e.hpDelta < 0 ? 'text-danger' : e.hpDelta > 0 ? 'text-accent' : 'text-muted'}`}>{e.hpDelta > 0 ? '+' : ''}{e.hpDelta}</span>
          </li>
        ))}
      </ul>
      {dead && <p className="mt-3 text-sm text-muted">Para volver: siete días seguidos cumpliendo todo. Hoy es el primero.</p>}
      <button className="btn-primary mt-4 w-full" onClick={close}>{dead ? 'A tallar de nuevo' : 'Seguir'}</button>
    </Sheet>
  );
}
