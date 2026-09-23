import { ChevronDown, ChevronUp, Download, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { AreaForm } from '../components/forms';
import { SectionTitle, Sheet } from '../components/ui';
import { TEMPLATES } from '../data/templates';
import { uid } from '../lib/id';
import { clearState, exportJSON, parseImport } from '../lib/storage';
import { makeInitialState, useStore } from '../store';
import type { Area, ModuleFlags, Theme } from '../types';

const MODULE_INFO: Array<{ key: keyof ModuleFlags; icon: string; title: string }> = [
  { key: 'calendar', icon: '🗓️', title: 'Agenda' },
  { key: 'focus', icon: '🎯', title: 'Modo enfoque' },
  { key: 'quotes', icon: '💬', title: 'Frase del día' },
  { key: 'wellbeing', icon: '🌿', title: 'Bienestar (agua, sueño, energía)' },
  { key: 'finance', icon: '💸', title: 'Finanzas' },
];

function Toggle({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button onClick={onChange} className={`h-5 w-9 shrink-0 rounded-full p-0.5 transition ${on ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'}`} aria-label={label} aria-pressed={on}>
      <span className={`block h-4 w-4 rounded-full bg-white transition ${on ? 'translate-x-4' : ''}`} />
    </button>
  );
}

function NumberField({ label, value, min, max, step = 1, onChange, suffix }: { label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void; suffix: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <div className="flex items-center gap-2">
        <button className="btn-ghost h-8 w-8 p-0" onClick={() => onChange(Math.max(min, value - step))} aria-label={`Menos ${label}`}>−</button>
        <span className="w-14 text-center font-bold tabular-nums">{value} {suffix}</span>
        <button className="btn-ghost h-8 w-8 p-0" onClick={() => onChange(Math.min(max, value + step))} aria-label={`Más ${label}`}>+</button>
      </div>
    </div>
  );
}

export function Settings() {
  const { state, dispatch, modules } = useStore();
  const [areaSheet, setAreaSheet] = useState<Area | 'new' | null>(null);
  const [newQuote, setNewQuote] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const sorted = state.areas.slice().sort((a, b) => a.order - b.order);
  const s = state.settings;

  const doExport = () => {
    const blob = new Blob([exportJSON(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `life-os-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doImport = async (file: File) => {
    try {
      const imported = parseImport(await file.text());
      if (confirm('Esto reemplaza todos tus datos actuales por los del archivo. ¿Continuar?')) {
        dispatch({ type: 'REPLACE', state: imported });
      }
    } catch (e) {
      alert((e as Error).message);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-black">Ajustes</h1>

      <SectionTitle>Perfil</SectionTitle>
      <div className="card space-y-3 p-4">
        <div>
          <label className="label">Nombre</label>
          <input className="input" value={s.name} onChange={(e) => dispatch({ type: 'SETTINGS', patch: { name: e.target.value } })} />
        </div>
        <div>
          <label className="label">Tema</label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['system', 'Sistema'],
                ['light', 'Claro'],
                ['dark', 'Oscuro'],
              ] as Array<[Theme, string]>
            ).map(([t, l]) => (
              <button key={t} onClick={() => dispatch({ type: 'SETTINGS', patch: { theme: t } })} className={s.theme === t ? 'btn-primary' : 'btn-ghost'}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">La semana empieza el</label>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => dispatch({ type: 'SETTINGS', patch: { weekStartsOn: 1 } })} className={s.weekStartsOn === 1 ? 'btn-primary' : 'btn-ghost'}>Lunes</button>
            <button onClick={() => dispatch({ type: 'SETTINGS', patch: { weekStartsOn: 0 } })} className={s.weekStartsOn === 0 ? 'btn-primary' : 'btn-ghost'}>Domingo</button>
          </div>
        </div>
      </div>

      <SectionTitle>Módulos</SectionTitle>
      <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
        {MODULE_INFO.map((m) => (
          <li key={m.key} className="flex items-center gap-3 px-4 py-3">
            <span className="text-xl">{m.icon}</span>
            <span className="flex-1 text-sm font-semibold">{m.title}</span>
            <Toggle on={modules[m.key]} onChange={() => dispatch({ type: 'MODULES', patch: { [m.key]: !modules[m.key] } })} label={m.title} />
          </li>
        ))}
      </ul>

      {modules.focus && (
        <>
          <SectionTitle>Modo enfoque</SectionTitle>
          <div className="card space-y-3 p-4">
            <NumberField label="Bloque de trabajo" value={s.focus.workMin} min={5} max={90} step={5} suffix="min" onChange={(n) => dispatch({ type: 'SETTINGS', patch: { focus: { ...s.focus, workMin: n } } })} />
            <NumberField label="Descanso" value={s.focus.breakMin} min={1} max={30} step={1} suffix="min" onChange={(n) => dispatch({ type: 'SETTINGS', patch: { focus: { ...s.focus, breakMin: n } } })} />
          </div>
        </>
      )}

      {modules.wellbeing && (
        <>
          <SectionTitle>Bienestar</SectionTitle>
          <div className="card space-y-3 p-4">
            <NumberField label="Meta de agua" value={s.wellbeing.waterGoal} min={1} max={20} suffix="vasos" onChange={(n) => dispatch({ type: 'SETTINGS', patch: { wellbeing: { ...s.wellbeing, waterGoal: n } } })} />
            <NumberField label="Meta de sueño" value={s.wellbeing.sleepGoal} min={4} max={12} step={0.5} suffix="h" onChange={(n) => dispatch({ type: 'SETTINGS', patch: { wellbeing: { ...s.wellbeing, sleepGoal: n } } })} />
          </div>
        </>
      )}

      {modules.quotes && (
        <>
          <SectionTitle>Frases propias</SectionTitle>
          <div className="card space-y-3 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Se mezclan con las frases del día. Ideal para tus mantras, versos o recordatorios.</p>
            {s.customQuotes.length > 0 && (
              <ul className="space-y-1">
                {s.customQuotes.map((q) => (
                  <li key={q.id} className="flex items-start gap-2 text-sm">
                    <span className="flex-1 italic">“{q.text}”{q.author && <span className="not-italic text-slate-400"> — {q.author}</span>}</span>
                    <button className="p-1 text-rose-500" onClick={() => dispatch({ type: 'QUOTE_DELETE', id: q.id })} aria-label="Borrar frase"><Trash2 size={14} /></button>
                  </li>
                ))}
              </ul>
            )}
            <textarea className="input" rows={2} value={newQuote} onChange={(e) => setNewQuote(e.target.value)} placeholder="Escribí una frase" />
            <div className="flex gap-2">
              <input className="input" value={newAuthor} onChange={(e) => setNewAuthor(e.target.value)} placeholder="Autor (opcional)" />
              <button
                className="btn-primary"
                disabled={!newQuote.trim()}
                onClick={() => {
                  dispatch({ type: 'QUOTE_ADD', quote: { id: uid(), text: newQuote.trim(), author: newAuthor.trim() || undefined, topics: ['general'] } });
                  setNewQuote('');
                  setNewAuthor('');
                }}
              >
                Agregar
              </button>
            </div>
          </div>
        </>
      )}

      <SectionTitle
        action={
          <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setAreaSheet('new')}>
            <Plus size={14} /> Área
          </button>
        }
      >
        Mis áreas
      </SectionTitle>
      <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
        {sorted.map((a, i) => (
          <li key={a.id} className={`flex items-center gap-2 px-3 py-2 ${a.enabled ? '' : 'opacity-50'}`}>
            <span className="text-xl">{a.icon}</span>
            <span className="flex-1 truncate text-sm font-semibold">{a.name}</span>
            <button className="p-1 text-slate-400 disabled:opacity-30" disabled={i === 0} onClick={() => dispatch({ type: 'AREA_MOVE', id: a.id, dir: -1 })} aria-label="Subir"><ChevronUp size={18} /></button>
            <button className="p-1 text-slate-400 disabled:opacity-30" disabled={i === sorted.length - 1} onClick={() => dispatch({ type: 'AREA_MOVE', id: a.id, dir: 1 })} aria-label="Bajar"><ChevronDown size={18} /></button>
            <button className="p-1 text-slate-400" onClick={() => setAreaSheet(a)} aria-label="Editar"><Pencil size={16} /></button>
            <Toggle on={a.enabled} onChange={() => dispatch({ type: 'AREA_UPSERT', area: { ...a, enabled: !a.enabled } })} label={a.enabled ? 'Desactivar' : 'Activar'} />
          </li>
        ))}
        {sorted.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">Sin áreas. Agregá una o aplicá una plantilla.</li>}
      </ul>

      <SectionTitle>Plantillas</SectionTitle>
      <div className="card p-4">
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">Aplicar una plantilla reemplaza tus áreas, hábitos y metas actuales. Exportá antes si querés conservar algo.</p>
        <div className="grid grid-cols-2 gap-2">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              className={`rounded-xl border p-3 text-left text-sm ${s.templateId === t.id ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40' : 'border-slate-200 dark:border-slate-800'}`}
              onClick={() => {
                if (confirm(`¿Aplicar la plantilla "${t.name}"? Se reemplazan áreas, hábitos, metas, tareas y check-ins.`)) {
                  dispatch({ type: 'APPLY_TEMPLATE', templateId: t.id, withSuggestions: true });
                }
              }}
            >
              <div className="font-semibold">{t.name}</div>
              <div className="mt-1 text-base tracking-wide">{t.areas.map((a) => a.icon).join(' ') || '—'}</div>
            </button>
          ))}
        </div>
      </div>

      <SectionTitle>Datos</SectionTitle>
      <div className="card space-y-2 p-4">
        <p className="text-xs text-slate-500 dark:text-slate-400">Tus datos viven solo en este dispositivo. Exportá un respaldo para moverlos o guardarlos.</p>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-ghost" onClick={doExport}><Download size={16} /> Exportar</button>
          <button className="btn-ghost" onClick={() => fileRef.current?.click()}><Upload size={16} /> Importar</button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = ''; }} />
        </div>
        <button
          className="btn-danger w-full"
          onClick={() => {
            if (confirm('¿Borrar TODO y volver a empezar? No se puede deshacer.')) {
              clearState();
              dispatch({ type: 'REPLACE', state: makeInitialState() });
              window.location.hash = '';
            }
          }}
        >
          Reiniciar todo
        </button>
      </div>

      <SectionTitle>Instalar en el celular</SectionTitle>
      <div className="card p-4 text-sm text-slate-600 dark:text-slate-300">
        <p><strong>Android (Chrome):</strong> menú ⋮ → "Agregar a pantalla de inicio" / "Instalar app".</p>
        <p className="mt-2"><strong>iPhone (Safari):</strong> botón Compartir → "Agregar a inicio".</p>
        <p className="mt-2 text-xs text-slate-500">Funciona sin conexión una vez instalada.</p>
      </div>

      <p className="mt-8 text-center text-xs text-slate-400">Life OS v0.2 · Hecho para organizar tu vida, a tu manera.</p>

      <Sheet open={areaSheet !== null} onClose={() => setAreaSheet(null)} title={areaSheet === 'new' ? 'Nueva área' : 'Editar área'}>
        <AreaForm
          initial={areaSheet && areaSheet !== 'new' ? areaSheet : undefined}
          nextOrder={state.areas.length}
          onSave={(a) => { dispatch({ type: 'AREA_UPSERT', area: a }); setAreaSheet(null); }}
          onDelete={areaSheet && areaSheet !== 'new' ? () => {
            if (confirm(`¿Eliminar "${areaSheet.name}" con sus metas y hábitos?`)) { dispatch({ type: 'AREA_DELETE', id: areaSheet.id }); setAreaSheet(null); }
          } : undefined}
        />
      </Sheet>
    </div>
  );
}
