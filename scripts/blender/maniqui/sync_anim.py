"""Actualiza src/data/animated.ts con los ejercicios que tienen animación 3D (loop + inicio + fin) en public/art/ex3d."""
import os, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
d = os.path.join(ROOT, 'public', 'art', 'ex3d')
files = set(os.listdir(d)) if os.path.isdir(d) else set()
keys = sorted({m.group(1) for f in files if (m := re.match(r'(.+)-0\.webp$', f)) and f'{m.group(1)}-1.webp' in files and f'{m.group(1)}.webp' in files})
out = os.path.join(ROOT, 'src', 'data', 'animated.ts')
body = ',\n'.join(f"  '{k}'" for k in keys)
open(out, 'w').write(
    '// Generado por scripts/blender/maniqui/sync_anim.py: ejercicios con animación 3D (fondo transparente).\n'
    f'export const ANIMATED_KEYS: string[] = [\n{body}{"," if keys else ""}\n];\n')
print(len(keys), 'animados')
