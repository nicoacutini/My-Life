import { CalendarDays, Leaf, MessageSquareQuote, Plus, Shield, Sparkles, Timer, Wallet, type LucideIcon } from 'lucide-react';
import { AreaForm } from '../components/forms';
import { AreaIcon, Sheet } from '../components/ui';
import { TORSO, areaArt, heroArt } from '../lib/art';
import { useState } from 'react';
import { AREA_CATALOG, TEMPLATES } from '../data/templates';
import { uid } from '../lib/id';
import { DEFAULT_MODULES } from '../lib/storage';
import { useStore } from '../store';
import type { Area, HeroFigure, ModuleFlags } from '../types';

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
  const [figure, setFigure] = useState<HeroFigure | null>(null);
  const [templateId, setTemplateId] = useState('equilibrio');
  const tplKeys = (id: string) => TEMPLATES.find((t) => t.id === id)!.areas.filter((a) => !a.optional).map((a) => a.key);
  const [picked, setPicked] = useState<string[]>(() => tplKeys('equilibrio'));
  const [mandatory, setMandatory] = useState<string[]>([]);
  const [custom, setCustom] = useState<Area[]>([]);
  const [customSheet, setCustomSheet] = useState(false);
  const [withSuggestions, setWithSuggestions] = useState(true);
  const [mods, setMods] = useState<ModuleFlags | null>(null);
  const keys = picked;
  const togglePick = (key: string) => {
    setPicked(keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]);
    if (keys.includes(key)) setMandatory(mandatory.filter((k) => k !== key));
  };
  const toggleMandatory = (key: string) => setMandatory(mandatory.includes(key) ? mandatory.filter((k) => k !== key) : [...mandatory, key]);
  // Propuesta según las áreas elegidas: si seguís Finanzas, sugerimos el módulo; si seguís Salud, Bienestar.
  const modules: ModuleFlags = mods ?? { ...DEFAULT_MODULES, finance: keys.includes('finanzas'), wellbeing: keys.includes('salud') };

  const finish = () => {
    const picks = [
      ...AREA_CATALOG.filter((a) => keys.includes(a.key)).map((a) => ({
        key: a.key,
        mandatory: mandatory.includes(a.key),
        area: { id: uid(), name: a.name, icon: a.icon, image: a.image ?? areaArt(a.key), color: a.color, description: a.description, order: 0, enabled: true, tag: a.key.split('-')[0] } as Area,
      })),
      ...custom.map((a) => ({ mandatory: mandatory.includes(a.id), area: a })),
    ];
    dispatch({ type: 'SETUP_GAME', templateId, picks, withSuggestions });
    const chosen: HeroFigure = figure ?? 'him';
    dispatch({ type: 'SETTINGS', patch: { name: name.trim(), address: chosen === 'her' ? 'f' : 'm', onboarded: true, modules } });
    dispatch({ type: 'HERO_SETTINGS', patch: { figure: chosen } });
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
            Artista de tu vida.
          </p>
          <p className="display rise mt-3 text-2xl leading-snug text-ink" style={{ '--i': 5 } as React.CSSProperties}>
            Quien esculpe el arte que aportás al mundo.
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
              <button key={f} type="button" onClick={() => setFigure(f)} className={`${figure === f ? 'border-accent bg-accent-soft/50' : 'border-line'} card p-3`} aria-pressed={figure === f}>
                <img src={heroArt(f, 'plain', false)} alt="" className="mx-auto h-44 w-auto rounded-xl object-cover" />
                <span className="mt-2 block text-sm font-semibold">{l}</span>
              </button>
            ))}
          </div>
          <div className="flex-1" />
          <div className="mt-6 flex gap-2">
            <button className="btn-ghost" onClick={() => setStep(1)}>Atrás</button>
            <button className="btn-primary flex-1 py-3" onClick={() => setStep(3)} disabled={!figure}>Continuar</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-1 flex-col">
          <h1 className="text-3xl">Elegí un punto de partida</h1>
          <p className="mt-1 text-sm text-muted">Un conjunto de áreas para arrancar.</p>
          <div className="mt-5 space-y-2">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => { setTemplateId(t.id); setPicked(tplKeys(t.id)); setMandatory([]); }}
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
          <h1 className="text-3xl">Armá tu juego</h1>
          <p className="mt-1 text-sm text-muted">Elegí las áreas que vas a jugar. Marcá como obligatorias las que no se negocian: si un día no cumplís nada en una de ellas, tu estatua pierde vida.</p>
          <div className="mt-5 space-y-2">
            {[...AREA_CATALOG.map((a) => ({ key: a.key, name: a.name, description: a.description, icon: a.icon, image: a.image ?? areaArt(a.key), color: a.color })), ...custom.map((a) => ({ key: a.id, name: a.name, description: a.description ?? 'Área propia', icon: a.icon, image: a.image, color: a.color }))].map((a) => {
              const on = keys.includes(a.key);
              const must = mandatory.includes(a.key);
              return (
                <div key={a.key} className={`card transition ${on ? '' : 'opacity-50'}`}>
                  <button onClick={() => togglePick(a.key)} className="flex w-full items-center gap-3 p-3" aria-pressed={on}>
                    <AreaIcon icon={a.icon} image={a.image} color={a.color} size="md" />
                    <span className="flex-1">
                      <span className="block font-semibold">{a.name}</span>
                      <span className="block text-xs text-muted">{a.description}</span>
                    </span>
                    <span className={`toggle ${on ? 'toggle-on' : ''}`}><span className={`toggle-knob ${on ? 'translate-x-4' : ''}`} /></span>
                  </button>
                  {on && (
                    <div className="border-t border-line px-3 py-2">
                      <button onClick={() => toggleMandatory(a.key)} className={`chip px-3 py-1 ${must ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`} aria-pressed={must}>
                        <Shield size={11} /> {must ? 'Obligatoria' : 'Marcar obligatoria'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <button className="btn-ghost mt-3 w-full" onClick={() => setCustomSheet(true)}><Plus size={14} /> Agregar un área propia</button>
          <label className="mt-4 flex items-center justify-center gap-3 text-sm">
            <input type="checkbox" checked={withSuggestions} onChange={(e) => setWithSuggestions(e.target.checked)} className="h-5 w-5" />
            Incluir hábitos y metas sugeridas
          </label>
          <p className="mt-2 text-xs text-muted">{keys.length} área{keys.length !== 1 ? 's' : ''} · {mandatory.length} obligatoria{mandatory.length !== 1 ? 's' : ''}</p>
          <div className="mt-6 flex gap-2">
            <button className="btn-ghost" onClick={() => setStep(3)}>Atrás</button>
            <button className="btn-primary flex-1 py-3" onClick={() => setStep(5)} disabled={keys.length === 0}>Continuar</button>
          </div>
          <Sheet open={customSheet} onClose={() => setCustomSheet(false)} title="Área propia">
            <AreaForm
              nextOrder={keys.length}
              onSave={(area) => {
                setCustom([...custom, area]);
                setPicked([...keys, area.id]);
                setCustomSheet(false);
              }}
            />
          </Sheet>
        </div>
      )}

      {step === 5 && (
        <div className="flex flex-1 flex-col">
          <h1 className="text-3xl">¿Qué más querés tener a mano?</h1>
          <p className="mt-1 text-sm text-muted">Nada es obligatorio.</p>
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
