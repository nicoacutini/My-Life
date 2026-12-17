# My Life

Sistema personal para organizar **todas las áreas fundamentales de tu vida** en un solo lugar.
Es una PWA (Progressive Web App): se abre desde el navegador, se instala en el celular como una app y funciona sin conexión.

> Filosofía: no hay una forma "correcta" de organizar una vida. Las áreas, los hábitos, las metas y el ritmo
> los define cada persona. La app da estructura, no impone contenido.

## Qué hace

| Pantalla | Para qué sirve |
| --- | --- |
| **Hoy** | Tu personaje, hábitos del día con racha, tareas vencidas o próximas, diario rápido con estado de ánimo (editable). |
| **Personaje** | Una estatua de mármol con tu nombre (energía masculina o femenina) que gana oro con lo que cumplís y se agrieta con lo que dejás. Misiones por área, áreas obligatorias, vida, nivel, premios propios y sugeridos, premio sorpresa por rachas, misión de regreso si se rompe. Seis estados visuales, de día y de noche. Tienda: nombre grabado, aura, pedestal, polvo de oro y columnas del templo, comprados con oro y perdidos si la estatua se rompe. |
| **Áreas** | Tus áreas de vida con puntaje actual, progreso semanal de hábitos y contadores. |
| **Detalle de área** | Metas (con hitos y fecha), hábitos (con historial de 7 días), tareas y notas de esa área. |
| **Rueda** | Rueda de la vida: puntuás cada área del 1 al 10, ves la evolución contra el check-in anterior. |
| **Agenda** | Reuniones, turnos y recordatorios con hora, repetición (diaria, lunes a viernes, semanal) y vista semanal. Los eventos del día también aparecen en Hoy. |
| **Progreso** | Rueda de la vida y revisión semanal (hábitos, tareas, ánimo, y las métricas de los módulos activos). |
| **Más** | Finanzas, Modo enfoque, módulos que podés sumar y Ajustes. |
| **Ajustes** | Perfil, tema, tipografía, módulos, personaje (energía, apodo, obligatorias, premios, gustos), áreas desde el catálogo o propias, plantillas, frases propias, recordatorios, Ayudanos a ayudarte (propuestas y lo que viene), recorrido guiado, exportar/importar JSON. |

## Módulos opcionales

El onboarding es corto: nombre, energía de tu estatua y las áreas por donde empezás. Arranca con lo básico (personaje y frase del día, más la Rutina si elegiste Salud); el resto se activa cuando quieras desde **Más → Podés sumar** o desde Ajustes. Nada es obligatorio.

| Módulo | Qué suma |
| --- | --- |
| 🗓️ **Agenda** | Eventos con hora y repetición. Pestaña propia en la navegación y un bloque "Hoy en tu agenda" con aviso de "en X min". |
| 💬 **Frase del día** | Una línea discreta bajo el saludo. La frase se elige según tus áreas más flojas (último check-in) y tus metas activas. Podés agregar frases propias. |
| 🌿 **Bienestar** | Una fila en Hoy con agua, sueño y energía. Promedios en la revisión semanal. |
| 💸 **Finanzas** | Gastos e ingresos, categorías editables con presupuesto mensual, balance del mes. |
| 🎯 **Modo enfoque** | Pomodoro ligado a una tarea, sobrevive a cambios de pantalla y recargas, registra los bloques terminados. |
| 🏋️ **Rutina** | Plan semanal por días (o en rotación), con calentamiento, superseries, ejercicios unilaterales, por tiempo y "en evaluación". Sesión serie por serie con peso, repeticiones y RIR, temporizador de descanso automático (en superseries, después de ambos), temporizador para isométricos, series de aproximación que no cuentan, cambiar un ejercicio por hoy y lo de la última vez como sugerencia. Historial editable para completar lo pendiente, progresión por ejercicio, volumen por grupo muscular, cumplimiento semanal y mensual, pasos diarios y fotos de evolución. Ver **Rutina** abajo. |
| 🗿 **Tu personaje** | El juego: cierre diario automático, resumen de lo que pasó mientras no estabas, aviso de la tarde si queda una obligatoria sin cumplir. Reglas en `src/lib/hero.ts`. |

## Uso diario

- **Botón de agregar rápido** (abajo a la derecha): tarea, evento, gasto o nota desde cualquier pantalla.
- **Hoy** muestra tareas primero y los hábitos agrupados por área, plegables. Recuerda qué grupos plegaste.
- **Menos hábitos**: las plantillas sugieren como máximo 5 y la app avisa al crear el sexto. Los que se sostienen son pocos.
- **Recordatorios** (Ajustes): resumen de la mañana, aviso antes de cada evento y revisión semanal los domingos. Funcionan mientras la app está abierta o en segundo plano reciente; una PWA no puede programar avisos con la app cerrada.
- **Tema**: día, noche, por horario (elegís las horas) o según el sistema. Cambio rápido día/noche desde la pantalla Más.

## Conexiones

**Google Calendar** ya se puede conectar desde Ajustes → Conexiones, sin backend: la app usa Google Identity Services en el navegador con un Client ID propio (no hace falta el secreto). Es solo lectura: trae los eventos de 2 semanas atrás a 8 adelante y los muestra en la agenda con la etiqueta "Google". Pasos para obtener el Client ID: crear un proyecto en Google Cloud, activar la Calendar API, configurar la pantalla de consentimiento y crear una credencial OAuth de tipo "Aplicación web" con el origen donde corre la app. Las instrucciones están dentro de la app.

## Personalización (el punto central)

- **Áreas libres**: cualquier cantidad, con nombre, emoji, color y descripción propios. Se pueden reordenar y desactivar sin borrar datos.
- **Plantillas de arranque**: Equilibrio total (9 áreas clásicas), Emprendedor/a, Estudiante, Vida en familia, Minimalista y Desde cero. Son solo un punto de partida.
- **Hábitos flexibles**: diarios, días fijos de la semana o "X veces por semana".
- **Metas con hitos** y motivo ("por qué importa").
- **Tareas** opcionalmente ligadas a un área y a una meta.
- **Datos portables**: todo se guarda en el dispositivo y se puede exportar/importar como JSON.

## Áreas incluidas en el catálogo base

Salud física · Mente y emociones · Finanzas · Trabajo y carrera · Relaciones · Crecimiento personal · Ocio y diversión · Hogar y entorno · Propósito y espiritualidad · Estudios · Negocio · Familia.

Cada una trae hábitos y metas sugeridas (opcionales) en `src/data/templates.ts`. Agregar un área nueva al catálogo es agregar un objeto ahí.

## Rutina

- **Importar un plan** (Rutina → Hoy → Importar plan): archivo JSON con formato `my-life/training` versión 1 (rutina semanal, calentamientos, objetivos, reglas, historial y pasos). Ver `src/lib/trainingImport.ts`.
  - **Sin duplicados**: los días y entrenamientos tienen ids estables; además hay un solo entrenamiento por fecha y día de la rutina. Lo que ya está en la app no se pisa. Importar dos veces el mismo archivo no cambia nada.
  - **Planificado y realizado separados**: la rutina (`gym.days`) es el plan; cada entrenamiento (`gym.workouts`) guarda su propia foto de los ejercicios de ese día con su estado: hecho, por confirmar, salteado o reemplazado.
  - **No se inventa nada**: peso, repeticiones, series o pasos que no vienen en el archivo quedan vacíos y se marcan como pendientes. El historial muestra cuántos datos faltan y se completa desde cada entrenamiento.
- **Series efectivas**: las de aproximación (marcadas "A") no cuentan para volumen, récords ni gráficos. El volumen por músculo suma 1 por músculo principal y 0,5 por secundario.
- **Pasos**: meta diaria (10.000 por defecto), número exacto o "meta cumplida" si no se sabe el número. Una PWA no puede leer el contador del teléfono: se cargan a mano.
- **Peso y cintura** (Progreso): se anotan a mano por fecha; muestra la tendencia y el cambio en las últimas ~4 semanas. Entran en el respaldo (`body`) y al reimportar solo se suman fechas nuevas.
- **Fotos de evolución**: se guardan solo en el dispositivo (IndexedDB, comprimidas a 1280 px). No se suben ni entran en el respaldo.
- **Reglas del bloque**: los ejercicios excluidos del plan (por ejemplo, aislamiento del deltoides anterior) no aparecen al elegir ejercicios; los que están "en evaluación" quedan en el plan pero no cuentan para el cumplimiento.
- **Hábito "Entrenar"**: se cumple solo al terminar un entrenamiento (y se desmarca si se borra el único de ese día). Las veces por semana siguen a la cantidad de días de fuerza, salvo que las hayas cambiado a mano.
- **Días repetidos**: si dos días de la rutina caen el mismo día de la semana (por ejemplo, una rutina pegada y otra importada), la Rutina avisa cuál se usa hoy y lleva a editar el otro.

- **En el gimnasio**: durante el descanso se ve qué sigue y lo que hiciste la vez pasada en esa serie; la pantalla no se apaga durante la sesión (Screen Wake Lock); al terminar el descanso suena una campanita suave (en iPhone una web no puede vibrar; respeta el modo silencio y se apaga desde la sesión); en los ejercicios con barra olímpica, la app calcula los discos por lado.
- **Récords personales**: al superar tu mejor marca real (peso, repeticiones con el mismo peso, 1RM estimado o tiempo) se festeja en la serie; al terminar hay un resumen con duración, series efectivas, volumen y récords.
- **Exportar** (Rutina → Hoy, al final): descarga plan, días, entrenamientos con sus series, pasos, peso y cintura en el mismo formato que se importa. Sirve de respaldo y para pasarlo a otro teléfono sin duplicar.
- **Hoy** muestra el entrenamiento del día con sus imágenes, un botón para empezar y los pasos. La Rutina tiene su pestaña en la barra de abajo. El recordatorio de la mañana dice qué toca entrenar y la revisión semanal suma entrenamientos, series y días con pasos.

### Imágenes de ejercicios: fuentes y licencias

| Imágenes | Fuente | Licencia |
| --- | --- | --- |
| Ilustraciones del maniquí de mármol (`public/art/ex/`), inicio y fin de cada ejercicio del plan y de los 25 más comunes del catálogo (69 en total) | Originales de My Life, hechas con Blender por código (`scripts/blender/maniqui/`: `render.py` arma y renderiza cada pose, `crop_art.py` recorta ajustado al contenido y `sync_art.py` registra cuáles tienen ilustración) | Propias del proyecto |
| Animaciones 3D del maniquí (`public/art/ex3d/`): la repetición completa en loop (WebP animado con fondo transparente, 9 cuadros por segundo con pausa en cada extremo) más los cuadros fijos de inicio y fin, para 68 de los 69 ejercicios ilustrados (la recuperación con rodillo son dos posiciones distintas y sigue con su ilustración) | Originales de My Life, Blender por código (`scripts/blender/maniqui/anim.py` interpola entre las dos poses con el torso rígido, brazos y piernas por cinemática directa e inversa y el equipo pegado a quien lo sostiene; `sync_anim.py` registra cuáles tienen animación) | Propias del proyecto |
| Fotos en blanco y negro del resto del catálogo (`public/art/gym/`) | [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Yuhonas y colaboradores), pasadas a blanco y negro cálido | Dominio público (Unlicense) |
| Medallones 3D de áreas (`public/art/areas3d/`) | Originales, Blender (`scripts/blender/`) | Propias del proyecto |

### Estética Olimpo: escena 3D, vidrio y estatua en vivo

- **Fondo**: una columnata dórica de mármol sobre las nubes, modelada y renderizada en Blender (`scripts/blender/olimpo/olimpo.py`): de día con el sol al fondo, de noche con la luna y braseros de oro. `post.py` agrega el resplandor y exporta WebP (≈65 KB cada uno). Se mueve más lento que el contenido al desplazarse (profundidad) y tiene polvo de oro flotando.
- **Vidrio esmerilado**: todas las tarjetas, la barra de navegación (un dock flotante), las hojas y los botones secundarios son vidrio con desenfoque, borde de luz y sombra profunda. Los títulos de página usan Cinzel (letras de inscripción); el resto, Cormorant y Figtree.
- **Estatua 3D en vivo** (Hoy y Personaje, figura masculina): un busto de mármol escaneado que se gira con el dedo. Las vetas de oro (kintsugi) o las grietas se dibujan en tiempo real con un shader propio según el estado del juego. three.js se carga recién al mostrarla (≈146 KB comprimidos) y el modelo (`public/art/3d/busto.glb`, 747 KB) queda guardado para usarlo sin conexión. Sin WebGL se muestra la estatua de siempre.
- **Movimiento**: las pantallas entran con desenfoque y escala, las tarjetas suben desde el fondo al aparecer y se hunden apenas al tocarlas. Todo respeta "reducir movimiento".

| Recurso 3D | Fuente | Licencia |
| --- | --- | --- |
| Busto de mármol (`public/art/3d/busto.glb`, optimizado con `scripts/blender/estatua/busto.py`) | [Marble Bust 01](https://polyhaven.com/a/marble_bust_01), Rico Cilliers, Poly Haven | CC0 |
| Cielos del fondo | [Kloppenheim 06 y 02 (Pure Sky)](https://polyhaven.com/hdris), Greg Zaal y Jarod Guest, Poly Haven | CC0 |
| Mármol del templo | [Marble 01](https://polyhaven.com/a/marble_01), Rob Tuytel, Poly Haven | CC0 |
| Templo, columnas, braseros y renders | Originales, Blender por código | Propias del proyecto |

Las fichas (nombre en inglés, músculos, equipamiento) del catálogo general salen de free-exercise-db, traducidas; las de los ejercicios del plan están escritas para la app (`src/data/exerciseInfo.ts`). La app muestra estas fuentes en Rutina → Biblioteca.

## Publicar gratis en GitHub Pages

El flujo `.github/workflows/pages.yml` compila la app con la ruta `/<nombre-del-repo>/` y la publica con cada cambio en `main`.

1. En el plan gratis de GitHub, Pages funciona con repositorios **públicos** (o con GitHub Pro para privados; en ese caso, crear la variable `PAGES_PRIVATE=true`).
2. Settings → Pages → Source: **GitHub Actions**.
3. La app queda en `https://<usuario>.github.io/<repo>/`. Para las cuentas, sumar esa dirección en Supabase (Site URL y Redirect URLs) y cargar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` como variables del repositorio (Settings → Secrets and variables → Actions → Variables).

## Diseño

Mármol de Carrara con vetas de oro (kintsugi) flotando en un estudio blanco infinito: títulos en **Cormorant Garamond**, texto en **Figtree**, oro como único acento. Cada área tiene su medallón esculpido; los que ya tienen versión 3D (Blender, ver `scripts/blender/`) giran y flotan en loop. Cumplir algo suelta chispas de oro con una vibración corta, y completar el día tiene su festejo. Íconos de línea para todo lo demás. Modo claro y oscuro definidos por tokens en `src/index.css` (`--c-bg`, `--c-surface`, `--c-ink`, `--c-accent`, etc.): para cambiar la paleta alcanza con editar ese bloque. Las fuentes están autoalojadas en `public/fonts` (licencia OFL), así la app funciona offline y sin depender de Google. Las animaciones respetan `prefers-reduced-motion`.

## Cuentas (login)

Cada persona entra con su email y contraseña, y su progreso queda en su cuenta: empieza de cero, se sincroniza entre sus dispositivos y no se mezcla con el de nadie. Al cerrar sesión no queda nada en el dispositivo.

- **Cómo funciona**: Supabase (login + Postgres). Cada cuenta tiene una fila en `user_state` con todo su progreso. Las políticas de seguridad de la base hacen que cada persona solo pueda leer y escribir lo suyo.
- **Sincronización**: los cambios se guardan en el dispositivo al instante y suben a la cuenta un segundo después. Sin conexión sigue funcionando y sube todo al volver. Al volver a la app, trae lo que se haya hecho en otro dispositivo.
- **Progreso de antes de las cuentas**: si el dispositivo tenía datos sin cuenta, al crear la cuenta se ofrece pasarlos o empezar de cero.
- **Ayudanos a ayudarte**: con cuenta, las propuestas llegan a la tabla `proposals` (Supabase → Table Editor).
- **Borrar la cuenta**: desde Ajustes → Datos. Borra el acceso y el progreso.

Puesta en marcha (una sola vez):

1. Crear un proyecto en [supabase.com](https://supabase.com) (plan gratis).
2. SQL Editor → pegar `supabase/schema.sql` → Run.
3. Authentication → URL Configuration: Site URL `https://my-life-dusky.vercel.app` y en Redirect URLs agregar `https://my-life-*.vercel.app/**` y `http://localhost:3020/**`.
4. Authentication → Sign In / Providers → Email: para la beta conviene desactivar "Confirm email" (el mail gratis de Supabase permite muy pocos envíos por hora). Para producción, configurar un SMTP propio (por ejemplo Resend) y volver a activarlo.
5. Copiar la URL del proyecto y la clave pública (anon o publishable) en Vercel → Settings → Environment Variables como `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, y volver a desplegar. Para desarrollo local, copiarlas en un `.env` (ver `.env.example`).

Sin esas dos variables la app funciona como antes, sin login y con todo en el dispositivo.

## Correr el proyecto

```bash
cd my-life
npm install
npm run dev        # http://localhost:3020
npm run build      # typecheck + build de producción en dist/
npm run preview    # sirve dist/ para probar la PWA
```

Para instalarla en el celular: desplegar `dist/` en cualquier hosting estático con HTTPS (Vercel, Netlify, GitHub Pages) y desde el navegador del teléfono elegir "Agregar a pantalla de inicio".

## Arquitectura

```
src/
  types.ts          Modelo de datos (Area, Goal, Habit, Task, CheckIn, JournalEntry, Settings)
  data/             Catálogo de áreas y plantillas, frases, categorías de finanzas
  store/index.tsx   Estado global (useReducer) + persistencia en localStorage + tema
  lib/              Fechas, hábitos, agenda, Google Calendar (GIS, solo lectura), recordatorios, frases, dinero, timer de enfoque, router, storage (con migración)
  components/       UI compartida: Sheet, formularios, WheelChart, QuoteCard, WellbeingRow, QuickAdd (botón flotante), GoogleConnect, Layout con nav dinámica
  pages/            Onboarding, Today, Agenda, Areas, AreaDetail, Progress (Wheel + Review), More, Finance, Focus, Settings
```

- **Backend mínimo**: sin cuentas, todo vive en `localStorage` (`my-life:v1`). Con cuentas, cada usuario tiene su copia local (`my-life:v1:u:<id>`) y su fila en Supabase; la puerta de entrada y la sincronización están en `components/Account.tsx` y `lib/cloud.ts`. Los reducers son funciones puras y no saben nada de la nube.
- **Carga bajo demanda**: Hoy, Áreas y el onboarding van en la carga inicial (~106 KB comprimidos); Rutina, Agenda, Finanzas, Enfoque, Personaje, Ajustes y Progreso se cargan al abrirlas.
- **Sin dependencias pesadas**: React 19, Tailwind 4, lucide-react, vite-plugin-pwa y, para las cuentas, solo las piezas de login y base de datos de Supabase.
- **Mobile first**: ancho máximo de 448 px, navegación inferior, safe areas de iOS, tema claro/oscuro/sistema.

## Roadmap

1. **Activar las cuentas** (Supabase): hoy la app guarda todo en el teléfono. Con cuentas, el progreso se sincroniza entre dispositivos y no depende del respaldo manual.
2. **Ilustraciones para todo el catálogo**: los ejercicios del plan y los 25 más comunes ya tienen su maniquí; faltan los menos usados (hoy con foto en blanco y negro). Mejorar el contraste del maniquí sobre el fondo blanco (material o luz de contorno).
3. **Pasos automáticos**: una PWA no puede leer el contador del teléfono; con la app nativa (Capacitor) se pueden leer de Apple Salud o Google Fit.
4. **Entrar con Google y Apple**, además de email y contraseña.
5. **Recordatorios garantizados** con la app cerrada (Web Push con servidor, o nativos con Capacitor).
6. **App nativa**: envolver con Capacitor para publicar en Play Store / App Store reutilizando este mismo código.
7. **Métricas propias por área** (ahorro, horas de estudio) con gráficos; el peso y la cintura ya están en la Rutina.
8. **Tri-series y circuitos**: hoy las superseries son de a dos ejercicios.
9. **Asistente**: sugerir hábitos, metas y ajustes de la rutina según el historial.
