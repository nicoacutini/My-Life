import { CalendarDays, ChevronRight, Download, Dumbbell, Leaf, MessageSquareQuote, Moon, Settings as SettingsIcon, Sparkles, Sun, Timer, Wallet, type LucideIcon } from 'lucide-react';
import { PageHeader } from '../components/ui';
import { navigate, type Route } from '../lib/router';
import { exportJSON } from '../lib/storage';
import { useStore } from '../store';
import type { ModuleFlags } from '../types';

const MODULES: Array<{ key: keyof ModuleFlags; icon: LucideIcon; title: string; desc: string; to?: Route }> = [
  { key: 'hero', icon: Sparkles, title: 'Tu personaje', desc: 'La escultura que tallás con lo que cumplís: oro si cumplís, grietas si no.', to: { page: 'hero' } },
  { key: 'gym', icon: Dumbbell, title: 'Rutina', desc: 'Tu rutina del gimnasio: series, pesos y descansos, con el registro de cada día.', to: { page: 'gym' } },
  { key: 'finance', icon: Wallet, title: 'Finanzas', desc: 'Gastos, ingresos y presupuesto del mes.', to: { page: 'finance' } },
  { key: 'focus', icon: Timer, title: 'Modo enfoque', desc: 'Temporizador Pomodoro ligado a tus tareas.', to: { page: 'focus' } },
  { key: 'calendar', icon: CalendarDays, title: 'Agenda', desc: 'Reuniones, turnos y recordatorios.', to: { page: 'agenda' } },
  { key: 'wellbeing', icon: Leaf, title: 'Bienestar', desc: 'Agua, sueño y energía, registrados desde Hoy.', to: { page: 'today' } },
  { key: 'quotes', icon: MessageSquareQuote, title: 'Frase del día', desc: 'Una frase elegida según tus áreas y metas.', to: { page: 'today' } },
];

export function More() {
  const { state, dispatch, modules, isDark } = useStore();
  const on = MODULES.filter((m) => modules[m.key]);
  const off = MODULES.filter((m) => !modules[m.key]);

  const doExport = () => {
    const blob = new Blob([exportJSON(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-life-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title="Más"
        actions={
          <button
            className="btn-ghost px-3 py-1.5 text-xs"
            onClick={() => dispatch({ type: 'SETTINGS', patch: { theme: isDark ? 'light' : 'dark' } })}
            aria-label={isDark ? 'Cambiar a modo día' : 'Cambiar a modo noche'}
          >
            {isDark ? <Sun size={14} /> : <Moon size={14} />} {isDark ? 'Día' : 'Noche'}
          </button>
        }
      />
      <ul className="mt-4 space-y-2">
        {on.map((m) => (
          <li key={m.key}>
            <button className="card flex w-full items-center gap-3 p-4" onClick={() => m.to && navigate(m.to)}>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent"><m.icon size={18} strokeWidth={1.8} /></span>
              <span className="flex-1">
                <span className="block font-semibold">{m.title}</span>
                <span className="block text-xs text-muted">{m.desc}</span>
              </span>
              <ChevronRight size={18} className="text-faint" />
            </button>
          </li>
        ))}
        <li>
          <button className="card flex w-full items-center gap-3 p-4" onClick={() => navigate({ page: 'settings' })}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-muted"><SettingsIcon size={18} strokeWidth={1.8} /></span>
            <span className="flex-1">
              <span className="block font-semibold">Ajustes</span>
              <span className="block text-xs text-muted">Perfil, áreas, plantillas, tema y datos.</span>
            </span>
            <ChevronRight size={18} className="text-faint" />
          </button>
        </li>
        <li>
          <button className="card flex w-full items-center gap-3 p-4" onClick={doExport}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-muted"><Download size={18} strokeWidth={1.8} /></span>
            <span className="flex-1">
              <span className="block font-semibold">Exportar respaldo</span>
              <span className="block text-xs text-muted">Descarga un archivo con todos tus datos.</span>
            </span>
          </button>
        </li>
      </ul>

      {off.length > 0 && (
        <>
          <p className="eyebrow mb-2 mt-7">Podés sumar</p>
          <ul className="space-y-2">
            {off.map((m) => (
              <li key={m.key} className="card flex items-center gap-3 p-4 opacity-80">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-muted"><m.icon size={18} strokeWidth={1.8} /></span>
                <span className="flex-1">
                  <span className="block font-semibold">{m.title}</span>
                  <span className="block text-xs text-muted">{m.desc}</span>
                </span>
                <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => dispatch({ type: 'MODULES', patch: { [m.key]: true } })}>
                  Activar
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Nada es obligatorio. Activá solo lo que te sirva; se puede apagar desde Ajustes.</p>
        </>
      )}
    </div>
  );
}
