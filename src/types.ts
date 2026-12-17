// Modelo de datos de My Life.
// Todo es personalizable: las áreas y los módulos no están hardcodeados, se definen por persona.

export type ID = string;

/** Un área fundamental de la vida (Salud, Finanzas, Relaciones, etc.). */
export interface Area {
  id: ID;
  name: string;
  icon: string; // emoji (respaldo si no hay imagen)
  /** Medallón de mármol: ruta de la imagen (ej. /art/areas/salud.jpg). */
  image?: string;
  color: string; // hex
  description?: string;
  order: number;
  enabled: boolean;
  /** Tema para frases y sugerencias (salud, finanzas, carrera...). Se infiere del nombre si falta. */
  tag?: string;
}

export type HabitFrequency =
  | { type: 'daily' }
  | { type: 'weekdays'; days: number[] } // 0 = domingo ... 6 = sábado
  | { type: 'perWeek'; times: number };

export interface Habit {
  id: ID;
  areaId: ID;
  title: string;
  frequency: HabitFrequency;
  /** Fechas ISO (YYYY-MM-DD) en las que se cumplió el hábito. */
  log: Record<string, true>;
  archived?: boolean;
  createdAt: string;
}

export interface Milestone {
  id: ID;
  title: string;
  done: boolean;
}

export type GoalStatus = 'active' | 'done' | 'paused';

export interface Goal {
  id: ID;
  areaId: ID;
  title: string;
  why?: string;
  targetDate?: string;
  status: GoalStatus;
  milestones: Milestone[];
  createdAt: string;
}

export type Priority = 'low' | 'med' | 'high';

export interface Task {
  id: ID;
  title: string;
  areaId?: ID;
  goalId?: ID;
  dueDate?: string;
  priority: Priority;
  done: boolean;
  createdAt: string;
}

/** Puntuación 1-10 de cada área en una fecha (rueda de la vida). */
export interface CheckIn {
  id: ID;
  date: string;
  scores: Record<ID, number>;
  note?: string;
}

export type JournalKind = 'note' | 'review';

export interface JournalEntry {
  id: ID;
  date: string;
  kind: JournalKind;
  areaId?: ID;
  mood?: 1 | 2 | 3 | 4 | 5;
  text: string;
  createdAt: string;
}

/* ---------- Agenda ---------- */

export type EventRepeat = 'none' | 'daily' | 'weekdays' | 'weekly';

export interface CalendarEvent {
  id: ID;
  title: string;
  date: string; // YYYY-MM-DD (primera ocurrencia si se repite)
  allDay: boolean;
  start?: string; // HH:MM
  end?: string; // HH:MM
  areaId?: ID;
  location?: string;
  notes?: string;
  repeat: EventRepeat;
  repeatUntil?: string;
  /** Origen: local (creado en la app) o un proveedor externo (Google Calendar en el futuro). */
  source: 'local' | 'google';
  externalId?: string;
  createdAt: string;
}

/* ---------- Finanzas ---------- */

export type TransactionType = 'expense' | 'income';

export interface FinanceCategory {
  id: ID;
  name: string;
  icon: string;
  type: TransactionType;
  /** Presupuesto mensual (solo gastos). */
  budget?: number;
}

export interface Transaction {
  id: ID;
  date: string;
  amount: number;
  type: TransactionType;
  categoryId: ID;
  note?: string;
  createdAt: string;
}

/* ---------- Bienestar ---------- */

export interface WellbeingDay {
  water?: number; // vasos
  sleep?: number; // horas
  energy?: 1 | 2 | 3 | 4 | 5;
}

/* ---------- Enfoque ---------- */

export interface FocusSession {
  id: ID;
  date: string;
  minutes: number;
  label?: string;
  taskId?: ID;
  areaId?: ID;
  completedAt: string;
}

/* ---------- Rutina ---------- */

export interface RoutineExercise {
  id: ID;
  /** Clave del catálogo (imagen y consejo). Vacía si es un ejercicio propio. */
  ref?: string;
  name: string;
  sets: number;
  /** Repeticiones objetivo: "10", "8-12", "30 s". */
  reps: string;
  /** Peso sugerido en kg. */
  weight?: number;
  /** Descanso entre series, en segundos. */
  rest?: number;
  notes?: string;
}

export interface RoutineDay {
  id: ID;
  name: string;
  exercises: RoutineExercise[];
}

export interface WorkoutSet {
  reps?: number;
  weight?: number;
  done: boolean;
}

export interface Workout {
  id: ID;
  date: string;
  dayId: ID;
  dayName: string;
  /** Series registradas, por id de ejercicio de la rutina. */
  sets: Record<ID, WorkoutSet[]>;
  startedAt: string;
  finishedAt?: string;
}

export interface GymState {
  days: RoutineDay[];
  workouts: Workout[];
  /** Hábito que se marca solo al terminar un entrenamiento. */
  habitId?: ID;
}

/* ---------- Frases ---------- */

export interface Quote {
  id: ID;
  text: string;
  author?: string;
  topics: string[];
}

/* ---------- Configuración ---------- */

export type Theme = 'system' | 'light' | 'dark' | 'schedule';

export type FontDisplay = 'cormorant' | 'playfair' | 'cinzel' | 'marcellus' | 'bodoni' | 'fraunces';
export type FontBody = 'figtree' | 'jost';

export interface Reminders {
  morning: boolean;
  morningTime: string; // HH:MM
  events: boolean;
  eventsMinutes: number;
  weeklyReview: boolean;
  /** Aviso de la tarde si queda algo obligatorio sin cumplir. */
  evening: boolean;
  eveningTime: string; // HH:MM
}

export interface GoogleConnection {
  clientId: string;
  connected: boolean;
  email?: string;
  lastSync?: string;
}

export interface ModuleFlags {
  calendar: boolean;
  quotes: boolean;
  wellbeing: boolean;
  finance: boolean;
  focus: boolean;
  hero: boolean;
  /** Rutina de gimnasio: días, ejercicios y registro de cada entrenamiento. */
  gym: boolean;
}

/* ---------- Personaje ---------- */

/** Un premio canjeable con oro. Los sugeridos por la app vienen del catálogo. */
export interface Reward {
  id: ID;
  title: string;
  cost: number; // oro
  source: 'user' | 'app' | 'surprise' | 'pick';
  tag?: string;
}

export type HeroFigure = 'him' | 'her';

export interface HeroSettings {
  /** La figura de la estatua: él o ella. */
  figure: HeroFigure;
  nickname: string;
  /** Áreas obligatorias: si un día no cumplís ninguna misión de esa área, tu estatua se agrieta. */
  mandatoryAreaIds: ID[];
  rewards: Reward[];
  /** Cosas que te gustan (etiquetas del catálogo) para que las sugerencias apunten bien. */
  likes: string[];
  suggestions: boolean;
}

export type HeroStatus = 'alive' | 'dead';

export interface HeroEvent {
  date: string;
  done: number;
  total: number;
  hpDelta: number;
  xpDelta: number;
  goldDelta: number;
  failedAreaIds: ID[];
  note?: string;
}

export interface HeroState {
  createdAt: string; // YYYY-MM-DD
  lastClosed: string; // último día ya cerrado (YYYY-MM-DD)
  hp: number; // 0-100
  xp: number;
  gold: number;
  streak: number;
  status: HeroStatus;
  deaths: number;
  /** Misión especial para revivir: días seguidos cumpliendo todo. */
  revival?: { progress: number; required: number };
  pendingSurprise?: Reward;
  pendingPicks: number;
  claimed: Array<{ date: string; title: string; cost: number }>;
  /** Accesorios comprados y puestos. */
  inventory?: string[];
  equipped?: string[];
  log: HeroEvent[];
}

export type Address = 'm' | 'f';

export interface Proposal {
  id: ID;
  kind: 'idea' | 'mejora' | 'premio' | 'area' | 'problema';
  text: string;
  date: string;
}

export interface Settings {
  name: string;
  /** Cómo te nombramos: él o ella. Para los textos con género. */
  address: Address;
  templateId?: string;
  theme: Theme;
  fontDisplay: FontDisplay;
  fontBody: FontBody;
  weekStartsOn: 0 | 1;
  onboarded: boolean;
  /** Recorrido guiado de la primera vez ya visto. */
  tourDone: boolean;
  modules: ModuleFlags;
  focus: { workMin: number; breakMin: number };
  wellbeing: { waterGoal: number; sleepGoal: number };
  finance: { currency: string };
  customQuotes: Quote[];
  themeSchedule: { dayStart: number; nightStart: number };
  reminders: Reminders;
  google: GoogleConnection;
  hero: HeroSettings;
  /** Ayudanos a ayudarte: propuestas y lo que te interesa de lo que viene. */
  community: { proposals: Proposal[]; interests: string[] };
}

export interface AppState {
  version: 2;
  settings: Settings;
  areas: Area[];
  goals: Goal[];
  habits: Habit[];
  tasks: Task[];
  checkIns: CheckIn[];
  journal: JournalEntry[];
  events: CalendarEvent[];
  transactions: Transaction[];
  financeCategories: FinanceCategory[];
  wellbeing: Record<string, WellbeingDay>;
  focusSessions: FocusSession[];
  hero?: HeroState;
  gym: GymState;
}

/** Plantilla de configuración inicial. Sirve de punto de partida, luego se edita libremente. */
export interface Template {
  id: string;
  name: string;
  tagline: string;
  areas: Array<{
    key: string;
    name: string;
    icon: string;
    image?: string;
    color: string;
    description: string;
    /** Aparece en la lista pero empieza desactivada: la persona la suma si quiere. */
    optional?: boolean;
    habits?: Array<{ title: string; frequency: HabitFrequency }>;
    goals?: string[];
  }>;
}
