import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

// Confirmaciones y avisos propios: los diálogos del navegador (confirm/alert) no funcionan
// dentro de páginas embebidas, y además rompen el estilo de la app.

interface AskOptions {
  ok?: string;
  cancel?: string;
  danger?: boolean;
}
interface Toast {
  id: number;
  message: string;
  action?: { label: string; onClick: () => void };
}
interface Ctx {
  ask: (message: string, opts?: AskOptions) => Promise<boolean>;
  notify: (message: string, action?: Toast['action']) => void;
}

const C = createContext<Ctx | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<{ message: string; opts: AskOptions } | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const ask = useCallback((message: string, opts: AskOptions = {}) => {
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
      setPending({ message, opts });
    });
  }, []);
  const answer = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setPending(null);
  };
  const notify = useCallback((message: string, action?: Toast['action']) => {
    const id = ++seq.current;
    setToasts((t) => [...t, { id, message, action }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 6000 : 3500);
  }, []);

  return (
    <C.Provider value={{ ask, notify }}>
      {children}
      {pending && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-6" role="alertdialog" aria-modal="true">
          <div className="fade-in absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={() => answer(false)} />
          <div className="sheet-in relative w-full max-w-sm rounded-2xl border border-line bg-surface p-5 shadow-2xl">
            <p className="text-[15px] leading-snug">{pending.message}</p>
            <div className="mt-4 flex gap-2">
              <button className="btn-ghost flex-1" onClick={() => answer(false)} autoFocus>{pending.opts.cancel ?? 'Cancelar'}</button>
              <button className={`${pending.opts.danger ? 'btn-danger' : 'btn-primary'} flex-1`} onClick={() => answer(true)}>{pending.opts.ok ?? 'Sí'}</button>
            </div>
          </div>
        </div>
      )}
      {toasts.length > 0 && (
        <div className="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+var(--safe-bottom))] z-[65] mx-auto flex max-w-sm flex-col gap-2">
          {toasts.map((t) => (
            <div key={t.id} className="sheet-in pointer-events-auto flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm shadow-xl">
              <span className="flex-1">{t.message}</span>
              {t.action && (
                <button className="shrink-0 font-semibold text-accent" onClick={() => { t.action?.onClick(); setToasts((x) => x.filter((y) => y.id !== t.id)); }}>
                  {t.action.label}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </C.Provider>
  );
}

export function useConfirm(): Ctx {
  const ctx = useContext(C);
  if (!ctx) throw new Error('useConfirm fuera de ConfirmProvider');
  return ctx;
}
