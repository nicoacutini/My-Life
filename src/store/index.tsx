import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';
import type { Area, AppState, BodyLog, BodyPhoto, CalendarEvent, CheckIn, FinanceCategory, FocusSession, Goal, Habit, HeroSettings, JournalEntry, ModuleFlags, Quote, Reward, RoutineDay, Settings, StepsDay, Task, TrainingPlan, Transaction, WellbeingDay, Workout } from '../types';
import { applyTrainingImport, linkHabits, stepsMet, type TrainingFile } from '../lib/trainingImport';
import { closePendingDays, newHero } from '../lib/hero';
import { AREA_CATALOG, TEMPLATES } from '../data/templates';
import { areaArt } from '../lib/art';
import { uid } from '../lib/id';
import { todayISO } from '../lib/dates';
import { defaultCategories, defaultSettings, loadState, saveState } from '../lib/storage';

export function makeInitialState(): AppState {
  return {
    version: 2,
    settings: defaultSettings(),
    areas: [],
    goals: [],
    habits: [],
    tasks: [],
    checkIns: [],
    journal: [],
    events: [],
    transactions: [],
    financeCategories: defaultCategories(),
    wellbeing: {},
    focusSessions: [],
    gym: { days: [], workouts: [] },
  };
}

type Action =
  | { type: 'REPLACE'; state: AppState }
  | { type: 'SETTINGS'; patch: Partial<Settings> }
  | { type: 'APPLY_TEMPLATE'; templateId: string; enabledKeys?: string[]; withSuggestions: boolean }
  | { type: 'SETUP_GAME'; templateId: string; picks: Array<{ key?: string; area: Area; mandatory: boolean }>; withSuggestions: boolean }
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
  | { type: 'JOURNAL_DELETE'; id: string }
  | { type: 'JOURNAL_UPDATE'; entry: JournalEntry }
  | { type: 'MODULES'; patch: Partial<ModuleFlags> }
  | { type: 'EVENT_UPSERT'; event: CalendarEvent }
  | { type: 'EVENT_DELETE'; id: string }
  | { type: 'EVENTS_REPLACE_SOURCE'; source: CalendarEvent['source']; events: CalendarEvent[] }
  | { type: 'TX_UPSERT'; tx: Transaction }
  | { type: 'TX_DELETE'; id: string }
  | { type: 'CATEGORY_UPSERT'; category: FinanceCategory }
  | { type: 'CATEGORY_DELETE'; id: string }
  | { type: 'WELLBEING_SET'; date: string; patch: Partial<WellbeingDay> }
  | { type: 'FOCUS_ADD'; session: FocusSession }
  | { type: 'QUOTE_ADD'; quote: Quote }
  | { type: 'QUOTE_DELETE'; id: string }
  | { type: 'HERO_SETTINGS'; patch: Partial<HeroSettings> }
  | { type: 'HERO_CLOSE'; today: string }
  | { type: 'HERO_CLAIM'; reward: Reward }
  | { type: 'HERO_PICK'; reward: Reward }
  | { type: 'HERO_SURPRISE_TAKE' }
  | { type: 'HERO_RESET' }
  | { type: 'HERO_BUY'; id: string; cost: number }
  | { type: 'HERO_EQUIP'; id: string }
  | { type: 'GYM_DAY_UPSERT'; day: RoutineDay }
  | { type: 'GYM_DAY_DELETE'; id: string }
  | { type: 'GYM_DAY_MOVE'; id: string; dir: -1 | 1 }
  | { type: 'GYM_WORKOUT_SAVE'; workout: Workout }
  | { type: 'GYM_WORKOUT_FINISH'; id: string; finishedAt: string }
  | { type: 'GYM_WORKOUT_DELETE'; id: string }
  | { type: 'GYM_IMPORT'; file: TrainingFile }
  | { type: 'GYM_STEPS_SET'; date: string; value: StepsDay }
  | { type: 'GYM_STEPS_GOAL'; goal: number }
  | { type: 'GYM_PLAN_PATCH'; patch: Partial<TrainingPlan> }
  | { type: 'GYM_EXPORTED'; at: string }
  | { type: 'GYM_PHOTO_ADD'; photo: BodyPhoto }
  | { type: 'GYM_BODY_SET'; date: string; value: BodyLog }
  | { type: 'GYM_PHOTO_DELETE'; id: string };

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) return [...list, item];
  const next = list.slice();
  next[i] = item;
  return next;
}

/** Exportado para las pruebas. */
export function reducer(state: AppState, action: Action): AppState {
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
        if (action.enabledKeys ? !action.enabledKeys.includes(a.key) : a.optional) return;
        const area: Area = { id: uid(), name: a.name, icon: a.icon, image: a.image ?? areaArt(a.key), color: a.color, description: a.description, order: i, enabled: true, tag: a.key.split('-')[0] };
        areas.push(area);
        if (action.withSuggestions) {
          // Menos es más: un hábito sugerido por área, y como máximo 5 en total.
          const first = a.habits?.[0];
          if (first && habits.length < 5) habits.push({ id: uid(), areaId: area.id, title: first.title, frequency: first.frequency, log: {}, createdAt: now });
          a.goals?.forEach((g) => goals.push({ id: uid(), areaId: area.id, title: g, status: 'active', milestones: [], createdAt: now }));
        }
      });
      return { ...state, settings: { ...state.settings, templateId: tpl.id }, areas, habits, goals, tasks: [], checkIns: [], journal: [], events: [], focusSessions: [] };
    }
    case 'SETUP_GAME': {
      // Armar el juego: áreas elegidas del catálogo o propias, con las obligatorias marcadas.
      const now = new Date().toISOString();
      const habits: Habit[] = [];
      const goals: Goal[] = [];
      const areas: Area[] = action.picks.map((p, i) => ({ ...p.area, order: i, enabled: true }));
      if (action.withSuggestions) {
        action.picks.forEach((p) => {
          const def = p.key ? AREA_CATALOG.find((a) => a.key === p.key) : undefined;
          if (!def) return;
          const first = def.habits?.[0];
          if (first && habits.length < 5) habits.push({ id: uid(), areaId: p.area.id, title: first.title, frequency: first.frequency, log: {}, createdAt: now });
          def.goals?.forEach((g) => goals.push({ id: uid(), areaId: p.area.id, title: g, status: 'active', milestones: [], createdAt: now }));
        });
      }
      const mandatoryAreaIds = action.picks.filter((p) => p.mandatory).map((p) => p.area.id);
      return {
        ...state,
        settings: { ...state.settings, templateId: action.templateId, hero: { ...state.settings.hero, mandatoryAreaIds } },
        areas,
        habits,
        goals,
        tasks: [],
        checkIns: [],
        journal: [],
        events: [],
        focusSessions: [],
      };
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
    case 'JOURNAL_UPDATE':
      return { ...state, journal: upsert(state.journal, action.entry) };
    case 'JOURNAL_DELETE':
      return { ...state, journal: state.journal.filter((j) => j.id !== action.id) };
    case 'MODULES':
      return { ...state, settings: { ...state.settings, modules: { ...state.settings.modules, ...action.patch } } };
    case 'EVENT_UPSERT':
      return { ...state, events: upsert(state.events, action.event) };
    case 'EVENT_DELETE':
      return { ...state, events: state.events.filter((e) => e.id !== action.id) };
    case 'EVENTS_REPLACE_SOURCE':
      return { ...state, events: [...state.events.filter((e) => e.source !== action.source), ...action.events] };
    case 'TX_UPSERT':
      return { ...state, transactions: upsert(state.transactions, action.tx) };
    case 'TX_DELETE':
      return { ...state, transactions: state.transactions.filter((t) => t.id !== action.id) };
    case 'CATEGORY_UPSERT':
      return { ...state, financeCategories: upsert(state.financeCategories, action.category) };
    case 'CATEGORY_DELETE': {
      if (state.transactions.some((t) => t.categoryId === action.id)) return state;
      return { ...state, financeCategories: state.financeCategories.filter((c) => c.id !== action.id) };
    }
    case 'WELLBEING_SET': {
      const day = { ...(state.wellbeing[action.date] ?? {}), ...action.patch };
      return { ...state, wellbeing: { ...state.wellbeing, [action.date]: day } };
    }
    case 'FOCUS_ADD':
      return { ...state, focusSessions: [...state.focusSessions, action.session] };
    case 'QUOTE_ADD':
      return { ...state, settings: { ...state.settings, customQuotes: [...state.settings.customQuotes, action.quote] } };
    case 'HERO_SETTINGS':
      return { ...state, settings: { ...state.settings, hero: { ...state.settings.hero, ...action.patch } } };
    case 'HERO_CLOSE': {
      const hero = state.hero ?? newHero(action.today);
      const next = closePendingDays(state, hero, action.today);
      return next === hero && state.hero ? state : { ...state, hero: next };
    }
    case 'HERO_CLAIM': {
      if (!state.hero || state.hero.status === 'dead' || state.hero.gold < action.reward.cost) return state;
      return { ...state, hero: { ...state.hero, gold: state.hero.gold - action.reward.cost, claimed: [{ date: todayISO(), title: action.reward.title, cost: action.reward.cost }, ...state.hero.claimed].slice(0, 60) } };
    }
    case 'HERO_PICK': {
      if (!state.hero || state.hero.pendingPicks <= 0) return state;
      return { ...state, hero: { ...state.hero, pendingPicks: state.hero.pendingPicks - 1, claimed: [{ date: todayISO(), title: action.reward.title + ' (elegido)', cost: 0 }, ...state.hero.claimed].slice(0, 60) } };
    }
    case 'HERO_SURPRISE_TAKE': {
      if (!state.hero?.pendingSurprise) return state;
      const r = state.hero.pendingSurprise;
      return { ...state, hero: { ...state.hero, pendingSurprise: undefined, claimed: [{ date: todayISO(), title: r.title + ' (sorpresa)', cost: 0 }, ...state.hero.claimed].slice(0, 60) } };
    }
    case 'HERO_BUY': {
      const h = state.hero;
      if (!h || h.status === 'dead' || h.gold < action.cost || (h.inventory ?? []).includes(action.id)) return state;
      return { ...state, hero: { ...h, gold: h.gold - action.cost, inventory: [...(h.inventory ?? []), action.id], equipped: [...(h.equipped ?? []), action.id] } };
    }
    case 'HERO_EQUIP': {
      const h = state.hero;
      if (!h || !(h.inventory ?? []).includes(action.id)) return state;
      const eq = h.equipped ?? [];
      return { ...state, hero: { ...h, equipped: eq.includes(action.id) ? eq.filter((x) => x !== action.id) : [...eq, action.id] } };
    }
    case 'HERO_RESET':
      return { ...state, hero: newHero() };
    case 'GYM_DAY_UPSERT':
      return linkHabits({ ...state, gym: { ...state.gym, days: upsert(state.gym.days, action.day) } }, state.gym.days);
    case 'GYM_DAY_DELETE':
      return linkHabits({ ...state, gym: { ...state.gym, days: state.gym.days.filter((d) => d.id !== action.id) } }, state.gym.days);
    case 'GYM_DAY_MOVE': {
      const days = state.gym.days.slice();
      const i = days.findIndex((d) => d.id === action.id);
      const j = i + action.dir;
      if (i === -1 || j < 0 || j >= days.length) return state;
      [days[i], days[j]] = [days[j], days[i]];
      return { ...state, gym: { ...state.gym, days } };
    }
    case 'GYM_WORKOUT_SAVE':
      return { ...state, gym: { ...state.gym, workouts: upsert(state.gym.workouts, action.workout) } };
    case 'GYM_WORKOUT_DELETE': {
      const gone = state.gym.workouts.find((w) => w.id === action.id);
      const workouts = state.gym.workouts.filter((w) => w.id !== action.id);
      // Si era el único entrenamiento terminado de ese día, el hábito "Entrenar" deja de estar cumplido ese día.
      const still = gone && workouts.some((w) => w.finishedAt && w.date === gone.date);
      const habits = gone?.finishedAt && !still
        ? state.habits.map((h) => {
            if (h.id !== state.gym.habitId || !h.log[gone.date]) return h;
            const log = { ...h.log };
            delete log[gone.date];
            return { ...h, log };
          })
        : state.habits;
      return { ...state, habits, gym: { ...state.gym, workouts } };
    }
    case 'GYM_IMPORT':
      return applyTrainingImport(state, action.file).state;
    case 'GYM_EXPORTED':
      return { ...state, gym: { ...state.gym, lastExportAt: action.at } };
    case 'GYM_PLAN_PATCH':
      return { ...state, gym: { ...state.gym, plan: { id: 'plan', name: 'Mi plan', goals: [], rules: [], ...(state.gym.plan ?? {}), ...action.patch } } };
    case 'GYM_STEPS_GOAL': {
      // El hábito creado por la app lleva la meta en el nombre: se actualiza con ella.
      const habits = state.habits.map((h) => (h.id === state.gym.stepsHabitId && /^[\d.]+ pasos$/.test(h.title) ? { ...h, title: `${action.goal.toLocaleString('es-AR')} pasos` } : h));
      return linkHabits({ ...state, habits, gym: { ...state.gym, stepsGoal: action.goal } });
    }
    case 'GYM_STEPS_SET': {
      const steps = { ...(state.gym.steps ?? {}) };
      if (action.value.steps === undefined && !action.value.goalMet) delete steps[action.date];
      else steps[action.date] = action.value;
      const met = stepsMet(action.value, state.gym.stepsGoal);
      // El hábito de pasos sigue al registro de ese día.
      const habits = state.habits.map((h) => {
        if (h.id !== state.gym.stepsHabitId) return h;
        const log = { ...h.log };
        if (met) log[action.date] = true;
        else delete log[action.date];
        return { ...h, log };
      });
      return { ...state, habits, gym: { ...state.gym, steps } };
    }
    case 'GYM_BODY_SET': {
      const body = { ...(state.gym.body ?? {}) };
      const v: BodyLog = {};
      if (action.value.weight !== undefined) v.weight = action.value.weight;
      if (action.value.waist !== undefined) v.waist = action.value.waist;
      if (v.weight === undefined && v.waist === undefined) delete body[action.date];
      else body[action.date] = v;
      return { ...state, gym: { ...state.gym, body } };
    }
    case 'GYM_PHOTO_ADD':
      return { ...state, gym: { ...state.gym, photos: [...(state.gym.photos ?? []), action.photo] } };
    case 'GYM_PHOTO_DELETE':
      return { ...state, gym: { ...state.gym, photos: (state.gym.photos ?? []).filter((p) => p.id !== action.id) } };
    case 'GYM_WORKOUT_FINISH': {
      const w = state.gym.workouts.find((x) => x.id === action.id);
      if (!w) return state;
      const workouts = state.gym.workouts.map((x) => (x.id === w.id ? { ...x, finishedAt: action.finishedAt } : x));
      // Terminar el entrenamiento cumple el hábito del día: tu estatua lo siente.
      const habits = state.habits.map((h) => (h.id === state.gym.habitId && !h.log[w.date] ? { ...h, log: { ...h.log, [w.date]: true as const } } : h));
      return { ...state, habits, gym: { ...state.gym, workouts } };
    }
    case 'QUOTE_DELETE':
      return { ...state, settings: { ...state.settings, customQuotes: state.settings.customQuotes.filter((q) => q.id !== action.id) } };
    default:
      return state;
  }
}

interface Store {
  state: AppState;
  dispatch: (a: Action) => void;
  /** Áreas activas ordenadas. */
  areas: Area[];
  modules: ModuleFlags;
  /** Tema efectivo aplicado ahora (considera sistema y horario). */
  isDark: boolean;
  areaById: (id?: string) => Area | undefined;
  latestCheckIn: CheckIn | undefined;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children, initial }: { children: ReactNode; initial?: AppState }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => initial ?? loadState() ?? makeInitialState());
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    saveState(state);
  }, [state]);

  // Cierre diario del personaje: al abrir la app y cada vez que cambia el día.
  const heroOn = state.settings.modules.hero;
  useEffect(() => {
    if (!heroOn) return;
    const tick = () => dispatch({ type: 'HERO_CLOSE', today: todayISO() });
    tick();
    const id = setInterval(tick, 60000);
    const onVis = () => document.visibilityState === 'visible' && tick();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [heroOn]);

  useEffect(() => {
    const root = document.documentElement;
    const { dayStart, nightStart } = state.settings.themeSchedule;
    const apply = () => {
      const t = state.settings.theme;
      const h = new Date().getHours();
      const night = dayStart < nightStart ? h < dayStart || h >= nightStart : h >= nightStart && h < dayStart;
      const dark = t === 'dark' || (t === 'schedule' && night) || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', dark);
      setIsDark(dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#141311' : '#f4f3f0');
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    const id = setInterval(apply, 60000);
    return () => {
      mq.removeEventListener('change', apply);
      clearInterval(id);
    };
  }, [state.settings.theme, state.settings.themeSchedule]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.font = state.settings.fontDisplay;
    root.dataset.body = state.settings.fontBody;
  }, [state.settings.fontDisplay, state.settings.fontBody]);

  const value = useMemo<Store>(() => {
    const areas = state.areas.filter((a) => a.enabled).sort((a, b) => a.order - b.order);
    const latestCheckIn = state.checkIns.slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    return {
      state,
      dispatch,
      areas,
      modules: state.settings.modules,
      isDark,
      areaById: (id?: string) => state.areas.find((a) => a.id === id),
      latestCheckIn,
    };
  }, [state, isDark]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore fuera de StoreProvider');
  return ctx;
}

export const nowISO = () => new Date().toISOString();
export { todayISO };
