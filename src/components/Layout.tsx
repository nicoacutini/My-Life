import { CalendarDays, LayoutGrid, Menu, Sun, TrendingUp } from 'lucide-react';
import type { ReactNode } from 'react';
import { navigate, type Route } from '../lib/router';
import { useStore } from '../store';

type NavKey = 'today' | 'agenda' | 'areas' | 'progress' | 'more';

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
};

export function Layout({ route, children }: { route: Route; children: ReactNode }) {
  const { modules } = useStore();
  const items: Array<{ key: NavKey; label: string; icon: typeof Sun; to: Route }> = [
    { key: 'today', label: 'Hoy', icon: Sun, to: { page: 'today' } },
    ...(modules.calendar ? [{ key: 'agenda' as const, label: 'Agenda', icon: CalendarDays, to: { page: 'agenda' } as Route }] : []),
    { key: 'areas', label: 'Áreas', icon: LayoutGrid, to: { page: 'areas' } },
    { key: 'progress', label: 'Progreso', icon: TrendingUp, to: { page: 'progress' } },
    { key: 'more', label: 'Más', icon: Menu, to: { page: 'more' } },
  ];
  const active = ACTIVE[route.page];
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <main className="flex-1 px-4 pb-28 pt-[calc(1rem+var(--safe-top))]">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-md justify-around px-2 pb-[var(--safe-bottom)]">
          {items.map(({ key, label, icon: Icon, to }) => {
            const isActive = active === key;
            return (
              <button
                key={key}
                onClick={() => navigate(to)}
                className={`flex flex-col items-center gap-1 px-3 py-2 text-[11px] font-medium ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'}`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                {label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
