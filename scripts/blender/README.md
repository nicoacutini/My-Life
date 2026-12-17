# Blender: medallones en 3D

Escenas de My Life hechas con Blender por código: mármol de Carrara con vetas de oro (kintsugi)
flotando en el estudio blanco infinito. Corre sin pantalla, en cualquier máquina o en la nube.

## Preparar (una vez)

```bash
python3 -m venv .blender && . .blender/bin/activate   # Python 3.13
pip install bpy==5.3.1                               # Blender 5.3 como módulo de Python
```

## Renderizar

```bash
python scripts/blender/copa.py -- still copa.png           # una imagen para probar luz y cámara
python scripts/blender/copa.py -- loop frames/copa_        # 96 cuadros: gira y flota en loop
python scripts/blender/copa.py -- still copa-noche.png night  # versión noche
```

Después, a video liviano para la app (`public/art/areas3d/`):

```bash
ffmpeg -framerate 24 -i frames/copa_%04d.png -vf scale=320:320:flags=lanczos -c:v libvpx-vp9 -b:v 0 -crf 36 -pix_fmt yuv420p -an salud.webm
ffmpeg -framerate 24 -i frames/copa_%04d.png -vf scale=320:320:flags=lanczos -c:v libx264 -crf 24 -pix_fmt yuv420p -movflags +faststart -an salud.mp4
ffmpeg -i frames/copa_0001.png -vf scale=320:320 -q:v 3 salud.jpg   # portada del video
```

## Cómo está armado

- `studio.py`: estudio (ciclorama sin horizonte, cielo blanco, tres luces), cámara, materiales
  (`marble_material` con vetas grises + grietas de oro por Voronoi; `gold_material`) y `float_loop`
  (giro completo + flotación que empalman perfecto).
- `copa.py`: la copa de Salud por torno (perfil girado) y la serpiente de oro como espiral.
- `estrella.py`: la estrella de Propósito, ocho puntas facetadas armadas con bmesh.

Para sumar otra área: un archivo nuevo que arme el objeto y use `studio()`, `camera()` y `float_loop()`.
Después se agrega su clave en `AREA_LOOPS` (`src/lib/art.ts`).
