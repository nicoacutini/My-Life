import { useState } from 'react';
import { TEMPLATES } from '../data/templates';
import { useStore } from '../store';

export function Onboarding() {
  const { dispatch } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [templateId, setTemplateId] = useState('equilibrio');
  const [enabled, setEnabled] = useState<string[] | null>(null);
  const [withSuggestions, setWithSuggestions] = useState(true);
  const tpl = TEMPLATES.find((t) => t.id === templateId)!;
  const keys = enabled ?? tpl.areas.map((a) => a.key);

  const finish = () => {
    dispatch({ type: 'APPLY_TEMPLATE', templateId, enabledKeys: keys, withSuggestions });
    dispatch({ type: 'SETTINGS', patch: { name: name.trim(), onboarded: true } });
    window.location.hash = '#/today';
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-[calc(2rem+var(--safe-top))]">
      <div className="mb-6 flex gap-1">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-800'}`} />
        ))}
      </div>

      {step === 0 && (
        <div className="flex flex-1 flex-col">
          <div className="mb-6 text-5xl">🧭</div>
          <h1 className="text-3xl font-black leading-tight">Tu vida, en un solo lugar.</h1>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            Life OS te ayuda a ver todas las áreas fundamentales de tu vida, ponerles metas, sostener hábitos y revisar cómo vas.
            Todo se adapta a vos: las áreas, los hábitos y el ritmo los definís vos.
          </p>
          <div className="mt-8">
            <label className="label">¿Cómo te llamás?</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" autoFocus />
          </div>
          <div className="flex-1" />
          <button className="btn-primary w-full py-3" onClick={() => setStep(1)}>
            Empezar
          </button>
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-1 flex-col">
          <h1 className="text-2xl font-black">Elegí un punto de partida</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Después podés cambiar todo desde Ajustes.</p>
          <div className="mt-5 space-y-2">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => { setTemplateId(t.id); setEnabled(null); }}
                className={`card w-full p-4 text-left ${templateId === t.id ? 'ring-2 ring-indigo-500' : ''}`}
              >
                <div className="font-bold">{t.name}</div>
                <div className="text-sm text-slate-500 dark:text-slate-400">{t.tagline}</div>
                <div className="mt-2 text-lg tracking-wider">{t.areas.map((a) => a.icon).join(' ')}</div>
              </button>
            ))}
          </div>
          <div className="mt-6 flex gap-2">
            <button className="btn-ghost" onClick={() => setStep(0)}>Atrás</button>
            <button className="btn-primary flex-1 py-3" onClick={() => setStep(2)}>Continuar</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-1 flex-col">
          <h1 className="text-2xl font-black">Ajustá tus áreas</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Desactivá las que no apliquen. Podés agregar más después.</p>
          <div className="mt-5 space-y-2">
            {tpl.areas.map((a) => {
              const on = keys.includes(a.key);
              return (
                <button
                  key={a.key}
                  onClick={() => setEnabled(on ? keys.filter((k) => k !== a.key) : [...keys, a.key])}
                  className={`card flex w-full items-center gap-3 p-3 text-left transition ${on ? '' : 'opacity-40'}`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl text-xl" style={{ backgroundColor: `${a.color}22` }}>{a.icon}</span>
                  <span className="flex-1">
                    <span className="block font-semibold">{a.name}</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">{a.description}</span>
                  </span>
                  <span className={`h-5 w-9 rounded-full p-0.5 transition ${on ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'}`}>
                    <span className={`block h-4 w-4 rounded-full bg-white transition ${on ? 'translate-x-4' : ''}`} />
                  </span>
                </button>
              );
            })}
            {tpl.areas.length === 0 && <p className="card p-4 text-sm text-slate-500">Vas a crear tus áreas desde Ajustes.</p>}
          </div>
          {tpl.areas.length > 0 && (
            <label className="mt-4 flex items-center gap-3 text-sm">
              <input type="checkbox" checked={withSuggestions} onChange={(e) => setWithSuggestions(e.target.checked)} className="h-5 w-5" />
              Incluir hábitos y metas sugeridas para cada área
            </label>
          )}
          <div className="mt-6 flex gap-2">
            <button className="btn-ghost" onClick={() => setStep(1)}>Atrás</button>
            <button className="btn-primary flex-1 py-3" onClick={finish}>Listo, vamos</button>
          </div>
        </div>
      )}
    </div>
  );
}
