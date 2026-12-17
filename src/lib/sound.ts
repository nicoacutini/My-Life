// Avisos con sonido para el gimnasio. En iPhone una web no puede hacer vibrar el teléfono,
// así que el fin del descanso se avisa con una campanita suave (Web Audio, sin archivos).
// El navegador solo deja sonar después de un toque: el primer toque habilita el audio.
// Nota: en iPhone respeta el interruptor de silencio.
type Kind = 'rest' | 'target' | 'record' | 'done';

let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(v: boolean) {
  enabled = v;
}

export function unlockAudio() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch {
    /* sin audio */
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
}

const NOTES: Record<Kind, number[]> = {
  rest: [880, 1318.5],
  target: [1046.5],
  record: [1046.5, 1318.5, 1568],
  done: [784, 1046.5],
};

export function chime(kind: Kind = 'rest') {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  const t0 = ctx.currentTime + 0.02;
  NOTES[kind].forEach((f, i) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    const t = t0 + i * 0.16;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(g).connect(ctx!.destination);
    o.start(t);
    o.stop(t + 0.95);
  });
}
