import { useEffect, useLayoutEffect, useState } from 'react';
import { useStore } from '../store';

interface Step {
  target: string; // valor de data-tour
  title: string;
  text: string;
}

/** Recorrido guiado de la primera vez: señala cada cosa en la pantalla real, con un toque simulado. */
export function Tour({ onDone }: { onDone: () => void }) {
  const { modules } = useStore();
  const steps: Step[] = [
    ...(modules.hero ? [{ target: 'hero', title: 'Tu personaje', text: 'Cada día gana oro con lo que cumplís y se agrieta con lo que dejás. Tocalo para ver sus misiones y premios.' }] : []),
    { target: 'habits', title: 'Tus misiones de hoy', text: 'Hábitos y tareas del día, agrupados por área. Tocá el círculo para cumplir uno.' },
    { target: 'quickadd', title: 'Agregar rápido', text: 'Tareas, eventos, gastos y notas desde cualquier pantalla.' },
    ...(modules.gym ? [{ target: 'nav-gym', title: 'Tu rutina', text: 'Tu plan de entrenamiento: series, pesos, descansos y cómo venís progresando. Importá tu plan o armalo por días.' }] : []),
    { target: 'nav-areas', title: 'Tus áreas', text: 'Metas, hábitos y tareas de cada área de tu vida.' },
    { target: 'nav-more', title: 'Todo se puede cambiar', text: 'En Más › Ajustes: áreas, personaje, premios, tema y tipografía. Cuando quieras.' },
  ];
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const step = steps[i];

  useLayoutEffect(() => {
    const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
    if (!el) {
      // Si el elemento no está (por ejemplo, sin hábitos hoy), salteamos el paso.
      if (i < steps.length - 1) setI(i + 1);
      else onDone();
      return;
    }
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const measure = () => setRect(el.getBoundingClientRect());
    const t = setTimeout(measure, 350);
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  if (!rect) return null;
  const pad = 8;
  const box = { top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 };
  const below = box.top + box.height + 190 < window.innerHeight;
  const last = i === steps.length - 1;
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Recorrido">
      <div className="tour-hole fade-in absolute rounded-2xl" style={box} />
      <span className="tour-pulse absolute rounded-full" style={{ left: rect.left + rect.width / 2 - 14, top: rect.top + rect.height / 2 - 14 }} aria-hidden="true" />
      <div
        key={i}
        className="sheet-in absolute inset-x-4 mx-auto max-w-sm rounded-2xl border border-line bg-surface p-4 shadow-2xl"
        style={below ? { top: box.top + box.height + 14 } : { bottom: window.innerHeight - box.top + 14 }}
      >
        <p className="eyebrow">{i + 1} de {steps.length}</p>
        <p className="display mt-1 text-xl">{step.title}</p>
        <p className="mt-1 text-sm text-muted">{step.text}</p>
        <div className="mt-3 flex gap-2">
          <button className="btn-ghost px-3 py-1.5 text-xs" onClick={onDone}>Saltar</button>
          <button className="btn-primary flex-1 py-2 text-sm" onClick={() => (last ? onDone() : setI(i + 1))}>{last ? 'Listo' : 'Siguiente'}</button>
        </div>
      </div>
    </div>
  );
}
