import { ChevronDown, Search, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { EXERCISE_GROUPS, EXERCISES, exerciseByKey, searchExercises, type ExerciseDef } from '../../data/exercises';
import { EXERCISE_INFO } from '../../data/exerciseInfo';
import { ANIMATED, ILLUSTRATED } from '../../lib/art';
import { fmtRest, sideLabel, WEEKDAY_LONG } from '../../lib/gym';
import { navigate } from '../../lib/router';
import { useStore } from '../../store';
import type { RoutineExercise } from '../../types';
import { ExerciseImage } from './ExerciseImage';

/** Biblioteca visual: primero los ejercicios de tu rutina (por día), después todo el catálogo. */
export function Library() {
  const { state } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState('');
  // Búsqueda por nombre, otros nombres o músculo (sin importar tildes).
  const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const found = q.trim()
    ? Array.from(new Set([...searchExercises(q), ...EXERCISES.filter((e) => [...(EXERCISE_INFO[e.key]?.primary ?? []), EXERCISE_INFO[e.key]?.en ?? ''].some((m) => norm(m).includes(norm(q.trim()))))]))
    : [];
  const days = state.gym.days.slice().sort((a, b) => (a.weekday === undefined ? 99 : (a.weekday + 6) % 7) - (b.weekday === undefined ? 99 : (b.weekday + 6) % 7));
  const excluded = new Set(state.gym.plan?.excluded ?? []);
  return (
    <div className="pb-8">
      {days.length > 0 && (
        <>
          <h2 className="mt-5 text-xl">Tu rutina</h2>
          {days.map((d) => (
            <section key={d.id} className="mt-3">
              <p className="eyebrow mb-2">{d.weekday !== undefined ? `${WEEKDAY_LONG[d.weekday]} · ` : ''}{d.name}</p>
              <ul className="space-y-2">
                {d.exercises.map((e) => <Row key={e.id} e={e} />)}
              </ul>
            </section>
          ))}
        </>
      )}

      <h2 className="mt-7 text-xl">Catálogo</h2>
      <p className="text-xs text-muted">{EXERCISES.length} ejercicios. Tocá uno para ver la ficha.</p>
      <div className="relative mt-2">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
        <input className="input pl-9 text-left" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o músculo" aria-label="Buscar ejercicio" />
      </div>
      {q.trim() && (
        found.length ? (
          <ul className="mt-2 grid grid-cols-2 gap-2">
            {found.filter((e) => !excluded.has(e.key)).slice(0, 24).map((e) => <Tile key={e.key} e={e} />)}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">Sin resultados para “{q.trim()}”.</p>
        )
      )}
      <div className={`mt-2 space-y-2 ${q.trim() ? 'hidden' : ''}`}>
        {EXERCISE_GROUPS.map((g) => {
          const list = EXERCISES.filter((e) => e.group === g && !excluded.has(e.key));
          if (!list.length) return null;
          const isOpen = open === g;
          return (
            <div key={g} className="card overflow-hidden">
              <button className="flex w-full items-center justify-between px-4 py-3" onClick={() => setOpen(isOpen ? null : g)} aria-expanded={isOpen}>
                <span className="font-semibold">{g}</span>
                <span className="flex items-center gap-2 text-xs text-muted">{list.length} <ChevronDown size={15} className={isOpen ? 'rotate-180' : ''} /></span>
              </button>
              {isOpen && (
                <ul className="grid grid-cols-2 gap-2 border-t border-line p-2">
                  {list.map((e) => <Tile key={e.key} e={e} />)}
                </ul>
              )}
            </div>
          );
        })}
      </div>
      {excluded.size > 0 && <p className="mt-2 text-xs text-muted">Excluidos de este bloque: {[...excluded].map((k) => exerciseByKey(k)?.name ?? k).join(', ')}.</p>}

      <h2 className="mt-7 text-xl">Fuentes y licencias</h2>
      <div className="card mt-2 space-y-2 p-4 text-left text-sm">
        <p><span className="font-semibold">Maniquí de mármol</span> ({ILLUSTRATED.size} ejercicios, {ANIMATED.size} en movimiento): originales de My Life, modelados, animados y renderizados con Blender a partir de la descripción de cada variante. Sin fuentes de terceros.</p>
        <p><span className="font-semibold">Fotos en blanco y negro</span> (resto del catálogo): free-exercise-db, de Yuhonas y colaboradores, publicadas en dominio público con la licencia Unlicense. Se pasaron a blanco y negro cálido. <a className="text-accent underline-offset-2 hover:underline" href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">github.com/yuhonas/free-exercise-db</a></p>
        <p><span className="font-semibold">Fichas</span>: las de tu rutina están escritas para la app; las demás toman nombre en inglés, músculos y equipamiento de free-exercise-db, traducidos.</p>
      </div>
    </div>
  );
}

function Row({ e }: { e: RoutineExercise }) {
  const info = e.ref ? EXERCISE_INFO[e.ref] : undefined;
  return (
    <li className="card flex items-center gap-3 p-2.5">
      <ExerciseImage refKey={e.ref} name={e.name} zoom animate={false} className="h-14 w-[84px] shrink-0 rounded-lg" />
      <button className="min-w-0 flex-1 text-left" onClick={() => navigate({ page: 'gym', tab: 'ejercicio', id: e.ref ?? `n:${e.name}` })}>
        <span className="block truncate text-sm font-semibold">{e.name}</span>
        {info?.en && <span className="block truncate text-[11px] italic text-muted">{info.en}</span>}
        <span className="block truncate text-xs text-muted">
          {e.sets} × {e.reps}{sideLabel(e)} · {fmtRest(e)}{info?.primary.length ? ` · ${info.primary.join(', ')}` : ''}
        </span>
        {e.hold && <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-warn"><ShieldAlert size={11} /> En evaluación</span>}
      </button>
    </li>
  );
}

function Tile({ e }: { e: ExerciseDef }) {
  return (
    <li>
      <button className="w-full overflow-hidden rounded-xl border border-line text-left" onClick={() => navigate({ page: 'gym', tab: 'ejercicio', id: e.key })}>
        <ExerciseImage refKey={e.key} className="aspect-[3/2] w-full" />
        <span className="block px-2 py-1.5">
          <span className="block truncate text-[13px] font-semibold">{e.name}</span>
          <span className="block truncate text-[11px] italic text-muted">{EXERCISE_INFO[e.key]?.en ?? ''}</span>
        </span>
      </button>
    </li>
  );
}
