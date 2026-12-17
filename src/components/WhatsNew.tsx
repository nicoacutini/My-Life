import { Play, Sparkles } from 'lucide-react';
import { Sheet } from './ui';

export const APP_VERSION = '0.8';

const ITEMS = [
  { icon: Play, title: 'Ejercicios en movimiento', text: '68 ejercicios ahora se mueven en 3D: el maniquí de mármol hace la repetición completa en la ficha y durante el entrenamiento. Tocá la imagen para ver inicio, movimiento y fin.' },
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
