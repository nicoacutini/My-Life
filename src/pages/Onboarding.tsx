import { CalendarDays, Leaf, MessageSquareQuote, Sparkles, Timer, Wallet, type LucideIcon } from 'lucide-react';
import { AreaIcon } from '../components/ui';
import { TORSO, areaArt, heroArt } from '../lib/art';
import { useState } from 'react';
import { TEMPLATES } from '../data/templates';
import { DEFAULT_MODULES } from '../lib/storage';
import { useStore } from '../store';
import type { Address, HeroFigure, ModuleFlags } from '../types';

const MODULE_INFO: Array<{ key: keyof ModuleFlags; icon: LucideIcon; title: string; desc: string }> = [
  { key: 'hero', icon: Sparkles, title: 'Tu personaje', desc: 'La escultura que tallás con lo que cumplís: oro si cumplís, grietas si no, premios si sostenés.' },
  { key: 'calendar', icon: CalendarDays, title: 'Agenda', desc: 'Reuniones, turnos y recordatorios con hora.' },
  { key: 'focus', icon: Timer, title: 'Modo enfoque', desc: 'Bloques de trabajo sin distracciones (Pomodoro).' },
  { key: 'quotes', icon: MessageSquareQuote, title: 'Frase del día', desc: 'Una frase corta, elegida según lo que estés trabajando.' },
  { key: 'wellbeing', icon: Leaf, title: 'Bienestar', desc: 'Agua, sueño y energía en una fila, sin vueltas.' },
  { key: 'finance', icon: Wallet, title: 'Finanzas', desc: 'Gastos, ingresos y presupuesto del mes.' },
];

export function Onboarding() {
  const { dispatch } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [address, setAddress] = useState<Address>('m');
  const [figure, setFigure] = useState<HeroFigure | null>(null);
  const chosenFigure: HeroFigure = figure ?? (address === 'f' ? 'her' : 'him');
  const fem = address === 'f';
  const [templateId, setTemplateId] = useState('equilibrio');
  const [enabled, setEnabled] = useState<string[] | null>(null);
  const [withSuggestions, setWithSuggestions] = useState(true);
  const [mods, setMods] = useState<ModuleFlags | null>(null);
  const tpl = TEMPLATES.find((t) => t.id === templateId)!;
  const keys = enabled ?? tpl.areas.filter((a) => !a.optional).map((a) => a.key);
  // Propuesta según las áreas elegidas: si seguís Finanzas, sugerimos el módulo; si seguís Salud, Bienestar.
  const modules: ModuleFlags = mods ?? { ...DEFAULT_MODULES, finance: keys.includes('finanzas'), wellbeing: keys.includes('salud') };

  const finish = () => {
    dispatch({ type: 'APPLY_TEMPLATE', templateId, enabledKeys: keys, withSuggestions });
    dispatch({ type: 'SETTINGS', patch: { name: name.trim(), address, onboarded: true, modules } });
    dispatch({ type: 'HERO_SETTINGS', patch: { figure: chosenFigure } });
    window.location.hash = '#/today';
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      {step === 0 ? (
        <div className="flex flex-1 flex-col">
          <div className="relative -mt-[var(--safe-top)] aspect-[4/3] w-full overflow-hidden">
            <img src={TORSO} alt="" className="h-full w-full object-cover object-center" fetchPriority="high" />
            <div className="absolute inset-x-0 bottom-0 h-1/2" style={{ background: 'linear-gradient(180deg, transparent, var(--c-bg))' }} />
          </div>
          <div className="flex flex-1 flex-col items-center px-6 pb-8">
            <p className="eyebrow">My Life</p>
            <h1 className="mt-2 text-4xl leading-tight">Tu vida, en un solo lugar.</h1>
            <div className="mt-4 h-px w-12 bg-accent/60" />
            <p className="mt-4 max-w-xs text-ink/80">
              Ordená las áreas que importan, ponéles metas, sostené hábitos y mirá cómo vas. Todo a tu manera.
            </p>
            <div className="mt-8 w-full">
              <label className="label">¿Cómo te llamás?</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" autoFocus />
            </div>
            <div className="mt-4 w-full">
              <label className="label">Cómo te nombramos</label>
              <div className="seg grid-cols-2">
                {(
                  [
                    ['m', 'Él'],
                    ['f', 'Ella'],
                  ] as Array<[Address, string]>
                ).map(([a, l]) => (
                  <button key={a} type="button" onClick={() => setAddress(a)} className={`seg-item ${address === a ? 'seg-item-active' : ''}`} aria-pressed={address === a}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1" />
            <button className="btn-primary mt-8 w-full py-3" onClick={() => setStep(1)} disabled={!name.trim()}>
              Empezar
            </button>
          </div>
        </div>
      ) : step === 1 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-7 pb-10 pt-[calc(2rem+var(--safe-top))]">
          <p className="eyebrow fade-in">My Life</p>
          <h1 className="rise mt-6 text-5xl leading-none" style={{ '--i': 1 } as React.CSSProperties}>{name.trim()},</h1>
          <p className="display rise mt-5 text-2xl leading-snug text-ink" style={{ '--i': 3 } as React.CSSProperties}>
            {fem ? 'la' : 'el'} Artista de tu vida.
          </p>
          <p className="display rise mt-3 text-2xl leading-snug text-ink" style={{ '--i': 5 } as React.CSSProperties}>
            {fem ? 'La Escultora' : 'El Escultor'} del arte que aportás al mundo.
          </p>
          <div className="rise mt-6 h-px w-12 bg-accent/60" style={{ '--i': 7 } as React.CSSProperties} />
          <p className="display rise mt-6 text-3xl italic text-accent" style={{ '--i': 8 } as React.CSSProperties}>Emanás lo que sos.</p>
          <div className="flex-1" />
          <button className="btn-primary rise mt-10 w-full py-3" style={{ '--i': 10 } as React.CSSProperties} onClick={() => setStep(2)}>
            Continuar
          </button>
        </div>
      ) : (
      <div className="flex flex-1 flex-col px-5 pb-8 pt-[calc(2rem+var(--safe-top))]">
      <div className="mb-6 flex gap-1">
        {[2, 3, 4, 5].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-accent' : 'bg-line'}`} />
        ))}
      </div>

      {step === 2 && (
        <div className="flex flex-1 flex-col">
          <h1 className="text-3xl">¿Desde qué energía vas a esculpir?</h1>
          <p className="mt-1 text-sm text-muted">Elegí la estatua que vas a trabajar todos los días. Se talla con lo que cumplís y se agrieta con lo que dejás.</p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            {(
              [
                ['him', 'Energía masculina'],
                ['her', 'Energía femenina'],
              ] as Array<[HeroFigure, string]>
            ).map(([f, l]) => (
              <button key={f} type="button" onClick={() => setFigure(f)} className={`${chosenFigure === f ? 'border-accent bg-accent-soft/50' : 'border-line'} card p-3`} aria-pressed={chosenFigure === f}>
                <img src={heroArt(f, 'plain', false)} alt="" className="mx-auto h-44 w-auto rounded-xl object-cover" />
                <span className="mt-2 block text-sm font-semibold">{l}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Después podés cambiarla desde Ajustes.</p>
          <div className="flex-1" />
          <div className="mt-6 flex gap-2">
            <button className="btn-ghost" onClick={() => setStep(1)}>Atrás</button>
            <button className="btn-primary flex-1 py-3" onClick={() => setStep(3)}>Continuar</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-1 flex-col">
          <h1 className="text-3xl">Elegí un punto de partida</h1>
          <p className="mt-1 text-sm text-muted">Después podés cambiar todo desde Ajustes.</p>
          <div className="mt-5 space-y-2">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => { setTemplateId(t.id); setEnabled(null); }}
                className={`card w-full p-4 transition-colors ${templateId === t.id ? 'border-accent bg-accent-soft/40' : ''}`}
              >
                <div className="font-semibold">{t.name}</div>
                <div className="text-sm text-muted">{t.tagline}</div>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {t.areas.filter((a) => !a.optional).map((a) => <AreaIcon key={a.key} icon={a.icon} image={a.image ?? areaArt(a.key)} color={a.color} size="sm" />)}
                </div>
              </button>
            ))}
          </div>
          <div className="mt-6 flex gap-2">
            <button className="btn-ghost" onClick={() => setStep(2)}>Atrás</button>
            <button className="btn-primary flex-1 py-3" onClick={() => setStep(4)}>Continuar</button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="flex flex-1 flex-col">
          <h1 className="text-3xl">Ajustá tus áreas</h1>
          <p className="mt-1 text-sm text-muted">Desactivá las que no apliquen. Podés agregar más después.</p>
          <div className="mt-5 space-y-2">
            {tpl.areas.map((a) => {
              const on = keys.includes(a.key);
              return (
                <button
                  key={a.key}
                  onClick={() => setEnabled(on ? keys.filter((k) => k !== a.key) : [...keys, a.key])}
                  className={`card flex w-full items-center gap-3 p-3 transition ${on ? '' : 'opacity-40'}`}
                >
                  <AreaIcon icon={a.icon} image={a.image ?? areaArt(a.key)} color={a.color} size="md" />
                  <span className="flex-1">
                    <span className="block font-semibold">{a.name}{a.optional && <span className="chip ml-1 bg-surface-2 align-middle text-muted">Opcional</span>}</span>
                    <span className="block text-xs text-muted">{a.description}</span>
                  </span>
                  <span className={`toggle ${on ? 'toggle-on' : ''}`}><span className={`toggle-knob ${on ? 'translate-x-4' : ''}`} /></span>
                </button>
              );
            })}
            {tpl.areas.length === 0 && <p className="card p-4 text-sm text-muted">Vas a crear tus áreas desde Ajustes.</p>}
          </div>
          {tpl.areas.length > 0 && (
            <label className="mt-4 flex items-center gap-3 text-sm">
              <input type="checkbox" checked={withSuggestions} onChange={(e) => setWithSuggestions(e.target.checked)} className="h-5 w-5" />
              Incluir hábitos y metas sugeridas para cada área
            </label>
          )}
          <div className="mt-6 flex gap-2">
            <button className="btn-ghost" onClick={() => setStep(3)}>Atrás</button>
            <button className="btn-primary flex-1 py-3" onClick={() => setStep(5)}>Continuar</button>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="flex flex-1 flex-col">
          <h1 className="text-3xl">¿Qué más querés tener a mano?</h1>
          <p className="mt-1 text-sm text-muted">Nada es obligatorio. Todo se puede prender o apagar después.</p>
          <div className="mt-5 space-y-2">
            {MODULE_INFO.map((m) => {
              const on = modules[m.key];
              return (
                <button key={m.key} onClick={() => setMods({ ...modules, [m.key]: !on })} className={`card flex w-full items-center gap-3 p-3 transition ${on ? '' : 'opacity-50'}`}>
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${on ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-muted'}`}><m.icon size={18} strokeWidth={1.8} /></span>
                  <span className="flex-1">
                    <span className="block font-semibold">{m.title}</span>
                    <span className="block text-xs text-muted">{m.desc}</span>
                  </span>
                  <span className={`toggle ${on ? 'toggle-on' : ''}`}><span className={`toggle-knob ${on ? 'translate-x-4' : ''}`} /></span>
                </button>
              );
            })}
          </div>
          <div className="mt-6 flex gap-2">
            <button className="btn-ghost" onClick={() => setStep(4)}>Atrás</button>
            <button className="btn-primary flex-1 py-3" onClick={finish}>Listo, vamos</button>
          </div>
        </div>
      )}
      </div>
      )}
    </div>
  );
}
