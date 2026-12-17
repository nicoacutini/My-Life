import { Gem, Landmark, LineChart, Sparkles, Timer } from 'lucide-react';
import { Sheet } from './ui';

export const APP_VERSION = '0.7';

const ITEMS = [
  { icon: Landmark, title: 'Bienvenido al Olimpo', text: 'La app ahora vive en un templo de mármol renderizado en 3D: de día con el sol al fondo de la columnata, de noche con la luna y braseros de oro.' },
  { icon: Sparkles, title: 'Tu estatua en 3D', text: 'En Hoy y en tu personaje: un busto de mármol real que girás con el dedo. Cuando avanzás le aparecen vetas de oro; si la descuidás, grietas.' },
  { icon: Gem, title: 'Vidrio y oro', text: 'Tarjetas de vidrio esmerilado con profundidad, barras de oro líquido y hábitos que se cumplen como monedas.' },
  { icon: Timer, title: 'En el gimnasio', text: 'El descanso muestra lo que hiciste la vez pasada; cardio y planchas por tiempo; 69 ejercicios ilustrados y fichas con instrucciones.' },
  { icon: LineChart, title: 'Peso y cintura', text: 'En Rutina → Progreso, con la tendencia de las últimas semanas.' },
];

/** Lo nuevo de esta versión: aparece una vez a quien ya usaba la app. */
export function WhatsNew({ onClose }: { onClose: () => void }) {
  return (
    <Sheet open onClose={onClose} title="Novedades">
      <div className="text-left">
        <p className="flex items-center gap-2 text-sm text-muted"><Sparkles size={15} className="text-accent" /> My Life {APP_VERSION}</p>
        <ul className="mt-4 space-y-3">
          {ITEMS.map((it) => (
            <li key={it.title} className="flex gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><it.icon size={17} /></span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{it.title}</span>
                <span className="block text-xs text-muted">{it.text}</span>
              </span>
            </li>
          ))}
        </ul>
        <button className="btn-primary mt-5 w-full py-3" onClick={onClose}>Entendido</button>
      </div>
    </Sheet>
  );
}
