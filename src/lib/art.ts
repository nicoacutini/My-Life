// Arte de la marca: esculturas de mármol con vetas de oro, flotando en un estudio blanco infinito.
// El torso es la imagen de marca; cada área tiene su propio fragmento como medallón.

export const TORSO = '/art/torso.jpg';
export const TORSO_SQUARE = '/art/torso-square.jpg';

export const HERO_ART: Record<string, string> = {
  raw: '/art/hero/raw.jpg',
  plain: '/art/hero/plain.jpg',
  gold1: '/art/hero/gold1.jpg',
  gold2: '/art/hero/gold2.jpg',
  cracked: '/art/hero/cracked.jpg',
  broken: '/art/hero/broken.jpg',
};

export const AREA_ART: Array<{ key: string; name: string; src: string }> = [
  { key: 'salud', name: 'Salud', src: '/art/areas/salud.jpg' },
  { key: 'mente', name: 'Mente', src: '/art/areas/mente.jpg' },
  { key: 'finanzas', name: 'Finanzas', src: '/art/areas/finanzas.jpg' },
  { key: 'carrera', name: 'Carrera', src: '/art/areas/carrera.jpg' },
  { key: 'relaciones', name: 'Relaciones', src: '/art/areas/relaciones.jpg' },
  { key: 'crecimiento', name: 'Crecimiento', src: '/art/areas/crecimiento.jpg' },
  { key: 'ocio', name: 'Ocio', src: '/art/areas/ocio.jpg' },
  { key: 'hogar', name: 'Hogar', src: '/art/areas/hogar.jpg' },
  { key: 'proposito', name: 'Propósito', src: '/art/areas/proposito.jpg' },
  { key: 'estudio', name: 'Estudio', src: '/art/areas/estudio.jpg' },
  { key: 'negocio', name: 'Negocio', src: '/art/areas/negocio.jpg' },
  { key: 'familia', name: 'Familia', src: '/art/areas/familia.jpg' },
];

/** Imagen para una clave de plantilla (salud, finanzas, ...). */
export function areaArt(key?: string): string | undefined {
  if (!key) return undefined;
  const base = key.split('-')[0];
  return AREA_ART.find((a) => a.key === base)?.src;
}
