import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import type { Area, AppState, CheckIn, Goal, Habit, JournalEntry, Settings, Task } from '../types';
import { TEMPLATES } from '../data/templates';
import { uid } from '../lib/id';
import { todayISO } from '../lib/dates';
import { loadState, saveState } from '../lib/storage';

export const initialState: AppState = {
  version: 1,
  settings: { name: '', theme: 'system', weekStartsOn: 1, onboarded: false },
  areas: [],
  goals: [],
  habits: [],
  tasks: [],
  checkIns: [],
  journal: [],
};

type Action =
  | { type: 'REPLACE'; state: AppState }
  | { type: 'SETTINGS'; patch: Partial<Settings> }
  | { type: 'APPLY_TEMPLATE'; templateId: string; enabledKeys?: string[]; withSuggestions: boolean }
  | { type: 'AREA_UPSERT'; area: Area }
  | { type: 'AREA_DELETE'; id: string }
  | { type: 'AREA_MOVE'; id: string; dir: -1 | 1 }
  | { type: 'GOAL_UPSERT'; goal: Goal }
  | { type: 'GOAL_DELETE'; id: string }
  | { type: 'MILESTONE_TOGGLE'; goalId: string; milestoneId: string }
  | { type: 'HABIT_UPSERT'; habit: Habit }
  | { type: 'HABIT_DELETE'; id: string }
  | { type: 'HABIT_TOGGLE'; id: string; date: string }
  | { type: 'TASK_UPSERT'; task: Task }
  | { type: 'TASK_DELETE'; id: string }
  | { type: 'TASK_TOGGLE'; id: string }
  | { type: 'CHECKIN_ADD'; checkIn: CheckIn }
  | { type: 'JOURNAL_ADD'; entry: JournalEntry }
  | { type: 'JOURNAL_DELETE'; id: string };

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) return [...list, item];
  const next = list.slice();
  next[i] = item;
  return next;
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'REPLACE':
      return action.state;
    case 'SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'APPLY_TEMPLATE': {
      const tpl = TEMPLATES.find((t) => t.id === action.templateId);
      if (!tpl) return state;
      const now = new Date().toISOString();
      const areas: Area[] = [];
      const habits: Habit[] = [];
      const goals: Goal[] = [];
      tpl.areas.forEach((a, i) => {
        if (action.enabledKeys && !action.enabledKeys.includes(a.key)) return;
        const area: Area = { id: uid(), name: a.name, icon: a.icon, color: a.color, description: a.description, order: i, enabled: true };
        areas.push(area);
        if (action.withSuggestions) {
          a.habits?.forEach((h) => habits.push({ id: uid(), areaId: area.id, title: h.title, frequency: h.frequency, log: {}, createdAt: now }));
          a.goals?.forEach((g) => goals.push({ id: uid(), areaId: area.id, title: g, status: 'active', milestones: [], createdAt: now }));
        }
      });
      return { ...state, settings: { ...state.settings, templateId: tpl.id }, areas, habits, goals, tasks: [], checkIns: [], journal: [] };
    }
    case 'AREA_UPSERT':
      return { ...state, areas: upsert(state.areas, action.area) };
    case 'AREA_DELETE':
      return {
        ...state,
        areas: state.areas.filter((a) => a.id !== action.id),
        goals: state.goals.filter((g) => g.areaId !== action.id),
        habits: state.habits.filter((h) => h.areaId !== action.id),
        tasks: state.tasks.map((t) => (t.areaId === action.id ? { ...t, areaId: undefined, goalId: undefined } : t)),
      };
    case 'AREA_MOVE': {
      const sorted = state.areas.slice().sort((a, b) => a.order - b.order);
      const i = sorted.findIndex((a) => a.id === action.id);
      const j = i + action.dir;
      if (i === -1 || j < 0 || j >= sorted.length) return state;
      [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
      return { ...state, areas: sorted.map((a, idx) => ({ ...a, order: idx })) };
    }
    case 'GOAL_UPSERT':
      return { ...state, goals: upsert(state.goals, action.goal) };
    case 'GOAL_DELETE':
      return {
        ...state,
        goals: state.goals.filter((g) => g.id !== action.id),
        tasks: state.tasks.map((t) => (t.goalId === action.id ? { ...t, goalId: undefined } : t)),
      };
    case 'MILESTONE_TOGGLE':
      return {
        ...state,
        goals: state.goals.map((g) =>
          g.id !== action.goalId
            ? g
            : { ...g, milestones: g.milestones.map((m) => (m.id === action.milestoneId ? { ...m, done: !m.done } : m)) },
        ),
      };
    case 'HABIT_UPSERT':
      return { ...state, habits: upsert(state.habits, action.habit) };
    case 'HABIT_DELETE':
      return { ...state, habits: state.habits.filter((h) => h.id !== action.id) };
    case 'HABIT_TOGGLE':
      return {
        ...state,
        habits: state.habits.map((h) => {
          if (h.id !== action.id) return h;
          const log = { ...h.log };
          if (log[action.date]) delete log[action.date];
          else log[action.date] = true;
          return { ...h, log };
        }),
      };
    case 'TASK_UPSERT':
      return { ...state, tasks: upsert(state.tasks, action.task) };
    case 'TASK_DELETE':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
    case 'TASK_TOGGLE':
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)) };
    case 'CHECKIN_ADD':
      return { ...state, checkIns: [...state.checkIns.filter((c) => c.date !== action.checkIn.date), action.checkIn] };
    case 'JOURNAL_ADD':
      return { ...state, journal: [...state.journal, action.entry] };
    case 'JOURNAL_DELETE':
      return { ...state, journal: state.journal.filter((j) => j.id !== action.id) };
    default:
      return state;
  }
}

interface Store {
  state: AppState;
  dispatch: (a: Action) => void;
  /** Áreas activas ordenadas. */
  areas: Area[];
  areaById: (id?: string) => Area | undefined;
  latestCheckIn: CheckIn | undefined;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => loadState() ?? initialState);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const t = state.settings.theme;
      const dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f172a' : '#f8fafc');
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [state.settings.theme]);

  const value = useMemo<Store>(() => {
    const areas = state.areas.filter((a) => a.enabled).sort((a, b) => a.order - b.order);
    const latestCheckIn = state.checkIns.slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    return {
      state,
      dispatch,
      areas,
      areaById: (id?: string) => state.areas.find((a) => a.id === id),
      latestCheckIn,
    };
  }, [state]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore fuera de StoreProvider');
  return ctx;
}

export const nowISO = () => new Date().toISOString();
export { todayISO };
