import { exerciseByKey } from '../data/exercises';
import { ILLUSTRATED_KEYS } from '../data/illustrated';
import { ANIMATED_KEYS } from '../data/animated';

// Arte de la marca: esculturas de mármol con vetas de oro, flotando en un estudio blanco infinito.
// El torso es la imagen de marca; cada área tiene su propio fragmento como medallón.

// Prefijo de rutas: '' en la app normal, '.' cuando se publica con rutas relativas.
const B = import.meta.env.BASE_URL.replace(/\/$/, '');

export const TORSO = `${B}/art/torso.jpg`;
export const TORSO_SQUARE = `${B}/art/torso-square.jpg`;

/** Estados de la estatua. De noche se usa la versión sobre estudio negro. */
export function heroArt(figure: 'him' | 'her', look: string, dark: boolean): string {
  return `${B}/art/hero/${figure}/${look}${dark ? '-night' : ''}.jpg`;
}

export const AREA_ART: Array<{ key: string; name: string; src: string }> = [
  { key: 'salud', name: 'Salud', src: `${B}/art/areas/salud.jpg` },
  { key: 'mente', name: 'Mente', src: `${B}/art/areas/mente.jpg` },
  { key: 'finanzas', name: 'Finanzas', src: `${B}/art/areas/finanzas.jpg` },
  { key: 'carrera', name: 'Carrera', src: `${B}/art/areas/carrera.jpg` },
  { key: 'relaciones', name: 'Relaciones', src: `${B}/art/areas/relaciones.jpg` },
  { key: 'crecimiento', name: 'Crecimiento', src: `${B}/art/areas/crecimiento.jpg` },
  { key: 'ocio', name: 'Ocio', src: `${B}/art/areas/ocio.jpg` },
  { key: 'hogar', name: 'Hogar', src: `${B}/art/areas/hogar.jpg` },
  { key: 'proposito', name: 'Propósito', src: `${B}/art/areas/proposito.jpg` },
  { key: 'estudio', name: 'Estudio', src: `${B}/art/areas/estudio.jpg` },
  { key: 'negocio', name: 'Negocio', src: `${B}/art/areas/negocio.jpg` },
  { key: 'familia', name: 'Familia', src: `${B}/art/areas/familia.jpg` },
];

/** Imagen para una clave de plantilla (salud, finanzas, ...). */
export function areaArt(key?: string): string | undefined {
  if (!key) return undefined;
  const base = key.split('-')[0];
  return AREA_ART.find((a) => a.key === base)?.src;
}

/** Medallones en 3D (Blender): gira y flota en loop. Solo las áreas que ya tienen render. */
// Por ahora ninguno: la foto original de cada medallón se ve más profesional que el modelo 3D.
// Los videos y scripts quedan para cuando el 3D llegue a ese nivel.
const AREA_LOOPS = new Set<string>([]);
export function areaLoop(image?: string): { webm: string; mp4: string; poster: string } | undefined {
  const key = image?.match(/\/art\/areas\/([a-z]+)\.jpg$/)?.[1];
  if (!key || !AREA_LOOPS.has(key)) return undefined;
  const base = `${B}/art/areas3d/${key}`;
  return { webm: `${base}.webm`, mp4: `${base}.mp4`, poster: `${base}.jpg` };
}

/** Ejercicios con ilustración propia (maniquí de mármol, Blender). El resto usa la foto de free-exercise-db. */
export const ILLUSTRATED = new Set<string>(ILLUSTRATED_KEYS);
export const ANIMATED = new Set<string>(ANIMATED_KEYS);

export interface ExerciseArt {
  frames: [string, string];
  /** Movimiento completo en loop (WebP animado, fondo transparente). */
  loop?: string;
  kind: 'ilustracion' | 'foto';
  credit: string;
}

/** Imágenes de un ejercicio: inicio y fin del movimiento, con su fuente. */
export function exerciseArt(key: string): ExerciseArt {
  if (ANIMATED.has(key)) {
    return { frames: [`${B}/art/ex3d/${key}-0.webp`, `${B}/art/ex3d/${key}-1.webp`], loop: `${B}/art/ex3d/${key}.webp`, kind: 'ilustracion', credit: 'Animación 3D original de My Life, hecha en Blender.' };
  }
  if (ILLUSTRATED.has(key)) {
    return { frames: [`${B}/art/ex/${key}-0.jpg`, `${B}/art/ex/${key}-1.jpg`], kind: 'ilustracion', credit: 'Ilustración original de My Life, hecha en Blender.' };
  }
  return { frames: [`${B}/art/gym/${key}-0.jpg`, `${B}/art/gym/${key}-1.jpg`], kind: 'foto', credit: 'Foto: free-exercise-db (dominio público, licencia Unlicense).' };
}

/** ¿Hay imagen para este ejercicio? (ilustración propia o foto de la base libre). */
export function hasArt(key: string): boolean {
  const def = exerciseByKey(key);
  return ANIMATED.has(key) || ILLUSTRATED.has(key) || (!!def && !def.noImage && !def.own);
}

/** Foto del ejercicio: cuadro 0 (inicio) o 1 (fin del movimiento). */
export function exerciseImg(key: string, frame: 0 | 1): string {
  return exerciseArt(key).frames[frame];
}
