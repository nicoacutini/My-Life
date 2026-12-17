import { Camera, Check, Footprints, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatShort, formatWeekday, lastNDays, todayISO } from '../../lib/dates';
import { uid } from '../../lib/id';
import { compress, deletePhoto, getPhoto, putPhoto } from '../../lib/photoStore';
import { stepsMet } from '../../lib/trainingImport';
import { useStore } from '../../store';
import type { BodyPhoto } from '../../types';
import { useConfirm } from '../Confirm';
import { ColumnChart } from './Charts';

/* ---------- Pasos ---------- */

/** Pasos de un día: número exacto, o "meta cumplida" si no sabés el número. */
export function StepsCard({ date = todayISO(), compact = false }: { date?: string; compact?: boolean }) {
  const { state, dispatch } = useStore();
  const goal = state.gym.stepsGoal ?? 10000;
  const v = state.gym.steps?.[date];
  const [draft, setDraft] = useState(v?.steps !== undefined ? String(v.steps) : '');
  useEffect(() => setDraft(v?.steps !== undefined ? String(v.steps) : ''), [v?.steps, date]);
  const met = stepsMet(v, goal);
  const pct = Math.min(100, ((v?.steps ?? (met ? goal : 0)) / goal) * 100);
  const commit = (raw: string) => {
    const n = raw.trim() === '' ? undefined : Math.max(0, Math.round(Number(raw.replace(/\D/g, '')) || 0));
    dispatch({ type: 'GYM_STEPS_SET', date, value: { steps: n, goalMet: n !== undefined ? undefined : v?.goalMet } });
  };
  return (
    <div className={`card ${compact ? 'mt-3' : 'mt-4'} p-3`}>
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${met ? 'bg-accent text-accent-ink' : 'bg-accent-soft text-accent'}`}>
          {met ? <Check size={18} /> : <Footprints size={18} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="eyebrow block">Pasos {date === todayISO() ? 'de hoy' : `del ${formatShort(date)}`}</span>
          <span className="block text-sm">
            {v?.steps !== undefined ? <><span className="font-semibold tabular-nums">{v.steps.toLocaleString('es-AR')}</span> de {goal.toLocaleString('es-AR')}</> : met ? 'Meta cumplida (sin el número exacto)' : `Meta: ${goal.toLocaleString('es-AR')}`}
          </span>
        </span>
        <input
          className="input w-24 px-2 py-2 text-center tabular-nums"
          inputMode="numeric"
          aria-label="Pasos"
          placeholder="Pasos"
          value={draft}
          onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ''))}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      </div>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-[var(--c-chart)] transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      {v?.steps === undefined && (
        <button className="mt-2 text-xs text-muted underline-offset-2 hover:underline" onClick={() => dispatch({ type: 'GYM_STEPS_SET', date, value: { goalMet: !v?.goalMet } })}>
          {v?.goalMet ? 'Quitar "meta cumplida"' : 'No sé el número, pero cumplí la meta'}
        </button>
      )}
    </div>
  );
}

/** Pasos de los últimos 14 días, con la meta como referencia. */
export function StepsChart() {
  const { state, dispatch } = useStore();
  const goal = state.gym.stepsGoal ?? 10000;
  const days = lastNDays(14);
  const steps = state.gym.steps ?? {};
  const met = days.filter((d) => stepsMet(steps[d], goal)).length;
  const logged = days.filter((d) => steps[d]).length;
  return (
    <div className="card p-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <label className="text-xs text-muted" htmlFor="steps-goal">Meta diaria de pasos</label>
        <input
          id="steps-goal"
          key={goal}
          className="input w-28 px-2 py-1.5 tabular-nums"
          inputMode="numeric"
          defaultValue={goal}
          onBlur={(e) => {
            const n = Math.round(Number(e.target.value.replace(/\D/g, '')));
            if (n >= 1000 && n <= 100000 && n !== goal) dispatch({ type: 'GYM_STEPS_GOAL', goal: n });
            else e.target.value = String(goal);
          }}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      </div>
      <p className="text-sm"><span className="font-semibold">{met}</span> de 14 días con la meta cumplida <span className="text-muted">· {logged} con registro</span></p>
      <ColumnChart
        label="Pasos por día"
        unit="pasos"
        goal={goal}
        goalLabel="Meta"
        bars={days.map((d) => ({ label: formatWeekday(d).slice(0, 2), value: steps[d]?.steps ?? 0, note: `${formatShort(d)}${steps[d]?.goalMet && steps[d]?.steps === undefined ? ' · meta cumplida, sin número' : steps[d] ? '' : ' · sin registro'}` }))}
      />
      <p className="mt-1 text-[11px] text-faint">Los días con "meta cumplida" sin número no tienen barra: se cuentan arriba pero no se inventa la cantidad.</p>
    </div>
  );
}

/* ---------- Fotos de evolución ---------- */

function usePhotoUrl(id: string) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let u: string | null = null;
    getPhoto(id).then((b) => {
      if (b) setUrl((u = URL.createObjectURL(b)));
    }).catch(() => {});
    return () => {
      if (u) URL.revokeObjectURL(u);
    };
  }, [id]);
  return url;
}

function Thumb({ photo, onOpen }: { photo: BodyPhoto; onOpen: () => void }) {
  const url = usePhotoUrl(photo.id);
  return (
    <button className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-surface-2" onClick={onOpen} aria-label={`Foto del ${formatShort(photo.date)}`}>
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-[10px] text-faint">No está en este dispositivo</span>}
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-2 pb-1.5 pt-4 text-left text-[10px] font-semibold text-white">
        {formatShort(photo.date)}{photo.pose ? ` · ${photo.pose}` : ''}
      </span>
    </button>
  );
}

export function Photos() {
  const { state, dispatch } = useStore();
  const { ask, notify } = useConfirm();
  const photos = (state.gym.photos ?? []).slice().sort((a, b) => b.date.localeCompare(a.date));
  const [pose, setPose] = useState<BodyPhoto['pose']>('frente');
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<BodyPhoto | null>(null);
  const first = photos[photos.length - 1];
  const last = photos[0];

  const add = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const blob = await compress(file);
      const id = uid();
      await putPhoto(id, blob);
      dispatch({ type: 'GYM_PHOTO_ADD', photo: { id, date: todayISO(), pose } });
      notify('Foto guardada en este dispositivo.');
    } catch (e) {
      notify((e as Error).message || 'No se pudo guardar la foto.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card p-3">
      <div className="flex flex-wrap gap-1.5">
        {(['frente', 'perfil', 'espalda'] as const).map((p) => (
          <button key={p} className={`chip px-3 py-1 ${pose === p ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`} onClick={() => setPose(p)} aria-pressed={pose === p}>
            {p[0].toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>
      <label className={`btn-primary mt-3 w-full cursor-pointer py-3 ${busy ? 'opacity-60' : ''}`}>
        <Camera size={16} /> {busy ? 'Guardando…' : 'Sacar o elegir una foto'}
        <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy} onChange={(e) => { add(e.target.files?.[0]); e.target.value = ''; }} />
      </label>
      <p className="mt-2 text-[11px] text-muted">Quedan solo en este teléfono: no se suben a ningún lado ni entran en el respaldo.</p>

      {first && last && first.id !== last.id && (
        <div className="mt-4">
          <p className="eyebrow mb-2">Antes y ahora</p>
          <div className="grid grid-cols-2 gap-2">
            <Thumb photo={first} onOpen={() => setView(first)} />
            <Thumb photo={last} onOpen={() => setView(last)} />
          </div>
        </div>
      )}
      {photos.length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          {photos.map((p) => <Thumb key={p.id} photo={p} onOpen={() => setView(p)} />)}
        </div>
      )}
      {view && (
        <PhotoView
          photo={view}
          onClose={() => setView(null)}
          onDelete={async () => {
            if (!(await ask('¿Borrar esta foto? No se puede recuperar.', { ok: 'Borrar', danger: true }))) return;
            await deletePhoto(view.id).catch(() => {});
            dispatch({ type: 'GYM_PHOTO_DELETE', id: view.id });
            setView(null);
          }}
        />
      )}
    </div>
  );
}

function PhotoView({ photo, onClose, onDelete }: { photo: BodyPhoto; onClose: () => void; onDelete: () => void }) {
  const url = usePhotoUrl(photo.id);
  return createPortal(
    <div className="fade-in fixed inset-0 z-[95] flex flex-col bg-[#0f0e0c]/95 text-white" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="flex items-center gap-3 px-4 pb-2 pt-[calc(0.75rem+var(--safe-top))]" onClick={(e) => e.stopPropagation()}>
        <p className="flex-1 text-sm font-semibold">{formatShort(photo.date)}{photo.pose ? ` · ${photo.pose}` : ''}</p>
        <button className="rounded-full p-2 text-white/80" onClick={onDelete} aria-label="Borrar foto"><Trash2 size={18} /></button>
        <button className="rounded-full p-2 text-white/80" onClick={onClose} aria-label="Cerrar"><X size={20} /></button>
      </div>
      <div className="flex flex-1 items-center justify-center overflow-hidden p-2">
        {url && <img src={url} alt="" className="max-h-full max-w-full rounded-lg" onClick={(e) => e.stopPropagation()} />}
      </div>
    </div>,
    document.body,
  );
}

