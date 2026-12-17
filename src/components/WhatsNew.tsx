import { Download, Dumbbell, Footprints, LineChart, ShieldAlert, Sparkles, Timer, Trophy, Volume2, WifiOff } from 'lucide-react';
import { Sheet } from './ui';

export const APP_VERSION = '0.6';

const ITEMS = [
  { icon: Dumbbell, title: 'Rutina con tu plan', text: 'Importá tu plan (Rutina → Importar plan) o pegá la rutina escrita. Cada ejercicio tiene su ficha con instrucciones y su ilustración de inicio y fin (65 ilustrados).' },
  { icon: Timer, title: 'Entrenar serie por serie', text: 'Peso, repeticiones y RIR; descanso automático con lo que sigue y lo que hiciste la vez pasada; temporizador para isométricos; calentamiento de 10 minutos.' },
  { icon: Volume2, title: 'Avisos en el gimnasio', text: 'La pantalla no se apaga y suena una campanita al terminar el descanso (se silencia desde la sesión).' },
  { icon: Trophy, title: 'Récords y sugerencias', text: 'Se festeja cuando superás tu mejor marca, y te sugiere cuándo subir el peso.' },
  { icon: ShieldAlert, title: '"Me dio dolor o adormecimiento"', text: 'Un toque deja el ejercicio en evaluación: sigue en el plan pero no cuenta hasta que lo revises.' },
  { icon: LineChart, title: 'Progreso', text: 'Constancia de 12 semanas, volumen por músculo, cumplimiento, cargas por ejercicio, peso y cintura, y fotos de evolución.' },
  { icon: Footprints, title: 'Pasos', text: 'Meta diaria en Hoy; al llegar se cumple el hábito.' },
  { icon: WifiOff, title: 'Sin señal', text: 'Las imágenes de tu rutina quedan guardadas para verlas sin conexión.' },
  { icon: Download, title: 'Respaldo', text: 'Exportá plan e historial en un archivo; se reimporta sin duplicar.' },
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
