import { X, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { burst } from '../lib/celebrate';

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
      <div className="fade-in absolute inset-0 bg-[rgba(10,10,20,0.35)] backdrop-blur-[6px]" onClick={onClose} />
      <div className="sheet-in glass-sheet relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[2rem] p-5 pb-[calc(1.25rem+var(--safe-bottom))] sm:rounded-[2rem]">
        <div className="relative mb-4 flex items-center justify-center">
          <h2 className="display px-10 text-xl">{title}</h2>
          <button onClick={onClose} className="absolute right-0 rounded-full p-2 text-muted hover:bg-surface-2" aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-col items-center">
      <h1 className="text-2xl">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      {actions && <div className="mt-3 flex flex-wrap justify-center gap-2">{actions}</div>}
    </header>
  );
}

export function Empty({ icon: Icon, title, hint }: { icon: LucideIcon; title: string; hint?: string }) {
  return (
    <div className="glass flex flex-col items-center gap-2 rounded-[1.6rem] px-6 py-8 text-center">
      <Icon size={22} strokeWidth={1.5} className="text-faint" />
      <p className="text-sm font-semibold">{title}</p>
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function ProgressBar({ value, color = 'var(--c-accent)' }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="gold-track h-1.5 w-full overflow-hidden rounded-full">
      <div className={`gold-fill h-full rounded-full transition-[width] duration-700 ${color === 'var(--c-accent)' ? 'is-gold' : ''}`} style={{ width: `${pct}%`, backgroundColor: color }} />
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 mt-7">
      <h2 className="hairline greek eyebrow"><span className="greek-d" aria-hidden="true" />{children}<span className="greek-d" aria-hidden="true" /></h2>
      {action && <div className="mt-1.5 flex justify-center">{action}</div>}
    </div>
  );
}

export function Checkbox({ checked, onChange, color = 'var(--c-accent)', label }: { checked: boolean; onChange: () => void; color?: string; label: string }) {
  const [pop, setPop] = useState(false);
  return (
    <button
      onClick={(e) => {
        if (!checked) {
          setPop(true);
          setTimeout(() => setPop(false), 300);
          burst(e.currentTarget);
        }
        onChange();
      }}
      aria-pressed={checked}
      aria-label={label}
      className={`coin flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors ${checked ? 'coin-on' : ''} ${pop ? 'pop' : ''}`}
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

/** Ícono de área: medallón de mármol si el área tiene imagen; si no, el emoji sobre su color. */
export function AreaIcon({ icon, image, size = 'md', float, loop, i }: { icon: string; image?: string; color?: string; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'; float?: boolean; loop?: { webm: string; mp4: string; poster?: string }; i?: number }) {
  const dim = { xs: 'h-5 w-5', sm: 'h-8 w-8', md: 'h-10 w-10', lg: 'h-12 w-12', xl: 'h-20 w-20', '2xl': 'h-36 w-36' }[size];
  if (image) {
    return (
      <span className={`med ${dim} ${float ? 'med-float' : ''}`} style={i !== undefined ? ({ '--i': i } as React.CSSProperties) : undefined} aria-hidden="true">
        {loop ? (
          <video autoPlay muted loop playsInline poster={loop.poster ?? image} preload="metadata">
            <source src={loop.webm} type="video/webm" />
            <source src={loop.mp4} type="video/mp4" />
          </video>
        ) : (
          <img src={image} alt="" loading="lazy" decoding="async" />
        )}
      </span>
    );
  }
  const cls = { xs: 'text-[11px] rounded-md', sm: 'text-base rounded-lg', md: 'text-xl rounded-xl', lg: 'text-2xl rounded-2xl', xl: 'text-4xl rounded-full', '2xl': 'text-6xl rounded-full' }[size];
  return (
    <span className={`flex shrink-0 items-center justify-center ${dim} ${cls}`} style={{ backgroundColor: 'var(--c-accent-soft)' }}>
      {icon}
    </span>
  );
}
