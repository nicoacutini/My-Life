import { QUOTES } from '../data/quotes';
import type { Area, AppState, Quote } from '../types';

const KEYWORDS: Array<[string, RegExp]> = [
  ['salud', /salud|cuerpo|f[ií]sic|deporte|ejercicio|gym|entren|nutri|aliment|sue[ñn]o|dormir/i],
  ['mente', /mente|mental|emoci|calma|ansied|estr[eé]s|medit|bienestar|psico/i],
  ['finanzas', /finan|dinero|plata|ahorro|inver|deuda|econom|presupuesto/i],
  ['negocio', /negocio|empresa|emprend|startup|venta|cliente|marca|proyecto/i],
  ['carrera', /trabajo|carrera|laboral|profesi|empleo|oficina/i],
  ['familia', /famil|hij|pareja|padre|madre|beb[eé]/i],
  ['relaciones', /relaci|amig|amor|social|comunidad|v[ií]nculo|gente/i],
  ['estudio', /estudi|curs|univers|facultad|examen|escuela|colegio|aprend/i],
  ['crecimiento', /crecim|lectura|leer|libro|desarrollo|habilidad|idioma/i],
  ['ocio', /ocio|divers|hobb|juego|creativ|arte|m[uú]sica|viaj/i],
  ['hogar', /hogar|casa|orden|entorno|espacio|limpieza/i],
  ['proposito', /prop[oó]sito|espirit|fe|sentido|valores|gratitud|dios/i],
];

/** Tema de frases de un área: el tag guardado, o inferido por nombre y descripción. */
export function areaTopic(area: Area): string {
  if (area.tag) return area.tag;
  const text = `${area.name} ${area.description ?? ''}`;
  for (const [topic, re] of KEYWORDS) if (re.test(text)) return topic;
  return 'general';
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Generador determinista simple (mulberry32). */
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Frase del día orientada a la persona: pesa más el área más floja del último
 * check-in y las áreas con metas activas. `offset` permite pedir "otra".
 */
export function dailyQuote(state: AppState, date: string, offset = 0): { quote: Quote; topic: string } {
  const areas = state.areas.filter((a) => a.enabled);
  const weights = new Map<string, number>();
  const bump = (t: string, w: number) => weights.set(t, (weights.get(t) ?? 0) + w);
  bump('general', 1.5);
  areas.forEach((a) => bump(areaTopic(a), 1));
  state.goals.filter((g) => g.status === 'active').forEach((g) => {
    const a = areas.find((x) => x.id === g.areaId);
    if (a) bump(areaTopic(a), 1.5);
  });
  const last = state.checkIns.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
  if (last) {
    const weakest = areas.slice().sort((a, b) => (last.scores[a.id] ?? 10) - (last.scores[b.id] ?? 10)).slice(0, 2);
    weakest.forEach((a, i) => bump(areaTopic(a), i === 0 ? 3 : 1.5));
  }

  const rand = rng(hash(`${date}#${offset}`));
  const entries = [...weights.entries()];
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  let topic = 'general';
  for (const [t, w] of entries) {
    r -= w;
    if (r <= 0) {
      topic = t;
      break;
    }
  }

  const all = [...state.settings.customQuotes, ...QUOTES];
  let pool = all.filter((x) => x.topics.includes(topic));
  if (pool.length === 0) pool = all.filter((x) => x.topics.includes('general'));
  // Las frases propias entran en cualquier tema con la misma probabilidad.
  const custom = state.settings.customQuotes.filter((x) => !pool.includes(x));
  pool = [...pool, ...custom];
  const quote = pool[Math.floor(rand() * pool.length)] ?? QUOTES[0];
  return { quote, topic: quote.topics[0] ?? topic };
}
