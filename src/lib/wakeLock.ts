import { useEffect } from 'react';

// Mantiene la pantalla encendida mientras `on` es true (por ejemplo, durante un entrenamiento).
// El sistema suelta el bloqueo cuando la app pasa a segundo plano: se vuelve a pedir al volver.
type Sentinel = { release: () => Promise<void>; released?: boolean };

export function useWakeLock(on: boolean) {
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Sentinel> } };
    if (!on || !nav.wakeLock) return;
    let lock: Sentinel | null = null;
    let alive = true;
    const request = async () => {
      try {
        if (document.visibilityState !== 'visible') return;
        const l = await nav.wakeLock!.request('screen');
        if (alive) lock = l;
        else l.release().catch(() => {});
      } catch {
        /* sin permiso o sin batería suficiente: no pasa nada */
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible' && (!lock || lock.released)) request();
    };
    request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisible);
      lock?.release().catch(() => {});
    };
  }, [on]);
}
