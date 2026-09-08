import type { AppState } from '../types';

const KEY = 'life-os:v1';

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppState;
    if (parsed?.version !== 1) return null;
    return parsed;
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
  } catch {
    /* noop */
  }
}

export function exportJSON(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function parseImport(text: string): AppState {
  const data = JSON.parse(text) as Partial<AppState>;
  if (data.version !== 1 || !Array.isArray(data.areas)) {
    throw new Error('El archivo no tiene el formato de Life OS.');
  }
  return {
    version: 1,
    settings: { name: '', theme: 'system', weekStartsOn: 1, onboarded: true, ...data.settings },
    areas: data.areas,
    goals: data.goals ?? [],
    habits: data.habits ?? [],
    tasks: data.tasks ?? [],
    checkIns: data.checkIns ?? [],
    journal: data.journal ?? [],
  };
}
