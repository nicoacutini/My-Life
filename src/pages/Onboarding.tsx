import { AreaIcon } from '../components/ui';
import { Olympus } from '../components/Olympus';
import { Statue3D } from '../components/Statue3D';
import { TORSO, areaArt, heroArt } from '../lib/art';
import { useState } from 'react';
import { AREA_CATALOG } from '../data/templates';
import { uid } from '../lib/id';
import { DEFAULT_MODULES } from '../lib/storage';
import { useStore } from '../store';
import type { Area, HeroFigure, ModuleFlags } from '../types';

export function Onboarding() {
  const { dispatch } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [figure, setFigure] = useState<HeroFigure | null>(null);
  const [picked, setPicked] = useState<string[]>(['salud', 'mente', 'carrera']);
  const keys = picked;
  const togglePick = (key: string) => setPicked(keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]);
  // Lo básico: personaje y frase del día. Lo demás se suma después desde Más.
  const modules: ModuleFlags = { ...DEFAULT_MODULES, calendar: false, focus: false, wellbeing: false, finance: false, quotes: true, hero: true, gym: keys.includes('salud') };

  const finish = () => {
    const picks = [
      ...AREA_CATALOG.filter((a) => keys.includes(a.key)).map((a) => ({
        key: a.key,
        mandatory: false,
        area: { id: uid(), name: a.name, icon: a.icon, image: a.image ?? areaArt(a.key), color: a.color, description: a.description, order: 0, enabled: true, tag: a.key.split('-')[0] } as Area,
      })),
    ];
    dispatch({ type: 'SETUP_GAME', templateId: 'equilibrio', picks, withSuggestions: true });
    const chosen: HeroFigure = figure ?? 'him';
    dispatch({ type: 'SETTINGS', patch: { name: name.trim(), address: chosen === 'her' ? 'f' : 'm', onboarded: true, modules } });
    dispatch({ type: 'HERO_SETTINGS', patch: { figure: chosen } });
    window.location.hash = '#/today';
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <Olympus />
      {step === 0 ? (
        <div className="flex flex-1 flex-col pt-[calc(1.5rem+var(--safe-top))]">
          <div className="fade-in flex flex-col items-center px-6">
            <p className="eyebrow on-scene">My Life</p>
            <h1 className="onb-title on-scene mt-2 text-[2.1rem] leading-tight">Tu vida, en un solo lugar.</h1>
          </div>
          <Statue3D look="gold1" className="h-[min(72vw,310px)] w-full" fallback={<img src={TORSO} alt="" className="fade-bottom mx-auto h-[min(72vw,310px)] object-contain" />} />
          <div className="glass rise mx-4 mb-[calc(1rem+var(--safe-bottom))] mt-auto flex flex-col items-center rounded-[1.8rem] px-5 pb-5 pt-4">
            <p className="max-w-xs text-sm text-ink/80">
              Ordená las áreas que importan, ponéles metas, sostené hábitos y mirá cómo vas. Todo a tu manera.
            </p>
            <div className="mt-4 w-full">
              <label className="label">¿Cómo te llamás?</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" autoFocus />
            </div>
            <button className="btn-primary mt-4 w-full py-3" onClick={() => setStep(1)} disabled={!name.trim()}>
              Empezar
            </button>
          </div>
        </div>
      ) : step === 1 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-7 pb-10 pt-[calc(2rem+var(--safe-top))]">
          <p className="eyebrow fade-in">My Life</p>
          <h1 className="onb-title on-scene rise mt-6 text-5xl leading-none" style={{ '--i': 1 } as React.CSSProperties}>{name.trim()},</h1>
          <p className="display on-scene rise mt-5 text-2xl leading-snug text-ink" style={{ '--i': 3 } as React.CSSProperties}>
            Artista de tu vida.
          </p>
          <p className="display on-scene rise mt-3 text-2xl leading-snug text-ink" style={{ '--i': 5 } as React.CSSProperties}>
            Quien esculpe el arte que aportás al mundo.
          </p>
          <div className="rise mt-6 h-px w-12 bg-accent/60" style={{ '--i': 7 } as React.CSSProperties} />
          <p className="display on-scene rise mt-6 text-3xl italic text-[#7d5a1c] dark:text-accent" style={{ '--i': 8 } as React.CSSProperties}>Emanás lo que sos.</p>
          <div className="flex-1" />
          <button className="btn-primary rise mt-10 w-full py-3" style={{ '--i': 10 } as React.CSSProperties} onClick={() => setStep(2)}>
            Continuar
          </button>
        </div>
      ) : (
      <div className="flex flex-1 flex-col px-5 pb-8 pt-[calc(2rem+var(--safe-top))]">
      <div className="mb-6 flex gap-1">
        {[2, 3].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-accent' : 'bg-line'}`} />
        ))}
      </div>

      {step === 2 && (
        <div className="flex flex-1 flex-col">
          <h1 className="onb-title on-scene text-[1.7rem]">¿Desde qué energía vas a esculpir?</h1>
          <p className="on-scene mt-1 text-sm text-muted">Elegí la estatua que vas a trabajar todos los días. Se talla con lo que cumplís y se agrieta con lo que dejás.</p>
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
          <h1 className="onb-title on-scene text-[1.7rem]">¿Por dónde empezás?</h1>
          <p className="on-scene mt-1 text-sm text-muted">Elegí las áreas que vas a trabajar primero. Tres alcanzan; después sumás las que quieras.</p>
          <ul className="mt-6 grid grid-cols-3 gap-x-2 gap-y-4">
            {AREA_CATALOG.map((a, i) => {
              const on = keys.includes(a.key);
              return (
                <li key={a.key}>
                  <button type="button" onClick={() => togglePick(a.key)} className="flex w-full flex-col items-center gap-1.5" aria-pressed={on}>
                    {/* El aro y el medallón flotan juntos: así el aro siempre queda centrado. */}
                    <span className={`flex rounded-full p-0.5 transition ${on ? 'med-float ring-2 ring-accent' : 'opacity-45 grayscale'}`} style={{ '--i': i } as React.CSSProperties}>
                      <AreaIcon icon={a.icon} image={a.image ?? areaArt(a.key)} color={a.color} size="xl" />
                    </span>
                    <span className={`on-scene text-center text-xs font-semibold leading-tight ${on ? 'text-ink' : 'text-muted'}`}>{a.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="flex-1" />
          <p className="on-scene mt-6 text-center text-xs text-muted">Agenda, finanzas, rutina de gimnasio y más se activan cuando quieras, desde Más.</p>
          <div className="mt-4 flex gap-2">
            <button className="btn-ghost" onClick={() => setStep(2)}>Atrás</button>
            <button className="btn-primary flex-1 py-3" onClick={finish} disabled={keys.length === 0}>
              {keys.length === 0 ? 'Elegí al menos una' : 'Listo, vamos'}
            </button>
          </div>
        </div>
      )}
      </div>
      )}
    </div>
  );
}
