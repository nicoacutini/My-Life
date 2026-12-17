import { CalendarDays, Dumbbell, LayoutGrid, Menu, Sun, TrendingUp } from 'lucide-react';
import type { ReactNode } from 'react';
import { navigate, type Route } from '../lib/router';
import { useStore } from '../store';
import { QuickAdd } from './QuickAdd';

type NavKey = 'today' | 'gym' | 'agenda' | 'areas' | 'progress' | 'more';

const ACTIVE: Record<Route['page'], NavKey> = {
  today: 'today',
  agenda: 'agenda',
  areas: 'areas',
  area: 'areas',
  progress: 'progress',
  more: 'more',
  finance: 'more',
  focus: 'more',
  settings: 'more',
  hero: 'today',
  gym: 'gym',
};

export function Layout({ route, children }: { route: Route; children: ReactNode }) {
  const { modules } = useStore();
  const items: Array<{ key: NavKey; label: string; icon: typeof Sun; to: Route }> = [
    { key: 'today', label: 'Hoy', icon: Sun, to: { page: 'today' } },
    ...(modules.gym ? [{ key: 'gym' as const, label: 'Rutina', icon: Dumbbell, to: { page: 'gym' } as Route }] : []),
    ...(modules.calendar ? [{ key: 'agenda' as const, label: 'Agenda', icon: CalendarDays, to: { page: 'agenda' } as Route }] : []),
    { key: 'areas', label: 'Áreas', icon: LayoutGrid, to: { page: 'areas' } },
    { key: 'progress', label: 'Progreso', icon: TrendingUp, to: { page: 'progress' } },
    { key: 'more', label: 'Más', icon: Menu, to: { page: 'more' } },
  ];
  const active = ACTIVE[route.page];
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <main key={route.page + ('id' in route ? route.id : '') + ('tab' in route ? route.tab : '')} className="page flex-1 px-4 pb-32 pt-[calc(1.25rem+var(--safe-top))]">{children}</main>
      <QuickAdd />
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-md justify-around px-2 pb-[var(--safe-bottom)]">
          {items.map(({ key, label, icon: Icon, to }) => {
            const isActive = active === key;
            return (
              <button
                key={key}
                data-tour={`nav-${key}`}
                onClick={() => navigate(to)}
                className={`relative flex flex-col items-center gap-1 ${items.length > 5 ? 'px-1.5' : 'px-3'} py-2 text-[11px] font-medium transition-colors ${isActive ? 'text-accent' : 'text-muted'}`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={21} strokeWidth={isActive ? 2.2 : 1.7} />
                {label}
                {isActive && <span className="absolute -top-px h-0.5 w-6 rounded-full bg-accent" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
