import { Coins, Gift, Heart, Settings as SettingsIcon, Shield, ShoppingBag, Sparkles, Trophy } from 'lucide-react';
import { SHOP_ITEMS } from '../lib/shop';
import { useState } from 'react';
import { Statue } from '../components/Statue';
import { Statue3D } from '../components/Statue3D';
import { AreaIcon, Checkbox, PageHeader, SectionTitle, Sheet } from '../components/ui';
import { formatShort, todayISO } from '../lib/dates';
import { HP_MAX, LOOK_LABEL, heroLook, levelFor, pickOptions, suggestedRewards, todaySummary, xpIntoLevel } from '../lib/hero';
import { navigate } from '../lib/router';
import { useStore } from '../store';
import { useConfirm } from '../components/Confirm';
import type { Reward } from '../types';

export function Hero() {
  const { state, dispatch, areaById } = useStore();
  const hero = state.hero;
  const hs = state.settings.hero;
  const [pickSheet, setPickSheet] = useState(false);
  const [taps, setTaps] = useState(0);
  const { ask } = useConfirm();
  if (!hero) return null;
  const look = heroLook(hero);
  const dead = hero.status === 'dead';
  const name = state.settings.name || 'Artista';
  const level = levelFor(hero.xp);
  const { into, need } = xpIntoLevel(hero.xp);
  const { missions, statuses, done, total } = todaySummary(state);
  const today = todayISO();
  const rewards = hs.rewards;
  const suggestions = hs.suggestions ? suggestedRewards(hs).slice(0, 4) : [];
  const options = pickOptions(hs, hero.xp + hero.pendingPicks);
  const recent = hero.log.slice(-7).reverse();

  const toggle = (m: { id: string; kind: 'habit' | 'task' }) => {
    if (m.kind === 'habit') dispatch({ type: 'HABIT_TOGGLE', id: m.id, date: today });
    else dispatch({ type: 'TASK_TOGGLE', id: m.id });
  };

  const tapLines = ['...', 'Hola.', 'Cada misión cumplida me deja más oro.', 'Si fallás seguido, me agrieto.', 'Tallame bien.'];

  return (
    <div>
      <PageHeader
        title={
          <>
            {name}
            {hs.nickname && <span className="block text-base text-muted">«{hs.nickname}»</span>}
          </>
        }
        subtitle={`${state.settings.address === 'f' ? 'La Artista' : 'El Artista'} de tu vida · ${LOOK_LABEL[look]}`}
        actions={
          <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => navigate({ page: 'settings' })}>
            <SettingsIcon size={14} /> Ajustar personaje
          </button>
        }
      />

      <div className="mt-4">
        {state.settings.hero.figure === 'him' ? (
          <Statue3D look={look} className="-mx-4 h-[min(100vw,440px)]" fallback={<Statue look={look} onTap={() => setTaps((t) => t + 1)} />} onTap={() => setTaps((t) => t + 1)} />
        ) : (
          <Statue look={look} onTap={() => setTaps((t) => t + 1)} />
        )}
        <p className="display mt-3 min-h-5 text-sm italic text-muted">{taps > 0 ? tapLines[taps % tapLines.length] : ''}</p>
      </div>

      {/* Vida, nivel y oro */}
      <div className="card mt-4 p-4">
        <div className="flex items-center justify-center gap-2 text-sm">
          <Heart size={16} className={dead ? 'text-danger' : hero.hp < 35 ? 'text-warn' : 'text-accent'} />
          <span className="font-semibold">Vida</span>
          <span className="tabular-nums text-muted">{hero.hp} / {HP_MAX}</span>
        </div>
        <div className="mx-auto mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${hero.hp}%`, background: dead ? 'var(--c-danger)' : hero.hp < 35 ? 'var(--c-warn)' : 'var(--c-accent-grad)' }} />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="display text-2xl text-accent">{level}</div>
            <div className="eyebrow">Nivel</div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-surface-2"><div className="h-full bg-accent/60" style={{ width: `${(into / need) * 100}%` }} /></div>
          </div>
          <div>
            <div className="display text-2xl text-accent">{hero.gold}</div>
            <div className="eyebrow">Oro</div>
          </div>
          <div>
            <div className="display text-2xl text-accent">{hero.streak}</div>
            <div className="eyebrow">Racha</div>
          </div>
        </div>
      </div>

      {dead && (
        <div className="card mt-3 border-danger/40 bg-danger-soft/40 p-4">
          <p className="display text-xl">La estatua se rompió.</p>
          <p className="mt-1 text-sm text-muted">Fallaste varias veces y perdiste el oro y el nivel. Para volver tenés que ganártelo.</p>
          <p className="mt-3 text-sm font-semibold">Misión de regreso</p>
          <p className="text-sm text-muted">{hero.revival?.required ?? 7} días seguidos cumpliendo el 100% de tus misiones, incluidas todas las áreas obligatorias. Un día flojo y vuelve a cero.</p>
          <div className="mt-3 flex justify-center gap-1.5">
            {Array.from({ length: hero.revival?.required ?? 7 }).map((_, i) => (
              <span key={i} className={`h-3 w-3 rounded-full ${i < (hero.revival?.progress ?? 0) ? 'bg-accent' : 'bg-line'}`} />
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">{hero.revival?.progress ?? 0} de {hero.revival?.required ?? 7}</p>
        </div>
      )}

      {/* Premios pendientes */}
      {hero.pendingSurprise && !dead && (
        <div className="card mt-3 border-accent/50 bg-accent-soft/50 p-4">
          <p className="eyebrow">Premio sorpresa</p>
          <p className="display mt-1 text-xl">{hero.pendingSurprise.title}</p>
          <p className="text-xs text-muted">Por {hero.streak} días seguidos cumpliendo. Es gratis, dátelo.</p>
          <button className="btn-primary mt-3" onClick={() => dispatch({ type: 'HERO_SURPRISE_TAKE' })}><Gift size={14} /> Lo tomo</button>
        </div>
      )}
      {hero.pendingPicks > 0 && !dead && (
        <div className="card mt-3 border-accent/50 p-4">
          <p className="eyebrow">Subiste de nivel</p>
          <p className="mt-1 text-sm">Elegí tu premio. Tenés {hero.pendingPicks} para elegir.</p>
          <button className="btn-primary mt-3" onClick={() => setPickSheet(true)}><Trophy size={14} /> Elegir premio</button>
        </div>
      )}

      {/* Misiones de hoy */}
      <SectionTitle>Misiones de hoy · {done}/{total}</SectionTitle>
      {statuses.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-sm text-muted">Sin misiones hoy. Las misiones son tus hábitos y tareas del día.</p>
      ) : (
        <ul className="space-y-2">
          {statuses.map((s, i) => (
            <li key={s.area.id} className="card rise overflow-hidden" style={{ '--i': i } as React.CSSProperties}>
              <div className="flex items-center gap-3 px-3 py-2.5">
                <AreaIcon icon={s.area.icon} image={s.area.image} color={s.area.color} size="sm" />
                <span className="flex-1 text-sm font-semibold">
                  {s.area.name}
                  {s.mandatory && <span className={`chip ml-1 ${s.failed ? 'bg-warn-soft text-warn' : 'bg-accent-soft text-accent'}`}><Shield size={10} /> Obligatoria</span>}
                </span>
                <span className="text-xs tabular-nums text-muted">{s.done}/{s.total}</span>
              </div>
              {s.total > 0 && (
                <ul className="border-t border-line">
                  {missions.filter((m) => m.areaId === s.area.id).map((m) => (
                    <li key={m.id} className="flex items-center gap-3 px-3 py-2">
                      <Checkbox checked={m.done} onChange={() => toggle(m)} label={m.title} />
                      <span className={`min-w-0 flex-1 truncate text-[15px] ${m.done ? 'text-muted line-through decoration-faint' : ''}`}>{m.title}</span>
                      <span className="text-[11px] text-faint">{m.kind === 'habit' ? 'hábito' : 'tarea'}</span>
                    </li>
                  ))}
                </ul>
              )}
              {s.total === 0 && s.mandatory && <p className="border-t border-line px-3 py-2 text-xs text-muted">Sin misiones hoy en esta área. Agregá un hábito para que cuente.</p>}
            </li>
          ))}
        </ul>
      )}
      {missions.some((m) => !m.areaId) && <p className="mt-2 text-xs text-muted">Las tareas sin área también suman, pero no cuentan para ninguna obligatoria.</p>}

      {/* Premios */}
      <SectionTitle>Tienda · {hero.gold} de oro</SectionTitle>
      <p className="mb-2 text-xs text-muted">Accesorios para tu estatua. Se pierden si se rompe.</p>
      <ul className="card divide-y divide-line">
        {SHOP_ITEMS.map((it) => {
          const owned = (hero.inventory ?? []).includes(it.id);
          const on = (hero.equipped ?? []).includes(it.id);
          const can = !dead && hero.gold >= it.cost;
          return (
            <li key={it.id} className="flex items-center gap-3 px-4 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{it.name}</span>
                <span className="block text-[11px] text-muted">{it.desc}</span>
              </span>
              {owned ? (
                <button className={`${on ? 'btn-primary' : 'btn-ghost'} px-3 py-1.5 text-xs`} onClick={() => dispatch({ type: 'HERO_EQUIP', id: it.id })} aria-pressed={on}>
                  {on ? 'Puesto' : 'Usar'}
                </button>
              ) : (
                <button className={`${can ? 'btn-primary' : 'btn-ghost'} px-3 py-1.5 text-xs`} disabled={!can} onClick={async () => { if (await ask(`¿Comprar "${it.name}" por ${it.cost} de oro?`, { ok: 'Comprar' })) dispatch({ type: 'HERO_BUY', id: it.id, cost: it.cost }); }}>
                  <ShoppingBag size={12} /> {it.cost}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <SectionTitle>Premios · {hero.gold} de oro</SectionTitle>
      {rewards.length === 0 && suggestions.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-sm text-muted">Todavía no hay premios. Cargalos desde Ajustar personaje.</p>
      ) : (
        <ul className="card divide-y divide-line">
          {rewards.map((r) => (
            <RewardRow key={r.id} reward={r} gold={hero.gold} disabled={dead} onClaim={() => dispatch({ type: 'HERO_CLAIM', reward: r })} />
          ))}
          {suggestions.map((r) => (
            <RewardRow key={r.id} reward={r} gold={hero.gold} disabled={dead} suggested onClaim={() => dispatch({ type: 'HERO_CLAIM', reward: r })} />
          ))}
        </ul>
      )}
      {hero.claimed.length > 0 && (
        <p className="mt-2 text-xs text-muted">Último canje: {hero.claimed[0].title}, {formatShort(hero.claimed[0].date)}.</p>
      )}

      {/* Historial */}
      {recent.length > 0 && (
        <>
          <SectionTitle>Últimos días</SectionTitle>
          <ul className="card divide-y divide-line text-sm">
            {recent.map((e) => (
              <li key={e.date} className="flex items-center gap-3 px-4 py-2">
                <span className="w-16 shrink-0 text-xs text-muted">{formatShort(e.date)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block">{e.done}/{e.total} misiones{e.note ? ` · ${e.note}` : ''}</span>
                  {e.failedAreaIds.length > 0 && <span className="block text-xs text-warn">{e.failedAreaIds.map((id) => areaById(id)?.name).filter(Boolean).join(', ')}</span>}
                </span>
                <span className={`shrink-0 text-xs tabular-nums ${e.hpDelta < 0 ? 'text-danger' : e.hpDelta > 0 ? 'text-accent' : 'text-muted'}`}>
                  {e.hpDelta > 0 ? '+' : ''}{e.hpDelta} <Heart size={10} className="inline" />
                </span>
                {e.goldDelta > 0 && <span className="shrink-0 text-xs tabular-nums text-accent">+{e.goldDelta} <Coins size={10} className="inline" /></span>}
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="mt-6 text-xs text-muted">
        <Sparkles size={12} className="inline" /> Cada misión cumplida: +10 de experiencia y +1 de oro. Día completo: +5 de oro y +5 de vida. Un área obligatoria sin cumplir: −15 de vida. Con la vida en cero, la estatua se rompe.
      </p>

      <Sheet open={pickSheet} onClose={() => setPickSheet(false)} title="Elegí tu premio">
        {options.length === 0 ? (
          <p className="text-sm text-muted">Cargá premios o cosas que te gustan en Ajustar personaje para tener de dónde elegir.</p>
        ) : (
          <ul className="space-y-2">
            {options.map((r) => (
              <li key={r.id}>
                <button className="card w-full p-4" onClick={() => { dispatch({ type: 'HERO_PICK', reward: r }); setPickSheet(false); }}>
                  <span className="block font-semibold">{r.title}</span>
                  <span className="block text-xs text-muted">Gratis por subir de nivel</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>
    </div>
  );
}

function RewardRow({ reward, gold, disabled, suggested, onClaim }: { reward: Reward; gold: number; disabled: boolean; suggested?: boolean; onClaim: () => void }) {
  const { ask } = useConfirm();
  const can = !disabled && gold >= reward.cost;
  return (
    <li className="flex items-center gap-3 px-4 py-2.5">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{reward.title}</span>
        {suggested && <span className="block text-[11px] text-muted">Sugerido</span>}
      </span>
      <button className={`${can ? 'btn-primary' : 'btn-ghost'} px-3 py-1.5 text-xs`} disabled={!can} onClick={async () => { if (await ask(`¿Canjear "${reward.title}" por ${reward.cost} de oro?`, { ok: 'Canjear' })) onClaim(); }}>
        <Coins size={12} /> {reward.cost}
      </button>
    </li>
  );
}
