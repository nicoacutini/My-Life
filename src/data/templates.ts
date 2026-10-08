import type { Template } from '../types';

// Catálogo base de áreas. Las plantillas combinan estas piezas; el usuario después
// puede agregar, renombrar, recolorear, desactivar o reordenar lo que quiera.
export type AreaDef = Template['areas'][number];

const A: Record<string, AreaDef> = {
  saludFisica: {
    key: 'salud',
    name: 'Salud física',
    icon: '💪',
    color: '#10b981',
    description: 'Cuerpo, energía, sueño, alimentación y movimiento.',
    habits: [
      { title: 'Mover el cuerpo 30 min', frequency: { type: 'perWeek', times: 4 } },
      { title: 'Dormir 7+ horas', frequency: { type: 'daily' } },
      { title: 'Tomar 2L de agua', frequency: { type: 'daily' } },
    ],
    goals: ['Llegar a mi peso / forma física objetivo'],
  },
  saludMental: {
    key: 'mente',
    name: 'Mente y emociones',
    icon: '🧠',
    color: '#8b5cf6',
    description: 'Calma, foco, manejo del estrés y autoconocimiento.',
    habits: [
      { title: 'Meditar o respirar 10 min', frequency: { type: 'daily' } },
      { title: 'Escribir en el diario', frequency: { type: 'perWeek', times: 3 } },
    ],
  },
  finanzas: {
    key: 'finanzas',
    name: 'Finanzas',
    icon: '💰',
    color: '#f59e0b',
    description: 'Ingresos, gastos, ahorro, deudas e inversiones.',
    habits: [
      { title: 'Registrar gastos del día', frequency: { type: 'daily' } },
      { title: 'Revisar presupuesto', frequency: { type: 'weekdays', days: [0] } },
    ],
    goals: ['Armar un fondo de emergencia de 3 meses'],
  },
  carrera: {
    key: 'carrera',
    name: 'Trabajo y carrera',
    icon: '💼',
    color: '#3b82f6',
    description: 'Profesión, negocio, habilidades y crecimiento laboral.',
    habits: [{ title: 'Definir las 3 tareas clave del día', frequency: { type: 'weekdays', days: [1, 2, 3, 4, 5] } }],
    goals: ['Definir mi próximo paso profesional'],
  },
  relaciones: {
    key: 'relaciones',
    name: 'Relaciones',
    icon: '❤️',
    color: '#ec4899',
    description: 'Pareja, familia, amistades y comunidad.',
    habits: [
      { title: 'Llamar o ver a alguien querido', frequency: { type: 'perWeek', times: 3 } },
      { title: 'Tiempo de calidad sin pantallas', frequency: { type: 'perWeek', times: 2 } },
    ],
  },
  crecimiento: {
    key: 'crecimiento',
    name: 'Crecimiento personal',
    icon: '📚',
    color: '#06b6d4',
    description: 'Aprendizaje, lectura, cursos y nuevas habilidades.',
    habits: [{ title: 'Leer 20 minutos', frequency: { type: 'daily' } }],
    goals: ['Terminar un curso o libro este trimestre'],
  },
  ocio: {
    key: 'ocio',
    name: 'Ocio y diversión',
    icon: '🎨',
    color: '#f97316',
    description: 'Hobbies, juego, creatividad y descanso real.',
    habits: [{ title: 'Hacer algo solo por placer', frequency: { type: 'perWeek', times: 2 } }],
  },
  hogar: {
    key: 'hogar',
    name: 'Hogar y entorno',
    icon: '🏡',
    color: '#84cc16',
    description: 'Casa, orden, espacios y ambiente en el que vivís.',
    habits: [{ title: 'Ordenar 10 minutos', frequency: { type: 'daily' } }],
  },
  proposito: {
    key: 'proposito',
    name: 'Propósito y espiritualidad',
    icon: '✨',
    color: '#a855f7',
    description: 'Sentido, valores, fe o práctica contemplativa.',
    habits: [{ title: 'Momento de gratitud', frequency: { type: 'daily' } }],
  },
  estudio: {
    key: 'estudio',
    name: 'Estudios',
    icon: '🎓',
    color: '#3b82f6',
    description: 'Cursada, exámenes, trabajos prácticos y estudio.',
    habits: [{ title: 'Bloque de estudio enfocado (50 min)', frequency: { type: 'weekdays', days: [1, 2, 3, 4, 5] } }],
    goals: ['Aprobar todas las materias del cuatrimestre'],
  },
  negocio: {
    key: 'negocio',
    name: 'Negocio',
    icon: '🚀',
    color: '#6366f1',
    description: 'Ventas, producto, clientes y crecimiento del proyecto.',
    habits: [
      { title: 'Hablar con un cliente o prospecto', frequency: { type: 'weekdays', days: [1, 2, 3, 4, 5] } },
      { title: 'Revisar métricas clave', frequency: { type: 'weekdays', days: [1] } },
    ],
    goals: ['Alcanzar la meta de ingresos mensual'],
  },
  familia: {
    key: 'familia',
    name: 'Familia',
    icon: '👨‍👩‍👧',
    color: '#ec4899',
    description: 'Hijos, pareja y vida familiar.',
    habits: [{ title: 'Tiempo 1 a 1 con cada hijo/a', frequency: { type: 'perWeek', times: 3 } }],
  },
};

/** Todas las áreas disponibles para armar el juego, en orden sugerido. */
export const AREA_CATALOG: AreaDef[] = [A.saludFisica, A.saludMental, A.finanzas, A.relaciones, A.crecimiento, A.ocio, A.hogar, A.proposito, A.carrera, A.estudio, A.negocio, A.familia];

export const TEMPLATES: Template[] = [
  {
    id: 'equilibrio',
    name: 'Equilibrio total',
    tagline: 'Las 8 áreas clásicas de la rueda de la vida, con Trabajo como opcional. Ideal para empezar.',
    areas: [A.saludFisica, A.saludMental, A.finanzas, A.relaciones, A.crecimiento, A.ocio, A.hogar, A.proposito, { ...A.carrera, optional: true }],
  },
  {
    id: 'emprendedor',
    name: 'Emprendedor/a',
    tagline: 'Foco en el negocio sin descuidar cuerpo, dinero y vínculos.',
    areas: [A.negocio, A.finanzas, A.saludFisica, A.saludMental, A.relaciones, A.crecimiento, A.ocio],
  },
  {
    id: 'estudiante',
    name: 'Estudiante',
    tagline: 'Estudio, energía, plata y vida social en equilibrio.',
    areas: [A.estudio, A.saludFisica, A.saludMental, A.finanzas, A.relaciones, A.ocio, A.crecimiento],
  },
  {
    id: 'familia',
    name: 'Vida en familia',
    tagline: 'Para quienes organizan la vida alrededor de su familia.',
    areas: [A.familia, A.relaciones, A.saludFisica, A.finanzas, A.hogar, A.saludMental, A.ocio, { ...A.carrera, optional: true }],
  },
  {
    id: 'minimalista',
    name: 'Minimalista',
    tagline: 'Solo 4 áreas: cuerpo, mente, dinero y gente.',
    areas: [A.saludFisica, A.saludMental, A.finanzas, A.relaciones],
  },
  {
    id: 'vacio',
    name: 'Desde cero',
    tagline: 'Sin áreas predefinidas. Armá las tuyas.',
    areas: [],
  },
];

export const AREA_COLORS = [
  '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7',
  '#ec4899', '#f43f5e', '#f97316', '#f59e0b', '#84cc16', '#64748b',
];

export const AREA_ICONS = ['💪', '🧠', '💰', '💼', '❤️', '📚', '🎨', '🏡', '✨', '🎓', '🚀', '👨‍👩‍👧', '🧘', '🍎', '✈️', '🐶', '🎵', '⚽', '🛠️', '🌱'];
