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
| 🏋️ **Rutina** | Tu rutina del gimnasio por días: ejercicios de un catálogo de 80 (con foto de inicio y fin del movimiento) o propios, series, repeticiones, peso y descanso. Entrenás serie por serie con el peso de la última vez precargado y un contador de descanso que vibra al terminar. Al terminar se cumple solo el hábito "Entrenar". Datos en `state.gym`, catálogo en `src/data/exercises.ts`. |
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
- **Sin dependencias pesadas**: React 19, Tailwind 4, lucide-react, vite-plugin-pwa y, para las cuentas, solo las piezas de login y base de datos de Supabase.
- **Mobile first**: ancho máximo de 448 px, navegación inferior, safe areas de iOS, tema claro/oscuro/sistema.

## Roadmap

1. **Entrar con Google y Apple**, además de email y contraseña.
2. **Recordatorios garantizados** con la app cerrada (Web Push con servidor, o nativos con Capacitor).
3. **App nativa**: envolver con Capacitor para publicar en Play Store / App Store reutilizando este mismo código.
4. **Métricas propias por área** (peso, ahorro, horas de estudio) con gráficos.
5. **Asistente**: sugerir hábitos y metas según la rueda de la vida y las revisiones.
