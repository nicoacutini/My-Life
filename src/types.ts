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

/** Cómo se mide un ejercicio: repeticiones o tiempo (isométricos, práctica, movilidad). */
export type ExerciseKind = 'reps' | 'time';

export interface RoutineExercise {
  id: ID;
  /** Clave del catálogo (imagen, ficha y consejo). Vacía si es un ejercicio propio. */
  ref?: string;
  name: string;
  sets: number;
  /** Objetivo por serie: "10", "8-12", "45-60 s", "10 min". */
  reps: string;
  /** Peso sugerido en kg. */
  weight?: number;
  /** Descanso entre series, en segundos (mínimo del rango). */
  rest?: number;
  /** Máximo del rango de descanso, si lo hay (120-180 s). */
  restMax?: number;
  notes?: string;
  kind?: ExerciseKind;
  /** Se hace de a un lado: las repeticiones son por brazo, pierna o lado. */
  unilateral?: 'brazo' | 'pierna' | 'lado';
  /** Superserie: los ejercicios del día con la misma letra van juntos, y se descansa después de ambos. */
  superset?: string;
  supersetOptional?: boolean;
  /** En evaluación (ej. molestia de hombro): queda en el plan pero no cuenta para el cumplimiento. */
  hold?: string;
  /** Variantes aceptadas para reemplazarlo (claves del catálogo). */
  alternatives?: string[];
  /** Variante elegida la última vez, si difiere. */
  preferredAlt?: string;
}

export interface WarmupPlan {
  minutes: number;
  general: string;
  specific: string[];
  approach: string;
}

export interface RoutineDay {
  id: ID;
  name: string;
  exercises: RoutineExercise[];
  /** Día de la semana fijo (0 = domingo ... 6 = sábado). */
  weekday?: number;
  focus?: 'empuje' | 'traccion' | 'piernas' | 'calistenia' | 'recuperacion' | 'otro';
  /** Entrenamiento o recuperación activa (no cuenta como sesión de fuerza). */
  kind?: 'training' | 'recovery';
  provisional?: boolean;
  warmup?: WarmupPlan;
  note?: string;
}

export interface WorkoutSet {
  reps?: number;
  weight?: number;
  /** Repeticiones en reserva. */
  rir?: number;
  /** Segundos sostenidos (isométricos y ejercicios por tiempo). */
  seconds?: number;
  done: boolean;
  /** Serie de aproximación: no cuenta como serie efectiva. */
  warmup?: boolean;
}

/** Estado de un ejercicio dentro de un entrenamiento realizado. */
export type EntryStatus = 'done' | 'unconfirmed' | 'skipped' | 'replaced';

export interface WorkoutEntry {
  /** Id del ejercicio del plan, o uno nuevo si se agregó o reemplazó ese día. */
  exId: ID;
  ref?: string;
  name: string;
  kind?: ExerciseKind;
  status?: EntryStatus;
  /** Se hizo, pero no se sabe cuántas series: queda pendiente de completar. */
  setsPending?: boolean;
  /** Este ejercicio reemplazó a otro del plan (exId del reemplazado). */
  replaces?: ID;
  note?: string;
}

export interface Workout {
  id: ID;
  date: string;
  dayId: ID;
  dayName: string;
  /** Series registradas, por id de ejercicio. */
  sets: Record<ID, WorkoutSet[]>;
  /** Foto de los ejercicios de ese día (el historial no depende de cambios futuros del plan). */
  entries?: WorkoutEntry[];
  startedAt: string;
  finishedAt?: string;
  /** Cargado desde un archivo: la hora y la duración no se conocen. */
  source?: 'app' | 'import';
  /** Faltan datos (cargas, repeticiones o series) por completar. */
  pendingDetails?: boolean;
  /** Se cerró después (quedó abierto de otro día): la duración real no se conoce. */
  durationUnknown?: boolean;
  warmupDone?: boolean;
  note?: string;
}

export interface StepsDay {
  steps?: number;
  /** Meta cumplida aunque no se sepa el número exacto. */
  goalMet?: boolean;
}

export interface BodyPhoto {
  id: ID;
  date: string;
  pose?: 'frente' | 'perfil' | 'espalda' | 'otra';
  note?: string;
}

export interface TrainingPlan {
  id: string;
  name: string;
  startDate?: string;
  goals: string[];
  rules: string[];
  /** Ejercicios que no van en este bloque (claves del catálogo). */
  excluded?: string[];
  rest?: { compound: [number, number]; isolation: [number, number]; superset: [number, number] };
  importedAt?: string;
}

export interface GymState {
  days: RoutineDay[];
  workouts: Workout[];
  /** Hábito que se marca solo al terminar un entrenamiento. */
  habitId?: ID;
  plan?: TrainingPlan;
  /** Meta diaria de pasos. */
  stepsGoal?: number;
  steps?: Record<string, StepsDay>;
  /** Hábito de pasos que se marca solo al llegar a la meta. */
  stepsHabitId?: ID;
  /** Fotos de evolución: acá los datos; la imagen vive solo en el dispositivo (IndexedDB). */
  photos?: BodyPhoto[];
  /** Última vez que se exportó el plan y el historial (para recordar el respaldo). */
  lastExportAt?: string;
  /** Peso corporal y cintura por fecha (solo lo que la persona anota). */
  body?: Record<string, BodyLog>;
}

export interface BodyLog {
  /** kg */
  weight?: number;
  /** cm */
  waist?: number;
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
  /** Última versión cuyas novedades ya se vieron. */
  seenVersion?: string;
  modules: ModuleFlags;
  focus: { workMin: number; breakMin: number };
  wellbeing: { waterGoal: number; sleepGoal: number };
  finance: { currency: string };
  customQuotes: Quote[];
  themeSchedule: { dayStart: number; nightStart: number };
  reminders: Reminders;
  google: GoogleConnection;
  hero: HeroSettings;
  /** Campanita al terminar el descanso y en récords (Rutina). Por defecto, sí. */
  sound?: boolean;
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
