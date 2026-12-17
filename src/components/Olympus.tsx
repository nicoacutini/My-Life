import { useEffect, useRef } from 'react';

const B = import.meta.env.BASE_URL.replace(/\/$/, '');

/**
 * El espacio detrás de todo: la columnata del Olimpo renderizada en Blender (día y noche),
 * con parallax al desplazarse y polvo de oro flotando entre el templo y las tarjetas de vidrio.
 */
export function Olympus() {
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  // Parallax: el templo se mueve más lento que el contenido (profundidad).
  useEffect(() => {
    const el = scene.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      el.style.setProperty('--py', `${Math.max(-90, -y * 0.06).toFixed(1)}px`);
      el.style.setProperty('--pz', (1.04 + Math.min(0.05, y * 0.00005)).toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Polvo de oro: pocas motas, lentas, que suben y titilan. Se pausa en segundo plano.
  useEffect(() => {
    const c = canvas.current;
    if (!c || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    const N = 34;
    const motes = Array.from({ length: N }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.6,
      v: 0.004 + Math.random() * 0.012,
      drift: (Math.random() - 0.5) * 0.004,
      ph: Math.random() * Math.PI * 2,
    }));
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      ctx.clearRect(0, 0, w, h);
      const dark = document.documentElement.classList.contains('dark');
      for (const m of motes) {
        m.y -= m.v * dt * 6;
        m.x += m.drift * dt * 6 + Math.sin(t / 2400 + m.ph) * 0.00012;
        if (m.y < -0.02) {
          m.y = 1.02;
          m.x = Math.random();
        }
        const tw = 0.45 + 0.55 * Math.sin(t / 900 + m.ph * 3) ** 2;
        const px = m.x * w;
        const py = m.y * h;
        const g = ctx.createRadialGradient(px, py, 0, px, py, m.r * 5);
        const a = (dark ? 0.85 : 0.6) * tw;
        g.addColorStop(0, `rgba(255, 236, 190, ${a})`);
        g.addColorStop(0.35, `rgba(233, 190, 105, ${a * 0.55})`);
        g.addColorStop(1, 'rgba(233, 190, 105, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, m.r * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!raf && document.visibilityState === 'visible') {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVis = () => (document.visibilityState === 'visible' ? start() : stop());
    document.addEventListener('visibilitychange', onVis);
    start();
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="olympus" aria-hidden="true">
      <div ref={scene} className="olympus-scene">
        <img className="dia" src={`${B}/art/olimpo/olimpo-dia.webp`} alt="" decoding="async" fetchPriority="high" />
        <img className="noche" src={`${B}/art/olimpo/olimpo-noche.webp`} alt="" decoding="async" />
      </div>
      <div className="olympus-veil" />
      <canvas ref={canvas} className="olympus-motes" />
    </div>
  );
}
