# 🧭 Life OS

Sistema personal para organizar **todas las áreas fundamentales de tu vida** en un solo lugar.
Es una PWA (Progressive Web App): se abre desde el navegador, se instala en el celular como una app y funciona sin conexión.

> Filosofía: no hay una forma "correcta" de organizar una vida. Las áreas, los hábitos, las metas y el ritmo
> los define cada persona. La app da estructura, no impone contenido.

## Qué hace

| Pantalla | Para qué sirve |
| --- | --- |
| **Hoy** | Hábitos del día con racha, tareas vencidas o próximas, diario rápido con estado de ánimo. |
| **Áreas** | Tus áreas de vida con puntaje actual, progreso semanal de hábitos y contadores. |
| **Detalle de área** | Metas (con hitos y fecha), hábitos (con historial de 7 días), tareas y notas de esa área. |
| **Rueda** | Rueda de la vida: puntuás cada área del 1 al 10, ves la evolución contra el check-in anterior. |
| **Revisión** | Revisión semanal: % de hábitos, tareas hechas, ánimo promedio, cumplimiento por área y 3 preguntas de reflexión. |
| **Ajustes** | Perfil, tema, inicio de semana, editor de áreas (crear, renombrar, ícono, color, orden, activar/desactivar), plantillas, exportar/importar JSON. |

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

## Correr el proyecto

```bash
cd life-os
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
  data/templates.ts Catálogo de áreas y plantillas
  store/index.tsx   Estado global (useReducer) + persistencia en localStorage + tema
  lib/              Fechas, hábitos (racha, progreso semanal), router por hash, storage
  components/       UI compartida: Sheet (modal), formularios, WheelChart (SVG), Layout con nav inferior
  pages/            Onboarding, Today, Areas, AreaDetail, Wheel, Review, Settings
```

- **Sin backend**: todo vive en `localStorage` bajo la clave `life-os:v1`. Los reducers son funciones puras, por lo que migrar a una base de datos o a sincronización en la nube es cambiar `lib/storage.ts` y el provider.
- **Sin dependencias pesadas**: React 19, Tailwind 4, lucide-react y vite-plugin-pwa. Nada más.
- **Mobile first**: ancho máximo de 448 px, navegación inferior, safe areas de iOS, tema claro/oscuro/sistema.

## Roadmap (ideas para la app definitiva)

1. **Sincronización**: cuenta + Supabase (ya usada en este repo) para tener los datos en varios dispositivos.
2. **Notificaciones**: recordatorios de hábitos y de la revisión semanal (Web Push o notificaciones nativas).
3. **App nativa**: envolver con Capacitor para publicar en Play Store / App Store reutilizando este mismo código.
4. **Campos personalizados por área**: métricas propias (peso, ahorro mensual, horas de estudio) con gráficos.
5. **Perfiles**: varias personas en el mismo dispositivo, cada una con sus áreas.
6. **Asistente**: sugerir hábitos y metas según la rueda de la vida y las revisiones.
7. **Widgets** e integración con calendario.
