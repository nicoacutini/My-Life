import { CircleAlert, Share2, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { haptic } from '../../lib/celebrate';
import { heroArt } from '../../lib/art';
import { Statue3D } from '../Statue3D';
import { heroLook } from '../../lib/hero';
import { effective, entriesOf, fmtKg, pendingCount, workoutRecords, workoutVolume } from '../../lib/gym';
import { navigate } from '../../lib/router';
import { useStore } from '../../store';

/** Cierre del entrenamiento: duración, series, volumen y récords. */
export function WorkoutSummary({ id, onClose }: { id: string; onClose: () => void }) {
  const { state } = useStore();
  const [copied, setCopied] = useState(false);
  const w = state.gym.workouts.find((x) => x.id === id);
  useEffect(() => {
    haptic([30, 50, 30, 50, 80]);
  }, []);
  if (!w || !w.finishedAt) return null;
  const day = state.gym.days.find((d) => d.id === w.dayId);
  const entries = entriesOf(w, day);
  const sets = entries.reduce((a, e) => a + effective(w.sets[e.exId]).length, 0);
  const done = entries.filter((e) => e.status === 'done').length;
  const vol = workoutVolume(w);
  const mins = Math.max(1, Math.round((Date.parse(w.finishedAt) - Date.parse(w.startedAt)) / 60000));
  const records = workoutRecords(state.gym, w);
  const pend = pendingCount(w, day);
  return createPortal(
    <div className="day-done" role="dialog" aria-modal="true" aria-label="Entrenamiento completo">
      <div className="dust" aria-hidden="true">
        {Array.from({ length: records.length ? 40 : 22 }, (_, i) => (
          <span key={i} style={{ left: `${(i * 37) % 100}%`, '--x': `${((i * 53) % 80) - 40}px`, '--t': `${2.4 + (i % 7) * 0.3}s`, '--d': `${(i % 9) * 0.1}s` } as React.CSSProperties} />
        ))}
      </div>
      <div className="day-done-card w-full max-w-sm px-6 text-center">
        {state.settings.modules.hero && state.hero && (
          // Tu estatua, con el brillo del trabajo hecho.
          state.settings.hero.figure === 'him' ? (
            <Statue3D look={heroLook(state.hero)} className="mb-1 h-48 w-full" fallback={<SummaryStatue />} />
          ) : (
            <SummaryStatue />
          )
        )}
        <p className="eyebrow">Entrenamiento completo</p>
        <h2 className="display mt-2 text-4xl leading-tight">{w.dayName}</h2>
        <div className="mx-auto mt-4 h-px w-12 bg-accent/70" />
        <div className="mt-5 grid grid-cols-3 gap-2">
          <div><p className="text-2xl font-semibold">{w.durationUnknown ? '—' : `${mins}′`}</p><p className="text-[11px] text-muted">duración</p></div>
          <div><p className="text-2xl font-semibold">{sets}</p><p className="text-[11px] text-muted">{sets === 1 ? 'serie efectiva' : 'series efectivas'}</p></div>
          <div><p className="text-2xl font-semibold">{vol ? fmtKg(vol).replace(' kg', '') : '—'}</p><p className="text-[11px] text-muted">{vol ? 'kg de volumen' : 'volumen'}</p></div>
        </div>
        <p className="mt-3 text-sm text-muted">{done} {done === 1 ? 'ejercicio hecho' : 'ejercicios hechos'}</p>
        {records.length > 0 && (
          <div className="mt-5 rounded-2xl border border-accent/40 bg-surface/80 p-3 text-left">
            <p className="eyebrow mb-2 flex items-center gap-1.5"><Trophy size={13} /> {records.length === 1 ? 'Récord personal' : `${records.length} récords personales`}</p>
            <ul className="space-y-1 text-sm">
              {records.map((r, i) => (
                <li key={i}><span className="font-semibold">{r.name}</span> · {r.text}</li>
              ))}
            </ul>
          </div>
        )}
        {pend > 0 && (
          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-warn"><CircleAlert size={13} /> {pend} {pend === 1 ? 'dato quedó' : 'datos quedaron'} sin completar: lo podés cargar desde Historial.</p>
        )}
        <p className="mt-4 text-sm text-ink/80">Tu estatua lo siente: el hábito "Entrenar" quedó cumplido.</p>
        <button
          className="mx-auto mt-5 flex items-center gap-1.5 text-sm text-accent"
          onClick={async () => {
            const text = [
              `${w.dayName}${w.durationUnknown ? '' : ` · ${mins} min`} · ${sets} ${sets === 1 ? 'serie' : 'series'}${vol ? ` · ${fmtKg(vol)}` : ''}`,
              ...records.map((r) => `🏆 ${r.name}: ${r.text}`),
              'Con My Life.',
            ].join('\n');
            try {
              if (navigator.share) await navigator.share({ text });
              else {
                await navigator.clipboard.writeText(text);
                setCopied(true);
              }
            } catch {
              /* compartir cancelado */
            }
          }}
        >
          <Share2 size={15} /> {copied ? 'Copiado' : 'Compartir'}
        </button>
        <div className="mt-5 flex gap-2">
          <button className="btn-ghost flex-1 py-3" onClick={() => { onClose(); navigate({ page: 'gym', tab: 'historial', id: w.id }); }}>Ver detalle</button>
          <button className="btn-primary flex-1 py-3" onClick={onClose}>Listo</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** La estatua de siempre (imagen), para la figura femenina o sin 3D. */
function SummaryStatue() {
  const { state, isDark } = useStore();
  if (!state.hero) return null;
  return (
    <div className="relative mx-auto mb-2 h-36 w-28" aria-hidden="true">
      <div className="statue-glow-strong absolute inset-0" />
      <img src={heroArt(state.settings.hero.figure, heroLook(state.hero), isDark)} alt="" className="statue-img relative h-full w-full object-contain" />
    </div>
  );
}
