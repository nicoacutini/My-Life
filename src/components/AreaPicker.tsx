import { Plus } from 'lucide-react';
import { useState } from 'react';
import { AREA_CATALOG } from '../data/templates';
import { areaArt } from '../lib/art';
import { uid } from '../lib/id';
import type { Area } from '../types';
import { AreaForm } from './forms';
import { AreaIcon } from './ui';

/** Nueva área: las del catálogo que todavía no tenés, listas para activar con un toque. O una propia. */
export function AreaPicker({ existing, nextOrder, onPick }: { existing: Area[]; nextOrder: number; onPick: (a: Area) => void }) {
  const [custom, setCustom] = useState(false);
  const have = new Set(existing.map((a) => a.tag ?? a.name.toLowerCase()));
  const available = AREA_CATALOG.filter((a) => !have.has(a.key.split('-')[0]));
  if (custom) {
    return (
      <div>
        <button className="btn-ghost mb-3 px-3 py-1.5 text-xs" onClick={() => setCustom(false)}>Volver al catálogo</button>
        <AreaForm nextOrder={nextOrder} onSave={onPick} />
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {available.length === 0 && <p className="text-sm text-muted">Ya tenés todas las áreas del catálogo.</p>}
      {available.map((a) => (
        <div key={a.key} className="card flex items-center gap-3 p-3">
          <AreaIcon icon={a.icon} image={a.image ?? areaArt(a.key)} color={a.color} size="md" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{a.name}</span>
            <span className="block text-xs text-muted">{a.description}</span>
          </span>
          <button
            className="btn-primary px-3 py-1.5 text-xs"
            onClick={() => onPick({ id: uid(), name: a.name, icon: a.icon, image: a.image ?? areaArt(a.key), color: a.color, description: a.description, order: nextOrder, enabled: true, tag: a.key.split('-')[0] })}
          >
            Activar
          </button>
        </div>
      ))}
      <button className="btn-ghost w-full" onClick={() => setCustom(true)}><Plus size={14} /> Otra área, a mi manera</button>
    </div>
  );
}
