// Pequeñas celebraciones: chispas de oro y una vibración corta cuando cumplís algo.
// Respetan "reducir movimiento" del sistema.

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function haptic(pattern: number | number[] = 12): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* noop */
  }
}

/** Chispas doradas que salen del centro de un elemento. */
export function burst(el: Element | null, count = 12): void {
  haptic();
  if (!el || reduced()) return;
  const r = el.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const box = document.createElement('div');
  box.className = 'sparks';
  box.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const d = 22 + Math.random() * 26;
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    s.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    s.style.setProperty('--dy', `${Math.sin(a) * d}px`);
    s.style.setProperty('--s', `${0.6 + Math.random() * 0.8}`);
    s.style.animationDelay = `${Math.random() * 60}ms`;
    box.appendChild(s);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 1000);
}
