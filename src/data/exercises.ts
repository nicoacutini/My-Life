// Catálogo de ejercicios para armar la rutina.
// Imágenes: free-exercise-db (dominio público, github.com/yuhonas/free-exercise-db),
// pasadas a blanco y negro cálido para que convivan con el mármol. Dos cuadros: inicio y fin del movimiento.

export const EXERCISE_GROUPS = ['Pecho', 'Espalda', 'Piernas', 'Glúteos', 'Hombros', 'Bíceps', 'Tríceps', 'Core', 'Calistenia', 'Movilidad', 'Cardio'] as const;
export type ExerciseGroup = (typeof EXERCISE_GROUPS)[number];

export interface ExerciseDef {
  key: string;
  name: string;
  group: ExerciseGroup;
  /** Consejo corto de técnica. */
  cue: string;
  /** Otros nombres con los que se lo busca. */
  alias?: string[];
  noImage?: boolean;
  /** Ejercicio sumado para el plan: sin foto de la base libre, solo ilustración propia. */
  own?: boolean;
}

export const EXERCISES: ExerciseDef[] = [
  { key: 'press-banca', name: 'Press de banca', group: 'Pecho', cue: 'Escápulas juntas, bajá la barra al pecho y empujá sin despegar la cola.', alias: ['pecho plano', 'bench press', 'press plano'] },
  { key: 'press-inclinado-barra', name: 'Press inclinado con barra', group: 'Pecho', cue: 'Banco a 30–45°. Bajá a la parte alta del pecho.', alias: ['pecho inclinado'] },
  { key: 'press-mancuernas', name: 'Press con mancuernas', group: 'Pecho', cue: 'Bajá con los codos a 45° y juntá arriba sin chocar.' },
  { key: 'press-inclinado-mancuernas', name: 'Press inclinado con mancuernas', group: 'Pecho', cue: 'Controlá la bajada, dos segundos.' },
  { key: 'press-declinado', name: 'Press declinado', group: 'Pecho', cue: 'Bajá a la parte baja del pecho, con control.' },
  { key: 'aperturas', name: 'Aperturas con mancuernas', group: 'Pecho', cue: 'Codos apenas flexionados, abrí como abrazando un árbol.' },
  { key: 'cruce-poleas', name: 'Cruce de poleas', group: 'Pecho', cue: 'Cerrá adelante y apretá el pecho un segundo.' },
  { key: 'pec-deck', name: 'Pec deck (mariposa)', group: 'Pecho', cue: 'Espalda pegada al respaldo, cerrá sin impulso.', alias: ['peck deck', 'contractor', 'mariposa'] },
  { key: 'press-pecho-maquina', name: 'Press de pecho en máquina', group: 'Pecho', cue: 'Agarre a la altura del pecho, empujá parejo.' },
  { key: 'flexiones', name: 'Flexiones de brazos', group: 'Pecho', cue: 'Cuerpo en bloque, del talón a la cabeza.' },
  { key: 'dominadas', name: 'Dominadas', group: 'Espalda', cue: 'Arrancá colgado, llevá el pecho a la barra.', alias: ['pull ups', 'barra fija'] },
  { key: 'dominadas-supinas', name: 'Dominadas supinas', group: 'Espalda', cue: 'Palmas hacia vos, mentón sobre la barra.' },
  { key: 'jalon-pecho', name: 'Jalón al pecho', group: 'Espalda', cue: 'Pecho arriba, bajá la barra a la clavícula.', alias: ['polea al pecho', 'lat pulldown', 'jalón'] },
  { key: 'jalon-cerrado', name: 'Jalón agarre cerrado', group: 'Espalda', cue: 'Codos pegados, llevá el agarre al pecho.' },
  { key: 'remo-polea', name: 'Remo sentado en polea', group: 'Espalda', cue: 'Espalda recta, llevá el agarre al ombligo.', alias: ['remo bajo', 'remo en polea'] },
  { key: 'remo-barra', name: 'Remo con barra', group: 'Espalda', cue: 'Torso inclinado, tirá la barra hacia la cadera.' },
  { key: 'remo-mancuerna', name: 'Remo con mancuerna', group: 'Espalda', cue: 'Apoyo firme en el banco, codo hacia atrás.', alias: ['serrucho'] },
  { key: 'pullover-polea', name: 'Pullover en polea', group: 'Espalda', cue: 'Brazos casi rectos, bajá en arco hasta los muslos.' },
  { key: 'peso-muerto', name: 'Peso muerto', group: 'Espalda', cue: 'Barra pegada a las piernas, empujá el piso.' },
  { key: 'hiperextensiones', name: 'Hiperextensiones', group: 'Espalda', cue: 'Subí hasta la línea recta, sin pasarte.' },
  { key: 'sentadilla', name: 'Sentadilla con barra', group: 'Piernas', cue: 'Pecho arriba, rodillas en línea con los pies.', alias: ['squat', 'sentadillas', 'sentadilla libre'] },
  { key: 'sentadilla-frontal', name: 'Sentadilla frontal', group: 'Piernas', cue: 'Codos altos, torso lo más vertical posible.' },
  { key: 'sentadilla-goblet', name: 'Sentadilla goblet', group: 'Piernas', cue: 'Mancuerna al pecho, bajá entre las rodillas.' },
  { key: 'sentadilla-hack', name: 'Sentadilla hack', group: 'Piernas', cue: 'Espalda apoyada, bajá hasta 90° o más.' },
  { key: 'sentadilla-smith', name: 'Sentadilla en Smith', group: 'Piernas', cue: 'Pies un poco adelante, bajá controlado.' },
  { key: 'prensa', name: 'Prensa de piernas', group: 'Piernas', cue: 'No bloquees las rodillas arriba.', alias: ['prensa 45', 'leg press'] },
  { key: 'sillon-cuadriceps', name: 'Sillón de cuádriceps', group: 'Piernas', cue: 'Extendé y sostené un segundo arriba.', alias: ['extensiones de cuádriceps', 'extensión de piernas', 'sillón'] },
  { key: 'camilla-isquios', name: 'Camilla de isquiotibiales', group: 'Piernas', cue: 'Cadera pegada a la camilla, subí sin tirones.', alias: ['femorales', 'curl femoral acostado', 'isquiotibiales'] },
  { key: 'curl-femoral-sentado', name: 'Curl femoral sentado', group: 'Piernas', cue: 'Bajá el rodillo hasta atrás, volvé lento.', alias: ['femoral sentado'] },
  { key: 'peso-muerto-rumano', name: 'Peso muerto rumano', group: 'Piernas', cue: 'Cadera atrás, rodillas apenas flexionadas.', alias: ['rumano', 'rdl'] },
  { key: 'estocadas', name: 'Estocadas', group: 'Piernas', cue: 'Paso largo, la rodilla de atrás casi toca el piso.', alias: ['zancadas', 'lunges'] },
  { key: 'bulgaras', name: 'Sentadilla búlgara', group: 'Piernas', cue: 'Pie de atrás elevado, bajá vertical.', alias: ['búlgaras', 'split squat'] },
  { key: 'subidas-cajon', name: 'Subidas al cajón', group: 'Piernas', cue: 'Empujá con la pierna de arriba, no con la de abajo.' },
  { key: 'gemelos-pie', name: 'Gemelos de pie', group: 'Piernas', cue: 'Subí en punta de pie y bajá estirando.', alias: ['pantorrillas', 'gemelos'] },
  { key: 'gemelos-sentado', name: 'Gemelos sentado', group: 'Piernas', cue: 'Recorrido completo, pausa arriba.' },
  { key: 'abductores', name: 'Abductores en máquina', group: 'Glúteos', cue: 'Abrí controlado, sin rebote.', alias: ['abducción', 'abductor'] },
  { key: 'aductores', name: 'Aductores en máquina', group: 'Piernas', cue: 'Cerrá apretando, volvé lento.', alias: ['aducción', 'aductor'] },
  { key: 'hip-thrust', name: 'Hip thrust', group: 'Glúteos', cue: 'Mentón al pecho, empujá con los talones y apretá arriba.', alias: ['empuje de cadera', 'hip trust'] },
  { key: 'puente-gluteos', name: 'Puente de glúteos', group: 'Glúteos', cue: 'Subí la cadera hasta alinear rodillas y hombros.' },
  { key: 'patada-gluteo', name: 'Patada de glúteo', group: 'Glúteos', cue: 'Pierna atrás y arriba, sin arquear la espalda.' },
  { key: 'peso-muerto-sumo', name: 'Peso muerto sumo', group: 'Glúteos', cue: 'Pies anchos, rodillas afuera, pecho arriba.' },
  { key: 'buenos-dias', name: 'Buenos días', group: 'Piernas', cue: 'Bisagra de cadera con la espalda neutra.' },
  { key: 'press-militar', name: 'Press militar', group: 'Hombros', cue: 'Glúteos firmes, empujá la barra por encima de la cabeza.', alias: ['press de hombros con barra', 'overhead press'] },
  { key: 'press-hombros-mancuernas', name: 'Press de hombros con mancuernas', group: 'Hombros', cue: 'Bajá hasta la oreja y empujá sin chocar.' },
  { key: 'press-arnold', name: 'Press Arnold', group: 'Hombros', cue: 'Girá las palmas mientras subís.' },
  { key: 'press-hombros-maquina', name: 'Press de hombros en máquina', group: 'Hombros', cue: 'Espalda apoyada, empujá parejo.' },
  { key: 'elevaciones-laterales', name: 'Elevaciones laterales', group: 'Hombros', cue: 'Subí hasta la altura del hombro, codos guían.', alias: ['vuelos laterales', 'laterales'] },
  { key: 'elevaciones-frontales', name: 'Elevaciones frontales', group: 'Hombros', cue: 'Brazo casi recto, hasta la altura de los ojos.', alias: ['vuelos frontales', 'frontales'] },
  { key: 'pajaros', name: 'Pájaros', group: 'Hombros', cue: 'Torso inclinado, abrí los brazos hacia atrás.', alias: ['vuelos posteriores', 'deltoides posterior', 'reverse fly'] },
  { key: 'face-pull', name: 'Face pull', group: 'Hombros', cue: 'Llevá la soga a la cara, codos altos.' },
  { key: 'remo-al-menton', name: 'Remo al mentón', group: 'Hombros', cue: 'Codos por encima de las manos, sin subir de más.' },
  { key: 'encogimientos', name: 'Encogimientos de hombros', group: 'Hombros', cue: 'Subí los hombros a las orejas, sin girarlos.' },
  { key: 'curl-barra', name: 'Curl con barra', group: 'Bíceps', cue: 'Codos quietos al costado del cuerpo.' },
  { key: 'curl-mancuernas', name: 'Curl con mancuernas', group: 'Bíceps', cue: 'Girá la palma hacia arriba mientras subís.' },
  { key: 'curl-martillo', name: 'Curl martillo', group: 'Bíceps', cue: 'Palmas enfrentadas todo el recorrido.' },
  { key: 'curl-predicador', name: 'Curl predicador', group: 'Bíceps', cue: 'Bajá hasta casi estirar, sin rebotar.' },
  { key: 'curl-concentrado', name: 'Curl concentrado', group: 'Bíceps', cue: 'Codo apoyado en el muslo, subí lento.' },
  { key: 'curl-soga', name: 'Curl martillo en polea', group: 'Bíceps', cue: 'Codos fijos, apretá arriba.' },
  { key: 'triceps-polea', name: 'Tríceps en polea', group: 'Tríceps', cue: 'Codos pegados, extendé hasta abajo.', alias: ['extensión de tríceps en polea', 'pushdown', 'tríceps con barra'] },
  { key: 'triceps-soga-nuca', name: 'Extensión de tríceps con soga', group: 'Tríceps', cue: 'Codos apuntando al frente, extendé por encima.' },
  { key: 'press-frances', name: 'Press francés', group: 'Tríceps', cue: 'Bajá la barra a la frente, codos quietos.', alias: ['rompecráneos', 'skullcrusher'] },
  { key: 'fondos', name: 'Fondos en paralelas', group: 'Tríceps', cue: 'Torso vertical, bajá hasta 90°.' },
  { key: 'press-cerrado', name: 'Press de banca agarre cerrado', group: 'Tríceps', cue: 'Manos al ancho de hombros, codos pegados.' },
  { key: 'plancha', name: 'Plancha', group: 'Core', cue: 'Abdomen firme, cadera alineada.' },
  { key: 'plancha-lateral', name: 'Plancha lateral', group: 'Core', cue: 'Cuerpo en línea, cadera arriba.' },
  { key: 'crunch', name: 'Abdominales (crunch)', group: 'Core', cue: 'Despegá los hombros, sin tirar del cuello.', alias: ['abdominales', 'crunches'] },
  { key: 'crunch-polea', name: 'Crunch en polea', group: 'Core', cue: 'Enrollá la columna, no tires con los brazos.' },
  { key: 'elevacion-piernas', name: 'Elevación de piernas colgado', group: 'Core', cue: 'Subí sin balancearte.', alias: ['elevaciones de piernas', 'abs colgado'] },
  { key: 'rueda', name: 'Rueda abdominal', group: 'Core', cue: 'Avanzá hasta donde mantengas la espalda neutra.' },
  { key: 'giros-rusos', name: 'Giros rusos', group: 'Core', cue: 'Girá desde el torso, pies apoyados o en el aire.' },
  { key: 'escaladores', name: 'Escaladores', group: 'Core', cue: 'Rodillas al pecho, ritmo constante.', alias: ['mountain climbers'] },
  { key: 'superman', name: 'Superman', group: 'Core', cue: 'Elevá brazos y piernas a la vez, sostené.' },
  { key: 'cinta', name: 'Cinta (correr)', group: 'Cardio', cue: 'Ritmo cómodo, respiración nasal si podés.', alias: ['correr', 'trote', 'running'] },
  { key: 'caminata-cinta', name: 'Caminata en cinta', group: 'Cardio', cue: 'Con inclinación suma mucho.' },
  { key: 'bici-fija', name: 'Bicicleta fija', group: 'Cardio', cue: 'Asiento a la altura de la cadera.', alias: ['bicicleta', 'spinning'] },
  { key: 'remo-maquina', name: 'Remo (máquina)', group: 'Cardio', cue: 'Piernas, espalda, brazos. Y volvé al revés.' },
  { key: 'eliptico', name: 'Elíptico', group: 'Cardio', cue: 'Postura erguida, empujá con las piernas.' },
  { key: 'soga', name: 'Saltar la soga', group: 'Cardio', cue: 'Saltos cortos, muñecas hacen el trabajo.' },
  { key: 'burpees', name: 'Burpees', group: 'Cardio', cue: 'Abajo, plancha, arriba y salto.', noImage: true },
  { key: 'kettlebell-swing', name: 'Swing con kettlebell', group: 'Cardio', cue: 'La cadera impulsa, los brazos acompañan.' },
  // Del plan de entrenamiento (ilustraciones propias).
  { key: 'cruce-poleas-ascendente', name: 'Cruce ascendente de poleas', group: 'Pecho', cue: 'De abajo hacia arriba, hasta la clavícula. Apretá el pecho arriba.', own: true },
  { key: 'triceps-polea-cuerda', name: 'Extensión de tríceps en polea alta con cuerda', group: 'Tríceps', cue: 'Codos pegados al cuerpo; abrí la cuerda al final.', own: true },
  { key: 'crunch-maquina', name: 'Crunch abdominal sentado en máquina', group: 'Core', cue: 'Enrollá la columna con el abdomen, no tires con los brazos.', own: true },
  { key: 'remo-maquina-pecho-apoyado', name: 'Remo en máquina con pecho apoyado', group: 'Espalda', cue: 'Pecho firme en el apoyo, llevá los codos atrás.', own: true },
  { key: 'pullover-mancuerna', name: 'Pullover con mancuerna', group: 'Espalda', cue: 'Brazos casi rectos, arco amplio por encima de la cabeza.', own: true },
  { key: 'pajaros-banco-inclinado', name: 'Vuelos posteriores con mancuernas en banco inclinado', group: 'Hombros', cue: 'Pecho apoyado, abrí los brazos hacia atrás sin subir los hombros.', own: true },
  { key: 'face-pull-suelo', name: 'Face pull sentado en el suelo con cuerda', group: 'Hombros', cue: 'Sentado en el piso, tirá la cuerda hacia los ojos con los codos altos.', own: true },
  { key: 'curl-martillo-cruzado', name: 'Curl martillo cruzado con mancuernas', group: 'Bíceps', cue: 'Palma hacia adentro, llevá la mancuerna hacia el hombro opuesto.', own: true },
  { key: 'woodchopper-polea', name: 'Rotaciones diagonales en polea (woodchopper)', group: 'Core', cue: 'Girá desde el torso en diagonal; los brazos solo acompañan.', own: true },
  { key: 'toques-talones', name: 'Toques de talones', group: 'Core', cue: 'Hombros despegados, tocá un talón y el otro con el costado.', own: true },
  { key: 'gemelos-smith-escalon', name: 'Elevación de talones en Smith sobre escalón', group: 'Piernas', cue: 'Bajá el talón por debajo del escalón y subí en punta de pie.', own: true },
  { key: 'lateral-polea-unilateral', name: 'Elevación lateral unilateral de pie en polea', group: 'Hombros', cue: 'Polea baja del lado contrario; subí hasta el hombro.', own: true },
  { key: 'dominadas-neutras', name: 'Dominadas con agarre neutro', group: 'Espalda', cue: 'Palmas enfrentadas; pecho hacia las manijas.', own: true },
  { key: 'curl-inclinado-mancuernas', name: 'Curl de bíceps con mancuernas en banco inclinado', group: 'Bíceps', cue: 'Brazos colgando detrás del torso; subí sin adelantar los codos.', own: true },
  { key: 'vertical-practica', name: 'Práctica técnica de vertical (handstand)', group: 'Calistenia', cue: 'Práctica técnica, sin llegar al dolor.', own: true },
  { key: 'l-sit', name: 'L-sit', group: 'Calistenia', cue: 'Hombros abajo, piernas estiradas al frente.', own: true },
  { key: 'pistol-asistida', name: 'Sentadilla pistol asistida', group: 'Calistenia', cue: 'Una pierna al frente; ayudate con un apoyo.', own: true },
  { key: 'hollow-hold', name: 'Hollow body hold', group: 'Calistenia', cue: 'Zona lumbar pegada al piso, cuerpo en forma de banana.', own: true },
  { key: 'movilidad', name: 'Movilidad y flexibilidad', group: 'Movilidad', cue: 'Movimientos amplios y controlados, sin dolor.', own: true },
  { key: 'caminata', name: 'Caminata', group: 'Cardio', cue: 'Ritmo cómodo; suma a los pasos del día.', own: true },
  { key: 'recuperacion', name: 'Recuperación muscular', group: 'Movilidad', cue: 'Descanso activo, sin esfuerzo.', own: true },
];

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

export function exerciseByKey(key?: string): ExerciseDef | undefined {
  return key ? EXERCISES.find((e) => e.key === key) : undefined;
}

/** Busca por nombre o alias, sin importar tildes ni mayúsculas. */
export function searchExercises(q: string): ExerciseDef[] {
  const n = norm(q);
  if (!n) return EXERCISES;
  const words = n.split(' ');
  return EXERCISES.filter((e) => {
    const hay = norm([e.name, e.group, ...(e.alias ?? [])].join(' '));
    return words.every((w) => hay.includes(w));
  });
}

/** El ejercicio del catálogo que mejor coincide con un nombre escrito a mano. */
export function matchExercise(name: string): ExerciseDef | undefined {
  const n = norm(name);
  if (!n) return undefined;
  return (
    EXERCISES.find((e) => norm(e.name) === n || (e.alias ?? []).some((a) => norm(a) === n)) ??
    searchExercises(name)[0]
  );
}
