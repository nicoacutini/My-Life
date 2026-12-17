// Tu estatua de mármol: vive de lo que cumplís. Oro cuando cumplís, grietas cuando no.
import type { AppState, Area, HeroEvent, HeroSettings, HeroState, Reward } from '../types';
import { addDays, todayISO, toISODate } from './dates';
import { isDueOn } from './habits';
import { uid } from './id';

export const HP_MAX = 100;
export const REVIVAL_DAYS = 7;

/* ---------- Misiones del día ---------- */

export interface Mission {
  id: string;
  kind: 'habit' | 'task';
  title: string;
  areaId?: string;
  done: boolean;
}

/** Las misiones de un día: hábitos que tocan ese día y tareas con vencimiento ese día. */
export function missionsForDay(state: AppState, date: string): Mission[] {
  const enabled = new Set(state.areas.filter((a) => a.enabled).map((a) => a.id));
  const out: Mission[] = [];
  for (const h of state.habits) {
    if (h.archived || !enabled.has(h.areaId)) continue;
    // La fecha de creación en hora local (createdAt suele estar en UTC: de noche ya sería mañana).
    if ((h.createdAt.length > 10 ? toISODate(new Date(h.createdAt)) : h.createdAt) > date) continue;
    const done = !!h.log[date];
    if (h.frequency.type === 'perWeek') {
      if (done) out.push({ id: h.id, kind: 'habit', title: h.title, areaId: h.areaId, done }); // semanal: solo suma, no resta
      continue;
    }
    if (isDueOn(h, date)) out.push({ id: h.id, kind: 'habit', title: h.title, areaId: h.areaId, done });
  }
  for (const t of state.tasks) {
    if (t.dueDate === date) out.push({ id: t.id, kind: 'task', title: t.title, areaId: t.areaId, done: t.done });
  }
  return out;
}

export interface AreaStatus {
  area: Area;
  mandatory: boolean;
  done: number;
  total: number;
  failed: boolean; // obligatoria con misiones y ninguna cumplida
}

export function areaStatuses(state: AppState, missions: Mission[]): AreaStatus[] {
  const mandatory = new Set(state.settings.hero.mandatoryAreaIds);
  return state.areas
    .filter((a) => a.enabled)
    .sort((a, b) => a.order - b.order)
    .map((area) => {
      const ms = missions.filter((m) => m.areaId === area.id);
      const done = ms.filter((m) => m.done).length;
      const isM = mandatory.has(area.id);
      return { area, mandatory: isM, done, total: ms.length, failed: isM && ms.length > 0 && done === 0 };
    })
    .filter((s) => s.total > 0 || s.mandatory);
}

/* ---------- Nivel y aspecto ---------- */

export function levelFor(xp: number): number {
  return 1 + Math.floor(xp / 150);
}
export function xpIntoLevel(xp: number): { into: number; need: number } {
  return { into: xp % 150, need: 150 };
}

export type HeroLook = 'raw' | 'plain' | 'gold1' | 'gold2' | 'cracked' | 'broken';

export function heroLook(h: HeroState): HeroLook {
  if (h.status === 'dead') return 'broken';
  if (h.hp < 35) return 'cracked';
  if (h.xp === 0) return 'raw';
  const lvl = levelFor(h.xp);
  if (lvl >= 4) return 'gold2';
  if (lvl >= 2) return 'gold1';
  return 'plain';
}

export const LOOK_LABEL: Record<HeroLook, string> = {
  raw: 'Recién tallada',
  plain: 'Entera',
  gold1: 'Con vetas de oro',
  gold2: 'Cubierta de oro',
  cracked: 'Agrietada',
  broken: 'Rota',
};

/* ---------- Catálogo de premios ---------- */

export const LIKE_TAGS: Array<{ id: string; label: string }> = [
  { id: 'comida', label: 'Comida rica' },
  { id: 'descanso', label: 'Descanso' },
  { id: 'salidas', label: 'Salidas' },
  { id: 'pantalla', label: 'Series y juegos' },
  { id: 'compras', label: 'Comprarme algo' },
  { id: 'cuidado', label: 'Cuidarme' },
  { id: 'gente', label: 'Gente querida' },
  { id: 'aventura', label: 'Aventura' },
];

export const REWARD_CATALOG: Array<{ title: string; cost: number; tag: string }> = [
  { title: 'Una pizza sin culpa', cost: 20, tag: 'comida' },
  { title: 'Postre que elijas', cost: 10, tag: 'comida' },
  { title: 'Desayuno afuera', cost: 25, tag: 'comida' },
  { title: 'Una mañana sin alarma', cost: 30, tag: 'descanso' },
  { title: 'Siesta larga', cost: 12, tag: 'descanso' },
  { title: 'Un día sin hábitos', cost: 60, tag: 'descanso' },
  { title: 'Salida con amigos', cost: 35, tag: 'salidas' },
  { title: 'Ir al cine', cost: 25, tag: 'salidas' },
  { title: 'Cena en un lugar nuevo', cost: 45, tag: 'salidas' },
  { title: 'Maratón de una serie', cost: 20, tag: 'pantalla' },
  { title: 'Dos horas de videojuegos', cost: 15, tag: 'pantalla' },
  { title: 'Un capricho chico', cost: 40, tag: 'compras' },
  { title: 'Ese libro que querías', cost: 30, tag: 'compras' },
  { title: 'Masaje o spa', cost: 70, tag: 'cuidado' },
  { title: 'Un baño largo con música', cost: 10, tag: 'cuidado' },
  { title: 'Llamada larga con alguien querido', cost: 8, tag: 'gente' },
  { title: 'Visita sorpresa a alguien', cost: 20, tag: 'gente' },
  { title: 'Escapada de un día', cost: 90, tag: 'aventura' },
  { title: 'Probar algo que nunca hiciste', cost: 35, tag: 'aventura' },
];

/** Sugerencias de la app: primero lo que te gusta, después el resto. */
export function suggestedRewards(hs: HeroSettings): Reward[] {
  const liked = REWARD_CATALOG.filter((r) => hs.likes.includes(r.tag));
  const rest = REWARD_CATALOG.filter((r) => !hs.likes.includes(r.tag));
  const have = new Set(hs.rewards.map((r) => r.title));
  return [...liked, ...rest].filter((r) => !have.has(r.title)).map((r) => ({ id: 'cat:' + r.title, title: r.title, cost: r.cost, source: 'app' as const, tag: r.tag }));
}

function pick<T>(list: T[], seed: number): T {
  return list[Math.abs(seed) % list.length];
}
function hashDate(date: string): number {
  let h = 0;
  for (const c of date) h = (h * 31 + c.charCodeAt(0)) | 0;
  return h;
}

/** Premio sorpresa: uno al azar entre los tuyos y los sugeridos, gratis. */
export function surpriseFor(hs: HeroSettings, date: string): Reward {
  const pool = [...hs.rewards, ...(hs.suggestions ? suggestedRewards(hs) : [])];
  const base = pool.length ? pick(pool, hashDate(date)) : { id: 'x', title: 'Una tarde libre', cost: 0, source: 'app' as const };
  return { id: uid(), title: base.title, cost: 0, source: 'surprise', tag: base.tag };
}

/** Tres opciones para elegir premio al subir de nivel. */
export function pickOptions(hs: HeroSettings, seed: number): Reward[] {
  const pool = [...hs.rewards, ...(hs.suggestions ? suggestedRewards(hs) : [])];
  if (pool.length === 0) return [];
  const out: Reward[] = [];
  for (let i = 0; i < Math.min(3, pool.length); i++) {
    const r = pool[(Math.abs(seed) + i * 7) % pool.length];
    if (!out.find((o) => o.title === r.title)) out.push({ ...r, id: uid(), cost: 0, source: 'pick' });
  }
  return out;
}

/* ---------- Estado inicial y cierre diario ---------- */

export function newHero(date = todayISO()): HeroState {
  return { createdAt: date, lastClosed: date, hp: HP_MAX, xp: 0, gold: 0, streak: 0, status: 'alive', deaths: 0, pendingPicks: 0, claimed: [], log: [], inventory: [], equipped: [] };
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Cierra un día: suma lo cumplido, resta lo que faltó, y decide si la estatua se rompe o revive. */
export function closeDay(state: AppState, hero: HeroState, date: string): HeroState {
  const missions = missionsForDay(state, date);
  const statuses = areaStatuses(state, missions);
  const total = missions.length;
  const done = missions.filter((m) => m.done).length;
  const failedAreas = statuses.filter((s) => s.failed).map((s) => s.area.id);
  const ratio = total ? done / total : 1;

  let hp = hero.hp;
  let xp = hero.xp;
  let gold = hero.gold;
  let streak = hero.streak;
  let note: string | undefined;

  if (hero.status === 'dead') {
    // Misión especial: siete días seguidos cumpliendo todo, sin excepción.
    const rev = hero.revival ?? { progress: 0, required: REVIVAL_DAYS };
    const perfect = total > 0 && done === total && failedAreas.length === 0;
    const progress = perfect ? rev.progress + 1 : 0;
    const ev: HeroEvent = { date, done, total, hpDelta: 0, xpDelta: 0, goldDelta: 0, failedAreaIds: failedAreas, note: perfect ? `Misión de regreso: ${progress}/${rev.required}` : total === 0 ? 'Sin misiones: la misión de regreso se reinicia' : 'Día incompleto: la misión de regreso vuelve a cero' };
    if (progress >= rev.required) {
      return { ...hero, status: 'alive', hp: 50, streak: 0, revival: undefined, lastClosed: date, log: [...hero.log, { ...ev, note: 'Volviste. La estatua se rehízo.' }].slice(-90) };
    }
    return { ...hero, revival: { progress, required: rev.required }, lastClosed: date, log: [...hero.log, ev].slice(-90) };
  }

  const xpDelta = done * 10;
  let goldDelta = done;
  let hpDelta = 0;
  if (total > 0) {
    if (ratio === 1) {
      goldDelta += 5;
      hpDelta += 5;
      streak += 1;
      note = 'Día completo';
    } else if (ratio >= 0.7) {
      hpDelta += 2;
      streak += 1;
    } else if (ratio < 0.5) {
      hpDelta -= 5;
      streak = 0;
    } else {
      streak = 0;
    }
  }
  hpDelta -= failedAreas.length * 15;
  if (failedAreas.length) note = `${failedAreas.length} área${failedAreas.length > 1 ? 's' : ''} obligatoria${failedAreas.length > 1 ? 's' : ''} sin cumplir`;

  const prevLevel = levelFor(xp);
  hp = clamp(hp + hpDelta, 0, HP_MAX);
  xp += xpDelta;
  gold += goldDelta;
  const levelUps = levelFor(xp) - prevLevel;

  let next: HeroState = { ...hero, hp, xp, gold, streak, lastClosed: date, pendingPicks: hero.pendingPicks + Math.max(0, levelUps) };
  if (streak > 0 && streak % 7 === 0 && !next.pendingSurprise) next = { ...next, pendingSurprise: surpriseFor(state.settings.hero, date) };

  const ev: HeroEvent = { date, done, total, hpDelta: hp - hero.hp, xpDelta, goldDelta, failedAreaIds: failedAreas, note };

  if (hp <= 0) {
    // Se rompió: se pierde casi todo. Para volver hay que ganárselo.
    return {
      ...next,
      status: 'dead',
      hp: 0,
      xp: 0,
      gold: 0,
      streak: 0,
      deaths: hero.deaths + 1,
      pendingSurprise: undefined,
      pendingPicks: 0,
      inventory: [],
      equipped: [],
      revival: { progress: 0, required: REVIVAL_DAYS },
      log: [...hero.log, { ...ev, note: 'La estatua se rompió.' }].slice(-90),
    };
  }
  return { ...next, log: [...hero.log, ev].slice(-90) };
}

/** Cierra todos los días pendientes hasta ayer. Idempotente. */
export function closePendingDays(state: AppState, hero: HeroState, today = todayISO()): HeroState {
  let h = hero;
  let cursor = addDays(h.lastClosed, 1);
  let guard = 0;
  while (cursor < today && guard < 400) {
    h = closeDay(state, h, cursor);
    cursor = addDays(cursor, 1);
    guard++;
  }
  return h;
}

/** Resumen vivo de hoy (sin cerrar): para la tarjeta de Hoy. */
export function todaySummary(state: AppState) {
  const date = todayISO();
  const missions = missionsForDay(state, date);
  const statuses = areaStatuses(state, missions);
  const pendingMandatory = statuses.filter((s) => s.mandatory && s.total > 0 && s.done === 0);
  return { missions, statuses, done: missions.filter((m) => m.done).length, total: missions.length, pendingMandatory };
}
