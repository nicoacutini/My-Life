// Modelo de datos de Life OS.
// Todo es personalizable: las áreas no están hardcodeadas, se definen por persona.

export type ID = string;

/** Un área fundamental de la vida (Salud, Finanzas, Relaciones, etc.). */
export interface Area {
  id: ID;
  name: string;
  icon: string; // emoji
  color: string; // hex
  description?: string;
  order: number;
  enabled: boolean;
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

export type Theme = 'system' | 'light' | 'dark';

export interface Settings {
  name: string;
  templateId?: string;
  theme: Theme;
  weekStartsOn: 0 | 1;
  onboarded: boolean;
}

export interface AppState {
  version: 1;
  settings: Settings;
  areas: Area[];
  goals: Goal[];
  habits: Habit[];
  tasks: Task[];
  checkIns: CheckIn[];
  journal: JournalEntry[];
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
    color: string;
    description: string;
    habits?: Array<{ title: string; frequency: HabitFrequency }>;
    goals?: string[];
  }>;
}
