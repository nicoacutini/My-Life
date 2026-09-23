import type { Quote } from '../types';

/**
 * Temas de frases. Coinciden con las claves de las áreas de plantilla
 * (ver templates.ts) y se infieren por nombre para áreas creadas a mano.
 */
export const QUOTE_TOPICS: Record<string, string> = {
  salud: 'Salud',
  mente: 'Mente',
  finanzas: 'Finanzas',
  carrera: 'Trabajo',
  relaciones: 'Relaciones',
  crecimiento: 'Crecimiento',
  ocio: 'Ocio',
  hogar: 'Hogar',
  proposito: 'Propósito',
  estudio: 'Estudio',
  negocio: 'Negocio',
  familia: 'Familia',
  general: 'General',
};

const q = (id: string, text: string, author: string | undefined, ...topics: string[]): Quote => ({ id, text, author, topics });

export const QUOTES: Quote[] = [
  // Salud
  q('s1', 'Cuidá tu cuerpo. Es el único lugar que tenés para vivir.', 'Jim Rohn', 'salud'),
  q('s2', 'Caminar es la mejor medicina.', 'Hipócrates', 'salud'),
  q('s3', 'Mente sana en cuerpo sano.', 'Juvenal', 'salud', 'mente'),
  q('s4', 'No cuentes los días; hacé que los días cuenten.', 'Muhammad Ali', 'salud', 'general'),
  q('s5', 'El descanso también es parte del entrenamiento.', undefined, 'salud'),
  q('s6', 'Dormir bien es la base de todo lo demás.', undefined, 'salud'),
  // Mente
  q('m1', 'No es lo que te pasa, sino cómo reaccionás, lo que importa.', 'Epicteto', 'mente'),
  q('m2', 'Tenés poder sobre tu mente, no sobre los acontecimientos externos. Al entenderlo, encontrarás fuerza.', 'Marco Aurelio', 'mente'),
  q('m3', 'Entre el estímulo y la respuesta hay un espacio. En ese espacio está nuestro poder de elegir.', 'Viktor Frankl', 'mente'),
  q('m4', 'Lo que negás te somete; lo que aceptás te transforma.', 'Carl Jung', 'mente'),
  q('m5', 'La felicidad de tu vida depende de la calidad de tus pensamientos.', 'Marco Aurelio', 'mente', 'proposito'),
  q('m6', 'Respirá. Estás exactamente donde tenés que estar.', undefined, 'mente'),
  q('m7', 'La calma es un superpoder.', undefined, 'mente'),
  // Finanzas
  q('f1', 'No ahorres lo que queda después de gastar; gastá lo que queda después de ahorrar.', 'Warren Buffett', 'finanzas'),
  q('f2', 'Cuidado con los gastos pequeños: una pequeña fuga hunde un gran barco.', 'Benjamin Franklin', 'finanzas'),
  q('f3', 'Un presupuesto es decirle a tu dinero adónde ir, en vez de preguntarte adónde se fue.', 'John C. Maxwell', 'finanzas'),
  q('f4', 'La riqueza no consiste en tener grandes posesiones, sino en tener pocas necesidades.', 'Epicteto', 'finanzas', 'proposito'),
  q('f5', 'El interés compuesto es la octava maravilla del mundo.', 'Atribuida a Albert Einstein', 'finanzas'),
  q('f6', 'Cada peso que registrás es un peso que controlás.', undefined, 'finanzas'),
  // Trabajo y carrera
  q('c1', 'La única forma de hacer un gran trabajo es amar lo que hacés.', 'Steve Jobs', 'carrera'),
  q('c2', 'El éxito es la suma de pequeños esfuerzos repetidos día tras día.', 'Robert Collier', 'carrera', 'general'),
  q('c3', 'Lo que no se mide no se puede mejorar.', 'Peter Drucker', 'carrera', 'negocio'),
  q('c4', 'Elegí un trabajo que te guste y no tendrás que trabajar ni un día de tu vida.', 'Confucio', 'carrera'),
  q('c5', 'Hacé primero lo importante, no lo urgente.', undefined, 'carrera'),
  q('c6', 'Tres tareas bien hechas valen más que diez a medias.', undefined, 'carrera'),
  // Relaciones
  q('r1', 'La amistad duplica las alegrías y divide las angustias.', 'Francis Bacon', 'relaciones'),
  q('r2', 'Donde hay amor, hay vida.', 'Mahatma Gandhi', 'relaciones', 'familia'),
  q('r3', 'Nadie puede silbar una sinfonía. Hace falta una orquesta.', 'Halford E. Luccock', 'relaciones'),
  q('r4', 'Amá y hacé lo que quieras.', 'San Agustín', 'relaciones'),
  q('r5', 'Un mensaje de dos líneas puede alegrarle el día a alguien. Mandalo.', undefined, 'relaciones'),
  q('r6', 'Escuchar es la forma más simple de querer.', undefined, 'relaciones', 'familia'),
  // Crecimiento
  q('g1', 'Viví como si fueras a morir mañana. Aprendé como si fueras a vivir para siempre.', 'Mahatma Gandhi', 'crecimiento', 'estudio'),
  q('g2', 'Un viaje de mil millas comienza con un solo paso.', 'Lao Tse', 'crecimiento', 'general'),
  q('g3', 'El que lee mucho y anda mucho, ve mucho y sabe mucho.', 'Miguel de Cervantes', 'crecimiento', 'estudio'),
  q('g4', 'Somos lo que hacemos repetidamente. La excelencia, entonces, no es un acto sino un hábito.', 'Will Durant, sobre Aristóteles', 'crecimiento', 'general'),
  q('g5', 'Nunca es tarde para ser lo que podrías haber sido.', 'George Eliot', 'crecimiento'),
  q('g6', 'La educación es el arma más poderosa para cambiar el mundo.', 'Nelson Mandela', 'crecimiento', 'estudio'),
  // Ocio
  q('o1', 'El tiempo que disfrutás perdiendo no es tiempo perdido.', 'Atribuida a Bertrand Russell', 'ocio'),
  q('o2', 'No dejamos de jugar porque envejecemos; envejecemos porque dejamos de jugar.', 'George Bernard Shaw', 'ocio'),
  q('o3', 'El descanso no es ociosidad.', 'John Lubbock', 'ocio', 'salud'),
  q('o4', 'Hacé algo hoy solo porque te gusta.', undefined, 'ocio'),
  // Hogar
  q('h1', 'No tengas en tu casa nada que no sepas útil o creas bello.', 'William Morris', 'hogar'),
  q('h2', 'Diez minutos de orden hoy son una hora de calma mañana.', undefined, 'hogar'),
  q('h3', 'Tu espacio habla de vos. Dejá que diga algo lindo.', undefined, 'hogar'),
  // Propósito
  q('p1', 'Quien tiene un porqué para vivir puede soportar casi cualquier cómo.', 'Friedrich Nietzsche', 'proposito'),
  q('p2', 'No es que tengamos poco tiempo, sino que perdemos mucho.', 'Séneca', 'proposito', 'general'),
  q('p3', 'El propósito de la vida es una vida con propósito.', 'Robert Byrne', 'proposito'),
  q('p4', 'Sé el cambio que querés ver en el mundo.', 'Mahatma Gandhi', 'proposito'),
  q('p5', 'Al final, no son los años de tu vida los que cuentan, sino la vida de tus años.', 'Atribuida a Abraham Lincoln', 'proposito'),
  // Estudio
  q('e1', 'El aprendizaje nunca agota la mente.', 'Leonardo da Vinci', 'estudio'),
  q('e2', 'Lo que sabemos es una gota; lo que ignoramos, un océano.', 'Isaac Newton', 'estudio'),
  q('e3', 'Decime y lo olvido, enseñame y lo recuerdo, involucrame y lo aprendo.', 'Benjamin Franklin', 'estudio'),
  q('e4', 'La constancia es la virtud por la que todas las demás dan fruto.', 'Arturo Graf', 'estudio', 'general'),
  q('e5', 'Cincuenta minutos enfocados valen más que tres horas distraídas.', undefined, 'estudio', 'carrera'),
  // Negocio
  q('n1', 'La mejor forma de predecir el futuro es crearlo.', 'Peter Drucker', 'negocio', 'carrera'),
  q('n2', 'Tu cliente más insatisfecho es tu mayor fuente de aprendizaje.', 'Bill Gates', 'negocio'),
  q('n3', 'Hecho es mejor que perfecto.', 'Sheryl Sandberg', 'negocio', 'general'),
  q('n4', 'Si no te da un poco de vergüenza la primera versión de tu producto, lanzaste demasiado tarde.', 'Reid Hoffman', 'negocio'),
  q('n5', 'Los obstáculos son esas cosas que ves cuando apartás los ojos de tu meta.', 'Henry Ford', 'negocio', 'general'),
  q('n6', 'Hablá con un cliente hoy. Vale más que diez horas de planificación.', undefined, 'negocio'),
  // Familia
  q('fa1', 'Los niños necesitan más modelos que críticos.', 'Joseph Joubert', 'familia'),
  q('fa2', 'El mejor legado de un padre a sus hijos es un poco de su tiempo cada día.', 'O. A. Battista', 'familia'),
  q('fa3', 'La familia es donde la vida empieza y el amor nunca termina.', undefined, 'familia'),
  q('fa4', 'El tiempo con los tuyos nunca es tiempo perdido.', undefined, 'familia'),
  // General
  q('x1', 'Empezá donde estás. Usá lo que tenés. Hacé lo que puedas.', 'Arthur Ashe', 'general'),
  q('x2', 'El mejor momento para plantar un árbol fue hace veinte años. El segundo mejor momento es ahora.', 'Proverbio chino', 'general'),
  q('x3', 'No hace falta ser grande para empezar, pero hay que empezar para ser grande.', 'Zig Ziglar', 'general'),
  q('x4', 'La disciplina es elegir entre lo que querés ahora y lo que más querés.', undefined, 'general'),
  q('x5', 'Poco a poco se va lejos.', 'Proverbio', 'general'),
  q('x6', 'Lo que hacés hoy puede mejorar todos tus mañanas.', 'Ralph Marston', 'general'),
  q('x7', 'El secreto para salir adelante es empezar.', 'Mark Twain', 'general'),
  q('x8', 'Menos, pero mejor.', 'Dieter Rams', 'general'),
  q('x9', 'No esperes. El momento nunca va a ser perfecto.', 'Napoleon Hill', 'general'),
  q('x10', 'Un día a la vez. Un paso a la vez.', undefined, 'general'),
];
