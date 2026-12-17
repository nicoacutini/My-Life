/**
 * Las tarjetas de la pantalla aparecen subiendo desde el fondo cuando entran en vista.
 * Si algo falla, todo queda visible igual (nunca se esconde contenido).
 */
export function startReveal(root: HTMLElement): () => void {
  if (typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const seen = new WeakSet<Element>();
  let batch = 0;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        el.style.setProperty('--rd', `${Math.min(5, batch++) * 55}ms`);
        el.classList.add('in');
        io.unobserve(el);
        // Terminada la entrada, la tarjeta vuelve a su estado normal (sin transiciones extra).
        window.setTimeout(() => el.classList.remove('reveal', 'in'), 1100);
      }
      requestAnimationFrame(() => (batch = 0));
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.04 },
  );
  const scan = () => {
    root.querySelectorAll<HTMLElement>('.card').forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      // Lo que ya está a la vista al abrir también entra, escalonado.
      el.classList.add('reveal');
      io.observe(el);
    });
  };
  scan();
  const mo = new MutationObserver(scan);
  mo.observe(root, { childList: true, subtree: true });
  // Red de seguridad: nada queda escondido.
  const safety = window.setTimeout(() => root.querySelectorAll('.reveal:not(.in)').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight) {
      el.classList.add('in');
      window.setTimeout(() => el.classList.remove('reveal', 'in'), 1100);
    }
  }), 1500);
  return () => {
    io.disconnect();
    mo.disconnect();
    window.clearTimeout(safety);
  };
}
