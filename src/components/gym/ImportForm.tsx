import { FileJson, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { applyTrainingImport, parseTrainingFile, type TrainingFile } from '../../lib/trainingImport';
import { useStore } from '../../store';

/** Importar un plan de entrenamiento desde un archivo JSON, con vista previa y sin duplicar. */
export function ImportForm({ onDone }: { onDone: (msg: string) => void }) {
  const { state, dispatch } = useStore();
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const parsed = useMemo((): { file?: TrainingFile; error?: string } => {
    if (!text.trim()) return {};
    try {
      return { file: parseTrainingFile(text) };
    } catch (e) {
      return { error: (e as Error).message };
    }
  }, [text]);
  const preview = useMemo(() => (parsed.file ? applyTrainingImport(state, parsed.file).report : null), [parsed.file, state]);
  const f = parsed.file;
  const nothingNew = !!preview && preview.daysAdded + preview.workoutsAdded + preview.stepsAdded + preview.bodyAdded === 0 && !preview.planUpdated;

  return (
    <div className="space-y-3 text-left">
      <label className="btn-primary w-full cursor-pointer py-3">
        <Upload size={16} /> {fileName ? 'Elegir otro archivo' : 'Elegir archivo .json'}
        <input
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setFileName(file.name);
            setText(await file.text());
          }}
        />
      </label>
      {fileName && <p className="flex items-center gap-2 text-sm text-muted"><FileJson size={15} /> {fileName}</p>}
      <details className="text-sm">
        <summary className="cursor-pointer text-muted">O pegá el contenido del archivo</summary>
        <textarea className="input mt-2 min-h-[120px] font-mono text-[12px]" value={text} onChange={(e) => { setText(e.target.value); setFileName(null); }} placeholder='{"format": "my-life/training", ...}' />
      </details>

      {parsed.error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{parsed.error}</p>}

      {f && preview && (
        <div className="space-y-2 rounded-2xl border border-line p-3 text-sm">
          {f.plan && <p className="font-semibold">{f.plan.name}</p>}
          <ul className="space-y-1 text-ink/85">
            <li>Rutina: {preview.daysAdded} {preview.daysAdded === 1 ? 'día nuevo' : 'días nuevos'}{preview.daysKept ? ` · ${preview.daysKept} ya estaban (no se pisan)` : ''}</li>
            <li>Historial: {preview.workoutsAdded} {preview.workoutsAdded === 1 ? 'entrenamiento' : 'entrenamientos'}{preview.workoutsKept ? ` · ${preview.workoutsKept} ya estaban` : ''}</li>
            {(preview.bodyAdded > 0 || preview.bodyKept > 0) && <li>Peso y cintura: {preview.bodyAdded} {preview.bodyAdded === 1 ? 'día' : 'días'}{preview.bodyKept ? ` · ${preview.bodyKept} ya estaban` : ''}</li>}
            {(preview.stepsAdded > 0 || preview.stepsKept > 0) && <li>Pasos: {preview.stepsAdded} {preview.stepsAdded === 1 ? 'día' : 'días'}{preview.stepsKept ? ` · ${preview.stepsKept} ya estaban` : ''}</li>}
            {f.stepsGoal && <li>Meta de pasos: {f.stepsGoal.toLocaleString('es-AR')} por día</li>}
          </ul>
          <p className="text-xs text-muted">{nothingNew ? 'Ya tenés todo lo de este archivo: no hay nada para agregar. Lo que editaste en la app queda como está.' : 'Lo que el archivo no trae (cargas, repeticiones, series) queda pendiente de completar. No se inventa nada.'}</p>
        </div>
      )}

      <button
        className="btn-primary w-full py-3"
        disabled={!f || !preview || nothingNew}
        onClick={() => {
          if (!f || !preview) return;
          dispatch({ type: 'GYM_IMPORT', file: f });
          const parts = [
            preview.daysAdded ? `${preview.daysAdded} ${preview.daysAdded === 1 ? 'día' : 'días'}` : '',
            preview.workoutsAdded ? `${preview.workoutsAdded} ${preview.workoutsAdded === 1 ? 'entrenamiento' : 'entrenamientos'}` : '',
            preview.stepsAdded ? `${preview.stepsAdded} ${preview.stepsAdded === 1 ? 'día' : 'días'} de pasos` : '',
            preview.bodyAdded ? `${preview.bodyAdded} ${preview.bodyAdded === 1 ? 'medida' : 'medidas'}` : '',
          ].filter(Boolean);
          onDone(parts.length ? `Importado: ${parts.join(', ')}.` : 'Plan actualizado. No había nada nuevo para agregar.');
        }}
      >
        {nothingNew ? 'Nada nuevo para importar' : 'Importar'}
      </button>
    </div>
  );
}
