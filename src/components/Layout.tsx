import { CircleDot, LayoutGrid, RefreshCw, Settings, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import { navigate, type Route } from '../lib/router';

const NAV: Array<{ page: Route['page']; label: string; icon: typeof Sun; to: Route }> = [
  { page: 'today', label: 'Hoy', icon: Sun, to: { page: 'today' } },
  { page: 'areas', label: 'Áreas', icon: LayoutGrid, to: { page: 'areas' } },
  { page: 'wheel', label: 'Rueda', icon: CircleDot, to: { page: 'wheel' } },
  { page: 'review', label: 'Revisión', icon: RefreshCw, to: { page: 'review' } },
  { page: 'settings', label: 'Ajustes', icon: Settings, to: { page: 'settings' } },
];

export function Layout({ route, children }: { route: Route; children: ReactNode }) {
  const active = route.page === 'area' ? 'areas' : route.page;
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <main className="flex-1 px-4 pb-28 pt-[calc(1rem+var(--safe-top))]">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-md justify-around px-2 pb-[var(--safe-bottom)]">
          {NAV.map(({ page, label, icon: Icon, to }) => {
            const isActive = active === page;
            return (
              <button
                key={page}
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
