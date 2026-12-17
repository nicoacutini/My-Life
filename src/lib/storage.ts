import { DEFAULT_CATEGORIES } from '../data/finance';
import type { AppState, HeroSettings, ModuleFlags, Settings } from '../types';
import { uid } from './id';

const BASE_KEY = 'my-life:v1';
const LEGACY_KEY = 'life-os:v1';
// Con cuentas, cada usuario tiene su propia copia local: así nadie arranca con los datos de otro.
let KEY = BASE_KEY;
let scoped = false;

export function setStorageScope(userId: string | null): void {
  KEY = userId ? `${BASE_KEY}:u:${userId}` : BASE_KEY;
  scoped = !!userId;
}

export const DEFAULT_MODULES: ModuleFlags = { calendar: true, quotes: true, wellbeing: false, finance: false, focus: true, hero: true, gym: false };

export function defaultHeroSettings(): HeroSettings {
  return { figure: 'him', nickname: '', mandatoryAreaIds: [], rewards: [], likes: [], suggestions: true };
}

export function defaultSettings(): Settings {
  return {
    name: '',
    address: 'm',
    theme: 'system',
    fontDisplay: 'cormorant',
    fontBody: 'figtree',
    weekStartsOn: 1,
    onboarded: false,
    tourDone: false,
    modules: { ...DEFAULT_MODULES },
    focus: { workMin: 25, breakMin: 5 },
    wellbeing: { waterGoal: 8, sleepGoal: 8 },
    finance: { currency: '$' },
    customQuotes: [],
    themeSchedule: { dayStart: 7, nightStart: 20 },
    reminders: { morning: false, morningTime: '08:00', events: false, eventsMinutes: 15, weeklyReview: false, evening: false, eveningTime: '20:00' },
    google: { clientId: '', connected: false },
    hero: defaultHeroSettings(),
    community: { proposals: [], interests: [] },
  };
}

export function defaultCategories() {
  return DEFAULT_CATEGORIES.map((c) => ({ ...c, id: uid() }));
}

/** Completa campos faltantes de versiones anteriores o de importaciones parciales. */
export function migrate(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Omit<Partial<AppState>, 'version'> & { version?: number };
  if (d.version !== 1 && d.version !== 2) return null;
  if (!Array.isArray(d.areas)) return null;
  const s = (d.settings ?? {}) as Partial<Settings>;
  const base = defaultSettings();
  return {
    version: 2,
    settings: {
      ...base,
      ...s,
      modules: { ...base.modules, ...(s.modules ?? {}) },
      focus: { ...base.focus, ...(s.focus ?? {}) },
      wellbeing: { ...base.wellbeing, ...(s.wellbeing ?? {}) },
      finance: { ...base.finance, ...(s.finance ?? {}) },
      customQuotes: s.customQuotes ?? [],
      themeSchedule: { ...base.themeSchedule, ...(s.themeSchedule ?? {}) },
      reminders: { ...base.reminders, ...(s.reminders ?? {}) },
      google: { ...base.google, ...(s.google ?? {}) },
      hero: { ...base.hero, ...(s.hero ?? {}) },
      community: { ...base.community, ...(s.community ?? {}) },
    },
    areas: d.areas,
    goals: d.goals ?? [],
    habits: d.habits ?? [],
    tasks: d.tasks ?? [],
    checkIns: d.checkIns ?? [],
    journal: d.journal ?? [],
    events: d.events ?? [],
    transactions: d.transactions ?? [],
    financeCategories: d.financeCategories && d.financeCategories.length ? d.financeCategories : defaultCategories(),
    wellbeing: d.wellbeing ?? {},
    focusSessions: d.focusSessions ?? [],
    hero: d.hero,
    gym: { days: d.gym?.days ?? [], workouts: d.gym?.workouts ?? [], habitId: d.gym?.habitId },
  };
}

export function loadState(): AppState | null {
  try {
    // Migración del nombre anterior: si no hay datos nuevos, se leen los viejos y se guardan con la clave nueva.
    const raw = localStorage.getItem(KEY) ?? (scoped ? null : localStorage.getItem(LEGACY_KEY));
    if (!raw) return null;
    const state = migrate(JSON.parse(raw));
    if (state && !localStorage.getItem(KEY)) localStorage.setItem(KEY, raw);
    return state;
  } catch {
    return null;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('No se pudo guardar el estado', e);
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(KEY);
    if (!scoped) localStorage.removeItem(LEGACY_KEY);
  } catch {
    /* noop */
  }
}

/** Datos guardados en este dispositivo antes de tener cuenta (para ofrecer pasarlos a la cuenta). */
export function loadDeviceState(): AppState | null {
  try {
    const raw = localStorage.getItem(BASE_KEY) ?? localStorage.getItem(LEGACY_KEY);
    return raw ? migrate(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function clearDeviceState(): void {
  try {
    localStorage.removeItem(BASE_KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    /* noop */
  }
}

export function exportJSON(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function parseImport(text: string): AppState {
  const state = migrate(JSON.parse(text));
  if (!state) throw new Error('El archivo no tiene el formato de My Life.');
  return { ...state, settings: { ...state.settings, onboarded: true } };
}
