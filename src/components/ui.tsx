import { X, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <div className="fade-in absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="sheet-in relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-t border-line bg-surface p-5 pb-[calc(1.25rem+var(--safe-bottom))] shadow-2xl sm:rounded-3xl sm:border">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="display text-xl">{title}</h2>
          <button onClick={onClose} className="rounded-full p-2 text-muted hover:bg-surface-2" aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Empty({ icon: Icon, title, hint }: { icon: LucideIcon; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line px-6 py-8 text-center">
      <Icon size={22} strokeWidth={1.5} className="text-faint" />
      <p className="text-sm font-semibold">{title}</p>
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function ProgressBar({ value, color = 'var(--c-accent)' }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 mt-7 flex items-center justify-between">
      <h2 className="eyebrow">{children}</h2>
      {action}
    </div>
  );
}

export function Checkbox({ checked, onChange, color = 'var(--c-accent)', label }: { checked: boolean; onChange: () => void; color?: string; label: string }) {
  const [pop, setPop] = useState(false);
  return (
    <button
      onClick={() => {
        if (!checked) {
          setPop(true);
          setTimeout(() => setPop(false), 300);
        }
        onChange();
      }}
      aria-pressed={checked}
      aria-label={label}
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors ${pop ? 'pop' : ''}`}
      style={{ borderColor: checked ? color : 'var(--c-faint)', backgroundColor: checked ? color : 'transparent' }}
    >
      {checked && (
        <svg viewBox="0 0 20 20" className="h-4 w-4 text-white" fill="none" stroke="currentColor" strokeWidth={2.5}>
          <path d="M5 10l4 4 6-8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button onClick={onChange} className={`toggle ${on ? 'toggle-on' : ''}`} aria-label={label} aria-pressed={on}>
      <span className={`toggle-knob ${on ? 'translate-x-4' : ''}`} />
    </button>
  );
}

/** Ícono de área: el emoji elegido por la persona sobre un fondo con su color. */
export function AreaIcon({ icon, color, size = 'md' }: { icon: string; color: string; size?: 'sm' | 'md' | 'lg' }) {
  const cls = { sm: 'h-8 w-8 text-base rounded-lg', md: 'h-10 w-10 text-xl rounded-xl', lg: 'h-12 w-12 text-2xl rounded-2xl' }[size];
  return (
    <span className={`flex shrink-0 items-center justify-center ${cls}`} style={{ backgroundColor: `${color}1f` }}>
      {icon}
    </span>
  );
}
