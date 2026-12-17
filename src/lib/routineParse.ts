// Convierte una rutina escrita a mano (notas, WhatsApp, papel pasado a texto) en días y ejercicios.
// Ejemplo:
//   Día 1 - Pecho y tríceps
//   Press banca 4x10 60kg
//   Aperturas 3 x 12 (desc 60s)
//   Tríceps polea 3 series de 15
import { EXERCISES, type ExerciseDef } from '../data/exercises';
import type { RoutineDay, RoutineExercise } from '../types';
import { uid } from './id';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set(['de', 'con', 'en', 'el', 'la', 'los', 'las', 'al', 'a', 'y', 'o', 'para', 'por', 'del']);

/** El ejercicio del catálogo más parecido al nombre escrito, o nada si no hay uno razonable. */
export function guessExercise(name: string): ExerciseDef | undefined {
  const words = norm(name).split(' ').filter((w) => w.length > 1 && !STOP.has(w));
  if (!words.length) return undefined;
  let best: ExerciseDef | undefined;
  let bestScore = 0;
  for (const e of EXERCISES) {
    const hay = norm([e.name, ...(e.alias ?? [])].join(' ')).split(' ');
    let score = 0;
    for (const w of words) {
      if (hay.includes(w)) score += 2;
      else if (w.length > 3 && hay.some((h) => h.length > 3 && (h.startsWith(w.slice(0, 4)) || w.startsWith(h.slice(0, 4))))) score += 1;
    }
    // A igual puntaje gana el primero del catálogo (el más clásico de cada grupo).
    if (score > bestScore) {
      best = e;
      bestScore = score;
    }
  }
  return bestScore >= Math.max(2, words.length) ? best : undefined;
}

const SETS_FAIL = /(\d{1,2})\s*[x×*]\s*(m[aá]x(?:imo)?|al fallo|fallo|amrap)\b/i;
const DURATION = /(\d{1,3})\s*(?:min|mins|minutos)\b/i;
const SETS_X = /(\d{1,2})\s*[x×*]\s*(\d{1,3}(?:\s*[-–a/]\s*\d{1,3})?(?:\s*(?:s|seg|segundos|"|min|minutos|m)\b)?)/i;
const SETS_WORD = /(\d{1,2})\s*(?:series?|sets?)\s*(?:de|x)?\s*(\d{1,3}(?:\s*[-–a/]\s*\d{1,3})?(?:\s*(?:s|seg|segundos|"|min|minutos)\b)?)?(?:\s*(?:reps?|repeticiones))?/i;
const WEIGHT = /(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:kg|kgs|kilos?)\b/i;
const REST = /(?:desc(?:anso|\.)?|rest|pausa)\s*:?\s*(\d{1,3})\s*(s|seg|segundos|"|min|minutos|m|')?|(\d{1,2})\s*'\s*(\d{1,2})?/i;
const BULLET = /^\s*(?:[-–•*·>]+|\d{1,2}\s*[.)-])\s*/;

function restSeconds(m: RegExpMatchArray): number | undefined {
  if (m[1]) {
    const n = Number(m[1]);
    const unit = (m[2] ?? '').toLowerCase();
    return unit.startsWith('m') || unit === "'" ? n * 60 : n;
  }
  if (m[3]) return Number(m[3]) * 60 + Number(m[4] ?? 0);
  return undefined;
}

function cleanName(s: string): string {
  const t = s
    .replace(/[()[\]{}]/g, ' ')
    .replace(/\s*[-–:|,;]\s*$/g, '')
    .replace(/^\s*[-–:|,;]\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return t ? t[0].toUpperCase() + t.slice(1) : t;
}

function looksLikeHeader(line: string): boolean {
  if (line.length > 48) return false;
  if (/[:]\s*$/.test(line)) return true;
  if (/^(d[ií]a|day|rutina|sesi[oó]n|entreno|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|semana|bloque|tren)\b/i.test(line)) return true;
  // Una línea corta sin números que no es un ejercicio conocido: probablemente un título ("Pecho y tríceps").
  return !/\d/.test(line) && !guessExercise(line);
}

export interface ParsedRoutine {
  days: RoutineDay[];
  /** Líneas que no se entendieron. */
  skipped: string[];
}

export function parseRoutine(text: string): ParsedRoutine {
  const days: RoutineDay[] = [];
  const skipped: string[] = [];
  let cur: RoutineDay | null = null;
  const newDay = (name: string) => {
    cur = { id: uid(), name, exercises: [] };
    days.push(cur);
    return cur;
  };

  for (const raw of text.split(/\r?\n/)) {
    let line = raw.replace(BULLET, '').trim();
    if (!line) continue;
    const fail = line.match(SETS_FAIL);
    if (fail) line = line.replace(fail[0], ` ${fail[1]}x0 `);
    const sx = line.match(SETS_X) ?? line.match(SETS_WORD);
    const dur = !sx ? line.match(DURATION) : null;
    if (dur) {
      // Cardio por tiempo: "Cinta 20 min".
      const name = cleanName(line.replace(dur[0], ' '));
      const def = guessExercise(name);
      const day: RoutineDay = cur ?? newDay(`Día ${String.fromCharCode(65 + days.length)}`);
      const ex = makeExercise(name || 'Cardio', def, 1, `${dur[1]} min`);
      ex.rest = 0;
      day.exercises.push(ex);
      continue;
    }
    if (!sx) {
      if (looksLikeHeader(line)) {
        const title = line.replace(/[:]\s*$/, '');
        // "MIERCOLES" → "Miercoles": los títulos en mayúsculas gritan.
        newDay(cleanName(title === title.toUpperCase() ? title.toLowerCase() : title));
        continue;
      }
      // Ejercicio sin series escritas ("Plancha"): si es conocido, va con 3 series por defecto.
      const def = guessExercise(line);
      if (def) {
        const day: RoutineDay = cur ?? newDay(`Día ${String.fromCharCode(65 + days.length)}`);
        day.exercises.push(makeExercise(line, def, 3, def.group === 'Core' ? '15' : '10'));
      } else skipped.push(raw.trim());
      continue;
    }
    const sets = Math.max(1, Math.min(12, Number(sx[1])));
    const reps = fail ? 'máx' : (sx[2] ?? '10').replace(/\s+/g, ' ').replace(/\s*a\s*/, '-').trim();
    line = line.replace(sx[0], ' ');
    const w = line.match(WEIGHT);
    if (w) line = line.replace(w[0], ' ');
    const r = line.match(REST);
    if (r) line = line.replace(r[0], ' ');
    const name = cleanName(line) || 'Ejercicio';
    const def = guessExercise(name);
    const day: RoutineDay = cur ?? newDay(`Día ${String.fromCharCode(65 + days.length)}`);
    const ex = makeExercise(name, def, sets, reps);
    if (w) ex.weight = Number(w[1].replace(',', '.'));
    if (r) {
      const secs = restSeconds(r);
      if (secs !== undefined) ex.rest = secs;
    }
    day.exercises.push(ex);
  }
  return { days: days.filter((d) => d.exercises.length > 0), skipped };
}

function makeExercise(name: string, def: ExerciseDef | undefined, sets: number, reps: string): RoutineExercise {
  const cardio = def?.group === 'Cardio';
  // "45 s", "20 min": se registra por tiempo (temporizador y segundos), no por repeticiones.
  const timed = /\d\s*(s|seg|segundos|"|min|minutos)\b/i.test(reps);
  return { id: uid(), ref: def?.key, name: cleanName(name), sets, reps, rest: cardio ? 0 : 90, ...(timed ? { kind: 'time' as const } : {}) };
}

