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
const AREA_LOOPS = new Set(['salud', 'proposito']);
export function areaLoop(image?: string): { webm: string; mp4: string; poster: string } | undefined {
  const key = image?.match(/\/art\/areas\/([a-z]+)\.jpg$/)?.[1];
  if (!key || !AREA_LOOPS.has(key)) return undefined;
  const base = `${B}/art/areas3d/${key}`;
  return { webm: `${base}.webm`, mp4: `${base}.mp4`, poster: `${base}.jpg` };
}

/** Foto del ejercicio: cuadro 0 (inicio) o 1 (fin del movimiento). */
export function exerciseImg(key: string, frame: 0 | 1): string {
  return `${B}/art/gym/${key}-${frame}.jpg`;
}
